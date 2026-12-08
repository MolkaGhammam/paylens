package com.molka.paylens.persistence.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.YearMonth;

public record PayrollRunDto(
        Long id,
        Instant createdAt,
        YearMonth period,
        long payslipCount,
        BigDecimal totalGross,
        BigDecimal totalNet) {
}
