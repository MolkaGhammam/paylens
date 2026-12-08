package com.molka.paylens.payroll;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * The single source of truth for payroll rule IDs, their labels, their kind and their
 * plain-language explanation. Explanations are derived from the inputs stored with each
 * payslip line, so they always describe the calculation that was actually persisted.
 * Labels and explanations are available in English, French and Arabic.
 */
public enum PayrollRule {

    GROSS_SALARY("GROSS_SALARY_INPUT", PayrollLineKind.GROSS) {
        @Override
        String label(String ruleId, Wording wording) {
            return wording.text("label.gross");
        }

        @Override
        String explain(Map<String, BigDecimal> inputs, Wording wording) {
            return wording.text("explain.gross");
        }
    },

    FLAT_CONTRIBUTION("FLAT_CONTRIBUTION", PayrollLineKind.CONTRIBUTION) {
        @Override
        String label(String ruleId, Wording wording) {
            return wording.text("label.contribution");
        }

        @Override
        String explain(Map<String, BigDecimal> inputs, Wording wording) {
            BigDecimal gross = inputs.get("grossSalary");
            BigDecimal rate = inputs.get("rate");
            if (gross == null || rate == null) {
                return wording.text("explain.contribution.fallback");
            }
            return wording.text("explain.contribution", wording.percent(rate), wording.money(gross));
        }
    },

    TAX_BRACKET("TAX_BRACKET_", PayrollLineKind.TAX) {
        @Override
        String label(String ruleId, Wording wording) {
            return wording.text("label.tax", ruleId.substring(id.length()));
        }

        @Override
        boolean matches(String ruleId) {
            return ruleId.startsWith(id) && ruleId.length() > id.length();
        }

        @Override
        String explain(Map<String, BigDecimal> inputs, Wording wording) {
            BigDecimal lower = inputs.get("lowerBound");
            BigDecimal upper = inputs.get("upperBound");
            BigDecimal taxable = inputs.get("taxableAmount");
            BigDecimal rate = inputs.get("rate");
            if (lower == null || taxable == null || rate == null) {
                return wording.text("explain.tax.fallback");
            }
            String band = upper == null
                    ? wording.text("explain.tax.above", wording.money(lower))
                    : wording.text("explain.tax.between", wording.money(lower), wording.money(upper));
            if (taxable.signum() == 0) {
                String reach = upper == null
                        ? band
                        : wording.text("explain.tax.range", wording.money(lower), wording.money(upper));
                return wording.text("explain.tax.unreached", reach);
            }
            return wording.text("explain.tax.taxed",
                    band, wording.money(atLeastCents(taxable)), wording.percent(rate));
        }
    },

    NET_PAY("NET_PAY_TOTAL", PayrollLineKind.NET) {
        @Override
        String label(String ruleId, Wording wording) {
            return wording.text("label.net");
        }

        @Override
        String explain(Map<String, BigDecimal> inputs, Wording wording) {
            BigDecimal gross = inputs.get("grossSalary");
            BigDecimal contribution = inputs.get("contribution");
            BigDecimal tax = inputs.get("tax");
            if (gross == null || contribution == null || tax == null) {
                return wording.text("explain.net.fallback");
            }
            return wording.text("explain.net",
                    wording.money(gross), wording.money(contribution), wording.money(tax));
        }
    };

    final String id;
    private final PayrollLineKind kind;

    PayrollRule(String id, PayrollLineKind kind) {
        this.id = id;
        this.kind = kind;
    }

    abstract String label(String ruleId, Wording wording);

    abstract String explain(Map<String, BigDecimal> inputs, Wording wording);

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

    /** English label stored with a new payslip line. Unknown IDs are a programming error. */
    public static String labelFor(String ruleId) {
        return find(ruleId)
                .map(rule -> rule.label(ruleId, new Wording(Locale.ENGLISH)))
                .orElseThrow(() -> new IllegalArgumentException("Unrecognized payroll rule: " + ruleId));
    }

    /** Label in the reader's language, or empty for a rule PayLens no longer knows. */
    public static Optional<String> labelFor(String ruleId, Locale locale) {
        return find(ruleId).map(rule -> rule.label(ruleId, new Wording(locale)));
    }

    public static PayrollLineKind kindOf(String ruleId) {
        return find(ruleId).map(rule -> rule.kind).orElse(PayrollLineKind.OTHER);
    }

    public static String explain(String ruleId, Map<String, BigDecimal> inputs) {
        return explain(ruleId, inputs, Locale.ENGLISH);
    }

    /** Plain-language explanation, or {@code null} for a rule PayLens no longer knows. */
    public static String explain(String ruleId, Map<String, BigDecimal> inputs, Locale locale) {
        return find(ruleId).map(rule -> rule.explain(inputs, new Wording(locale))).orElse(null);
    }

    // The taxed amount takes its scale from the configured band limits, which may have no decimals.
    private static BigDecimal atLeastCents(BigDecimal amount) {
        return amount.scale() < 2 ? amount.setScale(2) : amount;
    }
}
