package com.molka.paylens.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.EmployeeRole;
import com.molka.paylens.persistence.entity.PayrollRun;
import com.molka.paylens.persistence.entity.Payslip;
import com.molka.paylens.persistence.entity.PayslipLine;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import com.molka.paylens.persistence.repository.PayrollRunRepository;
import com.molka.paylens.persistence.repository.PayslipRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;

@DataJpaTest
class PersistenceRepositoryTest {

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private PayrollRunRepository payrollRunRepository;

    @Autowired
    private PayslipRepository payslipRepository;

    @PersistenceContext
    private EntityManager entityManager;

    @Test
    void savesAndLoadsPayslipWithItsLinesAndPreservesMoneyScale() {
        // Arrange
        Employee employee = saveEmployee("employee@example.test");
        PayrollRun payrollRun = savePayrollRun();
        Payslip payslip = new Payslip(
                employee,
                payrollRun,
                new BigDecimal("100.10"),
                new BigDecimal("10.01"),
                new BigDecimal("9.99"),
                new BigDecimal("80.10"));
        payslip.addLine(new PayslipLine(
                "FLAT_CONTRIBUTION",
                "Flat contribution",
                new BigDecimal("10.01"),
                Map.of(
                        "grossSalary", new BigDecimal("100.10"),
                        "rate", new BigDecimal("0.10"))));
        Payslip savedPayslip = payslipRepository.saveAndFlush(payslip);

        // Act
        entityManager.clear();
        Payslip loadedPayslip = payslipRepository.findById(savedPayslip.getId())
                .orElseThrow();

        // Assert
        assertThat(loadedPayslip.getGrossSalary())
                .isEqualTo(new BigDecimal("100.10"));
        assertThat(loadedPayslip.getContribution())
                .isEqualTo(new BigDecimal("10.01"));
        assertThat(loadedPayslip.getTax())
                .isEqualTo(new BigDecimal("9.99"));
        assertThat(loadedPayslip.getNetPay())
                .isEqualTo(new BigDecimal("80.10"));
        assertThat(loadedPayslip.getEmployee().getId()).isEqualTo(employee.getId());
        assertThat(loadedPayslip.getPayrollRun().getId()).isEqualTo(payrollRun.getId());
        assertThat(loadedPayslip.getLines())
                .singleElement()
                .satisfies(line -> {
                    assertThat(line.getRuleId()).isEqualTo("FLAT_CONTRIBUTION");
                    assertThat(line.getLabel()).isEqualTo("Flat contribution");
                    assertThat(line.getAmount()).isEqualTo(new BigDecimal("10.01"));
                    assertThat(line.getInputs())
                            .containsEntry("grossSalary", new BigDecimal("100.10"));
                });
    }

    @Test
    void findsAnEmployeeByEmail() {
        // Arrange
        Employee employee = saveEmployee("employee@example.test");

        // Act
        Employee foundEmployee = employeeRepository.findByEmail(employee.getEmail())
                .orElseThrow();

        // Assert
        assertThat(foundEmployee.getId()).isEqualTo(employee.getId());
        assertThat(foundEmployee.getRole()).isEqualTo(EmployeeRole.EMPLOYEE);
    }

    @Test
    void findsPayslipsByEmployeeId() {
        // Arrange
        Employee employee = saveEmployee("another-employee@example.test");
        PayrollRun payrollRun = savePayrollRun();
        Payslip payslip = payslipRepository.saveAndFlush(new Payslip(
                employee,
                payrollRun,
                new BigDecimal("200.00"),
                new BigDecimal("20.00"),
                new BigDecimal("18.00"),
                new BigDecimal("162.00")));

        // Act
        List<Payslip> foundPayslips = payslipRepository.findByEmployeeId(employee.getId());

        // Assert
        assertThat(foundPayslips)
                .extracting(Payslip::getId)
                .containsExactly(payslip.getId());
    }

    private Employee saveEmployee(String email) {
        return employeeRepository.saveAndFlush(new Employee(
                email,
                "test-bcrypt-hash",
                EmployeeRole.EMPLOYEE));
    }

    private PayrollRun savePayrollRun() {
        return payrollRunRepository.saveAndFlush(new PayrollRun(
                Instant.parse("2026-01-01T00:00:00Z")));
    }
}
