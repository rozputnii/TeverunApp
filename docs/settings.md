# Settings of the scooter

What is known about every setting of the owner's Blade Mini Ultra (v2, 2026, 60 V, firmware 2.0.19), as of
2026-12-27, with the readings of 2026-12-29 and 2026-12-30 added. "Unknown" means nobody has proven it, not that
nobody looked. Bytes are those of `55 71`, see [protocol.md](protocol.md). Ids such as [O1] link to the source;
[sources.md](sources.md) says how far each can be trusted. The open points have a test in
[experiments.md](experiments.md).

## Evidence levels

| Level | Meaning |
|---|---|
| L1 | confirmed on the owner's scooter |
| L2 | an official Teverun source that names the Blade Mini Ultra. No manual covers v2, so even L2 may be out of date |
| L3 | two sources that do not copy each other |
| L4 | one source, or another model |
| L5 | a guess |

**L1 here is about reading. Not one setting is proven for writing**, because this project has never written anything
and nobody published a test on firmware 2.0.19. Only L1 for writing can justify a write (R-011).

The scooter is the 2026 version: BOSCH on the motor covers and tubeless tyres (the owner checked, L1).

**Risk is about a change made in the stock app**, within what it offers, at a standstill. It does not unlock anything
in this app, which stays read-only (R-010).

## Overview

"Now" is the reading of 2026-12-29, of all three gears and of the stock app, after the owner had changed the speed limit,
EABS and the start strength. The speed limit and the start strength are those of 2026-12-30 from 13:36 UTC on, in all gears: an
hour and a half earlier they were still 100 and 2. The owner was asked that day whether they changed them. Nothing in the report
or in the stock app is known to show the 25 km/h limit: its "off" is the owner's word of 2026-12-27.

