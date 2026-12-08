# Acuamaro Peces y Acuarios — Cotizador

Aplicación para cotizar **acuarios armados y pegados en vidrio templado** de forma rápida, con opción de **mueble en madera**, PDF elegante para el cliente y bitácora de cotizaciones. Se instala en el celular y en el computador, y funciona sin internet.

**Abrir la aplicación:** https://cotizador.acuamaro.co/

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

## Perfiles y bitácora compartida

La app tiene dos perfiles, cada uno con **correo y contraseña**:

| | Administrador | Colaborador |
|---|---|---|
| Cotizar, guardar y exportar PDF | ✅ | ✅ |
| Ver la bitácora de todo el equipo | ✅ | ✅ |
| Cambiar el estado de una cotización | ✅ | ✅ |
| Eliminar cotizaciones | ✅ | ❌ |
| Cambiar precios, ganancias, logo y datos del negocio | ✅ | ❌ (los ve) |
| Crear y quitar cuentas, asignar contraseñas nuevas | ✅ | ❌ |

Hay **un solo administrador**: la primera cuenta que se crea al abrir la app (**Crear la cuenta de administrador**). Después, en **Precios y datos → Equipo** se crean los colaboradores y, con 🔑, se les asigna una contraseña nueva si la olvidan.

Todos comparten la misma bitácora, la misma numeración (COT-0001, COT-0002…) y los mismos precios. Cada cotización muestra quién la hizo.

## Dónde quedan los datos

Todo se guarda en el hosting de Acuamaro (Hostinger), en una base de datos SQLite que está **fuera de la carpeta pública**: `domains/acuamaro.co/acuamaro-cotizador-datos/acuamaro.sqlite`. No depende de ningún servicio externo. Las contraseñas se guardan cifradas.

Para guardar un respaldo: **Bitácora → Copia de seguridad**. Para recuperarlo: **Restaurar copia** (solo el administrador). "Restaurar copia" también acepta la tabla `cotizaciones` exportada de Supabase en JSON.

**Si el administrador olvida su contraseña:** en el Administrador de archivos de Hostinger, crea un archivo vacío llamado `restablecer_admin` dentro de `acuamaro-cotizador-datos`. Luego, en la app, toca **Crear la cuenta de administrador** con el mismo correo del administrador y una contraseña nueva. El archivo se borra solo.

## Precios de referencia

Los precios del vidrio templado por m² vienen del proveedor de Acuamaro (6 mm $70.000 · 8 mm $110.000 · 10 mm $130.000 · 19 mm $440.000) y se cambian en **Precios y datos**.

## Para desarrolladores

Aplicación web sin compilación, más una API pequeña en PHP:

- `index.html` — la pantalla de la aplicación.
- `app.js` — toda la lógica de la app (separada para poder usar una política de seguridad estricta).
- `lib/` — jsPDF 2.5.1 y jsPDF-AutoTable 3.8.2, servidos desde el mismo sitio (no dependen de un CDN).
- `api/index.php` — inicio de sesión, bitácora, precios y equipo (PHP 8 + SQLite).
- `sw.js` — funcionamiento sin conexión. **Al publicar cambios, sube `VERSION` en `sw.js` y el `?v=` de `app.js` en `index.html`** para que los equipos instalados se actualicen.
- `manifest.webmanifest` e `icons/` — instalación como app.
- `.htaccess` — bloquea archivos internos, obliga https y envía las cabeceras de seguridad (CSP, anti-iframe, HSTS).
- `docs/` — solo redirige la dirección vieja de GitHub Pages a cotizador.acuamaro.co.

Se publica en Hostinger: la carpeta `public_html/cotizador/app` de acuamaro.co es un clon de este repositorio (rama `main`). Para probarla en tu computador: `php -S localhost:8000` y abre `http://localhost:8000`.

## Licencia

[MIT](LICENSE) — código abierto.
