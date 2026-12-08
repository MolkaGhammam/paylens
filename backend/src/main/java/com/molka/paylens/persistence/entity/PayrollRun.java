package com.molka.paylens.persistence.entity;

import com.molka.paylens.persistence.converter.YearMonthConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.Objects;

@Entity
@Table(name = "payroll_runs")
public class PayrollRun {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Convert(converter = YearMonthConverter.class)
    @Column(nullable = false)
    private YearMonth period;

    protected PayrollRun() {
    }

    public PayrollRun(Instant createdAt, YearMonth period) {
        this.createdAt = Objects.requireNonNull(createdAt, "createdAt must not be null");
        this.period = Objects.requireNonNull(period, "period must not be null");
    }

    /** A run for the month it was created in. */
    public PayrollRun(Instant createdAt) {
        this(createdAt, YearMonth.from(createdAt.atZone(ZoneOffset.UTC)));
    }

    public Long getId() {
        return id;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public YearMonth getPeriod() {
        return period;
    }
}
