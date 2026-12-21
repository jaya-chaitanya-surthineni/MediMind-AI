package com.medimind.config;

import com.medimind.extraction.MedicalDataExtractor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class BeanConfig {
    @Bean
    public MedicalDataExtractor medicalDataExtractor() {
        return new MedicalDataExtractor();
    }
}
