package com.angelys.sistema.dao;

import com.angelys.sistema.model.DetallePedido;
import java.math.BigDecimal;
import java.util.List;

public interface DetallePedidoDAO {
    void crear(int idPedido, int idProducto, int cantidad, BigDecimal subtotal, String personalizacionJson);
    List<DetallePedido> listarPorPedido(int idPedido);
}
