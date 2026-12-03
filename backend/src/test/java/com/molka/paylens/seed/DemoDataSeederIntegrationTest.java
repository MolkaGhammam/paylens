package com.molka.paylens.seed;

import static org.assertj.core.api.Assertions.assertThat;

import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.Payslip;
import com.molka.paylens.payroll.PayrollRulesEngine;
import com.molka.paylens.payroll.PayslipResult;
import java.math.BigDecimal;
import org.springframework.transaction.annotation.Transactional;
import com.molka.paylens.persistence.entity.EmployeeRole;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import com.molka.paylens.persistence.repository.PayrollRunRepository;
import com.molka.paylens.persistence.repository.PayslipRepository;
import java.security.SecureRandom;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.context.ApplicationContext;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@ActiveProfiles("dev")
@SpringBootTest(properties = {
        "paylens.demo-seed.enabled=true",
        "paylens.demo-seed.employee-password=employee-demo-password",
        "paylens.demo-seed.hr-password=hr-demo-password",
        "paylens.demo-seed.admin-password=admin-demo-password"
})
class DemoDataSeederIntegrationTest {

    private static final String TEST_JWT_SECRET = createTestSecret();

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private PayrollRunRepository payrollRunRepository;

    @Autowired
    private PayslipRepository payslipRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ApplicationContext context;

    @Autowired
    private PayrollRulesEngine rulesEngine;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add(
                "spring.datasource.url",
                () -> "jdbc:h2:mem:paylens-demo-seed;MODE=PostgreSQL;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE");
        registry.add("paylens.jwt.secret", () -> TEST_JWT_SECRET);
        registry.add("paylens.jwt.issuer", () -> "paylens-demo-seed-test");
    }

    @Test
    @Transactional
    void seedsFictionalRolesAndOneEngineCalculatedPayslip() {
        assertThat(employeeRepository.findByEmail("demo.employee@example.com")).isPresent();
        assertThat(employeeRepository.findByEmail("demo.hr@example.com")).isPresent();
        assertThat(employeeRepository.findByEmail("demo.admin@example.com")).isPresent();

        Employee employee = employeeRepository.findByEmail("demo.employee@example.com")
                .orElseThrow();
        Employee hr = employeeRepository.findByEmail("demo.hr@example.com")
                .orElseThrow();
        Employee admin = employeeRepository.findByEmail("demo.admin@example.com")
                .orElseThrow();

        assertThat(employee.getDisplayName()).isEqualTo("Amina Ben Salem");
        assertThat(employee.getRole()).isEqualTo(EmployeeRole.EMPLOYEE);
        assertThat(hr.getRole()).isEqualTo(EmployeeRole.HR);
        assertThat(admin.getRole()).isEqualTo(EmployeeRole.ADMIN);
        assertThat(passwordEncoder.matches(
                "employee-demo-password",
                employee.getPasswordHash())).isTrue();
        assertThat(passwordEncoder.matches(
                "hr-demo-password",
                hr.getPasswordHash())).isTrue();
        assertThat(passwordEncoder.matches(
                "admin-demo-password",
                admin.getPasswordHash())).isTrue();
        assertThat(employee.getPasswordHash()).isNotEqualTo("employee-demo-password");
        assertThat(payrollRunRepository.count()).isEqualTo(1);
        assertThat(payslipRepository.findByEmployeeId(employee.getId())).hasSize(1);
        Payslip payslip = payslipRepository.findByEmployeeId(employee.getId()).get(0);
        PayslipResult calculated = rulesEngine.calculate(payslip.getGrossSalary());
        assertThat(payslip.getContribution()).isEqualByComparingTo(calculated.contribution());
        assertThat(payslip.getTax()).isEqualByComparingTo(calculated.tax());
        assertThat(payslip.getNetPay()).isEqualByComparingTo(calculated.netPay());
        assertThat(payslip.getLines()).hasSize(calculated.lines().size());
    }

    @Test
    void runningSeederAgainDoesNotDuplicateData() throws Exception {
        long employees = employeeRepository.count();
        long runs = payrollRunRepository.count();
        long payslips = payslipRepository.count();
        ((ApplicationRunner) context.getBean("demoDataSeeder"))
                .run(new DefaultApplicationArguments(new String[0]));
        assertThat(employeeRepository.count()).isEqualTo(employees);
        assertThat(payrollRunRepository.count()).isEqualTo(runs);
        assertThat(payslipRepository.count()).isEqualTo(payslips);
    }

    @Test
    @Transactional
    void rerunPreservesAnExistingProfileName() throws Exception {
        Employee employee = employeeRepository.findByEmail("demo.employee@example.com").orElseThrow();
        employee.updateProfile("Fictional Edited Name", employee.getEmail());
        employeeRepository.saveAndFlush(employee);
        ((ApplicationRunner) context.getBean("demoDataSeeder"))
                .run(new DefaultApplicationArguments(new String[0]));
        assertThat(employeeRepository.findByEmail(employee.getEmail()).orElseThrow().getDisplayName())
                .isEqualTo("Fictional Edited Name");
    }

    private static String createTestSecret() {
        byte[] secretBytes = new byte[32];
        new SecureRandom().nextBytes(secretBytes);
        return Base64.getEncoder().encodeToString(secretBytes);
    }
}
