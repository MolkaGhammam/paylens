package com.molka.paylens.payroll;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(PayrollRuleProperties.class)
public class PayrollConfiguration {

    @Bean
    PayrollRulesEngine payrollRulesEngine(PayrollRuleProperties properties) {
        PayrollRulesConfig rulesConfig = new PayrollRulesConfig(
                properties.getContributionRate(),
                properties.getTaxBrackets());
        return new PayrollRulesEngine(rulesConfig);
    }
}
