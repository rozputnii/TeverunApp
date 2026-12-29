import { describe, expect, it } from 'vitest'
import { decodeCells, decodeControl, decodeDrive, decodeFaults, decodePack, decodeRide, decodeVersions } from './decode'
import * as recorded from './fixtures/blade-mini-ultra'
import { crc8, FrameSplitter, fromHex, isValidFrame } from './frame'

/** Every frame ever recorded from the owner's scooter, once. */
const FRAMES = [...new Set(JSON.stringify(recorded).match(/55(?: [0-9A-F]{2}){19}/g))].map(fromHex)
const { gears, versions, pack, drive, ride } = recorded.CHARGED_22

type Bits = [byte: number, mask: number, field: string]

/** Flips every payload bit in turn and tells which decoded values move with it. */
function expectMap(hex: string, decode: (f: Uint8Array) => object, map: Bits[]) {
  const frame = fromHex(hex)
  const before = Object.entries(decode(frame))
  for (let byte = 2; byte <= 18; byte++) {
    for (let bit = 0; bit < 8; bit++) {
      const other = frame.slice()
      other[byte]! ^= 1 << bit
      const after = Object.entries(decode(other))
      const moved = before.filter(([, value], i) => value !== after[i]![1]).map(([field]) => field)
      const expected = map.filter(([b, mask]) => b === byte && (mask >> bit) & 1).map(([, , field]) => field)
      expect(moved, `byte ${byte}, bit ${bit}`).toEqual(expected)
    }
  }
}

// Neighbouring settings share bytes, and a write will have to leave the neighbours alone.
describe('every value comes from its own bits and from nothing else', () => {
  it('in the settings', () => {
    const decode = (f: Uint8Array) => ({ ...decodeControl(f).gear, ...decodeControl(f).common })
    expectMap(gears[1]!, decode, [
      [3, 0xff, 'gear'],
      [4, 0b0000_0110, 'cruise'],
      [4, 0b0000_1000, 'abs'],
      [4, 0b0100_0000, 'startMode'],
      [5, 0xff, 'motorPolePairs'],
      [6, 0xff, 'wheel'],
      [7, 0xff, 'protectionTemp'],
      [8, 0x0f, 'frontStartLevel'],
      [9, 0x0f, 'rearStartLevel'],
      [9, 0xf0, 'eabsLevel'],
      [11, 0xff, 'speedLimitPercent'],
      [12, 0xff, 'frontCurrent'],
      [13, 0xff, 'rearCurrent'],
      [15, 0xff, 'nominalVoltage'],
      [17, 0b0000_0001, 'eco'],
      [17, 0b0000_0010, 'miles'],
      [17, 0b0000_0100, 'antiTheft'],
      [17, 0b0001_0000, 'tractionControl'],
      [18, 0b0000_0111, 'sleepTimer'],
      [18, 0b1111_1000, 'powerOffTimer'],
    ])
  })

  it('in the motor frame', () => {
    expectMap(drive, decodeDrive, [
      [3, 0b1000, 'motorMode'],
      [9, 0xff, 'frontMotorTemp'],
      [11, 0b1000, 'motorMode'],
      [15, 0xff, 'speedRaw'],
      [16, 0xff, 'speedRaw'],
      [17, 0xff, 'rearMotorTemp'],
    ])
  })

  it('in the trip frame', () => {
    expectMap(ride, decodeRide, [
      [6, 0xff, 'tripKm'],
      [7, 0xff, 'tripKm'],
      [8, 0xff, 'odometerKm'],
      [9, 0xff, 'odometerKm'],
      [10, 0xff, 'odometerKm'],
    ])
  })

  it('in the cell frame', () => {
    expectMap(`55 53${' 00'.repeat(18)}`, decodeCells, [
      [12, 0xff, 'cycles'],
      [13, 0xff, 'cycles'],
      [14, 0xff, 'cellCount'],
      [15, 0xff, 'maxCellMv'],
      [16, 0xff, 'maxCellMv'],
      [17, 0xff, 'minCellMv'],
      [18, 0xff, 'minCellMv'],
    ])
  })
})

