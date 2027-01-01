package edu.ucn.identity;

import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.db.PgTime;
import edu.ucn.platform.error.ApiException;
import edu.ucn.platform.web.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Handles Admin user management & verification queues:
 *   - GET   /api/v1/admin/verifications      (Pending students waiting for approval)
 *   - POST  /api/v1/admin/verifications/{userId}/approve
 *   - POST  /api/v1/admin/verifications/{userId}/reject
 *   - GET   /api/v1/admin/users              (Admin/Super Admin user list)
 *   - PATCH /api/v1/admin/users/{userId}     (Admin/Super Admin edit ANY field incl. email & phone)
 * Note: Self-profile updates (PATCH /api/v1/me/profile) live exclusively in MeController
 *       to prevent ambiguous mapping collisions and enforce mandatory Blood Group & Address.
 */
@RestController
@RequestMapping("/api/v1")
public class UserAdminController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final Set<String> PROTECTED_ROLES = Set.of("SUPER_ADMIN", "CENTRAL_ADMIN");

    private final UserManagementService userService;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;
    private final JdbcClient jdbc;

    public UserAdminController(
            UserManagementService userService,
            ScopeAuthorization scopeAuth,
            AuditLogger auditLogger,
            JdbcClient jdbc
    ) {
        this.userService = userService;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
        this.jdbc = jdbc;
    }

    /** Admin & Super Admin CAN update email, phone, studentNumber, location, bloodGroup, address, status, etc. */
    public record AdminUpdateUserRequest(
            @Email @Size(max = 254) String email,
            @Size(max = 120) String displayName,
            @Size(max = 64) String studentNumber,
            @Size(max = 120) String departmentName,
            @Size(max = 40) String batchLabel,
            @Size(max = 32) String phone,
            UUID homeGeoId,
            @Size(max = 80) String homeDistrict,
            @Size(max = 80) String homeUpazila,
            @Size(max = 6) String bloodGroup,
            @Size(max = 300) String presentAddress,
            @Size(max = 24) String status,
            @Size(max = 500) String reason
    ) {}

    public record AdminUserListItem(
            UUID userId,
            String email,
            String status,
            String studentNumber,
            String displayName,
            String departmentName,
            String batchLabel,
            String phone,
            String verificationStatus,
            String verificationReason,
            String roleCode,
            UUID associationId,
            String associationName,
            String homeDistrict,
            String homeUpazila,
            String bloodGroup,
            String presentAddress,
            Instant createdAt
    ) {}

    public record VerificationDecisionRequest(@Size(max = 500) String reason) {}
    public record AssignRoleRequest(
            @NotBlank @Size(max = 64) String roleCode,
            UUID associationId
    ) {}
    public record StatusReasonRequest(@Size(max = 500) String reason) {}

    @GetMapping("/admin/verifications")
    public PageResponse<UserManagementService.UserProfileDto> listVerifications(
            @RequestParam(required = false, defaultValue = "UNDER_REVIEW") String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication auth
    ) {
        return userService.listVerifications(
                currentUserId(auth),
                status,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))
        );
    }

    @PostMapping("/admin/verifications/{userId}/approve")
    public UserManagementService.UserProfileDto approveVerification(
            @PathVariable UUID userId,
            @Valid @RequestBody(required = false) VerificationDecisionRequest req,
            Authentication auth
    ) {
        return userService.approveVerification(
                currentUserId(auth),
                userId,
                req != null ? req.reason() : null
        );
    }

    @PostMapping("/admin/verifications/{userId}/reject")
    public UserManagementService.UserProfileDto rejectVerification(
            @PathVariable UUID userId,
            @Valid @RequestBody VerificationDecisionRequest req,
            Authentication auth
    ) {
        return userService.rejectVerification(
                currentUserId(auth),
                userId,
                req.reason()
        );
    }

    @GetMapping("/admin/users")
    public PageResponse<AdminUserListItem> listUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication auth
    ) {
        UUID actorId = currentUserId(auth);
        scopeAuth.requirePermission(actorId, "USER_MANAGE", null);
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        long offset = (long) safePage * safeSize;

        long total = jdbc.sql("SELECT COUNT(1) FROM users").query(Long.class).single();

        List<AdminUserListItem> items = jdbc.sql("""
                SELECT u.id AS user_id,
                       u.normalized_email AS email,
                       u.status AS user_status,
                       u.created_at,
                       sp.student_number,
                       COALESCE(sp.display_name, u.normalized_email) AS display_name,
                       sp.department_name,
                       sp.batch_label,
                       sp.phone,
                       COALESCE(sp.verification_status, 'UNVERIFIED') AS verification_status,
                       sp.verification_reason,
                       sp.home_district,
                       sp.home_upazila,
                       sp.blood_group,
                       sp.present_address,
                       COALESCE(ra_top.role_code, 'STUDENT') AS role_code,
                       ra_top.association_id,
                       ra_top.association_name
                FROM users u
                LEFT JOIN student_profiles sp ON sp.user_id = u.id
                LEFT JOIN LATERAL (
                    SELECT r.code AS role_code, ra.association_id, a.name AS association_name
                    FROM role_assignments ra
                    JOIN roles r ON r.id = ra.role_id
                    LEFT JOIN associations a ON a.id = ra.association_id
                    WHERE ra.user_id = u.id AND ra.revoked_at IS NULL
                    ORDER BY CASE r.code
                        WHEN 'SUPER_ADMIN' THEN 1
                        WHEN 'CENTRAL_ADMIN' THEN 2
                        WHEN 'ASSOCIATION_ADMIN' THEN 3
                        WHEN 'TREASURER' THEN 4
                        WHEN 'COMMITTEE_MEMBER' THEN 5
                        WHEN 'ALUMNI' THEN 6
                        WHEN 'MEMBER' THEN 7
                        ELSE 8
                    END, ra.granted_at DESC
                    LIMIT 1
                ) ra_top ON TRUE
                ORDER BY u.created_at DESC
                LIMIT :limit OFFSET :offset
                """)
                .param("limit", safeSize)
                .param("offset", offset)
                .query((rs, row) -> new AdminUserListItem(
                        rs.getObject("user_id", UUID.class),
                        rs.getString("email"),
                        rs.getString("user_status"),
                        rs.getString("student_number"),
                        rs.getString("display_name"),
                        rs.getString("department_name"),
                        rs.getString("batch_label"),
                        rs.getString("phone"),
                        rs.getString("verification_status"),
                        rs.getString("verification_reason"),
                        rs.getString("role_code"),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("association_name"),
                        rs.getString("home_district"),
                        rs.getString("home_upazila"),
                        rs.getString("blood_group"),
                        rs.getString("present_address"),
                        PgTime.readInstant(rs, "created_at")
                ))
                .list();

        int totalPages = (int) Math.ceil((double) total / Math.max(1, safeSize));
        return new PageResponse<>(items, safePage, safeSize, total, totalPages, safePage + 1 < totalPages);
    }

    @PatchMapping("/admin/users/{userId}")
    public UserManagementService.UserProfileDto adminUpdateUser(
            @PathVariable UUID userId,
            @Valid @RequestBody AdminUpdateUserRequest req,
            Authentication auth
    ) {
        UUID actorId = currentUserId(auth);
        boolean actorIsSuper = scopeAuth.hasPermission(actorId, "ROLE_MANAGE", null);
        assertNotProtectedUnlessSuper(actorIsSuper, userId);

        String beforeJson = snapshotUserJson(userId);
        UserManagementService.UserProfileDto updated = userService.adminUpdateUser(
                actorId,
                userId,
                new UserManagementService.AdminUpdateUserCommand(
                        req.email(),
                        req.displayName(),
                        req.studentNumber(),
                        req.departmentName(),
                        req.batchLabel(),
                        req.phone(),
                        req.homeGeoId(),
                        req.status(),
                        req.reason()
                )
        );
        if (req.homeDistrict() != null || req.homeUpazila() != null || req.bloodGroup() != null || req.presentAddress() != null) {
            jdbc.sql("""
                    UPDATE student_profiles
                    SET home_district = COALESCE(:dist, home_district),
                        home_upazila = COALESCE(:upz, home_upazila),
                        blood_group = COALESCE(:bg, blood_group),
                        present_address = COALESCE(:addr, present_address),
                        updated_at = now()
                    WHERE user_id = :u
                    """)
                    .param("dist", trimOrNull(req.homeDistrict()))
                    .param("upz", trimOrNull(req.homeUpazila()))
                    .param("bg", trimOrNull(req.bloodGroup()) != null ? req.bloodGroup().trim().toUpperCase() : null)
                    .param("addr", trimOrNull(req.presentAddress()))
                    .param("u", userId)
                    .update();
        }
        String afterJson = snapshotUserJson(userId);
        auditLogger.logWithDiff(
                actorId, DEFAULT_SEU_ID, null,
                "USER_UPDATED", "USER", userId,
                updated.displayName() != null ? updated.displayName() : updated.email(),
                req.reason() != null && !req.reason().isBlank() ? req.reason().trim() : "Admin updated user profile",
                beforeJson, afterJson
        );
        return updated;
    }

    /**
     * Appoints or updates a user's role. Only SUPER_ADMIN (ROLE_MANAGE) can assign or touch
     * SUPER_ADMIN / CENTRAL_ADMIN roles.
     */
    @PostMapping("/admin/users/{userId}/role")
    @Transactional
    public ResponseEntity<Map<String, Object>> assignRole(
            @PathVariable UUID userId,
            @Valid @RequestBody AssignRoleRequest req,
            Authentication auth
    ) {
        UUID actorId = currentUserId(auth);
        scopeAuth.requirePermission(actorId, "USER_MANAGE", null);
        String roleCode = req.roleCode().trim().toUpperCase();
        boolean actorIsSuper = scopeAuth.hasPermission(actorId, "ROLE_MANAGE", null);

        if (PROTECTED_ROLES.contains(roleCode) && !actorIsSuper) {
            throw ApiException.forbidden("SUPER_ADMIN_ONLY", "Only Super Admin can appoint Central or Super Admin roles.");
        }
        assertNotProtectedUnlessSuper(actorIsSuper, userId);

        String prevRole = jdbc.sql("""
                SELECT r.code FROM role_assignments ra
                JOIN roles r ON r.id = ra.role_id
                WHERE ra.user_id = :u AND ra.revoked_at IS NULL
                ORDER BY ra.granted_at DESC LIMIT 1
                """).param("u", userId).query(String.class).optional().orElse("NONE");

        UUID roleId = jdbc.sql("SELECT id FROM roles WHERE code = :c")
                .param("c", roleCode)
                .query(UUID.class)
                .optional()
                .orElseThrow(() -> ApiException.badRequest("INVALID_ROLE", "Unknown role code: " + roleCode));

        jdbc.sql("""
                UPDATE role_assignments
                SET revoked_at = now()
                WHERE user_id = :u AND revoked_at IS NULL
                """)
                .param("u", userId)
                .update();

        jdbc.sql("""
                INSERT INTO role_assignments (user_id, role_id, university_id, association_id, granted_by)
                VALUES (:u, :r, :univId, :assocId, :actor)
                """)
                .param("u", userId)
                .param("r", roleId)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", req.associationId())
                .param("actor", actorId)
                .update();

        auditLogger.logWithDiff(
                actorId, DEFAULT_SEU_ID, req.associationId(),
                "USER_ROLE_CHANGED", "USER", userId,
                resolveUserLabel(userId),
                "Role changed: " + prevRole + " -> " + roleCode,
                "{\"role\":\"" + prevRole + "\"}",
                "{\"role\":\"" + roleCode + "\"}"
        );
        return ResponseEntity.ok(Map.of("userId", userId, "roleCode", roleCode));
    }

    /**
     * Suspends, blocks (maps to DEACTIVATED per V002 constraint), or reactivates a user account.
     */
    @PostMapping("/admin/users/{userId}/{action}")
    @Transactional
    public ResponseEntity<Map<String, Object>> changeStatus(
            @PathVariable UUID userId,
            @PathVariable String action,
            @Valid @RequestBody(required = false) StatusReasonRequest req,
            Authentication auth
    ) {
        UUID actorId = currentUserId(auth);
        scopeAuth.requirePermission(actorId, "USER_MANAGE", null);
        boolean actorIsSuper = scopeAuth.hasPermission(actorId, "ROLE_MANAGE", null);
        assertNotProtectedUnlessSuper(actorIsSuper, userId);

        String targetStatus = switch (action.trim().toLowerCase()) {
            case "activate" -> "ACTIVE";
            case "suspend" -> "SUSPENDED";
            case "block" -> "DEACTIVATED";
            default -> throw ApiException.badRequest("INVALID_ACTION", "Action must be activate, suspend, or block.");
        };

        String prevStatus = jdbc.sql("SELECT status FROM users WHERE id = :u")
                .param("u", userId).query(String.class).optional().orElse("UNKNOWN");

        int updated = jdbc.sql("UPDATE users SET status = :s, updated_at = now() WHERE id = :u")
                .param("s", targetStatus)
                .param("u", userId)
                .update();
        if (updated == 0) {
            throw ApiException.notFound("USER_NOT_FOUND", "User not found.");
        }
        String reason = req != null && req.reason() != null ? req.reason().trim() : targetStatus;
        auditLogger.logWithDiff(
                actorId, DEFAULT_SEU_ID, null,
                "USER_" + targetStatus, "USER", userId,
                resolveUserLabel(userId), reason,
                "{\"status\":\"" + prevStatus + "\"}",
                "{\"status\":\"" + targetStatus + "\"}"
        );
        return ResponseEntity.ok(Map.of("userId", userId, "status", targetStatus));
    }

    /**
     * Safe soft-delete: deactivates the user and revokes all active role assignments while
     * preserving historical audit/finance/event foreign keys.
     */
    @DeleteMapping("/admin/users/{userId}")
    @Transactional
    public ResponseEntity<Void> deleteUser(
            @PathVariable UUID userId,
            @RequestParam(required = false) String reason,
            Authentication auth
    ) {
        UUID actorId = currentUserId(auth);
        scopeAuth.requirePermission(actorId, "USER_MANAGE", null);
        boolean actorIsSuper = scopeAuth.hasPermission(actorId, "ROLE_MANAGE", null);
        assertNotProtectedUnlessSuper(actorIsSuper, userId);

        String beforeJson = snapshotUserJson(userId);
        String label = resolveUserLabel(userId);

        jdbc.sql("UPDATE role_assignments SET revoked_at = now() WHERE user_id = :u AND revoked_at IS NULL")
                .param("u", userId)
                .update();
        int updated = jdbc.sql("UPDATE users SET status = 'DEACTIVATED', updated_at = now() WHERE id = :u")
                .param("u", userId)
                .update();
        if (updated == 0) {
            throw ApiException.notFound("USER_NOT_FOUND", "User not found.");
        }
        String auditNote = (reason != null && !reason.isBlank()) ? reason.trim() : "Soft-deactivated by admin";
        auditLogger.logWithDiff(
                actorId, DEFAULT_SEU_ID, null,
                "USER_DELETED", "USER", userId,
                label, auditNote,
                beforeJson, "{\"status\":\"DEACTIVATED\"}"
        );
        return ResponseEntity.noContent().build();
    }

    private String resolveUserLabel(UUID userId) {
        return jdbc.sql("""
                SELECT COALESCE(sp.display_name, u.normalized_email)
                FROM users u
                LEFT JOIN student_profiles sp ON sp.user_id = u.id
                WHERE u.id = :u
                """).param("u", userId).query(String.class).optional().orElse(userId.toString());
    }

    private String snapshotUserJson(UUID userId) {
        return jdbc.sql("""
                SELECT u.normalized_email, u.status,
                       COALESCE(sp.display_name, '') AS display_name,
                       COALESCE(sp.phone, '') AS phone,
                       COALESCE(sp.department_name, '') AS dept
                FROM users u
                LEFT JOIN student_profiles sp ON sp.user_id = u.id
                WHERE u.id = :u
                """)
                .param("u", userId)
                .query((rs, r) -> "{"
                        + "\"email\":\"" + esc(rs.getString("normalized_email")) + "\","
                        + "\"status\":\"" + esc(rs.getString("status")) + "\","
                        + "\"name\":\"" + esc(rs.getString("display_name")) + "\","
                        + "\"phone\":\"" + esc(rs.getString("phone")) + "\","
                        + "\"department\":\"" + esc(rs.getString("dept")) + "\""
                        + "}")
                .optional()
                .orElse(null);
    }

    private String trimOrNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private String esc(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ").replace("\r", " ");
    }

    private void assertNotProtectedUnlessSuper(boolean actorIsSuper, UUID targetUserId) {
        Integer superCount = jdbc.sql("""
                SELECT COUNT(1) FROM role_assignments ra
                JOIN roles r ON r.id = ra.role_id
                WHERE ra.user_id = :u AND ra.revoked_at IS NULL AND r.code = 'SUPER_ADMIN'
                """)
                .param("u", targetUserId)
                .query(Integer.class)
                .single();
        if (superCount != null && superCount > 0) {
            throw ApiException.forbidden("SUPER_ADMIN_PROTECTED", "Super Admin account cannot be modified this way.");
        }
        if (!actorIsSuper) {
            Integer centralCount = jdbc.sql("""
                    SELECT COUNT(1) FROM role_assignments ra
                    JOIN roles r ON r.id = ra.role_id
                    WHERE ra.user_id = :u AND ra.revoked_at IS NULL AND r.code = 'CENTRAL_ADMIN'
                    """)
                    .param("u", targetUserId)
                    .query(Integer.class)
                    .single();
            if (centralCount != null && centralCount > 0) {
                throw ApiException.forbidden("CENTRAL_ADMIN_PROTECTED", "Only Super Admin can manage Central Admin accounts.");
            }
        }
    }

    private UUID currentUserId(Authentication auth) {
        return UUID.fromString(auth.getName());
    }
}
