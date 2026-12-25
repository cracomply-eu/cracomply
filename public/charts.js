/* CRAComply charts: what the scan data says, as pictures. The models are pure; the drawing only shows them. */
(function () {
  "use strict";
  const SEVERITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"];
  const MAX_CELLS = 1500;

  const texts = {
    en: {
      orgTitle: "Which of your dependencies bring the advisories", orgSub: "Each bar adds up the open advisories of a dependency and of everything it brings in.", orgLead: "{n} of {t} open advisories arrive through {p}", orgBrings: "Brings in {l}", orgAnd: "{l} and {n} more", orgOwn: "Its own advisories: {n}", orgShared: "Advisories that arrive through several dependencies, counted in each: {n}", orgUnplaced: "Advisories the file does not link to any dependency: {n}", orgMore: "Other dependencies with advisories: {n}", viaOne: "brought in by {p}", viaMore: "brought in by {p} and {n} more", viaPath: "How it gets into your product", viaAlso: "Also through: {l}", viaTip: "Look first for a newer {p}: it may already bring a fixed version.",
      mapTitle: "Your packages at a glance", mapSub: "Each tile is one package. Its colour is the most serious advisory still open.",
      mapClean: "No known advisories", mapUnsure: "Could not be checked", mapMore: "Not drawn: {n}", mapTotals: "With open advisories: {o}. Without known advisories: {c}. Could not be checked: {u}.",
      tipOpen: "Open advisories: {n}", tipKev: "Already being exploited (CISA KEV)", tipEpss: "Chance of exploitation in 30 days: {x}", tipGo: "Select it to see the update",
      urgTitle: "Which are most likely to be attacked", urgSub: "One dot per package and severity. The further right, the more likely an attack in the next 30 days (EPSS).",
      urgMost: "Most likely: {p}, {x}", urgKev: "Already being exploited: {p}", urgMissing: "Advisories without an EPSS estimate, not drawn: {n}", urgNone: "None of the open advisories has an EPSS estimate.",
      closes: "Closes {n}", closesSome: "Closes {n} of {m}", closesNone: "Closes none", left: "{n} left", stairStart: "Open now: {n}", stairEnd: "Open after all the updates: {n}",
      stairKey: "Each bar is what one update closes, on top of the ones above it.",
      navSum: "Summary", navMap: "Map", navPlan: "Plan", navUp: "Maintenance", navLic: "Licences", navFiles: "Downloads", navHist: "History", navLabel: "Sections of the result",
      pickOne: "Mark the update of {p}", pickAll: "Mark all", pickNone: "Clear marks", pickCopy: "Copy commands", pickCopied: "Copied!",
      wUpdates: "Updates marked", wClosed: "Closed", wOpen: "Still open", wScore: "Score", wNote: "Estimate from this scan. Scan again after updating.",
      kevTitle: "New entries in the catalogue, last 12 months", kevR: "Known ransomware use", kevO: "No known ransomware use", kevSoFar: "This month so far", kevAll: "Show all months", kevTip: "{m}: {n} entries, {r} with known ransomware use",
      leftT: "{t} left", lateT: "{t} overdue", clkAware: "From when you became aware", clkFix: "From when a fix or mitigation is available", clkSent: "From when you send the 72 h notification", nowHere: "Now", fineFixed: "The fixed amount applies: {p} of your turnover is only {a}.", finePct: "Your turnover decides: {p} of it is more than {a}.", fineKeyCap: "Maximum fine", fineKeyShare: "The percentage of your turnover", supPlan: "Support you plan", supMin: "Legal minimum: {t}", supLife: "Expected use", rtTitle: "Who can assess it", rtSelf: "You", rtBody: "A notified body", rtCert: "An EU certificate", rtYes: "Valid route", rtIf: "Only with conditions", rtExtra: "Allowed, not required", rtNo: "Not enough",
      nbTitle: "If you need a notified body", nbList: "On {d} the official list still had no body for the CRA. Look again before you set dates.", nbLink: "Open the official list (NANDO)", nbHow: "How to go about it",
      nb1: "You can use a body from any EU country if its notification covers your kind of product and your route (modules B+C or H).", nb2: "If none is available, the duty remains: use another route your class allows, or tell your national notifying authority and the Commission.", nb3: "Fees must be reduced for micro, small and medium-sized companies (Art. 32(6)). Ask for it in the quote.", nb4: "Get the technical documentation and test results ready now. The same application cannot go to two bodies at once.",
    },
    es: {
      orgTitle: "Qué dependencias tuyas traen los avisos", orgSub: "Cada barra suma los avisos abiertos de una dependencia y de todo lo que trae consigo.", orgLead: "{n} de {t} avisos abiertos llegan por {p}", orgBrings: "Trae {l}", orgAnd: "{l} y {n} más", orgOwn: "Avisos propios: {n}", orgShared: "Avisos que llegan por varias dependencias, contados en cada una: {n}", orgUnplaced: "Avisos que el archivo no relaciona con ninguna dependencia: {n}", orgMore: "Otras dependencias con avisos: {n}", viaOne: "llega por {p}", viaMore: "llega por {p} y {n} más", viaPath: "Cómo entra en tu producto", viaAlso: "También por: {l}", viaTip: "Busca primero una versión más nueva de {p}: puede que ya traiga la corrección.",
      mapTitle: "Tus paquetes de un vistazo", mapSub: "Cada casilla es un paquete. Su color es el aviso más grave que sigue abierto.",
      mapClean: "Sin avisos conocidos", mapUnsure: "No se pudo comprobar", mapMore: "Sin dibujar: {n}", mapTotals: "Con avisos abiertos: {o}. Sin avisos conocidos: {c}. Sin poder comprobar: {u}.",
      tipOpen: "Avisos abiertos: {n}", tipKev: "Ya se está explotando (CISA KEV)", tipEpss: "Probabilidad de ataque en 30 días: {x}", tipGo: "Selecciónalo para ver la actualización",
      urgTitle: "Cuáles tienen más riesgo de ataque", urgSub: "Un punto por paquete y gravedad. Cuanto más a la derecha, más probable es un ataque en los próximos 30 días (EPSS).",
      urgMost: "El más probable: {p}, {x}", urgKev: "Ya se está explotando: {p}", urgMissing: "Avisos sin estimación EPSS, no dibujados: {n}", urgNone: "Ningún aviso abierto tiene estimación EPSS.",
      closes: "Cierra {n}", closesSome: "Cierra {n} de {m}", closesNone: "No cierra ninguno", left: "quedan {n}", stairStart: "Abiertos ahora: {n}", stairEnd: "Abiertos tras todas las actualizaciones: {n}",
      stairKey: "Cada barra es lo que cierra una actualización, sumada a las de arriba.",
      navSum: "Resumen", navMap: "Mapa", navPlan: "Plan", navUp: "Mantenimiento", navLic: "Licencias", navFiles: "Descargas", navHist: "Historial", navLabel: "Secciones del resultado",
      pickOne: "Marcar la actualización de {p}", pickAll: "Marcar todas", pickNone: "Quitar marcas", pickCopy: "Copiar comandos", pickCopied: "¡Copiado!",
      wUpdates: "Actualizaciones marcadas", wClosed: "Cerrados", wOpen: "Siguen abiertos", wScore: "Puntuación", wNote: "Estimación con los datos de este escaneo. Vuelve a escanear después de actualizar.",
      kevTitle: "Entradas nuevas en el catálogo, últimos 12 meses", kevR: "Con uso conocido de ransomware", kevO: "Sin uso conocido de ransomware", kevSoFar: "Este mes, hasta hoy", kevAll: "Ver todos los meses", kevTip: "{m}: {n} entradas, {r} con uso conocido de ransomware",
      leftT: "Faltan {t}", lateT: "Venció hace {t}", clkAware: "Desde que tuviste conocimiento", clkFix: "Desde que hay corrección o mitigación", clkSent: "Desde que envías la notificación de 72 h", nowHere: "Ahora", fineFixed: "Manda el importe fijo: el {p} de tu facturación son solo {a}.", finePct: "Manda tu facturación: su {p} supera los {a}.", fineKeyCap: "Multa máxima", fineKeyShare: "El porcentaje de tu facturación", supPlan: "Soporte que planeas", supMin: "Mínimo legal: {t}", supLife: "Uso previsto", rtTitle: "Quién puede evaluarlo", rtSelf: "Tú", rtBody: "Un organismo notificado", rtCert: "Un certificado de la UE", rtYes: "Vía válida", rtIf: "Solo con condiciones", rtExtra: "Permitido, no obligatorio", rtNo: "No basta",
      nbTitle: "Si necesitas un organismo notificado", nbList: "El {d} la lista oficial todavía no tenía ningún organismo para el CRA. Vuelve a mirarla antes de fijar fechas.", nbLink: "Abrir la lista oficial (NANDO)", nbHow: "Cómo prepararte",
      nb1: "Puedes usar uno de cualquier país de la UE si su notificación cubre tu tipo de producto y tu vía (módulos B+C o H).", nb2: "Si no hay ninguno disponible, la obligación sigue: usa otra vía que permita tu clase o avisa a la autoridad notificante de tu país y a la Comisión.", nb3: "Las tarifas deben reducirse para microempresas y pymes (art. 32(6)). Pídelo en el presupuesto.", nb4: "Prepara ya la documentación técnica y los resultados de las pruebas. La misma solicitud no puede ir a dos organismos a la vez.",
    },
    de: {
      orgTitle: "Welche Ihrer Abhängigkeiten die Meldungen mitbringen", orgSub: "Jeder Balken zählt die offenen Meldungen einer Abhängigkeit und aller Pakete, die sie mitbringt.", orgLead: "{n} von {t} offenen Meldungen kommen über {p}", orgBrings: "Bringt {l} mit", orgAnd: "{l} und {n} weitere", orgOwn: "Eigene Meldungen: {n}", orgShared: "Meldungen, die über mehrere Abhängigkeiten kommen und bei jeder gezählt sind: {n}", orgUnplaced: "Meldungen, die die Datei keiner Abhängigkeit zuordnet: {n}", orgMore: "Weitere Abhängigkeiten mit Meldungen: {n}", viaOne: "kommt über {p}", viaMore: "kommt über {p} und {n} weitere", viaPath: "So gelangt es in Ihr Produkt", viaAlso: "Auch über: {l}", viaTip: "Suchen Sie zuerst nach einer neueren Version von {p}: Sie bringt die Korrektur vielleicht schon mit.",
      mapTitle: "Ihre Pakete auf einen Blick", mapSub: "Jedes Feld ist ein Paket. Die Farbe zeigt die schwerste noch offene Meldung.",
      mapClean: "Keine bekannten Meldungen", mapUnsure: "Nicht prüfbar", mapMore: "Nicht gezeichnet: {n}", mapTotals: "Mit offenen Meldungen: {o}. Ohne bekannte Meldungen: {c}. Nicht prüfbar: {u}.",
      tipOpen: "Offene Meldungen: {n}", tipKev: "Wird bereits ausgenutzt (CISA KEV)", tipEpss: "Wahrscheinlichkeit eines Angriffs in 30 Tagen: {x}", tipGo: "Auswählen, um das Update zu sehen",
      urgTitle: "Welche am ehesten angegriffen werden", urgSub: "Ein Punkt pro Paket und Schweregrad. Je weiter rechts, desto wahrscheinlicher ist ein Angriff in den nächsten 30 Tagen (EPSS).",
      urgMost: "Am wahrscheinlichsten: {p}, {x}", urgKev: "Wird bereits ausgenutzt: {p}", urgMissing: "Meldungen ohne EPSS-Schätzung, nicht gezeichnet: {n}", urgNone: "Keine offene Meldung hat eine EPSS-Schätzung.",
      closes: "Schließt {n}", closesSome: "Schließt {n} von {m}", closesNone: "Schließt keine", left: "{n} übrig", stairStart: "Jetzt offen: {n}", stairEnd: "Offen nach allen Updates: {n}",
      stairKey: "Jeder Balken zeigt, was ein Update zusätzlich zu den oberen schließt.",
      navSum: "Übersicht", navMap: "Karte", navPlan: "Plan", navUp: "Pflege", navLic: "Lizenzen", navFiles: "Downloads", navHist: "Verlauf", navLabel: "Abschnitte des Ergebnisses",
      pickOne: "Update von {p} markieren", pickAll: "Alle markieren", pickNone: "Markierungen löschen", pickCopy: "Befehle kopieren", pickCopied: "Kopiert!",
      wUpdates: "Markierte Updates", wClosed: "Geschlossen", wOpen: "Weiter offen", wScore: "Punktzahl", wNote: "Schätzung aus diesem Scan. Scannen Sie nach dem Update erneut.",
      kevTitle: "Neue Einträge im Katalog, letzte 12 Monate", kevR: "Bekannte Ransomware-Nutzung", kevO: "Keine bekannte Ransomware-Nutzung", kevSoFar: "Dieser Monat bis heute", kevAll: "Alle Monate anzeigen", kevTip: "{m}: {n} Einträge, {r} mit bekannter Ransomware-Nutzung",
      leftT: "Noch {t}", lateT: "Seit {t} überfällig", clkAware: "Ab Kenntnis", clkFix: "Ab verfügbarer Korrektur oder Abhilfe", clkSent: "Ab Versand der 72-h-Meldung", nowHere: "Jetzt", fineFixed: "Der feste Betrag gilt: {p} Ihres Umsatzes sind nur {a}.", finePct: "Ihr Umsatz entscheidet: {p} davon sind mehr als {a}.", fineKeyCap: "Höchstbetrag", fineKeyShare: "Prozentsatz Ihres Umsatzes", supPlan: "Geplanter Support", supMin: "Gesetzliches Minimum: {t}", supLife: "Erwartete Nutzung", rtTitle: "Wer es bewerten kann", rtSelf: "Sie selbst", rtBody: "Eine notifizierte Stelle", rtCert: "Ein EU-Zertifikat", rtYes: "Gültiger Weg", rtIf: "Nur unter Bedingungen", rtExtra: "Erlaubt, nicht nötig", rtNo: "Reicht nicht",
      nbTitle: "Wenn Sie eine notifizierte Stelle brauchen", nbList: "Am {d} enthielt die amtliche Liste noch keine Stelle für den CRA. Prüfen Sie sie erneut, bevor Sie Termine festlegen.", nbLink: "Amtliche Liste öffnen (NANDO)", nbHow: "So bereiten Sie sich vor",
      nb1: "Sie können eine Stelle aus jedem EU-Land nutzen, wenn ihre Notifizierung Ihre Produktart und Ihren Weg (Module B+C oder H) abdeckt.", nb2: "Ist keine verfügbar, bleibt die Pflicht bestehen: Nutzen Sie einen anderen Weg, den Ihre Klasse erlaubt, oder informieren Sie die notifizierende Behörde Ihres Landes und die Kommission.", nb3: "Für Kleinstunternehmen sowie kleine und mittlere Unternehmen müssen die Gebühren gesenkt werden (Art. 32(6)). Fragen Sie im Angebot danach.", nb4: "Bereiten Sie die technische Dokumentation und die Testergebnisse jetzt vor. Derselbe Antrag darf nicht bei zwei Stellen gleichzeitig laufen.",
    },
    fr: {
      orgTitle: "Quelles dépendances apportent les alertes", orgSub: "Chaque barre additionne les alertes ouvertes d’une dépendance et de tout ce qu’elle apporte.", orgLead: "{n} alertes ouvertes sur {t} arrivent par {p}", orgBrings: "Apporte {l}", orgAnd: "{l} et {n} de plus", orgOwn: "Alertes propres : {n}", orgShared: "Alertes qui arrivent par plusieurs dépendances, comptées dans chacune : {n}", orgUnplaced: "Alertes que le fichier ne relie à aucune dépendance : {n}", orgMore: "Autres dépendances avec alertes : {n}", viaOne: "arrive par {p}", viaMore: "arrive par {p} et {n} de plus", viaPath: "Comment il entre dans votre produit", viaAlso: "Aussi par : {l}", viaTip: "Cherchez d’abord une version plus récente de {p} : elle apporte peut-être déjà la correction.",
      mapTitle: "Vos paquets en un coup d’œil", mapSub: "Chaque case est un paquet. Sa couleur est l’avis le plus grave encore ouvert.",
      mapClean: "Aucun avis connu", mapUnsure: "Vérification impossible", mapMore: "Non dessinés : {n}", mapTotals: "Avec avis ouverts : {o}. Sans avis connu : {c}. Vérification impossible : {u}.",
      tipOpen: "Avis ouverts : {n}", tipKev: "Déjà exploité (CISA KEV)", tipEpss: "Probabilité d’attaque sous 30 jours : {x}", tipGo: "Sélectionnez-le pour voir la mise à jour",
      urgTitle: "Lesquels risquent le plus une attaque", urgSub: "Un point par paquet et par gravité. Plus il est à droite, plus une attaque est probable dans les 30 jours (EPSS).",
      urgMost: "Le plus probable : {p}, {x}", urgKev: "Déjà exploité : {p}", urgMissing: "Avis sans estimation EPSS, non dessinés : {n}", urgNone: "Aucun avis ouvert n’a d’estimation EPSS.",
      closes: "Ferme {n}", closesSome: "Ferme {n} sur {m}", closesNone: "N’en ferme aucun", left: "reste {n}", stairStart: "Ouverts maintenant : {n}", stairEnd: "Ouverts après toutes les mises à jour : {n}",
      stairKey: "Chaque barre montre ce qu’une mise à jour ferme, en plus de celles du dessus.",
      navSum: "Résumé", navMap: "Carte", navPlan: "Plan", navUp: "Maintenance", navLic: "Licences", navFiles: "Téléchargements", navHist: "Historique", navLabel: "Sections du résultat",
      pickOne: "Cocher la mise à jour de {p}", pickAll: "Tout cocher", pickNone: "Tout décocher", pickCopy: "Copier les commandes", pickCopied: "Copié !",
      wUpdates: "Mises à jour cochées", wClosed: "Fermés", wOpen: "Encore ouverts", wScore: "Score", wNote: "Estimation d’après cette analyse. Relancez-la après la mise à jour.",
      kevTitle: "Nouvelles entrées du catalogue, 12 derniers mois", kevR: "Usage connu par rançongiciel", kevO: "Aucun usage connu par rançongiciel", kevSoFar: "Ce mois-ci, jusqu'à aujourd'hui", kevAll: "Afficher tous les mois", kevTip: "{m} : {n} entrées, dont {r} avec usage connu par rançongiciel",
      leftT: "Il reste {t}", lateT: "Dépassé de {t}", clkAware: "Depuis la prise de connaissance", clkFix: "Depuis qu’un correctif ou une atténuation est disponible", clkSent: "Depuis l’envoi de la notification de 72 h", nowHere: "Maintenant", fineFixed: "Le montant fixe s’applique : {p} de votre chiffre d’affaires ne font que {a}.", finePct: "Votre chiffre d’affaires décide : {p} dépassent {a}.", fineKeyCap: "Amende maximale", fineKeyShare: "Le pourcentage de votre chiffre d’affaires", supPlan: "Support prévu", supMin: "Minimum légal : {t}", supLife: "Utilisation attendue", rtTitle: "Qui peut l’évaluer", rtSelf: "Vous", rtBody: "Un organisme notifié", rtCert: "Un certificat de l’UE", rtYes: "Voie valable", rtIf: "Sous conditions", rtExtra: "Autorisé, pas obligatoire", rtNo: "Ne suffit pas",
      nbTitle: "S’il vous faut un organisme notifié", nbList: "Le {d}, la liste officielle ne comptait encore aucun organisme pour le CRA. Consultez-la de nouveau avant de fixer des dates.", nbLink: "Ouvrir la liste officielle (NANDO)", nbHow: "Comment vous préparer",
      nb1: "Vous pouvez faire appel à un organisme de n’importe quel pays de l’UE si sa notification couvre votre type de produit et votre voie (modules B+C ou H).", nb2: "S’il n’y en a aucun de disponible, l’obligation demeure : utilisez une autre voie permise par votre classe ou prévenez l’autorité notifiante de votre pays et la Commission.", nb3: "Les tarifs doivent être réduits pour les micro, petites et moyennes entreprises (art. 32(6)). Demandez-le dans le devis.", nb4: "Préparez dès maintenant la documentation technique et les résultats des tests. Une même demande ne peut pas être déposée auprès de deux organismes à la fois.",
    },
    it: {
      orgTitle: "Quali tue dipendenze portano gli avvisi", orgSub: "Ogni barra somma gli avvisi aperti di una dipendenza e di tutto ciò che porta con sé.", orgLead: "{n} avvisi aperti su {t} arrivano da {p}", orgBrings: "Porta {l}", orgAnd: "{l} e altri {n}", orgOwn: "Avvisi propri: {n}", orgShared: "Avvisi che arrivano da più dipendenze, contati in ognuna: {n}", orgUnplaced: "Avvisi che il file non collega a nessuna dipendenza: {n}", orgMore: "Altre dipendenze con avvisi: {n}", viaOne: "arriva da {p}", viaMore: "arriva da {p} e altre {n}", viaPath: "Come entra nel tuo prodotto", viaAlso: "Anche da: {l}", viaTip: "Cerca prima una versione più recente di {p}: potrebbe già portare la correzione.",
      mapTitle: "I tuoi pacchetti a colpo d’occhio", mapSub: "Ogni casella è un pacchetto. Il colore è l’avviso più grave ancora aperto.",
      mapClean: "Nessun avviso noto", mapUnsure: "Non verificabile", mapMore: "Non disegnati: {n}", mapTotals: "Con avvisi aperti: {o}. Senza avvisi noti: {c}. Non verificabili: {u}.",
      tipOpen: "Avvisi aperti: {n}", tipKev: "Già sfruttato (CISA KEV)", tipEpss: "Probabilità di attacco in 30 giorni: {x}", tipGo: "Selezionalo per vedere l’aggiornamento",
      urgTitle: "Quali rischiano di più un attacco", urgSub: "Un punto per pacchetto e gravità. Più è a destra, più è probabile un attacco nei prossimi 30 giorni (EPSS).",
      urgMost: "Il più probabile: {p}, {x}", urgKev: "Già sfruttato: {p}", urgMissing: "Avvisi senza stima EPSS, non disegnati: {n}", urgNone: "Nessun avviso aperto ha una stima EPSS.",
      closes: "Chiude {n}", closesSome: "Chiude {n} di {m}", closesNone: "Non ne chiude", left: "restano {n}", stairStart: "Aperti ora: {n}", stairEnd: "Aperti dopo tutti gli aggiornamenti: {n}",
      stairKey: "Ogni barra è ciò che chiude un aggiornamento, oltre a quelli sopra.",
      navSum: "Riepilogo", navMap: "Mappa", navPlan: "Piano", navUp: "Manutenzione", navLic: "Licenze", navFiles: "Download", navHist: "Cronologia", navLabel: "Sezioni del risultato",
      pickOne: "Seleziona l’aggiornamento di {p}", pickAll: "Seleziona tutti", pickNone: "Deseleziona tutti", pickCopy: "Copia i comandi", pickCopied: "Copiato!",
      wUpdates: "Aggiornamenti selezionati", wClosed: "Chiusi", wOpen: "Ancora aperti", wScore: "Punteggio", wNote: "Stima dai dati di questa scansione. Ripetila dopo l’aggiornamento.",
      kevTitle: "Nuove voci nel catalogo, ultimi 12 mesi", kevR: "Uso noto in ransomware", kevO: "Nessun uso noto in ransomware", kevSoFar: "Questo mese, fino a oggi", kevAll: "Mostra tutti i mesi", kevTip: "{m}: {n} voci, {r} con uso noto in ransomware",
      leftT: "Mancano {t}", lateT: "Scaduto da {t}", clkAware: "Da quando ne sei a conoscenza", clkFix: "Da quando c’è una correzione o una mitigazione", clkSent: "Dall’invio della notifica di 72 h", nowHere: "Adesso", fineFixed: "Vale l’importo fisso: il {p} del tuo fatturato è solo {a}.", finePct: "Decide il tuo fatturato: il suo {p} supera {a}.", fineKeyCap: "Sanzione massima", fineKeyShare: "La percentuale del tuo fatturato", supPlan: "Supporto previsto", supMin: "Minimo di legge: {t}", supLife: "Uso atteso", rtTitle: "Chi può valutarlo", rtSelf: "Tu", rtBody: "Un organismo notificato", rtCert: "Un certificato UE", rtYes: "Via valida", rtIf: "Solo a certe condizioni", rtExtra: "Consentito, non obbligatorio", rtNo: "Non basta",
      nbTitle: "Se ti serve un organismo notificato", nbList: "Il {d} l’elenco ufficiale non aveva ancora nessun organismo per il CRA. Ricontrollalo prima di fissare le date.", nbLink: "Apri l’elenco ufficiale (NANDO)", nbHow: "Come prepararti",
      nb1: "Puoi usarne uno di qualsiasi paese dell’UE se la sua notifica copre il tuo tipo di prodotto e la tua via (moduli B+C o H).", nb2: "Se non ce n’è nessuno disponibile, l’obbligo resta: usa un’altra via permessa dalla tua classe o avvisa l’autorità di notifica del tuo paese e la Commissione.", nb3: "Le tariffe devono essere ridotte per micro, piccole e medie imprese (art. 32(6)). Chiedilo nel preventivo.", nb4: "Prepara già ora la documentazione tecnica e i risultati dei test. La stessa domanda non può andare a due organismi insieme.",
    },
    nl: {
      orgTitle: "Welke afhankelijkheden de meldingen meebrengen", orgSub: "Elke balk telt de open meldingen van een afhankelijkheid en van alles wat die meebrengt.", orgLead: "{n} van {t} open meldingen komen binnen via {p}", orgBrings: "Brengt {l} mee", orgAnd: "{l} en nog {n}", orgOwn: "Eigen meldingen: {n}", orgShared: "Meldingen die via meerdere afhankelijkheden komen en bij elk zijn geteld: {n}", orgUnplaced: "Meldingen die het bestand aan geen afhankelijkheid koppelt: {n}", orgMore: "Andere afhankelijkheden met meldingen: {n}", viaOne: "komt via {p}", viaMore: "komt via {p} en nog {n}", viaPath: "Zo komt het in uw product", viaAlso: "Ook via: {l}", viaTip: "Zoek eerst naar een nieuwere versie van {p}: die brengt de correctie misschien al mee.",
      mapTitle: "Uw pakketten in één oogopslag", mapSub: "Elk vak is een pakket. De kleur is de ernstigste melding die nog openstaat.",
      mapClean: "Geen bekende meldingen", mapUnsure: "Niet te controleren", mapMore: "Niet getekend: {n}", mapTotals: "Met open meldingen: {o}. Zonder bekende meldingen: {c}. Niet te controleren: {u}.",
      tipOpen: "Open meldingen: {n}", tipKev: "Wordt al misbruikt (CISA KEV)", tipEpss: "Kans op een aanval binnen 30 dagen: {x}", tipGo: "Selecteer het om de update te zien",
      urgTitle: "Welke het meeste risico op een aanval lopen", urgSub: "Eén punt per pakket en ernst. Hoe verder naar rechts, hoe groter de kans op een aanval in de komende 30 dagen (EPSS).",
      urgMost: "Grootste kans: {p}, {x}", urgKev: "Wordt al misbruikt: {p}", urgMissing: "Meldingen zonder EPSS-schatting, niet getekend: {n}", urgNone: "Geen enkele open melding heeft een EPSS-schatting.",
      closes: "Sluit {n}", closesSome: "Sluit {n} van {m}", closesNone: "Sluit er geen", left: "nog {n}", stairStart: "Nu open: {n}", stairEnd: "Open na alle updates: {n}",
      stairKey: "Elke balk is wat één update sluit, bovenop de updates erboven.",
      navSum: "Overzicht", navMap: "Kaart", navPlan: "Plan", navUp: "Onderhoud", navLic: "Licenties", navFiles: "Downloads", navHist: "Geschiedenis", navLabel: "Onderdelen van het resultaat",
      pickOne: "Update van {p} markeren", pickAll: "Alles markeren", pickNone: "Markeringen wissen", pickCopy: "Opdrachten kopiëren", pickCopied: "Gekopieerd!",
      wUpdates: "Gemarkeerde updates", wClosed: "Gesloten", wOpen: "Nog open", wScore: "Score", wNote: "Schatting op basis van deze scan. Scan opnieuw na het updaten.",
      kevTitle: "Nieuwe vermeldingen in de catalogus, laatste 12 maanden", kevR: "Bekend gebruik door ransomware", kevO: "Geen bekend gebruik door ransomware", kevSoFar: "Deze maand tot nu toe", kevAll: "Alle maanden tonen", kevTip: "{m}: {n} vermeldingen, {r} met bekend gebruik door ransomware",
      leftT: "Nog {t}", lateT: "{t} te laat", clkAware: "Vanaf het moment dat u op de hoogte was", clkFix: "Vanaf het moment dat er een oplossing of beperkende maatregel is", clkSent: "Vanaf het versturen van de 72-uursmelding", nowHere: "Nu", fineFixed: "Het vaste bedrag geldt: {p} van uw omzet is maar {a}.", finePct: "Uw omzet bepaalt het: {p} ervan is meer dan {a}.", fineKeyCap: "Maximale boete", fineKeyShare: "Het percentage van uw omzet", supPlan: "Geplande ondersteuning", supMin: "Wettelijk minimum: {t}", supLife: "Verwacht gebruik", rtTitle: "Wie het mag beoordelen", rtSelf: "Uzelf", rtBody: "Een aangemelde instantie", rtCert: "Een EU-certificaat", rtYes: "Geldige route", rtIf: "Alleen onder voorwaarden", rtExtra: "Toegestaan, niet verplicht", rtNo: "Niet genoeg",
      nbTitle: "Als u een aangemelde instantie nodig hebt", nbList: "Op {d} stond er op de officiële lijst nog geen instantie voor de CRA. Kijk opnieuw voordat u data vastlegt.", nbLink: "Officiële lijst openen (NANDO)", nbHow: "Zo bereidt u zich voor",
      nb1: "U kunt een instantie uit elk EU-land gebruiken als haar aanmelding uw soort product en uw route (modules B+C of H) dekt.", nb2: "Is er geen beschikbaar, dan blijft de plicht bestaan: gebruik een andere route die uw klasse toestaat of meld het bij de aanmeldende autoriteit van uw land en de Commissie.", nb3: "Voor micro-, kleine en middelgrote bedrijven moeten de tarieven lager zijn (art. 32(6)). Vraag ernaar in de offerte.", nb4: "Leg de technische documentatie en testresultaten nu al klaar. Dezelfde aanvraag mag niet bij twee instanties tegelijk lopen.",
    }
  };

  /* ---------- Models ---------- */
  const keyOf = (x) => `${x.ecosystem}|${x.package || x.name}|${x.version}`;
  const isOpen = (f) => f.vexStatus !== "not_affected" && f.vexStatus !== "fixed";
  const rank = (s) => { const i = SEVERITIES.indexOf(s); return i < 0 ? 4 : i; };

  /** One group of open advisories per package version. */
  function byPackage(findings) {
    const groups = new Map();
    for (const f of (findings || []).filter(isOpen)) {
      const key = keyOf(f), g = groups.get(key) || { key, count: 0, worst: 4, kev: false, epss: null };
      g.count++; g.worst = Math.min(g.worst, rank(f.severity)); g.kev = g.kev || f.isKev === true;
      if (typeof f.epss === "number") g.epss = Math.max(g.epss || 0, f.epss);
      groups.set(key, g);
    }
    return groups;
  }

  /** One cell per package version. Whatever was not checked is "unsure", never "clean". */
  function packageMap(scan) {
    const open = byPackage(scan.findings), osv = ((scan.evaluation || {}).sources || {}).osv || {};
    const allChecked = osv.eligibleDeps > 0 && osv.evaluatedDeps >= osv.eligibleDeps;
    const seen = new Map();
    const add = (d, checked) => {
      const key = keyOf(d);
      if (seen.has(key)) return;
      const g = open.get(key);
      seen.set(key, { key, name: d.name, version: d.version || d.spec || "", state: g ? SEVERITIES[g.worst] : checked ? "clean" : "unsure", count: g ? g.count : 0, kev: Boolean(g && g.kev), epss: g ? g.epss : null });
    };
    (scan.deps || []).forEach((d) => add(d, allChecked && d.evaluable !== false));
    (scan.unpinned || []).forEach((d) => add(d, false));
    const order = [...SEVERITIES, "unsure", "clean"];
    const cells = Array.from(seen.values()).sort((a, b) => (b.kev - a.kev) || (order.indexOf(a.state) - order.indexOf(b.state)) || (b.count - a.count) || a.name.localeCompare(b.name));
    const count = (t) => cells.filter(t).length;
    const clean = count((c) => c.state === "clean"), unsure = count((c) => c.state === "unsure");
    return { cells, totals: { open: cells.length - clean - unsure, clean, unsure } };
  }

  /** EPSS from 0.1 % to 100 % on a logarithmic scale, 0 to 1. */
  const epssX = (p) => Math.min(1, Math.max(0, (Math.log10(Math.max(p, 1e-9)) + 3) / 3));

  /** One point per package and severity, placed by its most likely advisory. */
  function urgency(findings) {
    const points = new Map();
    let missing = 0;
    for (const f of (findings || []).filter(isOpen)) {
      if (typeof f.epss !== "number") { missing++; continue; }
      const severity = SEVERITIES[rank(f.severity)], id = `${keyOf(f)}|${severity}`;
      const p = points.get(id) || { key: keyOf(f), package: f.package, version: f.version, severity, epss: 0, count: 0, kev: false };
      p.count++; p.epss = Math.max(p.epss, f.epss); p.kev = p.kev || f.isKev === true; p.x = epssX(p.epss);
      points.set(id, p);
    }
    const list = Array.from(points.values()).sort((a, b) => (b.kev - a.kev) || (b.epss - a.epss));
    return { points: list, missing, lanes: SEVERITIES.filter((s) => list.some((p) => p.severity === s)), first: list[0] || null };
  }

  /** Open advisories added up under the dependency of yours they arrive through. One that arrives through several counts in each. */
  function origins(findings) {
    const rows = new Map(), all = (findings || []).filter(isOpen);
    let unplaced = 0, shared = 0, brought = 0;
    for (const f of all) {
      const mine = f.direct === true, from = mine ? [`${f.package}@${f.version}`] : f.via ? f.via.from : [];
      if (!from.length) { unplaced++; continue; }
      if (!mine) brought++;
      if (from.length > 1) shared++;
      for (const label of from) {
        const cut = label.lastIndexOf("@"), id = `${f.ecosystem}|${label}`;
        const r = rows.get(id) || { name: label.slice(0, cut), label, own: 0, brought: 0, counts: {}, keys: new Set(), packages: new Set() };
        r[mine ? "own" : "brought"]++;
        const s = SEVERITIES[rank(f.severity)];
        r.counts[s] = (r.counts[s] || 0) + 1; r.keys.add(keyOf(f));
        if (!mine) r.packages.add(f.package);
        rows.set(id, r);
      }
    }
    const weight = (r) => SEVERITIES.map((s) => r.counts[s] || 0);
    const list = Array.from(rows.values()).map((r) => ({ ...r, keys: Array.from(r.keys), packages: Array.from(r.packages), total: r.own + r.brought }));
    list.sort((a, b) => (b.total - a.total) || weight(b).reduce((d, n, i) => d || n - weight(a)[i], 0) || a.name.localeCompare(b.name));
    return { rows: brought ? list : [], total: all.length, unplaced, shared };
  }

  /** The plan as a staircase: where each update starts, what it closes and what is left. */
  function closing(plan, picked) {
    const total = plan.reduce((n, g) => n + g.items.length, 0);
    let done = 0, pickedCloses = 0, marked = 0;
    const steps = plan.map((g) => {
      const key = keyOf(g), closes = g.closed.length, start = done;
      done += closes;
      if (closes && picked && picked.has(key)) { marked++; pickedCloses += closes; }
      return { key, start, count: g.items.length, closes, left: total - done };
    });
    return { total, closable: done, steps, picked: marked, pickedCloses, pickedLeft: total - pickedCloses };
  }

  /** Dots that would overlap are spread above and below the line, always the same way. */
  function spread(xs, gap) {
    const placed = [];
    return xs.map((x) => {
      let level = 0;
      while (placed.some((p) => p.level === level && Math.abs(p.x - x) < gap)) level = level > 0 ? -level : -level + 1;
      placed.push({ x, level });
      return level;
    });
  }

  /* ---------- Compliance tools: models ---------- */
  const HOUR = 3600000, DAY = 24 * HOUR;

  /** The four preparation steps: state and how much of each is done (0 to 1). */
  function pathSteps({ scan, wizard, ticked, total, annex, filled }) {
    const status = scan ? (scan.evaluation || {}).overallStatus : null;
    return [
      { id: "scope", state: wizard ? "done" : "pending", p: wizard ? 1 : 0 },
      { id: "scan", state: !scan ? "pending" : status === "complete" ? "done" : "prog", p: !scan ? 0 : status === "complete" ? 1 : 0.5, note: status === "omitted_offline" ? "rmOffline" : "" },
      { id: "annex1", state: ticked >= total ? "done" : ticked ? "prog" : "pending", p: total ? ticked / total : 0, count: `${ticked}/${total}` },
      { id: "file", state: annex, p: annex === "done" ? 1 : annex === "prog" ? (filled || 0) / 3 : 0 },
    ];
  }

  /** What each tool's menu entry says about this project; empty when there is nothing to say yet. */
  function menuStates({ wizard, ticked, total, annex, filled, evidence, exploited }) {
    const of = (n, all) => !n || !all ? { text: "", state: "" } : n >= all ? { text: "✓", state: "done" } : { text: `${n}/${all}`, state: "prog" };
    return {
      "tab-kev": exploited ? { text: String(exploited), state: "alert" } : { text: "", state: "" },
      "tab-wizard": of(wizard ? 1 : 0, 1),
      "tab-checklist": of(ticked, total),
      "tab-evidence": of(evidence ? evidence.done : 0, evidence ? evidence.total : 0),
      "tab-preview": annex === "pending" ? { text: "", state: "" } : of(filled, 3),
    };
  }

  /** Art. 14 on two clocks: 72 hours from awareness, and 14 days from the fix. */
  function reporting(due, aware, fix, now) {
    const soonest = Math.min(...[due.early, due.full, due.final].filter((v) => v !== null && v >= now));
    const track = (from, to, marks) => ({
      now: from === null || now < from || now > to ? null : (now - from) / (to - from),
      marks: marks.map(([id, at]) => at === null
        ? { id, at, x: 1, state: "wait", left: null }
        : { id, at, x: (at - from) / (to - from), state: at < now ? "late" : at === soonest ? "next" : "ok", left: at - now }),
    });
    return { clock: track(aware, due.full, [["early", due.early], ["full", due.full]]), final: track(fix, due.final, [["final", due.final]]) };
  }

  /** "2 d 5 h", in the visitor's language. */
  function span(ms, l) {
    const unit = (n, u) => new Intl.NumberFormat(l || lang(), { style: "unit", unit: u, unitDisplay: "short" }).format(n);
    const v = Math.abs(ms), d = Math.floor(v / DAY), h = Math.floor((v % DAY) / HOUR);
    if (d) return h ? `${unit(d, "day")} ${unit(h, "hour")}` : unit(d, "day");
    return h ? unit(h, "hour") : unit(Math.floor(v / 60000), "minute");
  }

  /** Art. 64: the higher of the fixed amount and the percentage, all on one scale. */
  function fines(rev) {
    const rows = [[0.025, 15e6], [0.02, 10e6], [0.01, 5e6]].map(([rate, fixed]) => {
      const share = Math.round(rev * rate * 100) / 100;
      return { rate, fixed, share, cap: Math.max(share, fixed), rule: share > fixed ? "pct" : "fixed" };
    });
    const top = rows[0].cap, unit = 10 ** Math.floor(Math.log10(top)), max = [1, 2, 5, 10].map((n) => n * unit).find((n) => n >= top);
    return { max, rows: rows.map((r) => ({ ...r, x: r.cap / max, shareX: r.share / max })) };
  }

  /** Art. 13(8): five years of support, or the expected use if it is shorter. */
  function support(planned, life) {
    const required = Math.min(5, life);
    return { planned, life, required, state: planned < required ? "short" : planned < life ? "explain" : "ok", max: Math.max(6, planned, life) };
  }

  /** Art. 32: who can carry out the conformity assessment of each class. */
  const routes = {
    default: { self: "yes", body: "extra", cert: "extra" },
    class1: { self: "if", body: "yes", cert: "if" },
    class2: { self: "no", body: "yes", cert: "if" },
    critical: { self: "no", body: "if", cert: "if" },
  };
  /** Commission FAQ of 11 December 2026 on conformity assessment. The list was read on NB_READ: update both together. */
  const NB_LIST = "https://webgate.ec.europa.eu/single-market-compliance-space/notified-bodies/notified-body-list?filter=legislationId:167953,notificationStatusId:1";
  const NB_READ = "2026-12-23";
  const bodyHelp = (type) => ["class1", "class2", "critical"].includes(type);
  function bodyText(l) {
    const x = (k) => texts[l][k], d = new Intl.DateTimeFormat(l, { dateStyle: "long", timeZone: "UTC" }).format(new Date(NB_READ));
    return { title: x("nbTitle"), list: x("nbList").replace("{d}", d), link: x("nbLink"), url: NB_LIST, how: x("nbHow"), steps: [x("nb1"), x("nb2"), x("nb3"), x("nb4")] };
  }

  /* ---------- Drawing ---------- */
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const lang = () => { const l = document.documentElement.lang; return Object.hasOwn(texts, l) ? l : "en"; };
  const t = (k, v) => texts[lang()][k].replace(/\{(\w+)\}/g, (m, x) => (v && v[x] !== undefined ? v[x] : m));
  const pct = (p) => new Intl.NumberFormat(lang(), { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(p);
  const COLOUR = { CRITICAL: "--c-crit", HIGH: "--c-high", MEDIUM: "--c-med", LOW: "--c-low", UNKNOWN: "--subtle", clean: "--c-ok", unsure: "--subtle" };
  const colour = (s) => `var(${COLOUR[s]})`;

  let tip = null;
  function hideTip() { if (tip) tip.classList.remove("on"); }
  function showTip(at, title, lines) {
    if (!tip) { tip = el("div", "viz-tip"); tip.setAttribute("role", "presentation"); document.body.appendChild(tip); window.addEventListener("scroll", hideTip, { passive: true }); }
    tip.textContent = "";
    tip.appendChild(el("strong", "", title));
    lines.filter(Boolean).forEach((l) => tip.appendChild(el("span", "", l)));
    const r = at.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    const x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
    const y = r.top - h - 10 < 8 ? r.bottom + 10 : r.top - h - 10;
    tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    tip.classList.add("on");
  }
  /** Pointing at a package anywhere lights it up in every picture. */
  function light(key) {
    const root = document.getElementById("scanResults");
    if (!root) return;
    root.querySelectorAll(".lit").forEach((n) => n.classList.remove("lit"));
    root.classList.toggle("has-lit", Boolean(key));
    const keys = new Set([].concat(key || []));
    if (keys.size) root.querySelectorAll("[data-key]").forEach((n) => { if (keys.has(n.getAttribute("data-key"))) n.classList.add("lit"); });
  }
  function hoverable(node, key, title, lines) {
    const on = () => { showTip(node, title, lines()); if (key) light(key); };
    const off = () => { hideTip(); light(null); };
    node.addEventListener("pointerenter", on); node.addEventListener("focus", on);
    node.addEventListener("pointerleave", off); node.addEventListener("blur", off);
  }
  /** Where a key leads from item i. Up and down follow the rows drawn on screen; null for any other key. */
  function moveTo(at, i, key) {
    if (key === "Home") return 0;
    if (key === "End") return at.length - 1;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[key];
    if (!step) return null;
    if (/Left|Right/.test(key)) return (i + step + at.length) % at.length;
    let best = i;
    at.forEach((p, k) => {
      const row = (p.y - at[i].y) * step, old = (at[best].y - at[i].y) * step;
      if (row > 0 && (!old || row < old || (row === old && Math.abs(p.x - at[i].x) < Math.abs(at[best].x - at[i].x)))) best = k;
    });
    return best;
  }
  /** One tab stop per picture; the arrow keys move inside it. */
  function arrows(box, sel) {
    const all = Array.from(box.querySelectorAll(sel));
    all.forEach((n, i) => { n.tabIndex = i ? -1 : 0; });
    box.onkeydown = (e) => {
      const i = all.indexOf(document.activeElement);
      // Marks in a drawing have no rows: there, up and down go to the previous and the next one.
      const rows = box.classList.contains("pk-map");
      const to = i < 0 ? null : moveTo(rows ? all.map((n) => ({ x: n.offsetLeft, y: n.offsetTop })) : all, i, rows ? e.key : e.key.replace("Up", "Left").replace("Down", "Right"));
      if (to === null) return;
      e.preventDefault();
      const next = all[to];
      all[i].tabIndex = -1; next.tabIndex = 0; next.focus();
    };
  }
  function head(card, title, sub) {
    const id = `${card.id}Title`, h = el("h3", "", title);
    h.id = id; card.setAttribute("role", "group"); card.setAttribute("aria-labelledby", id);
    card.append(h, el("p", "viz-sub", sub));
  }

  function drawMap(card, scan, opt) {
    const { cells, totals } = packageMap(scan), box = el("div", "pk-map"), legend = el("div", "viz-legend");
    card.textContent = "";
    head(card, t("mapTitle"), t("mapSub"));
    box.dataset.size = cells.length <= 60 ? "l" : cells.length <= 260 ? "m" : "s";
    cells.slice(0, MAX_CELLS).forEach((c, i) => {
      const open = c.count > 0, cell = el(open ? "button" : "span", "pk");
      cell.dataset.state = c.state; cell.dataset.key = c.key; cell.style.setProperty("--sc", colour(c.state)); cell.style.setProperty("--i", Math.min(i, 60));
      if (open) {
        cell.type = "button";
        cell.setAttribute("aria-label", [`${c.name}@${c.version}`, opt.sevLabel(c.state), t("tipOpen", { n: c.count }), c.kev ? t("tipKev") : ""].filter(Boolean).join(". "));
        cell.addEventListener("click", () => { hideTip(); opt.open(c.key); });
      } else cell.setAttribute("aria-hidden", "true");
      if (c.kev) cell.classList.add("kev");
      if (box.dataset.size === "l") { cell.appendChild(el("b", "", c.name)); cell.appendChild(el("i", "", open ? String(c.count) : c.state === "clean" ? "✓" : "?")); }
      hoverable(cell, c.key, `${c.name}@${c.version}`, () => open
        ? [opt.sevLabel(c.state), t("tipOpen", { n: c.count }), c.kev && t("tipKev"), typeof c.epss === "number" && t("tipEpss", { x: pct(c.epss) }), t("tipGo")]
        : [t(c.state === "clean" ? "mapClean" : "mapUnsure")]);
      box.appendChild(cell);
    });
    card.appendChild(box);
    [...SEVERITIES, "unsure", "clean"].forEach((s) => {
      const n = cells.filter((c) => c.state === s).length;
      if (!n) return;
      const item = el("span"), dot = el("b"); dot.dataset.state = s; dot.style.setProperty("--sc", colour(s));
      item.append(dot, `${s === "clean" ? t("mapClean") : s === "unsure" ? t("mapUnsure") : opt.sevLabel(s)} ${n}`);
      legend.appendChild(item);
    });
    const attacked = cells.filter((c) => c.kev).length;
    if (attacked) {
      const item = el("span"); item.append(el("b", "kev"), `${t("tipKev")} ${attacked}`); legend.appendChild(item);
    }
    if (cells.length > MAX_CELLS) legend.appendChild(el("span", "", t("mapMore", { n: cells.length - MAX_CELLS })));
    card.append(legend, el("p", "sr-only", t("mapTotals", { o: totals.open, c: totals.clean, u: totals.unsure })));
    arrows(box, "button");
  }

  const listed = (names, most) => (names.length > most ? t("orgAnd", { l: names.slice(0, most).join(", "), n: names.length - most }) : names.join(", "));

  function drawOrigins(card, findings, opt) {
    const o = origins(findings), most = 6;
    card.textContent = "";
    card.style.display = o.rows.length ? "" : "none";
    if (!o.rows.length) return;
    const top = o.rows[0], box = el("ul", "org");
    head(card, t("orgTitle"), t("orgSub"));
    card.appendChild(el("p", "viz-lead", t("orgLead", { n: top.total, t: o.total, p: top.name })));
    o.rows.slice(0, most).forEach((r) => {
      const row = el("li", "org-row"), name = el("span", "org-name", r.name), bar = el("span", "org-bar"), fill = el("i", "org-fill");
      name.title = r.label; bar.setAttribute("aria-hidden", "true"); fill.style.width = `${100 * r.total / top.total}%`;
      SEVERITIES.forEach((s) => { if (r.counts[s]) { const b = el("b"); b.style.flexGrow = r.counts[s]; b.style.setProperty("--sc", colour(s)); fill.appendChild(b); } });
      bar.appendChild(fill);
      const said = SEVERITIES.filter((s) => r.counts[s]).map((s) => `${opt.sevLabel(s)} ${r.counts[s]}`);
      const what = [r.packages.length ? t("orgBrings", { l: listed(r.packages, 3) }) : "", r.own ? t("orgOwn", { n: r.own }) : ""].filter(Boolean).join(". ");
      const count = el("span", "org-count", String(r.total)); count.appendChild(el("span", "sr-only", `. ${said.join(", ")}`));
      row.append(name, bar, count, el("span", "org-what", what));
      hoverable(bar, r.keys, r.label, () => said);
      row.addEventListener("pointerenter", () => light(r.keys)); row.addEventListener("pointerleave", () => light(null));
      box.appendChild(row);
    });
    card.appendChild(box);
    [["orgMore", o.rows.length - most], ["orgShared", o.shared], ["orgUnplaced", o.unplaced]].forEach(([k, n]) => { if (n > 0) card.appendChild(el("p", "viz-note", t(k, { n }))); });
  }

  /** How a package gets in, drawn from your dependency down to it. */
  function pathOf(g) {
    const box = el("div", "via"), chain = el("ol", "via-chain"), first = g.via.path[0].replace(/@[^@]*$/, "");
    box.appendChild(el("p", "via-title", t("viaPath")));
    [...g.via.path, `${g.package}@${g.version}`].forEach((p, i, all) => { const li = el("li", i === all.length - 1 ? "is-here" : "", p); li.translate = false; chain.appendChild(li); });
    box.appendChild(chain);
    const others = g.via.from.filter((x) => x !== g.via.path[0]);
    if (others.length) box.appendChild(el("p", "via-note", t("viaAlso", { l: listed(others, 4) })));
    if (g.target && !g.malicious) box.appendChild(el("p", "via-note", t("viaTip", { p: first })));
    return box;
  }
  const viaFact = (via) => { const p = via.path[0].replace(/@[^@]*$/, ""); return via.n > 1 ? t("viaMore", { p, n: via.n - 1 }) : t("viaOne", { p }); };

  function drawUrgency(card, findings, opt) {
    const u = urgency(findings);
    card.textContent = "";
    head(card, t("urgTitle"), t("urgSub"));
    if (!u.first) { card.appendChild(el("p", "viz-note", t("urgNone"))); return; }
    card.appendChild(el("p", "viz-lead", u.first.kev ? t("urgKev", { p: u.first.package }) : t("urgMost", { p: u.first.package, x: pct(u.first.epss) })));
    const plot = el("div", "urg"), axis = el("div", "urg-axis");
    u.lanes.forEach((s) => {
      const lane = el("div", "urg-lane"), name = el("span", "urg-name"), dot = el("b"), track = el("div", "urg-track");
      dot.style.setProperty("--sc", colour(s)); name.append(dot, opt.sevLabel(s)); lane.append(name, track);
      u.points.filter((p) => p.severity === s).forEach((p) => {
        const d = el("button", "urg-dot" + (p.kev ? " kev" : ""));
        d.type = "button"; d.dataset.key = p.key; d._x = p.x; d.style.left = `${p.x * 100}%`; d.style.setProperty("--sc", colour(s)); d.style.setProperty("--x", p.x);
        const said = [opt.sevLabel(s), t("tipEpss", { x: pct(p.epss) }), t("tipOpen", { n: p.count }), p.kev && t("tipKev")].filter(Boolean);
        d.setAttribute("aria-label", [`${p.package}@${p.version}`, ...said].join(". "));
        d.addEventListener("click", () => { hideTip(); opt.open(p.key); });
        hoverable(d, p.key, `${p.package}@${p.version}`, () => said);
        track.appendChild(d);
      });
      plot.appendChild(lane);
    });
    [0.001, 0.01, 0.1, 1].forEach((v, i) => { const m = el("span", "", (i ? "" : "≤") + new Intl.NumberFormat(lang(), { style: "percent", maximumFractionDigits: 1 }).format(v)); m.style.left = `${epssX(v) * 100}%`; axis.appendChild(m); });
    axis.setAttribute("aria-hidden", "true");
    plot.appendChild(axis); card.appendChild(plot);
    if (u.missing) card.appendChild(el("p", "viz-note", t("urgMissing", { n: u.missing })));
    const layout = () => plot.querySelectorAll(".urg-track").forEach((track) => {
      const dots = Array.from(track.querySelectorAll(".urg-dot")), w = track.clientWidth;
      if (!w) return;
      const levels = spread(dots.map((d) => d._x * w), 15), far = Math.max(0, ...levels.map(Math.abs)), step = Math.min(15, 60 / Math.max(1, far));
      track.style.height = `${Math.max(46, far * step * 2 + 30)}px`;
      dots.forEach((d, i) => { d.style.setProperty("--dy", `${levels[i] * step}px`); });
    });
    if (window.ResizeObserver) { if (card._ro) card._ro.disconnect(); card._ro = new ResizeObserver(layout); card._ro.observe(plot); }
    layout();
    arrows(plot, ".urg-dot");
  }

  /* ---------- Compliance tools: drawing. Nodes are kept, so a change moves instead of jumping. ---------- */
  function part(box, name, tag, cls) {
    box._parts = box._parts || {};
    if (!box._parts[name]) { box._parts[name] = el(tag, cls); box.appendChild(box._parts[name]); }
    return box._parts[name];
  }
  const say = (n, text) => { if (n.textContent !== text) n.textContent = text; };

  function drawReporting(box, r, opt) {
    [["clock", "clkAware", 3], ["final", opt.incident ? "clkSent" : "clkFix", opt.incident ? 30 : 14]].forEach(([id, title, days]) => {
      const row = part(box, id, "div", "clk"), data = r[id], waiting = data.marks[0].state === "wait";
      row.classList.toggle("is-wait", waiting);
      say(part(row, "title", "p", "clk-title"), t(title));
      const track = part(row, "track", "div", "clk-track");
      track.style.setProperty("--n", days);
      const past = data.now === null ? (data.marks.every((m) => m.state === "late") ? 1 : 0) : data.now;
      part(track, "fill", "i", "clk-fill").style.setProperty("--x", past);
      const now = part(track, "now", "b", "clk-now");
      now.hidden = data.now === null; now.style.setProperty("--x", past); say(now, t("nowHere"));
      now.dataset.side = past > 0.85 ? "end" : past < 0.1 ? "start" : "";
      const list = part(row, "list", "ul", "clk-list");
      data.marks.forEach((m) => {
        const dot = part(track, m.id, "span", "clk-dot"); dot.dataset.state = m.state; dot.style.setProperty("--x", m.x);
        const item = part(list, m.id, "li"); item.dataset.state = m.state; item.dataset.mark = m.id;
        say(part(item, "name", "span"), opt.names[m.id]);
        say(part(item, "at", "strong"), opt.time(m.at));
        const left = part(item, "left", "em"); left.hidden = m.left === null;
        if (m.left !== null) say(left, t(m.state === "late" ? "lateT" : "leftT", { t: span(m.left) }));
      });
    });
  }

  function drawFines(box, rev, names, eur) {
    const f = fines(rev), rate = (v) => new Intl.NumberFormat(lang(), { style: "percent", maximumFractionDigits: 1 }).format(v);
    f.rows.forEach((r, i) => {
      const row = part(box, `r${i}`, "div", "fine");
      say(part(row, "name", "span", "fine-name"), names[i]);
      say(part(row, "cap", "strong", "fine-cap"), eur(r.cap));
      const track = part(row, "track", "div", "fine-track");
      part(track, "bar", "i").style.setProperty("--x", r.x);
      part(track, "tick", "b").style.setProperty("--x", r.shareX);
      say(part(row, "why", "p", "fine-why"), t(r.rule === "pct" ? "finePct" : "fineFixed", { p: rate(r.rate), a: eur(r.rule === "pct" ? r.fixed : r.share) }));
    });
    const axis = part(box, "axis", "div", "fine-axis"); axis.setAttribute("aria-hidden", "true");
    [0, 0.5, 1].forEach((v) => say(part(axis, `a${v}`, "span"), eur(f.max * v)));
    const key = part(box, "key", "p", "viz-legend fine-key");
    ["fineKeyCap", "fineKeyShare"].forEach((k) => { const s = part(key, k, "span"); part(s, "b", "b"); say(part(s, "t", "span"), t(k)); });
  }

  const years = (n) => new Intl.NumberFormat(lang(), { style: "unit", unit: "year", unitDisplay: "long" }).format(n);
  function drawSupport(box, planned, life) {
    const s = support(planned, life);
    box.dataset.state = s.state;
    box.style.setProperty("--min", s.required / s.max);
    [["supPlan", planned], ["supLife", life]].forEach(([k, n]) => {
      const row = part(box, k, "div", "sup-row"); row.dataset.k = k;
      say(part(row, "name", "span"), t(k));
      part(part(row, "track", "div", "sup-track"), "bar", "i").style.setProperty("--x", n / s.max);
      say(part(row, "n", "strong"), years(n));
    });
    say(part(box, "min", "p", "sup-min"), t("supMin", { t: years(s.required) }));
  }

  function drawRoutes(box, type) {
    const r = routes[type] || routes.default, state = { yes: "rtYes", if: "rtIf", extra: "rtExtra", no: "rtNo" };
    say(part(box, "title", "h4"), t("rtTitle"));
    const list = part(box, "list", "ul");
    [["self", "rtSelf"], ["body", "rtBody"], ["cert", "rtCert"]].forEach(([k, name]) => {
      const li = part(list, k, "li"); li.dataset.route = r[k];
      part(li, "i", "i").setAttribute("aria-hidden", "true");
      say(part(li, "name", "strong"), t(name)); say(part(li, "state", "span"), t(state[r[k]]));
    });
  }

  function drawBody(help) {
    const x = bodyText(lang());
    say(part(help, "title", "h4"), x.title); say(part(help, "list", "p"), x.list);
    const a = part(help, "link", "a"); a.href = x.url; a.target = "_blank"; a.rel = "noopener"; say(a, x.link);
    const more = part(help, "more", "details"); say(part(more, "how", "summary"), x.how);
    const steps = part(more, "steps", "ul"); x.steps.forEach((s, i) => say(part(steps, "s" + i, "li"), s));
  }

  // The catalogue's last twelve calendar months, the current one included.
  function kevMonths(items, now) {
    const d = new Date(now), list = [];
    for (let i = 11; i >= 0; i--) list.push({ key: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1)).toISOString().slice(0, 7), n: 0, ransom: 0, h: 0 });
    const at = new Map(list.map((m) => [m.key, m]));
    items.forEach((it) => {
      const m = at.get(String(it.dateAdded).slice(0, 7));
      if (m) { m.n++; if (it.knownRansomwareCampaignUse === "Known") m.ransom++; }
    });
    const max = Math.max(1, ...list.map((m) => m.n));
    list.forEach((m) => { m.h = m.n / max; });
    return list;
  }

  function drawKev(box, items, picked, pick) {
    const months = kevMonths(items, Date.now()), name = (key, month) => new Intl.DateTimeFormat(lang(), { month, year: month === "long" ? "numeric" : undefined, timeZone: "UTC" }).format(new Date(`${key}-01T00:00:00Z`));
    const head = part(box, "head", "div", "kev-head");
    say(part(head, "title", "h3"), t("kevTitle"));
    const legend = part(head, "legend", "div", "viz-legend");
    [["kevR", "var(--c-crit)"], ["kevO", "var(--accent)"]].forEach(([k, colour]) => {
      const item = part(legend, k, "span"); part(item, "b", "b").style.setProperty("--sc", colour); say(part(item, "text", "span"), t(k));
    });
    const plot = part(box, "plot", "div", "kev-plot");
    months.forEach((m, i) => {
      const b = part(plot, i, "button", "kev-col"), tip = t("kevTip", { m: name(m.key, "long"), n: m.n, r: m.ransom });
      b.type = "button"; b.disabled = !m.n;
      b.setAttribute("aria-pressed", String(picked === m.key)); b.setAttribute("aria-label", tip);
      b.classList.toggle("dim", !!picked && picked !== m.key);
      const bar = part(b, "bar", "span", "kev-bar");
      say(part(bar, "n", "em"), String(m.n));
      part(bar, "other", "i").style.setProperty("--y", m.n ? m.h * (m.n - m.ransom) / m.n : 0);
      const known = part(bar, "ransom", "i"); known.className = "r"; known.style.setProperty("--y", m.n ? m.h * m.ransom / m.n : 0);
      say(part(b, "name", "span", "kev-m"), name(m.key, "short"));
      b.onclick = () => { hideTip(); pick(picked === m.key ? "" : m.key); };
      b.onmouseenter = () => showTip(b, name(m.key, "long"), [`${m.ransom} · ${t("kevR")}`, `${m.n - m.ransom} · ${t("kevO")}`].concat(i === 11 ? [t("kevSoFar")] : []));
      b.onmouseleave = hideTip;
    });
    const all = part(box, "all", "button", "btn btn-ghost btn-sm kev-all");
    all.type = "button"; all.hidden = !picked; say(all, t("kevAll")); all.onclick = () => pick("");
  }

  const GUIDE_LANGS = ["EN", "ES", "DE", "FR", "IT", "NL"];
  // Guides open in the reader's language; a language the reader picked wins.
  function guideLang(page, picked) {
    const code = String(page || "").toUpperCase();
    return picked || (GUIDE_LANGS.includes(code) ? code : "EN");
  }
  // Whole euros from however the amount was typed: 10.000.000, 10,000,000 or 10 000 000.
  const amount = (text) => Number(String(text).replace(/\D/g, "")) || 0;

  // The declaration as lines a page can style: draft stamp, title, numbered items, closing note. Joined back, it is the same text.
  function docLines(text) {
    const lines = String(text || "").split("\n"), filled = lines.map((l, i) => (l.trim() ? i : -1)).filter((i) => i >= 0);
    return lines.map((line, i) => {
      const kind = !line.trim() ? "gap" : /^\d+\. /.test(line) ? "item" : i === filled[0] ? "draft" : i === filled[1] ? "title" : "note";
      const parts = line.split(/(\[[^\]]*\])/).filter(Boolean).map((t) => ({ t, todo: kind === "item" && t[0] === "[" }));
      return { kind, parts };
    });
  }

  window.CRACOMPLY_CHARTS = { texts, t, packageMap, urgency, closing, origins, spread, drawMap, drawUrgency, drawOrigins, pathOf, viaFact, light, hideTip, moveTo, keyOf, colour,
    pathSteps, menuStates, reporting, span, fines, support, routes, drawReporting, drawFines, drawSupport, drawRoutes, drawBody, bodyHelp, bodyText, kevMonths, drawKev, guideLang, amount, docLines };
})();
