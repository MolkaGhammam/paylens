package com.molka.paylens.service;

import com.molka.paylens.api.ResourceNotFoundException;
import com.molka.paylens.api.dto.CreatePayrollRunRequest;
import com.molka.paylens.api.dto.PayrollEntryRequest;
import com.molka.paylens.api.dto.PayrollRunPageDto;
import com.molka.paylens.api.dto.PayslipPreviewDto;
import com.molka.paylens.payroll.PayrollRulesEngine;
import com.molka.paylens.payroll.PayslipResult;
import com.molka.paylens.persistence.dto.PayrollRunDto;
import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.PayrollRun;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import com.molka.paylens.persistence.repository.PayrollRunRepository;
import com.molka.paylens.persistence.repository.PayslipRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PayrollRunService {

    private static final DateTimeFormatter MONTH = DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH);

    private final EmployeeRepository employeeRepository;
    private final PayrollRunRepository payrollRunRepository;
    private final PayslipRepository payslipRepository;
    private final PayslipCalculator calculator;
    private final PayrollRulesEngine engine;
    private final Clock clock;

    public PayrollRunService(
            EmployeeRepository employeeRepository,
            PayrollRunRepository payrollRunRepository,
            PayslipRepository payslipRepository,
            PayslipCalculator calculator,
            PayrollRulesEngine engine,
            Clock clock) {
        this.employeeRepository = employeeRepository;
        this.payrollRunRepository = payrollRunRepository;
        this.payslipRepository = payslipRepository;
        this.calculator = calculator;
        this.engine = engine;
        this.clock = clock;
    }

    @Transactional
    @PreAuthorize("hasRole('HR')")
    public PayrollRunDto createPayrollRun(CreatePayrollRunRequest request) {
        YearMonth period = request.period();
        if (period.isAfter(YearMonth.now(clock).plusMonths(1))) {
            throw badRequest("Payroll can be run at most one month ahead.");
        }
        rejectRepeatedEmployees(request.entries());

        PayrollRun payrollRun = payrollRunRepository.save(new PayrollRun(clock.instant(), period));
        for (PayrollEntryRequest entry : request.entries()) {
            Employee employee = employeeRepository.findById(entry.employeeId())
                    .orElseThrow(ResourceNotFoundException::new);
            if (payslipRepository.existsByEmployee_IdAndPeriod(employee.getId(), period)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        nameOf(employee) + " already has a payslip for " + period.format(MONTH) + ".");
            }
            payslipRepository.save(calculator.calculate(employee, payrollRun, entry.grossSalary()));
        }
        payslipRepository.flush();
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

    private static void rejectRepeatedEmployees(List<PayrollEntryRequest> entries) {
        Set<Long> seen = new HashSet<>();
        for (PayrollEntryRequest entry : entries) {
            if (!seen.add(entry.employeeId())) {
                throw badRequest("Each employee can appear only once in a payroll run.");
            }
        }
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static String nameOf(Employee employee) {
        return employee.getDisplayName() != null ? employee.getDisplayName() : employee.getEmail();
    }

    @PreAuthorize("hasRole('HR')")
    public PayslipPreviewDto preview(BigDecimal grossSalary) {
        PayslipResult result = engine.calculate(grossSalary);
        return new PayslipPreviewDto(result.grossSalary(), result.contribution(), result.tax(), result.netPay());
    }

    private PayrollRunDto toDto(PayrollRun payrollRun) {
        PayslipRepository.RunTotals totals = payslipRepository.totalsForRun(payrollRun.getId());
        return new PayrollRunDto(
                payrollRun.getId(),
                payrollRun.getCreatedAt(),
                payrollRun.getPeriod(),
                totals.getPayslips(),
                totals.getGross() == null ? BigDecimal.ZERO : totals.getGross(),
                totals.getNet() == null ? BigDecimal.ZERO : totals.getNet());
    }
}
