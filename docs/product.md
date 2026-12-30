# What the owner wants

Source: the owner, 2026-12-27. Change this file only when the owner says something new.

## The need

The owner rides a Teverun Blade Mini Ultra (v2, 2026) and uses an Android phone with Chrome. The stock
Teverun app can already change the settings, but its **interface is inconvenient** and it has **no
profiles**. Those two things are the reason this app exists; a feature that improves neither needs a
good argument.

## How it is used

Parked, for a minute or two: connect, change, disconnect. No permanent connection, nothing while
riding.

## Who it is for

Only the owner uses the app, so every setting and speed is tuned for them. They always ride with both
motors on, so the speed is tuned for both motors (R-009).

## Settings the owner changes

- Speed limit. The owner first asked for one per gear; this scooter has a single percentage for gears 2
  and 3, and gear 1 is locked at 15 km/h (R-008)
- Start strength and motor braking (EABS)
- Motor mode (front, rear, both) and traction control (TCS)

Both ways: **one setting at a time** and **ready profiles in one tap**.

## Languages

The app should be available in Ukrainian and English. Today it is only in Ukrainian; see T-006 in the
[backlog](backlog.md).

## What the owner expects of the app itself

- The version stands right on the start screen, so that they know whether the phone has the new one or still the old one
  (2026-12-29).
- A tab that explains the scooter's own display: how to control it and what its settings mean. The owner cannot tell from the
  display how to set anything up there, so they use the stock app for that (2026-12-29).
- Another round of checks on fake scooters, and good test coverage, to be sure that the code is correct (2026-12-29).
- A better interface and a more beautiful theme: simple, but concisely beautiful. Together with it one more round of checks,
  split between several agents (2026-12-30).
- How many kilometres are really left and what the charge really is, worked out by the app and adapting itself: the
  display of the scooter shows it oddly, and the voltage does not fall evenly with use (2026-12-30, R-017).
- A small sign whose colour tells that the voltage is right for leaving the scooter for days or weeks. The owner does not
  want to leave it fully charged or empty (2026-12-30, R-017).

## Not chosen when offered

- A riding dashboard, battery health, a trip log. **Partly taken back by R-017** (2026-12-30): the real charge, the
  range and what they need are wanted now
- Lights and the custom key
- A warning in the app that the throttle is live while parking mode is off (2026-12-29): the owner knows that anyway
  and wants nothing superfluous

## Order of delivery

1. Diagnose: does this scooter speak the known protocol?
2. Read every setting and save a backup.
3. Write one setting at a time.
4. Profiles.

The owner chose read-only for the first version. Writing starts only after reading is proven on the
real scooter.

## Open questions for the owner

Ask these before designing T-005, not earlier:

- Which profiles, and what differs between them?
- Does a profile cover all gears or only the current one?
- Are profiles created in the app, or by saving the scooter's current state?
- What should happen when a profile is applied only partly because one write failed?
