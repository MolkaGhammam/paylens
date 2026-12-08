package com.molka.paylens.auth;

import com.molka.paylens.auth.dto.LoginRequest;
import com.molka.paylens.auth.dto.LoginResponse;
import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final String issuer;
    private final Duration tokenLifetime;
    private final String dummyPasswordHash;

    public AuthService(
            EmployeeRepository employeeRepository,
            PasswordEncoder passwordEncoder,
            JwtEncoder jwtEncoder,
            @Value("${paylens.jwt.issuer:paylens}") String issuer,
            @Value("${paylens.jwt.expiration:PT30M}") Duration tokenLifetime) {
        if (issuer.isBlank()) {
            throw new IllegalArgumentException("JWT issuer must not be blank");
        }
        if (tokenLifetime.isZero() || tokenLifetime.isNegative()) {
            throw new IllegalArgumentException("JWT expiration must be positive");
        }
        this.employeeRepository = employeeRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.issuer = issuer;
        this.tokenLifetime = tokenLifetime;
        this.dummyPasswordHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public LoginResponse login(LoginRequest request) {
        Optional<Employee> employee = employeeRepository.findByEmail(request.email());
        String passwordHash = employee
                .map(Employee::getPasswordHash)
                .orElse(dummyPasswordHash);
        boolean passwordMatches = passwordEncoder.matches(request.password(), passwordHash);

        if (employee.isEmpty() || !passwordMatches) {
            throw new InvalidCredentialsException();
        }

        return issueToken(employee.orElseThrow());
    }

    private LoginResponse issueToken(Employee authenticatedEmployee) {
        Instant issuedAt = Instant.now();
        Instant expiresAt = issuedAt.plus(tokenLifetime);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .subject(authenticatedEmployee.getId().toString())
                .issuedAt(issuedAt)
                .expiresAt(expiresAt)
                .claim("role", authenticatedEmployee.getRole().name())
                .claim("session_version", authenticatedEmployee.getSessionVersion())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims))
                .getTokenValue();

        return new LoginResponse(token, "Bearer", expiresAt);
    }
}
