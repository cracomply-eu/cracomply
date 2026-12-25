---
slug: openvex-kwetsbaarheden-onderbouwen-cra
order: 8
group: openvex
title: OpenVEX: vastleggen dat een kwetsbaarheid je product niet raakt
description: De vier statussen, de vijf toegestane onderbouwingen, een volledig voorbeeld en hoe VEX past bij de verplichtingen van de CRA.
updated: 2026-12-24
---
Een scan van een gewone applicatie levert tientallen kwetsbaarheden op, en veel daarvan zijn in dat product niet te misbruiken. VEX (Vulnerability Exploitability eXchange) is een manier om die beslissing op te schrijven, zodat een mens of een hulpmiddel haar kan lezen. OpenVEX is een van de eenvoudigste formaten: een klein JSON-bestand.

De verordening cyberweerbaarheid noemt VEX niet bij naam. Ze vraagt je kwetsbaarheden te vinden, ze naar gelang het risico onverwijld aan te pakken en dat te documenteren (bijlage I, deel II). Een VEX-bestand is een goede manier om dat bewijs te bewaren.

## De vier statussen {#statussen}

| Status | Betekenis | Wat je er nog bij geeft |
|---|---|---|
| `not_affected` | Het product is via deze kwetsbaarheid niet aan te vallen | Een onderbouwing of een uitleg van de gevolgen |
| `affected` | Het product is geraakt en er moet iets gebeuren | Wat gebruikers moeten doen |
| `fixed` | Deze versie bevat de oplossing | Niets meer |
| `under_investigation` | Je weet het nog niet | Niets meer, maar werk het snel bij |

## De vijf onderbouwingen {#onderbouwingen}

- `component_not_present`: het onderdeel zit niet in het product.
- `vulnerable_code_not_present`: het onderdeel zit erin, maar zonder de kwetsbare code, bijvoorbeeld omdat die bij het bouwen is verwijderd.
- `vulnerable_code_not_in_execute_path`: de code zit erin en je product roept haar nooit aan.
- `vulnerable_code_cannot_be_controlled_by_adversary`: de code draait, maar een aanvaller kan er niet met eigen gegevens bij.
- `inline_mitigations_already_exist`: ingebouwde bescherming stopt de aanval en de gebruiker kan die niet uitzetten.

De derde wordt het meest gebruikt en is het vaakst fout. "Wij gebruiken die functie niet" is niet genoeg als een andere afhankelijkheid dat wel doet. Controleer het aanroeppad of gebruik een hulpmiddel voor bereikbaarheidsanalyse, en noteer hoe je het hebt gecontroleerd.

## Een volledig voorbeeld {#voorbeeld}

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
      "impact_statement": "De applicatie en haar afhankelijkheden roepen lodash.template niet aan. Gecontroleerd op 1 december 2026 met een zoekopdracht in de productiebundel."
    }
  ]
}
```

De productaanduiding moet de versie bevatten. Een verklaring over 3.2.0 zegt niets over 3.3.0.

## Ermee werken {#werkwijze}

1. Scan elke release en maak een lijst van de gevonden kwetsbaarheden.
2. Begin bij alle met `under_investigation`.
3. Beslis op volgorde van risico: eerst wat al wordt misbruikt, daarna wat een grote kans op misbruik heeft.
4. Leg de beslissing, de reden, de persoon en de datum vast.
5. Verhoog de versie van het document zodra een verklaring verandert en bewaar de oude.
6. Bekijk de beslissingen opnieuw als de code of de informatie over de kwetsbaarheid verandert.

## Wat VEX niet doet {#grenzen}

Het vervangt geen oplossing. Bijlage I vraagt dat producten zonder bekende te misbruiken kwetsbaarheden worden aangeboden. Met `affected` begint het werk dus pas.

Het vervangt ook geen melding. Wordt de kwetsbaarheid in je product actief uitgebuit, dan gelden de [termijnen van artikel 14](/guides/artikel-14-melden-enisa-24-uur-cra), wat er ook in je VEX-bestand staat.

En een onjuiste `not_affected` is erger dan geen, want je klanten vertrouwen erop.

In de [scanner](/?lang=nl#scanner) kun je deze beslissing per melding vastleggen. De betaalde Pro Kit exporteert de beslissingen als OpenVEX-concept, waarin niets voor je als niet geraakt wordt gemarkeerd. Die beslissing is aan jou.

## Bronnen {#bronnen}

- [Verordening (EU) 2024/2847, artikel 14 en bijlage I, deel II](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [OpenVEX-specificatie (Engels)](https://github.com/openvex/spec)
- [CISA: statusonderbouwingen voor VEX (Engels)](https://www.cisa.gov/sites/default/files/publications/VEX_Status_Justification_Jun22.pdf)
