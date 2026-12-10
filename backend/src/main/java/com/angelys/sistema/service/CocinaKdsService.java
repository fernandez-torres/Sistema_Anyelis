package com.angelys.sistema.service;

import com.angelys.sistema.dao.PedidoDAO;
import com.angelys.sistema.dto.PedidoResponse;
import com.angelys.sistema.model.Pedido;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CocinaKdsService {
    private static final Map<String, Set<String>> TRANSICIONES = Map.of(
            "REGISTRADO", Set.of("POR_PREPARAR", "CANCELADO"),
            "POR_PREPARAR", Set.of("EN_PREPARACION", "CANCELADO"),
            "EN_PREPARACION", Set.of("LISTO_PARA_ENTREGA", "CANCELADO"),
            "LISTO_PARA_ENTREGA", Set.of("EN_CAMINO", "ENTREGADO"),
            "EN_CAMINO", Set.of("ENTREGADO"),
            "ENTREGADO", Set.of(),
            "CANCELADO", Set.of());

    private final PedidoDAO pedidoDAO;
    private final PedidoService pedidoService;
    private final SimpMessagingTemplate messagingTemplate;

    public CocinaKdsService(
            PedidoDAO pedidoDAO,
            PedidoService pedidoService,
            SimpMessagingTemplate messagingTemplate) {
        this.pedidoDAO = pedidoDAO;
        this.pedidoService = pedidoService;
        this.messagingTemplate = messagingTemplate;
    }

    public List<PedidoResponse> listarPedidosKds() {
        return pedidoDAO.listarParaCocina().stream().map(pedido -> {
            actualizarAlerta(pedido);
            return pedidoService.obtenerRespuesta(pedido.idPedido());
        }).toList();
    }

    @Scheduled(fixedDelayString = "${angelys.kds.alert-check-ms:15000}")
    public void revisarAlertasProgramadas() {
        pedidoDAO.listarParaCocina().forEach(this::actualizarAlerta);
    }

    @Transactional
    public PedidoResponse cambiarEstado(int idPedido, String nuevoEstado) {
        Pedido pedido = pedidoDAO.buscarPorId(idPedido)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));
        if (!TRANSICIONES.getOrDefault(pedido.estadoPedido(), Set.of()).contains(nuevoEstado)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Transición de estado no permitida: " + pedido.estadoPedido() + " -> " + nuevoEstado);
        }
        boolean alerta = nuevoEstado.equals("EN_PREPARACION")
                ? false : alertaEntreOchoYDiezMinutos(pedido);
        pedidoDAO.cambiarEstado(idPedido, nuevoEstado, alerta);
        return pedidoService.obtenerRespuesta(idPedido);
    }

    private boolean alertaEntreOchoYDiezMinutos(Pedido pedido) {
        if (pedido.inicioPreparacion() == null || !pedido.estadoPedido().equals("EN_PREPARACION")) {
            return false;
        }
        long minutos = Duration.between(pedido.inicioPreparacion(), OffsetDateTime.now()).toMinutes();
        return minutos >= 8 && minutos <= 10;
    }

    private void actualizarAlerta(Pedido pedido) {
        boolean alerta = alertaEntreOchoYDiezMinutos(pedido);
        if (pedidoDAO.actualizarAlerta(pedido.idPedido(), alerta)) {
            messagingTemplate.convertAndSend("/topic/kds", pedidoService.obtenerRespuesta(pedido.idPedido()));
        }
    }
}
