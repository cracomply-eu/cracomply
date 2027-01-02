(() => {
  "use strict";

  const CHECKOUT_URL = "https://buy.polar.sh/polar_cl_HVaVOdWroJ53R4YvIbep2XioAocwDIyXGFNAI49lPSZ";
  const OSV_BATCH_URL = "https://api.osv.dev/v1/querybatch";
  const UPKEEP_URL = "https://api.deps.dev/v3/systems";
  const EPSS_URL = "https://api.first.org/data/v1/epss";
  const OSV_VULN_URL = "https://api.osv.dev/v1/vulns/";
  const CRA_FULL_DEADLINE = new Date("2027-12-11T00:00:00Z");
  const HISTORY_KEY = "cracomply_scan_history_v1";
  const LANG_KEY = "cracomply_lang_v1";
  const PRIVATE_NAMES_KEY = "cracomply_private_names_v1";

  let kevSet = new Set();
  let kevRecent = [];
  let kevMonth = "";
  let kevVersion = "";
  let previewRerender = null, previewRefreshing = false;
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
    const status = document.getElementById("scanStatus");
    if (status) {
      status.classList.toggle("is-busy", Boolean(show));
      if (!show) status.setAttribute("data-share", "");
    }
  }

  const PROGRESS_I18N = {
    en: {
      localRun: "Parsed {n} dependencies from {file}. Everything stays on this device: 0 external requests…",
      connRun: "Parsed {n} dependencies from {file}. Looking for known vulnerabilities…",
      connBatch: "Checked {x} of {y} packages…",
      connDetail: "Reading the details of the advisories: {x} of {y}…",
      connTargets: "Looking for the safest version to update to…",
      cancelled: "Scan cancelled safely. No results or history were saved.",
      staleProj: "Previous scan for {proj} was discarded because the active project or version changed.",
      switchedLocal: "Switched to Strictly Local mode during scan: pending network requests were cancelled and no further OSV.dev queries were sent.",
    },
    es: {
      localRun: "Analizadas {n} dependencias de {file}. Todo se queda en este equipo: 0 peticiones externas…",
      connRun: "Analizadas {n} dependencias de {file}. Buscando vulnerabilidades conocidas…",
      connBatch: "Comprobados {x} de {y} paquetes…",
      connDetail: "Leyendo el detalle de los avisos: {x} de {y}…",
      connTargets: "Buscando a qué versión conviene actualizar…",
      cancelled: "Escaneo cancelado de forma segura. No se guardaron resultados ni historial.",
      staleProj: "El escaneo anterior de {proj} se descartó porque cambió el producto o la versión activa.",
      switchedLocal: "Cambio a Modo solo local durante el escaneo: se cancelaron las peticiones pendientes y no se enviaron más consultas a OSV.dev.",
    },
    de: {
      localRun: "{n} Abhängigkeiten aus {file} gelesen. Alles bleibt auf diesem Gerät: 0 externe Anfragen…",
      connRun: "{n} Abhängigkeiten aus {file} gelesen. Bekannte Schwachstellen werden gesucht…",
      connBatch: "{x} von {y} Paketen geprüft…",
      connDetail: "Details der Meldungen werden gelesen: {x} von {y}…",
      connTargets: "Passende Version für die Aktualisierung wird gesucht…",
      cancelled: "Scan sicher abgebrochen. Keine Ergebnisse oder Verlaufsdaten gespeichert.",
      staleProj: "Vorheriger Scan für {proj} wurde verworfen, da Projekt oder Version geändert wurden.",
      switchedLocal: "Während des Scans in den Nur-Lokal-Modus gewechselt: offene Anfragen abgebrochen, keine weiteren OSV.dev-Aufrufe.",
    },
    fr: {
      localRun: "{n} dépendances analysées depuis {file}. Tout reste sur cet appareil : 0 requête externe…",
      connRun: "{n} dépendances analysées depuis {file}. Recherche des vulnérabilités connues…",
      connBatch: "{x} paquets vérifiés sur {y}…",
      connDetail: "Lecture du détail des avis : {x} sur {y}…",
      connTargets: "Recherche de la version à installer…",
      cancelled: "Analyse annulée proprement. Aucun résultat ni historique enregistré.",
      staleProj: "L'analyse précédente pour {proj} a été ignorée suite au changement de produit ou de version.",
      switchedLocal: "Passage en mode strictement local pendant l'analyse : requêtes en attente annulées, aucun autre appel OSV.dev envoyé.",
    },
    it: {
      localRun: "Analizzate {n} dipendenze da {file}. Tutto resta su questo dispositivo: 0 richieste esterne…",
      connRun: "Analizzate {n} dipendenze da {file}. Ricerca delle vulnerabilità note…",
      connBatch: "Controllati {x} pacchetti su {y}…",
      connDetail: "Lettura dei dettagli degli avvisi: {x} su {y}…",
      connTargets: "Ricerca della versione a cui aggiornare…",
      cancelled: "Scansione annullata in sicurezza. Nessun risultato o cronologia salvati.",
      staleProj: "La scansione precedente per {proj} è stata scartata per cambio prodotto o versione.",
      switchedLocal: "Passaggio a Modalità solo locale durante la scansione: richieste in sospeso annullate, nessun'altra chiamata OSV.dev.",
    },
    nl: {
      localRun: "{n} afhankelijkheden gelezen uit {file}. Alles blijft op dit apparaat: 0 externe verzoeken…",
      connRun: "{n} afhankelijkheden gelezen uit {file}. Bekende kwetsbaarheden worden gezocht…",
      connBatch: "{x} van {y} pakketten gecontroleerd…",
      connDetail: "Details van de meldingen worden gelezen: {x} van {y}…",
      connTargets: "Geschikte versie om naar bij te werken wordt gezocht…",
      cancelled: "Scan veilig geannuleerd. Geen resultaten of geschiedenis opgeslagen.",
      staleProj: "Vorige scan voor {proj} genegeerd omdat het actieve product of de versie is gewijzigd.",
      switchedLocal: "Tijdens scan overgeschakeld naar Alleen-lokaal: lopende verzoeken geannuleerd, geen verdere OSV.dev-aanvragen.",
    },
  };

  // Scanner messages and labels: [en, es, de, fr, it, nl].
  // Rows starting with w_ or e_ also recognise the English text stored in the scan data, so it can be shown translated.
  const UI_LANGS = ["en", "es", "de", "fr", "it", "nl"];
  const UI_TEXT = {
    waTitle: ["Your products", "Tus productos", "Ihre Produkte", "Vos produits", "I tuoi prodotti", "Uw producten"],
    waNew: ["Scan another product", "Escanear otro producto", "Weiteres Produkt scannen", "Analyser un autre produit", "Scansiona un altro prodotto", "Nog een product scannen"],
    waHot: ["Exploited since your last check: {n}", "Explotadas desde tu última comprobación: {n}", "Seit Ihrer letzten Prüfung ausgenutzt: {n}", "Exploitées depuis votre dernière vérification : {n}", "Sfruttate dal tuo ultimo controllo: {n}", "Misbruikt sinds uw laatste controle: {n}"],
    waQuiet: ["Nothing you saved has joined the exploited list. Catalogue of {date}.", "Nada de lo que guardaste ha entrado en la lista de explotadas. Catálogo del {date}.", "Nichts Gespeichertes ist auf die Liste der ausgenutzten Schwachstellen gekommen. Katalog vom {date}.", "Rien de ce que vous avez enregistré n'est entré dans la liste des failles exploitées. Catalogue du {date}.", "Nulla di ciò che hai salvato è entrato nell'elenco delle vulnerabilità sfruttate. Catalogo del {date}.", "Niets van wat u hebt opgeslagen staat nieuw op de lijst van uitgebuite kwetsbaarheden. Catalogus van {date}."],
    waNoList: ["The exploited list did not load, so your products have not been compared with it.", "La lista de explotadas no se ha cargado, así que tus productos no se han comparado con ella.", "Die Liste der ausgenutzten Schwachstellen wurde nicht geladen; Ihre Produkte wurden nicht damit abgeglichen.", "La liste des failles exploitées n'a pas été chargée : vos produits n'y ont pas été comparés.", "L'elenco delle vulnerabilità sfruttate non è stato caricato: i tuoi prodotti non sono stati confrontati.", "De lijst van uitgebuite kwetsbaarheden is niet geladen; uw producten zijn er niet mee vergeleken."],
    waMine: ["Exploited in your products", "Explotadas en tus productos", "In Ihren Produkten ausgenutzt", "Exploitées dans vos produits", "Sfruttate nei tuoi prodotti", "Misbruikt in uw producten"],
    waMore: ["Show {n} more", "Ver {n} más", "{n} weitere anzeigen", "Afficher {n} de plus", "Mostra altri {n}", "Nog {n} tonen"],
    waAlert: ["{id} in {p} is being exploited", "{id}, en {p}, se está explotando", "{id} in {p} wird ausgenutzt", "{id}, dans {p}, est exploitée", "{id}, in {p}, viene sfruttata", "{id} in {p} wordt misbruikt"],
    waAct: ["If it affects your product, you have 24 hours to give the first warning from the moment you know.", "Si afecta a tu producto, tienes 24 horas desde que lo sabes para dar el primer aviso.", "Betrifft sie Ihr Produkt, haben Sie ab Kenntnis 24 Stunden für die erste Meldung.", "Si elle touche votre produit, vous avez 24 heures pour la première alerte dès que vous le savez.", "Se riguarda il tuo prodotto, hai 24 ore da quando lo sai per dare il primo avviso.", "Raakt dit uw product, dan hebt u vanaf het moment dat u het weet 24 uur voor de eerste melding."],
    waClocks: ["See the deadlines", "Ver los plazos", "Fristen ansehen", "Voir les délais", "Vedi le scadenze", "Termijnen bekijken"],
    waAge: ["Checked {when}", "Comprobado {when}", "Geprüft {when}", "Vérifié {when}", "Controllato {when}", "Gecontroleerd {when}"],
    waOpen: ["Open advisories: {n}", "Avisos abiertos: {n}", "Offene Meldungen: {n}", "Avis ouverts : {n}", "Avvisi aperti: {n}", "Open meldingen: {n}"],
    waKnown: ["exploited: {n}", "explotados: {n}", "ausgenutzt: {n}", "exploités : {n}", "sfruttati: {n}", "misbruikt: {n}"],
    waSilent: ["The latest check got no answer", "La última comprobación no obtuvo respuesta", "Die letzte Prüfung blieb ohne Antwort", "La dernière vérification est restée sans réponse", "L'ultimo controllo non ha avuto risposta", "De laatste controle kreeg geen antwoord"],
    waNote: ["Saved only in this browser. To find newly published advisories, check again.", "Guardado solo en este navegador. Para ver avisos recién publicados, vuelve a comprobar.", "Nur in diesem Browser gespeichert. Für neu veröffentlichte Meldungen erneut prüfen.", "Enregistré uniquement dans ce navigateur. Pour voir les avis récents, vérifiez à nouveau.", "Salvato solo in questo browser. Per vedere gli avvisi appena pubblicati, ricontrolla.", "Alleen in deze browser opgeslagen. Controleer opnieuw om pas gepubliceerde meldingen te zien."],
    pageTitle: ["CRAComply — SBOM and vulnerability scanner for the EU Cyber Resilience Act", "CRAComply — Escáner de SBOM y vulnerabilidades para el Reglamento de Ciberresiliencia (CRA)", "CRAComply — SBOM- und Schwachstellen-Scanner für den EU Cyber Resilience Act", "CRAComply — Scanner de SBOM et de vulnérabilités pour le règlement européen sur la cyberrésilience (CRA)", "CRAComply — Scanner di SBOM e vulnerabilità per il Regolamento UE sulla cyberresilienza (CRA)", "CRAComply — SBOM- en kwetsbaarhedenscanner voor de EU Cyber Resilience Act"],
    proHead: ["Turn this scan into documentation", "Convierte este escaneo en documentación", "Machen Sie aus diesem Scan Ihre Dokumentation", "Transformez ce scan en documentation", "Trasforma questa scansione in documentazione", "Maak van deze scan documentatie"],
    proBody: ["The Pro Kit (€39, one-time payment per company) opens this diagnostic on your computer, without a connection, and prepares drafts of the Annex VII file and the Annex V declaration in Word, the tracking workbook in Excel and an OpenVEX file. You review and complete them.", "El Kit Pro (39\u00a0€, pago único por empresa) abre este diagnóstico en tu ordenador, sin conexión, y prepara borradores del expediente del Anexo VII y de la declaración del Anexo V en Word, el libro de seguimiento en Excel y un fichero OpenVEX. Tú los revisas y los completas.", "Das Pro Kit (39\u00a0€, Einmalzahlung pro Unternehmen) öffnet diese Diagnose auf Ihrem Rechner, ohne Verbindung, und erstellt Entwürfe der Unterlagen nach Anhang VII und der Erklärung nach Anhang V in Word, die Arbeitsmappe zur Nachverfolgung in Excel und eine OpenVEX-Datei. Sie prüfen und ergänzen sie.", "Le Kit Pro (39\u00a0€, paiement unique par entreprise) ouvre ce diagnostic sur votre ordinateur, sans connexion, et prépare des brouillons du dossier de l'annexe VII et de la déclaration de l'annexe V dans Word, le classeur de suivi dans Excel et un fichier OpenVEX. Vous les relisez et les complétez.", "Il Kit Pro (39\u00a0€, pagamento unico per azienda) apre questa diagnosi sul tuo computer, senza connessione, e prepara le bozze del fascicolo dell'Allegato VII e della dichiarazione dell'Allegato V in Word, il foglio di monitoraggio in Excel e un file OpenVEX. Tu le rivedi e le completi.", "De Pro Kit (€ 39, eenmalige betaling per bedrijf) opent deze diagnose op uw computer, zonder verbinding, en maakt concepten van het dossier volgens bijlage VII en de verklaring volgens bijlage V in Word, de opvolgmap in Excel en een OpenVEX-bestand. U controleert en vult ze aan."],
    proBtn: ["See what the Pro Kit includes", "Ver qué incluye el Kit Pro", "Inhalt des Pro Kits ansehen", "Voir le contenu du Kit Pro", "Vedi cosa include il Kit Pro", "Bekijk wat de Pro Kit bevat"],
    sumTitle: ["dependency check summary", "resumen de la revisión de dependencias", "Zusammenfassung der Abhängigkeitsprüfung", "résumé de la vérification des dépendances", "riepilogo della verifica delle dipendenze", "samenvatting van de afhankelijkheidscontrole"],
    sumDate: ["Date", "Fecha", "Datum", "Date", "Data", "Datum"],
    sumFile: ["File", "Archivo", "Datei", "Fichier", "File", "Bestand"],
    sumDeps: ["Dependencies", "Dependencias", "Abhängigkeiten", "Dépendances", "Dipendenze", "Afhankelijkheden"],
    sumCov: ["{e} of {t} checked", "{e} de {t} comprobadas", "{e} von {t} geprüft", "{e} vérifiées sur {t}", "{e} verificate su {t}", "{e} van {t} gecontroleerd"],
    sumAdv: ["Advisories", "Avisos de vulnerabilidad", "Schwachstellenhinweise", "Avis de vulnérabilité", "Avvisi di vulnerabilità", "Kwetsbaarheidsmeldingen"],
    sumKev: ["In CISA KEV", "En CISA KEV", "In CISA KEV", "Dans CISA KEV", "In CISA KEV", "In CISA KEV"],
    sumNo: ["not checked", "sin comprobar", "nicht geprüft", "non vérifié", "non verificato", "niet gecontroleerd"],
    sumFirst: ["Update first", "Actualizar primero", "Zuerst aktualisieren", "À mettre à jour d'abord", "Da aggiornare per prime", "Eerst bijwerken"],
    noDeps: ["No pinned dependencies found in {file}. Supported files: {formats}.", "No se han encontrado dependencias con versión exacta en {file}. Archivos compatibles: {formats}.", "Keine Abhängigkeiten mit exakter Version in {file} gefunden. Unterstützte Dateien: {formats}.", "Aucune dépendance avec version exacte trouvée dans {file}. Fichiers pris en charge : {formats}.", "Nessuna dipendenza con versione esatta trovata in {file}. File supportati: {formats}.", "Geen afhankelijkheden met een exacte versie gevonden in {file}. Ondersteunde bestanden: {formats}."],
    notReadZip: ["{file} is a compressed file and the scanner does not open those. Extract it and press “Choose folder”: it finds the package lists itself.", "{file} es un archivo comprimido y el escáner no los abre. Extráelo y pulsa «Elegir carpeta»: él mismo encuentra las listas de paquetes.", "{file} ist eine komprimierte Datei; solche öffnet der Scanner nicht. Entpacken Sie sie und klicken Sie auf „Ordner wählen“: Die Paketlisten findet er selbst.", "{file} est un fichier compressé, que le scanner n'ouvre pas. Extrayez-le et cliquez sur « Choisir un dossier » : il trouve lui-même les listes de paquets.", "{file} è un file compresso e lo scanner non li apre. Estrailo e premi “Scegli cartella”: trova da solo gli elenchi dei pacchetti.", "{file} is een gecomprimeerd bestand en die opent de scanner niet. Pak het uit en klik op “Map kiezen”: hij vindt de pakketlijsten zelf."],
    notRead: ["The scanner cannot read {file}: it is not one of the files it knows. It reads: {formats}.", "El escáner no puede leer {file}: no es ninguno de los archivos que conoce. Lee: {formats}.", "Der Scanner kann {file} nicht lesen: Dieser Dateityp ist ihm nicht bekannt. Er liest: {formats}.", "Le scanner ne peut pas lire {file} : ce n'est pas un fichier qu'il connaît. Il lit : {formats}.", "Lo scanner non può leggere {file}: non è uno dei file che conosce. Legge: {formats}.", "De scanner kan {file} niet lezen: het is geen bestand dat hij kent. Hij leest: {formats}."],
    noPackages: ["{file} was read, but it does not list any software packages, so there is nothing to check.", "Se ha leído {file}, pero no trae ningún paquete de software, así que no hay nada que comprobar.", "{file} wurde gelesen, enthält aber keine Softwarepakete. Es gibt also nichts zu prüfen.", "{file} a été lu, mais ne contient aucun paquet logiciel : il n’y a rien à vérifier.", "{file} è stato letto, ma non elenca pacchetti software: non c’è nulla da controllare.", "{file} is gelezen, maar bevat geen softwarepakketten. Er valt dus niets te controleren."],
    chTitle: ["Changes since the scan of {date}", "Cambios desde el escaneo del {date}", "Änderungen seit dem Scan vom {date}", "Changements depuis le scan du {date}", "Cambiamenti dalla scansione del {date}", "Wijzigingen sinds de scan van {date}"],
    chNone: ["No new advisories. Still open from before: {n}.", "No hay avisos nuevos. Siguen abiertos de antes: {n}.", "Keine neuen Meldungen. Weiterhin offen: {n}.", "Aucun nouvel avis. Toujours ouverts : {n}.", "Nessun avviso nuovo. Ancora aperti: {n}.", "Geen nieuwe meldingen. Nog open van eerder: {n}."],
    chNoneZero: ["No new advisories and none left open.", "No hay avisos nuevos ni queda ninguno abierto.", "Keine neuen und keine offenen Meldungen.", "Aucun nouvel avis et aucun avis ouvert.", "Nessun avviso nuovo e nessuno aperto.", "Geen nieuwe en geen openstaande meldingen."],
    chCounts: ["New: {a}. Gone: {g}. Still open from before: {n}.", "Nuevos: {a}. Ya no aparecen: {g}. Siguen abiertos de antes: {n}.", "Neu: {a}. Nicht mehr vorhanden: {g}. Weiterhin offen: {n}.", "Nouveaux : {a}. Disparus : {g}. Toujours ouverts : {n}.", "Nuovi: {a}. Non più presenti: {g}. Ancora aperti: {n}.", "Nieuw: {a}. Verdwenen: {g}. Nog open van eerder: {n}."],
    chExploited: ["Already open, now known to be exploited", "Ya estaban abiertos y ahora consta que se explotan", "Bereits offen, jetzt nachweislich ausgenutzt", "Déjà ouverts, désormais exploités", "Già aperti, ora risultano sfruttati", "Al open, nu bekend als misbruikt"],
    chPublished: ["New advisories for packages you already had", "Avisos nuevos de paquetes que ya tenías", "Neue Meldungen zu Paketen, die Sie bereits hatten", "Nouveaux avis pour des paquets que vous aviez déjà", "Nuovi avvisi per pacchetti che avevi già", "Nieuwe meldingen voor pakketten die u al had"],
    chIntroduced: ["Come with a new package or version", "Llegan con un paquete o una versión nuevos", "Durch ein neues Paket oder eine neue Version hinzugekommen", "Arrivés avec un nouveau paquet ou une nouvelle version", "Arrivati con un nuovo pacchetto o una nuova versione", "Meegekomen met een nieuw pakket of een nieuwe versie"],
    chFirst: ["In packages that were not checked last time", "En paquetes que la otra vez no se comprobaron", "In Paketen, die letztes Mal nicht geprüft wurden", "Dans des paquets non vérifiés la dernière fois", "In pacchetti non controllati l'altra volta", "In pakketten die de vorige keer niet zijn gecontroleerd"],
    chResolved: ["Gone after updating or removing the package", "Ya no aparecen: el paquete se actualizó o se quitó", "Weg, weil das Paket aktualisiert oder entfernt wurde", "Disparus : le paquet a été mis à jour ou retiré", "Non più presenti: il pacchetto è stato aggiornato o rimosso", "Verdwenen doordat het pakket is bijgewerkt of verwijderd"],
    chWithdrawn: ["No longer listed by OSV.dev for that version", "OSV.dev ya no los asocia a esa versión", "Von OSV.dev für diese Version nicht mehr aufgeführt", "Plus associés à cette version par OSV.dev", "OSV.dev non li associa più a quella versione", "Door OSV.dev niet meer vermeld voor die versie"],
    chUnknown: ["Not checked this time, so they may still apply", "Esta vez no se comprobaron: pueden seguir afectándote", "Dieses Mal nicht geprüft, können also weiterhin zutreffen", "Non vérifiés cette fois : ils peuvent encore vous concerner", "Non controllati questa volta: potrebbero riguardarti ancora", "Deze keer niet gecontroleerd en mogelijk nog van toepassing"],
    chMore: ["and {n} more in the table", "y {n} más en la tabla", "und {n} weitere in der Tabelle", "et {n} de plus dans le tableau", "e altri {n} nella tabella", "en nog {n} in de tabel"],
    chCannot: ["The check did not finish, so it cannot be compared with the scan of {date}. That scan is kept as the reference.", "La comprobación no terminó, así que no se puede comparar con el escaneo del {date}. Ese escaneo se conserva como referencia.", "Die Prüfung wurde nicht abgeschlossen und kann daher nicht mit dem Scan vom {date} verglichen werden. Dieser Scan bleibt die Referenz.", "La vérification n'a pas abouti : comparaison impossible avec le scan du {date}. Ce scan reste la référence.", "Il controllo non è terminato, quindi non si può confrontare con la scansione del {date}. Quella scansione resta il riferimento.", "De controle is niet voltooid en kan dus niet worden vergeleken met de scan van {date}. Die scan blijft de referentie."],
    fixRemove: ["Malicious: remove it", "Malicioso: quítalo", "Schadpaket: entfernen", "Malveillant : à retirer", "Malevolo: rimuovilo", "Kwaadaardig: verwijderen"],
    slHead: ["Out of support: {x}", "Sin soporte: {x}", "Ohne Support: {x}", "Sans support : {x}", "Senza supporto: {x}", "Zonder ondersteuning: {x}"],
    slHeadSoon: ["Support ending within a year: {x}", "El soporte acaba en menos de un año: {x}", "Support endet innerhalb eines Jahres: {x}", "Support terminé dans moins d’un an : {x}", "Supporto in scadenza entro un anno: {x}", "Ondersteuning stopt binnen een jaar: {x}"],
    slEnded: ["No support since {d}", "Sin soporte desde el {d}", "Kein Support seit {d}", "Sans support depuis le {d}", "Senza supporto dal {d}", "Geen ondersteuning sinds {d}"],
    slOld: ["No longer supported", "Ya no tiene soporte", "Wird nicht mehr unterstützt", "N’est plus pris en charge", "Non è più supportato", "Wordt niet meer ondersteund"],
    slSoon: ["Support ends on {d}", "El soporte acaba el {d}", "Support endet am {d}", "Le support prend fin le {d}", "Il supporto finisce il {d}", "Ondersteuning stopt op {d}"],
    slUse: ["Newer versions with support: {x}", "Versiones más nuevas con soporte: {x}", "Neuere Versionen mit Support: {x}", "Versions plus récentes avec support : {x}", "Versioni più recenti con supporto: {x}", "Nieuwere versies met ondersteuning: {x}"],
    slUntil: ["{v} (until {d})", "{v} (hasta el {d})", "{v} (bis {d})", "{v} (jusqu’au {d})", "{v} (fino al {d})", "{v} (tot {d})"],
    slWhy: ["Without support, new flaws may stay unfixed even if no advisory shows up today. Plan the upgrade, or ask a supplier about extended support.", "Sin soporte, los fallos nuevos pueden quedarse sin corregir aunque hoy no salga ningún aviso. Planifica la actualización o pregunta a un proveedor por soporte ampliado.", "Ohne Support können neue Lücken offen bleiben, auch wenn heute keine Meldung erscheint. Planen Sie das Upgrade oder fragen Sie einen Anbieter nach erweitertem Support.", "Sans support, de nouvelles failles peuvent rester sans correctif, même si aucun avis n’apparaît aujourd’hui. Planifiez la mise à niveau ou demandez un support étendu à un fournisseur.", "Senza supporto, le nuove falle possono restare aperte anche se oggi non compare alcun avviso. Pianifica l’aggiornamento o chiedi a un fornitore un supporto esteso.", "Zonder ondersteuning kunnen nieuwe lekken open blijven, ook als er vandaag geen melding is. Plan de upgrade of vraag een leverancier naar verlengde ondersteuning."],
    slRead: ["Free support dates read on {d} from the projects’ own pages and endoflife.date. Checked in your browser for {x}.", "Fechas del soporte gratuito leídas el {d} en las páginas de cada proyecto y en endoflife.date. Se comprueba en tu navegador para {x}.", "Daten des kostenlosen Supports, gelesen am {d} auf den Seiten der Projekte und auf endoflife.date. Geprüft in Ihrem Browser für {x}.", "Dates du support gratuit relevées le {d} sur les pages des projets et sur endoflife.date. Vérification dans votre navigateur pour {x}.", "Date del supporto gratuito lette il {d} sulle pagine dei progetti e su endoflife.date. Il controllo avviene nel tuo browser per {x}.", "Datums van de gratis ondersteuning, gelezen op {d} op de pagina’s van de projecten en op endoflife.date. Gecontroleerd in uw browser voor {x}."],
    upAsk: ["Are your packages still maintained?", "¿Siguen mantenidos tus paquetes?", "Werden Ihre Pakete noch gepflegt?", "Vos paquets sont-ils encore maintenus ?", "I tuoi pacchetti sono ancora mantenuti?", "Worden uw pakketten nog onderhouden?"],
    upHead: ["Package maintenance: {x}", "Mantenimiento de los paquetes: {x}", "Pflege der Pakete: {x}", "Maintenance des paquets : {x}", "Manutenzione dei pacchetti: {x}", "Onderhoud van de pakketten: {x}"],
    upWhy: ["A retired package gets no more fixes. Checking your components is part of the manufacturer's due diligence (Article 13(5)).", "Un paquete retirado ya no recibe correcciones. Comprobar tus componentes forma parte de la diligencia debida del fabricante (artículo 13.5).", "Ein aufgegebenes Paket erhält keine Korrekturen mehr. Die Prüfung der Komponenten gehört zur Sorgfaltspflicht des Herstellers (Artikel 13 Absatz 5).", "Un paquet retiré ne reçoit plus de correctifs. Vérifier vos composants fait partie de la diligence raisonnable du fabricant (article 13, paragraphe 5).", "Un pacchetto ritirato non riceve più correzioni. Controllare i componenti fa parte della dovuta diligenza del fabbricante (articolo 13, paragrafo 5).", "Een teruggetrokken pakket krijgt geen correcties meer. Uw componenten controleren hoort bij de zorgvuldigheid van de fabrikant (artikel 13, lid 5)."],
    upGo: ["Check {n} packages", "Comprobar {n} paquetes", "{n} Pakete prüfen", "Vérifier {n} paquets", "Controlla {n} pacchetti", "{n} pakketten controleren"],
    upNext: ["Check {n} more", "Comprobar {n} más", "{n} weitere prüfen", "En vérifier {n} de plus", "Controllane altri {n}", "Nog {n} controleren"],
    upBusy: ["Checking {i} of {n}…", "Comprobando {i} de {n}…", "{i} von {n} werden geprüft…", "Vérification de {i} sur {n}…", "Controllo di {i} su {n}…", "{i} van {n} gecontroleerd…"],
    upSends: ["Only the package names go to api.deps.dev (Google), and only when you press the button. Private packages are left out.", "Solo se envían los nombres de los paquetes a api.deps.dev (Google), y solo al pulsar el botón. Los paquetes privados se quedan fuera.", "Nur die Paketnamen gehen an api.deps.dev (Google), und nur wenn Sie die Schaltfläche drücken. Private Pakete werden ausgelassen.", "Seuls les noms des paquets sont envoyés à api.deps.dev (Google), et seulement quand vous appuyez sur le bouton. Les paquets privés sont exclus.", "Solo i nomi dei pacchetti vengono inviati ad api.deps.dev (Google), e solo quando premi il pulsante. I pacchetti privati restano esclusi.", "Alleen de pakketnamen gaan naar api.deps.dev (Google), en alleen als u op de knop drukt. Privépakketten blijven buiten beschouwing."],
    wdHead: ["{n} components are marked as abandoned in your own files", "{n} componentes figuran como abandonados en tus propios archivos", "{n} Komponenten sind in Ihren eigenen Dateien als aufgegeben markiert", "{n} composants sont signalés comme abandonnés dans vos propres fichiers", "{n} componenti risultano abbandonati nei tuoi stessi file", "{n} componenten staan in uw eigen bestanden als verlaten gemarkeerd"],
    wdOne: ["{x} is marked as abandoned in your own files", "{x} figura como abandonado en tus propios archivos", "{x} ist in Ihren eigenen Dateien als aufgegeben markiert", "{x} est signalé comme abandonné dans vos propres fichiers", "{x} risulta abbandonato nei tuoi stessi file", "{x} staat in uw eigen bestanden als verlaten gemarkeerd"],
    wdWhy: ["Your package manager wrote this down when it installed them, so nothing was sent to find out. It does not mean there is a known flaw: look for a newer version or a replacement.", "Lo anotó tu gestor de paquetes al instalarlos, así que no se ha enviado nada para saberlo. No quiere decir que tengan un fallo conocido: busca una versión más nueva o un sustituto.", "Ihr Paketmanager hat das bei der Installation vermerkt, es wurde dafür nichts gesendet. Eine bekannte Schwachstelle bedeutet das nicht: Suchen Sie eine neuere Version oder einen Ersatz.", "Votre gestionnaire de paquets l'a noté à l'installation\u00a0: rien n'a été envoyé pour le savoir. Cela ne signifie pas qu'une faille est connue\u00a0: cherchez une version plus récente ou un remplaçant.", "Lo ha annotato il tuo gestore di pacchetti durante l'installazione: non è stato inviato nulla per saperlo. Non significa che ci sia una falla nota: cerca una versione più recente o un sostituto.", "Uw pakketbeheerder noteerde dit bij de installatie, er is niets voor verstuurd. Het betekent niet dat er een bekend lek is: zoek een nieuwere versie of een vervanger."],
    wdUse: ["Suggested replacement: {x}", "Sustituto propuesto: {x}", "Vorgeschlagener Ersatz: {x}", "Remplaçant proposé\u00a0: {x}", "Sostituto proposto: {x}", "Voorgestelde vervanger: {x}"],
    wdFrom: ["Brought in by {x}", "Lo trae {x}", "Mitgebracht von {x}", "Apporté par {x}", "Portato da {x}", "Meegebracht door {x}"],
    upLocal: ["Not available in Strictly Local mode: it needs an outside service.", "No disponible en el modo solo local: necesita un servicio externo.", "Im Nur-Lokal-Modus nicht verfügbar: Dafür ist ein externer Dienst nötig.", "Indisponible en mode strictement local : il faut un service externe.", "Non disponibile in modalità solo locale: serve un servizio esterno.", "Niet beschikbaar in Alleen-lokaal: hiervoor is een externe dienst nodig."],
    up_retired: ["{n} retired by their authors", "{n} retirados por sus autores", "{n} von den Autoren aufgegeben", "{n} retirés par leurs auteurs", "{n} ritirati dagli autori", "{n} teruggetrokken door de makers"],
    up_version: ["{n} in a withdrawn version", "{n} en una versión retirada", "{n} in einer zurückgezogenen Version", "{n} dans une version retirée", "{n} in una versione ritirata", "{n} in een ingetrokken versie"],
    up_quiet: ["{n} with nothing new for over 2 years", "{n} sin novedades en más de 2 años", "{n} seit über 2 Jahren ohne neue Version", "{n} sans nouveauté depuis plus de 2 ans", "{n} senza novità da oltre 2 anni", "{n} al meer dan 2 jaar zonder nieuwe versie"],
    up_active: ["{n} active", "{n} activos", "{n} aktiv", "{n} actifs", "{n} attivi", "{n} actief"],
    up_unknown: ["{n} without data", "{n} sin datos", "{n} ohne Daten", "{n} sans données", "{n} senza dati", "{n} zonder gegevens"],
    upTagRetired: ["Retired: look for a replacement", "Retirado: busca un sustituto", "Aufgegeben: Suchen Sie einen Ersatz", "Retiré : cherchez un remplaçant", "Ritirato: cerca un sostituto", "Teruggetrokken: zoek een vervanger"],
    upTagVersion: ["Your version was withdrawn; the current one is {v}", "Tu versión fue retirada; la actual es la {v}", "Ihre Version wurde zurückgezogen; aktuell ist {v}", "Votre version a été retirée ; l'actuelle est la {v}", "La tua versione è stata ritirata; quella attuale è la {v}", "Uw versie is ingetrokken; de huidige is {v}"],
    lkHead: ["Names to check: {n}", "Nombres por comprobar: {n}", "Zu prüfende Namen: {n}", "Noms à vérifier : {n}", "Nomi da controllare: {n}", "Te controleren namen: {n}"],
    lkWhy: ["They differ very little from a well-known package. Some malicious packages do that on purpose, counting on a typing mistake, but others are simply called something similar.", "Se diferencian muy poco de un paquete muy conocido. Algunos paquetes maliciosos lo hacen a propósito, esperando un error al teclear; otros solo se llaman parecido.", "Sie unterscheiden sich kaum von einem bekannten Paket. Manche Schadpakete setzen so auf Tippfehler, andere heißen einfach nur ähnlich.", "Ils diffèrent très peu d'un paquet connu. Certains paquets malveillants misent ainsi sur une faute de frappe, d'autres portent simplement un nom proche.", "Sono quasi identici a un pacchetto molto noto. Alcuni pacchetti malevoli lo fanno apposta, contando su un errore di battitura; altri hanno solo un nome simile.", "Ze lijken sterk op een bekend pakket. Sommige kwaadaardige pakketten rekenen zo op een typefout, andere heten gewoon bijna hetzelfde."],
    lkYours: ["In your file", "En tu archivo", "In Ihrer Datei", "Dans votre fichier", "Nel tuo file", "In uw bestand"],
    lkKnown: ["Well known", "Muy conocido", "Bekannt", "Connu", "Molto noto", "Bekend"],
    lkVia: ["Brought in by {p}", "Llega por {p}", "Kommt über {p}", "Arrive par {p}", "Arriva da {p}", "Komt binnen via {p}"],
    lkOpen: ["Open {p} on {r}", "Abrir {p} en {r}", "{p} auf {r} öffnen", "Ouvrir {p} sur {r}", "Apri {p} su {r}", "{p} openen op {r}"],
    lkTip: ["Look at who publishes it and since when. If it is not the one you wanted, remove it and check the computers where it was installed.", "Mira quién lo publica y desde cuándo. Si no es el que querías, quítalo y revisa los equipos donde se instaló.", "Sehen Sie nach, wer es veröffentlicht und seit wann. Ist es nicht das gewünschte Paket, entfernen Sie es und prüfen Sie die Rechner, auf denen es installiert wurde.", "Regardez qui le publie et depuis quand. Si ce n'est pas celui que vous vouliez, retirez-le et vérifiez les ordinateurs où il a été installé.", "Guarda chi lo pubblica e da quando. Se non è quello che volevi, rimuovilo e controlla i computer su cui è stato installato.", "Kijk wie het publiceert en sinds wanneer. Is het niet het pakket dat u wilde, verwijder het dan en controleer de computers waarop het is geïnstalleerd."],
    pubAgo: ["Published {ago}", "Publicado {ago}", "Veröffentlicht {ago}", "Publié {ago}", "Pubblicato {ago}", "{ago} gepubliceerd"],
    pubOldest: ["The oldest open advisory is for {p} and was published {ago}.", "El aviso abierto más antiguo es de {p} y se publicó {ago}.", "Die älteste offene Meldung betrifft {p} und wurde {ago} veröffentlicht.", "L'avis ouvert le plus ancien concerne {p} et a été publié {ago}.", "L'avviso aperto più vecchio riguarda {p} ed è stato pubblicato {ago}.", "De oudste open melding gaat over {p} en is {ago} gepubliceerd."],
    cnCopy: ["Copy a notice for customers", "Copiar aviso para clientes", "Kundenhinweis kopieren", "Copier un avis pour les clients", "Copia un avviso per i clienti", "Klantbericht kopiëren"],
    mqCopy: ["Copy questions for the maintainer", "Copiar preguntas para quien lo mantiene", "Fragen an den Anbieter kopieren", "Copier les questions pour le mainteneur", "Copia le domande per chi lo mantiene", "Vragen voor de beheerder kopiëren"],
    mqDone: ["Copied. Send it through the channel the project or supplier indicates.", "Copiado. Envíalo por el canal que indique el proyecto o el proveedor.", "Kopiert. Senden Sie es über den Kanal, den das Projekt oder der Lieferant angibt.", "Copié. Envoyez-le par le canal indiqué par le projet ou le fournisseur.", "Copiato. Invialo tramite il canale indicato dal progetto o dal fornitore.", "Gekopieerd. Verstuur het via het kanaal dat het project of de leverancier aangeeft."],
    mqTitle: ["{p} {v}: questions about vulnerabilities without a fix", "{p} {v}: preguntas sobre vulnerabilidades sin arreglo", "{p} {v}: Fragen zu Schwachstellen ohne Korrektur", "{p} {v} : questions sur des vulnérabilités sans correctif", "{p} {v}: domande su vulnerabilità senza correzione", "{p} {v}: vragen over kwetsbaarheden zonder oplossing"],
    mqHi: ["Hello,\n\nOur product includes {p} {v}. These public advisories list that version as affected, and we found no fixed version:", "Hola:\n\nNuestro producto incluye {p} {v}. Estos avisos públicos dan esa versión por afectada y no hemos encontrado ninguna versión corregida:", "Guten Tag,\n\nunser Produkt enthält {p} {v}. Diese öffentlichen Meldungen nennen die Version als betroffen, und wir haben keine korrigierte Version gefunden:", "Bonjour,\n\nNotre produit contient {p} {v}. Ces avis publics indiquent que cette version est affectée, et nous n'avons trouvé aucune version corrigée :", "Buongiorno,\n\nil nostro prodotto include {p} {v}. Questi avvisi pubblici indicano quella versione come interessata e non abbiamo trovato una versione corretta:", "Goedendag,\n\nOns product bevat {p} {v}. Deze openbare meldingen noemen die versie als getroffen en we hebben geen gecorrigeerde versie gevonden:"],
    mqKev: ["CISA lists these as already exploited: {l}.", "CISA los da por explotados en ataques reales: {l}.", "Laut CISA werden diese bereits ausgenutzt: {l}.", "Selon la CISA, ceux-ci sont déjà exploités : {l}.", "Secondo CISA questi sono già sfruttati: {l}.", "Volgens CISA worden deze al misbruikt: {l}."],
    mqAsk: ["Could you tell us:\n1. Does each one affect this version? If not, why not?\n2. Are you preparing a fix, and when do you expect it?\n3. How can the risk be reduced until then?\n4. Until when will this version receive security fixes?\n\nIf you publish a VEX file (OpenVEX, CSAF or CycloneDX), please send it to us.\n\nThank you.\n[Name, company]", "Nos ayudaría saber:\n1. ¿Afecta cada uno a esta versión? Si no, ¿por qué?\n2. ¿Estáis preparando un arreglo y para cuándo lo esperáis?\n3. ¿Cómo se puede reducir el riesgo mientras tanto?\n4. ¿Hasta cuándo recibirá esta versión arreglos de seguridad?\n\nSi publicáis un archivo VEX (OpenVEX, CSAF o CycloneDX), enviádnoslo.\n\nGracias.\n[Nombre, empresa]", "Können Sie uns sagen:\n1. Betrifft jede davon diese Version? Falls nicht, warum?\n2. Arbeiten Sie an einer Korrektur, und wann erwarten Sie sie?\n3. Wie lässt sich das Risiko bis dahin verringern?\n4. Bis wann erhält diese Version Sicherheitskorrekturen?\n\nFalls Sie eine VEX-Datei veröffentlichen (OpenVEX, CSAF oder CycloneDX), senden Sie sie uns bitte.\n\nVielen Dank.\n[Name, Unternehmen]", "Pourriez-vous nous dire :\n1. Chacun affecte-t-il cette version ? Sinon, pourquoi ?\n2. Préparez-vous un correctif, et pour quand ?\n3. Comment réduire le risque d'ici là ?\n4. Jusqu'à quand cette version recevra-t-elle des correctifs de sécurité ?\n\nSi vous publiez un fichier VEX (OpenVEX, CSAF ou CycloneDX), merci de nous l'envoyer.\n\nMerci.\n[Nom, entreprise]", "Potete dirci:\n1. Ognuno interessa questa versione? Se no, perché?\n2. State preparando una correzione, e per quando?\n3. Come si può ridurre il rischio nel frattempo?\n4. Fino a quando questa versione riceverà correzioni di sicurezza?\n\nSe pubblicate un file VEX (OpenVEX, CSAF o CycloneDX), inviatecelo.\n\nGrazie.\n[Nome, azienda]", "Kunt u ons laten weten:\n1. Treft elk daarvan deze versie? Zo niet, waarom?\n2. Werkt u aan een oplossing, en wanneer verwacht u die?\n3. Hoe kunnen we het risico tot die tijd beperken?\n4. Tot wanneer krijgt deze versie beveiligingsupdates?\n\nPubliceert u een VEX-bestand (OpenVEX, CSAF of CycloneDX), stuur het ons dan.\n\nDank u.\n[Naam, bedrijf]"],
    cnDone: ["Copied. Check that it affects your product and fill in the parts in [brackets].", "Copiado. Comprueba que afecta a tu producto y completa lo que va entre [corchetes].", "Kopiert. Prüfen Sie, ob Ihr Produkt betroffen ist, und füllen Sie die Teile in [Klammern] aus.", "Copié. Vérifiez que votre produit est concerné et complétez les parties entre [crochets].", "Copiato. Controlla che riguardi il tuo prodotto e completa le parti tra [parentesi].", "Gekopieerd. Controleer of uw product geraakt wordt en vul de delen tussen [haakjes] in."],
    cnTitle: ["Security notice: {p}", "Aviso de seguridad: {p}", "Sicherheitshinweis: {p}", "Avis de sécurité\u00a0: {p}", "Avviso di sicurezza: {p}", "Beveiligingsbericht: {p}"],
    cnProduct: ["[product name]", "[nombre del producto]", "[Produktname]", "[nom du produit]", "[nome del prodotto]", "[productnaam]"],
    cnVers: ["Affected versions: {v}", "Versiones afectadas: {v}", "Betroffene Versionen: {v}", "Versions concernées\u00a0: {v}", "Versioni interessate: {v}", "Getroffen versies: {v}"],
    cnVersAsk: ["[all affected versions]", "[todas las versiones afectadas]", "[alle betroffenen Versionen]", "[toutes les versions concernées]", "[tutte le versioni interessate]", "[alle getroffen versies]"],
    cnVersMore: ["[and any other affected version]", "[y las demás versiones afectadas]", "[und alle weiteren betroffenen Versionen]", "[et les autres versions concernées]", "[e le altre versioni interessate]", "[en de andere getroffen versies]"],
    cnWhatH: ["What can happen", "Qué puede pasar", "Was passieren kann", "Ce qui peut arriver", "Che cosa può succedere", "Wat er kan gebeuren"],
    cnWhat: ["[In one or two sentences: what someone could do, and which data or functions it touches. Leave out details that would help an attacker.]", "[En una o dos frases: qué podría hacer alguien y a qué datos o funciones afecta. No des detalles que ayuden a un atacante.]", "[In ein oder zwei Sätzen: was jemand tun könnte und welche Daten oder Funktionen betroffen sind. Lassen Sie weg, was Angreifern hilft.]", "[En une ou deux phrases\u00a0: ce que quelqu'un pourrait faire, et quelles données ou fonctions sont touchées. Omettez ce qui aiderait un attaquant.]", "[In una o due frasi: che cosa potrebbe fare qualcuno e quali dati o funzioni riguarda. Ometti i dettagli utili a un attaccante.]", "[In één of twee zinnen: wat iemand zou kunnen doen en welke gegevens of functies het raakt. Laat weg wat een aanvaller helpt.]"],
    cnBad: ["One of the components we use has been reported as malicious.", "Un componente que usamos ha sido señalado como malicioso.", "Eine von uns verwendete Komponente wurde als bösartig gemeldet.", "Un composant que nous utilisons a été signalé comme malveillant.", "Un componente che usiamo è stato segnalato come dannoso.", "Een onderdeel dat wij gebruiken is als kwaadaardig gemeld."],
    cnSevH: ["How serious it is", "Cómo de grave es", "Wie schwerwiegend es ist", "Quelle est la gravité", "Quanto è grave", "Hoe ernstig het is"],
    cnSev: ["Severity in the public advisories:", "Gravedad según los avisos públicos:", "Schweregrad laut den öffentlichen Meldungen:", "Gravité selon les avis publics\u00a0:", "Gravità secondo gli avvisi pubblici:", "Ernst volgens de openbare meldingen:"],
    cnKev: ["Attacks using {l} are known (CISA KEV list).", "Se conocen ataques que usan {l} (lista CISA KEV).", "Angriffe über {l} sind bekannt (CISA-KEV-Liste).", "Des attaques utilisant {l} sont connues (liste CISA KEV).", "Sono noti attacchi che usano {l} (elenco CISA KEV).", "Er zijn aanvallen bekend via {l} (CISA KEV-lijst)."],
    cnDoH: ["What to do now", "Qué hacer ahora", "Was jetzt zu tun ist", "Que faire maintenant", "Che cosa fare adesso", "Wat u nu moet doen"],
    cnUp: ["Update {p} to version [version that includes the fix] before [date].", "Actualiza {p} a la versión [versión con la corrección] antes del [fecha].", "Aktualisieren Sie {p} bis zum [Datum] auf Version [Version mit der Korrektur].", "Mettez à jour {p} vers la version [version corrigée] avant le [date].", "Aggiorna {p} alla versione [versione corretta] entro il [data].", "Werk {p} vóór [datum] bij naar versie [versie met de oplossing]."],
    cnWait: ["There is no update yet. Until then: [temporary measure]. Next news: [date].", "Aún no hay actualización. Hasta entonces: [medida provisional]. Próximas noticias: [fecha].", "Es gibt noch kein Update. Bis dahin: [vorläufige Maßnahme]. Nächste Information: [Datum].", "Il n'y a pas encore de mise à jour. D'ici là\u00a0: [mesure provisoire]. Prochaines nouvelles\u00a0: [date].", "Non c'è ancora un aggiornamento. Fino ad allora: [misura provvisoria]. Prossime notizie: [data].", "Er is nog geen update. Tot die tijd: [tijdelijke maatregel]. Volgend bericht: [datum]."],
    cnAskH: ["Questions", "Dudas", "Fragen", "Questions", "Domande", "Vragen"],
    cnAsk: ["Write to [security contact].", "Escribe a [contacto de seguridad].", "Schreiben Sie an [Sicherheitskontakt].", "Écrivez à [contact sécurité].", "Scrivi a [contatto per la sicurezza].", "Schrijf naar [contactpunt voor beveiliging]."],
    cnSign: ["[Company], [date]", "[Empresa], [fecha]", "[Unternehmen], [Datum]", "[Entreprise], [date]", "[Azienda], [data]", "[Bedrijf], [datum]"],
    tkCopy: ["Copy as a task", "Copiar como tarea", "Als Aufgabe kopieren", "Copier comme tâche", "Copia come attività", "Als taak kopiëren"],
    tkUp: ["Update {p} {v} to {t}", "Actualizar {p} {v} a {t}", "{p} {v} auf {t} aktualisieren", "Mettre à jour {p} {v} vers {t}", "Aggiornare {p} {v} a {t}", "{p} {v} bijwerken naar {t}"],
    tkRemove: ["Remove {p} {v}, reported as malicious", "Quitar {p} {v}, señalado como malicioso", "{p} {v} entfernen, als bösartig gemeldet", "Retirer {p} {v}, signalé comme malveillant", "Rimuovere {p} {v}, segnalato come dannoso", "{p} {v} verwijderen, gemeld als kwaadaardig"],
    tkReview: ["Decide what to do with {p} {v}", "Decidir qué hacer con {p} {v}", "Entscheiden, was mit {p} {v} geschieht", "Décider quoi faire de {p} {v}", "Decidere cosa fare con {p} {v}", "Beslissen wat er met {p} {v} gebeurt"],
    tkFor: ["Product: {p}", "Producto: {p}", "Produkt: {p}", "Produit\u00a0: {p}", "Prodotto: {p}", "Product: {p}"],
    tkPath: ["Comes in through: {l}", "Llega por: {l}", "Kommt über: {l}", "Arrive par\u00a0: {l}", "Arriva tramite: {l}", "Komt binnen via: {l}"],
    planDev: ["development", "desarrollo", "Entwicklung", "développement", "sviluppo", "ontwikkeling"],
    tkDev: ["Your file marks it as a development package. It only reaches your customers if your build puts it in the product.", "Tu archivo lo marca como paquete de desarrollo. Solo llega a tus clientes si tu compilación lo mete en el producto.", "Ihre Datei kennzeichnet es als Entwicklungspaket. Es erreicht Ihre Kunden nur, wenn Ihr Build es ins Produkt aufnimmt.", "Votre fichier le marque comme paquet de développement. Il n'arrive chez vos clients que si votre build l'intègre au produit.", "Il tuo file lo segna come pacchetto di sviluppo. Arriva ai tuoi clienti solo se la tua build lo inserisce nel prodotto.", "Uw bestand markeert het als ontwikkelpakket. Het bereikt uw klanten alleen als uw build het in het product opneemt."],
    cnDev: ["[Check first: your file marks this package as development only. If it is not in what you deliver, do not send this notice. Delete this line before sending.]", "[Compruébalo antes: tu archivo marca este paquete como solo de desarrollo. Si no va en lo que entregas, no envíes este aviso. Borra esta línea antes de enviarlo.]", "[Zuerst prüfen: Ihre Datei kennzeichnet dieses Paket als reines Entwicklungspaket. Wenn es nicht ausgeliefert wird, senden Sie diesen Hinweis nicht. Löschen Sie diese Zeile vor dem Senden.]", "[À vérifier d'abord\u00a0: votre fichier marque ce paquet comme réservé au développement. S'il ne fait pas partie de ce que vous livrez, n'envoyez pas cet avis. Supprimez cette ligne avant l'envoi.]", "[Controlla prima: il tuo file segna questo pacchetto come solo di sviluppo. Se non è in ciò che consegni, non inviare questo avviso. Cancella questa riga prima dell'invio.]", "[Controleer eerst: uw bestand markeert dit pakket als alleen voor ontwikkeling. Zit het niet in wat u levert, verstuur dit bericht dan niet. Verwijder deze regel vóór verzending.]"],
    tkKev: ["Attackers are already using it, according to the CISA KEV list.", "Ya se está usando en ataques, según la lista CISA KEV.", "Wird laut CISA-KEV-Liste bereits für Angriffe genutzt.", "Déjà utilisé dans des attaques, selon la liste CISA KEV.", "Già usato in attacchi, secondo l'elenco CISA KEV.", "Wordt volgens de CISA KEV-lijst al bij aanvallen gebruikt."],
    tkFirst: ["Look for a newer version of {p} first: it may already bring the fix.", "Busca primero una versión más nueva de {p}: puede que ya traiga la corrección.", "Suchen Sie zuerst nach einer neueren Version von {p}: Sie bringt die Korrektur vielleicht schon mit.", "Cherchez d'abord une version plus récente de {p}\u00a0: elle apporte peut-être déjà la correction.", "Cerca prima una versione più recente di {p}: potrebbe già portare la correzione.", "Zoek eerst naar een nieuwere versie van {p}: die brengt de correctie misschien al mee."],
    cmdOverride: ["Add this to package.json, then run: {c}", "Añade esto a package.json y ejecuta: {c}", "In package.json eintragen, dann ausführen: {c}", "Ajoutez ceci à package.json, puis lancez\u00a0: {c}", "Aggiungi questo a package.json, poi esegui: {c}", "Zet dit in package.json en voer dan uit: {c}"],
    tkAdv: ["Advisories", "Avisos", "Meldungen", "Avis", "Avvisi", "Meldingen"],
    tkOpen: ["Still open after the update: {l}", "Siguen abiertos tras actualizar: {l}", "Nach der Aktualisierung weiter offen: {l}", "Toujours ouverts après la mise à jour\u00a0: {l}", "Ancora aperti dopo l'aggiornamento: {l}", "Na het bijwerken nog open: {l}"],
    tkJump: ["This is a big version jump. Read the package's release notes first.", "Es un salto grande de versión. Lee antes las notas de cambios del paquete.", "Das ist ein großer Versionssprung. Lesen Sie vorher die Versionshinweise des Pakets.", "C'est un grand saut de version. Lisez d'abord les notes de version du paquet.", "È un grande salto di versione. Leggi prima le note di rilascio del pacchetto.", "Dit is een grote versiesprong. Lees eerst de release-opmerkingen van het pakket."],
    tkDoUp: ["Update the package", "Actualizar el paquete", "Paket aktualisieren", "Mettre à jour le paquet", "Aggiornare il pacchetto", "Het pakket bijwerken"],
    tkDoRemove: ["Remove the package and check the computers where it was installed", "Quitar el paquete y revisar los equipos donde se instaló", "Paket entfernen und die Computer prüfen, auf denen es installiert war", "Retirer le paquet et vérifier les ordinateurs où il a été installé", "Rimuovere il pacchetto e controllare i computer in cui era installato", "Het pakket verwijderen en de computers controleren waarop het stond"],
    tkDoReview: ["Read the advisories and choose: replace the package, limit its use or accept the risk in writing", "Leer los avisos y elegir: cambiar de paquete, limitar su uso o aceptar el riesgo por escrito", "Meldungen lesen und wählen: Paket ersetzen, Nutzung einschränken oder Risiko schriftlich akzeptieren", "Lire les avis et choisir\u00a0: remplacer le paquet, limiter son usage ou accepter le risque par écrit", "Leggere gli avvisi e scegliere: sostituire il pacchetto, limitarne l'uso o accettare il rischio per iscritto", "De meldingen lezen en kiezen: pakket vervangen, gebruik beperken of het risico schriftelijk aanvaarden"],
    tkDoTest: ["Run the product's tests", "Pasar las pruebas del producto", "Tests des Produkts ausführen", "Lancer les tests du produit", "Eseguire i test del prodotto", "De tests van het product uitvoeren"],
    tkDoScan: ["Scan again and check that these advisories are gone", "Volver a escanear y comprobar que estos avisos ya no salen", "Erneut scannen und prüfen, dass diese Meldungen verschwunden sind", "Relancer l'analyse et vérifier que ces avis ont disparu", "Scansionare di nuovo e verificare che questi avvisi non compaiano più", "Opnieuw scannen en controleren of deze meldingen weg zijn"],
    tkFoot: ["Scanned {at} with CRAComply. Advisory data from OSV.", "Escaneado el {at} con CRAComply. Datos de los avisos: OSV.", "Gescannt am {at} mit CRAComply. Meldungsdaten von OSV.", "Analysé le {at} avec CRAComply. Données des avis\u00a0: OSV.", "Scansione del {at} con CRAComply. Dati degli avvisi: OSV.", "Gescand op {at} met CRAComply. Meldingsgegevens van OSV."],
    lkLimit: ["Compared in your browser with {n} popular npm and PyPI names. Imitations of other packages are not detected.", "Comparados en tu navegador con {n} nombres populares de npm y PyPI. No detecta imitaciones de otros paquetes.", "In Ihrem Browser mit {n} beliebten Namen aus npm und PyPI verglichen. Nachahmungen anderer Pakete werden nicht erkannt.", "Comparés dans votre navigateur avec {n} noms populaires de npm et PyPI. Les imitations d'autres paquets ne sont pas détectées.", "Confrontati nel tuo browser con {n} nomi popolari di npm e PyPI. Le imitazioni di altri pacchetti non vengono rilevate.", "In uw browser vergeleken met {n} populaire namen uit npm en PyPI. Imitaties van andere pakketten worden niet herkend."],
    ns_names: ["Check the name of {p}", "Comprueba el nombre de {p}", "Prüfen Sie den Namen von {p}", "Vérifiez le nom de {p}", "Controlla il nome di {p}", "Controleer de naam van {p}"],
    ns_names_d: ["It is almost the same as a well-known package. Make sure it is the one you wanted.", "Es casi igual que el de un paquete muy conocido. Asegúrate de que es el que querías.", "Er gleicht fast dem eines bekannten Pakets. Vergewissern Sie sich, dass es das gewünschte ist.", "Il est presque identique à celui d'un paquet connu. Assurez-vous que c'est bien celui que vous vouliez.", "È quasi uguale a quello di un pacchetto molto noto. Assicurati che sia quello che volevi.", "Die is bijna gelijk aan die van een bekend pakket. Ga na of het het pakket is dat u wilde."],
    nsGo_names: ["Compare the names", "Comparar los nombres", "Namen vergleichen", "Comparer les noms", "Confronta i nomi", "Namen vergelijken"],
    upTagQuiet: ["No new version", "Sin versión nueva", "Keine neue Version", "Pas de nouvelle version", "Nessuna nuova versione", "Geen nieuwe versie"],
    upAuthor: ["Author's note: {x}", "Nota del autor: {x}", "Hinweis des Autors: {x}", "Note de l'auteur : {x}", "Nota dell'autore: {x}", "Opmerking van de maker: {x}"],
    upRead: ["Each bar is the time since the last version; the line marks 2 years. A small, finished package can be fine without news.", "Cada barra es el tiempo desde la última versión; la línea marca 2 años. Un paquete pequeño y terminado puede estar bien sin novedades.", "Jeder Balken zeigt die Zeit seit der letzten Version, die Linie markiert 2 Jahre. Ein kleines, fertiges Paket kann auch ohne Neues in Ordnung sein.", "Chaque barre est le temps écoulé depuis la dernière version ; le trait marque 2 ans. Un petit paquet terminé peut aller bien sans nouveauté.", "Ogni barra è il tempo dall'ultima versione; la linea segna 2 anni. Un pacchetto piccolo e finito può andare bene senza novità.", "Elke balk is de tijd sinds de laatste versie; de lijn staat op 2 jaar. Een klein, voltooid pakket kan zonder nieuws prima zijn."],
    lcHead: ["Package licences: {x}", "Licencias de los paquetes: {x}", "Lizenzen der Pakete: {x}", "Licences des paquets : {x}", "Licenze dei pacchetti: {x}", "Licenties van de pakketten: {x}"],
    lcReview: ["{n} to review", "{n} por revisar", "{n} zu prüfen", "{n} à vérifier", "{n} da verificare", "{n} na te gaan"],
    lcMissing: ["{n} not stated in the file", "{n} sin indicar en el archivo", "{n} in der Datei nicht angegeben", "{n} sans indication dans le fichier", "{n} senza indicazione nel file", "{n} niet vermeld in het bestand"],
    lcFine: ["all permissive", "todas permisivas", "alle permissiv", "toutes permissives", "tutte permissive", "alle permissief"],
    rlShip: ["{n} in what you ship", "{n} en lo que entregas", "{n} in dem, was Sie ausliefern", "{n} dans ce que vous livrez", "{n} in ciò che consegni", "{n} in wat u levert"],
    rlDev: ["{n} only in development tools", "{n} solo en herramientas de desarrollo", "{n} nur in Entwicklungswerkzeugen", "{n} uniquement dans des outils de développement", "{n} solo in strumenti di sviluppo", "{n} alleen in ontwikkeltools"],
    rlUnsaid: ["{n} not stated in the file", "{n} sin indicar en el archivo", "{n} ohne Angabe in der Datei", "{n} sans précision dans le fichier", "{n} non indicati nel file", "{n} niet vermeld in het bestand"],
    lcDev: ["{n} only for development: usually not part of what you ship", "{n} solo para desarrollo: no suele formar parte de lo que entregas", "{n} nur für die Entwicklung: normalerweise nicht Teil der Auslieferung", "{n} uniquement pour le développement : en général absent de ce que vous livrez", "{n} solo per lo sviluppo: di solito non fa parte di ciò che consegni", "{n} alleen voor ontwikkeling: maakt meestal geen deel uit van wat u levert"],
    lcShow: ["Show the {n} packages", "Ver los {n} paquetes", "Die {n} Pakete anzeigen", "Voir les {n} paquets", "Mostra i {n} pacchetti", "Toon de {n} pakketten"],
    lc_strong: ["Copyleft: if you distribute the product, you may have to share its source code", "Copyleft: si distribuyes el producto, puede que tengas que compartir su código fuente", "Copyleft: Wenn Sie das Produkt weitergeben, müssen Sie eventuell dessen Quellcode offenlegen", "Copyleft : si vous distribuez le produit, vous devrez peut-être partager son code source", "Copyleft: se distribuisci il prodotto, potresti doverne condividere il codice sorgente", "Copyleft: als u het product verspreidt, moet u mogelijk de broncode delen"],
    lc_weak: ["Limited copyleft: usually covers that package and your changes to it", "Copyleft limitado: suele afectar a ese paquete y a los cambios que le hagas", "Eingeschränktes Copyleft: betrifft meist dieses Paket und Ihre Änderungen daran", "Copyleft limité : concerne en général ce paquet et vos modifications", "Copyleft limitato: di solito riguarda quel pacchetto e le tue modifiche", "Beperkte copyleft: geldt meestal voor dat pakket en uw wijzigingen daarin"],
    lc_other: ["Not recognised: read the licence text", "No reconocida: lee el texto de la licencia", "Nicht erkannt: Lesen Sie den Lizenztext", "Non reconnue : lisez le texte de la licence", "Non riconosciuta: leggi il testo della licenza", "Niet herkend: lees de licentietekst"],
    lc_none: ["Not stated in the file", "No indicada en el archivo", "In der Datei nicht angegeben", "Non indiquée dans le fichier", "Non indicata nel file", "Niet vermeld in het bestand"],
    lc_permissive: ["Permissive: usually asks you to keep the copyright and licence notices", "Permisiva: suele pedir que conserves los avisos de autoría y de licencia", "Permissiv: verlangt meist, Urheber- und Lizenzhinweise beizubehalten", "Permissive : demande en général de conserver les mentions d'auteur et de licence", "Permissiva: di solito chiede di conservare gli avvisi di copyright e di licenza", "Permissief: vraagt meestal om de auteurs- en licentievermeldingen te behouden"],
    lcAllNone: ["This file does not state any licence. Lockfiles such as package-lock.json or composer.lock and most SBOMs do.", "Este archivo no indica ninguna licencia. Sí suelen hacerlo package-lock.json, composer.lock y la mayoría de los SBOM.", "Diese Datei nennt keine Lizenzen. package-lock.json, composer.lock und die meisten SBOMs tun das.", "Ce fichier n'indique aucune licence. package-lock.json, composer.lock et la plupart des SBOM le font.", "Questo file non indica licenze. Di solito lo fanno package-lock.json, composer.lock e la maggior parte delle SBOM.", "Dit bestand vermeldt geen licenties. package-lock.json, composer.lock en de meeste SBOM's doen dat wel."],
    lcLimit: ["Based on what the file states, not on the code of each package. This is a guide, not legal advice.", "Se basa en lo que dice el archivo, no en el código de cada paquete. Es una orientación, no asesoría legal.", "Grundlage sind die Angaben in der Datei, nicht der Code der Pakete. Eine Orientierung, keine Rechtsberatung.", "D'après ce qu'indique le fichier, pas le code de chaque paquet. C'est un repère, pas un avis juridique.", "Si basa su ciò che dice il file, non sul codice di ogni pacchetto. È un orientamento, non una consulenza legale.", "Op basis van wat het bestand vermeldt, niet van de code van elk pakket. Een hulpmiddel, geen juridisch advies."],
    calSummary: ["Check my packages again in CRAComply", "Comprobar de nuevo mis paquetes en CRAComply", "Meine Pakete in CRAComply erneut prüfen", "Vérifier à nouveau mes paquets dans CRAComply", "Controllare di nuovo i miei pacchetti in CRAComply", "Mijn pakketten opnieuw controleren in CRAComply"],
    calText: ["Open the scanner in the same browser and press “Check again” in your saved scans.", "Abre el escáner en el mismo navegador y pulsa «Comprobar de nuevo» en tus escaneos guardados.", "Öffnen Sie den Scanner im selben Browser und klicken Sie bei Ihren gespeicherten Scans auf „Erneut prüfen“.", "Ouvrez le scanner dans le même navigateur et cliquez sur « Vérifier à nouveau » dans vos analyses enregistrées.", "Apri lo scanner nello stesso browser e premi “Controlla di nuovo” nelle scansioni salvate.", "Open de scanner in dezelfde browser en klik bij uw bewaarde scans op “Opnieuw controleren”."],
    sbHead: ["SBOM check of {file}: {n} of {m} points present", "Revisión del SBOM {file}: {n} de {m} puntos presentes", "Prüfung der SBOM {file}: {n} von {m} Punkten vorhanden", "Contrôle du SBOM {file} : {n} points présents sur {m}", "Controllo della SBOM {file}: {n} punti presenti su {m}", "Controle van SBOM {file}: {n} van {m} punten aanwezig"],
    sbIntro: ["Useful when a supplier sends you the file: it shows which data it brings and what to ask for.", "Útil cuando el archivo te lo envía un proveedor: muestra qué datos trae y qué pedirle.", "Nützlich, wenn ein Lieferant Ihnen die Datei schickt: Sie sehen, welche Daten sie enthält und was Sie nachfordern können.", "Utile quand un fournisseur vous envoie le fichier : vous voyez les données présentes et ce qu'il faut demander.", "Utile quando il file arriva da un fornitore: mostra quali dati contiene e che cosa chiedere.", "Handig als een leverancier u het bestand stuurt: u ziet welke gegevens erin staan en wat u kunt opvragen."],
    sbLimit: ["This looks only at the data in the file. It does not show whether the list is complete or whether the product meets the CRA.", "Solo se miran los datos del archivo. No demuestra que la lista esté completa ni que el producto cumpla el CRA.", "Geprüft werden nur die Daten in der Datei. Das zeigt nicht, ob die Liste vollständig ist oder das Produkt den CRA erfüllt.", "Seules les données du fichier sont examinées. Cela ne montre pas que la liste est complète ni que le produit respecte le CRA.", "Si guardano solo i dati del file. Non dimostra che l'elenco sia completo né che il prodotto rispetti il CRA.", "Alleen de gegevens in het bestand worden bekeken. Dit toont niet aan dat de lijst volledig is of dat het product aan de CRA voldoet."],
    sbOf: ["{n} of {m}", "{n} de {m}", "{n} von {m}", "{n} sur {m}", "{n} su {m}", "{n} van {m}"],
    sbMissing: ["Missing or not valid in: {list}", "Falta o no es válido en: {list}", "Fehlt oder ist ungültig bei: {list}", "Absent ou non valide pour : {list}", "Manca o non è valido in: {list}", "Ontbreekt of is ongeldig bij: {list}"],
    sbYes: ["Present", "Presente", "Vorhanden", "Présent", "Presente", "Aanwezig"],
    sbNo: ["Missing", "Falta", "Fehlt", "Manquant", "Mancante", "Ontbreekt"],
    sbCopy: ["Copy request for the supplier", "Copiar petición para el proveedor", "Anfrage an den Lieferanten kopieren", "Copier la demande au fournisseur", "Copia la richiesta per il fornitore", "Verzoek aan leverancier kopiëren"],
    sbAsk: ["Hello,\n\nWe have checked the SBOM {file} and some data is missing or not valid:\n\n{list}\n\nCould you send us a corrected version? If you have a VEX file that says which known vulnerabilities affect the product, please send it too.\n\nThank you.", "Hola:\n\nHemos revisado el SBOM {file} y faltan datos o no son válidos:\n\n{list}\n\n¿Podéis enviarnos una versión corregida? Si tenéis un archivo VEX que indique qué vulnerabilidades conocidas afectan al producto, enviadlo también.\n\nGracias.", "Guten Tag,\n\nwir haben die SBOM {file} geprüft. Folgende Daten fehlen oder sind ungültig:\n\n{list}\n\nKönnten Sie uns eine korrigierte Fassung schicken? Falls Sie eine VEX-Datei haben, die angibt, welche bekannten Schwachstellen das Produkt betreffen, senden Sie sie bitte mit.\n\nVielen Dank.", "Bonjour,\n\nNous avons contrôlé le SBOM {file}. Des données manquent ou ne sont pas valides :\n\n{list}\n\nPourriez-vous nous envoyer une version corrigée ? Si vous disposez d'un fichier VEX indiquant quelles vulnérabilités connues touchent le produit, merci de le joindre.\n\nMerci.", "Buongiorno,\n\nabbiamo controllato la SBOM {file} e alcuni dati mancano o non sono validi:\n\n{list}\n\nPotreste inviarci una versione corretta? Se avete un file VEX che indica quali vulnerabilità note riguardano il prodotto, inviatecelo insieme.\n\nGrazie.", "Hallo,\n\nWe hebben de SBOM {file} gecontroleerd. Er ontbreken gegevens of ze zijn ongeldig:\n\n{list}\n\nKunt u ons een verbeterde versie sturen? Hebt u een VEX-bestand dat aangeeft welke bekende kwetsbaarheden het product raken, stuur dat dan mee.\n\nBedankt."],
    sb_format: ["Format version in use: CycloneDX 1.4 to 1.7, SPDX 2.2, 2.3 or 3.0", "Versión del formato en uso: CycloneDX 1.4 a 1.7, SPDX 2.2, 2.3 o 3.0", "Gebräuchliche Formatversion: CycloneDX 1.4 bis 1.7, SPDX 2.2, 2.3 oder 3.0", "Version de format en usage : CycloneDX 1.4 à 1.7, SPDX 2.2, 2.3 ou 3.0", "Versione del formato in uso: CycloneDX da 1.4 a 1.7, SPDX 2.2, 2.3 o 3.0", "Gangbare formaatversie: CycloneDX 1.4 tot 1.7, SPDX 2.2, 2.3 of 3.0"],
    sb_date: ["Creation date with time zone", "Fecha de creación con zona horaria", "Erstellungsdatum mit Zeitzone", "Date de création avec fuseau horaire", "Data di creazione con fuso orario", "Aanmaakdatum met tijdzone"],
    sb_author: ["Who or which tool created the SBOM", "Quién o qué herramienta creó el SBOM", "Wer oder welches Werkzeug die SBOM erstellt hat", "Qui ou quel outil a créé le SBOM", "Chi o quale strumento ha creato la SBOM", "Wie of welk hulpmiddel de SBOM heeft gemaakt"],
    sb_product: ["Name of the product it describes", "Nombre del producto que describe", "Name des beschriebenen Produkts", "Nom du produit décrit", "Nome del prodotto descritto", "Naam van het beschreven product"],
    sb_list: ["List of components", "Lista de componentes", "Liste der Komponenten", "Liste des composants", "Elenco dei componenti", "Lijst van componenten"],
    sb_version: ["Exact version of each component", "Versión exacta de cada componente", "Genaue Version jeder Komponente", "Version exacte de chaque composant", "Versione esatta di ogni componente", "Exacte versie van elke component"],
    sb_purl: ["Valid package identifier (purl) that matches the version", "Identificador de paquete (purl) válido y que coincide con la versión", "Gültige Paketkennung (purl), die zur Version passt", "Identifiant de paquet (purl) valide et conforme à la version", "Identificatore di pacchetto (purl) valido e coerente con la versione", "Geldige pakket-ID (purl) die bij de versie past"],
    sb_graph: ["Which component depends on which", "Qué componente depende de cuál", "Welche Komponente von welcher abhängt", "Quel composant dépend de quel autre", "Quale componente dipende da quale", "Welke component van welke afhangt"],
    sb_refs: ["Internal references without duplicates or gaps", "Referencias internas sin duplicados ni huecos", "Interne Verweise ohne Dopplungen oder Lücken", "Références internes sans doublon ni manque", "Riferimenti interni senza duplicati né vuoti", "Interne verwijzingen zonder dubbele of ontbrekende"],
    sb_licence: ["Licence of each component", "Licencia de cada componente", "Lizenz jeder Komponente", "Licence de chaque composant", "Licenza di ogni componente", "Licentie van elke component"],
    sb_hash: ["SHA-256 or stronger hash of each component", "Hash SHA-256 o superior de cada componente", "Hash SHA-256 oder stärker für jede Komponente", "Empreinte SHA-256 ou plus forte de chaque composant", "Hash SHA-256 o superiore di ogni componente", "SHA-256-hash of sterker van elke component"],
    recheck: ["Check again", "Comprobar de nuevo", "Erneut prüfen", "Vérifier à nouveau", "Controlla di nuovo", "Opnieuw controleren"],
    recheckOffline: ["Offline mode is on. Turn it off to check this list again on OSV.dev.", "El modo sin conexión está activado. Desactívalo para volver a comprobar esta lista en OSV.dev.", "Der Offline-Modus ist aktiv. Schalten Sie ihn aus, um diese Liste erneut bei OSV.dev zu prüfen.", "Le mode hors ligne est activé. Désactivez-le pour vérifier à nouveau cette liste sur OSV.dev.", "La modalità offline è attiva. Disattivala per controllare di nuovo questo elenco su OSV.dev.", "De offlinemodus staat aan. Schakel deze uit om deze lijst opnieuw bij OSV.dev te controleren."],
    keptDecisions: ["Your earlier decisions on advisories are kept: {n}. Check that they still hold.", "Se conservan tus decisiones anteriores sobre avisos: {n}. Comprueba que siguen siendo válidas.", "Ihre früheren Entscheidungen zu Meldungen bleiben erhalten: {n}. Prüfen Sie, ob sie noch gelten.", "Vos décisions précédentes sur les avis sont conservées : {n}. Vérifiez qu'elles restent valables.", "Le tue decisioni precedenti sugli avvisi sono mantenute: {n}. Verifica che siano ancora valide.", "Uw eerdere beslissingen over meldingen blijven behouden: {n}. Controleer of ze nog kloppen."],
    unpinned: ["Dependencies without an exact version, not checked: {n} ({list}).", "Dependencias sin versión exacta, no comprobadas: {n} ({list}).", "Abhängigkeiten ohne exakte Version, nicht geprüft: {n} ({list}).", "Dépendances sans version exacte, non vérifiées : {n} ({list}).", "Dipendenze senza versione esatta, non controllate: {n} ({list}).", "Afhankelijkheden zonder exacte versie, niet gecontroleerd: {n} ({list})."],
    ucTitle: ["{eco} without an exact version: {n}", "{eco} sin versión exacta: {n}", "{eco} ohne genaue Version: {n}", "{eco} sans version exacte\u00a0: {n}", "{eco} senza versione esatta: {n}", "{eco} zonder exacte versie: {n}"],
    ucAdvice: ["The file gives a range, not the version you ship. Load {file}. If you do not have it, this command creates it:", "El archivo da un margen, no la versión que entregas. Carga {file}. Si no lo tienes, este comando lo crea:", "Die Datei nennt einen Bereich, nicht die ausgelieferte Version. Laden Sie {file}. Falls Sie die Datei nicht haben, erstellt sie dieser Befehl:", "Le fichier indique une plage, pas la version que vous livrez. Chargez {file}. Si vous ne l'avez pas, cette commande le crée\u00a0:", "Il file indica un intervallo, non la versione che consegni. Carica {file}. Se non lo hai, questo comando lo crea:", "Het bestand noemt een bereik, niet de versie die u levert. Laad {file}. Hebt u dat niet, dan maakt deze opdracht het aan:"],
    ucNoExact: ["{file} was read, but it gives no exact version to compare.", "{file} se ha leído, pero no da ninguna versión exacta que comparar.", "{file} wurde gelesen, nennt aber keine genaue Version zum Vergleichen.", "{file} a été lu, mais n'indique aucune version exacte à comparer.", "{file} è stato letto, ma non indica nessuna versione esatta da confrontare.", "{file} is gelezen, maar noemt geen exacte versie om te vergelijken."],
    ucGradle: ["The catalog leaves these versions open. Add dependencyLocking { lockAllConfigurations() } to the build file of each module, run this there and load the {file} it creates:", "El catálogo deja abiertas estas versiones. Añade dependencyLocking { lockAllConfigurations() } al archivo de compilación de cada módulo, ejecuta esto allí y carga el {file} que crea:", "Der Katalog legt diese Versionen nicht fest. Ergänzen Sie dependencyLocking { lockAllConfigurations() } in der Build-Datei jedes Moduls, führen Sie dies dort aus und laden Sie die erstellte Datei {file}:", "Le catalogue laisse ces versions ouvertes. Ajoutez dependencyLocking { lockAllConfigurations() } au fichier de build de chaque module, lancez ceci dans le module et chargez le {file} créé :", "Il catalogo lascia aperte queste versioni. Aggiungi dependencyLocking { lockAllConfigurations() } al file di build di ogni modulo, esegui questo lì e carica il {file} che crea:", "De catalogus laat deze versies open. Voeg dependencyLocking { lockAllConfigurations() } toe aan het buildbestand van elke module, voer dit daar uit en laad de {file} die ontstaat:"],
    ucMake: ["The file does not give the exact version you ship. Run this in your project and load the file it creates, {file}:", "El archivo no da la versión exacta que entregas. Ejecuta esto en tu proyecto y carga el archivo que crea, {file}:", "Die Datei nennt nicht die genaue ausgelieferte Version. Führen Sie dies in Ihrem Projekt aus und laden Sie die erstellte Datei, {file}:", "Le fichier n'indique pas la version exacte que vous livrez. Lancez ceci dans votre projet et chargez le fichier créé, {file}\u00a0:", "Il file non indica la versione esatta che consegni. Esegui questo nel tuo progetto e carica il file che crea, {file}:", "Het bestand noemt niet de exacte versie die u levert. Voer dit uit in uw project en laad het bestand dat het maakt, {file}:"],
    ucOutside: ["From a git address, a link or a folder: {n}", "De una dirección git, un enlace o una carpeta: {n}", "Aus einer Git-Adresse, einem Link oder einem Ordner: {n}", "Depuis une adresse git, un lien ou un dossier\u00a0: {n}", "Da un indirizzo git, un link o una cartella: {n}", "Uit een git-adres, een link of een map: {n}"],
    ucOutside_d: ["They do not come from a public registry, so there is no version to compare. Check them where their code is published.", "No vienen de un registro público, así que no hay versión que comparar. Revísalas donde se publica su código.", "Sie stammen nicht aus einer öffentlichen Registry, daher gibt es keine Version zum Vergleichen. Prüfen Sie sie dort, wo ihr Code veröffentlicht wird.", "Elles ne viennent pas d'un registre public\u00a0: il n'y a pas de version à comparer. Vérifiez-les là où leur code est publié.", "Non vengono da un registro pubblico, quindi non c'è una versione da confrontare. Controllale dove è pubblicato il loro codice.", "Ze komen niet uit een openbaar register, dus er is geen versie om te vergelijken. Controleer ze waar hun code is gepubliceerd."],
    ucAgain: ["Listed without a usable version: {n}", "Sin una versión utilizable en la lista: {n}", "Ohne brauchbare Version aufgeführt: {n}", "Sans version utilisable dans la liste\u00a0: {n}", "Senza una versione utilizzabile nell'elenco: {n}", "Zonder bruikbare versie in de lijst: {n}"],
    ucAgain_d: ["Create the file again from the built product, or ask whoever sent it to you for the exact versions.", "Vuelve a crear el archivo a partir del producto ya compilado, o pide las versiones exactas a quien te lo envió.", "Erstellen Sie die Datei aus dem gebauten Produkt neu oder fragen Sie den Absender nach den genauen Versionen.", "Recréez le fichier à partir du produit compilé, ou demandez les versions exactes à la personne qui vous l'a envoyé.", "Ricrea il file dal prodotto già compilato, oppure chiedi le versioni esatte a chi te lo ha inviato.", "Maak het bestand opnieuw vanuit het gebouwde product, of vraag de afzender om de exacte versies."],
    ucUncovered: ["Of a type OSV.dev does not cover: {n}", "De un tipo que OSV.dev no cubre: {n}", "Von einem Typ, den OSV.dev nicht abdeckt: {n}", "D'un type qu'OSV.dev ne couvre pas\u00a0: {n}", "Di un tipo che OSV.dev non copre: {n}", "Van een type dat OSV.dev niet dekt: {n}"],
    ucUncovered_d: ["No finding here does not mean they are safe. Follow the security notices of whoever makes them.", "Que no salgan avisos no significa que sean seguras. Sigue los avisos de seguridad de quien las hace.", "Dass hier nichts erscheint, heißt nicht, dass sie sicher sind. Verfolgen Sie die Sicherheitshinweise der Hersteller.", "L'absence d'avis ne veut pas dire qu'elles sont sûres. Suivez les avis de sécurité de leurs auteurs.", "L'assenza di avvisi non significa che siano sicure. Segui gli avvisi di sicurezza di chi le produce.", "Geen melding betekent niet dat ze veilig zijn. Volg de beveiligingsberichten van de makers."],
    ucNames: ["See the names", "Ver los nombres", "Namen anzeigen", "Voir les noms", "Vedi i nomi", "Namen bekijken"],
    ucNoVersion: ["no version", "sin versión", "ohne Version", "sans version", "senza versione", "geen versie"],
    more: ["and {n} more", "y {n} más", "und {n} weitere", "et {n} de plus", "e altre {n}", "en nog {n}"],
    manifests: ["{n} manifests ({list})", "{n} manifiestos ({list})", "{n} Manifeste ({list})", "{n} manifestes ({list})", "{n} manifesti ({list})", "{n} manifesten ({list})"],
    workspace: ["Workspace", "Espacio de trabajo", "Arbeitsbereich", "Espace de travail", "Area di lavoro", "Werkruimte"],
    parseErr: ["The file could not be read: {err}", "No se ha podido leer el archivo: {err}", "Die Datei konnte nicht gelesen werden: {err}", "Le fichier n'a pas pu être lu : {err}", "Impossibile leggere il file: {err}", "Het bestand kon niet worden gelezen: {err}"],
    badJson: ["it is not valid JSON.", "no es un JSON válido.", "kein gültiges JSON.", "ce n'est pas un JSON valide.", "non è un JSON valido.", "het is geen geldige JSON."],
    ghLocal: ["Strictly Local mode is on, so GitHub cannot be queried. Switch to Connected mode in the top bar, or drop a file from your computer.", "El modo Solo local está activo y no se puede consultar GitHub. Cambia a modo Conectado en la barra superior o suelta un archivo de tu equipo.", "Der Modus „Nur lokal“ ist aktiv, GitHub kann nicht abgefragt werden. Wechseln Sie oben in den verbundenen Modus oder legen Sie eine lokale Datei ab.", "Le mode Strictement local est actif : GitHub ne peut pas être interrogé. Passez en mode Connecté dans la barre du haut ou déposez un fichier local.", "La modalità Solo locale è attiva e non è possibile interrogare GitHub. Passa alla modalità Connesso nella barra in alto o trascina un file locale.", "De modus Alleen lokaal is actief, dus GitHub kan niet worden bevraagd. Schakel bovenaan over naar Verbonden of sleep een lokaal bestand hierheen."],
    ghInvalid: ["Enter a public GitHub repository as owner/repo, for example tj/commander.js.", "Escribe un repositorio público de GitHub como propietario/repositorio, por ejemplo tj/commander.js.", "Geben Sie ein öffentliches GitHub-Repository als Besitzer/Repository ein, zum Beispiel tj/commander.js.", "Saisissez un dépôt GitHub public sous la forme propriétaire/dépôt, par exemple tj/commander.js.", "Inserisci un repository GitHub pubblico come proprietario/repository, ad esempio tj/commander.js.", "Voer een openbare GitHub-repository in als eigenaar/repository, bijvoorbeeld tj/commander.js."],
    ghInspect: ["Looking for dependency files in {repo}…", "Buscando archivos de dependencias en {repo}…", "Suche nach Abhängigkeitsdateien in {repo}…", "Recherche de fichiers de dépendances dans {repo}…", "Ricerca dei file di dipendenze in {repo}…", "Zoeken naar afhankelijkheidsbestanden in {repo}…"],
    ghHttp: ["GitHub answered HTTP {code}. Check the name and that the repository is public.", "GitHub ha respondido HTTP {code}. Comprueba el nombre y que el repositorio sea público.", "GitHub antwortete mit HTTP {code}. Prüfen Sie den Namen und ob das Repository öffentlich ist.", "GitHub a répondu HTTP {code}. Vérifiez le nom et que le dépôt est public.", "GitHub ha risposto HTTP {code}. Controlla il nome e che il repository sia pubblico.", "GitHub antwoordde met HTTP {code}. Controleer de naam en of de repository openbaar is."],
    ghLimit: ["GitHub's hourly limit for anonymous queries has been reached. Try again later or drop the file here.", "Se ha alcanzado el límite por hora de consultas anónimas a GitHub. Inténtalo más tarde o suelta aquí el archivo.", "Das stündliche Limit für anonyme GitHub-Abfragen ist erreicht. Versuchen Sie es später erneut oder legen Sie die Datei hier ab.", "La limite horaire de requêtes anonymes à GitHub est atteinte. Réessayez plus tard ou déposez le fichier ici.", "È stato raggiunto il limite orario di richieste anonime a GitHub. Riprova più tardi o trascina qui il file.", "De uurlimiet voor anonieme GitHub-verzoeken is bereikt. Probeer het later opnieuw of sleep het bestand hierheen."],
    ghNone: ["No supported dependency file in the root folder of {repo}.", "No hay ningún archivo de dependencias compatible en la carpeta raíz de {repo}.", "Keine unterstützte Abhängigkeitsdatei im Stammordner von {repo}.", "Aucun fichier de dépendances pris en charge à la racine de {repo}.", "Nessun file di dipendenze supportato nella cartella principale di {repo}.", "Geen ondersteund afhankelijkheidsbestand in de hoofdmap van {repo}."],
    ghFetch: ["{file} could not be downloaded (HTTP {code}).", "No se ha podido descargar {file} (HTTP {code}).", "{file} konnte nicht heruntergeladen werden (HTTP {code}).", "Impossible de télécharger {file} (HTTP {code}).", "Impossibile scaricare {file} (HTTP {code}).", "{file} kon niet worden gedownload (HTTP {code})."],
    ghNet: ["GitHub could not be reached. Check your connection and try again.", "No se ha podido conectar con GitHub. Revisa tu conexión e inténtalo de nuevo.", "GitHub ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.", "Impossible de joindre GitHub. Vérifiez votre connexion et réessayez.", "Impossibile raggiungere GitHub. Controlla la connessione e riprova.", "GitHub is niet bereikbaar. Controleer uw verbinding en probeer het opnieuw."],
    prevScan: ["The results below are from the earlier scan of {file}.", "Los resultados de abajo son del escaneo anterior de {file}.", "Die Ergebnisse unten stammen aus dem früheren Scan von {file}.", "Les résultats ci-dessous proviennent de l'analyse précédente de {file}.", "I risultati qui sotto sono della scansione precedente di {file}.", "De resultaten hieronder komen uit de eerdere scan van {file}."],
    copy: ["Copy", "Copiar", "Kopieren", "Copier", "Copia", "Kopiëren"],
    copied: ["Copied", "Copiado", "Kopiert", "Copié", "Copiato", "Gekopieerd"],
    kevOffline: ["Not available", "No disponible", "Nicht verfügbar", "Indisponible", "Non disponibile", "Niet beschikbaar"],
    kevCatalog: ["Catalogue {v}", "Catálogo {v}", "Katalog {v}", "Catalogue {v}", "Catalogo {v}", "Catalogus {v}"],
    kevPartial: ["(incomplete)", "(incompleto)", "(unvollständig)", "(incomplet)", "(incompleto)", "(onvolledig)"],
    kevStale: ["(out of date)", "(desactualizado)", "(veraltet)", "(obsolète)", "(non aggiornato)", "(verouderd)"],
    kevFail: ["The KEV catalogue could not be loaded ({err}).", "No se ha podido cargar el catálogo KEV ({err}).", "Der KEV-Katalog konnte nicht geladen werden ({err}).", "Le catalogue KEV n'a pas pu être chargé ({err}).", "Impossibile caricare il catalogo KEV ({err}).", "De KEV-catalogus kon niet worden geladen ({err})."],
    kevShown: ["{n} of {m} entries match. The newest {k} are listed.", "Coinciden {n} de {m} entradas. Se muestran las {k} más recientes.", "{n} von {m} Einträgen passen. Die neuesten {k} werden angezeigt.", "{n} entrées sur {m} correspondent. Les {k} plus récentes sont affichées.", "{n} voci su {m} corrispondono. Sono elencate le {k} più recenti.", "{n} van {m} vermeldingen komen overeen. De nieuwste {k} worden getoond."],
    chkG1: ["The product itself", "El propio producto", "Das Produkt selbst", "Le produit lui-même", "Il prodotto stesso", "Het product zelf"],
    chkG2: ["Handling vulnerabilities", "Gestión de vulnerabilidades", "Umgang mit Schwachstellen", "Gestion des vulnérabilités", "Gestione delle vulnerabilità", "Omgaan met kwetsbaarheden"],
    chkG3: ["Documents and deadlines", "Documentos y plazos", "Dokumente und Fristen", "Documents et délais", "Documenti e scadenze", "Documenten en termijnen"],
    kevNone: ["No entry matches your search.", "Ninguna entrada coincide con tu búsqueda.", "Kein Eintrag entspricht Ihrer Suche.", "Aucune entrée ne correspond à votre recherche.", "Nessuna voce corrisponde alla ricerca.", "Geen vermelding komt overeen met uw zoekopdracht."],
    ransomYes: ["Known", "Conocido", "Bekannt", "Connu", "Noto", "Bekend"],
    ransomNo: ["Unknown", "Desconocido", "Unbekannt", "Inconnu", "Sconosciuto", "Onbekend"],
    sevCRITICAL: ["Critical", "Crítica", "Kritisch", "Critique", "Critica", "Kritiek"],
    sevHIGH: ["High", "Alta", "Hoch", "Élevée", "Alta", "Hoog"],
    sevMEDIUM: ["Medium", "Media", "Mittel", "Moyenne", "Media", "Gemiddeld"],
    sevLOW: ["Low", "Baja", "Niedrig", "Faible", "Bassa", "Laag"],
    sevUNKNOWN: ["Unrated", "Sin clasificar", "Nicht bewertet", "Non classée", "Non classificata", "Niet beoordeeld"],
    noFix: ["No fix published", "Sin corrección publicada", "Keine Korrektur veröffentlicht", "Aucun correctif publié", "Nessuna correzione pubblicata", "Geen oplossing gepubliceerd"],
    checkAdv: ["Check advisory", "Consulta el aviso", "Hinweis prüfen", "Consulter l'avis", "Consulta l'avviso", "Bekijk de melding"],
    planStillOpen: ["Proposed versions that still have open advisories on OSV: {l}. No newer fixed version is published for them.", "Versiones propuestas que todavía tienen avisos abiertos en OSV: {l}. No hay publicada otra versión posterior que los corrija.", "Vorgeschlagene Versionen mit weiterhin offenen Meldungen auf OSV: {l}. Eine neuere korrigierte Version ist nicht veröffentlicht.", "Versions proposées qui ont encore des avis ouverts sur OSV\u00a0: {l}. Aucune version ultérieure corrigée n'est publiée.", "Versioni proposte che hanno ancora avvisi aperti su OSV: {l}. Non è pubblicata una versione successiva corretta.", "Voorgestelde versies met nog openstaande meldingen op OSV: {l}. Er is geen nieuwere herstelde versie gepubliceerd."],
    planPre: ["The published fix is only in a test version: {l}. Choose a final version from the one shown in the plan. It is left out of the commands because this page cannot confirm that it exists.", "El arreglo publicado solo está en una versión de prueba: {l}. Elige una versión final a partir de la que indica el plan. No va en los comandos porque esta página no puede confirmar que exista.", "Die veröffentlichte Korrektur gibt es nur in einer Testversion: {l}. Wählen Sie eine endgültige Version ab der im Plan genannten. Sie fehlt in den Befehlen, weil diese Seite nicht bestätigen kann, dass es sie gibt.", "Le correctif publié n'existe que dans une version de test\u00a0: {l}. Choisissez une version finale à partir de celle du plan. Elle ne figure pas dans les commandes, car cette page ne peut pas confirmer qu'elle existe.", "La correzione pubblicata è solo in una versione di prova: {l}. Scegli una versione finale a partire da quella indicata nel piano. Non è nei comandi perché questa pagina non può confermare che esista.", "De gepubliceerde oplossing zit alleen in een testversie: {l}. Kies een definitieve versie vanaf de versie in het plan. Ze staat niet in de opdrachten, omdat deze pagina niet kan bevestigen dat ze bestaat."],
    planOld: ["Proposed versions whose free support has ended or ends within a year: {l}. If you are going to change version anyway, consider going straight to {x}.", "Versiones propuestas cuyo soporte gratuito ha terminado o acaba en menos de un año: {l}. Si vas a cambiar de versión, valora ir directamente a {x}.", "Vorgeschlagene Versionen, deren kostenloser Support beendet ist oder innerhalb eines Jahres endet: {l}. Wenn Sie ohnehin die Version wechseln, erwägen Sie den direkten Schritt zu {x}.", "Versions proposées dont le support gratuit est terminé ou se termine dans moins d'un an\u00a0: {l}. Si vous changez de version, envisagez de passer directement à {x}.", "Versioni proposte il cui supporto gratuito è finito o finisce entro un anno: {l}. Se devi cambiare versione, valuta di passare direttamente a {x}.", "Voorgestelde versies waarvan de gratis ondersteuning is gestopt of binnen een jaar stopt: {l}. Als u toch van versie verandert, overweeg dan direct over te stappen op {x}."],
    planSame: ["These packages only work together at the same version: {l}. Give that version to every other package of the same family that you use.", "Estos paquetes solo funcionan juntos con la misma versión: {l}. Pon esa versión también en los demás paquetes de la misma familia que uses.", "Diese Pakete funktionieren nur in derselben Version zusammen: {l}. Setzen Sie diese Version auch bei allen anderen Paketen derselben Familie, die Sie verwenden.", "Ces paquets ne fonctionnent ensemble qu'à la même version\u00a0: {l}. Mettez aussi cette version aux autres paquets de la même famille que vous utilisez.", "Questi pacchetti funzionano insieme solo con la stessa versione: {l}. Metti quella versione anche negli altri pacchetti della stessa famiglia che usi.", "Deze pakketten werken alleen samen met dezelfde versie: {l}. Geef ook de andere pakketten van dezelfde familie die u gebruikt die versie."],
    planJump: ["Big version jumps: {l}. They can break something in your app: read the release notes and test before publishing.", "Saltos grandes de versión: {l}. Pueden romper algo en tu aplicación: lee las notas de la versión y prueba antes de publicar.", "Große Versionssprünge: {l}. Sie können in Ihrer Anwendung etwas beschädigen: Lesen Sie die Versionshinweise und testen Sie vor der Veröffentlichung.", "Grands sauts de version\u00a0: {l}. Ils peuvent casser quelque chose dans votre application\u00a0: lisez les notes de version et testez avant de publier.", "Grandi salti di versione: {l}. Possono rompere qualcosa nella tua applicazione: leggi le note di versione e prova prima di pubblicare.", "Grote versiesprongen: {l}. Ze kunnen iets in uw applicatie breken: lees de release notes en test voordat u publiceert."],
    withinKev: ["That includes every one with known attacks.", "Incluye todos los que ya tienen ataques conocidos.", "Darunter sind alle mit bekannten Angriffen.", "Cela comprend tous ceux dont des attaques sont connues.", "Sono compresi tutti quelli con attacchi noti.", "Daar horen alle meldingen met bekende aanvallen bij."],
    withinNoKev: ["It does not close every one with known attacks.", "No corrige todos los que ya tienen ataques conocidos.", "Sie behebt nicht alle mit bekannten Angriffen.", "Elle ne corrige pas tous ceux dont des attaques sont connues.", "Non corregge tutti quelli con attacchi noti.", "Die versie verhelpt niet alle meldingen met bekende aanvallen."],
    planWithin: ["Without the big jump, {p} {v} closes {n} of its {m} advisories.", "Sin dar el salto, {p} {v} corrige {n} de sus {m} avisos.", "Ohne den großen Sprung behebt {p} {v} {n} von {m} Meldungen.", "Sans le grand saut, {p} {v} corrige {n} avis sur {m}.", "Senza il salto, {p} {v} corregge {n} avvisi su {m}.", "Zonder de grote sprong verhelpt {p} {v} {n} van de {m} meldingen."],
    cmdJump: ["Big version jump, test before publishing: {l}", "Salto grande de versión, prueba antes de publicar: {l}", "Großer Versionssprung, vor der Veröffentlichung testen: {l}", "Grand saut de version, à tester avant de publier\u00a0: {l}", "Grande salto di versione, prova prima di pubblicare: {l}", "Grote versiesprong, test voordat u publiceert: {l}"],
    nsHead: ["What to do now", "Qué hago ahora", "Was jetzt zu tun ist", "Que faire maintenant", "Cosa faccio adesso", "Wat u nu doet"],
    nsLeft: ["There is more to review in the plan below.", "Hay más puntos por revisar en el plan de abajo.", "Im Plan weiter unten gibt es noch mehr zu prüfen.", "Il reste des points à examiner dans le plan ci-dessous.", "Ci sono altri punti da verificare nel piano qui sotto.", "In het plan hieronder staat nog meer om na te gaan."],
    ns_retry: ["Scan again", "Repite el escaneo", "Scannen Sie erneut", "Relancez l'analyse", "Ripeti la scansione", "Scan opnieuw"],
    ns_retry_d: ["The vulnerability lookup failed, so this result says nothing about your packages yet.", "La consulta de vulnerabilidades ha fallado: este resultado todavía no dice nada sobre tus paquetes.", "Die Schwachstellenabfrage ist fehlgeschlagen: Dieses Ergebnis sagt noch nichts über Ihre Pakete aus.", "La recherche de vulnérabilités a échoué\u00a0: ce résultat ne dit encore rien sur vos paquets.", "La ricerca delle vulnerabilità non è riuscita: questo risultato non dice ancora nulla sui tuoi pacchetti.", "Het opzoeken van kwetsbaarheden is mislukt: dit resultaat zegt nog niets over uw pakketten."],
    ns_online: ["Look up the vulnerabilities", "Consulta las vulnerabilidades", "Schwachstellen abfragen", "Recherchez les vulnérabilités", "Cerca le vulnerabilità", "Zoek de kwetsbaarheden op"],
    ns_online_d: ["This scan was local, so nothing was looked up. Turn off Strictly Local mode and scan again if you want that answer.", "Este escaneo ha sido local y no ha consultado nada. Desactiva el modo estrictamente local y repítelo si quieres esa respuesta.", "Dieser Scan lief lokal, es wurde nichts abgefragt. Schalten Sie den streng lokalen Modus aus und scannen Sie erneut, wenn Sie diese Antwort möchten.", "Cette analyse était locale\u00a0: rien n'a été recherché. Désactivez le mode strictement local et relancez-la si vous voulez cette réponse.", "Questa scansione era locale e non ha cercato nulla. Disattiva la modalità strettamente locale e ripetila se vuoi questa risposta.", "Deze scan was lokaal, er is niets opgezocht. Zet de strikt lokale modus uit en scan opnieuw als u dat antwoord wilt."],
    ns_malicious: ["Malicious code: remove {p} today", "Código malicioso: quita hoy {p}", "Schadcode: Entfernen Sie {p} noch heute", "Code malveillant : retirez {p} dès aujourd'hui", "Codice malevolo: rimuovi oggi {p}", "Kwaadaardige code: verwijder {p} vandaag"],
    ns_malicious_d: ["It was published or altered to attack whoever installs it. Check the computers and servers where it was installed and change their passwords and keys.", "Se publicó o se alteró para atacar a quien lo instala. Revisa los ordenadores y servidores donde se instaló y cambia sus contraseñas y claves.", "Es wurde veröffentlicht oder verändert, um alle anzugreifen, die es installieren. Prüfen Sie die Computer und Server, auf denen es installiert wurde, und ändern Sie deren Passwörter und Schlüssel.", "Il a été publié ou modifié pour attaquer ceux qui l'installent. Vérifiez les ordinateurs et serveurs où il a été installé et changez leurs mots de passe et leurs clés.", "È stato pubblicato o alterato per attaccare chi lo installa. Controlla i computer e i server dove è stato installato e cambia password e chiavi.", "Het is gepubliceerd of aangepast om wie het installeert aan te vallen. Controleer de computers en servers waarop het is geïnstalleerd en wijzig de wachtwoorden en sleutels."],
    ns_exploited: ["Check today whether {p} affects you", "Comprueba hoy si te afecta {p}", "Prüfen Sie heute, ob Sie von {p} betroffen sind", "Vérifiez aujourd'hui si {p} vous concerne", "Controlla oggi se {p} ti riguarda", "Ga vandaag na of {p} u raakt"],
    ns_exploited_d: ["There are known real attacks. If that flaw is being exploited in your product, the manufacturer has 24 hours from learning it to send the early warning.", "Hay ataques reales conocidos. Si explotan ese fallo en tu producto, el fabricante tiene 24 horas desde que lo sabe para enviar el aviso temprano.", "Es gibt bekannte reale Angriffe. Wird diese Schwachstelle in Ihrem Produkt ausgenutzt, hat der Hersteller ab Kenntnis 24 Stunden für die Frühwarnung.", "Des attaques réelles sont connues. Si cette faille est exploitée dans votre produit, le fabricant a 24 heures après en avoir eu connaissance pour envoyer l'alerte précoce.", "Ci sono attacchi reali noti. Se quella falla viene sfruttata nel tuo prodotto, il fabbricante ha 24 ore da quando lo sa per inviare il preallarme.", "Er zijn echte aanvallen bekend. Wordt dat lek in uw product misbruikt, dan heeft de fabrikant 24 uur vanaf het moment dat hij het weet voor de vroegtijdige waarschuwing."],
    ns_partial: ["Repeat the scan", "Repite el escaneo", "Wiederholen Sie den Scan", "Recommencez l'analyse", "Ripeti la scansione", "Herhaal de scan"],
    ns_partial_d: ["Part of the lookup failed, so something may be missing from this result.", "Parte de la consulta ha fallado: puede faltar algo en este resultado.", "Ein Teil der Abfrage ist fehlgeschlagen: In diesem Ergebnis kann etwas fehlen.", "Une partie de la recherche a échoué\u00a0: il peut manquer quelque chose dans ce résultat.", "Parte della ricerca non è riuscita: in questo risultato può mancare qualcosa.", "Een deel van de opzoeking is mislukt: er kan iets ontbreken in dit resultaat."],
    ns_update: ["Update {p}", "Actualiza {p}", "Aktualisieren Sie {p}", "Mettez à jour {p}", "Aggiorna {p}", "Werk {p} bij"],
    ns_update_d: ["The fix does not need a big version jump. Update it and test your app.", "El arreglo no exige un salto grande de versión. Actualiza y prueba tu aplicación.", "Die Korrektur erfordert keinen großen Versionssprung. Aktualisieren Sie und testen Sie Ihre Anwendung.", "La correction n'exige pas de grand saut de version. Mettez à jour et testez votre application.", "La correzione non richiede un grande salto di versione. Aggiorna e prova la tua applicazione.", "De oplossing vereist geen grote versiesprong. Werk bij en test uw applicatie."],
    ns_jump: ["Plan the big jump of {p}", "Planifica el salto grande de {p}", "Planen Sie den großen Sprung von {p}", "Planifiez le grand saut de {p}", "Pianifica il grande salto di {p}", "Plan de grote sprong van {p}"],
    ns_jump_d: ["It can break something: read the release notes and test before publishing.", "Puede romper algo: lee las notas de la versión y prueba antes de publicar.", "Es kann etwas kaputtgehen: Lesen Sie die Versionshinweise und testen Sie vor der Veröffentlichung.", "Quelque chose peut casser\u00a0: lisez les notes de version et testez avant de publier.", "Può rompere qualcosa: leggi le note di versione e prova prima di pubblicare.", "Er kan iets breken: lees de release notes en test voordat u publiceert."],
    ns_nofix: ["Decide what to do with {p}", "Decide qué hacer con {p}", "Entscheiden Sie, was mit {p} geschieht", "Décidez quoi faire de {p}", "Decidi cosa fare con {p}", "Beslis wat u met {p} doet"],
    ns_nofix_d: ["No fixed version is published. Look for an alternative or limit its use, and write down the reason.", "No hay publicada una versión corregida. Busca una alternativa o limita su uso, y anota el motivo.", "Es ist keine korrigierte Version veröffentlicht. Suchen Sie eine Alternative oder schränken Sie die Nutzung ein, und notieren Sie den Grund.", "Aucune version corrigée n'est publiée. Cherchez une alternative ou limitez son usage, et notez la raison.", "Non è pubblicata una versione corretta. Cerca un'alternativa o limitane l'uso, e annota il motivo.", "Er is geen herstelde versie gepubliceerd. Zoek een alternatief of beperk het gebruik, en noteer de reden."],
    ns_check: ["Read the advisory for {p}", "Lee el aviso de {p}", "Lesen Sie die Meldung zu {p}", "Lisez l'avis concernant {p}", "Leggi l'avviso su {p}", "Lees de melding over {p}"],
    ns_check_d: ["It does not say clearly which version fixes it.", "No indica con claridad qué versión lo corrige.", "Sie nennt nicht eindeutig, welche Version das Problem behebt.", "Il n'indique pas clairement quelle version corrige le problème.", "Non indica con chiarezza quale versione lo corregge.", "Er staat niet duidelijk in welke versie het verhelpt."],
    ns_lock: ["Load a file with exact versions", "Carga un archivo con versiones exactas", "Laden Sie eine Datei mit genauen Versionen", "Chargez un fichier avec des versions exactes", "Carica un file con le versioni esatte", "Laad een bestand met exacte versies"],
    ns_lock_d: ["Without an exact version these could not be checked: {p}.", "Sin versión exacta no se han podido comprobar: {p}.", "Ohne genaue Version konnten diese nicht geprüft werden: {p}.", "Sans version exacte, ces paquets n'ont pas pu être vérifiés\u00a0: {p}.", "Senza versione esatta non è stato possibile controllare: {p}.", "Zonder exacte versie konden deze niet worden gecontroleerd: {p}."],
    ns_uncovered: ["Look at what this scan left out", "Mira lo que este escaneo ha dejado fuera", "Sehen Sie nach, was dieser Scan auslässt", "Regardez ce que cette analyse a laissé de côté", "Guarda cosa ha lasciato fuori questa scansione", "Bekijk wat deze scan heeft overgeslagen"],
    ns_uncovered_d: ["The result says nothing about those components. The list gives the reason for each one and what you can do.", "El resultado no dice nada de esos componentes. La lista da el motivo de cada uno y qué puedes hacer.", "Das Ergebnis sagt nichts über diese Komponenten aus. Die Liste nennt jeweils den Grund und was Sie tun können.", "Le résultat ne dit rien de ces composants. La liste donne la raison pour chacun et ce que vous pouvez faire.", "Il risultato non dice nulla di quei componenti. L'elenco indica il motivo di ciascuno e cosa puoi fare.", "Het resultaat zegt niets over die componenten. De lijst geeft per component de reden en wat u kunt doen."],
    ns_again: ["Load the updated file", "Carga el archivo actualizado", "Laden Sie die aktualisierte Datei", "Chargez le fichier mis à jour", "Carica il file aggiornato", "Laad het bijgewerkte bestand"],
    ns_again_d: ["That confirms which advisories are gone and which remain.", "Así confirmas qué avisos han desaparecido y cuáles quedan.", "So sehen Sie, welche Meldungen verschwunden sind und welche bleiben.", "Vous verrez ainsi quels avis ont disparu et lesquels restent.", "Così verifichi quali avvisi sono spariti e quali restano.", "Zo ziet u welke meldingen verdwenen zijn en welke overblijven."],
    ns_keep: ["Save the SBOM of this version", "Guarda el SBOM de esta versión", "Speichern Sie die SBOM dieser Version", "Conservez le SBOM de cette version", "Salva la SBOM di questa versione", "Bewaar de SBOM van deze versie"],
    ns_keep_d: ["It is the list of parts of your product, and the CRA asks for one in the technical documentation.", "Es la lista de componentes de tu producto, y el CRA pide una en la documentación técnica.", "Sie ist die Komponentenliste Ihres Produkts, und der CRA verlangt eine in der technischen Dokumentation.", "C'est la liste des composants de votre produit, et le CRA en demande une dans la documentation technique.", "È l'elenco dei componenti del tuo prodotto, e il CRA ne chiede uno nella documentazione tecnica.", "Het is de componentenlijst van uw product, en de CRA vraagt er een in de technische documentatie."],
    ns_repeat: ["Check again every week", "Vuelve a comprobarlo cada semana", "Prüfen Sie jede Woche erneut", "Vérifiez à nouveau chaque semaine", "Ricontrolla ogni settimana", "Controleer het elke week opnieuw"],
    ns_repeat_d: ["New advisories appear even if you change nothing.", "Aparecen avisos nuevos aunque no cambies nada.", "Neue Meldungen erscheinen, auch wenn Sie nichts ändern.", "De nouveaux avis paraissent même si vous ne changez rien.", "Escono nuovi avvisi anche se non cambi nulla.", "Er verschijnen nieuwe meldingen, ook als u niets wijzigt."],
    nsGo_notice: ["See the notice", "Ver el aviso", "Hinweis ansehen", "Voir l'avis", "Vedi l'avviso", "Bericht bekijken"],
    nsGo_command: ["Copy command", "Copiar comando", "Befehl kopieren", "Copier la commande", "Copia comando", "Opdracht kopiëren"],
    nsGo_plan: ["See it in the plan", "Ver en el plan", "Im Plan ansehen", "Voir dans le plan", "Vedi nel piano", "Bekijk in het plan"],
    nsGo_notes: ["See what to do", "Ver qué hacer", "Vorgehen ansehen", "Voir quoi faire", "Vedi cosa fare", "Bekijk wat te doen"],
    nsGo_file: ["Choose file", "Elegir archivo", "Datei wählen", "Choisir un fichier", "Scegli file", "Bestand kiezen"],
    nsGo_sbom: ["Download SBOM", "Descargar SBOM", "SBOM herunterladen", "Télécharger le SBOM", "Scarica SBOM", "SBOM downloaden"],
    nsGo_calendar: ["Download reminder", "Descargar recordatorio", "Erinnerung herunterladen", "Télécharger le rappel", "Scarica promemoria", "Herinnering downloaden"],
    planUnchecked: ["Proposed versions not checked on OSV: {l}. Scan again before upgrading.", "Versiones propuestas sin comprobar en OSV: {l}. Vuelve a escanear antes de actualizar.", "Vorgeschlagene Versionen, die nicht auf OSV geprüft wurden: {l}. Scannen Sie vor der Aktualisierung erneut.", "Versions proposées non vérifiées sur OSV\u00a0: {l}. Relancez l'analyse avant la mise à jour.", "Versioni proposte non verificate su OSV: {l}. Ripeti la scansione prima di aggiornare.", "Voorgestelde versies die niet op OSV zijn gecontroleerd: {l}. Scan opnieuw voordat je upgradet."],
    kevTag: ["KEV · check Art. 14", "KEV · revisar Art. 14", "KEV · Art. 14 prüfen", "KEV · vérifier Art. 14", "KEV · verifica Art. 14", "KEV · Art. 14 nagaan"],
    kevTagTitle: ["Exploited in real attacks according to CISA. Check whether it can be exploited in your product.", "Explotada en ataques reales según CISA. Comprueba si se puede explotar en tu producto.", "Laut CISA in realen Angriffen ausgenutzt. Prüfen Sie, ob sie in Ihrem Produkt ausnutzbar ist.", "Exploitée dans des attaques réelles selon la CISA. Vérifiez si elle est exploitable dans votre produit.", "Sfruttata in attacchi reali secondo CISA. Verifica se è sfruttabile nel tuo prodotto.", "Volgens CISA misbruikt bij echte aanvallen. Ga na of dit in uw product mogelijk is."],
    no: ["No", "No", "Nein", "Non", "No", "Nee"],
    vexIn: ["In triage", "En revisión", "In Prüfung", "En cours d'examen", "In esame", "In beoordeling"],
    planAside: ["Review advisories already settled ({n})", "Revisar los avisos ya decididos ({n})", "Bereits entschiedene Meldungen ansehen ({n})", "Revoir les alertes déjà tranchées ({n})", "Rivedi gli avvisi già decisi ({n})", "Meldingen met een besluit bekijken ({n})"],
    vexAff: ["Affected", "Afecta", "Betroffen", "Affecté", "Interessato", "Getroffen"],
    vexNot: ["Not affected", "No afecta", "Nicht betroffen", "Non affecté", "Non interessato", "Niet getroffen"],
    vexFixed: ["Fixed (declared)", "Corregida (declarado)", "Behoben (erklärt)", "Corrigé (déclaré)", "Corretto (dichiarato)", "Opgelost (verklaard)"],
    cellFix: ["Fixed in", "Corregido en", "Behoben in", "Corrigé dans", "Corretto in", "Opgelost in"],
    pageNow: ["Advisories {from} to {to} of {n}. Page {page} of {pages}", "Avisos {from} a {to} de {n}. Página {page} de {pages}", "Meldungen {from} bis {to} von {n}. Seite {page} von {pages}", "Avis {from} à {to} sur {n}. Page {page} sur {pages}", "Avvisi da {from} a {to} su {n}. Pagina {page} di {pages}", "Meldingen {from} tot {to} van {n}. Pagina {page} van {pages}"],
    pagePrev: ["Previous", "Anterior", "Zurück", "Précédente", "Precedente", "Vorige"],
    pageNext: ["Next", "Siguiente", "Weiter", "Suivante", "Successiva", "Volgende"],
    cellAdded: ["Listed on", "En la lista desde", "Gelistet seit", "Répertoriée le", "In elenco dal", "Op de lijst sinds"],
    cellKev: ["Known exploited", "Explotada", "Ausgenutzt", "Exploitée", "Sfruttata", "Uitgebuit"],
    vexLabel: ["VEX status", "Estado VEX", "VEX-Status", "Statut VEX", "Stato VEX", "VEX-status"],
    heBtn: ["Help me decide", "Ayúdame a decidir", "Entscheidungshilfe", "M'aider à décider", "Aiutami a decidere", "Help mij kiezen"],
    heTitle: ["Does {id} affect your product?", "¿{id} afecta a tu producto?", "Betrifft {id} Ihr Produkt?", "{id} concerne-t-elle votre produit\u00a0?", "{id} riguarda il tuo prodotto?", "Raakt {id} uw product?"],
    heIntro: ["Answer what you know about {p}. CRAComply has not looked at your code, so the decision is yours.", "Responde lo que sepas de {p}. CRAComply no ha mirado tu código, así que la decisión es tuya.", "Beantworten Sie, was Sie über {p} wissen. CRAComply hat Ihren Code nicht angesehen, die Entscheidung liegt bei Ihnen.", "Répondez selon ce que vous savez de {p}. CRAComply n'a pas regardé votre code\u00a0: la décision vous revient.", "Rispondi con quello che sai di {p}. CRAComply non ha guardato il tuo codice, quindi la decisione è tua.", "Beantwoord wat u weet over {p}. CRAComply heeft uw code niet bekeken, dus de beslissing is aan u."],
    cuAsk: ["Does your code import these packages? The project folder is read on this device and nothing is sent.", "¿Tu código importa estos paquetes? La carpeta del proyecto se lee en este dispositivo y no se envía nada.", "Importiert Ihr Code diese Pakete? Der Projektordner wird auf diesem Gerät gelesen, nichts wird gesendet.", "Votre code importe-t-il ces paquets\u00a0? Le dossier du projet est lu sur cet appareil et rien n'est envoyé.", "Il tuo codice importa questi pacchetti? La cartella del progetto viene letta su questo dispositivo e non viene inviato nulla.", "Importeert uw code deze pakketten? De projectmap wordt op dit apparaat gelezen en er wordt niets verstuurd."],
    cuBtn: ["Look in my code", "Mirar en mi código", "In meinem Code nachsehen", "Regarder dans mon code", "Guarda nel mio codice", "In mijn code kijken"],
    cuBusy: ["Reading your code…", "Leyendo tu código…", "Ihr Code wird gelesen…", "Lecture de votre code…", "Lettura del codice…", "Uw code wordt gelezen…"],
    cuSum: ["Code files read: {n}. Packages with advisories that they import: {u} of {t}.", "Archivos de código leídos: {n}. Paquetes con avisos que importan: {u} de {t}.", "Gelesene Codedateien: {n}. Darin importierte Pakete mit Meldungen: {u} von {t}.", "Fichiers de code lus\u00a0: {n}. Paquets avec avis qu'ils importent\u00a0: {u} sur {t}.", "File di codice letti: {n}. Pacchetti con avvisi che importano: {u} su {t}.", "Gelezen codebestanden: {n}. Pakketten met meldingen die ze importeren: {u} van {t}."],
    cuCare: ["This is a clue, not proof: a package can be used without being imported.", "Es una pista, no una prueba: un paquete puede usarse sin que se importe.", "Das ist ein Hinweis, kein Beweis: Ein Paket kann auch ohne Import genutzt werden.", "C'est un indice, pas une preuve\u00a0: un paquet peut servir sans être importé.", "È un indizio, non una prova: un pacchetto può essere usato senza essere importato.", "Dit is een aanwijzing, geen bewijs: een pakket kan ook zonder import worden gebruikt."],
    cuYes: ["Imported in {n} files of your code: {l}.", "Importado en {n} archivos de tu código: {l}.", "In {n} Dateien Ihres Codes importiert: {l}.", "Importé dans {n} fichiers de votre code\u00a0: {l}.", "Importato in {n} file del tuo codice: {l}.", "Geïmporteerd in {n} bestanden van uw code: {l}."],
    cuVia: ["Comes with {p}, imported in {n} files of your code: {l}.", "Llega con {p}, importado en {n} archivos de tu código: {l}.", "Kommt mit {p}, in {n} Dateien Ihres Codes importiert: {l}.", "Arrive avec {p}, importé dans {n} fichiers de votre code\u00a0: {l}.", "Arriva con {p}, importato in {n} file del tuo codice: {l}.", "Komt mee met {p}, geïmporteerd in {n} bestanden van uw code: {l}."],
    cuShortVia: ["your code imports the package that brings it", "tu código importa el paquete que lo trae", "Ihr Code importiert das Paket, das es mitbringt", "votre code importe le paquet qui l'amène", "il tuo codice importa il pacchetto che lo porta", "uw code importeert het pakket dat het meebrengt"],
    cuSumVia: ["Brought in by a package your code imports: {m} more.", "Traídos por un paquete que tu código importa: {m} más.", "Durch ein importiertes Paket mitgebracht: {m} weitere.", "Amenés par un paquet que votre code importe\u00a0: {m} de plus.", "Portati da un pacchetto che il tuo codice importa: altri {m}.", "Meegebracht door een pakket dat uw code importeert: nog {m}."],
    cuNo: ["No import of it seen in {n} code files. It may be used another way, from a script or a configuration file: check before you decide.", "No se ha visto importado en {n} archivos de código. Puede usarse de otra forma, desde un script o un archivo de configuración: compruébalo antes de decidir.", "In {n} Codedateien wurde kein Import gefunden. Das Paket kann anders genutzt werden, etwa durch ein Skript oder eine Konfigurationsdatei: Prüfen Sie das, bevor Sie entscheiden.", "Aucun import trouvé dans {n} fichiers de code. Il peut servir autrement, par un script ou un fichier de configuration\u00a0: vérifiez avant de décider.", "Nessuna importazione trovata in {n} file di codice. Può essere usato in altro modo, da uno script o da un file di configurazione: verifica prima di decidere.", "Geen import gevonden in {n} codebestanden. Het kan anders worden gebruikt, via een script of een configuratiebestand: controleer dat voordat u beslist."],
    cuNoPy: ["In Python the import name can differ from the package name.", "En Python el nombre al importar puede no ser el del paquete.", "In Python kann der Importname vom Paketnamen abweichen.", "En Python, le nom d'import peut différer du nom du paquet.", "In Python il nome importato può essere diverso da quello del pacchetto.", "In Python kan de importnaam afwijken van de pakketnaam."],
    cuNone: ["This folder has no code in the languages of these packages.", "Esta carpeta no tiene código en los lenguajes de estos paquetes.", "Dieser Ordner enthält keinen Code in den Sprachen dieser Pakete.", "Ce dossier ne contient pas de code dans les langages de ces paquets.", "Questa cartella non contiene codice nei linguaggi di questi pacchetti.", "Deze map bevat geen code in de talen van deze pakketten."],
    cuShortYes: ["imported in your code", "importado en tu código", "in Ihrem Code importiert", "importé dans votre code", "importato nel tuo codice", "geïmporteerd in uw code"],
    cuShortNo: ["no import seen", "sin importación vista", "kein Import gefunden", "aucun import trouvé", "nessuna importazione trovata", "geen import gevonden"],
    cuBig: ["Only part of the folder was read, because it holds too many files.", "Solo se ha leído una parte de la carpeta, porque tiene demasiados archivos.", "Nur ein Teil des Ordners wurde gelesen, weil er zu viele Dateien enthält.", "Seule une partie du dossier a été lue, car il contient trop de fichiers.", "È stata letta solo una parte della cartella, perché contiene troppi file.", "Slechts een deel van de map is gelezen, omdat die te veel bestanden bevat."],
    cuSkip: ["Not read, too large or not readable: {m}.", "Sin leer, por tamaño o por un error: {m}.", "Nicht gelesen, zu groß oder nicht lesbar: {m}.", "Non lus, trop gros ou illisibles\u00a0: {m}.", "Non letti, troppo grandi o illeggibili: {m}.", "Niet gelezen, te groot of onleesbaar: {m}."],
    heIntroCode: ["Answer what you know about {p}. The decision is yours.", "Responde lo que sepas de {p}. La decisión es tuya.", "Beantworten Sie, was Sie über {p} wissen. Die Entscheidung liegt bei Ihnen.", "Répondez selon ce que vous savez de {p}. La décision vous revient.", "Rispondi con quello che sai di {p}. La decisione è tua.", "Beantwoord wat u weet over {p}. De beslissing is aan u."],
    heAdv: ["Read the advisory", "Leer el aviso", "Meldung lesen", "Lire l'alerte", "Leggi l'avviso", "Melding lezen"],
    heQ_in: ["Is this package part of what you deliver?", "¿Este paquete forma parte de lo que entregas?", "Ist dieses Paket Teil dessen, was Sie ausliefern?", "Ce paquet fait-il partie de ce que vous livrez\u00a0?", "Questo pacchetto fa parte di ciò che consegni?", "Zit dit pakket in wat u levert?"],
    heH_in: ["Answer no if you only use it to build or test.", "Responde que no si solo lo usas para compilar o probar.", "Nein, wenn Sie es nur zum Bauen oder Testen verwenden.", "Répondez non s'il ne sert qu'à compiler ou à tester.", "Rispondi no se lo usi solo per compilare o provare.", "Antwoord nee als u het alleen gebruikt om te bouwen of te testen."],
    heQ_used: ["Does your product use the part that has the flaw?", "¿Tu producto usa la parte que tiene el fallo?", "Verwendet Ihr Produkt den fehlerhaften Teil?", "Votre produit utilise-t-il la partie qui contient la faille\u00a0?", "Il tuo prodotto usa la parte che ha il difetto?", "Gebruikt uw product het deel met de fout?"],
    heH_used: ["The advisory usually names the function or option. Search for it in your code, and remember that another package may call it too.", "El aviso suele nombrar la función o la opción. Búscala en tu código y recuerda que también puede llamarla otro paquete.", "Die Meldung nennt meist die Funktion oder Option. Suchen Sie danach in Ihrem Code; auch ein anderes Paket kann sie aufrufen.", "L'alerte nomme en général la fonction ou l'option. Cherchez-la dans votre code, et pensez qu'un autre paquet peut aussi l'appeler.", "L'avviso di solito indica la funzione o l'opzione. Cercala nel tuo codice e ricorda che può chiamarla anche un altro pacchetto.", "De melding noemt meestal de functie of optie. Zoek die in uw code en bedenk dat ook een ander pakket die kan aanroepen."],
    heQ_reach: ["Can someone attacking your product get their data to that part?", "¿Alguien que ataque tu producto puede hacer llegar sus datos a esa parte?", "Kann ein Angreifer eigene Daten bis zu diesem Teil bringen?", "Un attaquant peut-il faire parvenir ses données jusqu'à cette partie\u00a0?", "Chi attacca il tuo prodotto può far arrivare i suoi dati a quella parte?", "Kan een aanvaller eigen gegevens bij dat deel krijgen?"],
    heH_reach: ["Think of forms, uploaded files, network requests and messages from other systems.", "Piensa en formularios, archivos subidos, peticiones de red y mensajes de otros sistemas.", "Denken Sie an Formulare, hochgeladene Dateien, Netzwerkanfragen und Nachrichten anderer Systeme.", "Pensez aux formulaires, aux fichiers envoyés, aux requêtes réseau et aux messages d'autres systèmes.", "Pensa a moduli, file caricati, richieste di rete e messaggi di altri sistemi.", "Denk aan formulieren, geüploade bestanden, netwerkverzoeken en berichten van andere systemen."],
    heQ_guard: ["Does your product already block this attack in another way?", "¿Tu producto ya bloquea este ataque de otra manera?", "Verhindert Ihr Produkt diesen Angriff bereits auf andere Weise?", "Votre produit bloque-t-il déjà cette attaque d'une autre façon\u00a0?", "Il tuo prodotto blocca già questo attacco in un altro modo?", "Houdt uw product deze aanval al op een andere manier tegen?"],
    heH_guard: ["It has to be inside your product and customers must not be able to switch it off. An outside firewall does not count.", "Tiene que estar dentro de tu producto y el cliente no debe poder desactivarlo. Un cortafuegos externo no cuenta.", "Der Schutz muss im Produkt selbst stecken und darf für Kunden nicht abschaltbar sein. Eine externe Firewall zählt nicht.", "La protection doit être dans votre produit, sans que le client puisse la désactiver. Un pare-feu externe ne compte pas.", "Deve essere dentro il tuo prodotto e il cliente non deve poterla disattivare. Un firewall esterno non conta.", "De bescherming moet in uw product zelf zitten en klanten mogen die niet kunnen uitzetten. Een externe firewall telt niet."],
    heYes: ["Yes", "Sí", "Ja", "Oui", "Sì", "Ja"],
    heUnsure: ["Not sure", "No lo sé", "Weiß ich nicht", "Je ne sais pas", "Non lo so", "Weet ik niet"],
    heR_not_affected: ["From your answers, it does not affect you", "Según tus respuestas, no te afecta", "Nach Ihren Antworten sind Sie nicht betroffen", "D'après vos réponses, vous n'êtes pas concerné", "Secondo le tue risposte, non ti riguarda", "Volgens uw antwoorden raakt het u niet"],
    heR_affected: ["From your answers, it does affect you", "Según tus respuestas, sí te afecta", "Nach Ihren Antworten sind Sie betroffen", "D'après vos réponses, vous êtes concerné", "Secondo le tue risposte, ti riguarda", "Volgens uw antwoorden raakt het u wel"],
    heR_under_investigation: ["Keep it in triage until you find this out", "Déjalo en revisión hasta averiguar esto", "In Prüfung lassen, bis Folgendes geklärt ist", "Laissez-la en cours d'examen le temps d'éclaircir ceci", "Lascialo in esame finché non chiarisci questo", "Laat het in beoordeling tot u dit weet"],
    heW_component_not_present: ["The package is not in what you deliver.", "El paquete no está en lo que entregas.", "Das Paket ist nicht Teil Ihrer Auslieferung.", "Le paquet n'est pas dans ce que vous livrez.", "Il pacchetto non è in ciò che consegni.", "Het pakket zit niet in wat u levert."],
    heW_vulnerable_code_not_in_execute_path: ["Your product does not use the part with the flaw.", "Tu producto no usa la parte con el fallo.", "Ihr Produkt verwendet den fehlerhaften Teil nicht.", "Votre produit n'utilise pas la partie contenant la faille.", "Il tuo prodotto non usa la parte con il difetto.", "Uw product gebruikt het deel met de fout niet."],
    heW_vulnerable_code_cannot_be_controlled_by_adversary: ["An attacker cannot get their data to that part.", "Un atacante no puede hacer llegar sus datos a esa parte.", "Ein Angreifer kommt mit seinen Daten nicht bis zu diesem Teil.", "Un attaquant ne peut pas faire parvenir ses données à cette partie.", "Un attaccante non può far arrivare i suoi dati a quella parte.", "Een aanvaller krijgt geen gegevens bij dat deel."],
    heW_inline_mitigations_already_exist: ["Your product already blocks the attack.", "Tu producto ya bloquea el ataque.", "Ihr Produkt verhindert den Angriff bereits.", "Votre produit bloque déjà l'attaque.", "Il tuo prodotto blocca già l'attacco.", "Uw product houdt de aanval al tegen."],
    heW_vulnerable_code_not_present: ["The part with the flaw is not in what you deliver.", "La parte con el fallo no está en lo que entregas.", "Der fehlerhafte Teil ist nicht in Ihrer Auslieferung enthalten.", "La partie qui contient la faille n'est pas dans ce que vous livrez.", "La parte con il difetto non è in ciò che consegni.", "Het deel met de fout zit niet in wat u levert."],
    vsHead: ["What your suppliers say", "Lo que dicen tus proveedores", "Was Ihre Lieferanten sagen", "Ce que disent vos fournisseurs", "Cosa dicono i tuoi fornitori", "Wat uw leveranciers zeggen"],
    vsWhy: ["These answers come from the VEX files you added. CRAComply does not check who wrote them, and nothing changes until you accept an answer.", "Estas respuestas vienen de los archivos VEX que has añadido. CRAComply no comprueba quién los escribió, y nada cambia hasta que aceptes una respuesta.", "Diese Antworten stammen aus den VEX-Dateien, die Sie hinzugefügt haben. CRAComply prüft nicht, wer sie geschrieben hat, und nichts ändert sich, bis Sie eine Antwort übernehmen.", "Ces réponses viennent des fichiers VEX que vous avez ajoutés. CRAComply ne vérifie pas qui les a écrits, et rien ne change tant que vous n'acceptez pas une réponse.", "Queste risposte vengono dai file VEX che hai aggiunto. CRAComply non verifica chi li ha scritti e nulla cambia finché non accetti una risposta.", "Deze antwoorden komen uit de VEX-bestanden die u hebt toegevoegd. CRAComply controleert niet wie ze heeft geschreven, en er verandert niets totdat u een antwoord overneemt."],
    vsReview: ["Review", "Revisar", "Prüfen", "Examiner", "Esamina", "Bekijken"],
    vsAll: ["You have already decided every advisory that has an answer.", "Ya has decidido todos los avisos que tienen respuesta.", "Sie haben alle Meldungen mit einer Antwort bereits entschieden.", "Vous avez déjà décidé toutes les alertes qui ont une réponse.", "Hai già deciso tutti gli avvisi che hanno una risposta.", "U hebt alle meldingen met een antwoord al beoordeeld."],
    vsNone: ["No answer is about your current advisories.", "Ninguna respuesta trata de tus avisos actuales.", "Keine Antwort betrifft Ihre aktuellen Meldungen.", "Aucune réponse ne concerne vos alertes actuelles.", "Nessuna risposta riguarda i tuoi avvisi attuali.", "Geen enkel antwoord gaat over uw huidige meldingen."],
    vsRest: ["Answers about other packages, versions or vulnerabilities, not used: {n}.", "Respuestas sobre otros paquetes, versiones o vulnerabilidades, sin usar: {n}.", "Antworten zu anderen Paketen, Versionen oder Schwachstellen, nicht verwendet: {n}.", "Réponses sur d'autres paquets, versions ou vulnérabilités, non utilisées\u00a0: {n}.", "Risposte su altri pacchetti, versioni o vulnerabilità, non usate: {n}.", "Antwoorden over andere pakketten, versies of kwetsbaarheden, niet gebruikt: {n}."],
    vsSays: ["{by} says: {status}", "{by} dice: {status}", "{by} sagt: {status}", "{by} dit\u00a0: {status}", "{by} dice: {status}", "{by} zegt: {status}"],
    vsNoName: ["Author not stated", "Autor sin indicar", "Verfasser nicht angegeben", "Auteur non indiqué", "Autore non indicato", "Auteur niet vermeld"],
    vsInside: ["Said about this product: {p}. Check that you use the package in the same way.", "Lo dice sobre este producto: {p}. Comprueba que usas el paquete de la misma manera.", "Gilt für dieses Produkt: {p}. Prüfen Sie, ob Sie das Paket genauso verwenden.", "Concerne ce produit\u00a0: {p}. Vérifiez que vous utilisez le paquet de la même façon.", "Riguarda questo prodotto: {p}. Verifica di usare il pacchetto allo stesso modo.", "Gaat over dit product: {p}. Controleer of u het pakket op dezelfde manier gebruikt."],
    vsUse: ["Use this answer", "Usar esta respuesta", "Diese Antwort übernehmen", "Utiliser cette réponse", "Usa questa risposta", "Dit antwoord overnemen"],
    epHead: ["Decisions from another version", "Decisiones de otra versión", "Entscheidungen zu einer anderen Version", "Décisions prises pour une autre version", "Decisioni prese per un'altra versione", "Beslissingen bij een andere versie"],
    epWhy: ["You already looked at these advisories in an earlier scan. The package or your product has changed since, so check that the reason still holds.", "Ya revisaste estos avisos en un escaneo anterior. Desde entonces ha cambiado el paquete o tu producto: comprueba que el motivo sigue siendo válido.", "Diese Meldungen haben Sie in einem früheren Scan schon geprüft. Seitdem hat sich das Paket oder Ihr Produkt geändert: Prüfen Sie, ob der Grund noch gilt.", "Vous avez déjà examiné ces alertes lors d'une analyse précédente. Depuis, le paquet ou votre produit a changé : vérifiez que la raison est toujours valable.", "Hai già esaminato questi avvisi in una scansione precedente. Da allora il pacchetto o il tuo prodotto è cambiato: controlla che il motivo sia ancora valido.", "U hebt deze meldingen al bekeken in een eerdere scan. Sindsdien is het pakket of uw product veranderd: controleer of de reden nog klopt."],
    epSays: ["With version {v} you decided: {status}", "Con la versión {v} decidiste: {status}", "Bei Version {v} haben Sie entschieden: {status}", "Avec la version {v}, vous aviez décidé : {status}", "Con la versione {v} avevi deciso: {status}", "Bij versie {v} besloot u: {status}"],
    epUse: ["It still holds", "Sigue siendo válida", "Gilt weiterhin", "Toujours valable", "È ancora valida", "Klopt nog steeds"],
    vsNoWhy: ["It does not give one of the standard VEX reasons. Answer the questions to settle it yourself.", "No da uno de los motivos estándar de VEX. Responde a las preguntas para decidirlo tú.", "Es fehlt eine der standardisierten VEX-Begründungen. Beantworten Sie die Fragen, um selbst zu entscheiden.", "Elle ne donne pas l'un des motifs standard de VEX. Répondez aux questions pour trancher vous-même.", "Non indica uno dei motivi standard di VEX. Rispondi alle domande per decidere tu.", "Er staat geen standaard VEX-reden bij. Beantwoord de vragen om het zelf te beslissen."],
    vsNote: ["According to {by}{when}.", "Según {by}{when}.", "Laut {by}{when}.", "Selon {by}{when}.", "Secondo {by}{when}.", "Volgens {by}{when}."],
    vsNoteIn: ["Product: {p}.", "Producto: {p}.", "Produkt: {p}.", "Produit\u00a0: {p}.", "Prodotto: {p}.", "Product: {p}."],
    vsFirst: ["{file} only has answers about vulnerabilities. Load your package list first, then add this file again.", "{file} solo tiene respuestas sobre vulnerabilidades. Carga primero tu lista de paquetes y vuelve a añadir este archivo.", "{file} enthält nur Antworten zu Schwachstellen. Laden Sie zuerst Ihre Paketliste und fügen Sie diese Datei dann erneut hinzu.", "{file} contient seulement des réponses sur des vulnérabilités. Chargez d'abord votre liste de paquets, puis ajoutez de nouveau ce fichier.", "{file} contiene solo risposte sulle vulnerabilità. Carica prima il tuo elenco di pacchetti e poi aggiungi di nuovo questo file.", "{file} bevat alleen antwoorden over kwetsbaarheden. Laad eerst uw pakketlijst en voeg dit bestand daarna opnieuw toe."],
    vsDone: ["Supplier answers added from {file}. Your advisories with an answer: {n}.", "Respuestas del proveedor añadidas desde {file}. Avisos tuyos con respuesta: {n}.", "Antworten des Lieferanten aus {file} hinzugefügt. Ihre Meldungen mit Antwort: {n}.", "Réponses du fournisseur ajoutées depuis {file}. Vos alertes avec une réponse\u00a0: {n}.", "Risposte del fornitore aggiunte da {file}. I tuoi avvisi con risposta: {n}.", "Antwoorden van de leverancier toegevoegd uit {file}. Uw meldingen met een antwoord: {n}."],
    heFix: ["Update it or apply the measure in the fix plan.", "Actualízalo o aplica la medida del plan de corrección.", "Aktualisieren Sie es oder setzen Sie die Maßnahme aus dem Behebungsplan um.", "Mettez-le à jour ou appliquez la mesure du plan de correction.", "Aggiornalo o applica la misura del piano di correzione.", "Werk het bij of pas de maatregel uit het herstelplan toe."],
    heKev: ["Attackers are already using it. Check now with the Article 14 deadline calculator whether you have to report it: the first warning is due within 24 hours of finding out.", "Ya hay ataques con este fallo. Mira ahora en la calculadora de plazos del artículo 14 si tienes que notificarlo: el primer aviso es en 24 horas desde que lo sabes.", "Die Schwachstelle wird bereits ausgenutzt. Prüfen Sie jetzt im Fristenrechner für Artikel 14, ob Sie melden müssen: Die Frühwarnung ist binnen 24 Stunden nach Kenntnis fällig.", "Des attaques l'exploitent déjà. Vérifiez maintenant avec le calculateur de délais de l'article 14 si vous devez la notifier\u00a0: la première alerte est due dans les 24 heures après en avoir eu connaissance.", "È già sfruttata in attacchi reali. Controlla ora con il calcolatore delle scadenze dell'articolo 14 se devi notificarla: il primo avviso va dato entro 24 ore da quando lo sai.", "Aanvallers gebruiken het al. Kijk nu met de termijncalculator voor artikel 14 of u moet melden: de eerste waarschuwing moet binnen 24 uur nadat u het weet."],
    heEvid: ["How did you check it?", "¿Cómo lo has comprobado?", "Wie haben Sie das geprüft?", "Comment l'avez-vous vérifié\u00a0?", "Come l'hai verificato?", "Hoe hebt u dit nagegaan?"],
    heEvidH: ["For example, the file you looked at, the test you ran or who confirmed it.", "Por ejemplo, el archivo que miraste, la prueba que hiciste o quién lo confirmó.", "Zum Beispiel die geprüfte Datei, der durchgeführte Test oder wer es bestätigt hat.", "Par exemple le fichier consulté, le test effectué ou la personne qui l'a confirmé.", "Per esempio il file che hai guardato, la prova che hai fatto o chi l'ha confermato.", "Bijvoorbeeld het bestand dat u bekeek, de test die u deed of wie het bevestigde."],
    heNeed: ["Write how you checked it. Without that, nobody can rely on “not affected”.", "Escribe cómo lo has comprobado. Sin eso, nadie puede fiarse de un «No afecta».", "Schreiben Sie, wie Sie es geprüft haben. Ohne das ist „Nicht betroffen“ für niemanden belastbar.", "Indiquez comment vous l'avez vérifié. Sans cela, personne ne peut se fier à «\u00a0Non affecté\u00a0».", "Scrivi come l'hai verificato. Senza questo nessuno può fidarsi di “Non interessato”.", "Schrijf op hoe u het hebt nagegaan. Zonder dat kan niemand op “Niet getroffen” vertrouwen."],
    heAll: ["Also save it for the other {n} advisories of this package still in triage", "Guardarlo también para los otros {n} avisos de este paquete que siguen en revisión", "Auch für die {n} weiteren Meldungen dieses Pakets speichern, die noch in Prüfung sind", "L'enregistrer aussi pour les {n} autres alertes de ce paquet encore en cours d'examen", "Salvalo anche per gli altri {n} avvisi di questo pacchetto ancora in esame", "Ook opslaan voor de andere {n} meldingen van dit pakket die nog in beoordeling zijn"],
    heSave: ["Save decision", "Guardar decisión", "Entscheidung speichern", "Enregistrer la décision", "Salva decisione", "Beslissing opslaan"],
    vexBtnTitle: ["Preview only. The full OpenVEX export is in the Pro Kit (€39).", "Solo vista previa. La exportación OpenVEX completa está en el Kit Pro (39\u00a0€).", "Nur Vorschau. Der vollständige OpenVEX-Export ist im Pro Kit (39\u00a0€) enthalten.", "Aperçu uniquement. L'export OpenVEX complet est dans le Kit Pro (39\u00a0€).", "Solo anteprima. L'esportazione OpenVEX completa è nel Kit Pro (39\u00a0€).", "Alleen voorbeeld. De volledige OpenVEX-export zit in de Pro Kit (€ 39)."],
    csvBtnTitle: ["Preview only. The full CSV export is in the Pro Kit (€39).", "Solo vista previa. La exportación CSV completa está en el Kit Pro (39\u00a0€).", "Nur Vorschau. Der vollständige CSV-Export ist im Pro Kit (39\u00a0€) enthalten.", "Aperçu uniquement. L'export CSV complet est dans le Kit Pro (39\u00a0€).", "Solo anteprima. L'esportazione CSV completa è nel Kit Pro (39\u00a0€).", "Alleen voorbeeld. De volledige CSV-export zit in de Pro Kit (€ 39)."],
    pvVex: ["OpenVEX v0.2 preview [PRO]", "Vista previa de OpenVEX v0.2 [PRO]", "OpenVEX-v0.2-Vorschau [PRO]", "Aperçu OpenVEX v0.2 [PRO]", "Anteprima OpenVEX v0.2 [PRO]", "OpenVEX v0.2-voorbeeld [PRO]"],
    pvCsv: ["CSV preview [PRO]", "Vista previa del CSV [PRO]", "CSV-Vorschau [PRO]", "Aperçu CSV [PRO]", "Anteprima CSV [PRO]", "CSV-voorbeeld [PRO]"],
    pvCsvNote: ["The full CSV with requirements + tasks + suppliers + decisions + OpenVEX is in the Pro Kit (€39)", "El CSV completo con requisitos + tareas + proveedores + decisiones + OpenVEX está en el Kit Pro (39\u00a0€)", "Die vollständige CSV mit Anforderungen + Aufgaben + Lieferanten + Entscheidungen + OpenVEX ist im Pro Kit (39\u00a0€)", "Le CSV complet avec exigences + tâches + fournisseurs + décisions + OpenVEX est dans le Kit Pro (39\u00a0€)", "Il CSV completo con requisiti + attività + fornitori + decisioni + OpenVEX è nel Kit Pro (39\u00a0€)", "De volledige CSV met vereisten + taken + leveranciers + beslissingen + OpenVEX zit in de Pro Kit (€ 39)"],
    pvOnly: ["Preview only", "Solo vista previa", "Nur Vorschau", "Aperçu uniquement", "Solo anteprima", "Alleen voorbeeld"],
    art14Head: ["Article 14 CRA · {n} known exploited", "Artículo 14 CRA · {n} con explotación conocida", "Artikel 14 CRA · {n} bekanntermaßen ausgenutzt", "Article 14 CRA · {n} avec exploitation connue", "Articolo 14 CRA · {n} con sfruttamento noto", "Artikel 14 CRA · {n} met bekend misbruik"],
    art14: ["{ids}: listed by CISA as exploited in real attacks. Manufacturers must send an early warning within 24 hours of learning that a vulnerability in their product is being actively exploited; check whether that applies to your product.", "{ids}: CISA las registra como explotadas en ataques reales. El fabricante debe enviar un aviso temprano en las 24 horas siguientes a saber que una vulnerabilidad de su producto se está explotando activamente; comprueba si es el caso del tuyo.", "{ids}: laut CISA in realen Angriffen ausgenutzt. Hersteller müssen innerhalb von 24 Stunden eine Frühwarnung senden, sobald sie wissen, dass eine Schwachstelle ihres Produkts aktiv ausgenutzt wird; prüfen Sie, ob das auf Ihr Produkt zutrifft.", "{ids} : répertoriées par la CISA comme exploitées dans des attaques réelles. Le fabricant doit envoyer une alerte précoce dans les 24 heures après avoir appris qu'une vulnérabilité de son produit est activement exploitée ; vérifiez si c'est le cas du vôtre.", "{ids}: secondo CISA sfruttate in attacchi reali. Il fabbricante deve inviare un preallarme entro 24 ore da quando sa che una vulnerabilità del suo prodotto è sfruttata attivamente; verifica se riguarda il tuo.", "{ids}: volgens CISA misbruikt bij echte aanvallen. Fabrikanten moeten binnen 24 uur een vroegtijdige waarschuwing sturen zodra zij weten dat een kwetsbaarheid in hun product actief wordt misbruikt; ga na of dat voor uw product geldt."],
    st_complete: ["complete", "completa", "vollständig", "complète", "completa", "volledig"],
    st_partial: ["partial", "parcial", "teilweise", "partielle", "parziale", "gedeeltelijk"],
    st_failed: ["failed", "fallida", "fehlgeschlagen", "échouée", "non riuscita", "mislukt"],
    st_stale: ["out of date", "desactualizado", "veraltet", "obsolète", "non aggiornato", "verouderd"],
    st_not_evaluated: ["not evaluated", "no evaluada", "nicht bewertet", "non évaluée", "non valutata", "niet beoordeeld"],
    st_omitted_offline: ["not queried", "no consultada", "nicht abgefragt", "non interrogée", "non interrogata", "niet bevraagd"],
    opHead: ["Is this file from another application?", "¿Este archivo es de otra aplicación?", "Gehört diese Datei zu einer anderen Anwendung?", "Ce fichier vient-il d'une autre application ?", "Questo file è di un'altra applicazione?", "Hoort dit bestand bij een andere toepassing?"],
    opText: ["It calls itself “{file}”, and the result has been saved in “{product}”. If it is another application, keep them apart so that history and decisions do not mix. If it is part of the same product, you do not have to do anything.", "Dice llamarse «{file}» y el resultado se ha guardado en «{product}». Si es otra aplicación, sepárala para que no se mezclen el historial ni las decisiones. Si es una parte del mismo producto, no tienes que hacer nada.", "Sie nennt sich „{file}“, das Ergebnis wurde aber bei „{product}“ gespeichert. Ist es eine andere Anwendung, trennen Sie beide, damit sich Verlauf und Entscheidungen nicht vermischen. Gehört sie zum selben Produkt, müssen Sie nichts tun.", "Il porte le nom « {file} » et le résultat a été enregistré dans « {product} ». S'il s'agit d'une autre application, séparez-les pour ne pas mélanger l'historique et les décisions. S'il fait partie du même produit, vous n'avez rien à faire.", "Si chiama “{file}” e il risultato è stato salvato in “{product}”. Se è un'altra applicazione, separala per non mescolare cronologia e decisioni. Se fa parte dello stesso prodotto, non devi fare nulla.", "Het heet “{file}” en het resultaat is opgeslagen bij “{product}”. Is het een andere toepassing, houd ze dan gescheiden, zodat geschiedenis en beslissingen niet door elkaar lopen. Hoort het bij hetzelfde product, dan hoeft u niets te doen."],
    opNoName: ["“{filename}” does not say which application it belongs to, and the result has been saved in “{product}”. If it is another application, type its name to keep them apart. If it is part of the same product, you do not have to do anything.", "«{filename}» no dice de qué aplicación es y el resultado se ha guardado en «{product}». Si es otra aplicación, escribe su nombre para separarlas. Si es una parte del mismo producto, no tienes que hacer nada.", "„{filename}“ nennt keine Anwendung, das Ergebnis wurde bei „{product}“ gespeichert. Ist es eine andere Anwendung, geben Sie ihren Namen ein, um beide zu trennen. Gehört die Datei zum selben Produkt, müssen Sie nichts tun.", "« {filename} » n'indique pas à quelle application il appartient et le résultat a été enregistré dans « {product} ». S'il s'agit d'une autre application, saisissez son nom pour les séparer. S'il fait partie du même produit, vous n'avez rien à faire.", "“{filename}” non dice a quale applicazione appartiene e il risultato è stato salvato in “{product}”. Se è un'altra applicazione, scrivi il suo nome per separarle. Se fa parte dello stesso prodotto, non devi fare nulla.", "“{filename}” vermeldt niet bij welke toepassing het hoort en het resultaat is opgeslagen in “{product}”. Is het een andere toepassing, typ dan de naam om ze te scheiden. Hoort het bij hetzelfde product, dan hoeft u niets te doen."],
    opName: ["Name of the application", "Nombre de la aplicación", "Name der Anwendung", "Nom de l'application", "Nome dell'applicazione", "Naam van de toepassing"],
    opMove: ["Save it as a separate product", "Guardarlo como producto aparte", "Als eigenes Produkt speichern", "L'enregistrer comme produit séparé", "Salvalo come prodotto a parte", "Als apart product opslaan"],
    opDone: ["The result is now in “{file}”. “{product}” is as it was before.", "El resultado está ahora en «{file}». «{product}» queda como estaba.", "Das Ergebnis liegt jetzt bei „{file}“. „{product}“ ist wieder wie zuvor.", "Le résultat est maintenant dans « {file} ». « {product} » est comme avant.", "Il risultato ora è in “{file}”. “{product}” è come prima.", "Het resultaat staat nu bij “{file}”. “{product}” is weer zoals het was."],
    notesHead: ["What this scan did not cover", "Qué no ha cubierto este escaneo", "Was dieser Scan nicht abgedeckt hat", "Ce que cette analyse n'a pas couvert", "Cosa non ha coperto questa scansione", "Wat deze scan niet heeft gedekt"],
    w_ten: ["Only the first {max} files were processed ({n} left out).", "Solo se han procesado los {max} primeros archivos ({n} fuera).", "Nur die ersten {max} Dateien wurden verarbeitet ({n} ausgelassen).", "Seuls les {max} premiers fichiers ont été traités ({n} écartés).", "Sono stati elaborati solo i primi {max} file ({n} esclusi).", "Alleen de eerste {max} bestanden zijn verwerkt ({n} overgeslagen)."],
    w_big: ["The project is very large and was not searched to the end, so some files may be missing.", "El proyecto es muy grande y no se ha recorrido entero: puede faltar algún archivo.", "Das Projekt ist sehr groß und wurde nicht vollständig durchsucht. Es können Dateien fehlen.", "Le projet est très volumineux et n'a pas été parcouru en entier : il peut manquer des fichiers.", "Il progetto è molto grande e non è stato esaminato tutto: potrebbe mancare qualche file.", "Het project is erg groot en is niet volledig doorzocht. Er kunnen bestanden ontbreken."],
    dirNone: ["No dependency files found in {dir}. Supported files: {formats}.", "No hay archivos de dependencias en {dir}. Archivos compatibles: {formats}.", "Keine Abhängigkeitsdateien in {dir} gefunden. Unterstützte Dateien: {formats}.", "Aucun fichier de dépendances trouvé dans {dir}. Fichiers pris en charge : {formats}.", "Nessun file di dipendenze trovato in {dir}. File supportati: {formats}.", "Geen afhankelijkheidsbestanden gevonden in {dir}. Ondersteunde bestanden: {formats}."],
    dirError: ["The folder could not be read. Try again or choose the file directly.", "No se ha podido leer la carpeta. Inténtalo otra vez o elige el archivo directamente.", "Der Ordner konnte nicht gelesen werden. Versuchen Sie es erneut oder wählen Sie die Datei direkt.", "Impossible de lire le dossier. Réessayez ou choisissez directement le fichier.", "Impossibile leggere la cartella. Riprova o scegli direttamente il file.", "De map kon niet worden gelezen. Probeer het opnieuw of kies het bestand rechtstreeks."],
    w_size: ["{file} was not read because it is larger than {n} MB.", "{file} no se ha leído porque ocupa más de {n} MB.", "{file} wurde nicht gelesen, weil die Datei größer als {n} MB ist.", "{file} n'a pas été lu, car il dépasse {n} Mo.", "{file} non è stato letto perché supera {n} MB.", "{file} is niet gelezen omdat het groter is dan {n} MB."],
    w_conflict: ["{file} has an unresolved Git conflict (<<<<<<<), so it was not checked. Resolve it and load the file again.", "{file} tiene un conflicto de Git sin resolver (<<<<<<<) y no se ha comprobado. Resuélvelo y vuelve a cargar el archivo.", "{file} enthält einen ungelösten Git-Konflikt (<<<<<<<) und wurde nicht geprüft. Lösen Sie ihn und laden Sie die Datei erneut.", "{file} contient un conflit Git non résolu (<<<<<<<) et n'a pas été vérifié. Résolvez-le puis chargez à nouveau le fichier.", "{file} contiene un conflitto Git non risolto (<<<<<<<) e non è stato controllato. Risolvilo e carica di nuovo il file.", "{file} bevat een onopgelost Git-conflict (<<<<<<<) en is niet gecontroleerd. Los het op en laad het bestand opnieuw."],
    w_unread: ["{file} could not be read and was left out. Choose the file again.", "{file} no se ha podido leer y ha quedado fuera. Vuelve a elegir el archivo.", "{file} konnte nicht gelesen werden und wurde ausgelassen. Wählen Sie die Datei erneut aus.", "{file} n'a pas pu être lu et a été écarté. Choisissez à nouveau le fichier.", "{file} non è stato letto ed è stato escluso. Scegli di nuovo il file.", "{file} kon niet worden gelezen en is overgeslagen. Kies het bestand opnieuw."],
    badShape: ["its structure is not the one expected for this type of file.", "su estructura no es la que corresponde a este tipo de archivo.", "die Struktur passt nicht zu diesem Dateityp.", "sa structure ne correspond pas à ce type de fichier.", "la struttura non è quella prevista per questo tipo di file.", "de structuur past niet bij dit type bestand."],
    cmdFolder: ["In the folder {dir}", "En la carpeta {dir}", "Im Ordner {dir}", "Dans le dossier {dir}", "Nella cartella {dir}", "In de map {dir}"],
    cmdRoot: ["In the main folder", "En la carpeta principal", "Im Hauptordner", "Dans le dossier principal", "Nella cartella principale", "In de hoofdmap"],
    foundIn: ["Found in", "Está en", "Gefunden in", "Présent dans", "Si trova in", "Gevonden in"],
    filesRead: ["Files read", "Archivos leídos", "Gelesene Dateien", "Fichiers lus", "File letti", "Gelezen bestanden"],
    w_json: ["Unrecognized JSON manifest structure in {file}", "Estructura JSON no reconocida en {file}", "Unbekannte JSON-Struktur in {file}", "Structure JSON non reconnue dans {file}", "Struttura JSON non riconosciuta in {file}", "Onbekende JSON-structuur in {file}"],
    w_pip: ["Unresolved pip reference in {file}: {ref}", "Referencia de pip sin resolver en {file}: {ref}", "Nicht aufgelöste pip-Referenz in {file}: {ref}", "Référence pip non résolue dans {file} : {ref}", "Riferimento pip non risolto in {file}: {ref}", "Niet-herleide pip-verwijzing in {file}: {ref}"],
    w_req: ["Malformed requirements.txt line: {ref}", "Línea mal formada en requirements.txt: {ref}", "Fehlerhafte Zeile in requirements.txt: {ref}", "Ligne mal formée dans requirements.txt : {ref}", "Riga non valida in requirements.txt: {ref}", "Ongeldige regel in requirements.txt: {ref}"],
    w_gorep: ["Resolved go.mod replace: {a} => {b}", "Sustitución de go.mod aplicada: {a} => {b}", "Ersetzung aus go.mod angewendet: {a} => {b}", "Remplacement go.mod appliqué : {a} => {b}", "Sostituzione go.mod applicata: {a} => {b}", "Vervanging uit go.mod toegepast: {a} => {b}"],
    w_golocal: ["Unresolved local go.mod replace for {a}: => {b}", "Sustitución local de go.mod sin resolver para {a}: => {b}", "Lokale Ersetzung aus go.mod nicht aufgelöst für {a}: => {b}", "Remplacement local go.mod non résolu pour {a} : => {b}", "Sostituzione locale go.mod non risolta per {a}: => {b}", "Lokale vervanging uit go.mod niet herleid voor {a}: => {b}"],
    w_lock: ["{file} says which packages you want, not the exact versions you use. Choose {use}, from the same folder. If it is missing, create it with: {cmd}", "{file} dice qué paquetes quieres, no las versiones exactas que usas. Elige {use}, de la misma carpeta. Si no existe, créalo con: {cmd}", "{file} nennt die gewünschten Pakete, nicht die genauen Versionen. Wählen Sie {use} aus demselben Ordner. Fehlt die Datei, erzeugen Sie sie mit: {cmd}", "{file} indique les paquets voulus, pas les versions exactes utilisées. Choisissez {use}, dans le même dossier. S'il n'existe pas, créez-le avec : {cmd}", "{file} dice quali pacchetti vuoi, non le versioni esatte che usi. Scegli {use}, nella stessa cartella. Se non c'è, crealo con: {cmd}", "{file} vermeldt welke pakketten u wilt, niet de exacte versies die u gebruikt. Kies {use} uit dezelfde map. Ontbreekt het, maak het dan met: {cmd}"],
    w_lockNo: ["{file} does not tell which exact versions you use. Choose {use}, from the same folder.", "{file} no dice qué versiones exactas usas. Elige {use}, de la misma carpeta.", "{file} zeigt nicht, welche genauen Versionen Sie verwenden. Wählen Sie {use} aus demselben Ordner.", "{file} n'indique pas les versions exactes utilisées. Choisissez {use}, dans le même dossier.", "{file} non dice quali versioni esatte usi. Scegli {use}, nella stessa cartella.", "{file} laat niet zien welke exacte versies u gebruikt. Kies {use} uit dezelfde map."],
    w_report: ["{file} lists only the packages with known vulnerabilities, not all the ones you use. Create the full list with this command and choose the file it writes: {cmd}", "{file} solo recoge los paquetes con vulnerabilidades conocidas, no todos los que usas. Crea la lista completa con este comando y elige el archivo que genera: {cmd}", "{file} enthält nur die Pakete mit bekannten Schwachstellen, nicht alle, die Sie verwenden. Erstellen Sie die vollständige Liste mit diesem Befehl und wählen Sie die erzeugte Datei: {cmd}", "{file} ne liste que les paquets ayant des vulnérabilités connues, pas tous ceux que vous utilisez. Créez la liste complète avec cette commande et choisissez le fichier produit : {cmd}", "{file} elenca solo i pacchetti con vulnerabilità note, non tutti quelli che usi. Crea l'elenco completo con questo comando e scegli il file che genera: {cmd}", "{file} bevat alleen de pakketten met bekende kwetsbaarheden, niet alle pakketten die u gebruikt. Maak de volledige lijst met deze opdracht en kies het bestand dat ontstaat: {cmd}"],
    w_decl: ["{file} lists only the packages you added yourself. The ones they bring with them were not checked. For the full list, load {use}. To create it: {cmd}", "{file} solo recoge los paquetes que has añadido tú. Los que esos traen consigo no se han comprobado. Para la lista completa, carga {use}. Para crearlo: {cmd}", "{file} nennt nur die Pakete, die Sie selbst hinzugefügt haben. Was diese mitbringen, wurde nicht geprüft. Laden Sie für die vollständige Liste {use}. So erstellen Sie die Datei: {cmd}", "{file} n'indique que les paquets que vous avez ajoutés. Ceux qu'ils apportent n'ont pas été vérifiés. Pour la liste complète, chargez {use}. Pour le créer : {cmd}", "{file} elenca solo i pacchetti aggiunti da te. Quelli che portano con sé non sono stati controllati. Per l'elenco completo, carica {use}. Per crearlo: {cmd}", "{file} noemt alleen de pakketten die u zelf hebt toegevoegd. Wat die meebrengen, is niet gecontroleerd. Laad voor de volledige lijst {use}. Zo maakt u het: {cmd}"],
    w_declNo: ["{file} lists only the packages you added yourself. The ones they bring with them were not checked. For the full list, load {use}.", "{file} solo recoge los paquetes que has añadido tú. Los que esos traen consigo no se han comprobado. Para la lista completa, carga {use}.", "{file} nennt nur die Pakete, die Sie selbst hinzugefügt haben. Was diese mitbringen, wurde nicht geprüft. Laden Sie für die vollständige Liste {use}.", "{file} n'indique que les paquets que vous avez ajoutés. Ceux qu'ils apportent n'ont pas été vérifiés. Pour la liste complète, chargez {use}.", "{file} elenca solo i pacchetti aggiunti da te. Quelli che portano con sé non sono stati controllati. Per l'elenco completo, carica {use}.", "{file} noemt alleen de pakketten die u zelf hebt toegevoegd. Wat die meebrengen, is niet gecontroleerd. Laad voor de volledige lijst {use}."],
    w_fmt: ["Unsupported manifest format: {file}", "Formato de archivo no compatible: {file}", "Nicht unterstütztes Dateiformat: {file}", "Format de fichier non pris en charge : {file}", "Formato di file non supportato: {file}", "Niet-ondersteund bestandsformaat: {file}"],
    w_cpp: ["C and C++ libraries are checked by their source repository, when public records allow it. Those records are less complete than for other languages, and code copied into your project is not in these files. Versions ending in a letter, such as OpenSSL 1.1.1t, are left unchecked: OSV.dev cannot tell them apart.", "Las librerías de C y C++ se comprueban por su repositorio de código, cuando los registros públicos lo permiten. Esos registros son menos completos que en otros lenguajes, y el código copiado dentro de tu proyecto no sale en estos archivos. Las versiones acabadas en letra, como OpenSSL 1.1.1t, quedan sin comprobar: OSV.dev no las distingue.", "C- und C++-Bibliotheken werden über ihr Quellcode-Repository geprüft, soweit die öffentlichen Daten es zulassen. Diese Daten sind weniger vollständig als bei anderen Sprachen, und in Ihr Projekt kopierter Code erscheint nicht in diesen Dateien. Versionen mit Buchstaben am Ende, etwa OpenSSL 1.1.1t, bleiben ungeprüft: OSV.dev unterscheidet sie nicht.", "Les bibliothèques C et C++ sont vérifiées d’après leur dépôt de code source, quand les données publiques le permettent. Ces données sont moins complètes que pour d’autres langages, et le code copié dans votre projet n’apparaît pas dans ces fichiers. Les versions finissant par une lettre, comme OpenSSL 1.1.1t, restent non vérifiées : OSV.dev ne les distingue pas.", "Le librerie C e C++ si controllano tramite il loro repository del codice, quando i dati pubblici lo permettono. Questi dati sono meno completi che per altri linguaggi, e il codice copiato nel tuo progetto non compare in questi file. Le versioni che finiscono con una lettera, come OpenSSL 1.1.1t, restano non controllate: OSV.dev non le distingue.", "C- en C++-bibliotheken worden via hun broncoderepository gecontroleerd, als de openbare gegevens dat toelaten. Die gegevens zijn minder volledig dan voor andere talen, en code die in uw project is gekopieerd staat niet in deze bestanden. Versies die op een letter eindigen, zoals OpenSSL 1.1.1t, blijven ongecontroleerd: OSV.dev onderscheidt ze niet."],
    e_xml: ["Malformed XML manifest", "el XML está mal formado", "fehlerhaftes XML", "XML mal formé", "XML non valido", "ongeldige XML"],
    e_elig: ["{a} components eligible for OSV.dev ({n} excluded ecosystem, {m} unpinned)", "{a} componentes consultables en OSV.dev ({n} de otro ecosistema, {m} sin versión exacta)", "{a} Komponenten in OSV.dev abfragbar ({n} anderes Ökosystem, {m} ohne exakte Version)", "{a} composants interrogeables dans OSV.dev ({n} d'un autre écosystème, {m} sans version exacte)", "{a} componenti interrogabili in OSV.dev ({n} di altro ecosistema, {m} senza versione esatta)", "{a} componenten opvraagbaar in OSV.dev ({n} ander ecosysteem, {m} zonder exacte versie)"],
    e_osv: ["OSV.dev query failed", "la consulta a OSV.dev ha fallado", "Abfrage bei OSV.dev fehlgeschlagen", "échec de la requête OSV.dev", "richiesta a OSV.dev non riuscita", "bevraging van OSV.dev mislukt"],
    e_batch: ["OSV batch failed", "ha fallado un lote de OSV.dev", "ein OSV.dev-Paket ist fehlgeschlagen", "un lot OSV.dev a échoué", "un blocco OSV.dev non è riuscito", "een OSV.dev-batch is mislukt"],
    e_eco: ["{n} non-OSV ecosystem component(s) excluded", "componentes de ecosistemas que OSV no cubre: {n}", "Komponenten aus nicht von OSV abgedeckten Ökosystemen: {n}", "composants d'écosystèmes non couverts par OSV : {n}", "componenti di ecosistemi non coperti da OSV: {n}", "componenten uit ecosystemen die OSV niet dekt: {n}"],
    privateLeft: ["Private packages not checked for vulnerabilities: {n}. Their names were not sent.", "Paquetes privados sin comprobar si tienen vulnerabilidades: {n}. Sus nombres no se han enviado.", "Private Pakete, nicht auf Schwachstellen geprüft: {n}. Ihre Namen wurden nicht gesendet.", "Paquets privés dont les vulnérabilités n'ont pas été recherchées : {n}. Leurs noms n'ont pas été envoyés.", "Pacchetti privati non controllati per vulnerabilità: {n}. I loro nomi non sono stati inviati.", "Privépakketten niet op kwetsbaarheden gecontroleerd: {n}. Hun namen zijn niet verstuurd."],
    e_priv: ["{n} private package(s) not sent to OSV.dev", "paquetes privados no enviados a OSV.dev: {n}", "private Pakete, nicht an OSV.dev gesendet: {n}", "paquets privés non envoyés à OSV.dev : {n}", "pacchetti privati non inviati a OSV.dev: {n}", "privépakketten, niet naar OSV.dev gestuurd: {n}"],
    e_unp: ["{n} unpinned version range(s) unresolved", "dependencias sin versión exacta: {n}", "Abhängigkeiten ohne exakte Version: {n}", "dépendances sans version exacte : {n}", "dipendenze senza versione esatta: {n}", "afhankelijkheden zonder exacte versie: {n}"],
    e_files: ["{n} file(s) omitted", "archivos omitidos: {n}", "ausgelassene Dateien: {n}", "fichiers omis : {n}", "file omessi: {n}", "overgeslagen bestanden: {n}"],
    e_stale: ["KEV catalog is stale ({n}d old)", "el catálogo KEV tiene {n} días", "der KEV-Katalog ist {n} Tage alt", "le catalogue KEV date de {n} jours", "il catalogo KEV ha {n} giorni", "de KEV-catalogus is {n} dagen oud"],
    e_kev: ["KEV catalog unavailable", "catálogo KEV no disponible", "KEV-Katalog nicht verfügbar", "catalogue KEV indisponible", "catalogo KEV non disponibile", "KEV-catalogus niet beschikbaar"],
    e_slow: ["the answer took too long", "la respuesta ha tardado demasiado", "die Antwort hat zu lange gedauert", "la réponse a mis trop de temps", "la risposta ha impiegato troppo tempo", "het antwoord duurde te lang"],
    e_http: ["the service answered with error {n}", "el servicio ha respondido con el error {n}", "der Dienst hat mit Fehler {n} geantwortet", "le service a répondu par l'erreur {n}", "il servizio ha risposto con l'errore {n}", "de dienst antwoordde met fout {n}"],
    e_odd: ["the service sent an answer that cannot be read", "el servicio ha enviado una respuesta que no se puede leer", "der Dienst hat eine unlesbare Antwort gesendet", "le service a envoyé une réponse illisible", "il servizio ha inviato una risposta illeggibile", "de dienst stuurde een onleesbaar antwoord"],
    e_cap: ["advisory detail read for the first {n} only", "solo se ha leído el detalle de los primeros {n} avisos", "Details nur für die ersten {n} Meldungen gelesen", "détail lu pour les {n} premiers avis seulement", "dettagli letti solo per i primi {n} avvisi", "details alleen gelezen voor de eerste {n} meldingen"],
    e_kevbad: ["KEV catalog contains {n} malformed entry(ies)", "entradas ilegibles en el catálogo KEV: {n}", "unlesbare Einträge im KEV-Katalog: {n}", "entrées illisibles dans le catalogue KEV : {n}", "voci illeggibili nel catalogo KEV: {n}", "onleesbare vermeldingen in de KEV-catalogus: {n}"],
    e_kevcount: ["KEV declared count ({a}) does not match usable CVE entries ({n})", "el catálogo KEV declara {a} entradas y se pueden usar {n}", "der KEV-Katalog nennt {a} Einträge, verwendbar sind {n}", "le catalogue KEV annonce {a} entrées, {n} sont utilisables", "il catalogo KEV dichiara {a} voci, utilizzabili {n}", "de KEV-catalogus meldt {a} vermeldingen, bruikbaar zijn er {n}"],
    e_kevage: ["KEV catalog is stale (unknown age)", "no se sabe de cuándo es el catálogo KEV", "das Alter des KEV-Katalogs ist unbekannt", "la date du catalogue KEV est inconnue", "non si conosce la data del catalogo KEV", "de datum van de KEV-catalogus is onbekend"],
    e_net: ["network/API error", "error de red", "Netzwerkfehler", "erreur réseau", "errore di rete", "netwerkfout"],
  };

  function ut(key, vars = {}, lang = currentLang) {
    const row = UI_TEXT[key];
    if (!row) return key;
    const text = (row[UI_LANGS.indexOf(lang)] || row[0]).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    // Saved texts (w_, e_) keep their exact wording: they are recognised by it later.
    return "n" in vars && !/^[we]_/.test(key) ? singularize(text) : text;
  }

  // "1 paquetes" -> "1 paquete": one list for every counted noun, in the six languages.
  const DEMONSTRATIVES = [
    ["these 1 packages", "this package"], ["estos 1 paquetes", "este paquete"], ["diese 1 Pakete", "dieses Paket"],
    ["ces 1 paquets", "ce paquet"], ["questi 1 pacchetti", "questo pacchetto"], ["deze 1 pakketten", "dit pakket"],
    ["Analizadas 1 dependencias", "Analizada 1 dependencia"], ["Analizzate 1 dipendenze", "Analizzata 1 dipendenza"],
  ];
  const SINGULARS = {
    files: "file", "code files": "code file", archivos: "archivo", Dateien: "Datei", Codedateien: "Codedatei", fichiers: "fichier", bestanden: "bestand", codebestanden: "codebestand",
    packages: "package", dependencies: "dependency", advisories: "advisory", items: "item",
    paquetes: "paquete", "dependencias comprobadas": "dependencia comprobada", dependencias: "dependencia", avisos: "aviso", elementos: "elemento",
    "críticos/altos": "crítico/alto", "explotados activamente": "explotado activamente",
    Paketen: "Paket", Pakete: "Paket", "Abhängigkeiten": "Abhängigkeit", Meldungen: "Meldung", "Einträge": "Eintrag",
    paquets: "paquet", "dépendances vérifiées": "dépendance vérifiée", "dépendances analysées": "dépendance analysée", "éléments": "élément",
    "critiques/élevés": "critique/élevé", "activement exploités": "activement exploité",
    pacchetti: "pacchetto", "dipendenze verificate": "dipendenza verificata", dipendenze: "dipendenza", avvisi: "avviso", elementi: "elemento",
    "critici/alti": "critico/alto", "sfruttati attivamente": "sfruttato attivamente",
    pakketten: "pakket", afhankelijkheden: "afhankelijkheid", meldingen: "melding",
  };
  // No lookbehind in expressions: Safari before 16.4 rejects the whole file.
  const SINGULAR_RE = new RegExp(`(^|[^\\d.,/])(1(?:</b>)?) (${Object.keys(SINGULARS).sort((a, b) => b.length - a.length).join("|")})(?!\\p{L})`, "gu");
  // French also uses the singular after zero.
  const FRENCH_ZERO_RE = /(^|[^\d.,/])(0(?:<\/b>)?) (paquets|dépendances vérifiées|dépendances analysées|éléments|critiques\/élevés|activement exploités)(?!\p{L})/gu;
  function singularize(text) {
    const out = DEMONSTRATIVES.reduce((t, [many, one]) => t.replace(many, one), String(text));
    const one = (_, before, n, noun) => `${before}${n} ${SINGULARS[noun]}`;
    return out.replace(SINGULAR_RE, one).replace(FRENCH_ZERO_RE, one);
  }

  const STORED_TEXT_PATTERNS = Object.keys(UI_TEXT).filter((k) => /^[we]_/.test(k)).map((key) => {
    const names = [];
    const src = UI_TEXT[key][0].replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{(\w+)\}/g, (_, k) => {
      names.push(k);
      return k === "n" || k === "m" ? "(\\d+)" : "(.+?)";
    });
    return { key, names, re: new RegExp(`^${src}$`) };
  });

  function lockHint(file, all) {
    const to = lockFor(file, all);
    return to ? ut(to.cmd ? "w_lock" : "w_lockNo", { file, ...to }, "en") : to;
  }

  // The English of these texts is saved with each scan and recognised by it, so it stays as it was. This is what is shown.
  const STORED_SHOWN_EN = {
    e_elig: "{a} components can be checked with OSV.dev (from other ecosystems: {n}; without an exact version: {m})",
    e_eco: "components from ecosystems that OSV does not cover: {n}",
    e_priv: "private packages not sent to OSV.dev: {n}",
    e_unp: "packages without an exact version: {n}",
    e_files: "files left out: {n}",
    e_stale: "the KEV catalogue is {n} days old",
    e_kevbad: "unreadable entries in the KEV catalogue: {n}",
  };

  function showStored(text) {
    const one = (part) => {
      if (part === PROGRESS_I18N.en.switchedLocal) return pg().switchedLocal;
      for (const pat of STORED_TEXT_PATTERNS) {
        const m = pat.re.exec(part);
        if (!m) continue;
        const vars = Object.fromEntries(pat.names.map((k, i) => [k, m[i + 1]]));
        const plain = currentLang === "en" && STORED_SHOWN_EN[pat.key];
        return plain ? plain.replace(/\{(\w)\}/g, (_, k) => vars[k]) : ut(pat.key, vars);
      }
      return null;
    };
    const src = String(text || "");
    return one(src) || src.split("; ").map((x) => one(x) || x).join("; ");
  }

  function fileLabel(name) {
    const m = /^(\d+) manifests \((.*)\)$/.exec(String(name || ""));
    return m ? ut("manifests", { n: m[1], list: m[2] }) : String(name || "");
  }

  // The status line is kept as a function so that it can be written again when the language changes.
  let statusText = null;
  function setStatus(fn) {
    statusText = fn;
    const el = document.getElementById("scanStatus");
    if (!el) return;
    el.textContent = fn ? fn() : "";
    if (fn) el.classList.remove("hidden");
    else el.classList.add("hidden");
  }

  // A GitHub lookup that fails leaves the previous results on screen: say whose they are.
  function setLookupError(fn) {
    const box = document.getElementById("scanResults");
    const file = lastScanContext && box && !box.classList.contains("hidden") ? lastScanContext.filename : "";
    setStatus(file ? () => `${fn()} ${ut("prevScan", { file: fileLabel(file) })}` : fn);
  }

  // Where the exact versions of each kind of package come from, and the command that writes them down.
  const EXACT_VERSIONS = {
    npm: ["npm", "package-lock.json", "npm install --package-lock-only"],
    PyPI: ["Python", "requirements-exact.txt", "python -m pip freeze > requirements-exact.txt"],
    NuGet: [".NET", "packages.lock.json", "dotnet restore --use-lock-file"],
    Maven: ["Maven", "target/bom.json", "mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom"],
    Packagist: ["Composer", "composer.lock", "composer update --no-install"],
    gradle: ["Gradle", "gradle.lockfile", "gradle dependencies --write-locks"],
    conan: ["Conan", "conan.lock", "conan lock create ."],
    vcpkg: ["vcpkg", "vcpkg_installed/vcpkg/status", "vcpkg install"],
  };

  // Files that name what was added by hand but not what those packages bring. "": nothing to say about this one.
  function declaredHint(file, all) {
    const base = baseName(file), there = all.map(baseName);
    const say = ([, use, cmd], full) => (there.some(full) ? "" : ut(cmd ? "w_decl" : "w_declNo", { file, use, cmd }, "en"));
    if (base === "package.json") return say(EXACT_VERSIONS.npm, (n) => NPM_LOCKS.includes(n));
    if (base === "pom.xml") return say(EXACT_VERSIONS.Maven, (n) => /bom|cdx|spdx/.test(n));
    if (/\.(cs|fs|vb)proj$|^directory\.packages\.props$/.test(base)) return say(EXACT_VERSIONS.NuGet, (n) => n === "packages.lock.json");
    if (base.endsWith(".versions.toml")) return say(EXACT_VERSIONS.gradle.slice(0, 2), (n) => n === "gradle.lockfile");
    if (/^conanfile\.(txt|py)$/.test(base)) return say(EXACT_VERSIONS.conan, (n) => n === "conan.lock");
    if (base === "vcpkg.json") return say(EXACT_VERSIONS.vcpkg, (n) => n === "status");
    return "";
  }

  // Everything the scan left out, grouped by what the person can do about it.
  function uncheckedGroups(c) {
    if (!c) return [];
    const groups = new Map(), seen = new Set();
    const put = (id, name, version) => {
      if (seen.has(`${id}|${name}|${version}`)) return;
      seen.add(`${id}|${name}|${version}`);
      if (!groups.has(id)) groups.set(id, { id, items: [] });
      groups.get(id).items.push({ name, version });
    };
    for (const u of c.unpinned || []) {
      const spec = /^\(.*\)$/.test(u.spec || "") ? "" : String(u.spec || ""), why = String(u.reason || "");
      const elsewhere = /^(Not resolved|External|Local\/)/.test(why) || /^(git|https?|file|link|portal|workspace|github|gitlab|bitbucket)[:+@]|^[\w.-]+\/[\w.-]+(#|$)/i.test(spec);
      put(elsewhere ? "outside" : /^Gradle/.test(why) ? "gradle" : /^(SPDX|CycloneDX|Syft|Trivy|\.deps\.json|Lockfile)/.test(why) || !EXACT_VERSIONS[u.ecosystem] ? "again" : u.ecosystem, String(u.name), spec);
    }
    for (const d of c.nonEvaluableDeps || []) if (!d.keptPrivate) put("uncovered", String(d.name), String(d.version || ""));
    return [...Object.keys(EXACT_VERSIONS), "again", "outside", "uncovered"].filter((id) => groups.has(id)).map((id) => {
      const g = groups.get(id), how = EXACT_VERSIONS[id], n = g.items.length;
      if (how) return { ...g, title: ut("ucTitle", { eco: how[0], n }), text: ut(id === "gradle" ? "ucGradle" : id === "PyPI" || id === "Maven" ? "ucMake" : "ucAdvice", { file: how[1] }), file: how[1], command: how[2] };
      const key = `uc${id[0].toUpperCase()}${id.slice(1)}`;
      return { ...g, title: ut(key, { n }), text: ut(`${key}_d`) };
    });
  }

  function uncheckedHtml(g) {
    const names = g.items.map((i) => `<li>${escapeHtml(i.name)} <span>${escapeHtml(i.version || ut("ucNoVersion"))}</span></li>`).join("");
    return `<div class="uc-group"><strong>${escapeHtml(g.title)}</strong><p>${escapeHtml(g.text)}</p>
      ${g.command ? `<div class="uc-cmd"><code>${escapeHtml(g.command)}</code><button type="button" class="btn btn-secondary btn-sm" data-uc-copy="${escapeHtml(g.command)}">${escapeHtml(ut("nsGo_command"))}</button></div>` : ""}
      ${g.items.length > 3 ? `<details><summary>${escapeHtml(ut("ucNames"))}</summary><ul>${names}</ul></details>` : `<ul>${names}</ul>`}</div>`;
  }

  // On screen the packages without a version have their own groups, so the list leaves them out.
  function scanNotes(c, grouped) {
    if (!c) return [];
    const notes = [];
    const kept = (c.deps || []).filter((d) => d.keptPrivate).length;
    if (kept) notes.push(ut("privateLeft", { n: kept }));
    const names = Array.from(new Set((c.unpinned || []).map((u) => u.name)));
    if (names.length && !grouped) {
      const rest = names.length - 5;
      notes.push(ut("unpinned", { n: names.length, list: names.slice(0, 5).join(", ") + (rest > 0 ? ` ${ut("more", { n: rest })}` : "") }));
    }
    const warnings = Array.from(new Set(c.warnings || []));
    notes.push(...warnings.slice(0, 5).map(showStored));
    if (warnings.length > 5) notes.push(ut("more", { n: warnings.length - 5 }));
    return notes;
  }

  // What an SBOM file brings and what it lacks. The same points as the sbom-cra-lint tool.
  const SBOM_PACKAGE_TYPES = new Set(["", "application", "framework", "library", "container", "platform", "operating-system", "device-driver", "firmware"]);
  const SBOM_FORMATS = new Set([...["1.4", "1.5", "1.6", "1.7"].map((v) => `CycloneDX ${v}`), "SPDX 2.2", "SPDX 2.3", "SPDX 3.0.0", "SPDX 3.0.1"]);
  const HASH_DIGITS = { SHA256: 64, SHA384: 96, SHA512: 128, SHA3256: 64, SHA3384: 96, SHA3512: 128, BLAKE2B256: 64, BLAKE2B384: 96, BLAKE2B512: 128, BLAKE3: 64 };
  const INEXACT_VERSION = /^[\^~<>=!]|[*|]|\$\{|^[[(].*[\])]$|\s-\s|,|(?:^|\.)[xX](?:\.|$)|^(latest|next|canary|nightly|unknown|tbd|head|main|master|snapshot|noassertion|none)$/i;

  function assessSbom(file, source) {
    let doc;
    const raw = String(source).replace(/^\uFEFF/, "");
    try {
      doc = /^\s*</.test(raw) ? (/<(\w+:)?bom\b/i.test(raw) ? cycloneDxFromXml(raw) : null)
        : /^SPDXVersion:/m.test(raw) && !/^\s*\{/.test(raw) ? spdxFromTagValue(raw) : JSON.parse(raw);
    } catch { return null; }
    const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
    const objs = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object" && !Array.isArray(x)) : []);
    const str = (v) => (typeof v === "string" ? v.trim() : "");
    const said = (v) => (/^(NOASSERTION|NONE)$/i.test(str(v)) ? "" : str(v));
    const texts = (v) => (Array.isArray(v) ? v : [v]).map(str).filter(Boolean);
    doc = obj(doc);
    doc = obj((convertList(doc) || {}).spdx || doc);
    const refs = [];
    const parts = [];
    const linked = new Set(); // everything that is one end of a relationship between components
    const link = (a, b) => { if (a && b && a !== b) linked.add(a).add(b); };
    let format, date, author, product, used, known;
    if (doc.bomFormat === "CycloneDX") {
      const meta = obj(doc.metadata);
      const root = obj(meta.component);
      const inside = new Set(); // nested in another component: its place is already said
      const walk = (list, nested) => objs(list).flatMap((c) => { if (nested) inside.add(c); return [c, ...walk(c.components, true)]; });
      const all = [...walk(root.components, true), ...walk(doc.components)];
      format = `CycloneDX ${str(doc.specVersion)}`;
      date = meta.timestamp;
      author = Array.isArray(meta.tools) ? objs(meta.tools).length : objs(obj(meta.tools).components).length + objs(obj(meta.tools).services).length;
      author = author || objs(meta.authors).length || str(obj(meta.manufacturer).name) || str(obj(meta.manufacture).name);
      product = str(root.name);
      for (const c of [root, ...all]) if (str(c["bom-ref"])) refs.push(str(c["bom-ref"]));
      for (const c of all) {
        if (!SBOM_PACKAGE_TYPES.has(str(c.type))) continue;
        const files = objs(c.externalReferences).filter((r) => r.type === "distribution").flatMap((r) => objs(r.hashes));
        parts.push({
          name: [str(c.group), str(c.name)].filter(Boolean).join("/"), version: str(c.version), purl: str(c.purl),
          licence: objs(c.licenses).some((l) => said(l.expression) || said(obj(l.license).id) || said(obj(l.license).name)),
          hashes: [...objs(c.hashes), ...files].map((h) => [str(h.alg), str(h.content)]),
          placed: () => inside.has(c) || linked.has(str(c["bom-ref"])),
        });
      }
      const edges = objs(doc.dependencies).filter((d) => str(d.ref));
      edges.forEach((d) => texts(d.dependsOn).forEach((to) => link(str(d.ref), to)));
      used = edges.flatMap((d) => [str(d.ref), ...texts(d.dependsOn)]).filter((r) => !r.startsWith("urn:cdx:"));
      known = new Set([...refs, ...objs(doc.services).map((s) => str(s["bom-ref"]))]);
    } else if (/^SPDX-[23]/.test(str(doc.spdxVersion))) {
      const info = obj(doc.creationInfo);
      const relations = objs(doc.relationships).map((r) => [str(r.spdxElementId), str(r.relationshipType).toUpperCase(), str(r.relatedSpdxElement)]);
      const described = new Set(texts(doc.documentDescribes));
      for (const [a, kind, b] of relations) {
        if (kind === "DESCRIBES" && a === "SPDXRef-DOCUMENT") described.add(b);
        if (kind === "DESCRIBED_BY" && b === "SPDXRef-DOCUMENT") described.add(a);
      }
      format = str(doc.spdxVersion).replace("-", " ");
      date = info.created;
      author = texts(info.creators).length;
      product = described.size || str(doc.name);
      for (const p of objs(doc.packages)) {
        if (str(p.SPDXID)) refs.push(str(p.SPDXID));
        if (described.size === 1 && described.has(str(p.SPDXID))) continue; // the product itself
        parts.push({
          name: str(p.name), version: str(p.versionInfo),
          purl: objs(p.externalRefs).filter((r) => r.referenceType === "purl").map((r) => str(r.referenceLocator)).find(Boolean) || "",
          licence: said(p.licenseConcluded) || said(p.licenseDeclared),
          hashes: objs(p.checksums).map((h) => [str(h.algorithm), str(h.checksumValue)]),
          placed: () => linked.has(str(p.SPDXID)),
        });
      }
      relations.forEach(([a, kind, b]) => { if (kind !== "DESCRIBES" && kind !== "DESCRIBED_BY") link(a, b); });
      used = relations.flatMap(([a, , b]) => [a, b]).filter((r) => r && !r.startsWith("DocumentRef-"));
      known = new Set([...refs, "SPDXRef-DOCUMENT", "NONE", "NOASSERTION", ...[...objs(doc.files), ...objs(doc.snippets)].map((e) => str(e.SPDXID))]);
    } else return null;

    const plain = (v) => v.replace(/^(\d+:|v(?=\d))/, "").toLowerCase();
    const purlFits = (c) => {
      const m = c.purl.match(/^pkg:\/*[a-z][a-z0-9.+-]*\/([^\s?#]*[^\s?#/])(?:[?#]|$)/i);
      if (!m) return false;
      const last = m[1].split("/").pop();
      const at = last.lastIndexOf("@");
      if (at < 0) return true;
      if (!at) return false;
      let version = last.slice(at + 1);
      try { version = decodeURIComponent(version); } catch { return false; }
      return !version || !c.version || plain(version) === plain(c.version);
    };
    const strong = ([alg, value]) => HASH_DIGITS[alg.toUpperCase().replace(/[^A-Z0-9]/g, "")] === value.length && /^[0-9a-f]+$/i.test(value);
    const each = (id, fine) => {
      const missing = parts.filter((c) => !fine(c)).map((c) => [c.name || "?", id === "version" || c.version ? c.version : ""].filter(Boolean).join(" "));
      return { id, ok: parts.length > 0 && !missing.length, have: parts.length - missing.length, of: parts.length, missing };
    };
    const one = (id, ok) => ({ id, ok: Boolean(ok) });
    const stamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(str(date)) ? Date.parse(str(date)) : NaN;
    return {
      file, format, total: parts.length,
      checks: [
        one("format", SBOM_FORMATS.has(format)),
        one("date", stamp <= Date.now() + 86400000),
        one("author", author),
        one("product", product),
        one("list", parts.length),
        each("version", (c) => c.version && !INEXACT_VERSION.test(c.version)),
        each("purl", purlFits),
        each("graph", (c) => c.placed()),
        one("refs", new Set(refs).size === refs.length && used.every((r) => known.has(r))),
        each("licence", (c) => c.licence),
        each("hash", (c) => c.hashes.some(strong)),
      ],
    };
  }

  const sbomGap = (check, lang, max) => {
    const rest = check.missing.length - max;
    const list = check.missing.slice(0, max).join(", ") + (rest > 0 ? ` ${ut("more", { n: rest }, lang)}` : "");
    return ut("sbMissing", { list }, lang);
  };

  function sbomRequest(result, lang = currentLang) {
    const gaps = result.checks.filter((c) => !c.ok);
    if (!gaps.length) return "";
    return ut("sbAsk", {
      file: result.file,
      list: gaps.map((c) => `- ${ut(`sb_${c.id}`, {}, lang)}${c.of ? ` (${ut("sbOf", { n: c.have, m: c.of }, lang)}). ${sbomGap(c, lang, 20)}` : ""}`).join("\n"),
    }, lang);
  }

  let sbomChecks = [];
  function renderSbomChecks() {
    const box = document.getElementById("sbomCheck");
    if (!box) return;
    box.classList.toggle("hidden", !sbomChecks.length);
    box.innerHTML = sbomChecks.map((r, i) => {
      const fine = r.checks.filter((c) => c.ok).length;
      const row = (c) => `<li class="${c.ok ? "ok" : "gap"}"><span>${escapeHtml(ut(`sb_${c.id}`))}</span> <strong>${escapeHtml(c.of ? ut("sbOf", { n: c.have, m: c.of }) : ut(c.ok ? "sbYes" : "sbNo"))}</strong>${
        c.ok || !c.of ? "" : `<small>${escapeHtml(sbomGap(c, currentLang, 5))}</small>`}</li>`;
      return `<details${r.open ? " open" : ""}><summary><strong>${escapeHtml(ut("sbHead", { file: r.file, n: fine, m: r.checks.length }))}</strong></summary>
        <p>${escapeHtml(ut("sbIntro"))}</p>
        <ul>${r.checks.slice().sort((a, b) => a.ok - b.ok).map(row).join("")}</ul>
        ${fine < r.checks.length ? `<button type="button" class="btn btn-secondary btn-sm" data-sbom-request="${i}">${escapeHtml(ut("sbCopy"))}</button>` : ""}
        <p class="muted small">${escapeHtml(ut("sbLimit"))}</p></details>`;
    }).join("");
  }

  function showSbomChecks(list, underResults) {
    sbomChecks = list;
    const box = document.getElementById("sbomCheck");
    const place = document.getElementById(underResults ? "scanNotes" : "scanResults");
    if (box && list.length && place && place.after) place.after(box);
    renderSbomChecks();
  }

  const copySbomRequest = (button) => copyFrom(button, sbomRequest(sbomChecks[Number(button.getAttribute("data-sbom-request"))]), "sbCopy");

  async function copyFrom(button, text, label) {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = ut("copied");
      setTimeout(() => { button.textContent = ut(label); }, 2000);
    } catch {
      const pre = document.createElement("pre"); // no clipboard access: leave the text ready to select
      pre.textContent = text;
      pre.tabIndex = 0;
      button.replaceWith(pre);
      pre.focus();
    }
  }

  function pg() {
    return PROGRESS_I18N[currentLang] || PROGRESS_I18N.en;
  }

  // The bar under the text fills with the real share done; without a total it keeps moving.
  function showProgress(key, done = 0, total = 0) {
    const el = document.getElementById("scanStatus");
    if (!el) return;
    const num = (n) => n.toLocaleString(currentLang);
    el.textContent = singularize(pg()[key].replace("{x}", num(done)).replace("{y}", num(total)));
    el.setAttribute("data-share", total ? String(Math.floor((done / total) * 20) * 5) : "");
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
    setStatus(() => pg().cancelled);
    return true;
  }

  function t(key) {
    const I18N = window.CRACOMPLY_I18N || {};
    return (I18N[currentLang] && I18N[currentLang][key]) || (I18N.en && I18N.en[key]) || key;
  }

  function applyLang(lang) {
    const I18N = window.CRACOMPLY_I18N || {};
    currentLang = Object.hasOwn(I18N, lang) ? lang : "en";
    try { localStorage.setItem(LANG_KEY, currentLang); } catch (_) {}
    document.documentElement.lang = currentLang;
    document.title = ut("pageTitle");
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      const val = t(k);
      if (val && val !== k) el.textContent = val;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const k = el.getAttribute("data-i18n-placeholder");
      const val = t(k);
      if (val && val !== k) el.setAttribute("placeholder", val);
      if (el.id === "kevSearch") el.setAttribute("aria-label", el.placeholder);
    });
    const workspace = window.CRACOMPLY_WORKSPACE_API;
    if (workspace && workspace.refreshLanguage) workspace.refreshLanguage();
    updateClassifier();
    renderAnnexIChecklistForProject();
    syncAnnexVPreviewInputsForProject();
    const message = statusText; // drawing the results clears it
    if (lastScanContext) renderScanMetricsAndTable();
    else renderHistory();
    renderSbomChecks();
    if (message) setStatus(message);
    renderDiffSample();
    renderContextualProRecommendation();
    const previewBox = document.getElementById("freeProPreviewBox");
    if (previewRerender && previewBox && !previewBox.classList.contains("hidden")) {
      previewRefreshing = true;
      previewRerender();
      previewRefreshing = false;
    }
    renderKevStats();
    const msgs = document.getElementById("assistantMessages");
    const hello = msgs && msgs.querySelector(".ast-welcome");
    if (hello) hello.textContent = t("ast_welcome");
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  const LATE_ANSWER = "The answer did not finish in time";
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
      const resp = await fetch(url, { ...options, signal: ctrl.signal });
      // The body can stall after the headers arrive, so reading it has its own limit.
      for (const kind of ["json", "text"]) {
        const read = resp && resp[kind];
        if (typeof read !== "function") continue;
        resp[kind] = () => {
          let limit;
          const late = new Promise((_, reject) => {
            limit = setTimeout(() => { ctrl.abort(); reject(new Error(LATE_ANSWER)); }, 60000);
          });
          return Promise.race([read.call(resp), late]).finally(() => clearTimeout(limit));
        };
      }
      return resp;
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
    if (el) el.textContent = String(days);
  }

  async function loadKevDataset() {
    try {
      const resp = await fetchWithTimeout("/data/kev-cra.json", { cache: "no-store" }, 12000);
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
      const daysSince = (t) => (Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 86400000)) : null);
      let ageDays = daysSince(parsedDate);
      // CISA sometimes publishes nothing for more than a week. An older release is still current if our daily job
      // compared it with CISA recently; beyond 30 days it is treated as stale regardless.
      if (ageDays !== null && ageDays > 7 && ageDays <= 30) {
        try {
          const chk = await fetchWithTimeout("/data/kev-check.json", { cache: "no-store" }, 8000);
          const t = chk.ok ? Date.parse(String((await chk.json()).checkedAtUtc || "")) : NaN;
          if (Number.isFinite(t) && t - Date.now() <= 15 * 60 * 1000) ageDays = Math.min(ageDays, daysSince(t));
        } catch (_) { /* no check stamp: keep the release age */ }
      }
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
      kevVersion = data.catalogVersion || updatedStr.slice(0, 10);
      renderKevStats();
    } catch (err) {
      kevSet = new Set();
      kevLoadState = { status: "failed", catalogSize: 0, catalogDate: null, ageDays: null, isStale: false, isPartial: false, error: lookupReason(err) };
      renderKevStats();
    }
  }

  function renderKevStats() {
    if (kevLoadState.status === "pending") return;
    renderWatch();
    const total = document.getElementById("kevTotalStat");
    const updated = document.getElementById("kevUpdatedStat");
    if (kevLoadState.status === "failed") {
      if (total) total.textContent = ut("kevOffline");
      const body = document.getElementById("kevTableBody");
      if (body) body.innerHTML = `<tr><td colspan="5" class="muted">${escapeHtml(ut("kevFail", { err: showStored(kevLoadState.error) }))}</td></tr>`;
      return;
    }
    if (total) total.textContent = String(kevSet.size);
    const badge = kevLoadState.isPartial ? ` ${ut("kevPartial")}` : (kevLoadState.isStale ? ` ${ut("kevStale")}` : "");
    if (updated) updated.textContent = ut("kevCatalog", { v: kevVersion }) + badge;
    renderKevTable();
  }

  function renderKevTable() {
    const q = (document.getElementById("kevSearch").value || "").trim().toLowerCase();
    const ransomOnly = document.getElementById("kevRansomOnly").checked;
    const filtered = kevRecent.filter((item) => {
      if (ransomOnly && item.knownRansomwareCampaignUse !== "Known") return false;
      if (!q) return true;
      return `${item.cveID} ${item.vendorProject} ${item.product} ${item.vulnerabilityName}`.toLowerCase().includes(q);
    });
    const chart = document.getElementById("kevChart"), charts = window.CRACOMPLY_CHARTS;
    const listed = kevMonth ? filtered.filter((item) => String(item.dateAdded).startsWith(kevMonth)) : filtered;
    if (chart && charts) charts.drawKev(chart, filtered, kevMonth, (month) => { kevMonth = month; renderKevTable(); });
    const shown = document.getElementById("kevShown");
    if (shown) shown.textContent = ut("kevShown", { n: listed.length, m: kevRecent.length, k: Math.min(80, listed.length) });
    const tbody = document.getElementById("kevTableBody");
    if (!listed.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="muted">${escapeHtml(ut("kevNone"))}</td></tr>`;
      return;
    }
    tbody.innerHTML = listed.slice(0, 80).map(kevRow).join("");
  }

  function pagerHtml(p) {
    const btn = (id, key, off) => `<button type="button" class="btn btn-sm btn-secondary" id="${id}"${off ? " disabled" : ""}>${escapeHtml(ut(key))}</button>`;
    return `<span class="muted small">${escapeHtml(ut("pageNow", p))}</span><div style="display:flex;gap:0.4rem">${btn("vulnPrevPage", "pagePrev", p.page <= 1)}${btn("vulnNextPage", "pageNext", p.page >= p.pages)}</div>`;
  }

  function kevDay(day) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) return escapeHtml(day || "");
    return `<time datetime="${day}">${escapeHtml(dayText(day))}</time>`;
  }

  function kevRow(item) {
    return `
      <tr role="row">
        <td role="cell"><a href="https://nvd.nist.gov/vuln/detail/${encodeURIComponent(item.cveID)}" target="_blank" rel="noopener"><code>${escapeHtml(item.cveID)}</code></a></td>
        <td role="cell" translate="no"><strong>${escapeHtml(item.vendorProject)}</strong><br><span class="muted small">${escapeHtml(item.product)}</span></td>
        <td role="cell" translate="no">${escapeHtml(item.vulnerabilityName)}</td>
        <td role="cell" data-label="${escapeHtml(ut("cellAdded"))}">${kevDay(item.dateAdded)}</td>
        <td role="cell" data-label="Ransomware">${item.knownRansomwareCampaignUse === "Known" ? `<span class="tag-kev">${escapeHtml(ut("ransomYes"))}</span>` : `<span class="muted small">${escapeHtml(ut("ransomNo"))}</span>`}</td>
      </tr>
    `;
  }

  // A whole project can be given at once: these are the files worth reading in it.
  const MAX_FILES = 50, MAX_WALK = 20000, MAX_FILE_MB = 50;
  const isArchive = (name) => /\.(zip|rar|7z|tar|tgz|gz|bz2|xz)$/i.test(name);
  const tooBig = (size) => Number(size) > MAX_FILE_MB * 1024 * 1024;
  const SKIPPED_FOLDERS = /^(\..*|node_modules|bower_components|vendor|dist|build|out|target|bin|obj|venv|site-packages|__pycache__|coverage|pods|__?fixtures__?|fixtures|testdata)$/i;
  const NPM_LOCKS = ["package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "pnpm-lock.yml", "yarn.lock", "bun.lock", "deno.lock"];
  const PY_LOCKS = ["uv.lock", "poetry.lock", "pdm.lock", "pipfile.lock", "pylock.toml"];
  const NAMED_PYLOCK = /^pylock\.[^.]+\.toml$/;
  const OTHER_LISTS = new Set(["go.mod", "cargo.lock", "composer.lock", "pom.xml", "gradle.lockfile", "gemfile.lock", "pubspec.lock", "mix.lock", "package.resolved", "renv.lock", "conan.lock"]);
  const folderOf = (path) => path.split("/").slice(0, -1).join("/");
  const isInside = (dir, parent) => parent === "" || dir === parent || dir.startsWith(`${parent}/`);

  function pickManifests(paths) {
    const all = paths.filter((p) => !p.split("/").slice(0, -1).some((part) => SKIPPED_FOLDERS.test(part)))
      .map((path) => ({ path, dir: folderOf(path), base: path.split("/").pop().toLowerCase() }));
    // Two lockfiles of the same ecosystem in one folder describe the same packages: the first of the list is enough.
    const locksOf = (list) => all.filter((f) => list.includes(f.base)
      && !all.some((o) => o.dir === f.dir && list.includes(o.base) && list.indexOf(o.base) < list.indexOf(f.base)));
    const npm = locksOf(NPM_LOCKS), py = locksOf(PY_LOCKS), nuget = all.filter((f) => f.base === "packages.lock.json");
    const isVcpkg = (f) => f.base === "status" && /(^|\/)vcpkg$/.test(f.dir);
    const keep = (f) => {
      if (f.base === "package.json") return !npm.some((l) => isInside(f.dir, l.dir));
      if (/^requirements.*\.txt$/.test(f.base) || (f.base.endsWith(".txt") && /(^|\/)requirements$/i.test(f.dir))) return !py.some((l) => l.dir === f.dir) && !all.some((o) => NAMED_PYLOCK.test(o.base) && o.dir === f.dir);
      if (NAMED_PYLOCK.test(f.base)) return !py.some((l) => l.dir === f.dir && l.base !== "pylock.toml");
      if (/\.(cs|fs|vb)proj$/.test(f.base) || f.base === "packages.config") return !nuget.some((l) => l.dir === f.dir);
      if (/^directory\.(packages|build)\.props$/.test(f.base)) return !nuget.some((l) => isInside(l.dir, f.dir));
      // The catalog belongs to the folder above "gradle"; a lock file there says more.
      if (f.base.endsWith(".versions.toml")) return !all.some((o) => o.base === "gradle.lockfile" && isInside(o.dir, folderOf(f.dir)));
      if (/^conanfile\.(txt|py)$/.test(f.base)) return !all.some((o) => o.base === "conan.lock" && o.dir === f.dir);
      if (isVcpkg(f)) return true;
      // The recipes of vcpkg itself are not this project's list.
      if (f.base === "vcpkg.json") return !/(^|\/)ports\/[^/]+$/.test(f.dir) && !all.some(isVcpkg);
      return OTHER_LISTS.has(f.base) || npm.includes(f) || py.includes(f) || nuget.includes(f);
    };
    let picked = all.filter(keep);
    if (!picked.length) picked = all.filter((f) => /(^|[.-])s?bom([.-].*)?\.(json|xml)$|\.(cdx|cyclonedx|spdx|spdx3|syft|deps)\.(json|xml)$|\.spdx$|\.jsonld$|^(syft|trivy)[^/]*\.json$/.test(f.base));
    // What a supplier says about its vulnerabilities comes along with the lists.
    picked = picked.concat(all.filter((f) => /(^|[._-])(open)?vex([._-].*)?\.json$/.test(f.base) && !picked.includes(f)));
    const depth = (f) => f.path.split("/").length;
    return picked.sort((a, b) => depth(a) - depth(b)).map((f) => f.path);
  }

  // The browser gives folders in two shapes (dropped entries and picker handles). Both become { name, kids(), file() }.
  const entryNode = (e) => ({
    name: e.name,
    file: () => new Promise((ok, fail) => e.file(ok, fail)),
    kids: e.isDirectory ? async () => {
      const reader = e.createReader(), out = [];
      for (;;) { // the browser hands them over in batches of about a hundred
        const part = await new Promise((ok, fail) => reader.readEntries(ok, fail));
        if (!part.length) return out.map(entryNode);
        out.push(...part);
      }
    } : null,
  });
  const handleNode = (h) => ({
    name: h.name,
    file: () => h.getFile(),
    kids: h.kind === "directory" ? async () => { const out = []; for await (const k of h.values()) out.push(handleNode(k)); return out; } : null,
  });

  // The code of the folder is only listed here. It is read later, if the person asks for it.
  const codeFiles = (seen) => Array.from(seen).filter(([path]) => codeLang(path) && !path.split("/").slice(0, -1).some((part) => SKIPPED_FOLDERS.test(part))).map(([path, node]) => ({ name: path, file: async () => (node.file ? node.file() : node) }));

  async function filesFromNodes(nodes) {
    const loose = nodes.filter((n) => !n.kids), roots = nodes.filter((n) => n.kids);
    const seen = new Map();
    let queue = roots.map((n) => ({ node: n, path: roots.length > 1 ? `${n.name}/` : "" })), big = false;
    while (queue.length && !big) {
      const next = [];
      for (const { node, path } of queue) {
        for (const kid of await node.kids()) {
          if (seen.size + next.length >= MAX_WALK) { big = true; break; }
          if (!kid.kids) seen.set(path + kid.name, kid);
          else if (!SKIPPED_FOLDERS.test(kid.name)) next.push({ node: kid, path: `${path}${kid.name}/` });
        }
        if (big) break;
      }
      queue = next;
    }
    const picked = pickManifests(Array.from(seen.keys()));
    const files = [];
    for (const n of loose) files.push({ name: n.name, file: await n.file() }); // chosen one by one: always read
    for (const path of picked) files.push({ name: path, file: await seen.get(path).file() });
    return { files, folder: roots.length === 1 ? roots[0].name : "", folders: roots.map((n) => n.name), big, code: codeFiles(seen) };
  }
  const filesFromEntries = (entries) => filesFromNodes(entries.map(entryNode));

  /* shared-reader:begin (copied into the Kit app by scripts/sync_kit_reader.py) */
  const SUPPORTED_FILES = "package-lock.json, yarn.lock, pnpm-lock.yaml, bun.lock, deno.lock, package.json, requirements.txt, poetry.lock, uv.lock, pdm.lock, pylock.toml, Pipfile.lock, go.mod, Cargo.lock, composer.lock, pom.xml, gradle.lockfile, packages.lock.json, .csproj, packages.config, Directory.Packages.props, Gemfile.lock, pubspec.lock, mix.lock, .deps.json, Package.resolved, renv.lock, libs.versions.toml, conan.lock, conanfile.txt, conanfile.py, vcpkg.json, vcpkg status, Syft, Trivy, CycloneDX, SPDX";
  // C and C++ have no package registry with advisories: OSV.dev answers by source repository instead.
  // Only libraries for which it really answered with known vulnerabilities are here; the rest are shown as not checked.
  const CPP_REPOS_TEXT = `
    zlib=madler/zlib openssl=openssl/openssl curl,libcurl=curl/curl expat,libexpat=libexpat/libexpat sqlite3,sqlite=sqlite/sqlite
    libpng=pnggroup/libpng libtiff,tiff=gitlab.com/libtiff/libtiff libxslt=gitlab.gnome.org/gnome/libxslt glib=gnome/glib libxml2=gnome/libxml2
    libssh=gitlab.com/libssh/libssh-mirror libssh2=libssh2/libssh2 libarchive=libarchive/libarchive wolfssl=wolfssl/wolfssl cjson=davegamble/cjson
    pcre2=pcre2project/pcre2 libraw=libraw/libraw libcoap=obgm/libcoap crowcpp-crow,crow=crowcpp/crow nanopb=nanopb/nanopb jq=jqlang/jq
    mosquitto=eclipse-mosquitto/mosquitto zephyr=zephyrproject-rtos/zephyr u-boot=u-boot/u-boot busybox=mirror/busybox bluez=bluez/bluez
    brotli=google/brotli dbus=gitlab.freedesktop.org/dbus/dbus avahi=avahi/avahi net-snmp=net-snmp/net-snmp lwip=lwip-tcpip/lwip
    libmodbus=stephane/libmodbus esp-idf=espressif/esp-idf micropython=micropython/micropython netxduo=eclipse-threadx/netxduo
    threadx=eclipse-threadx/threadx contiki-ng=contiki-ng/contiki-ng riot=riot-os/riot strongswan=strongswan/strongswan openvpn=openvpn/openvpn
    libsystemd,systemd=systemd/systemd cyrus-sasl=cyrusimap/cyrus-sasl libtomcrypt=libtom/libtomcrypt libtommath=libtom/libtommath
    oniguruma=kkos/oniguruma uriparser=uriparser/uriparser arrow=apache/arrow zeromq,libzmq=zeromq/libzmq rabbitmq-c,librabbitmq=alanxz/rabbitmq-c
    jansson=akheron/jansson msgpack-c=msgpack/msgpack-c capnproto=capnproto/capnproto sdl,sdl2=libsdl-org/sdl assimp=assimp/assimp
    imagemagick=imagemagick/imagemagick exiv2=exiv2/exiv2 libheif=strukturag/libheif libsndfile=libsndfile/libsndfile
    xz_utils,liblzma,xz=tukaani-project/xz freetype=freetype/freetype harfbuzz=harfbuzz/harfbuzz grpc=grpc/grpc libnghttp2,nghttp2=nghttp2/nghttp2
    c-ares=c-ares/c-ares civetweb=civetweb/civetweb mongoose=cesanta/mongoose libwebsockets=warmcat/libwebsockets cpp-httplib=yhirose/cpp-httplib
    zstd=facebook/zstd protobuf-c=protobuf-c/protobuf-c yaml-cpp=jbeder/yaml-cpp tinyxml2=leethomason/tinyxml2
    gstreamer=gitlab.freedesktop.org/gstreamer/gstreamer libgcrypt=gpg/libgcrypt gnutls,libgnutls=gitlab.com/gnutls/gnutls libusb=libusb/libusb
    libzip=nih-at/libzip hiredis=redis/hiredis redis=redis/redis lua=lua/lua openjpeg=uclouvain/openjpeg
    flac=xiph/flac open62541=open62541/open62541 krb5=krb5/krb5 openssh=openssh/openssh-portable libuv=libuv/libuv
    libjpeg-turbo=libjpeg-turbo/libjpeg-turbo lz4=lz4/lz4`;
  const CPP_REPOS = new Map(CPP_REPOS_TEXT.trim().split(/\s+/).flatMap((row) => {
    const [names, repo] = row.split("=");
    return names.split(",").map((n) => [n, `https://${repo.split("/")[0].includes(".") ? "" : "github.com/"}${repo}`]);
  }));
  const CPP_URLS = new Set(CPP_REPOS.values());
  const isRepoName = (name) => CPP_URLS.has(String(name || ""));

  /** How to ask about a C or C++ library: its repository and plain version, or null when that is not known. */
  function repoOf(ecosystem, name, version, purl) {
    const plain = String(version).replace(/#\d+$/, "").replace(/^v(?=\d)/i, "");
    // OSV ignores a final letter: it answers the same for OpenSSL 1.1.1 and 1.1.1t. And it knows OpenSSH 9.3 only as 9.3p1.
    if (!/^\d/.test(plain) || /\d[a-z]{1,2}$/i.test(plain)) return null;
    const from = String(purl || "").match(/^pkg:(generic|github)\/([^@?#]+)/i);
    let url = "";
    if (ecosystem === "conan" || ecosystem === "vcpkg" || (from && from[1].toLowerCase() === "generic")) url = CPP_REPOS.get(String(name).toLowerCase()) || "";
    else if (from) url = `https://github.com/${from[2].toLowerCase()}`;
    if (/openssh-portable$/.test(url) && !/p\d+$/i.test(plain)) return null;
    return isRepoName(url) ? { osvName: url, osvVersion: plain } : null;
  }
  const OSV_SUPPORTED_ECOSYSTEMS = new Set(["npm", "PyPI", "Go", "crates.io", "Packagist", "Maven", "RubyGems", "NuGet", "Pub", "Hex", "SwiftURL", "CRAN"]);
  // Linux releases OSV.dev really holds advisories for. It answers "nothing found" for any other release,
  // so those packages are reported as not checked.
  const OSV_LINUX_RELEASES = {
    Debian: (v) => Number(v) >= 8 && Number(v) <= 14,
    Alpine: (v) => /^v3\.\d+$/.test(v) && Number(v.slice(3)) >= 8 && Number(v.slice(3)) <= 25,
    Ubuntu: (v) => ["16.04", "18.04", "20.04", "22.04", "24.04", "26.04"].includes(v),
  };
  const isLinuxEcosystem = (eco) => /^(Debian|Alpine|Ubuntu)(:|$)/.test(String(eco || ""));
  const isOsvEcosystem = (eco) => {
    const [distro, release] = String(eco || "").split(":");
    return OSV_SUPPORTED_ECOSYSTEMS.has(eco) || Boolean(release && OSV_LINUX_RELEASES[distro] && OSV_LINUX_RELEASES[distro](release));
  };

  function ecosystemFromPurl(purl) {
    const s = String(purl || "").trim();
    if (!s.startsWith("pkg:")) return null;
    const m = s.match(/^pkg:([a-z0-9.+-]+)\//i);
    if (!m) return null;
    const t = m[1].toLowerCase();
    const map = { npm: "npm", pypi: "PyPI", golang: "Go", cargo: "crates.io", composer: "Packagist", maven: "Maven", gem: "RubyGems", deb: "Debian", rpm: "RPM", apk: "Alpine", nuget: "NuGet", pub: "Pub", hex: "Hex", swift: "SwiftURL", cran: "CRAN", bioconductor: "Bioconductor", generic: "generic" };
    return map[t] || t;
  }

  function parsePurl(purl) {
    const m = String(purl || "").trim().match(/^pkg:([a-z0-9.+-]+)\/([^?#]+)(?:\?([^#]*))?/i);
    if (!m) return null;
    const dec = (v) => { try { return decodeURIComponent(v); } catch (_) { return v; } };
    const at = m[2].lastIndexOf("@");
    const hasVersion = at > 0 && !m[2].slice(at).includes("/");
    const path = (hasVersion ? m[2].slice(0, at) : m[2]).split("/").filter(Boolean).map(dec);
    const qualifiers = {};
    for (const part of (m[3] || "").split("&")) {
      const eq = part.indexOf("=");
      if (eq > 0) qualifiers[part.slice(0, eq).toLowerCase()] = dec(part.slice(eq + 1));
    }
    return { type: m[1].toLowerCase(), name: path.pop() || "", namespace: path.join("/"), version: hasVersion ? dec(m[2].slice(at + 1)) : "", qualifiers };
  }

  const LINUX_CODENAMES = { jessie: "8", stretch: "9", buster: "10", bullseye: "11", bookworm: "12", trixie: "13", xenial: "16.04", bionic: "18.04", focal: "20.04", jammy: "22.04", noble: "24.04" };

  // Package identity as OSV.dev knows it. SBOM tools split scoped names ("@angular" + "core") and list Linux
  // binaries, while advisories use the full name and, for Linux, the source package of one release.
  function identifyComponent(purl, name, group, version, hostOs) {
    const p = parsePurl(purl);
    const eco = ecosystemFromPurl(purl);
    if (!p || !eco) {
      const scoped = String(group || "").startsWith("@");
      return { ecosystem: scoped ? "npm" : group ? "Maven" : "generic", name: scoped ? `${group}/${name}` : String(name), group: scoped ? "" : group || "", version };
    }
    const ver = version || p.version;
    if (["npm", "Go", "Packagist", "SwiftURL"].includes(eco)) return { ecosystem: eco, name: p.namespace ? `${p.namespace}/${p.name}` : p.name, version: ver };
    if (eco === "Maven") return { ecosystem: eco, name: p.name, group: p.namespace || group || "", version: ver };
    if (eco !== "Debian" && eco !== "Alpine") return { ecosystem: eco, name: OSV_SUPPORTED_ECOSYSTEMS.has(eco) ? p.name : String(name), version: ver };
    const ns = p.namespace.toLowerCase();
    const distro = ns === "ubuntu" ? "Ubuntu" : ns === "debian" || ns === "alpine" ? eco : "";
    if (!distro) return { ecosystem: eco, name: String(name), version: ver };
    const raw = String(p.qualifiers.distro || hostOs || "").toLowerCase();
    const release = LINUX_CODENAMES[raw.replace(/^[a-z]+-/, "")] || (raw.match(/\d+(?:\.\d+)?/) || [])[0] || "";
    const [srcName, srcVersion] = String(p.qualifiers.upstream || "").split("@");
    const epoch = Number(p.qualifiers.epoch) > 0 && !String(ver).includes(":") ? `${p.qualifiers.epoch}:` : "";
    return {
      ecosystem: release ? `${distro}:${distro === "Debian" ? release.split(".")[0] : distro === "Alpine" ? `v${release}` : release}` : distro,
      name: String(name), version: ver, osvName: srcName || p.name, osvVersion: srcVersion || `${epoch}${ver}`,
    };
  }

  // Small XML reader for manifests (no namespaces, no external entities): { tag, attrs, text, children }.
  function readXml(text) {
    const unescape = (v) => v.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[0-9a-f]+);/gi, (all, e) => ({ lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" })[e.toLowerCase()]
      || (e[0] === "#" ? String.fromCodePoint(Math.min(0x10ffff, /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)))) : all));
    const root = { tag: "", attrs: {}, text: "", children: [] };
    const stack = [root];
    const src = String(text || "").replace(/^\uFEFF/, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<\?[\s\S]*?\?>/g, "").replace(/<!DOCTYPE[^>]*>/gi, "");
    const re = /<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
    let m, end = 0;
    while ((m = re.exec(src))) {
      if (m.index !== end) throw new Error("Malformed XML manifest");
      end = re.lastIndex;
      const top = stack[stack.length - 1];
      if (m[1] !== undefined) top.text += m[1];
      else if (m[6] !== undefined) top.text += unescape(m[6]);
      else {
        const tag = m[3].split(":").pop();
        if (m[2]) {
          if (stack.length < 2 || top.tag !== tag) throw new Error("Malformed XML manifest");
          stack.pop();
          continue;
        }
        const node = { tag, attrs: {}, text: "", children: [] };
        for (const a of m[4].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) node.attrs[a[1]] = unescape(a[2] ?? a[3]);
        top.children.push(node);
        if (!m[5]) stack.push(node);
      }
    }
    if (end !== src.length || stack.length !== 1 || !root.children.length) throw new Error("Malformed XML manifest");
    return root;
  }
  const xmlChild = (node, tag) => (node ? node.children.find((c) => c.tag === tag) : undefined);
  const xmlText = (node, tag) => { const c = xmlChild(node, tag); return c ? c.text.trim() : ""; };
  const xmlAll = (node, tag) => node.children.flatMap((c) => [...(c.tag === tag ? [c] : []), ...xmlAll(c, tag)]);

  function cycloneDxFromXml(text) {
    const hashes = (n) => ((xmlChild(n, "hashes") || {}).children || []).map((h) => ({ alg: h.attrs.alg, content: h.text.trim() }));
    const component = (c) => ({
      "bom-ref": c.attrs["bom-ref"], type: c.attrs.type, group: xmlText(c, "group"), name: xmlText(c, "name"), version: xmlText(c, "version"), purl: xmlText(c, "purl"), scope: xmlText(c, "scope"),
      properties: ((xmlChild(c, "properties") || {}).children || []).map((p) => ({ name: p.attrs.name, value: p.text.trim() })),
      licenses: ((xmlChild(c, "licenses") || {}).children || []).map((l) => (l.tag === "expression" ? { expression: l.text.trim() } : { license: { id: xmlText(l, "id"), name: xmlText(l, "name") } })),
      hashes: hashes(c),
      externalReferences: ((xmlChild(c, "externalReferences") || {}).children || []).map((r) => ({ type: r.attrs.type, url: xmlText(r, "url"), hashes: hashes(r) })),
      components: list(c),
    });
    const list = (n) => ((xmlChild(n, "components") || {}).children || []).filter((c) => c.tag === "component").map(component);
    const bom = xmlChild(readXml(text), "bom");
    if (!bom) throw new Error("Malformed XML manifest");
    const meta = xmlChild(bom, "metadata"), own = xmlChild(meta, "component");
    const kids = (node, tag) => (xmlChild(node, tag) || {}).children || [];
    const named = (nodes) => nodes.map((n) => ({ name: xmlText(n, "name") }));
    const schema = Object.values(bom.attrs).map((v) => v.match(/cyclonedx\.org\/schema\/bom\/([\d.]+)/i)).find(Boolean);
    const tools = kids(meta, "tools");
    return {
      bomFormat: "CycloneDX", specVersion: schema ? schema[1] : "", components: list(bom),
      metadata: {
        ...(own ? { component: component(own) } : {}), timestamp: xmlText(meta, "timestamp"),
        tools: { components: named([...tools.filter((n) => n.tag === "tool"), ...tools.filter((n) => /^(components|services)$/.test(n.tag)).flatMap((n) => n.children)]) },
        authors: named(kids(meta, "authors")),
        manufacturer: { name: xmlText(xmlChild(meta, "manufacturer") || xmlChild(meta, "manufacture"), "name") },
      },
      services: kids(bom, "services").map((n) => ({ "bom-ref": n.attrs["bom-ref"], name: xmlText(n, "name") })),
      dependencies: ((xmlChild(bom, "dependencies") || {}).children || []).map((d) => ({ ref: d.attrs.ref, dependsOn: d.children.map((x) => x.attrs.ref) })),
    };
  }

  function spdxFromTagValue(text) {
    const doc = { spdxVersion: "SPDX", creationInfo: { creators: [] }, packages: [], files: [], snippets: [], documentDescribes: [], relationships: [] };
    let cur = null;
    for (const line of String(text).replace(/<text>[\s\S]*?<\/text>/g, "").split(/\r?\n/)) {
      const m = line.match(/^(\w+):\s*(.*?)\s*$/);
      if (!m) continue;
      if (m[1] === "PackageName") doc.packages.push(cur = { name: m[2], externalRefs: [], checksums: [] });
      else if (m[1] === "SPDXVersion") doc.spdxVersion = m[2];
      else if (m[1] === "DocumentName") doc.name = m[2];
      else if (m[1] === "Created") doc.creationInfo.created = m[2];
      else if (m[1] === "Creator") doc.creationInfo.creators.push(m[2]);
      else if (m[1] === "FileName") doc.files.push(cur = {});
      else if (m[1] === "SnippetSPDXID") { doc.snippets.push({ SPDXID: m[2] }); cur = null; }
      else if (m[1] === "Relationship") {
        const r = m[2].match(/^(\S+)\s+(\w+)\s+(\S+)/);
        if (r && r[1] === "SPDXRef-DOCUMENT" && r[2] === "DESCRIBES") doc.documentDescribes.push(r[3]);
        else if (r) doc.relationships.push({ spdxElementId: r[1], relationshipType: r[2], relatedSpdxElement: r[3] });
      } else if (m[1] === "LicenseID") cur = null;
      else if (!cur) continue;
      else if (m[1] === "SPDXID") cur.SPDXID = m[2];
      else if (!cur.externalRefs) continue; // a file, not a package
      else if (m[1] === "PackageChecksum") {
        const h = m[2].match(/^(\S+):\s*(\S+)$/);
        if (h) cur.checksums.push({ algorithm: h[1], checksumValue: h[2] });
      } else if (m[1] === "PackageVersion") cur.versionInfo = m[2];
      else if (m[1] === "PackageLicenseConcluded") cur.licenseConcluded = m[2];
      else if (m[1] === "PackageLicenseDeclared") cur.licenseDeclared = m[2];
      else if (m[1] === "ExternalRef") {
        const r = m[2].match(/^\S+\s+purl\s+(\S+)/);
        if (r) cur.externalRefs.push({ referenceType: "purl", referenceLocator: r[1] });
      }
    }
    return doc;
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

  // Older Trivy files name the kind of each result but give no identifier for its packages.
  const TRIVY_TYPES = { npm: "npm yarn pnpm bun node-pkg", pypi: "pip pipenv poetry uv python-pkg", golang: "gomod gobinary", cargo: "cargo rustbinary", composer: "composer composer-vendor", gem: "bundler gemspec", maven: "jar pom gradle sbt", nuget: "nuget dotnet-core packages-props", pub: "pub", hex: "hex" };
  function trivyPurl(kind, name, version) {
    const type = Object.keys(TRIVY_TYPES).find((t) => TRIVY_TYPES[t].split(" ").includes(kind));
    return type && name && version ? `pkg:${type}/${name.replace("@", "%40").replace(":", "/")}@${version}` : "";
  }

  // Lists that other tools write in their own shape, turned into the two standard ones read below.
  function convertList(data) {
    const objs = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
    const str = (v) => (typeof v === "string" ? v.trim() : "");
    const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
    const licences = (v) => list(v).map((l) => str(l) || str(l && l.spdxExpression) || str(l && l.value)).filter(Boolean).map((expression) => ({ expression }));
    const system = (name, version) => (str(name) && str(version) ? [{ type: "operating-system", name: str(name), version: str(version) }] : []);
    const cdx = (label, components, edges, root) => ({
      label, cyclonedx: {
        metadata: { component: { "bom-ref": root } }, components,
        dependencies: Array.from(edges, ([ref, dependsOn]) => ({ ref, dependsOn })),
      },
    });
    const edges = new Map();
    const needs = (a, b) => { edges.set(a, [...(edges.get(a) || []), b]); };

    if (Array.isArray(data.artifacts) && (data.artifactRelationships || (data.descriptor && data.descriptor.name === "syft"))) {
      for (const r of objs(data.artifactRelationships)) if (r.type === "dependency-of") needs(r.child, r.parent);
      const distro = data.distro || {};
      return cdx("Syft", [...system(distro.id, distro.versionID), ...objs(data.artifacts).map((a) => ({
        type: "library", "bom-ref": a.id, name: str(a.name), version: str(a.version), purl: str(a.purl), licenses: licences(a.licenses),
      }))], edges);
    }

    if (data.SchemaVersion && Array.isArray(data.Results) && data.Results.some((r) => r && Array.isArray(r.Packages))) {
      const os = (data.Metadata && data.Metadata.OS) || {};
      const components = system(os.Family, os.Name);
      objs(data.Results).forEach((r, i) => objs(r.Packages).forEach((p) => {
        const ref = (id) => `${i}|${id}`;
        if (p.Relationship === "root" || p.Relationship === "workspace") return;
        if (p.Relationship === "direct") needs("root", ref(p.ID));
        for (const id of list(p.DependsOn)) needs(ref(p.ID), ref(id));
        components.push({
          type: "library", "bom-ref": ref(p.ID), name: str(p.Name), version: [str(p.Version), str(p.Release)].filter(Boolean).join("-"),
          purl: str(p.Identifier && p.Identifier.PURL) || trivyPurl(str(r.Type), str(p.Name), str(p.Version)), licenses: licences(p.Licenses),
        });
      }));
      return cdx("Trivy", components, edges, "root");
    }

    // The .deps.json that a .NET build leaves next to the program.
    if (data.runtimeTarget && data.libraries && typeof data.libraries === "object") {
      const target = (data.targets || {})[str(data.runtimeTarget) || str(data.runtimeTarget.name)] || {};
      const keys = Object.keys(data.libraries);
      const byName = new Map(keys.map((k) => [k.split("/")[0].toLowerCase(), k]));
      const type = (k) => str((data.libraries[k] || {}).type);
      const used = new Set();
      for (const [key, lib] of Object.entries(target)) {
        for (const name of Object.keys((lib && lib.dependencies) || {})) {
          const other = byName.get(name.toLowerCase());
          if (other) { needs(key, other); used.add(other); }
        }
      }
      for (const k of keys) if (type(k) === "project" && !used.has(k)) needs("root", k);
      return cdx(".deps.json", keys.filter((k) => /^(package|runtimepack)$/.test(type(k))).map((k) => {
        const [name, version] = [k.split("/")[0].replace(/^runtimepack\./, ""), k.split("/")[1] || ""];
        return { type: "library", "bom-ref": k, name, version, purl: `pkg:nuget/${name}@${version}` };
      }), edges, "root");
    }

    if (Array.isArray(data["@graph"])) {
      const all = objs(data["@graph"]);
      if (!/spdx\.org\/rdf\/3/.test(JSON.stringify(data["@context"] || "")) && !all.some((e) => e.type === "software_Package")) return null;
      const idOf = (e) => str(e.spdxId) || str(e["@id"]);
      const byId = new Map(all.map((e) => [idOf(e), e]));
      const doc = all.find((e) => e.type === "SpdxDocument") || {};
      const info = byId.get(doc.creationInfo) || (doc.creationInfo && typeof doc.creationInfo === "object" ? doc.creationInfo : all.find((e) => e.type === "CreationInfo")) || {};
      const roots = (ids, depth) => list(ids).flatMap((id) => {
        const e = byId.get(id);
        return e && /(Sbom|Bom|Bundle|SpdxDocument)$/.test(e.type) ? (depth ? roots(e.rootElement, depth - 1) : []) : [id];
      });
      const relations = all.filter((e) => /Relationship$/.test(str(e.type)));
      const licence = (id, kind) => relations.filter((r) => r.from === id && r.relationshipType === kind).flatMap((r) => list(r.to)).map((to) => {
        const e = byId.get(to) || {};
        return str(e.simplelicensing_licenseExpression) || (/spdx\.org\/licenses\/([^/]+)$/.exec(str(to)) || [])[1] || "";
      }).filter(Boolean).join(" AND ");
      return {
        label: "SPDX", spdx: {
          spdxVersion: `SPDX-${str(info.specVersion) || "3"}`, name: str(doc.name), documentDescribes: roots(doc.rootElement, 3),
          creationInfo: { created: info.created, creators: [...list(info.createdBy), ...list(info.createdUsing)] },
          files: all.filter((e) => e.type === "software_File").map((e) => ({ SPDXID: idOf(e) })),
          relationships: relations.filter((r) => r.relationshipType === "dependsOn" || r.relationshipType === "contains")
            .flatMap((r) => list(r.to).filter((to) => !/NoneElement$|NoAssertionElement$/.test(to)).map((to) => ({ spdxElementId: r.from, relationshipType: r.relationshipType === "contains" ? "CONTAINS" : "DEPENDS_ON", relatedSpdxElement: to }))),
          packages: all.filter((e) => e.type === "software_Package").map((e) => {
            const purl = str(e.software_packageUrl) || objs(e.externalIdentifier).filter((x) => x.externalIdentifierType === "packageUrl").map((x) => str(x.identifier))[0] || "";
            return {
              SPDXID: idOf(e), name: str(e.name), versionInfo: str(e.software_packageVersion),
              licenseConcluded: licence(idOf(e), "hasConcludedLicense"), licenseDeclared: licence(idOf(e), "hasDeclaredLicense"),
              externalRefs: purl ? [{ referenceType: "purl", referenceLocator: purl }] : [],
              checksums: objs(e.verifiedUsing).map((h) => ({ algorithm: str(h.algorithm).toUpperCase(), checksumValue: str(h.hashValue) })),
            };
          }),
        },
      };
    }
    return null;
  }

  // Reports of other scanners name only the packages with known vulnerabilities. Returns the command that writes the full list.
  function fullListCommand(data) {
    if (data.auditReportVersion || (data.advisories && data.metadata)) return "npm install --package-lock-only";
    if (data.SchemaVersion && (Array.isArray(data.Results) || data.ArtifactName)) return "trivy fs --format cyclonedx --output sbom.json .";
    const first = (list) => (Array.isArray(list) && list[0]) || {};
    const grype = Array.isArray(data.matches) && ((data.descriptor && data.descriptor.name === "grype") || first(data.matches).vulnerability);
    return grype || (first(data.results).source && Array.isArray(first(data.results).packages)) ? "syft . -o cyclonedx-json=sbom.json" : "";
  }

  // Only for development when both places say so; delivered as soon as one says it is.
  const devOf = (a, b) => (a === false || b === false ? false : a && b ? true : undefined);
  // What npm, pnpm and Composer note in their own files about a package its author gave up: a text, a replacement or neither.
  const withdrawnOf = (v) => {
    const cut = (x) => (typeof x === "string" && x.trim() ? x.replace(/\s+/g, " ").trim().slice(0, 300) : ""), note = cut(v.note), use = cut(v.use);
    return { ...(note ? { note } : {}), ...(use ? { use } : {}) };
  };
  // A group with any other name may be something you deliver, so nothing is claimed about it.
  const DEV_GROUP = /^(?:dev|develop|development|tests?|testing|lint(?:ing|er|ers)?|docs?|typing|types|format|formatting|ci|qa|style|build|coverage|bench(?:marks?)?|pre-commit|debug|release)$/i;
  const devByGroups = (list) => (list.some((g) => /^(main|default)$/i.test(g)) ? false : list.length && list.every((g) => DEV_GROUP.test(g)) ? true : undefined);

  const hasGitConflict = (text) => /^<{7}(?: .*)?\r?$/m.test(text) && /^>{7}(?: .*)?\r?$/m.test(text);

  // A Git address can carry an access key (https://user:key@host). It is dropped before reading, so it cannot reach a report.
  const withoutKeys = (text) => String(text)
    .replace(/:\/\/(?!git@)[^\s\/"'<>@]+@/g, "://")
    .replace(/%3A%2F%2F(?!git%40)(?:(?!%2F|%40)[^\s\/"'<>@&])+%40/gi, "%3A%2F%2F")
    .replace(/([?&](?:access_token|private_token|token|api_?key|password|secret)=)[^\s&"'<>#]+/gi, "$1***");

  function parseManifestDetailed(filename, original) {
    const text = withoutKeys(original);
    const lower = String(filename || "").toLowerCase();
    const base = lower.split("/").pop();
    const map = new Map();
    const unpinned = [];
    const warnings = [];
    let supported = false;
    // Git leaves both versions in the file until somebody chooses one: reading either would be a guess.
    if (hasGitConflict(text)) {
      return { deps: [], unpinned, supported: false, conflict: true, warnings: [`${filename} has an unresolved Git conflict (<<<<<<<), so it was not checked. Resolve it and load the file again.`] };
    }

    const add = (ecosystem, name, version, license = "", extra = {}) => {
      if (!name || !version) return;
      const group = extra.group ? String(extra.group).trim() : "";
      const fullName = ecosystem === "Maven" && group && !String(name).includes(":") ? `${group}:${name}` : String(name);
      const purl = extra.purl ? String(extra.purl).trim() : "";
      const byRepo = isOsvEcosystem(ecosystem) ? null : repoOf(ecosystem, name, version, purl);
      const evaluable = isOsvEcosystem(ecosystem) || Boolean(byRepo);
      const key = purl || `${ecosystem}|${group}|${fullName}|${version}`;
      const prev = map.get(key) || {};
      // Same package@version can appear several times: direct wins over transitive, production wins over dev.
      const origin = {};
      if (extra.manager) origin.manager = extra.manager;
      if (extra.direct !== undefined || prev.direct !== undefined) origin.direct = Boolean(extra.direct || prev.direct);
      const dev = map.has(key) ? devOf(prev.dev, extra.dev) : extra.dev;
      if (dev !== undefined) origin.dev = Boolean(dev);
      map.set(key, {
        ...origin,
        ...(extra.osvName ? { osvName: extra.osvName, osvVersion: extra.osvVersion } : byRepo || {}),
        ecosystem,
        group,
        name: fullName,
        version: String(version),
        license: String(license || prev.license || ""),
        ...(extra.withdrawn || prev.withdrawn ? { withdrawn: extra.withdrawn || prev.withdrawn } : {}),
        ...(extra.integrity || prev.integrity ? { integrity: String(extra.integrity || prev.integrity) } : {}),
        purl,
        evaluable,
        nonEvaluableReason: evaluable ? null : isLinuxEcosystem(ecosystem) ? "Linux release missing or not covered by OSV.dev" : `Ecosystem "${ecosystem}" is preserved in SBOM but not queried on OSV.dev`,
      });
      return key;
    };

    // Who needs whom, as the file records it. A node without a package key is the product itself or something not listed.
    const graph = new Map(), aliases = new Map();
    // Each need is an id, or several ids in order of preference: the first one the file holds is used.
    const link = (id, key, needs, own) => { graph.set(id, { key: key || "", needs: needs || [], own: Boolean(own) }); };
    const names = (v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v) : []);
    // npm and bun keep a package next to whoever needs it, or in any folder above.
    const upwards = (path, name, sep) => {
      const parts = path ? path.split(sep) : [], out = [];
      for (let i = parts.length; i > 0; i--) out.push(`${parts.slice(0, i).join(sep)}${sep}${name}`);
      return out;
    };

    // What a package needs only with some of its extras, or expects to find installed. It counts as delivered, never as a chain.
    const maybe = new Map();
    const nodeOf = (need) => [].concat(need).map((n) => (graph.has(n) ? n : aliases.get(n))).find((n) => graph.has(n));
    /** Marks what is only used while developing: reached from the development roots and from nothing you deliver. */
    const splitDev = (ship, dev, unsure = []) => {
      const reach = (roots) => {
        const seen = new Set(), keys = new Set(), open = [...roots];
        while (open.length) {
          const id = nodeOf(open.pop());
          if (id === undefined || seen.has(id)) continue;
          seen.add(id);
          keys.add(graph.get(id).key);
          open.push(...graph.get(id).needs, ...(maybe.get(id) || []));
        }
        return keys;
      };
      const shipped = reach(ship), unknown = reach(unsure), developed = reach(dev);
      for (const [key, dep] of map) {
        if (shipped.has(key)) dep.dev = false;
        else if (developed.has(key) && !unknown.has(key)) dep.dev = true;
      }
    };

    /** Leaves in every package that another one brings in the shortest chain down to it, and which of your dependencies reach it. */
    const trace = () => {
      const next = new Map();
      for (const [id, node] of graph) {
        const to = new Set();
        for (const need of node.needs) {
          const hit = nodeOf(need);
          if (hit !== undefined && hit !== id) to.add(hit);
        }
        next.set(id, Array.from(to));
      }
      const keyed = Array.from(graph.keys()).filter((id) => map.has(graph.get(id).key));
      const starts = new Set(), passed = new Set();
      const open = Array.from(graph.keys()).filter((id) => graph.get(id).own);
      while (open.length) {
        const id = open.pop();
        if (passed.has(id)) continue;
        passed.add(id);
        for (const n of next.get(id)) { if (map.has(graph.get(n).key)) starts.add(n); else open.push(n); }
      }
      if (!starts.size) keyed.filter((id) => map.get(graph.get(id).key).direct === true).forEach((id) => starts.add(id));
      if (!starts.size) {
        const needed = new Set(Array.from(next.values()).flat());
        keyed.filter((id) => !needed.has(id)).forEach((id) => starts.add(id));
      }
      const label = (id) => { const d = map.get(graph.get(id).key); return d ? `${d.name}@${d.version}` : ""; };
      const startKeys = new Set(Array.from(starts, (id) => graph.get(id).key));
      const found = new Map(), before = new Map(Array.from(starts, (id) => [id, null]));
      const queue = Array.from(starts);
      for (let i = 0; i < queue.length; i++) {
        const id = queue[i], { key } = graph.get(id), dep = map.get(key);
        if (dep && !found.has(key) && !startKeys.has(key) && dep.direct !== true) {
          const path = [];
          for (let p = before.get(id); p !== null; p = before.get(p)) if (label(p)) path.unshift(label(p));
          if (path.length) found.set(key, { path: path.length > 12 ? [...path.slice(0, 6), "…", ...path.slice(-5)] : path, from: [path[0]], n: 1 });
        }
        for (const n of next.get(id)) if (!before.has(n)) { before.set(n, id); queue.push(n); }
      }
      // Every start is followed on its own; very large files keep only the shortest chain.
      if (starts.size * graph.size <= 4e6) {
        for (const start of starts) {
          const name = label(start), seen = new Set([start]), stack = [start], reached = new Set();
          while (stack.length) for (const n of next.get(stack.pop())) if (!seen.has(n)) { seen.add(n); stack.push(n); reached.add(graph.get(n).key); }
          for (const key of reached) {
            const via = found.get(key);
            if (!via || via.from.includes(name)) continue;
            via.n++;
            if (via.from.length < 60) via.from.push(name);
          }
        }
      }
      for (const [key, via] of found) map.get(key).via = via;
    };

    // Names and versions are text; anything else in their place is a damaged entry.
    const word = (v) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");

    // Old packages declare { type, url } or a list of them instead of an SPDX expression.
    const npmLicense = (v) => (Array.isArray(v) ? v.map(npmLicense).filter(Boolean).join(" OR ") : v && typeof v === "object" ? String(v.type || v.name || "") : String(v || ""));

    // "npm:real-name@1.2.3" installs real-name under another name: the real one is what gets looked up.
    const npmReal = (name, ver) => String(ver || "").trim().match(/^npm:(@?[^@]+)@(.+)$/)?.slice(1) || [name, ver];
    const FROM_GIT = /^(?:git[+:@]|github:|https:\/\/codeload\.github\.com\/)/i;
    const addNpmNested = (depsObj, says, path = "") => {
      if (!depsObj || typeof depsObj !== "object") return;
      for (const [name, meta] of Object.entries(depsObj)) {
        if (!meta || typeof meta !== "object") continue;
        const [real, version] = npmReal(name, meta.version);
        if (version && /^\d+\.\d+/.test(String(version))) {
          const id = `${path}>${name}`;
          link(id, add("npm", real, version, npmLicense(meta.license), { integrity: meta.integrity, ...(says ? { dev: meta.dev === true } : {}) }), names(meta.requires).map((n) => [...upwards(id, n, ">"), `>${n}`]));
        } else {
          notFromRegistry("npm", name, meta.version);
        }
        if (meta.dependencies) addNpmNested(meta.dependencies, says, `${path}>${name}`);
      }
    };

    const SEMVER_STRICT_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
    const GO_SEMVER_RE = /^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z._-]+)?(?:\+[0-9A-Za-z._-]+)?$/;
    const isExactPinnedVersion = (ver, ecosystem = "") => {
      const v = String(ver || "").trim();
      if (!v) return false;
      const up = v.toUpperCase();
      if (["NOASSERTION", "NONE", "UNKNOWN", "LATEST", "*"].includes(up)) return false;
      if (isLinuxEcosystem(ecosystem) || ecosystem === "RPM") return /^\d[\w.+~:^-]*$/.test(v);
      if (v.includes("${") || v.includes("||") || v.includes(",") || /\s/.test(v)) return false;
      if (/[\^~><=*\[\]\(\)]/.test(v)) return false;
      if (/(^|\.)[xX](\.|$)/.test(v)) return false;
      const eco = String(ecosystem || "").trim().toLowerCase();
      if (eco === "npm" || eco === "crates.io" || eco === "cargo") return SEMVER_STRICT_RE.test(v);
      if (eco === "go" || eco === "golang") return GO_SEMVER_RE.test(v);
      return /^v?\d+(?:\.[0-9A-Za-z_+-]+)*(?:-[0-9A-Za-z._+-]+)?(?:\+[0-9A-Za-z._+-]+)?$/.test(v);
    };

    const addCycloneDx = (data, label = "CycloneDX") => {
      const all = [];
      const walk = (list) => { for (const c of (Array.isArray(list) ? list : [])) if (c && typeof c === "object") { all.push(c); walk(c.components); } };
      walk(data.components);
      const os = all.find((c) => c.type === "operating-system" && c.version);
      const hostOs = os ? `${os.name}-${os.version}` : "";
      // Files, the operating system itself and the "lock file" entries of some tools are not packages.
      const isPackage = (c) => Boolean(word(c.name)) && (Boolean(word(c.purl)) || !(c.type === "file" || c.type === "operating-system"
        || (Array.isArray(c.properties) && c.properties.some((p) => /^aquasecurity:trivy:Class$/.test((p && p.name) || "")))));
      const edges = new Map((Array.isArray(data.dependencies) ? data.dependencies : []).filter((d) => d && d.ref).map((d) => [d.ref, Array.isArray(d.dependsOn) ? d.dependsOn : []]));
      const packageRefs = new Set(all.filter(isPackage).map((c) => c["bom-ref"]).filter(Boolean));
      const direct = new Set();
      const seen = new Set();
      const follow = (ref) => {
        if (seen.has(ref)) return;
        seen.add(ref);
        for (const next of (edges.get(ref) || [])) { if (packageRefs.has(next)) direct.add(next); else follow(next); }
      };
      const rootRef = data.metadata && data.metadata.component && data.metadata.component["bom-ref"];
      if (rootRef) follow(rootRef);
      const devMark = (c) => c.scope === "excluded" || (Array.isArray(c.properties) && c.properties.some((p) => p && /^cdx:(npm:package:development|composer:package:isDevRequirement)$/.test(p.name) && String(p.value) === "true"));
      // A tool that marks development packages leaves the delivered ones of the same kind unmarked.
      const kindOf = (c) => word(c.purl).split("/")[0], marks = new Set(all.filter(devMark).map(kindOf));
      for (const c of all) {
        if (!isPackage(c)) continue;
        const dev = devMark(c) ? true : c.scope === "required" || (!c.scope && marks.has(kindOf(c))) ? false : undefined;
        const id = identifyComponent(word(c.purl), word(c.name), word(c.group), word(c.version), hostOs);
        const eco = id.ecosystem;
        if (!isExactPinnedVersion(id.version, eco)) {
          unpinned.push({
            ecosystem: eco,
            name: String(id.name),
            spec: id.version || "(no version)",
            reason: id.version ? `${label} version (${id.version}) is not a valid exact pinned ${eco} version` : `${label} component missing exact version`,
          });
          continue;
        }
        const key = add(eco, id.name, id.version, extractCdxLicenses(c.licenses), { ...id, purl: word(c.purl), dev, ...(direct.size && c["bom-ref"] ? { direct: direct.has(c["bom-ref"]) } : {}) });
        if (c["bom-ref"]) link(c["bom-ref"], key, edges.get(c["bom-ref"]));
      }
      for (const [ref, needs] of edges) if (!graph.has(ref)) link(ref, "", needs, ref === rootRef);
    };

    const addSpdx = (data) => {
      const vcpkg = [].concat((data.creationInfo && data.creationInfo.creators) || []).some((c) => /^Tool: vcpkg/i.test(String(c)));
      const described = new Set([
        ...(Array.isArray(data.documentDescribes) ? data.documentDescribes : []),
        ...(Array.isArray(data.relationships) ? data.relationships : []).filter((r) => r && r.relationshipType === "DESCRIBES" && r.spdxElementId === "SPDXRef-DOCUMENT").map((r) => r.relatedSpdxElement),
      ]);
      const needs = new Map();
      const needing = (a, b) => { if (a && b) needs.set(a, [...(needs.get(a) || []), b]); };
      for (const r of (Array.isArray(data.relationships) ? data.relationships : []).filter(Boolean)) {
        if (r.relationshipType === "DEPENDS_ON") needing(r.spdxElementId, r.relatedSpdxElement);
        else if (/^(\w+_)?DEPENDENCY_OF$/.test(r.relationshipType)) needing(r.relatedSpdxElement, r.spdxElementId);
      }
      described.forEach((id) => link(id, "", needs.get(id), true));
      for (const p of data.packages) {
        if (!p || !word(p.name)) continue;
        // vcpkg writes one of these per library, with the built files and the downloads listed as packages too.
        if (vcpkg) {
          if (p.SPDXID === "SPDXRef-port" && word(p.versionInfo)) add("vcpkg", word(p.name), word(p.versionInfo).split("#")[0], word(p.licenseConcluded));
          continue;
        }
        // The one package the document describes is the product itself, not one of its dependencies.
        if (described.size === 1 && described.has(p.SPDXID) && data.packages.length > 1) continue;
        const purlRef = (Array.isArray(p.externalRefs) ? p.externalRefs : []).find((r) => r && r.referenceType === "purl" && word(r.referenceLocator));
        const loc = purlRef ? purlRef.referenceLocator : "";
        const info = word(p.versionInfo);
        const id = identifyComponent(loc, word(p.name), "", info, "");
        if (!isExactPinnedVersion(id.version, id.ecosystem)) {
          unpinned.push({
            ecosystem: id.ecosystem,
            name: String(id.name),
            spec: id.version || "(no version)",
            reason: id.version && !/^NOASSERTION$/i.test(id.version)
              ? `SPDX versionInfo (${id.version}) is not a valid exact pinned ${id.ecosystem} version`
              : "SPDX package missing exact versionInfo",
          });
          continue;
        }
        const key = add(id.ecosystem, id.name, id.version, word(p.licenseConcluded) || word(p.licenseDeclared), { ...id, purl: loc });
        if (p.SPDXID && !described.has(p.SPDXID)) link(p.SPDXID, key, needs.get(p.SPDXID));
      }
    };

    // [[package]] tables of poetry.lock, uv.lock, pdm.lock and Cargo.lock.
    const tomlPackages = () => text.split(/^\[\[package\]\][ \t]*\r?$/m).slice(1).map((block) => {
      const field = (k) => (block.match(new RegExp(`^${k}\\s*=\\s*"([^"]+)"`, "m")) || [])[1] || "";
      return { block, name: field("name"), version: field("version"), source: (block.match(/^source\s*=\s*(.+?)\s*$/m) || [])[1] || "" };
    }).filter((p) => p.name);
    // The names inside "dependencies = [ … ]", written as "name", "name 1.0", "name>=1" or { name = "name" }.
    const tomlNeeds = (block) => Array.from(((block.match(/^dependencies\s*=\s*\[([\s\S]*?)^\]/m) || block.match(/^dependencies\s*=\s*\[(.*)\]\s*$/m) || [])[1] || "")
      .matchAll(/^\s*(?:\{\s*name\s*=\s*)?"([\w.-]+)(?: (\d[^\s"]*))?/gm), (m) => (m[2] ? [`${pyName(m[1])} ${m[2]}`, pyName(m[1])] : pyName(m[1])));
    const pyName = (n) => n.toLowerCase().replace(/[-_.]+/g, "-");
    const tomlArray = (block, name) => { const m = block.split(/^\[/m)[0].match(new RegExp(`^${name}\\s*=\\s*\\[([^\\]]*)\\]`, "m")); return m ? Array.from(m[1].matchAll(/"([^"]+)"/g), (x) => x[1]) : []; };
    const TOML_CATEGORY = /^category\s*=\s*["']([^"']+)["']/m;
  const tomlDev = (p) => {
    const old = p.block.split(/^\[/m)[0].match(TOML_CATEGORY);
    if (old) return devByGroups([old[1]]);
    return devByGroups(tomlArray(p.block, "groups"));
  };
    // [package.dev-dependencies] and the like: each group with the names in it.
    const tomlGroups = (block, table) => {
      const body = (block.split(new RegExp(`^\\[package\\.${table}\\][ \\t]*\\r?$`, "m"))[1] || "").split(/^\[/m)[0];
      return Array.from(body.matchAll(/^"?([\w.-]+)"?\s*=\s*\[([\s\S]*?)\][ \t]*\r?$/gm), (m) => [m[1], tomlNeeds(`dependencies = [${m[2]}\n]`)]);
    };
    const linkToml = (p, key, needs, own) => {
      const id = `${pyName(p.name)} ${p.version}`;
      link(id, key, needs || tomlNeeds(p.block), own);
      if (!aliases.has(pyName(p.name))) aliases.set(pyName(p.name), id);
    };
    const notFromRegistry = (ecosystem, name, spec) => unpinned.push({ ecosystem, name, spec: spec || "(no version)", reason: "Not resolved from the public package registry" });

    const list = (v) => (Array.isArray(v) ? v : []);
    // "zlib/1.2.11@user/channel#revision%time", or a range in brackets.
    const addConan = (ref, extra) => {
      const m = String(ref || "").trim().match(/^([A-Za-z0-9_][\w.+-]*)\/(\[[^\]]*\]|[^@#%\s]+)/);
      if (!m) return "";
      if (/^\w[\w.+-]*$/.test(m[2])) return add("conan", m[1], m[2], "", extra);
      unpinned.push({ ecosystem: "conan", name: m[1], spec: m[2], reason: "Conan recipe allows more than one version" });
      return "";
    };

    // deno.lock, versions 2 to 5: npm and JSR packages, and code loaded straight from an address.
    const addDeno = (data) => {
      const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
      const old = obj(data.packages), npm = obj(old.npm || (data.npm && data.npm.packages) || data.npm), jsr = obj(old.jsr || data.jsr);
      const specs = obj(data.specifiers || old.specifiers || (data.npm && data.npm.specifiers));
      const nameOf = (ref) => { const at = ref.indexOf("@", 1); return at > 0 ? ref.slice(0, at) : ref; };
      const idOf = (spec) => {
        const [, kind, ref] = String(spec).match(/^(?:(npm|jsr):)?\/?(.*)$/), to = specs[spec];
        const goal = typeof to === "string" ? to.replace(/^(npm|jsr):/, "") : ref;
        return `${kind || "npm"}:${typeof to === "string" && !goal.startsWith(`${nameOf(ref)}@`) ? `${nameOf(ref)}@${goal}` : goal}`;
      };
      const space = obj(data.workspace);
      const asked = [space, ...Object.values(obj(space.members))].flatMap((w) => [...list(w && w.dependencies), ...list(w && w.packageJson && w.packageJson.dependencies)]);
      const brought = new Set(Object.values(jsr).flatMap((p) => list(p && p.dependencies)));
      const direct = new Set((asked.length ? asked : Object.keys(specs).filter((x) => !brought.has(x))).map(idOf));
      for (const [kind, packages] of [["npm", npm], ["jsr", jsr]]) {
        for (const [ref, meta] of Object.entries(packages)) {
          const name = nameOf(ref), version = ref.slice(name.length + 1).split("_")[0], id = `${kind}:${ref}`;
          if (!isExactPinnedVersion(version, "npm")) continue;
          const deps = [meta && meta.dependencies, meta && meta.optionalDependencies].flatMap((d) => (Array.isArray(d) ? d : Object.values(obj(d))));
          if (!aliases.has(`${kind}:${name}`)) aliases.set(`${kind}:${name}`, id);
          link(id, add(kind, name, version, "", { manager: "deno", direct: direct.has(id), integrity: meta && meta.integrity }), deps.map(idOf));
        }
      }
      const seen = new Set();
      for (const url of Object.keys(obj(data.remote))) {
        const m = url.match(/^https?:\/\/([^?#]+?)@(v?\d[^/?#]*)/), name = m ? m[1] : url.replace(/^https?:\/\//, "").split("/")[0];
        if (!seen.has(`${name}@${m && m[2]}`)) notFromRegistry("deno", name, m ? m[2] : "");
        seen.add(`${name}@${m && m[2]}`);
      }
    };

    const addNuGet = (name, rawVersion, extra) => {
      const version = String(rawVersion || "").trim().replace(/^\[([^,\]]+)\]$/, "$1").trim();
      if (isExactPinnedVersion(version, "NuGet")) return add("NuGet", name, version, "", extra);
      unpinned.push({ ecosystem: "NuGet", name, spec: version || "(managed/missing)", reason: "NuGet version is not a single exact version in this file" });
    };

    // Anything but an object holds no dependencies; broken JSON still throws.
    const readRecord = (source) => { const v = JSON.parse(source); return v && typeof v === "object" ? v : {}; };
    const addComposer = (data) => {
      const listed = (list, dev) => (Array.isArray(list) ? list : []).map((p) => [p, dev]);
      for (const [p, dev] of [...listed(data.packages, false), ...listed(data["packages-dev"], true)]) {
        if (!p || !p.name || typeof p.name !== "string") continue;
        const rawV = /^(string|number)$/.test(typeof p.version) ? String(p.version).trim() : "";
        if (!rawV || /^dev-/i.test(rawV) || rawV.includes("*")) {
          unpinned.push({ ecosystem: "Packagist", name: p.name, spec: rawV || "(no version)", reason: "Unpinned or dev-branch Composer version" });
        } else {
          const key = add("Packagist", p.name, rawV.replace(/^v/, ""), (Array.isArray(p.license) ? p.license : [p.license]).filter((x) => typeof x === "string").join(" OR "),
            { dev, ...(p.abandoned ? { withdrawn: withdrawnOf({ use: p.abandoned }) } : {}) });
          link(p.name.toLowerCase(), key, names(p.require).map((n) => n.toLowerCase()));
        }
      }
    };

    if (lower.endsWith("packages.lock.json")) {
      supported = true;
      for (const [target, packages] of Object.entries(readRecord(text).dependencies || {})) {
        for (const [name, meta] of Object.entries(packages || {})) {
          if (!meta) continue;
          const key = meta.type === "Project" ? "" : addNuGet(name, meta.resolved, { direct: meta.type === "Direct" });
          link(`${target}|${name.toLowerCase()}`, key, names(meta.dependencies).map((n) => `${target}|${n.toLowerCase()}`));
        }
      }
    } else if (/(\.(cs|fs|vb)proj|directory\.(packages|build)\.props|packages\.config)$/.test(lower)) {
      supported = true;
      const root = readXml(text);
      const props = Object.create(null);
      for (const g of xmlAll(root, "PropertyGroup")) for (const p of g.children) props[p.tag.toLowerCase()] = p.text.trim();
      const resolve = (v) => String(v || "").replace(/\$\(([\w.-]+)\)/g, (full, k) => props[k.toLowerCase()] || full);
      for (const tag of ["PackageReference", "GlobalPackageReference", "PackageVersion"]) {
        for (const p of xmlAll(root, tag)) {
          const name = p.attrs.Include || p.attrs.Update;
          if (name) addNuGet(name, resolve(p.attrs.VersionOverride || p.attrs.Version || xmlText(p, "Version")), tag === "PackageVersion" ? {} : { direct: true });
        }
      }
      for (const p of xmlAll(root, "package")) if (p.attrs.id) addNuGet(p.attrs.id, p.attrs.version, { dev: p.attrs.developmentDependency === "true" });
    } else if (lower.endsWith("gradle.lockfile")) {
      supported = true;
      for (const line of text.split(/\r?\n/)) {
        const m = line.trim().match(/^([^#:=\s]+):([^:=\s]+):([^=\s]+)=(.*)$/);
        if (m) add("Maven", `${m[1]}:${m[2]}`, m[3], "", { group: m[1], dev: m[4].split(",").every((c) => /test/i.test(c)) });
      }
    } else if (lower.endsWith("pipfile.lock")) {
      supported = true;
      const data = readRecord(text);
      for (const section of ["default", "develop"]) {
        for (const [name, meta] of Object.entries(data[section] || {})) {
          const exact = String((meta && meta.version) || "").match(/^={2,3}([^\s*]+)$/);
          if (exact) add("PyPI", name, exact[1], "", { dev: section === "develop" });
          else notFromRegistry("PyPI", name, meta && meta.version);
        }
      }
    } else if (/(uv|pdm)\.lock$/.test(lower)) {
      supported = true;
      const ship = [], dev = [], unsure = [];
      for (const p of tomlPackages()) {
        maybe.set(`${pyName(p.name)} ${p.version}`, tomlGroups(p.block, "optional-dependencies").flatMap((g) => g[1]));
        if (/^\{\s*(virtual|editable|directory)\b/.test(p.source)) {
          linkToml(p, "", null, true);
          ship.push(`${pyName(p.name)} ${p.version}`);
          for (const [group, needs] of tomlGroups(p.block, "dev-dependencies")) (devByGroups([group]) ? dev : unsure).push(...needs);
          continue;
        }
        if (!p.version || (p.source && !/^\{\s*registry\b/.test(p.source)) || /^(git|path|url)\s*=/m.test(p.block)) { notFromRegistry("PyPI", p.name, p.version); linkToml(p, ""); }
        else linkToml(p, add("PyPI", p.name, p.version, "", { dev: tomlDev(p) }));
      }
      if (ship.length) splitDev(ship, dev, unsure);
    } else if (/(^|\/)pylock(\.[^/]+)?\.toml$/.test(lower)) {
      // The common Python lock file (PEP 751). Which package needs which one is optional there.
      supported = true;
      const linked = /^dependencies\s*=/m.test(text);
      for (const block of text.split(/^\[\[packages\]\][ \t]*\r?$/m).slice(1)) {
        const head = block.split(/^\[/m)[0];
        const field = (k) => (head.match(new RegExp(`^${k}\\s*=\\s*["']([^"']+)["']`, "m")) || [])[1] || "";
        const from = (k) => new RegExp(`^(${k}\\s*=|\\[packages\\.(${k})\\])`, "m").test(block);
        const p = { name: field("name"), version: field("version"), block: head.split(/^(?:sdist|wheels)\s*=/m)[0] };
        if (!p.name || from("directory")) continue;
        if (!p.version || from("vcs") || from("archive")) { notFromRegistry("PyPI", p.name, p.version); continue; }
        const groups = ((head.match(/^marker\s*=\s*(.+)$/m) || [])[1] || "").split(/\bor\b/).map((part) => (part.match(/["']([\w.-]+)\\?["']\s+in\s+dependency_groups/) || [])[1]);
        const key = add("PyPI", p.name, p.version, "", { dev: groups.every(Boolean) ? devByGroups(groups) : undefined });
        if (linked) linkToml(p, key);
      }
    } else if (lower.endsWith("pubspec.lock")) {
      supported = true;
      const body = (text.replace(/\r/g, "").match(/^packages:\n((?:(?: .*)?\n?)*)/m) || [])[1] || "";
      for (const block of body.split(/\n(?=  \S)/)) {
        const name = (block.match(/^  "?([\w.-]+)"?:/) || [])[1];
        const field = (k) => (block.match(new RegExp(`^    ${k}: "?([^"\\n]+?)"?\\s*$`, "m")) || [])[1] || "";
        const source = field("source");
        if (!name || source === "sdk" || source === "path") continue;
        if (source !== "hosted" || !field("version")) notFromRegistry("Pub", name, field("version"));
        else add("Pub", name, field("version"), "", { direct: /^direct/.test(field("dependency")), dev: field("dependency") === "direct dev" });
      }
    } else if (lower.endsWith("mix.lock")) {
      supported = true;
      for (const m of text.matchAll(/^\s*"([^"]+)":\s*\{:(\w+),\s*(?::"?([\w.-]+)"?|"([^"]*)"),\s*"([^"]*)"/gm)) {
        if (m[2] === "hex") add("Hex", m[3] || m[1], m[5]);
        else notFromRegistry("Hex", m[1], m[4]);
      }
    } else if (lower.endsWith("renv.lock")) {
      supported = true;
      const all = readRecord(text).Packages;
      for (const id of names(all)) {
        const p = all[id] || {}, name = word(p.Package), version = word(p.Version);
        if (!name) continue;
        const eco = { Repository: "CRAN", CRAN: "CRAN", Bioconductor: "Bioconductor" }[p.Source];
        const needs = [p.Requirements, p.Depends, p.Imports, p.LinkingTo].flatMap((l) => (Array.isArray(l) ? l : [])).map((n) => word(n).replace(/\s*\(.*$/, ""));
        if (eco && version) link(name, add(eco, name, version), needs);
        else notFromRegistry("CRAN", name, version);
      }
    } else if (lower.endsWith(".versions.toml")) {
      supported = true;
      const tables = { versions: new Map(), libraries: new Map() };
      let table = null;
      for (const raw of text.split(/\r?\n/)) {
        const line = raw.replace(/^((?:[^"'#]|"[^"]*"|'[^']*')*)#.*$/, "$1").trim();
        const head = /^\[([^\]]*)\]$/.exec(line);
        if (head) { table = Object.prototype.hasOwnProperty.call(tables, head[1].trim()) ? tables[head[1].trim()] : null; continue; }
        const kv = table && /^(["']?)([\w.-]+)\1\s*=\s*(.+)$/.exec(line);
        if (kv) table.set(kv[2], kv[3]);
      }
      const quoted = (v) => { const m = /^\s*(["'])(.*?)\1/.exec(v || ""); return m ? m[2] : ""; };
      const part = (v, key) => { const m = new RegExp(`(?:^|[{,\\s])${key}\\s*=\\s*(["'])(.*?)\\1`).exec(v || ""); return m ? m[2] : ""; };
      const strict = (v) => quoted(v) || part(v, "strictly") || part(v, "require") || part(v, "prefer");
      for (const value of tables.libraries.values()) {
        const [g, a, own] = quoted(value).split(":");
        const module = a ? `${g}:${a}` : part(value, "module") || [part(value, "group"), part(value, "name")].filter(Boolean).join(":");
        if (!module.includes(":")) continue;
        const ref = part(value, "version\\.ref") || part(value, "ref");
        const version = a ? own || "" : ref ? strict(tables.versions.get(ref)) : part(value, "version") || strict(value);
        if (isExactPinnedVersion(version, "Maven") && !version.endsWith("+")) add("Maven", module, version, "", { group: module.split(":")[0], direct: true });
        else unpinned.push({ ecosystem: "Maven", name: module, spec: version || "(no version)", reason: "Gradle version catalog gives no single exact version" });
      }
    } else if (lower.endsWith("package.resolved")) {
      supported = true;
      const data = readRecord(text);
      for (const pin of [data.pins, data.object && data.object.pins].find(Array.isArray) || []) {
        if (!pin) continue;
        const url = [pin.location, pin.repositoryURL].find((u) => u && typeof u === "string") || "";
        const name = url.replace(/^[a-z+]+:\/\/(?:[^@/]+@)?/i, "").replace(/^git@([^:]+):/, "$1/").replace(/\/+$/, "").replace(/\.git$/, "") || String(pin.identity || pin.package || "");
        const state = pin.state || {};
        if (url && isExactPinnedVersion(state.version, "SwiftURL")) add("SwiftURL", name, state.version);
        else notFromRegistry("SwiftURL", name, state.version || state.branch || state.revision);
      }
    } else if (lower.endsWith("bun.lock")) {
      supported = true;
      const data = readRecord(text.replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*|,(\s*[}\]])/g, (all, str, close) => str || close || ""));
      const direct = new Set(Object.values(data.workspaces || {}).flatMap((w) => ["dependencies", "devDependencies", "optionalDependencies"].flatMap((k) => Object.keys((w && w[k]) || {}))));
      for (const [key, entry] of Object.entries(data.packages || {})) {
        const ref = String((Array.isArray(entry) && entry[0]) || "");
        const at = ref.indexOf("@", 1);
        const version = at > 0 ? ref.slice(at + 1) : "";
        if (/^(workspace|link|file):/.test(version)) continue;
        const needs = (Array.isArray(entry) ? entry : []).slice(1).find((x) => x && typeof x === "object" && !Array.isArray(x)) || {};
        maybe.set(key, names(needs.peerDependencies).map((n) => [...upwards(key, n, "/"), n]));
        const found = isExactPinnedVersion(version, "npm");
        if (!found) notFromRegistry("npm", at > 0 ? ref.slice(0, at) : key, version);
        link(key, found ? add("npm", ref.slice(0, at), version, "", { manager: "bun", direct: direct.has(key) }) : "", [...names(needs.dependencies), ...names(needs.optionalDependencies)].map((n) => [...upwards(key, n, "/"), n]));
      }
      const roots = (kinds) => Object.values(data.workspaces || {}).filter(Boolean).flatMap((w) => kinds.flatMap((k) => names(w[k])).map((n) => [`${w.name}/${n}`, n]));
      splitDev(roots(["dependencies", "optionalDependencies", "peerDependencies"]), roots(["devDependencies"]));
    } else if (lower.endsWith("deno.lock")) {
      supported = true;
      addDeno(readRecord(text));
    } else if (lower.endsWith("conan.lock")) {
      supported = true;
      const data = readRecord(text), nodes = data.graph_lock && data.graph_lock.nodes;
      for (const [id, node] of Object.entries(nodes && typeof nodes === "object" ? nodes : {})) {
        if (!node || typeof node !== "object") continue;
        // The node with a path is the project itself.
        link(id, node.path ? "" : addConan(node.ref), [...list(node.requires), ...list(node.build_requires)].map(String), Boolean(node.path));
      }
      list(data.requires).forEach((ref) => addConan(ref));
      [...list(data.build_requires), ...list(data.python_requires)].forEach((ref) => addConan(ref, { dev: true }));
    } else if (/(^|[\\/])conanfile\.txt$/.test(lower)) {
      supported = true;
      let section = "";
      for (const line of text.split(/\r?\n/)) {
        const head = line.match(/^\s*\[(\w+)\]/);
        if (head) section = head[1];
        else if (section === "requires") addConan(line, { direct: true });
        else if (/^(tool|build)_requires$/.test(section)) addConan(line, { direct: true, dev: true });
      }
    } else if (/(^|[\\/])conanfile\.py$/.test(lower)) {
      supported = true;
      const code = text.replace(/^[ \t]*#.*$/gm, "");
      for (const m of code.matchAll(/(\w*?)requires\s*(?:=|\()((?:[\s(\[,]|#[^\n]*|[fru]?"[^"\n]*"|[fru]?'[^'\n]*')*)/g)) {
        const dev = /(tool|build|test|python)_$/.test(m[1]);
        for (const q of m[2].matchAll(/#[^\n]*|"([^"\n]*)"|'([^'\n]*)'/g)) addConan(q[1] || q[2] || "", dev ? { direct: true, dev } : { direct: true });
      }
    } else if (/(^|[\\/])vcpkg\.json$/.test(lower)) {
      supported = true;
      const data = readRecord(text), fixed = new Set();
      for (const o of list(data.overrides)) {
        const version = o && word(o.version || o["version-semver"] || o["version-date"] || o["version-string"]);
        if (!version || !word(o.name)) continue;
        fixed.add(o.name);
        add("vcpkg", o.name, version.split("#")[0], "", { direct: true });
      }
      const features = data.features && typeof data.features === "object" ? Object.values(data.features) : [];
      for (const d of [data, ...features].flatMap((f) => list(f && f.dependencies))) {
        const name = word(typeof d === "string" ? d : d && d.name);
        if (!name || fixed.has(name) || /^vcpkg-/.test(name)) continue;
        fixed.add(name);
        unpinned.push({ ecosystem: "vcpkg", name, spec: d["version>="] ? `>=${d["version>="]}` : "(no version)", reason: "vcpkg.json does not say which version is used" });
      }
    } else if (/(^|[\\/])status$/.test(lower) && /^Abi: [0-9a-f]{40}/m.test(text)) {
      supported = true;
      const needs = new Map(), libs = new Map();
      for (const block of text.split(/\r?\n\s*\n/)) {
        const field = (key) => ((block.match(new RegExp(`^${key}: *(.+?)\\s*$`, "m")) || [])[1] || "");
        const name = field("Package");
        if (!name || /^vcpkg-/.test(name) || !/ installed$/.test(field("Status"))) continue;
        needs.set(name, [...(needs.get(name) || []), ...field("Depends").split(/,\s*/).filter(Boolean).map((n) => n.replace(/[:[ ].*$/, ""))]);
        if (!field("Feature") && field("Version")) libs.set(name, field("Version").split("#")[0]);
      }
      libs.forEach((version, name) => link(name, add("vcpkg", name, version), needs.get(name)));
    } else if (lower.endsWith(".spdx") || (/\.(txt|tag)$/.test(lower) && /^SPDXVersion:/m.test(text))) {
      supported = true;
      addSpdx(spdxFromTagValue(text));
    } else if (lower.endsWith(".xml") && /<(\w+:)?bom\b[^>]*cyclonedx\.org/i.test(text)) {
      supported = true;
      addCycloneDx(cycloneDxFromXml(text));
    } else if (/\.json(ld)?$/.test(lower)) {
      supported = true;
      const data = JSON.parse(text);
      const isObject = data && typeof data === "object" && !Array.isArray(data);
      const converted = isObject ? convertList(data) : null;
      const command = isObject && !converted ? fullListCommand(data) : "";
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        warnings.push(`Unrecognized JSON manifest structure in ${filename}`);
      } else if (converted) {
        if (converted.spdx) addSpdx(converted.spdx);
        else addCycloneDx(converted.cyclonedx, converted.label);
      } else if (command) {
        warnings.push(`${filename} lists only the packages with known vulnerabilities, not all the ones you use. Create the full list with this command and choose the file it writes: ${command}`);
      } else if (data.bomFormat === "CycloneDX" && Array.isArray(data.components)) {
        addCycloneDx(data);
      } else if (data.spdxVersion && Array.isArray(data.packages)) {
        addSpdx(data);
      } else if (data.packages && typeof data.packages === "object" && !Array.isArray(data.packages)) {
        const rootDeps = (dir) => {
          const m = data.packages[dir] || {};
          return new Set(["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"].flatMap((k) => Object.keys(m[k] || {})));
        };
        const directNames = new Set(Object.keys(data.packages).filter((k) => !k.includes("node_modules/")).flatMap((k) => Array.from(rootDeps(k))));
        for (const [pkgPath, meta] of Object.entries(data.packages)) {
          if (!pkgPath || !meta || typeof meta !== "object") continue;
          if (meta.link === true && !meta.version) continue;
          const name = meta.name || (pkgPath.includes("node_modules/") ? pkgPath.split("node_modules/").pop() : "");
          if (!pkgPath.includes("node_modules/")) { // the project's own workspaces are not public packages
            link(pkgPath, "", [], true);
          } else if (name && FROM_GIT.test(String(meta.resolved || ""))) {
            notFromRegistry("npm", name, meta.resolved);
          } else if (name && meta.version) {
            const topLevel = pkgPath.split("node_modules/").length === 2;
            const installedAs = pkgPath.split("node_modules/").pop();
            const key = add("npm", name, meta.version, npmLicense(meta.license), { manager: "npm", integrity: meta.integrity, direct: topLevel && directNames.has(installedAs), dev: meta.dev === true,
              ...(meta.deprecated ? { withdrawn: withdrawnOf({ note: meta.deprecated }) } : {}) });
            link(pkgPath, key, [...names(meta.dependencies), ...names(meta.optionalDependencies)].map((n) => [...upwards(pkgPath, `node_modules/${n}`, "/"), `node_modules/${n}`]));
          } else if (name && !meta.version) unpinned.push({ ecosystem: "npm", name, spec: "(no version)", reason: "Lockfile package entry missing version" });
        }
      } else if (
        (data.dependencies && typeof data.dependencies === "object" && !Array.isArray(data.dependencies)) ||
        (data.devDependencies && typeof data.devDependencies === "object" && !Array.isArray(data.devDependencies)) ||
        (data.optionalDependencies && typeof data.optionalDependencies === "object" && !Array.isArray(data.optionalDependencies))
      ) {
        const isLockV1 = data.dependencies && Object.values(data.dependencies).some((v) => v && typeof v === "object");
        if (isLockV1) {
          addNpmNested(data.dependencies, Boolean(data.lockfileVersion));
        } else {
          for (const section of ["dependencies", "devDependencies", "optionalDependencies"]) {
            const secObj = data[section];
            if (!secObj || typeof secObj !== "object" || Array.isArray(secObj)) continue;
            for (const [name, meta] of Object.entries(secObj)) {
              if (typeof meta === "string") {
                const trimmed = meta.trim();
                const [real, version] = npmReal(name, trimmed);
                if (isExactPinnedVersion(version, "npm")) {
                  add("npm", real, version, "", { dev: section === "devDependencies" });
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
        addComposer(data);
      } else {
        warnings.push(`Unrecognized JSON manifest structure in ${filename}`);
      }
    } else if (lower.endsWith("pom.xml") || lower.endsWith(".xml")) {
      supported = true;
      const project = xmlChild(readXml(text), "project");
      if (!project) warnings.push(`Unrecognized XML manifest structure in ${filename}`);
      const parent = xmlChild(project, "parent");
      const props = Object.create(null);
      for (const c of (xmlChild(project, "properties") || { children: [] }).children) props[c.tag] = c.text.trim();
      for (const [key, value] of [["version", xmlText(project, "version") || xmlText(parent, "version")], ["groupId", xmlText(project, "groupId") || xmlText(parent, "groupId")]]) {
        if (value) props[`project.${key}`] = props[`pom.${key}`] = value;
        if (parent) props[`project.parent.${key}`] = xmlText(parent, key);
      }
      const resolveMavenProps = (val) => {
        let cur = val;
        for (let pass = 0; pass < 5 && cur.length < 300 && cur.includes("${"); pass++) cur = cur.replace(/\$\{([^}]+)\}/g, (full, key) => (props[key] || full).slice(0, 300));
        return cur.length < 300 ? cur : val;
      };
      const own = new Set(((project && xmlChild(project, "dependencies")) || { children: [] }).children);
      for (const dep of project ? xmlAll(project, "dependency") : []) {
        // Plugins and managed versions say nothing about what you deliver.
        const scope = xmlText(dep, "scope"), dev = scope === "test" ? true : own.has(dep) && /^(compile|runtime)?$/.test(scope) ? false : undefined;
        const g = resolveMavenProps(xmlText(dep, "groupId"));
        const a = resolveMavenProps(xmlText(dep, "artifactId"));
        const vRaw = xmlText(dep, "version");
        const v = resolveMavenProps(vRaw);
        if (!g || !a) continue;
        const name = `${g}:${a}`;
        if (!v) unpinned.push({ ecosystem: "Maven", name, spec: "(managed/missing)", reason: "Maven dependency without explicit <version> (inherited/BOM-managed)" });
        else if (v.includes("${")) unpinned.push({ ecosystem: "Maven", name, spec: vRaw, reason: "Unresolved Maven property version" });
        else if (/^[\[(].*[\])]$/.test(v) || v.includes(",") || v.includes("*")) unpinned.push({ ecosystem: "Maven", name, spec: v, reason: "Maven version range is not a single exact pinned version" });
        else add("Maven", name, v, "", { group: g, dev });
      }
    } else if (base.includes("poetry.lock")) {
      supported = true;
      for (const p of tomlPackages()) {
        const kind = (p.block.match(/^\[package\.source\]\s*\r?\ntype\s*=\s*"(\w+)"/m) || [])[1];
        if (!p.version || (kind && kind !== "legacy")) notFromRegistry("PyPI", p.name, p.version);
        else {
          const body = (p.block.match(/^\[package\.dependencies\][ \t]*\r?\n((?:(?!\[)[^\n]*(?:\n|$))*)/m) || [])[1] || "";
          linkToml(p, add("PyPI", p.name, p.version, "", { dev: tomlDev(p) }), Array.from(body.matchAll(/^"?([\w.-]+)"?\s*=/gm), (m) => pyName(m[1])));
        }
      }
    } else if (/requirements(?!.*(go\.mod|\.lock|\.ya?ml)$)/.test(base) || /(^|\/)requirements\/[^/]+\.txt$/.test(lower)) {
      supported = true;
      // A line that ends in "\\" goes on in the next one (uv and pip-compile write each hash like that); comments do not.
      const whole = text.replace(/^([ \t]*#.*?)\\+[ \t]*\r?$/gm, "$1").replace(/\\[ \t]*\r?\n/g, " ");
      for (const raw of whole.split(/\r?\n/)) {
        const noComment = raw.split("#")[0].trim();
        if (!noComment) continue;
        if (/^(-r|--requirement|-c|--constraint|-e|--editable)\b/.test(noComment)) {
          unpinned.push({ ecosystem: "PyPI", name: noComment, spec: noComment, reason: "External requirement/editable reference cannot be resolved in single-file scan" });
          warnings.push(`Unresolved pip reference in ${filename}: ${noComment}`);
          continue;
        }
        if (noComment.startsWith("-")) continue;
        const noMarker = noComment.split(";")[0].split(/\s--[a-z]/)[0].trim();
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
      const packages = tomlPackages();
      const anySource = packages.some((p) => p.source);
      for (const p of packages) {
        if (!p.source && anySource) { linkToml(p, "", null, true); continue; } // the product's own crates carry no source
        if (!p.version || (p.source && !/^"(registry|sparse)\+/.test(p.source))) notFromRegistry("crates.io", p.name, p.version);
        else linkToml(p, add("crates.io", p.name, p.version));
      }
    } else if (lower.endsWith("gemfile.lock")) {
      supported = true;
      let inSpecs = false, gem = "";
      link("|own", "", Array.from(((text.match(/^DEPENDENCIES[ \t]*\r?\n((?:  .*(?:\n|$))*)/m) || [])[1] || "").matchAll(/^  ([A-Za-z0-9_.\-]+)/gm), (m) => m[1]), true);
      for (const raw of text.split(/\r?\n/)) {
        if (raw.trim() === "specs:") { inSpecs = true; continue; }
        if (inSpecs) {
          if (!raw.startsWith("    ")) { if (raw.trim() && !raw.startsWith(" ")) inSpecs = false; continue; }
          const m = raw.match(/^\s{4}([A-Za-z0-9_.\-]+)\s+\(([^)]+)\)/);
          const need = !m && gem && raw.match(/^\s{6}([A-Za-z0-9_.\-]+)/);
          if (m) link(gem = m[1], add("RubyGems", m[1], m[2].split("-")[0]), []);
          else if (need) graph.get(gem).needs.push(need[1]);
        }
      }
    } else if (lower.endsWith("composer.lock")) {
      supported = true;
      addComposer(readRecord(text));
    } else if (lower.endsWith("yarn.lock")) {
      supported = true;
      for (const block of text.replace(/\r/g, "").split(/\n(?=\S)/)) {
        const head = block.split("\n")[0];
        if (!head.trim() || head.startsWith("#") || head.startsWith("__metadata")) continue;
        const field = (k) => (block.match(new RegExp(`^  ${k}:? "?([^"\\n]+?)"?$`, "m")) || [])[1] || "";
        const spec = head.replace(/:\s*$/, "").replace(/^"/, "").split(/"?,\s*"?/)[0].replace(/"$/, "");
        const ref = field("resolution") || spec;
        const [, name, range] = ref.match(/^(@?[^@]+)@(.*)$/) || [];
        const version = field("version");
        if (!name) continue;
        const body = (block.match(/^  dependencies:\n((?:    .*(?:\n|$))*)/m) || [])[1] || "", optional = (block.match(/^  optionalDependencies:\n((?:    .*(?:\n|$))*)/m) || [])[1] || "";
        const needs = Array.from((body + "\n" + optional).matchAll(/^    "?(@?[^@\s":]+)"?:? "?([^"\n]+?)"?$/gm), (m) => [`${m[1]}@${m[2]}`, `${m[1]}@npm:${m[2]}`]);
        const node = (key, own) => {
          link(spec, key, needs, own);
          head.replace(/:\s*$/, "").replace(/"/g, "").split(/,\s*/).forEach((alias) => aliases.set(alias, spec));
        };
        if (/^(workspace|link|portal):/.test(range)) { node("", true); continue; }
        const alias = range.match(/^npm:(@?[^@]+)@/);
        const resolved = field("resolved");
        if (/^(git|https?:|file:|github:)/.test(range) || /^(git|file:)/.test(resolved)) {
          unpinned.push({ ecosystem: "npm", name, spec: range || resolved, reason: "Not resolved from the npm registry" });
        } else if (version) node(add("npm", alias ? alias[1] : name, version, "", { manager: text.includes("__metadata:") ? "yarn-berry" : "yarn" }));
        else unpinned.push({ ecosystem: "npm", name, spec: range, reason: "Lockfile entry missing version" });
      }
    } else if (/pnpm-lock\.ya?ml$/.test(lower)) {
      supported = true;
      let section = "", impName = "";
      const lines = text.replace(/\r/g, "").split("\n");
      const plain = (x) => x.replace(/^\//, "").replace(/\(.*$/, "").replace(/^(@[^/@]+\/[^/@]+|[^/@]+)\/(\d)/, "$1@$2").replace(/(@\d[^_]*)_.*$/, "$1");
      const directIds = new Set(), ship = [], dev = [];
      // Under another name ("foo: bar@1.0.0") the version already names the package.
      const root = (kind, name, version) => {
        const ids = [plain(`${name}@${version}`), plain(version)];
        ids.forEach((id) => directIds.add(id));
        (kind === "devDependencies" ? dev : ship).push(ids);
      };
      const isDepSection = (x) => /^(dependencies|devDependencies|optionalDependencies)$/.test(x);
      let impSection = "";
      for (const line of lines) {
        const top = line.match(/^([A-Za-z]\w*):/);
        if (top) { section = top[1]; impSection = ""; impName = ""; continue; }
        const inImporters = section === "importers";
        if (!inImporters && !isDepSection(section)) continue;
        const pad = inImporters ? 6 : 2;
        const sub = inImporters && line.match(/^ {4}(\w+):/);
        if (sub) { impSection = sub[1]; continue; }
        if (inImporters && !isDepSection(impSection)) continue;
        const kind = inImporters ? impSection : section;
        const nameM = line.match(new RegExp(`^ {${pad}}(['"]?)([^\\s'"]+)\\1:\\s*(?:['"]?([^\\s'"]+)['"]?\\s*)?$`));
        if (nameM) { impName = nameM[2]; if (nameM[3]) root(kind, impName, nameM[3]); continue; }
        const verM = line.match(new RegExp(`^ {${pad + 2}}version: ['"]?([^\\s'"]+)`));
        if (verM && impName) root(kind, impName, verM[1]);
      }
      // Until version 6 each package lists what it needs; from version 9 on that is in "snapshots".
      const needs = new Map(), flags = new Map(), notes = new Map();
      let holder = "", listing = false, noting = false;
      section = "";
      for (const line of lines) {
        const top = line.match(/^([A-Za-z]\w*):/);
        if (top) { section = top[1]; holder = ""; continue; }
        if (section !== "packages" && section !== "snapshots") continue;
        if (noting && (/^      /.test(line) || !line.trim())) { notes.set(holder, `${notes.get(holder)} ${line.trim()}`); continue; }
        noting = false;
        const note = section === "packages" && line.match(/^    deprecated: *(.*)$/);
        if (note) {
          noting = /^[|>]/.test(note[1]);
          notes.set(holder, noting ? "" : note[1].replace(/^'(.*)'$/, (_, x) => x.replace(/''/g, "'")).replace(/^"(.*)"$/, (_, x) => x.replace(/\\n/g, " ").replace(/\\(.)/g, "$1")));
          continue;
        }
        const own = line.match(/^  (['"]?)([^\s'"].*?)\1:(?:\s.*)?$/);
        if (own) { holder = plain(own[2]); listing = false; continue; }
        const flag = line.match(/^    dev: (true|false)\s*$/);
        if (flag) flags.set(holder, flag[1] === "true" && flags.get(holder) !== false);
        const sub = line.match(/^    (\w+):/);
        if (sub) { listing = /^(dependencies|optionalDependencies)$/.test(sub[1]); continue; }
        const m = holder && listing && line.match(/^      (['"]?)([^\s'"]+)\1: ['"]?([^\s'"]+)/);
        if (m) needs.set(holder, [...(needs.get(holder) || []), [plain(`${m[2]}@${m[3]}`), plain(m[3])]]);
      }
      section = "";
      for (const line of lines) {
        const top = line.match(/^([A-Za-z]\w*):/);
        if (top) { section = top[1]; continue; }
        const m = section === "packages" && line.match(/^  (['"]?)([^\s'"].*?)\1:(?:\s.*)?$/);
        if (!m) continue;
        const holds = plain(m[2]);
        if (needs.has(holds) && !graph.has(holds)) link(holds, "", needs.get(holds));
        const key = m[2].replace(/^\//, "").replace(/\(.*$/, "");
        const p = key.match(/^(@[^/@]+\/[^/@]+|[^/@]+)[@/](.+)$/);
        if (!p) { unpinned.push({ ecosystem: "npm", name: key, spec: key, reason: "Not resolved from the npm registry" }); continue; }
        const version = p[2].split("_")[0];
        if (isExactPinnedVersion(version, "npm")) {
          const id = `${p[1]}@${version}`;
          link(id, add("npm", p[1], version, "", { manager: "pnpm", ...(flags.size ? { dev: flags.get(id) === true } : {}), ...(directIds.size ? { direct: directIds.has(id) } : {}),
            ...(notes.has(holds) ? { withdrawn: withdrawnOf({ note: notes.get(holds) }) } : {}) }), needs.get(id));
        }
        else unpinned.push({ ecosystem: "npm", name: p[1], spec: p[2], reason: "Not resolved from the npm registry" });
      }
      if (!flags.size && (ship.length || dev.length)) splitDev(ship, dev);
    } else {
      warnings.push(`Unsupported manifest format: ${filename}`);
    }
    if (graph.size) trace();
    return { deps: Array.from(map.values()), unpinned, warnings, supported };
  }

  function parseManifest(filename, text) {
    return parseManifestDetailed(filename, text).deps;
  }
  // People often choose the file they edit by hand; the exact versions are in the one next to it.
  const LOCK_FOR = {
    "deno.json": ["deno.lock", "deno install"],
    "deno.jsonc": ["deno.lock", "deno install"],
    "cmakelists.txt": ["conan.lock, vcpkg_installed/vcpkg/status", ""],
    "cargo.toml": ["Cargo.lock", "cargo generate-lockfile"],
    "gemfile": ["Gemfile.lock", "bundle lock"],
    "pipfile": ["Pipfile.lock", "pipenv lock"],
    "pyproject.toml": ["poetry.lock, uv.lock, pdm.lock, pylock.toml", "uv lock"],
    "setup.py": ["requirements.txt", "pip freeze > requirements.txt"],
    "composer.json": ["composer.lock", "composer update --no-install"],
    "pubspec.yaml": ["pubspec.lock", "dart pub get"],
    "mix.exs": ["mix.lock", "mix deps.get"],
    "package.swift": ["Package.resolved", "swift package resolve"],
    "bun.lockb": ["bun.lock", "bun install --save-text-lockfile"],
    "go.sum": ["go.mod"],
    "build.gradle": ["gradle.lockfile"],
    "build.gradle.kts": ["gradle.lockfile"],
    "environment.yml": ["requirements.txt", "python -m pip list --format=freeze > requirements.txt"],
    "environment.yaml": ["requirements.txt", "python -m pip list --format=freeze > requirements.txt"],
    "description": ["renv.lock", "Rscript -e \"renv::snapshot()\""],
  };
  const baseName = (path) => String(path || "").split(/[\\/]/).pop().toLowerCase();

  // null: not one of those files. "": the right one is already in the same scan.
  function lockFor(file, all) {
    const base = baseName(file), to = Object.prototype.hasOwnProperty.call(LOCK_FOR, base) ? LOCK_FOR[base] : null;
    if (!to) return null;
    const there = new Set(all.map(baseName));
    return to[0].split(", ").some((x) => there.has(baseName(x))) ? "" : { use: to[0], cmd: to[1] || "" };
  }
  /* shared-reader:end */

  function buildPurl(d) {
    if (d.purl && String(d.purl).startsWith("pkg:")) return String(d.purl);
    const ecoMap = { npm: "npm", PyPI: "pypi", Go: "golang", "crates.io": "cargo", Packagist: "composer", Maven: "maven", RubyGems: "gem", Debian: "deb", RPM: "rpm", Alpine: "apk", SwiftURL: "swift", generic: "generic" };
    const base = String(d.ecosystem || "generic").split(":")[0];
    const eco = ecoMap[base] || base.toLowerCase();
    let name = String(d.name || "");
    if (eco === "maven") {
      if (d.group && !name.includes(":")) name = `${d.group}/${name}`;
      else name = name.replace(":", "/");
    }
    const enc = (v) => encodeURIComponent(v).replace(/%3A/g, ":");
    return `pkg:${eco}/${name.split("/").map(enc).join("/")}@${enc(String(d.version))}`;
  }

  // Share of the listed dependencies that OSV.dev really checked. Rounds down: 100 % only when nothing is missing.
  function coverageOf(scan) {
    const ev = (scan && scan.evaluation) || {};
    const osv = (ev.sources && ev.sources.osv) || {};
    const listed = ((scan && scan.deps) || []).length + ((scan && scan.unpinned) || []).length;
    const total = Math.max(Number(osv.totalDeps) || 0, listed);
    const done = osv.evaluatedDeps != null ? Math.min(Number(osv.evaluatedDeps), total) : (ev.overallStatus === "complete" ? total : 0);
    return { done, total, pct: total ? Math.floor((done / total) * 100) : 0 };
  }

  // Plain-text status for an email or a ticket. Never prints 0 for something that was not checked.
  function buildExecSummary(scan) {
    const ev = scan.evaluation || {};
    const st = ev.overallStatus || "not_evaluated";
    const checked = st === "complete" || st === "partial";
    const kevSt = ev.sources && ev.sources.kev ? ev.sources.kev.status : st;
    const cov = coverageOf(scan);
    const open = (scan.findings || []).filter((f) => f.vexStatus !== "not_affected" && f.vexStatus !== "fixed");
    const kev = open.filter((f) => f.isKev === true).length;
    const no = ut("sumNo");
    const plan = checked ? buildFixPlan(scan.findings || []).filter((g) => g.target).slice(0, 3) : [];
    return [
      `CRAComply · ${ut("sumTitle")}`,
      `${ut("sumDate")}${colon()} ${String(scan.scannedAt || new Date().toISOString()).slice(0, 16).replace("T", " ")} UTC`,
      `${ut("sumFile")}${colon()} ${fileLabel(scan.filename)}`,
      `SHA-256: ${scan.digest || "-"}`,
      `${ut("sumDeps")}${colon()} ${ut("sumCov", { e: cov.done, t: cov.total })}`,
      `${ut("sumAdv")}${colon()} ${checked ? open.length : no}`,
      `${ut("sumKev")}${colon()} ${checked && kevSt !== "failed" && kevSt !== "not_evaluated" && kevSt !== "omitted_offline" ? kev : no}`,
      ...(checked && codeReport(codeCounts(scan)) ? [codeReport(codeCounts(scan))] : []),
      ...(plan.length ? ["", `${ut("sumFirst")}:`, ...plan.map((g) => `- ${g.package} ${g.version} → ${g.target}`)] : []),
    ].join("\n");
  }

  const APP_VERSION = "5.27";

  const LICENSE_EXPRESSION = /^\(*[\w.+:-]+\)*(?: (?:AND|OR|WITH) \(*[\w.+:-]+\)*)*$/;

  // Free text such as "SEE LICENSE IN ..." is not an SPDX expression; CycloneDX has a name field for it.
  function cdxLicenses(text) {
    const expression = LICENSE_EXPRESSION.test(text) && text !== "UNLICENSED" && text.split("(").length === text.split(")").length;
    return [expression ? { expression: text } : { license: { name: text } }];
  }

  // Lockfiles write "sha512-<base64>", CycloneDX wants hexadecimal.
  function sha512FromIntegrity(integrity) {
    const found = /(?:^|\s)sha512-([A-Za-z0-9+/]{86})==(?=[\s?]|$)/.exec(String(integrity || ""));
    if (!found) return "";
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let hex = "";
    let bits = 0;
    let held = 0;
    for (const char of found[1]) {
      bits = (bits << 6) | alphabet.indexOf(char);
      held += 6;
      while (held >= 4) {
        held -= 4;
        hex += ((bits >> held) % 16).toString(16);
      }
      bits &= (1 << held) - 1;
    }
    return hex.slice(0, 128);
  }

  function buildCycloneDx(productName, deps, meta = {}) {
    const realName = (meta.projectName && String(meta.projectName).trim()) || productName || "unnamed-product";
    const realVer = meta.projectVersion && String(meta.projectVersion).trim() ? String(meta.projectVersion).trim() : null;
    const rootRef = realVer ? `pkg:generic/${encodeURIComponent(realName)}@${encodeURIComponent(realVer)}` : `pkg:generic/${encodeURIComponent(realName)}`;
    const components = deps.map((d) => {
      const purl = buildPurl(d);
      const comp = { "bom-ref": purl, type: "library", name: d.ecosystem === "Maven" && d.group && String(d.name).startsWith(`${d.group}:`) ? d.name.slice(d.group.length + 1) : d.name, version: d.version, purl };
      if (d.group) comp.group = d.group;
      const sha512 = sha512FromIntegrity(d.integrity);
      if (sha512) comp.hashes = [{ alg: "SHA-512", content: sha512 }];
      if (d.license) comp.licenses = cdxLicenses(d.license);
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
        tools: { components: [{ type: "application", name: "CRAComply Web UI", version: APP_VERSION }] },
        component: rootComp,
        properties: [
          { name: "cracomply:inventory-type", value: "flat-manifest-inventory" },
          ...(meta.isDemo ? [{ name: "cracomply:example-status", value: "FICTIONAL DEMO — NOT REAL COMPLIANCE EVIDENCE" }] : []),
        ],
      },
      components,
    };
    const direct = deps.filter((d) => d.direct === true).map(buildPurl);
    if (direct.length) sbom.dependencies = [{ ref: rootRef, dependsOn: Array.from(new Set(direct)) }];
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

  // What a licence asks for. An "OR" lets you choose the lightest one; an "AND" binds you to all of them.
  const LICENCE_RANK = ["permissive", "weak", "other", "strong"];
  const PERMISSIVE_LICENCE = /^(the )?(MIT|MIT-0|Expat|ISC|0BSD|BSD|Apache|Zlib|Unlicense|CC0|CC-BY|BSL-1\.0|Boost|PSF|Python|PostgreSQL|X11|WTFPL|BlueOak|Artistic-2\.0|Unicode|Unicode-DFS|NCSA|curl|libpng|HPND|OFL)([-\s,]*(the|licen[sc]e|software|version|clause|new|simplified|modified|revised|patent|universal|v?\d[\d.]*))*$/i;

  function licenceGroup(expr) {
    const text = String(expr || "").trim();
    if (!text || /^(UNKNOWN|NOASSERTION|NONE)$/i.test(text)) return "none";
    const single = (raw) => {
      const [name, exception] = raw.split(/\s+WITH\s+/i);
      if (/\b(LGPL|MPL|EPL|CDDL|CPL)|(Lesser|Library) General Public|Mozilla Public|Eclipse Public/i.test(name)) return "weak";
      if (/\b(AGPL|GPL|SSPL|EUPL|OSL-)|General Public|Server Side Public|European Union Public/i.test(name)) return exception ? "weak" : "strong";
      return PERMISSIVE_LICENCE.test(name.trim()) && (!exception || /exception/i.test(exception)) ? "permissive" : "other";
    };
    const parts = text.replace(/[,\s]+or[\s-]+(any )?later( version)?\b/gi, "").split(/([()]|\s+(?:AND|OR)\s+|\s*[/;]\s*)/i).map((p) => p.trim()).filter(Boolean);
    let at = 0;
    const worst = (a, b) => Math.max(a, b);
    const chain = (isOp, next, pick) => {
      let value = next();
      while (at < parts.length && isOp.test(parts[at])) { at++; value = pick(value, next()); }
      return value;
    };
    const atom = () => {
      const part = parts[at++];
      if (part === "(") {
        const inside = either();
        return parts[at++] === ")" ? inside : NaN;
      }
      return !part || /^([)/;]|AND|OR)$/i.test(part) ? NaN : LICENCE_RANK.indexOf(single(part));
    };
    const all = () => chain(/^(AND|[/;])$/i, atom, worst);
    const either = () => chain(/^OR$/i, all, Math.min);
    const rank = either();
    return at === parts.length && rank >= 0 ? LICENCE_RANK[rank] : single(text) === "strong" && !/[()]/.test(text) ? "strong" : "other";
  }

  function isCopyleftReviewNeeded(expr) {
    return licenceGroup(expr) === "strong";
  }

  // The share of each kind of licence, drawn in the heading so nobody has to open the list to see it.
  function licenceBar(groups) {
    return `<span class="lc-bar" aria-hidden="true">${Object.keys(groups).filter((g) => groups[g].length).map((g) => `<i data-lc="${g}" style="flex-grow:${groups[g].length}"></i>`).join("")}</span>`;
  }

  function renderLicences(c) {
    const box = document.getElementById("licenceBox");
    if (!box) return;
    const groups = { strong: [], weak: [], other: [], none: [], permissive: [] };
    c.deps.forEach((d) => groups[licenceGroup(d.license)].push(d));
    const label = (d) => `${d.name} ${d.version || ""}`.trim();
    const few = (list, max) => list.slice(0, max).join(", ") + (list.length > max ? ` ${ut("more", { n: list.length - max })}` : "");
    const small = (text) => `<small>${escapeHtml(text)}</small>`;
    const row = (group) => {
      const deps = groups[group];
      const byLicence = new Map();
      // What ships goes first: a development-only package rarely reaches the customer.
      [...deps].sort((a, b) => !!a.dev - !!b.dev).forEach((d) => {
        const name = String(d.license || "").trim();
        if (!byLicence.has(name)) byLicence.set(name, []);
        byLicence.get(name).push(label(d));
      });
      const licences = [...byLicence].sort((a, b) => b[1].length - a[1].length);
      const dev = deps.filter((d) => d.dev).length;
      let detail;
      if (group === "permissive") detail = small(few(licences.map(([name, list]) => `${name} (${list.length})`), 15));
      else if (group === "none") {
        const names = [...new Set(deps.map(label))].sort();
        detail = names.length > 8
          ? `<details><summary>${escapeHtml(ut("lcShow", { n: names.length }))}</summary>${small(few(names, 1000))}</details>`
          : small(names.join(", "));
      } else {
        detail = licences.slice(0, 30).map(([name, list]) => small(`${name}${colon()} ${few(list, 20)}`)).join("")
          + (licences.length > 30 ? small(ut("more", { n: licences.length - 30 })) : "")
          + (dev ? small(ut("lcDev", { n: dev })) : "");
      }
      const tone = { permissive: "ok", none: "info" }[group] || "gap";
      return `<li class="${tone}" data-lc="${group}"><span>${escapeHtml(ut(`lc_${group}`))}</span> <strong>${deps.length}</strong>${detail}</li>`;
    };
    const total = c.deps.length;
    const review = groups.strong.length + groups.weak.length + groups.other.length;
    const head = [review ? ut("lcReview", { n: review }) : "", groups.none.length ? ut("lcMissing", { n: groups.none.length }) : ""].filter(Boolean).join(", ") || ut("lcFine");
    box.innerHTML = `<summary><strong>${escapeHtml(ut("lcHead", { x: head }))}</strong>${licenceBar(groups)}</summary>
      ${groups.none.length === total ? `<p>${escapeHtml(ut("lcAllNone"))}</p>` : `<ul>${Object.keys(groups).filter((g) => groups[g].length).map(row).join("")}</ul>`}
      <p class="muted small">${escapeHtml(ut("lcLimit"))}</p>`;
    box.classList.toggle("hidden", !total);
  }

  // Names close enough to a well-known one to be a typing mistake or an imitation. Compared here, nothing is sent.
  const POPULAR = {
    npm: "abbrev acorn ajv ansi-regex ansi-styles antd apollo-client archiver argparse aria-query array-flatten async autoprefixer aws-sdk axios babel-eslint \
babel-jest babel-loader balanced-match base64-js bcrypt bcryptjs bluebird body-parser bootstrap brace-expansion braces browserify browserslist buffer \
bufferutil bunyan cacache camelcase chai chalk cheerio chokidar chownr ci-info classnames cli-table clsx color color-convert color-name colorette \
colors colour commander commondir compression concat-map concurrently config connect content-type cookie cookie-parser cookies core-js cors cross-env \
cross-fetch cross-spawn crypto-js css-loader cssesc csstype cypress date-fns dateformat dayjs debug deep-equal deepmerge depd detect-libc diff \
discord.js dompurify dotenv dotenv-expand ejs electron emotion enzyme esbuild escape-html eslint eslint-config-prettier eslint-plugin-import \
eslint-plugin-react esprima etag event-stream eventemitter3 events execa expect express express-session extend fast-glob faker fastify figlet \
file-loader finalhandler firebase firebase-admin follow-redirects form-data formidable formik framer-motion fs-extra fsevents gatsby get-stream glob \
glob-parent globals globby globs got graceful-fs graphql gulp handlebars helmet highlight.js history hoist-non-react-statics html-webpack-plugin \
http-errors http-proxy http-proxy-agent http-proxy-middleware https-proxy-agent husky i18next iconv-lite ieee754 ignore immer immutable inflight \
inherits inquirer ioredis is-number isarray isexe jasmine jest jimp jose joi jquery js-cookie js-tokens js-yaml jsdom json-schema json5 jsonparse \
jsonwebtoken karma keyv knex koa koa-router less leveldown lint-staged lodash lodash-es lodash.get lodash.merge loader-utils log4js loose-envify \
lru-cache lucide-react luxon make-dir marked material-ui merge merge2 method-override methods micromatch mime mime-types minimatch minimist minipass \
mkdirp mobx mocha moment moment-timezone mongodb mongoose morgan multer mustache mysql mysql2 nanoid negotiator next next-auth nock node-fetch \
node-forge node-gyp node-ipc node-sass nodemailer nodemon normalize-path npm nuxt object-assign on-finished once openai ora p-limit parcel parseurl \
passport passport-jwt path-key path-to-regexp picocolors picomatch pino playwright postcss postcss-loader preact prettier prisma prismjs progress \
prompts prop-types proxy-addr pump puppeteer query-string querystring ramda range-parser raw-body react react-dom react-hook-form react-icons react-is \
react-native react-query react-redux react-router react-router-dom react-scripts react-select readable-stream readdirp redis redux redux-saga \
redux-thunk reflect-metadata regenerator-runtime request require-directory resolve rimraf rollup rxjs safe-buffer safer-buffer sanitize-html sass \
sass-loader scheduler semver send sequelize serve serve-static setprototypeof sharp shelljs shebang-command sigstore sinon slash socket.io \
socket.io-client socks source-map source-map-support sqlite sqlite3 ssh2 stripe style-loader styled-components stylelint superagent supertest \
supports-color svelte tailwindcss tapable tar terser three through through2 tough-cookie ts-jest ts-loader ts-node tslib tslint tsx turbo typeorm \
typescript ua-parser-js uglify-js underscore undici unfetch universalify uuid validator vary vite vitest vscode vue vue-loader vue-router vuex web3 \
webpack webpack-cli webpack-dev-server which winston wrap-ansi write-file-atomic xml2js xmldom yallist yargs yargs-parser yarn zod zustand".split(" "),
    PyPI: "aiobotocore aiofiles aiohttp aiosignal alembic altair annotated-types ansible anthropic anyio apache-airflow apscheduler argon2-cffi asgiref \
asn1crypto asyncpg attr attrs awscli azure-core babel bcrypt beautifulsoup4 black bleach blinker bokeh boto boto3 botocore bottle cachetools celery \
certifi cffi chardet charset-normalizer cherrypy click cloudpickle colorama coloredlogs configparser contourpy coverage cryptography cycler cython \
dash dask databricks-sdk decorator defusedxml distlib distro django django-cors-headers django-filter djangorestframework dnspython docker docopt \
docutils et-xmlfile fabric faker fastapi fastavro filelock fire flake8 flask flask-cors flask-login flask-sqlalchemy fonttools frozenlist fsspec \
future gensim gevent gitdb gitpython google-api-core google-auth google-cloud-storage googleapis-common-protos graphql-core greenlet grpcio gunicorn \
h11 html5lib httpcore httptools httplib2 httpx huggingface-hub hypothesis idna importlib-metadata importlib-resources iniconfig invoke ipython isodate \
isort itsdangerous jedi jeepney jinja2 jmespath joblib jsonpatch jsonpointer jsonschema jupyter jupyterlab jwcrypto keras keyring kiwisolver kombu \
kubernetes langchain lightgbm lxml mako markdown markdown-it-py markdown2 markupsafe marshmallow matplotlib mccabe mdurl mistune mock more-itertools \
moto msgpack multidict mypy mypy-extensions mysqlclient nbconvert nbformat networkx nltk nose notebook numba numpy nvidia-ml-py oauthlib onnx \
onnxruntime openai opencv-python openpyxl opentelemetry-api orjson packaging pandas paramiko parso pathspec patsy peewee pendulum pexpect pillow pip \
pipenv platformdirs playwright plotly pluggy poetry polars prometheus-client prompt-toolkit protobuf psutil psycopg psycopg2 psycopg2-binary \
ptyprocess py pyarrow pyasn1 pyasn1-modules pycares pycparser pycryptodome pycryptodomex pydantic pydantic-core pyflakes pygame pygments pyinstaller \
pyjwt pylint pymongo pymssql pymysql pynacl pyodbc pyopenssl pyparsing pyperclip pyproject-hooks pyqt5 pyqt6 pyramid pyrsistent pyserial pyspark \
pytest pytest-cov pytest-mock pytest-xdist python-dateutil python-dotenv python-jose python-multipart pytorch-lightning pytz pywin32 pyyaml pyzmq ray \
redis referencing regex requests requests-oauthlib requests-toolbelt responses retrying rich rpds-py rsa ruamel.yaml ruff s3fs s3transfer safetensors \
scapy scikit-image scikit-learn scipy scrapy seaborn selenium sentry-sdk setuptools shapely shellingham simplejson six smmap sniffio \
snowflake-connector-python sortedcontainers soupsieve sphinx sqlalchemy sqlparse starlette statsmodels streamlit structlog sympy tabulate tenacity \
tensorboard tensorflow termcolor textual threadpoolctl tiktoken tokenizers toml tomli tomlkit toolz torch torchaudio torchvision tornado tox tqdm \
traitlets transformers trio trove-classifiers twine twisted typer typing typing-extensions typing-inspection tzdata tzlocal ujson uritemplate urllib3 \
uvicorn uvloop virtualenv watchdog watchfiles wcwidth webencodings websocket-client websockets werkzeug wheel wrapt xgboost xlrd xlsxwriter xmltodict \
yapf yarl zipp zstandard".split(" "),
  };
  // Real packages one letter away from a popular one.
  const NEIGHBOURS = {
    npm: "camel-case colord event marker mongod mssql multi query schedule server strip trough xtend".split(" "),
    PyPI: "cattrs parse parsl parsy pyaml simpy uri-template".split(" "),
  };
  const POPULAR_SCOPES = "angular angular-devkit apollo aws-sdk babel chakra-ui emotion eslint google-cloud graphql-tools hapi headlessui jest material microsoft mui nestjs nestjsx octokit opentelemetry popperjs prisma radix-ui react-native reduxjs rollup sentry sigstore storybook sveltejs swc tailwindcss tanstack testing-library types typescript-eslint vitejs vitest vue vueuse webassemblyjs".split(" ");
  const NAME_PAGES = { npm: ["npm", "https://www.npmjs.com/package/"], PyPI: ["PyPI", "https://pypi.org/project/"] };
  const popularSets = { npm: new Set([...POPULAR.npm, ...NEIGHBOURS.npm]), PyPI: new Set([...POPULAR.PyPI, ...NEIGHBOURS.PyPI]), scopes: new Set(POPULAR_SCOPES) };
  const unseparated = (s) => s.replace(/[-_.]/g, "");
  const popularPlain = new Map(POPULAR.npm.filter((n) => unseparated(n) !== n).map((n) => [unseparated(n), n]));

  // Each name as [same start, what differs, same end].
  function nameDiff(a, b) {
    const most = Math.min(a.length, b.length);
    let i = 0, j = 0;
    while (i < most && a[i] === b[i]) i++;
    while (j < most - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    return [a, b].map((s) => [s.slice(0, i), s.slice(i, s.length - j), s.slice(s.length - j)]);
  }
  // One letter added, missing or changed, or two swapped. A different number is usually another edition (psycopg, psycopg2).
  function oneSlip(a, b) {
    if (Math.abs(a.length - b.length) > 1 || (a[0] !== b[0] && a[a.length - 1] !== b[b.length - 1])) return false;
    const [[, x], [, y]] = nameDiff(a, b);
    if (/^\d*$/.test(x + y)) return false;
    return (x.length < 2 && y.length < 2) || (x.length === 2 && y.length === 2 && x[0] === y[1] && x[1] === y[0]);
  }
  const POPULAR_MIN = 5;
  const closeTo = (name, list) => (name.length < POPULAR_MIN - 1 ? undefined : list.find((n) => n.length >= POPULAR_MIN && oneSlip(name, n)));

  function popularTwin(ecosystem, rawName) {
    const raw = String(rawName || "").toLowerCase();
    if (ecosystem === "PyPI") {
      const name = raw.replace(/[-_.]+/g, "-");
      return popularSets.PyPI.has(name) || popularSets.PyPI.has(raw) ? "" : closeTo(name, POPULAR.PyPI) || "";
    }
    if (ecosystem !== "npm") return "";
    const scoped = /^@([^/]+)\/(.+)$/.exec(raw);
    if (scoped) {
      const scope = popularSets.scopes.has(scoped[1]) ? "" : closeTo(scoped[1], POPULAR_SCOPES);
      return scope ? `@${scope}/${scoped[2]}` : "";
    }
    if (popularSets.npm.has(raw)) return "";
    return popularPlain.get(unseparated(raw)) || closeTo(raw, POPULAR.npm) || "";
  }

  const twinCache = new WeakMap();
  function lookAlikes(c) {
    const deps = c.deps || [];
    if (!twinCache.has(deps)) {
      const rows = new Map();
      deps.forEach((d) => {
        if (d.evaluable === false) return; // yours, or not from the public registry
        const key = `${d.ecosystem}|${d.name}`;
        if (!rows.has(key)) rows.set(key, { name: d.name, ecosystem: d.ecosystem, like: popularTwin(d.ecosystem, d.name), versions: [], direct: false, via: "" });
        const r = rows.get(key);
        if (!r.like) return;
        if (d.version && !r.versions.includes(d.version)) r.versions.push(d.version);
        if (d.direct !== false) r.direct = true;
        if (d.via && !r.via) r.via = d.via.path[0].replace(/(.)@[^@]*$/, "$1");
      });
      twinCache.set(deps, Array.from(rows.values()).filter((r) => r.like).sort((a, b) => b.direct - a.direct || a.name.localeCompare(b.name)));
    }
    const bad = new Set((c.findings || []).filter((f) => f.malicious).map((f) => `${f.ecosystem}|${f.package}`)); // already told to remove it
    return twinCache.get(deps).filter((r) => !bad.has(`${r.ecosystem}|${r.name}`));
  }

  function lookAlikesHtml(c) {
    const rows = lookAlikes(c);
    if (!rows.length) return "";
    const most = 20, p = (text) => `<p class="muted small">${escapeHtml(text)}</p>`;
    const word = (parts) => `<b translate="no">${parts.map((x, i) => (i === 1 && x ? `<mark>${escapeHtml(x)}</mark>` : escapeHtml(x))).join("")}</b>`;
    const row = (r) => {
      const [mine, known] = nameDiff(r.name, r.like), [site, url] = NAME_PAGES[r.ecosystem];
      return `<li><dl><div><dt>${escapeHtml(ut("lkYours"))}</dt><dd>${word(mine)} <span>${escapeHtml(r.versions.slice(0, 4).join(", "))}</span></dd></div>
        <div><dt>${escapeHtml(ut("lkKnown"))}</dt><dd>${word(known)}</dd></div></dl>
        <p>${r.via && !r.direct ? `<span>${escapeHtml(ut("lkVia", { p: r.via }))}</span> ` : ""}<a href="${escapeHtml(url + r.name.split("/").map(encodeURIComponent).join("/"))}" target="_blank" rel="noopener noreferrer">${escapeHtml(ut("lkOpen", { p: r.name, r: site }))}</a></p></li>`;
    };
    return `<h3 id="namesHead">${escapeHtml(ut("lkHead", { n: rows.length }))}</h3><p>${escapeHtml(ut("lkWhy"))}</p>
      <ul>${rows.slice(0, most).map(row).join("")}</ul>${rows.length > most ? p(ut("more", { n: rows.length - most })) : ""}
      <p>${escapeHtml(ut("lkTip"))}</p>${p(ut("lkLimit", { n: POPULAR.npm.length + POPULAR.PyPI.length }))}`;
  }

  function renderLookAlikes(c) {
    const box = document.getElementById("namesBox");
    if (!box) return;
    box.innerHTML = lookAlikesHtml(c);
    box.classList.toggle("hidden", !box.innerHTML);
  }

  // Whether somebody still looks after a package, from the versions deps.dev lists for it.
  const UPKEEP_SYSTEMS = { npm: "npm", PyPI: "pypi", "crates.io": "cargo", Maven: "maven", Go: "go", NuGet: "nuget", RubyGems: "rubygems" };
  const UPKEEP_STATES = ["retired", "version", "quiet", "active", "unknown"];
  const UPKEEP_STEP = 60, UPKEEP_QUIET = 2;

  function upkeepOf(data, version, now = new Date()) {
    const list = (data && Array.isArray(data.versions) ? data.versions : []).filter((v) => v && v.versionKey);
    const plain = (v) => String(v || "").replace(/^v/, "");
    const dates = list.map((v) => Date.parse(v.publishedAt)).filter(Number.isFinite);
    if (!dates.length) return { state: "unknown" };
    const current = list.find((v) => v.isDefault), mine = list.find((v) => plain(v.versionKey.version) === plain(version));
    const last = Math.max(...dates), years = (now - last) / 31557600000;
    const bad = current && current.isDeprecated ? current : mine && mine.isDeprecated ? mine : null;
    return { state: bad ? (bad === current ? "retired" : "version") : years > UPKEEP_QUIET ? "quiet" : "active",
      reason: bad ? String(bad.deprecatedReason || "") : "", latest: current ? String(current.versionKey.version) : "", last: new Date(last).toISOString(), years };
  }

  // What you added yourself and what reaches the customer is asked about first.
  function upkeepQueue(c) {
    const seen = new Set((c.upkeep ? c.upkeep.rows : []).map((r) => r.key));
    const bad = new Set((c.findings || []).filter((f) => f.malicious).map((f) => `${f.ecosystem}|${f.package}`)); // already told to remove it
    return c.deps.filter((d) => d.evaluable !== false && UPKEEP_SYSTEMS[d.ecosystem] && !bad.has(`${d.ecosystem}|${d.name}`))
      .sort((a, b) => (a.direct === false) - (b.direct === false) || !!a.dev - !!b.dev)
      .filter((d) => { const key = pkgKey(d.ecosystem, d.name, d.version); return !seen.has(key) && seen.add(key); });
  }

  async function checkUpkeep() {
    const c = lastScanContext;
    if (!c || isStrictLocalNow() || (c.upkeep && c.upkeep.busy)) return;
    const todo = upkeepQueue(c).slice(0, UPKEEP_STEP);
    if (!todo.length) return;
    const up = c.upkeep || (c.upkeep = { rows: [] });
    const show = () => { if (lastScanContext === c) renderUpkeep(c); };
    let next = 0;
    up.busy = { i: 0, n: todo.length };
    show();
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (next < todo.length && !isStrictLocalNow()) {
        const d = todo[next++];
        let got = { state: "unknown" };
        try {
          const r = await fetchWithTimeout(`${UPKEEP_URL}/${UPKEEP_SYSTEMS[d.ecosystem]}/packages/${encodeURIComponent(d.name)}`, {}, 12000);
          if (r.ok) got = upkeepOf(await r.json(), d.version);
        } catch (_) { /* counted as "without data" */ }
        up.rows.push({ key: pkgKey(d.ecosystem, d.name, d.version), name: d.name, version: d.version, ...got });
        up.busy.i++;
        show();
      }
    }));
    up.busy = null;
    up.rows.sort((a, b) => UPKEEP_STATES.indexOf(a.state) - UPKEEP_STATES.indexOf(b.state) || (a.last || "").localeCompare(b.last || "") || a.name.localeCompare(b.name));
    show();
  }

  // Left out once the later check has said more about the same package.
  function withdrawnRows(c) {
    const said = new Set((c.upkeep ? c.upkeep.rows : []).filter((r) => r.state === "retired" || r.state === "version").map((r) => r.key));
    return (c.deps || []).filter((d) => d.withdrawn && !said.has(pkgKey(d.ecosystem, d.name, d.version)))
      .sort((a, b) => (a.direct === false) - (b.direct === false) || !!a.dev - !!b.dev);
  }
  const withdrawnHead = (rows) => ut(rows.length === 1 ? "wdOne" : "wdHead", { n: rows.length, x: rows[0].name });

  function withdrawnHtml(rows) {
    if (!rows.length) return "";
    const list = new Intl.ListFormat(currentLang, { type: "conjunction" });
    const item = (d) => {
      const { note, use } = d.withdrawn, from = d.direct !== true && d.via ? d.via.from.slice(0, 3).map((x) => x.replace(/(.)@[^@]*$/, "$1")) : [];
      const lines = [note && ut("upAuthor", { x: note }), use && ut("wdUse", { x: use }), from.length && ut("wdFrom", { x: list.format(from) })].filter(Boolean);
      return `<li data-up="version"><span><b translate="no">${escapeHtml(d.name)}</b> ${escapeHtml(d.version)}</span><span>${lines.map((x) => `<span class="wd-line">${escapeHtml(x)}</span>`).join("") || escapeHtml(ut("upTagRetired"))}</span></li>`;
    };
    const rest = rows.length - 40;
    return `<ul class="sl-list">${rows.slice(0, 40).map(item).join("")}</ul>${rest > 0 ? `<p>${escapeHtml(ut("more", { n: rest }))}</p>` : ""}<p>${escapeHtml(ut("wdWhy"))}</p>`;
  }

  function renderUpkeep(c) {
    const box = document.getElementById("upkeepBox");
    if (!box) return;
    const left = upkeepQueue(c).length, up = c.upkeep, rows = up ? up.rows : [], busy = up && up.busy;
    const support = supportRows(c.deps), given = withdrawnRows(c);
    box.classList.toggle("hidden", !left && !rows.length && !support.length && !given.length);
    const p = (text, cls = "") => `<p${cls ? ` class="${cls}"` : ""}>${escapeHtml(text)}</p>`;
    const count = Object.fromEntries(UPKEEP_STATES.map((s) => [s, rows.filter((r) => r.state === s).length]));
    const used = UPKEEP_STATES.filter((s) => count[s]);
    const bar = `<span class="lc-bar" aria-hidden="true">${used.map((s) => `<i data-up="${s}" style="flex-grow:${count[s]}"></i>`).join("")}</span>`;
    const head = busy ? ut("upBusy", busy) : rows.length ? ut("upHead", { x: used.map((s) => ut(`up_${s}`, { n: count[s] })).join(", ") }) : support.length ? supportHead(support) : given.length ? withdrawnHead(given) : ut("upAsk");
    const h4 = (text) => `<h4>${escapeHtml(text)}</h4>`, titled = rows.length || busy;
    const n = Math.min(left, UPKEEP_STEP), local = isStrictLocalNow();
    const button = busy || !left ? "" : local ? p(ut("upLocal"))
      : `<button type="button" class="btn btn-sm ${rows.length ? "btn-ghost" : "btn-white"}" data-upkeep>${escapeHtml(ut(rows.length ? "upNext" : "upGo", { n }))}</button>`;
    const ask = button && !local ? p(ut("upSends"), "muted small") : "";
    const shown = busy ? [] : rows.filter((r) => ["retired", "version", "quiet"].includes(r.state)).slice(0, 40);
    const most = Math.max(3, ...shown.map((r) => r.years));
    const ago = new Intl.RelativeTimeFormat(currentLang, { numeric: "always" });
    const when = (y) => (y >= 1 ? ago.format(-Math.floor(y), "year") : ago.format(-Math.max(1, Math.floor(y * 12)), "month"));
    const tag = { retired: () => ut("upTagRetired"), version: (r) => ut("upTagVersion", { v: r.latest }), quiet: () => ut("upTagQuiet") };
    const line = (r) => `<li data-up="${r.state}"><span class="up-name"><b>${escapeHtml(r.name)}</b> ${escapeHtml(r.version || "")}</span>
      <span class="up-track" aria-hidden="true"><i style="width:${(100 * r.years / most).toFixed(1)}%"></i></span><span class="up-when">${escapeHtml(when(r.years))}</span>
      <span class="up-tag">${escapeHtml(tag[r.state](r))}</span>${r.reason ? `<small>${escapeHtml(ut("upAuthor", { x: r.reason.slice(0, 220) }))}</small>` : ""}</li>`;
    box.innerHTML = `<summary><strong>${escapeHtml(head)}</strong>${rows.length ? bar : ""}</summary>
      ${support.length && titled ? h4(supportHead(support)) : ""}${supportHtml(support)}
      ${given.length && (titled || support.length) ? h4(withdrawnHead(given)) : ""}${withdrawnHtml(given)}
      ${(support.length || given.length) && !titled && left ? h4(ut("upAsk")) : ""}${rows.length || !left ? "" : p(ut("upWhy"))}
      ${shown.length ? `<ul class="up-list" style="--mark:${(100 * UPKEEP_QUIET / most).toFixed(1)}%">${shown.map(line).join("")}</ul>${p(ut("upRead"), "muted small")}` : ""}
      ${button}${ask}`;
  }

  /* shared-reader:begin (copied into the Kit app by scripts/sync_kit_reader.py) */
  // End of free support of well-known products, by version line ("" = no end announced). It travels with the page, so it
  // also works in Strictly Local mode. Linux builds are left out: there the distribution provides the fixes.
  const SUPPORT_READ = "2026-12-23";
  const SUPPORT_LINES = [
    ["Angular", "npm", /^@angular\/(core|common|compiler|router|forms|animations|platform-[\w-]+|localize|service-worker|elements|upgrade)$/, { 22: "2028-06-30", 21: "2027-06-30", 20: "2026-11-28", 19: "2026-05-19", 18: "2025-11-21", 17: "2025-05-15", 16: "2024-11-08", 15: "2024-05-18", 14: "2023-11-18", 13: "2023-05-04", 12: "2022-11-12", 11: "2022-05-11" }],
    ["AngularJS", "npm", /^angular$/, { 1: "2021-12-31" }],
    ["Vue", "npm", /^vue$/, { 3: "", 2: "2023-12-31" }],
    ["Nuxt", "npm", /^nuxt$/, { 4: "", 3: "2026-07-31", 2: "2024-06-30" }],
    ["Next.js", "npm", /^next$/, { 16: "", 15: "2027-01-31", 14: "2025-10-26", 13: "2024-12-21", 12: "2022-11-21", 11: "2022-01-27", 10: "2021-06-15", 9: "2020-10-27" }],
    ["Electron", "npm", /^electron$/, { 45: "2027-04-27", 44: "2027-03-02", 43: "2027-01-05", 42: "2026-10-20", 41: "2026-08-24", 40: "2026-07-01", 39: "2026-05-05", 38: "2026-03-10", 37: "2026-01-15", 36: "2025-10-27", 35: "2025-09-02", 34: "2025-06-23" }],
    ["Django", "PyPI", /^django$/i, { "6.1": "2027-12-31", "6.0": "2027-04-30", "5.2": "2028-04-30", "5.1": "2025-12-03", "5.0": "2025-04-02", "4.2": "2026-04-07", "4.1": "2023-12-01", "4.0": "2023-04-01", "3.2": "2024-04-01", "3.1": "2021-12-07", "3.0": "2021-04-06", "2.2": "2022-04-11" }],
    ["Rails", "RubyGems", /^(rails|railties|active(record|support|model|job|storage)|action(pack|view|mailer|cable|text|mailbox))$/, { "8.1": "2027-10-10", "8.0": "2027-01-31", "7.2": "2026-08-09", "7.1": "2025-10-01", "7.0": "2025-04-01", "6.1": "2024-10-01", "6.0": "2023-06-01", "5.2": "2022-06-01", "5.1": "2019-08-25", "5.0": "2018-04-09", "4.2": "2017-04-27" }],
    ["Laravel", "Packagist", /^laravel\/framework$/, { 13: "2028-03-17", 12: "2027-02-24", 11: "2026-03-12", 10: "2025-02-04", 9: "2024-02-06", 8: "2023-01-24", 7: "2021-03-03", 6: "2022-09-06", "5.8": "2020-02-26", "5.5": "2020-08-30" }],
    ["Symfony", "Packagist", /^symfony\/(symfony|framework-bundle|http-kernel|http-foundation|console|routing|dependency-injection|event-dispatcher|process|finder|string|yaml|mailer|security-core|security-http|validator|serializer|form|translation|twig-bridge)$/, { "8.2": "2027-07-31", "8.1": "2027-01-31", "8.0": "2026-07-31", "7.4": "2029-11-30", "7.3": "2026-01-31", "7.2": "2025-07-31", "7.1": "2025-01-31", "7.0": "2024-07-31", "6.4": "2027-11-30", "6.3": "2024-01-31", "6.2": "2023-07-31", "6.1": "2023-01-31", "5.4": "2029-02-28" }],
    ["Spring Boot", "Maven", /^org\.springframework\.boot:/, { "4.2": "2027-12-31", "4.1": "2027-07-31", "4.0": "2026-12-31", "3.5": "2026-06-30", "3.4": "2025-12-31", "3.3": "2025-06-30", "3.2": "2024-12-31", "3.1": "2024-06-30", "3.0": "2023-12-31", "2.7": "2023-06-30", "2.6": "2022-11-24", "2.5": "2022-05-19" }],
    ["Spring Framework", "Maven", /^org\.springframework:spring-(core|beans|context|web|webmvc|webflux|aop|expression|jdbc|orm|tx|messaging|test)$/, { "7.1": "2027-12-31", "7.0": "2027-07-31", "6.2": "2026-06-30", "6.1": "2025-06-30", "6.0": "2024-06-30", "5.3": "2024-08-31", "5.2": "2021-12-31", "5.1": "2020-12-31", "5.0": "2020-12-31", "4.3": "2020-12-31" }],
    ["Log4j", "Maven", /^log4j:log4j$/, { 1: "2015-08-05" }],
    ["Tomcat", "Maven", /^org\.apache\.tomcat(\.embed)?:tomcat-(embed-)?(core|el|websocket|jasper|catalina|coyote|util)$/, { "11.0": "", "10.1": "", "10.0": "2022-10-31", "9.0": "2027-03-31", "8.5": "2024-03-31", "8.0": "2018-06-30", 7: "2021-03-31", 6: "2016-12-31" }],
    [".NET", "NuGet", /^Microsoft\.(AspNetCore|EntityFrameworkCore|NETCore\.App)(\.|$)/i, { 11: "2028-11-14", 10: "2028-11-14", 9: "2026-11-10", 8: "2026-11-10", 7: "2024-05-14", 6: "2024-11-12", 5: "2022-05-10", "3.1": "2022-12-13", "3.0": "2020-03-03" }, 3], // 2.x also ships for .NET Framework
    ["OpenSSL", "generic", /^openssl$/i, { "4.1": "2027-11-23", "4.0": "2027-05-14", "3.6": "2026-11-01", "3.5": "2030-04-08", "3.4": "2026-10-22", "3.3": "2026-04-09", "3.2": "2025-11-23", "3.1": "2025-03-14", "3.0": "2026-09-07", "1.1.1": "2023-09-11", "1.1.0": "2019-09-11", "1.0.2": "2019-12-31" }],
  ];

  function supportOf(d, now = new Date()) {
    const nums = (/^v?(\d+(?:\.\d+)*)/.exec(String((d && d.version) || "")) || [])[1];
    const known = nums && SUPPORT_LINES.find(([, eco, name]) => (d.ecosystem === "conan" ? "generic" : d.ecosystem) === eco && name.test(d.name));
    if (!known) return null;
    const [product, , , ends, from = 0] = known, mine = nums.split(".").map(Number), today = now.toISOString().slice(0, 10);
    const cmp = (line) => { const p = String(line).split(".").map(Number), i = p.findIndex((x, k) => x !== (mine[k] || 0)); return i < 0 ? 0 : (mine[i] || 0) - p[i]; };
    const over = (end) => !!end && end < today;
    const lines = Object.keys(ends).sort((a, b) => b.split(".").length - a.split(".").length), line = lines.find((l) => cmp(l) === 0);
    if (mine[0] < from || (!line && !lines.some((l) => over(ends[l]) && cmp(l) < 0))) return null;
    const end = line ? ends[line] : "", year = new Date(now.getTime() + 365 * 86400000).toISOString().slice(0, 10);
    const next = lines.filter((l) => cmp(l) < 0 && !over(ends[l])).map((l) => ({ line: l, end: ends[l] }))
      .sort((a, b) => (b.end || "9").localeCompare(a.end || "9") || b.line.localeCompare(a.line, "en", { numeric: true })).slice(0, 3);
    const parts = (l) => l.split(".").length, same = lines.filter((l) => +l.split(".")[0] === mine[0]);
    const depth = same.length ? Math.max(...same.map(parts)) : Math.min(...lines.map(parts));
    return { product, line: line || mine.slice(0, depth).join("."), end, state: !line || over(end) ? "ended" : end && end <= year ? "soon" : "ok", next };
  }

  function supportRows(deps, now = new Date()) {
    const rows = new Map();
    for (const d of deps || []) {
      const s = supportOf(d, now), key = s && `${s.product} ${s.line}`;
      if (!s || s.state === "ok") continue;
      if (rows.has(key)) rows.get(key).n++; else rows.set(key, { ...s, n: 1 });
    }
    return [...rows.values()].sort((a, b) => a.state.localeCompare(b.state) || a.end.localeCompare(b.end) || a.product.localeCompare(b.product));
  }

  /* shared-reader:end */

  /** One line: what has no support, or, if nothing has run out yet, what will within a year. */
  function supportHead(rows) {
    const over = rows.filter((r) => r.state === "ended"), list = over.length ? over : rows;
    const named = list.slice(0, 3).map((r) => `${r.product} ${r.line}`);
    return ut(over.length ? "slHead" : "slHeadSoon", { x: list.length > 3 ? `${named.join(", ")}…` : new Intl.ListFormat(currentLang, { type: "conjunction" }).format(named) });
  }

  const dayText = (d) => new Intl.DateTimeFormat(currentLang, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

  function supportHtml(rows) {
    if (!rows.length) return "";
    const day = dayText;
    const list = new Intl.ListFormat(currentLang, { type: "conjunction" });
    const item = (r) => `<li data-up="${r.state === "ended" ? "retired" : "quiet"}"><b translate="no">${escapeHtml(`${r.product} ${r.line}`)}</b>
      <span class="sl-when">${escapeHtml(r.state === "soon" ? ut("slSoon", { d: day(r.end) }) : r.end ? ut("slEnded", { d: day(r.end) }) : ut("slOld"))}</span>
      ${r.next.length ? `<small>${escapeHtml(ut("slUse", { x: list.format(r.next.map((x) => (x.end ? ut("slUntil", { v: x.line, d: day(x.end) }) : x.line))) }))}</small>` : ""}</li>`;
    return `<ul class="sl-list">${rows.map(item).join("")}</ul><p>${escapeHtml(ut("slWhy"))}</p>
      <p class="muted small">${escapeHtml(ut("slRead", { d: day(SUPPORT_READ), x: list.format(SUPPORT_LINES.map((l) => l[0])) }))}</p>`;
  }

  // A weekly entry for the visitor's own calendar: the page has no server that could send reminders.
  // One calendar event at nine in the morning of a day, with an alarm.
  function calendarFile({ id, day, summary, text, repeat = "", now = new Date() }) {
    const two = (n) => String(n).padStart(2, "0"), date = `${day.getFullYear()}${two(day.getMonth() + 1)}${two(day.getDate())}`;
    const plain = (s) => s.replace(/[\\;,]/g, "\\$&");
    const site = String((window.location && window.location.origin) || "").startsWith("http") ? window.location.origin : "https://cracomply.pages.dev";
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CRAComply//Reminder//EN", "BEGIN:VEVENT",
      `UID:${id}@cracomply.pages.dev`,
      `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
      `DTSTART:${date}T090000`, `DTEND:${date}T091500`, ...(repeat ? [`RRULE:${repeat}`] : []), "TRANSP:TRANSPARENT",
      `SUMMARY:${plain(summary)}`,
      `DESCRIPTION:${plain(text)}`,
      `URL:${site}/#scanner`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0S", `DESCRIPTION:${plain(summary)}`, "END:VALARM",
      "END:VEVENT", "END:VCALENDAR", ""]
      .map((line) => line.replace(/^.{37}|.{36}/g, "$&\r\n ").replace(/\r\n $/, "")).join("\r\n");
  }
  function reminderCalendar(now = new Date(), lang = currentLang) {
    return calendarFile({ id: "recheck-reminder", day: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7), summary: ut("calSummary", {}, lang), text: ut("calText", {}, lang), repeat: "FREQ=WEEKLY", now });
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
          // An action is only stated once the product is known to be affected
          const field = stmt.status === "affected" ? "action_statement" : "status_notes";
          stmt[field] = isFixVersion(f.fixed)
            ? `Version ${f.fixed} of ${f.package} includes the fix. Check whether this product is affected.`
            : "No fixed version is listed. Check whether this product is affected.";
        }
        return stmt;
      }),
    };
  }

  const FIX_UNKNOWN = "Check advisory";
  const FIX_NONE = "No fix published";
  const isFixVersion = (v) => /^v?\d+(\.\d+)*/.test(String(v || ""));

  /* shared-reader:begin (copied into the Kit app by scripts/sync_kit_reader.py) */
  // Debian policy 5.6.12: epoch, upstream, revision; "~" sorts before everything, letters before other characters.
  function compareDebianVersions(a, b) {
    const split = (v) => {
      const [, epoch, rest] = String(v || "").trim().match(/^(?:(\d+):)?(.*)$/);
      const dash = rest.lastIndexOf("-");
      return [epoch || "0", dash < 0 ? rest : rest.slice(0, dash), dash < 0 ? "" : rest.slice(dash + 1)];
    };
    const order = (c) => (c === undefined ? 0 : c === "~" ? -1 : /[A-Za-z]/.test(c) ? c.charCodeAt(0) : c.charCodeAt(0) + 256);
    const part = (x, y) => {
      while (x || y) {
        const p = x.match(/^\D*/)[0], q = y.match(/^\D*/)[0];
        for (let i = 0; i < Math.max(p.length, q.length); i++) if (order(p[i]) !== order(q[i])) return order(p[i]) - order(q[i]);
        x = x.slice(p.length); y = y.slice(q.length);
        const n = x.match(/^\d*/)[0], k = y.match(/^\d*/)[0];
        if (Number(n) !== Number(k)) return Number(n) - Number(k);
        x = x.slice(n.length); y = y.slice(k.length);
      }
      return 0;
    };
    const x = split(a), y = split(b);
    return (Number(x[0]) - Number(y[0])) || part(x[1], y[1]) || part(x[2], y[2]);
  }

  // Alpine: 1.2.3b_rc1-r4 = numbers, optional letter, suffixes (_alpha < _beta < _pre < _rc < none < _p), revision.
  function compareAlpineVersions(a, b) {
    const parse = (v) => {
      const m = String(v || "").trim().match(/^(\d+(?:\.\d+)*)([a-z]?)((?:_[a-z]+\d*)*)(?:-r(\d+))?/) || [];
      const suffixes = (m[3] || "").split("_").slice(1).map((x) => [["alpha", "beta", "pre", "rc", "", "cvs", "svn", "git", "hg", "p"].indexOf(x.replace(/\d+$/, "")) - 4, Number((x.match(/\d+$/) || [0])[0])]);
      return { nums: (m[1] || "0").split(".").map(Number), letter: m[2] || "", suffixes, rev: Number(m[4] || 0) };
    };
    const x = parse(a), y = parse(b);
    for (let i = 0; i < Math.max(x.nums.length, y.nums.length); i++) if ((x.nums[i] ?? -1) !== (y.nums[i] ?? -1)) return (x.nums[i] ?? -1) - (y.nums[i] ?? -1);
    if (x.letter !== y.letter) return x.letter < y.letter ? -1 : 1;
    for (let i = 0; i < Math.max(x.suffixes.length, y.suffixes.length); i++) {
      const p = x.suffixes[i] || [0, 0], q = y.suffixes[i] || [0, 0];
      if (p[0] !== q[0] || p[1] !== q[1]) return (p[0] - q[0]) || (p[1] - q[1]);
    }
    return x.rev - y.rev;
  }

  // Orders versions across the supported ecosystems: numeric release, then pre-release < release < post-release.
  function compareVersions(a, b, ecosystem) {
    if (/^(Debian|Ubuntu)/.test(ecosystem || "")) return compareDebianVersions(a, b);
    if (/^Alpine/.test(ecosystem || "")) return compareAlpineVersions(a, b);
    const parse = (v) => {
      // R writes 1.6-5 and 1.6.5 for the same version.
      const m = (ecosystem === "CRAN" ? String(v || "").replace(/-/g, ".") : String(v || "")).trim().replace(/^v/i, "").split("+")[0].match(/^(\d+(?:\.\d+)*)(.*)$/);
      if (!m) return { nums: [0], rank: 0, tail: [] };
      const tail = (m[2].toLowerCase().match(/\d+|[a-z]+/g) || []);
      const word = tail[0] || "";
      // OpenSSL counts 1.1.1, 1.1.1a, 1.1.1b… and 1.0.2z, 1.0.2za. In Python a lone letter is a test version.
      const letter = ecosystem !== "PyPI" && /^z?[a-z]$/i.test(m[2]);
      const rank = letter ? 1 : !tail.length || /^(final|release|ga|jre|android)$/.test(word) ? 0 : /^(post|sp|r|p|patch|pl)$/.test(word) ? 1 : -1;
      return { nums: m[1].split(".").map(Number), rank, tail: rank ? tail : [] };
    };
    const x = parse(a), y = parse(b);
    for (let i = 0; i < Math.max(x.nums.length, y.nums.length); i++) {
      const d = (x.nums[i] || 0) - (y.nums[i] || 0);
      if (d) return d;
    }
    if (x.rank !== y.rank) return x.rank - y.rank;
    for (let i = 0; i < Math.max(x.tail.length, y.tail.length); i++) {
      const p = x.tail[i], q = y.tail[i];
      if (p === q) continue;
      if (p === undefined) return -1;
      if (q === undefined) return 1;
      const pn = /^\d+$/.test(p), qn = /^\d+$/.test(q);
      if (pn && qn) { if (Number(p) !== Number(q)) return Number(p) - Number(q); continue; }
      if (pn !== qn) return pn ? -1 : 1;
      return p < q ? -1 : 1;
    }
    return 0;
  }

  // 1.0.0-rc.1, 2.0b3, 3.0.0-alpha.0. A lone final letter (OpenSSL 1.1.1b) or a flavour (32.0.0-android) is a normal version.
  const isTestVersion = (v, ecosystem) => !isLinuxEcosystem(ecosystem)
    && /\d(a|b|rc|c)\d+$|\d[-._]?(alpha|beta|rc|next|dev|pre|preview|canary|snapshot|nightly|m|milestone|cr)([-._]?\d.*)?$/i.test(String(v || ""));
  /* shared-reader:end */

  const isActiveFinding = (f) => f.vexStatus !== "not_affected" && f.vexStatus !== "fixed";
  const SEV_RANK = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, UNKNOWN: 4 };
  const sevRank = (s) => SEV_RANK[s] ?? 4;

  const closesAdvisory = (v, f, ecosystem) => (f.affectedRanges && f.affectedRanges.length
    ? !f.affectedRanges.some((r) => inRange(r, v, ecosystem))
    : compareVersions(v, String(f.fixed).replace(/^v/, ""), ecosystem) >= 0);

  // Lowest version that closes every advisory with a published fix; the highest single fix when none closes them all.
  // "later" holds advisories that hit a proposed version without touching the installed one.
  function jointTarget(items, ecosystem, later = [], installed = "") {
    const clean = (v) => String(v).replace(/^v/, "");
    const byVersion = (a, b) => compareVersions(a, b, ecosystem);
    const clear = (v) => (a) => !a.ranges.some((r) => inRange(r, v, ecosystem));
    const options = Array.from(new Set([...items.flatMap((f) => [f.fixed, ...(f.fixOptions || [])]), ...(items.length ? later.flatMap((a) => a.options) : [])].map(clean))).sort(byVersion)
      .filter((v) => items.every((f) => closesAdvisory(v, f, ecosystem)));
    // Nobody ships a test version: final ones go first, unless one is already in use.
    if (!isTestVersion(installed, ecosystem)) options.sort((a, b) => isTestVersion(a, ecosystem) - isTestVersion(b, ecosystem));
    const single = items.map((f) => clean(f.fixed)).sort(byVersion);
    return options.find((v) => later.every(clear(v))) || options.find((v) => later.filter((a) => a.options.length).every(clear(v)))
      || options[0] || single[single.length - 1] || null;
  }

  // A change of the first number, or of the second while the first is 0. Linux packages and year-based versions do not follow that rule.
  function isBigJump(from, to, ecosystem) {
    if (/^(Debian|Ubuntu|Alpine|Wolfi|Chainguard|Rocky|AlmaLinux|Red Hat|SUSE|openSUSE|Mageia)/.test(ecosystem || "")) return false;
    const read = (v) => (String(v || "").trim().match(/^v?(\d+)(?:\.(\d+))?/i) || []).slice(1).map((n) => Number(n || 0));
    const a = read(from), b = read(to);
    if (!a.length || !b.length || a[0] >= 1000 || b[0] >= 1000) return false;
    return a[0] !== b[0] || (a[0] === 0 && a[1] !== b[1]);
  }

  // The version that closes most advisories without the big jump, so there is something to do meanwhile.
  function bestWithoutJump(g) {
    const fixable = g.items.filter((f) => isFixVersion(f.fixed));
    const options = Array.from(new Set(fixable.flatMap((f) => [f.fixed, ...(f.fixOptions || [])]).map((v) => String(v).replace(/^v/, ""))))
      .filter((v) => compareVersions(v, g.version, g.ecosystem) > 0 && !isBigJump(g.version, v, g.ecosystem))
      .map((version) => {
        const closed = fixable.filter((f) => closesAdvisory(version, f, g.ecosystem));
        return { version, closes: closed.length, ...(g.kev ? { kev: g.items.every((f) => f.isKev !== true || closed.includes(f)) } : {}) };
      })
      .filter((o) => o.closes);
    return options.sort((a, b) => Number(b.kev || 0) - Number(a.kev || 0) || b.closes - a.closes || compareVersions(a.version, b.version, g.ecosystem))[0] || null;
  }

  // npm packages that ask each other for the exact same version, or stop at run time without it.
  const FAMILIES = [["Angular", /^@angular\/(animations|common|compiler|compiler-cli|core|elements|forms|language-service|localize|platform-browser|platform-browser-dynamic|platform-server|router|service-worker|upgrade)$/],
    ["React", /^react(-dom)?$/], ["Vue", /^(vue|@vue\/(compiler-core|compiler-dom|compiler-sfc|compiler-ssr|reactivity|runtime-core|runtime-dom|server-renderer|shared))$/]];
  const familyOf = (g) => (g.ecosystem === "npm" && (FAMILIES.find(([, re]) => re.test(g.package)) || [])[0]) || "";

  // One row per installed package version, built from every finding (never from the visible table page).
  function buildFixPlan(findings) {
    const groups = new Map();
    for (const f of findings.filter(isActiveFinding)) {
      const key = `${f.ecosystem}|${f.package}|${f.version}`;
      if (!groups.has(key)) {
        groups.set(key, { package: f.package, version: f.version, ecosystem: f.ecosystem, direct: f.direct, dev: f.dev, manager: f.manager, places: f.places, via: f.via,
          items: [], malicious: false, kev: false, worst: "UNKNOWN", epss: null, target: null, unresolved: 0, state: "check" });
      }
      const g = groups.get(key);
      g.items.push(f);
      if (f.isKev === true) g.kev = true;
      if (f.malicious) g.malicious = true;
      if (sevRank(f.severity) < sevRank(g.worst)) g.worst = f.severity;
      if (typeof f.epss === "number") g.epss = Math.max(g.epss || 0, f.epss);
      if (!isFixVersion(f.fixed)) g.unresolved++;
    }
    const plan = Array.from(groups.values());
    for (const g of plan) {
      const check = g.items[0].targetCheck || { versions: [], later: [] };
      g.target = jointTarget(g.items.filter((f) => isFixVersion(f.fixed)), g.ecosystem, check.later, g.version);
      // Fixed only in a test version: the final one of the same number contains the fix too.
      const final = g.target && isTestVersion(g.target, g.ecosystem) && !isTestVersion(g.version, g.ecosystem) ? g.target.match(/^\d+(\.\d+)*(?![\d.]*(a|b|c|rc)\d)/i) : null;
      if (final && g.items.filter((f) => isFixVersion(f.fixed)).every((f) => closesAdvisory(final[0], f, g.ecosystem))) { g.pre = g.target; g.target = final[0]; }
    }
    // The highest version of the family goes to all of it, when it also closes what each one has open.
    for (const g of plan) {
      const family = familyOf(g);
      if (!family || !g.target || g.pre) continue;
      const top = plan.filter((o) => o.target && !o.pre && familyOf(o) === family && o.version.split(".")[0] === g.version.split(".")[0])
        .reduce((v, o) => (compareVersions(o.target, v, g.ecosystem) > 0 ? o.target : v), g.target);
      if (g.items.filter((f) => isFixVersion(f.fixed)).every((f) => closesAdvisory(top, f, g.ecosystem))) g.target = top;
    }
    for (const g of plan) {
      const check = g.items[0].targetCheck || { versions: [], later: [] };
      g.targetState = !g.target ? null : !check.versions.includes(g.target) ? "unchecked"
        : [...check.later.map((a) => a.ranges), ...g.items.map((f) => f.affectedRanges || [])]
          .some((ranges) => ranges.some((r) => inRange(r, g.target, g.ecosystem))) ? "affected" : "clear";
      g.jump = Boolean(g.target) && isBigJump(g.version, g.target, g.ecosystem);
      g.within = g.jump ? bestWithoutJump(g) : null;
    }
    // Only what the proposed version really closes: with a published fix and outside every affected range.
    for (const g of plan) {
      g.closed = g.malicious ? g.items.map((f) => f.id) : g.target ? g.items.filter((f) => isFixVersion(f.fixed) && !(f.affectedRanges || []).some((r) => inRange(r, g.target, g.ecosystem))).map((f) => f.id) : [];
    }
    for (const g of plan) g.state = g.target ? "upgrade" : g.items.every((f) => f.fixed === FIX_NONE) ? "none" : "check";
    return plan.sort((a, b) => (b.malicious - a.malicious) || (b.kev - a.kev) || (sevRank(a.worst) - sevRank(b.worst)) || ((b.epss || 0) - (a.epss || 0))
      || (b.items.length - a.items.length) || a.package.localeCompare(b.package));
  }

  // What the reader must know before trusting the proposed versions. Empty when OSV lists nothing against them.
  function planNotes(plan, now = new Date()) {
    const names = (state) => plan.filter((g) => g.targetState === state).map((g) => `${g.package} ${g.target}`).join(", ");
    const jumps = plan.filter((g) => g.jump);
    const notes = [["planStillOpen", names("affected")], ["planUnchecked", names("unchecked")]].filter(([, l]) => l).map(([k, l]) => ut(k, { l }));
    const pre = plan.filter((g) => g.pre).map((g) => `${g.package} ${g.pre}`).join(", ");
    if (pre) notes.push(ut("planPre", { l: pre }));
    const old = supportRows(plan.filter((g) => g.target && !g.malicious).map((g) => {
      const mine = supportOf({ name: g.package, version: g.version, ecosystem: g.ecosystem }, now), to = { name: g.package, version: g.target, ecosystem: g.ecosystem };
      return mine && (supportOf(to, now) || mine).line !== mine.line ? to : {};
    }), now).filter((r) => r.next.length);
    const same = Array.from(new Set(plan.filter((g) => g.target && !g.pre && !g.malicious && familyOf(g)).map((g) => `${familyOf(g)} ${g.target}`)));
    if (same.length) notes.push(ut("planSame", { l: same.join(", ") }));
    if (old.length) notes.push(ut("planOld", { l: old.map((r) => `${r.product} ${r.line}${r.end ? ` (${dayText(r.end)})` : ""}`).join(", "),
      x: new Intl.ListFormat(currentLang, { type: "conjunction" }).format(old.map((r) => `${r.product} ${r.next[0].line}`)) }));
    if (jumps.length) notes.push([ut("planJump", { l: jumps.map(jumpText).join(", ") }), ...jumps.filter((g) => g.within).map(withinText)].join(" "));
    return notes;
  }
  const jumpText = (g) => `${g.package} ${g.version} → ${g.target}`;
  const withinText = (g) => ut("planWithin", { p: g.package, v: g.within.version, n: g.within.closes, m: g.items.length })
    + ("kev" in g.within ? ` ${ut(g.within.kev ? "withinKev" : "withinNoKev")}` : "");

  // What reaches the customer matters more than what only builds or tests it. Said only when the file says it.
  function reachLine(findings, lang = currentLang) {
    const active = findings.filter((f) => f.vexStatus !== "not_affected" && f.vexStatus !== "fixed");
    const count = (want) => active.filter((f) => f.dev === want).length;
    const ship = count(false), dev = count(true), unsaid = active.length - ship - dev;
    if (!ship && !dev) return "";
    return [[ship, "rlShip"], [dev, "rlDev"], [unsaid, "rlUnsaid"]].filter(([n]) => n).map(([n, key]) => ut(key, { n }, lang)).join(", ");
  }

  // One advisory in the table; on a phone the same cells are laid out as a card.
  function findingRow(f, idx) {
    return `
    <tr role="row" class="${isActiveFinding(f) ? "" : "is-settled"}">
      <td role="cell" translate="no"><code>${escapeHtml(f.package)}@${escapeHtml(f.version)}</code>${placesHtml(f)}</td>
      <td role="cell" translate="no"><span class="muted small">${escapeHtml(f.ecosystem)}</span></td>
      <td role="cell"><a href="https://osv.dev/vulnerability/${encodeURIComponent(f.id)}" target="_blank" rel="noopener"><code>${escapeHtml(f.cve)}</code></a></td>
      <td role="cell"><span class="sev-${escapeHtml(f.severity)}">${escapeHtml(ut(`sev${f.severity}`))}</span></td>
      <td role="cell" data-label="${escapeHtml(ut("cellFix"))}">${f.fixed === "No fix published" ? escapeHtml(ut("noFix")) : f.fixed === "Check advisory" ? escapeHtml(ut("checkAdv")) : `<code>${escapeHtml(f.fixed)}</code>`}</td>
      <td role="cell" data-label="${escapeHtml(ut("cellKev"))}">${f.isKev === true ? `<span class="tag-kev" title="${escapeHtml(ut("kevTagTitle"))}">${escapeHtml(ut("kevTag"))}</span>` : (f.isKev === false ? `<span class="tag-ok">${escapeHtml(ut("no"))}</span>` : '<span class="muted small">—</span>')}</td>
      <td role="cell">
        <select class="vex-select" data-vex-idx="${idx}" aria-label="${escapeHtml(`${ut("vexLabel")}: ${f.cve}`)}">
          <option value="under_investigation" ${f.vexStatus === "under_investigation" ? "selected" : ""}>${escapeHtml(ut("vexIn"))}</option>
          <option value="affected" ${f.vexStatus === "affected" ? "selected" : ""}>${escapeHtml(ut("vexAff"))}</option>
          <option value="not_affected" ${f.vexStatus === "not_affected" ? "selected" : ""}>${escapeHtml(ut("vexNot"))}</option>
          <option value="fixed" ${f.vexStatus === "fixed" ? "selected" : ""}>${escapeHtml(ut("vexFixed"))}</option>
        </select>
        <button type="button" class="link-btn he-open" data-decide="${idx}" aria-label="${escapeHtml(`${ut("heBtn")}: ${f.cve}`)}">${escapeHtml(ut("heBtn"))}</button>${f.vexStatus === "under_investigation" ? answersFor(f, lastScanContext && lastScanContext.answers).map((a) => `<p class="he-reason">${escapeHtml(answerSays(a))}</p>`).join("") : ""}${reasonHtml(f)}
      </td>
    </tr>`;
  }

  function filterFindings(findings, severity, query) {
    const q = String(query || "").trim().toLowerCase();
    return findings.filter((f) => (!severity || severity === "ALL" || (severity === "KEV" ? f.isKev === true : severity === "SETTLED" ? !isActiveFinding(f) : f.severity === severity))
      && (!q || [`${f.package}@${f.version}`, f.ecosystem, f.id, f.cve, f.fixed].join(" ").toLowerCase().includes(q)));
  }

  // Updates that stay in the same version line go first; big jumps follow under a comment, so nobody runs them unaware.
  // Each folder has its own list of packages, so each one gets its own commands.
  // "all" is the whole scan: a command for some packages carries the versions of the full plan and brings the rest of their family.
  function buildFixCommands(chosen, only = "all", all = chosen) {
    const id = (g) => `${g.ecosystem}|${g.package}|${g.version}`;
    const whole = new Map(buildFixPlan(all).map((g) => [id(g), g]));
    const take = new Set(chosen.map(id));
    const mates = [...whole.values()].filter((g) => take.has(id(g)) && familyOf(g) && g.target && !g.pre);
    whole.forEach((g, key) => { if (!g.pre && mates.some((m) => familyOf(m) === familyOf(g) && m.target === g.target)) take.add(key); });
    const findings = all.filter((f) => take.has(id(f)));
    const dirs = Array.from(new Set(findings.flatMap((f) => (f.places || []).map((p) => folderOf(p.file))))).sort();
    if (!dirs.some(Boolean)) return folderCommands(findings, only, whole);
    return dirs.map((dir) => {
      const here = findings.flatMap((f) => {
        const place = (f.places || []).find((p) => folderOf(p.file) === dir);
        return place ? [{ ...f, direct: place.direct, manager: place.manager }] : [];
      });
      const cmd = folderCommands(here, only, whole);
      return cmd && `# ${dir ? ut("cmdFolder", { dir }) : ut("cmdRoot")}\n${cmd}`;
    }).filter(Boolean).join("\n");
  }

  function folderCommands(findings, only, whole) {
    const plan = buildFixPlan(findings).map((g) => {
      const { target, pre, jump } = whole.get(`${g.ecosystem}|${g.package}|${g.version}`);
      return { ...g, target, pre, jump };
    }).filter((g) => g.target && !g.pre && !g.malicious);
    const name = (g) => `${g.ecosystem}|${g.package}`;
    const jumping = new Set(plan.filter((g) => g.jump).map(name));
    const isOverride = (g) => g.ecosystem === "npm" && g.direct === false;
    const groups = {
      safe: plan.filter((g) => !isOverride(g) && !jumping.has(name(g))),
      overrides: plan.filter((g) => isOverride(g) && (only === "all" || !g.jump)),
      jump: only === "all" ? plan.filter((g) => !isOverride(g) && jumping.has(name(g))) : [],
    };
    const warn = (list) => { const l = Array.from(new Set(list.filter((g) => g.jump).map((g) => g.package))); return l.length ? [`# ${ut("cmdJump", { l: l.join(", ") })}`] : []; };
    return [groups.safe, groups.overrides, groups.jump].filter((l) => l.length).flatMap((l) => [...warn(l), commandsFor(l)]).join("\n");
  }

  function commandsFor(plan) {
    const byEco = {};
    // Keep the HIGHEST fixed version per package: the upgrade must satisfy every advisory, not just the last one listed.
    const put = (bucket, name, v) => {
      const m = byEco[bucket] || (byEco[bucket] = new Map());
      if (!m.has(name) || compareVersions(v, m.get(name), bucket) > 0) m.set(name, v);
    };
    for (const g of plan) {
      if (g.ecosystem !== "npm") put(g.ecosystem, g.package, g.target);
      else if (g.direct === false) put(`override:${g.manager || "npm"}`, `${g.package}@${g.version}`, g.target);
      else put(`install:${g.manager || "npm"}`, g.package, g.target);
    }
    const list = (eco) => Array.from((byEco[eco] || new Map()).entries());
    const cmds = [];
    const oneLine = (eco, prefix, fmt) => { const l = list(eco); if (l.length) cmds.push(prefix + l.map(fmt).join(" ")); };
    const at = ([p, v]) => `${p}@${v}`;
    oneLine("install:npm", "npm install ", at);
    oneLine("install:pnpm", "pnpm add ", at);
    oneLine("install:yarn", "yarn upgrade ", at);
    oneLine("install:yarn-berry", "yarn up ", at);
    oneLine("install:bun", "bun add ", at);
    oneLine("install:deno", "deno add ", ([p, v]) => `npm:${p}@${v}`);
    oneLine("PyPI", "pip install ", ([p, v]) => `"${p}>=${v}"`);
    oneLine("Go", "go get ", ([p, v]) => `${p}@v${v}`);
    list("crates.io").forEach(([p, v]) => cmds.push(`cargo update -p ${p} --precise ${v}`));
    oneLine("Packagist", "composer require ", ([p, v]) => `"${p}:^${v}"`);
    oneLine("RubyGems", "bundle update ", ([p]) => p);
    list("NuGet").forEach(([p, v]) => cmds.push(`dotnet add package ${p} --version ${v}`));
    oneLine("Pub", "dart pub upgrade ", ([p]) => p);
    oneLine("Hex", "mix deps.update ", ([p]) => p);
    const forR = list("CRAN").filter(([p, v]) => /^[A-Za-z][\w.]*$/.test(p) && /^[\w.-]+$/.test(v));
    if (forR.length) cmds.push(`Rscript -e "renv::install(c(${forR.map(([p, v]) => `'${p}@${v}'`).join(", ")})); renv::snapshot(prompt = FALSE)"`);
    // Installing a transitive package would only add a second copy; overrides replace the vulnerable one in place.
    const overrides = (mgr) => `"overrides": {\n${list(`override:${mgr}`).map(([p, v]) => `  "${p}": "${v}"`).join(",\n")}\n}`;
    if (list("override:npm").length) cmds.push(`# ${ut("cmdOverride", { c: "npm install" })}\n${overrides("npm")}`);
    if (list("override:bun").length) cmds.push(`# ${ut("cmdOverride", { c: "bun install" })}\n${overrides("bun")}`);
    if (list("override:pnpm").length) cmds.push(`# ${ut("cmdOverride", { c: "pnpm install" })}\n"pnpm": { ${overrides("pnpm")} }`);
    return cmds.join("\n");
  }

  const readableTime = (v) => String(v ?? "").replace(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}).*$/, "$1 $2 UTC");

  const PLAN_TEXT = {
    en: {"title": "Dependency fix plan", "sum": "Scanned {at}. Dependencies: {d}. Active advisories: {a}. Packages to fix: {p}. Evaluation: {st}.", "warn": "This evaluation is not complete. Packages missing from this list are not proven safe.", "head": ["Package", "Installed", "Upgrade to", "Worst severity", "CISA KEV", "EPSS", "Relation", "Advisories"], "yes": "yes", "no": "no", "direct": "direct", "trans": "transitive", "none": "No fix published", "check": "Check advisory", "foot": "Sources: OSV.dev, CISA KEV, FIRST EPSS. Re-scan after upgrading. This is not a statement of CRA compliance.", "st": {"complete": "complete", "partial": "partial", "failed": "failed", "omitted_offline": "omitted (offline)", "unknown": "unknown"}, "sev": {"CRITICAL": "CRITICAL", "HIGH": "HIGH", "MEDIUM": "MEDIUM", "LOW": "LOW", "UNKNOWN": "UNKNOWN"}},
    es: {"title": "Plan de corrección de dependencias", "sum": "Escaneado {at}. Dependencias: {d}. Avisos activos: {a}. Paquetes por corregir: {p}. Evaluación: {st}.", "warn": "Esta evaluación no está completa. Que un paquete no aparezca en la lista no demuestra que sea seguro.", "head": ["Paquete", "Instalada", "Actualizar a", "Gravedad máxima", "CISA KEV", "EPSS", "Relación", "Avisos"], "yes": "sí", "no": "no", "direct": "directa", "trans": "transitiva", "none": "Sin corrección publicada", "check": "Consulta el aviso", "foot": "Fuentes: OSV.dev, CISA KEV, FIRST EPSS. Vuelve a escanear después de actualizar. Esto no es una declaración de cumplimiento del CRA.", "st": {"complete": "completa", "partial": "parcial", "failed": "fallida", "omitted_offline": "omitida (sin conexión)", "unknown": "desconocida"}, "sev": {"CRITICAL": "CRÍTICA", "HIGH": "ALTA", "MEDIUM": "MEDIA", "LOW": "BAJA", "UNKNOWN": "SIN CLASIFICAR"}},
    de: {"title": "Behebungsplan für Abhängigkeiten", "sum": "Gescannt {at}. Abhängigkeiten: {d}. Aktive Meldungen: {a}. Zu behebende Pakete: {p}. Prüfung: {st}.", "warn": "Diese Prüfung ist nicht vollständig. Fehlt ein Paket in dieser Liste, ist es damit nicht nachweislich sicher.", "head": ["Paket", "Installiert", "Aktualisieren auf", "Höchster Schweregrad", "CISA KEV", "EPSS", "Beziehung", "Meldungen"], "yes": "ja", "no": "nein", "direct": "direkt", "trans": "transitiv", "none": "Keine Korrektur veröffentlicht", "check": "Meldung prüfen", "foot": "Quellen: OSV.dev, CISA KEV, FIRST EPSS. Nach der Aktualisierung erneut scannen. Dies ist keine Erklärung zur CRA-Konformität.", "st": {"complete": "vollständig", "partial": "teilweise", "failed": "fehlgeschlagen", "omitted_offline": "ausgelassen (offline)", "unknown": "unbekannt"}, "sev": {"CRITICAL": "KRITISCH", "HIGH": "HOCH", "MEDIUM": "MITTEL", "LOW": "NIEDRIG", "UNKNOWN": "NICHT EINGESTUFT"}},
    fr: {"title": "Plan de correction des dépendances", "sum": "Analysé le {at}. Dépendances : {d}. Avis actifs : {a}. Paquets à corriger : {p}. Évaluation : {st}.", "warn": "Cette évaluation n'est pas complète. L'absence d'un paquet dans cette liste ne prouve pas qu'il est sûr.", "head": ["Paquet", "Installée", "Passer à", "Gravité maximale", "CISA KEV", "EPSS", "Relation", "Avis"], "yes": "oui", "no": "non", "direct": "directe", "trans": "transitive", "none": "Aucun correctif publié", "check": "Consulter l'avis", "foot": "Sources : OSV.dev, CISA KEV, FIRST EPSS. Relancez l'analyse après la mise à jour. Ceci n'est pas une déclaration de conformité au CRA.", "st": {"complete": "complète", "partial": "partielle", "failed": "échouée", "omitted_offline": "omise (hors ligne)", "unknown": "inconnue"}, "sev": {"CRITICAL": "CRITIQUE", "HIGH": "ÉLEVÉE", "MEDIUM": "MOYENNE", "LOW": "FAIBLE", "UNKNOWN": "NON CLASSÉE"}},
    it: {"title": "Piano di correzione delle dipendenze", "sum": "Scansione {at}. Dipendenze: {d}. Avvisi attivi: {a}. Pacchetti da correggere: {p}. Valutazione: {st}.", "warn": "Questa valutazione non è completa. L'assenza di un pacchetto da questo elenco non ne dimostra la sicurezza.", "head": ["Pacchetto", "Installata", "Aggiorna a", "Gravità massima", "CISA KEV", "EPSS", "Relazione", "Avvisi"], "yes": "sì", "no": "no", "direct": "diretta", "trans": "transitiva", "none": "Nessuna correzione pubblicata", "check": "Consulta l'avviso", "foot": "Fonti: OSV.dev, CISA KEV, FIRST EPSS. Ripeti la scansione dopo l'aggiornamento. Questa non è una dichiarazione di conformità al CRA.", "st": {"complete": "completa", "partial": "parziale", "failed": "fallita", "omitted_offline": "omessa (offline)", "unknown": "sconosciuta"}, "sev": {"CRITICAL": "CRITICA", "HIGH": "ALTA", "MEDIUM": "MEDIA", "LOW": "BASSA", "UNKNOWN": "NON CLASSIFICATA"}},
    nl: {"title": "Herstelplan voor afhankelijkheden", "sum": "Gescand {at}. Afhankelijkheden: {d}. Actieve meldingen: {a}. Te herstellen pakketten: {p}. Evaluatie: {st}.", "warn": "Deze evaluatie is niet volledig. Dat een pakket niet in deze lijst staat, bewijst niet dat het veilig is.", "head": ["Pakket", "Geïnstalleerd", "Upgrade naar", "Hoogste ernst", "CISA KEV", "EPSS", "Relatie", "Meldingen"], "yes": "ja", "no": "nee", "direct": "direct", "trans": "transitief", "none": "Geen oplossing gepubliceerd", "check": "Raadpleeg de melding", "foot": "Bronnen: OSV.dev, CISA KEV, FIRST EPSS. Scan opnieuw na het upgraden. Dit is geen verklaring van CRA-conformiteit.", "st": {"complete": "volledig", "partial": "gedeeltelijk", "failed": "mislukt", "omitted_offline": "overgeslagen (offline)", "unknown": "onbekend"}, "sev": {"CRITICAL": "KRITIEK", "HIGH": "HOOG", "MEDIUM": "GEMIDDELD", "LOW": "LAAG", "UNKNOWN": "NIET INGEDEELD"}},
  };

  function buildPlanMarkdown(c) {
    const t = PLAN_TEXT[currentLang] || PLAN_TEXT.en;
    const cell = (v) => String(v ?? "").replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ");
    const plan = buildFixPlan(c.findings);
    const status = (c.evaluation && c.evaluation.overallStatus) || "unknown";
    const placed = plan.some((g) => g.places);
    const rows = plan.map((g) => `| ${[g.package, g.version, (g.malicious ? ut("fixRemove") : "") || g.target || (g.state === "none" ? t.none : t.check), t.sev[g.worst] || g.worst, g.kev ? t.yes : t.no,
      g.epss === null ? "-" : `${(g.epss * 100).toFixed(1)}%`, [g.direct === undefined ? "" : g.direct ? t.direct : t.trans, g.dev === true ? ut("planDev") : ""].filter(Boolean).join(", ") || "-",
      g.items.map((f) => f.cve).join(", "), ...(placed ? [(g.places || []).map((p) => p.file).join(", ")] : [])].map(cell).join(" | ")} |`);
    const cmd = buildFixCommands(c.findings);
    const codeList = plan.map((g) => [g, codeLine(c, g)]).filter(([, said]) => said).map(([g, said]) => `- \`${cell(g.package).replace(/`/g, "")}\`${currentLang === "fr" ? "\u00a0" : ""}: ${cell(said)}`);
    return [
      `# ${t.title}${currentLang === "fr" ? "\u00a0" : ""}: ${cell(c.filename)}`, "",
      t.sum.replace(/\{(\w+)\}/g, (_, k) => ({ at: cell(readableTime(c.scannedAt)), d: c.deps.length, a: plan.reduce((n, g) => n + g.items.length, 0), p: plan.length, st: t.st[status] || status })[k]),
      ...(status === "complete" ? [] : ["", `**${t.warn}**`]), "",
      `| ${[...t.head, ...(placed ? [ut("foundIn")] : [])].join(" | ")} |`, `|${"---|".repeat(t.head.length + (placed ? 1 : 0))}`, ...rows, "",
      ...planNotes(plan).flatMap((n) => [cell(n), ""]),
      ...(c.codeUse ? [codeSummary(c), "", ...codeList, ...(codeList.length ? [""] : [])] : []),
      ...(cmd ? ["```", cmd, "```", ""] : []),
      t.foot, "",
    ].join("\n");
  }

  // How long ago a public advisory came out. An unusable or future date says nothing.
  function sinceText(date, now, lang) {
    const at = typeof date === "string" && /^\d{4}-\d{2}-\d{2}/.test(date) ? Date.parse(date.slice(0, 10)) : NaN;
    const days = Math.floor((now - at) / 86400000);
    if (!(days >= 0)) return "";
    const say = (n, unit, numeric) => new Intl.RelativeTimeFormat(lang, { numeric }).format(-n, unit);
    if (days < 60) return say(days, "day", "auto");
    return days < 730 ? say(Math.round(days / 30.44), "month", "always") : say(Math.floor(days / 365.25), "year", "always");
  }

  function publishedAgo(date, now = Date.now(), lang = currentLang) {
    const ago = sinceText(date, now, lang);
    return ago && ut("pubAgo", { ago }, lang).replace(/^./, (c) => c.toUpperCase());
  }

  function oldestLine(findings, now = Date.now(), lang = currentLang) {
    const first = findings.filter((f) => isActiveFinding(f) && sinceText(f.published, now, lang)).sort((a, b) => a.published.localeCompare(b.published))[0];
    return first ? ut("pubOldest", { p: first.package, ago: sinceText(first.published, now, lang) }, lang) : "";
  }

  // One fix as Markdown, ready for an issue tracker. Names go between backticks so "@scope/name" never mentions a person.
  // The project's own code, read only when asked and only on this device: which affected packages does it import?
  // It is a hint for the person who decides. It changes no order, score or decision.
  const MAX_CODE = 5000, MAX_CODE_KB = 1024;
  const CODE_LANGS = { npm: /\.([cm]?[jt]sx?|vue|svelte|astro|css|s[ac]ss|less)$/i, PyPI: /\.(pyw?|ipynb)$/i, Go: /\.go$/i, "crates.io": /\.rs$/i };
  const codeLang = (name) => Object.keys(CODE_LANGS).find((k) => CODE_LANGS[k].test(name));
  const PY_IMPORTS = {
    pyyaml: "yaml", pillow: "PIL", beautifulsoup4: "bs4", "scikit-learn": "sklearn", "scikit-image": "skimage", "python-dateutil": "dateutil", "opencv-python": "cv2",
    "opencv-python-headless": "cv2", "opencv-contrib-python": "cv2", "python-dotenv": "dotenv", "python-jose": "jose", pyjwt: "jwt", pycryptodome: "Crypto", pycryptodomex: "Cryptodome", pycrypto: "Crypto",
    pyopenssl: "OpenSSL", "psycopg2-binary": "psycopg2", mysqlclient: "MySQLdb", "mysql-connector-python": "mysql", pymysql: "pymysql", "python-multipart": "multipart python_multipart",
    protobuf: "google.protobuf", grpcio: "grpc", attrs: "attr attrs", setuptools: "setuptools pkg_resources", djangorestframework: "rest_framework", "django-cors-headers": "corsheaders",
    "django-filter": "django_filters", "django-debug-toolbar": "debug_toolbar", gitpython: "git", "python-magic": "magic", pyserial: "serial", pyzmq: "zmq", "ruamel.yaml": "ruamel.yaml", "msgpack-python": "msgpack",
    dnspython: "dns", "websocket-client": "websocket", "python-socketio": "socketio", "python-engineio": "engineio", pynacl: "nacl", markdown: "markdown", faiss: "faiss", "faiss-cpu": "faiss", pymupdf: "fitz pymupdf",
    pypdf2: "PyPDF2", "pdfminer.six": "pdfminer", "python-docx": "docx", "python-pptx": "pptx", biopython: "Bio", "discord.py": "discord", "python-telegram-bot": "telegram", "paho-mqtt": "paho", "async-timeout": "async_timeout",
    "ipython": "IPython", "tensorflow-cpu": "tensorflow", "tensorflow-gpu": "tensorflow", "pytorch-lightning": "pytorch_lightning", "python-ldap": "ldap", "python-json-logger": "pythonjsonlogger", "webob": "webob", "pywin32": "win32api win32con win32com pythoncom",
  };
  const pyKey = (name) => String(name).toLowerCase().replace(/[-_.]+/g, "-");
  const PY_MODULES = Object.fromEntries(Object.entries(PY_IMPORTS).map(([k, v]) => [pyKey(k), v.toLowerCase().split(" ")]));

  // Every name one code file imports, in the shape its language writes it.
  function importsIn(name, text) {
    const lang = codeLang(name), found = new Set(), src = String(text || "");
    const each = (re, body, take) => { for (let m; (m = re.exec(body));) take(m); };
    if (lang === "npm") {
      const code = src.replace(/^[ \t]*(\/\/|\*(?=\s)|\/\*(?!.*\*\/\s*\S)).*$/gm, "");
      each(/\b(?:from|import|require|resolve)\s*(?:\(\s*)?(?:\/\*.*?\*\/\s*)?(?:url\(\s*)?(["'`])([^"'`\n]+)\1/g, code, (m) => {
        const parts = m[2].replace(/^.*node_modules\//, "").replace(/^(~|npm:)/, "").split("/");
        const pkg = parts[0].startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
        found.add(pkg.replace(/^(.+)@[^@]*$/, "$1"));
      });
    } else if (lang === "PyPI") {
      each(/(?:^|[;:"])[ \t]*import[ \t]+([^\n#;]+)/gm, src, (m) => m[1].split(",").forEach((x) => found.add(x.trim().split(/[\s"\\]/)[0].toLowerCase())));
      each(/(?:^|[;:"])[ \t]*from[ \t]+([\w.]+)[ \t]+import[ \t]+(\([^)]*\)|[^\n#;]+)/gm, src, (m) => {
        found.add(m[1].toLowerCase());
        m[2].replace(/[()]/g, "").split(",").forEach((x) => found.add(`${m[1]}.${x.trim().split(/[\s"\\]/)[0]}`.toLowerCase()));
      });
      each(/\bimport_module\(\s*["']([\w.]+)["']/g, src, (m) => found.add(m[1].toLowerCase()));
    } else if (lang === "Go") {
      const code = src.replace(/^[ \t]*\/\/.*$/gm, "");
      each(/^[ \t]*import\s*(\([\s\S]*?\)|[\w.]*[ \t]*["`][^"`\n]+["`])/gm, code, (m) => each(/["`]([^"`\n]+)["`]/g, m[1], (p) => found.add(p[1])));
    } else if (lang === "crates.io") {
      const code = src.replace(/^[ \t]*\/\/.*$/gm, "");
      each(/(?:^|[^\w:])(?:::)?([A-Za-z_]\w*)\s*::/g, code, (m) => found.add(m[1]));
      each(/\b(?:extern\s+crate|use)\s+(?:::)?([A-Za-z_]\w*)\s*(?:;|as\b)/g, code, (m) => found.add(m[1]));
    }
    return { lang, names: Array.from(found) };
  }

  const importNames = (eco, pkg) => (eco === "PyPI" ? PY_MODULES[pyKey(pkg)] || [pyKey(pkg).replace(/-/g, "_"), pyKey(pkg).replace(/-/g, ".")] : [eco === "crates.io" ? pkg.replace(/-/g, "_") : pkg]);
  function importsPackage(eco, pkg, { lang, names }) {
    if (lang !== eco) return false;
    const wanted = importNames(eco, pkg);
    if (eco === "PyPI") return names.some((n) => wanted.some((w) => n === w || n.startsWith(`${w}.`)));
    // In Go a "/v2" folder is another module with its own version.
    if (eco === "Go") return names.some((n) => n === pkg || (n.startsWith(`${pkg}/`) && !/^v\d+(\/|$)/.test(n.slice(pkg.length + 1))));
    return names.includes(wanted[0]);
  }

  // Type descriptions and Go's own library are never imported under their package name.
  const canLookFor = (x) => Boolean(CODE_LANGS[x.ecosystem]) && !/^@types\/|^types-|-stubs$|^(stdlib|toolchain)$/.test(x.package);
  const openPackages = (c) => buildFixPlan(c.findings || []).filter(canLookFor);
  const canReadCode = (c) => Boolean(c) && !c.isDemo && openPackages(c).some((g) => g.direct !== false || parentsOf(g).length > 0);
  // The packages of your own list that bring this one in.
  const parentsOf = (g) => (g.direct !== true && g.via ? g.via.from.map((x) => String(x).replace(/(.)@[^@]*$/, "$1")).filter((name) => canLookFor({ ecosystem: g.ecosystem, package: name })) : []);

  async function readCode(c) {
    const langs = new Set(openPackages(c).map((g) => g.ecosystem)), files = [];
    const all = (c.code || []).filter((f) => langs.has(codeLang(f.name)));
    let skipped = 0;
    const one = async (item) => {
      try {
        const f = await item.file();
        if (f.size > MAX_CODE_KB * 1024) { skipped += 1; return; }
        files.push({ name: item.name, ...importsIn(item.name, await f.text()) });
      } catch (_) { skipped += 1; }
    };
    for (let i = 0; i < Math.min(all.length, MAX_CODE); i += 24) await Promise.all(all.slice(i, Math.min(i + 24, MAX_CODE)).map(one));
    files.sort((a, b) => (a.name < b.name ? -1 : 1));
    c.codeUse = { files, skipped, big: Boolean(c.codeBig) || all.length > MAX_CODE };
  }

  // null: nothing can be said. No files: a package of your own list that no file was seen to import.
  function codeUse(c, g) {
    if (!c || !c.codeUse || !canLookFor(g)) return null;
    const seen = (pkg) => c.codeUse.files.filter((f) => importsPackage(g.ecosystem, pkg, f)).map((f) => f.name);
    const files = seen(g.package);
    if (!files.length) for (const by of parentsOf(g)) { const l = seen(by); if (l.length) return { files: l, by }; }
    return files.length || (g.direct === true && c.codeUse.files.some((f) => f.lang === g.ecosystem)) ? { files } : null;
  }
  function codeLine(c, g) {
    const use = codeUse(c, g);
    if (!use) return "";
    if (use.files.length) return ut(use.by ? "cuVia" : "cuYes", { p: use.by || "", n: use.files.length, l: use.files.slice(0, 3).join(", ") + (use.files.length > 3 ? "…" : "") });
    const doubt = g.ecosystem === "PyPI" && !PY_MODULES[pyKey(g.package)];
    return `${ut("cuNo", { n: c.codeUse.files.filter((f) => f.lang === g.ecosystem).length })}${doubt ? ` ${ut("cuNoPy")}` : ""}`;
  }
  // Only numbers: this is what a saved product keeps. File names stay in the open scan.
  function codeCounts(c) {
    if (!c || !c.codeUse) return null;
    const { files, skipped, big } = c.codeUse, list = openPackages(c);
    return { files: files.length, used: list.filter((g) => files.some((f) => importsPackage(g.ecosystem, g.package, f))).length, total: list.length, through: list.filter((g) => codeUse(c, g)?.by).length, skipped, big: Boolean(big) };
  }
  function codeText(k, lang = currentLang) {
    return [
      k.files ? ut("cuSum", { n: k.files, u: k.used, t: k.total }, lang) : k.skipped ? "" : ut("cuNone", {}, lang),
      k.through ? ut("cuSumVia", { m: k.through }, lang) : "", k.skipped ? ut("cuSkip", { m: k.skipped }, lang) : "", k.big ? ut("cuBig", {}, lang) : "",
    ].filter(Boolean).join(" ");
  }
  const codeSummary = (c, lang) => codeText(codeCounts(c), lang);
  const codeReport = (k, lang) => k && k.total ? `${codeText(k, lang)} ${ut("cuCare", {}, lang)}` : "";

  function taskText(g, c) {
    const t = PLAN_TEXT[currentLang] || PLAN_TEXT.en;
    const line = (v) => String(v ?? "").replace(/`/g, "").replace(/\s+/g, " ").trim(), code = (v) => `\`${line(v)}\``;
    const update = !g.malicious && Boolean(g.target);
    const title = ut(g.malicious ? "tkRemove" : update ? "tkUp" : "tkReview", { p: code(g.package), v: line(g.version), t: line(g.target) });
    const open = update ? g.items.filter((f) => !g.closed.includes(f.id)) : [];
    const cmd = update ? buildFixCommands(g.items, "all", c.findings || g.items) : "";
    const status = (c.evaluation && c.evaluation.overallStatus) || "unknown";
    const advisory = (f) => `- ${[t.sev[f.severity] || line(f.severity), line(f.cve || f.id), /^\d{4}-\d{2}-\d{2}/.test(f.published || "") ? ut("pubAgo", { ago: f.published }).toLowerCase() : ""].filter(Boolean).join(", ")}: https://osv.dev/vulnerability/${encodeURIComponent(f.id)}`;
    const facts = [
      ut("tkFor", { p: code(c.productName || c.filename) }),
      g.via ? ut("tkPath", { l: code([...g.via.path, `${g.package}@${g.version}`].join(" > ")) }) : "",
      update && g.via ? ut("tkFirst", { p: code(g.via.path[0].replace(/@[^@]*$/, "")) }) : "",
      (g.places || []).length ? `${ut("foundIn")}${currentLang === "fr" ? "\u00a0" : ""}: ${g.places.map((p) => code(p.file)).join(", ")}` : "",
      g.dev === true ? ut("tkDev") : "",
      codeLine(c, g),
    ].filter(Boolean);
    return [
      `# ${title}`, "", ...facts.flatMap((f) => [f, ""]),
      ...(g.kev ? [`**${ut("tkKev")}**`, ""] : []),
      `## ${ut("tkAdv")}`, "", ...g.items.map(advisory), "",
      ...(open.length ? [ut("tkOpen", { l: open.map((f) => line(f.cve || f.id)).join(", ") }), ""] : []),
      ...(update ? planNotes([{ ...g, jump: false }]).flatMap((n) => [n, ""]) : []),
      ...(update && g.jump ? [ut("tkJump"), ""] : []),
      ...(cmd ? ["```", cmd, "```", ""] : []),
      ...[g.malicious ? "tkDoRemove" : update ? "tkDoUp" : "tkDoReview", "tkDoTest", "tkDoScan"].map((k) => `- [ ] ${ut(k)}`), "",
      ...(status === "complete" ? [] : [t.warn, ""]),
      ut("tkFoot", { at: line(readableTime(c.scannedAt)) }), "",
    ].join("\n");
  }

  // Draft for the customers of the product: only what the scan knows, the rest in brackets.
  // It names the public advisories, not the component or its version.
  function noticeForCustomers(g, c) {
    const t = PLAN_TEXT[currentLang] || PLAN_TEXT.en;
    const line = (v) => String(v ?? "").replace(/\s+/g, " ").trim(), id = (f) => line(f.cve || f.id);
    const p = line(c.productName) || ut("cnProduct"), exploited = g.items.filter((f) => f.isKev === true);
    const items = [...exploited, ...g.items.filter((f) => f.isKev !== true)];
    return [
      ...(g.dev === true ? [ut("cnDev"), ""] : []),
      ut("cnTitle", { p }), "", ut("cnVers", { v: line(c.productVersion) ? `${line(c.productVersion)} ${ut("cnVersMore")}` : ut("cnVersAsk") }), "",
      ut("cnWhatH"), ...(g.malicious ? [ut("cnBad")] : []), ut("cnWhat"), "",
      ut("cnSevH"), ut("cnSev"), ...items.map((f) => `- ${id(f)}, ${line(t.sev[f.severity] || f.severity).toLowerCase()}`),
      ...(exploited.length ? [ut("cnKev", { l: exploited.map(id).join(", ") })] : []), "",
      ut("cnDoH"), ut(g.target && !g.malicious ? "cnUp" : "cnWait", { p }), "",
      ut("cnAskH"), ut("cnAsk"), "", ut("cnSign"), "",
    ].join("\n");
  }

  // For whoever maintains a package: only the advisories that no published version closes.
  function questionsForMaintainer(g) {
    const open = g.malicious ? [] : g.items.filter((f) => !(g.target && g.closed.includes(f.id)));
    if (!open.length) return "";
    const line = (v) => String(v ?? "").replace(/\s+/g, " ").trim(), id = (f) => line(f.cve || f.id);
    const t = PLAN_TEXT[currentLang] || PLAN_TEXT.en, who = { p: line(g.package), v: line(g.version) };
    const exploited = open.filter((f) => f.isKev === true);
    return [
      ut("mqTitle", who), "", ut("mqHi", who),
      ...open.map((f) => `- ${id(f)}, ${line(t.sev[f.severity] || f.severity).toLowerCase()}, https://osv.dev/vulnerability/${encodeURIComponent(f.id)}`),
      ...(exploited.length ? [ut("mqKev", { l: exploited.map(id).join(", ") })] : []), "", ut("mqAsk"), "",
    ].join("\n");
  }

  // CVSS v3.0/3.1 base score, from the formula in the FIRST specification.
  function cvss3BaseScore(vector) {
    if (!/^CVSS:3\.[01]\//.test(vector)) return null;
    const m = Object.fromEntries(vector.split("/").slice(1).map((p) => p.split(":")));
    const changed = m.S === "C";
    const cia = { H: 0.56, L: 0.22, N: 0 };
    const w = [
      { N: 0.85, A: 0.62, L: 0.55, P: 0.2 }[m.AV], { L: 0.77, H: 0.44 }[m.AC],
      (changed ? { N: 0.85, L: 0.68, H: 0.5 } : { N: 0.85, L: 0.62, H: 0.27 })[m.PR], { N: 0.85, R: 0.62 }[m.UI], cia[m.C], cia[m.I], cia[m.A],
    ];
    if (w.includes(undefined)) return null;
    const iss = 1 - (1 - w[4]) * (1 - w[5]) * (1 - w[6]);
    const impact = changed ? 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15) : 6.42 * iss;
    if (impact <= 0) return 0;
    const raw = Math.min((changed ? 1.08 : 1) * (impact + 8.22 * w[0] * w[1] * w[2] * w[3]), 10);
    const n = Math.round(raw * 100000);
    return n % 10000 === 0 ? n / 100000 : (Math.floor(n / 10000) + 1) / 10;
  }

  function classifySeverity(vulnObj) {
    const dbSev = (vulnObj?.database_specific?.severity || "").toUpperCase();
    if (["CRITICAL", "HIGH", "MODERATE", "MEDIUM", "LOW"].includes(dbSev)) {
      return dbSev === "MODERATE" ? "MEDIUM" : dbSev;
    }
    if (Array.isArray(vulnObj?.severity)) {
      for (const s of vulnObj.severity) {
        const text = String(s?.score || "");
        const num = cvss3BaseScore(text) ?? parseFloat(text);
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

  // Published on purpose to harm: OSV says so with a MAL- identifier, GitHub with CWE-506 (embedded malicious code).
  function isMalicious(id, obj) {
    const cwes = (obj && obj.database_specific && obj.database_specific.cwe_ids) || [];
    return [id, ...((obj && obj.aliases) || [])].some((x) => /^MAL-/.test(String(x))) || (Array.isArray(cwes) && cwes.includes("CWE-506"));
  }

  // Returns the fix for the release line that contains the installed version. "No fix published" only when that
  // line has no fixed event; "Check advisory" when the advisory cannot be matched to the installed version.
  // Lowest published version above the installed one that no range of the advisory still marks as affected.
  // It may belong to a later major version when the installed branch gets no patch of its own.
  function extractFixedVersion(vulnObj, pkgName, installed, ecosystem) {
    return readFixData(vulnObj, pkgName, installed, ecosystem).fixed;
  }

  const inRange = (r, v, ecosystem) => orderVersions(v, r.from, ecosystem) >= 0
    && (r.to === undefined || orderVersions(v, r.to, ecosystem) < (r.closed ? 1 : 0));
  // OSV writes "0" for "since the first version", which sorts before everything else.
  const orderVersions = (a, b, ecosystem) => (a === b ? 0 : a === "0" ? -1 : b === "0" ? 1 : compareVersions(a, b, ecosystem));

  // { fixed, options, ranges }: best fix for this advisory alone, every fixed version it accepts, and what it affects.
  const repoKey = (url) => String(url || "").toLowerCase().replace(/\/+$/, "").replace(/\.git$/, "");
  // Advisories about a repository count in commits; the versions, when there are any, come next to them.
  function repoRanges(ranges, repo) {
    const own = ranges.filter((r) => r.type === "GIT" && repoKey(r.repo) === repo);
    if (!own.length) return [];
    const told = own.flatMap((r) => objects(r.database_specific && r.database_specific.extracted_events).map((e) => e.range));
    return [...ranges.filter((r) => r.type !== "GIT").map((r) => r.events), ...told].filter(Array.isArray)
      .map((events) => objects(events).map((ev) => Object.fromEntries(Object.entries(ev).map(([k, v]) => [k, String(v).replace(/^v(?=\d)/i, "").replace(/-NA$/, "")]))))
      .filter((events) => events.every((ev) => Object.values(ev).every((v) => /^\d[\w.+-]*$/.test(v) && !/^[0-9a-f]{12,40}$/i.test(v))));
  }

  function readFixData(vulnObj, pkgName, installed, ecosystem) {
    // PyPI treats "Flask_Security", "flask.security" and "flask-security" as the same project (PEP 503).
    const canonical = (n) => (ecosystem === "PyPI" ? String(n).replace(/[-_.]+/g, "-") : String(n)).toLowerCase();
    const cmp = (a, b) => orderVersions(a, b, ecosystem);
    const affected = []; // { from, to, closed }: "closed" when "to" itself is affected; no "to" = still affected
    const fixes = [];
    const repo = /^https:/.test(pkgName) ? repoKey(pkgName) : "";
    for (const aff of (vulnObj?.affected || [])) {
      const pkg = aff?.package || {};
      if (pkg.name && canonical(pkg.name) !== canonical(pkgName)) continue;
      if (!repo && pkg.ecosystem && ecosystem && (isLinuxEcosystem(ecosystem) ? pkg.ecosystem.replace(/:LTS$/, "") : pkg.ecosystem.split(":")[0]) !== ecosystem) continue;
      const ranges = aff.ranges || [];
      for (const events of repo ? repoRanges(ranges, repo) : ranges.filter((r) => r.type !== "GIT").map((r) => r.events || [])) {
        const points = [];
        for (const ev of events) {
          for (const kind of ["introduced", "fixed", "last_affected"]) if (ev[kind] !== undefined) points.push({ kind, v: String(ev[kind]) });
        }
        points.sort((a, b) => cmp(a.v, b.v));
        let open = null;
        for (const pt of points) {
          if (pt.kind === "fixed") fixes.push(pt.v);
          if (pt.kind === "introduced") open = open || { from: pt.v };
          else if (open) { affected.push({ ...open, to: pt.v, closed: pt.kind === "last_affected" }); open = null; }
        }
        if (open) affected.push(open);
      }
    }
    if (!affected.some((r) => inRange(r, installed, ecosystem))) return { fixed: FIX_UNKNOWN, options: [], ranges: [] };
    const usable = fixes.filter((v) => cmp(v, installed) > 0 && !affected.some((r) => inRange(r, v, ecosystem)));
    const stable = usable.filter((v) => !isTestVersion(v, ecosystem));
    // Guava publishes every version twice; OSV often names only the Android one.
    const flavour = canonical(pkgName) === "com.google.guava:guava" ? (v) => v.replace(/-(jre|android)$/, /-android$/.test(installed) ? "-android" : "-jre") : (v) => v;
    const pool = Array.from(new Set((stable.length ? stable : usable).map(flavour)));
    return { fixed: pool.length ? pool.reduce((best, v) => (cmp(v, best) < 0 ? v : best)) : repo ? FIX_UNKNOWN : FIX_NONE, options: pool, ranges: affected };
  }

  // Several databases publish the same vulnerability (GHSA, PYSEC, RUSTSEC, GO...). Keep one row per vulnerability,
  // and leave out bulletins that only group CVEs already listed for the package.
  function mergeAliasedFindings(findings) {
    const byPackage = new Map();
    for (const f of findings) {
      const key = `${f.ecosystem}|${f.package}|${f.version}`;
      if (!byPackage.has(key)) byPackage.set(key, []);
      const groups = byPackage.get(key);
      const ids = new Set([f.id, f.cve, ...(f.aliases || [])].filter(Boolean));
      const same = groups.filter((g) => Array.from(ids).some((id) => g.ids.has(id)));
      const target = same[0] || { ids: new Set(), items: [] };
      if (!same.length) groups.push(target);
      for (const g of same.slice(1)) {
        g.ids.forEach((id) => target.ids.add(id));
        target.items.push(...g.items);
        groups.splice(groups.indexOf(g), 1);
      }
      ids.forEach((id) => target.ids.add(id));
      target.items.push(f);
    }
    const out = [];
    for (const groups of byPackage.values()) {
      for (const { ids, items } of groups) {
        const isBulletin = (f) => (f.upstream || []).length > 1 && f.upstream.every((c) => groups.some((g) => g.ids !== ids && g.ids.has(c)));
        if (items.every(isBulletin)) continue;
        if (items.length === 1) { out.push(items[0]); continue; }
        const best = items.slice().sort((a, b) => ((a.severity === "UNKNOWN") - (b.severity === "UNKNOWN")) || (/^GHSA-/.test(b.id) - /^GHSA-/.test(a.id)))[0];
        const withFix = isFixVersion(best.fixed) ? best : items.find((f) => isFixVersion(f.fixed)) || best;
        ids.delete(best.id);
        out.push({
          ...best, published: items.map((f) => f.published).filter(Boolean).sort()[0], fixed: withFix.fixed, fixOptions: withFix.fixOptions, affectedRanges: withFix.affectedRanges, aliases: Array.from(ids),
          cve: /^CVE-/.test(best.cve) ? best.cve : Array.from(ids).find((id) => /^CVE-/.test(id)) || best.cve,
          ...(items.some((f) => f.malicious) ? { malicious: true } : {}),
          isKev: items.some((f) => f.isKev === true) ? true : items.some((f) => f.isKev === null) ? null : best.isKev,
        });
      }
    }
    return out;
  }

  const ENRICH_MAX = 1000;
  const ENRICH_CONCURRENCY = 8;

  // Why a lookup failed, in words a visitor understands. Stored in English like every other reason.
  function lookupReason(err) {
    const msg = String((err && err.message) || err || "");
    const code = /HTTP (\d+)/.exec(msg);
    if (code) return ut("e_http", { n: code[1] }, "en");
    if (err && (err.name === "AbortError" || msg === LATE_ANSWER)) return ut("e_slow", {}, "en");
    if ((err && err.name === "SyntaxError") || /malformed|mismatch|KEV catalog/i.test(msg)) return ut("e_odd", {}, "en");
    return UI_TEXT.e_net[0];
  }

  // Keeps only the parts of an advisory that have the expected shape, so one odd record cannot stop a scan.
  function tidyAdvisory(v) {
    const record = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
    const texts = (x) => (Array.isArray(x) ? x.filter(isText) : []);
    if (!isText(record(v).id)) return null;
    const db = record(v.database_specific);
    return {
      ...v, aliases: texts(v.aliases), upstream: texts(v.upstream), severity: objects(v.severity),
      database_specific: { ...db, severity: isText(db.severity) ? db.severity : "", cwe_ids: texts(db.cwe_ids) },
      affected: objects(v.affected).map((a) => {
        const pkg = record(a.package);
        return {
          ...a, package: { ...pkg, name: isText(pkg.name) ? pkg.name : "", ecosystem: isText(pkg.ecosystem) ? pkg.ecosystem : "" },
          ranges: objects(a.ranges).map((r) => ({ ...r, events: objects(r.events) })),
        };
      }),
    };
  }

  async function fetchAdvisories(uniqueIds, externalSignal, onStep = null) {
    const details = new Map();
    let lastErr = null, read = 0;
    const queue = uniqueIds.slice();
    const worker = async () => {
      while (queue.length && !(externalSignal && externalSignal.aborted)) {
        const id = queue.shift();
        try {
          const r = await fetchWithTimeout(`${OSV_VULN_URL}${encodeURIComponent(id)}`, {}, 10000, externalSignal);
          const v = r.ok ? tidyAdvisory(await r.json()) : null;
          if (v) details.set(id, v);
          else lastErr = lookupReason(r.ok ? "malformed" : `HTTP ${r.status}`);
        } catch (err) {
          lastErr = lookupReason(err);
        }
        read++;
        if (onStep && !(externalSignal && externalSignal.aborted)) onStep(read, uniqueIds.length);
      }
    };
    await Promise.all(Array.from({ length: Math.min(ENRICH_CONCURRENCY, uniqueIds.length) }, worker));
    return { details, lastErr };
  }

  const osvQuery = (name, ecosystem, version) => /^https:/.test(name) ? { package: { name, ecosystem: "GIT" }, version } : ({ package: { name: ecosystem === "Packagist" ? name.toLowerCase() : name, ecosystem }, version });

  // Looks up the versions the plan is about to recommend and moves on when OSV lists something against them.
  // A failed lookup leaves the target as "unchecked"; it never changes the evaluation of the installed versions.
  async function checkTargets(findings, queryBatch, stopped, externalSignal) {
    const MAX_ROUNDS = 6;
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const pending = buildFixPlan(findings).filter((g) => g.targetState === "unchecked");
      if (!pending.length) return;
      for (let i = 0; i < pending.length; i += 100) {
        if (stopped()) return;
        const groups = pending.slice(i, i + 100);
        const res = await queryBatch(groups.map((g) => osvQuery(g.items[0].osvName || g.package, g.ecosystem, g.target)));
        if (!res.ok || stopped()) return;
        const fresh = groups.map((g, k) => {
          const known = new Set(g.items.flatMap((f) => [f.id, f.cve, ...(f.aliases || [])]));
          return (res.results[k].vulns || []).map((v) => v.id).filter((id) => !known.has(id));
        });
        const { details } = await fetchAdvisories(Array.from(new Set(fresh.flat())).slice(0, ENRICH_MAX), externalSignal);
        groups.forEach((g, k) => {
          if (res.results[k].next_page_token) return;
          const known = new Set(g.items.flatMap((f) => [f.id, f.cve, ...(f.aliases || [])]));
          const check = g.items[0].targetCheck || { versions: [], later: [] };
          check.versions.push(g.target);
          for (const id of fresh[k]) {
            const obj = details.get(id);
            if (obj && (obj.aliases || []).some((a) => known.has(a))) continue;
            const fix = obj ? readFixData(obj, g.items[0].osvName || g.package, g.target, g.ecosystem) : { options: [], ranges: [] };
            // Without usable ranges all that is known is that this exact version is listed as affected.
            check.later.push({ id, options: fix.options, ranges: fix.ranges.length ? fix.ranges : [{ from: g.target, to: g.target, closed: true }] });
          }
          for (const f of g.items) f.targetCheck = check;
        });
      }
    }
  }

  async function enrichAdvisories(findings, externalSignal = null, onStep = null) {
    const allUnique = Array.from(new Set(findings.map((f) => f.id)));
    if (!allUnique.length) return { status: "not_needed", succeeded: 0, total: 0, error: null };
    const truncated = allUnique.length > ENRICH_MAX;
    const { details, lastErr } = await fetchAdvisories(allUnique.slice(0, ENRICH_MAX), externalSignal, onStep);
    for (const f of findings) {
      const obj = details.get(f.id);
      if (obj) {
        f.severity = classifySeverity(obj);
        if (/^\d{4}-\d{2}-\d{2}T/.test(obj.published)) f.published = obj.published.slice(0, 10);
      }
      if (isMalicious(f.id, obj)) {
        f.malicious = true;
        if (f.severity === "UNKNOWN") f.severity = "CRITICAL";
      }
      if (obj) {
        const fix = readFixData(obj, f.osvName || f.package, f.osvVersion || f.version, f.ecosystem);
        f.fixed = fix.fixed;
        f.fixOptions = fix.options;
        f.affectedRanges = fix.ranges;
        f.aliases = obj.aliases || f.aliases || [];
        // Linux distributions name the original CVE in "upstream" instead of "aliases".
        f.upstream = (Array.isArray(obj.upstream) ? obj.upstream : []).filter((u) => /^CVE-/.test(u));
        f.cve = f.aliases.find((a) => a.startsWith("CVE-")) || (f.upstream.length === 1 ? f.upstream[0] : f.id);
        if (kevLoadState.status === "complete") {
          const hit = [f.id, ...f.aliases, ...f.upstream].some((id) => kevSet.has(String(id || "").toUpperCase()));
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
    else if (succeeded < allUnique.length) status = "partial";
    return { status, succeeded, total: allUnique.length, error: lastErr || (truncated ? ut("e_cap", { n: ENRICH_MAX }, "en") : null) };
  }

  // EPSS (FIRST.org) only helps to rank work. A failure never changes the evaluation status.
  async function attachEpss(findings, externalSignal = null) {
    const cves = Array.from(new Set(findings.map((f) => String(f.cve || "")).filter((c) => /^CVE-\d{4}-\d{4,}$/.test(c))));
    const chunks = [];
    for (let i = 0; i < cves.length; i += 80) chunks.push(cves.slice(i, i + 80));
    const scores = new Map();
    await Promise.all(chunks.map(async (chunk) => {
      try {
        const r = await fetchWithTimeout(`${EPSS_URL}?cve=${chunk.join(",")}`, {}, 6000, externalSignal);
        const body = r.ok ? await r.json() : null;
        for (const row of (body && Array.isArray(body.data) ? body.data : [])) {
          const p = Number(row && row.epss);
          if (row && row.epss !== undefined && p >= 0 && p <= 1) scores.set(row.cve, p);
        }
      } catch (_) { /* ranking hint only */ }
    }));
    for (const f of findings) if (scores.has(f.cve)) f.epss = scores.get(f.cve);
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

  // The visitor lists names that must never be sent to OSV.dev: exact names, "*" as a wildcard, or a bare npm scope.
  const plainName = (name) => String(name || "").trim().toLowerCase().replace(/[-_.]+/g, "-");

  function privateNameTest(text) {
    const rules = String(text || "").split(/[\s,;]+/).filter(Boolean)
      .map((r) => plainName(/^@[^/*]+$/.test(r) ? `${r}/*` : r))
      .map((r) => new RegExp(`^${r.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*+/g, ".*")}$`));
    return (dep) => {
      const names = [dep.name, dep.osvName, dep.group ? `${dep.group}/${dep.name}` : ""].filter(Boolean).map(plainName);
      return rules.some((re) => names.some((n) => re.test(n)));
    };
  }

  function readPrivateNames() {
    try { return localStorage.getItem(PRIVATE_NAMES_KEY) || ""; } catch (_) { return document.getElementById("privateNames")?.value || ""; }
  }

  function buildEvaluationStatus({
    strictLocal,
    depsCount,
    inventoriedCount,
    nonEvaluableCount = 0,
    privateCount = 0,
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
    const privateNote = `${privateCount} private package(s) not sent to OSV.dev`;
    const invCount = typeof inventoriedCount === "number" ? inventoriedCount : (eligibleCount + Number(nonEvaluableCount || 0));
    const totalScopeCount = invCount + Number(unpinnedCount || 0);
    const hasExclusions = Number(nonEvaluableCount || 0) > 0 || Number(unpinnedCount || 0) > 0 || Number(excludedFilesCount || 0) > 0;
    const inventory = {
      status: "complete",
      count: invCount,
      totalDetected: totalScopeCount,
      eligibleCount,
      nonEvaluableCount: Number(nonEvaluableCount || 0),
      privateCount: Number(privateCount || 0),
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
        error: `0/${totalScopeCount || invCount} components eligible for OSV.dev (${nonEvaluableCount - privateCount} excluded ecosystem, ${unpinnedCount} unpinned)${privateCount > 0 ? `; ${privateNote}` : ""}`,
      };
    } else if (evalDeps === 0) {
      osv = { status: "failed", queriedBatches: osvBatchesTotal, totalBatches: osvBatchesTotal, succeededBatches: 0, failedBatches: osvBatchesTotal, evaluatedDeps: 0, eligibleDeps: eligibleCount, totalDeps: totalScopeCount || invCount, enrichmentStatus: "failed", error: (osvErrors && osvErrors.length ? osvErrors.join("; ") : "OSV.dev query failed") };
    } else if (osvBatchesOk < osvBatchesTotal || evalDeps < eligibleCount || hasExclusions || (enrichment && (enrichment.status === "partial" || enrichment.status === "failed"))) {
      const reasons = [];
      if (osvErrors && osvErrors.length) reasons.push(osvErrors.join("; "));
      if (nonEvaluableCount > privateCount) reasons.push(`${nonEvaluableCount - privateCount} non-OSV ecosystem component(s) excluded`);
      if (privateCount > 0) reasons.push(privateNote);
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
      privateCount: Number(privateCount || 0),
      unpinnedCount: Number(unpinnedCount || 0),
      excludedFilesCount: Number(excludedFilesCount || 0),
      sources: { inventory, osv, kev },
    };
  }

  let memHistoryCache = null;
  let historyStorageDegraded = false;

  // Leaves out anything that is not a scan, and figures that are not figures.
  function cleanHistory(list) {
    return (Array.isArray(list) ? list : []).filter((h) => h && typeof h === "object" && !Array.isArray(h)
      && typeof h.ts === "string" && (h.filename === undefined || typeof h.filename === "string")).map((h) => {
      const odd = ["deps", "vulns", "kev", "score", "evaluatedDeps"].filter((k) => h[k] !== null && typeof h[k] === "object");
      return odd.length ? { ...h, ...Object.fromEntries(odd.map((k) => [k, null])) } : h;
    });
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          memHistoryCache = cleanHistory(parsed);
          return memHistoryCache;
        }
      }
    } catch (_) {
      historyStorageDegraded = true;
    }
    return Array.isArray(memHistoryCache) ? memHistoryCache.slice() : [];
  }

  // Files scanned together share the name only when all those that carry one agree.
  function sharedMeta(metas) {
    const only = (list) => (new Set(list.filter(Boolean)).size === 1 ? list.find(Boolean) : null);
    const name = only(metas.map((m) => m.name));
    return { name, version: name || metas.length === 1 ? only(metas.filter((m) => m.name === name).map((m) => m.version)) : null };
  }

  /** Product and version of a scan, only when the project or the user named them: a file name is not a product. */
  function knownProduct(c) {
    const ws = window.CRACOMPLY_WORKSPACE_API;
    const known = c.projectId ? !(ws && ws.isUntitled && ws.isUntitled(c.productName)) : c.namedByManifest;
    return known && c.productName ? { productName: c.productName, productVersion: c.productVersion } : {};
  }

  // Name the manifest gives to its own project. Two files called package.json are not the same product.
  function manifestMeta(name, text) {
    const src = String(text || "");
    try {
      const j = JSON.parse(src);
      const comp = j && j.metadata && j.metadata.component;
      const own = comp && comp.name ? comp : (j || {});
      const str = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
      return { name: str(own.name), version: str(own.version) };
    } catch (_) { /* not JSON */ }
    if (/go\.mod$/i.test(name)) return { name: (src.match(/^module\s+(\S+)/m) || [])[1] || null, version: null };
    if (/(cargo|pyproject)\.toml$/i.test(name)) {
      const field = (k) => (src.match(new RegExp(`^${k}\\s*=\\s*["']([^"']+)["']`, "m")) || [])[1] || null;
      return { name: field("name"), version: field("version") };
    }
    return { name: null, version: null };
  }

  // Scans made while the fictional example was active: older versions stored them under its id.
  function isUnassignedEntry(h) {
    return !h.projectId || h.projectId === "proj-default";
  }

  // Ties the scan on screen to a product: one just created from it, or its own after its details were edited.
  function bindLastScanToProject(proj, namedNow) {
    const c = lastScanContext;
    if (!c || c.isDemo || !proj || proj.isFictional) return false;
    if (c.projectId && (c.projectId !== proj.id || c.projectVersion !== proj.version)) return false;
    const adopted = !c.projectId;
    if (adopted || c.scannedAt === namedNow) {
      try {
        const list = loadHistory();
        const hit = list.find((h) => h && (!h.projectId || h.projectId === proj.id) && h.ts === c.scannedAt);
        if (hit) {
          hit.projectId = proj.id;
          hit.projectVersion = proj.version;
          localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
        }
      } catch (_) { /* storage blocked: the scan itself is still bound */ }
    }
    c.projectId = proj.id;
    c.projectVersion = proj.version;
    c.productName = proj.name;
    c.productVersion = proj.version;
    c.vexMeta = { author: proj.manufacturer || "", isDemo: false, isFictional: false };
    c.sbom = buildCycloneDx(proj.name, c.deps, { projectName: proj.name, projectVersion: proj.version });
    c.bsi = validateBsiTr03183(c.sbom);
    renderScanMetricsAndTable();
    if (adopted) window.dispatchEvent(new CustomEvent("cracomply:scan-updated", { detail: c }));
    return true;
  }

  function colon() { return currentLang === "fr" ? "\u00a0:" : ":"; }

  // Same rule as the verdict card: open advisories never look green, exploited or critical ones are red.
  function ringColour(active, score) {
    if (active.length && (score < 45 || active.some((f) => f.isKev === true || f.severity === "CRITICAL"))) return "#ef4444";
    return active.length ? "#f59e0b" : "#10b981";
  }

  /* ---- Saved package lists: check them again and say what is new since the previous scan ---- */
  const SAVED_LISTS_MAX_CHARS = 1500000;
  const VEX_DECISIONS = ["affected", "not_affected", "fixed"];
  const VEX_WORDS = { under_investigation: "vexIn", affected: "vexAff", not_affected: "vexNot", fixed: "vexFixed" };
  const REASON_MAX = 600;
  const pkgKey = (ecosystem, name, version) => JSON.stringify(version === undefined ? [ecosystem, name] : [ecosystem, name, version]);
  const isText = (v) => typeof v === "string" && v !== "";
  const textFields = (src, keys) => Object.fromEntries(keys.filter((k) => isText(src[k])).map((k) => [k, src[k]]));
  const objects = (v) => (Array.isArray(v) ? v : []).filter((x) => x && typeof x === "object");
  const texts = (v) => (Array.isArray(v) ? v : []).filter(isText);

  // Only what cannot be worked out again is written, so that long lists fit in the browser.
  const labelOf = (d) => `${d.name}@${d.version}`;
  /** The whole list, with each chain written as positions in it. */
  function packDeps(deps, names) {
    const at = new Map(deps.map((d, i) => [labelOf(d), i])), places = (list) => list.map((x) => (at.has(x) ? at.get(x) : -1));
    return deps.map((d) => ({ ...packDep(d, names), ...(d.via ? { via: [places(d.via.path), places(d.via.from), d.via.n] } : {}) }));
  }
  function readVia(raw, deps) {
    if (!Array.isArray(raw) || !raw.slice(0, 2).every(Array.isArray)) return {};
    const real = (i) => deps[i] && isText(deps[i].name) && isText(deps[i].version);
    const path = raw[0].filter((i) => i === -1 || real(i)).map((i) => (i === -1 ? "…" : labelOf(deps[i]))), from = raw[1].filter(real).map((i) => labelOf(deps[i]));
    return path.length && path.length === raw[0].length && path[0] !== "…" && from.length ? { via: { path, from, n: Math.max(from.length, Math.floor(Number(raw[2])) || 0) } } : {};
  }
  function packDep(d, names) {
    const out = textFields(d, ["ecosystem", "name", "version", "group", "license", "integrity", "osvName", "osvVersion", "manager", "purl"]);
    if (d.evaluable === false && isText(d.nonEvaluableReason)) out.nonEvaluableReason = d.nonEvaluableReason;
    if (typeof d.direct === "boolean") out.direct = d.direct;
    if (typeof d.dev === "boolean") out.dev = d.dev;
    if (d.withdrawn && typeof d.withdrawn === "object") out.withdrawn = withdrawnOf(d.withdrawn);
    // Which of the scan's files it comes from: [file number, direct, manager], kept short for large projects.
    if (Array.isArray(d.places)) out.at = d.places.map((p) => [names.indexOf(p.file), p.direct === undefined ? null : p.direct, ...(p.manager ? [p.manager] : [])]);
    return out;
  }

  // A backup can be edited by anyone: nothing from it is used unless it has the expected type.
  function readInventory(raw) {
    if (!raw || typeof raw !== "object") return null;
    const fileNames = texts(raw.names);
    const placesOf = (at) => {
      const list = (Array.isArray(at) ? at : []).filter((p) => Array.isArray(p) && isText(fileNames[p[0]]))
        .map(([i, direct, manager]) => ({ file: fileNames[i], direct: typeof direct === "boolean" ? direct : undefined, manager: isText(manager) ? manager : undefined }));
      return list.length ? { places: list } : {};
    };
    const listed = Array.isArray(raw.deps) ? raw.deps : [];
    const deps = objects(raw.deps).filter((d) => isText(d.ecosystem) && isText(d.name) && isText(d.version)).map((d) => ({
      group: "", license: "", purl: "", ...packDep({ ...d, places: undefined }), ...placesOf(d.at), ...readVia(d.via, listed),
      evaluable: isOsvEcosystem(d.ecosystem) || isRepoName(d.osvName), nonEvaluableReason: isText(d.nonEvaluableReason) ? d.nonEvaluableReason : null,
    }));
    const names = texts(raw.names);
    if (!deps.length || !names.length) return null;
    const own = raw.own && typeof raw.own === "object" ? raw.own : {};
    return {
      names, deps,
      unpinned: objects(raw.unpinned).filter((u) => isText(u.name)).map((u) => textFields(u, ["ecosystem", "name", "spec", "reason", "section"])),
      warnings: texts(raw.warnings),
      files: objects(raw.files).filter((f) => isText(f.file) && /^[0-9a-f]{64}$/.test(f.sha256)).map((f) => ({ file: f.file, sha256: f.sha256, bytes: Number(f.bytes) || 0 })),
      digest: /^[0-9a-f]{64}$/.test(raw.digest) ? raw.digest : "",
      own: { name: isText(own.name) ? own.name : null, version: isText(own.version) ? own.version : null },
      excluded: Number(raw.excluded) || 0,
    };
  }

  // Why a decision was taken: the OpenVEX reason and what the person wrote.
  const readReason = (i) => ({ ...(VALID_VEX_JUSTIFICATIONS.has(i.why) ? { why: i.why } : {}), ...(isText(i.how) ? { how: i.how.slice(0, REASON_MAX) } : {}) });
  const CARRIED = ["affected", "not_affected"]; // "fixed" says nothing about another version
  const reasonOf = (f) => readReason({ why: f.vexJustification, how: f.vexEvidence });

  function readFound(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) return null;
    return {
      items: objects(raw.items).filter((i) => isText(i.eco) && isText(i.name) && isText(i.version) && texts(i.ids).length).map((i) => ({
        eco: i.eco, name: i.name, version: i.version, ids: texts(i.ids), kev: typeof i.kev === "boolean" ? i.kev : null,
        ...(VEX_DECISIONS.includes(i.vex) ? { vex: i.vex, ...readReason(i) } : {}),
        ...(i.was && CARRIED.includes(i.was.status) && isText(i.was.version) ? { was: { version: i.was.version, status: i.was.status, ...readReason(i.was) } } : {}),
      })),
      hidden: objects(raw.hidden).filter((i) => isText(i.eco) && isText(i.name) && texts(i.ids).length).map((i) => ({ eco: i.eco, name: i.name, ids: texts(i.ids) })),
      skipped: texts(raw.skipped),
    };
  }

  const findingIds = (f) => Array.from(new Set([f.cve, f.id, ...(f.aliases || [])].filter(isText)));
  const sharesId = (a, b) => a.some((id) => b.includes(id));

  function sameSource(h, entry) {
    if (!h || h.filename !== entry.filename) return false;
    if (h.identity && entry.identity && h.identity !== entry.identity) return false;
    return entry.projectId
      ? h.projectId === entry.projectId && (h.projectVersion || null) === (entry.projectVersion || null)
      : !h.projectId && Boolean(entry.identity) && h.identity === entry.identity;
  }

  // The last scan of the same list that OSV.dev really answered.
  function referenceScan(entry, clickedTs) {
    const list = loadHistory();
    const usable = (h) => h && h.found && h.inventory;
    const clicked = clickedTs ? list.find((h) => h && h.ts === clickedTs) : null;
    let hit = null;
    if (clicked) hit = usable(clicked) ? clicked : list.find((h) => usable(h) && isText(clicked.refTs) && h.ts === clicked.refTs);
    else hit = list.find((h) => usable(h) && sameSource(h, entry));
    const inventory = hit && readInventory(hit.inventory), found = hit && readFound(hit.found);
    return inventory && found ? { ts: hit.ts, inventory, found } : null;
  }

  // now: { deps, unpinned, excluded, findings, hidden, skipped:Set of package keys that were not checked }
  function compareWithReference(ref, now) {
    const out = { ts: ref.ts, published: [], introduced: [], firstChecked: [], exploited: [], resolved: [], withdrawn: [], unknown: [], open: 0 };
    const index = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
    const byName = (list) => index(list, (i) => pkgKey(i.eco, i.name));
    const show = (i) => ({ ids: i.ids, package: i.name, version: i.version });
    const current = now.findings.map((f) => ({ eco: f.ecosystem, name: f.package, version: f.version, ids: findingIds(f), kev: f.isKev, vex: f.vexStatus }));
    const before = byName(ref.found.items), beforeHidden = byName(ref.found.hidden);
    const after = byName(current), afterHidden = byName(now.hidden);
    const oldDeps = new Set(ref.inventory.deps.map((d) => pkgKey(d.ecosystem, d.name, d.version)));
    const oldSkipped = new Set(ref.found.skipped);
    const loose = (list) => new Set(list.map((u) => pkgKey(u.ecosystem, u.name)));
    const oldLoose = loose(ref.inventory.unpinned), newLoose = loose(now.unpinned);
    const newDeps = index(now.deps, (d) => pkgKey(d.ecosystem, d.name));
    const within = (map, i) => (map.get(pkgKey(i.eco, i.name)) || []).filter((x) => sharesId(x.ids, i.ids));
    for (const i of current) {
      const closed = i.vex === "not_affected" || i.vex === "fixed";
      const old = within(before, i);
      if (old.length || within(beforeHidden, i).length) {
        if (!closed) out.open++;
        if (i.kev === true && old.length && old.every((o) => o.kev === false)) out.exploited.push(show(i));
        continue;
      }
      const key = pkgKey(i.eco, i.name, i.version);
      if (oldSkipped.has(key) || (!oldDeps.has(key) && (oldLoose.has(pkgKey(i.eco, i.name)) || ref.inventory.excluded > 0))) out.firstChecked.push(show(i));
      else (oldDeps.has(key) ? out.published : out.introduced).push(show(i));
    }
    const carried = [];
    for (const i of ref.found.items) {
      if (within(after, i).length || within(afterHidden, i).length) continue;
      const present = newDeps.get(pkgKey(i.eco, i.name)) || [];
      const key = pkgKey(i.eco, i.name, i.version);
      const same = present.some((d) => d.version === i.version);
      const unchecked = same ? now.skipped.has(key)
        : newLoose.has(pkgKey(i.eco, i.name)) || now.excluded > ref.inventory.excluded || present.some((d) => now.skipped.has(pkgKey(d.ecosystem, d.name, d.version)));
      if (unchecked) { out.unknown.push(show(i)); carried.push(i); } else if (i.vex !== "not_affected" && i.vex !== "fixed") (same ? out.withdrawn : out.resolved).push(show(i));
    }
    return { changes: out, carried };
  }

  // What this scan found, in the short form the next comparison needs.
  function packFound(now, ref, carried) {
    const old = ref ? ref.found.items : [];
    const items = now.findings.map((f) => {
      const ids = findingIds(f);
      const prev = f.isKev === null ? old.find((o) => o.eco === f.ecosystem && o.name === f.package && sharesId(o.ids, ids)) : null;
      return { eco: f.ecosystem, name: f.package, version: f.version, ids, kev: prev ? prev.kev : f.isKev, ...(VEX_DECISIONS.includes(f.vexStatus) ? { vex: f.vexStatus, ...reasonOf(f) } : f.earlier ? { was: f.earlier } : {}) };
    });
    return { items: items.concat(carried), hidden: now.hidden, skipped: Array.from(now.skipped) };
  }

  // Decisions stay with the same package, version and advisory. Another version has to be looked at again.
  function keepDecisions(ref, findings) {
    let kept = 0;
    for (const f of findings) {
      const old = ref && ref.found.items.find((o) => o.vex && o.eco === f.ecosystem && o.name === f.package && o.version === f.version && sharesId(o.ids, findingIds(f)));
      if (old) { f.vexStatus = old.vex; f.vexJustification = old.why || ""; f.vexEvidence = old.how || ""; kept++; }
    }
    return kept;
  }

  // The last decision on the same advisory for another version of the package or of the product. It is only shown: the person decides.
  function recallDecisions(source, findings) {
    const pending = findings.filter((f) => f.vexStatus === "under_investigation");
    if (!pending.length || !(source.projectId || source.identity)) return;
    const past = loadHistory().filter((h) => h && h.found && (source.projectId ? h.projectId === source.projectId : !h.projectId && h.identity === source.identity))
      .map((h) => readFound(h.found)).filter(Boolean);
    for (const f of pending) {
      for (const p of past) {
        const old = p.items.find((o) => (CARRIED.includes(o.vex) || (!o.vex && o.was)) && o.eco === f.ecosystem && o.name === f.package && sharesId(o.ids, findingIds(f)));
        if (old) { f.earlier = old.vex ? { version: old.version, status: old.vex, ...readReason(old) } : old.was; break; }
      }
    }
  }

  const dropList = (h) => { delete h.inventory; delete h.found; };

  // Drops the oldest saved lists first; the summary of every scan always stays.
  function writeHistory(list) {
    const heavy = list.filter((h) => h && h.inventory).reverse();
    let text = JSON.stringify(list);
    while (text.length > SAVED_LISTS_MAX_CHARS && heavy.length) { dropList(heavy.shift()); text = JSON.stringify(list); }
    for (;;) {
      try { localStorage.setItem(HISTORY_KEY, text); return; } catch (err) {
        if (!heavy.length) throw err;
        dropList(heavy.shift());
        text = JSON.stringify(list);
      }
    }
  }

  function canRecheck(h) {
    if (!h || h.superseded || !isText(h.ts) || !h.inventory || !Array.isArray(h.inventory.deps) || !h.inventory.deps.length) return false;
    const proj = getActiveProjectMeta();
    return !proj || isUnassignedEntry(h) || !h.projectVersion || h.projectVersion === proj.version;
  }

  let lookInCode = async () => {};
  let beforeFirstQuery = () => false;

  async function recheckScan(ts) {
    const entry = loadHistory().find((h) => h && h.ts === ts && canRecheck(h));
    const inventory = entry && readInventory(entry.inventory);
    if (!inventory || scanInFlight) return;
    const reveal = (id) => document.getElementById(id)?.scrollIntoView?.({ block: "nearest" });
    if (isStrictLocalNow()) { setStatus(() => ut("recheckOffline")); reveal("scanStatus"); return; }
    if (beforeFirstQuery(() => recheckScan(ts))) return;
    const before = lastScanContext;
    await scanEntries([], { recheck: { ts, inventory, identity: isText(entry.identity) ? entry.identity : null, filename: isText(entry.filename) ? entry.filename : null } });
    if (lastScanContext === before) return;
    reveal("scanResults");
    document.getElementById("diffBanner")?.focus?.({ preventScroll: true }); // the button that was pressed is gone
  }

  function scanDate(ts) {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? String(ts) : d.toLocaleString(currentLang, { dateStyle: "medium", timeStyle: "short" });
  }

  function changesHtml(ch) {
    const vars = { date: scanDate(ch.ts) };
    if (ch.incomplete) return `<p class="diff-head">${escapeHtml(ut("chCannot", vars))}</p>`;
    const added = ch.published.length + ch.introduced.length + ch.firstChecked.length;
    const gone = ch.resolved.length + ch.withdrawn.length;
    const sum = added || gone ? ut("chCounts", { a: added, g: gone, n: ch.open }) : ch.open ? ut("chNone", { n: ch.open }) : ch.unknown.length ? "" : ut("chNoneZero");
    const groups = [["exploited", "chExploited"], ["published", "chPublished"], ["introduced", "chIntroduced"], ["firstChecked", "chFirst"], ["unknown", "chUnknown"], ["resolved", "chResolved"], ["withdrawn", "chWithdrawn"]];
    return `<p class="diff-head"><strong>${escapeHtml(ut("chTitle", vars))}</strong> <span>${escapeHtml(sum)}</span></p>` + groups.filter(([k]) => ch[k].length).map(([k, label], n) => {
      const items = ch[k].slice(0, 20).map((i) => `<li translate="no"><a href="https://osv.dev/vulnerability/${encodeURIComponent(i.ids[0])}" target="_blank" rel="noopener"><code>${escapeHtml(i.ids[0])}</code></a> <span class="mono">${escapeHtml(i.package)}@${escapeHtml(i.version)}</span></li>`).join("");
      const rest = ch[k].length - 20;
      return `<details${n === 0 && ch[k].length <= 5 ? " open" : ""}><summary>${escapeHtml(ut(label))}${colon()} <strong>${ch[k].length}</strong></summary><ul>${items}${rest > 0 ? `<li>${escapeHtml(ut("chMore", { n: rest }))}</li>` : ""}</ul></details>`;
    }).join("");
  }

  function saveHistoryEntry(entry, clickedTs = null) {
    try {
      const list = loadHistory();
      const sameProj = (h) => !(h.identity && entry.identity && h.identity !== entry.identity) && (entry.projectId ? h.projectId === entry.projectId && (!entry.projectVersion || !h.projectVersion || h.projectVersion === entry.projectVersion) : !h.projectId && Boolean(entry.identity) && h.identity === entry.identity);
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
      const refTs = entry.refTs;
      for (const h of capped) {
        if (!h || h === entry) continue;
        const mine = sameSource(h, entry) || h.ts === clickedTs || (refTs && (h.ts === refTs || h.refTs === refTs));
        if (!mine) continue;
        if (entry.found) dropList(h);
        else if (entry.inventory) h.superseded = true;
      }
      if (entry.found) delete entry.refTs;
      memHistoryCache = capped;
      try {
        writeHistory(capped);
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

  // Bars share one scale, so a shorter one really means fewer open advisories.
  function severityBar(h, most) {
    const parts = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"].map((k) => [k, Math.max(0, Math.floor(Number(h.sev && h.sev[k])) || 0)]).filter((x) => x[1]);
    if (!parts.length) return "";
    const share = Math.min(100, parts.reduce((n, x) => n + x[1], 0) / most * 100);
    return `<span class="hi-scale"><span class="sev-bar" aria-hidden="true" style="width:${share.toFixed(1)}%">${parts.map(([k, n]) => `<i data-sev="${k}" style="flex-grow:${n}"></i>`).join("")}</span></span>`;
  }

  // One row per product: its latest scan, and what joined the exploited list after it. Nothing leaves the browser.
  // One vulnerability in three packages is one thing to deal with, so it is told and counted once.
  function byVulnerability(items) {
    const groups = new Map();
    for (const a of items) {
      const id = a.ids[0], name = `${a.package} ${a.version}`;
      if (!groups.has(id)) groups.set(id, []);
      if (!groups.get(id).includes(name)) groups.get(id).push(name);
    }
    return [...groups].map(([id, packages]) => ({ id, packages }));
  }
  const exploitedNow = (rows) => rows.reduce((n, r) => n + byVulnerability([...r.alerts, ...r.exploitedItems]).length, 0);
  // The first ones in sight and the rest one click away, never cut off.
  const firstAndRest = (items, limit, wrap) => `${wrap(items.slice(0, limit).join(""))}${items.length > limit ? `<details class="wa-more"><summary>${escapeHtml(ut("waMore", { n: items.length - limit }))}</summary>${wrap(items.slice(limit).join(""))}</details>` : ""}`;

  const savedProjects = () => { const store = window.CRACOMPLY_WORKSPACE_API?.loadProjects?.(); return store && Array.isArray(store.items) ? store.items : []; };
  // Only the newest scan of a product keeps its package list, so older ones take the name from it.
  function productName(h, list, projects) {
    const project = h.projectId ? projects.find((p) => p.id === h.projectId) : null;
    if (project && isText(project.name)) return project.name;
    const holder = h.inventory ? h : list.find((x) => x && x.inventory && sameSource(x, h));
    return (holder && readInventory(holder.inventory)?.own.name) || fileLabel(h.filename);
  }

  function watchedProducts() {
    const list = loadHistory().filter((h) => h && isText(h.ts) && isText(h.filename));
    const bare = (h) => !h.projectId && !h.identity;
    const same = (h, p) => h === p || sameSource(h, p) || (bare(h) && bare(p) && h.filename === p.filename);
    const projects = savedProjects(), rows = [];
    for (const h of list) {
      if (rows.some((r) => same(h, r.latest))) continue;
      const ref = h.found ? h : list.find((x) => x.found && same(x, h));
      const found = ref && readFound(ref.found), inventory = readInventory(h.inventory) || (ref && readInventory(ref.inventory));
      const project = projects.find((p) => p.id === h.projectId);
      const open = (found ? found.items : []).filter((i) => i.vex !== "not_affected" && i.vex !== "fixed");
      rows.push({
        latest: h, ts: h.ts, checked: (ref || h).ts, facts: ref || h, answered: !ref || ref === h, projectId: h.projectId || null,
        name: productName(h, list, projects),
        file: fileLabel(h.filename),
        support: supportRows(inventory && inventory.deps),
        exploited: open.filter((i) => i.kev === true).length,
        exploitedItems: open.filter((i) => i.kev === true).map((i) => ({ package: i.name, version: i.version, ids: [...i.ids].sort((a, b) => kevSet.has(b.toUpperCase()) - kevSet.has(a.toUpperCase())) })),
        alerts: open.filter((i) => i.kev !== true && i.ids.some((id) => kevSet.has(id.toUpperCase()))).map((i) => ({ package: i.name, version: i.version, ids: [...i.ids].sort((a, b) => kevSet.has(b.toUpperCase()) - kevSet.has(a.toUpperCase())) })),
        canCheck: Boolean(h.inventory) && (!h.projectId || Boolean(project && (!h.projectVersion || project.version === h.projectVersion))),
      });
    }
    // Two applications kept in one product share its name, so each row also says which one it is.
    for (const r of rows) {
      const own = isText(r.latest.identity) ? r.latest.identity.split("|").join(", ") : "";
      r.part = own && own !== r.name && rows.some((x) => x !== r && x.name === r.name) ? own : "";
      r.label = r.part ? `${r.name} (${r.part})` : r.name;
    }
    return rows;
  }

  function agoText(ts) {
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / 86400000);
    if (!Number.isFinite(days)) return "";
    const f = new Intl.RelativeTimeFormat(currentLang, { numeric: "auto" });
    return days < 60 ? f.format(-days, "day") : f.format(-Math.round(days / 30), "month");
  }

  function renderWatch() {
    const box = document.getElementById("homeWatch");
    if (!box) return;
    const rows = watchedProducts().sort((a, b) => b.alerts.length - a.alerts.length);
    const link = (id) => `<a href="https://osv.dev/vulnerability/${encodeURIComponent(id)}" target="_blank" rel="noopener" translate="no">${escapeHtml(id)}</a>`;
    const alertText = (a) => ut("waAlert", { id: "\u0001", p: "\u0002" }).split(/([\u0001\u0002])/).map((x) => (x === "\u0001" ? link(a.id) : x === "\u0002" ? a.packages.map((p) => `<b translate="no">${escapeHtml(p)}</b>`).join(", ") : escapeHtml(x))).join("");
    const mine = document.getElementById("kevMine");
    if (mine) {
      const all = rows.flatMap((r) => byVulnerability([...r.alerts, ...r.exploitedItems]).map((a) => ({ a, r })));
      mine.classList.toggle("hidden", !all.length);
      const items = all.map(({ a, r }) => `<li><span>${alertText(a)}</span><small translate="no">${escapeHtml(r.label)}</small></li>`);
      mine.innerHTML = all.length ? `<h3>${escapeHtml(ut("waMine"))}</h3>${firstAndRest(items, 5, (x) => `<ul>${x}</ul>`)}` : "";
    }
    const hot = rows.reduce((n, r) => n + byVulnerability(r.alerts).length, 0), nav = document.getElementById("navOverview");
    nav?.setAttribute("data-count", hot ? String(hot) : "");
    box.classList.toggle("hidden", !rows.length);
    document.getElementById("view-overview")?.classList.toggle("has-products", rows.length > 0);
    if (!rows.length) { box.innerHTML = ""; return; }
    const failed = kevLoadState.status === "failed", ready = kevLoadState.status === "complete";
    const day = new Date(kevLoadState.catalogDate || "");
    const state = failed ? ut("waNoList") : hot ? ut("waHot", { n: hot }) : ready ? ut("waQuiet", { date: Number.isNaN(day.getTime()) ? "—" : day.toLocaleDateString(currentLang, { dateStyle: "medium" }) }) : "";
    const most = Math.max(1, ...rows.map((r) => Number(r.facts.vulns) || 0));
    const row = (r) => {
      const known = r.exploited ? ` <em>${escapeHtml(ut("waKnown", { n: r.exploited }))}</em>` : "";
      const n = r.facts.vulns;
      return `<li class="wa-row${r.alerts.length ? " is-alert" : ""}">
        <div class="wa-name"><strong translate="no">${escapeHtml(r.name)}</strong><small>${r.part ? `<span translate="no">${escapeHtml(r.part)}</span>` : ""}${r.name === r.file ? "" : `<span translate="no">${escapeHtml(r.file)}</span>`}<span>${escapeHtml(ut("waAge", { when: agoText(r.checked) }))}</span></small></div>
        <div class="wa-state">${severityBar(r.facts, most)}<span>${n === null || n === undefined ? "" : escapeHtml(ut("waOpen", { n }))}${known}</span>${r.answered ? "" : `<span class="wa-warn">${escapeHtml(ut("waSilent"))}</span>`}${r.support.length ? `<span class="wa-warn wa-old">${escapeHtml(supportHead(r.support))}</span>` : ""}</div>
        ${r.canCheck ? `<button type="button" class="btn btn-sm btn-secondary" data-watch="${escapeHtml(r.ts)}" aria-label="${escapeHtml(`${ut("recheck")}: ${r.label}`)}">${escapeHtml(ut("recheck"))}</button>` : ""}
        ${r.alerts.length ? `<div class="wa-alerts">${firstAndRest(byVulnerability(r.alerts).map((a) => `<p>${alertText(a)}</p>`), 5, (x) => x)}<p class="wa-act">${escapeHtml(ut("waAct"))} <button type="button" class="wa-link" data-watch-clocks>${escapeHtml(ut("waClocks"))}</button></p></div>` : ""}
      </li>`;
    };
    box.innerHTML = `<header class="wa-head"><div><h1 id="waTitle">${escapeHtml(ut("waTitle"))}</h1>${state ? `<p class="wa-sum${hot && !failed ? " is-hot" : failed ? " is-off" : ""}">${escapeHtml(state)}</p>` : ""}</div>
      <button type="button" class="btn btn-white" data-watch-new>${escapeHtml(ut("waNew"))}</button></header>
      ${firstAndRest(rows.map(row), 6, (x) => `<ul class="wa-list">${x}</ul>`)}
      <p class="wa-note">${escapeHtml(ut("waNote"))}</p>`;
  }

  const openView = (id) => document.querySelector(`.sb-item[data-view="${id}"]`)?.click();

  // The scan is saved under the active product, so that product is opened first.
  async function checkWatched(ts) {
    const entry = loadHistory().find((h) => h && h.ts === ts);
    if (!entry || scanInFlight) return;
    const W = window.CRACOMPLY_WORKSPACE_API;
    W?.activateProject?.(entry.projectId || "proj-default");
    openView("view-scanner");
    await recheckScan(ts);
  }

  function renderHistory() {
    renderWatch();
    const box = document.getElementById("historyBox");
    const listEl = document.getElementById("historyList");
    if (!box || !listEl) return;
    const activeProj = getActiveProjectMeta();
    const all = loadHistory();
    const list = activeProj
      ? all.filter((h) => h && h.projectId === activeProj.id)
      : all.filter((h) => h && isUnassignedEntry(h));
    if (!list.length) {
      listEl.innerHTML = "";
      box.classList.add("hidden");
      return;
    }
    box.classList.remove("hidden");
    const ST = {
      en: { omitted_offline: "Offline (not evaluated)", failed: "Lookup failed", partial: "Partial coverage", complete: "Complete", score: "Score", deps: "Packages", vulns: "Advisories", triaged: "reviewed" },
      es: { omitted_offline: "Sin conexión (no evaluado)", failed: "Consulta fallida", partial: "Cobertura parcial", complete: "Completa", score: "Nota", deps: "Paquetes", vulns: "Avisos", triaged: "revisado" },
      de: { omitted_offline: "Offline (nicht geprüft)", failed: "Abfrage fehlgeschlagen", partial: "Teilweise Abdeckung", complete: "Vollständig", score: "Wert", deps: "Pakete", vulns: "Meldungen", triaged: "geprüft" },
      fr: { omitted_offline: "Hors ligne (non évalué)", failed: "Requête échouée", partial: "Couverture partielle", complete: "Complète", score: "Note", deps: "Paquets", vulns: "Avis", triaged: "vérifié" },
      it: { omitted_offline: "Offline (non valutato)", failed: "Richiesta fallita", partial: "Copertura parziale", complete: "Completa", score: "Punteggio", deps: "Pacchetti", vulns: "Avvisi", triaged: "verificato" },
      nl: { omitted_offline: "Offline (niet geëvalueerd)", failed: "Opzoeking mislukt", partial: "Gedeeltelijke dekking", complete: "Volledig", score: "Score", deps: "Pakketten", vulns: "Meldingen", triaged: "beoordeeld" },
    };
    const FREE_HISTORY_LIMIT = 3;
    const shown = Math.min(list.length, FREE_HISTORY_LIMIT);
    const freeLimitNote = {
      en: `Showing ${shown} of ${list.length} scans saved in this browser. "Export Local Data" gives you all of them. The Pro Kit (€39) shows the full history of each product.`,
      es: `Escaneos mostrados: ${shown} de ${list.length} guardados en este navegador. Con «Exportar datos locales» te los llevas todos. El Kit Pro (39 €) muestra el historial completo de cada producto.`,
      de: `Angezeigt: ${shown} von ${list.length} in diesem Browser gespeicherten Scans. Über „Lokale Daten exportieren“ erhalten Sie alle. Das Pro Kit (39 €) zeigt den vollständigen Verlauf jedes Produkts.`,
      fr: `Analyses affichées : ${shown} sur ${list.length} enregistrées dans ce navigateur. « Exporter les données locales » vous les donne toutes. Le Kit Pro (39 €) affiche l'historique complet de chaque produit.`,
      it: `Scansioni mostrate: ${shown} di ${list.length} salvate in questo browser. Con «Esporta dati locali» le ottieni tutte. Il Kit Pro (39 €) mostra la cronologia completa di ogni prodotto.`,
      nl: `Getoond: ${shown} van ${list.length} scans die in deze browser zijn opgeslagen. Met ‘Lokale gegevens exporteren’ krijgt u ze allemaal. De Pro Kit (€ 39) toont de volledige geschiedenis van elk product.`,
    };
    const sl = ST[currentLang] || ST.en;
    const stamp = new Intl.DateTimeFormat(currentLang, { dateStyle: "medium", timeStyle: "short" }), projects = savedProjects();
    const when = (ts) => { const d = new Date(ts); return Number.isNaN(d.getTime()) ? "" : stamp.format(d); };
    const most = Math.max(1, ...list.slice(0, FREE_HISTORY_LIMIT).map((h) => Number(h.vulns) || 0));
    listEl.innerHTML = list.slice(0, FREE_HISTORY_LIMIT).map((h) => {
      const st = h.evalStatus || (typeof h.score === "number" ? "complete" : "failed");
      const vulnsTxt = h.vulns === null || h.vulns === undefined ? "—" : String(h.vulns);
      const kevTxt = h.kev === null || h.kev === undefined ? "—" : String(h.kev);
      const covTxt = typeof h.evaluatedDeps === "number" && typeof h.deps === "number" && st === "partial" && h.evaluatedDeps < h.deps ? ` (${h.evaluatedDeps}/${h.deps})` : "";
      const facts = [...(typeof h.score === "number" ? [`${escapeHtml(sl.score)}${colon()} <strong>${h.score}</strong>`] : []), escapeHtml(`${sl.deps}${colon()} ${h.deps ?? "—"}`), escapeHtml(`${sl.vulns}${colon()} ${vulnsTxt}`), escapeHtml(`KEV${colon()} ${kevTxt}`)];
      if (h.triageUpdated) facts.push(escapeHtml(sl.triaged));
      const badge = st !== "complete" ? `<em>${escapeHtml(sl[st] || st)}${escapeHtml(covTxt)}</em>` : "";
      const file = fileLabel(h.filename), name = productName(h, list, projects);
      return `
      <div class="history-item">
        <span class="hi-name"><strong translate="no">${escapeHtml(name)}</strong> <span class="muted">${name === file ? "" : `<span translate="no">${escapeHtml(file)}</span> `}<time datetime="${escapeHtml(h.ts)}">${escapeHtml(when(h.ts))}</time></span></span>
        <span class="hi-facts">${facts.map((x) => `<span>${x}</span>`).join("")}${badge}</span>
        ${severityBar(h, most)}
        ${canRecheck(h) ? `<button type="button" class="btn btn-sm btn-secondary" data-recheck="${escapeHtml(h.ts)}" aria-label="${escapeHtml(`${ut("recheck")}: ${name}`)}">${escapeHtml(ut("recheck"))}</button>` : ""}
      </div>`;
    }).join("") + `<p class="muted small hi-note">${escapeHtml(freeLimitNote[currentLang] || freeLimitNote.en)}</p>`;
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
    const score = Math.max(5, 100 - sevCounts.CRITICAL * 14 - sevCounts.HIGH * 7 - sevCounts.MEDIUM * 3 - sevCounts.UNKNOWN * 2 - kevHits.length * 25);
    return { active, kevHits, sevCounts, score, scoreAvailable: true };
  }

  const tableFilter = { severity: "ALL", query: "" };
  window.CRACOMPLY_SET_TABLE_FILTER = (severity, query) => {
    tableFilter.severity = severity || "ALL";
    tableFilter.query = query || "";
    if (lastScanContext) { lastScanContext._page = 1; renderScanMetricsAndTable(); }
  };

  // At most three things to do, most urgent first, taken from this scan only.
  function nextSteps(c) {
    const status = (c.evaluation && c.evaluation.overallStatus) || "not_evaluated";
    const all = buildFixPlan(c.findings), plan = all.filter((g) => !g.malicious);
    const few = (list) => { const l = Array.from(new Set(list)); return l.slice(0, 4).join(", ") + (l.length > 4 ? ` ${ut("more", { n: l.length - 4 })}` : ""); };
    const steps = [];
    // Coverage can also be partial because the file gives no exact version: scanning again would not help there.
    const src = c.evaluation && c.evaluation.sources, osv = (src && src.osv) || {}, kev = (src && src.kev) || {};
    const nothing = osv.status === "not_evaluated";
    const broke = !nothing && (!src || osv.status === "failed" || osv.failedBatches > 0 || osv.evaluatedDeps < osv.eligibleDeps
      || (osv.status === "partial" && /^(partial|failed)$/.test(osv.enrichmentStatus)) || (kev.status !== undefined && kev.status !== "complete"));
    const add = (key, go, groups = [], show = (g) => g.package, extra = "") => {
      const vars = { p: few(groups.map(show)) };
      const title = ut(`ns_${key}`, vars), detail = ut(`ns_${key}_d`, vars) + (extra ? ` ${extra}` : "");
      steps.push({ key, title, detail, text: `${title}. ${detail}`, go, at: groups.length ? planKey(groups[0]) : "" });
    };
    const when = (key, go, groups, show, extra) => { if (groups.length) add(key, go, groups, show, extra); };
    if (status === "omitted_offline") add("online", null);
    else if (status !== "complete" && status !== "partial" && !nothing) add("retry", "file");
    when("malicious", "plan", all.filter((g) => g.malicious), (g) => `${g.package} ${g.version}`);
    when("exploited", "notice", plan.filter((g) => g.kev));
    if (status === "partial" && broke) add("partial", "file");
    when("names", "names", lookAlikes(c).map((r) => ({ package: r.name })));
    const jumps = plan.filter((g) => g.jump);
    const jumping = new Set(jumps.map((g) => `${g.ecosystem}|${g.package}`));
    const safe = plan.filter((g) => g.target && !g.jump && !(g.direct !== false && jumping.has(`${g.ecosystem}|${g.package}`)));
    // Maven, Linux and some others have no one-line command: the button then leads to the plan.
    when("update", safe.every((g) => !g.pre && commandsFor([g])) ? "command" : "plan", safe);
    const stuck = plan.filter((g) => g.state === "none"), grave = stuck.some((g) => g.worst === "CRITICAL");
    if (grave) when("nofix", "plan", stuck);
    when("jump", "plan", jumps, jumpText, jumps.length === 1 && jumps[0].within ? withinText(jumps[0]) : "");
    if (!grave) when("nofix", "plan", stuck);
    when("check", "plan", plan.filter((g) => g.state === "check"));
    const unchecked = uncheckedGroups(c);
    when("lock", "notes", unchecked.filter((g) => g.file).flatMap((g) => g.items.map((i) => ({ package: i.name }))));
    if ((status === "partial" || nothing) && unchecked.some((g) => !g.file)) add("uncovered", "notes");
    const todo = steps.length;
    if (all.some((g) => g.target || g.malicious)) add("again", "file");
    if (status === "omitted_offline" || (status === "complete" && !all.length)) add("keep", "sbom");
    if (status === "complete" && !all.length) add("repeat", "calendar");
    return { list: steps.slice(0, 3), left: Math.max(0, todo - 3) };
  }
  const placesHtml = (f) => {
    const l = (f.places || []).map((p) => p.file);
    return l.length ? `<span class="found-in" title="${escapeHtml(l.join("\n"))}">${escapeHtml(l.slice(0, 2).join(", ") + (l.length > 2 ? ` ${ut("more", { n: l.length - 2 })}` : ""))}</span>` : "";
  };
  const planKey = (g) => `${g.ecosystem}|${g.package}|${g.version}`;

  // The open product already has scans, and none of them came from the application this file names.
  function otherProductOf(project, own, identity, filename) {
    const W = window.CRACOMPLY_WORKSPACE_API;
    const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
    if (!project || !W || !W.openProduct || W.isUntitled(project.name) || same(own.name, project.name)) return null;
    const proj = W.loadProjects().items.find((p) => p.id === project.id);
    const o = { product: project.name, projectId: project.id, attached: (proj && proj.attachedScan) || null };
    // A requirements.txt or a Gemfile.lock carries no name: only its first arrival in a product with scans is worth a question.
    if (!own.name && !identity) {
      const earlier = loadHistory().filter((h) => h && h.projectId === project.id);
      return filename && earlier.length && !earlier.some((h) => same(h.filename, filename)) ? { ...o, filename } : null;
    }
    if (!own.name || !identity) return null;
    const before = loadHistory().filter((h) => h && h.projectId === project.id && isText(h.identity)).map((h) => h.identity);
    if (!before.length || before.some((x) => same(x, identity) || same(x, own.name) || x.toLowerCase().endsWith(`-${own.name.toLowerCase()}`))) return null;
    return { ...o, file: own.name, version: own.version || null };
  }

  function renderOtherProduct(c) {
    const box = document.getElementById("otherProduct"), o = c.otherProduct || c.movedFrom;
    if (!box) return;
    box.innerHTML = !o ? "" : c.movedFrom
      ? `<p tabindex="-1">${escapeHtml(ut("opDone", o))}</p>`
      : `<h3>${escapeHtml(ut("opHead"))}</h3><p>${escapeHtml(ut(o.file ? "opText" : "opNoName", o))}</p>${o.file ? "" : `<label class="op-name"><span>${escapeHtml(ut("opName"))}</span><input class="input" type="text" maxlength="120" autocomplete="off" data-app-name></label>`}<button type="button" class="btn btn-secondary btn-sm" data-move>${escapeHtml(ut("opMove"))}</button>`;
    if (o) box.classList.remove("hidden");
    else box.classList.add("hidden");
  }

  // The file is checked again inside its own product: only then does it leave the other one.
  async function moveToOwnProduct(typed) {
    const c = lastScanContext, o = c && c.otherProduct, W = window.CRACOMPLY_WORKSPACE_API;
    if (!o || scanInFlight || !W) return;
    const name = o.file || String(typed || "").trim();
    if (!name || name.toLowerCase() === o.product.trim().toLowerCase()) {
      document.getElementById("otherProduct")?.querySelector("[data-app-name]")?.focus();
      return;
    }
    const { ts, entries, opts } = { ts: c.scannedAt, ...c.source };
    W.openProduct(name, o.version || null);
    await scanEntries(entries, opts);
    const now = lastScanContext, home = getActiveProjectMeta();
    if (!now || !home || now.projectId !== home.id || home.id === o.projectId) return;
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(loadHistory().filter((h) => !(h && h.projectId === o.projectId && h.ts === ts))));
    } catch (_) { /* storage blocked: the copy in the first product stays */ }
    W.restoreAttachedScan(o.projectId, o.attached);
    now.otherProduct = null;
    now.movedFrom = { file: home.name, product: o.product };
    renderOtherProduct(now);
    renderHistory();
    document.getElementById("otherProduct")?.querySelector("p")?.focus();
  }

  function renderNextSteps(c) {
    const box = document.getElementById("nextSteps");
    if (!box) return;
    const { list, left } = nextSteps(c);
    box.innerHTML = `<h3>${escapeHtml(ut("nsHead"))}</h3><ol>${list.map((s) => `<li><div><strong>${escapeHtml(s.title)}</strong><p>${escapeHtml(s.detail)}</p></div>${
      s.go ? `<button type="button" class="btn btn-secondary btn-sm" data-next="${s.go}" data-at="${escapeHtml(s.at)}">${escapeHtml(ut(`nsGo_${s.go}`))}</button>` : ""}</li>`).join("")}</ol>${
      left ? `<p class="muted small">${escapeHtml(ut("nsLeft"))}</p>` : ""}`;
    box.classList.toggle("hidden", !list.length);
  }

  async function runNextStep(button) {
    const show = (el) => {
      if (!el) return;
      el.setAttribute("tabindex", el.getAttribute("tabindex") || "-1");
      el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
    };
    const go = button.getAttribute("data-next");
    if (go === "notice") return show(document.getElementById("art14Banner"));
    if (go === "names") return show(document.getElementById("namesBox"));
    if (go === "notes") return show(document.getElementById("scanNotes"));
    if (go === "file") return document.getElementById("browseBtn").click();
    if (go === "sbom") return document.getElementById("downloadSbomBtn").click();
    if (go === "calendar") return document.getElementById("reminderBtn").click();
    if (go === "plan") {
      const row = Array.from(document.querySelectorAll(".fx-group")).find((el) => el.getAttribute("data-key") === button.getAttribute("data-at"));
      const head = row && row.querySelector(".fx-g-head");
      if (head && head.getAttribute("aria-expanded") === "false") head.click();
      return show(head || document.querySelector(".fx-plan"));
    }
    try {
      await navigator.clipboard.writeText(buildFixCommands(lastScanContext.findings, "safe"));
      button.textContent = ut("copied");
      setTimeout(() => { button.textContent = ut("nsGo_command"); }, 2000);
    } catch { show(document.getElementById("fixCmdText")); }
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
        diffPrev: "Diff vs Previous Scan", score: "Dependency score", activeVulns: "Open advisories", bsi: "BSI TR-03183-2 Structural (Auto)", critHigh: "Critical/High", copyleft: "License Review (Copyleft)", pkgs: "pkg(s)", annex7: "Annex VII File Pending", annex5: "Annex V Declaration Pending",
        noVulns: "No known vulnerabilities found in OSV.dev for these {n} packages.",
        noVulnsOffline: "Strictly Local mode: OSV.dev and KEV vulnerability lookup was omitted. Inventory ({n} packages) and CycloneDX 1.6 SBOM were generated locally.",
        noVulnsFailed: "OSV.dev lookup failed ({err}). Inventory ({n} packages) and SBOM were preserved, but vulnerabilities were NOT evaluated.",
        noVulnsPartial: "No advisories in the part that could be checked, but the check is incomplete: {err}. Zero advisories here does not mean there are none.",
        bannerOffline: "Strictly Local mode: CycloneDX 1.6 SBOM ({n} packages) and SHA-256 generated offline. OSV.dev and KEV lookups were omitted — vulnerability score is Not Evaluated (N/A).",
        bannerFailed: "OSV.dev lookup failed ({err}): inventory ({n} packages) and SBOM preserved, but vulnerabilities were NOT evaluated (Score: N/A).",
        bannerPartial: "Partial check (OSV: {osv}, KEV: {kev}). The inventory ({n} packages) and the advisories found are kept. Part is still unchecked, so there is no score.",
        notEval: "Not evaluated", partialChip: "Partial coverage",
        vexBlocked: "OpenVEX export is disabled until a complete OSV/KEV evaluation runs.",
      },
      es: {
        diffPrev: "Diferencia respecto al escaneo anterior", score: "Nota de dependencias", activeVulns: "Avisos abiertos", bsi: "BSI TR-03183-2 Estructural (Auto)", critHigh: "Críticas/Altas", copyleft: "Revisión de licencias (Copyleft)", pkgs: "paq.", annex7: "Falta Expediente Anexo VII", annex5: "Falta Declaración Anexo V",
        noVulns: "No se encontraron vulnerabilidades conocidas en OSV.dev para estos {n} paquetes.",
        noVulnsOffline: "Modo solo local: se omitió la consulta a OSV.dev y KEV. Se generaron localmente el inventario ({n} paquetes) y la SBOM CycloneDX 1.6.",
        noVulnsFailed: "La consulta a OSV.dev falló ({err}). Se conservó el inventario ({n} paquetes) y la SBOM, pero NO se evaluaron vulnerabilidades.",
        noVulnsPartial: "No hay avisos en lo que se ha podido comprobar, pero la comprobación está incompleta: {err}. Que aquí haya cero no significa que no existan.",
        bannerOffline: "Modo solo local: SBOM CycloneDX 1.6 ({n} paquetes) y SHA-256 generados sin conexión. Se omitió la consulta OSV.dev/KEV — puntuación no evaluada (N/A).",
        bannerFailed: "Consulta OSV.dev fallida ({err}): inventario ({n} paquetes) y SBOM conservados, pero vulnerabilidades NO evaluadas (Puntuación: N/A).",
        bannerPartial: "Comprobación parcial (OSV: {osv}, KEV: {kev}). Se conservan el inventario ({n} paquetes) y los avisos encontrados. Falta una parte por comprobar, así que no hay puntuación.",
        notEval: "No evaluado", partialChip: "Cobertura parcial",
        vexBlocked: "La exportación OpenVEX está desactivada hasta completar una evaluación OSV/KEV completa.",
      },
      de: {
        diffPrev: "Vergleich zum vorherigen Scan", score: "Abhängigkeitsnote", activeVulns: "Offene Meldungen", bsi: "BSI TR-03183-2 Struktur (Auto)", critHigh: "Kritisch/Hoch", copyleft: "Lizenzprüfung (Copyleft)", pkgs: "Paket(e)", annex7: "Anhang-VII-Akte ausstehend", annex5: "Anhang-V-Erklärung ausstehend",
        noVulns: "Keine bekannten Schwachstellen in OSV.dev für diese {n} Pakete gefunden.",
        noVulnsOffline: "Nur-Lokal-Modus: OSV.dev- und KEV-Abfrage ausgelassen. Inventar ({n} Pakete) und CycloneDX-1.6-SBOM wurden lokal erstellt.",
        noVulnsFailed: "OSV.dev-Abfrage fehlgeschlagen ({err}). Inventar ({n} Pakete) und SBOM erhalten, aber Schwachstellen wurden NICHT geprüft.",
        noVulnsPartial: "Keine Meldungen im geprüften Teil, aber die Prüfung ist unvollständig: {err}. Null Meldungen heißt hier nicht, dass es keine gibt.",
        bannerOffline: "Nur-Lokal-Modus: CycloneDX-1.6-SBOM ({n} Pakete) und SHA-256 offline erstellt. OSV.dev/KEV ausgelassen — Bewertung: N/A.",
        bannerFailed: "OSV.dev-Abfrage fehlgeschlagen ({err}): Inventar ({n} Pakete) und SBOM erhalten, Schwachstellen NICHT geprüft (Wert: N/A).",
        bannerPartial: "Teilweise Prüfung (OSV: {osv}, KEV: {kev}). Inventar ({n} Pakete) und gefundene Meldungen bleiben erhalten. Ein Teil ist noch ungeprüft, daher gibt es keinen Wert.",
        notEval: "Nicht geprüft", partialChip: "Teilweise Abdeckung",
        vexBlocked: "OpenVEX-Export ist deaktiviert, bis eine vollständige OSV/KEV-Prüfung erfolgt.",
      },
      fr: {
        diffPrev: "Écart par rapport à l'analyse précédente", score: "Note des dépendances", activeVulns: "Avis ouverts", bsi: "BSI TR-03183-2 Structurel (Auto)", critHigh: "Critiques/Élevées", copyleft: "Revue des licences (Copyleft)", pkgs: "paq.", annex7: "Dossier Annexe VII en attente", annex5: "Déclaration Annexe V en attente",
        noVulns: "Aucune vulnérabilité connue trouvée dans OSV.dev pour ces {n} paquets.",
        noVulnsOffline: "Mode strictement local : la requête OSV.dev et KEV a été omise. L'inventaire ({n} paquets) et le SBOM CycloneDX 1.6 ont été générés localement.",
        noVulnsFailed: "Échec de la requête OSV.dev ({err}). L'inventaire ({n} paquets) et le SBOM sont conservés, mais les vulnérabilités n'ont PAS été évaluées.",
        noVulnsPartial: "Aucun avis dans la partie vérifiée, mais la vérification est incomplète : {err}. Zéro avis ici ne veut pas dire qu'il n'y en a pas.",
        bannerOffline: "Mode strictement local : SBOM CycloneDX 1.6 ({n} paquets) et SHA-256 générés hors ligne. Requêtes OSV.dev/KEV omises — score non évalué (N/A).",
        bannerFailed: "Échec OSV.dev ({err}) : inventaire ({n} paquets) et SBOM conservés, vulnérabilités NON évaluées (Score : N/A).",
        bannerPartial: "Vérification partielle (OSV : {osv}, KEV : {kev}). L'inventaire ({n} paquets) et les avis trouvés sont conservés. Une partie reste à vérifier, il n'y a donc pas de score.",
        notEval: "Non évalué", partialChip: "Couverture partielle",
        vexBlocked: "L'export OpenVEX est désactivé tant qu'une évaluation OSV/KEV complète n'est pas effectuée.",
      },
      it: {
        diffPrev: "Differenza rispetto alla scansione precedente", score: "Punteggio dipendenze", activeVulns: "Avvisi aperti", bsi: "BSI TR-03183-2 Strutturale (Auto)", critHigh: "Critiche/Alte", copyleft: "Revisione licenze (Copyleft)", pkgs: "pacc.", annex7: "Fascicolo Allegato VII in sospeso", annex5: "Dichiarazione Allegato V in sospeso",
        noVulns: "Nessuna vulnerabilità nota trovata su OSV.dev per questi {n} pacchetti.",
        noVulnsOffline: "Modalità solo locale: ricerca OSV.dev e KEV omessa. Inventario ({n} pacchetti) e SBOM CycloneDX 1.6 generati localmente.",
        noVulnsFailed: "Ricerca OSV.dev fallita ({err}). Inventario ({n} pacchetti) e SBOM conservati, ma le vulnerabilità NON sono state valutate.",
        noVulnsPartial: "Nessun avviso nella parte controllata, ma il controllo è incompleto: {err}. Zero avvisi qui non significa che non ce ne siano.",
        bannerOffline: "Modalità solo locale: SBOM CycloneDX 1.6 ({n} pacchetti) e SHA-256 generati offline. Ricerche OSV.dev/KEV omesse — punteggio non valutato (N/A).",
        bannerFailed: "Ricerca OSV.dev fallita ({err}): inventario ({n} pacchetti) e SBOM conservati, vulnerabilità NON valutate (Punteggio: N/A).",
        bannerPartial: "Controllo parziale (OSV: {osv}, KEV: {kev}). L'inventario ({n} pacchetti) e gli avvisi trovati sono conservati. Una parte resta da controllare, quindi non c'è un punteggio.",
        notEval: "Non valutato", partialChip: "Copertura parziale",
        vexBlocked: "L'esportazione OpenVEX è disattivata finché non viene completata una valutazione OSV/KEV.",
      },
      nl: {
        diffPrev: "Verschil t.o.v. vorige scan", score: "Afhankelijkheidsscore", activeVulns: "Open meldingen", bsi: "BSI TR-03183-2 Structureel (Auto)", critHigh: "Kritiek/Hoog", copyleft: "Licentiebeoordeling (Copyleft)", pkgs: "pakket(ten)", annex7: "Bijlage VII-dossier in behandeling", annex5: "Bijlage V-verklaring in behandeling",
        noVulns: "Geen bekende kwetsbaarheden gevonden in OSV.dev voor deze {n} pakketten.",
        noVulnsOffline: "Alleen-lokaalmodus: OSV.dev- en KEV-opzoeking overgeslagen. Inventaris ({n} pakketten) en CycloneDX 1.6 SBOM zijn lokaal gegenereerd.",
        noVulnsFailed: "OSV.dev-opzoeking mislukt ({err}). Inventaris ({n} pakketten) en SBOM behouden, maar kwetsbaarheden zijn NIET geëvalueerd.",
        noVulnsPartial: "Geen meldingen in het deel dat gecontroleerd kon worden, maar de controle is onvolledig: {err}. Nul meldingen betekent hier niet dat er geen zijn.",
        bannerOffline: "Alleen-lokaalmodus: CycloneDX 1.6 SBOM ({n} pakketten) en SHA-256 offline gegenereerd. OSV.dev/KEV overgeslagen — score niet geëvalueerd (N/A).",
        bannerFailed: "OSV.dev-opzoeking mislukt ({err}): inventaris ({n} pakketten) en SBOM behouden, kwetsbaarheden NIET geëvalueerd (Score: N/A).",
        bannerPartial: "Gedeeltelijke controle (OSV: {osv}, KEV: {kev}). De inventaris ({n} pakketten) en de gevonden meldingen blijven bewaard. Een deel is nog niet gecontroleerd, dus er is geen score.",
        notEval: "Niet geëvalueerd", partialChip: "Gedeeltelijke dekking",
        vexBlocked: "OpenVEX-export is uitgeschakeld totdat een volledige OSV/KEV-evaluatie is uitgevoerd.",
      },
    };
    const si = SCAN_I18N[currentLang] || SCAN_I18N.en;

    const EXAMPLE_TAG_I18N = { en: "[EXAMPLE] ", es: "[EJEMPLO] ", de: "[BEISPIEL] ", fr: "[EXEMPLE] ", it: "[ESEMPIO] ", nl: "[VOORBEELD] " };
  const demoPrefix = c.isDemo ? (EXAMPLE_TAG_I18N[currentLang] || "[EXAMPLE] ") : "";
    document.getElementById("scannedFileName").textContent = `${demoPrefix}${fileLabel(c.filename)}`;
    const filesRead = document.getElementById("scannedFiles");
    if (filesRead) {
      const read = c.names || [];
      filesRead.classList.toggle("hidden", read.length < 2);
      filesRead.innerHTML = `<strong>${escapeHtml(ut("filesRead"))}${colon()}</strong> <span translate="no">${read.map((n) => `<code>${escapeHtml(n)}</code>`).join(" ")}</span>`;
    }
    document.getElementById("scannedFileHash").textContent = c.digest;
    document.getElementById("scoreValue").textContent = scoreAvailable && typeof score === "number" ? `${score}` : "N/A";
    const ring = document.getElementById("gaugeRing");
    if (ring) {
      const circ = 314;
      if (scoreAvailable && typeof score === "number") {
        ring.style.strokeDashoffset = String(circ - (circ * score) / 100);
        ring.style.stroke = ringColour(active, score);
      } else {
        ring.style.strokeDashoffset = String(circ);
        ring.style.stroke = "#71717a";
      }
    }
    const osvHasCounts = osvSt === "complete" || osvSt === "partial";
    const kevHasCounts = kevSt === "complete" && osvHasCounts;
    document.getElementById("depCount").textContent = String(coverageOf(c).total);
    document.getElementById("vulnCount").textContent = osvHasCounts ? (osvSt === "partial" ? `${active.length}+` : String(active.length)) : "—";
    document.getElementById("critHighCount").textContent = osvHasCounts ? String(sevCounts.CRITICAL + sevCounts.HIGH) : "—";
    document.getElementById("kevHitCount").textContent = kevHasCounts ? String(kevHits.length) : "—";
    [["critHighCount", osvHasCounts && sevCounts.CRITICAL + sevCounts.HIGH], ["kevHitCount", kevHasCounts && kevHits.length]].forEach(([id, n]) => {
      const pill = document.getElementById(id).parentElement;
      if (pill) pill.classList.toggle("is-zero", !n);
    });

    const statusEl = document.getElementById("scanStatus");
    const osvSrc = ev.sources && ev.sources.osv ? ev.sources.osv : null;
    const osvCovTxt = osvSrc && typeof osvSrc.evaluatedDeps === "number" && typeof osvSrc.totalDeps === "number" && osvSrc.totalDeps > 0
      ? `${osvSrc.evaluatedDeps}/${osvSrc.totalDeps}`
      : "";
    if (statusEl) {
      const errTxt = showStored((osvSrc && osvSrc.error) || (ev.sources && ev.sources.kev && ev.sources.kev.error) || UI_TEXT.e_net[0]);
      const n = String(coverageOf(c).total);
      statusText = null;
      let banner = "";
      if (ev.overallStatus === "omitted_offline") banner = si.bannerOffline.replace("{n}", String(c.deps.length));
      else if (ev.overallStatus === "failed" || ev.overallStatus === "not_evaluated") banner = si.bannerFailed.replace("{err}", errTxt).replace("{n}", n);
      else if (ev.overallStatus === "partial") {
        const osvLbl = osvCovTxt ? `${ut(`st_${osvSt}`)} (${osvCovTxt})` : ut(`st_${osvSt}`);
        banner = si.bannerPartial.replace("{osv}", osvLbl).replace("{kev}", ut(`st_${kevSt}`)).replace("{n}", n);
        const why = [osvSrc, ev.sources && ev.sources.kev].map((x) => x && x.error && showStored(x.error)).filter(Boolean).join("; ");
        if (why) banner += ` ${why[0].toUpperCase()}${why.slice(1)}.`;
      }
      statusEl.textContent = singularize(banner);
      if (banner) statusEl.classList.remove("hidden");
      else statusEl.classList.add("hidden");
    }

    const notesEl = document.getElementById("scanNotes");
    if (notesEl) {
      const notes = scanNotes(c, true), groups = uncheckedGroups(c);
      notesEl.innerHTML = notes.length || groups.length
        ? `<h3>${escapeHtml(ut("notesHead"))}</h3>${groups.map(uncheckedHtml).join("")}${notes.length ? `<ul>${notes.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : ""}`
        : "";
      if (notes.length || groups.length) notesEl.classList.remove("hidden");
      else notesEl.classList.add("hidden");
    }

    // Every button below keeps the place of its advisory in this list, so it is put in order first.
    const sevOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, UNKNOWN: 4 };
    c.findings.sort((a, b) => ((b.isKev === true) - (a.isKev === true)) || ((sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9)));

    renderLookAlikes(c);
    renderAnswers(c);
    renderUpkeep(c);
    renderLicences(c);
    renderNextSteps(c);
    renderOtherProduct(c);

    const vexErrors = validateOpenVexFindings(c.findings, c.vexMeta || {});
    c.vexErrors = vexErrors;
    c.vex = ev.overallStatus === "complete" && !vexErrors.length ? buildOpenVex(c.productName, c.findings, c.vexMeta || {}) : null;

    const vexBtn = document.getElementById("downloadVexBtn");
    if (vexBtn) {
      // On Free web, this button opens a non-exportable OpenVEX v0.2 Pro Preview (never exports invalid VEX)
      vexBtn.disabled = false;
      vexBtn.title = ut("vexBtnTitle");
    }
    const csvBtnEl = document.getElementById("downloadCsvBtn");
    if (csvBtnEl) {
      // On Free web, this button opens a non-exportable Pro CSV Preview
      csvBtnEl.disabled = false;
      csvBtnEl.title = ut("csvBtnTitle");
    }

    const banner = document.getElementById("art14Banner");
    if (kevHits.length) {
      banner.classList.remove("hidden");
      const ids = Array.from(new Set(kevHits.map((k) => k.cve))).join(", ");
      banner.innerHTML = `<strong>${escapeHtml(ut("art14Head", { n: kevHits.length }))}</strong><br>${escapeHtml(ut("art14", { ids }))}`;
    } else {
      banner.classList.add("hidden");
    }

    const diffEl = document.getElementById("diffBanner");
    if (diffEl) {
      const parts = [];
      if (c.changes) parts.push(changesHtml(c.changes));
      if (c.keptDecisions) parts.push(`<p>${escapeHtml(ut("keptDecisions", { n: c.keptDecisions }))}</p>`);
      if (scoreAvailable && typeof score === "number" && c.prevScan && typeof c.prevScan.score === "number" && c.prevScan.evalStatus === "complete") {
        const dScore = score - c.prevScan.score;
        const dVulns = active.length - c.prevScan.vulns;
        // Nothing moved and the line above already says so: one sentence is enough.
        if (dScore || dVulns || !c.changes) parts.push(`<p><strong>${escapeHtml(si.diffPrev)} (${escapeHtml(fileLabel(c.prevScan.filename))})${colon()}</strong> ${escapeHtml(si.score)} ${c.prevScan.score} → <strong>${score}</strong> (${dScore >= 0 ? "+" : ""}${dScore}) · ${escapeHtml(si.activeVulns)} ${Number(c.prevScan.vulns)} → <strong>${active.length}</strong> (${dVulns > 0 ? "+" : ""}${dVulns})</p>`);
      }
      diffEl.innerHTML = parts.join("");
      if (parts.length) diffEl.classList.remove("hidden");
      else diffEl.classList.add("hidden");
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
      { ok: true, text: `${si.bsi}${colon()} ${bsi.passed}/${bsi.total} (CycloneDX 1.6)` },
      ...(copyleft.length ? [{ ok: false, text: `${si.copyleft}${colon()} ${copyleft.length} ${si.pkgs}` }] : []),
    ];
    const gapChips = document.getElementById("gapChips");
    if (gapChips) gapChips.innerHTML = chips.map((g) => `<span class="chip ${g.ok ? "ok" : ""}">${escapeHtml(g.text)}</span>`).join("");

    const tbody = document.getElementById("vulnTableBody");
    const pagerEl = document.getElementById("vulnPager");
    if (!c.findings.length) {
      const errTxt = showStored((ev.sources && ev.sources.osv && ev.sources.osv.error) || (ev.sources && ev.sources.kev && ev.sources.kev.error) || UI_TEXT.e_net[0]);
      let emptyMsg = si.noVulns.replace("{n}", String(c.deps.length));
      if (ev.overallStatus === "omitted_offline") emptyMsg = si.noVulnsOffline.replace("{n}", String(coverageOf(c).total));
      else if (ev.overallStatus === "failed") emptyMsg = si.noVulnsFailed.replace("{err}", errTxt).replace("{n}", String(coverageOf(c).total));
      else if (ev.overallStatus === "partial") emptyMsg = si.noVulnsPartial.replace("{err}", errTxt).replace("{n}", String(coverageOf(c).total));
      tbody.innerHTML = `<tr><td colspan="7" class="muted">${escapeHtml(singularize(emptyMsg))}</td></tr>`;
      if (pagerEl) { pagerEl.innerHTML = ""; pagerEl.classList.add("hidden"); }
    } else {
      const PAGE_SIZE = 50;
      const shown = filterFindings(c.findings, tableFilter.severity, tableFilter.query);
      const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
      c._page = Math.min(Math.max(1, c._page || 1), totalPages);
      const startIdx = (c._page - 1) * PAGE_SIZE;
      const endIdx = Math.min(shown.length, startIdx + PAGE_SIZE);
      const pageItems = shown.slice(startIdx, endIdx);
      tbody.innerHTML = pageItems.map((f) => {
        const idx = c.findings.indexOf(f);
        return findingRow(f, idx);
      }).join("");
      if (pagerEl) {
        if (totalPages > 1) {
          pagerEl.classList.remove("hidden");
          pagerEl.innerHTML = pagerHtml({ from: startIdx + 1, to: endIdx, n: shown.length, page: c._page, pages: totalPages });
          const turnPage = (step) => {
            c._page += step;
            renderScanMetricsAndTable();
            // The new page starts at its first advisory, for the eyes and for the keyboard.
            const title = document.querySelector(".table-card h3");
            if (!title) return;
            title.tabIndex = -1;
            title.focus({ preventScroll: true });
            title.closest(".table-card").scrollIntoView({ block: "start" });
          };
          pagerEl.querySelector("#vulnPrevPage")?.addEventListener("click", () => turnPage(-1));
          pagerEl.querySelector("#vulnNextPage")?.addEventListener("click", () => turnPage(1));
        } else {
          pagerEl.innerHTML = "";
          pagerEl.classList.add("hidden");
        }
      }
      tbody.querySelectorAll(".vex-select").forEach((sel) => {
        sel.addEventListener("change", (e) => {
          setTriage([Number(e.target.getAttribute("data-vex-idx"))], e.target.value);
        });
      });
      tbody.querySelectorAll("[data-decide]").forEach((b) => b.addEventListener("click", () => openDecide(Number(b.getAttribute("data-decide")))));
    }
    renderHistory();
  }

  /* ---- What suppliers say about a vulnerability: OpenVEX, CSAF and CycloneDX ---- */
  // CycloneDX names its reasons differently. Only those that mean the same as an OpenVEX one are translated.
  const CDX_REASONS = {
    code_not_present: "vulnerable_code_not_present", code_not_reachable: "vulnerable_code_not_in_execute_path",
    protected_by_compiler: "inline_mitigations_already_exist", protected_at_runtime: "inline_mitigations_already_exist", protected_by_mitigating_control: "inline_mitigations_already_exist",
  };
  const CDX_STATES = { exploitable: "affected", not_affected: "not_affected", false_positive: "not_affected", resolved: "fixed", resolved_with_pedigree: "fixed", in_triage: "under_investigation" };
  const CSAF_STATES = { first_affected: "affected", known_affected: "affected", last_affected: "affected", known_not_affected: "not_affected", first_fixed: "fixed", fixed: "fixed", under_investigation: "under_investigation" };
  const VEX_STATES = [...VEX_DECISIONS, "under_investigation"];
  const plainObj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const own = (map, key) => (typeof key === "string" && Object.prototype.hasOwnProperty.call(map, key) ? map[key] : "");
  const cut = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
  const isPurl = (v) => isText(v) && /^pkg:/i.test(v);

  // One spelling for the same package and version. Without a version there is nothing to compare.
  function purlKey(purl) {
    const p = parsePurl(purl);
    if (!p || !p.version) return "";
    const name = p.type === "pypi" ? p.name.toLowerCase().replace(/[-_.]+/g, "-") : p.name;
    return JSON.stringify([p.type, p.namespace, name, p.version.replace(/^v(?=\d)/, "")]);
  }

  function readOpenVex(doc, add) {
    const purlOf = (p) => (typeof p === "string" ? [p] : [plainObj(p)["@id"], plainObj(plainObj(p).identifiers).purl]).find(isPurl) || "";
    const nameOf = (p) => {
      const id = typeof p === "string" ? p : plainObj(p)["@id"], parts = parsePurl(id);
      return parts ? [[parts.namespace, parts.name].filter(Boolean).join("/"), parts.version].filter(Boolean).join(" ") : id;
    };
    for (const s of objects(doc.statements)) {
      const v = typeof s.vulnerability === "string" ? { name: s.vulnerability } : plainObj(s.vulnerability);
      const said = {
        ids: [v.name, typeof v["@id"] === "string" ? v["@id"].split("/").pop() : "", ...texts(v.aliases)], status: s.status, why: s.justification,
        text: [s.impact_statement, s.action_statement, s.status_notes].filter(isText).join(" "), by: doc.author, at: s.last_updated || s.timestamp || doc.last_updated || doc.timestamp,
      };
      const list = Array.isArray(s.products) ? s.products : [], whole = list.filter((p) => !objects(plainObj(p).subcomponents).length);
      if (whole.length) add({ ...said, purls: whole.map(purlOf) });
      for (const p of list) if (!whole.includes(p)) add({ ...said, purls: p.subcomponents.map(purlOf), inside: nameOf(p) });
    }
  }

  function readCsaf(doc, add) {
    const head = plainObj(doc.document), tree = plainObj(doc.product_tree), products = new Map(), groups = new Map();
    const product = (p, more) => {
      if (isText(plainObj(p).product_id)) products.set(p.product_id, { name: p.name, purl: plainObj(p.product_identification_helper).purl, ...more });
    };
    const walk = (list, depth) => { for (const b of objects(list)) { product(b.product); if (depth < 40) walk(b.branches, depth + 1); } };
    walk(tree.branches, 0);
    objects(tree.full_product_names).forEach((p) => product(p));
    for (const r of objects(tree.relationships)) {
      const part = products.get(r.product_reference), whole = products.get(r.relates_to_product_reference), full = plainObj(r.full_product_name);
      product(full, { purl: plainObj(full.product_identification_helper).purl || (part && part.purl), inside: whole && whole.name });
    }
    objects(tree.product_groups).forEach((g) => groups.set(g.group_id, texts(g.product_ids)));
    const covers = (x, id) => texts(x.product_ids).includes(id) || texts(x.group_ids).some((g) => (groups.get(g) || []).includes(id));
    for (const v of objects(doc.vulnerabilities)) {
      for (const [key, status] of Object.entries(CSAF_STATES)) for (const id of texts(plainObj(v.product_status)[key])) {
        const p = products.get(id) || {}, flag = objects(v.flags).find((x) => covers(x, id));
        const told = status === "not_affected" ? objects(v.threats).filter((x) => x.category === "impact") : status === "affected" ? objects(v.remediations) : [];
        add({
          ids: [v.cve, ...objects(v.ids).map((x) => x.text)], purls: [p.purl], inside: p.inside, status, why: flag && flag.label,
          text: told.filter((x) => covers(x, id)).map((x) => x.details).filter(isText).join(" "),
          by: plainObj(head.publisher).name, at: plainObj(head.tracking).current_release_date,
        });
      }
    }
  }

  function readCdxAnswers(doc, add) {
    const meta = plainObj(doc.metadata), parts = new Map();
    const walk = (list, depth) => { for (const c of objects(list)) { if (isText(c["bom-ref"])) parts.set(c["bom-ref"], c); if (depth < 40) walk(c.components, depth + 1); } };
    walk([meta.component], 0);
    walk(doc.components, 0);
    const by = [meta.supplier, meta.manufacturer, meta.manufacture, ...objects(meta.authors)].map((x) => plainObj(x).name).find(isText);
    for (const v of objects(doc.vulnerabilities)) {
      const said = plainObj(v.analysis), status = own(CDX_STATES, said.state);
      if (!status) continue;
      const purls = objects(v.affects).map((a) => {
        const c = parts.get(a.ref), purl = c ? c.purl : a.ref, p = isPurl(purl) && parsePurl(purl), listed = objects(a.versions);
        // A list of versions narrows the answer: keep it only when it names this very version.
        return p && (!listed.length || listed.some((x) => x.version === p.version && (!x.status || x.status === "affected"))) ? purl : "";
      });
      add({ ids: [v.id, ...objects(v.references).map((r) => r.id)], purls, status, why: own(CDX_REASONS, said.justification), text: said.detail || v.workaround, by, at: said.lastUpdated || meta.timestamp });
    }
  }

  // "alone" is false when the file is also a package list. Files that say nothing about a vulnerability give null.
  function vexFile(text) {
    if (typeof text !== "string" || !/"statements"|"csaf_version"|"analysis"/.test(text)) return null;
    let doc;
    try { doc = plainObj(JSON.parse(text.replace(/^\uFEFF/, ""))); } catch (_) { return null; }
    const list = [];
    const add = (s) => {
      const ids = Array.from(new Set(s.ids.map((id) => cut(id, 80)).filter(Boolean))), purls = s.purls.filter(isPurl);
      if (!ids.length || !VEX_STATES.includes(s.status)) return;
      const at = Date.parse(s.at);
      list.push({
        ids, purls, keys: purls.map(purlKey).filter(Boolean), inside: cut(s.inside, 120), status: s.status,
        why: s.status === "not_affected" && VALID_VEX_JUSTIFICATIONS.has(s.why) ? s.why : "",
        text: cut(s.text, REASON_MAX), by: cut(s.by, 120), at: Number.isFinite(at) ? new Date(at).toISOString() : "",
      });
    };
    if ([].concat(doc["@context"]).some((x) => isText(x) && x.includes("openvex"))) readOpenVex(doc, add);
    else if (isText(plainObj(doc.document).csaf_version)) readCsaf(doc, add);
    else if (doc.bomFormat === "CycloneDX") { readCdxAnswers(doc, add); if (!list.length) return null; }
    else return null;
    return { list, alone: doc.bomFormat !== "CycloneDX" || !objects(doc.components).length };
  }

  const readVex = (text) => { const r = vexFile(text); return r && r.list; };

  // Answers about exactly this package, version and vulnerability: the newest one of each author and product.
  function answersFor(f, answers) {
    if (!answers || !answers.length) return [];
    const ids = findingIds(f).map((id) => id.toUpperCase()), key = purlKey(f.purl), seen = new Set();
    if (!key) return [];
    return answers.filter((a) => a.keys.includes(key) && a.ids.some((id) => ids.includes(id.toUpperCase()))).reverse()
      .sort((a, b) => b.at.localeCompare(a.at))
      .filter((a) => { const who = JSON.stringify([a.by, a.inside]); return !seen.has(who) && Boolean(seen.add(who)); });
  }

  const answerWho = (a) => a.by || ut("vsNoName");
  const answerSays = (a) => ut("vsSays", { by: answerWho(a), status: ut(VEX_WORDS[a.status]) });
  // "Not affected" needs a reason that others can check, and "in triage" is not an answer yet.
  const canUse = (a) => a.status === "affected" || a.status === "fixed" || (a.status === "not_affected" && Boolean(a.why));

  function useAnswer(i, k) {
    const c = lastScanContext, a = c && c.findings[i] && answersFor(c.findings[i], c.answers)[k];
    if (!a || !canUse(a)) return;
    const when = a.at ? ` (${a.at.slice(0, 10)})` : "";
    setTriage([i], a.status, a.why, [ut("vsNote", { by: answerWho(a), when }), a.inside ? ut("vsNoteIn", { p: a.inside }) : "", a.text].filter(Boolean).join(" "));
  }

  function answerHtml(a, k) {
    const why = a.why ? ut(`heW_${a.why}`) : "";
    return `<div class="he-result he-said" data-state="${a.status}"><strong>${escapeHtml(answerSays(a))}</strong>
      ${[why, a.text].filter(Boolean).map((t) => `<p>${escapeHtml(t)}</p>`).join("")}
      ${a.inside ? `<p class="muted small">${escapeHtml(ut("vsInside", { p: a.inside }))}</p>` : ""}${a.at ? `<p class="muted small">${escapeHtml(a.at.slice(0, 10))}</p>` : ""}
      ${canUse(a) ? `<button type="button" class="btn btn-secondary btn-sm" data-answer="${k}">${escapeHtml(ut("vsUse"))}</button>` : a.status === "not_affected" ? `<p class="muted small">${escapeHtml(ut("vsNoWhy"))}</p>` : ""}</div>`;
  }

  const earlierSays = (e) => ut("epSays", { v: e.version, status: ut(VEX_WORDS[e.status]) });
  const earlierWhy = (e) => [e.why ? ut(`heW_${e.why}`) : "", e.how].filter(Boolean);
  const canReuse = (e) => e.status === "affected" || earlierWhy(e).length > 0;

  function useEarlier(i) {
    const e = lastScanContext?.findings[i]?.earlier;
    if (e && canReuse(e)) setTriage([i], e.status, e.why || "", e.how || "");
  }

  function earlierHtml(e) {
    return `<div class="he-result he-said" data-state="${e.status}"><strong>${escapeHtml(earlierSays(e))}</strong>${earlierWhy(e).map((t) => `<p>${escapeHtml(t)}</p>`).join("")}
      ${canReuse(e) ? `<button type="button" class="btn btn-secondary btn-sm" data-earlier>${escapeHtml(ut("epUse"))}</button>` : ""}</div>`;
  }

  function earlierListHtml(c, titleId) {
    const most = 8, rows = [];
    c.findings.forEach((f, i) => {
      if (!f.earlier || f.vexStatus !== "under_investigation") return;
      rows.push(`<li><p><b translate="no">${escapeHtml(f.package)} ${escapeHtml(f.version)}</b> <span translate="no">${escapeHtml(f.cve)}</span></p>
        <p>${[earlierSays(f.earlier), ...earlierWhy(f.earlier)].map(escapeHtml).join("<br>")}</p>
        <button type="button" class="btn btn-secondary btn-sm" data-decide="${i}" aria-label="${escapeHtml(`${ut("vsReview")}: ${f.cve}`)}">${escapeHtml(ut("vsReview"))}</button></li>`);
    });
    if (!rows.length) return "";
    return `<h3${titleId ? ` id="${titleId}"` : ""}>${escapeHtml(ut("epHead"))}</h3><p>${escapeHtml(ut("epWhy"))}</p><ul>${rows.slice(0, most).join("")}</ul>
      ${rows.length > most ? `<details><summary>${escapeHtml(ut("more", { n: rows.length - most }))}</summary><ul>${rows.slice(most).join("")}</ul></details>` : ""}`;
  }

  function answersHtml(c) {
    if (!c.answers || !c.answers.length) return "";
    const most = 8, used = new Set(), rows = [];
    let matched = 0;
    const keysOf = new Set(c.findings.map((f) => purlKey(f.purl)));
    const near = c.answers.filter((a) => a.keys.some((k) => keysOf.has(k)));
    c.findings.forEach((f, i) => {
      const ids = findingIds(f).map((id) => id.toUpperCase()), key = purlKey(f.purl);
      near.forEach((a) => { if (a.keys.includes(key) && a.ids.some((id) => ids.includes(id.toUpperCase()))) used.add(a); });
      const list = answersFor(f, near);
      if (!list.length) return;
      matched++;
      if (f.vexStatus !== "under_investigation") return;
      rows.push(`<li><p><b translate="no">${escapeHtml(f.package)} ${escapeHtml(f.version)}</b> <span translate="no">${escapeHtml(f.cve)}</span></p>
        <p>${list.map((a) => escapeHtml(answerSays(a))).join("<br>")}</p>
        <button type="button" class="btn btn-secondary btn-sm" data-decide="${i}" aria-label="${escapeHtml(`${ut("vsReview")}: ${f.cve}`)}">${escapeHtml(ut("vsReview"))}</button></li>`);
    });
    const rest = c.answers.length - used.size, list = (part) => `<ul>${part.join("")}</ul>`;
    return `<h3 id="vexHead">${escapeHtml(ut("vsHead"))}</h3><p>${escapeHtml(ut("vsWhy"))}</p>
      ${rows.length ? list(rows.slice(0, most)) : `<p><strong>${escapeHtml(ut(matched ? "vsAll" : "vsNone"))}</strong></p>`}
      ${rows.length > most ? `<details><summary>${escapeHtml(ut("more", { n: rows.length - most }))}</summary>${list(rows.slice(most))}</details>` : ""}
      ${rest ? `<p class="muted small">${escapeHtml(ut("vsRest", { n: rest }))}</p>` : ""}`;
  }

  function renderAnswers(c) {
    const box = document.getElementById("vexBox");
    if (!box) return;
    const said = answersHtml(c);
    box.innerHTML = said + earlierListHtml(c, said ? "" : "vexHead");
    box.classList.toggle("hidden", !box.innerHTML);
    box.querySelectorAll("[data-decide]").forEach((b) => b.addEventListener("click", () => openDecide(Number(b.getAttribute("data-decide")))));
  }

  const addAnswers = (old, more) => {
    const seen = new Set();
    return [...(old || []), ...more].filter((a) => { const k = JSON.stringify(a); return !seen.has(k) && Boolean(seen.add(k)); });
  };

  // A file with answers alone belongs to the scan on screen: nothing is asked again.
  function answersAlone(files, answers) {
    const c = lastScanContext, label = files.join(", ");
    if (!c) { setStatus(() => ut("vsFirst", { file: label })); return; }
    c.answers = addAnswers(c.answers, answers);
    renderScanMetricsAndTable();
    setStatus(() => ut("vsDone", { file: label, n: c.findings.filter((f) => answersFor(f, c.answers).length).length }));
    document.getElementById("vexBox")?.scrollIntoView?.({ block: "start" });
  }

  // One place saves a decision, whether it comes from the list or from the questions.
  function setTriage(indexes, status, justification = "", evidence = "") {
    const c = lastScanContext, changed = c ? indexes.map((i) => c.findings[i]).filter(Boolean) : [];
    if (!changed.length) return;
    for (const f of changed) Object.assign(f, { vexStatus: status, vexJustification: justification, vexEvidence: evidence.trim().slice(0, REASON_MAX) });
    c.triageUpdated = true;
    renderScanMetricsAndTable();
    if (c.isDemo) return;
    // Update the saved entry of this scan, if there is one, without attaching removed scans again.
    try {
      const list = loadHistory();
      const hit = list.find((h) => h && h.projectId === c.projectId && h.filename === c.filename && h.ts === c.scannedAt);
      if (hit) {
        hit.vulns = c.findings.filter((x) => x.vexStatus !== "not_affected" && x.vexStatus !== "fixed").length;
        hit.kev = c.kevHits.length;
        hit.score = c.score;
        hit.sev = c.sevCounts;
        hit.triageUpdated = true;
        for (const f of changed) {
          const own = hit.found && objects(hit.found.items).find((o) => o.eco === f.ecosystem && o.name === f.package && o.version === f.version && sharesId(texts(o.ids), findingIds(f)));
          if (!own) continue;
          delete own.vex; delete own.why; delete own.how;
          if (VEX_DECISIONS.includes(status)) Object.assign(own, { vex: status }, reasonOf(f));
        }
        localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
        renderHistory();
      }
    } catch (_) {}
    window.dispatchEvent(new CustomEvent("cracomply:scan-triage-updated", { detail: c }));
  }

  // The answer that rules a finding out, and the OpenVEX reason it stands for.
  const DECIDE = [
    ["in", "no", "component_not_present"],
    ["used", "no", "vulnerable_code_not_in_execute_path"],
    ["reach", "no", "vulnerable_code_cannot_be_controlled_by_adversary"],
    ["guard", "yes", "inline_mitigations_already_exist"],
  ];

  function decide(answers) {
    const shown = [], open = [];
    for (const [key, clears, justification] of DECIDE) {
      shown.push(key);
      if (!answers[key]) return { status: null, justification: "", shown, open };
      if (answers[key] === clears) return { status: "not_affected", justification, shown, open: [] };
      if (answers[key] === "unsure") open.push(key);
    }
    return { status: open.length ? "under_investigation" : "affected", justification: "", shown, open };
  }

  function reasonHtml(f) {
    const text = [VALID_VEX_JUSTIFICATIONS.has(f.vexJustification) ? ut(`heW_${f.vexJustification}`) : "", f.vexEvidence].filter(Boolean).join(" ");
    return text ? `<p class="he-reason">${escapeHtml(text)}</p>` : "";
  }

  function decideHtml(f, others, answers = [], c = null) {
    const seen = codeLine(c, f);
    const option = (key, value, label) => `<label><input type="radio" name="he_${key}" value="${value}"><span>${escapeHtml(ut(label))}</span></label>`;
    return `<p class="muted">${escapeHtml(ut(seen ? "heIntroCode" : "heIntro", { p: `${f.package} ${f.version}` }))} <a href="https://osv.dev/vulnerability/${encodeURIComponent(f.id)}" target="_blank" rel="noopener">${escapeHtml(ut("heAdv"))}</a></p>${seen ? `
      <p class="he-code">${escapeHtml(seen)}</p>` : ""}
      ${answers.map(answerHtml).join("")}${f.earlier && f.vexStatus === "under_investigation" ? earlierHtml(f.earlier) : ""}
      ${DECIDE.map(([key]) => `<fieldset class="he-q" data-q="${key}" hidden><legend>${escapeHtml(ut(`heQ_${key}`))}</legend><p class="muted small">${escapeHtml(ut(`heH_${key}`))}</p><div class="he-opts">${option(key, "yes", "heYes")}${option(key, "no", "no")}${option(key, "unsure", "heUnsure")}</div></fieldset>`).join("")}
      <div id="decideResult" role="status"></div>
      <div id="decideSave" hidden>
        <label for="decideHow">${escapeHtml(ut("heEvid"))}</label><p class="muted small" id="decideHowHint">${escapeHtml(ut("heEvidH"))}</p>
        <textarea class="input" id="decideHow" rows="3" maxlength="${REASON_MAX}" aria-describedby="decideHowHint decideNeed">${escapeHtml(f.vexEvidence || "")}</textarea>
        <p id="decideNeed" class="he-need" role="alert"></p>
        ${others ? `<label class="he-all" hidden><input type="checkbox" id="decideAll"><span>${escapeHtml(ut("heAll", { n: others }))}</span></label>` : ""}
        <button type="button" class="btn btn-white" id="decideOk">${escapeHtml(ut("heSave"))}</button>
      </div>`;
  }

  function openDecide(i) {
    const c = lastScanContext, f = c && c.findings[i], modal = document.getElementById("decideModal"), body = document.getElementById("decideBody");
    if (!f || !modal || !body) return;
    // A package that is not delivered clears all its advisories, so the rest can be settled at once.
    const rest = c.findings.map((x, k) => (k !== i && x.package === f.package && x.version === f.version && x.ecosystem === f.ecosystem && x.vexStatus === "under_investigation" ? k : -1)).filter((k) => k >= 0);
    document.getElementById("decideTitle").textContent = ut("heTitle", { id: f.cve });
    body.innerHTML = decideHtml(f, rest.length, answersFor(f, c.answers), c);
    const $ = (q) => body.querySelector(q), all = $(".he-all"), how = $("#decideHow"), need = $("#decideNeed");
    let now = null;
    const settle = (save) => {
      const before = decideButtons().map((b) => b.getAttribute("data-decide"));
      save();
      closeDecide();
      setTimeout(() => { // the plan and the table are drawn again first
        const seen = decideButtons(), next = nextDecision(before, seen.map((b) => b.getAttribute("data-decide")), String(i));
        const to = seen.find((b) => b.getAttribute("data-decide") === next) || document.getElementById("planAside");
        if (to) to.focus();
      }, 60);
    };
    const paint = () => {
      const answers = {};
      body.querySelectorAll("input[type=radio]:checked").forEach((r) => { answers[r.name.slice(3)] = r.value; });
      now = decide(answers);
      body.querySelectorAll(".he-q").forEach((q) => { q.hidden = !now.shown.includes(q.getAttribute("data-q")); });
      $("#decideSave").hidden = !now.status;
      if (all) all.hidden = now.justification !== "component_not_present";
      need.textContent = "";
      const why = now.justification ? [ut(`heW_${now.justification}`)] : now.status === "affected" ? [ut("heFix"), ...(f.isKev === true ? [ut("heKev")] : [])] : [];
      $("#decideResult").innerHTML = !now.status ? "" : `<div class="he-result" data-state="${now.status}"><strong>${escapeHtml(ut(`heR_${now.status}`))}</strong>${why.map((w) => `<p>${escapeHtml(w)}</p>`).join("")}${now.open.length ? `<ul>${now.open.map((k) => `<li>${escapeHtml(ut(`heQ_${k}`))}</li>`).join("")}</ul>` : ""}</div>`;
    };
    body.onchange = (e) => { if (e.target.type === "radio") paint(); };
    how.addEventListener("input", () => { need.textContent = ""; });
    $("#decideOk").addEventListener("click", () => {
      if (now.status === "not_affected" && !how.value.trim()) { need.textContent = ut("heNeed"); how.focus(); return; }
      const both = all && !all.hidden && $("#decideAll").checked;
      settle(() => setTriage(both ? [i, ...rest] : [i], now.status, now.justification, how.value));
    });
    body.querySelectorAll("[data-answer]").forEach((b) => b.addEventListener("click", () => settle(() => useAnswer(i, Number(b.getAttribute("data-answer"))))));
    $("[data-earlier]")?.addEventListener("click", () => settle(() => useEarlier(i)));
    paint();
    modal.classList.remove("hidden");
  }

  const decideButtons = () => [...document.querySelectorAll("[data-decide]")].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== "hidden");

  // Where the keyboard goes after a decision: the same advisory, the next one if it left the list, or nowhere.
  function nextDecision(before, after, own) {
    if (after.includes(own)) return own;
    const rest = before.slice(before.indexOf(own) + 1).concat(before.slice(0, Math.max(0, before.indexOf(own))).reverse());
    return rest.find((k) => after.includes(k)) || null;
  }

  function closeDecide() { const m = document.getElementById("decideModal"); if (m) m.classList.add("hidden"); }

  async function scanEntries(entries, pinnedOpts = null) {
    const inheritOp = pinnedOpts && pinnedOpts.inheritOperation ? pinnedOpts.inheritOperation : null;
    if (scanInFlight && !inheritOp) return;
    const given = entries;
    const read = entries.map((e) => ({ e, vex: vexFile(e.text) })), supplied = read.flatMap((r) => (r.vex ? r.vex.list : []));
    entries = read.filter((r) => !(r.vex && r.vex.alone)).map((r) => r.e);
    if (read.length && !entries.length) {
      if (inheritOp) { activeScanMeta = null; activeScanAbort = null; scanInFlight = false; setCancelBtnVisible(false); }
      answersAlone(read.map((r) => r.e.name), supplied);
      return;
    }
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
    showSbomChecks([]);
    previewRerender = null; // the open preview belongs to the previous scan
    document.getElementById("freeProPreviewBox")?.classList.add("hidden");
    setCancelBtnVisible(true);

    const isInvalidated = () => (
      mySeq !== scanSeq ||
      runMeta.cancelled ||
      runMeta.staleProject ||
      !isSameProjectMeta(pinnedProject, getActiveProjectMeta())
    );
    const projLabel = pinnedProject ? `${pinnedProject.name} v${pinnedProject.version}` : ut("workspace");

    try {
      // Deterministic sorted order by filename for reproducible aggregate digest
      const again = (pinnedOpts && pinnedOpts.recheck) || null;
      const saved = again && again.inventory;
      const sortedEntries = entries.slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
      const merged = new Map();
      const names = [];
      const allUnpinned = [];
      const allWarnings = Array.isArray(pinnedOpts && pinnedOpts.extraWarnings) ? pinnedOpts.extraWarnings.slice() : [];
      const fileDigests = [];
      let hinted = 0, readable = 0, conflicts = 0;
      const partials = new Map();
      for (const item of sortedEntries) {
        names.push(item.name);
        const parsed = parseManifestDetailed(item.name, item.text);
        if (parsed.supported) readable++;
        if (parsed.conflict) conflicts++;
        if (parsed.unpinned.length) allUnpinned.push(...parsed.unpinned);
        const hint = parsed.deps.length || parsed.conflict ? null : lockHint(item.name, sortedEntries.map((e) => e.name));
        if (hint || parsed.conflict || (!parsed.deps.length && parsed.warnings.some((x) => x.includes("Create the full list with this command")))) hinted++;
        if (hint !== null) allWarnings.push(...(hint ? [hint] : []));
        else if (parsed.warnings.length) allWarnings.push(...parsed.warnings);
        const partial = parsed.deps.length ? declaredHint(item.name, sortedEntries.map((e) => e.name)) : "";
        if (partial) partials.set(partial.slice(item.name.length), partial);
        for (const d of parsed.deps) {
          const key = d.purl || `${d.ecosystem}|${d.group || ""}|${d.name}|${d.version}`;
          const prev = merged.get(key);
          const places = sortedEntries.length > 1 || item.name.includes("/")
            ? { places: [...((prev && prev.places) || []), { file: item.name, direct: d.direct, manager: d.manager }] } : {};
          // Direct in any file wins; it is only a development package when it is one everywhere.
          merged.set(key, prev ? {
            ...prev, ...places, license: prev.license || d.license,
            ...(prev.direct !== undefined || d.direct !== undefined ? { direct: Boolean(prev.direct || d.direct) } : {}),
            dev: devOf(prev.dev, d.dev),
            ...(d.withdrawn ? { withdrawn: d.withdrawn } : {}),
            ...(d.via && (!prev.via || d.via.path.length < prev.via.path.length) ? { via: d.via } : {}),
          } : { ...d, ...places });
        }
      }
      allWarnings.push(...partials.values());
      if (Array.from(merged.values()).some((d) => isRepoName(d.osvName) || d.ecosystem === "conan" || d.ecosystem === "vcpkg")) allWarnings.push(ut("w_cpp", {}, "en"));
      if (saved) {
        names.push(...saved.names);
        allUnpinned.push(...saved.unpinned);
        allWarnings.push(...saved.warnings);
        fileDigests.push(...saved.files);
        saved.deps.forEach((d, i) => merged.set(i, d));
      }
      const quality = sortedEntries.map((e) => assessSbom(e.name, e.text)).filter(Boolean);
      const listed = Array.from(merged.values());
      const isPrivate = privateNameTest(readPrivateNames());
      const deps = listed.map((d) => (d.evaluable !== false && isPrivate(d)
        ? { ...d, evaluable: false, keptPrivate: true, nonEvaluableReason: "Name kept private: not queried on OSV.dev" }
        : d));
      const evaluableDeps = deps.filter((d) => d.evaluable !== false);
      const nonEvaluableDeps = deps.filter((d) => d.evaluable === false);
      const label = (pinnedOpts && pinnedOpts.label) || (again && again.filename)
        || (names.length > 1 ? `${names.length} manifests (${(pinnedOpts && pinnedOpts.repoName) || names.slice(0, 2).join(" + ")})` : names[0]);
      if (!deps.length) {
        const unknownType = names.length === 1 && allWarnings.length === 1 && allWarnings[0] === `Unsupported manifest format: ${names[0]}`;
        const skipped = { unpinned: allUnpinned, warnings: unknownType ? [] : allWarnings };
        showSbomChecks(quality.map((q) => ({ ...q, open: true })), false);
        setStatus(() => [unknownType && isArchive(names[0]) ? ut("notReadZip", { file: fileLabel(label) }) : unknownType ? ut("notRead", { file: fileLabel(label), formats: SUPPORTED_FILES }) : uncheckedGroups(skipped).length ? ut("ucNoExact", { file: fileLabel(label) }) : hinted && hinted === names.length ? "" : readable && readable === names.length && !allWarnings.length ? ut("noPackages", { file: fileLabel(label) }) : ut("noDeps", { file: fileLabel(label), formats: SUPPORTED_FILES }), ...scanNotes(skipped), ...uncheckedGroups(skipped).map((g) => (g.command ? `${g.text} ${g.command}` : g.text))].join(" "));
        return;
      }

      const P = pg();
      status.textContent = singularize((startedStrictLocal ? P.localRun : P.connRun).replace("{n}", String(deps.length)))
        .replace("{file}", fileLabel(label));

      for (const item of sortedEntries) {
        const bytes = item.bytes instanceof Uint8Array ? item.bytes : new TextEncoder().encode(String(item.text || ""));
        const h = await sha256Bytes(bytes);
        fileDigests.push({ file: item.name, sha256: h, bytes: bytes.length });
      }
      const digest = saved ? saved.digest : fileDigests.length === 1
        ? fileDigests[0].sha256
        : await sha256Hex(fileDigests.map((x) => `${x.file}:${x.sha256}`).join("\n"));

      if (isInvalidated()) {
        if (!runMeta.cancelled && status) {
          status.textContent = pg().staleProj.replace("{proj}", projLabel);
          status.classList.remove("hidden");
        }
        return;
      }

      const metas = sortedEntries.map((e) => manifestMeta(String(e.name || ""), e.text));
      const own = saved ? { ...saved.own } : metas.length > 1 && pinnedOpts && pinnedOpts.repoName ? { name: null, version: null } : sharedMeta(metas);
      own.name = own.name || (pinnedOpts && pinnedOpts.repoName) || null;
      const productName = isDemo ? `${names[0].replace(/\.[^.]+$/, "")}-demo` : (pinnedProject ? pinnedProject.name : (own.name || names[0].replace(/\.[^.]+$/, "")));
      const productVersion = isDemo ? null : (pinnedProject ? pinnedProject.version : own.version);
      const sbom = buildCycloneDx(productName, deps, {
        projectName: isDemo ? `${names[0].replace(/\.[^.]+$/, "")} [DEMO]` : (pinnedProject ? pinnedProject.name : productName),
        projectVersion: productVersion,
        isDemo,
      });
      const bsi = validateBsiTr03183(sbom);

      const findings = [];
      const osvBatchesTotal = Math.ceil(evaluableDeps.length / 100);
      let osvBatchesOk = 0;
      let evaluatedDeps = 0;
      const osvErrors = [];
      const checkedKeys = new Set();
      const rawIds = [];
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
                return { ok: false, error: lookupReason(err) };
              }
              const baseDelay = typeof window.CRACOMPLY_OSV_RETRY_DELAY_MS === "number" ? window.CRACOMPLY_OSV_RETRY_DELAY_MS : 250;
              if (baseDelay > 0) await sleepMs(baseDelay * (attempt + 1));
            }
          }
          return { ok: false, error: lookupReason(lastErr) };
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
            osvErrors.push(PROGRESS_I18N.en.switchedLocal);
            break;
          }
          const chunk = evaluableDeps.slice(i, i + 100);
          showProgress("connBatch", evaluatedDeps, evaluableDeps.length);

          const items = chunk.map((dep) => ({ dep, pageToken: null, seenTokens: new Set(), pages: 0, ok: false, vulns: [] }));
          let pending = items.slice();
          let switchedDuringChunk = false;
          while (pending.length > 0) {
            const queries = pending.map((p) => {
              const q = osvQuery(p.dep.osvName || p.dep.name, p.dep.ecosystem, p.dep.osvVersion || p.dep.version);
              if (p.pageToken) q.page_token = p.pageToken;
              return q;
            });
            const res = await fetchOsvBatchWithRetry(queries);
            if (res.aborted) return;
            if (res.switchedLocal) {
              osvErrors.push(PROGRESS_I18N.en.switchedLocal);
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
            if (item.ok) checkedKeys.add(pkgKey(dep.ecosystem, dep.name, dep.version));
            for (const v of item.vulns) {
              const dedupKey = `${dep.ecosystem}|${dep.name}|${dep.version}|${v.id}`;
              if (seenFindings.has(dedupKey)) continue;
              seenFindings.add(dedupKey);
              rawIds.push({ eco: dep.ecosystem, name: dep.name, id: v.id });
              const vidUpper = String(v.id || "").toUpperCase();
              const kevMatch = kevLoadState.status === "complete"
                ? (kevSet.has(vidUpper) ? true : (kevIncomplete ? null : false))
                : null;
              findings.push({
                package: dep.name,
                version: dep.version,
                ecosystem: dep.ecosystem,
                ...(dep.osvName ? { osvName: dep.osvName, osvVersion: dep.osvVersion } : {}),
                direct: dep.direct,
                dev: dep.dev,
                manager: dep.manager,
                ...(dep.places ? { places: dep.places } : {}),
                ...(dep.via && dep.direct !== true ? { via: dep.via } : {}),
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
          showProgress("connDetail", 0, new Set(findings.map((f) => f.id)).size);
          enrichment = await enrichAdvisories(findings, abortCtrl.signal, (done, total) => {
            // Ten steps at most: the line is also read aloud.
            const moved = Math.floor((done / total) * 10) > Math.floor(((done - 1) / total) * 10);
            if (moved && !isInvalidated() && !runMeta.switchedToLocal) showProgress("connDetail", done, total);
          });
          if (isInvalidated()) return;
          findings.splice(0, findings.length, ...mergeAliasedFindings(findings));
          const stopped = () => isInvalidated() || runMeta.switchedToLocal || isStrictLocalNow();
          if (!stopped()) showProgress("connTargets");
          if (!stopped()) await Promise.all([attachEpss(findings, abortCtrl.signal), checkTargets(findings, fetchOsvBatchWithRetry, stopped, abortCtrl.signal)]);
          if (isInvalidated()) return;
        } else if (findings.length && (runMeta.switchedToLocal || isStrictLocalNow())) {
          enrichment = { status: "partial", succeeded: 0, total: findings.length, error: PROGRESS_I18N.en.switchedLocal };
        }
      }

      if (isInvalidated()) return;

      const excludedFilesCount = saved ? saved.excluded : Number((pinnedOpts && pinnedOpts.excludedFilesCount) || 0) + conflicts;
      const evaluation = buildEvaluationStatus({
        strictLocal: effectiveStrictLocal,
        depsCount: evaluableDeps.length,
        inventoriedCount: deps.length,
        nonEvaluableCount: nonEvaluableDeps.length,
        privateCount: nonEvaluableDeps.filter((d) => d.keptPrivate).length,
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
        isFictional: false,
      };

      // A GitHub scan is identified by owner-repo in its label; a local file, by the name written inside it.
      const ids = metas.map((m) => m.name);
      const identity = again ? again.identity : pinnedOpts && pinnedOpts.sourceId ? pinnedOpts.sourceId : (ids.every(Boolean) ? ids.join("|") : null);
      const source = { projectId: pinnedProject ? pinnedProject.id : null, projectVersion: pinnedProject ? pinnedProject.version : null, filename: label, identity };
      const ref = isDemo ? null : referenceScan(source, again && again.ts);
      const keptDecisions = keepDecisions(ref, findings);
      if (!isDemo) recallDecisions(source, findings);
      const answered = !effectiveStrictLocal && (evaluatedDeps > 0 || !evaluableDeps.length);
      let changes = ref && !answered ? { ts: ref.ts, incomplete: true } : null;
      let found = null;
      if (answered) {
        const listedIds = new Set(findings.flatMap((f) => findingIds(f).map((id) => pkgKey(f.ecosystem, f.package, id))));
        const now = {
          deps, unpinned: allUnpinned, excluded: excludedFilesCount, findings,
          hidden: rawIds.filter((x) => !listedIds.has(pkgKey(x.eco, x.name, x.id))).map((x) => ({ eco: x.eco, name: x.name, ids: [x.id] })),
          skipped: new Set(deps.map((d) => pkgKey(d.ecosystem, d.name, d.version)).filter((k) => !checkedKeys.has(k))),
        };
        const compared = ref ? compareWithReference(ref, now) : { changes: null, carried: [] };
        changes = compared.changes;
        found = packFound(now, ref, compared.carried);
      }

      const { active, kevHits, sevCounts, score, scoreAvailable } = computeScoreAndCounts(findings, evaluation);
      const osvSt = evaluation.sources.osv.status;
      const kevSt = evaluation.sources.kev.status;
      // The date also identifies the scan, so two scans never share it.
      const usedDates = new Set(loadHistory().map((h) => h && h.ts));
      let moment = Date.now();
      while (usedDates.has(new Date(moment).toISOString())) moment++;
      const scannedAt = new Date(moment).toISOString();
      const otherProduct = isDemo || again ? null : otherProductOf(pinnedProject, own, identity, label);
      const prevScan = isDemo ? null : saveHistoryEntry({
        ...source,
        ts: scannedAt,
        deps: coverageOf({ deps, unpinned: allUnpinned, evaluation }).total,
        evaluatedDeps: evaluation.sources.osv.evaluatedDeps,
        vulns: osvSt === "complete" || osvSt === "partial" ? active.length : null,
        sev: sevCounts,
        kev: kevSt === "complete" && (osvSt === "complete" || osvSt === "partial") ? kevHits.length : null,
        score,
        evalStatus: evaluation.overallStatus,
        sources: { osv: osvSt, kev: kevSt },
        triageUpdated: keptDecisions > 0,
        ...(ref ? { refTs: ref.ts } : {}),
        inventory: { names, deps: packDeps(listed, names), unpinned: allUnpinned, warnings: allWarnings, files: fileDigests, digest, own, excluded: excludedFilesCount },
        ...(found ? { found } : {}),
      }, again && again.ts);

      const sameScan = again && lastScanContext && lastScanContext.scannedAt === again.ts;
      lastScanContext = {
        answers: addAnswers(sameScan ? lastScanContext.answers : [], supplied),
        filename: label,
        code: (pinnedOpts && pinnedOpts.code) || (sameScan ? lastScanContext.code : null),
        codeBig: Boolean(pinnedOpts && pinnedOpts.codeBig),
        codeUse: sameScan ? lastScanContext.codeUse : null,
        names,
        productName,
        productVersion,
        namedByManifest: Boolean(own.name),
        otherProduct,
        source: otherProduct ? { entries: given, opts: Object.fromEntries(["extraWarnings", "excludedFilesCount", "repoName", "sourceId", "label", "code", "codeBig"].filter((k) => pinnedOpts && pinnedOpts[k] !== undefined).map((k) => [k, pinnedOpts[k]])) } : null,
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
        changes,
        keptDecisions,
        projectId: isDemo ? null : (pinnedProject ? pinnedProject.id : null),
        projectVersion: isDemo ? null : (pinnedProject ? pinnedProject.version : null),
        scannedAt,
        triageUpdated: keptDecisions > 0,
      };
      renderScanMetricsAndTable();
      renderContextualProRecommendation();
      showSbomChecks(quality, true);
      results.classList.remove("hidden");
      if (!isDemo) {
        const workspace = window.CRACOMPLY_WORKSPACE_API;
        const named = pinnedProject && workspace && workspace.nameUntitledProject ? workspace.nameUntitledProject(pinnedProject.id, own.name, own.version) : null;
        if (named) {
          lastScanContext.projectVersion = named.version;
          bindLastScanToProject(named, scannedAt);
        }
        window.dispatchEvent(new CustomEvent("cracomply:scan-updated", { detail: lastScanContext }));
      }
    } catch (err) {
      if (!isInvalidated()) {
        setStatus(() => ut("parseErr", { err: /^(Range|Type)Error$/.test(err.name) ? ut("badShape") : err.name === "SyntaxError" ? ut("badJson") : showStored(err.message) }));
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
        title: "Dependency and vulnerability report (CRA)",
        gen: "Generated by CRAComply (Regulation (EU) 2024/2847) · BSI TR-03183-2 structure check:",
        product: "Product", manifest: "Manifest", digest: "SHA-256 digest", score: "Internal CRA indicator", comps: "Components", active: "Active vulnerabilities", evalSt: "Check status",
        thComp: "Component", thAdv: "Advisory", thSev: "Severity", thFix: "Fixed version", thKev: "Art. 14 KEV", thVex: "VEX status",
        noVulns: "No known vulnerabilities detected in complete OSV.dev lookup.",
        noEvalOffline: "Vulnerability lookup was omitted (Strictly Local mode). Inventory preserved; 0 rows does NOT mean vulnerability-free.",
        noEvalFailed: "OSV.dev lookup failed. Inventory preserved; vulnerabilities were NOT evaluated.",
        noEvalPartial: "Partial evaluation: no advisories in the part that could be checked. Part of the product is still unchecked.",
        notEval: "N/A (Not evaluated)", partial: "N/A (Partial coverage)",
        stLabels: { complete: "Complete", partial: "Partial", failed: "Failed", omitted_offline: "Omitted (Offline)" },
      },
      es: {
        title: "Informe de dependencias y vulnerabilidades (CRA)",
        gen: "Generado por CRAComply (Reglamento (UE) 2024/2847) · comprobación de estructura BSI TR-03183-2:",
        product: "Producto", manifest: "Manifiesto", digest: "Huella SHA-256", score: "Indicador interno CRA", comps: "Componentes", active: "Vulnerabilidades activas", evalSt: "Estado de evaluación",
        thComp: "Componente", thAdv: "Aviso", thSev: "Severidad", thFix: "Versión corregida", thKev: "KEV Art. 14", thVex: "Estado VEX",
        noVulns: "No se detectaron vulnerabilidades conocidas en la consulta completa a OSV.dev.",
        noEvalOffline: "Consulta de vulnerabilidades omitida (Modo solo local). Inventario conservado; 0 filas NO significa ausencia de vulnerabilidades.",
        noEvalFailed: "La consulta a OSV.dev falló. Inventario conservado; NO se evaluaron vulnerabilidades.",
        noEvalPartial: "Evaluación parcial: no hay avisos en lo que se ha podido comprobar. Falta una parte del producto por comprobar.",
        notEval: "N/A (No evaluado)", partial: "N/A (Cobertura parcial)",
        stLabels: { complete: "Completa", partial: "Parcial", failed: "Fallida", omitted_offline: "Omitida (Offline)" },
      },
      de: {
        title: "Bericht zu Abhängigkeiten und Schwachstellen (CRA)",
        gen: "Erstellt mit CRAComply (Verordnung (EU) 2024/2847) · Strukturprüfung nach BSI TR-03183-2:",
        product: "Produkt", manifest: "Manifest", digest: "SHA-256-Prüfsumme", score: "Interner CRA-Indikator", comps: "Komponenten", active: "Aktive Schwachstellen", evalSt: "Prüfstatus",
        thComp: "Komponente", thAdv: "Meldung", thSev: "Schweregrad", thFix: "Behobene Version", thKev: "Art.-14-KEV", thVex: "VEX-Status",
        noVulns: "Keine bekannten Schwachstellen bei vollständiger OSV.dev-Abfrage gefunden.",
        noEvalOffline: "Schwachstellenabfrage ausgelassen (Nur-Lokal-Modus). Inventar erhalten; 0 Einträge bedeuten NICHT schwachstellenfrei.",
        noEvalFailed: "OSV.dev-Abfrage fehlgeschlagen. Inventar erhalten; Schwachstellen wurden NICHT geprüft.",
        noEvalPartial: "Teilweise Prüfung: keine Meldungen im geprüften Teil. Ein Teil des Produkts ist noch ungeprüft.",
        notEval: "N/A (Nicht geprüft)", partial: "N/A (Teilweise Abdeckung)",
        stLabels: { complete: "Vollständig", partial: "Teilweise", failed: "Fehlgeschlagen", omitted_offline: "Ausgelassen (Offline)" },
      },
      fr: {
        title: "Rapport sur les dépendances et vulnérabilités (CRA)",
        gen: "Généré par CRAComply (Règlement (UE) 2024/2847) · contrôle de structure BSI TR-03183-2 :",
        product: "Produit", manifest: "Manifeste", digest: "Empreinte SHA-256", score: "Indicateur interne CRA", comps: "Composants", active: "Vulnérabilités actives", evalSt: "État d'évaluation",
        thComp: "Composant", thAdv: "Avis", thSev: "Gravité", thFix: "Version corrigée", thKev: "KEV Art. 14", thVex: "Statut VEX",
        noVulns: "Aucune vulnérabilité connue détectée lors de l'interrogation complète d'OSV.dev.",
        noEvalOffline: "Requête de vulnérabilités omise (Mode strictement local). Inventaire conservé ; 0 ligne ne signifie PAS absence de vulnérabilités.",
        noEvalFailed: "Échec de la requête OSV.dev. Inventaire conservé ; les vulnérabilités n'ont PAS été évaluées.",
        noEvalPartial: "Évaluation partielle : aucun avis dans la partie vérifiée. Une partie du produit reste à vérifier.",
        notEval: "N/A (Non évalué)", partial: "N/A (Couverture partielle)",
        stLabels: { complete: "Complète", partial: "Partielle", failed: "Échouée", omitted_offline: "Omise (Hors ligne)" },
      },
      it: {
        title: "Report su dipendenze e vulnerabilità (CRA)",
        gen: "Generato da CRAComply (Regolamento (UE) 2024/2847) · controllo della struttura BSI TR-03183-2:",
        product: "Prodotto", manifest: "Manifest", digest: "Digest SHA-256", score: "Indicatore interno CRA", comps: "Componenti", active: "Vulnerabilità attive", evalSt: "Stato valutazione",
        thComp: "Componente", thAdv: "Avviso", thSev: "Severità", thFix: "Versione corretta", thKev: "KEV Art. 14", thVex: "Stato VEX",
        noVulns: "Nessuna vulnerabilità nota rilevata nella verifica completa su OSV.dev.",
        noEvalOffline: "Ricerca vulnerabilità omessa (Modalità solo locale). Inventario conservato; 0 righe NON indica assenza di vulnerabilità.",
        noEvalFailed: "Ricerca OSV.dev fallita. Inventario conservato; le vulnerabilità NON sono state valutate.",
        noEvalPartial: "Valutazione parziale: nessun avviso nella parte controllata. Una parte del prodotto resta da controllare.",
        notEval: "N/A (Non valutato)", partial: "N/A (Copertura parziale)",
        stLabels: { complete: "Completa", partial: "Parziale", failed: "Fallita", omitted_offline: "Omessa (Offline)" },
      },
      nl: {
        title: "Rapport over afhankelijkheden en kwetsbaarheden (CRA)",
        gen: "Gegenereerd door CRAComply (Verordening (EU) 2024/2847) · structuurcontrole BSI TR-03183-2:",
        product: "Product", manifest: "Manifest", digest: "SHA-256-digest", score: "Interne CRA-indicator", comps: "Componenten", active: "Actieve kwetsbaarheden", evalSt: "Evaluatiestatus",
        thComp: "Component", thAdv: "Melding", thSev: "Ernst", thFix: "Opgeloste versie", thKev: "Art. 14 KEV", thVex: "VEX-status",
        noVulns: "Geen bekende kwetsbaarheden gevonden bij volledige OSV.dev-controle.",
        noEvalOffline: "Kwetsbaarheidscontrole overgeslagen (Alleen-lokaalmodus). Inventaris behouden; 0 rijen betekent NIET kwetsbaarheidsvrij.",
        noEvalFailed: "OSV.dev-opzoeking mislukt. Inventaris behouden; kwetsbaarheden zijn NIET geëvalueerd.",
        noEvalPartial: "Gedeeltelijke evaluatie: geen meldingen in het gecontroleerde deel. Een deel van het product is nog niet gecontroleerd.",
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
    const say = (key) => ut(key, {}, lc);
    const fixedTxt = (v) => v === "No fix published" ? say("noFix") : v === "Check advisory" ? say("checkAdv") : v;
    const cells = (f) => [`${f.package}@${f.version}`, f.cve, say(`sev${f.severity}`), fixedTxt(f.fixed),
      f.isKev === true ? say("kevTag") : f.isKev === false ? say("no") : "—", say(VEX_WORDS[f.vexStatus] || "vexIn")];
    const rows = c.findings.map((f) => `<tr>${cells(f).map((v) => `<td>${escapeHtml(v)}</td>`).join("")}</tr>`).join("");
    const co = lc === "fr" ? "\u00a0:" : ":";
    const ws = window.CRACOMPLY_WORKSPACE_API;
    const product = ws && ws.displayName ? ws.displayName({ name: c.productName }, lc) : String(c.productName || "");
    const made = new Date().toLocaleString(lc, { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }) + " UTC";
    return `<!DOCTYPE html><html lang="${escapeHtml(lc)}"><head><meta charset="utf-8"><title>${escapeHtml(L.title)} — ${escapeHtml(product)}</title>
      <style>body{font-family:system-ui,sans-serif;color:#111;padding:2rem;max-width:920px;margin:0 auto}h1{margin:0 0 .3rem}table{width:100%;border-collapse:collapse;margin-top:1rem;font-size:.86rem}th,td{border:1px solid #cbd5e1;padding:.45rem .6rem;text-align:left}th{background:#f1f5f9}thead{display:table-header-group}tr{break-inside:avoid}td,code{overflow-wrap:anywhere}.meta{background:#f8fafc;border:1px solid #cbd5e1;padding:.9rem;border-radius:8px;margin:1rem 0;font-size:.88rem;line-height:1.6}</style>
      </head><body>
      <h1>${escapeHtml(L.title)}</h1>
      <p>${escapeHtml(L.gen)} ${c.bsi.pct}% · ${escapeHtml(made)}</p>
      <div class="meta">
        <strong>${escapeHtml(L.product)}${co}</strong> ${escapeHtml(product)}${c.projectVersion ? ` ${escapeHtml(c.projectVersion)}` : ""}<br>
        <strong>${escapeHtml(L.manifest)}${co}</strong> ${escapeHtml(c.filename)}<br>
        <strong>${escapeHtml(L.digest)}${co}</strong> <code>${escapeHtml(c.digest)}</code><br>
        <strong>${escapeHtml(L.evalSt)}${co}</strong> OSV=${escapeHtml(L.stLabels[osvSt] || osvSt)}${escapeHtml(osvCov)} · KEV=${escapeHtml(L.stLabels[kevSt] || kevSt)}<br>
        <strong>${escapeHtml(L.score)}${co}</strong> ${escapeHtml(scoreTxt)} | <strong>${escapeHtml(L.comps)}${co}</strong> ${c.deps.length} | <strong>${escapeHtml(L.active)}${co}</strong> ${escapeHtml(vulnsTxt)} (KEV${co} ${escapeHtml(kevTxt)})${codeReport(codeCounts(c), lc) ? `<br>${escapeHtml(codeReport(codeCounts(c), lc))}` : ""}
      </div>
      <table><thead><tr><th>${escapeHtml(L.thComp)}</th><th>${escapeHtml(L.thAdv)}</th><th>${escapeHtml(L.thSev)}</th><th>${escapeHtml(L.thFix)}</th><th>${escapeHtml(L.thKev)}</th><th>${escapeHtml(L.thVex)}</th></tr></thead><tbody>${rows || `<tr><td colspan="6">${escapeHtml(emptyRow)}</td></tr>`}</tbody></table>
      <script>window.onload=()=>window.print();<\/script></body></html>`;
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
      l4: "4. Object and Conformity: [Complete conformity assessment before signature] — Regulation (EU) 2024/2847.",
      l5: "5. Security Support Period End Date (Art. 13(8))",
      l6: "6. Harmonised standards / common specifications: [PENDING — specify if applied]",
      l7: "7. Notified Body and certificate (if applicable): [PENDING / N/A]",
      l8: "8. Signed for and on behalf of: [PENDING SIGNATURE — Place and Date]",
      foot: "[Full editable 6-language Annex V, Annex VII, Art. 14 Playbook, SECURITY.md and OpenVEX Offline Generator included in CRAComply Pro Kit — €39]",
      phComp: "[MANUFACTURER PENDING]", phProd: "[PRODUCT and VERSION PENDING]", phSup: "[SUPPORT END DATE PENDING]",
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
      foot: "[Anexo V editable en 6 idiomas, Anexo VII, Playbook Art. 14, SECURITY.md y Generador Offline OpenVEX incluidos en CRAComply Pro Kit — 39\u00a0€]",
      phComp: "[FABRICANTE PENDIENTE]", phProd: "[PRODUCTO Y VERSIÓN PENDIENTES]", phSup: "[FECHA FIN SOPORTE PENDIENTE]",
    },
    de: {
      draft: "[ENTWURFSVORSCHAU — NICHT UNTERZEICHNET · KEINE GÜLTIGE EU-KONFORMITÄTSERKLÄRUNG]",
      title: "EU-KONFORMITÄTSERKLÄRUNG (Anhang V — Verordnung (EU) 2024/2847)",
      l1: "1. Produkt mit digitalen Elementen", l2: "2. Hersteller",
      l3: "3. Die alleinige Verantwortung für die Ausstellung dieser Konformitätserklärung trägt der Hersteller.",
      l4: "4. Gegenstand und Konformität: [Konformitätsbewertung vor Unterzeichnung abschließen] — Verordnung (EU) 2024/2847.",
      l5: "5. Ende des Unterstützungszeitraums (Art. 13 Abs. 8)",
      l6: "6. Harmonisierte Normen / gemeinsame Spezifikationen: [OFFEN — falls angewendet angeben]",
      l7: "7. Notifizierte Stelle und Bescheinigung (falls zutreffend): [OFFEN / N/A]",
      l8: "8. Unterzeichnet für und im Namen von: [UNTERSCHRIFT AUSSTEHEND — Ort und Datum]",
      foot: "[Vollständiger bearbeitbarer 6-Sprachen-Offline-Generator im CRAComply Pro Kit — 39\u00a0€]",
      phComp: "[HERSTELLER OFFEN]", phProd: "[PRODUKT und VERSION OFFEN]", phSup: "[SUPPORT-ENDDATUM OFFEN]",
    },
    fr: {
      draft: "[APERÇU BROUILLON — NON SIGNÉ · NE CONSTITUE PAS UNE DÉCLARATION UE VALIDE]",
      title: "DÉCLARATION UE DE CONFORMITÉ (Annexe V — Règlement (UE) 2024/2847)",
      l1: "1. Produit comportant des éléments numériques", l2: "2. Fabricant",
      l3: "3. La présente déclaration de conformité est établie sous la seule responsabilité du fabricant.",
      l4: "4. Objet et conformité : [Compléter l'évaluation de conformité avant signature] — Règlement (UE) 2024/2847.",
      l5: "5. Date de fin de la période d'assistance (Art. 13(8))",
      l6: "6. Normes harmonisées / spécifications communes : [EN ATTENTE — préciser si appliquées]",
      l7: "7. Organisme notifié et certificat (le cas échéant) : [EN ATTENTE / N/A]",
      l8: "8. Signé par et au nom de : [SIGNATURE EN ATTENTE — Lieu et date]",
      foot: "[Modèles éditables en 6 langues et générateur hors ligne inclus dans CRAComply Pro Kit — 39\u00a0€]",
      phComp: "[FABRICANT EN ATTENTE]", phProd: "[PRODUIT ET VERSION EN ATTENTE]", phSup: "[DATE DE FIN DE SUPPORT EN ATTENTE]",
    },
    it: {
      draft: "[ANTEPRIMA BOZZA — NON FIRMATA · NON COSTITUISCE DICHIARAZIONE UE VALIDA]",
      title: "DICHIARAZIONE UE DI CONFORMITÀ (Allegato V — Regolamento (UE) 2024/2847)",
      l1: "1. Prodotto con elementi digitali", l2: "2. Produttore",
      l3: "3. La presente dichiarazione di conformità è rilasciata sotto la responsabilità esclusiva del produttore.",
      l4: "4. Oggetto e conformità: [Completare la valutazione di conformità prima della firma] — Regolamento (UE) 2024/2847.",
      l5: "5. Data di fine del periodo di assistenza (Art. 13(8))",
      l6: "6. Norme armonizzate / specifiche comuni: [IN SOSPESO — indicare se applicate]",
      l7: "7. Organismo notificato e certificato (se applicabile): [IN SOSPESO / N/A]",
      l8: "8. Firmato a nome e per conto di: [FIRMA IN SOSPESO — Luogo e data]",
      foot: "[Modelli modificabili in 6 lingue e generatore offline inclusi in CRAComply Pro Kit — 39\u00a0€]",
      phComp: "[PRODUTTORE IN SOSPESO]", phProd: "[PRODOTTO E VERSIONE IN SOSPESO]", phSup: "[DATA FINE SUPPORTO IN SOSPESO]",
    },
    nl: {
      draft: "[CONCEPTVOORBEELD — NIET ONDERTEKEND · GEEN GELDIGE EU-CONFORMITEITSVERKLARING]",
      title: "EU-CONFORMITEITSVERKLARING (Bijlage V — Verordening (EU) 2024/2847)",
      l1: "1. Product met digitale elementen", l2: "2. Fabrikant",
      l3: "3. Deze conformiteitsverklaring wordt verstrekt onder volledige verantwoordelijkheid van de fabrikant.",
      l4: "4. Voorwerp en conformiteit: [Voltooi conformiteitsbeoordeling vóór ondertekening] — Verordening (EU) 2024/2847.",
      l5: "5. Einddatum ondersteuningsperiode (Art. 13(8))",
      l6: "6. Geharmoniseerde normen / gemeenschappelijke specificaties: [OPEN — vermeld indien toegepast]",
      l7: "7. Aangemelde instantie en certificaat (indien van toepassing): [OPEN / N/A]",
      l8: "8. Ondertekend voor en namens: [ONDERTEKENING OPEN — Plaats en datum]",
      foot: "[Volledige bewerkbare 6-talige offline generator inbegrepen in CRAComply Pro Kit — €39]",
      phComp: "[FABRIKANT OPEN]", phProd: "[PRODUCT en VERSIE OPEN]", phSup: "[EINDDATUM ONDERSTEUNING OPEN]",
    },
  };

  // Declaration fields left empty follow the active product. Versions up to 5.24 saved the page's sample
  // text into real products, so that text counts as empty too.
  function annexVFields() {
    const ws = window.CRACOMPLY_WORKSPACE_API;
    const proj = ws && ws.getActiveProject ? ws.getActiveProject(ws.loadProjects()) : null;
    if (!proj) return null;
    const show = (name) => (ws.displayName ? ws.displayName({ name }) : String(name || ""));
    const auto = { comp: show(proj.manufacturer), prod: proj.name ? `${show(proj.name)}${proj.version ? ` v${proj.version}` : ""}` : "", sup: "" };
    const own = { ...(proj.annexVPreview || {}) };
    if (own.prod === "AcmeCloud Agent v2.4.0") {
      own.prod = "";
      if (own.comp === "Acme Software S.L.") own.comp = "";
      if (own.sup === "2031-12-31") own.sup = "";
    }
    if (proj.isFictional) {
      if (/\(Fictional Example\)$/.test(own.comp)) own.comp = "";
      if (/\[EXAMPLE\]$/.test(own.prod)) own.prod = "";
    }
    return { auto, shown: { comp: own.comp || auto.comp, prod: own.prod || auto.prod, sup: own.sup || "" } };
  }

  function syncAnnexVPreviewInputsForProject() {
    const compEl = document.getElementById("pvCompany");
    const prodEl = document.getElementById("pvProduct");
    const supEl = document.getElementById("pvSupport");
    if (!compEl || !prodEl || !supEl) return;
    const fields = annexVFields();
    if (fields) {
      compEl.value = fields.shown.comp;
      prodEl.value = fields.shown.prod;
      supEl.value = fields.shown.sup;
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
        const auto = (annexVFields() || {}).auto || {};
        ws.setProjectAnnexVPreview({ comp: rawComp === auto.comp ? "" : rawComp, prod: rawProd === auto.prod ? "" : rawProd, sup: rawSup });
      }
    }
    const colon = currentLang === "fr" ? "\u00a0:" : ":";
    outEl.textContent = `${L.draft}\n\n${L.title}\n\n${L.l1}${colon} ${rawProd || L.phProd}\n${L.l2}${colon} ${rawComp || L.phComp}\n${L.l3}\n${L.l4}\n${L.l5}${colon} ${rawSup || L.phSup}\n${L.l6}\n${L.l7}\n${L.l8}\n\n${L.foot}`;
  }

  // Takes the visitor to the part of the page an assistant answer talks about.
  function openAssistantTarget(target) {
    if (target === "manual") {
      const manual = document.getElementById("openManualBtn");
      if (manual) manual.click();
      return;
    }
    if (target === "view-pricing") { document.getElementById("proKitBtn")?.click(); return; }
    const entry = target.startsWith("tab-") ? `.tab-btn[data-tab="${target}"]` : `.sb-item[data-view="${target}"]`;
    document.querySelector(entry)?.click();
  }

  function initAssistant() {
    const fab = document.getElementById("assistantFab");
    const panel = document.getElementById("assistantPanel");
    const closeBtn = document.getElementById("closeAssistantBtn");
    const form = document.getElementById("assistantForm");
    const input = document.getElementById("assistantInput");
    const msgs = document.getElementById("assistantMessages");
    const brain = window.CRACOMPLY_ASSISTANT;
    if (!fab || !panel || !form || !msgs || !brain) return;
    msgs.innerHTML = `<div class="msg bot ast-welcome">${escapeHtml(t("ast_welcome"))}</div>`;
    fab.setAttribute("aria-expanded", "false");
    fab.setAttribute("aria-controls", "assistantPanel");

    const make = (tag, cls, text) => {
      const el = document.createElement(tag);
      el.className = cls;
      if (text) el.textContent = text;
      return el;
    };
    const setOpen = (open) => {
      panel.classList.toggle("hidden", !open);
      fab.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) input.focus();
      else fab.focus();
    };
    const narrow = () => !!(window.matchMedia && window.matchMedia("(max-width: 900px)").matches);

    const goButton = (go) => {
      if (/^(https?:|mailto:|\/)/.test(go.target)) {
        const a = make("a", "msg-go", go.label);
        a.href = go.target;
        if (!go.target.startsWith("mailto:")) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
        return a;
      }
      const b = make("button", "msg-go", go.label);
      b.type = "button";
      b.addEventListener("click", () => {
        if (narrow()) setOpen(false);
        openAssistantTarget(go.target);
      });
      return b;
    };
    // The question stays at the top of the box, so a long answer is read from its first line.
    const show = (question, answer, moveFocus) => {
      msgs.querySelectorAll(".msg-more").forEach((old) => old.remove());
      const asked = make("div", "msg user", question);
      msgs.appendChild(asked);
      const bot = make("div", "msg bot");
      bot.appendChild(make("div", "msg-text", answer.text));
      if (answer.go) bot.appendChild(goButton(answer.go));
      msgs.appendChild(bot);
      if (answer.more.length) {
        const more = make("div", "msg-more");
        answer.more.forEach((next) => {
          const chip = make("button", "quick-chip", next.title);
          chip.type = "button";
          chip.addEventListener("click", () => show(next.title, brain.open(next.id, currentLang, lastScanContext), true));
          more.appendChild(chip);
        });
        msgs.appendChild(more);
      }
      msgs.scrollTop = asked.offsetTop - msgs.offsetTop - 8;
      if (moveFocus) msgs.focus({ preventScroll: true });
    };
    const handleAsk = (text, moveFocus) => {
      const clean = text.trim();
      if (clean) show(clean, brain.reply(clean, currentLang, lastScanContext, Array.from(kevSet)), moveFocus);
    };
    fab.addEventListener("click", () => setOpen(panel.classList.contains("hidden")));
    if (closeBtn) closeBtn.addEventListener("click", () => setOpen(false));
    panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } });
    form.addEventListener("submit", (e) => { e.preventDefault(); handleAsk(input.value); input.value = ""; });
    document.querySelectorAll("#assistantQuick .quick-chip").forEach((chip) => {
      chip.addEventListener("click", () => handleAsk(chip.textContent, true));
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
      if (/^(?:\d+:)?v?\d+(?:\.\d+)*(?:(?:[.\-+~_]|(?=[A-Za-z]))[0-9A-Za-z]+(?:[.\-+~_][0-9A-Za-z]+)*)?$/.test(s)) {
        return { fixed: s, fixedStatus: sourceBacked ? "source_listed_exact" : "syntax_only_unverified", syntaxValid: true, applicabilityVerified: false, fixedInfo: s };
      }
      return { fixed: null, fixedStatus: "malformed_version", syntaxValid: false, applicabilityVerified: false, fixedInfo: s };
    };
    const isDemo = Boolean(c && c.isDemo);
    const isFictional = Boolean(isDemo || (!c && proj && proj.isFictional));
    // Strictly isolate demo handoffs from real active project name, manufacturer, category en checklist!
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
        version: useRealProj ? String(proj.version || "") : (c && !isDemo ? String(c.productVersion || "") : ""),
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

  function showFreeProPreviewBox(title, bodyText, rerender = null) {
    const box = document.getElementById("freeProPreviewBox");
    if (!box) return;
    previewRerender = rerender;
    box.classList.remove("hidden");
    box.innerHTML = `<strong>${escapeHtml(title)}</strong><pre class="code-preview mono" style="max-height:220px">${escapeHtml(bodyText)}</pre>`;
    if (previewRefreshing) return; // a language change must not move the page
    box.focus?.({ preventScroll: true });
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    box.scrollIntoView?.({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }

  function renderContextualProRecommendation() {
    const host = document.getElementById("proContextRec");
    if (!host || !lastScanContext) return;
    host.classList.remove("hidden");
    host.innerHTML = `<h3>${escapeHtml(ut("proHead"))}</h3><p>${escapeHtml(ut("proBody"))}</p><a class="btn btn-sm btn-white" href="#pro-kit" id="recGoProBtn">${escapeHtml(ut("proBtn"))}</a>`;
    host.querySelector("#recGoProBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      document.getElementById("proKitBtn")?.click();
    });
  }

  // First pages of the Word file the Kit exports for its fictional example.
  window.CRACOMPLY_SAMPLE_URL = () => `/samples/cracomply-kit-sample-${currentLang}.pdf`;

  function init() {
    updateCountdown();
    try {
      const urlLang = typeof URLSearchParams === "function" && window.location && window.location.search
        ? new URLSearchParams(window.location.search).get("lang")
        : null;
      const root = document.documentElement; // /es/, /de/… are pages of their own language
      const pageLang = root && root.getAttribute ? root.getAttribute("data-page-lang") : null;
      const savedLang = urlLang || pageLang || localStorage.getItem(LANG_KEY);
      const I18N = window.CRACOMPLY_I18N || {};
      if (savedLang && Object.hasOwn(I18N, savedLang)) {
        const ls = document.getElementById("langSelect");
        if (ls) ls.value = savedLang;
        applyLang(savedLang);
      }
    } catch (_) {}
    renderDiffSample();
    loadKevDataset();
    updateClassifier();
    syncAnnexVPreviewInputsForProject();
    initAssistant();
    renderHistory();
    initAnnexIChecklist();

    const checkoutBtn = document.getElementById("checkoutBtn");
    if (checkoutBtn) checkoutBtn.href = CHECKOUT_URL;

    document.getElementById("langSelect").addEventListener("change", (e) => {
      applyLang(e.target.value);
      try { // reloading or sharing the address keeps the language chosen here
        const url = new URL(window.location.href);
        url.searchParams.set("lang", currentLang);
        window.history.replaceState(window.history.state, "", url.pathname.replace(/^\/(?:es|de|fr|it|nl)\/$/, "/") + url.search + url.hash);
      } catch (_) {}
    });
    document.getElementById("kevSearch").addEventListener("input", renderKevTable);
    document.getElementById("kevRansomOnly").addEventListener("change", renderKevTable);
    document.getElementById("prodType").addEventListener("change", updateClassifier);
    document.getElementById("soldInEu").addEventListener("change", updateClassifier);
    ["pvCompany", "pvProduct", "pvSupport"].forEach((id) => document.getElementById(id).addEventListener("input", updateAnnexVPreview));

    const dropzone = document.getElementById("dropzone");
    const fileInput = document.getElementById("fileInput");
    document.getElementById("browseBtn").addEventListener("click", () => fileInput.click());
    // Windows PowerShell saves redirected output as UTF-16, which text() would turn into noise.
    const readFile = async (f) => {
      if (typeof f.arrayBuffer !== "function") return { text: await f.text(), bytes: null };
      const bytes = new Uint8Array(await f.arrayBuffer());
      const wide = bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le" : bytes[0] === 0xfe && bytes[1] === 0xff ? "utf-16be" : "utf-8";
      return { text: new TextDecoder(wide).decode(bytes), bytes };
    };
    // "files" are browser files, or { name, file } with the path inside the chosen folder.
    const readFileList = async (files, { folder = "", big = false, code = null } = {}) => {
      // Pin project, version, and privacy mode BEFORE awaiting file reads
      const pinnedProject = getActiveProjectMeta();
      const startedStrictLocal = isStrictLocalNow();
      const readStartSeq = scanSeq;
      const allFiles = Array.from(files || []);
      const extraWarnings = big ? [ut("w_big", {}, "en")] : [];
      let excludedFilesCount = Math.max(0, allFiles.length - MAX_FILES);
      if (excludedFilesCount) extraWarnings.push(ut("w_ten", { n: excludedFilesCount, max: MAX_FILES }, "en"));
      const entries = [];
      const leftOut = [];
      for (const item of allFiles.slice(0, MAX_FILES)) {
        const f = item.file || item;
        if (tooBig(f.size)) { leftOut.push(["w_size", { file: item.name, n: MAX_FILE_MB }]); continue; }
        try {
          entries.push({ name: item.name, ...(await readFile(f)) });
        } catch (_) { leftOut.push(["w_unread", { file: item.name }]); }
      }
      excludedFilesCount += leftOut.length;
      extraWarnings.push(...leftOut.map(([key, vars]) => ut(key, vars, "en")));
      if (readStartSeq !== scanSeq || !isSameProjectMeta(pinnedProject, getActiveProjectMeta())) {
        return;
      }
      if (!entries.length && leftOut.length) setLookupError(() => leftOut.map(([key, vars]) => ut(key, vars)).join(" "));
      if (entries.length) scanEntries(entries, { pinnedProject, startedStrictLocal, extraWarnings, excludedFilesCount, ...(folder ? { repoName: folder, code, codeBig: big } : {}) });
    };
    const privateNames = document.getElementById("privateNames");
    if (privateNames) {
      privateNames.value = readPrivateNames();
      privateNames.addEventListener("input", () => {
        try { localStorage.setItem(PRIVATE_NAMES_KEY, privateNames.value); } catch (_) {}
      });
    }
    // Files wait here until the visitor has decided whether package names may be sent to OSV.dev.
    const firstQueryBox = document.getElementById("firstQueryBox");
    let waiting = null;
    beforeFirstQuery = (run) => {
      const mode = window.CRACOMPLY_PRIVACY_MODE;
      if (!mode || !firstQueryBox || mode.isChosen()) return false;
      waiting = run;
      firstQueryBox.classList.remove("hidden");
      firstQueryBox.focus?.({ preventScroll: true });
      firstQueryBox.scrollIntoView?.({ block: "nearest" });
      return true;
    };
    const takeFiles = (list, opts) => {
      const files = Array.from(list || []);
      if (!files.length) return;
      openView("view-scanner");
      if (!beforeFirstQuery(() => readFileList(files, opts))) readFileList(files, opts);
    };
    const takeFolder = async (found) => {
      try {
        const got = await found;
        if (got.files.length) takeFiles(got.files, got);
        else if (got.folders.length) openView("view-scanner"), setLookupError(() => ut("dirNone", { dir: got.folders.join(", "), formats: SUPPORTED_FILES }));
      } catch (_) { setLookupError(() => ut("dirError")); }
    };
    const folderBtn = document.getElementById("folderBtn");
    const folderInput = document.getElementById("folderInput");
    if (folderBtn && folderInput) {
      const picker = typeof window.showDirectoryPicker === "function";
      folderBtn.classList.toggle("hidden", !picker && !("webkitdirectory" in folderInput));
      let use = takeFolder;
      const chooseFolder = async (then) => {
        use = then;
        if (!picker) { folderInput.click(); return; }
        let dir;
        try { dir = await window.showDirectoryPicker({ mode: "read" }); } catch (err) {
          if (err && err.name !== "AbortError") folderInput.click();
          return;
        }
        use(filesFromNodes([handleNode(dir)]));
      };
      folderBtn.addEventListener("click", () => chooseFolder(takeFolder));
      // A list scanned on its own has no code beside it: the folder is asked for now, and only its code is read.
      lookInCode = async (done, busy) => {
        const c = lastScanContext, read = async () => { busy(); await readCode(c); if (lastScanContext !== c) return; window.dispatchEvent(new CustomEvent("cracomply:code-read", { detail: c })); done(); };
        if (c.code) await read();
        else await chooseFolder(async (found) => {
          try { const got = await found; c.code = got.code; c.codeBig = Boolean(got.big); await read(); } catch (_) { setLookupError(() => ut("dirError")); }
        });
      };
      folderInput.addEventListener("change", () => {
        const all = new Map(Array.from(folderInput.files || []).map((f) => [f.webkitRelativePath.split("/").slice(1).join("/"), f]));
        const folder = folderInput.files.length ? folderInput.files[0].webkitRelativePath.split("/")[0] : "";
        const files = pickManifests(Array.from(all.keys())).map((path) => ({ name: path, file: all.get(path) }));
        folderInput.value = "";
        if (folder) use({ files, folder, folders: [folder], code: codeFiles(all) });
      });
    }
    document.getElementById("reminderBtn")?.addEventListener("click", () => downloadFile("cracomply-reminder.ics", reminderCalendar(), "text/calendar;charset=utf-8"));
    document.getElementById("historyList")?.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest && e.target.closest("[data-recheck]");
      if (btn) recheckScan(btn.getAttribute("data-recheck"));
    });
    document.getElementById("homeWatch")?.addEventListener("click", (e) => {
      const at = (sel) => e.target && e.target.closest && e.target.closest(sel);
      const again = at("[data-watch]");
      if (again) checkWatched(again.getAttribute("data-watch"));
      else if (at("[data-watch-new]")) openView("view-scanner");
      else if (at("[data-watch-clocks]")) { openView("view-workspace"); document.querySelector('[data-tab="tab-kev"]')?.click(); }
    });
    document.getElementById("upkeepBox")?.addEventListener("click", (e) => { if (e.target.closest("[data-upkeep]")) checkUpkeep(); });
    document.getElementById("nextSteps")?.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest && e.target.closest("[data-next]");
      if (btn) runNextStep(btn);
    });
    const otherBox = document.getElementById("otherProduct");
    const moveIt = () => moveToOwnProduct(otherBox.querySelector("[data-app-name]")?.value);
    otherBox?.addEventListener("click", (e) => {
      if (e.target && e.target.closest && e.target.closest("[data-move]")) moveIt();
    });
    otherBox?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target && e.target.closest && e.target.closest("[data-app-name]")) moveIt();
    });
    document.getElementById("scanNotes")?.addEventListener("click", (e) => {
      const ask = e.target && e.target.closest && e.target.closest("[data-uc-copy]");
      if (ask) copyFrom(ask, ask.getAttribute("data-uc-copy"), "nsGo_command");
    });
    document.getElementById("sbomCheck")?.addEventListener("click", (e) => {
      const ask = e.target && e.target.closest && e.target.closest("[data-sbom-request]");
      if (ask) copySbomRequest(ask);
    });
    document.getElementById("firstQueryOnlineBtn")?.addEventListener("click", () => window.CRACOMPLY_PRIVACY_MODE?.set(false));
    document.getElementById("firstQueryOfflineBtn")?.addEventListener("click", () => window.CRACOMPLY_PRIVACY_MODE?.set(true));
    window.addEventListener("cracomply:privacy-mode-changed", () => {
      const run = waiting;
      waiting = null;
      firstQueryBox?.classList.add("hidden");
      if (run) run();
    });
    fileInput.addEventListener("change", (e) => {
      takeFiles(e.target.files);
      e.target.value = ""; // choosing the same file again after editing it must start a new scan
    });
    dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    const takeDrop = (e) => {
      // The entries are only readable during this event, so they are taken before anything else.
      const entries = Array.from(e.dataTransfer.items || []).map((i) => (i.kind === "file" && i.webkitGetAsEntry ? i.webkitGetAsEntry() : null)).filter(Boolean);
      if (entries.some((x) => x.isDirectory)) takeFolder(filesFromEntries(entries));
      else takeFiles(e.dataTransfer.files);
    };
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      takeDrop(e);
    });

    // The home page starts the same check: the result, a question or an error is always shown in the scanner.
    const home = document.getElementById("view-overview");
    const homeStart = document.getElementById("homeStart");
    home?.addEventListener("dragover", (e) => { e.preventDefault(); homeStart?.classList.add("dragover"); });
    home?.addEventListener("dragleave", (e) => { if (!home.contains(e.relatedTarget)) homeStart?.classList.remove("dragover"); });
    home?.addEventListener("drop", (e) => {
      e.preventDefault();
      homeStart?.classList.remove("dragover");
      takeDrop(e);
    });
    document.getElementById("homeFileBtn")?.addEventListener("click", () => fileInput.click());
    const homeFolderBtn = document.getElementById("homeFolderBtn");
    homeFolderBtn?.addEventListener("click", () => folderBtn?.click());
    homeFolderBtn?.classList.toggle("hidden", !folderBtn || folderBtn.classList.contains("hidden"));
    document.getElementById("homeRepoForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const repo = document.getElementById("homeRepo").value.trim();
      if (!repo) return;
      document.getElementById("ghRepoInput").value = repo;
      openView("view-scanner");
      document.getElementById("ghScanBtn").click();
    });

    document.getElementById("demoBtn").addEventListener("click", () => {
      // Lockfile written by npm (packages as of May 2021): real versions, licences and hashes.
      const packages = { "": { name: "demo-web-app", version: "2.4.0", dependencies: {"axios": "0.21.1", "jsonwebtoken": "8.5.1", "lodash": "4.17.15", "mkdirp": "0.5.5", "ws": "7.4.5"} } };
      [
        ["axios", "0.21.1", "MIT", "dKQiRHxGD9PPRIUNIWvZhPTPpl1rf/OxTYKsqKUDjBwYylTvV7SjSHJb9ratfyzM6wCdLCOYLzs73qpg5c4iGA==", {"follow-redirects": "^1.10.0"}],
        ["buffer-equal-constant-time", "1.0.1", "BSD-3-Clause", "zRpUiDwd/xk6ADqPMATG8vc9VPrkck7T07OIx0gnjmJAnHnTVXNQG3vfvWNuiZIkwu9KrKdA1iJKfsfTVxE6NA=="],
        ["ecdsa-sig-formatter", "1.0.11", "Apache-2.0", "nagl3RYrbNv6kQkeJIpt6NJZy8twLB/2vtz6yN9Z4vRKHN4/QZJIEbqohALSgwKdnksuY3k5Addp5lg8sVoVcQ==", {"safe-buffer": "^5.0.1"}],
        ["follow-redirects", "1.14.1", "MIT", "HWqDgT7ZEkqRzBvc2s64vSZ/hfOceEol3ac/7tKwzuvEyWx3/4UegXh5oBOIotkGsObyk3xznnSRVADBgWSQVg=="],
        ["jsonwebtoken", "8.5.1", "MIT", "XjwVfRS6jTMsqYs0EsuJ4LGxXV14zQybNd4L2r0UvbVnSF9Af8x7p5MzbJ90Ioz/9TI41/hTCvznF/loiSzn8w==", {"jws": "^3.2.2", "lodash.includes": "^4.3.0", "lodash.isboolean": "^3.0.3", "lodash.isinteger": "^4.0.4", "lodash.isnumber": "^3.0.3", "lodash.isplainobject": "^4.0.6", "lodash.isstring": "^4.0.1", "lodash.once": "^4.0.0", "ms": "^2.1.1", "semver": "^5.6.0"}],
        ["jwa", "1.4.1", "MIT", "qiLX/xhEEFKUAJ6FiBMbes3w9ATzyk5W7Hvzpa/SLYdxNtng+gcurvrI7TbACjIXlsJyr05/S1oUhZrc63evQA==", {"buffer-equal-constant-time": "1.0.1", "ecdsa-sig-formatter": "1.0.11", "safe-buffer": "^5.0.1"}],
        ["jws", "3.2.2", "MIT", "YHlZCB6lMTllWDtSPHz/ZXTsi8S00usEV6v1tjq8tOUZzw7DpSDWVXjXDre6ed1w/pd495ODpHZYSdkRTsa0HA==", {"jwa": "^1.4.1", "safe-buffer": "^5.0.1"}],
        ["lodash", "4.17.15", "MIT", "8xOcRHvCjnocdS5cpwXQXVzmmh5e5+saE2QGoeQmbKmRS6J3VQppPOIt0MnmE+4xlZoumy0GPG0D0MVIQbNA1A=="],
        ["lodash.includes", "4.3.0", "MIT", "W3Bx6mdkRTGtlJISOvVD/lbqjTlPPUDTMnlXZFnVwi9NKJ6tiAk6LVdlhZMm17VZisqhKcgzpO5Wz91PCt5b0w=="],
        ["lodash.isboolean", "3.0.3", "MIT", "Bz5mupy2SVbPHURB98VAcw+aHh4vRV5IPNhILUCsOzRmsTmSQ17jIuqopAentWoehktxGd9e/hbIXq980/1QJg=="],
        ["lodash.isinteger", "4.0.4", "MIT", "DBwtEWN2caHQ9/imiNeEA5ys1JoRtRfY3d7V9wkqtbycnAmTvRRmbHKDV4a0EYc678/dia0jrte4tjYwVBaZUA=="],
        ["lodash.isnumber", "3.0.3", "MIT", "QYqzpfwO3/CWf3XP+Z+tkQsfaLL/EnUlXWVkIk5FUPc4sBdTehEqZONuyRt2P67PXAk+NXmTBcc97zw9t1FQrw=="],
        ["lodash.isplainobject", "4.0.6", "MIT", "oSXzaWypCMHkPC3NvBEaPHf0KsA5mvPrOPgQWDsbg8n7orZ290M0BmC/jgRZ4vcJ6DTAhjrsSYgdsW/F+MFOBA=="],
        ["lodash.isstring", "4.0.1", "MIT", "0wJxfxH1wgO3GrbuP+dTTk7op+6L41QCXbGINEmD+ny/G/eCqGzxyCsh7159S+mgDDcoarnBw6PC1PS5+wUGgw=="],
        ["lodash.once", "4.1.1", "MIT", "Sb487aTOCr9drQVL8pIxOzVhafOjZN9UU54hiN8PU3uAiSV7lx1yYNpbNmex2PK6dSJoNTSJUUswT651yww3Mg=="],
        ["minimist", "1.2.5", "MIT", "FM9nNUYrRBAELZQT3xeZQ7fmMOBg6nWNmJKTcgsJeaLstP/UODVpGsr5OhXhhXg6f+qtJ8uiZ+PUxkDWcgIXLw=="],
        ["mkdirp", "0.5.5", "MIT", "NKmAlESf6jMGym1++R0Ra7wvhV+wFW63FaSOFPwRahvea0gMUcGUhVeAg/0BC0wiv9ih5NYPB1Wn1UEI1/L+xQ==", {"minimist": "^1.2.5"}],
        ["ms", "2.1.3", "MIT", "6FlzubTLZG3J2a/NVCAleEhjzq5oxgHyaCU9yYXvcLsvoVaHJq/s5xXI6/XXP6tz7R9xAOtHnSO/tXtF3WRTlA=="],
        ["safe-buffer", "5.2.1", "MIT", "rp3So07KcdmmKbGvgaNxQSJr7bGVSVk5S9Eq1F+ppbRo70+YeaDxkw5Dd8NPN+GD6bjnYm2VuPuCXmpuYvmCXQ=="],
        ["semver", "5.7.1", "ISC", "sauaDf/PZdVgrLTNYHRtpXa1iRiKcaebiKQ1BJdpQlWH2lCvexQdX55snPFyK7QzpudqbCI0qXFfOasHdyNDGQ=="],
        ["ws", "7.4.5", "MIT", "xzyu3hFvomRfXKH8vOFMU3OguG6oOvhXMo3xsGy3xWExqaM2dxBbVxuD99O7m3ZUFMvvscsZDqxfgMaRr/Nr1g=="],
      ].forEach(([name, version, license, hash, dependencies]) => {
        packages[`node_modules/${name}`] = { version, license, integrity: `sha512-${hash}`, dependencies };
      });
      const samplePkgLock = JSON.stringify({ name: "demo-web-app", version: "2.4.0", lockfileVersion: 3, packages });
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
        document.querySelectorAll(".tab-btn").forEach((b) => { b.classList.remove("active"); b.setAttribute("aria-current", "false"); });
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        btn.setAttribute("aria-current", "true");
        const target = document.getElementById(btn.getAttribute("data-tab"));
        if (target) target.classList.add("active");
      });
    });

    ["closeDecideBtn", "closeDecideBackdrop"].forEach((id) => { const el = document.getElementById(id); if (el) el.addEventListener("click", closeDecide); });

    const modal = document.getElementById("manualModal");
    const openManual = () => modal && modal.classList.remove("hidden");
    const closeManual = () => modal && modal.classList.add("hidden");
    ["openManualBtn"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", openManual);
    });
    ["closeManualBtn", "closeManualBackdrop"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", closeManual);
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeManual(); });

    window.CRACOMPLY_LAST_SCAN = () => lastScanContext;
    window.CRACOMPLY_SCAN_API = { buildPurl, declaredHint, commandsFor, readVex, answersFor, answerSays, answersHtml, useAnswer, pickManifests, filesFromEntries, MAX_FILES,
      computeScoreAndCounts,
      coverageOf,
      singularize,
      buildExecSummary,
      buildEvaluationStatus,
      buildExecutivePdfHtml,
      validateOsvBatchResponse,
      parseManifestDetailed,
      cleanHistory,
      packDeps,
      readInventory,
      buildCycloneDx,
      buildOpenVex,
      validateOpenVexFindings, decide, decideHtml, importsIn, importsPackage, canReadCode, readCode, codeUse, codeLine, codeSummary, codeCounts, codeReport, lookInCode: (...a) => lookInCode(...a), openDecide, findingRow, kevRow, pagerHtml, setTriage, useEarlier,
      classifySeverity,
      extractFixedVersion,
      mergeAliasedFindings,
      compareVersions,
      buildFixCommands,
      buildFixPlan,
      lookAlikes,
      lookAlikesHtml,
      nameDiff,
      popularNames: () => POPULAR,
      planNotes,
      readFixData,
      nextSteps,
      upkeepOf,
      supportOf,
      supportRows,
      withdrawnRows,
      packDep,
      checkUpkeep,
      ut, showStored,
      buildPlanMarkdown,
      publishedAgo,
      oldestLine,
      taskText, noticeForCustomers, questionsForMaintainer, knownProduct,
      enrichAdvisories,
      filterFindings,
      reachLine,
      exportCsvText,
      computeMultiVersionDiff,
      scanEntries,
      moveToOwnProduct,
      scanDependencies,
      recheckScan,
      watchedProducts,
      renderWatch,
      checkWatched,
      bindLastScanToProject,
      cancelActiveScan,
      loadKevDataset,
      isCopyleftReviewNeeded,
      licenceGroup,
      licenceBar,
      severityBar,
      exploitedNow,
      reminderCalendar,
      calendarFile,
      downloadFile,
      updateClassifier,
      buildFreeDiagnosticHandoff,
      setKevLoadState: (st) => { kevLoadState = st; },
      getKevLoadState: () => kevLoadState,
      setLang: applyLang,
      scanNotes,
      uncheckedGroups,
      assessSbom,
      sbomRequest,
      UI_TEXT,
      setKevSet: (ids) => { kevSet = new Set((ids || []).map((x) => String(x || "").toUpperCase())); },
    };
    document.getElementById("cancelScanBtn")?.addEventListener("click", cancelActiveScan);
    window.addEventListener("cracomply:project-details", syncAnnexVPreviewInputsForProject);
    window.addEventListener("cracomply:project-changed", (e) => {
      const changedTo = e && e.detail;
      const nextProj = changedTo ? (changedTo.isFictional ? null : changedTo) : getActiveProjectMeta();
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
      if (lastScanContext && !lastScanContext.isDemo && !isSameProjectMeta(lastScanContext.projectId ? { id: lastScanContext.projectId, version: lastScanContext.projectVersion } : null, nextProj)) {
        lastScanContext = null;
        showSbomChecks([]);
        const resEl = document.getElementById("scanResults");
        if (resEl) resEl.classList.add("hidden");
      }
      renderHistory();
      syncAnnexVPreviewInputsForProject();
      renderAnnexIChecklistForProject();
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
    /* kit-samples:begin */
    const PRO_DEMO_SAMPLES_I18N = {
  "en": {
    "annex7": "Technical documentation (Annex VII)\n\n[FICTIONAL EXAMPLE — NOT EVIDENCE OF CONFORMITY]\n\n1. General description of the product\n\n- Manufacturer: NordicTelemetry AB (FICTIONAL EXAMPLE)\n- Address: 1 Example Street, 111 00 Stockholm, Sweden\n- Product with digital elements: NordicEdge Collector v2.1.0\n- Category and conformity assessment route: Default category: internal control, module A (Art. 32(1))\n- Placed on the market on: 17 January 2028\n- General description and intended purpose: Telemetry agent that collects readings from industrial sensors and sends them encrypted (TLS 1.3) to the customer's server. It has no default passwords.\n- Software versions that affect compliance, (1)(b): Firmware 2.1.0 and later. Version 2.0 did not verify the signature of updates.\n- User information and instructions of Annex II, (1)(d): User manual UM-21, chapters 2 (secure installation) and 7 (updates and end of support).\n\n2. Design, development, production and vulnerability handling\n\n- Design, development and system architecture, (2)(a): Embedded Linux gateway. Three services: sensor reading, local storage and encrypted sending to the customer's server. Diagram: ARC-04.\n- Vulnerability handling: disclosure policy, contact and secure distribution of updates, (2)(b): Policy published on the website and in security.txt. Updates are signed and downloaded over HTTPS.\n- Contact for reporting vulnerabilities: security@nordictelemetry.example\n- Production and monitoring processes and their validation, (2)(c): Each unit is loaded with signed firmware and checked at the end of the line. Procedure PR-12, validated in November 2026.\n\n[…]",
    "annex5": "EU declaration of conformity (Annex V)\n\n[FICTIONAL EXAMPLE — NOT EVIDENCE OF CONFORMITY]\n\n1. Product with digital elements: NordicEdge Collector v2.1.0\n2. Manufacturer: NordicTelemetry AB (FICTIONAL EXAMPLE), 1 Example Street, 111 00 Stockholm, Sweden\n3. This EU declaration of conformity is issued under the sole responsibility of the manufacturer.\n4. Object of the declaration: Telemetry agent that collects readings from industrial sensors and sends them encrypted (TLS 1.3) to the customer's server. It has no default passwords.\n5. The object of the declaration described above is in conformity with the relevant Union harmonisation legislation: Regulation (EU) 2024/2847.\n6. Standards, common specifications or certification schemes applied: None applied.\n7. Notified body and certificate: Not applicable (internal control, module A)\n8. Additional information: End of the support period (Art. 13(8)): 17 January 2033\n\n- Signed for and on behalf of: NordicTelemetry AB (FICTIONAL EXAMPLE)\n- Person who will sign (name and position): Astrid Lindholm, CTO\n- Place of signature: [PENDING]\n- Effective signature date: [PENDING]\n- Signature status: PENDING SIGNATURE. Exporting or approving this document does not sign it.\n- Reviewed by: Erik Johansson\n- Document status: In review\n- Document date: 14 December 2026\n\nPlace: __________________    Date: ____________    Signature: ________________________\n\n---\n\n*This Kit helps you prepare documentation under Regulation (EU) 2024/2847. It does not certify the product, does not replace legal advice and does not guarantee conformity. The manufacturer checks, completes and signs every document.*",
    "vex": "{\n  \"@context\": \"https://openvex.dev/ns/v0.2.0\",\n  \"@id\": \"urn:cracomply:vex:nordicedge:20261214090000000\",\n  \"author\": \"NordicTelemetry AB (FICTIONAL EXAMPLE)\",\n  \"timestamp\": \"2026-12-14T09:00:00.000Z\",\n  \"version\": 1,\n  \"tooling\": \"CRAComply Pro Kit\",\n  \"statements\": [\n    {\n      \"vulnerability\": {\n        \"name\": \"CVE-2024-00001\"\n      },\n      \"products\": [\n        {\n          \"@id\": \"pkg:generic/nordicedge-collector@2.1.0\",\n          \"subcomponents\": [\n            {\n              \"@id\": \"pkg:generic/example-lib@1.0.0\"\n            }\n          ]\n        }\n      ],\n      \"status\": \"not_affected\",\n      \"justification\": \"vulnerable_code_not_in_execute_path\",\n      \"impact_statement\": \"Call analysis EX-1 (fictional)\",\n      \"status_notes\": \"FICTIONAL EXAMPLE — NOT EVIDENCE OF CONFORMITY\"\n    }\n  ]\n}",
    "diff": "Dependency comparison\nPrevious: v2.0.0/package-lock.json (components: 4, package-lock.json)\nNew: v2.1.0/package-lock.json (components: 4, package-lock.json)\nAdded: 1 | Removed: 1 | Upgraded: 2 | Downgraded: 0 | Multi-version: 0\n\nNewer version\n  ^ npm:express: 4.18.2 → 4.21.1\n  ^ npm:ws: 8.16.0 → 8.18.0\n\nAdded\n  + npm:zod@3.23.8\n\nRemoved\n  - npm:legacy-util@0.9.1",
    "csv": "\"Section\",\"ID\",\"Name\",\"Status\",\"Owner or source\",\"Evidence and details\"\n\"Product\",\"\",\"NordicEdge Collector\",\"In review\",\"NordicTelemetry AB (FICTIONAL EXAMPLE)\",\"Version: 2.1.0 | End of support: 2033-01-17 | Category: Not listed in Annex III or IV (default)\"\n\"Requirement\",\"ART14_VULN\",\"Procedure to report actively exploited vulnerabilities within 24 h, 72 h and 14 days (Art. 14(1) and (2))\",\"Confirmed\",\"Incident reporting\",\"SOP-ART14-v1.pdf (fictional)\"\n\"Requirement\",\"ART14_INC\",\"Procedure to report severe incidents within 24 h, 72 h and one month (Art. 14(3) and (4))\",\"Pending\",\"Incident reporting\",\"\"\n\"Requirement\",\"ANNEX1_SBOM\",\"Machine-readable SBOM covering at least the top-level dependencies (Annex I, Part II(1))\",\"Confirmed\",\"Vulnerabilities and suppliers\",\"sbom-cyclonedx-1.6.json (fictional)\"\n\"Requirement\",\"ANNEX1_RISK\",\"Cybersecurity risk assessment (Art. 13(2) to (4))\",\"Pending\",\"Product security\",\"\"\n\"Requirement\",\"ANNEX1_SEC\",\"Secure default configuration and protection of data (Annex I, Part I(2)(b) and (e))\",\"Pending\",\"Product security\",\"\"\n\"Requirement\",\"ANNEX1_CVD\",\"Coordinated vulnerability disclosure policy (Annex I, Part II(5))\",\"Pending\",\"Vulnerabilities and suppliers\",\"\"\n\"Requirement\",\"ART13_SUP\",\"Support period set and security updates kept available (Art. 13(8) and (9))\",\"Pending\",\"Documents and support\",\"\"\n\"Requirement\",\"ART13_SUPP\",\"Due diligence on third-party components (Art. 13(5))\",\"Pending\",\"Vulnerabilities and suppliers\",\"\"\n\"Requirement\",\"ANNEX7_FILE\",\"Technical documentation complete and kept (Art. 31 and Annex VII)\",\"Pending\",\"Documents and support\",\"\"\n\"Requirement\",\"ANNEX5_DOC\",\"EU declaration of conformity signed and CE marking affixed (Arts. 28 and 30)\",\"Pending\",\"Documents and support\",\"\"\n[…]"
  },
  "es": {
    "annex7": "Documentación técnica (anexo VII)\n\n[EJEMPLO FICTICIO — NO ES PRUEBA DE CONFORMIDAD]\n\n1. Descripción general del producto\n\n- Fabricante: NordicTelemetry AB (EJEMPLO FICTICIO)\n- Dirección: Calle Ejemplo 1, 111 00 Estocolmo, Suecia\n- Producto con elementos digitales: NordicEdge Collector v2.1.0\n- Categoría y vía de evaluación de la conformidad: Categoría por defecto: control interno, módulo A (art. 32(1))\n- Introducido en el mercado el: 17 de enero de 2028\n- Descripción general y finalidad prevista: Agente de telemetría que recoge lecturas de sensores industriales y las envía cifradas (TLS 1.3) al servidor del cliente. No tiene contraseñas por defecto.\n- Versiones de software que afectan al cumplimiento, (1)(b): Firmware 2.1.0 y posteriores. La versión 2.0 no verificaba la firma de las actualizaciones.\n- Información e instrucciones para el usuario del anexo II, (1)(d): Manual de usuario UM-21, capítulos 2 (instalación segura) y 7 (actualizaciones y fin del soporte).\n\n2. Diseño, desarrollo, producción y gestión de vulnerabilidades\n\n- Diseño, desarrollo y arquitectura del sistema, (2)(a): Pasarela con Linux embebido. Tres servicios: lectura de sensores, almacenamiento local y envío cifrado al servidor del cliente. Esquema: ARC-04.\n- Gestión de vulnerabilidades: política de divulgación, contacto y distribución segura de actualizaciones, (2)(b): Política publicada en la web y en security.txt. Las actualizaciones van firmadas y se descargan por HTTPS.\n- Contacto para avisar de vulnerabilidades: security@nordictelemetry.example\n- Procesos de producción y seguimiento y su validación, (2)(c): Cada unidad se carga con firmware firmado y se comprueba al final de la línea. Procedimiento PR-12, validado en noviembre de 2026.\n\n[…]",
    "annex5": "Declaración UE de conformidad (anexo V)\n\n[EJEMPLO FICTICIO — NO ES PRUEBA DE CONFORMIDAD]\n\n1. Producto con elementos digitales: NordicEdge Collector v2.1.0\n2. Fabricante: NordicTelemetry AB (EJEMPLO FICTICIO), Calle Ejemplo 1, 111 00 Estocolmo, Suecia\n3. La presente declaración UE de conformidad se expide bajo la exclusiva responsabilidad del fabricante.\n4. Objeto de la declaración: Agente de telemetría que recoge lecturas de sensores industriales y las envía cifradas (TLS 1.3) al servidor del cliente. No tiene contraseñas por defecto.\n5. El objeto de la declaración descrito anteriormente es conforme con la legislación de armonización pertinente de la Unión: Reglamento (UE) 2024/2847.\n6. Normas, especificaciones comunes o esquemas de certificación aplicados: No se ha aplicado ninguna.\n7. Organismo notificado y certificado: No aplicable (control interno, módulo A)\n8. Información adicional: Fin del período de soporte (art. 13(8)): 17 de enero de 2033\n\n- Firmado por y en nombre de: NordicTelemetry AB (EJEMPLO FICTICIO)\n- Persona que firmará (nombre y cargo): Astrid Lindholm, CTO\n- Lugar de firma: [PENDIENTE]\n- Fecha efectiva de firma: [PENDIENTE]\n- Estado de firma: PENDIENTE DE FIRMA. Exportar o aprobar este documento no equivale a firmarlo.\n- Revisado por: Erik Johansson\n- Estado del documento: En revisión\n- Fecha del documento: 14 de diciembre de 2026\n\nLugar: __________________    Fecha: ____________    Firma: ________________________\n\n---\n\n*Este Kit te ayuda a preparar la documentación del Reglamento (UE) 2024/2847. No certifica el producto, no sustituye el asesoramiento jurídico y no garantiza la conformidad. El fabricante revisa, completa y firma cada documento.*",
    "vex": "{\n  \"@context\": \"https://openvex.dev/ns/v0.2.0\",\n  \"@id\": \"urn:cracomply:vex:nordicedge:20261214090000000\",\n  \"author\": \"NordicTelemetry AB (EJEMPLO FICTICIO)\",\n  \"timestamp\": \"2026-12-14T09:00:00.000Z\",\n  \"version\": 1,\n  \"tooling\": \"CRAComply Pro Kit\",\n  \"statements\": [\n    {\n      \"vulnerability\": {\n        \"name\": \"CVE-2024-00001\"\n      },\n      \"products\": [\n        {\n          \"@id\": \"pkg:generic/nordicedge-collector@2.1.0\",\n          \"subcomponents\": [\n            {\n              \"@id\": \"pkg:generic/example-lib@1.0.0\"\n            }\n          ]\n        }\n      ],\n      \"status\": \"not_affected\",\n      \"justification\": \"vulnerable_code_not_in_execute_path\",\n      \"impact_statement\": \"Análisis de llamadas EX-1 (ficticio)\",\n      \"status_notes\": \"EJEMPLO FICTICIO — NO ES PRUEBA DE CONFORMIDAD\"\n    }\n  ]\n}",
    "diff": "Comparación de dependencias\nAnterior: v2.0.0/package-lock.json (componentes: 4, package-lock.json)\nNueva: v2.1.0/package-lock.json (componentes: 4, package-lock.json)\nAñadidos: 1 | Eliminados: 1 | Actualizados: 2 | Revertidos a una versión anterior: 0 | Varias versiones: 0\n\nVersión más reciente\n  ^ npm:express: 4.18.2 → 4.21.1\n  ^ npm:ws: 8.16.0 → 8.18.0\n\nAñadidos\n  + npm:zod@3.23.8\n\nEliminados\n  - npm:legacy-util@0.9.1",
    "csv": "\"Sección\",\"ID\",\"Nombre\",\"Estado\",\"Responsable u origen\",\"Evidencia y detalles\"\n\"Producto\",\"\",\"NordicEdge Collector\",\"En revisión\",\"NordicTelemetry AB (EJEMPLO FICTICIO)\",\"Versión: 2.1.0 | Fin del soporte: 2033-01-17 | Categoría: No figura en los anexos III ni IV (por defecto)\"\n\"Requisito\",\"ART14_VULN\",\"Procedimiento para notificar vulnerabilidades aprovechadas activamente en 24 h, 72 h y 14 días (art. 14(1) y (2))\",\"Confirmado\",\"Notificación de incidentes\",\"SOP-ART14-v1.pdf (ficticio)\"\n\"Requisito\",\"ART14_INC\",\"Procedimiento para notificar incidentes graves en 24 h, 72 h y un mes (art. 14(3) y (4))\",\"Pendiente\",\"Notificación de incidentes\",\"\"\n\"Requisito\",\"ANNEX1_SBOM\",\"SBOM en formato legible por máquina que cubra al menos las dependencias de primer nivel (anexo I, parte II(1))\",\"Confirmado\",\"Vulnerabilidades y proveedores\",\"sbom-cyclonedx-1.6.json (ficticio)\"\n\"Requisito\",\"ANNEX1_RISK\",\"Evaluación de riesgos de ciberseguridad (art. 13(2) a (4))\",\"Pendiente\",\"Seguridad del producto\",\"\"\n\"Requisito\",\"ANNEX1_SEC\",\"Configuración segura por defecto y protección de los datos (anexo I, parte I(2)(b) y (e))\",\"Pendiente\",\"Seguridad del producto\",\"\"\n\"Requisito\",\"ANNEX1_CVD\",\"Política de divulgación coordinada de vulnerabilidades (anexo I, parte II(5))\",\"Pendiente\",\"Vulnerabilidades y proveedores\",\"\"\n\"Requisito\",\"ART13_SUP\",\"Período de soporte fijado y actualizaciones de seguridad disponibles (art. 13(8) y (9))\",\"Pendiente\",\"Documentos y soporte\",\"\"\n\"Requisito\",\"ART13_SUPP\",\"Diligencia debida con los componentes de terceros (art. 13(5))\",\"Pendiente\",\"Vulnerabilidades y proveedores\",\"\"\n\"Requisito\",\"ANNEX7_FILE\",\"Documentación técnica completa y conservada (art. 31 y anexo VII)\",\"Pendiente\",\"Documentos y soporte\",\"\"\n\"Requisito\",\"ANNEX5_DOC\",\"Declaración UE de conformidad firmada y marcado CE colocado (arts. 28 y 30)\",\"Pendiente\",\"Documentos y soporte\",\"\"\n[…]"
  },
  "de": {
    "annex7": "Technische Dokumentation (Anhang VII)\n\n[FIKTIVES BEISPIEL — KEIN KONFORMITÄTSNACHWEIS]\n\n1. Allgemeine Beschreibung des Produkts\n\n- Hersteller: NordicTelemetry AB (FIKTIVES BEISPIEL)\n- Anschrift: Musterstraße 1, 111 00 Stockholm, Schweden\n- Produkt mit digitalen Elementen: NordicEdge Collector v2.1.0\n- Kategorie und Konformitätsbewertungsverfahren: Standardkategorie: interne Kontrolle, Modul A (Art. 32(1))\n- In Verkehr gebracht am: 17. Januar 2028\n- Allgemeine Beschreibung und Zweckbestimmung: Telemetrie-Agent, der Messwerte industrieller Sensoren erfasst und verschlüsselt (TLS 1.3) an den Server des Kunden sendet. Er hat keine Standardpasswörter.\n- Softwareversionen mit Einfluss auf die Konformität, (1)(b): Firmware 2.1.0 und neuer. Version 2.0 prüfte die Signatur von Updates nicht.\n- Informationen und Anleitungen für Nutzer nach Anhang II, (1)(d): Benutzerhandbuch UM-21, Kapitel 2 (sichere Installation) und 7 (Updates und Ende der Unterstützung).\n\n2. Konzeption, Entwicklung, Herstellung und Behandlung von Schwachstellen\n\n- Konzeption, Entwicklung und Systemarchitektur, (2)(a): Gateway mit Embedded Linux. Drei Dienste: Sensorerfassung, lokale Speicherung und verschlüsselte Übertragung an den Server des Kunden. Schema: ARC-04.\n- Behandlung von Schwachstellen: Offenlegungsstrategie, Kontakt und sichere Verteilung von Aktualisierungen, (2)(b): Richtlinie auf der Website und in security.txt veröffentlicht. Updates sind signiert und werden über HTTPS geladen.\n- Kontakt zum Melden von Schwachstellen: security@nordictelemetry.example\n- Herstellungs- und Überwachungsprozesse und ihre Validierung, (2)(c): Jedes Gerät erhält signierte Firmware und wird am Linienende geprüft. Verfahren PR-12, validiert im November 2026.\n\n[…]",
    "annex5": "EU-Konformitätserklärung (Anhang V)\n\n[FIKTIVES BEISPIEL — KEIN KONFORMITÄTSNACHWEIS]\n\n1. Produkt mit digitalen Elementen: NordicEdge Collector v2.1.0\n2. Hersteller: NordicTelemetry AB (FIKTIVES BEISPIEL), Musterstraße 1, 111 00 Stockholm, Schweden\n3. Die alleinige Verantwortung für die Ausstellung dieser EU-Konformitätserklärung trägt der Hersteller.\n4. Gegenstand der Erklärung: Telemetrie-Agent, der Messwerte industrieller Sensoren erfasst und verschlüsselt (TLS 1.3) an den Server des Kunden sendet. Er hat keine Standardpasswörter.\n5. Der oben beschriebene Gegenstand der Erklärung erfüllt die einschlägigen Harmonisierungsrechtsvorschriften der Union: Verordnung (EU) 2024/2847.\n6. Angewandte Normen, gemeinsame Spezifikationen oder Zertifizierungsschemata: Keine angewandt.\n7. Notifizierte Stelle und Bescheinigung: Nicht anwendbar (interne Kontrolle, Modul A)\n8. Zusätzliche Angaben: Ende des Unterstützungszeitraums (Art. 13(8)): 17. Januar 2033\n\n- Unterzeichnet für und im Namen von: NordicTelemetry AB (FIKTIVES BEISPIEL)\n- Vorgesehene unterzeichnende Person (Name und Funktion): Astrid Lindholm, CTO\n- Ort der Unterzeichnung: [AUSSTEHEND]\n- Tatsächliches Unterschriftsdatum: [AUSSTEHEND]\n- Unterschriftsstatus: UNTERSCHRIFT AUSSTEHEND. Export oder Freigabe dieses Dokuments ersetzt keine Unterschrift.\n- Geprüft von: Erik Johansson\n- Dokumentstatus: In Prüfung\n- Datum des Dokuments: 14. Dezember 2026\n\nOrt: __________________    Datum: ____________    Unterschrift: ________________________\n\n---\n\n*Dieses Kit hilft bei der Vorbereitung der Dokumentation nach der Verordnung (EU) 2024/2847. Es zertifiziert das Produkt nicht, ersetzt keine Rechtsberatung und garantiert keine Konformität. Der Hersteller prüft, ergänzt und unterzeichnet jedes Dokument.*",
    "vex": "{\n  \"@context\": \"https://openvex.dev/ns/v0.2.0\",\n  \"@id\": \"urn:cracomply:vex:nordicedge:20261214090000000\",\n  \"author\": \"NordicTelemetry AB (FIKTIVES BEISPIEL)\",\n  \"timestamp\": \"2026-12-14T09:00:00.000Z\",\n  \"version\": 1,\n  \"tooling\": \"CRAComply Pro Kit\",\n  \"statements\": [\n    {\n      \"vulnerability\": {\n        \"name\": \"CVE-2024-00001\"\n      },\n      \"products\": [\n        {\n          \"@id\": \"pkg:generic/nordicedge-collector@2.1.0\",\n          \"subcomponents\": [\n            {\n              \"@id\": \"pkg:generic/example-lib@1.0.0\"\n            }\n          ]\n        }\n      ],\n      \"status\": \"not_affected\",\n      \"justification\": \"vulnerable_code_not_in_execute_path\",\n      \"impact_statement\": \"Aufrufanalyse EX-1 (fiktiv)\",\n      \"status_notes\": \"FIKTIVES BEISPIEL — KEIN KONFORMITÄTSNACHWEIS\"\n    }\n  ]\n}",
    "diff": "Vergleich der Abhängigkeiten\nVorher: v2.0.0/package-lock.json (Komponenten: 4, package-lock.json)\nNeu: v2.1.0/package-lock.json (Komponenten: 4, package-lock.json)\nHinzugekommen: 1 | Entfallen: 1 | Aktualisiert: 2 | Zurückgestuft: 0 | Mehrere Versionen: 0\n\nNeuere Version\n  ^ npm:express: 4.18.2 → 4.21.1\n  ^ npm:ws: 8.16.0 → 8.18.0\n\nHinzugekommen\n  + npm:zod@3.23.8\n\nEntfallen\n  - npm:legacy-util@0.9.1",
    "csv": "\"Abschnitt\",\"ID\",\"Bezeichnung\",\"Status\",\"Verantwortlich oder Quelle\",\"Nachweis und Einzelheiten\"\n\"Produkt\",\"\",\"NordicEdge Collector\",\"In Prüfung\",\"NordicTelemetry AB (FIKTIVES BEISPIEL)\",\"Version: 2.1.0 | Ende der Unterstützung: 2033-01-17 | Kategorie: Nicht in Anhang III oder IV aufgeführt (Standard)\"\n\"Anforderung\",\"ART14_VULN\",\"Verfahren zur Meldung aktiv ausgenutzter Schwachstellen in 24 h, 72 h und 14 Tagen (Art. 14(1) und (2))\",\"Bestätigt\",\"Meldung von Vorfällen\",\"SOP-ART14-v1.pdf (fiktiv)\"\n\"Anforderung\",\"ART14_INC\",\"Verfahren zur Meldung schwerwiegender Sicherheitsvorfälle in 24 h, 72 h und einem Monat (Art. 14(3) und (4))\",\"Offen\",\"Meldung von Vorfällen\",\"\"\n\"Anforderung\",\"ANNEX1_SBOM\",\"Maschinenlesbare SBOM, die mindestens die obersten Abhängigkeiten umfasst (Anhang I Teil II Nr. 1)\",\"Bestätigt\",\"Schwachstellen und Lieferanten\",\"sbom-cyclonedx-1.6.json (fiktiv)\"\n\"Anforderung\",\"ANNEX1_RISK\",\"Bewertung der Cybersicherheitsrisiken (Art. 13(2) bis (4))\",\"Offen\",\"Produktsicherheit\",\"\"\n\"Anforderung\",\"ANNEX1_SEC\",\"Sichere Standardkonfiguration und Schutz der Daten (Anhang I Teil I Nr. 2 Buchst. b und e)\",\"Offen\",\"Produktsicherheit\",\"\"\n\"Anforderung\",\"ANNEX1_CVD\",\"Strategie für die koordinierte Offenlegung von Schwachstellen (Anhang I Teil II Nr. 5)\",\"Offen\",\"Schwachstellen und Lieferanten\",\"\"\n\"Anforderung\",\"ART13_SUP\",\"Unterstützungszeitraum festgelegt und Sicherheitsaktualisierungen verfügbar (Art. 13(8) und (9))\",\"Offen\",\"Dokumente und Unterstützung\",\"\"\n\"Anforderung\",\"ART13_SUPP\",\"Sorgfaltspflicht bei Komponenten Dritter (Art. 13(5))\",\"Offen\",\"Schwachstellen und Lieferanten\",\"\"\n\"Anforderung\",\"ANNEX7_FILE\",\"Technische Dokumentation vollständig und aufbewahrt (Art. 31 und Anhang VII)\",\"Offen\",\"Dokumente und Unterstützung\",\"\"\n\"Anforderung\",\"ANNEX5_DOC\",\"EU-Konformitätserklärung unterzeichnet und CE-Kennzeichnung angebracht (Art. 28 und 30)\",\"Offen\",\"Dokumente und Unterstützung\",\"\"\n[…]"
  },
  "fr": {
    "annex7": "Documentation technique (annexe VII)\n\n[EXEMPLE FICTIF — PAS UNE PREUVE DE CONFORMITÉ]\n\n1. Description générale du produit\n\n- Fabricant : NordicTelemetry AB (EXEMPLE FICTIF)\n- Adresse : 1 rue de l'Exemple, 111 00 Stockholm, Suède\n- Produit comportant des éléments numériques : NordicEdge Collector v2.1.0\n- Catégorie et procédure d'évaluation de la conformité : Catégorie par défaut : contrôle interne, module A (art. 32(1))\n- Mis sur le marché le : 17 janvier 2028\n- Description générale et utilisation prévue : Agent de télémétrie qui relève les mesures de capteurs industriels et les envoie chiffrées (TLS 1.3) au serveur du client. Il n'a aucun mot de passe par défaut.\n- Versions logicielles ayant une incidence sur la conformité, (1)(b) : Micrologiciel 2.1.0 et versions ultérieures. La version 2.0 ne vérifiait pas la signature des mises à jour.\n- Informations et instructions destinées à l'utilisateur, annexe II, (1)(d) : Manuel d'utilisation UM-21, chapitres 2 (installation sécurisée) et 7 (mises à jour et fin d'assistance).\n\n2. Conception, développement, production et gestion des vulnérabilités\n\n- Conception, développement et architecture du système, (2)(a) : Passerelle sous Linux embarqué. Trois services : lecture des capteurs, stockage local et envoi chiffré vers le serveur du client. Schéma : ARC-04.\n- Gestion des vulnérabilités : politique de divulgation, contact et distribution sécurisée des mises à jour, (2)(b) : Politique publiée sur le site web et dans security.txt. Les mises à jour sont signées et téléchargées en HTTPS.\n- Contact pour signaler des vulnérabilités : security@nordictelemetry.example\n- Processus de production et de suivi et leur validation, (2)(c) : Chaque unité reçoit un micrologiciel signé et est contrôlée en fin de ligne. Procédure PR-12, validée en novembre 2026.\n\n[…]",
    "annex5": "Déclaration UE de conformité (annexe V)\n\n[EXEMPLE FICTIF — PAS UNE PREUVE DE CONFORMITÉ]\n\n1. Produit comportant des éléments numériques : NordicEdge Collector v2.1.0\n2. Fabricant : NordicTelemetry AB (EXEMPLE FICTIF), 1 rue de l'Exemple, 111 00 Stockholm, Suède\n3. La présente déclaration UE de conformité est établie sous la seule responsabilité du fabricant.\n4. Objet de la déclaration : Agent de télémétrie qui relève les mesures de capteurs industriels et les envoie chiffrées (TLS 1.3) au serveur du client. Il n'a aucun mot de passe par défaut.\n5. L'objet de la déclaration décrit ci-dessus est conforme à la législation d'harmonisation de l'Union applicable : règlement (UE) 2024/2847.\n6. Normes, spécifications communes ou schémas de certification appliqués : Aucune appliquée.\n7. Organisme notifié et certificat : Sans objet (contrôle interne, module A)\n8. Informations complémentaires : Fin de la période d'assistance (art. 13(8)) : 17 janvier 2033\n\n- Signé par et au nom de : NordicTelemetry AB (EXEMPLE FICTIF)\n- Signataire prévu (nom et fonction) : Astrid Lindholm, CTO\n- Lieu de signature : [À COMPLÉTER]\n- Date effective de signature : [À COMPLÉTER]\n- Statut de signature : EN ATTENTE DE SIGNATURE. Exporter ou approuver ce document ne vaut pas signature.\n- Révisé par : Erik Johansson\n- État du document : En cours de relecture\n- Date du document : 14 décembre 2026\n\nLieu : __________________    Date : ____________    Signature : ________________________\n\n---\n\n*Ce Kit vous aide à préparer la documentation prévue par le règlement (UE) 2024/2847. Il ne certifie pas le produit, ne remplace pas un conseil juridique et ne garantit pas la conformité. Le fabricant vérifie, complète et signe chaque document.*",
    "vex": "{\n  \"@context\": \"https://openvex.dev/ns/v0.2.0\",\n  \"@id\": \"urn:cracomply:vex:nordicedge:20261214090000000\",\n  \"author\": \"NordicTelemetry AB (EXEMPLE FICTIF)\",\n  \"timestamp\": \"2026-12-14T09:00:00.000Z\",\n  \"version\": 1,\n  \"tooling\": \"CRAComply Pro Kit\",\n  \"statements\": [\n    {\n      \"vulnerability\": {\n        \"name\": \"CVE-2024-00001\"\n      },\n      \"products\": [\n        {\n          \"@id\": \"pkg:generic/nordicedge-collector@2.1.0\",\n          \"subcomponents\": [\n            {\n              \"@id\": \"pkg:generic/example-lib@1.0.0\"\n            }\n          ]\n        }\n      ],\n      \"status\": \"not_affected\",\n      \"justification\": \"vulnerable_code_not_in_execute_path\",\n      \"impact_statement\": \"Analyse des appels EX-1 (fictif)\",\n      \"status_notes\": \"EXEMPLE FICTIF — PAS UNE PREUVE DE CONFORMITÉ\"\n    }\n  ]\n}",
    "diff": "Comparaison des dépendances\nPrécédente : v2.0.0/package-lock.json (composants : 4, package-lock.json)\nNouvelle : v2.1.0/package-lock.json (composants : 4, package-lock.json)\nAjoutés : 1 | Retirés : 1 | Mis à niveau : 2 | Rétrogradés : 0 | Plusieurs versions : 0\n\nVersion plus récente\n  ^ npm:express : 4.18.2 → 4.21.1\n  ^ npm:ws : 8.16.0 → 8.18.0\n\nAjoutés\n  + npm:zod@3.23.8\n\nRetirés\n  - npm:legacy-util@0.9.1",
    "csv": "\"Section\",\"ID\",\"Intitulé\",\"État\",\"Responsable ou source\",\"Preuves et détails\"\n\"Produit\",\"\",\"NordicEdge Collector\",\"En cours de relecture\",\"NordicTelemetry AB (EXEMPLE FICTIF)\",\"Version : 2.1.0 | Fin de l'assistance : 2033-01-17 | Catégorie : Ne figure pas aux annexes III et IV (par défaut)\"\n\"Exigence\",\"ART14_VULN\",\"Procédure de notification des vulnérabilités activement exploitées sous 24 h, 72 h et 14 jours (art. 14(1) et (2))\",\"Confirmé\",\"Notification des incidents\",\"SOP-ART14-v1.pdf (fictif)\"\n\"Exigence\",\"ART14_INC\",\"Procédure de notification des incidents graves sous 24 h, 72 h et un mois (art. 14(3) et (4))\",\"En attente\",\"Notification des incidents\",\"\"\n\"Exigence\",\"ANNEX1_SBOM\",\"SBOM lisible par machine couvrant au moins les dépendances de premier niveau (annexe I, partie II(1))\",\"Confirmé\",\"Vulnérabilités et fournisseurs\",\"sbom-cyclonedx-1.6.json (fictif)\"\n\"Exigence\",\"ANNEX1_RISK\",\"Évaluation des risques de cybersécurité (art. 13(2) à (4))\",\"En attente\",\"Sécurité du produit\",\"\"\n\"Exigence\",\"ANNEX1_SEC\",\"Configuration sécurisée par défaut et protection des données (annexe I, partie I(2)(b) et (e))\",\"En attente\",\"Sécurité du produit\",\"\"\n\"Exigence\",\"ANNEX1_CVD\",\"Politique de divulgation coordonnée des vulnérabilités (annexe I, partie II(5))\",\"En attente\",\"Vulnérabilités et fournisseurs\",\"\"\n\"Exigence\",\"ART13_SUP\",\"Période d'assistance fixée et mises à jour de sécurité disponibles (art. 13(8) et (9))\",\"En attente\",\"Documents et assistance\",\"\"\n\"Exigence\",\"ART13_SUPP\",\"Diligence raisonnable sur les composants tiers (art. 13(5))\",\"En attente\",\"Vulnérabilités et fournisseurs\",\"\"\n\"Exigence\",\"ANNEX7_FILE\",\"Documentation technique complète et conservée (art. 31 et annexe VII)\",\"En attente\",\"Documents et assistance\",\"\"\n\"Exigence\",\"ANNEX5_DOC\",\"Déclaration UE de conformité signée et marquage CE apposé (art. 28 et 30)\",\"En attente\",\"Documents et assistance\",\"\"\n[…]"
  },
  "it": {
    "annex7": "Documentazione tecnica (allegato VII)\n\n[ESEMPIO FITTIZIO — NON È UNA PROVA DI CONFORMITÀ]\n\n1. Descrizione generale del prodotto\n\n- Fabbricante: NordicTelemetry AB (ESEMPIO FITTIZIO)\n- Indirizzo: Via Esempio 1, 111 00 Stoccolma, Svezia\n- Prodotto con elementi digitali: NordicEdge Collector v2.1.0\n- Categoria e procedura di valutazione della conformità: Categoria predefinita: controllo interno, modulo A (art. 32(1))\n- Immesso sul mercato il: 17 gennaio 2028\n- Descrizione generale e finalità prevista: Agente di telemetria che raccoglie letture da sensori industriali e le invia cifrate (TLS 1.3) al server del cliente. Non ha password predefinite.\n- Versioni software che incidono sulla conformità, (1)(b): Firmware 2.1.0 e successivi. La versione 2.0 non verificava la firma degli aggiornamenti.\n- Informazioni e istruzioni per l'utilizzatore dell'allegato II, (1)(d): Manuale utente UM-21, capitoli 2 (installazione sicura) e 7 (aggiornamenti e fine dell'assistenza).\n\n2. Progettazione, sviluppo, produzione e gestione delle vulnerabilità\n\n- Progettazione, sviluppo e architettura del sistema, (2)(a): Gateway con Linux embedded. Tre servizi: lettura dei sensori, archiviazione locale e invio cifrato al server del cliente. Schema: ARC-04.\n- Gestione delle vulnerabilità: politica di divulgazione, contatto e distribuzione sicura degli aggiornamenti, (2)(b): Politica pubblicata sul sito web e in security.txt. Gli aggiornamenti sono firmati e scaricati tramite HTTPS.\n- Contatto per segnalare vulnerabilità: security@nordictelemetry.example\n- Processi di produzione e monitoraggio e loro convalida, (2)(c): Ogni unità riceve firmware firmato e viene controllata a fine linea. Procedura PR-12, convalidata a novembre 2026.\n\n[…]",
    "annex5": "Dichiarazione di conformità UE (allegato V)\n\n[ESEMPIO FITTIZIO — NON È UNA PROVA DI CONFORMITÀ]\n\n1. Prodotto con elementi digitali: NordicEdge Collector v2.1.0\n2. Fabbricante: NordicTelemetry AB (ESEMPIO FITTIZIO), Via Esempio 1, 111 00 Stoccolma, Svezia\n3. La presente dichiarazione di conformità UE è rilasciata sotto la responsabilità esclusiva del fabbricante.\n4. Oggetto della dichiarazione: Agente di telemetria che raccoglie letture da sensori industriali e le invia cifrate (TLS 1.3) al server del cliente. Non ha password predefinite.\n5. L'oggetto della dichiarazione di cui sopra è conforme alla pertinente normativa di armonizzazione dell'Unione: regolamento (UE) 2024/2847.\n6. Norme, specifiche comuni o sistemi di certificazione applicati: Nessuna applicata.\n7. Organismo notificato e certificato: Non applicabile (controllo interno, modulo A)\n8. Informazioni aggiuntive: Fine del periodo di assistenza (art. 13(8)): 17 gennaio 2033\n\n- Firmato a nome e per conto di: NordicTelemetry AB (ESEMPIO FITTIZIO)\n- Persona che firmerà (nome e funzione): Astrid Lindholm, CTO\n- Luogo di firma: [DA COMPLETARE]\n- Data effettiva di firma: [DA COMPLETARE]\n- Stato della firma: IN ATTESA DI FIRMA. Esportare o approvare questo documento non equivale a firmarlo.\n- Revisionato da: Erik Johansson\n- Stato del documento: In revisione\n- Data del documento: 14 dicembre 2026\n\nLuogo: __________________    Data: ____________    Firma: ________________________\n\n---\n\n*Questo Kit aiuta a preparare la documentazione prevista dal regolamento (UE) 2024/2847. Non certifica il prodotto, non sostituisce la consulenza legale e non garantisce la conformità. Il fabbricante verifica, completa e firma ogni documento.*",
    "vex": "{\n  \"@context\": \"https://openvex.dev/ns/v0.2.0\",\n  \"@id\": \"urn:cracomply:vex:nordicedge:20261214090000000\",\n  \"author\": \"NordicTelemetry AB (ESEMPIO FITTIZIO)\",\n  \"timestamp\": \"2026-12-14T09:00:00.000Z\",\n  \"version\": 1,\n  \"tooling\": \"CRAComply Pro Kit\",\n  \"statements\": [\n    {\n      \"vulnerability\": {\n        \"name\": \"CVE-2024-00001\"\n      },\n      \"products\": [\n        {\n          \"@id\": \"pkg:generic/nordicedge-collector@2.1.0\",\n          \"subcomponents\": [\n            {\n              \"@id\": \"pkg:generic/example-lib@1.0.0\"\n            }\n          ]\n        }\n      ],\n      \"status\": \"not_affected\",\n      \"justification\": \"vulnerable_code_not_in_execute_path\",\n      \"impact_statement\": \"Analisi delle chiamate EX-1 (fittizia)\",\n      \"status_notes\": \"ESEMPIO FITTIZIO — NON È UNA PROVA DI CONFORMITÀ\"\n    }\n  ]\n}",
    "diff": "Confronto delle dipendenze\nPrecedente: v2.0.0/package-lock.json (componenti: 4, package-lock.json)\nNuova: v2.1.0/package-lock.json (componenti: 4, package-lock.json)\nAggiunti: 1 | Rimossi: 1 | Aggiornati: 2 | Riportati a una versione precedente: 0 | Più versioni: 0\n\nVersione più recente\n  ^ npm:express: 4.18.2 → 4.21.1\n  ^ npm:ws: 8.16.0 → 8.18.0\n\nAggiunti\n  + npm:zod@3.23.8\n\nRimossi\n  - npm:legacy-util@0.9.1",
    "csv": "\"Sezione\",\"ID\",\"Nome\",\"Stato\",\"Responsabile o fonte\",\"Evidenze e dettagli\"\n\"Prodotto\",\"\",\"NordicEdge Collector\",\"In revisione\",\"NordicTelemetry AB (ESEMPIO FITTIZIO)\",\"Versione: 2.1.0 | Fine dell'assistenza: 2033-01-17 | Categoria: Non elencato negli allegati III e IV (predefinito)\"\n\"Requisito\",\"ART14_VULN\",\"Procedura per segnalare le vulnerabilità attivamente sfruttate entro 24 h, 72 h e 14 giorni (art. 14(1) e (2))\",\"Confermato\",\"Segnalazione degli incidenti\",\"SOP-ART14-v1.pdf (fittizio)\"\n\"Requisito\",\"ART14_INC\",\"Procedura per segnalare gli incidenti gravi entro 24 h, 72 h e un mese (art. 14(3) e (4))\",\"Da fare\",\"Segnalazione degli incidenti\",\"\"\n\"Requisito\",\"ANNEX1_SBOM\",\"SBOM leggibile da dispositivo automatico con almeno le dipendenze di primo livello (allegato I, parte II(1))\",\"Confermato\",\"Vulnerabilità e fornitori\",\"sbom-cyclonedx-1.6.json (fittizio)\"\n\"Requisito\",\"ANNEX1_RISK\",\"Valutazione dei rischi di cibersicurezza (art. 13(2)-(4))\",\"Da fare\",\"Sicurezza del prodotto\",\"\"\n\"Requisito\",\"ANNEX1_SEC\",\"Configurazione sicura predefinita e protezione dei dati (allegato I, parte I(2)(b) ed (e))\",\"Da fare\",\"Sicurezza del prodotto\",\"\"\n\"Requisito\",\"ANNEX1_CVD\",\"Politica di divulgazione coordinata delle vulnerabilità (allegato I, parte II(5))\",\"Da fare\",\"Vulnerabilità e fornitori\",\"\"\n\"Requisito\",\"ART13_SUP\",\"Periodo di assistenza stabilito e aggiornamenti di sicurezza disponibili (art. 13(8) e (9))\",\"Da fare\",\"Documenti e assistenza\",\"\"\n\"Requisito\",\"ART13_SUPP\",\"Dovuta diligenza sui componenti di terzi (art. 13(5))\",\"Da fare\",\"Vulnerabilità e fornitori\",\"\"\n\"Requisito\",\"ANNEX7_FILE\",\"Documentazione tecnica completa e conservata (art. 31 e allegato VII)\",\"Da fare\",\"Documenti e assistenza\",\"\"\n\"Requisito\",\"ANNEX5_DOC\",\"Dichiarazione di conformità UE firmata e marcatura CE apposta (artt. 28 e 30)\",\"Da fare\",\"Documenti e assistenza\",\"\"\n[…]"
  },
  "nl": {
    "annex7": "Technische documentatie (bijlage VII)\n\n[FICTIEF VOORBEELD — GEEN BEWIJS VAN CONFORMITEIT]\n\n1. Algemene beschrijving van het product\n\n- Fabrikant: NordicTelemetry AB (FICTIEF VOORBEELD)\n- Adres: Voorbeeldstraat 1, 111 00 Stockholm, Zweden\n- Product met digitale elementen: NordicEdge Collector v2.1.0\n- Categorie en conformiteitsbeoordelingsprocedure: Standaardcategorie: interne controle, module A (art. 32(1))\n- In de handel gebracht op: 17 januari 2028\n- Algemene beschrijving en beoogd doel: Telemetrie-agent die metingen van industriële sensoren verzamelt en versleuteld (TLS 1.3) naar de server van de klant stuurt. Er zijn geen standaardwachtwoorden.\n- Softwareversies die van invloed zijn op de naleving, (1)(b): Firmware 2.1.0 en later. Versie 2.0 controleerde de handtekening van updates niet.\n- Informatie en instructies voor de gebruiker van bijlage II, (1)(d): Gebruikershandleiding UM-21, hoofdstuk 2 (veilige installatie) en 7 (updates en einde van de ondersteuning).\n\n2. Ontwerp, ontwikkeling, productie en behandeling van kwetsbaarheden\n\n- Ontwerp, ontwikkeling en systeemarchitectuur, (2)(a): Gateway met embedded Linux. Drie diensten: sensoren uitlezen, lokale opslag en versleuteld verzenden naar de server van de klant. Schema: ARC-04.\n- Behandeling van kwetsbaarheden: bekendmakingsbeleid, contact en veilige verspreiding van updates, (2)(b): Beleid gepubliceerd op de website en in security.txt. Updates zijn ondertekend en worden via HTTPS gedownload.\n- Contact voor het melden van kwetsbaarheden: security@nordictelemetry.example\n- Productie- en monitoringprocessen en de validatie ervan, (2)(c): Elk apparaat krijgt ondertekende firmware en wordt aan het einde van de lijn gecontroleerd. Procedure PR-12, gevalideerd in november 2026.\n\n[…]",
    "annex5": "EU-conformiteitsverklaring (bijlage V)\n\n[FICTIEF VOORBEELD — GEEN BEWIJS VAN CONFORMITEIT]\n\n1. Product met digitale elementen: NordicEdge Collector v2.1.0\n2. Fabrikant: NordicTelemetry AB (FICTIEF VOORBEELD), Voorbeeldstraat 1, 111 00 Stockholm, Zweden\n3. Deze EU-conformiteitsverklaring wordt verstrekt onder de uitsluitende verantwoordelijkheid van de fabrikant.\n4. Voorwerp van de verklaring: Telemetrie-agent die metingen van industriële sensoren verzamelt en versleuteld (TLS 1.3) naar de server van de klant stuurt. Er zijn geen standaardwachtwoorden.\n5. Het hierboven beschreven voorwerp van de verklaring is in overeenstemming met de desbetreffende harmonisatiewetgeving van de Unie: Verordening (EU) 2024/2847.\n6. Toegepaste normen, gemeenschappelijke specificaties of certificeringsregelingen: Geen toegepast.\n7. Aangemelde instantie en certificaat: Niet van toepassing (interne controle, module A)\n8. Aanvullende informatie: Einde van de ondersteuningsperiode (art. 13(8)): 17 januari 2033\n\n- Ondertekend voor en namens: NordicTelemetry AB (FICTIEF VOORBEELD)\n- Beoogde ondertekenaar (naam en functie): Astrid Lindholm, CTO\n- Plaats van ondertekening: [IN TE VULLEN]\n- Werkelijke ondertekeningsdatum: [IN TE VULLEN]\n- Ondertekeningsstatus: IN AFWACHTING VAN ONDERTEKENING. Exporteren of goedkeuren van dit document geldt niet als ondertekening.\n- Beoordeeld door: Erik Johansson\n- Documentstatus: In beoordeling\n- Datum van het document: 14 december 2026\n\nPlaats: __________________    Datum: ____________    Handtekening: ________________________\n\n---\n\n*Deze Kit helpt je de documentatie volgens Verordening (EU) 2024/2847 voor te bereiden. De Kit certificeert het product niet, vervangt geen juridisch advies en garandeert geen conformiteit. De fabrikant controleert, vult aan en ondertekent elk document.*",
    "vex": "{\n  \"@context\": \"https://openvex.dev/ns/v0.2.0\",\n  \"@id\": \"urn:cracomply:vex:nordicedge:20261214090000000\",\n  \"author\": \"NordicTelemetry AB (FICTIEF VOORBEELD)\",\n  \"timestamp\": \"2026-12-14T09:00:00.000Z\",\n  \"version\": 1,\n  \"tooling\": \"CRAComply Pro Kit\",\n  \"statements\": [\n    {\n      \"vulnerability\": {\n        \"name\": \"CVE-2024-00001\"\n      },\n      \"products\": [\n        {\n          \"@id\": \"pkg:generic/nordicedge-collector@2.1.0\",\n          \"subcomponents\": [\n            {\n              \"@id\": \"pkg:generic/example-lib@1.0.0\"\n            }\n          ]\n        }\n      ],\n      \"status\": \"not_affected\",\n      \"justification\": \"vulnerable_code_not_in_execute_path\",\n      \"impact_statement\": \"Aanroepanalyse EX-1 (fictief)\",\n      \"status_notes\": \"FICTIEF VOORBEELD — GEEN BEWIJS VAN CONFORMITEIT\"\n    }\n  ]\n}",
    "diff": "Vergelijking van afhankelijkheden\nVorige: v2.0.0/package-lock.json (componenten: 4, package-lock.json)\nNieuwe: v2.1.0/package-lock.json (componenten: 4, package-lock.json)\nToegevoegd: 1 | Verwijderd: 1 | Bijgewerkt: 2 | Teruggezet: 0 | Meerdere versies: 0\n\nNieuwere versie\n  ^ npm:express: 4.18.2 → 4.21.1\n  ^ npm:ws: 8.16.0 → 8.18.0\n\nToegevoegd\n  + npm:zod@3.23.8\n\nVerwijderd\n  - npm:legacy-util@0.9.1",
    "csv": "\"Onderdeel\",\"ID\",\"Naam\",\"Status\",\"Verantwoordelijke of bron\",\"Bewijs en details\"\n\"Product\",\"\",\"NordicEdge Collector\",\"In beoordeling\",\"NordicTelemetry AB (FICTIEF VOORBEELD)\",\"Versie: 2.1.0 | Einde ondersteuning: 2033-01-17 | Categorie: Niet vermeld in bijlage III of IV (standaard)\"\n\"Vereiste\",\"ART14_VULN\",\"Procedure om actief uitgebuite kwetsbaarheden te melden binnen 24 u, 72 u en 14 dagen (art. 14(1) en (2))\",\"Bevestigd\",\"Melden van incidenten\",\"SOP-ART14-v1.pdf (fictief)\"\n\"Vereiste\",\"ART14_INC\",\"Procedure om ernstige incidenten te melden binnen 24 u, 72 u en één maand (art. 14(3) en (4))\",\"Openstaand\",\"Melden van incidenten\",\"\"\n\"Vereiste\",\"ANNEX1_SBOM\",\"Machineleesbare SBOM met minstens de afhankelijkheden op het hoogste niveau (bijlage I, deel II(1))\",\"Bevestigd\",\"Kwetsbaarheden en leveranciers\",\"sbom-cyclonedx-1.6.json (fictief)\"\n\"Vereiste\",\"ANNEX1_RISK\",\"Beoordeling van de cyberbeveiligingsrisico's (art. 13(2) tot (4))\",\"Openstaand\",\"Productbeveiliging\",\"\"\n\"Vereiste\",\"ANNEX1_SEC\",\"Veilige standaardconfiguratie en bescherming van gegevens (bijlage I, deel I(2)(b) en (e))\",\"Openstaand\",\"Productbeveiliging\",\"\"\n\"Vereiste\",\"ANNEX1_CVD\",\"Beleid voor gecoördineerde bekendmaking van kwetsbaarheden (bijlage I, deel II(5))\",\"Openstaand\",\"Kwetsbaarheden en leveranciers\",\"\"\n\"Vereiste\",\"ART13_SUP\",\"Ondersteuningsperiode vastgesteld en beveiligingsupdates beschikbaar (art. 13(8) en (9))\",\"Openstaand\",\"Documenten en ondersteuning\",\"\"\n\"Vereiste\",\"ART13_SUPP\",\"Zorgvuldigheid bij componenten van derden (art. 13(5))\",\"Openstaand\",\"Kwetsbaarheden en leveranciers\",\"\"\n\"Vereiste\",\"ANNEX7_FILE\",\"Technische documentatie volledig en bewaard (art. 31 en bijlage VII)\",\"Openstaand\",\"Documenten en ondersteuning\",\"\"\n\"Vereiste\",\"ANNEX5_DOC\",\"EU-conformiteitsverklaring ondertekend en CE-markering aangebracht (art. 28 en 30)\",\"Openstaand\",\"Documenten en ondersteuning\",\"\"\n[…]"
  }
};
    /* kit-samples:end */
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
    const showVexPreview = () => {
      const c = lastScanContext;
      const names = c && c.findings && c.findings.length ? c.findings.slice(0, 2).map((f) => f.id) : ["CVE-EXAMPLE-0001"];
      const statements = names.map((name) => ({ vulnerability: { name }, status: "under_investigation", note: ut("vexBtnTitle") }));
      showFreeProPreviewBox(ut("pvVex"), JSON.stringify({ "@context": "https://openvex.dev/ns/v0.2.0", _preview: true, statements }, null, 2), showVexPreview);
    };
    document.getElementById("downloadVexBtn").addEventListener("click", showVexPreview);
    const showCsvPreview = () => {
      const preview = `Section,ID,Title,Status,Owner,Evidence / Detail\nMetadata,PRODUCT,…,draft,…,${ut("pvCsvNote")}\nRequirement,ART14_VULN,…,pending,…,[${ut("pvOnly")}]`;
      showFreeProPreviewBox(ut("pvCsv"), preview, showCsvPreview);
    };
    document.getElementById("downloadCsvBtn")?.addEventListener("click", showCsvPreview);

    const copyBtn = document.getElementById("copyFixCmdBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const txt = document.getElementById("fixCmdText")?.textContent || "";
        if (!txt) return;
        try {
          await navigator.clipboard.writeText(txt);
          copyBtn.textContent = ut("copied");
          setTimeout(() => { copyBtn.textContent = ut("copy"); }, 1500);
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
            const kept = loadHistory().filter((h) => h && !isUnassignedEntry(h));
            localStorage.setItem(HISTORY_KEY, JSON.stringify(kept));
          }
        } catch (_) {}
        renderHistory();
      });
    }

    const ghBtn = document.getElementById("ghScanBtn");
    const ghInput = document.getElementById("ghRepoInput");
    if (ghBtn && ghInput) {
      ghInput.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || e.isComposing) return;
        e.preventDefault();
        ghBtn.click();
      });
      const scanRepo = async () => {
        if (scanInFlight) return;
        // Pin project, version, and privacy mode BEFORE any await
        const pinnedProject = getActiveProjectMeta();
        const startedStrictLocal = isStrictLocalNow();
        if (startedStrictLocal) {
          setLookupError(() => ut("ghLocal"));
          return;
        }
        const raw = ghInput.value.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/^\/+|\/+$/g, "");
        const parts = raw.split("/");
        if (parts.length < 2) {
          setLookupError(() => ut("ghInvalid"));
          return;
        }
        if (beforeFirstQuery(scanRepo)) return;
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
        const repoName = `${owner}/${repo}`;
        const ghError = (key, vars) => Object.assign(new Error(ut(key, vars, "en")), { show: () => ut(key, vars) });
        setStatus(() => ut("ghInspect", { repo: repoName }));
        let handedOff = false;
        try {
          const repoPath = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
          const listResp = await fetchWithTimeout(`https://api.github.com/repos/${repoPath}/git/trees/HEAD?recursive=1`, {}, 20000, abortCtrl.signal);
          if (isGhInvalidated()) return;
          if (!listResp.ok) throw ghError(listResp.status === 403 || listResp.status === 429 ? "ghLimit" : "ghHttp", { code: listResp.status });
          const listing = await listResp.json();
          if (isGhInvalidated()) return;
          const matches = pickManifests(objects(listing && listing.tree).filter((f) => f.type === "blob" && isText(f.path)).map((f) => f.path));
          if (!matches.length) throw ghError("ghNone", { repo: repoName });
          const excludedFilesCount = Math.max(0, matches.length - MAX_FILES);
          const extraWarnings = [
            ...(listing.truncated ? [ut("w_big", {}, "en")] : []),
            ...(excludedFilesCount ? [ut("w_ten", { n: excludedFilesCount, max: MAX_FILES }, "en")] : []),
          ];
          const entries = [];
          const wanted = matches.slice(0, MAX_FILES);
          for (let i = 0; i < wanted.length; i += 6) {
            entries.push(...await Promise.all(wanted.slice(i, i + 6).map(async (path) => {
              const resp = await fetchWithTimeout(`https://raw.githubusercontent.com/${repoPath}/HEAD/${path.split("/").map(encodeURIComponent).join("/")}`, {}, 20000, abortCtrl.signal);
              if (!resp.ok) throw ghError("ghFetch", { file: path, code: resp.status });
              if (tooBig(resp.headers?.get("content-length"))) throw ghError("w_size", { file: path, n: MAX_FILE_MB });
              const text = await resp.text();
              if (tooBig(text.length)) throw ghError("w_size", { file: path, n: MAX_FILE_MB });
              return { name: path, text };
            })));
            if (isGhInvalidated()) return;
          }
          handedOff = true;
          await scanEntries(entries, {
            pinnedProject,
            startedStrictLocal: false,
            inheritOperation: runMeta,
            abortCtrl,
            extraWarnings,
            excludedFilesCount,
            repoName: repo,
            sourceId: `${owner}-${repo}`,
            label: entries.length > 1 ? `${entries.length} manifests (${repoName})` : `${owner}-${repo}-${entries[0].name}`,
          });
        } catch (err) {
          if (!isGhInvalidated() && !runMeta.cancelled) {
            setLookupError(err.show || (() => ut("ghNet")));
          }
        } finally {
          if (!handedOff && activeScanMeta === runMeta) {
            activeScanMeta = null;
            activeScanAbort = null;
            scanInFlight = false;
            setCancelBtnVisible(false);
          }
        }
      };
      ghBtn.addEventListener("click", scanRepo);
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

  // Fixed, fictional sample of the Pro Kit's version comparison, in the visitor's language.
  function renderDiffSample() {
    const out = document.getElementById("diffOutput");
    if (!out) return;
    const title = { en: "Example", es: "Ejemplo", de: "Beispiel", fr: "Exemple", it: "Esempio", nl: "Voorbeeld" }[currentLang];
    const w = {
      en: ["Added", "Upgraded", "Downgraded", "Removed", "Several versions"],
      es: ["Añadido", "Actualizado", "Bajó de versión", "Eliminado", "Varias versiones"],
      de: ["Neu", "Aktualisiert", "Herabgestuft", "Entfernt", "Mehrere Versionen"],
      fr: ["Ajouté", "Mis à jour", "Rétrogradé", "Supprimé", "Plusieurs versions"],
      it: ["Aggiunto", "Aggiornato", "Versione ridotta", "Rimosso", "Più versioni"],
      nl: ["Toegevoegd", "Bijgewerkt", "Teruggezet", "Verwijderd", "Meerdere versies"],
    }[currentLang];
    const pills = (versions) => versions.length ? versions.map((v) => `<code>${v}</code>`).join(" ") : "<em></em>";
    out.innerHTML = `<div class="dif-head"><span>${title}</span><code>v1.4.0</code><i></i><code>v1.5.0</code></div><ul>${[
      ["add", "zod", [], ["3.23.8"], w[0]],
      ["up", "express", ["4.18.2"], ["4.21.1"], w[1]],
      ["down", "urllib3", ["2.2.2"], ["2.0.7"], w[2]],
      ["gone", "left-pad", ["1.3.0"], [], w[3]],
      ["many", "semver", ["7.6.3"], ["5.7.2", "7.6.3"], w[4]],
    ].map(([kind, name, before, after, word]) => `<li data-k="${kind}"><span class="dif-n"><strong translate="no">${name}</strong><small>${word}</small></span><span>${pills(before)}</span><i></i><span>${pills(after)}</span></li>`).join("")}</ul>`;
  }

  const ANNEX_I_CHECKLIST_ITEMS = [
    "No known exploitable vulnerabilities at release (Annex I.2a)",
    "Secure-by-default configuration and no default passwords (Annex I.2b)",
    "Data protected in transit and at rest, for example with TLS 1.3 (Annex I.2e)",
    "Security updates, automatic by default where applicable (Annex I.2c)",
    "Machine-readable CycloneDX/SPDX SBOM archived per release (Annex I.II.1)",
    "Public Coordinated Vulnerability Disclosure policy SECURITY.md (Annex I.II.5)",
    "Support period declared: at least 5 years, or the expected use if shorter (Art. 13.8)",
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
    const card = (label, i) => `
      <label class="chk-card">
        <input type="checkbox" data-chk-idx="${i}" ${state[i] ? "checked" : ""}>
        <span>${escapeHtml(label)}</span>
      </label>`;
    // The saved answers go by position in the list, so the groups only slice it.
    host.innerHTML = [["chkG1", 0, 4], ["chkG2", 4, 6], ["chkG3", 6, 10]].map(([key, from, to]) => `
      <section class="chk-group"><h4>${escapeHtml(ut(key))}</h4><div class="segs" aria-hidden="true">${"<i></i>".repeat(to - from)}</div>
      ${ANNEX_I_CHECKLIST_ITEMS.slice(from, to).map((label, i) => card(label, from + i)).join("")}</section>`).join("");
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
