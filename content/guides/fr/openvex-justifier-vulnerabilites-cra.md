---
slug: openvex-justifier-vulnerabilites-cra
order: 8
group: openvex
title: OpenVEX : comment consigner qu'une vulnérabilité ne touche pas votre produit
description: Les quatre statuts, les cinq justifications admises, un exemple complet et la place de VEX dans les obligations du CRA.
updated: 2026-12-24
---
L'analyse d'une application ordinaire renvoie des dizaines de vulnérabilités, dont beaucoup ne peuvent pas être exploitées dans ce produit. VEX (Vulnerability Exploitability eXchange) sert à écrire cette décision pour qu'une personne ou un outil puisse la lire. OpenVEX est l'un de ses formats les plus simples : un petit fichier JSON.

Le règlement sur la cyberrésilience n'exige pas VEX nommément. Il demande d'identifier les vulnérabilités, de les traiter sans délai selon le risque et de le documenter (annexe I, partie II). Un fichier VEX est un bon moyen de garder cette preuve.

## Les quatre statuts {#statuts}

| Statut | Signification | Ce que vous devez ajouter |
|---|---|---|
| `not_affected` | Le produit ne peut pas être attaqué par cette vulnérabilité | Une justification ou une explication de l'impact |
| `affected` | Le produit est touché et il faut agir | Ce que les utilisateurs doivent faire |
| `fixed` | Cette version contient la correction | Rien d'autre |
| `under_investigation` | Vous ne savez pas encore | Rien d'autre, mais mettez-le à jour vite |

## Les cinq justifications {#justifications}

- `component_not_present` : le composant n'est pas dans le produit.
- `vulnerable_code_not_present` : le composant est là, mais sans le code vulnérable, par exemple parce qu'il a été retiré à la compilation.
- `vulnerable_code_not_in_execute_path` : le code est là et votre produit ne l'appelle jamais.
- `vulnerable_code_cannot_be_controlled_by_adversary` : il s'exécute, mais un attaquant ne peut pas l'atteindre avec ses propres données.
- `inline_mitigations_already_exist` : des protections intégrées arrêtent l'attaque et l'utilisateur ne peut pas les désactiver.

La troisième est la plus utilisée et la plus souvent fausse. « Nous n'utilisons pas cette fonction » ne suffit pas si une autre dépendance l'utilise. Vérifiez la chaîne d'appels ou servez-vous d'un outil d'analyse d'atteignabilité, et notez comment vous avez vérifié.

## Un exemple complet {#exemple}

```json
{
  "@context": "https://openvex.dev/ns/v0.2.0",
  "@id": "https://example.com/vex/2026-0007",
  "author": "Example Ltd, product security",
  "timestamp": "2026-12-01T09:00:00Z",
  "version": 1,
  "statements": [
    {
      "vulnerability": { "name": "CVE-2021-23337" },
      "products": [{ "@id": "pkg:npm/example-app@3.2.0" }],
      "status": "not_affected",
      "justification": "vulnerable_code_not_in_execute_path",
      "impact_statement": "Ni l'application ni ses dépendances n'appellent lodash.template. Vérifié le 1er décembre 2026 par une recherche dans le paquet de production."
    }
  ]
}
```

L'identifiant du produit doit contenir la version. Une déclaration sur la 3.2.0 ne dit rien de la 3.3.0.

## Comment l'utiliser {#processus}

1. Analysez chaque version publiée et dressez la liste des vulnérabilités.
2. Placez-les toutes en `under_investigation` au départ.
3. Décidez par ordre de risque : d'abord celles qui sont déjà exploitées, puis celles qui ont une forte probabilité de l'être.
4. Notez la décision, le motif, la personne et la date.
5. Augmentez la version du document dès qu'une déclaration change et conservez les anciennes.
6. Revoyez les décisions quand le code ou les informations sur la vulnérabilité changent.

## Ce que VEX ne fait pas {#limites}

Il ne remplace pas une correction. L'annexe I demande que les produits soient mis à disposition sans vulnérabilité exploitable connue : indiquer `affected` ouvre donc le travail et ne le termine pas.

Il ne remplace pas non plus la notification. Si la vulnérabilité est activement exploitée dans votre produit, les [délais de l'article 14](/guides/article-14-notification-enisa-24-heures-cra) s'appliquent, quoi que dise votre fichier VEX.

Et un faux `not_affected` est pire que rien, car vos clients s'y fieront.

Dans le [scanner](/?lang=fr#scanner), vous pouvez consigner cette décision pour chaque avis. Le Kit Pro, payant, exporte les décisions sous forme de brouillon OpenVEX, dans lequel rien n'est marqué comme non touché à votre place. Cette décision vous revient.

## Sources {#sources}

- [Règlement (UE) 2024/2847, article 14 et annexe I, partie II](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Spécification OpenVEX (en anglais)](https://github.com/openvex/spec)
- [CISA : justifications de statut pour VEX (en anglais)](https://www.cisa.gov/sites/default/files/publications/VEX_Status_Justification_Jun22.pdf)
