---
title: Privacidad
description: Qué se queda en tu navegador, qué servicios reciben una petición cuando analizas y cómo se miden las visitas.
updated: 2026-12-26
---
CRAComply no tiene cuentas, publicidad ni cookies propias. Tus archivos se leen en tu navegador y no se suben a ningún servidor de CRAComply. Si pulsas «Mirar en mi código», también se leen ahí los archivos de código de la carpeta que elijas, y no se envían ni se guardan. El responsable del tratamiento es el titular que figura en el [aviso legal](/legal-es).

## Qué se queda en tu navegador {#browser}

La herramienta usa el almacenamiento local del navegador para guardar los productos, el historial de análisis (con la lista de paquetes de los últimos), las respuestas del asistente, el idioma, el tema de color y el modo sin conexión. Los datos permanecen en tu dispositivo hasta que los borres en la herramienta o elimines los datos del sitio en el navegador. Cualquiera que use el mismo perfil del navegador puede verlos.

## Qué se envía al analizar {#services}

El análisis necesita bases de datos públicas. Tu navegador las consulta directamente, así que cada una recibe también tu dirección IP y los datos técnicos habituales de una petición web.

| Servicio | Qué recibe | Para qué |
|---|---|---|
| `api.osv.dev` (Google) | Nombres y versiones de tus dependencias, salvo las que apuntes como paquetes privados | Buscar vulnerabilidades conocidas |
| `api.first.org` (FIRST) | Identificadores de vulnerabilidades (CVE) | Mostrar la probabilidad de explotación |
| `api.deps.dev` (Google) | Nombres de paquetes, salvo los privados | Ver si siguen mantenidos, solo si pulsas el botón |
| `api.github.com` y `raw.githubusercontent.com` (GitHub) | La dirección del repositorio que escribes | Solo si analizas un repositorio público |

No se envían el contenido de los archivos, los datos de la empresa ni los borradores. Si los nombres de tus dependencias son confidenciales, activa el modo sin conexión: la herramienta deja de hacer estas peticiones y muestra solo lo que puede comprobar con su copia local del catálogo de CISA.

## Alojamiento y medición de visitas {#hosting}

El sitio está alojado en Cloudflare Pages. Cloudflare trata tu dirección IP y los datos de la petición para entregar las páginas y proteger el sitio. Cloudflare Web Analytics cuenta las visitas y los tiempos de carga mediante `cloudflareinsights.com`. No instala cookies ni te sigue por otros sitios.

La base jurídica es el interés legítimo en mantener un sitio seguro y saber si se usa (artículo 6, apartado 1, letra f, del RGPD). Algunos de estos proveedores están en Estados Unidos. Sus condiciones recogen las garantías de la transferencia.

## Si compras el Kit Pro {#purchase}

La venta se hace en Polar.sh, que recoge los datos necesarios para el pago, los impuestos y la factura según su propia política de privacidad. CRAComply recibe los datos del pedido, como nombre, correo y país, y los usa para entregar la compra, responder dudas y cumplir las obligaciones fiscales. Nunca recibe el número de la tarjeta.

En el proceso de pago el vendedor es Polar Software, Inc., que actúa como revendedor. Las bases jurídicas para usar aquí los datos del pedido son la ejecución del contrato y las obligaciones legales (artículo 6, apartado 1, letras b y c, del RGPD).

## Si nos escribes {#messages}

Si envías un correo, tu dirección y lo que cuentes se usan solo para responderte. La base jurídica es el interés legítimo en atender tu mensaje o, si trata de una compra, el contrato (artículo 6, apartado 1, letras f y b, del RGPD). El buzón está alojado en Proton AG, en Suiza, un país cuya protección de datos la Comisión Europea reconoce como adecuada. No envíes contraseñas, claves de acceso ni detalles de vulnerabilidades por correo. Tus datos no se venden, no se usan para publicidad ni para tomar decisiones automatizadas sobre ti.

## Cuánto tiempo se conservan los datos {#retention}

- **En tu navegador:** hasta que los borres.
- **Mensajes:** el tiempo necesario para atender tu consulta y las reclamaciones que puedan surgir de ella.
- **Datos del pedido:** el tiempo que exijan las normas fiscales y de consumo.
- **Peticiones técnicas y visitas:** cada proveedor aplica sus propios plazos. CRAComply no guarda copia de tu dirección IP.

## Tus derechos {#rights}

Puedes pedir el acceso, la rectificación, la supresión, la limitación o la portabilidad de tus datos, y oponerte a su uso. Escribe a la dirección del [aviso legal](/legal-es#contact). También puedes reclamar ante la autoridad de protección de datos. En España es la Agencia Española de Protección de Datos.
