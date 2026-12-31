package edu.ucn.platform.audit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "actor_id")
    private UUID actorId;

    @Column(name = "university_id")
    private UUID universityId;

    @Column(name = "association_id")
    private UUID associationId;

    @Column(nullable = false, length = 96)
    private String action;

    @Column(name = "resource_type", nullable = false, length = 64)
    private String resourceType;

    @Column(name = "resource_id")
    private UUID resourceId;

    @Column(length = 500)
    private String reason;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt = Instant.now();

    protected AuditLog() {}

    public AuditLog(
            UUID actorId,
            UUID universityId,
            UUID associationId,
            String action,
            String resourceType,
            UUID resourceId,
            String reason
    ) {
        this.actorId = actorId;
        this.universityId = universityId;
        this.associationId = associationId;
        this.action = action;
        this.resourceType = resourceType;
        this.resourceId = resourceId;
        this.reason = reason;
        this.occurredAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getAction() { return action; }
    public Instant getOccurredAt() { return occurredAt; }
}
