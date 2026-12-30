# Decisions

Newest first. The latest explicit owner decision wins. A replaced decision stays, marked
`superseded by R-nnn`.

## Owner decisions

### R-017 - Real range, real charge and a sign for storage (2026-12-30)
The owner wants the app to work out by itself how many kilometres are really left and what the charge really is,
because the display shows it oddly and the voltage does not fall evenly with use. They also want a small sign
whose colour tells that the voltage is right for leaving the scooter for days or weeks. This replaces the
earlier "not chosen" for battery health and a trip log, as far as these two need it. They said nothing about
R-003, so the app still works while parked, without a permanent connection. What it can be built on:
[battery.md](battery.md).

### R-016 - The look: ink on paper (2026-12-30)
The owner asked for a better interface and a more beautiful theme, "simple, but concisely beautiful", and picked "Чорнило"
(ink) from three rendered variants. The other two were a black panel like the scooter's display and the blue of before
without the double border.

### R-015 - An independent agent reviews every pull request (2026-12-27)
After a pull request is opened, an independent agent checks everything: security, correctness and the rest. The owner
left the full list to the agent; it is in [review.md](review.md).

### R-014 - The agent merges pull requests itself (2026-12-27)
The owner wants as few routine actions as possible. The agent may merge every pull request itself, or set it to merge
after a successful CI, and it watches the result and fixes errors on its own. This replaces the earlier default that the
owner merges.

### R-013 - Sending unchanged current and voltage back: decided after the recording (2026-12-27)
The stock app may send every setting with each change, current and voltage included. Whether this app may then do
the same, with an exact copy of what it has just read, the owner decides once [X4](experiments.md#x4-the-exact-bytes-of-the-stock-app)
shows the real bytes. Until then nothing is allowed.

### R-012 - No firmware and no decompiling without asking (2026-12-27)
Agents do not download or run firmware and do not decompile the stock app. If that looks like the only way to
answer something, they say so and the owner decides. A Bluetooth recording of the stock app is private and is
never committed.

### R-011 - Only proof on this scooter justifies a write (2026-12-27)
A wrong setting must never reach the scooter. Every claim about a setting carries its source, the model it is
about and a level from L1 (confirmed on the owner's scooter) to L5 (a guess), and only L1 can justify a write.
What is not proven is written down as unknown, contradictions stay visible, and nothing is carried over from
another model silently: that is how the wrong "20 km/h" appeared (R-008).

### R-010 - Still read-only, and the motor switch stays (2026-12-27)
Asked after every reading had been compared, the owner chose to keep the app read-only for now. T-001
stays open. Switching motors stays among the settings the app should change, although they always ride
with both on (R-009).

### R-009 - For one rider, with both motors on (2026-12-27)
The owner is the only user of the app, and all settings and speeds are for them. They always ride with
both motors on, so the speed is set up for both motors.

### R-008 - One speed limit, in percent (2026-12-27)
The app showed 20 km/h for gears 1 and 2. The owner corrected it: gear 1 is locked at 15 km/h, the speed
of gears 2 and 3 follows one shared percentage ("Speed Limit" in the stock app), and the stock app has no
settings per gear.

### R-007 - Languages (2026-12-27)
Documentation and everything else, prompts included, is in English. Only the conversation with the
owner is in Ukrainian. The app itself should be in Ukrainian and English; the owner postponed that part
to a later session (T-006).

### R-006 - The repository holds the intent (2026-12-27)
What the owner wants is stored in this repository, set up for AI development, so that any new session
can continue from it.

### R-005 - Read-only first (2026-12-27)
The first version writes nothing to the scooter.

### R-004 - Single changes and profiles (2026-12-27)
Both are needed. Profiles are one of the two reasons for the app.

### R-003 - Settings while parked, no live dashboard (2026-12-27)
Only changing settings, without a permanent connection.

### R-002 - A website, not a native app (2026-12-27)
A claude.ai artifact was the first wish, but artifacts get no Bluetooth access. So it is a site on
GitHub Pages, in a public repository.

### R-001 - An own app for the Blade Mini Ultra (2026-12-27)
Because the stock app has an inconvenient interface and no profiles.

## Defaults chosen by the agent

The owner did not pick these himself. Change them freely when there is a reason.

| Default | Why |
|---|---|
| Preact, signals, Vite, plain CSS | Small, no framework lock-in, easy to read |
| Chrome on Android only | Web Bluetooth does not exist in Firefox or on iOS |
| Hardware limits are never written | A mistake there can burn the controller or kill the battery |
| Ink on paper (R-016): colour is only a signal, every text at least 7:1 on its background, light and dark | Readable in the sun, large targets for one hand |
| Buttons that end something stand in the bar at the top, those that start something below it | A second tap by mistake never undoes the first one |
| The back button of the phone goes from tab to tab before it leaves the app | Leaving loses the connection and the reading |
| When an attempt to connect again brings no settings, the last reading comes back, with its own time | Going through all gears again is work |
| The verdict calls a setting strange only above what the manuals allow, or when the gears disagree about a factory value | A value the rider may choose, such as a limit of 0 %, says nothing against the protocol |
| Foreign scripts and requests to other sites are blocked (CSP) | A bad dependency cannot quietly send scooter data out |
| Works offline after the first visit | Parking places without signal |
| Own implementation of the protocol | The reference app's license is noncommercial |
| The version on the start screen is the date and time of the build, only the report names the commit | A hash does not tell which of two versions is newer |
| The report tells when the last data came, in UTC | A reading is worth something only together with its time, and the time zone would tell where the owner is |
| The tab about the scooter's display teaches the buttons of the newest manuals (L4), after a check on P01 that changes nothing | The one official manual that has this display and names the Ultra (L2) teaches other buttons, but it is older than the scooter. Until X12 nobody knows which is right |
| That tab shows only numbers the scooter has sent, no fixed ones | The site is public, and another Blade Mini Ultra may have other factory values |
| That tab marks a changed value, but no alert tells the rider to set it back | The first reading may already be the wrong one. In a draft the alert then asked for the wrong battery voltage |
| The high byte of the voltage, which the scooter does not send, is completed from the charge | It is right as long as the voltage is within 10 V of what 16 cells usually have at that charge. It is made for the owner's 60 V: a 36 or 72 V model that sends the same would show a wrong number |
| L1 for reading a setting does not count as L1 for writing it | Reading a byte shows where a value stands, not what a write does |
| Anti-theft and settings missing from the stock app are never written | They can strand the rider and improve neither of the two reasons for the app |
| A merge, or an automatic merge, only after the review is closed | R-014 alone would allow it as soon as CI is green, before the review that R-015 asks for |
| No quotes from tr-lb-edition, only links to lines and a paraphrase | R-011 asks for a source, its license does not allow taking the text |
