#!/usr/bin/env python3
"""
Automated Daily Pipeline for CRAComply (Hardened Phase 2.1):
1. Strict temporal & structural validation of CISA KEV:
   - Rejects future dateReleased beyond clock-skew tolerance (MAX_FUTURE_SKEW_SECONDS = 300s).
   - Validates YYYY.MM.DD catalogVersion coherence against dateReleased.
   - Rejects dateAdded > dateReleased + 1 day.
   - Safely recovers if a previous catalog on disk was already contaminated by a future date,
     without disabling rollback protection for legitimate catalogs.
2. Operational vs. Public separation:
   - Operational status & lock live in reports/ops/ (OUTSIDE public/, never served by Cloudflare).
3. Self-healing artifact integrity on unchanged catalog:
   - Verifies exact 13 guides, sitemap.xml, robots.txt, feed.xml against rendered expected content,
     repairs ONLY missing/corrupt/outdated/rogue files without rewriting already-valid files.
4. Monotonic operational sync history:
   - Tracks catalogDateReleased, lastDownloadSuccessUtc, lastSuccessfulCheckUtc (lastSuccessfulSyncUtc),
     lastContentChangeUtc, lastAttemptAtUtc, lastErrorAtUtc, consecutiveFailures, lastResult, recoveryState.
   - Uses a single coherent clock per run; failures NEVER regress lastSuccessfulSyncUtc.
5. Safe orphan lock recovery:
   - JSON lockfile {pid, host, createdAtUtc}. Never steals a lock owned by a live active process;
     safely recovers corrupt/incomplete or dead-PID orphan locks.

Exit codes:
  0 — Updated, unchanged, or repaired cleanly with non-critical catalog age (<= 7 days)
  2 — Fetch/network/HTTP/JSON error (previous valid catalog preserved)
  3 — Validation/temporal/generation error (previous valid catalog preserved)
  4 — Fatal error: no valid previous catalog available (or previous corrupt)
  5 — Write/rollback/active-lock error (previous valid catalog preserved)
  6 — Catalog is critically stale (> 7 days)
"""
from __future__ import annotations

import ctypes
import datetime
import html
import json
import os
import re
import socket
import tempfile
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
DATA_DIR = PUBLIC / "data"
GUIDES_DIR = PUBLIC / "guides"
OPS_DIR = ROOT / "reports" / "ops"

CISA_KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
SITE_URL = os.environ.get("CRACOMPLY_SITE_URL", "https://cracomply.pages.dev").rstrip("/")
PRO_CHECKOUT_URL = os.environ.get(
    "CRACOMPLY_CHECKOUT_URL",
    "https://buy.polar.sh/polar_cl_HVaVOdWroJ53R4YvIbep2XioAocwDIyXGFNAI49lPSZ",
)

CVE_RE = re.compile(r"^CVE-\d{4}-\d{4,}$")
DATE_YMD_RE = re.compile(r"^(\d{4})-(\d{2})-(\d{2})$")
VER_YMD_RE = re.compile(r"^(\d{4})\.(\d{2})\.(\d{2})$")
ISO_DT_RE = re.compile(r"^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2}))?$")
MOJIBAKE_RE = re.compile(r"Ã[\x80-\xbf]|â€[œ”˜™—–]|â‚¬|Â[¡¿®©°·]")

# Temporal & staleness policy constants
MAX_FUTURE_SKEW_SECONDS = 300.0      # 5 minutes tolerance for minor clock skew
STALE_WARN_HOURS = 48.0              # > 48h -> stale_warning
STALE_CRITICAL_HOURS = 168.0         # > 7 days -> stale_critical (exit 6)
MAX_ALLOWED_DROP_RATIO = 0.20        # Reject >20% sudden drop when prev >= 10 entries
STALE_CROSS_HOST_LOCK_SECONDS = 3600.0

