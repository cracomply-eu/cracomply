---
slug: guide-cra-pme-logiciel-france
order: 1
group: sme
title: Cyber Resilience Act : guide pour les PME du logiciel en France
description: Quels produits sont concernés, ce qui s'applique déjà, ce qui arrive en décembre 2027 et par où commencer avec une petite équipe.
updated: 2026-12-24
---
Le règlement (UE) 2024/2847, appelé Cyber Resilience Act ou CRA, fixe des exigences de cybersécurité pour les logiciels et les matériels vendus dans l'Union européenne. Comme il s'agit d'un règlement, il s'applique directement en France.

Si vous proposez une application, une extension, un logiciel de bureau ou un appareil connecté sous votre nom ou votre marque, vous en êtes le fabricant, même si vous n'êtes que deux.

## Votre produit est-il concerné ? {#champ}

| Cas | Concerné en général ? |
|---|---|
| Application de bureau ou mobile payante | Oui |
| Extension gratuite avec une version payante | Oui |
| Appareil connecté avec votre micrologiciel | Oui |
| Service web utilisé uniquement dans le navigateur | En général non. NIS 2 peut s'appliquer |
| Serveur sans lequel votre application perd une fonction | Oui, comme partie du produit |
| Projet open source sans activité commerciale | Non |

La plupart des logiciels ne figurent pas dans les listes de produits importants ou critiques (annexes III et IV). Vous pouvez alors évaluer vous-même la conformité. Le [classificateur](/?lang=fr#classifier) donne une première orientation.

## Calendrier {#calendrier}

- **Depuis le 11 septembre 2026**, il faut signaler les vulnérabilités activement exploitées et les incidents graves, y compris pour les produits vendus auparavant.
- **À partir du 11 décembre 2027**, le reste s'applique : exigences essentielles, documentation technique, déclaration UE de conformité et marquage CE.

Vous pouvez [ajouter ces dates à votre agenda](/calendars/cra-milestones-fr.ics) (fichier .ics).

## Ce qui est déjà obligatoire : signaler {#signaler}

Dès que vous savez qu'une vulnérabilité de votre produit est activement exploitée, les délais sont les suivants :

1. Alerte précoce dans les 24 heures.
2. Notification dans les 72 heures, avec les informations générales et les mesures prises.
3. Rapport final au plus tard 14 jours après la mise à disposition d'une correction ou d'une mesure d'atténuation.

Pour un incident grave, le rapport final est dû dans le mois qui suit la notification des 72 heures.

Le signalement se fait une seule fois, sur la plateforme unique de l'ENISA. Il parvient aussi au CSIRT coordinateur du pays de votre établissement principal. Vous devez également informer les utilisateurs touchés. Toutes les étapes figurent dans le [guide de l'article 14](/guides/article-14-notification-enisa-24-heures-cra).

## Cinq tâches pour commencer {#commencer}

1. **Publiez un contact de sécurité** et une courte politique de divulgation coordonnée des vulnérabilités.
2. **Générez une nomenclature des logiciels (SBOM)** pour chaque version et conservez-la avec la version publiée.
3. **Décidez qui signale** et qui remplace cette personne pendant ses congés. Préparez l'accès à la plateforme à l'avance.
4. **Fixez la période d'assistance.** Elle dure au moins cinq ans, sauf si l'utilisation prévue est plus courte. La date de fin doit être visible à l'achat.
5. **Évaluez les risques** et comparez-les aux exigences de l'annexe I. La [documentation technique](/guides/annexe-vii-documentation-technique-cra) en découle.

## Amendes et allègements {#amendes}

Le plafond est de 15 millions d'euros ou de 2,5 % du chiffre d'affaires annuel mondial, le montant le plus élevé étant retenu. Il vise les manquements aux exigences essentielles et aux articles 13 et 14. Pour d'autres infractions, les plafonds sont de 10 millions ou 2 %, et de 5 millions ou 1 %.

Les microentreprises et petites entreprises ne peuvent pas recevoir d'amende pour un retard sur l'alerte précoce de 24 heures. Les autres délais les concernent. Un format simplifié de documentation technique, à définir par la Commission, leur est aussi réservé.

## Les interlocuteurs en France {#france}

L'ANFR est l'autorité de surveillance du marché. L'ANSSI lui apporte un soutien technique, et son CERT-FR reçoit les signalements en tant que CSIRT coordinateur. Les deux organismes publient des informations destinées aux fabricants.

La déclaration UE de conformité doit être disponible dans les langues demandées par chaque pays où vous vendez. Voir le [guide de l'annexe V](/guides/annexe-v-declaration-ue-conformite-cra).

## Sources {#sources}

- [Règlement (UE) 2024/2847, articles 2, 3, 13, 14, 33, 64 et 71](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [ENISA : plateforme unique de signalement (en anglais)](https://www.enisa.europa.eu/news/the-cra-single-reporting-platform-is-launched)
- [ANSSI : questions fréquentes sur le CRA](https://cyber.gouv.fr/reglementation/cybersecurite-des-produits/cyber-resilience-act/questions-frequentes-sur-le-cra/)
- [ANFR : Cyber Resilience Act](https://www.anfr.fr/proteger/cyber-resilience-act)
