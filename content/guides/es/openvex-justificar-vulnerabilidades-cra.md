---
slug: openvex-justificar-vulnerabilidades-cra
order: 8
group: openvex
title: OpenVEX: cómo dejar constancia de que una vulnerabilidad no afecta a tu producto
description: Los cuatro estados, las cinco justificaciones admitidas, un ejemplo completo y cómo encaja VEX con las obligaciones del CRA.
updated: 2026-12-24
---
El escaneo de una aplicación normal devuelve decenas de vulnerabilidades, y muchas no se pueden explotar en ese producto. VEX (Vulnerability Exploitability eXchange) es una forma de escribir esa decisión para que la pueda leer una persona o una herramienta. OpenVEX es uno de sus formatos más sencillos: un archivo JSON pequeño.

El Reglamento de Ciberresiliencia no exige VEX por su nombre. Pide identificar las vulnerabilidades, tratarlas sin demora según su riesgo y documentarlo (anexo I, parte II). Un archivo VEX es una buena manera de guardar esa prueba.

## Los cuatro estados {#estados}

| Estado | Qué significa | Qué más tienes que dar |
|---|---|---|
| `not_affected` | No se puede atacar el producto con esta vulnerabilidad | Una justificación o una explicación del impacto |
| `affected` | El producto está afectado y hay que hacer algo | Qué deben hacer los usuarios |
| `fixed` | Esta versión incluye la corrección | Nada más |
| `under_investigation` | Todavía no lo sabes | Nada más, pero actualízalo pronto |

## Las cinco justificaciones {#justificaciones}

- `component_not_present`: el componente no está en el producto.
- `vulnerable_code_not_present`: el componente está, pero sin el código vulnerable, por ejemplo porque se quitó al compilar.
- `vulnerable_code_not_in_execute_path`: el código está y tu producto nunca lo llama.
- `vulnerable_code_cannot_be_controlled_by_adversary`: se ejecuta, pero un atacante no puede llegar a él con sus propios datos.
- `inline_mitigations_already_exist`: hay protecciones incorporadas que frenan el ataque y el usuario no puede desactivarlas.

La tercera es la más usada y la que más se equivoca. «No usamos esa función» no basta si otra dependencia sí la usa. Revisa la cadena de llamadas o usa una herramienta de alcanzabilidad, y anota cómo lo comprobaste.

## Un ejemplo completo {#ejemplo}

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
      "impact_statement": "La aplicación y sus dependencias no llaman a lodash.template. Comprobado el 1 de diciembre de 2026 con una búsqueda en el paquete de producción."
    }
  ]
}
```

El identificador del producto tiene que incluir la versión. Una declaración sobre la 3.2.0 no dice nada de la 3.3.0.

## Cómo trabajar con él {#proceso}

1. Escanea cada versión que publiques y haz la lista de vulnerabilidades.
2. Empieza con todas en `under_investigation`.
3. Decide por orden de riesgo: primero las que ya se están explotando y después las que tienen más probabilidad de explotarse.
4. Anota la decisión, el motivo, la persona y la fecha.
5. Sube la versión del documento cada vez que cambie una declaración y conserva las anteriores.
6. Revisa las decisiones cuando cambie el código o la información sobre la vulnerabilidad.

## Lo que VEX no hace {#limites}

No sustituye a la corrección. El anexo I pide que los productos se comercialicen sin vulnerabilidades explotables conocidas, así que marcar algo como `affected` es el principio del trabajo y no el final.

Tampoco sustituye a la notificación. Si la vulnerabilidad se está explotando activamente en tu producto, se aplican los [plazos del artículo 14](/guides/articulo-14-notificar-enisa-24-horas-cra), diga lo que diga tu archivo VEX.

Y un `not_affected` falso es peor que no tener ninguno, porque tus clientes se fiarán de él.

En el [escáner](/?lang=es#scanner) puedes anotar esta decisión para cada aviso. El Kit Pro, de pago, exporta las decisiones como borrador de OpenVEX, y no marca nada como «no afectado» en tu lugar. Esa decisión es tuya.

## Fuentes {#fuentes}

- [Reglamento (UE) 2024/2847, artículo 14 y anexo I, parte II](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Especificación de OpenVEX (en inglés)](https://github.com/openvex/spec)
- [CISA: justificaciones de estado para VEX (en inglés)](https://www.cisa.gov/sites/default/files/publications/VEX_Status_Justification_Jun22.pdf)
