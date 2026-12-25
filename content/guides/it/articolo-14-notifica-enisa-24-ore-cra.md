---
slug: articolo-14-notifica-enisa-24-ore-cra
order: 4
group: article-14
title: Articolo 14 del CRA: come notificare entro 24 ore, 72 ore e 14 giorni
description: Quando parte il termine, che cosa contiene ogni notifica, dove si invia e che cosa dire ai tuoi utenti.
updated: 2026-12-24
---
L'articolo 14 è la parte del Cyber Resilience Act che si applica già. Dall'11 settembre 2026 il fabbricante deve notificare due cose: una vulnerabilità del suo prodotto attivamente sfruttata e un incidente grave che incide sulla sicurezza del prodotto.

Vale anche per i prodotti venduti prima dell'11 dicembre 2027. Le versioni vecchie ancora in uso restano soggette alla notifica, anche se il resto del regolamento non si applica a loro (articolo 69, paragrafo 3).

## Che cosa va notificato {#cosa}

**Una vulnerabilità attivamente sfruttata** è quella per cui ci sono prove affidabili che un malintenzionato l'ha usata in un sistema senza permesso. Un CVE pubblicato non basta, e nemmeno una prova di concetto. Un punteggio CVSS alto non fa partire il termine.

**Un incidente grave** incide, o può incidere, sulla capacità del prodotto di proteggere dati o funzioni sensibili o importanti. Lo è anche un incidente che ha portato, o può portare, all'esecuzione di codice malevolo nel prodotto o nei sistemi dei suoi utenti. Due esempi tipici sono un server di compilazione compromesso e una chiave di firma rubata. Nello strumento gratuito, scegli «Incidente grave» nel [calcolatore dell'articolo 14](/?lang=it#kev-tracker): «È un incidente grave?» esamina i due casi.

Se un componente che distribuisci compare nel catalogo CISA delle vulnerabilità sfruttate, indaga il giorno stesso. Devi ancora stabilire se il tuo prodotto contiene la versione colpita e se la vulnerabilità vi si può sfruttare.

Gli orientamenti della Commissione di novembre 2026 risolvono il dubbio più comune. La notifica non è obbligatoria quando la vulnerabilità non si può sfruttare nel tuo prodotto, per esempio perché il codice vulnerabile non viene mai raggiunto, né quando non è stata sfruttata nel tuo prodotto. Devi comunque gestirla e avvisare chi mantiene il componente, a meno che non lo sappia già. Lo [strumento gratuito](/?lang=it#kev-tracker) ti fa queste domande una alla volta in «Devi notificare?».

Altri due punti degli stessi orientamenti:

- Se prima dell'11 settembre 2026 sapevi già che una vulnerabilità veniva sfruttata, non devi notificarla dopo. Se vieni a sapere dello sfruttamento dopo quella data, devi farlo, anche se la vulnerabilità è vecchia.
- L'obbligo riguarda anche i prodotti venduti prima di dicembre 2027 e continua dopo la fine del periodo di assistenza.

## I tre termini {#termini}

| Passo | Vulnerabilità sfruttata | Incidente grave |
|---|---|---|
| Preallarme | 24 ore da quando ne vieni a conoscenza | 24 ore da quando ne vieni a conoscenza |
| Notifica | 72 ore da quando ne vieni a conoscenza | 72 ore da quando ne vieni a conoscenza |
| Relazione finale | 14 giorni da quando è disponibile una correzione o un'attenuazione | Un mese dalla notifica delle 72 ore |

I primi due termini partono dallo stesso momento: quando ne vieni a conoscenza. Secondo gli orientamenti della Commissione, accade quando, dopo una prima valutazione immediata, hai un grado ragionevole di certezza che una vulnerabilità del tuo prodotto venga sfruttata o che un incidente grave lo abbia compromesso. Lasciare un sospetto senza verifica non ritarda l'inizio. Sono ore, non ore lavorative: ciò che scopri il venerdì sera scade il sabato sera. I 14 giorni non partono dalla scoperta, ma dal giorno in cui è disponibile una misura correttiva o di attenuazione.

## Che cosa contiene ogni notifica {#contenuto}

1. **Preallarme.** Il portale richiede un titolo, un riassunto, il nome e la versione del prodotto, la data in cui ne sei venuto a conoscenza e gli Stati membri in cui il prodotto è disponibile. Per un incidente, anche se sospetti un atto illecito o doloso.
2. **Notifica delle 72 ore.** Informazioni generali sul prodotto, la natura generale dello sfruttamento e della vulnerabilità, le misure che hai preso e quelle che possono prendere gli utenti. Indica quanto sono riservate le informazioni.
3. **Relazione finale.** Una descrizione con gravità e impatto, ciò che si sa di chi l'ha sfruttata e i dettagli dell'aggiornamento di sicurezza o di un'altra misura correttiva.

Il preallarme non richiede né la causa né la soluzione. Invia ciò che il portale richiede e completa il resto nei passi successivi. Questi campi seguono la versione 1.8 del glossario dell'ENISA, del 21 dicembre 2026. Se il portale chiede altro, segui il portale.

## Dove si invia {#dove}

Le notifiche passano dalla piattaforma unica di segnalazione dell'ENISA, aperta l'11 settembre 2026. Si notifica una sola volta. La notifica arriva all'ENISA e al CSIRT designato come coordinatore nel paese del tuo stabilimento principale, cioè dove si prende la maggior parte delle decisioni sulla cibersicurezza dei tuoi prodotti.

Se non hai uno stabilimento principale nell'Unione, il paese dipende dal tuo rappresentante autorizzato, poi dall'importatore, poi dal distributore e infine da dove si trova la maggior parte dei tuoi utenti.

ENISA pubblica l'[elenco dei 27 CSIRT coordinatori](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/list-of-csirts-designated-as-coordinators) con le loro pagine di contatto. La schermata dell'articolo 14 di CRAComply apre quella del paese che scegli.

Il portale è su [portal.cra-srp.enisa.europa.eu](https://portal.cra-srp.enisa.europa.eu). Si accede con un account EU Login con verifica in due passaggi e la notifica si scrive in inglese. Le segnalazioni volontarie non sono ancora accettate.

Ogni fabbricante ha sulla piattaforma un rappresentante principale, che può aggiungerne fino a 20 secondari dopo la convalida del CSIRT. Mentre la convalida è in corso si possono già inviare fino a 20 notifiche. Non c'è un'API: si notifica a mano.

Un errore si corregge nella fase successiva: la notifica a 72 ore completa il preallarme e la relazione finale completa entrambi. Solo il CSIRT che ha ricevuto una notifica può chiuderla o invalidarla: contattalo se non andava inviata.

CRAComply non invia nulla alla piattaforma. Il calcolatore dell'articolo 14 calcola le scadenze e mostra le domande del portale a ogni passo, così puoi preparare le risposte e copiarle.

## Se la piattaforma non funziona {#interruzione}

Le [domande frequenti dell'ENISA](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions) (aggiornate al 17 novembre 2026) indicano quest'ordine:

1. Aspetta che la piattaforma sia di nuovo disponibile e invia allora la notifica.
2. Se il caso non può aspettare, contatta direttamente il tuo CSIRT designato.
3. Invia poi la notifica sulla piattaforma in ogni caso. Il contatto con il CSIRT non la sostituisce.

L'ENISA non dice che un'interruzione prolunghi i termini. Conserva una prova dell'interruzione, per esempio una schermata con data e ora, annota i tuoi tentativi e tieni il testo pronto da incollare. Alcuni paesi aggiungono una propria via: l'[Irlanda](https://ncsc.gov.ie/cra/) accetta un avviso via e-mail, solo quando l'ENISA ha dichiarato la piattaforma fuori servizio.

## Avvisare i tuoi utenti {#utenti}

L'articolo 14, paragrafo 8, chiede di informare gli utenti colpiti, e tutti gli utenti se opportuno, della vulnerabilità o dell'incidente e di ciò che possono fare per ridurre il rischio. Se non lo fai in tempo, il CSIRT può farlo al posto tuo. Prepara l'avviso insieme alla notifica delle 72 ore, perché gran parte del contenuto è la stessa. Nel piano di correzione dello strumento, il pulsante «Copia un avviso per i clienti» ti dà un testo da cui partire.

## Che cosa preparare prima {#preparare}

- Una persona e chi la sostituisce, con il potere di decidere se notificare e raggiungibili anche nel fine settimana.
- Un account EU Login con verifica in due passaggi. L'ENISA consiglia di registrarsi sul portale solo quando c'è qualcosa da notificare.
- Un SBOM per ogni versione ancora in uso, per sapere in pochi minuti se distribuisci un componente.
- Una traccia scritta di quando ne sei venuto a conoscenza e di chi ha deciso che cosa.
- Un indirizzo di contatto pubblico per ricevere segnalazioni di vulnerabilità.

## Piccole imprese {#piccole}

Le microimprese e le piccole imprese hanno gli stessi obblighi di notifica. La differenza è che non possono essere multate per aver mancato il preallarme delle 24 ore (articolo 64, paragrafo 10, lettera a). Questa eccezione non copre la notifica delle 72 ore né la relazione finale.

## Fonti {#fonti}

- [Regolamento (UE) 2024/2847, articoli 3, 14, 64, 69 e 71](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Commissione europea: orientamenti sull'applicazione del CRA, C/2026/6013, punti da 210 a 229](https://eur-lex.europa.eu/eli/C/2026/6013/oj)
- [ENISA: apertura della piattaforma unica (in inglese)](https://www.enisa.europa.eu/news/the-cra-single-reporting-platform-is-launched)
- [ENISA: domande e risposte sulla piattaforma (in inglese)](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions)
- [ENISA: glossario dei campi del portale (in inglese)](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/cra-srp-glossary2)
- [Commissione europea: obblighi di segnalazione del CRA (in inglese)](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)
