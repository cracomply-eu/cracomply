---
slug: wordpress-shopify-plugin-cra-compliance
order: 7
group: plugins
title: Are plugins, apps and SaaS covered by the CRA?
description: How the Regulation applies to WordPress plugins, shop apps, mobile apps, open-source projects and cloud services, with the questions that decide each case.
updated: 2026-12-23
---
The Cyber Resilience Act covers products with digital elements: software and hardware made available on the EU market in the course of a commercial activity, whose use involves a connection to a device or a network. Whether you are inside depends on two questions: is it a product, and is there a commercial activity?

## Quick answers {#quick}

| What you offer | Usually covered? |
|---|---|
| Paid plugin or theme that customers install | Yes |
| Free plugin with a paid version | Yes, there is a commercial activity |
| Free open-source plugin with no monetisation | No |
| Mobile or desktop app that uses your own server | Yes, and the server part too |
| App that runs only on your servers and is used in a browser | Usually not as a product. NIS2 may apply |
| Website for a client | Usually not |
| Plugin written for one client | Possibly. It depends on how it is supplied |

The rest of the guide explains why. In borderline cases, get legal advice.

## Plugins and themes {#plugins}

A WordPress plugin is software supplied to be installed on somebody else's system. If you sell it, you are its manufacturer. This is also true if you distribute it under your name and someone else wrote the code.

The marketplace where you sell it does not take over your obligations. A review by the store is not a conformity assessment.

Most plugins are not in the lists of important or critical products, so self-assessment is allowed. There are exceptions: a plugin whose main function is managing passwords, identities or access, or detecting malicious software, may be an important product of class I.

## Shop apps and SaaS {#saas}

An application that runs entirely on your servers and is used through a browser is a service. The recitals of the Regulation refer to NIS2 for cloud services, which mainly concerns medium-sized and large companies.

This changes if you also deliver something that the customer installs. A theme extension, a connector, a mobile app or an agent are products. The server they depend on is then **remote data processing**: if you designed it, or someone did so under your responsibility, and the product loses one of its functions without it, it belongs to the product and has to meet the requirements (Article 3(2)).

So a shop app with an embedded script needs a closer look than a pure web dashboard.

## Free and open source {#open-source}

Publishing code does not make you a manufacturer. According to the recitals, these are signs of a commercial activity:

- Charging a price for the software.
- Charging for support beyond what it costs you.
- Using it to monetise another service or platform.
- Requiring personal data for reasons other than security, compatibility or interoperability.
- Accepting donations that exceed the costs, with the intention of making a profit.

Contributing to a project that somebody else sells does not make you responsible for their product. The company that integrates your component has to carry out its own checks (Article 13(5)).

## What to do if you are covered {#steps}

1. Publish a contact address for vulnerabilities and a short disclosure policy.
2. Generate an [SBOM](/guides/sbom-generation-by-ecosystem) for each release. A plugin often contains both PHP and JavaScript libraries, so include both.
3. Offer security updates through a secure channel, automatic by default where that makes sense, and separate from new features where technically possible.
4. State until when you will provide security updates. The minimum is five years unless the product is expected to be used for less time.
5. Prepare to [report within 24 and 72 hours](/guides/article-14-enisa-24h-reporting). This already applies.
6. Before 11 December 2027, complete the [technical documentation](/guides/cra-annex-vii-technical-documentation-checklist) and the [declaration](/guides/cra-annex-v-eu-declaration-of-conformity).

## Selling from outside the Union {#outside}

The Regulation looks at where the product is made available, not at where you are based. A developer in another country who sells a plugin to customers in the Union is subject to the same obligations.

## Sources {#sources}

- [Regulation (EU) 2024/2847, Articles 2, 3 and 13, recitals 11, 12, 15 and 18, Annex III](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
