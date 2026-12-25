---
slug: plugins-apps-saas-cra
order: 6
group: plugins
title: Plugins, apps y SaaS: ¿les afecta el CRA?
description: Cómo se aplica el Reglamento a plugins de WordPress, apps de Shopify, apps móviles, software libre y servicios en la nube, con las preguntas que deciden cada caso.
updated: 2026-12-24
---
El Reglamento de Ciberresiliencia se aplica a los productos con elementos digitales: software y hardware que se comercializa en la Unión dentro de una actividad comercial y cuyo uso implica conectarse a un dispositivo o a una red. Que te afecte depende de dos preguntas: ¿es un producto? y ¿hay actividad comercial?

## Respuestas rápidas {#quick}

| Qué ofreces | ¿Suele estar incluido? |
|---|---|
| Plugin o tema de pago que instala el cliente | Sí |
| Plugin gratuito con versión de pago | Sí, hay actividad comercial |
| Plugin gratuito de código abierto, sin monetizar | No |
| App móvil o de escritorio que usa tu propio servidor | Sí, y también la parte del servidor |
| Aplicación que solo funciona en tus servidores y se usa desde el navegador | Normalmente no como producto. Puede aplicarse NIS2 |
| Página web para un cliente | Normalmente no |
| Plugin escrito para un solo cliente | Es posible. Depende de cómo se suministre |

El resto de la guía explica el porqué. En los casos dudosos, pide asesoramiento jurídico.

## Plugins y temas {#plugins}

Un plugin de WordPress es software que se entrega para instalarlo en el sistema de otra persona. Si lo vendes, eres su fabricante. También lo eres si lo distribuyes con tu nombre aunque el código lo haya escrito otra persona.

La tienda donde lo vendes no asume tus obligaciones. Que la tienda lo revise no equivale a una evaluación de la conformidad.

La mayoría de los plugins no está en las listas de productos importantes o críticos, así que se permite la autoevaluación. Hay excepciones: un plugin cuya función principal sea gestionar contraseñas, identidades o accesos, o detectar software malicioso, puede ser un producto importante de la clase I.

## Apps de tienda y SaaS {#saas}

Una aplicación que funciona por completo en tus servidores y se usa desde el navegador es un servicio. Para los servicios en la nube, los considerandos del Reglamento remiten a NIS2, que afecta sobre todo a empresas medianas y grandes.

Esto cambia si además entregas algo que el cliente instala. Una extensión del tema, un conector, una app móvil o un agente son productos. El servidor del que dependen es entonces **tratamiento de datos a distancia**: si lo has diseñado tú, o alguien bajo tu responsabilidad, y sin él el producto pierde alguna de sus funciones, forma parte del producto y tiene que cumplir los requisitos (artículo 3, punto 2).

Por eso una app de Shopify que inserta un script en la tienda necesita un análisis más detallado que un simple panel web.

## Software libre y de código abierto {#open-source}

Publicar código no te convierte en fabricante. Según los considerandos, estos son indicios de actividad comercial:

- Cobrar un precio por el software.
- Cobrar por el soporte más de lo que te cuesta.
- Usarlo para monetizar otro servicio u otra plataforma.
- Exigir datos personales por motivos distintos de la seguridad, la compatibilidad o la interoperabilidad.
- Aceptar donaciones superiores a los costes con intención de obtener beneficios.

Contribuir a un proyecto que vende otra persona no te hace responsable de su producto. La empresa que integra tu componente tiene que hacer sus propias comprobaciones (artículo 13, apartado 5).

## Qué hacer si te afecta {#steps}

1. Publica una dirección de contacto para vulnerabilidades y una política de divulgación breve.
2. Genera un [SBOM](/guides/generar-sbom-por-lenguaje-cra) para cada versión. Un plugin suele llevar bibliotecas de PHP y de JavaScript: incluye las dos.
3. Ofrece las actualizaciones de seguridad por un canal seguro, automáticas por defecto cuando tenga sentido y separadas de las funciones nuevas cuando sea técnicamente posible.
4. Indica hasta cuándo darás actualizaciones de seguridad. El mínimo son cinco años, salvo que se espere que el producto se use menos tiempo.
5. Prepárate para [notificar en 24 y 72 horas](/guides/articulo-14-notificar-enisa-24-horas-cra). Esto ya se aplica.
6. Antes del 11 de diciembre de 2027, completa la [documentación técnica](/guides/anexo-vii-documentacion-tecnica-cra-guia) y la [declaración](/guides/anexo-v-declaracion-conformidad-ue-cra).

## Si vendes desde fuera de la Unión {#outside}

El Reglamento mira dónde se comercializa el producto, no dónde estás tú. Quien desarrolla en otro país y vende un plugin a clientes de la Unión tiene las mismas obligaciones.

## Fuentes {#sources}

- [Reglamento (UE) 2024/2847, artículos 2, 3 y 13, considerandos 11, 12, 15 y 18, anexo III](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
