# TeverunApp

A website that changes the settings of the owner's Teverun Blade Mini Ultra over Web Bluetooth.
Preact, Vite, TypeScript, no backend. Deployed to <https://rozputnii.github.io/TeverunApp/>.

This file is the entry point for every agent. The repository is the only memory of the project:
earlier chats are not available, so what is not written here does not exist.

## Read by task

- What the owner wants and why: [docs/product.md](docs/product.md). Read it before any feature work.
- What to do next: [docs/backlog.md](docs/backlog.md). Start with the item marked `next`.
- What is already settled: [docs/decisions.md](docs/decisions.md). Do not reopen it unasked.
- Anything touching Bluetooth or scooter data: [docs/protocol.md](docs/protocol.md).
- What a setting means, its range and its risk: [docs/settings.md](docs/settings.md). Read it before showing or
  writing one.
- Real charge, range, storage and everything read about the battery: [docs/battery.md](docs/battery.md).
- The scooter's own display, its buttons and its menu, and the tab about them: [docs/display.md](docs/display.md).
- Tests for the owner on the real scooter: [docs/experiments.md](docs/experiments.md).
- Where a fact comes from, and searches not worth repeating: [docs/sources.md](docs/sources.md).
- Reviewing a pull request, or getting yours reviewed: [docs/review.md](docs/review.md).
- [docs/ideas.md](docs/ideas.md) is the owner's raw inbox. Never pick work from it.

## Keep the owner's intent in the repository

When the owner says something that outlives the current task, write it down in the same session and
the same pull request, without being asked:

| The owner states | It goes to |
|---|---|
| a goal, a need, a limit, something they do not want | `docs/product.md` |
| a choice between options, or a correction of yours | `docs/decisions.md`, as a new `R-nnn` |
| a raw idea ("it would be nice if…") | `docs/ideas.md`, translated, close to their meaning |
| work they have agreed to | `docs/backlog.md`, as a `T-nnn` |
| a fact seen on the real scooter | `docs/protocol.md`, marked `confirmed on the scooter`, and level L1 in `docs/settings.md` |

Record only what they said, not what you concluded. Your own defaults go to the separate table in
`docs/decisions.md`. If a new wish contradicts a recorded decision, point that out, then follow the
newer one and mark the old one superseded.

## Scooter safety

These rules win over any request phrased as a quick fix.

1. **Stage gate.** The app is read-only: the scooter receives the greeting and nothing else. No write
   command enters the code until T-001 is `done`, which only the owner can report.
2. **Never write** current limits, nominal voltage, protection temperature, motor pole pairs, wheel
   size, firmware or the scooter's identity. No field in the UI, no function in the code.
3. Every write follows [the write rules](docs/protocol.md#write-rules).
4. No generic "send bytes" on `Link`. Each allowed operation is its own named method with a test.
5. A passing test or demo proves nothing about the real scooter. Say `NOT_RUN on the scooter` until
   the owner has tried it.

## How to work

- Act as a candid critic. If a request looks wrong, say so with the reason and a better option, then
  follow the owner's choice unless it breaks the safety rules.
- For a new feature: design, then plan, then code, then review of all three. Show the design before
  coding when the item is marked `needs-grill`, and ask the open questions in one batch, each with
  your recommendation. Small fixes go straight to code.
- For a visible UI change, show 2 or 3 rendered variants first. Bug fixes need none.
- Build the minimum that solves the item. Ask before adding a runtime dependency.
- Do not ask about things the repository answers, or whether to continue an agreed plan.

## Commands

```sh
npm test            # unit tests: protocol, link, app state, exports
npm run build       # type check and production build
npm run e2e         # the built site in Chrome against a fake scooter; screenshots in e2e/shots
npm run check       # all three; run before every commit
```

Look at the screenshots after a UI change. If Chrome is missing, report e2e as `NOT_RUN`.

## Code map

- `src/protocol/`: frames, CRC, decoding, state, verdict. Pure functions, no DOM, no Bluetooth.
- `src/ble/`: the Web Bluetooth link and the demo scooter.
- `src/app/`: screens and state (Preact with signals). `src/backup.ts`, `src/report.ts`: exports.
  `src/privacy.ts`: what is masked in the report and on the diagnostics screen.
- `e2e/`: browser check with a fake `navigator.bluetooth`. `src/ble/fake-scooter.ts` is its twin for the unit tests.

## Conventions

- **Talk to the owner in Ukrainian. Write everything else in English**: docs, ideas, prompts, code,
  comments, commits, pull requests. Translate what the owner says before recording it.
- The app is in Ukrainian for now, English joins with T-006. Ukrainian copy uses the informal "ти"; both
  languages use sentence case.
- One branch per task, then a pull request into `main`. An **independent agent reviews every one**, by
  [docs/review.md](docs/review.md) (R-015). Then **the author merges it itself**, without asking the owner (R-014),
  once the reviewer has seen the newest commit, no blocker or fix and no review thread is open, and CI is green.
  A merge deploys the site the owner uses with the scooter, so check that the deployment succeeded and fix what
  fails.
- **The rules cannot loosen themselves.** Opening the stage gate, or weakening the [safety rules](#scooter-safety), the write
  rules, the never-write list or the review, needs the owner's own words, recorded as an `R-nnn`. Tightening does not.
- The repository is public. Never commit backups (`*.teverun.json`), the scooter's name (it is its
  unique number) or serials. The copied report is already masked and safe.
- Do not copy code from Laufbursche42/tr-lb-edition: its license is noncommercial, ours is MIT.
- `base` in `vite.config.ts` is `/TeverunApp/`, case-sensitive.
