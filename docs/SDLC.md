# How Kavach is built and shipped (SDLC + Secure SDLC)

Kavach follows a normal software development lifecycle, with a security activity attached to every phase (a "Secure SDLC"). This page says what happens in each phase, who does it, and which file or tool enforces it.

## 1. Branch and release flow

```mermaid
flowchart LR
  A[feature/my-change] -- PR + 1 approval --> B[stage]
  B -- release PR + 1 approval --> C[main]
  C -- tag vX.Y.Z --> D[GitHub Release]
```

| Branch | Purpose | Who can push | How code gets in |
| --- | --- | --- | --- |
| `feature/*`, `fix/*`, `docs/*` | Your work in progress | You | Push freely |
| `stage` | Integration and testing: everything approved but not released | Nobody directly | Pull request, 1 approval |
| `main` | Production: what users install | Nobody directly | Pull request from `stage`, 1 approval |

**Repository ruleset** ("Kavach stage project branch", applies to `main` and `stage`):

- Require a pull request before merging, with **1 approval**
- Dismiss stale approvals when new commits are pushed
- Require approval of the most recent reviewable push (the last pusher can't approve their own changes)
- Require conversation resolution before merging
- Extra approval for unattributed Copilot pull requests
- Restrict deletions, block force pushes

**Next to switch on**, once the workflows have run green a few times: *Require status checks to pass* (`Lint and audit`) and *Require code scanning results* (CodeQL).

## 2. Phases

| # | SDLC phase | What happens | Security activity (SSDLC) | Where it lives |
| --- | --- | --- | --- | --- |
| 1 | **Plan / requirements** | Open an issue describing the feature. | Write down what data it touches, which network services it calls, and one "abuse case" (how could someone misuse it?). | Issue forms in `.github/ISSUE_TEMPLATE/` |
| 2 | **Design** | Agree on the approach in the issue. | Update the STRIDE threat model if there is a new data flow, service or stored data. | `docs/THREAT_MODEL.md` |
| 3 | **Implement** | Code on a `feature/*` branch. | Secure coding rules (below). Lint and format locally. No secrets in code. | `npm run lint`, `.editorconfig`, `.gitignore` |
| 4 | **Verify** | Open a PR into `stage`. | CI lints and runs `npm audit`. CodeQL scans for vulnerabilities. A reviewer works through the PR security checklist. | `.github/workflows/ci.yml`, `codeql.yml`, `pull_request_template.md` |
| 5 | **Release** | When `stage` is ready, open a PR `stage → main`, then tag `vX.Y.Z`. | Hardened build (Electron fuses, asar integrity). Code-sign installers (planned). Update `CHANGELOG.md`. | `forge.config.mjs`, `CHANGELOG.md` |
| 6 | **Operate / maintain** | Users run the app; bugs are reported. | Dependabot keeps dependencies patched (PRs into `stage`). Vulnerabilities are reported privately and fixed per `SECURITY.md`. | `.github/dependabot.yml`, `SECURITY.md` |

## 3. Secure coding rules

1. **Show text, never HTML.** Use React's normal rendering or `textContent`. Never `innerHTML` or `dangerouslySetInnerHTML` with data from users or the internet.
2. **Renderer is untrusted.** Keep `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. The preload exposes small, named functions only.
3. **Validate at the boundary.** Every IPC message, API response and saved setting is checked for type and range before use.
4. **HTTPS only, and listed.** Every new external host goes in `THREAT_MODEL.md` and the CSP.
5. **No secrets in the repo.** Keys and certificates stay out (see `.gitignore`). If one is committed by mistake, rotate it; deleting the commit is not enough.
6. **No inline scripts or styles in `index.html`**, so a strict Content-Security-Policy keeps working.
7. **Least privilege everywhere**: GitHub Actions tokens are read-only unless a job needs more; the app asks the OS only for permissions it uses.
8. **Never claim security you don't enforce** in the UI.

## 4. Versioning

[Semantic Versioning](https://semver.org): `MAJOR.MINOR.PATCH`. Commit messages follow [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `docs:`, `chore:`, `security:`), which makes the changelog easy to write.
