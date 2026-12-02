package com.molka.paylens.persistence.dto;

import java.math.BigDecimal;
import java.util.Map;

public record PayslipLineDto(
        String ruleId,
        String label,
        BigDecimal amount,
        Map<String, BigDecimal> inputs) {

    public PayslipLineDto {
        inputs = Map.copyOf(inputs);
    }
}
