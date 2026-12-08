package com.molka.paylens.service;

import com.molka.paylens.api.ResourceNotFoundException;
import com.molka.paylens.api.dto.CreatePayrollRunRequest;
import com.molka.paylens.api.dto.PayrollEntryRequest;
import com.molka.paylens.api.dto.PayrollRunPageDto;
import com.molka.paylens.payroll.PayrollLine;
import com.molka.paylens.payroll.PayrollRule;
import com.molka.paylens.payroll.PayrollRulesEngine;
import com.molka.paylens.payroll.PayslipResult;
import com.molka.paylens.persistence.dto.PayrollRunDto;
import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.PayrollRun;
import com.molka.paylens.persistence.entity.Payslip;
import com.molka.paylens.persistence.entity.PayslipLine;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import com.molka.paylens.persistence.repository.PayrollRunRepository;
import com.molka.paylens.persistence.repository.PayslipRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PayrollRunService {

    private final EmployeeRepository employeeRepository;
    private final PayrollRunRepository payrollRunRepository;
    private final PayslipRepository payslipRepository;
    private final PayrollRulesEngine payrollRulesEngine;

    public PayrollRunService(
            EmployeeRepository employeeRepository,
            PayrollRunRepository payrollRunRepository,
            PayslipRepository payslipRepository,
            PayrollRulesEngine payrollRulesEngine) {
        this.employeeRepository = employeeRepository;
        this.payrollRunRepository = payrollRunRepository;
        this.payslipRepository = payslipRepository;
        this.payrollRulesEngine = payrollRulesEngine;
    }

    @Transactional
    @PreAuthorize("hasRole('HR')")
    public PayrollRunDto createPayrollRun(CreatePayrollRunRequest request) {
        PayrollRun payrollRun = payrollRunRepository.save(new PayrollRun(Instant.now()));
        for (PayrollEntryRequest entry : request.entries()) {
            Employee employee = employeeRepository.findById(entry.employeeId())
                    .orElseThrow(ResourceNotFoundException::new);
            PayslipResult result = payrollRulesEngine.calculate(entry.grossSalary());
            Payslip payslip = new Payslip(
                    employee,
                    payrollRun,
                    result.grossSalary(),
                    result.contribution(),
                    result.tax(),
                    result.netPay());
            for (PayrollLine line : result.lines()) {
                payslip.addLine(new PayslipLine(
                        line.ruleId(),
                        PayrollRule.labelFor(line.ruleId()),
                        line.amount(),
                        line.inputs()));
            }
            payslipRepository.save(payslip);
        }
        return toDto(payrollRun);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('HR')")
    public PayrollRunPageDto getPayrollRuns(Pageable pageable) {
        Page<PayrollRun> payrollRuns =
                payrollRunRepository.findAllByOrderByCreatedAtDescIdDesc(pageable);
        List<PayrollRunDto> runs = payrollRuns.getContent()
                .stream()
                .map(this::toDto)
                .toList();
        return new PayrollRunPageDto(
                runs,
                payrollRuns.getNumber(),
                payrollRuns.getSize(),
                payrollRuns.getTotalElements(),
                payrollRuns.getTotalPages());
    }

    private PayrollRunDto toDto(PayrollRun payrollRun) {
        return new PayrollRunDto(payrollRun.getId(), payrollRun.getCreatedAt());
    }
}
