-- Agenda 360 — Prueba de cita duplicada (semana Base de datos, 23–27 nov 2026)
-- Versión plan B miércoles 2 dic: la semilla vigente está en miercoles-2-planb-ejecucion.sql
-- (cita de ejemplo 9 dic 2026 10:00). La prueba 2 ya viene comentada al final
-- de ese archivo. Este archivo suelto queda solo como referencia con la fecha
-- actualizada; si lo corres, hazlo DESPUÉS de miercoles-2-planb-ejecucion.sql,
-- en la MISMA sesión de MySQL (usa las variables @negocio_id, @cliente_id,
-- @servicio_id, @empleado_id que deja la semilla de ese archivo).
-- Resultado esperado: error 1062 (Duplicate entry) por el índice único uq_cita_slot.

INSERT INTO cita (folio, negocio_id, cliente_id, servicio_id, empleado_id, fecha_hora, estado)
VALUES ('A360-0002', @negocio_id, @cliente_id, @servicio_id, @empleado_id, '2026-12-09 10:00:00', 'pendiente');

-- Si MySQL NO devuelve error, el índice único no está protegiendo: revisa que
-- uq_cita_slot (negocio_id, empleado_id, fecha_hora) exista en la tabla cita.

-- ============================================================
-- OJO (decisión del lunes): con empleado_id NULL el índice único NO bloquea.
-- MySQL trata los NULL como distintos en índices únicos, así que dos citas
-- sin empleado a la misma hora SÍ pueden insertarse. Como empleado_id es
-- nullable en Básico, la prueba de arriba solo protege cuando hay empleado.
-- Opciones a decidir el lunes:
--   a) Exigir empleado_id NOT NULL cuando el negocio lo requiera (Premium).
--   b) Validar el duplicado también en el backend (Node/NestJS) antes de insertar.
--   c) Agregar columna generada que sustituya NULL por 0 y usarla en el índice único.
-- ============================================================
