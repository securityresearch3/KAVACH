# Kavach threat model (STRIDE)

| | |
| --- | --- |
| **Scope** | Kavach desktop app (Electron + React + Vite), version 1.0.0 |
| **Method** | STRIDE per element, on the data-flow diagram below |
| **Owner** | Maintainers (see `.github/CODEOWNERS`) |
| **Review** | Update this file in the same PR whenever a change adds a data flow, an external service, a trust boundary, or stored data |

## 1. What we are protecting

| Asset | Why it matters |
| --- | --- |
| The user's **searched places and location** | Reveals where the user and their family live, work and travel. This is the most sensitive data Kavach handles. |
| The user's **computer** | An Electron app runs with the user's OS permissions. A renderer bug must never become code execution on the machine. |
| **Integrity of the app** | People install it to feel safer. A tampered build would be a perfect way to spy on them. |
| **Trust in what the screen says** | A security tool that shows wrong or made-up status misleads the user. |

## 2. Architecture and trust boundaries

```mermaid
flowchart LR
  subgraph User machine
    U([User])
    subgraph TB1[Trust boundary: Renderer - untrusted web content, sandboxed]
      G[Sign-in gate<br/>src/gate/*]
      D[React dashboard<br/>src/renderer.jsx]
      F[Gov offices feature<br/>src/features/gov-offices]
      LS[(localStorage<br/>last searched place)]
    end
    P[Preload<br/>contextBridge API]
    subgraph TB2[Trust boundary: Main process - Node.js, full OS access]
      M[src/main.js]
    end
    OS[(OS: browser, geolocation)]
  end
  subgraph TB3[Trust boundary: Internet - third parties]
    OV[Overpass API<br/>office data]
    NO[Nominatim<br/>place / PIN search]
    TI[Map tiles<br/>CARTO, OSM]
  end
  U -- ID + key --> G
  G -- kavach:signin event --> D
  D --> F
  F <--> LS
  F -- HTTPS query: bbox + office types --> OV
  F -- HTTPS query: place text --> NO
  F -- HTTPS: tile x/y/z --> TI
  D <-- IPC via contextBridge --> P
  P <--> M
  M --> OS
```

**Trust boundaries**

1. **TB1 Renderer → Preload/Main.** The renderer shows data from the internet, so we assume it can be compromised (XSS). It must not be able to reach Node.js.
2. **TB2 Main → OS.** Anything the main process does, it does as the user.
3. **TB3 App → Internet.** Every request leaves the machine and is seen by a third party.

## 3. STRIDE analysis

Status key: ✅ done · 🟡 partly done · 🔴 open · 🔍 verify (code not reviewed yet)

### S — Spoofing (pretending to be someone or something else)

| ID | Threat | Element | Current state | Mitigation | Status | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| S-1 | Anyone at the computer can "sign in". The gate accepts **any** non-empty ID and key and checks them against nothing. | Sign-in gate | The gate is a visual lock screen only. Code comments and this document now say so. | Add a real local check: on first run, the user sets an access key; the **main process** stores a slow hash of it (scrypt/Argon2) protected with Electron `safeStorage`; the renderer asks the main process to verify over IPC; add a delay after each failed attempt. | 🔴 | **High** |
| S-2 | A fake server or a network attacker returns false office locations or place results. | Overpass, Nominatim | All endpoints are HTTPS. | Keep HTTPS only. Validate response shape and coordinate ranges before use. Never treat response text as HTML. | 🟡 | Medium |
| S-3 | A fake "Kavach" installer is distributed. | Release | Builds are not code-signed. | Sign Windows builds (Authenticode) and sign + notarize macOS builds. Publish SHA-256 checksums with each GitHub release. | 🔴 | Medium |

### T — Tampering (changing code or data)

| ID | Threat | Element | Current state | Mitigation | Status | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| T-1 | Someone edits the installed app files to add spyware. | Packaged app | Fuses set: `EnableEmbeddedAsarIntegrityValidation`, `OnlyLoadAppFromAsar`, `RunAsNode=false`, `NODE_OPTIONS` and `--inspect` disabled. | Keep fuses. Add code signing (S-3). | ✅ / 🟡 | Medium |
| T-2 | A malicious or compromised npm package. | Dependencies | `package-lock.json` committed. | CI uses `npm ci --ignore-scripts`; `npm audit` in CI; Dependabot PRs go through review into `stage`; CodeQL scanning. | ✅ | Medium |
| T-3 | Saved settings in `localStorage` are edited to inject odd values. | Gov offices store | Not reviewed. | Validate and clamp every value read back (radius, lat/lon, type IDs) and fall back to defaults. | 🔍 | Low |
| T-4 | Code reaches `main` without review. | Repository | Ruleset on `main` and `stage`: PR required, 1 approval, stale approvals dismissed, last pusher cannot self-approve, conversations resolved, no force-push, no deletion. | Keep. Add required status checks (CI, CodeQL) once they run green. | ✅ | — |

