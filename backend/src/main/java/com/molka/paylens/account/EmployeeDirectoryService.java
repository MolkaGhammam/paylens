package com.molka.paylens.account;

import com.molka.paylens.persistence.repository.EmployeeRepository;
import java.util.List;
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

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('HR')")
    public DirectoryPage search(String search, Pageable pageable) {
        var result = employees.searchDirectory(search, pageable);
        Page<EmployeeOption> options = result.map(employee ->
                new EmployeeOption(employee.getId(), employee.getDisplayName(), employee.getEmail()));
        return new DirectoryPage(options.getContent(), options.getNumber(), options.getTotalPages());
    }
}
