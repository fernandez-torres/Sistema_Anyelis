CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO rol (id_rol, nombre_rol) VALUES
    (1, 'CLIENTE'),
    (2, 'COCINA'),
    (3, 'CAJA'),
    (4, 'ADMIN');

INSERT INTO usuario (id_usuario, id_rol, nombre, correo, password_hash, telefono, direccion_envio) VALUES
    (1, 1, 'Cliente de Prueba', 'cliente@angelys.test', crypt('ClienteDemo2026!', gen_salt('bf')), '987654321', 'AH San Camilo MZ A4 LT 21'),
    (2, 2, 'Operador de Cocina', 'cocina@angelys.test', crypt('CocinaDemo2026!', gen_salt('bf')), '987654322', 'AH San Camilo MZ A4 LT 21'),
    (3, 3, 'Operador de Caja', 'caja@angelys.test', crypt('CajaDemo2026!', gen_salt('bf')), '987654323', 'AH San Camilo MZ A4 LT 21'),
    (4, 4, 'Administración Angelys', 'admin@angelys.test', crypt('AdminDemo2026!', gen_salt('bf')), '987654324', 'AH San Camilo MZ A4 LT 21');

INSERT INTO insumo (id_insumo, nombre, categoria_paso, precio_adicional, stock_actual, es_gratuito, origen_rsu) VALUES
    (1, 'Papa nativa seleccionada', 'BASE', 0.00, 35.00, true, 'RSU: aprovechamiento de papa nativa de comunidades agrícolas de Avances 1 y 2; compra local y trazabilidad por lote.'),
    (2, 'Papa amarilla', 'BASE', 0.00, 50.00, true, 'Abastecimiento de productores agrícolas locales; rotación FIFO.'),
    (3, 'Arroz graneado', 'BASE', 0.00, 25.00, true, 'Compra a proveedor local; control de lote y fecha de recepción.'),
    (4, 'Pollo broaster', 'PROTEINA', 5.00, 28.00, false, 'Proveedor avícola local; recepción refrigerada y control de lote.'),
    (5, 'Salchicha frankfurter', 'PROTEINA', 3.00, 40.00, false, 'Proveedor local; almacenamiento refrigerado.'),
    (6, 'Hot dog', 'PROTEINA', 2.50, 24.00, false, 'Proveedor local; almacenamiento refrigerado.'),
    (7, 'Huevo frito', 'PROTEINA', 2.00, 30.00, false, 'Abastecimiento local; control de frescura.'),
    (8, 'Salsa de ají de la casa', 'SALSA', 0.00, 18.00, true, 'Preparación diaria en cocina.'),
    (9, 'Mayonesa de la casa', 'SALSA', 0.00, 18.00, true, 'Preparación diaria en cocina.'),
    (10, 'Ketchup', 'SALSA', 0.00, 20.00, true, 'Proveedor local.'),
    (11, 'Queso rallado', 'TOPPING', 1.50, 12.00, false, 'Proveedor local; conservación refrigerada.'),
    (12, 'Cebolla crocante', 'TOPPING', 1.00, 10.00, false, 'Preparación de cocina; control de frescura.');

INSERT INTO producto (id_producto, nombre_producto, descripcion, precio, categoria, imagen_url, es_zero_waste, descuento_porcentaje, stock_zero_waste) VALUES
    (1, '1/4 Pollo Broaster', 'Cuarto de pollo broaster con papas y ensalada.', 18.00, 'Pollo Broaster', NULL, false, 0, 0),
    (2, '1/2 Pollo Broaster', 'Medio pollo broaster con papas y ensalada.', 32.00, 'Pollo Broaster', NULL, false, 0, 0),
    (3, 'Salchipapa Clásica', 'Papas fritas con salchicha, salsas de la casa y toppings.', 12.00, 'Salchipapas', NULL, false, 0, 0),
    (4, 'Salchipapa Especial', 'Papas fritas, salchicha, huevo, queso y salsas.', 17.00, 'Salchipapas', NULL, false, 0, 0),
    (5, 'Mostrito Broaster', 'Pollo broaster, arroz, papas y salsas de la casa.', 20.00, 'Mostritos', NULL, false, 0, 0),
    (6, 'Mostrito Personal', 'Porción personal de pollo broaster con arroz y papas.', 15.00, 'Mostritos', NULL, false, 0, 0),
    (7, 'Chicha Morada 500 ml', 'Bebida de chicha morada, presentación personal.', 5.00, 'Bebidas', NULL, false, 0, 0),
    (8, 'Gaseosa Personal', 'Gaseosa en presentación personal.', 4.00, 'Bebidas', NULL, false, 0, 0),
    (9, 'Combo Angelys', 'Pollo broaster, salchipapa personal y bebida.', 27.00, 'Promociones', NULL, false, 0, 0),
    (10, 'Salchipapa Nocturna Zero Waste', 'Preparación nocturna con papa nativa del lote disponible; unidades limitadas.', 14.00, 'Salchipapas', NULL, true, 30.00, 6),
    (11, 'Mostrito Nocturno Zero Waste', 'Mostrito nocturno con insumos aprovechables del día; unidades limitadas.', 19.00, 'Mostritos', NULL, true, 25.00, 4);

