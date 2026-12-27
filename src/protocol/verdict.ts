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
  /** Everything adds up, except for a field this scooter encodes in an undocumented way. */
  | { kind: 'partial' }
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
  const { nominalVoltage, wheel } = common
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
  if (drive.motorMode === 'none') problems.push('жоден мотор не позначено як увімкнений')
  if (wheel < 5 || wheel > 15) problems.push(`розмір колеса ${wheel}`)
  if (problems.length) return { kind: 'suspicious', problems }
  return { kind: drive.motorMode === 'unknown' ? 'partial' : 'ok' }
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
