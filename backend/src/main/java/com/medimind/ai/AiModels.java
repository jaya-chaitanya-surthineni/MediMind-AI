package com.medimind.ai;

import com.medimind.entity.ParamStatus;

import java.util.List;

/** Plain data carriers shared by the AI clients, services and DTOs. */
public final class AiModels {
    private AiModels() {}

    public record ParamFact(String name, double value, String unit, Double refLow, Double refHigh, ParamStatus status, int page) {}
    public record Term(String term, String meaning) {}
    public record Explanation(String name, String explanation) {}
    public record SourceRef(Long documentId, String title, Integer page) {}
    public record Excerpt(Long documentId, String title, int page, String text) {}
    public record ChatTurn(String role, String content) {}

    public record SummaryInput(String title, String docType, String text, List<ParamFact> params) {}
    public record SummaryResult(String summary, List<Term> terms, List<Explanation> abnormal, String uncertainty,
                                boolean simulated, String model, String fallbackReason) {}

    public record ChatInput(String question, List<Excerpt> excerpts, List<ChatTurn> history) {}
    public record ChatResult(String answer, List<SourceRef> sources, boolean insufficientInformation,
                             boolean simulated, String model) {}

    public static class AiException extends RuntimeException {
        public AiException(String m) { super(m); }
        public AiException(String m, Throwable c) { super(m, c); }
    }
}
