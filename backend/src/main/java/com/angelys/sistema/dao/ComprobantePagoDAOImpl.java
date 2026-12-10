package com.angelys.sistema.dao;

import com.angelys.sistema.model.ComprobantePago;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.math.BigDecimal;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class ComprobantePagoDAOImpl implements ComprobantePagoDAO {
    private final JdbcTemplate jdbcTemplate;

    public ComprobantePagoDAOImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public ComprobantePago crear(int idPedido, String numeroComprobante, String metodoPago,
                                 String estadoPago, BigDecimal montoPagado) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement statement = connection.prepareStatement("""
                    INSERT INTO comprobante_pago
                        (id_pedido, numero_comprobante, metodo_pago, estado_pago, monto_pagado)
                    VALUES (?, ?, ?, ?, ?)
                    """, new String[]{"id_comprobante"});
            statement.setInt(1, idPedido);
            statement.setString(2, numeroComprobante);
            statement.setString(3, metodoPago);
            statement.setString(4, estadoPago);
            statement.setBigDecimal(5, montoPagado);
            return statement;
        }, keyHolder);
        Number id = keyHolder.getKey();
        if (id == null) {
            throw new IllegalStateException("No se pudo obtener el identificador del comprobante creado");
        }
        return buscarPorPedido(idPedido).orElseThrow();
    }

    @Override
    public Optional<ComprobantePago> buscarPorPedido(int idPedido) {
        return jdbcTemplate.query("""
                SELECT id_comprobante, id_pedido, numero_comprobante, metodo_pago, estado_pago,
                       monto_pagado, fecha_emision
                FROM comprobante_pago WHERE id_pedido = ?
                """, this::mapear, idPedido).stream().findFirst();
    }

    private ComprobantePago mapear(ResultSet rs, int rowNum) throws SQLException {
        return new ComprobantePago(
                rs.getInt("id_comprobante"), rs.getInt("id_pedido"), rs.getString("numero_comprobante"),
                rs.getString("metodo_pago"), rs.getString("estado_pago"), rs.getBigDecimal("monto_pagado"),
                rs.getObject("fecha_emision", java.time.OffsetDateTime.class));
    }
}
