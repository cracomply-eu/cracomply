(() => {
  "use strict";

  const PROJECTS_KEY = "cracomply_v5_projects";
  const MODE_KEY = "cracomply_v5_strict_local";
  const THEME_KEY = "cracomply_v5_theme";
  const WIZARD_KEY = "cracomply_v5_wizard";

  let logoReadSeq = 0;
  let preImportSnapshot = null;
  let storageDegraded = false;
  let loadedProjectsRev = 0;
  let lastProjectsConflict = null;
  const memStore = new Map();

  function safeGet(key) {
    try {
      const v = localStorage.getItem(key);
      return v !== null ? v : (memStore.has(key) ? memStore.get(key) : null);
    } catch (_) {
      storageDegraded = true;
      return memStore.has(key) ? memStore.get(key) : null;
    }
  }

  function safeSet(key, value) {
    const str = String(value);
    memStore.set(key, str);
    try {
      localStorage.setItem(key, str);
      return true;
    } catch (_) {
      storageDegraded = true;
      const notice = document.getElementById("privacyModeNotice");
      if (notice) {
        notice.textContent = "Browser storage is full or blocked: changes are kept in memory only. Export a JSON backup now to avoid losing work.";
      }
      return false;
    }
  }

  function safeRemove(key) {
    memStore.delete(key);
    try { localStorage.removeItem(key); } catch (_) { storageDegraded = true; }
  }

  function isSafeLogoDataUrl(dataUrl) {
    const s = String(dataUrl || "").trim();
    if (!s || s.length > 1500000) return false;
    if (!/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/i.test(s)) return false;
    if (/image\/svg\+xml/i.test(s)) {
      try {
        const decoded = atob(s.split(",")[1] || "");
        if (/<script|on\w+\s*=|javascript:/i.test(decoded)) return false;
      } catch (_) { return false; }
    }
    return true;
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function getLang() {
    const sel = document.getElementById("langSelect");
    const l = (sel && sel.value) || document.documentElement.lang || "en";
    return WIZ_I18N[l] ? l : "en";
  }

  const WIZ_I18N = {
    en: {
      outTitle: "Preliminary Orientation: Likely Out of CRA Scope",
      outFoss: "pure non-commercial open-source software (Recital 18 / Art. 2)",
      outNonEu: "not placed on the EU market",
      outBody: "Based on your inputs ({reason}), Regulation (EU) 2024/2847 generally does not apply. Confirm with qualified EU legal counsel if you offer paid support, dual licensing, or commercial monetization.",
      inTitle: "Preliminary Orientation: In Scope of Regulation (EU) 2024/2847",
      lblClass: "Classification",
      lblEntity: "Entity",
      noMicro: "No micro-enterprise exemption applies under the CRA.",
      cats: {
        default: "Default Category (~90% of products) → Module A Internal Self-Assessment (Art. 32(1))",
        class1: "Important Product Class I (Annex III) → Module A if harmonised standards applied in full, else Notified Body (Art. 32(2))",
        class2: "Important Product Class II (Annex III) → Mandatory Third-Party Notified Body Assessment (Art. 32(3))",
        critical: "Critical Product (Annex IV) → European Cybersecurity Certification (EUCC) or Notified Body (Art. 32(4))",
      },
      supWarnTitle: "Article 13(8) Support Period Warning:",
      supWarnBody: "Your declared support period ({yrs} yrs) is shorter than the 5-year minimum baseline (unless expected product lifetime is genuinely shorter). Security updates must also remain accessible for at least 10 years or the support period, whichever is longer.",
      supOk: "Support period ({yrs} yrs) aligns with Article 13(8) baseline — communicate the exact end date clearly at point of sale.",
      planHead: "Prioritized Action Plan",
      t0: ["IMMEDIATE", "Establish a product record in the Evidence Center tab and run a baseline SBOM scan."],
      t1: ["ACTIVE · SEPT 11, 2026", "Art. 14 — Prepare 24h early warning / 72h notification / 14d (vulnerabilities) or 1-month (incidents) final report workflow for the ENISA Single Reporting Platform (applies retroactively to products already on the EU market)."],
      t2: ["BY DEC 11, 2027", "Annex I Part II — Automate machine-readable CycloneDX 1.6 SBOM + OpenVEX triage per release."],
      t3: ["BY DEC 11, 2027", "Art. 13 & Annex VII — Compile Technical Documentation (architecture, Annex I Risk Assessment, SDLC, SBOM, test reports; retain 10 years)."],
      t4: ["BY DEC 11, 2027", "Art. 28 & Annex V — Sign EU Declaration of Conformity and affix CE marking."],
      sources: "Official Sources: EUR-Lex Regulation (EU) 2024/2847 (Art. 2, 13, 14, 28, 32, 71; Annexes I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (non-binding technical guideline).",
      disclaimer: "Preliminary technical orientation only; not formal legal advice.",
      evCov: "Evidence Coverage: {done}/{total} ({pct}%)",
      evPhLink: "Evidence file/link (e.g. sbom-cyclonedx-1.6.json)",
      evPhNote: "Justification / reviewer note",
      stPending: "Pending", stProg: "In Progress", stDone: "Complete", stNa: "N/A",
      repProj: "Active product", repCov: "Documentary coverage", repScan: "Attached scan",
      repNoScan: "No scan attached in this session yet.", repGoScan: "Run a scan first",
      repScanSummary: "{file} · Score {score}/100 · {deps} pkgs · {kev} KEV",
      erasedMsg: "All locally stored projects, scan history, and checklist data have been permanently erased from this browser.",
    },
    es: {
      outTitle: "Orientación preliminar: probablemente fuera del ámbito del CRA",
      outFoss: "software de código abierto puramente no comercial (Considerando 18 / Art. 2)",
      outNonEu: "no comercializado en el mercado de la UE",
      outBody: "Según los datos indicados ({reason}), el Reglamento (UE) 2024/2847 no resulta aplicable en principio. Confírmalo con asesoramiento jurídico cualificado en la UE si ofreces soporte de pago, doble licencia o monetización comercial.",
      inTitle: "Orientación preliminar: sujeto al Reglamento (UE) 2024/2847 (CRA)",
      lblClass: "Clasificación",
      lblEntity: "Entidad",
      noMicro: "El CRA no contempla exención para microempresas.",
      cats: {
        default: "Categoría por defecto (~90 % de los productos) → Autoevaluación interna Módulo A (Art. 32(1))",
        class1: "Producto importante Clase I (Anexo III) → Módulo A si se aplican íntegramente normas armonizadas; en caso contrario, Organismo Notificado (Art. 32(2))",
        class2: "Producto importante Clase II (Anexo III) → Evaluación obligatoria por Organismo Notificado tercero (Art. 32(3))",
        critical: "Producto crítico (Anexo IV) → Certificación europea de ciberseguridad (EUCC) u Organismo Notificado (Art. 32(4))",
      },
      supWarnTitle: "Aviso sobre periodo de soporte (Art. 13(8)):",
      supWarnBody: "El periodo de soporte declarado ({yrs} años) es inferior al mínimo general de 5 años (salvo que la vida útil prevista sea genuinamente inferior). Las actualizaciones de seguridad deben permanecer accesibles al menos 10 años o durante el periodo de soporte, lo que sea mayor.",
      supOk: "El periodo de soporte ({yrs} años) se alinea con la referencia del Art. 13(8); comunica la fecha exacta de finalización en el punto de venta.",
      planHead: "Plan de acción priorizado",
      t0: ["INMEDIATO", "Crea la ficha de producto en el Centro de evidencias y ejecuta un escaneo SBOM inicial."],
      t1: ["ACTIVO · 11 SEPT 2026", "Art. 14 — Prepara el flujo de preaviso en 24 h / notificación en 72 h / informe final en 14 días (vulnerabilidades) o 1 mes (incidentes graves) para la Plataforma Única de ENISA (aplicación retroactiva a productos ya en el mercado de la UE)."],
      t2: ["HASTA 11 DIC 2027", "Anexo I Parte II — Automatiza SBOM CycloneDX 1.6 legible por máquina y triaje OpenVEX en cada versión."],
      t3: ["HASTA 11 DIC 2027", "Art. 13 y Anexo VII — Compila el Expediente Técnico (arquitectura, evaluación de riesgos Anexo I, ciclo de vida seguro, SBOM, informes de pruebas; conservar 10 años)."],
      t4: ["HASTA 11 DIC 2027", "Art. 28 y Anexo V — Firma la Declaración UE de Conformidad y coloca el marcado CE."],
      sources: "Fuentes oficiales: EUR-Lex Reglamento (UE) 2024/2847 (Arts. 2, 13, 14, 28, 32, 71; Anexos I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (guía técnica no vinculante).",
      disclaimer: "Orientación técnica preliminar; no constituye asesoramiento jurídico formal.",
      evCov: "Cobertura documental: {done}/{total} ({pct}%)",
      evPhLink: "Archivo o enlace de evidencia (ej. sbom-cyclonedx-1.6.json)",
      evPhNote: "Justificación / nota de revisión",
      stPending: "Pendiente", stProg: "En curso", stDone: "Completado", stNa: "N/A",
      repProj: "Producto activo", repCov: "Cobertura documental", repScan: "Escaneo adjunto",
      repNoScan: "Aún no hay ningún escaneo adjunto en esta sesión.", repGoScan: "Ejecutar un escaneo",
      repScanSummary: "{file} · Puntuación {score}/100 · {deps} paq. · {kev} KEV",
      erasedMsg: "Todos los proyectos, el historial de escaneos y la lista de control almacenados localmente se han borrado de este navegador.",
    },
    de: {
      outTitle: "Vorläufige Einordnung: voraussichtlich außerhalb des CRA-Anwendungsbereichs",
      outFoss: "rein nichtkommerzielle Open-Source-Software (Erwägungsgrund 18 / Art. 2)",
      outNonEu: "nicht auf dem EU-Markt bereitgestellt",
      outBody: "Auf Basis Ihrer Angaben ({reason}) findet die Verordnung (EU) 2024/2847 grundsätzlich keine Anwendung. Prüfen Sie mit qualifizierter EU-Rechtsberatung, falls kostenpflichtiger Support, Dual-Licensing oder kommerzielle Monetarisierung vorliegen.",
      inTitle: "Vorläufige Einordnung: im Anwendungsbereich der Verordnung (EU) 2024/2847 (CRA)",
      lblClass: "Einstufung",
      lblEntity: "Organisation",
      noMicro: "Unter dem CRA gilt keine Ausnahme für Kleinstunternehmen.",
      cats: {
        default: "Standardkategorie (~90 % der Produkte) → Interne Kontrolle Modul A (Art. 32 Abs. 1)",
        class1: "Wichtiges Produkt Klasse I (Anhang III) → Modul A bei vollständiger Anwendung harmonisierter Normen, sonst Benannte Stelle (Art. 32 Abs. 2)",
        class2: "Wichtiges Produkt Klasse II (Anhang III) → Verpflichtende Prüfung durch Benannte Stelle (Art. 32 Abs. 3)",
        critical: "Kritisches Produkt (Anhang IV) → Europäische Cybersicherheitszertifizierung (EUCC) oder Benannte Stelle (Art. 32 Abs. 4)",
      },
      supWarnTitle: "Hinweis zum Support-Zeitraum (Art. 13 Abs. 8):",
      supWarnBody: "Der angegebene Support-Zeitraum ({yrs} Jahre) liegt unter dem 5-Jahres-Richtwert (sofern die erwartete Nutzungsdauer nicht tatsächlich kürzer ist). Sicherheitsupdates müssen mindestens 10 Jahre oder für die Supportdauer verfügbar bleiben.",
      supOk: "Der Support-Zeitraum ({yrs} Jahre) entspricht dem Richtwert nach Art. 13 Abs. 8 — geben Sie das genaue Enddatum klar beim Verkauf an.",
      planHead: "Priorisierter Aktionsplan",
      t0: ["SOFORT", "Produktdatensatz im Nachweis-Center anlegen und einen Basis-SBOM-Scan durchführen."],
      t1: ["AKTIV · 11. SEPT. 2026", "Art. 14 — Workflow für 24-h-Frühwarnung / 72-h-Meldung / Abschlussbericht in 14 Tagen (Schwachstellen) bzw. 1 Monat (Vorfälle) an die zentrale ENISA-Meldeplattform einrichten (gilt rückwirkend)."],
      t2: ["BIS 11. DEZ. 2027", "Anhang I Teil II — Maschinenlesbare CycloneDX-1.6-SBOM und OpenVEX-Triage je Release automatisieren."],
      t3: ["BIS 11. DEZ. 2027", "Art. 13 & Anhang VII — Technische Dokumentation erstellen (Architektur, Risikobewertung Anhang I, SDLC, SBOM, Prüfberichte; 10 Jahre aufbewahren)."],
      t4: ["BIS 11. DEZ. 2027", "Art. 28 & Anhang V — EU-Konformitätserklärung unterzeichnen und CE-Kennzeichnung anbringen."],
      sources: "Offizielle Quellen: EUR-Lex Verordnung (EU) 2024/2847 (Art. 2, 13, 14, 28, 32, 71; Anhänge I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (unverbindliche technische Richtlinie).",
      disclaimer: "Nur vorläufige technische Orientierung; keine formelle Rechtsberatung.",
      evCov: "Nachweisabdeckung: {done}/{total} ({pct}%)",
      evPhLink: "Nachweisdatei / Link (z. B. sbom-cyclonedx-1.6.json)",
      evPhNote: "Begründung / Prüfnotiz",
      stPending: "Offen", stProg: "In Arbeit", stDone: "Abgeschlossen", stNa: "N/A",
      repProj: "Aktives Produkt", repCov: "Dokumentationsabdeckung", repScan: "Angehängter Scan",
      repNoScan: "In dieser Sitzung wurde noch kein Scan angehängt.", repGoScan: "Zuerst Scan starten",
      repScanSummary: "{file} · Wert {score}/100 · {deps} Pakete · {kev} KEV",
      erasedMsg: "Alle lokal gespeicherten Projekte, Scan-Verläufe und Checklisten wurden aus diesem Browser gelöscht.",
    },
    fr: {
      outTitle: "Orientation préliminaire : probablement hors champ du CRA",
      outFoss: "logiciel open source purement non commercial (Considérant 18 / Art. 2)",
      outNonEu: "non mis sur le marché de l'UE",
      outBody: "Selon vos réponses ({reason}), le règlement (UE) 2024/2847 ne s'applique généralement pas. Vérifiez auprès d'un conseil juridique qualifié dans l'UE si vous proposez un support payant, une double licence ou une monétisation commerciale.",
      inTitle: "Orientation préliminaire : soumis au règlement (UE) 2024/2847 (CRA)",
      lblClass: "Classification",
      lblEntity: "Entité",
      noMicro: "Aucune exemption pour les microentreprises n'existe dans le CRA.",
      cats: {
        default: "Catégorie par défaut (~90 % des produits) → Auto-évaluation interne Module A (Art. 32(1))",
        class1: "Produit important Classe I (Annexe III) → Module A si normes harmonisées appliquées intégralement, sinon Organisme notifié (Art. 32(2))",
        class2: "Produit important Classe II (Annexe III) → Évaluation obligatoire par un Organisme notifié tiers (Art. 32(3))",
        critical: "Produit critique (Annexe IV) → Certification européenne de cybersécurité (EUCC) ou Organisme notifié (Art. 32(4))",
      },
      supWarnTitle: "Avertissement période de support (Art. 13(8)) :",
      supWarnBody: "La période de support déclarée ({yrs} ans) est inférieure au seuil minimal de 5 ans (sauf durée de vie prévue réellement plus courte). Les mises à jour de sécurité doivent rester accessibles au moins 10 ans ou pendant la période de support.",
      supOk: "La période de support ({yrs} ans) correspond à la référence de l'Art. 13(8) — indiquez clairement la date de fin au point de vente.",
      planHead: "Plan d'action priorisé",
      t0: ["IMMÉDIAT", "Créez la fiche produit dans le Centre de preuves et lancez une analyse SBOM initiale."],
      t1: ["ACTIF · 11 SEPT. 2026", "Art. 14 — Préparez le circuit d'alerte précoce 24 h / notification 72 h / rapport final sous 14 jours (vulnérabilités) ou 1 mois (incidents) vers la plateforme unique ENISA (application rétroactive)."],
      t2: ["D'ICI LE 11 DÉC. 2027", "Annexe I Partie II — Automatisez le SBOM CycloneDX 1.6 lisible par machine et le triage OpenVEX à chaque version."],
      t3: ["D'ICI LE 11 DÉC. 2027", "Art. 13 & Annexe VII — Constituez le dossier technique (architecture, analyse de risques Annexe I, SDLC, SBOM, rapports de tests ; conservation 10 ans)."],
      t4: ["D'ICI LE 11 DÉC. 2027", "Art. 28 & Annexe V — Signez la déclaration UE de conformité et apposez le marquage CE."],
      sources: "Sources officielles : EUR-Lex Règlement (UE) 2024/2847 (Art. 2, 13, 14, 28, 32, 71 ; Annexes I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (guide technique non contraignant).",
      disclaimer: "Orientation technique préliminaire uniquement ; ne constitue pas un avis juridique formel.",
      evCov: "Couverture documentaire : {done}/{total} ({pct}%)",
      evPhLink: "Fichier ou lien de preuve (ex. sbom-cyclonedx-1.6.json)",
      evPhNote: "Justification / note de revue",
      stPending: "En attente", stProg: "En cours", stDone: "Terminé", stNa: "N/A",
      repProj: "Produit actif", repCov: "Couverture documentaire", repScan: "Analyse jointe",
      repNoScan: "Aucune analyse jointe dans cette session.", repGoScan: "Lancer une analyse",
      repScanSummary: "{file} · Score {score}/100 · {deps} paq. · {kev} KEV",
      erasedMsg: "Tous les projets, l'historique d'analyses et les listes stockés localement ont été effacés de ce navigateur.",
    },
    it: {
      outTitle: "Orientamento preliminare: probabilmente fuori dall'ambito del CRA",
      outFoss: "software open source puramente non commerciale (Considerando 18 / Art. 2)",
      outNonEu: "non immesso sul mercato UE",
      outBody: "In base ai dati inseriti ({reason}), il Regolamento (UE) 2024/2847 generalmente non si applica. Verifica con un consulente legale UE qualificato in caso di supporto a pagamento, doppia licenza o monetizzazione commerciale.",
      inTitle: "Orientamento preliminare: soggetto al Regolamento (UE) 2024/2847 (CRA)",
      lblClass: "Classificazione",
      lblEntity: "Organizzazione",
      noMicro: "Il CRA non prevede esenzioni per le microimprese.",
      cats: {
        default: "Categoria predefinita (~90% dei prodotti) → Autovalutazione interna Modulo A (Art. 32(1))",
        class1: "Prodotto importante Classe I (Allegato III) → Modulo A se le norme armonizzate sono applicate integralmente, altrimenti Organismo Notificato (Art. 32(2))",
        class2: "Prodotto importante Classe II (Allegato III) → Valutazione obbligatoria da parte di Organismo Notificato terzo (Art. 32(3))",
        critical: "Prodotto critico (Allegato IV) → Certificazione europea di cibersicurezza (EUCC) o Organismo Notificato (Art. 32(4))",
      },
      supWarnTitle: "Avviso periodo di supporto (Art. 13(8)):",
      supWarnBody: "Il periodo di supporto dichiarato ({yrs} anni) è inferiore alla soglia minima di 5 anni (salvo vita utile prevista realmente più breve). Gli aggiornamenti di sicurezza devono restare accessibili almeno 10 anni o per l'intera durata del supporto.",
      supOk: "Il periodo di supporto ({yrs} anni) è allineato al riferimento dell'Art. 13(8) — indica chiaramente la data di fine al punto vendita.",
      planHead: "Piano d'azione prioritario",
      t0: ["IMMEDIATO", "Crea la scheda prodotto nel Centro prove ed esegui una scansione SBOM di base."],
      t1: ["ATTIVO · 11 SETT 2026", "Art. 14 — Prepara il flusso di preallarme 24 h / notifica 72 h / report finale entro 14 giorni (vulnerabilità) o 1 mese (incidenti) sulla piattaforma unica ENISA (applicazione retroattiva)."],
      t2: ["ENTRO 11 DIC 2027", "Allegato I Parte II — Automatizza SBOM CycloneDX 1.6 leggibile da macchina e triage OpenVEX per ogni release."],
      t3: ["ENTRO 11 DIC 2027", "Art. 13 e Allegato VII — Compila il Fascicolo Tecnico (architettura, valutazione dei rischi Allegato I, SDLC, SBOM, report di test; conservazione 10 anni)."],
      t4: ["ENTRO 11 DIC 2027", "Art. 28 e Allegato V — Firma la Dichiarazione UE di conformità e apponi la marcatura CE."],
      sources: "Fonti ufficiali: EUR-Lex Regolamento (UE) 2024/2847 (Artt. 2, 13, 14, 28, 32, 71; Allegati I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (linea guida tecnica non vincolante).",
      disclaimer: "Solo orientamento tecnico preliminare; non costituisce consulenza legale formale.",
      evCov: "Copertura documentale: {done}/{total} ({pct}%)",
      evPhLink: "File o link di evidenza (es. sbom-cyclonedx-1.6.json)",
      evPhNote: "Giustificazione / nota del revisore",
      stPending: "In sospeso", stProg: "In corso", stDone: "Completato", stNa: "N/A",
      repProj: "Prodotto attivo", repCov: "Copertura documentale", repScan: "Scansione allegata",
      repNoScan: "Nessuna scansione allegata in questa sessione.", repGoScan: "Esegui una scansione",
      repScanSummary: "{file} · Punteggio {score}/100 · {deps} pacc. · {kev} KEV",
      erasedMsg: "Tutti i progetti, la cronologia delle scansioni e le checklist salvate localmente sono stati eliminati da questo browser.",
    },
    nl: {
      outTitle: "Voorlopige oriëntatie: waarschijnlijk buiten het toepassingsgebied van de CRA",
      outFoss: "puur niet-commerciële open-sourcesoftware (Overweging 18 / Art. 2)",
      outNonEu: "niet op de EU-markt gebracht",
      outBody: "Op basis van uw invoer ({reason}) is Verordening (EU) 2024/2847 doorgaans niet van toepassing. Controleer dit met gekwalificeerd EU-juridisch advies als u betaalde ondersteuning, dubbele licenties of commerciële exploitatie aanbiedt.",
      inTitle: "Voorlopige oriëntatie: valt onder Verordening (EU) 2024/2847 (CRA)",
      lblClass: "Classificatie",
      lblEntity: "Organisatie",
      noMicro: "De CRA kent geen vrijstelling voor micro-ondernemingen.",
      cats: {
        default: "Standaardcategorie (~90% van producten) → Interne zelfbeoordeling Module A (Art. 32(1))",
        class1: "Belangrijk product Klasse I (Bijlage III) → Module A bij volledige toepassing van geharmoniseerde normen, anders Aangemelde Instantie (Art. 32(2))",
        class2: "Belangrijk product Klasse II (Bijlage III) → Verplichte beoordeling door externe Aangemelde Instantie (Art. 32(3))",
        critical: "Kritiek product (Bijlage IV) → Europese cyberbeveiligingscertificering (EUCC) of Aangemelde Instantie (Art. 32(4))",
      },
      supWarnTitle: "Waarschuwing ondersteuningsperiode (Art. 13(8)):",
      supWarnBody: "Uw opgegeven ondersteuningsperiode ({yrs} jaar) is korter dan het minimum van 5 jaar (tenzij de verwachte levensduur aantoonbaar korter is). Beveiligingsupdates moeten minstens 10 jaar of gedurende de ondersteuningsperiode beschikbaar blijven.",
      supOk: "De ondersteuningsperiode ({yrs} jaar) sluit aan bij Art. 13(8) — vermeld de exacte einddatum duidelijk bij verkoop.",
      planHead: "Geprioriteerd actieplan",
      t0: ["DIRECT", "Maak een productdossier aan in het Bewijscentrum en voer een basis-SBOM-scan uit."],
      t1: ["ACTIEF · 11 SEPT 2026", "Art. 14 — Richt de 24u-vroegtijdige waarschuwing / 72u-melding / eindrapportage binnen 14 dagen (kwetsbaarheden) of 1 maand (incidenten) in voor het ENISA-meldplatform (geldt met terugwerkende kracht)."],
      t2: ["VOOR 11 DEC 2027", "Bijlage I Deel II — Automatiseer machineleesbare CycloneDX 1.6 SBOM en OpenVEX-triage per release."],
      t3: ["VOOR 11 DEC 2027", "Art. 13 & Bijlage VII — Stel het Technisch Dossier samen (architectuur, risicobeoordeling Bijlage I, SDLC, SBOM, testrapporten; 10 jaar bewaren)."],
      t4: ["VOOR 11 DEC 2027", "Art. 28 & Bijlage V — Onderteken de EU-conformiteitsverklaring en breng de CE-markering aan."],
      sources: "Officiële bronnen: EUR-Lex Verordening (EU) 2024/2847 (Art. 2, 13, 14, 28, 32, 71; Bijlagen I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (niet-bindende technische richtlijn).",
      disclaimer: "Alleen voorlopige technische oriëntatie; geen formeel juridisch advies.",
      evCov: "Bewijsdekking: {done}/{total} ({pct}%)",
      evPhLink: "Bewijsbestand / link (bijv. sbom-cyclonedx-1.6.json)",
      evPhNote: "Onderbouwing / beoordelingsnotitie",
      stPending: "Open", stProg: "Bezig", stDone: "Voltooid", stNa: "N/A",
      repProj: "Actief product", repCov: "Documentdekking", repScan: "Bijgevoegde scan",
      repNoScan: "Nog geen scan bijgevoegd in deze sessie.", repGoScan: "Eerst scan uitvoeren",
      repScanSummary: "{file} · Score {score}/100 · {deps} pakketten · {kev} KEV",
      erasedMsg: "Alle lokaal opgeslagen projecten, scangeschiedenis en checklists zijn uit deze browser gewist.",
    },
  };

  function wl() {
    return WIZ_I18N[getLang()] || WIZ_I18N.en;
  }

  // 1. Strictly Local Mode vs Connected Mode
  function isStrictlyLocal() {
    return safeGet(MODE_KEY) === "1";
  }

  function updateModeUi() {
    const strict = isStrictlyLocal();
    const btn = document.getElementById("privacyModeBtn");
    const banner = document.getElementById("privacyModeNotice");
    if (btn) {
      btn.textContent = strict ? "Strictly Local (Offline)" : "Connected (OSV.dev)";
      btn.classList.toggle("mode-strict", strict);
    }
    if (banner) {
      banner.textContent = strict
        ? "Strictly Local Mode ACTIVE: 0 external network requests. SBOM CycloneDX 1.6, BSI TR-03183-2 check, License analysis, Diff, Wizard, Evidence Center & Reports run 100% offline. OSV.dev & GitHub lookups are blocked."
        : "Connected Mode ACTIVE: Lockfiles stay 100% in your browser; only package names, ecosystems & versions are sent to api.osv.dev for CVE lookup (package names may include private/internal scopes). Switch to Strictly Local Mode anytime for zero external requests.";
    }
  }

  // 2. Dark / Light Theme
  function applyTheme(theme) {
    const t = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
    safeSet(THEME_KEY, t);
    const btn = document.getElementById("themeToggleBtn");
    if (btn) btn.textContent = t === "light" ? "Dark" : "Light";
  }

  // 3. Guided CRA Readiness Wizard (Deterministic, Regulation (EU) 2024/2847 — 6 languages)
  function runReadinessWizard(persist = true) {
    const out = document.getElementById("wizardOutput");
    if (!out) return;
    const companyType = document.getElementById("wizCompanyType")?.value || "sme";
    const country = document.getElementById("wizCountry")?.value || "EU";
    const prodType = document.getElementById("wizProdType")?.value || "default";
    const distModel = document.getElementById("wizDistModel")?.value || "commercial";
    const euMarket = document.getElementById("wizEuMarket")?.value || "yes";
    const lifetime = Number(document.getElementById("wizLifetime")?.value || 5);
    const supportYears = Number(document.getElementById("wizSupport")?.value || 5);
    const docStatus = document.getElementById("wizDocStatus")?.value || "none";

    if (persist) {
      const wizPayload = { companyType, country, prodType, distModel, euMarket, lifetime, supportYears, docStatus };
      const store = loadProjects();
      const proj = getActiveProject(store);
      if (proj) {
        proj.wizard = wizPayload;
        saveProjects(store);
      }
    }

    const L = wl();
    const inScope = euMarket === "yes" && distModel !== "foss_noncommercial";
    const lines = [];
    lines.push(`<div class="wiz-summary" data-scope="${inScope ? "in" : "out"}">`);
    if (!inScope) {
      const reason = distModel === "foss_noncommercial" ? L.outFoss : L.outNonEu;
      lines.push(`<div class="wiz-head"><span class="wiz-dot out"></span><strong>${esc(L.outTitle)}</strong></div>`);
      lines.push(`<p class="muted small">${esc(L.outBody.replace("{reason}", reason))}</p>`);
    } else {
      const catLabel = L.cats[prodType] || L.cats.default;
      const supportWarning = supportYears < Math.min(5, lifetime)
        ? `<div class="alert-danger" style="margin:.75rem 0"><strong>${esc(L.supWarnTitle)}</strong> ${esc(L.supWarnBody.replace("{yrs}", String(supportYears)))}</div>`
        : `<p class="wiz-ok small">${esc(L.supOk.replace("{yrs}", String(supportYears)))}</p>`;

      const tasks = [L.t1, L.t2, L.t3, L.t4];
      if (docStatus === "none") tasks.unshift(L.t0);

      const orgMap = {
        en: { micro: "Micro-enterprise", sme: "SME", enterprise: "Large Enterprise", solo: "Indie / Solo Maker" },
        es: { micro: "Microempresa", sme: "PYME", enterprise: "Gran empresa", solo: "Desarrollador independiente" },
        de: { micro: "Kleinstunternehmen", sme: "KMU", enterprise: "Großunternehmen", solo: "Einzelentwickler" },
        fr: { micro: "Microentreprise", sme: "PME", enterprise: "Grande entreprise", solo: "Indépendant" },
        it: { micro: "Microimpresa", sme: "PMI", enterprise: "Grande impresa", solo: "Sviluppatore singolo" },
        nl: { micro: "Micro-onderneming", sme: "MKB", enterprise: "Grote onderneming", solo: "Solo-maker" },
      };
      const orgLabel = (orgMap[getLang()] || orgMap.en)[companyType] || companyType.toUpperCase();
      lines.push(`<div class="wiz-head"><span class="wiz-dot in"></span><strong>${esc(L.inTitle)}</strong></div>`);
      lines.push(`<div class="wiz-meta-grid"><div><span class="muted small">${esc(L.lblClass)}</span><div>${esc(catLabel)}</div></div><div><span class="muted small">${esc(L.lblEntity)}</span><div>${esc(orgLabel)} (${esc(country)}) · <em>${esc(L.noMicro)}</em></div></div></div>`);
      lines.push(supportWarning);
      lines.push(`<div class="wiz-plan-head">${esc(L.planHead)}</div>`);
      lines.push(`<ol class="wiz-plan">${tasks.map(([tag, text]) => `<li><span class="wiz-tag mono">${esc(tag)}</span><span>${esc(text)}</span></li>`).join("")}</ol>`);
      lines.push(`<p class="wiz-foot muted small">${esc(L.sources)} <em>${esc(L.disclaimer)}</em></p>`);
    }
    lines.push(`</div>`);
    out.innerHTML = lines.join("");
  }

  // 4. Multi-Project Evidence Center (localStorage + JSON Export/Import)
  const DEFAULT_REQS = [
    { id: "ART14", title: "Art. 14 — 24h ENISA Reporting Playbook", status: "pending", evidence: "", notes: "" },
    { id: "ANNEX1_SBOM", title: "Annex I.II — Machine-Readable SBOM (CycloneDX 1.6)", status: "pending", evidence: "", notes: "" },
    { id: "ANNEX1_RISK", title: "Annex I.I — Cybersecurity Risk Assessment Matrix", status: "pending", evidence: "", notes: "" },
    { id: "ART13_SUP", title: "Art. 13(8) — Support Period Declaration (>=5 yrs)", status: "pending", evidence: "", notes: "" },
    { id: "ANNEX1_CVD", title: "Annex I.II(5) — Vulnerability Disclosure (SECURITY.md)", status: "pending", evidence: "", notes: "" },
    { id: "ANNEX7_DOC", title: "Annex VII — Technical Documentation File (10-yr retention)", status: "pending", evidence: "", notes: "" },
    { id: "ANNEX5_DOC", title: "Annex V — EU Declaration of Conformity & CE Mark", status: "pending", evidence: "", notes: "" },
  ];

  const VALID_REQ_STATUSES = new Set(["pending", "in_progress", "complete", "na"]);

  function normalizeWebProject(p) {
    const out = { ...p };
    out.version = typeof out.version === "string" ? out.version : "";
    out.manufacturer = typeof out.manufacturer === "string" ? out.manufacturer : "";
    out.owner = typeof out.owner === "string" ? out.owner : "";
    out.reviewDate = typeof out.reviewDate === "string" ? out.reviewDate : "";
    out.history = Array.isArray(out.history) ? out.history : [];
    out.checklist = out.checklist && typeof out.checklist === "object" && !Array.isArray(out.checklist) ? { ...out.checklist } : {};
    out.annexVPreview = out.annexVPreview && typeof out.annexVPreview === "object" && !Array.isArray(out.annexVPreview) ? { ...out.annexVPreview } : { comp: "", prod: "", sup: "" };
    out.versionSnapshots = out.versionSnapshots && typeof out.versionSnapshots === "object" && !Array.isArray(out.versionSnapshots) ? { ...out.versionSnapshots } : {};
    if (out.attachedScan && (out.attachedScan.projectId !== out.id || out.attachedScan.projectVersion !== out.version)) {
      out.attachedScan = null;
    }
    return out;
  }

  function validateProjectRecord(p) {
    if (!p || typeof p !== "object" || Array.isArray(p)) return "Project entry must be an object";
    if (typeof p.id !== "string" || !p.id.trim()) return "Project missing non-empty string id";
    if (typeof p.name !== "string") return `Project ${p.id} missing string name`;
    if (p.version !== undefined && typeof p.version !== "string") return `Project ${p.id} has invalid version`;
    if (p.history !== undefined && !Array.isArray(p.history)) return `Project ${p.id} has non-array history`;
    if (p.checklist !== undefined && (!p.checklist || typeof p.checklist !== "object" || Array.isArray(p.checklist))) return `Project ${p.id} has invalid checklist`;
    if (!Array.isArray(p.requirements) || !p.requirements.length) return `Project ${p.id} missing requirements array`;
    const seenReq = new Set();
    for (const r of p.requirements) {
      if (!r || typeof r !== "object" || typeof r.id !== "string" || !r.id.trim()) return `Project ${p.id} has malformed requirement`;
      if (seenReq.has(r.id)) return `Project ${p.id} has duplicate requirement ${r.id}`;
      seenReq.add(r.id);
      if (!VALID_REQ_STATUSES.has(r.status)) return `Project ${p.id} requirement ${r.id} has invalid status "${r.status}"`;
    }
    if (p.attachedScan !== undefined && p.attachedScan !== null) {
      if (typeof p.attachedScan !== "object" || Array.isArray(p.attachedScan)) {
        return `Project ${p.id} has malformed attachedScan`;
      }
      if (p.attachedScan.projectId !== p.id || p.attachedScan.projectVersion !== (p.version || "")) {
        return `Project ${p.id} contains cross-project or mismatched-version attachedScan (${String(p.attachedScan.projectId || "none")})`;
      }
    }
    if (p.reportLogo && p.reportLogo.dataUrl && !isSafeLogoDataUrl(p.reportLogo.dataUrl)) {
      return `Project ${p.id} has unsafe or oversized logo data URL`;
    }
    return null;
  }

  function validateWebBackupPayload(parsed) {
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "Backup root must be a JSON object." };
    }
    // Single-project v2 backup
    if (parsed.schema === "cracomply-web-project-v2") {
      const err = validateProjectRecord(parsed.project);
      if (err) return { ok: false, error: err };
      return { ok: true, mode: "single", project: parsed.project, summary: `1 project (${parsed.project.name || parsed.project.id})` };
    }
    // Full workspace v2 or legacy global export { projects, history, checklist, wizard }
    const isGlobalV2 = parsed.schema === "cracomply-web-workspace-v2";
    const isLegacyGlobal = !parsed.schema && parsed.projects && typeof parsed.projects === "object" && Array.isArray(parsed.projects.items);
    if (isGlobalV2 || isLegacyGlobal) {
      const projStore = parsed.projects;
      if (!projStore || !Array.isArray(projStore.items) || !projStore.items.length) {
        return { ok: false, error: "Workspace backup contains no valid projects." };
      }
      const seenIds = new Set();
      for (const p of projStore.items) {
        const err = validateProjectRecord(p);
        if (err) return { ok: false, error: err };
        if (seenIds.has(p.id)) return { ok: false, error: `Duplicate project id "${p.id}"` };
        seenIds.add(p.id);
      }
      if (projStore.activeId && !seenIds.has(projStore.activeId)) {
        return { ok: false, error: `activeId "${projStore.activeId}" does not match any project in backup.` };
      }
      return {
        ok: true,
        mode: "workspace",
        projects: projStore,
        history: Array.isArray(parsed.history) ? parsed.history : null,
        summary: `${projStore.items.length} project(s) (full workspace)`,
      };
    }
    // Legacy v1 projects-only store { activeId, items }
    if (!parsed.schema && Array.isArray(parsed.items) && parsed.items.length) {
      const seenIds = new Set();
      for (const p of parsed.items) {
        const err = validateProjectRecord(p);
        if (err) return { ok: false, error: err };
        if (seenIds.has(p.id)) return { ok: false, error: `Duplicate project id "${p.id}"` };
        seenIds.add(p.id);
      }
      if (parsed.activeId && !seenIds.has(parsed.activeId)) {
        return { ok: false, error: `activeId "${parsed.activeId}" does not match any project in backup.` };
      }
      return { ok: true, mode: "workspace", projects: parsed, history: null, summary: `${parsed.items.length} project(s) (legacy v1)` };
    }
    return { ok: false, error: "Unrecognized or invalid backup schema." };
  }

  function loadProjects() {
    try {
      const data = JSON.parse(safeGet(PROJECTS_KEY) || "null");
      if (data && Array.isArray(data.items) && data.items.length) {
        loadedProjectsRev = typeof data._rev === "number" && Number.isFinite(data._rev) ? data._rev : 0;
        return data;
      }
    } catch (_) {}
    loadedProjectsRev = 0;
    return {
      _rev: 0,
      activeId: "proj-default",
      items: [
        {
          id: "proj-default",
          isFictional: true,
          name: "AcmeCloud Desktop Agent [EXAMPLE]",
          version: "2.4.0",
          manufacturer: "Acme Software S.L. (Fictional Example)",
          owner: "Security & Compliance Lead",
          reviewDate: "",
          requirements: DEFAULT_REQS.map((r) => ({ ...r })),
          checklist: {},
          annexVPreview: { comp: "Acme Software S.L. (Fictional Example)", prod: "AcmeCloud Desktop Agent v2.4.0 [EXAMPLE]", sup: "" },
          wizard: null,
          history: [{ ts: new Date().toISOString(), action: "Initialized fictional example CRA project" }],
          attachedScan: null,
          reportLogo: null,
        },
      ],
    };
  }

  function saveProjects(store, opts = {}) {
    let diskRev = 0;
    let hasDisk = false;
    try {
      const raw = localStorage.getItem(PROJECTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && parsed.items.length) {
          hasDisk = true;
          diskRev = typeof parsed._rev === "number" && Number.isFinite(parsed._rev) ? parsed._rev : 0;
        }
      }
    } catch (_) {}
    if (hasDisk && diskRev > loadedProjectsRev && !(opts && opts.forceOverwrite)) {
      lastProjectsConflict = {
        conflict: true,
        code: "ERR_CONCURRENT_TAB_CONFLICT",
        localRev: loadedProjectsRev,
        diskRev,
      };
      const notice = document.getElementById("privacyModeNotice");
      if (notice) {
        notice.textContent = "Another tab saved newer workspace changes. Save paused to prevent overwriting work; reload or export a backup.";
      }
      return false;
    }
    lastProjectsConflict = null;
    const nextRev = Math.max(loadedProjectsRev, diskRev) + 1;
    store._rev = nextRev;
    const ok = safeSet(PROJECTS_KEY, JSON.stringify(store));
    if (ok) loadedProjectsRev = nextRev;
    return ok;
  }

  function setProjectChecklist(stateObj) {
    const store = loadProjects();
    const proj = getActiveProject(store);
    if (!proj) return false;
    proj.checklist = stateObj && typeof stateObj === "object" ? { ...stateObj } : {};
    return saveProjects(store);
  }

  function setProjectAnnexVPreview(pvObj) {
    const store = loadProjects();
    const proj = getActiveProject(store);
    if (!proj) return false;
    proj.annexVPreview = pvObj && typeof pvObj === "object" ? { ...pvObj } : {};
    return saveProjects(store);
  }

  function getActiveProject(store) {
    return store.items.find((p) => p.id === store.activeId) || store.items[0];
  }

  const REPORT_I18N = {
    en: {
      docTitle: "EU CRA Readiness Report",
      eyebrow: "EU Cyber Resilience Act — Regulation (EU) 2024/2847 · Internal Readiness Report",
      manufacturer: "Manufacturer", owner: "Internal Owner", reportDate: "Report Date", docCov: "Documentary Coverage",
      sec1: "1. Executive Summary & Technical Telemetry",
      sec2: "2. Documentary Evidence Coverage (Annexes I, V, VII & Art. 14)",
      sec3: "3. Key Legal Milestones (Regulation (EU) 2024/2847, Article 71)",
      thReq: "Requirement", thStatus: "Status", thEv: "Evidence Reference", thNotes: "Notes / Justification",
      latestScan: "Attached Technical Scan", indicator: "Internal Readiness Indicator", comps: "Components", activeAdv: "Active Advisories", kevMatches: "Art. 14 KEV Matches", bsiRules: "BSI TR-03183-2 Automated Rules", evalStatus: "Evaluation Status",
      noScan: "No dependency manifest scan is attached to this product and version yet. Run a scan in CRAComply while this product is active to include SBOM & OSV/KEV telemetry.",
      notEvalScore: "N/A (Not evaluated)", partialScore: "N/A (Partial coverage)",
      warnOffline: "Vulnerability lookup (OSV.dev & KEV) was omitted in Strictly Local Mode. Component inventory and SBOM are preserved, but 0 findings does NOT mean vulnerability-free.",
      warnFailed: "OSV.dev vulnerability lookup failed. Component inventory and SBOM are preserved, but vulnerabilities were NOT evaluated.",
      warnPartial: "Partial evaluation: some OSV.dev or KEV queries did not complete. Inventory and partial findings are preserved, but coverage is incomplete.",
      stEval: { complete: "Complete", partial: "Partial", failed: "Failed", omitted_offline: "Omitted (Offline)" },
      stReq: { pending: "Pending", in_progress: "In Progress", complete: "Complete", na: "N/A" },
      ms1Date: "11 September 2026 (ACTIVE):",
      ms1Body: "Mandatory 24h early warning / 72h notification / final report (14 days for vulnerabilities, 1 month for severe incidents) to ENISA for actively exploited vulnerabilities & severe incidents (Article 14, applies retroactively).",
      ms2Date: "11 December 2027 (FULL APPLICATION):",
      ms2Body: "Essential cybersecurity requirements (Annex I), Technical Documentation (Annex VII), EU Declaration of Conformity (Annex V), and CE marking.",
      discTitle: "Scope & Limitations:",
      discBody: "This report is an internal technical preparation document generated locally by CRAComply Web UI v6. Internal readiness indicators and BSI TR-03183-2 structural checks do not constitute formal legal certification or presumption of conformity under Regulation (EU) 2024/2847. Consult qualified EU legal/regulatory counsel for formal conformity assessment.",
      ctxLogo: "Company logo", ctxNoLogo: "None attached", ctxRemoveScan: "Remove scan", ctxRemoveLogo: "Remove logo", ctxNoScanProj: "No scan attached to this product/version.",
      reqs: {
        ART14: "Art. 14 — 24h ENISA Reporting Playbook",
        ANNEX1_SBOM: "Annex I.II — Machine-Readable SBOM (CycloneDX 1.6)",
        ANNEX1_RISK: "Annex I.I — Cybersecurity Risk Assessment Matrix",
        ART13_SUP: "Art. 13(8) — Support Period Declaration (>=5 yrs)",
        ANNEX1_CVD: "Annex I.II(5) — Vulnerability Disclosure (SECURITY.md)",
        ANNEX7_DOC: "Annex VII — Technical Documentation File (10-yr retention)",
        ANNEX5_DOC: "Annex V — EU Declaration of Conformity & CE Mark",
      },
    },
    es: {
      docTitle: "Informe de preparación CRA de la UE",
      eyebrow: "Reglamento de Ciberresiliencia de la UE — Reglamento (UE) 2024/2847 · Informe interno de preparación",
      manufacturer: "Fabricante", owner: "Responsable interno", reportDate: "Fecha del informe", docCov: "Cobertura documental",
      sec1: "1. Resumen ejecutivo y telemetría técnica",
      sec2: "2. Cobertura de evidencias documentales (Anexos I, V, VII y Art. 14)",
      sec3: "3. Hitos legales clave (Reglamento (UE) 2024/2847, Artículo 71)",
      thReq: "Requisito", thStatus: "Estado", thEv: "Referencia de evidencia", thNotes: "Notas / Justificación",
      latestScan: "Escaneo técnico adjunto", indicator: "Indicador interno de preparación", comps: "Componentes", activeAdv: "Avisos activos", kevMatches: "Coincidencias KEV Art. 14", bsiRules: "Reglas automáticas BSI TR-03183-2", evalStatus: "Estado de evaluación",
      noScan: "Aún no hay ningún escaneo de dependencias adjunto a este producto y versión. Ejecuta un escaneo en CRAComply con este producto activo para incluir telemetría SBOM y OSV/KEV.",
      notEvalScore: "N/A (No evaluado)", partialScore: "N/A (Cobertura parcial)",
      warnOffline: "La consulta de vulnerabilidades (OSV.dev y KEV) se omitió en Modo solo local. Se conservan el inventario y la SBOM, pero 0 avisos NO significa ausencia de vulnerabilidades.",
      warnFailed: "La consulta a OSV.dev falló. Se conservan el inventario y la SBOM, pero las vulnerabilidades NO fueron evaluadas.",
      warnPartial: "Evaluación parcial: algunas consultas OSV.dev o KEV no se completaron. Se conservan el inventario y los hallazgos parciales, pero la cobertura es incompleta.",
      stEval: { complete: "Completa", partial: "Parcial", failed: "Fallida", omitted_offline: "Omitida (Offline)" },
      stReq: { pending: "Pendiente", in_progress: "En curso", complete: "Completado", na: "N/A" },
      ms1Date: "11 de septiembre de 2026 (ACTIVO):",
      ms1Body: "Preaviso obligatorio en 24 h / notificación en 72 h / informe final (14 días para vulnerabilidades, 1 mes para incidentes graves) ante ENISA para vulnerabilidades explotadas activamente e incidentes graves (Artículo 14, aplicación retroactiva).",
      ms2Date: "11 de diciembre de 2027 (APLICACIÓN PLENA):",
      ms2Body: "Requisitos esenciales de ciberseguridad (Anexo I), Expediente Técnico (Anexo VII), Declaración UE de Conformidad (Anexo V) y marcado CE.",
      discTitle: "Alcance y limitaciones:",
      discBody: "Este informe es un documento interno de preparación técnica generado localmente por CRAComply Web UI v6. Los indicadores internos de preparación y las comprobaciones estructurales BSI TR-03183-2 no constituyen certificación legal formal ni presunción de conformidad conforme al Reglamento (UE) 2024/2847. Consulta asesoramiento jurídico cualificado en la UE para la evaluación formal de conformidad.",
      ctxLogo: "Logotipo de empresa", ctxNoLogo: "Sin logotipo adjunto", ctxRemoveScan: "Quitar escaneo", ctxRemoveLogo: "Quitar logotipo", ctxNoScanProj: "Sin escaneo adjunto para este producto/versión.",
      reqs: {
        ART14: "Art. 14 — Guía de notificación a ENISA en 24 h",
        ANNEX1_SBOM: "Anexo I.II — SBOM legible por máquina (CycloneDX 1.6)",
        ANNEX1_RISK: "Anexo I.I — Matriz de evaluación de riesgos de ciberseguridad",
        ART13_SUP: "Art. 13(8) — Declaración del periodo de soporte (≥5 años)",
        ANNEX1_CVD: "Anexo I.II(5) — Divulgación de vulnerabilidades (SECURITY.md)",
        ANNEX7_DOC: "Anexo VII — Expediente de documentación técnica (conservación 10 años)",
        ANNEX5_DOC: "Anexo V — Declaración UE de conformidad y marcado CE",
      },
    },
    de: {
      docTitle: "EU-CRA-Bereitschaftsbericht",
      eyebrow: "EU Cyber Resilience Act — Verordnung (EU) 2024/2847 · Interner Bereitschaftsbericht",
      manufacturer: "Hersteller", owner: "Interner Verantwortlicher", reportDate: "Berichtsdatum", docCov: "Dokumentationsabdeckung",
      sec1: "1. Zusammenfassung & Technische Telemetrie",
      sec2: "2. Abdeckung der Nachweisdokumentation (Anhänge I, V, VII & Art. 14)",
      sec3: "3. Zentrale gesetzliche Fristen (Verordnung (EU) 2024/2847, Artikel 71)",
      thReq: "Anforderung", thStatus: "Status", thEv: "Nachweisreferenz", thNotes: "Notizen / Begründung",
      latestScan: "Angehängter technischer Scan", indicator: "Interner Bereitschaftsindikator", comps: "Komponenten", activeAdv: "Aktive Meldungen", kevMatches: "Art.-14-KEV-Treffer", bsiRules: "Automatisierte BSI-TR-03183-2-Regeln", evalStatus: "Prüfstatus",
      noScan: "Diesem Produkt und dieser Version ist noch kein Abhängigkeits-Scan angehängt. Führen Sie einen Scan aus, während dieses Produkt aktiv ist, um SBOM- & OSV/KEV-Daten aufzunehmen.",
      notEvalScore: "N/A (Nicht geprüft)", partialScore: "N/A (Teilweise Abdeckung)",
      warnOffline: "Die Schwachstellenabfrage (OSV.dev & KEV) wurde im Nur-Lokal-Modus ausgelassen. Inventar und SBOM wurden erhalten; 0 Treffer bedeuten NICHT schwachstellenfrei.",
      warnFailed: "Die OSV.dev-Abfrage ist fehlgeschlagen. Inventar und SBOM wurden erhalten, aber Schwachstellen wurden NICHT geprüft.",
      warnPartial: "Teilweise Prüfung: Einige OSV.dev- oder KEV-Abfragen wurden nicht abgeschlossen. Inventar und Teilergebnisse wurden erhalten, die Abdeckung ist unvollständig.",
      stEval: { complete: "Vollständig", partial: "Teilweise", failed: "Fehlgeschlagen", omitted_offline: "Ausgelassen (Offline)" },
      stReq: { pending: "Offen", in_progress: "In Arbeit", complete: "Abgeschlossen", na: "N/A" },
      ms1Date: "11. September 2026 (AKTIV):",
      ms1Body: "Verpflichtende 24-h-Frühwarnung / 72-h-Meldung / Abschlussbericht (14 Tage bei Schwachstellen, 1 Monat bei schwerwiegenden Vorfällen) an ENISA (Artikel 14, rückwirkend anwendbar).",
      ms2Date: "11. Dezember 2027 (VOLLANWENDUNG):",
      ms2Body: "Grundlegende Cybersicherheitsanforderungen (Anhang I), Technische Dokumentation (Anhang VII), EU-Konformitätserklärung (Anhang V) und CE-Kennzeichnung.",
      discTitle: "Umfang & Einschränkungen:",
      discBody: "Dieser Bericht ist ein internes technisches Vorbereitungsdokument, lokal erstellt mit CRAComply Web UI v6. Interne Bereitschaftsindikatoren und strukturelle BSI-TR-03183-2-Prüfungen stellen keine formelle rechtliche Zertifizierung oder Konformitätsvermutung nach Verordnung (EU) 2024/2847 dar.",
      ctxLogo: "Firmenlogo", ctxNoLogo: "Kein Logo angehängt", ctxRemoveScan: "Scan entfernen", ctxRemoveLogo: "Logo entfernen", ctxNoScanProj: "Kein Scan für dieses Produkt/diese Version angehängt.",
      reqs: {
        ART14: "Art. 14 — ENISA-24-h-Meldeleitfaden",
        ANNEX1_SBOM: "Anhang I.II — Maschinenlesbare SBOM (CycloneDX 1.6)",
        ANNEX1_RISK: "Anhang I.I — Cybersicherheits-Risikobewertungsmatrix",
        ART13_SUP: "Art. 13(8) — Erklärung zum Support-Zeitraum (≥5 Jahre)",
        ANNEX1_CVD: "Anhang I.II(5) — Offenlegung von Schwachstellen (SECURITY.md)",
        ANNEX7_DOC: "Anhang VII — Technische Dokumentation (10 Jahre Aufbewahrung)",
        ANNEX5_DOC: "Anhang V — EU-Konformitätserklärung & CE-Kennzeichnung",
      },
    },
    fr: {
      docTitle: "Rapport de préparation CRA de l'UE",
      eyebrow: "Cyber Resilience Act de l'UE — Règlement (UE) 2024/2847 · Rapport interne de préparation",
      manufacturer: "Fabricant", owner: "Responsable interne", reportDate: "Date du rapport", docCov: "Couverture documentaire",
      sec1: "1. Synthèse exécutive et télémétrie technique",
      sec2: "2. Couverture des preuves documentaires (Annexes I, V, VII et Art. 14)",
      sec3: "3. Échéances juridiques clés (Règlement (UE) 2024/2847, Article 71)",
      thReq: "Exigence", thStatus: "Statut", thEv: "Référence de preuve", thNotes: "Notes / Justification",
      latestScan: "Analyse technique jointe", indicator: "Indicateur interne de préparation", comps: "Composants", activeAdv: "Avis actifs", kevMatches: "Correspondances KEV Art. 14", bsiRules: "Règles automatiques BSI TR-03183-2", evalStatus: "État d'évaluation",
      noScan: "Aucune analyse de dépendances n'est jointe à ce produit et cette version. Lancez une analyse dans CRAComply lorsque ce produit est actif pour inclure la télémétrie SBOM et OSV/KEV.",
      notEvalScore: "N/A (Non évalué)", partialScore: "N/A (Couverture partielle)",
      warnOffline: "La recherche de vulnérabilités (OSV.dev et KEV) a été omise en Mode strictement local. L'inventaire et le SBOM sont conservés, mais 0 résultat ne signifie PAS absence de vulnérabilités.",
      warnFailed: "La requête OSV.dev a échoué. L'inventaire et le SBOM sont conservés, mais les vulnérabilités n'ont PAS été évaluées.",
      warnPartial: "Évaluation partielle : certaines requêtes OSV.dev ou KEV n'ont pas abouti. L'inventaire et les résultats partiels sont conservés, mais la couverture est incomplète.",
      stEval: { complete: "Complète", partial: "Partielle", failed: "Échouée", omitted_offline: "Omise (Hors ligne)" },
      stReq: { pending: "En attente", in_progress: "En cours", complete: "Terminé", na: "N/A" },
      ms1Date: "11 septembre 2026 (ACTIF) :",
      ms1Body: "Alerte précoce 24 h / notification 72 h / rapport final (14 jours pour vulnérabilités, 1 mois pour incidents graves) à l'ENISA (Article 14, application rétroactive).",
      ms2Date: "11 décembre 2027 (APPLICATION COMPLÈTE) :",
      ms2Body: "Exigences essentielles de cybersécurité (Annexe I), Dossier Technique (Annexe VII), Déclaration UE de Conformité (Annexe V) et marquage CE.",
      discTitle: "Portée et limites :",
      discBody: "Ce rapport est un document interne de préparation technique généré localement par CRAComply Web UI v6. Les indicateurs internes et les contrôles structurels BSI TR-03183-2 ne constituent pas une certification juridique formelle ni une présomption de conformité au Règlement (UE) 2024/2847.",
      ctxLogo: "Logo d'entreprise", ctxNoLogo: "Aucun logo joint", ctxRemoveScan: "Retirer l'analyse", ctxRemoveLogo: "Retirer le logo", ctxNoScanProj: "Aucune analyse jointe à ce produit/version.",
      reqs: {
        ART14: "Art. 14 — Guide de notification ENISA sous 24 h",
        ANNEX1_SBOM: "Annexe I.II — SBOM lisible par machine (CycloneDX 1.6)",
        ANNEX1_RISK: "Annexe I.I — Matrice d'évaluation des risques de cybersécurité",
        ART13_SUP: "Art. 13(8) — Déclaration de la période de support (≥5 ans)",
        ANNEX1_CVD: "Annexe I.II(5) — Divulgation des vulnérabilités (SECURITY.md)",
        ANNEX7_DOC: "Annexe VII — Dossier de documentation technique (conservation 10 ans)",
        ANNEX5_DOC: "Annexe V — Déclaration UE de conformité et marquage CE",
      },
    },
    it: {
      docTitle: "Report di preparazione CRA UE",
      eyebrow: "Cyber Resilience Act UE — Regolamento (UE) 2024/2847 · Report interno di preparazione",
      manufacturer: "Produttore", owner: "Responsabile interno", reportDate: "Data del report", docCov: "Copertura documentale",
      sec1: "1. Sintesi esecutiva e telemetria tecnica",
      sec2: "2. Copertura delle evidenze documentali (Allegati I, V, VII e Art. 14)",
      sec3: "3. Scadenze legali chiave (Regolamento (UE) 2024/2847, Articolo 71)",
      thReq: "Requisito", thStatus: "Stato", thEv: "Riferimento evidenza", thNotes: "Note / Giustificazione",
      latestScan: "Scansione tecnica allegata", indicator: "Indicatore interno di preparazione", comps: "Componenti", activeAdv: "Avvisi attivi", kevMatches: "Corrispondenze KEV Art. 14", bsiRules: "Regole automatiche BSI TR-03183-2", evalStatus: "Stato valutazione",
      noScan: "Nessuna scansione delle dipendenze è allegata a questo prodotto e versione. Esegui una scansione in CRAComply con questo prodotto attivo per includere la telemetria SBOM e OSV/KEV.",
      notEvalScore: "N/A (Non valutato)", partialScore: "N/A (Copertura parziale)",
      warnOffline: "La ricerca di vulnerabilità (OSV.dev e KEV) è stata omessa in Modalità solo locale. Inventario e SBOM sono conservati, ma 0 risultati NON significa assenza di vulnerabilità.",
      warnFailed: "La ricerca su OSV.dev è fallita. Inventario e SBOM sono conservati, ma le vulnerabilità NON sono state valutate.",
      warnPartial: "Valutazione parziale: alcune query OSV.dev o KEV non sono state completate. Inventario e risultati parziali sono conservati, ma la copertura è incompleta.",
      stEval: { complete: "Completa", partial: "Parziale", failed: "Fallita", omitted_offline: "Omessa (Offline)" },
      stReq: { pending: "In sospeso", in_progress: "In corso", complete: "Completato", na: "N/A" },
      ms1Date: "11 settembre 2026 (ATTIVO):",
      ms1Body: "Preallarme obbligatorio 24 h / notifica 72 h / report finale (14 giorni per vulnerabilità, 1 mese per incidenti gravi) a ENISA (Articolo 14, applicazione retroattiva).",
      ms2Date: "11 dicembre 2027 (APPLICAZIONE PIENA):",
      ms2Body: "Requisiti essenziali di cibersicurezza (Allegato I), Fascicolo Tecnico (Allegato VII), Dichiarazione UE di conformità (Allegato V) e marcatura CE.",
      discTitle: "Ambito e limiti:",
      discBody: "Questo report è un documento interno di preparazione tecnica generato localmente da CRAComply Web UI v6. Gli indicatori interni e i controlli strutturali BSI TR-03183-2 non costituiscono certificazione legale formale né presunzione di conformità ai sensi del Regolamento (UE) 2024/2847.",
      ctxLogo: "Logo aziendale", ctxNoLogo: "Nessun logo allegato", ctxRemoveScan: "Rimuovi scansione", ctxRemoveLogo: "Rimuovi logo", ctxNoScanProj: "Nessuna scansione allegata a questo prodotto/versione.",
      reqs: {
        ART14: "Art. 14 — Procedura di notifica ENISA entro 24 h",
        ANNEX1_SBOM: "Allegato I.II — SBOM leggibile da macchina (CycloneDX 1.6)",
        ANNEX1_RISK: "Allegato I.I — Matrice di valutazione del rischio di cibersicurezza",
        ART13_SUP: "Art. 13(8) — Dichiarazione del periodo di supporto (≥5 anni)",
        ANNEX1_CVD: "Allegato I.II(5) — Divulgazione delle vulnerabilità (SECURITY.md)",
        ANNEX7_DOC: "Allegato VII — Fascicolo di documentazione tecnica (conservazione 10 anni)",
        ANNEX5_DOC: "Allegato V — Dichiarazione UE di conformità e marcatura CE",
      },
    },
    nl: {
      docTitle: "EU CRA-gereedheidsrapport",
      eyebrow: "EU Cyber Resilience Act — Verordening (EU) 2024/2847 · Intern gereedheidsrapport",
      manufacturer: "Fabrikant", owner: "Interne eigenaar", reportDate: "Rapportdatum", docCov: "Documentdekking",
      sec1: "1. Samenvatting & Technische Telemetrie",
      sec2: "2. Dekking van bewijsdocumentatie (Bijlagen I, V, VII & Art. 14)",
      sec3: "3. Belangrijkste wettelijke mijlpalen (Verordening (EU) 2024/2847, Artikel 71)",
      thReq: "Vereiste", thStatus: "Status", thEv: "Bewijsreferentie", thNotes: "Notities / Onderbouwing",
      latestScan: "Bijgevoegde technische scan", indicator: "Interne gereedheidsindicator", comps: "Componenten", activeAdv: "Actieve meldingen", kevMatches: "Art. 14 KEV-treffers", bsiRules: "Geautomatiseerde BSI TR-03183-2-regels", evalStatus: "Evaluatiestatus",
      noScan: "Er is nog geen afhankelijkheidsscan bij dit product en deze versie gevoegd. Voer een scan uit terwijl dit product actief is om SBOM- & OSV/KEV-telemetrie op te nemen.",
      notEvalScore: "N/A (Niet geëvalueerd)", partialScore: "N/A (Gedeeltelijke dekking)",
      warnOffline: "Kwetsbaarheidscontrole (OSV.dev & KEV) is overgeslagen in de Alleen-lokaalmodus. Inventaris en SBOM zijn behouden; 0 meldingen betekent NIET kwetsbaarheidsvrij.",
      warnFailed: "OSV.dev-opzoeking is mislukt. Inventaris en SBOM zijn behouden, maar kwetsbaarheden zijn NIET geëvalueerd.",
      warnPartial: "Gedeeltelijke evaluatie: enkele OSV.dev- of KEV-aanvragen zijn niet voltooid. Inventaris en deelresultaten zijn behouden, maar de dekking is onvolledig.",
      stEval: { complete: "Volledig", partial: "Gedeeltelijk", failed: "Mislukt", omitted_offline: "Overgeslagen (Offline)" },
      stReq: { pending: "Open", in_progress: "Bezig", complete: "Voltooid", na: "N/A" },
      ms1Date: "11 september 2026 (ACTIEF):",
      ms1Body: "Verplichte 24u-vroegtijdige waarschuwing / 72u-melding / eindrapportage (14 dagen bij kwetsbaarheden, 1 maand bij ernstige incidenten) aan ENISA (Artikel 14, met terugwerkende kracht).",
      ms2Date: "11 december 2027 (VOLLEDIGE TOEPASSING):",
      ms2Body: "Essentiële cyberbeveiligingseisen (Bijlage I), Technisch Dossier (Bijlage VII), EU-conformiteitsverklaring (Bijlage V) en CE-markering.",
      discTitle: "Reikwijdte & beperkingen:",
      discBody: "Dit rapport is een intern technisch voorbereidingsdocument dat lokaal is gegenereerd door CRAComply Web UI v6. Interne indicatoren en structurele BSI TR-03183-2-controles vormen geen formele wettelijke certificering of vermoeden van conformiteit onder Verordening (EU) 2024/2847.",
      ctxLogo: "Bedrijfslogo", ctxNoLogo: "Geen logo bijgevoegd", ctxRemoveScan: "Scan verwijderen", ctxRemoveLogo: "Logo verwijderen", ctxNoScanProj: "Geen scan bijgevoegd voor dit product/deze versie.",
      reqs: {
        ART14: "Art. 14 — ENISA 24-uursmeldingsdraaiboek",
        ANNEX1_SBOM: "Bijlage I.II — Machineleesbare SBOM (CycloneDX 1.6)",
        ANNEX1_RISK: "Bijlage I.I — Cyberbeveiligingsrisicomatrix",
        ART13_SUP: "Art. 13(8) — Verklaring ondersteuningsperiode (≥5 jaar)",
        ANNEX1_CVD: "Bijlage I.II(5) — Openbaarmaking van kwetsbaarheden (SECURITY.md)",
        ANNEX7_DOC: "Bijlage VII — Technisch dossier (10 jaar bewaring)",
        ANNEX5_DOC: "Bijlage V — EU-conformiteitsverklaring & CE-markering",
      },
    },
  };

  function rl(langCode) {
    const lc = langCode || getLang();
    return REPORT_I18N[lc] || REPORT_I18N.en;
  }

  function compactScanSnapshot(scan, proj) {
    if (!scan || !proj) return null;
    const ev = scan.evaluation || { overallStatus: "complete", scoreAvailable: typeof scan.score === "number", sources: { osv: { status: "complete" }, kev: { status: "complete" } } };
    const findings = Array.isArray(scan.findings) ? scan.findings : [];
    const activeCount = findings.filter((f) => f.vexStatus !== "not_affected" && f.vexStatus !== "fixed").length;
    const kevCount = Array.isArray(scan.kevHits) ? scan.kevHits.length : findings.filter((f) => f.isKev && f.vexStatus !== "not_affected" && f.vexStatus !== "fixed").length;
    return {
      projectId: proj.id,
      projectVersion: proj.version,
      filename: scan.filename,
      productName: scan.productName || scan.filename,
      digest: scan.digest,
      depsCount: Array.isArray(scan.deps) ? scan.deps.length : Number(scan.depsCount || 0),
      activeCount,
      kevCount,
      score: ev.overallStatus === "complete" && typeof scan.score === "number" ? scan.score : null,
      scoreAvailable: ev.overallStatus === "complete" && typeof scan.score === "number",
      evaluation: ev,
      bsi: scan.bsi || { passed: 0, total: 0 },
      scannedAt: scan.scannedAt || new Date().toISOString(),
    };
  }

  function getProjectAttachedScan(proj) {
    if (!proj || !proj.attachedScan) return null;
    if (proj.attachedScan.projectId !== proj.id || proj.attachedScan.projectVersion !== proj.version) return null;
    return proj.attachedScan;
  }

  function getProjectLogo(proj) {
    if (!proj || !proj.reportLogo || !proj.reportLogo.dataUrl) return null;
    return proj.reportLogo;
  }

  function attachScanToProject(projId, scan) {
    const store = loadProjects();
    const proj = store.items.find((p) => p.id === projId);
    if (!proj) return false;
    proj.attachedScan = compactScanSnapshot(scan, proj);
    saveProjects(store);
    renderReportContext();
    return true;
  }

  function removeScanFromProject(projId) {
    const store = loadProjects();
    const proj = store.items.find((p) => p.id === projId);
    if (!proj) return false;
    proj.attachedScan = null;
    saveProjects(store);
    renderReportContext();
    return true;
  }

  function attachLogoToProject(projId, dataUrl, filename) {
    if (!isSafeLogoDataUrl(dataUrl)) return false;
    const store = loadProjects();
    const proj = store.items.find((p) => p.id === projId);
    if (!proj) return false;
    proj.reportLogo = { dataUrl: String(dataUrl || ""), filename: String(filename || "logo"), attachedForVersion: proj.version };
    saveProjects(store);
    renderReportContext();
    return true;
  }

  function removeLogoFromProject(projId) {
    const store = loadProjects();
    const proj = store.items.find((p) => p.id === projId);
    if (!proj) return false;
    proj.reportLogo = null;
    saveProjects(store);
    const input = document.getElementById("repLogoInput");
    if (input) input.value = "";
    renderReportContext();
    return true;
  }

  function renderReportContext() {
    const host = document.getElementById("repContextPreview");
    if (!host) return;
    const L = wl();
    const R = rl();
    const store = loadProjects();
    const proj = getActiveProject(store);
    const done = proj.requirements.filter((r) => r.status === "complete").length;
    const pct = Math.round((done / proj.requirements.length) * 100);
    const scan = getProjectAttachedScan(proj);
    const logo = getProjectLogo(proj);
    let scanTxt;
    if (scan) {
      const evSt = scan.evaluation ? scan.evaluation.overallStatus : "complete";
      const scoreLabel = evSt === "complete" && typeof scan.score === "number" ? `${scan.score}/100` : (evSt === "partial" ? R.partialScore : R.notEvalScore);
      const osvSt = scan.evaluation && scan.evaluation.sources && scan.evaluation.sources.osv ? scan.evaluation.sources.osv.status : evSt;
      const kevSt = scan.evaluation && scan.evaluation.sources && scan.evaluation.sources.kev ? scan.evaluation.sources.kev.status : evSt;
      const osvSrc = scan.evaluation && scan.evaluation.sources ? scan.evaluation.sources.osv : null;
      const covSuffix = osvSrc && typeof osvSrc.evaluatedDeps === "number" && typeof osvSrc.totalDeps === "number" && osvSrc.totalDeps > 0 && osvSt === "partial"
        ? ` (${osvSrc.evaluatedDeps}/${osvSrc.totalDeps})`
        : "";
      const kevTxt = kevSt === "complete" && (osvSt === "complete" || osvSt === "partial") ? String(scan.kevCount) : "—";
      scanTxt = `<strong>${esc(scan.filename)}</strong> · ${esc(scoreLabel)}${esc(covSuffix)} · ${scan.depsCount} · KEV: ${esc(kevTxt)} · <code>${esc(String(scan.digest || "").slice(0, 12))}</code> <button type="button" class="btn btn-ghost btn-sm" id="repRemoveScanBtn">${esc(R.ctxRemoveScan)}</button>`;
    } else {
      scanTxt = `${esc(R.ctxNoScanProj)} <button type="button" class="btn btn-ghost btn-sm" id="repGotoScanBtn">${esc(L.repGoScan)}</button>`;
    }
    const logoTxt = logo
      ? `<strong>${esc(logo.filename)}</strong> <button type="button" class="btn btn-ghost btn-sm" id="repRemoveLogoBtn">${esc(R.ctxRemoveLogo)}</button>`
      : `<span class="muted">${esc(R.ctxNoLogo)}</span>`;
    host.innerHTML = `
      <div class="rep-ctx-grid">
        <div class="rep-ctx-item"><span class="rep-ctx-lbl">${esc(L.repProj)}</span> <strong>${esc(proj.name)} v${esc(proj.version)}</strong></div>
        <div class="rep-ctx-item"><span class="rep-ctx-lbl">${esc(L.repCov)}</span> <strong>${done}/${proj.requirements.length} (${pct}%)</strong></div>
        <div class="rep-ctx-item"><span class="rep-ctx-lbl">${esc(L.repScan)}</span> <div class="small">${scanTxt}</div></div>
        <div class="rep-ctx-item"><span class="rep-ctx-lbl">${esc(R.ctxLogo)}</span> <div class="small">${logoTxt}</div></div>
      </div>`;
    document.getElementById("repGotoScanBtn")?.addEventListener("click", () => {
      document.querySelector('.sb-item[data-view="view-scanner"]')?.click();
    });
    document.getElementById("repRemoveScanBtn")?.addEventListener("click", () => removeScanFromProject(proj.id));
    document.getElementById("repRemoveLogoBtn")?.addEventListener("click", () => removeLogoFromProject(proj.id));
  }

  function renderEvidenceCenter() {
    const store = loadProjects();
    const proj = getActiveProject(store);
    const sel = document.getElementById("evProjectSelect");
    const list = document.getElementById("evReqList");
    const covEl = document.getElementById("evCoverageBadge");
    if (!sel || !list) return;

    const L = wl();
    sel.innerHTML = store.items.map((p) => `<option value="${esc(p.id)}" ${p.id === proj.id ? "selected" : ""}>${esc(p.name)} v${esc(p.version)}</option>`).join("");
    document.getElementById("evName").value = proj.name;
    document.getElementById("evVersion").value = proj.version;
    document.getElementById("evManufacturer").value = proj.manufacturer;
    document.getElementById("evOwner").value = proj.owner;
    document.getElementById("evReviewDate").value = proj.reviewDate || "";

    const doneCount = proj.requirements.filter((r) => r.status === "complete").length;
    const pct = Math.round((doneCount / proj.requirements.length) * 100);
    if (covEl) covEl.textContent = L.evCov.replace("{done}", String(doneCount)).replace("{total}", String(proj.requirements.length)).replace("{pct}", String(pct));
    const progFill = document.getElementById("evProgFill");
    if (progFill) progFill.style.width = `${pct}%`;

    list.innerHTML = proj.requirements.map((r, i) => `
      <div class="ev-row" data-status="${esc(r.status)}">
        <div class="ev-row-top">
          <strong>${esc(r.title)}</strong>
          <select class="vex-select" data-ev-status="${i}">
            <option value="pending" ${r.status === "pending" ? "selected" : ""}>${esc(L.stPending)}</option>
            <option value="in_progress" ${r.status === "in_progress" ? "selected" : ""}>${esc(L.stProg)}</option>
            <option value="complete" ${r.status === "complete" ? "selected" : ""}>${esc(L.stDone)}</option>
            <option value="na" ${r.status === "na" ? "selected" : ""}>${esc(L.stNa)}</option>
          </select>
        </div>
        <div class="ev-inputs">
          <input class="input" data-ev-link="${i}" value="${esc(r.evidence)}" placeholder="${esc(L.evPhLink)}">
          <input class="input" data-ev-note="${i}" value="${esc(r.notes)}" placeholder="${esc(L.evPhNote)}">
        </div>
      </div>
    `).join("");

    list.querySelectorAll("[data-ev-status]").forEach((el) => {
      el.addEventListener("change", (e) => {
        const idx = Number(e.target.getAttribute("data-ev-status"));
        proj.requirements[idx].status = e.target.value;
        proj.history.unshift({ ts: new Date().toISOString(), action: `${proj.requirements[idx].id} -> ${e.target.value}` });
        proj.history = proj.history.slice(0, 25);
        saveProjects(store);
        renderEvidenceCenter();
      });
    });
    list.querySelectorAll("[data-ev-link]").forEach((el) => {
      el.addEventListener("change", (e) => {
        proj.requirements[Number(e.target.getAttribute("data-ev-link"))].evidence = e.target.value;
        saveProjects(store);
      });
    });
    list.querySelectorAll("[data-ev-note]").forEach((el) => {
      el.addEventListener("change", (e) => {
        proj.requirements[Number(e.target.getAttribute("data-ev-note"))].notes = e.target.value;
        saveProjects(store);
      });
    });
    renderReportContext();
  }

  // 5. Boardroom Executive Report Generator (Strictly Project-Isolated & 6-Language)
  function buildBoardroomReportHtml(proj, langCode) {
    const lc = REPORT_I18N[langCode] ? langCode : getLang();
    const R = rl(lc);
    const scan = getProjectAttachedScan(proj);
    const logo = getProjectLogo(proj);
    const done = proj.requirements.filter((r) => r.status === "complete").length;
    const pct = Math.round((done / proj.requirements.length) * 100);
    const logoHtml = logo ? `<img src="${esc(logo.dataUrl)}" alt="${esc(R.ctxLogo)}" style="max-height:48px;margin-bottom:1rem">` : "";

    const reqRows = proj.requirements.map((r) => {
      const title = (R.reqs && R.reqs[r.id]) || r.title;
      const stLabel = (R.stReq && R.stReq[r.status]) || r.status;
      return `
      <tr>
        <td><strong>${esc(title)}</strong></td>
        <td>${esc(stLabel)}</td>
        <td>${esc(r.evidence || "—")}</td>
        <td>${esc(r.notes || "—")}</td>
      </tr>`;
    }).join("");

    let scanBlock;
    if (scan) {
      const ev = scan.evaluation || { overallStatus: "complete", sources: { osv: { status: "complete" }, kev: { status: "complete" } } };
      const osvSt = ev.sources && ev.sources.osv ? ev.sources.osv.status : ev.overallStatus;
      const kevSt = ev.sources && ev.sources.kev ? ev.sources.kev.status : ev.overallStatus;
      const osvSrc = ev.sources ? ev.sources.osv : null;
      const osvCov = osvSrc && typeof osvSrc.evaluatedDeps === "number" && typeof osvSrc.totalDeps === "number" && osvSrc.totalDeps > 0 && osvSt === "partial"
        ? ` (${osvSrc.evaluatedDeps}/${osvSrc.totalDeps})`
        : "";
      const scoreTxt = ev.overallStatus === "complete" && typeof scan.score === "number"
        ? `${scan.score}/100`
        : (ev.overallStatus === "partial" ? `${R.partialScore}${osvCov}` : R.notEvalScore);
      const activeTxt = osvSt === "complete" || osvSt === "partial" ? String(scan.activeCount) : "—";
      const kevTxt = kevSt === "complete" && (osvSt === "complete" || osvSt === "partial") ? String(scan.kevCount) : "—";
      const warnNote = ev.overallStatus === "omitted_offline"
        ? `<div class="warn-box">${esc(R.warnOffline)}</div>`
        : (ev.overallStatus === "failed"
            ? `<div class="warn-box">${esc(R.warnFailed)}</div>`
            : (ev.overallStatus === "partial" ? `<div class="warn-box">${esc(R.warnPartial)}</div>` : ""));
      scanBlock = `${warnNote}<p><strong>${esc(R.latestScan)} (${esc(scan.filename)}):</strong> ${esc(R.evalStatus)}: OSV=${esc(R.stEval[osvSt] || osvSt)}${esc(osvCov)}, KEV=${esc(R.stEval[kevSt] || kevSt)} · ${esc(R.indicator)}: ${esc(scoreTxt)} · ${esc(R.comps)}: ${scan.depsCount} · ${esc(R.activeAdv)}: ${esc(activeTxt)} · ${esc(R.kevMatches)}: ${esc(kevTxt)} · ${esc(R.bsiRules)}: ${scan.bsi ? scan.bsi.passed : 0}/${scan.bsi ? scan.bsi.total : 0} · SHA-256: <code>${esc(scan.digest)}</code></p>`;
    } else {
      scanBlock = `<p><em>${esc(R.noScan)}</em></p>`;
    }

    return `<!DOCTYPE html><html lang="${esc(lc)}"><head><meta charset="utf-8"><title>${esc(R.docTitle)} — ${esc(proj.name)} v${esc(proj.version)}</title>
      <style>
        @page { margin: 18mm; }
        body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #111827; max-width: 880px; margin: 0 auto; padding: 1.5rem; line-height: 1.55; }
        .cover { border-bottom: 2px solid #111827; padding-bottom: 1.5rem; margin-bottom: 1.8rem; }
        .eyebrow { font-size: 0.78rem; letter-spacing: 0.08em; text-transform: uppercase; color: #4b5563; }
        h1 { margin: 0.25rem 0 0.5rem; font-size: 1.85rem; }
        h2 { margin-top: 1.8rem; font-size: 1.15rem; border-bottom: 1px solid #e5e7eb; padding-bottom: 0.3rem; page-break-after: avoid; }
        .meta-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.5rem 1.5rem; background: #f9fafb; border: 1px solid #e5e7eb; padding: 1rem; border-radius: 8px; font-size: 0.88rem; }
        .warn-box { margin: 0.8rem 0; padding: 0.75rem 0.95rem; background: #fffbeb; border: 1px solid #f59e0b; border-radius: 6px; font-size: 0.85rem; color: #78350f; }
        table { width: 100%; border-collapse: collapse; margin-top: 0.8rem; font-size: 0.84rem; page-break-inside: auto; }
        tr { page-break-inside: avoid; }
        th, td { border: 1px solid #d1d5db; padding: 0.5rem 0.65rem; text-align: left; }
        th { background: #f3f4f6; }
        .disclaimer { margin-top: 2rem; padding: 0.9rem; background: #fefce8; border: 1px solid #fde047; border-radius: 8px; font-size: 0.82rem; color: #713f12; }
        code { background: #f3f4f6; padding: 0.1rem 0.3rem; border-radius: 4px; font-size: 0.82em; word-break: break-all; }
      </style></head><body>
      <div class="cover">
        ${logoHtml}
        <div class="eyebrow">${esc(R.eyebrow)}</div>
        <h1>${esc(proj.name)} (v${esc(proj.version)})</h1>
        <div class="meta-grid">
          <div><strong>${esc(R.manufacturer)}:</strong> ${esc(proj.manufacturer)}</div>
          <div><strong>${esc(R.owner)}:</strong> ${esc(proj.owner)}</div>
          <div><strong>${esc(R.reportDate)}:</strong> ${new Date().toISOString().slice(0, 10)}</div>
          <div><strong>${esc(R.docCov)}:</strong> ${done}/${proj.requirements.length} (${pct}%)</div>
        </div>
      </div>
      <h2>${esc(R.sec1)}</h2>
      ${scanBlock}
      <h2>${esc(R.sec2)}</h2>
      <table><thead><tr><th>${esc(R.thReq)}</th><th>${esc(R.thStatus)}</th><th>${esc(R.thEv)}</th><th>${esc(R.thNotes)}</th></tr></thead><tbody>${reqRows}</tbody></table>
      <h2>${esc(R.sec3)}</h2>
      <ul>
        <li><strong>${esc(R.ms1Date)}</strong> ${esc(R.ms1Body)}</li>
        <li><strong>${esc(R.ms2Date)}</strong> ${esc(R.ms2Body)}</li>
      </ul>
      <div class="disclaimer">
        <strong>${esc(R.discTitle)}</strong> ${esc(R.discBody)}
      </div>
      <script>window.onload=()=>window.print();<\/script>
      </body></html>`;
  }

  function generateBoardroomReport() {
    const store = loadProjects();
    const proj = getActiveProject(store);
    const html = buildBoardroomReportHtml(proj, getLang());
    const win = window.open("", "_blank");
    if (!win) return html;
    win.document.write(html);
    win.document.close();
    return html;
  }

  function notifyProjectChanged(proj) {
    logoReadSeq++;
    const logoInput = document.getElementById("repLogoInput");
    if (logoInput) logoInput.value = "";
    window.dispatchEvent(new CustomEvent("cracomply:project-changed", { detail: proj }));
  }

  function downloadSampleAnnexVII() {
    const sample = `# FREE SAMPLE EXCERPT — EU CRA Technical Documentation (Annex VII)\n\nThis is a 1-page preview from CRAComply Pro Compliance Kit (€39 one-time).\n\n- [MANDATORY] Manufacturer Legal Name: NordicTelemetry AB (Fictional Example)\n- [MANDATORY] Product & Version: NordicEdge Collector v2.1.0\n- [MANDATORY] CRA Category: Default Category — Module A Internal Control (Art. 32(1))\n- [MANDATORY] Support Period End Date (Art. 13(8)): 2032-01-15 (5+ years)\n- [OPTIONAL] Reference Technical Guideline: BSI TR-03183-2 v2.1.0 (CycloneDX 1.6)\n\nFull 6-language templates (EN/ES/DE/FR/IT/NL), complete worked fictional example, Offline HTML Generator, Supplier Questionnaire, Risk Matrix CSV, ENISA Art. 14 JSON & CI/CD Pipeline available at:\nhttps://buy.polar.sh/polar_cl_HVaVOdWroJ53R4YvIbep2XioAocwDIyXGFNAI49lPSZ\n`;
    const b = new Blob([sample], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = "CRAComply-Free-Sample-Annex-VII.md";
    a.click();
  }

  function applyWizardInputsFromProject(proj) {
    const w = (proj && proj.wizard && typeof proj.wizard === "object") ? proj.wizard : {
      companyType: "sme", country: "EU", prodType: "default", distModel: "commercial", euMarket: "yes", lifetime: 5, supportYears: 5, docStatus: "none",
    };
    [["wizCompanyType", w.companyType], ["wizCountry", w.country], ["wizProdType", w.prodType], ["wizDistModel", w.distModel], ["wizEuMarket", w.euMarket], ["wizLifetime", w.lifetime], ["wizSupport", w.supportYears], ["wizDocStatus", w.docStatus]].forEach(([id, val]) => {
      if (val !== undefined && document.getElementById(id)) document.getElementById(id).value = val;
    });
    runReadinessWizard(false);
  }

  function applyValidatedBackup(check) {
    if (!check || !check.ok) return { ok: false, error: (check && check.error) || "Invalid backup" };
    preImportSnapshot = {
      projects: loadProjects(),
      history: safeGet("cracomply_scan_history_v1"),
    };
    if (check.mode === "single") {
      const store = loadProjects();
      const incoming = normalizeWebProject(JSON.parse(JSON.stringify(check.project)));
      const idx = store.items.findIndex((p) => p.id === incoming.id);
      if (idx >= 0) store.items[idx] = incoming;
      else store.items.push(incoming);
      store.activeId = incoming.id;
      saveProjects(store);
      const proj = getActiveProject(store);
      notifyProjectChanged(proj);
      applyWizardInputsFromProject(proj);
      renderEvidenceCenter();
      return { ok: true, summary: check.summary };
    }
    const nextStore = {
      activeId: check.projects.activeId,
      items: check.projects.items.map((p) => normalizeWebProject(JSON.parse(JSON.stringify(p)))),
    };
    if (!nextStore.activeId || !nextStore.items.some((p) => p.id === nextStore.activeId)) {
      nextStore.activeId = nextStore.items[0].id;
    }
    saveProjects(nextStore);
    if (Array.isArray(check.history)) {
      safeSet("cracomply_scan_history_v1", JSON.stringify(check.history));
    } else {
      // Replacing a full workspace without history must NOT inherit old workspace history
      safeRemove("cracomply_scan_history_v1");
    }
    const proj = getActiveProject(nextStore);
    notifyProjectChanged(proj);
    applyWizardInputsFromProject(proj);
    renderEvidenceCenter();
    return { ok: true, summary: check.summary };
  }

  function undoLastImport() {
    if (!preImportSnapshot) return false;
    saveProjects(preImportSnapshot.projects);
    if (preImportSnapshot.history !== null && preImportSnapshot.history !== undefined) {
      safeSet("cracomply_scan_history_v1", preImportSnapshot.history);
    } else {
      // Restore absence of history key if it did not exist prior to import
      safeRemove("cracomply_scan_history_v1");
    }
    preImportSnapshot = null;
    const proj = getActiveProject(loadProjects());
    notifyProjectChanged(proj);
    applyWizardInputsFromProject(proj);
    renderEvidenceCenter();
    return true;
  }

  function initV5() {
    window.CRACOMPLY_IS_STRICT_LOCAL = isStrictlyLocal;
    window.CRACOMPLY_GET_ACTIVE_PROJECT_META = () => {
      const p = getActiveProject(loadProjects());
      return p ? { id: p.id, name: p.name, version: p.version } : null;
    };
    window.CRACOMPLY_WORKSPACE_API = {
      loadProjects,
      saveProjects,
      getLastProjectsConflict: () => lastProjectsConflict,
      getStorageDegraded: () => storageDegraded,
      getActiveProject,
      getProjectAttachedScan,
      getProjectLogo,
      attachScanToProject,
      removeScanFromProject,
      attachLogoToProject,
      removeLogoFromProject,
      setProjectChecklist,
      setProjectAnnexVPreview,
      validateWebBackupPayload,
      applyValidatedBackup,
      undoLastImport,
      isSafeLogoDataUrl,
      buildBoardroomReportHtml,
      generateBoardroomReport,
      renderReportContext,
      renderEvidenceCenter,
    };

    window.addEventListener("cracomply:scan-updated", (e) => {
      const scan = e && e.detail;
      if (!scan || !scan.projectId || scan.isDemo) return;
      const store = loadProjects();
      const proj = store.items.find((p) => p.id === scan.projectId && p.version === scan.projectVersion);
      if (!proj) return;
      proj.attachedScan = compactScanSnapshot(scan, proj);
      saveProjects(store);
      renderReportContext();
    });

    window.addEventListener("cracomply:scan-triage-updated", (e) => {
      const scan = e && e.detail;
      if (!scan || !scan.projectId || scan.isDemo) return;
      const store = loadProjects();
      const proj = store.items.find((p) => p.id === scan.projectId && p.version === scan.projectVersion);
      // Only update an ALREADY attached matching scan — never re-attach a scan the user removed
      if (!proj || !proj.attachedScan || proj.attachedScan.digest !== scan.digest || proj.attachedScan.filename !== scan.filename) return;
      proj.attachedScan = compactScanSnapshot(scan, proj);
      proj.attachedScan.triageUpdated = true;
      saveProjects(store);
      renderReportContext();
    });

    const sbItems = document.querySelectorAll(".sb-item[data-view]");
    const views = document.querySelectorAll(".app-view");
    const HASH_TO_VIEW = {
      "#overview": "view-overview", "#view-overview": "view-overview", "#top": "view-overview",
      "#scanner": "view-scanner", "#view-scanner": "view-scanner",
      "#workspace": "view-workspace", "#view-workspace": "view-workspace", "#tools": "view-workspace",
      "#pro-kit": "view-pricing", "#pricing": "view-pricing", "#view-pricing": "view-pricing",
    };
    const VIEW_TO_HASH = {
      "view-overview": "#overview",
      "view-scanner": "#scanner",
      "view-workspace": "#workspace",
      "view-pricing": "#pro-kit",
    };
    const activateView = (viewId, updateHash = true) => {
      if (!viewId || !document.getElementById(viewId)) return;
      sbItems.forEach((b) => b.classList.toggle("active", b.getAttribute("data-view") === viewId));
      views.forEach((v) => v.classList.toggle("active", v.id === viewId));
      if (viewId === "view-workspace") renderReportContext();
      if (updateHash && VIEW_TO_HASH[viewId] && window.location && window.location.hash !== VIEW_TO_HASH[viewId]) {
        try { history.pushState(null, "", VIEW_TO_HASH[viewId]); } catch (_) {}
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const HASH_TO_WORKSPACE_TAB = {
      "#classifier": "tab-classifier",
      "#kev-tracker": "tab-kev",
    };
    const activateWorkspaceTab = (tabId) => {
      if (!tabId) return;
      const btn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
      const panel = document.getElementById(tabId);
      if (btn) {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
        if (panel) {
          document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p === panel));
        }
        btn.click();
      }
    };
    const routeFromHash = () => {
      const h = (window.location && window.location.hash) || "";
      if (!h) return;
      if (HASH_TO_VIEW[h]) {
        activateView(HASH_TO_VIEW[h], false);
      } else if (HASH_TO_WORKSPACE_TAB[h]) {
        activateView("view-workspace", false);
        activateWorkspaceTab(HASH_TO_WORKSPACE_TAB[h]);
      } else if (h.startsWith("#tab-")) {
        activateView("view-workspace", false);
        activateWorkspaceTab(h.slice(1));
      }
    };
    window.addEventListener("hashchange", routeFromHash);
    window.addEventListener("popstate", routeFromHash);
    window.addEventListener("load", routeFromHash);
    sbItems.forEach((b) => b.addEventListener("click", () => activateView(b.getAttribute("data-view"))));
    document.querySelectorAll("[data-goto-view]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        activateView(el.getAttribute("data-goto-view"));
      });
    });
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      const href = a.getAttribute("href");
      if (href && HASH_TO_VIEW[href] && !a.hasAttribute("data-goto-view")) {
        a.addEventListener("click", (e) => {
          e.preventDefault();
          activateView(HASH_TO_VIEW[href]);
        });
      }
    });
    routeFromHash();

    applyTheme(safeGet(THEME_KEY) || "dark");
    document.getElementById("themeToggleBtn")?.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "dark";
      applyTheme(cur === "dark" ? "light" : "dark");
    });

    updateModeUi();
    document.getElementById("privacyModeBtn")?.addEventListener("click", () => {
      const nextStrict = !isStrictlyLocal();
      safeSet(MODE_KEY, nextStrict ? "1" : "0");
      updateModeUi();
      window.dispatchEvent(new CustomEvent("cracomply:privacy-mode-changed", { detail: { strictLocal: nextStrict } }));
    });

    document.getElementById("exportAllLocalBtn")?.addEventListener("click", () => {
      const dump = {
        schema: "cracomply-web-workspace-v2",
        exportedAt: new Date().toISOString(),
        projects: loadProjects(),
        history: JSON.parse(safeGet("cracomply_scan_history_v1") || "[]"),
      };
      const b = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = "cracomply-workspace-backup-v2.json";
      a.click();
    });
    document.getElementById("eraseAllLocalBtn")?.addEventListener("click", () => {
      if (typeof window.confirm === "function") {
        const eraseMsg = {
          en: "Erase all locally stored projects, scan history, checklists, and wizard answers from this browser? This cannot be undone unless you exported a JSON backup.",
          es: "¿Borrar todos los proyectos locales, historial de escaneos, listas de verificación y respuestas del asistente de este navegador? No se puede deshacer salvo que hayas exportado una copia JSON.",
          de: "Alle lokal gespeicherten Projekte, Scan-Verläufe, Checklisten und Assistenten-Antworten aus diesem Browser löschen? Dies kann ohne JSON-Backup nicht rückgängig gemacht werden.",
          fr: "Effacer tous les projets locaux, l'historique des analyses, les listes de contrôle et les réponses de l'assistant ? Action irréversible sans sauvegarde JSON.",
          it: "Cancellare tutti i progetti locali, la cronologia scansioni, le checklist e le risposte della procedura guidata? Azione irreversibile senza backup JSON.",
          nl: "Alle lokaal opgeslagen projecten, scangeschiedenis, checklists en wizard-antwoorden uit deze browser wissen? Dit kan zonder JSON-back-up niet ongedaan worden gemaakt.",
        };
        const ok = window.confirm(eraseMsg[getLang()] || eraseMsg.en);
        if (!ok) return;
      }
      ["cracomply_scan_history_v1", "cracomply_annexv_preview_v1", "cracomply_annex1_checklist_v1", "cracomply_legacy_unassigned_v1", PROJECTS_KEY, WIZARD_KEY].forEach((k) => safeRemove(k));
      notifyProjectChanged(null);
      renderEvidenceCenter();
      // Do NOT re-persist wizard state after erasing!
      runReadinessWizard(false);
      const notice = document.getElementById("privacyModeNotice");
      if (notice) notice.textContent = wl().erasedMsg;
    });

    // Migrate legacy global wizard into legacy unassigned bag without auto-assigning
    try {
      const legWiz = safeGet(WIZARD_KEY);
      if (legWiz && legWiz !== "{}") {
        const bag = JSON.parse(safeGet("cracomply_legacy_unassigned_v1") || "{}");
        if (!bag.wizard) {
          bag.wizard = JSON.parse(legWiz);
          safeSet("cracomply_legacy_unassigned_v1", JSON.stringify(bag));
        }
        safeRemove(WIZARD_KEY);
      }
    } catch (_) {}

    document.getElementById("runWizardBtn")?.addEventListener("click", () => runReadinessWizard(true));
    applyWizardInputsFromProject(getActiveProject(loadProjects()));

    renderEvidenceCenter();
    document.getElementById("evProjectSelect")?.addEventListener("change", (e) => {
      const store = loadProjects();
      store.activeId = e.target.value;
      saveProjects(store);
      const proj = getActiveProject(store);
      notifyProjectChanged(proj);
      applyWizardInputsFromProject(proj);
      renderEvidenceCenter();
    });
    document.getElementById("evNewProjectBtn")?.addEventListener("click", () => {
      const store = loadProjects();
      const id = "proj-" + Date.now();
      const untitledMap = {
        en: "Untitled Product", es: "Producto sin título", de: "Unbenanntes Produkt",
        fr: "Produit sans titre", it: "Prodotto senza titolo", nl: "Naamloos product",
      };
      const newProj = {
        id,
        isFictional: false,
        name: untitledMap[getLang()] || "Untitled Product",
        version: "0.1.0",
        manufacturer: "",
        owner: "",
        reviewDate: "",
        requirements: DEFAULT_REQS.map((r) => ({ ...r })),
        checklist: {},
        annexVPreview: { comp: "", prod: "", sup: "" },
        versionSnapshots: {},
        wizard: null,
        history: [{ ts: new Date().toISOString(), action: "Created blank project" }],
        attachedScan: null,
        reportLogo: null,
      };
      store.items.push(newProj);
      store.activeId = id;
      saveProjects(store);
      notifyProjectChanged(newProj);
      applyWizardInputsFromProject(newProj);
      renderEvidenceCenter();
    });
    document.getElementById("evSaveMetaBtn")?.addEventListener("click", () => {
      const store = loadProjects();
      const proj = normalizeWebProject(getActiveProject(store));
      const idx = store.items.findIndex((p) => p.id === proj.id);
      if (idx >= 0) store.items[idx] = proj;
      const prevVersion = proj.version;
      proj.name = document.getElementById("evName").value.trim() || proj.name;
      proj.version = document.getElementById("evVersion").value.trim() || proj.version;
      proj.manufacturer = document.getElementById("evManufacturer").value.trim();
      proj.owner = document.getElementById("evOwner").value.trim();
      proj.reviewDate = document.getElementById("evReviewDate").value;
      if (proj.version !== prevVersion) {
        // Archive previous version's version-specific state so original version is recoverable
        proj.versionSnapshots[prevVersion] = {
          checklist: { ...(proj.checklist || {}) },
          annexVPreview: { ...(proj.annexVPreview || {}) },
          attachedScan: proj.attachedScan ? { ...proj.attachedScan } : null,
          savedAt: new Date().toISOString(),
        };
        const restored = proj.versionSnapshots[proj.version];
        if (restored) {
          proj.checklist = { ...(restored.checklist || {}) };
          proj.annexVPreview = { ...(restored.annexVPreview || {}) };
          proj.attachedScan = restored.attachedScan ? { ...restored.attachedScan } : null;
        } else {
          // New version starts clean for version-specific checks & Annex V draft
          proj.checklist = {};
          proj.attachedScan = null;
          proj.annexVPreview = { comp: proj.manufacturer || "", prod: `${proj.name} v${proj.version}`, sup: "" };
        }
        proj.history.unshift({ ts: new Date().toISOString(), action: `Version changed ${prevVersion} -> ${proj.version} (previous version state archived)` });
        saveProjects(store);
        notifyProjectChanged(proj);
        renderEvidenceCenter();
        return;
      }
      proj.history.unshift({ ts: new Date().toISOString(), action: `Updated metadata (${proj.name} v${proj.version})` });
      saveProjects(store);
      renderEvidenceCenter();
    });
    document.getElementById("evExportBtn")?.addEventListener("click", () => {
      const store = loadProjects();
      const proj = getActiveProject(store);
      const payload = {
        schema: "cracomply-web-project-v2",
        exportedAt: new Date().toISOString(),
        project: proj,
      };
      const b = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `cracomply-project-${String(proj.id || "export").replace(/[^a-z0-9_-]/gi, "_")}.json`;
      a.click();
    });
    document.getElementById("evImportFile")?.addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const notice = document.getElementById("privacyModeNotice");
      try {
        if (f.size > 5 * 1024 * 1024) throw new Error("Backup file exceeds 5 MB limit.");
        const parsed = JSON.parse(await f.text());
        const check = validateWebBackupPayload(parsed);
        if (!check.ok) {
          if (notice) notice.textContent = `Import rejected: ${check.error}`;
          return;
        }
        if (typeof window.confirm === "function") {
          const impConfirm = {
            en: `Import ${check.summary}? Existing data can be restored via Undo if needed.`,
            es: `¿Importar ${check.summary}? Los datos anteriores pueden restaurarse mediante Deshacer si lo necesitas.`,
            de: `${check.summary} importieren? Bestehende Daten können bei Bedarf über Rückgängig wiederhergestellt werden.`,
            fr: `Importer ${check.summary} ? Les données existantes peuvent être restaurées via Annuler si nécessaire.`,
            it: `Importare ${check.summary}? I dati esistenti possono essere ripristinati tramite Annulla se necessario.`,
            nl: `${check.summary} importeren? Bestaande gegevens kunnen indien nodig via Ongedaan maken worden hersteld.`,
          };
          const ok = window.confirm(impConfirm[getLang()] || impConfirm.en);
          if (!ok) return;
        }
        const applied = applyValidatedBackup(check);
        if (notice) notice.textContent = applied.ok ? `Imported ${applied.summary}.` : `Import failed: ${applied.error}`;
      } catch (err) {
        if (notice) notice.textContent = `Import rejected: ${err.message}`;
      } finally {
        e.target.value = "";
      }
    });

    document.getElementById("repLogoInput")?.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const startStore = loadProjects();
      const startProj = getActiveProject(startStore);
      if (!startProj) return;
      const seq = ++logoReadSeq;
      const targetId = startProj.id;
      const targetName = f.name;
      const reader = new FileReader();
      reader.onload = () => {
        if (seq !== logoReadSeq) return;
        const curStore = loadProjects();
        if (curStore.activeId !== targetId) return;
        const ok = attachLogoToProject(targetId, String(reader.result || ""), targetName);
        if (!ok) {
          const notice = document.getElementById("privacyModeNotice");
          if (notice) notice.textContent = "Logo rejected: use a safe PNG, JPEG, WebP, or script-free SVG under 1.5 MB.";
        }
      };
      reader.readAsDataURL(f);
    });
    document.getElementById("generateBoardReportBtn")?.addEventListener("click", generateBoardroomReport);
    document.getElementById("freeSampleBtn")?.addEventListener("click", downloadSampleAnnexVII);

    // Re-render dynamic workspace panels cleanly when user changes language
    document.getElementById("langSelect")?.addEventListener("change", () => {
      runReadinessWizard(false);
      renderEvidenceCenter();
      renderReportContext();
    });
    document.querySelector('.tab-btn[data-tab="tab-report"]')?.addEventListener("click", renderReportContext);
  }

  document.addEventListener("DOMContentLoaded", initV5);
})();
