package edu.ucn.identity;

import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Returned by GET /api/v1/me.
 * Includes mandatory profile compliance metadata (Blood Group + Present Address, 7-day grace period).
 */
public record MeResponse(
        UUID userId,
        String email,
        String displayName,
        String phone,
        String avatarUrl,
        String verificationStatus,
        String bloodGroup,
        String presentAddress,
        String departmentName,
        String batchLabel,
        String homeDistrict,
        String homeUpazila,
        boolean profileComplete,
        int profileGraceDaysLeft,
        boolean profileRequired,
        Set<String> roles,
        Set<String> permissions,
        List<ScopedAssociation> associations
) {
    public record ScopedAssociation(
            UUID id,
            String slug,
            String name,
            String roleCode
    ) {}
}
