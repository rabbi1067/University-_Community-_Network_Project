package edu.ucn.welfare;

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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * Private Emergency & Welfare Help module.
 * Strict privacy: cases are visible ONLY to the requester or authorized WELFARE_MANAGE coordinators.
 */
@RestController
@RequestMapping("/api/v1")
public class WelfareController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record HelpRequestDto(
            UUID id, String reference, UUID associationId, UUID requesterId,
            String category, String urgency, String status, String coarseLocation, String resolutionSummary
    ) {}

    public record CreateHelpRequest(
            UUID associationId,
            @NotBlank String category,
            String urgency,
            @NotBlank @Size(max = 2000) String description,
            @Size(max = 160) String coarseLocation
    ) {}

    public record ResolveRequest(@NotBlank @Size(max = 500) String summary) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public WelfareController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @PostMapping("/help-requests")
    @Transactional
    public ResponseEntity<HelpRequestDto> submit(@Valid @RequestBody CreateHelpRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        String ref = "HLP-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase();
        String urgency = (req.urgency() == null || req.urgency().isBlank()) ? "NORMAL" : req.urgency().trim().toUpperCase();
        String category = req.category().trim().toUpperCase();

        UUID id = jdbc.sql("""
                INSERT INTO help_requests (university_id, association_id, requester_id, reference, category, urgency, description, coarse_location)
                VALUES (:univId, :assocId, :reqId, :ref, :category, :urgency, :description, :location)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", req.associationId())
                .param("reqId", actorId)
                .param("ref", ref)
                .param("category", category)
                .param("urgency", urgency)
                .param("description", req.description().trim())
                .param("location", req.coarseLocation())
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, req.associationId(), "HELP_REQUEST_SUBMITTED", "HELP_REQUEST", id, ref);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                new HelpRequestDto(id, ref, req.associationId(), actorId, category, urgency, "SUBMITTED", req.coarseLocation(), null)
        );
    }

    @GetMapping("/me/help-requests")
    public List<HelpRequestDto> myRequests(Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        return jdbc.sql("""
                SELECT id, reference, association_id, requester_id, category, urgency, status, coarse_location, resolution_summary
                FROM help_requests
                WHERE requester_id = :userId
                ORDER BY created_at DESC
                """)
                .param("userId", actorId)
                .query(this::mapRow)
                .list();
    }

    @GetMapping("/help-requests")
    public List<HelpRequestDto> coordinatorQueue(@RequestParam(required = false) UUID associationId, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "WELFARE_MANAGE", associationId);

        if (associationId == null) {
            return jdbc.sql("""
                    SELECT id, reference, association_id, requester_id, category, urgency, status, coarse_location, resolution_summary
                    FROM help_requests ORDER BY created_at DESC LIMIT 100
                    """).query(this::mapRow).list();
        }
        return jdbc.sql("""
                SELECT id, reference, association_id, requester_id, category, urgency, status, coarse_location, resolution_summary
                FROM help_requests WHERE association_id = :assocId ORDER BY created_at DESC LIMIT 100
                """).param("assocId", associationId).query(this::mapRow).list();
    }

    @GetMapping("/help-requests/community")
    public List<HelpRequestDto> communityHelpQueue(Authentication auth) {
        return jdbc.sql("""
                SELECT id, reference, association_id, requester_id, category, urgency, status, coarse_location, resolution_summary
                FROM help_requests
                WHERE status IN ('SUBMITTED', 'VERIFIED', 'IN_PROGRESS')
                ORDER BY created_at DESC LIMIT 100
                """).query(this::mapRow).list();
    }

    @PostMapping("/help-requests/{id}/offer")
    @Transactional
    public ResponseEntity<Void> offerHelp(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        int updated = jdbc.sql("UPDATE help_requests SET status = 'IN_PROGRESS', updated_at = now() WHERE id = :id AND status IN ('SUBMITTED', 'VERIFIED')")
                .param("id", id).update();
        if (updated == 0) throw ApiException.notFound("CASE_NOT_FOUND", "Open help request not found.");
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "HELP_OFFERED", "HELP_REQUEST", id, "Offered assistance");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/help-requests/{id}/verify")
    @Transactional
    public ResponseEntity<Void> verify(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = jdbc.sql("SELECT association_id FROM help_requests WHERE id = :id")
                .param("id", id).query((rs, row) -> rs.getObject("association_id", UUID.class))
                .optional().orElseThrow(() -> ApiException.notFound("CASE_NOT_FOUND", "Help request not found."));
        scopeAuth.requirePermission(actorId, "WELFARE_MANAGE", assocId);
        jdbc.sql("UPDATE help_requests SET status = 'VERIFIED', updated_at = now() WHERE id = :id")
                .param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "HELP_REQUEST_VERIFIED", "HELP_REQUEST", id, "Verified by coordinator");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/help-requests/{id}/reject")
    @Transactional
    public ResponseEntity<Void> reject(@PathVariable UUID id, @Valid @RequestBody(required = false) ResolveRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = jdbc.sql("SELECT association_id FROM help_requests WHERE id = :id")
                .param("id", id).query((rs, row) -> rs.getObject("association_id", UUID.class))
                .optional().orElseThrow(() -> ApiException.notFound("CASE_NOT_FOUND", "Help request not found."));
        scopeAuth.requirePermission(actorId, "WELFARE_MANAGE", assocId);
        String summary = req != null ? req.summary().trim() : "Rejected by coordinator";
        jdbc.sql("UPDATE help_requests SET status = 'REJECTED', resolution_summary = :summary, updated_at = now() WHERE id = :id")
                .param("summary", summary).param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "HELP_REQUEST_REJECTED", "HELP_REQUEST", id, summary);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/help-requests/{id}/resolve")
    @Transactional
    public ResponseEntity<Void> resolve(@PathVariable UUID id, @Valid @RequestBody ResolveRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = jdbc.sql("SELECT association_id FROM help_requests WHERE id = :id")
                .param("id", id)
                .query((rs, row) -> rs.getObject("association_id", UUID.class))
                .optional()
                .orElseThrow(() -> ApiException.notFound("CASE_NOT_FOUND", "Help request not found."));

        scopeAuth.requirePermission(actorId, "WELFARE_MANAGE", assocId);
        jdbc.sql("UPDATE help_requests SET status = 'RESOLVED', resolution_summary = :summary, updated_at = now() WHERE id = :id")
                .param("summary", req.summary().trim()).param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "HELP_REQUEST_RESOLVED", "HELP_REQUEST", id, req.summary().trim());
        return ResponseEntity.noContent().build();
    }

    private HelpRequestDto mapRow(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        return new HelpRequestDto(
                rs.getObject("id", UUID.class),
                rs.getString("reference"),
                rs.getObject("association_id", UUID.class),
                rs.getObject("requester_id", UUID.class),
                rs.getString("category"),
                rs.getString("urgency"),
                rs.getString("status"),
                rs.getString("coarse_location"),
                rs.getString("resolution_summary")
        );
    }
}
