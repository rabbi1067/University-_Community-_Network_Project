package edu.ucn.event;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.db.PgTime;
import edu.ucn.platform.error.ApiException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Shared Events module with concurrency-safe seat capacity & waitlist promotion.
 * Uses PostgreSQL row-level locking (SELECT ... FOR UPDATE) so two students can never
 * book the final seat at the same time.
 */
@Service
public class EventService {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record EventDto(
            UUID id, UUID associationId, String title, String description, String venue,
            Instant startsAt, Instant endsAt, int capacity, String audience, String status
    ) {}

    public record RegistrationDto(UUID id, UUID eventId, UUID userId, String status, Integer waitlistSequence) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public EventService(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @Transactional(readOnly = true)
    public List<EventDto> listPublic() {
        return jdbc.sql("""
                SELECT id, association_id, title, description, venue, starts_at, ends_at, capacity, audience, status
                FROM events
                WHERE status = 'PUBLISHED' AND audience = 'PUBLIC'
                ORDER BY starts_at ASC
                LIMIT 50
                """)
                .query((rs, row) -> new EventDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("title"),
                        rs.getString("description"),
                        rs.getString("venue"),
                        PgTime.readInstant(rs, "starts_at"),
                        PgTime.readInstant(rs, "ends_at"),
                        rs.getInt("capacity"),
                        rs.getString("audience"),
                        rs.getString("status")
                ))
                .list();
    }

