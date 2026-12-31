package edu.ucn.identity;

import edu.ucn.platform.db.PgTime;
import edu.ucn.platform.error.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Powers the shared dashboard.html shell, self-profile updates, and mandatory 7-day
 * Blood Group + Present Address enforcement across all roles (Student -> Super Admin).
 */
@RestController
@RequestMapping("/api/v1/me")
public class MeController {

    private static final int GRACE_DAYS = 7;
    private static final Set<String> VALID_BLOOD_GROUPS = Set.of("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-");

    public record AvatarRequest(@NotBlank @Size(max = 7_000_000) String avatarUrl) {}
    public record ProfileUpdateRequest(
            @NotBlank @Size(max = 120) String displayName,
            @Size(max = 32) String phone,
            @Size(max = 120) String departmentName,
            @Size(max = 40) String batchLabel,
            @Size(max = 80) String divisionSlug,
            @Size(max = 80) String district,
            @Size(max = 80) String upazila,
            @NotBlank @Size(max = 6) String bloodGroup,
            @NotBlank @Size(max = 300) String presentAddress
    ) {}

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final JdbcScopeAuthorization scopeAuth;
    private final JdbcClient jdbc;

    public MeController(
            UserRepository userRepository,
            StudentProfileRepository profileRepository,
            JdbcScopeAuthorization scopeAuth,
            JdbcClient jdbc
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.scopeAuth = scopeAuth;
        this.jdbc = jdbc;
    }

    @GetMapping
    public MeResponse me(Authentication authentication, HttpServletRequest request) {
        UUID userId = UUID.fromString(authentication.getName());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("ACCOUNT_NOT_FOUND", "Session is no longer valid."));

        if (!user.isActive()) {
            HttpSession session = request.getSession(false);
            if (session != null) session.invalidate();
            SecurityContextHolder.clearContext();
            throw ApiException.unauthorized("ACCOUNT_INACTIVE", "Your account has been suspended or deactivated.");
        }

        record ProfileRow(
                String displayName, String phone, String avatarUrl, String verificationStatus,
                String bloodGroup, String presentAddress, String departmentName, String batchLabel,
                String homeDistrict, String homeUpazila, Instant createdAt
        ) {}

        ProfileRow p = jdbc.sql("""
                SELECT sp.display_name, sp.phone, sp.avatar_url, sp.verification_status,
                       sp.blood_group, sp.present_address, sp.department_name, sp.batch_label,
                       sp.home_district, sp.home_upazila, u.created_at
                FROM users u
                LEFT JOIN student_profiles sp ON sp.user_id = u.id
                WHERE u.id = :u
                """)
                .param("u", userId)
                .query((rs, r) -> new ProfileRow(
                        rs.getString("display_name"),
                        rs.getString("phone"),
                        rs.getString("avatar_url"),
                        rs.getString("verification_status"),
                        rs.getString("blood_group"),
                        rs.getString("present_address"),
                        rs.getString("department_name"),
                        rs.getString("batch_label"),
                        rs.getString("home_district"),
                        rs.getString("home_upazila"),
                        PgTime.readInstant(rs, "created_at")
                ))
                .optional()
                .orElse(new ProfileRow(user.getNormalizedEmail(), null, null, "UNDER_REVIEW", null, null, null, null, null, null, Instant.now()));

        Set<String> roles = scopeAuth.findRoles(userId);
        List<MeResponse.ScopedAssociation> assocs = scopeAuth.findScopedAssociations(userId);
        boolean isGlobal = roles.contains("SUPER_ADMIN") || roles.contains("CENTRAL_ADMIN");
        boolean hasDivision = isGlobal || !assocs.isEmpty() || isNonBlank(p.homeDistrict());
        boolean complete = isNonBlank(p.bloodGroup())
                && isNonBlank(p.presentAddress())
                && isNonBlank(p.phone())
                && hasDivision;
        Instant joined = p.createdAt() != null ? p.createdAt() : Instant.now();
        long daysElapsed = Math.max(0, Duration.between(joined, Instant.now()).toDays());
        int graceLeft = complete ? 0 : (int) Math.max(0, GRACE_DAYS - daysElapsed);
        boolean required = !complete && daysElapsed >= GRACE_DAYS;

