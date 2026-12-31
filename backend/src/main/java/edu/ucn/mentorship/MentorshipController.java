package edu.ucn.mentorship;

import edu.ucn.platform.error.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * F32 — Senior-Junior Mentorship (opt-in mentors, no self-requests).
 */
@RestController
@RequestMapping("/api/v1")
public class MentorshipController {

    public record MentorDto(UUID userId, String topics, String availability, String bio, String status) {}
    public record MentorProfileRequest(@NotBlank @Size(max = 500) String topics, @NotBlank @Size(max = 120) String availability, @Size(max = 600) String bio) {}
    public record CreateRequest(@NotNull UUID mentorId, @NotBlank @Size(max = 160) String topic, @Size(max = 500) String message) {}

    private final JdbcClient jdbc;

    public MentorshipController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/mentors")
    public List<MentorDto> listMentors() {
        return jdbc.sql("SELECT user_id, topics, availability, bio, status FROM mentor_profiles WHERE status = 'ACTIVE' LIMIT 100")
                .query((rs, row) -> new MentorDto(
                        rs.getObject("user_id", UUID.class), rs.getString("topics"),
                        rs.getString("availability"), rs.getString("bio"), rs.getString("status")
                )).list();
    }

    @GetMapping("/mentorship/requests")
    public List<java.util.Map<String, Object>> listRequests(Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        return jdbc.sql("""
                SELECT mr.id, mr.mentor_id, mr.mentee_id, mr.topic, mr.message, mr.status,
                       COALESCE(sp.display_name, u.normalized_email) AS mentee_name
                FROM mentorship_requests mr
                JOIN users u ON u.id = mr.mentee_id
                LEFT JOIN student_profiles sp ON sp.user_id = mr.mentee_id
                WHERE mr.mentor_id = :u OR mr.mentee_id = :u
                ORDER BY mr.created_at DESC
                LIMIT 100
                """)
                .param("u", actorId)
                .query((rs, r) -> java.util.Map.<String, Object>of(
                        "id", rs.getObject("id", UUID.class),
                        "mentorId", rs.getObject("mentor_id", UUID.class),
                        "menteeId", rs.getObject("mentee_id", UUID.class),
                        "menteeName", String.valueOf(rs.getString("mentee_name")),
                        "topic", String.valueOf(rs.getString("topic")),
                        "message", rs.getString("message") != null ? rs.getString("message") : "",
                        "status", rs.getString("status")
                )).list();
    }

    @PutMapping("/me/mentor-profile")
    @Transactional
    public ResponseEntity<Void> upsertMentor(@Valid @RequestBody MentorProfileRequest req, Authentication auth) {
        jdbc.sql("""
                INSERT INTO mentor_profiles (user_id, topics, availability, bio, status, updated_at)
                VALUES (:u, :t, :a, :b, 'ACTIVE', now())
                ON CONFLICT (user_id) DO UPDATE
                SET topics = EXCLUDED.topics, availability = EXCLUDED.availability, bio = EXCLUDED.bio, updated_at = now()
                """)
                .param("u", UUID.fromString(auth.getName())).param("t", req.topics().trim())
                .param("a", req.availability().trim()).param("b", req.bio()).update();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/mentorship/requests")
    @Transactional
    public ResponseEntity<UUID> requestMentor(@Valid @RequestBody CreateRequest req, Authentication auth) {
        UUID menteeId = UUID.fromString(auth.getName());
        if (menteeId.equals(req.mentorId())) {
            throw ApiException.badRequest("SELF_REQUEST_DENIED", "You cannot request yourself as a mentor.");
        }
        UUID id = jdbc.sql("""
                INSERT INTO mentorship_requests (mentor_id, mentee_id, topic, message)
                VALUES (:mentorId, :menteeId, :topic, :message)
                RETURNING id
                """)
                .param("mentorId", req.mentorId()).param("menteeId", menteeId)
                .param("topic", req.topic().trim()).param("message", req.message())
                .query(UUID.class).single();
        return ResponseEntity.status(HttpStatus.CREATED).body(id);
    }

    @PostMapping("/mentorship/requests/{id}/{action}")
    @Transactional
    public ResponseEntity<Void> decide(@PathVariable UUID id, @PathVariable String action, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        String status = switch (action.toLowerCase()) {
            case "accept" -> "ACCEPTED";
            case "decline" -> "DECLINED";
            case "complete" -> "COMPLETED";
            default -> throw ApiException.badRequest("INVALID_ACTION", "Unsupported mentorship action.");
        };

        int updated = "COMPLETED".equals(status)
                ? jdbc.sql("UPDATE mentorship_requests SET status = 'COMPLETED', decided_at = now() WHERE id = :id AND (mentor_id = :actorId OR mentee_id = :actorId)")
                        .param("id", id).param("actorId", actorId).update()
                : jdbc.sql("UPDATE mentorship_requests SET status = :status, decided_at = now() WHERE id = :id AND mentor_id = :actorId")
                        .param("status", status).param("id", id).param("actorId", actorId).update();
        if (updated == 0) throw ApiException.forbidden("MENTORSHIP_FORBIDDEN", "Not authorized to update this request.");
        return ResponseEntity.noContent().build();
    }
}
