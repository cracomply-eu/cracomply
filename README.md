# CRAComply

Free browser tool that helps small software companies prepare for the EU Cyber Resilience Act, [Regulation (EU) 2024/2847](https://eur-lex.europa.eu/eli/reg/2024/2847/oj).

**[Open the tool](https://cracomply.pages.dev/)** · [Guides](https://cracomply.pages.dev/guides/) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [MIT licence](LICENSE)

![CRAComply](public/og.png)

Current version: `v5.25`. Available in English, Spanish, German, French, Italian and Dutch.

## What it does

- Reads your dependency files or SBOM in the browser and lists the components.
- Looks up known vulnerabilities in [OSV.dev](https://osv.dev), marks the ones in the CISA KEV catalogue and shows the EPSS probability.
- Suggests which version to upgrade to and checks that version against OSV.dev too.
- Exports a CycloneDX 1.6 SBOM.
- Helps you find the product class, go through Annex I and work out the Article 14 deadlines.

It does not certify compliance, replace legal advice or send notifications to any authority.

## Dates to know

| Date | What applies |
|---|---|
| 11 September 2026 | Article 14: report actively exploited vulnerabilities and severe incidents, with an early warning within 24 hours |
| 11 December 2027 | The rest of the regulation: essential requirements, technical documentation, EU declaration of conformity and CE marking |

Micro and small companies are covered too. Article 64(10) only spares them the fines for missing the 24-hour deadline.

## Files it reads

| | Formats | Notes |
|---|---|---|
| **Input manifests parsed (37 formats)** | `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `bun.lock`, `deno.lock`, `package.json`, `requirements.txt`, `poetry.lock`, `uv.lock`, `pdm.lock`, `pylock.toml`, `Pipfile.lock`, `go.mod`, `Cargo.lock`, `composer.lock`, `pom.xml`, `gradle.lockfile`, `packages.lock.json`, `.csproj`, `packages.config`, `Directory.Packages.props`, `Gemfile.lock`, `pubspec.lock`, `mix.lock`, `Package.resolved`, `renv.lock`, `libs.versions.toml`, `conan.lock`, `conanfile.txt`, `conanfile.py`, `vcpkg.json`, `vcpkg status`, `.deps.json`, plus **CycloneDX** (JSON and XML), **SPDX** (2.x in JSON and tag-value, 3.0 in JSON-LD) and the package lists of **Syft** and **Trivy** (JSON) | Maven and MSBuild properties and Go `replace` are resolved. `.fsproj` and `.vbproj` work like `.csproj`. |

A version range such as `^2.0.0` is listed, but the tool does not guess which version you ship: it marks the result as partial. Upload the lock file to get a complete one. `pyproject.toml` is **not** currently supported.

## Free tool and Pro Kit

| | Free | Pro Kit (€39, one payment per company) |
|---|---|---|
| Scan and CycloneDX 1.6 SBOM | Yes | Yes |
| OpenVEX, CSV and PDF report | Sample | Yes |
| Annex VII, Annex V, Article 14 and `SECURITY.md` documents | Sample | Word, Excel, Markdown and print |
| Works without a connection | The page needs to load first | Yes, from a local file |
| Command line for your pipeline | No | Yes |

The Pro Kit is sold through Polar.sh. Its source is not in this repository.

## Your data

- Your files are read in the browser and are not uploaded.
- By default, package names, ecosystems and versions are sent to `api.osv.dev`, and the CVE identifiers found to `api.first.org`. If you press “Check packages” to see whether they are still maintained, their names also go to `api.deps.dev`. The tool cannot tell a private package name from a public one: list yours under “Private packages” (for example `@acme/*`) and they are not sent. The scan then counts them as not checked.
- With **Strictly Local** mode on, nothing from your files is sent. You still get the inventory and the SBOM, and vulnerabilities are shown as not evaluated.

Details in the [privacy policy](https://cracomply.pages.dev/privacy).

## Run it on your computer

```bash
python scripts/serve_public.py 8080
```

Then open `http://localhost:8080`. There is nothing to install or build.

```bash
python -B tests/net_isolation.py tests.test_public_distribution
```

runs the tests of the published files. They need Python 3.12 and Node.js.

## Repository

| Path | Contents |
|---|---|
| `public/` | The site, as it is deployed on Cloudflare Pages |
| `content/` | Text of the guides and legal pages |
| `scripts/update_kev_and_seo.py` | Downloads the CISA KEV catalogue and rebuilds the pages. Runs every day on GitHub Actions |
| `scripts/generate_weekly_report.py` | Checks data age, sitemap, feed and links every Monday |

Found a mistake in a guide or a file that is read incorrectly? [Open an issue](https://github.com/cracomply-eu/cracomply/issues). For security problems, follow [SECURITY.md](SECURITY.md).
