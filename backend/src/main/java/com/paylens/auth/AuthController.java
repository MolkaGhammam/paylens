package com.paylens.auth;

import com.paylens.api.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
class AuthController {

    record LoginRequest(@NotBlank String username, @NotBlank String password) {
    }

    record Me(String username, String fullName, String fullNameAr, Role role) {
        static Me of(AppUser user) {
            return new Me(user.getUsername(), user.getFullName(), user.getFullNameAr(), user.getRole());
        }
    }

    record LoginResponse(String token, Me user) {
    }

    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final TokenService tokens;

    AuthController(AppUserRepository users, PasswordEncoder encoder, TokenService tokens) {
        this.users = users;
        this.encoder = encoder;
        this.tokens = tokens;
    }

    @PostMapping("/auth/login")
    LoginResponse login(@Valid @RequestBody LoginRequest request) {
        AppUser user = users.findByUsername(request.username().trim().toLowerCase())
                .filter(found -> encoder.matches(request.password(), found.getPasswordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS"));
        return new LoginResponse(tokens.issue(user), Me.of(user));
    }

    @GetMapping("/me")
    Me me(@AuthenticationPrincipal Jwt jwt) {
        return users.findByUsername(jwt.getSubject()).map(Me::of)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED"));
    }
}
