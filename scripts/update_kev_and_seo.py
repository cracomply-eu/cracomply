#!/usr/bin/env python3
"""
Automated Daily Pipeline for CRAComply:
1. Fetches live CISA KEV catalog (public domain, no API key).
2. Builds compact `public/data/kev-cra.json` for the web app & tracker.
   (If network fails, safely preserves the existing dataset so production never breaks.)
3. Generates multilingual & ecosystem Programmatic SEO pages in `public/guides/`.
4. Generates `public/sitemap.xml`, `public/robots.txt`, and `public/feed.xml`.
"""
from __future__ import annotations

import datetime
import html
import json
import os
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
DATA_DIR = PUBLIC / "data"
GUIDES_DIR = PUBLIC / "guides"

CISA_KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
SITE_URL = os.environ.get("CRACOMPLY_SITE_URL", "https://cracomply.pages.dev").rstrip("/")
PRO_CHECKOUT_URL = os.environ.get("CRACOMPLY_CHECKOUT_URL", "https://buy.polar.sh/polar_cl_HVaVOdWroJ53R4YvIbep2XioAocwDIyXGFNAI49lPSZ")

GUIDES = [
    {
        "slug": "npm-cra-sbom-compliance",
        "lang": "en",
        "title": "EU CRA Compliance & CycloneDX SBOM Guide for Node.js / npm Projects (2026–2027)",
        "description": "How Node.js and npm software teams generate CRA-compliant CycloneDX 1.5 SBOMs, monitor OSV vulnerabilities, and meet EU Article 14 24-hour ENISA reporting.",
        "ecosystem": "npm",
        "lockfile": "package-lock.json",
        "steps": [
            "Commit a deterministic lockfile (package-lock.json) to every release branch so transitive dependencies are reproducible.",
            "Generate a machine-readable CycloneDX 1.5 SBOM on every release tag and archive it with your CRA Annex VII Technical File.",
            "Cross-check all npm advisories from OSV.dev against actively exploited CVEs (CISA KEV) to trigger CRA Article 14 24h ENISA alerts.",
            "Document your minimum 5-year security support period and maintain a public SECURITY.md vulnerability disclosure channel.",
        ],
    },
    {
        "slug": "python-pypi-cra-sbom-compliance",
        "lang": "en",
        "title": "EU Cyber Resilience Act (CRA) SBOM & Vulnerability Guide for Python / PyPI Teams",
        "description": "Free checklist and automated workflow to scan requirements.txt, generate CycloneDX 1.5 SBOMs, and prepare CRA Annex VII technical files for Python apps.",
        "ecosystem": "PyPI",
        "lockfile": "requirements.txt",
        "steps": [
            "Pin exact package versions in requirements.txt (e.g. requests==2.32.3) so vulnerability scans are auditable.",
            "Run automated OSV.dev batch queries on every CI build to identify known CVEs across transitive Python packages.",
            "Export a CycloneDX 1.5 SBOM JSON artifact per release for EU market surveillance authorities upon reasoned request.",
            "Prepare your Article 14 24h/72h/14d ENISA incident reporting templates before an actively exploited vulnerability hits.",
        ],
    },
    {
        "slug": "go-rust-php-cra-compliance",
        "lang": "en",
        "title": "EU CRA Compliance for Go (go.mod), Rust (Cargo.lock) & PHP (composer.lock)",
        "description": "Generate machine-readable SBOMs and automate EU Cyber Resilience Act vulnerability monitoring for Go, Rust, and PHP software products.",
        "ecosystem": "Go / Rust / PHP",
        "lockfile": "go.mod / Cargo.lock / composer.lock",
        "steps": [
            "Keep go.mod, Cargo.lock, or composer.lock under version control for every shipped release.",
            "Use CRAComply's browser-based scanner or zero-dependency Python CLI to inspect dependencies against OSV.dev + CISA KEV.",
            "Classify your product under CRA Annex III/IV (Default vs Important Class I/II vs Critical) to confirm whether self-assessment applies.",
            "Bundle your Risk Assessment Matrix, EU Declaration of Conformity (Annex V), and SBOM into a versioned Technical Documentation folder.",
        ],
    },
    {
        "slug": "article-14-enisa-24h-reporting",
        "lang": "en",
        "title": "EU CRA Article 14: 24-Hour ENISA Vulnerability Reporting Playbook (Active Since Sept 2026)",
        "description": "Mandatory EU Cyber Resilience Act reporting deadlines: 24h early warning, 72h notification, and 14-day final report to ENISA Single Reporting Platform.",
        "ecosystem": "All Software & IoT",
        "lockfile": "CycloneDX / Lockfiles",
        "steps": [
            "24-Hour Early Warning: Submit initial alert to ENISA SRP and national CSIRT within 24 hours of becoming aware of an actively exploited vulnerability.",
            "72-Hour Vulnerability Notification: Provide general information about the product, nature of the exploit, and initial corrective/mitigating measures.",
            "14-Day Final Report: Deliver root-cause analysis, severity assessment, and remediation details once a security patch is available.",
            "User Notification: Inform impacted users without undue delay with clear remediation steps and workarounds.",
        ],
    },
    {
        "slug": "guia-cra-espana-pymes-software",
        "lang": "es",
        "title": "Guía EU Cyber Resilience Act (CRA) para Pymes de Software en España (2026–2027)",
        "description": "Todo lo que las pymes de software, agencias y desarrolladores independientes deben cumplir bajo el Reglamento (UE) 2024/2847: SBOM, Anexo VII y reporte ENISA 24h.",
        "ecosystem": "Todos los ecosistemas",
        "lockfile": "package-lock.json / requirements.txt / composer.lock",
        "steps": [
            "Verifica que NO existe exención para microempresas en el CRA: cualquier software comercializado en la UE está sujeto a la norma.",
            "Desde el 11 de septiembre de 2026 es obligatorio reportar vulnerabilidades explotadas activamente a ENISA/INCIBE-CERT en menos de 24 horas.",
            "Antes del 11 de diciembre de 2027 debes disponer de SBOM legible por máquina (CycloneDX/SPDX), Expediente Técnico (Anexo VII) y Declaración UE de Conformidad (Anexo V).",
            "Automatiza el escaneo de dependencias con nuestro escáner privado gratuito y descarga el Kit Pro multilingüe para cerrar el expediente en una tarde.",
        ],
    },
    {
        "slug": "cra-leitfaden-kmu-deutschland",
        "lang": "de",
        "title": "EU Cyber Resilience Act (CRA) Leitfaden für Software-KMU & Entwickler (2026–2027)",
        "description": "Praktischer CRA-Compliance-Leitfaden: CycloneDX SBOM, ENISA 24h-Meldepflicht seit Sept. 2026 und Technische Dokumentation (Anhang VII) bis Dez. 2027.",
        "ecosystem": "Alle Ökosysteme",
        "lockfile": "package-lock.json / requirements.txt / go.mod",
        "steps": [
            "Keine KMU-Ausnahme: Auch Kleinstunternehmen müssen den CRA für kommerzielle Softwareprodukte in der EU erfüllen.",
            "Seit dem 11. September 2026 gilt die 24-Stunden-Meldepflicht für aktiv ausgenutzte Schwachstellen über das ENISA-Meldeportal.",
            "Bis zum 11. Dezember 2027 sind maschinenlesbare SBOMs (CycloneDX 1.5), Risikoanalyse und EU-Konformitätserklärung (Anhang V) verpflichtend.",
            "Prüfen Sie Ihre Abhängigkeiten kostenlos im Browser und automatisieren Sie den Nachweis mit dem CRAComply Pro Kit.",
        ],
    },
    {
        "slug": "guide-cra-pme-logiciel-france",
        "lang": "fr",
        "title": "Guide EU Cyber Resilience Act (CRA) pour PME & Éditeurs de Logiciels (2026–2027)",
        "description": "Conformité CRA (Règlement UE 2024/2847) : génération SBOM CycloneDX, notification ENISA 24h et dossier technique Annexe VII sans budget conseil.",
        "ecosystem": "Tous écosystèmes",
        "lockfile": "package-lock.json / requirements.txt / composer.lock",
        "steps": [
            "Aucune exemption TPE/PME : tout logiciel ou produit numérique commercialisé dans l'UE est concerné par le CRA.",
            "Depuis le 11 septembre 2026, les vulnérabilités activement exploitées doivent être signalées à l'ENISA sous 24 heures.",
            "Avant le 11 décembre 2027, préparez votre SBOM CycloneDX 1.5, l'évaluation des risques et la déclaration UE de conformité (Annexe V).",
            "Scannez vos dépendances gratuitement côté client et accélérez votre dossier technique avec le Kit Pro CRAComply.",
        ],
    },
    {
        "slug": "guida-cra-pmi-software-italia",
        "lang": "it",
        "title": "Guida EU Cyber Resilience Act (CRA) per PMI Software e Sviluppatori in Italia (2026–2027)",
        "description": "Conformità CRA (Regolamento UE 2024/2847): SBOM CycloneDX 1.5, notifica ENISA/ACN entro 24 ore e Fascicolo Tecnico Allegato VII.",
        "ecosystem": "Tutti gli ecosistemi",
        "lockfile": "package-lock.json / pom.xml / composer.lock",
        "steps": [
            "Nessuna esenzione per microimprese: qualsiasi software commerciale venduto nell'UE rientra nel CRA.",
            "Dal 11 settembre 2026 è obbligatoria la notifica entro 24 ore a ENISA/CSIRT per vulnerabilità sfruttate attivamente.",
            "Entro l'11 dicembre 2027 servono SBOM CycloneDX/SPDX, valutazione del rischio (Allegato I) e Dichiarazione UE di Conformità (Allegato V).",
            "Usa lo scanner gratuito lato client di CRAComply e scarica il Kit Pro per completare la documentazione in un pomeriggio.",
        ],
    },
    {
        "slug": "cra-gids-mkb-software-nederland",
        "lang": "nl",
        "title": "EU Cyber Resilience Act (CRA) Gids voor MKB Softwarebedrijven (2026–2027)",
        "description": "Praktische CRA-compliance voor software-MKB: CycloneDX 1.5 SBOM, 24-uurs ENISA-meldplicht en Bijlage VII Technische Documentatie.",
        "ecosystem": "Alle ecosystemen",
        "lockfile": "package-lock.json / requirements.txt / go.mod",
        "steps": [
            "Geen vrijstelling voor micro-ondernemingen onder Verordening (EU) 2024/2847.",
            "Sinds 11 september 2026 geldt de 24-uurs meldplicht aan ENISA voor actief uitgebuite kwetsbaarheden (Artikel 14).",
            "Voor 11 december 2027 zijn een machineleesbare SBOM, risicobeoordeling en EU-conformiteitsverklaring verplicht.",
            "Scan uw lockfiles gratis en volledig privé in de browser met CRAComply.",
        ],
    },
    {
        "slug": "java-maven-pom-xml-cra-sbom",
        "lang": "en",
        "title": "EU CRA Compliance & CycloneDX SBOM Guide for Java / Maven (pom.xml) Projects",
        "description": "Scan Maven pom.xml dependencies against OSV.dev and CISA KEV, generate CycloneDX 1.5 SBOMs, and prepare EU CRA Annex VII compliance evidence.",
        "ecosystem": "Java / Maven",
        "lockfile": "pom.xml",
        "steps": [
            "Maintain explicit pinned versions in pom.xml so security audits and SBOM generation remain deterministic.",
            "Drop pom.xml into CRAComply's zero-knowledge browser scanner to detect CVSS Critical/High CVEs and exact patched Maven coordinates.",
            "Export CycloneDX 1.5 SBOM + OpenVEX v0.2 JSON per release artifact.",
            "Automate CI checks with CRAComply GitHub Action to block releases containing actively exploited KEV vulnerabilities.",
        ],
    },
    {
        "slug": "openvex-eu-cra-vulnerability-evidence",
        "lang": "en",
        "title": "OpenVEX & EU Cyber Resilience Act: Proving Non-Exploitable CVEs in Your Technical File",
        "description": "How software SMEs pair CycloneDX 1.5 SBOMs with OpenVEX v0.2 JSON statements to document vulnerability triage for EU CRA Annex I & Annex VII.",
        "ecosystem": "All Software & Containers",
        "lockfile": "CycloneDX / SPDX / Lockfiles",
        "steps": [
            "Generate a machine-readable CycloneDX 1.5 SBOM for every shipped product version.",
            "Export an OpenVEX v0.2 JSON document listing each detected CVE and its exploitability status (affected, not_affected, fixed, under_investigation).",
            "Archive both the SBOM and OpenVEX files together with SHA-256 manifest hashes inside your Annex VII Technical File.",
            "Use CRAComply Pro Kit's offline generator to bundle Annex V, Annex VII, SECURITY.md, and OpenVEX consistently.",
        ],
    },
    {
        "slug": "wordpress-shopify-plugin-cra-compliance",
        "lang": "en",
        "title": "EU Cyber Resilience Act (CRA) for WordPress, Shopify & SaaS Plugin Makers (2026–2027)",
        "description": "Do commercial plugins need EU CRA compliance? Yes — there is no micro-enterprise exemption. Here is the 30-minute SBOM & Annex VII workflow.",
        "ecosystem": "PHP / JS Plugins",
        "lockfile": "composer.lock / package-lock.json",
        "steps": [
            "Commercial plugins, themes, and extensions sold to EU customers fall under Regulation (EU) 2024/2847.",
            "Scan composer.lock and package-lock.json locally with CRAComply to produce your required CycloneDX 1.5 SBOM.",
            "Publish a SECURITY.md disclosure policy and declare your support period clearly on your product documentation.",
            "Keep your Article 14 24-hour ENISA reporting playbook ready for any actively exploited vulnerability.",
        ],
    },
    {
        "slug": "eu-cra-deadlines-penalties-2026-2027",
        "lang": "en",
        "title": "EU Cyber Resilience Act (CRA) Deadlines & Penalties: 2026–2027 Compliance Calendar",
        "description": "Key dates for Regulation (EU) 2024/2847: Sept 11, 2026 (24h ENISA reporting) and Dec 11, 2027 (full CE marking & SBOM), plus fines up to €15M or 2.5% turnover.",
        "ecosystem": "All Digital Products",
        "lockfile": "All 10 supported manifests",
        "steps": [
            "September 11, 2026 (ACTIVE): Mandatory 24h early warning to ENISA for actively exploited vulnerabilities and severe incidents.",
            "December 11, 2027 (FULL ENFORCEMENT): Mandatory Annex I security-by-design, machine-readable SBOM, Annex VII Technical File, and CE marking.",
            "Penalties: Up to €15,000,000 or 2.5% of total worldwide annual turnover for essential cybersecurity non-compliance.",
            "Start today at €0 with CRAComply's browser scanner, then complete your Annex VII file with the €39 Pro Kit.",
        ],
    },
]


