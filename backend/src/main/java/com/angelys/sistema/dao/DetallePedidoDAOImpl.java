package com.angelys.sistema.dao;

import com.angelys.sistema.model.DetallePedido;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class DetallePedidoDAOImpl implements DetallePedidoDAO {
    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public DetallePedidoDAOImpl(JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    @Override
    public void crear(int idPedido, int idProducto, int cantidad, BigDecimal subtotal, String personalizacionJson) {
        jdbcTemplate.update("""
                INSERT INTO detalle_pedido (id_pedido, id_producto, cantidad, subtotal, personalizacion_json)
                VALUES (?, ?, ?, ?, ?::jsonb)
                """, idPedido, idProducto, cantidad, subtotal, personalizacionJson);
    }

    @Override
    public List<DetallePedido> listarPorPedido(int idPedido) {
        return jdbcTemplate.query("""
                SELECT id_detalle, id_pedido, id_producto, cantidad, subtotal, personalizacion_json::text
                FROM detalle_pedido WHERE id_pedido = ? ORDER BY id_detalle
                """, this::mapear, idPedido);
    }

    private DetallePedido mapear(ResultSet rs, int rowNum) throws SQLException {
        try {
            JsonNode personalizacion = objectMapper.readTree(rs.getString("personalizacion_json"));
            return new DetallePedido(rs.getInt("id_detalle"), rs.getInt("id_pedido"),
                    rs.getInt("id_producto"), rs.getInt("cantidad"), rs.getBigDecimal("subtotal"), personalizacion);
        } catch (java.io.IOException exception) {
            throw new SQLException("Personalización JSON inválida almacenada en detalle de pedido", exception);
        }
    }
}
