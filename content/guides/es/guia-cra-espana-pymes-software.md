---
slug: guia-cra-espana-pymes-software
order: 1
group: sme
title: Reglamento de Ciberresiliencia (CRA): guía para pymes de software en España
description: Qué productos entran, qué se aplica ya, qué llega en diciembre de 2027 y por dónde empezar si sois pocos en el equipo.
updated: 2026-12-24
---
El Reglamento (UE) 2024/2847, conocido como CRA, fija requisitos de ciberseguridad para el software y el hardware que se venden en la Unión Europea. Al ser un reglamento, se aplica directamente en España sin esperar a una ley nacional.

Si vendes una aplicación, un plugin, un programa de escritorio o un dispositivo conectado con tu nombre o tu marca, eres su fabricante, aunque seáis dos personas.

## ¿Entra tu producto? {#ambito}

| Caso | ¿Entra normalmente? |
|---|---|
| Aplicación de escritorio o móvil de pago | Sí |
| Plugin gratuito con versión de pago | Sí |
| Dispositivo conectado con tu firmware | Sí |
| Servicio web que solo se usa en el navegador | Normalmente no. Puede aplicarse NIS2 |
| Servidor sin el que tu aplicación móvil no funciona | Sí, como parte del producto |
| Proyecto de código abierto sin actividad comercial | No |

La mayoría del software no está en las listas de productos importantes o críticos (anexos III y IV), así que puedes evaluarlo tú mismo. El [clasificador](/?lang=es#classifier) te da una primera orientación.

## Fechas {#fechas}

- **Desde el 11 de septiembre de 2026** hay que notificar las vulnerabilidades explotadas activamente y los incidentes graves. También en productos vendidos antes.
- **Desde el 11 de diciembre de 2027** se aplica el resto: requisitos esenciales, documentación técnica, declaración UE de conformidad y marcado CE.

Puedes [añadir estas fechas a tu calendario](/calendars/cra-milestones-es.ics) (archivo .ics).

## Lo que ya es obligatorio: notificar {#notificar}

Cuando tengas constancia de que alguien está explotando una vulnerabilidad de tu producto, los plazos son estos:

1. Alerta temprana en 24 horas.
2. Notificación en 72 horas, con la información general y las medidas tomadas.
3. Informe final, como máximo 14 días después de que haya una corrección o una medida de mitigación.

En los incidentes graves, el informe final se entrega en el plazo de un mes desde la notificación de 72 horas.

Se notifica una sola vez, en la plataforma única de ENISA. El aviso llega también al CSIRT coordinador del país donde tienes el establecimiento principal. Además, tienes que informar a los usuarios afectados. Los pasos completos están en la [guía del artículo 14](/guides/articulo-14-notificar-enisa-24-horas-cra).

## Cinco tareas para empezar {#empezar}

1. **Pon un contacto de seguridad** en tu web y una política breve de divulgación coordinada de vulnerabilidades.
2. **Genera un SBOM** en cada versión, es decir, la lista de componentes del programa. Guárdalo junto a la versión publicada.
3. **Decide quién notifica** y quién lo sustituye en vacaciones. Preparad el acceso a la plataforma antes de necesitarlo.
4. **Fija el período de soporte.** Son cinco años como mínimo, salvo que se espere usar el producto durante menos tiempo. La fecha final debe verse al comprar.
5. **Haz la evaluación de riesgos** y compárala con los requisitos del anexo I. De ahí sale el resto de la [documentación técnica](/guides/anexo-vii-documentacion-tecnica-cra-guia).

## Multas y ventajas para empresas pequeñas {#multas}

El máximo es de 15 millones de euros o el 2,5 % de la facturación mundial anual, la cifra más alta. Se aplica al incumplimiento de los requisitos esenciales y de las obligaciones de los artículos 13 y 14. Otras infracciones tienen límites de 10 millones o el 2 %, y de 5 millones o el 1 %.

Las microempresas y pequeñas empresas no pueden recibir una multa por incumplir el plazo de 24 horas de la alerta temprana. Los demás plazos sí les afectan. También podrán usar un formato simplificado de documentación técnica cuando la Comisión lo publique.

## Dónde pedir ayuda en España {#ayuda}

INCIBE atiende a empresas y ciudadanos en el teléfono 017, gratuito y confidencial. No sustituye a la notificación en la plataforma de ENISA ni al asesoramiento jurídico, pero sirve para resolver dudas de ciberseguridad.

La declaración UE de conformidad debe estar en las lenguas que exija cada país donde vendes. Si vendes fuera de España, tenlo en cuenta al [prepararla](/guides/anexo-v-declaracion-conformidad-ue-cra).

## Fuentes {#fuentes}

- [Reglamento (UE) 2024/2847, artículos 2, 3, 13, 14, 33, 64 y 71](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [ENISA: plataforma única de notificación (en inglés)](https://www.enisa.europa.eu/news/the-cra-single-reporting-platform-is-launched)
- [INCIBE: 017, Tu Ayuda en Ciberseguridad](https://www.incibe.es/linea-de-ayuda-en-ciberseguridad)
