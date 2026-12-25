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
      showNotice("full");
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

  // A plan step reads as one thing to do; whatever explains it goes underneath, quieter.
  function planStep(text) {
    const [, first, rest] = text.match(/^(.+?\.)\s(?=\p{Lu})(.+)$/su) || [null, text, ""];
    return `<span><span class="wiz-lead">${esc(first)}</span>${rest ? ` <span class="wiz-more">${esc(rest)}</span>` : ""}</span>`;
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // The marker stays in English in storage (it flags the sample product); on screen it follows the language.
  const EXAMPLE_MARK = { en: "[EXAMPLE]", es: "[EJEMPLO]", de: "[BEISPIEL]", fr: "[EXEMPLE]", it: "[ESEMPIO]", nl: "[VOORBEELD]" };
  const UNTITLED = {
    en: "Untitled Product", es: "Producto sin título", de: "Unbenanntes Produkt",
    fr: "Produit sans titre", it: "Prodotto senza titolo", nl: "Naamloos product",
  };
  const isUntitled = (name) => Object.values(UNTITLED).includes(name);
  function displayName(proj, langCode) {
    const lc = langCode || getLang();
    const name = String((proj && proj.name) || "");
    if (Object.values(UNTITLED).includes(name)) return UNTITLED[lc] || UNTITLED.en;
    return name.replace(/\[EXAMPLE\]|\(Fictional Example\)/, EXAMPLE_MARK[lc] || EXAMPLE_MARK.en);
  }
  function storedName(shown) {
    return Object.values(EXAMPLE_MARK).reduce((name, mark) => name.replace(mark, "[EXAMPLE]"), String(shown || "").trim());
  }

  function getLang() {
    const sel = document.getElementById("langSelect");
    const l = (sel && sel.value) || document.documentElement.lang || "en";
    return Object.hasOwn(WIZ_I18N, l) ? l : "en";
  }

  const WIZ_I18N = {
    en: {
      outTitle: "Preliminary Orientation: Likely Out of CRA Scope",
      outFoss: "pure non-commercial open-source software (Recital 18 / Art. 2)",
      outSteward: "If you sell an edition of it or earn money through it, the CRA does apply. An organisation that supports it on a sustained basis may be its steward, with lighter duties (Art. 24). To find out, answer “Do you publish open source?” under CRA class.",
      outNonEu: "not placed on the EU market",
      outBody: "Based on your inputs ({reason}), Regulation (EU) 2024/2847 generally does not apply. Confirm it with qualified EU legal counsel before relying on it.",
      inTitle: "Preliminary Orientation: In Scope of Regulation (EU) 2024/2847",
      lblClass: "Classification",
      lblEntity: "Entity",
      noMicro: "Micro and small enterprises are not exempt, but may use a simplified technical file (Art. 33(5)) and are not fined for missing the 24 h deadline (Art. 64(10)(a)).",
      cats: {
        default: "Default Category: Module A Internal Self-Assessment (Art. 32(1))",
        class1: "Important Product Class I (Annex III): Module A if harmonised standards applied in full, else Notified Body (Art. 32(2))",
        class2: "Important Product Class II (Annex III): Notified body or EU certificate (Art. 32(3))",
        critical: "Critical Product (Annex IV): EU certificate if the Commission requires one (Art. 8(1)), otherwise as Class II (Art. 32(4))",
      },
      supWarnTitle: "Article 13(8) Support Period Warning:",
      supWarnBody: "Your declared support period ({yrs} yrs) is shorter than the 5-year minimum baseline (unless expected product lifetime is genuinely shorter). Security updates must also remain accessible for at least 10 years or the support period, whichever is longer.",
      supOk: "Support period ({yrs} yrs) aligns with Article 13(8) baseline — communicate the exact end date clearly at point of sale.",
      planHead: "Prioritized Action Plan",
      sources: "Official Sources: EUR-Lex Regulation (EU) 2024/2847 (Art. 2, 13, 14, 28, 32, 71; Annexes I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (non-binding technical guideline).",
      disclaimer: "Preliminary technical orientation only; not formal legal advice.",
      evCov: "Evidence Coverage: {done}/{total} ({pct}%)",
      evPhLink: "Evidence file/link (e.g. sbom-cyclonedx-1.6.json)",
      evPhNote: "Justification / reviewer note",
      stPending: "Pending", stProg: "In Progress", stDone: "Complete", stNa: "N/A",
      repProj: "Active product", repCov: "Documentary coverage", repScan: "Attached scan",
      repNoScan: "No scan attached in this session yet.", repGoScan: "Run a scan first",
      repScanSummary: "{file} · Score {score}/100 · Packages: {deps} · KEV: {kev}",
    },
    es: {
      outTitle: "Orientación preliminar: probablemente fuera del ámbito del CRA",
      outFoss: "software de código abierto puramente no comercial (Considerando 18 / Art. 2)",
      outSteward: "Si vendes una edición o ganas dinero con él, el CRA sí se aplica. Una organización que lo apoya de forma continuada puede ser su administrador, con obligaciones más ligeras (art. 24). Para saberlo, responde a «¿Publicas software libre?» en Clase CRA.",
      outNonEu: "no comercializado en el mercado de la UE",
      outBody: "Según los datos indicados ({reason}), el Reglamento (UE) 2024/2847 no resulta aplicable en principio. Confírmalo con asesoramiento jurídico cualificado en la UE antes de darlo por hecho.",
      inTitle: "Orientación preliminar: sujeto al Reglamento (UE) 2024/2847 (CRA)",
      lblClass: "Clasificación",
      lblEntity: "Entidad",
      noMicro: "Las micro y pequeñas empresas no están exentas, pero pueden usar una documentación técnica simplificada (art. 33(5)) y no se las multa por incumplir el plazo de 24 h (art. 64(10)(a)).",
      cats: {
        default: "Categoría por defecto: Autoevaluación interna Módulo A (Art. 32(1))",
        class1: "Producto importante Clase I (Anexo III): Módulo A si se aplican íntegramente normas armonizadas; en caso contrario, Organismo Notificado (Art. 32(2))",
        class2: "Producto importante Clase II (Anexo III): Organismo notificado o certificado de la UE (Art. 32(3))",
        critical: "Producto crítico (Anexo IV): Certificado de la UE si la Comisión lo exige (Art. 8(1)); si no, igual que la Clase II (Art. 32(4))",
      },
      supWarnTitle: "Aviso sobre periodo de soporte (Art. 13(8)):",
      supWarnBody: "El periodo de soporte declarado ({yrs} años) es inferior al mínimo general de 5 años (salvo que la vida útil prevista sea genuinamente inferior). Las actualizaciones de seguridad deben permanecer accesibles al menos 10 años o durante el periodo de soporte, lo que sea mayor.",
      supOk: "El periodo de soporte ({yrs} años) se alinea con la referencia del Art. 13(8); comunica la fecha exacta de finalización en el punto de venta.",
      planHead: "Plan de acción priorizado",
      sources: "Fuentes oficiales: EUR-Lex Reglamento (UE) 2024/2847 (Arts. 2, 13, 14, 28, 32, 71; Anexos I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (guía técnica no vinculante).",
      disclaimer: "Orientación técnica preliminar; no constituye asesoramiento jurídico formal.",
      evCov: "Cobertura documental: {done}/{total} ({pct}%)",
      evPhLink: "Archivo o enlace de evidencia (ej. sbom-cyclonedx-1.6.json)",
      evPhNote: "Justificación / nota de revisión",
      stPending: "Pendiente", stProg: "En curso", stDone: "Completado", stNa: "N/A",
      repProj: "Producto activo", repCov: "Cobertura documental", repScan: "Escaneo adjunto",
      repNoScan: "Aún no hay ningún escaneo adjunto en esta sesión.", repGoScan: "Ejecutar un escaneo",
      repScanSummary: "{file} · Nota {score}/100 · Paquetes: {deps} · KEV: {kev}",
    },
    de: {
      outTitle: "Vorläufige Einordnung: voraussichtlich außerhalb des CRA-Anwendungsbereichs",
      outFoss: "rein nichtkommerzielle Open-Source-Software (Erwägungsgrund 18 / Art. 2)",
      outSteward: "Wenn Sie eine Ausgabe verkaufen oder damit Geld verdienen, gilt der CRA doch. Eine Organisation, die die Software dauerhaft unterstützt, kann ihr Verwalter sein, mit leichteren Pflichten (Art. 24). Beantworten Sie dazu „Veröffentlichen Sie Open Source?“ unter CRA-Klasse.",
      outNonEu: "nicht auf dem EU-Markt bereitgestellt",
      outBody: "Auf Basis Ihrer Angaben ({reason}) findet die Verordnung (EU) 2024/2847 grundsätzlich keine Anwendung. Klären Sie das mit qualifizierter EU-Rechtsberatung, bevor Sie sich darauf verlassen.",
      inTitle: "Vorläufige Einordnung: im Anwendungsbereich der Verordnung (EU) 2024/2847 (CRA)",
      lblClass: "Einstufung",
      lblEntity: "Organisation",
      noMicro: "Kleinst- und Kleinunternehmen sind nicht ausgenommen, dürfen aber eine vereinfachte technische Dokumentation nutzen (Art. 33(5)) und erhalten kein Bußgeld für das Versäumen der 24-h-Frist (Art. 64(10)(a)).",
      cats: {
        default: "Standardkategorie: Interne Kontrolle Modul A (Art. 32 Abs. 1)",
        class1: "Wichtiges Produkt Klasse I (Anhang III): Modul A bei vollständiger Anwendung harmonisierter Normen, sonst notifizierte Stelle (Art. 32 Abs. 2)",
        class2: "Wichtiges Produkt Klasse II (Anhang III): Notifizierte Stelle oder EU-Zertifikat (Art. 32 Abs. 3)",
        critical: "Kritisches Produkt (Anhang IV): EU-Zertifikat, falls die Kommission es vorschreibt (Art. 8 Abs. 1), sonst wie Klasse II (Art. 32 Abs. 4)",
      },
      supWarnTitle: "Hinweis zum Unterstützungszeitraum (Art. 13 Abs. 8):",
      supWarnBody: "Der angegebene Unterstützungszeitraum ({yrs} Jahre) liegt unter dem 5-Jahres-Richtwert (sofern die erwartete Nutzungsdauer nicht tatsächlich kürzer ist). Sicherheitsupdates müssen mindestens 10 Jahre oder für die Supportdauer verfügbar bleiben.",
      supOk: "Der Unterstützungszeitraum ({yrs} Jahre) entspricht dem Richtwert nach Art. 13 Abs. 8 — geben Sie das genaue Enddatum klar beim Verkauf an.",
      planHead: "Priorisierter Aktionsplan",
      sources: "Offizielle Quellen: EUR-Lex Verordnung (EU) 2024/2847 (Art. 2, 13, 14, 28, 32, 71; Anhänge I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (unverbindliche technische Richtlinie).",
      disclaimer: "Nur vorläufige technische Orientierung; keine formelle Rechtsberatung.",
      evCov: "Nachweisabdeckung: {done}/{total} ({pct}%)",
      evPhLink: "Nachweisdatei / Link (z. B. sbom-cyclonedx-1.6.json)",
      evPhNote: "Begründung / Prüfnotiz",
      stPending: "Offen", stProg: "In Arbeit", stDone: "Abgeschlossen", stNa: "N/A",
      repProj: "Aktives Produkt", repCov: "Dokumentationsabdeckung", repScan: "Angehängter Scan",
      repNoScan: "In dieser Sitzung wurde noch kein Scan angehängt.", repGoScan: "Zuerst Scan starten",
      repScanSummary: "{file} · Note {score}/100 · Pakete: {deps} · KEV: {kev}",
    },
    fr: {
      outTitle: "Orientation préliminaire : probablement hors champ du CRA",
      outFoss: "logiciel open source purement non commercial (Considérant 18 / Art. 2)",
      outSteward: "Si vous en vendez une édition ou en tirez de l'argent, le CRA s'applique bien. Une organisation qui le soutient durablement peut en être l'intendant, avec des obligations allégées (art. 24). Pour le savoir, répondez à « Publiez-vous un logiciel libre ? » dans Classe CRA.",
      outNonEu: "non mis sur le marché de l'UE",
      outBody: "Selon vos réponses ({reason}), le règlement (UE) 2024/2847 ne s'applique généralement pas. Faites-le confirmer par un conseil juridique qualifié dans l'UE avant de vous y fier.",
      inTitle: "Orientation préliminaire : soumis au règlement (UE) 2024/2847 (CRA)",
      lblClass: "Classification",
      lblEntity: "Entité",
      noMicro: "Les micro et petites entreprises ne sont pas exemptées, mais peuvent utiliser une documentation technique simplifiée (art. 33(5)) et n'encourent pas d'amende pour le non-respect du délai de 24 h (art. 64(10)(a)).",
      cats: {
        default: "Catégorie par défaut : Auto-évaluation interne Module A (Art. 32(1))",
        class1: "Produit important Classe I (Annexe III) : Module A si normes harmonisées appliquées intégralement, sinon Organisme notifié (Art. 32(2))",
        class2: "Produit important Classe II (Annexe III) : Organisme notifié ou certificat de l'UE (Art. 32(3))",
        critical: "Produit critique (Annexe IV) : Certificat de l'UE si la Commission l'exige (Art. 8(1)), sinon comme la Classe II (Art. 32(4))",
      },
      supWarnTitle: "Avertissement période d'assistance (Art. 13(8)) :",
      supWarnBody: "La période d'assistance déclarée ({yrs} ans) est inférieure au seuil minimal de 5 ans (sauf durée de vie prévue réellement plus courte). Les mises à jour de sécurité doivent rester accessibles au moins 10 ans ou pendant la période d'assistance.",
      supOk: "La période d'assistance ({yrs} ans) correspond à la référence de l'Art. 13(8) — indiquez clairement la date de fin au point de vente.",
      planHead: "Plan d'action priorisé",
      sources: "Sources officielles : EUR-Lex Règlement (UE) 2024/2847 (Art. 2, 13, 14, 28, 32, 71 ; Annexes I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (guide technique non contraignant).",
      disclaimer: "Orientation technique préliminaire uniquement ; ne constitue pas un avis juridique formel.",
      evCov: "Couverture documentaire : {done}/{total} ({pct}%)",
      evPhLink: "Fichier ou lien de preuve (ex. sbom-cyclonedx-1.6.json)",
      evPhNote: "Justification / note de revue",
      stPending: "En attente", stProg: "En cours", stDone: "Terminé", stNa: "N/A",
      repProj: "Produit actif", repCov: "Couverture documentaire", repScan: "Analyse jointe",
      repNoScan: "Aucune analyse jointe dans cette session.", repGoScan: "Lancer une analyse",
      repScanSummary: "{file} · Note {score}/100 · Paquets : {deps} · KEV : {kev}",
    },
    it: {
      outTitle: "Orientamento preliminare: probabilmente fuori dall'ambito del CRA",
      outFoss: "software open source puramente non commerciale (Considerando 18 / Art. 2)",
      outSteward: "Se ne vendi un'edizione o ci guadagni, il CRA si applica. Un'organizzazione che lo sostiene in modo continuativo può esserne il gestore, con obblighi più leggeri (art. 24). Per saperlo, rispondi a «Pubblichi software libero?» in Classe CRA.",
      outNonEu: "non immesso sul mercato UE",
      outBody: "In base ai dati inseriti ({reason}), il Regolamento (UE) 2024/2847 generalmente non si applica. Fallo confermare da un consulente legale UE qualificato prima di darlo per certo.",
      inTitle: "Orientamento preliminare: soggetto al Regolamento (UE) 2024/2847 (CRA)",
      lblClass: "Classificazione",
      lblEntity: "Organizzazione",
      noMicro: "Le micro e piccole imprese non sono esentate, ma possono usare una documentazione tecnica semplificata (art. 33(5)) e non sono sanzionate per il mancato rispetto del termine di 24 h (art. 64(10)(a)).",
      cats: {
        default: "Categoria predefinita: Autovalutazione interna Modulo A (Art. 32(1))",
        class1: "Prodotto importante Classe I (Allegato III): Modulo A se le norme armonizzate sono applicate integralmente, altrimenti Organismo Notificato (Art. 32(2))",
        class2: "Prodotto importante Classe II (Allegato III): Organismo notificato o certificato UE (Art. 32(3))",
        critical: "Prodotto critico (Allegato IV): Certificato UE se la Commissione lo impone (Art. 8(1)), altrimenti come la Classe II (Art. 32(4))",
      },
      supWarnTitle: "Avviso periodo di assistenza (Art. 13(8)):",
      supWarnBody: "Il periodo di assistenza dichiarato ({yrs} anni) è inferiore alla soglia minima di 5 anni (salvo vita utile prevista realmente più breve). Gli aggiornamenti di sicurezza devono restare accessibili almeno 10 anni o per l'intera durata del supporto.",
      supOk: "Il periodo di assistenza ({yrs} anni) è allineato al riferimento dell'Art. 13(8) — indica chiaramente la data di fine al punto vendita.",
      planHead: "Piano d'azione prioritario",
      sources: "Fonti ufficiali: EUR-Lex Regolamento (UE) 2024/2847 (Artt. 2, 13, 14, 28, 32, 71; Allegati I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (linea guida tecnica non vincolante).",
      disclaimer: "Solo orientamento tecnico preliminare; non costituisce consulenza legale formale.",
      evCov: "Copertura documentale: {done}/{total} ({pct}%)",
      evPhLink: "File o link di evidenza (es. sbom-cyclonedx-1.6.json)",
      evPhNote: "Giustificazione / nota del revisore",
      stPending: "In sospeso", stProg: "In corso", stDone: "Completato", stNa: "N/A",
      repProj: "Prodotto attivo", repCov: "Copertura documentale", repScan: "Scansione allegata",
      repNoScan: "Nessuna scansione allegata in questa sessione.", repGoScan: "Esegui una scansione",
      repScanSummary: "{file} · Punteggio {score}/100 · Pacchetti: {deps} · KEV: {kev}",
    },
    nl: {
      outTitle: "Voorlopige oriëntatie: waarschijnlijk buiten het toepassingsgebied van de CRA",
      outFoss: "puur niet-commerciële open-sourcesoftware (Overweging 18 / Art. 2)",
      outSteward: "Verkoopt u een editie of verdient u er geld mee, dan geldt de CRA wel. Een organisatie die de software doorlopend ondersteunt, kan daarvan de steward zijn, met lichtere plichten (art. 24). Beantwoord daarvoor “Publiceert u open source?” onder CRA-klasse.",
      outNonEu: "niet op de EU-markt gebracht",
      outBody: "Op basis van uw invoer ({reason}) is Verordening (EU) 2024/2847 doorgaans niet van toepassing. Laat dit bevestigen door gekwalificeerd EU-juridisch advies voordat u ervan uitgaat.",
      inTitle: "Voorlopige oriëntatie: valt onder Verordening (EU) 2024/2847 (CRA)",
      lblClass: "Classificatie",
      lblEntity: "Organisatie",
      noMicro: "Micro- en kleine ondernemingen zijn niet vrijgesteld, maar mogen vereenvoudigde technische documentatie gebruiken (art. 33(5)) en krijgen geen boete voor het missen van de 24-uurstermijn (art. 64(10)(a)).",
      cats: {
        default: "Standaardcategorie: Interne zelfbeoordeling Module A (Art. 32(1))",
        class1: "Belangrijk product Klasse I (Bijlage III): Module A bij volledige toepassing van geharmoniseerde normen, anders Aangemelde Instantie (Art. 32(2))",
        class2: "Belangrijk product Klasse II (Bijlage III): Aangemelde instantie of EU-certificaat (Art. 32(3))",
        critical: "Kritiek product (Bijlage IV): EU-certificaat als de Commissie dat verplicht stelt (Art. 8(1)), anders zoals Klasse II (Art. 32(4))",
      },
      supWarnTitle: "Waarschuwing ondersteuningsperiode (Art. 13(8)):",
      supWarnBody: "Uw opgegeven ondersteuningsperiode ({yrs} jaar) is korter dan het minimum van 5 jaar (tenzij de verwachte levensduur aantoonbaar korter is). Beveiligingsupdates moeten minstens 10 jaar of gedurende de ondersteuningsperiode beschikbaar blijven.",
      supOk: "De ondersteuningsperiode ({yrs} jaar) sluit aan bij Art. 13(8) — vermeld de exacte einddatum duidelijk bij verkoop.",
      planHead: "Geprioriteerd actieplan",
      sources: "Officiële bronnen: EUR-Lex Verordening (EU) 2024/2847 (Art. 2, 13, 14, 28, 32, 71; Bijlagen I, III, IV, V, VII) · BSI TR-03183-2 v2.1.0 (niet-bindende technische richtlijn).",
      disclaimer: "Alleen voorlopige technische oriëntatie; geen formeel juridisch advies.",
      evCov: "Bewijsdekking: {done}/{total} ({pct}%)",
      evPhLink: "Bewijsbestand / link (bijv. sbom-cyclonedx-1.6.json)",
      evPhNote: "Onderbouwing / beoordelingsnotitie",
      stPending: "Open", stProg: "Bezig", stDone: "Voltooid", stNa: "N/A",
      repProj: "Actief product", repCov: "Documentdekking", repScan: "Bijgevoegde scan",
      repNoScan: "Nog geen scan bijgevoegd in deze sessie.", repGoScan: "Eerst scan uitvoeren",
      repScanSummary: "{file} · Score {score}/100 · Pakketten: {deps} · KEV: {kev}",
    },
  };

  function wl() {
    return WIZ_I18N[getLang()] || WIZ_I18N.en;
  }

  // Notices: one visible message box, always in the chosen language [en, es, de, fr, it, nl]
  const NOTICE_LANGS = ["en", "es", "de", "fr", "it", "nl"];
  const NOTICE_TEXT = {
    full: ["Browser storage is full or blocked: changes are kept in memory only. Export a JSON backup now to avoid losing work.", "El almacenamiento del navegador está lleno o bloqueado: los cambios solo están en memoria. Exporta ahora una copia JSON para no perder el trabajo.", "Der Browserspeicher ist voll oder blockiert: Änderungen liegen nur im Arbeitsspeicher. Exportieren Sie jetzt eine JSON-Sicherung, damit nichts verloren geht.", "Le stockage du navigateur est plein ou bloqué : les modifications ne sont qu'en mémoire. Exportez maintenant une sauvegarde JSON pour ne rien perdre.", "La memoria del browser è piena o bloccata: le modifiche sono solo in memoria temporanea. Esporta ora un backup JSON per non perdere il lavoro.", "De browseropslag is vol of geblokkeerd: wijzigingen staan alleen in het geheugen. Exporteer nu een JSON-back-up om geen werk te verliezen."],
    otherTab: ["Another tab saved newer changes. Saving is paused so nothing is overwritten; reload the page or export a backup.", "Otra pestaña ha guardado cambios más recientes. El guardado está en pausa para no sobrescribirlos; recarga la página o exporta una copia.", "Ein anderer Tab hat neuere Änderungen gespeichert. Das Speichern ist pausiert, um nichts zu überschreiben; laden Sie die Seite neu oder exportieren Sie eine Sicherung.", "Un autre onglet a enregistré des modifications plus récentes. L'enregistrement est suspendu pour ne rien écraser ; rechargez la page ou exportez une sauvegarde.", "Un'altra scheda ha salvato modifiche più recenti. Il salvataggio è in pausa per non sovrascriverle; ricarica la pagina o esporta un backup.", "Een ander tabblad heeft nieuwere wijzigingen opgeslagen. Opslaan is gepauzeerd om niets te overschrijven; herlaad de pagina of exporteer een back-up."],
    erased: ["All locally stored projects, scan history, and checklist data have been permanently erased from this browser.", "Todos los proyectos, el historial de escaneos y la lista de control almacenados localmente se han borrado de este navegador.", "Alle lokal gespeicherten Projekte, Scan-Verläufe und Checklisten wurden aus diesem Browser gelöscht.", "Tous les projets, l'historique d'analyses et les listes stockés localement ont été effacés de ce navigateur.", "Tutti i progetti, la cronologia delle scansioni e le checklist salvate localmente sono stati eliminati da questo browser.", "Alle lokaal opgeslagen projecten, scangeschiedenis en checklists zijn uit deze browser gewist."],
    saved: ["Saved: {name}, version {version}.", "Guardado: {name}, versión {version}.", "Gespeichert: {name}, Version {version}.", "Enregistré : {name}, version {version}.", "Salvato: {name}, versione {version}.", "Opgeslagen: {name}, versie {version}."],
    importedOne: ["{name} imported.", "{name}: importado.", "{name} importiert.", "{name} : importé.", "{name}: importato.", "{name} geïmporteerd."],
    importedAll: ["Workspace replaced with the backup. Products: {n}.", "Espacio de trabajo sustituido por la copia. Productos: {n}.", "Arbeitsbereich durch die Sicherung ersetzt. Produkte: {n}.", "Espace de travail remplacé par la sauvegarde. Produits : {n}.", "Area di lavoro sostituita con il backup. Prodotti: {n}.", "Werkruimte vervangen door de back-up. Producten: {n}."],
    deleted: ["{name} deleted, with its scans.", "{name}: borrado, con sus escaneos.", "{name} gelöscht, mit allen Scans dieses Produkts.", "{name} : supprimé, avec ses analyses.", "{name}: eliminato, con le sue scansioni.", "{name} verwijderd, met de bijbehorende scans."],
    restored: ["{name} is back, with its scans.", "{name}: recuperado, con sus escaneos.", "{name} ist wieder da, mit allen Scans.", "{name} : récupéré, avec ses analyses.", "{name}: ripristinato, con le sue scansioni.", "{name} is terug, met de bijbehorende scans."],
    undone: ["Import undone. Your previous data is back.", "Importación deshecha. Vuelves a tener tus datos anteriores.", "Import rückgängig gemacht. Ihre vorherigen Daten sind wieder da.", "Import annulé. Vos données précédentes sont rétablies.", "Importazione annullata. I dati precedenti sono stati ripristinati.", "Import ongedaan gemaakt. Uw eerdere gegevens zijn terug."],
    badJson: ["Nothing was imported: the file is damaged or is not a JSON file.", "No se ha importado nada: el archivo está dañado o no es un archivo JSON.", "Es wurde nichts importiert: Die Datei ist beschädigt oder keine JSON-Datei.", "Rien n'a été importé : le fichier est endommagé ou n'est pas un fichier JSON.", "Non è stato importato nulla: il file è danneggiato o non è un file JSON.", "Er is niets geïmporteerd: het bestand is beschadigd of geen JSON-bestand."],
    notBackup: ["Nothing was imported: this file is not a CRAComply backup.", "No se ha importado nada: este archivo no es una copia de CRAComply.", "Es wurde nichts importiert: Diese Datei ist keine CRAComply-Sicherung.", "Rien n'a été importé : ce fichier n'est pas une sauvegarde CRAComply.", "Non è stato importato nulla: questo file non è un backup di CRAComply.", "Er is niets geïmporteerd: dit bestand is geen CRAComply-back-up."],
    badData: ["Nothing was imported: the backup has missing or incorrect data. Export it again and retry.", "No se ha importado nada: a la copia le faltan datos o tiene datos incorrectos. Vuelve a exportarla e inténtalo de nuevo.", "Es wurde nichts importiert: In der Sicherung fehlen Daten oder sie sind fehlerhaft. Exportieren Sie sie erneut und versuchen Sie es noch einmal.", "Rien n'a été importé : la sauvegarde contient des données manquantes ou incorrectes. Exportez-la de nouveau et réessayez.", "Non è stato importato nulla: nel backup ci sono dati mancanti o errati. Esportalo di nuovo e riprova.", "Er is niets geïmporteerd: in de back-up ontbreken gegevens of ze kloppen niet. Exporteer opnieuw en probeer het nog eens."],
    tooBig: ["Nothing was imported: the file is larger than 5 MB.", "No se ha importado nada: el archivo supera los 5 MB.", "Es wurde nichts importiert: Die Datei ist größer als 5 MB.", "Rien n'a été importé : le fichier dépasse 5 Mo.", "Non è stato importato nulla: il file supera i 5 MB.", "Er is niets geïmporteerd: het bestand is groter dan 5 MB."],
    badLogo: ["Logo not accepted: use a PNG, JPEG, WebP or script-free SVG under 1.5 MB.", "Logotipo no aceptado: usa un PNG, JPEG, WebP o SVG sin scripts de menos de 1,5 MB.", "Logo abgelehnt: Verwenden Sie PNG, JPEG, WebP oder SVG ohne Skripte unter 1,5 MB.", "Logo refusé : utilisez un PNG, JPEG, WebP ou SVG sans script de moins de 1,5 Mo.", "Logo non accettato: usa un PNG, JPEG, WebP o SVG senza script sotto 1,5 MB.", "Logo geweigerd: gebruik een PNG, JPEG, WebP of SVG zonder scripts, kleiner dan 1,5 MB."],
    askAdd: ["Add {name} to your products? Your other products stay as they are.", "¿Añadir {name} a tus productos? Los demás no cambian.", "{name} zu Ihren Produkten hinzufügen? Die übrigen Produkte bleiben unverändert.", "Ajouter {name} à vos produits ? Les autres ne changent pas.", "Aggiungere {name} ai tuoi prodotti? Gli altri non cambiano.", "{name} aan uw producten toevoegen? De andere producten blijven ongewijzigd."],
    askReplace: ["{name} is already here. Replace it with the version in the backup? You can undo this right after importing.", "{name} ya está aquí. ¿Sustituirlo por el de la copia? Podrás deshacerlo justo después de importar.", "{name} ist bereits vorhanden. Durch den Stand aus der Sicherung ersetzen? Direkt nach dem Import können Sie das rückgängig machen.", "{name} existe déjà ici. Le remplacer par celui de la sauvegarde ? Vous pourrez annuler juste après l'import.", "{name} è già presente. Sostituirlo con quello del backup? Potrai annullare subito dopo l'importazione.", "{name} staat hier al. Vervangen door de versie uit de back-up? U kunt dit direct na het importeren ongedaan maken."],
    askAll: ["Replace ALL products and the scan history in this browser with the backup? Products in the backup: {n}. You can undo this right after importing.", "¿Sustituir TODOS los productos y el historial de escaneos de este navegador por los de la copia? Productos en la copia: {n}. Podrás deshacerlo justo después de importar.", "ALLE Produkte und den Scan-Verlauf in diesem Browser durch die Sicherung ersetzen? Produkte in der Sicherung: {n}. Direkt nach dem Import können Sie das rückgängig machen.", "Remplacer TOUS les produits et l'historique d'analyses de ce navigateur par la sauvegarde ? Produits dans la sauvegarde : {n}. Vous pourrez annuler juste après l'import.", "Sostituire TUTTI i prodotti e la cronologia delle scansioni di questo browser con il backup? Prodotti nel backup: {n}. Potrai annullare subito dopo l'importazione.", "ALLE producten en de scangeschiedenis in deze browser vervangen door de back-up? Producten in de back-up: {n}. U kunt dit direct na het importeren ongedaan maken."],
    askDelete: ["Delete {name} from this browser, with its evidence, checklist and scans? Your other products stay as they are. You can undo this right after.", "¿Borrar {name} de este navegador, con sus evidencias, su lista y sus escaneos? Los demás productos no cambian. Podrás deshacerlo justo después.", "{name} mit Nachweisen, Checkliste und Scans aus diesem Browser löschen? Die übrigen Produkte bleiben unverändert. Direkt danach können Sie es rückgängig machen.", "Supprimer {name} de ce navigateur, avec ses preuves, sa liste et ses analyses ? Les autres produits ne changent pas. Vous pourrez annuler juste après.", "Eliminare {name} da questo browser, con le sue prove, la checklist e le scansioni? Gli altri prodotti non cambiano. Potrai annullare subito dopo.", "{name} uit deze browser verwijderen, met bewijs, checklist en scans? Uw andere producten blijven zoals ze zijn. U kunt dit direct daarna ongedaan maken."],
    undoBtn: ["Undo", "Deshacer", "Rückgängig", "Annuler", "Annulla", "Ongedaan maken"],
    closeBtn: ["Close notice", "Cerrar aviso", "Hinweis schließen", "Fermer l'avis", "Chiudi avviso", "Melding sluiten"],
  };
  // The day on the user's clock; universal time is still on the day before just after midnight.
  function localDay(now = new Date()) {
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  }
  // File name for a backup: product, version and day, without characters Windows or macOS reject.
  function backupName(proj, day = localDay()) {
    const clean = (v) => String(v || "").replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 60);
    const what = proj ? [clean(proj.name) || "product", clean(proj.version)].filter(Boolean).join("-") : "backup";
    return `cracomply-${what}-${day}.json`;
  }

  const NOTICE_ERRORS = new Set(["full", "otherTab", "badJson", "notBackup", "badData", "tooBig", "badLogo"]);
  let currentNotice = null;

  function noticeText(key, vars) {
    const i = Math.max(0, NOTICE_LANGS.indexOf(getLang()));
    return NOTICE_TEXT[key][i].replace(/\{(\w+)\}/g, (_, k) => String((vars || {})[k] ?? ""));
  }

  function renderNotice() {
    const box = document.getElementById("wsNotice");
    const text = document.getElementById("wsNoticeText");
    if (!box || !text) return;
    const n = currentNotice;
    text.textContent = n ? noticeText(n.key, n.vars) : "";
    box.classList.toggle("hidden", !n);
    box.classList.toggle("err", !!n && NOTICE_ERRORS.has(n.key));
    const undo = document.getElementById("wsNoticeUndo");
    if (undo) {
      undo.textContent = noticeText("undoBtn");
      undo.classList.toggle("hidden", !(n && n.undo));
    }
    document.getElementById("wsNoticeClose")?.setAttribute("aria-label", noticeText("closeBtn"));
  }

  function showNotice(key, vars, undo) {
    currentNotice = { key, vars, undo: !!undo };
    renderNotice();
  }

  function hideNotice() {
    currentNotice = null;
    renderNotice();
  }

  // 1. Strictly Local mode vs Connected mode
  function isStrictlyLocal() {
    return safeGet(MODE_KEY) === "1";
  }

  // Until the visitor has picked a mode, the scanner asks before the first lookup of their own file.
  function isModeChosen() {
    return safeGet(MODE_KEY) !== null;
  }

  function setStrictlyLocal(strict) {
    safeSet(MODE_KEY, strict ? "1" : "0");
    updateModeUi();
    window.dispatchEvent(new CustomEvent("cracomply:privacy-mode-changed", { detail: { strictLocal: strict } }));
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
        ? "Strictly Local mode: nothing is sent to other servers. SBOM, BSI TR-03183-2 check, licence analysis and Evidence Center still work. OSV.dev and GitHub lookups are off, so known vulnerabilities are not checked."
        : "Connected mode: your files stay in this browser. Package names, ecosystems and versions (including internal names, unless you list them under “Private packages”) go to api.osv.dev, and the CVE IDs found go to api.first.org. Switch to Strictly Local mode for zero external requests.";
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

  // 3. Readiness wizard: every answer on the form changes the plan.
  const WIZ_PLAN = {
    en: {
      now: "Now",
      on: "In force since 11 Sept 2026",
      by: "By 11 Dec 2027",
      none: "Create the product record in the Evidence Center and run a first SBOM scan.",
      partial: "Compare what you already have with the Annex VII list and write down what is missing. The Evidence Center shows the gaps.",
      ready: "Review the technical file against Annex VII with the person responsible for the product, then record the version and the date.",
      a14: "Art. 14: prepare your reports to ENISA's single platform. Early warning in 24 h, notification in 72 h, and a final report within 14 days of a fix or mitigation being available (vulnerabilities) or one month after the notification (severe incidents). Products already on the EU market are covered too.",
      oem: "Art. 13(5): your customers must check the components they build in. Have an SBOM, a security contact and your support end date ready for them.",
      sbom: "Annex I, Part II: produce a CycloneDX or SPDX SBOM for every release and record which vulnerabilities affect you (OpenVEX).",
      doc: "Art. 13 and Annex VII: write the technical documentation (design, risk assessment, SBOM, test reports). Keep it for 10 years or for the support period, whichever is longer.",
      "default": "Art. 32(1): you can assess conformity yourself (module A). Keep the evidence behind each Annex I requirement.",
      class1: "Art. 32(2): self-assessment is only possible if harmonised standards, common specifications or an EU certificate cover every requirement. Check it now: otherwise you need a notified body (modules B+C or H).",
      class2: "Art. 32(3): you need a notified body (modules B+C or H) or an EU cybersecurity certificate at level substantial or higher. Ask for dates and prices early.",
      critical: "Art. 32(4): check whether the Commission already requires an EU certificate for your category. If it does not, you need a notified body (modules B+C or H) or a certificate, as in Class II.",
      ce: "Art. 28 and Annex V: sign the EU declaration of conformity and affix the CE marking.",
      longer: "You expect the product to be used for {life} years but plan {yrs} years of support. Art. 13(8) asks for a support period that reflects expected use: extend it or document why it is shorter.",
      copy: "Copy the plan",
      copied: "Plan copied",
    },
    es: {
      now: "Ahora",
      on: "En vigor desde el 11 sept 2026",
      by: "Antes del 11 dic 2027",
      none: "Crea la ficha del producto en el Centro de evidencias y haz un primer escaneo del SBOM.",
      partial: "Compara lo que ya tienes con la lista del anexo VII y apunta lo que falta. El Centro de evidencias te muestra los huecos.",
      ready: "Revisa la documentación técnica con el anexo VII delante, junto con la persona responsable del producto, y anota la versión y la fecha.",
      a14: "Art. 14: prepara los avisos a la plataforma única de ENISA. Alerta temprana en 24 h, notificación en 72 h e informe final en 14 días desde que haya una corrección o mitigación (vulnerabilidades) o un mes después de la notificación (incidentes graves). También afecta a los productos que ya están en el mercado de la UE.",
      oem: "Art. 13(5): tus clientes deben comprobar los componentes que integran. Ten listos para ellos un SBOM, un contacto de seguridad y la fecha de fin de soporte.",
      sbom: "Anexo I, parte II: genera un SBOM en CycloneDX o SPDX con cada versión y anota qué vulnerabilidades te afectan (OpenVEX).",
      doc: "Art. 13 y anexo VII: redacta la documentación técnica (diseño, evaluación de riesgos, SBOM, informes de pruebas). Consérvala 10 años o durante el periodo de soporte, lo que sea más largo.",
      "default": "Art. 32(1): puedes evaluar tú mismo la conformidad (módulo A). Guarda las pruebas de cada requisito del anexo I.",
      class1: "Art. 32(2): solo puedes autoevaluarte si unas normas armonizadas, unas especificaciones comunes o un certificado de la UE cubren todos los requisitos. Compruébalo ya: si no es así, necesitas un organismo notificado (módulos B+C o H).",
      class2: "Art. 32(3): necesitas un organismo notificado (módulos B+C o H) o un certificado de ciberseguridad de la UE de nivel sustancial o superior. Pide fechas y precios con tiempo.",
      critical: "Art. 32(4): comprueba si la Comisión ya exige un certificado de la UE para tu categoría. Si no lo exige, necesitas un organismo notificado (módulos B+C o H) o un certificado, igual que en la clase II.",
      ce: "Art. 28 y anexo V: firma la declaración UE de conformidad y coloca el marcado CE.",
      longer: "Prevés que el producto se use {life} años, pero planeas {yrs} años de soporte. El art. 13(8) pide un periodo de soporte acorde con el uso previsto: amplíalo o documenta por qué es más corto.",
      copy: "Copiar el plan",
      copied: "Plan copiado",
    },
    de: {
      now: "Jetzt",
      on: "In Kraft seit 11. Sept. 2026",
      by: "Bis 11. Dez. 2027",
      none: "Legen Sie den Produktdatensatz im Nachweis-Center an und führen Sie einen ersten SBOM-Scan durch.",
      partial: "Vergleichen Sie Ihre vorhandenen Unterlagen mit der Liste in Anhang VII und notieren Sie, was fehlt. Das Nachweis-Center zeigt die Lücken.",
      ready: "Prüfen Sie die technische Dokumentation gemeinsam mit der für das Produkt verantwortlichen Person anhand von Anhang VII und halten Sie Version und Datum fest.",
      a14: "Art. 14: Bereiten Sie die Meldungen an die zentrale ENISA-Plattform vor. Frühwarnung in 24 h, Meldung in 72 h und Abschlussbericht innerhalb von 14 Tagen, nachdem eine Korrektur oder Abhilfe verfügbar ist (Schwachstellen), oder einen Monat nach der Meldung (schwerwiegende Vorfälle). Das gilt auch für Produkte, die bereits auf dem EU-Markt sind.",
      oem: "Art. 13 Abs. 5: Ihre Kunden müssen die Komponenten prüfen, die sie einbauen. Halten Sie für sie eine SBOM, einen Sicherheitskontakt und das Ende Ihres Supports bereit.",
      sbom: "Anhang I Teil II: Erstellen Sie für jedes Release eine SBOM in CycloneDX oder SPDX und halten Sie fest, welche Schwachstellen Sie betreffen (OpenVEX).",
      doc: "Art. 13 und Anhang VII: Erstellen Sie die technische Dokumentation (Entwurf, Risikobewertung, SBOM, Prüfberichte). Bewahren Sie sie 10 Jahre oder während des Unterstützungszeitraums auf, je nachdem, was länger ist.",
      "default": "Art. 32 Abs. 1: Sie können die Konformität selbst bewerten (Modul A). Bewahren Sie die Nachweise zu jeder Anforderung aus Anhang I auf.",
      class1: "Art. 32 Abs. 2: Eine Selbstbewertung ist nur möglich, wenn harmonisierte Normen, gemeinsame Spezifikationen oder ein EU-Zertifikat alle Anforderungen abdecken. Prüfen Sie das jetzt: Andernfalls brauchen Sie eine notifizierte Stelle (Module B+C oder H).",
      class2: "Art. 32 Abs. 3: Sie brauchen eine notifizierte Stelle (Module B+C oder H) oder ein EU-Cybersicherheitszertifikat der Stufe „mittel“ oder höher. Fragen Sie Termine und Preise früh an.",
      critical: "Art. 32 Abs. 4: Prüfen Sie, ob die Kommission für Ihre Kategorie bereits ein EU-Zertifikat vorschreibt. Falls nicht, brauchen Sie wie bei Klasse II eine notifizierte Stelle (Module B+C oder H) oder ein Zertifikat.",
      ce: "Art. 28 und Anhang V: Unterzeichnen Sie die EU-Konformitätserklärung und bringen Sie die CE-Kennzeichnung an.",
      longer: "Sie erwarten eine Nutzung von {life} Jahren, planen aber nur {yrs} Jahre Support. Art. 13 Abs. 8 verlangt einen Unterstützungszeitraum, der der erwarteten Nutzung entspricht: Verlängern Sie ihn oder dokumentieren Sie, warum er kürzer ist.",
      copy: "Plan kopieren",
      copied: "Plan kopiert",
    },
    fr: {
      now: "Maintenant",
      on: "En vigueur depuis le 11 sept. 2026",
      by: "Avant le 11 déc. 2027",
      none: "Créez la fiche du produit dans le Centre de preuves et lancez une première analyse du SBOM.",
      partial: "Comparez ce que vous avez déjà avec la liste de l'annexe VII et notez ce qui manque. Le Centre de preuves affiche les lacunes.",
      ready: "Relisez la documentation technique à l'aide de l'annexe VII avec la personne responsable du produit, puis notez la version et la date.",
      a14: "Art. 14 : préparez vos signalements à la plateforme unique de l'ENISA. Alerte précoce sous 24 h, notification sous 72 h et rapport final dans les 14 jours suivant la disponibilité d'un correctif ou d'une atténuation (vulnérabilités) ou un mois après la notification (incidents graves). Les produits déjà sur le marché de l'UE sont aussi concernés.",
      oem: "Art. 13(5) : vos clients doivent vérifier les composants qu'ils intègrent. Préparez pour eux un SBOM, un contact de sécurité et votre date de fin de support.",
      sbom: "Annexe I, partie II : produisez un SBOM CycloneDX ou SPDX à chaque version et notez quelles vulnérabilités vous concernent (OpenVEX).",
      doc: "Art. 13 et annexe VII : rédigez la documentation technique (conception, analyse des risques, SBOM, rapports d'essais). Conservez-la 10 ans ou pendant la période d'assistance, selon la durée la plus longue.",
      "default": "Art. 32(1) : vous pouvez évaluer vous-même la conformité (module A). Gardez les preuves de chaque exigence de l'annexe I.",
      class1: "Art. 32(2) : l'auto-évaluation n'est possible que si des normes harmonisées, des spécifications communes ou un certificat de l'UE couvrent toutes les exigences. Vérifiez-le dès maintenant : sinon, il vous faut un organisme notifié (modules B+C ou H).",
      class2: "Art. 32(3) : il vous faut un organisme notifié (modules B+C ou H) ou un certificat de cybersécurité de l'UE de niveau substantiel ou supérieur. Demandez tôt les délais et les prix.",
      critical: "Art. 32(4) : vérifiez si la Commission exige déjà un certificat de l'UE pour votre catégorie. Sinon, il vous faut un organisme notifié (modules B+C ou H) ou un certificat, comme pour la classe II.",
      ce: "Art. 28 et annexe V : signez la déclaration UE de conformité et apposez le marquage CE.",
      longer: "Vous prévoyez une utilisation de {life} ans, mais {yrs} ans de support. L'art. 13(8) demande une période d'assistance qui reflète l'utilisation prévue : prolongez-la ou documentez pourquoi elle est plus courte.",
      copy: "Copier le plan",
      copied: "Plan copié",
    },
    it: {
      now: "Subito",
      on: "In vigore dall'11 sett 2026",
      by: "Entro l'11 dic 2027",
      none: "Crea la scheda del prodotto nel Centro prove ed esegui una prima scansione dell'SBOM.",
      partial: "Confronta ciò che hai già con l'elenco dell'allegato VII e annota ciò che manca. Il Centro prove mostra le lacune.",
      ready: "Rivedi la documentazione tecnica con l'allegato VII alla mano, insieme alla persona responsabile del prodotto, e annota versione e data.",
      a14: "Art. 14: prepara le segnalazioni alla piattaforma unica dell'ENISA. Preallarme entro 24 h, notifica entro 72 h e relazione finale entro 14 giorni dalla disponibilità di una correzione o mitigazione (vulnerabilità) o un mese dopo la notifica (incidenti gravi). Riguarda anche i prodotti già sul mercato dell'UE.",
      oem: "Art. 13(5): i tuoi clienti devono verificare i componenti che integrano. Prepara per loro un SBOM, un contatto di sicurezza e la data di fine supporto.",
      sbom: "Allegato I, parte II: genera un SBOM CycloneDX o SPDX per ogni versione e annota quali vulnerabilità ti riguardano (OpenVEX).",
      doc: "Art. 13 e allegato VII: redigi la documentazione tecnica (progettazione, valutazione dei rischi, SBOM, rapporti di prova). Conservala per 10 anni o per il periodo di assistenza, se più lungo.",
      "default": "Art. 32(1): puoi valutare tu stesso la conformità (modulo A). Conserva le prove di ogni requisito dell'allegato I.",
      class1: "Art. 32(2): l'autovalutazione è possibile solo se norme armonizzate, specifiche comuni o un certificato UE coprono tutti i requisiti. Verificalo subito: altrimenti ti serve un organismo notificato (moduli B+C o H).",
      class2: "Art. 32(3): ti serve un organismo notificato (moduli B+C o H) o un certificato UE di cibersicurezza di livello sostanziale o superiore. Chiedi per tempo date e prezzi.",
      critical: "Art. 32(4): verifica se la Commissione impone già un certificato UE per la tua categoria. In caso contrario ti serve un organismo notificato (moduli B+C o H) o un certificato, come per la classe II.",
      ce: "Art. 28 e allegato V: firma la dichiarazione UE di conformità e apponi la marcatura CE.",
      longer: "Prevedi che il prodotto sia usato per {life} anni, ma pianifichi {yrs} anni di supporto. L'art. 13(8) chiede un periodo di assistenza in linea con l'uso previsto: estendilo o documenta perché è più breve.",
      copy: "Copia il piano",
      copied: "Piano copiato",
    },
    nl: {
      now: "Nu",
      on: "Van kracht sinds 11 sept 2026",
      by: "Vóór 11 dec 2027",
      none: "Maak de productkaart aan in het Bewijscentrum en voer een eerste SBOM-scan uit.",
      partial: "Vergelijk wat u al hebt met de lijst in bijlage VII en noteer wat ontbreekt. Het Bewijscentrum toont de hiaten.",
      ready: "Loop de technische documentatie na aan de hand van bijlage VII, samen met de productverantwoordelijke, en noteer versie en datum.",
      a14: "Art. 14: bereid uw meldingen aan het centrale ENISA-platform voor. Vroegtijdige waarschuwing binnen 24 uur, melding binnen 72 uur en een eindverslag binnen 14 dagen nadat een oplossing of beperkende maatregel beschikbaar is (kwetsbaarheden) of een maand na de melding (ernstige incidenten). Dit geldt ook voor producten die al op de EU-markt zijn.",
      oem: "Art. 13(5): uw klanten moeten de componenten controleren die ze inbouwen. Houd voor hen een SBOM, een beveiligingscontact en de einddatum van uw ondersteuning klaar.",
      sbom: "Bijlage I, deel II: maak bij elke release een SBOM in CycloneDX of SPDX en leg vast welke kwetsbaarheden u raken (OpenVEX).",
      doc: "Art. 13 en bijlage VII: stel de technische documentatie op (ontwerp, risicobeoordeling, SBOM, testrapporten). Bewaar die 10 jaar of gedurende de ondersteuningsperiode, als die langer is.",
      "default": "Art. 32(1): u mag de conformiteit zelf beoordelen (module A). Bewaar het bewijs bij elke eis uit bijlage I.",
      class1: "Art. 32(2): zelfbeoordeling kan alleen als geharmoniseerde normen, gemeenschappelijke specificaties of een EU-certificaat alle eisen dekken. Controleer dat nu: anders hebt u een aangemelde instantie nodig (modules B+C of H).",
      class2: "Art. 32(3): u hebt een aangemelde instantie nodig (modules B+C of H) of een EU-cyberbeveiligingscertificaat van niveau substantieel of hoger. Vraag op tijd data en prijzen op.",
      critical: "Art. 32(4): controleer of de Commissie voor uw categorie al een EU-certificaat verplicht. Zo niet, dan hebt u net als bij klasse II een aangemelde instantie (modules B+C of H) of een certificaat nodig.",
      ce: "Art. 28 en bijlage V: onderteken de EU-conformiteitsverklaring en breng de CE-markering aan.",
      longer: "U verwacht dat het product {life} jaar wordt gebruikt, maar plant {yrs} jaar ondersteuning. Art. 13(8) vraagt een ondersteuningsperiode die past bij het verwachte gebruik: verleng die of leg vast waarom die korter is.",
      copy: "Plan kopiëren",
      copied: "Plan gekopieerd",
    },
  };
  let wizPlan = null;

  // The plan on screen as a Markdown checklist, ready for a ticket or an email.
  function planText() {
    if (!wizPlan) return "";
    return [`# ${wizPlan.title}`, "", ...wizPlan.tasks.map(([when, text]) => `- [ ] ${when}: ${text}`), "", wizPlan.note].join("\n");
  }

  function runReadinessWizard(persist = true) {
    const out = document.getElementById("wizardOutput");
    if (!out) return;
    const companyType = document.getElementById("wizCompanyType")?.value || "sme";
    const prodType = document.getElementById("wizProdType")?.value || "default";
    const distModel = document.getElementById("wizDistModel")?.value || "commercial";
    const euMarket = document.getElementById("wizEuMarket")?.value || "yes";
    const years = (id) => Math.min(50, Math.max(1, Math.round(Number(document.getElementById(id)?.value) || 5)));
    const lifetime = years("wizLifetime");
    const supportYears = years("wizSupport");
    const docStatus = document.getElementById("wizDocStatus")?.value || "none";

    if (persist) {
      const wizPayload = { companyType, prodType, distModel, euMarket, lifetime, supportYears, docStatus };
      const store = loadProjects();
      const proj = getActiveProject(store);
      if (proj) {
        proj.wizard = wizPayload;
        saveProjects(store);
      }
    }

    const L = wl();
    const P = WIZ_PLAN[getLang()] || WIZ_PLAN.en;
    wizPlan = null;
    const inScope = euMarket === "yes" && distModel !== "foss_noncommercial";
    const lines = [];
    lines.push(`<div class="wiz-summary" data-scope="${inScope ? "in" : "out"}">`);
    if (!inScope) {
      const reason = distModel === "foss_noncommercial" ? L.outFoss : L.outNonEu;
      lines.push(`<div class="wiz-head"><span class="wiz-dot out"></span><strong>${esc(L.outTitle)}</strong></div>`);
      lines.push(`<p class="muted small">${esc(L.outBody.replace("{reason}", reason))}</p>`);
      if (distModel === "foss_noncommercial") lines.push(`<p class="muted small">${esc(L.outSteward)}</p>`);
    } else {
      const catLabel = L.cats[prodType] || L.cats.default;
      const supportWarning = supportYears < Math.min(5, lifetime)
        ? `<div class="alert-danger" style="margin:.75rem 0"><strong>${esc(L.supWarnTitle)}</strong> ${esc(L.supWarnBody.replace("{yrs}", String(supportYears)))}</div>`
        : lifetime > supportYears
        ? `<p class="wiz-ok small">${esc(P.longer.replace("{life}", String(lifetime)).replace("{yrs}", String(supportYears)))}</p>`
        : `<p class="wiz-ok small">${esc(L.supOk.replace("{yrs}", String(supportYears)))}</p>`;

      const route = P[prodType] ? prodType : "default";
      const tasks = [
        [P.on, P.a14],
        [P.now, P[docStatus] || P.none],
        ...(distModel === "b2b_oem" ? [[P.now, P.oem]] : []),
        ...(route === "default" ? [] : [[P.now, P[route]]]),
        [P.by, P.sbom],
        [P.by, P.doc],
        ...(route === "default" ? [[P.by, P.default]] : []),
        [P.by, P.ce],
      ];
      wizPlan = { title: L.planHead, tasks, note: L.disclaimer };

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
      lines.push(`<div class="wiz-meta-grid"><div><span class="muted small">${esc(L.lblClass)}</span><div>${esc(catLabel)}</div></div><div><span class="muted small">${esc(L.lblEntity)}</span><div>${esc(orgLabel)}</div></div></div>`);
      if (companyType !== "enterprise") lines.push(`<p class="muted small">${esc(L.noMicro)}</p>`);
      lines.push(`<div class="wiz-sup" id="wizSupportChart"></div>`, supportWarning);
      lines.push(`<div class="wiz-plan-head">${esc(L.planHead)}</div>`);
      lines.push(`<ol class="wiz-plan">${tasks.map(([tag, text], i) => `<li data-when="${tag === P.on ? "on" : tag === P.now ? "now" : "by"}"${i && tasks[i - 1][0] === tag ? " data-same" : ""}><span class="wiz-tag">${esc(tag)}</span>${planStep(text)}</li>`).join("")}</ol>`);
      lines.push(`<button type="button" class="btn btn-white btn-sm" id="wizCopyBtn">${esc(P.copy)}</button>`);
      lines.push(`<p class="wiz-foot muted small">${esc(L.sources)} <em>${esc(L.disclaimer)}</em></p>`);
    }
    lines.push(`</div>`);
    out.innerHTML = lines.join("");
    const supportChart = inScope && document.getElementById("wizSupportChart");
    if (supportChart && window.CRACOMPLY_CHARTS) window.CRACOMPLY_CHARTS.drawSupport(supportChart, supportYears, lifetime);
    document.getElementById("wizCopyBtn")?.addEventListener("click", (e) => {
      const btn = e.currentTarget;
      navigator.clipboard?.writeText(planText()).then(() => { btn.textContent = P.copied; }).catch(() => {});
    });
  }

  // 4. Multi-Project Evidence Center (localStorage + JSON Export/Import)
  const DEFAULT_REQS = [
    { id: "ART14", title: "Art. 14 — 24h ENISA Reporting Playbook", status: "pending", evidence: "", notes: "" },
    { id: "ANNEX1_SBOM", title: "Annex I.II — Machine-Readable SBOM (CycloneDX 1.6)", status: "pending", evidence: "", notes: "" },
    { id: "ANNEX1_RISK", title: "Annex I.I — Cybersecurity Risk Assessment Matrix", status: "pending", evidence: "", notes: "" },
    { id: "ART13_SUP", title: "Art. 13(8) — Support Period Declaration (>=5 yrs)", status: "pending", evidence: "", notes: "" },
    { id: "ANNEX1_CVD", title: "Annex I.II(5) — Vulnerability Disclosure (SECURITY.md)", status: "pending", evidence: "", notes: "" },
    { id: "ANNEX7_DOC", title: "Annex VII — Technical Documentation File (10-yr retention)", status: "pending", evidence: "", notes: "" },
    { id: "ANNEX5_DOC", title: "Annex V — EU Declaration of Conformity and CE Mark", status: "pending", evidence: "", notes: "" },
  ];

  const VALID_REQ_STATUSES = new Set(["pending", "in_progress", "complete", "na"]);

  const isRecord = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const textOr = (v, other = "") => (typeof v === "string" ? v : other);

  // Whatever is stored or loaded, a product always has the fields the page needs, each of the right kind.
  function cleanProject(p) {
    const out = { ...p };
    for (const k of ["version", "manufacturer", "owner", "reviewDate"]) out[k] = textOr(out[k]);
    out.name = textOr(out.name, UNTITLED.en);
    out.history = (Array.isArray(out.history) ? out.history : []).filter(isRecord);
    out.checklist = isRecord(out.checklist) ? { ...out.checklist } : {};
    out.annexVPreview = isRecord(out.annexVPreview) ? { ...out.annexVPreview } : { comp: "", prod: "", sup: "" };
    for (const k of Object.keys(out.annexVPreview)) out.annexVPreview[k] = textOr(out.annexVPreview[k]);
    if (!isRecord(out.wizard)) out.wizard = null;
    if (!isRecord(out.attachedScan)) out.attachedScan = null;
    if (!isRecord(out.reportLogo) || !isSafeLogoDataUrl(out.reportLogo.dataUrl)) out.reportLogo = null;
    const seen = new Set();
    // A backup may list only some requirements: the rest are pending, never hidden from the coverage figure.
    out.requirements = [...(Array.isArray(out.requirements) ? out.requirements : []), ...DEFAULT_REQS]
      .filter((r) => isRecord(r) && textOr(r.id) && !seen.has(r.id) && seen.add(r.id))
      .map((r) => ({ ...r, title: textOr(r.title, r.id), status: VALID_REQ_STATUSES.has(r.status) ? r.status : "pending", evidence: textOr(r.evidence), notes: textOr(r.notes) }));
    return out;
  }

  // The stored list of products, repaired. Null when it holds none.
  function cleanStore(data) {
    const items = (isRecord(data) && Array.isArray(data.items) ? data.items : []).filter(isRecord).map(cleanProject);
    if (!items.length) return null;
    const ids = new Set();
    items.forEach((p, i) => {
      if (!textOr(p.id).trim() || ids.has(p.id)) p.id = `proj-recovered-${i}`;
      ids.add(p.id);
    });
    return { ...data, activeId: ids.has(data.activeId) ? data.activeId : items[0].id, items };
  }

  const SESSION_LISTS = ["cracomply_annex1_checklist_v1", "cracomply_annexv_preview_v1", WIZARD_KEY];

  // Takes from a progress file only what is known and well formed. It writes nothing.
  function readSession(file) {
    const bad = { ok: false };
    if (!isRecord(file) || file.schema !== "cracomply-free-session-v1" || !isRecord(file.keys)) return bad;
    const parse = (text) => { try { return JSON.parse(text); } catch (_) { return null; } };
    const cleanHistory = (text) => {
      const api = window.CRACOMPLY_SCAN_API;
      return api && api.cleanHistory ? api.cleanHistory(parse(text)) : [];
    };
    const given = (k) => (Object.hasOwn(file.keys, k) && typeof file.keys[k] === "string" ? file.keys[k] : "");
    const values = {};
    const lang = given("cracomply_lang_v1"), theme = given(THEME_KEY);
    if (Object.hasOwn(WIZ_I18N, lang)) values.cracomply_lang_v1 = lang;
    if (theme === "dark" || theme === "light") values[THEME_KEY] = theme;
    // A file may make this browser more private, never less.
    if (given(MODE_KEY) === "1") values[MODE_KEY] = "1";
    for (const k of SESSION_LISTS) if (isRecord(parse(given(k)))) values[k] = given(k);
    const rules = [safeGet("cracomply_private_names_v1") || "", given("cracomply_private_names_v1")].join("\n").split(/[\s,;]+/).filter(Boolean);
    if (given("cracomply_private_names_v1").trim()) values.cracomply_private_names_v1 = Array.from(new Set(rules)).join("\n");
    const history = cleanHistory(given("cracomply_scan_history_v1"));
    if (history.length) values.cracomply_scan_history_v1 = JSON.stringify(history);
    const store = cleanStore(parse(given(PROJECTS_KEY)));
    const here = cleanStore(parse(safeGet(PROJECTS_KEY)));
    // Numbered after the data here, so other open tabs notice the change.
    if (store) values[PROJECTS_KEY] = JSON.stringify({ ...store, _rev: Math.max(Number(here && here._rev) || 0, Number(store._rev) || 0) + 1 });
    if (!Object.keys(values).length) return bad;
    const replaces = Boolean((store && here && here.items.some((p) => !p.isFictional))
      || (history.length && cleanHistory(safeGet("cracomply_scan_history_v1")).length));
    return { ok: true, values, replaces };
  }

  function normalizeWebProject(p) {
    const out = cleanProject(p);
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
      return { ok: false, notBackup: true, error: "Backup root must be a JSON object." };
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
    return { ok: false, notBackup: true, error: "Unrecognized or invalid backup schema." };
  }

  function loadProjects() {
    try {
      const data = cleanStore(JSON.parse(safeGet(PROJECTS_KEY) || "null"));
      if (data) {
        loadedProjectsRev = typeof data._rev === "number" && Number.isFinite(data._rev) ? data._rev : 0;
        data.items.forEach(dropExampleFlagIfRenamed);
        return data;
      }
    } catch (_) {}
    loadedProjectsRev = 0;
    return exampleStore();
  }

  function exampleStore() {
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
          owner: "Security and compliance lead",
          reviewDate: "",
          requirements: DEFAULT_REQS.map((r) => ({ ...r })),
          checklist: {},
          annexVPreview: { comp: "", prod: "", sup: "" },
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
      showNotice("otherTab");
      return false;
    }
    lastProjectsConflict = null;
    const nextRev = Math.max(loadedProjectsRev, diskRev) + 1;
    store._rev = nextRev;
    const ok = safeSet(PROJECTS_KEY, JSON.stringify(store));
    if (ok) loadedProjectsRev = nextRev;
    // Undo restores the data from before the import, so it is withdrawn once something newer is saved
    if (currentNotice && currentNotice.undo) hideNotice();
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

  // Once renamed, the example is the user's own product.
  function dropExampleFlagIfRenamed(p) {
    if (p && p.isFictional && !/\[EXAMPLE\]/.test(String(p.name || ""))) p.isFictional = false;
  }

  // A product nobody has named yet takes the name and version written in the file scanned for it.
  function nameUntitledProject(projId, name, version) {
    const store = loadProjects();
    const proj = store.items.find((p) => p.id === projId);
    if (!proj || !name || proj.isFictional || !isUntitled(proj.name)) return null;
    proj.name = name;
    if (version && proj.version === "0.1.0") proj.version = version;
    proj.history.unshift({ ts: new Date().toISOString(), action: `Named from the scanned file (${proj.name} v${proj.version})` });
    saveProjects(store);
    renderEvidenceCenter();
    notifyDetailsChanged();
    return proj;
  }

  function getActiveProject(store) {
    return store.items.find((p) => p.id === store.activeId) || store.items[0];
  }

  const REPORT_I18N = {
    en: {
      docTitle: "EU CRA Readiness Report",
      eyebrow: "EU Cyber Resilience Act — Regulation (EU) 2024/2847 · Internal Readiness Report",
      manufacturer: "Manufacturer", owner: "Internal Owner", reportDate: "Report Date", docCov: "Documentary Coverage",
      sec1: "1. Summary and scan results",
      sec2: "2. Documentary Evidence Coverage (Annexes I, V, VII and Art. 14)",
      sec3: "3. Key Legal Milestones (Regulation (EU) 2024/2847, Article 71)",
      thReq: "Requirement", thStatus: "Status", thEv: "Evidence Reference", thNotes: "Notes / Justification",
      latestScan: "Attached Technical Scan", indicator: "Internal Readiness Indicator", comps: "Components", activeAdv: "Active Advisories", kevMatches: "Art. 14 KEV Matches", bsiRules: "BSI TR-03183-2 Automated Rules", evalStatus: "Evaluation Status",
      noScan: "No dependency manifest scan is attached to this product and version yet. Run a scan in CRAComply while this product is active to include SBOM and OSV/KEV telemetry.",
      notEvalScore: "N/A (Not evaluated)", partialScore: "N/A (Partial coverage)",
      warnOffline: "Vulnerability lookup (OSV.dev and KEV) was omitted in Strictly Local mode. Component inventory and SBOM are preserved, but 0 findings does NOT mean vulnerability-free.",
      warnFailed: "OSV.dev vulnerability lookup failed. Component inventory and SBOM are preserved, but vulnerabilities were NOT evaluated.",
      warnPartial: "Partial evaluation: not everything could be checked against OSV.dev and KEV. The inventory and the advisories found are kept, but part of the product is still unchecked.",
      stEval: { complete: "Complete", partial: "Partial", failed: "Failed", omitted_offline: "Omitted (Offline)" },
      stReq: { pending: "Pending", in_progress: "In Progress", complete: "Complete", na: "N/A" },
      ms1Date: "11 September 2026 (already applies):",
      ms1Body: "Reports to the ENISA portal: early warning within 24 h, notification within 72 h and a final report (14 days after a fix or mitigation is available for actively exploited vulnerabilities, one month after the notification for severe incidents). Article 14, also for products already on the EU market.",
      ms2Date: "11 December 2027 (full application):",
      ms2Body: "Essential cybersecurity requirements (Annex I), Technical Documentation (Annex VII), EU Declaration of Conformity (Annex V), and CE marking.",
      discTitle: "Scope and Limitations:",
      discBody: "This report is an internal technical preparation document generated locally by CRAComply. Internal readiness indicators and BSI TR-03183-2 structural checks do not constitute formal legal certification or presumption of conformity under Regulation (EU) 2024/2847. Consult qualified EU legal/regulatory counsel for formal conformity assessment.",
      ctxLogo: "Company logo", ctxNoLogo: "None attached", ctxRemoveScan: "Remove scan", ctxRemoveLogo: "Remove logo", ctxNoScanProj: "No scan attached to this product/version.", ctxExample: "This is a fictional example. Create your product to keep its scan and its report.", ctxCreate: "Create my product",
      reqs: {
        ART14: "Art. 14 — 24h ENISA Reporting Playbook",
        ANNEX1_SBOM: "Annex I.II — Machine-Readable SBOM (CycloneDX 1.6)",
        ANNEX1_RISK: "Annex I.I — Cybersecurity Risk Assessment Matrix",
        ART13_SUP: "Art. 13(8) — Support Period Declaration (>=5 yrs)",
        ANNEX1_CVD: "Annex I.II(5) — Vulnerability Disclosure (SECURITY.md)",
        ANNEX7_DOC: "Annex VII — Technical Documentation File (10-yr retention)",
        ANNEX5_DOC: "Annex V — EU Declaration of Conformity and CE Mark",
      },
    },
    es: {
      docTitle: "Informe de preparación CRA de la UE",
      eyebrow: "Reglamento de Ciberresiliencia de la UE — Reglamento (UE) 2024/2847 · Informe interno de preparación",
      manufacturer: "Fabricante", owner: "Responsable interno", reportDate: "Fecha del informe", docCov: "Cobertura documental",
      sec1: "1. Resumen y resultados del escaneo",
      sec2: "2. Cobertura de evidencias documentales (Anexos I, V, VII y Art. 14)",
      sec3: "3. Hitos legales clave (Reglamento (UE) 2024/2847, Artículo 71)",
      thReq: "Requisito", thStatus: "Estado", thEv: "Referencia de evidencia", thNotes: "Notas / Justificación",
      latestScan: "Escaneo técnico adjunto", indicator: "Indicador interno de preparación", comps: "Componentes", activeAdv: "Avisos activos", kevMatches: "Coincidencias KEV Art. 14", bsiRules: "Reglas automáticas BSI TR-03183-2", evalStatus: "Estado de evaluación",
      noScan: "Aún no hay ningún escaneo de dependencias adjunto a este producto y versión. Ejecuta un escaneo en CRAComply con este producto activo para incluir telemetría SBOM y OSV/KEV.",
      notEvalScore: "N/A (No evaluado)", partialScore: "N/A (Cobertura parcial)",
      warnOffline: "La consulta de vulnerabilidades (OSV.dev y KEV) se omitió en Modo solo local. Se conservan el inventario y la SBOM, pero 0 avisos NO significa ausencia de vulnerabilidades.",
      warnFailed: "La consulta a OSV.dev falló. Se conservan el inventario y la SBOM, pero las vulnerabilidades NO fueron evaluadas.",
      warnPartial: "Evaluación parcial: no se ha podido comprobar todo con OSV.dev y KEV. Se conservan el inventario y los avisos encontrados, pero falta una parte del producto por comprobar.",
      stEval: { complete: "Completa", partial: "Parcial", failed: "Fallida", omitted_offline: "Omitida (Offline)" },
      stReq: { pending: "Pendiente", in_progress: "En curso", complete: "Completado", na: "N/A" },
      ms1Date: "11 de septiembre de 2026 (ya se aplica):",
      ms1Body: "Avisos al portal de ENISA: aviso temprano en 24 h, notificación en 72 h e informe final (14 días desde que haya corrección o mitigación para vulnerabilidades explotadas activamente, un mes desde la notificación para incidentes graves). Artículo 14, también para productos ya en el mercado de la UE.",
      ms2Date: "11 de diciembre de 2027 (aplicación plena):",
      ms2Body: "Requisitos esenciales de ciberseguridad (Anexo I), Expediente Técnico (Anexo VII), Declaración UE de Conformidad (Anexo V) y marcado CE.",
      discTitle: "Alcance y limitaciones:",
      discBody: "Este informe es un documento interno de preparación técnica generado localmente por CRAComply. Los indicadores internos de preparación y las comprobaciones estructurales BSI TR-03183-2 no constituyen certificación legal formal ni presunción de conformidad conforme al Reglamento (UE) 2024/2847. Consulta asesoramiento jurídico cualificado en la UE para la evaluación formal de conformidad.",
      ctxLogo: "Logotipo de empresa", ctxNoLogo: "Sin logotipo adjunto", ctxRemoveScan: "Quitar escaneo", ctxRemoveLogo: "Quitar logotipo", ctxNoScanProj: "Sin escaneo adjunto para este producto/versión.", ctxExample: "Este es un ejemplo ficticio. Crea tu producto para guardar su escaneo y su informe.", ctxCreate: "Crear mi producto",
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
      sec1: "1. Zusammenfassung und Scan-Ergebnisse",
      sec2: "2. Abdeckung der Nachweisdokumentation (Anhänge I, V, VII und Art. 14)",
      sec3: "3. Zentrale gesetzliche Fristen (Verordnung (EU) 2024/2847, Artikel 71)",
      thReq: "Anforderung", thStatus: "Status", thEv: "Nachweisreferenz", thNotes: "Notizen / Begründung",
      latestScan: "Angehängter technischer Scan", indicator: "Interner Bereitschaftsindikator", comps: "Komponenten", activeAdv: "Aktive Meldungen", kevMatches: "Art.-14-KEV-Treffer", bsiRules: "Automatisierte BSI-TR-03183-2-Regeln", evalStatus: "Prüfstatus",
      noScan: "Diesem Produkt und dieser Version ist noch kein Abhängigkeits-Scan angehängt. Führen Sie einen Scan aus, während dieses Produkt aktiv ist, um SBOM- und OSV/KEV-Daten aufzunehmen.",
      notEvalScore: "N/A (Nicht geprüft)", partialScore: "N/A (Teilweise Abdeckung)",
      warnOffline: "Die Schwachstellenabfrage (OSV.dev and KEV) wurde im Nur-Lokal-Modus ausgelassen. Inventar und SBOM wurden erhalten; 0 Treffer bedeuten NICHT schwachstellenfrei.",
      warnFailed: "Die OSV.dev-Abfrage ist fehlgeschlagen. Inventar und SBOM wurden erhalten, aber Schwachstellen wurden NICHT geprüft.",
      warnPartial: "Teilweise Prüfung: Nicht alles konnte mit OSV.dev und KEV geprüft werden. Inventar und gefundene Meldungen bleiben erhalten, aber ein Teil des Produkts ist noch ungeprüft.",
      stEval: { complete: "Vollständig", partial: "Teilweise", failed: "Fehlgeschlagen", omitted_offline: "Ausgelassen (Offline)" },
      stReq: { pending: "Offen", in_progress: "In Arbeit", complete: "Abgeschlossen", na: "N/A" },
      ms1Date: "11. September 2026 (gilt bereits):",
      ms1Body: "Meldungen an das ENISA-Portal: Frühwarnung binnen 24 h, Meldung binnen 72 h und Abschlussbericht (bei aktiv ausgenutzten Schwachstellen 14 Tage nach Verfügbarkeit einer Korrektur oder Abhilfe, bei schwerwiegenden Vorfällen einen Monat nach der Meldung). Artikel 14, auch für Produkte, die bereits auf dem EU-Markt sind.",
      ms2Date: "11. Dezember 2027 (vollständige Anwendung):",
      ms2Body: "Grundlegende Cybersicherheitsanforderungen (Anhang I), Technische Dokumentation (Anhang VII), EU-Konformitätserklärung (Anhang V) und CE-Kennzeichnung.",
      discTitle: "Umfang und Einschränkungen:",
      discBody: "Dieser Bericht ist ein internes technisches Vorbereitungsdokument, lokal erstellt mit CRAComply. Interne Bereitschaftsindikatoren und strukturelle BSI-TR-03183-2-Prüfungen stellen keine formelle rechtliche Zertifizierung oder Konformitätsvermutung nach Verordnung (EU) 2024/2847 dar.",
      ctxLogo: "Firmenlogo", ctxNoLogo: "Kein Logo angehängt", ctxRemoveScan: "Scan entfernen", ctxRemoveLogo: "Logo entfernen", ctxNoScanProj: "Kein Scan für dieses Produkt/diese Version angehängt.", ctxExample: "Dies ist ein fiktives Beispiel. Legen Sie Ihr Produkt an, um dessen Scan und Bericht zu speichern.", ctxCreate: "Mein Produkt anlegen",
      reqs: {
        ART14: "Art. 14 — ENISA-24-h-Meldeleitfaden",
        ANNEX1_SBOM: "Anhang I.II — Maschinenlesbare SBOM (CycloneDX 1.6)",
        ANNEX1_RISK: "Anhang I.I — Cybersicherheits-Risikobewertungsmatrix",
        ART13_SUP: "Art. 13(8) — Erklärung zum Unterstützungszeitraum (≥5 Jahre)",
        ANNEX1_CVD: "Anhang I.II(5) — Offenlegung von Schwachstellen (SECURITY.md)",
        ANNEX7_DOC: "Anhang VII — Technische Dokumentation (10 Jahre Aufbewahrung)",
        ANNEX5_DOC: "Anhang V — EU-Konformitätserklärung und CE-Kennzeichnung",
      },
    },
    fr: {
      docTitle: "Rapport de préparation CRA de l'UE",
      eyebrow: "Cyber Resilience Act de l'UE — Règlement (UE) 2024/2847 · Rapport interne de préparation",
      manufacturer: "Fabricant", owner: "Responsable interne", reportDate: "Date du rapport", docCov: "Couverture documentaire",
      sec1: "1. Synthèse et résultats de l'analyse",
      sec2: "2. Couverture des preuves documentaires (Annexes I, V, VII et Art. 14)",
      sec3: "3. Échéances juridiques clés (Règlement (UE) 2024/2847, Article 71)",
      thReq: "Exigence", thStatus: "Statut", thEv: "Référence de preuve", thNotes: "Notes / Justification",
      latestScan: "Analyse technique jointe", indicator: "Indicateur interne de préparation", comps: "Composants", activeAdv: "Avis actifs", kevMatches: "Correspondances KEV Art. 14", bsiRules: "Règles automatiques BSI TR-03183-2", evalStatus: "État d'évaluation",
      noScan: "Aucune analyse de dépendances n'est jointe à ce produit et cette version. Lancez une analyse dans CRAComply lorsque ce produit est actif pour inclure la télémétrie SBOM et OSV/KEV.",
      notEvalScore: "N/A (Non évalué)", partialScore: "N/A (Couverture partielle)",
      warnOffline: "La recherche de vulnérabilités (OSV.dev et KEV) a été omise en Mode strictement local. L'inventaire et le SBOM sont conservés, mais 0 résultat ne signifie PAS absence de vulnérabilités.",
      warnFailed: "La requête OSV.dev a échoué. L'inventaire et le SBOM sont conservés, mais les vulnérabilités n'ont PAS été évaluées.",
      warnPartial: "Évaluation partielle : tout n'a pas pu être vérifié avec OSV.dev et KEV. L'inventaire et les avis trouvés sont conservés, mais une partie du produit reste à vérifier.",
      stEval: { complete: "Complète", partial: "Partielle", failed: "Échouée", omitted_offline: "Omise (Hors ligne)" },
      stReq: { pending: "En attente", in_progress: "En cours", complete: "Terminé", na: "N/A" },
      ms1Date: "11 septembre 2026 (déjà applicable) :",
      ms1Body: "Signalements sur le portail de l'ENISA : alerte précoce sous 24 h, notification sous 72 h et rapport final (14 jours après la disponibilité d'un correctif ou d'une atténuation pour les vulnérabilités activement exploitées, un mois après la notification pour les incidents graves). Article 14, y compris pour les produits déjà sur le marché de l'UE.",
      ms2Date: "11 décembre 2027 (application complète) :",
      ms2Body: "Exigences essentielles de cybersécurité (Annexe I), Dossier Technique (Annexe VII), Déclaration UE de Conformité (Annexe V) et marquage CE.",
      discTitle: "Portée et limites :",
      discBody: "Ce rapport est un document interne de préparation technique généré localement par CRAComply. Les indicateurs internes et les contrôles structurels BSI TR-03183-2 ne constituent pas une certification juridique formelle ni une présomption de conformité au Règlement (UE) 2024/2847.",
      ctxLogo: "Logo d'entreprise", ctxNoLogo: "Aucun logo joint", ctxRemoveScan: "Retirer l'analyse", ctxRemoveLogo: "Retirer le logo", ctxNoScanProj: "Aucune analyse jointe à ce produit/version.", ctxExample: "Ceci est un exemple fictif. Créez votre produit pour conserver son analyse et son rapport.", ctxCreate: "Créer mon produit",
      reqs: {
        ART14: "Art. 14 — Guide de notification ENISA sous 24 h",
        ANNEX1_SBOM: "Annexe I.II — SBOM lisible par machine (CycloneDX 1.6)",
        ANNEX1_RISK: "Annexe I.I — Matrice d'évaluation des risques de cybersécurité",
        ART13_SUP: "Art. 13(8) — Déclaration de la période d'assistance (≥5 ans)",
        ANNEX1_CVD: "Annexe I.II(5) — Divulgation des vulnérabilités (SECURITY.md)",
        ANNEX7_DOC: "Annexe VII — Dossier de documentation technique (conservation 10 ans)",
        ANNEX5_DOC: "Annexe V — Déclaration UE de conformité et marquage CE",
      },
    },
    it: {
      docTitle: "Report di preparazione CRA UE",
      eyebrow: "Cyber Resilience Act UE — Regolamento (UE) 2024/2847 · Report interno di preparazione",
      manufacturer: "Produttore", owner: "Responsabile interno", reportDate: "Data del report", docCov: "Copertura documentale",
      sec1: "1. Sintesi e risultati della scansione",
      sec2: "2. Copertura delle evidenze documentali (Allegati I, V, VII e Art. 14)",
      sec3: "3. Scadenze legali chiave (Regolamento (UE) 2024/2847, Articolo 71)",
      thReq: "Requisito", thStatus: "Stato", thEv: "Riferimento evidenza", thNotes: "Note / Giustificazione",
      latestScan: "Scansione tecnica allegata", indicator: "Indicatore interno di preparazione", comps: "Componenti", activeAdv: "Avvisi attivi", kevMatches: "Corrispondenze KEV Art. 14", bsiRules: "Regole automatiche BSI TR-03183-2", evalStatus: "Stato valutazione",
      noScan: "Nessuna scansione delle dipendenze è allegata a questo prodotto e versione. Esegui una scansione in CRAComply con questo prodotto attivo per includere la telemetria SBOM e OSV/KEV.",
      notEvalScore: "N/A (Non valutato)", partialScore: "N/A (Copertura parziale)",
      warnOffline: "La ricerca di vulnerabilità (OSV.dev e KEV) è stata omessa in Modalità solo locale. Inventario e SBOM sono conservati, ma 0 risultati NON significa assenza di vulnerabilità.",
      warnFailed: "La ricerca su OSV.dev è fallita. Inventario e SBOM sono conservati, ma le vulnerabilità NON sono state valutate.",
      warnPartial: "Valutazione parziale: non è stato possibile controllare tutto con OSV.dev e KEV. L'inventario e gli avvisi trovati sono conservati, ma una parte del prodotto resta da controllare.",
      stEval: { complete: "Completa", partial: "Parziale", failed: "Fallita", omitted_offline: "Omessa (Offline)" },
      stReq: { pending: "In sospeso", in_progress: "In corso", complete: "Completato", na: "N/A" },
      ms1Date: "11 settembre 2026 (già applicabile):",
      ms1Body: "Segnalazioni al portale dell'ENISA: preallarme entro 24 h, notifica entro 72 h e relazione finale (14 giorni dalla disponibilità di una correzione o mitigazione per le vulnerabilità attivamente sfruttate, un mese dopo la notifica per gli incidenti gravi). Articolo 14, anche per i prodotti già sul mercato UE.",
      ms2Date: "11 dicembre 2027 (applicazione piena):",
      ms2Body: "Requisiti essenziali di cibersicurezza (Allegato I), Fascicolo Tecnico (Allegato VII), Dichiarazione UE di conformità (Allegato V) e marcatura CE.",
      discTitle: "Ambito e limiti:",
      discBody: "Questo report è un documento interno di preparazione tecnica generato localmente da CRAComply. Gli indicatori interni e i controlli strutturali BSI TR-03183-2 non costituiscono certificazione legale formale né presunzione di conformità ai sensi del Regolamento (UE) 2024/2847.",
      ctxLogo: "Logo aziendale", ctxNoLogo: "Nessun logo allegato", ctxRemoveScan: "Rimuovi scansione", ctxRemoveLogo: "Rimuovi logo", ctxNoScanProj: "Nessuna scansione allegata a questo prodotto/versione.", ctxExample: "Questo è un esempio fittizio. Crea il tuo prodotto per conservarne la scansione e il report.", ctxCreate: "Crea il mio prodotto",
      reqs: {
        ART14: "Art. 14 — Procedura di notifica ENISA entro 24 h",
        ANNEX1_SBOM: "Allegato I.II — SBOM leggibile da macchina (CycloneDX 1.6)",
        ANNEX1_RISK: "Allegato I.I — Matrice di valutazione del rischio di cibersicurezza",
        ART13_SUP: "Art. 13(8) — Dichiarazione del periodo di assistenza (≥5 anni)",
        ANNEX1_CVD: "Allegato I.II(5) — Divulgazione delle vulnerabilità (SECURITY.md)",
        ANNEX7_DOC: "Allegato VII — Fascicolo di documentazione tecnica (conservazione 10 anni)",
        ANNEX5_DOC: "Allegato V — Dichiarazione UE di conformità e marcatura CE",
      },
    },
    nl: {
      docTitle: "EU CRA-gereedheidsrapport",
      eyebrow: "EU Cyber Resilience Act — Verordening (EU) 2024/2847 · Intern gereedheidsrapport",
      manufacturer: "Fabrikant", owner: "Interne eigenaar", reportDate: "Rapportdatum", docCov: "Documentdekking",
      sec1: "1. Samenvatting en scanresultaten",
      sec2: "2. Dekking van bewijsdocumentatie (Bijlagen I, V, VII en Art. 14)",
      sec3: "3. Belangrijkste wettelijke mijlpalen (Verordening (EU) 2024/2847, Artikel 71)",
      thReq: "Vereiste", thStatus: "Status", thEv: "Bewijsreferentie", thNotes: "Notities / Onderbouwing",
      latestScan: "Bijgevoegde technische scan", indicator: "Interne gereedheidsindicator", comps: "Componenten", activeAdv: "Actieve meldingen", kevMatches: "Art. 14 KEV-treffers", bsiRules: "Geautomatiseerde BSI TR-03183-2-regels", evalStatus: "Evaluatiestatus",
      noScan: "Er is nog geen afhankelijkheidsscan bij dit product en deze versie gevoegd. Voer een scan uit terwijl dit product actief is om SBOM- en OSV/KEV-telemetrie op te nemen.",
      notEvalScore: "N/A (Niet geëvalueerd)", partialScore: "N/A (Gedeeltelijke dekking)",
      warnOffline: "Kwetsbaarheidscontrole (OSV.dev and KEV) is overgeslagen in de Alleen-lokaalmodus. Inventaris en SBOM zijn behouden; 0 meldingen betekent NIET kwetsbaarheidsvrij.",
      warnFailed: "OSV.dev-opzoeking is mislukt. Inventaris en SBOM zijn behouden, maar kwetsbaarheden zijn NIET geëvalueerd.",
      warnPartial: "Gedeeltelijke evaluatie: niet alles kon met OSV.dev en KEV worden gecontroleerd. De inventaris en de gevonden meldingen blijven bewaard, maar een deel van het product is nog niet gecontroleerd.",
      stEval: { complete: "Volledig", partial: "Gedeeltelijk", failed: "Mislukt", omitted_offline: "Overgeslagen (Offline)" },
      stReq: { pending: "Open", in_progress: "Bezig", complete: "Voltooid", na: "N/A" },
      ms1Date: "11 september 2026 (al van toepassing):",
      ms1Body: "Meldingen via het ENISA-portaal: vroegtijdige waarschuwing binnen 24 u, melding binnen 72 u en eindverslag (14 dagen nadat een oplossing of beperkende maatregel beschikbaar is bij actief uitgebuite kwetsbaarheden, een maand na de melding bij ernstige incidenten). Artikel 14, ook voor producten die al op de EU-markt zijn.",
      ms2Date: "11 december 2027 (volledige toepassing):",
      ms2Body: "Essentiële cyberbeveiligingseisen (Bijlage I), Technisch Dossier (Bijlage VII), EU-conformiteitsverklaring (Bijlage V) en CE-markering.",
      discTitle: "Reikwijdte en beperkingen:",
      discBody: "Dit rapport is een intern technisch voorbereidingsdocument dat lokaal is gegenereerd door CRAComply. Interne indicatoren en structurele BSI TR-03183-2-controles vormen geen formele wettelijke certificering of vermoeden van conformiteit onder Verordening (EU) 2024/2847.",
      ctxLogo: "Bedrijfslogo", ctxNoLogo: "Geen logo bijgevoegd", ctxRemoveScan: "Scan verwijderen", ctxRemoveLogo: "Logo verwijderen", ctxNoScanProj: "Geen scan bijgevoegd voor dit product/deze versie.", ctxExample: "Dit is een fictief voorbeeld. Maak uw product aan om de scan en het rapport ervan te bewaren.", ctxCreate: "Mijn product aanmaken",
      reqs: {
        ART14: "Art. 14 — ENISA 24-uursmeldingsdraaiboek",
        ANNEX1_SBOM: "Bijlage I.II — Machineleesbare SBOM (CycloneDX 1.6)",
        ANNEX1_RISK: "Bijlage I.I — Cyberbeveiligingsrisicomatrix",
        ART13_SUP: "Art. 13(8) — Verklaring ondersteuningsperiode (≥5 jaar)",
        ANNEX1_CVD: "Bijlage I.II(5) — Openbaarmaking van kwetsbaarheden (SECURITY.md)",
        ANNEX7_DOC: "Bijlage VII — Technisch dossier (10 jaar bewaring)",
        ANNEX5_DOC: "Bijlage V — EU-conformiteitsverklaring en CE-markering",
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
      code: scan.codeUse && window.CRACOMPLY_SCAN_API && window.CRACOMPLY_SCAN_API.codeCounts ? window.CRACOMPLY_SCAN_API.codeCounts(scan) : null,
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
      scanTxt = `<strong>${esc(scan.filename)}</strong> · ${esc(scoreLabel)}${esc(covSuffix)} · ${esc(R.comps)}: ${scan.depsCount} · KEV: ${esc(kevTxt)} · <code>${esc(String(scan.digest || "").slice(0, 12))}</code> <button type="button" class="btn btn-ghost btn-sm" id="repRemoveScanBtn">${esc(R.ctxRemoveScan)}</button>`;
    } else if (proj.isFictional) {
      scanTxt = `${esc(R.ctxExample)} <button type="button" class="btn btn-secondary btn-sm" id="repCreateProductBtn">${esc(R.ctxCreate)}</button>`;
    } else {
      scanTxt = `${esc(R.ctxNoScanProj)} <button type="button" class="btn btn-ghost btn-sm" id="repGotoScanBtn">${esc(L.repGoScan)}</button>`;
    }
    const logoTxt = logo
      ? `<strong>${esc(logo.filename)}</strong> <button type="button" class="btn btn-ghost btn-sm" id="repRemoveLogoBtn">${esc(R.ctxRemoveLogo)}</button>`
      : "";
    host.innerHTML = `
      <div class="rep-ctx-grid">
        <div class="rep-ctx-item"><span class="rep-ctx-lbl">${esc(L.repProj)}</span> <strong>${esc(displayName(proj))} v${esc(proj.version)}</strong></div>
        <div class="rep-ctx-item"><span class="rep-ctx-lbl">${esc(L.repCov)}</span> <strong>${done}/${proj.requirements.length} (${pct}%)</strong><span class="segs" aria-hidden="true">${proj.requirements.map((r) => `<i data-status="${esc(r.status)}"></i>`).join("")}</span></div>
        <div class="rep-ctx-item"><span class="rep-ctx-lbl">${esc(L.repScan)}</span> <div class="small">${scanTxt}</div></div>
        ${logoTxt ? `<div class="rep-ctx-item"><span class="rep-ctx-lbl">${esc(R.ctxLogo)}</span> <div class="small">${logoTxt}</div></div>` : ""}
      </div>`;
    document.getElementById("repGotoScanBtn")?.addEventListener("click", () => {
      document.querySelector('.sb-item[data-view="view-scanner"]')?.click();
    });
    document.getElementById("repCreateProductBtn")?.addEventListener("click", () => document.getElementById("evNewProjectBtn")?.click());
    document.getElementById("repRemoveScanBtn")?.addEventListener("click", () => removeScanFromProject(proj.id));
    document.getElementById("repRemoveLogoBtn")?.addEventListener("click", () => removeLogoFromProject(proj.id));
  }

  const evidenceStates = (L) => [["complete", L.stDone], ["in_progress", L.stProg], ["pending", L.stPending], ["na", L.stNa]];

  // One piece per requirement, in the order of the list below it. Pressing one goes to that requirement.
  function drawEvidenceProgress(proj) {
    const L = wl(), titles = rl(getLang()).reqs || {}, reqs = proj.requirements;
    const names = Object.fromEntries(evidenceStates(L));
    const count = (st) => reqs.filter((r) => r.status === st).length;
    const badge = document.getElementById("evCoverageBadge"), segs = document.getElementById("evSegs"), legend = document.getElementById("evLegend");
    if (badge) badge.textContent = L.evCov.replace("{done}", String(count("complete"))).replace("{total}", String(reqs.length)).replace("{pct}", String(Math.round((count("complete") / reqs.length) * 100)));
    if (legend) legend.innerHTML = evidenceStates(L).map(([st, name]) => `<span data-status="${st}"><b></b>${esc(name)} <strong>${count(st)}</strong></span>`).join("");
    if (!segs) return;
    const label = (r) => esc(`${titles[r.id] || r.title}: ${names[r.status]}`);
    if (segs.children && segs.children.length === reqs.length) {
      reqs.forEach((r, i) => { const s = segs.children[i]; s.dataset.status = r.status; s.title = `${titles[r.id] || r.title}: ${names[r.status]}`; s.setAttribute("aria-label", s.title); });
      return;
    }
    segs.innerHTML = reqs.map((r, i) => `<button type="button" data-seg="${i}" data-status="${esc(r.status)}" title="${label(r)}" aria-label="${label(r)}"></button>`).join("");
    segs.querySelectorAll("[data-seg]").forEach((b) => b.addEventListener("click", () => {
      const field = document.querySelector(`[data-ev-status="${b.getAttribute("data-seg")}"]`);
      if (!field) return;
      field.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      field.focus({ preventScroll: true });
    }));
  }

  function renderEvidenceCenter() {
    const store = loadProjects();
    const proj = getActiveProject(store);
    const sel = document.getElementById("evProjectSelect");
    const list = document.getElementById("evReqList");
    if (!sel || !list) return;

    const L = wl();
    const reqTitles = rl(getLang()).reqs || {};
    sel.innerHTML = store.items.map((p) => `<option value="${esc(p.id)}" ${p.id === proj.id ? "selected" : ""}>${esc(displayName(p))} v${esc(p.version)}</option>`).join("");
    document.getElementById("evName").value = displayName(proj);
    document.getElementById("evVersion").value = proj.version;
    document.getElementById("evManufacturer").value = displayName({ name: proj.manufacturer });
    document.getElementById("evOwner").value = proj.owner;
    document.getElementById("evReviewDate").value = proj.reviewDate || "";

    document.getElementById("evDeleteProjectBtn")?.classList.toggle("hidden", onlyExample(store));
    drawEvidenceProgress(proj);

    list.innerHTML = proj.requirements.map((r, i) => `
      <div class="ev-row" data-status="${esc(r.status)}">
        <div class="ev-row-top">
          <strong>${esc(reqTitles[r.id] || r.title)}</strong>
          <select class="vex-select" data-ev-status="${i}" aria-label="${esc(reqTitles[r.id] || r.title)}">
            <option value="pending" ${r.status === "pending" ? "selected" : ""}>${esc(L.stPending)}</option>
            <option value="in_progress" ${r.status === "in_progress" ? "selected" : ""}>${esc(L.stProg)}</option>
            <option value="complete" ${r.status === "complete" ? "selected" : ""}>${esc(L.stDone)}</option>
            <option value="na" ${r.status === "na" ? "selected" : ""}>${esc(L.stNa)}</option>
          </select>
        </div>
        <div class="ev-inputs">
          <input class="input" data-ev-link="${i}" aria-label="${esc(`${reqTitles[r.id] || r.title}: ${L.evPhLink}`)}" value="${esc(r.evidence)}" placeholder="${esc(L.evPhLink)}">
          <input class="input" data-ev-note="${i}" aria-label="${esc(`${reqTitles[r.id] || r.title}: ${L.evPhNote}`)}" value="${esc(r.notes)}" placeholder="${esc(L.evPhNote)}">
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
        e.target.closest(".ev-row").dataset.status = e.target.value;
        drawEvidenceProgress(proj);
        renderReportContext();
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

  // 5. Management report generator (isolated per project, 6 languages)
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
      const codeNote = scan.code && window.CRACOMPLY_SCAN_API && window.CRACOMPLY_SCAN_API.codeReport ? window.CRACOMPLY_SCAN_API.codeReport(scan.code, lc) : "";
      if (codeNote) scanBlock += `<p>${esc(codeNote)}</p>`;
    } else {
      scanBlock = `<p><em>${esc(R.noScan)}</em></p>`;
    }

    return `<!DOCTYPE html><html lang="${esc(lc)}"><head><meta charset="utf-8"><title>${esc(R.docTitle)} — ${esc(displayName(proj, lc))} v${esc(proj.version)}</title>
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
        <h1>${esc(displayName(proj, lc))} (v${esc(proj.version)})</h1>
        <div class="meta-grid">
          <div><strong>${esc(R.manufacturer)}:</strong> ${esc(proj.manufacturer)}</div>
          <div><strong>${esc(R.owner)}:</strong> ${esc(proj.owner)}</div>
          <div><strong>${esc(R.reportDate)}:</strong> ${esc(new Date().toLocaleDateString(lc === "en" ? "en-GB" : lc, { dateStyle: "long" }))}</div>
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
    return html;
  }

  function bindScan(proj) {
    const api = window.CRACOMPLY_SCAN_API;
    if (api && api.bindLastScanToProject) api.bindLastScanToProject(proj);
  }

  // Same product, new name or manufacturer: whatever repeats those details is refreshed.
  function notifyDetailsChanged() {
    window.dispatchEvent(new CustomEvent("cracomply:project-details"));
  }

  function notifyProjectChanged(proj) {
    logoReadSeq++;
    const logoInput = document.getElementById("repLogoInput");
    if (logoInput) logoInput.value = "";
    window.dispatchEvent(new CustomEvent("cracomply:project-changed", { detail: proj }));
  }

  function activateProject(id) {
    const store = loadProjects();
    if (store.activeId === id || !store.items.some((p) => p.id === id)) return;
    store.activeId = id;
    saveProjects(store);
    const proj = getActiveProject(store);
    notifyProjectChanged(proj);
    applyWizardInputsFromProject(proj);
    renderEvidenceCenter();
  }

  function createProduct(name, version, loose) {
    const store = loadProjects();
    const id = "proj-" + Date.now();
    const newProj = {
      id,
      isFictional: false,
      name: name || UNTITLED[getLang()] || UNTITLED.en,
      version: version || "0.1.0",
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
    if (loose) bindScan(newProj);
    notifyProjectChanged(newProj);
    applyWizardInputsFromProject(newProj);
    renderEvidenceCenter();
    return newProj;
  }

  // The saved product with that name, or a new one
  function openProduct(name, version) {
    const wanted = String(name).trim().toLowerCase();
    const hit = loadProjects().items.find((p) => !p.isFictional && String(p.name).trim().toLowerCase() === wanted);
    if (hit) activateProject(hit.id);
    else createProduct(name, version);
  }

  function restoreAttachedScan(projId, snapshot) {
    const store = loadProjects(), proj = store.items.find((p) => p.id === projId);
    if (!proj) return;
    proj.attachedScan = snapshot;
    saveProjects(store);
    renderReportContext();
  }

  function onlyExample(store) {
    return store.items.length === 1 && Boolean(store.items[0].isFictional);
  }

  // Deletes one product and its scans. The fictional example takes no scans with it: those on "proj-default" are the visitor's own.
  function deleteActiveProject() {
    const store = loadProjects();
    if (onlyExample(store)) return null;
    const at = store.items.findIndex((p) => p.id === store.activeId);
    const gone = store.items[at];
    const before = { projects: JSON.parse(JSON.stringify(store)), history: safeGet("cracomply_scan_history_v1") };
    store.items.splice(at, 1);
    const next = store.items[at] || store.items[at - 1];
    const left = next ? { ...store, activeId: (next.isFictional && store.items.find((p) => !p.isFictional) || next).id } : exampleStore();
    if (!saveProjects(left) && lastProjectsConflict) return null;
    if (!gone.isFictional && before.history) {
      try {
        const kept = JSON.parse(before.history).filter((h) => !h || h.projectId !== gone.id);
        safeSet("cracomply_scan_history_v1", JSON.stringify(kept));
      } catch (_) {}
    }
    const proj = getActiveProject(left);
    notifyProjectChanged(proj);
    applyWizardInputsFromProject(proj);
    renderEvidenceCenter();
    preImportSnapshot = before;
    return gone;
  }

  function downloadSampleAnnexVII() {
    const a = document.createElement("a");
    a.href = window.CRACOMPLY_SAMPLE_URL();
    a.download = a.href.split("/").pop();
    a.click();
  }

  function applyWizardInputsFromProject(proj) {
    const w = (proj && proj.wizard && typeof proj.wizard === "object") ? proj.wizard : {
      companyType: "sme", prodType: "default", distModel: "commercial", euMarket: "yes", lifetime: 5, supportYears: 5, docStatus: "none",
    };
    [["wizCompanyType", w.companyType], ["wizProdType", w.prodType], ["wizDistModel", w.distModel], ["wizEuMarket", w.euMarket], ["wizLifetime", w.lifetime], ["wizSupport", w.supportYears], ["wizDocStatus", w.docStatus]].forEach(([id, val]) => {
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
      const saved = saveProjects(store);
      const proj = getActiveProject(store);
      notifyProjectChanged(proj);
      applyWizardInputsFromProject(proj);
      renderEvidenceCenter();
      return { ok: true, saved, summary: check.summary };
    }
    const nextStore = {
      activeId: check.projects.activeId,
      items: check.projects.items.map((p) => normalizeWebProject(JSON.parse(JSON.stringify(p)))),
    };
    if (!nextStore.activeId || !nextStore.items.some((p) => p.id === nextStore.activeId)) {
      nextStore.activeId = nextStore.items[0].id;
    }
    const saved = saveProjects(nextStore);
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
    return { ok: true, saved, summary: check.summary };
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
    window.CRACOMPLY_PRIVACY_MODE = { isChosen: isModeChosen, set: setStrictlyLocal };
    window.CRACOMPLY_GET_ACTIVE_PROJECT_META = () => {
      const p = getActiveProject(loadProjects());
      // The fictional example is not a product: real scans must not take its name
      return p && !p.isFictional ? { id: p.id, name: p.name, version: p.version } : null;
    };
    window.CRACOMPLY_WORKSPACE_API = {
      refreshLanguage,
      nameUntitledProject,
      backupName,
      localDay,
      planText,
      loadProjects,
      readSession,
      saveProjects,
      getLastProjectsConflict: () => lastProjectsConflict,
      getStorageDegraded: () => storageDegraded,
      getActiveProject,
      activateProject,
      openProduct,
      restoreAttachedScan,
      displayName,
      isUntitled,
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

    window.addEventListener("cracomply:code-read", (e) => {
      const scan = e && e.detail;
      if (!scan || !scan.projectId || scan.isDemo) return;
      const store = loadProjects();
      const proj = store.items.find((p) => p.id === scan.projectId && p.version === scan.projectVersion);
      // The same rule as for decisions: a scan the user took out of the report stays out.
      if (!proj || !proj.attachedScan || proj.attachedScan.digest !== scan.digest || proj.attachedScan.filename !== scan.filename) return;
      proj.attachedScan.code = compactScanSnapshot(scan, proj).code;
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
    // A tool of the workspace has its own entry in the menu (data-tab): which one is open decides which entry is lit.
    const openTool = () => (Array.from(document.querySelectorAll(".tab-panel")).find((x) => x.classList.contains("active")) || {}).id || "";
    let routing = false; // following an address must not write another one, or "back" would never get past it
    const activateView = (viewId, updateHash = true, tabId = "") => {
      if (!viewId || !document.getElementById(viewId)) return;
      const tool = tabId || openTool();
      sbItems.forEach((b) => {
        const tab = b.getAttribute("data-tab");
        const on = b.getAttribute("data-view") === viewId && (!tab || tab === tool);
        b.classList.toggle("active", on);
        b.setAttribute("aria-current", String(on));
      });
      document.getElementById("proKitBtn")?.setAttribute("aria-current", String(viewId === "view-pricing"));
      views.forEach((v) => v.classList.toggle("active", v.id === viewId));
      if (viewId === "view-workspace") renderReportContext();
      const address = tabId ? `#${tabId}` : VIEW_TO_HASH[viewId];
      if (updateHash && !routing && address && window.location && window.location.hash !== address) {
        try { history.pushState(null, "", address); } catch (_) {}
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
    const followHash = () => {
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
    const routeFromHash = () => { routing = true; try { followHash(); } finally { routing = false; } };
    window.addEventListener("hashchange", routeFromHash);
    window.addEventListener("popstate", routeFromHash);
    window.addEventListener("load", routeFromHash);
    sbItems.forEach((b) => b.addEventListener("click", () => activateView(b.getAttribute("data-view"), true, b.getAttribute("data-tab") || "")));
    document.querySelectorAll("[data-goto-view]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        activateView(el.getAttribute("data-goto-view"));
      });
    });
    document.querySelectorAll('a[href^="#"]:not(.skip-link)').forEach((a) => {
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
    document.getElementById("privacyModeBtn")?.addEventListener("click", () => setStrictlyLocal(!isStrictlyLocal()));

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
      a.download = backupName(null);
      a.click();
    });
    document.getElementById("eraseAllLocalBtn")?.addEventListener("click", () => {
      if (typeof window.confirm === "function") {
        const eraseMsg = {
          en: "Erase all locally stored projects, scan history, checklists, and wizard answers from this browser? This cannot be undone unless you exported a JSON backup.",
          es: "¿Borrar todos los proyectos locales, historial de escaneos, listas de verificación y respuestas del asistente de este navegador? No se puede deshacer salvo que hayas exportado una copia JSON.",
          de: "Alle lokal gespeicherten Projekte, Scan-Verläufe, Checklisten und Assistenten-Antworten aus diesem Browser löschen? Dies kann ohne JSON-Backup nicht rückgängig gemacht werden.",
          fr: "Effacer tous les projets locaux, l'historique des analyses, les listes de contrôle et les réponses de l'assistant ? Action irréversible sans sauvegarde JSON.",
          it: "Cancellare tutti i progetti locali, la cronologia scansioni, le checklist e le risposte della procedura guidata? Azione irreversibile senza backup JSON.",
          nl: "Alle lokaal opgeslagen projecten, scangeschiedenis, checklists en wizard-antwoorden uit deze browser wissen? Dit kan zonder JSON-back-up niet ongedaan worden gemaakt.",
        };
        const ok = window.confirm(eraseMsg[getLang()] || eraseMsg.en);
        if (!ok) return;
      }
      ["cracomply_scan_history_v1", "cracomply_v5_has_kit", "cracomply_private_names_v1", "cracomply_annexv_preview_v1", "cracomply_annex1_checklist_v1", "cracomply_legacy_unassigned_v1", PROJECTS_KEY, WIZARD_KEY].forEach((k) => safeRemove(k));
      notifyProjectChanged(null);
      renderEvidenceCenter();
      // Do NOT re-persist wizard state after erasing!
      runReadinessWizard(false);
      const privateNames = document.getElementById("privateNames");
      if (privateNames) privateNames.value = "";
      showNotice("erased");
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
      activateProject(e.target.value);
    });
    document.getElementById("evNewProjectBtn")?.addEventListener("click", () => {
      // A scan made before any product existed becomes this product's first scan
      const last = window.CRACOMPLY_LAST_SCAN && window.CRACOMPLY_LAST_SCAN();
      const loose = last && !last.isDemo && !last.projectId ? last : null;
      createProduct(loose && loose.namedByManifest && loose.productName, loose && loose.productVersion, loose);
    });
    document.getElementById("evDeleteProjectBtn")?.addEventListener("click", () => {
      const vars = { name: displayName(getActiveProject(loadProjects())) };
      if (typeof window.confirm === "function" && !window.confirm(noticeText("askDelete", vars))) return;
      if (!deleteActiveProject()) return;
      showNotice("deleted", vars, true);
      // The delete button may be gone with the product: the keyboard goes on from "Undo"
      document.getElementById("wsNoticeUndo")?.focus();
    });
    document.getElementById("evSaveMetaBtn")?.addEventListener("click", () => {
      const store = loadProjects();
      const proj = normalizeWebProject(getActiveProject(store));
      const idx = store.items.findIndex((p) => p.id === proj.id);
      if (idx >= 0) store.items[idx] = proj;
      const prevVersion = proj.version;
      proj.name = storedName(document.getElementById("evName").value) || proj.name;
      proj.version = document.getElementById("evVersion").value.trim() || proj.version;
      dropExampleFlagIfRenamed(proj);
      proj.manufacturer = storedName(document.getElementById("evManufacturer").value);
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
          // New version starts clean for version-specific checks and Annex V draft
          proj.checklist = {};
          proj.attachedScan = null;
          proj.annexVPreview = { comp: "", prod: "", sup: "" };
        }
        proj.history.unshift({ ts: new Date().toISOString(), action: `Version changed ${prevVersion} -> ${proj.version} (previous version state archived)` });
        const stored = saveProjects(store);
        bindScan(proj);
        notifyProjectChanged(proj);
        renderEvidenceCenter();
        if (stored) showNotice("saved", { name: proj.name, version: proj.version });
        return;
      }
      proj.history.unshift({ ts: new Date().toISOString(), action: `Updated metadata (${proj.name} v${proj.version})` });
      const stored = saveProjects(store);
      bindScan(proj);
      renderEvidenceCenter();
      notifyDetailsChanged();
      if (stored) showNotice("saved", { name: proj.name, version: proj.version });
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
      a.download = backupName(proj);
      a.click();
    });
    document.getElementById("wsNoticeClose")?.addEventListener("click", hideNotice);
    document.getElementById("wsNoticeUndo")?.addEventListener("click", () => {
      const n = currentNotice;
      if (!undoLastImport()) return;
      const wasDelete = !!n && n.key === "deleted";
      showNotice(wasDelete ? "restored" : "undone", n && n.vars);
      if (wasDelete) document.getElementById("evProjectSelect")?.focus();
    });
    // A plain confirmation goes away with the next click; errors and undo stay until closed
    document.addEventListener("click", () => {
      if (currentNotice && !currentNotice.undo && !NOTICE_ERRORS.has(currentNotice.key)) hideNotice();
    }, true);
    document.getElementById("evImportFile")?.addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        if (f.size > 5 * 1024 * 1024) { showNotice("tooBig"); return; }
        let parsed;
        try { parsed = JSON.parse(await f.text()); } catch (_) { showNotice("badJson"); return; }
        const check = validateWebBackupPayload(parsed);
        if (!check.ok) { showNotice(check.notBackup ? "notBackup" : "badData"); return; }
        const single = check.mode === "single";
        const vars = single ? { name: check.project.name || check.project.id } : { n: check.projects.items.length };
        const exists = single && loadProjects().items.some((p) => p.id === check.project.id);
        if (typeof window.confirm === "function" && !window.confirm(noticeText(!single ? "askAll" : exists ? "askReplace" : "askAdd", vars))) return;
        const applied = applyValidatedBackup(check);
        // A failed save has already shown its own warning
        if (applied.saved) showNotice(single ? "importedOne" : "importedAll", vars, true);
      } catch (_) {
        showNotice("badData");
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
          showNotice("badLogo");
        }
      };
      reader.readAsDataURL(f);
    });
    document.getElementById("freeSampleBtn")?.addEventListener("click", downloadSampleAnnexVII);

    document.querySelector('.tab-btn[data-tab="tab-report"]')?.addEventListener("click", renderReportContext);
  }

  // Called by app.js once the language is applied: on load with a saved language and on every change.
  function refreshLanguage() {
    runReadinessWizard(false);
    renderEvidenceCenter();
    renderReportContext();
    renderNotice();
  }

  document.addEventListener("DOMContentLoaded", initV5);
})();
