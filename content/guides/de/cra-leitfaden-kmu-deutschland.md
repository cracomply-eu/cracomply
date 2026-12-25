---
slug: cra-leitfaden-kmu-deutschland
order: 1
group: sme
title: Cyber Resilience Act: Leitfaden für kleine Softwareunternehmen in Deutschland
description: Welche Produkte betroffen sind, was bereits gilt, was im Dezember 2027 hinzukommt und womit ein kleines Team anfängt.
updated: 2026-12-24
---
Die Verordnung (EU) 2024/2847, kurz CRA, legt Anforderungen an die Cybersicherheit von Software und Hardware fest, die in der Europäischen Union verkauft wird. Als Verordnung gilt sie in Deutschland unmittelbar.

Wenn Sie eine Anwendung, ein Plugin, ein Desktop-Programm oder ein vernetztes Gerät unter Ihrem Namen oder Ihrer Marke anbieten, sind Sie der Hersteller. Das gilt auch für ein Unternehmen mit zwei Personen.

## Ist Ihr Produkt betroffen? {#anwendungsbereich}

| Fall | In der Regel betroffen? |
|---|---|
| Kostenpflichtige Desktop- oder Mobil-App | Ja |
| Kostenloses Plugin mit Bezahlversion | Ja |
| Vernetztes Gerät mit eigener Firmware | Ja |
| Webdienst, der nur im Browser genutzt wird | Meist nicht. NIS-2 kann gelten |
| Server, ohne den Ihre App eine Funktion verliert | Ja, als Teil des Produkts |
| Open-Source-Projekt ohne Geschäftstätigkeit | Nein |

Die meiste Software steht nicht in den Listen der wichtigen oder kritischen Produkte (Anhänge III und IV). Dann dürfen Sie die Konformität selbst bewerten. Der [Klassifizierer](/?lang=de#classifier) gibt eine erste Einschätzung.

## Termine {#termine}

- **Seit dem 11. September 2026** müssen aktiv ausgenutzte Schwachstellen und schwerwiegende Sicherheitsvorfälle gemeldet werden. Das gilt auch für früher verkaufte Produkte.
- **Ab dem 11. Dezember 2027** gilt der Rest: grundlegende Anforderungen, technische Dokumentation, EU-Konformitätserklärung und CE-Kennzeichnung.

Sie können [diese Termine in Ihren Kalender übernehmen](/calendars/cra-milestones-de.ics) (.ics-Datei).

## Was bereits Pflicht ist: Meldungen {#meldungen}

Sobald Sie wissen, dass eine Schwachstelle in Ihrem Produkt aktiv ausgenutzt wird, laufen diese Fristen:

1. Frühwarnung innerhalb von 24 Stunden.
2. Meldung innerhalb von 72 Stunden mit allgemeinen Angaben und den getroffenen Maßnahmen.
3. Abschlussbericht spätestens 14 Tage, nachdem eine Korrektur oder Abhilfemaßnahme verfügbar ist.

Bei schwerwiegenden Vorfällen folgt der Abschlussbericht innerhalb eines Monats nach der 72-Stunden-Meldung.

Sie melden einmal, über die einheitliche Meldeplattform der ENISA. Die Meldung erreicht auch das koordinierende CSIRT des Landes, in dem Ihre Hauptniederlassung liegt. Außerdem müssen Sie die betroffenen Nutzer informieren. Alle Schritte stehen im [Leitfaden zu Artikel 14](/guides/artikel-14-enisa-meldung-24-stunden-cra).

## Fünf Aufgaben für den Anfang {#anfang}

1. **Sicherheitskontakt veröffentlichen**, dazu eine kurze Regelung zur koordinierten Offenlegung von Schwachstellen.
2. **Software-Stückliste (SBOM) erzeugen**, und zwar für jede Version, und zusammen mit der Version aufbewahren.
3. **Zuständigkeit festlegen:** Wer meldet, und wer vertritt diese Person im Urlaub? Richten Sie den Zugang zur Plattform vorher ein.
4. **Unterstützungszeitraum bestimmen.** Er beträgt mindestens fünf Jahre, außer das Produkt wird voraussichtlich kürzer genutzt. Das Enddatum muss beim Kauf erkennbar sein.
5. **Risiken bewerten** und mit den Anforderungen aus Anhang I abgleichen. Daraus ergibt sich die [technische Dokumentation](/guides/anhang-vii-technische-dokumentation-cra).

## Bußgelder und Erleichterungen {#bussgelder}

Die Obergrenze liegt bei 15 Millionen Euro oder 2,5 % des weltweiten Jahresumsatzes, je nachdem, welcher Betrag höher ist. Sie gilt für Verstöße gegen die grundlegenden Anforderungen und gegen die Artikel 13 und 14. Für andere Verstöße liegen die Grenzen bei 10 Millionen Euro oder 2 % und bei 5 Millionen Euro oder 1 %.

Kleinstunternehmen und kleine Unternehmen können für eine verspätete 24-Stunden-Frühwarnung nicht mit einem Bußgeld belegt werden. Die übrigen Fristen gelten auch für sie. Für die technische Dokumentation soll die Kommission ein vereinfachtes Formular bereitstellen.

## Hilfe in Deutschland {#hilfe}

Das Bundesamt für Sicherheit in der Informationstechnik (BSI) informiert über den CRA. Seine Technische Richtlinie TR-03183 beschreibt Anforderungen an Hersteller, Teil 2 behandelt die SBOM. Sie ist eine gute Arbeitshilfe, ersetzt aber keine harmonisierte Norm.

Die EU-Konformitätserklärung muss in den Sprachen vorliegen, die das jeweilige Land verlangt, in dem Sie verkaufen. Mehr dazu im [Leitfaden zu Anhang V](/guides/anhang-v-eu-konformitaetserklaerung-cra).

## Quellen {#quellen}

- [Verordnung (EU) 2024/2847, Artikel 2, 3, 13, 14, 33, 64 und 71](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [ENISA: einheitliche Meldeplattform (Englisch)](https://www.enisa.europa.eu/news/the-cra-single-reporting-platform-is-launched)
- [BSI: Cyber Resilience Act](https://www.bsi.bund.de/dok/cra)
