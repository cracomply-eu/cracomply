---
slug: cra-annex-vii-technical-documentation-checklist
order: 2
group: annex-vii
title: CRA Annex VII checklist: technical documentation for software
description: The eight parts of the technical file, what to write in each one for a software product, and the gaps to look for before you sign.
updated: 2026-12-23
---
The technical documentation is the file that shows how your product meets the essential requirements in Annex I. You do not publish it or send it to anyone by default. You keep it and hand it over when a market surveillance authority asks.

It has to exist before you place the product on the market. The obligation applies from 11 December 2027, and the file must be kept for at least ten years, or for the support period if that is longer (Article 13(13)).

You can start from our [free Annex VII outline](/downloads/annex-vii-outline.md), a plain text file with the eight parts and the questions each one has to answer.

## The eight parts {#parts}

| Part | What it asks for | What a software team usually provides |
|---|---|---|
| 1 | General description | Purpose, versions that affect compliance, user information from Annex II |
| 2 | Design, development and vulnerability handling | Architecture, data flows, SBOM, disclosure policy, how updates are distributed |
| 3 | Cybersecurity risk assessment | Threats, how each Annex I requirement applies, and why any of them does not |
| 4 | Support period | The facts used to decide how long you will provide security updates |
| 5 | Standards applied | Harmonised standards, common specifications or schemes, or your own solutions |
| 6 | Test reports | Results that show the product and the processes meet Annex I |
| 7 | EU declaration of conformity | A copy of the signed declaration |
| 8 | SBOM on request | The SBOM, if an authority gives a reasoned request |

## Start with the risk assessment {#risk}

Part 3 decides the content of the others. Article 13 asks you to carry out the assessment, use it during design, and update it during the support period. A useful assessment names the product's assets, who could attack them and from where, and what you did about it.

Go through the thirteen points of Annex I, Part I(2) one by one: secure default configuration, access control, encryption, minimal data, logging, secure deletion and the rest. If a point does not apply, write down the reason. An empty cell looks like something nobody checked.

## Describe the real architecture {#architecture}

A diagram and two pages of text are often enough for a small product. Include the parts that run on your servers if the product loses a function without them, because remote data processing is part of the product (Article 3(2)). Name the external services it depends on.

## SBOM and vulnerability handling {#vulnerabilities}

Annex I, Part II requires an SBOM in a commonly used, machine-readable format that covers at least the top-level dependencies. Generate it in the build, keep one for each released version, and record where they are stored. See [how to generate it for each language](/guides/sbom-generation-by-ecosystem).

Also include the coordinated disclosure policy, proof that the contact address works, and an explanation of how users receive and verify updates.

## Support period {#support}

The support period has to reflect how long the product is expected to be used and be at least five years, unless the product is expected to be used for less time. Write down what you considered: user expectations, similar products, the lifetime of the components. The end date also has to be shown to the buyer.

## Common gaps {#gaps}

- The file describes version 1.0 and the product is at 3.2.
- The SBOM was exported once by hand and matches no release.
- Test reports say "passed" without date, version or scope.
- The risk assessment covers the company's network and not the product.
- Nobody can say who approved the document.

## Small companies {#small}

Micro and small enterprises may provide the documentation in a simplified format, using a form that the Commission is to define (Article 33(5)). The simplification affects the format. The product still has to meet the same requirements.

## Sources {#sources}

- [Regulation (EU) 2024/2847, Articles 13, 31 and 33, Annexes I, II and VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
