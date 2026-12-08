-- Agenda 360 — Prueba de cancelación en MySQL, Plan B (cita 9 dic 2026)
-- Preparado sábado 5 dic 2026. Corre DESPUÉS de miercoles-2-planb-ejecucion.sql,
-- en la MISMA sesión de MySQL (usa @negocio_id, @cliente_id, @servicio_id,
-- @empleado_id que deja la semilla de ese archivo, y la cita A360-0001).
--
-- POR QUÉ ESTA PRUEBA Y NO SOLO LA API:
-- 1) No depende de Railway ni del Backend: sirve aunque el backend siga sin
--    responder "Application failed to respond".
-- 2) El endpoint POST /citas/:id/cancelar del starter todavía es un stub:
--    en backend-starter/src/citas/citas.service.ts, cancelar() devuelve
--    { estado: 'cancelada' } sin leer la cita ni verificar cancelable_hasta
--    (hay un TODO: "leer la cita, verificar cancelable_hasta, actualizar
--    estado"). O sea, hoy la API diría "cancelada" siempre, antes o después
--    del límite. Esta prueba en SQL es la única que comprueba de verdad la
--    regla de los 2 días antes del lunes 7 dic 10:00.
--
-- CUÁNDO CORRERLA:
-- - Antes del lunes 7 dic 2026 10:00 America/Hermosillo: el UPDATE del paso 2
--   debe afectar 1 fila (cancelación con éxito).
-- - Después de esa hora: el mismo UPDATE debe afectar 0 filas (rechazo
--   correcto). La cita queda 'confirmada' y no se cancela.
-- OJO: si la corres antes del límite, la cita A360-0001 queda 'cancelada'
-- (ese es el resultado esperado de la prueba de éxito). Para probar el
-- rechazo sin esperar al lunes, usa el paso 4, que crea una cita de prueba
-- con el límite ya vencido.
-- La prueba de duplicado (error 1062) sigue funcionando igual después de
-- esta prueba: el índice único es sobre el horario, no sobre el estado.

-- ============================================================
-- Paso 1 — Ver qué hora es en MySQL y si la cita aún se puede cancelar
-- ============================================================
SELECT NOW() AS ahora_mysql,
       folio, estado, fecha_hora, cancelable_hasta,
       CASE WHEN NOW() <= cancelable_hasta
            THEN 'SÍ se puede cancelar (antes del límite)'
            ELSE 'NO se puede cancelar (límite vencido)'
       END AS resultado_esperado
FROM cita
WHERE folio = 'A360-0001';

-- ============================================================
-- Paso 2 — Intentar cancelar A360-0001 (solo cancela si aún no vence)
-- Esperado antes del 7 dic 10:00: 1 fila afectada.
-- Esperado después del 7 dic 10:00: 0 filas afectadas.
-- ============================================================
UPDATE cita
SET estado = 'cancelada'
WHERE folio = 'A360-0001'
  AND estado = 'confirmada'
  AND NOW() <= cancelable_hasta;

SELECT ROW_COUNT() AS filas_afectadas;
-- 1 = cancelación con éxito | 0 = rechazo correcto (límite vencido)

-- ============================================================
-- Paso 3 — Confirmar el estado final de A360-0001
-- ============================================================
SELECT folio, estado, fecha_hora, cancelable_hasta
FROM cita
WHERE folio = 'A360-0001';

-- ============================================================
-- Paso 4 — Probar el rechazo sin esperar al lunes (opcional)
-- Crea una cita de prueba con el límite ya vencido (cancelable_hasta
-- 1 dic 10:00) y con otro empleado, para no chocar con el índice único
-- del horario de A360-0001. El UPDATE debe afectar 0 filas y la cita
-- debe quedar 'confirmada'.
-- ============================================================
INSERT INTO empleado (negocio_id, nombre, activo)
VALUES (@negocio_id, 'Empleado prueba rechazo', TRUE);
SET @empleado_rechazo_id = LAST_INSERT_ID();

INSERT INTO cita (folio, negocio_id, cliente_id, servicio_id, empleado_id, fecha_hora, estado, cancelable_hasta)
VALUES ('A360-0003', @negocio_id, @cliente_id, @servicio_id, @empleado_rechazo_id, '2026-12-09 10:00:00', 'confirmada', '2026-12-01 10:00:00');

UPDATE cita
SET estado = 'cancelada'
WHERE folio = 'A360-0003'
  AND estado = 'confirmada'
  AND NOW() <= cancelable_hasta;

SELECT ROW_COUNT() AS filas_afectadas_rechazo;
-- Esperado: 0 (el límite ya venció, no se cancela)

SELECT folio, estado, fecha_hora, cancelable_hasta
FROM cita
WHERE folio = 'A360-0003';
-- Esperado: estado sigue 'confirmada'

-- ============================================================
-- Limpieza opcional (solo si quieres dejar la base como estaba):
-- DELETE FROM cita WHERE folio = 'A360-0003';
-- DELETE FROM empleado WHERE id = @empleado_rechazo_id;
-- ============================================================