def fetch_and_save_kev() -> dict[str, Any]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    target = DATA_DIR / "kev-cra.json"
    try:
        req = urllib.request.Request(CISA_KEV_URL, headers={"User-Agent": "CRAComply-Bot/1.0"})
        with urllib.request.urlopen(req, timeout=25) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        vulns = raw.get("vulnerabilities", [])
        if not vulns:
            raise ValueError("Empty KEV catalog received")
        vulns_sorted = sorted(vulns, key=lambda x: x.get("dateAdded", ""), reverse=True)
        compact = {
            "source": "CISA Known Exploited Vulnerabilities (Public Domain)",
            "catalogVersion": raw.get("catalogVersion", ""),
            "dateReleased": raw.get("dateReleased", ""),
            "updatedAtUtc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "totalCount": len(vulns_sorted),
            "cveIds": [v["cveID"] for v in vulns_sorted if v.get("cveID")],
            "recent": [
                {
                    "cveID": v.get("cveID", ""),
                    "vendorProject": v.get("vendorProject", ""),
                    "product": v.get("product", ""),
                    "vulnerabilityName": v.get("vulnerabilityName", ""),
                    "dateAdded": v.get("dateAdded", ""),
                    "dueDate": v.get("dueDate", ""),
                    "knownRansomwareCampaignUse": v.get("knownRansomwareCampaignUse", "Unknown"),
                    "requiredAction": v.get("requiredAction", ""),
                }
                for v in vulns_sorted[:150]
            ],
        }
        target.write_text(json.dumps(compact, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"[CRAComply] Updated kev-cra.json: {compact['totalCount']} KEV entries (version {compact['catalogVersion']})")
        return compact
    except Exception as exc:
        if target.is_file():
            print(f"[CRAComply] WARNING: Live KEV fetch failed ({exc}); preserving last known good dataset.")
            return json.loads(target.read_text(encoding="utf-8"))
        raise


def build_guides(kev_data: dict[str, Any]) -> list[str]:
    GUIDES_DIR.mkdir(parents=True, exist_ok=True)
    urls: list[str] = [f"{SITE_URL}/"]
    latest_cves = kev_data.get("recent", [])[:5]
    updated = kev_data.get("updatedAtUtc", "")[:10]

    for g in GUIDES:
        steps_html = "\n".join(f"<li>{html.escape(s)}</li>" for s in g["steps"])
        kev_rows = "\n".join(
            f"<tr><td><code>{html.escape(c['cveID'])}</code></td><td>{html.escape(c['vendorProject'])} — {html.escape(c['product'])}</td><td>{html.escape(c['dateAdded'])}</td></tr>"
            for c in latest_cves
        )
        page_url = f"{SITE_URL}/guides/{g['slug']}.html"
        urls.append(page_url)
        json_ld = json.dumps(
            {
                "@context": "https://schema.org",
                "@type": "TechArticle",
                "headline": g["title"],
                "description": g["description"],
                "dateModified": updated,
                "inLanguage": g["lang"],
                "author": {"@type": "Organization", "name": "CRAComply"},
                "url": page_url,
            },
            ensure_ascii=False,
        )
        content = f"""<!DOCTYPE html>
<html lang="{g['lang']}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(g['title'])} | CRAComply</title>
  <meta name="description" content="{html.escape(g['description'])}">
  <link rel="canonical" href="{page_url}">
  <link rel="stylesheet" href="../styles.css">
  <script type="application/ld+json">{json_ld}</script>
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <a class="brand" href="../index.html">CRAComply<span>EU 2024/2847</span></a>
      <nav class="nav">
        <a href="../index.html#scanner">Free SBOM Scanner</a>
        <a href="../index.html#classifier">CRA Classifier</a>
        <a href="../index.html#kev-tracker">Art. 14 KEV Tracker</a>
        <a class="btn btn-sm btn-primary" href="../index.html#pro-kit">Pro Kit — €39</a>
      </nav>
    </div>
  </header>
  <main class="container guide-article">
    <p class="eyebrow">Ecosystem: {html.escape(g['ecosystem'])} · Lockfile: <code>{html.escape(g['lockfile'])}</code> · Updated: {updated}</p>
    <h1>{html.escape(g['title'])}</h1>
    <p class="lead">{html.escape(g['description'])}</p>
    <div class="card">
      <h2>Actionable CRA Compliance Steps</h2>
      <ol class="guide-steps">{steps_html}</ol>
      <div class="cta-row">
        <a class="btn btn-primary" href="../index.html#scanner">Run Free Client-Side SBOM Scan Now</a>
        <a class="btn btn-outline" href="{PRO_CHECKOUT_URL}">Download CRA Pro Kit (€39 One-Time)</a>
      </div>
    </div>
    <div class="card">
      <h2>Latest Actively Exploited CVEs (CRA Art. 14 24h ENISA Watchlist)</h2>
      <p class="muted">Automatically refreshed daily from CISA KEV ({kev_data.get('totalCount', 0)} tracked vulnerabilities).</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>CVE ID</th><th>Vendor &amp; Product</th><th>Date Added</th></tr></thead>
          <tbody>{kev_rows}</tbody>
        </table>
      </div>
    </div>
  </main>
  <footer class="footer">
    <div class="container">
      <p>CRAComply · Automated EU Cyber Resilience Act Toolkit · <a href="../index.html">Back to Scanner</a> · <a href="../feed.xml">RSS Feed</a></p>
    </div>
  </footer>
</body>
</html>
"""
        (GUIDES_DIR / f"{g['slug']}.html").write_text(content, encoding="utf-8")
    print(f"[CRAComply] Generated {len(GUIDES)} programmatic SEO guide pages.")
    return urls


def build_sitemap_robots_rss(urls: list[str], kev_data: dict[str, Any]) -> None:
    today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    url_entries = "\n".join(
        f"  <url><loc>{u}</loc><lastmod>{today}</lastmod><changefreq>daily</changefreq></url>"
        for u in urls
    )
    sitemap = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{url_entries}
</urlset>
"""
    (PUBLIC / "sitemap.xml").write_text(sitemap, encoding="utf-8")
    (PUBLIC / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n", encoding="utf-8")

    items = []
    for c in kev_data.get("recent", [])[:25]:
        title = html.escape(f"[CRA Art. 14 Watch] {c['cveID']} — {c['vendorProject']} {c['product']}")
        desc = html.escape(f"{c['vulnerabilityName']}. Required action: {c['requiredAction']}")
        items.append(
            f"    <item><title>{title}</title><link>{SITE_URL}/#kev-tracker</link><guid>{c['cveID']}</guid><description>{desc}</description></item>"
        )
    rss = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>CRAComply — EU CRA Article 14 Actively Exploited Vulnerabilities Feed</title>
    <link>{SITE_URL}/</link>
    <description>Daily automated watchlist of actively exploited vulnerabilities relevant to EU Cyber Resilience Act 24-hour ENISA reporting.</description>
    <lastBuildDate>{datetime.datetime.now(datetime.timezone.utc).strftime("%a, %d %b %Y %H:%M:%S +0000")}</lastBuildDate>
{chr(10).join(items)}
  </channel>
</rss>
"""
    (PUBLIC / "feed.xml").write_text(rss, encoding="utf-8")
    print("[CRAComply] Generated sitemap.xml, robots.txt, and feed.xml.")


def main() -> int:
    kev = fetch_and_save_kev()
    urls = build_guides(kev)
    build_sitemap_robots_rss(urls, kev)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
