package com.molka.paylens.payroll;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

public record PayrollRulesConfig(
        BigDecimal contributionRate,
        List<TaxBracket> taxBrackets) {

    public PayrollRulesConfig {
        Objects.requireNonNull(contributionRate, "contributionRate must not be null");
        if (taxBrackets == null || taxBrackets.isEmpty()) {
            throw new IllegalArgumentException("At least one tax bracket is required");
        }
        taxBrackets = List.copyOf(taxBrackets);
        for (int index = 0; index < taxBrackets.size() - 1; index++) {
            if (taxBrackets.get(index).upperBound() == null) {
                throw new IllegalArgumentException(
                        "Only the last tax bracket may have a null upper bound");
            }
        }
    }
}
