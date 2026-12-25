---
slug: anexo-vii-documentacion-tecnica-cra-guia
order: 2
group: annex-vii
title: Anexo VII del CRA: cómo preparar la documentación técnica del software
description: Las ocho partes del expediente, qué poner en cada una si haces software y los fallos que conviene buscar antes de firmar.
updated: 2026-12-24
---
La documentación técnica es el expediente que demuestra que tu producto cumple los requisitos del anexo I del Reglamento de Ciberresiliencia. No se publica ni se envía a nadie por defecto. Se guarda y se entrega si lo pide una autoridad de vigilancia del mercado.

Tiene que existir antes de introducir el producto en el mercado. La obligación se aplica desde el 11 de diciembre de 2027. Hay que conservarla al menos diez años, o durante el período de soporte si este es más largo (artículo 13, apartado 13).

Puedes partir de nuestro [esquema gratuito del anexo VII](/downloads/annex-vii-outline.md), un archivo de texto en inglés con las ocho partes y las preguntas de cada una.

## Las ocho partes {#partes}

| Parte | Qué pide | Qué suele aportar un equipo de software |
|---|---|---|
| 1 | Descripción general | Finalidad, versiones que afectan al cumplimiento e información para el usuario del anexo II |
| 2 | Diseño, desarrollo y gestión de vulnerabilidades | Arquitectura, SBOM, política de divulgación y distribución segura de actualizaciones |
| 3 | Evaluación de riesgos de ciberseguridad | Amenazas y cómo se aplica cada requisito del anexo I |
| 4 | Período de soporte | Los datos con los que decidiste su duración |
| 5 | Normas aplicadas | Normas armonizadas, especificaciones comunes o tus propias soluciones |
| 6 | Informes de pruebas | Resultados que demuestran la conformidad |
| 7 | Declaración UE de conformidad | Una copia de la declaración |
| 8 | SBOM previa solicitud | El SBOM, si una autoridad lo pide de forma motivada |

## Empieza por la evaluación de riesgos {#riesgos}

La parte 3 determina el contenido de las demás. Una evaluación útil dice qué protege el producto, quién podría atacarlo, por dónde y qué has hecho para evitarlo.

Repasa uno a uno los trece puntos del anexo I, parte I, apartado 2: configuración segura por defecto, control de acceso, cifrado, minimización de datos, registro de actividad, borrado seguro y los demás. Si alguno no se aplica, escribe por qué. Una casilla vacía parece algo que nadie ha revisado.

## Describe la arquitectura real {#arquitectura}

En un producto pequeño suele bastar con un diagrama y dos páginas. Incluye también lo que se ejecuta en tus servidores si el producto pierde alguna función sin ello, porque ese tratamiento de datos a distancia forma parte del producto (artículo 3, punto 2).

## SBOM y vulnerabilidades {#sbom}

El Reglamento pide una nomenclatura de materiales del software (SBOM) en un formato de uso común y legible por máquina. Debe cubrir al menos las dependencias de primer nivel. Genérala al compilar, guarda una por versión y anota dónde está. Consulta [los comandos para cada lenguaje](/guides/generar-sbom-por-lenguaje-cra).

Añade la política de divulgación coordinada, una prueba de que el contacto de seguridad funciona y una explicación de cómo reciben y comprueban los usuarios las actualizaciones.

## Período de soporte {#soporte}

Debe reflejar el tiempo durante el que se espera usar el producto. El mínimo es de cinco años, salvo que ese uso previsto sea más corto. Escribe qué tuviste en cuenta: lo que esperan los usuarios, productos parecidos o la vida útil de los componentes.

## Fallos habituales {#fallos}

- El expediente describe la versión 1.0 y ya vendes la 3.2.
- El SBOM se exportó una vez a mano y no corresponde a ninguna versión.
- Los informes de pruebas dicen «correcto» sin fecha, versión ni alcance.
- La evaluación de riesgos habla de la red de la empresa y no del producto.
- Nadie sabe quién aprobó el documento.

## Si tu empresa es pequeña {#pequenas}

Las microempresas y pequeñas empresas podrán presentar la documentación en un formato simplificado que debe definir la Comisión (artículo 33, apartado 5). Se simplifica el formato, no los requisitos que tiene que cumplir el producto.

Cuando el expediente esté completo, puedes redactar la [declaración UE de conformidad](/guides/anexo-v-declaracion-conformidad-ue-cra).

## Fuentes {#fuentes}

- [Reglamento (UE) 2024/2847, artículos 13, 31 y 33, y anexos I, II y VII](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
