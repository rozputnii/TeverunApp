# Backlog

Statuses: `next`, `ready`, `needs-grill` (ask the owner first), `blocked`, `done`, `dropped`.
Work top to bottom. New items get the next free number.

## T-001 - Prove reading on the real scooter
- status: next, waiting for the owner
- why: the protocol was documented on another model (Fighter Mini Pro)
- the owner does: open the site near the scooter, connect, switch through every gear, compare charge,
  voltage and odometer with the scooter's display, save a backup, paste the report
- the agent does: turn the masked report into a test fixture in `src/protocol/fixtures/`, fix what
  does not match, and record the findings in `docs/protocol.md`
- done when: the app says the protocol matches, the values match the display, and the owner says so

- prompt for the session that picks this up:

  ```
  Continue with T-001 from docs/backlog.md. Reply to me in Ukrainian.
  Report from the scooter:
  <paste the report>
  What matched the display and what did not: <short note>
  ```

## T-002 - Write the speed limit of one gear
- status: blocked by T-001
- why first: it has a byte of its own, so no neighbouring setting can be damaged
- scope: the first write path, with every one of the [write rules](protocol.md#write-rules)
- to find out: which write mode (0 or 2) stores a value for one gear, and whether the value survives a
  restart of the scooter
- done when: the owner changes a limit by 1 km/h, sees it on the scooter and restores it

## T-003 - Write start strength and EABS
- status: blocked by T-002
- note: they share bytes, and EABS must be written to two of them

## T-004 - Write motor mode and TCS
- status: blocked by T-002
- note: they share bytes with cruise, ABS, eco, units and anti-theft; the bit positions of the motor
  mode are unconfirmed

## T-005 - Profiles
- status: needs-grill, blocked by T-002
- note: the open questions are in [product.md](product.md#open-questions-for-the-owner)

## Done

- T-000 (2026-12-27): connection, diagnosis, reading, backup, masked report, demo, offline use, deploy.
  Checked against a fake scooter only.
