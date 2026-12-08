# Agenda 360 — Backend (inicio limpio)

Backend NestJS + MySQL para Agenda 360, plataforma de citas para barberías, estéticas y salones de uñas.

## Qué trae este repo (ya verificado)

- Backend completo en `src/` (negocios, servicios, citas, recordatorios, suscripciones).
- `GET /` responde `{"ok": true, "servicio": "agenda-360-backend"}`.
- Cancelar real en `src/citas/citas.service.ts`: solo cancela si `NOW() <= cancelable_hasta` (regla de 2 días). Antes del límite: éxito. Después: 400 "Ya venció el límite…". Si no existe: 404.
- Lee MySQL de variables `DB_HOST / DB_PORT / DB_USERNAME / DB_PASSWORD / DB_DATABASE` (con respaldo a `MYSQL*` de Railway). Escucha en `PORT` (o 3000 en local) en `0.0.0.0`.
- SQL en `db/`: esquema + semilla Plan B (`miercoles-2-planb-ejecucion.sql`, cita A360-0001, 9 dic 2026 10:00, cancelable hasta 7 dic 2026 10:00) y las pruebas de cancelación, éxito y duplicado.
- `synchronize: false`: el backend NO crea las tablas solo. Hay que correr el SQL una vez en MySQL.

## Subir a GitHub (repo nuevo y vacío)

1. Descomprime el ZIP.
2. Sube TODO el contenido a la raíz del repo nuevo, que `package.json` quede en la raíz, no dentro de una carpeta extra.
3. No subas `node_modules/` ni `dist/` (ya van en `.gitignore`).

## En Railway (proyecto nuevo, limpio)

1. Railway → **New Project** → **Deploy from GitHub Repo** → elige este repo.
2. En el mismo proyecto: **New → Database → MySQL**. Espera a que esté en verde.
3. Backend → **Variables**, agrega:
   - `DB_HOST=${{MySQL.MYSQLHOST}}`
   - `DB_PORT=${{MySQL.MYSQLPORT}}`
   - `DB_USERNAME=${{MySQL.MYSQLUSER}}`
   - `DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}`
   - `DB_DATABASE=${{MySQL.MYSQLDATABASE}}`
   - Cada una debe mostrar un valor real, no el texto `${{...}}`.
4. Backend → **Settings** → Start Command: `npm start`.
5. **Redeploy** y revisa logs: debe decir "Nest application successfully started".
6. Backend → **Settings → Networking → Generate Domain**.

## Crear las tablas (una sola vez)

Railway → servicio **MySQL** → pestaña **Data** → corre en una sola vez `db/miercoles-2-planb-ejecucion.sql`. Crea las 7 tablas y la cita A360-0001.

Antes de correrlo, compara: el `DB_DATABASE` del backend debe ser la misma base que muestra la pestaña Data del MySQL. Si no coinciden, no corras el SQL todavía, avísame los dos nombres.

## Probar cuando arranque

- `GET /` → `{"ok": true, "servicio": "agenda-360-backend"}`
- `GET /negocios?tipo=barberia` → responde (lista vacía hasta cargar negocios reales)
- `POST /citas/9999/cancelar` → **404** "No existe una cita con id 9999." (prueba segura, no toca datos reales)
- `POST /citas/1/cancelar` → **400** "Ya venció el límite…" (la cita A360-0001 venció el 7 dic 10:00, así que hoy debe rechazar, no cancelar)

## Pendiente (sin decidir por ti)

Horario A/B, reporte día 1 (1/2/3), `empleado_id` NULL (A/B/C) y privacidad Q6–Q7.
