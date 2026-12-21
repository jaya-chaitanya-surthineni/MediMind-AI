
package com.medimind.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Data
@ConfigurationProperties(prefix = "app")
public class AppProperties {
    private Jwt jwt = new Jwt();

    private Openai openai = new Openai();
    private Gemini gemini = new Gemini();

    private Tesseract tesseract = new Tesseract();
    private String storageDir = "./data/uploads";
    private boolean seedDemo = true;
   private String corsOrigins = "http://localhost:5174";

    @Data
    public static class Jwt {
        private String secret = "";
        private long expirationMinutes = 120;
    }

    @Data
    public static class Openai {
        private String apiKey = "";
        private String model = "gpt-4o-mini";
        private String baseUrl = "https://api.openai.com/v1";
    }

    @Data
    public static class Gemini {
        private String apiKey = "";
        private String model = "gemini-3.5-flash-lite";
        private String baseUrl = "https://generativelanguage.googleapis.com/v1beta";
    }

    @Data
    public static class Tesseract {
        private String dataPath = "";
        private String language = "eng";
    }
}
