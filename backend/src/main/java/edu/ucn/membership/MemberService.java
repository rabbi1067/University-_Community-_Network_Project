package edu.ucn.membership;

import edu.ucn.association.Association;
import edu.ucn.association.AssociationRepository;
import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.identity.StudentProfile;
import edu.ucn.identity.StudentProfileRepository;
import edu.ucn.identity.User;
import edu.ucn.identity.UserRepository;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import edu.ucn.platform.web.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Shared business service for ALL 8 division associations (Dhaka, Rajshahi, etc.).
 * Enforces:
 *   1. Applicant must be ACTIVE and Admin-VERIFIED before applying or receiving member access.
 *   2. Scoped authorization: Rajshahi admin CANNOT read or decide Dhaka members.
 *   3. No self-approval: an admin cannot approve their own membership application.
 *   4. Full history + append-only audit log on every state transition.
 */
@Service
public class MemberService implements MemberReader, MembershipWriter {

    private static final List<MembershipStatus> OPEN_STATUSES = List.of(
            MembershipStatus.PENDING,
            MembershipStatus.APPROVED,
            MembershipStatus.SUSPENDED
    );

    private static final List<MembershipStatus> ACTIVE_DIVISION_STATUSES = List.of(
            MembershipStatus.APPROVED,
            MembershipStatus.SUSPENDED
    );

