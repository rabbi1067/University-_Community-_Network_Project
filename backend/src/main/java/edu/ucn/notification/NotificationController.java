package edu.ucn.notification;

import edu.ucn.platform.db.PgTime;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * In-app notifications inbox (strictly scoped to the signed-in recipient).
 */
@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    public record NotificationDto(UUID id, String type, String title, String safeBody, String targetUrl, Instant readAt, Instant createdAt) {}

    private final JdbcClient jdbc;

    public NotificationController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public List<NotificationDto> list(Authentication auth) {
        return jdbc.sql("""
                SELECT id, type, title, safe_body, target_url, read_at, created_at
                FROM notifications
                WHERE recipient_id = :userId
                ORDER BY created_at DESC
                LIMIT 50
                """)
                .param("userId", UUID.fromString(auth.getName()))
                .query((rs, row) -> new NotificationDto(
                        rs.getObject("id", UUID.class),
                        rs.getString("type"),
                        rs.getString("title"),
                        rs.getString("safe_body"),
                        rs.getString("target_url"),
                        PgTime.readInstant(rs, "read_at"),
                        PgTime.readInstant(rs, "created_at")
                ))
                .list();
    }

    @GetMapping("/unread-count")
    public Map<String, Integer> unreadCount(Authentication auth) {
        Integer count = jdbc.sql("SELECT COUNT(1) FROM notifications WHERE recipient_id = :userId AND read_at IS NULL")
                .param("userId", UUID.fromString(auth.getName()))
                .query(Integer.class)
                .single();
        return Map.of("unreadCount", count != null ? count : 0);
    }

    @PostMapping("/{id}/read")
    @Transactional
    public ResponseEntity<Void> markRead(@PathVariable UUID id, Authentication auth) {
        jdbc.sql("UPDATE notifications SET read_at = now() WHERE id = :id AND recipient_id = :userId AND read_at IS NULL")
                .param("id", id)
                .param("userId", UUID.fromString(auth.getName()))
                .update();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/read-all")
    @Transactional
    public ResponseEntity<Void> markAllRead(Authentication auth) {
        jdbc.sql("UPDATE notifications SET read_at = now() WHERE recipient_id = :userId AND read_at IS NULL")
                .param("userId", UUID.fromString(auth.getName()))
                .update();
        return ResponseEntity.noContent().build();
    }
}
