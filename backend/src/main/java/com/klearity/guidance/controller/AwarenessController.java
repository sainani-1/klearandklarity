package com.klearity.guidance.controller;

import com.klearity.guidance.domain.AwarenessSession;
import com.klearity.guidance.repository.AwarenessSessionRepository;
import com.klearity.guidance.service.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.nio.charset.StandardCharsets;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;

@RestController @RequiredArgsConstructor
public class AwarenessController {
    private final AwarenessSessionRepository repository;
    private final CurrentUser currentUser;
    @Value("${LIVEKIT_URL:}") private String livekitUrl;
    @Value("${LIVEKIT_API_KEY:}") private String livekitApiKey;
    @Value("${LIVEKIT_API_SECRET:}") private String livekitApiSecret;

    @GetMapping("/api/awareness/sessions")
    public List<Map<String, Object>> sessions() { return repository.findByPublishedTrueOrderByStartsAtAsc().stream().map(this::view).toList(); }

    @GetMapping("/api/admin/awareness/sessions")
    public List<Map<String, Object>> adminSessions() { currentUser.requireAdmin(); return repository.findAllByOrderByStartsAtDesc().stream().map(this::view).toList(); }

    @PostMapping("/api/admin/awareness/sessions")
    public Map<String, Object> create(@RequestBody Map<String, Object> body) {
        currentUser.requireAdmin();
        String title = text(body, "title"), startsAt = text(body, "startsAt"), endsAt = text(body, "endsAt");
        if (title.isBlank()) throw new IllegalArgumentException("A session title is required.");
        if (startsAt.isBlank()) throw new IllegalArgumentException("A start time is required.");
        AwarenessSession session = AwarenessSession.builder().title(title).description(text(body, "description"))
                .startsAt(Instant.parse(startsAt)).endsAt(endsAt.isBlank() ? null : Instant.parse(endsAt))
                .meetingId(UUID.randomUUID().toString()).published(!body.containsKey("published") || Boolean.parseBoolean(String.valueOf(body.get("published"))))
                .chatMode(chatMode(body.get("chatMode")))
                .createdBy(currentUser.id()).build();
        return view(repository.save(session));
    }

    @DeleteMapping("/api/admin/awareness/sessions/{id}")
    public Map<String, Boolean> delete(@PathVariable Long id) { currentUser.requireAdmin(); repository.deleteById(id); return Map.of("deleted", true); }

    @PutMapping("/api/admin/awareness/sessions/{id}/chat-mode")
    public Map<String, String> chatMode(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        currentUser.requireAdmin();
        AwarenessSession session = repository.findById(id).orElseThrow(() -> new IllegalArgumentException("Session not found."));
        String mode = chatMode(body.get("chatMode"));
        session.setChatMode(mode);
        repository.save(session);
        return Map.of("chatMode", mode);
    }

    @PostMapping("/api/awareness/meetings/{meetingId}/token")
    public Map<String, String> meetingToken(@PathVariable String meetingId) {
        var user = currentUser.require();
        AwarenessSession session = repository.findByMeetingId(meetingId).orElseThrow(() -> new IllegalArgumentException("Meeting not found."));
        if (livekitApiKey.isBlank() || livekitApiSecret.isBlank() || livekitUrl.isBlank()) {
            throw new IllegalStateException("LiveKit is not configured on the backend.");
        }
        boolean host = user.getRole().name().equals("ADMIN") || user.getRole().name().equals("AWARENESS");
        String token = Jwts.builder().setIssuer(livekitApiKey).setSubject("user-" + user.getId())
                .setIssuedAt(new java.util.Date()).setExpiration(java.util.Date.from(java.time.Instant.now().plusSeconds(21600)))
                .claim("name", user.getFullName()).claim("video", Map.of("roomJoin", true, "room", session.getMeetingId(), "canPublish", true, "canSubscribe", true, "canPublishData", true, "roomAdmin", host))
                .signWith(Keys.hmacShaKeyFor(livekitApiSecret.getBytes(StandardCharsets.UTF_8)), SignatureAlgorithm.HS256).compact();
        return Map.of("token", token, "url", livekitUrl, "meetingId", session.getMeetingId(), "sessionId", String.valueOf(session.getId()), "host", String.valueOf(host), "hostIdentity", "user-" + session.getCreatedBy(), "chatMode", session.getChatMode());
    }

    private static String chatMode(Object value) {
        String mode = value == null ? "ALL" : String.valueOf(value).trim().toUpperCase();
        return switch (mode) { case "ADMIN_ONLY", "DISABLED", "ALL" -> mode; default -> "ALL"; };
    }

    private Map<String, Object> view(AwarenessSession s) { return Map.of("id", s.getId(), "title", s.getTitle(), "description", s.getDescription() == null ? "" : s.getDescription(), "startsAt", s.getStartsAt(), "endsAt", s.getEndsAt() == null ? "" : s.getEndsAt(), "meetingId", s.getMeetingId(), "published", s.isPublished(), "chatMode", s.getChatMode(), "sharePath", "/meeting/" + s.getMeetingId()); }
    private static String text(Map<String, Object> body, String key) { Object value = body.get(key); return value == null ? "" : String.valueOf(value).trim(); }
}
