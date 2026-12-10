package com.angelys.sistema.controller;

import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.angelys.sistema.model.Pedido;
import com.angelys.sistema.security.ValidadorRol;
import com.angelys.sistema.service.CajaComprobanteService;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@WebMvcTest(CajaComprobanteController.class)
class CajaComprobanteControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CajaComprobanteService cajaComprobanteService;

    @MockBean
    private ValidadorRol validadorRol;

    @MockBean
    private SimpMessagingTemplate messagingTemplate;

    @Test
    void listaPedidosSinComprobanteEnCualquierEstadoVigenteParaCaja() throws Exception {
        Pedido pedido = new Pedido(
                47, "ANG-TEST-047", 3, OffsetDateTime.parse("2026-12-10T10:00:00Z"),
                "MESA", "Mesa 4", new BigDecimal("25.50"), "ENTREGADO",
                false, null, null, false);
        doReturn(new ValidadorRol.TokenClaims(3, "CAJA", Long.MAX_VALUE))
                .when(validadorRol).validar("Bearer caja", "CAJA", "ADMIN");
        when(cajaComprobanteService.listarPedidosPendientesCobro()).thenReturn(List.of(pedido));

        mockMvc.perform(get("/api/caja/pedidos/pendientes-cobro")
                        .header("Authorization", "Bearer caja"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].idPedido").value(47))
                .andExpect(jsonPath("$[0].codigoTicket").value("ANG-TEST-047"))
                .andExpect(jsonPath("$[0].estadoPedido").value("ENTREGADO"))
                .andExpect(jsonPath("$[0].tipoEntrega").value("MESA"))
                .andExpect(jsonPath("$[0].referenciaEntrega").value("Mesa 4"))
                .andExpect(jsonPath("$[0].montoTotal").value(25.50));

        verify(validadorRol).validar("Bearer caja", "CAJA", "ADMIN");
    }

    @Test
    void conservaRutaAnteriorYRechazaRolesNoPermitidos() throws Exception {
        when(validadorRol.validar("Bearer cliente", "CAJA", "ADMIN"))
                .thenThrow(new ResponseStatusException(HttpStatus.FORBIDDEN));

        mockMvc.perform(get("/api/caja/pedidos/en-preparacion")
                        .header("Authorization", "Bearer cliente"))
                .andExpect(status().isForbidden());
    }
}
