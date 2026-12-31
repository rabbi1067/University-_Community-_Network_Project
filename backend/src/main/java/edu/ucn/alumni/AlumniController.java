package edu.ucn.alumni;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import edu.ucn.platform.validation.SafeUrl;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * F36 — Alumni Network with rich profile cards (cover photo, photo, division, batch, dept, phone, email, social links)
 * and Student -> Alumni promotion approval workflow by Association / Central / Super Admins.
 */
@RestController
@RequestMapping("/api/v1")
public class AlumniController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record AlumniDto(
            UUID userId,
            String displayName,
            UUID associationId,
            String associationName,
            int graduationYear,
            String batchLabel,
            String departmentName,
            String occupation,
            String employer,
            String phone,
            String email,
            String facebookUrl,
            String linkedinUrl,
            String photoUrl,
            String coverUrl,
            String bio,
            String verificationStatus
    ) {}

    public record AlumniProfileRequest(
            UUID associationId,
            @Min(2000) @Max(2100) int graduationYear,
            @Size(max = 40) String batchLabel,
            @NotBlank @Size(max = 120) String departmentName,
            @Size(max = 120) String occupation,
            @Size(max = 160) String employer,
            @Size(max = 32) String phone,
            @Size(max = 255) String email,
            @Size(max = 500) String facebookUrl,
            @Size(max = 500) String linkedinUrl,
            String photoUrl,
            String coverUrl,
            @Size(max = 1000) String bio,
            boolean directoryOptIn
    ) {}

    public record AdminUpdateAlumniRequest(
            String displayName,
            @Size(max = 255) String email,
            @Size(max = 32) String phone,
            UUID associationId,
            @Size(max = 40) String batchLabel,
            @Size(max = 120) String departmentName,
            Integer graduationYear,
            @Size(max = 120) String occupation,
            @Size(max = 160) String employer,
            @Size(max = 500) String facebookUrl,
            @Size(max = 500) String linkedinUrl,
            @Size(max = 1000) String bio
    ) {}

    public record ConnectRequest(@NotNull UUID recipientId) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public AlumniController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @GetMapping("/public/alumni")
    public List<AlumniDto> listPublicDirectory() {
        return fetchByStatus("VERIFIED");
    }

    @GetMapping("/admin/alumni/pending")
    public List<AlumniDto> listPendingPromotions(Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", null);
        return fetchByStatus("PENDING");
    }

    private List<AlumniDto> fetchByStatus(String status) {
        return jdbc.sql("""
                SELECT ap.user_id,
                       COALESCE(sp.display_name, u.email) AS display_name,
                       ap.association_id,
                       COALESCE(a.name, 'Southeast University') AS association_name,
                       ap.graduation_year,
                       ap.batch_label,
                       ap.department_name,
                       ap.occupation,
                       ap.employer,
                       ap.phone,
                       COALESCE(ap.email_public, u.email) AS email_public,
                       ap.facebook_url,
                       ap.linkedin_url,
                       COALESCE(ap.photo_url, sp.avatar_url) AS photo_url,
                       ap.cover_url,
                       ap.bio,
                       ap.verification_status
                FROM alumni_profiles ap
                JOIN users u ON u.id = ap.user_id
                LEFT JOIN student_profiles sp ON sp.user_id = ap.user_id
                LEFT JOIN associations a ON a.id = ap.association_id
                WHERE ap.verification_status = :status
                  AND (:status <> 'VERIFIED' OR ap.directory_opt_in = TRUE)
                ORDER BY ap.graduation_year DESC
                LIMIT 60
                """)
                .param("status", status)
                .query((rs, row) -> new AlumniDto(
                        rs.getObject("user_id", UUID.class),
                        rs.getString("display_name"),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("association_name"),
                        rs.getInt("graduation_year"),
                        rs.getString("batch_label"),
                        rs.getString("department_name"),
                        rs.getString("occupation"),
                        rs.getString("employer"),
                        rs.getString("phone"),
                        rs.getString("email_public"),
                        rs.getString("facebook_url"),
                        rs.getString("linkedin_url"),
                        rs.getString("photo_url"),
                        rs.getString("cover_url"),
                        rs.getString("bio"),
                        rs.getString("verification_status")
                )).list();
    }

    /**
     * Student applies to be promoted to Alumni (PENDING), OR an already-verified Alumnus
     * updates their own directory card while preserving VERIFIED status.
     */
    @PutMapping("/me/alumni-profile")
    @Transactional
    public ResponseEntity<Void> upsertProfile(@Valid @RequestBody AlumniProfileRequest req, Authentication auth) {
        if (req.facebookUrl() != null && !req.facebookUrl().isBlank()) SafeUrl.requireHttps(req.facebookUrl());
        if (req.linkedinUrl() != null && !req.linkedinUrl().isBlank()) SafeUrl.requireHttps(req.linkedinUrl());

        jdbc.sql("""
                INSERT INTO alumni_profiles (
                    user_id, association_id, graduation_year, batch_label, department_name,
                    occupation, employer, phone, email_public, facebook_url, linkedin_url,
                    photo_url, cover_url, bio, directory_opt_in, verification_status, updated_at
                )
                VALUES (
                    :u, :assocId, :year, :batch, :dept,
                    :occ, :emp, :phone, :email, :fb, :li,
                    :photo, :cover, :bio, :optIn, 'PENDING', now()
                )
                ON CONFLICT (user_id) DO UPDATE
                SET association_id = EXCLUDED.association_id,
                    graduation_year = EXCLUDED.graduation_year,
                    batch_label = EXCLUDED.batch_label,
                    department_name = EXCLUDED.department_name,
                    occupation = EXCLUDED.occupation,
                    employer = EXCLUDED.employer,
                    phone = EXCLUDED.phone,
                    email_public = EXCLUDED.email_public,
                    facebook_url = EXCLUDED.facebook_url,
                    linkedin_url = EXCLUDED.linkedin_url,
                    photo_url = COALESCE(EXCLUDED.photo_url, alumni_profiles.photo_url),
                    cover_url = COALESCE(EXCLUDED.cover_url, alumni_profiles.cover_url),
                    bio = EXCLUDED.bio,
                    directory_opt_in = EXCLUDED.directory_opt_in,
                    verification_status = CASE
                        WHEN alumni_profiles.verification_status = 'VERIFIED' THEN 'VERIFIED'
                        ELSE 'PENDING'
                    END,
                    updated_at = now()
                """)
                .param("u", UUID.fromString(auth.getName()))
                .param("assocId", req.associationId())
                .param("year", req.graduationYear())
                .param("batch", req.batchLabel())
                .param("dept", req.departmentName().trim())
                .param("occ", req.occupation())
                .param("emp", req.employer())
                .param("phone", req.phone())
                .param("email", req.email())
                .param("fb", req.facebookUrl())
                .param("li", req.linkedinUrl())
                .param("photo", req.photoUrl())
                .param("cover", req.coverUrl())
                .param("bio", req.bio())
                .param("optIn", req.directoryOptIn())
                .update();
        return ResponseEntity.noContent().build();
    }

    /**
     * Association Admin / Central Admin / Super Admin approves promotion from Student -> Alumni
     * and grants the ALUMNI role assignment in their division scope.
     */
    @PostMapping("/admin/alumni/{userId}/verify")
    @Transactional
    public ResponseEntity<Void> verifyAlumni(@PathVariable UUID userId, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = jdbc.sql("SELECT association_id FROM alumni_profiles WHERE user_id = :u")
                .param("u", userId).query((rs, r) -> rs.getObject("association_id", UUID.class)).optional().orElse(null);
        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", assocId);
        jdbc.sql("UPDATE alumni_profiles SET verification_status = 'VERIFIED', reviewed_by = :actorId, updated_at = now() WHERE user_id = :userId")
                .param("actorId", actorId).param("userId", userId).update();
        jdbc.sql("""
                INSERT INTO role_assignments (user_id, role_id, university_id, association_id, granted_by)
                SELECT :u, r.id, :univId, :assocId, :actor
                FROM roles r
                WHERE r.code = 'ALUMNI'
                  AND NOT EXISTS (
                      SELECT 1 FROM role_assignments ra
                      WHERE ra.user_id = :u AND ra.role_id = r.id
                        AND ra.university_id = :univId
                        AND ra.revoked_at IS NULL
                        AND (ra.association_id IS NOT DISTINCT FROM :assocId)
                  )
                """)
                .param("u", userId).param("univId", DEFAULT_SEU_ID).param("assocId", assocId).param("actor", actorId).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "STUDENT_PROMOTED_TO_ALUMNI", "ALUMNI", userId, null);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/admin/alumni/{userId}")
    @Transactional
    public ResponseEntity<Void> adminUpdateAlumni(
            @PathVariable UUID userId,
            @Valid @RequestBody AdminUpdateAlumniRequest req,
            Authentication auth
    ) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = jdbc.sql("SELECT association_id FROM alumni_profiles WHERE user_id = :u")
                .param("u", userId).query((rs, r) -> rs.getObject("association_id", UUID.class))
                .optional()
                .orElseThrow(() -> ApiException.notFound("ALUMNI_NOT_FOUND", "Alumni profile not found."));
        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", assocId);
        if (req.facebookUrl() != null && !req.facebookUrl().isBlank()) SafeUrl.requireHttps(req.facebookUrl());
        if (req.linkedinUrl() != null && !req.linkedinUrl().isBlank()) SafeUrl.requireHttps(req.linkedinUrl());

        jdbc.sql("""
                UPDATE alumni_profiles
                SET association_id = COALESCE(:assocId, association_id),
                    graduation_year = COALESCE(:year, graduation_year),
                    batch_label = COALESCE(:batch, batch_label),
                    department_name = COALESCE(:dept, department_name),
                    occupation = COALESCE(:occ, occupation),
                    employer = COALESCE(:emp, employer),
                    phone = COALESCE(:phone, phone),
                    email_public = COALESCE(:email, email_public),
                    facebook_url = COALESCE(:fb, facebook_url),
                    linkedin_url = COALESCE(:li, linkedin_url),
                    bio = COALESCE(:bio, bio),
                    updated_at = now()
                WHERE user_id = :u
                """)
                .param("assocId", req.associationId())
                .param("year", req.graduationYear())
                .param("batch", req.batchLabel())
                .param("dept", req.departmentName())
                .param("occ", req.occupation())
                .param("emp", req.employer())
                .param("phone", req.phone())
                .param("email", req.email())
                .param("fb", req.facebookUrl())
                .param("li", req.linkedinUrl())
                .param("bio", req.bio())
                .param("u", userId)
                .update();

        if (req.displayName() != null && !req.displayName().isBlank()) {
            jdbc.sql("UPDATE student_profiles SET display_name = :n, updated_at = now() WHERE user_id = :u")
                    .param("n", req.displayName().trim()).param("u", userId).update();
        }
        auditLogger.log(actorId, DEFAULT_SEU_ID, req.associationId() != null ? req.associationId() : assocId, "ALUMNI_UPDATED", "ALUMNI", userId, req.displayName());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/admin/alumni/{userId}")
    @Transactional
    public ResponseEntity<Void> adminDeleteAlumni(@PathVariable UUID userId, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = jdbc.sql("SELECT association_id FROM alumni_profiles WHERE user_id = :u")
                .param("u", userId).query((rs, r) -> rs.getObject("association_id", UUID.class))
                .optional()
                .orElseThrow(() -> ApiException.notFound("ALUMNI_NOT_FOUND", "Alumni profile not found."));
        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", assocId);
        jdbc.sql("DELETE FROM alumni_profiles WHERE user_id = :u").param("u", userId).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "ALUMNI_DELETED", "ALUMNI", userId, null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/admin/alumni/{userId}/reject")
    @Transactional
    public ResponseEntity<Void> rejectAlumni(@PathVariable UUID userId, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = jdbc.sql("SELECT association_id FROM alumni_profiles WHERE user_id = :u")
                .param("u", userId).query((rs, r) -> rs.getObject("association_id", UUID.class)).optional().orElse(null);
        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", assocId);
        jdbc.sql("UPDATE alumni_profiles SET verification_status = 'REJECTED', reviewed_by = :actorId, updated_at = now() WHERE user_id = :userId")
                .param("actorId", actorId).param("userId", userId).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "ALUMNI_PROMOTION_REJECTED", "ALUMNI", userId, null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/alumni/connections")
    @Transactional
    public ResponseEntity<UUID> connect(@Valid @RequestBody ConnectRequest req, Authentication auth) {
        UUID requesterId = UUID.fromString(auth.getName());
        if (requesterId.equals(req.recipientId())) {
            throw ApiException.badRequest("SELF_CONNECTION_DENIED", "You cannot send a connection request to yourself.");
        }
        UUID id = jdbc.sql("""
                INSERT INTO alumni_connections (requester_id, recipient_id)
                VALUES (:reqId, :recId) RETURNING id
                """)
                .param("reqId", requesterId).param("recId", req.recipientId()).query(UUID.class).single();
        return ResponseEntity.status(HttpStatus.CREATED).body(id);
    }

    @PostMapping("/alumni/connections/{id}/accept")
    @Transactional
    public ResponseEntity<Void> accept(@PathVariable UUID id, Authentication auth) {
        int updated = jdbc.sql("UPDATE alumni_connections SET status = 'ACCEPTED' WHERE id = :id AND recipient_id = :actorId")
                .param("id", id).param("actorId", UUID.fromString(auth.getName())).update();
        if (updated == 0) throw ApiException.forbidden("CONNECTION_FORBIDDEN", "Only the recipient can accept this request.");
        return ResponseEntity.noContent().build();
    }
}
