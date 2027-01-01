package edu.ucn.platform.audit;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.sql.Types;
import java.util.UUID;

/**
 * Direct-insert PostgreSQL adapter for {@link AuditLogger}.
 * Automatically attaches client IP, User-Agent, primary actor role, and React Router target_route.
 * Uses explicit SQL types on every nullable parameter so pgjdbc/Supabase poolers never fail on null.
 */
@Component
public class JpaAuditLogger implements AuditLogger {

    private final JdbcClient jdbc;

    public JpaAuditLogger(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void log(
            UUID actorId,
            UUID universityId,
            UUID associationId,
            String action,
            String resourceType,
            UUID resourceId,
            String reason
    ) {
        logWithDiff(actorId, universityId, associationId, action, resourceType, resourceId, null, reason, null, null);
    }

    @Override
    public void logWithDiff(
            UUID actorId,
            UUID universityId,
            UUID associationId,
            String action,
            String resourceType,
            UUID resourceId,
            String targetLabel,
            String reason,
            String beforeJson,
            String afterJson
    ) {
        AuditRequestContext.Snapshot ctx = AuditRequestContext.get();
        String ip = ctx != null ? ctx.ipAddress() : null;
        String ua = ctx != null ? ctx.userAgent() : null;
        String role = resolveCurrentRole();
        String route = resolveTargetRoute(resourceType, action);

        jdbc.sql("""
                INSERT INTO audit_logs (
                    actor_id, university_id, association_id, action, resource_type, resource_id,
                    reason, actor_role, target_route, ip_address, user_agent, target_label,
                    before_data, after_data, occurred_at
                ) VALUES (
                    :actorId, :univId, :assocId, :action, :resourceType, :resourceId,
                    :reason, :actorRole, :targetRoute, :ip, :ua, :targetLabel,
                    :beforeData, :afterData, now()
                )
                """)
                .param("actorId", actorId, Types.OTHER)
                .param("univId", universityId, Types.OTHER)
                .param("assocId", associationId, Types.OTHER)
                .param("action", truncate(action, 96, "ACTION"), Types.VARCHAR)
                .param("resourceType", truncate(resourceType, 64, "SYSTEM"), Types.VARCHAR)
                .param("resourceId", resourceId, Types.OTHER)
                .param("reason", truncate(reason, 500, null), Types.VARCHAR)
                .param("actorRole", truncate(role, 64, null), Types.VARCHAR)
                .param("targetRoute", truncate(route, 80, "/dashboard"), Types.VARCHAR)
                .param("ip", truncate(ip, 64, null), Types.VARCHAR)
                .param("ua", truncate(ua, 255, null), Types.VARCHAR)
                .param("targetLabel", truncate(targetLabel, 200, null), Types.VARCHAR)
                .param("beforeData", truncate(beforeJson, 4000, null), Types.VARCHAR)
                .param("afterData", truncate(afterJson, 4000, null), Types.VARCHAR)
                .update();
    }

    private String resolveCurrentRole() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null) return null;
        return auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .filter(a -> a != null && a.startsWith("ROLE_"))
                .map(a -> a.substring(5))
                .findFirst()
                .orElse(null);
    }

    private String resolveTargetRoute(String resourceType, String action) {
        String rt = resourceType != null ? resourceType.toUpperCase() : "";
        String act = action != null ? action.toUpperCase() : "";
        if (rt.equals("AUDIT") || act.contains("RETENTION")) return "/dashboard/audit-logs";
        if (rt.equals("AUTH") || act.contains("LOGIN") || act.contains("LOGOUT")) return "/dashboard/users";
        if (rt.equals("FINANCE") || act.contains("DONATION") || act.contains("EXPENSE") || act.contains("SPONSOR")) return "/dashboard/finance";
        if (rt.equals("COMMITTEE")) return "/dashboard/committee";
        if (rt.equals("MEMBERSHIP") || act.contains("MEMBER")) return "/dashboard/members";
        if (rt.equals("VERIFICATION")) return "/dashboard/verifications";
        if (rt.equals("USER")) return "/dashboard/users";
        if (rt.equals("ASSOCIATION")) return "/dashboard/associations";
        if (rt.equals("EVENT") || rt.equals("CAMPAIGN")) return "/dashboard/activities";
        if (rt.equals("BLOOD") || rt.equals("HELP") || rt.equals("VOLUNTEER")) return "/dashboard/support";
        if (rt.equals("CAREER") || rt.equals("HOUSING") || rt.equals("LOST_FOUND") || rt.equals("RESEARCH")) return "/dashboard/services";
        if (rt.equals("BLOG")) return "/dashboard/blog";
        if (rt.equals("NOTICE")) return "/dashboard/notices";
        if (rt.equals("ALUMNI")) return "/dashboard/alumni";
        return "/dashboard";
    }

    private String truncate(String s, int max, String fallback) {
        if (s == null) return fallback;
        String t = s.trim();
        if (t.isEmpty()) return fallback;
        return t.length() > max ? t.substring(0, max) : t;
    }
}
