-- Agenda 360 — Ejecución actualizada martes 1 dic 2026 (Backend, 30 nov–4 dic)
-- Uso: correr TODO este archivo en UNA sola sesión de MySQL (las variables @... de la
-- semilla dependen de la misma sesión). Orden: 1) crea las 7 tablas, 2) carga la semilla,
-- 3) corre las pruebas 1 y 3. La prueba 2 (cita duplicada) queda comentada al final:
-- descoméntala SOLO en la misma sesión, después de la semilla; debe dar error 1062.
-- NOTA: PLAN B: cita de ejemplo movida al 9 dic 2026 10:00 (cancelable hasta 7 dic 10:00, 2 días antes) para probar la cancelación con éxito si ya pasó la ventana del 2 dic 10:00 de la cita del 4 dic. La lógica fue verificada en SQLite traducido (25 nov); sigue sin ejecutarse contra un MySQL real aquí.
-- Decisión pendiente incluida como está en el borrador: horario único en `negocio`
-- (la opción B de tabla `horario` por tipo de día está en decision-horario-y-reporte-lunes.md).

-- ============================================================
-- 1. CREACIÓN DE LAS 7 TABLAS (del borrador base-datos-23-27-nov-borrador.md)
-- ============================================================

CREATE TABLE negocio (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  tipo VARCHAR(40) NOT NULL,           -- A elegida 20 nov: barberia / estetica / salon_unas
  direccion VARCHAR(200),
  telefono VARCHAR(20),
  whatsapp VARCHAR(20),
  lat DECIMAL(10,7) NULL,
  lon DECIMAL(10,7) NULL,
  horario_apertura TIME,
  horario_cierre TIME,
  plan ENUM('basico','profesional','premium'),  -- espejo de suscripcion
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_negocio_tipo (tipo)
);

CREATE TABLE empleado (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  activo BOOLEAN DEFAULT TRUE,
  FOREIGN KEY (negocio_id) REFERENCES negocio(id)
);

CREATE TABLE servicio (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  precio_mxn DECIMAL(10,2) NOT NULL,
  duracion_min INT NOT NULL,
  FOREIGN KEY (negocio_id) REFERENCES negocio(id)
);

CREATE TABLE cliente (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  whatsapp VARCHAR(20),
  correo VARCHAR(120) NULL,
  consentimiento_en TIMESTAMP NULL,    -- borrador de privacidad
  aviso_version VARCHAR(20) NULL       -- versión del aviso aceptada
);

CREATE TABLE cita (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  folio VARCHAR(20) UNIQUE NOT NULL,
  negocio_id BIGINT NOT NULL,
  cliente_id BIGINT NOT NULL,
  servicio_id BIGINT NOT NULL,
  empleado_id BIGINT NULL,
  fecha_hora DATETIME NOT NULL,
  estado ENUM('pendiente','confirmada','cancelada','reprogramada','completada') DEFAULT 'pendiente',
  cancelable_hasta DATETIME NULL,      -- límite: 2 días antes de la cita (respuesta 20 nov)
  FOREIGN KEY (negocio_id) REFERENCES negocio(id),
  FOREIGN KEY (cliente_id) REFERENCES cliente(id),
  FOREIGN KEY (servicio_id) REFERENCES servicio(id),
  FOREIGN KEY (empleado_id) REFERENCES empleado(id),
  UNIQUE KEY uq_cita_slot (negocio_id, empleado_id, fecha_hora),
  INDEX idx_cita_fecha (negocio_id, fecha_hora)
);

CREATE TABLE recordatorio (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  cita_id BIGINT NOT NULL,
  canal ENUM('whatsapp','correo','ambos') NOT NULL,  -- WhatsApp (respuesta 20 nov)
  enviado_en TIMESTAMP NULL,
  estado ENUM('programado','enviado','fallido') DEFAULT 'programado',
  FOREIGN KEY (cita_id) REFERENCES cita(id)
);

CREATE TABLE suscripcion (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT NOT NULL,
  plan ENUM('basico','profesional','premium') NOT NULL,
  precio_mxn DECIMAL(10,2) NOT NULL,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NULL,
  estado ENUM('activa','vencida','cancelada') DEFAULT 'activa',
  limite_empleados INT NULL,           -- Premium: 3 (respuesta 20 nov)
  limite_citas_mes INT NULL,           -- Básico 20, resto ilimitado
  FOREIGN KEY (negocio_id) REFERENCES negocio(id)
);

