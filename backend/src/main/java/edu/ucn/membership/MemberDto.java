package edu.ucn.membership;

import java.time.Instant;
import java.util.UUID;

/**
 * Safe API DTO for the Members sidebar view (no password hashes or private phone numbers).
 */
public record MemberDto(
        UUID id,
        UUID associationId,
        UUID userId,
        MembershipStatus status,
        boolean primary,
        String membershipNumber,
        String reason,
        Instant appliedAt,
        Instant decidedAt,
        Long version
) {
    public static MemberDto from(Membership m) {
        return new MemberDto(
                m.getId(),
                m.getAssociationId(),
                m.getUserId(),
                m.getStatus(),
                m.isPrimary(),
                m.getMembershipNumber(),
                m.getReason(),
                m.getAppliedAt(),
                m.getDecidedAt(),
                m.getVersion()
        );
    }
}
