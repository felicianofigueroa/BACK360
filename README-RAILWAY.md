# Agenda 360 — Subir a Railway paso a paso (desde el ZIP listo)

Preparado 2026-12-02. Esta carpeta es la versión **Railway-ready** del backend:
lee la base MySQL de variables de entorno (antes estaba fija en `localhost`)
y escucha en el puerto que Railway asigna (`PORT`). El proyecto original
(`backend-starter/`) no se tocó.

## Antes de subir

- [ ] Descomprime `agenda-360-backend.zip` (el que te pasé) — o usa esta carpeta `railway-ready/` completa (src + package.json + tsconfig.json).
- [ ] En GitHub crea un repo nuevo (ej. `agenda-360-backend`) y sube ahí **el contenido** descomprimido (que `package.json` quede en la raíz del repo, no dentro de una carpeta extra).

## En Railway

1. [ ] Railway → **New Project** → **Deploy from GitHub Repo** → elige el repo.
2. [ ] Cuando termine el primer deploy (puede fallar hasta conectar la base, es normal), en el mismo proyecto: **New** → **Database** → **MySQL**.
3. [ ] En el servicio del **backend** → **Variables**, agrega (Railway llena los valores desde MySQL):
   - `DB_HOST=${{MySQL.MYSQLHOST}}`
   - `DB_PORT=${{MySQL.MYSQLPORT}}`
   - `DB_USERNAME=${{MySQL.MYSQLUSER}}`
   - `DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}`
   - `DB_DATABASE=${{MySQL.MYSQLDATABASE}}`
4. [ ] En **Settings** del backend: Start Command debe quedar `npm start` (ya corre `node dist/main` tras el build). Si Railway usa otro, ponlo a mano.
5. [ ] **Deploy** de nuevo y revisa los **logs**: debe decir que escucha en el puerto asignado, sin errores de conexión a MySQL.

## La base de datos (importante)

- El backend tiene `synchronize: false`: **no crea las tablas solo**. Hay que correr el SQL de ejecución una vez en la MySQL de Railway:
  - En Railway → servicio **MySQL** → pestaña **Data** (o conecta con un cliente MySQL usando los datos de **Connect**).
  - Corre en una sola sesión el SQL vigente que elijas (Plan B: `../miercoles-2-planb/miercoles-2-planb-ejecucion.sql`, cita 9 dic 2026 10:00, cancelable hasta **7 dic 2026 10:00**).
  - Luego la prueba duplicada esperando **error 1062** (solo protege si hay `empleado_id` real; con NULL MySQL no bloquea — decisión pendiente).

## Prueba rápida cuando arranque

- [ ] `GET /negocios?tipo=barberia` responde.
- [ ] `POST /citas` con `fecha_hora: "2026-12-09T10:00:00"` y `consentimiento: true`.
- [ ] `POST /citas/:id/cancelar` **antes del 7 dic 10:00** debe permitir; después debe rechazar.

## Qué sigue sin decidir (no lo elegí por ti)

Horario A/B, reporte día 1 (1/2/3), `empleado_id` NULL (A/B/C) y privacidad Q6–Q7. `/disponibilidad`, `/reportes/dia-1` y la validación de duplicados sin empleado quedan pendientes hasta marcarlas.

*Verificado en lógica y compilación; el SQL sigue sin ejecutarse contra un MySQL real en esta preparación.*
