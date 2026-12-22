# Security Policy

## Supported Versions

| Version | Status |
|---|---|
| `v5.24` (current `main`) | Supported |
| Older versions | Unsupported |

## Privacy & Data-Handling Guarantees

CRAComply is designed as a client-side static web application with no backend server and no user accounts:

- **Strictly Local Mode (default):** Zero outbound network requests are made from your manifest or SBOM data. Parsing, SHA-256 hashing, license inspection, and CycloneDX 1.6 generation run locally in the browser.
- **Connected Mode (explicit opt-in):** Only package ecosystems, names, and pinned versions from your manifests are queried against `https://api.osv.dev`. Source code and proprietary files are never uploaded to CRAComply infrastructure.
- **Content Security Policy:** Deployed on Cloudflare Pages with strict CSP (`public/_headers`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and zero third-party ad trackers or external font hosts.

## Reporting a Vulnerability

If you discover a security issue in the public web application, parser logic, or repository workflows:

1. **Preferred:** Open a private report via [GitHub Security Advisories](https://github.com/Chausillo/cracomply/security/advisories/new).
2. **Alternative:** Open an issue in this repository without disclosing sensitive exploit details until confirmed.

Please include reproduction steps, affected file/version, and expected vs. observed behavior. Reports are reviewed on a best-effort basis and verified with regression tests before deployment.
