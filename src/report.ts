import type { ServiceInfo } from './ble/link'
import { maskFrame, maskName, maskUnparsed } from './privacy'
import { toHex } from './protocol/frame'
import type { ScooterState } from './protocol/state'
import type { Verdict } from './protocol/verdict'

export interface ReportInput {
  name: string
  services: ServiceInfo[]
  state: ScooterState
  verdict: Verdict
  /** Where the connection stood when the report was made. */
  phase: string
  /** When the last valid frame came: a reading is only worth something together with its time. */
  lastDataAt: Date | null
  received: number
  dropped: number
  /** Bytes that made no frame. Printed only when they are the main evidence. */
  unparsed: number[]
  error: string | null
  appVersion: string
}

function verdictLine(v: Verdict): string {
  if (v.kind === 'suspicious') return `suspicious: ${v.problems.join('; ')}`
  if (v.kind === 'incomplete') return `incomplete: no ${v.missing.join(', ')}`
  return v.kind
}

/** Plain-text diagnosis that is safe to paste into a public issue or a chat. */
export function makeReport(r: ReportInput): string {
  const lines = [
    `TeverunApp ${r.appVersion}`,
    `name: ${maskName(r.name)}`,
    `phase: ${r.phase}`,
    `verdict: ${verdictLine(r.verdict)}`,
    ...(r.error ? [`error: ${r.error}`] : []),
    // In UTC, so that the time zone does not tell where the owner is.
    `last data: ${r.lastDataAt ? `${r.lastDataAt.toISOString().slice(0, 19)}Z` : 'none'}`,
    `dropped bytes: ${r.dropped} of ${r.received}`,
    ...(r.verdict.kind === 'garbled' ? [`unparsed: ${maskUnparsed(toHex(r.unparsed))}`] : []),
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
      .map(([id, f]) => `  ${id} x${f.count}  ${maskFrame(id, f.lastHex)}`),
    '',
    'gears:',
    ...Object.entries(r.state.gearFrames).map(([gear, hex]) => `  ${gear}  ${hex}`),
  ]
  return lines.join('\n')
}
