package com.molka.paylens.payroll;

import java.math.BigDecimal;
import java.util.Map;

public record PayrollLine(
        String ruleId,
        BigDecimal amount,
        Map<String, BigDecimal> inputs) {

    public PayrollLine {
        inputs = Map.copyOf(inputs);
    }
}
