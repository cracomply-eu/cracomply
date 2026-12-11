# CRAComply — Free EU Cyber Resilience Act (CRA) SBOM & Article 14 Scanner

**CRAComply** is a zero-cost, privacy-first web application and zero-dependency Python CLI built to help software SMEs, agencies, and indie makers comply with the **EU Cyber Resilience Act (Regulation (EU) 2024/2847)**.

- **Active since Sept 11, 2026:** Mandatory 24-hour ENISA reporting for actively exploited vulnerabilities (Article 14).
- **Full deadline Dec 11, 2027:** Mandatory machine-readable SBOM (CycloneDX/SPDX), Technical Documentation (Annex VII), and CE Marking — **with no micro-enterprise exemption**.

## Features
- **100% Client-Side Lockfile Scanner:** Supports `package-lock.json`, `package.json`, `requirements.txt`, `go.mod`, `Cargo.lock`, `composer.lock`, and `CycloneDX JSON`.
- **Live OSV.dev + Daily CISA KEV Cross-Check:** Flags actively exploited vulnerabilities requiring 24h ENISA notification.
- **CycloneDX 1.5 SBOM Generator:** Export audit-ready SBOMs in one click or via CI/CD.
- **Multilingual UI & SEO Guides:** Available in English, Spanish, German, and French.
- **Zero-Cost Cloud Automation:** GitHub Actions updates KEV intelligence, SEO guides, `sitemap.xml`, and `feed.xml` every 24h and auto-deploys to Cloudflare Pages.

## Quick Local Run
```bash
python scripts/update_kev_and_seo.py
python scripts/build_pro_kit.py
python -m unittest discover -s tests -v
python -m http.server 8080 --directory public
```

## CLI Usage
```bash
python scripts/cra_audit_cli.py --path . --out ./cra-evidence --fail-on-kev
```
