package com.angelys.sistema.model;

import com.fasterxml.jackson.databind.JsonNode;
import java.math.BigDecimal;

public record DetallePedido(
        int idDetalle,
        int idPedido,
        int idProducto,
        int cantidad,
        BigDecimal subtotal,
        JsonNode personalizacionJson) {
}
