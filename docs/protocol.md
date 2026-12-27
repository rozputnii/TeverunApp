# Scooter protocol

What this app relies on. Source: the description published by
[Laufbursche42/tr-lb-edition](https://github.com/Laufbursche42/tr-lb-edition), read on 2026-12-27.
Its author validated it on a Fighter Mini Pro. What the owner's scooter has shown so far is in
[its own section](#the-owners-scooter); **everything else is unconfirmed**. Mark a line
`confirmed on the scooter (date)` only when the bytes alone prove it or the owner has compared it with
the display.

What that source says about the Blade Mini Ultra: cruise control can be written, but the stock
firmware ignores it.

## Connection

- Scan by name prefix `T`, `XY` or `BT04`. `T2…` is the newer platform; `TDE…` and `TAT…` are German
  road-legal units, whose gears 2 to 4 are shown as 1 to 3 on the display.
- Service `495353…` (ISSC transparent UART): notify `49535343-1e4d-…`, write `49535343-aca3-…`.
  Otherwise a `0000ffxx` service, picking characteristics by property. Older units: `0003cdd0…`.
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
| `55 52` | voltage, current, charge, health |
| `55 53` | cycles, cell voltages |
| `55 54` | faults |
| `55 71` | **all settings, for the active gear only** |
| `55 72` | motor mode, raw speed, motor temperatures |
| `55 73` | trip, odometer |

There is no known command to switch gears or to read all of them, so the rider has to switch through
them on the scooter.

## The owner's scooter

Sources, all from 2026-12-27: a backup, five copied reports (front motor only with units in miles, then
both motors, the rear one only, both again and both after a ride, with units in km), a photo of the
display, screenshots of the stock app and what the owner saw and knows from riding. The frames are in
`src/protocol/fixtures/blade-mini-ultra.ts`, without the scooter's name. Name `T1…`, firmware 2.0.19.

Confirmed on the scooter (2026-12-27):

- **Connection.** The ISSC service with notify `49535343-1e4d-…` and write `49535343-aca3-…`. Every
  byte of the reports belonged to a valid 20-byte frame.
- **Gears.** There are three, numbered 1 to 3 in byte 3 of `55 71`. Gear 1 is locked at 15 km/h (the owner
  says so).
- **Motor mode.** Bit 3 of byte 3 of `55 72` is the front motor, bit 3 of byte 11 the rear one: `08 00`,
  `08 08` and `00 88` for front, both and rear. Bit 7 of byte 11 is not part of the mode: it was also
  set in the backup (`08 80`) and clear in the other reports. Its meaning is unknown.
- **Units.** Bit 1 of byte 17 of `55 71` follows the units chosen in the stock app, for all gears at
  once. No other number in the frame changes with it.
- **Speed limit.** Byte 11 is the "Speed Limit" of the stock app. It is a **percentage**, not km/h, and
  one number for gears 2 and 3 together (the owner says so). It read 80 and later 90, each time the same
  as in the stock app, with no other byte of `55 71` changed. Switching between km and miles does not
  change it, as expected of a percentage.
- **Real speed.** At 90 % with both motors, gear 2 tops out at about 35 km/h on the flat and 30 km/h up a
  slight slope (the owner measured it). It gives way to a slope, so the percentage may limit power rather
  than hold a speed.
- **EABS and start strength.** 5 and 1, as in the stock app. EABS stands in the high half of both byte 8
  and byte 9. Seen at these levels only.
- **Charge.** 73 in bytes 8 to 11 of `55 52` and in byte 13 of `55 73`, 73.0 % in the stock app. The
  scooter's own display showed 74 % a few minutes earlier. After a ride all five read 65,
  and so did the display, roughly.
- **Odometer.** 108 in the frame, 108.0 km in the stock app, 67 miles on the display: always km.
  After a ride 111 in the frame and on the display.
- **Motor temperatures.** 21 and 21, as in the stock app. After a ride 17 and 18.
- **Cruise, kick start and anti-theft** read as off, as in the stock app.
- **Standstill** is a raw speed of 30000.
- **No voltage, no current, no cells.** In `55 52` those fields are 0, and `55 53` and `55 54` never
  come. An empty field must not be decoded: raw 0 would read as 0 V and -1000 A.

Does not match the description:

- **Byte 10 of `55 71` is not the speed limit of the gear.** It reads 20, 20 and 60 for gears 1 to 3. That
  is not the speed of gear 1 (15 km/h) or gear 2 (about 35), and the stock app has no settings per gear at all. The meaning is unknown,
  so it is neither shown nor written.

Read, but not compared with anything: bytes 12 and 13, described as the front and rear current of the
gear; pole pairs 30, wheel 10, protection temperature 110, nominal voltage 60.

Open:

- **Range and step of the speed limit** in the stock app.
- **EABS and start strength.** The stock app has one of each, while the frame carries them for every
  gear. Whether a change there reaches all gears has not been seen.
- **Timers.** Byte 18 is `23`. The stock app shows "Sleep Time 10" and "P Recovery Time 40", so the
  upper field (4) looks like tens of the second one, not a power-off timer.
- **TCS.** The stock app has no such switch for this scooter, only "Safe Mode": "the vehicle will adjust
  certain parameters for enhanced safety". Which bits it changes, and whether TCS is among them, is
  unknown.
- **Bytes 4 and 5 of `55 52`** follow the charge: 102 at 73 %, 90 at 65 %. They may be the remaining range
  in km.
- Bytes 14 to 18 of `55 43`, and 5 and 16 of `55 73` (0, 67 or 57, and 0 or 124) have no known meaning.

## Settings frame `AA 18` (not implemented)

A payload byte left at `FF` means "no change". That works per byte, not per field, and several settings
share a byte. Numbers in brackets are bits.

| Byte | Contents | Read from byte of `55 71` | Write |
|---|---|---|---|
| 2 | write mode: 0 normal, 2 immediate | | T-002 |
| 3 | gear being written | 3 | T-002 |
| 4 | cruise (0 to 2), ABS (3), start mode (6), rear motor (7) | 4 | T-004 |
| 5, 6, 7 | pole pairs, wheel, protection temperature | 5, 6, 7 | **never** |
| 8 | EABS (high half), front start (low half) | 8, the high half seen on the scooter only | T-003 |
| 9 | EABS (high half), rear start (low half) | 9 | T-003 |
| 10 | described as the speed limit of the gear, [but not here](#the-owners-scooter) | 10 | **not while its meaning is unknown** |
| 11 | speed limit, percent | 11 | T-002 |
| 12, 13 | front and rear current | 12, 13 | **never** |
| 14, 15 | voltage code, nominal voltage | 15 | **never** |
| 16 | eco (0), miles (1), anti-theft (2), TCS (4) | 17 | T-004 |
| 17 | dual motor (7), other bits undocumented | 16 | T-004 |
| 18 | timers; the scooter is said to ignore them here | 18 | not planned |

Unsettled:

- **Motor mode.** Written to bit 7 of bytes 4 and 17, but read from bit 3 of bytes 11 and 3 of
  `55 72`. The source itself asks to verify this on a device. Reading is
  [confirmed for all three modes](#the-owners-scooter), writing is not.
- **Bytes 16 and 17 swap places** between the command and the answer.
- **Gears.** Some units expect the frame repeated for gears 1 to 5 with about 200 ms between them.
- **Country lock.** The controller may silently refuse some settings, so only reading back tells.

## Write rules

1. Write only when the speed is 0 and the newest `55 71` and `55 72` are at most 2 s old.
2. No write before a backup of the gear being changed has been saved.
3. Neighbours in a shared byte come from the newest frame **of the gear being written**, never from
   another gear, memory, a file or a profile. Anything may have changed since another gear was read:
   the units did between two frames of the same backup.
4. After each write, wait for a fresh frame and compare every setting, not only the changed one. On any
   other difference stop, show it, and offer to put the old value back.
5. The first try of a new field is one step, then back.
6. A profile is a chain of such single writes. It stops at the first failure and says what was applied.
