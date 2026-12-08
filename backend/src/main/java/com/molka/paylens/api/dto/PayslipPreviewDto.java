package com.molka.paylens.api.dto;

import java.math.BigDecimal;

public record PayslipPreviewDto(BigDecimal grossSalary, BigDecimal contribution, BigDecimal tax, BigDecimal netPay) {
}
