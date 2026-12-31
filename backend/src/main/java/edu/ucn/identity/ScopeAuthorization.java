package edu.ucn.identity;

import java.util.UUID;

/**
 * DIP + ISP contract for checking scoped permissions across every feature module.
 * Example: scopeAuth.requirePermission(userId, "MEMBERS_READ", associationId);
 */
public interface ScopeAuthorization {

    boolean hasPermission(UUID userId, String permissionCode, UUID associationId);

    void requirePermission(UUID userId, String permissionCode, UUID associationId);
}
