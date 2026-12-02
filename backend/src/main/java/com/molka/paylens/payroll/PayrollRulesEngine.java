package com.molka.paylens.payroll;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Calculates payslips using simplified, entirely fictional payroll rules.
 */
public final class PayrollRulesEngine {

    private static final int MONEY_SCALE = 2;
    private static final int FIRST_BRACKET_NUMBER = 1;
    private static final RoundingMode MONEY_ROUNDING_MODE = RoundingMode.HALF_UP;
    private static final BigDecimal ZERO = new BigDecimal("0.00");
    private static final String GROSS_SALARY_RULE_ID = "GROSS_SALARY_INPUT";
    private static final String CONTRIBUTION_RULE_ID = "FLAT_CONTRIBUTION";
    private static final String TAX_BRACKET_RULE_ID_PREFIX = "TAX_BRACKET_";
    private static final String NET_PAY_RULE_ID = "NET_PAY_TOTAL";

    private final PayrollRulesConfig configuration;

    public PayrollRulesEngine(PayrollRulesConfig configuration) {
        this.configuration = Objects.requireNonNull(configuration, "configuration must not be null");
    }

    public PayslipResult calculate(BigDecimal grossSalary) {
        validateGrossSalary(grossSalary);

        BigDecimal roundedGrossSalary = roundMoney(grossSalary);
        BigDecimal contribution = calculateContribution(roundedGrossSalary);
        List<PayrollLine> lines = createStartingLines(roundedGrossSalary, contribution);
        BigDecimal tax = calculateTax(roundedGrossSalary, lines);
        BigDecimal netPay = calculateNetPay(roundedGrossSalary, contribution, tax);

        lines.add(createNetPayLine(roundedGrossSalary, contribution, tax, netPay));
        return new PayslipResult(roundedGrossSalary, contribution, tax, netPay, lines);
    }

    private void validateGrossSalary(BigDecimal grossSalary) {
        if (grossSalary == null || grossSalary.signum() < 0) {
            throw new IllegalArgumentException("Gross salary must not be null or negative");
        }
    }

    private BigDecimal calculateContribution(BigDecimal grossSalary) {
        return roundMoney(grossSalary.multiply(configuration.contributionRate()));
    }

    private List<PayrollLine> createStartingLines(
            BigDecimal grossSalary,
            BigDecimal contribution) {
        List<PayrollLine> lines = new ArrayList<>();
        lines.add(new PayrollLine(
                GROSS_SALARY_RULE_ID,
                grossSalary,
                Map.of("grossSalary", grossSalary)));
        lines.add(new PayrollLine(
                CONTRIBUTION_RULE_ID,
                contribution,
                Map.of(
                        "grossSalary", grossSalary,
                        "rate", configuration.contributionRate())));
        return lines;
    }

    private BigDecimal calculateTax(
            BigDecimal grossSalary,
            List<PayrollLine> lines) {
        BigDecimal totalTax = ZERO;
        List<TaxBracket> brackets = configuration.taxBrackets();

        for (int index = 0; index < brackets.size(); index++) {
            PayrollLine taxLine = createTaxBracketLine(
                    grossSalary,
                    brackets.get(index),
                    index + FIRST_BRACKET_NUMBER);
            lines.add(taxLine);
            totalTax = totalTax.add(taxLine.amount());
        }

        return totalTax;
    }

    private PayrollLine createTaxBracketLine(
            BigDecimal grossSalary,
            TaxBracket bracket,
            int bracketNumber) {
        BigDecimal taxableAmount = calculateTaxableAmount(grossSalary, bracket);
        BigDecimal taxAmount = roundMoney(taxableAmount.multiply(bracket.rate()));

        Map<String, BigDecimal> inputs = new HashMap<>();
        inputs.put("grossSalary", grossSalary);
        inputs.put("lowerBound", bracket.lowerBound());
        inputs.put("taxableAmount", taxableAmount);
        inputs.put("rate", bracket.rate());
        if (bracket.upperBound() != null) {
            inputs.put("upperBound", bracket.upperBound());
        }

        return new PayrollLine(
                TAX_BRACKET_RULE_ID_PREFIX + bracketNumber,
                taxAmount,
                inputs);
    }

    private BigDecimal calculateTaxableAmount(
            BigDecimal grossSalary,
            TaxBracket bracket) {
        BigDecimal taxableLimit = bracket.upperBound() == null
                ? grossSalary
                : grossSalary.min(bracket.upperBound());
        return taxableLimit.subtract(bracket.lowerBound()).max(ZERO);
    }

    private BigDecimal calculateNetPay(
            BigDecimal grossSalary,
            BigDecimal contribution,
            BigDecimal tax) {
        return roundMoney(grossSalary.subtract(contribution).subtract(tax));
    }

    private PayrollLine createNetPayLine(
            BigDecimal grossSalary,
            BigDecimal contribution,
            BigDecimal tax,
            BigDecimal netPay) {
        return new PayrollLine(
                NET_PAY_RULE_ID,
                netPay,
                Map.of(
                        "grossSalary", grossSalary,
                        "contribution", contribution,
                        "tax", tax));
    }

    private BigDecimal roundMoney(BigDecimal amount) {
        return amount.setScale(MONEY_SCALE, MONEY_ROUNDING_MODE);
    }
}
