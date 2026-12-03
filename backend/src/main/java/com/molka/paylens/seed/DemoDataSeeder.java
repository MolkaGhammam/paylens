package com.molka.paylens.seed;

import com.molka.paylens.payroll.PayrollRulesEngine;
import com.molka.paylens.payroll.PayslipResult;
import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.EmployeeRole;
import com.molka.paylens.persistence.entity.PayrollRun;
import com.molka.paylens.persistence.entity.Payslip;
import com.molka.paylens.persistence.entity.PayslipLine;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import com.molka.paylens.persistence.repository.PayrollRunRepository;
import com.molka.paylens.persistence.repository.PayslipRepository;
import java.math.BigDecimal;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("dev")
@ConditionalOnProperty(name = "paylens.demo-seed.enabled", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {
    private final EmployeeRepository employees;
    private final PayrollRunRepository runs;
    private final PayslipRepository payslips;
    private final PayrollRulesEngine engine;
    private final PasswordEncoder encoder;
    private final String employeePassword;
    private final String hrPassword;
    private final String adminPassword;

    public DemoDataSeeder(EmployeeRepository employees, PayrollRunRepository runs,
            PayslipRepository payslips, PayrollRulesEngine engine, PasswordEncoder encoder,
            @Value("${paylens.demo-seed.employee-password}") String employeePassword,
            @Value("${paylens.demo-seed.hr-password}") String hrPassword,
            @Value("${paylens.demo-seed.admin-password}") String adminPassword) {
        if (employeePassword.isBlank() || hrPassword.isBlank() || adminPassword.isBlank()) {
            throw new IllegalArgumentException("Demo passwords must be configured");
        }
        this.employees = employees;
        this.runs = runs;
        this.payslips = payslips;
        this.engine = engine;
        this.encoder = encoder;
        this.employeePassword = employeePassword;
        this.hrPassword = hrPassword;
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Employee employee = employee("demo.employee@example.com", "Amina Ben Salem", EmployeeRole.EMPLOYEE, employeePassword);
        employee("demo.hr@example.com", "Ines Mansouri", EmployeeRole.HR, hrPassword);
        employee("demo.admin@example.com", "Nour Trabelsi", EmployeeRole.ADMIN, adminPassword);
        if (!payslips.findByEmployeeId(employee.getId()).isEmpty()) {
            return;
        }
        PayslipResult result = engine.calculate(new BigDecimal("3000.00"));
        PayrollRun run = runs.save(new PayrollRun(Instant.now()));
        Payslip payslip = new Payslip(employee, run, result.grossSalary(),
                result.contribution(), result.tax(), result.netPay());
        result.lines().forEach(line -> payslip.addLine(new PayslipLine(
                line.ruleId(), labelFor(line.ruleId()), line.amount(), line.inputs())));
        payslips.save(payslip);
    }

    private Employee employee(String email, String name, EmployeeRole role, String password) {
        Employee employee = employees.findByEmail(email)
                .orElseGet(() -> employees.save(new Employee(email, encoder.encode(password), role)));
        if (employee.getDisplayName() == null) {
            employee.updateProfile(name, employee.getEmail());
        }
        return employee;
    }

    private String labelFor(String ruleId) {
        if (ruleId.equals("GROSS_SALARY_INPUT")) return "Gross salary";
        if (ruleId.equals("FLAT_CONTRIBUTION")) return "Flat contribution";
        if (ruleId.startsWith("TAX_BRACKET_")) return "Tax bracket " + ruleId.substring("TAX_BRACKET_".length());
        if (ruleId.equals("NET_PAY_TOTAL")) return "Net pay";
        throw new IllegalArgumentException("Unrecognized payroll rule: " + ruleId);
    }
}
