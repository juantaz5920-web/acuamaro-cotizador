# Acuamaro Peces y Acuarios — Cotizador

Aplicación para cotizar **acuarios armados y pegados en vidrio templado** de forma rápida, con opción de **mueble en madera**, PDF elegante para el cliente y bitácora de cotizaciones. Se instala en el celular y en el computador, y funciona sin internet.

**Abrir la aplicación:** https://juantaz5920-web.github.io/acuamaro-cotizador/

## Qué hace

- **Cotizar con las medidas** (largo, alto y profundidad en cm): genera solas las piezas de vidrio (frente y fondo, laterales descontando el espesor, base y tapa opcional) y dibuja el acuario a escala.
- **Todo editable**: piezas, cantidades, espesor por pieza, corte brillante, IVA del vidrio, siliconas (cantidad × precio), transporte, refuerzos, armado y pegado.
- **Ganancia por complejidad**: Sencillo, Medio, Complejo o un porcentaje personalizado.
- **Mueble en madera**: melamina, madecanto, bisagras, tornillos, accesorios, corte, transporte de madera y mano de obra. El cliente solo ve que incluye el mueble, nunca los costos internos.
- **PDF para el cliente** con logo, NIT, datos de contacto, condiciones y firma. Nombre del archivo: `número + cliente + fecha`. Opción de PDF con desglose de costos para uso interno.
- **Bitácora**: búsqueda, estado (pendiente, aprobada, rechazada), cifras, descarga en CSV, copia de seguridad y restauración.

## Instalarla

**Celular Android (Chrome):** abre el enlace → botón **Instalar app** arriba, o menú ⋮ → **Instalar aplicación**.

**iPhone (Safari):** abre el enlace → botón **Compartir** → **Agregar a pantalla de inicio**.

**Computador (Chrome o Edge):** abre el enlace → botón **Instalar app**, o el ícono de instalar en la barra de direcciones.

En el celular, al exportar el PDF se abre el menú de compartir para enviarlo directo por WhatsApp o correo.

## Dónde quedan los datos

Las cotizaciones, los precios y el logo se guardan **en cada dispositivo**. No se envían a ningún servidor. Para pasar los datos del computador al celular (o guardar un respaldo), usa en la **Bitácora**: **Copia de seguridad** → y en el otro equipo **Restaurar copia**.

## Precios de referencia

Los precios del vidrio templado por m² vienen del proveedor de Acuamaro (6 mm $70.000 · 8 mm $110.000 · 10 mm $130.000 · 19 mm $440.000) y se cambian en **Precios y datos**.

## Para desarrolladores

Es una aplicación web estática (un solo `index.html`, sin compilación):

Todo está en la carpeta `docs/`:

- `docs/index.html` — la aplicación completa.
- `docs/sw.js` — funcionamiento sin conexión. **Al publicar cambios, sube `VERSION`** para que los equipos instalados se actualicen.
- `docs/manifest.webmanifest` e `docs/icons/` — instalación como app.

Se publica con GitHub Pages desde la rama `main`, carpeta `/docs`. Para probarla en tu computador: `cd docs && python3 -m http.server` y abre `http://localhost:8000`.

## Licencia

[MIT](LICENSE) — código abierto.
