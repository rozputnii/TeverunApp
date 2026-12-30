import { describe, expect, it } from 'vitest'
import { demoFrames } from '../ble/demo'
import { decodeControl, decodeDrive, decodeFaults, decodePack, decodeRide, speedKmh } from './decode'
import { BOTH_MOTORS, CHARGED_100, CHARGED_22, CHARGED_66, DRIVE_FRAME, EMPTY_BATTERY, FRONT_ONLY, GEAR_FRAMES, LIMIT_90, REAR_ONLY, RIDE_FRAME } from './fixtures/blade-mini-ultra'
import { crc8, FrameSplitter, fromHex, handshakeFrame, isValidFrame, sealFrame, toHex } from './frame'
import { applyFrame, emptyState, type ScooterState } from './state'
import { judge, SILENCE_LIMIT_MS, type Traffic } from './verdict'

/** Builds an incoming frame with the given bytes set and everything else zero. */
function frame(id: number, bytes: Record<number, number>): Uint8Array {
  const f = new Uint8Array(20)
  f[0] = 0x55
  f[1] = id
  for (const [i, value] of Object.entries(bytes)) f[Number(i)] = value
  f[19] = crc8(f, 19)
  return f
}

const fold = (frames: Uint8Array[], state: ScooterState = emptyState) => frames.reduce(applyFrame, state)

describe('frames', () => {
  it('matches the published CRC-8/ATM check value', () => {
    expect(crc8(new TextEncoder().encode('123456789'))).toBe(0xf4)
  })

  it('builds the documented greeting', () => {
    const f = handshakeFrame()
    expect(toHex(f.slice(0, 19))).toBe('AA 01 10 00 FF FF FF FF FF FF FF FF FF FF FF FF FF FF FF')
    expect(f[19]).toBe(crc8(f, 19))
  })

  it('refuses to put payload over the header or the CRC', () => {
    expect(() => sealFrame(0xaa, 0x01, { 1: 0 })).toThrow(RangeError)
    expect(() => sealFrame(0xaa, 0x01, { 19: 0 })).toThrow(RangeError)
    expect([...sealFrame(0xaa, 0x01, { 2: 5, 18: 6 })].filter((_, i) => [2, 18].includes(i))).toEqual([5, 6])
  })

  it('splits several frames out of one notification', () => {
    const frames = demoFrames(1)
    const joined = Uint8Array.from(frames.flatMap((f) => [...f]))
    expect(new FrameSplitter().push(joined)).toEqual(frames)
  })

  it('reassembles a frame cut in half and skips noise', () => {
    const [a, b] = demoFrames(2) as [Uint8Array, Uint8Array]
    const splitter = new FrameSplitter()
    expect(splitter.push(Uint8Array.from([0x00, 0x55, ...a.slice(0, 7)]))).toEqual([])
    expect(splitter.push(Uint8Array.from([...a.slice(7), ...b]))).toEqual([a, b])
    expect(splitter).toMatchObject({ received: 42, dropped: 2, unparsed: [0x00, 0x55] })
  })

  it('drops a frame with a damaged byte', () => {
    const f = demoFrames(1)[4]!.slice()
    f[10]! ^= 1
    expect(new FrameSplitter().push(f)).toEqual([])
  })

  it('keeps a reply too short to be a frame', () => {
    const splitter = new FrameSplitter()
    splitter.push(new TextEncoder().encode('ERROR'))
    expect(splitter).toMatchObject({ received: 5, unparsed: [...new TextEncoder().encode('ERROR')] })
  })

  it('round-trips hex', () => {
    expect(fromHex(toHex(handshakeFrame()))).toEqual(handshakeFrame())
  })
})

