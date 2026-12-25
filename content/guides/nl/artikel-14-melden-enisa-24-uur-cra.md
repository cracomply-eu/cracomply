---
slug: artikel-14-melden-enisa-24-uur-cra
order: 4
group: article-14
title: Artikel 14 van de CRA: melden binnen 24 uur, 72 uur en 14 dagen
description: Wanneer de termijn begint, wat er in elke melding staat, waar je haar indient en wat je je gebruikers vertelt.
updated: 2026-12-24
---
Artikel 14 is het deel van de Cyber Resilience Act dat al geldt. Sinds 11 september 2026 moet een fabrikant twee dingen melden: een kwetsbaarheid in het product die actief wordt uitgebuit, en een ernstig incident dat de beveiliging van het product raakt.

Dat geldt ook voor producten die vóór 11 december 2027 zijn verkocht. Oudere versies die nog in gebruik zijn, blijven onder de meldplicht vallen, ook als de rest van de verordening er niet voor geldt (artikel 69, lid 3).

## Wat je moet melden {#wat}

**Een actief uitgebuite kwetsbaarheid** is een kwetsbaarheid waarvoor betrouwbare aanwijzingen bestaan dat een kwaadwillende haar zonder toestemming in een systeem heeft gebruikt. Een gepubliceerde CVE is niet genoeg, een proof of concept ook niet. Een hoge CVSS-score laat de termijn niet ingaan.

