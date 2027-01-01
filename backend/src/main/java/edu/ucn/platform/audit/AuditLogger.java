package edu.ucn.platform.audit;

import java.util.UUID;

/**
 * DIP Port: Services depend on this small interface to log sensitive actions,
 * including optional before/after snapshots for forensic auditing.
 */
public interface AuditLogger {

    void log(
            UUID actorId,
            UUID universityId,
            UUID associationId,
            String action,
            String resourceType,
            UUID resourceId,
            String reason
    );

    default void logWithDiff(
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
        log(actorId, universityId, associationId, action, resourceType, resourceId, reason);
    }
}
