package edu.ucn.membership;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "memberships")
public class Membership {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "university_id", nullable = false)
    private UUID universityId;

    @Column(name = "association_id", nullable = false)
    private UUID associationId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private MembershipStatus status = MembershipStatus.PENDING;

    @Column(name = "is_primary", nullable = false)
    private boolean primary;

    @Column(name = "membership_number", unique = true, length = 64)
    private String membershipNumber;

    @Column(length = 500)
    private String reason;

    @Column(name = "applied_at", nullable = false)
    private Instant appliedAt = Instant.now();

    @Column(name = "decided_by")
    private UUID decidedBy;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Version
    private Long version;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected Membership() {}

    public Membership(UUID universityId, UUID associationId, UUID userId, boolean primary) {
        this.universityId = universityId;
        this.associationId = associationId;
        this.userId = userId;
        this.primary = primary;
        this.status = MembershipStatus.PENDING;
        this.appliedAt = Instant.now();
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getUniversityId() { return universityId; }
    public UUID getAssociationId() { return associationId; }
    public UUID getUserId() { return userId; }
    public MembershipStatus getStatus() { return status; }
    public boolean isPrimary() { return primary; }
    public String getMembershipNumber() { return membershipNumber; }
    public String getReason() { return reason; }
    public Instant getAppliedAt() { return appliedAt; }
    public UUID getDecidedBy() { return decidedBy; }
    public Instant getDecidedAt() { return decidedAt; }
    public Long getVersion() { return version; }

    public void approve(UUID actorId, String membershipNumber, String reason) {
        this.status = MembershipStatus.APPROVED;
        this.decidedBy = actorId;
        this.decidedAt = Instant.now();
        this.membershipNumber = membershipNumber;
        this.reason = reason;
        this.updatedAt = Instant.now();
    }

    public void reject(UUID actorId, String reason) {
        this.status = MembershipStatus.REJECTED;
        this.decidedBy = actorId;
        this.decidedAt = Instant.now();
        this.reason = reason;
        this.updatedAt = Instant.now();
    }

    /** Automatically withdraws competing pending requests once another division approves this user. */
    public void withdraw(UUID actorId, String reason) {
        this.status = MembershipStatus.WITHDRAWN;
        this.decidedBy = actorId;
        this.decidedAt = Instant.now();
        this.reason = reason;
        this.updatedAt = Instant.now();
    }
}
