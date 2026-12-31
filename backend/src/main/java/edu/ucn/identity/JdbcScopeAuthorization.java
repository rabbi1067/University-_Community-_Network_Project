package edu.ucn.identity;

import edu.ucn.platform.error.ApiException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * SQL-backed scope & capability checker.
 * Fixes:
 *   1. Separate SQL for global (associationId == null) vs scoped checks to avoid PostgreSQL untyped-NULL issues.
 *   2. Enforces ends_at expiration on global admin role lookup too.
 */
@Component
public class JdbcScopeAuthorization implements ScopeAuthorization {

    private final JdbcClient jdbc;

    public JdbcScopeAuthorization(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean hasPermission(UUID userId, String permissionCode, UUID associationId) {
        if (userId == null || permissionCode == null || permissionCode.isBlank()) {
            return false;
        }

        Integer count;
        if (associationId == null) {
            count = jdbc.sql("""
                    SELECT COUNT(1)
                    FROM role_assignments ra
                    JOIN role_permissions rp ON rp.role_id = ra.role_id
                    JOIN permissions p ON p.id = rp.permission_id
                    JOIN users u ON u.id = ra.user_id
                    WHERE ra.user_id = :userId
                      AND u.status = 'ACTIVE'
                      AND ra.revoked_at IS NULL
                      AND ra.starts_at <= now()
                      AND (ra.ends_at IS NULL OR ra.ends_at > now())
                      AND p.code = :permissionCode
                      AND ra.association_id IS NULL
                    """)
                    .param("userId", userId)
                    .param("permissionCode", permissionCode)
                    .query(Integer.class)
                    .single();
        } else {
            count = jdbc.sql("""
                    SELECT COUNT(1)
                    FROM role_assignments ra
                    JOIN role_permissions rp ON rp.role_id = ra.role_id
                    JOIN permissions p ON p.id = rp.permission_id
                    JOIN users u ON u.id = ra.user_id
                    WHERE ra.user_id = :userId
                      AND u.status = 'ACTIVE'
                      AND ra.revoked_at IS NULL
                      AND ra.starts_at <= now()
                      AND (ra.ends_at IS NULL OR ra.ends_at > now())
                      AND p.code = :permissionCode
                      AND (ra.association_id IS NULL OR ra.association_id = :associationId)
                    """)
                    .param("userId", userId)
                    .param("permissionCode", permissionCode)
                    .param("associationId", associationId)
                    .query(Integer.class)
                    .single();
        }

        return count != null && count > 0;
    }

    @Override
    public void requirePermission(UUID userId, String permissionCode, UUID associationId) {
        if (!hasPermission(userId, permissionCode, associationId)) {
            throw ApiException.forbidden(
                    "SCOPE_FORBIDDEN",
                    "You do not have permission (" + permissionCode + ") for this scope."
            );
        }
    }

    public Set<String> findRoles(UUID userId) {
        return jdbc.sql("""
                SELECT DISTINCT r.code
                FROM role_assignments ra
                JOIN roles r ON r.id = ra.role_id
                WHERE ra.user_id = :userId
                  AND ra.revoked_at IS NULL
                  AND ra.starts_at <= now()
                  AND (ra.ends_at IS NULL OR ra.ends_at > now())
                """)
                .param("userId", userId)
                .query(String.class)
                .list()
                .stream()
                .collect(Collectors.toSet());
    }

    public Set<String> findPermissions(UUID userId) {
        return jdbc.sql("""
                SELECT DISTINCT p.code
                FROM role_assignments ra
                JOIN role_permissions rp ON rp.role_id = ra.role_id
                JOIN permissions p ON p.id = rp.permission_id
                WHERE ra.user_id = :userId
                  AND ra.revoked_at IS NULL
                  AND ra.starts_at <= now()
                  AND (ra.ends_at IS NULL OR ra.ends_at > now())
                """)
                .param("userId", userId)
                .query(String.class)
                .list()
                .stream()
                .collect(Collectors.toSet());
    }

    public List<MeResponse.ScopedAssociation> findScopedAssociations(UUID userId) {
        Integer globalCount = jdbc.sql("""
                SELECT COUNT(1)
                FROM role_assignments ra
                JOIN roles r ON r.id = ra.role_id
                WHERE ra.user_id = :userId
                  AND ra.revoked_at IS NULL
                  AND ra.starts_at <= now()
                  AND (ra.ends_at IS NULL OR ra.ends_at > now())
                  AND ra.association_id IS NULL
                  AND r.code IN ('CENTRAL_ADMIN', 'SUPER_ADMIN')
                """)
                .param("userId", userId)
                .query(Integer.class)
                .single();

        if (globalCount != null && globalCount > 0) {
            return jdbc.sql("""
                    SELECT id, slug, name, 'CENTRAL_SCOPE' AS role_code
                    FROM associations
                    ORDER BY name ASC
                    """)
                    .query((rs, rowNum) -> new MeResponse.ScopedAssociation(
                            rs.getObject("id", UUID.class),
                            rs.getString("slug"),
                            rs.getString("name"),
                            rs.getString("role_code")
                    ))
                    .list();
        }

        return jdbc.sql("""
                SELECT DISTINCT a.id, a.slug, a.name, r.code AS role_code
                FROM role_assignments ra
                JOIN roles r ON r.id = ra.role_id
                JOIN associations a ON a.id = ra.association_id
                WHERE ra.user_id = :userId
                  AND ra.revoked_at IS NULL
                  AND ra.starts_at <= now()
                  AND (ra.ends_at IS NULL OR ra.ends_at > now())
                ORDER BY a.name ASC
                """)
                .param("userId", userId)
                .query((rs, rowNum) -> new MeResponse.ScopedAssociation(
                        rs.getObject("id", UUID.class),
                        rs.getString("slug"),
                        rs.getString("name"),
                        rs.getString("role_code")
                ))
                .list();
    }
}
