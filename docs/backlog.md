# Backlog

Statuses: `next`, `ready`, `needs-grill` (ask the owner first), `blocked`, `done`, `dropped`.
Work top to bottom, skipping what is blocked. New items get the next free number.

## T-001 - Prove reading on the real scooter
- status: next, waiting for the owner. **Not done: writing stays locked**
- why: the protocol was documented on another model (Fighter Mini Pro)
- the owner does: open the site near the scooter, connect, switch through every gear, compare charge,
  voltage and odometer with the scooter's display, save a backup, paste the report
- the agent does: turn the masked report into a test fixture in `src/protocol/fixtures/`, fix what
  does not match, and record the findings in `docs/protocol.md`
- done so far (2026-12-27): a backup and four reports are fixtures. The verdict on the scooter is `ok`.
  Gears, all three motor modes, units, charge, odometer and the overall limit agree with the display or
  the stock app, see [protocol.md](protocol.md#the-owners-scooter). Voltage cannot be compared: this
  scooter does not send it
- does not match: the number of each gear (20, 20, 60) was shown as km/h, and the owner says gear 1 runs
  at 15 and the others depend on a power setting in percent
- still needed from the owner:
  1. the percentages of the gears as the settings show them, to compare with byte 10
  2. a report after changing the percentage of gear 2 by one step there: it shows every byte the stock
     app touches, so that a later write can do exactly the same
  3. whether they raised the overall limit from 80 to 90 themselves
- done when: the app says the protocol matches, the values match the display, and the owner says so

## T-002 - Write the speed limit of one gear
- status: blocked by T-001
- why first: it has a byte of its own, so no neighbouring setting can be damaged
- scope: the first write path, with every one of the [write rules](protocol.md#write-rules)
- find out first: what byte 10 means. It is not km/h on this scooter, so T-001 has to settle it
- to find out: which write mode (0 or 2) stores a value for one gear, and whether the value survives a
  restart of the scooter
- done when: the owner changes the value of one gear by one step, sees it in the stock app and restores it

## T-003 - Write start strength and EABS
- status: blocked by T-002
- note: they share bytes, and EABS must be written to two of them

## T-004 - Write motor mode and TCS
- status: blocked by T-002
- note: they share bytes with cruise, ABS, eco, units and anti-theft; the bit positions of the motor
  mode are confirmed for reading, not for writing
- find out first: whether this scooter has TCS at all. The stock app shows only "Safe Mode". The owner
  switches it on there, copies a report of every gear, switches it off and copies another; the
  difference shows what it changes and whether everything comes back

## T-005 - Profiles
- status: needs-grill, blocked by T-002
- note: the open questions are in [product.md](product.md#open-questions-for-the-owner)

## T-006 - App in Ukrainian and English
- status: ready, does not depend on the scooter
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
