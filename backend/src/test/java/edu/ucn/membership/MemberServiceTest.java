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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Full unit tests for {@link MemberService}, including verification gate & self-approval guard.
 */
@ExtendWith(MockitoExtension.class)
class MemberServiceTest {

    @Mock MembershipRepository membershipRepository;
    @Mock MembershipHistoryRepository historyRepository;
    @Mock AssociationRepository associationRepository;
    @Mock UserRepository userRepository;
    @Mock StudentProfileRepository profileRepository;
    @Mock ScopeAuthorization scopeAuth;
    @Mock AuditLogger auditLogger;

    @InjectMocks MemberService memberService;

    @Test
    void listMembers_withoutStatusFilter_enforcesScopeAndReturnsPage() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        Pageable pageable = PageRequest.of(0, 20);
        Membership m = new Membership(UUID.randomUUID(), assocId, UUID.randomUUID(), true);

        when(membershipRepository.findByAssociationIdOrderByCreatedAtDesc(assocId, pageable))
                .thenReturn(new PageImpl<>(List.of(m), pageable, 1));

        PageResponse<MemberDto> result = memberService.listMembers(actorId, assocId, null, pageable);

        verify(scopeAuth).requirePermission(actorId, "MEMBERS_READ", assocId);
        assertThat(result.items()).hasSize(1);
    }

    @Test
    void listMembers_withStatusFilter_enforcesScopeAndFilters() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        Pageable pageable = PageRequest.of(0, 10);

        when(membershipRepository.findByAssociationIdAndStatusOrderByCreatedAtDesc(
                assocId, MembershipStatus.PENDING, pageable))
                .thenReturn(new PageImpl<>(List.of(), pageable, 0));

        memberService.listMembers(actorId, assocId, MembershipStatus.PENDING, pageable);

        verify(scopeAuth).requirePermission(actorId, "MEMBERS_READ", assocId);
    }

    @Test
    void listMyMemberships_returnsOnlyActorsMemberships() {
        UUID actorId = UUID.randomUUID();
        Membership m = new Membership(UUID.randomUUID(), UUID.randomUUID(), actorId, true);
        when(membershipRepository.findByUserIdOrderByCreatedAtDesc(actorId)).thenReturn(List.of(m));

        List<MemberDto> result = memberService.listMyMemberships(actorId);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).userId()).isEqualTo(actorId);
    }

    @Test
    void apply_unverifiedUser_isBlockedUntilAdminApproves() {
        UUID actorId = UUID.randomUUID();
        User activeUser = activeUser(actorId);
        StudentProfile unverified = new StudentProfile(actorId, UUID.randomUUID(), "20230001", "Student");
        when(userRepository.findById(actorId)).thenReturn(Optional.of(activeUser));
        when(profileRepository.findByUserId(actorId)).thenReturn(Optional.of(unverified));

        assertThatThrownBy(() -> memberService.apply(actorId, UUID.randomUUID(), true))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("administrator must approve");
    }

    @Test
    void apply_inactiveAssociation_throwsConflict() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        stubVerifiedApplicant(actorId);
        Association onboarding = mock(Association.class);
        when(onboarding.isActive()).thenReturn(false);
        when(associationRepository.findById(assocId)).thenReturn(Optional.of(onboarding));

        assertThatThrownBy(() -> memberService.apply(actorId, assocId, true))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("not accepting applications");
    }

    @Test
    void apply_duplicateMembership_throwsConflict() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        stubVerifiedApplicant(actorId);
        Association active = mock(Association.class);
        when(active.isActive()).thenReturn(true);
        when(active.isMembershipOpen()).thenReturn(true);
        when(associationRepository.findById(assocId)).thenReturn(Optional.of(active));
        when(membershipRepository.existsByAssociationIdAndUserIdAndStatusIn(eq(assocId), eq(actorId), any()))
                .thenReturn(true);

        assertThatThrownBy(() -> memberService.apply(actorId, assocId, true))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("already have an open or active membership");
    }

    @Test
    void apply_verifiedApplicant_createsPendingAndAudits() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        UUID univId = UUID.randomUUID();
        stubVerifiedApplicant(actorId);
        Association active = mock(Association.class);
        when(active.isActive()).thenReturn(true);
        when(active.isMembershipOpen()).thenReturn(true);
        when(active.getId()).thenReturn(assocId);
        when(active.getUniversityId()).thenReturn(univId);
        when(associationRepository.findById(assocId)).thenReturn(Optional.of(active));
        when(membershipRepository.existsByAssociationIdAndUserIdAndStatusIn(eq(assocId), eq(actorId), any()))
                .thenReturn(false);
        when(membershipRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        MemberDto created = memberService.apply(actorId, assocId, true);

        assertThat(created.status()).isEqualTo(MembershipStatus.PENDING);
        verify(historyRepository).save(any(MembershipHistory.class));
        verify(auditLogger).log(eq(actorId), eq(univId), eq(assocId), eq("MEMBERSHIP_APPLIED"), eq("MEMBERSHIP"), any(), any());
    }

    @Test
    void approve_selfApproval_isForbidden() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        UUID membershipId = UUID.randomUUID();
        Membership own = new Membership(UUID.randomUUID(), assocId, actorId, true);
        when(membershipRepository.findById(membershipId)).thenReturn(Optional.of(own));

        assertThatThrownBy(() -> memberService.approve(actorId, membershipId, "self"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("cannot approve your own");
    }

    @Test
    void approve_validPendingAndVerifiedApplicant_setsApprovedAndUniqueNumber() {
        UUID actorId = UUID.randomUUID();
        UUID applicantId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        UUID univId = UUID.randomUUID();
        UUID membershipId = UUID.randomUUID();

        Membership pending = new Membership(univId, assocId, applicantId, true);
        when(membershipRepository.findById(membershipId)).thenReturn(Optional.of(pending));
        stubVerifiedApplicant(applicantId);
        when(membershipRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        MemberDto approved = memberService.approve(actorId, membershipId, "Verified");

        assertThat(approved.status()).isEqualTo(MembershipStatus.APPROVED);
        assertThat(approved.membershipNumber()).matches("^UCN-[A-F0-9]{12}$");
        verify(scopeAuth).requirePermission(actorId, "MEMBERS_DECIDE", assocId);
        verify(historyRepository).save(any(MembershipHistory.class));
        verify(auditLogger).log(eq(actorId), eq(univId), eq(assocId), eq("MEMBERSHIP_APPROVED"), eq("MEMBERSHIP"), any(), eq("Verified"));
    }

    @Test
    void approve_unverifiedApplicant_throwsConflict() {
        UUID actorId = UUID.randomUUID();
        UUID applicantId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        UUID membershipId = UUID.randomUUID();

        Membership pending = new Membership(UUID.randomUUID(), assocId, applicantId, true);
        when(membershipRepository.findById(membershipId)).thenReturn(Optional.of(pending));
        User activeUser = activeUser(applicantId);
        StudentProfile unverified = new StudentProfile(applicantId, UUID.randomUUID(), "20230002", "User");
        when(userRepository.findById(applicantId)).thenReturn(Optional.of(activeUser));
        when(profileRepository.findByUserId(applicantId)).thenReturn(Optional.of(unverified));

        assertThatThrownBy(() -> memberService.approve(actorId, membershipId, "ok"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("must be verified");
    }

    @Test
    void apply_applicationsClosedByAdmin_throwsConflict() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        stubVerifiedApplicant(actorId);
        Association closed = mock(Association.class);
        when(closed.isActive()).thenReturn(true);
        when(closed.isMembershipOpen()).thenReturn(false);
        when(associationRepository.findById(assocId)).thenReturn(Optional.of(closed));

        assertThatThrownBy(() -> memberService.apply(actorId, assocId, true))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("closed new membership applications");
    }

    @Test
    void apply_alreadyApprovedInAnotherDivision_throwsConflict() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        UUID univId = UUID.randomUUID();
        stubVerifiedApplicant(actorId);
        Association active = mock(Association.class);
        when(active.isActive()).thenReturn(true);
        when(active.isMembershipOpen()).thenReturn(true);
        when(active.getUniversityId()).thenReturn(univId);
        when(associationRepository.findById(assocId)).thenReturn(Optional.of(active));
        when(membershipRepository.existsByUniversityIdAndUserIdAndStatusIn(eq(univId), eq(actorId), any()))
                .thenReturn(true);

        assertThatThrownBy(() -> memberService.apply(actorId, assocId, true))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("already a member of a division association");
    }

    @Test
    void approve_autoWithdrawsCompetingPendingRequests() {
        UUID actorId = UUID.randomUUID();
        UUID applicantId = UUID.randomUUID();
        UUID univId = UUID.randomUUID();
        UUID rajshahiId = UUID.randomUUID();
        UUID dhakaId = UUID.randomUUID();
        UUID approvedId = UUID.randomUUID();

        Membership rajPending = new Membership(univId, rajshahiId, applicantId, true);
        Membership dhakaCompeting = new Membership(univId, dhakaId, applicantId, true);

        when(membershipRepository.findById(approvedId)).thenReturn(Optional.of(rajPending));
        when(membershipRepository.existsByUniversityIdAndUserIdAndStatusIn(eq(univId), eq(applicantId), any()))
                .thenReturn(false);
        stubVerifiedApplicant(applicantId);
        when(membershipRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(membershipRepository.findByUniversityIdAndUserIdAndStatusAndIdNot(
                eq(univId), eq(applicantId), eq(MembershipStatus.PENDING), any()))
                .thenReturn(List.of(dhakaCompeting));

        MemberDto result = memberService.approve(actorId, approvedId, "Approved");

        assertThat(result.status()).isEqualTo(MembershipStatus.APPROVED);
        assertThat(dhakaCompeting.getStatus()).isEqualTo(MembershipStatus.WITHDRAWN);
        verify(auditLogger).log(eq(actorId), eq(univId), eq(dhakaId), eq("MEMBERSHIP_AUTO_WITHDRAWN"), eq("MEMBERSHIP"), any(), any());
    }

    @Test
    void reject_blankReason_throwsBadRequest() {
        assertThatThrownBy(() -> memberService.reject(UUID.randomUUID(), UUID.randomUUID(), "   "))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("reason is required");

        verify(scopeAuth, never()).requirePermission(any(), any(), any());
    }

    @Test
    void reject_validPending_setsRejectedAndAudits() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        UUID univId = UUID.randomUUID();
        UUID membershipId = UUID.randomUUID();

        Membership pending = new Membership(univId, assocId, UUID.randomUUID(), true);
        when(membershipRepository.findById(membershipId)).thenReturn(Optional.of(pending));
        when(membershipRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        MemberDto rejected = memberService.reject(actorId, membershipId, "Missing ID proof");

        assertThat(rejected.status()).isEqualTo(MembershipStatus.REJECTED);
        assertThat(rejected.reason()).isEqualTo("Missing ID proof");
        verify(auditLogger).log(eq(actorId), eq(univId), eq(assocId), eq("MEMBERSHIP_REJECTED"), eq("MEMBERSHIP"), any(), eq("Missing ID proof"));
    }

    private User activeUser(UUID userId) {
        User user = mock(User.class);
        when(user.getId()).thenReturn(userId);
        when(user.isActive()).thenReturn(true);
        return user;
    }

    private void stubVerifiedApplicant(UUID userId) {
        User user = activeUser(userId);
        StudentProfile verified = new StudentProfile(userId, UUID.randomUUID(), "20230001", "Verified Student");
        verified.approveVerification(UUID.randomUUID(), "Approved");
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(profileRepository.findByUserId(userId)).thenReturn(Optional.of(verified));
    }
}
