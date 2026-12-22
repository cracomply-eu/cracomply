# CRAComply — Free EU Cyber Resilience Act (CRA) SBOM & Article 14 Scanner

**Live App:** [cracomply.pages.dev](https://cracomply.pages.dev/) · **Security:** [SECURITY.md](SECURITY.md) · **Changelog:** [CHANGELOG.md](CHANGELOG.md) · **License:** [MIT](LICENSE)

**CRAComply** (current version defined in `VERSION`: `v5.24`) is a privacy-first web application built to help software SMEs, agencies, and indie makers prepare technical diagnostics for the **EU Cyber Resilience Act (Regulation (EU) 2024/2847)**.

- **Active since Sept 11, 2026:** Mandatory 24-hour early warning to ENISA for actively exploited vulnerabilities and severe incidents (Article 14).
- **Full application Dec 11, 2027:** Mandatory machine-readable SBOM, Annex VII Technical Documentation, and CE Marking — **with no micro-enterprise exemption**.
- **Disclaimer:** CRAComply is a technical preparation and documentation aid. It does not issue legal certifications, automate electronic signatures, or submit official ENISA notifications.

## Supported Input Formats vs. Exports (Verified Executable Matrix)

| Capability | Formats | Notes |
|---|---|---|
| **Input manifests parsed (10 formats)** | `package-lock.json`, `package.json`, `requirements.txt`, `poetry.lock`, `go.mod` (including `replace` resolution), `Cargo.lock`, `composer.lock`, `pom.xml` (with property resolution), `Gemfile.lock`, plus **CycloneDX 1.6 JSON** and **SPDX 2.3 JSON** (read-only) | Unpinned version ranges (`^2.0.0`, `>=1.2`, `1.*`, unresolved Maven properties, local Go `replace`) are inventoried without guessing exact versions and mark coverage partial. `yarn.lock` and `pyproject.toml` are **not** currently supported. |
| **Free Web exports** | **CycloneDX 1.6 SBOM JSON** + **Free → Pro Diagnostic Handoff JSON** (`cracomply-free-handoff-v1`) | OpenVEX v0.2, Executive PDF, and Annex VII/V are available as **interactive previews / 1-page sample** in the free tier; full editable exports are in the Pro Kit. |
| **Pro Kit exports (€39 one-time)** | **Word (`.docx`)**, **4-Sheet Excel (`.xlsx`)**, **Pro Compliance CSV**, **OpenVEX v0.2 JSON**, **Markdown** (Annex VII, 8-point Annex V, Art. 14 Playbook, `SECURITY.md`), **Print/PDF A4**, and **Shareable Project ZIP** | Offline HTML Workstation (`file://`, 0 network calls), 6 languages (`EN/ES/DE/FR/IT/NL`) for workstation/DOCX/XLSX/Annex VII templates; common reference templates and CLI are in English. |

## Free Web App vs. Commercial Pro Kit
- **Free Web App (`public/`):** Browser-based scanner supporting the 10 executable manifest/SBOM formats above, CycloneDX 1.6 SBOM export, CISA KEV Art. 14 watchlist, CRA classifier, Annex I checklist diagnostic, local CRA assistant in **6 languages (EN, ES, DE, FR, IT, NL)**, **Strictly Local privacy mode** (0 outbound network requests), and lossless JSON handoff (`cracomply-free-handoff-v1`) to Pro.
- **Commercial Pro Kit (€39 one-time per company, distributed separately via Polar.sh):** Self-contained offline HTML workstation (multi-project, Annex VII, Annex V 8-point declaration, Art. 14 playbook, `SECURITY.md`, DOCX, 4-sheet XLSX, CSV, OpenVEX v0.2, manifest Diff, full history, persistent recovery) plus optional local-first Python CLI & GitHub Action CI (`--offline` default, configurable `--exclude-pattern` / `.cracomply-exclude`). Commercial ZIPs and private Pro build sources are **excluded** from the clean public distribution.

## Offline Mode & Privacy Limitations
- In **Strictly Local** mode, no manifest data leaves your browser. SBOM generation, SHA-256 hashing, and license/inventory analysis work locally, while live OSV.dev vulnerability lookups are explicitly marked as **not evaluated** (no misleading security score is displayed).
- In **Connected** mode, package names, ecosystems, and pinned versions from your manifests are queried against `api.osv.dev` (public/private package names cannot be distinguished automatically from manifest fields alone; use Strictly Local mode or CLI `--exclude-pattern` / `.cracomply-exclude` for internal scopes).
- The public web app includes `manifest.webmanifest`, but does not currently register a Service Worker for offline page reload without network.

## Public Automations & Live Deployment
- **Live Web App:** `https://cracomply.pages.dev/` (deployed via Cloudflare Pages from this clean public repository, including 31 multilingual EU CRA & ecosystem guides and a 32-URL `sitemap.xml`).
- **Active GitHub Actions:** `.github/workflows/daily-update.yml` (strictly validated daily CISA KEV refresh + SEO/sitemap/RSS staging with atomic rollback) and `.github/workflows/weekly-report.yml` (weekly operational health report reading `VERSION`, without requiring `dist/`).
- **Analytics & Indexing:** Cookieless Cloudflare Web Analytics enabled on Cloudflare Pages; `sitemap.xml` submitted to Google Search Console and Bing Webmaster Tools. Optional Pro Kit checkout/delivery is hosted on Polar.sh.

## Quick Local Run (Public Web)
```bash
python -B tests/net_isolation.py tests.test_public_distribution
python -m http.server 8080 --bind 127.0.0.1 --directory public
```
