---
slug: annexe-vii-documentation-technique-cra
order: 2
group: annex-vii
title: Annexe VII du CRA : préparer la documentation technique d'un logiciel
description: Les huit parties du dossier, ce qu'une équipe logicielle y met et les lacunes à repérer avant de signer.
updated: 2026-12-24
---
La documentation technique montre que votre produit respecte les exigences de l'annexe I du Cyber Resilience Act. Elle n'est ni publiée ni envoyée d'office. Vous la conservez et la présentez si une autorité de surveillance du marché la demande.

Elle doit exister avant la mise sur le marché du produit. L'obligation s'applique à partir du 11 décembre 2027. Le dossier se conserve au moins dix ans, ou pendant la période d'assistance si elle est plus longue (article 13, paragraphe 13).

Vous pouvez partir de notre [plan gratuit de l'annexe VII](/downloads/annex-vii-outline.md), un fichier texte en anglais qui reprend les huit parties et les questions à se poser.

## Les huit parties {#parties}

| Partie | Ce qui est demandé | Ce qu'une équipe logicielle fournit souvent |
|---|---|---|
| 1 | Description générale | Utilisation prévue, versions qui influent sur la conformité, informations de l'annexe II |
| 2 | Conception, développement et gestion des vulnérabilités | Architecture, SBOM, politique de divulgation, distribution sûre des mises à jour |
| 3 | Évaluation des risques de cybersécurité | Menaces et application de chaque exigence de l'annexe I |
| 4 | Période d'assistance | Les éléments qui ont servi à fixer sa durée |
| 5 | Normes appliquées | Normes harmonisées, spécifications communes ou vos propres solutions |
| 6 | Rapports d'essais | Les résultats qui démontrent la conformité |
| 7 | Déclaration UE de conformité | Une copie de la déclaration |
| 8 | SBOM sur demande | Le SBOM, si une autorité le demande de façon motivée |

## Commencez par l'évaluation des risques {#risques}

La partie 3 détermine le contenu des autres. Une évaluation utile indique ce que le produit protège, qui pourrait l'attaquer, par quel chemin et ce que vous avez fait pour l'empêcher.

Passez en revue les treize points de l'annexe I, partie I, point 2 : configuration sécurisée par défaut, contrôle d'accès, chiffrement, minimisation des données, journalisation, effacement sûr et les autres. Si un point ne s'applique pas, écrivez pourquoi. Une case vide donne l'impression que personne ne l'a examinée.

## Décrivez l'architecture réelle {#architecture}

Pour un petit produit, un schéma et deux pages suffisent souvent. Incluez ce qui tourne sur vos serveurs si le produit perd une fonction sans eux. Ce traitement de données à distance fait partie du produit (article 3, point 2).

## SBOM et vulnérabilités {#sbom}

Le règlement demande une nomenclature des logiciels dans un format courant et lisible par machine, qui couvre au moins les dépendances de premier niveau. Générez-la lors de la compilation, conservez-en une par version et notez où elle se trouve. Voir [les commandes pour chaque langage](/guides/generer-sbom-par-langage-cra).

Ajoutez la politique de divulgation coordonnée, une preuve que le contact de sécurité fonctionne et une description de la façon dont les utilisateurs reçoivent et vérifient les mises à jour.

## Période d'assistance {#assistance}

Elle doit refléter la durée d'utilisation attendue. Le minimum est de cinq ans, sauf si cette durée est plus courte. Notez ce que vous avez pris en compte : attentes des utilisateurs, produits comparables, durée de vie des composants.

## Lacunes fréquentes {#lacunes}

- Le dossier décrit la version 1.0 alors que vous vendez la 3.2.
- Le SBOM a été exporté une fois à la main et ne correspond à aucune version.
- Les rapports d'essais indiquent « réussi » sans date, version ni périmètre.
- L'évaluation des risques porte sur le réseau de l'entreprise et non sur le produit.
- Personne ne sait qui a approuvé le document.

## Petites entreprises {#petites}

Les microentreprises et petites entreprises pourront utiliser un format simplifié que la Commission doit définir (article 33, paragraphe 5). Seule la forme est allégée. Les exigences applicables au produit restent les mêmes.

L'étape suivante est la [déclaration UE de conformité](/guides/annexe-v-declaration-ue-conformite-cra).

## Sources {#sources}

- [Règlement (UE) 2024/2847, articles 13, 31 et 33, annexes I, II et VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
