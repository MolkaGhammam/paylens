package com.molka.paylens.api;

import com.molka.paylens.api.dto.CreatePayrollRunRequest;
import com.molka.paylens.persistence.dto.PayrollRunDto;
import com.molka.paylens.service.PayrollRunService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/payroll-runs")
public class PayrollRunController {

    private final PayrollRunService payrollRunService;

    public PayrollRunController(PayrollRunService payrollRunService) {
        this.payrollRunService = payrollRunService;
    }

    @PostMapping
    public ResponseEntity<PayrollRunDto> createPayrollRun(
            @Valid @RequestBody CreatePayrollRunRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(payrollRunService.createPayrollRun(request));
    }
}
