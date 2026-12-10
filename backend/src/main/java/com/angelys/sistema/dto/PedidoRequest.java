package com.angelys.sistema.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.util.List;

public record PedidoRequest(
        @NotBlank String tipoEntrega,
        String referenciaEntrega,
        Boolean sinPlasticos,
        @NotEmpty List<@Valid Linea> lineas) {
    public record Linea(
            @Positive int idProducto,
            @Positive int cantidad,
            @Valid List<@Valid Paso> pasos) {
    }

    public record Paso(
            @NotBlank String categoriaPaso,
            @NotNull List<@Positive Integer> idInsumos,
            String textoLibre) {
    }
}
