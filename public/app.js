(() => {
  "use strict";

  const CHECKOUT_URL = "https://buy.polar.sh/polar_cl_HVaVOdWroJ53R4YvIbep2XioAocwDIyXGFNAI49lPSZ";
  const OSV_BATCH_URL = "https://api.osv.dev/v1/querybatch";
  const OSV_VULN_URL = "https://api.osv.dev/v1/vulns/";
  const CRA_FULL_DEADLINE = new Date("2027-12-11T00:00:00Z");
  const HISTORY_KEY = "cracomply_scan_history_v1";
  const PREVIEW_KEY = "cracomply_annexv_preview_v1";
  const LANG_KEY = "cracomply_lang_v1";

  let kevSet = new Set();
  let kevRecent = [];
  let kevLoadState = { status: "pending", catalogSize: 0, error: null };
  let lastScanContext = null;
  let currentLang = "en";
  let scanInFlight = false;
  let scanSeq = 0;
  let activeScanAbort = null;
  let activeScanMeta = null;

  function getActiveProjectMeta() {
    return window.CRACOMPLY_GET_ACTIVE_PROJECT_META ? window.CRACOMPLY_GET_ACTIVE_PROJECT_META() : null;
  }

  function isSameProjectMeta(a, b) {
    if (!a && !b) return true;
    if (!a || !b) return false;
    return a.id === b.id && a.version === b.version;
  }

  function isStrictLocalNow() {
    return Boolean(window.CRACOMPLY_IS_STRICT_LOCAL && window.CRACOMPLY_IS_STRICT_LOCAL());
  }

  function setCancelBtnVisible(show) {
    const btn = document.getElementById("cancelScanBtn");
    if (btn) btn.classList.toggle("hidden", !show);
  }

  const PROGRESS_I18N = {
    en: {
      modeLocal: "Strictly Local", modeConn: "Connected (OSV.dev)",
      localRun: "[{proj} · {mode}] Parsed {n} dependencies from {file}. Computing local SHA-256 & CycloneDX 1.6 SBOM (0 external requests)...",
      connRun: "[{proj} · {mode}] Parsed {n} dependencies from {file}. Computing SHA-256 & querying OSV.dev...",
      connBatch: "[{proj} · {mode}] Querying OSV.dev batch {b}/{t} ({x}/{y} deps)...",
      cancelled: "Scan cancelled safely. No results or history were saved.",
      staleProj: "Previous scan for {proj} was discarded because the active project or version changed.",
      switchedLocal: "Switched to Strictly Local Mode during scan: pending network requests were cancelled and no further OSV.dev queries were sent.",
    },
    es: {
      modeLocal: "Solo local", modeConn: "Conectado (OSV.dev)",
      localRun: "[{proj} · {mode}] Analizadas {n} dependencias de {file}. Calculando SHA-256 local y SBOM CycloneDX 1.6 (0 peticiones externas)...",
      connRun: "[{proj} · {mode}] Analizadas {n} dependencias de {file}. Calculando SHA-256 y consultando OSV.dev...",
      connBatch: "[{proj} · {mode}] Consultando lote OSV.dev {b}/{t} ({x}/{y} deps)...",
      cancelled: "Escaneo cancelado de forma segura. No se guardaron resultados ni historial.",
      staleProj: "El escaneo anterior de {proj} se descartó porque cambió el producto o la versión activa.",
      switchedLocal: "Cambio a Modo solo local durante el escaneo: se cancelaron las peticiones pendientes y no se enviaron más consultas a OSV.dev.",
    },
    de: {
      modeLocal: "Nur lokal", modeConn: "Verbunden (OSV.dev)",
      localRun: "[{proj} · {mode}] {n} Abhängigkeiten aus {file} gelesen. Lokale SHA-256 & CycloneDX-1.6-SBOM werden erstellt (0 externe Anfragen)...",
      connRun: "[{proj} · {mode}] {n} Abhängigkeiten aus {file} gelesen. SHA-256 wird berechnet & OSV.dev abgefragt...",
      connBatch: "[{proj} · {mode}] OSV.dev-Batch {b}/{t} wird abgefragt ({x}/{y} Pakete)...",
      cancelled: "Scan sicher abgebrochen. Keine Ergebnisse oder Verlaufsdaten gespeichert.",
      staleProj: "Vorheriger Scan für {proj} wurde verworfen, da Projekt oder Version geändert wurden.",
      switchedLocal: "Während des Scans in den Nur-Lokal-Modus gewechselt: offene Anfragen abgebrochen, keine weiteren OSV.dev-Aufrufe.",
    },
    fr: {
      modeLocal: "Strictement local", modeConn: "Connecté (OSV.dev)",
      localRun: "[{proj} · {mode}] {n} dépendances analysées depuis {file}. Calcul local SHA-256 et SBOM CycloneDX 1.6 (0 requête externe)...",
      connRun: "[{proj} · {mode}] {n} dépendances analysées depuis {file}. Calcul SHA-256 et interrogation d'OSV.dev...",
      connBatch: "[{proj} · {mode}] Interrogation du lot OSV.dev {b}/{t} ({x}/{y} paq.)...",
      cancelled: "Analyse annulée proprement. Aucun résultat ni historique enregistré.",
      staleProj: "L'analyse précédente pour {proj} a été ignorée suite au changement de produit ou de version.",
      switchedLocal: "Passage en mode strictement local pendant l'analyse : requêtes en attente annulées, aucun autre appel OSV.dev envoyé.",
    },
    it: {
      modeLocal: "Solo locale", modeConn: "Connesso (OSV.dev)",
      localRun: "[{proj} · {mode}] Analizzate {n} dipendenze da {file}. Calcolo SHA-256 locale e SBOM CycloneDX 1.6 (0 richieste esterne)...",
      connRun: "[{proj} · {mode}] Analizzate {n} dipendenze da {file}. Calcolo SHA-256 e interrogazione OSV.dev...",
      connBatch: "[{proj} · {mode}] Interrogazione lotto OSV.dev {b}/{t} ({x}/{y} pacc.)...",
      cancelled: "Scansione annullata in sicurezza. Nessun risultato o cronologia salvati.",
      staleProj: "La scansione precedente per {proj} è stata scartata per cambio prodotto o versione.",
      switchedLocal: "Passaggio a Modalità solo locale durante la scansione: richieste in sospeso annullate, nessun'altra chiamata OSV.dev.",
    },
    nl: {
      modeLocal: "Alleen lokaal", modeConn: "Verbonden (OSV.dev)",
      localRun: "[{proj} · {mode}] {n} afhankelijkheden gelezen uit {file}. Lokale SHA-256 & CycloneDX 1.6 SBOM worden berekend (0 externe verzoeken)...",
      connRun: "[{proj} · {mode}] {n} afhankelijkheden gelezen uit {file}. SHA-256 berekenen & OSV.dev raadplegen...",
      connBatch: "[{proj} · {mode}] OSV.dev-batch {b}/{t} opvragen ({x}/{y} pakk.)...",
      cancelled: "Scan veilig geannuleerd. Geen resultaten of geschiedenis opgeslagen.",
      staleProj: "Vorige scan voor {proj} genegeerd omdat het actieve product of de versie is gewijzigd.",
      switchedLocal: "Tijdens scan overgeschakeld naar Alleen-lokaal: lopende verzoeken geannuleerd, geen verdere OSV.dev-aanvragen.",
    },
  };

  function pg() {
    return PROGRESS_I18N[currentLang] || PROGRESS_I18N.en;
  }

  function cancelActiveScan() {
    if (!scanInFlight && !activeScanMeta) return false;
    if (activeScanMeta) activeScanMeta.cancelled = true;
    scanSeq++;
    if (activeScanAbort) {
      try { activeScanAbort.abort(); } catch (_) {}
      activeScanAbort = null;
    }
    scanInFlight = false;
    activeScanMeta = null;
    setCancelBtnVisible(false);
    const status = document.getElementById("scanStatus");
    if (status) {
      status.textContent = pg().cancelled;
      status.classList.remove("hidden");
    }
    return true;
  }

  function t(key) {
    const I18N = window.CRACOMPLY_I18N || {};
    return (I18N[currentLang] && I18N[currentLang][key]) || (I18N.en && I18N.en[key]) || key;
  }

  function applyLang(lang) {
    const I18N = window.CRACOMPLY_I18N || {};
    currentLang = I18N[lang] ? lang : "en";
    try { localStorage.setItem(LANG_KEY, currentLang); } catch (_) {}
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
    updateAnnexVPreview(false);
    if (lastScanContext) renderScanMetricsAndTable();
    const msgs = document.getElementById("assistantMessages");
    if (msgs && msgs.children.length <= 1) {
      msgs.innerHTML = `<div class="msg bot">${escapeHtml(t("ast_welcome"))}</div>`;
    }
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 15000, externalSignal = null) {
    if (externalSignal && externalSignal.aborted) {
      const e = new Error("Aborted");
      e.name = "AbortError";
      throw e;
    }
    const ctrl = new AbortController();
    const onExtAbort = () => ctrl.abort();
    if (externalSignal && typeof externalSignal.addEventListener === "function") {
      externalSignal.addEventListener("abort", onExtAbort);
    }
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function sha256Bytes(bytes) {
    if (!crypto.subtle) return "unavailable-in-non-https";
    const buf = bytes instanceof Uint8Array ? bytes : new TextEncoder().encode(String(bytes || ""));
    const hash = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function sha256Hex(text) {
    return sha256Bytes(new TextEncoder().encode(String(text || "")));
  }

  function updateCountdown() {
    const days = Math.max(0, Math.ceil((CRA_FULL_DEADLINE - new Date()) / 86400000));
    const el = document.getElementById("craCountdown");
    if (el) el.textContent = `${days}d`;
  }

  async function loadKevDataset() {
    try {
      const resp = await fetchWithTimeout("data/kev-cra.json", { cache: "no-store" }, 12000);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("KEV catalog is not a JSON object");
      }
      const rawIds = Array.isArray(data.cveIds) ? data.cveIds : null;
      if (!rawIds || !rawIds.length) throw new Error("KEV catalog is empty or malformed");
      const validIds = [];
      let malformedCount = 0;
      for (const x of rawIds) {
        if (typeof x === "string" && /^CVE-\d{4}-\d{4,}$/i.test(x.trim())) {
          validIds.push(x.trim().toUpperCase());
        } else {
          malformedCount++;
        }
      }
      if (!validIds.length) throw new Error("KEV catalog contains 0 valid CVE IDs");
      kevSet = new Set(validIds);
      kevRecent = Array.isArray(data.recent) ? data.recent : [];
      const updatedStr = String(data.dateReleased || data.updatedAtUtc || data.catalogVersion || "");
      const parsedDate = Date.parse(updatedStr);
      if (Number.isFinite(parsedDate) && parsedDate - Date.now() > 15 * 60 * 1000) {
        throw new Error(`KEV catalog timestamp is in the future (${updatedStr})`);
      }
      const ageDays = Number.isFinite(parsedDate) ? Math.floor((Date.now() - parsedDate) / 86400000) : null;
      const isStale = ageDays === null ? true : ageDays > 7;
      const partialReasons = [];
      if (malformedCount > 0) {
        partialReasons.push(`KEV catalog contains ${malformedCount} malformed entry(ies)`);
      }
      const declaredCount = data.totalCount !== undefined ? data.totalCount : data.count;
      if (declaredCount !== undefined && declaredCount !== null) {
        if (typeof declaredCount !== "number" || !Number.isInteger(declaredCount) || declaredCount < 0 || declaredCount !== kevSet.size) {
          partialReasons.push(`KEV declared count (${declaredCount}) does not match usable CVE entries (${kevSet.size})`);
        }
      }
      const isPartial = partialReasons.length > 0;
      const errs = [];
      if (isStale) errs.push(`KEV catalog is stale (${ageDays === null ? "unknown age" : ageDays + "d old"})`);
      if (isPartial) errs.push(...partialReasons);
      kevLoadState = {
        status: "complete",
        catalogSize: kevSet.size,
        catalogDate: updatedStr || "unknown",
        ageDays,
        isStale,
        isPartial,
        malformedCount,
        declaredCount: declaredCount !== undefined ? declaredCount : null,
        error: errs.length ? errs.join("; ") : null,
      };
      document.getElementById("kevTotalStat").textContent = String(kevSet.size);
      const badge = isPartial ? " (partial)" : (isStale ? " (stale)" : "");
      document.getElementById("kevUpdatedStat").textContent = `Catalog ${data.catalogVersion || updatedStr.slice(0, 10)}${badge}`;
      renderKevTable();
    } catch (err) {
      kevSet = new Set();
      kevLoadState = { status: "failed", catalogSize: 0, catalogDate: null, ageDays: null, isStale: false, isPartial: false, error: err.message };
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

  const OSV_SUPPORTED_ECOSYSTEMS = new Set(["npm", "PyPI", "Go", "crates.io", "Packagist", "Maven", "RubyGems"]);

  function ecosystemFromPurl(purl) {
    const s = String(purl || "").trim();
    if (!s.startsWith("pkg:")) return null;
    const m = s.match(/^pkg:([a-z0-9.+-]+)\//i);
    if (!m) return null;
    const t = m[1].toLowerCase();
    const map = { npm: "npm", pypi: "PyPI", golang: "Go", cargo: "crates.io", composer: "Packagist", maven: "Maven", gem: "RubyGems", deb: "Debian", rpm: "RPM", apk: "Alpine", nuget: "NuGet", generic: "generic" };
    return map[t] || t;
  }

  function extractCdxLicenses(licenses) {
    if (!Array.isArray(licenses) || !licenses.length) return "";
    const parts = [];
    for (const entry of licenses) {
      if (!entry || typeof entry !== "object") continue;
      if (entry.expression) parts.push(String(entry.expression).trim());
      else if (entry.license && (entry.license.id || entry.license.name)) parts.push(String(entry.license.id || entry.license.name).trim());
    }
    return parts.filter(Boolean).join(" AND ");
  }

  function parseManifestDetailed(filename, text) {
    const lower = String(filename || "").toLowerCase();
    const map = new Map();
    const unpinned = [];
    const warnings = [];
    let supported = false;

    const add = (ecosystem, name, version, license = "", extra = {}) => {
      if (!name || !version) return;
      const group = extra.group ? String(extra.group).trim() : "";
      const fullName = ecosystem === "Maven" && group && !String(name).includes(":") ? `${group}:${name}` : String(name);
      const purl = extra.purl ? String(extra.purl).trim() : "";
      const evaluable = OSV_SUPPORTED_ECOSYSTEMS.has(ecosystem);
      const key = purl || `${ecosystem}|${group}|${fullName}|${version}`;
      map.set(key, {
        ecosystem,
        group,
        name: fullName,
        version: String(version),
        license: String(license || ""),
        purl,
        evaluable,
        nonEvaluableReason: evaluable ? null : `Ecosystem "${ecosystem}" is preserved in SBOM but not queried on OSV.dev`,
      });
    };

    const addNpmNested = (depsObj) => {
      if (!depsObj || typeof depsObj !== "object") return;
      for (const [name, meta] of Object.entries(depsObj)) {
        if (!meta || typeof meta !== "object") continue;
        if (meta.version && /^\d+\.\d+/.test(String(meta.version))) {
          add("npm", name, meta.version, meta.license || "");
        }
        if (meta.dependencies) addNpmNested(meta.dependencies);
      }
    };

    const SEMVER_STRICT_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
    const GO_SEMVER_RE = /^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z._-]+)?(?:\+[0-9A-Za-z._-]+)?$/;
    const isExactPinnedVersion = (ver, ecosystem = "") => {
      const v = String(ver || "").trim();
      if (!v) return false;
      const up = v.toUpperCase();
      if (["NOASSERTION", "NONE", "UNKNOWN", "LATEST", "*"].includes(up)) return false;
      if (v.includes("${") || v.includes("||") || v.includes(",") || /\s/.test(v)) return false;
      if (/[\^~><=*\[\]\(\)]/.test(v)) return false;
      if (/(^|\.)[xX](\.|$)/.test(v)) return false;
      const eco = String(ecosystem || "").trim().toLowerCase();
      if (eco === "npm" || eco === "crates.io" || eco === "cargo") return SEMVER_STRICT_RE.test(v);
      if (eco === "go" || eco === "golang") return GO_SEMVER_RE.test(v);
      return /^v?\d+(?:\.[0-9A-Za-z_+-]+)*(?:-[0-9A-Za-z._+-]+)?(?:\+[0-9A-Za-z._+-]+)?$/.test(v);
    };

    if (lower.endsWith(".json")) {
      supported = true;
      const data = JSON.parse(text);
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        warnings.push(`Unrecognized JSON manifest structure in ${filename}`);
      } else if (data.bomFormat === "CycloneDX" && Array.isArray(data.components)) {
        for (const c of data.components) {
          if (!c || !c.name) continue;
          const ver = c.version !== undefined && c.version !== null ? String(c.version).trim() : "";
          const eco = ecosystemFromPurl(c.purl) || (c.group ? "Maven" : "generic");
          if (!isExactPinnedVersion(ver, eco)) {
            unpinned.push({
              ecosystem: eco,
              name: String(c.name),
              spec: ver || "(no version)",
              reason: ver ? `CycloneDX version (${ver}) is not a valid exact pinned ${eco} version` : "CycloneDX component missing exact version",
            });
            continue;
          }
          add(eco, c.name, ver, extractCdxLicenses(c.licenses), { group: c.group || "", purl: c.purl || "" });
        }
      } else if (data.spdxVersion && Array.isArray(data.packages)) {
        for (const p of data.packages) {
          if (!p || !p.name) continue;
          const purlRef = (p.externalRefs || []).find((r) => r.referenceType === "purl" && r.referenceLocator);
          const loc = purlRef ? purlRef.referenceLocator : "";
          const eco = ecosystemFromPurl(loc) || "generic";
          const ver = p.versionInfo !== undefined && p.versionInfo !== null ? String(p.versionInfo).trim() : "";
          if (!isExactPinnedVersion(ver, eco)) {
            unpinned.push({
              ecosystem: eco,
              name: String(p.name),
              spec: ver || "(no version)",
              reason: ver && !/^NOASSERTION$/i.test(ver)
                ? `SPDX versionInfo (${ver}) is not a valid exact pinned ${eco} version`
                : "SPDX package missing exact versionInfo",
            });
            continue;
          }
          add(eco, p.name, ver, p.licenseConcluded || p.licenseDeclared || "", { purl: loc });
        }
      } else if (data.packages && typeof data.packages === "object" && !Array.isArray(data.packages)) {
        for (const [pkgPath, meta] of Object.entries(data.packages)) {
          if (!pkgPath || !meta || typeof meta !== "object") continue;
          if (meta.link === true && !meta.version) continue;
          const name = meta.name || (pkgPath.includes("node_modules/") ? pkgPath.split("node_modules/").pop() : "");
          if (name && meta.version) add("npm", name, meta.version, meta.license || "");
          else if (name && !meta.version) unpinned.push({ ecosystem: "npm", name, spec: "(no version)", reason: "Lockfile package entry missing version" });
        }
      } else if (
        (data.dependencies && typeof data.dependencies === "object" && !Array.isArray(data.dependencies)) ||
        (data.devDependencies && typeof data.devDependencies === "object" && !Array.isArray(data.devDependencies)) ||
        (data.optionalDependencies && typeof data.optionalDependencies === "object" && !Array.isArray(data.optionalDependencies))
      ) {
        const isLockV1 = data.dependencies && Object.values(data.dependencies).some((v) => v && typeof v === "object");
        if (isLockV1) {
          addNpmNested(data.dependencies);
        } else {
          for (const section of ["dependencies", "devDependencies", "optionalDependencies"]) {
            const secObj = data[section];
            if (!secObj || typeof secObj !== "object" || Array.isArray(secObj)) continue;
            for (const [name, meta] of Object.entries(secObj)) {
              if (typeof meta === "string") {
                const trimmed = meta.trim();
                if (isExactPinnedVersion(trimmed, "npm")) {
                  add("npm", name, trimmed);
                } else {
                  unpinned.push({ ecosystem: "npm", name, spec: trimmed || "(empty)", section, reason: `Unpinned semver range in package.json ${section} (use package-lock.json for exact versions)` });
                }
              } else {
                unpinned.push({ ecosystem: "npm", name, spec: String(meta), section, reason: `Non-string dependency specifier in package.json ${section}` });
              }
            }
          }
        }
      } else if (Array.isArray(data.packages) || Array.isArray(data["packages-dev"])) {
        for (const key of ["packages", "packages-dev"]) {
          for (const p of (data[key] || [])) {
            if (!p || !p.name) continue;
            const rawV = p.version !== undefined && p.version !== null ? String(p.version).trim() : "";
            if (!rawV || /^dev-/i.test(rawV) || rawV.includes("*")) {
              unpinned.push({ ecosystem: "Packagist", name: p.name, spec: rawV || "(no version)", reason: "Unpinned or dev-branch Composer version" });
            } else {
              add("Packagist", p.name, rawV.replace(/^v/, ""), Array.isArray(p.license) ? p.license.join(" OR ") : (p.license || ""));
            }
          }
        }
      } else {
        warnings.push(`Unrecognized JSON manifest structure in ${filename}`);
      }
    } else if (lower.endsWith("pom.xml") || lower.endsWith(".xml")) {
      supported = true;
      const xml = new DOMParser().parseFromString(text, "application/xml");
      if (xml.querySelector("parsererror")) throw new Error("Malformed XML manifest");
      const props = Object.create(null);
      const propsEl = xml.querySelector("properties");
      if (propsEl && propsEl.children) {
        for (const ch of Array.from(propsEl.children)) {
          const tag = (ch.localName || ch.tagName || "").split(":").pop();
          if (tag) props[tag] = String(ch.textContent || "").trim();
        }
      }
      // Also support direct regex fallback for <properties> when minimal DOMParser mocks lack .children
      const propsBlock = text.match(/<properties\b[^>]*>([\s\S]*?)<\/properties>/i);
      if (propsBlock) {
        const tagRe = /<([A-Za-z0-9_.\-]+)>([^<]*)<\/\1>/g;
        let pm;
        while ((pm = tagRe.exec(propsBlock[1]))) {
          if (!(pm[1] in props)) props[pm[1]] = pm[2].trim();
        }
      }
      // Extract project.version / project.groupId from top-level <project> (outside <dependencies>/<parent>)
      const strippedProj = text.replace(/<dependencies\b[^>]*>[\s\S]*?<\/dependencies>/gi, "").replace(/<dependencyManagement\b[^>]*>[\s\S]*?<\/dependencyManagement>/gi, "");
      const projWithoutParent = strippedProj.replace(/<parent\b[^>]*>[\s\S]*?<\/parent>/gi, "");
      const parentBlock = strippedProj.match(/<parent\b[^>]*>([\s\S]*?)<\/parent>/i);
      const ownVer = projWithoutParent.match(/<version>\s*([^<\s][^<]*?)\s*<\/version>/i);
      const parentVer = parentBlock ? parentBlock[1].match(/<version>\s*([^<\s][^<]*?)\s*<\/version>/i) : null;
      const projVer = (ownVer && ownVer[1]) || (parentVer && parentVer[1]) || "";
      if (projVer) {
        props["project.version"] = projVer;
        props["pom.version"] = projVer;
      }
      const ownGid = projWithoutParent.match(/<groupId>\s*([^<\s][^<]*?)\s*<\/groupId>/i);
      const parentGid = parentBlock ? parentBlock[1].match(/<groupId>\s*([^<\s][^<]*?)\s*<\/groupId>/i) : null;
      const projGid = (ownGid && ownGid[1]) || (parentGid && parentGid[1]) || "";
      if (projGid) {
        props["project.groupId"] = projGid;
        props["pom.groupId"] = projGid;
      }
      const resolveMavenProps = (val) => {
        let cur = String(val || "").trim();
        for (let pass = 0; pass < 5 && /\$\{[^}]+\}/.test(cur); pass++) {
          let changed = false;
          cur = cur.replace(/\$\{([^}]+)\}/g, (full, key) => {
            if (Object.prototype.hasOwnProperty.call(props, key) && props[key] !== "") {
              changed = true;
              return props[key];
            }
            return full;
          });
          if (!changed) break;
        }
        return cur;
      };
      xml.querySelectorAll("dependency").forEach((dep) => {
        const gRaw = dep.querySelector("groupId")?.textContent?.trim() || "";
        const aRaw = dep.querySelector("artifactId")?.textContent?.trim() || "";
        const vRaw = dep.querySelector("version")?.textContent?.trim() || "";
        const g = resolveMavenProps(gRaw);
        const a = resolveMavenProps(aRaw);
        if (!g || !a) return;
        if (!vRaw) {
          unpinned.push({ ecosystem: "Maven", name: `${g}:${a}`, spec: "(managed/missing)", reason: "Maven dependency without explicit <version> (inherited/BOM-managed)" });
          return;
        }
        const v = resolveMavenProps(vRaw);
        if (/\$\{[^}]*\}|\$\{/.test(v)) {
          unpinned.push({ ecosystem: "Maven", name: `${g}:${a}`, spec: vRaw, reason: "Unresolved Maven property version" });
        } else if (/^[\[\(].*[\]\)]$/.test(v) || v.includes(",") || v.includes("*")) {
          unpinned.push({ ecosystem: "Maven", name: `${g}:${a}`, spec: v, reason: "Maven version range is not a single exact pinned version" });
        } else {
          add("Maven", `${g}:${a}`, v, "", { group: g });
        }
      });
    } else if (lower.includes("poetry.lock")) {
      supported = true;
      for (const block of text.split("[[package]]").slice(1)) {
        const nm = block.match(/^\s*name\s*=\s*"([^"]+)"/m);
        const vm = block.match(/^\s*version\s*=\s*"([^"]+)"/m);
        if (nm && vm) add("PyPI", nm[1], vm[1]);
      }
    } else if (lower.includes("requirements")) {
      supported = true;
      for (const raw of text.split(/\r?\n/)) {
        const noComment = raw.split("#")[0].trim();
        if (!noComment) continue;
        if (/^(-r|--requirement|-c|--constraint|-e|--editable)\b/.test(noComment)) {
          unpinned.push({ ecosystem: "PyPI", name: noComment, spec: noComment, reason: "External requirement/editable reference cannot be resolved in single-file scan" });
          warnings.push(`Unresolved pip reference in ${filename}: ${noComment}`);
          continue;
        }
        if (noComment.startsWith("-")) continue;
        const noMarker = noComment.split(";")[0].replace(/\s+--hash=\S+/g, "").trim();
        if (!noMarker) continue;
        const pkgMatch = noMarker.match(/^([A-Za-z0-9_.\-]+)(?:\[[^\]]*\])?\s*(.*)$/);
        if (!pkgMatch) {
          unpinned.push({ ecosystem: "PyPI", name: noMarker, spec: noMarker, reason: "Malformed requirement line in requirements.txt" });
          warnings.push(`Malformed requirements.txt line: ${noMarker}`);
          continue;
        }
        const pkgName = pkgMatch[1];
        const rest = pkgMatch[2].trim();
        if (!rest) {
          unpinned.push({ ecosystem: "PyPI", name: pkgName, spec: "(no version)", reason: "Unpinned package without version in requirements.txt" });
          continue;
        }
        const exact = rest.match(/^===\s*([^\s,;]+)$/) || rest.match(/^==\s*([A-Za-z0-9_.\-+!]+)$/);
        if (exact && !rest.includes("*") && !exact[1].endsWith(".")) {
          add("PyPI", pkgName, exact[1]);
        } else {
          const reason = rest.includes("*")
            ? "Wildcard version in requirements.txt is not a single exact pinned version"
            : "Unpinned version constraint in requirements.txt (not converted to exact version)";
          unpinned.push({ ecosystem: "PyPI", name: pkgName, spec: rest, reason });
        }
      }
    } else if (lower.endsWith("go.mod")) {
      supported = true;
      const rawReqs = [];
      const replaces = [];
      let inReqBlock = false;
      let inRepBlock = false;
      for (const raw of text.split(/\r?\n/)) {
        const line = raw.split("//")[0].trim();
        if (!line) continue;
        if (line.startsWith("require (")) { inReqBlock = true; continue; }
        if (line.startsWith("replace (")) { inRepBlock = true; continue; }
        if (inReqBlock && line === ")") { inReqBlock = false; continue; }
        if (inRepBlock && line === ")") { inRepBlock = false; continue; }
        if (line.startsWith("replace ") || inRepBlock) {
          const body = line.startsWith("replace ") ? line.slice(8).trim() : line;
          const arrow = body.indexOf("=>");
          if (arrow > 0) {
            const lp = body.slice(0, arrow).trim().split(/\s+/);
            const rp = body.slice(arrow + 2).trim().split(/\s+/);
            if (lp.length >= 1 && rp.length >= 1) {
              replaces.push({
                oldMod: lp[0],
                oldVer: lp.length >= 2 && lp[1].startsWith("v") ? lp[1].replace(/^v/, "") : null,
                newTarget: rp[0],
                newVer: rp.length >= 2 && rp[1].startsWith("v") ? rp[1].replace(/^v/, "") : null,
              });
            }
          }
          continue;
        }
        if (line.startsWith("require ") || inReqBlock) {
          const body = line.startsWith("require ") ? line.slice(8).trim() : line;
          const parts = body.split(/\s+/);
          if (parts.length >= 2 && parts[1].startsWith("v")) {
            rawReqs.push({ mod: parts[0], ver: parts[1].replace(/^v/, "") });
          }
        }
      }
      for (const req of rawReqs) {
        const rep = replaces.find((r) => r.oldMod === req.mod && (r.oldVer === null || r.oldVer === req.ver));
        if (rep) {
          if (rep.newVer && !rep.newTarget.startsWith(".") && !rep.newTarget.startsWith("/")) {
            add("Go", rep.newTarget, rep.newVer);
            warnings.push(`Resolved go.mod replace: ${req.mod}@${req.ver} => ${rep.newTarget}@${rep.newVer}`);
          } else {
            unpinned.push({
              ecosystem: "Go",
              name: req.mod,
              spec: `replace => ${rep.newTarget}${rep.newVer ? " v" + rep.newVer : ""}`,
              reason: "Local/non-versioned go.mod replace target cannot be evaluated against OSV.dev",
            });
            warnings.push(`Unresolved local go.mod replace for ${req.mod}: => ${rep.newTarget}`);
          }
        } else {
          add("Go", req.mod, req.ver);
        }
      }
    } else if (lower.endsWith("cargo.lock")) {
      supported = true;
      for (const block of text.split("[[package]]").slice(1)) {
        const nm = block.match(/^\s*name\s*=\s*"([^"]+)"/m);
        const vm = block.match(/^\s*version\s*=\s*"([^"]+)"/m);
        if (nm && vm) add("crates.io", nm[1], vm[1]);
      }
    } else if (lower.endsWith("gemfile.lock")) {
      supported = true;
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
      supported = true;
      const data = JSON.parse(text);
      for (const key of ["packages", "packages-dev"]) {
        for (const p of (data[key] || [])) {
          if (!p || !p.name) continue;
          const rawV = p.version !== undefined && p.version !== null ? String(p.version).trim() : "";
          if (!rawV || /^dev-/i.test(rawV) || rawV.includes("*")) {
            unpinned.push({ ecosystem: "Packagist", name: p.name, spec: rawV || "(no version)", reason: "Unpinned or dev-branch Composer version" });
          } else {
            add("Packagist", p.name, rawV.replace(/^v/, ""), Array.isArray(p.license) ? p.license.join(" OR ") : (p.license || ""));
          }
        }
      }
    } else {
      warnings.push(`Unsupported manifest format: ${filename}`);
    }
    return { deps: Array.from(map.values()), unpinned, warnings, supported };
  }

  function parseManifest(filename, text) {
    return parseManifestDetailed(filename, text).deps;
  }

  function buildPurl(d) {
    if (d.purl && String(d.purl).startsWith("pkg:")) return String(d.purl);
    const ecoMap = { npm: "npm", PyPI: "pypi", Go: "golang", "crates.io": "cargo", Packagist: "composer", Maven: "maven", RubyGems: "gem", Debian: "deb", RPM: "rpm", Alpine: "apk", generic: "generic" };
    const eco = ecoMap[d.ecosystem] || String(d.ecosystem || "generic").toLowerCase();
    let name = String(d.name || "");
    if (eco === "maven") {
      if (d.group && !name.includes(":")) name = `${d.group}/${name}`;
      else name = name.replace(":", "/");
    }
    return `pkg:${eco}/${name}@${d.version}`;
  }

  function buildCycloneDx(productName, deps, meta = {}) {
    const realName = (meta.projectName && String(meta.projectName).trim()) || productName || "unnamed-product";
    const realVer = meta.projectVersion && String(meta.projectVersion).trim() ? String(meta.projectVersion).trim() : null;
    const rootRef = realVer ? `pkg:generic/${encodeURIComponent(realName)}@${encodeURIComponent(realVer)}` : `pkg:generic/${encodeURIComponent(realName)}`;
    const components = deps.map((d) => {
      const purl = buildPurl(d);
      const comp = { "bom-ref": purl, type: "library", name: d.name, version: d.version, purl };
      if (d.group) comp.group = d.group;
      if (d.license) comp.licenses = [{ expression: d.license }];
      return comp;
    });
    const rootComp = { "bom-ref": rootRef, type: "application", name: realName };
    if (realVer) rootComp.version = realVer;
    const sbom = {
      bomFormat: "CycloneDX",
      specVersion: "1.6",
      serialNumber: `urn:uuid:${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
      version: 1,
      metadata: {
        timestamp: new Date().toISOString(),
        tools: { components: [{ type: "application", name: "CRAComply Web UI", version: "6.0" }] },
        component: rootComp,
        properties: [
          { name: "cracomply:inventory-type", value: "flat-manifest-inventory" },
          ...(meta.isDemo ? [{ name: "cracomply:example-status", value: "FICTIONAL DEMO — NOT REAL COMPLIANCE EVIDENCE" }] : []),
        ],
      },
      components,
    };
    if (meta.manufacturer && String(meta.manufacturer).trim()) {
      sbom.metadata.manufacturer = { name: String(meta.manufacturer).trim() };
    }
    return sbom;
  }

  function validateBsiTr03183(sbom) {
    const checks = [
      sbom.bomFormat === "CycloneDX",
      parseFloat(sbom.specVersion || "0") >= 1.6,
      Boolean(sbom.serialNumber),
      Boolean(sbom.metadata && sbom.metadata.timestamp),
      Boolean(sbom.metadata && sbom.metadata.tools && sbom.metadata.tools.components && sbom.metadata.tools.components.length),
      Boolean(sbom.metadata && sbom.metadata.component && sbom.metadata.component.name),
      Array.isArray(sbom.components) && sbom.components.length > 0 && sbom.components.every((c) => c.name && c.version && c.purl),
    ];
    const passed = checks.filter(Boolean).length;
    return {
      passed,
      total: checks.length,
      pct: Math.round((passed / checks.length) * 100),
      scope: "7 automated structural checks only — not full BSI TR-03183-2 conformity",
    };
  }

  function isCopyleftReviewNeeded(expr) {
    const s = String(expr || "").trim();
    if (!s) return false;
    if (/\bOR\b/i.test(s) && /\b(MIT|Apache-2\.0|BSD|ISC|0BSD|Unlicense)\b/i.test(s)) return false;
    return /\b(AGPL|GPL-2|GPL-3|SSPL)\b/i.test(s);
  }

  const VALID_VEX_JUSTIFICATIONS = new Set([
    "component_not_present",
    "vulnerable_code_not_present",
    "vulnerable_code_not_in_execute_path",
    "vulnerable_code_cannot_be_controlled_by_adversary",
    "inline_mitigations_already_exist",
  ]);

  function isExplicitRealVexAuthor(meta) {
    if (!meta || typeof meta !== "object") return false;
    if (meta.isDemo || meta.isFictional) return false;
    const raw = String(meta.author || meta.manufacturer || "").trim();
    if (!raw || raw.length < 2) return false;
    if (/\[EXAMPLE\]|\[EJEMPLO\]|Fictional|Unspecified/i.test(raw)) return false;
    return true;
  }

  function validateOpenVexFindings(findings, meta = null) {
    const errors = [];
    if (meta !== null && !isExplicitRealVexAuthor(meta)) {
      errors.push({ code: "ERR_VEX_MISSING_AUTHOR", id: "document", pkg: "author" });
    }
    for (const f of (findings || [])) {
      if (f.vexStatus === "not_affected") {
        if (!f.vexJustification || !VALID_VEX_JUSTIFICATIONS.has(f.vexJustification)) {
          errors.push({ code: "ERR_VEX_MISSING_JUSTIFICATION", id: f.cve || f.id, pkg: `${f.package}@${f.version}` });
        }
        if (!f.vexEvidence || !String(f.vexEvidence).trim()) {
          errors.push({ code: "ERR_VEX_MISSING_EVIDENCE", id: f.cve || f.id, pkg: `${f.package}@${f.version}` });
        }
      }
    }
    return errors;
  }

  function buildOpenVex(productName, findings, meta = {}) {
    const errors = validateOpenVexFindings(findings, meta);
    if (errors.length) return null;
    const author = String(meta.author || meta.manufacturer).trim();
    return {
      "@context": "https://openvex.dev/ns/v0.2.0",
      "@id": `urn:uuid:${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
      author,
      timestamp: new Date().toISOString(),
      version: 1,
      statements: findings.map((f) => {
        const stmt = {
          vulnerability: { name: f.cve || f.id },
          products: [{ "@id": `pkg:generic/${encodeURIComponent(productName)}`, subcomponents: [{ "@id": f.purl }] }],
          status: f.vexStatus || "under_investigation",
        };
        if (stmt.status === "not_affected") {
          stmt.justification = f.vexJustification;
          stmt.impact_statement = String(f.vexEvidence).trim();
        } else if (stmt.status === "fixed") {
          stmt.status_notes = f.vexEvidence && String(f.vexEvidence).trim()
            ? `Declared fixed (${String(f.vexEvidence).trim()}); re-scan manifest to verify.`
            : "Declared fixed in local triage; re-scan updated manifest to verify.";
        } else {
          stmt.action_statement = f.fixed && f.fixed !== "Check advisory"
            ? `Review upgrade candidate ${f.package} -> ${f.fixed} and verify exploitability.`
            : "Evaluate exploitability under EU CRA Annex I.";
        }
        return stmt;
      }),
    };
  }

  function buildFixCommands(findings) {
    const active = findings.filter((f) => f.vexStatus !== "not_affected" && f.vexStatus !== "fixed" && f.fixed && f.fixed !== "Check advisory" && /^\d+\.\d+/.test(String(f.fixed).replace(/^v/, "")));
    const byEco = {};
    // Keep the HIGHEST fixed version per package: the upgrade must satisfy every advisory, not just the last one listed.
    const verParts = (v) => String(v).replace(/^v/, "").split(/[.\-+]/).map((x) => parseInt(x, 10) || 0);
    const isNewer = (a, b) => {
      const x = verParts(a), y = verParts(b);
      for (let i = 0; i < Math.max(x.length, y.length); i++) {
        const d = (x[i] || 0) - (y[i] || 0);
        if (d) return d > 0;
      }
      return false;
    };
    for (const f of active) {
      if (!byEco[f.ecosystem]) byEco[f.ecosystem] = new Map();
      const cur = byEco[f.ecosystem].get(f.package);
      if (cur === undefined || isNewer(f.fixed, cur)) byEco[f.ecosystem].set(f.package, f.fixed);
    }
    const cmds = [];
    if (byEco.npm && byEco.npm.size) {
      cmds.push("npm install " + Array.from(byEco.npm.entries()).map(([p, v]) => `${p}@${v}`).join(" "));
    }
    if (byEco.PyPI && byEco.PyPI.size) {
      cmds.push("pip install " + Array.from(byEco.PyPI.entries()).map(([p, v]) => `"${p}>=${v}"`).join(" "));
    }
    if (byEco.Go && byEco.Go.size) {
      cmds.push("go get " + Array.from(byEco.Go.entries()).map(([p, v]) => `${p}@v${v}`).join(" "));
    }
    return cmds.join("\n");
  }

  function classifySeverity(vulnObj) {
    const dbSev = (vulnObj?.database_specific?.severity || "").toUpperCase();
    if (["CRITICAL", "HIGH", "MODERATE", "MEDIUM", "LOW"].includes(dbSev)) {
      return dbSev === "MODERATE" ? "MEDIUM" : dbSev;
    }
    if (Array.isArray(vulnObj?.severity)) {
      for (const s of vulnObj.severity) {
        const num = parseFloat(String(s?.score || ""));
        if (Number.isFinite(num)) {
          if (num >= 9.0) return "CRITICAL";
          if (num >= 7.0) return "HIGH";
          if (num >= 4.0) return "MEDIUM";
          if (num > 0) return "LOW";
        }
      }
    }
    return "UNKNOWN";
  }

  function extractFixedVersion(vulnObj, pkgName) {
    const candidates = [];
    for (const aff of (vulnObj?.affected || [])) {
      if (aff?.package?.name && aff.package.name.toLowerCase() !== pkgName.toLowerCase()) continue;
      for (const rng of (aff.ranges || [])) {
        for (const ev of (rng.events || [])) {
          if (ev.fixed) candidates.push(String(ev.fixed));
        }
      }
    }
    const unique = Array.from(new Set(candidates));
    if (unique.length === 1) return unique[0];
    if (unique.length > 1) {
      // Multiple branch fixes exist (e.g. 1.x vs 2.x): pick highest only if all are simple numeric semver on same major, else refer to advisory
      const majors = new Set(unique.map((v) => String(v).replace(/^v/, "").split(".")[0]));
      if (majors.size === 1) {
        unique.sort((a, b) => {
          const x = a.replace(/^v/, "").split(/[.\-+]/).map((n) => parseInt(n, 10) || 0);
          const y = b.replace(/^v/, "").split(/[.\-+]/).map((n) => parseInt(n, 10) || 0);
          for (let i = 0; i < Math.max(x.length, y.length); i++) {
            const d = (y[i] || 0) - (x[i] || 0);
            if (d) return d;
          }
          return 0;
        });
        return unique[0];
      }
      return "Check advisory";
    }
    return "Check advisory";
  }

  async function enrichAdvisories(findings, externalSignal = null) {
    const allUnique = Array.from(new Set(findings.map((f) => f.id)));
    if (!allUnique.length) return { status: "not_needed", succeeded: 0, total: 0, error: null };
    const uniqueIds = allUnique.slice(0, 35);
    const truncated = allUnique.length > 35;
    const details = new Map();
    let failed = 0;
    let lastErr = null;
    await Promise.all(
      uniqueIds.map(async (id) => {
        try {
          const r = await fetchWithTimeout(`${OSV_VULN_URL}${encodeURIComponent(id)}`, {}, 10000, externalSignal);
          if (r.ok) details.set(id, await r.json());
          else { failed++; lastErr = `HTTP ${r.status}`; }
        } catch (err) {
          failed++;
          lastErr = err && err.message ? err.message : "network error";
        }
      })
    );
    for (const f of findings) {
      const obj = details.get(f.id);
      if (obj) {
        f.severity = classifySeverity(obj);
        f.fixed = extractFixedVersion(obj, f.package);
        f.aliases = obj.aliases || f.aliases || [];
        f.cve = f.aliases.find((a) => a.startsWith("CVE-")) || f.id;
        if (kevLoadState.status === "complete") {
          const hit = [f.id, ...f.aliases].some((id) => kevSet.has(String(id || "").toUpperCase()));
          const kevIncomplete = Boolean(kevLoadState.isStale || kevLoadState.isPartial);
          if (hit) f.isKev = true;
          else if (!kevIncomplete) f.isKev = false;
          else f.isKev = null;
        }
      }
    }
    const succeeded = details.size;
    let status = "complete";
    if (succeeded === 0) status = "failed";
    else if (failed > 0 || truncated) status = "partial";
    return { status, succeeded, total: allUnique.length, error: lastErr || (truncated ? "Advisory detail enrichment capped at 35 unique IDs" : null) };
  }

  function validateOsvBatchResponse(data, expectedLen) {
    if (!data || typeof data !== "object" || !Array.isArray(data.results)) {
      return { ok: false, error: "Malformed OSV batch response (results is not an array)" };
    }
    if (data.results.length !== expectedLen) {
      return { ok: false, error: `OSV batch cardinality mismatch (expected ${expectedLen}, got ${data.results.length})` };
    }
    for (let i = 0; i < data.results.length; i++) {
      const item = data.results[i];
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return { ok: false, error: `Malformed OSV batch entry at index ${i}` };
      }
      if (item.vulns !== undefined) {
        if (!Array.isArray(item.vulns)) {
          return { ok: false, error: `Malformed OSV vulns field at index ${i}` };
        }
        for (let j = 0; j < item.vulns.length; j++) {
          const v = item.vulns[j];
          if (!v || typeof v !== "object" || typeof v.id !== "string" || !v.id.trim()) {
            return { ok: false, error: `Malformed OSV vulnerability item at [${i}][${j}]` };
          }
        }
      }
    }
    return { ok: true, results: data.results };
  }

  function buildEvaluationStatus({
    strictLocal,
    depsCount,
    inventoriedCount,
    nonEvaluableCount = 0,
    unpinnedCount = 0,
    excludedFilesCount = 0,
    osvBatchesTotal,
    osvBatchesOk,
    evaluatedDeps,
    osvErrors,
    enrichment,
    kevState,
  }) {
    const eligibleCount = Number(depsCount || 0);
    const invCount = typeof inventoriedCount === "number" ? inventoriedCount : (eligibleCount + Number(nonEvaluableCount || 0));
    const totalScopeCount = invCount + Number(unpinnedCount || 0);
    const hasExclusions = Number(nonEvaluableCount || 0) > 0 || Number(unpinnedCount || 0) > 0 || Number(excludedFilesCount || 0) > 0;
    const inventory = {
      status: "complete",
      count: invCount,
      totalDetected: totalScopeCount,
      eligibleCount,
      nonEvaluableCount: Number(nonEvaluableCount || 0),
      unpinnedCount: Number(unpinnedCount || 0),
      excludedFilesCount: Number(excludedFilesCount || 0),
    };
    const evalDeps = typeof evaluatedDeps === "number"
      ? evaluatedDeps
      : (strictLocal ? 0 : (osvBatchesOk === osvBatchesTotal ? eligibleCount : Math.min(eligibleCount, osvBatchesOk * 100)));
    let osv;
    if (strictLocal) {
      osv = { status: "omitted_offline", queriedBatches: 0, totalBatches: osvBatchesTotal, succeededBatches: 0, failedBatches: 0, evaluatedDeps: 0, eligibleDeps: eligibleCount, totalDeps: totalScopeCount || invCount, enrichmentStatus: "omitted_offline", error: null };
    } else if (eligibleCount === 0 || osvBatchesTotal === 0) {
      // Zero eligible components (e.g. only Debian/generic PURLs or unpinned ranges) is NEVER "complete"
      osv = {
        status: "not_evaluated",
        queriedBatches: 0,
        totalBatches: 0,
        succeededBatches: 0,
        failedBatches: 0,
        evaluatedDeps: 0,
        eligibleDeps: 0,
        totalDeps: totalScopeCount || invCount,
        enrichmentStatus: "not_needed",
        error: `0/${totalScopeCount || invCount} components eligible for OSV.dev (${nonEvaluableCount} excluded ecosystem, ${unpinnedCount} unpinned)`,
      };
    } else if (evalDeps === 0) {
      osv = { status: "failed", queriedBatches: osvBatchesTotal, totalBatches: osvBatchesTotal, succeededBatches: 0, failedBatches: osvBatchesTotal, evaluatedDeps: 0, eligibleDeps: eligibleCount, totalDeps: totalScopeCount || invCount, enrichmentStatus: "failed", error: (osvErrors && osvErrors.length ? osvErrors.join("; ") : "OSV.dev query failed") };
    } else if (osvBatchesOk < osvBatchesTotal || evalDeps < eligibleCount || hasExclusions || (enrichment && (enrichment.status === "partial" || enrichment.status === "failed"))) {
      const reasons = [];
      if (osvErrors && osvErrors.length) reasons.push(osvErrors.join("; "));
      if (nonEvaluableCount > 0) reasons.push(`${nonEvaluableCount} non-OSV ecosystem component(s) excluded`);
      if (unpinnedCount > 0) reasons.push(`${unpinnedCount} unpinned version range(s) unresolved`);
      if (excludedFilesCount > 0) reasons.push(`${excludedFilesCount} file(s) omitted`);
      if (enrichment && enrichment.error) reasons.push(enrichment.error);
      osv = {
        status: "partial",
        queriedBatches: osvBatchesTotal,
        totalBatches: osvBatchesTotal,
        succeededBatches: osvBatchesOk,
        failedBatches: osvBatchesTotal - osvBatchesOk,
        evaluatedDeps: evalDeps,
        eligibleDeps: eligibleCount,
        totalDeps: totalScopeCount || invCount,
        enrichmentStatus: enrichment ? enrichment.status : "partial",
        error: reasons.join("; ") || `Partial OSV.dev coverage (${evalDeps}/${totalScopeCount || invCount})`,
      };
    } else {
      osv = { status: "complete", queriedBatches: osvBatchesTotal, totalBatches: osvBatchesTotal, succeededBatches: osvBatchesOk, failedBatches: 0, evaluatedDeps: evalDeps, eligibleDeps: eligibleCount, totalDeps: totalScopeCount || invCount, enrichmentStatus: enrichment ? enrichment.status : "not_needed", error: null };
    }

    let kev;
    if (strictLocal) {
      kev = { status: "omitted_offline", catalogSize: 0, error: null };
    } else if (osv.status === "not_evaluated") {
      kev = { status: "not_evaluated", catalogSize: kevState ? (kevState.catalogSize || 0) : 0, error: "Skipped because 0 components were eligible for OSV.dev" };
    } else if (kevState && kevState.status === "complete" && kevState.isPartial) {
      kev = { status: "partial", catalogSize: kevState.catalogSize || 0, ageDays: kevState.ageDays, error: kevState.error || "KEV catalog is partial or has mismatched count" };
    } else if (kevState && kevState.status === "complete" && kevState.isStale) {
      kev = { status: "stale", catalogSize: kevState.catalogSize || 0, ageDays: kevState.ageDays, error: kevState.error || `KEV catalog is stale (${kevState.ageDays != null ? kevState.ageDays + "d old" : "unknown age"})` };
    } else if (kevState && kevState.status === "complete") {
      kev = { status: "complete", catalogSize: kevState.catalogSize || 0, error: null };
    } else {
      kev = { status: "failed", catalogSize: 0, error: (kevState && kevState.error) || "KEV catalog unavailable" };
    }

    let overallStatus = "complete";
    if (strictLocal) overallStatus = "omitted_offline";
    else if (osv.status === "not_evaluated") overallStatus = "not_evaluated";
    else if (osv.status === "failed") overallStatus = "failed";
    else if (osv.status === "partial" || kev.status !== "complete") overallStatus = "partial";

    return {
      overallStatus,
      scoreAvailable: overallStatus === "complete",
      nonEvaluableCount: Number(nonEvaluableCount || 0),
      unpinnedCount: Number(unpinnedCount || 0),
      excludedFilesCount: Number(excludedFilesCount || 0),
      sources: { inventory, osv, kev },
    };
  }

  let memHistoryCache = null;
  let historyStorageDegraded = false;

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          memHistoryCache = parsed;
          return parsed;
        }
      }
    } catch (_) {
      historyStorageDegraded = true;
    }
    return Array.isArray(memHistoryCache) ? memHistoryCache.slice() : [];
  }

  function saveHistoryEntry(entry) {
    try {
      const list = loadHistory();
      const sameProj = (h) => (entry.projectId ? h.projectId === entry.projectId && (!entry.projectVersion || !h.projectVersion || h.projectVersion === entry.projectVersion) : !h.projectId);
      const isComplete = (h) => h && h.evalStatus === "complete" && typeof h.score === "number";
      // Never auto-compare two different manifests
      const prev = isComplete(entry)
        ? (list.find((h) => sameProj(h) && isComplete(h) && h.filename === entry.filename) || null)
        : null;
      list.unshift(entry);
      // Enforce per-project cap (12 per project) so 12 scans of Project A never evict Project B
      const countsByProj = new Map();
      const capped = [];
      for (const item of list) {
        const key = item && item.projectId ? String(item.projectId) : "__legacy__";
        const n = countsByProj.get(key) || 0;
        if (n < 12) {
          countsByProj.set(key, n + 1);
          capped.push(item);
        }
      }
      memHistoryCache = capped;
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(capped));
        historyStorageDegraded = false;
      } catch (_) {
        historyStorageDegraded = true;
      }
      return prev;
    } catch (_) {
      historyStorageDegraded = true;
      return null;
    }
  }

  function renderHistory() {
    const box = document.getElementById("historyBox");
    const listEl = document.getElementById("historyList");
    if (!box || !listEl) return;
    const activeProj = getActiveProjectMeta();
    const all = loadHistory();
    const list = activeProj
      ? all.filter((h) => h && h.projectId === activeProj.id)
      : all.filter((h) => h && !h.projectId);
    if (!list.length) {
      listEl.innerHTML = "";
      box.classList.add("hidden");
      return;
    }
    box.classList.remove("hidden");
    const ST = {
      en: { omitted_offline: "Offline (not evaluated)", failed: "Lookup failed", partial: "Partial coverage", complete: "Complete", score: "Score", deps: "Deps", vulns: "Vulns", triaged: "triaged" },
      es: { omitted_offline: "Sin conexión (no evaluado)", failed: "Consulta fallida", partial: "Cobertura parcial", complete: "Completa", score: "Puntuación", deps: "Deps", vulns: "Vulns", triaged: "triado" },
      de: { omitted_offline: "Offline (nicht geprüft)", failed: "Abfrage fehlgeschlagen", partial: "Teilweise Abdeckung", complete: "Vollständig", score: "Wert", deps: "Pakete", vulns: "Schwachst.", triaged: "geprüft" },
      fr: { omitted_offline: "Hors ligne (non évalué)", failed: "Requête échouée", partial: "Couverture partielle", complete: "Complète", score: "Score", deps: "Déps", vulns: "Vulns", triaged: "trié" },
      it: { omitted_offline: "Offline (non valutato)", failed: "Richiesta fallita", partial: "Copertura parziale", complete: "Completa", score: "Punteggio", deps: "Dip.", vulns: "Vuln", triaged: "vagliato" },
      nl: { omitted_offline: "Offline (niet geëvalueerd)", failed: "Opzoeking mislukt", partial: "Gedeeltelijke dekking", complete: "Volledig", score: "Score", deps: "Pakk.", vulns: "Kwetsb.", triaged: "getrieerd" },
    };
    const FREE_HISTORY_LIMIT = 3;
    const freeLimitNote = {
      en: `Free History: showing up to ${FREE_HISTORY_LIMIT} most recent scans (${list.length} stored locally; all prior data remains exportable via 'Export Local Data'). Unlimited multi-project history is included in Pro Kit (€39).`,
      es: `Historial Gratis: muestra los últimos ${FREE_HISTORY_LIMIT} escaneos (${list.length} guardados localmente; todos tus datos previos siguen exportables en «Exportar datos locales»). El historial ilimitado multiproyecto está en el Kit Pro (39 €).`,
      de: `Gratis-Verlauf: zeigt die letzten ${FREE_HISTORY_LIMIT} Scans (${list.length} lokal gespeichert; alle Daten über „Lokale Daten exportieren“ abrufbar). Unbegrenzter Multi-Projekt-Verlauf im Pro Kit (39 €).`,
      fr: `Historique Gratuit : affiche les ${FREE_HISTORY_LIMIT} derniers scans (${list.length} enregistrés localement ; toutes vos données restent exportables). Historique illimité multi-projets dans le Kit Pro (39 €).`,
      it: `Cronologia Gratis: mostra le ultime ${FREE_HISTORY_LIMIT} scansioni (${list.length} salvate in locale; tutti i dati precedenti restano esportabili). Cronologia illimitata multi-progetto nel Pro Kit (39 €).`,
      nl: `Gratis geschiedenis: toont de laatste ${FREE_HISTORY_LIMIT} scans (${list.length} lokaal opgeslagen; alle eerdere gegevens blijven exporteerbaar). Onbeperkte multi-projectgeschiedenis in Pro Kit (€39).`,
    };
    const sl = ST[currentLang] || ST.en;
    listEl.innerHTML = `<div class="muted small" style="margin-bottom:0.5rem">${escapeHtml(freeLimitNote[currentLang] || freeLimitNote.en)}</div>` + list.slice(0, FREE_HISTORY_LIMIT).map((h) => {
      const st = h.evalStatus || (typeof h.score === "number" ? "complete" : "failed");
      const scoreTxt = typeof h.score === "number" ? String(h.score) : "N/A";
      const vulnsTxt = h.vulns === null || h.vulns === undefined ? "—" : String(h.vulns);
      const kevTxt = h.kev === null || h.kev === undefined ? "—" : String(h.kev);
      const covTxt = typeof h.evaluatedDeps === "number" && typeof h.deps === "number" && st === "partial" ? ` (${h.evaluatedDeps}/${h.deps})` : "";
      const triTxt = h.triageUpdated ? ` · [${sl.triaged}]` : "";
      const badge = st !== "complete" ? ` · <em>${escapeHtml(sl[st] || st)}${escapeHtml(covTxt)}</em>` : "";
      return `
      <div class="history-item">
        <span><strong>${escapeHtml(h.filename)}</strong> <span class="muted">(${escapeHtml(h.ts.slice(0, 16).replace("T", " "))} UTC)</span></span>
        <span class="mono">${escapeHtml(sl.score)}: <strong>${scoreTxt}</strong> · ${escapeHtml(sl.deps)}: ${h.deps} · ${escapeHtml(sl.vulns)}: ${vulnsTxt} · KEV: ${kevTxt}${escapeHtml(triTxt)}${badge}</span>
      </div>`;
    }).join("");
  }

  function computeScoreAndCounts(findings, evaluation) {
    const list = Array.isArray(findings) ? findings : [];
    const active = list.filter((f) => f.vexStatus !== "not_affected" && f.vexStatus !== "fixed");
    const kevHits = active.filter((f) => f.isKev === true);
    const sevCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, UNKNOWN: 0 };
    active.forEach((f) => {
      const k = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].includes(f.severity) ? f.severity : "UNKNOWN";
      sevCounts[k] = (sevCounts[k] || 0) + 1;
    });
    const unavailable = evaluation && (evaluation.scoreAvailable === false || (evaluation.overallStatus && evaluation.overallStatus !== "complete"));
    if (unavailable) {
      return { active, kevHits, sevCounts, score: null, scoreAvailable: false };
    }
    const score = Math.max(5, 100 - sevCounts.CRITICAL * 14 - sevCounts.HIGH * 7 - sevCounts.MEDIUM * 3 - sevCounts.UNKNOWN * 2 - kevHits.length * 25 - 15);
    return { active, kevHits, sevCounts, score, scoreAvailable: true };
  }

  function renderScanMetricsAndTable() {
    if (!lastScanContext) return;
    const c = lastScanContext;
    const ev = c.evaluation || {
      overallStatus: "complete",
      scoreAvailable: true,
      sources: { inventory: { status: "complete", count: c.deps.length }, osv: { status: "complete" }, kev: { status: "complete" } },
    };
    const osvSt = ev.sources && ev.sources.osv ? ev.sources.osv.status : ev.overallStatus;
    const kevSt = ev.sources && ev.sources.kev ? ev.sources.kev.status : ev.overallStatus;
    const { active, kevHits, sevCounts, score, scoreAvailable } = computeScoreAndCounts(c.findings, ev);
    c.kevHits = kevHits;
    c.sevCounts = sevCounts;
    c.score = score;
    c.scoreAvailable = scoreAvailable;
    c.vex = ev.overallStatus === "complete" ? buildOpenVex(c.productName, c.findings) : null;

    const SCAN_I18N = {
      en: {
        diffPrev: "Diff vs Previous Scan", score: "CRA Score", activeVulns: "Active Vulns", bsi: "BSI TR-03183-2 Structural (Auto)", critHigh: "Critical/High", copyleft: "License Review (Copyleft)", pkgs: "pkg(s)", annex7: "Annex VII File Pending", annex5: "Annex V Declaration Pending",
        noVulns: "No known vulnerabilities found in OSV.dev for these {n} packages.",
        noVulnsOffline: "Strictly Local Mode: OSV.dev & KEV vulnerability lookup was omitted. Inventory ({n} packages) and CycloneDX 1.6 SBOM were generated locally.",
        noVulnsFailed: "OSV.dev lookup failed ({err}). Inventory ({n} packages) and SBOM were preserved, but vulnerabilities were NOT evaluated.",
        noVulnsPartial: "Partial evaluation: some OSV/KEV queries failed ({err}). Inventory ({n} packages) is preserved, but coverage is incomplete — 0 shown does not mean clean.",
        bannerOffline: "Strictly Local Mode: CycloneDX 1.6 SBOM ({n} deps) & SHA-256 generated offline. OSV.dev & KEV lookups were omitted — vulnerability score is Not Evaluated (N/A).",
        bannerFailed: "OSV.dev lookup failed ({err}): inventory ({n} deps) & SBOM preserved, but vulnerabilities were NOT evaluated (Score: N/A).",
        bannerPartial: "Partial evaluation ({osv} OSV, {kev} KEV): inventory ({n} deps) and partial findings preserved, but coverage is incomplete (Score: N/A).",
        notEval: "Not evaluated", partialChip: "Partial coverage",
        vexBlocked: "OpenVEX export is disabled until a complete OSV/KEV evaluation runs.",
      },
      es: {
        diffPrev: "Diferencia respecto al escaneo anterior", score: "Puntuación CRA", activeVulns: "Vulns activas", bsi: "BSI TR-03183-2 Estructural (Auto)", critHigh: "Críticas/Altas", copyleft: "Revisión de licencias (Copyleft)", pkgs: "paq.", annex7: "Falta Expediente Anexo VII", annex5: "Falta Declaración Anexo V",
        noVulns: "No se encontraron vulnerabilidades conocidas en OSV.dev para estos {n} paquetes.",
        noVulnsOffline: "Modo solo local: se omitió la consulta a OSV.dev y KEV. Se generaron localmente el inventario ({n} paquetes) y la SBOM CycloneDX 1.6.",
        noVulnsFailed: "La consulta a OSV.dev falló ({err}). Se conservó el inventario ({n} paquetes) y la SBOM, pero NO se evaluaron vulnerabilidades.",
        noVulnsPartial: "Evaluación parcial: fallaron algunas consultas OSV/KEV ({err}). El inventario ({n} paquetes) se conserva, pero la cobertura es incompleta.",
        bannerOffline: "Modo solo local: SBOM CycloneDX 1.6 ({n} deps) y SHA-256 generados sin conexión. Se omitió la consulta OSV.dev/KEV — puntuación no evaluada (N/A).",
        bannerFailed: "Consulta OSV.dev fallida ({err}): inventario ({n} deps) y SBOM conservados, pero vulnerabilidades NO evaluadas (Puntuación: N/A).",
        bannerPartial: "Evaluación parcial (OSV: {osv}, KEV: {kev}): se conservan inventario ({n} deps) y hallazgos parciales, pero la cobertura es incompleta (Puntuación: N/A).",
        notEval: "No evaluado", partialChip: "Cobertura parcial",
        vexBlocked: "La exportación OpenVEX está desactivada hasta completar una evaluación OSV/KEV completa.",
      },
      de: {
        diffPrev: "Vergleich zum vorherigen Scan", score: "CRA-Wert", activeVulns: "Aktive Schwachstellen", bsi: "BSI TR-03183-2 Struktur (Auto)", critHigh: "Kritisch/Hoch", copyleft: "Lizenzprüfung (Copyleft)", pkgs: "Paket(e)", annex7: "Anhang-VII-Akte ausstehend", annex5: "Anhang-V-Erklärung ausstehend",
        noVulns: "Keine bekannten Schwachstellen in OSV.dev für diese {n} Pakete gefunden.",
        noVulnsOffline: "Nur-Lokal-Modus: OSV.dev- & KEV-Abfrage ausgelassen. Inventar ({n} Pakete) und CycloneDX-1.6-SBOM wurden lokal erstellt.",
        noVulnsFailed: "OSV.dev-Abfrage fehlgeschlagen ({err}). Inventar ({n} Pakete) und SBOM erhalten, aber Schwachstellen wurden NICHT geprüft.",
        noVulnsPartial: "Teilweise Prüfung: einige OSV/KEV-Abfragen schlugen fehl ({err}). Inventar ({n} Pakete) erhalten, Abdeckung unvollständig.",
        bannerOffline: "Nur-Lokal-Modus: CycloneDX-1.6-SBOM ({n} Pakete) & SHA-256 offline erstellt. OSV.dev/KEV ausgelassen — Bewertung: N/A.",
        bannerFailed: "OSV.dev-Abfrage fehlgeschlagen ({err}): Inventar ({n} Pakete) & SBOM erhalten, Schwachstellen NICHT geprüft (Wert: N/A).",
        bannerPartial: "Teilweise Prüfung (OSV: {osv}, KEV: {kev}): Inventar ({n} Pakete) & Teilergebnisse erhalten, Abdeckung unvollständig (Wert: N/A).",
        notEval: "Nicht geprüft", partialChip: "Teilweise Abdeckung",
        vexBlocked: "OpenVEX-Export ist deaktiviert, bis eine vollständige OSV/KEV-Prüfung erfolgt.",
      },
      fr: {
        diffPrev: "Écart par rapport à l'analyse précédente", score: "Score CRA", activeVulns: "Vulns actives", bsi: "BSI TR-03183-2 Structurel (Auto)", critHigh: "Critiques/Élevées", copyleft: "Revue des licences (Copyleft)", pkgs: "paq.", annex7: "Dossier Annexe VII en attente", annex5: "Déclaration Annexe V en attente",
        noVulns: "Aucune vulnérabilité connue trouvée dans OSV.dev pour ces {n} paquets.",
        noVulnsOffline: "Mode strictement local : la requête OSV.dev et KEV a été omise. L'inventaire ({n} paquets) et le SBOM CycloneDX 1.6 ont été générés localement.",
        noVulnsFailed: "Échec de la requête OSV.dev ({err}). L'inventaire ({n} paquets) et le SBOM sont conservés, mais les vulnérabilités n'ont PAS été évaluées.",
        noVulnsPartial: "Évaluation partielle : certaines requêtes OSV/KEV ont échoué ({err}). L'inventaire ({n} paquets) est conservé, mais la couverture est incomplète.",
        bannerOffline: "Mode strictement local : SBOM CycloneDX 1.6 ({n} paq.) et SHA-256 générés hors ligne. Requêtes OSV.dev/KEV omises — score non évalué (N/A).",
        bannerFailed: "Échec OSV.dev ({err}) : inventaire ({n} paq.) et SBOM conservés, vulnérabilités NON évaluées (Score : N/A).",
        bannerPartial: "Évaluation partielle (OSV : {osv}, KEV : {kev}) : inventaire ({n} paq.) et résultats partiels conservés, couverture incomplète (Score : N/A).",
        notEval: "Non évalué", partialChip: "Couverture partielle",
        vexBlocked: "L'export OpenVEX est désactivé tant qu'une évaluation OSV/KEV complète n'est pas effectuée.",
      },
      it: {
        diffPrev: "Differenza rispetto alla scansione precedente", score: "Punteggio CRA", activeVulns: "Vuln attive", bsi: "BSI TR-03183-2 Strutturale (Auto)", critHigh: "Critiche/Alte", copyleft: "Revisione licenze (Copyleft)", pkgs: "pacc.", annex7: "Fascicolo Allegato VII in sospeso", annex5: "Dichiarazione Allegato V in sospeso",
        noVulns: "Nessuna vulnerabilità nota trovata su OSV.dev per questi {n} pacchetti.",
        noVulnsOffline: "Modalità solo locale: ricerca OSV.dev e KEV omessa. Inventario ({n} pacchetti) e SBOM CycloneDX 1.6 generati localmente.",
        noVulnsFailed: "Ricerca OSV.dev fallita ({err}). Inventario ({n} pacchetti) e SBOM conservati, ma le vulnerabilità NON sono state valutate.",
        noVulnsPartial: "Valutazione parziale: alcune query OSV/KEV sono fallite ({err}). Inventario ({n} pacchetti) conservato, ma copertura incompleta.",
        bannerOffline: "Modalità solo locale: SBOM CycloneDX 1.6 ({n} pacc.) e SHA-256 generati offline. Ricerche OSV.dev/KEV omesse — punteggio non valutato (N/A).",
        bannerFailed: "Ricerca OSV.dev fallita ({err}): inventario ({n} pacc.) e SBOM conservati, vulnerabilità NON valutate (Punteggio: N/A).",
        bannerPartial: "Valutazione parziale (OSV: {osv}, KEV: {kev}): inventario ({n} pacc.) e risultati parziali conservati, copertura incompleta (Punteggio: N/A).",
        notEval: "Non valutato", partialChip: "Copertura parziale",
        vexBlocked: "L'esportazione OpenVEX è disattivata finché non viene completata una valutazione OSV/KEV.",
      },
      nl: {
        diffPrev: "Verschil t.o.v. vorige scan", score: "CRA-score", activeVulns: "Actieve kwetsbaarheden", bsi: "BSI TR-03183-2 Structureel (Auto)", critHigh: "Kritiek/Hoog", copyleft: "Licentiebeoordeling (Copyleft)", pkgs: "pakket(ten)", annex7: "Bijlage VII-dossier in behandeling", annex5: "Bijlage V-verklaring in behandeling",
        noVulns: "Geen bekende kwetsbaarheden gevonden in OSV.dev voor deze {n} pakketten.",
        noVulnsOffline: "Alleen-lokaalmodus: OSV.dev- & KEV-opzoeking overgeslagen. Inventaris ({n} pakketten) en CycloneDX 1.6 SBOM zijn lokaal gegenereerd.",
        noVulnsFailed: "OSV.dev-opzoeking mislukt ({err}). Inventaris ({n} pakketten) en SBOM behouden, maar kwetsbaarheden zijn NIET geëvalueerd.",
        noVulnsPartial: "Gedeeltelijke evaluatie: sommige OSV/KEV-aanvragen mislukten ({err}). Inventaris ({n} pakketten) behouden, maar dekking is onvolledig.",
        bannerOffline: "Alleen-lokaalmodus: CycloneDX 1.6 SBOM ({n} pakk.) & SHA-256 offline gegenereerd. OSV.dev/KEV overgeslagen — score niet geëvalueerd (N/A).",
        bannerFailed: "OSV.dev-opzoeking mislukt ({err}): inventaris ({n} pakk.) & SBOM behouden, kwetsbaarheden NIET geëvalueerd (Score: N/A).",
        bannerPartial: "Gedeeltelijke evaluatie (OSV: {osv}, KEV: {kev}): inventaris ({n} pakk.) en deelresultaten behouden, dekking onvolledig (Score: N/A).",
        notEval: "Niet geëvalueerd", partialChip: "Gedeeltelijke dekking",
        vexBlocked: "OpenVEX-export is uitgeschakeld totdat een volledige OSV/KEV-evaluatie is uitgevoerd.",
      },
    };
    const si = SCAN_I18N[currentLang] || SCAN_I18N.en;

    const EXAMPLE_TAG_I18N = { en: "[EXAMPLE] ", es: "[EJEMPLO] ", de: "[BEISPIEL] ", fr: "[EXEMPLE] ", it: "[ESEMPIO] ", nl: "[VOORBEELD] " };
  const demoPrefix = c.isDemo ? (EXAMPLE_TAG_I18N[currentLang] || "[EXAMPLE] ") : "";
    document.getElementById("scannedFileName").textContent = `${demoPrefix}${c.filename}`;
    document.getElementById("scannedFileHash").textContent = c.digest;
    document.getElementById("scoreValue").textContent = scoreAvailable && typeof score === "number" ? `${score}` : "N/A";
    const ring = document.getElementById("gaugeRing");
    if (ring) {
      const circ = 314;
      if (scoreAvailable && typeof score === "number") {
        ring.style.strokeDashoffset = String(circ - (circ * score) / 100);
        ring.style.stroke = score >= 75 ? "#10b981" : score >= 45 ? "#f59e0b" : "#ef4444";
      } else {
        ring.style.strokeDashoffset = String(circ);
        ring.style.stroke = "#71717a";
      }
    }
    const osvHasCounts = osvSt === "complete" || osvSt === "partial";
    const kevHasCounts = kevSt === "complete" && osvHasCounts;
    document.getElementById("depCount").textContent = String(c.deps.length);
    document.getElementById("vulnCount").textContent = osvHasCounts ? (osvSt === "partial" ? `${active.length}+` : String(active.length)) : "—";
    document.getElementById("critHighCount").textContent = osvHasCounts ? String(sevCounts.CRITICAL + sevCounts.HIGH) : "—";
    document.getElementById("kevHitCount").textContent = kevHasCounts ? String(kevHits.length) : "—";

    const total = Math.max(1, active.length);
    document.getElementById("sevBar").innerHTML = active.length
      ? `<div class="sev-seg sev-crit" style="width:${(sevCounts.CRITICAL / total) * 100}%"></div>
         <div class="sev-seg sev-high" style="width:${(sevCounts.HIGH / total) * 100}%"></div>
         <div class="sev-seg sev-med" style="width:${(sevCounts.MEDIUM / total) * 100}%"></div>
         <div class="sev-seg sev-low" style="width:${(sevCounts.LOW / total) * 100}%"></div>`
      : (ev.overallStatus === "complete"
          ? `<div class="sev-seg sev-clean" style="width:100%"></div>`
          : `<div class="sev-seg sev-uneval" style="width:100%;background:#52525b"></div>`);

    const statusEl = document.getElementById("scanStatus");
    const osvSrc = ev.sources && ev.sources.osv ? ev.sources.osv : null;
    const osvCovTxt = osvSrc && typeof osvSrc.evaluatedDeps === "number" && typeof osvSrc.totalDeps === "number" && osvSrc.totalDeps > 0
      ? `${osvSrc.evaluatedDeps}/${osvSrc.totalDeps}`
      : "";
    if (statusEl) {
      const errTxt = (osvSrc && osvSrc.error) || (ev.sources && ev.sources.kev && ev.sources.kev.error) || "network/API error";
      if (ev.overallStatus === "omitted_offline") {
        statusEl.textContent = si.bannerOffline.replace("{n}", String(c.deps.length));
        statusEl.classList.remove("hidden");
      } else if (ev.overallStatus === "failed" || ev.overallStatus === "not_evaluated") {
        statusEl.textContent = si.bannerFailed.replace("{err}", errTxt).replace("{n}", String(c.deps.length));
        statusEl.classList.remove("hidden");
      } else if (ev.overallStatus === "partial") {
        const osvLbl = osvCovTxt ? `${osvSt} (${osvCovTxt})` : osvSt;
        statusEl.textContent = si.bannerPartial.replace("{osv}", osvLbl).replace("{kev}", kevSt).replace("{n}", String(c.deps.length));
        statusEl.classList.remove("hidden");
      } else {
        statusEl.classList.add("hidden");
      }
    }

    const vexErrors = validateOpenVexFindings(c.findings, c.vexMeta || {});
    c.vexErrors = vexErrors;
    c.vex = ev.overallStatus === "complete" && !vexErrors.length ? buildOpenVex(c.productName, c.findings, c.vexMeta || {}) : null;

    const vexBtn = document.getElementById("downloadVexBtn");
    if (vexBtn) {
      // On Free web, this button opens a non-exportable OpenVEX v0.2 Pro Preview (never exports invalid VEX)
      vexBtn.disabled = false;
      vexBtn.title = "OpenVEX v0.2 Preview (Full validated OpenVEX export included in Pro Kit €39)";
    }
    const csvBtnEl = document.getElementById("downloadCsvBtn");
    if (csvBtnEl) {
      // On Free web, this button opens a non-exportable Pro CSV Preview
      csvBtnEl.disabled = false;
      csvBtnEl.title = "Pro Compliance CSV Preview (Full CSV export included in Pro Kit €39)";
    }

    const banner = document.getElementById("art14Banner");
    if (kevHits.length) {
      banner.classList.remove("hidden");
      const ids = escapeHtml(kevHits.map((k) => k.cve).join(", "));
      const msgMap = {
        es: `<strong>ALERTA ARTÍCULO 14 CRA (PLAZO 24h ENISA):</strong> ${kevHits.length} vulnerabilidad(es) CISA KEV explotada(s) activamente (${ids}). Verifica explotabilidad inmediatamente y envía preaviso a ENISA en menos de 24 horas.`,
        de: `<strong>CRA ARTIKEL 14 ALARM (24h ENISA-FRIST):</strong> ${kevHits.length} aktiv ausgenutzte CISA KEV Schwachstelle(n) erkannt (${ids}). Sofort prüfen und innerhalb von 24h an ENISA melden.`,
        fr: `<strong>ALERTE ARTICLE 14 CRA (DÉLAI 24h ENISA) :</strong> ${kevHits.length} vulnérabilité(s) CISA KEV activement exploitée(s) (${ids}). Vérifiez immédiatement et notifiez l'ENISA sous 24 heures.`,
        it: `<strong>ALLERTA ARTICOLO 14 CRA (SCADENZA 24h ENISA):</strong> ${kevHits.length} vulnerabilità CISA KEV sfruttata/e attivamente (${ids}). Verifica subito e notifica ENISA entro 24 ore.`,
        nl: `<strong>CRA ARTIKEL 14 MELDING (24u ENISA-DEADLINE):</strong> ${kevHits.length} actief uitgebuite CISA KEV kwetsbaarheid/kwetsbaarheden (${ids}). Controleer direct en meld binnen 24 uur aan ENISA.`,
      };
      banner.innerHTML = msgMap[currentLang] || `<strong>CRA ARTICLE 14 ALERT (24h ENISA DEADLINE):</strong> ${kevHits.length} actively exploited CISA KEV match(es) detected (${ids}). Under EU CRA Article 14 (active since Sept 11, 2026), verify exploitability immediately and submit an ENISA early warning within 24 hours.`;
    } else {
      banner.classList.add("hidden");
    }

    const diffEl = document.getElementById("diffBanner");
    if (diffEl && scoreAvailable && typeof score === "number" && c.prevScan && typeof c.prevScan.score === "number" && c.prevScan.evalStatus === "complete") {
      const dScore = score - c.prevScan.score;
      const dVulns = active.length - c.prevScan.vulns;
      diffEl.classList.remove("hidden");
      diffEl.innerHTML = `<strong>${escapeHtml(si.diffPrev)} (${escapeHtml(c.prevScan.filename)}):</strong> ${escapeHtml(si.score)} ${c.prevScan.score} → <strong>${score}</strong> (${dScore >= 0 ? "+" : ""}${dScore}) · ${escapeHtml(si.activeVulns)} ${c.prevScan.vulns} → <strong>${active.length}</strong> (${dVulns > 0 ? "+" : ""}${dVulns})`;
    } else if (diffEl) {
      diffEl.classList.add("hidden");
    }

    const fixBox = document.getElementById("fixCmdBox");
    const fixText = document.getElementById("fixCmdText");
    const cmd = buildFixCommands(c.findings);
    if (fixBox && fixText) {
      if (cmd) {
        fixBox.classList.remove("hidden");
        fixText.textContent = cmd;
      } else {
        fixBox.classList.add("hidden");
      }
    }

    const bsi = c.bsi;
    const copyleft = c.deps.filter((d) => isCopyleftReviewNeeded(d.license));
    const chips = [
      { ok: true, text: `${si.bsi}: ${bsi.passed}/${bsi.total} (CycloneDX 1.6)` },
      { ok: kevHasCounts && kevHits.length === 0, text: kevHasCounts ? `Art. 14 KEV: ${kevHits.length}` : `Art. 14 KEV: ${si.notEval}` },
      { ok: osvSt === "complete" && sevCounts.CRITICAL + sevCounts.HIGH === 0, text: osvHasCounts ? `${si.critHigh}: ${sevCounts.CRITICAL}/${sevCounts.HIGH}${osvSt === "partial" ? " (" + si.partialChip + (osvCovTxt ? " " + osvCovTxt : "") + ")" : ""}` : `${si.critHigh}: ${si.notEval}` },
      ...(copyleft.length ? [{ ok: false, text: `${si.copyleft}: ${copyleft.length} ${si.pkgs}` }] : []),
      { ok: false, text: si.annex7 },
      { ok: false, text: si.annex5 },
    ];
    const gapChips = document.getElementById("gapChips");
    if (gapChips) gapChips.innerHTML = chips.map((g) => `<span class="chip ${g.ok ? "ok" : ""}">${escapeHtml(g.text)}</span>`).join("");

    const sevOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, UNKNOWN: 4 };
    c.findings.sort((a, b) => ((b.isKev === true) - (a.isKev === true)) || ((sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9)));

    const tbody = document.getElementById("vulnTableBody");
    const pagerEl = document.getElementById("vulnPager");
    if (!c.findings.length) {
      const errTxt = (ev.sources && ev.sources.osv && ev.sources.osv.error) || (ev.sources && ev.sources.kev && ev.sources.kev.error) || "network/API error";
      let emptyMsg = si.noVulns.replace("{n}", String(c.deps.length));
      if (ev.overallStatus === "omitted_offline") emptyMsg = si.noVulnsOffline.replace("{n}", String(c.deps.length));
      else if (ev.overallStatus === "failed") emptyMsg = si.noVulnsFailed.replace("{err}", errTxt).replace("{n}", String(c.deps.length));
      else if (ev.overallStatus === "partial") emptyMsg = si.noVulnsPartial.replace("{err}", errTxt).replace("{n}", String(c.deps.length));
      tbody.innerHTML = `<tr><td colspan="7" class="muted">${escapeHtml(emptyMsg)}</td></tr>`;
      if (pagerEl) { pagerEl.innerHTML = ""; pagerEl.classList.add("hidden"); }
    } else {
      const PAGE_SIZE = 50;
      const totalPages = Math.max(1, Math.ceil(c.findings.length / PAGE_SIZE));
      c._page = Math.min(Math.max(1, c._page || 1), totalPages);
      const startIdx = (c._page - 1) * PAGE_SIZE;
      const endIdx = Math.min(c.findings.length, startIdx + PAGE_SIZE);
      const pageItems = c.findings.slice(startIdx, endIdx);
      tbody.innerHTML = pageItems.map((f, localIdx) => {
        const idx = startIdx + localIdx;
        return `
        <tr style="${f.vexStatus === "not_affected" || f.vexStatus === "fixed" ? "opacity:0.55" : ""}">
          <td><code>${escapeHtml(f.package)}@${escapeHtml(f.version)}</code></td>
          <td><span class="muted small">${escapeHtml(f.ecosystem)}</span></td>
          <td><a href="https://osv.dev/vulnerability/${encodeURIComponent(f.id)}" target="_blank" rel="noopener"><code>${escapeHtml(f.cve)}</code></a></td>
          <td><span class="sev-${escapeHtml(f.severity)}">${escapeHtml(f.severity)}</span></td>
          <td><code>${escapeHtml(f.fixed)}</code></td>
          <td>${f.isKev === true ? '<span class="tag-kev" title="Potential Art. 14 trigger — verify exploitability & EU market scope">KEV (verify Art.14)</span>' : (f.isKev === false ? '<span class="tag-ok">No</span>' : '<span class="muted small">—</span>')}</td>
          <td>
            <select class="vex-select" data-vex-idx="${idx}" aria-label="VEX status">
              <option value="under_investigation" ${f.vexStatus === "under_investigation" ? "selected" : ""}>In Triage</option>
              <option value="affected" ${f.vexStatus === "affected" ? "selected" : ""}>Affected</option>
              <option value="not_affected" ${f.vexStatus === "not_affected" ? "selected" : ""}>Not Affected</option>
              <option value="fixed" ${f.vexStatus === "fixed" ? "selected" : ""}>Fixed (declared)</option>
            </select>
          </td>
        </tr>`;
      }).join("");
      if (pagerEl) {
        if (totalPages > 1) {
          pagerEl.classList.remove("hidden");
          const pgTxt = {
            en: `Showing ${startIdx + 1}–${endIdx} of ${c.findings.length} findings (Page ${c._page}/${totalPages})`,
            es: `Mostrando ${startIdx + 1}–${endIdx} de ${c.findings.length} hallazgos (Página ${c._page}/${totalPages})`,
            de: `Zeige ${startIdx + 1}–${endIdx} von ${c.findings.length} Befunden (Seite ${c._page}/${totalPages})`,
            fr: `Affichage ${startIdx + 1}–${endIdx} sur ${c.findings.length} résultats (Page ${c._page}/${totalPages})`,
            it: `Visualizzati ${startIdx + 1}–${endIdx} di ${c.findings.length} risultati (Pagina ${c._page}/${totalPages})`,
            nl: `Toont ${startIdx + 1}–${endIdx} van ${c.findings.length} bevindingen (Pagina ${c._page}/${totalPages})`,
          }[currentLang] || `Showing ${startIdx + 1}–${endIdx} of ${c.findings.length}`;
          pagerEl.innerHTML = `<span class="muted small">${escapeHtml(pgTxt)}</span><div style="display:flex;gap:0.4rem"><button type="button" class="btn btn-sm btn-secondary" id="vulnPrevPage" ${c._page <= 1 ? "disabled" : ""}>←</button><button type="button" class="btn btn-sm btn-secondary" id="vulnNextPage" ${c._page >= totalPages ? "disabled" : ""}>→</button></div>`;
          pagerEl.querySelector("#vulnPrevPage")?.addEventListener("click", () => { if (c._page > 1) { c._page--; renderScanMetricsAndTable(); } });
          pagerEl.querySelector("#vulnNextPage")?.addEventListener("click", () => { if (c._page < totalPages) { c._page++; renderScanMetricsAndTable(); } });
        } else {
          pagerEl.innerHTML = "";
          pagerEl.classList.add("hidden");
        }
      }
      tbody.querySelectorAll(".vex-select").forEach((sel) => {
        sel.addEventListener("change", (e) => {
          const i = Number(e.target.getAttribute("data-vex-idx"));
          if (c.findings[i]) {
            c.findings[i].vexStatus = e.target.value;
            c.triageUpdated = true;
            renderScanMetricsAndTable();
            if (!c.isDemo) {
              // Update existing history entry for this scan (if present) and sync already-attached report without re-attaching removed scans
              try {
                const list = loadHistory();
                const hit = list.find((h) => h && h.projectId === c.projectId && h.filename === c.filename && h.ts === c.scannedAt);
                if (hit) {
                  hit.vulns = c.findings.filter((x) => x.vexStatus !== "not_affected" && x.vexStatus !== "fixed").length;
                  hit.kev = c.kevHits.length;
                  hit.score = c.score;
                  hit.triageUpdated = true;
                  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
                  renderHistory();
                }
              } catch (_) {}
              window.dispatchEvent(new CustomEvent("cracomply:scan-triage-updated", { detail: c }));
            }
          }
        });
      });
    }
    renderHistory();
  }

  async function scanEntries(entries, pinnedOpts = null) {
    const inheritOp = pinnedOpts && pinnedOpts.inheritOperation ? pinnedOpts.inheritOperation : null;
    if (scanInFlight && !inheritOp) return;
    // Pin project, version, and privacy mode SYNCHRONOUSLY before any await
    const pinnedProject = inheritOp ? inheritOp.project : (pinnedOpts && "pinnedProject" in pinnedOpts ? pinnedOpts.pinnedProject : getActiveProjectMeta());
    const startedStrictLocal = inheritOp
      ? inheritOp.startedStrictLocal
      : (pinnedOpts && typeof pinnedOpts.startedStrictLocal === "boolean" ? pinnedOpts.startedStrictLocal : isStrictLocalNow());
    const isDemo = Boolean(pinnedOpts && pinnedOpts.isDemo);
    const mySeq = inheritOp ? inheritOp.seq : ++scanSeq;
    const abortCtrl = inheritOp ? pinnedOpts.abortCtrl : new AbortController();
    activeScanAbort = abortCtrl;
    const runMeta = inheritOp || {
      seq: mySeq,
      project: pinnedProject,
      startedStrictLocal,
      cancelled: false,
      staleProject: false,
      switchedToLocal: false,
    };
    activeScanMeta = runMeta;
    scanInFlight = true;

    const status = document.getElementById("scanStatus");
    const results = document.getElementById("scanResults");
    status.classList.remove("hidden");
    results.classList.add("hidden");
    setCancelBtnVisible(true);

    const isInvalidated = () => (
      mySeq !== scanSeq ||
      runMeta.cancelled ||
      runMeta.staleProject ||
      !isSameProjectMeta(pinnedProject, getActiveProjectMeta())
    );
    const projLabel = pinnedProject ? `${pinnedProject.name} v${pinnedProject.version}` : "Workspace";

    try {
      // Deterministic sorted order by filename for reproducible aggregate digest
      const sortedEntries = entries.slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
      const merged = new Map();
      const names = [];
      const allUnpinned = [];
      const allWarnings = Array.isArray(pinnedOpts && pinnedOpts.extraWarnings) ? pinnedOpts.extraWarnings.slice() : [];
      const fileDigests = [];
      for (const item of sortedEntries) {
        names.push(item.name);
        const parsed = parseManifestDetailed(item.name, item.text);
        if (parsed.unpinned.length) allUnpinned.push(...parsed.unpinned);
        if (parsed.warnings.length) allWarnings.push(...parsed.warnings);
        for (const d of parsed.deps) {
          const key = d.purl || `${d.ecosystem}|${d.group || ""}|${d.name}|${d.version}`;
          merged.set(key, d);
        }
      }
      const deps = Array.from(merged.values());
      const evaluableDeps = deps.filter((d) => d.evaluable !== false);
      const nonEvaluableDeps = deps.filter((d) => d.evaluable === false);
      const label = names.length > 1 ? `${names.length} manifests (${names.slice(0, 2).join(" + ")})` : names[0];
      if (!deps.length) {
        status.textContent = `No pinned dependencies found in ${label}.${allUnpinned.length ? ` (${allUnpinned.length} unpinned range(s) skipped)` : ""} Supported: package-lock.json, package.json, requirements.txt, poetry.lock, go.mod, Cargo.lock, composer.lock, pom.xml, Gemfile.lock, CycloneDX, SPDX.`;
        return;
      }

      const P = pg();
      const modeLbl = startedStrictLocal ? P.modeLocal : P.modeConn;
      status.textContent = (startedStrictLocal ? P.localRun : P.connRun)
        .replace("{proj}", projLabel)
        .replace("{mode}", modeLbl)
        .replace("{n}", String(deps.length))
        .replace("{file}", label);

      for (const item of sortedEntries) {
        const bytes = item.bytes instanceof Uint8Array ? item.bytes : new TextEncoder().encode(String(item.text || ""));
        const h = await sha256Bytes(bytes);
        fileDigests.push({ file: item.name, sha256: h, bytes: bytes.length });
      }
      const digest = fileDigests.length === 1
        ? fileDigests[0].sha256
        : await sha256Hex(fileDigests.map((x) => `${x.file}:${x.sha256}`).join("\n"));

      if (isInvalidated()) {
        if (!runMeta.cancelled && status) {
          status.textContent = pg().staleProj.replace("{proj}", projLabel);
          status.classList.remove("hidden");
        }
        return;
      }

      const productName = isDemo ? `${names[0].replace(/\.[^.]+$/, "")}-demo` : (pinnedProject ? pinnedProject.name : names[0].replace(/\.[^.]+$/, ""));
      const sbom = buildCycloneDx(productName, deps, {
        projectName: isDemo ? `${names[0].replace(/\.[^.]+$/, "")} [DEMO]` : (pinnedProject ? pinnedProject.name : productName),
        projectVersion: isDemo ? null : (pinnedProject ? pinnedProject.version : null),
        isDemo,
      });
      const bsi = validateBsiTr03183(sbom);

      const findings = [];
      const osvBatchesTotal = Math.ceil(evaluableDeps.length / 100);
      let osvBatchesOk = 0;
      let evaluatedDeps = 0;
      const osvErrors = [];
      let enrichment = { status: "not_needed", succeeded: 0, total: 0, error: null };
      let effectiveStrictLocal = startedStrictLocal || runMeta.switchedToLocal || isStrictLocalNow();

      if (!effectiveStrictLocal) {
        const MAX_OSV_PAGES = 10;
        const MAX_OSV_RETRIES = 2;
        const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
        const fetchOsvBatchWithRetry = async (queries) => {
          let lastErr = null;
          for (let attempt = 0; attempt <= MAX_OSV_RETRIES; attempt++) {
            if (isInvalidated()) return { aborted: true };
            if (runMeta.switchedToLocal || isStrictLocalNow()) {
              return { switchedLocal: true };
            }
            try {
              const resp = await fetchWithTimeout(OSV_BATCH_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ queries }),
              }, 15000, abortCtrl.signal);
              if (isInvalidated()) return { aborted: true };
              if (resp.ok) {
                const data = await resp.json();
                if (isInvalidated()) return { aborted: true };
                const check = validateOsvBatchResponse(data, queries.length);
                if (!check.ok) throw new Error(check.error);
                return { ok: true, results: check.results };
              }
              const retryable = resp.status === 429 || resp.status === 502 || resp.status === 503 || resp.status === 504;
              lastErr = new Error(`OSV API HTTP ${resp.status}`);
              if (!retryable || attempt === MAX_OSV_RETRIES) throw lastErr;
              const baseDelay = typeof window.CRACOMPLY_OSV_RETRY_DELAY_MS === "number" ? window.CRACOMPLY_OSV_RETRY_DELAY_MS : 250;
              if (baseDelay > 0) await sleepMs(baseDelay * (attempt + 1));
            } catch (err) {
              if (isInvalidated()) return { aborted: true };
              if (runMeta.switchedToLocal || isStrictLocalNow()) return { switchedLocal: true };
              lastErr = err;
              const msg = String((err && err.message) || "");
              const isTimeoutOrNet = (err && err.name === "AbortError") || /timeout|network|fetch|HTTP (429|502|503|504)/i.test(msg);
              if (!isTimeoutOrNet || attempt === MAX_OSV_RETRIES) {
                return { ok: false, error: msg || "OSV batch failed" };
              }
              const baseDelay = typeof window.CRACOMPLY_OSV_RETRY_DELAY_MS === "number" ? window.CRACOMPLY_OSV_RETRY_DELAY_MS : 250;
              if (baseDelay > 0) await sleepMs(baseDelay * (attempt + 1));
            }
          }
          return { ok: false, error: (lastErr && lastErr.message) || "OSV batch failed" };
        };

        const seenFindings = new Set();
        for (let i = 0, batchIdx = 1; i < evaluableDeps.length; i += 100, batchIdx++) {
          if (isInvalidated()) {
            if (!runMeta.cancelled && status) {
              status.textContent = pg().staleProj.replace("{proj}", projLabel);
              status.classList.remove("hidden");
            }
            return;
          }
          if (runMeta.switchedToLocal || isStrictLocalNow()) {
            osvErrors.push(pg().switchedLocal);
            break;
          }
          const chunk = evaluableDeps.slice(i, i + 100);
          status.textContent = pg().connBatch
            .replace("{proj}", projLabel)
            .replace("{mode}", pg().modeConn)
            .replace("{b}", String(batchIdx))
            .replace("{t}", String(osvBatchesTotal))
            .replace("{x}", String(evaluatedDeps))
            .replace("{y}", String(evaluableDeps.length));

          const items = chunk.map((dep) => ({ dep, pageToken: null, seenTokens: new Set(), pages: 0, ok: false, vulns: [] }));
          let pending = items.slice();
          let switchedDuringChunk = false;
          while (pending.length > 0) {
            const queries = pending.map((p) => {
              const q = { package: { name: p.dep.name, ecosystem: p.dep.ecosystem }, version: p.dep.version };
              if (p.pageToken) q.page_token = p.pageToken;
              return q;
            });
            const res = await fetchOsvBatchWithRetry(queries);
            if (res.aborted) return;
            if (res.switchedLocal) {
              osvErrors.push(pg().switchedLocal);
              switchedDuringChunk = true;
              break;
            }
            if (!res.ok) {
              osvErrors.push(res.error || "OSV batch failed");
              break;
            }
            const nextPending = [];
            res.results.forEach((entry, idx) => {
              const item = pending[idx];
              if (Array.isArray(entry.vulns)) item.vulns.push(...entry.vulns);
              const hasTok = Object.prototype.hasOwnProperty.call(entry, "next_page_token") && entry.next_page_token !== undefined && entry.next_page_token !== null;
              if (hasTok && typeof entry.next_page_token !== "string") {
                osvErrors.push(`Invalid OSV next_page_token type (${typeof entry.next_page_token}) for ${item.dep.name}@${item.dep.version}`);
                return;
              }
              if (hasTok && entry.next_page_token.length > 0 && !entry.next_page_token.trim()) {
                osvErrors.push(`Invalid blank OSV next_page_token for ${item.dep.name}@${item.dep.version}`);
                return;
              }
              const nextTok = hasTok ? entry.next_page_token.trim() : "";
              if (nextTok) {
                if (item.seenTokens.has(nextTok)) {
                  osvErrors.push(`Repeated OSV next_page_token detected for ${item.dep.name}@${item.dep.version}`);
                } else if (item.pages + 1 >= MAX_OSV_PAGES) {
                  osvErrors.push(`OSV pagination cap (${MAX_OSV_PAGES} pages) exceeded for ${item.dep.name}@${item.dep.version}`);
                } else {
                  item.seenTokens.add(nextTok);
                  item.pageToken = nextTok;
                  item.pages += 1;
                  nextPending.push(item);
                }
              } else {
                item.ok = true;
              }
            });
            pending = nextPending;
          }
          const chunkOkDeps = items.filter((p) => p.ok).length;
          evaluatedDeps += chunkOkDeps;
          if (chunkOkDeps === chunk.length) osvBatchesOk++;
          const kevIncomplete = Boolean(kevLoadState.isStale || kevLoadState.isPartial);
          for (const item of items) {
            const dep = item.dep;
            for (const v of item.vulns) {
              const dedupKey = `${dep.ecosystem}|${dep.name}|${dep.version}|${v.id}`;
              if (seenFindings.has(dedupKey)) continue;
              seenFindings.add(dedupKey);
              const vidUpper = String(v.id || "").toUpperCase();
              const kevMatch = kevLoadState.status === "complete"
                ? (kevSet.has(vidUpper) ? true : (kevIncomplete ? null : false))
                : null;
              findings.push({
                package: dep.name,
                version: dep.version,
                ecosystem: dep.ecosystem,
                purl: buildPurl(dep),
                id: v.id,
                cve: v.id,
                aliases: v.aliases || [],
                severity: "UNKNOWN",
                fixed: "Check advisory",
                isKev: kevMatch,
                vexStatus: "under_investigation",
                vexJustification: "",
                vexEvidence: "",
              });
            }
          }
          if (switchedDuringChunk) break;
        }
        if (isInvalidated()) return;
        if (findings.length && !runMeta.switchedToLocal && !isStrictLocalNow()) {
          enrichment = await enrichAdvisories(findings, abortCtrl.signal);
          if (isInvalidated()) return;
        } else if (findings.length && (runMeta.switchedToLocal || isStrictLocalNow())) {
          enrichment = { status: "partial", succeeded: 0, total: findings.length, error: pg().switchedLocal };
        }
      }

      if (isInvalidated()) return;

      const excludedFilesCount = Number((pinnedOpts && pinnedOpts.excludedFilesCount) || 0);
      const evaluation = buildEvaluationStatus({
        strictLocal: effectiveStrictLocal,
        depsCount: evaluableDeps.length,
        inventoriedCount: deps.length,
        nonEvaluableCount: nonEvaluableDeps.length,
        unpinnedCount: allUnpinned.length,
        excludedFilesCount,
        osvBatchesTotal,
        osvBatchesOk,
        evaluatedDeps,
        osvErrors,
        enrichment,
        kevState: kevLoadState,
      });
      evaluation.warnings = allWarnings;

      const ws = window.CRACOMPLY_WORKSPACE_API;
      const activeFullProj = ws && ws.getActiveProject ? ws.getActiveProject(ws.loadProjects()) : null;
      const vexMeta = {
        author: activeFullProj && !activeFullProj.isFictional ? activeFullProj.manufacturer : "",
        isDemo,
        isFictional: Boolean(activeFullProj && activeFullProj.isFictional),
      };

      const { kevHits, sevCounts, score, scoreAvailable } = computeScoreAndCounts(findings, evaluation);
      const osvSt = evaluation.sources.osv.status;
      const kevSt = evaluation.sources.kev.status;
      const scannedAt = new Date().toISOString();
      const prevScan = isDemo ? null : saveHistoryEntry({
        projectId: pinnedProject ? pinnedProject.id : null,
        projectVersion: pinnedProject ? pinnedProject.version : null,
        filename: label,
        ts: scannedAt,
        deps: deps.length,
        evaluatedDeps: evaluation.sources.osv.evaluatedDeps,
        vulns: osvSt === "complete" || osvSt === "partial" ? findings.length : null,
        kev: kevSt === "complete" && (osvSt === "complete" || osvSt === "partial") ? kevHits.length : null,
        score,
        evalStatus: evaluation.overallStatus,
        sources: { osv: osvSt, kev: kevSt },
        triageUpdated: false,
      });

      lastScanContext = {
        filename: label,
        productName,
        digest,
        fileDigests,
        isDemo,
        vexMeta,
        deps,
        nonEvaluableDeps,
        unpinned: allUnpinned,
        warnings: allWarnings,
        findings,
        kevHits,
        sevCounts,
        score,
        scoreAvailable,
        evaluation,
        sbom,
        bsi,
        vex: evaluation.overallStatus === "complete" ? buildOpenVex(productName, findings, vexMeta) : null,
        prevScan,
        projectId: isDemo ? null : (pinnedProject ? pinnedProject.id : null),
        projectVersion: isDemo ? null : (pinnedProject ? pinnedProject.version : null),
        scannedAt,
        triageUpdated: false,
      };
      renderScanMetricsAndTable();
      renderContextualProRecommendation();
      results.classList.remove("hidden");
      if (!isDemo) {
        window.dispatchEvent(new CustomEvent("cracomply:scan-updated", { detail: lastScanContext }));
      }
    } catch (err) {
      if (!isInvalidated()) {
        status.textContent = `Error parsing manifest: ${err.message}`;
      }
    } finally {
      if (activeScanMeta === runMeta) {
        activeScanMeta = null;
        activeScanAbort = null;
        scanInFlight = false;
        setCancelBtnVisible(false);
      }
    }
  }

  function scanDependencies(filename, text, pinnedOpts = null) {
    return scanEntries([{ name: filename, text }], pinnedOpts);
  }

  function downloadFile(name, content, mime = "application/json") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportCsvText(c) {
    if (!c) return "";
    const esc = (s) => {
      let str = String(s === null || s === undefined ? "" : s);
      // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
      if (/^[=+\-@\t\r]/.test(str)) str = "'" + str;
      return `"${str.replace(/"/g, '""')}"`;
    };
    const rows = [["Package", "Version", "Ecosystem", "Advisory", "Severity", "Fixed_In", "KEV_Match", "VEX_Status", "Evaluation_Status"]];
    const evSt = c.evaluation ? c.evaluation.overallStatus : "complete";
    for (const f of (c.findings || [])) {
      const kevCell = f.isKev === true ? "YES_VERIFY_ART14" : (f.isKev === false ? "NO" : "UNKNOWN");
      rows.push([f.package, f.version, f.ecosystem, f.cve, f.severity, f.fixed, kevCell, f.vexStatus, evSt]);
    }
    return rows.map((r) => r.map(esc).join(",")).join("\n");
  }

  function exportCsv() {
    if (!lastScanContext) return;
    const ev = lastScanContext.evaluation;
    const osvSt = ev && ev.sources && ev.sources.osv ? ev.sources.osv.status : "complete";
    if (osvSt !== "complete" && osvSt !== "partial" && !lastScanContext.findings.length) return;
    const fname = lastScanContext.isDemo ? "cracomply-DEMO-vulnerabilities.csv" : "cracomply-vulnerabilities.csv";
    downloadFile(fname, exportCsvText(lastScanContext), "text/csv;charset=utf-8");
  }

  function buildExecutivePdfHtml(c, langCode) {
    const lc = langCode || currentLang || "en";
    const ev = c.evaluation || { overallStatus: "complete", scoreAvailable: true, sources: { osv: { status: "complete" }, kev: { status: "complete" } } };
    const osvSt = ev.sources && ev.sources.osv ? ev.sources.osv.status : ev.overallStatus;
    const kevSt = ev.sources && ev.sources.kev ? ev.sources.kev.status : ev.overallStatus;
    const TXT = {
      en: {
        title: "EU Cyber Resilience Act — Executive Audit Report",
        gen: "Generated by CRAComply Web UI v6 (Regulation (EU) 2024/2847 · BSI TR-03183-2 structural",
        manifest: "Manifest", digest: "SHA-256 Digest", score: "Internal CRA Indicator", comps: "Components", active: "Active Vulns", evalSt: "Evaluation Status",
        thComp: "Component", thAdv: "Advisory", thSev: "Severity", thFix: "Fixed Version", thKev: "Art. 14 KEV", thVex: "VEX Status",
        noVulns: "No known vulnerabilities detected in complete OSV.dev lookup.",
        noEvalOffline: "Vulnerability lookup was omitted (Strictly Local Mode). Inventory preserved; 0 rows does NOT mean vulnerability-free.",
        noEvalFailed: "OSV.dev lookup failed. Inventory preserved; vulnerabilities were NOT evaluated.",
        noEvalPartial: "Partial evaluation: some OSV/KEV queries failed. Coverage is incomplete.",
        notEval: "N/A (Not evaluated)", partial: "N/A (Partial coverage)",
        stLabels: { complete: "Complete", partial: "Partial", failed: "Failed", omitted_offline: "Omitted (Offline)" },
      },
      es: {
        title: "Reglamento de Ciberresiliencia (CRA) — Informe Ejecutivo de Auditoría",
        gen: "Generado por CRAComply Web UI v6 (Reglamento (UE) 2024/2847 · BSI TR-03183-2 estructural",
        manifest: "Manifiesto", digest: "Huella SHA-256", score: "Indicador interno CRA", comps: "Componentes", active: "Vulns activas", evalSt: "Estado de evaluación",
        thComp: "Componente", thAdv: "Aviso", thSev: "Severidad", thFix: "Versión corregida", thKev: "KEV Art. 14", thVex: "Estado VEX",
        noVulns: "No se detectaron vulnerabilidades conocidas en la consulta completa a OSV.dev.",
        noEvalOffline: "Consulta de vulnerabilidades omitida (Modo solo local). Inventario conservado; 0 filas NO significa ausencia de vulnerabilidades.",
        noEvalFailed: "La consulta a OSV.dev falló. Inventario conservado; NO se evaluaron vulnerabilidades.",
        noEvalPartial: "Evaluación parcial: fallaron algunas consultas OSV/KEV. Cobertura incompleta.",
        notEval: "N/A (No evaluado)", partial: "N/A (Cobertura parcial)",
        stLabels: { complete: "Completa", partial: "Parcial", failed: "Fallida", omitted_offline: "Omitida (Offline)" },
      },
      de: {
        title: "EU Cyber Resilience Act — Executive-Auditbericht",
        gen: "Erstellt mit CRAComply Web UI v6 (Verordnung (EU) 2024/2847 · BSI TR-03183-2 strukturell",
        manifest: "Manifest", digest: "SHA-256-Prüfsumme", score: "Interner CRA-Indikator", comps: "Komponenten", active: "Aktive Schwachstellen", evalSt: "Prüfstatus",
        thComp: "Komponente", thAdv: "Meldung", thSev: "Schweregrad", thFix: "Behobene Version", thKev: "Art.-14-KEV", thVex: "VEX-Status",
        noVulns: "Keine bekannten Schwachstellen bei vollständiger OSV.dev-Abfrage gefunden.",
        noEvalOffline: "Schwachstellenabfrage ausgelassen (Nur-Lokal-Modus). Inventar erhalten; 0 Einträge bedeuten NICHT schwachstellenfrei.",
        noEvalFailed: "OSV.dev-Abfrage fehlgeschlagen. Inventar erhalten; Schwachstellen wurden NICHT geprüft.",
        noEvalPartial: "Teilweise Prüfung: einige OSV/KEV-Abfragen schlugen fehl. Abdeckung unvollständig.",
        notEval: "N/A (Nicht geprüft)", partial: "N/A (Teilweise Abdeckung)",
        stLabels: { complete: "Vollständig", partial: "Teilweise", failed: "Fehlgeschlagen", omitted_offline: "Ausgelassen (Offline)" },
      },
      fr: {
        title: "Cyber Resilience Act (UE) — Rapport d'audit exécutif",
        gen: "Généré par CRAComply Web UI v6 (Règlement (UE) 2024/2847 · BSI TR-03183-2 structurel",
        manifest: "Manifeste", digest: "Empreinte SHA-256", score: "Indicateur interne CRA", comps: "Composants", active: "Vulns actives", evalSt: "État d'évaluation",
        thComp: "Composant", thAdv: "Avis", thSev: "Gravité", thFix: "Version corrigée", thKev: "KEV Art. 14", thVex: "Statut VEX",
        noVulns: "Aucune vulnérabilité connue détectée lors de l'interrogation complète d'OSV.dev.",
        noEvalOffline: "Requête de vulnérabilités omise (Mode strictement local). Inventaire conservé ; 0 ligne ne signifie PAS absence de vulnérabilités.",
        noEvalFailed: "Échec de la requête OSV.dev. Inventaire conservé ; les vulnérabilités n'ont PAS été évaluées.",
        noEvalPartial: "Évaluation partielle : certaines requêtes OSV/KEV ont échoué. Couverture incomplète.",
        notEval: "N/A (Non évalué)", partial: "N/A (Couverture partielle)",
        stLabels: { complete: "Complète", partial: "Partielle", failed: "Échouée", omitted_offline: "Omise (Hors ligne)" },
      },
      it: {
        title: "EU Cyber Resilience Act — Report Esecutivo di Audit",
        gen: "Generato da CRAComply Web UI v6 (Regolamento (UE) 2024/2847 · BSI TR-03183-2 strutturale",
        manifest: "Manifest", digest: "Digest SHA-256", score: "Indicatore interno CRA", comps: "Componenti", active: "Vuln attive", evalSt: "Stato valutazione",
        thComp: "Componente", thAdv: "Avviso", thSev: "Severità", thFix: "Versione corretta", thKev: "KEV Art. 14", thVex: "Stato VEX",
        noVulns: "Nessuna vulnerabilità nota rilevata nella verifica completa su OSV.dev.",
        noEvalOffline: "Ricerca vulnerabilità omessa (Modalità solo locale). Inventario conservato; 0 righe NON indica assenza di vulnerabilità.",
        noEvalFailed: "Ricerca OSV.dev fallita. Inventario conservato; le vulnerabilità NON sono state valutate.",
        noEvalPartial: "Valutazione parziale: alcune query OSV/KEV sono fallite. Copertura incompleta.",
        notEval: "N/A (Non valutato)", partial: "N/A (Copertura parziale)",
        stLabels: { complete: "Completa", partial: "Parziale", failed: "Fallita", omitted_offline: "Omessa (Offline)" },
      },
      nl: {
        title: "EU Cyber Resilience Act — Bestuurlijk Auditrapport",
        gen: "Gegenereerd door CRAComply Web UI v6 (Verordening (EU) 2024/2847 · BSI TR-03183-2 structureel",
        manifest: "Manifest", digest: "SHA-256-digest", score: "Interne CRA-indicator", comps: "Componenten", active: "Actieve kwetsbaarheden", evalSt: "Evaluatiestatus",
        thComp: "Component", thAdv: "Melding", thSev: "Ernst", thFix: "Opgeloste versie", thKev: "Art. 14 KEV", thVex: "VEX-status",
        noVulns: "Geen bekende kwetsbaarheden gevonden bij volledige OSV.dev-controle.",
        noEvalOffline: "Kwetsbaarheidscontrole overgeslagen (Alleen-lokaalmodus). Inventaris behouden; 0 rijen betekent NIET kwetsbaarheidsvrij.",
        noEvalFailed: "OSV.dev-opzoeking mislukt. Inventaris behouden; kwetsbaarheden zijn NIET geëvalueerd.",
        noEvalPartial: "Gedeeltelijke evaluatie: enkele OSV/KEV-aanvragen mislukten. Dekking onvolledig.",
        notEval: "N/A (Niet geëvalueerd)", partial: "N/A (Gedeeltelijke dekking)",
        stLabels: { complete: "Volledig", partial: "Gedeeltelijk", failed: "Mislukt", omitted_offline: "Overgeslagen (Offline)" },
      },
    };
    const L = TXT[lc] || TXT.en;
    const osvSrc = ev.sources && ev.sources.osv ? ev.sources.osv : null;
    const osvCov = osvSrc && typeof osvSrc.evaluatedDeps === "number" && typeof osvSrc.totalDeps === "number" && osvSrc.totalDeps > 0 && osvSt === "partial"
      ? ` (${osvSrc.evaluatedDeps}/${osvSrc.totalDeps})`
      : "";
    const scoreTxt = ev.overallStatus === "complete" && typeof c.score === "number"
      ? `${c.score}/100`
      : (ev.overallStatus === "partial" ? `${L.partial}${osvCov}` : L.notEval);
    const activeCount = c.findings.filter((f) => f.vexStatus !== "not_affected" && f.vexStatus !== "fixed").length;
    const vulnsTxt = osvSt === "complete" || osvSt === "partial" ? String(activeCount) : "—";
    const kevTxt = kevSt === "complete" && (osvSt === "complete" || osvSt === "partial") ? String(c.kevHits.length) : "—";
    const emptyRow = ev.overallStatus === "omitted_offline"
      ? L.noEvalOffline
      : (ev.overallStatus === "failed" ? L.noEvalFailed : (ev.overallStatus === "partial" ? L.noEvalPartial : L.noVulns));
    const rows = c.findings.slice(0, 120).map((f) =>
      `<tr><td>${escapeHtml(f.package)}@${escapeHtml(f.version)}</td><td>${escapeHtml(f.cve)}</td><td>${escapeHtml(f.severity)}</td><td>${escapeHtml(f.fixed)}</td><td>${f.isKev ? "YES (24h Art.14)" : "No"}</td><td>${escapeHtml(f.vexStatus)}</td></tr>`
    ).join("");
    return `<!DOCTYPE html><html lang="${escapeHtml(lc)}"><head><meta charset="utf-8"><title>${escapeHtml(L.title)} — ${escapeHtml(c.productName)}</title>
      <style>body{font-family:system-ui,sans-serif;color:#111;padding:2rem;max-width:920px;margin:0 auto}h1{margin:0 0 .3rem}table{width:100%;border-collapse:collapse;margin-top:1rem;font-size:.86rem}th,td{border:1px solid #cbd5e1;padding:.45rem .6rem;text-align:left}th{background:#f1f5f9}.meta{background:#f8fafc;border:1px solid #cbd5e1;padding:.9rem;border-radius:8px;margin:1rem 0;font-size:.88rem;line-height:1.6}</style>
      </head><body>
      <h1>${escapeHtml(L.title)}</h1>
      <p>${escapeHtml(L.gen)} ${c.bsi.pct}%) · ${new Date().toISOString()}</p>
      <div class="meta">
        <strong>${escapeHtml(L.manifest)}:</strong> ${escapeHtml(c.filename)}<br>
        <strong>${escapeHtml(L.digest)}:</strong> <code>${escapeHtml(c.digest)}</code><br>
        <strong>${escapeHtml(L.evalSt)}:</strong> OSV=${escapeHtml(L.stLabels[osvSt] || osvSt)}${escapeHtml(osvCov)} · KEV=${escapeHtml(L.stLabels[kevSt] || kevSt)}<br>
        <strong>${escapeHtml(L.score)}:</strong> ${escapeHtml(scoreTxt)} | <strong>${escapeHtml(L.comps)}:</strong> ${c.deps.length} | <strong>${escapeHtml(L.active)}:</strong> ${escapeHtml(vulnsTxt)} (KEV Art.14: ${escapeHtml(kevTxt)})
      </div>
      <table><thead><tr><th>${escapeHtml(L.thComp)}</th><th>${escapeHtml(L.thAdv)}</th><th>${escapeHtml(L.thSev)}</th><th>${escapeHtml(L.thFix)}</th><th>${escapeHtml(L.thKev)}</th><th>${escapeHtml(L.thVex)}</th></tr></thead><tbody>${rows || `<tr><td colspan="6">${escapeHtml(emptyRow)}</td></tr>`}</tbody></table>
      <script>window.onload=()=>window.print();<\/script></body></html>`;
  }

  function exportExecutivePdf() {
    if (!lastScanContext) return;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(buildExecutivePdfHtml(lastScanContext, currentLang));
    win.document.close();
  }

  function updateClassifier() {
    const type = document.getElementById("prodType").value;
    const inEu = document.getElementById("soldInEu").checked;
    const box = document.getElementById("classifierResult");
    if (!box) return;
    if (!inEu) { box.innerHTML = t("cls_out"); return; }
    const keyMap = { default: "cls_default", class1: "cls_c1", class2: "cls_c2", critical: "cls_crit" };
    box.innerHTML = t(keyMap[type] || "cls_default");
  }

  const ANNEX_V_I18N = {
    en: {
      draft: "[DRAFT PREVIEW — NOT SIGNED · NOT A VALID EU DECLARATION OF CONFORMITY]",
      title: "EU DECLARATION OF CONFORMITY (Annex V — Regulation (EU) 2024/2847)",
      l1: "1. Product with Digital Elements", l2: "2. Manufacturer",
      l3: "3. This declaration of conformity is issued under the sole responsibility of the manufacturer.",
      l4: "4. Object & Conformity: [Complete conformity assessment before signature] — Regulation (EU) 2024/2847.",
      l5: "5. Security Support Period End Date (Art. 13(8))",
      l6: "6. Harmonised standards / common specifications: [PENDING — specify if applied]",
      l7: "7. Notified Body & certificate (if applicable): [PENDING / N/A]",
      l8: "8. Signed for and on behalf of: [PENDING SIGNATURE — Place & Date]",
      foot: "[Full editable 6-language Annex V, Annex VII, Art. 14 Playbook, SECURITY.md & OpenVEX Offline Generator included in CRAComply Pro Kit v5.24 — €39]",
      phComp: "[MANUFACTURER PENDING]", phProd: "[PRODUCT & VERSION PENDING]", phSup: "[SUPPORT END DATE PENDING]",
    },
    es: {
      draft: "[BORRADOR DE VISTA PREVIA — SIN FIRMAR · NO CONSTITUYE DECLARACIÓN UE VÁLIDA]",
      title: "DECLARACIÓN UE DE CONFORMIDAD (Anexo V — Reglamento (UE) 2024/2847)",
      l1: "1. Producto con elementos digitales", l2: "2. Fabricante",
      l3: "3. La presente declaración de conformidad se expide bajo la exclusiva responsabilidad del fabricante.",
      l4: "4. Objeto y conformidad: [Completar evaluación de conformidad antes de firmar] — Reglamento (UE) 2024/2847.",
      l5: "5. Fin del periodo de soporte de seguridad (Art. 13.8)",
      l6: "6. Normas armonizadas / especificaciones comunes: [PENDIENTE — indicar si se aplican]",
      l7: "7. Organismo Notificado y certificado (si procede): [PENDIENTE / N/A]",
      l8: "8. Firmado por y en nombre de: [PENDIENTE DE FIRMA — Lugar y fecha]",
      foot: "[Anexo V editable en 6 idiomas, Anexo VII, Playbook Art. 14, SECURITY.md y Generador Offline OpenVEX incluidos en CRAComply Pro Kit v5.24 — 39 €]",
      phComp: "[FABRICANTE PENDIENTE]", phProd: "[PRODUCTO Y VERSIÓN PENDIENTES]", phSup: "[FECHA FIN SOPORTE PENDIENTE]",
    },
    de: {
      draft: "[ENTWURFSVORSCHAU — NICHT UNTERZEICHNET · KEINE GÜLTIGE EU-KONFORMITÄTSERKLÄRUNG]",
      title: "EU-KONFORMITÄTSERKLÄRUNG (Anhang V — Verordnung (EU) 2024/2847)",
      l1: "1. Produkt mit digitalen Elementen", l2: "2. Hersteller",
      l3: "3. Die alleinige Verantwortung für die Ausstellung dieser Konformitätserklärung trägt der Hersteller.",
      l4: "4. Gegenstand & Konformität: [Konformitätsbewertung vor Unterzeichnung abschließen] — Verordnung (EU) 2024/2847.",
      l5: "5. Ende des Sicherheits-Supportzeitraums (Art. 13 Abs. 8)",
      l6: "6. Harmonisierte Normen / gemeinsame Spezifikationen: [OFFEN — falls angewendet angeben]",
      l7: "7. Notifizierte Stelle & Bescheinigung (falls zutreffend): [OFFEN / N/A]",
      l8: "8. Unterzeichnet für und im Namen von: [UNTERSCHRIFT AUSSTEHEND — Ort & Datum]",
      foot: "[Vollständiger bearbeitbarer 6-Sprachen-Offline-Generator im CRAComply Pro Kit v5.24 — 39 €]",
      phComp: "[HERSTELLER OFFEN]", phProd: "[PRODUKT & VERSION OFFEN]", phSup: "[SUPPORT-ENDDATUM OFFEN]",
    },
    fr: {
      draft: "[APERÇU BROUILLON — NON SIGNÉ · NE CONSTITUE PAS UNE DÉCLARATION UE VALIDE]",
      title: "DÉCLARATION UE DE CONFORMITÉ (Annexe V — Règlement (UE) 2024/2847)",
      l1: "1. Produit comportant des éléments numériques", l2: "2. Fabricant",
      l3: "3. La présente déclaration de conformité est établie sous la seule responsabilité du fabricant.",
      l4: "4. Objet et conformité : [Compléter l'évaluation de conformité avant signature] — Règlement (UE) 2024/2847.",
      l5: "5. Date de fin de la période de support (Art. 13(8))",
      l6: "6. Normes harmonisées / spécifications communes : [EN ATTENTE — préciser si appliquées]",
      l7: "7. Organisme notifié et certificat (le cas échéant) : [EN ATTENTE / N/A]",
      l8: "8. Signé par et au nom de : [SIGNATURE EN ATTENTE — Lieu et date]",
      foot: "[Modèles éditables en 6 langues et générateur hors ligne inclus dans CRAComply Pro Kit v5.24 — 39 €]",
      phComp: "[FABRICANT EN ATTENTE]", phProd: "[PRODUIT ET VERSION EN ATTENTE]", phSup: "[DATE DE FIN DE SUPPORT EN ATTENTE]",
    },
    it: {
      draft: "[ANTEPRIMA BOZZA — NON FIRMATA · NON COSTITUISCE DICHIARAZIONE UE VALIDA]",
      title: "DICHIARAZIONE UE DI CONFORMITÀ (Allegato V — Regolamento (UE) 2024/2847)",
      l1: "1. Prodotto con elementi digitali", l2: "2. Produttore",
      l3: "3. La presente dichiarazione di conformità è rilasciata sotto la responsabilità esclusiva del produttore.",
      l4: "4. Oggetto e conformità: [Completare la valutazione di conformità prima della firma] — Regolamento (UE) 2024/2847.",
      l5: "5. Data di fine del periodo di supporto (Art. 13(8))",
      l6: "6. Norme armonizzate / specifiche comuni: [IN SOSPESO — indicare se applicate]",
      l7: "7. Organismo notificato e certificato (se applicabile): [IN SOSPESO / N/A]",
      l8: "8. Firmato a nome e per conto di: [FIRMA IN SOSPESO — Luogo e data]",
      foot: "[Modelli modificabili in 6 lingue e generatore offline inclusi in CRAComply Pro Kit v5.24 — 39 €]",
      phComp: "[PRODUTTORE IN SOSPESO]", phProd: "[PRODOTTO E VERSIONE IN SOSPESO]", phSup: "[DATA FINE SUPPORTO IN SOSPESO]",
    },
    nl: {
      draft: "[CONCEPTVOORBEELD — NIET ONDERTEKEND · GEEN GELDIGE EU-CONFORMITEITSVERKLARING]",
      title: "EU-CONFORMITEITSVERKLARING (Bijlage V — Verordening (EU) 2024/2847)",
      l1: "1. Product met digitale elementen", l2: "2. Fabrikant",
      l3: "3. Deze conformiteitsverklaring wordt verstrekt onder volledige verantwoordelijkheid van de fabrikant.",
      l4: "4. Voorwerp & conformiteit: [Voltooi conformiteitsbeoordeling vóór ondertekening] — Verordening (EU) 2024/2847.",
      l5: "5. Einddatum ondersteuningsperiode (Art. 13(8))",
      l6: "6. Geharmoniseerde normen / gemeenschappelijke specificaties: [OPEN — vermeld indien toegepast]",
      l7: "7. Aangemelde instantie & certificaat (indien van toepassing): [OPEN / N/A]",
      l8: "8. Ondertekend voor en namens: [ONDERTEKENING OPEN — Plaats en datum]",
      foot: "[Volledige bewerkbare 6-talige offline generator inbegrepen in CRAComply Pro Kit v5.24 — €39]",
      phComp: "[FABRIKANT OPEN]", phProd: "[PRODUCT & VERSIE OPEN]", phSup: "[EINDDATUM ONDERSTEUNING OPEN]",
    },
  };

  function syncAnnexVPreviewInputsForProject() {
    const compEl = document.getElementById("pvCompany");
    const prodEl = document.getElementById("pvProduct");
    const supEl = document.getElementById("pvSupport");
    if (!compEl || !prodEl || !supEl) return;
    const ws = window.CRACOMPLY_WORKSPACE_API;
    const proj = ws && ws.getActiveProject ? ws.getActiveProject(ws.loadProjects()) : null;
    if (proj) {
      const pv = proj.annexVPreview || {};
      compEl.value = pv.comp !== undefined ? pv.comp : (proj.manufacturer || "");
      prodEl.value = pv.prod !== undefined ? pv.prod : (proj.name ? `${proj.name}${proj.version ? " v" + proj.version : ""}` : "");
      supEl.value = pv.sup !== undefined ? pv.sup : "";
    }
    updateAnnexVPreview(false);
  }

  function updateAnnexVPreview(persist = true) {
    const compEl = document.getElementById("pvCompany");
    const prodEl = document.getElementById("pvProduct");
    const supEl = document.getElementById("pvSupport");
    const outEl = document.getElementById("annexVPreview");
    if (!compEl || !prodEl || !supEl || !outEl) return;
    const L = ANNEX_V_I18N[currentLang] || ANNEX_V_I18N.en;
    const rawComp = compEl.value.trim();
    const rawProd = prodEl.value.trim();
    const rawSup = supEl.value.trim();
    if (persist) {
      const ws = window.CRACOMPLY_WORKSPACE_API;
      if (ws && ws.setProjectAnnexVPreview) {
        ws.setProjectAnnexVPreview({ comp: rawComp, prod: rawProd, sup: rawSup });
      }
    }
    outEl.textContent = `${L.draft}\n\n${L.title}\n\n${L.l1}: ${rawProd || L.phProd}\n${L.l2}: ${rawComp || L.phComp}\n${L.l3}\n${L.l4}\n${L.l5}: ${rawSup || L.phSup}\n${L.l6}\n${L.l7}\n${L.l8}\n\n${L.foot}`;
  }

  function answerAssistantQuestion(rawText) {
    const q = String(rawText || "").toLowerCase().trim();
    if (!q) return t("ast_welcome");
    if (/^(hi|hello|hey|hola|buenas|hallo|bonjour|salut|ciao|hoi)\b/.test(q) && q.length < 22) return t("ast_welcome");
    const kb = window.CRACOMPLY_ASSISTANT_KB || [];
    let best = null;
    let bestScore = 0;
    for (const entry of kb) {
      let score = 0;
      for (const kw of entry.keywords) {
        if (q.includes(kw)) score += kw.length > 4 ? 2 : 1;
      }
      if (score > bestScore) { bestScore = score; best = entry; }
    }
    if (best && bestScore > 0) return best.answer(currentLang, lastScanContext) || best.answer("en", lastScanContext);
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
      setTimeout(() => appendMsg(answerAssistantQuestion(clean), "bot"), 110);
    };
    fab.addEventListener("click", () => {
      panel.classList.toggle("hidden");
      if (!panel.classList.contains("hidden")) input.focus();
    });
    if (closeBtn) closeBtn.addEventListener("click", () => panel.classList.add("hidden"));
    form.addEventListener("submit", (e) => { e.preventDefault(); handleAsk(input.value); input.value = ""; });
    document.querySelectorAll("#assistantQuick .quick-chip").forEach((chip) => {
      chip.addEventListener("click", () => handleAsk(chip.textContent));
    });
  }

  function buildFreeDiagnosticHandoff() {
    const ws = window.CRACOMPLY_WORKSPACE_API;
    const proj = ws && ws.getActiveProject ? ws.getActiveProject(ws.loadProjects()) : null;
    const c = lastScanContext;
    const rawFindings = c && Array.isArray(c.findings) ? c.findings : [];
    const ev = c && c.evaluation ? c.evaluation : null;
    const osvSt = ev && ev.sources && ev.sources.osv ? ev.sources.osv.status : (ev ? ev.overallStatus : "unknown");
    const kevSt = ev && ev.sources && ev.sources.kev ? ev.sources.kev.status : "unknown";
    const osvHasCounts = osvSt === "complete" || osvSt === "partial";
    const kevHasCounts = kevSt === "complete";
    const classifyFixed = (val, opts) => {
      const sourceBacked = Boolean(opts && opts.sourceBacked);
      if (val === null || val === undefined) return { fixed: null, fixedStatus: "unknown", syntaxValid: false, applicabilityVerified: false, fixedInfo: "" };
      const s = String(val).trim();
      if (!s || s === "-" || s === "—" || /^unknown$/i.test(s) || /^n\/a$/i.test(s)) {
        return { fixed: null, fixedStatus: "unknown", syntaxValid: false, applicabilityVerified: false, fixedInfo: s };
      }
      if (/^(check|review)\s+advisory$/i.test(s) || /^no\s+fix/i.test(s)) {
        return { fixed: null, fixedStatus: "advisory_note", syntaxValid: false, applicabilityVerified: false, fixedInfo: s };
      }
      if (/^(CVE-\d{4}-\d+|GHSA-[A-Za-z0-9\-]+|OSV-\d{4}-\d+|PYSEC-\d{4}-\d+|GO-\d{4}-\d+|RUSTSEC-\d{4}-\d+)$/i.test(s)) {
        return { fixed: null, fixedStatus: "identifier_not_version", syntaxValid: false, applicabilityVerified: false, fixedInfo: s };
      }
      if (/^(>=|<=|>|<|\^|~|!=|==|\*)/.test(s) || /[,|*]|\.[xX]\b|\s/.test(s)) {
        return { fixed: null, fixedStatus: "range_constraint", syntaxValid: false, applicabilityVerified: false, fixedInfo: s };
      }
      if (/\.\.|--|__|\+\+|~~|^[.\-+~:]|[.\-+~:]$/.test(s) || (s.match(/:/g) || []).length > 1) {
        return { fixed: null, fixedStatus: "malformed_version", syntaxValid: false, applicabilityVerified: false, fixedInfo: s };
      }
      if (/^(?:\d+:)?v?\d+(?:\.\d+)*(?:(?:[.\-+~_]|(?<=\d)(?=[A-Za-z]))[0-9A-Za-z]+(?:[.\-+~_][0-9A-Za-z]+)*)?$/.test(s)) {
        return { fixed: s, fixedStatus: sourceBacked ? "source_listed_exact" : "syntax_only_unverified", syntaxValid: true, applicabilityVerified: false, fixedInfo: s };
      }
      return { fixed: null, fixedStatus: "malformed_version", syntaxValid: false, applicabilityVerified: false, fixedInfo: s };
    };
    const isDemo = Boolean(c && c.isDemo);
    const isFictional = Boolean(isDemo || (proj && proj.isFictional));
    // Strictly isolate demo handoffs from real active project name, manufacturer, category & checklist!
    const useRealProj = Boolean(!isDemo && proj && !proj.isFictional);
    const checklistMap = useRealProj && proj.checklist && typeof proj.checklist === "object" ? { ...proj.checklist } : {};
    const checklistItems = useRealProj
      ? ANNEX_I_CHECKLIST_ITEMS.map((label, idx) => ({
        index: idx,
        item: label,
        checked: Boolean(checklistMap[idx]),
        status: checklistMap[idx] ? "requires_review" : "pending",
      }))
      : [];
    return {
      schema: "cracomply-free-handoff-v1",
      exportedAt: new Date().toISOString(),
      isDemo,
      isFictional,
      product: {
        name: useRealProj ? String(proj.name || "") : (c ? String(c.productName || "Demo Sample") : ""),
        version: useRealProj ? String(proj.version || "") : "",
        manufacturer: useRealProj ? String(proj.manufacturer || "") : "",
        category: useRealProj && typeof proj.category === "string" && ["default", "class1", "class2", "critical"].includes(proj.category) ? proj.category : "",
        isFictional,
      },
      scan: c ? {
        filename: String(c.filename || ""),
        isDemo,
        depsCount: Array.isArray(c.deps) ? c.deps.length : 0,
        nonEvaluableCount: Array.isArray(c.nonEvaluableDeps) ? c.nonEvaluableDeps.length : 0,
        unpinnedCount: Array.isArray(c.unpinned) ? c.unpinned.length : 0,
        vulnsCount: osvHasCounts ? rawFindings.length : null,
        kevCount: kevHasCounts ? (Array.isArray(c.kevHits) ? c.kevHits.length : rawFindings.filter((f) => f.isKev === true).length) : null,
        overallStatus: ev ? ev.overallStatus : "unknown",
        scoreAvailable: Boolean(c.scoreAvailable),
        score: c.scoreAvailable && typeof c.score === "number" ? c.score : null,
        sources: ev && ev.sources ? JSON.parse(JSON.stringify(ev.sources)) : null,
        digest: String(c.digest || ""),
        fileDigests: Array.isArray(c.fileDigests) ? c.fileDigests.map((fd) => ({ file: fd.file, sha256: fd.sha256, bytes: fd.bytes })) : [],
        scannedAt: c.scannedAt || new Date().toISOString(),
        findingsTotal: rawFindings.length,
        findingsExported: rawFindings.length,
      } : null,
      findings: rawFindings.map((f) => {
        const pkgName = String(f.package || f.pkg || "").trim();
        const ver = String(f.version || "").trim();
        const fx = classifyFixed(f.fixed !== undefined ? f.fixed : f.fixedVersion, { sourceBacked: true });
        const kevVal = f.isKev === true ? true : (f.isKev === false ? false : null);
        return {
          id: String(f.id || f.cve || ""),
          cve: String(f.cve || f.id || ""),
          aliases: Array.isArray(f.aliases) ? f.aliases.map(String) : [],
          package: pkgName,
          pkg: pkgName,
          version: ver,
          ecosystem: String(f.ecosystem || ""),
          purl: String(f.purl || ""),
          severity: String(f.severity || "UNKNOWN"),
          cvss: typeof f.cvss === "number" ? f.cvss : null,
          fixed: fx.fixed,
          fixedVersion: fx.fixed,
          fixedStatus: fx.fixedStatus,
          fixedInfo: fx.fixedInfo,
          isKev: kevVal,
          vexStatus: String(f.vexStatus || "under_investigation"),
          vexJustification: String(f.vexJustification || ""),
          vexEvidence: String(f.vexEvidence || ""),
        };
      }),
      checklistDiagnostic: checklistMap,
      checklistItems,
    };
  }

  function showFreeProPreviewBox(title, bodyText) {
    const box = document.getElementById("freeProPreviewBox");
    if (!box) return;
    const ctaLbl = {
      en: "Included in Pro Kit v5.24 (€39 one-time, offline) →",
      es: "Incluido en el Kit Pro v5.24 (39 € pago único, offline) →",
      de: "Im Pro Kit v5.24 enthalten (39 € einmalig, offline) →",
      fr: "Inclus dans le Kit Pro v5.24 (39 € paiement unique, hors ligne) →",
      it: "Incluso nel Pro Kit v5.24 (39 € una tantum, offline) →",
      nl: "Inbegrepen in Pro Kit v5.24 (€39 eenmalig, offline) →",
    }[currentLang] || "Included in Pro Kit v5.24 (€39 one-time) →";
    box.classList.remove("hidden");
    box.innerHTML = `<div class="table-head-bar" style="padding:0 0 0.5rem;margin-bottom:0.5rem"><strong>${escapeHtml(title)}</strong><a class="btn btn-sm btn-white" href="#pro-kit" data-goto-view="view-pricing">${escapeHtml(ctaLbl)}</a></div><pre class="code-preview mono" style="max-height:220px">${escapeHtml(bodyText)}</pre>`;
    box.querySelector("[data-goto-view]")?.addEventListener("click", (e) => {
      e.preventDefault();
      document.querySelector('.sb-item[data-view="view-pricing"]')?.click();
    });
  }

  function renderContextualProRecommendation() {
    const host = document.getElementById("proContextRec");
    if (!host || !lastScanContext) return;
    const c = lastScanContext;
    const findingsCount = Array.isArray(c.findings) ? c.findings.length : 0;
    const kevCount = Array.isArray(c.kevHits) ? c.kevHits.length : 0;
    const isLocal = isStrictLocalNow();
    const reasons = [];
    const R = {
      en: {
        head: "Recommended next step (calculated locally from your diagnostic)",
        rVuln: `${findingsCount} vulnerability advisory(ies) detected${kevCount ? ` (${kevCount} KEV)` : ""}: Pro Kit adds full OpenVEX v0.2 export, detailed remediation tasks, and the Art. 14 Playbook.`,
        rDocs: "Need formal EU CRA documentation? Pro Kit generates editable Annex VII, 8-point Annex V, Word (.docx), and 4-sheet Excel (.xlsx) offline.",
        rLocal: "Using Strictly Local Mode? The Pro Workstation runs 100% offline from file:// with zero external network requests.",
        btnHandoff: "Export Diagnostic for Pro (.json)",
        btnPro: "Compare Free vs Pro (€39)",
      },
      es: {
        head: "Siguiente paso recomendado (calculado localmente según tu diagnóstico)",
        rVuln: `${findingsCount} aviso(s) de vulnerabilidad detectados${kevCount ? ` (${kevCount} KEV)` : ""}: el Kit Pro añade exportación OpenVEX v0.2, plan de corrección detallado y Playbook Art. 14.`,
        rDocs: "¿Necesitas expediente formal CRA? El Kit Pro genera Anexo VII, Anexo V (8 puntos), Word (.docx) y Excel (.xlsx de 4 hojas) sin conexión.",
        rLocal: "¿Trabajas en Modo Solo local? La estación Pro funciona 100 % offline desde file:// sin peticiones externas.",
        btnHandoff: "Traspasar diagnóstico a Pro (.json)",
        btnPro: "Ver comparativa Gratis vs Pro (39 €)",
      },
      de: {
        head: "Empfohlener nächster Schritt (lokal aus Ihrer Diagnose berechnet)",
        rVuln: `${findingsCount} Schwachstellenhinweis(e) erkannt${kevCount ? ` (${kevCount} KEV)` : ""}: Pro Kit bietet OpenVEX-v0.2-Export, detaillierten Maßnahmenplan und Art.-14-Playbook.`,
        rDocs: "Formale CRA-Dokumentation benötigt? Pro Kit erstellt Anhang VII, Anhang V (8 Punkte), Word (.docx) und Excel (.xlsx) offline.",
        rLocal: "Im streng lokalen Modus? Die Pro-Workstation läuft 100 % offline über file:// ohne Netzwerkanfragen.",
        btnHandoff: "Diagnose an Pro übergeben (.json)",
        btnPro: "Gratis vs. Pro vergleichen (39 €)",
      },
      fr: {
        head: "Prochaine étape recommandée (calculée localement selon votre diagnostic)",
        rVuln: `${findingsCount} avis de vulnérabilité détecté(s)${kevCount ? ` (${kevCount} KEV)` : ""} : le Kit Pro ajoute l'export OpenVEX v0.2, le plan détaillé et le Playbook Art. 14.`,
        rDocs: "Besoin d'un dossier CRA formel ? Le Kit Pro génère Annexe VII, Annexe V (8 points), Word (.docx) et Excel (.xlsx) hors ligne.",
        rLocal: "En mode Strictement local ? La station Pro fonctionne 100 % hors ligne depuis file://.",
        btnHandoff: "Transférer le diagnostic vers Pro (.json)",
        btnPro: "Comparer Gratuit vs Pro (39 €)",
      },
      it: {
        head: "Prossimo passo consigliato (calcolato localmente dalla tua diagnosi)",
        rVuln: `${findingsCount} avvisi di vulnerabilità rilevati${kevCount ? ` (${kevCount} KEV)` : ""}: il Pro Kit aggiunge export OpenVEX v0.2, piano dettagliato e Playbook Art. 14.`,
        rDocs: "Serve documentazione CRA formale? Il Pro Kit genera Allegato VII, Allegato V (8 punti), Word (.docx) ed Excel (.xlsx) offline.",
        rLocal: "In modalità Solo locale? La workstation Pro funziona 100 % offline da file://.",
        btnHandoff: "Trasferisci diagnosi a Pro (.json)",
        btnPro: "Confronta Gratis vs Pro (39 €)",
      },
      nl: {
        head: "Aanbevolen volgende stap (lokaal berekend uit uw diagnose)",
        rVuln: `${findingsCount} kwetsbaarheidsmelding(en) gevonden${kevCount ? ` (${kevCount} KEV)` : ""}: Pro Kit biedt OpenVEX v0.2-export, gedetailleerd herstelplan en Art. 14 Playbook.`,
        rDocs: "Formele CRA-documentatie nodig? Pro Kit genereert Bijlage VII, Bijlage V (8 punten), Word (.docx) en Excel (.xlsx) offline.",
        rLocal: "Gebruikt u Alleen-lokaalmodus? De Pro-workstation draait 100 % offline via file://.",
        btnHandoff: "Diagnose overdragen naar Pro (.json)",
        btnPro: "Gratis vs. Pro vergelijken (€39)",
      },
    }[currentLang] || {};
    if (findingsCount > 0) reasons.push(R.rVuln);
    reasons.push(R.rDocs);
    if (isLocal) reasons.push(R.rLocal);
    host.classList.remove("hidden");
    host.innerHTML = `<div class="pro-rec-inner"><strong>${escapeHtml(R.head)}</strong><ul class="small muted" style="margin:0.4rem 0 0.65rem 1.1rem;padding:0">${reasons.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul><div style="display:flex;gap:0.5rem;flex-wrap:wrap"><button type="button" class="btn btn-sm btn-secondary" id="recHandoffBtn">${escapeHtml(R.btnHandoff)}</button><a class="btn btn-sm btn-white" href="#pro-kit" id="recGoProBtn">${escapeHtml(R.btnPro)}</a></div></div>`;
    host.querySelector("#recHandoffBtn")?.addEventListener("click", () => {
      downloadFile("cracomply-free-handoff-v1.json", JSON.stringify(buildFreeDiagnosticHandoff(), null, 2));
    });
    host.querySelector("#recGoProBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      document.querySelector('.sb-item[data-view="view-pricing"]')?.click();
    });
  }

  function openFreeSamplePdfPreview() {
    const L = {
      en: { stamp: "FREE SAMPLE PREVIEW — PRO CUSTOMIZABLE PDF (FICTIONAL DATA)", title: "Sample Executive CRA Report (Pro Kit Preview)", body: "This sample shows the layout of the customizable Executive PDF with company logo included in the €39 Pro Compliance Kit (Offline Workstation). No real scan data is required to preview this format." },
      es: { stamp: "MUESTRA GRATUITA — INFORME PDF PROFESIONAL PRO (DATOS FICTICIOS)", title: "Muestra de Informe Ejecutivo CRA (Vista previa Kit Pro)", body: "Esta muestra ilustra el formato del informe PDF profesional personalizable con logotipo incluido en el Kit Pro de 39 € (Estación Offline)." },
      de: { stamp: "KOSTENLOSE VORSCHAU — PRO-PDF-BERICHT (FIKTIVE DATEN)", title: "Beispiel: Executive-CRA-Bericht (Pro Kit Vorschau)", body: "Dieses Beispiel zeigt das Layout des anpassbaren PDF-Berichts mit Firmenlogo aus dem 39-€-Pro-Kit (Offline-Workstation)." },
      fr: { stamp: "EXEMPLE GRATUIT — RAPPORT PDF PROFESSIONNEL PRO (DONNÉES FICTIVES)", title: "Exemple de Rapport Exécutif CRA (Aperçu Kit Pro)", body: "Cet exemple illustre le rapport PDF personnalisable avec logo d'entreprise inclus dans le Kit Pro à 39 € (Station hors ligne)." },
      it: { stamp: "ESEMPIO GRATUITO — REPORT PDF PROFESSIONALE PRO (DATI FITTIZI)", title: "Esempio di Report Esecutivo CRA (Anteprima Pro Kit)", body: "Questo esempio mostra il layout del report PDF personalizzabile con logo aziendale incluso nel Pro Kit da 39 €." },
      nl: { stamp: "GRATIS VOORBEELD — PRO PROFESSIONEEL PDF-RAPPORT (FICTIEVE GEGEVENS)", title: "Voorbeeld Executive CRA-rapport (Pro Kit-voorbeeld)", body: "Dit voorbeeld toont de opmaak van het aanpasbare PDF-rapport met bedrijfslogo uit de €39 Pro Kit (Offline Workstation)." },
    }[currentLang] || {};
    const html = `<!DOCTYPE html><html lang="${currentLang}"><head><meta charset="utf-8"><title>${escapeHtml(L.title)}</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:2rem auto;padding:1.5rem;color:#0f172a;line-height:1.55}.stamp{display:inline-block;padding:4px 10px;border:1.5px solid #b45309;background:#fef3c7;color:#78350f;font-weight:700;font-size:12px;border-radius:4px;margin-bottom:12px}table{width:100%;border-collapse:collapse;margin:1rem 0}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px}th{background:#f1f5f9}</style></head><body><div class="stamp">${escapeHtml(L.stamp)}</div><h1>${escapeHtml(L.title)}</h1><p>${escapeHtml(L.body)}</p><table><tr><th>Manufacturer (Fictional)</th><td>NordicTelemetry AB [SAMPLE]</td></tr><tr><th>Product &amp; Version</th><td>NordicEdge Collector v2.1.0 [SAMPLE]</td></tr><tr><th>Support Period (Art. 13.8)</th><td>2027-01-15 → 2032-01-15</td></tr><tr><th>Annex VII / Annex V / OpenVEX</th><td>Editable Word (.docx), 4-sheet Excel (.xlsx), Pro CSV &amp; custom logo PDF included in Pro Kit v5.24 (€39)</td></tr></table></body></html>`;
    const w = window.open("", "_blank");
    if (w) { w.document.open(); w.document.write(html); w.document.close(); }
    else showFreeProPreviewBox(L.stamp, `${L.title}\n\n${L.body}`);
  }


  function init() {
    try {
      const saved = JSON.parse(localStorage.getItem(PREVIEW_KEY) || "{}");
      if (saved.comp) document.getElementById("pvCompany").value = saved.comp;
      if (saved.prod) document.getElementById("pvProduct").value = saved.prod;
      if (saved.sup) document.getElementById("pvSupport").value = saved.sup;
    } catch (_) {}

    updateCountdown();
    try {
      const urlLang = typeof URLSearchParams === "function" && window.location && window.location.search
        ? new URLSearchParams(window.location.search).get("lang")
        : null;
      const savedLang = urlLang || localStorage.getItem(LANG_KEY);
      const I18N = window.CRACOMPLY_I18N || {};
      if (savedLang && I18N[savedLang]) {
        const ls = document.getElementById("langSelect");
        if (ls) ls.value = savedLang;
        applyLang(savedLang);
      }
    } catch (_) {}
    loadKevDataset();
    updateClassifier();
    updateAnnexVPreview();
    initAssistant();
    renderHistory();
    initSbomDiff();
    initAnnexIChecklist();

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
    const readFileList = async (files) => {
      // Pin project, version, and privacy mode BEFORE awaiting file reads
      const pinnedProject = getActiveProjectMeta();
      const startedStrictLocal = isStrictLocalNow();
      const readStartSeq = scanSeq;
      const allFiles = Array.from(files || []);
      const extraWarnings = [];
      const excludedFilesCount = Math.max(0, allFiles.length - 10);
      if (allFiles.length > 10) {
        extraWarnings.push(`Only the first 10 files were processed (${excludedFilesCount} file(s) excluded by the 10-file batch cap).`);
      }
      const entries = [];
      for (const f of allFiles.slice(0, 10)) {
        const text = await f.text();
        let bytes = null;
        try {
          if (typeof f.arrayBuffer === "function") bytes = new Uint8Array(await f.arrayBuffer());
        } catch (_) {}
        entries.push({ name: f.name, text, bytes });
      }
      if (readStartSeq !== scanSeq || !isSameProjectMeta(pinnedProject, getActiveProjectMeta())) {
        return;
      }
      if (entries.length) scanEntries(entries, { pinnedProject, startedStrictLocal, extraWarnings, excludedFilesCount });
    };
    fileInput.addEventListener("change", (e) => readFileList(e.target.files));
    dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      readFileList(e.dataTransfer.files);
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
      scanDependencies("package-lock.json", samplePkgLock, { isDemo: true });
    });

    const demoKevBtn = document.getElementById("demoKevBtn");
    if (demoKevBtn) {
      demoKevBtn.addEventListener("click", () => {
        const samplePom = `<project><dependencies><dependency><groupId>org.apache.logging.log4j</groupId><artifactId>log4j-core</artifactId><version>2.14.1</version></dependency><dependency><groupId>org.springframework</groupId><artifactId>spring-core</artifactId><version>5.3.17</version></dependency></dependencies></project>`;
        scanDependencies("pom.xml", samplePom, { isDemo: true });
      });
    }

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        const target = document.getElementById(btn.getAttribute("data-tab"));
        if (target) target.classList.add("active");
      });
    });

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

    window.CRACOMPLY_LAST_SCAN = () => lastScanContext;
    window.CRACOMPLY_SCAN_API = {
      computeScoreAndCounts,
      buildEvaluationStatus,
      buildExecutivePdfHtml,
      validateOsvBatchResponse,
      parseManifestDetailed,
      buildCycloneDx,
      buildOpenVex,
      validateOpenVexFindings,
      classifySeverity,
      extractFixedVersion,
      exportCsvText,
      computeMultiVersionDiff,
      scanEntries,
      scanDependencies,
      cancelActiveScan,
      loadKevDataset,
      isCopyleftReviewNeeded,
      updateClassifier,
      buildFreeDiagnosticHandoff,
      setKevLoadState: (st) => { kevLoadState = st; },
      setKevSet: (ids) => { kevSet = new Set((ids || []).map((x) => String(x || "").toUpperCase())); },
    };
    document.getElementById("cancelScanBtn")?.addEventListener("click", cancelActiveScan);
    window.addEventListener("cracomply:project-changed", (e) => {
      const nextProj = (e && e.detail) || getActiveProjectMeta();
      if (activeScanMeta && !isSameProjectMeta(activeScanMeta.project, nextProj)) {
        activeScanMeta.staleProject = true;
        scanSeq++;
        if (activeScanAbort) {
          try { activeScanAbort.abort(); } catch (_) {}
          activeScanAbort = null;
        }
        scanInFlight = false;
        activeScanMeta = null;
        setCancelBtnVisible(false);
      }
      if (lastScanContext && !lastScanContext.isDemo && !isSameProjectMeta({ id: lastScanContext.projectId, version: lastScanContext.projectVersion }, nextProj)) {
        lastScanContext = null;
        const resEl = document.getElementById("scanResults");
        if (resEl) resEl.classList.add("hidden");
      }
      renderHistory();
      syncAnnexVPreviewInputsForProject();
      renderAnnexIChecklistForProject();
      const diffOut = document.getElementById("diffOutput");
      if (diffOut) diffOut.textContent = "Select two manifests or CycloneDX SBOMs to compute Added, Removed, Upgraded, and Downgraded dependencies for your CRA Annex VII release changelog.";
    });
    window.addEventListener("cracomply:privacy-mode-changed", (e) => {
      const nowStrict = e && e.detail ? Boolean(e.detail.strictLocal) : isStrictLocalNow();
      if (nowStrict && activeScanMeta && !activeScanMeta.startedStrictLocal) {
        activeScanMeta.switchedToLocal = true;
        if (activeScanAbort) {
          try { activeScanAbort.abort(); } catch (_) {}
        }
      }
    });

    const openProDemo = document.getElementById("openProDemoBtn");
    const proDemoModal = document.getElementById("proDemoModal");
    const proDemoOut = document.getElementById("proDemoOut");
    const PRO_DEMO_SAMPLES_I18N = {
      en: {
        annex7: "[FICTIONAL PRO SAMPLE — NordicTelemetry AB]\n# Technical Documentation (Annex VII — Regulation (EU) 2024/2847)\n- Manufacturer: NordicTelemetry AB (Stockholm, Sweden)\n- Product: NordicEdge Collector v2.1.0\n- Support Period (Art. 13.8): 2027-01-15 to 2032-01-15 (5 years)\n- Exported offline as: 01-Annex-VII-Technical-File.md + CRAComply-Consolidated-Technical-File.docx",
        annex5: "[FICTIONAL PRO SAMPLE — NordicTelemetry AB]\n# EU DECLARATION OF CONFORMITY (Annex V — 8 Points)\n1. Product: NordicEdge Collector v2.1.0\n2. Manufacturer: NordicTelemetry AB\n3. Issued under the sole responsibility of the manufacturer.\n4. Object: Industrial telemetry collector agent\n5. Conformity: Regulation (EU) 2024/2847 (CRA)\n6. Harmonised Standards / EUCC: EN 18031-1:2024 (if applicable)\n7. Notified Body (if applicable): Name, 4-digit ID (verify in NANDO), Procedure & Certificate Ref\n8. Signed for and on behalf of: [PENDING SIGNATURE — requires explicit confirmation in Pro]",
        vex: JSON.stringify({ "@context": "https://openvex.dev/ns/v0.2.0", author: "NordicTelemetry AB [FICTIONAL SAMPLE]", statements: [{ vulnerability: { name: "CVE-2026-00001" }, status: "not_affected", justification: "vulnerable_code_not_in_execute_path", impact_statement: "Verified by unit test & call-graph audit (required in Pro)" }] }, null, 2),
        diff: "[FICTIONAL PRO SAMPLE — Offline Release Diff (Tab 6)]\nPrevious: v2.0.0 (142 components) -> Current: v2.1.0 (145 components)\nAdded: 4 | Removed: 1 | Upgraded: 9 | Downgraded: 0 | Multi-version: 1\n  ^ npm:express: 4.18.2 -> 4.21.1\n  + npm:zod@3.23.8\n  - npm:legacy-util@0.9.1",
        csv: "Section,ID,Title,Status,Owner,Evidence / Detail\nRequirement,ANNEX1_SBOM,CycloneDX 1.6 SBOM per release,confirmed,Engineering,cra-evidence/sbom-cyclonedx-1.6.json\nRemediationTask,TASK-1,Upgrade demo to 2.0.0,pending,Security Lead,Due: 2026-12-31\n(Also exported as 4-sheet localized Excel .xlsx: Requirements, ActionPlan, Suppliers, Decisions)",
      },
      es: {
        annex7: "[MUESTRA FICTICIA PRO — NordicTelemetry AB]\n# Documentación Técnica (Anexo VII — Reglamento (UE) 2024/2847)\n- Fabricante: NordicTelemetry AB (Estocolmo, Suecia)\n- Producto: NordicEdge Collector v2.1.0\n- Periodo de soporte (Art. 13.8): 2027-01-15 a 2032-01-15 (5 años)\n- Exportado offline como: 01-Annex-VII-Technical-File.md + CRAComply-Consolidated-Technical-File.docx",
        annex5: "[MUESTRA FICTICIA PRO — NordicTelemetry AB]\n# DECLARACIÓN UE DE CONFORMIDAD (Anexo V — 8 Puntos)\n1. Producto: NordicEdge Collector v2.1.0\n2. Fabricante: NordicTelemetry AB\n3. Expedida bajo la exclusiva responsabilidad del fabricante.\n4. Objeto: Agente colector de telemetría industrial\n5. Conformidad: Reglamento (UE) 2024/2847 (CRA)\n6. Normas armonizadas / EUCC: EN 18031-1:2024 (si aplica)\n7. Organismo Notificado (si aplica): Nombre, ID de 4 dígitos (verificar en NANDO), Procedimiento y Certificado\n8. Firmado por y en nombre de: [PENDIENTE DE FIRMA — requiere confirmación explícita en Pro]",
        vex: JSON.stringify({ "@context": "https://openvex.dev/ns/v0.2.0", author: "NordicTelemetry AB [MUESTRA FICTICIA]", statements: [{ vulnerability: { name: "CVE-2026-00001" }, status: "not_affected", justification: "vulnerable_code_not_in_execute_path", impact_statement: "Verificado mediante prueba unitaria y auditoría de grafo de llamadas (obligatorio en Pro)" }] }, null, 2),
        diff: "[MUESTRA FICTICIA PRO — Comparación Offline entre Versiones (Pestaña 6)]\nAnterior: v2.0.0 (142 componentes) -> Actual: v2.1.0 (145 componentes)\nAltas: 4 | Bajas: 1 | Actualizados: 9 | Degradados: 0 | Multiversión: 1\n  ^ npm:express: 4.18.2 -> 4.21.1\n  + npm:zod@3.23.8\n  - npm:legacy-util@0.9.1",
        csv: "Sección,ID,Título,Estado,Responsable,Evidencia / Detalle\nRequisito,ANNEX1_SBOM,SBOM CycloneDX 1.6 por versión,confirmed,Ingeniería,cra-evidence/sbom-cyclonedx-1.6.json\nTarea,TASK-1,Actualizar demo a 2.0.0,pending,Responsable Seguridad,Vencimiento: 2026-12-31\n(También se exporta como Excel .xlsx localizado de 4 hojas: Requisitos, Plan de Acción, Proveedores, Decisiones)",
      },
      de: {
        annex7: "[FIKTIVES PRO-BEISPIEL — NordicTelemetry AB]\n# Technische Dokumentation (Anhang VII — Verordnung (EU) 2024/2847)\n- Hersteller: NordicTelemetry AB (Stockholm, Schweden)\n- Produkt: NordicEdge Collector v2.1.0\n- Unterstützungszeitraum (Art. 13.8): 2027-01-15 bis 2032-01-15 (5 Jahre)\n- Offline exportiert als: 01-Annex-VII-Technical-File.md + CRAComply-Consolidated-Technical-File.docx",
        annex5: "[FIKTIVES PRO-BEISPIEL — NordicTelemetry AB]\n# EU-KONFORMITÄTSERKLÄRUNG (Anhang V — 8 Punkte)\n1. Produkt: NordicEdge Collector v2.1.0\n2. Hersteller: NordicTelemetry AB\n3. Ausgestellt in alleiniger Verantwortung des Herstellers.\n4. Gegenstand: Industrieller Telemetrie-Agent\n5. Konformität: Verordnung (EU) 2024/2847 (CRA)\n6. Harmonisierte Normen / EUCC: EN 18031-1:2024 (falls zutreffend)\n7. Notifizierte Stelle (falls zutreffend): Name, 4-stellige Kennnummer (NANDO prüfen), Verfahren & Zertifikat\n8. Unterzeichnet für und im Namen von: [UNTERSCHRIFT AUSSTEHEND — explizite Bestätigung in Pro erforderlich]",
        vex: JSON.stringify({ "@context": "https://openvex.dev/ns/v0.2.0", author: "NordicTelemetry AB [FIKTIVES BEISPIEL]", statements: [{ vulnerability: { name: "CVE-2026-00001" }, status: "not_affected", justification: "vulnerable_code_not_in_execute_path", impact_statement: "Durch Unit-Test und Call-Graph-Prüfung belegt (in Pro erforderlich)" }] }, null, 2),
        diff: "[FIKTIVES PRO-BEISPIEL — Offline-Versionsvergleich (Tab 6)]\nVorher: v2.0.0 (142 Komponenten) -> Aktuell: v2.1.0 (145 Komponenten)\nNeu: 4 | Entfernt: 1 | Aktualisiert: 9 | Herabgestuft: 0 | Mehrversion: 1\n  ^ npm:express: 4.18.2 -> 4.21.1\n  + npm:zod@3.23.8\n  - npm:legacy-util@0.9.1",
        csv: "Abschnitt,ID,Titel,Status,Verantwortlich,Nachweis / Detail\nAnforderung,ANNEX1_SBOM,CycloneDX-1.6-SBOM pro Release,confirmed,Entwicklung,cra-evidence/sbom-cyclonedx-1.6.json\nAufgabe,TASK-1,demo auf 2.0.0 aktualisieren,pending,Security Lead,Frist: 2026-12-31\n(Auch als lokalisiertes 4-Blatt-Excel .xlsx exportiert: Anforderungen, Maßnahmenplan, Lieferanten, Entscheidungen)",
      },
      fr: {
        annex7: "[EXEMPLE PRO FICTIF — NordicTelemetry AB]\n# Documentation Technique (Annexe VII — Règlement (UE) 2024/2847)\n- Fabricant : NordicTelemetry AB (Stockholm, Suède)\n- Produit : NordicEdge Collector v2.1.0\n- Période de support (Art. 13.8) : 2027-01-15 au 2032-01-15 (5 ans)\n- Exporté hors ligne en : 01-Annex-VII-Technical-File.md + CRAComply-Consolidated-Technical-File.docx",
        annex5: "[EXEMPLE PRO FICTIF — NordicTelemetry AB]\n# DÉCLARATION UE DE CONFORMITÉ (Annexe V — 8 Points)\n1. Produit : NordicEdge Collector v2.1.0\n2. Fabricant : NordicTelemetry AB\n3. Établie sous la seule responsabilité du fabricant.\n4. Objet : Agent collecteur de télémétrie industrielle\n5. Conformité : Règlement (UE) 2024/2847 (CRA)\n6. Normes harmonisées / EUCC : EN 18031-1:2024 (le cas échéant)\n7. Organisme notifié (le cas échéant) : Nom, ID à 4 chiffres (vérifier NANDO), Procédure & Certificat\n8. Signé par et au nom de : [SIGNATURE EN ATTENTE — confirmation explicite requise dans Pro]",
        vex: JSON.stringify({ "@context": "https://openvex.dev/ns/v0.2.0", author: "NordicTelemetry AB [EXEMPLE FICTIF]", statements: [{ vulnerability: { name: "CVE-2026-00001" }, status: "not_affected", justification: "vulnerable_code_not_in_execute_path", impact_statement: "Vérifié par test unitaire et audit du graphe d'appels (requis dans Pro)" }] }, null, 2),
        diff: "[EXEMPLE PRO FICTIF — Diff de versions hors ligne (Onglet 6)]\nPrécédent : v2.0.0 (142 composants) -> Actuel : v2.1.0 (145 composants)\nAjoutés : 4 | Supprimés : 1 | Mis à jour : 9 | Rétrogradés : 0 | Multi-version : 1\n  ^ npm:express: 4.18.2 -> 4.21.1\n  + npm:zod@3.23.8\n  - npm:legacy-util@0.9.1",
        csv: "Section,ID,Titre,Statut,Responsable,Preuve / Détail\nExigence,ANNEX1_SBOM,SBOM CycloneDX 1.6 par version,confirmed,Ingénierie,cra-evidence/sbom-cyclonedx-1.6.json\nTâche,TASK-1,Mettre à jour demo vers 2.0.0,pending,Responsable Sécurité,Échéance : 2026-12-31\n(Également exporté en Excel .xlsx localisé à 4 onglets : Exigences, Plan d'action, Fournisseurs, Décisions)",
      },
      it: {
        annex7: "[ESEMPIO PRO FITTIZIO — NordicTelemetry AB]\n# Documentazione Tecnica (Allegato VII — Regolamento (UE) 2024/2847)\n- Produttore: NordicTelemetry AB (Stoccolma, Svezia)\n- Prodotto: NordicEdge Collector v2.1.0\n- Periodo di supporto (Art. 13.8): 2027-01-15 a 2032-01-15 (5 anni)\n- Esportato offline come: 01-Annex-VII-Technical-File.md + CRAComply-Consolidated-Technical-File.docx",
        annex5: "[ESEMPIO PRO FITTIZIO — NordicTelemetry AB]\n# DICHIARAZIONE DI CONFORMITÀ UE (Allegato V — 8 Punti)\n1. Prodotto: NordicEdge Collector v2.1.0\n2. Produttore: NordicTelemetry AB\n3. Rilasciata sotto la responsabilità esclusiva del produttore.\n4. Oggetto: Agente collettore di telemetria industriale\n5. Conformità: Regolamento (UE) 2024/2847 (CRA)\n6. Norme armonizzate / EUCC: EN 18031-1:2024 (se applicabile)\n7. Organismo notificato (se applicabile): Nome, ID 4 cifre (verificare in NANDO), Procedura e Certificato\n8. Firmato a nome e per conto di: [FIRMA IN SOSPESO — conferma esplicita richiesta in Pro]",
        vex: JSON.stringify({ "@context": "https://openvex.dev/ns/v0.2.0", author: "NordicTelemetry AB [ESEMPIO FITTIZIO]", statements: [{ vulnerability: { name: "CVE-2026-00001" }, status: "not_affected", justification: "vulnerable_code_not_in_execute_path", impact_statement: "Verificato tramite test unitari e analisi del grafo di chiamate (richiesto in Pro)" }] }, null, 2),
        diff: "[ESEMPIO PRO FITTIZIO — Diff offline tra versioni (Scheda 6)]\nPrecedente: v2.0.0 (142 componenti) -> Attuale: v2.1.0 (145 componenti)\nAggiunti: 4 | Rimossi: 1 | Aggiornati: 9 | Declassati: 0 | Multi-versione: 1\n  ^ npm:express: 4.18.2 -> 4.21.1\n  + npm:zod@3.23.8\n  - npm:legacy-util@0.9.1",
        csv: "Sezione,ID,Titolo,Stato,Responsabile,Prova / Dettaglio\nRequisito,ANNEX1_SBOM,SBOM CycloneDX 1.6 per rilascio,confirmed,Ingegneria,cra-evidence/sbom-cyclonedx-1.6.json\nAttività,TASK-1,Aggiorna demo a 2.0.0,pending,Security Lead,Scadenza: 2026-12-31\n(Esportato anche come Excel .xlsx localizzato a 4 fogli: Requisiti, Piano d'azione, Fornitori, Decisioni)",
      },
      nl: {
        annex7: "[FICTIEF PRO-VOORBEELD — NordicTelemetry AB]\n# Technische Documentatie (Bijlage VII — Verordening (EU) 2024/2847)\n- Fabrikant: NordicTelemetry AB (Stockholm, Zweden)\n- Product: NordicEdge Collector v2.1.0\n- Ondersteuningsperiode (Art. 13.8): 2027-01-15 tot 2032-01-15 (5 jaar)\n- Offline geëxporteerd als: 01-Annex-VII-Technical-File.md + CRAComply-Consolidated-Technical-File.docx",
        annex5: "[FICTIEF PRO-VOORBEELD — NordicTelemetry AB]\n# EU-CONFORMITEITSVERKLARING (Bijlage V — 8 Punten)\n1. Product: NordicEdge Collector v2.1.0\n2. Fabrikant: NordicTelemetry AB\n3. Afgegeven onder de uitsluitende verantwoordelijkheid van de fabrikant.\n4. Voorwerp: Industriële telemetrie-verzamelagent\n5. Conformiteit: Verordening (EU) 2024/2847 (CRA)\n6. Geharmoniseerde normen / EUCC: EN 18031-1:2024 (indien van toepassing)\n7. Aangemelde instantie (indien van toepassing): Naam, 4-cijferige ID (controleer NANDO), Procedure & Certificaat\n8. Ondertekend voor en namens: [HANDTEKENING IN AFWACHTING — expliciete bevestiging vereist in Pro]",
        vex: JSON.stringify({ "@context": "https://openvex.dev/ns/v0.2.0", author: "NordicTelemetry AB [FICTIEF VOORBEELD]", statements: [{ vulnerability: { name: "CVE-2026-00001" }, status: "not_affected", justification: "vulnerable_code_not_in_execute_path", impact_statement: "Geverifieerd via unit-test en call-graph-audit (vereist in Pro)" }] }, null, 2),
        diff: "[FICTIEF PRO-VOORBEELD — Offline versievergelijking (Tab 6)]\nVorige: v2.0.0 (142 componenten) -> Huidig: v2.1.0 (145 componenten)\nToegevoegd: 4 | Verwijderd: 1 | Bijgewerkt: 9 | Gedowngraded: 0 | Multi-versie: 1\n  ^ npm:express: 4.18.2 -> 4.21.1\n  + npm:zod@3.23.8\n  - npm:legacy-util@0.9.1",
        csv: "Sectie,ID,Titel,Status,Eigenaar,Bewijs / Detail\nVereiste,ANNEX1_SBOM,CycloneDX 1.6 SBOM per release,confirmed,Engineering,cra-evidence/sbom-cyclonedx-1.6.json\nTaak,TASK-1,Werk demo bij naar 2.0.0,pending,Security Lead,Deadline: 2026-12-31\n(Ook geëxporteerd als gelokaliseerde Excel .xlsx met 4 tabbladen: Vereisten, Actieplan, Leveranciers, Beslissingen)",
      },
    };
    let activeDemoTab = "annex7";
    const showDemoTab = (key) => {
      activeDemoTab = key || "annex7";
      const pack = PRO_DEMO_SAMPLES_I18N[currentLang] || PRO_DEMO_SAMPLES_I18N.en;
      if (proDemoOut) proDemoOut.textContent = pack[activeDemoTab] || pack.annex7;
    };
    if (openProDemo && proDemoModal) {
      openProDemo.addEventListener("click", () => { showDemoTab("annex7"); proDemoModal.classList.remove("hidden"); });
      document.getElementById("closeProDemoBtn")?.addEventListener("click", () => proDemoModal.classList.add("hidden"));
      document.getElementById("closeProDemoBackdrop")?.addEventListener("click", () => proDemoModal.classList.add("hidden"));
      proDemoModal.querySelectorAll("[data-pro-demo]").forEach((b) => b.addEventListener("click", () => showDemoTab(b.getAttribute("data-pro-demo"))));
      document.getElementById("langSelect")?.addEventListener("change", () => setTimeout(() => showDemoTab(activeDemoTab), 0));
    }

    document.getElementById("downloadSbomBtn").addEventListener("click", () => {
      if (lastScanContext) downloadFile("sbom-cyclonedx-1.6.json", JSON.stringify(lastScanContext.sbom, null, 2));
    });
    document.getElementById("exportHandoffBtn")?.addEventListener("click", () => {
      downloadFile("cracomply-free-handoff-v1.json", JSON.stringify(buildFreeDiagnosticHandoff(), null, 2));
    });
    document.getElementById("downloadVexBtn").addEventListener("click", () => {
      const c = lastScanContext;
      const sampleStmts = (c && c.findings && c.findings.length)
        ? c.findings.slice(0, 2).map((f) => ({ vulnerability: { name: f.id }, status: "under_investigation", note: "Full OpenVEX v0.2 triage & validated export available in Pro Kit (€39)" }))
        : [{ vulnerability: { name: "CVE-EXAMPLE-0001" }, status: "under_investigation", note: "Preview only — full OpenVEX v0.2 management & export in Pro Kit (€39)" }];
      showFreeProPreviewBox("OpenVEX v0.2 Preview [PRO]", JSON.stringify({ "@context": "https://openvex.dev/ns/v0.2.0", _preview: true, statements: sampleStmts }, null, 2));
    });
    const csvBtn = document.getElementById("downloadCsvBtn");
    if (csvBtn) csvBtn.addEventListener("click", () => {
      const preview = "Section,ID,Title,Status,Owner,Evidence / Detail\nMetadata,PRODUCT,Your Product,draft,Your Company,Full UTF-8 BOM CSV export with Requirements + Tasks + Suppliers + Decisions + OpenVEX is included in Pro Kit v5.24 (€39)\nRequirement,ART14_VULN,Article 14 Reporting Playbook,pending,Security Lead,[Preview only]";
      showFreeProPreviewBox("Pro Compliance CSV Preview [PRO]", preview);
    });
    document.getElementById("printReportBtn").addEventListener("click", openFreeSamplePdfPreview);

    const copyBtn = document.getElementById("copyFixCmdBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const txt = document.getElementById("fixCmdText")?.textContent || "";
        if (!txt) return;
        try {
          await navigator.clipboard.writeText(txt);
          copyBtn.textContent = "Copied";
          setTimeout(() => { copyBtn.textContent = "Copy"; }, 1500);
        } catch (_) {}
      });
    }

    const clearHistBtn = document.getElementById("clearHistoryBtn");
    if (clearHistBtn) {
      clearHistBtn.addEventListener("click", () => {
        try {
          const activeProj = getActiveProjectMeta();
          if (activeProj) {
            const kept = loadHistory().filter((h) => h && h.projectId !== activeProj.id);
            localStorage.setItem(HISTORY_KEY, JSON.stringify(kept));
          } else {
            const kept = loadHistory().filter((h) => h && h.projectId);
            localStorage.setItem(HISTORY_KEY, JSON.stringify(kept));
          }
        } catch (_) {}
        renderHistory();
      });
    }

    const ghBtn = document.getElementById("ghScanBtn");
    const ghInput = document.getElementById("ghRepoInput");
    if (ghBtn && ghInput) {
      ghBtn.addEventListener("click", async () => {
        if (scanInFlight) return;
        const status = document.getElementById("scanStatus");
        // Pin project, version, and privacy mode BEFORE any await
        const pinnedProject = getActiveProjectMeta();
        const startedStrictLocal = isStrictLocalNow();
        if (startedStrictLocal) {
          status.classList.remove("hidden");
          status.textContent = "Strictly Local Mode is active: GitHub API calls are blocked. Switch to Connected Mode in the top bar or drop a local lockfile.";
          return;
        }
        const raw = ghInput.value.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/^\/+|\/+$/g, "");
        const parts = raw.split("/");
        if (parts.length < 2) {
          status.classList.remove("hidden");
          status.textContent = "Enter a valid public GitHub repository like owner/repo (e.g. expressjs/express).";
          return;
        }
        const mySeq = ++scanSeq;
        const abortCtrl = new AbortController();
        activeScanAbort = abortCtrl;
        const runMeta = {
          seq: mySeq,
          project: pinnedProject,
          startedStrictLocal: false,
          cancelled: false,
          staleProject: false,
          switchedToLocal: false,
        };
        activeScanMeta = runMeta;
        scanInFlight = true;
        setCancelBtnVisible(true);

        const isGhInvalidated = () => (
          mySeq !== scanSeq ||
          runMeta.cancelled ||
          runMeta.staleProject ||
          runMeta.switchedToLocal ||
          isStrictLocalNow() ||
          !isSameProjectMeta(pinnedProject, getActiveProjectMeta())
        );

        const [owner, repo] = parts;
        status.classList.remove("hidden");
        status.textContent = `Inspecting public GitHub repository ${owner}/${repo} for dependency manifests...`;
        const candidates = ["package-lock.json", "requirements.txt", "poetry.lock", "go.mod", "Cargo.lock", "composer.lock", "pom.xml", "Gemfile.lock", "package.json"];
        let handedOff = false;
        try {
          const listResp = await fetchWithTimeout(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents`, {}, 12000, abortCtrl.signal);
          if (isGhInvalidated()) return;
          if (!listResp.ok) throw new Error(`GitHub API HTTP ${listResp.status} (check repo name or public visibility)`);
          const files = await listResp.json();
          if (isGhInvalidated()) return;
          const byName = new Map((Array.isArray(files) ? files : []).map((f) => [f.name, f]));
          const matches = candidates.filter((c) => byName.has(c));
          if (!matches.length) throw new Error(`No supported manifest found in root of ${owner}/${repo}.`);
          const match = matches[0];
          const extraWarnings = matches.length > 1
            ? [`GitHub root scan selected primary manifest ${match}; other root manifests detected: ${matches.slice(1).join(", ")}.`]
            : [];
          const fileResp = await fetchWithTimeout(byName.get(match).download_url, {}, 12000, abortCtrl.signal);
          if (isGhInvalidated()) return;
          if (!fileResp.ok) throw new Error(`Could not fetch ${match} (HTTP ${fileResp.status})`);
          const text = await fileResp.text();
          if (isGhInvalidated()) return;
          handedOff = true;
          await scanEntries([{ name: `${owner}-${repo}-${match}`, text }], {
            pinnedProject,
            startedStrictLocal: false,
            inheritOperation: runMeta,
            abortCtrl,
            extraWarnings,
          });
        } catch (err) {
          if (!isGhInvalidated() && !runMeta.cancelled) {
            status.textContent = `GitHub scan error: ${err.message}`;
          }
        } finally {
          if (!handedOff && activeScanMeta === runMeta) {
            activeScanMeta = null;
            activeScanAbort = null;
            scanInFlight = false;
            setCancelBtnVisible(false);
          }
        }
      });
    }
  }

  function cmpSemverLite(a, b) {
    const x = String(a || "").replace(/^v/, "").split(/[.\-+]/).map((n) => parseInt(n, 10) || 0);
    const y = String(b || "").replace(/^v/, "").split(/[.\-+]/).map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const d = (x[i] || 0) - (y[i] || 0);
      if (d !== 0) return d;
    }
    return String(a || "").localeCompare(String(b || ""));
  }

  function computeMultiVersionDiff(oldDeps, newDeps) {
    const toMap = (list) => {
      const m = new Map();
      for (const d of list) {
        const k = `${d.ecosystem}:${d.name}`;
        if (!m.has(k)) m.set(k, new Set());
        m.get(k).add(String(d.version));
      }
      return m;
    };
    const oldMap = toMap(oldDeps);
    const newMap = toMap(newDeps);
    const added = [], removed = [], upgraded = [], downgraded = [], duplicates = [];
    for (const [k, newSet] of newMap.entries()) {
      if (newSet.size > 1) duplicates.push(`${k}: [${Array.from(newSet).join(", ")}]`);
      const oldSet = oldMap.get(k);
      if (!oldSet) {
        for (const v of newSet) added.push(`+ ${k}@${v}`);
      } else {
        const onlyOld = Array.from(oldSet).filter((v) => !newSet.has(v));
        const onlyNew = Array.from(newSet).filter((v) => !oldSet.has(v));
        if (onlyOld.length === 1 && onlyNew.length === 1) {
          if (cmpSemverLite(onlyNew[0], onlyOld[0]) >= 0) upgraded.push(`~ ${k}: ${onlyOld[0]} -> ${onlyNew[0]}`);
          else downgraded.push(`v ${k}: ${onlyOld[0]} -> ${onlyNew[0]}`);
        } else {
          for (const v of onlyNew) added.push(`+ ${k}@${v}`);
          for (const v of onlyOld) removed.push(`- ${k}@${v}`);
        }
      }
    }
    for (const [k, oldSet] of oldMap.entries()) {
      if (!newMap.has(k)) {
        for (const v of oldSet) removed.push(`- ${k}@${v}`);
      }
    }
    return { added, removed, upgraded, downgraded, duplicates };
  }

  function initSbomDiff() {
    const btn = document.getElementById("runDiffBtn");
    const out = document.getElementById("diffOutput");
    if (!btn || !out) return;
    const renderPreview = () => {
      const hdr = {
        en: "[FREE PREVIEW · PRO FEATURE] Sample Version-to-Version Diff (v1.4.0 -> v1.5.0)\nFull unlimited offline manifest & CycloneDX SBOM diff runs in Pro Kit v5.24 (Tab 6).",
        es: "[VISTA PREVIA GRATIS · FUNCIÓN PRO] Muestra de comparación entre versiones (v1.4.0 -> v1.5.0)\nLa comparación real ilimitada de manifiestos y SBOM funciona 100 % offline en el Kit Pro v5.24 (Pestaña 6).",
        de: "[GRATIS-VORSCHAU · PRO-FUNKTION] Beispiel-Versionsvergleich (v1.4.0 -> v1.5.0)\nEchter unbegrenzter Offline-SBOM-Diff ist im Pro Kit v5.24 (Tab 6) enthalten.",
        fr: "[APERÇU GRATUIT · FONCTION PRO] Exemple de comparaison de versions (v1.4.0 -> v1.5.0)\nLe diff réel illimité hors ligne est inclus dans le Kit Pro v5.24 (Onglet 6).",
        it: "[ANTEPRIMA GRATIS · FUNZIONE PRO] Esempio confronto versioni (v1.4.0 -> v1.5.0)\nIl diff reale illimitato offline è incluso nel Pro Kit v5.24 (Scheda 6).",
        nl: "[GRATIS VOORBEELD · PRO-FUNCTIE] Voorbeeld versievergelijking (v1.4.0 -> v1.5.0)\nOnbeperkte offline SBOM-vergelijking is inbegrepen in Pro Kit v5.24 (Tab 6).",
      }[currentLang] || "";
      out.textContent = [
        hdr,
        "",
        "Added: 1 | Upgraded: 1 | Downgraded: 1 | Removed: 1 | Multi-version: 1",
        "  ^ npm:express: 4.18.2 -> 4.21.1  [UPGRADED]",
        "  v PyPI:urllib3: 2.2.2 -> 2.0.7   [DOWNGRADED]",
        "  + npm:zod@3.23.8                 [ADDED]",
        "  - npm:left-pad@1.3.0             [REMOVED]",
        "  * npm:semver [5.7.2, 7.6.3]      [MULTI-VERSION]",
      ].join("\n");
    };
    renderPreview();
    btn.addEventListener("click", renderPreview);
    document.getElementById("langSelect")?.addEventListener("change", () => setTimeout(renderPreview, 0));
  }

  const ANNEX_I_CHECKLIST_ITEMS = [
    "No known exploitable vulnerabilities at release (Annex I.1)",
    "Secure-by-default configuration & no default passwords (Annex I.2b)",
    "Encryption of data in transit (TLS 1.3) & at rest (Annex I.2e)",
    "Automated free security updates mechanism (Annex I.2k)",
    "Machine-readable CycloneDX/SPDX SBOM archived per release (Annex I.II.1)",
    "Public Coordinated Vulnerability Disclosure policy SECURITY.md (Annex I.II.5)",
    "Minimum 5-year security support period declared (Art. 13.8)",
    "ENISA Single Reporting Platform 24h Art. 14 procedure ready (Art. 14)",
    "Cybersecurity Risk Assessment Matrix documented (Annex VII.3)",
    "EU Declaration of Conformity (Annex V) prepared for CE mark (Art. 28)",
  ];

  function renderAnnexIChecklistForProject() {
    const host = document.getElementById("annexIChecklist");
    const badge = document.getElementById("checklistScore");
    if (!host || !badge) return;
    const ws = window.CRACOMPLY_WORKSPACE_API;
    const proj = ws && ws.getActiveProject ? ws.getActiveProject(ws.loadProjects()) : null;
    const state = (proj && proj.checklist && typeof proj.checklist === "object") ? { ...proj.checklist } : {};
    const updateBadge = () => {
      const done = ANNEX_I_CHECKLIST_ITEMS.filter((_, i) => Boolean(state[i])).length;
      badge.textContent = `${done} / ${ANNEX_I_CHECKLIST_ITEMS.length} (${Math.round((done / ANNEX_I_CHECKLIST_ITEMS.length) * 100)}%)`;
    };
    host.innerHTML = ANNEX_I_CHECKLIST_ITEMS.map((label, i) => `
      <label class="chk-card">
        <input type="checkbox" data-chk-idx="${i}" ${state[i] ? "checked" : ""}>
        <span>${escapeHtml(label)}</span>
      </label>
    `).join("");
    host.querySelectorAll("input[type='checkbox']").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        state[e.target.getAttribute("data-chk-idx")] = e.target.checked;
        if (ws && ws.setProjectChecklist) ws.setProjectChecklist({ ...state });
        updateBadge();
      });
    });
    updateBadge();
  }

  function initAnnexIChecklist() {
    // Preserve any legacy global checklist in cracomply_legacy_unassigned_v1 without auto-assigning to a project
    try {
      const legacy = localStorage.getItem("cracomply_annex1_checklist_v1");
      if (legacy && legacy !== "{}") {
        const bag = JSON.parse(localStorage.getItem("cracomply_legacy_unassigned_v1") || "{}");
        if (!bag.checklist) {
          bag.checklist = JSON.parse(legacy);
          localStorage.setItem("cracomply_legacy_unassigned_v1", JSON.stringify(bag));
        }
        localStorage.removeItem("cracomply_annex1_checklist_v1");
      }
    } catch (_) {}
    renderAnnexIChecklistForProject();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
