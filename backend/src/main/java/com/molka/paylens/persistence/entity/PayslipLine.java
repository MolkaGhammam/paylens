package com.molka.paylens.persistence.entity;

import com.molka.paylens.persistence.converter.BigDecimalStringConverter;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.Map;

@Entity
@Table(name = "payslip_lines")
public class PayslipLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "rule_id", nullable = false, length = 100)
    private String ruleId;

    @Column(nullable = false, length = 255)
    private String label;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(
            name = "payslip_line_inputs",
            joinColumns = @JoinColumn(name = "payslip_line_id", nullable = false))
    @MapKeyColumn(name = "input_key", nullable = false, length = 100)
    @Column(name = "input_value", nullable = false, length = 100)
    @Convert(attributeName = "value", converter = BigDecimalStringConverter.class)
    private Map<String, BigDecimal> inputs;

    protected PayslipLine() {
    }

    public PayslipLine(
            String ruleId,
            String label,
            BigDecimal amount,
            Map<String, BigDecimal> inputs) {
        this.ruleId = ruleId;
        this.label = label;
        this.amount = amount;
        this.inputs = Map.copyOf(inputs);
    }

    public Long getId() {
        return id;
    }

    public String getRuleId() {
        return ruleId;
    }

    public String getLabel() {
        return label;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public Map<String, BigDecimal> getInputs() {
        return Map.copyOf(inputs);
    }
}
