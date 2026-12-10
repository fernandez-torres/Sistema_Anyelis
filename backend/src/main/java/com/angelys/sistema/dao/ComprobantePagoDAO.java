package com.angelys.sistema.dao;

import com.angelys.sistema.model.ComprobantePago;
import java.math.BigDecimal;
import java.util.Optional;

public interface ComprobantePagoDAO {
    ComprobantePago crear(int idPedido, String numeroComprobante, String metodoPago,
                          String estadoPago, BigDecimal montoPagado);
    Optional<ComprobantePago> buscarPorPedido(int idPedido);
}
