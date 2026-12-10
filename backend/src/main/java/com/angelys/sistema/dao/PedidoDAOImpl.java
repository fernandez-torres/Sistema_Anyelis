package com.angelys.sistema.dao;

import com.angelys.sistema.model.Pedido;
import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class PedidoDAOImpl implements PedidoDAO {
    private static final String SELECT_PEDIDO = """
            SELECT id_pedido, codigo_ticket, id_usuario, fecha_hora, tipo_entrega, referencia_entrega,
                   monto_total, estado_pedido, sin_plasticos, inicio_preparacion, fin_preparacion,
                   alerta_critica_8_10_min
            FROM pedido
            """;
    private final JdbcTemplate jdbcTemplate;

    public PedidoDAOImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public Pedido crear(String codigoTicket, int idUsuario, String tipoEntrega, String referenciaEntrega,
                        BigDecimal montoTotal, boolean sinPlasticos) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement statement = connection.prepareStatement("""
                    INSERT INTO pedido (codigo_ticket, id_usuario, tipo_entrega, referencia_entrega,
                                        monto_total, estado_pedido, sin_plasticos)
                    VALUES (?, ?, ?, ?, ?, 'REGISTRADO', ?)
                    """, new String[]{"id_pedido"});
            statement.setString(1, codigoTicket);
            statement.setInt(2, idUsuario);
            statement.setString(3, tipoEntrega);
            statement.setString(4, referenciaEntrega);
            statement.setBigDecimal(5, montoTotal);
            statement.setBoolean(6, sinPlasticos);
            return statement;
        }, keyHolder);
        Number id = keyHolder.getKey();
        if (id == null) {
            throw new IllegalStateException("No se pudo obtener el identificador del pedido creado");
        }
        return buscarPorId(id.intValue()).orElseThrow();
    }

    @Override
    public Optional<Pedido> buscarPorId(int idPedido) {
        return jdbcTemplate.query(SELECT_PEDIDO + " WHERE id_pedido = ?", this::mapear, idPedido)
                .stream().findFirst();
    }

    @Override
    public List<Pedido> listarPorUsuario(int idUsuario) {
        return jdbcTemplate.query(SELECT_PEDIDO + " WHERE id_usuario = ? ORDER BY fecha_hora DESC",
                this::mapear, idUsuario);
    }

    @Override
    public List<Pedido> listarParaCocina() {
        return jdbcTemplate.query(SELECT_PEDIDO + """
                WHERE estado_pedido IN (
                    'REGISTRADO', 'POR_PREPARAR', 'EN_PREPARACION',
                    'LISTO_PARA_ENTREGA', 'EN_CAMINO'
                )
                ORDER BY fecha_hora
                """, this::mapear);
    }

    @Override
    public List<Pedido> listarEnPreparacion() {
        return jdbcTemplate.query(SELECT_PEDIDO + """
                WHERE estado_pedido = 'EN_PREPARACION'
                ORDER BY inicio_preparacion NULLS LAST, fecha_hora
                """, this::mapear);
    }

    @Override
    public List<Pedido> listarPendientesCobro() {
        return jdbcTemplate.query(SELECT_PEDIDO + """
                WHERE estado_pedido IN (
                    'REGISTRADO', 'POR_PREPARAR', 'EN_PREPARACION',
                    'LISTO_PARA_ENTREGA', 'EN_CAMINO', 'ENTREGADO'
                )
                AND NOT EXISTS (
                    SELECT 1 FROM comprobante_pago cp WHERE cp.id_pedido = pedido.id_pedido
                )
                ORDER BY fecha_hora
                """, this::mapear);
    }

    @Override
    public void cambiarEstado(int idPedido, String estadoPedido, boolean alertaCritica810Min) {
        int actualizados = jdbcTemplate.update("""
                UPDATE pedido
                SET estado_pedido = ?,
                    inicio_preparacion = CASE WHEN ? = 'EN_PREPARACION'
                        THEN coalesce(inicio_preparacion, current_timestamp) ELSE inicio_preparacion END,
                    fin_preparacion = CASE WHEN ? = 'LISTO_PARA_ENTREGA'
                        THEN current_timestamp ELSE fin_preparacion END,
                    alerta_critica_8_10_min = ?
                WHERE id_pedido = ?
                """, estadoPedido, estadoPedido, estadoPedido, alertaCritica810Min, idPedido);
        if (actualizados == 0) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.NOT_FOUND, "Pedido no encontrado");
        }
    }

    @Override
    public boolean actualizarAlerta(int idPedido, boolean alertaCritica810Min) {
        return jdbcTemplate.update("""
                UPDATE pedido SET alerta_critica_8_10_min = ?
                WHERE id_pedido = ? AND alerta_critica_8_10_min IS DISTINCT FROM ?
                """, alertaCritica810Min, idPedido, alertaCritica810Min) == 1;
    }

    private Pedido mapear(ResultSet rs, int rowNum) throws SQLException {
        return new Pedido(
                rs.getInt("id_pedido"), rs.getString("codigo_ticket"), rs.getInt("id_usuario"),
                rs.getObject("fecha_hora", java.time.OffsetDateTime.class), rs.getString("tipo_entrega"),
                rs.getString("referencia_entrega"), rs.getBigDecimal("monto_total"),
                rs.getString("estado_pedido"), rs.getBoolean("sin_plasticos"),
                rs.getObject("inicio_preparacion", java.time.OffsetDateTime.class),
                rs.getObject("fin_preparacion", java.time.OffsetDateTime.class),
                rs.getBoolean("alerta_critica_8_10_min"));
    }
}