GUIDES = [
    {
        "slug": "npm-cra-sbom-compliance",
        "lang": "en",
        "title": "EU CRA Compliance & CycloneDX SBOM Guide for Node.js / npm Projects (2026–2027)",
        "description": "How Node.js and npm software teams generate CRA-compliant CycloneDX 1.6 SBOMs, monitor OSV vulnerabilities, and meet EU Article 14 24-hour ENISA reporting.",
        "ecosystem": "npm",
        "lockfile": "package-lock.json",
        "steps": [
            "Commit a deterministic lockfile (package-lock.json) to every release branch so transitive dependencies are reproducible.",
            "Generate a machine-readable CycloneDX 1.6 SBOM on every release tag and archive it with your CRA Annex VII Technical File.",
            "Cross-check all npm advisories from OSV.dev against actively exploited CVEs (CISA KEV) to trigger CRA Article 14 24h ENISA alerts.",
            "Document your minimum 5-year security support period and maintain a public SECURITY.md vulnerability disclosure channel.",
        ],
    },
    {
        "slug": "python-pypi-cra-sbom-compliance",
        "lang": "en",
        "title": "EU Cyber Resilience Act (CRA) SBOM & Vulnerability Guide for Python / PyPI Teams",
        "description": "Free checklist and automated workflow to scan requirements.txt, generate CycloneDX 1.6 SBOMs, and prepare CRA Annex VII technical files for Python apps.",
        "ecosystem": "PyPI",
        "lockfile": "requirements.txt",
        "steps": [
            "Pin exact package versions in requirements.txt (e.g. requests==2.32.3) so vulnerability scans are auditable.",
            "Run automated OSV.dev batch queries on every CI build to identify known CVEs across transitive Python packages.",
            "Export a CycloneDX 1.6 SBOM JSON artifact per release for EU market surveillance authorities upon reasoned request.",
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
            "Automatiza el escaneo de dependencias con el escáner privado gratuito en el navegador, exporta el traspaso JSON y prepara los borradores del expediente técnico en el Kit Pro offline (39 €).",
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
            "Bis zum 11. Dezember 2027 sind maschinenlesbare SBOMs (CycloneDX 1.6), Risikoanalyse und EU-Konformitätserklärung (Anhang V) verpflichtend.",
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
            "Avant le 11 décembre 2027, préparez votre SBOM CycloneDX 1.6, l'évaluation des risques et la déclaration UE de conformité (Annexe V).",
            "Scannez vos dépendances gratuitement côté client et accélérez votre dossier technique avec le Kit Pro CRAComply.",
        ],
    },
    {
        "slug": "guida-cra-pmi-software-italia",
        "lang": "it",
        "title": "Guida EU Cyber Resilience Act (CRA) per PMI Software e Sviluppatori in Italia (2026–2027)",
        "description": "Conformità CRA (Regolamento UE 2024/2847): SBOM CycloneDX 1.6, notifica ENISA/ACN entro 24 ore e Fascicolo Tecnico Allegato VII.",
        "ecosystem": "Tutti gli ecosistemi",
        "lockfile": "package-lock.json / pom.xml / composer.lock",
        "steps": [
            "Nessuna esenzione per microimprese: qualsiasi software commerciale venduto nell'UE rientra nel CRA.",
            "Dal 11 settembre 2026 è obbligatoria la notifica entro 24 ore a ENISA/CSIRT per vulnerabilità sfruttate attivamente.",
            "Entro l'11 dicembre 2027 servono SBOM CycloneDX/SPDX, valutazione del rischio (Allegato I) e Dichiarazione UE di Conformità (Allegato V).",
            "Usa lo scanner gratuito lato client di CRAComply, esporta il passaggio JSON e prepara le bozze del fascicolo tecnico nel Kit Pro offline (39 €).",
        ],
    },
    {
        "slug": "cra-gids-mkb-software-nederland",
        "lang": "nl",
        "title": "EU Cyber Resilience Act (CRA) Gids voor MKB Softwarebedrijven (2026–2027)",
        "description": "Praktische CRA-compliance voor software-MKB: CycloneDX 1.6 SBOM, 24-uurs ENISA-meldplicht en Bijlage VII Technische Documentatie.",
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
        "description": "Scan Maven pom.xml dependencies against OSV.dev and CISA KEV, generate CycloneDX 1.6 SBOMs, and prepare EU CRA Annex VII compliance evidence.",
        "ecosystem": "Java / Maven",
        "lockfile": "pom.xml",
        "steps": [
            "Maintain explicit pinned versions in pom.xml so security audits and SBOM generation remain deterministic.",
            "Drop pom.xml into CRAComply's zero-knowledge browser scanner to detect CVSS Critical/High CVEs and candidate patched Maven coordinates.",
            "Export a free CycloneDX 1.6 SBOM + diagnostic handoff JSON, then generate full OpenVEX v0.2 statements in the offline Pro Kit.",
            "Automate CI checks with CRAComply GitHub Action to block releases containing actively exploited KEV vulnerabilities.",
        ],
    },
    {
        "slug": "openvex-eu-cra-vulnerability-evidence",
        "lang": "en",
        "title": "OpenVEX & EU Cyber Resilience Act: Proving Non-Exploitable CVEs in Your Technical File",
        "description": "How software SMEs pair CycloneDX 1.6 SBOMs with OpenVEX v0.2 JSON statements to document vulnerability triage for EU CRA Annex I & Annex VII.",
        "ecosystem": "All Software & Containers",
        "lockfile": "CycloneDX / SPDX / Lockfiles",
        "steps": [
            "Generate a machine-readable CycloneDX 1.6 SBOM for every shipped product version.",
            "Export an OpenVEX v0.2 JSON document listing each detected CVE and its exploitability status (affected, not_affected, fixed, under_investigation).",
            "Archive both the SBOM and OpenVEX files together with SHA-256 manifest hashes inside your Annex VII Technical File.",
            "Use CRAComply Pro Kit's offline generator to bundle Annex V, Annex VII, SECURITY.md, and OpenVEX consistently.",
        ],
    },
    {
        "slug": "wordpress-shopify-plugin-cra-compliance",
        "lang": "en",
        "title": "EU Cyber Resilience Act (CRA) for WordPress, Shopify & SaaS Plugin Makers (2026–2027)",
        "description": "Do commercial plugins need EU CRA compliance? Yes — there is no micro-enterprise exemption. Practical CycloneDX 1.6 SBOM & Annex VII preparation workflow.",
        "ecosystem": "PHP / JS Plugins",
        "lockfile": "composer.lock / package-lock.json",
        "steps": [
            "Commercial plugins, themes, and extensions sold to EU customers fall under Regulation (EU) 2024/2847.",
            "Scan composer.lock and package-lock.json locally with CRAComply to produce your required CycloneDX 1.6 SBOM.",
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
    {
        "slug": "cra-annex-vii-technical-documentation-checklist",
        "lang": "en",
        "title": "EU CRA Annex VII Technical Documentation Checklist & Template Guide (2026–2027)",
        "description": "What must be inside your EU Cyber Resilience Act Annex VII Technical File: product architecture, risk assessment, SBOM, support period, and 10-year retention.",
        "ecosystem": "All Digital Products",
        "lockfile": "CycloneDX 1.6 / Lockfiles",
        "steps": [
            "Document the product's intended purpose, software versions affecting compliance, and architecture data flows (Annex VII point 1).",
            "Maintain a documented Cybersecurity Risk Assessment mapping threats to Annex I essential requirements (Annex VII point 3).",
            "Record your declared security support period (minimum 5 years under Art. 13(8), unless expected product lifetime is shorter) and 10-year update retention.",
            "Archive your machine-readable CycloneDX 1.6 SBOM and vulnerability handling evidence alongside the technical file for market surveillance authorities.",
        ],
    },
    {
        "slug": "anexo-vii-documentacion-tecnica-cra-guia",
        "lang": "es",
        "title": "Anexo VII del CRA: Guía y Plantilla de Documentación Técnica de Software (UE 2024/2847)",
        "description": "Contenido obligatorio del Expediente Técnico del Anexo VII del Cyber Resilience Act: arquitectura, evaluación de riesgos, SBOM CycloneDX, soporte y retención de 10 años.",
        "ecosystem": "Todos los ecosistemas",
        "lockfile": "CycloneDX 1.6 / Manifiestos",
        "steps": [
            "Describe la finalidad prevista del producto, las versiones de software que afectan a la conformidad y el diseño técnico (Anexo VII punto 1).",
            "Incluye la evaluación de riesgos de ciberseguridad vinculada a los requisitos esenciales del Anexo I (Anexo VII punto 3).",
            "Documenta el periodo de soporte de seguridad declarado (mínimo 5 años según Art. 13(8), salvo vida útil esperada inferior) y conserva la documentación 10 años.",
            "Adjunta el inventario SBOM legible por máquina (CycloneDX 1.6) generado en local y el registro de decisiones de cumplimiento.",
        ],
    },
    {
        "slug": "anhang-vii-technische-dokumentation-cra",
        "lang": "de",
        "title": "EU CRA Anhang VII: Technische Dokumentation für Software-Produkte (2026–2027)",
        "description": "Pflichtinhalte der Technischen Dokumentation nach Anhang VII der EU-Verordnung 2024/2847: Risikoanalyse, CycloneDX-SBOM, Support-Zeitraum und 10-Jahres-Aufbewahrung.",
        "ecosystem": "Alle Ökosysteme",
        "lockfile": "CycloneDX 1.6 / Lockfiles",
        "steps": [
            "Dokumentieren Sie Zweckbestimmung, sicherheitsrelevante Softwareversionen und Systemarchitektur (Anhang VII Punkt 1).",
            "Erstellen Sie eine Cybersicherheits-Risikobewertung mit Bezug auf die grundlegenden Anforderungen in Anhang I (Anhang VII Punkt 3).",
            "Legen Sie den Unterstützungszeitraum fest (mindestens 5 Jahre nach Art. 13(8), sofern die erwartete Lebensdauer nicht kürzer ist) und bewahren Sie Nachweise 10 Jahre auf.",
            "Archivieren Sie Ihre maschinenlesbare CycloneDX-1.6-SBOM lokal zusammen mit den technischen Nachweisen.",
        ],
    },
    {
        "slug": "annexe-vii-documentation-technique-cra",
        "lang": "fr",
        "title": "Annexe VII du CRA : Guide du Dossier Technique Logiciel (Règlement UE 2024/2847)",
        "description": "Contenu requis du dossier technique Annexe VII du Cyber Resilience Act : architecture, analyse de risques, SBOM CycloneDX 1.6, période de support et conservation 10 ans.",
        "ecosystem": "Tous écosystèmes",
        "lockfile": "CycloneDX 1.6 / Lockfiles",
        "steps": [
            "Décrivez la finalité prévue du produit, les versions logicielles impactant la conformité et l'architecture technique (Annexe VII point 1).",
            "Formalisez l'évaluation des risques de cybersécurité en lien avec les exigences essentielles de l'Annexe I (Annexe VII point 3).",
            "Déclarez la période de support de sécurité (minimum 5 ans selon l'Art. 13(8), sauf durée de vie attendue plus courte) et conservez le dossier 10 ans.",
            "Archivez votre SBOM CycloneDX 1.6 lisible par machine et vos preuves de gestion des vulnérabilités.",
        ],
    },
    {
        "slug": "allegato-vii-documentazione-tecnica-cra",
        "lang": "it",
        "title": "Allegato VII CRA: Guida al Fascicolo Tecnico Software (Regolamento UE 2024/2847)",
        "description": "Cosa includere nel Fascicolo Tecnico Allegato VII del Cyber Resilience Act: architettura, valutazione dei rischi, SBOM CycloneDX 1.6 e conservazione per 10 anni.",
        "ecosystem": "Tutti gli ecosistemi",
        "lockfile": "CycloneDX 1.6 / Lockfile",
        "steps": [
            "Documenta finalità prevista, versioni software rilevanti per la conformità e architettura del prodotto (Allegato VII punto 1).",
            "Prepara la valutazione dei rischi di cibersicurezza mappata sui requisiti essenziali dell'Allegato I (Allegato VII punto 3).",
            "Dichiara il periodo di supporto di sicurezza (minimo 5 anni ai sensi dell'Art. 13(8), salvo durata attesa inferiore) e conserva il fascicolo 10 anni.",
            "Archivia lo SBOM CycloneDX 1.6 leggibile da macchina insieme alle evidenze di gestione delle vulnerabilità.",
        ],
    },
    {
        "slug": "bijlage-vii-technische-documentatie-cra",
        "lang": "nl",
        "title": "EU CRA Bijlage VII: Gids voor Technische Documentatie van Software (2026–2027)",
        "description": "Verplichte onderdelen van het Bijlage VII technisch dossier onder de EU Cyber Resilience Act: risicobeoordeling, CycloneDX 1.6 SBOM, ondersteuningsperiode en 10 jaar bewaarplicht.",
        "ecosystem": "Alle ecosystemen",
        "lockfile": "CycloneDX 1.6 / Lockfiles",
        "steps": [
            "Beschrijf het beoogde doel, softwareversies die de conformiteit beïnvloeden en de architectuur (Bijlage VII punt 1).",
            "Leg een cyberbeveiligingsrisicobeoordeling vast gekoppeld aan de essentiële eisen van Bijlage I (Bijlage VII punt 3).",
            "Documenteer de verklaarde ondersteuningsperiode (minimaal 5 jaar volgens Art. 13(8), tenzij de verwachte levensduur korter is) en bewaar het dossier 10 jaar.",
            "Archiveer uw machineleesbare CycloneDX 1.6 SBOM lokaal samen met uw kwetsbaarheidsbeheer.",
        ],
    },
    {
        "slug": "cra-annex-v-eu-declaration-of-conformity",
        "lang": "en",
        "title": "EU CRA Annex V: 8-Point EU Declaration of Conformity & CE Marking Guide",
        "description": "How to prepare the 8 mandatory elements of the EU Declaration of Conformity under CRA Annex V and Article 28 before affixing the CE mark.",
        "ecosystem": "All Digital Products",
        "lockfile": "Annex V / Technical File",
        "steps": [
            "Identify the exact product name, version/type, and manufacturer legal name and full registered address (Annex V points 1–2).",
            "Include the mandatory sole-responsibility statement and clear object identification for traceability (Annex V points 3–4).",
            "Reference Regulation (EU) 2024/2847 and list any harmonised standards, common specifications, or Notified Body details where applicable (Annex V points 5–7).",
            "Keep draft declarations clearly marked pending until formally approved and externally signed with place and date by an authorized representative (Annex V point 8).",
        ],
    },
    {
        "slug": "anexo-v-declaracion-conformidad-ue-cra",
        "lang": "es",
        "title": "Anexo V del CRA: Declaración UE de Conformidad (8 Puntos) y Marcado CE",
        "description": "Guía práctica sobre los 8 puntos obligatorios de la Declaración UE de Conformidad del Anexo V y Artículo 28 del Reglamento (UE) 2024/2847.",
        "ecosystem": "Todos los ecosistemas",
        "lockfile": "Anexo V / Expediente Técnico",
        "steps": [
            "Identifica con precisión el producto, versión y razón social más dirección postal completa del fabricante (Anexo V puntos 1–2).",
            "Incluye la declaración de responsabilidad exclusiva del fabricante y la descripción del objeto para trazabilidad (Anexo V puntos 3–4).",
            "Cita el Reglamento (UE) 2024/2847, las normas armonizadas aplicables y los datos del Organismo Notificado solo cuando proceda (Anexo V puntos 5–7).",
            "Mantén el documento como borrador pendiente hasta su firma externa efectiva con lugar, fecha y cargo autorizado (Anexo V punto 8).",
        ],
    },
    {
        "slug": "anhang-v-eu-konformitaetserklaerung-cra",
        "lang": "de",
        "title": "EU CRA Anhang V: EU-Konformitätserklärung (8 Punkte) & CE-Kennzeichnung",
        "description": "Die 8 Pflichtangaben der EU-Konformitätserklärung nach Anhang V und Artikel 28 der EU-Verordnung 2024/2847 verständlich erklärt.",
        "ecosystem": "Alle Ökosysteme",
        "lockfile": "Anhang V / Technische Doku",
        "steps": [
            "Geben Sie Produktbezeichnung, Version sowie vollständigen Namen und Anschrift des Herstellers an (Anhang V Punkte 1–2).",
            "Nehmen Sie die Erklärung über die alleinige Verantwortung des Herstellers und die eindeutige Produktidentifikation auf (Anhang V Punkte 3–4).",
            "Verweisen Sie auf Verordnung (EU) 2024/2847, angewandte harmonisierte Normen und ggf. die notifizierte Stelle (Anhang V Punkte 5–7).",
            "Kennzeichnen Sie Entwürfe eindeutig als ausstehend bis zur formalen externen Unterzeichnung mit Ort und Datum (Anhang V Punkt 8).",
        ],
    },
    {
        "slug": "annexe-v-declaration-ue-conformite-cra",
        "lang": "fr",
        "title": "Annexe V du CRA : Déclaration UE de Conformité (8 Points) et Marquage CE",
        "description": "Les 8 mentions obligatoires de la Déclaration UE de Conformité au titre de l'Annexe V et de l'Article 28 du Règlement (UE) 2024/2847.",
        "ecosystem": "Tous écosystèmes",
        "lockfile": "Annexe V / Dossier Technique",
        "steps": [
            "Indiquez le produit, la version ainsi que la raison sociale et l'adresse complète du fabricant (Annexe V points 1–2).",
            "Incluez la mention de responsabilité exclusive du fabricant et l'identification précise de l'objet (Annexe V points 3–4).",
            "Référencez le Règlement (UE) 2024/2847, les normes harmonisées pertinentes et l'organisme notifié le cas échéant (Annexe V points 5–7).",
            "Conservez le document en brouillon en attente jusqu'à signature externe formelle avec lieu et date (Annexe V point 8).",
        ],
    },
    {
        "slug": "allegato-v-dichiarazione-conformita-ue-cra",
        "lang": "it",
        "title": "Allegato V CRA: Dichiarazione UE di Conformità (8 Punti) e Marcatura CE",
        "description": "Guida agli 8 punti obbligatori della Dichiarazione UE di Conformità ai sensi dell'Allegato V e dell'Articolo 28 del Regolamento (UE) 2024/2847.",
        "ecosystem": "Tutti gli ecosistemi",
        "lockfile": "Allegato V / Fascicolo Tecnico",
        "steps": [
            "Indica nome del prodotto, versione, ragione sociale e indirizzo completo del produttore (Allegato V punti 1–2).",
            "Inserisci la dichiarazione di responsabilità esclusiva del produttore e l'identificazione dell'oggetto (Allegato V punti 3–4).",
            "Cita il Regolamento (UE) 2024/2847, le norme armonizzate applicate e l'eventuale organismo notificato (Allegato V punti 5–7).",
            "Mantieni la bozza chiaramente in sospeso fino alla firma esterna effettiva con luogo e data (Allegato V punto 8).",
        ],
    },
    {
        "slug": "bijlage-v-eu-conformiteitsverklaring-cra",
        "lang": "nl",
        "title": "EU CRA Bijlage V: EU-Conformiteitsverklaring (8 Punten) & CE-Markering",
        "description": "Overzicht van de 8 verplichte onderdelen van de EU-conformiteitsverklaring onder CRA Bijlage V en Artikel 28 (Verordening EU 2024/2847).",
        "ecosystem": "Alle ecosystemen",
        "lockfile": "Bijlage V / Technisch Dossier",
        "steps": [
            "Vermeld productnaam, versie en de volledige naam en vestigingsadres van de fabrikant (Bijlage V punten 1–2).",
            "Neem de verklaring van uitsluitende verantwoordelijkheid van de fabrikant en eenduidige productidentificatie op (Bijlage V punten 3–4).",
            "Verwijs naar Verordening (EU) 2024/2847, toegepaste geharmoniseerde normen en eventueel de aangemelde instantie (Bijlage V punten 5–7).",
            "Markeer concepten duidelijk als openstaand tot formele externe ondertekening met plaats en datum (Bijlage V punt 8).",
        ],
    },
    {
        "slug": "nextjs-react-typescript-cra-sbom",
        "lang": "en",
        "title": "EU CRA SBOM & Vulnerability Guide for Next.js, React & TypeScript Apps",
        "description": "Generate CycloneDX 1.6 SBOMs from package-lock.json for Next.js, React, and TypeScript products and monitor OSV.dev + CISA KEV Art. 14 alerts locally.",
        "ecosystem": "npm (Next.js / React)",
        "lockfile": "package-lock.json",
        "steps": [
            "Always scan package-lock.json rather than package.json alone so transitive React/Next.js dependencies have exact pinned SemVer versions.",
            "Run CRAComply in Strictly Local mode if your lockfile contains private scoped packages, or exclude internal scopes in the Pro CLI.",
            "Export a CycloneDX 1.6 SBOM per production release and verify any CVSS Critical/High advisories with OSV.dev.",
            "Track actively exploited CVEs against CISA KEV to prepare your Article 14 24-hour ENISA response workflow.",
        ],
    },
    {
        "slug": "django-fastapi-python-cra-compliance",
        "lang": "en",
        "title": "EU CRA Compliance for Django & FastAPI Python Applications (requirements.txt / poetry.lock)",
        "description": "Practical CRA workflow for Python web teams using Django or FastAPI: pin exact versions, export CycloneDX 1.6 SBOMs, and prepare Annex VII documentation.",
        "ecosystem": "PyPI (Django / FastAPI)",
        "lockfile": "requirements.txt / poetry.lock",
        "steps": [
            "Export pinned requirements.txt (exact == versions) or commit poetry.lock so unpinned ranges do not leave coverage gaps.",
            "Scan your lockfile client-side in CRAComply to produce a CycloneDX 1.6 SBOM and SHA-256 manifest fingerprint.",
            "Review license flags and OSV.dev fixed versions before tagging a release.",
            "Hand off your free diagnostic JSON into the offline Pro Workstation to maintain Annex VII, Annex V, and remediation records.",
        ],
    },
    {
        "slug": "spring-boot-java-cra-sbom-guide",
        "lang": "en",
        "title": "EU CRA CycloneDX SBOM & OSV Guide for Java Spring Boot Teams (pom.xml)",
        "description": "How Java and Spring Boot teams audit Maven pom.xml dependencies, handle property versions, export CycloneDX 1.6 SBOMs, and monitor CRA Art. 14 KEV alerts.",
        "ecosystem": "Maven (Spring Boot)",
        "lockfile": "pom.xml",
        "steps": [
            "Resolve Maven <properties> and verify BOM-managed dependencies so no component version remains unresolved.",
            "Inspect pom.xml locally in CRAComply to generate a CycloneDX 1.6 SBOM and check OSV.dev + CISA KEV advisories.",
            "Document non-exploitable transitive CVEs with explicit justification and evidence in OpenVEX v0.2.",
            "Archive release SBOMs and technical documentation for at least 10 years per CRA Article 13(13).",
        ],
    },
    {
        "slug": "laravel-symfony-php-cra-compliance",
        "lang": "en",
        "title": "EU CRA Compliance & composer.lock SBOM Guide for Laravel & Symfony Teams",
        "description": "Scan PHP composer.lock dependencies locally, export CycloneDX 1.6 SBOMs, and prepare EU Cyber Resilience Act Annex VII files for Laravel and Symfony apps.",
        "ecosystem": "Packagist (Laravel / Symfony)",
        "lockfile": "composer.lock",
        "steps": [
            "Commit composer.lock for every release so exact Packagist versions (not dev branches) are inventoried.",
            "Drop composer.lock into CRAComply's browser scanner for CycloneDX 1.6 SBOM export and OSV.dev + CISA KEV screening.",
            "Document your minimum 5-year security support policy and publish a SECURITY.md disclosure contact.",
            "Export your Free diagnostic JSON handoff to assemble multilingual Annex VII/V records offline.",
        ],
    },
    {
        "slug": "ruby-rails-gemfile-lock-cra-sbom",
        "lang": "en",
        "title": "EU CRA SBOM & Vulnerability Scanning for Ruby on Rails (Gemfile.lock)",
        "description": "How Ruby on Rails engineering teams parse Gemfile.lock locally, generate CycloneDX 1.6 SBOMs, and track CRA Article 14 KEV vulnerabilities.",
        "ecosystem": "RubyGems (Rails)",
        "lockfile": "Gemfile.lock",
        "steps": [
            "Use Gemfile.lock (not Gemfile) so every transitive RubyGem is captured with its exact installed version.",
            "Generate a CycloneDX 1.6 SBOM in your browser with CRAComply without uploading source code.",
            "Cross-check OSV.dev RubyGems advisories and flag any CISA KEV actively exploited vulnerability for 24h Art. 14 triage.",
            "Maintain versioned release diffs and supplier records inside your Annex VII Technical Documentation.",
        ],
    },
    {
        "slug": "cyclonedx-vs-spdx-eu-cra-sbom",
        "lang": "en",
        "title": "CycloneDX 1.6 vs. SPDX 2.3 for EU Cyber Resilience Act SBOM Compliance",
        "description": "Practical comparison of CycloneDX 1.6 and SPDX 2.3 JSON under Regulation (EU) 2024/2847, BSI TR-03183-2, and OpenVEX vulnerability triage.",
        "ecosystem": "SBOM Standards",
        "lockfile": "CycloneDX 1.6 / SPDX 2.3 JSON",
        "steps": [
            "Both CycloneDX and SPDX are widely recognized machine-readable SBOM formats aligned with CRA Annex I Part II(1).",
            "Ensure every SBOM component carries an exact pinned version (ranges such as ^2.0.0 or >=1.2 cannot be reliably evaluated against vulnerability feeds).",
            "CRAComply reads both CycloneDX 1.6 JSON and SPDX 2.3 JSON for diagnostics and exports CycloneDX 1.6 JSON free in the browser.",
            "Pair your release SBOM with OpenVEX v0.2 statements when documenting why a reported CVE is not exploitable in your product.",
        ],
    },
]


def utc_now() -> datetime.datetime:
    return datetime.datetime.now(datetime.timezone.utc)


def parse_strict_ymd(s: Any) -> datetime.date | None:
    if not isinstance(s, str):
        return None
    m = DATE_YMD_RE.match(s.strip())
    if not m:
        return None
    try:
        return datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return None


def parse_version_ymd(s: Any) -> datetime.date | None:
    if not isinstance(s, str):
        return None
    m = VER_YMD_RE.match(s.strip())
    if not m:
        return None
    try:
        return datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return None


def parse_strict_iso_dt(s: Any) -> datetime.datetime | None:
    if not isinstance(s, str):
        return None
    val = s.strip()
    m = ISO_DT_RE.match(val)
    if not m:
        return None
    yr, mo, dy = int(m.group(1)), int(m.group(2)), int(m.group(3))
    try:
        datetime.date(yr, mo, dy)
    except ValueError:
        return None
    if m.group(4) is None:
        return datetime.datetime(yr, mo, dy, 0, 0, 0, tzinfo=datetime.timezone.utc)
    hh, mm, ss = int(m.group(4)), int(m.group(5)), int(m.group(6))
    if hh > 23 or mm > 59 or ss > 59:
        return None
    tz_str = m.group(7)
    if tz_str == "Z":
        tz = datetime.timezone.utc
    else:
        sign = 1 if tz_str[0] == "+" else -1
        oh, om = int(tz_str[1:3]), int(tz_str[4:6])
        if oh > 23 or om > 59:
            return None
        tz = datetime.timezone(datetime.timedelta(minutes=sign * (oh * 60 + om)))
    return datetime.datetime(yr, mo, dy, hh, mm, ss, tzinfo=tz).astimezone(datetime.timezone.utc)


def is_future_beyond_skew(dt: datetime.datetime | None, now_dt: datetime.datetime) -> bool:
    if dt is None:
        return False
    return (dt - now_dt).total_seconds() > MAX_FUTURE_SKEW_SECONDS


def classify_staleness(ref_dt: datetime.datetime | None, now: datetime.datetime | None = None) -> tuple[float | None, str]:
    now_dt = now or utc_now()
    if ref_dt is None:
        return None, "unknown_age"
    delta_sec = (now_dt - ref_dt).total_seconds()
    if delta_sec < -MAX_FUTURE_SKEW_SECONDS:
        return round(delta_sec / 3600.0, 2), "future_invalid"
    age_hours = max(0.0, delta_sec / 3600.0)
    if age_hours <= STALE_WARN_HOURS:
        return round(age_hours, 2), "fresh"
    if age_hours <= STALE_CRITICAL_HOURS:
        return round(age_hours, 2), "stale_warning"
    return round(age_hours, 2), "stale_critical"


def _version_tuple(v: str) -> tuple[int, ...] | None:
    parts = re.findall(r"\d+", v or "")
    return tuple(int(p) for p in parts) if parts else None


def is_catalog_temporally_contaminated(cat: dict[str, Any] | None, now_dt: datetime.datetime) -> bool:
    if not isinstance(cat, dict):
        return False
    rel_dt = parse_strict_iso_dt(cat.get("dateReleased"))
    if is_future_beyond_skew(rel_dt, now_dt):
        return True
    ver_d = parse_version_ymd(cat.get("catalogVersion"))
    max_date = (now_dt + datetime.timedelta(seconds=MAX_FUTURE_SKEW_SECONDS)).date() + datetime.timedelta(days=1)
    if ver_d and ver_d > max_date:
        return True
    return False


def validate_kev_payload(
    raw: Any,
    prev: dict[str, Any] | None = None,
    now: datetime.datetime | None = None,
) -> tuple[dict[str, Any] | None, list[str]]:
    now_dt = now or utc_now()
    errors: list[str] = []
    if not isinstance(raw, dict):
        return None, ["KEV payload is not a JSON object"]

    cat_ver = raw.get("catalogVersion")
    if not isinstance(cat_ver, str) or not cat_ver.strip():
        errors.append("Missing or invalid catalogVersion")
    cat_ver = cat_ver.strip() if isinstance(cat_ver, str) else ""

    date_rel = raw.get("dateReleased")
    date_rel_dt = parse_strict_iso_dt(date_rel)
    if date_rel_dt is None:
        errors.append(f"Missing or invalid dateReleased: {date_rel!r}")
    elif is_future_beyond_skew(date_rel_dt, now_dt):
        ahead_min = round((date_rel_dt - now_dt).total_seconds() / 60.0, 2)
        errors.append(f"Future dateReleased rejected ({date_rel} is {ahead_min} min ahead of current clock, max skew {int(MAX_FUTURE_SKEW_SECONDS)}s)")

    # Validate YYYY.MM.DD catalogVersion coherence against dateReleased & clock
    ver_date = parse_version_ymd(cat_ver)
    if ver_date is not None and date_rel_dt is not None:
        if abs((ver_date - date_rel_dt.date()).days) > 1:
            errors.append(f"catalogVersion date ({cat_ver}) inconsistent with dateReleased ({date_rel})")
        max_ver_date = (now_dt + datetime.timedelta(seconds=MAX_FUTURE_SKEW_SECONDS)).date() + datetime.timedelta(days=1)
        if ver_date > max_ver_date:
            errors.append(f"Future catalogVersion date rejected ({cat_ver})")

    vulns = raw.get("vulnerabilities")
    if not isinstance(vulns, list) or len(vulns) == 0:
        errors.append("vulnerabilities must be a non-empty list")
        return None, errors

    declared_count = raw.get("count")
    if declared_count is not None:
        if not isinstance(declared_count, int) or isinstance(declared_count, bool) or declared_count != len(vulns):
            errors.append(f"Declared count ({declared_count!r}) does not match vulnerabilities length ({len(vulns)})")

    max_added_date = (date_rel_dt.date() + datetime.timedelta(days=1)) if date_rel_dt else None
    seen_cves: set[str] = set()
    cleaned: list[dict[str, str]] = []
    for idx, item in enumerate(vulns):
        if not isinstance(item, dict):
            errors.append(f"vulnerabilities[{idx}] is not an object")
            continue
        cve_id = item.get("cveID")
        if not isinstance(cve_id, str) or not CVE_RE.match(cve_id.strip()):
            errors.append(f"vulnerabilities[{idx}] invalid cveID: {cve_id!r}")
            continue
        cve_id = cve_id.strip()
        if cve_id in seen_cves:
            errors.append(f"Duplicate cveID: {cve_id}")
            continue
        seen_cves.add(cve_id)

        vendor = item.get("vendorProject")
        product = item.get("product")
        vname = item.get("vulnerabilityName")
        date_added = item.get("dateAdded")
        if not isinstance(vendor, str) or not vendor.strip():
            errors.append(f"{cve_id} missing vendorProject")
            continue
        if not isinstance(product, str) or not product.strip():
            errors.append(f"{cve_id} missing product")
            continue
        if not isinstance(vname, str) or not vname.strip():
            errors.append(f"{cve_id} missing vulnerabilityName")
            continue
        added_d = parse_strict_ymd(date_added)
        if added_d is None:
            errors.append(f"{cve_id} invalid dateAdded: {date_added!r}")
            continue
        if max_added_date is not None and added_d > max_added_date:
            errors.append(f"{cve_id} dateAdded ({date_added}) is after catalog dateReleased ({date_rel})")
            continue
        ransom = item.get("knownRansomwareCampaignUse", "Unknown")
        if not isinstance(ransom, str):
            errors.append(f"{cve_id} invalid knownRansomwareCampaignUse type")
            continue
        cleaned.append(
            {
                "cveID": cve_id,
                "vendorProject": vendor.strip(),
                "product": product.strip(),
                "vulnerabilityName": vname.strip(),
                "dateAdded": date_added.strip(),
                "knownRansomwareCampaignUse": ransom.strip() or "Unknown",
            }
        )

    if len(cleaned) != len(vulns):
        errors.append(f"Usable records ({len(cleaned)}) != raw vulnerabilities ({len(vulns)})")

    if errors:
        return None, errors

    # Monotonicity and anomaly checks against previous valid catalog
    # If previous catalog on disk was already contaminated by a future date, allow safe recovery!
    prev_contaminated = is_catalog_temporally_contaminated(prev, now_dt)
    if prev and isinstance(prev, dict) and not prev_contaminated:
        prev_rel_dt = parse_strict_iso_dt(prev.get("dateReleased"))
        if prev_rel_dt and date_rel_dt and date_rel_dt < prev_rel_dt:
            errors.append(f"Catalog dateReleased rollback detected ({date_rel} < {prev.get('dateReleased')})")
        prev_ver_t = _version_tuple(str(prev.get("catalogVersion") or ""))
        new_ver_t = _version_tuple(cat_ver)
        if prev_ver_t and new_ver_t and new_ver_t < prev_ver_t:
            errors.append(f"Catalog version rollback detected ({cat_ver} < {prev.get('catalogVersion')})")
        prev_count = prev.get("totalCount")
        if isinstance(prev_count, int) and prev_count >= 10:
            drop_ratio = (prev_count - len(cleaned)) / float(prev_count)
            if drop_ratio > MAX_ALLOWED_DROP_RATIO:
                errors.append(f"Anomalous record drop detected ({len(cleaned)} vs previous {prev_count}, drop={drop_ratio:.1%})")
        elif isinstance(prev_count, int) and prev_count > 0 and len(cleaned) == 0:
            errors.append("Anomalous drop to zero records")

    if errors:
        return None, errors

    cleaned.sort(key=lambda x: (x["dateAdded"], x["cveID"]), reverse=True)
    now_iso = now_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    compact = {
        "source": "CISA Known Exploited Vulnerabilities (Public Domain)",
        "catalogVersion": cat_ver,
        "dateReleased": date_rel.strip(),
        "fetchedAtUtc": now_iso,
        "updatedAtUtc": now_iso,
        "totalCount": len(cleaned),
        "cveIds": [v["cveID"] for v in cleaned],
        "recent": cleaned,
    }
    return compact, []


def load_valid_previous_catalog(target: Path) -> tuple[dict[str, Any] | None, str | None]:
    if not target.is_file():
        return None, "missing"
    try:
        data = json.loads(target.read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            return None, "corrupt_non_object"
        cve_ids = data.get("cveIds")
        recent = data.get("recent")
        if not isinstance(cve_ids, list) or not cve_ids or not isinstance(recent, list) or len(cve_ids) != len(recent):
            return None, "corrupt_inconsistent_records"
        if not isinstance(data.get("catalogVersion"), str) or not data["catalogVersion"].strip():
            return None, "corrupt_missing_version"
        return data, None
    except Exception as exc:
        return None, f"corrupt_json: {exc}"


def load_previous_sync_status(status_path: Path) -> dict[str, Any]:
    if not status_path.is_file():
        return {}
    try:
        obj = json.loads(status_path.read_text(encoding="utf-8"))
        return obj if isinstance(obj, dict) else {}
    except Exception:
        return {}


def max_iso_ts(*candidates: Any) -> str | None:
    best_dt: datetime.datetime | None = None
    best_str: str | None = None
    for c in candidates:
        dt = parse_strict_iso_dt(c)
        if dt is not None and (best_dt is None or dt > best_dt):
            best_dt = dt
            best_str = str(c).strip()
    return best_str


def catalogs_logically_equal(a: dict[str, Any], b: dict[str, Any]) -> bool:
    a_dt = parse_strict_iso_dt(a.get("dateReleased"))
    b_dt = parse_strict_iso_dt(b.get("dateReleased"))
    dates_eq = (a_dt == b_dt) if (a_dt is not None and b_dt is not None) else (a.get("dateReleased") == b.get("dateReleased"))
    return (
        a.get("catalogVersion") == b.get("catalogVersion")
        and dates_eq
        and a.get("totalCount") == b.get("totalCount")
        and a.get("cveIds") == b.get("cveIds")
        and a.get("recent") == b.get("recent")
    )


def atomic_write_text(dest: Path, text: str) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".tmp_", suffix=".part", dir=str(dest.parent))
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(text)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(str(tmp_path), str(dest))
    except Exception:
        try:
            tmp_path.unlink(missing_ok=True)
        except OSError:
            pass
        raise


def is_pid_alive(pid: int) -> bool:
    if not isinstance(pid, int) or pid <= 0:
        return False
    if os.name == "nt":
        PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
        STILL_ACTIVE = 259
        handle = ctypes.windll.kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
        if not handle:
            return False
        try:
            exit_code = ctypes.c_ulong()
            if ctypes.windll.kernel32.GetExitCodeProcess(handle, ctypes.byref(exit_code)):
                return exit_code.value == STILL_ACTIVE
            return False
        finally:
            ctypes.windll.kernel32.CloseHandle(handle)
    else:
        try:
            os.kill(pid, 0)
            return True
        except ProcessLookupError:
            return False
        except PermissionError:
            return True
        except OSError:
            return False


def acquire_lock(lock_path: Path, now_dt: datetime.datetime) -> tuple[bool, str | None, bool]:
    """
    Acquires lockfile atomically. Recovers corrupt/incomplete or dead-PID orphan locks safely.
    NEVER steals a lock held by a live active process regardless of age.
    Returns (acquired, error_reason, recovered_orphan).
    """
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(
        {
            "pid": os.getpid(),
            "host": socket.gethostname(),
            "createdAtUtc": now_dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
        }
    ).encode("utf-8")

    recovered_orphan = False
    for _ in range(2):
        try:
            fd = os.open(str(lock_path), os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            try:
                os.write(fd, payload)
            finally:
                os.close(fd)
            return True, None, recovered_orphan
        except FileExistsError:
            # Inspect existing lock
            try:
                raw = lock_path.read_text(encoding="utf-8").strip()
                info = json.loads(raw) if raw else None
            except Exception:
                info = None

            if not isinstance(info, dict) or not isinstance(info.get("pid"), int) or not info.get("host"):
                # Corrupt/incomplete lockfile -> safe to recover
                try:
                    lock_path.unlink(missing_ok=True)
                    recovered_orphan = True
                    continue
                except OSError as exc:
                    return False, f"Cannot remove corrupt lockfile: {exc}", False

            same_host = str(info.get("host")) == socket.gethostname()
            if same_host:
                if is_pid_alive(info["pid"]):
                    return False, f"Active process PID {info['pid']} holds {lock_path.name}", False
                # Dead PID on same host -> safe orphan recovery
                try:
                    lock_path.unlink(missing_ok=True)
                    recovered_orphan = True
                    continue
                except OSError as exc:
                    return False, f"Cannot remove dead-PID lockfile: {exc}", False
            else:
                created_dt = parse_strict_iso_dt(info.get("createdAtUtc"))
                if created_dt is not None and (now_dt - created_dt).total_seconds() > STALE_CROSS_HOST_LOCK_SECONDS:
                    try:
                        lock_path.unlink(missing_ok=True)
                        recovered_orphan = True
                        continue
                    except OSError as exc:
                        return False, f"Cannot remove stale cross-host lockfile: {exc}", False
                return False, f"Active cross-host lock held by {info.get('host')} (PID {info.get('pid')})", False

    return False, f"Failed to acquire lock {lock_path.name}", False


GUIDE_UI: dict[str, dict[str, str]] = {
    "en": {
        "og_locale": "en_US",
        "nav_scanner": "Free SBOM Scanner",
        "nav_classifier": "CRA Classifier",
        "nav_kev": "Art. 14 KEV Tracker",
        "nav_pro": "Pro Kit — €39",
        "lbl_eco": "Ecosystem",
        "lbl_lock": "Lockfile",
        "lbl_cat": "Catalog",
        "h2_steps": "Actionable CRA Compliance Steps",
        "cta_free": "Run Free Client-Side SBOM Scan",
        "cta_compare": "Compare Free vs. Pro Kit (€39)",
        "cta_checkout": "Pro Kit Checkout via Polar.sh (€39)",
        "h2_kev": "Latest Actively Exploited CVEs (CRA Art. 14 24h ENISA Watchlist)",
        "kev_note": "Refreshed from CISA KEV ({count} tracked vulnerabilities, catalog {ver}).",
        "th_cve": "CVE ID",
        "th_vp": "Vendor & Product",
        "th_date": "Date Added",
        "h2_related": "Related EU CRA Guides",
        "foot_back": "Back to Scanner",
        "foot_rss": "RSS Feed",
        "foot_disc": "Technical preparation toolkit — not formal legal counsel; does not certify compliance or submit Art. 14 notifications automatically.",
    },
    "es": {
        "og_locale": "es_ES",
        "nav_scanner": "Escáner SBOM Gratis",
        "nav_classifier": "Clasificador CRA",
        "nav_kev": "Monitor KEV Art. 14",
        "nav_pro": "Kit Pro — 39 €",
        "lbl_eco": "Ecosistema",
        "lbl_lock": "Manifiesto",
        "lbl_cat": "Catálogo",
        "h2_steps": "Pasos Prácticos de Preparación CRA",
        "cta_free": "Abrir Escáner SBOM Gratuito (Local)",
        "cta_compare": "Comparar Gratis vs. Kit Pro (39 €)",
        "cta_checkout": "Adquirir Kit Pro vía Polar.sh (39 €)",
        "h2_kev": "Últimos CVE Explotados Activamente (Vigilancia Art. 14 ENISA 24h)",
        "kev_note": "Actualizado desde CISA KEV ({count} vulnerabilidades en seguimiento, catálogo {ver}).",
        "th_cve": "ID CVE",
        "th_vp": "Fabricante y Producto",
        "th_date": "Fecha de alta",
        "h2_related": "Guías CRA Relacionadas",
        "foot_back": "Volver al Escáner",
        "foot_rss": "Feed RSS",
        "foot_disc": "Herramienta técnica auxiliar — no constituye asesoramiento legal ni certifica conformidad ni envía notificaciones Art. 14 automáticamente.",
    },
    "de": {
        "og_locale": "de_DE",
        "nav_scanner": "Gratis SBOM-Scanner",
        "nav_classifier": "CRA-Klassifizierer",
        "nav_kev": "Art.-14 KEV-Tracker",
        "nav_pro": "Pro Kit — 39 €",
        "lbl_eco": "Ökosystem",
        "lbl_lock": "Lockfile",
        "lbl_cat": "Katalog",
        "h2_steps": "Praktische CRA-Vorbereitungsschritte",
        "cta_free": "Kostenlosen Browser-SBOM-Scan starten",
        "cta_compare": "Gratis vs. Pro Kit vergleichen (39 €)",
        "cta_checkout": "Pro Kit über Polar.sh (39 €)",
        "h2_kev": "Aktuell aktiv ausgenutzte CVEs (CRA Art. 14 24h-ENISA-Watchlist)",
        "kev_note": "Aktualisiert aus CISA KEV ({count} erfasste Schwachstellen, Katalog {ver}).",
        "th_cve": "CVE-ID",
        "th_vp": "Hersteller & Produkt",
        "th_date": "Hinzugefügt",
        "h2_related": "Weitere EU-CRA-Leitfäden",
        "foot_back": "Zurück zum Scanner",
        "foot_rss": "RSS-Feed",
        "foot_disc": "Technisches Hilfswerkzeug — keine Rechtsberatung, keine Konformitätszertifizierung und keine automatische Art.-14-Meldung.",
    },
    "fr": {
        "og_locale": "fr_FR",
        "nav_scanner": "Scanner SBOM Gratuit",
        "nav_classifier": "Classificateur CRA",
        "nav_kev": "Suivi KEV Art. 14",
        "nav_pro": "Kit Pro — 39 €",
        "lbl_eco": "Écosystème",
        "lbl_lock": "Fichier lock",
        "lbl_cat": "Catalogue",
        "h2_steps": "Étapes Pratiques de Préparation CRA",
        "cta_free": "Lancer le Scanner SBOM Gratuit (Local)",
        "cta_compare": "Comparer Gratuit vs. Kit Pro (39 €)",
        "cta_checkout": "Commander le Kit Pro via Polar.sh (39 €)",
        "h2_kev": "Dernières CVE Activement Exploitées (Veille Art. 14 ENISA 24h)",
        "kev_note": "Mis à jour depuis CISA KEV ({count} vulnérabilités suivies, catalogue {ver}).",
        "th_cve": "ID CVE",
        "th_vp": "Éditeur et Produit",
        "th_date": "Date d'ajout",
        "h2_related": "Guides CRA Associés",
        "foot_back": "Retour au Scanner",
        "foot_rss": "Flux RSS",
        "foot_disc": "Outil technique d'aide à la préparation — ne constitue pas un conseil juridique, ne certifie pas la conformité et n'envoie pas de notifications Art. 14 automatiquement.",
    },
    "it": {
        "og_locale": "it_IT",
        "nav_scanner": "Scanner SBOM Gratuito",
        "nav_classifier": "Classificatore CRA",
        "nav_kev": "Tracker KEV Art. 14",
        "nav_pro": "Kit Pro — 39 €",
        "lbl_eco": "Ecosistema",
        "lbl_lock": "Lockfile",
        "lbl_cat": "Catalogo",
        "h2_steps": "Passaggi Pratici di Preparazione CRA",
        "cta_free": "Avvia Scanner SBOM Gratuito (Locale)",
        "cta_compare": "Confronta Gratis vs. Kit Pro (39 €)",
        "cta_checkout": "Acquista Kit Pro via Polar.sh (39 €)",
        "h2_kev": "Ultime CVE Sfruttate Attivamente (Monitoraggio Art. 14 ENISA 24h)",
        "kev_note": "Aggiornato da CISA KEV ({count} vulnerabilità monitorate, catalogo {ver}).",
        "th_cve": "ID CVE",
        "th_vp": "Fornitore e Prodotto",
        "th_date": "Data aggiunta",
        "h2_related": "Guide CRA Correlate",
        "foot_back": "Torna allo Scanner",
        "foot_rss": "Feed RSS",
        "foot_disc": "Strumento tecnico di supporto — non costituisce consulenza legale, non certifica conformità e non invia notifiche Art. 14 automaticamente.",
    },
    "nl": {
        "og_locale": "nl_NL",
        "nav_scanner": "Gratis SBOM-scanner",
        "nav_classifier": "CRA-classificator",
        "nav_kev": "Art. 14 KEV-tracker",
        "nav_pro": "Pro Kit — €39",
        "lbl_eco": "Ecosysteem",
        "lbl_lock": "Lockfile",
        "lbl_cat": "Catalogus",
        "h2_steps": "Praktische CRA-voorbereidingsstappen",
        "cta_free": "Start Gratis Browser-SBOM-scan",
        "cta_compare": "Vergelijk Gratis vs. Pro Kit (€39)",
        "cta_checkout": "Pro Kit via Polar.sh (€39)",
        "h2_kev": "Recent Actief Uitgebuite CVE's (CRA Art. 14 24u ENISA-watchlist)",
        "kev_note": "Bijgewerkt vanuit CISA KEV ({count} gevolgde kwetsbaarheden, catalogus {ver}).",
        "th_cve": "CVE-ID",
        "th_vp": "Leverancier & Product",
        "th_date": "Datum toegevoegd",
        "h2_related": "Gerelateerde EU CRA-gidsen",
        "foot_back": "Terug naar Scanner",
        "foot_rss": "RSS-feed",
        "foot_disc": "Technisch hulpmiddel — geen juridisch advies, geen conformiteitscertificering en geen automatische Art. 14-meldingen.",
    },
}

# Only genuinely equivalent regional/topical guides carry reciprocal hreflang annotations
HREFLANG_CLUSTERS: list[dict[str, str]] = [
    {
        "es": "guia-cra-espana-pymes-software",
        "de": "cra-leitfaden-kmu-deutschland",
        "fr": "guide-cra-pme-logiciel-france",
        "it": "guida-cra-pmi-software-italia",
        "nl": "cra-gids-mkb-software-nederland",
    },
    {
        "en": "cra-annex-vii-technical-documentation-checklist",
        "es": "anexo-vii-documentacion-tecnica-cra-guia",
        "de": "anhang-vii-technische-dokumentation-cra",
        "fr": "annexe-vii-documentation-technique-cra",
        "it": "allegato-vii-documentazione-tecnica-cra",
        "nl": "bijlage-vii-technische-documentatie-cra",
    },
    {
        "en": "cra-annex-v-eu-declaration-of-conformity",
        "es": "anexo-v-declaracion-conformidad-ue-cra",
        "de": "anhang-v-eu-konformitaetserklaerung-cra",
        "fr": "annexe-v-declaration-ue-conformite-cra",
        "it": "allegato-v-dichiarazione-conformita-ue-cra",
        "nl": "bijlage-v-eu-conformiteitsverklaring-cra",
    },
]
SME_HREFLANG_SLUGS: dict[str, str] = HREFLANG_CLUSTERS[0]


def render_guides_and_feeds(kev_data: dict[str, Any], now_dt: datetime.datetime | None = None) -> dict[str, str]:
    outputs: dict[str, str] = {}
    urls: list[str] = [f"{SITE_URL}/"]
    latest_cves = kev_data.get("recent", [])[:5]
    ref_now = now_dt or utc_now()
    catalog_date = str(kev_data.get("dateReleased") or kev_data.get("updatedAtUtc") or "")[:10] or ref_now.strftime("%Y-%m-%d")

    for g in GUIDES:
        lc = g["lang"]
        ui = GUIDE_UI.get(lc, GUIDE_UI["en"])
        app_base = f"../index.html?lang={lc}" if lc != "en" else "../index.html"
        steps_html = "\n".join(f"<li>{html.escape(s)}</li>" for s in g["steps"])
        kev_rows = "\n".join(
            f"<tr><td><code>{html.escape(c['cveID'])}</code></td><td>{html.escape(c['vendorProject'])} — {html.escape(c['product'])}</td><td>{html.escape(c['dateAdded'])}</td></tr>"
            for c in latest_cves
        )
        page_url = f"{SITE_URL}/guides/{g['slug']}.html"
        urls.append(page_url)

        hreflang_links = ""
        for cluster in HREFLANG_CLUSTERS:
            if g["slug"] in cluster.values():
                hl_lines = [
                    f'  <link rel="alternate" hreflang="{hl}" href="{SITE_URL}/guides/{slug}.html">'
                    for hl, slug in cluster.items()
                ]
                hreflang_links = "\n" + "\n".join(hl_lines)
                break

        related_candidates = [
            og for og in GUIDES
            if og["slug"] != g["slug"] and (og["lang"] == lc or og["slug"] in ("article-14-enisa-24h-reporting", "eu-cra-deadlines-penalties-2026-2027", "openvex-eu-cra-vulnerability-evidence"))
        ][:4]
        related_html = "\n".join(
            f'<li><a href="{og["slug"]}.html">{html.escape(og["title"])}</a></li>'
            for og in related_candidates
        )

        json_ld = json.dumps(
            {
                "@context": "https://schema.org",
                "@type": "TechArticle",
                "headline": g["title"],
                "description": g["description"],
                "dateModified": catalog_date,
                "inLanguage": lc,
                "author": {"@type": "Organization", "name": "CRAComply"},
                "mainEntityOfPage": {"@type": "WebPage", "@id": page_url},
                "url": page_url,
            },
            ensure_ascii=False,
        )
        kev_note_txt = ui["kev_note"].format(
            count=kev_data.get("totalCount", 0),
            ver=str(kev_data.get("catalogVersion", "")),
        )
        content = f"""<!DOCTYPE html>
<html lang="{lc}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(g['title'])} | CRAComply</title>
  <meta name="description" content="{html.escape(g['description'])}">
  <link rel="canonical" href="{page_url}">{hreflang_links}
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="CRAComply">
  <meta property="og:locale" content="{ui['og_locale']}">
  <meta property="og:url" content="{page_url}">
  <meta property="og:title" content="{html.escape(g['title'])}">
  <meta property="og:description" content="{html.escape(g['description'])}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="{html.escape(g['title'])}">
  <meta name="twitter:description" content="{html.escape(g['description'])}">
  <link rel="stylesheet" href="../styles.css">
  <script type="application/ld+json">{json_ld}</script>
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <a class="brand" href="{app_base}">CRAComply<span>EU 2024/2847</span></a>
      <nav class="nav">
        <a href="{app_base}#scanner">{html.escape(ui['nav_scanner'])}</a>
        <a href="{app_base}#classifier">{html.escape(ui['nav_classifier'])}</a>
        <a href="{app_base}#kev-tracker">{html.escape(ui['nav_kev'])}</a>
        <a class="btn btn-sm btn-primary" href="{app_base}#pro-kit">{html.escape(ui['nav_pro'])}</a>
      </nav>
    </div>
  </header>
  <main class="container guide-article">
    <p class="eyebrow">{html.escape(ui['lbl_eco'])}: {html.escape(g['ecosystem'])} · {html.escape(ui['lbl_lock'])}: <code>{html.escape(g['lockfile'])}</code> · {html.escape(ui['lbl_cat'])}: {html.escape(catalog_date)}</p>
    <h1>{html.escape(g['title'])}</h1>
    <p class="lead">{html.escape(g['description'])}</p>
    <div class="card">
      <h2>{html.escape(ui['h2_steps'])}</h2>
      <ol class="guide-steps">{steps_html}</ol>
      <div class="cta-row">
        <a class="btn btn-primary" href="{app_base}#scanner">{html.escape(ui['cta_free'])}</a>
        <a class="btn btn-outline" href="{app_base}#pro-kit">{html.escape(ui['cta_compare'])}</a>
        <a class="btn btn-outline" href="{PRO_CHECKOUT_URL}" target="_blank" rel="noopener noreferrer">{html.escape(ui['cta_checkout'])}</a>
      </div>
    </div>
    <div class="card">
      <h2>{html.escape(ui['h2_kev'])}</h2>
      <p class="muted">{html.escape(kev_note_txt)}</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>{html.escape(ui['th_cve'])}</th><th>{html.escape(ui['th_vp'])}</th><th>{html.escape(ui['th_date'])}</th></tr></thead>
          <tbody>{kev_rows}</tbody>
        </table>
      </div>
    </div>
    <div class="card">
      <h2>{html.escape(ui['h2_related'])}</h2>
      <ul class="guide-steps">{related_html}</ul>
    </div>
  </main>
  <footer class="footer">
    <div class="container">
      <p>CRAComply · EU 2024/2847 · <a href="{app_base}#scanner">{html.escape(ui['foot_back'])}</a> · <a href="../feed.xml">{html.escape(ui['foot_rss'])}</a> · <a href="../sitemap.xml">Sitemap</a></p>
      <p class="muted small">{html.escape(ui['foot_disc'])}</p>
    </div>
  </footer>
</body>
</html>
"""
        outputs[f"guides/{g['slug']}.html"] = content

    url_entries = "\n".join(
        f"  <url><loc>{html.escape(u)}</loc><lastmod>{html.escape(catalog_date)}</lastmod></url>"
        for u in urls
    )
    outputs["sitemap.xml"] = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{url_entries}
</urlset>
"""
    outputs["robots.txt"] = f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n"

    items = []
    for c in kev_data.get("recent", [])[:25]:
        title = html.escape(f"[CRA Art. 14 Watch] {c['cveID']} — {c['vendorProject']} {c['product']}")
        desc = html.escape(f"{c['vulnerabilityName']} (Added {c['dateAdded']}, Ransomware: {c['knownRansomwareCampaignUse']}).")
        items.append(
            f'    <item><title>{title}</title><link>{html.escape(SITE_URL)}/#kev-tracker</link><guid isPermaLink="false">{html.escape(c["cveID"])}</guid><description>{desc}</description></item>'
        )
    rel_dt = parse_strict_iso_dt(kev_data.get("dateReleased")) or ref_now
    outputs["feed.xml"] = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>CRAComply — EU CRA Article 14 Actively Exploited Vulnerabilities Feed</title>
    <link>{html.escape(SITE_URL)}/</link>
    <atom:link href="{html.escape(SITE_URL)}/feed.xml" rel="self" type="application/rss+xml"/>
    <language>en</language>
    <description>Automated watchlist of actively exploited vulnerabilities relevant to EU Cyber Resilience Act 24-hour ENISA reporting.</description>
    <lastBuildDate>{rel_dt.strftime("%a, %d %b %Y %H:%M:%S +0000")}</lastBuildDate>
{chr(10).join(items)}
  </channel>
</rss>
"""
    return outputs


def validate_generated_outputs(outputs: dict[str, str]) -> list[str]:
    errs: list[str] = []
    if len([k for k in outputs if k.startswith("guides/")]) != len(GUIDES):
        errs.append("Guide count mismatch")
    for rel, txt in outputs.items():
        if not txt or not txt.strip():
            errs.append(f"Empty generated file: {rel}")
            continue
        if MOJIBAKE_RE.search(txt):
            errs.append(f"Mojibake detected in generated file: {rel}")
        if rel.endswith(".xml"):
            try:
                ET.fromstring(txt.encode("utf-8"))
            except ET.ParseError as exc:
                errs.append(f"Invalid XML in {rel}: {exc}")
    return errs


def compute_artifact_diff(public_dir: Path, expected_outputs: dict[str, str]) -> tuple[dict[str, str], list[Path]]:
    """
    Returns (files_to_write, rogue_guides_to_remove).
    Only includes files that are missing, corrupt, or differ from expected UTF-8 bytes!
    """
    to_write: dict[str, str] = {}
    for rel, expected_txt in expected_outputs.items():
        dest = public_dir / rel
        if not dest.is_file():
            to_write[rel] = expected_txt
            continue
        try:
            cur_txt = dest.read_text(encoding="utf-8")
        except Exception:
            to_write[rel] = expected_txt
            continue
        if cur_txt.replace("\r\n", "\n") != expected_txt.replace("\r\n", "\n"):
            to_write[rel] = expected_txt

    expected_guide_names = {f"{g['slug']}.html" for g in GUIDES}
    rogue_guides: list[Path] = []
    guides_dir = public_dir / "guides"
    if guides_dir.is_dir():
        for p in guides_dir.glob("*.html"):
            if p.name not in expected_guide_names:
                rogue_guides.append(p)
    return to_write, rogue_guides


def commit_staged_outputs(
    public_dir: Path,
    kev_json_text: str | None,
    outputs: dict[str, str],
    rogue_guides: list[Path] | None = None,
) -> None:
    backups: dict[Path, bytes | None] = {}
    targets: list[tuple[Path, str]] = []
    if kev_json_text is not None:
        targets.append((public_dir / "data" / "kev-cra.json", kev_json_text))
    for rel, txt in outputs.items():
        targets.append((public_dir / rel, txt))

    for dest, _ in targets:
        backups[dest] = dest.read_bytes() if dest.is_file() else None
    rogue_backups: dict[Path, bytes] = {}
    for rp in (rogue_guides or []):
        if rp.is_file():
            rogue_backups[rp] = rp.read_bytes()

    written: list[Path] = []
    removed: list[Path] = []
    try:
        for dest, txt in targets:
            atomic_write_text(dest, txt)
            written.append(dest)
        for rp in (rogue_guides or []):
            if rp.is_file():
                rp.unlink()
                removed.append(rp)
    except Exception:
        for dest in reversed(written):
            prev_bytes = backups.get(dest)
            try:
                if prev_bytes is None:
                    dest.unlink(missing_ok=True)
                else:
                    dest.write_bytes(prev_bytes)
            except OSError:
                pass
        for rp in reversed(removed):
            try:
                rp.write_bytes(rogue_backups[rp])
            except OSError:
                pass
        raise


def write_sync_status(status_path: Path, payload: dict[str, Any]) -> None:
    try:
        atomic_write_text(status_path, json.dumps(payload, indent=2, ensure_ascii=False) + "\n")
    except Exception as exc:
        print(f"[CRAComply] WARNING: Could not write operational status file: {exc}")


def run_update(now: datetime.datetime | None = None) -> tuple[int, dict[str, Any]]:
    now_dt = now or utc_now()
    now_iso = now_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    OPS_DIR.mkdir(parents=True, exist_ok=True)

    target = DATA_DIR / "kev-cra.json"
    status_path = OPS_DIR / "kev-sync-status.json"
    pre_run_path = OPS_DIR / ".kev-sync-pre-run.json"
    lock_path = OPS_DIR / ".kev-update.lock"

    prev_status = load_previous_sync_status(status_path)
    prev_consec_fail = int(prev_status.get("consecutiveFailures") or 0) if isinstance(prev_status.get("consecutiveFailures"), int) else 0

    acquired, lock_err, recovered_orphan = acquire_lock(lock_path, now_dt)
    if not acquired:
        st = {
            **prev_status,
            "status": "locked_concurrent_run",
            "lastResult": "locked_concurrent_run",
            "lastAttemptAtUtc": now_iso,
            "error": lock_err,
        }
        print(f"[CRAComply] ERROR: {lock_err}")
        return 5, st

    try:
        prev_data, prev_err = load_valid_previous_catalog(target)
        prev_rel_iso = (prev_data or {}).get("dateReleased") or prev_status.get("catalogDateReleased")
        prev_ref_dt = parse_strict_iso_dt(prev_rel_iso) or parse_strict_iso_dt((prev_data or {}).get("updatedAtUtc"))
        prev_contaminated = is_catalog_temporally_contaminated(prev_data, now_dt)

        # Preserve monotonic operational history across restarts & failures!
        hist_last_check = max_iso_ts(
            prev_status.get("lastSuccessfulCheckUtc"),
            prev_status.get("lastSuccessfulSyncUtc"),
            (prev_data or {}).get("updatedAtUtc"),
        )
        hist_last_download = max_iso_ts(
            prev_status.get("lastDownloadSuccessUtc"),
            (prev_data or {}).get("fetchedAtUtc"),
            (prev_data or {}).get("updatedAtUtc"),
        )
        hist_last_change = max_iso_ts(
            prev_status.get("lastContentChangeUtc"),
            (prev_data or {}).get("updatedAtUtc"),
        )
        hist_last_error = prev_status.get("lastErrorAtUtc")

        def build_failure_status(status_code_name: str, err_msg: str, no_backup: bool = False) -> dict[str, Any]:
            age_h, stale_state = classify_staleness(prev_ref_dt, now_dt) if not no_backup else (None, "unavailable")
            return {
                "status": status_code_name,
                "lastResult": status_code_name,
                "recoveryState": "failed_no_backup" if no_backup else "degraded_using_backup",
                "catalogDateReleased": None if no_backup else prev_rel_iso,
                "catalogVersion": None if no_backup else (prev_data or {}).get("catalogVersion"),
                "totalCount": None if no_backup else (prev_data or {}).get("totalCount"),
                "lastDownloadSuccessUtc": None if no_backup else hist_last_download,
                "lastSuccessfulCheckUtc": None if no_backup else hist_last_check,
                "lastSuccessfulSyncUtc": None if no_backup else hist_last_check,
                "lastContentChangeUtc": None if no_backup else hist_last_change,
                "lastAttemptAtUtc": now_iso,
                "lastErrorAtUtc": now_iso,
                "consecutiveFailures": prev_consec_fail + 1,
                "ageHours": age_h,
                "stalenessState": stale_state,
                "recoveredOrphanLock": recovered_orphan,
                "previousBackupError": prev_err if no_backup else None,
                "error": err_msg,
            }

        # 1. Fetch remote KEV catalog
        raw_obj = None
        fetch_error = None
        try:
            req = urllib.request.Request(CISA_KEV_URL, headers={"User-Agent": "CRAComply-Bot/2.1"})
            with urllib.request.urlopen(req, timeout=25) as resp:
                status_code = getattr(resp, "status", 200)
                if isinstance(status_code, int) and status_code >= 400:
                    raise urllib.error.HTTPError(CISA_KEV_URL, status_code, f"HTTP {status_code}", {}, None)
                body = resp.read().decode("utf-8")
            raw_obj = json.loads(body)
        except urllib.error.HTTPError as exc:
            fetch_error = f"HTTP {exc.code}: {exc.reason}"
        except TimeoutError as exc:
            fetch_error = f"Timeout: {exc}"
        except json.JSONDecodeError as exc:
            fetch_error = f"Malformed JSON: {exc}"
        except Exception as exc:
            fetch_error = f"Fetch error: {exc}"

        if fetch_error is not None:
            if prev_data is None:
                st = build_failure_status("failed_no_backup", fetch_error, no_backup=True)
                write_sync_status(status_path, st)
                print(f"[CRAComply] FATAL: {fetch_error}; no valid backup ({prev_err}).")
                return 4, st
            st = build_failure_status("failed_preserved_backup", fetch_error, no_backup=False)
            write_sync_status(status_path, st)
            print(f"[CRAComply] ERROR: {fetch_error}; preserved last valid backup (age={st['ageHours']}h, state={st['stalenessState']}).")
            return 2, st

        # 2. Strictly validate incoming KEV catalog (including future-date & coherence checks)
        compact, val_errors = validate_kev_payload(raw_obj, prev=prev_data, now=now_dt)
        if val_errors or compact is None:
            err_msg = f"Validation failed: {'; '.join(val_errors[:5])}"
            if prev_data is None:
                st = build_failure_status("failed_no_backup", err_msg, no_backup=True)
                write_sync_status(status_path, st)
                print(f"[CRAComply] FATAL: {err_msg}; no valid backup.")
                return 4, st
            st = build_failure_status("failed_validation_preserved_backup", err_msg, no_backup=False)
            write_sync_status(status_path, st)
            print(f"[CRAComply] ERROR: {err_msg}; preserved last valid backup.")
            return 3, st

        # 3. Render & validate all derived artifacts in memory first
        expected_outputs = render_guides_and_feeds(compact, now_dt=now_dt)
        gen_errors = validate_generated_outputs(expected_outputs)
        if gen_errors:
            err_msg = f"Generation validation failed: {'; '.join(gen_errors)}"
            st = build_failure_status("failed_generation_preserved_backup", err_msg, no_backup=(prev_data is None))
            write_sync_status(status_path, st)
            print(f"[CRAComply] ERROR: {err_msg}")
            return 3, st

        new_rel_dt = parse_strict_iso_dt(compact["dateReleased"])
        age_h, stale_state = classify_staleness(new_rel_dt, now_dt)
        catalog_same = prev_data is not None and not prev_contaminated and catalogs_logically_equal(compact, prev_data)

        # Check exact integrity of all derived public artifacts on disk
        to_write, rogue_guides = compute_artifact_diff(PUBLIC, expected_outputs)
        recovery_label = "recovered" if (prev_consec_fail > 0 or prev_contaminated) else "healthy"

        pre_run_base_meta = {
            "prevStatus": prev_status,
            "hadPreviousCatalog": prev_data is not None,
            "prevCatalogMeta": {
                "catalogVersion": prev_data.get("catalogVersion"),
                "dateReleased": prev_data.get("dateReleased"),
                "totalCount": prev_data.get("totalCount"),
            } if prev_data is not None else None,
            "createdFiles": [],
        }

        if catalog_same and not to_write and not rogue_guides:
            write_sync_status(pre_run_path, pre_run_base_meta)
            st = {
                "status": "unchanged",
                "lastResult": "unchanged",
                "recoveryState": recovery_label,
                "catalogDateReleased": compact["dateReleased"],
                "catalogVersion": compact["catalogVersion"],
                "totalCount": compact["totalCount"],
                "lastDownloadSuccessUtc": now_iso,
                "lastSuccessfulCheckUtc": now_iso,
                "lastSuccessfulSyncUtc": now_iso,
                "lastContentChangeUtc": hist_last_change or now_iso,
                "lastAttemptAtUtc": now_iso,
                "lastErrorAtUtc": hist_last_error,
                "consecutiveFailures": 0,
                "ageHours": age_h,
                "stalenessState": stale_state,
                "recoveredOrphanLock": recovered_orphan,
                "repairedFiles": [],
                "rejectedCandidateVersion": None,
                "rejectedCandidateTotalCount": None,
                "rejectedCandidateDateReleased": None,
                "error": None,
            }
            write_sync_status(status_path, st)
            rc = 6 if stale_state == "stale_critical" else 0
            print(f"[CRAComply] KEV unchanged & all derived artifacts verified intact (version {compact['catalogVersion']}, age={age_h}h).")
            return rc, st

        # Record exact files that did NOT exist on disk before this run (for non-destructive rollback on test failure)
        kev_json_text = None if catalog_same else json.dumps(compact, ensure_ascii=False, separators=(",", ":"))
        created_files: list[str] = []
        if kev_json_text is not None and not target.is_file():
            created_files.append("data/kev-cra.json")
        for rel in sorted(to_write.keys()):
            if not (PUBLIC / rel).is_file():
                created_files.append(rel)
        pre_run_base_meta["createdFiles"] = created_files

        # Commit ONLY changed/damaged artifacts (plus kev-cra.json if catalog changed or recovered from contamination)
        try:
            commit_staged_outputs(PUBLIC, kev_json_text, to_write, rogue_guides=rogue_guides)
        except Exception as exc:
            st = build_failure_status("failed_write_preserved_backup", f"Write error (rolled back): {exc}", no_backup=(prev_data is None))
            write_sync_status(status_path, st)
            print(f"[CRAComply] ERROR: {st['error']}")
            return 5, st

        write_sync_status(pre_run_path, pre_run_base_meta)
        result_status = "repaired" if catalog_same else "updated"
        repaired_list = sorted(list(to_write.keys()) + [f"removed:{p.name}" for p in rogue_guides]) if catalog_same else []
        st = {
            "status": result_status,
            "lastResult": result_status,
            "recoveryState": "recovered" if (recovery_label == "recovered" or result_status == "repaired") else "healthy",
            "catalogDateReleased": compact["dateReleased"],
            "catalogVersion": compact["catalogVersion"],
            "totalCount": compact["totalCount"],
            "lastDownloadSuccessUtc": now_iso,
            "lastSuccessfulCheckUtc": now_iso,
            "lastSuccessfulSyncUtc": now_iso,
            "lastContentChangeUtc": now_iso,
            "lastAttemptAtUtc": now_iso,
            "lastErrorAtUtc": hist_last_error,
            "consecutiveFailures": 0,
            "ageHours": age_h,
            "stalenessState": stale_state,
            "recoveredOrphanLock": recovered_orphan,
            "recoveredFromFutureBackup": prev_contaminated,
            "repairedFiles": repaired_list,
            "rejectedCandidateVersion": None,
            "rejectedCandidateTotalCount": None,
            "rejectedCandidateDateReleased": None,
            "error": None,
        }
        write_sync_status(status_path, st)
        rc = 6 if stale_state == "stale_critical" else 0
        print(f"[CRAComply] {result_status.upper()} (version {compact['catalogVersion']}, written={len(to_write)}, removed_rogue={len(rogue_guides)}, age={age_h}h).")
        return rc, st
    finally:
        try:
            lock_path.unlink(missing_ok=True)
        except OSError:
            pass


def record_public_test_failure(reason: str = "Public verification tests failed", now: datetime.datetime | None = None) -> dict[str, Any]:
    """
    Records a public-test failure in reports/ops/kev-sync-status.json using the pre-run
    accepted baseline (.kev-sync-pre-run.json) and the actual retained public/data/kev-cra.json
    on disk — NEVER attributing rejected candidate counts/dates to the retained catalog and
    NEVER resetting consecutiveFailures or advancing lastSuccessfulSyncUtc!
    """
    now_dt = now or utc_now()
    now_iso = now_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    OPS_DIR.mkdir(parents=True, exist_ok=True)
    status_path = OPS_DIR / "kev-sync-status.json"
    pre_run_path = OPS_DIR / ".kev-sync-pre-run.json"

    candidate = load_previous_sync_status(status_path)
    raw_pre = load_previous_sync_status(pre_run_path) if pre_run_path.is_file() else {}
    if isinstance(raw_pre, dict) and "prevStatus" in raw_pre:
        baseline = raw_pre.get("prevStatus") if isinstance(raw_pre.get("prevStatus"), dict) else {}
        had_prev_catalog = bool(raw_pre.get("hadPreviousCatalog"))
        created_files = raw_pre.get("createdFiles") if isinstance(raw_pre.get("createdFiles"), list) else []
    else:
        baseline = raw_pre if raw_pre else candidate
        had_prev_catalog = None
        created_files = []

    # Non-destructively remove ONLY the exact newly-created candidate files recorded before commit
    # (preserves all foreign/unrelated files and surfaces any real restoration error).
    pub_resolved = PUBLIC.resolve()
    restore_errors: list[str] = []
    for rel in created_files:
        if not isinstance(rel, str) or not rel.strip():
            continue
        fp = (PUBLIC / rel).resolve()
        try:
            fp.relative_to(pub_resolved)
        except ValueError:
            restore_errors.append(f"Refused out-of-scope rollback path: {rel}")
            continue
        if fp.is_file():
            try:
                fp.unlink()
            except OSError as exc:
                restore_errors.append(f"Failed to remove candidate file {rel}: {exc}")
    # Prune empty generated subdirs if now empty (never removing foreign files)
    for sub in (DATA_DIR, GUIDES_DIR):
        if sub.is_dir() and not any(sub.iterdir()):
            try:
                sub.rmdir()
            except OSError:
                pass
    if restore_errors:
        raise RuntimeError("; ".join(restore_errors))

    # Determine retained catalog strictly from true pre-run baseline + disk
    if had_prev_catalog is False:
        retained_cat, retained_err = None, "no_previous_catalog"
    else:
        retained_cat, retained_err = load_valid_previous_catalog(DATA_DIR / "kev-cra.json")
    has_retained = retained_cat is not None

    prev_consec = int(baseline.get("consecutiveFailures") or 0) if isinstance(baseline.get("consecutiveFailures"), int) else 0
    prev_ok = max_iso_ts(baseline.get("lastSuccessfulCheckUtc"), baseline.get("lastSuccessfulSyncUtc")) if has_retained else None
    prev_dl = max_iso_ts(baseline.get("lastDownloadSuccessUtc")) if has_retained else None
    prev_change = max_iso_ts(baseline.get("lastContentChangeUtc")) if has_retained else None

    ret_ver = retained_cat.get("catalogVersion") if has_retained else None
    ret_rel = retained_cat.get("dateReleased") if has_retained else None
    ret_count = retained_cat.get("totalCount") if has_retained else None
    ret_ref_dt = parse_strict_iso_dt(ret_rel) or parse_strict_iso_dt(prev_ok)
    age_h, stale_state = classify_staleness(ret_ref_dt, now_dt) if has_retained else (None, "unavailable")

    st = {
        "status": "failed_public_tests",
        "lastResult": "failed_public_tests",
        "recoveryState": "degraded_using_backup" if has_retained else "failed_no_backup",
        "catalogDateReleased": ret_rel,
        "catalogVersion": ret_ver,
        "totalCount": ret_count,
        "lastDownloadSuccessUtc": prev_dl,
        "lastSuccessfulCheckUtc": prev_ok,
        "lastSuccessfulSyncUtc": prev_ok,
        "lastContentChangeUtc": prev_change,
        "lastAttemptAtUtc": now_iso,
        "lastErrorAtUtc": now_iso,
        "consecutiveFailures": prev_consec + 1,
        "ageHours": age_h,
        "stalenessState": stale_state,
        "rejectedCandidateVersion": candidate.get("catalogVersion"),
        "rejectedCandidateTotalCount": candidate.get("totalCount"),
        "rejectedCandidateDateReleased": candidate.get("catalogDateReleased"),
        "previousBackupError": None if has_retained else retained_err,
        "error": reason,
    }
    write_sync_status(status_path, st)
    try:
        pre_run_path.unlink(missing_ok=True)
    except OSError:
        pass
    return st


def plan_workflow_persistence(updater_rc: int, public_tests_ok: bool, public_changed: bool) -> dict[str, Any]:
    """Pure decision model matching .github/workflows/daily-update.yml persistence behavior."""
    if updater_rc != 0:
        return {"persist_public": False, "persist_ops_status": True, "workflow_exit_code": updater_rc}
    if not public_tests_ok:
        return {"persist_public": False, "persist_ops_status": True, "workflow_exit_code": 1}
    return {
        "persist_public": bool(public_changed),
        "persist_ops_status": True,
        "workflow_exit_code": 0,
    }


def main() -> int:
    import sys
    if len(sys.argv) >= 2 and sys.argv[1] == "--record-test-failure":
        msg = sys.argv[2] if len(sys.argv) >= 3 else "Public verification tests failed"
        record_public_test_failure(msg)
        return 0
    rc, _ = run_update()
    return rc


if __name__ == "__main__":
    raise SystemExit(main())
