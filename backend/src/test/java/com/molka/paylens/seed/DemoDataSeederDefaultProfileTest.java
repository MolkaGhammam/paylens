package com.molka.paylens.seed;

import static org.assertj.core.api.Assertions.assertThat;

import java.security.SecureRandom;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(properties = "paylens.demo-seed.enabled=true")
class DemoDataSeederDefaultProfileTest {
    @Autowired private ApplicationContext context;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        registry.add("paylens.jwt.secret", () -> Base64.getEncoder().encodeToString(bytes));
    }

    @Test
    void seederIsAbsentWithoutDevProfile() {
        assertThat(context.containsBean("demoDataSeeder")).isFalse();
    }
}
