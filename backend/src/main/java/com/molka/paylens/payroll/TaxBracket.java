package com.molka.paylens.payroll;

import java.math.BigDecimal;

public record TaxBracket(
        BigDecimal lowerBound,
        BigDecimal upperBound,
        BigDecimal rate) {
}