describe('decoding', () => {
  it('reads the settings of the active gear', () => {
    const { gear, common } = decodeControl(
      frame(0x71, { 3: 3, 4: 0b0100_1010, 5: 15, 6: 95, 7: 110, 8: 0x24, 9: 0x35, 10: 35, 11: 65, 12: 18, 13: 20, 15: 60, 17: 0b0001_0101, 18: 0b0001_1010 }),
    )
    expect(gear).toEqual({
      gear: 3,
      frontStartLevel: 4,
      rearStartLevel: 5,
      eabsLevel: 3,
      frontCurrent: 18,
      rearCurrent: 20,
    })
    expect(common).toMatchObject({
      speedLimitPercent: 65,
      abs: true,
      cruise: 'auto',
      startMode: true,
      eco: true,
      miles: false,
      antiTheft: true,
      tractionControl: true,
      wheel: 9.5,
      nominalVoltage: 60,
      protectionTemp: 110,
      sleepTimer: 2,
      powerOffTimer: 3,
    })
  })

  it.each([
    [0b1000, 0b1000, 'dual'],
    [0, 0b1000, 'rear'],
    [0b1000, 0, 'front'],
    [0, 0, 'none'],
    [0b1000, 0x80, 'front'],
    [0, 0x88, 'rear'],
  ])('reads the motor mode from %i and %i as %s', (front, rear, mode) => {
    expect(decodeDrive(frame(0x72, { 3: front, 11: rear })).motorMode).toBe(mode)
  })

  it('reads regeneration as a negative current', () => {
    // 55 52 carries (A + 1000) * 10, so 9950 is -5 A.
    expect(decodePack(frame(0x52, { 2: 0x02, 3: 0x76, 6: 0x26, 7: 0xde, 8: 87 }))).toMatchObject({ voltage: 63, current: -5, soc: 87 })
  })

  it('treats a stopped wheel as zero speed', () => {
    expect(speedKmh(0, 9)).toBe(0)
    expect(speedKmh(3000, 9)).toBe(0)
    expect(speedKmh(100, 9)).toBeCloseTo(25.83)
    // Too slow to be a ride: about 0.5 km/h.
    expect(speedKmh(2871, 5)).toBe(0)
    expect(speedKmh(2869, 5)).toBeGreaterThan(0.5)
  })

  it('does not report the charge status as a fault', () => {
    expect(decodeFaults(frame(0x54, { 4: 9, 17: 5 }))).toEqual([{ index: 2, severity: 3 }])
  })
})

