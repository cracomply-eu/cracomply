---
slug: guida-cra-pmi-software-italia
order: 1
group: sme
title: Cyber Resilience Act: guida per le PMI del software in Italia
description: Quali prodotti rientrano, che cosa vale già, che cosa arriva a dicembre 2027 e da dove partire con un team piccolo.
updated: 2026-12-24
---
Il regolamento (UE) 2024/2847, noto come Cyber Resilience Act o CRA, stabilisce requisiti di cibersicurezza per il software e l'hardware venduti nell'Unione europea. Essendo un regolamento, si applica direttamente in Italia.

Se offri un'applicazione, un plugin, un programma desktop o un dispositivo connesso con il tuo nome o il tuo marchio, ne sei il fabbricante, anche se siete in due.

## Il tuo prodotto rientra? {#ambito}

| Caso | Rientra di norma? |
|---|---|
| Applicazione desktop o mobile a pagamento | Sì |
| Plugin gratuito con una versione a pagamento | Sì |
| Dispositivo connesso con il tuo firmware | Sì |
| Servizio web usato solo nel browser | Di norma no. Può applicarsi la NIS2 |
| Server senza il quale la tua app perde una funzione | Sì, come parte del prodotto |
| Progetto open source senza attività commerciale | No |

La maggior parte del software non compare negli elenchi dei prodotti importanti o critici (allegati III e IV). In quel caso puoi valutare da solo la conformità. Il [classificatore](/?lang=it#classifier) dà un primo orientamento.

## Le date {#date}

- **Dall'11 settembre 2026** vanno segnalate le vulnerabilità attivamente sfruttate e gli incidenti gravi, anche per i prodotti venduti prima.
- **Dall'11 dicembre 2027** si applica il resto: requisiti essenziali, documentazione tecnica, dichiarazione di conformità UE e marcatura CE.

Puoi [aggiungere queste date al tuo calendario](/calendars/cra-milestones-it.ics) (file .ics).

## Che cosa è già obbligatorio: segnalare {#segnalare}

Quando vieni a sapere che una vulnerabilità del tuo prodotto è attivamente sfruttata, i termini sono questi:

1. Preallarme entro 24 ore.
2. Notifica entro 72 ore, con le informazioni generali e le misure adottate.
3. Relazione finale entro 14 giorni da quando è disponibile una correzione o una misura di attenuazione.

Per gli incidenti gravi, la relazione finale va presentata entro un mese dalla notifica delle 72 ore.

Si segnala una sola volta, sulla piattaforma unica dell'ENISA. La segnalazione arriva anche al CSIRT coordinatore del paese in cui hai lo stabilimento principale. Devi inoltre informare gli utenti colpiti. Tutti i passaggi sono nella [guida all'articolo 14](/guides/articolo-14-notifica-enisa-24-ore-cra).

## Cinque attività per iniziare {#iniziare}

1. **Pubblica un contatto per la sicurezza** e una breve politica di divulgazione coordinata delle vulnerabilità.
2. **Genera una distinta base del software (SBOM)** per ogni versione e conservala insieme alla versione pubblicata.
3. **Decidi chi segnala** e chi lo sostituisce durante le ferie. Prepara l'accesso alla piattaforma prima che serva.
4. **Stabilisci il periodo di assistenza.** Dura almeno cinque anni, salvo che l'uso previsto sia più breve. La data finale deve essere visibile al momento dell'acquisto.
5. **Valuta i rischi** e confrontali con i requisiti dell'allegato I. Da qui nasce la [documentazione tecnica](/guides/allegato-vii-documentazione-tecnica-cra).

## Sanzioni e agevolazioni {#sanzioni}

Il massimo è di 15 milioni di euro o del 2,5 % del fatturato mondiale annuo, se superiore. Riguarda le violazioni dei requisiti essenziali e degli articoli 13 e 14. Per altre violazioni i limiti sono 10 milioni o il 2 %, e 5 milioni o l'1 %.

Le microimprese e le piccole imprese non possono essere multate per il mancato rispetto del termine di 24 ore del preallarme. Gli altri termini valgono anche per loro. Potranno inoltre usare un formato semplificato della documentazione tecnica, che la Commissione deve definire.

## Informazioni in Italia {#italia}

L'Agenzia per la cybersicurezza nazionale (ACN) pubblica notizie sul CRA e rimanda agli orientamenti della Commissione europea, che non sono vincolanti ma aiutano a interpretare gli obblighi. Conviene consultare il suo sito prima di decisioni importanti.

La dichiarazione di conformità UE deve essere disponibile nelle lingue richieste da ogni paese in cui vendi. Trovi i dettagli nella [guida all'allegato V](/guides/allegato-v-dichiarazione-conformita-ue-cra).

## Fonti {#fonti}

- [Regolamento (UE) 2024/2847, articoli 2, 3, 13, 14, 33, 64 e 71](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [ENISA: piattaforma unica di segnalazione (in inglese)](https://www.enisa.europa.eu/news/the-cra-single-reporting-platform-is-launched)
- [ACN: linee guida europee sull'applicazione del CRA](https://www.acn.gov.it/portale/en/w/online-le-linee-guida-europee-sull-applicazione-del-cyber-resilience-act)
