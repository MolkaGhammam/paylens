package com.molka.paylens.account;

import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountService {
    private final EmployeeRepository employees;
    private final PasswordEncoder passwords;

    public AccountService(EmployeeRepository employees, PasswordEncoder passwords) {
        this.employees = employees;
        this.passwords = passwords;
    }

    @Transactional(readOnly = true)
    public AccountController.Profile profile(long id) {
        return toProfile(employees.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)));
    }

    @Transactional
    public AccountController.Profile updateProfile(long id, String name, String email) {
        Employee employee = locked(id);
        String normalizedEmail = email.trim();
        if (employees.findByEmail(normalizedEmail).filter(other -> !other.getId().equals(id)).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already in use");
        }
        employee.updateProfile(name.trim(), normalizedEmail);
        return toProfile(employee);
    }

    @Transactional
    public void logout(long id) { locked(id).revokeSessions(); }

    @Transactional
    public void changePassword(long id, String current, String replacement) {
        Employee employee = locked(id);
        if (!passwords.matches(current, employee.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unable to change password");
        }
        if (replacement.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at most 72 UTF-8 bytes");
        }
        employee.changePassword(passwords.encode(replacement));
    }

    private Employee locked(long id) {
        return employees.findByIdForUpdate(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private AccountController.Profile toProfile(Employee employee) {
        return new AccountController.Profile(employee.getId(), employee.getDisplayName(), employee.getEmail(), employee.getRole().name());
    }
}
