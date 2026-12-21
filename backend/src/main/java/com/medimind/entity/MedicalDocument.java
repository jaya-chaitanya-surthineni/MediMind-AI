package com.medimind.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "medical_documents", indexes = {
        @Index(name = "idx_docs_user", columnList = "user_id"),
        @Index(name = "idx_docs_user_date", columnList = "user_id, reportDate")})
@Getter @Setter @NoArgsConstructor
public class MedicalDocument {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id", nullable = false) private User user;
    @Column(nullable = false, length = 200) private String title;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30) private DocumentType docType = DocumentType.LAB_REPORT;
    @Column(length = 200) private String originalFilename;
    @Column(length = 100) private String storedFilename;   // null for built-in demo reports
    @Column(length = 100) private String contentType;
    private long sizeBytes;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private ProcessingStatus status = ProcessingStatus.UPLOADED;
    @Column(length = 300) private String statusMessage;
    private LocalDate reportDate;
    private Integer pageCount;
    @Column(nullable = false) private Instant uploadedAt = Instant.now();
}