    @Transactional
    public EventDto create(
            UUID actorId, UUID associationId, String title, String description,
            String venue, Instant startsAt, Instant endsAt, int capacity, String audience
    ) {
        scopeAuth.requirePermission(actorId, "EVENT_MANAGE", associationId);
        if (!endsAt.isAfter(startsAt)) {
            throw ApiException.badRequest("INVALID_DATES", "Event end time must be after start time.");
        }
        if (capacity < 0) {
            throw ApiException.badRequest("INVALID_CAPACITY", "Capacity cannot be negative.");
        }
        String safeAudience = (audience == null || audience.isBlank()) ? "PUBLIC" : audience.trim().toUpperCase();

        UUID id = jdbc.sql("""
                INSERT INTO events (university_id, association_id, organizer_id, title, description, venue, starts_at, ends_at, capacity, audience)
                VALUES (:univId, :assocId, :organizerId, :title, :description, :venue, :startsAt, :endsAt, :capacity, :audience)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", associationId)
                .param("organizerId", actorId)
                .param("title", title.trim())
                .param("description", description.trim())
                .param("venue", venue.trim())
                .param("startsAt", PgTime.toUtc(startsAt))
                .param("endsAt", PgTime.toUtc(endsAt))
                .param("capacity", capacity)
                .param("audience", safeAudience)
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, associationId, "EVENT_CREATED", "EVENT", id, title);
        return new EventDto(id, associationId, title.trim(), description.trim(), venue.trim(), startsAt, endsAt, capacity, safeAudience, "DRAFT");
    }

    @Transactional
    public void publish(UUID actorId, UUID eventId) {
        UUID assocId = findAssocId(eventId);
        scopeAuth.requirePermission(actorId, "EVENT_MANAGE", assocId);
        jdbc.sql("UPDATE events SET status = 'PUBLISHED', updated_at = now() WHERE id = :id")
                .param("id", eventId)
                .update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "EVENT_PUBLISHED", "EVENT", eventId, null);
    }

    @Transactional
    public RegistrationDto register(UUID actorId, UUID eventId) {
        // Lock the event row to prevent two concurrent users taking the last seat
        record EventLock(int capacity, String status) {}
        EventLock lock = jdbc.sql("SELECT capacity, status FROM events WHERE id = :id FOR UPDATE")
                .param("id", eventId)
                .query((rs, row) -> new EventLock(rs.getInt("capacity"), rs.getString("status")))
                .optional()
                .orElseThrow(() -> ApiException.notFound("EVENT_NOT_FOUND", "Event not found."));

        if (!"PUBLISHED".equals(lock.status())) {
            throw ApiException.conflict("EVENT_NOT_OPEN", "Registration is not open for this event.");
        }

        Integer existing = jdbc.sql("SELECT COUNT(1) FROM event_registrations WHERE event_id = :eventId AND user_id = :userId AND status <> 'CANCELLED'")
                .param("eventId", eventId)
                .param("userId", actorId)
                .query(Integer.class)
                .single();
        if (existing != null && existing > 0) {
            throw ApiException.conflict("ALREADY_REGISTERED", "You are already registered for this event.");
        }

        Integer confirmedCount = jdbc.sql("SELECT COUNT(1) FROM event_registrations WHERE event_id = :eventId AND status IN ('CONFIRMED', 'CHECKED_IN')")
                .param("eventId", eventId)
                .query(Integer.class)
                .single();

        String status = (confirmedCount != null && confirmedCount < lock.capacity()) ? "CONFIRMED" : "WAITLISTED";
        Integer waitlistSeq = null;
        if ("WAITLISTED".equals(status)) {
            Integer maxSeq = jdbc.sql("SELECT COALESCE(MAX(waitlist_sequence), 0) FROM event_registrations WHERE event_id = :eventId")
                    .param("eventId", eventId)
                    .query(Integer.class)
                    .single();
            waitlistSeq = (maxSeq != null ? maxSeq : 0) + 1;
        }

        UUID regId = jdbc.sql("""
                INSERT INTO event_registrations (event_id, user_id, status, waitlist_sequence)
                VALUES (:eventId, :userId, :status, :waitlistSeq)
                RETURNING id
                """)
                .param("eventId", eventId)
                .param("userId", actorId)
                .param("status", status)
                .param("waitlistSeq", waitlistSeq)
                .query(UUID.class)
                .single();

        return new RegistrationDto(regId, eventId, actorId, status, waitlistSeq);
    }

    @Transactional(readOnly = true)
    public List<RegistrationDto> listMyRegistrations(UUID actorId) {
        return jdbc.sql("""
                SELECT id, event_id, user_id, status, waitlist_sequence
                FROM event_registrations
                WHERE user_id = :userId AND status <> 'CANCELLED'
                ORDER BY registered_at DESC
                """)
                .param("userId", actorId)
                .query((rs, row) -> new RegistrationDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("event_id", UUID.class),
                        rs.getObject("user_id", UUID.class),
                        rs.getString("status"),
                        (Integer) rs.getObject("waitlist_sequence")
                ))
                .list();
    }

    @Transactional
    public void cancelMyRegistration(UUID actorId, UUID eventId) {
        // Lock event row so cancellation + waitlist promotion is atomic
        jdbc.sql("SELECT id FROM events WHERE id = :id FOR UPDATE")
                .param("id", eventId)
                .query(UUID.class)
                .optional()
                .orElseThrow(() -> ApiException.notFound("EVENT_NOT_FOUND", "Event not found."));

        String previousStatus = jdbc.sql("""
                UPDATE event_registrations
                SET status = 'CANCELLED', cancelled_at = now()
                WHERE event_id = :eventId AND user_id = :userId AND status IN ('CONFIRMED', 'WAITLISTED')
                RETURNING status
                """)
                .param("eventId", eventId)
                .param("userId", actorId)
                .query(String.class)
                .optional()
                .orElseThrow(() -> ApiException.notFound("REGISTRATION_NOT_FOUND", "Active registration not found."));

        // If a confirmed seat opened up, promote the oldest waitlisted user automatically
        if ("CONFIRMED".equals(previousStatus)) {
            jdbc.sql("""
                    UPDATE event_registrations
                    SET status = 'CONFIRMED', waitlist_sequence = NULL
                    WHERE id = (
                        SELECT id FROM event_registrations
                        WHERE event_id = :eventId AND status = 'WAITLISTED'
                        ORDER BY waitlist_sequence ASC
                        LIMIT 1
                    )
                    """)
                    .param("eventId", eventId)
                    .update();
        }
    }

    private UUID findAssocId(UUID eventId) {
        return jdbc.sql("SELECT association_id FROM events WHERE id = :id")
                .param("id", eventId)
                .query((rs, row) -> rs.getObject("association_id", UUID.class))
                .optional()
                .orElseThrow(() -> ApiException.notFound("EVENT_NOT_FOUND", "Event not found."));
    }
}
