---
slug: sbom-generation-by-ecosystem
order: 5
group: sbom
title: How to generate an SBOM for the CRA, by language
description: Commands for JavaScript, Python, Java, .NET, Go, Rust, PHP, Ruby and containers, plus what the Regulation asks for and how to choose the format.
updated: 2026-12-23
---
Annex I, Part II of the Cyber Resilience Act asks manufacturers to draw up a software bill of materials in a commonly used, machine-readable format. It has to cover at least the top-level dependencies of the product.

You do not have to publish it. It is part of the technical documentation, and authorities can ask for it. In practice, you will use it yourself first: it is what tells you whether a newly exploited component is inside something you ship.

## CycloneDX or SPDX {#format}

The Regulation does not name a format. Both are widely used and both work.

| | CycloneDX | SPDX |
|---|---|---|
| Origin | OWASP, security use | Linux Foundation, licence use |
| Standard | ECMA-424 | ISO/IEC 5962:2021 (version 2.2.1) |
| Good choice when | You track vulnerabilities and use VEX | Customers ask for licence information or already use it |

Choose one and use it for all your products. The commands below produce CycloneDX because most of these tools are maintained by that project.

## Before you start {#before}

- Generate the SBOM from the **lockfile or the build**, not from the version ranges in the manifest. A range such as `^4.17.0` does not say what you shipped.
- Leave out development dependencies if they are not in the product.
- Create it in CI, one for each release, and store it with the release.

## JavaScript and TypeScript {#npm}

This covers Node.js, React, Next.js and similar projects. npm includes the command:

```bash
npm sbom --sbom-format cyclonedx --omit dev > bom.json
```

For Yarn and pnpm, cdxgen reads their lockfiles:

```bash
npx @cyclonedx/cdxgen -t js -o bom.json
```

If you bundle code for the browser, remember that a library copied into the repository by hand will not appear. Add it manually.

## Python {#python}

For Django, FastAPI, Flask or any other package, use the CycloneDX tool on the environment you ship:

```bash
pip install cyclonedx-bom
cyclonedx-py environment .venv -o bom.json
```

It can also read `requirements.txt` with `cyclonedx-py requirements`, but then every line needs an exact version. System libraries inside wheels are not listed.

## Java and Kotlin {#java}

With Maven, including Spring Boot:

```bash
mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom
```

The result is in `target/bom.json`. For Gradle, add the `org.cyclonedx.bom` plugin and run `gradle cyclonedxBom`. Prefer this to reading `pom.xml`, where many versions come from a parent or a BOM and do not appear.

## .NET {#dotnet}

```bash
dotnet tool install --global CycloneDX
dotnet-CycloneDX MyApp.sln -o sbom -F Json
```

Turn on `packages.lock.json` so that restores are repeatable.

## Go and Rust {#go-rust}

```bash
cyclonedx-gomod app -json -output bom.json ./cmd/myapp
cargo cyclonedx --format json
```

For Go, `app` lists what is compiled into the binary, which is more accurate than the whole of `go.sum`.

## PHP {#php}

For Laravel, Symfony and other Composer projects:

```bash
composer require --dev cyclonedx/cyclonedx-php-composer
composer CycloneDX:make-sbom --omit=dev --output-format=JSON --output-file=bom.json
```

## Ruby {#ruby}

```bash
gem install cyclonedx-ruby
cyclonedx-ruby -p . -f json -o bom.json
```

It reads `Gemfile.lock`, so commit that file for applications.

## Containers and mixed products {#containers}

If you deliver an image, the operating system packages are part of it too:

```bash
syft my-image:1.4.0 -o cyclonedx-json=bom.json
```

## What to ask a supplier for in the contract {#supplier}

When you build in a component from another company, you have to check that it does not weaken your product (Article 13(5)). That is easier if the supplier has already agreed in writing what they will send you. Copy these points into your purchase conditions and fill in the brackets. The periods are for you to agree; the CRA does not set them for your contract.

1. The supplier delivers an SBOM with every version, in CycloneDX or SPDX and readable by software. It covers at least the direct dependencies, with name, exact version, `purl`, licence and hash.
2. The supplier names a contact for vulnerabilities: [email or web address].
3. The supplier tells us within [number] hours of learning that a vulnerability in the component is being actively exploited, or of a severe incident that affects it.
4. When a known vulnerability is published in a component of the SBOM, the supplier states within [number] working days whether the product is affected and why, preferably as a VEX file.
5. The supplier provides security updates until [date], at no extra cost, and says what each one corrects.
6. The supplier gives [number] months' notice before ending support, changing the maintainer or withdrawing a version.
7. The supplier keeps the SBOM of every delivered version for [number] years and sends it to us or to the authorities on request.

For point 3, agree a short period: once you know that a vulnerability in your product is being exploited, you have 24 hours for [your own early warning](/guides/article-14-enisa-24h-reporting). For point 7, bear in mind that your technical documentation is kept for at least ten years (Article 13(13)).

An open source project without a contract owes you none of this. In that case you check the component yourself and write down what you looked at. This text is a starting point, not legal advice: have whoever handles your contracts review it.

## Check the result {#check}

1. The name and version of the product are filled in.
2. Every component has a version and a package URL (`purl`). Without it, vulnerability lookups are unreliable.
3. The number of components looks right for the project.
4. The date and version match the release.

Then open it in the [scanner](/#scanner). It also reviews the file itself: which data is missing and which components appear outside the dependency tree. Known vulnerabilities will need a decision: update, mitigate, or [explain why the product is not affected](/guides/openvex-eu-cra-vulnerability-evidence).

## Sources {#sources}

- [Regulation (EU) 2024/2847, Article 13 and Annexes I and VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [CycloneDX tool centre](https://cyclonedx.org/tool-center/)
- [SPDX specifications](https://spdx.dev/use/specifications/)
