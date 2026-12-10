package com.angelys.sistema.model;

import java.math.BigDecimal;

public record Producto(
        int idProducto,
        String nombreProducto,
        String descripcion,
        BigDecimal precio,
        String categoria,
        String imagenUrl,
        boolean disponible,
        boolean esZeroWaste,
        BigDecimal descuentoPorcentaje,
        int stockZeroWaste) {
}
