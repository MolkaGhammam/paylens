package com.molka.paylens.account;

import com.molka.paylens.persistence.repository.EmployeeRepository;
import com.molka.paylens.persistence.entity.EmployeeRole;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EmployeeDirectoryService {
    private final EmployeeRepository employees;
    public EmployeeDirectoryService(EmployeeRepository employees) { this.employees = employees; }

    public record EmployeeOption(Long id, String name, String email) { }
    public record DirectoryPage(List<EmployeeOption> employees, int page, int totalPages) { }
    public record AccountRow(Long id, String name, String email, String role, boolean demo) { }
    public record AccountsPage(List<AccountRow> accounts, int page, int totalPages, long totalAccounts,
            Map<String, Long> roleCounts) { }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('HR')")
    public DirectoryPage search(String search, Pageable pageable) {
        var result = employees.searchDirectory(search, pageable);
        Page<EmployeeOption> options = result.map(employee ->
                new EmployeeOption(employee.getId(), employee.getDisplayName(), employee.getEmail()));
        return new DirectoryPage(options.getContent(), options.getNumber(), options.getTotalPages());
    }

    // Administrators manage accounts and access; they deliberately see no salary data.
    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('ADMIN')")
    public AccountsPage accounts(String search, Pageable pageable) {
        Page<AccountRow> rows = employees.searchDirectory(search, pageable).map(employee -> new AccountRow(
                employee.getId(), employee.getDisplayName(), employee.getEmail(),
                employee.getRole().name(), employee.isDemoAccount()));
        Map<String, Long> roleCounts = new LinkedHashMap<>();
        for (EmployeeRole role : EmployeeRole.values()) {
            roleCounts.put(role.name(), employees.countByRole(role));
        }
        return new AccountsPage(rows.getContent(), rows.getNumber(), rows.getTotalPages(),
                rows.getTotalElements(), roleCounts);
    }
}
