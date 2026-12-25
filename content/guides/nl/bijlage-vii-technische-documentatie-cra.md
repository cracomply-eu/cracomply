---
slug: bijlage-vii-technische-documentatie-cra
order: 2
group: annex-vii
title: Bijlage VII van de CRA: technische documentatie voor software opstellen
description: De acht onderdelen van het dossier, wat een softwareteam erin zet en welke gaten je vóór de ondertekening wilt vinden.
updated: 2026-12-24
---
Met de technische documentatie laat je zien dat je product voldoet aan de eisen van bijlage I van de Cyber Resilience Act. Je publiceert haar niet en stuurt haar niet uit jezelf op. Je bewaart haar en legt haar voor als een markttoezichtautoriteit erom vraagt.

Ze moet klaar zijn voordat je het product in de handel brengt. De verplichting geldt vanaf 11 december 2027. Je bewaart het dossier minstens tien jaar, of gedurende de ondersteuningsperiode als die langer is (artikel 13, lid 13).

Je kunt beginnen met onze [gratis opzet voor bijlage VII](/downloads/annex-vii-outline.md), een Engelstalig tekstbestand met de acht onderdelen en de vragen die erbij horen.

## De acht onderdelen {#onderdelen}

| Deel | Wat wordt gevraagd | Wat een softwareteam meestal aanlevert |
|---|---|---|
| 1 | Algemene beschrijving | Beoogd doel, versies die van belang zijn voor de conformiteit, informatie uit bijlage II |
| 2 | Ontwerp, ontwikkeling en omgang met kwetsbaarheden | Architectuur, SBOM, bekendmakingsbeleid, veilige verspreiding van updates |
| 3 | Beoordeling van cyberbeveiligingsrisico's | Dreigingen en de toepassing van elke eis uit bijlage I |
| 4 | Ondersteuningsperiode | De gegevens waarop de duur is gebaseerd |
| 5 | Toegepaste normen | Geharmoniseerde normen, gemeenschappelijke specificaties of eigen oplossingen |
| 6 | Testverslagen | De resultaten die de conformiteit aantonen |
| 7 | EU-conformiteitsverklaring | Een kopie van de verklaring |
| 8 | SBOM op verzoek | De SBOM, na een gemotiveerd verzoek van een autoriteit |

## Begin met de risicobeoordeling {#risico}

Deel 3 bepaalt wat er in de andere delen komt. Een bruikbare beoordeling noemt wat het product beschermt, wie het kan aanvallen, langs welke weg en wat je daartegen hebt gedaan.

Loop de dertien punten van bijlage I, deel I, punt 2 één voor één na: veilige standaardinstellingen, toegangsbeheer, versleuteling, minimale gegevensverwerking, logging, veilig wissen en de overige. Geldt een punt niet, schrijf dan op waarom. Een leeg vakje lijkt op een vakje dat niemand heeft bekeken.

## Beschrijf de echte architectuur {#architectuur}

Voor een klein product zijn een schema en twee pagina's vaak genoeg. Neem ook op wat op je servers draait als het product zonder die servers een functie verliest. Die gegevensverwerking op afstand hoort bij het product (artikel 3, punt 2).

## SBOM en kwetsbaarheden {#sbom}

De verordening vraagt om een softwarestuklijst in een gangbaar, machineleesbaar formaat die minstens de afhankelijkheden op het hoogste niveau bevat. Maak haar tijdens de build, bewaar er één per versie en noteer waar die staat. Bekijk [de opdrachten per programmeertaal](/guides/sbom-maken-per-programmeertaal-cra).

Voeg het beleid voor gecoördineerde bekendmaking toe, een bewijs dat het contactpunt werkt en een uitleg over hoe gebruikers updates krijgen en controleren.

## Ondersteuningsperiode {#ondersteuning}

Die moet passen bij de verwachte gebruiksduur. Het minimum is vijf jaar, tenzij het product naar verwachting korter wordt gebruikt. Schrijf op wat je hebt meegewogen: verwachtingen van gebruikers, vergelijkbare producten, levensduur van onderdelen.

## Veelvoorkomende gaten {#gaten}

- Het dossier beschrijft versie 1.0 terwijl je versie 3.2 verkoopt.
- De SBOM is één keer met de hand geëxporteerd en hoort bij geen enkele versie.
- Testverslagen melden 'geslaagd' zonder datum, versie of reikwijdte.
- De risicobeoordeling gaat over het bedrijfsnetwerk en niet over het product.
- Niemand weet wie het document heeft goedgekeurd.

## Kleine ondernemingen {#klein}

Micro- en kleine ondernemingen mogen een vereenvoudigd formaat gebruiken dat de Commissie nog moet vaststellen (artikel 33, lid 5). Alleen de vorm wordt eenvoudiger. De eisen aan het product blijven gelijk.

De volgende stap is de [EU-conformiteitsverklaring](/guides/bijlage-v-eu-conformiteitsverklaring-cra).

## Bronnen {#bronnen}

- [Verordening (EU) 2024/2847, artikelen 13, 31 en 33, bijlagen I, II en VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
