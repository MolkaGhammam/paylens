package com.molka.paylens.seed;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.EnableScheduling;

@Configuration
@Profile({"dev", "demo"})
@ConditionalOnProperty(name = "paylens.demo-seed.enabled", havingValue = "true")
@EnableScheduling
public class DemoConfiguration {
}
