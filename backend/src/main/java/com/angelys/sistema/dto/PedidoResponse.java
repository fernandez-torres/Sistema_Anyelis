package com.angelys.sistema.dto;

import com.angelys.sistema.model.DetallePedido;
import com.angelys.sistema.model.Pedido;
import java.util.List;

public record PedidoResponse(Pedido pedido, List<DetallePedido> detalles) {
}