        return new MeResponse(
                user.getId(),
                user.getNormalizedEmail(),
                p.displayName() != null ? p.displayName() : user.getNormalizedEmail(),
                p.phone(),
                p.avatarUrl(),
                p.verificationStatus() != null ? p.verificationStatus() : "UNDER_REVIEW",
                p.bloodGroup(),
                p.presentAddress(),
                p.departmentName(),
                p.batchLabel(),
                p.homeDistrict(),
                p.homeUpazila(),
                complete,
                graceLeft,
                required,
                roles,
                scopeAuth.findPermissions(userId),
                assocs
        );
    }

    /**
     * Self-profile update for ALL roles (Student -> Super Admin).
     * Email remains strictly immutable here; Blood Group and Present Address are mandatory.
     */
    @PatchMapping("/profile")
    @Transactional
    public ResponseEntity<Void> updateProfile(@Valid @RequestBody ProfileUpdateRequest req, Authentication auth) {
        String bg = req.bloodGroup().trim().toUpperCase();
        if (!VALID_BLOOD_GROUPS.contains(bg)) {
            throw ApiException.badRequest("INVALID_BLOOD_GROUP", "Choose a valid blood group (A+, A-, B+, B-, AB+, AB-, O+, O-).");
        }
        String addr = req.presentAddress().trim();
        if (addr.length() < 5) {
            throw ApiException.badRequest("INVALID_ADDRESS", "Please enter your full present address.");
        }

        UUID userId = UUID.fromString(auth.getName());
        String cleanName = req.displayName().trim();
        String cleanPhone = isNonBlank(req.phone()) ? req.phone().trim() : null;
        String cleanDept = isNonBlank(req.departmentName()) ? req.departmentName().trim() : null;
        String cleanBatch = isNonBlank(req.batchLabel()) ? req.batchLabel().trim() : null;
        String cleanDistrict = isNonBlank(req.district()) ? req.district().trim() : null;
        String cleanUpazila = isNonBlank(req.upazila()) ? req.upazila().trim() : null;

        int updated = jdbc.sql("""
                UPDATE student_profiles
                SET display_name = :name,
                    phone = COALESCE(:phone, phone),
                    department_name = :dept,
                    batch_label = :batch,
                    home_district = COALESCE(:district, home_district),
                    home_upazila = COALESCE(:upazila, home_upazila),
                    blood_group = :bg,
                    present_address = :addr,
                    profile_completed_at = COALESCE(profile_completed_at, now()),
                    updated_at = now()
                WHERE user_id = :u
                """)
                .param("name", cleanName)
                .param("phone", cleanPhone)
                .param("dept", cleanDept)
                .param("batch", cleanBatch)
                .param("district", cleanDistrict)
                .param("upazila", cleanUpazila)
                .param("bg", bg)
                .param("addr", addr)
                .param("u", userId)
                .update();

        // Route Google Sign-In users who choose a division for the first time
        if (isNonBlank(req.divisionSlug())) {
            Integer existingMem = jdbc.sql("SELECT COUNT(1) FROM memberships WHERE user_id = :u")
                    .param("u", userId).query(Integer.class).single();
            if (existingMem == null || existingMem == 0) {
                jdbc.sql("""
                        SELECT id, name FROM associations
                        WHERE lower(slug) = :slug
                        LIMIT 1
                        """)
                        .param("slug", req.divisionSlug().trim().toLowerCase())
                        .query((rs, r) -> new Object[]{rs.getObject("id", UUID.class), rs.getString("name")})
                        .optional()
                        .ifPresent(row -> jdbc.sql("""
                                INSERT INTO memberships (university_id, association_id, user_id, status, is_primary, home_district, home_upazila, reason)
                                VALUES ((SELECT id FROM universities ORDER BY created_at LIMIT 1), :assocId, :u, 'PENDING', TRUE, :district, :upazila, 'Completed onboarding via profile')
                                """)
                                .param("assocId", (UUID) row[0])
                                .param("u", userId)
                                .param("district", cleanDistrict)
                                .param("upazila", cleanUpazila)
                                .update());
            }
        }

        // Fallback for Admin/Super Admin accounts created without a student_profiles row yet
        if (updated == 0) {
            jdbc.sql("""
                    INSERT INTO student_profiles (
                        user_id, university_id, student_number, display_name,
                        phone, department_name, batch_label, blood_group, present_address,
                        verification_status, profile_completed_at
                    )
                    SELECT :u, univ.id, :num, :name,
                           :phone, :dept, :batch, :bg, :addr,
                           'VERIFIED', now()
                    FROM universities univ
                    ORDER BY univ.created_at
                    LIMIT 1
                    ON CONFLICT (user_id) DO UPDATE SET
                        display_name = EXCLUDED.display_name,
                        phone = COALESCE(EXCLUDED.phone, student_profiles.phone),
                        department_name = EXCLUDED.department_name,
                        batch_label = EXCLUDED.batch_label,
                        blood_group = EXCLUDED.blood_group,
                        present_address = EXCLUDED.present_address,
                        profile_completed_at = COALESCE(student_profiles.profile_completed_at, now()),
                        updated_at = now()
                    """)
                    .param("u", userId)
                    .param("num", "UCN-" + userId.toString().substring(0, 8).toUpperCase())
                    .param("name", cleanName)
                    .param("phone", cleanPhone)
                    .param("dept", cleanDept)
                    .param("batch", cleanBatch)
                    .param("bg", bg)
                    .param("addr", addr)
                    .update();
        }

        return ResponseEntity.noContent().build();
    }

    @PutMapping("/avatar")
    @Transactional
    public ResponseEntity<Void> updateAvatar(@Valid @RequestBody AvatarRequest req, Authentication auth) {
        String url = req.avatarUrl().trim();
        boolean validDataImg = url.startsWith("data:image/png;base64,")
                || url.startsWith("data:image/jpeg;base64,")
                || url.startsWith("data:image/webp;base64,");
        boolean validHttps = url.startsWith("https://");
        if (!validDataImg && !validHttps) {
            throw ApiException.badRequest("INVALID_IMAGE", "Only PNG, JPEG, WebP images or HTTPS image URLs are allowed.");
        }
        jdbc.sql("UPDATE student_profiles SET avatar_url = :url, updated_at = now() WHERE user_id = :u")
                .param("url", url)
                .param("u", UUID.fromString(auth.getName()))
                .update();
        return ResponseEntity.noContent().build();
    }

    public record BloodStatsResponse(int respondedCount, String bloodGroup) {}

    @GetMapping("/blood-stats")
    public BloodStatsResponse bloodStats(Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        Integer count = jdbc.sql("""
                SELECT COUNT(1) FROM blood_request_responses
                WHERE donor_user_id = :u AND status = 'ACCEPTED'
                """)
                .param("u", userId)
                .query(Integer.class)
                .single();
        String bg = jdbc.sql("SELECT blood_group FROM student_profiles WHERE user_id = :u")
                .param("u", userId)
                .query((rs, r) -> rs.getString("blood_group"))
                .optional()
                .orElse(null);
        return new BloodStatsResponse(count != null ? count : 0, bg);
    }

    @DeleteMapping("/avatar")
    @Transactional
    public ResponseEntity<Void> removeAvatar(Authentication auth) {
        jdbc.sql("UPDATE student_profiles SET avatar_url = NULL, updated_at = now() WHERE user_id = :u")
                .param("u", UUID.fromString(auth.getName()))
                .update();
        return ResponseEntity.noContent().build();
    }

    private boolean isNonBlank(String s) {
        return s != null && !s.isBlank();
    }
}
