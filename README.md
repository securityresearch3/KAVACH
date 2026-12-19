<div align="center">

# 🛡️ Kavach

**A personal threat-intelligence console for local news and family safety.**

Open-source intelligence (OSINT) and personal security monitoring in one desktop app, for Windows, macOS and Linux.

[![CI](https://img.shields.io/badge/CI-lint%20%2B%20audit-39c2d2)](.github/workflows/ci.yml)
[![CodeQL](https://img.shields.io/badge/CodeQL-enabled-39c2d2)](.github/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-ff9f3a)](LICENSE)
[![Threat model: STRIDE](https://img.shields.io/badge/threat%20model-STRIDE-ff9f3a)](docs/THREAT_MODEL.md)

</div>

> **Status: early development (v1.0.0).** Kavach works, but it is not yet a hardened security product. The sign-in screen does not check credentials yet. Read [Security status](#security-status) before relying on it.

---

## What is Kavach?

*Kavach* (कवच) means "armour" or "shield". The idea is simple: everyday people deserve the same kind of situational awareness that security teams have. Kavach brings useful public information about the places you and your family care about into one calm, private console on your own computer.

It runs locally, needs no account and no API keys, and uses only free, open data sources.

## Features

### 🔐 Analyst sign-in screen
A full-screen entry console with a live 3D globe, a UTC clock, and an ambient soundscape you can mute.
- Works fully offline: fonts and sounds are built in, nothing is downloaded.
- Respects the OS "reduce motion" setting.
- Keyboard and screen-reader friendly (labelled fields, live status messages).
- Hands over to the dashboard with a `kavach:signin` event; `window.kavachSignOut()` locks it again.

### 🏛️ Government offices near me
Find the offices you need in an emergency or for paperwork, anywhere in India.
- **Office types:** Tahsil / Taluka office, Collector office, SP office / Police HQ, police stations, civil and government hospitals, government medical colleges, PHC/CHC, ZP / Panchayat / Municipal offices, courts, RTO, post offices, fire stations and passport offices.
- **Search by** town, area, taluka, district or 6-digit PIN code, or click on the map.
- **Dashboard card** with the nearest office of each key type, plus a **full page** with a dark map, office-type filters with counts, a 2–40 km radius, a distance-sorted list, and Copy, Directions and View on OSM buttons.
- Understands English, Marathi and Hindi office names (तहसील, जिल्हाधिकारी, पोलीस अधीक्षक…).
- Live data from OpenStreetMap. Details: [docs/features/government-offices.md](docs/features/government-offices.md).

### 🧭 Roadmap
- Real local authentication (hashed access key, stored with the OS keychain)
- Local news and incident feed for the places you follow
- Family safety: saved places and check-ins
- Self-hosted data sources for full privacy
- Signed installers for Windows and macOS

Have an idea? [Open a feature request](../../issues/new/choose).

## Getting started

### Requirements
- [Node.js](https://nodejs.org) 22 or newer (see `.nvmrc`)
- Git
- Windows 10+, macOS 12+ or a modern Linux desktop

### Run it locally
```bash
git clone https://github.com/<your-github-account>/kavach.git
cd kavach
npm install
npm start
```
Sign in with any Analyst ID and access key (see the security note above). The dashboard opens behind the sign-in screen.

### Build an installer
```bash
npm run make
```
Installers appear in `out/make/` (Squirrel `.exe` on Windows, `.zip` on macOS, `.deb` and `.rpm` on Linux).

### Useful scripts
| Command | What it does |
| --- | --- |
| `npm start` | Run the app in development mode with hot reload |
| `npm run lint` | Check code with oxlint and formatting with oxfmt |
| `npm run lint:fix` | Fix lint and formatting problems automatically |
| `npm run audit` | Check production dependencies for known vulnerabilities |
| `npm run check` | Lint + audit (run this before opening a PR) |
| `npm run package` | Build the app without an installer |
| `npm run make` | Build installers |

## How it is built

| Layer | Technology |
| --- | --- |
| Desktop shell | Electron 45, packaged with Electron Forge |
| UI | React 19, plain JavaScript for the sign-in layer |
| Bundler | Vite 8 |
| Maps | Leaflet with OpenStreetMap / CARTO tiles |
| Data | Overpass API (offices), Nominatim (places and PIN codes) |
| Quality | oxlint, oxfmt, GitHub Actions, CodeQL, Dependabot |

Full picture, including the process model and folder layout: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Security status

Kavach is a security tool, so we are open about where it stands. The full STRIDE threat model is in **[docs/THREAT_MODEL.md](docs/THREAT_MODEL.md)**.

**In place**
- Electron fuses: app code only loads from a signed-integrity `asar`, `RunAsNode` off, `NODE_OPTIONS` and `--inspect` blocked, cookie encryption on
- No inline scripts in `index.html`, so a strict Content-Security-Policy can be applied
- User text is always displayed as text, never as HTML
- Every change reaches production only through two reviewed pull requests (`feature → stage → main`)
- Automated lint, dependency audit, CodeQL scanning and Dependabot updates

**Not yet**
- 🔴 The sign-in screen accepts any credentials. It is a visual lock, not authentication.
- 🔴 Installers are not code-signed yet.
- 🟡 Searches are sent to public OpenStreetMap services, which see your IP address and the area you searched.

Found a vulnerability? Please **don't** open a public issue. See **[SECURITY.md](SECURITY.md)**.

## Contributing

Contributions are welcome, from typo fixes to new features. Start with **[CONTRIBUTING.md](CONTRIBUTING.md)**. In short:

1. Branch off `stage`: `git switch stage && git switch -c feature/my-change`
2. Make your change, then run `npm run check`
3. Open a pull request **into `stage`**
4. After one approval it merges into `stage`; maintainers later release `stage` into `main`

How we plan, build, review and release, with the security step at each stage: **[docs/SDLC.md](docs/SDLC.md)**.

Please follow our **[Code of Conduct](CODE_OF_CONDUCT.md)**.

## Data sources and credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the ODbL
- Map tiles by [CARTO](https://carto.com/attributions) and OpenStreetMap
- Fonts: Oswald, Inter and Space Mono (SIL Open Font License)

Please respect the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/) and [Overpass API guidelines](https://wiki.openstreetmap.org/wiki/Overpass_API) when contributing features that call them.

## License

[MIT](LICENSE) © 2026 Prafull Patil and contributors.

> Office details come from community-mapped data and may be missing or out of date. Always verify phone numbers and hours before you travel. In an emergency in India, call **112**.
