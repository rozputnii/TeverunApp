import { describe, expect, it } from 'vitest'
import { demoFrames } from '../ble/demo'
import { decodeControl, decodeDrive, decodeFaults, decodePack, decodeRide, speedKmh } from './decode'
import { DRIVE_FRAME, GEAR_FRAMES, RIDE_FRAME } from './fixtures/blade-mini-ultra'
import { crc8, FrameSplitter, fromHex, handshakeFrame, isValidFrame, sealFrame, toHex } from './frame'
import { applyFrame, emptyState, type ScooterState } from './state'
import { judge, SILENCE_LIMIT_MS } from './verdict'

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
    expect(splitter.dropped).toBe(2)
  })

  it('drops a frame with a damaged byte', () => {
    const f = demoFrames(1)[4]!.slice()
    f[10]! ^= 1
    expect(new FrameSplitter().push(f)).toEqual([])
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
      speedLimit: 35,
      frontStartLevel: 4,
      rearStartLevel: 5,
      eabsLevel: 3,
      frontCurrent: 18,
      rearCurrent: 20,
    })
    expect(common).toMatchObject({
      abs: true,
      cruise: 'auto',
      startMode: true,
      eco: true,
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
    [0, 0, 'unknown'],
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
    [1, 20, 15],
    [2, 20, 15],
    [3, 60, 25],
  ])('reads gear %i with a limit of %i', (gear, speedLimit, current) => {
    expect(decodeControl(fromHex(GEAR_FRAMES[gear]!)).gear).toEqual({
      gear,
      speedLimit,
      frontStartLevel: 1,
      rearStartLevel: 1,
      eabsLevel: 5,
      frontCurrent: current,
      rearCurrent: current,
    })
  })

  it('reads the same shared settings in every gear', () => {
    const [first, ...rest] = Object.values(GEAR_FRAMES).map((hex) => decodeControl(fromHex(hex)).common)
    expect(first).toMatchObject({ mainSpeedLimit: 80, wheel: 10, nominalVoltage: 60, protectionTemp: 110, motorPolePairs: 30 })
    for (const common of rest) expect(common).toEqual(first)
  })

  it('does not guess the motor mode from an undocumented bit', () => {
    expect(drive.motorMode).toBe('unknown')
  })

  it('stands still, with 108 km on the odometer', () => {
    expect(speedKmh(drive.speedRaw, 10)).toBe(0)
    expect(decodeRide(fromHex(RIDE_FRAME)).odometerKm).toBe(108)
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
  const later = SILENCE_LIMIT_MS + 1

  it('accepts a healthy scooter', () => {
    expect(judge(fold(demoFrames(1)), 0)).toEqual({ kind: 'ok' })
  })

  it('waits before calling the scooter silent', () => {
    expect(judge(emptyState, 1000).kind).toBe('waiting')
    expect(judge(emptyState, later).kind).toBe('silent')
  })

  it('notices missing settings', () => {
    expect(judge(fold([demoFrames(1)[1]!]), later).kind).toBe('no-settings')
  })

  it('does not trust valid frames with impossible values', () => {
    const state = fold([...demoFrames(1), frame(0x71, { 3: 1, 6: 90, 15: 61 })])
    expect(judge(state, later)).toMatchObject({ kind: 'suspicious', problems: [expect.stringContaining('61 В')] })
  })
})
