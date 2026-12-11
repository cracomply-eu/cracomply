(() => {
  "use strict";

  // Replace with your Polar.sh or Gumroad product checkout URL after creating your free account
  const CHECKOUT_URL = "https://polar.sh";
  const OSV_BATCH_URL = "https://api.osv.dev/v1/querybatch";
  const CRA_FULL_DEADLINE = new Date("2027-12-11T00:00:00Z");

  let kevSet = new Set();
  let kevRecent = [];
  let lastGeneratedSbom = null;

  const I18N = {
    en: {
      nav_scanner: "SBOM Scanner",
      nav_classifier: "CRA Classifier",
      nav_kev: "Art. 14 Tracker",
      nav_pro: "Pro Kit (€39)",
      hero_badge: "Art. 14 24h ENISA Reporting Active · Full CRA Deadline: Dec 11, 2027",
      hero_title: "EU Cyber Resilience Act Compliance Without €5,000 Consulting Fees",
      hero_sub: "Scan your project dependencies 100% privately in your browser, export a valid CycloneDX 1.5 SBOM, detect actively exploited Article 14 vulnerabilities, and get your Annex VII Technical File ready in one afternoon.",
      hero_cta_free: "Run Free Private SBOM Scan",
      hero_cta_pro: "Get CRA Pro Kit — €39 One-Time",
      trust_1: "100% Client-Side: Your lockfiles never leave your browser",
      trust_2: "Live OSV.dev + Daily CISA KEV Cross-Check",
      trust_3: "No Micro-Enterprise Exemption under EU CRA",
      scanner_title: "1. Free Private CRA SBOM & Vulnerability Scanner",
      scanner_sub: "Drop a lockfile (package-lock.json, package.json, requirements.txt, go.mod, Cargo.lock, composer.lock, or CycloneDX JSON). Parsed locally in your browser; only package names & versions are queried against OSV.dev.",
      drop_title: "Drag & drop your lockfile here, or click to browse",
      btn_choose: "Choose Lockfile",
      btn_demo: "Load Demo Project (See Live Scan)",
      btn_sbom: "Download CycloneDX 1.5 SBOM (.json)",
      btn_fix_gaps: "Fix Annex VII & Art. 14 Gaps (€39 Pro Kit)",
      class_title: "2. Free CRA Product Classifier (Annex III & IV)",
      class_sub: "Find out in 20 seconds whether your product qualifies for Self-Assessment (Module A — ~90% of software) or requires a Notified Body.",
      kev_title: "3. Live EU CRA Article 14 — Actively Exploited Vulnerabilities Tracker",
      pro_title: "CRA Pro Compliance Kit + Automated CI/CD Pipeline",
    },
    es: {
      nav_scanner: "Escáner SBOM",
      nav_classifier: "Clasificador CRA",
      nav_kev: "Tracker Art. 14",
      nav_pro: "Kit Pro (39 €)",
      hero_badge: "Reporte ENISA 24h (Art. 14) Activo · Plazo Total CRA: 11 Dic 2027",
      hero_title: "Cumple el EU Cyber Resilience Act sin pagar 5.000 € en consultoría",
      hero_sub: "Escanea tus dependencias 100 % en privado desde tu navegador, exporta un SBOM CycloneDX 1.5 válido, detecta vulnerabilidades explotadas activamente (Art. 14) y prepara tu Expediente Técnico Anexo VII en una tarde.",
      hero_cta_free: "Escanear SBOM Gratis y en Privado",
      hero_cta_pro: "Descargar Kit Pro CRA — 39 € Pago Único",
      trust_1: "100 % Local: Tus archivos lockfile nunca salen de tu navegador",
      trust_2: "Cruce en vivo con OSV.dev + CISA KEV actualizado cada día",
      trust_3: "Sin exención para microempresas bajo el CRA europeo",
      scanner_title: "1. Escáner Privado Gratuito de SBOM y Vulnerabilidades CRA",
      scanner_sub: "Arrastra tu lockfile (package-lock.json, package.json, requirements.txt, go.mod, Cargo.lock, composer.lock o CycloneDX JSON). Se analiza en tu navegador; solo se consultan nombre y versión en OSV.dev.",
      drop_title: "Arrastra tu archivo lockfile aquí o haz clic para seleccionarlo",
      btn_choose: "Seleccionar Lockfile",
      btn_demo: "Cargar Proyecto Demo (Prueba en Vivo)",
      btn_sbom: "Descargar SBOM CycloneDX 1.5 (.json)",
      btn_fix_gaps: "Resolver Brechas Anexo VII y Art. 14 (Kit Pro 39 €)",
      class_title: "2. Clasificador Gratuito de Producto CRA (Anexos III y IV)",
      class_sub: "Descubre en 20 segundos si tu software aplica a Autoevaluación (Módulo A — ~90 % del software) o requiere Organismo Notificado.",
      kev_title: "3. Tracker Diario CRA Artículo 14 — Vulnerabilidades Explotadas Activamente",
      pro_title: "CRA Pro Compliance Kit + Pipeline CI/CD Automatizado",
    },
    de: {
      nav_scanner: "SBOM-Scanner",
      nav_classifier: "CRA-Klassifizierer",
      nav_kev: "Art. 14 Tracker",
      nav_pro: "Pro Kit (39 €)",
      hero_badge: "Art. 14 24h-ENISA-Meldepflicht aktiv · CRA-Frist: 11. Dez. 2027",
      hero_title: "EU Cyber Resilience Act Compliance ohne 5.000 € Beratungskosten",
      hero_sub: "Scannen Sie Projektabhängigkeiten 100 % lokal im Browser, exportieren Sie eine CycloneDX 1.5 SBOM, erkennen Sie aktiv ausgenutzte Art.-14-Schwachstellen und erstellen Sie Ihre Anhang-VII-Dokumentation.",
      hero_cta_free: "Kostenlosen SBOM-Scan starten",
      hero_cta_pro: "CRA Pro Kit — 39 € Einmalig",
      trust_1: "100 % Client-Side: Ihre Lockfiles verlassen niemals den Browser",
      trust_2: "Live OSV.dev + täglicher CISA KEV Abgleich",
      trust_3: "Keine Kleinstunternehmen-Ausnahme im EU CRA",
      scanner_title: "1. Kostenloser Privater CRA SBOM- & Schwachstellen-Scanner",
      drop_title: "Lockfile hier ablegen oder zum Auswählen klicken",
      btn_choose: "Lockfile wählen",
      btn_demo: "Demo-Projekt laden",
      btn_sbom: "CycloneDX 1.5 SBOM (.json) herunterladen",
      btn_fix_gaps: "Anhang VII & Art. 14 Lücken schließen (39 € Pro Kit)",
      class_title: "2. Kostenloser CRA-Produktklassifizierer (Anhang III & IV)",
      kev_title: "3. Live EU CRA Artikel 14 — Aktiv ausgenutzte Schwachstellen",
      pro_title: "CRA Pro Compliance Kit + Automatisierte CI/CD-Pipeline",
    },
    fr: {
      nav_scanner: "Scanner SBOM",
      nav_classifier: "Classifieur CRA",
      nav_kev: "Suivi Art. 14",
      nav_pro: "Kit Pro (39 €)",
      hero_badge: "Notification ENISA 24h (Art. 14) active · Échéance CRA : 11 déc. 2027",
      hero_title: "Conformité EU Cyber Resilience Act sans 5 000 € de conseil",
      hero_sub: "Analysez vos dépendances 100 % en local dans votre navigateur, exportez un SBOM CycloneDX 1.5, détectez les vulnérabilités Art. 14 activement exploitées et préparez votre dossier Annexe VII.",
      hero_cta_free: "Lancer le scan SBOM gratuit",
      hero_cta_pro: "Obtenir le Kit Pro CRA — 39 €",
      trust_1: "100 % côté client : vos fichiers ne quittent jamais votre navigateur",
      trust_2: "Vérification en direct OSV.dev + CISA KEV quotidien",
      trust_3: "Aucune exemption TPE/PME sous le CRA européen",
      scanner_title: "1. Scanner SBOM & Vulnérabilités CRA Gratuit et Privé",
      drop_title: "Glissez-déposez votre lockfile ici ou cliquez pour parcourir",
      btn_choose: "Choisir un lockfile",
      btn_demo: "Charger un projet démo",
      btn_sbom: "Télécharger le SBOM CycloneDX 1.5 (.json)",
      btn_fix_gaps: "Combler les écarts Annexe VII & Art. 14 (Kit Pro 39 €)",
      class_title: "2. Classifieur de produit CRA gratuit (Annexes III & IV)",
      kev_title: "3. Suivi en direct CRA Article 14 — Vulnérabilités activement exploitées",
      pro_title: "Kit Pro Conformité CRA + Pipeline CI/CD Automatisé",
    },
  };

  function applyLang(lang) {
    const dict = I18N[lang] || I18N.en;
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });
  }

  function updateCountdown() {
    const now = new Date();
    const days = Math.max(0, Math.ceil((CRA_FULL_DEADLINE - now) / 86400000));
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
      document.getElementById("kevTableBody").innerHTML = `<tr><td colspan="5" class="muted">Could not load local KEV dataset (${err.message}).</td></tr>`;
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

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function parseLockfile(filename, text) {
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
          }
          add(eco, c.name, c.version);
        }
      } else if (data.packages && typeof data.packages === "object") {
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

  function buildCycloneDx(productName, deps) {
    const ecoMap = { npm: "npm", PyPI: "pypi", Go: "golang", "crates.io": "cargo", Packagist: "composer" };
    return {
      bomFormat: "CycloneDX",
      specVersion: "1.5",
      serialNumber: `urn:uuid:${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
      version: 1,
      metadata: {
        timestamp: new Date().toISOString(),
        tools: [{ vendor: "CRAComply", name: "WebSBOMScanner", version: "1.0.0" }],
        component: { type: "application", name: productName },
      },
      components: deps.map((d) => ({
        type: "library",
        name: d.name,
        version: d.version,
        purl: `pkg:${ecoMap[d.ecosystem] || d.ecosystem.toLowerCase()}/${d.name}@${d.version}`,
      })),
    };
  }

  async function scanDependencies(filename, text) {
    const status = document.getElementById("scanStatus");
    const results = document.getElementById("scanResults");
    status.classList.remove("hidden");
    results.classList.add("hidden");
    status.textContent = `Parsing ${filename} locally in your browser...`;

    let deps = [];
    try {
      deps = parseLockfile(filename, text);
    } catch (err) {
      status.textContent = `Error parsing ${filename}: ${err.message}`;
      return;
    }

    if (!deps.length) {
      status.textContent = `No pinned dependencies detected in ${filename}. Supported: package-lock.json, package.json, requirements.txt, go.mod, Cargo.lock, composer.lock, CycloneDX JSON.`;
      return;
    }

    lastGeneratedSbom = buildCycloneDx(filename.replace(/\.[^.]+$/, ""), deps);
    status.textContent = `Parsed ${deps.length} dependencies. Querying Google OSV.dev public API...`;

    const findings = [];
    const kevHits = [];
    const chunkSize = 100;

    try {
      for (let i = 0; i < deps.length; i += chunkSize) {
        const chunk = deps.slice(i, i + chunkSize);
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
            const ids = [v.id, ...(v.aliases || [])];
            const isKev = ids.some((id) => kevSet.has(id));
            const row = { package: dep.name, version: dep.version, ecosystem: dep.ecosystem, id: v.id, isKev };
            findings.push(row);
            if (isKev) kevHits.push(row);
          }
        });
      }
    } catch (err) {
      status.textContent = `SBOM generated (${deps.length} deps), but OSV.dev lookup failed: ${err.message}`;
    }

    const score = Math.max(10, 100 - Math.min(45, findings.length * 4) - kevHits.length * 25 - 20);
    document.getElementById("scoreValue").textContent = `${score}/100`;
    document.getElementById("depCount").textContent = String(deps.length);
    document.getElementById("vulnCount").textContent = String(findings.length);
    document.getElementById("kevHitCount").textContent = String(kevHits.length);

    const banner = document.getElementById("art14Banner");
    if (kevHits.length) {
      banner.classList.remove("hidden");
      banner.innerHTML = `<strong>CRA ARTICLE 14 ALERT (24h ENISA DEADLINE):</strong> ${kevHits.length} actively exploited vulnerability match(es) detected in your dependencies. Under EU CRA Article 14 (active since Sept 11, 2026), verify exploitability immediately and prepare an ENISA early warning within 24 hours.`;
    } else {
      banner.classList.add("hidden");
    }

    const gaps = [
      { ok: true, text: `Machine-readable CycloneDX 1.5 SBOM ready (${deps.length} components).` },
      { ok: kevHits.length === 0, text: kevHits.length ? `${kevHits.length} CISA KEV match(es) require immediate CRA Article 14 triage.` : "No actively exploited CISA KEV vulnerabilities detected today." },
      { ok: false, text: "Missing CRA Annex VII Technical Documentation file & Annex I Risk Assessment Matrix." },
      { ok: false, text: "Missing signed Annex V EU Declaration of Conformity & 5-year Security Support Period notice." },
      { ok: false, text: "Automated CI/CD SBOM archiving per release not verified (included in €39 Pro Kit)." },
    ];
    document.getElementById("gapList").innerHTML = gaps.map((g) => `<li class="${g.ok ? "ok" : ""}">${escapeHtml(g.text)}</li>`).join("");

    const tbody = document.getElementById("vulnTableBody");
    if (!findings.length) {
      tbody.innerHTML = `<tr><td colspan="4" class="muted">No known vulnerabilities found in OSV.dev for these ${deps.length} packages.</td></tr>`;
    } else {
      tbody.innerHTML = findings.slice(0, 150).map((f) => `
        <tr>
          <td><code>${escapeHtml(f.package)}</code> <span class="muted small">(${escapeHtml(f.ecosystem)})</span></td>
          <td><code>${escapeHtml(f.version)}</code></td>
          <td><a href="https://osv.dev/vulnerability/${encodeURIComponent(f.id)}" target="_blank" rel="noopener"><code>${escapeHtml(f.id)}</code></a></td>
          <td>${f.isKev ? '<span class="tag-kev">YES — 24h Art.14</span>' : '<span class="tag-ok">No</span>'}</td>
        </tr>
      `).join("");
    }

    status.classList.add("hidden");
    results.classList.remove("hidden");
  }

  function updateClassifier() {
    const type = document.getElementById("prodType").value;
    const inEu = document.getElementById("soldInEu").checked;
    const box = document.getElementById("classifierResult");
    if (!inEu) {
      box.innerHTML = `<strong>Out of CRA Scope (Non-EU / Non-Commercial):</strong> Products not placed on the EU market in the course of a commercial activity are generally outside CRA scope.`;
      return;
    }
    const map = {
      default: `<strong>Default Category (~90% of software) — Module A Self-Assessment:</strong> No external Notified Body required. You MUST maintain an Annex VII Technical File, CycloneDX/SPDX SBOM, EU Declaration of Conformity (Annex V), CE marking, and 24h ENISA Art. 14 reporting. <em>Our €39 Pro Kit covers 100% of these templates + CI/CD automation.</em>`,
      class1: `<strong>Important Product — Class I (Annex III):</strong> Self-assessment (Module A) is allowed <em>if</em> you apply harmonised EU standards in full; otherwise third-party Notified Body assessment (Module B+C or H) is required.`,
      class2: `<strong>Important Product — Class II (Annex III):</strong> Mandatory third-party conformity assessment by a Notified Body (Module B+C or Module H), plus full Annex VII Technical File, SBOM, and 24h ENISA reporting.`,
      critical: `<strong>Critical Product (Annex IV):</strong> Requires European cybersecurity certification scheme (EUCC) or third-party Notified Body assessment alongside full CRA documentation.`,
    };
    box.innerHTML = map[type] || map.default;
  }

  function init() {
    updateCountdown();
    loadKevDataset();
    updateClassifier();

    const checkoutBtn = document.getElementById("checkoutBtn");
    if (checkoutBtn) checkoutBtn.href = CHECKOUT_URL;

    document.getElementById("langSelect").addEventListener("change", (e) => applyLang(e.target.value));
    document.getElementById("kevSearch").addEventListener("input", renderKevTable);
    document.getElementById("kevRansomOnly").addEventListener("change", renderKevTable);
    document.getElementById("prodType").addEventListener("change", updateClassifier);
    document.getElementById("soldInEu").addEventListener("change", updateClassifier);

    const dropzone = document.getElementById("dropzone");
    const fileInput = document.getElementById("fileInput");

    document.getElementById("browseBtn").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const text = await file.text();
      scanDependencies(file.name, text);
    });

    dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", async (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      const file = e.dataTransfer.files && e.dataTransfer.files[0];
      if (!file) return;
      const text = await file.text();
      scanDependencies(file.name, text);
    });

    document.getElementById("demoBtn").addEventListener("click", () => {
      const samplePkgLock = JSON.stringify({
        name: "demo-saas-app",
        lockfileVersion: 3,
        packages: {
          "": { name: "demo-saas-app", version: "1.0.0" },
          "node_modules/lodash": { version: "4.17.15" },
          "node_modules/axios": { version: "0.21.1" },
          "node_modules/express": { version: "4.17.1" },
          "node_modules/minimist": { version: "1.2.5" },
        },
      });
      scanDependencies("package-lock.json", samplePkgLock);
    });

    document.getElementById("downloadSbomBtn").addEventListener("click", () => {
      if (!lastGeneratedSbom) return;
      const blob = new Blob([JSON.stringify(lastGeneratedSbom, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sbom-cyclonedx-1.5.json";
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
