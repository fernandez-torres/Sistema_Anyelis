package com.angelys.sistema.dto;

import jakarta.validation.constraints.NotBlank;

public record CambioEstadoKdsRequest(@NotBlank String estadoPedido) {
}
