---
slug: openvex-giustificare-vulnerabilita-cra
order: 8
group: openvex
title: OpenVEX: come registrare che una vulnerabilità non riguarda il tuo prodotto
description: I quattro stati, le cinque giustificazioni ammesse, un esempio completo e come VEX si inserisce negli obblighi del CRA.
updated: 2026-12-24
---
La scansione di una normale applicazione restituisce decine di vulnerabilità, e molte non si possono sfruttare in quel prodotto. VEX (Vulnerability Exploitability eXchange) è un modo per scrivere questa decisione così che la possa leggere una persona o uno strumento. OpenVEX è uno dei formati più semplici: un piccolo file JSON.

Il regolamento sulla ciberresilienza non richiede VEX per nome. Chiede di individuare le vulnerabilità, di trattarle senza ritardo in base al rischio e di documentarlo (allegato I, parte II). Un file VEX è un buon modo per conservare questa prova.

## I quattro stati {#stati}

| Stato | Significato | Che cos'altro devi indicare |
|---|---|---|
| `not_affected` | Il prodotto non si può attaccare con questa vulnerabilità | Una giustificazione o una spiegazione dell'impatto |
| `affected` | Il prodotto è interessato e bisogna intervenire | Che cosa devono fare gli utenti |
| `fixed` | Questa versione contiene la correzione | Nient'altro |
| `under_investigation` | Non lo sai ancora | Nient'altro, ma aggiornalo presto |

## Le cinque giustificazioni {#giustificazioni}

- `component_not_present`: il componente non è nel prodotto.
- `vulnerable_code_not_present`: il componente c'è, ma senza il codice vulnerabile, per esempio perché è stato tolto in fase di compilazione.
- `vulnerable_code_not_in_execute_path`: il codice c'è e il tuo prodotto non lo chiama mai.
- `vulnerable_code_cannot_be_controlled_by_adversary`: viene eseguito, ma un attaccante non può raggiungerlo con dati propri.
- `inline_mitigations_already_exist`: protezioni integrate fermano l'attacco e l'utente non può disattivarle.

La terza è la più usata e la più spesso sbagliata. «Non usiamo quella funzione» non basta se la usa un'altra dipendenza. Controlla la catena delle chiamate o usa uno strumento di analisi della raggiungibilità, e annota come hai verificato.

## Un esempio completo {#esempio}

```json
{
  "@context": "https://openvex.dev/ns/v0.2.0",
  "@id": "https://example.com/vex/2026-0007",
  "author": "Example Ltd, product security",
  "timestamp": "2026-12-01T09:00:00Z",
  "version": 1,
  "statements": [
    {
      "vulnerability": { "name": "CVE-2021-23337" },
      "products": [{ "@id": "pkg:npm/example-app@3.2.0" }],
      "status": "not_affected",
      "justification": "vulnerable_code_not_in_execute_path",
      "impact_statement": "L'applicazione e le sue dipendenze non chiamano lodash.template. Verificato il 1 dicembre 2026 con una ricerca nel pacchetto di produzione."
    }
  ]
}
```

L'identificatore del prodotto deve contenere la versione. Una dichiarazione sulla 3.2.0 non dice nulla sulla 3.3.0.

## Come lavorarci {#processo}

1. Analizza ogni versione che pubblichi ed elenca le vulnerabilità trovate.
2. Parti con tutte in `under_investigation`.
3. Decidi in ordine di rischio: prima quelle già sfruttate, poi quelle con un'alta probabilità di esserlo.
4. Registra la decisione, il motivo, la persona e la data.
5. Aumenta la versione del documento ogni volta che cambia una dichiarazione e conserva quelle precedenti.
6. Ricontrolla le decisioni quando cambiano il codice o le informazioni sulla vulnerabilità.

## Che cosa VEX non fa {#limiti}

Non sostituisce una correzione. L'allegato I chiede che i prodotti siano messi a disposizione senza vulnerabilità sfruttabili note, quindi segnare qualcosa come `affected` è l'inizio del lavoro e non la fine.

Non sostituisce nemmeno la segnalazione. Se la vulnerabilità è attivamente sfruttata nel tuo prodotto, valgono le [scadenze dell'articolo 14](/guides/articolo-14-notifica-enisa-24-ore-cra), qualunque cosa dica il tuo file VEX.

E un `not_affected` falso è peggio di niente, perché i tuoi clienti ci faranno affidamento.

Nello [scanner](/?lang=it#scanner) puoi registrare questa decisione per ogni avviso. Il Kit Pro, a pagamento, esporta le decisioni come bozza OpenVEX, in cui nulla viene segnato come non interessato al posto tuo. Quella decisione spetta a te.

## Fonti {#fonti}

- [Regolamento (UE) 2024/2847, articolo 14 e allegato I, parte II](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Specifica OpenVEX (in inglese)](https://github.com/openvex/spec)
- [CISA: giustificazioni di stato per VEX (in inglese)](https://www.cisa.gov/sites/default/files/publications/VEX_Status_Justification_Jun22.pdf)
