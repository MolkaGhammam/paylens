package com.molka.paylens;

import java.util.List;
import java.util.Locale;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

/**
 * The interface sends the reader's language in Accept-Language. Anything other than
 * English, French or Arabic falls back to English, never to the server's own locale.
 */
@Configuration
public class LanguageConfiguration {

    @Bean
    LocaleResolver localeResolver() {
        AcceptHeaderLocaleResolver resolver = new AcceptHeaderLocaleResolver();
        resolver.setSupportedLocales(List.of(Locale.ENGLISH, Locale.FRENCH, Locale.forLanguageTag("ar")));
        resolver.setDefaultLocale(Locale.ENGLISH);
        return resolver;
    }
}
