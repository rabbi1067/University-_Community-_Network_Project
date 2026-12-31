package edu.ucn.identity;

import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import edu.ucn.platform.web.PageResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * SRP: Handles:
 *   1. User self-profile editing (email is FIXED — cannot be changed by regular users!)
 *   2. Admin/Super Admin full user editing (including email, phone, student ID, status)
 *   3. Admin/Super Admin verification gate (approve/reject BEFORE member access)
 */
@Service
public class UserManagementService {

    private static final Set<String> ALLOWED_USER_STATUSES = Set.of("ACTIVE", "SUSPENDED", "DEACTIVATED");

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;
    private final JdbcClient jdbc;

    public UserManagementService(
            UserRepository userRepository,
            StudentProfileRepository profileRepository,
            ScopeAuthorization scopeAuth,
            AuditLogger auditLogger,
            JdbcClient jdbc
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
        this.jdbc = jdbc;
    }

    public record UserProfileDto(
            UUID userId,
            String email,
            String status,
            String studentNumber,
            String displayName,
            String departmentName,
            String batchLabel,
            UUID homeGeoId,
            String phone,
            String verificationStatus,
            String verificationReason
    ) {
        static UserProfileDto from(User u, StudentProfile p) {
            return new UserProfileDto(
                    u.getId(),
                    u.getNormalizedEmail(),
                    u.getStatus(),
                    p.getStudentNumber(),
                    p.getDisplayName(),
                    p.getDepartmentName(),
                    p.getBatchLabel(),
                    p.getHomeGeoId(),
                    p.getPhone(),
                    p.getVerificationStatus(),
                    p.getVerificationReason()
            );
        }
    }

    /** Self-edit DTO intentionally has NO email, status, studentNumber, or verificationStatus fields. */
    public record UpdateMyProfileCommand(
            String displayName,
            String departmentName,
            String batchLabel,
            String phone,
            UUID homeGeoId
    ) {}

    /** Admin/Super-Admin edit DTO allows changing email, phone, studentNumber, status, etc. */
    public record AdminUpdateUserCommand(
            String email,
            String displayName,
            String studentNumber,
            String departmentName,
            String batchLabel,
            String phone,
            UUID homeGeoId,
            String status,
            String reason
    ) {}

