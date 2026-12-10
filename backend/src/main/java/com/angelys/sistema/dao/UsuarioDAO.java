package com.angelys.sistema.dao;

import com.angelys.sistema.model.Usuario;
import java.util.Optional;

public interface UsuarioDAO {
    Optional<Usuario> buscarPorCorreo(String correo);
    Optional<Usuario> buscarPorId(int idUsuario);
}
