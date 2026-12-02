package com.molka.paylens.persistence.dto;

import java.time.Instant;

public record PayrollRunDto(
        Long id,
        Instant createdAt) {
}
