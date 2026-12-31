package edu.ucn.campaign;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.db.PgTime;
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
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Shared Campaigns module (Central, Division, or Joint social welfare campaigns).
 * Matches frontend sidebar: js/modules/campaigns.js
 */
@RestController
@RequestMapping("/api/v1")
public class CampaignController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record CampaignDto(
            UUID id, UUID associationId, String scope, String category,
            String title, String objectives, String serviceArea, String donationInfo,
            int progress, String raised, String coverImageUrl,
            Instant startsAt, Instant endsAt, String status
    ) {}

    public record CreateCampaignRequest(
            UUID associationId,
            String scope,
            @NotBlank @Size(max = 48) String category,
            @NotBlank @Size(max = 200) String title,
            @NotBlank String objectives,
            @NotNull Instant startsAt,
            @NotNull Instant endsAt
    ) {}

    public record ReasonRequest(@Size(max = 500) String reason) {}
    public record UpdateCampaignRequest(
            @Size(max = 200) String title,
            String scope,
            @Size(max = 48) String category,
            @Size(max = 4000) String objectives,
            @Size(max = 160) String serviceArea,
            @Size(max = 1000) String donationInfo,
            String status,
            Integer progress,
            @Size(max = 120) String raised,
            @Size(max = 7_000_000) String coverImageUrl
    ) {}
    public record ParticipantDto(UUID id, UUID campaignId, String campaignTitle, UUID userId, String name, String email, String phone, String note, String status) {}
    public record UpdateParticipantRequest(@Size(max = 400) String note, String status) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public CampaignController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @GetMapping("/public/campaigns")
    public List<CampaignDto> listPublic() {
        return jdbc.sql("""
                SELECT id, association_id, scope, category, title, objectives, service_area, donation_info,
                       progress_pct, raised_label, cover_image_url, starts_at, ends_at, status
                FROM campaigns
                WHERE status IN ('PUBLISHED', 'COMPLETED')
                ORDER BY starts_at DESC
                LIMIT 50
                """)
                .query((rs, row) -> new CampaignDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("scope"),
                        rs.getString("category"),
                        rs.getString("title"),
                        rs.getString("objectives"),
                        rs.getString("service_area"),
                        rs.getString("donation_info"),
                        rs.getInt("progress_pct"),
                        rs.getString("raised_label"),
                        rs.getString("cover_image_url"),
                        PgTime.readInstant(rs, "starts_at"),
                        PgTime.readInstant(rs, "ends_at"),
                        rs.getString("status")
                ))
                .list();
    }

    @PostMapping("/campaigns")
    @Transactional
    public ResponseEntity<CampaignDto> create(@Valid @RequestBody CreateCampaignRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "CAMPAIGN_MANAGE", req.associationId());
        if (!req.endsAt().isAfter(req.startsAt())) {
            throw ApiException.badRequest("INVALID_DATES", "Campaign end date must be after start date.");
        }
        String scope = (req.scope() == null || req.scope().isBlank()) ? "DIVISION" : req.scope().trim().toUpperCase();

        UUID id = jdbc.sql("""
                INSERT INTO campaigns (university_id, association_id, coordinator_id, scope, category, title, objectives, starts_at, ends_at)
                VALUES (:univId, :assocId, :coordId, :scope, :category, :title, :objectives, :startsAt, :endsAt)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", req.associationId())
                .param("coordId", actorId)
                .param("scope", scope)
                .param("category", req.category().trim())
                .param("title", req.title().trim())
                .param("objectives", req.objectives().trim())
                .param("startsAt", PgTime.toUtc(req.startsAt()))
                .param("endsAt", PgTime.toUtc(req.endsAt()))
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, req.associationId(), "CAMPAIGN_CREATED", "CAMPAIGN", id, req.title());
        return ResponseEntity.status(HttpStatus.CREATED).body(
                new CampaignDto(id, req.associationId(), scope, req.category().trim(), req.title().trim(), req.objectives().trim(), null, null, 0, null, null, req.startsAt(), req.endsAt(), "DRAFT")
        );
    }

    @PostMapping("/campaigns/{id}/approve")
    @Transactional
    public ResponseEntity<Void> approve(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "CAMPAIGN_APPROVE", null);
        jdbc.sql("UPDATE campaigns SET status = 'APPROVED', reviewed_by = :actorId, updated_at = now() WHERE id = :id")
                .param("actorId", actorId)
                .param("id", id)
                .update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "CAMPAIGN_APPROVED", "CAMPAIGN", id, null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/campaigns/{id}/publish")
    @Transactional
    public ResponseEntity<Void> publish(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = jdbc.sql("SELECT association_id FROM campaigns WHERE id = :id")
                .param("id", id)
                .query((rs, row) -> rs.getObject("association_id", UUID.class))
                .optional()
                .orElseThrow(() -> ApiException.notFound("CAMPAIGN_NOT_FOUND", "Campaign not found."));

        scopeAuth.requirePermission(actorId, "CAMPAIGN_MANAGE", assocId);
        int updated = jdbc.sql("UPDATE campaigns SET status = 'PUBLISHED', updated_at = now() WHERE id = :id AND status = 'APPROVED'")
                .param("id", id)
                .update();
        if (updated == 0) {
            throw ApiException.conflict("MUST_BE_APPROVED", "Campaign must be approved before publishing.");
        }
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "CAMPAIGN_PUBLISHED", "CAMPAIGN", id, null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/campaigns/{id}/participants")
    @Transactional
    public ResponseEntity<Void> join(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        jdbc.sql("""
                INSERT INTO campaign_participants (campaign_id, user_id)
                VALUES (:campaignId, :userId)
                ON CONFLICT DO NOTHING
                """)
                .param("campaignId", id)
                .param("userId", actorId)
                .update();
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PatchMapping("/campaigns/{id}")
    @Transactional
    public ResponseEntity<Void> update(@PathVariable UUID id, @Valid @RequestBody UpdateCampaignRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = findCampaignScope(id);
        scopeAuth.requirePermission(actorId, "CAMPAIGN_MANAGE", assocId);

        jdbc.sql("""
                UPDATE campaigns
                SET title = COALESCE(:title, title),
                    scope = COALESCE(:scope, scope),
                    category = COALESCE(:cat, category),
                    objectives = COALESCE(:objectives, objectives),
                    service_area = COALESCE(:serviceArea, service_area),
                    donation_info = COALESCE(:donationInfo, donation_info),
                    status = COALESCE(:status, status),
                    progress_pct = COALESCE(:progress, progress_pct),
                    raised_label = COALESCE(:raised, raised_label),
                    cover_image_url = COALESCE(:cover, cover_image_url),
                    version = version + 1,
                    updated_at = now()
                WHERE id = :id
                """)
                .param("title", blankToNull(req.title()))
                .param("scope", blankToNull(req.scope()))
                .param("cat", blankToNull(req.category()))
                .param("objectives", blankToNull(req.objectives()))
                .param("serviceArea", blankToNull(req.serviceArea()))
                .param("donationInfo", blankToNull(req.donationInfo()))
                .param("status", blankToNull(req.status()))
                .param("progress", req.progress())
                .param("raised", blankToNull(req.raised()))
                .param("cover", blankToNull(req.coverImageUrl()))
                .param("id", id)
                .update();

        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "CAMPAIGN_UPDATED", "CAMPAIGN", id, blankToNull(req.title()));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/campaigns/{id}")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = findCampaignScope(id);
        scopeAuth.requirePermission(actorId, "CAMPAIGN_MANAGE", assocId);

        String title = jdbc.sql("SELECT title FROM campaigns WHERE id = :id").param("id", id).query(String.class).optional().orElse("Campaign");
        jdbc.sql("DELETE FROM campaigns WHERE id = :id").param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "CAMPAIGN_DELETED", "CAMPAIGN", id, title);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/campaign-participants")
    public List<ParticipantDto> listParticipants(Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "CAMPAIGN_MANAGE", null);
        return jdbc.sql("""
                SELECT cp.id, cp.campaign_id, c.title AS campaign_title, cp.user_id,
                       sp.display_name, u.normalized_email, sp.phone, cp.note, cp.status
                FROM campaign_participants cp
                JOIN campaigns c ON c.id = cp.campaign_id
                JOIN users u ON u.id = cp.user_id
                LEFT JOIN student_profiles sp ON sp.user_id = cp.user_id
                ORDER BY cp.joined_at DESC
                LIMIT 200
                """)
                .query((rs, row) -> new ParticipantDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("campaign_id", UUID.class),
                        rs.getString("campaign_title"),
                        rs.getObject("user_id", UUID.class),
                        rs.getString("display_name"),
                        rs.getString("normalized_email"),
                        rs.getString("phone"),
                        rs.getString("note"),
                        rs.getString("status")
                )).list();
    }

    @PostMapping("/campaign-participants/{id}/{action}")
    @Transactional
    public ResponseEntity<Void> decideParticipant(@PathVariable UUID id, @PathVariable String action, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "CAMPAIGN_MANAGE", null);
        String nextStatus = switch (action.toLowerCase()) {
            case "approve" -> "APPROVED";
            case "reject" -> "REJECTED";
            default -> throw ApiException.badRequest("INVALID_ACTION", "Use approve or reject.");
        };
        int updated = jdbc.sql("UPDATE campaign_participants SET status = :status WHERE id = :id")
                .param("status", nextStatus).param("id", id).update();
        if (updated == 0) throw ApiException.notFound("PARTICIPANT_NOT_FOUND", "Participant request not found.");
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "CAMPAIGN_PARTICIPANT_" + nextStatus, "CAMPAIGN", id, null);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/campaign-participants/{id}")
    @Transactional
    public ResponseEntity<Void> updateParticipant(@PathVariable UUID id, @Valid @RequestBody UpdateParticipantRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "CAMPAIGN_MANAGE", null);
        jdbc.sql("UPDATE campaign_participants SET note = COALESCE(:note, note), status = COALESCE(:status, status) WHERE id = :id")
                .param("note", blankToNull(req.note())).param("status", blankToNull(req.status())).param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "CAMPAIGN_PARTICIPANT_UPDATED", "CAMPAIGN", id, blankToNull(req.note()));
        return ResponseEntity.noContent().build();
    }

    private UUID findCampaignScope(UUID id) {
        return jdbc.sql("SELECT association_id FROM campaigns WHERE id = :id")
                .param("id", id)
                .query((rs, r) -> rs.getObject("association_id", UUID.class))
                .optional()
                .orElseThrow(() -> ApiException.notFound("CAMPAIGN_NOT_FOUND", "Campaign not found."));
    }

    private String blankToNull(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }
}
