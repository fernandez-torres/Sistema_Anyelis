package com.angelys.sistema.dao;

import com.angelys.sistema.model.Usuario;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class UsuarioDAOImpl implements UsuarioDAO {
    private static final String SELECT_USUARIO = """
            SELECT u.id_usuario, u.id_rol, r.nombre_rol, u.nombre, u.correo, u.password_hash,
                   u.telefono, u.direccion_envio, u.activo, u.fecha_registro
            FROM usuario u JOIN rol r ON r.id_rol = u.id_rol
            """;

    private final JdbcTemplate jdbcTemplate;

    public UsuarioDAOImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public Optional<Usuario> buscarPorCorreo(String correo) {
        return jdbcTemplate.query(SELECT_USUARIO + " WHERE lower(u.correo) = lower(?)",
                this::mapear, correo).stream().findFirst();
    }

    @Override
    public Optional<Usuario> buscarPorId(int idUsuario) {
        return jdbcTemplate.query(SELECT_USUARIO + " WHERE u.id_usuario = ?",
                this::mapear, idUsuario).stream().findFirst();
    }

    private Usuario mapear(ResultSet rs, int rowNum) throws SQLException {
        return new Usuario(
                rs.getInt("id_usuario"), rs.getInt("id_rol"), rs.getString("nombre_rol"),
                rs.getString("nombre"), rs.getString("correo"), rs.getString("password_hash"),
                rs.getString("telefono"), rs.getString("direccion_envio"), rs.getBoolean("activo"),
                rs.getObject("fecha_registro", java.time.OffsetDateTime.class));
    }
}
