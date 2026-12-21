package com.medimind.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "health_parameters", indexes = {
        @Index(name = "idx_params_user_name_date", columnList = "user_id, normalizedName, measuredOn"),
        @Index(name = "idx_params_document", columnList = "document_id")})
@Getter @Setter @NoArgsConstructor
public class HealthParameter {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id", nullable = false) private User user;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "document_id", nullable = false) private MedicalDocument document;
    @Column(nullable = false, length = 120) private String name;
    @Column(nullable = false, length = 120) private String normalizedName;
    @Column(nullable = false) private double valueNumeric;
    @Column(length = 40) private String unit;
    private Double refLow;
    private Double refHigh;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 10) private ParamStatus status;
    private int pageNumber;
    @Column(length = 500) private String sourceLine;
    @Column(nullable = false) private LocalDate measuredOn;
}
