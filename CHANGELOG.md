# Changelog

All notable changes to the public CRAComply web application are documented in this file.

## [5.24] — 2026-12-21

### Added
- **Client-side SBOM & vulnerability workstation** supporting 10 executable manifest and SBOM formats (`package-lock.json`, `package.json`, `requirements.txt`, `poetry.lock`, `go.mod` with `replace` resolution, `Cargo.lock`, `composer.lock`, `pom.xml` with property resolution, `Gemfile.lock`, plus CycloneDX 1.6 and SPDX 2.3 read-only).
- **Strictly Local privacy mode** (zero outbound requests) alongside opt-in Connected mode (`api.osv.dev` + daily synced CISA KEV catalog).
- **Explicit coverage reporting:** unpinned version ranges and non-evaluable components are inventoried honestly and mark coverage partial rather than producing misleading clean scores.
- **Interactive CRA readiness tools** in 6 EU languages (`EN`, `ES`, `DE`, `FR`, `IT`, `NL`): Article 14 ENISA 24h/72h/14d deadline calculator, Article 64 statutory fine cap reference, Annex I checklist with progress ring, Annex V preview, SVG visual risk/license charts, `Ctrl+K` command palette, and portable local session export/restore (`.json`).
- **31 multilingual EU CRA & ecosystem guides** with reciprocal `hreflang` clusters, 32-URL `sitemap.xml`, RSS `feed.xml`, and zero orphan pages.
- **Autonomous daily & weekly GitHub Actions** with strict CISA KEV schema/freshness validation, atomic staging, and rollback on failure.

### Security & Hardening
- Strict `Content-Security-Policy` in `public/_headers` with cookieless Cloudflare Web Analytics support and zero third-party trackers or external fonts.
- Content-hashed asset URLs (`?v=<sha256[:8]>`) verified by automated release gates.
