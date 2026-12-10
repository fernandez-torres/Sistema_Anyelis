package com.angelys.sistema.model;

import java.time.OffsetDateTime;

public record Usuario(
        int idUsuario,
        int idRol,
        String nombreRol,
        String nombre,
        String correo,
        String passwordHash,
        String telefono,
        String direccionEnvio,
        boolean activo,
        OffsetDateTime fechaRegistro) {
}
