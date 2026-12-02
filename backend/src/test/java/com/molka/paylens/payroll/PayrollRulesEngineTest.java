package com.molka.paylens.payroll;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

class PayrollRulesEngineTest {

    private static final BigDecimal ZERO = new BigDecimal("0.00");

    @Test
    void returnsZeroForEveryPayslipLineWhenGrossSalaryIsZero() {
        // Arrange
        PayrollRulesEngine engine = new PayrollRulesEngine(defaultConfiguration());

        // Act
        PayslipResult result = engine.calculate(ZERO);

        // Assert
        assertThat(result.grossSalary()).isEqualByComparingTo(ZERO);
        assertThat(result.contribution()).isEqualByComparingTo(ZERO);
        assertThat(result.tax()).isEqualByComparingTo(ZERO);
        assertThat(result.netPay()).isEqualByComparingTo(ZERO);
        assertThat(result.lines()).isNotEmpty().allSatisfy(line ->
                assertThat(line.amount()).isEqualByComparingTo(ZERO));
    }

    @Test
    void calculatesContributionsTaxAndNetForANormalSalary() {
        // Arrange
        PayrollRulesEngine engine = new PayrollRulesEngine(defaultConfiguration());
        BigDecimal grossSalary = new BigDecimal("2500.00");

        // Act
        PayslipResult result = engine.calculate(grossSalary);

        // Assert
        assertThat(result.contribution()).isEqualByComparingTo("250.00");
        assertThat(result.tax()).isEqualByComparingTo("450.00");
        assertThat(result.netPay()).isEqualByComparingTo("1800.00");
    }

    @Test
    void taxesSalaryJustBelowTheFirstBracketBoundaryAtTheFirstRate() {
        // Arrange
        PayrollRulesEngine engine = new PayrollRulesEngine(defaultConfiguration());

        // Act
        PayslipResult result = engine.calculate(new BigDecimal("999.90"));

        // Assert
        assertThat(result.tax()).isEqualByComparingTo("99.99");
    }

    @Test
    void taxesSalaryExactlyAtTheFirstBracketBoundaryAtTheFirstRate() {
        // Arrange
        PayrollRulesEngine engine = new PayrollRulesEngine(defaultConfiguration());

        // Act
        PayslipResult result = engine.calculate(new BigDecimal("1000.00"));

        // Assert
        assertThat(result.tax()).isEqualByComparingTo("100.00");
    }

    @Test
    void taxesOnlyTheAmountAboveTheFirstBracketBoundaryAtTheNextRate() {
        // Arrange
        PayrollRulesEngine engine = new PayrollRulesEngine(defaultConfiguration());

        // Act
        PayslipResult result = engine.calculate(new BigDecimal("1000.10"));

        // Assert
        assertThat(result.tax()).isEqualByComparingTo("100.02");
    }

    @Test
    void appliesEachProgressiveRateOnlyToTheSalaryInsideItsBracket() {
        // Arrange
        PayrollRulesEngine engine = new PayrollRulesEngine(defaultConfiguration());

        // Act
        PayslipResult result = engine.calculate(new BigDecimal("2500.00"));

        // Assert
        assertThat(result.tax()).isEqualByComparingTo("450.00");
    }

    @Test
    void roundsMoneyToTwoPlacesUsingHalfUpAndKeepsTheNetEqualToGrossLessDeductions() {
        // Arrange
        PayrollRulesConfig config = new PayrollRulesConfig(
                new BigDecimal("0.075"),
                List.of(new TaxBracket(
                        new BigDecimal("0.00"),
                        null,
                        new BigDecimal("0.125"))));
        PayrollRulesEngine engine = new PayrollRulesEngine(config);

        // Act
        PayslipResult result = engine.calculate(new BigDecimal("100.07"));

        // Assert
        assertThat(result.contribution()).isEqualByComparingTo("7.51");
        assertThat(result.tax()).isEqualByComparingTo("12.51");
        assertThat(result.netPay()).isEqualByComparingTo("80.05");
        assertThat(result.lines()).allSatisfy(line ->
                assertThat(line.amount().scale()).isEqualTo(2));
        assertThat(result.grossSalary()
                .subtract(result.contribution())
                .subtract(result.tax()))
                .isEqualByComparingTo(result.netPay());
    }

    @Test
    void rejectsNegativeGrossSalaryWithAClearException() {
        // Arrange
        PayrollRulesEngine engine = new PayrollRulesEngine(defaultConfiguration());

        // Act / Assert
        assertThatIllegalArgumentException()
                .isThrownBy(() -> engine.calculate(new BigDecimal("-0.01")));
    }

