import { describe, expect, it } from 'vitest'
import { CHARGED_22, EMPTY_BATTERY, FRONT_ONLY, LIMIT_90 } from '../protocol/fixtures/blade-mini-ultra'
import { crc8, fromHex } from '../protocol/frame'
import { applyFrame, emptyState, type ScooterState } from '../protocol/state'
import { menuValue } from './menu'

const read = (...frames: string[]) => frames.map(fromHex).reduce(applyFrame, emptyState)
/** A frame of the owner's scooter with one byte changed, sealed again. */
const changed = (hex: string, at: number, value: number) => {
  const frame = fromHex(hex)
  frame[at] = value
  frame[19] = crc8(frame, 19)
  return frame
}
const [first, second, third] = [CHARGED_22.gears[1]!, CHARGED_22.gears[2]!, CHARGED_22.gears[3]!]
const now = (code: string, state: ScooterState) => menuValue(code, state).now
const CODES = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'P08', 'P09', 'PA', 'PC', 'PE', 'PF', 'PH', 'PL']

describe('the menu on the display', () => {
  it.each([
    ['gear 1', first],
    ['gear 2', second],
    ['gear 3', third],
  ])("expects the settings of the owner's scooter in %s", (_, frame) => {
    const state = read(frame)
    expect(Object.fromEntries(CODES.map((code) => [code, now(code, state)]))).toEqual({
      P01: '0',
      P02: '60',
      P03: '10',
      P04: '10.0',
      P05: '30',
      P06: '100',
      P07: '0',
      P08: '2',
      P09: '0',
      PA: '40',
      PC: '3',
      PE: '110',
      // In no known frame.
      PF: undefined,
      PH: undefined,
      PL: undefined,
    })
  })

  it('follows what the owner has set at other times', () => {
    const miles = read(FRONT_ONLY.gears[3]!)
    expect(['P01', 'P06', 'P08', 'PC'].map((code) => now(code, miles))).toEqual(['1', '80', '1', '5'])
    expect(now('P06', read(LIMIT_90.gears[2]!))).toBe('90')
  })

  it.each([
    ['P07', 4, 0b0100_0000],
    ['P09', 4, 0b0000_0010],
    ['P09', 4, 0b0000_0100],
  ])('shows %s as 1 when it is on', (code, at, value) => {
    expect(now(code, applyFrame(emptyState, changed(first, at, value)))).toBe('1')
  })

  it.each([
    ['a sleep time nobody has compared', 'P03', 18, 0x24],
    ['a parking time nobody has compared', 'PA', 18, 0x2b],
    ['start strengths that differ between the motors', 'P08', 8, 0x33],
  ])('does not guess at %s', (_, code, at, value) => {
    expect(now(code, applyFrame(emptyState, changed(first, at, value)))).toBeUndefined()
  })

  it('knows nothing before the first settings', () => {
    const nothing = { was: undefined, now: undefined }
    expect(CODES.map((code) => menuValue(code, emptyState))).toEqual(CODES.map(() => nothing))
    expect(menuValue('P02', read(CHARGED_22.pack, CHARGED_22.drive))).toEqual(nothing)
  })

  it('tells what has changed since the scooter was connected', () => {
    const before = read(first)
    expect(menuValue('P02', before)).toEqual({ was: '60', now: '60' })
    const slipped = applyFrame(applyFrame(before, changed(first, 15, 72)), changed(first, 15, 52))
    expect(menuValue('P02', slipped)).toEqual({ was: '60', now: '52' })
    expect(menuValue('P04', slipped)).toEqual({ was: '10.0', now: '10.0' })
    expect(menuValue('P02', applyFrame(slipped, fromHex(first)))).toEqual({ was: '60', now: '60' })
    // The same for what every gear has of its own.
    const braking = applyFrame(applyFrame(before, changed(first, 9, 0x42)), changed(first, 9, 0x52))
    expect(menuValue('PC', braking)).toEqual({ was: '3', now: '5' })
  })

  it('compares a gear with itself, but a shared setting with the first gear read', () => {
    // Gear 3 set harder than gear 1: that is no change, it is another gear.
    const harder = changed(third, 8, 0x34)
    harder[9] = 0x34
    harder[19] = crc8(harder, 19)
    const both = applyFrame(read(first), harder)
    expect(menuValue('P08', both)).toEqual({ was: '4', now: '4' })
    expect(menuValue('P08', applyFrame(both, fromHex(first)))).toEqual({ was: '2', now: '2' })
    // The voltage changed while gear 1 was on, before gear 3 was read for the first time.
    expect(menuValue('P02', applyFrame(read(first), changed(third, 15, 72)))).toEqual({ was: '60', now: '72' })
  })

  it('takes the same numbers from the scooter with an empty battery', () => {
    const empty = read(EMPTY_BATTERY.gears[1]!)
    const charged = read(first)
    expect(CODES.map((code) => now(code, empty))).toEqual(CODES.map((code) => now(code, charged)))
  })
})
