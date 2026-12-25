---
slug: articulo-14-notificar-enisa-24-horas-cra
order: 4
group: article-14
title: Artículo 14 del CRA: cómo notificar en 24 horas, 72 horas y 14 días
description: Cuándo empieza a contar el plazo, qué lleva cada notificación, dónde se envía y qué decir a tus usuarios.
updated: 2026-12-24
---
El artículo 14 es la parte del Reglamento de Ciberresiliencia que ya se aplica. Desde el 11 de septiembre de 2026, el fabricante tiene que notificar dos cosas: una vulnerabilidad de su producto que alguien está explotando y un incidente grave que afecta a la seguridad del producto.

También cuenta para los productos vendidos antes del 11 de diciembre de 2027. Las versiones antiguas que siguen en uso no se libran de la notificación, aunque el resto del Reglamento no se les aplique (artículo 69, apartado 3).

## Qué hay que notificar {#que}

**Una vulnerabilidad explotada activamente** es aquella de la que hay pruebas fiables de que alguien malintencionado la ha usado en un sistema sin permiso. No basta con que haya un CVE publicado ni con una prueba de concepto. Una puntuación CVSS alta no pone el plazo en marcha.

**Un incidente grave** es el que afecta, o puede afectar, a la capacidad del producto para proteger datos o funciones sensibles o importantes, o el que ha llevado, o puede llevar, a que se ejecute código malicioso en el producto o en los sistemas de sus usuarios. Dos ejemplos típicos son un servidor de compilación comprometido y una clave de firma robada. En la herramienta gratuita, elige «Incidente grave» en la [calculadora del artículo 14](/?lang=es#kev-tracker): «¿Es un incidente grave?» repasa los dos casos.

Si un componente que distribuyes aparece en el catálogo de vulnerabilidades explotadas de CISA, investígalo ese mismo día. Aún tienes que comprobar si tu producto lleva la versión afectada y si la vulnerabilidad se puede explotar en él.

Las directrices de la Comisión de noviembre de 2026 resuelven la duda más común. No es obligatorio notificar cuando la vulnerabilidad no se puede explotar en tu producto, por ejemplo porque el código vulnerable nunca se ejecuta, ni cuando no se ha explotado en tu producto. Aun así tienes que tratarla y avisar a quien mantiene el componente, salvo que ya lo sepa. La [herramienta gratuita](/?lang=es#kev-tracker) te hace estas preguntas una a una en «¿Tienes que notificar?».

Otros dos puntos de las mismas directrices:

- Si antes del 11 de septiembre de 2026 ya sabías que una vulnerabilidad se estaba explotando, no tienes que notificarla después. Si te enteras de la explotación más tarde, sí, aunque la vulnerabilidad sea antigua.
- La obligación alcanza a los productos vendidos antes de diciembre de 2027 y continúa cuando termina el periodo de soporte.

## Los tres plazos {#plazos}

| Paso | Vulnerabilidad explotada | Incidente grave |
|---|---|---|
| Alerta temprana | 24 horas desde que tienes conocimiento | 24 horas desde que tienes conocimiento |
| Notificación | 72 horas desde que tienes conocimiento | 72 horas desde que tienes conocimiento |
| Informe final | 14 días desde que hay una corrección o mitigación | Un mes desde la notificación de 72 horas |

Los dos primeros plazos corren desde el mismo momento: cuando tienes conocimiento. Según las directrices de la Comisión, eso ocurre cuando, tras una primera evaluación inmediata, tienes un grado razonable de certeza de que se está explotando una vulnerabilidad de tu producto o de que un incidente grave lo ha comprometido. Dejar una sospecha sin mirar no retrasa el inicio. Son horas naturales, no laborables: lo que descubres un viernes por la tarde vence el sábado por la tarde. Los 14 días no cuentan desde el descubrimiento, sino desde el día en que hay una medida correctora o de mitigación.

## Qué lleva cada notificación {#contenido}

1. **Alerta temprana.** El portal exige un título, un resumen, el nombre y la versión del producto, la fecha en que tuviste conocimiento y los Estados miembros donde se ofrece el producto. En un incidente, también si sospechas de un acto ilícito o malintencionado.
2. **Notificación de 72 horas.** Información general del producto, la naturaleza general de la explotación y de la vulnerabilidad, las medidas que has tomado y las que pueden tomar los usuarios. Indica qué grado de confidencialidad tiene la información.
3. **Informe final.** Una descripción con la gravedad y el impacto, lo que se sabe de quien la explotó y los detalles de la actualización de seguridad u otra medida correctora.

La alerta temprana no necesita la causa ni la solución. Envía lo que exige el portal y completa el resto en los pasos siguientes. Estos campos siguen la versión 1.8 del glosario de ENISA, del 21 de diciembre de 2026. Si el portal pide otra cosa, haz caso al portal.

## Dónde se envía {#donde}

Las notificaciones pasan por la plataforma única de notificación de ENISA, abierta el 11 de septiembre de 2026. Se notifica una sola vez. El aviso llega a ENISA y al CSIRT designado como coordinador en el país de tu establecimiento principal, que es donde se toman la mayoría de las decisiones sobre la ciberseguridad de tus productos.

Si no tienes establecimiento principal en la Unión, el país lo marca tu representante autorizado; si no lo hay, el importador; después, el distribuidor y, por último, el lugar donde está la mayoría de tus usuarios.

ENISA publica la [lista de los 27 CSIRT coordinadores](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/list-of-csirts-designated-as-coordinators) con sus páginas de contacto. La pantalla del artículo 14 de CRAComply abre la del país que elijas.

El portal está en [portal.cra-srp.enisa.europa.eu](https://portal.cra-srp.enisa.europa.eu). Se entra con una cuenta EU Login con verificación en dos pasos y la notificación se escribe en inglés. Todavía no se admiten notificaciones voluntarias.

Cada fabricante tiene un representante principal en la plataforma, que puede añadir hasta 20 secundarios cuando el CSIRT lo haya validado. Mientras esa validación está pendiente ya se pueden enviar hasta 20 notificaciones. No hay API: se notifica a mano.

Un error se corrige en la fase siguiente: la notificación de 72 horas completa la alerta temprana y el informe final completa las dos. Solo el CSIRT que recibió una notificación puede cerrarla o invalidarla, así que contacta con él si no había que enviarla.

CRAComply no envía nada a la plataforma. La calculadora del artículo 14 calcula los plazos y muestra las preguntas del portal en cada paso, para que prepares las respuestas y las copies.

## Si la plataforma no funciona {#caida}

Las [preguntas frecuentes de ENISA](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions) (actualizadas el 17 de noviembre de 2026) indican este orden:

1. Espera a que la plataforma vuelva a estar disponible y envía entonces la notificación.
2. Si el caso no puede esperar, contacta directamente con tu CSIRT designado.
3. Envía después la notificación en la plataforma en todo caso. El contacto con el CSIRT no la sustituye.

ENISA no dice que una caída amplíe los plazos. Guarda una prueba de la caída, por ejemplo una captura con fecha y hora, anota cuándo lo intentaste y ten el texto listo para pegar. Algunos países añaden su propia vía: [Irlanda](https://ncsc.gov.ie/cra/) acepta un aviso por correo, solo cuando ENISA ha declarado la plataforma fuera de servicio.

## Avisar a tus usuarios {#usuarios}

El artículo 14, apartado 8, pide informar a los usuarios afectados, y a todos cuando proceda, de la vulnerabilidad o del incidente y de lo que pueden hacer para reducir el riesgo. Si no lo haces a tiempo, el CSIRT puede hacerlo por ti. Prepara el aviso a la vez que la notificación de 72 horas, porque buena parte del contenido es el mismo. En el plan de corrección de la herramienta, el botón «Copiar aviso para clientes» te da un texto para empezar.

## Qué conviene tener listo antes {#preparar}

- Una persona y su suplente que puedan decidir si se notifica, localizables también en fin de semana.
- Una cuenta EU Login con verificación en dos pasos. ENISA aconseja registrarse en el portal solo cuando tengas algo que notificar.
- Un SBOM de cada versión que siga en uso, para saber en minutos si distribuyes un componente.
- Un registro escrito de cuándo tuviste conocimiento y de quién decidió qué.
- Una dirección de contacto pública para recibir avisos de vulnerabilidades.

## Empresas pequeñas {#pequenas}

Las microempresas y las pequeñas empresas tienen las mismas obligaciones de notificación. La diferencia es que no se las puede multar por incumplir el plazo de 24 horas de la alerta temprana (artículo 64, apartado 10, letra a). Esa excepción no cubre la notificación de 72 horas ni el informe final.

## Fuentes {#fuentes}

- [Reglamento (UE) 2024/2847, artículos 3, 14, 64, 69 y 71](https://eur-lex.europa.eu/eli/reg/2024/2847/oj)
- [Comisión Europea: directrices sobre la aplicación del CRA, C/2026/6013, puntos 210 a 229](https://eur-lex.europa.eu/eli/C/2026/6013/oj)
- [ENISA: apertura de la plataforma única (en inglés)](https://www.enisa.europa.eu/news/the-cra-single-reporting-platform-is-launched)
- [ENISA: preguntas y respuestas sobre la plataforma (en inglés)](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/frequently-asked-questions)
- [ENISA: glosario de los campos del portal (en inglés)](https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/cra-srp-glossary2)
- [Comisión Europea: obligaciones de notificación del CRA (en inglés)](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)
