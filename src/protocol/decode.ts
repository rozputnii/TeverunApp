const bit = (byte: number, index: number) => ((byte >> index) & 1) === 1
const u16 = (f: Uint8Array, i: number) => (f[i]! << 8) | f[i + 1]!
const tenths = (raw: number) => Math.round(raw) / 10

export type Cruise = 'off' | 'auto' | 'manual'
export type MotorMode = 'dual' | 'rear' | 'front' | 'none'

/**
 * Values the frame carries for every gear. Byte 10 is left out: the description calls it the speed
 * limit of the gear, but on the owner's scooter it is neither a speed nor a setting. The raw frame
 * keeps it.
 */
export interface GearSettings {
  gear: number
  frontStartLevel: number
  rearStartLevel: number
  eabsLevel: number
  frontCurrent: number
  rearCurrent: number
}

/** Values shared by all gears. */
export interface CommonSettings {
  /** Percent, not km/h. It acts on gears 2 and 3; gear 1 is locked at 15 km/h. */
  speedLimitPercent: number
  abs: boolean
  cruise: Cruise
  startMode: boolean
  tractionControl: boolean
  eco: boolean
  /** What the display shows. The limits stay the same numbers either way. */
  miles: boolean
  antiTheft: boolean
  wheel: number
  motorPolePairs: number
  protectionTemp: number
  nominalVoltage: number
  sleepTimer: number
  powerOffTimer: number
}

export function decodeControl(f: Uint8Array): { gear: GearSettings; common: CommonSettings } {
  const control = f[4]!
  const flags = f[17]!
  const cruiseLevel = (Number(bit(control, 2)) << 1) | Number(bit(control, 1))
  return {
    gear: {
      gear: f[3]!,
      frontStartLevel: f[8]! & 0x0f,
      rearStartLevel: f[9]! & 0x0f,
      eabsLevel: f[9]! >> 4,
      frontCurrent: f[12]!,
      rearCurrent: f[13]!,
    },
    common: {
      speedLimitPercent: f[11]!,
      abs: bit(control, 3),
      cruise: cruiseLevel === 0 ? 'off' : cruiseLevel === 1 ? 'auto' : 'manual',
      startMode: bit(control, 6),
      eco: bit(flags, 0),
      miles: bit(flags, 1),
      antiTheft: bit(flags, 2),
      tractionControl: bit(flags, 4),
      wheel: tenths(f[6]!),
      motorPolePairs: f[5]!,
      protectionTemp: f[7]!,
      nominalVoltage: f[15]!,
      sleepTimer: f[18]! & 0x07,
      powerOffTimer: (f[18]! >> 3) & 0x1f,
    },
  }
}

export interface Drive {
  motorMode: MotorMode
  speedRaw: number
  frontMotorTemp: number | null
  rearMotorTemp: number | null
}

export function decodeDrive(f: Uint8Array): Drive {
  // Bit 7 of byte 11 comes and goes in any mode and says nothing about it.
  const front = bit(f[3]!, 3)
  const rear = bit(f[11]!, 3)
  return {
    motorMode: front && rear ? 'dual' : rear ? 'rear' : front ? 'front' : 'none',
    speedRaw: u16(f, 15),
    frontMotorTemp: f[9]! || null,
    rearMotorTemp: f[17]! || null,
  }
}

/** Raw speed is a period, so standing still reads as a huge value (or zero before the first turn). */
export function speedKmh(speedRaw: number, wheel: number): number {
  if (speedRaw === 0 || speedRaw >= 3000) return 0
  const speed = (287 * wheel) / speedRaw
  return speed <= 0.5 ? 0 : speed
}

export interface Pack {
  /** Null when the scooter does not tell it, like the current and the health. */
  voltage: number | null
  current: number | null
  soc: number
  soh: number | null
}

export function decodePack(f: Uint8Array): Pack {
  const soc = f[8]!
  const voltage = u16(f, 2)
  // A battery that powers the scooter is never at 0 V, so the fields next to it are empty as well.
  if (voltage === 0) return { voltage: voltageWithoutHighByte(f[5]!, soc), current: null, soc, soh: null }
  return { voltage: tenths(voltage), current: tenths(u16(f, 6) - 10000), soc, soh: f[9]! }
}

/**
 * The owner's scooter sends 60.2 V, which is 02 5A, as 5A. The lost part is a multiple of 25.6 V, so the charge tells
 * which one: 16 cells have about 48 V when they are empty and 67 V when they are full. Zero is 51.2 V or an empty field,
 * and nobody can tell which.
 */
function voltageWithoutHighByte(low: number, soc: number): number | null {
  if (low === 0) return null
  const expected = 480 + 1.9 * soc
  return tenths(low + 256 * Math.round((expected - low) / 256))
}

export interface Cells {
  cycles: number
  cellCount: number
  maxCellMv: number
  minCellMv: number
}

export function decodeCells(f: Uint8Array): Cells {
  return { cycles: u16(f, 12), cellCount: f[14]!, maxCellMv: u16(f, 15), minCellMv: u16(f, 17) }
}

export interface Fault {
  index: number
  severity: number
}

/** t[17] doubles as the charge status, so it is not reported as a fault. */
export function decodeFaults(f: Uint8Array): Fault[] {
  const faults: Fault[] = []
  for (let i = 2; i <= 18; i++) {
    if (i !== 17 && f[i]! > 0 && f[i] !== 0xff) faults.push({ index: i - 2, severity: Math.min(f[i]!, 3) })
  }
  return faults
}

export interface Ride {
  odometerKm: number
  tripKm: number
}

export function decodeRide(f: Uint8Array): Ride {
  return { tripKm: tenths(u16(f, 6)), odometerKm: (f[8]! << 16) | (f[9]! << 8) | f[10]! }
}

export interface Versions {
  software: string | null
  hardware: string | null
}

export function decodeVersions(f: Uint8Array): Versions {
  const at = (i: number) => (f[i]! > 0 && f[i] !== 0xff ? `${f[i]}.${f[i + 1]}.${f[i + 2]}` : null)
  return { software: at(2), hardware: at(6) }
}
