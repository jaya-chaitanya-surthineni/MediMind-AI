package com.medimind;

import com.medimind.config.AppProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(AppProperties.class)
public class MediMindApplication {
    public static void main(String[] args) {
        SpringApplication.run(MediMindApplication.class, args);
    }
}
