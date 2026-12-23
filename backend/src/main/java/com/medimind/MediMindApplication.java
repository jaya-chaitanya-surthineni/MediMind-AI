
package com.medimind;

import com.medimind.config.AppProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;

@SpringBootApplication
@EnableConfigurationProperties(AppProperties.class)
public class MediMindApplication {

    public static void main(String[] args) {
        SpringApplication.run(MediMindApplication.class, args);
    }

    @Bean
    ApplicationRunner databaseDiagnostics(Environment env) {
        return args -> {
            String url = env.getProperty("spring.datasource.url", "");
            String username = env.getProperty("spring.datasource.username", "");
            String password = env.getProperty("spring.datasource.password", "");

            String host = url.replaceFirst("^jdbc:mysql://", "")
                    .split("[/:?]")[0];

            System.out.println("===== DATABASE DIAGNOSTICS =====");
            System.out.println("DB host: " + host);
            System.out.println("DB username: " + username);
            System.out.println("DB password present: " + !password.isEmpty());
            System.out.println("DB password length: " + password.length());
            System.out.println("================================");
        };
    }
}
