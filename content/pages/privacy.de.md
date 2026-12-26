---
title: Datenschutz
description: Was in Ihrem Browser bleibt, welche Dienste beim Scannen eine Anfrage erhalten und wie Besuche gezählt werden.
updated: 2026-12-26
---
CRAComply hat keine Konten, keine Werbung und keine eigenen Cookies. Ihre Dateien werden in Ihrem Browser gelesen und nicht auf einen Server von CRAComply hochgeladen. Wenn Sie auf „In meinem Code nachsehen“ klicken, werden dort auch die Codedateien des gewählten Ordners gelesen, aber weder gesendet noch gespeichert. Verantwortlich ist der im [Impressum](/legal-de) genannte Anbieter.

## Was in Ihrem Browser bleibt {#browser}

Das Werkzeug speichert Produkte, Scanverlauf (mit der Paketliste der letzten Scans), Antworten des Assistenten, Sprache, Farbschema und Offline-Modus im lokalen Speicher des Browsers. Diese Daten bleiben auf Ihrem Gerät, bis Sie sie im Werkzeug löschen oder die Websitedaten im Browser entfernen. Wer dasselbe Browserprofil nutzt, kann sie sehen.

## Was beim Scannen gesendet wird {#services}

Ein Scan braucht öffentliche Datenbanken. Ihr Browser fragt sie direkt ab. Deshalb erhält jeder Dienst auch Ihre IP-Adresse und die üblichen technischen Daten einer Webanfrage.

| Dienst | Was er erhält | Zweck |
|---|---|---|
| `api.osv.dev` (Google) | Namen und Versionen Ihrer Abhängigkeiten, außer den als private Pakete eingetragenen | Bekannte Schwachstellen finden |
| `api.first.org` (FIRST) | Schwachstellenkennungen (CVE) | Wahrscheinlichkeit einer Ausnutzung anzeigen |
| `api.deps.dev` (Google) | Paketnamen, außer privaten | Prüfen, ob sie noch gepflegt werden, nur wenn Sie die Schaltfläche drücken |
| `api.github.com` und `raw.githubusercontent.com` (GitHub) | Die eingegebene Repository-Adresse | Nur beim Scan eines öffentlichen Repositorys |

Dateiinhalte, Firmendaten und Dokumententwürfe werden nicht gesendet. Sind die Namen Ihrer Abhängigkeiten vertraulich, schalten Sie den Offline-Modus ein. Dann unterbleiben diese Anfragen, und das Werkzeug zeigt nur, was es mit seiner lokalen Kopie des CISA-Katalogs prüfen kann.

## Hosting und Besuchszahlen {#hosting}

Die Website liegt auf Cloudflare Pages. Cloudflare verarbeitet Ihre IP-Adresse und Anfragedaten, um Seiten auszuliefern und die Website zu schützen. Cloudflare Web Analytics zählt Besuche und Ladezeiten über `cloudflareinsights.com`. Der Dienst setzt keine Cookies und verfolgt Sie nicht über andere Websites hinweg.

Rechtsgrundlage ist das berechtigte Interesse an einer sicheren Website und an der Kenntnis ihrer Nutzung (Artikel 6 Absatz 1 Buchstabe f DSGVO). Einige Anbieter sitzen in den USA. Die Garantien für die Übermittlung stehen in deren Bedingungen.

## Wenn Sie das Pro Kit kaufen {#purchase}

Der Verkauf läuft über Polar.sh. Dort werden die Angaben für Zahlung, Steuer und Rechnung nach der eigenen Datenschutzerklärung erhoben. CRAComply erhält die Bestelldaten, etwa Name, E-Mail und Land, und nutzt sie für die Lieferung, für Rückfragen und für steuerliche Pflichten. Kartennummern werden nie weitergegeben.

Verkäufer im Bezahlvorgang ist Polar Software, Inc. als Wiederverkäufer. Rechtsgrundlagen für unsere Nutzung der Bestelldaten sind die Vertragserfüllung und gesetzliche Pflichten (Artikel 6 Absatz 1 Buchstaben b und c DSGVO).

## Wenn Sie uns schreiben {#messages}

Wenn Sie eine E-Mail senden, werden Ihre Adresse und Ihre Angaben nur für die Antwort genutzt. Rechtsgrundlage ist das berechtigte Interesse, Ihre Nachricht zu bearbeiten, oder bei Fragen zu einem Kauf der Vertrag (Artikel 6 Absatz 1 Buchstaben f und b DSGVO). Das Postfach liegt bei der Proton AG in der Schweiz, deren Datenschutz die Europäische Kommission als angemessen anerkennt. Senden Sie keine Passwörter, Zugangsschlüssel oder Einzelheiten zu Schwachstellen per E-Mail. Ihre Daten werden nicht verkauft und weder für Werbung noch für automatisierte Entscheidungen über Sie genutzt.

## Wie lange Daten gespeichert werden {#retention}

- **In Ihrem Browser:** bis Sie sie löschen.
- **Nachrichten:** solange es für Ihre Anfrage und mögliche daraus folgende Ansprüche nötig ist.
- **Bestelldaten:** solange Steuer- und Verbraucherrecht es verlangen.
- **Technische Anfragen und Besuchszahlen:** Jeder Anbieter wendet eigene Fristen an. CRAComply speichert keine Kopie Ihrer IP-Adresse.

## Ihre Rechte {#rights}

Sie können Auskunft, Berichtigung, Löschung, Einschränkung und Übertragbarkeit Ihrer Daten verlangen und der Nutzung widersprechen. Schreiben Sie an die Adresse im [Impressum](/legal-de#contact). Sie können sich auch bei der zuständigen Datenschutzbehörde beschweren.
