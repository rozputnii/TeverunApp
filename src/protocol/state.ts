import {
  decodeCells,
  decodeControl,
  decodeDrive,
  decodeFaults,
  decodePack,
  decodeRide,
  decodeVersions,
  type Cells,
  type CommonSettings,
  type Drive,
  type Fault,
  type GearSettings,
  type Pack,
  type Ride,
  type Versions,
} from './decode'
import { toHex } from './frame'

export interface FrameLogEntry {
  count: number
  lastHex: string
}

export interface ScooterState {
  activeGear: number | null
  /** Only the active gear is ever reported, so gears show up here one at a time. */
  gears: Record<number, GearSettings>
  /** The untouched 55 71 frame of every gear: the source of truth for a backup. */
  gearFrames: Record<number, string>
  common: CommonSettings | null
  /** The settings as they were first read, to tell what has changed since the scooter was connected. */
  first: { common: CommonSettings; gears: Record<number, GearSettings> } | null
  drive: Drive | null
  pack: Pack | null
  cells: Cells | null
  faults: Fault[] | null
  ride: Ride | null
  versions: Versions | null
  frames: Record<string, FrameLogEntry>
}

export const emptyState: ScooterState = {
  activeGear: null,
  gears: {},
  gearFrames: {},
  common: null,
  first: null,
  drive: null,
  pack: null,
  cells: null,
  faults: null,
  ride: null,
  versions: null,
  frames: {},
}

/** Folds one validated frame into the state. Unknown frames are only logged. */
export function applyFrame(state: ScooterState, frame: Uint8Array): ScooterState {
  const hex = toHex(frame)
  const id = hex.slice(3, 5)
  const next: ScooterState = {
    ...state,
    frames: { ...state.frames, [id]: { count: (state.frames[id]?.count ?? 0) + 1, lastHex: hex } },
  }
  switch (id) {
    case '43':
      return { ...next, versions: decodeVersions(frame) }
    case '52':
      return { ...next, pack: decodePack(frame) }
    case '53':
      return { ...next, cells: decodeCells(frame) }
    case '54':
      return { ...next, faults: decodeFaults(frame) }
    case '71': {
      const { gear, common } = decodeControl(frame)
      return {
        ...next,
        activeGear: gear.gear,
        common,
        first: { common: state.first?.common ?? common, gears: { [gear.gear]: gear, ...state.first?.gears } },
        gears: { ...state.gears, [gear.gear]: gear },
        gearFrames: { ...state.gearFrames, [gear.gear]: hex },
      }
    }
    case '72':
      return { ...next, drive: decodeDrive(frame) }
    case '73':
      return { ...next, ride: decodeRide(frame) }
    default:
      return next
  }
}
