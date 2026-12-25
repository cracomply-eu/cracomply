---
slug: article-14-notification-enisa-24-heures-cra
order: 4
group: article-14
title: Article 14 du CRA : comment notifier sous 24 heures, 72 heures et 14 jours
description: Ce qui fait courir le délai, le contenu de chaque notification, où l'envoyer et quoi dire à vos utilisateurs.
updated: 2026-12-24
---
L'article 14 est la partie du règlement sur la cyberrésilience qui s'applique déjà. Depuis le 11 septembre 2026, le fabricant doit notifier deux choses : une vulnérabilité de son produit activement exploitée, et un incident grave qui touche la sécurité du produit.

Cela vaut aussi pour les produits vendus avant le 11 décembre 2027. Les anciennes versions encore utilisées restent soumises à la notification, même si le reste du règlement ne s'applique pas à elles (article 69, paragraphe 3).

## Ce qu'il faut notifier {#quoi}

**Une vulnérabilité activement exploitée** est une vulnérabilité pour laquelle des éléments fiables montrent qu'une personne malveillante l'a utilisée dans un système sans autorisation. Un CVE publié ne suffit pas, une preuve de concept non plus. Un score CVSS élevé ne fait pas courir le délai.

**Un incident grave** touche, ou peut toucher, la capacité du produit à protéger des données ou des fonctions sensibles ou importantes. C'est aussi un incident qui a conduit, ou peut conduire, à l'exécution de code malveillant dans le produit ou dans les systèmes de ses utilisateurs. Un serveur de compilation compromis ou une clé de signature volée en sont des exemples typiques. Dans l'outil gratuit, choisissez « Incident grave » dans le [calculateur de l'article 14](/?lang=fr#kev-tracker) : « Est-ce un incident grave ? » passe les deux cas en revue.

Si un composant que vous distribuez figure au catalogue des vulnérabilités exploitées de la CISA, examinez-le le jour même. Il reste à établir si votre produit contient la version touchée et si la vulnérabilité peut y être exploitée.

Les orientations de la Commission de novembre 2026 règlent le doute le plus fréquent. La notification n'est pas obligatoire quand la vulnérabilité ne peut pas être exploitée dans votre produit, par exemple parce que le code vulnérable n'est jamais atteint, ni quand elle n'y a pas été exploitée. Vous devez tout de même la traiter, et prévenir la personne ou l'organisation qui maintient le composant si elle n'est pas déjà au courant. L'[outil gratuit](/?lang=fr#kev-tracker) pose ces questions une par une sous « Devez-vous notifier ? ».

Deux autres points des mêmes orientations :

- Si vous saviez avant le 11 septembre 2026 qu'une vulnérabilité était exploitée, vous n'avez pas à la notifier ensuite. Si vous apprenez l'exploitation après cette date, vous devez le faire, même si la vulnérabilité est ancienne.
- L'obligation couvre les produits vendus avant décembre 2027 et se poursuit après la fin de la période d'assistance.

## Les trois délais {#delais}

| Étape | Vulnérabilité exploitée | Incident grave |
|---|---|---|
| Alerte précoce | 24 heures après la prise de connaissance | 24 heures après la prise de connaissance |
| Notification | 72 heures après la prise de connaissance | 72 heures après la prise de connaissance |
| Rapport final | 14 jours après la mise à disposition d'une correction ou d'une atténuation | Un mois après la notification des 72 heures |

Les deux premiers délais partent du même moment : la prise de connaissance. Selon les orientations de la Commission, elle a lieu quand, après une première évaluation immédiate, vous avez un degré raisonnable de certitude qu'une vulnérabilité de votre produit est exploitée ou qu'un incident grave l'a compromis. Laisser un soupçon sans examen ne retarde pas le départ. Ce sont des heures, pas des heures ouvrées : ce que vous découvrez un vendredi soir est dû le samedi soir. Les 14 jours ne partent pas de la découverte, mais du jour où une mesure corrective ou d'atténuation est disponible.

## Le contenu de chaque notification {#contenu}

1. **Alerte précoce.** Le portail exige un titre, un résumé, le nom et la version du produit, la date de prise de connaissance et les États membres où le produit est disponible. Pour un incident, indiquez aussi si vous soupçonnez un acte illicite ou malveillant.
2. **Notification des 72 heures.** Des informations générales sur le produit, la nature générale de l'exploitation et de la vulnérabilité, les mesures que vous avez prises et celles que les utilisateurs peuvent prendre. Précisez le degré de sensibilité des informations.
3. **Rapport final.** Une description avec la gravité et les conséquences, ce que l'on sait de l'auteur de l'exploitation, et le détail de la mise à jour de sécurité ou d'une autre mesure corrective.

L'alerte précoce ne demande ni la cause ni la correction. Envoyez ce que le portail exige et complétez le reste aux étapes suivantes. Ces champs suivent la version 1.8 du glossaire de l'ENISA, datée du 21 décembre 2026. Si le portail demande autre chose, suivez le portail.

## Où l'envoyer {#ou}

Les notifications passent par la plateforme unique de signalement de l'ENISA, ouverte le 11 septembre 2026. Vous notifiez une seule fois. La notification parvient à l'ENISA et au CSIRT désigné comme coordinateur dans le pays de votre établissement principal, c'est-à-dire là où se prennent la plupart des décisions sur la cybersécurité de vos produits.

Sans établissement principal dans l'Union, le pays dépend de votre mandataire, puis de l'importateur, puis du distributeur, et enfin de l'endroit où se trouvent la plupart de vos utilisateurs.

L'ENISA publie la [liste des 27 CSIRT coordinateurs](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/list-of-csirts-designated-as-coordinators) avec leurs pages de contact. L'écran de l'article 14 de CRAComply ouvre celle du pays que vous choisissez.

Le portail se trouve sur [portal.cra-srp.enisa.europa.eu](https://portal.cra-srp.enisa.europa.eu). La connexion se fait avec un compte EU Login doté de la vérification en deux étapes, et la notification se rédige en anglais. Les signalements volontaires ne sont pas encore acceptés.

Chaque fabricant a sur la plateforme un représentant principal, qui peut en ajouter jusqu'à 20 secondaires une fois validé par le CSIRT. Pendant cette validation, jusqu'à 20 notifications peuvent déjà être envoyées. Il n'y a pas d'API : on notifie à la main.

Une erreur se corrige à l'étape suivante : la notification à 72 heures complète l'alerte précoce et le rapport final complète les deux. Seul le CSIRT qui a reçu une notification peut la clore ou l'invalider ; contactez-le si elle n'avait pas lieu d'être.

CRAComply n'envoie rien à la plateforme. Le calculateur de l'article 14 établit les délais et affiche les questions du portail à chaque étape, pour que vous prépariez les réponses et les copiiez.

## Si la plateforme ne fonctionne pas {#panne}

La [foire aux questions de l'ENISA](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions) (mise à jour le 17 novembre 2026) donne cet ordre :

1. Attendez que la plateforme soit de nouveau disponible et envoyez alors la notification.
2. Si le cas ne peut pas attendre, contactez directement votre CSIRT désigné.
3. Envoyez ensuite la notification sur la plateforme dans tous les cas. Le contact avec le CSIRT ne la remplace pas.

L'ENISA ne dit pas qu'une panne prolonge les délais. Conservez une preuve de la panne, par exemple une capture d'écran avec la date et l'heure, notez vos tentatives et gardez le texte prêt à coller. Certains pays ajoutent leur propre voie : l'[Irlande](https://ncsc.gov.ie/cra/) accepte une alerte par e-mail, uniquement lorsque l'ENISA a déclaré la plateforme hors service.

## Informer vos utilisateurs {#utilisateurs}

L'article 14, paragraphe 8, demande d'informer les utilisateurs touchés, et tous les utilisateurs le cas échéant, de la vulnérabilité ou de l'incident et de ce qu'ils peuvent faire pour réduire le risque. Si vous ne le faites pas à temps, le CSIRT peut le faire à votre place. Préparez l'avis en même temps que la notification des 72 heures, car une bonne partie du contenu est commune. Dans le plan de correction de l'outil, le bouton « Copier un avis pour les clients » vous donne un texte de départ.

## Ce qu'il vaut mieux préparer avant {#preparer}

- Une personne et sa suppléance, habilitées à décider de notifier et joignables le week-end.
- Un compte EU Login avec vérification en deux étapes. L'ENISA conseille de ne s'inscrire sur le portail lui-même que lorsqu'il y a quelque chose à notifier.
- Un SBOM pour chaque version encore utilisée, afin de savoir en quelques minutes si vous distribuez un composant.
- Une trace écrite de la date de prise de connaissance et de qui a décidé quoi.
- Une adresse de contact publique pour recevoir les signalements de vulnérabilités.

## Petites entreprises {#petites}

Les microentreprises et les petites entreprises ont les mêmes obligations de notification. La différence est qu'elles ne peuvent pas recevoir d'amende pour avoir manqué l'alerte précoce de 24 heures (article 64, paragraphe 10, point a). Cette exception ne couvre ni la notification des 72 heures ni le rapport final.

## Sources {#sources}

- [Règlement (UE) 2024/2847, articles 3, 14, 64, 69 et 71](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Commission européenne : orientations sur l'application du CRA, C/2026/6013, points 210 à 229](https://eur-lex.europa.eu/eli/C/2026/6013/oj)
- [ENISA : ouverture de la plateforme unique (en anglais)](https://www.enisa.europa.eu/news/the-cra-single-reporting-platform-is-launched)
- [ENISA : questions et réponses sur la plateforme (en anglais)](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions)
- [ENISA : glossaire des champs du portail (en anglais)](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/cra-srp-glossary2)
- [Commission européenne : obligations de signalement du CRA (en anglais)](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)
