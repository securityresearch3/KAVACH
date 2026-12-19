## What does this PR do?

<!-- One or two sentences. Link the issue: "Closes #123". -->

## Which branch?

- [ ] Feature / fix → **`stage`** (normal case)
- [ ] Release → **`stage` into `main`** (maintainers only)

## Type of change

- [ ] Bug fix
- [ ] New feature
- [ ] Refactor / docs / tooling (no behaviour change)
- [ ] Security fix (if this fixes an undisclosed vulnerability, see SECURITY.md first)

## Security checklist (SSDLC)

- [ ] No secrets, keys, tokens or personal data in the code or commits
- [ ] User input is validated, and shown with `textContent` / React (never `innerHTML` or `dangerouslySetInnerHTML`)
- [ ] No new `nodeIntegration`, `contextIsolation: false`, `webSecurity: false` or `sandbox: false`
- [ ] Any new network host is HTTPS and listed in `docs/THREAT_MODEL.md` (and the CSP)
- [ ] New dependencies are necessary, maintained, and checked with `npm audit`
- [ ] `docs/THREAT_MODEL.md` updated if this adds a new data flow, trust boundary or external service

## How was it tested?

<!-- Steps you ran, OS you tested on, screenshots for UI changes. -->

- [ ] `npm run lint` passes
- [ ] `npm start` runs and the change works
