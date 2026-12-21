package com.medimind.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "ai_summaries", indexes = @Index(name = "idx_summaries_user", columnList = "user_id, createdAt"))
@Getter @Setter @NoArgsConstructor
public class AiSummary {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "document_id", nullable = false) private MedicalDocument document;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id", nullable = false) private User user;
    @Lob @Column(nullable = false) private String summaryText;
    @Lob private String termsJson;
    @Lob private String abnormalJson;
    @Lob private String uncertainty;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private SummarySource source;
    @Column(length = 80) private String model;
    @Column(length = 250) private String fallbackReason;
    @Column(nullable = false) private Instant createdAt = Instant.now();
}
