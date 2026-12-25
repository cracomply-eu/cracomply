---
slug: generar-sbom-por-lenguaje-cra
order: 5
group: sbom
title: Cómo generar un SBOM para el CRA según tu lenguaje
description: Comandos para JavaScript, Python, Java, .NET, Go, Rust, PHP, Ruby y contenedores, qué pide el Reglamento y cómo elegir el formato.
updated: 2026-12-24
---
El anexo I, parte II, del Reglamento de Ciberresiliencia pide a los fabricantes una lista de componentes de software (SBOM) en un formato de uso común y legible por máquina. Debe incluir al menos las dependencias de primer nivel del producto.

No tienes que publicarla. Forma parte de la documentación técnica y las autoridades pueden pedírtela. En la práctica, quien más la usa eres tú: es lo que te dice si un componente que se está atacando está dentro de algo que entregas.

## CycloneDX o SPDX {#format}

El Reglamento no nombra ningún formato. Los dos se usan mucho y los dos sirven.

| | CycloneDX | SPDX |
|---|---|---|
| Origen | OWASP, uso en seguridad | Linux Foundation, uso en licencias |
| Norma | ECMA-424 | ISO/IEC 5962:2021 (versión 2.2.1) |
| Encaja bien si | Sigues vulnerabilidades y usas VEX | Tus clientes piden datos de licencias o ya lo usan |

Elige uno y úsalo en todos tus productos. Los comandos de esta guía generan CycloneDX porque ese proyecto mantiene la mayoría de estas herramientas.

## Antes de empezar {#before}

- Genera el SBOM a partir del **archivo de bloqueo o de la compilación**, no de los rangos de versiones del manifiesto. Un rango como `^4.17.0` no dice qué entregaste.
- Deja fuera las dependencias de desarrollo si no van en el producto.
- Créalo en tu integración continua, uno por cada versión, y guárdalo con ella.

## JavaScript y TypeScript {#npm}

Sirve para Node.js, React, Next.js y proyectos parecidos. npm ya trae el comando:

```bash
npm sbom --sbom-format cyclonedx --omit dev > bom.json
```

Con Yarn y pnpm, cdxgen lee sus archivos de bloqueo:

```bash
npx @cyclonedx/cdxgen -t js -o bom.json
```

Si empaquetas código para el navegador, recuerda que una biblioteca copiada a mano en el repositorio no aparecerá. Añádela tú.

## Python {#python}

Para Django, FastAPI, Flask o cualquier otro paquete, usa la herramienta de CycloneDX sobre el entorno que entregas:

```bash
pip install cyclonedx-bom
cyclonedx-py environment .venv -o bom.json
```

También puede leer `requirements.txt` con `cyclonedx-py requirements`, pero entonces cada línea necesita una versión exacta. Las bibliotecas del sistema incluidas dentro de los wheels no aparecen.

## Java y Kotlin {#java}

Con Maven, también en Spring Boot:

```bash
mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom
```

El resultado queda en `target/bom.json`. En Gradle, añade el complemento `org.cyclonedx.bom` y ejecuta `gradle cyclonedxBom`. Es mejor que leer `pom.xml`, donde muchas versiones vienen de un padre o de un BOM y no se ven.

## .NET {#dotnet}

```bash
dotnet tool install --global CycloneDX
dotnet-CycloneDX MyApp.sln -o sbom -F Json
```

Activa `packages.lock.json` para que las restauraciones sean repetibles.

## Go y Rust {#go-rust}

```bash
cyclonedx-gomod app -json -output bom.json ./cmd/myapp
cargo cyclonedx --format json
```

En Go, `app` enumera lo que se compila en el binario, que es más exacto que todo `go.sum`.

## PHP {#php}

Para Laravel, Symfony y otros proyectos con Composer:

```bash
composer require --dev cyclonedx/cyclonedx-php-composer
composer CycloneDX:make-sbom --omit=dev --output-format=JSON --output-file=bom.json
```

## Ruby {#ruby}

```bash
gem install cyclonedx-ruby
cyclonedx-ruby -p . -f json -o bom.json
```

Lee `Gemfile.lock`, así que incluye ese archivo en el repositorio de tus aplicaciones.

## Contenedores y productos mixtos {#containers}

Si entregas una imagen, los paquetes del sistema operativo también forman parte de ella:

```bash
syft my-image:1.4.0 -o cyclonedx-json=bom.json
```

## Qué pedir a un proveedor en el contrato {#supplier}

Si incorporas un componente de otra empresa, tienes que comprobar que no debilita tu producto (artículo 13, apartado 5). Es más fácil si el proveedor ya ha aceptado por escrito qué te va a enviar. Copia estos puntos en tus condiciones de compra y rellena los corchetes. Los plazos los acordáis vosotros; el CRA no los fija para tu contrato.

1. El proveedor entrega un SBOM con cada versión, en CycloneDX o SPDX y legible por programas. Cubre al menos las dependencias directas, con nombre, versión exacta, `purl`, licencia y hash.
2. El proveedor indica un contacto para vulnerabilidades: [correo o dirección web].
3. El proveedor nos avisa en un máximo de [número] horas desde que sabe que una vulnerabilidad del componente se está explotando activamente, o de un incidente grave que le afecte.
4. Cuando se publica una vulnerabilidad conocida en un componente del SBOM, el proveedor indica en [número] días laborables si el producto está afectado y por qué, preferiblemente con un archivo VEX.
5. El proveedor ofrece actualizaciones de seguridad hasta el [fecha], sin coste adicional, y explica qué corrige cada una.
6. El proveedor avisa con [número] meses de antelación antes de terminar el soporte, cambiar de responsable del mantenimiento o retirar una versión.
7. El proveedor conserva el SBOM de cada versión entregada durante [número] años y nos lo envía, a nosotros o a las autoridades, cuando se le pida.

En el punto 3, acuerda un plazo corto: cuando sabes que una vulnerabilidad de tu producto se está explotando, tienes 24 horas para [tu propia alerta temprana](/guides/articulo-14-notificar-enisa-24-horas-cra). En el punto 7, ten en cuenta que tu documentación técnica se conserva al menos diez años (artículo 13, apartado 13).

Un proyecto de código abierto sin contrato no te debe nada de esto. En ese caso, comprueba tú el componente y anota qué has mirado. Este texto es un punto de partida, no asesoramiento legal: pide que lo revise quien lleve tus contratos.

## Comprueba el resultado {#check}

1. Aparecen el nombre y la versión del producto.
2. Cada componente tiene versión y una dirección de paquete (`purl`). Sin ella, la búsqueda de vulnerabilidades no es fiable.
3. El número de componentes es razonable para el proyecto.
4. La fecha y la versión coinciden con lo que entregas.

Después ábrelo en el [escáner](/#scanner). También revisa el propio archivo: qué datos faltan y qué componentes quedan fuera del árbol de dependencias. Cada vulnerabilidad conocida necesitará una decisión: actualizar, mitigar o [explicar por qué no afecta al producto](/guides/openvex-justificar-vulnerabilidades-cra).

## Fuentes {#sources}

- [Reglamento (UE) 2024/2847, artículo 13 y anexos I y VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Herramientas de CycloneDX (en inglés)](https://cyclonedx.org/tool-center/)
- [Especificaciones de SPDX (en inglés)](https://spdx.dev/use/specifications/)
