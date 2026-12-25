---
slug: sbom-maken-per-programmeertaal-cra
order: 5
group: sbom
title: Een SBOM maken voor de CRA, per programmeertaal
description: Opdrachten voor JavaScript, Python, Java, .NET, Go, Rust, PHP, Ruby en containers, wat de verordening vraagt en welk formaat je kiest.
updated: 2026-12-24
---
Bijlage I, deel II, van de verordening cyberweerbaarheid vraagt fabrikanten om een softwarestuklijst (SBOM) in een gangbaar, machineleesbaar formaat. Die moet minstens de afhankelijkheden van het hoogste niveau bevatten.

Je hoeft hem niet te publiceren. Hij hoort bij de technische documentatie en autoriteiten kunnen erom vragen. In de praktijk gebruik je hem vooral zelf: hij laat zien of een component die wordt aangevallen in een van je producten zit.

## CycloneDX of SPDX {#format}

De verordening noemt geen formaat. Beide worden veel gebruikt en beide zijn geschikt.

| | CycloneDX | SPDX |
|---|---|---|
| Herkomst | OWASP, voor beveiliging | Linux Foundation, voor licenties |
| Norm | ECMA-424 | ISO/IEC 5962:2021 (versie 2.2.1) |
| Goede keuze als | Je kwetsbaarheden volgt en VEX gebruikt | Klanten licentiegegevens vragen of het al gebruiken |

Kies er een en gebruik die voor al je producten. De opdrachten hieronder maken CycloneDX, omdat dat project de meeste van deze hulpmiddelen onderhoudt.

## Voordat je begint {#before}

- Maak de SBOM uit het **lockbestand of de build**, niet uit de versiebereiken in het manifest. Een bereik als `^4.17.0` zegt niet wat je hebt geleverd.
- Laat ontwikkelafhankelijkheden weg als ze niet in het product zitten.
- Maak hem in je CI, één per versie, en bewaar hem bij die versie.

## JavaScript en TypeScript {#npm}

Dit geldt voor Node.js, React, Next.js en vergelijkbare projecten. npm heeft de opdracht al:

```bash
npm sbom --sbom-format cyclonedx --omit dev > bom.json
```

Voor Yarn en pnpm leest cdxgen de lockbestanden:

```bash
npx @cyclonedx/cdxgen -t js -o bom.json
```

Bundel je code voor de browser, denk er dan aan dat een bibliotheek die met de hand in de repository is gekopieerd niet verschijnt. Voeg die zelf toe.

## Python {#python}

Voor Django, FastAPI, Flask of een ander pakket gebruik je het hulpmiddel van CycloneDX op de omgeving die je levert:

```bash
pip install cyclonedx-bom
cyclonedx-py environment .venv -o bom.json
```

Met `cyclonedx-py requirements` leest het ook `requirements.txt`, maar dan heeft elke regel een exacte versie nodig. Systeembibliotheken in wheels staan er niet bij.

## Java en Kotlin {#java}

Met Maven, ook voor Spring Boot:

```bash
mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom
```

Het resultaat staat in `target/bom.json`. Voor Gradle voeg je de plug-in `org.cyclonedx.bom` toe en voer je `gradle cyclonedxBom` uit. Dat is beter dan `pom.xml` lezen: daar komen veel versies uit een parent of een BOM en zie je ze niet.

## .NET {#dotnet}

```bash
dotnet tool install --global CycloneDX
dotnet-CycloneDX MyApp.sln -o sbom -F Json
```

Zet `packages.lock.json` aan, zodat elke restore hetzelfde resultaat geeft.

## Go en Rust {#go-rust}

```bash
cyclonedx-gomod app -json -output bom.json ./cmd/myapp
cargo cyclonedx --format json
```

Bij Go toont `app` wat in het programma wordt gecompileerd. Dat is nauwkeuriger dan heel `go.sum`.

## PHP {#php}

