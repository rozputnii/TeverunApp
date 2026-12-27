import { expect, it } from 'vitest'
import { backupFileName, makeBackup } from './backup'
import { demoFrames } from './ble/demo'
import { maskFrame, maskText } from './privacy'
import { crc8, toHex } from './protocol/frame'
import { applyFrame, emptyState } from './protocol/state'
import { makeReport, type ReportInput } from './report'

const now = new Date('2026-12-27T15:41:00Z')

function secretFrame(id: number, text: string): Uint8Array {
  const f = new Uint8Array(20)
  f.set([0x55, id, ...new TextEncoder().encode(text)])
  f[19] = crc8(f, 19)
  return f
}

it('backs up every gear it has seen, raw and decoded', () => {
  const state = [...demoFrames(1), ...demoFrames(2)].reduce(applyFrame, emptyState)
  const backup = makeBackup(state, 'T2-DEMO', now)
  expect(Object.keys(backup.raw.gears)).toEqual(['1', '2'])
  expect(backup.decoded.gears[2]?.speedLimit).toBe(25)
  expect(JSON.parse(JSON.stringify(backup))).toEqual(backup)
  expect(backupFileName(now)).toBe('blade-2026-12-27-15-41.teverun.json')
})

const input: ReportInput = {
  name: 'T2SECRETNUMBER',
  services: [],
  state: emptyState,
  verdict: { kind: 'ok' },
  phase: 'online',
  received: 0,
  dropped: 0,
  unparsed: [],
  error: null,
  appVersion: 'test',
}

it('keeps the scooter number and serials out of the report', () => {
  const state = [...demoFrames(1), secretFrame(0x41, 'BATT12345'), secretFrame(0x42, 'FRAME98765')].reduce(applyFrame, emptyState)
  const report = makeReport({ ...input, state })
  expect(report).toContain('name: T2S…')
  expect(report).not.toContain('SECRETNUMBER')
  expect(report).not.toContain('42 41 54 54')
  expect(report).not.toContain('46 52 41 4D 45')
  expect(report).toMatch(/71 x1/)
})

it('hides a serial in a frame nobody has documented, and keeps the numbers around it', () => {
  const report = makeReport({ ...input, state: applyFrame(emptyState, secretFrame(0x44, 'SN4711')) })
  expect(report).toMatch(/44 x1 {2}55 44 (·· ){6}00 00/)
  expect(maskFrame('41', toHex(secretFrame(0x41, 'B')))).toBe(`55 41${' ··'.repeat(18)}`)
})

it('never masks the frames the diagnosis is based on', () => {
  for (const frame of demoFrames(1)) {
    const hex = toHex(frame)
    expect(maskFrame(hex.slice(3, 5), hex)).toBe(hex)
  }
})

it('shows what arrived when no frame could be recognized', () => {
  const unparsed = [...new TextEncoder().encode('T2SECRET'), 0x0d, 0x0a]
  const garbled: ReportInput = { ...input, verdict: { kind: 'garbled' }, received: 300, dropped: 281, unparsed }
  expect(makeReport(garbled)).toContain('dropped bytes: 281 of 300')
  expect(makeReport(garbled)).toContain(`unparsed: ${'·· '.repeat(8)}0D 0A`)
  expect(makeReport({ ...garbled, verdict: { kind: 'ok' } })).not.toContain('unparsed')
})

it('hides a serial in a damaged frame, even a binary one', () => {
  const unparsed = [0x55, 0x41, ...Array.from({ length: 18 }, (_, i) => 0x80 + i), 0x55, 0x71, 0x01]
  const report = makeReport({ ...input, verdict: { kind: 'garbled' }, unparsed })
  expect(report).toContain(`unparsed: 55 41${' ··'.repeat(18)} 55 71 01`)
})

it('hides a serial split by separators', () => {
  expect(maskText(toHex(new TextEncoder().encode('AB-12.X4_67')))).toBe(Array(11).fill('··').join(' '))
})
