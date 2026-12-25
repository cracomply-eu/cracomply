---
slug: plugins-applications-saas-cra
order: 6
group: plugins
title: Extensions, applications et SaaS : le CRA s'applique-t-il ?
description: Comment le règlement s'applique aux extensions WordPress, applications Shopify, applications mobiles, logiciels libres et services cloud, avec les questions qui tranchent.
updated: 2026-12-24
---
Le Cyber Resilience Act concerne les produits comportant des éléments numériques : logiciels et matériels mis à disposition sur le marché de l'Union dans le cadre d'une activité commerciale et dont l'utilisation suppose une connexion à un appareil ou à un réseau. Deux questions décident si vous êtes concerné : s'agit-il d'un produit, et y a-t-il une activité commerciale ?

## Réponses rapides {#quick}

| Ce que vous proposez | Généralement concerné ? |
|---|---|
| Extension ou thème payant que le client installe | Oui |
| Extension gratuite avec une version payante | Oui, il y a une activité commerciale |
| Extension libre et gratuite, sans monétisation | Non |
| Application mobile ou de bureau qui utilise votre serveur | Oui, y compris la partie serveur |
| Application qui tourne uniquement sur vos serveurs et s'utilise dans un navigateur | En général pas comme produit. NIS2 peut s'appliquer |
| Site web pour un client | En général non |
| Extension écrite pour un seul client | Possible. Cela dépend de la façon dont elle est fournie |

La suite du guide explique pourquoi. Dans les cas limites, demandez un avis juridique.

## Extensions et thèmes {#plugins}

Une extension WordPress est un logiciel fourni pour être installé sur le système d'une autre personne. Si vous la vendez, vous en êtes le fabricant. C'est aussi le cas si vous la distribuez sous votre nom et que quelqu'un d'autre a écrit le code.

La place de marché où vous la vendez ne reprend pas vos obligations. Une vérification par la boutique n'est pas une évaluation de la conformité.

La plupart des extensions ne figurent pas dans les listes de produits importants ou critiques : l'autoévaluation est donc permise. Il y a des exceptions : une extension dont la fonction principale est de gérer des mots de passe, des identités ou des accès, ou de détecter des logiciels malveillants, peut être un produit important de classe I.

## Applications de boutique et SaaS {#saas}

Une application qui tourne entièrement sur vos serveurs et s'utilise dans un navigateur est un service. Pour les services cloud, les considérants du règlement renvoient à NIS2, qui concerne surtout les moyennes et grandes entreprises.

Cela change si vous livrez aussi quelque chose que le client installe. Une extension de thème, un connecteur, une application mobile ou un agent sont des produits. Le serveur dont ils dépendent relève alors du **traitement de données à distance** : si vous l'avez conçu, ou quelqu'un sous votre responsabilité, et que le produit perd une de ses fonctions sans lui, il fait partie du produit et doit respecter les exigences (article 3, point 2).

Une application Shopify qui insère un script dans la boutique demande donc un examen plus poussé qu'un simple tableau de bord web.

## Logiciels libres et open source {#open-source}

Publier du code ne fait pas de vous un fabricant. Selon les considérants, ces éléments indiquent une activité commerciale :

- Faire payer le logiciel.
- Facturer l'assistance au-delà de ce qu'elle vous coûte.
- L'utiliser pour monétiser un autre service ou une autre plateforme.
- Exiger des données personnelles pour d'autres raisons que la sécurité, la compatibilité ou l'interopérabilité.
- Accepter des dons supérieurs aux coûts dans l'intention de réaliser un bénéfice.

Contribuer à un projet que quelqu'un d'autre vend ne vous rend pas responsable de son produit. L'entreprise qui intègre votre composant doit effectuer ses propres vérifications (article 13, paragraphe 5).

## Que faire si vous êtes concerné {#steps}

1. Publiez une adresse de contact pour les vulnérabilités et une courte politique de divulgation.
2. Générez un [SBOM](/guides/generer-sbom-par-langage-cra) pour chaque version. Une extension contient souvent des bibliothèques PHP et JavaScript : incluez les deux.
3. Proposez les mises à jour de sécurité par un canal sûr, automatiques par défaut quand cela a du sens et séparées des nouvelles fonctions quand c'est techniquement possible.
4. Indiquez jusqu'à quand vous fournirez des mises à jour de sécurité. Le minimum est de cinq ans, sauf si le produit doit être utilisé moins longtemps.
5. Préparez-vous à [notifier sous 24 et 72 heures](/guides/article-14-notification-enisa-24-heures-cra). Cette obligation s'applique déjà.
6. Avant le 11 décembre 2027, terminez la [documentation technique](/guides/annexe-vii-documentation-technique-cra) et la [déclaration](/guides/annexe-v-declaration-ue-conformite-cra).

## Vendre depuis un pays hors de l'Union {#outside}

Le règlement regarde où le produit est mis à disposition, pas où vous êtes établi. Une personne qui développe dans un autre pays et vend une extension à des clients de l'Union a les mêmes obligations.

## Sources {#sources}

- [Règlement (UE) 2024/2847, articles 2, 3 et 13, considérants 11, 12, 15 et 18, annexe III](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
