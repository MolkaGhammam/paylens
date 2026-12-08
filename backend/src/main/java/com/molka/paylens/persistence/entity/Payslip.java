package com.molka.paylens.persistence.entity;

import jakarta.persistence.CascadeType;
import com.molka.paylens.persistence.converter.YearMonthConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Entity
@Table(name = "payslips")
public class Payslip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "payroll_run_id", nullable = false)
    private PayrollRun payrollRun;

    @Convert(converter = YearMonthConverter.class)
    @Column(nullable = false)
    private YearMonth period;

    @Column(name = "gross_salary", nullable = false, precision = 19, scale = 2)
    private BigDecimal grossSalary;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal contribution;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal tax;

    @Column(name = "net_pay", nullable = false, precision = 19, scale = 2)
    private BigDecimal netPay;

    @OneToMany(
            cascade = CascadeType.ALL,
            fetch = FetchType.LAZY,
            orphanRemoval = true)
    @JoinColumn(name = "payslip_id", nullable = false)
    @OrderColumn(name = "line_order")
    private List<PayslipLine> lines = new ArrayList<>();

    protected Payslip() {
    }

    public Payslip(
            Employee employee,
            PayrollRun payrollRun,
            BigDecimal grossSalary,
            BigDecimal contribution,
            BigDecimal tax,
            BigDecimal netPay) {
        this.employee = employee;
        this.payrollRun = payrollRun;
        this.period = payrollRun.getPeriod();
        this.grossSalary = grossSalary;
        this.contribution = contribution;
        this.tax = tax;
        this.netPay = netPay;
    }

    public void addLine(PayslipLine line) {
        lines.add(Objects.requireNonNull(line, "line must not be null"));
    }

    public Long getId() {
        return id;
    }

    public Employee getEmployee() {
        return employee;
    }

    public YearMonth getPeriod() {
        return period;
    }

    public PayrollRun getPayrollRun() {
        return payrollRun;
    }

    public BigDecimal getGrossSalary() {
        return grossSalary;
    }

    public BigDecimal getContribution() {
        return contribution;
    }

    public BigDecimal getTax() {
        return tax;
    }

    public BigDecimal getNetPay() {
        return netPay;
    }

    public List<PayslipLine> getLines() {
        return List.copyOf(lines);
    }
}
