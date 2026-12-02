package com.molka.paylens.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.EmployeeRole;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@SpringBootTest
@AutoConfigureMockMvc
@Import(AuthIntegrationTest.ProtectedEndpointConfiguration.class)
class AuthIntegrationTest {

    private static final String JWT_ISSUER = "paylens-test";
    private static final String TEST_JWT_SECRET = createTestSecret();
    private static final String EMPLOYEE_PASSWORD = "employee-test-password";
    private static final String HR_PASSWORD = "hr-test-password";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private JwtEncoder jwtEncoder;

    @Autowired
    private JwtDecoder jwtDecoder;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private Employee employee;
    private Employee hrEmployee;
    private String employeePasswordHash;

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add("paylens.jwt.secret", () -> TEST_JWT_SECRET);
        registry.add("paylens.jwt.issuer", () -> JWT_ISSUER);
        registry.add("paylens.jwt.expiration", () -> "PT30M");
    }

    @BeforeEach
    void createEmployees() {
        employeeRepository.deleteAll();
        employeePasswordHash = passwordEncoder.encode(EMPLOYEE_PASSWORD);
        employee = saveEmployee(
                "employee@example.test",
                employeePasswordHash,
                EmployeeRole.EMPLOYEE);
        hrEmployee = saveEmployee(
                "hr@example.test",
                passwordEncoder.encode(HR_PASSWORD),
                EmployeeRole.HR);
    }

    @AfterEach
    void removeEmployees() {
        employeeRepository.deleteAll();
    }

    @Test
    void loginReturnsATokenWithExpiryAndNeverExposesThePasswordHash() throws Exception {
        // Arrange

        // Act
        MvcResult result = performLogin("employee@example.test", EMPLOYEE_PASSWORD)
                .andExpect(status().isOk())
                .andReturn();

        // Assert
        String responseBody = result.getResponse().getContentAsString();
        JsonNode response = objectMapper.readTree(responseBody);
        assertThat(response.path("token").asText()).isNotBlank();
        assertThat(responseBody)
                .doesNotContain(employeePasswordHash)
                .doesNotContain("passwordHash");

        Jwt decodedToken = jwtDecoder.decode(response.path("token").asText());
        assertThat(decodedToken.getSubject()).isEqualTo(employee.getId().toString());
        assertThat(decodedToken.getClaimAsString("role")).isEqualTo("EMPLOYEE");
        assertThat(decodedToken.getExpiresAt()).isAfter(Instant.now());
        assertThat(decodedToken.getClaims()).doesNotContainKeys("password", "passwordHash");
    }

    @Test
    void wrongPasswordAndUnknownEmailHaveTheSameUnauthorizedResponse() throws Exception {
        // Arrange

        // Act
        String wrongPasswordResponse = performLogin(
                "employee@example.test",
                "wrong-password")
                .andExpect(status().isUnauthorized())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String unknownEmailResponse = performLogin(
                "unknown@example.test",
                "wrong-password")
                .andExpect(status().isUnauthorized())
                .andReturn()
                .getResponse()
                .getContentAsString();

        // Assert
        assertThat(unknownEmailResponse).isEqualTo(wrongPasswordResponse);
    }

    @Test
    void requestWithoutATokenReturnsUnauthorized() throws Exception {
        // Arrange

        // Act / Assert
        mockMvc.perform(get("/test/hr"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void requestWithATamperedTokenReturnsUnauthorized() throws Exception {
        // Arrange
        String validToken = loginAndReadToken("hr@example.test", HR_PASSWORD);
        String tamperedToken = tamperPayload(validToken);

        // Act / Assert
        mockMvc.perform(get("/test/hr")
                        .header("Authorization", "Bearer " + tamperedToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void requestWithAnExpiredTokenReturnsUnauthorized() throws Exception {
        // Arrange
        String expiredToken = createExpiredToken(employee);

        // Act / Assert
        mockMvc.perform(get("/test/hr")
                        .header("Authorization", "Bearer " + expiredToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void employeeIsForbiddenFromHrEndpointWhileHrIsAllowed() throws Exception {
        // Arrange
        String employeeToken = loginAndReadToken(
                "employee@example.test",
                EMPLOYEE_PASSWORD);
        String hrToken = loginAndReadToken("hr@example.test", HR_PASSWORD);

        // Act / Assert
        mockMvc.perform(get("/test/hr")
                        .header("Authorization", "Bearer " + employeeToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/test/hr")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isOk());
    }

    private ResultActions performLogin(String email, String password) throws Exception {
        return mockMvc.perform(post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "email", email,
                        "password", password))));
    }

    private String loginAndReadToken(String email, String password) throws Exception {
        String responseBody = performLogin(email, password)
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(responseBody).path("token").asText();
    }

    private Employee saveEmployee(
            String email,
            String passwordHash,
            EmployeeRole role) {
        return employeeRepository.saveAndFlush(new Employee(email, passwordHash, role));
    }

    private String createExpiredToken(Employee tokenSubject) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(JWT_ISSUER)
                .subject(tokenSubject.getId().toString())
                .issuedAt(now.minusSeconds(120))
                .expiresAt(now.minusSeconds(60))
                .claim("role", tokenSubject.getRole().name())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    private String tamperPayload(String token) {
        String[] parts = token.split("\\.");
        char replacement = parts[1].charAt(0) == 'A' ? 'B' : 'A';
        parts[1] = replacement + parts[1].substring(1);
        return String.join(".", parts);
    }

    private static String createTestSecret() {
        byte[] secretBytes = new byte[32];
        new SecureRandom().nextBytes(secretBytes);
        return Base64.getEncoder().encodeToString(secretBytes);
    }

    @TestConfiguration
    static class ProtectedEndpointConfiguration {

        @Bean
        ProtectedTestController protectedTestController() {
            return new ProtectedTestController();
        }
    }

    @RestController
    static class ProtectedTestController {

        @GetMapping("/test/hr")
        @PreAuthorize("hasRole('HR')")
        Map<String, String> hrOnlyEndpoint() {
            return Map.of("result", "authorized");
        }
    }
}
