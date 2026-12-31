package edu.ucn.association;

import java.util.UUID;

/**
 * Public-safe DTO for an association (never exposes internal entities).
 */
public record AssociationDto(
        UUID id,
        String slug,
        String name,
        String level,
        AssociationStatus status,
        String description,
        String mission,
        boolean membershipOpen,
        boolean joinable
) {
    public static AssociationDto from(Association a) {
        return new AssociationDto(
                a.getId(),
                a.getSlug(),
                a.getName(),
                a.getLevel(),
                a.getStatus(),
                a.getDescription(),
                a.getMission(),
                a.isMembershipOpen(),
                a.isJoinable()
        );
    }
}
