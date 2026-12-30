# Battery: real charge, range and storage

What the readings say about the battery, and what [T-014 and T-015](backlog.md) can be built on. Levels are those of
[settings.md](settings.md#evidence-levels), ids such as [O1] those of [sources.md](sources.md).

**In short:** the percentage on the display follows the voltage and is too high nearly everywhere. When it said 95 % on
2026-12-30, about 80 % were left. A full charge is worth about 50 km the way the owner rides.

## Readings

From the scooter's own bytes (L1). The readings before 2026-12-30, 13:36 are in
[X2](experiments.md#x2-voltage-on-the-display) and in [protocol.md](protocol.md#the-owners-scooter). This is one trip of
2026-12-30, from the reports the owner copied on the way:

| UTC | Voltage | Shown | Odometer | Trip | Max. km/h | °C front, rear | Bit 7 | When |
|---|---|---|---|---|---|---|---|---|
| 13:36 | 68.0 V | 100 % | 133 | 0.0 | 3.8 | 20, 20 | 1 | before the ride |
| 14:02 | 67.0 V | 100 % | 135 | 0.3 | 42.8 | 19, 19 | 1 | on the way |
| 14:09 | 67.0 V | 100 % | 135 | 0.0 | 0 | 18, 19 | 1 | after a few minutes locked with the remote |
| 14:16 | 66.7 V | 100 % | 137 | 1.4 | 47.0 | 22, 22 | 0 | after riding, before locking |
| 14:36 | 66.8 V | 100 % | 137 | 1.4 | 47.0 | 21, 22 | 1 | after that pause |
| 14:46 | 66.5 V | 100 % | 137 | 0.5 | 36.7 | 19, 20 | 1 | on the way, not locked |
| 15:03 | 66.4 V | 100 % | 140 | 0.0 | 0 | 23, 23 | 1 | after a fast stretch, mostly in gear 3 |
| 15:47 | 66.7 V | 100 % | 140 | 0.0 | 0 | 16, 17 | 0 | just unlocked, 44 minutes later |
| 16:04 | 65.3 V | 95 % | 144 | 4.2 | 57.4 | 22, 22 | 0 | arrived |
| 16:05 | not in a backup | 95 % | 144 | 4.2 | 57.4 | 22, 22 | 1 | the backup, 55 seconds later |

Both motors, limit 80 %, EABS 3 and start strength 1 in all gears. "Bit 7" is that of byte 11 of `55 72`, probably
[parking mode](protocol.md#open-points). Byte 16 of `55 73` was 124 at 15:03 and 15:47 and 0 otherwise. Bytes 14 to 18 of
`55 43` were `02 00 FF 31 FF` at 15:03 and `00 00 00 31 00` otherwise. Everything else in the frames is as in the fixture
`CHARGED_100`, so a fixture can be rebuilt from this table.

The whole trip was 10.2 to 12.0 km: the odometer has whole kilometres, and the trip was lost several times on the way.

## What the percentage on the display is

- **It follows the voltage** (L1). 60.2 V were 65 % after a ride and 66 % after a charge.
- **It stays at 100 from 68.1 down to 66.4 V**: the first 6 to 8 km of that trip.
- Most points lie on one line, 5.8 points per volt from 48.9 V up. 22 % at 55.6 V does not, the line says 39. Either it bends
  there, or the number creeps after a restart. Unknown.
- The battery sign next to it has four bars at 100 % and three at 95 % (photos of the display).
- **A point is not a distance.** From 100 to 95 the scooter went 10 to 12 km, from 73 to 0 it went 26 km (108 to 134 on the
  odometer, 2026-12-27 to 2026-12-29).

## What is really left

Our own calculation (L5) until a [timed charge](#still-missing) confirms it. Three ways lead to the same place:

1. **The clock.** From empty to "66 %" the charger took about 6 hours. At 2 A ([I12]) that is 12 Ah of 27, so 44 %, plus the few
   percent that an empty battery still holds. The first 73 minutes were 9 %, and the display said 22.
2. **The curve.** The voltage of a resting cell of this kind is published ([G11], checked at one point with [G12]). It fits when
   the scooter's voltmeter reads about 1 V too high, 0.7 to 1.4. That is also what a full charge shows: 68.1 V instead of the
   67.2 V of the charger.
3. **The distance.** With that curve the rides of 27 to 29 December took 2.0 % per km and the trip of 30 December about 1.75.
   Without the 1 V it would be 2.2 and 0.9, too far apart for one rider. This holds only if the scooter was not charged between
   the 27th and the 29th: **asked on 2026-12-30, not answered yet**.

| Volts on the scooter, standing | On the display | Really left |
|---|---|---|
| 48.7 | 0 | 2 |
| 52.0 | about 11 | 6 |
| 54.0 | about 17 | 9 |
| 55.6 | 22 | 13 |
| 57.0 | about 35 | 21 |
| 58.0 | about 45 | 28 |
| 59.0 | about 54 | 36 |
| 60.0 | about 64 | 45 |
| 61.0 | about 70 | 52 |
| 62.0 | about 76 | 58 |
| 63.0 | about 82 | 65 |
| 64.0 | about 88 | 71 |
| 65.0 | about 93 | 78 |
| 66.0 | about 98 | 86 |
| 66.4 | 100 | 90 |
| 67.0 | 100 | 95 |
| 67.7 and up | 100 | 100 |

Give or take 5 points, more above 66 V, where the voltage hardly moves. "About" is read off between two points that were seen.
Weak spots: nobody has read the label of the owner's charger, and no curve of the scooter's own cells was found (DMEGC, [I9]),
so that of an LG M50 stands in.

The 1 V is a hint that the scooter measures too much and the charger is sound. It is no proof: the
[limit of 68.8 V](experiments.md#x2-voltage-on-the-display) stays.

## Range

The rides of 27 to 29 December and this trip both took about 30 Wh per km, so a full charge is worth about 50 km. [I1]
(p. 13) says 50 to 60 km in normal use. After the trip of 30 December about 41 km were left to empty, 37 to a reserve of 10 %.

## What the app can rely on

- **Voltage, standing.** Right after riding it is 0.1 to 0.3 V lower than after 20 to 45 minutes: 2 or 3 points, about a
  kilometre. So there is no need to wait. While riding it drops much further, and nobody has measured how far.
- **Odometer.** Whole kilometres. It keeps its tenths when the scooter is locked and unlocked, but has gone back by one once.
- **Not the trip.** It starts again after most locks, so it is a distance only as long as the odometer agrees.
- **No current** comes, so energy cannot be counted.
- **A backup has no voltage**: it leaves out `55 52`.

## How the app could work it out

A draft for T-014, `NOT_RUN on the scooter`. It needs no permanent connection: a minute at a standstill is enough (R-003).

1. **Real charge**: straight lines between the rows of the table above.
2. **A log on the phone**: time, volts, percentage, odometer and trip, one entry per connection and whenever one of them
   changes. No name, no place. The copied report can carry the last entries, so that one paste replaces nine.
3. **Range**: (real charge − reserve) / rate. The rate starts at 1.9 % per km. When 15 points and at least 5 km have gone since
   the last charge or the last update: new rate = 0.6 × old + 0.4 × measured, kept between 1.2 and 3.5.
4. **A charge** is a rise by more than 6 points. **The time to charge** follows from the same table: about 7.4 points an hour at
   2 A, and somewhat longer near the end.

Tried on made-up batteries, whose voltage was up to half a volt off the table and whose rides differed by about 18 %: in 9 of
10 cases the charge was within 4 points and the range within 4 km. Weighing voltage and odometer against each other was no
better, so leave it out. **This shows that the method works if the table is right, not that the table is right.** A table 1 V off
makes it 9 points and 7 km.

## Storage

A draft for T-015. Every state has its own shape as well, because in this app colour is never the only sign.

| Sign | Volts on the scooter | Really left | What it tells |
|---|---|---|---|
| full, red, "!" | 66.4 and up | 90 and up | not longer than a day or two |
| high, amber, arrow down | 62.5 to 66.4 | 61 to 90 | fine for days, ride some km before weeks |
| **right, green, tick** | **59.0 to 62.5** | **36 to 61** | days and weeks |
| low, amber, arrow up | 55.6 to 59.0 | 13 to 36 | fine for days, charge before weeks |
| empty, red, "!" | below 55.6 | below 13 | charge now |

- Teverun: for more than 3 months 70 to 80 %, not full, at 10 to 20 °C ([O1], p. 14). [I1] (p. 22) adds a charge at least every two
  months. On this display 70 to 80 % are 60.9 to 62.6 V, really about 51 to 62 %: the upper end of the green zone.
- Cells with graphite and NMC or NCA age much faster above about 60 % of charge than below. Between 65 and 95 % it hardly
  matters how high, and NMC cells suffer most at 100 % ([G10]).
- Ideally 40 %. After a year at 25 °C 96 % of the capacity is left then, and 80 % after a year at full charge ([G9], older cells).
- **For a few days it hardly matters.** At that pace a week costs about 0.4 % of the capacity when full and 0.1 % at 40 % (L5,
  the year divided by 52). It adds up for someone who always keeps the battery full.
- Empty is the worse end: a cell must not stay below 2 V ([G9]), and how much the scooter draws while it stands is unknown.
- If the table is 1 V off, the green zone is still a harmless place.

## Still missing

1. **A timed charge**, best from a low battery: when it was plugged in, a report every one or two hours, when the light turned
   green, and what the label of the charger says ([X2](experiments.md#x2-voltage-on-the-display)). It replaces the borrowed curve
   by the scooter's own.
2. **Rides from 95 % down** without a charge in between, with a report before each lock
   ([X14](experiments.md#x14-from-95--down)). Between 95 and 73 % there is no reading at all.
3. **Two readings days apart** with the same odometer: how fast the battery empties by itself.

[O1]: https://teverun.com/wp-content/uploads/2025/01/blade-mini-manual-2025.pdf
[I1]: https://cdn.shopify.com/s/files/1/0968/8318/files/Teverun-Blade-Mini-Ultra-Manuel-FR.pdf
[I9]: https://teverun-europe.com/blade-mini/
[I12]: https://teverun-europe.com/product/charger-60v-67-2v-2a-lp16/
[G9]: https://batteryuniversity.com/article/bu-702-how-to-store-batteries
[G10]: https://iopscience.iop.org/article/10.1149/2.0411609jes
[G11]: https://iopscience.iop.org/article/10.1149/1945-7111/ab9050
[G12]: https://www.nkon.nl/de/amfile/file/download/file/168/product/5396
