---
slug: plugins-apps-saas-cra-regels
order: 6
group: plugins
title: Plug-ins, apps en SaaS: vallen ze onder de CRA?
description: Hoe de verordening geldt voor WordPress-plug-ins, Shopify-apps, mobiele apps, open source en clouddiensten, met de vragen die per geval beslissen.
updated: 2026-12-24
---
De Cyber Resilience Act gaat over producten met digitale elementen: software en hardware die in het kader van een handelsactiviteit op de EU-markt wordt aangeboden en waarvan het gebruik een verbinding met een apparaat of netwerk omvat. Of je eronder valt, hangt af van twee vragen: is het een product, en is er een handelsactiviteit?

## Korte antwoorden {#quick}

| Wat je aanbiedt | Valt het er meestal onder? |
|---|---|
| Betaalde plug-in of betaald thema dat klanten installeren | Ja |
| Gratis plug-in met een betaalde versie | Ja, er is een handelsactiviteit |
| Gratis opensourceplug-in zonder verdienmodel | Nee |
| Mobiele app of desktopapp die je eigen server gebruikt | Ja, ook het serverdeel |
| Toepassing die alleen op jouw servers draait en in de browser wordt gebruikt | Meestal niet als product. NIS2 kan gelden |
| Website voor een klant | Meestal niet |
| Plug-in die voor één klant is geschreven | Mogelijk. Het hangt af van hoe je hem levert |

De rest van de gids legt uit waarom. Vraag in grensgevallen juridisch advies.

## Plug-ins en thema's {#plugins}

Een WordPress-plug-in is software die je levert om op het systeem van iemand anders te installeren. Verkoop je hem, dan ben je de fabrikant. Dat geldt ook als je hem onder je eigen naam verspreidt en iemand anders de code heeft geschreven.

De marktplaats waar je verkoopt, neemt je verplichtingen niet over. Een controle door de winkel is geen conformiteitsbeoordeling.

De meeste plug-ins staan niet op de lijsten van belangrijke of kritieke producten, dus zelfbeoordeling mag. Er zijn uitzonderingen: een plug-in met als kernfunctie het beheren van wachtwoorden, identiteiten of toegang, of het opsporen van schadelijke software, kan een belangrijk product van klasse I zijn.

## Winkelapps en SaaS {#saas}

Een toepassing die volledig op jouw servers draait en in de browser wordt gebruikt, is een dienst. Voor clouddiensten verwijzen de overwegingen van de verordening naar NIS2, dat vooral middelgrote en grote bedrijven betreft.

Dat verandert als je ook iets levert dat de klant installeert. Een thema-extensie, een connector, een mobiele app of een agent zijn producten. De server waarvan ze afhangen is dan **gegevensverwerking op afstand**: heb jij hem ontworpen, of iemand onder jouw verantwoordelijkheid, en verliest het product zonder die server een van zijn functies, dan hoort hij bij het product en moet hij aan de eisen voldoen (artikel 3, punt 2).

Een Shopify-app die een script in de winkel plaatst, vraagt dus een nauwkeuriger onderzoek dan een gewoon webdashboard.

## Vrije en opensourcesoftware {#open-source}

Code publiceren maakt je geen fabrikant. Volgens de overwegingen wijzen deze punten op een handelsactiviteit:

- Een prijs vragen voor de software.
- Voor ondersteuning meer vragen dan die je kost.
- De software gebruiken om aan een andere dienst of een ander platform te verdienen.
- Persoonsgegevens eisen om andere redenen dan beveiliging, compatibiliteit of interoperabiliteit.
- Donaties aannemen die hoger zijn dan de kosten, met de bedoeling winst te maken.

Bijdragen aan een project dat iemand anders verkoopt, maakt je niet verantwoordelijk voor dat product. Het bedrijf dat je component inbouwt, moet zelf controles uitvoeren (artikel 13, lid 5).

## Wat te doen als je eronder valt {#steps}

1. Publiceer een contactadres voor kwetsbaarheden en een kort openbaarmakingsbeleid.
2. Maak voor elke versie een [SBOM](/guides/sbom-maken-per-programmeertaal-cra). Een plug-in bevat vaak zowel PHP- als JavaScript-bibliotheken: neem ze allebei op.
3. Bied beveiligingsupdates aan via een veilig kanaal, standaard automatisch waar dat zinvol is, en los van nieuwe functies waar dat technisch kan.
4. Vermeld tot wanneer je beveiligingsupdates levert. Het minimum is vijf jaar, tenzij het product naar verwachting korter wordt gebruikt.
5. Bereid je voor om [binnen 24 en 72 uur te melden](/guides/artikel-14-melden-enisa-24-uur-cra). Dit geldt al.
6. Maak vóór 11 december 2027 de [technische documentatie](/guides/bijlage-vii-technische-documentatie-cra) en de [verklaring](/guides/bijlage-v-eu-conformiteitsverklaring-cra) af.

## Verkopen van buiten de Unie {#outside}

De verordening kijkt waar het product wordt aangeboden, niet waar jij gevestigd bent. Wie in een ander land ontwikkelt en een plug-in verkoopt aan klanten in de Unie, heeft dezelfde verplichtingen.

## Bronnen {#sources}

- [Verordening (EU) 2024/2847, artikelen 2, 3 en 13, overwegingen 11, 12, 15 en 18, bijlage III](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
