package com.metric.platform;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ComponentScan;

@SpringBootApplication
@ComponentScan(basePackages = "com.metric.platform")
public class MetricPlatformApplication {
    public static void main(String[] args) {
        SpringApplication.run(MetricPlatformApplication.class, args);
    }
}
