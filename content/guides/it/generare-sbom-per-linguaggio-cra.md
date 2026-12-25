---
slug: generare-sbom-per-linguaggio-cra
order: 5
group: sbom
title: Come generare una SBOM per il CRA nel tuo linguaggio
description: Comandi per JavaScript, Python, Java, .NET, Go, Rust, PHP, Ruby e container, che cosa chiede il regolamento e come scegliere il formato.
updated: 2026-12-24
---
L'allegato I, parte II, del regolamento sulla ciberresilienza chiede ai fabbricanti una distinta base del software (SBOM) in un formato di uso comune e leggibile da una macchina. Deve comprendere almeno le dipendenze di primo livello del prodotto.

Non devi pubblicarla. Fa parte della documentazione tecnica e le autorità possono richiederla. In pratica sei tu a usarla di più: ti dice se un componente sotto attacco si trova dentro qualcosa che consegni.

## CycloneDX o SPDX {#format}

Il regolamento non indica un formato. Entrambi sono molto diffusi ed entrambi vanno bene.

| | CycloneDX | SPDX |
|---|---|---|
| Origine | OWASP, uso nella sicurezza | Linux Foundation, uso per le licenze |
| Norma | ECMA-424 | ISO/IEC 5962:2021 (versione 2.2.1) |
| Adatto se | Segui le vulnerabilità e usi VEX | I clienti chiedono dati sulle licenze o lo usano già |

Scegline uno e usalo per tutti i prodotti. I comandi di questa guida generano CycloneDX, perché quel progetto mantiene la maggior parte di questi strumenti.

## Prima di iniziare {#before}

- Genera la SBOM dal **file di lock o dalla build**, non dagli intervalli di versioni del manifesto. Un intervallo come `^4.17.0` non dice che cosa hai consegnato.
- Escludi le dipendenze di sviluppo se non sono nel prodotto.
- Creala nell'integrazione continua, una per ogni versione, e conservala insieme a essa.

## JavaScript e TypeScript {#npm}

Vale per Node.js, React, Next.js e progetti simili. npm include già il comando:

```bash
npm sbom --sbom-format cyclonedx --omit dev > bom.json
```

Con Yarn e pnpm, cdxgen legge i loro file di lock:

```bash
npx @cyclonedx/cdxgen -t js -o bom.json
```

Se impacchetti codice per il browser, ricorda che una libreria copiata a mano nel repository non comparirà. Aggiungila tu.

## Python {#python}

Per Django, FastAPI, Flask o qualsiasi altro pacchetto, usa lo strumento di CycloneDX sull'ambiente che consegni:

```bash
pip install cyclonedx-bom
cyclonedx-py environment .venv -o bom.json
```

Può leggere anche `requirements.txt` con `cyclonedx-py requirements`, ma in quel caso ogni riga deve avere una versione esatta. Le librerie di sistema dentro i wheel non sono elencate.

## Java e Kotlin {#java}

Con Maven, anche per Spring Boot:

```bash
mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom
```

Il risultato è in `target/bom.json`. Per Gradle, aggiungi il plugin `org.cyclonedx.bom` ed esegui `gradle cyclonedxBom`. È meglio che leggere `pom.xml`, dove molte versioni arrivano da un parent o da un BOM e non si vedono.

## .NET {#dotnet}

```bash
dotnet tool install --global CycloneDX
dotnet-CycloneDX MyApp.sln -o sbom -F Json
```

Attiva `packages.lock.json` perché i ripristini siano ripetibili.

## Go e Rust {#go-rust}

```bash
cyclonedx-gomod app -json -output bom.json ./cmd/myapp
cargo cyclonedx --format json
```

In Go, `app` elenca ciò che viene compilato nel binario, ed è più preciso dell'intero `go.sum`.

## PHP {#php}

Per Laravel, Symfony e altri progetti con Composer:

```bash
composer require --dev cyclonedx/cyclonedx-php-composer
composer CycloneDX:make-sbom --omit=dev --output-format=JSON --output-file=bom.json
```

## Ruby {#ruby}

```bash
gem install cyclonedx-ruby
cyclonedx-ruby -p . -f json -o bom.json
```

Legge `Gemfile.lock`, quindi includi quel file nel repository delle tue applicazioni.

## Container e prodotti misti {#containers}

Se consegni un'immagine, ne fanno parte anche i pacchetti del sistema operativo:

```bash
syft my-image:1.4.0 -o cyclonedx-json=bom.json
```

## Cosa chiedere a un fornitore nel contratto {#supplier}

Se integri un componente di un'altra azienda, devi verificare che non indebolisca il tuo prodotto (articolo 13, paragrafo 5). È più facile se il fornitore ha già accettato per iscritto che cosa ti invierà. Copia questi punti nelle tue condizioni di acquisto e compila le parentesi. I termini li concordate voi; il CRA non li fissa per il tuo contratto.

1. Il fornitore consegna una SBOM con ogni versione, in CycloneDX o SPDX e leggibile da un programma. Copre almeno le dipendenze dirette, con nome, versione esatta, `purl`, licenza e hash.
2. Il fornitore indica un contatto per le vulnerabilità: [e-mail o indirizzo web].
3. Il fornitore ci avvisa entro [numero] ore da quando sa che una vulnerabilità del componente è attivamente sfruttata o che un incidente grave lo riguarda.
4. Quando viene pubblicata una vulnerabilità nota in un componente della SBOM, il fornitore indica entro [numero] giorni lavorativi se il prodotto è interessato e perché, preferibilmente con un file VEX.
5. Il fornitore mette a disposizione aggiornamenti di sicurezza fino al [data], senza costi aggiuntivi, e spiega che cosa corregge ciascuno.
6. Il fornitore avvisa con [numero] mesi di anticipo prima di terminare il supporto, cambiare chi si occupa della manutenzione o ritirare una versione.
7. Il fornitore conserva la SBOM di ogni versione consegnata per [numero] anni e la invia su richiesta a noi o alle autorità.

Per il punto 3 concorda un termine breve: quando sai che una vulnerabilità del tuo prodotto è sfruttata, hai 24 ore per [il tuo preallarme](/guides/articolo-14-notifica-enisa-24-ore-cra). Per il punto 7, tieni conto che la tua documentazione tecnica si conserva per almeno dieci anni (articolo 13, paragrafo 13).

Un progetto open source senza contratto non ti deve nulla di tutto questo. In quel caso verifica tu il componente e annota che cosa hai controllato. Questo testo è un punto di partenza, non una consulenza legale: fallo rivedere a chi segue i tuoi contratti.

## Controlla il risultato {#check}

1. Il nome e la versione del prodotto sono compilati.
2. Ogni componente ha una versione e un indirizzo di pacchetto (`purl`). Senza, la ricerca delle vulnerabilità non è affidabile.
3. Il numero di componenti è plausibile per il progetto.
4. La data e la versione corrispondono a ciò che consegni.

Poi aprila nello [scanner](/#scanner). Controlla anche il file stesso: quali dati mancano e quali componenti restano fuori dall'albero delle dipendenze. Ogni vulnerabilità nota richiederà una decisione: aggiornare, mitigare o [spiegare perché il prodotto non è interessato](/guides/openvex-giustificare-vulnerabilita-cra).

## Fonti {#sources}

- [Regolamento (UE) 2024/2847, articolo 13 e allegati I e VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Strumenti di CycloneDX (in inglese)](https://cyclonedx.org/tool-center/)
- [Specifiche di SPDX (in inglese)](https://spdx.dev/use/specifications/)
