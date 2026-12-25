---
slug: anhang-vii-technische-dokumentation-cra
order: 2
group: annex-vii
title: CRA Anhang VII: technische Dokumentation für Software erstellen
description: Die acht Teile der Unterlagen, was ein Softwareteam jeweils beiträgt und welche Lücken vor der Unterschrift auffallen sollten.
updated: 2026-12-24
---
Die technische Dokumentation zeigt, dass Ihr Produkt die Anforderungen aus Anhang I des Cyber Resilience Act erfüllt. Sie wird weder veröffentlicht noch unaufgefordert verschickt. Sie bewahren sie auf und legen sie vor, wenn eine Marktüberwachungsbehörde danach fragt.

Sie muss vorliegen, bevor das Produkt in Verkehr gebracht wird. Die Pflicht gilt ab dem 11. Dezember 2027. Aufzubewahren sind die Unterlagen mindestens zehn Jahre oder über den Unterstützungszeitraum, falls dieser länger ist (Artikel 13 Absatz 13).

Als Ausgangspunkt können Sie unsere [kostenlose Gliederung zu Anhang VII](/downloads/annex-vii-outline.md) verwenden, eine englische Textdatei mit den acht Teilen und den zugehörigen Fragen.

## Die acht Teile {#teile}

| Teil | Was verlangt wird | Was ein Softwareteam meist beiträgt |
|---|---|---|
| 1 | Allgemeine Beschreibung | Zweckbestimmung, für die Konformität relevante Versionen, Nutzerinformationen nach Anhang II |
| 2 | Konzeption, Entwicklung und Behandlung von Schwachstellen | Architektur, SBOM, Offenlegungsregelung, sichere Verteilung von Updates |
| 3 | Bewertung der Cybersicherheitsrisiken | Bedrohungen und die Anwendung jeder Anforderung aus Anhang I |
| 4 | Unterstützungszeitraum | Angaben, auf denen seine Dauer beruht |
| 5 | Angewandte Normen | Harmonisierte Normen, gemeinsame Spezifikationen oder eigene Lösungen |
| 6 | Prüfberichte | Ergebnisse, die die Konformität belegen |
| 7 | EU-Konformitätserklärung | Eine Kopie der Erklärung |
| 8 | SBOM auf Verlangen | Die SBOM nach begründetem Antrag einer Behörde |

## Beginnen Sie mit der Risikobewertung {#risiken}

Teil 3 bestimmt den Inhalt der übrigen Teile. Eine brauchbare Bewertung nennt, was das Produkt schützt, wer es auf welchem Weg angreifen könnte und was Sie dagegen getan haben.

Gehen Sie die dreizehn Punkte aus Anhang I Teil I Nummer 2 einzeln durch: sichere Standardkonfiguration, Zugriffsschutz, Verschlüsselung, Datenminimierung, Protokollierung, sichere Löschung und die weiteren. Trifft ein Punkt nicht zu, halten Sie den Grund fest. Ein leeres Feld sieht aus, als hätte es niemand geprüft.

## Die tatsächliche Architektur beschreiben {#architektur}

Bei einem kleinen Produkt genügen oft ein Diagramm und zwei Seiten Text. Nehmen Sie auch die Teile auf, die auf Ihren Servern laufen, wenn das Produkt ohne sie eine Funktion verliert. Diese Datenfernverarbeitung gehört zum Produkt (Artikel 3 Nummer 2).

## SBOM und Schwachstellen {#sbom}

Verlangt wird eine Software-Stückliste in einem gängigen, maschinenlesbaren Format, die mindestens die Abhängigkeiten der obersten Ebene enthält. Erzeugen Sie sie beim Build, bewahren Sie für jede Version eine auf und notieren Sie den Ablageort. Die [Befehle je Programmiersprache](/guides/sbom-erstellen-nach-programmiersprache-cra) finden Sie in einer eigenen Anleitung.

Dazu gehören die Regelung zur koordinierten Offenlegung, ein Nachweis, dass der Sicherheitskontakt funktioniert, und eine Beschreibung, wie Nutzer Updates erhalten und prüfen.

## Unterstützungszeitraum {#unterstuetzung}

Er muss die erwartete Nutzungsdauer widerspiegeln und beträgt mindestens fünf Jahre, sofern keine kürzere Nutzung zu erwarten ist. Halten Sie fest, was Sie berücksichtigt haben: Erwartungen der Nutzer, ähnliche Produkte, Lebensdauer der Komponenten.

## Häufige Lücken {#luecken}

- Die Unterlagen beschreiben Version 1.0, verkauft wird 3.2.
- Die SBOM wurde einmal von Hand exportiert und passt zu keiner Version.
- Prüfberichte melden „bestanden“ ohne Datum, Version oder Umfang.
- Die Risikobewertung behandelt das Firmennetz und nicht das Produkt.
- Niemand weiß, wer das Dokument freigegeben hat.

## Kleine Unternehmen {#kleine}

Kleinst- und Kleinunternehmen dürfen ein vereinfachtes Format nutzen, das die Kommission festlegen soll (Artikel 33 Absatz 5). Vereinfacht wird die Form. Die Anforderungen an das Produkt bleiben gleich.

Danach folgt die [EU-Konformitätserklärung](/guides/anhang-v-eu-konformitaetserklaerung-cra).

## Quellen {#quellen}

- [Verordnung (EU) 2024/2847, Artikel 13, 31 und 33, Anhänge I, II und VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
