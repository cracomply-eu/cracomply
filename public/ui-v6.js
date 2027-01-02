/* CRAComply — UI v6 structure layer.
   Reads the DOM that app.js / v5-workspace.js produce and builds the reading model on top of it:
   verdict -> evidence -> fix plan, grouped workspace navigation, live overview.
   It never writes to app state. Every block is isolated by safe() so a failure here cannot break scanning. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // One sentence per part, whether or not the part already ends in a stop.
  function spokenResult(parts) {
    return parts.map(function (p) { return String(p || "").trim(); }).filter(Boolean).map(function (p, i, all) {
      return i < all.length - 1 && !/[.!?:]$/.test(p) ? p + "." : p;
    }).join(" ");
  }

  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn("[ui-v6]", e); } }
  /* a button that stays pressed: the look and what a screen reader says change together */
  function press(b, on) { b.classList.toggle("on", Boolean(on)); b.setAttribute("aria-pressed", on ? "true" : "false"); return b; }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ---------- i18n for everything this file adds ---------- */
  var T = {
    en: { kevTitle: "Newly exploited vulnerabilities", kevTracked: "tracked", fmtLine: "Supports npm, PyPI, Go, Rust, PHP, Java, .NET, Ruby, Dart, Elixir, Swift and C/C++ lockfiles, plus CycloneDX and SPDX", viewAll: "View all", today: "today", dAgo: "{n}d ago", ransom: "Ransomware", kevOffline: "KEV feed unavailable offline.",
      planBefore: "Before you upgrade: {n} things to check", planTitle: "Fix plan", planSub: "Ranked by risk. Target: lowest version that closes every advisory with a fix", byPkg: "By package", allAdv: "All advisories", upgradeTo: "Upgrade to", bigJump: "big jump", adv1: "1 advisory", advN: "{n} advisories", fixedIn: "Fixed in {v}", noFix: "No fix published", checkAdv: "Check the advisory", transitive: "transitive", devOnly: "development", direct: "direct", epss: "Exploit probability {p}", copyPlan: "Copy plan (Markdown)", sevUnknown: "Unrated",
      vGood: "No known vulnerabilities", vClosed: "All findings reviewed", vClosedSum: "No finding is open. Marked as not affected or fixed: {v}. Packages checked: {d}.", vAttn: "Needs attention", vCrit: "At risk", vUneval: "Not evaluated", vPartial: "Partial coverage", vSum: "Advisories: <b>{v}</b> · Packages affected: <b>{p}</b> of {d} · Actively exploited: <b>{k}</b>", planMore: "Show {n} more", planShown: "Showing {n} of {t} packages. “{c}” includes all of them.", planNone: "No updates to propose for the dependencies that were checked.", vNone1: "No known vulnerabilities in the package checked.", vNone: "No known vulnerabilities in {d} packages.", vOfflineSum: "Packages read: {d}. OSV.dev and the KEV catalog were not consulted, because Strictly Local mode is on.", vFailSum: "Packages read: {d}. The vulnerability lookup failed, so there is no score.", vPartSum: "Packages read: {d}. Only part could be checked, so there is no score. Advisories found so far: {v}.",
      sevCritical: "Critical", sevHigh: "High", sevMedium: "Medium", sevLow: "Low", gParts: "Components",
      gReport: "Report",
      gPrepare: "Prepare for the CRA",
      gDocs: "Documents",
      gLearn: "Learn",
      navMenu: "Menu",
      proOnly: "Only in the Pro Kit",
      haveKit: "I already have the Pro Kit",
      haveKitNote: "This hides the offer. The website has no accounts and cannot check a purchase: it only remembers your answer in this browser.",
      boughtTitle: "Your purchase is complete", boughtBtn: "Go to my download",
      boughtText: "Download the Pro Kit from your purchases in Polar: enter the email address you used in the checkout and Polar sends a code to it. Then extract the ZIP and open CRAComply-Pro-Kit.html.",
      kitOwned: "You said you have the Pro Kit, so its offer is hidden in this browser. To use it, open CRAComply-Pro-Kit.html in the folder you downloaded.",
      kitBack: "Show the offer again", localData: "Local data",
      all: "All", search: "Filter package or CVE…", none: "No findings match this filter.", settled: "Settled",
      vizCovTitle: "Scan coverage", vizCovEval: "{e} of {t} dependencies checked", vizSevTitle: "Findings by severity", vizSevClean: "0 findings (clean)", vizSevUneval: "Not evaluated", vizLicTitle: "License profile", vizLicPerm: "Permissive", vizLicCopy: "Copyleft", vizLicUnk: "Not recognised", vizLicNone: "Not stated",
      chkSub: "{d} of {t} requirements marked complete",
      gFilterAll: "All", gTopicAll: "All topics", gTopicAnnex: "Annex V and VII", gTopicStack: "Frameworks and stacks", gTopicSme: "SME and Art. 14", gSearch: "Search guides (e.g. Next.js, Annex VII, Spain)…", gCount: "Showing {n} of {t} guides",
      docPreviewBadge: "EU Declaration of Conformity, Annex V", copyBtn: "Copy preview", copiedBtn: "Copied!",
      sessAsk: "This file replaces the products and scans saved in this browser. To keep them, cancel and use “Save progress” first. Continue?",
      sessSave: "Save progress (.json)", sessLoad: "Restore progress", sessSaved: "Session file downloaded.", sessLoaded: "Progress restored ({n} items). Reloading…", sessBad: "Invalid CRAComply session file. Existing data kept intact.",
      cmdTrigger: "Quick search…", cmdPlaceholder: "Jump to tool, guide, action, or language…", cmdAsk: "Ask the assistant: “{q}”", cmdSecNav: "Workspace and tools", cmdSecAct: "Quick actions", cmdSecGuides: "EU CRA Guides (59)",
      cmdActDemo: "Run npm Demo Scan", cmdActPriv: "Turn Strictly Local mode on or off", cmdActTheme: "Toggle Light / Dark Theme",
      rmTitle: "CRA preparation steps", rmStep1: "Scope and class", rmStep2: "SBOM and KEV", rmStep3: "Annex I checklist", rmStep4: "Annex V / VII", rmDone: "Ready", rmInProg: "In progress", rmPending: "Pending", rmOffline: "Local only",
      archTitle: "What leaves your browser", archSub: "Your file is never uploaded. If you scan a GitHub repository, its name goes to GitHub. The maintenance check asks deps.dev.", archN1: "Your file", archN1s: "Lockfile, manifest or SBOM", archN2: "Your browser", archN2s: "Hash, SBOM and licences", archN3: "OSV.dev and FIRST", archN3s: "Package names, versions and CVE IDs. Nothing in local mode.",
      delivTitle: "What the €39 Pro Kit contains", delivSub: "You create the files on your own computer. No subscription.",
      deliv1t: "Annex VII in Word (.docx)", deliv1s: "One editable document: Annex VII, Annex V declaration, Article 14 notices and SECURITY.md",
      deliv2t: "Excel workbook with 4 sheets (.xlsx)", deliv2s: "Requirements, tasks, suppliers and decisions",
      deliv3t: "OpenVEX v0.2 and CycloneDX 1.6", deliv3s: "Your decision on each vulnerability and the component list, in standard formats",
      deliv4t: "Offline app and command-line scanner", deliv4s: "Works from a local file, for several products, with a Python scanner and a GitHub Actions workflow",
      delivBtn: "Try the Pro demo (fictional data)",
      
      ciTitle: "Find your country’s CSIRT", ciSub: "It is the CSIRT of the country of your main establishment in the EU: where the decisions on your products’ cybersecurity are mostly taken (Art. 14(7)).", ciPick: "Country of your main establishment", ciNone: "Choose a country", ciOpen: "Open the CSIRT’s contact page: {country}", ciWhen: "The report itself goes through ENISA’s platform. Contact the CSIRT directly to ask a question, to correct a report, or if the platform is down and it can’t wait.", ciSource: "ENISA’s list of coordinating CSIRTs, last updated on 10 September 2026",
      poTitle: "Prepare the text for the ENISA portal", poSub: "The same questions the portal asks at each step. The portal only accepts English, so write your answers in English. Nothing you type here is sent or saved.", poPick: "Fill in from your last scan", poPickNone: "Choose a vulnerability", poStep1: "24 h", poStep2: "72 h", poStep3: "Final report", poMissing: "Still required: {list}", poReady: "Everything the portal requires at this step is filled in.", poCopy: "Copy this step", poCopied: "Text copied", poOptional: "optional", poChoose: "Choose", poYes: "Yes", poNo: "No", poUnknown: "Unknown", poNoteLogin: "Create your EU Login account with two-step verification now. ENISA advises registering on the portal only when you have something to report.", poNoteClock: "The portal may show the 72 h as overdue too early: it counts 48 h from when you sent the early warning. The legal deadline runs from when you became aware.", poNoteVol: "Reporting something voluntarily is not available on the portal yet.", poNoteSource: "Based on ENISA’s portal glossary v1.8, 21 December 2026. If the portal asks for something else, follow the portal.", poPortal: "Open the ENISA portal", poGloss: "ENISA glossary", a14KindL: "What are you reporting?", a14KindV: "Exploited vulnerability", a14KindI: "Severe incident", a14Sent: "72 h notification sent (optional)", a14NoSent: "Starts when you send the 72 h notification", a14S3i: "Final report: one month after the 72 h notification", pf_title: "Title", pf_summary: "Summary of what happened", pf_product: "Product name", pf_version: "Product version", pf_aware: "When you became aware", pf_states: "Member States where it is sold", pf_component: "Affected component", pf_cve: "CVE ID", pf_unlawful: "Is an unlawful or malicious act suspected?", pf_unlawfulWhy: "Reason for the suspicion", pf_general: "General information", pf_assessment: "Initial assessment of the incident", pf_measures: "Measures you have taken", pf_userMeasures: "Measures users can take", pf_severity: "How severe it is", pf_impact: "Impact it has had", pf_fixDate: "When the fix was available", pf_fixDetails: "What the fix changes", pf_actor: "Who is exploiting it, if you know", pf_mitigation: "Measures applied and in progress", pf_cause: "Type of threat or root cause",
      osTitle: "Do you publish open source?", osSub: "Four questions at most. It only counts as open source if anyone can get the code, use it, change it and share it. Your answers are not saved or sent.", os_control: "Do you publish it and decide what goes into each release?", os_who: "Who publishes it?", osPerson: "A person, in their own name", osCompany: "A company or other organisation", osNonprofit: "A non-profit that puts everything it earns after costs into its non-profit aims", os_money: "Do you earn money with it?", os_moneyHelp: "Yes: a price, a paid edition, updates only for those who pay or donate, adverts or commissions inside it, or asking for personal data you do not need for it to work. No: voluntary donations, optional training or consultancy, or money received to develop it.", os_support: "Do you support it continuously, and is it meant to be used in commercial products too?", osReuse: "If you put this software in a product you sell, that product does have to comply, and you have to check the parts you include (Art. 13(5)).", osSource: "Based on points 40 to 88 of the Commission's guidance. It is not legal advice.", os_contributorT: "You only contribute: the CRA does not apply to you", os_contributorD: "The duties fall on whoever publishes the project and decides on its releases, not on those who send code.", os_makerT: "You count as its manufacturer", os_makerD: "Selling it makes the CRA apply in full: continue with the classes below. If you also publish a free edition, that one is assessed separately. If the price only covers your costs, read point 58 of the guidance.", os_personT: "The CRA does not apply to you", os_personD: "A person who does not earn money with their open source is neither manufacturer nor steward. Do this again if you start charging. Saying where to report vulnerabilities is still a good idea.", os_stewardT: "You are probably its steward", os_stewardD: "Your duties are lighter (Art. 24): a security policy, cooperation with the authorities and, depending on the support you give, reporting. All of it from 11 December 2027. No CE marking, and no CRA fines.", os_noneT: "The CRA probably places no duties on you for this software", os_noneD: "It is not sold, and you do not support it in the way a steward does. Do this again if either of those changes.", os_unsureT: "It cannot be settled yet", os_unsureD: "Write down who decides on releases, what you earn and what support you give, and compare it with the guidance. If money is involved, ask a professional before you rule it out.",
      stTitle: "Create your security.txt file", stSub: "The standard file (RFC 9116) that tells anyone who finds a flaw how to write to you. What you type is not saved or sent.", stContact: "Where to report a flaw", stContactH: "Email, https:// address or telephone. A shared address such as security@ avoids publishing a person's.", stSite: "Your website", stPolicy: "Page with your disclosure policy", stLangs: "Languages you answer in", stExpires: "Valid until", stNoContact: "Write where people can report a flaw to you.", stBadContact: "The contact must be one email, one address starting with https:// or one telephone with its country code (+).", stBadPolicy: "The policy page must be a full address starting with https://.", stBadSite: "That website does not look right. Write it like example.com.", stBadLangs: "Write the languages as codes separated by commas, like es, en.", stBadDate: "Choose a date that has not passed.", stFar: "Choose a date within one year: the standard recommends it, so that nobody uses an old contact.", stReady: "The file is ready.", stDownload: "Download security.txt", stCopy: "Copy the text", stCopied: "Text copied", stRemind: "Calendar reminder to renew it", stCal: "Renew security.txt", stCalText: "It expires on {d}. Check the contact still works and publish a new file.", stNotePlace: "Upload it to your website so that it opens at /.well-known/security.txt over https.", stNoteLaw: "The CRA does not ask for this file. It asks for a contact address for reports and a disclosure policy (Annex I, Part II), and this is a common way to show both.", stNoteAlive: "Users must also be able to reach a person: the contact point cannot be only an automatic tool (Art. 13(17)).",
      miTitle: "Is it a severe incident?", miSub: "Two questions at most. Your answers are not saved or sent.", mi_protects: "Does it damage, or could it damage, your product's ability to protect important data or functions?", mi_code: "Has it led, or could it lead, to malicious code getting into the product or a user's systems, or running there?", miSource: "Based on Article 14(5) of the CRA. It is not legal advice.", mi_severeT: "Yes: it is severe, report it on the ENISA portal", mi_severeD: "The 24 hours run from the moment you became aware of it, not from when you read this. Enter that date and time below.", mi_notsevereT: "Neither case fits: no duty to report it for now", mi_notsevereD: "Write down what happened and why it is not severe. If you find out more, answer again. If someone exploited a vulnerability in your product, check the other tab too.", mi_investigateT: "Look into it now", mi_investigateD: "A doubt does not remove the duty, so assess it right away. Write down when you started and what you find. The 24 hours start once you are reasonably certain that one of the two cases fits.",
      mrTitle: "Do you have to report?", mrSub: "Three questions at most. Your answers are not saved or sent.", mr_inside: "Is the vulnerable version in your product, or in any version your customers still use?", mr_reach: "Can it be exploited in your product?", mr_used: "Do you have reliable evidence that someone has exploited it in your product?", mrYes: "Yes", mrNo: "No", mrUnsure: "Not sure", mrSource: "Based on points 213 to 218 of the Commission's guidance. It is not legal advice.", mr_reportT: "Yes: report it on the ENISA portal", mr_reportD: "The 24 hours run from the moment you were reasonably certain, not from when you read this. Enter that date and time below.", mr_notoursT: "It is not in your product: nothing to report", mr_notoursD: "Write down which versions you checked. If the advisory changes, check again.", mr_unreachableT: "Reporting is not mandatory", mr_unreachableD: "If it cannot be exploited in your product, it does not count as actively exploited in it. Write down why, fix it when you can, and tell whoever maintains the component if they do not know yet.", mr_unusedT: "Reporting is not mandatory for now", mr_unusedD: "Attacks on others do not oblige you to report, but you do have to deal with the vulnerability. Fix it soon and watch for signs of attack: if one reaches your product, the 24 hours start.", mr_investigateT: "Look into it now", mr_investigateD: "A doubt does not stop the obligation: the assessment has to be immediate. Write down when you started and what you find. As soon as you are reasonably certain that it is being exploited in your product, the 24 hours start.",
      a14Guide: "Read the Article 14 guide", a14Slug: "article-14-enisa-24h-reporting", a14Title: "Article 14 deadline calculator", a14Sub: "Times are in your local time; the copied timeline is in UTC.", a14Lbl: "You became aware (your local time)", a14S1: "Early warning within 24 h", a14S2: "Notification within 72 h", a14S3: "Final report: 14 days after the fix or mitigation", a14Copy: "Copy timeline", a14Copied: "Incident timeline copied!", a14Note: "Exploited vulnerabilities: Art. 14(2). Severe incidents: Art. 14(4). The manufacturer remains responsible for the official filing.", a14Fix: "Fix or mitigation available (optional)", a14NoFix: "Starts when a fix or mitigation is available",
      f64Title: "Maximum fines under Article 64", f64Sub: "Legal maximums in Regulation (EU) 2024/2847 for your turnover", f64Lbl: "Annual worldwide turnover (€)", f64T1: "Annex I and Articles 13 and 14 (2.5% or €15M)", f64T2: "Other CRA obligations (2% or €10M)", f64T3: "Wrong information given to authorities (1% or €5M)", f64Note: "The higher of the two amounts applies. Authorities must take company size into account. Micro and small companies are not fined for missing the 24 h deadline (Art. 64(10)). Not legal advice.",
      copyExecBtn: "Copy summary", copyExecOk: "Summary copied" },
    es: { kevTitle: "Vulnerabilidades explotadas recientes", kevTracked: "en seguimiento", fmtLine: "Compatible con archivos de bloqueo de npm, PyPI, Go, Rust, PHP, Java, .NET, Ruby, Dart, Elixir, Swift y C/C++, y con CycloneDX y SPDX", viewAll: "Ver todo", today: "hoy", dAgo: "hace {n} d", ransom: "Ransomware", kevOffline: "Feed KEV no disponible sin conexión.",
      planBefore: "Antes de actualizar: {n} cosas que mirar", planTitle: "Plan de corrección", planSub: "Ordenado por riesgo. Objetivo: la versión más baja que cierra todos los avisos con arreglo", byPkg: "Por paquete", allAdv: "Todos los avisos", upgradeTo: "Actualizar a", bigJump: "salto grande", adv1: "1 aviso", advN: "{n} avisos", fixedIn: "Corregido en {v}", noFix: "Sin corrección publicada", checkAdv: "Consulta el aviso", transitive: "transitiva", devOnly: "desarrollo", direct: "directa", epss: "Probabilidad de explotación {p}", copyPlan: "Copiar plan (Markdown)", sevUnknown: "Sin clasificar",
      vGood: "Sin vulnerabilidades conocidas", vClosed: "Todos los avisos revisados", vClosedSum: "No hay avisos abiertos. Marcados como no afectado o corregido: {v}. Paquetes comprobados: {d}.", vAttn: "Requiere atención", vCrit: "En riesgo", vUneval: "No evaluado", vPartial: "Cobertura parcial", vSum: "Avisos: <b>{v}</b> · Paquetes afectados: <b>{p}</b> de {d} · Con explotación activa: <b>{k}</b>", planMore: "Mostrar {n} más", planShown: "Se muestran {n} de {t} paquetes. «{c}» los incluye todos.", planNone: "No hay actualizaciones que proponer para las dependencias comprobadas.", vNone1: "Sin vulnerabilidades conocidas en el paquete comprobado.", vNone: "Sin vulnerabilidades conocidas en {d} paquetes.", vOfflineSum: "Paquetes leídos: {d}. No se han consultado OSV.dev ni el catálogo KEV porque el modo solo local está activado.", vFailSum: "Paquetes leídos: {d}. La consulta de vulnerabilidades ha fallado, así que no hay puntuación.", vPartSum: "Paquetes leídos: {d}. Solo se ha podido comprobar una parte, así que no hay puntuación. Avisos encontrados: {v}.",
      sevCritical: "Crítica", sevHigh: "Alta", sevMedium: "Media", sevLow: "Baja", gParts: "Componentes",
      gReport: "Notificar",
      gPrepare: "Preparar el CRA",
      gDocs: "Documentos",
      gLearn: "Aprender",
      navMenu: "Menú",
      proOnly: "Solo en el Kit Pro",
      haveKit: "Ya tengo el Kit Pro",
      haveKitNote: "Así se oculta la oferta. La web no tiene cuentas y no puede comprobar una compra: solo recuerda tu respuesta en este navegador.",
      boughtTitle: "Compra completada", boughtBtn: "Ir a mi descarga",
      boughtText: "Descarga el Kit Pro desde tus compras en Polar: escribe el correo que usaste al pagar y Polar te enviará un código. Después extrae el ZIP y abre CRAComply-Pro-Kit.html.",
      kitOwned: "Has indicado que ya tienes el Kit Pro, así que su oferta está oculta en este navegador. Para usarlo, abre CRAComply-Pro-Kit.html en la carpeta que descargaste.",
      kitBack: "Volver a mostrar la oferta", localData: "Datos locales",
      all: "Todo", search: "Filtrar paquete o CVE…", none: "Ningún hallazgo coincide con el filtro.", settled: "Decididos",
      vizCovTitle: "Cobertura del escaneo", vizCovEval: "{e} de {t} dependencias comprobadas", vizSevTitle: "Hallazgos por gravedad", vizSevClean: "0 hallazgos (limpio)", vizSevUneval: "Sin evaluar", vizLicTitle: "Perfil de licencias", vizLicPerm: "Permisivas", vizLicCopy: "Copyleft", vizLicUnk: "No reconocida", vizLicNone: "Sin indicar",
      chkSub: "{d} de {t} requisitos marcados como completos",
      gFilterAll: "Todas", gTopicAll: "Todos los temas", gTopicAnnex: "Anexo V y VII", gTopicStack: "Frameworks y stacks", gTopicSme: "Pymes y Art. 14", gSearch: "Buscar guías (ej. Next.js, Anexo VII, España)…", gCount: "Mostrando {n} de {t} guías",
      docPreviewBadge: "Declaración UE de Conformidad, anexo V", copyBtn: "Copiar vista previa", copiedBtn: "¡Copiado!",
      sessAsk: "Este archivo sustituye los productos y escaneos guardados en este navegador. Si quieres conservarlos, cancela y usa antes «Guardar progreso». ¿Continuar?",
      sessSave: "Guardar progreso (.json)", sessLoad: "Cargar progreso", sessSaved: "Archivo de sesión descargado.", sessLoaded: "Progreso restaurado ({n} elementos). Recargando…", sessBad: "Archivo de sesión no válido. Tus datos actuales se mantienen intactos.",
      cmdTrigger: "Búsqueda rápida…", cmdPlaceholder: "Ir a herramienta, guía, acción o idioma…", cmdAsk: "Preguntar al asistente: «{q}»", cmdSecNav: "Espacio de trabajo y herramientas", cmdSecAct: "Acciones rápidas", cmdSecGuides: "Guías CRA UE (59)",
      cmdActDemo: "Ejecutar Demo npm", cmdActPriv: "Activar o desactivar el modo solo local", cmdActTheme: "Cambiar tema Claro / Oscuro",
      rmTitle: "Pasos para preparar el CRA", rmStep1: "Alcance y clase", rmStep2: "SBOM y KEV", rmStep3: "Lista del anexo I", rmStep4: "Expediente V / VII", rmDone: "Listo", rmInProg: "En curso", rmPending: "Pendiente", rmOffline: "Solo local",
      archTitle: "Qué sale de tu navegador", archSub: "Tu archivo no se sube a ningún sitio. Si escaneas un repositorio de GitHub, su nombre se envía a GitHub. La revisión de mantenimiento pregunta a deps.dev.", archN1: "Tu archivo", archN1s: "Lockfile, manifiesto o SBOM", archN2: "Tu navegador", archN2s: "Hash, SBOM y licencias", archN3: "OSV.dev y FIRST", archN3s: "Nombres de paquetes, versiones y CVE. Nada en modo local.",
      delivTitle: "Qué incluye el Kit Pro de 39\u00a0€", delivSub: "Creas los archivos en tu propio ordenador. Sin suscripción.",
      deliv1t: "Anexo VII en Word (.docx)", deliv1s: "Un documento editable: Anexo VII, declaración del Anexo V, avisos del Artículo 14 y SECURITY.md",
      deliv2t: "Libro de Excel con 4 hojas (.xlsx)", deliv2s: "Requisitos, tareas, proveedores y decisiones",
      deliv3t: "OpenVEX v0.2 y CycloneDX 1.6", deliv3s: "Tu decisión sobre cada vulnerabilidad y la lista de componentes, en formatos estándar",
      deliv4t: "App offline y escáner de línea de comandos", deliv4s: "Funciona desde un archivo local, para varios productos, con escáner Python y workflow de GitHub Actions",
      delivBtn: "Probar la demo del Kit Pro (datos ficticios)",
      
      ciTitle: "Busca el CSIRT de tu país", ciSub: "Es el CSIRT del país de tu establecimiento principal en la UE: donde se toman sobre todo las decisiones de ciberseguridad de tus productos (art. 14.7).", ciPick: "País de tu establecimiento principal", ciNone: "Elige un país", ciOpen: "Abrir la página de contacto del CSIRT: {country}", ciWhen: "La notificación se hace en la plataforma de ENISA. Contacta directamente con el CSIRT para preguntar algo, corregir una notificación o si la plataforma no funciona y no puede esperar.", ciSource: "Lista de ENISA de los CSIRT coordinadores, actualizada el 10 de septiembre de 2026",
      poTitle: "Prepara el texto para el portal de ENISA", poSub: "Las mismas preguntas que hace el portal en cada paso. El portal solo admite inglés, así que escribe las respuestas en inglés. Lo que escribas aquí no se envía ni se guarda.", poPick: "Rellenar con tu último análisis", poPickNone: "Elige una vulnerabilidad", poStep1: "24 h", poStep2: "72 h", poStep3: "Informe final", poMissing: "Falta por rellenar: {list}", poReady: "Está todo lo que el portal exige en este paso.", poCopy: "Copiar este paso", poCopied: "Texto copiado", poOptional: "opcional", poChoose: "Elige", poYes: "Sí", poNo: "No", poUnknown: "No se sabe", poNoteLogin: "Crea ya tu cuenta de EU Login con verificación en dos pasos. ENISA aconseja registrarse en el portal solo cuando tengas algo que notificar.", poNoteClock: "El portal puede dar por vencidas las 72 h antes de tiempo: cuenta 48 h desde que enviaste el aviso inicial. El plazo legal corre desde que tuviste conocimiento.", poNoteVol: "El portal todavía no permite notificar de forma voluntaria.", poNoteSource: "Basado en el glosario del portal de ENISA v1.8, del 21 de diciembre de 2026. Si el portal pide otra cosa, haz caso al portal.", poPortal: "Abrir el portal de ENISA", poGloss: "Glosario de ENISA", a14KindL: "¿Qué vas a notificar?", a14KindV: "Vulnerabilidad explotada", a14KindI: "Incidente grave", a14Sent: "Notificación de 72 h enviada (opcional)", a14NoSent: "Empieza a contar al enviar la notificación de 72 h", a14S3i: "Informe final: un mes desde la notificación de 72 h", pf_title: "Título", pf_summary: "Resumen de lo ocurrido", pf_product: "Nombre del producto", pf_version: "Versión del producto", pf_aware: "Cuándo tuviste conocimiento", pf_states: "Estados miembros donde se vende", pf_component: "Componente afectado", pf_cve: "Identificador CVE", pf_unlawful: "¿Se sospecha un acto ilícito o malicioso?", pf_unlawfulWhy: "Motivo de la sospecha", pf_general: "Información general", pf_assessment: "Evaluación inicial del incidente", pf_measures: "Medidas que has tomado", pf_userMeasures: "Medidas que pueden tomar los usuarios", pf_severity: "Gravedad", pf_impact: "Impacto que ha tenido", pf_fixDate: "Cuándo hubo corrección", pf_fixDetails: "Qué cambia la corrección", pf_actor: "Quién la explota, si lo sabes", pf_mitigation: "Medidas aplicadas y en curso", pf_cause: "Tipo de amenaza o causa de origen",
      osTitle: "¿Publicas software libre?", osSub: "Cuatro preguntas como mucho. Solo cuenta como software libre si cualquiera puede obtener el código, usarlo, cambiarlo y compartirlo. Tus respuestas no se guardan ni se envían.", os_control: "¿Lo publicas tú y decides qué entra en cada versión?", os_who: "¿Quién lo publica?", osPerson: "Una persona, en su nombre", osCompany: "Una empresa u otra organización", osNonprofit: "Una entidad sin ánimo de lucro que dedica a sus fines todo lo que gana tras cubrir gastos", os_money: "¿Ganas dinero con él?", os_moneyHelp: "Sí: un precio, una edición de pago, actualizaciones solo para quien paga o dona, anuncios o comisiones dentro, o pedir datos personales que no hacen falta para que funcione. No: donaciones voluntarias, formación o consultoría opcional, o dinero recibido para desarrollarlo.", os_support: "¿Le das apoyo de forma continuada y está pensado para usarse también en productos comerciales?", osReuse: "Si metes este software en un producto que vendes, ese producto sí tiene que cumplir, y debes comprobar las piezas que incluyes (art. 13(5)).", osSource: "Según los puntos 40 a 88 de la guía de la Comisión. No es asesoramiento legal.", os_contributorT: "Solo colaboras: el CRA no se te aplica", os_contributorD: "Las obligaciones son de quien publica el proyecto y decide sus versiones, no de quien envía código.", os_makerT: "Cuentas como su fabricante", os_makerD: "Al venderlo se te aplica el CRA entero: sigue con las clases de abajo. Si además publicas una edición gratuita, esa se valora aparte. Si el precio solo cubre tus gastos, lee el punto 58 de la guía.", os_personT: "El CRA no se te aplica", os_personD: "Una persona que no gana dinero con su software libre no es ni fabricante ni administrador. Repite esto si empiezas a cobrar. Aun así, conviene decir dónde avisar de vulnerabilidades.", os_stewardT: "Probablemente eres su administrador", os_stewardD: "Tus obligaciones son más ligeras (art. 24): una política de seguridad, cooperar con las autoridades y, según el apoyo que des, notificar. Todo ello desde el 11 de diciembre de 2027. Sin marcado CE y sin multas del CRA.", os_noneT: "Probablemente el CRA no te impone obligaciones por este software", os_noneD: "No se vende y no le das el apoyo propio de un administrador. Repite esto si cambia cualquiera de las dos cosas.", os_unsureT: "Todavía no se puede decidir", os_unsureD: "Apunta quién decide las versiones, qué ganas y qué apoyo das, y compáralo con la guía. Si hay dinero de por medio, consulta a un profesional antes de descartarlo.",
      stTitle: "Crea tu archivo security.txt", stSub: "El archivo estándar (RFC 9116) que dice a quien encuentre un fallo cómo escribirte. Lo que escribas no se guarda ni se envía.", stContact: "Dónde avisarte de un fallo", stContactH: "Correo, dirección https:// o teléfono. Con uno compartido, como security@, no publicas el de una persona.", stSite: "Tu web", stPolicy: "Página con tu política de divulgación", stLangs: "Idiomas en los que respondes", stExpires: "Válido hasta", stNoContact: "Escribe dónde te pueden avisar de un fallo.", stBadContact: "El contacto debe ser un correo, una dirección que empiece por https:// o un teléfono con su prefijo (+).", stBadPolicy: "La página de la política debe ser una dirección completa que empiece por https://.", stBadSite: "Esa web no parece correcta. Escríbela como example.com.", stBadLangs: "Escribe los idiomas como códigos separados por comas: es, en.", stBadDate: "Elige una fecha que no haya pasado.", stFar: "Elige una fecha dentro de un año: lo recomienda el estándar, para que nadie use un contacto antiguo.", stReady: "El archivo está listo.", stDownload: "Descargar security.txt", stCopy: "Copiar el texto", stCopied: "Texto copiado", stRemind: "Recordatorio para renovarlo", stCal: "Renovar security.txt", stCalText: "Caduca el {d}. Comprueba que el contacto funciona y publica un archivo nuevo.", stNotePlace: "Súbelo a tu web para que se abra en /.well-known/security.txt con https.", stNoteLaw: "El CRA no exige este archivo. Exige una dirección para recibir avisos y una política de divulgación (anexo I, parte II), y esta es una forma habitual de mostrar ambas.", stNoteAlive: "Los usuarios deben poder llegar también a una persona: el punto de contacto no puede ser solo una herramienta automática (art. 13(17)).",
      miTitle: "¿Es un incidente grave?", miSub: "Dos preguntas como mucho. Tus respuestas no se guardan ni se envían.", mi_protects: "¿Perjudica, o podría perjudicar, la capacidad de tu producto para proteger datos o funciones importantes?", mi_code: "¿Ha hecho, o podría hacer, que entre o se ejecute código malicioso en el producto o en los sistemas de un usuario?", miSource: "Según el artículo 14(5) del CRA. No es asesoramiento legal.", mi_severeT: "Sí: es grave, notifícalo en el portal de ENISA", mi_severeD: "Las 24 horas cuentan desde que tuviste conocimiento, no desde que lees esto. Pon esa fecha y hora más abajo.", mi_notsevereT: "No encaja en ningún caso: de momento no es obligatorio notificarlo", mi_notsevereD: "Apunta qué ha pasado y por qué no es grave. Si averiguas algo más, vuelve a responder. Si alguien ha explotado una vulnerabilidad de tu producto, mira también la otra pestaña.", mi_investigateT: "Investígalo ahora", mi_investigateD: "La duda no quita la obligación: evalúalo de inmediato. Apunta cuándo empezaste y qué encuentras. Las 24 horas empiezan cuando tengas una certeza razonable de que encaja en uno de los dos casos.",
      mrTitle: "¿Tienes que notificar?", mrSub: "Tres preguntas como mucho. Tus respuestas no se guardan ni se envían.", mr_inside: "¿Está la versión vulnerable en tu producto, o en alguna versión que tus clientes sigan usando?", mr_reach: "¿Se puede explotar en tu producto?", mr_used: "¿Tienes pruebas fiables de que alguien la ha explotado en tu producto?", mrYes: "Sí", mrNo: "No", mrUnsure: "No lo sé", mrSource: "Según los puntos 213 a 218 de la guía de la Comisión. No es asesoramiento legal.", mr_reportT: "Sí: notifícalo en el portal de ENISA", mr_reportD: "Las 24 horas cuentan desde que tuviste una certeza razonable, no desde que lees esto. Pon esa fecha y hora más abajo.", mr_notoursT: "No está en tu producto: no hay nada que notificar", mr_notoursD: "Apunta qué versiones has mirado. Si el aviso cambia, vuelve a comprobarlo.", mr_unreachableT: "No es obligatorio notificar", mr_unreachableD: "Si no se puede explotar en tu producto, no cuenta como explotada en él. Apunta por qué, corrígela cuando puedas y avisa a quien mantiene el componente si aún no lo sabe.", mr_unusedT: "De momento no es obligatorio notificar", mr_unusedD: "Los ataques a otros no te obligan a notificar, pero sí tienes que tratar la vulnerabilidad. Corrígela pronto y vigila si hay señales de ataque: si alguno llega a tu producto, empiezan las 24 horas.", mr_investigateT: "Investígalo ahora", mr_investigateD: "La duda no quita la obligación: la evaluación tiene que ser inmediata. Apunta cuándo empezaste y qué encuentras. En cuanto tengas una certeza razonable de que la están explotando en tu producto, empiezan las 24 horas.",
      a14Guide: "Leer la guía del artículo 14", a14Slug: "articulo-14-notificar-enisa-24-horas-cra", a14Title: "Calculadora de plazos del artículo 14", a14Sub: "Las horas están en tu hora local; la cronología copiada, en UTC.", a14Lbl: "Tuviste conocimiento (tu hora local)", a14S1: "Aviso inicial en 24 h", a14S2: "Notificación en 72 h", a14S3: "Informe final: 14 días desde la corrección o mitigación", a14Copy: "Copiar cronología", a14Copied: "¡Cronología copiada!", a14Note: "Vulnerabilidades explotadas: art. 14(2). Incidentes graves: art. 14(4). La notificación oficial corresponde al fabricante.", a14Fix: "Corrección o mitigación disponible (opcional)", a14NoFix: "Empieza a contar cuando haya corrección o mitigación",
      f64Title: "Multas máximas según el artículo 64", f64Sub: "Máximos legales del Reglamento (UE) 2024/2847 para tu facturación", f64Lbl: "Facturación global anual (€)", f64T1: "Anexo I y artículos 13 y 14 (2,5 % o 15 M€)", f64T2: "Otras obligaciones del CRA (2 % o 10 M€)", f64T3: "Información incorrecta a las autoridades (1 % o 5 M€)", f64Note: "Se aplica el importe mayor de los dos. Las autoridades deben tener en cuenta el tamaño de la empresa. Las micro y pequeñas empresas no reciben multa por incumplir el plazo de 24 h (art. 64.10). No es asesoramiento legal.",
      copyExecBtn: "Copiar resumen", copyExecOk: "Resumen copiado" },
    de: { kevTitle: "Neu ausgenutzte Schwachstellen", kevTracked: "erfasst", fmtLine: "Unterstützt Lockfiles für npm, PyPI, Go, Rust, PHP, Java, .NET, Ruby, Dart, Elixir, Swift und C/C++, dazu CycloneDX und SPDX", viewAll: "Alle anzeigen", today: "heute", dAgo: "vor {n} T.", ransom: "Ransomware", kevOffline: "KEV-Feed offline nicht verfügbar.",
      planBefore: "Vor dem Update: {n} Punkte prüfen", planTitle: "Behebungsplan", planSub: "Nach Risiko sortiert. Ziel: niedrigste Version, die alle behebbaren Meldungen schließt", byPkg: "Nach Paket", allAdv: "Alle Meldungen", upgradeTo: "Aktualisieren auf", bigJump: "großer Sprung", adv1: "1 Meldung", advN: "{n} Meldungen", fixedIn: "Behoben in {v}", noFix: "Kein Fix veröffentlicht", checkAdv: "Meldung prüfen", transitive: "transitiv", devOnly: "Entwicklung", direct: "direkt", epss: "Exploit-Wahrscheinlichkeit {p}", copyPlan: "Plan kopieren (Markdown)", sevUnknown: "Ohne Bewertung",
      vGood: "Keine bekannten Schwachstellen", vClosed: "Alle Meldungen geprüft", vClosedSum: "Keine offene Meldung. Als nicht betroffen oder behoben markiert: {v}. Geprüfte Pakete: {d}.", vAttn: "Handlungsbedarf", vCrit: "Gefährdet", vUneval: "Nicht geprüft", vPartial: "Teilweise Abdeckung", vSum: "Meldungen: <b>{v}</b> · Betroffene Pakete: <b>{p}</b> von {d} · Aktiv ausgenutzt: <b>{k}</b>", planMore: "{n} weitere anzeigen", planShown: "{n} von {t} Paketen angezeigt. „{c}“ enthält alle.", planNone: "Für die geprüften Abhängigkeiten sind keine Updates vorzuschlagen.", vNone1: "Keine bekannten Schwachstellen im geprüften Paket.", vNone: "Keine bekannten Schwachstellen in {d} Paketen.", vOfflineSum: "Gelesene Pakete: {d}. OSV.dev und der KEV-Katalog wurden nicht abgefragt, weil der Nur-Lokal-Modus aktiv ist.", vFailSum: "Gelesene Pakete: {d}. Die Schwachstellenabfrage ist fehlgeschlagen, daher gibt es keinen Wert.", vPartSum: "Gelesene Pakete: {d}. Nur ein Teil konnte geprüft werden, daher gibt es keinen Wert. Gefundene Meldungen: {v}.",
      sevCritical: "Kritisch", sevHigh: "Hoch", sevMedium: "Mittel", sevLow: "Niedrig", gParts: "Komponenten",
      gReport: "Melden",
      gPrepare: "CRA vorbereiten",
      gDocs: "Dokumente",
      gLearn: "Lernen",
      navMenu: "Menü",
      proOnly: "Nur im Pro-Kit",
      haveKit: "Ich habe das Pro-Kit schon",
      haveKitNote: "Damit wird das Angebot ausgeblendet. Die Website hat keine Konten und kann einen Kauf nicht prüfen: Sie merkt sich Ihre Antwort nur in diesem Browser.",
      boughtTitle: "Kauf abgeschlossen", boughtBtn: "Zu meinem Download",
      boughtText: "Laden Sie das Pro-Kit über Ihre Käufe bei Polar herunter: Geben Sie die E-Mail-Adresse aus dem Bezahlvorgang ein, Polar schickt Ihnen dann einen Code. Entpacken Sie danach die ZIP-Datei und öffnen Sie CRAComply-Pro-Kit.html.",
      kitOwned: "Sie haben angegeben, dass Sie das Pro-Kit haben. Das Angebot ist deshalb in diesem Browser ausgeblendet. Öffnen Sie CRAComply-Pro-Kit.html im heruntergeladenen Ordner, um es zu benutzen.",
      kitBack: "Angebot wieder anzeigen", localData: "Lokale Daten",
      all: "Alle", search: "Paket oder CVE filtern…", none: "Keine Treffer für diesen Filter.", settled: "Entschieden",
      vizCovTitle: "Scan-Abdeckung", vizCovEval: "{e} von {t} Abhängigkeiten geprüft", vizSevTitle: "Funde nach Schweregrad", vizSevClean: "0 Funde (sauber)", vizSevUneval: "Nicht geprüft", vizLicTitle: "Lizenzprofil", vizLicPerm: "Permissiv", vizLicCopy: "Copyleft", vizLicUnk: "Nicht erkannt", vizLicNone: "Nicht angegeben",
      chkSub: "{d} von {t} Anforderungen als erledigt markiert",
      gFilterAll: "Alle", gTopicAll: "Alle Themen", gTopicAnnex: "Anhang V und VII", gTopicStack: "Frameworks und Stacks", gTopicSme: "KMU und Art. 14", gSearch: "Leitfäden suchen (z. B. Next.js, Anhang VII)…", gCount: "{n} von {t} Leitfäden angezeigt",
      docPreviewBadge: "EU-Konformitätserklärung, Anhang V", copyBtn: "Vorschau kopieren", copiedBtn: "Kopiert!",
      sessAsk: "Diese Datei ersetzt die in diesem Browser gespeicherten Produkte und Scans. Um sie zu behalten, brechen Sie ab und nutzen Sie zuerst „Fortschritt speichern“. Fortfahren?",
      sessSave: "Fortschritt speichern (.json)", sessLoad: "Fortschritt laden", sessSaved: "Sitzungsdatei heruntergeladen.", sessLoaded: "Fortschritt wiederhergestellt ({n} Einträge). Lädt neu…", sessBad: "Ungültige Sitzungsdatei. Bestehende Daten bleiben unverändert.",
      cmdTrigger: "Schnellsuche…", cmdPlaceholder: "Zu Tool, Leitfaden, Aktion oder Sprache springen…", cmdAsk: "Den Assistenten fragen: „{q}“", cmdSecNav: "Arbeitsbereich und Werkzeuge", cmdSecAct: "Schnellaktionen", cmdSecGuides: "EU-CRA-Leitfäden (59)",
      cmdActDemo: "npm-Demo-Scan starten", cmdActPriv: "Nur-Lokal-Modus ein- oder ausschalten", cmdActTheme: "Hell / Dunkel umschalten",
      rmTitle: "Schritte zur CRA-Vorbereitung", rmStep1: "Umfang und Klasse", rmStep2: "SBOM und KEV", rmStep3: "Checkliste Anhang I", rmStep4: "Anhang V / VII", rmDone: "Bereit", rmInProg: "In Arbeit", rmPending: "Ausstehend", rmOffline: "Nur lokal",
      archTitle: "Was Ihren Browser verlässt", archSub: "Ihre Datei wird nie hochgeladen. Beim Scan eines GitHub-Repositorys geht dessen Name an GitHub. Die Wartungsprüfung fragt deps.dev ab.", archN1: "Ihre Datei", archN1s: "Lockfile, Manifest oder SBOM", archN2: "Ihr Browser", archN2s: "Hash, SBOM und Lizenzen", archN3: "OSV.dev und FIRST", archN3s: "Paketnamen, Versionen und CVE-IDs. Nichts im lokalen Modus.",
      delivTitle: "Inhalt des Pro Kits für 39\u00a0€", delivSub: "Sie erstellen die Dateien auf Ihrem eigenen Computer. Kein Abo.",
      deliv1t: "Anhang VII in Word (.docx)", deliv1s: "Ein bearbeitbares Dokument: Anhang VII, Erklärung nach Anhang V, Meldungen nach Artikel 14 und SECURITY.md",
      deliv2t: "Excel-Arbeitsmappe mit 4 Blättern (.xlsx)", deliv2s: "Anforderungen, Aufgaben, Lieferanten und Entscheidungen",
      deliv3t: "OpenVEX v0.2 und CycloneDX 1.6", deliv3s: "Ihre Entscheidung zu jeder Schwachstelle und die Komponentenliste in Standardformaten",
      deliv4t: "Offline-App und Kommandozeilen-Scanner", deliv4s: "Läuft aus einer lokalen Datei, für mehrere Produkte, mit Python-Scanner und GitHub-Actions-Workflow",
      delivBtn: "Pro-Demo ausprobieren (fiktive Daten)",
      
      ciTitle: "CSIRT Ihres Landes finden", ciSub: "Zuständig ist das CSIRT des Landes Ihrer Hauptniederlassung in der EU: dort, wo die Entscheidungen zur Cybersicherheit Ihrer Produkte überwiegend fallen (Art. 14 Abs. 7).", ciPick: "Land Ihrer Hauptniederlassung", ciNone: "Land auswählen", ciOpen: "Kontaktseite des CSIRT öffnen: {country}", ciWhen: "Die Meldung selbst läuft über die ENISA-Plattform. Wenden Sie sich direkt an das CSIRT, wenn Sie eine Frage haben, eine Meldung korrigieren möchten oder die Plattform ausfällt und es nicht warten kann.", ciSource: "ENISA-Liste der koordinierenden CSIRTs, Stand 10. September 2026",
      poTitle: "Text für das ENISA-Portal vorbereiten", poSub: "Dieselben Fragen, die das Portal in jedem Schritt stellt. Das Portal akzeptiert nur Englisch, schreiben Sie Ihre Antworten daher auf Englisch. Ihre Eingaben werden weder gesendet noch gespeichert.", poPick: "Aus Ihrem letzten Scan übernehmen", poPickNone: "Schwachstelle wählen", poStep1: "24 h", poStep2: "72 h", poStep3: "Abschlussbericht", poMissing: "Noch erforderlich: {list}", poReady: "Alle Pflichtangaben dieses Schritts sind ausgefüllt.", poCopy: "Diesen Schritt kopieren", poCopied: "Text kopiert", poOptional: "optional", poChoose: "Wählen", poYes: "Ja", poNo: "Nein", poUnknown: "Unbekannt", poNoteLogin: "Legen Sie Ihr EU-Login-Konto mit Zwei-Faktor-Anmeldung schon jetzt an. ENISA empfiehlt, sich erst im Portal zu registrieren, wenn Sie etwas zu melden haben.", poNoteClock: "Das Portal zeigt die 72 h eventuell zu früh als abgelaufen an: Es zählt 48 h ab dem Versand der Frühwarnung. Die gesetzliche Frist läuft ab Kenntnis.", poNoteVol: "Freiwillige Meldungen sind im Portal noch nicht möglich.", poNoteSource: "Nach dem ENISA-Glossar zum Portal v1.8 vom 21. Dezember 2026. Fragt das Portal etwas anderes, gilt das Portal.", poPortal: "ENISA-Portal öffnen", poGloss: "ENISA-Glossar", a14KindL: "Was melden Sie?", a14KindV: "Ausgenutzte Schwachstelle", a14KindI: "Schwerwiegender Vorfall", a14Sent: "72-h-Meldung gesendet (optional)", a14NoSent: "Beginnt mit dem Versand der 72-h-Meldung", a14S3i: "Abschlussbericht: ein Monat nach der 72-h-Meldung", pf_title: "Titel", pf_summary: "Zusammenfassung des Vorfalls", pf_product: "Produktname", pf_version: "Produktversion", pf_aware: "Zeitpunkt der Kenntnis", pf_states: "Mitgliedstaaten, in denen es verkauft wird", pf_component: "Betroffene Komponente", pf_cve: "CVE-Kennung", pf_unlawful: "Besteht Verdacht auf eine rechtswidrige oder böswillige Handlung?", pf_unlawfulWhy: "Grund für den Verdacht", pf_general: "Allgemeine Informationen", pf_assessment: "Erste Bewertung des Vorfalls", pf_measures: "Ergriffene Maßnahmen", pf_userMeasures: "Maßnahmen für Nutzer", pf_severity: "Schweregrad", pf_impact: "Bisherige Auswirkungen", pf_fixDate: "Zeitpunkt der Korrektur", pf_fixDetails: "Was die Korrektur ändert", pf_actor: "Wer sie ausnutzt, falls bekannt", pf_mitigation: "Umgesetzte und laufende Maßnahmen", pf_cause: "Art der Bedrohung oder Ursache",
      osTitle: "Veröffentlichen Sie Open Source?", osSub: "Höchstens vier Fragen. Als Open Source zählt nur, was jeder erhalten, nutzen, ändern und weitergeben darf. Ihre Antworten werden weder gespeichert noch gesendet.", os_control: "Veröffentlichen Sie die Software und entscheiden Sie, was in jede Version kommt?", os_who: "Wer veröffentlicht sie?", osPerson: "Eine Person im eigenen Namen", osCompany: "Ein Unternehmen oder eine andere Organisation", osNonprofit: "Eine gemeinnützige Organisation, die alle Einnahmen nach Kosten für ihre gemeinnützigen Ziele verwendet", os_money: "Verdienen Sie damit Geld?", os_moneyHelp: "Ja: ein Preis, eine kostenpflichtige Ausgabe, Updates nur für Zahlende oder Spender, Werbung oder Provisionen darin oder die Abfrage personenbezogener Daten, die für die Funktion nicht nötig sind. Nein: freiwillige Spenden, optionale Schulung oder Beratung oder Geld für die Entwicklung.", os_support: "Unterstützen Sie die Software dauerhaft, und ist sie auch für den Einsatz in kommerziellen Produkten gedacht?", osReuse: "Wenn Sie diese Software in ein Produkt einbauen, das Sie verkaufen, muss dieses Produkt den CRA erfüllen, und Sie müssen die enthaltenen Teile prüfen (Art. 13(5)).", osSource: "Nach den Punkten 40 bis 88 der Leitlinien der Kommission. Keine Rechtsberatung.", os_contributorT: "Sie tragen nur bei: Der CRA gilt nicht für Sie", os_contributorD: "Die Pflichten treffen, wer das Projekt veröffentlicht und über die Versionen entscheidet, nicht, wer Code einreicht.", os_makerT: "Sie gelten als Hersteller", os_makerD: "Durch den Verkauf gilt der CRA in vollem Umfang: Machen Sie mit den Klassen unten weiter. Eine zusätzliche kostenlose Ausgabe wird getrennt beurteilt. Deckt der Preis nur Ihre Kosten, lesen Sie Punkt 58 der Leitlinien.", os_personT: "Der CRA gilt nicht für Sie", os_personD: "Wer als Person mit seiner Open Source kein Geld verdient, ist weder Hersteller noch Verwalter. Wiederholen Sie dies, wenn Sie Geld verlangen. Eine Meldestelle für Schwachstellen ist trotzdem sinnvoll.", os_stewardT: "Sie sind wahrscheinlich Verwalter dieser Software", os_stewardD: "Ihre Pflichten sind leichter (Art. 24): eine Sicherheitsrichtlinie, Zusammenarbeit mit den Behörden und, je nach Art Ihrer Unterstützung, Meldungen. All das gilt ab dem 11. Dezember 2027. Keine CE-Kennzeichnung und keine CRA-Bußgelder.", os_noneT: "Der CRA legt Ihnen für diese Software wahrscheinlich keine Pflichten auf", os_noneD: "Sie wird nicht verkauft, und Sie unterstützen sie nicht so, wie es ein Verwalter tut. Wiederholen Sie dies, wenn sich eines davon ändert.", os_unsureT: "Das lässt sich noch nicht entscheiden", os_unsureD: "Notieren Sie, wer über Versionen entscheidet, was Sie einnehmen und welche Unterstützung Sie leisten, und vergleichen Sie es mit den Leitlinien. Wenn Geld im Spiel ist, fragen Sie fachlichen Rat, bevor Sie den CRA ausschließen.",
      stTitle: "Ihre security.txt erstellen", stSub: "Die Standarddatei (RFC 9116), die jedem, der eine Schwachstelle findet, sagt, wie er Sie erreicht. Ihre Eingaben werden weder gespeichert noch gesendet.", stContact: "Kontakt für Meldungen", stContactH: "E-Mail, https://-Adresse oder Telefon. Mit einer gemeinsamen Adresse wie security@ veröffentlichen Sie keine persönliche.", stSite: "Ihre Website", stPolicy: "Seite mit Ihrer Offenlegungsrichtlinie", stLangs: "Sprachen, in denen Sie antworten", stExpires: "Gültig bis", stNoContact: "Geben Sie an, wo man Ihnen Schwachstellen melden kann.", stBadContact: "Der Kontakt muss eine E-Mail, eine mit https:// beginnende Adresse oder eine Telefonnummer mit Ländervorwahl (+) sein.", stBadPolicy: "Die Seite der Richtlinie muss eine vollständige, mit https:// beginnende Adresse sein.", stBadSite: "Diese Website stimmt nicht. Schreiben Sie sie wie example.com.", stBadLangs: "Geben Sie die Sprachen als Codes mit Komma an, etwa de, en.", stBadDate: "Wählen Sie ein Datum in der Zukunft.", stFar: "Wählen Sie ein Datum innerhalb eines Jahres. Der Standard empfiehlt das, damit niemand einen alten Kontakt nutzt.", stReady: "Die Datei ist fertig.", stDownload: "security.txt herunterladen", stCopy: "Text kopieren", stCopied: "Text kopiert", stRemind: "Kalendererinnerung zum Erneuern", stCal: "security.txt erneuern", stCalText: "Sie läuft am {d} ab. Prüfen Sie den Kontakt und veröffentlichen Sie eine neue Datei.", stNotePlace: "Laden Sie sie so hoch, dass sie auf Ihrer Website unter /.well-known/security.txt per https erreichbar ist.", stNoteLaw: "Der CRA verlangt diese Datei nicht. Er verlangt eine Kontaktadresse für Meldungen und eine Offenlegungsrichtlinie (Anhang I Teil II); die Datei ist ein üblicher Weg, beides zu zeigen.", stNoteAlive: "Nutzer müssen auch einen Menschen erreichen: Die Kontaktstelle darf nicht nur aus automatischen Werkzeugen bestehen (Art. 13(17)).",
      miTitle: "Ist es ein schwerwiegender Vorfall?", miSub: "Höchstens zwei Fragen. Ihre Antworten werden weder gespeichert noch gesendet.", mi_protects: "Beeinträchtigt er die Fähigkeit Ihres Produkts, wichtige Daten oder Funktionen zu schützen, oder könnte er es tun?", mi_code: "Hat er dazu geführt oder könnte er dazu führen, dass Schadcode in das Produkt oder in Systeme eines Nutzers gelangt oder dort läuft?", miSource: "Nach Artikel 14(5) des CRA. Keine Rechtsberatung.", mi_severeT: "Ja: Er ist schwerwiegend, melden Sie ihn im ENISA-Portal", mi_severeD: "Die 24 Stunden laufen ab dem Moment, in dem Sie davon Kenntnis hatten, nicht erst ab jetzt. Tragen Sie Datum und Uhrzeit unten ein.", mi_notsevereT: "Keiner der beiden Fälle trifft zu: vorerst keine Meldepflicht", mi_notsevereD: "Notieren Sie, was passiert ist und warum es nicht schwerwiegend ist. Erfahren Sie mehr, antworten Sie erneut. Wurde eine Schwachstelle Ihres Produkts ausgenutzt, prüfen Sie auch den anderen Reiter.", mi_investigateT: "Untersuchen Sie es jetzt", mi_investigateD: "Ein Zweifel hebt die Pflicht nicht auf: Bewerten Sie den Vorfall sofort. Notieren Sie, wann Sie begonnen haben und was Sie finden. Die 24 Stunden beginnen, sobald Sie hinreichend sicher sind, dass einer der beiden Fälle zutrifft.",
      mrTitle: "Müssen Sie melden?", mrSub: "Höchstens drei Fragen. Ihre Antworten werden weder gespeichert noch gesendet.", mr_inside: "Steckt die anfällige Version in Ihrem Produkt oder in einer Version, die Ihre Kunden noch nutzen?", mr_reach: "Lässt sie sich in Ihrem Produkt ausnutzen?", mr_used: "Haben Sie verlässliche Hinweise, dass sie in Ihrem Produkt ausgenutzt wurde?", mrYes: "Ja", mrNo: "Nein", mrUnsure: "Weiß ich nicht", mrSource: "Nach den Punkten 213 bis 218 der Leitlinien der Kommission. Keine Rechtsberatung.", mr_reportT: "Ja: Melden Sie es im ENISA-Portal", mr_reportD: "Die 24 Stunden laufen ab dem Moment, in dem Sie hinreichend sicher waren, nicht erst ab jetzt. Tragen Sie Datum und Uhrzeit unten ein.", mr_notoursT: "Nicht in Ihrem Produkt: nichts zu melden", mr_notoursD: "Notieren Sie, welche Versionen Sie geprüft haben. Ändert sich der Hinweis, prüfen Sie erneut.", mr_unreachableT: "Eine Meldung ist nicht vorgeschrieben", mr_unreachableD: "Ist sie in Ihrem Produkt nicht ausnutzbar, gilt sie dort nicht als aktiv ausgenutzt. Notieren Sie den Grund, beheben Sie sie bei Gelegenheit und informieren Sie den Betreuer der Komponente, falls er sie noch nicht kennt.", mr_unusedT: "Eine Meldung ist vorerst nicht vorgeschrieben", mr_unusedD: "Angriffe auf andere verpflichten Sie nicht zur Meldung, behandeln müssen Sie die Schwachstelle trotzdem. Beheben Sie sie bald und achten Sie auf Angriffszeichen: Trifft es Ihr Produkt, beginnen die 24 Stunden.", mr_investigateT: "Untersuchen Sie es jetzt", mr_investigateD: "Ein Zweifel hebt die Pflicht nicht auf: Die Bewertung muss sofort erfolgen. Notieren Sie Beginn und Ergebnisse. Sobald Sie hinreichend sicher sind, dass sie in Ihrem Produkt ausgenutzt wird, beginnen die 24 Stunden.",
      a14Guide: "Leitfaden zu Artikel 14 lesen", a14Slug: "artikel-14-enisa-meldung-24-stunden-cra", a14Title: "Fristenrechner für Artikel 14", a14Sub: "Zeiten in Ihrer Ortszeit, der kopierte Zeitplan in UTC.", a14Lbl: "Kenntnis erlangt (Ihre Ortszeit)", a14S1: "Frühwarnung innerhalb von 24 h", a14S2: "Meldung innerhalb von 72 h", a14S3: "Abschlussbericht: 14 Tage nach der Korrektur oder Abhilfe", a14Copy: "Zeitplan kopieren", a14Copied: "Zeitplan kopiert!", a14Note: "Ausgenutzte Schwachstellen: Art. 14(2). Schwerwiegende Vorfälle: Art. 14(4). Für die offizielle Meldung bleibt der Hersteller verantwortlich.", a14Fix: "Korrektur oder Abhilfe verfügbar (optional)", a14NoFix: "Beginnt, sobald eine Korrektur oder Abhilfe verfügbar ist",
      f64Title: "Höchstbußen nach Artikel 64", f64Sub: "Gesetzliche Höchstbeträge der Verordnung (EU) 2024/2847 für Ihren Umsatz", f64Lbl: "Weltweiter Jahresumsatz (€)", f64T1: "Anhang I und Artikel 13 und 14 (2,5 % oder 15 Mio. €)", f64T2: "Sonstige CRA-Pflichten (2 % oder 10 Mio. €)", f64T3: "Falsche Angaben gegenüber Behörden (1 % oder 5 Mio. €)", f64Note: "Es gilt der höhere der beiden Beträge. Behörden müssen die Unternehmensgröße berücksichtigen. Kleinst- und Kleinunternehmen erhalten kein Bußgeld, wenn sie die 24-Stunden-Frist versäumen (Art. 64 Abs. 10). Keine Rechtsberatung.",
      copyExecBtn: "Zusammenfassung kopieren", copyExecOk: "Zusammenfassung kopiert" },
    fr: { kevTitle: "Vulnérabilités récemment exploitées", kevTracked: "suivies", fmtLine: "Prend en charge les lockfiles npm, PyPI, Go, Rust, PHP, Java, .NET, Ruby, Dart, Elixir, Swift et C/C++, ainsi que CycloneDX et SPDX", viewAll: "Tout voir", today: "aujourd'hui", dAgo: "il y a {n} j", ransom: "Ransomware", kevOffline: "Flux KEV indisponible hors ligne.",
      planBefore: "Avant la mise à jour : {n} points à vérifier", planTitle: "Plan de correction", planSub: "Classé par risque. Cible : la version la plus basse qui corrige tous les avis disposant d'un correctif", byPkg: "Par paquet", allAdv: "Tous les avis", upgradeTo: "Passer à", bigJump: "grand saut", adv1: "1 avis", advN: "{n} avis", fixedIn: "Corrigé en {v}", noFix: "Aucun correctif publié", checkAdv: "Consulter l'avis", transitive: "transitive", devOnly: "développement", direct: "directe", epss: "Probabilité d'exploitation {p}", copyPlan: "Copier le plan (Markdown)", sevUnknown: "Non classé",
      vGood: "Aucune vulnérabilité connue", vClosed: "Tous les avis examinés", vClosedSum: "Aucun avis ouvert. Marqués comme non affectés ou corrigés : {v}. Paquets vérifiés : {d}.", vAttn: "À surveiller", vCrit: "À risque", vUneval: "Non évalué", vPartial: "Couverture partielle", vSum: "Avis : <b>{v}</b> · Paquets concernés : <b>{p}</b> sur {d} · Activement exploités : <b>{k}</b>", planMore: "Afficher {n} de plus", planShown: "{n} paquets affichés sur {t}. « {c} » les inclut tous.", planNone: "Aucune mise à jour à proposer pour les dépendances vérifiées.", vNone1: "Aucune vulnérabilité connue dans le paquet vérifié.", vNone: "Aucune vulnérabilité connue dans {d} paquets.", vOfflineSum: "Paquets lus : {d}. OSV.dev et le catalogue KEV n'ont pas été consultés, car le mode strictement local est activé.", vFailSum: "Paquets lus : {d}. La recherche de vulnérabilités a échoué, il n'y a donc pas de score.", vPartSum: "Paquets lus : {d}. Une partie seulement a pu être vérifiée, il n'y a donc pas de score. Avis trouvés : {v}.",
      sevCritical: "Critique", sevHigh: "Élevée", sevMedium: "Moyenne", sevLow: "Faible", gParts: "Composants",
      gReport: "Notifier",
      gPrepare: "Préparer le CRA",
      gDocs: "Documents",
      gLearn: "Apprendre",
      navMenu: "Menu",
      proOnly: "Uniquement dans le Kit Pro",
      haveKit: "J’ai déjà le Kit Pro",
      haveKitNote: "L’offre sera masquée. Le site n’a pas de comptes et ne peut pas vérifier un achat : il retient seulement votre réponse dans ce navigateur.",
      boughtTitle: "Achat terminé", boughtBtn: "Accéder à mon téléchargement",
      boughtText: "Téléchargez le Kit Pro depuis vos achats sur Polar : saisissez l’adresse e-mail utilisée lors du paiement et Polar vous enverra un code. Extrayez ensuite le ZIP et ouvrez CRAComply-Pro-Kit.html.",
      kitOwned: "Vous avez indiqué avoir le Kit Pro : l’offre est donc masquée dans ce navigateur. Pour l’utiliser, ouvrez CRAComply-Pro-Kit.html dans le dossier téléchargé.",
      kitBack: "Afficher de nouveau l’offre", localData: "Données locales",
      all: "Tout", search: "Filtrer paquet ou CVE…", none: "Aucun résultat pour ce filtre.", settled: "Tranchées",
      vizCovTitle: "Couverture du scan", vizCovEval: "{e} dépendances vérifiées sur {t}", vizSevTitle: "Résultats par gravité", vizSevClean: "0 alerte (propre)", vizSevUneval: "Non évalué", vizLicTitle: "Profil de licences", vizLicPerm: "Permissives", vizLicCopy: "Copyleft", vizLicUnk: "Non reconnue", vizLicNone: "Non indiquée",
      chkSub: "{d} sur {t} exigences marquées complètes",
      gFilterAll: "Tous", gTopicAll: "Tous les thèmes", gTopicAnnex: "Annexe V et VII", gTopicStack: "Frameworks et stacks", gTopicSme: "PME et Art. 14", gSearch: "Rechercher un guide (ex. Next.js, Annexe VII)…", gCount: "{n} sur {t} guides affichés",
      docPreviewBadge: "Déclaration UE de Conformité, annexe V", copyBtn: "Copier l'aperçu", copiedBtn: "Copié !",
      sessAsk: "Ce fichier remplace les produits et analyses enregistrés dans ce navigateur. Pour les garder, annulez et utilisez d’abord « Sauvegarder ». Continuer ?",
      sessSave: "Sauvegarder (.json)", sessLoad: "Restaurer session", sessSaved: "Fichier de session téléchargé.", sessLoaded: "Progression restaurée ({n} éléments). Rechargement…", sessBad: "Fichier de session invalide. Vos données actuelles sont intactes.",
      cmdTrigger: "Recherche rapide…", cmdPlaceholder: "Aller à un outil, guide, action ou langue…", cmdAsk: "Demander à l'assistant : « {q} »", cmdSecNav: "Espace de travail et outils", cmdSecAct: "Actions rapides", cmdSecGuides: "Guides CRA UE (59)",
      cmdActDemo: "Lancer la démo npm", cmdActPriv: "Activer ou désactiver le mode strictement local", cmdActTheme: "Changer thème Clair / Sombre",
      rmTitle: "Étapes de préparation au CRA", rmStep1: "Portée et classe", rmStep2: "SBOM et KEV", rmStep3: "Liste de l'annexe I", rmStep4: "Dossier V / VII", rmDone: "Prêt", rmInProg: "En cours", rmPending: "En attente", rmOffline: "Local seul",
      archTitle: "Ce qui quitte votre navigateur", archSub: "Votre fichier n'est jamais envoyé. Si vous analysez un dépôt GitHub, son nom est transmis à GitHub. La vérification de maintenance interroge deps.dev.", archN1: "Votre fichier", archN1s: "Lockfile, manifeste ou SBOM", archN2: "Votre navigateur", archN2s: "Empreinte, SBOM et licences", archN3: "OSV.dev et FIRST", archN3s: "Noms de paquets, versions et CVE. Rien en mode local.",
      delivTitle: "Contenu du Kit Pro à 39\u00a0€", delivSub: "Vous créez les fichiers sur votre propre ordinateur. Sans abonnement.",
      deliv1t: "Annexe VII en Word (.docx)", deliv1s: "Un document modifiable : annexe VII, déclaration de l'annexe V, notifications de l'article 14 et SECURITY.md",
      deliv2t: "Classeur Excel de 4 feuilles (.xlsx)", deliv2s: "Exigences, tâches, fournisseurs et décisions",
      deliv3t: "OpenVEX v0.2 et CycloneDX 1.6", deliv3s: "Votre décision sur chaque vulnérabilité et la liste des composants, dans des formats standard",
      deliv4t: "App hors ligne et scanner en ligne de commande", deliv4s: "Fonctionne depuis un fichier local, pour plusieurs produits, avec scanner Python et workflow GitHub Actions",
      delivBtn: "Essayer la démo du Kit Pro (données fictives)",
      
      ciTitle: "Trouver le CSIRT de votre pays", ciSub: "C’est le CSIRT du pays de votre établissement principal dans l’UE : là où sont principalement prises les décisions de cybersécurité de vos produits (art. 14(7)).", ciPick: "Pays de votre établissement principal", ciNone: "Choisissez un pays", ciOpen: "Ouvrir la page de contact du CSIRT : {country}", ciWhen: "La notification passe par la plateforme de l’ENISA. Contactez directement le CSIRT pour poser une question, corriger une notification ou si la plateforme est en panne et que cela ne peut pas attendre.", ciSource: "Liste ENISA des CSIRT coordinateurs, mise à jour le 10 septembre 2026",
      poTitle: "Préparer le texte pour le portail de l’ENISA", poSub: "Les mêmes questions que celles du portail à chaque étape. Le portail n’accepte que l’anglais : rédigez vos réponses en anglais. Rien de ce que vous écrivez ici n’est envoyé ni enregistré.", poPick: "Remplir depuis votre dernière analyse", poPickNone: "Choisir une vulnérabilité", poStep1: "24 h", poStep2: "72 h", poStep3: "Rapport final", poMissing: "Encore obligatoire : {list}", poReady: "Tout ce que le portail exige à cette étape est rempli.", poCopy: "Copier cette étape", poCopied: "Texte copié", poOptional: "facultatif", poChoose: "Choisir", poYes: "Oui", poNo: "Non", poUnknown: "Inconnu", poNoteLogin: "Créez dès maintenant votre compte EU Login avec validation en deux étapes. L’ENISA conseille de s’inscrire sur le portail seulement quand vous avez quelque chose à notifier.", poNoteClock: "Le portail peut indiquer trop tôt que les 72 h sont dépassées : il compte 48 h après l’envoi de l’alerte précoce. Le délai légal court depuis la prise de connaissance.", poNoteVol: "Le portail ne permet pas encore les notifications volontaires.", poNoteSource: "D’après le glossaire du portail de l’ENISA v1.8 du 21 décembre 2026. Si le portail demande autre chose, suivez le portail.", poPortal: "Ouvrir le portail de l’ENISA", poGloss: "Glossaire de l’ENISA", a14KindL: "Que notifiez-vous ?", a14KindV: "Vulnérabilité exploitée", a14KindI: "Incident grave", a14Sent: "Notification de 72 h envoyée (facultatif)", a14NoSent: "Débute à l’envoi de la notification de 72 h", a14S3i: "Rapport final : un mois après la notification de 72 h", pf_title: "Titre", pf_summary: "Résumé des faits", pf_product: "Nom du produit", pf_version: "Version du produit", pf_aware: "Moment de la prise de connaissance", pf_states: "États membres où il est vendu", pf_component: "Composant concerné", pf_cve: "Identifiant CVE", pf_unlawful: "Un acte illicite ou malveillant est-il suspecté ?", pf_unlawfulWhy: "Motif du soupçon", pf_general: "Informations générales", pf_assessment: "Évaluation initiale de l’incident", pf_measures: "Mesures que vous avez prises", pf_userMeasures: "Mesures que les utilisateurs peuvent prendre", pf_severity: "Gravité", pf_impact: "Impact constaté", pf_fixDate: "Date du correctif", pf_fixDetails: "Ce que change le correctif", pf_actor: "Qui l’exploite, si vous le savez", pf_mitigation: "Mesures appliquées et en cours", pf_cause: "Type de menace ou cause première",
      osTitle: "Publiez-vous un logiciel libre ?", osSub: "Quatre questions au plus. Un logiciel n'est libre que si chacun peut obtenir le code, l'utiliser, le modifier et le partager. Vos réponses ne sont ni enregistrées ni envoyées.", os_control: "Est-ce vous qui le publiez et décidez du contenu de chaque version ?", os_who: "Qui le publie ?", osPerson: "Une personne, en son nom", osCompany: "Une entreprise ou une autre organisation", osNonprofit: "Une entité à but non lucratif qui consacre à ses objectifs tout ce qu'elle gagne une fois ses frais couverts", os_money: "Gagnez-vous de l'argent avec ?", os_moneyHelp: "Oui : un prix, une édition payante, des mises à jour réservées à ceux qui paient ou donnent, de la publicité ou des commissions, ou des données personnelles exigées sans nécessité pour son fonctionnement. Non : des dons volontaires, de la formation ou du conseil facultatifs, ou de l'argent reçu pour le développer.", os_support: "Le soutenez-vous durablement, et est-il aussi destiné à des produits commerciaux ?", osReuse: "Si vous intégrez ce logiciel dans un produit que vous vendez, ce produit doit être conforme et vous devez vérifier les éléments que vous y incluez (art. 13(5)).", osSource: "D'après les points 40 à 88 des lignes directrices de la Commission. Ce n'est pas un avis juridique.", os_contributorT: "Vous ne faites que contribuer : le CRA ne s'applique pas à vous", os_contributorD: "Les obligations reviennent à qui publie le projet et décide de ses versions, pas à qui envoie du code.", os_makerT: "Vous êtes considéré comme son fabricant", os_makerD: "La vente entraîne l'application complète du CRA : poursuivez avec les classes ci-dessous. Une édition gratuite publiée en parallèle s'évalue à part. Si le prix ne couvre que vos frais, lisez le point 58 des lignes directrices.", os_personT: "Le CRA ne s'applique pas à vous", os_personD: "Une personne qui ne gagne pas d'argent avec son logiciel libre n'est ni fabricant ni intendant. Refaites ce test si vous commencez à facturer. Indiquer où signaler les vulnérabilités reste une bonne idée.", os_stewardT: "Vous en êtes probablement l'intendant", os_stewardD: "Vos obligations sont allégées (art. 24) : une politique de sécurité, la coopération avec les autorités et, selon le soutien apporté, la notification. Le tout à partir du 11 décembre 2027. Ni marquage CE ni amendes du CRA.", os_noneT: "Le CRA ne vous impose probablement aucune obligation pour ce logiciel", os_noneD: "Il n'est pas vendu et vous ne le soutenez pas comme le ferait un intendant. Refaites ce test si l'un de ces points change.", os_unsureT: "Impossible de trancher pour l'instant", os_unsureD: "Notez qui décide des versions, ce que vous gagnez et quel soutien vous apportez, puis comparez avec les lignes directrices. S'il y a de l'argent en jeu, consultez un professionnel avant d'écarter le CRA.",
      stTitle: "Créer votre fichier security.txt", stSub: "Le fichier standard (RFC 9116) qui indique comment vous écrire quand on trouve une faille. Votre saisie n'est ni enregistrée ni envoyée.", stContact: "Où signaler une faille", stContactH: "E-mail, adresse https:// ou téléphone. Une adresse partagée comme security@ évite de publier celle d'une personne.", stSite: "Votre site", stPolicy: "Page de votre politique de divulgation", stLangs: "Langues de réponse", stExpires: "Valable jusqu'au", stNoContact: "Indiquez où l'on peut vous signaler une faille.", stBadContact: "Le contact doit être un e-mail, une adresse commençant par https:// ou un téléphone avec son indicatif (+).", stBadPolicy: "La page de la politique doit être une adresse complète commençant par https://.", stBadSite: "Ce site ne semble pas correct. Écrivez-le comme example.com.", stBadLangs: "Écrivez les langues sous forme de codes séparés par des virgules, comme fr, en.", stBadDate: "Choisissez une date à venir.", stFar: "Choisissez une date dans l'année : la norme le recommande, pour que personne n'utilise un ancien contact.", stReady: "Le fichier est prêt.", stDownload: "Télécharger security.txt", stCopy: "Copier le texte", stCopied: "Texte copié", stRemind: "Rappel pour le renouveler", stCal: "Renouveler security.txt", stCalText: "Il expire le {d}. Vérifiez que le contact fonctionne et publiez un nouveau fichier.", stNotePlace: "Mettez-le en ligne pour qu'il s'ouvre à /.well-known/security.txt en https.", stNoteLaw: "Le CRA n'exige pas ce fichier. Il exige une adresse pour les signalements et une politique de divulgation (annexe I, partie II) ; c'est un moyen courant de montrer les deux.", stNoteAlive: "Les utilisateurs doivent aussi pouvoir joindre une personne : le point de contact ne peut pas être seulement un outil automatique (art. 13(17)).",
      miTitle: "Est-ce un incident grave ?", miSub: "Deux questions au plus. Vos réponses ne sont ni enregistrées ni envoyées.", mi_protects: "Nuit-il, ou pourrait-il nuire, à la capacité de votre produit à protéger des données ou des fonctions importantes ?", mi_code: "A-t-il entraîné, ou pourrait-il entraîner, l'introduction ou l'exécution de code malveillant dans le produit ou dans les systèmes d'un utilisateur ?", miSource: "D'après l'article 14(5) du CRA. Ce n'est pas un avis juridique.", mi_severeT: "Oui : il est grave, notifiez-le sur le portail de l'ENISA", mi_severeD: "Les 24 heures courent dès que vous en avez eu connaissance, pas à partir de maintenant. Indiquez cette date et cette heure plus bas.", mi_notsevereT: "Aucun des deux cas ne correspond : pas d'obligation de le notifier pour l'instant", mi_notsevereD: "Notez ce qui s'est passé et pourquoi ce n'est pas grave. Si vous en apprenez davantage, répondez de nouveau. Si quelqu'un a exploité une vulnérabilité de votre produit, regardez aussi l'autre onglet.", mi_investigateT: "Enquêtez maintenant", mi_investigateD: "Le doute ne supprime pas l'obligation : évaluez l'incident immédiatement. Notez quand vous avez commencé et ce que vous trouvez. Les 24 heures commencent dès que vous êtes raisonnablement certain que l'un des deux cas correspond.",
      mrTitle: "Devez-vous notifier ?", mrSub: "Trois questions au plus. Vos réponses ne sont ni enregistrées ni envoyées.", mr_inside: "La version vulnérable est-elle dans votre produit, ou dans une version encore utilisée par vos clients ?", mr_reach: "Peut-elle être exploitée dans votre produit ?", mr_used: "Avez-vous des éléments fiables montrant qu'elle a été exploitée dans votre produit ?", mrYes: "Oui", mrNo: "Non", mrUnsure: "Je ne sais pas", mrSource: "D'après les points 213 à 218 des lignes directrices de la Commission. Ce n'est pas un avis juridique.", mr_reportT: "Oui : notifiez-le sur le portail de l'ENISA", mr_reportD: "Les 24 heures courent dès que vous avez été raisonnablement certain, pas à partir de maintenant. Indiquez cette date et cette heure plus bas.", mr_notoursT: "Elle n'est pas dans votre produit : rien à notifier", mr_notoursD: "Notez les versions vérifiées. Si l'avis change, vérifiez de nouveau.", mr_unreachableT: "La notification n'est pas obligatoire", mr_unreachableD: "Si elle ne peut pas être exploitée dans votre produit, elle n'y compte pas comme activement exploitée. Notez pourquoi, corrigez-la dès que possible et prévenez le mainteneur du composant s'il ne le sait pas encore.", mr_unusedT: "La notification n'est pas obligatoire pour l'instant", mr_unusedD: "Des attaques chez d'autres ne vous obligent pas à notifier, mais vous devez traiter la vulnérabilité. Corrigez-la vite et guettez les signes d'attaque : si votre produit est touché, les 24 heures commencent.", mr_investigateT: "Enquêtez maintenant", mr_investigateD: "Un doute ne supprime pas l'obligation : l'évaluation doit être immédiate. Notez quand vous avez commencé et ce que vous trouvez. Dès que vous êtes raisonnablement certain qu'elle est exploitée dans votre produit, les 24 heures commencent.",
      a14Guide: "Lire le guide de l'article 14", a14Slug: "article-14-notification-enisa-24-heures-cra", a14Title: "Calculateur de délais de l'article 14", a14Sub: "Les heures sont dans votre fuseau, le calendrier copié est en UTC.", a14Lbl: "Prise de connaissance (votre heure locale)", a14S1: "Alerte précoce sous 24 h", a14S2: "Notification sous 72 h", a14S3: "Rapport final : 14 jours après le correctif ou l'atténuation", a14Copy: "Copier le calendrier", a14Copied: "Calendrier copié !", a14Note: "Vulnérabilités exploitées : art. 14(2). Incidents graves : art. 14(4). La déclaration officielle incombe au fabricant.", a14Fix: "Correctif ou atténuation disponible (facultatif)", a14NoFix: "Débute dès qu'un correctif ou une atténuation est disponible",
      f64Title: "Amendes maximales selon l'article 64", f64Sub: "Montants maximaux du règlement (UE) 2024/2847 pour votre chiffre d'affaires", f64Lbl: "Chiffre d'affaires mondial annuel (€)", f64T1: "Annexe I et articles 13 et 14 (2,5 % ou 15 M€)", f64T2: "Autres obligations du CRA (2 % ou 10 M€)", f64T3: "Informations inexactes aux autorités (1 % ou 5 M€)", f64Note: "Le montant le plus élevé s'applique. Les autorités doivent tenir compte de la taille de l'entreprise. Les micro et petites entreprises ne reçoivent pas d'amende pour un dépassement du délai de 24 h (art. 64, par. 10). Ceci n'est pas un avis juridique.",
      copyExecBtn: "Copier le résumé", copyExecOk: "Résumé copié" },
    it: { kevTitle: "Vulnerabilità sfruttate di recente", kevTracked: "monitorate", fmtLine: "Supporta lockfile npm, PyPI, Go, Rust, PHP, Java, .NET, Ruby, Dart, Elixir, Swift e C/C++, oltre a CycloneDX e SPDX", viewAll: "Vedi tutto", today: "oggi", dAgo: "{n} g fa", ransom: "Ransomware", kevOffline: "Feed KEV non disponibile offline.",
      planBefore: "Prima di aggiornare: {n} cose da controllare", planTitle: "Piano di correzione", planSub: "Ordinato per rischio. Obiettivo: la versione più bassa che chiude tutti gli avvisi con correzione", byPkg: "Per pacchetto", allAdv: "Tutti gli avvisi", upgradeTo: "Aggiorna a", bigJump: "grande salto", adv1: "1 avviso", advN: "{n} avvisi", fixedIn: "Corretto in {v}", noFix: "Nessuna correzione pubblicata", checkAdv: "Consulta l'avviso", transitive: "transitiva", devOnly: "sviluppo", direct: "diretta", epss: "Probabilità di sfruttamento {p}", copyPlan: "Copia piano (Markdown)", sevUnknown: "Non classificato",
      vGood: "Nessuna vulnerabilità nota", vClosed: "Tutti gli avvisi esaminati", vClosedSum: "Nessun avviso aperto. Contrassegnati come non interessati o corretti: {v}. Pacchetti controllati: {d}.", vAttn: "Richiede attenzione", vCrit: "A rischio", vUneval: "Non valutato", vPartial: "Copertura parziale", vSum: "Avvisi: <b>{v}</b> · Pacchetti interessati: <b>{p}</b> su {d} · Sfruttati attivamente: <b>{k}</b>", planMore: "Mostra altri {n}", planShown: "{n} pacchetti mostrati su {t}. «{c}» li include tutti.", planNone: "Nessun aggiornamento da proporre per le dipendenze verificate.", vNone1: "Nessuna vulnerabilità nota nel pacchetto verificato.", vNone: "Nessuna vulnerabilità nota in {d} pacchetti.", vOfflineSum: "Pacchetti letti: {d}. OSV.dev e il catalogo KEV non sono stati consultati perché è attiva la modalità solo locale.", vFailSum: "Pacchetti letti: {d}. La ricerca delle vulnerabilità non è riuscita, quindi non c'è un punteggio.", vPartSum: "Pacchetti letti: {d}. È stato possibile controllarne solo una parte, quindi non c'è un punteggio. Avvisi trovati: {v}.",
      sevCritical: "Critica", sevHigh: "Alta", sevMedium: "Media", sevLow: "Bassa", gParts: "Componenti",
      gReport: "Notificare",
      gPrepare: "Preparare il CRA",
      gDocs: "Documenti",
      gLearn: "Imparare",
      navMenu: "Menu",
      proOnly: "Solo nel Kit Pro",
      haveKit: "Ho già il Kit Pro",
      haveKitNote: "L’offerta viene nascosta. Il sito non ha account e non può verificare un acquisto: ricorda la tua risposta solo in questo browser.",
      boughtTitle: "Acquisto completato", boughtBtn: "Vai al mio download",
      boughtText: "Scarica il Kit Pro dai tuoi acquisti su Polar: inserisci l’e-mail usata per il pagamento e Polar ti invierà un codice. Poi estrai lo ZIP e apri CRAComply-Pro-Kit.html.",
      kitOwned: "Hai indicato di avere già il Kit Pro, quindi l’offerta è nascosta in questo browser. Per usarlo, apri CRAComply-Pro-Kit.html nella cartella che hai scaricato.",
      kitBack: "Mostra di nuovo l’offerta", localData: "Dati locali",
      all: "Tutti", search: "Filtra pacchetto o CVE…", none: "Nessun risultato per questo filtro.", settled: "Decisi",
      vizCovTitle: "Copertura scansione", vizCovEval: "{e} dipendenze verificate su {t}", vizSevTitle: "Risultati per gravità", vizSevClean: "0 avvisi (pulito)", vizSevUneval: "Non valutato", vizLicTitle: "Profilo licenze", vizLicPerm: "Permissive", vizLicCopy: "Copyleft", vizLicUnk: "Non riconosciuta", vizLicNone: "Non indicata",
      chkSub: "{d} di {t} requisiti completati",
      gFilterAll: "Tutte", gTopicAll: "Tutti i temi", gTopicAnnex: "Allegato V e VII", gTopicStack: "Framework e stack", gTopicSme: "PMI e Art. 14", gSearch: "Cerca guide (es. Next.js, Allegato VII)…", gCount: "Mostrate {n} di {t} guide",
      docPreviewBadge: "Dichiarazione UE di Conformità, allegato V", copyBtn: "Copia anteprima", copiedBtn: "Copiato!",
      sessAsk: "Questo file sostituisce i prodotti e le scansioni salvati in questo browser. Per conservarli, annulla e usa prima «Salva progressi». Continuare?",
      sessSave: "Salva progressi (.json)", sessLoad: "Ripristina progressi", sessSaved: "File di sessione scaricato.", sessLoaded: "Progressi ripristinati ({n} elementi). Ricaricamento…", sessBad: "File di sessione non valido. I dati esistenti restano intatti.",
      cmdTrigger: "Ricerca rapida…", cmdPlaceholder: "Vai a strumento, guida, azione o lingua…", cmdAsk: "Chiedi all'assistente: «{q}»", cmdSecNav: "Area di lavoro e strumenti", cmdSecAct: "Azioni rapide", cmdSecGuides: "Guide CRA UE (59)",
      cmdActDemo: "Avvia Demo npm", cmdActPriv: "Attiva o disattiva la modalità solo locale", cmdActTheme: "Cambia tema Chiaro / Scuro",
      rmTitle: "Passi per prepararsi al CRA", rmStep1: "Ambito e classe", rmStep2: "SBOM e KEV", rmStep3: "Lista dell'allegato I", rmStep4: "Fascicolo V / VII", rmDone: "Pronto", rmInProg: "In corso", rmPending: "In attesa", rmOffline: "Solo locale",
      archTitle: "Cosa esce dal tuo browser", archSub: "Il tuo file non viene mai caricato. Se analizzi un repository GitHub, il suo nome viene inviato a GitHub. Il controllo della manutenzione interroga deps.dev.", archN1: "Il tuo file", archN1s: "Lockfile, manifest o SBOM", archN2: "Il tuo browser", archN2s: "Hash, SBOM e licenze", archN3: "OSV.dev e FIRST", archN3s: "Nomi dei pacchetti, versioni e CVE. Nulla in modalità locale.",
      delivTitle: "Contenuto del Kit Pro da 39\u00a0€", delivSub: "Crei i file sul tuo computer. Senza abbonamento.",
      deliv1t: "Allegato VII in Word (.docx)", deliv1s: "Un documento modificabile: Allegato VII, dichiarazione dell'Allegato V, notifiche dell'Articolo 14 e SECURITY.md",
      deliv2t: "Cartella Excel con 4 fogli (.xlsx)", deliv2s: "Requisiti, attività, fornitori e decisioni",
      deliv3t: "OpenVEX v0.2 e CycloneDX 1.6", deliv3s: "La tua decisione su ogni vulnerabilità e l'elenco dei componenti, in formati standard",
      deliv4t: "App offline e scanner da riga di comando", deliv4s: "Funziona da un file locale, per più prodotti, con scanner Python e workflow GitHub Actions",
      delivBtn: "Prova la demo del Kit Pro (dati fittizi)",
      
      ciTitle: "Trova il CSIRT del tuo paese", ciSub: "È il CSIRT del paese del tuo stabilimento principale nell’UE: dove si prendono soprattutto le decisioni sulla cibersicurezza dei tuoi prodotti (art. 14(7)).", ciPick: "Paese del tuo stabilimento principale", ciNone: "Scegli un paese", ciOpen: "Apri la pagina di contatto del CSIRT: {country}", ciWhen: "La notifica si fa sulla piattaforma ENISA. Contatta direttamente il CSIRT per una domanda, per correggere una notifica o se la piattaforma non funziona e non si può aspettare.", ciSource: "Elenco ENISA dei CSIRT coordinatori, aggiornato al 10 settembre 2026",
      poTitle: "Prepara il testo per il portale ENISA", poSub: "Le stesse domande che fa il portale a ogni passo. Il portale accetta solo l’inglese, quindi scrivi le risposte in inglese. Quello che scrivi qui non viene inviato né salvato.", poPick: "Compila dall’ultima analisi", poPickNone: "Scegli una vulnerabilità", poStep1: "24 h", poStep2: "72 h", poStep3: "Relazione finale", poMissing: "Ancora obbligatorio: {list}", poReady: "C’è tutto quello che il portale richiede in questo passo.", poCopy: "Copia questo passo", poCopied: "Testo copiato", poOptional: "facoltativo", poChoose: "Scegli", poYes: "Sì", poNo: "No", poUnknown: "Non si sa", poNoteLogin: "Crea già ora il tuo account EU Login con verifica in due passaggi. ENISA consiglia di registrarsi sul portale solo quando hai qualcosa da notificare.", poNoteClock: "Il portale può segnare le 72 h come scadute troppo presto: conta 48 h dall’invio del preallarme. Il termine di legge decorre da quando ne sei venuto a conoscenza.", poNoteVol: "Il portale non permette ancora le notifiche volontarie.", poNoteSource: "Basato sul glossario del portale ENISA v1.8 del 21 dicembre 2026. Se il portale chiede altro, segui il portale.", poPortal: "Apri il portale ENISA", poGloss: "Glossario ENISA", a14KindL: "Che cosa notifichi?", a14KindV: "Vulnerabilità sfruttata", a14KindI: "Incidente grave", a14Sent: "Notifica di 72 h inviata (facoltativo)", a14NoSent: "Decorre dall’invio della notifica di 72 h", a14S3i: "Relazione finale: un mese dopo la notifica di 72 h", pf_title: "Titolo", pf_summary: "Riepilogo dell’accaduto", pf_product: "Nome del prodotto", pf_version: "Versione del prodotto", pf_aware: "Quando ne sei venuto a conoscenza", pf_states: "Stati membri in cui è venduto", pf_component: "Componente interessato", pf_cve: "Identificativo CVE", pf_unlawful: "Si sospetta un atto illecito o doloso?", pf_unlawfulWhy: "Motivo del sospetto", pf_general: "Informazioni generali", pf_assessment: "Valutazione iniziale dell’incidente", pf_measures: "Misure che hai adottato", pf_userMeasures: "Misure che gli utenti possono adottare", pf_severity: "Gravità", pf_impact: "Impatto avuto", pf_fixDate: "Quando c’è stata la correzione", pf_fixDetails: "Che cosa cambia la correzione", pf_actor: "Chi la sfrutta, se lo sai", pf_mitigation: "Misure applicate e in corso", pf_cause: "Tipo di minaccia o causa di origine",
      osTitle: "Pubblichi software libero?", osSub: "Quattro domande al massimo. Conta come software libero solo se chiunque può ottenere il codice, usarlo, modificarlo e condividerlo. Le risposte non vengono salvate né inviate.", os_control: "Lo pubblichi tu e decidi cosa entra in ogni versione?", os_who: "Chi lo pubblica?", osPerson: "Una persona, a proprio nome", osCompany: "Un'azienda o un'altra organizzazione", osNonprofit: "Un ente senza scopo di lucro che destina ai propri fini tutto ciò che guadagna dopo i costi", os_money: "Ci guadagni?", os_moneyHelp: "Sì: un prezzo, un'edizione a pagamento, aggiornamenti solo per chi paga o dona, pubblicità o commissioni al suo interno, o la richiesta di dati personali non necessari al funzionamento. No: donazioni volontarie, formazione o consulenza facoltativa, o denaro ricevuto per svilupparlo.", os_support: "Lo sostieni in modo continuativo ed è pensato anche per prodotti commerciali?", osReuse: "Se inserisci questo software in un prodotto che vendi, quel prodotto deve essere conforme e devi verificare le parti che includi (art. 13(5)).", osSource: "In base ai punti 40-88 degli orientamenti della Commissione. Non è consulenza legale.", os_contributorT: "Contribuisci soltanto: il CRA non ti si applica", os_contributorD: "Gli obblighi spettano a chi pubblica il progetto e ne decide le versioni, non a chi invia codice.", os_makerT: "Sei considerato il suo fabbricante", os_makerD: "Vendendolo, il CRA si applica per intero: continua con le classi qui sotto. Se pubblichi anche un'edizione gratuita, quella si valuta a parte. Se il prezzo copre solo i costi, leggi il punto 58 degli orientamenti.", os_personT: "Il CRA non ti si applica", os_personD: "Una persona che non guadagna con il proprio software libero non è né fabbricante né gestore. Ripeti il test se inizi a farti pagare. Indicare dove segnalare le vulnerabilità resta una buona idea.", os_stewardT: "Probabilmente ne sei il gestore", os_stewardD: "I tuoi obblighi sono più leggeri (art. 24): una politica di sicurezza, la cooperazione con le autorità e, a seconda del sostegno che dai, le notifiche. Tutto dall'11 dicembre 2027. Nessuna marcatura CE e nessuna sanzione del CRA.", os_noneT: "Probabilmente il CRA non ti impone obblighi per questo software", os_noneD: "Non è in vendita e non lo sostieni come farebbe un gestore. Ripeti il test se cambia una delle due cose.", os_unsureT: "Non si può ancora decidere", os_unsureD: "Annota chi decide le versioni, quanto guadagni e che sostegno dai, e confrontalo con gli orientamenti. Se c'è di mezzo del denaro, chiedi a un professionista prima di escluderlo.",
      stTitle: "Crea il tuo file security.txt", stSub: "Il file standard (RFC 9116) che dice a chi trova una falla come scriverti. Quello che scrivi non viene salvato né inviato.", stContact: "Dove segnalare una falla", stContactH: "Email, indirizzo https:// o telefono. Con uno condiviso, come security@, non pubblichi quello di una persona.", stSite: "Il tuo sito", stPolicy: "Pagina con la tua politica di divulgazione", stLangs: "Lingue in cui rispondi", stExpires: "Valido fino al", stNoContact: "Scrivi dove possono segnalarti una falla.", stBadContact: "Il contatto deve essere un'email, un indirizzo che inizi con https:// o un telefono con il prefisso (+).", stBadPolicy: "La pagina della politica deve essere un indirizzo completo che inizi con https://.", stBadSite: "Quel sito non sembra corretto. Scrivilo come example.com.", stBadLangs: "Scrivi le lingue come codici separati da virgole, come it, en.", stBadDate: "Scegli una data futura.", stFar: "Scegli una data entro un anno: lo consiglia lo standard, così nessuno usa un contatto vecchio.", stReady: "Il file è pronto.", stDownload: "Scarica security.txt", stCopy: "Copia il testo", stCopied: "Testo copiato", stRemind: "Promemoria per rinnovarlo", stCal: "Rinnovare security.txt", stCalText: "Scade il {d}. Verifica che il contatto funzioni e pubblica un nuovo file.", stNotePlace: "Caricalo sul tuo sito in modo che si apra in /.well-known/security.txt con https.", stNoteLaw: "Il CRA non chiede questo file. Chiede un indirizzo per le segnalazioni e una politica di divulgazione (allegato I, parte II), e questo è un modo comune di mostrare entrambi.", stNoteAlive: "Gli utenti devono poter raggiungere anche una persona: il punto di contatto non può essere solo uno strumento automatico (art. 13(17)).",
      miTitle: "È un incidente grave?", miSub: "Al massimo due domande. Le tue risposte non vengono salvate né inviate.", mi_protects: "Compromette, o potrebbe compromettere, la capacità del tuo prodotto di proteggere dati o funzioni importanti?", mi_code: "Ha portato, o potrebbe portare, codice malevolo a entrare o a essere eseguito nel prodotto o nei sistemi di un utente?", miSource: "In base all'articolo 14(5) del CRA. Non è consulenza legale.", mi_severeT: "Sì: è grave, notificalo sul portale ENISA", mi_severeD: "Le 24 ore partono da quando ne sei venuto a conoscenza, non da quando leggi questo. Inserisci quella data e ora più sotto.", mi_notsevereT: "Nessuno dei due casi corrisponde: per ora non è obbligatorio notificarlo", mi_notsevereD: "Annota che cosa è successo e perché non è grave. Se scopri altro, rispondi di nuovo. Se qualcuno ha sfruttato una vulnerabilità del tuo prodotto, guarda anche l'altra scheda.", mi_investigateT: "Indaga subito", mi_investigateD: "Il dubbio non toglie l'obbligo: valutalo immediatamente. Annota quando hai iniziato e che cosa trovi. Le 24 ore partono quando hai la ragionevole certezza che uno dei due casi corrisponda.",
      mrTitle: "Devi notificare?", mrSub: "Al massimo tre domande. Le tue risposte non vengono salvate né inviate.", mr_inside: "La versione vulnerabile è nel tuo prodotto, o in una versione che i tuoi clienti usano ancora?", mr_reach: "Si può sfruttare nel tuo prodotto?", mr_used: "Hai prove affidabili che qualcuno l'abbia sfruttata nel tuo prodotto?", mrYes: "Sì", mrNo: "No", mrUnsure: "Non lo so", mrSource: "In base ai punti 213-218 degli orientamenti della Commissione. Non è consulenza legale.", mr_reportT: "Sì: notificala sul portale ENISA", mr_reportD: "Le 24 ore partono da quando ne hai avuto la ragionevole certezza, non da quando leggi questo. Inserisci quella data e ora più sotto.", mr_notoursT: "Non è nel tuo prodotto: niente da notificare", mr_notoursD: "Annota quali versioni hai controllato. Se l'avviso cambia, ricontrolla.", mr_unreachableT: "La notifica non è obbligatoria", mr_unreachableD: "Se non è sfruttabile nel tuo prodotto, lì non conta come attivamente sfruttata. Annota il perché, correggila appena puoi e avvisa chi mantiene il componente se non lo sa ancora.", mr_unusedT: "Per ora la notifica non è obbligatoria", mr_unusedD: "Gli attacchi ad altri non ti obbligano a notificare, ma devi comunque gestire la vulnerabilità. Correggila presto e osserva eventuali segni di attacco: se arrivano al tuo prodotto, partono le 24 ore.", mr_investigateT: "Indaga subito", mr_investigateD: "Il dubbio non toglie l'obbligo: la valutazione deve essere immediata. Annota quando hai iniziato e che cosa trovi. Appena hai la ragionevole certezza che venga sfruttata nel tuo prodotto, partono le 24 ore.",
      a14Guide: "Leggi la guida all'articolo 14", a14Slug: "articolo-14-notifica-enisa-24-ore-cra", a14Title: "Calcolatore delle scadenze dell'articolo 14", a14Sub: "Gli orari sono nella tua ora locale, la cronologia copiata è in UTC.", a14Lbl: "Ne sei venuto a conoscenza (tua ora locale)", a14S1: "Preallarme entro 24 h", a14S2: "Notifica entro 72 h", a14S3: "Relazione finale: 14 giorni dalla correzione o mitigazione", a14Copy: "Copia cronologia", a14Copied: "Cronologia copiata!", a14Note: "Vulnerabilità sfruttate: art. 14(2). Incidenti gravi: art. 14(4). La notifica ufficiale spetta al fabbricante.", a14Fix: "Correzione o mitigazione disponibile (facoltativo)", a14NoFix: "Decorre da quando è disponibile una correzione o mitigazione",
      f64Title: "Sanzioni massime secondo l'articolo 64", f64Sub: "Importi massimi del regolamento (UE) 2024/2847 per il tuo fatturato", f64Lbl: "Fatturato globale annuo (€)", f64T1: "Allegato I e articoli 13 e 14 (2,5% o 15 M€)", f64T2: "Altri obblighi del CRA (2% o 10 M€)", f64T3: "Informazioni inesatte alle autorità (1% o 5 M€)", f64Note: "Si applica il più alto dei due importi. Le autorità devono tenere conto delle dimensioni dell'impresa. Le micro e piccole imprese non sono multate se non rispettano il termine di 24 h (art. 64, par. 10). Non è consulenza legale.",
      copyExecBtn: "Copia riepilogo", copyExecOk: "Riepilogo copiato" },
    nl: { kevTitle: "Recent uitgebuite kwetsbaarheden", kevTracked: "gevolgd", fmtLine: "Ondersteunt lockfiles voor npm, PyPI, Go, Rust, PHP, Java, .NET, Ruby, Dart, Elixir, Swift en C/C++, plus CycloneDX en SPDX", viewAll: "Alles bekijken", today: "vandaag", dAgo: "{n}d geleden", ransom: "Ransomware", kevOffline: "KEV-feed offline niet beschikbaar.",
      planBefore: "Voor het upgraden: {n} punten om te controleren", planTitle: "Herstelplan", planSub: "Gesorteerd op risico. Doel: de laagste versie die alle oplosbare meldingen sluit", byPkg: "Per pakket", allAdv: "Alle meldingen", upgradeTo: "Upgrade naar", bigJump: "grote sprong", adv1: "1 melding", advN: "{n} meldingen", fixedIn: "Opgelost in {v}", noFix: "Geen fix gepubliceerd", checkAdv: "Bekijk de melding", transitive: "transitief", devOnly: "ontwikkeling", direct: "direct", epss: "Kans op misbruik {p}", copyPlan: "Plan kopiëren (Markdown)", sevUnknown: "Niet beoordeeld",
      vGood: "Geen bekende kwetsbaarheden", vClosed: "Alle meldingen beoordeeld", vClosedSum: "Geen open melding. Gemarkeerd als niet getroffen of opgelost: {v}. Gecontroleerde pakketten: {d}.", vAttn: "Aandacht nodig", vCrit: "Risico", vUneval: "Niet geëvalueerd", vPartial: "Gedeeltelijke dekking", vSum: "Meldingen: <b>{v}</b> · Getroffen pakketten: <b>{p}</b> van {d} · Actief uitgebuit: <b>{k}</b>", planMore: "Toon er nog {n}", planShown: "{n} van {t} pakketten getoond. ‘{c}’ bevat ze allemaal.", planNone: "Geen updates voor te stellen voor de gecontroleerde afhankelijkheden.", vNone1: "Geen bekende kwetsbaarheden in het gecontroleerde pakket.", vNone: "Geen bekende kwetsbaarheden in {d} pakketten.", vOfflineSum: "Gelezen pakketten: {d}. OSV.dev en de KEV-catalogus zijn niet geraadpleegd, omdat de alleen-lokaalmodus aanstaat.", vFailSum: "Gelezen pakketten: {d}. De kwetsbaarheidscontrole is mislukt, dus er is geen score.", vPartSum: "Gelezen pakketten: {d}. Slechts een deel kon worden gecontroleerd, dus er is geen score. Gevonden meldingen: {v}.",
      sevCritical: "Kritiek", sevHigh: "Hoog", sevMedium: "Gemiddeld", sevLow: "Laag", gParts: "Componenten",
      gReport: "Melden",
      gPrepare: "De CRA voorbereiden",
      gDocs: "Documenten",
      gLearn: "Leren",
      navMenu: "Menu",
      proOnly: "Alleen in de Pro Kit",
      haveKit: "Ik heb de Pro Kit al",
      haveKitNote: "Het aanbod wordt dan verborgen. De website heeft geen accounts en kan een aankoop niet controleren: ze onthoudt uw antwoord alleen in deze browser.",
      boughtTitle: "Aankoop voltooid", boughtBtn: "Naar mijn download",
      boughtText: "Download de Pro Kit via uw aankopen bij Polar: vul het e-mailadres in dat u bij het betalen gebruikte, dan stuurt Polar een code. Pak daarna de ZIP uit en open CRAComply-Pro-Kit.html.",
      kitOwned: "U hebt aangegeven dat u de Pro Kit hebt, dus het aanbod is in deze browser verborgen. Open CRAComply-Pro-Kit.html in de gedownloade map om hem te gebruiken.",
      kitBack: "Aanbod weer tonen", localData: "Lokale gegevens",
      all: "Alles", search: "Filter pakket of CVE…", none: "Geen resultaten voor dit filter.", settled: "Met besluit",
      vizCovTitle: "Scandekking", vizCovEval: "{e} van {t} afhankelijkheden gecontroleerd", vizSevTitle: "Bevindingen naar ernst", vizSevClean: "0 meldingen (schoon)", vizSevUneval: "Niet geëvalueerd", vizLicTitle: "Licentieprofiel", vizLicPerm: "Permissief", vizLicCopy: "Copyleft", vizLicUnk: "Niet herkend", vizLicNone: "Niet vermeld",
      chkSub: "{d} van {t} vereisten afgevinkt",
      gFilterAll: "Alle", gTopicAll: "Alle thema's", gTopicAnnex: "Bijlage V en VII", gTopicStack: "Frameworks en stacks", gTopicSme: "MKB en Art. 14", gSearch: "Zoek gidsen (bijv. Next.js, Bijlage VII)…", gCount: "{n} van {t} gidsen weergegeven",
      docPreviewBadge: "EU-Conformiteitsverklaring, bijlage V", copyBtn: "Kopieer voorbeeld", copiedBtn: "Gekopieerd!",
      sessAsk: "Dit bestand vervangt de producten en scans die in deze browser zijn opgeslagen. Wilt u ze bewaren, annuleer dan en gebruik eerst ‘Voortgang opslaan’. Doorgaan?",
      sessSave: "Voortgang opslaan (.json)", sessLoad: "Voortgang laden", sessSaved: "Sessiebestand gedownload.", sessLoaded: "Voortgang hersteld ({n} items). Herladen…", sessBad: "Ongeldig sessiebestand. Bestaande gegevens blijven behouden.",
      cmdTrigger: "Snel zoeken…", cmdPlaceholder: "Ga naar tool, gids, actie of taal…", cmdAsk: "Vraag het de assistent: ‘{q}’", cmdSecNav: "Werkruimte en hulpmiddelen", cmdSecAct: "Snelle acties", cmdSecGuides: "EU CRA-gidsen (59)",
      cmdActDemo: "Start npm-demoscan", cmdActPriv: "Alleen-lokaalmodus in- of uitschakelen", cmdActTheme: "Licht / Donker thema wisselen",
      rmTitle: "Stappen ter voorbereiding op de CRA", rmStep1: "Bereik en klasse", rmStep2: "SBOM en KEV", rmStep3: "Checklist bijlage I", rmStep4: "Dossier V / VII", rmDone: "Gereed", rmInProg: "Bezig", rmPending: "Openstaand", rmOffline: "Alleen lokaal",
      archTitle: "Wat uw browser verlaat", archSub: "Uw bestand wordt nooit geüpload. Scant u een GitHub-repository, dan gaat de naam naar GitHub. De onderhoudscontrole vraagt deps.dev.", archN1: "Uw bestand", archN1s: "Lockfile, manifest of SBOM", archN2: "Uw browser", archN2s: "Hash, SBOM en licenties", archN3: "OSV.dev en FIRST", archN3s: "Pakketnamen, versies en CVE's. Niets in lokale modus.",
      delivTitle: "Inhoud van de Pro Kit van € 39", delivSub: "U maakt de bestanden op uw eigen computer. Geen abonnement.",
      deliv1t: "Bijlage VII in Word (.docx)", deliv1s: "Eén bewerkbaar document: bijlage VII, verklaring van bijlage V, meldingen volgens artikel 14 en SECURITY.md",
      deliv2t: "Excel-werkmap met 4 bladen (.xlsx)", deliv2s: "Vereisten, taken, leveranciers en beslissingen",
      deliv3t: "OpenVEX v0.2 en CycloneDX 1.6", deliv3s: "Uw beslissing per kwetsbaarheid en de componentenlijst, in standaardformaten",
      deliv4t: "Offline app en opdrachtregelscanner", deliv4s: "Werkt vanuit een lokaal bestand, voor meerdere producten, met Python-scanner en GitHub Actions-workflow",
      delivBtn: "Probeer de Pro-demo (fictieve gegevens)",
      
      ciTitle: "Vind het CSIRT van uw land", ciSub: "Het is het CSIRT van het land van uw hoofdvestiging in de EU: waar de beslissingen over de cyberbeveiliging van uw producten vooral worden genomen (art. 14(7)).", ciPick: "Land van uw hoofdvestiging", ciNone: "Kies een land", ciOpen: "Contactpagina van het CSIRT openen: {country}", ciWhen: "De melding zelf loopt via het ENISA-platform. Neem rechtstreeks contact op met het CSIRT voor een vraag, om een melding te corrigeren, of als het platform niet werkt en het niet kan wachten.", ciSource: "ENISA-lijst van coördinerende CSIRT’s, bijgewerkt op 10 september 2026",
      poTitle: "Bereid de tekst voor het ENISA-portaal voor", poSub: "Dezelfde vragen die het portaal bij elke stap stelt. Het portaal accepteert alleen Engels, schrijf uw antwoorden dus in het Engels. Wat u hier typt, wordt niet verzonden of bewaard.", poPick: "Invullen vanuit uw laatste scan", poPickNone: "Kies een kwetsbaarheid", poStep1: "24 h", poStep2: "72 h", poStep3: "Eindverslag", poMissing: "Nog verplicht: {list}", poReady: "Alles wat het portaal bij deze stap vereist, is ingevuld.", poCopy: "Deze stap kopiëren", poCopied: "Tekst gekopieerd", poOptional: "optioneel", poChoose: "Kies", poYes: "Ja", poNo: "Nee", poUnknown: "Onbekend", poNoteLogin: "Maak nu al uw EU Login-account met tweestapsverificatie aan. ENISA raadt aan u pas op het portaal te registreren als u iets te melden hebt.", poNoteClock: "Het portaal kan de 72 h te vroeg als verlopen tonen: het telt 48 h vanaf het versturen van de vroegtijdige waarschuwing. De wettelijke termijn loopt vanaf het moment dat u ervan op de hoogte was.", poNoteVol: "Vrijwillig melden kan nog niet op het portaal.", poNoteSource: "Gebaseerd op de ENISA-woordenlijst van het portaal v1.8 van 21 december 2026. Vraagt het portaal iets anders, volg dan het portaal.", poPortal: "ENISA-portaal openen", poGloss: "ENISA-woordenlijst", a14KindL: "Wat meldt u?", a14KindV: "Uitgebuite kwetsbaarheid", a14KindI: "Ernstig incident", a14Sent: "72-uursmelding verzonden (optioneel)", a14NoSent: "Begint zodra u de 72-uursmelding verstuurt", a14S3i: "Eindverslag: één maand na de 72-uursmelding", pf_title: "Titel", pf_summary: "Samenvatting van wat er is gebeurd", pf_product: "Productnaam", pf_version: "Productversie", pf_aware: "Wanneer u ervan op de hoogte was", pf_states: "Lidstaten waar het wordt verkocht", pf_component: "Getroffen onderdeel", pf_cve: "CVE-nummer", pf_unlawful: "Wordt een onrechtmatige of kwaadwillige handeling vermoed?", pf_unlawfulWhy: "Reden van het vermoeden", pf_general: "Algemene informatie", pf_assessment: "Eerste beoordeling van het incident", pf_measures: "Maatregelen die u hebt genomen", pf_userMeasures: "Maatregelen die gebruikers kunnen nemen", pf_severity: "Ernst", pf_impact: "Gevolgen tot nu toe", pf_fixDate: "Wanneer er een oplossing was", pf_fixDetails: "Wat de oplossing verandert", pf_actor: "Wie er misbruik van maakt, als u dat weet", pf_mitigation: "Toegepaste en lopende maatregelen", pf_cause: "Soort dreiging of oorzaak",
      osTitle: "Publiceert u open source?", osSub: "Hoogstens vier vragen. Software telt alleen als open source als iedereen de code mag krijgen, gebruiken, wijzigen en delen. Uw antwoorden worden niet bewaard of verstuurd.", os_control: "Publiceert u de software en beslist u wat er in elke versie komt?", os_who: "Wie publiceert de software?", osPerson: "Een persoon, op eigen naam", osCompany: "Een bedrijf of andere organisatie", osNonprofit: "Een organisatie zonder winstoogmerk die alles wat zij na aftrek van kosten verdient aan haar doelen besteedt", os_money: "Verdient u er geld mee?", os_moneyHelp: "Ja: een prijs, een betaalde editie, updates alleen voor wie betaalt of doneert, advertenties of commissies erin, of het vragen van persoonsgegevens die niet nodig zijn voor de werking. Nee: vrijwillige donaties, optionele training of advies, of geld dat u krijgt om de software te ontwikkelen.", os_support: "Ondersteunt u de software doorlopend, en is die ook bedoeld voor commerciële producten?", osReuse: "Verwerkt u deze software in een product dat u verkoopt, dan moet dat product wel voldoen en moet u de onderdelen die u opneemt controleren (art. 13(5)).", osSource: "Op basis van punten 40 tot 88 van de richtsnoeren van de Commissie. Dit is geen juridisch advies.", os_contributorT: "U draagt alleen bij: de CRA geldt niet voor u", os_contributorD: "De plichten liggen bij wie het project publiceert en over de versies beslist, niet bij wie code instuurt.", os_makerT: "U geldt als fabrikant", os_makerD: "Door de verkoop geldt de CRA volledig: ga verder met de klassen hieronder. Publiceert u ook een gratis editie, dan wordt die apart beoordeeld. Dekt de prijs alleen uw kosten, lees dan punt 58 van de richtsnoeren.", os_personT: "De CRA geldt niet voor u", os_personD: "Een persoon die geen geld verdient met eigen open source is geen fabrikant en geen steward. Doe dit opnieuw als u geld gaat vragen. Aangeven waar kwetsbaarheden gemeld kunnen worden blijft verstandig.", os_stewardT: "U bent waarschijnlijk de steward", os_stewardD: "Uw plichten zijn lichter (art. 24): een beveiligingsbeleid, samenwerking met de autoriteiten en, afhankelijk van uw ondersteuning, melden. Dit alles vanaf 11 december 2027. Geen CE-markering en geen CRA-boetes.", os_noneT: "De CRA legt u voor deze software waarschijnlijk geen plichten op", os_noneD: "De software wordt niet verkocht en u ondersteunt die niet zoals een steward dat doet. Doe dit opnieuw als een van beide verandert.", os_unsureT: "Dit is nog niet te bepalen", os_unsureD: "Schrijf op wie over versies beslist, wat u verdient en welke ondersteuning u geeft, en vergelijk dat met de richtsnoeren. Gaat het om geld, vraag dan een deskundige voordat u de CRA uitsluit.",
      stTitle: "Uw security.txt maken", stSub: "Het standaardbestand (RFC 9116) dat vertelt hoe iemand die een lek vindt u bereikt. Uw invoer wordt niet bewaard of verzonden.", stContact: "Waar men een lek meldt", stContactH: "E-mail, https://-adres of telefoon. Met een gedeeld adres zoals security@ publiceert u geen persoonlijk adres.", stSite: "Uw website", stPolicy: "Pagina met uw meldbeleid", stLangs: "Talen waarin u antwoordt", stExpires: "Geldig tot", stNoContact: "Vul in waar men een lek kan melden.", stBadContact: "Het contact moet een e-mail, een adres dat met https:// begint of een telefoonnummer met landcode (+) zijn.", stBadPolicy: "De pagina met het beleid moet een volledig adres zijn dat met https:// begint.", stBadSite: "Die website klopt niet. Schrijf hem als example.com.", stBadLangs: "Schrijf de talen als codes met komma's, zoals nl, en.", stBadDate: "Kies een datum die nog niet voorbij is.", stFar: "Kies een datum binnen een jaar. De standaard raadt dat aan, zodat niemand een oud contact gebruikt.", stReady: "Het bestand is klaar.", stDownload: "security.txt downloaden", stCopy: "Tekst kopiëren", stCopied: "Tekst gekopieerd", stRemind: "Agendaherinnering om te vernieuwen", stCal: "security.txt vernieuwen", stCalText: "Het verloopt op {d}. Controleer of het contact werkt en publiceer een nieuw bestand.", stNotePlace: "Zet het op uw website zodat het via https opent op /.well-known/security.txt.", stNoteLaw: "De CRA vraagt niet om dit bestand. De CRA vraagt om een contactadres voor meldingen en een meldbeleid (bijlage I, deel II); dit is een gangbare manier om beide te tonen.", stNoteAlive: "Gebruikers moeten ook een mens kunnen bereiken: het contactpunt mag niet alleen een automatisch hulpmiddel zijn (art. 13(17)).",
      miTitle: "Is het een ernstig incident?", miSub: "Hooguit twee vragen. Uw antwoorden worden niet bewaard of verzonden.", mi_protects: "Schaadt het, of kan het schaden, hoe uw product belangrijke gegevens of functies beschermt?", mi_code: "Heeft het ertoe geleid, of kan het ertoe leiden, dat kwaadaardige code in het product of in systemen van een gebruiker komt of daar draait?", miSource: "Op basis van artikel 14(5) van de CRA. Dit is geen juridisch advies.", mi_severeT: "Ja: het is ernstig, meld het in het ENISA-portaal", mi_severeD: "De 24 uur lopen vanaf het moment dat u ervan op de hoogte was, niet vanaf nu. Vul die datum en tijd hieronder in.", mi_notsevereT: "Geen van beide gevallen past: voorlopig geen meldplicht", mi_notsevereD: "Noteer wat er is gebeurd en waarom het niet ernstig is. Komt u meer te weten, antwoord dan opnieuw. Heeft iemand een kwetsbaarheid in uw product misbruikt, bekijk dan ook het andere tabblad.", mi_investigateT: "Onderzoek het nu", mi_investigateD: "Twijfel heft de plicht niet op: beoordeel het meteen. Noteer wanneer u begon en wat u vindt. De 24 uur beginnen zodra u redelijk zeker weet dat een van de twee gevallen past.",
      mrTitle: "Moet u melden?", mrSub: "Hooguit drie vragen. Uw antwoorden worden niet bewaard of verzonden.", mr_inside: "Zit de kwetsbare versie in uw product, of in een versie die uw klanten nog gebruiken?", mr_reach: "Is ze in uw product te misbruiken?", mr_used: "Hebt u betrouwbare aanwijzingen dat iemand haar in uw product heeft misbruikt?", mrYes: "Ja", mrNo: "Nee", mrUnsure: "Weet ik niet", mrSource: "Op basis van punten 213 tot 218 van de richtsnoeren van de Commissie. Dit is geen juridisch advies.", mr_reportT: "Ja: meld het in het ENISA-portaal", mr_reportD: "De 24 uur lopen vanaf het moment dat u het redelijk zeker wist, niet vanaf nu. Vul die datum en tijd hieronder in.", mr_notoursT: "Ze zit niet in uw product: niets te melden", mr_notoursD: "Noteer welke versies u hebt gecontroleerd. Verandert het advies, controleer dan opnieuw.", mr_unreachableT: "Melden is niet verplicht", mr_unreachableD: "Is ze in uw product niet te misbruiken, dan telt ze daar niet als actief uitgebuit. Noteer waarom, los haar op zodra het kan en licht de beheerder van het component in als die het nog niet weet.", mr_unusedT: "Melden is voorlopig niet verplicht", mr_unusedD: "Aanvallen bij anderen verplichten u niet tot melden, maar u moet de kwetsbaarheid wel aanpakken. Los haar snel op en let op tekenen van een aanval: raakt die uw product, dan beginnen de 24 uur.", mr_investigateT: "Onderzoek het nu", mr_investigateD: "Twijfel heft de plicht niet op: de beoordeling moet meteen gebeuren. Noteer wanneer u begon en wat u vindt. Zodra u redelijk zeker weet dat ze in uw product wordt misbruikt, beginnen de 24 uur.",
      a14Guide: "Lees de gids over artikel 14", a14Slug: "artikel-14-melden-enisa-24-uur-cra", a14Title: "Termijncalculator voor artikel 14", a14Sub: "Tijden in uw lokale tijd, de gekopieerde tijdlijn in UTC.", a14Lbl: "U was op de hoogte (uw lokale tijd)", a14S1: "Vroegtijdige waarschuwing binnen 24 uur", a14S2: "Melding binnen 72 uur", a14S3: "Eindverslag: 14 dagen na de oplossing of beperkende maatregel", a14Copy: "Kopieer tijdlijn", a14Copied: "Tijdlijn gekopieerd!", a14Note: "Uitgebuite kwetsbaarheden: art. 14(2). Ernstige incidenten: art. 14(4). De fabrikant blijft verantwoordelijk voor de officiële melding.", a14Fix: "Oplossing of beperkende maatregel beschikbaar (optioneel)", a14NoFix: "Begint zodra een oplossing of beperkende maatregel beschikbaar is",
      f64Title: "Maximale boetes volgens artikel 64", f64Sub: "Wettelijke maxima uit Verordening (EU) 2024/2847 voor uw omzet", f64Lbl: "Wereldwijde jaaromzet (€)", f64T1: "Bijlage I en artikelen 13 en 14 (2,5% of € 15 mln)", f64T2: "Overige CRA-verplichtingen (2% of € 10 mln)", f64T3: "Onjuiste informatie aan autoriteiten (1% of € 5 mln)", f64Note: "Het hoogste van de twee bedragen geldt. Autoriteiten moeten rekening houden met de bedrijfsgrootte. Micro- en kleine ondernemingen krijgen geen boete als ze de termijn van 24 uur missen (art. 64, lid 10). Geen juridisch advies.",
      copyExecBtn: "Samenvatting kopiëren", copyExecOk: "Samenvatting gekopieerd" }
  };
  function lang() { var s = $("#langSelect"); var l = (s && s.value) || document.documentElement.lang || "en"; return T[l] ? l : "en"; }
  function L(k, v) {
    var s = T[lang()][k]; if (s === undefined) s = T.en[k]; if (s === undefined) return k;
    if (!v) return s;
    s = s.replace(/\{(\w+)\}/g, function (m, x) { return v[x] !== undefined ? v[x] : m; });
    return window.CRACOMPLY_SCAN_API ? window.CRACOMPLY_SCAN_API.singularize(s) : s;
  }
  // CISA often repeats the vendor inside the product ("Acronis", "Acronis Backup"): say it once.
  function kevName(vendor, product) {
    vendor = String(vendor || "").trim(); product = String(product || "").trim();
    if (vendor && product.toLowerCase() === vendor.toLowerCase()) return [vendor, ""];
    if (vendor && product.toLowerCase().indexOf(vendor.toLowerCase() + " ") === 0) return [vendor, product.slice(vendor.length + 1).trim()];
    return [vendor, product];
  }

  // The Annex V step is ready only with the visitor's own three fields, never with the sample product.
  function annexStep(company, product, support) {
    var sample = /\[(EXAMPLE|EJEMPLO|BEISPIEL|EXEMPLE|ESEMPIO|VOORBEELD)\]|\(Fictional Example\)/;
    if (sample.test(company) || sample.test(product)) return "pending";
    var filled = [company, product, support].filter(function (v) { return String(v || "").trim(); }).length;
    return filled === 3 ? "done" : (filled ? "prog" : "pending");
  }

  function applyLabels() { $$("[data-fx]").forEach(function (el) { el.textContent = L(el.getAttribute("data-fx")); }); }

  var rerender = [];   // functions that rebuild language-dependent bits
  function goView(id) { // the workspace opens on the tool that was open last
    var panel = $(".tab-panel.active");
    var tool = panel ? panel.id : "tab-kev";
    var sel = id === "view-pricing" ? "#proKitBtn" : id === "view-workspace" ? `.tab-btn[data-tab="${tool}"]` : `.sb-item[data-view="${id}"]`;
    var b = $(sel);
    if (b) b.click();
  }
  function entryName(b) { // a menu entry's own name, without the "only in the Pro Kit" note for screen readers
    return Array.from(b.childNodes).filter(function (n) { return !(n.getAttribute && n.getAttribute("data-fx")); }).map(function (n) { return n.textContent; }).join("").trim();
  }
  function purchaseReturn(search) { // Polar adds a session key to the address when it sends a buyer back; it must not stay there
    var bought = /[?&]customer_session_token=[^&]/.test(search || "");
    var rest = (search || "").replace(/^\?/, "").split("&").filter(function (part) { return part && part.indexOf("customer_session_token=") !== 0; });
    return { bought: bought, search: rest.length ? "?" + rest.join("&") : "" };
  }
  function ownsKit(saved, search) {
    return saved === "1" || /[?&]kit=1(?:&|$)/.test(search || "");
  }

  function percent(share) {
    return new Intl.NumberFormat(lang(), { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(share);
  }

  /* The verdict never looks better than the open findings, whatever the score. */
  function verdictLevel(score, active) {
    if (!active.length) return "good";
    if (score < 45 || active.some(function (r) { return r.isKev === true || r.severity === "CRITICAL"; })) return "crit";
    return "attn";
  }

  /* ---------- Sliding highlight (one element that travels between items) ---------- */
  function splitNotes(notes, plan) { // the first notes say whether a proposed version is safe: those are never folded
    var must = ["affected", "unchecked"].filter(function (state) { return plan.some(function (g) { return g.targetState === state; }); }).length;
    if (notes.length - must < 2) must = notes.length;
    return [notes.slice(0, must), notes.slice(must)];
  }
  function paperTheme(win, root) { // dark mode would print light text on white paper
    var was, on = false;
    win.addEventListener("beforeprint", function () { if (on) return; on = true; was = root.getAttribute("data-theme"); root.setAttribute("data-theme", "light"); });
    win.addEventListener("afterprint", function () { if (!on) return; on = false; if (was) root.setAttribute("data-theme", was); else root.removeAttribute("data-theme"); });
  }
  function showInRow(row, item) { // narrow screens: menus scroll sideways, so the open entry is centred if it is cut off
    var r = row.getBoundingClientRect(), i = item.getBoundingClientRect(), left = i.left - r.left;
    if (row.scrollWidth <= row.clientWidth || (left >= 0 && left + i.width <= row.clientWidth)) return;
    row.scrollLeft = Math.max(0, row.scrollLeft + left - (row.clientWidth - i.width) / 2);
  }
  function slider(container, itemSel, cls, viewEl) {
    var ind = h("div", cls), shown = null; container.appendChild(ind);
    function go() {
      var a = container.querySelector(itemSel + ".active");
      if (!a || !a.offsetHeight) { ind.style.opacity = "0"; return; }
      ind.style.opacity = "1";
      ind.style.setProperty("--y", a.offsetTop + "px");
      ind.style.height = a.offsetHeight + "px";
      if (a !== shown) { shown = a; showInRow(container, a); } // only when it changes: your own scrolling stays
    }
    ind.style.transition = "none"; go();
    requestAnimationFrame(function () { requestAnimationFrame(function () { ind.style.transition = ""; }); });
    new MutationObserver(go).observe(container, { subtree: true, attributes: true, attributeFilter: ["class"] });
    if (viewEl) new MutationObserver(function () { ind.style.transition = "none"; go(); requestAnimationFrame(function () { ind.style.transition = ""; }); }).observe(viewEl, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", go);
    if (window.ResizeObserver) { // a longer label (another language) moves the items below it
      var ro = new ResizeObserver(function () { go(); });
      $$(itemSel, container).forEach(function (el) { ro.observe(el); });
    }
    setTimeout(go, 250);
  }

  safe(function () { paperTheme(window, document.documentElement); });

  /* ---------- 1. Sidebar: highlight + local-data block (moved out of the old strip) ---------- */
  safe(function () {
    var sb = $("#navList"); if (!sb) return;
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

  /* ---------- 2. Menu: which group is open, and the folded menu on narrow screens ---------- */
  safe(function () {
    var list = $("#navList"), toggle = $("#navToggle"), ws = $("#view-workspace"), title = $("#wsTitle"); if (!list || !toggle) return;
    function sync() {
      var on = $(".sb-item.active", list), panel = $(".tab-panel.active");
      $("#navNow").textContent = on ? entryName(on) : "";
      var tool = panel && $('.tab-btn[data-tab="' + panel.id + '"]', list), g = tool;
      while (g && !g.classList.contains("sb-group")) g = g.previousElementSibling;
      if (!g || !title) return;
      var key = g.getAttribute("data-fx");
      ws.setAttribute("data-group", key); title.setAttribute("data-fx", key); title.textContent = L(key);
    }
    function fold(open) { list.classList.toggle("open", open); toggle.setAttribute("aria-expanded", String(open)); }
    toggle.addEventListener("click", function () { fold(!list.classList.contains("open")); });
    list.addEventListener("click", function (e) { if (e.target.closest(".sb-item")) fold(false); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".sidebar")) fold(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && list.classList.contains("open")) { fold(false); toggle.focus(); } });
    new MutationObserver(sync).observe(list, { subtree: true, attributes: true, attributeFilter: ["class"], childList: true, characterData: true });
    rerender.push(sync); sync();
  });

  /* ---------- 2b. Someone who has the Pro Kit stops seeing its offer (an answer kept in this browser; there are no accounts) ---------- */
  safe(function () {
    var KEY = "cracomply_v5_has_kit", root = document.documentElement;
    function read() { try { return localStorage.getItem(KEY); } catch (_) { return null; } }
    function show(on) { root.classList.toggle("has-kit", on); }
    function answer(on) {
      try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch (_) { /* storage closed: it lasts this visit */ }
      show(on);
      var next = $(on ? "#kitBackBtn" : "#haveKitBtn"); if (next) next.focus();
    }
    var back = purchaseReturn(window.location.search);
    if (back.search !== window.location.search) window.history.replaceState(window.history.state, "", window.location.pathname + back.search + window.location.hash);
    root.classList.toggle("just-bought", back.bought);
    var on = back.bought || ownsKit(read(), back.search);
    if (on) { try { localStorage.setItem(KEY, "1"); } catch (_) { /* same */ } }
    show(on);
    $("#haveKitBtn").addEventListener("click", function () { answer(true); });
    $("#kitBackBtn").addEventListener("click", function () { answer(false); });
    var erase = $("#eraseAllLocalBtn"); if (erase) erase.addEventListener("click", function () { show(ownsKit(read(), "")); });
  });

  /* ---------- 3. Overview: real deadline state + live KEV feed ---------- */
  safe(function () {
    var now = Date.now(), ds = [Date.UTC(2024, 11, 11), Date.UTC(2026, 8, 11), Date.UTC(2027, 11, 11)];
    var ex = $("#heroExampleBtn");
    if (ex) ex.addEventListener("click", function () { goView("view-scanner"); $("#demoBtn").click(); });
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
        var main = h("div", "kev-main"); main.setAttribute("translate", "no"); var nm = kevName(it.vendorProject, it.product); var v = h("div", "kev-vendor", nm[0]);
        if (nm[1]) { v.appendChild(document.createTextNode(" ")); v.appendChild(h("span", "", nm[1])); }
        main.appendChild(v); main.appendChild(h("div", "kev-name", it.vulnerabilityName || it.cveID));
        var meta = h("div", "kev-meta");
        if (it.knownRansomwareCampaignUse === "Known") meta.appendChild(h("span", "tag-kev", L("ransom")));
        meta.appendChild(h("span", "mono", it.cveID)); meta.appendChild(h("span", "", ago(it.dateAdded)));
        row.appendChild(main); row.appendChild(meta);
        row.addEventListener("click", openKev);
        host.appendChild(row);
      });
    }
    function openKev() { var t = $('.tab-btn[data-tab="tab-kev"]'); if (t) t.click(); }
    var all = $("#kevViewAll"); if (all) all.addEventListener("click", openKev);
    rerender.push(draw);
    fetch("/data/kev-cra.json").then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (d) {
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
  var SEV = { CRITICAL: ["--c-crit", "sevCritical"], HIGH: ["--c-high", "sevHigh"], MEDIUM: ["--c-med", "sevMedium"], LOW: ["--c-low", "sevLow"], UNKNOWN: ["--c-low", "sevUnknown"] };
  var CHEV = '<svg class="fx-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';
  var ICON = {
    good: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    attn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
    crit: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>'
  };

  safe(function () {
    var results = $("#scanResults"), tbody = $("#vulnTableBody"); if (!results || !tbody) return;
    var tableCard = tbody.closest(".table-card"), hashEl = $("#scannedFileHash");

    var verdict = h("div", "verdict"), vBadge = h("div", "v-badge"), vText = h("div"), vTitle = h("div", "v-title"), vName = h("span"), vSum = h("div", "v-sum"), vMix = h("div", "v-mix"), vReach = h("div", "v-sum v-reach");
    vText.appendChild(vTitle); vText.appendChild(vSum); vText.appendChild(vMix); vText.appendChild(vReach); 
    var gauge = $(".gauge-card", results), ring = $("#gaugeRing"), ghost = ring.cloneNode(false);
    vTitle.appendChild(vBadge); vTitle.appendChild(vName); verdict.appendChild(gauge); verdict.appendChild(vText); verdict.id = "resSummary";
    ghost.removeAttribute("id"); ghost.setAttribute("class", "gauge-ghost"); ring.parentNode.insertBefore(ghost, ring);
    results.insertBefore(verdict, results.firstChild);

    /* plan card */
    var plan = h("div", "fx-plan"), pHead = h("div", "fx-plan-head"), pTitle = h("h3"), pSub = h("small"), pSeg = h("div", "seg"), bPkg = h("button"), bAll = h("button"), list = h("div", "fx-plan-list");
    bPkg.type = bAll.type = "button"; press(bPkg, true); press(bAll, false);
    var tw = h("div"); tw.appendChild(pTitle); tw.appendChild(pSub);
    pSeg.appendChild(bPkg); pSeg.appendChild(bAll); pHead.appendChild(tw); pHead.appendChild(pSeg); plan.appendChild(pHead);
    window.addEventListener("beforeprint", function () { var d = $(".fx-before", plan); if (d) d.open = true; }); // paper has nothing to unfold
    var pNotes = h("div", "fx-plan-notes"); plan.appendChild(pNotes); plan.appendChild(list); plan.id = "resPlan";
    var C = window.CRACOMPLY_CHARTS, risk = $("#riskMap"), picked = new Set(), groups = [];

    /* what would be left if the marked updates were applied */
    var what = h("div", "fx-what"), wNums = h("div", "fx-what-nums"), wActs = h("div", "fx-what-acts"), wCopy = h("button", "btn btn-sm btn-white"), wNone = h("button", "btn btn-sm btn-ghost"), wNote = h("p", "fx-what-note"), cells = {};
    ["wUpdates", "wClosed", "wOpen", "wScore"].forEach(function (k) { var d = h("div"), n = h("strong", "", "0"), s = h("span"); d.appendChild(n); d.appendChild(s); wNums.appendChild(d); cells[k] = { box: d, num: n, label: s }; });
    wCopy.type = wNone.type = "button"; wActs.appendChild(wNone); wActs.appendChild(wCopy); what.appendChild(wNums); what.appendChild(wActs); what.appendChild(wNote); plan.appendChild(what);
    what.setAttribute("role", "status"); what.hidden = true;
    var bEvery = h("button", "btn btn-sm btn-ghost fx-pick-all"); bEvery.type = "button";
    function tween(n, to) {
      var from = parseInt(n.textContent, 10) || 0, start = performance.now(); cancelAnimationFrame(n._raf);
      if (reduce || document.hidden || from === to) { n.textContent = to; return; }
      (function step(now) { var p = Math.min(1, Math.max(0, now - start) / 420); n.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) n._raf = requestAnimationFrame(step); })(start);
    }
    function pickedFindings(scan) { return scan.findings.filter(function (f) { return picked.has(C.keyOf(f)); }); }
    function syncPicks() {
      var api = window.CRACOMPLY_SCAN_API, scan = window.CRACOMPLY_LAST_SCAN && window.CRACOMPLY_LAST_SCAN(); if (!scan) return;
      var m = C.closing(groups, picked), closed = new Set(), whole = new Set(), can = groups.filter(function (g) { return g.closed.length; });
      groups.forEach(function (g) { var k = C.keyOf(g); if (!picked.has(k)) return; g.closed.forEach(function (id) { closed.add(k + "|" + id); }); if (g.closed.length === g.items.length) whole.add(k); });
      what.hidden = !m.picked;
      tween(cells.wUpdates.num, m.picked); tween(cells.wClosed.num, m.pickedCloses); tween(cells.wOpen.num, m.pickedLeft);
      var after = api.computeScoreAndCounts(scan.findings.filter(function (f) { return !closed.has(C.keyOf(f) + "|" + f.id); }), scan.evaluation);
      cells.wScore.box.style.display = after.scoreAvailable ? "" : "none"; if (after.scoreAvailable) tween(cells.wScore.num, after.score);
      ghost.style.strokeDashoffset = m.picked && after.scoreAvailable ? 314 * (1 - after.score / 100) : 314;
      $$("[data-key]", results).forEach(function (n) { n.classList.toggle("healed", whole.has(n.getAttribute("data-key"))); });
      $$(".fx-pick input", list).forEach(function (i) { i.checked = picked.has(i.value); });
      bEvery.textContent = C.t(can.length && m.picked === can.length ? "pickNone" : "pickAll"); bEvery.style.display = can.length > 1 ? "" : "none";
      wCopy.style.display = m.picked && api.buildFixCommands(pickedFindings(scan), "all", scan.findings) ? "" : "none";
    }
    bEvery.addEventListener("click", function () {
      var can = groups.filter(function (g) { return g.closed.length; }), all = can.every(function (g) { return picked.has(C.keyOf(g)); });
      picked.clear(); if (!all) can.forEach(function (g) { picked.add(C.keyOf(g)); }); syncPicks();
    });
    wNone.addEventListener("click", function () { picked.clear(); syncPicks(); bEvery.focus(); });
    wCopy.addEventListener("click", function () {
      var scan = window.CRACOMPLY_LAST_SCAN(), cmd = window.CRACOMPLY_SCAN_API.buildFixCommands(pickedFindings(scan), "all", scan.findings);
      navigator.clipboard.writeText(cmd).then(function () { wCopy.textContent = C.t("pickCopied"); setTimeout(function () { wCopy.textContent = C.t("pickCopy"); }, 1600); }, function () { window.prompt(C.t("pickCopy"), cmd); });
    });
    /* where you are in the result, and one click to any other part */
    var nav = h("nav", "res-nav"), stops = [["navSum", "resSummary"], ["navMap", "riskMap"], ["navPlan", "resPlan"], ["navUp", "upkeepBox"], ["navLic", "licenceBox"], ["navFiles", "resFiles"], ["navHist", "historyBox"]].map(function (s) {
      var a = h("a"); a.href = "#" + s[1]; nav.appendChild(a);
      a.addEventListener("click", function (e) { var to = document.getElementById(s[1]); e.preventDefault(); if (to.tagName === "DETAILS") to.open = true; to.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); });
      return { key: s[0], id: s[1], a: a };
    });
    results.insertBefore(nav, verdict.nextSibling);
    function drawNav() {
      nav.setAttribute("aria-label", C.t("navLabel"));
      stops.forEach(function (s) { s.a.textContent = C.t(s.key); });
      spy();
    }
    var lit = null;
    function spy() {
      var line = nav.getBoundingClientRect().bottom + 40, now = stops[0];
      stops.forEach(function (s) { var to = document.getElementById(s.id); s.a.hidden = !to || !to.getClientRects().length; if (!s.a.hidden && to.getBoundingClientRect().top <= line) now = s; });
      stops.forEach(function (s) { if (s === now) s.a.setAttribute("aria-current", "true"); else s.a.removeAttribute("aria-current"); });
      if (now !== lit) { lit = now; showInRow(nav, now.a); }
    }
    var spying = 0;
    window.addEventListener("scroll", function () { if (!spying) spying = requestAnimationFrame(function () { spying = 0; if (nav.getClientRects().length) spy(); }); }, { passive: true });
    function openPackage(key) {
      var at = groups.findIndex(function (g) { return C.keyOf(g) === key; }); if (at < 0) return;
      shown = Math.max(shown, at + 1); openSet[key] = true; touched = true; setMode("pkg"); render();
      var row = $$(".fx-group", list)[at]; if (!row) return;
      row.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); $(".fx-g-head", row).focus({ preventScroll: true });
      row.classList.add("flash"); setTimeout(function () { row.classList.remove("flash"); }, 1400);
    }
    tableCard.parentNode.insertBefore(plan, tableCard);
    var mode = "pkg";
    function setMode(m) {
      mode = m; press(bPkg, m === "pkg"); press(bAll, m === "all");
      list.style.display = m === "pkg" ? "" : "none"; tableCard.style.display = m === "all" ? "" : "none"; pSub.style.display = m === "pkg" ? "" : "none";
    }
    bPkg.addEventListener("click", function () { setMode("pkg"); }); bAll.addEventListener("click", function () { setMode("all"); });

    var bCopy = h("button", "btn btn-sm btn-secondary fx-copy-plan"); bCopy.type = "button"; pSeg.parentNode.insertBefore(bEvery, pSeg); pHead.appendChild(bCopy);
    bCopy.addEventListener("click", function () {
      var scan = window.CRACOMPLY_LAST_SCAN && window.CRACOMPLY_LAST_SCAN(); if (!scan) return;
      navigator.clipboard.writeText(window.CRACOMPLY_SCAN_API.buildPlanMarkdown(scan)).then(function () {
        bCopy.textContent = L("copiedBtn"); setTimeout(function () { bCopy.textContent = L("copyPlan"); }, 1600);
      }, function () { window.prompt(L("copyPlan"), window.CRACOMPLY_SCAN_API.buildPlanMarkdown(scan)); });
    });
    var PLAN_STEP = 20, shown = PLAN_STEP;
    var openSet = {}, touched = false, lastHash = "";
    function drawMix(active) {
      vMix.textContent = "";
      if (!active.length) return;
      var bar = h("div", "fx-hbar"), legend = h("div", "fx-hleg"), cnt = {};
      active.forEach(function (f) { var k = SEV[f.severity] ? f.severity : "UNKNOWN"; cnt[k] = (cnt[k] || 0) + 1; });
      Object.keys(SEV).forEach(function (k) {
        if (!cnt[k]) return;
        var color = "var(" + (k === "UNKNOWN" ? "--subtle" : SEV[k][0]) + ")", seg = h("i"), item = h("span"), dot = h("b");
        seg.style.flexGrow = cnt[k]; seg.style.background = dot.style.background = color; bar.appendChild(seg);
        item.appendChild(dot); item.appendChild(document.createTextNode(L(SEV[k][1]) + " " + cnt[k])); legend.appendChild(item);
      });
      bar.setAttribute("aria-hidden", "true"); legend.setAttribute("role", "group"); legend.setAttribute("aria-label", L("vizSevTitle"));
      vMix.appendChild(bar); vMix.appendChild(legend);
    }
    function labels() {
      pTitle.textContent = L("planTitle"); pSub.textContent = L("planSub"); bPkg.textContent = L("byPkg"); bAll.textContent = L("allAdv"); bCopy.textContent = L("copyPlan");
      wNone.textContent = C.t("pickNone"); wCopy.textContent = C.t("pickCopy"); wNote.textContent = C.t("wNote");
      Object.keys(cells).forEach(function (k) { cells[k].label.textContent = C.t(k); });
    }
    function render() {
      labels();
      var api = window.CRACOMPLY_SCAN_API, scan = window.CRACOMPLY_LAST_SCAN ? window.CRACOMPLY_LAST_SCAN() : null;
      var gs = api && scan ? api.buildFixPlan(scan.findings) : [];
      var active = gs.reduce(function (all, g) { return all.concat(g.items); }, []);
      bCopy.style.display = gs.length ? "" : "none";
      var hasRows = Boolean(scan && scan.findings && scan.findings.length);
      pSeg.style.display = hasRows ? "" : "none";

      /* verdict (respects evaluation state so offline/failed/partial never displays Healthy) */
      var lastScan = scan;
      var evSt = lastScan && lastScan.evaluation ? lastScan.evaluation.overallStatus : "complete";
      var score = lastScan && lastScan.scoreAvailable !== false && typeof lastScan.score === "number" ? lastScan.score : null;
      var kev = active.filter(function (r) { return r.isKev === true; }).length;
      var dEl = $("#depCount"), deps = parseInt(dEl.getAttribute("data-final") || dEl.textContent, 10) || gs.length;
      if (evSt !== "complete") {
        verdict.setAttribute("data-level", "attn"); vBadge.innerHTML = ICON.attn;
        vName.textContent = L(evSt === "partial" ? "vPartial" : "vUneval");
        vSum.innerHTML = evSt === "omitted_offline"
          ? L("vOfflineSum", { d: deps })
          : (evSt === "partial" ? L("vPartSum", { d: deps, v: active.length }) : L("vFailSum", { d: deps }));
      } else {
        if (score !== null) {
          var lvl = verdictLevel(score, active);
          verdict.setAttribute("data-level", lvl); vBadge.innerHTML = ICON[lvl];
          vName.textContent = L(lvl === "good" ? (hasRows ? "vClosed" : "vGood") : lvl === "attn" ? "vAttn" : "vCrit");
        }
        vSum.innerHTML = active.length ? L("vSum", { v: active.length, p: gs.length, d: deps, k: kev }) : hasRows ? L("vClosedSum", { v: scan.findings.length, d: deps }) : (deps === 1 ? L("vNone1") : L("vNone", { d: deps }));
      }

      drawMix(evSt === "complete" || evSt === "partial" ? active : []);
      vReach.textContent = api && active.length ? [api.reachLine(active, lang()), api.oldestLine(active)].filter(Boolean).join(". ").replace(/\.\./g, ".") : "";

      /* the two pictures */
      groups = gs;
      var sevLabel = function (k) { return L(SEV[SEV[k] ? k : "UNKNOWN"][1]); }, seen = scan && (evSt === "complete" || evSt === "partial");
      risk.classList.toggle("hidden", !seen);
      if (seen) {
        C.drawMap($("#pkgMap"), scan, { sevLabel: sevLabel, open: openPackage });
        var urg = $("#urgMap"); urg.style.display = active.length ? "" : "none";
        if (active.length) C.drawUrgency(urg, scan.findings, { sevLabel: sevLabel, open: openPackage });
        C.drawOrigins($("#orgMap"), scan.findings, { sevLabel: sevLabel });
      }

      /* plan */
      var wasOpen = Boolean($(".fx-before[open]", pNotes)), notes = splitNotes(api ? api.planNotes(gs) : [], gs);
      list.textContent = ""; pNotes.textContent = "";
      notes[0].forEach(function (n) { pNotes.appendChild(h("p", "", n)); });
      if (notes[1].length) {
        var before = h("details", "fx-before"); before.open = wasOpen;
        before.appendChild(h("summary", "", L("planBefore", { n: notes[1].length })));
        notes[1].forEach(function (n) { before.appendChild(h("p", "", n)); });
        pNotes.appendChild(before);
      }
      var aside = hasRows ? scan.findings.length - active.length : 0;
      if (aside) {
        var bAside = h("button", "link-btn he-open", api.ut("planAside", { n: aside })); bAside.type = "button"; bAside.id = "planAside";
        bAside.addEventListener("click", function () { setMode("all"); var chip = $('.fx-chip[data-f="SETTLED"]', tableCard); chip.click(); chip.focus(); });
        pNotes.appendChild(bAside);
      }
      if (scan && scan.codeUse) pNotes.appendChild(h("p", "", api.codeSummary(scan))).setAttribute("role", "status");
      else if (gs.length && api.canReadCode(scan)) {
        var ask = h("p", "fx-code-ask", api.ut("cuAsk") + " "), bCode = h("button", "btn btn-sm btn-secondary", api.ut("cuBtn")); bCode.type = "button"; bCode.id = "codeUseBtn";
        bCode.addEventListener("click", function () { api.lookInCode(render, function () { bCode.disabled = true; bCode.textContent = api.ut("cuBusy"); }); });
        ask.appendChild(bCode); pNotes.appendChild(ask);
      }
      plan.style.display = evSt === "complete" || evSt === "partial" ? "" : "none";
      if (!gs.length) list.appendChild(h("p", "fx-plan-none", L("planNone")));
      if (!touched && gs.length && gs[0].items.length <= 5 && !Object.keys(openSet).length) openSet[C.keyOf(gs[0])] = true;
      var stairs = C.closing(gs, picked);
      if (gs.length) { var top = h("div", "fx-stair-top"); top.appendChild(h("strong", "", C.t("stairStart", { n: stairs.total }))); top.appendChild(h("span", "", C.t("stairKey"))); list.appendChild(top); }
      gs.slice(0, shown).forEach(function (g, at) {
        var key = C.keyOf(g), name = g.package, ver = "@" + g.version, target = g.target;
        var step = stairs.steps[at], wk = SEV[g.worst] ? g.worst : "UNKNOWN", counts = {};
        g.items.forEach(function (f) { if (g.closed.indexOf(f.id) >= 0) { var s = SEV[f.severity] ? f.severity : "UNKNOWN"; counts[s] = (counts[s] || 0) + 1; } });
        var grp = h("div", "fx-group" + (openSet[key] ? " open" : "")), row = h("div", "fx-row");
        var head = h("button", "fx-g-head"); head.type = "button"; head.setAttribute("aria-expanded", openSet[key] ? "true" : "false");
        grp.setAttribute("data-key", key);
        var pick = h("label", "fx-pick");
        if (step.closes) { var box = h("input"); box.type = "checkbox"; box.value = key; box.setAttribute("aria-label", C.t("pickOne", { p: name + ver })); box.addEventListener("change", function () { if (box.checked) picked.add(key); else picked.delete(key); syncPicks(); }); pick.appendChild(box); }
        var nm = h("span", "fx-name", name), facts = [L(SEV[wk][1])]; nm.appendChild(h("small", "", ver));
        if (g.via) facts.push(C.viaFact(g.via)); else if (typeof g.direct === "boolean") facts.push(L(g.direct ? "direct" : "transitive")); if (g.dev === true) facts.push(L("devOnly"));
        var uses = api.codeUse(scan, g); if (uses) facts.push(api.ut(uses.by ? "cuShortVia" : uses.files.length ? "cuShortYes" : "cuShortNo"));
        nm.appendChild(h("span", "fx-facts", facts.join(", ").replace(/^./, function (c) { return c.toUpperCase(); })));
        var bar = h("span", "fx-stair"), fill = h("i", "fx-stair-bar"); bar.setAttribute("aria-hidden", "true"); bar.style.setProperty("--n", at);
        fill.style.left = 100 * step.start / stairs.total + "%"; fill.style.width = 100 * step.closes / stairs.total + "%";
        Object.keys(SEV).forEach(function (k) { if (counts[k]) { var i = h("b"); i.style.flexGrow = counts[k]; i.style.background = C.colour(k); fill.appendChild(i); } });
        if (step.closes) bar.appendChild(fill);
        var cnt = h("span", "fx-count", !step.closes ? C.t("closesNone") : step.closes < step.count ? C.t("closesSome", { n: step.closes, m: step.count }) : C.t("closes", { n: step.closes }));
        cnt.appendChild(h("small", "", C.t("left", { n: step.left })));
        var fx = h("span", "fx-fix"); if (g.malicious) { fx.className += " is-malicious"; fx.textContent = window.CRACOMPLY_SCAN_API.ut("fixRemove"); } else if (target) { fx.appendChild(document.createTextNode(L("upgradeTo") + " ")); fx.appendChild(h("code", "", target)); if (g.jump) fx.appendChild(h("small", "fx-jump", L("bigJump"))); } else fx.textContent = L(g.state === "none" ? "noFix" : "checkAdv");
        head.appendChild(nm); head.appendChild(bar); head.appendChild(cnt); head.appendChild(fx); head.insertAdjacentHTML("beforeend", CHEV);
        row.appendChild(pick); row.appendChild(head);
        grp.addEventListener("pointerenter", function () { C.light(key); }); grp.addEventListener("pointerleave", function () { C.light(null); });
        var body = h("div", "fx-g-body"), inner = h("div", "fx-g-inner");
        g.items.forEach(function (r) {
          var row = h("div", "fx-adv"), a = h("a", "", r.cve); a.href = "https://osv.dev/vulnerability/" + encodeURIComponent(r.id); a.target = "_blank"; a.rel = "noopener";
          var code = h("code"), sk = SEV[r.severity] ? r.severity : "UNKNOWN"; code.appendChild(a);
          row.appendChild(code); row.appendChild(h("span", "sev-" + sk, L(SEV[sk][1])));
          var note = /^v?\d/.test(r.fixed) ? L("fixedIn", { v: r.fixed }) : L(r.fixed === "No fix published" ? "noFix" : "checkAdv");
          if (typeof r.epss === "number") note += ". " + L("epss", { p: percent(r.epss) });
          var since = api.publishedAgo(r.published); if (since) note += ". " + since;
          if (r.vexStatus === "affected") note += ". " + api.ut("vexAff");
          else api.answersFor(r, scan.answers).forEach(function (a) { note += ". " + api.answerSays(a); });
          var says = h("span", "muted", note), bHelp = h("button", "link-btn he-open", api.ut("heBtn")), at = scan.findings.indexOf(r);
          bHelp.type = "button"; bHelp.setAttribute("data-decide", at); bHelp.setAttribute("aria-label", api.ut("heBtn") + ": " + r.cve);
          bHelp.addEventListener("click", function () { api.openDecide(at); });
          says.appendChild(bHelp); row.appendChild(says);
          row.appendChild(r.isKev === true ? h("span", "tag-kev", "CISA KEV") : h("span"));
          inner.appendChild(row);
        });
        if (g.via) inner.appendChild(C.pathOf(g));
        if (uses) inner.appendChild(h("p", "fx-code", api.codeLine(scan, g)));
        var task = h("p", "fx-task");
        var copier = function (key, make, done) {
          var b = h("button", "btn btn-sm btn-secondary", api.ut(key)); b.type = "button";
          b.addEventListener("click", function () {
            var text = make();
            navigator.clipboard.writeText(text).then(function () {
              b.textContent = L("copiedBtn"); fxToast(done || L("copiedBtn"), false); setTimeout(function () { b.textContent = api.ut(key); }, 1600);
            }, function () { window.prompt(api.ut(key), text); });
          });
          task.appendChild(b);
        };
        copier("tkCopy", function () { return api.taskText(g, scan); });
        copier("cnCopy", function () { return api.noticeForCustomers(g, scan); }, api.ut("cnDone"));
        if (api.questionsForMaintainer(g)) copier("mqCopy", function () { return api.questionsForMaintainer(g); }, api.ut("mqDone"));
        inner.appendChild(task);
        body.appendChild(inner); grp.appendChild(row); grp.appendChild(body); list.appendChild(grp);
        head.addEventListener("click", function () {
          var o = !grp.classList.contains("open"); grp.classList.toggle("open", o); head.setAttribute("aria-expanded", o ? "true" : "false");
          touched = true; if (o) openSet[key] = true; else delete openSet[key];
        });
      });
      if (gs.length > shown) {
        var foot = h("div", "fx-plan-more"), bMore = h("button", "btn btn-sm btn-secondary", L("planMore", { n: Math.min(PLAN_STEP, gs.length - shown) }));
        bMore.type = "button";
        bMore.addEventListener("click", function () {
          var first = shown; shown += PLAN_STEP; render();
          var next = $$(".fx-g-head", list)[first]; if (next) next.focus();
        });
        foot.appendChild(h("p", "", L("planShown", { n: shown, t: gs.length, c: L("copyPlan") }))); foot.appendChild(bMore); list.appendChild(foot);
      }
      if (gs.length) list.appendChild(h("p", "fx-stair-end", C.t("stairEnd", { n: stairs.total - stairs.closable })));
      syncPicks(); setTimeout(drawNav, 60);
      var done = $("#scanDone"), diff = $("#diffBanner:not(.hidden) .diff-head"), said = scan ? spokenResult([vName.textContent, vSum.textContent].concat(diff ? Array.from(diff.childNodes, function (n) { return n.textContent; }) : [])) : "";
      if (done && done.textContent !== said) done.textContent = said;
      setMode(hasRows ? mode : "pkg");
      if (!gs.length) pSub.style.display = "none";
    }
    var tm = 0;
    function schedule() { clearTimeout(tm); tm = setTimeout(render, 20); }  // timer, not rAF: rAF is paused in background tabs
    if (hashEl) new MutationObserver(function () { var v = hashEl.textContent; if (v !== lastHash) { lastHash = v; shown = PLAN_STEP; openSet = {}; touched = false; picked.clear(); } }).observe(hashEl, { childList: true, characterData: true, subtree: true });
    new MutationObserver(schedule).observe(tbody, { childList: true });
    rerender.push(render);
    render();
  });

  /* the link must not change the view, only move the keyboard past the menus */
  safe(function () { var a = $("#skipLink"); if (a) a.addEventListener("click", function (e) { e.preventDefault(); $("#top").focus({ preventScroll: true }); }); });

  /* ---------- 6. Raw table: severity chips + search (for "All advisories") ---------- */
  safe(function () {
    var tbody = $("#vulnTableBody"), card = tbody && tbody.closest(".table-card"); if (!card) return;
    var head = $(".table-head-bar", card), bar = h("div", "fx-filters"), active = "ALL", query = "";
    var defs = [["ALL", "all"], ["CRITICAL", "sevCritical"], ["HIGH", "sevHigh"], ["MEDIUM", "sevMedium"], ["LOW", "sevLow"], ["KEV", null], ["SETTLED", "settled"]];
    defs.forEach(function (d) { var b = press(h("button", "fx-chip"), d[0] === "ALL"); b.type = "button"; b.setAttribute("data-f", d[0]); b.appendChild(document.createTextNode(d[1] ? L(d[1]) : "KEV")); b.appendChild(document.createTextNode(" ")); b.appendChild(h("b", "", "0")); bar.appendChild(b); });
    var search = h("input", "input fx-search"); search.type = "search"; bar.appendChild(search);
    head.insertAdjacentElement("afterend", bar);
    function labels() { defs.forEach(function (d, i) { if (d[1]) bar.children[i].firstChild.nodeValue = L(d[1]); }); search.placeholder = search.title = L("search"); }
    var busy = false;
    // app.js filters and pages the complete list; this bar only shows counts and sends the chosen filter.
    function apply() {
      if (busy) return; busy = true;
      var scan = window.CRACOMPLY_LAST_SCAN ? window.CRACOMPLY_LAST_SCAN() : null, all = scan ? scan.findings : [], api = window.CRACOMPLY_SCAN_API;
      $$(".fx-chip", bar).forEach(function (c) { c.lastElementChild.textContent = api ? api.filterFindings(all, c.getAttribute("data-f"), "").length : 0; });
      var kept = $('.fx-chip[data-f="SETTLED"]', bar); kept.hidden = kept.lastElementChild.textContent === "0" && active !== "SETTLED";
      var old = $(".fx-empty", tbody); if (old) old.remove();
      if (all.length && !api.filterFindings(all, active, query).length) { var tr = h("tr", "fx-empty"), td = h("td", "", L("none")); td.colSpan = 7; tr.appendChild(td); tbody.appendChild(tr); }
      bar.style.display = all.length ? "" : "none";
      setTimeout(function () { busy = false; }, 0);
    }
    function send() { if (window.CRACOMPLY_SET_TABLE_FILTER) window.CRACOMPLY_SET_TABLE_FILTER(active, query); apply(); }
    bar.addEventListener("click", function (e) { var b = e.target.closest(".fx-chip"); if (!b) return; active = b.getAttribute("data-f"); $$(".fx-chip", bar).forEach(function (c) { press(c, c === b); }); send(); });
    search.addEventListener("input", function () { query = search.value.trim().toLowerCase(); send(); });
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
    var figures = $("#scanFigures"); figures.insertBefore(strip, $("summary", figures).nextSibling);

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
      var cov = window.CRACOMPLY_SCAN_API.coverageOf(scan), totalDeps = cov.total, evalDeps = cov.done, covPct = cov.pct;
      var covColor = evSt === "complete" ? "var(--c-ok)" : (evSt === "partial" ? "var(--c-med)" : "var(--muted)");

      /* Card 1: Coverage Ring */
      var c1 = h("div", "fx-viz-card fx-viz-ring-card");
      c1.innerHTML = makeRing(evSt === "complete" || evSt === "partial" ? covPct : 0, covColor, evSt === "complete" || evSt === "partial" ? (covPct + "%") : "N/A");
      var m1 = h("div", "fx-viz-meta");
      m1.appendChild(h("div", "fx-viz-k", L("vizCovTitle")));
      m1.appendChild(h("div", "fx-viz-v", L("vizCovEval", { e: evalDeps, t: totalDeps })));
      c1.appendChild(m1);
      strip.appendChild(c1);


      /* Card 3: License Profile Bar */
      var c3 = h("div", "fx-viz-card");
      c3.appendChild(h("div", "fx-viz-k", L("vizLicTitle")));
      var perm = 0, copy = 0, unk = 0, none = 0;
      (scan.deps || []).forEach(function (d) {
        var group = window.CRACOMPLY_SCAN_API.licenceGroup(d.license);
        if (group === "permissive") perm++;
        else if (group === "strong" || group === "weak") copy++;
        else if (group === "none") none++;
        else unk++;
      });
      var bar3 = h("div", "fx-hbar"), leg3 = h("div", "fx-hleg");
      [[perm, "--c-ok", "vizLicPerm"], [copy, "--c-high", "vizLicCopy"], [unk, "--c-med", "vizLicUnk"], [none, "--subtle", "vizLicNone"]].forEach(function (it) {
        if (!it[0]) return;
        var seg = h("i"); seg.style.flexGrow = it[0]; seg.style.background = "var(" + it[1] + ")"; bar3.appendChild(seg);
        var sp = h("span"), dot = h("b"); dot.style.background = "var(" + it[1] + ")"; sp.appendChild(dot); sp.appendChild(document.createTextNode(L(it[2]) + " " + it[0])); leg3.appendChild(sp);
      });
      if (!perm && !copy && !unk && !none) { var s0 = h("i"); s0.style.flexGrow = 1; s0.style.background = "var(--line-2)"; bar3.appendChild(s0); }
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

  /* ---------- 9. Checklist progress: one piece per requirement, group by group ---------- */
  safe(function () {
    var tab = $("#tab-checklist"), grid = tab && $(".checklist-grid", tab); if (!grid) return;
    function drawChk() {
      var boxes = $$('input[type="checkbox"]', grid);
      grid.setAttribute("role", "group");
      grid.setAttribute("aria-label", L("chkSub", { d: boxes.filter(function (b) { return b.checked; }).length, t: boxes.length }));
      $$(".chk-group", grid).forEach(function (g) {
        var ticks = $$('input[type="checkbox"]', g), on = ticks.filter(function (b) { return b.checked; }).length;
        $$(".segs i", g).forEach(function (s, i) { s.dataset.status = i < on ? "complete" : "pending"; });
      });
    }
    grid.addEventListener("change", drawChk);
    if (window.MutationObserver) new MutationObserver(drawChk).observe(grid, { childList: true });
    rerender.push(drawChk);
    drawChk();

    /* The contact for reports, as a file ready to upload. Nothing typed here is stored. */
    var typed = {}, stOpen = false, touched = false, stBox = h("div"), pad = function (n) { return String(n).padStart(2, "0"); };
    var isoDay = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
    typed.expires = isoDay(new Date(Date.now() + 360 * 86400000));
    grid.after(stBox);
    function drawTxt() {
      stBox.textContent = "";
      var api = window.CRACOMPLY_SCAN_API, fold = h("details", "fx-portal fx-sectxt"), form = h("div", "fx-portal-form"), state = h("p", "fx-portal-state"), out = h("pre", "fx-sectxt-out"), foot = h("div", "fx-sectxt-btns"), now;
      fold.open = stOpen; fold.addEventListener("toggle", function () { stOpen = fold.open; });
      fold.appendChild(h("summary", "", L("stTitle"))); fold.appendChild(h("p", "muted small", L("stSub")));
      [["contact", "stContact", "security@example.com"], ["site", "stSite", "example.com"], ["policy", "stPolicy", "https://example.com/security"], ["langs", "stLangs", lang() === "en" ? "en" : lang() + ", en"], ["expires", "stExpires"]].forEach(function (f) {
        var l = h("label", "fx-calc-lbl" + (f[0] === "contact" ? " is-long" : "")), top = h("span", "", L(f[1])), box = h("input", "input"), must = f[0] === "contact" || f[0] === "expires";
        if (!must) top.appendChild(h("small", "", " (" + L("poOptional") + ")"));
        box.type = f[0] === "expires" ? "date" : "text"; box.value = typed[f[0]] || ""; box.autocomplete = "off"; box.spellcheck = false; box.setAttribute("data-st", f[0]);
        if (f[2]) box.placeholder = f[2];
        if (must) box.setAttribute("aria-required", "true");
        box.addEventListener("input", function () { typed[f[0]] = box.value; touched = true; show(); });
        l.appendChild(top); l.appendChild(box);
        if (f[0] === "contact") { var hint = h("small", "muted", L("stContactH")); l.appendChild(hint); }
        form.appendChild(l);
      });
      state.setAttribute("role", "status"); out.setAttribute("translate", "no"); out.tabIndex = 0; out.setAttribute("aria-label", "security.txt");
      var button = function (cls, key, go) { var b = h("button", "btn btn-sm " + cls, L(key)); b.type = "button"; b.addEventListener("click", go); foot.appendChild(b); };
      button("btn-white", "stDownload", function () { api.downloadFile("security.txt", now.text, "text/plain;charset=utf-8"); });
      button("btn-secondary", "stCopy", function () { navigator.clipboard.writeText(now.text).then(function () { fxToast(L("stCopied"), false); }, function () { window.prompt(L("stCopy"), now.text); }); });
      button("btn-secondary", "stRemind", function () {
        var p = typed.expires.split("-").map(Number), day = new Date(Math.max(new Date(p[0], p[1] - 1, p[2] - 14), Date.now() + 86400000));
        api.downloadFile("security-txt-reminder.ics", api.calendarFile({ id: "security-txt-" + typed.expires, day: day, summary: L("stCal"), text: L("stCalText", { d: new Date(p[0], p[1] - 1, p[2]).toLocaleDateString(lang(), { dateStyle: "long" }) }) }), "text/calendar;charset=utf-8");
      });
      function show() {
        now = securityTxt(typed, Date.now());
        var ok = !now.problems.length;
        state.textContent = ok ? L("stReady") : touched ? now.problems.map(function (k) { return L(k); }).join(" ") : "";
        state.classList.toggle("is-ready", ok); out.hidden = foot.hidden = !ok; out.textContent = now.text;
      }
      [form, state, out, foot].forEach(function (x) { fold.appendChild(x); });
      var notes = h("ul", "fx-portal-notes"); ["stNotePlace", "stNoteLaw", "stNoteAlive"].forEach(function (k) { notes.appendChild(h("li", "", L(k))); }); fold.appendChild(notes);
      stBox.appendChild(fold); show();
    }
    rerender.push(drawTxt); drawTxt();
  });

  /* ---------- 10. Interactive Filter en Search Bar for the guides ---------- */
  safe(function () {
    var tab = $("#tab-guides"), grid = tab && $(".guides-grid", tab); if (!tab || !grid) return;
    var links = $$(".guide-link", grid);
    if (!links.length) return;
    var bar = h("div", "fx-guide-bar"), langRow = h("div", "fx-g-row"), topicRow = h("div", "fx-g-row"), search = h("input", "input fx-g-search"), countEl = h("div", "fx-g-count");
    search.type = "search";
    bar.appendChild(langRow); bar.appendChild(topicRow); bar.appendChild(search); bar.appendChild(countEl);
    tab.insertBefore(bar, grid);

    var picked = null, curLang, curTopic = "ALL", curQ = "";
    var LANGS = ["ALL", "EN", "ES", "DE", "FR", "IT", "NL"];
    var TOPICS = [["ALL", "gTopicAll"], ["ANNEX", "gTopicAnnex"], ["STACK", "gTopicStack"], ["SME", "gTopicSme"]];

    function classify(a) {
      var href = (a.getAttribute("href") || "").toLowerCase();
      if (/annex|anexo|anhang|annexe|allegato|bijlage/.test(href)) return "ANNEX";
      if (/sbom|openvex|wordpress/.test(href)) return "STACK";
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
        var b = press(h("button", "fx-chip", lc === "ALL" ? L("gFilterAll") : lc), curLang === lc);
        b.type = "button";
        b.addEventListener("click", function () { picked = lc; applyGuides(); });
        langRow.appendChild(b);
      });
      TOPICS.forEach(function (tp) {
        var b = press(h("button", "fx-chip", L(tp[1])), curTopic === tp[0]);
        b.type = "button";
        b.addEventListener("click", function () { curTopic = tp[0]; applyGuides(); });
        topicRow.appendChild(b);
      });
      search.placeholder = search.title = L("gSearch");
    }
    function applyGuides() {
      curLang = window.CRACOMPLY_CHARTS.guideLang(lang(), picked);
      /* the buttons are built again: keep the keyboard on the one that was used */
      var row = [langRow, topicRow].filter(function (r) { return r.contains(document.activeElement); })[0];
      var at = row ? Array.prototype.indexOf.call(row.children, document.activeElement) : -1;
      buildBtns();
      if (row && row.children[at]) row.children[at].focus();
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
    // app.js writes the declaration as plain text; here it is laid out as a page. Copying still gives the plain text.
    if (typeof MutationObserver === "undefined") return;
    var watcher = new MutationObserver(dress);
    function dress() {
      watcher.disconnect();
      var lines = window.CRACOMPLY_CHARTS.docLines(pre.textContent);
      pre.textContent = "";
      lines.forEach(function (line, i) {
        var row = h("span", "doc-" + line.kind);
        line.parts.forEach(function (p) { row.appendChild(p.todo ? h("mark", "doc-todo", p.t) : document.createTextNode(p.t)); });
        if (i < lines.length - 1) row.appendChild(document.createTextNode("\n"));
        pre.appendChild(row);
      });
      watcher.observe(pre, { childList: true });
    }
    dress();
  });

  /* ---------- 12. Portable Local Session Save / Restore (0 EUR, no server, strict allowlist) ---------- */
  safe(function () {
    var foot = $(".sb-foot"); if (!foot) return;
    var ALLOWED_KEYS = [
      "cracomply_lang_v1", "cracomply_v5_theme", "cracomply_v5_strict_local",
      "cracomply_annex1_checklist_v1", "cracomply_annexv_preview_v1",
      "cracomply_v5_wizard", "cracomply_scan_history_v1", "cracomply_v5_projects", "cracomply_private_names_v1"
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
      a.download = "cracomply-session-" + window.CRACOMPLY_WORKSPACE_API.localDay() + ".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      flash(L("sessSaved"), false);
    });
    btnLoad.addEventListener("click", function () { fileIn.value = ""; fileIn.click(); });
    fileIn.addEventListener("change", function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      msgEl.textContent = "";
      if (f.size > 5 * 1024 * 1024) { flash(L("sessBad"), true); return; }
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var got = window.CRACOMPLY_WORKSPACE_API.readSession(JSON.parse(String(rd.result || "")));
          if (!got.ok) { flash(L("sessBad"), true); return; }
          if (got.replaces && !window.confirm(L("sessAsk"))) return;
          var keys = Object.keys(got.values), old = keys.map(function (k) { return localStorage.getItem(k); });
          try { keys.forEach(function (k) { localStorage.setItem(k, got.values[k]); }); }
          catch (e) { // no room: leave everything as it was
            keys.forEach(function (k, i) { if (old[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, old[i]); });
            throw e;
          }
          flash(L("sessLoaded", { n: keys.length }), false);
          setTimeout(function () { window.location.reload(); }, 900);
        } catch (e) {
          flash(L("sessBad"), true);
        }
      };
      rd.onerror = function () { flash(L("sessBad"), true); };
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

  /* Every word typed must appear, in any order; accents and capitals do not count */
  function findEntries(items, q) {
    function plain(x) { return String(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ß/g, "ss"); }
    var words = plain(q).split(/\s+/).filter(Boolean);
    function having(list) {
      return items.filter(function (it) { var text = plain(it.label + " " + (it.badge || "")); return list.every(function (w) { return text.indexOf(w) !== -1; }); });
    }
    var exact = having(words);
    // "comparer" also finds "Comparaison": without a match, long words count by their beginning
    return exact.length ? exact : having(words.map(function (w) { return w.length > 6 ? w.slice(0, Math.max(5, w.length - 3)) : w; }));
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
    listEl.id = "fxCmdList"; listEl.setAttribute("role", "listbox");
    inp.setAttribute("role", "combobox"); inp.setAttribute("aria-expanded", "true"); inp.setAttribute("aria-controls", "fxCmdList"); inp.setAttribute("aria-autocomplete", "list");
    inputWrap.appendChild(inp); inputWrap.appendChild(escKbd);
    modal.appendChild(inputWrap); modal.appendChild(listEl); overlay.appendChild(modal);
    document.body.appendChild(overlay);

    var items = [], activeIdx = 0;
    function collectItems() {
      var out = [];
      /* Everything in the menu, and the offer while it is shown */
      $$(".sb-item[data-view]").forEach(function (b) {
        if (!b.hasAttribute("data-lock") || !document.documentElement.classList.contains("has-kit"))
          out.push({ sec: "cmdSecNav", label: entryName(b), run: function () { b.click(); } });
      });
      var offer = $("#proKitBtn");
      if (offer && !document.documentElement.classList.contains("has-kit")) out.push({ sec: "cmdSecNav", label: offer.textContent.trim(), run: function () { offer.click(); } });
      /* Quick actions */
      out.push({ sec: "cmdSecAct", label: L("cmdActDemo"), run: function () { goView("view-scanner"); var d = $("#demoBtn"); if (d) d.click(); } });
      out.push({ sec: "cmdSecAct", label: L("cmdActPriv"), run: function () { var p = $("#privacyModeBtn"); if (p) p.click(); } });
      out.push({ sec: "cmdSecAct", label: L("cmdActTheme"), run: function () { var t = $("#themeToggleBtn"); if (t) t.click(); } });
      out.push({ sec: "cmdSecAct", label: L("sessSave"), run: function () { var s = $("#fxSessionSaveBtn"); if (s) s.click(); } });
      out.push({ sec: "cmdSecAct", label: L("sessLoad"), run: function () { var l = $("#fxSessionLoadBtn"); if (l) l.click(); } });
      [["en", "English"], ["es", "Español"], ["de", "Deutsch"], ["fr", "Français"], ["it", "Italiano"], ["nl", "Nederlands"]].forEach(function (l) {
        out.push({ sec: "cmdSecAct", label: l[1], run: function () { var sel = $("#langSelect"); sel.value = l[0]; sel.dispatchEvent(new Event("change", { bubbles: true })); } });
      });
      /* Guides */
      $$("#tab-guides .guide-link").forEach(function (a) {
        var sp = a.querySelector("span"), tg = a.querySelector(".mono-tag");
        out.push({ sec: "cmdSecGuides", label: sp ? sp.textContent.trim() : a.textContent.trim(), badge: tg ? tg.textContent.trim() : "EN", run: function () { window.location.href = a.getAttribute("href"); } });
      });
      return out;
    }

    function renderList() {
      var q = inp.value.trim(), all = collectItems();
      items = q ? findEntries(all, q).slice(0, 18) : all.slice(0, 14);
      if (!items.length) items = [{ label: L("cmdAsk", { q: q }), run: function () { askAssistant(q); } }];
      if (activeIdx >= items.length) activeIdx = 0;
      listEl.textContent = "";
      var lastSec = "";
      items.forEach(function (it, idx) {
        if (it.sec && it.sec !== lastSec) { lastSec = it.sec; listEl.appendChild(h("div", "fx-cmd-sec", L(it.sec))); }
        var row = h("button", "fx-cmd-item" + (idx === activeIdx ? " on" : "")); row.type = "button";
        row.id = "fxCmdOpt" + idx; row.tabIndex = -1; row.setAttribute("role", "option");
        row.appendChild(h("span", "fx-cmd-lbl", it.label));
        if (it.badge) row.appendChild(h("span", "mono-tag", it.badge));
        row.addEventListener("mouseenter", function () { activeIdx = idx; mark(); });
        row.addEventListener("click", function () { closeCmd(); it.run(); });
        listEl.appendChild(row);
      });
      mark();
    }
    function mark() {
      $$(".fx-cmd-item", listEl).forEach(function (el, j) { el.classList.toggle("on", j === activeIdx); el.setAttribute("aria-selected", String(j === activeIdx)); });
      inp.setAttribute("aria-activedescendant", "fxCmdOpt" + activeIdx);
    }
    function move(step) {
      activeIdx = (activeIdx + step + items.length) % items.length; mark();
      var on = $(".fx-cmd-item.on", listEl); if (on) on.scrollIntoView({ block: "nearest" });
    }
    function askAssistant(q) {
      var panel = $("#assistantPanel"), box = $("#assistantInput"); if (!panel || !box) return;
      if (panel.classList.contains("hidden")) $("#assistantFab").click();
      box.value = q; box.form.requestSubmit();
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
      else if (e.key === "ArrowDown" && items.length) { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp" && items.length) { e.preventDefault(); move(-1); }
      else if (e.key === "Enter" && items[activeIdx]) { e.preventDefault(); var fn = items[activeIdx].run; closeCmd(); fn(); }
    });
    function syncCmd() { trigTxt.textContent = L("cmdTrigger"); inp.placeholder = L("cmdPlaceholder"); inp.setAttribute("aria-label", L("cmdPlaceholder")); listEl.setAttribute("aria-label", L("cmdTrigger")); overlay.setAttribute("aria-label", L("cmdTrigger")); }
    rerender.push(syncCmd); syncCmd();
  });

  /* dialogs: the keyboard goes in when one opens, stays in while it is modal and returns to where it was */
  safe(function () {
    var dialogs = $$('[role="dialog"]'), back = null;
    if (!dialogs.length || !window.MutationObserver) return;
    function isOpen(d) { return !d.classList.contains("hidden"); }
    function stops(d) {
      return $$('a[href], button, input, select, textarea, [tabindex="0"]', d).filter(function (el) { return !el.disabled && el.getClientRects().length; });
    }
    ["focusin", "click", "keydown"].forEach(function (n) {  // Safari does not focus a clicked button, so the click counts too
      document.addEventListener(n, function (e) {
        var el = e.target.closest && e.target.closest("a[href], button, input, select, textarea, [tabindex]");
        if (el && !el.closest('[role="dialog"]')) back = el;
      }, true);
    });
    dialogs.forEach(function (d) {
      var was = isOpen(d);
      new MutationObserver(function () {
        var now = isOpen(d); if (now === was) return; was = now;
        var a = document.activeElement;
        if (now) { if (!d.contains(a)) { var f = stops(d)[0]; if (f) f.focus({ preventScroll: true }); } }
        else if (back && document.contains(back) && (!a || a === document.body || d.contains(a))) back.focus({ preventScroll: true });
      }).observe(d, { attributes: true, attributeFilter: ["class"] });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" && e.key !== "Tab") return;
      var d = dialogs.filter(function (x) { return isOpen(x) && (x.getAttribute("aria-modal") === "true" || x.contains(document.activeElement)); }).pop();
      if (!d) return;
      if (e.key === "Escape") { var x = $('[id^="close"]:not(.modal-backdrop)', d); if (x) x.click(); return; }
      if (d.getAttribute("aria-modal") !== "true") return;
      var all = stops(d), a = document.activeElement; if (!all.length) return;
      if (!d.contains(a) || a === (e.shiftKey ? all[0] : all[all.length - 1])) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
    });
  });

  /* ---------- 15. The four preparation steps as one path ---------- */
  safe(function () {
    var ws = $("#view-workspace .container"), C = window.CRACOMPLY_CHARTS; if (!ws || !C) return;
    var headRow = $(".section-head-row", ws);
    var pipe = h("nav", "fx-roadmap");
    ws.insertBefore(pipe, headRow ? headRow.nextSibling : ws.firstChild);
    function openTab(id) { return function () { var b = $('.tab-btn[data-tab="' + id + '"]'); if (b) b.click(); }; }
    var nodes = [["rmStep1", openTab("tab-wizard")], ["rmStep2", function () { goView("view-scanner"); }], ["rmStep3", openTab("tab-checklist")], ["rmStep4", openTab("tab-preview")]].map(function (d) {
      var btn = h("button", "fx-rm-step"), dot = h("span", "fx-rm-dot"), inf = h("span", "fx-rm-inf"), name = h("strong"), note = h("small");
      btn.type = "button"; dot.setAttribute("aria-hidden", "true");
      inf.appendChild(name); inf.appendChild(note); btn.appendChild(dot); btn.appendChild(inf);
      btn.addEventListener("click", d[1]); pipe.appendChild(btn);
      return { key: d[0], btn: btn, name: name, note: note };
    });

    function savedWizard() {
      var api = window.CRACOMPLY_WORKSPACE_API, proj = api && api.getActiveProject(api.loadProjects());
      return proj && !proj.isFictional ? proj.wizard : null;
    }
    function drawMenu(boxes, pv) {
      var api = window.CRACOMPLY_WORKSPACE_API, scans = window.CRACOMPLY_SCAN_API;
      var proj = api && api.getActiveProject(api.loadProjects()), reqs = proj && !proj.isFictional && Array.isArray(proj.requirements) ? proj.requirements : null;
      var states = C.menuStates({
        wizard: savedWizard(), ticked: boxes.filter(function (b) { return b.checked; }).length, total: boxes.length,
        annex: annexStep(pv[0], pv[1], pv[2]), filled: pv.filter(function (v) { return v.trim(); }).length,
        evidence: reqs ? { done: reqs.filter(function (r) { return r.status === "complete"; }).length, total: reqs.length } : null,
        exploited: scans && scans.exploitedNow ? scans.exploitedNow(scans.watchedProducts()) : 0
      });
      Object.keys(states).forEach(function (id) {
        var b = $('.tab-btn[data-tab="' + id + '"]'); if (!b) return;
        b.setAttribute("data-note", states[id].text); b.setAttribute("data-state", states[id].state);
      });
    }
    // Nodes stay in place, so a finished step fills in front of the person who finished it.
    function drawPipeline() {
      var boxes = $$('#tab-checklist input[type="checkbox"]');
      var pv = ["#pvCompany", "#pvProduct", "#pvSupport"].map(function (id) { var el = $(id); return el ? el.value : ""; });
      var steps = C.pathSteps({
        scan: window.CRACOMPLY_LAST_SCAN ? window.CRACOMPLY_LAST_SCAN() : null,
        wizard: savedWizard(),
        ticked: boxes.filter(function (b) { return b.checked; }).length, total: boxes.length || 10,
        annex: annexStep(pv[0], pv[1], pv[2]), filled: pv.filter(function (v) { return v.trim(); }).length
      });
      drawMenu(boxes, pv);
      pipe.setAttribute("aria-label", L("rmTitle"));
      nodes.forEach(function (n, i) {
        var st = steps[i], words = { done: "rmDone", prog: "rmInProg", pending: "rmPending" };
        n.btn.className = "fx-rm-step st-" + st.state;
        n.btn.style.setProperty("--p", st.p);
        n.name.textContent = L(n.key);
        n.note.textContent = L(st.note || words[st.state]) + (st.count && st.state === "prog" ? " (" + st.count + ")" : "");
      });
    }
    function soon() { setTimeout(drawPipeline, 60); }
    window.addEventListener("cracomply:scan-updated", soon);
    document.addEventListener("change", function (e) { if (e.target && e.target.closest && e.target.closest("#view-workspace")) soon(); });
    document.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest("#runWizardBtn, #evNewProjectBtn, .tab-btn")) soon(); });
    rerender.push(drawPipeline);
    setTimeout(drawPipeline, 150);
  });

  /* ---------- 16. Home page: what leaves the browser, drawn ---------- */
  safe(function () {
    var host = $("#homeFlow"); if (!host) return;
    function drawFlow() {
      host.textContent = "";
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
      host.appendChild(flow);
    }
    rerender.push(drawFlow);
    drawFlow();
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
      '<div class="fx-mock fx-mock-cli"><span>$ cra_audit_cli.py --offline</span><span class="ok">SBOM + SHA-256 OK</span><span>exit code 0</span></div>'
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
  /* Commission guidance C/2026/6013, points 213 to 218: which questions to ask and what the answers mean. A doubt is never a no. */
  function mustReport(a) {
    if (!a.inside) return { ask: ["inside"], result: "" };
    if (a.inside !== "yes") return { ask: ["inside"], result: a.inside === "no" ? "notours" : "investigate" };
    if (!a.reach) return { ask: ["inside", "reach"], result: "" };
    if (a.reach === "no") return { ask: ["inside", "reach"], result: "unreachable" };
    var result = !a.used ? "" : { yes: "report", no: "unused" }[a.used] || "investigate";
    return { ask: ["inside", "reach", "used"], result: result };
  }
  /* Article 14(5): either of the two cases makes an incident severe. A doubt is never a no. */
  function severeIncident(a) {
    if (!a.protects) return { ask: ["protects"], result: "" };
    if (a.protects === "yes") return { ask: ["protects"], result: "severe" };
    var result = !a.code ? "" : a.code === "yes" ? "severe" : a.protects === "no" && a.code === "no" ? "notsevere" : "investigate";
    return { ask: ["protects", "code"], result: result };
  }
  var YES_NO = [["yes", "mrYes"], ["no", "mrNo"], ["unsure", "mrUnsure"]];
  /* The security.txt file of RFC 9116. Either a valid file or what is wrong with it, never both. */
  function securityTxt(v, now) {
    var val = function (k) { return String(v[k] || "").trim(); }, problems = [], lines = [], contact = val("contact"), site = val("site"), policy = val("policy"), langs = val("langs").split(/[,;\s]+/).filter(Boolean);
    var web = function (s) { try { return /^https:\/\/[^\s"<>]+$/i.test(s) && /\.[a-z0-9-]+$/i.test(new URL(s).hostname); } catch (e) { return false; } };
    if (!contact) problems.push("stNoContact");
    else if (/^(mailto:)?[^\s@:,;<>"]+@[^\s@:,;<>"]+\.[^\s@:,;<>".]+$/i.test(contact)) lines.push("Contact: mailto:" + contact.replace(/^mailto:/i, ""));
    else if (web(contact)) lines.push("Contact: " + contact);
    else if (/^(tel:)?\+[\d ().-]{7,24}$/i.test(contact)) lines.push("Contact: tel:+" + contact.replace(/\D/g, ""));
    else problems.push("stBadContact");
    var until = /^\d{4}-\d\d-\d\d$/.test(val("expires")) ? Date.parse(val("expires") + "T23:59:59Z") : NaN;
    if (!(until > now)) problems.push("stBadDate");
    else if (until > now + 366 * 86400000) problems.push("stFar");
    else lines.push("Expires: " + val("expires") + "T23:59:59Z");
    if (langs.some(function (l) { return !/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(l); })) problems.push("stBadLangs");
    else if (langs.length) lines.push("Preferred-Languages: " + langs.join(", "));
    if (site) {
      var full = "https://" + site.replace(/^https?:\/\//i, "");
      if (web(full)) lines.push("Canonical: " + new URL(full).origin + "/.well-known/security.txt"); else problems.push("stBadSite");
    }
    if (policy) { if (web(policy)) lines.push("Policy: " + policy); else problems.push("stBadPolicy"); }
    return { problems: problems, text: problems.length ? "" : lines.join("\n") + "\n" };
  }

  /* A fold with a few questions, asked one at a time, and what the answers mean. Nothing is stored. */
  // Contact pages of the CSIRTs designated as coordinators: ENISA's list, read on 24 Dec 2026. Two addresses: the local language, then English.
  var CSIRTS = {
    AT: ["https://www.cert.at/de/ueber-uns/kontakt/", "https://www.cert.at/en/about-us/contact/", "de"], BE: ["https://ccb.belgium.be/contacts"],
    BG: ["https://www.govcert.bg/en/contact-us/"], HR: ["https://ncsc.hr/hr/kontakt"], CY: ["https://www.csirt.cy/en/contact-us"],
    CZ: ["https://nukib.gov.cz/cs/kontakty/"], DK: ["https://www.fe-ddis.dk/da/arbejdsomrade-a/Cybertruslen/"],
    EE: ["https://www.ria.ee/en/cyber-security/handling-cyber-incidents-cert-ee"], FI: ["https://www.kyberturvallisuuskeskus.fi/en/contact-us/contact"],
    FR: ["https://www.cert.ssi.gouv.fr/contact-us/"], DE: ["https://www.bsi.bund.de/CERT-Bund/", "https://www.bsi.bund.de/EN/CERT-Bund/", "de"],
    GR: ["https://cyber.gov.gr/el-csirt/"], HU: ["https://ncsc.gov.hu"], IE: ["https://www.ncsc.gov.ie/cra/"],
    IT: ["https://www.acn.gov.it/portale/csirt-italia/chi-siamo"], LV: ["https://cert.lv/uploads/par-mums/RFC_2350_CERT-LV_21072025.pdf"],
    LT: ["https://www.nksc.lt/kontaktai.html"], LU: ["https://www.circl.lu/pub/coordinated-vulnerability-disclosure/"], MT: ["https://www.mita.gov.mt"],
    NL: ["https://www.ncsc.nl/contact"], PL: ["https://cert.pl/en/cvd/"], PT: ["https://www.cncs.gov.pt/pt/certpt/rfc-2350"],
    RO: ["https://www.dnsc.ro/contact"], SK: ["https://www.sk-cert.sk"], SI: ["https://www.cert.si/en/about-si-cert/"],
    ES: ["https://www.incibe.es/incibe-cert/sobre-incibe-cert/notificaciones-vulnerabilidades-incidentes-CRA", "https://www.incibe.es/en/incibe-cert/about-us/reporting-vulnerabilities-incidents-CRA", "es"],
    SE: ["https://cert.se/rapportera/"]
  };
  function csirtFor(code, language) {
    var c = Object.prototype.hasOwnProperty.call(CSIRTS, code) ? CSIRTS[code] : null;
    return !c ? "" : c[1] && c[2] !== language ? c[1] : c[0];
  }
  function csirtCountries(language) {
    var names = null;
    try { names = new Intl.DisplayNames([language], { type: "region" }); } catch (e) { /* An old browser shows the country codes. */ }
    return Object.keys(CSIRTS).map(function (c) { return [c, names ? names.of(c) : c]; }).sort(function (a, b) { return a[1].localeCompare(b[1], language); });
  }
  function askFold(o) {
    var fold = h("details", "fx-portal fx-must"); fold.open = o.open;
    fold.addEventListener("toggle", function () { o.toggled(fold.open); });
    fold.appendChild(h("summary", "", L(o.title)));
    fold.appendChild(h("p", "muted small", L(o.sub)));
    var sets = {}, result = h("div", "he-result"); result.setAttribute("role", "status");
    function show() {
      var r = o.decide(o.answers);
      Object.keys(sets).forEach(function (q) { sets[q].hidden = r.ask.indexOf(q) < 0; });
      result.textContent = "";
      result.hidden = !r.result;
      if (!r.result) return;
      result.setAttribute("data-state", o.state[r.result] || "not_affected");
      result.appendChild(h("strong", "", L(o.text + r.result + "T")));
      result.appendChild(h("p", "", L(o.text + r.result + "D")));
    }
    Object.keys(o.questions).forEach(function (q) {
      var set = sets[q] = h("fieldset", "he-q"); set.appendChild(h("legend", "", L(o.text + q)));
      if (o.help && o.help[q]) set.appendChild(h("p", "muted small", L(o.help[q])));
      var row = h("div", "he-opts");
      o.questions[q].forEach(function (v) {
        var lab = h("label"), box = h("input"); box.type = "radio"; box.name = o.name + "-" + q; box.value = v[0]; box.checked = o.answers[q] === v[0];
        box.addEventListener("change", function () { o.answers[q] = v[0]; show(); });
        lab.appendChild(box); lab.appendChild(h("span", "", L(v[1]))); row.appendChild(lab);
      });
      set.appendChild(row); fold.appendChild(set);
    });
    fold.appendChild(result);
    if (o.note) fold.appendChild(h("p", "small", L(o.note)));
    var source = h("p", "muted small"), link = h("a", "", L(o.source)); link.href = o.href || "https://eur-lex.europa.eu/eli/C/2026/6013/oj"; link.target = "_blank"; link.rel = "noopener noreferrer";
    source.appendChild(link); fold.appendChild(source);
    show();
    return fold;
  }
  /* Commission guidance C/2026/6013, points 40 to 88: what publishing open source makes of someone under the CRA. */
  function ossRole(a) {
    if (a.control !== "yes") return { ask: ["control"], result: { no: "contributor", unsure: "unsure" }[a.control] || "" };
    var ask = ["control", "who"];
    if (!a.who) return { ask: ask, result: "" };
    // What a non-profit earns does not turn it into a manufacturer, so it is not asked.
    if (a.who !== "nonprofit") {
      ask.push("money");
      if (a.money !== "no") return { ask: ask, result: { yes: "maker", unsure: "unsure" }[a.money] || "" };
      if (a.who === "person") return { ask: ask, result: "person" };
    }
    ask.push("support");
    return { ask: ask, result: { yes: "steward", no: "none", unsure: "unsure" }[a.support] || "" };
  }
  // Art. 14(2): 24 h and 72 h run from awareness; the 14 days run from the moment a fix or mitigation is available.
  // Art. 14(4): for a severe incident the final report is due one month after the 72 h notification was sent.
  function a14Deadlines(aware, fix, incident) {
    var H = 3600000;
    if (incident && fix !== null) {
      var sent = new Date(fix), due = new Date(fix);
      due.setDate(1); due.setMonth(due.getMonth() + 1);
      due.setDate(Math.min(sent.getDate(), new Date(due.getFullYear(), due.getMonth() + 1, 0).getDate()));
      return { early: aware + 24 * H, full: aware + 72 * H, final: due.getTime() };
    }
    return { early: aware + 24 * H, full: aware + 72 * H, final: fix === null ? null : fix + 14 * 24 * H };
  }
  // What the ENISA portal asks for at each step: its field name, and whether it is required (glossary v1.8, 21 Dec 2026).
  var PORTAL = {
    title: "Title", summary: "Summary", product: "Product name", version: "Product version", aware: "Became aware of it on",
    states: "Member States where the product is available", component: "Component name", cve: "CVE ID",
    unlawful: "Suspected of being caused by unlawful or malicious acts", unlawfulWhy: "Reason for the suspicion",
    general: "General information", assessment: "Initial assessment", measures: "Measures taken", userMeasures: "Measures users can take",
    severity: "Severity description", impact: "Impact description", fixDate: "Corrective measure available on", fixDetails: "Details of the corrective measure",
    actor: "Malicious actor, if known", mitigation: "Applied and ongoing mitigation", cause: "Type of threat or root cause"
  };
  // Characters the portal accepts in each answer; the glossary gives none for the fields that are not here.
  var PORTAL_MAX = { title: 255, product: 255, version: 255, component: 255, cve: 255, cause: 255, actor: 100, measures: 2000, fixDetails: 2000,
    summary: 4000, general: 4000, assessment: 4000, userMeasures: 4000, severity: 4000, impact: 4000, mitigation: 4000 };
  function portalFields(kind, phase, values) {
    var vuln = kind === "vuln", list;
    if (phase === "early") list = "title summary product version aware states" + (vuln ? " component? cve?" : " unlawful" + (values && values.unlawful === "Yes" ? " unlawfulWhy" : ""));
    else if (phase === "full") list = "general" + (vuln ? "" : " assessment") + " measures? userMeasures?";
    else list = "measures userMeasures severity impact" + (vuln ? " fixDate fixDetails actor?" : " mitigation cause");
    return list.split(" ").map(function (x) { var id = x.replace("?", ""); return { id: id, label: PORTAL[id], need: id === x, max: PORTAL_MAX[id] }; });
  }
  function portalDraft(kind, phase, values) {
    var missing = [], step = { early: "Early warning (24 h)", full: "Notification (72 h)", final: "Final report" }[phase];
    var lines = [step + ", " + (kind === "vuln" ? "actively exploited vulnerability" : "severe incident")];
    portalFields(kind, phase, values).forEach(function (f) {
      var v = String(values[f.id] || "").trim();
      if (!v && f.need) missing.push(f.label);
      if (v || f.need) lines.push(f.label + ": " + (v || "[to complete]"));
    });
    return { text: lines.join("\n"), missing: missing };
  }
  /* Only what the scan knows. Whether it is really being exploited in the product is for the manufacturer to say. */
  function cveOf(f) {
    return [f.cve, f.id].concat(f.aliases || []).filter(function (x) { return /^CVE-/i.test(x || ""); })[0];
  }
  function pickName(f) {
    return f.package + " " + f.version + ", " + (cveOf(f) || f.id) + (f.isKev === true ? " (KEV)" : "");
  }
  function portalFill(f, scan) {
    var part = f.package + " " + f.version, cve = cveOf(f), out = {};
    out.title = "Actively exploited vulnerability in " + part + (cve ? " (" + cve + ")" : "");
    if (scan.productName) out.product = scan.productName;
    if (scan.productVersion) out.version = scan.productVersion;
    out.component = part;
    if (cve) out.cve = cve;
    if (/^v?\d/.test(f.fixed || "")) out.fixDetails = "Update " + f.package + " from " + f.version + " to " + f.fixed + ".";
    Object.keys(out).forEach(function (id) { out[id] = String(out[id]).slice(0, PORTAL_MAX[id]); });
    return out;
  }
  safe(function () {
    var tab = $("#tab-kev"); if (!tab) return;
    var card = h("div", "fx-calc-card");
    var mine = $("#kevMine"); tab.insertBefore(card, mine ? mine.nextSibling : tab.firstChild);
    var curVal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    var fixVal = "", C = window.CRACOMPLY_CHARTS, tick = null, kind = "vuln", phase = "early", open = false, typed = {}, filled = {}, mustOpen = false, mustAnswers = {}, severeAnswers = {};
    setInterval(function () { if (tick && !document.hidden && tab.classList.contains("active")) tick(); }, 30000);
    function current() {
      var fix = Date.parse(fixVal);
      return a14Deadlines(Date.parse(curVal) || Date.now(), isNaN(fix) ? null : fix, kind === "incident");
    }
    function byKind(vuln, incident) { return L(kind === "vuln" ? vuln : incident); }
    function fmt(ms) {
      if (ms === null) return byKind("a14NoFix", "a14NoSent");
      var d = new Date(ms);
      return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
    }
    function drawA14() {
      card.textContent = "";
      var head = h("div", "fx-calc-head");
      var tx = h("div"); tx.appendChild(h("h3", "", L("a14Title"))); tx.appendChild(h("p", "muted small", L("a14Sub")));
      var guide = h("a", "fx-calc-guide", L("a14Guide")); guide.href = "/guides/" + L("a14Slug"); tx.appendChild(guide);
      var copyBtn = h("button", "btn btn-secondary btn-sm", L("a14Copy")); copyBtn.type = "button";
      head.appendChild(tx); head.appendChild(copyBtn);
      card.appendChild(head);

      card.appendChild(choice("a14KindL", [["vuln", "a14KindV"], ["incident", "a14KindI"]], kind, function (v) { kind = v; fixVal = ""; }));
      if (kind === "vuln") drawMust(); else drawSevere();
      var ctrl = h("div", "fx-calc-ctrl");
      function field(text, value) {
        var lab = h("label", "fx-calc-lbl", text);
        var box = h("input", "input fx-calc-in"); box.type = "datetime-local"; box.value = value;
        lab.appendChild(box); ctrl.appendChild(lab);
        return box;
      }
      var inp = field(L("a14Lbl"), curVal);
      var fixInp = field(byKind("a14Fix", "a14Sent"), fixVal);
      card.appendChild(ctrl);

      var grid = h("div", "clk-box");
      card.appendChild(grid);
      card.appendChild(h("p", "muted small fx-calc-note", L("a14Note")));

      function local(ms) {
        if (ms === null) return byKind("a14NoFix", "a14NoSent");
        return new Intl.DateTimeFormat(lang(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(ms));
      }
      function updateTimes() {
        curVal = inp.value || curVal;
        fixVal = fixInp.value;
        var fix = Date.parse(fixVal);
        var r = C.reporting(current(), Date.parse(curVal) || Date.now(), isNaN(fix) ? null : fix, Date.now());
        C.drawReporting(grid, r, { names: { early: L("a14S1"), full: L("a14S2"), final: byKind("a14S3", "a14S3i") }, time: local, incident: kind === "incident" });
        if (portalTimes) portalTimes();
      }
      tick = updateTimes;
      inp.addEventListener("input", updateTimes);
      fixInp.addEventListener("input", updateTimes);
      copyBtn.addEventListener("click", function () {
        var d = current();
        var txt = [L("a14Title") + " (Reg. (EU) 2024/2847)",
          "- " + L("a14Lbl") + ": " + fmt(Date.parse(curVal) || Date.now()),
          "- " + L("a14S1") + ": " + fmt(d.early),
          "- " + L("a14S2") + ": " + fmt(d.full),
          "- " + byKind("a14S3", "a14S3i") + ": " + fmt(d.final)].join("\n");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () { fxToast(L("a14Copied"), false); }).catch(function () {});
        }
      });
      drawPortal();
      drawCsirt();
      updateTimes();
    }
    /* A row of choices; the pressed one keeps the focus after the card is drawn again. */
    function choice(label, options, value, pick) {
      var box = h("div", "seg fx-choice"); box.setAttribute("role", "group"); box.setAttribute("aria-label", L(label));
      options.forEach(function (o) {
        var b = h("button", o[0] === value ? "on" : "", L(o[1])); b.type = "button"; press(b, o[0] === value); b.setAttribute("data-choice", o[0]);
        b.addEventListener("click", function () { pick(o[0]); drawA14(); var again = card.querySelector('[data-choice="' + o[0] + '"]'); if (again) again.focus(); });
        box.appendChild(b);
      });
      return box;
    }
    var portalTimes = null, drawnScan = null, csirtOpen = false, csirtCode = "";
    function drawCsirt() {
      var fold = h("details", "fx-portal fx-csirt"); fold.open = csirtOpen;
      fold.addEventListener("toggle", function () { csirtOpen = fold.open; });
      fold.appendChild(h("summary", "", L("ciTitle")));
      fold.appendChild(h("p", "muted small", L("ciSub")));
      var lab = h("label", "fx-calc-lbl", L("ciPick")), sel = h("select", "input"), out = h("p"), go = h("a", "btn btn-secondary btn-sm");
      var none = h("option", "", L("ciNone")); none.value = ""; sel.appendChild(none);
      csirtCountries(lang()).forEach(function (c) { var o = h("option", "", c[1]); o.value = c[0]; sel.appendChild(o); });
      sel.value = csirtCode;
      go.target = "_blank"; go.rel = "noopener noreferrer"; out.setAttribute("role", "status"); out.appendChild(go);
      function show() {
        csirtCode = sel.value; out.hidden = !csirtCode;
        if (!csirtCode) return;
        go.href = csirtFor(csirtCode, lang()); go.textContent = L("ciOpen", { country: sel.options[sel.selectedIndex].textContent });
      }
      sel.addEventListener("change", show); show();
      lab.appendChild(sel); fold.appendChild(lab); fold.appendChild(out);
      fold.appendChild(h("p", "small", L("ciWhen")));
      var source = h("p", "muted small"), link = h("a", "", L("ciSource")); link.target = "_blank"; link.rel = "noopener noreferrer";
      link.href = "https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/list-of-csirts-designated-as-coordinators"; source.appendChild(link); fold.appendChild(source);
      card.appendChild(fold);
    }
    function lastScan() { return window.CRACOMPLY_LAST_SCAN ? window.CRACOMPLY_LAST_SCAN() : null; }
    // A scan made after this card was drawn has to appear in its list.
    var kevTab = $('.tab-btn[data-tab="tab-kev"]');
    if (kevTab) kevTab.addEventListener("click", function () { if (lastScan() !== drawnScan) drawA14(); });
    /* Works out with the person whether the case has to be reported. Nothing is stored. */
    function drawMust() {
      card.appendChild(askFold({
        name: "must", title: "mrTitle", sub: "mrSub", source: "mrSource", text: "mr_", answers: mustAnswers, decide: mustReport, open: mustOpen,
        toggled: function (v) { mustOpen = v; }, questions: { inside: YES_NO, reach: YES_NO, used: YES_NO },
        state: { report: "affected", investigate: "unsure" }
      }));
    }
    function drawSevere() {
      card.appendChild(askFold({
        name: "severe", title: "miTitle", sub: "miSub", source: "miSource", href: "https://eur-lex.europa.eu/eli/reg/2024/2847/oj", text: "mi_", answers: severeAnswers, decide: severeIncident, open: mustOpen,
        toggled: function (v) { mustOpen = v; }, questions: { protects: YES_NO, code: YES_NO },
        state: { severe: "affected", investigate: "unsure" }
      }));
    }
    function drawPortal() {
      var fold = h("details", "fx-portal"); fold.open = open;
      fold.addEventListener("toggle", function () { open = fold.open; });
      fold.appendChild(h("summary", "", L("poTitle")));
      fold.appendChild(h("p", "muted small", L("poSub")));
      fold.appendChild(choice("poTitle", [["early", "poStep1"], ["full", "poStep2"], ["final", "poStep3"]], phase, function (v) { phase = v; }));
      var scan = drawnScan = lastScan();
      var found = scan && !scan.isDemo && kind === "vuln" ? scan.findings.filter(function (f) { return f.vexStatus !== "not_affected"; }).sort(function (a, b) { return (b.isKev === true) - (a.isKev === true); }).slice(0, 100) : [];
      var inputs = {}, state = h("p", "fx-portal-state"); state.setAttribute("role", "status");
      if (found.length) {
        var lab = h("label", "fx-calc-lbl", L("poPick")), sel = h("select", "input");
        sel.appendChild(h("option", "", L("poPickNone")));
        found.forEach(function (f, i) { var o = h("option", "", pickName(f)); o.value = String(i); sel.appendChild(o); });
        sel.addEventListener("change", function () {
          var next = sel.value === "" || !found[sel.value] ? {} : portalFill(found[sel.value], window.CRACOMPLY_SCAN_API.knownProduct(scan));
          // What the visitor typed stays; only earlier automatic text is replaced.
          Object.keys(PORTAL).forEach(function (id) { if (!typed[id] || typed[id] === filled[id]) typed[id] = next[id] || ""; if (inputs[id] && id !== "aware" && id !== "fixDate") inputs[id].value = typed[id]; });
          filled = next; check();
        });
        lab.appendChild(sel); fold.appendChild(lab);
      }
      var form = h("div", "fx-portal-form"), LONG = /^(summary|unlawfulWhy|general|assessment|measures|userMeasures|severity|impact|fixDetails|mitigation|cause)$/;
      portalFields(kind, phase, typed).forEach(function (f) {
        var l = h("label", "fx-calc-lbl" + (LONG.test(f.id) ? " is-long" : "")), top = h("span", "", L("pf_" + f.id)), box;
        if (!f.need) top.appendChild(h("small", "", " (" + L("poOptional") + ")"));
        if (lang() !== "en") { var official = h("small", "fx-portal-en", f.label); official.lang = "en"; official.setAttribute("translate", "no"); top.appendChild(official); }
        l.appendChild(top);
        if (f.id === "unlawful") {
          box = h("select", "input");
          [["", "poChoose"], ["Yes", "poYes"], ["No", "poNo"], ["Unknown", "poUnknown"]].forEach(function (o) { var x = h("option", "", L(o[1])); x.value = o[0]; box.appendChild(x); });
        } else { box = h(LONG.test(f.id) ? "textarea" : "input", "input"); if (LONG.test(f.id)) box.rows = 3; }
        if (f.max) box.maxLength = f.max;
        if (f.id === "aware" || f.id === "fixDate") box.readOnly = true; else box.value = typed[f.id] || "";
        box.addEventListener(f.id === "unlawful" ? "change" : "input", function () {
          typed[f.id] = box.value;
          if (f.id === "unlawful") { drawA14(); var again = card.querySelector('[data-field="unlawful"]'); if (again) again.focus(); } else check();
        });
        box.setAttribute("data-field", f.id); if (f.need) box.setAttribute("aria-required", "true");
        inputs[f.id] = box; l.appendChild(box); form.appendChild(l);
      });
      fold.appendChild(form);
      function check() {
        var need = portalFields(kind, phase, typed).filter(function (f) { return f.need && !String(typed[f.id] || "").trim(); });
        state.textContent = need.length ? L("poMissing", { list: need.map(function (f) { return L("pf_" + f.id); }).join(", ") }) : L("poReady");
        state.classList.toggle("is-ready", !need.length);
      }
      portalTimes = function () {
        var fix = Date.parse(fixVal);
        typed.aware = fmt(Date.parse(curVal) || Date.now()); typed.fixDate = kind === "vuln" && !isNaN(fix) ? fmt(fix) : "";
        ["aware", "fixDate"].forEach(function (id) { if (inputs[id]) inputs[id].value = typed[id]; });
        check();
      };
      var copy = h("button", "btn btn-white btn-sm", L("poCopy")); copy.type = "button";
      copy.addEventListener("click", function () {
        var text = portalDraft(kind, phase, typed).text;
        navigator.clipboard.writeText(text).then(function () { fxToast(L("poCopied"), false); }, function () { window.prompt(L("poCopy"), text); });
      });
      var foot = h("div", "fx-portal-foot"); foot.appendChild(state); foot.appendChild(copy); fold.appendChild(foot);
      var notes = h("ul", "fx-portal-notes"); ["poNoteLogin", "poNoteClock", "poNoteVol", "poNoteSource"].forEach(function (k) { notes.appendChild(h("li", "", L(k))); }); fold.appendChild(notes);
      var links = h("p", "fx-portal-links");
      [["poPortal", "https://portal.cra-srp.enisa.europa.eu"], ["poGloss", "https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/cra-srp-glossary2"]].forEach(function (x) {
        var a = h("a", "", L(x[0])); a.href = x[1]; a.target = "_blank"; a.rel = "noopener"; links.appendChild(a);
      });
      fold.appendChild(links); card.appendChild(fold);
    }
    rerender.push(drawA14);
    drawA14();
  });

  /* ---------- 18b. The four product classes as steps, over the same select ---------- */
  safe(function () {
    var tab = $("#tab-classifier"), sel = $("#prodType"), sold = $("#soldInEu"), res = $("#classifierResult"); if (!tab || !sel || !res) return;
    var group = sel.closest(".form-group"), set = h("fieldset", "cls-ladder"), legend = h("legend"), routes = h("div", "cls-routes"), body = h("div", "cls-body");
    set.appendChild(legend);
    var tiles = Array.prototype.map.call(sel.options, function (o) {
      var lab = h("label", "cls-step"), radio = h("input"), name = h("strong"), ex = h("span");
      radio.type = "radio"; radio.name = "classStep"; radio.value = o.value;
      radio.addEventListener("change", function () { sel.value = o.value; sel.dispatchEvent(new Event("change", { bubbles: true })); });
      [radio, name, ex].forEach(function (n) { lab.appendChild(n); });
      set.appendChild(lab);
      return { o: o, radio: radio, name: name, ex: ex };
    });
    group.parentNode.insertBefore(set, group); group.hidden = true;
    res.parentNode.insertBefore(routes, res); res.after(body);
    var oss = h("div"), ossAnswers = {}, ossOpen = false;
    tab.insertBefore(oss, tab.firstChild);
    function drawOss() {
      oss.textContent = "";
      oss.appendChild(askFold({
        name: "oss", title: "osTitle", sub: "osSub", source: "osSource", note: "osReuse", text: "os_", answers: ossAnswers, decide: ossRole, open: ossOpen,
        toggled: function (v) { ossOpen = v; }, help: { money: "os_moneyHelp" },
        questions: { control: YES_NO, who: [["person", "osPerson"], ["company", "osCompany"], ["nonprofit", "osNonprofit"]], money: YES_NO, support: YES_NO },
        state: { maker: "affected", steward: "unsure", unsure: "unsure" }
      }));
    }
    rerender.push(drawOss); drawOss();
    function drawLadder() {
      legend.textContent = $("label", group).textContent;
      tiles.forEach(function (t) {
        var m = /^(.*?)\s*\((.*)\)\s*$/.exec(t.o.textContent) || [0, t.o.textContent, ""];
        t.name.textContent = m[1]; t.ex.textContent = m[2].charAt(0).toUpperCase() + m[2].slice(1);
        t.radio.checked = t.o.value === sel.value;
      });
      window.CRACOMPLY_CHARTS.drawRoutes(routes, sel.value);
      routes.hidden = !!sold && !sold.checked;
      window.CRACOMPLY_CHARTS.drawBody(body); body.hidden = routes.hidden || !window.CRACOMPLY_CHARTS.bodyHelp(sel.value);
    }
    sel.addEventListener("change", drawLadder);
    if (sold) sold.addEventListener("change", drawLadder);
    rerender.push(function () { setTimeout(drawLadder, 0); });
    setTimeout(drawLadder, 120);
  });

  /* ---------- 19. Interactive Article 64 CRA Statutory Fine Cap Reference (#tab-classifier) ---------- */
  safe(function () {
    var tab = $("#tab-classifier"); if (!tab) return;
    var card = h("div", "fx-calc-card fx-f64-card");
    tab.appendChild(card);
    var curRev = 10000000;
    function eur(n) {
      try { return new Intl.NumberFormat(lang(), { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n); }
      catch (e) { return "€" + Math.round(n).toLocaleString(); }
    }
    function grouped(n) { return new Intl.NumberFormat(lang()).format(n); }
    function drawF64() {
      card.textContent = "";
      var head = h("div", "fx-calc-head");
      var tx = h("div"); tx.appendChild(h("h3", "", L("f64Title"))); tx.appendChild(h("p", "muted small", L("f64Sub")));
      head.appendChild(tx); card.appendChild(head);

      var ctrl = h("div", "fx-calc-ctrl");
      var lab = h("label", "fx-calc-lbl", L("f64Lbl"));
      var inp = h("input", "input fx-calc-in"); inp.type = "text"; inp.inputMode = "numeric"; inp.autocomplete = "off"; inp.value = grouped(curRev);
      lab.appendChild(inp); ctrl.appendChild(lab); card.appendChild(ctrl);

      var grid = h("div", "fine-box"); card.appendChild(grid);
      card.appendChild(h("p", "muted small fx-calc-note", L("f64Note")));

      function updateCaps() {
        curRev = window.CRACOMPLY_CHARTS.amount(inp.value);
        window.CRACOMPLY_CHARTS.drawFines(grid, curRev, [L("f64T1"), L("f64T2"), L("f64T3")], eur);
      }
      inp.addEventListener("input", updateCaps);
      inp.addEventListener("change", function () { inp.value = grouped(curRev); });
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
      var out = window.CRACOMPLY_SCAN_API.buildExecSummary(scan);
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
    var SEL = ".surface-card,.ov-card,.deadline-card,.fx-deliv-card,.fx-viz-card,.fx-calc-card,.fx-deliverables,.fx-rm-step,.metric-pill,.verdict,.pricing-card,.chk-card,.guide-link,.fx-plan";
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