| Setting | Byte | Now | Range | Risk |
|---|---|---|---|---|
| [Speed Limit](#speed-limit) | 11 | 80 | 0 to 100 %, step unknown | safe to change |
| [Units](#units) | 17, bit 1 | km | km or miles | safe to change |
| [EABS](#eabs) | 8 and 9, high half | 3 | probably 0 to 5 | only after a test |
| [Start strength](#start-strength) | 8 and 9, low half | 1 and 1 | 1 to 5 | only after a test |
| [Motor mode](#motor-mode) | in `55 72` | both | front, rear, both | only after a test |
| [Kick start](#kick-start) | 4, bit 6 | off: pulls away without a push | on, off | only after a test |
| [Cruise](#cruise) | 4, bits 0 to 2 | off | off, on | only after a test |
| [Sleep Time](#sleep-time) | 18, low 3 bits | 10 min | up to 60 min, 0 = never | only after a test |
| [P Recovery Time](#p-recovery-time) | 18, upper 5 bits | 40 | probably 0 to 300 s | only after a test |
| [Safe Mode](#safe-mode) | unknown | off | on, off | only after a test |
| [25 km/h limit](#the-25-kmh-limit) | unknown | off | on, off, by the remote | only after a test |
| [ABS, TCS, eco](#abs-tcs-and-eco) | 4 and 17 | 0 | not in the stock app | never write |
| [Anti-theft](#anti-theft) | 17, bit 2 | off | on, off | never write |
| [Gear limit](#gear-limit-byte-10) | 10 | 20, 20, 60 | unknown | never write |
| [Gear currents](#gear-currents) | 12, 13 | 15, 15, 25 | up to 25 | never write |
| [Speed magnets](#speed-magnets-pole-pairs) | 5 | 30 | 0 to 100 | never write |
| [Wheel](#wheel) | 6 | 10.0 in | 8 to 12 in | never write |
| [Protection temperature](#protection-temperature) | 7 | 110 °C | 80 to 130 or 150 | never write |
| [Voltage](#voltage) | 14, 15 | 48, 60 | fixed by the battery | never write |
| [Name, firmware](#name-and-firmware) | other commands | – | – | never write |

## Is the configuration healthy?

There is no published factory configuration of this scooter. The best reference is what it reported on 2026-12-27,
when it rode normally. **The stock app had been used before that, so these are known good values, not proven factory
values.** On 2026-12-29 and 2026-12-30 all three gears still had them. Asked after the first readings, the owner says
that Safe Mode is off and the [25 km/h limit](#the-25-kmh-limit) is taken off. Any difference in this table, in any gear,
means the [stop rule](experiments.md#stop-rule). The same values as they look in a report, in hex, are
[there too](experiments.md#compare).

| Byte | Gear 1 | Gear 2 | Gear 3 | What Teverun publishes |
|---|---|---|---|---|
| 5, speed magnets | 30 | 30 | 30 | default 30 for Blade Mini, Pro and Ultra ([O1]) |
| 6, wheel x10 | 100 | 100 | 100 | tyre 10 x 3.0. The printed default of 8.5 is **not** for this scooter |
| 7, temperature | 110 | 110 | 110 | default 130 ([O1]). **110 is in no document found** |
| 10, gear limit | 20 | 20 | 60 | nothing |
| 12, 13, currents | 15, 15 | 15, 15 | 25, 25 | 25 A is the maximum of the controller ([O8]), nothing per gear |
| 14, voltage code | 48 | 48 | 48 | nothing |
| 15, nominal voltage | 60 | 60 | 60 | battery 60 V 27 Ah. The printed default of 52 is **not** for this scooter |

Gears 1 and 2 are identical except for the gear number, and yet one runs at 15 and the other at about 35 km/h. So
**nothing in this frame explains the difference between them**, and any theory about bytes 10, 12 and 13 has to live
with that.

## Settings the stock app shows

### Speed Limit

| | |
|---|---|
| Does | One general limit for the scooter, in percent. Gear 1 stays at 15 km/h whatever it says |
| Range, step | 0 to 100 %: "Speed limit 0-100% (default 100%)" ([O1], L2). 100 is the highest value of the stock app: its "+" is grey there (L1). The step is unknown |
| Percent of what | **Unknown.** Speed: "Range 1%-100% of top speed" ([O4], Fighter 2026, L4). Power: "percentage power limitation" ([I3], Fighter Mini and others, L4), and [R1] agrees with that. A real 35 km/h on the flat and 30 uphill fits every kind of limit that does not actively hold a speed. No source describes a voltage limit |
| Gears 2 and 3 apart | Not with this byte. Every description has one general limit plus a separate one per gear: "total speed limit and gear speed limit can be set" ([O5], Fighter, L4). On this scooter all gears always reported the same number (L1). The separate one would be [byte 10](#gear-limit-byte-10), whose effect here is unproven |
| Evidence | reading L1: 80, 90 and 100 matched the stock app, and from 80 to 90 no other byte moved. Writing: not proven |
| If wrong | too low: no power to clear a junction or a hill. Too high: more speed and a longer stop than expected. If it limits power, a descent can exceed it. Above 100: unknown |
| Risk | **safe to change** in the stock app: the owner has done it and nothing else changed |
| Restart | survives it (L1, 2026-12-29) |
| Unknown | the step, the lowest value the scooter accepts |

### EABS

Braking with the motors.

| | |
|---|---|
| Range, step | probably 0 to 5, step 1. "E-ABS, 0 à 5" ([I1], Ultra, 2026, L4) and "EABS strength 0-5" ([O2], shared manual 2026, L4). [O1] names the Ultra and says "EABS (0-3) (default 3)", but this scooter reported 5, so that range is outdated here |
| Now | 3, set by the owner. On 2026-12-27 it was 5, probably the strongest |
| Per gear or shared | the frame carries it for every gear, in two bytes; the stock app has one value, and all gears always read the same. The owner's change from 5 to 3 in the stock app is in all three (L1) |
| Restart | survives it (L1, 2026-12-29) |
| Evidence | reading L1, at two values: 5 and 3 matched the stock app. Writing: not proven |
| If wrong | 0: a longer stop for a rider used to it. High: abrupt braking, and a front wheel may lose grip on a wet road. Values above 5: unknown |
| Risk | **only after a test**, one step, downwards first, battery between 40 and 80 % |
| Unknown | which wheel it brakes, whether it follows the motor mode, what the scooter does when the battery is full |

**Strong EABS on a full battery is a real risk in general and unknown for this scooter.** Motor braking charges the
battery. A full one cannot take it: the battery's protection may stop charging ([G1]), and motor braking then vanishes in
the middle of a stop, "you will lose all regenerative braking" ([G2], another product). Teverun itself wrote "The
electronic brakes do not operate when the battery is fully charged" ([O7]), but about the first Blade Mini of 2022, L4.
Good controllers reduce it gradually ([G4]); whether this one does is unknown.

The practical rule: stop with the hydraulic brakes and treat EABS as a helper, and do not begin a long descent right
after a full charge.

### Start strength

| | |
|---|---|
| Does | how hard the motors pull away |
| Range, step | 1 to 5, step 1: "Start intensity 1-5 (default 5)" ([O1], L2); [I1] says the same. 0 is described nowhere |
| Now | 1 for the front and 1 for the rear motor since 2026-12-30. The day before the owner had set 2 and 2, on 2026-12-27 it was 1 and 1 |
| Per gear or shared | as with EABS: two values per gear in the frame, one in the stock app. The owner's change from 1 to 2 in the stock app is in both values of all three gears (L1) |
| Restart | survives it (L1, 2026-12-29) |
| Evidence | reading L1, at two values: 1 and 2 matched the stock app. Writing: not proven |
| If wrong | high: a jerk, a spinning wheel, the front getting light, the highest motor current at the lowest speed |
| Risk | **only after a test**, one step, then at walking pace |
| Unknown | whether the app can set the front and the rear motor apart |

### Motor mode

| | |
|---|---|
| Does | front motor, rear motor or both. On the scooter it is a long press: of "+" ([I1], [O2]) or of "M" ([O1]), see [display.md](display.md#buttons) |
| Byte | read from `55 72`: bit 3 of byte 3 is the front motor, bit 3 of byte 11 the rear one (L1, all three modes) |
| Writing | described as bit 7 of byte 4 (rear) and bit 7 of byte 17 (front) of `AA 18` ([R1], L4). The matching bytes 4 and 16 of `55 71` read **0 on this scooter even with the motors on** (L1), so a write that copies its neighbours from there would send "both motors off". What the scooter does with that is unknown |
| If wrong | one motor: less pull uphill and more heat in it. Front only: the wheel that steers also slips. A change while rolling: unknown, and controller makers advise against it ([G5]) |
| Risk | **only after a test**, at a standstill |
| Unknown | whether it survives a restart |

### Kick start

| | |
|---|---|
| Does | whether a push with the foot is needed before the motor pulls |
| Now | bit 6 is 0 and the stock app shows it as off (L1) |
| Meaning of off | the scooter pulls away **from a standstill on the throttle alone**, no push needed (the owner says so, L1). That agrees with "0 zero start, 1 non-zero start" ([O1], L2) and contradicts [R1], which describes the bit the other way round. **Never take the direction of this bit from R1** |
| If wrong | a touch of the throttle launches a standing scooter |
| Risk | **only after a test.** The importer recommends keeping it on for dual-motor scooters ([I4]) |
| Unknown | whether 1 really asks for a push here: only 0 has been seen |

### Cruise

| | |
|---|---|
| Does | holds the speed: "will enter automatic cruise after maintaining a stable speed for 6 seconds" ([O1], L2) |
| Now | off (L1) |
| Works here | unknown. [R1] says that the controller of its Blade Mini ignores it, but that is other electronics (L4) |
| If wrong | the scooter keeps pulling after the thumb is off the throttle |
| Risk | **only after a test**, and better left off. "Ignored" is not harmless: the bit may be stored and start to work later |

### Sleep Time

| | |
|---|---|
| Does | minutes until the scooter switches itself off: "Sleep time 1-60 minutes, 0 no sleep" ([O1], L2) |
| Now | the low three bits are 3, the app shows 10 (L1) |
| Values | the reading 0 to 5 = off, 1, 5, 10, 30, 60 min comes from [R1] (L4). In the owner's app the slider for 10 stands at three of five steps (L1, measured on a screenshot), and in [I5] the one for 30 at four of five. Both fit. Only "3 is 10" is confirmed in the frame |
| If wrong | too short: it switches off, lights included, during a stop. Whether it can do so while rolling is unknown |
| Risk | **only after a test** |
| Unknown | whether byte 18 can be written at all. On the Fighter Mini Pro it cannot ([R2], L4) |

### P Recovery Time

| | |
|---|---|
| Does | probably the time until parking mode P comes back at a standstill: "Automatic P gear time 10-300 seconds, 0 off (default 30)" ([O1], L2). That this menu item and the app's "P Recovery Time" are the same thing is L5 |
| Now | the upper five bits are 4, the app shows 40 (L1). So probably tens of seconds. Five bits hold up to 310, and by the position of its slider the owner's app also ends at about 300 to 310 (measured on a screenshot at one position, L5) |
| If wrong | too long or off: the throttle stays live while the scooter stands. Too short: it does not pull away at a junction |
| Risk | **only after a test** |

### Units

| | |
|---|---|
| Now | km. Bit 1 follows the stock app, for all gears at once, and nothing else changes (L1) |
| If wrong | 35 on the display read as km/h is really 56 km/h |
| Risk | **safe to change**: the owner has done it both ways |

### Safe Mode

| | |
|---|---|
| Does | all the app says behind the "?" is "Upon activation, the vehicle will adjust certain parameters for enhanced safety." (L1). Teverun advertises "One-Tap Safe Mode" for the Ultra ([O8]) but explains it in no manual that could be read: of [21](sources.md#dead-ends) only an importer's one has a sentence about it, and the only official manual that names the Ultra ([O1]) does not mention the app at all |
| 25 km/h? | **Not proven for this scooter.** "Restricts the scooter's top speed strictly to 25 km/h" ([I4]) stands in the chapter about another generation. "safe mode for driving up to 25 km/h" ([I3]) comes from an importer, about a Fighter Mini, a Blade Mini and a GT. An older Fighter had a switch limiting "to 25% and non-zero start" ([O5]) |
| Now | off (L1) |
| Bytes | unknown. [R1] never mentions Safe Mode |
| If wrong | it may change several values, and switching it off may not bring them all back |
| Risk | **only after a test**, one of the last ones |
| How to find out | first the [video guide of the app](https://www.youtube.com/watch?v=p7TS-ypJG-Y) by Teverun, which no agent could open; then an answer from Teverun or the dealer; for certain only [X11](experiments.md#x11-safe-mode) |

### The 25 km/h limit

| | |
|---|---|
| Does | a separate limit switched by the remote key, not by the app |
| Now | off: the owner took it off with the remote (L1). Teverun says that all its scooters are delivered with a limit of 25 km/h ([O9], a banner for all models, L4) |
| How | on the version before Bosch: lock and unlock together for 5 seconds take it off, the lightning button puts it back ([I10], L4) |
| Bytes | unknown, see [X13](experiments.md#x13-the-limit-of-the-remote) |
| If wrong | switched on by accident, the scooter suddenly seems weak. Switched off for another rider, it is much faster than they expect |
| Risk | **only after a test**. Note its state in every speed test |
| Unknown | whether it is the same thing as Safe Mode |

### Anti-theft

| | |
|---|---|
| Now | off (L1) |
| Does | on another model it holds the motor until a phone connects ([R2], L4); in the newer app it "locks the wheels against movement" ([I4], L4) |
| Risk | **never write**: it can strand the rider, and it improves neither of the two things this app is for |

## Settings the stock app does not show

### ABS, TCS and eco

- **ABS**, bit 3 of byte 4: reads 0. Only the Blade Mini of 2022 documents it, and there switching it on made the
  electronic brake stronger ([O7]). The author of [R1] calls the same bit ABS in one project and an EABS switch in another.
- **TCS**, bit 4 of byte 17: reads 0. No official source gives it to the Ultra. By a rule in [R1] our firmware does not
  have it, because the second number of 2.**0**.19 is below 3 (L4). A screenshot of a German Ultra does show the
  switch ([W1]), so other versions differ.
- **Eco**, bit 0 of byte 17: reads 0, not in the owner's app.
- Bits 3, 5, 6 and 7 of byte 17 are described as reverse, German limit and monitoring ([R1], L4). They read 0.

Risk: **never write** while the stock app does not offer them on this scooter.

### Gear limit, byte 10

| | |
|---|---|
| Now | 20, 20, 60 for gears 1, 2 and 3 |
| What the field is | on related models it is the gear's own "Speed limit", next to EABS, start strength and current. A Fighter manual shows gear 1 with "Speed limit 20%", "F start level 1", "F current 15" ([O5]): the same numbers as our gear 1 |
| Units | **Contradictory.** Percent in [O5], "20km/h" in a screenshot of the app ([I6]), 60 km/h for gear 2 of a German Ultra ([W1]), percent of power in [R1], which treats it as a speed elsewhere |
| Here | no reading works: gears 1 and 2 share the value 20 but do 15 and 35 km/h. It may be stored and not used, or left over from a rewrite of gear 2 (L5): the factory table of a Fighter Mini Pro is 20, 40, 60, 80, 100 ([R2], L4), and ours has 20 where that one has 40 |
| If wrong | if it does act, a gear could become far faster than the rider expects |
| Risk | **never write** while its meaning is unknown |

### Gear currents

| | |
|---|---|
| Now | 15, 15 and 25 for gears 1, 2 and 3, front and rear alike |
| What the field is | the current limit of each motor in this gear, probably in amps. Gear 3 equals the maximum of the controller, "Sina wave 25a*2" ([O8]), and 2 x 25 A x 67.2 V is 3360 W, close to the advertised 3300 W. Related models label the field "F current" and "R current" ([O5], [I6]), L4 |
| Unknown | battery or motor amps; which of the two bytes is the front one, since they never differ |
| If wrong | low: no pull uphill. High: overheated windings, connectors and transistors, or the battery's protection cutting out ([G6]). A burnt part does not come back with the old number |
| Risk | **never write** |

### Speed magnets (pole pairs)

| | |
|---|---|
| Now | 30 |
| What the field is | "Speed magnet number 0-100 (default 30)" ([O1], L2). An older manual uses both names for it: "Speed measurement magnets (number of pole pairs)" ([O5]). Whether 30 counts magnets or pairs is **unknown** and does not matter for recognising a change |
| If wrong | wrong speed and distance. One German owner first reported a higher real speed by GPS after raising the number, and the next day wrote that it no longer worked and was probably a bug ([W2]). So whether it can move a limit is a guess, L5 |
| Risk | **never write.** The manual for the Ultra: "Réglage usine — ne pas modifier" ([I1]) |

### Wheel

| | |
|---|---|
| Now | 10.0 in, as sold (10 x 3.0) |
| If wrong | wrong speed and distance, and possibly a wrong limit |
| Risk | **never write**, a factory setting ([I1]) |

### Protection temperature

| | |
|---|---|
| Now | 110 °C. The part it protects, motor or controller, is unknown |
| Range | "80-130 or off (0), default 130" ([O1], L2); 80 to 150 in [O2] and [I2]. **No document gives 110**, and that is no reason to "correct" it: the lower value is the more careful one |
| If wrong | high or 0: "may cause components to be damaged without protection" ([O1]) |
| Risk | **never write**, a factory setting ([I1]) |

### Voltage

| | |
|---|---|
| Now | byte 15 is 60, byte 14 is 48 |
| What they are | byte 15 is described as the nominal voltage. It read 60 in every frame, at 100, 73, 66, 65, 22 and 0 % of charge (L1), so it is not the live voltage, unlike on a German Blade Mini ([R1], L4). Byte 14 goes with it: 48 is the code for 60 V in [R1] |
| A guess worth knowing | 48 may be the low-voltage cut-off in volts: 3.0 V for each of 16 cells, and a 60 V Fighter Mini controller has "48 ± 0.5V" on its label ([I8]). The empty scooter fits that: at 0 % its display shows 48 V and it hardly moves (L1, 2026-12-29). Against it: the spare controller of the Ultra says 41 V ([I7]). Still L5 |
| The live voltage | is on the display and in byte 5 of `55 52` (L1, 2026-12-29), see [protocol.md](protocol.md#the-owners-scooter). The app shows it under "Діагностика" |
| If wrong | the battery may be drained too far, or its protection may trip. Deeply drained cells do not recover |
| Risk | **never write**, a factory setting ([I1]) |

### Name and firmware

- **Name.** It is the scooter's number, and on German units its first letters switch the speed limit ([R1]). Never write.
- **Firmware.** Teverun: "Incorrect software upgrades will make your scooter unable to use" ([O10]). None of the files
  it lists is for a Blade Mini or for 2.0.x. The importer says that updates are "not supported" for the Blade Mini ([I9]);
  that is not a promise that the scooter ignores them. Never start one, and stay out of "System Upgrades" and "OTA" in
  the stock app.

The commands behind these are listed in [protocol.md](protocol.md#commands-to-stay-away-from).

## If something goes wrong

Nobody has published a tested recovery for this scooter. In this order:

1. **Do not ride.** Copy the report and save a backup of all three gears before touching anything else.
2. Is anything different besides the one setting you changed on purpose? Then the
   [stop rule](experiments.md#stop-rule) applies: change nothing more, not even with a reset.
3. Only that one setting differs, and you want it back: change it **the same way as before**, in the stock app. Then read
   all three gears again.
4. If it does not stick, switch the scooter off and on and read again. Owners of the German version had a value that
   would not go back until a factory reset ([W1], L4).
5. **A reset in the stock app is not a safe undo.** It loads the values of the model picked from a list, and a wrong pick
   may write a wrong voltage or temperature (L5; an importer names a wrong model as the cause of a low-voltage error, [I2],
   in a chapter about another display). The LCD menu of the scooter has no reset in [O1], [O2] or [I1].
6. A changed value in the [table above](#is-the-configuration-healthy), an error code or no start: contact the dealer.
   [I1] says that changing a factory setting voids the warranty.

What the error codes mean, and the menu on the scooter's own display: [display.md](display.md).

[O1]: https://teverun.com/wp-content/uploads/2025/01/blade-mini-manual-2025.pdf
[O2]: https://teverun.com/wp-content/uploads/2026/03/gt-manual-2026.pdf
[O4]: https://drive.google.com/file/d/1UGNpTQ06ScQI43HKzWDD3TO86YMzrQ1I/view
[O5]: https://www.voltride.cz/cs/attachment?id_attachment=286
[O7]: https://teverun.com/wp-content/uploads/2022/09/BLADE-MINI-manual.pdf
[O8]: https://teverunshop.com/products/blade-mini-ultra
[O9]: https://teverun.com/product/blade-mini-ultra/
[O10]: https://teverun.com/after-sale-guide/
[I1]: https://cdn.shopify.com/s/files/1/0968/8318/files/Teverun-Blade-Mini-Ultra-Manuel-FR.pdf
[I2]: https://www.volt-corp.com/document/share/154/19619142-59a5-48e5-a694-cfc63b6da82f
[I3]: https://teverun-official.de/manual/manual-teverun-fighter-mini-blade-mini-gt-en.pdf
[I4]: https://teverun-europe.com/2026/06/12/teverun-app-guide-one-smart-companion-for-all-scooter-generations/
[I5]: https://teverun-europe.com/wp-content/uploads/2026/06/Screenshot_2026-06-11-16-04-10-392_uni.UNI2202FAB-uai-1080x1920.jpg
[I6]: https://teverun-europe.com/wp-content/uploads/2026/06/Screenshot_2026-06-11-16-08-06-941_uni.UNI2202FAB-uai-1080x1920.jpg
[I7]: https://teverun-europe.com/product/controller-a-52-60v-b-lcd-bosch-blade-mini-ultra/
[I8]: https://teverun-europe.com/product/qp-2-0-controller-52-60v-28a-fighter-mini/
[I9]: https://teverun-europe.com/blade-mini/
[I10]: https://teverun-europe.com/product/blade-mini-ultra-black/
[R1]: https://github.com/Laufbursche42/tr-lb-edition/tree/7be345f8177a90222598c218426ab854bcd57e0c
[R2]: https://github.com/Laufbursche42/tr-fw/blob/main/README.md
[W1]: https://www.escooter-stammtisch.de/forum/index.php?thread/3274-mein-teverun-blade-mini-ultra-ekfv-ist-offen/
[W2]: https://www.escooter-stammtisch.de/forum/index.php?thread/3546-teverun-blade-mini-ekfv-escooter-schneller-machen-tuning-optionen/
[G1]: https://www.ti.com/lit/pdf/sluuby2
[G2]: https://docs.freeflysystems.com/products/products/motor-drives/arc200/getting-started/warnings
[G4]: https://github.com/vedderb/bldc/blob/87253a999e5a1b48315ca1260bdeacd83d8dc847/motor/mc_interface.c#L2509-L2518
[G5]: https://cdn.shopify.com/s/files/1/0714/5101/7533/files/KLS-N_Controller_Manual.pdf
[G6]: https://ebikes.ca/amfile/file/download/file/252/
