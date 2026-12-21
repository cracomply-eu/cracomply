/* CRAComply — UI v6 structure layer.
   Reads the DOM that app.js / v5-workspace.js produce and builds the reading model on top of it:
   verdict -> evidence -> fix plan, grouped workspace navigation, live overview.
   It never writes to app state. Every block is isolated by safe() so a failure here cannot break scanning. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn("[ui-v6]", e); } }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ---------- i18n for everything this file adds ---------- */
  var T = {
    en: { kevTitle: "Newly exploited vulnerabilities", kevTracked: "tracked", fmtLine: "Supports npm, PyPI, Go, Rust, PHP, Java and Ruby lockfiles · CycloneDX · SPDX", viewAll: "View all", howTitle: "How it works", today: "today", dAgo: "{n}d ago", ransom: "Ransomware", kevOffline: "KEV feed unavailable offline.",
      planTitle: "Fix plan", planSub: "Ranked by risk · target is the highest fixed version", byPkg: "By package", allAdv: "All advisories", upgradeTo: "Upgrade to", adv1: "1 advisory", advN: "{n} advisories", fixedIn: "Fixed in {v}", noFix: "No fix published",
      vGood: "Healthy", vAttn: "Needs attention", vCrit: "At risk", vUneval: "Not evaluated", vPartial: "Partial coverage", vSum: "<b>{v}</b> advisories in <b>{p}</b> of {d} packages · <b>{ch}</b> critical/high · <b>{k}</b> actively exploited", vNone: "No known vulnerabilities in {d} packages.", vOfflineSum: "Inventory parsed ({d} packages). OSV.dev & KEV lookup omitted in Strictly Local Mode.", vFailSum: "Inventory parsed ({d} packages). Vulnerability lookup failed — score unavailable.", vPartSum: "Inventory parsed ({d} packages). Partial OSV/KEV coverage ({v} advisories seen so far) — score unavailable.",
      sevCritical: "Critical", sevHigh: "High", sevMedium: "Medium", sevLow: "Low", gMonitor: "Monitor", gAssess: "Assess", gDocument: "Document", gLearn: "Learn", localData: "Local data",
      all: "All", search: "Filter package or CVE…", none: "No findings match this filter." },
    es: { kevTitle: "Vulnerabilidades explotadas recientes", kevTracked: "en seguimiento", fmtLine: "Compatible con archivos de bloqueo de npm, PyPI, Go, Rust, PHP, Java y Ruby · CycloneDX · SPDX", viewAll: "Ver todo", howTitle: "Cómo funciona", today: "hoy", dAgo: "hace {n} d", ransom: "Ransomware", kevOffline: "Feed KEV no disponible sin conexión.",
      planTitle: "Plan de corrección", planSub: "Ordenado por riesgo · objetivo: la versión corregida más alta", byPkg: "Por paquete", allAdv: "Todos los avisos", upgradeTo: "Actualizar a", adv1: "1 aviso", advN: "{n} avisos", fixedIn: "Corregido en {v}", noFix: "Sin corrección publicada",
      vGood: "Saludable", vAttn: "Requiere atención", vCrit: "En riesgo", vUneval: "No evaluado", vPartial: "Cobertura parcial", vSum: "<b>{v}</b> avisos en <b>{p}</b> de {d} paquetes · <b>{ch}</b> críticos/altos · <b>{k}</b> explotados activamente", vNone: "Sin vulnerabilidades conocidas en {d} paquetes.", vOfflineSum: "Inventario analizado ({d} paquetes). Consulta OSV.dev y KEV omitida en modo solo local.", vFailSum: "Inventario analizado ({d} paquetes). Consulta de vulnerabilidades fallida — puntuación no disponible.", vPartSum: "Inventario analizado ({d} paquetes). Cobertura OSV/KEV parcial ({v} avisos vistos) — puntuación no disponible.",
      sevCritical: "Crítica", sevHigh: "Alta", sevMedium: "Media", sevLow: "Baja", gMonitor: "Vigilar", gAssess: "Evaluar", gDocument: "Documentar", gLearn: "Aprender", localData: "Datos locales",
      all: "Todo", search: "Filtrar paquete o CVE…", none: "Ningún hallazgo coincide con el filtro." },
    de: { kevTitle: "Neu ausgenutzte Schwachstellen", kevTracked: "erfasst", fmtLine: "Unterstützt Lockfiles für npm, PyPI, Go, Rust, PHP, Java und Ruby · CycloneDX · SPDX", viewAll: "Alle anzeigen", howTitle: "So funktioniert's", today: "heute", dAgo: "vor {n} T.", ransom: "Ransomware", kevOffline: "KEV-Feed offline nicht verfügbar.",
      planTitle: "Behebungsplan", planSub: "Nach Risiko sortiert · Ziel: höchste behobene Version", byPkg: "Nach Paket", allAdv: "Alle Meldungen", upgradeTo: "Aktualisieren auf", adv1: "1 Meldung", advN: "{n} Meldungen", fixedIn: "Behoben in {v}", noFix: "Kein Fix veröffentlicht",
      vGood: "Unbedenklich", vAttn: "Handlungsbedarf", vCrit: "Gefährdet", vUneval: "Nicht geprüft", vPartial: "Teilweise Abdeckung", vSum: "<b>{v}</b> Meldungen in <b>{p}</b> von {d} Paketen · <b>{ch}</b> kritisch/hoch · <b>{k}</b> aktiv ausgenutzt", vNone: "Keine bekannten Schwachstellen in {d} Paketen.", vOfflineSum: "Inventar erfasst ({d} Pakete). OSV.dev- & KEV-Abfrage im Nur-Lokal-Modus ausgelassen.", vFailSum: "Inventar erfasst ({d} Pakete). Schwachstellenabfrage fehlgeschlagen — Wert nicht verfügbar.", vPartSum: "Inventar erfasst ({d} Pakete). Teilweise OSV/KEV-Abdeckung ({v} Meldungen) — Wert nicht verfügbar.",
      sevCritical: "Kritisch", sevHigh: "Hoch", sevMedium: "Mittel", sevLow: "Niedrig", gMonitor: "Überwachen", gAssess: "Bewerten", gDocument: "Dokumentieren", gLearn: "Lernen", localData: "Lokale Daten",
      all: "Alle", search: "Paket oder CVE filtern…", none: "Keine Treffer für diesen Filter." },
    fr: { kevTitle: "Vulnérabilités récemment exploitées", kevTracked: "suivies", fmtLine: "Prend en charge les lockfiles npm, PyPI, Go, Rust, PHP, Java et Ruby · CycloneDX · SPDX", viewAll: "Tout voir", howTitle: "Comment ça marche", today: "aujourd'hui", dAgo: "il y a {n} j", ransom: "Ransomware", kevOffline: "Flux KEV indisponible hors ligne.",
      planTitle: "Plan de correction", planSub: "Classé par risque · cible : la version corrigée la plus récente", byPkg: "Par paquet", allAdv: "Tous les avis", upgradeTo: "Passer à", adv1: "1 avis", advN: "{n} avis", fixedIn: "Corrigé en {v}", noFix: "Aucun correctif publié",
      vGood: "Sain", vAttn: "À surveiller", vCrit: "À risque", vUneval: "Non évalué", vPartial: "Couverture partielle", vSum: "<b>{v}</b> avis dans <b>{p}</b> paquets sur {d} · <b>{ch}</b> critiques/élevés · <b>{k}</b> activement exploités", vNone: "Aucune vulnérabilité connue dans {d} paquets.", vOfflineSum: "Inventaire analysé ({d} paquets). Requête OSV.dev et KEV omise en mode strictement local.", vFailSum: "Inventaire analysé ({d} paquets). Échec de la recherche de vulnérabilités — score indisponible.", vPartSum: "Inventaire analysé ({d} paquets). Couverture OSV/KEV partielle ({v} avis vus) — score indisponible.",
      sevCritical: "Critique", sevHigh: "Élevée", sevMedium: "Moyenne", sevLow: "Faible", gMonitor: "Surveiller", gAssess: "Évaluer", gDocument: "Documenter", gLearn: "Apprendre", localData: "Données locales",
      all: "Tout", search: "Filtrer paquet ou CVE…", none: "Aucun résultat pour ce filtre." },
    it: { kevTitle: "Vulnerabilità sfruttate di recente", kevTracked: "monitorate", fmtLine: "Supporta lockfile npm, PyPI, Go, Rust, PHP, Java e Ruby · CycloneDX · SPDX", viewAll: "Vedi tutto", howTitle: "Come funziona", today: "oggi", dAgo: "{n} g fa", ransom: "Ransomware", kevOffline: "Feed KEV non disponibile offline.",
      planTitle: "Piano di correzione", planSub: "Ordinato per rischio · obiettivo: la versione corretta più alta", byPkg: "Per pacchetto", allAdv: "Tutti gli avvisi", upgradeTo: "Aggiorna a", adv1: "1 avviso", advN: "{n} avvisi", fixedIn: "Corretto in {v}", noFix: "Nessuna correzione pubblicata",
      vGood: "Sano", vAttn: "Richiede attenzione", vCrit: "A rischio", vUneval: "Non valutato", vPartial: "Copertura parziale", vSum: "<b>{v}</b> avvisi in <b>{p}</b> di {d} pacchetti · <b>{ch}</b> critici/alti · <b>{k}</b> sfruttati attivamente", vNone: "Nessuna vulnerabilità nota in {d} pacchetti.", vOfflineSum: "Inventario analizzato ({d} pacchetti). Ricerca OSV.dev e KEV omessa in modalità solo locale.", vFailSum: "Inventario analizzato ({d} pacchetti). Ricerca vulnerabilità fallita — punteggio non disponibile.", vPartSum: "Inventario analizzato ({d} pacchetti). Copertura OSV/KEV parziale ({v} avvisi) — punteggio non disponibile.",
      sevCritical: "Critica", sevHigh: "Alta", sevMedium: "Media", sevLow: "Bassa", gMonitor: "Monitorare", gAssess: "Valutare", gDocument: "Documentare", gLearn: "Imparare", localData: "Dati locali",
      all: "Tutti", search: "Filtra pacchetto o CVE…", none: "Nessun risultato per questo filtro." },
    nl: { kevTitle: "Recent misbruikte kwetsbaarheden", kevTracked: "gevolgd", fmtLine: "Ondersteunt lockfiles voor npm, PyPI, Go, Rust, PHP, Java en Ruby · CycloneDX · SPDX", viewAll: "Alles bekijken", howTitle: "Hoe het werkt", today: "vandaag", dAgo: "{n}d geleden", ransom: "Ransomware", kevOffline: "KEV-feed offline niet beschikbaar.",
      planTitle: "Herstelplan", planSub: "Gesorteerd op risico · doel: de hoogste opgeloste versie", byPkg: "Per pakket", allAdv: "Alle meldingen", upgradeTo: "Upgrade naar", adv1: "1 melding", advN: "{n} meldingen", fixedIn: "Opgelost in {v}", noFix: "Geen fix gepubliceerd",
      vGood: "Gezond", vAttn: "Aandacht nodig", vCrit: "Risico", vUneval: "Niet geëvalueerd", vPartial: "Gedeeltelijke dekking", vSum: "<b>{v}</b> meldingen in <b>{p}</b> van {d} pakketten · <b>{ch}</b> kritiek/hoog · <b>{k}</b> actief misbruikt", vNone: "Geen bekende kwetsbaarheden in {d} pakketten.", vOfflineSum: "Inventaris verwerkt ({d} pakketten). OSV.dev- & KEV-controle overgeslagen in alleen-lokaalmodus.", vFailSum: "Inventaris verwerkt ({d} pakketten). Kwetsbaarheidscontrole mislukt — score niet beschikbaar.", vPartSum: "Inventaris verwerkt ({d} pakketten). Gedeeltelijke OSV/KEV-dekking ({v} meldingen) — score niet beschikbaar.",
      sevCritical: "Kritiek", sevHigh: "Hoog", sevMedium: "Gemiddeld", sevLow: "Laag", gMonitor: "Monitoren", gAssess: "Beoordelen", gDocument: "Documenteren", gLearn: "Leren", localData: "Lokale gegevens",
      all: "Alles", search: "Filter pakket of CVE…", none: "Geen resultaten voor dit filter." }
  };
  function lang() { var s = $("#langSelect"); var l = (s && s.value) || document.documentElement.lang || "en"; return T[l] ? l : "en"; }
  function L(k, v) {
    var s = T[lang()][k]; if (s === undefined) s = T.en[k]; if (s === undefined) return k;
    return v ? s.replace(/\{(\w+)\}/g, function (m, x) { return v[x] !== undefined ? v[x] : m; }) : s;
  }
  function applyLabels() { $$("[data-fx]").forEach(function (el) { el.textContent = L(el.getAttribute("data-fx")); }); }

  var rerender = [];   // functions that rebuild language-dependent bits
  function goView(id) { var b = $('.sb-item[data-view="' + id + '"]'); if (b) b.click(); }

  /* ---------- Sliding highlight (one element that travels between items) ---------- */
  function slider(container, itemSel, cls, viewEl) {
    var ind = h("div", cls); container.appendChild(ind);
    function go() {
      var a = container.querySelector(itemSel + ".active");
      if (!a || !a.offsetHeight) { ind.style.opacity = "0"; return; }
      ind.style.opacity = "1";
      ind.style.setProperty("--y", a.offsetTop + "px");
      ind.style.height = a.offsetHeight + "px";
    }
    ind.style.transition = "none"; go();
    requestAnimationFrame(function () { requestAnimationFrame(function () { ind.style.transition = ""; }); });
    new MutationObserver(go).observe(container, { subtree: true, attributes: true, attributeFilter: ["class"] });
    if (viewEl) new MutationObserver(function () { ind.style.transition = "none"; go(); requestAnimationFrame(function () { ind.style.transition = ""; }); }).observe(viewEl, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", go);
    setTimeout(go, 250);
  }

  /* ---------- 1. Sidebar: highlight + local-data block (moved out of the old strip) ---------- */
  safe(function () {
    var sb = $(".sidebar"); if (!sb) return;
    slider(sb, ".sb-item", "sb-ind");
    var bar = $(".privacy-bar"), actions = bar && $(".privacy-actions", bar);
    if (actions) {
      var foot = h("div", "sb-foot"), lab = h("div", "sb-group"); lab.setAttribute("data-fx", "localData");
      foot.appendChild(lab);
      $$("button", actions).forEach(function (b) { if (b.id === "eraseAllLocalBtn") b.classList.add("danger"); foot.appendChild(b); });
      sb.appendChild(foot); bar.classList.add("moved");
      var n = $("#privacyModeNotice"), btn = $("#privacyModeBtn");
      if (n && btn && window.MutationObserver) {
        var sync = function () { btn.title = n.textContent; };
        sync(); new MutationObserver(sync).observe(n, { childList: true, characterData: true, subtree: true });
      }
    }
  });

  /* ---------- 2. Workspace: tabs become a grouped index ---------- */
  safe(function () {
    var head = $("#view-workspace .tabs-header"); if (!head) return;
    var order = [["gMonitor", ["tab-kev"]], ["gAssess", ["tab-wizard", "tab-classifier", "tab-checklist"]], ["gDocument", ["tab-evidence", "tab-preview", "tab-report", "tab-diff"]], ["gLearn", ["tab-guides"]]];
    var btns = {}; $$(".tab-btn", head).forEach(function (b) { btns[b.getAttribute("data-tab")] = b; });
    order.forEach(function (g) {
      var lab = h("div", "ws-group"); lab.setAttribute("data-fx", g[0]); head.appendChild(lab);
      g[1].forEach(function (id) { if (btns[id]) head.appendChild(btns[id]); });
    });
    $$(".tab-btn", head).forEach(function (b) { if (b.parentNode !== head) head.appendChild(b); }); // anything unlisted still shows
    slider(head, ".tab-btn", "ws-ind", $("#view-workspace"));
  });

  /* ---------- 3. Overview: real deadline state + live KEV feed ---------- */
  safe(function () {
    var now = Date.now(), ds = [Date.UTC(2024, 11, 11), Date.UTC(2026, 8, 11), Date.UTC(2027, 11, 11)];
    var ms = $$(".milestones .ms"), nextSet = false;
    ms.forEach(function (li, i) {
      var past = now >= ds[i]; li.classList.toggle("done", past);
      li.classList.toggle("next", !past && !nextSet); if (!past) nextSet = true;
    });
    var fill = $("#dlFill");
    if (fill) setTimeout(function () { fill.parentNode.style.setProperty("--p", Math.max(1, Math.min(100, ((now - ds[0]) / (ds[2] - ds[0])) * 100)).toFixed(1)); }, 150);
  });
  safe(function () {
    var host = $("#fxKevFeed"); if (!host) return;
    var recent = null;
    function ago(d) {
      var n = Math.floor((Date.now() - Date.parse(d)) / 86400000);
      return n <= 0 ? L("today") : L("dAgo", { n: n });
    }
    function draw() {
      host.textContent = "";
      if (!recent || !recent.length) { host.appendChild(h("div", "kev-empty", L("kevOffline"))); return; }
      recent.slice(0, 6).forEach(function (it, i) {
        var row = h("button", "kev-row"); row.type = "button"; row.style.setProperty("--i", i);
        var main = h("div", "kev-main"), v = h("div", "kev-vendor", it.vendorProject || "");
        if (it.product && it.product !== it.vendorProject) { v.appendChild(document.createTextNode(" ")); v.appendChild(h("span", "", it.product)); }
        main.appendChild(v); main.appendChild(h("div", "kev-name", it.vulnerabilityName || it.cveID));
        var meta = h("div", "kev-meta");
        if (it.knownRansomwareCampaignUse === "Known") meta.appendChild(h("span", "tag-kev", L("ransom")));
        meta.appendChild(h("span", "mono", it.cveID)); meta.appendChild(h("span", "", ago(it.dateAdded)));
        row.appendChild(main); row.appendChild(meta);
        row.addEventListener("click", openKev);
        host.appendChild(row);
      });
    }
    function openKev() { goView("view-workspace"); var t = $('.tab-btn[data-tab="tab-kev"]'); if (t) t.click(); }
    var all = $("#kevViewAll"); if (all) all.addEventListener("click", openKev);
    rerender.push(draw);
    fetch("data/kev-cra.json").then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (d) {
      recent = (d.recent || []).slice().sort(function (a, b) { return Date.parse(b.dateAdded) - Date.parse(a.dateAdded); });
      draw();
    }).catch(function () { draw(); });
  });

  /* ---------- 4. Counters count up to the value app.js writes ---------- */
  safe(function () {
    if (!window.MutationObserver) return;
    ["depCount", "vulnCount", "critHighCount", "kevHitCount", "scoreValue", "kevTotalStat"].forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      new MutationObserver(function () {
        var txt = el.textContent.trim();
        if (txt === el._shown || !/^\d+$/.test(txt)) return;
        var n = parseInt(txt, 10); el.setAttribute("data-final", n);
        if (reduce || n === 0) { el._shown = txt; return; }
        var start = performance.now(), dur = Math.min(1200, 450 + n * 5);
        if (el._raf) cancelAnimationFrame(el._raf);
        (function step(now) {
          var p = Math.min(1, (now - start) / dur), v = String(Math.round(n * (1 - Math.pow(1 - p, 4))));
          el._shown = v; el.textContent = v;
          if (p < 1) el._raf = requestAnimationFrame(step);
        })(start);
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  });

  /* ---------- 5. Scan report: verdict, severity legend, fix plan ---------- */
  var SEV = { CRITICAL: ["--c-crit", "sevCritical"], HIGH: ["--c-high", "sevHigh"], MEDIUM: ["--c-med", "sevMedium"], LOW: ["--c-low", "sevLow"] };
  var RANK = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  function cmpVer(a, b) {
    var x = a.replace(/^v/, "").split(/[.\-+]/), y = b.replace(/^v/, "").split(/[.\-+]/);
    for (var i = 0; i < Math.max(x.length, y.length); i++) {
      var p = parseInt(x[i], 10), q = parseInt(y[i], 10); p = isNaN(p) ? 0 : p; q = isNaN(q) ? 0 : q;
      if (p !== q) return p - q;
    }
    return 0;
  }
  var CHEV = '<svg class="fx-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';
  var ICON = {
    good: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    attn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
    crit: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>'
  };

  safe(function () {
    var results = $("#scanResults"), tbody = $("#vulnTableBody"); if (!results || !tbody) return;
    var tableCard = tbody.closest(".table-card"), sevBar = $("#sevBar"), hashEl = $("#scannedFileHash");

    var verdict = h("div", "verdict"), vBadge = h("div", "v-badge"), vText = h("div"), vTitle = h("div", "v-title"), vSum = h("div", "v-sum");
    vText.appendChild(vTitle); vText.appendChild(vSum); verdict.appendChild(vBadge); verdict.appendChild(vText);
    results.insertBefore(verdict, results.firstChild);
    var legend = h("div", "sev-legend"); if (sevBar) sevBar.insertAdjacentElement("afterend", legend);

    /* plan card */
    var plan = h("div", "fx-plan"), pHead = h("div", "fx-plan-head"), pTitle = h("h3"), pSub = h("small"), pSeg = h("div", "seg"), bPkg = h("button"), bAll = h("button"), list = h("div", "fx-plan-list");
    bPkg.type = bAll.type = "button"; bPkg.className = "on";
    var tw = h("div"); tw.appendChild(pTitle); tw.appendChild(pSub);
    pSeg.appendChild(bPkg); pSeg.appendChild(bAll); pHead.appendChild(tw); pHead.appendChild(pSeg); plan.appendChild(pHead); plan.appendChild(list);
    tableCard.parentNode.insertBefore(plan, tableCard);
    var mode = "pkg";
    function setMode(m) {
      mode = m; bPkg.classList.toggle("on", m === "pkg"); bAll.classList.toggle("on", m === "all");
      list.style.display = m === "pkg" ? "" : "none"; tableCard.style.display = m === "all" ? "" : "none"; pSub.style.display = m === "pkg" ? "" : "none";
    }
    bPkg.addEventListener("click", function () { setMode("pkg"); }); bAll.addEventListener("click", function () { setMode("all"); });

    var openSet = {}, touched = false, lastHash = "";
    function readRows() {
      return $$("tr", tbody).filter(function (r) { return r.children.length >= 6 && !r.classList.contains("fx-empty"); }).map(function (r) {
        var c = r.children, a = c[2].querySelector("a"), s = c[3].firstElementChild;
        return { pkg: c[0].textContent.trim(), eco: c[1].textContent.trim(), cve: c[2].textContent.trim(), href: a ? a.href : "", sev: (s ? s.textContent : c[3].textContent).trim().toUpperCase(),
                 fixed: c[4].textContent.trim(), kev: !!c[5].querySelector(".tag-kev"), dim: r.style.opacity === "0.55" };
      });
    }
    function labels() {
      pTitle.textContent = L("planTitle"); pSub.textContent = L("planSub"); bPkg.textContent = L("byPkg"); bAll.textContent = L("allAdv");
    }
    function render() {
      labels();
      var rows = readRows(), active = rows.filter(function (r) { return !r.dim; }), groups = {}, order = [];
      active.forEach(function (r) { if (!groups[r.pkg]) { groups[r.pkg] = { pkg: r.pkg, items: [], kev: false, worst: 9, counts: {} }; order.push(r.pkg); }
        var g = groups[r.pkg]; g.items.push(r); g.kev = g.kev || r.kev; g.worst = Math.min(g.worst, RANK[r.sev] != null ? RANK[r.sev] : 4); g.counts[r.sev] = (g.counts[r.sev] || 0) + 1; });
      var gs = order.map(function (k) { return groups[k]; }).sort(function (a, b) { return (b.kev - a.kev) || (a.worst - b.worst) || (b.items.length - a.items.length); });

      /* verdict (respects evaluation state so offline/failed/partial never displays Healthy) */
      var lastScan = window.CRACOMPLY_LAST_SCAN ? window.CRACOMPLY_LAST_SCAN() : null;
      var evSt = lastScan && lastScan.evaluation ? lastScan.evaluation.overallStatus : "complete";
      var ring = $("#gaugeRing"), off = ring ? parseFloat(ring.style.strokeDashoffset) : NaN;
      var score = (evSt === "complete" && !isNaN(off)) ? Math.round(100 - (off / 314) * 100) : null;
      var ch = active.filter(function (r) { return r.sev === "CRITICAL" || r.sev === "HIGH"; }).length, kev = active.filter(function (r) { return r.kev; }).length;
      var dEl = $("#depCount"), deps = parseInt(dEl.getAttribute("data-final") || dEl.textContent, 10) || gs.length;
      if (evSt !== "complete") {
        verdict.setAttribute("data-level", "attn"); vBadge.innerHTML = ICON.attn;
        vTitle.textContent = L(evSt === "partial" ? "vPartial" : "vUneval");
        vSum.innerHTML = evSt === "omitted_offline"
          ? L("vOfflineSum", { d: deps })
          : (evSt === "partial" ? L("vPartSum", { d: deps, v: active.length }) : L("vFailSum", { d: deps }));
      } else {
        if (score !== null) {
          var lvl = score >= 75 ? "good" : score >= 45 ? "attn" : "crit";
          verdict.setAttribute("data-level", lvl); vBadge.innerHTML = ICON[lvl];
          vTitle.textContent = L(lvl === "good" ? "vGood" : lvl === "attn" ? "vAttn" : "vCrit");
        }
        vSum.innerHTML = active.length ? L("vSum", { v: active.length, p: gs.length, d: deps, ch: ch, k: kev }) : L("vNone", { d: deps });
      }

      /* legend */
      legend.textContent = "";
      var uneval = evSt === "omitted_offline" || evSt === "failed" || evSt === "not_evaluated";
      Object.keys(SEV).forEach(function (k) {
        var n = active.filter(function (r) { return r.sev === k; }).length, s = h("span"), i = h("i"); i.style.background = "var(" + SEV[k][0] + ")";
        s.appendChild(i); s.appendChild(document.createTextNode(L(SEV[k][1]) + " ")); s.appendChild(h("b", "", uneval ? "—" : String(n))); if (uneval || !n) s.style.opacity = "0.45"; legend.appendChild(s);
      });

      /* plan */
      list.textContent = "";
      if (!touched && gs.length && !Object.keys(openSet).length) openSet[gs[0].pkg] = true;
      gs.forEach(function (g) {
        var at = g.pkg.lastIndexOf("@"), name = at > 0 ? g.pkg.slice(0, at) : g.pkg, ver = at > 0 ? g.pkg.slice(at) : "";
        var fixes = g.items.map(function (r) { return r.fixed; }).filter(function (f) { return /^v?\d/.test(f); });
        var target = fixes.length ? fixes.sort(cmpVer).pop() : null;
        var wk = Object.keys(RANK).filter(function (k) { return RANK[k] === g.worst; })[0] || "LOW";
        var grp = h("div", "fx-group" + (openSet[g.pkg] ? " open" : ""));
        var head = h("button", "fx-g-head"); head.type = "button"; head.setAttribute("aria-expanded", openSet[g.pkg] ? "true" : "false");
        var dot = h("span", "fx-dot"); dot.style.setProperty("--sc", "var(" + SEV[wk][0] + ")");
        var nm = h("span", "fx-name", name); nm.appendChild(h("small", "", ver));
        var cnt = h("span", "fx-count", g.items.length === 1 ? L("adv1") : L("advN", { n: g.items.length }));
        var mini = h("span", "fx-mini");
        Object.keys(RANK).forEach(function (k) { if (g.counts[k]) { var i = h("i"); i.style.flexGrow = g.counts[k]; i.style.background = "var(" + SEV[k][0] + ")"; mini.appendChild(i); } });
        var fx = h("span", "fx-fix"); if (target) { fx.appendChild(document.createTextNode(L("upgradeTo") + " ")); fx.appendChild(h("code", "", target)); } else fx.textContent = L("noFix");
        head.appendChild(dot); head.appendChild(nm); head.appendChild(cnt); head.appendChild(mini); head.appendChild(fx); head.insertAdjacentHTML("beforeend", CHEV);
        var body = h("div", "fx-g-body"), inner = h("div", "fx-g-inner");
        g.items.forEach(function (r) {
          var row = h("div", "fx-adv"), a = h("a", "", r.cve); if (r.href) { a.href = r.href; a.target = "_blank"; a.rel = "noopener"; }
          var code = h("code"); code.appendChild(a);
          row.appendChild(code); row.appendChild(h("span", "sev-" + r.sev, r.sev));
          row.appendChild(h("span", "muted", /^v?\d/.test(r.fixed) ? L("fixedIn", { v: r.fixed }) : L("noFix")));
          row.appendChild(r.kev ? h("span", "tag-kev", "24h Art.14") : h("span"));
          inner.appendChild(row);
        });
        body.appendChild(inner); grp.appendChild(head); grp.appendChild(body); list.appendChild(grp);
        head.addEventListener("click", function () {
          var o = !grp.classList.contains("open"); grp.classList.toggle("open", o); head.setAttribute("aria-expanded", o ? "true" : "false");
          touched = true; if (o) openSet[g.pkg] = true; else delete openSet[g.pkg];
        });
      });
      setMode(mode);
    }
    var tm = 0;
    function schedule() { clearTimeout(tm); tm = setTimeout(render, 20); }  // timer, not rAF: rAF is paused in background tabs
    if (hashEl) new MutationObserver(function () { var v = hashEl.textContent; if (v !== lastHash) { lastHash = v; openSet = {}; touched = false; } }).observe(hashEl, { childList: true, characterData: true, subtree: true });
    new MutationObserver(schedule).observe(tbody, { childList: true });
    rerender.push(render);
    render();
  });

  /* ---------- 6. Raw table: severity chips + search (for "All advisories") ---------- */
  safe(function () {
    var tbody = $("#vulnTableBody"), card = tbody && tbody.closest(".table-card"); if (!card) return;
    var head = $(".table-head-bar", card), bar = h("div", "fx-filters"), active = "ALL", query = "";
    var defs = [["ALL", "all"], ["CRITICAL", "sevCritical"], ["HIGH", "sevHigh"], ["MEDIUM", "sevMedium"], ["LOW", "sevLow"], ["KEV", null]];
    defs.forEach(function (d) { var b = h("button", "fx-chip" + (d[0] === "ALL" ? " on" : "")); b.type = "button"; b.setAttribute("data-f", d[0]); b.appendChild(document.createTextNode(d[1] ? L(d[1]) : "KEV")); b.appendChild(document.createTextNode(" ")); b.appendChild(h("b", "", "0")); bar.appendChild(b); });
    var search = h("input", "input fx-search"); search.type = "search"; bar.appendChild(search);
    head.insertAdjacentElement("afterend", bar);
    function labels() { defs.forEach(function (d, i) { if (d[1]) bar.children[i].firstChild.nodeValue = L(d[1]); }); search.placeholder = search.title = L("search"); }
    var busy = false;
    function rowSev(r) { var s = r.querySelector('[class^="sev-"],[class*=" sev-"]'); return s ? s.textContent.trim().toUpperCase() : ""; }
    function apply() {
      if (busy) return; busy = true;
      var rows = $$("tr", tbody).filter(function (r) { return !r.classList.contains("fx-empty") && r.children.length > 2; });
      var counts = { ALL: rows.length, CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, KEV: 0 }, shown = 0;
      rows.forEach(function (r) {
        var s = rowSev(r), kev = !!r.querySelector(".tag-kev"); if (counts[s] !== undefined) counts[s]++; if (kev) counts.KEV++;
        var vis = (active === "ALL" || (active === "KEV" ? kev : s === active)) && (!query || r.textContent.toLowerCase().indexOf(query) !== -1);
        r.style.display = vis ? "" : "none"; if (vis) shown++;
      });
      $$(".fx-chip", bar).forEach(function (c) { c.lastElementChild.textContent = counts[c.getAttribute("data-f")]; });
      var old = $(".fx-empty", tbody); if (old) old.remove();
      if (rows.length && !shown) { var tr = h("tr", "fx-empty"), td = h("td", "", L("none")); td.colSpan = 7; tr.appendChild(td); tbody.appendChild(tr); }
      bar.style.display = rows.length ? "" : "none";
      setTimeout(function () { busy = false; }, 0);
    }
    bar.addEventListener("click", function (e) { var b = e.target.closest(".fx-chip"); if (!b) return; active = b.getAttribute("data-f"); $$(".fx-chip", bar).forEach(function (c) { c.classList.toggle("on", c === b); }); apply(); });
    search.addEventListener("input", function () { query = search.value.trim().toLowerCase(); apply(); });
    new MutationObserver(function () { if (!busy) apply(); }).observe(tbody, { childList: true });
    rerender.push(function () { labels(); apply(); });
    labels(); apply();
  });

  /* ---------- 7. Bring results into view when a scan finishes ---------- */
  safe(function () {
    var res = $("#scanResults"); if (!res || !window.MutationObserver) return;
    var wasHidden = res.classList.contains("hidden");
    new MutationObserver(function () {
      var hidden = res.classList.contains("hidden");
      if (wasHidden && !hidden) setTimeout(function () { window.scrollTo({ top: res.getBoundingClientRect().top + window.scrollY - 80, behavior: reduce ? "auto" : "smooth" }); }, 160);
      wasHidden = hidden;
    }).observe(res, { attributes: true, attributeFilter: ["class"] });
  });

  /* ---------- language switch: rebuild what this file owns ---------- */
  safe(function () {
    var syncLang = function () { applyLabels(); rerender.forEach(function (f) { safe(f); }); };
    applyLabels();
    document.addEventListener("DOMContentLoaded", function () { setTimeout(syncLang, 0); });
    if (window.MutationObserver && document.documentElement) {
      new MutationObserver(function () { syncLang(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    }
    var s = $("#langSelect"); if (!s) return;
    s.addEventListener("change", function () { setTimeout(syncLang, 60); });
  });
})();
