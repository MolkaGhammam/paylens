package com.molka.paylens.api.dto;

import com.molka.paylens.persistence.dto.PayrollRunDto;
import java.util.List;

public record PayrollRunPageDto(
        List<PayrollRunDto> runs,
        int page,
        int pageSize,
        long totalRuns,
        int totalPages) {

    public PayrollRunPageDto {
        runs = List.copyOf(runs);
    }
}
