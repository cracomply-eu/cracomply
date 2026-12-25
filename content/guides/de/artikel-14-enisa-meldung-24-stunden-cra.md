---
slug: artikel-14-enisa-meldung-24-stunden-cra
order: 4
group: article-14
title: CRA Artikel 14: richtig melden in 24 Stunden, 72 Stunden und 14 Tagen
description: Wann die Frist beginnt, was jede Meldung enthält, wohin sie geht und was Sie Ihren Nutzern mitteilen.
updated: 2026-12-24
---
Artikel 14 ist der Teil des Cyber Resilience Act, der bereits gilt. Seit dem 11. September 2026 müssen Hersteller zweierlei melden: eine Schwachstelle ihres Produkts, die aktiv ausgenutzt wird, und einen schwerwiegenden Vorfall, der die Sicherheit des Produkts beeinträchtigt.

Das gilt auch für Produkte, die vor dem 11. Dezember 2027 verkauft wurden. Ältere Versionen, die noch im Einsatz sind, bleiben meldepflichtig, auch wenn der Rest der Verordnung für sie nicht gilt (Artikel 69 Absatz 3).

## Was zu melden ist {#was}

**Eine aktiv ausgenutzte Schwachstelle** liegt vor, wenn verlässliche Hinweise zeigen, dass ein böswilliger Akteur sie ohne Erlaubnis in einem System ausgenutzt hat. Eine veröffentlichte CVE allein genügt nicht, ein Machbarkeitsnachweis ebenso wenig. Ein hoher CVSS-Wert setzt die Frist nicht in Gang.