    @Test
    void rejectsNullGrossSalaryWithAClearException() {
        // Arrange
        PayrollRulesEngine engine = new PayrollRulesEngine(defaultConfiguration());

        // Act / Assert
        assertThatIllegalArgumentException()
                .isThrownBy(() -> engine.calculate(null));
    }

    @Test
    void includesARuleIdAndTheInputsUsedOnEveryResultLine() {
        // Arrange
        PayrollRulesEngine engine = new PayrollRulesEngine(defaultConfiguration());

        // Act
        PayslipResult result = engine.calculate(new BigDecimal("2500.00"));

        // Assert
        assertThat(result.lines()).isNotEmpty().allSatisfy(line -> {
            assertThat(line.ruleId()).isNotBlank();
            assertThat(line.inputs()).isNotEmpty();
        });
    }

    @Test
    void rejectsAnUnboundedBracketBeforeTheLastBracketWithAClearMessage() {
        // Arrange
        List<TaxBracket> brackets = List.of(
                new TaxBracket(
                        new BigDecimal("0.00"),
                        null,
                        new BigDecimal("0.10")),
                new TaxBracket(
                        new BigDecimal("1000.00"),
                        null,
                        new BigDecimal("0.20")));

        // Act / Assert
        assertThatIllegalArgumentException()
                .isThrownBy(() -> new PayrollRulesConfig(
                        new BigDecimal("0.05"),
                        brackets))
                .withMessage("Only the last tax bracket may have a null upper bound");
    }

    @Test
    void acceptsASingleOpenEndedTaxBracket() {
        // Arrange
        PayrollRulesConfig config = new PayrollRulesConfig(
                new BigDecimal("0.05"),
                List.of(new TaxBracket(
                        new BigDecimal("0.00"),
                        null,
                        new BigDecimal("0.20"))));
        PayrollRulesEngine engine = new PayrollRulesEngine(config);

        // Act
        PayslipResult result = engine.calculate(new BigDecimal("1500.00"));

        // Assert
        assertThat(result.contribution()).isEqualByComparingTo("75.00");
        assertThat(result.tax()).isEqualByComparingTo("300.00");
        assertThat(result.netPay()).isEqualByComparingTo("1125.00");
    }

    @Test
    void rejectsConfigurationWithoutTaxBracketsWithAClearMessage() {
        // Arrange
        List<TaxBracket> brackets = List.of();

        // Act / Assert
        assertThatIllegalArgumentException()
                .isThrownBy(() -> new PayrollRulesConfig(
                        new BigDecimal("0.05"),
                        brackets))
                .withMessage("At least one tax bracket is required");
    }

    @Test
    void rejectsNullTaxBracketListWithIllegalArgumentException() {
        // Arrange
        BigDecimal contributionRate = new BigDecimal("0.05");

        // Act / Assert
        assertThatThrownBy(() -> new PayrollRulesConfig(contributionRate, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("At least one tax bracket is required");
    }

    @Test
    void calculatesUsingTheRatesAndBracketsFromTheProvidedConfiguration() {
        // Arrange
        PayrollRulesConfig customConfig = new PayrollRulesConfig(
                new BigDecimal("0.05"),
                List.of(
                        new TaxBracket(
                                new BigDecimal("0.00"),
                                new BigDecimal("1000.00"),
                                new BigDecimal("0.10")),
                        new TaxBracket(
                                new BigDecimal("1000.00"),
                                null,
                                new BigDecimal("0.20"))));
        PayrollRulesEngine engine = new PayrollRulesEngine(customConfig);

        // Act
        PayslipResult result = engine.calculate(new BigDecimal("1500.00"));

        // Assert
        assertThat(result.contribution()).isEqualByComparingTo("75.00");
        assertThat(result.tax()).isEqualByComparingTo("200.00");
        assertThat(result.netPay()).isEqualByComparingTo("1225.00");
    }

    private PayrollRulesConfig defaultConfiguration() {
        return new PayrollRulesConfig(
                new BigDecimal("0.10"),
                List.of(
                        new TaxBracket(
                                new BigDecimal("0.00"),
                                new BigDecimal("1000.00"),
                                new BigDecimal("0.10")),
                        new TaxBracket(
                                new BigDecimal("1000.00"),
                                new BigDecimal("2000.00"),
                                new BigDecimal("0.20")),
                        new TaxBracket(
                                new BigDecimal("2000.00"),
                                null,
                                new BigDecimal("0.30"))));
    }
}
