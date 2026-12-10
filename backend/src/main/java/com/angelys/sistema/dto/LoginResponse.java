package com.angelys.sistema.dto;

public record LoginResponse(int idUsuario, String nombre, String correo, String rol, String token) {
}
