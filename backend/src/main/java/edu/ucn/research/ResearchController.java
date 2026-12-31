package edu.ucn.research;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * F33 — Research Partner Finder (sanitized listings + collaboration requests).
 */
@RestController
@RequestMapping("/api/v1")
public class ResearchController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record ResearchDto(UUID id, String title, String domain, String skills, String availability, String status) {}
    public record CreateResearchRequest(@NotBlank @Size(max = 200) String title, @NotBlank @Size(max = 120) String domain, @NotBlank @Size(max = 400) String skills, String methodologySummary, String availability) {}
    public record CollabRequest(@NotBlank @Size(max = 500) String message) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public ResearchController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @GetMapping("/public/research")
    public List<ResearchDto> listPublic() {
        return jdbc.sql("""
                SELECT id, title, domain, skills, availability, status
                FROM research_listings WHERE status = 'OPEN' ORDER BY created_at DESC LIMIT 50
                """)
                .query((rs, row) -> new ResearchDto(
                        rs.getObject("id", UUID.class), rs.getString("title"), rs.getString("domain"),
                        rs.getString("skills"), rs.getString("availability"), rs.getString("status")
                )).list();
    }

    @PostMapping("/research")
    @Transactional
    public ResponseEntity<ResearchDto> create(@Valid @RequestBody CreateResearchRequest req, Authentication auth) {
        String avail = (req.availability() == null || req.availability().isBlank()) ? "OPEN" : req.availability().trim();
        UUID id = jdbc.sql("""
                INSERT INTO research_listings (university_id, owner_id, title, domain, skills, methodology_summary, availability)
                VALUES (:univId, :ownerId, :title, :domain, :skills, :method, :avail)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID).param("ownerId", UUID.fromString(auth.getName()))
                .param("title", req.title().trim()).param("domain", req.domain().trim()).param("skills", req.skills().trim())
                .param("method", req.methodologySummary()).param("avail", avail)
                .query(UUID.class).single();
        return ResponseEntity.status(HttpStatus.CREATED).body(new ResearchDto(id, req.title().trim(), req.domain().trim(), req.skills().trim(), avail, "DRAFT"));
    }

    @PostMapping("/research/{id}/approve")
    @Transactional
    public ResponseEntity<Void> approve(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "OPPORTUNITY_MODERATE", null);
        jdbc.sql("UPDATE research_listings SET status = 'OPEN', reviewed_by = :actorId, updated_at = now() WHERE id = :id")
                .param("actorId", actorId).param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "RESEARCH_APPROVED", "RESEARCH", id, null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/research/{id}/requests")
    @Transactional
    public ResponseEntity<UUID> requestCollaboration(@PathVariable UUID id, @Valid @RequestBody CollabRequest req, Authentication auth) {
        UUID reqId = jdbc.sql("""
                INSERT INTO research_requests (listing_id, requester_id, message)
                VALUES (:listingId, :requesterId, :msg)
                RETURNING id
                """)
                .param("listingId", id).param("requesterId", UUID.fromString(auth.getName())).param("msg", req.message().trim())
                .query(UUID.class).single();
        return ResponseEntity.status(HttpStatus.CREATED).body(reqId);
    }

    @GetMapping("/research/requests")
    public List<java.util.Map<String, Object>> listRequests(Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        return jdbc.sql("""
                SELECT rr.id, rr.listing_id, rl.title AS listing_title, rr.requester_id,
                       COALESCE(sp.display_name, u.normalized_email) AS requester_name,
                       rr.message, rr.status
                FROM research_requests rr
                JOIN research_listings rl ON rl.id = rr.listing_id
                JOIN users u ON u.id = rr.requester_id
                LEFT JOIN student_profiles sp ON sp.user_id = rr.requester_id
                WHERE rl.owner_id = :u OR rr.requester_id = :u
                ORDER BY rr.created_at DESC
                LIMIT 100
                """)
                .param("u", actorId)
                .query((rs, r) -> java.util.Map.<String, Object>of(
                        "id", rs.getObject("id", UUID.class),
                        "listingId", rs.getObject("listing_id", UUID.class),
                        "listingTitle", String.valueOf(rs.getString("listing_title")),
                        "requesterId", rs.getObject("requester_id", UUID.class),
                        "requesterName", String.valueOf(rs.getString("requester_name")),
                        "message", rs.getString("message") != null ? rs.getString("message") : "",
                        "status", rs.getString("status")
                )).list();
    }

    @PostMapping("/research/requests/{requestId}/decline")
    @Transactional
    public ResponseEntity<Void> declineCollaboration(@PathVariable UUID requestId, Authentication auth) {
        int updated = jdbc.sql("""
                UPDATE research_requests rr SET status = 'DECLINED'
                FROM research_listings rl
                WHERE rr.id = :reqId AND rr.listing_id = rl.id AND rl.owner_id = :ownerId
                """)
                .param("reqId", requestId).param("ownerId", UUID.fromString(auth.getName())).update();
        if (updated == 0) throw ApiException.forbidden("RESEARCH_FORBIDDEN", "Only the listing owner can decline requests.");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/research/requests/{requestId}/accept")
    @Transactional
    public ResponseEntity<Void> acceptCollaboration(@PathVariable UUID requestId, Authentication auth) {
        int updated = jdbc.sql("""
                UPDATE research_requests rr SET status = 'ACCEPTED'
                FROM research_listings rl
                WHERE rr.id = :reqId AND rr.listing_id = rl.id AND rl.owner_id = :ownerId
                """)
                .param("reqId", requestId).param("ownerId", UUID.fromString(auth.getName())).update();
        if (updated == 0) throw ApiException.forbidden("RESEARCH_FORBIDDEN", "Only the listing owner can accept requests.");
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/research/{id}")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID ownerId = jdbc.sql("SELECT owner_id FROM research_listings WHERE id = :id")
                .param("id", id)
                .query(UUID.class)
                .optional()
                .orElseThrow(() -> ApiException.notFound("RESEARCH_NOT_FOUND", "Research listing not found."));
        boolean isMod = scopeAuth.hasPermission(actorId, "OPPORTUNITY_MODERATE", null);
        if (!ownerId.equals(actorId) && !isMod) {
            throw ApiException.forbidden("RESEARCH_FORBIDDEN", "Only the owner or a moderator can delete this listing.");
        }
        jdbc.sql("DELETE FROM research_listings WHERE id = :id").param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "RESEARCH_DELETED", "RESEARCH", id, null);
        return ResponseEntity.noContent().build();
    }
}
