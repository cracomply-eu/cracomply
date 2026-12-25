---
slug: generer-sbom-par-langage-cra
order: 5
group: sbom
title: Générer un SBOM pour le CRA selon votre langage
description: Commandes pour JavaScript, Python, Java, .NET, Go, Rust, PHP, Ruby et les conteneurs, ce que demande le règlement et le choix du format.
updated: 2026-12-24
---
L'annexe I, partie II, du règlement sur la cyberrésilience demande aux fabricants une nomenclature des logiciels (SBOM) dans un format courant et lisible par machine. Elle doit couvrir au moins les dépendances de premier niveau du produit.

Vous n'avez pas à la publier. Elle fait partie de la documentation technique et les autorités peuvent la demander. En pratique, c'est surtout vous qui l'utiliserez : elle vous dit si un composant attaqué se trouve dans un produit que vous livrez.

## CycloneDX ou SPDX {#format}

Le règlement ne cite aucun format. Les deux sont très utilisés et les deux conviennent.

| | CycloneDX | SPDX |
|---|---|---|
| Origine | OWASP, usage en sécurité | Linux Foundation, usage pour les licences |
| Norme | ECMA-424 | ISO/IEC 5962:2021 (version 2.2.1) |
| Bon choix si | Vous suivez les vulnérabilités et utilisez VEX | Vos clients demandent des données de licence ou l'utilisent déjà |

Choisissez-en un et gardez-le pour tous vos produits. Les commandes de ce guide produisent du CycloneDX, car ce projet maintient la plupart de ces outils.

## Avant de commencer {#before}

- Générez le SBOM à partir du **fichier de verrouillage ou de la compilation**, pas des plages de versions du manifeste. Une plage comme `^4.17.0` ne dit pas ce que vous avez livré.
- Laissez de côté les dépendances de développement si elles ne sont pas dans le produit.
- Créez-le dans votre intégration continue, un par version, et conservez-le avec elle.

## JavaScript et TypeScript {#npm}

Cela vaut pour Node.js, React, Next.js et les projets semblables. npm fournit la commande :

```bash
npm sbom --sbom-format cyclonedx --omit dev > bom.json
```

Pour Yarn et pnpm, cdxgen lit leurs fichiers de verrouillage :

```bash
npx @cyclonedx/cdxgen -t js -o bom.json
```

Si vous regroupez du code pour le navigateur, une bibliothèque copiée à la main dans le dépôt n'apparaîtra pas. Ajoutez-la vous-même.

## Python {#python}

Pour Django, FastAPI, Flask ou tout autre paquet, utilisez l'outil CycloneDX sur l'environnement que vous livrez :

```bash
pip install cyclonedx-bom
cyclonedx-py environment .venv -o bom.json
```

Il lit aussi `requirements.txt` avec `cyclonedx-py requirements`, mais chaque ligne doit alors porter une version exacte. Les bibliothèques système incluses dans les wheels ne sont pas listées.

## Java et Kotlin {#java}

Avec Maven, y compris Spring Boot :

```bash
mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom
```

Le résultat se trouve dans `target/bom.json`. Pour Gradle, ajoutez le plugin `org.cyclonedx.bom` et lancez `gradle cyclonedxBom`. C'est préférable à la lecture de `pom.xml`, où beaucoup de versions viennent d'un parent ou d'un BOM et n'apparaissent pas.

## .NET {#dotnet}

```bash
dotnet tool install --global CycloneDX
dotnet-CycloneDX MyApp.sln -o sbom -F Json
```

Activez `packages.lock.json` pour que les restaurations soient reproductibles.

## Go et Rust {#go-rust}

```bash
cyclonedx-gomod app -json -output bom.json ./cmd/myapp
cargo cyclonedx --format json
```

Pour Go, `app` liste ce qui est compilé dans le binaire, ce qui est plus exact que tout le fichier `go.sum`.

## PHP {#php}

Pour Laravel, Symfony et les autres projets Composer :

```bash
composer require --dev cyclonedx/cyclonedx-php-composer
composer CycloneDX:make-sbom --omit=dev --output-format=JSON --output-file=bom.json
```

## Ruby {#ruby}

```bash
gem install cyclonedx-ruby
cyclonedx-ruby -p . -f json -o bom.json
```

L'outil lit `Gemfile.lock` : versionnez donc ce fichier pour vos applications.

## Conteneurs et produits mixtes {#containers}

Si vous livrez une image, les paquets du système d'exploitation en font aussi partie :

```bash
syft my-image:1.4.0 -o cyclonedx-json=bom.json
```

## Que demander à un fournisseur dans le contrat {#supplier}

Quand vous intégrez un composant d'une autre entreprise, vous devez vérifier qu'il n'affaiblit pas votre produit (article 13, paragraphe 5). C'est plus simple si le fournisseur a déjà accepté par écrit ce qu'il vous enverra. Copiez ces points dans vos conditions d'achat et remplissez les crochets. Les délais sont à convenir entre vous ; le CRA ne les fixe pas pour votre contrat.

1. Le fournisseur livre un SBOM avec chaque version, au format CycloneDX ou SPDX et lisible par une machine. Il couvre au moins les dépendances directes, avec nom, version exacte, `purl`, licence et empreinte.
2. Le fournisseur indique un contact pour les vulnérabilités : [adresse e-mail ou web].
3. Le fournisseur nous prévient dans les [nombre] heures après avoir appris qu'une vulnérabilité du composant est activement exploitée ou qu'un incident grave le touche.
4. Quand une vulnérabilité connue est publiée pour un composant du SBOM, le fournisseur indique sous [nombre] jours ouvrés si le produit est affecté et pourquoi, de préférence dans un fichier VEX.
5. Le fournisseur fournit des mises à jour de sécurité jusqu'au [date], sans coût supplémentaire, et précise ce que chacune corrige.
6. Le fournisseur prévient [nombre] mois avant de mettre fin au support, de changer de responsable de la maintenance ou de retirer une version.
7. Le fournisseur conserve le SBOM de chaque version livrée pendant [nombre] ans et le transmet sur demande, à nous ou aux autorités.

Pour le point 3, convenez d'un délai court : dès que vous savez qu'une vulnérabilité de votre produit est exploitée, vous avez 24 heures pour [votre propre alerte précoce](/guides/article-14-notification-enisa-24-heures-cra). Pour le point 7, votre documentation technique se conserve au moins dix ans (article 13, paragraphe 13).

Un projet open source sans contrat ne vous doit rien de tout cela. Dans ce cas, vérifiez vous-même le composant et notez ce que vous avez examiné. Ce texte est un point de départ, pas un conseil juridique : faites-le relire par la personne qui gère vos contrats.

## Vérifier le résultat {#check}

1. Le nom et la version du produit sont remplis.
2. Chaque composant a une version et une adresse de paquet (`purl`). Sans elle, la recherche de vulnérabilités n'est pas fiable.
3. Le nombre de composants est cohérent avec le projet.
4. La date et la version correspondent à ce que vous livrez.

Ouvrez-le ensuite dans le [scanner](/#scanner). Il vérifie aussi le fichier lui-même : les données manquantes et les composants hors de l'arbre des dépendances. Chaque vulnérabilité connue demandera une décision : mettre à jour, atténuer ou [expliquer pourquoi le produit n'est pas affecté](/guides/openvex-justifier-vulnerabilites-cra).

## Sources {#sources}

- [Règlement (UE) 2024/2847, article 13 et annexes I et VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Outils CycloneDX (en anglais)](https://cyclonedx.org/tool-center/)
- [Spécifications SPDX (en anglais)](https://spdx.dev/use/specifications/)
