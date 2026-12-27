# Changelog

All notable changes to the public CRAComply web application are documented in this file.

## [5.27] — 2026-12-27

### Changed
- The Pro Kit command-line tool writes its report, its messages and its daily notice in six languages. Its options, its help and its JSON files stay in English.

## [5.26] — 2026-12-26

### Changed
- The Pro Kit licence says that it covers one company or one self-employed professional, in six languages.
- The price card and the legal notice say that VAT is included in the EU, and the privacy policy names the email provider.

## [5.25] — 2026-12-23

### Added
- More files are read: `yarn.lock`, `pnpm-lock.yaml`, `bun.lock`, `uv.lock`, `pdm.lock`, `Pipfile.lock`, Gradle, .NET, Dart, Elixir and Swift lock files, CycloneDX XML and SPDX tag-value.
- An upgrade plan that checks each suggested version against OSV.dev before showing it.
- Legal notice and privacy policy in six languages, a 404 page and `security.txt`. The legal notice shows the owner's details on request.
- The SBOM keeps the licence and the SHA-512 hash found in npm lock files, and lists as direct only the dependencies the file declares as such.
- A calendar file (.ics) with the dates of the regulation, in six languages.
- A list of private package names that are never sent to OSV.dev. The scan counts them as not checked.
- A free PDF sample in six languages. It and the demo now show what the Pro Kit really produces for a fictional product.

### Changed
- The guides were rewritten against the text published in the Official Journal. There are now 22: ten short pages about single ecosystems became one, and their old addresses redirect to it.
- The Article 14 pages describe the obligation as in force since 11 September 2026.
- Long upgrade plans are shown 20 packages at a time.
- Keyboard and screen-reader use: a skip link, dialogs that keep and return the focus, and a spoken scan result.
- The page no longer allows inline scripts other than one identified by its hash.
- The PDF sample button opens the fictional sample document.
- An imported backup can be undone, and a damaged one is rejected with a reason.
- The repositories moved to the `cracomply-eu` account on GitHub. Old repository links redirect.

### Fixed
- Several version comparisons that matched or missed vulnerabilities, including pre-releases, Maven and Debian versions.
- Daily data updates are now deployed. They were committed with a marker that made Cloudflare Pages skip them.
- Text that stayed in English, or in the previous language, after switching.
- Low contrast in the light theme, including the selected filter, which could not be read.
- When a GitHub lookup fails, the message says which earlier scan the results on screen belong to, and it stays after changing language.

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
