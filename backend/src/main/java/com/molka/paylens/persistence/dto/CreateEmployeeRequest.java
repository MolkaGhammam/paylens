package com.molka.paylens.persistence.dto;

import com.molka.paylens.persistence.entity.EmployeeRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateEmployeeRequest(
        @NotBlank @Email String email,
        @NotBlank String password,
        @NotNull EmployeeRole role) {
}