**Een ernstig incident** raakt het vermogen van het product om gevoelige of belangrijke gegevens of functies te beschermen, of kan dat raken. Het kan ook een incident zijn waardoor schadelijke code in het product of in de systemen van gebruikers is uitgevoerd of kan worden uitgevoerd. Een gehackte buildserver en een gestolen ondertekeningssleutel zijn typische voorbeelden. Kies in de gratis tool bij de [rekenhulp voor artikel 14](/?lang=nl#kev-tracker) ‘Ernstig incident’: ‘Is het een ernstig incident?’ loopt beide gevallen langs.

Staat een component die je levert in de CISA-catalogus van uitgebuite kwetsbaarheden, onderzoek het dan dezelfde dag. Je moet dan nog vaststellen of je product de getroffen versie bevat en of de kwetsbaarheid daarin te misbruiken is.

De richtsnoeren van de Commissie van november 2026 nemen de meest voorkomende twijfel weg. Melden is niet verplicht als de kwetsbaarheid in jouw product niet te misbruiken is, bijvoorbeeld omdat de kwetsbare code nooit wordt bereikt, of als ze in jouw product niet is misbruikt. Je moet haar wel behandelen, en de persoon of organisatie die de component onderhoudt inlichten als die het nog niet weet. De [gratis tool](/?lang=nl#kev-tracker) stelt deze vragen één voor één onder ‘Moet u melden?’.

Nog twee punten uit dezelfde richtsnoeren:

- Wist je vóór 11 september 2026 al dat een kwetsbaarheid werd uitgebuit, dan hoef je haar daarna niet te melden. Hoor je pas na die datum van de uitbuiting, dan moet het wel, ook als de kwetsbaarheid zelf oud is.
- De plicht omvat producten die vóór december 2027 zijn verkocht en loopt door na het einde van de ondersteuningsperiode.

## De drie termijnen {#termijnen}

| Stap | Uitgebuite kwetsbaarheid | Ernstig incident |
|---|---|---|
| Vroegtijdige waarschuwing | 24 uur nadat je ervan op de hoogte bent | 24 uur nadat je ervan op de hoogte bent |
| Melding | 72 uur nadat je ervan op de hoogte bent | 72 uur nadat je ervan op de hoogte bent |
| Eindverslag | 14 dagen nadat er een correctie of beperkende maatregel is | Eén maand na de melding van 72 uur |

De eerste twee termijnen beginnen op hetzelfde moment: als je op de hoogte bent. Volgens de richtsnoeren van de Commissie is dat zo als je na een onmiddellijke eerste beoordeling met een redelijke mate van zekerheid weet dat een kwetsbaarheid in je product wordt uitgebuit, of dat een ernstig incident het product heeft aangetast. Een vermoeden laten liggen stelt het begin niet uit. Het zijn uren, geen werkuren: wat je vrijdagavond ontdekt, moet zaterdagavond binnen zijn. De 14 dagen lopen niet vanaf de ontdekking, maar vanaf de dag waarop er een corrigerende of beperkende maatregel is.

## Wat er in elke melding staat {#inhoud}

1. **Vroegtijdige waarschuwing.** Het portaal vraagt een titel, een samenvatting, de naam en versie van het product, de datum waarop je op de hoogte was en de lidstaten waar het product verkrijgbaar is. Bij een incident ook of je een onrechtmatige of kwaadwillige daad vermoedt.
2. **Melding van 72 uur.** Algemene informatie over het product, de algemene aard van de uitbuiting en van de kwetsbaarheid, de maatregelen die je hebt genomen en de maatregelen die gebruikers kunnen nemen. Geef aan hoe gevoelig de informatie is.
3. **Eindverslag.** Een beschrijving met ernst en gevolgen, wat er bekend is over wie de kwetsbaarheid heeft uitgebuit, en de details van de beveiligingsupdate of een andere corrigerende maatregel.

Voor de vroegtijdige waarschuwing heb je de oorzaak en de oplossing niet nodig. Stuur wat het portaal vraagt en vul de rest in de volgende stappen aan. Deze velden volgen versie 1.8 van de woordenlijst van ENISA, van 21 december 2026. Vraagt het portaal iets anders, volg dan het portaal.

## Waar je meldt {#waar}

Meldingen lopen via het centrale meldingsplatform van ENISA, dat op 11 september 2026 is geopend. Je meldt één keer. De melding komt aan bij ENISA en bij het CSIRT dat als coördinator is aangewezen in het land van je hoofdvestiging. Dat is de plaats waar de meeste beslissingen over de cyberbeveiliging van je producten worden genomen.

Heb je geen hoofdvestiging in de Unie, dan volgt het land uit je gemachtigde, daarna uit de importeur, daarna uit de distributeur en ten slotte uit de plaats waar de meeste van je gebruikers zijn.

ENISA publiceert de [lijst van de 27 coördinerende CSIRT's](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/list-of-csirts-designated-as-coordinators) met hun contactpagina's. Het artikel 14-scherm van CRAComply opent die van het land dat je kiest.

Het portaal staat op [portal.cra-srp.enisa.europa.eu](https://portal.cra-srp.enisa.europa.eu). Je logt in met een EU Login-account met verificatie in twee stappen en je schrijft de melding in het Engels. Vrijwillige meldingen worden nog niet aangenomen.

Elke fabrikant heeft op het platform één primaire vertegenwoordiger, die tot 20 secundaire kan toevoegen zodra het CSIRT die primaire heeft gecontroleerd. Zolang die controle loopt, kun je al tot 20 meldingen insturen. Er is geen API: melden gaat met de hand.

Een fout herstel je in de volgende stap: de melding na 72 uur vult de vroegtijdige waarschuwing aan en het eindverslag vult beide aan. Alleen het CSIRT dat een melding heeft ontvangen kan die sluiten of ongeldig maken, dus neem contact op met dat CSIRT als de melding niet nodig was.

CRAComply stuurt niets naar het platform. De termijncalculator voor artikel 14 berekent de termijnen en toont per stap de vragen van het portaal, zodat je de antwoorden kunt voorbereiden en kopiëren.

## Als het platform niet werkt {#storing}

De [veelgestelde vragen van ENISA](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions) (bijgewerkt op 17 november 2026) geven deze volgorde:

1. Wacht tot het platform weer beschikbaar is en dien de melding dan in.
2. Kan het geval niet wachten, neem dan rechtstreeks contact op met je aangewezen CSIRT.
3. Dien de melding daarna in elk geval in via het platform. Contact met het CSIRT vervangt die niet.

ENISA zegt niet dat een storing de termijnen verlengt. Bewaar bewijs van de storing, bijvoorbeeld een schermafbeelding met datum en tijd, noteer wanneer je het hebt geprobeerd en houd de tekst klaar om te plakken. Sommige landen hebben een eigen route: [Ierland](https://ncsc.gov.ie/cra/) accepteert een waarschuwing per e-mail, alleen nadat ENISA het platform offline heeft verklaard.

## Je gebruikers inlichten {#gebruikers}

Artikel 14, lid 8, vraagt je de getroffen gebruikers, en zo nodig alle gebruikers, te informeren over de kwetsbaarheid of het incident en over wat zij kunnen doen om het risico te verkleinen. Doe je dat niet op tijd, dan kan het CSIRT het voor je doen. Bereid het bericht tegelijk met de melding van 72 uur voor, want veel van de inhoud is hetzelfde. In het herstelplan van de tool geeft de knop ‘Klantbericht kopiëren’ je een tekst om mee te beginnen.

## Wat je vooraf klaar hebt {#voorbereiden}

- Een persoon en een vervanger die over melden mogen beslissen en ook in het weekend bereikbaar zijn.
- Een EU Login-account met verificatie in twee stappen. ENISA raadt aan je pas op het portaal zelf te registreren als je iets te melden hebt.
- Een SBOM voor elke versie die nog in gebruik is, zodat je binnen enkele minuten weet of je een component levert.
- Een schriftelijke vastlegging van wanneer je op de hoogte was en wie wat heeft besloten.
- Een openbaar contactadres voor meldingen van kwetsbaarheden.

## Kleine bedrijven {#klein}

Micro- en kleine ondernemingen hebben dezelfde meldplichten. Het verschil is dat ze geen boete kunnen krijgen voor het missen van de waarschuwing van 24 uur (artikel 64, lid 10, punt a). De melding van 72 uur en het eindverslag vallen niet onder die uitzondering.

## Bronnen {#bronnen}

- [Verordening (EU) 2024/2847, artikelen 3, 14, 64, 69 en 71](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Europese Commissie: richtsnoeren voor de toepassing van de CRA, C/2026/6013, punten 210 tot en met 229](https://eur-lex.europa.eu/eli/C/2026/6013/oj)
- [ENISA: opening van het centrale meldingsplatform (Engels)](https://www.enisa.europa.eu/news/the-cra-single-reporting-platform-is-launched)
- [ENISA: vragen en antwoorden over het platform (Engels)](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions)
- [ENISA: woordenlijst van de portaalvelden (Engels)](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/cra-srp-glossary2)
- [Europese Commissie: meldplichten van de CRA (Engels)](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)
