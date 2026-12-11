(() => {
  "use strict";

  const CHECKOUT_URL = "https://buy.polar.sh/polar_cl_HVaVOdWroJ53R4YvIbep2XioAocwDIyXGFNAI49lPSZ";
  const OSV_BATCH_URL = "https://api.osv.dev/v1/querybatch";
  const OSV_VULN_URL = "https://api.osv.dev/v1/vulns/";
  const CRA_FULL_DEADLINE = new Date("2027-12-11T00:00:00Z");

  let kevSet = new Set();
  let kevRecent = [];
  let lastScanContext = null;
  let currentLang = "en";

  function t(key) {
    const I18N = window.CRACOMPLY_I18N || {};
    return (I18N[currentLang] && I18N[currentLang][key]) || (I18N.en && I18N.en[key]) || key;
  }

  function applyLang(lang) {
    const I18N = window.CRACOMPLY_I18N || {};
    currentLang = I18N[lang] ? lang : "en";
    document.documentElement.lang = currentLang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      const val = t(k);
      if (val && val !== k) el.textContent = val;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const k = el.getAttribute("data-i18n-placeholder");
      const val = t(k);
      if (val && val !== k) el.setAttribute("placeholder", val);
    });
    updateClassifier();
    const msgs = document.getElementById("assistantMessages");
    if (msgs && msgs.children.length <= 1) {
      msgs.innerHTML = `<div class="msg bot">${escapeHtml(t("ast_welcome"))}</div>`;
    }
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
    if (!box) return;
    if (!inEu) {
      box.innerHTML = t("cls_out");
      return;
    }
    const keyMap = { default: "cls_default", class1: "cls_c1", class2: "cls_c2", critical: "cls_crit" };
    box.innerHTML = t(keyMap[type] || "cls_default");
  }

  function answerAssistantQuestion(rawText) {
    const q = String(rawText || "").toLowerCase().trim();
    if (!q) return t("ast_welcome");
    if (/^(hi|hello|hey|hola|buenas|hallo|bonjour|salut|ciao|hoi)\b/.test(q) && q.length < 22) {
      return t("ast_welcome");
    }
    const kb = window.CRACOMPLY_ASSISTANT_KB || [];
    let best = null;
    let bestScore = 0;
    for (const entry of kb) {
      let score = 0;
      for (const kw of entry.keywords) {
        if (q.includes(kw)) score += kw.length > 4 ? 2 : 1;
      }
      if (score > bestScore) {
        bestScore = score;
        best = entry;
      }
    }
    if (best && bestScore > 0) {
      return best.answer(currentLang, lastScanContext) || best.answer("en", lastScanContext);
    }
    return t("ast_offtopic");
  }

  function initAssistant() {
    const fab = document.getElementById("assistantFab");
    const panel = document.getElementById("assistantPanel");
    const closeBtn = document.getElementById("closeAssistantBtn");
    const form = document.getElementById("assistantForm");
    const input = document.getElementById("assistantInput");
    const msgs = document.getElementById("assistantMessages");
    if (!fab || !panel || !form || !msgs) return;

    msgs.innerHTML = `<div class="msg bot">${escapeHtml(t("ast_welcome"))}</div>`;

    const appendMsg = (text, who) => {
      const div = document.createElement("div");
      div.className = `msg ${who}`;
      div.textContent = text;
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
    };

    const handleAsk = (text) => {
      const clean = text.trim();
      if (!clean) return;
      appendMsg(clean, "user");
      const reply = answerAssistantQuestion(clean);
      setTimeout(() => appendMsg(reply, "bot"), 120);
    };

    fab.addEventListener("click", () => {
      panel.classList.toggle("hidden");
      if (!panel.classList.contains("hidden")) input.focus();
    });
    if (closeBtn) closeBtn.addEventListener("click", () => panel.classList.add("hidden"));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      handleAsk(input.value);
      input.value = "";
    });
    document.querySelectorAll("#assistantQuick .quick-chip").forEach((chip) => {
      chip.addEventListener("click", () => handleAsk(chip.textContent));
    });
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
    initAssistant();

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
