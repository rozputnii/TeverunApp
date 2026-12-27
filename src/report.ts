import type { ServiceInfo } from './ble/link'
import type { ScooterState } from './protocol/state'
import type { Verdict } from './protocol/verdict'

/** 41 carries the battery serial and 42 the frame number: they identify the owner's scooter. */
const PRIVATE_FRAMES = new Set(['41', '42'])

/** The first three characters tell the platform; the rest is the scooter's unique number. */
export function maskName(name: string): string {
  return name.length > 3 ? `${name.slice(0, 3)}…` : name || 'без імені'
}

export interface ReportInput {
  name: string
  services: ServiceInfo[]
  state: ScooterState
  verdict: Verdict
  dropped: number
  error: string | null
  appVersion: string
}

/** Plain-text diagnosis that is safe to paste into a public issue or a chat. */
export function makeReport(r: ReportInput): string {
  const verdict = r.verdict.kind === 'suspicious' ? `suspicious: ${r.verdict.problems.join('; ')}` : r.verdict.kind
  const lines = [
    `TeverunApp ${r.appVersion}`,
    `name: ${maskName(r.name)}`,
    `verdict: ${verdict}`,
    ...(r.error ? [`error: ${r.error}`] : []),
    `dropped bytes: ${r.dropped}`,
    '',
    'services:',
    ...(r.services.length ? [] : ['  none']),
    ...r.services.flatMap((s) => [
      `  ${s.uuid}`,
      ...s.characteristics.map((c) => `    ${c.uuid} [${c.properties.join(', ')}]`),
    ]),
    '',
    'frames:',
    ...Object.entries(r.state.frames)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, f]) => `  ${id} x${f.count}  ${PRIVATE_FRAMES.has(id) ? 'приховано' : f.lastHex}`),
    '',
    'gears:',
    ...Object.entries(r.state.gearFrames).map(([gear, hex]) => `  ${gear}  ${hex}`),
  ]
  return lines.join('\n')
}
