package com.medimind.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** Raw extracted text; pages are separated by the form-feed character (\f). */
@Entity
@Table(name = "extracted_medical_data")
@Getter @Setter @NoArgsConstructor
public class ExtractedMedicalData {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "document_id", nullable = false, unique = true) private MedicalDocument document;
    @Lob @Column(nullable = false) private String rawText;
    @Column(nullable = false, length = 30) private String extractionMethod;
    private int pageCount;
    @Column(nullable = false) private Instant createdAt = Instant.now();
}
