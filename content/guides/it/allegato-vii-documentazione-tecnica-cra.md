---
slug: allegato-vii-documentazione-tecnica-cra
order: 2
group: annex-vii
title: Allegato VII del CRA: preparare la documentazione tecnica del software
description: Le otto parti del fascicolo, che cosa inserisce un team software e le lacune da cercare prima di firmare.
updated: 2026-12-24
---
La documentazione tecnica dimostra che il tuo prodotto rispetta i requisiti dell'allegato I del Cyber Resilience Act. Non va pubblicata né inviata di propria iniziativa. Si conserva e si presenta se la chiede un'autorità di vigilanza del mercato.

Deve esistere prima dell'immissione del prodotto sul mercato. L'obbligo si applica dall'11 dicembre 2027. Va conservata per almeno dieci anni, o per il periodo di assistenza se è più lungo (articolo 13, paragrafo 13).

Puoi partire dal nostro [schema gratuito dell'allegato VII](/downloads/annex-vii-outline.md), un file di testo in inglese con le otto parti e le relative domande.

## Le otto parti {#parti}

| Parte | Che cosa è richiesto | Che cosa fornisce di solito un team software |
|---|---|---|
| 1 | Descrizione generale | Finalità prevista, versioni rilevanti per la conformità, informazioni dell'allegato II |
| 2 | Progettazione, sviluppo e gestione delle vulnerabilità | Architettura, SBOM, politica di divulgazione, distribuzione sicura degli aggiornamenti |
| 3 | Valutazione dei rischi di cibersicurezza | Minacce e applicazione di ogni requisito dell'allegato I |
| 4 | Periodo di assistenza | Gli elementi usati per stabilirne la durata |
| 5 | Norme applicate | Norme armonizzate, specifiche comuni o soluzioni proprie |
| 6 | Relazioni sulle prove | I risultati che dimostrano la conformità |
| 7 | Dichiarazione di conformità UE | Una copia della dichiarazione |
| 8 | SBOM su richiesta | La SBOM, se un'autorità la chiede in modo motivato |

## Inizia dalla valutazione dei rischi {#rischi}

La parte 3 determina il contenuto delle altre. Una valutazione utile dice che cosa protegge il prodotto, chi potrebbe attaccarlo, da dove e che cosa hai fatto per impedirlo.

Esamina uno per uno i tredici punti dell'allegato I, parte I, punto 2: configurazione sicura per impostazione predefinita, controllo degli accessi, cifratura, minimizzazione dei dati, registrazione delle attività, cancellazione sicura e gli altri. Se un punto non si applica, scrivi il motivo. Una casella vuota sembra una casella che nessuno ha controllato.

## Descrivi l'architettura reale {#architettura}

Per un prodotto piccolo bastano spesso uno schema e due pagine. Includi anche ciò che gira sui tuoi server se il prodotto, senza di essi, perde una funzione. Quell'elaborazione dati da remoto fa parte del prodotto (articolo 3, punto 2).

## SBOM e vulnerabilità {#sbom}

Il regolamento chiede una distinta base del software in un formato di uso comune e leggibile da una macchina, che copra almeno le dipendenze di primo livello. Generala durante la compilazione, conservane una per versione e annota dove si trova. Consulta [i comandi per ogni linguaggio](/guides/generare-sbom-per-linguaggio-cra).

Aggiungi la politica di divulgazione coordinata, una prova che il contatto per la sicurezza funziona e una spiegazione di come gli utenti ricevono e verificano gli aggiornamenti.

## Periodo di assistenza {#assistenza}

Deve rispecchiare la durata d'uso attesa. Il minimo è di cinque anni, salvo che l'uso previsto sia più breve. Scrivi che cosa hai considerato: aspettative degli utenti, prodotti simili, durata dei componenti.

## Lacune frequenti {#lacune}

- Il fascicolo descrive la versione 1.0 e tu vendi la 3.2.
- La SBOM è stata esportata una volta a mano e non corrisponde a nessuna versione.
- Le relazioni sulle prove riportano «superato» senza data, versione o ambito.
- La valutazione dei rischi riguarda la rete aziendale e non il prodotto.
- Nessuno sa chi ha approvato il documento.

## Se la tua impresa è piccola {#piccole}

Le microimprese e le piccole imprese potranno usare un formato semplificato che la Commissione deve definire (articolo 33, paragrafo 5). Si semplifica la forma. I requisiti del prodotto restano gli stessi.

Il passo successivo è la [dichiarazione di conformità UE](/guides/allegato-v-dichiarazione-conformita-ue-cra).

## Fonti {#fonti}

- [Regolamento (UE) 2024/2847, articoli 13, 31 e 33, allegati I, II e VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
