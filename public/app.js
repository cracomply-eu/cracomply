(() => {
  "use strict";

  const CHECKOUT_URL = "https://buy.polar.sh/polar_cl_HVaVOdWroJ53R4YvIbep2XioAocwDIyXGFNAI49lPSZ";
  const OSV_BATCH_URL = "https://api.osv.dev/v1/querybatch";
  const OSV_VULN_URL = "https://api.osv.dev/v1/vulns/";
  const CRA_FULL_DEADLINE = new Date("2027-12-11T00:00:00Z");

  let kevSet = new Set();
  let kevRecent = [];
  let lastScanContext = null;

  const I18N = {
    en: {
      nav_scanner: "Scanner",
      nav_tools: "Tools & KEV",
      nav_pro: "Pricing",
      hero_badge: "Art. 14 24h ENISA Reporting Active · Full Deadline Dec 11, 2027",
      hero_title: "EU Cyber Resilience Act audit, built for engineering teams.",
      hero_sub: "Inspect 10 dependency formats locally in your browser. Export CycloneDX 1.5 SBOMs, OpenVEX statements, CVSS patch intelligence, and Article 14 KEV alerts in seconds.",
      hero_cta_free: "Start Free Scan",
      hero_cta_pro: "Pro Compliance Kit — €39",
      hero_manual: "Read Manual",
      scanner_title: "SBOM & Vulnerability Scanner",
      drop_title: "Drop a dependency manifest or SBOM here",
      btn_choose: "Select File",
      pro_title: "Free Scanner or €39 Complete Compliance Kit",
    },
    es: {
      nav_scanner: "Escáner",
      nav_tools: "Herramientas y KEV",
      nav_pro: "Precios",
      hero_badge: "Reporte ENISA 24h (Art. 14) Activo · Plazo Total 11 Dic 2027",
      hero_title: "Auditoría EU Cyber Resilience Act, diseñada para equipos técnicos.",
      hero_sub: "Analiza 10 formatos en tu navegador sin subir código. Exporta SBOM CycloneDX 1.5, OpenVEX, parches CVSS y alertas KEV del Artículo 14 en segundos.",
      hero_cta_free: "Iniciar Escaneo Gratis",
      hero_cta_pro: "Kit Pro de Cumplimiento — 39 €",
      hero_manual: "Ver Manual",
      scanner_title: "Escáner de SBOM y Vulnerabilidades",
      drop_title: "Arrastra aquí tu archivo de dependencias o SBOM",
      btn_choose: "Seleccionar Archivo",
      pro_title: "Escáner Gratuito o Kit Completo de Cumplimiento (39 €)",
    },
    de: {
      nav_scanner: "Scanner",
      nav_tools: "Tools & KEV",
      nav_pro: "Preise",
      hero_badge: "Art. 14 24h-ENISA-Meldepflicht aktiv · Frist 11. Dez. 2027",
      hero_title: "EU Cyber Resilience Act Audit für Entwicklungsteams.",
      hero_sub: "Prüfen Sie 10 Formate lokal im Browser. Exportieren Sie CycloneDX 1.5 SBOMs, OpenVEX, CVSS-Patches und Art.-14-KEV-Warnungen in Sekunden.",
      hero_cta_free: "Kostenlosen Scan starten",
      hero_cta_pro: "Pro Compliance Kit — 39 €",
      hero_manual: "Handbuch",
      scanner_title: "SBOM- & Schwachstellen-Scanner",
      drop_title: "Manifest oder SBOM hier ablegen",
      btn_choose: "Datei wählen",
      pro_title: "Kostenloser Scanner oder 39 € Compliance Kit",
    },
    fr: {
      nav_scanner: "Scanner",
      nav_tools: "Outils & KEV",
      nav_pro: "Tarifs",
      hero_badge: "Notification ENISA 24h (Art. 14) active · Échéance 11 déc. 2027",
      hero_title: "Audit EU Cyber Resilience Act conçu pour les équipes techniques.",
      hero_sub: "Analysez 10 formats en local dans votre navigateur. Exportez SBOM CycloneDX 1.5, OpenVEX, correctifs CVSS et alertes KEV Art. 14 en quelques secondes.",
      hero_cta_free: "Lancer l'audit gratuit",
      hero_cta_pro: "Kit Pro Conformité — 39 €",
      hero_manual: "Manuel",
      scanner_title: "Scanner SBOM & Vulnérabilités",
      drop_title: "Déposez un manifeste ou SBOM ici",
      btn_choose: "Choisir un fichier",
      pro_title: "Scanner Gratuit ou Kit Conformité Complet (39 €)",
    },
    it: {
      nav_scanner: "Scanner",
      nav_tools: "Strumenti & KEV",
      nav_pro: "Prezzi",
      hero_badge: "Notifica ENISA 24h (Art. 14) attiva · Scadenza 11 dic. 2027",
      hero_title: "Audit EU Cyber Resilience Act per team di sviluppo.",
      hero_sub: "Analizza 10 formati in locale nel browser. Esporta SBOM CycloneDX 1.5, OpenVEX, patch CVSS e avvisi KEV Art. 14 in pochi secondi.",
      hero_cta_free: "Avvia Scansione Gratuita",
      hero_cta_pro: "Kit Pro Conformità — 39 €",
      hero_manual: "Manuale",
      scanner_title: "Scanner SBOM e Vulnerabilità",
      drop_title: "Trascina qui il file di dipendenze o SBOM",
      btn_choose: "Seleziona File",
      pro_title: "Scanner Gratuito o Kit Completo (39 €)",
    },
    nl: {
      nav_scanner: "Scanner",
      nav_tools: "Tools & KEV",
      nav_pro: "Prijzen",
      hero_badge: "Art. 14 24u ENISA-meldplicht actief · Deadline 11 dec. 2027",
      hero_title: "EU Cyber Resilience Act audit voor engineeringteams.",
      hero_sub: "Inspecteer 10 formaten lokaal in uw browser. Exporteer CycloneDX 1.5 SBOM, OpenVEX, CVSS-patches en Art. 14 KEV-meldingen binnen seconden.",
      hero_cta_free: "Start Gratis Scan",
      hero_cta_pro: "Pro Compliance Kit — €39",
      hero_manual: "Handleiding",
      scanner_title: "SBOM & Kwetsbaarhedenscanner",
      drop_title: "Sleep een manifest of SBOM hierheen",
      btn_choose: "Kies Bestand",
      pro_title: "Gratis Scanner of €39 Compliance Kit",
    },
  };

  function applyLang(lang) {
    const dict = I18N[lang] || I18N.en;
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (dict[k]) el.textContent = dict[k];
    });
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  async function sha256Hex(text) {
    if (!crypto.subtle) return "unavailable-in-non-https";
    const buf = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function updateCountdown() {
    const days = Math.max(0, Math.ceil((CRA_FULL_DEADLINE - new Date()) / 86400000));
    const el = document.getElementById("craCountdown");
    if (el) el.textContent = `${days} days`;
  }

  async function loadKevDataset() {
    try {
      const resp = await fetch("data/kev-cra.json", { cache: "no-store" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      kevSet = new Set(data.cveIds || []);
      kevRecent = data.recent || [];
      document.getElementById("kevTotalStat").textContent = String(data.totalCount || kevSet.size);
      document.getElementById("kevUpdatedStat").textContent = `Catalog ${data.catalogVersion || (data.updatedAtUtc || "").slice(0, 10)}`;
      renderKevTable();
    } catch (err) {
      document.getElementById("kevTotalStat").textContent = "Offline";
      document.getElementById("kevTableBody").innerHTML = `<tr><td colspan="5" class="muted">Could not load KEV dataset (${escapeHtml(err.message)}).</td></tr>`;
    }
  }

  function renderKevTable() {
    const q = (document.getElementById("kevSearch").value || "").trim().toLowerCase();
    const ransomOnly = document.getElementById("kevRansomOnly").checked;
    const filtered = kevRecent.filter((item) => {
      if (ransomOnly && item.knownRansomwareCampaignUse !== "Known") return false;
      if (!q) return true;
      return `${item.cveID} ${item.vendorProject} ${item.product} ${item.vulnerabilityName}`.toLowerCase().includes(q);
    });
    const tbody = document.getElementById("kevTableBody");
    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="muted">No matching KEV entries found.</td></tr>`;
      return;
    }
    tbody.innerHTML = filtered.slice(0, 80).map((item) => `
      <tr>
        <td><a href="https://nvd.nist.gov/vuln/detail/${encodeURIComponent(item.cveID)}" target="_blank" rel="noopener"><code>${escapeHtml(item.cveID)}</code></a></td>
        <td><strong>${escapeHtml(item.vendorProject)}</strong><br><span class="muted small">${escapeHtml(item.product)}</span></td>
        <td>${escapeHtml(item.vulnerabilityName)}</td>
        <td>${escapeHtml(item.dateAdded)}</td>
        <td>${item.knownRansomwareCampaignUse === "Known" ? '<span class="tag-kev">Known</span>' : '<span class="muted small">Unknown</span>'}</td>
      </tr>
    `).join("");
  }

  function parseManifest(filename, text) {
    const lower = filename.toLowerCase();
    const map = new Map();
    const add = (ecosystem, name, version) => {
      if (!name || !version) return;
      map.set(`${ecosystem}|${name}|${version}`, { ecosystem, name, version });
    };

    if (lower.endsWith(".json")) {
      const data = JSON.parse(text);
      if (data.bomFormat === "CycloneDX" && Array.isArray(data.components)) {
        for (const c of data.components) {
          let eco = "npm";
          if (c.purl) {
            if (c.purl.startsWith("pkg:pypi/")) eco = "PyPI";
            else if (c.purl.startsWith("pkg:golang/")) eco = "Go";
            else if (c.purl.startsWith("pkg:cargo/")) eco = "crates.io";
            else if (c.purl.startsWith("pkg:composer/")) eco = "Packagist";
            else if (c.purl.startsWith("pkg:maven/")) eco = "Maven";
            else if (c.purl.startsWith("pkg:gem/")) eco = "RubyGems";
          }
          add(eco, c.name, c.version);
        }
      } else if (data.spdxVersion && Array.isArray(data.packages)) {
        for (const p of data.packages) {
          if (p.name && p.versionInfo) add("npm", p.name, p.versionInfo);
        }
      } else if (data.packages && typeof data.packages === "object" && !Array.isArray(data.packages)) {
        for (const [pkgPath, meta] of Object.entries(data.packages)) {
          if (!pkgPath || !meta || typeof meta !== "object") continue;
          const name = meta.name || pkgPath.split("node_modules/").pop();
          if (name && meta.version) add("npm", name, meta.version);
        }
      } else if (data.dependencies && typeof data.dependencies === "object") {
        for (const [name, meta] of Object.entries(data.dependencies)) {
          if (typeof meta === "string") {
            const clean = meta.replace(/^[\^~>=<\s]+/, "").split(" ")[0];
            if (/^\d+\.\d+/.test(clean)) add("npm", name, clean);
          } else if (meta && meta.version) {
            add("npm", name, meta.version);
          }
        }
      } else if (Array.isArray(data.packages) || Array.isArray(data["packages-dev"])) {
        for (const key of ["packages", "packages-dev"]) {
          for (const p of (data[key] || [])) {
            if (p.name && p.version) add("Packagist", p.name, String(p.version).replace(/^v/, ""));
          }
        }
      }
    } else if (lower.endsWith("pom.xml") || lower.endsWith(".xml")) {
      const xml = new DOMParser().parseFromString(text, "application/xml");
      xml.querySelectorAll("dependency").forEach((dep) => {
        const g = dep.querySelector("groupId")?.textContent?.trim();
        const a = dep.querySelector("artifactId")?.textContent?.trim();
        const v = dep.querySelector("version")?.textContent?.trim();
        if (g && a && v && !v.startsWith("${")) add("Maven", `${g}:${a}`, v);
      });
    } else if (lower.includes("poetry.lock")) {
      for (const block of text.split("[[package]]").slice(1)) {
        const nm = block.match(/^\s*name\s*=\s*"([^"]+)"/m);
        const vm = block.match(/^\s*version\s*=\s*"([^"]+)"/m);
        if (nm && vm) add("PyPI", nm[1], vm[1]);
      }
    } else if (lower.includes("requirements")) {
      for (const raw of text.split(/\r?\n/)) {
        const line = raw.split("#")[0].trim();
        const m = line.match(/^([A-Za-z0-9_.\-]+)(?:\[.*?\])?\s*(?:==|>=|~=)\s*([A-Za-z0-9_.\-+!]+)/);
        if (m) add("PyPI", m[1], m[2]);
      }
    } else if (lower.endsWith("go.mod")) {
      let inBlock = false;
      for (const raw of text.split(/\r?\n/)) {
        const line = raw.split("//")[0].trim();
        if (line.startsWith("require (")) { inBlock = true; continue; }
        if (inBlock && line === ")") { inBlock = false; continue; }
        const body = line.startsWith("require ") ? line.slice(8).trim() : (inBlock ? line : "");
        const parts = body.split(/\s+/);
        if (parts.length >= 2 && parts[1].startsWith("v")) add("Go", parts[0], parts[1].replace(/^v/, ""));
      }
    } else if (lower.endsWith("cargo.lock")) {
      for (const block of text.split("[[package]]").slice(1)) {
        const nm = block.match(/^\s*name\s*=\s*"([^"]+)"/m);
        const vm = block.match(/^\s*version\s*=\s*"([^"]+)"/m);
        if (nm && vm) add("crates.io", nm[1], vm[1]);
      }
    } else if (lower.endsWith("gemfile.lock")) {
      let inSpecs = false;
      for (const raw of text.split(/\r?\n/)) {
        if (raw.trim() === "specs:") { inSpecs = true; continue; }
        if (inSpecs) {
          if (!raw.startsWith("    ")) { if (raw.trim() && !raw.startsWith(" ")) inSpecs = false; continue; }
          const m = raw.match(/^\s{4}([A-Za-z0-9_.\-]+)\s+\(([^)]+)\)/);
          if (m) add("RubyGems", m[1], m[2].split("-")[0]);
        }
      }
    } else if (lower.endsWith("composer.lock")) {
      const data = JSON.parse(text);
      for (const key of ["packages", "packages-dev"]) {
        for (const p of (data[key] || [])) {
          if (p.name && p.version) add("Packagist", p.name, String(p.version).replace(/^v/, ""));
        }
      }
    }
    return Array.from(map.values());
  }

  function buildPurl(d) {
    const ecoMap = { npm: "npm", PyPI: "pypi", Go: "golang", "crates.io": "cargo", Packagist: "composer", Maven: "maven", RubyGems: "gem" };
    const eco = ecoMap[d.ecosystem] || d.ecosystem.toLowerCase();
    const name = eco === "maven" ? d.name.replace(":", "/") : d.name;
    return `pkg:${eco}/${name}@${d.version}`;
  }

  function buildCycloneDx(productName, deps) {
    return {
      bomFormat: "CycloneDX",
      specVersion: "1.5",
      serialNumber: `urn:uuid:${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
      version: 1,
      metadata: {
        timestamp: new Date().toISOString(),
        tools: [{ vendor: "CRAComply", name: "WebSBOMScanner", version: "2.0.0" }],
        component: { type: "application", name: productName },
      },
      components: deps.map((d) => ({ type: "library", name: d.name, version: d.version, purl: buildPurl(d) })),
    };
  }

  function buildOpenVex(productName, findings) {
    return {
      "@context": "https://openvex.dev/ns/v0.2.0",
      "@id": `https://cracomply.pages.dev/vex/${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
      author: productName,
      timestamp: new Date().toISOString(),
      version: 1,
      statements: findings.map((f) => ({
        vulnerability: { name: f.cve || f.id },
        products: [{ "@id": `pkg:generic/${productName}`, subcomponents: [{ "@id": f.purl }] }],
        status: "under_investigation",
        action_statement: f.fixed ? `Upgrade ${f.package} to ${f.fixed} to remediate.` : "Evaluate exploitability under EU CRA Annex I.",
      })),
    };
  }

  function classifySeverity(vulnObj) {
    const dbSev = (vulnObj?.database_specific?.severity || "").toUpperCase();
    if (["CRITICAL", "HIGH", "MODERATE", "MEDIUM", "LOW"].includes(dbSev)) {
      return dbSev === "MODERATE" ? "MEDIUM" : dbSev;
    }
    return "MEDIUM";
  }

  function extractFixedVersion(vulnObj, pkgName) {
    for (const aff of (vulnObj?.affected || [])) {
      if (aff?.package?.name && aff.package.name.toLowerCase() !== pkgName.toLowerCase()) continue;
      for (const rng of (aff.ranges || [])) {
        for (const ev of (rng.events || [])) {
          if (ev.fixed) return ev.fixed;
        }
      }
    }
    return "Check advisory";
  }

  async function enrichAdvisories(findings) {
    const uniqueIds = Array.from(new Set(findings.map((f) => f.id))).slice(0, 35);
    const details = new Map();
    await Promise.all(
      uniqueIds.map(async (id) => {
        try {
          const r = await fetch(`${OSV_VULN_URL}${encodeURIComponent(id)}`);
          if (r.ok) details.set(id, await r.json());
        } catch (_) {}
      })
    );
    for (const f of findings) {
      const obj = details.get(f.id);
      if (obj) {
        f.severity = classifySeverity(obj);
        f.fixed = extractFixedVersion(obj, f.package);
        f.aliases = obj.aliases || f.aliases || [];
        f.cve = f.aliases.find((a) => a.startsWith("CVE-")) || f.id;
        if ([f.id, ...f.aliases].some((id) => kevSet.has(id))) f.isKev = true;
      }
    }
  }

  async function scanDependencies(filename, text) {
    const status = document.getElementById("scanStatus");
    const results = document.getElementById("scanResults");
    status.classList.remove("hidden");
    results.classList.add("hidden");
    status.textContent = `Parsing ${filename} locally & computing SHA-256 audit hash...`;

    let deps = [];
    try {
      deps = parseManifest(filename, text);
    } catch (err) {
      status.textContent = `Error parsing ${filename}: ${err.message}`;
      return;
    }
    if (!deps.length) {
      status.textContent = `No pinned dependencies found in ${filename}. Supported: package-lock.json, package.json, requirements.txt, poetry.lock, go.mod, Cargo.lock, composer.lock, pom.xml, Gemfile.lock, CycloneDX, SPDX.`;
      return;
    }

    const digest = await sha256Hex(text);
    const productName = filename.replace(/\.[^.]+$/, "");
    const sbom = buildCycloneDx(productName, deps);
    status.textContent = `Parsed ${deps.length} dependencies. Querying OSV.dev & enriching CVSS / patched versions...`;

    const findings = [];
    try {
      for (let i = 0; i < deps.length; i += 100) {
        const chunk = deps.slice(i, i + 100);
        const resp = await fetch(OSV_BATCH_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            queries: chunk.map((d) => ({ package: { name: d.name, ecosystem: d.ecosystem }, version: d.version })),
          }),
        });
        if (!resp.ok) throw new Error(`OSV API HTTP ${resp.status}`);
        const data = await resp.json();
        (data.results || []).forEach((res, idx) => {
          const dep = chunk[idx];
          for (const v of (res.vulns || [])) {
            findings.push({
              package: dep.name,
              version: dep.version,
              ecosystem: dep.ecosystem,
              purl: buildPurl(dep),
              id: v.id,
              cve: v.id,
              aliases: v.aliases || [],
              severity: "MEDIUM",
              fixed: "Check advisory",
              isKev: kevSet.has(v.id),
            });
          }
        });
      }
      if (findings.length) await enrichAdvisories(findings);
    } catch (err) {
      status.textContent = `SBOM ready (${deps.length} deps), but OSV lookup failed: ${err.message}`;
    }

    const kevHits = findings.filter((f) => f.isKev);
    const sevCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    findings.forEach((f) => { sevCounts[f.severity] = (sevCounts[f.severity] || 0) + 1; });

    const score = Math.max(5, 100 - sevCounts.CRITICAL * 14 - sevCounts.HIGH * 7 - sevCounts.MEDIUM * 3 - kevHits.length * 25 - 15);
    const vex = buildOpenVex(productName, findings);
    lastScanContext = { filename, productName, digest, deps, findings, kevHits, sevCounts, score, sbom, vex };

    document.getElementById("scannedFileName").textContent = filename;
    document.getElementById("scannedFileHash").textContent = digest;
    document.getElementById("scoreValue").textContent = `${score}`;
    const ring = document.getElementById("gaugeRing");
    if (ring) {
      const circ = 314;
      ring.style.strokeDashoffset = String(circ - (circ * score) / 100);
      ring.style.stroke = score >= 75 ? "#10b981" : score >= 45 ? "#f59e0b" : "#ef4444";
    }
    document.getElementById("depCount").textContent = String(deps.length);
    document.getElementById("vulnCount").textContent = String(findings.length);
    document.getElementById("critHighCount").textContent = String(sevCounts.CRITICAL + sevCounts.HIGH);
    document.getElementById("kevHitCount").textContent = String(kevHits.length);

    const total = Math.max(1, findings.length);
    document.getElementById("sevBar").innerHTML = findings.length
      ? `<div class="sev-seg sev-crit" style="width:${(sevCounts.CRITICAL / total) * 100}%"></div>
         <div class="sev-seg sev-high" style="width:${(sevCounts.HIGH / total) * 100}%"></div>
         <div class="sev-seg sev-med" style="width:${(sevCounts.MEDIUM / total) * 100}%"></div>
         <div class="sev-seg sev-low" style="width:${(sevCounts.LOW / total) * 100}%"></div>`
      : `<div class="sev-seg sev-clean" style="width:100%"></div>`;

    const banner = document.getElementById("art14Banner");
    if (kevHits.length) {
      banner.classList.remove("hidden");
      banner.innerHTML = `<strong>CRA ARTICLE 14 ALERT (24h ENISA DEADLINE):</strong> ${kevHits.length} actively exploited CISA KEV match(es) detected (${escapeHtml(kevHits.map((k) => k.cve).join(", "))}). Under EU CRA Article 14 (active since Sept 11, 2026), verify exploitability immediately and submit an ENISA early warning within 24 hours.`;
    } else {
      banner.classList.add("hidden");
    }

    const gaps = [
      { ok: true, text: `✓ CycloneDX 1.5 + OpenVEX (${deps.length} deps)` },
      { ok: kevHits.length === 0, text: kevHits.length ? `⚠ ${kevHits.length} Art. 14 KEV Trigger(s)` : "✓ Zero Art. 14 KEV Exploits" },
      { ok: sevCounts.CRITICAL + sevCounts.HIGH === 0, text: sevCounts.CRITICAL + sevCounts.HIGH ? `⚠ ${sevCounts.CRITICAL} Critical / ${sevCounts.HIGH} High` : "✓ Zero Critical/High CVEs" },
      { ok: false, text: "⚠ Missing Annex VII Technical File" },
      { ok: false, text: "⚠ Missing Annex V EU Declaration" },
    ];
    const gapChips = document.getElementById("gapChips");
    if (gapChips) gapChips.innerHTML = gaps.map((g) => `<span class="chip ${g.ok ? "ok" : ""}">${escapeHtml(g.text)}</span>`).join("");

    const sevOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    findings.sort((a, b) => (b.isKev - a.isKev) || ((sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9)));

    const tbody = document.getElementById("vulnTableBody");
    if (!findings.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="muted">No known vulnerabilities found in OSV.dev for these ${deps.length} packages.</td></tr>`;
    } else {
      tbody.innerHTML = findings.slice(0, 150).map((f) => `
        <tr>
          <td><code>${escapeHtml(f.package)}@${escapeHtml(f.version)}</code></td>
          <td><span class="muted small">${escapeHtml(f.ecosystem)}</span></td>
          <td><a href="https://osv.dev/vulnerability/${encodeURIComponent(f.id)}" target="_blank" rel="noopener"><code>${escapeHtml(f.cve)}</code></a></td>
          <td><span class="sev-${escapeHtml(f.severity)}">${escapeHtml(f.severity)}</span></td>
          <td><code>${escapeHtml(f.fixed)}</code></td>
          <td>${f.isKev ? '<span class="tag-kev">24h Art.14</span>' : '<span class="tag-ok">No</span>'}</td>
        </tr>
      `).join("");
    }

    status.classList.add("hidden");
    results.classList.remove("hidden");
  }

  function downloadJson(name, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportExecutivePdf() {
    if (!lastScanContext) return;
    const c = lastScanContext;
    const rows = c.findings.slice(0, 100).map((f) =>
      `<tr><td>${escapeHtml(f.package)}@${escapeHtml(f.version)}</td><td>${escapeHtml(f.cve)}</td><td>${escapeHtml(f.severity)}</td><td>${escapeHtml(f.fixed)}</td><td>${f.isKev ? "YES (24h Art.14)" : "No"}</td></tr>`
    ).join("");
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>EU CRA Executive Audit Report — ${escapeHtml(c.productName)}</title>
      <style>body{font-family:system-ui,sans-serif;color:#111;padding:2rem;max-width:900px;margin:0 auto}h1{margin:0 0 .3rem}table{width:100%;border-collapse:collapse;margin-top:1rem;font-size:.88rem}th,td{border:1px solid #cbd5e1;padding:.45rem .6rem;text-align:left}th{background:#f1f5f9}.meta{background:#f8fafc;border:1px solid #cbd5e1;padding:.9rem;border-radius:8px;margin:1rem 0;font-size:.9rem}</style>
      </head><body>
      <h1>EU Cyber Resilience Act — Executive Audit Report</h1>
      <p>Generated by CRAComply v2.0 (Regulation (EU) 2024/2847) · ${new Date().toISOString()}</p>
      <div class="meta">
        <strong>Manifest:</strong> ${escapeHtml(c.filename)}<br>
        <strong>SHA-256 Digest:</strong> <code>${escapeHtml(c.digest)}</code><br>
        <strong>CRA Readiness Score:</strong> ${c.score}/100 | <strong>Components:</strong> ${c.deps.length} | <strong>Vulnerabilities:</strong> ${c.findings.length} (Critical: ${c.sevCounts.CRITICAL}, High: ${c.sevCounts.HIGH}, KEV Art.14: ${c.kevHits.length})
      </div>
      <table><thead><tr><th>Component</th><th>Advisory</th><th>Severity</th><th>Fixed Version</th><th>Art. 14 KEV</th></tr></thead><tbody>${rows || '<tr><td colspan="5">Zero known vulnerabilities detected.</td></tr>'}</tbody></table>
      <script>window.onload=()=>window.print();</script></body></html>`);
    win.document.close();
  }

  function updateClassifier() {
    const type = document.getElementById("prodType").value;
    const inEu = document.getElementById("soldInEu").checked;
    const box = document.getElementById("classifierResult");
    if (!inEu) {
      box.innerHTML = `<strong>Out of CRA Scope:</strong> Products not placed commercially on the EU market are generally outside CRA scope.`;
      return;
    }
    const map = {
      default: `<strong>Default Category (~90% of software) — Module A Self-Assessment:</strong> No Notified Body required. You MUST maintain an Annex VII Technical File, CycloneDX/SPDX SBOM, EU Declaration of Conformity (Annex V), CE marking, and 24h ENISA Art. 14 reporting. <em>Covered 100% by our €39 Pro Kit v2.0.</em>`,
      class1: `<strong>Important Product — Class I (Annex III):</strong> Self-assessment (Module A) is permitted if you apply harmonised EU standards in full; otherwise third-party Notified Body assessment is required.`,
      class2: `<strong>Important Product — Class II (Annex III):</strong> Mandatory third-party conformity assessment by a Notified Body (Module B+C or H) plus Annex VII Technical File &amp; 24h ENISA reporting.`,
      critical: `<strong>Critical Product (Annex IV):</strong> Requires European cybersecurity certification (EUCC) or third-party Notified Body assessment alongside full CRA documentation.`,
    };
    box.innerHTML = map[type] || map.default;
  }

  function updateAnnexVPreview() {
    const comp = document.getElementById("pvCompany").value.trim() || "[COMPANY]";
    const prod = document.getElementById("pvProduct").value.trim() || "[PRODUCT]";
    const sup = document.getElementById("pvSupport").value || "2031-12-31";
    document.getElementById("annexVPreview").textContent =
`EU DECLARATION OF CONFORMITY (Annex V — Regulation (EU) 2024/2847)

1. Product with Digital Elements: ${prod}
2. Manufacturer: ${comp}
3. Issued under the sole responsibility of the manufacturer.
4. Conformity: The object described above is in conformity with
   Regulation (EU) 2024/2847 (EU Cyber Resilience Act).
5. Security Support Period End Date: ${sup}
6. Date of issue: ${new Date().toISOString().slice(0, 10)}

[Full editable Annex V, Annex VII, Art. 14 Playbook, SECURITY.md &
 OpenVEX Offline Generator included in CRAComply Pro Kit v2.0 — €39]`;
  }

  function init() {
    updateCountdown();
    loadKevDataset();
    updateClassifier();
    updateAnnexVPreview();

    const checkoutBtn = document.getElementById("checkoutBtn");
    if (checkoutBtn) checkoutBtn.href = CHECKOUT_URL;

    document.getElementById("langSelect").addEventListener("change", (e) => applyLang(e.target.value));
    document.getElementById("kevSearch").addEventListener("input", renderKevTable);
    document.getElementById("kevRansomOnly").addEventListener("change", renderKevTable);
    document.getElementById("prodType").addEventListener("change", updateClassifier);
    document.getElementById("soldInEu").addEventListener("change", updateClassifier);
    ["pvCompany", "pvProduct", "pvSupport"].forEach((id) => document.getElementById(id).addEventListener("input", updateAnnexVPreview));

    const dropzone = document.getElementById("dropzone");
    const fileInput = document.getElementById("fileInput");
    document.getElementById("browseBtn").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) scanDependencies(file.name, await file.text());
    });
    dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", async (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      const file = e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) scanDependencies(file.name, await file.text());
    });

    document.getElementById("demoBtn").addEventListener("click", () => {
      const samplePkgLock = JSON.stringify({
        name: "enterprise-demo-app",
        lockfileVersion: 3,
        packages: {
          "": { name: "enterprise-demo-app", version: "2.4.0" },
          "node_modules/lodash": { version: "4.17.15" },
          "node_modules/axios": { version: "0.21.1" },
          "node_modules/express": { version: "4.17.1" },
          "node_modules/minimist": { version: "1.2.5" },
        },
      });
      scanDependencies("package-lock.json", samplePkgLock);
    });

    const demoKevBtn = document.getElementById("demoKevBtn");
    if (demoKevBtn) {
      demoKevBtn.addEventListener("click", () => {
        const samplePom = `<project><dependencies><dependency><groupId>org.apache.logging.log4j</groupId><artifactId>log4j-core</artifactId><version>2.14.1</version></dependency><dependency><groupId>org.springframework</groupId><artifactId>spring-core</artifactId><version>5.3.17</version></dependency></dependencies></project>`;
        scanDependencies("pom.xml", samplePom);
      });
    }

    // Tabs switcher
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        const target = document.getElementById(btn.getAttribute("data-tab"));
        if (target) target.classList.add("active");
      });
    });

    // Quick Manual modal
    const modal = document.getElementById("manualModal");
    const openManual = () => modal && modal.classList.remove("hidden");
    const closeManual = () => modal && modal.classList.add("hidden");
    ["openManualBtn", "heroManualBtn"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", openManual);
    });
    ["closeManualBtn", "closeManualBackdrop"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", closeManual);
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeManual(); });

    document.getElementById("downloadSbomBtn").addEventListener("click", () => {
      if (lastScanContext) downloadJson("sbom-cyclonedx-1.5.json", lastScanContext.sbom);
    });
    document.getElementById("downloadVexBtn").addEventListener("click", () => {
      if (lastScanContext) downloadJson("product.openvex.json", lastScanContext.vex);
    });
    document.getElementById("printReportBtn").addEventListener("click", exportExecutivePdf);

    const ghBtn = document.getElementById("ghScanBtn");
    const ghInput = document.getElementById("ghRepoInput");
    if (ghBtn && ghInput) {
      ghBtn.addEventListener("click", async () => {
        const raw = ghInput.value.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/^\/+|\/+$/g, "");
        const parts = raw.split("/");
        const status = document.getElementById("scanStatus");
        if (parts.length < 2) {
          status.classList.remove("hidden");
          status.textContent = "Enter a valid public GitHub repository like owner/repo (e.g. expressjs/express).";
          return;
        }
        const [owner, repo] = parts;
        status.classList.remove("hidden");
        status.textContent = `Inspecting public GitHub repository ${owner}/${repo} for dependency manifests...`;
        const candidates = ["package-lock.json", "requirements.txt", "poetry.lock", "go.mod", "Cargo.lock", "composer.lock", "pom.xml", "Gemfile.lock", "package.json"];
        try {
          const listResp = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents`);
          if (!listResp.ok) throw new Error(`GitHub API HTTP ${listResp.status} (check repo name or public visibility)`);
          const files = await listResp.json();
          const byName = new Map((Array.isArray(files) ? files : []).map((f) => [f.name, f]));
          const match = candidates.find((c) => byName.has(c));
          if (!match) throw new Error(`No supported manifest found in root of ${owner}/${repo}.`);
          const dlUrl = byName.get(match).download_url;
          const fileResp = await fetch(dlUrl);
          if (!fileResp.ok) throw new Error(`Could not fetch ${match} (HTTP ${fileResp.status})`);
          const text = await fileResp.text();
          await scanDependencies(`${owner}-${repo}-${match}`, text);
        } catch (err) {
          status.textContent = `GitHub scan error: ${err.message}`;
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
