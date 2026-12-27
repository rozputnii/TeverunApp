import type { ScooterState } from './state'

export type Verdict =
  | { kind: 'waiting' }
  | { kind: 'silent' }
  | { kind: 'no-settings' }
  | { kind: 'suspicious'; problems: string[] }
  | { kind: 'ok' }

const NOMINAL_VOLTAGES = [36, 48, 52, 60, 72, 84]

/** How long a healthy scooter may stay silent after the greeting. */
export const SILENCE_LIMIT_MS = 10_000

/**
 * Decides whether the scooter speaks the documented protocol. A valid CRC only proves the framing;
 * the values must also make physical sense before anyone thinks about writing settings.
 */
export function judge(state: ScooterState, connectedForMs: number): Verdict {
  const waiting = connectedForMs < SILENCE_LIMIT_MS
  if (Object.keys(state.frames).length === 0) return { kind: waiting ? 'waiting' : 'silent' }
  if (!state.common || !state.pack || !state.drive) return { kind: waiting ? 'waiting' : 'no-settings' }

  const problems: string[] = []
  const { nominalVoltage, wheel } = state.common
  const { voltage, soc } = state.pack
  if (!NOMINAL_VOLTAGES.includes(nominalVoltage)) {
    problems.push(`номінальна напруга ${nominalVoltage} В не схожа на справжню`)
  } else if (voltage < nominalVoltage * 0.65 || voltage > nominalVoltage * 1.25) {
    problems.push(`батарея показує ${voltage} В при номіналі ${nominalVoltage} В`)
  }
  if (soc > 100) problems.push(`заряд ${soc} %`)
  if (state.activeGear === null || state.activeGear > 5) problems.push(`передача ${state.activeGear}`)
  if (wheel < 5 || wheel > 15) problems.push(`розмір колеса ${wheel}`)
  if (state.drive.motorMode === 'unknown') problems.push('режим моторів не розпізнано')
  return problems.length ? { kind: 'suspicious', problems } : { kind: 'ok' }
}
