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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Governance & Audit module:
 *   - Read redacted audit logs (scoped to association or university)
 *   - Grant / revoke scoped role assignments (Super Admin only; no self-escalation)
 */
@RestController
@RequestMapping("/api/v1/admin")
public class GovernanceController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record AuditLogDto(
            UUID id, UUID actorId, String actorName, UUID associationId, String associationName,
            String action, String resourceType, UUID resourceId, String reason, Instant occurredAt
    ) {}

    public record GrantRoleRequest(
            @NotNull UUID userId,
            @NotBlank @Size(max = 64) String roleCode,
            UUID associationId
    ) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public GovernanceController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @GetMapping("/audit-logs")
    public List<AuditLogDto> listAuditLogs(
            @RequestParam(required = false) UUID associationId,
            Authentication auth
    ) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "AUDIT_READ", associationId);

        if (associationId == null) {
            return jdbc.sql("""
                    SELECT l.id, l.actor_id, sp.display_name AS actor_name,
                           l.association_id, a.name AS association_name,
                           l.action, l.resource_type, l.resource_id, l.reason, l.occurred_at
                    FROM audit_logs l
                    LEFT JOIN student_profiles sp ON sp.user_id = l.actor_id
                    LEFT JOIN associations a ON a.id = l.association_id
                    ORDER BY l.occurred_at DESC
                    LIMIT 100
                    """)
                    .query(this::mapAuditRow)
                    .list();
        }
        return jdbc.sql("""
                SELECT l.id, l.actor_id, sp.display_name AS actor_name,
                       l.association_id, a.name AS association_name,
                       l.action, l.resource_type, l.resource_id, l.reason, l.occurred_at
                FROM audit_logs l
                LEFT JOIN student_profiles sp ON sp.user_id = l.actor_id
                LEFT JOIN associations a ON a.id = l.association_id
                WHERE l.association_id = :assocId
                ORDER BY l.occurred_at DESC
                LIMIT 100
                """)
                .param("assocId", associationId)
                .query(this::mapAuditRow)
                .list();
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
                rs.getObject("association_id", UUID.class),
                rs.getString("association_name"),
                rs.getString("action"),
                rs.getString("resource_type"),
                rs.getObject("resource_id", UUID.class),
                rs.getString("reason"),
                PgTime.readInstant(rs, "occurred_at")
        );
    }
}
