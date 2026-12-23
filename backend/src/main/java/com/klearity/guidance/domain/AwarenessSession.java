package com.klearity.guidance.domain;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "awareness_sessions", indexes = {@Index(name = "idx_awareness_start", columnList = "starts_at")})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AwarenessSession {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, length = 180) private String title;
    @Column(columnDefinition = "TEXT") private String description;
    @Column(name = "starts_at", nullable = false) private Instant startsAt;
    @Column(name = "ends_at") private Instant endsAt;
    @Column(name = "meeting_id", nullable = false, unique = true, length = 80)
    @Builder.Default private String meetingId = UUID.randomUUID().toString();
    @Column(nullable = false) @Builder.Default private boolean published = true;
    @Column(name = "chat_mode", nullable = false, length = 20) @Builder.Default private String chatMode = "ALL";
    @Column(name = "created_by", nullable = false) private Long createdBy;
    @Column(name = "created_at", nullable = false) @Builder.Default private Instant createdAt = Instant.now();
}
