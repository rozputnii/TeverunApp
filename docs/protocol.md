# Scooter protocol

What this app relies on. Source: the description published by
[Laufbursche42/tr-lb-edition](https://github.com/Laufbursche42/tr-lb-edition), read on 2026-12-27.
Its author validated it on a Fighter Mini Pro. **Nothing here is confirmed on the owner's scooter
yet**; when it is, mark the line `confirmed on the scooter (date)`.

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

## Settings frame `AA 18` (not implemented)

A payload byte left at `FF` means "no change". That works per byte, not per field, and several settings
share a byte. Numbers in brackets are bits.

| Byte | Contents | Read from byte of `55 71` | Write |
|---|---|---|---|
| 2 | write mode: 0 normal, 2 immediate | | T-002 |
| 3 | gear being written | 3 | T-002 |
| 4 | cruise (0 to 2), ABS (3), start mode (6), rear motor (7) | 4 | T-004 |
| 5, 6, 7 | pole pairs, wheel, protection temperature | 5, 6, 7 | **never** |
| 8 | EABS (high half), front start (low half) | 8, only the low half is documented | T-003 |
| 9 | EABS (high half), rear start (low half) | 9 | T-003 |
| 10 | speed limit of the gear | 10 | T-002 |
| 11 | overall speed limit | 11 | not planned |
| 12, 13 | front and rear current | 12, 13 | **never** |
| 14, 15 | voltage code, nominal voltage | 15 | **never** |
| 16 | eco (0), miles (1), anti-theft (2), TCS (4) | 17 | T-004 |
| 17 | dual motor (7), other bits undocumented | 16 | T-004 |
| 18 | timers; the scooter is said to ignore them here | 18 | not planned |

Unsettled:

- **Motor mode.** Written to bit 7 of bytes 4 and 17, but read from bit 3 of bytes 11 and 3 of
  `55 72`. The source itself asks to verify this on a device.
- **Bytes 16 and 17 swap places** between the command and the answer.
- **Gears.** Some units expect the frame repeated for gears 1 to 5 with about 200 ms between them.
- **Country lock.** The controller may silently refuse some settings, so only reading back tells.

## Write rules

1. Write only when the speed is 0 and the newest `55 71` and `55 72` are at most 2 s old.
2. No write before a backup of the gear being changed has been saved.
3. Neighbours in a shared byte come from the newest frame, never from memory, a file or a profile.
4. After each write, wait for a fresh frame and compare every setting, not only the changed one. On any
   other difference stop, show it, and offer to put the old value back.
5. The first try of a new field is one step, then back.
6. A profile is a chain of such single writes. It stops at the first failure and says what was applied.
