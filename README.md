# TeverunApp

A website for changing the settings of a Teverun Blade Mini Ultra over Web Bluetooth. No account, no
cloud, no server.

**Version 0.1 only reads.** It connects, checks that the scooter speaks the known protocol, shows the
settings of each gear and saves them to a file. The only thing it sends is the greeting without which
the scooter stays silent.

Open <https://rozputnii.github.io/TeverunApp/> in Chrome on Android. Firefox and iOS browsers have no
Web Bluetooth.

## Development

```sh
npm install
npm run dev      # needs localhost or HTTPS, otherwise Web Bluetooth is unavailable
npm run check    # tests, build and a run in Chrome against a fake scooter
```

The app has a demo mode, so no scooter is needed to try the interface.

Every push to `main` deploys through GitHub Actions. This needs *Settings → Pages → Source: GitHub
Actions*, set once.

## Documents

- [docs/product.md](docs/product.md): why the app exists and what it should do
- [docs/backlog.md](docs/backlog.md): what comes next
- [docs/decisions.md](docs/decisions.md): what is settled
- [docs/ideas.md](docs/ideas.md): raw ideas
- [docs/protocol.md](docs/protocol.md): the scooter protocol and the write rules
- [docs/settings.md](docs/settings.md): what every setting means, its range, risk and evidence
- [docs/battery.md](docs/battery.md): what the battery readings say about charge, range and storage
- [docs/display.md](docs/display.md): the scooter's own display, its buttons and its settings menu
- [docs/experiments.md](docs/experiments.md): tests on the real scooter
- [docs/sources.md](docs/sources.md): where the facts come from
- [docs/review.md](docs/review.md): how every change is reviewed
- [AGENTS.md](AGENTS.md): rules for AI agents

## Credits

The protocol was described by the author of
[Laufbursche Edition](https://github.com/Laufbursche42/tr-lb-edition). The code here is written from
scratch from that description; nothing is copied, because that project is licensed under PolyForm
Noncommercial and this one under MIT.

Not affiliated with Teverun. Use at your own risk.