**Ein schwerwiegender Vorfall** beeinträchtigt die Fähigkeit des Produkts, sensible oder wichtige Daten oder Funktionen zu schützen, oder kann sie beeinträchtigen. Dazu zählt auch ein Vorfall, durch den Schadcode im Produkt oder in den Systemen der Nutzer ausgeführt wurde oder ausgeführt werden kann. Typische Beispiele sind ein kompromittierter Build-Server oder ein gestohlener Signaturschlüssel. Wählen Sie im kostenlosen Werkzeug im [Rechner zu Artikel 14](/?lang=de#kev-tracker) „Schwerwiegender Vorfall“: „Ist es ein schwerwiegender Vorfall?“ geht beide Fälle durch.

Steht eine Komponente, die Sie ausliefern, im CISA-Katalog ausgenutzter Schwachstellen, untersuchen Sie das noch am selben Tag. Sie müssen dann noch klären, ob Ihr Produkt die betroffene Version enthält und ob sich die Schwachstelle darin ausnutzen lässt.

Die Leitlinien der Kommission vom November 2026 klären die häufigste Frage. Eine Meldung ist nicht vorgeschrieben, wenn sich die Schwachstelle in Ihrem Produkt nicht ausnutzen lässt, etwa weil der anfällige Code nie erreicht wird, oder wenn sie in Ihrem Produkt nicht ausgenutzt wurde. Behandeln müssen Sie sie trotzdem. Informieren Sie außerdem die Person oder Organisation, die die Komponente pflegt, sofern diese nicht schon Bescheid weiß. Das [kostenlose Werkzeug](/?lang=de#kev-tracker) stellt diese Fragen nacheinander unter „Müssen Sie melden?“.

Zwei weitere Punkte aus denselben Leitlinien:

- Wussten Sie schon vor dem 11. September 2026, dass eine Schwachstelle ausgenutzt wird, müssen Sie sie danach nicht melden. Erfahren Sie erst später von der Ausnutzung, müssen Sie melden, auch wenn die Schwachstelle selbst alt ist.
- Die Pflicht umfasst vor Dezember 2027 verkaufte Produkte und besteht nach dem Ende des Unterstützungszeitraums weiter.

## Die drei Fristen {#fristen}

| Schritt | Ausgenutzte Schwachstelle | Schwerwiegender Vorfall |
|---|---|---|
| Frühwarnung | 24 Stunden nach Kenntnis | 24 Stunden nach Kenntnis |
| Meldung | 72 Stunden nach Kenntnis | 72 Stunden nach Kenntnis |
| Abschlussbericht | 14 Tage, nachdem eine Korrektur oder Abhilfe verfügbar ist | Ein Monat nach der 72-Stunden-Meldung |

Die ersten beiden Fristen beginnen im selben Moment: wenn Sie Kenntnis erlangen. Nach den Leitlinien der Kommission ist das der Fall, wenn Sie nach einer sofortigen ersten Prüfung mit hinreichender Sicherheit davon ausgehen, dass eine Schwachstelle in Ihrem Produkt ausgenutzt wird oder ein schwerwiegender Vorfall es kompromittiert hat. Wer einem Verdacht nicht nachgeht, schiebt den Beginn damit nicht hinaus. Gezählt werden Stunden, nicht Arbeitsstunden: Was Sie am Freitagabend entdecken, ist am Samstagabend fällig. Die 14 Tage laufen nicht ab der Entdeckung, sondern ab dem Tag, an dem eine Korrektur- oder Abhilfemaßnahme verfügbar ist.

## Was jede Meldung enthält {#inhalt}

1. **Frühwarnung.** Das Portal verlangt einen Titel, eine Zusammenfassung, Name und Version des Produkts, das Datum der Kenntnisnahme und die Mitgliedstaaten, in denen das Produkt erhältlich ist. Bei einem Vorfall geben Sie auch an, ob Sie eine rechtswidrige oder böswillige Handlung vermuten.
2. **72-Stunden-Meldung.** Allgemeine Angaben zum Produkt, die allgemeine Art der Ausnutzung und der Schwachstelle, die von Ihnen getroffenen Maßnahmen und die Maßnahmen, die Nutzer treffen können. Geben Sie an, wie vertraulich die Informationen sind.
3. **Abschlussbericht.** Eine Beschreibung mit Schweregrad und Auswirkungen, was über die Angreifer bekannt ist, und Einzelheiten zum Sicherheitsupdate oder zu anderen Korrekturmaßnahmen.

Für die Frühwarnung brauchen Sie weder die Ursache noch die Lösung. Senden Sie, was das Portal verlangt, und ergänzen Sie den Rest in den nächsten Schritten. Die Felder entsprechen Version 1.8 des ENISA-Glossars vom 21. Dezember 2026. Verlangt das Portal etwas anderes, gilt das Portal.

## Wohin Sie melden {#wohin}

Meldungen laufen über die einheitliche Meldeplattform der ENISA, die seit dem 11. September 2026 geöffnet ist. Sie melden einmal. Die Meldung erreicht die ENISA und das koordinierende CSIRT des Landes, in dem Ihre Hauptniederlassung liegt. Das ist der Ort, an dem die Entscheidungen über die Cybersicherheit Ihrer Produkte überwiegend fallen.

Haben Sie keine Hauptniederlassung in der Union, richtet sich das Land nach Ihrem Bevollmächtigten, dann nach dem Einführer, dann nach dem Händler und zuletzt danach, wo die meisten Ihrer Nutzer sind.

ENISA veröffentlicht die [Liste der 27 koordinierenden CSIRTs](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/list-of-csirts-designated-as-coordinators) mit ihren Kontaktseiten. Der Artikel-14-Bereich von CRAComply öffnet die Seite des Landes, das Sie auswählen.

Das Portal finden Sie unter [portal.cra-srp.enisa.europa.eu](https://portal.cra-srp.enisa.europa.eu). Sie melden sich mit einem EU Login-Konto mit Zwei-Schritt-Verifizierung an und verfassen die Meldung auf Englisch. Freiwillige Meldungen werden noch nicht angenommen.

Jeder Hersteller hat auf der Plattform einen primären Vertreter, der bis zu 20 sekundäre hinzufügen kann, sobald das CSIRT ihn bestätigt hat. Solange diese Bestätigung aussteht, lassen sich schon bis zu 20 Meldungen senden. Eine API gibt es nicht: Gemeldet wird von Hand.

Ein Fehler wird in der nächsten Stufe berichtigt: Die 72-Stunden-Meldung ergänzt die Frühwarnung, der Abschlussbericht ergänzt beide. Nur das CSIRT, das eine Meldung erhalten hat, kann sie schließen oder für ungültig erklären. Wenden Sie sich an dieses CSIRT, wenn die Meldung nicht nötig war.

CRAComply sendet nichts an die Plattform. Der Fristenrechner für Artikel 14 berechnet die Fristen und zeigt die Fragen des Portals zu jedem Schritt, damit Sie die Antworten vorbereiten und kopieren können.

## Wenn die Plattform nicht funktioniert {#ausfall}

Die [häufig gestellten Fragen der ENISA](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions) (Stand 17. November 2026) nennen diese Reihenfolge:

1. Warten Sie, bis die Plattform wieder verfügbar ist, und reichen Sie die Meldung dann ein.
2. Wenn der Fall nicht warten kann, wenden Sie sich direkt an Ihr benanntes CSIRT.
3. Reichen Sie die Meldung danach in jedem Fall über die Plattform ein. Der Kontakt mit dem CSIRT ersetzt sie nicht.

Die ENISA sagt nicht, dass ein Ausfall die Fristen verlängert. Bewahren Sie einen Nachweis des Ausfalls auf, etwa einen Screenshot mit Datum und Uhrzeit, notieren Sie Ihre Versuche und halten Sie den Text zum Einfügen bereit. Einige Länder haben einen eigenen Weg: [Irland](https://ncsc.gov.ie/cra/) nimmt eine Warnung per E-Mail an, aber erst, wenn die ENISA den Ausfall der Plattform erklärt hat.

## Ihre Nutzer informieren {#nutzer}

Nach Artikel 14 Absatz 8 informieren Sie die betroffenen Nutzer und gegebenenfalls alle Nutzer über die Schwachstelle oder den Vorfall und darüber, wie sie das Risiko verringern können. Tun Sie das nicht rechtzeitig, kann das CSIRT es übernehmen. Bereiten Sie den Hinweis zusammen mit der 72-Stunden-Meldung vor, denn vieles davon ist gleich. Im Behebungsplan des Werkzeugs liefert die Schaltfläche „Kundenhinweis kopieren“ einen Text für den Anfang.

## Was Sie vorher bereithalten {#vorbereiten}

- Eine Person mit Vertretung, die über die Meldung entscheiden darf und auch am Wochenende erreichbar ist.
- Ein EU Login-Konto mit Zwei-Schritt-Verifizierung. Die ENISA rät, sich im Portal selbst erst zu registrieren, wenn es etwas zu melden gibt.
- Eine SBOM für jede noch genutzte Version, damit Sie in Minuten wissen, ob Sie eine Komponente ausliefern.
- Eine schriftliche Aufzeichnung, wann Sie Kenntnis erlangt haben und wer was entschieden hat.
- Eine öffentliche Kontaktadresse für Hinweise auf Schwachstellen.

## Kleine Unternehmen {#klein}

Für Kleinstunternehmen und kleine Unternehmen gelten dieselben Meldepflichten. Der Unterschied: Für eine verspätete 24-Stunden-Frühwarnung kann gegen sie kein Bußgeld verhängt werden (Artikel 64 Absatz 10 Buchstabe a). Die 72-Stunden-Meldung und der Abschlussbericht fallen nicht unter diese Ausnahme.

## Quellen {#quellen}

- [Verordnung (EU) 2024/2847, Artikel 3, 14, 64, 69 und 71](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Europäische Kommission: Leitlinien zur Anwendung des CRA, C/2026/6013, Randnummern 210 bis 229](https://eur-lex.europa.eu/eli/C/2026/6013/oj)
- [ENISA: Start der einheitlichen Meldeplattform (Englisch)](https://www.enisa.europa.eu/news/the-cra-single-reporting-platform-is-launched)
- [ENISA: Fragen und Antworten zur Plattform (Englisch)](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions)
- [ENISA: Glossar der Portalfelder (Englisch)](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/cra-srp-glossary2)
- [Europäische Kommission: Meldepflichten nach dem CRA (Englisch)](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)
