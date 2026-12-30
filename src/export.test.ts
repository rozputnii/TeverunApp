import { expect, it } from 'vitest'
import { backupFileName, makeBackup } from './backup'
import { demoFrames } from './ble/demo'
import { maskFrame, maskName, maskText } from './privacy'
import * as recorded from './protocol/fixtures/blade-mini-ultra'
import { crc8, fromHex, toHex } from './protocol/frame'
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
  expect(backup.decoded.gears[2]?.eabsLevel).toBe(2)
  expect(JSON.parse(JSON.stringify(backup))).toEqual(backup)
  expect(backupFileName(now)).toBe('blade-2026-12-27-15-41.teverun.json')
})

it('backs up the frames of the owner byte for byte, without inventing the missing ones', () => {
  const { gears, versions, drive, ride } = recorded.CHARGED_22
  const state = [...Object.values(gears), versions, drive, ride].map(fromHex).reduce(applyFrame, emptyState)
  expect(makeBackup(state, 'T1TEST', now)).toMatchObject({
    format: 'teverun-backup',
    version: 1,
    createdAt: '2026-12-27T15:41:00.000Z',
    scooter: 'T1TEST',
    raw: { gears, drive, ride },
    decoded: { motorMode: 'dual' },
    software: '2.0.19',
  })
  expect(makeBackup(emptyState, 'T1TEST', now)).toMatchObject({
    raw: { gears: {}, drive: null, ride: null },
    decoded: { gears: {}, common: null, motorMode: null },
    software: null,
  })
})

const input: ReportInput = {
  name: 'T2SECRETNUMBER',
  services: [],
  state: emptyState,
  verdict: { kind: 'ok' },
  phase: 'online',
  lastDataAt: null,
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

it('tells when the last data came, not when the report was copied', () => {
  expect(makeReport({ ...input, lastDataAt: new Date('2026-12-29T16:13:05.678Z') })).toContain('\nlast data: 2026-12-29T16:13:05Z\n')
  expect(makeReport(input)).toContain('\nlast data: none\n')
})

it('hides a serial in a frame nobody has documented, and keeps the numbers around it', () => {
  const report = makeReport({ ...input, state: applyFrame(emptyState, secretFrame(0x44, 'SN4711')) })
  expect(report).toMatch(/44 x1 {2}55 44 (·· ){6}00 00/)
  expect(maskFrame('41', toHex(secretFrame(0x41, 'B')))).toBe(`55 41${' ··'.repeat(18)}`)
})

it.each([
  ['', 'без імені'],
  ['T1X', 'T1X'],
  ['T1XY', 'T1X…'],
])('shortens the name "%s" to "%s"', (name, masked) => {
  expect(maskName(name)).toBe(masked)
})

it('is complete and always in the same order', () => {
  const { gears, versions, pack, drive, ride } = recorded.CHARGED_22
  const state = [pack, gears[3]!, gears[1]!, ride, drive, versions, pack].map(fromHex).reduce(applyFrame, emptyState)
  const report = makeReport({ ...input, name: 'T1SECRET', state, lastDataAt: new Date('2026-12-29T16:13:00Z'), received: 140 })
  expect(report).toBe(`TeverunApp test
name: T1S…
phase: online
verdict: ok
last data: 2026-12-29T16:13:00Z
dropped bytes: 0 of 140

services:
  none

frames:
  43 x1  ${versions}
  52 x2  ${pack}
  71 x2  ${gears[1]}
  72 x1  ${drive}
  73 x1  ${ride}

gears:
  1  ${gears[1]}
  3  ${gears[3]}`)
})

it('says what is wrong, what is missing and which channels were found', () => {
  const services = [{ uuid: 'service-a', characteristics: [{ uuid: 'channel-b', properties: ['notify', 'read'] }] }]
  const suspicious = makeReport({ ...input, services, verdict: { kind: 'suspicious', problems: ['one', 'two'] }, error: 'It broke' })
  expect(suspicious).toContain('verdict: suspicious: one; two\nerror: It broke\n')
  expect(suspicious).toContain('services:\n  service-a\n    channel-b [notify, read]\n\n')
  const incomplete = makeReport({ ...input, verdict: { kind: 'incomplete', missing: ['52', '72'] } })
  expect(incomplete).toContain('verdict: incomplete: no 52, 72\n')
  expect(incomplete).toContain('services:\n  none\n')
})

it('never masks the frames the diagnosis is based on', () => {
  const real = JSON.stringify(recorded).match(/55(?: [0-9A-F]{2}){19}/g)!.map(fromHex)
  for (const frame of [...demoFrames(1), ...real]) {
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

it('hides both when one private frame was cut short by the next', () => {
  const second = [0x55, 0x42, ...Array.from({ length: 18 }, (_, i) => 0x8c + i)]
  for (let cut = 2; cut < 20; cut++) {
    const first = [0x55, 0x41, ...Array.from({ length: cut - 2 }, () => 0x81)]
    const { length } = [...first, ...second]
    const report = makeReport({ ...input, verdict: { kind: 'garbled' }, unparsed: [...first, ...second, 0x55, 0x71, 0x01] })
    const line = report.match(/^unparsed: (.+)$/m)![1]!
    expect(line.split(' '), `cut after ${cut} bytes`).toHaveLength(length + 3)
    expect(line, `cut after ${cut} bytes`).not.toMatch(/8[0-9A-F]|9[0-9A-F]/)
    expect(line).toMatch(/55 71 01$/)
  }
})

it('hides a serial split by separators', () => {
  expect(maskText(toHex(new TextEncoder().encode('AB-12.X4_67')))).toBe(Array(11).fill('··').join(' '))
})

it('takes four signs in a row for text, and three for numbers', () => {
  expect(maskText('00 41 42 43 00 41 42 43 44 00')).toBe('00 41 42 43 00 ·· ·· ·· ·· 00')
})

it('masks every sign that a serial may consist of', () => {
  for (let byte = 0; byte < 256; byte++) {
    const run = toHex([byte, byte, byte, byte])
    const isText = /[0-9A-Za-z _./:-]/.test(String.fromCharCode(byte))
    expect(maskText(run), run).toBe(isText ? '·· ·· ·· ··' : run)
  }
})

it('hides the private frames whole, and leaves the known numbers alone even if they look like text', () => {
  const bytes = (id: string) => `55 ${id} 01 80 41 42 43 44 45 FF`
  for (const id of ['41', '42']) expect(maskFrame(id, bytes(id))).toBe(`55 ${id}${' ··'.repeat(8)}`)
  for (const id of ['43', '52', '53', '54', '71', '72', '73']) expect(maskFrame(id, bytes(id))).toBe(bytes(id))
})
