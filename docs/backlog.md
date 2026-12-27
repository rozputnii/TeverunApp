# Backlog

Statuses: `next`, `ready`, `needs-grill` (ask the owner first), `blocked`, `done`, `dropped`.
Work top to bottom, skipping what is blocked. New items get the next free number.

## T-001 - Prove reading on the real scooter
- status: blocked by the owner's word. **Not done: writing stays locked**
- why: the protocol was documented on another model (Fighter Mini Pro)
- the owner does: open the site near the scooter, connect, switch through every gear, compare charge,
  voltage and odometer with the scooter's display, save a backup, paste the report
- the agent does: turn the masked report into a test fixture in `src/protocol/fixtures/`, fix what
  does not match, and record the findings in `docs/protocol.md`
- done so far (2026-12-27): a backup and four reports are fixtures. The verdict on the scooter is `ok`.
  Gears, all three motor modes, units, charge, odometer and the speed limit agree with the display or
  the stock app, see [protocol.md](protocol.md#the-owners-scooter). Voltage cannot be compared: this
  scooter does not send it
- corrected by the owner (R-008): the speed limit is a percentage, and there is no speed per gear
- the owner compared charge, odometer and the speed limit once more after a ride: all correct
- the owner was asked on 2026-12-27 and chose to stay read-only for now (R-010). Nothing else is missing:
  T-001 is done when they say so
- done when: the app says the protocol matches, the values match the display, and the owner says so

## T-002 - Write the speed limit
- status: blocked by T-001
- changed on 2026-12-27: it was the limit of one gear, but this scooter has one limit in percent (R-008)
- why first: it has a byte of its own, so no neighbouring setting can be damaged, and the stock app shows
  the same number, so the result is easy to check
- scope: the first write path, with every one of the [write rules](protocol.md#write-rules)
- ask the owner first: the lowest and the highest value and the step in the stock app. This app must not
  offer more
- to find out: which write mode (0 or 2) stores the value, and whether it survives a restart of the
  scooter
- baseline for a test ride: gear 2 at 90 % with both motors reaches about 35 km/h on the flat
- done when: the owner changes the limit by one step, sees it in the stock app and restores it

## T-003 - Write start strength and EABS
- status: blocked by T-002
- note: they share bytes, and EABS must be written to two of them. The stock app has one value for all
  gears; find out whether a change there reaches every gear, and do the same

## T-004 - Write motor mode and TCS
- status: blocked by T-002
- note: they share bytes with cruise, ABS, eco, units and anti-theft; the bit positions of the motor
  mode are confirmed for reading, not for writing
- find out first: whether this scooter has TCS at all. The stock app shows only "Safe Mode". The owner
  switches it on there, copies a report of every gear, switches it off and copies another; the
  difference shows what it changes and whether everything comes back
- the owner wants the motor switch although they always ride with both motors on (R-010). It comes after
  the speed limit, start strength and EABS

## T-005 - Profiles
- status: needs-grill, blocked by T-002
- note: the open questions are in [product.md](product.md#open-questions-for-the-owner)

## T-006 - App in Ukrainian and English
- status: next, does not depend on the scooter
- why: the owner wants both languages in the app (R-007)
- scope: every text of the interface; the copied report and error details stay in English only, so that
  they can be pasted into an English session
- to decide with the owner: where the language switch goes. Show rendered variants: at the bottom of the
  start screen, in the corner of the blue sign, or in a line under it
- done when: both languages cover every screen, the first visit follows the browser language, and a
  manual choice is remembered

## Done

- T-007 (2026-12-27): review of security, connection and diagnosis, asked for by the owner before the
  session with the scooter. The verdict tells apart silence, another protocol, a stopped stream and
  missing frames; a link lost on the way is no longer taken for a wrong device; Bluetooth that is off
  is explained; serials in undocumented frames are masked; requests to other sites are blocked.
  Checked against a fake scooter only.
- T-000 (2026-12-27): connection, diagnosis, reading, backup, masked report, demo, offline use, deploy.
  Checked against a fake scooter only.
