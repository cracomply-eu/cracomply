# Security policy

## Reporting a vulnerability

Please report security problems in private through [GitHub Security Advisories](https://github.com/cracomply-eu/cracomply/security/advisories/new). Do not put exploit details in a public issue.

Include the steps to reproduce the problem, the file or page affected and what you expected to happen. There is no bug bounty and no guaranteed response time.

## Supported versions

| Version | Security fixes |
|---|---|
| `v5.25`, the one on the live site | Yes |
| Earlier versions | No |

## What the tool does with your data

CRAComply is a static site. It has no server of its own and no user accounts.

- **Connected Mode (default):** package ecosystems, names and versions are sent to `https://api.osv.dev`, and the CVE identifiers found to `https://api.first.org`. The optional maintenance check, only when pressed, sends package names to `https://api.deps.dev`. Your files are not uploaded. Names listed under “Private packages” are not sent and the scan reports them as not checked.
- **Strictly Local Mode:** nothing from your files leaves the browser. Reading, hashing and the CycloneDX export work locally, and vulnerabilities are shown as not evaluated. The switch is in the scanner and the browser remembers it.

The site is served with a Content Security Policy, `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff`. It loads no advertising and no external fonts. See `public/_headers`.
