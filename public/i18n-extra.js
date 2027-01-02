/* CRAComply — supplementary translations for static UI text that has no data-i18n key.
   Maps the exact English source text -> [es, de, fr, it, nl] and swaps text nodes in place.
   Original English is remembered per node, so switching back to EN (or between languages) is lossless.
   Dynamic regulatory output (wizard action plan, diff banner fragments) is NOT covered yet — see DESIGN_NOTES.md. */
(function () {
  "use strict";
  var ORDER = { es: 0, de: 1, fr: 2, it: 3, nl: 4 };

  var D = {
    "Scan figures and coverage": ["Cifras y cobertura del escaneo", "Zahlen und Abdeckung des Scans", "Chiffres et couverture de l'analyse", "Numeri e copertura della scansione", "Cijfers en dekking van de scan"],
    "Weekly reminder for your calendar": ["Recordatorio semanal para tu calendario", "Wöchentliche Erinnerung für Ihren Kalender", "Rappel hebdomadaire pour votre agenda", "Promemoria settimanale per il calendario", "Wekelijkse herinnering voor uw agenda"],
    "Downloads an .ics file for Outlook, Google Calendar or Apple Calendar. You can change the day or delete it there.": ["Descarga un archivo .ics para Outlook, Google Calendar o Apple Calendar. Allí puedes cambiar el día o borrarlo.", "Lädt eine .ics-Datei für Outlook, Google Kalender oder Apple Kalender herunter. Dort können Sie den Tag ändern oder den Termin löschen.", "Télécharge un fichier .ics pour Outlook, Google Agenda ou Apple Calendrier. Vous pouvez y changer le jour ou le supprimer.", "Scarica un file .ics per Outlook, Google Calendar o Apple Calendario. Lì puoi cambiare il giorno o eliminarlo.", "Downloadt een .ics-bestand voor Outlook, Google Agenda of Apple Agenda. Daar kunt u de dag wijzigen of het verwijderen."],
    "Skip to content": ["Saltar al contenido", "Zum Inhalt springen", "Aller au contenu", "Vai al contenuto", "Naar de inhoud"],

    "“Check again” looks for new advisories in the same package list, without choosing the file again. The list is saved only in this browser.": ["«Comprobar de nuevo» busca avisos nuevos en la misma lista de paquetes, sin volver a elegir el archivo. La lista se guarda solo en este navegador.", "„Erneut prüfen“ sucht neue Meldungen für dieselbe Paketliste, ohne dass Sie die Datei erneut auswählen. Die Liste wird nur in diesem Browser gespeichert.", "« Vérifier à nouveau » cherche de nouveaux avis pour la même liste de paquets, sans choisir de nouveau le fichier. La liste est enregistrée uniquement dans ce navigateur.", "«Controlla di nuovo» cerca nuovi avvisi per lo stesso elenco di pacchetti, senza scegliere di nuovo il file. L'elenco è salvato solo in questo browser.", "‘Opnieuw controleren’ zoekt nieuwe meldingen voor dezelfde pakketlijst, zonder het bestand opnieuw te kiezen. De lijst wordt alleen in deze browser opgeslagen."],

    /* footer */
    "Guides": ["Guías", "Leitfäden", "Guides", "Guide", "Gidsen"],
    "Legal notice": ["Aviso legal", "Impressum", "Mentions légales", "Note legali", "Juridische informatie"],
    "Contact": ["Contacto", "Kontakt", "Contact", "Contatti", "Contact"],
    "Privacy": ["Privacidad", "Datenschutz", "Confidentialité", "Privacy", "Privacy"],

    /* tooltips, screen reader labels and results */
    "CSV Preview (Pro)": ["Vista previa CSV (Pro)", "CSV-Vorschau (Pro)", "Aperçu CSV (Pro)", "Anteprima CSV (Pro)", "CSV-voorbeeld (Pro)"],
    "Sample PDF report (Pro Kit)": ["Muestra del informe en PDF (Kit Pro)", "Beispiel des PDF-Berichts (Pro Kit)", "Exemple de rapport PDF (Kit Pro)", "Esempio di report in PDF (Kit Pro)", "Voorbeeld van het pdf-rapport (Pro Kit)"],
    "This is the PDF report the Pro Kit (€39) produces. The kit also creates, offline, a Word file (.docx) with Annexes VII and V and an Excel file (.xlsx) with 4 sheets.": ["Así es el informe en PDF del Kit Pro de 39\u00a0€. El Kit genera, sin conexión, el PDF con tu logotipo, el Word (.docx) con los Anexos VII y V y un Excel (.xlsx) de 4 hojas.", "So sieht der PDF-Bericht aus dem Pro Kit (39\u00a0€) aus. Das Kit erstellt offline das PDF mit Ihrem Logo, Word (.docx) mit den Anhängen VII und V sowie Excel (.xlsx) mit 4 Blättern.", "Voici le rapport PDF du Kit Pro à 39\u00a0€. Le kit génère hors ligne le PDF avec votre logo, le Word (.docx) avec les annexes VII et V et un Excel (.xlsx) de 4 feuilles.", "Ecco il report in PDF del Kit Pro da 39\u00a0€. Il kit genera offline il PDF con il tuo logo, il Word (.docx) con gli Allegati VII e V e un Excel (.xlsx) di 4 fogli.", "Zo ziet het pdf-rapport uit de Pro Kit (€ 39) eruit. De kit maakt offline de pdf met uw logo, Word (.docx) met Bijlagen VII en V en Excel (.xlsx) met 4 bladen."],
    "Req": ["Req.", "Anf.", "Exig.", "Req.", "Eisen"],
    "Tasks": ["Tareas", "Aufgaben", "Tâches", "Attività", "Taken"],
    "Vendors": ["Proveed.", "Lieferanten", "Fourn.", "Fornitori", "Leveranc."],
    "Toggle Strictly Local vs Connected OSV.dev Mode": ["Cambiar entre modo Solo local y Conectado (OSV.dev)", "Zwischen „Nur lokal“ und „Verbunden“ (OSV.dev) wechseln", "Basculer entre les modes Strictement local et Connecté (OSV.dev)", "Passa tra modalità Solo locale e Connesso (OSV.dev)", "Wisselen tussen Alleen lokaal en Verbonden (OSV.dev)"],
    "Switch Dark/Light Theme": ["Cambiar tema claro/oscuro", "Helles/dunkles Design wechseln", "Changer de thème clair/sombre", "Cambia tema chiaro/scuro", "Licht/donker thema wisselen"],
    "Language": ["Idioma", "Sprache", "Langue", "Lingua", "Taal"],
    "Workspace Navigation": ["Navegación del espacio de trabajo", "Navigation im Arbeitsbereich", "Navigation de l'espace de travail", "Navigazione dell'area di lavoro", "Navigatie van de werkruimte"],
    "Sept 2026": ["sept 2026", "Sept. 2026", "sept. 2026", "set 2026", "sept 2026"],
    "Formats": ["Formatos", "Formate", "Formats", "Formati", "Formaten"],
    "Select Project": ["Seleccionar proyecto", "Projekt auswählen", "Sélectionner un projet", "Seleziona progetto", "Project selecteren"],
    "Close": ["Cerrar", "Schließen", "Fermer", "Chiudi", "Sluiten"],
    "Open CRA Assistant": ["Abrir el asistente CRA", "CRA-Assistenten öffnen", "Ouvrir l'assistant CRA", "Apri l'assistente CRA", "CRA-assistent openen"],
    "CRA Compliance Assistant": ["Asistente de cumplimiento CRA", "CRA-Compliance-Assistent", "Assistant de conformité CRA", "Assistente di conformità CRA", "CRA-compliance-assistent"],

    /* shell */
    "Overview": ["Resumen", "Übersicht", "Aperçu", "Panoramica", "Overzicht"],
    "SBOM and CVE Scanner": ["Escáner SBOM y CVE", "SBOM- und CVE-Scanner", "Scanner SBOM et CVE", "Scanner SBOM e CVE", "SBOM- en CVE-scanner"],
    "Pro Kit (€39)": ["Kit Pro (39\u00a0€)", "Pro Kit (39\u00a0€)", "Kit Pro (39\u00a0€)", "Kit Pro (39\u00a0€)", "Pro Kit (€\u00a039)"],
    "Export Local Data": ["Exportar datos locales", "Lokale Daten exportieren", "Exporter les données locales", "Esporta dati locali", "Lokale gegevens exporteren"],
    "Erase Local Data": ["Borrar datos locales", "Lokale Daten löschen", "Effacer les données locales", "Cancella dati locali", "Lokale gegevens wissen"],
    "Connected (OSV.dev)": ["Conectado (OSV.dev)", "Verbunden (OSV.dev)", "Connecté (OSV.dev)", "Connesso (OSV.dev)", "Verbonden (OSV.dev)"],
    "Choose folder": ["Elegir carpeta", "Ordner wählen", "Choisir un dossier", "Scegli cartella", "Map kiezen"],
    "See all supported files": ["Ver todos los archivos compatibles", "Alle unterstützten Dateien ansehen", "Voir tous les fichiers pris en charge", "Vedi tutti i file supportati", "Alle ondersteunde bestanden bekijken"],
    "What is sent and what is not": ["Qué se envía y qué no", "Was gesendet wird und was nicht", "Ce qui est envoyé et ce qui ne l'est pas", "Che cosa viene inviato e che cosa no", "Wat wordt verzonden en wat niet"],
    "The CRA entered into force on 10 December 2024": ["El CRA entró en vigor el 10 de diciembre de 2024", "Der CRA ist am 10. Dezember 2024 in Kraft getreten", "Le CRA est entré en vigueur le 10 décembre 2024", "Il CRA è entrato in vigore il 10 dicembre 2024", "De CRA is op 10 december 2024 in werking getreden"],
    "Public GitHub repository": ["Repositorio público de GitHub", "Öffentliches GitHub-Repository", "Dépôt GitHub public", "Repository GitHub pubblico", "Publieke GitHub-repository"],
    "What you will see": ["Lo que verás", "Was Sie sehen werden", "Ce que vous verrez", "Cosa vedrai", "Wat u te zien krijgt"],
    "45 advisories in 8 of 21 packages": ["45 avisos en 8 de 21 paquetes", "45 Meldungen in 8 von 21 Paketen", "45 avis dans 8 paquets sur 21", "45 avvisi in 8 pacchetti su 21", "45 meldingen in 8 van 21 pakketten"],
    "What to update": ["Qué actualizar", "Was zu aktualisieren ist", "À mettre à jour", "Cosa aggiornare", "Wat u moet bijwerken"],
    "Closes 5 advisories": ["Cierra 5 avisos", "Schließt 5 Meldungen", "Clôt 5 avis", "Chiude 5 avvisi", "Lost 5 meldingen op"],
    "Closes 4 advisories": ["Cierra 4 avisos", "Schließt 4 Meldungen", "Clôt 4 avis", "Chiude 4 avvisi", "Lost 4 meldingen op"],
    "Closes 24, with a big version jump": ["Cierra 24, con un salto grande de versión", "Schließt 24, mit großem Versionssprung", "Clôt 24 avis, avec un grand saut de version", "Ne chiude 24, con un grande salto di versione", "Lost er 24 op, met een grote versiesprong"],
    "Open this example": ["Abrir este ejemplo", "Dieses Beispiel öffnen", "Ouvrir cet exemple", "Apri questo esempio", "Dit voorbeeld openen"],
    "Real result of a sample project, checked on 23 December 2026.": ["Resultado real de un proyecto de muestra, comprobado el 23 de diciembre de 2026.", "Echtes Ergebnis eines Beispielprojekts, geprüft am 23. Dezember 2026.", "Résultat réel d'un projet d'exemple, vérifié le 23 décembre 2026.", "Risultato reale di un progetto di esempio, verificato il 23 dicembre 2026.", "Echt resultaat van een voorbeeldproject, gecontroleerd op 23 december 2026."],
    "days until the CRA applies in full": ["días para la aplicación plena del CRA", "Tage bis zur vollen Anwendung des CRA", "jours avant l'application complète du CRA", "giorni alla piena applicazione del CRA", "dagen tot de CRA volledig van toepassing is"],
    "No file at hand?": ["¿No tienes un archivo a mano?", "Keine Datei zur Hand?", "Pas de fichier sous la main ?", "Non hai un file a portata di mano?", "Geen bestand bij de hand?"],
    "Before the first check": ["Antes de la primera comprobación", "Vor der ersten Prüfung", "Avant la première vérification", "Prima del primo controllo", "Vóór de eerste controle"],
    "To find known vulnerabilities, this page sends the package names, ecosystems and versions in your file to OSV.dev, the public database run by Google, and the CVE IDs found to FIRST.org. The file itself stays in this browser.": ["Para encontrar vulnerabilidades conocidas, esta página envía los nombres, ecosistemas y versiones de los paquetes de tu archivo a OSV.dev, la base de datos pública de Google, y los identificadores CVE encontrados a FIRST.org. El archivo no sale de este navegador.", "Um bekannte Schwachstellen zu finden, sendet diese Seite Paketnamen, Ökosysteme und Versionen aus Ihrer Datei an OSV.dev, die öffentliche Datenbank von Google, und die gefundenen CVE-IDs an FIRST.org. Die Datei selbst bleibt in diesem Browser.", "Pour trouver les vulnérabilités connues, cette page envoie les noms, écosystèmes et versions des paquets de votre fichier à OSV.dev, la base de données publique gérée par Google, et les identifiants CVE trouvés à FIRST.org. Le fichier lui-même reste dans ce navigateur.", "Per trovare le vulnerabilità note, questa pagina invia nomi, ecosistemi e versioni dei pacchetti del tuo file a OSV.dev, il database pubblico gestito da Google, e gli identificativi CVE trovati a FIRST.org. Il file resta in questo browser.", "Om bekende kwetsbaarheden te vinden, stuurt deze pagina de pakketnamen, ecosystemen en versies uit je bestand naar OSV.dev, de openbare database van Google, en de gevonden CVE-ID's naar FIRST.org. Het bestand zelf blijft in deze browser."],
    "If only some names are confidential, list them under “Private packages” and they will not be sent. If all of them are, stay offline: you still get the SBOM and the licence review, but known vulnerabilities are not checked. You can change this at any time with the mode button at the top of the page.": ["Si solo algunos nombres son confidenciales, apúntalos en «Paquetes privados» y no se enviarán. Si lo son todos, sigue sin conexión: tendrás el SBOM y la revisión de licencias, pero no se buscarán vulnerabilidades conocidas. Puedes cambiarlo cuando quieras con el botón de modo de la parte superior.", "Sind nur einige Namen vertraulich, tragen Sie sie unter „Private Pakete“ ein, dann werden sie nicht gesendet. Sind es alle, bleiben Sie offline: SBOM und Lizenzprüfung erhalten Sie trotzdem, bekannte Schwachstellen werden aber nicht geprüft. Sie können das jederzeit über die Modus-Schaltfläche oben auf der Seite ändern.", "Si seuls certains noms sont confidentiels, indiquez-les dans « Paquets privés » et ils ne seront pas envoyés. S'ils le sont tous, restez hors ligne : vous obtenez tout de même le SBOM et l'analyse des licences, mais les vulnérabilités connues ne sont pas recherchées. Vous pouvez changer d'avis à tout moment avec le bouton de mode en haut de la page.", "Se solo alcuni nomi sono riservati, inseriscili in «Pacchetti privati» e non verranno inviati. Se lo sono tutti, resta offline: avrai comunque l'SBOM e la verifica delle licenze, ma le vulnerabilità note non verranno cercate. Puoi cambiare in qualsiasi momento con il pulsante della modalità in alto nella pagina.", "Zijn maar enkele namen vertrouwelijk, zet ze dan bij ‘Privépakketten’ en ze worden niet verstuurd. Zijn ze dat allemaal, blijf dan offline: je krijgt nog steeds de SBOM en de licentiecontrole, maar bekende kwetsbaarheden worden niet gecontroleerd. Je kunt dit altijd wijzigen met de modusknop bovenaan de pagina."],
    "Private packages": ["Paquetes privados", "Private Pakete", "Paquets privés", "Pacchetti privati", "Privépakketten"],
    "Names that must not leave this browser": ["Nombres que no deben salir de este navegador", "Namen, die diesen Browser nicht verlassen dürfen", "Noms qui ne doivent pas quitter ce navigateur", "Nomi che non devono uscire da questo browser", "Namen die deze browser niet mogen verlaten"],
    "Separate them with commas and use * for any text. They still appear in the SBOM, but they are not checked for known vulnerabilities. The list is saved only in this browser and applies from the next scan.": ["Sepáralos con comas y usa * para cualquier texto. Siguen apareciendo en el SBOM, pero no se comprueba si tienen vulnerabilidades conocidas. La lista se guarda solo en este navegador y se aplica a partir del próximo escaneo.", "Trennen Sie die Namen mit Kommas und verwenden Sie * für beliebigen Text. Sie stehen weiterhin in der SBOM, werden aber nicht auf bekannte Schwachstellen geprüft. Die Liste wird nur in diesem Browser gespeichert und gilt ab dem nächsten Scan.", "Séparez-les par des virgules et utilisez * pour n'importe quel texte. Ils figurent toujours dans le SBOM, mais leurs vulnérabilités connues ne sont pas recherchées. La liste est enregistrée uniquement dans ce navigateur et s'applique dès la prochaine analyse.", "Separali con virgole e usa * per qualsiasi testo. Restano nell'SBOM, ma non vengono controllati per vulnerabilità note. L'elenco viene salvato solo in questo browser e vale dalla prossima scansione.", "Scheid ze met komma's en gebruik * voor willekeurige tekst. Ze staan nog wel in de SBOM, maar worden niet op bekende kwetsbaarheden gecontroleerd. De lijst wordt alleen in deze browser bewaard en geldt vanaf de volgende scan."],
    "Check with OSV.dev": ["Comprobar con OSV.dev", "Mit OSV.dev prüfen", "Vérifier avec OSV.dev", "Controlla con OSV.dev", "Controleren met OSV.dev"],
    "Stay offline": ["Seguir sin conexión", "Offline bleiben", "Rester hors ligne", "Resta offline", "Offline blijven"],
    "Strictly Local (Offline)": ["Solo local (sin conexión)", "Nur lokal (offline)", "Strictement local (hors ligne)", "Solo locale (offline)", "Alleen lokaal (offline)"],
    "Light": ["Claro", "Hell", "Clair", "Chiaro", "Licht"],
    "Dark": ["Oscuro", "Dunkel", "Sombre", "Scuro", "Donker"],

    /* scanner */
    "Cancel scan": ["Cancelar escaneo", "Scan abbrechen", "Annuler l'analyse", "Annulla scansione", "Scan annuleren"],
    "Copy": ["Copiar", "Kopieren", "Copier", "Copia", "Kopiëren"],
    "Commands to apply the plan": ["Comandos para aplicar el plan", "Befehle zum Umsetzen des Plans", "Commandes pour appliquer le plan", "Comandi per applicare il piano", "Opdrachten om het plan uit te voeren"],
    "File": ["Archivo", "Datei", "Fichier", "File", "Bestand"],
    "VEX Triage": ["Triaje VEX", "VEX-Triage", "Triage VEX", "Triage VEX", "VEX-triage"],
    "Affected": ["Afectado", "Betroffen", "Affecté", "Interessato", "Getroffen"],
    "Fixed": ["Corregido", "Behoben", "Corrigé", "Corretto", "Opgelost"],
    "Local Scan History": ["Historial de escaneos local", "Lokaler Scan-Verlauf", "Historique local des analyses", "Cronologia scansioni locale", "Lokale scangeschiedenis"],
    "Clear History": ["Borrar historial", "Verlauf löschen", "Effacer l'historique", "Cancella cronologia", "Geschiedenis wissen"],
    "Annex VII File Pending": ["Falta Expediente Anexo VII", "Anhang-VII-Akte ausstehend", "Dossier Annexe VII en attente", "Fascicolo Allegato VII in sospeso", "Bijlage VII-dossier in behandeling"],
    "Annex V Declaration Pending": ["Falta Declaración Anexo V", "Anhang-V-Erklärung ausstehend", "Déclaration Annexe V en attente", "Dichiarazione Allegato V in sospeso", "Bijlage V-verklaring in behandeling"],

    /* workspace tabs */
    "Readiness wizard": ["Asistente de preparación", "Bereitschafts-Assistent", "Assistant de préparation", "Assistente di preparazione", "Gereedheidswizard"],
    "Evidence center": ["Centro de evidencias", "Nachweis-Center", "Centre de preuves", "Centro prove", "Bewijscentrum"],
    "Management report": ["Informe para la dirección", "Managementbericht", "Rapport de direction", "Report per la direzione", "Managementrapport"],
    "SBOM comparison": ["Comparar SBOM", "SBOM-Vergleich", "Comparaison SBOM", "Confronto SBOM", "SBOM-vergelijking"],
    "Annex I checklist": ["Lista Anexo I", "Checkliste Anhang I", "Liste Annexe I", "Checklist Allegato I", "Checklist Bijlage I"],
    "Evidence Center": ["Centro de evidencias", "Nachweis-Center", "Centre de preuves", "Centro prove", "Bewijscentrum"],

    /* wizard */
    "What the CRA asks of your product": ["Qué exige el CRA a tu producto", "Was der CRA von Ihrem Produkt verlangt", "Ce que le CRA exige de votre produit", "Cosa richiede il CRA al tuo prodotto", "Wat de CRA van uw product vraagt"],
    "Organization Type": ["Tipo de organización", "Organisationstyp", "Type d'organisation", "Tipo di organizzazione", "Type organisatie"],
    "Micro-enterprise (<10 staff)": ["Microempresa (<10 empleados)", "Kleinstunternehmen (<10 Beschäftigte)", "Microentreprise (<10 salariés)", "Microimpresa (<10 dipendenti)", "Micro-onderneming (<10 medewerkers)"],
    "SME (10–249 staff)": ["PYME (10–249 empleados)", "KMU (10–249 Beschäftigte)", "PME (10–249 salariés)", "PMI (10–249 dipendenti)", "MKB (10–249 medewerkers)"],
    "Large Enterprise (250+)": ["Gran empresa (250+)", "Großunternehmen (250+)", "Grande entreprise (250+)", "Grande impresa (250+)", "Grote onderneming (250+)"],
    "Indie / Solo Maker": ["Desarrollador independiente", "Indie / Einzelentwickler", "Indépendant / créateur solo", "Indie / sviluppatore singolo", "Indie / solo-maker"],
    "Product Category": ["Categoría de producto", "Produktkategorie", "Catégorie de produit", "Categoria di prodotto", "Productcategorie"],
    "Default (General software)": ["Por defecto (software general)", "Standard (allgemeine Software)", "Par défaut (logiciel général)", "Predefinita (software generale)", "Standaard (algemene software)"],
    "Important Class I (Annex III)": ["Importante Clase I (Anexo III)", "Wichtig Klasse I (Anhang III)", "Important classe I (Annexe III)", "Importante Classe I (Allegato III)", "Belangrijk klasse I (Bijlage III)"],
    "Important Class II (Annex III)": ["Importante Clase II (Anexo III)", "Wichtig Klasse II (Anhang III)", "Important classe II (Annexe III)", "Importante Classe II (Allegato III)", "Belangrijk klasse II (Bijlage III)"],
    "Critical (Annex IV)": ["Crítico (Anexo IV)", "Kritisch (Anhang IV)", "Critique (Annexe IV)", "Critico (Allegato IV)", "Kritiek (Bijlage IV)"],
    "Distribution Model": ["Modelo de distribución", "Vertriebsmodell", "Modèle de distribution", "Modello di distribuzione", "Distributiemodel"],
    "Commercial (Paid / Freemium / Monetized)": ["Comercial (de pago / freemium / monetizado)", "Kommerziell (kostenpflichtig / Freemium / monetarisiert)", "Commercial (payant / freemium / monétisé)", "Commerciale (a pagamento / freemium / monetizzato)", "Commercieel (betaald / freemium / gemonetiseerd)"],
    "B2B / OEM Component": ["Componente B2B / OEM", "B2B-/OEM-Komponente", "Composant B2B / OEM", "Componente B2B / OEM", "B2B-/OEM-component"],
    "Pure Non-Commercial Open Source": ["Código abierto puramente no comercial", "Rein nichtkommerzielle Open Source", "Open source purement non commercial", "Open source puramente non commerciale", "Puur niet-commerciële open source"],
    "Placed on EU Market?": ["¿Comercializado en el mercado de la UE?", "Auf dem EU-Markt bereitgestellt?", "Mis sur le marché de l'UE ?", "Immesso sul mercato UE?", "Op de EU-markt gebracht?"],
    "Yes (EU customers / distribution)": ["Sí (clientes / distribución en la UE)", "Ja (EU-Kunden / Vertrieb)", "Oui (clients / distribution dans l'UE)", "Sì (clienti / distribuzione UE)", "Ja (EU-klanten / distributie)"],
    "No (Outside EU only)": ["No (solo fuera de la UE)", "Nein (nur außerhalb der EU)", "Non (hors UE uniquement)", "No (solo fuori dall'UE)", "Nee (alleen buiten de EU)"],
    "Expected Lifetime (Years)": ["Vida útil esperada (años)", "Erwartete Lebensdauer (Jahre)", "Durée de vie prévue (années)", "Vita utile prevista (anni)", "Verwachte levensduur (jaren)"],
    "Planned Support Period (Years)": ["Periodo de soporte previsto (años)", "Geplanter Unterstützungszeitraum (Jahre)", "Période d'assistance prévue (années)", "Periodo di assistenza previsto (anni)", "Geplande ondersteuningsperiode (jaren)"],
    "Current Technical File Status": ["Estado actual del expediente técnico", "Aktueller Status der technischen Dokumentation", "État actuel du dossier technique", "Stato attuale del fascicolo tecnico", "Huidige status technisch dossier"],
    "Not started": ["Sin empezar", "Nicht begonnen", "Non commencé", "Non iniziato", "Niet gestart"],
    "Partial (SBOM or policies only)": ["Parcial (solo SBOM o políticas)", "Teilweise (nur SBOM oder Richtlinien)", "Partiel (SBOM ou politiques uniquement)", "Parziale (solo SBOM o policy)", "Gedeeltelijk (alleen SBOM of beleid)"],
    "Near complete": ["Casi completo", "Nahezu vollständig", "Presque complet", "Quasi completo", "Bijna compleet"],
    "Generate Personalized Action Plan": ["Generar plan de acción personalizado", "Persönlichen Aktionsplan erstellen", "Générer un plan d'action personnalisé", "Genera piano d'azione personalizzato", "Persoonlijk actieplan genereren"],

    /* evidence center */
    "+ New Product": ["+ Nuevo producto", "+ Neues Produkt", "+ Nouveau produit", "+ Nuovo prodotto", "+ Nieuw product"],
    "Export Backup (.json)": ["Exportar copia (.json)", "Backup exportieren (.json)", "Exporter la sauvegarde (.json)", "Esporta backup (.json)", "Back-up exporteren (.json)"],
    "Import Backup": ["Importar copia", "Backup importieren", "Importer la sauvegarde", "Importa backup", "Back-up importeren"],
    "Product Name": ["Nombre del producto", "Produktname", "Nom du produit", "Nome del prodotto", "Productnaam"],
    "Version": ["Versión", "Version", "Version", "Versione", "Versie"],
    "Manufacturer": ["Fabricante", "Hersteller", "Fabricant", "Produttore", "Fabrikant"],
    "Internal Owner": ["Responsable interno", "Interner Verantwortlicher", "Responsable interne", "Responsabile interno", "Interne eigenaar"],
    "Next Review Date": ["Próxima fecha de revisión", "Nächstes Prüfdatum", "Prochaine date de revue", "Prossima data di revisione", "Volgende beoordelingsdatum"],
    "Delete This Product": ["Borrar este producto", "Dieses Produkt löschen", "Supprimer ce produit", "Elimina questo prodotto", "Dit product verwijderen"],
    "Save Product Metadata": ["Guardar metadatos del producto", "Produktmetadaten speichern", "Enregistrer les métadonnées du produit", "Salva metadati del prodotto", "Productmetadata opslaan"],
    "Pending": ["Pendiente", "Offen", "En attente", "In sospeso", "Open"],
    "In Progress": ["En curso", "In Arbeit", "En cours", "In corso", "Bezig"],
    "Complete": ["Completado", "Abgeschlossen", "Terminé", "Completato", "Voltooid"],

    /* management report */

    /* SBOM diff */
    "Compare two releases": ["Comparar dos versiones", "Zwei Versionen vergleichen", "Comparer deux versions", "Confrontare due versioni", "Twee versies vergelijken"],
    "This is an example with fictional data. In the Pro Kit you load two of your own manifests or SBOMs, offline, and get what was added, removed, upgraded or downgraded for your Annex VII file.": ["Esto es un ejemplo con datos ficticios. En el Kit Pro cargas dos manifiestos o SBOM tuyos, sin conexión, y obtienes qué se añadió, se eliminó, se actualizó o bajó de versión para tu expediente del Anexo VII.", "Dies ist ein Beispiel mit fiktiven Daten. Im Pro Kit laden Sie offline zwei eigene Manifeste oder SBOMs und sehen, was für Ihre Unterlagen nach Anhang VII hinzugefügt, entfernt, aktualisiert oder herabgestuft wurde.", "Ceci est un exemple avec des données fictives. Dans le Kit Pro, vous chargez hors ligne deux de vos manifestes ou SBOM et obtenez ce qui a été ajouté, supprimé, mis à jour ou rétrogradé pour votre dossier de l'annexe VII.", "Questo è un esempio con dati fittizi. Nel Kit Pro carichi offline due tuoi manifest o SBOM e ottieni cosa è stato aggiunto, rimosso, aggiornato o portato a una versione precedente per il tuo fascicolo dell'Allegato VII.", "Dit is een voorbeeld met fictieve gegevens. In de Pro Kit laad je offline twee eigen manifesten of SBOM's en zie je wat er is toegevoegd, verwijderd, bijgewerkt of teruggezet voor je dossier volgens bijlage VII."],

    /* Annex I checklist */
    "Annex I checklist (saved automatically)": ["Lista del Anexo I (se guarda automáticamente)", "Checkliste zu Anhang I (wird automatisch gespeichert)", "Liste de contrôle de l'annexe I (enregistrée automatiquement)", "Checklist dell'Allegato I (salvata automaticamente)", "Checklist bij bijlage I (automatisch opgeslagen)"],
    "No known exploitable vulnerabilities at release (Annex I.2a)": ["Sin vulnerabilidades explotables conocidas en el lanzamiento (Anexo I.2a)", "Keine bekannten ausnutzbaren Schwachstellen bei Release (Anhang I.2a)", "Aucune vulnérabilité exploitable connue à la publication (Annexe I.2a)", "Nessuna vulnerabilità sfruttabile nota al rilascio (Allegato I.2a)", "Geen bekende uitbuitbare kwetsbaarheden bij release (Bijlage I.2a)"],
    "Secure-by-default configuration and no default passwords (Annex I.2b)": ["Configuración segura por defecto y sin contraseñas por defecto (Anexo I.2b)", "Sichere Standardkonfiguration und keine Standardpasswörter (Anhang I.2b)", "Configuration sécurisée par défaut et aucun mot de passe par défaut (Annexe I.2b)", "Configurazione sicura per impostazione predefinita e nessuna password predefinita (Allegato I.2b)", "Veilige standaardconfiguratie en geen standaardwachtwoorden (Bijlage I.2b)"],
    "Data protected in transit and at rest, for example with TLS 1.3 (Annex I.2e)": ["Datos protegidos en tránsito y en reposo, por ejemplo con TLS 1.3 (Anexo I.2e)", "Daten bei Übertragung und Speicherung geschützt, zum Beispiel mit TLS 1.3 (Anhang I.2e)", "Données protégées en transit et au repos, par exemple avec TLS 1.3 (Annexe I.2e)", "Dati protetti in transito e a riposo, ad esempio con TLS 1.3 (Allegato I.2e)", "Gegevens beschermd tijdens transport en opslag, bijvoorbeeld met TLS 1.3 (Bijlage I.2e)"],
    "Security updates, automatic by default where applicable (Annex I.2c)": ["Actualizaciones de seguridad, automáticas por defecto cuando proceda (Anexo I.2c)", "Sicherheitsupdates, soweit anwendbar standardmäßig automatisch (Anhang I.2c)", "Mises à jour de sécurité, automatiques par défaut le cas échéant (Annexe I.2c)", "Aggiornamenti di sicurezza, automatici per impostazione predefinita ove applicabile (Allegato I.2c)", "Beveiligingsupdates, waar van toepassing standaard automatisch (Bijlage I.2c)"],
    "Machine-readable CycloneDX/SPDX SBOM archived per release (Annex I.II.1)": ["SBOM CycloneDX/SPDX legible por máquina archivada por versión (Anexo I.II.1)", "Maschinenlesbare CycloneDX/SPDX-SBOM pro Release archiviert (Anhang I.II.1)", "SBOM CycloneDX/SPDX lisible par machine archivée à chaque version (Annexe I.II.1)", "SBOM CycloneDX/SPDX leggibile da macchina archiviata per ogni release (Allegato I.II.1)", "Machineleesbare CycloneDX/SPDX-SBOM per release gearchiveerd (Bijlage I.II.1)"],
    "Public Coordinated Vulnerability Disclosure policy SECURITY.md (Annex I.II.5)": ["Política pública de divulgación coordinada de vulnerabilidades SECURITY.md (Anexo I.II.5)", "Öffentliche Richtlinie zur koordinierten Offenlegung SECURITY.md (Anhang I.II.5)", "Politique publique de divulgation coordonnée des vulnérabilités SECURITY.md (Annexe I.II.5)", "Policy pubblica di divulgazione coordinata delle vulnerabilità SECURITY.md (Allegato I.II.5)", "Openbaar beleid voor gecoördineerde kwetsbaarheidsmelding SECURITY.md (Bijlage I.II.5)"],
    "Support period declared: at least 5 years, or the expected use if shorter (Art. 13.8)": ["Periodo de soporte declarado: al menos 5 años, o el uso previsto si es menor (Art. 13.8)", "Unterstützungszeitraum erklärt: mindestens 5 Jahre oder die kürzere erwartete Nutzungsdauer (Art. 13.8)", "Période d'assistance déclarée : au moins 5 ans, ou la durée d'utilisation prévue si elle est plus courte (Art. 13.8)", "Periodo di assistenza dichiarato: almeno 5 anni, o l'uso previsto se inferiore (Art. 13.8)", "Ondersteuningsperiode verklaard: minstens 5 jaar, of de verwachte gebruiksduur als die korter is (Art. 13.8)"],
    "ENISA Single Reporting Platform 24h Art. 14 procedure ready (Art. 14)": ["Procedimiento de 24 h de la plataforma única de notificación de ENISA listo (Art. 14)", "24-h-Verfahren der zentralen ENISA-Meldeplattform bereit (Art. 14)", "Procédure de 24 h de la plateforme unique de notification ENISA prête (Art. 14)", "Procedura di 24 h della piattaforma unica di segnalazione ENISA pronta (Art. 14)", "24-uursprocedure van het ENISA-meldplatform gereed (Art. 14)"],
    "Cybersecurity Risk Assessment Matrix documented (Annex VII.3)": ["Matriz de evaluación de riesgos de ciberseguridad documentada (Anexo VII.3)", "Cybersicherheits-Risikobewertungsmatrix dokumentiert (Anhang VII.3)", "Matrice d'évaluation des risques de cybersécurité documentée (Annexe VII.3)", "Matrice di valutazione del rischio di cibersicurezza documentata (Allegato VII.3)", "Cyberbeveiligingsrisicomatrix gedocumenteerd (Bijlage VII.3)"],
    "EU Declaration of Conformity (Annex V) prepared for CE mark (Art. 28)": ["Declaración UE de conformidad (Anexo V) preparada para el marcado CE (Art. 28)", "EU-Konformitätserklärung (Anhang V) für CE-Kennzeichnung vorbereitet (Art. 28)", "Déclaration UE de conformité (Annexe V) préparée pour le marquage CE (Art. 28)", "Dichiarazione UE di conformità (Allegato V) preparata per la marcatura CE (Art. 28)", "EU-conformiteitsverklaring (Bijlage V) voorbereid voor CE-markering (Art. 28)"],

    /* pricing */
    "Included": ["Incluido", "Enthalten", "Inclus", "Incluso", "Inbegrepen"],
    "Preview only": ["Solo vista previa", "Nur Vorschau", "Aperçu uniquement", "Solo anteprima", "Alleen voorbeeld"],

    /* privacy banners */
    "Connected mode sends package names, ecosystems and versions to api.osv.dev and the CVE IDs found to api.first.org. Scanning a GitHub repository also reads its public manifests. The files themselves are never uploaded. Strictly Local mode makes 0 external requests.": ["El modo conectado envía nombres, ecosistemas y versiones de paquetes a api.osv.dev y los identificadores CVE encontrados a api.first.org. Al escanear un repositorio de GitHub también lee sus manifiestos públicos. Los archivos nunca se suben. El modo solo local hace 0 peticiones externas.", "Der verbundene Modus sendet Paketnamen, Ökosysteme und Versionen an api.osv.dev und gefundene CVE-Kennungen an api.first.org. Beim Scan eines GitHub-Repositorys werden auch dessen öffentliche Manifeste gelesen. Die Dateien selbst werden nie hochgeladen. Der Nur-Lokal-Modus stellt 0 externe Anfragen.", "Le mode connecté envoie les noms, écosystèmes et versions des paquets à api.osv.dev et les identifiants CVE trouvés à api.first.org. L'analyse d'un dépôt GitHub lit aussi ses manifestes publics. Les fichiers eux-mêmes ne sont jamais envoyés. Le mode strictement local n'effectue aucune requête externe.", "La modalità connessa invia nomi, ecosistemi e versioni dei pacchetti ad api.osv.dev e gli identificativi CVE trovati ad api.first.org. La scansione di un repository GitHub legge anche i suoi manifest pubblici. I file non vengono mai caricati. La modalità solo locale effettua 0 richieste esterne.", "De verbonden modus stuurt pakketnamen, ecosystemen en versies naar api.osv.dev en gevonden CVE-nummers naar api.first.org. Bij een GitHub-scan worden ook de openbare manifests gelezen. De bestanden zelf worden nooit geüpload. Alleen-lokaal doet 0 externe verzoeken."],
    "Strictly Local mode: nothing is sent to other servers. SBOM, BSI TR-03183-2 check, licence analysis and Evidence Center still work. OSV.dev and GitHub lookups are off, so known vulnerabilities are not checked.": ["Modo solo local: no se envía nada a otros servidores. Siguen funcionando el SBOM, la comprobación BSI TR-03183-2, el análisis de licencias y el Centro de evidencias. Las consultas a OSV.dev y GitHub están desactivadas, así que no se comprueban las vulnerabilidades conocidas.", "Nur-Lokal-Modus: Es wird nichts an andere Server gesendet. SBOM, BSI-TR-03183-2-Prüfung, Lizenzanalyse und Nachweis-Center funktionieren weiter. Abfragen bei OSV.dev und GitHub sind aus, bekannte Schwachstellen werden daher nicht geprüft.", "Mode strictement local : rien n'est envoyé à d'autres serveurs. Le SBOM, le contrôle BSI TR-03183-2, l'analyse des licences et le Centre de preuves fonctionnent toujours. Les requêtes vers OSV.dev et GitHub sont désactivées, les vulnérabilités connues ne sont donc pas vérifiées.", "Modalità solo locale: nulla viene inviato ad altri server. SBOM, verifica BSI TR-03183-2, analisi delle licenze e Centro prove continuano a funzionare. Le richieste a OSV.dev e GitHub sono disattivate, quindi le vulnerabilità note non vengono controllate.", "Alleen-lokaalmodus: er wordt niets naar andere servers gestuurd. SBOM, BSI TR-03183-2-controle, licentieanalyse en Bewijscentrum blijven werken. Opvragingen bij OSV.dev en GitHub staan uit, dus bekende kwetsbaarheden worden niet gecontroleerd."],
    "Connected mode: your files stay in this browser. Package names, ecosystems and versions (including internal names, unless you list them under “Private packages”) go to api.osv.dev, and the CVE IDs found go to api.first.org. Switch to Strictly Local mode for zero external requests.": ["Modo conectado: tus archivos se quedan en este navegador. Los nombres, ecosistemas y versiones de los paquetes (también los internos, salvo los que apuntes en «Paquetes privados») se envían a api.osv.dev, y los identificadores CVE encontrados a api.first.org. Cambia al modo solo local para no hacer ninguna petición externa.", "Verbundener Modus: Ihre Dateien bleiben in diesem Browser. Paketnamen, Ökosysteme und Versionen (auch interne Namen, außer den unter „Private Pakete“ eingetragenen) gehen an api.osv.dev, die gefundenen CVE-Kennungen an api.first.org. Im Nur-Lokal-Modus gibt es keine externen Anfragen.", "Mode connecté : vos fichiers restent dans ce navigateur. Les noms, écosystèmes et versions des paquets (y compris les noms internes, sauf ceux indiqués dans « Paquets privés ») sont envoyés à api.osv.dev, et les identifiants CVE trouvés à api.first.org. Passez en mode strictement local pour n'envoyer aucune requête externe.", "Modalità connessa: i tuoi file restano in questo browser. Nomi, ecosistemi e versioni dei pacchetti (compresi i nomi interni, tranne quelli inseriti in «Pacchetti privati») vengono inviati ad api.osv.dev, e gli identificativi CVE trovati ad api.first.org. Passa alla modalità solo locale per non inviare alcuna richiesta esterna.", "Verbonden modus: uw bestanden blijven in deze browser. Pakketnamen, ecosystemen en versies (ook interne namen, behalve die onder ‘Privépakketten’) gaan naar api.osv.dev, en de gevonden CVE-nummers naar api.first.org. Schakel over naar Alleen-lokaal voor nul externe verzoeken."],
  };

  /* Patterns for strings that embed numbers */
  var P = [
    [/^Evidence Coverage: (.+)$/, ["Cobertura de evidencias: $1", "Nachweisabdeckung: $1", "Couverture des preuves : $1", "Copertura delle prove: $1", "Bewijsdekking: $1"]],
    [/^Critical\/High: (.+)$/, ["Crítico/Alto: $1", "Kritisch/Hoch: $1", "Critique/Élevé : $1", "Critico/Alto: $1", "Kritiek/Hoog: $1"]],
    [/^BSI TR-03183-2 Structural \(Auto\): (.+) \(CycloneDX 1\.6\)$/, ["BSI TR-03183-2 Estructural (Auto): $1 (CycloneDX 1.6)", "BSI TR-03183-2 Struktur (Auto): $1 (CycloneDX 1.6)", "BSI TR-03183-2 Structurel (Auto) : $1 (CycloneDX 1.6)", "BSI TR-03183-2 Strutturale (Auto): $1 (CycloneDX 1.6)", "BSI TR-03183-2 Structureel (Auto): $1 (CycloneDX 1.6)"]]
  ];

  function lang() { var s = document.getElementById("langSelect"); return (s && s.value) || document.documentElement.lang || "en"; }
  function lookup(src, i) {
    if (Object.hasOwn(D, src)) return D[src][i];
    for (var k = 0; k < P.length; k++) { var m = P[k][0].exec(src); if (m) return P[k][1][i].replace(/\$(\d)/g, function (_, n) { return m[n]; }); }
    return null;
  }

  /* /es/, /de/… arrive already translated: recover the English source once, so the selector can still change language. */
  var root = document.documentElement, pageLang = root.getAttribute ? root.getAttribute("data-page-lang") : null;
  var back = new Map();
  if (pageLang && Object.hasOwn(ORDER, pageLang)) Object.keys(D).forEach(function (en) { var v = D[en][ORDER[pageLang]]; if (!back.has(v)) back.set(v, en); });
  function original(text) { var s = text.trim(), en = back.get(s); return en === undefined ? text : text.replace(s, function () { return en; }); }

  function apply() {
    applyAttrs();
    var l = lang(), i = Object.hasOwn(ORDER, l) ? ORDER[l] : undefined;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { var p = n.parentNode; return p && (/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName) || p.closest('[translate="no"]')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    var n, batch = [];
    while ((n = w.nextNode())) batch.push(n);
    batch.forEach(function (node) {
      var v = node.nodeValue;
      if (node.__out !== undefined && v === node.__out) { /* our own output: keep original in __src */ }
      else { node.__src = original(v); node.__out = node.__src === v ? undefined : v; }
      var src = node.__src, trimmed = src.trim();
      if (trimmed.length < 2) return;
      var t = i === undefined ? null : lookup(trimmed, i);
      if (t) {
        var out = src.replace(trimmed, t);
        if (node.nodeValue !== out) node.nodeValue = out;
        node.__out = out;
      } else if (node.__out !== undefined) {
        node.nodeValue = node.__src; node.__out = undefined;
      }
    });
  }

  /* Tooltips and screen reader labels follow the same rule as text: remember the source, write the translation. */
  var ATTRS = ["title", "aria-label"];
  function applyAttrs() {
    var l = lang(), i = Object.hasOwn(ORDER, l) ? ORDER[l] : undefined;
    document.body.querySelectorAll("a[data-lang-href]").forEach(function (a) {
      if (!a.__enHref) a.__enHref = a.getAttribute("data-en-href") || a.getAttribute("href");
      var to = i === undefined ? a.__enHref : a.getAttribute("data-lang-href").replace("{lc}", l);
      if (a.getAttribute("href") !== to) a.setAttribute("href", to);
    });
    ATTRS.forEach(function (name) {
      document.body.querySelectorAll("[" + name + "]").forEach(function (el) {
        var mem = el.__i18nAttrs || (el.__i18nAttrs = {}), rec = mem[name], now = el.getAttribute(name);
        if (!rec || now !== rec.out) rec = mem[name] = { src: original(now), out: now };
        var out = (i !== undefined && lookup(rec.src.trim(), i)) || rec.src;
        if (out !== now) el.setAttribute(name, out);
        rec.out = out;
      });
    });
  }

  var timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(apply, 40); }
  function init() {
    apply();
    var sel = document.getElementById("langSelect");
    if (sel) sel.addEventListener("change", function () { setTimeout(apply, 0); });
    if (window.MutationObserver) new MutationObserver(schedule).observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
