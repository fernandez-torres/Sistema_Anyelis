package com.angelys.sistema.controller;

import com.angelys.sistema.model.ComprobantePago;
import com.angelys.sistema.model.Pedido;
import com.angelys.sistema.security.ValidadorRol;
import com.angelys.sistema.service.CajaComprobanteService;
import java.util.List;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/caja/pedidos")
public class CajaComprobanteController {
    private final CajaComprobanteService cajaComprobanteService;
    private final ValidadorRol validadorRol;
    private final SimpMessagingTemplate messagingTemplate;

    public CajaComprobanteController(
            CajaComprobanteService cajaComprobanteService,
            ValidadorRol validadorRol,
            SimpMessagingTemplate messagingTemplate) {
        this.cajaComprobanteService = cajaComprobanteService;
        this.validadorRol = validadorRol;
        this.messagingTemplate = messagingTemplate;
    }

    @GetMapping({"/pendientes-cobro", "/en-preparacion"})
    public List<Pedido> listarPendientesCobro(@RequestHeader("Authorization") String authorization) {
        validadorRol.validar(authorization, "CAJA", "ADMIN");
        return cajaComprobanteService.listarPedidosPendientesCobro();
    }

    @PostMapping("/{idPedido}/comprobante")
    public ComprobantePago registrar(
            @RequestHeader("Authorization") String authorization,
            @PathVariable int idPedido,
            @RequestParam String metodoPago,
            @RequestParam String estadoPago) {
        validadorRol.validar(authorization, "CAJA", "ADMIN");
        ComprobantePago comprobante = cajaComprobanteService.registrar(idPedido, metodoPago, estadoPago);
        messagingTemplate.convertAndSend("/topic/comprobantes", comprobante);
        return comprobante;
    }
}