### R — Repudiation (denying an action, or no record of it)

| ID | Threat | Element | Current state | Mitigation | Status | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| R-1 | No record of when the app was unlocked or locked. | Sign-in gate | None. | When S-1 is built, keep a small local log (time, success/fail; never the key) the user can view and clear. | 🔴 | Low |
| R-2 | The HUD shows "Encryption: AES-256", "Sources: 1,208 monitored", "OSINT uplink: Secure" — these are **decorative, not real**. A user could rely on them. | Sign-in gate HUD | Flagged in `index.html` comments. | Either wire them to real values or replace with neutral text. A security tool should never display a security claim it does not enforce. | 🔴 | Medium |

### I — Information disclosure (data leaking)

| ID | Threat | Element | Current state | Mitigation | Status | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| I-1 | Searches (place names, PIN codes, map area) and the user's IP go to Overpass, Nominatim and tile servers. This can reveal where the user lives. | Gov offices → Internet | Documented in the feature README. | Show a one-time privacy notice. Allow a self-hosted Overpass/Nominatim URL in `config.js`. Never send the user's name or ID with a request. `<meta name="referrer" content="no-referrer">` is now set. | 🟡 | Medium |
| I-2 | The access key lingers in memory/DOM or ends up in logs. | Sign-in gate | Key is never logged or sent in events, and is now cleared from the field right after submit. | Keep. When S-1 lands, send it to the main process once and clear it. | ✅ | Low |
| I-3 | Typed text sent to a cloud spell-checker. | Renderer | Not set. | `spellcheck: false` in `webPreferences` (see `docs/examples/main.security.example.js`). | 🔍 | Low |
| I-4 | The last searched place is stored in plain `localStorage`. | Gov offices store | Plain text on disk. | Acceptable for now. Offer a "clear history" button. | 🟡 | Low |

### D — Denial of service

| ID | Threat | Element | Current state | Mitigation | Status | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| D-1 | Public Overpass/Nominatim servers rate-limit or block the user. | Gov offices | Results cached per area/type; search runs on button press; several Overpass mirrors tried in order. | Add exponential back-off and a clear "server busy" message. Respect Nominatim's 1 request/second policy. | 🟡 | Low |
| D-2 | The sign-in globe kept animating after sign-in, wasting CPU and battery. | Sign-in gate | **Fixed**: animation stops once the gate is hidden and restarts on sign-out. | — | ✅ | — |

### E — Elevation of privilege

| ID | Threat | Element | Current state | Mitigation | Status | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| E-1 | XSS in the renderer escalates to code execution on the computer. | Renderer → Main | Gate writes user text with `textContent` only (tested with an `<img onerror>` payload). Inline `<script>`/`<style>` removed from `index.html`, so a strict CSP is now possible. `main.js` not reviewed. | Confirm `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. Add the production CSP from `docs/examples/vite.renderer.csp.example.mjs`. Never use `dangerouslySetInnerHTML`. | 🟡 / 🔍 | **High** |
| E-2 | A link or redirect loads a remote site inside Kavach's privileged window. | Main window | Not reviewed. | `setWindowOpenHandler` → deny + open allow-listed HTTPS links in the system browser; block `will-navigate` and `<webview>`. | 🔍 | High |
| E-3 | The preload exposes too much (e.g. a generic `ipcRenderer.send`). | Preload | Not reviewed. | Expose only named, single-purpose functions via `contextBridge`; validate every IPC argument in the main process. | 🔍 | High |
| E-4 | Debug entry points left in shipped builds. | Packaged app | `--inspect` fuse off. Stray global `window._rev` (audio debug handle) **removed**. | `devTools: !app.isPackaged`. | 🟡 | Low |

## 4. Top priorities

1. **S-1** Real local authentication, or rename the screen so nobody thinks it is a lock.
2. **E-1 / E-2 / E-3** Review `src/main.js` and `src/preload.js` against `docs/examples/main.security.example.js`.
3. **R-2** Remove or wire up the fake HUD security claims.
4. **S-3** Code signing before the first public release.
5. **I-1** Privacy notice for third-party lookups.

## 5. Out of scope

- An attacker who already has admin/root on the user's machine.
- Physical attacks on hardware.
- The security of OpenStreetMap's own servers.
