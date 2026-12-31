package edu.ucn.lostfound;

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
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * F34 — Lost & Found (sanitized public listings, private claim evidence, single accepted resolution).
 */
@RestController
@RequestMapping("/api/v1")
public class LostFoundController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record LostFoundDto(
            UUID id, String kind, String category, String title, String description,
            String approximateLocation, UUID associationId, String associationName,
            String coverImageUrl, UUID postedById, String postedBy,
            String posterPhone, String posterWhatsapp, String posterEmail,
            String status, String resolvedNote
    ) {}
    public record CreateLostFoundRequest(
            @NotBlank String kind, @NotBlank @Size(max = 64) String category,
            @NotBlank @Size(max = 160) String title, @Size(max = 2000) String description,
            @NotBlank @Size(max = 160) String approximateLocation, UUID associationId,
            @Size(max = 120) String posterName, @Size(max = 32) String posterPhone,
            @Size(max = 32) String posterWhatsapp, @Size(max = 254) String posterEmail,
            @Size(max = 7_000_000) String coverImageUrl
    ) {}
    public record ClaimRequest(@NotBlank @Size(max = 600) String evidenceNote, @Size(max = 32) String phone, @Size(max = 254) String email) {}
    public record ClaimDto(UUID id, UUID itemId, UUID userId, String claimantName, String claimantPhone, String claimantEmail, String evidenceNote, String status) {}
    public record ResolveRequest(@Size(max = 500) String note) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public LostFoundController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @GetMapping("/public/lost-found")
    public List<LostFoundDto> listPublic() {
        return jdbc.sql("""
                SELECT l.id, l.kind, l.category, l.title, l.description, l.approximate_location,
                       l.association_id, COALESCE(a.name, 'Central (All Divisions)') AS assoc_name,
                       l.cover_image_url, l.owner_id, l.poster_name, l.poster_phone, l.poster_whatsapp, l.poster_email,
                       l.status, l.resolved_note
                FROM lost_found_listings l
                LEFT JOIN associations a ON a.id = l.association_id
                WHERE l.status IN ('OPEN', 'CLAIM_PENDING', 'RESOLVED')
                ORDER BY l.created_at DESC LIMIT 100
                """)
                .query((rs, row) -> new LostFoundDto(
                        rs.getObject("id", UUID.class), rs.getString("kind"), rs.getString("category"),
                        rs.getString("title"), rs.getString("description"), rs.getString("approximate_location"),
                        rs.getObject("association_id", UUID.class), rs.getString("assoc_name"),
                        rs.getString("cover_image_url"), rs.getObject("owner_id", UUID.class),
                        rs.getString("poster_name"), rs.getString("poster_phone"), rs.getString("poster_whatsapp"),
                        rs.getString("poster_email"), rs.getString("status"), rs.getString("resolved_note")
                )).list();
    }

    @PostMapping("/lost-found")
    @Transactional
    public ResponseEntity<LostFoundDto> create(@Valid @RequestBody CreateLostFoundRequest req, Authentication auth) {
        String kind = req.kind().trim().toUpperCase();
        if (!kind.equals("LOST") && !kind.equals("FOUND")) {
            throw ApiException.badRequest("INVALID_KIND", "Kind must be LOST or FOUND.");
        }
        UUID ownerId = UUID.fromString(auth.getName());
        UUID id = jdbc.sql("""
                INSERT INTO lost_found_listings (university_id, owner_id, association_id, kind, category, title, description, approximate_location,
                    cover_image_url, poster_name, poster_phone, poster_whatsapp, poster_email)
                VALUES (:univId, :ownerId, :assocId, :kind, :cat, :title, :desc, :loc, :cover, :pName, :pPhone, :pWa, :pEmail)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID).param("ownerId", ownerId).param("assocId", req.associationId())
                .param("kind", kind).param("cat", req.category().trim()).param("title", req.title().trim())
                .param("desc", req.description() != null ? req.description().trim() : "")
                .param("loc", req.approximateLocation().trim())
                .param("cover", req.coverImageUrl()).param("pName", req.posterName())
                .param("pPhone", req.posterPhone()).param("pWa", req.posterWhatsapp()).param("pEmail", req.posterEmail())
                .query(UUID.class).single();
        auditLogger.log(ownerId, DEFAULT_SEU_ID, req.associationId(), "LOST_FOUND_" + kind + "_POSTED", "LOST_FOUND", id, req.title());
        return ResponseEntity.status(HttpStatus.CREATED).body(new LostFoundDto(id, kind, req.category().trim(), req.title().trim(), req.description(), req.approximateLocation().trim(), req.associationId(), null, req.coverImageUrl(), ownerId, req.posterName(), req.posterPhone(), req.posterWhatsapp(), req.posterEmail(), "OPEN", null));
    }

    @PatchMapping("/lost-found/{id}")
    @Transactional
    public ResponseEntity<Void> update(@PathVariable UUID id, @Valid @RequestBody CreateLostFoundRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        requireOwnerOrModerator(id, actorId);
        jdbc.sql("""
                UPDATE lost_found_listings
                SET kind = COALESCE(:kind, kind), category = COALESCE(:cat, category), title = COALESCE(:title, title),
                    description = COALESCE(:desc, description), approximate_location = COALESCE(:loc, approximate_location),
                    cover_image_url = COALESCE(:cover, cover_image_url),
                    poster_phone = COALESCE(:pPhone, poster_phone), poster_whatsapp = COALESCE(:pWa, poster_whatsapp), poster_email = COALESCE(:pEmail, poster_email),
                    updated_at = now()
                WHERE id = :id
                """)
                .param("kind", req.kind()).param("cat", req.category()).param("title", req.title())
                .param("desc", req.description()).param("loc", req.approximateLocation()).param("cover", req.coverImageUrl())
                .param("pPhone", req.posterPhone()).param("pWa", req.posterWhatsapp()).param("pEmail", req.posterEmail())
                .param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "LOST_FOUND_UPDATED", "LOST_FOUND", id, req.title());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/lost-found/{id}")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        requireOwnerOrModerator(id, actorId);
        jdbc.sql("DELETE FROM lost_found_listings WHERE id = :id").param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "LOST_FOUND_DELETED", "LOST_FOUND", id, "Removed by owner/admin");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/lost-found/{id}/resolve")
    @Transactional
    public ResponseEntity<Void> resolveItem(@PathVariable UUID id, @Valid @RequestBody(required = false) ResolveRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        requireOwnerOrModerator(id, actorId);
        String note = req != null && req.note() != null ? req.note().trim() : "Marked resolved";
        jdbc.sql("UPDATE lost_found_listings SET status = 'RESOLVED', resolved_at = now(), resolved_note = :note, updated_at = now() WHERE id = :id")
                .param("note", note).param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "LOST_FOUND_RESOLVED", "LOST_FOUND", id, note);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/lost-found/{id}/claims")
    public List<ClaimDto> listClaims(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        requireOwnerOrModerator(id, actorId);
        return jdbc.sql("""
                SELECT c.id, c.listing_id, c.claimant_id, sp.display_name, c.claimant_phone, c.claimant_email, c.evidence_note, c.status
                FROM lost_found_claims c
                LEFT JOIN student_profiles sp ON sp.user_id = c.claimant_id
                WHERE c.listing_id = :id ORDER BY c.created_at DESC LIMIT 100
                """)
                .param("id", id)
                .query((rs, r) -> new ClaimDto(
                        rs.getObject("id", UUID.class), rs.getObject("listing_id", UUID.class),
                        rs.getObject("claimant_id", UUID.class), rs.getString("display_name"),
                        rs.getString("claimant_phone"), rs.getString("claimant_email"),
                        rs.getString("evidence_note"), rs.getString("status")
                )).list();
    }

    @PostMapping("/lost-found/{id}/claims")
    @Transactional
    public ResponseEntity<UUID> claim(@PathVariable UUID id, @Valid @RequestBody ClaimRequest req, Authentication auth) {
        UUID claimId = jdbc.sql("""
                INSERT INTO lost_found_claims (listing_id, claimant_id, evidence_note, claimant_phone, claimant_email)
                VALUES (:listingId, :claimantId, :note, :phone, :email)
                RETURNING id
                """)
                .param("listingId", id).param("claimantId", UUID.fromString(auth.getName()))
                .param("note", req.evidenceNote().trim()).param("phone", req.phone()).param("email", req.email())
                .query(UUID.class).single();
        jdbc.sql("UPDATE lost_found_listings SET status = 'CLAIM_PENDING', updated_at = now() WHERE id = :id AND status = 'OPEN'")
                .param("id", id).update();
        return ResponseEntity.status(HttpStatus.CREATED).body(claimId);
    }

    @PostMapping({"/lost-found/claims/{claimId}/accept", "/lost-found/claims/{claimId}/resolve"})
    @Transactional
    public ResponseEntity<Void> resolveClaim(@PathVariable UUID claimId, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID listingId = jdbc.sql("SELECT listing_id FROM lost_found_claims WHERE id = :claimId")
                .param("claimId", claimId).query(UUID.class).optional()
                .orElseThrow(() -> ApiException.notFound("CLAIM_NOT_FOUND", "Pending claim not found."));
        requireOwnerOrModerator(listingId, actorId);

        jdbc.sql("UPDATE lost_found_claims SET status = 'ACCEPTED', reviewed_by = :actorId WHERE id = :claimId AND status = 'PENDING'")
                .param("actorId", actorId).param("claimId", claimId).update();
        jdbc.sql("UPDATE lost_found_listings SET status = 'RESOLVED', resolved_at = now(), resolved_note = 'Matched & handed over', updated_at = now() WHERE id = :id")
                .param("id", listingId).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "LOST_FOUND_RESOLVED", "LOST_FOUND", listingId, claimId.toString());
        return ResponseEntity.noContent().build();
    }

    private void requireOwnerOrModerator(UUID listingId, UUID actorId) {
        UUID ownerId = jdbc.sql("SELECT owner_id FROM lost_found_listings WHERE id = :id")
                .param("id", listingId).query(UUID.class).optional()
                .orElseThrow(() -> ApiException.notFound("LISTING_NOT_FOUND", "Listing not found."));
        boolean mod = scopeAuth.hasPermission(actorId, "OPPORTUNITY_MODERATE", null)
                || scopeAuth.hasPermission(actorId, "MODERATION_MANAGE", null)
                || scopeAuth.hasPermission(actorId, "ASSOCIATION_MANAGE", null);
        if (!actorId.equals(ownerId) && !mod) {
            throw ApiException.forbidden("LOST_FOUND_FORBIDDEN", "Only the poster or an admin can modify this item.");
        }
    }
}
