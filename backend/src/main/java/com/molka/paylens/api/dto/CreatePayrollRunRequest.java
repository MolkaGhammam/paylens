package com.molka.paylens.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.time.YearMonth;
import java.util.List;

public record CreatePayrollRunRequest(
        @NotNull YearMonth period,
        @NotEmpty List<@NotNull @Valid PayrollEntryRequest> entries) {
}
