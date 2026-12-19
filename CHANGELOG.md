# Changelog

All notable changes to Kavach are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning: [Semantic Versioning](https://semver.org).

## [Unreleased]

### Changed
- Split the 365-line `index.html` into modules under `src/gate/`: `index.js`, `login.js`, `globe.js`, `audio.js`, `emblem.js`, `clock.js`, `gate.css`, `fonts.css`. Every file now has a header and line-by-line comments. The sign-in screen looks and behaves the same.
- Sign-in error message now matches the field labels ("Analyst ID and access key").
- Annotated `forge.config.mjs`, the Vite configs and `.gitignore`.
- Moved the Government Offices feature README to `docs/features/government-offices.md`.

### Security
- Removed all inline `<script>` and `<style>` from `index.html`, so a strict Content-Security-Policy can be added.
- The access key is cleared from the input as soon as the form is submitted.
- Analyst ID is limited to 64 characters.
- Removed the stray global `window._rev` (debug handle to the audio graph).
- Added `<meta name="referrer" content="no-referrer">`.
- The sign-in globe animation now stops after sign-in (less CPU and battery use).
- Added a STRIDE threat model, `SECURITY.md`, CI (lint + `npm audit`), CodeQL scanning and Dependabot.
- Added `.gitignore` rules for keys and certificates.

### Removed
- Unused "spy theme" music engine (drums, bass, brass, `startAmbient`, `playTheme`). It was never called. It is still in git history if you want it back.

### Added
- `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `LICENSE` (MIT).
- `docs/ARCHITECTURE.md`, `docs/SDLC.md`, `docs/THREAT_MODEL.md`.
- Reference hardening examples in `docs/examples/`.
- GitHub pull request template, issue forms and `CODEOWNERS`.
- `npm run format`, `npm run audit` and `npm run check` scripts; `.nvmrc`; `.editorconfig`.

## [1.0.0]
- First version: sign-in console and the "Government offices near me" card and page.
