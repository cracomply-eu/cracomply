---
slug: periode-assistance-mises-a-jour-cra
order: 10
group: support
title: Période d'assistance du CRA : combien de temps fournir des mises à jour de sécurité
description: Comment fixer la période d'assistance, quand cinq ans ne suffisent pas ou sont de trop, quoi dire à l'acheteur et que faire des anciennes versions.
updated: 2026-12-27
---
À partir du 11 décembre 2027, toute entreprise qui vend des logiciels ou des appareils connectés dans l'Union devra dire jusqu'à quand elle corrigera les vulnérabilités, et s'y tenir. La règle figure à l'article 13, paragraphe 8, du Cyber Resilience Act.

## La règle en bref {#rule}

| Question | Réponse |
|---|---|
| Combien de temps ? | La durée pendant laquelle le produit devrait être utilisé |
| Y a-t-il un minimum ? | Cinq ans |
| Peut-elle être plus courte ? | Seulement si le produit devrait être utilisé moins de cinq ans ; dans ce cas, pendant cette durée |
| Peut-elle être plus longue ? | Oui, et elle doit l'être si une utilisation plus longue est prévue |
| Que couvre-t-elle ? | La gestion des vulnérabilités, y compris celles des composants que vous utilisez |

Cinq ans sont un minimum et non une réponse par défaut. Les considérants citent les systèmes d'exploitation, les outils de montage vidéo, les routeurs et les systèmes industriels parmi les produits souvent utilisés plus longtemps.

## Comment la fixer {#decide}

Le règlement vous demande de regarder surtout trois éléments :

- Ce qu'un utilisateur peut raisonnablement attendre.
- La nature du produit et son usage.
- Le droit de l'Union qui fixe la durée de vie de ce type de produit.

Vous pouvez aussi tenir compte de la durée d'assistance des produits similaires, de la disponibilité future de la plateforme et de la durée d'assistance des principaux composants tiers.

Notez vos raisons par écrit. Elles font partie de la documentation technique (annexe VII) et une autorité peut les demander. Une courte note suffit si elle explique quels faits vous avez examinés et pourquoi ils mènent à cette date.

**Exemple.** Un logiciel de comptabilité que les clients gardent en général huit ans a besoin d'une période proche de huit ans, même si l'une de ses bibliothèques n'est maintenue que trois ans. Vous devrez remplacer cette bibliothèque ou la maintenir vous-même.

## Ce qu'il faut dire à l'acheteur {#tell}

Au moment de l'achat, indiquez au moins le mois et l'année de fin d'assistance, à un endroit facile à trouver. La date figure aussi dans les instructions pour l'utilisateur (annexe II). Par exemple : « Mises à jour de sécurité jusqu'en décembre 2032 ».

Si le produit le permet, affichez un avis lorsque cette date arrive.

## Comment doivent être les mises à jour {#updates}

- **Gratuites.** La seule exception est un produit sur mesure destiné à une entreprise, si les deux parties en ont convenu autrement.
- **Sans retard**, avec un message qui dit aux utilisateurs quoi faire.
- **Séparées des nouvelles fonctions** lorsque c'est techniquement possible, pour que personne n'ait à accepter une refonte en échange d'une correction.
- **Disponibles ensuite.** Chaque mise à jour de sécurité doit rester disponible au moins 10 ans après sa publication, ou pendant le reste de la période d'assistance si celui-ci est plus long.

## Les anciennes versions de votre logiciel {#versions}

Il n'est pas toujours nécessaire de corriger toutes les versions. Si vous avez publié des versions ultérieures substantiellement modifiées, vous pouvez ne corriger que la dernière, à condition que les utilisateurs des précédentes puissent y passer gratuitement et sans frais d'adaptation de leur matériel ou de leurs logiciels (article 13, paragraphe 10).

Vous pouvez garder une archive d'anciennes versions, mais vous devez avertir clairement du risque d'utiliser un logiciel sans assistance.

## Quand la période se termine {#end}

L'obligation de gérer les vulnérabilités prend fin avec la période d'assistance. La documentation technique et la déclaration se conservent au moins 10 ans après la mise sur le marché, ou pendant la période d'assistance si elle est plus longue.

Si vous cessez de maintenir un produit, les considérants conseillent d'envisager de publier son code source ou de le confier à une autre entreprise qui poursuivra le travail. C'est une recommandation.

Les produits vendus avant le 11 décembre 2027 ne relèvent de ces règles que s'ils sont substantiellement modifiés à partir de cette date. Le [guide des dates](/guides/dates-et-amendes-cra-2026-2027) l'explique.

## Sources {#sources}

- [Règlement (UE) 2024/2847, articles 13 et 69, considérants 59 à 61, annexes I, II et VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
