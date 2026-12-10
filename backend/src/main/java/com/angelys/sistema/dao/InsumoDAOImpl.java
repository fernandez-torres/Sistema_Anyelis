package com.angelys.sistema.dao;

import com.angelys.sistema.model.Insumo;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class InsumoDAOImpl implements InsumoDAO {
    private static final String SELECT_INSUMO = """
            SELECT id_insumo, nombre, categoria_paso, precio_adicional, stock_actual,
                   es_gratuito, origen_rsu, activo
            FROM insumo
            """;
    private final JdbcTemplate jdbcTemplate;

    public InsumoDAOImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public List<Insumo> listarActivos() {
        return jdbcTemplate.query(SELECT_INSUMO + " WHERE activo = true ORDER BY categoria_paso, id_insumo",
                this::mapear);
    }

    @Override
    public Optional<Insumo> buscarPorId(int idInsumo) {
        return jdbcTemplate.query(SELECT_INSUMO + " WHERE id_insumo = ? AND activo = true",
                this::mapear, idInsumo).stream().findFirst();
    }

    @Override
    public boolean existeInsumoGratuitoPorNombre(String texto) {
        return jdbcTemplate.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM insumo
                    WHERE activo = true AND es_gratuito = true
                      AND (
                          strpos(lower(trim(?)), lower(nombre)) > 0
                          OR strpos(lower(nombre), lower(trim(?))) > 0
                      )
                )
                """, Boolean.class, texto, texto);
    }

    private Insumo mapear(ResultSet rs, int rowNum) throws SQLException {
        return new Insumo(
                rs.getInt("id_insumo"), rs.getString("nombre"), rs.getString("categoria_paso"),
                rs.getBigDecimal("precio_adicional"), rs.getBigDecimal("stock_actual"),
                rs.getBoolean("es_gratuito"), rs.getString("origen_rsu"), rs.getBoolean("activo"));
    }
}
