/**
 * Frames of the owner's scooter (T1…, firmware 2.0.19), saved at a standstill on 2026-12-27.
 * They come from a backup, so 55 43 and 55 52 to 55 54 are missing. The scooter's name stays out.
 */
export const GEAR_FRAMES: Record<number, string> = {
  1: '55 71 00 01 00 1E 64 6E 51 51 14 50 0F 0F 30 3C 00 00 23 E8',
  2: '55 71 00 02 00 1E 64 6E 51 51 14 50 0F 0F 30 3C 00 02 23 C4',
  3: '55 71 00 03 00 1E 64 6E 51 51 3C 50 19 19 30 3C 00 00 23 57',
}

/** Front motor only, with a bit in byte 11 that nobody has documented. */
export const DRIVE_FRAME = '55 72 00 08 00 00 00 75 30 14 00 80 00 00 00 75 30 15 00 86'

export const RIDE_FRAME = '55 73 00 00 00 00 00 00 00 00 6C 00 00 49 00 3C 00 FF FF B2'

interface Report {
  gears: Record<number, string>
  versions: string
  pack: string
  drive: string
  ride: string
}

/**
 * A copied report of the same scooter, an hour later: front motor only ("F" on the front wheel of the
 * display), units switched to miles. 55 41, 55 53 and 55 54 never came.
 */
export const FRONT_ONLY: Report = {
  gears: {
    1: '55 71 00 01 00 1E 64 6E 51 51 14 50 0F 0F 30 3C 00 02 23 C2',
    2: '55 71 00 02 00 1E 64 6E 51 51 14 50 0F 0F 30 3C 00 02 23 C4',
    3: '55 71 00 03 00 1E 64 6E 51 51 3C 50 19 19 30 3C 00 02 23 7D',
  },
  versions: '55 43 02 00 13 01 00 01 02 2D 00 00 00 00 03 01 7C 31 02 4E',
  /** No current, and of the voltage only the low byte; the charge stands in four bytes. */
  pack: '55 52 00 00 00 66 00 00 49 49 49 49 00 00 00 00 00 00 00 68',
  drive: '55 72 00 08 00 00 00 75 30 15 00 00 00 00 00 75 30 15 00 51',
  ride: RIDE_FRAME,
}

/** The next report, after the owner switched on both motors and km in the stock app. */
export const BOTH_MOTORS: Report = {
  gears: {
    1: '55 71 00 01 00 1E 64 6E 51 51 14 50 0F 0F 30 3C 00 00 23 E8',
    2: '55 71 00 02 00 1E 64 6E 51 51 14 50 0F 0F 30 3C 00 00 23 EE',
    3: '55 71 00 03 00 1E 64 6E 51 51 3C 50 19 19 30 3C 00 00 23 57',
  },
  versions: '55 43 02 00 13 01 00 01 02 2D 00 00 00 00 00 00 00 31 00 6D',
  pack: FRONT_ONLY.pack,
  drive: '55 72 00 08 00 00 00 75 30 15 00 08 00 00 00 75 30 15 00 C9',
  ride: '55 73 00 00 00 00 00 00 00 00 6C 00 00 49 00 3C 7C FF FF 2F',
}

/** The last report: rear motor only, still in km. The undocumented bit of byte 11 is back. */
export const REAR_ONLY: Report = {
  gears: { 3: BOTH_MOTORS.gears[3]! },
  versions: BOTH_MOTORS.versions,
  pack: FRONT_ONLY.pack,
  drive: '55 72 00 00 00 00 00 75 30 15 00 88 00 00 00 75 30 15 00 66',
  ride: RIDE_FRAME,
}

/** Both motors again, with the speed limit at 90 % instead of 80 %. */
export const LIMIT_90: Report = {
  gears: {
    1: '55 71 00 01 00 1E 64 6E 51 51 14 5A 0F 0F 30 3C 00 00 23 56',
    2: '55 71 00 02 00 1E 64 6E 51 51 14 5A 0F 0F 30 3C 00 00 23 50',
    3: '55 71 00 03 00 1E 64 6E 51 51 3C 5A 19 19 30 3C 00 00 23 E9',
  },
  versions: BOTH_MOTORS.versions,
  pack: FRONT_ONLY.pack,
  drive: BOTH_MOTORS.drive,
  ride: '55 73 00 00 00 43 00 00 00 00 6C 00 00 49 00 3C 00 FF FF 75',
}

/**
 * 2026-12-29, the battery ridden empty: 0 % and 48 V on the display. Only gear 1 was read. The owner had set the limit to
 * 100 %, EABS to 3 and the start strength to 2 since the last report.
 */
export const EMPTY_BATTERY: Report = {
  gears: { 1: '55 71 00 01 00 1E 64 6E 32 32 14 64 0F 0F 30 3C 00 00 23 3D' },
  versions: BOTH_MOTORS.versions,
  pack: '55 52 00 00 00 E7 00 00 00 00 00 00 00 00 00 00 00 00 00 F4',
  drive: '55 72 00 08 00 00 00 75 30 1C 00 08 00 00 00 75 30 1D 00 40',
  ride: '55 73 00 00 01 49 00 08 00 00 86 00 00 00 00 3C 00 FF FF D6',
}

/**
 * The same day after about 73 minutes on the charger and a restart: 22 % on the display. All gears carry the new settings.
 * The trip starts from 0 again, and the odometer has gone back from 134 to 133 km.
 */
export const CHARGED_22: Report = {
  gears: {
    1: EMPTY_BATTERY.gears[1]!,
    2: '55 71 00 02 00 1E 64 6E 32 32 14 64 0F 0F 30 3C 00 00 23 3B',
    3: '55 71 00 03 00 1E 64 6E 32 32 3C 64 19 19 30 3C 00 00 23 82',
  },
  versions: BOTH_MOTORS.versions,
  pack: '55 52 00 00 00 2C 00 00 16 16 16 16 00 00 00 00 00 00 00 4E',
  drive: '55 72 00 08 00 00 00 75 30 17 00 08 00 00 00 75 30 18 00 F0',
  ride: '55 73 00 00 00 00 00 00 00 00 85 00 00 16 00 3C 00 FF FF 51',
}

/**
 * The same evening after about six hours on the charger. The display showed 66 %, 60 V, 23 °C in front, 133 km, a trip of 0
 * and P. The owner's backup of the same minute holds the same gears, drive and ride.
 */
export const CHARGED_66: Report = {
  gears: CHARGED_22.gears,
  versions: BOTH_MOTORS.versions,
  pack: '55 52 00 00 00 5A 00 00 42 42 42 42 00 00 00 00 00 00 00 89',
  drive: '55 72 00 08 00 00 00 75 30 17 00 88 00 00 00 75 30 17 00 8C',
  ride: '55 73 00 00 00 00 00 00 00 00 85 00 00 42 00 3C 00 FF FF 1D',
}

/**
 * The next day, the battery full. The display showed 100 %, 68 V, 20 °C at the rear and P. The owner's backup, made twelve
 * seconds later, holds the same gears, drive and ride.
 */
export const CHARGED_100: Report = {
  gears: CHARGED_22.gears,
  versions: BOTH_MOTORS.versions,
  pack: '55 52 00 00 00 A9 00 00 64 64 64 64 00 00 00 00 00 00 00 FE',
  drive: '55 72 00 08 00 00 00 75 30 14 00 88 00 00 00 75 30 15 00 1E',
  ride: '55 73 00 00 00 00 00 00 00 00 85 00 00 64 00 3C 00 FF FF D0',
}
