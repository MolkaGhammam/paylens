package com.molka.paylens.account;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AccountController {
    private final AccountService accounts;
    public AccountController(AccountService accounts) { this.accounts = accounts; }

    public record Profile(Long id, String name, String email, String role) { }
    public record ProfileRequest(@NotBlank @Size(max = 120) String name,
                                 @NotBlank @Email @Size(max = 320) String email) { }
    public record PasswordRequest(@NotBlank String currentPassword,
                                  @NotBlank @Size(min = 12, max = 72) String newPassword) { }

    @GetMapping("/me")
    public Profile me(@AuthenticationPrincipal Jwt jwt) { return accounts.profile(subject(jwt)); }

    @PutMapping("/me")
    public Profile update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProfileRequest request) {
        return accounts.updateProfile(subject(jwt), request.name(), request.email());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@AuthenticationPrincipal Jwt jwt) { accounts.logout(subject(jwt)); }

    @PostMapping("/change-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PasswordRequest request) {
        accounts.changePassword(subject(jwt), request.currentPassword(), request.newPassword());
    }

    private static long subject(Jwt jwt) { return Long.parseLong(jwt.getSubject()); }
}
