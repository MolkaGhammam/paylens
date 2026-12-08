package com.molka.paylens.persistence.repository;

import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.EmployeeRole;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    Optional<Employee> findByEmail(String email);

    long countByRole(EmployeeRole role);

    @Query("select e from Employee e where lower(coalesce(e.displayName, '')) like lower(concat('%', :search, '%')) or lower(e.email) like lower(concat('%', :search, '%')) order by e.email asc, e.id asc")
    Page<Employee> searchDirectory(@Param("search") String search, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Employee e where e.id = :id")
    Optional<Employee> findByIdForUpdate(@Param("id") Long id);
}
