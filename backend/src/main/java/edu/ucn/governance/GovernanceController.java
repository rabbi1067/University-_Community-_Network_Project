package edu.ucn.governance;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.db.PgTime;
import edu.ucn.platform.error.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Governance & Audit module:
 *   - Read redacted audit logs (scoped to association or university, searchable, DESC)
 *   - Super Admin rolling retention policy (30 / 90 / 180 / 365 days)
 *   - Grant / revoke scoped role assignments (Super Admin only; no self-escalation)
 */
@RestController
@RequestMapping("/api/v1/admin")
public class GovernanceController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final Set<Integer> ALLOWED_RETENTION_DAYS = Set.of(30, 90, 180, 365);

    public record AuditLogDto(
            UUID id,
            UUID actorId,
            String actorName,
            String actorEmail,
            String actorRole,
            UUID associationId,
            String associationName,
            String action,
            String resourceType,
            UUID resourceId,
            String reason,
            String targetRoute,
            Instant occurredAt
    ) {}

    public record AuditRetentionDto(
            int days,
            long totalLogs,
            Instant oldestLogAt,
            long purgedNow,
            List<Integer> allowedDays
    ) {}

    public record UpdateRetentionRequest(@NotNull Integer days) {}

    public record GrantRoleRequest(
            @NotNull UUID userId,
            @NotBlank @Size(max = 64) String roleCode,
            UUID associationId
    ) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;
    private final AuditRetentionScheduler retentionScheduler;

    public GovernanceController(
            JdbcClient jdbc,
            ScopeAuthorization scopeAuth,
            AuditLogger auditLogger,
            AuditRetentionScheduler retentionScheduler
    ) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
        this.retentionScheduler = retentionScheduler;
    }

    @GetMapping("/audit-logs")
    public List<AuditLogDto> listAuditLogs(
            @RequestParam(required = false) UUID associationId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "200") int limit,
            Authentication auth
    ) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "AUDIT_READ", associationId);

        int safeLimit = Math.min(Math.max(limit, 1), 500);
        String cleanQ = (q != null && !q.isBlank()) ? "%" + q.trim().toLowerCase() + "%" : null;

        StringBuilder sql = new StringBuilder("""
                SELECT l.id, l.actor_id, sp.display_name AS actor_name, u.normalized_email AS actor_email,
                       l.actor_role, l.association_id, a.name AS association_name,
                       l.action, l.resource_type, l.resource_id, l.reason, l.target_route, l.occurred_at
                FROM audit_logs l
                LEFT JOIN student_profiles sp ON sp.user_id = l.actor_id
                LEFT JOIN users u ON u.id = l.actor_id
                LEFT JOIN associations a ON a.id = l.association_id
                WHERE 1=1
                """);

        if (associationId != null) {
            sql.append(" AND l.association_id = :assocId ");
        }
        if (cleanQ != null) {
            sql.append("""
                    AND (
                        lower(l.action) LIKE :q OR
                        lower(l.resource_type) LIKE :q OR
                        lower(COALESCE(l.reason, '')) LIKE :q OR
                        lower(COALESCE(sp.display_name, '')) LIKE :q OR
                        lower(COALESCE(u.normalized_email, '')) LIKE :q OR
                        lower(COALESCE(a.name, '')) LIKE :q
                    )
                    """);
        }
        sql.append(" ORDER BY l.occurred_at DESC LIMIT :lim ");

        var spec = jdbc.sql(sql.toString()).param("lim", safeLimit);
        if (associationId != null) spec = spec.param("assocId", associationId);
        if (cleanQ != null) spec = spec.param("q", cleanQ);
        return spec.query(this::mapAuditRow).list();
    }

    @GetMapping("/audit-logs/retention")
    public AuditRetentionDto getRetention(Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "ROLE_MANAGE", null);
        int days = retentionScheduler.readRetentionDays();
        return buildRetentionSummary(days, 0);
    }

    @PutMapping("/audit-logs/retention")
    @Transactional
    public AuditRetentionDto updateRetention(@Valid @RequestBody UpdateRetentionRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "ROLE_MANAGE", null);

        int days = req.days();
        if (!ALLOWED_RETENTION_DAYS.contains(days)) {
            throw ApiException.badRequest("INVALID_RETENTION", "Retention period must be 30, 90, 180, or 365 days.");
        }

        jdbc.sql("""
                INSERT INTO site_settings (setting_key, setting_value, updated_by, updated_at)
                VALUES ('audit_retention_days', :val, :actor, now())
                ON CONFLICT (setting_key)
                DO UPDATE SET setting_value = EXCLUDED.setting_value,
                              updated_by = EXCLUDED.updated_by,
                              updated_at = now()
                """)
                .param("val", String.valueOf(days))
                .param("actor", actorId)
                .update();

        int purged = retentionScheduler.purgeOlderThanDays(days);
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "AUDIT_RETENTION_UPDATED", "AUDIT", null,
                "Rolling retention set to " + days + " days (purged " + purged + " old rows)");

        return buildRetentionSummary(days, purged);
    }

    private AuditRetentionDto buildRetentionSummary(int days, long purgedNow) {
        Long total = jdbc.sql("SELECT COUNT(1) FROM audit_logs").query(Long.class).single();
        Instant oldest = jdbc.sql("SELECT MIN(occurred_at) AS min_at FROM audit_logs")
                .query((rs, r) -> PgTime.readInstant(rs, "min_at"))
                .optional()
                .orElse(null);
        return new AuditRetentionDto(days, total != null ? total : 0L, oldest, purgedNow, List.of(30, 90, 180, 365));
    }

    @PostMapping("/role-assignments")
    @Transactional
    public UUID grantRole(@Valid @RequestBody GrantRoleRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "ROLE_MANAGE", null);

        if (actorId.equals(req.userId())) {
            throw ApiException.forbidden("SELF_ESCALATION_DENIED", "You cannot modify your own role assignments.");
        }

        UUID roleId = jdbc.sql("SELECT id FROM roles WHERE code = :code")
                .param("code", req.roleCode().trim().toUpperCase())
                .query(UUID.class)
                .optional()
                .orElseThrow(() -> ApiException.notFound("ROLE_NOT_FOUND", "Role code not found."));

        UUID assignmentId = jdbc.sql("""
                INSERT INTO role_assignments (user_id, role_id, university_id, association_id, granted_by)
                VALUES (:userId, :roleId, :univId, :assocId, :grantedBy)
                RETURNING id
                """)
                .param("userId", req.userId())
                .param("roleId", roleId)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", req.associationId())
                .param("grantedBy", actorId)
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, req.associationId(), "ROLE_GRANTED", "ROLE_ASSIGNMENT", assignmentId, req.roleCode());
        return assignmentId;
    }

    @PostMapping("/role-assignments/{id}/revoke")
    @Transactional
    public void revokeRole(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "ROLE_MANAGE", null);

        int updated = jdbc.sql("UPDATE role_assignments SET revoked_at = now() WHERE id = :id AND revoked_at IS NULL")
                .param("id", id)
                .update();
        if (updated == 0) {
            throw ApiException.notFound("ASSIGNMENT_NOT_FOUND", "Active role assignment not found.");
        }
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "ROLE_REVOKED", "ROLE_ASSIGNMENT", id, null);
    }

    private AuditLogDto mapAuditRow(java.sql.ResultSet rs, int rowNum) throws java.sql.SQLException {
        return new AuditLogDto(
                rs.getObject("id", UUID.class),
                rs.getObject("actor_id", UUID.class),
                rs.getString("actor_name"),
                rs.getString("actor_email"),
                rs.getString("actor_role"),
                rs.getObject("association_id", UUID.class),
                rs.getString("association_name"),
                rs.getString("action"),
                rs.getString("resource_type"),
                rs.getObject("resource_id", UUID.class),
                rs.getString("reason"),
                rs.getString("target_route"),
                PgTime.readInstant(rs, "occurred_at")
        );
    }
}
