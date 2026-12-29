import type { CommonSettings, GearSettings } from '../protocol/decode'
import type { ScooterState } from '../protocol/state'

const flag = (on: boolean) => (on ? '1' : '0')
/** The only raw values of the timers that the owner has compared with the stock app. What others mean is not proven. */
const SLEEP_MINUTES: Record<number, string> = { 3: '10' }
const PARKING_SECONDS: Record<number, string> = { 4: '40' }

/**
 * The settings menu of the scooter's display, matched with the settings frame by the names in Teverun's manuals. The
 * owner has not compared the two yet: docs/display.md. PF, PH and PL are not in any known frame.
 */
const MENU: Record<string, (common: CommonSettings, gear: GearSettings) => string | undefined> = {
  P01: (c) => flag(c.miles),
  P02: (c) => String(c.nominalVoltage),
  P03: (c) => SLEEP_MINUTES[c.sleepTimer],
  P04: (c) => c.wheel.toFixed(1),
  P05: (c) => String(c.motorPolePairs),
  P06: (c) => String(c.speedLimitPercent),
  P07: (c) => flag(c.startMode),
  // One number in the menu, two in the frame. They have always been equal.
  P08: (_, g) => (g.frontStartLevel === g.rearStartLevel ? String(g.rearStartLevel) : undefined),
  P09: (c) => flag(c.cruise !== 'off'),
  PA: (c) => PARKING_SECONDS[c.powerOffTimer],
  PC: (_, g) => String(g.eabsLevel),
  PE: (c) => String(c.protectionTemp),
}

/** What the menu should show for an item now, and what it was when the scooter was connected. */
export function menuValue(code: string, { common, gears, activeGear, first }: ScooterState) {
  const read = MENU[code]
  if (!read || !common || !first || activeGear === null) return { was: undefined, now: undefined }
  return { was: read(first.common, first.gears[activeGear]!), now: read(common, gears[activeGear]!) }
}
