package com.medimind.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "chat_messages", indexes = @Index(name = "idx_messages_session", columnList = "session_id"))
@Getter @Setter @NoArgsConstructor
public class ChatMessage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "session_id", nullable = false) private ChatSession session;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 12) private MessageRole role;
    @Lob @Column(nullable = false) private String content;
    @Lob private String sourcesJson;
    @Column(nullable = false) private boolean simulated;
    @Column(nullable = false) private Instant createdAt = Instant.now();
}
