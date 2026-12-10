package com.angelys.sistema.model;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record Pedido(
        int idPedido,
        String codigoTicket,
        int idUsuario,
        OffsetDateTime fechaHora,
        String tipoEntrega,
        String referenciaEntrega,
        BigDecimal montoTotal,
        String estadoPedido,
        boolean sinPlasticos,
        OffsetDateTime inicioPreparacion,
        OffsetDateTime finPreparacion,
        boolean alertaCritica810Min) {
}
