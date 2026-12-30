# Scooter protocol

What this app relies on. Source: the description published by
[Laufbursche42/tr-lb-edition](https://github.com/Laufbursche42/tr-lb-edition), read on 2026-12-27.
Its author validated it on a Fighter Mini Pro. What the owner's scooter has shown so far is in
[its own section](#the-owners-scooter); **everything else is unconfirmed**. Mark a line
`confirmed on the scooter (date)` only when the bytes alone prove it or the owner has compared it with
the display.

What each setting means, its range and its risk: [settings.md](settings.md). Where every claim comes
from: [sources.md](sources.md). Tests that would settle the open points: [experiments.md](experiments.md).

**What that source says about its "Blade Mini" does not apply here.** It means a German 52 V unit that
sends no `55 43` and runs firmware 3.4.6 or 3.4.8. This scooter sends `55 43` with 2.0.19.

## Connection

- Scan by name prefix `T`, `XY` or `BT04`. `T2…` is the newer platform; `TDE…` and `TAT…` are German
  road-legal units, whose gears 2 to 4 are shown as 1 to 3 on the display.
- Service `495353…` (ISSC transparent UART): notify `49535343-1e4d-…`, write `49535343-aca3-…`.
  Otherwise a `0000ffxx` service, picking characteristics by property. Older units: `0003cdd0…`.
- **`49535343-aca3-…` is not a plain data channel by design.** The maker of the original Bluetooth module
  calls it "Air Patch": first bytes `03`, `09`, `0A` and `0B` are commands to the module itself, memory
  writes included. On this scooter the greeting works through it (confirmed 2026-12-27). Never send a frame
  there that does not start with `AA`.
- `49535343-8841-…` is the official data input of such modules. Nobody has shown what it does on this
  scooter. If it works, a frame there is a real command, so stay away from it.
- Wait about 1.5 s after connecting before discovery.
- The scooter streams on its own after the greeting `AA 01 10 00 FF…`, which has to be repeated about
  every 6.5 s or the stream stops. There is no request for a particular frame.

## Frames

20 bytes: header (`55` in, `AA` out), id, 17 payload bytes, CRC-8 (poly `07`, init `00`) over the first
19. Numbers are big-endian. Offsets below count from the header.

| Frame | Used for |
|---|---|
| `55 41`, `55 42` | battery serial, frame number: private, never exported |
| `55 43` | firmware version |
| `55 44`, `55 45` | described as versions of the display and of the controllers; this scooter does not send them on its own |
| `55 52` | voltage, current, charge, health |
| `55 53` | cycles, cell voltages |
| `55 54` | faults |
| `55 71` | **all settings, for the active gear only** |
| `55 72` | motor mode, raw speed, motor temperatures |
| `55 73` | trip, maximum speed, odometer |

There is no known command to switch gears or to read all of them, so the rider has to switch through
them on the scooter.

## The owner's scooter

Sources from 2026-12-27: a backup, five copied reports (front motor only with units in miles, then
both motors, the rear one only, both again and both after a ride, with units in km), a photo of the
display, screenshots of the stock app and what the owner saw and knows from riding. From 2026-12-29: with the
battery ridden empty a sixth report, of gear 1 only, with photos of the display and screenshots of the stock
app from the same session, though not from the same second; after about 73 minutes on the charger and a restart a seventh
one, of all three gears; after about six hours of charging an eighth one, of all three gears, with a backup of the same minute
and four photos of the display. From 2026-12-30: at 100 % of charge a ninth one, of all three gears, again with a backup
of the same minute and with two photos of the display. The frames are in
`src/protocol/fixtures/blade-mini-ultra.ts`, without the scooter's name. Later that day nine more reports along one trip, the last
one with a backup of 55 seconds later, and two photos of the display: they stand in [battery.md](battery.md#readings) and are not
fixtures yet. Name `T1…`, firmware 2.0.19.

Confirmed on the scooter (2026-12-27, or the date given):

- **Version.** 2026: BOSCH on the motor covers, tubeless tyres (the owner checked).
- **State.** Asked after the readings, the owner says that Safe Mode is off and that they had taken the 25 km/h
  limit off with the remote.
- **Connection.** The ISSC service with notify `49535343-1e4d-…` and write `49535343-aca3-…`. Every
  byte of the reports belonged to a valid 20-byte frame. A photo of the display taken while connected (2026-12-30) has a
  Bluetooth sign at the top left, one taken after the last report has none.
- **Gears.** There are three, numbered 1 to 3 in byte 3 of `55 71`. Gear 1 is locked at 15 km/h (the owner
  says so). **They can be switched with parking mode P on as well** (2026-12-29): `55 71` follows, while the display goes
  on showing P, and the new gear stands there when P is released. The owner saw it in this app and on the display, and
  corrected what they had said earlier that day.
- **Motor mode.** Bit 3 of byte 3 of `55 72` is the front motor, bit 3 of byte 11 the rear one: `08 00`,
  `08 08` and `00 88` for front, both and rear. Bit 7 of byte 11 is not part of the mode: it was also
  set in the backup (`08 80`) and at 66 and 100 % of charge with both motors on (`08 88`), and clear in the other reports. It
  may be parking mode, see the [open points](#open-points).
- **Units.** Bit 1 of byte 17 of `55 71` follows the units chosen in the stock app, for all gears at
  once. No other number in the frame changes with it.
- **Speed limit.** Byte 11 is the "Speed Limit" of the stock app. It is a **percentage**, not km/h, and
  one number for gears 2 and 3 together (the owner says so). It read 80 and later 90, each time the same
  as in the stock app, with no other byte of `55 71` changed, and 100 on 2026-12-29 in all gears. At 100 the "+" of the
  stock app is grey, so that is the highest value it offers. On 2026-12-30 it read 80 in all gears from 13:36 UTC on. Switching
  between km and miles does not change it, as expected of a percentage.
- **Real speed.** At 90 % with both motors, gear 2 tops out at about 35 km/h on the flat and 30 km/h up a
  slight slope (the owner measured it). It gives way to a slope, so the percentage may limit power rather
  than hold a speed.
- **EABS and start strength.** EABS is the high half of bytes 8 and 9, the start strength the low half: 5 and 1 on
  2026-12-27, 3 and 2 on 2026-12-29, after the owner had changed them, both times as in the stock app, and 3 and 1 on
  2026-12-30 from 13:36 UTC on. The two bytes have always been equal, so which of them belongs to the front motor has not been
  seen.
- **The owner's change reached all gears and survived a restart** (2026-12-29). After they had changed the speed limit,
  EABS and the start strength, all three gears carried the new values, and nothing else in them had changed. Gear 1 had
  them before and after the scooter was switched off and on. They had made the change in the stock app (the owner says so), so
  a change there reaches all gears.
- **Charge.** 73 in bytes 8 to 11 of `55 52` and in byte 13 of `55 73`, 73.0 % in the stock app. The
  scooter's own display showed 74 % a few minutes earlier. After a ride all five read 65,
  and so did the display, roughly. On 2026-12-29 all five read 0, like the stock app and the display. The scooter
  hardly moves then (the owner says so). After about 73 minutes on the owner's charger they read 22, like the display, later
  66 and the next day 100, like the display again, and 95 after a trip. **It follows the voltage and is no measure of what is
  left:** [battery.md](battery.md#what-the-percentage-on-the-display-is).
- **Voltage** (2026-12-29 and 2026-12-30). Byte 5 of `55 52`, in tenths of a volt, **without the high byte**:
  60.2 V would be `02 5A`, and only the `5A` comes. Byte 4 is always 0. The charge tells which multiple of 25.6 V is missing.
  The charger of the Ultra gives 67.2 V (O1 in [sources.md](sources.md), p. 17), which makes 16 cells of 4.2 V in a row:

  | Charge | Byte 5 | Voltage | Per cell, of 16 | On the display |
  |---|---|---|---|---|
  | 0 % | 231 | 48.7 V | 3.04 V | 48 V |
  | 22 % | 44 | 55.6 V | 3.48 V | not noted |
  | 65 % | 90 | 60.2 V | 3.76 V | not noted |
  | 66 % | 90 | 60.2 V | 3.76 V | 60 V |
  | 73 % | 102 | 61.4 V | 3.84 V | not noted |
  | 95 % | 141 | 65.3 V | 4.08 V | not noted |
  | 100 % | 152 to 169 | 66.4 to 68.1 V | 4.15 to 4.26 V | 68 V at 68.1 |

  The display shows whole volts and seems to cut the tenths off. A 0 in byte 5 is either 51.2 V or an empty field, so the
  app shows no voltage then. **At 100 % it reads 0.9 V more than the charger should give.** The scooter may measure a little
  too much, and then every row is a little too high, or the charger may give a little too much, or both:
  [X2](experiments.md#x2-voltage-on-the-display). The time a charge took and the distances ridden since point to the scooter:
  [battery.md](battery.md#what-is-really-left).
- **Odometer.** 108 in the frame, 108.0 km in the stock app, 67 miles on the display: always km.
  After a ride 111 in the frame and on the display, on 2026-12-29 134 in all three. **It can go back:** after the charge
  and the restart of that day it read 133, and so did the display, as if the last trip of 0.8 km had not been saved. Why is
  unknown. Being locked and unlocked with the remote does not cost it the tenths (2026-12-30): it read 135 after that and 137
  after 1.4 km more.
- **Trip** (2026-12-29). Bytes 6 and 7 of `55 73`, in tenths of a km: 8 in the frame, 0.8 km in the stock app and on
  the display.
- **Maximum speed** (2026-12-29). Bytes 4 and 5 of `55 73`, in tenths of km/h: 329 in the frame, "MAX SPEED 32.9"
  in the stock app. It and the trip start again with the scooter: after the restart both read 0. That would explain the
  5.7 km/h of 2026-12-27 in the report after a ride that had reached about 35 km/h. **Locking with the remote does the same**
  (2026-12-30): 0.3 km and 42.8 km/h were 0 a few minutes later. Once both were still there after a pause of 20 minutes and gone
  only later; why is unknown. The highest value so far is 57.4 km/h, at a limit of 80 % and with both motors, on an unknown slope.
- **Motor temperatures.** 21 and 21, as in the stock app. After a ride 17 and 18. On 2026-12-29 byte 9 of `55 72` read
  28 and byte 17 read 29. The stock app calls them F and R, the display F and A: front and rear. On 2026-12-30 they read 20
  and 21, while a photo of the display shows 20 for A, a degree less. Photo and report are not from the same second.
- **Cruise, kick start and anti-theft** read as off, as in the stock app.
- **Kick start off, bit 6 of byte 4 at 0, means no push is needed**: the scooter pulls away from a standstill on the
  throttle alone (the owner says so). The reference describes this bit the other way round.
- **Standstill** is a raw speed of 30000.
- **No current, no cells.** In `55 52` bytes 2 and 3, described as the voltage, and 6 and 7, described as the current, are
  always 0, and `55 53` and `55 54` never come. An empty field must not be decoded: raw 0 would read as 0 V and -1000 A.
- **Byte 15 of `55 71` is not the live voltage** (2026-12-29), unlike on a German Blade Mini. It read 60 at 100, 73, 66, 65,
  22 and 0 % of charge, at 100 % with 68 V on the display and at 0 % with 48 V.

Does not match the description:

- **Byte 10 of `55 71` does not act as the speed limit of the gear.** On related models it is the gear's
  own limit, in percent or in km/h. Here it reads 20, 20 and 60 for gears 1 to 3, which fits neither the
  15 km/h of gear 1 nor the 35 of gear 2, and the stock app has no settings per gear at all. What it does
  is unknown, so it is neither shown nor written.
- **Gears 1 and 2 have identical settings** and still run at 15 and about 35 km/h. Nothing in `55 71`
  explains the difference.

Read, but not compared with anything: bytes 12 and 13, the front and rear current of the gear, probably in
amps; byte 5, 30 (Teverun's manuals call it speed magnets, the reference pole pairs); wheel 10, protection
temperature 110, voltage code 48 (byte 14), nominal voltage 60. These are the values to
[recognise a damaged configuration by](settings.md#is-the-configuration-healthy).

### Open points

- **Lowest value and step of the speed limit** in the stock app.
- **How the stock app reaches all gears** with a change, by one frame or by one for each gear:
  [X4](experiments.md#x4-the-exact-bytes-of-the-stock-app).
- **Motor currents.** The stock app and the display show one for each motor, 0.0 A at a standstill (2026-12-29). Which
  bytes carry them has not been seen.
- **Timers.** Byte 18 is `23`. The stock app shows "Sleep Time 10" and "P Recovery Time 40". The low field
  (3) is described as an index into off, 1, 5, 10, 30 and 60 minutes, which fits. The upper field (4) looks
  like tens of seconds until parking mode, not a power-off timer.
- **Parking mode.** Bit 7 of byte 11 of `55 72` is described as "park". Nobody has compared it with the display at the same
  moment. All photos until 2026-12-30, 12:01 UTC show P, but the bit was 0 in the report at 0 % of charge and 1 in the
  reports and backups at 66 and 100 %. The other reports tell nothing, because gears can be switched with P on. **On
  2026-12-30 it behaved like parking mode:** 0 right after riding (twice) and right after unlocking, with a photo without P
  from the same minutes, 1 in the other six reports, and once it went from 0 to 1 at a standstill within 55 seconds with
  nothing else in the frame changed. What is missing is one look at the display in the same moment:
  [X3](experiments.md#x3-parking-mode-and-the-unknown-bit).
- **The 25 km/h limit of the remote.** Which byte shows it, if any, is unknown.
- **TCS.** The stock app has no such switch for this scooter, only "Safe Mode": "the vehicle will adjust
  certain parameters for enhanced safety". Which bits it changes, and whether TCS is among them, is
  unknown.
- **Bytes 2 and 3 of `55 73`** are described as the average or the live speed. They have always read 0 at a
  standstill, also after a trip of 0.8 km, when the stock app showed "AVG SPEED 0.0".
- Byte 16 of `55 73` (0 or 124 here) is described as status bits: battery lock, GPS lock, power level. Unconfirmed. On 2026-12-30
  it was 124 in two reports, both from after a restart and before the first metre.
- Bytes 14 to 18 of `55 43` have no known meaning. They are not constant: `00 00 00 31 00` as a rule, `03 01 7C 31 02` once on
  2026-12-27 and `02 00 FF 31 FF` once on 2026-12-30.

## Settings frame `AA 18` (not implemented)

Everything here comes from **one author** who tested another model. No independent project confirms it, and
nothing is known about firmware 2.0.19. Numbers in brackets are bits.

> **Do not rely on "`FF` means no change".** This file used to state it as a fact. The reference says so in its
> text, but its code never does it: it fills every byte of this frame. The same author's analysis of the
> Fighter Mini Pro firmware says that the controller stores what it gets without checking. If that holds here,
> an `FF` would set 255 for the current, the voltage and the protection temperature at once.

| Byte | Contents | Read from byte of `55 71` | Write |
|---|---|---|---|
| 2 | what is being written: 2 most settings, 5 traction control, 8 anti-theft; 0 is said to be ignored | | T-002 |
| 3 | gear being written | 3 | T-002 |
| 4 | cruise (0 to 2), ABS (3), start mode (6), rear motor (7) | 4, **without the motor bit** | T-004 |
| 5, 6, 7 | speed magnets or pole pairs, wheel, protection temperature | 5, 6, 7 | **never** |
| 8 | EABS (high half), front start (low half) | 8, the high half seen on the scooter only | T-003 |
| 9 | EABS (high half), rear start (low half) | 9 | T-003 |
| 10 | the gear's own limit, [without a visible effect here](#the-owners-scooter) | 10 | **not while its meaning is unknown** |
| 11 | general speed limit, percent | 11 | T-002 |
| 12, 13 | front and rear current | 12, 13 | **never** |
| 14, 15 | voltage code, nominal voltage | 14, 15 | **never** |
| 16 | eco (0), miles (1), anti-theft (2), TCS (4) | 17 | T-004 |
| 17 | cruise (0 to 2), ABS (3) and start mode (6) again, front motor (7) | 16, which reads 0 here | T-004 |
| 18 | timers; a Fighter Mini Pro ignores them | 18 | not planned |

Unsettled:

- **What the unchanged bytes must hold**: `FF` or the current values. If the stock app always sends all of them,
  even the "never" bytes travel in every frame, with their old values. Whether this app may do the same is the
  owner's decision, after [X4](experiments.md#x4-the-exact-bytes-of-the-stock-app).
- **Motor mode.** Written to bit 7 of byte 4 (rear) and of byte 17 (front), read from `55 72`. The reference calls the
  second one "dual motor", but sets it for front only as well; the author's other project doubts that it is a front motor
  bit at all. Here `55 71` shows 0 in both places while
  the motors are on, so a frame copied from it would say "both motors off". Reading is
  [confirmed for all three modes](#the-owners-scooter), writing is not.
- **Bytes 16 and 17 swap places** between the command and the answer.
- **Gears.** The reference sends one frame. It also says that the stock app repeats the write for gears 1 to 5, about
  200 ms apart, on some units, and fills the gears it has not read from its own memory.
- **Storage.** The speed limit, EABS and the start strength survive a restart ([seen on the scooter](#the-owners-scooter)).
  The reference reports controllers that forget the voltage, the start mode and the motor mode after days without power.
- **Silent refusal.** Described for write mode 0, for German units and for whole firmware versions. Owners of the German
  Ultra also saw values that were stored and had no effect. So reading back proves storage, not behaviour.

## Commands to stay away from

None of these may appear in the code, not even in a test that could reach a scooter. The firmware update uses
**the same channel** as the settings, so avoiding a channel does not protect from it.

| Frame | Described effect |
|---|---|
| `AA 04 …` | prepares a firmware update: erases |
| any frame starting with `BB` | the update itself, 12 bytes: controller, battery or display |
| `AA 1F …` | renames the scooter for good; on German units the name also switches the speed limit |
| `AA 1B …` | speed lock of a modified firmware |
| `AA 18` with write mode 8 | anti-theft: the motor is held until a phone connects |
| `AA 02 …` | deep sleep |
| `AA 03 …` | charge mode |
| `AA 1A …`, `AA 1C …`, `AA 08 …` | custom key, clock, lights: harmless by description, not needed |

## Write rules

1. Write only when the speed is 0 and the newest `55 71` and `55 72` are at most 2 s old.
2. No write before a backup of **every** gear has been saved. Damage in a gear that is not active is invisible.
3. Neighbours in a shared byte come from the newest frame **of the gear being written**, never from
   another gear, memory, a file or a profile. Anything may have changed since another gear was read:
   the units did between two frames of the same backup. **The two motor bits are the exception:** they come from
   `55 72`, because `55 71` always shows 0 there. Rear: bit 3 of its byte 11 goes to bit 7 of byte 4. Front: bit 3 of its
   byte 3 goes to bit 7 of byte 17. A recorded frame has to confirm this first.
4. After each write, wait for two fresh frames of the same gear and compare every setting, not only the changed one.
   On any other difference stop, show it, and offer to put the old value back. If a byte marked **never** has changed,
   stop and restore nothing: the way that damaged it cannot be trusted to repair it.
5. The first try of a new field is one step, then back. After it, read all gears.
6. A profile is a chain of such single writes. It stops at the first failure and says what was applied.
7. **Copy the stock app.** The first frame for a setting must equal, byte for byte, a frame recorded from the stock app
   on this scooter, except for the new value and the CRC. Without such a recording there is no write.
8. Write only to firmware 2.0.19 and a name starting with `T1`. After any change of either, back to reading.
9. Offer only values that the stock app offers. Refuse if a byte to be written has an undocumented bit set.
10. One write for one tap. No automatic retry: read first.
