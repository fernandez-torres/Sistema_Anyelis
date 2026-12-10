package com.angelys.sistema.service;

import com.angelys.sistema.dao.ComprobantePagoDAO;
import com.angelys.sistema.dao.PedidoDAO;
import com.angelys.sistema.model.Pedido;
import com.angelys.sistema.model.ComprobantePago;
import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CajaComprobanteService {
    private static final Set<String> METODOS = Set.of("YAPE", "PLIN", "TARJETA");
    private static final Set<String> ESTADOS = Set.of("APROBADO", "RECHAZADO");

    private final PedidoDAO pedidoDAO;
    private final ComprobantePagoDAO comprobantePagoDAO;

    public CajaComprobanteService(PedidoDAO pedidoDAO, ComprobantePagoDAO comprobantePagoDAO) {
        this.pedidoDAO = pedidoDAO;
        this.comprobantePagoDAO = comprobantePagoDAO;
    }

    public List<Pedido> listarPedidosPendientesCobro() {
        return pedidoDAO.listarPendientesCobro();
    }

    @Transactional
    public ComprobantePago registrar(int idPedido, String metodoPago, String estadoPago) {
        Pedido pedido = pedidoDAO.buscarPorId(idPedido)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));
        if (comprobantePagoDAO.buscarPorPedido(idPedido).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El pedido ya tiene un comprobante");
        }
        String metodo = metodoPago.trim().toUpperCase(Locale.ROOT);
        String estado = estadoPago.trim().toUpperCase(Locale.ROOT);
        if (!METODOS.contains(metodo) || !ESTADOS.contains(estado)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Método o estado de pago inválido");
        }
        BigDecimal monto = estado.equals("APROBADO") ? pedido.montoTotal() : BigDecimal.ZERO;
        String numero = "BOL-ANG-" + UUID.randomUUID().toString().replace("-", "")
                .substring(0, 16).toUpperCase(Locale.ROOT);
        return comprobantePagoDAO.crear(idPedido, numero, metodo, estado, monto);
    }
}
