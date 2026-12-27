# Experiments for the owner

Tests that settle what the internet cannot. **In every one of them this app only reads.** Where something changes, the
stock app changes it. Go in the order of the table, from the safest to the riskiest, and stop whenever you like: each
test is useful alone. What is already known is in [settings.md](settings.md).

| # | Test | What changes on the scooter | Needs a computer |
|---|---|---|---|
| [X1](#x1-what-exactly-is-this-scooter) | What exactly is this scooter | nothing | no |
| [X2](#x2-voltage-on-the-display) | Voltage on the display | nothing | no |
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
| [X12](#x12-the-menu-on-the-display-optional) | The menu on the display, optional | nothing, if no button slips | no |

## Before and after each test

- Scooter on its stand on flat ground, off the charger, battery between 40 and 80 %. Nobody on it, hands off the throttle.
- **This scooter pulls away on the throttle alone**, without a push. Outside parking mode any touch launches it.
- Only one app can be connected. Close the stock app before opening this one, and the other way round.
- **Before:** connect with this app, switch through **all three gears** on the scooter, tap "Зберегти бекап" (save backup),
  then "Діагностика", "Скопіювати звіт" (copy report). The report is masked and safe to paste; the backup holds the
  scooter's number, so keep it on the phone.
- **After:** the same report again, all three gears. The stock app is said to resend every gear from its own memory with
  one tap ([W3], another model), so damage could sit in a gear nobody was looking at.
- **Stop rule.** If any of the [bytes that must never change](settings.md#is-the-configuration-healthy) differs in any
  gear, do not ride, do not tap "Reset", change nothing more, and send both reports.

## X1. What exactly is this scooter

Answers which documents apply at all. Nothing is changed.

**Answered on 2026-12-27:** BOSCH and tubeless, a remote is used, it pulls away without a push, Safe Mode is off. **Still
missing:** the text behind the "?" of Safe Mode (a screenshot will do) and the report.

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

Bluetooth sends no voltage, but the manuals say that short presses of "M" on the main screen go through total distance,
trip, maximum and average speed, **voltage, current, motor temperature**.

1. On the main screen press "M" briefly, once at a time, until a number with V appears. **Do not double-click**: that
   opens the settings menu. If it opens anyway, press nothing else and switch the scooter off with the power button.
2. Write down the voltage and the charge in percent. Copy a report right away.
3. Repeat on another day with a clearly different charge, for example 80 % and 40 %.

**Send:** the voltage, the percent and the report for each charge.

| Result | Meaning |
|---|---|
| The voltage moves and byte 15 stays 60 | byte 15 is the nominal voltage, a fixed setting |
| Byte 15 follows the display | it is a live reading, as on another model. Then a write would have to treat it differently |

**Undo:** nothing to undo.

## X3. Parking mode and the unknown bit

Bit 7 of byte 11 of `55 72` comes and goes. The reference calls it "park".

1. Let the scooter stand until P shows on the display. Copy a report.
2. Stand **next to** the scooter, press one brake and keep holding it: P goes away. **The throttle is live now, do not touch it.** Copy the
   second report within a few seconds.
3. Count how many seconds pass until P comes back by itself.

**Send:** both reports, in order, and the seconds.

| Result | Meaning |
|---|---|
| The byte is `88` with P and `08` without | the bit is parking mode |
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
> step 7. They contain settings and no names.

1. Switch off or disconnect the watch, headphones and other Bluetooth devices.
2. Enable developer options (Settings, About phone, tap "Build number" seven times). There, set "Enable Bluetooth HCI
   snoop log" to **Enabled**, not "filtered". Switch Bluetooth off and on: the recording starts only then.
3. Make the "before" report with this app and disconnect.
4. Open the stock app, connect, wait 10 seconds. Change the units from km to miles, once. Wait 10 seconds. Change them back,
   once. Wait 10 seconds. Close the app. Write down the time of each tap.
5. In developer options choose "Take bug report", the full one. Then set the snoop log back to disabled and switch Bluetooth
   off and on.
6. Move the zip to a computer and unpack it. The recording is usually `FS/data/misc/bluetooth/logs/btsnoop_hci.log`;
   phone makers move it, so search for `btsnoop`.
7. Use the Mac: the owner has one and Windows, and there the commands work as written. Drag
   [Wireshark](https://www.wireshark.org/) into Applications, open Terminal in the unpacked folder and run the lines one by
   one. The first finds the recording: put its path in place of `btsnoop_hci.log` below. The third prints the settings
   frames, the fourth which channel has which number:

   ```sh
   find . -name "*btsnoop*"
   alias tshark=/Applications/Wireshark.app/Contents/MacOS/tshark
   tshark -r btsnoop_hci.log -Y "btatt.value[0:2] == aa:18 || btatt.value[0:2] == 55:71 || btatt.value[0:2] == 55:72" -T fields -e frame.time_relative -e btatt.handle -e btatt.value
   tshark -r btsnoop_hci.log -Y "btatt.opcode == 0x09" -T fields -e btatt.handle -e btatt.uuid128
   ```

   The commands were tried on Linux with an artificial recording only. If they print nothing, say so instead of sending the file.
8. Delete the zip, the unpacked folder and the bug report on the phone.
9. Make the "after" report with this app.

**Send:** what step 7 printed (from the settings frames, the lines with `aa18` and two or three `5571` lines around each are
enough) and both reports. Every line must start with `aa18`, `5571` or `5572` in the last column; send nothing else.

| Result | Meaning |
|---|---|
| Unchanged bytes are `ff` | the "FF means no change" rule is real for this scooter |
| Unchanged bytes repeat the current values | the stock app always sends the full set, current and voltage included. Then FF must never be used, and the owner decides whether this app may send those values back unchanged (R-013) |
| Byte 2 is 0, 2, 5 or 8 | the write mode |
| One frame, or several with gears 1 to 5 | whether a change has to be repeated for each gear |
| Bytes 4 and 17 have bit 7 set | how the motors are kept on during any other change |
| The handle belongs to `…aca3…` or `…8841…` | the channel for writing |
| No `aa18` at all | the stock app uses another command. Stop and send the times of the taps |

**Undo:** the units are back after step 4. If not, set them in the stock app.

## X5. Speed limit, one step and a restart

Answers the open questions of T-002. Record it as in X4 if that worked.

1. In the stock app press "−" next to Speed Limit **once**. Note the new number: the difference is the step.
2. Close the stock app and copy a report of all three gears.
3. Switch the scooter off, wait a minute, switch it on, copy a report again.
4. Put 90 back in the stock app and copy the last report.

**Send:** the step, the three reports and, if recorded, the lines of X4.

| Result | Meaning |
|---|---|
| Only byte 11 changed, in all gears | one shared limit, and the change is clean |
| Byte 10 changed too | a write of the limit also touches the gears. Important for the design |
| The old number is back after the restart | the change is not stored |

**Undo:** set 90 again.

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

1. Check that both hydraulic brakes work.
2. In the stock app change EABS from 5 to 4 and copy a report of all three gears.
3. On a dry, flat, empty place, wearing a helmet: brake gently from walking speed, then from 15 km/h, always with the
   levers.
4. Put 5 back and copy a report.

**Send:** the reports, and whether the difference can be felt.

| Result | Meaning |
|---|---|
| Both EABS halves read 4 in all gears | one change reaches every gear |
| Only the current gear changed | it is a setting of the gear |

**Undo:** set 5 again.

## X9. Start strength, one step up

1. In the stock app change it from 1 to 2 and copy a report of all three gears.
2. Same place and helmet as in X8. Pull away at walking pace, front wheel straight.
3. Put 1 back and copy a report.

**Send:** the reports. **Result:** the same table as in X8, plus whether the front and the rear value moved together.
**Undo:** set 1 again.

## X10. Percent of what

A ride, so only on a closed, flat, dry and empty stretch, with a helmet and hydraulic brakes checked. The same stretch,
direction, tyre pressure and nearly the same charge each time. Speed from GPS, not from the display. Within the law.

Low percentages on purpose: they give a bigger difference at a lower speed.

1. Gear 2 at 60 %: note the highest steady speed. Then at 40 %.
2. The same in gear 3. If the scooter barely pulls at 40 %, stop there and note it.
3. Put 90 back.

**Send:** gear, percent, speed and charge of each run.

| Result | Meaning |
|---|---|
| At 40 % the speed is about a third lower than at 60 % | a limit of speed or of motor voltage |
| It is only about an eighth lower | a limit of power: the power that air drag takes grows with the cube of the speed |
| Gear 2 does not change at all | gear 2 has a limit of its own |

**Undo:** set 90 again.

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

**Undo:** switch it off. If a value stays, set it by hand in the stock app; if the app does not show that value, stop.

## X12. The menu on the display, optional

The menu shows the factory values under their official names, which would prove which byte is which. **It is also the one
place where a slip can change the battery voltage or switch off the overheating protection**, so it comes last and may be skipped.

The manuals disagree about the buttons. In one a double click on "M" leaves the menu, in the other it opens the value on
the screen for editing. So: "+" and "−" are safe only while the number does **not** blink.

1. Start filming. Double-click "M" on the main screen. P01 (units) appears.
2. Press only "+", once at a time, and let each number stand for two seconds. Go around until P01 is back.
3. Leave **from P01 only**, with a double click on "M". If the number starts to blink, do not press "+" or "−": double-click
   "M" once more.
4. Copy a report of all three gears and compare it with the one before.

**Send:** every P-number with its value.

**Expected if the names match the bytes:** P02 60, P03 10, P04 10.0, P05 30, P06 90 (one manual leaves P06 out), P08 1, PA 40, PC 5, PE 110. Any other pair is a
finding. Do not "correct" it.

**Undo:** nothing to undo. If a value was changed by accident, set it back at once and apply the stop rule.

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

## Do not test

- Strong braking on a full battery, or down a long hill right after charging.
- "Reset", "System Upgrades" and "OTA" in the stock app.
- Anti-theft away from home, cruise on a road.
- The items P02, P04, P05, PE and PH of the display menu.
- Web pages and patched apps that promise to unlock a Teverun.

[W3]: https://www.escooter-stammtisch.de/forum/index.php?thread/3550-meine-meinung-und-erkenntnisse-zur-offiziellen-teverun-app/
