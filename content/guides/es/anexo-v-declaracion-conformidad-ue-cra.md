---
slug: anexo-v-declaracion-conformidad-ue-cra
order: 3
group: annex-v
title: Anexo V del CRA: cómo redactar la declaración UE de conformidad
description: Los ocho datos obligatorios, la evaluación que tiene que ir antes y los errores que dejan la declaración sin valor.
updated: 2026-12-24
---
En la declaración UE de conformidad, el fabricante afirma bajo su propia responsabilidad que el producto cumple el Reglamento de Ciberresiliencia. Al redactarla asumes esa responsabilidad. Hará falta para los productos que se introduzcan en el mercado desde el 11 de diciembre de 2027.

Es el último paso. Antes van la evaluación de riesgos, la [documentación técnica](/guides/anexo-vii-documentacion-tecnica-cra-guia) y la evaluación de la conformidad. Si la firmas sin tenerlas, estarás afirmando algo que no puedes demostrar.

## Los ocho datos {#datos}

1. **Producto.** Nombre, tipo y cualquier dato que lo identifique de forma única. En software, indica la versión o el intervalo de versiones.
2. **Fabricante.** Nombre y dirección, o los de su representante autorizado.
3. **Responsabilidad.** La afirmación de que la declaración se emite bajo la exclusiva responsabilidad de quien la firma.
4. **Objeto.** Los datos que permiten rastrear el producto. Puedes añadir una fotografía si ayuda.
5. **Conformidad.** La afirmación de que cumple la legislación de armonización de la Unión que corresponda.
6. **Referencias.** Las normas armonizadas, especificaciones comunes o certificaciones utilizadas.
7. **Organismo notificado.** Si ha intervenido: nombre, número, procedimiento y certificado.
8. **Información adicional.** En nombre de quién se firma, lugar y fecha, nombre, cargo y firma.

Si varias normas de la Unión exigen una declaración para el mismo producto, se hace una sola que las cubra todas (artículo 28).

## Qué evaluación va antes {#evaluacion}

| Producto | Procedimiento |
|---|---|
| No aparece en los anexos III ni IV | Puedes autoevaluarlo (módulo A). Es el caso de la mayoría del software |
| Importante, clase I | Autoevaluación solo si aplicas por completo normas armonizadas, especificaciones comunes o una certificación adecuada. Si no, interviene un tercero |
| Importante, clase II | Tercero: módulos B y C, módulo H o un certificado europeo adecuado |
| Crítico, anexo IV | Certificado europeo cuando lo exija un acto delegado. Si no, igual que la clase II |

Los gestores de contraseñas, las VPN y los navegadores son ejemplos de clase I. Los cortafuegos, los hipervisores y los entornos de ejecución de contenedores son de clase II.

El software libre incluido en el anexo III puede seguir cualquiera de los procedimientos si su documentación técnica es pública (artículo 32, apartado 5).

## El punto 6 si no hay norma armonizada {#normas}

No pongas una norma porque suene parecida. La ISO/IEC 27001 trata de cómo gestiona la seguridad una organización y no da presunción de conformidad a un producto según este Reglamento. Comprueba si la referencia de la norma se ha publicado para el CRA en el Diario Oficial. Si no has aplicado ninguna, dilo y explica tus soluciones en la parte 5 de la documentación técnica.

Las dos primeras normas europeas escritas para el CRA, EN 40000-1-1 (vocabulario) y EN 40000-1-2 (principios, gestión de riesgos y ciclo de vida), se publicaron el 18 de noviembre de 2026. Eso todavía no las convierte en armonizadas a estos efectos: a 24 de diciembre de 2026 no habíamos encontrado ninguna de las dos citada en el Diario Oficial. Puedes usarlas como método y decirlo, sin alegar presunción de conformidad.

## Idiomas y conservación {#idiomas}

La declaración debe estar en las lenguas que exija cada Estado miembro donde vendes. Con el producto puedes entregar el texto completo o una declaración simplificada con la dirección exacta de internet donde se encuentra.

Guárdala al menos diez años desde la introducción en el mercado, o durante el período de soporte si es más largo. Actualízala cuando un cambio del producto afecte a lo que dice.

## Errores que conviene evitar {#errores}

- Nombrar una gama de productos y no la versión evaluada.
- Usar un nombre comercial que no coincide con el del registro mercantil.
- No indicar quién firma, o firmar sin poder para representar a la empresa.
- Copiar el número de un organismo notificado que no ha intervenido.
- Poner el marcado CE antes de tener la declaración.

La [herramienta gratuita](/?lang=es#workspace) prepara un borrador con los datos que rellenes. Revísalo antes de firmarlo.

## Fuentes {#fuentes}

- [Reglamento (UE) 2024/2847, artículos 13, 28, 30 y 32, y anexos III, IV, V y VI](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Página de la Comisión sobre las normas del CRA (en inglés)](https://digital-strategy.ec.europa.eu/en/policies/cra-standardisation)
