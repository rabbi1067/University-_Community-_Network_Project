package edu.ucn.association;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * Admin lifecycle management for associations (activate, suspend, archive, update).
 * Never hard-deletes associations — preserves history and audit trail.
 */
@RestController
@RequestMapping("/api/v1/admin/associations")
public class AssociationAdminController {

    private final AssociationRepository associationRepository;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;
    private final JdbcClient jdbc;

    public AssociationAdminController(
            AssociationRepository associationRepository,
            ScopeAuthorization scopeAuth,
            AuditLogger auditLogger,
            JdbcClient jdbc
    ) {
        this.associationRepository = associationRepository;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
        this.jdbc = jdbc;
    }

    public record UpdateAssociationRequest(
            @Size(max = 160) String name,
            @Size(max = 1000) String description,
            @Size(max = 1000) String mission,
            @Size(max = 255) String officialContact
    ) {}

    public record ReasonRequest(@NotBlank @Size(max = 500) String reason) {}
    public record MembershipIntakeRequest(boolean open, @Size(max = 500) String reason) {}
    public record CoverRequest(@NotBlank @Size(max = 7_000_000) String coverImageUrl) {}

    @PatchMapping("/{id}")
    @Transactional
    public AssociationDto update(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateAssociationRequest req,
            Authentication auth
    ) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "ASSOCIATION_MANAGE", null);

        Association a = findOrThrow(id);
        jdbc.sql("""
                UPDATE associations
                SET name = COALESCE(:name, name),
                    description = COALESCE(:description, description),
                    mission = COALESCE(:mission, mission),
                    official_contact = COALESCE(:contact, official_contact),
                    version = version + 1,
                    updated_at = now()
                WHERE id = :id
                """)
                .param("name", blankToNull(req.name()))
                .param("description", blankToNull(req.description()))
                .param("mission", blankToNull(req.mission()))
                .param("contact", blankToNull(req.officialContact()))
                .param("id", id)
                .update();

        auditLogger.log(actorId, a.getUniversityId(), id, "ASSOCIATION_UPDATED", "ASSOCIATION", id, null);
        return AssociationDto.from(findOrThrow(id));
    }

    @PostMapping("/{id}/activate")
    @Transactional
    public AssociationDto activate(@PathVariable UUID id, @Valid @RequestBody(required = false) ReasonRequest req, Authentication auth) {
        return transition(id, AssociationStatus.ACTIVE, "ASSOCIATION_ACTIVATED", req != null ? req.reason() : "Activated", auth);
    }

    @PostMapping("/{id}/suspend")
    @Transactional
    public AssociationDto suspend(@PathVariable UUID id, @Valid @RequestBody ReasonRequest req, Authentication auth) {
        return transition(id, AssociationStatus.SUSPENDED, "ASSOCIATION_SUSPENDED", req.reason(), auth);
    }

    @PostMapping("/{id}/archive")
    @Transactional
    public AssociationDto archive(@PathVariable UUID id, @Valid @RequestBody ReasonRequest req, Authentication auth) {
        return transition(id, AssociationStatus.ARCHIVED, "ASSOCIATION_ARCHIVED", req.reason(), auth);
    }

    /**
     * Allows an association's own admin (scoped MEMBERS_DECIDE) or Central/Super Admin
     * to open or close new membership applications anytime.
     */
    @PostMapping("/{id}/membership-intake")
    @Transactional
    public AssociationDto setMembershipIntake(
            @PathVariable UUID id,
            @Valid @RequestBody MembershipIntakeRequest req,
            Authentication auth
    ) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", id);

        Association a = findOrThrow(id);
        if (a.getStatus() == AssociationStatus.ARCHIVED) {
            throw ApiException.conflict("ALREADY_ARCHIVED", "Archived associations cannot be modified.");
        }

        jdbc.sql("UPDATE associations SET membership_open = :open, version = version + 1, updated_at = now() WHERE id = :id")
                .param("open", req.open())
                .param("id", id)
                .update();

        String action = req.open() ? "MEMBERSHIP_INTAKE_OPENED" : "MEMBERSHIP_INTAKE_CLOSED";
        auditLogger.log(actorId, a.getUniversityId(), id, action, "ASSOCIATION", id, blankToNull(req.reason()));
        return AssociationDto.from(findOrThrow(id));
    }

    @PatchMapping("/{id}/cover")
    @Transactional
    public AssociationDto updateCover(
            @PathVariable UUID id,
            @Valid @RequestBody CoverRequest req,
            Authentication auth
    ) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", id);

        Association a = findOrThrow(id);
        jdbc.sql("UPDATE associations SET cover_image_url = :cover, version = version + 1, updated_at = now() WHERE id = :id")
                .param("cover", req.coverImageUrl())
                .param("id", id)
                .update();

        auditLogger.log(actorId, a.getUniversityId(), id, "ASSOCIATION_COVER_UPDATED", "ASSOCIATION", id, "Updated cover thumbnail");
        return AssociationDto.from(findOrThrow(id));
    }

    private AssociationDto transition(UUID id, AssociationStatus target, String action, String reason, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "ASSOCIATION_MANAGE", null);

        Association a = findOrThrow(id);
        if (a.getStatus() == AssociationStatus.ARCHIVED) {
            throw ApiException.conflict("ALREADY_ARCHIVED", "Archived associations cannot be modified.");
        }

        jdbc.sql("UPDATE associations SET status = :status, version = version + 1, updated_at = now() WHERE id = :id")
                .param("status", target.name())
                .param("id", id)
                .update();

        auditLogger.log(actorId, a.getUniversityId(), id, action, "ASSOCIATION", id, reason);
        return AssociationDto.from(findOrThrow(id));
    }

    private Association findOrThrow(UUID id) {
        return associationRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("ASSOCIATION_NOT_FOUND", "Association not found."));
    }

    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
