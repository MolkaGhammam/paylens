package com.molka.paylens.account;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class EmployeeDirectoryController {
    private final EmployeeDirectoryService directory;
    public EmployeeDirectoryController(EmployeeDirectoryService directory) { this.directory = directory; }

    @GetMapping("/admin/accounts")
    public EmployeeDirectoryService.AccountsPage accounts(@RequestParam(defaultValue = "") String search,
            @PageableDefault(size = 20) Pageable pageable) {
        if (search.length() > 100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Search is too long");
        return directory.accounts(search.trim(), PageRequest.of(pageable.getPageNumber(), Math.min(pageable.getPageSize(), 50)));
    }

    @GetMapping("/employees")
    public EmployeeDirectoryService.DirectoryPage search(@RequestParam(defaultValue = "") String search,
            @PageableDefault(size = 20) Pageable pageable) {
        if (search.length() > 100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Search is too long");
        return directory.search(search.trim(), PageRequest.of(pageable.getPageNumber(), Math.min(pageable.getPageSize(), 50)));
    }
}
