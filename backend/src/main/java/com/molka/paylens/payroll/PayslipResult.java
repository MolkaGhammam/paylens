package com.molka.paylens.payroll;

import java.math.BigDecimal;
import java.util.List;

public record PayslipResult(
        BigDecimal grossSalary,
        BigDecimal contribution,
        BigDecimal tax,
        BigDecimal netPay,
        List<PayrollLine> lines) {

    public PayslipResult {
        lines = List.copyOf(lines);
    }
}
