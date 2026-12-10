package com.angelys.sistema.dao;

import com.angelys.sistema.model.Producto;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ProductoDAOImpl implements ProductoDAO {
    private static final String SELECT_PRODUCTO = """
            SELECT id_producto, nombre_producto, descripcion, precio, categoria, imagen_url,
                   disponible, es_zero_waste, descuento_porcentaje, stock_zero_waste
            FROM producto
            """;
    private final JdbcTemplate jdbcTemplate;

    public ProductoDAOImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public List<Producto> listarDisponibles() {
        return jdbcTemplate.query(SELECT_PRODUCTO + """
                WHERE disponible = true AND (es_zero_waste = false OR stock_zero_waste > 0)
                ORDER BY categoria, id_producto
                """,
                this::mapear);
    }

    @Override
    public List<Producto> listarZeroWaste() {
        return jdbcTemplate.query(SELECT_PRODUCTO + """
                WHERE es_zero_waste = true
                ORDER BY categoria, id_producto
                """, this::mapear);
    }

    @Override
    public Optional<Producto> buscarPorId(int idProducto) {
        return jdbcTemplate.query(SELECT_PRODUCTO + " WHERE id_producto = ?", this::mapear, idProducto)
                .stream().findFirst();
    }

    @Override
    public boolean descontarStockZeroWaste(int idProducto, int cantidad) {
        return jdbcTemplate.update("""
                UPDATE producto SET stock_zero_waste = stock_zero_waste - ?
                WHERE id_producto = ? AND es_zero_waste = true AND disponible = true
                  AND stock_zero_waste >= ?
                """, cantidad, idProducto, cantidad) == 1;
    }

    @Override
    public void configurarOfertaZeroWaste(int idProducto, BigDecimal descuentoPorcentaje, int stock) {
        int actualizados = jdbcTemplate.update("""
                UPDATE producto
                SET es_zero_waste = true, descuento_porcentaje = ?, stock_zero_waste = ?, disponible = true
                WHERE id_producto = ?
                """, descuentoPorcentaje, stock, idProducto);
        if (actualizados == 0) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.NOT_FOUND, "Producto no encontrado");
        }
    }

    private Producto mapear(ResultSet rs, int rowNum) throws SQLException {
        return new Producto(
                rs.getInt("id_producto"), rs.getString("nombre_producto"), rs.getString("descripcion"),
                rs.getBigDecimal("precio"), rs.getString("categoria"), rs.getString("imagen_url"),
                rs.getBoolean("disponible"), rs.getBoolean("es_zero_waste"),
                rs.getBigDecimal("descuento_porcentaje"), rs.getInt("stock_zero_waste"));
    }
}
