# Decisions

Newest first. The latest explicit owner decision wins. A replaced decision stays, marked
`superseded by R-nnn`.

## Owner decisions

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
| Look of a road direction sign, light and dark | Readable in the sun, large targets for one hand |
| Foreign scripts and requests to other sites are blocked (CSP) | A bad dependency cannot quietly send scooter data out |
| Works offline after the first visit | Parking places without signal |
| Own implementation of the protocol | The reference app's license is noncommercial |
| The owner merges pull requests | A merge changes the site used with the scooter |
