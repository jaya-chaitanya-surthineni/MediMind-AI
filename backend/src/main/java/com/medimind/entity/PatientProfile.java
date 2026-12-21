package com.medimind.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "patient_profiles")
@Getter @Setter @NoArgsConstructor
public class PatientProfile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true) private User user;
    private LocalDate dateOfBirth;
    @Column(length = 30) private String sex;
    @Column(length = 4000) private String medicalHistory;
    @Column(length = 4000) private String medications;
    @Column(length = 2000) private String allergies;
    @Column(length = 120) private String emergencyContactName;
    @Column(length = 40) private String emergencyContactPhone;
    @Column(nullable = false) private Instant updatedAt = Instant.now();
}
