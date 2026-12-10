SELECT * FROM rol ORDER BY id_rol;
SELECT * FROM usuario ORDER BY id_usuario;
SELECT * FROM insumo ORDER BY categoria_paso, id_insumo;
SELECT * FROM producto ORDER BY categoria, id_producto;
SELECT * FROM pedido ORDER BY id_pedido;
SELECT * FROM detalle_pedido ORDER BY id_detalle;
SELECT * FROM comprobante_pago ORDER BY id_comprobante;

SELECT 'rol' AS tabla, count(*) AS registros FROM rol
UNION ALL SELECT 'usuario', count(*) FROM usuario
UNION ALL SELECT 'insumo', count(*) FROM insumo
UNION ALL SELECT 'producto', count(*) FROM producto
UNION ALL SELECT 'pedido', count(*) FROM pedido
UNION ALL SELECT 'detalle_pedido', count(*) FROM detalle_pedido
UNION ALL SELECT 'comprobante_pago', count(*) FROM comprobante_pago
ORDER BY tabla;

SELECT p.id_pedido, p.codigo_ticket, u.nombre AS cliente, p.estado_pedido,
       count(DISTINCT d.id_detalle) AS lineas_detalle,
       count(DISTINCT c.id_comprobante) AS comprobantes
FROM pedido p
JOIN usuario u ON u.id_usuario = p.id_usuario
LEFT JOIN detalle_pedido d ON d.id_pedido = p.id_pedido
LEFT JOIN comprobante_pago c ON c.id_pedido = p.id_pedido
GROUP BY p.id_pedido, p.codigo_ticket, u.nombre, p.estado_pedido
ORDER BY p.id_pedido;

SELECT estado_pedido, count(*) AS cantidad_pedidos
FROM pedido
GROUP BY estado_pedido
ORDER BY estado_pedido;

SELECT metodo_pago, estado_pago, count(*) AS cantidad_comprobantes,
       coalesce(sum(monto_pagado), 0) AS total_pagado
FROM comprobante_pago
GROUP BY metodo_pago, estado_pago
ORDER BY metodo_pago, estado_pago;

SELECT nombre_producto, categoria, descuento_porcentaje, stock_zero_waste, disponible
FROM producto
WHERE es_zero_waste
ORDER BY nombre_producto;

SELECT id_insumo, nombre, stock_actual, origen_rsu
FROM insumo
WHERE origen_rsu ILIKE '%RSU%'
ORDER BY id_insumo;