describe("the owner's scooter", () => {
  const drive = decodeDrive(fromHex(DRIVE_FRAME))

  it('sends frames with the documented CRC', () => {
    for (const hex of [...Object.values(GEAR_FRAMES), DRIVE_FRAME, RIDE_FRAME]) expect(isValidFrame(fromHex(hex))).toBe(true)
  })

  it.each([
    [1, 15],
    [2, 15],
    [3, 25],
  ])('reads gear %i', (gear, current) => {
    expect(decodeControl(fromHex(GEAR_FRAMES[gear]!)).gear).toEqual({
      gear,
      frontStartLevel: 1,
      rearStartLevel: 1,
      eabsLevel: 5,
      frontCurrent: current,
      rearCurrent: current,
    })
  })

  it('reads the same shared settings in every gear', () => {
    const [first, ...rest] = Object.values(GEAR_FRAMES).map((hex) => decodeControl(fromHex(hex)).common)
    expect(first).toMatchObject({ speedLimitPercent: 80, wheel: 10, nominalVoltage: 60, protectionTemp: 110, motorPolePairs: 30 })
    // The units were switched while the gears were being read; no number followed them.
    for (const { miles: _, ...common } of rest) expect(first).toMatchObject(common)
  })

  it('stands still, with 108 km on the odometer', () => {
    expect(speedKmh(drive.speedRaw, 10)).toBe(0)
    expect(decodeRide(fromHex(RIDE_FRAME)).odometerKm).toBe(108)
  })

  // What the display and the stock app showed at that moment.
  it.each([
    ['the front motor on and units in miles', FRONT_ONLY, 'front', true, 80],
    ['both motors on and units in km', BOTH_MOTORS, 'dual', false, 80],
    ['the rear motor on and units in km', REAR_ONLY, 'rear', false, 80],
    ['the speed limit raised to 90 %', LIMIT_90, 'dual', false, 90],
  ])('agrees with the stock app with %s', (_, report, motorMode, miles, speedLimitPercent) => {
    const { gears, versions, pack, drive, ride } = report
    const state = fold([versions, pack, ...Object.values(gears), drive, ride].map(fromHex))
    expect(state.drive).toMatchObject({ motorMode, frontMotorTemp: 21, rearMotorTemp: 21 })
    expect(state.common).toMatchObject({ miles, speedLimitPercent, cruise: 'off', startMode: false, antiTheft: false })
    expect(state.gearFrames).toEqual(gears)
    expect(state.gears[3]).toMatchObject({ eabsLevel: 5, frontStartLevel: 1, rearStartLevel: 1 })
    expect(state.ride).toEqual({ odometerKm: 108, tripKm: 0 })
    expect(state.versions?.software).toBe('2.0.19')
    expect(state.pack).toEqual({ voltage: 61.4, current: null, soc: 73, soh: null })
    expect(judge(state, { connectedMs: SILENCE_LIMIT_MS, quietMs: 0, received: 4040, dropped: 0 })).toEqual({ kind: 'ok' })
  })

  it('agrees with the display and the stock app on an empty battery', () => {
    const { gears, versions, pack, drive, ride } = EMPTY_BATTERY
    const frames = [versions, pack, ...Object.values(gears), drive, ride].map(fromHex)
    for (const f of frames) expect(isValidFrame(f)).toBe(true)
    const state = fold(frames)
    // 0 % is a reading, not a missing value. The display showed 48 V.
    expect(state.pack).toEqual({ voltage: 48.7, current: null, soc: 0, soh: null })
    expect(state.common).toMatchObject({ speedLimitPercent: 100, nominalVoltage: 60, miles: false })
    expect(state.gears[1]).toMatchObject({ eabsLevel: 3, frontStartLevel: 2, rearStartLevel: 2 })
    expect(state.drive).toMatchObject({ motorMode: 'dual', frontMotorTemp: 28, rearMotorTemp: 29 })
    expect(state.ride).toEqual({ odometerKm: 134, tripKm: 0.8 })
    expect(judge(state, { connectedMs: 0, quietMs: 0, received: 240, dropped: 0 })).toEqual({ kind: 'ok' })
  })

  it('finds the new settings in every gear after a charge and a restart', () => {
    const { gears, versions, pack, drive, ride } = CHARGED_22
    const frames = [versions, pack, ...Object.values(gears), drive, ride].map(fromHex)
    for (const f of frames) expect(isValidFrame(f)).toBe(true)
    const state = fold(frames)
    for (const gear of [1, 2, 3]) {
      expect(state.gears[gear]).toMatchObject({ gear, eabsLevel: 3, frontStartLevel: 2, rearStartLevel: 2 })
    }
    expect(state.common).toMatchObject({ speedLimitPercent: 100, nominalVoltage: 60 })
    expect(state.pack).toMatchObject({ voltage: 55.6, soc: 22 })
    expect(state.drive).toMatchObject({ frontMotorTemp: 23, rearMotorTemp: 24 })
    expect(state.ride).toEqual({ odometerKm: 133, tripKm: 0 })
    expect(judge(state, { connectedMs: SILENCE_LIMIT_MS, quietMs: 0, received: 2340, dropped: 0 })).toEqual({ kind: 'ok' })
  })

  it.each([
    // On the display 60 V, and 23 °C in front.
    { soc: 66, report: CHARGED_66, voltage: 60.2, frontMotorTemp: 23, rearMotorTemp: 23, received: 2980 },
    // On the display 68 V, and 20 °C at the rear: a degree less, but not in the same second.
    { soc: 100, report: CHARGED_100, voltage: 68.1, frontMotorTemp: 20, rearMotorTemp: 21, received: 4360 },
  ])('reads what the display showed at $soc %', ({ soc, report, voltage, frontMotorTemp, rearMotorTemp, received }) => {
    const { gears, versions, pack, drive, ride } = report
    const frames = [versions, pack, ...Object.values(gears), drive, ride].map(fromHex)
    for (const f of frames) expect(isValidFrame(f)).toBe(true)
    const state = fold(frames)
    expect(state.pack).toEqual({ voltage, current: null, soc, soh: null })
    // Bit 7 of byte 11 is set, which is no motor mode.
    expect(state.drive).toMatchObject({ motorMode: 'dual', frontMotorTemp, rearMotorTemp })
    expect(state.ride).toEqual({ odometerKm: 133, tripKm: 0 })
    expect(judge(state, { connectedMs: SILENCE_LIMIT_MS, quietMs: 0, received, dropped: 0 })).toEqual({ kind: 'ok' })
  })
})

