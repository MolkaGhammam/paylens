package com.molka.paylens.payroll;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.util.Locale;
import java.util.Map;
import org.junit.jupiter.api.Test;

class PayrollRuleTest {

    private static final BigDecimal GROSS = new BigDecimal("3000.00");

    @Test
    void everyLineProducedByTheEngineHasALabelAndKind() {
        PayrollRulesEngine engine = new PayrollRulesEngine(new PayrollRulesConfig(
                new BigDecimal("0.10"),
                java.util.List.of(
                        new TaxBracket(BigDecimal.ZERO, new BigDecimal("1000"), new BigDecimal("0.05")),
                        new TaxBracket(new BigDecimal("1000"), null, new BigDecimal("0.10")))));

        for (PayrollLine line : engine.calculate(GROSS).lines()) {
            assertThat(PayrollRule.labelFor(line.ruleId())).isNotBlank();
            assertThat(PayrollRule.kindOf(line.ruleId())).isNotEqualTo(PayrollLineKind.OTHER);
            assertThat(PayrollRule.explain(line.ruleId(), line.inputs())).isNotBlank();
        }
    }

    @Test
    void labelsMatchThoseAlreadyStoredOnExistingPayslips() {
        assertThat(PayrollRule.labelFor("GROSS_SALARY_INPUT")).isEqualTo("Gross salary");
        assertThat(PayrollRule.labelFor("FLAT_CONTRIBUTION")).isEqualTo("Flat contribution");
        assertThat(PayrollRule.labelFor("TAX_BRACKET_2")).isEqualTo("Tax bracket 2");
        assertThat(PayrollRule.labelFor("NET_PAY_TOTAL")).isEqualTo("Net pay");
        assertThatThrownBy(() -> PayrollRule.labelFor("UNKNOWN"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void classifiesLinesSoClientsNeedNoRuleKnowledge() {
        assertThat(PayrollRule.kindOf("GROSS_SALARY_INPUT")).isEqualTo(PayrollLineKind.GROSS);
        assertThat(PayrollRule.kindOf("FLAT_CONTRIBUTION")).isEqualTo(PayrollLineKind.CONTRIBUTION);
        assertThat(PayrollRule.kindOf("TAX_BRACKET_1")).isEqualTo(PayrollLineKind.TAX);
        assertThat(PayrollRule.kindOf("NET_PAY_TOTAL")).isEqualTo(PayrollLineKind.NET);
        assertThat(PayrollRule.kindOf("LEGACY_RULE")).isEqualTo(PayrollLineKind.OTHER);
    }

    @Test
    void explainsContributionWithRateAndBase() {
        assertThat(PayrollRule.explain("FLAT_CONTRIBUTION",
                Map.of("grossSalary", GROSS, "rate", new BigDecimal("0.10"))))
                .isEqualTo("10% of your gross salary (3,000.00) is paid as a contribution.");
    }

    @Test
    void explainsEachTaxBandIncludingOpenAndUnreachedBands() {
        assertThat(PayrollRule.explain("TAX_BRACKET_2", Map.of(
                "lowerBound", new BigDecimal("1000"), "upperBound", new BigDecimal("5000"),
                "taxableAmount", new BigDecimal("2000.00"), "rate", new BigDecimal("0.10"))))
                .isEqualTo("The part of your salary between 1,000 and 5,000 (2,000.00) is taxed at 10%.");
        assertThat(PayrollRule.explain("TAX_BRACKET_3", Map.of(
                "lowerBound", new BigDecimal("5000"),
                "taxableAmount", new BigDecimal("250.00"), "rate", new BigDecimal("0.15"))))
                .isEqualTo("The part of your salary above 5,000 (250.00) is taxed at 15%.");
        assertThat(PayrollRule.explain("TAX_BRACKET_3", Map.of(
                "lowerBound", new BigDecimal("5000"),
                "taxableAmount", new BigDecimal("0.00"), "rate", new BigDecimal("0.15"))))
                .isEqualTo("Your salary does not reach this band (above 5,000), so no tax is due here.");
    }

    @Test
    void showsTaxedAmountsWithCentsEvenWhenBandLimitsHaveNone() {
        assertThat(PayrollRule.explain("TAX_BRACKET_1", Map.of(
                "lowerBound", BigDecimal.ZERO, "upperBound", new BigDecimal("1000"),
                "taxableAmount", new BigDecimal("1000"), "rate", new BigDecimal("0.05"))))
                .isEqualTo("The part of your salary between 0 and 1,000 (1,000.00) is taxed at 5%.");
    }

    @Test
    void explainsNetPayFromItsComponents() {
        assertThat(PayrollRule.explain("NET_PAY_TOTAL", Map.of(
                "grossSalary", GROSS, "contribution", new BigDecimal("300.00"),
                "tax", new BigDecimal("250.00"))))
                .isEqualTo("Your gross salary (3,000.00) minus your contribution (300.00) and tax (250.00).");
    }

    @Test
    void fallsBackWhenStoredInputsAreIncompleteOrTheRuleIsUnknown() {
        assertThat(PayrollRule.explain("FLAT_CONTRIBUTION", Map.of()))
                .isEqualTo("A contribution deducted from your gross salary.");
        assertThat(PayrollRule.explain("LEGACY_RULE", Map.of())).isNull();
    }

    @Test
    void explainsInFrenchWithFrenchNumberFormatting() {
        Locale french = Locale.FRENCH;
        assertThat(PayrollRule.explain("FLAT_CONTRIBUTION",
                Map.of("grossSalary", GROSS, "rate", new BigDecimal("0.10")), french))
                .isEqualTo("10 % de votre salaire brut (3 000,00) est versé en cotisation.");
        assertThat(PayrollRule.explain("TAX_BRACKET_3", Map.of(
                "lowerBound", new BigDecimal("5000"),
                "taxableAmount", new BigDecimal("0.00"), "rate", new BigDecimal("0.15")), french))
                .isEqualTo("Votre salaire n'atteint pas cette tranche (au-delà de 5 000) : aucun impôt n'est dû ici.");
        assertThat(PayrollRule.labelFor("TAX_BRACKET_2", french)).contains("Tranche d'imposition 2");
        assertThat(PayrollRule.labelFor("GROSS_SALARY_INPUT", french)).contains("Salaire brut");
    }

    @Test
    void explainsInArabicWithWesternDigits() {
        Locale arabic = Locale.forLanguageTag("ar");
        assertThat(PayrollRule.explain("FLAT_CONTRIBUTION",
                Map.of("grossSalary", GROSS, "rate", new BigDecimal("0.10")), arabic))
                .isEqualTo("يُدفع 10% من راتبك الخام (3,000.00) كمساهمة.");
        assertThat(PayrollRule.explain("NET_PAY_TOTAL", Map.of(
                "grossSalary", GROSS, "contribution", new BigDecimal("300.00"),
                "tax", new BigDecimal("250.00")), arabic))
                .isEqualTo("راتبك الخام (3,000.00) ناقص مساهمتك (300.00) والضريبة (250.00).");
        assertThat(PayrollRule.labelFor("NET_PAY_TOTAL", arabic)).contains("الراتب الصافي");
    }

    @Test
    void fallsBackToEnglishForOtherLanguagesAndNeverToTheServerLocale() {
        Locale previous = Locale.getDefault();
        try {
            Locale.setDefault(Locale.FRENCH);
            assertThat(PayrollRule.explain("GROSS_SALARY_INPUT", Map.of(), Locale.GERMAN))
                    .isEqualTo("Your salary for this period, before anything is taken out.");
            assertThat(PayrollRule.labelFor("GROSS_SALARY_INPUT", Locale.ENGLISH)).contains("Gross salary");
        } finally {
            Locale.setDefault(previous);
        }
    }
}
