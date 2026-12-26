---
title: Privacy
description: What stays in your browser, which services receive a request when you scan, and how visits are measured.
updated: 2026-12-26
---
CRAComply has no accounts, no advertising and no cookies of its own. Your files are read in your browser and are not uploaded to a CRAComply server. If you press “Look in my code”, the code files of the folder you choose are read there too, and they are neither sent nor stored. The owner named in the [legal notice](/legal) is the controller for the data described here.

## What stays in your browser {#browser}

The tool uses your browser's local storage for products, scan history (with the package list of your latest scans), wizard answers, language, colour theme and offline mode. This data stays on your device until you delete it in the tool or clear the site data in your browser. Anyone who uses the same browser profile can see it.

## What is sent when you scan {#services}

A scan needs public databases. Your browser contacts them directly, so each one also receives your IP address and the usual technical data of a web request.

| Service | What it receives | Why |
|---|---|---|
| `api.osv.dev` (Google) | Names and versions of your dependencies, except those you list as private packages | To find known vulnerabilities |
| `api.first.org` (FIRST) | Vulnerability identifiers (CVE) | To show the probability of exploitation |
| `api.deps.dev` (Google) | Package names, except private ones | To see whether they are still maintained, only if you press the button |
| `api.github.com` and `raw.githubusercontent.com` (GitHub) | The repository address you type | Only if you scan a public repository |

File contents, company details and document drafts are not sent. If the names of your dependencies are confidential, switch on offline mode: the tool then stops all of these requests and shows only what it can check with its local copy of the CISA catalogue.

## Hosting and visit figures {#hosting}

The site is hosted on Cloudflare Pages. Cloudflare processes your IP address and request data to deliver pages and protect the site. Cloudflare Web Analytics counts visits and loading times through `cloudflareinsights.com`. It does not set cookies or follow you across other sites.

The legal basis is the legitimate interest in running a secure site and knowing whether it is used (Article 6(1)(f) GDPR). Some of these providers are in the United States. Their own terms set out the safeguards for the transfer.

## If you buy the Pro Kit {#purchase}

The sale takes place on Polar.sh, which collects the details needed for payment, tax and invoicing under its own privacy policy. CRAComply receives the order data, such as name, email and country, and uses it to deliver the purchase, answer questions and meet tax duties. Card numbers are never passed on.

The seller in the payment process is Polar Software, Inc., which acts as reseller. The legal bases for our use of the order data are the performance of the contract and legal duties (Article 6(1)(b) and (c) GDPR).

## If you write to us {#messages}

If you send an email, your address and what you tell us are used only to answer you. The legal basis is the legitimate interest in dealing with your message or, if it concerns a purchase, the contract (Article 6(1)(f) and (b) GDPR). The mailbox is hosted by Proton AG in Switzerland, a country whose data protection the European Commission recognises as adequate. Do not send passwords, access keys or details of vulnerabilities by email. Your data is not sold, not used for advertising and not used for automated decisions about you.

## How long data is kept {#retention}

- **In your browser:** until you delete it.
- **Messages:** as long as needed to deal with your question and any claim that may follow from it.
- **Order data:** as long as tax and consumer law requires.
- **Technical requests and visit figures:** each provider applies its own periods. CRAComply keeps no copy of your IP address.

## Your rights {#rights}

You can ask for access, correction, deletion, restriction or portability of your data, and object to its use. Write to the address in the [legal notice](/legal#contact). You can also complain to the data protection authority of your country.
