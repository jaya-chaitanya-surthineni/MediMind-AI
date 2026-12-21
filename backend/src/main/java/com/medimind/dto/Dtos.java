package com.medimind.dto;

import com.medimind.ai.AiModels.*;
import com.medimind.entity.*;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class Dtos {
    private Dtos() {}

    private static final String PW = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$";
    private static final String PW_MSG = "Password must be 8-72 characters and include a letter and a number.";

    // ---- auth / account
    public record RegisterRequest(@NotBlank @Email @Size(max = 190) String email,
                                  @NotBlank @Pattern(regexp = PW, message = PW_MSG) String password,
                                  @NotBlank @Size(max = 120) String fullName,
                                  boolean consent, boolean aiConsent) {}
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record UserDto(Long id, String email, String fullName, Role role, boolean aiProcessingConsent, Instant consentAcceptedAt) {}
    public record AuthResponse(String token, UserDto user) {}
    public record AccountUpdate(@NotBlank @Size(max = 120) String fullName) {}
    public record PasswordChange(@NotBlank String currentPassword, @NotBlank @Pattern(regexp = PW, message = PW_MSG) String newPassword) {}
    public record PrivacyUpdate(boolean aiProcessingConsent) {}
    public record DeleteAccountRequest(@NotBlank String password) {}
    public record AuditDto(String action, String entityType, Long entityId, String detail, Instant createdAt) {}
    public record AdminStats(long users, long documents, long parameters) {}

    // ---- profile
    public record ProfileDto(@Past LocalDate dateOfBirth, @Size(max = 30) String sex,
                             @Size(max = 4000) String medicalHistory, @Size(max = 4000) String medications,
                             @Size(max = 2000) String allergies, @Size(max = 120) String emergencyContactName,
                             @Size(max = 40) String emergencyContactPhone) {}

    // ---- documents
    public record DocumentDto(Long id, String title, DocumentType docType, String originalFilename, String contentType,
                              long sizeBytes, ProcessingStatus status, String statusMessage, LocalDate reportDate,
                              Instant uploadedAt, Integer pageCount, long parameterCount, long abnormalCount,
                              boolean hasSummary, boolean hasFile) {}
    public record ParameterDto(Long id, Long documentId, String name, String normalizedName, double value, String unit,
                               Double refLow, Double refHigh, ParamStatus status, int page, LocalDate measuredOn, String sourceLine) {}
    public record SummaryDto(Long id, Long documentId, String summary, List<Term> terms, List<Explanation> abnormalExplanations,
                             String uncertainty, SummarySource source, boolean simulated, String model, String fallbackReason,
                             Instant createdAt) {}
    public record AnalysisDto(DocumentDto document, SummaryDto summary, List<ParameterDto> parameters,
                              List<String> pages, String extractionMethod) {}

    // ---- trends / dashboard
    public record TrendPoint(LocalDate date, double value, String unit, Double refLow, Double refHigh,
                             ParamStatus status, Long documentId, int page) {}
    public record TrendSeries(String name, String normalizedName, String unit, boolean unitsConsistent,
                              List<TrendPoint> points, Double delta, Double percentChange, ParamStatus latestStatus,
                              Double refLow, Double refHigh) {}
    public record TrendOption(String name, String normalizedName, long count, ParamStatus latestStatus) {}
    public record SummarySnippet(Long documentId, String title, String snippet, SummarySource source, Instant createdAt) {}
    public record DashboardDto(long totalDocuments, long processedDocuments, long totalParameters, long abnormalCount,
                               List<DocumentDto> recentDocuments, List<ParameterDto> attention,
                               List<ParameterDto> overview, List<SummarySnippet> recentSummaries,
                               List<TrendSeries> trendPreview) {}

    // ---- chat
    public record ChatSendRequest(Long sessionId, @NotBlank @Size(max = 1000) String message) {}
    public record ChatSessionDto(Long id, String title, Instant createdAt) {}
    public record ChatMessageDto(Long id, MessageRole role, String content, List<SourceRef> sources, boolean simulated, Instant createdAt) {}
    public record ChatReplyDto(Long sessionId, ChatMessageDto userMessage, ChatMessageDto assistantMessage) {}
}
