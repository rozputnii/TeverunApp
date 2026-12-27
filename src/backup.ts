import type { ScooterState } from './protocol/state'

export const BACKUP_FORMAT = 'teverun-backup'

export interface Backup {
  format: typeof BACKUP_FORMAT
  version: 1
  createdAt: string
  scooter: string
  /** Raw frames, exactly as the scooter sent them. Restoring relies on these, not on decoded values. */
  raw: { gears: Record<number, string>; drive: string | null; ride: string | null }
  decoded: { gears: ScooterState['gears']; common: ScooterState['common']; motorMode: string | null }
  software: string | null
}

export function makeBackup(state: ScooterState, scooter: string, now: Date): Backup {
  return {
    format: BACKUP_FORMAT,
    version: 1,
    createdAt: now.toISOString(),
    scooter,
    raw: {
      gears: state.gearFrames,
      drive: state.frames['72']?.lastHex ?? null,
      ride: state.frames['73']?.lastHex ?? null,
    },
    decoded: { gears: state.gears, common: state.common, motorMode: state.drive?.motorMode ?? null },
    software: state.versions?.software ?? null,
  }
}

export function backupFileName(now: Date): string {
  return `blade-${now.toISOString().slice(0, 16).replace(/[T:]/g, '-')}.teverun.json`
}
