/* CRAComply — supplementary translations for static UI text that has no data-i18n key.
   Maps the exact English source text -> [es, de, fr, it, nl] and swaps text nodes in place.
   Original English is remembered per node, so switching back to EN (or between languages) is lossless.
   Dynamic regulatory output (wizard action plan, diff banner fragments) is NOT covered yet — see DESIGN_NOTES.md. */
(function () {
  "use strict";
  var ORDER = { es: 0, de: 1, fr: 2, it: 3, nl: 4 };

  var D = {
    /* shell */
    "Workspace": ["Espacio de trabajo", "Arbeitsbereich", "Espace de travail", "Area di lavoro", "Werkruimte"],
    "Overview": ["Resumen", "Übersicht", "Aperçu", "Panoramica", "Overzicht"],
    "SBOM & CVE Scanner": ["Escáner SBOM y CVE", "SBOM- & CVE-Scanner", "Scanner SBOM et CVE", "Scanner SBOM e CVE", "SBOM- & CVE-scanner"],
    "Compliance Tools & KEV": ["Herramientas de cumplimiento y KEV", "Compliance-Tools & KEV", "Outils de conformité et KEV", "Strumenti di conformità e KEV", "Compliance-tools & KEV"],
    "Commercial": ["Comercial", "Kommerziell", "Commercial", "Commerciale", "Commercieel"],
    "Pro Kit (€39)": ["Kit Pro (39 €)", "Pro-Kit (39 €)", "Kit Pro (39 €)", "Kit Pro (39 €)", "Pro Kit (€39)"],
    "Export Local Data": ["Exportar datos locales", "Lokale Daten exportieren", "Exporter les données locales", "Esporta dati locali", "Lokale gegevens exporteren"],
    "Erase Local Data": ["Borrar datos locales", "Lokale Daten löschen", "Effacer les données locales", "Cancella dati locali", "Lokale gegevens wissen"],
    "Connected (OSV.dev)": ["Conectado (OSV.dev)", "Verbunden (OSV.dev)", "Connecté (OSV.dev)", "Connesso (OSV.dev)", "Verbonden (OSV.dev)"],
    "Strictly Local (Offline)": ["Solo local (sin conexión)", "Nur lokal (offline)", "Strictement local (hors ligne)", "Solo locale (offline)", "Alleen lokaal (offline)"],
    "Light": ["Claro", "Hell", "Clair", "Chiaro", "Licht"],
    "Dark": ["Oscuro", "Dunkel", "Sombre", "Scuro", "Donker"],

    /* scanner */
    "Cancel scan": ["Cancelar escaneo", "Scan abbrechen", "Annuler l'analyse", "Annulla scansione", "Scan annuleren"],
    "Copy": ["Copiar", "Kopieren", "Copier", "Copia", "Kopiëren"],
    "REMEDIATION COMMAND": ["COMANDO DE REMEDIACIÓN", "BEHEBUNGSBEFEHL", "COMMANDE DE CORRECTION", "COMANDO DI CORREZIONE", "HERSTELOPDRACHT"],
    "MANIFEST": ["MANIFIESTO", "MANIFEST", "MANIFESTE", "MANIFESTO", "MANIFEST"],
    "VEX Triage": ["Triaje VEX", "VEX-Triage", "Triage VEX", "Triage VEX", "VEX-triage"],
    "In Triage": ["En triaje", "In Prüfung", "En triage", "In triage", "In triage"],
    "Affected": ["Afectado", "Betroffen", "Affecté", "Interessato", "Getroffen"],
    "Not Affected": ["No afectado", "Nicht betroffen", "Non affecté", "Non interessato", "Niet getroffen"],
    "Fixed": ["Corregido", "Behoben", "Corrigé", "Corretto", "Opgelost"],
    "Local Scan History": ["Historial de escaneos local", "Lokaler Scan-Verlauf", "Historique local des analyses", "Cronologia scansioni locale", "Lokale scangeschiedenis"],
    "Clear History": ["Borrar historial", "Verlauf löschen", "Effacer l'historique", "Cancella cronologia", "Geschiedenis wissen"],
    "Annex VII File Pending": ["Falta Expediente Anexo VII", "Anhang-VII-Akte ausstehend", "Dossier Annexe VII en attente", "Fascicolo Allegato VII in sospeso", "Bijlage VII-dossier in behandeling"],
    "Annex V Declaration Pending": ["Falta Declaración Anexo V", "Anhang-V-Erklärung ausstehend", "Déclaration Annexe V en attente", "Dichiarazione Allegato V in sospeso", "Bijlage V-verklaring in behandeling"],

    /* workspace tabs */
    "CRA Readiness Wizard": ["Asistente de preparación CRA", "CRA-Bereitschafts-Assistent", "Assistant de préparation CRA", "Assistente di preparazione CRA", "CRA-gereedheidswizard"],
    "Evidence Center": ["Centro de evidencias", "Nachweis-Center", "Centre de preuves", "Centro prove", "Bewijscentrum"],
    "Boardroom Report": ["Informe para dirección", "Vorstandsbericht", "Rapport de direction", "Report per il board", "Bestuursrapport"],
    "SBOM Diff": ["Diferencias SBOM", "SBOM-Vergleich", "Comparaison SBOM", "Confronto SBOM", "SBOM-vergelijking"],
    "Annex I Checklist": ["Lista Anexo I", "Anhang-I-Checkliste", "Liste de contrôle Annexe I", "Checklist Allegato I", "Bijlage I-checklist"],

    /* wizard */
    "Guided EU CRA Readiness Wizard (Deterministic Rules — EUR-Lex 2024/2847)": ["Asistente guiado de preparación para la CRA de la UE (reglas deterministas — EUR-Lex 2024/2847)", "Geführter EU-CRA-Bereitschaftsassistent (deterministische Regeln — EUR-Lex 2024/2847)", "Assistant guidé de préparation au CRA de l'UE (règles déterministes — EUR-Lex 2024/2847)", "Assistente guidato di preparazione al CRA UE (regole deterministiche — EUR-Lex 2024/2847)", "Begeleide EU CRA-gereedheidswizard (deterministische regels — EUR-Lex 2024/2847)"],
    "Organization Type": ["Tipo de organización", "Organisationstyp", "Type d'organisation", "Tipo di organizzazione", "Type organisatie"],
    "Micro-enterprise (<10 staff)": ["Microempresa (<10 empleados)", "Kleinstunternehmen (<10 Beschäftigte)", "Microentreprise (<10 salariés)", "Microimpresa (<10 dipendenti)", "Micro-onderneming (<10 medewerkers)"],
    "SME (10–249 staff)": ["PYME (10–249 empleados)", "KMU (10–249 Beschäftigte)", "PME (10–249 salariés)", "PMI (10–249 dipendenti)", "MKB (10–249 medewerkers)"],
    "Large Enterprise (250+)": ["Gran empresa (250+)", "Großunternehmen (250+)", "Grande entreprise (250+)", "Grande impresa (250+)", "Grote onderneming (250+)"],
    "Indie / Solo Maker": ["Desarrollador independiente", "Indie / Einzelentwickler", "Indépendant / créateur solo", "Indie / sviluppatore singolo", "Indie / solo-maker"],
    "Primary Country": ["País principal", "Hauptland", "Pays principal", "Paese principale", "Hoofdland"],
    "Product Category": ["Categoría de producto", "Produktkategorie", "Catégorie de produit", "Categoria di prodotto", "Productcategorie"],
    "Default (General software)": ["Por defecto (software general)", "Standard (allgemeine Software)", "Par défaut (logiciel général)", "Predefinita (software generale)", "Standaard (algemene software)"],
    "Important Class I (Annex III)": ["Importante Clase I (Anexo III)", "Wichtig Klasse I (Anhang III)", "Important classe I (Annexe III)", "Importante Classe I (Allegato III)", "Belangrijk klasse I (Bijlage III)"],
    "Important Class II (Annex III)": ["Importante Clase II (Anexo III)", "Wichtig Klasse II (Anhang III)", "Important classe II (Annexe III)", "Importante Classe II (Allegato III)", "Belangrijk klasse II (Bijlage III)"],
    "Critical (Annex IV)": ["Crítico (Anexo IV)", "Kritisch (Anhang IV)", "Critique (Annexe IV)", "Critico (Allegato IV)", "Kritiek (Bijlage IV)"],
    "Distribution Model": ["Modelo de distribución", "Vertriebsmodell", "Modèle de distribution", "Modello di distribuzione", "Distributiemodel"],
    "Commercial (Paid / Freemium / Monetized)": ["Comercial (de pago / freemium / monetizado)", "Kommerziell (kostenpflichtig / Freemium / monetarisiert)", "Commercial (payant / freemium / monétisé)", "Commerciale (a pagamento / freemium / monetizzato)", "Commercieel (betaald / freemium / gemonetiseerd)"],
    "B2B / OEM Component": ["Componente B2B / OEM", "B2B-/OEM-Komponente", "Composant B2B / OEM", "Componente B2B / OEM", "B2B-/OEM-component"],
    "Pure Non-Commercial Open Source": ["Código abierto puramente no comercial", "Rein nichtkommerzielle Open Source", "Open source purement non commercial", "Open source puramente non commerciale", "Puur niet-commerciële open source"],
    "Placed on EU Market?": ["¿Comercializado en el mercado de la UE?", "Auf dem EU-Markt bereitgestellt?", "Mis sur le marché de l'UE ?", "Immesso sul mercato UE?", "Op de EU-markt gebracht?"],
    "Yes (EU customers / distribution)": ["Sí (clientes / distribución en la UE)", "Ja (EU-Kunden / Vertrieb)", "Oui (clients / distribution dans l'UE)", "Sì (clienti / distribuzione UE)", "Ja (EU-klanten / distributie)"],
    "No (Outside EU only)": ["No (solo fuera de la UE)", "Nein (nur außerhalb der EU)", "Non (hors UE uniquement)", "No (solo fuori dall'UE)", "Nee (alleen buiten de EU)"],
    "Expected Lifetime (Years)": ["Vida útil esperada (años)", "Erwartete Lebensdauer (Jahre)", "Durée de vie prévue (années)", "Vita utile prevista (anni)", "Verwachte levensduur (jaren)"],
    "Planned Support Period (Years)": ["Periodo de soporte previsto (años)", "Geplanter Support-Zeitraum (Jahre)", "Période de support prévue (années)", "Periodo di supporto previsto (anni)", "Geplande ondersteuningsperiode (jaren)"],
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
    "Save Product Metadata": ["Guardar metadatos del producto", "Produktmetadaten speichern", "Enregistrer les métadonnées du produit", "Salva metadati del prodotto", "Productmetadata opslaan"],
    "Pending": ["Pendiente", "Offen", "En attente", "In sospeso", "Open"],
    "In Progress": ["En curso", "In Arbeit", "En cours", "In corso", "Bezig"],
    "Complete": ["Completado", "Abgeschlossen", "Terminé", "Completato", "Voltooid"],
    "Art. 14 — 24h ENISA Reporting Playbook": ["Art. 14 — Guía de notificación a ENISA en 24 h", "Art. 14 — ENISA-24-h-Meldeleitfaden", "Art. 14 — Guide de notification ENISA sous 24 h", "Art. 14 — Procedura di notifica ENISA entro 24 h", "Art. 14 — ENISA 24-uursmeldingsdraaiboek"],
    "Annex I.II — Machine-Readable SBOM (CycloneDX 1.6)": ["Anexo I.II — SBOM legible por máquina (CycloneDX 1.6)", "Anhang I.II — Maschinenlesbare SBOM (CycloneDX 1.6)", "Annexe I.II — SBOM lisible par machine (CycloneDX 1.6)", "Allegato I.II — SBOM leggibile da macchina (CycloneDX 1.6)", "Bijlage I.II — Machineleesbare SBOM (CycloneDX 1.6)"],
    "Annex I.I — Cybersecurity Risk Assessment Matrix": ["Anexo I.I — Matriz de evaluación de riesgos de ciberseguridad", "Anhang I.I — Cybersicherheits-Risikobewertungsmatrix", "Annexe I.I — Matrice d'évaluation des risques de cybersécurité", "Allegato I.I — Matrice di valutazione del rischio di cibersicurezza", "Bijlage I.I — Cyberbeveiligingsrisicomatrix"],
    "Art. 13(8) — Support Period Declaration (>=5 yrs)": ["Art. 13(8) — Declaración del periodo de soporte (≥5 años)", "Art. 13(8) — Erklärung zum Support-Zeitraum (≥5 Jahre)", "Art. 13(8) — Déclaration de la période de support (≥5 ans)", "Art. 13(8) — Dichiarazione del periodo di supporto (≥5 anni)", "Art. 13(8) — Verklaring ondersteuningsperiode (≥5 jaar)"],
    "Annex I.II(5) — Vulnerability Disclosure (SECURITY.md)": ["Anexo I.II(5) — Divulgación de vulnerabilidades (SECURITY.md)", "Anhang I.II(5) — Offenlegung von Schwachstellen (SECURITY.md)", "Annexe I.II(5) — Divulgation des vulnérabilités (SECURITY.md)", "Allegato I.II(5) — Divulgazione delle vulnerabilità (SECURITY.md)", "Bijlage I.II(5) — Openbaarmaking van kwetsbaarheden (SECURITY.md)"],
    "Annex VII — Technical Documentation File (10-yr retention)": ["Anexo VII — Expediente de documentación técnica (conservación 10 años)", "Anhang VII — Technische Dokumentation (10 Jahre Aufbewahrung)", "Annexe VII — Dossier de documentation technique (conservation 10 ans)", "Allegato VII — Fascicolo di documentazione tecnica (conservazione 10 anni)", "Bijlage VII — Technisch dossier (10 jaar bewaring)"],
    "Annex V — EU Declaration of Conformity & CE Mark": ["Anexo V — Declaración UE de conformidad y marcado CE", "Anhang V — EU-Konformitätserklärung & CE-Kennzeichnung", "Annexe V — Déclaration UE de conformité et marquage CE", "Allegato V — Dichiarazione UE di conformità e marcatura CE", "Bijlage V — EU-conformiteitsverklaring & CE-markering"],

    /* boardroom report */
    "Boardroom-Ready EU CRA Readiness Report Generator": ["Generador de informes de preparación CRA de la UE para la dirección", "Vorstandstauglicher EU-CRA-Bereitschaftsbericht-Generator", "Générateur de rapport de préparation CRA UE pour la direction", "Generatore di report di preparazione CRA UE per il board", "Bestuursklare EU CRA-gereedheidsrapportgenerator"],
    "Combines your active Evidence Center product, latest SBOM/OSV/KEV scan, and official EUR-Lex 2024/2847 legal milestones into a clean print/PDF executive report. Your logo stays 100% in your browser.": ["Combina el producto activo del Centro de evidencias, el último escaneo SBOM/OSV/KEV y los hitos legales oficiales de EUR-Lex 2024/2847 en un informe ejecutivo limpio para imprimir o PDF. Tu logotipo nunca sale de tu navegador.", "Kombiniert das aktive Produkt im Nachweis-Center, den letzten SBOM/OSV/KEV-Scan und die offiziellen rechtlichen Meilensteine aus EUR-Lex 2024/2847 zu einem übersichtlichen Druck-/PDF-Bericht. Ihr Logo verlässt Ihren Browser nie.", "Combine le produit actif du Centre de preuves, la dernière analyse SBOM/OSV/KEV et les jalons juridiques officiels d'EUR-Lex 2024/2847 dans un rapport exécutif propre (impression/PDF). Votre logo ne quitte jamais votre navigateur.", "Combina il prodotto attivo del Centro prove, l'ultima scansione SBOM/OSV/KEV e le scadenze legali ufficiali di EUR-Lex 2024/2847 in un report esecutivo pulito (stampa/PDF). Il tuo logo non lascia mai il browser.", "Combineert het actieve product uit het Bewijscentrum, de laatste SBOM/OSV/KEV-scan en de officiële juridische mijlpalen van EUR-Lex 2024/2847 tot een nette afdruk-/pdf-rapportage. Uw logo blijft volledig in uw browser."],
    "Optional Company Logo (Local PNG/SVG)": ["Logotipo de empresa opcional (PNG/SVG local)", "Optionales Firmenlogo (lokal, PNG/SVG)", "Logo d'entreprise facultatif (PNG/SVG local)", "Logo aziendale facoltativo (PNG/SVG locale)", "Optioneel bedrijfslogo (lokaal PNG/SVG)"],
    "Generate Boardroom PDF / Print Report": ["Generar PDF / informe imprimible para dirección", "Vorstands-PDF / Druckbericht erstellen", "Générer le PDF / rapport imprimable pour la direction", "Genera PDF / report stampabile per il board", "Bestuurs-PDF / afdrukrapport genereren"],

    /* SBOM diff */
    "Previous Release Manifest / SBOM (Baseline)": ["Manifiesto / SBOM de la versión anterior (base)", "Manifest / SBOM der vorherigen Version (Basis)", "Manifeste / SBOM de la version précédente (référence)", "Manifest / SBOM della versione precedente (base)", "Manifest / SBOM vorige release (basis)"],
    "New Release Manifest / SBOM (Target)": ["Manifiesto / SBOM de la nueva versión (objetivo)", "Manifest / SBOM der neuen Version (Ziel)", "Manifeste / SBOM de la nouvelle version (cible)", "Manifest / SBOM della nuova versione (target)", "Manifest / SBOM nieuwe release (doel)"],
    "Compare Releases": ["Comparar versiones", "Releases vergleichen", "Comparer les versions", "Confronta le release", "Releases vergelijken"],
    "Select two manifests or CycloneDX SBOMs to compute Added, Removed, and Upgraded dependencies for your CRA Annex VII release changelog.": ["Selecciona dos manifiestos o SBOM CycloneDX para calcular las dependencias añadidas, eliminadas y actualizadas para el registro de cambios del Anexo VII de la CRA.", "Wählen Sie zwei Manifeste oder CycloneDX-SBOMs, um hinzugefügte, entfernte und aktualisierte Abhängigkeiten für Ihr CRA-Anhang-VII-Änderungsprotokoll zu berechnen.", "Sélectionnez deux manifestes ou SBOM CycloneDX pour calculer les dépendances ajoutées, supprimées et mises à jour pour le journal des modifications de l'Annexe VII du CRA.", "Seleziona due manifest o SBOM CycloneDX per calcolare le dipendenze aggiunte, rimosse e aggiornate per il changelog dell'Allegato VII del CRA.", "Selecteer twee manifests of CycloneDX-SBOM's om toegevoegde, verwijderde en geüpgradede afhankelijkheden te berekenen voor uw CRA Bijlage VII-wijzigingslogboek."],

    /* Annex I checklist */
    "EU CRA Annex I Readiness Self-Audit (Auto-Saved)": ["Autoauditoría de preparación Anexo I de la CRA (autoguardado)", "EU-CRA Anhang I Bereitschafts-Selbstaudit (automatisch gespeichert)", "Auto-audit de préparation Annexe I du CRA (enregistrement auto)", "Autoaudit di preparazione Allegato I CRA (salvataggio automatico)", "EU CRA Bijlage I-gereedheidszelfaudit (automatisch opgeslagen)"],
    "No known exploitable vulnerabilities at release (Annex I.1)": ["Sin vulnerabilidades explotables conocidas en el lanzamiento (Anexo I.1)", "Keine bekannten ausnutzbaren Schwachstellen bei Release (Anhang I.1)", "Aucune vulnérabilité exploitable connue à la publication (Annexe I.1)", "Nessuna vulnerabilità sfruttabile nota al rilascio (Allegato I.1)", "Geen bekende uitbuitbare kwetsbaarheden bij release (Bijlage I.1)"],
    "Secure-by-default configuration & no default passwords (Annex I.2b)": ["Configuración segura por defecto y sin contraseñas por defecto (Anexo I.2b)", "Sichere Standardkonfiguration & keine Standardpasswörter (Anhang I.2b)", "Configuration sécurisée par défaut et aucun mot de passe par défaut (Annexe I.2b)", "Configurazione sicura per impostazione predefinita e nessuna password predefinita (Allegato I.2b)", "Veilige standaardconfiguratie & geen standaardwachtwoorden (Bijlage I.2b)"],
    "Encryption of data in transit (TLS 1.3) & at rest (Annex I.2e)": ["Cifrado de datos en tránsito (TLS 1.3) y en reposo (Anexo I.2e)", "Verschlüsselung von Daten bei Übertragung (TLS 1.3) & Speicherung (Anhang I.2e)", "Chiffrement des données en transit (TLS 1.3) et au repos (Annexe I.2e)", "Cifratura dei dati in transito (TLS 1.3) e a riposo (Allegato I.2e)", "Versleuteling van data tijdens transport (TLS 1.3) & opslag (Bijlage I.2e)"],
    "Automated free security updates mechanism (Annex I.2k)": ["Mecanismo de actualizaciones de seguridad automáticas y gratuitas (Anexo I.2k)", "Automatischer kostenloser Sicherheitsupdate-Mechanismus (Anhang I.2k)", "Mécanisme de mises à jour de sécurité automatiques et gratuites (Annexe I.2k)", "Meccanismo di aggiornamenti di sicurezza automatici e gratuiti (Allegato I.2k)", "Geautomatiseerd gratis beveiligingsupdatemechanisme (Bijlage I.2k)"],
    "Machine-readable CycloneDX/SPDX SBOM archived per release (Annex I.II.1)": ["SBOM CycloneDX/SPDX legible por máquina archivada por versión (Anexo I.II.1)", "Maschinenlesbare CycloneDX/SPDX-SBOM pro Release archiviert (Anhang I.II.1)", "SBOM CycloneDX/SPDX lisible par machine archivée à chaque version (Annexe I.II.1)", "SBOM CycloneDX/SPDX leggibile da macchina archiviata per ogni release (Allegato I.II.1)", "Machineleesbare CycloneDX/SPDX-SBOM per release gearchiveerd (Bijlage I.II.1)"],
    "Public Coordinated Vulnerability Disclosure policy SECURITY.md (Annex I.II.5)": ["Política pública de divulgación coordinada de vulnerabilidades SECURITY.md (Anexo I.II.5)", "Öffentliche Richtlinie zur koordinierten Offenlegung SECURITY.md (Anhang I.II.5)", "Politique publique de divulgation coordonnée des vulnérabilités SECURITY.md (Annexe I.II.5)", "Policy pubblica di divulgazione coordinata delle vulnerabilità SECURITY.md (Allegato I.II.5)", "Openbaar beleid voor gecoördineerde kwetsbaarheidsmelding SECURITY.md (Bijlage I.II.5)"],
    "Minimum 5-year security support period declared (Art. 13.8)": ["Periodo mínimo de soporte de seguridad de 5 años declarado (Art. 13.8)", "Mindestens 5 Jahre Sicherheits-Support erklärt (Art. 13.8)", "Période minimale de support de sécurité de 5 ans déclarée (Art. 13.8)", "Periodo minimo di supporto di sicurezza di 5 anni dichiarato (Art. 13.8)", "Minimale beveiligingsondersteuning van 5 jaar verklaard (Art. 13.8)"],
    "ENISA Single Reporting Platform 24h Art. 14 procedure ready (Art. 14)": ["Procedimiento de 24 h de la plataforma única de notificación de ENISA listo (Art. 14)", "24-h-Verfahren der zentralen ENISA-Meldeplattform bereit (Art. 14)", "Procédure de 24 h de la plateforme unique de notification ENISA prête (Art. 14)", "Procedura di 24 h della piattaforma unica di segnalazione ENISA pronta (Art. 14)", "24-uursprocedure van het ENISA-meldplatform gereed (Art. 14)"],
    "Cybersecurity Risk Assessment Matrix documented (Annex VII.3)": ["Matriz de evaluación de riesgos de ciberseguridad documentada (Anexo VII.3)", "Cybersicherheits-Risikobewertungsmatrix dokumentiert (Anhang VII.3)", "Matrice d'évaluation des risques de cybersécurité documentée (Annexe VII.3)", "Matrice di valutazione del rischio di cibersicurezza documentata (Allegato VII.3)", "Cyberbeveiligingsrisicomatrix gedocumenteerd (Bijlage VII.3)"],
    "EU Declaration of Conformity (Annex V) prepared for CE mark (Art. 28)": ["Declaración UE de conformidad (Anexo V) preparada para el marcado CE (Art. 28)", "EU-Konformitätserklärung (Anhang V) für CE-Kennzeichnung vorbereitet (Art. 28)", "Déclaration UE de conformité (Annexe V) préparée pour le marquage CE (Art. 28)", "Dichiarazione UE di conformità (Allegato V) preparata per la marcatura CE (Art. 28)", "EU-conformiteitsverklaring (Bijlage V) voorbereid voor CE-markering (Art. 28)"],

    /* pricing */
    "Download Free 1-Page Sample (Annex VII Excerpt)": ["Descargar muestra gratuita de 1 página (extracto Anexo VII)", "Kostenloses 1-Seiten-Muster herunterladen (Auszug Anhang VII)", "Télécharger l'échantillon gratuit d'1 page (extrait Annexe VII)", "Scarica l'esempio gratuito di 1 pagina (estratto Allegato VII)", "Gratis voorbeeld van 1 pagina downloaden (uittreksel Bijlage VII)"],
    "Free vs. Pro Kit comparison": ["Comparativa: Gratis vs. Kit Pro", "Vergleich: Kostenlos vs. Pro-Kit", "Comparatif : Gratuit vs Kit Pro", "Confronto: Gratuito vs Kit Pro", "Vergelijking: Gratis vs. Pro Kit"],
    "Everything in the web scanner stays free forever. The €39 Pro Kit adds the offline workstation, editable compliance files, and CI/CD automation.": ["Todo el escáner web seguirá siendo gratuito para siempre. El Kit Pro de 39 € añade el generador sin conexión, archivos editables de cumplimiento y automatización CI/CD.", "Alles im Web-Scanner bleibt dauerhaft kostenlos. Das Pro-Kit (39 €) ergänzt die Offline-Workstation, bearbeitbare Compliance-Dateien und CI/CD-Automatisierung.", "Tout le scanner web reste gratuit à vie. Le Kit Pro à 39 € ajoute le poste hors ligne, les fichiers de conformité éditables et l'automatisation CI/CD.", "Tutto lo scanner web rimane gratuito per sempre. Il Kit Pro da 39 € aggiunge la postazione offline, i file di conformità modificabili e l'automazione CI/CD.", "Alles in de webscanner blijft voor altijd gratis. De Pro Kit (€39) voegt de offline werkplek, bewerkbare compliance-bestanden en CI/CD-automatisering toe."],
    "Capability": ["Capacidad", "Funktion", "Fonctionnalité", "Funzionalità", "Functie"],
    "Free Web Scanner": ["Escáner web gratuito", "Kostenloser Web-Scanner", "Scanner web gratuit", "Scanner web gratuito", "Gratis webscanner"],
    "10-ecosystem SBOM (CycloneDX 1.6) & OSV/KEV scan": ["SBOM en 10 ecosistemas (CycloneDX 1.6) y escaneo OSV/KEV", "SBOM für 10 Ökosysteme (CycloneDX 1.6) & OSV/KEV-Scan", "SBOM 10 écosystèmes (CycloneDX 1.6) et analyse OSV/KEV", "SBOM su 10 ecosistemi (CycloneDX 1.6) e scansione OSV/KEV", "SBOM voor 10 ecosystemen (CycloneDX 1.6) & OSV/KEV-scan"],
    "Daily Art. 14 KEV Tracker, Wizard, Classifier & Checklist": ["Monitor KEV Art. 14 diario, asistente, clasificador y lista", "Täglicher Art.-14-KEV-Tracker, Assistent, Klassifizierer & Checkliste", "Suivi KEV Art. 14 quotidien, assistant, classificateur et liste", "Tracker KEV Art. 14 giornaliero, assistente, classificatore e checklist", "Dagelijkse Art. 14 KEV-tracker, wizard, classificator & checklist"],
    "Browser-only Evidence Center & Boardroom PDF": ["Centro de evidencias en navegador e informe PDF para dirección", "Browser-Nachweis-Center & Vorstands-PDF", "Centre de preuves dans le navigateur et PDF de direction", "Centro prove nel browser e PDF per il board", "Browser-bewijscentrum & bestuurs-PDF"],
    "Standalone Offline HTML Workstation (file://, 6 languages)": ["Aplicación HTML offline independiente (file://, 6 idiomas)", "Eigenständige Offline-HTML-Workstation (file://, 6 Sprachen)", "Poste HTML hors ligne autonome (file://, 6 langues)", "Postazione HTML offline autonoma (file://, 6 lingue)", "Zelfstandige offline HTML-werkplek (file://, 6 talen)"],
    "Editable Word (.docx) Annex VII & Annex V Declaration": ["Anexo VII y Declaración Anexo V editables en Word (.docx)", "Bearbeitbare Word-Dateien (.docx) für Anhang VII & Anhang V", "Annexe VII et déclaration Annexe V éditables en Word (.docx)", "Allegato VII e Dichiarazione Allegato V modificabili in Word (.docx)", "Bewerkbare Word-bestanden (.docx) voor Bijlage VII & Bijlage V"],
    "4-Sheet Excel (.xlsx) Compliance Tracker (6 languages)": ["Registro de cumplimiento en Excel (.xlsx) de 4 hojas (6 idiomas)", "Excel-Compliance-Tracker (.xlsx) mit 4 Blättern (6 Sprachen)", "Suivi de conformité Excel (.xlsx) à 4 onglets (6 langues)", "Tracker di conformità Excel (.xlsx) a 4 fogli (6 lingue)", "Excel-compliancetracker (.xlsx) met 4 tabbladen (6 talen)"],
    "Art. 14 ENISA Playbook, Risk Matrix CSV & Supplier Questionnaire": ["Guía Art. 14 ENISA, matriz de riesgos CSV y cuestionario a proveedores", "Art.-14-ENISA-Leitfaden, Risikomatrix-CSV & Lieferantenfragebogen", "Guide Art. 14 ENISA, matrice de risques CSV et questionnaire fournisseurs", "Procedura Art. 14 ENISA, matrice rischi CSV e questionario fornitori", "Art. 14 ENISA-draaiboek, risicomatrix-CSV & leveranciersvragenlijst"],
    "Zero-Dep Python CLI + GitHub Action CI KEV Gate": ["CLI Python sin dependencias + GitHub Action con bloqueo KEV en CI", "Abhängigkeitsfreie Python-CLI + GitHub Action CI-KEV-Gate", "CLI Python sans dépendance + GitHub Action (blocage KEV en CI)", "CLI Python senza dipendenze + GitHub Action CI KEV Gate", "Afhankelijkheidsvrije Python-CLI + GitHub Action CI KEV-gate"],
    "License & billing": ["Licencia y pago", "Lizenz & Abrechnung", "Licence et facturation", "Licenza e pagamento", "Licentie & betaling"],
    "Included": ["Incluido", "Enthalten", "Inclus", "Incluso", "Inbegrepen"],
    "Preview only": ["Solo vista previa", "Nur Vorschau", "Aperçu uniquement", "Solo anteprima", "Alleen voorbeeld"],
    "Full bundle": ["Paquete completo", "Komplettpaket", "Pack complet", "Pacchetto completo", "Volledig pakket"],
    "Browser · Free web tier": ["Navegador · Nivel web gratuito", "Browser · Kostenlose Web-Stufe", "Navigateur · Niveau web gratuit", "Browser · Piano web gratuito", "Browser · Gratis webniveau"],
    "€39 one-time · Company-wide": ["39 € pago único · Toda la empresa", "39 € einmalig · Unternehmensweit", "39 € paiement unique · Toute l'entreprise", "39 € una tantum · Aziendale", "€39 eenmalig · Bedrijfsbreed"],

    /* privacy banners */
    "Connected Mode sends only public package names, ecosystems & versions to api.osv.dev (and fetches public manifests when scanning a GitHub repo). Full lockfiles never leave your browser; switch to Strictly Local Mode for 0 external requests.": ["El modo conectado solo envía nombres, ecosistemas y versiones de paquetes públicos a api.osv.dev (y obtiene manifiestos públicos si escaneas un repositorio de GitHub). Los archivos completos nunca salen de tu navegador; cambia a modo solo local para 0 peticiones externas.", "Der Verbundene Modus sendet nur öffentliche Paketnamen, Ökosysteme & Versionen an api.osv.dev (und lädt öffentliche Manifeste bei GitHub-Repo-Scans). Vollständige Lockfiles verlassen nie Ihren Browser; wechseln Sie für 0 externe Anfragen in den Nur-Lokal-Modus.", "Le mode connecté envoie uniquement les noms, écosystèmes et versions des paquets publics à api.osv.dev (et lit les manifestes publics lors d'une analyse GitHub). Vos lockfiles complets ne quittent jamais votre navigateur ; passez en mode strictement local pour 0 requête externe.", "La modalità connessa invia solo nomi, ecosistemi e versioni dei pacchetti pubblici ad api.osv.dev (e recupera manifest pubblici se analizzi un repo GitHub). I lockfile completi non lasciano mai il browser; passa a Solo locale per 0 richieste esterne.", "De verbonden modus stuurt alleen openbare pakketnamen, ecosystemen en versies naar api.osv.dev (en haalt openbare manifests op bij een GitHub-scan). Volledige lockfiles verlaten nooit uw browser; schakel naar Alleen-lokaal voor 0 externe verzoeken."],
    "Strictly Local Mode ACTIVE: 0 external network requests. SBOM CycloneDX 1.6, BSI TR-03183-2 check, License analysis, Diff, Wizard, Evidence Center & Reports run 100% offline. OSV.dev & GitHub lookups are blocked.": ["Modo solo local ACTIVO: 0 peticiones de red externas. SBOM CycloneDX 1.6, comprobación BSI TR-03183-2, análisis de licencias, Diff, asistente, Centro de evidencias e informes se ejecutan 100 % sin conexión. Las consultas a OSV.dev y GitHub están bloqueadas.", "Nur-Lokal-Modus AKTIV: 0 externe Netzwerkanfragen. SBOM CycloneDX 1.6, BSI-TR-03183-2-Prüfung, Lizenzanalyse, Diff, Assistent, Nachweis-Center & Berichte laufen 100 % offline. OSV.dev- & GitHub-Abfragen sind blockiert.", "Mode strictement local ACTIF : 0 requête réseau externe. SBOM CycloneDX 1.6, contrôle BSI TR-03183-2, analyse de licences, Diff, assistant, Centre de preuves et rapports fonctionnent 100 % hors ligne. Les appels OSV.dev et GitHub sont bloqués.", "Modalità solo locale ATTIVA: 0 richieste di rete esterne. SBOM CycloneDX 1.6, verifica BSI TR-03183-2, analisi licenze, Diff, assistente, Centro prove e report funzionano 100% offline. Le chiamate a OSV.dev e GitHub sono bloccate.", "Alleen-lokaalmodus ACTIEF: 0 externe netwerkverzoeken. SBOM CycloneDX 1.6, BSI TR-03183-2-controle, licentieanalyse, Diff, wizard, Bewijscentrum & rapporten draaien 100% offline. OSV.dev- & GitHub-aanvragen zijn geblokkeerd."],
    "Connected Mode ACTIVE: Lockfiles stay 100% in your browser; only public package names & versions are sent to api.osv.dev for CVE lookup. Switch to Strictly Local Mode anytime for zero external requests.": ["Modo conectado ACTIVO: los archivos de bloqueo permanecen 100 % en tu navegador; solo se envían nombres y versiones de paquetes públicos a api.osv.dev para consultar CVEs. Cambia al modo solo local en cualquier momento para cero peticiones externas.", "Verbundener Modus AKTIV: Lockfiles bleiben zu 100 % im Browser; nur öffentliche Paketnamen und -versionen werden zur CVE-Abfrage an api.osv.dev gesendet. Wechseln Sie jederzeit in den Nur-Lokal-Modus für null externe Anfragen.", "Mode connecté ACTIF : les fichiers de verrouillage restent à 100 % dans votre navigateur ; seuls les noms et versions de paquets publics sont envoyés à api.osv.dev pour la recherche CVE. Passez en mode strictement local à tout moment pour zéro requête externe.", "Modalità connessa ATTIVA: i lockfile restano al 100% nel browser; solo nomi e versioni dei pacchetti pubblici vengono inviati ad api.osv.dev per la verifica CVE. Passa alla modalità solo locale in qualsiasi momento per zero richieste esterne.", "Verbonden modus ACTIEF: lockfiles blijven 100% in uw browser; alleen openbare pakketnamen en -versies worden naar api.osv.dev gestuurd voor CVE-controle. Schakel op elk moment over naar alleen-lokaal voor nul externe verzoeken."]
  };

  /* Patterns for strings that embed numbers */
  var P = [
    [/^Evidence Coverage: (.+)$/, ["Cobertura de evidencias: $1", "Nachweisabdeckung: $1", "Couverture des preuves : $1", "Copertura delle prove: $1", "Bewijsdekking: $1"]],
    [/^Critical\/High: (.+)$/, ["Crítico/Alto: $1", "Kritisch/Hoch: $1", "Critique/Élevé : $1", "Critico/Alto: $1", "Kritiek/Hoog: $1"]],
    [/^BSI TR-03183-2 Structural \(Auto\): (.+) \(CycloneDX 1\.6\)$/, ["BSI TR-03183-2 Estructural (Auto): $1 (CycloneDX 1.6)", "BSI TR-03183-2 Struktur (Auto): $1 (CycloneDX 1.6)", "BSI TR-03183-2 Structurel (Auto) : $1 (CycloneDX 1.6)", "BSI TR-03183-2 Strutturale (Auto): $1 (CycloneDX 1.6)", "BSI TR-03183-2 Structureel (Auto): $1 (CycloneDX 1.6)"]]
  ];

  function lang() { var s = document.getElementById("langSelect"); return (s && s.value) || document.documentElement.lang || "en"; }
  function lookup(src, i) {
    var e = D[src]; if (e) return e[i];
    for (var k = 0; k < P.length; k++) { var m = P[k][0].exec(src); if (m) return P[k][1][i].replace(/\$(\d)/g, function (_, n) { return m[n]; }); }
    return null;
  }

  function apply() {
    var l = lang(), i = ORDER[l];
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { var p = n.parentNode; return p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    var n, batch = [];
    while ((n = w.nextNode())) batch.push(n);
    batch.forEach(function (node) {
      var v = node.nodeValue;
      if (node.__out !== undefined && v === node.__out) { /* our own output: keep original in __src */ }
      else { node.__src = v; node.__out = undefined; }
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

  var timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(apply, 40); }
  function init() {
    apply();
    var sel = document.getElementById("langSelect");
    if (sel) sel.addEventListener("change", function () { setTimeout(apply, 80); });
    if (window.MutationObserver) new MutationObserver(schedule).observe(document.body, { childList: true, characterData: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
