package com.molka.paylens.api;

import com.molka.paylens.api.dto.CreatePayrollRunRequest;
import com.molka.paylens.api.dto.PayrollRunPageDto;
import com.molka.paylens.api.dto.PayslipPreviewDto;
import com.molka.paylens.api.dto.PayslipPreviewRequest;
import com.molka.paylens.persistence.dto.PayrollRunDto;
import com.molka.paylens.service.PayrollRunService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/payroll-runs")
public class PayrollRunController {

    private static final int DEFAULT_PAGE_SIZE = 20;
    private static final int MAX_PAGE_SIZE = 100;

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

    @PostMapping("/preview")
    public PayslipPreviewDto preview(@Valid @RequestBody PayslipPreviewRequest request) {
        return payrollRunService.preview(request.grossSalary());
    }

    @GetMapping
    public PayrollRunPageDto listPayrollRuns(
            @PageableDefault(size = DEFAULT_PAGE_SIZE) Pageable pageable) {
        int boundedSize = Math.max(1, Math.min(pageable.getPageSize(), MAX_PAGE_SIZE));
        Pageable boundedPageable = PageRequest.of(pageable.getPageNumber(), boundedSize);
        return payrollRunService.getPayrollRuns(boundedPageable);
    }
}
