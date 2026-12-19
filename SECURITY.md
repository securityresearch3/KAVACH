# Security policy

Kavach is a security tool, and we take reports seriously. Thank you for helping keep its users safe.

## Supported versions

| Version | Supported |
| --- | --- |
| Latest release on `main` | ✅ |
| Older releases | ❌ Please upgrade |

## Reporting a vulnerability

**Please do not open a public issue, discussion or pull request for a vulnerability.**

Report it privately through GitHub:

1. Go to the repository's **Security** tab.
2. Click **Report a vulnerability**.
3. Describe the issue, how to reproduce it, and its impact. A proof of concept helps.

> Maintainers: enable this under **Settings → Code security → Private vulnerability reporting**.

## What happens next

| Step | Target time |
| --- | --- |
| We acknowledge your report | within 3 days |
| We confirm the issue and agree on severity | within 7 days |
| Fix released for High / Critical issues | within 30 days |
| Public advisory (with credit, if you want it) | after the fix ships |

We follow coordinated disclosure: please give us a reasonable chance to fix the issue before you share details publicly.

## Scope

In scope: the Kavach app code in this repository, its build configuration, and its GitHub workflows.

Out of scope: OpenStreetMap, Overpass, Nominatim or tile servers themselves; attacks that need admin/root access to the user's machine; social engineering; denial of service against public third-party services.

## Known limitations

Known, already-documented weaknesses are tracked in [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md). For example, the sign-in screen does not yet verify credentials (finding S-1). You don't need to report those, but ideas for fixing them are very welcome as normal issues.

## Safe harbour

We will not take legal action against anyone who researches in good faith, stays within this policy, avoids harming users or their data, and reports privately.
