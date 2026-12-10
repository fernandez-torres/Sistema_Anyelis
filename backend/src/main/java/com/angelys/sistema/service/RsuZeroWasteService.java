package com.angelys.sistema.service;

import com.angelys.sistema.dao.ProductoDAO;
import com.angelys.sistema.dto.OfertaZeroWasteRequest;
import com.angelys.sistema.model.Producto;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RsuZeroWasteService {
    private final ProductoDAO productoDAO;

    public RsuZeroWasteService(ProductoDAO productoDAO) {
        this.productoDAO = productoDAO;
    }

    public List<Producto> listarOfertas() {
        return productoDAO.listarZeroWaste();
    }

    public Producto configurarOferta(int idProducto, OfertaZeroWasteRequest request) {
        if (request.descuentoPorcentaje() == null || request.stockZeroWaste() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La oferta requiere descuento y stock mayor que cero");
        }
        productoDAO.buscarPorId(idProducto)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado"));
        productoDAO.configurarOfertaZeroWaste(idProducto, request.descuentoPorcentaje(), request.stockZeroWaste());
        return productoDAO.buscarPorId(idProducto).orElseThrow();
    }
}
