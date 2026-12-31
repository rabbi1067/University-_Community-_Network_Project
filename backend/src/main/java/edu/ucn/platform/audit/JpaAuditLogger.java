package edu.ucn.platform.audit;

import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * PostgreSQL adapter for {@link AuditLogger}.
 */
@Component
public class JpaAuditLogger implements AuditLogger {

    private final AuditLogRepository auditLogRepository;

    public JpaAuditLogger(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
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
        auditLogRepository.save(new AuditLog(
                actorId,
                universityId,
                associationId,
                action,
                resourceType,
                resourceId,
                reason
        ));
    }
}
