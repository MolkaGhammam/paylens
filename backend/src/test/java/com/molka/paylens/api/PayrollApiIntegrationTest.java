package com.molka.paylens.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.EmployeeRole;
import com.molka.paylens.persistence.entity.PayrollRun;
import com.molka.paylens.persistence.entity.Payslip;
import com.molka.paylens.persistence.entity.PayslipLine;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import com.molka.paylens.persistence.repository.PayrollRunRepository;
import com.molka.paylens.persistence.repository.PayslipRepository;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.YearMonth;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class PayrollApiIntegrationTest {

    private static final String JWT_ISSUER = "paylens-api-test";
    private static final String TEST_JWT_SECRET = createTestSecret();
    private static final String EMPLOYEE_PASSWORD = "alice-test-password";
    private static final String OTHER_EMPLOYEE_PASSWORD = "bob-test-password";
    private static final String HR_PASSWORD = "hr-test-password";
    private static final String ADMIN_PASSWORD = "admin-test-password";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private PayrollRunRepository payrollRunRepository;

    @Autowired
    private PayslipRepository payslipRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private Employee employee;
    private Employee otherEmployee;
    private PayrollRun payrollRun;
    private Payslip employeePayslip;
    private Payslip otherEmployeePayslip;
    private String employeePasswordHash;
    private String otherEmployeePasswordHash;
    private String hrPasswordHash;
    private String adminPasswordHash;

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add("paylens.jwt.secret", () -> TEST_JWT_SECRET);
        registry.add("paylens.jwt.issuer", () -> JWT_ISSUER);
        registry.add("paylens.jwt.expiration", () -> "PT30M");
    }

    @BeforeEach
    void setUp() {
        clearData();
        employeePasswordHash = passwordEncoder.encode(EMPLOYEE_PASSWORD);
        otherEmployeePasswordHash = passwordEncoder.encode(OTHER_EMPLOYEE_PASSWORD);
        hrPasswordHash = passwordEncoder.encode(HR_PASSWORD);
        adminPasswordHash = passwordEncoder.encode(ADMIN_PASSWORD);
        employee = saveEmployee(
                "alice@example.test",
                employeePasswordHash,
                EmployeeRole.EMPLOYEE);
        otherEmployee = saveEmployee(
                "bob@example.test",
                otherEmployeePasswordHash,
                EmployeeRole.EMPLOYEE);
        saveEmployee(
                "hr-api@example.test",
                hrPasswordHash,
                EmployeeRole.HR);
        saveEmployee(
                "admin-api@example.test",
                adminPasswordHash,
                EmployeeRole.ADMIN);
        payrollRun = payrollRunRepository.saveAndFlush(
                new PayrollRun(Instant.parse("2026-03-01T00:00:00Z")));
        employeePayslip = savePayslip(employee, payrollRun);
        otherEmployeePayslip = savePayslip(otherEmployee, payrollRun);
    }

    @AfterEach
    void tearDown() {
        clearData();
    }

    @Test
    void employeeCanReadOwnPayslipButCannotDiscoverAnotherEmployeesPayslip()
            throws Exception {
        String employeeToken = loginAndReadToken(
                "alice@example.test",
                EMPLOYEE_PASSWORD);

        mockMvc.perform(get("/payslips/{id}", employeePayslip.getId())
                        .header("Authorization", bearerToken(employeeToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employeeId").value(employee.getId()));

        MvcResult anotherEmployeesPayslip = mockMvc.perform(get(
                                "/payslips/{id}",
                                otherEmployeePayslip.getId())
                        .header("Authorization", bearerToken(employeeToken)))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.code").value("not_found"))
                .andReturn();
        MvcResult nonexistentPayslip = mockMvc.perform(get(
                                "/payslips/{id}",
                                Long.MAX_VALUE)
                        .header("Authorization", bearerToken(employeeToken)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("not_found"))
                .andReturn();

        assertThat(anotherEmployeesPayslip.getResponse().getContentAsString())
                .isEqualTo(nonexistentPayslip.getResponse().getContentAsString());
    }

    @Test
    void hrCanReadAnyEmployeesPayslip() throws Exception {
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);
        String adminToken = loginAndReadToken("admin-api@example.test", ADMIN_PASSWORD);

        mockMvc.perform(get("/payslips/{id}", otherEmployeePayslip.getId())
                        .header("Authorization", bearerToken(hrToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employeeId").value(otherEmployee.getId()));
        mockMvc.perform(get("/payslips/{id}", otherEmployeePayslip.getId())
                        .header("Authorization", bearerToken(adminToken)))
                .andExpect(status().isNotFound());
    }

    @Test
    void payslipLinesCarryTheirKindAndAPlainLanguageExplanation() throws Exception {
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);

        mockMvc.perform(get("/payslips/{id}", otherEmployeePayslip.getId())
                        .header("Authorization", bearerToken(hrToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lines[0].kind").value("GROSS"))
                .andExpect(jsonPath("$.lines[1].kind").value("CONTRIBUTION"))
                .andExpect(jsonPath("$.lines[1].explanation")
                        .value("10% of your gross salary (1,000.00) is paid as a contribution."))
                .andExpect(jsonPath("$.lines[2].kind").value("TAX"))
                .andExpect(jsonPath("$.lines[3].kind").value("NET"));
    }

    @Test
    void administratorCannotReadAnotherEmployeesPayslipOrExplanation() throws Exception {
        String adminToken = loginAndReadToken("admin-api@example.test", ADMIN_PASSWORD);
        MvcResult hidden = mockMvc.perform(get("/payslips/{id}", otherEmployeePayslip.getId())
                .header("Authorization", bearerToken(adminToken))).andExpect(status().isNotFound()).andReturn();
        MvcResult missing = mockMvc.perform(get("/payslips/{id}", Long.MAX_VALUE)
                .header("Authorization", bearerToken(adminToken))).andExpect(status().isNotFound()).andReturn();
        assertThat(hidden.getResponse().getContentAsString()).isEqualTo(missing.getResponse().getContentAsString());
        mockMvc.perform(get("/payslips/{id}/explanation", otherEmployeePayslip.getId())
                .header("Authorization", bearerToken(adminToken))).andExpect(status().isNotFound());
    }

    @Test
    void currentEmployeePayslipsNeverContainAnotherEmployeesData() throws Exception {
        String employeeToken = loginAndReadToken(
                "alice@example.test",
                EMPLOYEE_PASSWORD);
        MvcResult result = mockMvc.perform(get("/payslips/me")
                        .header("Authorization", bearerToken(employeeToken)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode payslips = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(payslips.isArray()).isTrue();
        assertThat(payslips.size()).isEqualTo(1);
        assertThat(payslips.get(0).path("employeeId").asLong())
                .isEqualTo(employee.getId());
        assertThat(result.getResponse().getContentAsString())
                .doesNotContain(otherEmployee.getEmail());
    }

    @Test
    void hrCanCreatePayrollRun() throws Exception {
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);

        mockMvc.perform(post("/payroll-runs")
                        .header("Authorization", bearerToken(hrToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayrollRunRequest(employee.getId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.createdAt").isNotEmpty());
    }

    @Test
    void hrCanListPayrollRunsNewestFirst() throws Exception {
        PayrollRun olderPayrollRun = payrollRunRepository.saveAndFlush(
                new PayrollRun(Instant.parse("2026-02-01T00:00:00Z")));
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);

        MvcResult result = mockMvc.perform(get("/payroll-runs?page=0&size=20")
                        .header("Authorization", bearerToken(hrToken)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode response = objectMapper.readTree(result.getResponse().getContentAsString());
        JsonNode payrollRuns = response.path("runs");
        assertThat(payrollRuns.isArray()).isTrue();
        assertThat(payrollRuns.size()).isEqualTo(2);
        assertThat(payrollRuns.get(0).path("id").asLong()).isEqualTo(payrollRun.getId());
        assertThat(payrollRuns.get(1).path("id").asLong())
                .isEqualTo(olderPayrollRun.getId());
        assertThat(response.path("page").asInt()).isZero();
        assertThat(response.path("pageSize").asInt()).isEqualTo(20);
        assertThat(response.path("totalRuns").asLong()).isEqualTo(2);
        assertThat(response.path("totalPages").asInt()).isEqualTo(1);
    }

    @Test
    void payrollRunListUsesIdAsTieBreakerAndReturnsOnlyDtos() throws Exception {
        PayrollRun sameTimeLaterId = payrollRunRepository.saveAndFlush(
                new PayrollRun(Instant.parse("2026-03-01T00:00:00Z")));
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);

        MvcResult result = mockMvc.perform(get("/payroll-runs")
                        .header("Authorization", bearerToken(hrToken)))
                .andExpect(status().isOk())
                .andReturn();

        String responseBody = result.getResponse().getContentAsString();
        JsonNode runs = objectMapper.readTree(responseBody).path("runs");
        assertThat(runs.size()).isEqualTo(2);
        assertThat(runs.get(0).path("id").asLong()).isEqualTo(sameTimeLaterId.getId());
        assertThat(runs.get(1).path("id").asLong()).isEqualTo(payrollRun.getId());

        Set<String> fields = new java.util.HashSet<>();
        runs.get(0).fieldNames().forEachRemaining(fields::add);
        assertThat(fields).containsExactlyInAnyOrder(
                "id", "createdAt", "period", "payslipCount", "totalGross", "totalNet");
        assertThat(responseBody)
                .doesNotContain("passwordHash")
                .doesNotContain(employeePasswordHash)
                .doesNotContain(otherEmployeePasswordHash)
                .doesNotContain(hrPasswordHash)
                .doesNotContain(adminPasswordHash)
                .doesNotContain(employee.getEmail())
                .doesNotContain(otherEmployee.getEmail());
    }

    @Test
    void payrollRunListCapsRequestedPageSize() throws Exception {
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);

        mockMvc.perform(get("/payroll-runs?page=0&size=500")
                        .header("Authorization", bearerToken(hrToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pageSize").value(100));
    }

    @Test
    void onlyHrCanListPayrollRuns() throws Exception {
        String employeeToken = loginAndReadToken(
                "alice@example.test",
                EMPLOYEE_PASSWORD);
        String adminToken = loginAndReadToken("admin-api@example.test", ADMIN_PASSWORD);

        mockMvc.perform(get("/payroll-runs")
                        .header("Authorization", bearerToken(employeeToken)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("forbidden"));

        mockMvc.perform(get("/payroll-runs")
                        .header("Authorization", bearerToken(adminToken)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("forbidden"));

        mockMvc.perform(get("/payroll-runs"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("unauthorized"));
    }

    @Test
    void onlyAuthenticatedHrCanCreatePayrollRuns() throws Exception {
        String employeeToken = loginAndReadToken(
                "alice@example.test",
                EMPLOYEE_PASSWORD);
        String request = validPayrollRunRequest(employee.getId());

        mockMvc.perform(post("/payroll-runs")
                        .header("Authorization", bearerToken(employeeToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("forbidden"));

        String adminToken = loginAndReadToken("admin-api@example.test", ADMIN_PASSWORD);
        mockMvc.perform(post("/payroll-runs")
                        .header("Authorization", bearerToken(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("forbidden"));

        mockMvc.perform(post("/payroll-runs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("unauthorized"));
    }

    @Test
    void payslipLinesFollowTheReadersLanguage() throws Exception {
        String token = loginAndReadToken("alice@example.test", EMPLOYEE_PASSWORD);

        mockMvc.perform(get("/payslips/me").header("Authorization", bearerToken(token))
                        .header("Accept-Language", "fr-FR,fr;q=0.9"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].lines[0].label").value("Salaire brut"))
                .andExpect(jsonPath("$[0].lines[3].label").value("Salaire net"));
        mockMvc.perform(get("/payslips/{id}", employeePayslip.getId()).header("Authorization", bearerToken(token))
                        .header("Accept-Language", "ar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lines[1].explanation").value("يُدفع 10% من راتبك الخام (1,000.00) كمساهمة."));
        mockMvc.perform(get("/payslips/me").header("Authorization", bearerToken(token))
                        .header("Accept-Language", "de"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].lines[0].label").value("Gross salary"));
    }

    @Test
    void payslipsCarryTheirPayPeriodNewestFirst() throws Exception {
        PayrollRun april = payrollRunRepository.saveAndFlush(
                new PayrollRun(Instant.parse("2026-05-02T09:00:00Z"), YearMonth.of(2026, 4)));
        savePayslip(employee, april);
        String token = loginAndReadToken("alice@example.test", EMPLOYEE_PASSWORD);

        mockMvc.perform(get("/payslips/me").header("Authorization", bearerToken(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].period").value("2026-04"))
                .andExpect(jsonPath("$[1].period").value("2026-03"));
    }

    @Test
    void payrollRunsReportTheirPeriodAndHowManyPeopleWerePaid() throws Exception {
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);

        mockMvc.perform(get("/payroll-runs").header("Authorization", bearerToken(hrToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.runs[0].period").value("2026-03"))
                .andExpect(jsonPath("$.runs[0].payslipCount").value(2))
                .andExpect(jsonPath("$.runs[0].totalGross").value(2000.00))
                .andExpect(jsonPath("$.runs[0].totalNet").value(1700.00));
    }

    @Test
    void hrCanPreviewAPayslipWithoutSavingAnything() throws Exception {
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);
        long payslipsBefore = payslipRepository.count();

        mockMvc.perform(post("/payroll-runs/preview")
                        .header("Authorization", bearerToken(hrToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"grossSalary\": 3000.00}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contribution").value(300.00))
                .andExpect(jsonPath("$.tax").value(250.00))
                .andExpect(jsonPath("$.netPay").value(2450.00));
        assertThat(payslipRepository.count()).isEqualTo(payslipsBefore);

        String employeeToken = loginAndReadToken("alice@example.test", EMPLOYEE_PASSWORD);
        mockMvc.perform(post("/payroll-runs/preview")
                        .header("Authorization", bearerToken(employeeToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"grossSalary\": 3000.00}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void onlyAdministratorsListAccountsAndTheySeeNoSalaries() throws Exception {
        String adminToken = loginAndReadToken("admin-api@example.test", ADMIN_PASSWORD);
        String body = mockMvc.perform(get("/admin/accounts").header("Authorization", bearerToken(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAccounts").value(4))
                .andExpect(jsonPath("$.roleCounts.EMPLOYEE").value(2))
                .andExpect(jsonPath("$.roleCounts.HR").value(1))
                .andExpect(jsonPath("$.roleCounts.ADMIN").value(1))
                .andReturn().getResponse().getContentAsString();
        assertThat(body).doesNotContain("gross", "netPay", "passwordHash");

        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);
        mockMvc.perform(get("/admin/accounts").header("Authorization", bearerToken(hrToken)))
                .andExpect(status().isForbidden());
    }

    @Test
    void anEmployeeCannotBePaidTwiceForTheSameMonth() throws Exception {
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);
        employee.updatePersonalDetails("Alice", "Martin", null, "en");
        employeeRepository.saveAndFlush(employee);
        String request = objectMapper.writeValueAsString(Map.of(
                "period", "2026-03",
                "entries", List.of(Map.of("employeeId", employee.getId(), "grossSalary", "1500.00"))));
        long runsBefore = payrollRunRepository.count();

        mockMvc.perform(post("/payroll-runs")
                        .header("Authorization", bearerToken(hrToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("conflict"))
                .andExpect(jsonPath("$.message").value("Alice Martin already has a payslip for March 2026."));
        assertThat(payrollRunRepository.count()).isEqualTo(runsBefore);
    }

    @Test
    void payrollRunRejectsRepeatedEmployeesZeroSalaryAndFarFutureMonths() throws Exception {
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);
        Map<String, Object> entry = Map.of("employeeId", employee.getId(), "grossSalary", "1500.00");
        String repeated = objectMapper.writeValueAsString(Map.of("period", "2026-04", "entries", List.of(entry, entry)));
        String zero = objectMapper.writeValueAsString(Map.of("period", "2026-04",
                "entries", List.of(Map.of("employeeId", employee.getId(), "grossSalary", "0.00"))));
        String farAhead = objectMapper.writeValueAsString(Map.of("period", YearMonth.now().plusMonths(3).toString(),
                "entries", List.of(entry)));
        String noPeriod = objectMapper.writeValueAsString(Map.of("entries", List.of(entry)));

        for (String request : List.of(repeated, zero, farAhead, noPeriod)) {
            mockMvc.perform(post("/payroll-runs")
                            .header("Authorization", bearerToken(hrToken))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(request))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("invalid_request"));
        }
    }

    @Test
    void payrollRunRejectsInvalidInput() throws Exception {
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);
        String request = objectMapper.writeValueAsString(Map.of(
                "period", "2026-04",
                "entries",
                List.of(Map.of(
                        "employeeId", employee.getId(),
                        "grossSalary", "-1.00"))));

        mockMvc.perform(post("/payroll-runs")
                        .header("Authorization", bearerToken(hrToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("invalid_request"));
    }

    @Test
    void explanationIsDeterministicAndMatchesStoredLineAmountsToTheCent()
            throws Exception {
        String employeeToken = loginAndReadToken(
                "alice@example.test",
                EMPLOYEE_PASSWORD);
        String firstResponse = mockMvc.perform(get(
                                "/payslips/{id}/explanation",
                                employeePayslip.getId())
                        .header("Authorization", bearerToken(employeeToken)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String secondResponse = mockMvc.perform(get(
                                "/payslips/{id}/explanation",
                                employeePayslip.getId())
                        .header("Authorization", bearerToken(employeeToken)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        JsonNode explanationResponse = objectMapper.readTree(firstResponse);
        String explanation = explanationResponse.path("explanation").asText();
        JsonNode payslip = objectMapper.readTree(mockMvc.perform(get(
                                "/payslips/{id}",
                                employeePayslip.getId())
                        .header("Authorization", bearerToken(employeeToken)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString());

        assertThat(objectMapper.readTree(secondResponse).path("explanation").asText())
                .isEqualTo(explanation);
        assertThat(explanation).isNotBlank();

        BigDecimal taxLinesTotal = BigDecimal.ZERO.setScale(2);
        BigDecimal grossLineAmount = null;
        BigDecimal contributionLineAmount = null;
        BigDecimal netPayLineAmount = null;
        for (JsonNode line : payslip.path("lines")) {
            String ruleId = line.path("ruleId").asText();
            BigDecimal amount = line.path("amount").decimalValue().setScale(2);
            assertThat(explanation)
                    .contains("ruleId=" + ruleId)
                    .contains("label=" + line.path("label").asText())
                    .contains("amount=" + amount.toPlainString());

            JsonNode inputs = line.path("inputs");
            inputs.fields().forEachRemaining(input ->
                    assertThat(explanation).contains(
                            input.getKey() + "=" + input.getValue().decimalValue().toPlainString()));

            if (ruleId.startsWith("TAX_BRACKET_")) {
                taxLinesTotal = taxLinesTotal.add(amount);
            } else if (ruleId.equals("GROSS_SALARY_INPUT")) {
                grossLineAmount = amount;
            } else if (ruleId.equals("FLAT_CONTRIBUTION")) {
                contributionLineAmount = amount;
            } else if (ruleId.equals("NET_PAY_TOTAL")) {
                netPayLineAmount = amount;
            }
        }

        assertThat(grossLineAmount)
                .isEqualByComparingTo(payslip.path("grossSalary").decimalValue());
        assertThat(contributionLineAmount)
                .isEqualByComparingTo(payslip.path("contribution").decimalValue());
        assertThat(taxLinesTotal)
                .isEqualByComparingTo(payslip.path("tax").decimalValue());
        assertThat(netPayLineAmount)
                .isEqualByComparingTo(payslip.path("netPay").decimalValue());
    }

    @Test
    void failingPayrollRunRollsBackItsRunAndPreviouslyProcessedPayslips()
            throws Exception {
        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);
        long payrollRunCountBefore = payrollRunRepository.count();
        long payslipCountBefore = payslipRepository.count();
        long payslipLineCountBefore = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM payslip_lines",
                Long.class);
        String request = objectMapper.writeValueAsString(Map.of(
                "period", "2026-04",
                "entries",
                List.of(
                        Map.of(
                                "employeeId", employee.getId(),
                                "grossSalary", "1500.00"),
                        Map.of(
                                "employeeId", Long.MAX_VALUE,
                                "grossSalary", "2000.00"))));

        mockMvc.perform(post("/payroll-runs")
                        .header("Authorization", bearerToken(hrToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("not_found"));

        assertThat(payrollRunRepository.count()).isEqualTo(payrollRunCountBefore);
        assertThat(payslipRepository.count()).isEqualTo(payslipCountBefore);
        assertThat(jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM payslip_lines",
                Long.class))
                .isEqualTo(payslipLineCountBefore);
    }

    @Test
    void passwordHashNeverAppearsInSuccessfulApiResponses() throws Exception {
        String employeeLogin = performLogin(
                "alice@example.test",
                EMPLOYEE_PASSWORD);
        assertPasswordHashIsAbsent(employeeLogin);
        String employeeToken = objectMapper.readTree(employeeLogin)
                .path("token")
                .asText();

        assertPasswordHashIsAbsent(mockMvc.perform(get("/payslips/me")
                        .header("Authorization", bearerToken(employeeToken)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString());
        assertPasswordHashIsAbsent(mockMvc.perform(get(
                                "/payslips/{id}",
                                employeePayslip.getId())
                        .header("Authorization", bearerToken(employeeToken)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString());
        assertPasswordHashIsAbsent(mockMvc.perform(get(
                                "/payslips/{id}/explanation",
                                employeePayslip.getId())
                        .header("Authorization", bearerToken(employeeToken)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString());

        String hrToken = loginAndReadToken("hr-api@example.test", HR_PASSWORD);
        assertPasswordHashIsAbsent(mockMvc.perform(post("/payroll-runs")
                        .header("Authorization", bearerToken(hrToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayrollRunRequest(employee.getId())))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString());
    }

    private void clearData() {
        payslipRepository.deleteAll();
        payrollRunRepository.deleteAll();
        employeeRepository.deleteAll();
    }

    private Employee saveEmployee(
            String email,
            String passwordHash,
            EmployeeRole role) {
        return employeeRepository.saveAndFlush(new Employee(email, passwordHash, role));
    }

    private Payslip savePayslip(Employee owner, PayrollRun run) {
        BigDecimal gross = new BigDecimal("1000.00");
        BigDecimal contribution = new BigDecimal("100.00");
        BigDecimal tax = new BigDecimal("50.00");
        BigDecimal netPay = new BigDecimal("850.00");
        Payslip payslip = new Payslip(owner, run, gross, contribution, tax, netPay);
        payslip.addLine(new PayslipLine(
                "GROSS_SALARY_INPUT",
                "Gross salary",
                gross,
                Map.of("grossSalary", gross)));
        payslip.addLine(new PayslipLine(
                "FLAT_CONTRIBUTION",
                "Flat contribution",
                contribution,
                Map.of(
                        "grossSalary", gross,
                        "rate", new BigDecimal("0.10"))));
        payslip.addLine(new PayslipLine(
                "TAX_BRACKET_1",
                "Tax bracket 1",
                tax,
                Map.of(
                        "grossSalary", gross,
                        "lowerBound", BigDecimal.ZERO,
                        "taxableAmount", new BigDecimal("500.00"),
                        "rate", new BigDecimal("0.10"))));
        payslip.addLine(new PayslipLine(
                "NET_PAY_TOTAL",
                "Net pay",
                netPay,
                Map.of(
                        "grossSalary", gross,
                        "contribution", contribution,
                        "tax", tax)));
        return payslipRepository.saveAndFlush(payslip);
    }

    private String loginAndReadToken(String email, String password) throws Exception {
        return objectMapper.readTree(performLogin(email, password))
                .path("token")
                .asText();
    }

    private String performLogin(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        String responseBody = result.getResponse().getContentAsString();
        assertPasswordHashIsAbsent(responseBody);
        return responseBody;
    }

    private void assertPasswordHashIsAbsent(String responseBody) {
        assertThat(responseBody)
                .doesNotContain(employeePasswordHash)
                .doesNotContain(otherEmployeePasswordHash)
                .doesNotContain(hrPasswordHash)
                .doesNotContain(adminPasswordHash)
                .doesNotContain("passwordHash");
    }

    private String validPayrollRunRequest(Long employeeId) throws Exception {
        return objectMapper.writeValueAsString(Map.of(
                "period", "2026-04",
                "entries",
                List.of(Map.of(
                        "employeeId", employeeId,
                        "grossSalary", "1500.00"))));
    }

    private String bearerToken(String token) {
        return "Bearer " + token;
    }

    private static String createTestSecret() {
        byte[] secretBytes = new byte[32];
        new SecureRandom().nextBytes(secretBytes);
        return Base64.getEncoder().encodeToString(secretBytes);
    }
}
