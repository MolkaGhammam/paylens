package com.molka.paylens.seed;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.molka.paylens.payroll.PayrollRulesEngine;
import com.molka.paylens.payroll.PayslipResult;
import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.EmployeeRole;
import com.molka.paylens.persistence.entity.PayrollRun;
import com.molka.paylens.persistence.entity.Payslip;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import com.molka.paylens.persistence.repository.PayrollRunRepository;
import com.molka.paylens.persistence.repository.PayslipRepository;
import com.molka.paylens.service.PayslipCalculator;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.YearMonth;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@ActiveProfiles("dev")
@AutoConfigureMockMvc
@SpringBootTest(properties = {
        "paylens.demo-seed.enabled=true",
        "paylens.demo-seed.employee-password=employee-demo-password",
        "paylens.demo-seed.hr-password=hr-demo-password",
        "paylens.demo-seed.admin-password=admin-demo-password"
})
class DemoDataSeederIntegrationTest {

    private static final String TEST_JWT_SECRET = createTestSecret();
    private static final String AMINA = "demo.employee@example.com";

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

    @Autowired
    private PayslipCalculator calculator;

    @Autowired
    private DemoDataSeeder seeder;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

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
    void seedsAFictionalCompanyWithSixMonthsOfEngineCalculatedPay() {
        assertThat(employeeRepository.count()).isEqualTo(DemoDataSeeder.PEOPLE.size());
        assertThat(employeeRepository.findAll()).allMatch(Employee::isDemoAccount);
        assertThat(payrollRunRepository.count()).isEqualTo(DemoDataSeeder.MONTHS_OF_HISTORY);

        Employee amina = employeeRepository.findByEmail(AMINA).orElseThrow();
        assertThat(amina.getDisplayName()).isEqualTo("Amina Ben Salem");
        assertThat(amina.getRole()).isEqualTo(EmployeeRole.EMPLOYEE);
        assertThat(employeeRepository.findByEmail("demo.hr@example.com").orElseThrow().getRole())
                .isEqualTo(EmployeeRole.HR);
        assertThat(employeeRepository.findByEmail("demo.admin@example.com").orElseThrow().getRole())
                .isEqualTo(EmployeeRole.ADMIN);
        assertThat(passwordEncoder.matches("employee-demo-password", amina.getPasswordHash())).isTrue();
        assertThat(passwordEncoder.matches("hr-demo-password",
                employeeRepository.findByEmail("demo.hr@example.com").orElseThrow().getPasswordHash())).isTrue();

        List<Payslip> history = payslipRepository.findByEmployee_IdOrderByPeriodDesc(amina.getId());
        YearMonth lastMonth = YearMonth.now().minusMonths(1);
        assertThat(history).extracting(Payslip::getPeriod)
                .containsExactly(lastMonth, lastMonth.minusMonths(1), lastMonth.minusMonths(2),
                        lastMonth.minusMonths(3), lastMonth.minusMonths(4), lastMonth.minusMonths(5));
        assertThat(history.get(0).getGrossSalary()).isEqualByComparingTo("3300.00");
        assertThat(history.get(5).getGrossSalary()).isEqualByComparingTo("3000.00");

        for (Payslip payslip : history) {
            PayslipResult calculated = rulesEngine.calculate(payslip.getGrossSalary());
            assertThat(payslip.getNetPay()).isEqualByComparingTo(calculated.netPay());
            assertThat(payslip.getLines()).hasSize(calculated.lines().size());
        }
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
    void nightlyResetRemovesVisitorChangesAndRestoresTheCompany() {
        long payslips = payslipRepository.count();
        long runs = payrollRunRepository.count();
        Employee amina = employeeRepository.findByEmail(AMINA).orElseThrow();
        YearMonth thisMonth = YearMonth.now();
        PayrollRun visitorRun = payrollRunRepository.saveAndFlush(new PayrollRun(Instant.now(), thisMonth));
        payslipRepository.saveAndFlush(calculator.calculate(amina, visitorRun, new BigDecimal("99999.00")));

        seeder.reset();

        assertThat(payslipRepository.count()).isEqualTo(payslips);
        assertThat(payrollRunRepository.count()).isEqualTo(runs);
        assertThat(payslipRepository.existsByEmployee_IdAndPeriod(amina.getId(), thisMonth)).isFalse();
    }

    @Test
    void sharedDemoAccountsCannotBeChangedAndOneVisitorSigningOutKeepsOthersIn() throws Exception {
        String firstVisitor = demoToken();
        String secondVisitor = demoToken();

        mvc.perform(patch("/auth/me").header("Authorization", "Bearer " + firstVisitor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("firstName", "Changed"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("This is a shared demo account, so its details can't be changed."));
        mvc.perform(post("/auth/change-password").header("Authorization", "Bearer " + firstVisitor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("currentPassword", "employee-demo-password",
                                "newPassword", "another-long-password", "confirmPassword", "another-long-password"))))
                .andExpect(status().isForbidden());

        mvc.perform(post("/auth/logout").header("Authorization", "Bearer " + firstVisitor))
                .andExpect(status().isNoContent());
        mvc.perform(get("/auth/me").header("Authorization", "Bearer " + secondVisitor))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.demo").value(true));
    }

    private String demoToken() throws Exception {
        String login = json.writeValueAsString(Map.of("email", AMINA, "password", "employee-demo-password"));
        return json.readTree(mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content(login))
                .andReturn().getResponse().getContentAsString()).path("token").asText();
    }

    private static String createTestSecret() {
        byte[] secretBytes = new byte[32];
        new SecureRandom().nextBytes(secretBytes);
        return Base64.getEncoder().encodeToString(secretBytes);
    }
}
