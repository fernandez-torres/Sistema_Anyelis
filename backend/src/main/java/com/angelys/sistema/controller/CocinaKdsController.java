package com.angelys.sistema.controller;

import com.angelys.sistema.dto.CambioEstadoKdsRequest;
import com.angelys.sistema.dto.PedidoResponse;
import com.angelys.sistema.security.ValidadorRol;
import com.angelys.sistema.service.CocinaKdsService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cocina/pedidos")
public class CocinaKdsController {
    private final CocinaKdsService cocinaKdsService;
    private final ValidadorRol validadorRol;
    private final SimpMessagingTemplate messagingTemplate;

    public CocinaKdsController(
            CocinaKdsService cocinaKdsService,
            ValidadorRol validadorRol,
            SimpMessagingTemplate messagingTemplate) {
        this.cocinaKdsService = cocinaKdsService;
        this.validadorRol = validadorRol;
        this.messagingTemplate = messagingTemplate;
    }

    @GetMapping
    public List<PedidoResponse> listar(@RequestHeader("Authorization") String authorization) {
        validadorRol.validar(authorization, "COCINA", "ADMIN");
        return cocinaKdsService.listarPedidosKds();
    }

    @PatchMapping("/{idPedido}/estado")
    public PedidoResponse cambiarEstado(
            @RequestHeader("Authorization") String authorization,
            @PathVariable int idPedido,
            @Valid @RequestBody CambioEstadoKdsRequest request) {
        validadorRol.validar(authorization, "COCINA", "ADMIN");
        PedidoResponse respuesta = cocinaKdsService.cambiarEstado(idPedido, request.estadoPedido());
        messagingTemplate.convertAndSend("/topic/kds", respuesta);
        messagingTemplate.convertAndSendToUser(
                Integer.toString(respuesta.pedido().idUsuario()), "/queue/pedidos", respuesta);
        return respuesta;
    }
}