describe('decoding, byte by byte', () => {
  const frame = (id: number, bytes: number[]) => Uint8Array.from([0x55, id, ...bytes, ...Array(18 - bytes.length).fill(0)])

  it.each([
    [0b000, 'off'],
    [0b010, 'auto'],
    [0b100, 'manual'],
    [0b110, 'manual'],
  ])('reads cruise control from the bits %i as %s', (bits, cruise) => {
    expect(decodeControl(frame(0x71, [0, 1, bits])).common.cruise).toBe(cruise)
  })

  it('reads a battery that reports everything', () => {
    // 63.0 V, 25.5 A, 87 % of charge, 99 % of health.
    expect(decodePack(frame(0x52, [0x02, 0x76, 0, 0, 0x28, 0x0f, 87, 99]))).toEqual({ voltage: 63, current: 25.5, soc: 87, soh: 99 })
  })

  it('takes only the charge and the voltage from the battery frame of the owner', () => {
    expect(decodePack(fromHex(pack))).toEqual({ voltage: 55.6, current: null, soc: 22, soh: null })
  })

  it('finds the lost byte of the voltage at any charge, also under load or while charging', () => {
    for (let soc = 0; soc <= 100; soc++) {
      // What 16 cells may have at this charge, give or take 10 V.
      const usual = 480 + 2 * soc
      for (let volts = usual - 100; volts <= usual + 100; volts++) {
        const { voltage } = decodePack(frame(0x52, [0, 0, 0, volts & 0xff, 0, 0, soc]))
        expect(voltage, `${volts / 10} V at ${soc} %`).toBe(volts & 0xff ? volts / 10 : null)
      }
    }
  })

  it('reads big numbers from all of their bytes', () => {
    expect(decodeRide(frame(0x73, [0, 0, 0, 0, 0x01, 0x02, 0x01, 0x02, 0x03]))).toEqual({ tripKm: 25.8, odometerKm: 66051 })
    expect(decodeCells(frame(0x53, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 44, 16, 15, 80, 15, 71]))).toEqual({
      cycles: 300,
      cellCount: 16,
      maxCellMv: 3920,
      minCellMv: 3911,
    })
  })

  it('does not take a missing motor temperature for 0 °C', () => {
    expect(decodeDrive(frame(0x72, []))).toMatchObject({ frontMotorTemp: null, rearMotorTemp: null })
  })

  it('lists faults with their place and a level up to 3', () => {
    expect(decodeFaults(frame(0x54, []))).toEqual([])
    expect(decodeFaults(frame(0x54, Array(17).fill(0xff)))).toEqual([])
    expect(decodeFaults(frame(0x54, [1, 0, 2, ...Array(13).fill(0), 4]))).toEqual([
      { index: 0, severity: 1 },
      { index: 2, severity: 2 },
      { index: 16, severity: 3 },
    ])
  })

  it('reads versions, and tells a missing one from 0.0.0', () => {
    expect(decodeVersions(fromHex(versions))).toEqual({ software: '2.0.19', hardware: null })
    expect(decodeVersions(frame(0x43, [0xff, 0xff, 0xff, 0xff, 1, 2, 0]))).toEqual({ software: null, hardware: '1.2.0' })
  })
})

describe('the stream', () => {
  it('has the documented checksum in every recorded frame', () => {
    expect(FRAMES.length).toBeGreaterThan(20)
    for (const frame of FRAMES) expect(isValidFrame(frame)).toBe(true)
  })

  it('notices any single damaged bit', () => {
    for (const frame of FRAMES) {
      for (let bit = 0; bit < 160; bit++) {
        const damaged = frame.slice()
        damaged[bit >> 3]! ^= 1 << (bit & 7)
        expect(isValidFrame(damaged), `bit ${bit}`).toBe(false)
      }
    }
  })

  it('refuses a frame of another length or with another header', () => {
    const frame = FRAMES[0]!
    expect(isValidFrame(frame.slice(0, 19))).toBe(false)
    expect(isValidFrame(Uint8Array.from([...frame, 0]))).toBe(false)
    const outgoing = frame.slice()
    outgoing[0] = 0xaa
    outgoing[19] = crc8(outgoing, 19)
    expect(isValidFrame(outgoing)).toBe(false)
  })

  it.each([0, 1, 3, 25])('finds every frame however it is cut, with %i bytes of noise in between', (gap) => {
    const bytes = FRAMES.flatMap((f) => [...Array(gap).fill(0x13), ...f])
    for (let size = 1; size <= 64; size++) {
      const splitter = new FrameSplitter()
      const found: Uint8Array[] = []
      for (let i = 0; i < bytes.length; i += size) found.push(...splitter.push(Uint8Array.from(bytes.slice(i, i + size))))
      expect(found, `in pieces of ${size}`).toEqual(FRAMES)
      expect(splitter).toMatchObject({ received: bytes.length, dropped: gap * FRAMES.length })
    }
  })

  it('loses only the damaged frame, not the ones around it', () => {
    const [before, broken, after] = FRAMES as [Uint8Array, Uint8Array, Uint8Array]
    const damaged = broken.slice()
    damaged[9]! ^= 0x40
    const splitter = new FrameSplitter()
    expect(splitter.push(Uint8Array.from([...before, ...damaged, ...after]))).toEqual([before, after])
    expect(splitter.dropped).toBe(20)
  })

  it('starts from nothing after a reset', () => {
    const splitter = new FrameSplitter()
    splitter.push(Uint8Array.from([1, 2, 3, ...FRAMES[0]!, ...FRAMES[1]!.slice(0, 5)]))
    splitter.reset()
    expect(splitter).toMatchObject({ received: 0, dropped: 0, unparsed: [] })
    expect(splitter.push(FRAMES[1]!)).toEqual([FRAMES[1]])
  })

  it('keeps only the first 40 bytes that made no frame', () => {
    const splitter = new FrameSplitter()
    splitter.push(Uint8Array.from({ length: 300 }, (_, i) => i % 0x50))
    expect(splitter.unparsed).toEqual(Array.from({ length: 40 }, (_, i) => i))
  })
})
