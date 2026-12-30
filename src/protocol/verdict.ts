import { decodeControl, type CommonSettings } from './decode'
import { fromHex } from './frame'
import type { ScooterState } from './state'

export type Verdict =
  | { kind: 'waiting' }
  | { kind: 'silent' }
  /** Bytes arrive, but most of them make no valid frame. */
  | { kind: 'garbled' }
  /** The stream was fine and then stopped, although the link is still up. */
  | { kind: 'stalled' }
  | { kind: 'incomplete'; missing: string[] }
  | { kind: 'suspicious'; problems: string[] }
  | { kind: 'ok' }

export interface Traffic {
  connectedMs: number
  /** Time since the last valid frame. */
  quietMs: number
  /** Bytes received, valid or not, and those of them that made no frame. */
  received: number
  dropped: number
}

const NOMINAL_VOLTAGES = [36, 48, 52, 60, 72, 84]

/** How long a healthy scooter may stay silent. Longer than the 6.5 s between two greetings. */
export const SILENCE_LIMIT_MS = 10_000

/**
 * Decides whether the scooter speaks the documented protocol. A valid CRC only proves the framing;
 * the values must also make physical sense before anyone thinks about writing settings.
 */
export function judge(state: ScooterState, { connectedMs, quietMs, received, dropped }: Traffic): Verdict {
  const waiting = connectedMs < SILENCE_LIMIT_MS
  const noFrames = Object.keys(state.frames).length === 0
  if (noFrames && waiting) return { kind: 'waiting' }
  if (received === 0) return { kind: 'silent' }
  // One frame in 256 passes the CRC by chance, so a few valid ones do not make the protocol right.
  if (noFrames || (!waiting && dropped > received / 2)) return { kind: 'garbled' }
  if (quietMs >= SILENCE_LIMIT_MS) return { kind: 'stalled' }

  const { common, pack, drive } = state
  if (!common || !pack || !drive) {
    if (waiting) return { kind: 'waiting' }
    return { kind: 'incomplete', missing: [...(pack ? [] : ['52']), ...(common ? [] : ['71']), ...(drive ? [] : ['72'])] }
  }

  const problems: string[] = []
  const { nominalVoltage, wheel, speedLimitPercent } = common
  const { voltage, current, soc } = pack
  if (!NOMINAL_VOLTAGES.includes(nominalVoltage)) {
    problems.push(`номінальна напруга ${nominalVoltage} В не схожа на справжню`)
  } else if (voltage !== null && (voltage < nominalVoltage * 0.65 || voltage > nominalVoltage * 1.25)) {
    problems.push(`батарея показує ${voltage} В при номіналі ${nominalVoltage} В`)
  }
  if (soc > 100) problems.push(`заряд ${soc} %`)
  if (current !== null && Math.abs(current) > 300) problems.push(`струм батареї ${current} А`)
  problems.push(...cellProblems(state))
  if (state.activeGear === null || state.activeGear < 1 || state.activeGear > 5) problems.push(`передача ${state.activeGear}`)
  if (speedLimitPercent > 100) problems.push(`ліміт швидкості ${speedLimitPercent} %`)
  if (drive.motorMode === 'none') problems.push('жоден мотор не позначено як увімкнений')
  if (wheel < 5 || wheel > 15) problems.push(`розмір колеса ${wheel}`)
  problems.push(...settingProblems(state))
  return problems.length ? { kind: 'suspicious', problems } : { kind: 'ok' }
}

/** What the factory has set. Nobody should ever change it, so every gear has to carry the same. */
const FACTORY: [name: string, unit: string, read: (common: CommonSettings) => number][] = [
  ['номінальна напруга', ' В', (c) => c.nominalVoltage],
  ['захист від перегріву', ' °C', (c) => c.protectionTemp],
  ['розмір колеса', '', (c) => c.wheel],
  ['магніти датчика швидкості', '', (c) => c.motorPolePairs],
]

/** No manual gives a range. The controller is made for 25 A, so this is our own line, far above it. */
const MAX_MOTOR_AMPS = 50

/**
 * Settings above anything that the manuals allow, which is how a damaged configuration would look, and gears that disagree
 * about what the factory has set. Which of two numbers is the right one, the app cannot know.
 */
function settingProblems({ common, gears, gearFrames }: ScooterState): string[] {
  const problems: string[] = []
  if (common!.protectionTemp > 150) problems.push(`захист від перегріву ${common!.protectionTemp} °C`)
  if (common!.motorPolePairs > 100) problems.push(`магніти датчика швидкості ${common!.motorPolePairs}`)
  for (const { gear, frontStartLevel, rearStartLevel, eabsLevel, frontCurrent, rearCurrent } of Object.values(gears)) {
    const start = Math.max(frontStartLevel, rearStartLevel)
    const amps = Math.max(frontCurrent, rearCurrent)
    if (start > 5) problems.push(`сила старту ${start} на передачі ${gear}`)
    if (eabsLevel > 5) problems.push(`EABS ${eabsLevel} на передачі ${gear}`)
    if (amps > MAX_MOTOR_AMPS) problems.push(`струм мотора ${amps} А на передачі ${gear}`)
  }
  const everyGear = Object.values(gearFrames).map((hex) => decodeControl(fromHex(hex)).common)
  for (const [name, unit, read] of FACTORY) {
    const values = [...new Set(everyGear.map(read))]
    if (values.length > 1) problems.push(`на різних передачах різні числа: ${name} ${values.join(' і ')}${unit}`)
  }
  return problems
}

/** The cells come in another frame than the pack voltage, so their agreement proves both readings. */
function cellProblems({ cells, pack }: ScooterState): string[] {
  if (!cells || !pack || pack.voltage === null) return []
  const { cellCount, minCellMv, maxCellMv } = cells
  // Zeros and FF stand for "not reported".
  if (!cellCount || cellCount === 0xff || [minCellMv, maxCellMv].some((mv) => !mv || mv === 0xffff)) return []
  if (minCellMv > maxCellMv) return [`найслабша комірка ${minCellMv} мВ вища за найсильнішу ${maxCellMv} мВ`]
  const low = (cellCount * minCellMv) / 1000
  const high = (cellCount * maxCellMv) / 1000
  if (pack.voltage >= low * 0.95 && pack.voltage <= high * 1.05) return []
  return [`${cellCount} комірок дають ${low.toFixed(1)}–${high.toFixed(1)} В, а батарея показує ${pack.voltage} В`]
}
