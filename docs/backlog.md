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
  the stock app, see [protocol.md](protocol.md#the-owners-scooter). The voltage could not be compared then: the
  bytes described as the voltage are always 0
- 2026-12-29: a sixth report, with the battery ridden empty, is a fixture too. Charge, odometer, trip, maximum speed,
  temperatures, the speed limit, EABS and start strength agree with the stock app, and with the display where it shows
  them. A seventh one, after a charge, holds all three gears: each has the settings the owner had changed, and nothing
  else in them is new. An eighth one, at 66 %, came with a backup and photos of the display: the voltage is found and
  agrees with it, the settings are the same as before. The app shows the voltage now
- 2026-12-30: a ninth one, at 100 %, with a backup and two photos of the display: the voltage agrees again, and no setting
  has changed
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
- the saved backup that the write rules ask for: the app cannot see whether the phone has really stored the file. Check the
  file or ask the rider, a tap on the button is no proof
- ask the owner first: the lowest value and the step in the stock app; the highest is 100. This app must not
  offer more
- to find out first: the exact frame the stock app sends, and the step:
  [X4 and X5](experiments.md#x4-the-exact-bytes-of-the-stock-app). Without that recording there is no write. The value
  survives a restart (2026-12-29)
- the owner decides then whether this app may send the unchanged current and voltage back, if the stock app does (R-013)
- baseline for a test ride: gear 2 at 90 % with both motors reaches about 35 km/h on the flat
- done when: the owner changes the limit by one step, sees it in the stock app and restores it

## T-003 - Write start strength and EABS
- status: blocked by T-002
- first: [X8 and X9](experiments.md#x8-eabs-one-step-down)
- note: they share bytes, and EABS must be written to two of them. The stock app has one value for all
  gears, and the owner's change there reached every gear (2026-12-29). X4 shows with how many frames it does that: do the
  same
- show both numbers when the two EABS bytes differ. Today the app reads only byte 9; they have always been equal

## T-004 - Write motor mode and TCS
- status: blocked by T-002
- note: they share bytes with cruise, ABS, eco, units and anti-theft; the bit positions of the motor
  mode are confirmed for reading, not for writing
- find out first: whether this scooter has TCS at all. Nothing found says that it does
  ([settings.md](settings.md#abs-tcs-and-eco)). The stock app shows only "Safe Mode";
  [X11](experiments.md#x11-safe-mode) shows what that changes and whether everything comes back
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
  start screen, in the bar at the top, or next to the version
- done when: both languages cover every screen, the first visit follows the browser language, and a
  manual choice is remembered

## T-014 - Real charge and range
- status: needs-grill, does not depend on T-001: it only reads
- why: the owner wants to see how many kilometres are really left and what the charge really is (R-017)
- scope: the real charge from a table of volts, a small log of readings on the phone, the range from the owner's own rides. The
  numbers, a draft and what it was tried on: [battery.md](battery.md#how-the-app-could-work-it-out)
- the same table gives the hours on the charger, which the owner wanted to know as well
  ([X2](experiments.md#x2-voltage-on-the-display))
- asked on 2026-12-30: the look (three rendered variants: the sign in the bar at the top, a block with a scale, three plain
  lines), a range to empty or to a reserve of 10 %, and whether the scooter was charged between 27 and 29 December
- first: a fixture with the reading at 95 %, the first with a voltage between 73 and 100 %
- done when (our proposal): the charge agrees with a timed charge within 5 points, and the range with a real ride within 5 km

## T-015 - A sign for storage
- status: needs-grill, together with T-014
- why: the owner does not want to leave the scooter fully charged or empty and wants to see at a glance when it is right (R-017)
- scope: one small sign, five states, each with its own shape besides the colour. The limits and their sources:
  [battery.md](battery.md#storage)
- done when: the sign follows the voltage on the owner's phone, and they find it clear

## T-011 - Small things about connecting, seen in a review
- status: ready, none is urgent and none is new
- with a very weak signal the tab stays blank until the network gives up, although the offline copy is ready
- cancelled while Chrome was still connecting and started again at once, the second attempt failed too and a third one
  worked. Seen only in Chrome's own emulation of Bluetooth, never on the phone: look there first. The same for connecting
  again before Android reports the end of the old link: it would say that the scooter broke off
- after "Від'єднати" from a scooter that sent no settings the diagnosis is gone, and with it the button for the report,
  although the bytes are still there. While connected it is on screen
- a `55 53` of nothing but 0 or FF would be shown as 0 or 65535 mV. This scooter has never sent that frame

## Done

- T-013 (2026-12-30): a new look, better UI and UX, and a third round of checks, all asked for by the owner. Four agents
  looked for mistakes, two more tried to refute them, three drew a variant of the look each, and the owner picked one
  (R-016). New in the interface: a slim bar with the state of the link that stays in sight, gears that tell apart "on now",
  "on screen" and "not read", a list of contents in the tab "Дисплей". Found and fixed: a failed attempt to connect again,
  or a double tap, wiped the reading; the back button left the site; after a lost link the tab "Дисплей" went on speaking of
  live numbers; the verdict was fine with 255 °C and did not compare the gears; a backup carried the time of the tap; a
  phone never got a new icon or manifest. Checked against fake scooters only.
- T-012 (2026-12-29): a tab about the scooter's own display, asked for by the owner, who could not tell how to set anything
  up there: the buttons, a first check that changes nothing, how to change a value, what each item means, which ones to leave
  alone, error codes. It opens without a scooter as well. With one it shows the scooter's own number next to each item, and
  "60 → 72" after a change. The sources and what they disagree about: [display.md](display.md). The menu itself is
  `NOT_RUN on the scooter`: [X12](experiments.md#x12-the-menu-on-the-display).
- T-010 (2026-12-29): the version on the start screen, and a second round of checks on fake scooters, both asked for by
  the owner. The app state had no unit test at all; now it has them, with random sequences of taps and breakdowns, and the
  browser check replays the owner's own frames. Found and fixed: a release that arrived only in part left an empty page
  without signal; after a lost link the diagnosis went on waiting for frames, and the report left out bytes that made no
  sense; a screen opened scrolled down, with its button out of sight. The report now tells the time of the data. Checked
  against fake scooters only.
- T-009 (2026-12-29): **dropped** by the owner. The app was to say that the throttle is live when it asks to switch
  gears. They know that anyway and want nothing superfluous. Later that day they found that gears can be switched with P on:
  the app says now that P can stay.
- T-008 (2026-12-27): a verified knowledge base of every setting, asked for by the owner:
  [settings.md](settings.md), [sources.md](sources.md), [experiments.md](experiments.md), and
  [protocol.md](protocol.md) corrected. Research only: no app code, nothing sent to the scooter. Six agents searched, a
  seventh tried to refute the findings. No setting is proven for writing; the experiments are `NOT_RUN on the scooter`.
- T-007 (2026-12-27): review of security, connection and diagnosis, asked for by the owner before the
  session with the scooter. The verdict tells apart silence, another protocol, a stopped stream and
  missing frames; a link lost on the way is no longer taken for a wrong device; Bluetooth that is off
  is explained; serials in undocumented frames are masked; requests to other sites are blocked.
  Checked against a fake scooter only.
- T-000 (2026-12-27): connection, diagnosis, reading, backup, masked report, demo, offline use, deploy.
  Checked against a fake scooter only.
