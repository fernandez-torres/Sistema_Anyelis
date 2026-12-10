package com.angelys.sistema.controller;

import com.angelys.sistema.dto.PedidoRequest;
import com.angelys.sistema.dto.PedidoResponse;
import com.angelys.sistema.security.ValidadorRol;
import com.angelys.sistema.service.PedidoService;
import jakarta.validation.Valid;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/pedidos")
public class PedidoController {
    private final PedidoService pedidoService;
    private final ValidadorRol validadorRol;
    private final SimpMessagingTemplate messagingTemplate;

    public PedidoController(
            PedidoService pedidoService,
            ValidadorRol validadorRol,
            SimpMessagingTemplate messagingTemplate) {
        this.pedidoService = pedidoService;
        this.validadorRol = validadorRol;
        this.messagingTemplate = messagingTemplate;
    }

    @PostMapping
    public PedidoResponse crear(
            @RequestHeader("Authorization") String authorization,
            @Valid @RequestBody PedidoRequest request) {
        int idUsuario = validadorRol.validar(authorization, "CLIENTE").idUsuario();
        PedidoResponse respuesta = pedidoService.crear(idUsuario, request);
        messagingTemplate.convertAndSendToUser(Integer.toString(idUsuario), "/queue/pedidos", respuesta);
        messagingTemplate.convertAndSend("/topic/kds", respuesta);
        return respuesta;
    }

    @GetMapping
    public List<PedidoResponse> listarPropios(@RequestHeader("Authorization") String authorization) {
        int idUsuario = validadorRol.validar(authorization, "CLIENTE").idUsuario();
        return pedidoService.listarPorUsuario(idUsuario).stream()
                .map(pedido -> pedidoService.obtenerRespuesta(pedido.idPedido())).toList();
    }

    @GetMapping("/{idPedido}")
    public PedidoResponse obtenerPropio(
            @RequestHeader("Authorization") String authorization,
            @PathVariable int idPedido) {
        int idUsuario = validadorRol.validar(authorization, "CLIENTE").idUsuario();
        PedidoResponse respuesta = pedidoService.obtenerRespuesta(idPedido);
        if (respuesta.pedido().idUsuario() != idUsuario) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.NOT_FOUND, "Pedido no encontrado");
        }
        return respuesta;
    }
}
