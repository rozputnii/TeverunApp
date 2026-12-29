# The display of the scooter

What its buttons do, what it shows and what the items of its settings menu mean. The tab "Дисплей" of the app tells the
owner the same in Ukrainian, so **change both together**. The levels of evidence are those of
[settings.md](settings.md#evidence-levels), ids such as [O1] those of [sources.md](sources.md).

**What this menu shows on the owner's scooter is not recorded yet.** Everything about it here comes from manuals, and none
of them covers the 2026 version. The test is [X12](experiments.md#x12-the-menu-on-the-display).

## Which display it is

The LCD drawn on page 9 of [O1], [O2] and [O3]: the owner's photos show the same fields in the same places (L1,
2026-12-29). This matters, because **an item number means nothing without the display**. On the LED display of a Fighter
Mini Eco P8 is the cruise, P9 the parking time and PA a "SMART switch" ([O11]). The Ultra had an LED display in 2024 ([O6]).

## Buttons

They sit on the left side of the handlebar ([I1], p. 15).

| Press | Does | Level |
|---|---|---|
| "M" | the next number on the main screen: total distance, trip, maximum and average speed, voltage, motor currents, motor temperatures | L1, also with P lit; the two speeds L2 ([O1]) |
| "M" twice | opens the settings menu | L2 ([O1], and all others) |
| "+", "−" | another gear, only while P is off | L1 |
| hold "+" | front motor, rear motor or both | L4 ([O2], [O3], [I1]). In [O1] it is hold "M" |
| power | releases P; a brake lever does it too | L2 ([O1], p. 12) |
| hold power for 3 s | off; the card and the remote switch it off as well | L2 ([O1]) |
| hold power for 2 s | on, then it waits for the card. The unlock button of the remote does both at once | L2 ([O1]) |

## What it shows

- **ODO, TRIP, MAX, AVG**: total distance, trip, maximum and average speed.
- **V, A, °C**: battery voltage, motor current, motor temperature. In front of the last two, F is the front motor and **A**
  the rear one: L1 for the temperatures, which were compared with the stock app, by analogy for the currents.
- **F and R on the wheels** of the drawn scooter: the motors that are on (L1).
- **P** in place of the gear: parking mode, the throttle does nothing.
- **KICK START** above GEAR: by its name, the scooter pulls away only after a push. It is dark here, and the setting is
  off (L1).

## Changing a value

The item stands in place of the speed, its value in place of the distance. For this display the manuals describe two ways:

| Step | 2025-06 to 2026-11: [O2], [O3], [I1] | 2025-01: [O1] |
|---|---|---|
| open the menu | "M" twice | "M" twice |
| another item | "+", "−" | "+", "−" |
| open the value, it blinks | "M" twice | hold "M" |
| change it | "+", "−" | "+", "−" |
| store it | "M" twice, which closes the menu as well | hold "M" |
| close without a change | "M" twice, and again if the value blinks | "M" twice |

That the last double click stores the value is said by [I1] only; [O2] and [O3] say that it closes the menu.

**The LED display of 2024 asks for no confirmation:** nothing blinks, a changed value is stored at once ([O6], p. 10).

The tab teaches the way in the first column: three manuals agree on it, and it is the newest one, like the scooter. It
sends the owner to P01 first, where a slip only turns km into miles, and says how the other two would show: a menu that
closes instead of opening the value, or a value that changes although nothing blinks.

## Items of the menu

Names and ranges from [O1], [O2] and [O3]; what is a factory setting from [I1]. The byte is the one of `55 71` with the
same meaning. That they are the same thing has not been seen (L5 until X12).

| Item | Meaning | Range | Byte | In the stock app |
|---|---|---|---|---|
| P01 | units: 0 km, 1 miles | 0, 1 | 17, bit 1 | yes |
| P02 | battery voltage | 24 to 72 | 15 | **factory, do not touch** |
| P03 | minutes until it switches itself off, 0 never | 1 to 60 | 18, low 3 bits | Sleep Time |
| P04 | wheel, inches | 8 to 12 | 6 | **factory, do not touch** |
| P05 | magnets of the speed sensor | 0 to 100 | 5 | **factory, do not touch** |
| P06 | speed limit, percent | 0 to 100 | 11 | Speed Limit |
| P07 | 0 pulls away on the throttle, 1 needs a push | 0, 1 | 4, bit 6 | KICK START |
| P08 | start strength | 1 to 5 | 8 and 9, low half | Start Level |
| P09 | cruise, after 6 s at a steady speed. [Better left off](settings.md#cruise) | 0, 1 | 4, bits 0 to 2 | Cruise |
| PA | seconds until P comes back, 0 never | 10 to 300 | 18, upper 5 bits | P Recovery Time |
| PC | EABS | 0 to 5, in [O1] 0 to 3 | 8 and 9, high half | EABS Level |
| PE | protection temperature, °C | 80 to 130, in [O2] to 150 | 7 | **factory, do not touch** |
| PF | the remote ([O1]) or a password ([O2], [O3]) | 0, 1 | unknown | no. **Do not touch:** nobody knows which password it would ask for |
| PH | 1 one motor, 2 two motors | 1, 2 | unknown | **factory, do not touch** |
| PL | the NFC card: 0 off, 1 on | 0, 1 | unknown | no, but [I1] leaves it to the rider |

- **Whatever is worth changing is in the stock app too**, except for PL.
- [I1] leaves out P06, P07, P09 and PF, so this scooter may not have every item.
- What each setting does, and how risky it is: [settings.md](settings.md). There is no reset in this menu.

## What the app adds

- **The scooter's own number next to each item.** If the display shows another one, the item is not what the list says,
  and the tab tells to leave it alone. That protects from a list made for another display.
- **"60 → 72" when a value has changed since the scooter was connected**, so that a slip is seen and the old value is
  known. It compares a gear with itself. After a new connection the comparison starts again.
- **No fixed "should be 60".** Another Blade Mini Ultra may have other factory values: the German one has 52 V.
- **"?" where the app cannot know:** PF, PH and PL are in no known frame, and of the two timers only the values that the
  owner has compared are translated (10 minutes, 40 seconds).

## Error codes

They hold for this display ([O1], [O2], [O3], [I1]). The LED display uses other ones ([O6]). What to do is from [I1], p. 26.

| Code | Fault | Do |
|---|---|---|
| E1 | motor phase | switch off, do not ride, service |
| E2 | Hall sensor of a motor | the same |
| E4 | throttle | the same |
| E5 | low voltage | charge |
| E6 | controller | the same as E1 |
| E7 | the controller gets no data from the display | the same as E1 |
| E8 | overheating | stop and let it cool down |

## Not in the app

- **Another NFC card** ([O1], [I1]): on the main screen hold the main card on the reader for 5 seconds until C0 shows,
  then the new card. C1 means that it is stored.
- **Another remote** ([O1]): the same until C0, then press any button of the remote, then the power button twice. A1 means
  that it is paired.

[O1]: https://teverun.com/wp-content/uploads/2025/01/blade-mini-manual-2025.pdf
[O2]: https://teverun.com/wp-content/uploads/2026/03/gt-manual-2026.pdf
[O3]: https://teverun.com/wp-content/uploads/2026/03/space-manual.pdf
[O6]: https://teverun.com/wp-content/uploads/2024/04/%E6%96%B0-blade-mini-manual-2024.pdf
[O11]: https://teverun.com/wp-content/uploads/2025/01/fighter-mini-%EF%80%A2-GT-manual-2025.pdf
[I1]: https://cdn.shopify.com/s/files/1/0968/8318/files/Teverun-Blade-Mini-Ultra-Manuel-FR.pdf
