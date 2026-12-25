---
slug: cra-annex-v-eu-declaration-of-conformity
order: 3
group: annex-v
title: CRA Annex V: how to write the EU declaration of conformity
description: The eight items of the declaration, which assessment route has to come first and the mistakes that leave it without value.
updated: 2026-12-24
---
The EU declaration of conformity is the document in which the manufacturer states, on its own responsibility, that the product meets the Cyber Resilience Act. By signing it you assume that responsibility. It is required for products placed on the market from 11 December 2027.

It is the last step. First come the risk assessment, the [technical documentation](/guides/cra-annex-vii-technical-documentation-checklist) and the conformity assessment. A declaration signed before those exist is a false statement with your name on it.

## The eight items {#items}

1. **Product.** Name, type and any detail that identifies it uniquely. For software, state the version or range of versions.
2. **Manufacturer.** Name and address, or those of the authorised representative.
3. **Responsibility.** A statement that the declaration is issued under the sole responsibility of the provider.
4. **Object.** Enough detail to trace the product. A photograph may be added where it helps.
5. **Conformity.** A statement that the product complies with the relevant Union harmonisation legislation.
6. **References.** The harmonised standards, common specifications or cybersecurity certification used.
7. **Notified body.** Where one took part: its name and number, the procedure and the certificate.
8. **Additional information.** Signed for and on behalf of whom, place and date, name, function and signature.

If more than one Union act requires a declaration for the same product, you issue a single one that covers all of them (Article 28).

## Which route comes first {#route}

| Product | Route |
|---|---|
| Not listed in Annex III or IV | Self-assessment (module A) is allowed. Most software is here |
| Important, class I | Self-assessment only if harmonised standards, common specifications or a suitable certification scheme are fully applied. Otherwise a third party |
| Important, class II | Third party: modules B and C, module H, or a suitable European certificate |
| Critical, Annex IV | European certificate where a delegated act requires it. Otherwise the class II routes |

Free and open-source software that falls in Annex III can use any of the routes if its technical documentation is public (Article 32(5)).

Password managers, VPNs, browsers and network management systems are examples of class I. Firewalls, hypervisors and container runtimes belong to class II. The [free classifier](/#classifier) gives you a first indication.

## Item 6 without a harmonised standard {#standards}

Do not list a standard because it sounds related. ISO/IEC 27001 covers how an organisation manages security, and does not give presumption of conformity for a product under this Regulation. Check whether the reference of the standard has been published in the Official Journal for the CRA. If you did not apply one, say so and explain your own solutions in part 5 of the technical documentation.

The first two European standards written for the CRA, EN 40000-1-1 (vocabulary) and EN 40000-1-2 (principles, risk management and product lifecycle), were published on 18 November 2026. That does not yet make them harmonised for this purpose: on 24 December 2026 we had not found either of them cited in the Official Journal. You can use them as a method and say so, without claiming presumption of conformity.

## Language, copies and storage {#language}

The declaration has to be available in the languages required by the Member States where you sell the product. You can put the full text with the product or a simplified declaration with the exact web address of the full one. Keep it for at least ten years after the product is placed on the market, or for the support period if that is longer.

Update it when the product changes in a way that affects what it says.

## Mistakes to avoid {#mistakes}

- Naming a product line and not the version that was assessed.
- Using a trading name that does not match the company register.
- Leaving out who signs, or signing without authority to bind the company.
- Copying a notified body number when no body took part.
- Affixing the CE marking before the declaration is signed.

## Sources {#sources}

- [Regulation (EU) 2024/2847, Articles 13, 28, 30 and 32, Annexes III, IV, V and VI](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Commission page on CRA standards](https://digital-strategy.ec.europa.eu/en/policies/cra-standardisation)
