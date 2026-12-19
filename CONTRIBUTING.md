# Contributing to Kavach

Thanks for helping! This guide gets you from zero to a merged pull request.

## 1. Set up

```bash
git clone https://github.com/<your-github-account>/kavach.git
cd kavach
nvm use            # optional: switches to the Node version in .nvmrc
npm install
npm start
```

## 2. How code moves

```
feature/your-change  ──PR (1 approval)──▶  stage  ──release PR (1 approval)──▶  main
```

- **Never** push to `stage` or `main` directly. GitHub blocks it.
- Always branch from the latest `stage`:
  ```bash
  git switch stage && git pull
  git switch -c feature/short-description
  ```
- Branch names: `feature/…`, `fix/…`, `docs/…`, `chore/…`, `security/…`
- You can't approve your own pull request, and if you push new commits after an approval, it needs approving again.

## 3. Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org):

```
feat: add RTO offices to the government offices card
fix: keep PIN search radius within 40 km
docs: explain the kavach:signin event
security: validate saved radius from localStorage
```

## 4. Before you open a pull request

```bash
npm run check      # lint + format check + dependency audit
npm start          # make sure the app still runs
```

Then open the PR **into `stage`** and fill in the template, including the security checklist.

## 5. Code style and security rules

- Formatting is automatic: `npm run lint:fix`.
- Comment the *why*, not only the *what*. New modules start with a short header explaining their job and any security notes.
- Follow the secure coding rules in [docs/SDLC.md](docs/SDLC.md#3-secure-coding-rules). The big ones:
  - Show data as text; never `innerHTML` / `dangerouslySetInnerHTML` with outside data.
  - Don't weaken Electron's `contextIsolation`, `sandbox` or `nodeIntegration` settings.
  - New network hosts must be HTTPS and listed in [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md).
  - No secrets, keys or personal data in commits.
- If your change adds a data flow, an external service or stored data, update the threat model in the same PR.

## 6. Reviewing

Reviewers check that the change works, is readable, and passes the security checklist. Leave clear comments; the author resolves every conversation before merging.

## 7. Releasing (maintainers)

1. Open a PR from `stage` into `main`, titled `release: vX.Y.Z`.
2. Update `CHANGELOG.md` and the version in `package.json`.
3. After approval and merge, tag the release: `git tag vX.Y.Z && git push --tags`.
4. Create a GitHub Release with the installers and their SHA-256 checksums.

## Reporting bugs and security issues

- Bugs and ideas: [open an issue](../../issues/new/choose).
- Vulnerabilities: privately, as described in [SECURITY.md](SECURITY.md).
