---
slug: sbom-erstellen-nach-programmiersprache-cra
order: 5
group: sbom
title: SBOM für den CRA erstellen: Befehle je Programmiersprache
description: Befehle für JavaScript, Python, Java, .NET, Go, Rust, PHP, Ruby und Container, die Vorgaben der Verordnung und die Wahl des Formats.
updated: 2026-12-24
---
Anhang I Teil II der Cyberresilienz-Verordnung verlangt von Herstellern eine Software-Stückliste (SBOM) in einem gängigen, maschinenlesbaren Format. Sie muss mindestens die Abhängigkeiten der obersten Ebene enthalten.

Veröffentlichen müssen Sie sie nicht. Sie gehört zur technischen Dokumentation, und Behörden können sie anfordern. Im Alltag nutzen Sie sie vor allem selbst: Sie zeigt Ihnen, ob eine gerade angegriffene Komponente in einem Ihrer Produkte steckt.

## CycloneDX oder SPDX {#format}

Die Verordnung nennt kein Format. Beide sind verbreitet, beide sind geeignet.

| | CycloneDX | SPDX |
|---|---|---|
| Herkunft | OWASP, für Sicherheit | Linux Foundation, für Lizenzen |
| Norm | ECMA-424 | ISO/IEC 5962:2021 (Version 2.2.1) |
| Passt gut, wenn | Sie Schwachstellen verfolgen und VEX nutzen | Ihre Kunden Lizenzangaben verlangen oder es schon nutzen |

Wählen Sie eines und verwenden Sie es für alle Produkte. Die Befehle unten erzeugen CycloneDX, weil dieses Projekt die meisten der Werkzeuge pflegt.

## Bevor Sie anfangen {#before}

- Erzeugen Sie die SBOM aus der **Lock-Datei oder dem Build**, nicht aus den Versionsbereichen im Manifest. Ein Bereich wie `^4.17.0` sagt nicht, was Sie ausgeliefert haben.
- Lassen Sie Entwicklungsabhängigkeiten weg, wenn sie nicht im Produkt stecken.
- Erstellen Sie sie in der CI, eine je Version, und bewahren Sie sie zusammen mit der Version auf.

## JavaScript und TypeScript {#npm}

Das gilt für Node.js, React, Next.js und ähnliche Projekte. npm bringt den Befehl mit:

```bash
npm sbom --sbom-format cyclonedx --omit dev > bom.json
```

Für Yarn und pnpm liest cdxgen die Lock-Dateien:

```bash
npx @cyclonedx/cdxgen -t js -o bom.json
```

Wenn Sie Code für den Browser bündeln, denken Sie daran: Eine von Hand ins Repository kopierte Bibliothek erscheint nicht. Ergänzen Sie sie selbst.

## Python {#python}

Für Django, FastAPI, Flask oder andere Pakete wenden Sie das CycloneDX-Werkzeug auf die Umgebung an, die Sie ausliefern:

```bash
pip install cyclonedx-bom
cyclonedx-py environment .venv -o bom.json
```

Mit `cyclonedx-py requirements` liest es auch `requirements.txt`, dann braucht aber jede Zeile eine genaue Version. Systembibliotheken innerhalb von Wheels werden nicht aufgeführt.

## Java und Kotlin {#java}

Mit Maven, auch bei Spring Boot:

```bash
mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom
```

Das Ergebnis liegt in `target/bom.json`. Für Gradle fügen Sie das Plugin `org.cyclonedx.bom` hinzu und führen `gradle cyclonedxBom` aus. Das ist besser, als `pom.xml` zu lesen: Dort kommen viele Versionen aus einem Parent oder einer BOM und sind nicht sichtbar.

## .NET {#dotnet}

```bash
dotnet tool install --global CycloneDX
dotnet-CycloneDX MyApp.sln -o sbom -F Json
```

Schalten Sie `packages.lock.json` ein, damit Wiederherstellungen wiederholbar sind.

## Go und Rust {#go-rust}

```bash
cyclonedx-gomod app -json -output bom.json ./cmd/myapp
cargo cyclonedx --format json
```

Bei Go listet `app` auf, was in die Binärdatei kompiliert wird. Das ist genauer als die gesamte `go.sum`.

## PHP {#php}

Für Laravel, Symfony und andere Composer-Projekte:

```bash
composer require --dev cyclonedx/cyclonedx-php-composer
composer CycloneDX:make-sbom --omit=dev --output-format=JSON --output-file=bom.json
```

