package com.angelys.sistema.controller;

import com.angelys.sistema.dto.OfertaZeroWasteRequest;
import com.angelys.sistema.model.Producto;
import com.angelys.sistema.security.ValidadorRol;
import com.angelys.sistema.service.RsuZeroWasteService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/zero-waste")
public class AdminZeroWasteController {
    private final RsuZeroWasteService rsuZeroWasteService;
    private final ValidadorRol validadorRol;
    private final SimpMessagingTemplate messagingTemplate;

    public AdminZeroWasteController(
            RsuZeroWasteService rsuZeroWasteService,
            ValidadorRol validadorRol,
            SimpMessagingTemplate messagingTemplate) {
        this.rsuZeroWasteService = rsuZeroWasteService;
        this.validadorRol = validadorRol;
        this.messagingTemplate = messagingTemplate;
    }

    @GetMapping
    public List<Producto> listar(@RequestHeader("Authorization") String authorization) {
        validadorRol.validar(authorization, "ADMIN");
        return rsuZeroWasteService.listarOfertas();
    }

    @PostMapping("/{idProducto}")
    public Producto configurar(
            @RequestHeader("Authorization") String authorization,
            @PathVariable int idProducto,
            @Valid @RequestBody OfertaZeroWasteRequest request) {
        validadorRol.validar(authorization, "ADMIN");
        Producto producto = rsuZeroWasteService.configurarOferta(idProducto, request);
        messagingTemplate.convertAndSend("/topic/ofertas-zero-waste", producto);
        return producto;
    }
}