INSERT INTO pedido (
    id_pedido, codigo_ticket, id_usuario, fecha_hora, tipo_entrega, referencia_entrega, monto_total,
    estado_pedido, sin_plasticos, inicio_preparacion, fin_preparacion, alerta_critica_8_10_min
) VALUES
    (1, 'ANG-20261209-001', 1, current_timestamp - interval '90 minutes', 'DELIVERY', 'AH San Camilo MZ A4 LT 21, Avances 1', 18.00,
     'ENTREGADO', true, current_timestamp - interval '82 minutes', current_timestamp - interval '68 minutes', false),
    (2, 'ANG-20261209-002', 1, current_timestamp - interval '25 minutes', 'PARA_LLEVAR', 'Recojo en mostrador', 14.00,
     'EN_PREPARACION', true, current_timestamp - interval '18 minutes', NULL, true),
    (3, 'ANG-20261209-003', 1, current_timestamp - interval '12 minutes', 'MESA', 'Mesa 4', 9.00,
     'LISTO_PARA_ENTREGA', false, current_timestamp - interval '10 minutes', current_timestamp - interval '2 minutes', false),
    (4, 'ANG-20261209-004', 1, current_timestamp - interval '5 minutes', 'DELIVERY', 'Avances 2, referencia parque', 20.00,
     'REGISTRADO', false, NULL, NULL, false),
    (5, 'ANG-20261209-005', 1, current_timestamp - interval '2 hours', 'PARA_LLEVAR', 'Recojo en mostrador', 12.00,
     'CANCELADO', false, NULL, NULL, false);

INSERT INTO detalle_pedido (id_detalle, id_pedido, id_producto, cantidad, subtotal, personalizacion_json) VALUES
    (1, 1, 1, 1, 18.00, '{"insumos":["Papa amarilla","Salsa de ají de la casa"],"sin_plasticos":true}'::jsonb),
    (2, 2, 10, 1, 14.00, '{"insumos":["Papa nativa seleccionada","Salchicha frankfurter"],"oferta":"Zero Waste nocturna"}'::jsonb),
    (3, 3, 7, 1, 5.00, '{"presentacion":"500 ml"}'::jsonb),
    (4, 3, 8, 1, 4.00, '{"presentacion":"personal"}'::jsonb),
    (5, 4, 5, 1, 20.00, '{"insumos":["Pollo broaster","Arroz graneado","Papa amarilla"]}'::jsonb),
    (6, 5, 3, 1, 12.00, '{"cancelado":true}'::jsonb);

INSERT INTO comprobante_pago (id_comprobante, id_pedido, numero_comprobante, metodo_pago, estado_pago, monto_pagado, fecha_emision) VALUES
    (1, 1, 'BOL-ANG-20261209-001', 'YAPE', 'APROBADO', 18.00, current_timestamp - interval '88 minutes'),
    (2, 2, 'BOL-ANG-20261209-002', 'PLIN', 'APROBADO', 14.00, current_timestamp - interval '24 minutes'),
    (3, 3, 'BOL-ANG-20261209-003', 'TARJETA', 'APROBADO', 9.00, current_timestamp - interval '11 minutes'),
    (4, 4, 'BOL-ANG-20261209-004', 'YAPE', 'RECHAZADO', 0.00, current_timestamp - interval '4 minutes'),
    (5, 5, 'BOL-ANG-20261209-005', 'PLIN', 'RECHAZADO', 0.00, current_timestamp - interval '2 hours');

SELECT setval(pg_get_serial_sequence('rol', 'id_rol'), (SELECT max(id_rol) FROM rol));
SELECT setval(pg_get_serial_sequence('usuario', 'id_usuario'), (SELECT max(id_usuario) FROM usuario));
SELECT setval(pg_get_serial_sequence('insumo', 'id_insumo'), (SELECT max(id_insumo) FROM insumo));
SELECT setval(pg_get_serial_sequence('producto', 'id_producto'), (SELECT max(id_producto) FROM producto));
SELECT setval(pg_get_serial_sequence('pedido', 'id_pedido'), (SELECT max(id_pedido) FROM pedido));
SELECT setval(pg_get_serial_sequence('detalle_pedido', 'id_detalle'), (SELECT max(id_detalle) FROM detalle_pedido));
SELECT setval(pg_get_serial_sequence('comprobante_pago', 'id_comprobante'), (SELECT max(id_comprobante) FROM comprobante_pago));
