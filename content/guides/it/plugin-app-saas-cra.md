---
slug: plugin-app-saas-cra
order: 6
group: plugins
title: Plugin, app e SaaS: il CRA si applica?
description: Come il regolamento si applica a plugin WordPress, app Shopify, app mobili, software open source e servizi cloud, con le domande che decidono ogni caso.
updated: 2026-12-24
---
Il Cyber Resilience Act riguarda i prodotti con elementi digitali: software e hardware messi a disposizione sul mercato dell'Unione nell'ambito di un'attività commerciale e il cui uso comporta una connessione a un dispositivo o a una rete. Se ti riguarda dipende da due domande: è un prodotto? E c'è un'attività commerciale?

## Risposte rapide {#quick}

| Che cosa offri | Di solito è incluso? |
|---|---|
| Plugin o tema a pagamento che il cliente installa | Sì |
| Plugin gratuito con una versione a pagamento | Sì, c'è un'attività commerciale |
| Plugin gratuito e open source, senza monetizzazione | No |
| App mobile o desktop che usa il tuo server | Sì, compresa la parte server |
| Applicazione che gira solo sui tuoi server e si usa dal browser | Di solito non come prodotto. Può applicarsi NIS2 |
| Sito web per un cliente | Di solito no |
| Plugin scritto per un solo cliente | È possibile. Dipende da come viene fornito |

Il resto della guida spiega perché. Nei casi dubbi, chiedi una consulenza legale.

## Plugin e temi {#plugins}

Un plugin WordPress è software fornito per essere installato sul sistema di qualcun altro. Se lo vendi, ne sei il fabbricante. Lo sei anche se lo distribuisci con il tuo nome e il codice l'ha scritto un'altra persona.

Il marketplace dove lo vendi non si assume i tuoi obblighi. Una revisione dello store non è una valutazione della conformità.

La maggior parte dei plugin non è negli elenchi dei prodotti importanti o critici, quindi è ammessa l'autovalutazione. Ci sono eccezioni: un plugin la cui funzione principale è gestire password, identità o accessi, o rilevare software dannoso, può essere un prodotto importante di classe I.

## App per negozi e SaaS {#saas}

Un'applicazione che gira interamente sui tuoi server e si usa dal browser è un servizio. Per i servizi cloud i considerando del regolamento rimandano a NIS2, che riguarda soprattutto le medie e grandi imprese.

Le cose cambiano se consegni anche qualcosa che il cliente installa. Un'estensione del tema, un connettore, un'app mobile o un agente sono prodotti. Il server da cui dipendono è allora **elaborazione dati da remoto**: se l'hai progettato tu, o qualcuno sotto la tua responsabilità, e senza di esso il prodotto perde una delle sue funzioni, fa parte del prodotto e deve soddisfare i requisiti (articolo 3, punto 2).

Per questo un'app Shopify che inserisce uno script nel negozio richiede un esame più attento di un semplice pannello web.

## Software libero e open source {#open-source}

Pubblicare codice non ti rende un fabbricante. Secondo i considerando, questi sono segni di un'attività commerciale:

- Far pagare un prezzo per il software.
- Far pagare l'assistenza più di quanto ti costa.
- Usarlo per monetizzare un altro servizio o un'altra piattaforma.
- Richiedere dati personali per motivi diversi da sicurezza, compatibilità o interoperabilità.
- Accettare donazioni superiori ai costi con l'intenzione di ottenere un profitto.

Contribuire a un progetto venduto da altri non ti rende responsabile del loro prodotto. L'azienda che integra il tuo componente deve fare le proprie verifiche (articolo 13, paragrafo 5).

## Che cosa fare se ti riguarda {#steps}

1. Pubblica un indirizzo di contatto per le vulnerabilità e una breve politica di divulgazione.
2. Genera una [SBOM](/guides/generare-sbom-per-linguaggio-cra) per ogni versione. Un plugin contiene spesso librerie PHP e JavaScript: includile entrambe.
3. Offri gli aggiornamenti di sicurezza tramite un canale sicuro, automatici per impostazione predefinita quando ha senso e separati dalle nuove funzioni quando è tecnicamente possibile.
4. Indica fino a quando fornirai aggiornamenti di sicurezza. Il minimo è cinque anni, a meno che si preveda un uso più breve del prodotto.
5. Preparati a [notificare entro 24 e 72 ore](/guides/articolo-14-notifica-enisa-24-ore-cra). Questo obbligo si applica già.
6. Entro l'11 dicembre 2027 completa la [documentazione tecnica](/guides/allegato-vii-documentazione-tecnica-cra) e la [dichiarazione](/guides/allegato-v-dichiarazione-conformita-ue-cra).

## Vendere da fuori dell'Unione {#outside}

Il regolamento guarda a dove il prodotto è messo a disposizione, non a dove hai sede. Chi sviluppa in un altro paese e vende un plugin a clienti dell'Unione ha gli stessi obblighi.

## Fonti {#sources}

- [Regolamento (UE) 2024/2847, articoli 2, 3 e 13, considerando 11, 12, 15 e 18, allegato III](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
