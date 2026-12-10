package com.angelys.sistema.model;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record ComprobantePago(
        int idComprobante,
        int idPedido,
        String numeroComprobante,
        String metodoPago,
        String estadoPago,
        BigDecimal montoPagado,
        OffsetDateTime fechaEmision) {
}
