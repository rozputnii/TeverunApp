# Experiments for the owner

Tests that settle what the internet cannot. **In every one of them this app only reads.** Where something changes, the
stock app changes it. Go in the order of the table, from the safest to the riskiest, and stop whenever you like: each
test is useful alone. What is already known is in [settings.md](settings.md).

| # | Test | What changes on the scooter | Needs a computer |
|---|---|---|---|
| [X1](#x1-what-exactly-is-this-scooter) | What exactly is this scooter: **answered** | nothing | no |
| [X2](#x2-voltage-on-the-display) | Voltage on the display: **answered**, the charging log goes on | nothing | no |
| [X3](#x3-parking-mode-and-the-unknown-bit) | Parking mode and the unknown bit | nothing | no |
| [X4](#x4-the-exact-bytes-of-the-stock-app) | **The exact bytes of the stock app** | units, and back | yes |
| [X5](#x5-speed-limit-one-step-and-a-restart) | Speed limit, one step and a restart | speed limit, and back | better with |
| [X6](#x6-motor-mode) | Motor mode | motor mode, and back | better with |
| [X13](#x13-the-limit-of-the-remote) | The limit of the remote | 25 km/h limit, and back | no |
| [X7](#x7-sleep-time-and-p-recovery-time) | Sleep Time and P Recovery Time | both timers, and back | no |
| [X8](#x8-eabs-one-step-down) | EABS, one step down | EABS, and back | better with |
| [X9](#x9-start-strength-one-step-up) | Start strength, one step up | start strength, and back | better with |
| [X10](#x10-percent-of-what) | Percent of what | speed limit, and back | no |
| [X11](#x11-safe-mode) | Safe Mode | unknown | better with |
| [X12](#x12-the-menu-on-the-display) | The menu on the display | nothing, if no button slips | no |
| [X14](#x14-from-95--down) | From 95 % down | nothing | no |

## Before and after each test

- Scooter on its stand on flat ground, off the charger, battery between 40 and 80 %. Nobody on it, hands off the throttle.
- **This scooter pulls away on the throttle alone**, without a push. Outside parking mode any touch launches it. So **leave P
  on during every report**: gears can be switched with it, only the display goes on showing P. After releasing it, look at
  the gear before you touch the throttle.
- Change gears with **short** presses of "+" and "−". Holding "+" or "M" switches the motors.
- Only one app can be connected. Close the stock app before opening this one, and the other way round.
- **Report**, in every test, means: disconnect and connect again with this app, switch through **all three gears** on the
  scooter until "Налаштування" says "Усі передачі зчитано." (all gears read), open "Діагностика", tap "Скопіювати звіт"
  (copy report). Reconnecting matters: the app keeps the last reading of a gear until then, so without it a report can
  show old values. The report is masked and safe to paste.
- **Before each test: a report, [compared](#compare) with the three lines below, and "Зберегти бекап"** (save backup; it holds
  the scooter's number, so keep it on the phone). If something already differs, do not start and send the report. Only if you
  have changed that value yourself and know it, this report becomes the new reference.
- **Switching off** always means holding the power button for 3 seconds. A short press releases parking mode instead.
- **In the stock app, before the first tap:** after it connects, switch through all three gears on the scooter. The stock app
  is said to remember only the gears it has seen and to resend all of them with one tap, the unseen ones with old or
  default values ([W3], another model). So far no such damage was seen here.

### Compare

Do this after every change and **always before riding**. Under "gears:" the report must show these three lines: the limit
at 100 %, EABS 3 and start strength 2, as the owner has set them, and km.

```text
1  55 71 00 01 00 1E 64 6E 32 32 14 64 0F 0F 30 3C 00 00 23 3D
2  55 71 00 02 00 1E 64 6E 32 32 14 64 0F 0F 30 3C 00 00 23 3B
3  55 71 00 03 00 1E 64 6E 32 32 3C 64 19 19 30 3C 00 00 23 82
```

All three were read on 2026-12-29 and again on 2026-12-30, 12:01 UTC. **From 13:36 UTC that day on every gear has read a limit of
80 % and start strength 1 instead.** The owner was asked then whether they changed it. If they did, these are the new reference:

```text
1  55 71 00 01 00 1E 64 6E 31 31 14 50 0F 0F 30 3C 00 00 23 B1
2  55 71 00 02 00 1E 64 6E 31 31 14 50 0F 0F 30 3C 00 00 23 B7
3  55 71 00 03 00 1E 64 6E 31 31 3C 50 19 19 30 3C 00 00 23 0E
```

The last pair is a checksum and changes with everything.
Otherwise only the pair of the tested setting may differ:

| Tested setting | Pair, counted from 1 | Now |
|---|---|---|
| EABS (X8) | 9 and 10, first digit | `3` |
| Start strength (X9) | 9 and 10, second digit | `2` |
| Speed limit (X5, X10) | 12 | `64` = 100 |
| Units (X4) | 18 | `00` = km, `02` = miles |
| Timers (X7) | 19 | `23` |

### Stop rule

If any **other** pair differs, in any gear: do not ride, do not tap "Reset", change nothing more, and send the reports from
before and after. This holds above all for pairs 6, 7, 8, 11 and 13 to 16: magnets, wheel, temperature, the unknown limit of
the gear, currents and voltage.

**X11 and X13 are different:** there the changed pairs are the result, and which ones is unknown. Do not ride, finish the steps
of the test, and apply this rule only to what has not returned after the last step.

There is one exception for everything else: a value you have changed by mistake **just now, in the menu on the display, and whose old value you
know**. Set it back at once in the same menu, then make a report, compare, and send it before riding.

## X1. What exactly is this scooter

Answers which documents apply at all. Nothing is changed.

**Answered on 2026-12-27:** BOSCH and tubeless, a remote is used, it pulls away without a push, Safe Mode is off and its "?"
says nothing concrete ([settings.md](settings.md#safe-mode)). **The rest was answered on 2026-12-29:** neither `44` nor `45`
came in twenty rounds of frames, so this scooter does not send them on its own.

1. Are the motor covers marked BOSCH? Do the tyres say TUBELESS?
2. Did it come with a remote that has a lock and an unlock button?
3. From memory: when the scooter stands still and you press only the throttle, does it pull away, or does it need a push
   with the foot first?
4. In the stock app: is Safe Mode on or off, and what does the "?" next to it say, word for word?
5. Copy a report with all three gears.

**Send:** the answers and the report.

| Result | Meaning |
|---|---|
| BOSCH and tubeless | it is the 2026 version, and the spare parts and documents of that version apply |
| It pulls away without a push | bit 6 = 0 means "no push needed", so the manual is right and the reference wrong. The other way round if it needs a push |
| Frames `44` or `45` in the report | they are described as the versions of the display and the controllers, which would show what "2.0.19" belongs to |

**Undo:** nothing to undo.

## X2. Voltage on the display

**Answered on 2026-12-29:** pair 6 of frame `52` is the voltage in tenths of a volt without its high byte, see
[protocol.md](protocol.md#the-owners-scooter). The app shows it under "Діагностика", so it can be compared with the
display at any charge. The display shows whole volts and seems to cut the tenths off.

| UTC | On the charger | Charge | Volts on the display | Pair 6 |
|---|---|---|---|---|
| 2026-12-29, about 15:00 | not yet | 0 % | 48 | `E7`, 48.7 V |
| 2026-12-29, 16:13 | about 73 min | 22 % | not noted | `2C`, 55.6 V |
| 2026-12-29, 21:01 | about 6 hours in all | 66 % | 60 | `5A`, 60.2 V |
| 2026-12-30, 12:01 | at most 21 hours in all | 100 % | 68 | `A9`, 68.1 V |

**How long a charge takes** is what the owner wants to know, so they send a reading now and then. The minute without the
charger is neglected, as they asked. This charge took more than 6 hours, and the scooter stayed on the charger for the whole
night (the owner says so). Whether the charger was done by 12:01, and since when, is not known: its light is red while it
charges and green at the end ([O1], p. 13), and nobody noted it. The percentage is no measure for it: 22 % took 73 minutes and
the next 44 % nearly 5 hours, on the same charger. It seems to follow the voltage: 60.2 V were 66 % on 2026-12-29 and 65 % two
days before.

**The charger.** The label of the owner's one has not been read. [I1] (p. 13) quotes a label with 60 V and 2 A and gives about
13 hours for 27 Ah. 60 V is the class of the battery, 67.2 V the end of a charge ([O1], p. 17): Teverun Europe sells a charger
for the Ultra as "(60V) 67.2V 2A" ([I12]).

**At the next charge** (2026-12-30) note when it was plugged in, copy a report every one or two hours while somebody is there, note
when the light turned green, and take a photo of the label of the charger. That shows what the percentage is really worth and lets
the app tell the hours: [battery.md](battery.md#still-missing).

**68.1 V is a little more than that.** Lithium cells are usually charged to 4.20 V, give or take 0.05 V. More than that stresses
the battery and makes it less safe ([G8]). For 16 cells it ends at 68.0 V. So the scooter measures a little too much, or the
charger gives a little too much, or both. The owner asked whether the whole night on the charger did it. With a sound charger it
should not: that limits the voltage and cuts the current off when the battery is full ([G8]). **Whether this charger is sound is
not known**, and the 68.1 V may be a sign that it is not. In any case a battery should stay at its peak as short as possible
([G8]), and [O1] (p. 13) warns of overcharging after too long a charge.

- **Do not measure at the plug of the charger.** It carries the full voltage, and even after unplugging it must not be touched
  for about 10 seconds: [O1] (p. 13) warns of an electric shock, [I1] (p. 21) of what is left in it.
- Take the charger off when it is done ([O1], p. 13). Do not charge for long with nobody there ([O1], p. 14), nor during the
  night ([I1], p. 21).
- Do not use the charger again and ask the dealer if its light stays dark, after a fall or a hard hit, with a damaged cable, or
  if a charge takes too long ([O1], p. 13). From empty, about 13 hours are normal with 2 A ([I1], p. 13).
- The same if the app shows 68.8 V or more after a charge. The display may still say 68 then. **This limit is ours, not
  Teverun's** ([L5](settings.md#evidence-levels)): it makes 4.30 V per cell, and long charging above that deposits lithium in
  the cells ([G8]).

## X3. Parking mode and the unknown bit

Bit 7 of byte 11 of `55 72` comes and goes. The reference calls it "park".

**Still open.** The first three readings with photos of the display were on 2026-12-29 and 2026-12-30, and P is on every photo. At
0 % of charge pair 12 of frame `72` was `08` in the report, at 66 and at 100 % it was `88` in the report and in the backup.
Photos and reports are not from the same second, so P may have been off in between. Whether it was on during the other
reports is not known, because gears can be switched either way.

**Nearly answered on 2026-12-30.** A report from 16:04:40 UTC, right after arriving, has `08`, and the backup of 55 seconds later has
`88`, with nothing else changed. At 15:47 a photo shows gear 1 without P, and the report of the same connection has `08`. Photos
and reports are still not from the same second, so one pair of glances is left:

1. Let the scooter stand until P shows on the display. Connect and copy a report.
2. Stand on the **left** side of the scooter, right hand away from the handlebar: the throttle is on the right. Press the
   **left** brake lever and keep holding it. P goes away. **The throttle is live now.** Without reconnecting, copy the
   second report within a few seconds.
3. Release the brake, touch nothing, and count the seconds until P comes back by itself.

**Send:** the reports, in order, and the seconds.

| Result | Meaning |
|---|---|
| Pair 12 of frame `72` is `88` with P and `08` without | the bit is parking mode |
| Pair 12 is `08` with P as well | the bit is something else |
| P comes back after about 40 s | "P Recovery Time 40" is this time in seconds |

**Undo:** P comes back by itself, or switch the scooter off.

## X4. The exact bytes of the stock app

**The most valuable test here.** Android can record everything the phone sends over Bluetooth. If the stock app changes one
harmless setting during the recording, we see the very bytes Teverun sends: which write mode, for which gear, how many
frames, and what stands in the bytes that did not change. Without this no write can be designed, because the published
description contradicts itself exactly there.

Units are the setting to change: you have switched them before, both ways, and nothing else moved.

> **The recording is private.** It holds the scooter's number and everything else the phone did over Bluetooth, and the bug
> report around it holds much more. Never commit it, never upload it, never send the file. Send only the lines printed in
> step 7. They are cut to one frame of settings each and hold no names.

1. Switch off or disconnect the watch, headphones and other Bluetooth devices.
2. Enable developer options (Settings, About phone, tap "Build number" seven times). There, set "Enable Bluetooth HCI
   snoop log" to **Enabled**, not "filtered". Switch Bluetooth off and on: the recording starts only then.
3. Make the "before" report with this app and disconnect.
4. Note the clock time. Open the stock app, connect, switch through all three gears on the scooter, wait 10 seconds. Change the units from km to
   miles, once. Wait 10 seconds. Change them back, once. Wait 10 seconds. Close the app. Write down the clock time of each
   tap.
5. In developer options choose "Take bug report", the full one. Then set the snoop log back to disabled and switch Bluetooth
   off and on.
6. Move the zip to a computer and unpack it. The recording is usually `FS/data/misc/bluetooth/logs/btsnoop_hci.log`;
   phone makers move it, so search for `btsnoop`.
7. Use the Mac: the owner has one and Windows, and there the commands work as written. Drag
   [Wireshark](https://www.wireshark.org/) into Applications, open Terminal in the unpacked folder and run the lines one by
   one. The first finds the recording: put its path in place of `btsnoop_hci.log` below. The third prints the settings
   frames. The fourth lists what the phone has sent, without contents: the channel number, the first two bytes, how many times
   and when for the first time:

   ```sh
   find . -name "*btsnoop*"
   alias tshark=/Applications/Wireshark.app/Contents/MacOS/tshark
   tshark -r btsnoop_hci.log -Y "btatt.value[0:2] == aa:18 || btatt.value[0:2] == 55:71 || btatt.value[0:2] == 55:72" -T fields -e frame.time_epoch -e btatt.handle -e btatt.value | awk '{print $1, $2, substr($3,1,40)}'
   tshark -r btsnoop_hci.log -Y "btatt.opcode == 0x12 || btatt.opcode == 0x52" -T fields -e frame.time_epoch -e btatt.handle -e btatt.value | awk '{k=$2" "substr($3,1,4); if(!(k in t))t[k]=$1; n[k]++} END{for(k in n) print k, n[k], t[k]}' | sort
   ```

   The commands were tried on Linux with an artificial recording only. If they print nothing, say so instead of sending the file.
8. Delete the zip, the unpacked folder and the bug report on the phone.
9. Make the "after" report with this app.

Copy the lines with their `awk` part. Without it a line can carry a second frame behind the first, and that one may be
the frame number.

**Send:** both reports, the time from step 4 and those of the taps, all lines of the fourth command, and from the third the lines with `aa18` plus
two or three `5571` lines around each. In those the last column must start with `aa18`, `5571` or `5572` and be **exactly 40
characters** long. Send nothing else.

| Result | Meaning |
|---|---|
| Unchanged bytes are `ff` | the "FF means no change" rule is real for this scooter |
| Unchanged bytes repeat the current values | the stock app always sends the full set, current and voltage included. Then FF must never be used, and the owner decides whether this app may send those values back unchanged (R-013) |
| Byte 2 is 0, 2, 5 or 8 | the write mode |
| One frame, or several with gears 1 to 5 | whether a change has to be repeated for each gear |
| Bytes 4 and 17 have bit 7 set | how the motors are kept on during any other change |
| `aa18` stands on the channel whose first `aa01` came **before** the stock app was opened | that greeting is from this app, which writes to `…aca3…`, so the settings go there too. A later `aa01` proves nothing: the stock app greets as well |
| `aa18` stands on another channel | the stock app writes somewhere else. Nothing can be designed before that is understood |
| Other numbers starting with `aa` | further commands of the stock app, worth knowing so that they are never copied |
| No `aa18` at all | the stock app uses another command. Stop and send the times of the taps |

**Undo:** the units are back after step 4. If not, set them in the stock app.

## X5. Speed limit, one step and a restart

Answers the open questions of T-002. Record it as in X4 if that worked.

**The restart is answered:** the limit of 100 %, set by the owner, was still there after one (2026-12-29). So step 3 may be
skipped, and the step of the "−" is what is left.

1. In the stock app note the present number next to Speed Limit. Press "−" **once** and note the new one: the difference is
   the step.
2. Close the stock app and copy a report of all three gears.
3. Switch the scooter off, wait a minute, switch it on, copy a report again.
4. Put the old number back in the stock app and copy the last report.

**Send:** the step, the three reports and, if recorded, the lines of X4.

| Result | Meaning |
|---|---|
| Only byte 11 changed, in all gears | one shared limit, and the change is clean |
| Byte 10 (pair 11) changed too | **stop rule**, do not ride. It would mean that a write of the limit also touches the gears |
| The old number is back after the restart | the change is not stored |

**Undo:** set the old number again.

## X6. Motor mode

1. Standing still, choose the rear motor in the stock app, copy a report, choose both again, copy a report.
2. Do the same on the scooter: a long press of "+" or of "M", depending on the version. The display shows F and R.
3. Leave one motor on, switch off and on, and see which mode it wakes up in.

**Send:** the reports in order, which button works, and the mode after the restart.

| Result | Meaning |
|---|---|
| Only `55 72` changed | the mode is not part of the settings frame, as seen before |
| It wakes up with both motors, or with one | what the scooter remembers. One 60 V Ultra owner is said to complain that theirs always starts with one (unverified) |

**Undo:** choose both motors. Check for F and R on the display before riding.

## X7. Sleep Time and P Recovery Time

1. Move Sleep Time one step, note the value, copy a report, move it back.
2. Move P Recovery Time one step, note the value, copy a report, move it back. Do not ride in between.
3. Note every value the two sliders offer, if it can be seen without letting go.

**Send:** the values and the reports.

| Result | Meaning |
|---|---|
| Sleep 5 reads as 2, or 30 as 4 | the table off, 1, 5, 10, 30, 60 is right |
| P Recovery 30 reads as 3, or 50 as 5 | the unit is tens |

**Undo:** 10 and 40.

## X8. EABS, one step down

Down, because weaker braking is the safer surprise. **Never on a full battery.**

**Known already:** the owner has changed EABS from 5 to 3 and the start strength from 1 to 2, and both halves followed in
all three gears (2026-12-29). They did it in the stock app.

1. Check that both hydraulic brakes work.
2. In the stock app note the EABS value and lower it by one. Make a report and [compare](#compare) all three gears. **Ride
   only if nothing but EABS differs.**
3. On a dry, flat, empty place, wearing a helmet: brake gently from walking speed, then from 15 km/h, always with the
   levers.
4. Put the old value back, make a report and compare again.

**Send:** the reports, and whether the difference can be felt.

| Result | Meaning |
|---|---|
| Both EABS halves read the new value in all gears | one change reaches every gear |
| Only the current gear changed | it is a setting of the gear |

**Undo:** set the old value again.

## X9. Start strength, one step up

1. In the stock app note the value and raise it by one. Make a report and [compare](#compare) all three gears. **Ride only
   if nothing but the start strength differs.**
2. Same place and helmet as in X8. Pull away at walking pace, front wheel straight.
3. Put the old value back, make a report and compare again.

**Send:** the reports and how it feels. **Result:** the same table as in X8. That the front and the rear value move together
was seen on 2026-12-29.
**Undo:** set the old value again.

## X10. Percent of what

A ride, so only on a closed, flat, dry and empty stretch, with a helmet and hydraulic brakes checked. The same stretch,
direction, tyre pressure and nearly the same charge each time. Speed from GPS, not from the display. Within the law.

Low percentages on purpose: they give a bigger difference at a lower speed.

1. Note the present limit, then set 60 %. Make a report and [compare](#compare) all three gears. **Ride only if nothing but
   the limit differs** (`3C`).
2. Note the highest steady speed in gear 2, then in gear 3.
3. Set 40 %, report, compare (`28`), and ride both gears again. If the scooter barely pulls, stop there and note it.
4. Put the old limit back, report, compare.

**Send:** gear, percent, speed and charge of each run.

| Result | Meaning |
|---|---|
| At 40 % the speed is about a third lower than at 60 % | a limit of speed or of motor voltage |
| It is about 15 to 20 % lower | a limit of power: air drag takes far more power as the speed grows |
| Something in between | not decided by this test: send the numbers |
| Gear 2 does not change at all | gear 2 has a limit of its own |

**Undo:** set the old limit again.

## X11. Safe Mode

Late in the list on purpose: the app itself says it changes "certain parameters", and nobody knows whether all of them come
back. Do it only after X4, so that the recording shows what is sent.

1. Reports and a fresh backup of all three gears.
2. Switch Safe Mode on. Reports of all three gears. **Do not ride.**
3. Switch it off. Reports of all three gears.
4. Switch the scooter off and on. Reports once more.

**Send:** the four sets of reports and the lines of the recording.

| Result | Meaning |
|---|---|
| Bytes change and all return | now we know what Safe Mode is, and that it can be undone |
| Something does not return | apply the stop rule |
| Nothing changes in `55 71` | it lives somewhere else, and this app cannot show it |

**Undo:** switch it off. For whatever has not returned after step 4: stop rule, nothing by hand.

## X12. The menu on the display

Changes nothing. The first part, steps 1 to 4, shows [how the buttons work](display.md#changing-a-value) on this scooter:
the tab "Дисплей" goes through it as well, under "Перший раз". The second part would prove which byte is which, because
the menu shows the factory values under their official names. **The menu is also the one place where a slip can change the
battery voltage or switch off the overheating protection.** So: "+" and "−" are safe only while the number does **not**
blink and P01 really gives way to the next number.

1. Connect with this app, read all three gears and save a backup.
2. With P lit, double-click "M" on the main screen. P01 (units) appears. If the menu does not open with P lit, the test
   is over.
3. Press "+" once: P02 has to appear. Press "−" to go back. **If P01 stays and its value changes instead, this menu
   stores whatever you touch:** press "−" until the value is 0 again, touch nothing more, and hold the power button for
   3 seconds. The test is over.
4. Double-click "M". If the number under P01 blinks, do not press "+" or "−": double-click "M" once more, and the menu
   closes. If it has closed at once, that is a result too.
5. Open the menu again and film the display. Press "+" once at a time and let each number stand for two seconds, until
   P01 is back. Leave **from P01 only**, as in step 4.
6. Open this app again, connect if the link is gone, and compare the film with the numbers in the tab "Дисплей". Copy a
   report of all three gears and compare it with the one before.

**Send:** what happened in step 4, and every P-number with its value.

| Result | Meaning |
|---|---|
| The number blinks in step 4 | the way of the newest manuals, the one the tab teaches |
| The menu closes at once in step 4 | the way of January 2025: holding "M" opens and stores a value. The tab has to be changed |
| The numbers are those of the tab | the names in the manuals and the bytes mean the same |
| Another number, or an item that the tab does not have | a finding. Do not "correct" it |

**Expected** as of 2026-12-29: P01 0, P02 60, P03 10, P04 10.0, P05 30, P06 100, P07 0, P08 2, P09 0, PA 40, PC 3, PE 110.
One manual leaves out P06, P07, P09 and PF.

**Undo:** nothing to undo. After a slip follow the exception in the [stop rule](#stop-rule).

## X13. The limit of the remote

The remote switches a 25 km/h limit, and it has been taken off once already. Only for someone who knows how to take it
off again: on the version before Bosch it is lock and unlock together for 5 seconds, and the lightning button puts it back.

1. Copy a report of all three gears with the limit off.
2. Put the limit on with the remote. Does the display show anything new? Copy a report of all three gears.
3. Take it off, copy the last report.

**Send:** the three reports and what the display showed.

| Result | Meaning |
|---|---|
| A byte changes and comes back | this app can show that the scooter is limited |
| Nothing changes | the limit lives elsewhere, and a slow scooter with healthy settings may simply be limited |

**Undo:** take it off with the remote. If that does not work, change nothing else and ask the dealer.


## X14. From 95 % down

Shows how many kilometres the points of the display are worth where nobody has read anything yet, between 95 and 73 % and below 65 %.
It is ordinary riding, so the preparations for the other tests do not apply.

1. Ride as usual and do not charge in between.
2. Before each lock with the remote, and at home, connect and copy a report. One gear is enough. After a lock the trip is gone.
3. Go down to about 20 or 30 %, not to 0: a cell suffers when it is empty, and the scooter hardly moves then.

**Send:** the reports.

| Result | Meaning |
|---|---|
| 73 % comes about 14 km after 95 %, give or take 4 | the table in [battery.md](battery.md#what-is-really-left) holds |
| much earlier or later | the table is off there and has to follow the readings |

**Undo:** nothing to undo.

## Do not test

- Strong braking on a full battery, or down a long hill right after charging.
- "Reset", "System Upgrades" and "OTA" in the stock app.
- Anti-theft away from home, cruise on a road.
- The items P02, P04, P05, PE, PF and PH of the display menu.
- Web pages and patched apps that promise to unlock a Teverun.

[O1]: https://teverun.com/wp-content/uploads/2025/01/blade-mini-manual-2025.pdf
[I1]: https://cdn.shopify.com/s/files/1/0968/8318/files/Teverun-Blade-Mini-Ultra-Manuel-FR.pdf
[I12]: https://teverun-europe.com/product/charger-60v-67-2v-2a-lp16/
[G8]: https://www.batteryuniversity.com/article/bu-409-charging-lithium-ion
[W3]: https://www.escooter-stammtisch.de/forum/index.php?thread/3550-meine-meinung-und-erkenntnisse-zur-offiziellen-teverun-app/
