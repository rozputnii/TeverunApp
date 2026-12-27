import { expect, it } from 'vitest'
import { backupFileName, makeBackup } from './backup'
import { demoFrames } from './ble/demo'
import { crc8 } from './protocol/frame'
import { applyFrame, emptyState } from './protocol/state'
import { makeReport } from './report'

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

it('keeps the scooter number and serials out of the report', () => {
  const state = [...demoFrames(1), secretFrame(0x41, 'BATT12345'), secretFrame(0x42, 'FRAME98765')].reduce(applyFrame, emptyState)
  const report = makeReport({
    name: 'T2SECRETNUMBER',
    services: [],
    state,
    verdict: { kind: 'ok' },
    dropped: 0,
    error: null,
    appVersion: 'test',
  })
  expect(report).toContain('name: T2S…')
  expect(report).not.toContain('SECRETNUMBER')
  expect(report).not.toContain('42 41 54 54')
  expect(report).not.toContain('46 52 41 4D 45')
  expect(report).toMatch(/71 x1/)
})
