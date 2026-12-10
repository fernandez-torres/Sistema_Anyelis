package com.angelys.sistema.dao;

import com.angelys.sistema.model.Producto;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ProductoDAO {
    List<Producto> listarDisponibles();
    List<Producto> listarZeroWaste();
    Optional<Producto> buscarPorId(int idProducto);
    boolean descontarStockZeroWaste(int idProducto, int cantidad);
    void configurarOfertaZeroWaste(int idProducto, BigDecimal descuentoPorcentaje, int stock);
}
