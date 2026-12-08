package com.molka.paylens.seed;

import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.EmployeeRole;
import com.molka.paylens.persistence.entity.PayrollRun;
import com.molka.paylens.persistence.repository.EmployeeRepository;
import com.molka.paylens.persistence.repository.PayrollRunRepository;
import com.molka.paylens.persistence.repository.PayslipRepository;
import com.molka.paylens.service.PayslipCalculator;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Fills the database with a fictional company: nine employees paid over the last six months.
 * Every amount comes from the payroll engine. The data is rebuilt every night so that changes
 * made by visitors of a public demo never last.
 */
@Component
@Profile({"dev", "demo"})
@ConditionalOnProperty(name = "paylens.demo-seed.enabled", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    static final int MONTHS_OF_HISTORY = 6;
    private static final int RAISED_MONTHS = 1;

    enum Login { EMPLOYEE, HR, ADMIN }

    record DemoPerson(String email, String firstName, String lastName, EmployeeRole role,
            String salary, String raisedSalary, Login login) {

        BigDecimal salaryMonthsAgo(int monthsAgo) {
            boolean raised = raisedSalary != null && monthsAgo < RAISED_MONTHS;
            return new BigDecimal(raised ? raisedSalary : salary);
        }
    }

    static final List<DemoPerson> PEOPLE = List.of(
            new DemoPerson("demo.employee@example.com", "Amina", "Ben Salem", EmployeeRole.EMPLOYEE,
                    "3000.00", "3300.00", Login.EMPLOYEE),
            new DemoPerson("demo.hr@example.com", "Ines", "Mansouri", EmployeeRole.HR,
                    "4200.00", null, Login.HR),
            new DemoPerson("demo.admin@example.com", "Nour", "Trabelsi", EmployeeRole.ADMIN,
                    "5200.00", null, Login.ADMIN),
            new DemoPerson("youssef.gharbi@example.com", "Youssef", "Gharbi", EmployeeRole.EMPLOYEE,
                    "2400.00", null, null),
            new DemoPerson("salma.jaziri@example.com", "Salma", "Jaziri", EmployeeRole.EMPLOYEE,
                    "1850.00", "2000.00", null),
            new DemoPerson("karim.haddad@example.com", "Karim", "Haddad", EmployeeRole.EMPLOYEE,
                    "3750.00", null, null),
            new DemoPerson("mariem.bouazizi@example.com", "Mariem", "Bouazizi", EmployeeRole.EMPLOYEE,
                    "2900.00", null, null),
            new DemoPerson("hamza.chaabane@example.com", "Hamza", "Chaabane", EmployeeRole.EMPLOYEE,
                    "6100.00", null, null),
            new DemoPerson("rania.ferchichi@example.com", "Rania", "Ferchichi", EmployeeRole.EMPLOYEE,
                    "1500.00", null, null));

    private final EmployeeRepository employees;
    private final PayrollRunRepository runs;
    private final PayslipRepository payslips;
    private final PayslipCalculator calculator;
    private final PasswordEncoder encoder;
    private final Clock clock;
    private final String employeePassword;
    private final String hrPassword;
    private final String adminPassword;

    public DemoDataSeeder(EmployeeRepository employees, PayrollRunRepository runs,
            PayslipRepository payslips, PayslipCalculator calculator, PasswordEncoder encoder, Clock clock,
            @Value("${paylens.demo-seed.employee-password}") String employeePassword,
            @Value("${paylens.demo-seed.hr-password}") String hrPassword,
            @Value("${paylens.demo-seed.admin-password}") String adminPassword) {
        if (employeePassword.isBlank() || hrPassword.isBlank() || adminPassword.isBlank()) {
            throw new IllegalArgumentException("Demo passwords must be configured");
        }
        this.employees = employees;
        this.runs = runs;
        this.payslips = payslips;
        this.calculator = calculator;
        this.encoder = encoder;
        this.clock = clock;
        this.employeePassword = employeePassword;
        this.hrPassword = hrPassword;
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seed();
    }

    /** Puts the demo company back to its original state. */
    @Scheduled(cron = "${paylens.demo-seed.reset-cron:0 0 3 * * *}", zone = "${paylens.time-zone:Africa/Tunis}")
    @Transactional
    public void reset() {
        payslips.deleteAll(payslips.findByEmployee_DemoAccountTrue());
        payslips.flush();
        runs.deleteRunsWithoutPayslips();
        for (DemoPerson person : PEOPLE) {
            employees.findByEmail(person.email()).ifPresent(employee ->
                    employee.updatePersonalDetails(person.firstName(), person.lastName(), null, "en"));
        }
        seed();
    }

    private void seed() {
        List<Employee> staff = PEOPLE.stream().map(this::account).toList();
        YearMonth latest = YearMonth.now(clock).minusMonths(1);
        for (int monthsAgo = MONTHS_OF_HISTORY - 1; monthsAgo >= 0; monthsAgo--) {
            payMonth(latest.minusMonths(monthsAgo), monthsAgo, staff);
        }
    }

    private void payMonth(YearMonth period, int monthsAgo, List<Employee> staff) {
        List<Integer> unpaid = new ArrayList<>();
        for (int index = 0; index < staff.size(); index++) {
            if (!payslips.existsByEmployee_IdAndPeriod(staff.get(index).getId(), period)) {
                unpaid.add(index);
            }
        }
        if (unpaid.isEmpty()) {
            return;
        }
        PayrollRun run = runs.save(new PayrollRun(paidOn(period), period));
        for (int index : unpaid) {
            BigDecimal gross = PEOPLE.get(index).salaryMonthsAgo(monthsAgo);
            payslips.save(calculator.calculate(staff.get(index), run, gross));
        }
    }

    private Instant paidOn(YearMonth period) {
        return period.atEndOfMonth().atTime(LocalTime.of(10, 0)).atZone(clock.getZone()).toInstant();
    }

    private Employee account(DemoPerson person) {
        Employee employee = employees.findByEmail(person.email())
                .orElseGet(() -> employees.save(new Employee(
                        person.email(), encoder.encode(passwordFor(person)), person.role())));
        if (employee.getDisplayName() == null) {
            employee.updatePersonalDetails(person.firstName(), person.lastName(), null, "en");
        }
        employee.markAsDemoAccount();
        return employee;
    }

    private String passwordFor(DemoPerson person) {
        if (person.login() == null) {
            // Colleagues in the directory cannot sign in.
            return UUID.randomUUID().toString();
        }
        return switch (person.login()) {
            case EMPLOYEE -> employeePassword;
            case HR -> hrPassword;
            case ADMIN -> adminPassword;
        };
    }
}
