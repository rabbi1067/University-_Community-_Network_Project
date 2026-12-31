package edu.ucn.event;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.db.PgTime;
import edu.ucn.platform.error.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * OCP extension for Event Admin CRUD (Edit, Delete, Cover Update, Attendees Report).
 * Leaves EventController/EventService untouched for clean regression safety.
 */
@RestController
@RequestMapping("/api/v1/events")
public class EventAdminController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record UpdateEventRequest(
            @Size(max = 200) String title,
            @Size(max = 200) String venue,
            @Size(max = 4000) String description,
            @Size(max = 600) String guests,
            @Size(max = 600) String highlights,
            Integer capacity,
            String status,
            Instant startsAt,
            Instant endsAt,
            @Size(max = 7_000_000) String coverImageUrl
    ) {}

    public record AttendeeDto(UUID id, UUID eventId, UUID userId, String fullName, String email, String phone, String status) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public EventAdminController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @PatchMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> update(@PathVariable UUID id, @Valid @RequestBody UpdateEventRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = findEventScope(id);
        scopeAuth.requirePermission(actorId, "EVENT_MANAGE", assocId);

        jdbc.sql("""
                UPDATE events
                SET title = COALESCE(:title, title),
                    venue = COALESCE(:venue, venue),
                    description = COALESCE(:description, description),
                    guests = COALESCE(:guests, guests),
                    highlights = COALESCE(:highlights, highlights),
                    capacity = COALESCE(:cap, capacity),
                    status = COALESCE(:status, status),
                    starts_at = COALESCE(:startsAt, starts_at),
                    ends_at = COALESCE(:endsAt, ends_at),
                    cover_image_url = COALESCE(:cover, cover_image_url),
                    version = version + 1,
                    updated_at = now()
                WHERE id = :id
                """)
                .param("title", blankToNull(req.title()))
                .param("venue", blankToNull(req.venue()))
                .param("description", blankToNull(req.description()))
                .param("guests", blankToNull(req.guests()))
                .param("highlights", blankToNull(req.highlights()))
                .param("cap", req.capacity())
                .param("status", blankToNull(req.status()))
                .param("startsAt", req.startsAt() != null ? PgTime.toUtc(req.startsAt()) : null)
                .param("endsAt", req.endsAt() != null ? PgTime.toUtc(req.endsAt()) : null)
                .param("cover", blankToNull(req.coverImageUrl()))
                .param("id", id)
                .update();

        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "EVENT_UPDATED", "EVENT", id, blankToNull(req.title()));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = findEventScope(id);
        scopeAuth.requirePermission(actorId, "EVENT_MANAGE", assocId);

        String title = jdbc.sql("SELECT title FROM events WHERE id = :id").param("id", id).query(String.class).optional().orElse("Event");
        jdbc.sql("DELETE FROM events WHERE id = :id").param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "EVENT_DELETED", "EVENT", id, title);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/registrations")
    public List<AttendeeDto> listAttendees(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = findEventScope(id);
        scopeAuth.requirePermission(actorId, "EVENT_MANAGE", assocId);

        return jdbc.sql("""
                SELECT r.id, r.event_id, r.user_id, sp.display_name, u.normalized_email, sp.phone, r.status
                FROM event_registrations r
                JOIN users u ON u.id = r.user_id
                LEFT JOIN student_profiles sp ON sp.user_id = r.user_id
                WHERE r.event_id = :eventId
                ORDER BY r.registered_at DESC
                LIMIT 200
                """)
                .param("eventId", id)
                .query((rs, row) -> new AttendeeDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("event_id", UUID.class),
                        rs.getObject("user_id", UUID.class),
                        rs.getString("display_name"),
                        rs.getString("normalized_email"),
                        rs.getString("phone"),
                        rs.getString("status")
                ))
                .list();
    }

    private UUID findEventScope(UUID id) {
        return jdbc.sql("SELECT association_id FROM events WHERE id = :id")
                .param("id", id)
                .query((rs, r) -> rs.getObject("association_id", UUID.class))
                .optional()
                .orElseThrow(() -> ApiException.notFound("EVENT_NOT_FOUND", "Event not found."));
    }

    private String blankToNull(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }
}
