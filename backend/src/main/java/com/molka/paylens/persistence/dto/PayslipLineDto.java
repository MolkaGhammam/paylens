package com.molka.paylens.persistence.dto;

import com.molka.paylens.payroll.PayrollLineKind;
import java.math.BigDecimal;
import java.util.Map;

public record PayslipLineDto(
        String ruleId,
        String label,
        BigDecimal amount,
        Map<String, BigDecimal> inputs,
        PayrollLineKind kind,
        String explanation) {

    public PayslipLineDto {
        inputs = Map.copyOf(inputs);
    }
}
