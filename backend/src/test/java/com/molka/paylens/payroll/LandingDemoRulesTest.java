package com.molka.paylens.payroll;

import static org.assertj.core.api.Assertions.assertThat;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Properties;
import org.junit.jupiter.api.Test;

class LandingDemoRulesTest {
    @Test
    void landingExampleMatchesConfiguredPayrollRules() throws IOException {
        Properties properties = new Properties();
        try (var input = Files.newInputStream(Path.of("src/main/resources/application.properties"))) {
            properties.load(input);
        }
        assertThat(properties.getProperty("paylens.rules.contribution-rate")).isEqualTo("0.10");
        assertThat(properties.getProperty("paylens.rules.tax-brackets[0].lower-bound")).isEqualTo("0");
        assertThat(properties.getProperty("paylens.rules.tax-brackets[0].upper-bound")).isEqualTo("1000");
        assertThat(properties.getProperty("paylens.rules.tax-brackets[0].rate")).isEqualTo("0.05");
        assertThat(properties.getProperty("paylens.rules.tax-brackets[1].lower-bound")).isEqualTo("1000");
        assertThat(properties.getProperty("paylens.rules.tax-brackets[1].upper-bound")).isEqualTo("5000");
        assertThat(properties.getProperty("paylens.rules.tax-brackets[1].rate")).isEqualTo("0.10");
        assertThat(properties.getProperty("paylens.rules.tax-brackets[2].lower-bound")).isEqualTo("5000");
        assertThat(properties.getProperty("paylens.rules.tax-brackets[2].upper-bound")).isNull();
        assertThat(properties.getProperty("paylens.rules.tax-brackets[2].rate")).isEqualTo("0.15");
        var config = new PayrollRulesConfig(new BigDecimal(properties.getProperty("paylens.rules.contribution-rate")),
                List.of(new TaxBracket(new BigDecimal("0"), new BigDecimal("1000"), new BigDecimal("0.05")),
                        new TaxBracket(new BigDecimal("1000"), new BigDecimal("5000"), new BigDecimal("0.10")),
                        new TaxBracket(new BigDecimal("5000"), null, new BigDecimal("0.15"))));
        var result = new PayrollRulesEngine(config).calculate(new BigDecimal("3000.00"));
        assertThat(result.contribution()).isEqualByComparingTo("300.00");
        assertThat(result.tax()).isEqualByComparingTo("250.00");
        assertThat(result.contribution().add(result.tax())).isEqualByComparingTo("550.00");
        assertThat(result.netPay()).isEqualByComparingTo("2450.00");
        assertThat(result.lines().stream().filter(line -> line.ruleId().startsWith("TAX_BRACKET_"))
                .map(PayrollLine::amount).toList()).containsExactly(new BigDecimal("50.00"), new BigDecimal("200.00"), new BigDecimal("0.00"));
    }
}
