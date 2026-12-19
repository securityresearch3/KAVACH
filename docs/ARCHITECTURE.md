# Kavach architecture

## Process model

Kavach is an [Electron](https://www.electronjs.org) app, so it runs as three kinds of code with very different powers:

| Layer | File(s) | Runs as | Can do | Trust |
| --- | --- | --- | --- | --- |
| **Main process** | `src/main.js` | Node.js | Create windows, open files, call the OS | Trusted |
| **Preload** | `src/preload.js` | Isolated bridge | Expose a few named functions to the page via `contextBridge` | Trusted, kept tiny |
| **Renderer** | `index.html`, `src/gate/*`, `src/renderer.jsx`, `src/features/*` | Sandboxed Chromium page | Draw the UI, call HTTPS APIs | **Untrusted** (it shows internet data) |

The renderer must never get direct Node.js access. See `docs/THREAT_MODEL.md`.

## Folder layout

```
kavach/
├── index.html                  Renderer page: #root (dashboard) + #gate (sign-in)
├── src/
│   ├── main.js                 Main process (window, security settings)
│   ├── preload.js              contextBridge API
│   ├── renderer.jsx            React dashboard entry
│   ├── gate/                   Sign-in layer (plain JS, no framework)
│   │   ├── index.js            Entry: wires the modules below together
│   │   ├── login.js            Form, sign-in, sign-out, events
│   │   ├── globe.js            Canvas globe + stars
│   │   ├── audio.js            Ambient sound + chime (Web Audio)
│   │   ├── emblem.js           Shield reticle (SVG)
│   │   ├── clock.js            HUD UTC clock
│   │   ├── gate.css            Styles, all scoped under #gate
│   │   └── fonts.css           Embedded fonts (offline)
│   └── features/
│       └── gov-offices/        "Government offices near me" card + page
├── docs/                       Architecture, threat model, SDLC, feature docs, examples
├── .github/                    CI, CodeQL, Dependabot, templates, CODEOWNERS
├── forge.config.mjs            Build + packaging + Electron fuses
└── vite.*.config.mjs           Bundler settings for main / preload / renderer
```

## Start-up sequence

1. Electron starts `src/main.js`, which creates the window and loads `index.html`.
2. `index.html` loads `fonts.css` and `gate.css`, then the module `src/gate/index.js`, then `src/renderer.jsx`.
3. The gate covers the window. The dashboard renders underneath in `#root`.
4. On sign-in, the gate fires `kavach:signin`, fades out, and stops its animation.
5. To lock again, the dashboard calls `window.kavachSignOut()`; the gate fires `kavach:signout` and reappears.

## Gate ↔ dashboard contract

| Name | Kind | Direction | Payload |
| --- | --- | --- | --- |
| `kavach:signin` | `window` CustomEvent | gate → dashboard | `{ detail: { user } }` (never the key) |
| `kavach:signout` | `window` CustomEvent | gate → dashboard | none |
| `window.kavachSignOut()` | function | dashboard → gate | none |

```jsx
// Example: in a React component
useEffect(() => {
  const onIn = (e) => setUser(e.detail.user);
  const onOut = () => setUser(null);
  window.addEventListener('kavach:signin', onIn);
  window.addEventListener('kavach:signout', onOut);
  return () => {
    window.removeEventListener('kavach:signin', onIn);
    window.removeEventListener('kavach:signout', onOut);
  };
}, []);
```

## External services

| Service | Used for | Data sent |
| --- | --- | --- |
| Overpass API (3 mirrors) | Government office locations | Map area + office types |
| Nominatim | Place / PIN search | Search text |
| CARTO / OpenStreetMap tiles | Map background | Tile coordinates |

All HTTPS, no API keys. Each one sees the user's IP address (threat I-1).
