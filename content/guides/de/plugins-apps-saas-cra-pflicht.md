---
slug: plugins-apps-saas-cra-pflicht
order: 6
group: plugins
title: Plugins, Apps und SaaS: Gilt der CRA dafür?
description: Wie die Verordnung für WordPress-Plugins, Shopify-Apps, mobile Apps, Open Source und Cloud-Dienste gilt, mit den Fragen, die im Einzelfall entscheiden.
updated: 2026-12-24
---
Der Cyber Resilience Act gilt für Produkte mit digitalen Elementen: Software und Hardware, die im Rahmen einer Geschäftstätigkeit auf dem EU-Markt bereitgestellt wird und deren Nutzung eine Verbindung zu einem Gerät oder Netz umfasst. Ob Sie betroffen sind, hängt von zwei Fragen ab: Ist es ein Produkt, und liegt eine Geschäftstätigkeit vor?

## Kurze Antworten {#quick}

| Was Sie anbieten | In der Regel erfasst? |
|---|---|
| Kostenpflichtiges Plugin oder Theme, das Kunden installieren | Ja |
| Kostenloses Plugin mit Bezahlversion | Ja, es liegt eine Geschäftstätigkeit vor |
| Kostenloses Open-Source-Plugin ohne Monetarisierung | Nein |
| Mobile App oder Desktop-App, die Ihren eigenen Server nutzt | Ja, auch der Serverteil |
| Anwendung, die nur auf Ihren Servern läuft und im Browser genutzt wird | Meist nicht als Produkt. NIS2 kann gelten |
| Website für einen Kunden | Meist nicht |
| Plugin, das für einen einzelnen Kunden geschrieben wurde | Möglich. Es hängt davon ab, wie es bereitgestellt wird |

Der Rest des Leitfadens erklärt die Gründe. Lassen Sie sich in Grenzfällen rechtlich beraten.

## Plugins und Themes {#plugins}

Ein WordPress-Plugin ist Software, die zur Installation auf einem fremden System geliefert wird. Wenn Sie es verkaufen, sind Sie sein Hersteller. Das gilt auch, wenn Sie es unter Ihrem Namen vertreiben und jemand anderes den Code geschrieben hat.

Der Marktplatz, auf dem Sie es verkaufen, übernimmt Ihre Pflichten nicht. Eine Prüfung durch den Store ist keine Konformitätsbewertung.

Die meisten Plugins stehen nicht auf den Listen der wichtigen oder kritischen Produkte, eine Selbstbewertung ist also erlaubt. Es gibt Ausnahmen: Ein Plugin, dessen Kernfunktion die Verwaltung von Passwörtern, Identitäten oder Zugängen oder die Erkennung von Schadsoftware ist, kann ein wichtiges Produkt der Klasse I sein.

## Shop-Apps und SaaS {#saas}

Eine Anwendung, die vollständig auf Ihren Servern läuft und im Browser genutzt wird, ist ein Dienst. Für Cloud-Dienste verweisen die Erwägungsgründe der Verordnung auf NIS2, das vor allem mittlere und große Unternehmen betrifft.

Das ändert sich, wenn Sie zusätzlich etwas liefern, das der Kunde installiert. Eine Theme-Erweiterung, ein Konnektor, eine mobile App oder ein Agent sind Produkte. Der Server, von dem sie abhängen, ist dann **Datenfernverarbeitung**: Haben Sie ihn entwickelt, oder jemand unter Ihrer Verantwortung, und verliert das Produkt ohne ihn eine seiner Funktionen, gehört er zum Produkt und muss die Anforderungen erfüllen (Artikel 3 Nummer 2).

Eine Shopify-App, die ein Skript in den Shop einbettet, muss daher genauer geprüft werden als ein reines Web-Dashboard.

## Freie und quelloffene Software {#open-source}

Wer Code veröffentlicht, wird dadurch nicht zum Hersteller. Nach den Erwägungsgründen sprechen diese Punkte für eine Geschäftstätigkeit:

- Sie verlangen einen Preis für die Software.
- Sie berechnen für Support mehr, als er Sie kostet.
- Sie verdienen damit über einen anderen Dienst oder eine andere Plattform Geld.
- Sie verlangen personenbezogene Daten aus anderen Gründen als Sicherheit, Kompatibilität oder Interoperabilität.
- Sie nehmen Spenden an, die die Kosten übersteigen, und wollen damit Gewinn erzielen.

Beiträge zu einem Projekt, das jemand anderes verkauft, machen Sie nicht für dessen Produkt verantwortlich. Das Unternehmen, das Ihre Komponente integriert, muss sie selbst prüfen (Artikel 13 Absatz 5).

## Was zu tun ist, wenn Sie betroffen sind {#steps}

1. Veröffentlichen Sie eine Kontaktadresse für Schwachstellen und eine kurze Richtlinie zur Offenlegung.
2. Erstellen Sie für jede Version eine [SBOM](/guides/sbom-erstellen-nach-programmiersprache-cra). Ein Plugin enthält oft PHP- und JavaScript-Bibliotheken: Nehmen Sie beide auf.
3. Stellen Sie Sicherheitsupdates über einen sicheren Kanal bereit, standardmäßig automatisch, wo das sinnvoll ist, und getrennt von neuen Funktionen, wo das technisch möglich ist.
4. Geben Sie an, bis wann Sie Sicherheitsupdates liefern. Das Minimum sind fünf Jahre, außer das Produkt wird voraussichtlich kürzer genutzt.
5. Bereiten Sie sich darauf vor, [innerhalb von 24 und 72 Stunden zu melden](/guides/artikel-14-enisa-meldung-24-stunden-cra). Das gilt bereits.
6. Stellen Sie vor dem 11. Dezember 2027 die [technische Dokumentation](/guides/anhang-vii-technische-dokumentation-cra) und die [Erklärung](/guides/anhang-v-eu-konformitaetserklaerung-cra) fertig.

## Verkauf von außerhalb der Union {#outside}

Für die Verordnung zählt, wo das Produkt bereitgestellt wird, nicht wo Sie Ihren Sitz haben. Wer in einem anderen Land entwickelt und ein Plugin an Kunden in der Union verkauft, hat dieselben Pflichten.

## Quellen {#sources}

- [Verordnung (EU) 2024/2847, Artikel 2, 3 und 13, Erwägungsgründe 11, 12, 15 und 18, Anhang III](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
