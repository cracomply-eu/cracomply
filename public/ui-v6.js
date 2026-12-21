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
      all: "All", search: "Filter package or CVE…", none: "No findings match this filter.",
      vizCovTitle: "Scan coverage", vizCovEval: "{e}/{t} pinned evaluated", vizSevTitle: "Vulnerability risk mix", vizSevClean: "0 findings (clean)", vizSevUneval: "Not evaluated", vizLicTitle: "License profile", vizLicPerm: "Permissive", vizLicCopy: "Copyleft", vizLicUnk: "Review/Unknown",
      chkTitle: "Annex I Readiness Progress", chkSub: "{d} of {t} requirements marked complete",
      gFilterAll: "All", gTopicAll: "All topics", gTopicAnnex: "Annex V & VII", gTopicStack: "Frameworks & Stacks", gTopicSme: "SME & Art. 14", gSearch: "Search guides (e.g. Next.js, Annex VII, Spain)…", gCount: "Showing {n} of {t} guides",
      docPreviewBadge: "EU Declaration of Conformity · Annex V · Preview", copyBtn: "Copy preview", copiedBtn: "Copied!",
      sessSave: "Save progress (.json)", sessLoad: "Restore progress", sessSaved: "Session file downloaded.", sessLoaded: "Progress restored ({n} items). Reloading…", sessBad: "Invalid CRAComply session file. Existing data kept intact.",
      cmdTrigger: "Quick search…", cmdPlaceholder: "Jump to tool, guide, action, or language…", cmdEmpty: "No matching commands or guides.", cmdSecNav: "Workspace & Tools", cmdSecAct: "Quick Actions", cmdSecGuides: "EU CRA Guides (31)",
      cmdActDemo: "Run npm Demo Scan", cmdActPriv: "Toggle Strictly Local Mode", cmdActTheme: "Toggle Light / Dark Theme",
      rmTitle: "CRA Readiness Pipeline", rmStep1: "1. Scope & Class", rmStep2: "2. SBOM & KEV", rmStep3: "3. Annex I Checklist", rmStep4: "4. Annex V / VII", rmDone: "Ready", rmInProg: "In progress", rmPending: "Pending", rmOffline: "Local only",
      archTitle: "Zero-Upload Privacy Architecture", archSub: "How your dependency manifests are processed locally in your browser", archN1: "Your Manifest / SBOM", archN1s: "10 formats · Lockfiles", archN2: "Local Browser Engine", archN2s: "SHA-256 · CycloneDX 1.6 · Licenses", archN3: "Optional OSV.dev Lookup", archN3s: "Pinned IDs only · 0 calls in Local Mode",
      delivTitle: "Inside the €39 Pro Compliance Kit", delivSub: "Real offline deliverables generated locally — zero subscriptions, zero cloud lock-in",
      deliv1t: "Annex VII Word Dossier (.docx)", deliv1s: "Structured EU technical documentation with TOC, risk matrix & legal notice",
      deliv2t: "4-Sheet Compliance Excel (.xlsx)", deliv2s: "Requirements, remediation tasks, suppliers & governance decisions",
      deliv3t: "OpenVEX v0.2 & CycloneDX 1.6", deliv3s: "Evidence-backed vulnerability statements & machine-readable SBOMs",
      deliv4t: "Offline App + CI/CD CLI", deliv4s: "file:// multi-project workstation + local-first Python CLI & GitHub Action",
      delivBtn: "Explore Interactive Pro Demo",
      execKev: "Tracked CISA KEV", execFmt: "Manifest Formats", execLang: "EU Languages", execGuides: "CRA Guides",
      a14Title: "Article 14 ENISA Deadline Calculator", a14Sub: "Compute exact 24h, 72h & 14-day statutory notification windows from discovery time", a14Lbl: "Vulnerability discovery time", a14S1: "24h Early Warning", a14S2: "72h Full Notification", a14S3: "14d Final Report", a14Copy: "Copy timeline", a14Copied: "Incident timeline copied!", a14Note: "Reference calculator (Art. 14 Reg. (EU) 2024/2847). Official ENISA/CSIRT filing remains the manufacturer's responsibility.",
      f64Title: "Article 64 Statutory Fine Cap Reference", f64Sub: "Maximum statutory administrative fines under Regulation (EU) 2024/2847", f64Lbl: "Annual worldwide turnover (€)", f64T1: "Essential Req. & Art. 13–14 (2.5% / €15M)", f64T2: "Other CRA Obligations (2% / €10M)", f64T3: "Incorrect Info to Authorities (1% / €5M)", f64Note: "Statutory maximums; EU authorities apply proportionality for SMEs/micro-enterprises. Not legal advice.",
      copyExecBtn: "Copy executive summary", copyExecOk: "Executive summary copied!" },
    es: { kevTitle: "Vulnerabilidades explotadas recientes", kevTracked: "en seguimiento", fmtLine: "Compatible con archivos de bloqueo de npm, PyPI, Go, Rust, PHP, Java y Ruby · CycloneDX · SPDX", viewAll: "Ver todo", howTitle: "Cómo funciona", today: "hoy", dAgo: "hace {n} d", ransom: "Ransomware", kevOffline: "Feed KEV no disponible sin conexión.",
      planTitle: "Plan de corrección", planSub: "Ordenado por riesgo · objetivo: la versión corregida más alta", byPkg: "Por paquete", allAdv: "Todos los avisos", upgradeTo: "Actualizar a", adv1: "1 aviso", advN: "{n} avisos", fixedIn: "Corregido en {v}", noFix: "Sin corrección publicada",
      vGood: "Saludable", vAttn: "Requiere atención", vCrit: "En riesgo", vUneval: "No evaluado", vPartial: "Cobertura parcial", vSum: "<b>{v}</b> avisos en <b>{p}</b> de {d} paquetes · <b>{ch}</b> críticos/altos · <b>{k}</b> explotados activamente", vNone: "Sin vulnerabilidades conocidas en {d} paquetes.", vOfflineSum: "Inventario analizado ({d} paquetes). Consulta OSV.dev y KEV omitida en modo solo local.", vFailSum: "Inventario analizado ({d} paquetes). Consulta de vulnerabilidades fallida — puntuación no disponible.", vPartSum: "Inventario analizado ({d} paquetes). Cobertura OSV/KEV parcial ({v} avisos vistos) — puntuación no disponible.",
      sevCritical: "Crítica", sevHigh: "Alta", sevMedium: "Media", sevLow: "Baja", gMonitor: "Vigilar", gAssess: "Evaluar", gDocument: "Documentar", gLearn: "Aprender", localData: "Datos locales",
      all: "Todo", search: "Filtrar paquete o CVE…", none: "Ningún hallazgo coincide con el filtro.",
      vizCovTitle: "Cobertura del escaneo", vizCovEval: "{e}/{t} versiones fijadas", vizSevTitle: "Distribución de riesgo", vizSevClean: "0 hallazgos (limpio)", vizSevUneval: "Sin evaluar", vizLicTitle: "Perfil de licencias", vizLicPerm: "Permisivas", vizLicCopy: "Copyleft", vizLicUnk: "Revisar/Desconoc.",
      chkTitle: "Progreso de preparación Anexo I", chkSub: "{d} de {t} requisitos marcados como completos",
      gFilterAll: "Todas", gTopicAll: "Todos los temas", gTopicAnnex: "Anexo V y VII", gTopicStack: "Frameworks y Stacks", gTopicSme: "Pymes y Art. 14", gSearch: "Buscar guías (ej. Next.js, Anexo VII, España)…", gCount: "Mostrando {n} de {t} guías",
      docPreviewBadge: "Declaración UE de Conformidad · Anexo V · Vista previa", copyBtn: "Copiar vista previa", copiedBtn: "¡Copiado!",
      sessSave: "Guardar progreso (.json)", sessLoad: "Cargar progreso", sessSaved: "Archivo de sesión descargado.", sessLoaded: "Progreso restaurado ({n} elementos). Recargando…", sessBad: "Archivo de sesión no válido. Tus datos actuales se mantienen intactos.",
      cmdTrigger: "Búsqueda rápida…", cmdPlaceholder: "Ir a herramienta, guía, acción o idioma…", cmdEmpty: "No hay comandos ni guías que coincidan.", cmdSecNav: "Espacio y Herramientas", cmdSecAct: "Acciones rápidas", cmdSecGuides: "Guías CRA UE (31)",
      cmdActDemo: "Ejecutar Demo npm", cmdActPriv: "Alternar Modo Solo Local", cmdActTheme: "Cambiar tema Claro / Oscuro",
      rmTitle: "Ruta de preparación CRA", rmStep1: "1. Alcance y Clase", rmStep2: "2. SBOM y KEV", rmStep3: "3. Checklist Anexo I", rmStep4: "4. Expediente V / VII", rmDone: "Listo", rmInProg: "En curso", rmPending: "Pendiente", rmOffline: "Solo local",
      archTitle: "Arquitectura de privacidad sin subidas", archSub: "Cómo se procesan tus manifiestos localmente en el navegador", archN1: "Tu Manifiesto / SBOM", archN1s: "10 formatos · Lockfiles", archN2: "Motor local en navegador", archN2s: "SHA-256 · CycloneDX 1.6 · Licencias", archN3: "Consulta OSV.dev opcional", archN3s: "Solo IDs fijados · 0 envíos en Solo Local",
      delivTitle: "Qué incluye el Kit Pro de 39 €", delivSub: "Entregables offline reales generados en local — sin suscripciones ni dependencia en la nube",
      deliv1t: "Expediente Word Anexo VII (.docx)", deliv1s: "Documentación técnica UE estructurada con índice, riesgos y aviso legal",
      deliv2t: "Excel de cumplimiento 4 hojas (.xlsx)", deliv2s: "Requisitos, tareas de corrección, proveedores y registro de decisiones",
      deliv3t: "OpenVEX v0.2 y CycloneDX 1.6", deliv3s: "Declaraciones de vulnerabilidad con evidencia y SBOM legible por máquina",
      deliv4t: "App Offline + CLI CI/CD", deliv4s: "Estación multiproyecto file:// + CLI Python local-first y GitHub Action",
      delivBtn: "Explorar Demo Interactiva Pro",
      execKev: "KEV CISA en seguimiento", execFmt: "Formatos soportados", execLang: "Idiomas UE", execGuides: "Guías CRA",
      a14Title: "Calculadora de plazos Artículo 14 ENISA", a14Sub: "Calcula los plazos exactos de 24 h, 72 h y 14 días desde la detección", a14Lbl: "Fecha/hora de detección", a14S1: "Alerta temprana 24 h", a14S2: "Notificación 72 h", a14S3: "Informe final 14 días", a14Copy: "Copiar cronología", a14Copied: "¡Cronología copiada!", a14Note: "Calculadora orientativa (Art. 14 Reg. UE 2024/2847). La notificación oficial a ENISA/CSIRT corresponde al fabricante.",
      f64Title: "Referencia de topes sancionadores Art. 64", f64Sub: "Límites máximos legales del Reglamento (UE) 2024/2847 según facturación", f64Lbl: "Facturación global anual (€)", f64T1: "Requisitos esenciales y Art. 13–14 (2,5 % / 15 M€)", f64T2: "Otras obligaciones CRA (2 % / 10 M€)", f64T3: "Información inexacta a autoridades (1 % / 5 M€)", f64Note: "Topes máximos legales; las autoridades aplican proporcionalidad en pymes y microempresas. No es asesoramiento legal.",
      copyExecBtn: "Copiar resumen ejecutivo", copyExecOk: "¡Resumen ejecutivo copiado!" },
    de: { kevTitle: "Neu ausgenutzte Schwachstellen", kevTracked: "erfasst", fmtLine: "Unterstützt Lockfiles für npm, PyPI, Go, Rust, PHP, Java und Ruby · CycloneDX · SPDX", viewAll: "Alle anzeigen", howTitle: "So funktioniert's", today: "heute", dAgo: "vor {n} T.", ransom: "Ransomware", kevOffline: "KEV-Feed offline nicht verfügbar.",
      planTitle: "Behebungsplan", planSub: "Nach Risiko sortiert · Ziel: höchste behobene Version", byPkg: "Nach Paket", allAdv: "Alle Meldungen", upgradeTo: "Aktualisieren auf", adv1: "1 Meldung", advN: "{n} Meldungen", fixedIn: "Behoben in {v}", noFix: "Kein Fix veröffentlicht",
      vGood: "Unbedenklich", vAttn: "Handlungsbedarf", vCrit: "Gefährdet", vUneval: "Nicht geprüft", vPartial: "Teilweise Abdeckung", vSum: "<b>{v}</b> Meldungen in <b>{p}</b> von {d} Paketen · <b>{ch}</b> kritisch/hoch · <b>{k}</b> aktiv ausgenutzt", vNone: "Keine bekannten Schwachstellen in {d} Paketen.", vOfflineSum: "Inventar erfasst ({d} Pakete). OSV.dev- & KEV-Abfrage im Nur-Lokal-Modus ausgelassen.", vFailSum: "Inventar erfasst ({d} Pakete). Schwachstellenabfrage fehlgeschlagen — Wert nicht verfügbar.", vPartSum: "Inventar erfasst ({d} Pakete). Teilweise OSV/KEV-Abdeckung ({v} Meldungen) — Wert nicht verfügbar.",
      sevCritical: "Kritisch", sevHigh: "Hoch", sevMedium: "Mittel", sevLow: "Niedrig", gMonitor: "Überwachen", gAssess: "Bewerten", gDocument: "Dokumentieren", gLearn: "Lernen", localData: "Lokale Daten",
      all: "Alle", search: "Paket oder CVE filtern…", none: "Keine Treffer für diesen Filter.",
      vizCovTitle: "Scan-Abdeckung", vizCovEval: "{e}/{t} fixiert geprüft", vizSevTitle: "Risikoverteilung", vizSevClean: "0 Funde (sauber)", vizSevUneval: "Nicht geprüft", vizLicTitle: "Lizenzprofil", vizLicPerm: "Permissiv", vizLicCopy: "Copyleft", vizLicUnk: "Prüfen/Unbek.",
      chkTitle: "Anhang-I-Fortschritt", chkSub: "{d} von {t} Anforderungen als erledigt markiert",
      gFilterAll: "Alle", gTopicAll: "Alle Themen", gTopicAnnex: "Anhang V & VII", gTopicStack: "Frameworks & Stacks", gTopicSme: "KMU & Art. 14", gSearch: "Leitfäden suchen (z. B. Next.js, Anhang VII)…", gCount: "{n} von {t} Leitfäden angezeigt",
      docPreviewBadge: "EU-Konformitätserklärung · Anhang V · Vorschau", copyBtn: "Vorschau kopieren", copiedBtn: "Kopiert!",
      sessSave: "Fortschritt speichern (.json)", sessLoad: "Fortschritt laden", sessSaved: "Sitzungsdatei heruntergeladen.", sessLoaded: "Fortschritt wiederhergestellt ({n} Einträge). Lädt neu…", sessBad: "Ungültige Sitzungsdatei. Bestehende Daten bleiben unverändert.",
      cmdTrigger: "Schnellsuche…", cmdPlaceholder: "Zu Tool, Leitfaden, Aktion oder Sprache springen…", cmdEmpty: "Keine passenden Befehle oder Leitfäden.", cmdSecNav: "Arbeitsbereich & Tools", cmdSecAct: "Schnellaktionen", cmdSecGuides: "EU-CRA-Leitfäden (31)",
      cmdActDemo: "npm-Demo-Scan starten", cmdActPriv: "Nur-Lokal-Modus umschalten", cmdActTheme: "Hell / Dunkel umschalten",
      rmTitle: "CRA-Vorbereitungspfad", rmStep1: "1. Klasse & Umfang", rmStep2: "2. SBOM & KEV", rmStep3: "3. Anhang I Checkliste", rmStep4: "4. Anhang V / VII", rmDone: "Bereit", rmInProg: "In Arbeit", rmPending: "Ausstehend", rmOffline: "Nur lokal",
      archTitle: "Zero-Upload-Datenschutzarchitektur", archSub: "Wie Ihre Manifeste lokal im Browser verarbeitet werden", archN1: "Ihr Manifest / SBOM", archN1s: "10 Formate · Lockfiles", archN2: "Lokale Browser-Engine", archN2s: "SHA-256 · CycloneDX 1.6 · Lizenzen", archN3: "Optionale OSV.dev-Abfrage", archN3s: "Nur fixierte IDs · 0 Requests lokal",
      delivTitle: "Inhalt des 39-€-Pro-Compliance-Kits", delivSub: "Echte Offline-Dokumente lokal erstellt — kein Abo, keine Cloud-Bindung",
      deliv1t: "Anhang-VII-Word-Dossier (.docx)", deliv1s: "Strukturierte EU-Dokumentation mit Inhaltsverzeichnis & Risikomatrix",
      deliv2t: "4-Blatt-Compliance-Excel (.xlsx)", deliv2s: "Anforderungen, Maßnahmen, Lieferanten & Entscheidungen",
      deliv3t: "OpenVEX v0.2 & CycloneDX 1.6", deliv3s: "Nachweisbasierte Bewertungen & maschinenlesbare SBOMs",
      deliv4t: "Offline-App + CI/CD-CLI", deliv4s: "file:// Multi-Projekt-Workbench + lokale Python-CLI & GitHub Action",
      delivBtn: "Interaktive Pro-Demo öffnen",
      execKev: "Erfasste CISA KEV", execFmt: "Manifest-Formate", execLang: "EU-Sprachen", execGuides: "CRA-Leitfäden",
      a14Title: "Artikel 14 ENISA-Fristenrechner", a14Sub: "Exakte 24h-, 72h- & 14-Tage-Meldefristen ab Entdeckung berechnen", a14Lbl: "Entdeckungszeitpunkt", a14S1: "24h Frühwarnung", a14S2: "72h Meldung", a14S3: "14-Tage-Abschlussbericht", a14Copy: "Zeitplan kopieren", a14Copied: "Zeitplan kopiert!", a14Note: "Orientierungshilfe (Art. 14 VO (EU) 2024/2847). Offizielle ENISA/CSIRT-Meldung obliegt dem Hersteller.",
      f64Title: "Artikel 64 Bußgeld-Obergrenzen", f64Sub: "Gesetzliche Höchstgrenzen gemäß Verordnung (EU) 2024/2847", f64Lbl: "Weltweiter Jahresumsatz (€)", f64T1: "Wesentliche Anford. & Art. 13–14 (2,5 % / 15 Mio. €)", f64T2: "Sonstige CRA-Pflichten (2 % / 10 Mio. €)", f64T3: "Unrichtige Angaben (1 % / 5 Mio. €)", f64Note: "Gesetzliche Höchstgrenzen; Verhältnismäßigkeit für KMU wird berücksichtigt. Keine Rechtsberatung.",
      copyExecBtn: "Kurzbericht kopieren", copyExecOk: "Kurzbericht kopiert!" },
    fr: { kevTitle: "Vulnérabilités récemment exploitées", kevTracked: "suivies", fmtLine: "Prend en charge les lockfiles npm, PyPI, Go, Rust, PHP, Java et Ruby · CycloneDX · SPDX", viewAll: "Tout voir", howTitle: "Comment ça marche", today: "aujourd'hui", dAgo: "il y a {n} j", ransom: "Ransomware", kevOffline: "Flux KEV indisponible hors ligne.",
      planTitle: "Plan de correction", planSub: "Classé par risque · cible : la version corrigée la plus récente", byPkg: "Par paquet", allAdv: "Tous les avis", upgradeTo: "Passer à", adv1: "1 avis", advN: "{n} avis", fixedIn: "Corrigé en {v}", noFix: "Aucun correctif publié",
      vGood: "Sain", vAttn: "À surveiller", vCrit: "À risque", vUneval: "Non évalué", vPartial: "Couverture partielle", vSum: "<b>{v}</b> avis dans <b>{p}</b> paquets sur {d} · <b>{ch}</b> critiques/élevés · <b>{k}</b> activement exploités", vNone: "Aucune vulnérabilité connue dans {d} paquets.", vOfflineSum: "Inventaire analysé ({d} paquets). Requête OSV.dev et KEV omise en mode strictement local.", vFailSum: "Inventaire analysé ({d} paquets). Échec de la recherche de vulnérabilités — score indisponible.", vPartSum: "Inventaire analysé ({d} paquets). Couverture OSV/KEV partielle ({v} avis vus) — score indisponible.",
      sevCritical: "Critique", sevHigh: "Élevée", sevMedium: "Moyenne", sevLow: "Faible", gMonitor: "Surveiller", gAssess: "Évaluer", gDocument: "Documenter", gLearn: "Apprendre", localData: "Données locales",
      all: "Tout", search: "Filtrer paquet ou CVE…", none: "Aucun résultat pour ce filtre.",
      vizCovTitle: "Couverture du scan", vizCovEval: "{e}/{t} versions figées", vizSevTitle: "Répartition des risques", vizSevClean: "0 alerte (propre)", vizSevUneval: "Non évalué", vizLicTitle: "Profil de licences", vizLicPerm: "Permissives", vizLicCopy: "Copyleft", vizLicUnk: "À vérifier",
      chkTitle: "Progression Annexe I", chkSub: "{d} sur {t} exigences marquées complètes",
      gFilterAll: "Tous", gTopicAll: "Tous les thèmes", gTopicAnnex: "Annexe V & VII", gTopicStack: "Frameworks & Stacks", gTopicSme: "PME & Art. 14", gSearch: "Rechercher un guide (ex. Next.js, Annexe VII)…", gCount: "{n} sur {t} guides affichés",
      docPreviewBadge: "Déclaration UE de Conformité · Annexe V · Aperçu", copyBtn: "Copier l'aperçu", copiedBtn: "Copié !",
      sessSave: "Sauvegarder (.json)", sessLoad: "Restaurer session", sessSaved: "Fichier de session téléchargé.", sessLoaded: "Progression restaurée ({n} éléments). Rechargement…", sessBad: "Fichier de session invalide. Vos données actuelles sont intactes.",
      cmdTrigger: "Recherche rapide…", cmdPlaceholder: "Aller à un outil, guide, action ou langue…", cmdEmpty: "Aucune commande ou guide correspondant.", cmdSecNav: "Espace & Outils", cmdSecAct: "Actions rapides", cmdSecGuides: "Guides CRA UE (31)",
      cmdActDemo: "Lancer la démo npm", cmdActPriv: "Basculer mode Strictement local", cmdActTheme: "Changer thème Clair / Sombre",
      rmTitle: "Parcours de préparation CRA", rmStep1: "1. Portée & Classe", rmStep2: "2. SBOM & KEV", rmStep3: "3. Checklist Annexe I", rmStep4: "4. Dossier V / VII", rmDone: "Prêt", rmInProg: "En cours", rmPending: "En attente", rmOffline: "Local seul",
      archTitle: "Architecture de confidentialité zéro envoi", archSub: "Traitement local de vos manifestes dans le navigateur", archN1: "Votre Manifeste / SBOM", archN1s: "10 formats · Lockfiles", archN2: "Moteur local navigateur", archN2s: "SHA-256 · CycloneDX 1.6 · Licences", archN3: "Requête OSV.dev optionnelle", archN3s: "IDs figés seuls · 0 envoi en local",
      delivTitle: "Contenu du Kit Pro à 39 €", delivSub: "Livrables hors ligne générés localement — sans abonnement ni cloud",
      deliv1t: "Dossier Word Annexe VII (.docx)", deliv1s: "Documentation technique UE structurée avec sommaire & risques",
      deliv2t: "Excel Conformité 4 feuilles (.xlsx)", deliv2s: "Exigences, actions correctives, fournisseurs & décisions",
      deliv3t: "OpenVEX v0.2 & CycloneDX 1.6", deliv3s: "Attestations de vulnérabilité étayées & SBOM standard",
      deliv4t: "App Offline + CLI CI/CD", deliv4s: "Poste multi-projets file:// + CLI Python locale & GitHub Action",
      delivBtn: "Explorer la Démo Interactive Pro",
      execKev: "CISA KEV suivis", execFmt: "Formats supportés", execLang: "Langues UE", execGuides: "Guides CRA",
      a14Title: "Calculateur de délais Article 14 ENISA", a14Sub: "Calculez les échéances exactes 24 h, 72 h et 14 jours dès la détection", a14Lbl: "Date/heure de détection", a14S1: "Alerte précoce 24 h", a14S2: "Notification 72 h", a14S3: "Rapport final 14 jours", a14Copy: "Copier le calendrier", a14Copied: "Calendrier copié !", a14Note: "Outil indicatif (Art. 14 Règl. UE 2024/2847). La déclaration officielle ENISA/CSIRT incombe au fabricant.",
      f64Title: "Plafonds de sanctions Article 64", f64Sub: "Plafonds légaux du Règlement (UE) 2024/2847 selon le chiffre d'affaires", f64Lbl: "Chiffre d'affaires mondial annuel (€)", f64T1: "Exigences essentielles & Art. 13–14 (2,5 % / 15 M€)", f64T2: "Autres obligations CRA (2 % / 10 M€)", f64T3: "Infos inexactes aux autorités (1 % / 5 M€)", f64Note: "Plafonds légaux ; proportionnalité appliquée aux PME/microentreprises. Ceci n'est pas un avis juridique.",
      copyExecBtn: "Copier résumé exécutif", copyExecOk: "Résumé exécutif copié !" },
    it: { kevTitle: "Vulnerabilità sfruttate di recente", kevTracked: "monitorate", fmtLine: "Supporta lockfile npm, PyPI, Go, Rust, PHP, Java e Ruby · CycloneDX · SPDX", viewAll: "Vedi tutto", howTitle: "Come funziona", today: "oggi", dAgo: "{n} g fa", ransom: "Ransomware", kevOffline: "Feed KEV non disponibile offline.",
      planTitle: "Piano di correzione", planSub: "Ordinato per rischio · obiettivo: la versione corretta più alta", byPkg: "Per pacchetto", allAdv: "Tutti gli avvisi", upgradeTo: "Aggiorna a", adv1: "1 avviso", advN: "{n} avvisi", fixedIn: "Corretto in {v}", noFix: "Nessuna correzione pubblicata",
      vGood: "Sano", vAttn: "Richiede attenzione", vCrit: "A rischio", vUneval: "Non valutato", vPartial: "Copertura parziale", vSum: "<b>{v}</b> avvisi in <b>{p}</b> di {d} pacchetti · <b>{ch}</b> critici/alti · <b>{k}</b> sfruttati attivamente", vNone: "Nessuna vulnerabilità nota in {d} pacchetti.", vOfflineSum: "Inventario analizzato ({d} pacchetti). Ricerca OSV.dev e KEV omessa in modalità solo locale.", vFailSum: "Inventario analizzato ({d} pacchetti). Ricerca vulnerabilità fallita — punteggio non disponibile.", vPartSum: "Inventario analizzato ({d} pacchetti). Copertura OSV/KEV parziale ({v} avvisi) — punteggio non disponibile.",
      sevCritical: "Critica", sevHigh: "Alta", sevMedium: "Media", sevLow: "Bassa", gMonitor: "Monitorare", gAssess: "Valutare", gDocument: "Documentare", gLearn: "Imparare", localData: "Dati locali",
      all: "Tutti", search: "Filtra pacchetto o CVE…", none: "Nessun risultato per questo filtro.",
      vizCovTitle: "Copertura scansione", vizCovEval: "{e}/{t} versioni fissate", vizSevTitle: "Distribuzione rischi", vizSevClean: "0 avvisi (pulito)", vizSevUneval: "Non valutato", vizLicTitle: "Profilo licenze", vizLicPerm: "Permissive", vizLicCopy: "Copyleft", vizLicUnk: "Da verificare",
      chkTitle: "Avanzamento Allegato I", chkSub: "{d} di {t} requisiti completati",
      gFilterAll: "Tutte", gTopicAll: "Tutti i temi", gTopicAnnex: "Allegato V & VII", gTopicStack: "Framework & Stack", gTopicSme: "PMI & Art. 14", gSearch: "Cerca guide (es. Next.js, Allegato VII)…", gCount: "Mostrate {n} di {t} guide",
      docPreviewBadge: "Dichiarazione UE di Conformità · Allegato V · Anteprima", copyBtn: "Copia anteprima", copiedBtn: "Copiato!",
      sessSave: "Salva progressi (.json)", sessLoad: "Ripristina progressi", sessSaved: "File di sessione scaricato.", sessLoaded: "Progressi ripristinati ({n} elementi). Ricaricamento…", sessBad: "File di sessione non valido. I dati esistenti restano intatti.",
      cmdTrigger: "Ricerca rapida…", cmdPlaceholder: "Vai a strumento, guida, azione o lingua…", cmdEmpty: "Nessun comando o guida corrispondente.", cmdSecNav: "Area di lavoro & Strumenti", cmdSecAct: "Azioni rapide", cmdSecGuides: "Guide CRA UE (31)",
      cmdActDemo: "Avvia Demo npm", cmdActPriv: "Attiva/Disattiva Solo Locale", cmdActTheme: "Cambia tema Chiaro / Scuro",
      rmTitle: "Percorso di preparazione CRA", rmStep1: "1. Classe & Ambito", rmStep2: "2. SBOM & KEV", rmStep3: "3. Checklist Allegato I", rmStep4: "4. Fascicolo V / VII", rmDone: "Pronto", rmInProg: "In corso", rmPending: "In attesa", rmOffline: "Solo locale",
      archTitle: "Architettura privacy zero-upload", archSub: "Come i tuoi manifest vengono elaborati localmente nel browser", archN1: "Tuo Manifest / SBOM", archN1s: "10 formati · Lockfile", archN2: "Motore locale browser", archN2s: "SHA-256 · CycloneDX 1.6 · Licenze", archN3: "Query OSV.dev opzionale", archN3s: "Solo ID fissati · 0 invii in locale",
      delivTitle: "Contenuto del Kit Pro da 39 €", delivSub: "Documenti offline reali generati in locale — nessun abbonamento",
      deliv1t: "Fascicolo Word Allegato VII (.docx)", deliv1s: "Documentazione tecnica UE strutturata con indice e rischi",
      deliv2t: "Excel Conformità 4 fogli (.xlsx)", deliv2s: "Requisiti, attività di correzione, fornitori e decisioni",
      deliv3t: "OpenVEX v0.2 & CycloneDX 1.6", deliv3s: "Dichiarazioni di vulnerabilità con evidenze e SBOM standard",
      deliv4t: "App Offline + CLI CI/CD", deliv4s: "Workstation multi-progetto file:// + CLI Python locale e GitHub Action",
      delivBtn: "Esplora Demo Interattiva Pro",
      execKev: "CISA KEV monitorati", execFmt: "Formati supportati", execLang: "Lingue UE", execGuides: "Guide CRA",
      a14Title: "Calcolatore scadenze Articolo 14 ENISA", a14Sub: "Calcola le scadenze esatte di 24 h, 72 h e 14 giorni dalla scoperta", a14Lbl: "Data/ora di scoperta", a14S1: "Preavviso 24 h", a14S2: "Notifica 72 h", a14S3: "Report finale 14 giorni", a14Copy: "Copia cronologia", a14Copied: "Cronologia copiata!", a14Note: "Calcolatore orientativo (Art. 14 Reg. UE 2024/2847). La notifica ufficiale ENISA/CSIRT spetta al produttore.",
      f64Title: "Massimali sanzioni Articolo 64", f64Sub: "Limiti massimi legali del Regolamento (UE) 2024/2847 per fatturato", f64Lbl: "Fatturato globale annuo (€)", f64T1: "Requisiti essenziali & Art. 13–14 (2,5% / 15 M€)", f64T2: "Altri obblighi CRA (2% / 10 M€)", f64T3: "Info inesatte alle autorità (1% / 5 M€)", f64Note: "Massimali di legge; proporzionalità applicata alle PMI/microimprese. Non è consulenza legale.",
      copyExecBtn: "Copia riepilogo esecutivo", copyExecOk: "Riepilogo esecutivo copiato!" },
    nl: { kevTitle: "Recent misbruikte kwetsbaarheden", kevTracked: "gevolgd", fmtLine: "Ondersteunt lockfiles voor npm, PyPI, Go, Rust, PHP, Java en Ruby · CycloneDX · SPDX", viewAll: "Alles bekijken", howTitle: "Hoe het werkt", today: "vandaag", dAgo: "{n}d geleden", ransom: "Ransomware", kevOffline: "KEV-feed offline niet beschikbaar.",
      planTitle: "Herstelplan", planSub: "Gesorteerd op risico · doel: de hoogste opgeloste versie", byPkg: "Per pakket", allAdv: "Alle meldingen", upgradeTo: "Upgrade naar", adv1: "1 melding", advN: "{n} meldingen", fixedIn: "Opgelost in {v}", noFix: "Geen fix gepubliceerd",
      vGood: "Gezond", vAttn: "Aandacht nodig", vCrit: "Risico", vUneval: "Niet geëvalueerd", vPartial: "Gedeeltelijke dekking", vSum: "<b>{v}</b> meldingen in <b>{p}</b> van {d} pakketten · <b>{ch}</b> kritiek/hoog · <b>{k}</b> actief misbruikt", vNone: "Geen bekende kwetsbaarheden in {d} pakketten.", vOfflineSum: "Inventaris verwerkt ({d} pakketten). OSV.dev- & KEV-controle overgeslagen in alleen-lokaalmodus.", vFailSum: "Inventaris verwerkt ({d} pakketten). Kwetsbaarheidscontrole mislukt — score niet beschikbaar.", vPartSum: "Inventaris verwerkt ({d} pakketten). Gedeeltelijke OSV/KEV-dekking ({v} meldingen) — score niet beschikbaar.",
      sevCritical: "Kritiek", sevHigh: "Hoog", sevMedium: "Gemiddeld", sevLow: "Laag", gMonitor: "Monitoren", gAssess: "Beoordelen", gDocument: "Documenteren", gLearn: "Leren", localData: "Lokale gegevens",
      all: "Alles", search: "Filter pakket of CVE…", none: "Geen resultaten voor dit filter.",
      vizCovTitle: "Scandekking", vizCovEval: "{e}/{t} vastgezet", vizSevTitle: "Risicoverdeling", vizSevClean: "0 meldingen (schoon)", vizSevUneval: "Niet geëvalueerd", vizLicTitle: "Licentieprofiel", vizLicPerm: "Permissief", vizLicCopy: "Copyleft", vizLicUnk: "Controleren",
      chkTitle: "Voortgang Bijlage I", chkSub: "{d} van {t} vereisten afgevinkt",
      gFilterAll: "Alle", gTopicAll: "Alle thema's", gTopicAnnex: "Bijlage V & VII", gTopicStack: "Frameworks & Stacks", gTopicSme: "MKB & Art. 14", gSearch: "Zoek gidsen (bijv. Next.js, Bijlage VII)…", gCount: "{n} van {t} gidsen weergegeven",
      docPreviewBadge: "EU-Conformiteitsverklaring · Bijlage V · Voorbeeld", copyBtn: "Kopieer voorbeeld", copiedBtn: "Gekopieerd!",
      sessSave: "Voortgang opslaan (.json)", sessLoad: "Voortgang laden", sessSaved: "Sessiebestand gedownload.", sessLoaded: "Voortgang hersteld ({n} items). Herladen…", sessBad: "Ongeldig sessiebestand. Bestaande gegevens blijven behouden.",
      cmdTrigger: "Snel zoeken…", cmdPlaceholder: "Ga naar tool, gids, actie of taal…", cmdEmpty: "Geen overeenkomende opdrachten of gidsen.", cmdSecNav: "Werkruimte & Tools", cmdSecAct: "Snelle acties", cmdSecGuides: "EU CRA-gidsen (31)",
      cmdActDemo: "Start npm-demoscan", cmdActPriv: "Alleen-lokaalmodus wisselen", cmdActTheme: "Licht / Donker thema wisselen",
      rmTitle: "CRA-voorbereidingstraject", rmStep1: "1. Klasse & Bereik", rmStep2: "2. SBOM & KEV", rmStep3: "3. Checklist Bijlage I", rmStep4: "4. Dossier V / VII", rmDone: "Gereed", rmInProg: "Bezig", rmPending: "Openstaand", rmOffline: "Alleen lokaal",
      archTitle: "Zero-upload privacy-architectuur", archSub: "Hoe uw manifesten lokaal in de browser worden verwerkt", archN1: "Uw Manifest / SBOM", archN1s: "10 formaten · Lockfiles", archN2: "Lokale browser-engine", archN2s: "SHA-256 · CycloneDX 1.6 · Licenties", archN3: "Optionele OSV.dev-query", archN3s: "Alleen vaste ID's · 0 verzoeken lokaal",
      delivTitle: "Inhoud van de €39 Pro Compliance Kit", delivSub: "Echte offline bestanden lokaal gegenereerd — geen abonnement",
      deliv1t: "Bijlage VII Word-dossier (.docx)", deliv1s: "Gestructureerde EU-documentatie met inhoudsopgave & risico's",
      deliv2t: "4-blads Compliance Excel (.xlsx)", deliv2s: "Vereisten, hersteltaken, leveranciers & beslissingen",
      deliv3t: "OpenVEX v0.2 & CycloneDX 1.6", deliv3s: "Onderbouwde kwetsbaarheidsverklaringen & standaard SBOM",
      deliv4t: "Offline App + CI/CD CLI", deliv4s: "file:// multi-projectwerkplek + lokale Python-CLI & GitHub Action",
      delivBtn: "Interactieve Pro-demo openen",
      execKev: "Gevolgde CISA KEV", execFmt: "Manifestformaten", execLang: "EU-talen", execGuides: "CRA-gidsen",
      a14Title: "Artikel 14 ENISA-termijncalculator", a14Sub: "Bereken exacte 24u-, 72u- en 14-daagse meldingsvensters vanaf ontdekking", a14Lbl: "Ontdekkingstijdstip", a14S1: "24u Vroegtijdige waarschuwing", a14S2: "72u Melding", a14S3: "14d Eindrapport", a14Copy: "Kopieer tijdlijn", a14Copied: "Tijdlijn gekopieerd!", a14Note: "Referentiecalculator (Art. 14 Verordening (EU) 2024/2847). Officiële ENISA/CSIRT-melding blijft verantwoordelijkheid van de fabrikant.",
      f64Title: "Artikel 64 Boeteplafonds", f64Sub: "Wettelijke maximumboetes volgens Verordening (EU) 2024/2847", f64Lbl: "Wereldwijde jaaromzet (€)", f64T1: "Essentiële eisen & Art. 13–14 (2,5% / €15M)", f64T2: "Overige CRA-verplichtingen (2% / €10M)", f64T3: "Onjuiste info aan autoriteiten (1% / €5M)", f64Note: "Wettelijke maxima; proportionaliteit voor MKB/micro-ondernemingen van toepassing. Geen juridisch advies.",
      copyExecBtn: "Kopieer samenvatting", copyExecOk: "Samenvatting gekopieerd!" }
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

  /* ---------- 8. Visual Analytics Strip in Scanner (pure SVG, zero external libs) ---------- */
  safe(function () {
    var results = $("#scanResults"); if (!results) return;
    var strip = h("div", "fx-viz-grid");
    var verdict = $(".verdict", results);
    if (verdict && verdict.nextSibling) results.insertBefore(strip, verdict.nextSibling);
    else results.insertBefore(strip, results.firstChild);

    function makeRing(pct, color, centerText) {
      var r = 24, c = 2 * Math.PI * r, dash = pct != null ? (c * (1 - Math.max(0, Math.min(100, pct)) / 100)).toFixed(1) : c.toFixed(1);
      var svg = '<svg class="fx-donut" viewBox="0 0 60 60" aria-hidden="true">' +
        '<circle class="fx-d-bg" cx="30" cy="30" r="' + r + '"/>' +
        '<circle class="fx-d-fg" cx="30" cy="30" r="' + r + '" style="stroke:' + color + ';stroke-dasharray:' + c.toFixed(1) + ';stroke-dashoffset:' + dash + '"/>' +
        '<text x="30" y="34" text-anchor="middle" class="fx-d-txt">' + centerText + '</text></svg>';
      return svg;
    }

    function drawViz() {
      var scan = window.CRACOMPLY_LAST_SCAN ? window.CRACOMPLY_LAST_SCAN() : null;
      if (!scan) { strip.style.display = "none"; return; }
      strip.style.display = "";
      strip.textContent = "";

      var ev = scan.evaluation || {};
      var evSt = ev.overallStatus || "complete";
      var totalDeps = (scan.inventory && scan.inventory.totalCount) || (scan.deps && scan.deps.length) || 0;
      var evalDeps = (ev.evaluatedCount != null) ? ev.evaluatedCount : (evSt === "complete" ? totalDeps : 0);
      var covPct = totalDeps > 0 ? Math.round((evalDeps / totalDeps) * 100) : 0;
      var covColor = evSt === "complete" ? "var(--c-ok)" : (evSt === "partial" ? "var(--c-med)" : "var(--muted)");

      /* Card 1: Coverage Ring */
      var c1 = h("div", "fx-viz-card fx-viz-ring-card");
      c1.innerHTML = makeRing(evSt === "complete" || evSt === "partial" ? covPct : 0, covColor, evSt === "complete" || evSt === "partial" ? (covPct + "%") : "N/A");
      var m1 = h("div", "fx-viz-meta");
      m1.appendChild(h("div", "fx-viz-k", L("vizCovTitle")));
      m1.appendChild(h("div", "fx-viz-v", L("vizCovEval", { e: evalDeps, t: totalDeps })));
      c1.appendChild(m1);
      strip.appendChild(c1);

      /* Card 2: Vulnerability Risk Mix Bar */
      var c2 = h("div", "fx-viz-card");
      c2.appendChild(h("div", "fx-viz-k", L("vizSevTitle")));
      var finds = Array.isArray(scan.findings) ? scan.findings : [];
      var bar2 = h("div", "fx-hbar"), leg2 = h("div", "fx-hleg");
      if (evSt === "omitted_offline" || evSt === "failed" || evSt === "not_evaluated") {
        var segU = h("i"); segU.style.flexGrow = 1; segU.style.background = "var(--line-2)"; bar2.appendChild(segU);
        leg2.appendChild(h("span", "", L("vizSevUneval")));
      } else if (!finds.length) {
        var segC = h("i"); segC.style.flexGrow = 1; segC.style.background = "var(--c-ok)"; bar2.appendChild(segC);
        leg2.appendChild(h("span", "", L("vizSevClean")));
      } else {
        var cnt = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
        finds.forEach(function (f) { var s = String(f.severity || "MEDIUM").toUpperCase(); if (cnt[s] !== undefined) cnt[s]++; else cnt.MEDIUM++; });
        [["CRITICAL", "--c-crit", "sevCritical"], ["HIGH", "--c-high", "sevHigh"], ["MEDIUM", "--c-med", "sevMedium"], ["LOW", "--c-low", "sevLow"]].forEach(function (it) {
          if (!cnt[it[0]]) return;
          var seg = h("i"); seg.style.flexGrow = cnt[it[0]]; seg.style.background = "var(" + it[1] + ")"; bar2.appendChild(seg);
          var sp = h("span"), dot = h("b"); dot.style.background = "var(" + it[1] + ")"; sp.appendChild(dot); sp.appendChild(document.createTextNode(L(it[2]) + " " + cnt[it[0]])); leg2.appendChild(sp);
        });
      }
      c2.appendChild(bar2); c2.appendChild(leg2);
      strip.appendChild(c2);

      /* Card 3: License Profile Bar */
      var c3 = h("div", "fx-viz-card");
      c3.appendChild(h("div", "fx-viz-k", L("vizLicTitle")));
      var perm = 0, copy = 0, unk = 0;
      (scan.deps || []).forEach(function (d) {
        var lic = String(d.license || "").toUpperCase();
        if (!lic || lic === "UNKNOWN" || lic === "NOASSERTION") unk++;
        else if (/GPL|AGPL|LGPL|MPL|SSPL|EUPL|CDDL/.test(lic)) copy++;
        else perm++;
      });
      var bar3 = h("div", "fx-hbar"), leg3 = h("div", "fx-hleg");
      [[perm, "--c-ok", "vizLicPerm"], [copy, "--c-high", "vizLicCopy"], [unk, "--c-med", "vizLicUnk"]].forEach(function (it) {
        if (!it[0]) return;
        var seg = h("i"); seg.style.flexGrow = it[0]; seg.style.background = "var(" + it[1] + ")"; bar3.appendChild(seg);
        var sp = h("span"), dot = h("b"); dot.style.background = "var(" + it[1] + ")"; sp.appendChild(dot); sp.appendChild(document.createTextNode(L(it[2]) + " " + it[0])); leg3.appendChild(sp);
      });
      if (!perm && !copy && !unk) { var s0 = h("i"); s0.style.flexGrow = 1; s0.style.background = "var(--line-2)"; bar3.appendChild(s0); }
      c3.appendChild(bar3); c3.appendChild(leg3);
      strip.appendChild(c3);
    }

    var vizTm = 0;
    function scheduleViz() { clearTimeout(vizTm); vizTm = setTimeout(drawViz, 40); }
    window.addEventListener("cracomply:scan-updated", scheduleViz);
    var vHash = $("#scannedFileHash"), vBody = $("#vulnTableBody");
    if (vHash && window.MutationObserver) new MutationObserver(scheduleViz).observe(vHash, { childList: true, characterData: true, subtree: true });
    if (vBody && window.MutationObserver) new MutationObserver(scheduleViz).observe(vBody, { childList: true });
    rerender.push(drawViz);
    setTimeout(drawViz, 80);
  });

  /* ---------- 9. Checklist Visual Progress Ring ---------- */
  safe(function () {
    var tab = $("#tab-checklist"); if (!tab) return;
    var box = h("div", "fx-chk-viz");
    tab.insertBefore(box, tab.firstChild);
    var lastSig = "", chkTimer = 0;
    function drawChk() {
      var boxes = $$('input[type="checkbox"]', tab);
      var total = boxes.length || 10, done = boxes.filter(function (b) { return b.checked; }).length;
      var sig = done + "/" + total + ":" + lang();
      if (sig === lastSig) return;
      lastSig = sig;
      var pct = Math.round((done / total) * 100);
      var r = 20, c = 2 * Math.PI * r, dash = (c * (1 - pct / 100)).toFixed(1);
      var col = pct >= 80 ? "var(--c-ok)" : (pct >= 40 ? "var(--c-med)" : "var(--accent)");
      box.innerHTML = '<svg class="fx-donut sm" viewBox="0 0 50 50" aria-hidden="true">' +
        '<circle class="fx-d-bg" cx="25" cy="25" r="' + r + '"/>' +
        '<circle class="fx-d-fg" cx="25" cy="25" r="' + r + '" style="stroke:' + col + ';stroke-dasharray:' + c.toFixed(1) + ';stroke-dashoffset:' + dash + '"/>' +
        '<text x="25" y="29" text-anchor="middle" class="fx-d-txt">' + pct + '%</text></svg>' +
        '<div class="fx-chk-meta"><div class="fx-chk-t"></div><div class="fx-chk-s"></div><div class="fx-hbar"><i style="flex-grow:' + Math.max(done, 0.001) + ';background:' + col + '"></i><i style="flex-grow:' + Math.max(total - done, 0.001) + ';background:var(--line)"></i></div></div>';
      $(".fx-chk-t", box).textContent = L("chkTitle");
      $(".fx-chk-s", box).textContent = L("chkSub", { d: done, t: total });
    }
    function scheduleChk() { clearTimeout(chkTimer); chkTimer = setTimeout(drawChk, 30); }
    tab.addEventListener("change", scheduleChk);
    var gridTarget = $(".checklist-grid", tab);
    if (gridTarget && window.MutationObserver) {
      new MutationObserver(scheduleChk).observe(gridTarget, { childList: true });
    }
    rerender.push(drawChk);
    setTimeout(drawChk, 120);
  });

  /* ---------- 10. Interactive Filter & Search Bar for the 31 Guides ---------- */
  safe(function () {
    var tab = $("#tab-guides"), grid = tab && $(".guides-grid", tab); if (!tab || !grid) return;
    var links = $$(".guide-link", grid);
    if (!links.length) return;
    var bar = h("div", "fx-guide-bar"), langRow = h("div", "fx-g-row"), topicRow = h("div", "fx-g-row"), search = h("input", "input fx-g-search"), countEl = h("div", "fx-g-count");
    search.type = "search";
    bar.appendChild(langRow); bar.appendChild(topicRow); bar.appendChild(search); bar.appendChild(countEl);
    tab.insertBefore(bar, grid);

    var curLang = "ALL", curTopic = "ALL", curQ = "";
    var LANGS = ["ALL", "EN", "ES", "DE", "FR", "IT", "NL"];
    var TOPICS = [["ALL", "gTopicAll"], ["ANNEX", "gTopicAnnex"], ["STACK", "gTopicStack"], ["SME", "gTopicSme"]];

    function classify(a) {
      var href = (a.getAttribute("href") || "").toLowerCase();
      if (/annex|anexo|anhang|annexe|allegato|bijlage/.test(href)) return "ANNEX";
      if (/nextjs|django|spring|laravel|ruby|npm|python|java|go-rust|wordpress|cyclonedx/.test(href)) return "STACK";
      return "SME";
    }
    links.forEach(function (a) {
      var tag = $(".mono-tag", a);
      a.setAttribute("data-glang", tag ? tag.textContent.trim().toUpperCase() : "EN");
      a.setAttribute("data-gtopic", classify(a));
    });

    function buildBtns() {
      langRow.textContent = ""; topicRow.textContent = "";
      LANGS.forEach(function (lc) {
        var b = h("button", "fx-chip" + (curLang === lc ? " on" : ""), lc === "ALL" ? L("gFilterAll") : lc);
        b.type = "button";
        b.addEventListener("click", function () { curLang = lc; applyGuides(); });
        langRow.appendChild(b);
      });
      TOPICS.forEach(function (tp) {
        var b = h("button", "fx-chip" + (curTopic === tp[0] ? " on" : ""), L(tp[1]));
        b.type = "button";
        b.addEventListener("click", function () { curTopic = tp[0]; applyGuides(); });
        topicRow.appendChild(b);
      });
      search.placeholder = search.title = L("gSearch");
    }
    function applyGuides() {
      buildBtns();
      var shown = 0;
      links.forEach(function (a) {
        var okL = curLang === "ALL" || a.getAttribute("data-glang") === curLang;
        var okT = curTopic === "ALL" || a.getAttribute("data-gtopic") === curTopic;
        var okQ = !curQ || a.textContent.toLowerCase().indexOf(curQ) !== -1 || (a.getAttribute("href") || "").toLowerCase().indexOf(curQ) !== -1;
        a.style.display = (okL && okT && okQ) ? "" : "none";
        if (okL && okT && okQ) shown++;
      });
      countEl.textContent = L("gCount", { n: shown, t: links.length });
    }
    search.addEventListener("input", function () { curQ = search.value.trim().toLowerCase(); applyGuides(); });
    rerender.push(applyGuides);
    applyGuides();
  });

  /* ---------- 11. Annex V Visual Document Header + Copy Button ---------- */
  safe(function () {
    var pre = $("#annexVPreview"); if (!pre || !pre.parentNode) return;
    var wrap = h("div", "fx-doc-shell"), head = h("div", "fx-doc-head"), badge = h("span", "fx-doc-badge"), btn = h("button", "btn btn-ghost btn-sm fx-doc-copy");
    btn.type = "button";
    head.appendChild(badge); head.appendChild(btn);
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(head); wrap.appendChild(pre);
    function syncDoc() { badge.textContent = L("docPreviewBadge"); btn.textContent = L("copyBtn"); }
    btn.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(pre.textContent || "").then(function () {
          btn.textContent = L("copiedBtn"); fxToast(L("copiedBtn"), false); setTimeout(syncDoc, 1600);
        }).catch(function () {});
      }
    });
    rerender.push(syncDoc);
    syncDoc();
  });

  /* ---------- 12. Portable Local Session Save / Restore (0 EUR, no server, strict allowlist) ---------- */
  safe(function () {
    var foot = $(".sb-foot"); if (!foot) return;
    var ALLOWED_KEYS = [
      "cracomply_lang_v1", "cracomply_v5_theme", "cracomply_v5_strict_local",
      "cracomply_annex1_checklist_v1", "cracomply_annexv_preview_v1",
      "cracomply_v5_wizard", "cracomply_scan_history_v1", "cracomply_v5_projects"
    ];
    var btnSave = h("button", "nav-btn fx-sess-btn"); btnSave.type = "button"; btnSave.id = "fxSessionSaveBtn";
    var btnLoad = h("button", "nav-btn fx-sess-btn"); btnLoad.type = "button"; btnLoad.id = "fxSessionLoadBtn";
    var fileIn = h("input"); fileIn.type = "file"; fileIn.accept = ".json,application/json"; fileIn.style.display = "none";
    var msgEl = h("div", "fx-sess-msg");
    function syncSess() { btnSave.textContent = L("sessSave"); btnLoad.textContent = L("sessLoad"); }
    function flash(txt, isErr) {
      msgEl.textContent = txt; msgEl.classList.toggle("err", !!isErr); msgEl.style.display = "block";
      fxToast(txt, !!isErr);
      setTimeout(function () { msgEl.style.display = "none"; }, 4500);
    }
    btnSave.addEventListener("click", function () {
      var data = {};
      ALLOWED_KEYS.forEach(function (k) {
        try { var v = localStorage.getItem(k); if (v !== null) data[k] = v; } catch (e) {}
      });
      var payload = { schema: "cracomply-free-session-v1", exportedAt: new Date().toISOString(), keys: data };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = "cracomply-session-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      flash(L("sessSaved"), false);
    });
    btnLoad.addEventListener("click", function () { fileIn.value = ""; fileIn.click(); });
    fileIn.addEventListener("change", function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      if (f.size > 2 * 1024 * 1024) { flash(L("sessBad"), true); return; }
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var obj = JSON.parse(String(rd.result || ""));
          if (!obj || obj.schema !== "cracomply-free-session-v1" || !obj.keys || typeof obj.keys !== "object" || Array.isArray(obj.keys)) {
            flash(L("sessBad"), true); return;
          }
          var entries = Object.keys(obj.keys).filter(function (k) { return ALLOWED_KEYS.indexOf(k) !== -1 && typeof obj.keys[k] === "string"; });
          if (!entries.length) { flash(L("sessBad"), true); return; }
          entries.forEach(function (k) { localStorage.setItem(k, obj.keys[k]); });
          flash(L("sessLoaded", { n: entries.length }), false);
          setTimeout(function () { window.location.reload(); }, 900);
        } catch (e) {
          flash(L("sessBad"), true);
        }
      };
      rd.readAsText(f);
    });
    var eraseBtn = $("#eraseAllLocalBtn", foot);
    if (eraseBtn) { foot.insertBefore(btnSave, eraseBtn); foot.insertBefore(btnLoad, eraseBtn); }
    else { foot.appendChild(btnSave); foot.appendChild(btnLoad); }
    foot.appendChild(fileIn); foot.appendChild(msgEl);
    rerender.push(syncSess);
    syncSess();
  });

  /* ---------- 13. Enterprise Toast Notification Helper ---------- */
  var fxToastEl = null, fxToastTimer = 0;
  function fxToast(msg, isErr) {
    safe(function () {
      if (!fxToastEl) { fxToastEl = h("div", "fx-toast"); fxToastEl.setAttribute("role", "status"); fxToastEl.setAttribute("aria-live", "polite"); document.body.appendChild(fxToastEl); }
      fxToastEl.textContent = msg;
      fxToastEl.classList.toggle("err", !!isErr);
      fxToastEl.classList.add("show");
      clearTimeout(fxToastTimer);
      fxToastTimer = setTimeout(function () { fxToastEl.classList.remove("show"); }, 3200);
    });
  }

  /* ---------- 14. Global Command Palette (Ctrl+K / Cmd+K) + Topbar Quick Search ---------- */
  safe(function () {
    var nav = $(".topbar .nav") || $(".topbar-inner");
    if (!nav) return;
    var trig = h("button", "nav-btn fx-cmd-trig"); trig.type = "button"; trig.id = "fxCmdTrigger";
    var trigTxt = h("span", "fx-cmd-trig-txt"), kbd = h("kbd", "fx-kbd", (navigator.platform && /Mac/i.test(navigator.platform)) ? "⌘K" : "Ctrl K");
    trig.appendChild(trigTxt); trig.appendChild(kbd);
    nav.insertBefore(trig, nav.firstChild);

    var overlay = h("div", "fx-cmd-overlay hidden"), modal = h("div", "fx-cmd-modal"), inputWrap = h("div", "fx-cmd-inwrap"), inp = h("input", "fx-cmd-input"), escKbd = h("kbd", "fx-kbd", "ESC"), listEl = h("div", "fx-cmd-list");
    overlay.setAttribute("role", "dialog"); overlay.setAttribute("aria-modal", "true");
    inp.type = "search"; inp.autocomplete = "off"; inp.spellcheck = false;
    inputWrap.appendChild(inp); inputWrap.appendChild(escKbd);
    modal.appendChild(inputWrap); modal.appendChild(listEl); overlay.appendChild(modal);
    document.body.appendChild(overlay);

    var items = [], activeIdx = 0;
    function collectItems() {
      var out = [];
      /* Views */
      $$(".sb-item[data-view]").forEach(function (b) {
        out.push({ sec: "cmdSecNav", label: b.textContent.trim(), badge: "View", run: function () { b.click(); } });
      });
      /* Workspace tabs */
      $$("#view-workspace .tab-btn[data-tab]").forEach(function (b) {
        out.push({ sec: "cmdSecNav", label: b.textContent.trim(), badge: "Tool", run: function () { goView("view-workspace"); b.click(); } });
      });
      /* Quick actions */
      out.push({ sec: "cmdSecAct", label: L("cmdActDemo"), badge: "Action", run: function () { goView("view-scanner"); var d = $("#demoBtn"); if (d) d.click(); } });
      out.push({ sec: "cmdSecAct", label: L("cmdActPriv"), badge: "Privacy", run: function () { var p = $("#privacyModeBtn"); if (p) p.click(); } });
      out.push({ sec: "cmdSecAct", label: L("cmdActTheme"), badge: "UI", run: function () { var t = $("#themeToggleBtn"); if (t) t.click(); } });
      out.push({ sec: "cmdSecAct", label: L("sessSave"), badge: "JSON", run: function () { var s = $("#fxSessionSaveBtn"); if (s) s.click(); } });
      out.push({ sec: "cmdSecAct", label: L("sessLoad"), badge: "JSON", run: function () { var l = $("#fxSessionLoadBtn"); if (l) l.click(); } });
      /* All 31 guides */
      $$("#tab-guides .guide-link").forEach(function (a) {
        var sp = a.querySelector("span"), tg = a.querySelector(".mono-tag");
        out.push({ sec: "cmdSecGuides", label: sp ? sp.textContent.trim() : a.textContent.trim(), badge: tg ? tg.textContent.trim() : "EN", run: function () { window.location.href = a.getAttribute("href"); } });
      });
      return out;
    }

    function renderList() {
      var q = inp.value.trim().toLowerCase();
      var all = collectItems();
      items = q ? all.filter(function (it) { return it.label.toLowerCase().indexOf(q) !== -1 || it.badge.toLowerCase().indexOf(q) !== -1; }).slice(0, 18) : all.slice(0, 14);
      if (activeIdx >= items.length) activeIdx = 0;
      listEl.textContent = "";
      if (!items.length) { listEl.appendChild(h("div", "fx-cmd-empty", L("cmdEmpty"))); return; }
      var lastSec = "";
      items.forEach(function (it, idx) {
        if (it.sec !== lastSec) { lastSec = it.sec; listEl.appendChild(h("div", "fx-cmd-sec", L(it.sec))); }
        var row = h("button", "fx-cmd-item" + (idx === activeIdx ? " on" : "")); row.type = "button";
        row.appendChild(h("span", "fx-cmd-lbl", it.label));
        row.appendChild(h("span", "mono-tag", it.badge));
        row.addEventListener("mouseenter", function () { activeIdx = idx; $$(".fx-cmd-item", listEl).forEach(function (el, j) { el.classList.toggle("on", j === idx); }); });
        row.addEventListener("click", function () { closeCmd(); it.run(); });
        listEl.appendChild(row);
      });
    }
    function openCmd() { overlay.classList.remove("hidden"); inp.value = ""; activeIdx = 0; renderList(); setTimeout(function () { inp.focus(); }, 20); }
    function closeCmd() { overlay.classList.add("hidden"); }

    trig.addEventListener("click", openCmd);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) closeCmd(); });
    inp.addEventListener("input", function () { activeIdx = 0; renderList(); });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === "k") { e.preventDefault(); if (overlay.classList.contains("hidden")) openCmd(); else closeCmd(); return; }
      if (overlay.classList.contains("hidden")) return;
      if (e.key === "Escape") { e.preventDefault(); closeCmd(); }
      else if (e.key === "ArrowDown" && items.length) { e.preventDefault(); activeIdx = (activeIdx + 1) % items.length; renderList(); }
      else if (e.key === "ArrowUp" && items.length) { e.preventDefault(); activeIdx = (activeIdx - 1 + items.length) % items.length; renderList(); }
      else if (e.key === "Enter" && items[activeIdx]) { e.preventDefault(); var fn = items[activeIdx].run; closeCmd(); fn(); }
    });
    function syncCmd() { trigTxt.textContent = L("cmdTrigger"); inp.placeholder = L("cmdPlaceholder"); }
    rerender.push(syncCmd); syncCmd();
  });

  /* ---------- 15. Unified 4-Step Enterprise CRA Readiness Pipeline in Tools ---------- */
  safe(function () {
    var ws = $("#view-workspace .container"); if (!ws) return;
    var headRow = $(".section-head-row", ws);
    var pipe = h("div", "fx-roadmap");
    if (headRow && headRow.nextSibling) ws.insertBefore(pipe, headRow.nextSibling);
    else ws.insertBefore(pipe, ws.firstChild);

    function drawPipeline() {
      pipe.textContent = "";
      var scan = window.CRACOMPLY_LAST_SCAN ? window.CRACOMPLY_LAST_SCAN() : null;
      var boxes = $$('#tab-checklist input[type="checkbox"]');
      var chkTotal = boxes.length || 10, chkDone = boxes.filter(function (b) { return b.checked; }).length;
      var wizDone = false;
      try { wizDone = !!localStorage.getItem("cracomply_v5_wizard"); } catch (e) {}
      var pvComp = $("#pvCompany"), pvDone = !!(pvComp && pvComp.value && pvComp.value.trim() && pvComp.value.trim() !== "Acme Software S.L.");

      var s2State = !scan ? "pending" : ((scan.evaluation && scan.evaluation.overallStatus === "complete") ? "done" : "prog");
      var s2Txt = !scan ? L("rmPending") : ((scan.evaluation && scan.evaluation.overallStatus === "omitted_offline") ? L("rmOffline") : (s2State === "done" ? L("rmDone") : L("rmInProg")));

      var steps = [
        { k: "rmStep1", st: wizDone ? "done" : "pending", txt: wizDone ? L("rmDone") : L("rmPending"), go: function () { var b = $('.tab-btn[data-tab="tab-wizard"]'); if (b) b.click(); } },
        { k: "rmStep2", st: s2State, txt: s2Txt, go: function () { goView("view-scanner"); } },
        { k: "rmStep3", st: chkDone >= chkTotal ? "done" : (chkDone > 0 ? "prog" : "pending"), txt: chkDone + "/" + chkTotal, go: function () { var b = $('.tab-btn[data-tab="tab-checklist"]'); if (b) b.click(); } },
        { k: "rmStep4", st: pvDone ? "done" : "pending", txt: pvDone ? L("rmDone") : L("rmPending"), go: function () { var b = $('.tab-btn[data-tab="tab-preview"]'); if (b) b.click(); } }
      ];
      steps.forEach(function (s) {
        var btn = h("button", "fx-rm-step st-" + s.st); btn.type = "button";
        var dot = h("span", "fx-rm-dot");
        var inf = h("div", "fx-rm-inf");
        inf.appendChild(h("strong", "", L(s.k)));
        inf.appendChild(h("small", "", s.txt));
        btn.appendChild(dot); btn.appendChild(inf);
        btn.addEventListener("click", s.go);
        pipe.appendChild(btn);
      });
    }
    window.addEventListener("cracomply:scan-updated", function () { setTimeout(drawPipeline, 50); });
    document.addEventListener("change", function (e) { if (e.target && e.target.closest && e.target.closest("#tab-checklist, #tab-preview, #tab-wizard")) setTimeout(drawPipeline, 40); });
    rerender.push(drawPipeline);
    setTimeout(drawPipeline, 150);
  });

  /* ---------- 16. Overview Executive Telemetry Strip + Pure-SVG Privacy Architecture ---------- */
  safe(function () {
    var ov = $("#view-overview .container"); if (!ov) return;
    var execStrip = h("div", "fx-exec-strip");
    var archCard = h("div", "fx-arch-card");
    ov.appendChild(execStrip);
    ov.appendChild(archCard);

    var kevCountText = "1,800+", lastOvSig = "", ovTimer = 0;
    function drawOverviewEnterprise() {
      var statEl = $("#kevTotalStat");
      var fin = statEl && (statEl.getAttribute("data-final") || statEl.textContent.trim());
      if (fin && /^\d+$/.test(fin)) kevCountText = fin;
      var sig = kevCountText + ":" + lang();
      if (sig === lastOvSig) return;
      lastOvSig = sig;
      execStrip.textContent = "";
      var metrics = [
        { val: kevCountText, k: "execKev", go: function () { goView("view-workspace"); var t = $('.tab-btn[data-tab="tab-kev"]'); if (t) t.click(); } },
        { val: "10", k: "execFmt", go: function () { goView("view-scanner"); } },
        { val: "6", k: "execLang", go: function () { var s = $("#langSelect"); if (s) s.focus(); } },
        { val: "31", k: "execGuides", go: function () { goView("view-workspace"); var t = $('.tab-btn[data-tab="tab-guides"]'); if (t) t.click(); } }
      ];
      metrics.forEach(function (m) {
        var b = h("button", "fx-exec-card"); b.type = "button";
        b.appendChild(h("strong", "mono", m.val));
        b.appendChild(h("span", "", L(m.k)));
        b.addEventListener("click", m.go);
        execStrip.appendChild(b);
      });

      archCard.textContent = "";
      var head = h("div", "fx-arch-head");
      head.appendChild(h("h3", "", L("archTitle")));
      head.appendChild(h("p", "muted small", L("archSub")));
      archCard.appendChild(head);

      var flow = h("div", "fx-arch-flow");
      var arrow = '<svg class="fx-arch-arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
      var nodes = [
        { t: L("archN1"), s: L("archN1s"), ico: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>' },
        { t: L("archN2"), s: L("archN2s"), hi: true, ico: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' },
        { t: L("archN3"), s: L("archN3s"), ico: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>' }
      ];
      nodes.forEach(function (nd, i) {
        if (i > 0) flow.insertAdjacentHTML("beforeend", arrow);
        var card = h("div", "fx-arch-node" + (nd.hi ? " hi" : ""));
        var ic = h("div", "fx-arch-ico"); ic.innerHTML = nd.ico;
        var tx = h("div"); tx.appendChild(h("strong", "", nd.t)); tx.appendChild(h("small", "", nd.s));
        card.appendChild(ic); card.appendChild(tx);
        flow.appendChild(card);
      });
      archCard.appendChild(flow);
    }
    var statObs = $("#kevTotalStat");
    if (statObs && window.MutationObserver) {
      new MutationObserver(function () { clearTimeout(ovTimer); ovTimer = setTimeout(drawOverviewEnterprise, 120); }).observe(statObs, { attributes: true, attributeFilter: ["data-final"] });
    }
    rerender.push(drawOverviewEnterprise);
    setTimeout(drawOverviewEnterprise, 150);
  });

  /* ---------- 17. Pro Kit Visual Deliverables Showcase Gallery on Pricing ---------- */
  safe(function () {
    var pr = $("#view-pricing .container"); if (!pr) return;
    var cmp = $(".cmp-card", pr);
    var gal = h("div", "fx-deliverables");
    if (cmp) pr.insertBefore(gal, cmp);
    else pr.appendChild(gal);

    var MOCKS = [
      '<div class="fx-mock fx-mock-doc"><div class="fx-m-bar"></div><div class="fx-m-l w80"></div><div class="fx-m-l w60"></div><div class="fx-m-tbl"><i></i><i></i><i></i><i></i></div></div>',
      '<div class="fx-mock fx-mock-xls"><div class="fx-m-tabs"><span>Req</span><span>Tasks</span><span>Vendors</span><span>Dec</span></div><div class="fx-m-grid"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>',
      '<div class="fx-mock fx-mock-json"><span>"bomFormat": "CycloneDX"</span><span>"specVersion": "1.6"</span><span>"status": "affected"</span></div>',
      '<div class="fx-mock fx-mock-cli"><span>$ cra_audit_cli.py --offline</span><span class="ok">SBOM + SHA-256 OK</span><span>file:// Workstation</span></div>'
    ];
    function drawGallery() {
      gal.textContent = "";
      var head = h("div", "fx-deliv-head");
      var tx = h("div"); tx.appendChild(h("h3", "", L("delivTitle"))); tx.appendChild(h("p", "muted small", L("delivSub")));
      var cta = h("button", "btn btn-emerald btn-sm", L("delivBtn")); cta.type = "button";
      cta.addEventListener("click", function () { var d = $("#openProDemoBtn"); if (d) d.click(); });
      head.appendChild(tx); head.appendChild(cta);
      gal.appendChild(head);

      var grid = h("div", "fx-deliv-grid");
      [["deliv1t", "deliv1s"], ["deliv2t", "deliv2s"], ["deliv3t", "deliv3s"], ["deliv4t", "deliv4s"]].forEach(function (d, i) {
        var card = h("div", "fx-deliv-card");
        card.insertAdjacentHTML("beforeend", MOCKS[i]);
        card.appendChild(h("strong", "", L(d[0])));
        card.appendChild(h("small", "", L(d[1])));
        grid.appendChild(card);
      });
      gal.appendChild(grid);
    }
    rerender.push(drawGallery);
    drawGallery();
  });

  /* ---------- 18. Interactive Article 14 ENISA Deadline Calculator (#tab-kev) ---------- */
  safe(function () {
    var tab = $("#tab-kev"); if (!tab) return;
    var card = h("div", "fx-calc-card");
    tab.insertBefore(card, tab.firstChild);
    var curVal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    function fmt(ms) {
      var d = new Date(ms);
      return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
    }
    function drawA14() {
      card.textContent = "";
      var head = h("div", "fx-calc-head");
      var tx = h("div"); tx.appendChild(h("h3", "", L("a14Title"))); tx.appendChild(h("p", "muted small", L("a14Sub")));
      var copyBtn = h("button", "btn btn-secondary btn-sm", L("a14Copy")); copyBtn.type = "button";
      head.appendChild(tx); head.appendChild(copyBtn);
      card.appendChild(head);

      var ctrl = h("div", "fx-calc-ctrl");
      var lab = h("label", "fx-calc-lbl", L("a14Lbl"));
      var inp = h("input", "input fx-calc-in"); inp.type = "datetime-local"; inp.value = curVal;
      ctrl.appendChild(lab); ctrl.appendChild(inp);
      card.appendChild(ctrl);

      var grid = h("div", "fx-calc-grid");
      card.appendChild(grid);
      card.appendChild(h("p", "muted small fx-calc-note", L("a14Note")));

      function updateTimes() {
        curVal = inp.value || curVal;
        var base = Date.parse(curVal);
        if (isNaN(base)) base = Date.now();
        grid.textContent = "";
        var items = [
          [L("a14S1"), fmt(base + 24 * 3600000), "crit"],
          [L("a14S2"), fmt(base + 72 * 3600000), "high"],
          [L("a14S3"), fmt(base + 14 * 24 * 3600000), "ok"]
        ];
        items.forEach(function (it) {
          var box = h("div", "fx-calc-box lv-" + it[2]);
          box.appendChild(h("span", "", it[0]));
          box.appendChild(h("strong", "mono", it[1]));
          grid.appendChild(box);
        });
      }
      inp.addEventListener("input", updateTimes);
      copyBtn.addEventListener("click", function () {
        var base = Date.parse(curVal) || Date.now();
        var txt = "EU CRA Article 14 Notification Timeline (Reg. (EU) 2024/2847)\n" +
          "- Discovery: " + fmt(base) + "\n" +
          "- 24h Early Warning: " + fmt(base + 24 * 3600000) + "\n" +
          "- 72h Vulnerability Notification: " + fmt(base + 72 * 3600000) + "\n" +
          "- 14-day Final Report: " + fmt(base + 14 * 24 * 3600000);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () { fxToast(L("a14Copied"), false); }).catch(function () {});
        }
      });
      updateTimes();
    }
    rerender.push(drawA14);
    drawA14();
  });

  /* ---------- 19. Interactive Article 64 CRA Statutory Fine Cap Reference (#tab-classifier) ---------- */
  safe(function () {
    var tab = $("#tab-classifier"); if (!tab) return;
    var card = h("div", "fx-calc-card fx-f64-card");
    tab.appendChild(card);
    var curRev = "10000000";
    function eur(n) {
      try { return new Intl.NumberFormat(lang(), { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n); }
      catch (e) { return "€" + Math.round(n).toLocaleString(); }
    }
    function drawF64() {
      card.textContent = "";
      var head = h("div", "fx-calc-head");
      var tx = h("div"); tx.appendChild(h("h3", "", L("f64Title"))); tx.appendChild(h("p", "muted small", L("f64Sub")));
      head.appendChild(tx); card.appendChild(head);

      var ctrl = h("div", "fx-calc-ctrl");
      ctrl.appendChild(h("label", "fx-calc-lbl", L("f64Lbl")));
      var inp = h("input", "input fx-calc-in"); inp.type = "number"; inp.min = "0"; inp.step = "500000"; inp.value = curRev;
      ctrl.appendChild(inp); card.appendChild(ctrl);

      var grid = h("div", "fx-calc-grid"); card.appendChild(grid);
      card.appendChild(h("p", "muted small fx-calc-note", L("f64Note")));

      function updateCaps() {
        curRev = inp.value;
        var rev = Math.max(0, parseFloat(curRev) || 0);
        grid.textContent = "";
        [
          [L("f64T1"), Math.max(15000000, rev * 0.025), "crit"],
          [L("f64T2"), Math.max(10000000, rev * 0.02), "high"],
          [L("f64T3"), Math.max(5000000, rev * 0.01), "ok"]
        ].forEach(function (it) {
          var box = h("div", "fx-calc-box lv-" + it[2]);
          box.appendChild(h("span", "", it[0]));
          box.appendChild(h("strong", "mono", eur(it[1])));
          grid.appendChild(box);
        });
      }
      inp.addEventListener("input", updateCaps);
      updateCaps();
    }
    rerender.push(drawF64);
    drawF64();
  });

  /* ---------- 20. 1-Click Copy Executive Summary in Scanner Results ---------- */
  safe(function () {
    var verdict = $("#scanResults .verdict"); if (!verdict) return;
    var btn = h("button", "btn btn-secondary btn-sm fx-exec-copy"); btn.type = "button";
    verdict.appendChild(btn);
    function syncBtn() { btn.textContent = L("copyExecBtn"); }
    btn.addEventListener("click", function () {
      var scan = window.CRACOMPLY_LAST_SCAN ? window.CRACOMPLY_LAST_SCAN() : null;
      if (!scan) return;
      var ev = scan.evaluation || {}, st = ev.overallStatus || "complete";
      var totalDeps = (scan.inventory && scan.inventory.totalCount) || (scan.deps && scan.deps.length) || 0;
      var evalDeps = (ev.evaluatedCount != null) ? ev.evaluatedCount : (st === "complete" ? totalDeps : 0);
      var finds = Array.isArray(scan.findings) ? scan.findings : [];
      var kevs = finds.filter(function (f) { return f.isKev === true; }).length;
      var uneval = st === "omitted_offline" || st === "failed" || st === "not_evaluated";
      var out = [
        "CRAComply — EU CRA Technical Diagnostic Summary",
        "Date (UTC): " + new Date().toISOString().slice(0, 19) + "Z",
        "File: " + (scan.fileName || "manifest"),
        "SHA-256: " + (scan.sha256 || "N/A"),
        "Evaluation Status: " + st + " (" + evalDeps + "/" + totalDeps + " pinned evaluated)",
        "Advisories: " + (uneval ? "N/A (not evaluated)" : finds.length),
        "CISA KEV (Art. 14): " + (uneval ? "N/A (not evaluated)" : kevs)
      ].join("\n");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(out).then(function () { fxToast(L("copyExecOk"), false); }).catch(function () {});
      }
    });
    rerender.push(syncBtn);
    syncBtn();
  });

  /* ---------- 21. Pointer spotlight: cards get a soft light that follows the cursor (no layout work, one rAF) ---------- */
  safe(function () {
    if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return;
    var SEL = ".surface-card,.ov-card,.deadline-card,.fx-exec-card,.fx-deliv-card,.fx-viz-card,.fx-calc-card,.fx-arch-card,.fx-deliverables,.fx-rm-step,.metric-pill,.verdict,.pricing-card,.chk-card,.guide-link,.fx-plan";
    var raf = 0, ev = null;
    document.addEventListener("pointermove", function (e) {
      ev = e; if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0; var t = ev && ev.target && ev.target.closest ? ev.target.closest(SEL) : null; if (!t) return;
        var r = t.getBoundingClientRect();
        t.style.setProperty("--mx", (ev.clientX - r.left).toFixed(0) + "px"); t.style.setProperty("--my", (ev.clientY - r.top).toFixed(0) + "px");
      });
    }, { passive: true });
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
