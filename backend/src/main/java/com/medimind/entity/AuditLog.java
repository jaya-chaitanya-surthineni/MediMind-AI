package com.medimind.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "audit_logs", indexes = @Index(name = "idx_audit_user", columnList = "userId, createdAt"))
@Getter @Setter @NoArgsConstructor
public class AuditLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private Long userId;
    @Column(nullable = false, length = 60) private String action;
    @Column(length = 60) private String entityType;
    private Long entityId;
    @Column(length = 300) private String detail;
    @Column(nullable = false) private Instant createdAt = Instant.now();
}
