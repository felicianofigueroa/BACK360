-- Agenda 360 — Prueba de cancelación CON ÉXITO en MySQL, Plan B
-- Preparado lunes 7 dic 2026, después de que la prueba de rechazo pasó
-- en MySQL 8 local (A360-0001: 0 filas, sigue confirmada; A360-0003: 0 filas).
--
-- POR QUÉ ESTE ARCHIVO:
-- La semilla del Plan B deja A360-0001 con cancelable_hasta 2026-12-07 10:00,
-- que ya venció. Con esa cita solo se puede probar el rechazo.
-- Esta prueba crea una cita nueva, A360-0004, con el límite en el futuro,
-- para probar que la cancelación SÍ funciona antes del límite.
--
-- USO: correr DESPUÉS de miercoles-2-planb-ejecucion.sql, en la misma base
-- donde ya corrió la semilla. NO necesita la misma sesión: recupera los ids
-- desde A360-0001, así que sirve aunque ya hayas cerrado la pestaña.
-- Correr ANTES del 9 dic 2026 10:00 America/Hermosillo.
--
-- Cita nueva: A360-0004, 2026-12-11 10:00, cancelable_hasta 2026-12-09 10:00
-- (2 días antes, como marca la respuesta del 20 nov).
-- Empleado nuevo, para no chocar con el índice único de A360-0001.

-- ============================================================
-- Paso 0 — Recuperar los ids de la semilla desde A360-0001
-- ============================================================
SELECT @negocio_id := negocio_id,
       @cliente_id := cliente_id,
       @servicio_id := servicio_id
FROM cita
WHERE folio = 'A360-0001';

-- ============================================================
-- Paso 1 — Crear la cita de prueba con límite en el futuro
-- ============================================================
INSERT INTO empleado (negocio_id, nombre, activo)
VALUES (@negocio_id, 'Empleado prueba éxito', TRUE);
SET @empleado_exito_id = LAST_INSERT_ID();

INSERT INTO cita (folio, negocio_id, cliente_id, servicio_id, empleado_id, fecha_hora, estado, cancelable_hasta)
VALUES ('A360-0004', @negocio_id, @cliente_id, @servicio_id, @empleado_exito_id, '2026-12-11 10:00:00', 'confirmada', '2026-12-09 10:00:00');

SELECT NOW() AS ahora_mysql,
       folio, estado, fecha_hora, cancelable_hasta,
       CASE WHEN NOW() <= cancelable_hasta
            THEN 'SÍ se puede cancelar (antes del límite)'
            ELSE 'NO se puede cancelar (límite vencido)'
       END AS resultado_esperado
FROM cita
WHERE folio = 'A360-0004';

-- ============================================================
-- Paso 2 — Intentar cancelar A360-0004
-- Esperado antes del 9 dic 10:00: 1 fila afectada.
-- ============================================================
UPDATE cita
SET estado = 'cancelada'
WHERE folio = 'A360-0004'
  AND estado = 'confirmada'
  AND NOW() <= cancelable_hasta;

SELECT ROW_COUNT() AS filas_afectadas;
-- 1 = cancelación con éxito | 0 = límite vencido (ya pasó el 9 dic 10:00)

-- ============================================================
-- Paso 3 — Confirmar el estado final de A360-0004
-- Esperado: 'cancelada'
-- ============================================================
SELECT folio, estado, fecha_hora, cancelable_hasta
FROM cita
WHERE folio = 'A360-0004';
