package com.molka.paylens.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.EmployeeRole;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import com.molka.paylens.persistence.repository.PayrollRunRepository;
import com.molka.paylens.persistence.repository.PayslipRepository;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class AccountSecurityIntegrationTest {
    private static final String PASSWORD = UUID.randomUUID().toString();
    private static final String NEW_PASSWORD = UUID.randomUUID().toString();
    private static final String EMAIL = "fictional.employee@example.com";
    private static final String SECRET = createSecret();
    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper json;
    @Autowired private EmployeeRepository employees;
    @Autowired private PasswordEncoder encoder;
    @Autowired private PayrollRunRepository runs;
    @Autowired private PayslipRepository payslips;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("paylens.jwt.secret", () -> SECRET);
    }

    @BeforeEach
    void setup() {
        employees.deleteAll();
        employees.saveAndFlush(new Employee(EMAIL, encoder.encode(PASSWORD), EmployeeRole.EMPLOYEE));
    }

    @AfterEach
    void cleanup() { employees.deleteAll(); }

    @Test
    void currentUserRequiresAuthenticationAndNeverReturnsPasswordHash() throws Exception {
        mvc.perform(get("/auth/me")).andExpect(status().isUnauthorized());
        String response = mvc.perform(get("/auth/me").header("Authorization", "Bearer " + login(PASSWORD)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(json.readTree(response).path("email").asText()).isEqualTo(EMAIL);
        assertThat(json.readTree(response).path("role").asText()).isEqualTo("EMPLOYEE");
        assertThat(response).doesNotContain("password", employees.findByEmail(EMAIL).orElseThrow().getPasswordHash());
    }

    @Test
    void profileUpdatesOnlyAllowlistedFieldsAndIgnoresPrivilegeEscalation() throws Exception {
        String token = login(PASSWORD);
        String response = mvc.perform(patch("/auth/me").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("firstName", "Fictional", "lastName", "User", "phone", "+216 20 123 456", "preferredLanguage", "fr", "email", "attacker@example.com", "role", "HR", "salary", "999999", "id", 999999, "active", false))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(json.readTree(response).path("firstName").asText()).isEqualTo("Fictional");
        assertThat(json.readTree(response).path("lastName").asText()).isEqualTo("User");
        assertThat(json.readTree(response).path("phone").asText()).isEqualTo("+216 20 123 456");
        assertThat(json.readTree(response).path("preferredLanguage").asText()).isEqualTo("fr");
        assertThat(json.readTree(response).path("email").asText()).isEqualTo(EMAIL);
        assertThat(json.readTree(response).path("role").asText()).isEqualTo("EMPLOYEE");
        assertThat(employees.findByEmail(EMAIL)).isPresent();
    }

    @Test
    void profileRejectsInvalidInputsAndUnauthenticatedUpdates() throws Exception {
        String token = login(PASSWORD);
        String invalid = json.writeValueAsString(Map.of("firstName", "", "lastName", "User", "phone", "bad!", "preferredLanguage", "xx"));
        mvc.perform(patch("/auth/me").contentType(MediaType.APPLICATION_JSON).content(invalid))
                .andExpect(status().isUnauthorized());
        mvc.perform(patch("/auth/me").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(invalid)).andExpect(status().isBadRequest());
        for (Map<String, String> invalidField : java.util.List.of(
                Map.of("firstName", "   "), Map.of("phone", "+--"), Map.of("preferredLanguage", "xx"))) {
            mvc.perform(patch("/auth/me").header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json.writeValueAsString(invalidField))).andExpect(status().isBadRequest());
        }
        assertThat(employees.findByEmail(EMAIL).orElseThrow().getRole()).isEqualTo(EmployeeRole.EMPLOYEE);
    }

    @Test
    void optionalPhoneCanBeCleared() throws Exception {
        Employee employee = employees.findByEmail(EMAIL).orElseThrow();
        employee.updatePersonalDetails(null, null, "+216 20 123 456", "en");
        employees.saveAndFlush(employee);
        String response = mvc.perform(patch("/auth/me").header("Authorization", "Bearer " + login(PASSWORD))
                .contentType(MediaType.APPLICATION_JSON).content("{\"phone\":null}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(json.readTree(response).path("phone").isNull()).isTrue();
    }

    @Test
    void languageOnlyUpdatePreservesLegacyDisplayNameAndExistingPhone() throws Exception {
        Employee employee = employees.findByEmail(EMAIL).orElseThrow();
        employee.updateProfile("Legacy Display Name", EMAIL);
        employee.updatePersonalDetails(null, null, "+216 20 123 456", "en");
        employees.saveAndFlush(employee);
        String response = mvc.perform(patch("/auth/me").header("Authorization", "Bearer " + login(PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("preferredLanguage", "fr"))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(json.readTree(response).path("name").asText()).isEqualTo("Legacy Display Name");
        assertThat(json.readTree(response).path("phone").asText()).isEqualTo("+216 20 123 456");
        assertThat(json.readTree(response).path("preferredLanguage").asText()).isEqualTo("fr");
    }

    @Test
    void arabicCanBeSavedAsThePreferredLanguage() throws Exception {
        String response = mvc.perform(patch("/auth/me").header("Authorization", "Bearer " + login(PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("preferredLanguage", "ar"))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(json.readTree(response).path("preferredLanguage").asText()).isEqualTo("ar");
        assertThat(employees.findByEmail(EMAIL).orElseThrow().getPreferredLanguage()).isEqualTo("ar");
    }

    @Test
    void logoutRevokesPreviouslyIssuedToken() throws Exception {
        String token = login(PASSWORD);
        String secondToken = login(PASSWORD);
        mvc.perform(post("/auth/logout").header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        mvc.perform(get("/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/auth/me").header("Authorization", "Bearer " + secondToken))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/auth/me").header("Authorization", "Bearer " + login(PASSWORD)))
                .andExpect(status().isOk());
    }

    @Test
    void passwordChangeRequiresCurrentPasswordAndInvalidatesExistingTokens() throws Exception {
        String token = login(PASSWORD);
        mvc.perform(post("/auth/change-password").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("currentPassword", UUID.randomUUID().toString(), "newPassword", NEW_PASSWORD, "confirmPassword", NEW_PASSWORD))))
                .andExpect(status().isBadRequest());
        String shortPassword = UUID.randomUUID().toString().substring(0, 5);
        mvc.perform(post("/auth/change-password").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("currentPassword", PASSWORD, "newPassword", shortPassword, "confirmPassword", shortPassword))))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/auth/change-password").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("currentPassword", PASSWORD, "newPassword", NEW_PASSWORD))))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/auth/change-password").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("currentPassword", PASSWORD, "newPassword", NEW_PASSWORD, "confirmPassword", UUID.randomUUID().toString()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("invalid_request"))
                .andExpect(jsonPath("$.message").value("Password confirmation does not match"));
        mvc.perform(post("/auth/change-password").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("currentPassword", PASSWORD, "newPassword", NEW_PASSWORD, "confirmPassword", NEW_PASSWORD))))
                .andExpect(status().isNoContent());
        mvc.perform(get("/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("email", EMAIL, "password", PASSWORD))))
                .andExpect(status().isUnauthorized());
        assertThat(encoder.matches(NEW_PASSWORD, employees.findByEmail(EMAIL).orElseThrow().getPasswordHash())).isTrue();
        mvc.perform(get("/auth/me").header("Authorization", "Bearer " + login(NEW_PASSWORD)))
                .andExpect(status().isOk());
    }

    @Test
    void employeeDirectoryIsHrOnlySearchableAndNeverExposesHashes() throws Exception {
        String hrPassword = UUID.randomUUID().toString();
        String adminPassword = UUID.randomUUID().toString();
        Employee employee = employees.findByEmail(EMAIL).orElseThrow();
        employee.updateProfile("Fictional Employee", EMAIL);
        employees.saveAndFlush(employee);
        employees.saveAndFlush(new Employee("fictional.hr@example.com", encoder.encode(hrPassword), EmployeeRole.HR));
        employees.saveAndFlush(new Employee("fictional.admin@example.com", encoder.encode(adminPassword), EmployeeRole.ADMIN));
        String hrToken = loginAs("fictional.hr@example.com", hrPassword);
        mvc.perform(get("/employees")).andExpect(status().isUnauthorized());
        mvc.perform(get("/employees").header("Authorization", "Bearer " + login(PASSWORD)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/employees").header("Authorization", "Bearer " + loginAs("fictional.admin@example.com", adminPassword)))
                .andExpect(status().isForbidden());
        String response = mvc.perform(get("/employees").param("search", "Fictional Employee")
                .header("Authorization", "Bearer " + hrToken)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(json.readTree(response).path("employees").size()).isEqualTo(1);
        assertThat(json.readTree(response).path("employees").get(0).path("email").asText()).isEqualTo(EMAIL);
        assertThat(response).doesNotContain("password", employees.findByEmail(EMAIL).orElseThrow().getPasswordHash());
    }

    @Test
    void unknownEmployee421243ReturnsNotFoundWithoutCreatingPayroll() throws Exception {
        String hrPassword = UUID.randomUUID().toString();
        employees.saveAndFlush(new Employee("fictional.hr@example.com", encoder.encode(hrPassword), EmployeeRole.HR));
        long beforeRuns = runs.count();
        long beforePayslips = payslips.count();
        mvc.perform(post("/payroll-runs").header("Authorization", "Bearer " + loginAs("fictional.hr@example.com", hrPassword))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("period", "2026-04", "entries", java.util.List.of(Map.of("employeeId", 421243, "grossSalary", 2500))))))
                .andExpect(status().isNotFound());
        assertThat(runs.count()).isEqualTo(beforeRuns);
        assertThat(payslips.count()).isEqualTo(beforePayslips);
    }

    private String login(String password) throws Exception { return loginAs(EMAIL, password); }

    private String loginAs(String email, String password) throws Exception {
        String response = mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(response).path("token").asText();
    }

    private static String createSecret() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return Base64.getEncoder().encodeToString(bytes);
    }
}