    @Transactional
    public UserProfileDto updateMyProfile(UUID actorId, UpdateMyProfileCommand cmd) {
        User user = userRepository.findById(actorId)
                .filter(User::isActive)
                .orElseThrow(() -> ApiException.unauthorized("ACCOUNT_INACTIVE", "Account is not active."));

        StudentProfile profile = profileRepository.findByUserId(actorId)
                .orElseThrow(() -> ApiException.notFound("PROFILE_NOT_FOUND", "Student profile not found."));

        // Email is deliberately NOT modifiable by regular users
        profile.updateSelf(cmd.displayName(), cmd.departmentName(), cmd.batchLabel(), cmd.phone(), cmd.homeGeoId());
        StudentProfile saved = profileRepository.save(profile);

        auditLogger.log(actorId, saved.getUniversityId(), null,
                "PROFILE_SELF_UPDATED", "USER", actorId, "User updated own profile (email unchanged)");

        return UserProfileDto.from(user, saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<UserProfileDto> listVerifications(UUID actorId, String status, Pageable pageable) {
        scopeAuth.requirePermission(actorId, "VERIFICATION_DECIDE", null);
        String targetStatus = (status == null || status.isBlank()) ? "UNDER_REVIEW" : status.trim().toUpperCase();
        int size = pageable.getPageSize();
        long offset = pageable.getOffset();

        long total = jdbc.sql("SELECT COUNT(1) FROM student_profiles WHERE verification_status = :status")
                .param("status", targetStatus)
                .query(Long.class)
                .single();

        List<UserProfileDto> items = jdbc.sql("""
                SELECT sp.user_id, COALESCE(u.normalized_email, '') AS email, COALESCE(u.status, 'UNKNOWN') AS user_status,
                       sp.student_number, sp.display_name, sp.department_name, sp.batch_label,
                       sp.home_geo_id, sp.phone, sp.verification_status, sp.verification_reason
                FROM student_profiles sp
                LEFT JOIN users u ON u.id = sp.user_id
                WHERE sp.verification_status = :status
                ORDER BY sp.created_at DESC
                LIMIT :limit OFFSET :offset
                """)
                .param("status", targetStatus)
                .param("limit", size)
                .param("offset", offset)
                .query((rs, row) -> new UserProfileDto(
                        rs.getObject("user_id", UUID.class),
                        rs.getString("email"),
                        rs.getString("user_status"),
                        rs.getString("student_number"),
                        rs.getString("display_name"),
                        rs.getString("department_name"),
                        rs.getString("batch_label"),
                        rs.getObject("home_geo_id", UUID.class),
                        rs.getString("phone"),
                        rs.getString("verification_status"),
                        rs.getString("verification_reason")
                ))
                .list();

        int totalPages = (int) Math.ceil((double) total / Math.max(1, size));
        return new PageResponse<>(items, pageable.getPageNumber(), size, total, totalPages, pageable.getPageNumber() + 1 < totalPages);
    }

    @Transactional
    public UserProfileDto approveVerification(UUID actorId, UUID targetUserId, String reason) {
        scopeAuth.requirePermission(actorId, "VERIFICATION_DECIDE", null);

        if (actorId.equals(targetUserId)) {
            throw ApiException.forbidden("SELF_APPROVAL_DENIED", "You cannot verify your own account.");
        }

        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User account not found."));
        StudentProfile profile = profileRepository.findByUserId(targetUserId)
                .orElseThrow(() -> ApiException.notFound("PROFILE_NOT_FOUND", "Student profile not found."));

        if ("VERIFIED".equals(profile.getVerificationStatus())) {
            throw ApiException.conflict("ALREADY_VERIFIED", "This student is already verified.");
        }

        profile.approveVerification(actorId, reason != null ? reason.trim() : null);
        StudentProfile saved = profileRepository.save(profile);

        auditLogger.log(actorId, saved.getUniversityId(), null,
                "STUDENT_VERIFIED", "USER", targetUserId, reason);

        return UserProfileDto.from(user, saved);
    }

    @Transactional
    public UserProfileDto rejectVerification(UUID actorId, UUID targetUserId, String reason) {
        scopeAuth.requirePermission(actorId, "VERIFICATION_DECIDE", null);

        if (reason == null || reason.isBlank()) {
            throw ApiException.badRequest("REASON_REQUIRED", "A reason is required when rejecting verification.");
        }

        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User account not found."));
        StudentProfile profile = profileRepository.findByUserId(targetUserId)
                .orElseThrow(() -> ApiException.notFound("PROFILE_NOT_FOUND", "Student profile not found."));

        profile.rejectVerification(actorId, reason.trim());
        StudentProfile saved = profileRepository.save(profile);

        auditLogger.log(actorId, saved.getUniversityId(), null,
                "STUDENT_VERIFICATION_REJECTED", "USER", targetUserId, reason.trim());

        return UserProfileDto.from(user, saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<UserProfileDto> listUsers(UUID actorId, Pageable pageable) {
        scopeAuth.requirePermission(actorId, "USER_MANAGE", null);
        int size = pageable.getPageSize();
        long offset = pageable.getOffset();

        long total = jdbc.sql("SELECT COUNT(1) FROM users").query(Long.class).single();

        List<UserProfileDto> items = jdbc.sql("""
                SELECT u.id AS user_id, u.normalized_email AS email, u.status AS user_status,
                       sp.student_number, COALESCE(sp.display_name, u.normalized_email) AS display_name,
                       sp.department_name, sp.batch_label, sp.home_geo_id, sp.phone,
                       COALESCE(sp.verification_status, 'UNVERIFIED') AS verification_status,
                       sp.verification_reason
                FROM users u
                LEFT JOIN student_profiles sp ON sp.user_id = u.id
                ORDER BY u.created_at DESC
                LIMIT :limit OFFSET :offset
                """)
                .param("limit", size)
                .param("offset", offset)
                .query((rs, row) -> new UserProfileDto(
                        rs.getObject("user_id", UUID.class),
                        rs.getString("email"),
                        rs.getString("user_status"),
                        rs.getString("student_number"),
                        rs.getString("display_name"),
                        rs.getString("department_name"),
                        rs.getString("batch_label"),
                        rs.getObject("home_geo_id", UUID.class),
                        rs.getString("phone"),
                        rs.getString("verification_status"),
                        rs.getString("verification_reason")
                ))
                .list();

        int totalPages = (int) Math.ceil((double) total / Math.max(1, size));
        return new PageResponse<>(items, pageable.getPageNumber(), size, total, totalPages, pageable.getPageNumber() + 1 < totalPages);
    }

    @Transactional
    public UserProfileDto adminUpdateUser(UUID actorId, UUID targetUserId, AdminUpdateUserCommand cmd) {
        scopeAuth.requirePermission(actorId, "USER_MANAGE", null);

        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User account not found."));
        StudentProfile profile = profileRepository.findByUserId(targetUserId)
                .orElseThrow(() -> ApiException.notFound("PROFILE_NOT_FOUND", "Student profile not found."));

        if (cmd.email() != null && !cmd.email().isBlank()) {
            String normalized = cmd.email().trim().toLowerCase();
            if (!normalized.equals(user.getNormalizedEmail())) {
                if (userRepository.existsByNormalizedEmail(normalized)) {
                    throw ApiException.conflict("EMAIL_EXISTS", "Another account already uses this email.");
                }
                user.changeEmail(normalized);
            }
        }

        if (cmd.status() != null && !cmd.status().isBlank()) {
            String newStatus = cmd.status().trim().toUpperCase();
            if (!ALLOWED_USER_STATUSES.contains(newStatus)) {
                throw ApiException.badRequest("INVALID_STATUS", "Invalid account status.");
            }
            user.changeStatus(newStatus);
        }

        if (cmd.studentNumber() != null && !cmd.studentNumber().isBlank()) {
            String newNumber = cmd.studentNumber().trim();
            if (!newNumber.equals(profile.getStudentNumber())
                    && profileRepository.existsByUniversityIdAndStudentNumber(profile.getUniversityId(), newNumber)) {
                throw ApiException.conflict("STUDENT_NUMBER_EXISTS", "Another account already uses this student ID.");
            }
        }

        String normalizedPhone = cmd.phone();
        if (normalizedPhone != null && !normalizedPhone.isBlank()) {
            normalizedPhone = AuthController.normalizeBdPhone(normalizedPhone);
            if (!normalizedPhone.equals(profile.getPhone()) && profileRepository.existsByPhone(normalizedPhone)) {
                throw ApiException.conflict("PHONE_EXISTS", "Another account already uses this phone number.");
            }
        }

        profile.updateByAdmin(
                cmd.displayName(),
                cmd.studentNumber(),
                cmd.departmentName(),
                cmd.batchLabel(),
                normalizedPhone,
                cmd.homeGeoId()
        );

        User savedUser = userRepository.save(user);
        StudentProfile savedProfile = profileRepository.save(profile);

        auditLogger.log(actorId, savedProfile.getUniversityId(), null,
                "USER_UPDATED_BY_ADMIN", "USER", targetUserId, cmd.reason());

        return UserProfileDto.from(savedUser, savedProfile);
    }
}
