package com.angelys.sistema.service;

import com.angelys.sistema.dao.UsuarioDAO;
import com.angelys.sistema.dto.LoginRequest;
import com.angelys.sistema.dto.LoginResponse;
import com.angelys.sistema.model.Usuario;
import com.angelys.sistema.security.ValidadorRol;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCrypt;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {
    private final UsuarioDAO usuarioDAO;
    private final ValidadorRol validadorRol;

    public AuthService(UsuarioDAO usuarioDAO, ValidadorRol validadorRol) {
        this.usuarioDAO = usuarioDAO;
        this.validadorRol = validadorRol;
    }

    public LoginResponse iniciarSesion(LoginRequest request) {
        Usuario usuario = usuarioDAO.buscarPorCorreo(request.correo().trim().toLowerCase(Locale.ROOT))
                .filter(Usuario::activo)
                .filter(u -> BCrypt.checkpw(request.password(), u.passwordHash()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos"));
        return new LoginResponse(usuario.idUsuario(), usuario.nombre(), usuario.correo(), usuario.nombreRol(),
                validadorRol.emitirToken(usuario.idUsuario(), usuario.nombreRol()));
    }
}