## Ruby {#ruby}

```bash
gem install cyclonedx-ruby
cyclonedx-ruby -p . -f json -o bom.json
```

Das Werkzeug liest `Gemfile.lock`. Nehmen Sie diese Datei bei Anwendungen also ins Repository auf.

## Container und gemischte Produkte {#containers}

Wenn Sie ein Image ausliefern, gehören auch die Pakete des Betriebssystems dazu:

```bash
syft my-image:1.4.0 -o cyclonedx-json=bom.json
```

## Was Sie im Vertrag von einem Lieferanten verlangen {#supplier}

Wenn Sie eine Komponente eines anderen Unternehmens einbauen, müssen Sie prüfen, dass sie Ihr Produkt nicht schwächt (Artikel 13 Absatz 5). Das ist leichter, wenn der Lieferant schriftlich zugesagt hat, was er Ihnen schickt. Übernehmen Sie diese Punkte in Ihre Einkaufsbedingungen und füllen Sie die Klammern aus. Die Fristen vereinbaren Sie selbst; der CRA legt sie für Ihren Vertrag nicht fest.

1. Der Lieferant liefert zu jeder Version eine maschinenlesbare SBOM in CycloneDX oder SPDX. Sie umfasst mindestens die direkten Abhängigkeiten mit Name, genauer Version, `purl`, Lizenz und Hash.
2. Der Lieferant nennt einen Kontakt für Schwachstellen: [E-Mail oder Webadresse].
3. Der Lieferant informiert uns innerhalb von [Anzahl] Stunden, nachdem er erfahren hat, dass eine Schwachstelle der Komponente aktiv ausgenutzt wird oder ein schwerwiegender Vorfall sie betrifft.
4. Wird zu einer Komponente der SBOM eine Schwachstelle bekannt, erklärt der Lieferant innerhalb von [Anzahl] Arbeitstagen, ob das Produkt betroffen ist und warum, möglichst als VEX-Datei.
5. Der Lieferant stellt bis zum [Datum] ohne Mehrkosten Sicherheitsaktualisierungen bereit und nennt, was jede behebt.
6. Der Lieferant kündigt [Anzahl] Monate vorher an, wenn er die Unterstützung beendet, die Wartung an andere übergibt oder eine Version zurückzieht.
7. Der Lieferant bewahrt die SBOM jeder gelieferten Version [Anzahl] Jahre auf und übermittelt sie auf Anfrage uns oder den Behörden.

Vereinbaren Sie bei Punkt 3 eine kurze Frist: Sobald Sie wissen, dass eine Schwachstelle Ihres Produkts ausgenutzt wird, haben Sie 24 Stunden für [Ihre eigene Frühwarnung](/guides/artikel-14-enisa-meldung-24-stunden-cra). Zu Punkt 7: Ihre technische Dokumentation wird mindestens zehn Jahre aufbewahrt (Artikel 13 Absatz 13).

Ein Open-Source-Projekt ohne Vertrag schuldet Ihnen nichts davon. Prüfen Sie die Komponente dann selbst und halten Sie fest, was Sie angesehen haben. Dieser Text ist ein Ausgangspunkt und keine Rechtsberatung: Lassen Sie ihn von der Person prüfen, die Ihre Verträge betreut.

## Ergebnis prüfen {#check}

1. Name und Version des Produkts sind ausgefüllt.
2. Jede Komponente hat eine Version und eine Paket-URL (`purl`). Ohne sie ist die Suche nach Schwachstellen unzuverlässig.
3. Die Zahl der Komponenten passt zum Projekt.
4. Datum und Version stimmen mit der Auslieferung überein.

Öffnen Sie die Datei dann im [Scanner](/#scanner). Er prüft auch die Datei selbst: welche Angaben fehlen und welche Komponenten außerhalb des Abhängigkeitsbaums stehen. Jede bekannte Schwachstelle braucht eine Entscheidung: aktualisieren, abmildern oder [erklären, warum das Produkt nicht betroffen ist](/guides/openvex-schwachstellen-begruenden-cra).

## Quellen {#sources}

- [Verordnung (EU) 2024/2847, Artikel 13 und Anhänge I und VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Werkzeuge von CycloneDX (auf Englisch)](https://cyclonedx.org/tool-center/)
- [Spezifikationen von SPDX (auf Englisch)](https://spdx.dev/use/specifications/)
