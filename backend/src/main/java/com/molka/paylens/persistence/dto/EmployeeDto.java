package com.molka.paylens.persistence.dto;

import com.molka.paylens.persistence.entity.EmployeeRole;

public record EmployeeDto(
        Long id,
        String email,
        EmployeeRole role) {
}
