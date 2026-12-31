package edu.ucn.platform.audit;

import java.util.UUID;

/**
 * DIP Port: Services depend on this small interface to log sensitive actions,
 * without knowing whether logs are stored in PostgreSQL, a file, or an external service.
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
}
