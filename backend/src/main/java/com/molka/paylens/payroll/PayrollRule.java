package com.molka.paylens.payroll;

import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Arrays;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * The single source of truth for payroll rule IDs, their labels, their kind and their
 * plain-language explanation. Explanations are derived from the inputs stored with each
 * payslip line, so they always describe the calculation that was actually persisted.
 */
public enum PayrollRule {

    GROSS_SALARY("GROSS_SALARY_INPUT", PayrollLineKind.GROSS) {
        @Override
        String label(String ruleId) {
            return "Gross salary";
        }

        @Override
        String explain(Map<String, BigDecimal> inputs) {
            return "Your salary for this period, before anything is taken out.";
        }
    },

    FLAT_CONTRIBUTION("FLAT_CONTRIBUTION", PayrollLineKind.CONTRIBUTION) {
        @Override
        String label(String ruleId) {
            return "Flat contribution";
        }

        @Override
        String explain(Map<String, BigDecimal> inputs) {
            BigDecimal gross = inputs.get("grossSalary");
            BigDecimal rate = inputs.get("rate");
            if (gross == null || rate == null) {
                return "A contribution deducted from your gross salary.";
            }
            return percent(rate) + " of your gross salary (" + money(gross)
                    + ") is paid as a contribution.";
        }
    },

    TAX_BRACKET("TAX_BRACKET_", PayrollLineKind.TAX) {
        @Override
        String label(String ruleId) {
            return "Tax bracket " + ruleId.substring(id.length());
        }

        @Override
        boolean matches(String ruleId) {
            return ruleId.startsWith(id) && ruleId.length() > id.length();
        }

        @Override
        String explain(Map<String, BigDecimal> inputs) {
            BigDecimal lower = inputs.get("lowerBound");
            BigDecimal upper = inputs.get("upperBound");
            BigDecimal taxable = inputs.get("taxableAmount");
            BigDecimal rate = inputs.get("rate");
            if (lower == null || taxable == null || rate == null) {
                return "Tax on one band of your salary.";
            }
            String band = upper == null
                    ? "above " + money(lower)
                    : "between " + money(lower) + " and " + money(upper);
            if (taxable.signum() == 0) {
                String reach = upper == null ? band : "from " + money(lower) + " to " + money(upper);
                return "Your salary does not reach this band (" + reach + "), so no tax is due here.";
            }
            return "The part of your salary " + band + " (" + money(atLeastCents(taxable))
                    + ") is taxed at " + percent(rate) + ".";
        }
    },

    NET_PAY("NET_PAY_TOTAL", PayrollLineKind.NET) {
        @Override
        String label(String ruleId) {
            return "Net pay";
        }

        @Override
        String explain(Map<String, BigDecimal> inputs) {
            BigDecimal gross = inputs.get("grossSalary");
            BigDecimal contribution = inputs.get("contribution");
            BigDecimal tax = inputs.get("tax");
            if (gross == null || contribution == null || tax == null) {
                return "What remains after contributions and tax.";
            }
            return "Your gross salary (" + money(gross) + ") minus your contribution ("
                    + money(contribution) + ") and tax (" + money(tax) + ").";
        }
    };

    final String id;
    private final PayrollLineKind kind;

    PayrollRule(String id, PayrollLineKind kind) {
        this.id = id;
        this.kind = kind;
    }

    abstract String label(String ruleId);

    abstract String explain(Map<String, BigDecimal> inputs);

    boolean matches(String ruleId) {
        return id.equals(ruleId);
    }

    /** Rule ID for a fixed rule. Tax brackets use {@link #taxBracketId(int)}. */
    public String ruleId() {
        if (this == TAX_BRACKET) {
            throw new IllegalStateException("Tax bracket IDs need a bracket number");
        }
        return id;
    }

    public static String taxBracketId(int bracketNumber) {
        return TAX_BRACKET.id + bracketNumber;
    }

    public static Optional<PayrollRule> find(String ruleId) {
        return Arrays.stream(values()).filter(rule -> rule.matches(ruleId)).findFirst();
    }

    /** Label stored with a new payslip line. Unknown IDs are a programming error. */
    public static String labelFor(String ruleId) {
        return find(ruleId)
                .map(rule -> rule.label(ruleId))
                .orElseThrow(() -> new IllegalArgumentException("Unrecognized payroll rule: " + ruleId));
    }

    public static PayrollLineKind kindOf(String ruleId) {
        return find(ruleId).map(rule -> rule.kind).orElse(PayrollLineKind.OTHER);
    }

    /** Plain-language explanation, or {@code null} for a rule PayLens no longer knows. */
    public static String explain(String ruleId, Map<String, BigDecimal> inputs) {
        return find(ruleId).map(rule -> rule.explain(inputs)).orElse(null);
    }

    private static String money(BigDecimal amount) {
        DecimalFormat format = new DecimalFormat("#,##0", DecimalFormatSymbols.getInstance(Locale.ENGLISH));
        int scale = Math.max(0, amount.scale());
        format.setMinimumFractionDigits(scale);
        format.setMaximumFractionDigits(scale);
        return format.format(amount);
    }

    // The taxed amount takes its scale from the configured band limits, which may have no decimals.
    private static BigDecimal atLeastCents(BigDecimal amount) {
        return amount.scale() < 2 ? amount.setScale(2) : amount;
    }

    private static String percent(BigDecimal rate) {
        return rate.movePointRight(2).stripTrailingZeros().toPlainString() + "%";
    }
}