Voor Laravel, Symfony en andere Composer-projecten:

```bash
composer require --dev cyclonedx/cyclonedx-php-composer
composer CycloneDX:make-sbom --omit=dev --output-format=JSON --output-file=bom.json
```

## Ruby {#ruby}

```bash
gem install cyclonedx-ruby
cyclonedx-ruby -p . -f json -o bom.json
```

Het leest `Gemfile.lock`, dus neem dat bestand bij applicaties op in de repository.

## Containers en gemengde producten {#containers}

Lever je een image, dan horen de pakketten van het besturingssysteem daar ook bij:

```bash
syft my-image:1.4.0 -o cyclonedx-json=bom.json
```

## Wat je in het contract van een leverancier vraagt {#supplier}

Als je een component van een ander bedrijf inbouwt, moet je controleren dat die je product niet verzwakt (artikel 13, lid 5). Dat gaat makkelijker als de leverancier schriftelijk heeft toegezegd wat je krijgt. Neem deze punten over in je inkoopvoorwaarden en vul de haakjes in. De termijnen spreek je zelf af; de CRA legt ze niet vast voor jouw contract.

1. De leverancier levert bij elke versie een machineleesbare SBOM in CycloneDX of SPDX. Die bevat minstens de directe afhankelijkheden met naam, exacte versie, `purl`, licentie en hash.
2. De leverancier noemt een contactpunt voor kwetsbaarheden: [e-mail of webadres].
3. De leverancier waarschuwt ons binnen [aantal] uur nadat bekend is dat een kwetsbaarheid in de component actief wordt misbruikt of dat een ernstig incident de component raakt.
4. Wordt er een kwetsbaarheid bekend in een component van de SBOM, dan laat de leverancier binnen [aantal] werkdagen weten of het product getroffen is en waarom, bij voorkeur met een VEX-bestand.
5. De leverancier biedt beveiligingsupdates tot [datum], zonder extra kosten, en vermeldt wat elke update oplost.
6. De leverancier waarschuwt [aantal] maanden vooraf bij het beëindigen van de ondersteuning, een andere onderhouder of het intrekken van een versie.
7. De leverancier bewaart de SBOM van elke geleverde versie [aantal] jaar en stuurt die op verzoek naar ons of naar de autoriteiten.

Spreek voor punt 3 een korte termijn af: zodra je weet dat een kwetsbaarheid in je product wordt misbruikt, heb je 24 uur voor [je eigen vroegtijdige waarschuwing](/guides/artikel-14-melden-enisa-24-uur-cra). Voor punt 7: je technische documentatie bewaar je minstens tien jaar (artikel 13, lid 13).

Een opensourceproject zonder contract is je niets van dit alles verschuldigd. Controleer de component dan zelf en noteer wat je hebt bekeken. Deze tekst is een startpunt, geen juridisch advies: laat hem nakijken door wie je contracten beheert.

## Controleer het resultaat {#check}

1. De naam en de versie van het product zijn ingevuld.
2. Elke component heeft een versie en een pakketadres (`purl`). Zonder dat adres is zoeken naar kwetsbaarheden onbetrouwbaar.
3. Het aantal componenten past bij het project.
4. De datum en de versie kloppen met wat je levert.

Open hem daarna in de [scanner](/#scanner). Die controleert ook het bestand zelf: welke gegevens ontbreken en welke componenten buiten de afhankelijkheidsboom staan. Elke bekende kwetsbaarheid vraagt een beslissing: bijwerken, beperken of [uitleggen waarom het product niet getroffen is](/guides/openvex-kwetsbaarheden-onderbouwen-cra).

## Bronnen {#sources}

- [Verordening (EU) 2024/2847, artikel 13 en bijlagen I en VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Hulpmiddelen van CycloneDX (in het Engels)](https://cyclonedx.org/tool-center/)
- [Specificaties van SPDX (in het Engels)](https://spdx.dev/use/specifications/)
