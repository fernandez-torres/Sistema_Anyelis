package com.angelys.sistema.dao;

import com.angelys.sistema.model.Insumo;
import java.util.List;
import java.util.Optional;

public interface InsumoDAO {
    List<Insumo> listarActivos();
    Optional<Insumo> buscarPorId(int idInsumo);
    boolean existeInsumoGratuitoPorNombre(String texto);
}