describe('state', () => {
  it('collects gears one by one and keeps their raw frames', () => {
    const state = fold([...demoFrames(1), ...demoFrames(3)])
    expect(Object.keys(state.gears)).toEqual(['1', '3'])
    expect(state.activeGear).toBe(3)
    expect(fromHex(state.gearFrames[1]!)).toEqual(demoFrames(1)[4])
  })

  it('remembers the faults, and that there are none', () => {
    expect(emptyState.faults).toBeNull()
    expect(fold([frame(0x54, {})]).faults).toEqual([])
    expect(fold([frame(0x54, { 4: 1 })]).faults).toEqual([{ index: 2, severity: 1 }])
  })

  it('logs unknown frames without touching the rest', () => {
    const state = fold([frame(0x99, { 2: 1 })])
    expect(state).toEqual({ ...emptyState, frames: { 99: expect.objectContaining({ count: 1 }) } })
  })
})

describe('verdict', () => {
  const start: Traffic = { connectedMs: 0, quietMs: 0, received: 140, dropped: 0 }
  const later: Traffic = { ...start, connectedMs: SILENCE_LIMIT_MS, received: 2000 }

  it('accepts a healthy scooter at once', () => {
    expect(judge(fold(demoFrames(1)), start)).toEqual({ kind: 'ok' })
  })

  it('waits before calling the scooter silent', () => {
    expect(judge(emptyState, { ...start, received: 0 }).kind).toBe('waiting')
    expect(judge(emptyState, { ...later, received: 0 }).kind).toBe('silent')
  })

  it('tells another protocol from silence', () => {
    expect(judge(emptyState, later).kind).toBe('garbled')
    // A frame or two that passed the CRC by chance, long ago.
    const lucky = { ...later, dropped: 1960, quietMs: 2 * SILENCE_LIMIT_MS }
    expect(judge(fold([demoFrames(1)[1]!]), lucky).kind).toBe('garbled')
  })

  it('notices that the stream has stopped', () => {
    expect(judge(fold(demoFrames(1)), { ...later, quietMs: SILENCE_LIMIT_MS }).kind).toBe('stalled')
  })

  it('names the frames that never came', () => {
    const only = (...ids: number[]) => fold(demoFrames(1).filter((f) => ids.includes(f[1]!)))
    expect(judge(only(0x52), start).kind).toBe('waiting')
    expect(judge(only(0x52), later)).toEqual({ kind: 'incomplete', missing: ['71', '72'] })
    expect(judge(only(0x71, 0x72), later)).toEqual({ kind: 'incomplete', missing: ['52'] })
  })

  it.each([
    ['an impossible nominal voltage', 0x71, { 3: 1, 6: 90, 11: 65, 15: 61 }, '61 В'],
    ['a gear that does not exist', 0x71, { 3: 0, 5: 15, 6: 90, 7: 100, 11: 65, 15: 60 }, 'передача 0'],
    ['a limit above 100 %', 0x71, { 3: 1, 6: 90, 11: 120, 15: 60 }, '120 %'],
    ['an empty current field', 0x52, { 2: 0x02, 3: 0x76, 8: 87 }, 'струм'],
    ['cells that do not add up to the pack', 0x53, { 14: 20, 15: 0x0f, 16: 0x50, 17: 0x0f, 18: 0x47 }, '20 комірок'],
    ['no motor on', 0x72, {}, 'жоден мотор'],
    ['cells in the wrong order', 0x53, { 14: 16, 15: 0x0f, 16: 0x47, 17: 0x0f, 18: 0x50 }, 'найслабша'],
  ])('does not trust valid frames with %s', (_, id, bytes, problem) => {
    const state = fold([...demoFrames(1), frame(id, bytes)])
    expect(judge(state, later)).toMatchObject({ kind: 'suspicious', problems: [expect.stringContaining(problem)] })
  })

  /** Like those of the demo, so that they agree with its other gears. */
  const settings = { 3: 1, 5: 15, 6: 90, 7: 100, 11: 65, 15: 60 }
  const battery = { 2: 0x02, 3: 0x76, 6: 0x27, 7: 0x18, 8: 87 }
  const word = (at: number, value: number) => ({ [at]: value >> 8, [at + 1]: value & 0xff })
  it.each<[string, number, (value: number) => Record<number, number>, number[], [value: number, problem: string][]]>([
    ['gear', 0x71, (v) => ({ ...settings, 3: v }), [1, 5], [[0, 'передача 0'], [6, 'передача 6']]],
    ['speed limit in %', 0x71, (v) => ({ ...settings, 11: v }), [0, 100], [[101, 'швидкості 101 %']]],
    ['protection temperature', 0x71, (v) => ({ ...settings, 7: v }), [0, 150], [[151, 'перегріву 151 °C'], [255, 'перегріву 255 °C']]],
    ['magnets of the speed sensor', 0x71, (v) => ({ ...settings, 5: v }), [0, 100], [[101, 'швидкості 101'], [255, 'швидкості 255']]],
    ['start strength in front', 0x71, (v) => ({ ...settings, 8: v }), [0, 5], [[6, 'старту 6'], [15, 'старту 15 на передачі 1']]],
    ['start strength at the rear', 0x71, (v) => ({ ...settings, 9: v }), [0, 5], [[6, 'старту 6']]],
    ['EABS', 0x71, (v) => ({ ...settings, 9: v << 4 }), [0, 5], [[6, 'EABS 6'], [15, 'EABS 15 на передачі 1']]],
    ['current in front', 0x71, (v) => ({ ...settings, 12: v }), [0, 50], [[51, 'мотора 51 А'], [255, 'мотора 255 А на передачі 1']]],
    ['current at the rear', 0x71, (v) => ({ ...settings, 13: v }), [0, 50], [[51, 'мотора 51 А']]],
    ['wheel in tenths of an inch', 0x71, (v) => ({ ...settings, 6: v }), [50, 150], [[49, 'колеса 4.9'], [151, 'колеса 15.1']]],
    ['nominal voltage', 0x71, (v) => ({ ...settings, 15: v }), [52, 60, 72], [[59, 'напруга 59 В'], [61, 'напруга 61 В']]],
    ['charge in %', 0x52, (v) => ({ ...battery, 8: v }), [0, 100], [[101, 'заряд 101 %'], [255, 'заряд 255 %']]],
    ['voltage in tenths of a volt', 0x52, (v) => ({ ...battery, ...word(2, v) }), [390, 750], [[389, '38.9 В'], [751, '75.1 В']]],
    ['current in tenths of an ampere, from -1000 A', 0x52, (v) => ({ ...battery, ...word(6, v) }), [7000, 13000], [[6999, '-300.1 А'], [13001, '300.1 А']]],
  ])('draws the line for the %s', (_, id, bytes, plausible, impossible) => {
    // Without the cell frame, which would have its own say about the voltage.
    const others = demoFrames(1).filter((f) => f[1] !== 0x53)
    const verdict = (value: number) => judge(fold([...others, frame(id, bytes(value))]), later)
    for (const value of plausible) expect(verdict(value)).toEqual({ kind: 'ok' })
    for (const [value, problem] of impossible) {
      expect(verdict(value)).toEqual({ kind: 'suspicious', problems: [expect.stringContaining(problem)] })
    }
  })

  it('lets the pack differ from its cells by 5 %', () => {
    // 16 cells from 3.90 to 3.95 V make 62.4 to 63.2 V.
    const cells = frame(0x53, { 14: 16, ...word(15, 3950), ...word(17, 3900) })
    const verdict = (tenths: number) => judge(fold([...demoFrames(1), cells, frame(0x52, { ...battery, ...word(2, tenths) })]), later).kind
    expect([593, 663].map(verdict)).toEqual(['ok', 'ok'])
    expect([592, 664].map(verdict)).toEqual(['suspicious', 'suspicious'])
  })

  it('does not trust a frame of nothing but FF or zeros', () => {
    const state = (blank: number) => fold([...demoFrames(1), frame(0x71, Object.fromEntries(Array.from({ length: 17 }, (_, i) => [i + 2, blank])))])
    for (const blank of [0x00, 0xff]) expect(judge(state(blank), later).kind).toBe('suspicious')
  })

  it.each<[string, number, number, string]>([
    ['nominal voltage', 15, 72, 'номінальна напруга 60 і 72 В'],
    ['protection temperature', 7, 0, 'захист від перегріву 110 і 0 °C'],
    ['wheel', 6, 85, 'розмір колеса 10 і 8.5'],
    ['magnets', 5, 15, 'магніти датчика швидкості 30 і 15'],
  ])('notices another %s in a gear, whichever gear is on', (_, at, value, problem) => {
    const { gears, pack, drive } = CHARGED_100
    const odd = fromHex(gears[2]!)
    odd[at] = value
    odd[19] = crc8(odd, 19)
    const read = fold([pack, gears[1]!, gears[3]!, drive].map(fromHex))
    expect(judge(read, later)).toEqual({ kind: 'ok' })
    const suspicious = { kind: 'suspicious', problems: [`на різних передачах різні числа: ${problem}`] }
    expect(judge(fold([odd], read), later)).toEqual(suspicious)
    expect(judge(fold([odd, fromHex(gears[3]!)], read), later)).toEqual(suspicious)
    // Set right again and read once more, it is forgotten.
    expect(judge(fold([odd, fromHex(gears[2]!)], read), later)).toEqual({ kind: 'ok' })
  })

  it('has nothing against a rider who changes a setting that is theirs to change', () => {
    // The gears not switched to since then still have the old number: only the factory's own have to agree.
    const state = fold([CHARGED_100.pack, LIMIT_90.gears[1]!, CHARGED_100.gears[2]!, CHARGED_100.drive].map(fromHex))
    expect(judge(state, later)).toEqual({ kind: 'ok' })
  })

  it('names every problem, not only the first', () => {
    const state = fold([...demoFrames(1), frame(0x71, { ...settings, 3: 7, 11: 101 }), frame(0x72, {})])
    expect(judge(state, later)).toEqual({
      kind: 'suspicious',
      problems: ['передача 7', 'ліміт швидкості 101 %', 'жоден мотор не позначено як увімкнений'],
    })
  })

  it('forgives noise as long as half of the bytes make sense', () => {
    const state = fold(demoFrames(1))
    expect(judge(state, { ...later, dropped: 1000 }).kind).toBe('ok')
    expect(judge(state, { ...later, dropped: 1001 }).kind).toBe('garbled')
    // The first seconds may start in the middle of anything.
    expect(judge(state, { ...start, dropped: 139 }).kind).toBe('ok')
  })

  it.each([0x00, 0xff])('does not mind cells that are not reported (%i)', (blank) => {
    // All of it, only the number of cells, only the highest cell, only the lowest one.
    for (const missing of [[14, 15, 16, 17, 18], [14], [15, 16], [17, 18]]) {
      const reported = { 14: 16, ...word(15, 3920), ...word(17, 3911) }
      const cells = frame(0x53, { ...reported, ...Object.fromEntries(missing.map((i) => [i, blank])) })
      expect(judge(fold([...demoFrames(1), cells]), later), `without ${missing}`).toEqual({ kind: 'ok' })
    }
  })

  it('accepts cells that are all the same, and cells without a pack voltage to compare with', () => {
    const cells = frame(0x53, { 14: 16, ...word(15, 3938), ...word(17, 3938) })
    expect(judge(fold([...demoFrames(1), cells]), later)).toEqual({ kind: 'ok' })
    expect(judge(fold([...demoFrames(1), cells, frame(0x52, { 8: 22 })]), later)).toEqual({ kind: 'ok' })
  })
})
