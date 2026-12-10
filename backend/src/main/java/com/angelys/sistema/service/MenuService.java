package com.angelys.sistema.service;

import com.angelys.sistema.dao.InsumoDAO;
import com.angelys.sistema.dao.ProductoDAO;
import com.angelys.sistema.model.Insumo;
import com.angelys.sistema.model.Producto;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class MenuService {
    private final ProductoDAO productoDAO;
    private final InsumoDAO insumoDAO;

    public MenuService(ProductoDAO productoDAO, InsumoDAO insumoDAO) {
        this.productoDAO = productoDAO;
        this.insumoDAO = insumoDAO;
    }

    public MenuResponse obtenerMenu() {
        return new MenuResponse(productoDAO.listarDisponibles(), insumoDAO.listarActivos());
    }

    public record MenuResponse(List<Producto> productos, List<Insumo> insumos) {
    }
}