    private final MembershipRepository membershipRepository;
    private final MembershipHistoryRepository historyRepository;
    private final AssociationRepository associationRepository;
    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public MemberService(
            MembershipRepository membershipRepository,
            MembershipHistoryRepository historyRepository,
            AssociationRepository associationRepository,
            UserRepository userRepository,
            StudentProfileRepository profileRepository,
            ScopeAuthorization scopeAuth,
            AuditLogger auditLogger
    ) {
        this.membershipRepository = membershipRepository;
        this.historyRepository = historyRepository;
        this.associationRepository = associationRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<MemberDto> listMembers(
            UUID actorId,
            UUID associationId,
            MembershipStatus status,
            Pageable pageable
    ) {
        scopeAuth.requirePermission(actorId, "MEMBERS_READ", associationId);

        Page<Membership> page = (status == null)
                ? membershipRepository.findByAssociationIdOrderByCreatedAtDesc(associationId, pageable)
                : membershipRepository.findByAssociationIdAndStatusOrderByCreatedAtDesc(associationId, status, pageable);

        return PageResponse.from(page.map(MemberDto::from));
    }

    @Override
    @Transactional(readOnly = true)
    public List<MemberDto> listMyMemberships(UUID actorId) {
        return membershipRepository.findByUserIdOrderByCreatedAtDesc(actorId).stream()
                .map(MemberDto::from)
                .toList();
    }

    @Override
    @Transactional
    public MemberDto apply(UUID actorId, UUID associationId, boolean primary) {
        // Gate 1: Account must be active AND approved/verified by Admin before member access
        User applicant = userRepository.findById(actorId)
                .filter(User::isActive)
                .orElseThrow(() -> ApiException.unauthorized("ACCOUNT_INACTIVE", "Your account is not active."));

        StudentProfile profile = profileRepository.findByUserId(actorId)
                .orElseThrow(() -> ApiException.forbidden("VERIFICATION_REQUIRED", "Complete student verification first."));

        if (!profile.isVerified()) {
            throw ApiException.forbidden(
                    "VERIFICATION_REQUIRED",
                    "An administrator must approve your student account before you can apply for membership."
            );
        }

        Association association = associationRepository.findById(associationId)
                .orElseThrow(() -> ApiException.notFound("ASSOCIATION_NOT_FOUND", "Association not found."));

        if (!association.isActive()) {
            throw ApiException.conflict("ASSOCIATION_INACTIVE", "This association is not accepting applications yet.");
        }
        if (!association.isMembershipOpen()) {
            throw ApiException.conflict("APPLICATIONS_CLOSED", "Association admins have currently closed new membership applications.");
        }

        boolean alreadyInAnyDivision = membershipRepository.existsByUniversityIdAndUserIdAndStatusIn(
                association.getUniversityId(), applicant.getId(), ACTIVE_DIVISION_STATUSES
        );
        if (alreadyInAnyDivision) {
            throw ApiException.conflict(
                    "ALREADY_IN_AN_ASSOCIATION",
                    "You are already a member of a division association and cannot join another."
            );
        }

        boolean alreadyOpen = membershipRepository.existsByAssociationIdAndUserIdAndStatusIn(
                associationId, applicant.getId(), OPEN_STATUSES
        );
        if (alreadyOpen) {
            throw ApiException.conflict("DUPLICATE_MEMBERSHIP", "You already have an open or active membership here.");
        }

        Membership saved = membershipRepository.save(
                new Membership(association.getUniversityId(), association.getId(), applicant.getId(), primary)
        );
        historyRepository.save(new MembershipHistory(saved.getId(), null, MembershipStatus.PENDING.name(), applicant.getId(), "Applied"));
        auditLogger.log(
                applicant.getId(), association.getUniversityId(), association.getId(),
                "MEMBERSHIP_APPLIED", "MEMBERSHIP", saved.getId(), null
        );
        return MemberDto.from(saved);
    }

    @Override
    @Transactional
    public MemberDto approve(UUID actorId, UUID membershipId, String reason) {
        Membership membership = membershipRepository.findById(membershipId)
                .orElseThrow(() -> ApiException.notFound("MEMBERSHIP_NOT_FOUND", "Membership record not found."));

        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", membership.getAssociationId());

        if (actorId.equals(membership.getUserId())) {
            throw ApiException.forbidden("SELF_APPROVAL_DENIED", "You cannot approve your own membership.");
        }

        if (membership.getStatus() != MembershipStatus.PENDING) {
            throw ApiException.conflict("INVALID_STATE", "Only pending applications can be approved.");
        }

        // Ensure applicant is still active and verified at approval time
        User applicant = userRepository.findById(membership.getUserId())
                .filter(User::isActive)
                .orElseThrow(() -> ApiException.conflict("APPLICANT_INACTIVE", "Applicant account is not active."));
        StudentProfile profile = profileRepository.findByUserId(applicant.getId())
                .orElseThrow(() -> ApiException.conflict("VERIFICATION_REQUIRED", "Applicant profile not found."));
        if (!profile.isVerified()) {
            throw ApiException.conflict("VERIFICATION_REQUIRED", "Applicant must be verified by admin before membership approval.");
        }

        boolean alreadyApprovedElsewhere = membershipRepository.existsByUniversityIdAndUserIdAndStatusIn(
                membership.getUniversityId(), membership.getUserId(), ACTIVE_DIVISION_STATUSES
        );
        if (alreadyApprovedElsewhere) {
            throw ApiException.conflict(
                    "ALREADY_IN_AN_ASSOCIATION",
                    "This student is already an active member of another division association."
            );
        }

        String fromStatus = membership.getStatus().name();
        String membershipNumber = generateMembershipNumber();
        membership.approve(actorId, membershipNumber, reason);

        Membership saved = membershipRepository.save(membership);
        historyRepository.save(new MembershipHistory(saved.getId(), fromStatus, MembershipStatus.APPROVED.name(), actorId, reason));
        auditLogger.log(
                actorId, saved.getUniversityId(), saved.getAssociationId(),
                "MEMBERSHIP_APPROVED", "MEMBERSHIP", saved.getId(), reason
        );

        // Auto-withdraw all other pending applications for the same student across all other divisions
        List<Membership> competingPending = membershipRepository.findByUniversityIdAndUserIdAndStatusAndIdNot(
                saved.getUniversityId(), saved.getUserId(), MembershipStatus.PENDING, saved.getId()
        );
        for (Membership other : competingPending) {
            other.withdraw(actorId, "Auto-withdrawn after joining another division association");
            membershipRepository.save(other);
            historyRepository.save(new MembershipHistory(
                    other.getId(), MembershipStatus.PENDING.name(), MembershipStatus.WITHDRAWN.name(),
                    actorId, other.getReason()
            ));
            auditLogger.log(
                    actorId, other.getUniversityId(), other.getAssociationId(),
                    "MEMBERSHIP_AUTO_WITHDRAWN", "MEMBERSHIP", other.getId(), other.getReason()
            );
        }

        return MemberDto.from(saved);
    }

    @Override
    @Transactional
    public MemberDto reject(UUID actorId, UUID membershipId, String reason) {
        if (reason == null || reason.isBlank()) {
            throw ApiException.badRequest("REASON_REQUIRED", "A reason is required when rejecting an application.");
        }

        Membership membership = membershipRepository.findById(membershipId)
                .orElseThrow(() -> ApiException.notFound("MEMBERSHIP_NOT_FOUND", "Membership record not found."));

        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", membership.getAssociationId());

        if (membership.getStatus() != MembershipStatus.PENDING) {
            throw ApiException.conflict("INVALID_STATE", "Only pending applications can be rejected.");
        }

        String fromStatus = membership.getStatus().name();
        membership.reject(actorId, reason.trim());

        Membership saved = membershipRepository.save(membership);
        historyRepository.save(new MembershipHistory(saved.getId(), fromStatus, MembershipStatus.REJECTED.name(), actorId, reason.trim()));
        auditLogger.log(
                actorId, saved.getUniversityId(), saved.getAssociationId(),
                "MEMBERSHIP_REJECTED", "MEMBERSHIP", saved.getId(), reason.trim()
        );
        return MemberDto.from(saved);
    }

    private String generateMembershipNumber() {
        return "UCN-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
    }
}
