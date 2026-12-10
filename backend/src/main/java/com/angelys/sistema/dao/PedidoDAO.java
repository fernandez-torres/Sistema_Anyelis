package com.angelys.sistema.dao;

import com.angelys.sistema.model.Pedido;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface PedidoDAO {
    Pedido crear(String codigoTicket, int idUsuario, String tipoEntrega, String referenciaEntrega,
                 BigDecimal montoTotal, boolean sinPlasticos);
    Optional<Pedido> buscarPorId(int idPedido);
    List<Pedido> listarPorUsuario(int idUsuario);
    List<Pedido> listarParaCocina();
    List<Pedido> listarEnPreparacion();
    List<Pedido> listarPendientesCobro();
    void cambiarEstado(int idPedido, String estadoPedido, boolean alertaCritica810Min);
    boolean actualizarAlerta(int idPedido, boolean alertaCritica810Min);
}
