/**
 * Frames of the owner's scooter (T1…, firmware 2.0.19), saved at a standstill on 2026-12-27.
 * They come from a backup, so 55 43 and 55 52 to 55 54 are missing. The scooter's name stays out.
 */
export const GEAR_FRAMES: Record<number, string> = {
  1: '55 71 00 01 00 1E 64 6E 51 51 14 50 0F 0F 30 3C 00 00 23 E8',
  2: '55 71 00 02 00 1E 64 6E 51 51 14 50 0F 0F 30 3C 00 02 23 C4',
  3: '55 71 00 03 00 1E 64 6E 51 51 3C 50 19 19 30 3C 00 00 23 57',
}

/** The motor mode at that moment is unknown: byte 11 has bit 7 set, which nobody has documented. */
export const DRIVE_FRAME = '55 72 00 08 00 00 00 75 30 14 00 80 00 00 00 75 30 15 00 86'

export const RIDE_FRAME = '55 73 00 00 00 00 00 00 00 00 6C 00 00 49 00 3C 00 FF FF B2'
