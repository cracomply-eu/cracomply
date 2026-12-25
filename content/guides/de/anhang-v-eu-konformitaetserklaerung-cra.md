---
slug: anhang-v-eu-konformitaetserklaerung-cra
order: 3
group: annex-v
title: CRA Anhang V: die EU-Konformitätserklärung richtig ausfüllen
description: Die acht Pflichtangaben, die Bewertung, die vorher nötig ist, und Fehler, durch die eine Erklärung ihren Wert verliert.
updated: 2026-12-24
---
Mit der EU-Konformitätserklärung erklärt der Hersteller in eigener Verantwortung, dass sein Produkt den Cyber Resilience Act erfüllt. Wer sie ausstellt, übernimmt diese Verantwortung. Sie ist für Produkte erforderlich, die ab dem 11. Dezember 2027 in Verkehr gebracht werden.

Sie ist der letzte Schritt. Vorher kommen die Risikobewertung, die [technische Dokumentation](/guides/anhang-vii-technische-dokumentation-cra) und die Konformitätsbewertung. Ohne diese Grundlagen erklären Sie etwas, das Sie nicht belegen können.

## Die acht Angaben {#angaben}

1. **Produkt.** Name, Typ und alle Angaben, die es eindeutig kennzeichnen. Bei Software gehört die Version oder der Versionsbereich dazu.
2. **Hersteller.** Name und Anschrift, oder die des Bevollmächtigten.
3. **Verantwortung.** Die Aussage, dass die Erklärung in alleiniger Verantwortung des Ausstellers abgegeben wird.
4. **Gegenstand.** Angaben, mit denen sich das Produkt zurückverfolgen lässt. Ein Foto ist möglich.
5. **Konformität.** Die Aussage, dass die einschlägigen Harmonisierungsvorschriften der Union erfüllt sind.
6. **Verweise.** Angewandte harmonisierte Normen, gemeinsame Spezifikationen oder Zertifizierungen.
7. **Notifizierte Stelle.** Falls beteiligt: Name, Kennnummer, Verfahren und Bescheinigung.
8. **Zusatzangaben.** Für wen unterzeichnet wird, Ort und Datum, Name, Funktion und Unterschrift.

Verlangen mehrere Rechtsakte der Union eine Erklärung für dasselbe Produkt, stellen Sie eine einzige aus, die alle abdeckt (Artikel 28).

## Welche Bewertung vorher nötig ist {#bewertung}

| Produkt | Verfahren |
|---|---|
| Nicht in Anhang III oder IV genannt | Selbstbewertung (Modul A) ist erlaubt. Das trifft auf die meiste Software zu |
| Wichtig, Klasse I | Selbstbewertung nur bei vollständiger Anwendung harmonisierter Normen, gemeinsamer Spezifikationen oder einer geeigneten Zertifizierung. Sonst mit Drittstelle |
| Wichtig, Klasse II | Drittstelle: Module B und C, Modul H oder ein geeignetes europäisches Zertifikat |
| Kritisch, Anhang IV | Europäisches Zertifikat, wenn ein delegierter Rechtsakt es verlangt. Sonst wie Klasse II |

Passwortmanager, VPN-Produkte und Browser gehören zum Beispiel zu Klasse I. Firewalls, Hypervisoren und Container-Laufzeitumgebungen gehören zu Klasse II.

Freie und quelloffene Software aus Anhang III kann jedes der Verfahren nutzen, wenn ihre technische Dokumentation öffentlich ist (Artikel 32 Absatz 5).

## Punkt 6 ohne harmonisierte Norm {#normen}

Nennen Sie keine Norm, nur weil sie verwandt klingt. ISO/IEC 27001 behandelt das Sicherheitsmanagement einer Organisation und begründet für ein Produkt keine Konformitätsvermutung nach dieser Verordnung. Prüfen Sie, ob die Fundstelle der Norm für den CRA im Amtsblatt veröffentlicht ist. Haben Sie keine angewandt, sagen Sie es und beschreiben Sie Ihre Lösungen in Teil 5 der technischen Dokumentation.

Die ersten beiden europäischen Normen für den CRA, EN 40000-1-1 (Begriffe) und EN 40000-1-2 (Grundsätze, Risikomanagement und Lebenszyklus), erschienen am 18. November 2026. Damit sind sie in diesem Sinne noch nicht harmonisiert: Am 24. Dezember 2026 hatten wir keine von beiden im Amtsblatt zitiert gefunden. Sie können sie als Methode nutzen und das angeben, ohne sich auf die Konformitätsvermutung zu berufen.

## Sprachen und Aufbewahrung {#sprachen}

Die Erklärung muss in den Sprachen vorliegen, die der jeweilige Mitgliedstaat verlangt. Dem Produkt können Sie den vollständigen Text beilegen oder eine vereinfachte Erklärung mit der genauen Internetadresse des vollständigen Textes.

Bewahren Sie sie mindestens zehn Jahre nach dem Inverkehrbringen auf, oder über den Unterstützungszeitraum, falls dieser länger ist. Aktualisieren Sie sie, wenn eine Produktänderung ihren Inhalt berührt.

## Fehler, die Sie vermeiden sollten {#fehler}

- Eine Produktreihe nennen statt der bewerteten Version.
- Einen Handelsnamen verwenden, der nicht mit dem Registereintrag übereinstimmt.
- Den Unterzeichner weglassen oder ohne Vertretungsbefugnis unterschreiben.
- Die Kennnummer einer notifizierten Stelle übernehmen, die nicht beteiligt war.
- Die CE-Kennzeichnung anbringen, bevor die Erklärung vorliegt.

Das [kostenlose Werkzeug](/?lang=de#workspace) erstellt aus Ihren Angaben einen Entwurf. Prüfen Sie ihn vor der Unterschrift.

## Quellen {#quellen}

- [Verordnung (EU) 2024/2847, Artikel 13, 28, 30 und 32, Anhänge III, IV, V und VI](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Seite der Kommission zu den CRA-Normen (Englisch)](https://digital-strategy.ec.europa.eu/en/policies/cra-standardisation)
