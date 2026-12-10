package com.angelys.sistema.service;

import com.angelys.sistema.dao.DetallePedidoDAO;
import com.angelys.sistema.dao.InsumoDAO;
import com.angelys.sistema.dao.PedidoDAO;
import com.angelys.sistema.dao.ProductoDAO;
import com.angelys.sistema.dto.PedidoRequest;
import com.angelys.sistema.dto.PedidoResponse;
import com.angelys.sistema.model.Insumo;
import com.angelys.sistema.model.Pedido;
import com.angelys.sistema.model.Producto;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PedidoService {
    private static final String[] PASOS_ORDENADOS = {"BASE", "PROTEINA", "SALSA", "TOPPING"};
    private static final Set<String> TIPOS_ENTREGA = Set.of("DELIVERY", "PARA_LLEVAR", "MESA");

    private final PedidoDAO pedidoDAO;
    private final DetallePedidoDAO detallePedidoDAO;
    private final ProductoDAO productoDAO;
    private final InsumoDAO insumoDAO;
    private final ObjectMapper objectMapper;
    private final int horaInicioOferta;
    private final int horaFinOferta;

    public PedidoService(
            PedidoDAO pedidoDAO,
            DetallePedidoDAO detallePedidoDAO,
            ProductoDAO productoDAO,
            InsumoDAO insumoDAO,
            ObjectMapper objectMapper,
            @Value("${angelys.zero-waste.start-hour:20}") int horaInicioOferta,
            @Value("${angelys.zero-waste.end-hour:23}") int horaFinOferta) {
        this.pedidoDAO = pedidoDAO;
        this.detallePedidoDAO = detallePedidoDAO;
        this.productoDAO = productoDAO;
        this.insumoDAO = insumoDAO;
        this.objectMapper = objectMapper;
        if (horaInicioOferta < 0 || horaInicioOferta > 23 || horaFinOferta < 0 || horaFinOferta > 23) {
            throw new IllegalArgumentException("Las horas de la oferta Zero Waste deben estar entre 0 y 23");
        }
        this.horaInicioOferta = horaInicioOferta;
        this.horaFinOferta = horaFinOferta;
    }

    @Transactional
    public PedidoResponse crear(int idUsuario, PedidoRequest request) {
        String tipoEntrega = request.tipoEntrega().trim().toUpperCase(Locale.ROOT);
        if (!TIPOS_ENTREGA.contains(tipoEntrega)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tipo de entrega inválido");
        }
        if (request.lineas().size() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El pedido excede el máximo de 50 líneas");
        }

        BigDecimal montoTotal = BigDecimal.ZERO;
        for (PedidoRequest.Linea linea : request.lineas()) {
            montoTotal = montoTotal.add(calcularSubtotal(linea));
        }
        montoTotal = montoTotal.setScale(2, RoundingMode.HALF_UP);

        String ticket = "ANG-" + java.time.LocalDate.now(ZoneId.of("America/Lima"))
                .format(DateTimeFormatter.BASIC_ISO_DATE) + "-" + UUID.randomUUID().toString().substring(0, 8)
                .toUpperCase(Locale.ROOT);
        Pedido pedido = pedidoDAO.crear(ticket, idUsuario, tipoEntrega, request.referenciaEntrega(),
                montoTotal, request.sinPlasticos() == null || request.sinPlasticos());

        for (PedidoRequest.Linea linea : request.lineas()) {
            Producto producto = productoDAO.buscarPorId(linea.idProducto())
                    .filter(Producto::disponible)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Producto inexistente o no disponible: " + linea.idProducto()));
            if (producto.esZeroWaste() && !ofertaActivaAhora()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Las ofertas Zero Waste solo están disponibles en horario nocturno");
            }
            if (producto.esZeroWaste() && !productoDAO.descontarStockZeroWaste(producto.idProducto(), linea.cantidad())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Stock Zero Waste insuficiente");
            }
            BigDecimal subtotal = calcularSubtotal(linea);
            detallePedidoDAO.crear(pedido.idPedido(), producto.idProducto(), linea.cantidad(), subtotal,
                    serializarPasos(linea));
        }
        return obtenerRespuesta(pedido.idPedido());
    }

    public PedidoResponse obtenerRespuesta(int idPedido) {
        Pedido pedido = pedidoDAO.buscarPorId(idPedido)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));
        return new PedidoResponse(pedido, detallePedidoDAO.listarPorPedido(idPedido));
    }

    public java.util.List<Pedido> listarPorUsuario(int idUsuario) {
        return pedidoDAO.listarPorUsuario(idUsuario);
    }

    private BigDecimal calcularSubtotal(PedidoRequest.Linea linea) {
        Producto producto = productoDAO.buscarPorId(linea.idProducto())
                .filter(Producto::disponible)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Producto inexistente o no disponible: " + linea.idProducto()));
        BigDecimal precioUnitario = producto.precio();
        if (producto.esZeroWaste()) {
            precioUnitario = precioUnitario.multiply(BigDecimal.ONE.subtract(
                    producto.descuentoPorcentaje().movePointLeft(2)));
        }
        BigDecimal adicionalPorUnidad = validarPasos(linea);
        return precioUnitario.add(adicionalPorUnidad).multiply(BigDecimal.valueOf(linea.cantidad()))
                .setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal validarPasos(PedidoRequest.Linea linea) {
        if (linea.pasos() == null || linea.pasos().isEmpty()) {
            return BigDecimal.ZERO;
        }
        int ultimoPaso = -1;
        Set<Integer> idsElegidos = new HashSet<>();
        BigDecimal adicionales = BigDecimal.ZERO;
        for (PedidoRequest.Paso paso : linea.pasos()) {
            String categoria = paso.categoriaPaso().trim().toUpperCase(Locale.ROOT);
            int indice = java.util.Arrays.asList(PASOS_ORDENADOS).indexOf(categoria);
            if (indice < 0 || indice <= ultimoPaso) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Los pasos deben enviarse una sola vez y en orden BASE, PROTEINA, SALSA, TOPPING");
            }
            ultimoPaso = indice;
            if (paso.idInsumos().size() > 20) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Máximo 20 insumos por paso");
            }
            if (paso.textoLibre() != null && !paso.textoLibre().isBlank()
                    && insumoDAO.existeInsumoGratuitoPorNombre(paso.textoLibre())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Los insumos gratuitos deben seleccionarse por identificador, no por texto libre");
            }
            for (Integer idInsumo : paso.idInsumos()) {
                if (!idsElegidos.add(idInsumo)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No repita insumos en la personalización");
                }
                Insumo insumo = insumoDAO.buscarPorId(idInsumo)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.BAD_REQUEST, "Insumo inexistente o inactivo: " + idInsumo));
                if (!insumo.categoriaPaso().equals(categoria)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "El insumo " + insumo.nombre() + " no pertenece al paso " + categoria);
                }
                if (!insumo.esGratuito()) {
                    adicionales = adicionales.add(insumo.precioAdicional());
                }
            }
        }
        return adicionales;
    }

    private String serializarPasos(PedidoRequest.Linea linea) {
        try {
            return linea.pasos() == null || linea.pasos().isEmpty()
                    ? "{}" : objectMapper.writeValueAsString(Map.of("pasos", linea.pasos()));
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("No se pudo serializar la personalización del pedido", exception);
        }
    }

    private boolean ofertaActivaAhora() {
        int hora = LocalTime.now(ZoneId.of("America/Lima")).getHour();
        if (horaInicioOferta <= horaFinOferta) {
            return hora >= horaInicioOferta && hora <= horaFinOferta;
        }
        return hora >= horaInicioOferta || hora <= horaFinOferta;
    }
}
