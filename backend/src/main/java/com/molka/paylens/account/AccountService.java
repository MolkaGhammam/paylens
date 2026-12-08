package com.molka.paylens.account;

import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.account.dto.ProfileResponse;
import com.molka.paylens.account.dto.UpdateProfileRequest;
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
    public ProfileResponse profile(long id) {
        return toProfile(employees.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)));
    }

    @Transactional
    public ProfileResponse updateProfile(long id, UpdateProfileRequest request) {
        Employee employee = locked(id);
        rejectDemoChanges(employee);
        String firstName = request.getFirstName() == null ? employee.getFirstName() : request.getFirstName().trim();
        String lastName = request.getLastName() == null ? employee.getLastName() : request.getLastName().trim();
        String phone = request.isPhoneProvided() ? request.getPhone() : employee.getPhone();
        if (phone != null) phone = phone.isBlank() ? null : phone.trim();
        String language = request.getPreferredLanguage() == null ? employee.getPreferredLanguage() : request.getPreferredLanguage();
        employee.updatePersonalDetails(firstName, lastName, phone, language);
        return toProfile(employee);
    }

    @Transactional
    public void logout(long id) {
        Employee employee = locked(id);
        // Everyone shares the demo accounts, so one visitor signing out must not sign out the others.
        if (!employee.isDemoAccount()) {
            employee.revokeSessions();
        }
    }

    @Transactional
    public void changePassword(long id, String current, String replacement, String confirmation) {
        if (!replacement.equals(confirmation)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password confirmation does not match");
        }
        Employee employee = locked(id);
        rejectDemoChanges(employee);
        if (!passwords.matches(current, employee.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unable to change password");
        }
        if (replacement.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at most 72 UTF-8 bytes");
        }
        employee.changePassword(passwords.encode(replacement));
    }

    private static void rejectDemoChanges(Employee employee) {
        if (employee.isDemoAccount()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "This is a shared demo account, so its details can't be changed.");
        }
    }

    private Employee locked(long id) {
        return employees.findByIdForUpdate(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private ProfileResponse toProfile(Employee employee) {
        return new ProfileResponse(employee.getId(), employee.getDisplayName(), employee.getFirstName(), employee.getLastName(), employee.getPhone(), employee.getPreferredLanguage(), employee.getEmail(), employee.getRole().name(), employee.isDemoAccount());
    }
}
