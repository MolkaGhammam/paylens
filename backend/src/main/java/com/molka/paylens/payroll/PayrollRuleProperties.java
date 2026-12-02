package com.molka.paylens.payroll;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "paylens.rules")
public class PayrollRuleProperties {

    private BigDecimal contributionRate;
    private List<TaxBracket> taxBrackets = new ArrayList<>();

    public BigDecimal getContributionRate() {
        return contributionRate;
    }

    public void setContributionRate(BigDecimal contributionRate) {
        this.contributionRate = contributionRate;
    }

    public List<TaxBracket> getTaxBrackets() {
        return taxBrackets;
    }

    public void setTaxBrackets(List<TaxBracket> taxBrackets) {
        this.taxBrackets = taxBrackets;
    }
}
