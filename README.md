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

## Perfiles y bitácora compartida (Supabase)

La app tiene dos perfiles, cada uno con **correo y contraseña**:

| | Administrador | Colaborador |
|---|---|---|
| Cotizar, guardar y exportar PDF | ✅ | ✅ |
| Ver la bitácora de todo el equipo | ✅ | ✅ |
| Cambiar el estado de una cotización | ✅ | ✅ |
| Eliminar cotizaciones | ✅ | ❌ |
| Cambiar precios, ganancias, logo y datos del negocio | ✅ | ❌ (los ve) |
| Crear y quitar cuentas de colaboradores | ✅ | ❌ |

Hay **un solo administrador** (la primera cuenta que se crea). Solo él decide quién entra: desde la app únicamente se pueden crear colaboradores, y la base de datos impide crear otro administrador.

Todos comparten la misma bitácora, la misma numeración (COT-0001, COT-0002…) y los mismos precios. Cada cotización muestra quién la hizo.

### Configuración (una sola vez, unos 10 minutos)

1. Crea una cuenta gratis en **https://supabase.com** (puedes entrar con GitHub) y toca **New project**. Nombre: `acuamaro`. Guarda la contraseña de la base de datos en un lugar seguro. Región: la más cercana (por ejemplo *South America (São Paulo)*).
2. Entra a **SQL Editor → New query**, pega todo el archivo [`supabase/esquema.sql`](supabase/esquema.sql) y toca **Run**.
3. En **Authentication → Sign In / Providers → Email**, desactiva **Confirm email** y guarda. Así las cuentas que crees para tus colaboradores funcionan de inmediato con la contraseña que les des.
4. En **Authentication → URL Configuration**, en **Site URL** escribe `https://juantaz5920-web.github.io/acuamaro-cotizador/` y guarda (sirve para el enlace de "Olvidé mi contraseña").
5. En **Project Settings → API**, copia la **Project URL** y la clave **anon public**, y escríbelas en [`docs/config.js`](docs/config.js). La clave *anon* es pública por diseño: la seguridad la dan las reglas de la base de datos.
6. Abre la app y toca **Crear la cuenta de administrador**. Solo se puede hacer una vez: la primera cuenta queda como administrador.
7. En **Precios y datos → Equipo** crea las cuentas de tus colaboradores (nombre, correo y contraseña) y entrégales esos datos.

Si `docs/config.js` está vacío, la app funciona sola en cada equipo, sin iniciar sesión.

## Dónde quedan los datos

Con la bitácora compartida activada, todo se guarda en tu base de datos de Supabase. Sin ella, las cotizaciones, los precios y el logo se guardan **en cada dispositivo** y no se envían a ningún servidor. Para pasar los datos del computador al celular (o guardar un respaldo), usa en la **Bitácora**: **Copia de seguridad** → y en el otro equipo **Restaurar copia**.

## Precios de referencia

Los precios del vidrio templado por m² vienen del proveedor de Acuamaro (6 mm $70.000 · 8 mm $110.000 · 10 mm $130.000 · 19 mm $440.000) y se cambian en **Precios y datos**.

## Para desarrolladores

Es una aplicación web estática (un solo `index.html`, sin compilación):

Todo está en la carpeta `docs/`:

- `docs/config.js` — datos de conexión a Supabase.
- `docs/lib/supabase.js` — librería oficial de Supabase (v2.119.2).
- `supabase/esquema.sql` — tablas y reglas de acceso de la base de datos.

- `docs/index.html` — la aplicación completa.
- `docs/sw.js` — funcionamiento sin conexión. **Al publicar cambios, sube `VERSION`** para que los equipos instalados se actualicen.
- `docs/manifest.webmanifest` e `docs/icons/` — instalación como app.

Se publica con GitHub Pages desde la rama `main`, carpeta `/docs`. Para probarla en tu computador: `cd docs && python3 -m http.server` y abre `http://localhost:8000`.

## Licencia

[MIT](LICENSE) — código abierto.
