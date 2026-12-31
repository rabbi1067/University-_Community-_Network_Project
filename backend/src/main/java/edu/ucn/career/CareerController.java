package edu.ucn.career;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import edu.ucn.platform.web.SafeUrl;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * F31 — Career Portal (jobs, internships, fellowships).
 * Enforces HTTPS-only application URLs and moderation before publishing.
 */
@RestController
@RequestMapping("/api/v1")
public class CareerController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record CareerDto(
            UUID id, String title, String employer, String listingType, String location,
            String skills, String stipend, boolean isPublic, String description,
            String applicationUrl, String coverImageUrl, LocalDate deadline, String status
    ) {}
    public record CreateCareerRequest(
            @NotBlank @Size(max = 200) String title,
            @NotBlank @Size(max = 160) String employer,
            @NotBlank String listingType,
            @Size(max = 4000) String description,
            String location,
            @Size(max = 500) String skills,
            @Size(max = 120) String stipend,
            Boolean isPublic,
            @Size(max = 7_000_000) String coverImageUrl,
            @NotBlank @Size(max = 500) String applicationUrl,
            LocalDate deadline
    ) {}
    public record ReasonRequest(@NotBlank @Size(max = 500) String reason) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public CareerController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @GetMapping("/public/careers")
    public List<CareerDto> listPublic() {
        return jdbc.sql("""
                SELECT id, title, employer, listing_type, location, skills, stipend, is_public,
                       description, application_url, cover_image_url, deadline, status
                FROM career_listings
                WHERE status = 'PUBLISHED' AND (deadline IS NULL OR deadline >= CURRENT_DATE)
                ORDER BY created_at DESC LIMIT 50
                """)
                .query((rs, row) -> new CareerDto(
                        rs.getObject("id", UUID.class), rs.getString("title"), rs.getString("employer"),
                        rs.getString("listing_type"), rs.getString("location"), rs.getString("skills"),
                        rs.getString("stipend"), rs.getBoolean("is_public"), rs.getString("description"),
                        rs.getString("application_url"), rs.getString("cover_image_url"),
                        rs.getObject("deadline", LocalDate.class), rs.getString("status")
                )).list();
    }

    @GetMapping("/me/saved-careers")
    public List<UUID> mySavedCareers(Authentication auth) {
        return jdbc.sql("SELECT listing_id FROM career_saves WHERE user_id = :u")
                .param("u", UUID.fromString(auth.getName()))
                .query(UUID.class).list();
    }

    @PostMapping("/careers")
    @Transactional
    public ResponseEntity<CareerDto> create(@Valid @RequestBody CreateCareerRequest req, Authentication auth) {
        if (!SafeUrl.isHttpsUrl(req.applicationUrl())) {
            throw ApiException.badRequest("INVALID_URL", "Application URL must be a valid HTTPS link.");
        }
        String type = req.listingType().trim().toUpperCase();
        boolean pub = req.isPublic() == null || req.isPublic();
        UUID ownerId = UUID.fromString(auth.getName());
        UUID id = jdbc.sql("""
                INSERT INTO career_listings (university_id, owner_id, title, employer, listing_type, description, location, skills, stipend, is_public, cover_image_url, application_url, deadline)
                VALUES (:univId, :ownerId, :title, :employer, :type, :desc, :loc, :skills, :stipend, :isPublic, :cover, :url, :deadline)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID).param("ownerId", ownerId).param("title", req.title().trim())
                .param("employer", req.employer().trim()).param("type", type)
                .param("desc", req.description() != null ? req.description().trim() : "")
                .param("loc", req.location()).param("skills", req.skills()).param("stipend", req.stipend())
                .param("isPublic", pub).param("cover", req.coverImageUrl())
                .param("url", req.applicationUrl().trim()).param("deadline", req.deadline())
                .query(UUID.class).single();
        auditLogger.log(ownerId, DEFAULT_SEU_ID, null, "CAREER_POSTED", "CAREER", id, req.title());
        return ResponseEntity.status(HttpStatus.CREATED).body(new CareerDto(id, req.title().trim(), req.employer().trim(), type, req.location(), req.skills(), req.stipend(), pub, req.description(), req.applicationUrl().trim(), req.coverImageUrl(), req.deadline(), "DRAFT"));
    }

    @PatchMapping("/careers/{id}")
    @Transactional
    public ResponseEntity<Void> update(@PathVariable UUID id, @Valid @RequestBody CreateCareerRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "OPPORTUNITY_MODERATE", null);
        if (req.applicationUrl() != null && !SafeUrl.isHttpsUrl(req.applicationUrl())) {
            throw ApiException.badRequest("INVALID_URL", "Application URL must be a valid HTTPS link.");
        }
        jdbc.sql("""
                UPDATE career_listings
                SET title = COALESCE(:title, title), employer = COALESCE(:employer, employer),
                    listing_type = COALESCE(:type, listing_type), location = COALESCE(:loc, location),
                    skills = COALESCE(:skills, skills), stipend = COALESCE(:stipend, stipend),
                    is_public = COALESCE(:isPublic, is_public), description = COALESCE(:desc, description),
                    application_url = COALESCE(:url, application_url), cover_image_url = COALESCE(:cover, cover_image_url),
                    deadline = COALESCE(:deadline, deadline), version = version + 1, updated_at = now()
                WHERE id = :id
                """)
                .param("title", req.title()).param("employer", req.employer()).param("type", req.listingType())
                .param("loc", req.location()).param("skills", req.skills()).param("stipend", req.stipend())
                .param("isPublic", req.isPublic()).param("desc", req.description())
                .param("url", req.applicationUrl()).param("cover", req.coverImageUrl())
                .param("deadline", req.deadline()).param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "CAREER_UPDATED", "CAREER", id, req.title());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/careers/{id}")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "OPPORTUNITY_MODERATE", null);
        jdbc.sql("DELETE FROM career_listings WHERE id = :id").param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "CAREER_DELETED", "CAREER", id, "Removed by admin");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/careers/{id}/submit")
    @Transactional
    public ResponseEntity<Void> submit(@PathVariable UUID id, Authentication auth) {
        int updated = jdbc.sql("UPDATE career_listings SET status = 'REVIEW', updated_at = now() WHERE id = :id AND owner_id = :ownerId AND status IN ('DRAFT', 'REJECTED')")
                .param("id", id).param("ownerId", UUID.fromString(auth.getName())).update();
        if (updated == 0) throw ApiException.forbidden("CAREER_FORBIDDEN", "Cannot submit this listing.");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/careers/{id}/approve")
    @Transactional
    public ResponseEntity<Void> approve(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "OPPORTUNITY_MODERATE", null);
        jdbc.sql("UPDATE career_listings SET status = 'PUBLISHED', reviewed_by = :actorId, updated_at = now() WHERE id = :id")
                .param("actorId", actorId).param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "CAREER_APPROVED", "CAREER", id, null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/careers/{id}/reject")
    @Transactional
    public ResponseEntity<Void> reject(@PathVariable UUID id, @Valid @RequestBody ReasonRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "OPPORTUNITY_MODERATE", null);
        jdbc.sql("UPDATE career_listings SET status = 'REJECTED', review_reason = :reason, reviewed_by = :actorId, updated_at = now() WHERE id = :id")
                .param("reason", req.reason().trim()).param("actorId", actorId).param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "CAREER_REJECTED", "CAREER", id, req.reason().trim());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/careers/{id}/save")
    @Transactional
    public ResponseEntity<Void> save(@PathVariable UUID id, Authentication auth) {
        jdbc.sql("INSERT INTO career_saves (user_id, listing_id) VALUES (:u, :l) ON CONFLICT DO NOTHING")
                .param("u", UUID.fromString(auth.getName())).param("l", id).update();
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/careers/{id}/save")
    @Transactional
    public ResponseEntity<Void> unsave(@PathVariable UUID id, Authentication auth) {
        jdbc.sql("DELETE FROM career_saves WHERE user_id = :u AND listing_id = :l")
                .param("u", UUID.fromString(auth.getName())).param("l", id).update();
        return ResponseEntity.noContent().build();
    }
}
