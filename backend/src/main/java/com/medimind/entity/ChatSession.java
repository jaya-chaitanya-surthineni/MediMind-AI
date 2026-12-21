package com.medimind.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "chat_sessions", indexes = @Index(name = "idx_sessions_user", columnList = "user_id"))
@Getter @Setter @NoArgsConstructor
public class ChatSession {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id", nullable = false) private User user;
    @Column(nullable = false, length = 200) private String title;
    @Column(nullable = false) private Instant createdAt = Instant.now();
}
