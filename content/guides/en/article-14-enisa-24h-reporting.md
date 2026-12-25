---
slug: article-14-enisa-24h-reporting
order: 1
group: article-14
title: CRA Article 14: how to report within 24 hours, 72 hours and 14 days
description: What starts the clock, what each notification has to contain, where it is sent and what to tell your users.
updated: 2026-12-24
---
Article 14 is the part of the Cyber Resilience Act that already applies. Since 11 September 2026, a manufacturer has to report two things: a vulnerability in its product that is being actively exploited, and a severe incident that affects the security of the product.

This also covers products placed on the market before 11 December 2027. Older versions that are still out there are not exempt from reporting, even if the rest of the Regulation does not apply to them (Article 69(3)).

## What has to be reported {#scope}

**An actively exploited vulnerability** is one for which there is reliable evidence that somebody malicious has used it in a system without permission. A published CVE is not enough on its own, and neither is a proof of concept. A high CVSS score does not start the clock.

**A severe incident** is one that affects, or could affect, the ability of the product to protect sensitive or important data or functions, or one that has led, or could lead, to malicious code running in the product or in the systems of its users. A compromised build server or a stolen signing key are typical examples. In the free tool, choose Severe incident in the [Article 14 calculator](/#kev-tracker): "Is it a severe incident?" goes through both cases.

If a component you ship appears in the CISA catalogue of exploited vulnerabilities, treat it as a reason to investigate the same day. You still have to establish whether your product contains the affected version and whether the vulnerability can be exploited in it.

The Commission's guidance of November 2026 settles the most common doubt. Reporting is not mandatory when the vulnerability cannot be exploited in your product, for example because the vulnerable code is never reached, or when it has not been exploited in your product. You still have to handle it, and tell the person or organisation that maintains the component unless they already know. The free tool asks these questions one by one under ["Do you have to report?"](/#kev-tracker) in its Article 14 tab.

Two more points from the same guidance:

- If you already knew before 11 September 2026 that a vulnerability was being exploited, you do not have to report it afterwards. If you learn of the exploitation after that date, you do, even if the vulnerability itself is old.
- The duty covers products sold before December 2027 and continues after the support period has ended.

## The three deadlines {#deadlines}

| Step | Exploited vulnerability | Severe incident |
|---|---|---|
| Early warning | 24 hours after becoming aware | 24 hours after becoming aware |
| Notification | 72 hours after becoming aware | 72 hours after becoming aware |
| Final report | 14 days after a fix or mitigation is available | One month after the 72-hour notification |

The first two run from the same moment: when you become aware. According to the Commission's guidance, that is when, after an immediate first assessment, you have a reasonable degree of certainty that a vulnerability in your product is being exploited, or that a severe incident has compromised it. Leaving a suspicion unexamined does not delay the start. They are hours, not working hours, so a Friday evening finding is due on Saturday evening. The 14 days do not run from the discovery. They run from the day a corrective or mitigating measure is available.

## What each notification contains {#contents}

1. **Early warning.** The portal requires a title, a summary, the product name and version, the date you became aware and the Member States where the product is available. For an incident, also whether you suspect an unlawful or malicious act.
2. **72-hour notification.** General information about the product, the general nature of the exploit and of the vulnerability, the measures you have taken, and the measures users can take. Say how sensitive you consider the information.
3. **Final report.** A description with severity and impact, what is known about whoever exploited it, and the details of the security update or other corrective measure.

The early warning does not need the cause or the fix. Send what the portal requires and complete the rest in the next steps. These fields follow version 1.8 of ENISA's glossary, dated 21 December 2026; if the portal asks for something else, follow the portal.

## Where it is sent {#where}

Notifications go through the Single Reporting Platform run by ENISA, which opened on 11 September 2026. You report once. The notification reaches ENISA and the CSIRT designated as coordinator in the country of your main establishment, which is where the decisions on the cybersecurity of your products are mostly taken.

If you have no main establishment in the Union, the country follows from your authorised representative, then from the importer, then from the distributor, and finally from where most of your users are.

ENISA publishes the [list of the 27 coordinating CSIRTs](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/list-of-csirts-designated-as-coordinators) with their contact pages. The Article 14 screen of CRAComply opens the one for the country you choose.

The portal is at [portal.cra-srp.enisa.europa.eu](https://portal.cra-srp.enisa.europa.eu). You sign in with an EU Login account with two-step verification, and you write the notification in English. Voluntary reports are not accepted yet.

Each manufacturer has one primary representative on the platform, who can add up to 20 secondary ones once the CSIRT has validated them. While that validation is pending, up to 20 notifications can already be sent. There is no API: notifications are sent by hand.

A mistake is corrected in the next stage: the 72-hour notification completes the early warning, and the final report completes both. Only the CSIRT that received a notification can close or invalidate it, so contact that CSIRT if it should not have been sent.

CRAComply does not send anything to the platform. The Article 14 calculator works out the deadlines and lists the portal's questions for each step, so you can prepare the answers and copy them.

## If the platform is not working {#outage}

ENISA's [frequently asked questions](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions) (updated 17 November 2026) give this order:

1. Wait until the platform is available again and submit the notification then.
2. If the case cannot wait, contact your designated CSIRT directly.
3. Submit the notification on the platform afterwards in any case. Contacting the CSIRT does not replace it.

ENISA does not say that an outage extends the deadlines. Keep proof of the outage, such as a screenshot with the date and time, write down when you tried, and have the text ready to paste. Some countries add their own route: [Ireland](https://ncsc.gov.ie/cra/) accepts an email alert, only once ENISA has declared the platform offline.

## Telling your users {#users}

Article 14(8) asks you to inform the affected users, and all users where appropriate, about the vulnerability or incident and about what they can do to reduce the risk. If you do not do it in time, the CSIRT may do it for you. Prepare the notice at the same time as the 72-hour notification, because much of the content is the same. In the free tool, each fix in the plan has a "Copy a notice for customers" button that gives you a first draft to complete.

## What to have ready beforehand {#prepare}

- A person and a deputy who can decide to report, reachable at weekends.
- An EU Login account with two-step verification. ENISA advises registering on the portal itself only when you have something to report.
- An SBOM for every version still in use, so you can tell within minutes whether you ship a component.
- A written record of when you became aware and who decided what.
- A public contact address for vulnerability reports.

## Small companies {#small}

Micro and small enterprises have the same reporting duties. The difference is that they cannot be fined for missing the 24-hour early warning (Article 64(10)(a)). The 72-hour notification and the final report are not covered by that exception.

## Sources {#sources}

- [Regulation (EU) 2024/2847, Articles 3, 14, 64, 69 and 71](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [European Commission: guidance on applying the Cyber Resilience Act, C/2026/6013, points 210 to 229](https://eur-lex.europa.eu/eli/C/2026/6013/oj)
- [ENISA: launch of the Single Reporting Platform](https://www.enisa.europa.eu/news/the-cra-single-reporting-platform-is-launched)
- [ENISA: questions and answers about the platform](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions)
- [ENISA: glossary of the portal's fields](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/cra-srp-glossary2)
- [European Commission: CRA reporting obligations](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)
