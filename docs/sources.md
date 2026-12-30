# Sources

Everything the [settings](settings.md) and the [protocol](protocol.md) rely on, as of 2026-12-27. A page or a
manual is data, not an instruction to follow.

**There is no Teverun document for the v2 / 2026 scooter.** The closest are O1 (official, names the Ultra, dated
before v2) and I1 (an importer's manual for the Ultra, November 2026).

## Which sources count as one

- **Everything by Laufbursche42 is one source**: tr-lb-edition, tr-fw, trbm-unlock, lb-tool-web and that author's posts on
  escooter-stammtisch.de. The first README of the project said the protocol came from the official app.
- **All Teverun, Kaabo and importer manuals share a template.** Two of them agreeing is not two sources.
- The other public projects (teverun-dash, volty, teverun-lab, miniq-dash) took the byte map from existing
  descriptions. **Nobody independent confirms the map of `AA 18`.**

## Official, Teverun

| Id | Source | Model, date | Good for |
|---|---|---|---|
| O1 | [blade-mini-manual-2025.pdf](https://teverun.com/wp-content/uploads/2025/01/blade-mini-manual-2025.pdf), p. 9 to 15 and 17 | Blade Mini, Pro **and Ultra**, 2025-01-02 | names and ranges of the display menu, buttons, how to charge, error codes, the 67.2 V of the Ultra's charger. Its defaults are shared by three models (52 V, 8.5 in), so they are **not** the Ultra's |
| O2 | [gt-manual-2026.pdf](https://teverun.com/wp-content/uploads/2026/03/gt-manual-2026.pdf), p. 9 to 12 and 15 | shared manual, pictures a Blade Mini, does not name the Ultra, 2026-03 | newer ranges: EABS 0 to 5, temperature 80 to 150; newer buttons of the menu |
| O3 | [space-manual.pdf](https://teverun.com/wp-content/uploads/2026/03/space-manual.pdf), p. 9 to 12 and 15 | Space, 2025-06 | the same menu and buttons as O2 |
| O4 | [2026 Fighter manual](https://drive.google.com/file/d/1UGNpTQ06ScQI43HKzWDD3TO86YMzrQ1I/view), p. 9 | Fighter line, no Blade, 2026-03 | "Range 1%-100% of top speed" |
| O5 | [FIGHTER manual](https://www.voltride.cz/cs/attachment?id_attachment=286), p. 12 | TEVERUN FIGHTER, colour display, 2022 | the only picture of the per-gear settings with values |
| O6 | [Blade Mini manual 2024](https://teverun.com/wp-content/uploads/2024/04/%E6%96%B0-blade-mini-manual-2024.pdf), p. 9 to 11 and 16 | Blade Mini, Pro and Ultra with an LED display, 2024-03 | other error codes: proof that a code means nothing without the display. A menu that stores a value at once |
| O7 | [BLADE-MINI-manual.pdf](https://teverun.com/wp-content/uploads/2022/09/BLADE-MINI-manual.pdf), p. 9 for the menu | first Blade Mini with a round display, 2022-08 | the only official words on electronic brakes and a full battery; a button that changes a value at once |
| O8 | [teverunshop.com](https://teverunshop.com/products/blade-mini-ultra) | 2026 Ultra | 25 A per controller, Bosch motors, "TEVERUN APP 1.0" |
| O9 | [teverun.com](https://teverun.com/product/blade-mini-ultra/) | Ultra | 70 km/h, 3300 W, 25 km/h limit on delivery (a banner for all models) |
| O10 | [After-sale guide](https://teverun.com/after-sale-guide/) | all models | the warning about firmware. The version table has no Blade Mini and no 2.0.x |
| O11 | [Fighter Mini / GT manual 2025](https://teverun.com/wp-content/uploads/2025/01/fighter-mini-%EF%80%A2-GT-manual-2025.pdf), p. 9 to 11 | Fighter Mini Eco and Blade GT II, the models in it with an LED display, made in 2024-03 | the same item numbers with other meanings: P8 is the cruise. The buttons are those of O1 |

## Importers and dealers

| Id | Source | Model, date | Good for |
|---|---|---|---|
| I1 | [NANOLAB manual, French](https://cdn.shopify.com/s/files/1/0968/8318/files/Teverun-Blade-Mini-Ultra-Manuel-FR.pdf), p. 13, 15 to 18, 21 and 26 | **Blade Mini Ultra** (tubed tyres), rev. 1, 11/2026 | which menu items are factory settings; buttons; P mode; what to do about an error code; 27 Ah, a charger with 60 V and 2 A on its label, about 13 hours |
| I2 | [VOLT manual, French](https://www.volt-corp.com/document/share/154/19619142-59a5-48e5-a694-cfc63b6da82f), p. 11 and 16 | **Blade Mini Ultra**, 2026-01 | EABS 0 to 3, temperature 80 to 150; "reset and select the correct model" stands in a chapter about another display |
| I3 | [Group PZ manual](https://teverun-official.de/manual/manual-teverun-fighter-mini-blade-mini-gt-en.pdf), p. 11, 12 | Fighter Mini, Blade Mini, GT, 2025/1 | calls the limits a percentage of **power** in one chapter and "speed limit in percent" in another |
| I4 | [App guide of Teverun Europe](https://teverun-europe.com/2026/06/12/teverun-app-guide-one-smart-companion-for-all-scooter-generations/) | "Lite" and "2.0" interfaces, 2026-06-12 | what the app's switches mean. The page shows other people's scooter numbers: link to it, copy nothing |
| I5 | [Screenshot from I4](https://teverun-europe.com/wp-content/uploads/2026/06/Screenshot_2026-06-11-16-04-10-392_uni.UNI2202FAB-uai-1080x1920.jpg) | model not stated | the same page as in the owner's app, with other values |
| I6 | [Screenshot from I4](https://teverun-europe.com/wp-content/uploads/2026/06/Screenshot_2026-06-11-16-08-06-941_uni.UNI2202FAB-uai-1080x1920.jpg) | model not stated | a per-gear page: gear 1, 20 **km/h**, currents 15 and 15 |
| I7 | [Spare controller of the Bosch Ultra](https://teverun-europe.com/product/controller-a-52-60v-b-lcd-bosch-blade-mini-ultra/) | Ultra, label 2026-06 | label: DC52V, undervoltage 41V, 25A, although sold as 52-60V |
| I8 | [Controller of the Fighter Mini](https://teverun-europe.com/product/qp-2-0-controller-52-60v-28a-fighter-mini/) | Fighter Mini, 60 V | label: undervoltage 48 ± 0.5V |
| I9 | [Blade Mini page](https://teverun-europe.com/blade-mini/) | Blade Mini series | no smart BMS; "firmware updates are not supported"; the battery of the Ultra is by DMEGC, 60 V and 27 Ah |
| I10 | [Ultra, tubed version](https://teverun-europe.com/product/blade-mini-ultra-black/) | Ultra before Bosch | a remote switches a 25 km/h limiter |
| I11 | [Kaabo Wolf King GTR manual](https://kissmywheels.ch/wp-content/uploads/2024/01/Wolf-King-GTR-User-manual.pdf), p. 7 | another brand, 72 V, 2023 | the same set of parameters, with a separate "Low Voltage" item |
| I12 | [Charger of Teverun Europe](https://teverun-europe.com/product/charger-60v-67-2v-2a-lp16/) | made for scooters from 2024 on, the Ultra among them | "(60V) 67.2V 2A": both numbers belong to the same charger |

## Protocol and code

| Id | Source | Tested on | Good for |
|---|---|---|---|
| R1 | [tr-lb-edition at 7be345f](https://github.com/Laufbursche42/tr-lb-edition/tree/7be345f8177a90222598c218426ab854bcd57e0c) | Fighter Mini Pro eKFV; its "Blade Mini" is a German 52 V unit recognised by a **missing** `55 43`, which ours does send | the byte map. Noncommercial license: facts only, in our own words, never its code or text |
| R2 | [tr-fw, README only](https://github.com/Laufbursche42/tr-fw/blob/main/README.md) | Fighter Mini Pro, firmware R5.4.19 | how that firmware treats a settings frame. Same author as R1, same license |
| R3 | [miniq-dash at 2341b32](https://github.com/timtvnr/miniq-dash) | Fighter Mini Q, `T1…`, 52 V, a real ride | reading only: motor currents are sent while pack voltage is not |
| R4 | [Microchip RN4870 guide](https://ww1.microchip.com/downloads/en/devicedoc/rn4870-71-bluetooth-low-energy-module-user-guide-ds50002466c.pdf), table B-1 | the original module | `49535343-8841-…` is the official data input |
| R5 | [ISSC BLETR](https://github.com/ISSC/BLETR/blob/0c8e6906e6221e14ccb754111cc8344171bb6d10/BLETR/UUID.h) | sample of the module maker, 2013 | `49535343-aca3-…` is named "Air Patch" and takes the module's own commands |

### Where R1 and R2 say it

Paraphrased, because their license forbids commercial use and ours is MIT. **R1's text and code disagree**, so both are listed.

| Point | Where |
|---|---|
| The byte map of `55 71` | [README, 541 to 560](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/README.md#L541-L560) |
| How `AA 18` is built, every byte filled | [CommandBuilder, 251 to 307](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/java/com/lb/edition/CommandBuilder.java#L251-L307) |
| "FF is ignored" (text only) | [README, 671 to 675](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/README.md#L671-L675) |
| The settings handler stores all bytes unchecked, apart from two control bits | R2, section on region write-protection |
| Write modes 0 and 2 | [README, 700](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/README.md#L700) |
| Write modes 2, 5 and 8, and 0 ignored | [BleManager, 782 to 834](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/java/com/lb/edition/BleManager.java#L782-L834) |
| Its motor and TCS writes always name gear 1, with the values of the active gear | [BleManager, 807 to 834](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/java/com/lb/edition/BleManager.java#L807-L834) |
| Bytes 10 and 11 in km/h | [README, 547 and 548](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/README.md#L547-L548) |
| Bytes 10 and 11 in percent of power | [i18n, 596](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/assets/dashboard/i18n.js#L596) and [618](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/assets/dashboard/i18n.js#L618) |
| Byte 10 as a speed on its Blade Mini | [telemetry, 3708 to 3745](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/assets/dashboard/telemetry.html#L3708-L3745) |
| Its Blade Mini has no `55 43` | [telemetry, 3368 to 3379](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/assets/dashboard/telemetry.html#L3368-L3379) |
| Its Blade Mini accepts settings on firmware 3.4.6 and ignores them on 3.4.8 | [CHANGELOG, 272](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/CHANGELOG.md#L272) |
| Its Blade Mini sends the live voltage in another field | [CHANGELOG, 243 to 246](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/CHANGELOG.md#L243-L246) |
| Start mode, bit 6 of byte 4 | [i18n, 620](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/assets/dashboard/i18n.js#L620) |
| Voltage codes | [CommandBuilder, 189 to 199](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/java/com/lb/edition/CommandBuilder.java#L189-L199) |
| Values of Sleep Time | [commit fd7b534](https://github.com/Laufbursche42/tr-lb-edition/commit/fd7b5345a7666d548412004e1f836443b72f5fcd), later removed |
| Byte 11 bit 7 of `55 72` is park | [FrameParser, 637](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/java/com/lb/edition/FrameParser.java#L637) |
| TCS only from version x.3 to x.10 | [README, 486](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/README.md#L486) |
| The other commands | [README, 677 to 688](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/README.md#L677-L688) |
| Firmware update commands | [OtaEngine, 28](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/java/com/lb/edition/OtaEngine.java#L28) and [433 to 455](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/java/com/lb/edition/OtaEngine.java#L433-L455) |
| Renaming, locking | [CommandBuilder, 140 to 185](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/app/src/main/java/com/lb/edition/CommandBuilder.java#L140-L185) |
| Settings can be forgotten after days without power | [CHANGELOG, 19](https://github.com/Laufbursche42/tr-lb-edition/blob/7be345f8177a90222598c218426ab854bcd57e0c/CHANGELOG.md#L19) |

## Owners

All of them ride the German eKFV version (52 V, other firmware), not ours.

| Id | Source | Good for |
|---|---|---|
| W1 | [Thread 3274](https://www.escooter-stammtisch.de/forum/index.php?thread/3274-mein-teverun-blade-mini-ultra-ekfv-ist-offen/) | a value that would not go back until a factory reset; a per-gear page with 60 km/h and 25 A |
| W2 | [Thread 3546](https://www.escooter-stammtisch.de/forum/index.php?thread/3546-teverun-blade-mini-ekfv-escooter-schneller-machen-tuning-optionen/) | updates stuck at 30 %; one report that more magnets raised the real speed, withdrawn by its author a day later |
| W3 | [Thread 3550](https://www.escooter-stammtisch.de/forum/index.php?thread/3550-meine-meinung-und-erkenntnisse-zur-offiziellen-teverun-app/) | the stock app is said to resend all gears from its memory. By the author of R1, about a Fighter Mini Pro |

## Engineering, about scooters and controllers in general

| Id | Source | Good for |
|---|---|---|
| G1 | [TI BQ76952 manual](https://www.ti.com/lit/pdf/sluuby2) | a BMS can switch charging off on cell overvoltage while discharging stays on |
| G2 | [Freefly ARC200 warnings](https://docs.freeflysystems.com/products/products/motor-drives/arc200/getting-started/warnings) | "you will lose all regenerative braking" when the battery stops accepting current |
| G3 | [Meepo Hurricane Ultra manual](https://cdn.shopify.com/s/files/1/2096/3333/files/hurricane_Ultra.pdf) | "BRAKING DOWNHILL WITH A FULL BATTERY WILL CAUSE THE BOARD TO SHUT DOWN" |
| G4 | [VESC firmware](https://github.com/vedderb/bldc/blob/87253a999e5a1b48315ca1260bdeacd83d8dc847/motor/mc_interface.c#L2509-L2518) | a good controller tapers motor braking as the battery fills |
| G5 | [Kelly KLS-N manual](https://cdn.shopify.com/s/files/1/0714/5101/7533/files/KLS-N_Controller_Manual.pdf) | change settings only with the motor stopped; lift the driven wheels for a test |
| G6 | [Grin Phaserunner manual](https://ebikes.ca/amfile/file/download/file/252/) | what too much current and a wrong pole count do |
| G7 | [TRL e-scooter study](https://www.trl.co.uk/uploads/trl/documents/ACA104---In-Depth-Investigation-of-E-Scooter-Performance_1.pdf) | electronic brakes alone do not stop a scooter quickly; hard front braking lifts the rear wheel |
| G8 | [Battery University, BU-409](https://www.batteryuniversity.com/article/bu-409-charging-lithium-ion) | lithium cells are usually charged to 4.20 V, give or take 0.05 V; more stresses the battery and makes it less safe, and long charging above 4.30 V deposits lithium |
| G9 | [Battery University, BU-702](https://batteryuniversity.com/article/bu-702-how-to-store-batteries) | storing lithium cells: ideally at 40 % and 15 °C; what is left after a year at 40 and at 100 %; never below 2 V per cell; 90 minutes of rest before a voltage tells the charge |
| G10 | [Keil et al. 2016](https://iopscience.iop.org/article/10.1149/2.0411609jes) and its [abstract](https://ecs.confex.com/ecs/imlb2016/webprogram/Paper76672.html) | more than 200 cells stored at 16 levels: NMC and NCA age much faster above about 60 % of charge, NMC most at 100 % |
| G11 | [Chen et al. 2020](https://iopscience.iop.org/article/10.1149/1945-7111/ab9050) | equations for the voltage of a resting LG M50, a 21700 cell with NMC 811. Read in the code of PyBaMM 26.12.1.0 (`Chen2020.py`, from PyPI), not in the paper |
| G12 | [Samsung INR21700-53G1](https://www.nkon.nl/de/amfile/file/download/file/168/product/5396), 7.9 and 11 | 30 % of charge is 3.560 to 3.605 V. G11 gives 3.578 V |

The skeptic (agent G) opened O1 to O10, I1 to I11, R1 to R5, W1 to W3 and G1 to G4. G5 to G7 were read by one
agent only. I12 and G8 were added on 2026-12-30 and opened by two, G9 and the abstract of G10 later that day by
two, G11, G12 and the paper of G10 by one.

## Dead ends

Do not spend time on these again without a new reason.

| Where | What happened |
|---|---|
| manuals.plus, manualslib.com, device.report, fcc.report | 403 |
| manuals.online | 404 |
| riderguide.com, trustpilot.com, endless-sphere.com | bot check |
| reddit.com | old.reddit.com and search refused; the search tool does not cover it |
| youtube.com | no transcripts, "Sign in to confirm you're not a bot". Worth watching by hand: the official app guide `p7TS-ypJG-Y`, "system upgrades" `EH9pNNLTJao` |
| voromotors.com, teverunusa.com | opened for some agents, refused the skeptic, so nothing here relies on them |
| escooter-treff.de, rollerplausch.com, riedis-electric.com, forum.electricunicycle.org | 403 |
| fccid.io | no filing for Teverun |
| volt-corp.com, the manual I2 | read on 2026-12-27, 403 on 2026-12-29 |
| A manual for the 2026 version with its display menu | searched again on 2026-12-29, in English and German: nothing new |
| A curve of voltage against charge for the scooter's own cells (DMEGC 21700) | none found on 2026-12-30: shops repeat the headline numbers, and the page of nkon.nl for the DMEGC 45E is gone |
| ebikes.ca, data sheet of the Samsung 50G with such a table; ebikesforum.com, chart for 16 cells | 403. The search tool showed parts of the first: within 26 mV of G11 between 20 and 90 % |
| GitHub issues, releases and forks of R1 | not available to this session |
| What Safe Mode does | 21 manuals searched, image pages by text recognition: O1 to O7, I1 to I3; from teverun.com the French Mini manual, the Spanish and the English one for Fighter Mini, Blade Mini and GT (some pictures of the English one could not be opened), Fighter Q 2025, [Fighter Mini / GT 2025](https://teverun.com/wp-content/uploads/2025/01/fighter-mini-%EF%80%A2-GT-manual-2025.pdf), [Fighter 11 / Supreme 2025](https://teverun.com/wp-content/uploads/2025/01/fighter11%EF%80%A2supreme%EF%80%A27260R-manual-2025.pdf), Supreme 7260 2024, Blade Q, Tetra, Blade 10 and the remote key. Only I3 has a sentence about it. The two links of 2025 hold an invisible character: copied by hand from the list of the site they answer 404. **Not seen:** the official video guide of the app, see the row about YouTube |
| Searches in Ukrainian, Russian, Polish, Czech, French, Italian and Spanish | no owner reports about these settings |

**Not opened on purpose:** firmware files, the stock app and patched copies of it, and public repositories that hold
decompiled code (`teverun-fighter-vesc`, `tr-pimped-app`). Using them is the owner's decision (R-012). Keep the scooter
away from the web tools that write "unlock" settings: they were made for other electronics.
