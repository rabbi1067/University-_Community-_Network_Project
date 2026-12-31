package edu.ucn.membership;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface MembershipRepository extends JpaRepository<Membership, UUID> {

    Page<Membership> findByAssociationIdOrderByCreatedAtDesc(UUID associationId, Pageable pageable);

    Page<Membership> findByAssociationIdAndStatusOrderByCreatedAtDesc(
            UUID associationId,
            MembershipStatus status,
            Pageable pageable
    );

    List<Membership> findByUserIdOrderByCreatedAtDesc(UUID userId);

    boolean existsByAssociationIdAndUserIdAndStatusIn(
            UUID associationId,
            UUID userId,
            Collection<MembershipStatus> statuses
    );

    boolean existsByUniversityIdAndUserIdAndStatusIn(
            UUID universityId,
            UUID userId,
            Collection<MembershipStatus> statuses
    );

    List<Membership> findByUniversityIdAndUserIdAndStatusAndIdNot(
            UUID universityId,
            UUID userId,
            MembershipStatus status,
            UUID excludeId
    );
}
