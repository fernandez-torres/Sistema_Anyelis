package com.angelys.sistema.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;

public record OfertaZeroWasteRequest(
        @DecimalMin("0.01") @DecimalMax("100.00") BigDecimal descuentoPorcentaje,
        @Positive int stockZeroWaste) {
}
