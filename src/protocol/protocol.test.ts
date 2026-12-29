import { describe, expect, it } from 'vitest'
import { demoFrames } from '../ble/demo'
import { decodeControl, decodeDrive, decodeFaults, decodePack, decodeRide, speedKmh } from './decode'
import { BOTH_MOTORS, CHARGED_22, DRIVE_FRAME, EMPTY_BATTERY, FRONT_ONLY, GEAR_FRAMES, LIMIT_90, REAR_ONLY, RIDE_FRAME } from './fixtures/blade-mini-ultra'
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
    expect(state.pack).toEqual({ voltage: null, current: null, soc: 73, soh: null })
    expect(judge(state, { connectedMs: SILENCE_LIMIT_MS, quietMs: 0, received: 4040, dropped: 0 })).toEqual({ kind: 'ok' })
  })

  it('agrees with the display and the stock app on an empty battery', () => {
    const { gears, versions, pack, drive, ride } = EMPTY_BATTERY
    const frames = [versions, pack, ...Object.values(gears), drive, ride].map(fromHex)
    for (const f of frames) expect(isValidFrame(f)).toBe(true)
    const state = fold(frames)
    // 0 % is a reading, not a missing value.
    expect(state.pack).toEqual({ voltage: null, current: null, soc: 0, soh: null })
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
    expect(state.pack).toMatchObject({ soc: 22 })
    expect(state.drive).toMatchObject({ frontMotorTemp: 23, rearMotorTemp: 24 })
    expect(state.ride).toEqual({ odometerKm: 133, tripKm: 0 })
    expect(judge(state, { connectedMs: SILENCE_LIMIT_MS, quietMs: 0, received: 2340, dropped: 0 })).toEqual({ kind: 'ok' })
  })
})

describe('state', () => {
  it('collects gears one by one and keeps their raw frames', () => {
    const state = fold([...demoFrames(1), ...demoFrames(3)])
    expect(Object.keys(state.gears)).toEqual(['1', '3'])
    expect(state.activeGear).toBe(3)
    expect(fromHex(state.gearFrames[1]!)).toEqual(demoFrames(1)[4])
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
    ['a gear that does not exist', 0x71, { 3: 0, 6: 90, 11: 65, 15: 60 }, 'передача 0'],
    ['a limit above 100 %', 0x71, { 3: 1, 6: 90, 11: 120, 15: 60 }, '120 %'],
    ['an empty current field', 0x52, { 2: 0x02, 3: 0x76, 8: 87 }, 'струм'],
    ['cells that do not add up to the pack', 0x53, { 14: 20, 15: 0x0f, 16: 0x50, 17: 0x0f, 18: 0x47 }, '20 комірок'],
    ['no motor on', 0x72, {}, 'жоден мотор'],
    ['cells in the wrong order', 0x53, { 14: 16, 15: 0x0f, 16: 0x47, 17: 0x0f, 18: 0x50 }, 'найслабша'],
  ])('does not trust valid frames with %s', (_, id, bytes, problem) => {
    const state = fold([...demoFrames(1), frame(id, bytes)])
    expect(judge(state, later)).toMatchObject({ kind: 'suspicious', problems: [expect.stringContaining(problem)] })
  })

  it.each([0x00, 0xff])('does not mind cells that are not reported (%i)', (blank) => {
    const cells = frame(0x53, Object.fromEntries([14, 15, 16, 17, 18].map((i) => [i, blank])))
    expect(judge(fold([...demoFrames(1), cells]), later)).toEqual({ kind: 'ok' })
  })
})
