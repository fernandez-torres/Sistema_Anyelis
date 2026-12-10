package com.angelys.sistema.model;

import java.math.BigDecimal;

public record Insumo(
        int idInsumo,
        String nombre,
        String categoriaPaso,
        BigDecimal precioAdicional,
        BigDecimal stockActual,
        boolean esGratuito,
        String origenRsu,
        boolean activo) {
}
