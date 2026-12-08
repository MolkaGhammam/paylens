package com.molka.paylens.payroll;

import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.MessageFormat;
import java.util.Locale;
import java.util.ResourceBundle;

/**
 * Payslip wording in English, French or Arabic. Amounts always use Western digits, as on
 * Tunisian payslips; French uses its own grouping and decimal separators.
 */
final class Wording {

    private static final String BUNDLE = "payroll.wording";
    private static final Locale FRENCH = Locale.FRENCH;
    private static final Locale ARABIC = Locale.forLanguageTag("ar");

    private final Locale locale;
    private final ResourceBundle texts;
    private final DecimalFormatSymbols symbols;

    Wording(Locale requested) {
        this.locale = supported(requested);
        this.texts = ResourceBundle.getBundle(BUNDLE, locale,
                ResourceBundle.Control.getNoFallbackControl(ResourceBundle.Control.FORMAT_PROPERTIES));
        this.symbols = DecimalFormatSymbols.getInstance(locale == FRENCH ? FRENCH : Locale.ENGLISH);
    }

    static Locale supported(Locale requested) {
        String language = requested == null ? "" : requested.getLanguage();
        if (language.equals("fr")) {
            return FRENCH;
        }
        if (language.equals("ar")) {
            return ARABIC;
        }
        return Locale.ENGLISH;
    }

    String text(String key, Object... arguments) {
        String pattern = texts.getString(key);
        return arguments.length == 0 ? pattern.replace("''", "'") : new MessageFormat(pattern, locale).format(arguments);
    }

    String money(BigDecimal amount) {
        DecimalFormat format = new DecimalFormat("#,##0", symbols);
        int scale = Math.max(0, amount.scale());
        format.setMinimumFractionDigits(scale);
        format.setMaximumFractionDigits(scale);
        return format.format(amount);
    }

    String percent(BigDecimal rate) {
        String value = rate.movePointRight(2).stripTrailingZeros().toPlainString();
        if (locale == FRENCH) {
            return value.replace('.', ',') + " %";
        }
        return value + "%";
    }
}
