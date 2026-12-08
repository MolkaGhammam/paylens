package com.molka.paylens.persistence.dto;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;

public record PayslipDto(
        Long id,
        Long employeeId,
        Long payrollRunId,
        YearMonth period,
        BigDecimal grossSalary,
        BigDecimal contribution,
        BigDecimal tax,
        BigDecimal netPay,
        List<PayslipLineDto> lines) {

    public PayslipDto {
        lines = List.copyOf(lines);
    }
}