-- ============================================================
-- 2. SEMILLA Y PRUEBAS (de base-datos-semilla-pruebas.sql)
-- ============================================================

-- Agenda 360 — Semilla y pruebas para la semana de Base de datos (23–27 nov 2026)
-- Uso: correr DESPUÉS del SQL inicial del borrador base-datos-23-27-nov-borrador.md
-- Reemplaza los valores de ejemplo por los reales de la pantalla de reserva.

-- ============================================================
-- 1. DATOS DE EJEMPLO (alineados a la pantalla de reserva)
-- ============================================================

INSERT INTO negocio (nombre, tipo, direccion, telefono, whatsapp, horario_apertura, horario_cierre, plan)
VALUES ('Barbería de ejemplo', 'barberia', 'Av. Ejemplo 123, Heroica Caborca', '6370000000', '6370000000', '09:00:00', '19:00:00', 'premium');
SET @negocio_id = LAST_INSERT_ID();

INSERT INTO empleado (negocio_id, nombre, activo)
VALUES (@negocio_id, 'Empleado ejemplo', TRUE);
SET @empleado_id = LAST_INSERT_ID();

INSERT INTO servicio (negocio_id, nombre, precio_mxn, duracion_min)
VALUES (@negocio_id, 'Corte de cabello', 150.00, 30);
SET @servicio_id = LAST_INSERT_ID();

INSERT INTO cliente (nombre, whatsapp, correo, consentimiento_en, aviso_version)
VALUES ('Cliente ejemplo', '6371111111', NULL, NOW(), '2025-11');
SET @cliente_id = LAST_INSERT_ID();

INSERT INTO suscripcion (negocio_id, plan, precio_mxn, fecha_inicio, fecha_fin, estado, limite_empleados, limite_citas_mes)
VALUES (@negocio_id, 'premium', 399.00, '2026-11-23', NULL, 'activa', 3, NULL);

INSERT INTO cita (folio, negocio_id, cliente_id, servicio_id, empleado_id, fecha_hora, estado, cancelable_hasta)
VALUES ('A360-0001', @negocio_id, @cliente_id, @servicio_id, @empleado_id, '2026-12-09 10:00:00', 'confirmada', '2026-12-07 10:00:00');
SET @cita_id = LAST_INSERT_ID();

INSERT INTO recordatorio (cita_id, canal, enviado_en, estado)
VALUES (@cita_id, 'whatsapp', NULL, 'programado');

-- ============================================================
-- 2. PRUEBAS DE LA SEMANA
-- ============================================================

-- Prueba 1: consulta de citas por negocio + fecha (debe devolver la cita de ejemplo)
SELECT c.folio, c.fecha_hora, c.estado, s.nombre AS servicio, cl.nombre AS cliente
FROM cita c
JOIN servicio s ON s.id = c.servicio_id
JOIN cliente cl ON cl.id = c.cliente_id
WHERE c.negocio_id = @negocio_id
  AND DATE(c.fecha_hora) = '2026-12-09';

-- Prueba 2: cita duplicada a la misma hora (debe ser RECHAZADA por el índice único uq_cita_slot)
-- Descomenta para probar; si el índice funciona, MySQL devuelve error 1062 (Duplicate entry).
-- INSERT INTO cita (folio, negocio_id, cliente_id, servicio_id, empleado_id, fecha_hora, estado)
-- VALUES ('A360-0002', @negocio_id, @cliente_id, @servicio_id, @empleado_id, '2026-12-09 10:00:00', 'pendiente');

-- Prueba 3: el cliente de ejemplo tiene el consentimiento registrado
SELECT nombre, whatsapp, consentimiento_en, aviso_version
FROM cliente
WHERE id = @cliente_id;
-- Esperado: consentimiento_en con fecha/hora y aviso_version = '2025-11'

-- ============================================================
-- 3. PRUEBA 2 — Cita duplicada (descomentar en la MISMA sesión, tras la semilla)
--    Esperado: error 1062 (Duplicate entry) por uq_cita_slot (negocio_id, empleado_id, fecha_hora).
--    Ojo: con empleado_id NULL el índice único NO bloquea en MySQL (ver prueba-duplicada-lunes.sql).
-- ============================================================
-- INSERT INTO cita (folio, negocio_id, cliente_id, servicio_id, empleado_id, fecha_hora, estado)
-- VALUES ('A360-0002', @negocio_id, @cliente_id, @servicio_id, @empleado_id, '2026-12-09 10:00:00', 'pendiente');
