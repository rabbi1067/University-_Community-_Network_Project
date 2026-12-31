package edu.ucn.identity;

import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Tests proving:
 *   1. Regular users can update profile fields, while their email remains FIXED.
 *   2. Admin/Super Admin can edit ALL fields including email, phone, student ID, and status.
 *   3. Admin verification gate works (approve/reject/no self-approval).
 */
@ExtendWith(MockitoExtension.class)
class UserManagementServiceTest {

    @Mock UserRepository userRepository;
    @Mock StudentProfileRepository profileRepository;
    @Mock ScopeAuthorization scopeAuth;
    @Mock AuditLogger auditLogger;
    @Mock JdbcClient jdbc;

    @InjectMocks UserManagementService service;

    @Test
    void updateMyProfile_updatesAllowedFieldsAndKeepsEmailFixed() {
        UUID userId = UUID.randomUUID();
        User user = new User("fixed@seu.edu.bd", "hashed");
        StudentProfile profile = new StudentProfile(userId, UUID.randomUUID(), "20231001", "Old Name");

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(profileRepository.findByUserId(userId)).thenReturn(Optional.of(profile));
        when(profileRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        UserManagementService.UserProfileDto dto = service.updateMyProfile(
                userId,
                new UserManagementService.UpdateMyProfileCommand("New Name", "CSE", "Batch 63", "01700000000", null)
        );

        assertThat(dto.email()).isEqualTo("fixed@seu.edu.bd");
        assertThat(dto.displayName()).isEqualTo("New Name");
        assertThat(dto.phone()).isEqualTo("01700000000");
        assertThat(dto.studentNumber()).isEqualTo("20231001");
        verify(auditLogger).log(eq(userId), any(), eq(null), eq("PROFILE_SELF_UPDATED"), eq("USER"), eq(userId), any());
    }

    @Test
    void adminUpdateUser_canChangeEmailPhoneStudentIdAndStatus() {
        UUID adminId = UUID.randomUUID();
        UUID targetId = UUID.randomUUID();
        User target = new User("old@seu.edu.bd", "hashed");
        StudentProfile profile = new StudentProfile(targetId, UUID.randomUUID(), "20231001", "Student");

        when(userRepository.findById(targetId)).thenReturn(Optional.of(target));
        when(profileRepository.findByUserId(targetId)).thenReturn(Optional.of(profile));
        when(userRepository.existsByNormalizedEmail("new@seu.edu.bd")).thenReturn(false);
        when(profileRepository.existsByUniversityIdAndStudentNumber(any(), eq("20239999"))).thenReturn(false);
        when(userRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(profileRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        UserManagementService.UserProfileDto updated = service.adminUpdateUser(
                adminId,
                targetId,
                new UserManagementService.AdminUpdateUserCommand(
                        "New@SEU.edu.bd", "Corrected Name", "20239999", "EEE", "Batch 64",
                        "01811111111", null, "SUSPENDED", "Correction requested"
                )
        );

        verify(scopeAuth).requirePermission(adminId, "USER_MANAGE", null);
        assertThat(updated.email()).isEqualTo("new@seu.edu.bd");
        assertThat(updated.phone()).isEqualTo("01811111111");
        assertThat(updated.studentNumber()).isEqualTo("20239999");
        assertThat(updated.status()).isEqualTo("SUSPENDED");
        verify(auditLogger).log(eq(adminId), any(), eq(null), eq("USER_UPDATED_BY_ADMIN"), eq("USER"), eq(targetId), eq("Correction requested"));
    }

    @Test
    void adminUpdateUser_duplicateEmail_throwsConflict() {
        UUID adminId = UUID.randomUUID();
        UUID targetId = UUID.randomUUID();
        User target = new User("old@seu.edu.bd", "hashed");
        StudentProfile profile = new StudentProfile(targetId, UUID.randomUUID(), "20231001", "Student");

        when(userRepository.findById(targetId)).thenReturn(Optional.of(target));
        when(profileRepository.findByUserId(targetId)).thenReturn(Optional.of(profile));
        when(userRepository.existsByNormalizedEmail("taken@seu.edu.bd")).thenReturn(true);

        assertThatThrownBy(() -> service.adminUpdateUser(
                adminId,
                targetId,
                new UserManagementService.AdminUpdateUserCommand(
                        "taken@seu.edu.bd", null, null, null, null, null, null, null, "change"
                )
        )).isInstanceOf(ApiException.class).hasMessageContaining("already uses this email");
    }

    @Test
    void adminUpdateUser_invalidStatus_throwsBadRequest() {
        UUID adminId = UUID.randomUUID();
        UUID targetId = UUID.randomUUID();
        User target = new User("old@seu.edu.bd", "hashed");
        StudentProfile profile = new StudentProfile(targetId, UUID.randomUUID(), "20231001", "Student");

        when(userRepository.findById(targetId)).thenReturn(Optional.of(target));
        when(profileRepository.findByUserId(targetId)).thenReturn(Optional.of(profile));

        assertThatThrownBy(() -> service.adminUpdateUser(
                adminId,
                targetId,
                new UserManagementService.AdminUpdateUserCommand(
                        null, null, null, null, null, null, null, "SUPER_GOD_MODE", "bad"
                )
        )).isInstanceOf(ApiException.class).hasMessageContaining("Invalid account status");
    }

    @Test
    void approveVerification_selfApproval_isForbidden() {
        UUID adminId = UUID.randomUUID();

        assertThatThrownBy(() -> service.approveVerification(adminId, adminId, "self"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("cannot verify your own");
    }

    @Test
    void rejectVerification_blankReason_throwsBadRequest() {
        UUID adminId = UUID.randomUUID();
        UUID targetId = UUID.randomUUID();

        assertThatThrownBy(() -> service.rejectVerification(adminId, targetId, "  "))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("reason is required");
    }
}
