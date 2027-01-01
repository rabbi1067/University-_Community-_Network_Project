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
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Governance & Forensic Audit module:
 *   - Read redacted audit logs with IP, User-Agent, before/after JSON diff, and React Router target_route
 *   - Live PostgreSQL filtering by association, search query, resource category, action group & date window
 *   - Super Admin rolling retention policy (30 / 90 / 180 / 365 days; default 90 days)
 *   - Scoped role grant/revoke (Super Admin only; no self-escalation)
 */
@RestController
@RequestMapping("/api/v1/admin")
public class GovernanceController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final Set<Integer> ALLOWED_RETENTION_DAYS = Set.of(30, 90, 180, 365);
    private static final ZoneId DHAKA_ZONE = ZoneId.of("Asia/Dhaka");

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
            String targetLabel,
            String reason,
            String targetRoute,
            String ipAddress,
            String userAgent,
            String beforeData,
            String afterData,
            Instant occurredAt
    ) {}

    public record AuditRetentionDto(
            int days,
            long totalLogs,
            long loginsToday,
            long changesToday,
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
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String actionGroup,
            @RequestParam(required = false) Integer days,
            @RequestParam(defaultValue = "200") int limit,
            Authentication auth
    ) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "AUDIT_READ", associationId);

        int safeLimit = Math.min(Math.max(limit, 1), 500);
        String cleanQ = (q != null && !q.isBlank()) ? "%" + q.trim().toLowerCase() + "%" : null;
        String cleanCat = (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category))
                ? category.trim().toUpperCase() : null;
        String cleanGroup = (actionGroup != null && !actionGroup.isBlank() && !"ALL".equalsIgnoreCase(actionGroup))
                ? actionGroup.trim().toUpperCase() : null;

        StringBuilder sql = new StringBuilder("""
                SELECT l.id, l.actor_id, sp.display_name AS actor_name, u.normalized_email AS actor_email,
                       l.actor_role, l.association_id, a.name AS association_name,
                       l.action, l.resource_type, l.resource_id, l.target_label, l.reason,
                       l.target_route, l.ip_address, l.user_agent, l.before_data, l.after_data, l.occurred_at
                FROM audit_logs l
                LEFT JOIN student_profiles sp ON sp.user_id = l.actor_id
                LEFT JOIN users u ON u.id = l.actor_id
                LEFT JOIN associations a ON a.id = l.association_id
                WHERE 1=1
                """);

        if (associationId != null) {
            sql.append(" AND l.association_id = :assocId ");
        }
        if (cleanCat != null) {
            sql.append(" AND upper(l.resource_type) = :cat ");
        }
        if (cleanGroup != null) {
            switch (cleanGroup) {
                case "AUTH" -> sql.append(" AND (upper(l.resource_type) = 'AUTH' OR upper(l.action) LIKE '%LOGIN%' OR upper(l.action) LIKE '%LOGOUT%' OR upper(l.action) LIKE '%REGISTER%') ");
                case "EDITS" -> sql.append(" AND (upper(l.action) LIKE '%UPDATE%' OR upper(l.action) LIKE '%EDIT%' OR upper(l.action) LIKE '%ROLE%' OR upper(l.action) LIKE '%RETENTION%') ");
                case "APPROVALS" -> sql.append(" AND (upper(l.action) LIKE '%APPROVE%' OR upper(l.action) LIKE '%VERIFY%' OR upper(l.action) LIKE '%CREATE%' OR upper(l.action) LIKE '%ADD%' OR upper(l.action) LIKE '%ACTIVATE%') ");
                case "DANGER" -> sql.append(" AND (upper(l.action) LIKE '%DELETE%' OR upper(l.action) LIKE '%REJECT%' OR upper(l.action) LIKE '%BLOCK%' OR upper(l.action) LIKE '%SUSPEND%' OR upper(l.action) LIKE '%DEACTIVATE%' OR upper(l.action) LIKE '%REVOKE%') ");
                default -> {}
            }
        }
        if (days != null && days > 0) {
            sql.append(" AND l.occurred_at >= :since ");
        }
        if (cleanQ != null) {
            sql.append("""
                    AND (
                        lower(l.action) LIKE :q OR
                        lower(l.resource_type) LIKE :q OR
                        lower(COALESCE(l.target_label, '')) LIKE :q OR
                        lower(COALESCE(l.reason, '')) LIKE :q OR
                        lower(COALESCE(l.ip_address, '')) LIKE :q OR
                        lower(COALESCE(l.before_data, '')) LIKE :q OR
                        lower(COALESCE(l.after_data, '')) LIKE :q OR
                        lower(COALESCE(sp.display_name, '')) LIKE :q OR
                        lower(COALESCE(u.normalized_email, '')) LIKE :q OR
                        lower(COALESCE(a.name, '')) LIKE :q
                    )
                    """);
        }
        sql.append(" ORDER BY l.occurred_at DESC LIMIT :lim ");

        var spec = jdbc.sql(sql.toString()).param("lim", safeLimit);
        if (associationId != null) spec = spec.param("assocId", associationId);
        if (cleanCat != null) spec = spec.param("cat", cleanCat);
        if (days != null && days > 0) {
            Instant since = days == 1
                    ? LocalDate.now(DHAKA_ZONE).atStartOfDay(DHAKA_ZONE).toInstant()
                    : Instant.now().minusSeconds(days * 86400L);
            spec = spec.param("since", PgTime.toUtc(since));
        }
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
        int prevDays = retentionScheduler.readRetentionDays();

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
        auditLogger.logWithDiff(
                actorId, DEFAULT_SEU_ID, null,
                "AUDIT_RETENTION_UPDATED", "AUDIT", null,
                "Rolling Retention Policy",
                "Changed from " + prevDays + "d to " + days + "d (purged " + purged + " expired rows)",
                "{\"retentionDays\":" + prevDays + "}",
                "{\"retentionDays\":" + days + ",\"purgedNow\":" + purged + "}"
        );

        return buildRetentionSummary(days, purged);
    }

    private AuditRetentionDto buildRetentionSummary(int days, long purgedNow) {
        OffsetDateTime dhakaTodayStart = PgTime.toUtc(LocalDate.now(DHAKA_ZONE).atStartOfDay(DHAKA_ZONE).toInstant());
        Long total = jdbc.sql("SELECT COUNT(1) FROM audit_logs").query(Long.class).single();
        Long loginsToday = jdbc.sql("""
                SELECT COUNT(1) FROM audit_logs
                WHERE occurred_at >= :since
                  AND (upper(resource_type) = 'AUTH' OR upper(action) LIKE '%LOGIN%')
                """)
                .param("since", dhakaTodayStart)
                .query(Long.class)
                .single();
        Long changesToday = jdbc.sql("""
                SELECT COUNT(1) FROM audit_logs
                WHERE occurred_at >= :since
                  AND upper(resource_type) <> 'AUTH'
                  AND upper(action) NOT LIKE '%LOGIN%'
                """)
                .param("since", dhakaTodayStart)
                .query(Long.class)
                .single();
        List<OffsetDateTime> minList = jdbc.sql("SELECT MIN(occurred_at) AS min_at FROM audit_logs")
                .query((rs, r) -> rs.getObject("min_at", OffsetDateTime.class))
                .list();
        Instant oldest = (!minList.isEmpty() && minList.get(0) != null) ? minList.get(0).toInstant() : null;

        return new AuditRetentionDto(
                days,
                total != null ? total : 0L,
                loginsToday != null ? loginsToday : 0L,
                changesToday != null ? changesToday : 0L,
                oldest,
                purgedNow,
                List.of(30, 90, 180, 365)
        );
    }

    @PostMapping("/role-assignments")
    @Transactional
    public UUID grantRole(@Valid @RequestBody GrantRoleRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "ROLE_MANAGE", null);

        if (actorId.equals(req.userId())) {
            throw ApiException.forbidden("SELF_ESCALATION_DENIED", "You cannot modify your own role assignments.");
        }

        String roleCode = req.roleCode().trim().toUpperCase();
        UUID roleId = jdbc.sql("SELECT id FROM roles WHERE code = :code")
                .param("code", roleCode)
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

        auditLogger.logWithDiff(
                actorId, DEFAULT_SEU_ID, req.associationId(),
                "ROLE_GRANTED", "ROLE_ASSIGNMENT", assignmentId,
                roleCode, "Granted role " + roleCode,
                null, "{\"userId\":\"" + req.userId() + "\",\"role\":\"" + roleCode + "\"}"
        );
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
        auditLogger.logWithDiff(
                actorId, DEFAULT_SEU_ID, null,
                "ROLE_REVOKED", "ROLE_ASSIGNMENT", id,
                "Role Assignment", "Revoked active role assignment",
                "{\"active\":true}", "{\"active\":false}"
        );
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
                rs.getString("target_label"),
                rs.getString("reason"),
                rs.getString("target_route"),
                rs.getString("ip_address"),
                rs.getString("user_agent"),
                rs.getString("before_data"),
                rs.getString("after_data"),
                PgTime.readInstant(rs, "occurred_at")
        );
    }
}
