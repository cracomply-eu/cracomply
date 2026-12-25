---
slug: openvex-schwachstellen-begruenden-cra
order: 8
group: openvex
title: OpenVEX: festhalten, dass eine Schwachstelle Ihr Produkt nicht betrifft
description: Die vier Status, die fünf zulässigen Begründungen, ein vollständiges Beispiel und wie VEX zu den Pflichten des CRA passt.
updated: 2026-12-24
---
Der Scan einer gewöhnlichen Anwendung liefert Dutzende Schwachstellen, und viele davon lassen sich in diesem Produkt nicht ausnutzen. VEX (Vulnerability Exploitability eXchange) hält diese Entscheidung so fest, dass Menschen und Werkzeuge sie lesen können. OpenVEX ist eines der einfachsten Formate dafür: eine kleine JSON-Datei.

Der Cyber Resilience Act nennt VEX nicht ausdrücklich. Er verlangt, Schwachstellen zu ermitteln, sie je nach Risiko unverzüglich zu behandeln und das zu dokumentieren (Anhang I Teil II). Eine VEX-Datei ist ein guter Weg, diesen Nachweis aufzubewahren.

## Die vier Status {#status}

| Status | Bedeutung | Was Sie zusätzlich angeben |
|---|---|---|
| `not_affected` | Das Produkt ist über diese Schwachstelle nicht angreifbar | Eine Begründung oder eine Erklärung zur Auswirkung |
| `affected` | Das Produkt ist betroffen, es muss etwas geschehen | Was Nutzer tun sollen |
| `fixed` | Diese Version enthält die Korrektur | Nichts weiter |
| `under_investigation` | Sie wissen es noch nicht | Nichts weiter, aber bald aktualisieren |

## Die fünf Begründungen {#begruendungen}

- `component_not_present`: Die Komponente ist nicht im Produkt.
- `vulnerable_code_not_present`: Die Komponente ist da, aber ohne den verwundbaren Code, etwa weil er beim Bauen entfernt wurde.
- `vulnerable_code_not_in_execute_path`: Der Code ist da, und Ihr Produkt ruft ihn nie auf.
- `vulnerable_code_cannot_be_controlled_by_adversary`: Er wird ausgeführt, aber Angreifer erreichen ihn nicht mit eigenen Daten.
- `inline_mitigations_already_exist`: Eingebaute Schutzmaßnahmen stoppen den Angriff und lassen sich vom Nutzer nicht abschalten.

Die dritte wird am häufigsten verwendet und ist am häufigsten falsch. „Wir nutzen diese Funktion nicht“ genügt nicht, wenn eine andere Abhängigkeit sie nutzt. Prüfen Sie den Aufrufpfad oder verwenden Sie ein Werkzeug für die Erreichbarkeitsanalyse, und notieren Sie, wie Sie geprüft haben.

## Ein vollständiges Beispiel {#beispiel}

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
      "impact_statement": "Weder die Anwendung noch ihre Abhängigkeiten rufen lodash.template auf. Geprüft am 1. Dezember 2026 durch eine Suche im Produktionspaket."
    }
  ]
}
```

Die Produktkennung muss die Version enthalten. Eine Aussage zu 3.2.0 sagt nichts über 3.3.0.

## So arbeiten Sie damit {#ablauf}

1. Scannen Sie jede Veröffentlichung und listen Sie die gefundenen Schwachstellen auf.
2. Beginnen Sie bei allen mit `under_investigation`.
3. Entscheiden Sie nach Risiko: zuerst die bereits ausgenutzten, dann die mit hoher Ausnutzungswahrscheinlichkeit.
4. Halten Sie Entscheidung, Grund, Person und Datum fest.
5. Erhöhen Sie die Dokumentversion, sobald sich eine Aussage ändert, und bewahren Sie die alten Fassungen auf.
6. Prüfen Sie die Entscheidungen erneut, wenn sich der Code oder die Angaben zur Schwachstelle ändern.

## Was VEX nicht leistet {#grenzen}

Es ersetzt keine Korrektur. Anhang I verlangt, dass Produkte ohne bekannte ausnutzbare Schwachstellen bereitgestellt werden. Mit `affected` beginnt die Arbeit also erst.

Es ersetzt auch keine Meldung. Wird die Schwachstelle in Ihrem Produkt aktiv ausgenutzt, gelten die [Fristen des Artikels 14](/guides/artikel-14-enisa-meldung-24-stunden-cra), egal was in Ihrer VEX-Datei steht.

Und ein falsches `not_affected` ist schlimmer als keines, denn Ihre Kunden verlassen sich darauf.

Im [Scanner](/?lang=de#scanner) können Sie diese Entscheidung zu jeder Meldung festhalten. Das kostenpflichtige Pro Kit exportiert die Entscheidungen als OpenVEX-Entwurf, in dem nichts für Sie als nicht betroffen markiert wird. Diese Entscheidung liegt bei Ihnen.

## Quellen {#quellen}

- [Verordnung (EU) 2024/2847, Artikel 14 und Anhang I Teil II](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [OpenVEX-Spezifikation (Englisch)](https://github.com/openvex/spec)
- [CISA: Statusbegründungen für VEX (Englisch)](https://www.cisa.gov/sites/default/files/publications/VEX_Status_Justification_Jun22.pdf)
