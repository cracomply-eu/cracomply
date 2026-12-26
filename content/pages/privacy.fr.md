---
title: Confidentialité
description: Ce qui reste dans votre navigateur, les services interrogés pendant une analyse et la mesure des visites.
updated: 2026-12-26
---
CRAComply n'a ni comptes, ni publicité, ni cookies propres. Vos fichiers sont lus dans votre navigateur et ne sont pas envoyés vers un serveur de CRAComply. Si vous cliquez sur « Regarder dans mon code », les fichiers de code du dossier choisi y sont lus aussi, sans être envoyés ni enregistrés. Le responsable du traitement est l'éditeur indiqué dans les [mentions légales](/legal-fr).

## Ce qui reste dans votre navigateur {#browser}

L'outil utilise le stockage local du navigateur pour les produits, l'historique des analyses (avec la liste des paquets des dernières), les réponses de l'assistant, la langue, le thème de couleur et le mode hors ligne. Ces données restent sur votre appareil jusqu'à ce que vous les supprimiez dans l'outil ou que vous effaciez les données du site. Toute personne qui utilise le même profil de navigateur peut les voir.

## Ce qui est envoyé pendant une analyse {#services}

Une analyse a besoin de bases de données publiques. Votre navigateur les interroge directement. Chacune reçoit donc aussi votre adresse IP et les données techniques habituelles d'une requête web.

| Service | Ce qu'il reçoit | But |
|---|---|---|
| `api.osv.dev` (Google) | Noms et versions de vos dépendances, sauf celles indiquées comme paquets privés | Trouver les vulnérabilités connues |
| `api.first.org` (FIRST) | Identifiants de vulnérabilités (CVE) | Afficher la probabilité d'exploitation |
| `api.deps.dev` (Google) | Noms des paquets, sauf les privés | Voir s'ils sont encore maintenus, seulement si vous appuyez sur le bouton |
| `api.github.com` et `raw.githubusercontent.com` (GitHub) | L'adresse du dépôt que vous saisissez | Seulement pour analyser un dépôt public |

Le contenu des fichiers, les données de l'entreprise et les brouillons ne sont pas envoyés. Si les noms de vos dépendances sont confidentiels, activez le mode hors ligne : l'outil n'envoie plus ces requêtes et n'affiche que ce qu'il peut vérifier avec sa copie locale du catalogue de la CISA.

## Hébergement et mesure des visites {#hosting}

Le site est hébergé sur Cloudflare Pages. Cloudflare traite votre adresse IP et les données de requête pour livrer les pages et protéger le site. Cloudflare Web Analytics compte les visites et les temps de chargement au moyen de `cloudflareinsights.com`. Ce service ne dépose pas de cookies et ne vous suit pas sur d'autres sites.

La base légale est l'intérêt légitime à exploiter un site sûr et à savoir s'il est utilisé (article 6, paragraphe 1, point f, du RGPD). Certains prestataires se trouvent aux États-Unis. Leurs conditions précisent les garanties du transfert.

## Si vous achetez le Kit Pro {#purchase}

La vente a lieu sur Polar.sh, qui recueille les données nécessaires au paiement, aux taxes et à la facture selon sa propre politique de confidentialité. CRAComply reçoit les données de commande, comme le nom, l'e-mail et le pays, et les utilise pour livrer l'achat, répondre aux questions et respecter ses obligations fiscales. Le numéro de carte n'est jamais transmis.

Lors du paiement, le vendeur est Polar Software, Inc., qui agit comme revendeur. Les bases légales de notre utilisation des données de commande sont l'exécution du contrat et les obligations légales (article 6, paragraphe 1, points b et c, du RGPD).

## Si vous nous écrivez {#messages}

Si vous envoyez un e-mail, votre adresse et vos informations servent uniquement à vous répondre. La base légale est l'intérêt légitime à traiter votre message ou, s'il concerne un achat, le contrat (article 6, paragraphe 1, points f et b, du RGPD). La boîte aux lettres est hébergée par Proton AG en Suisse, un pays dont la Commission européenne reconnaît la protection des données comme adéquate. N'envoyez pas de mots de passe, de clés d'accès ni de détails de vulnérabilités par e-mail. Vos données ne sont pas vendues et ne servent ni à la publicité ni à des décisions automatisées à votre sujet.

## Durée de conservation des données {#retention}

- **Dans votre navigateur :** jusqu'à ce que vous les supprimiez.
- **Messages :** le temps nécessaire pour traiter votre demande et les réclamations qui pourraient en découler.
- **Données de commande :** le temps exigé par le droit fiscal et le droit de la consommation.
- **Requêtes techniques et visites :** chaque prestataire applique ses propres durées. CRAComply ne garde aucune copie de votre adresse IP.

## Vos droits {#rights}

Vous pouvez demander l'accès, la rectification, l'effacement, la limitation ou la portabilité de vos données, et vous opposer à leur utilisation. Écrivez à l'adresse des [mentions légales](/legal-fr#contact). Vous pouvez aussi saisir l'autorité de protection des données de votre pays, la CNIL en France.
