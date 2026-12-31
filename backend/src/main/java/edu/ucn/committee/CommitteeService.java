package edu.ucn.committee;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Shared Committee module across all associations.
 * Matches frontend: js/modules/committee.js & js/modules/committee-view.js
 */
@Service
public class CommitteeService {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record CommitteeTermDto(UUID id, UUID associationId, String title, LocalDate startsOn, LocalDate endsOn, String status) {}
    public record CommitteeAppointmentDto(UUID id, UUID termId, UUID userId, String positionLabel, boolean publicConsent, String status) {}
    public record CommitteeMemberDto(
            UUID id,
            UUID associationId,
            UUID termId,
            String position,
            int hierarchyTier,
            int displayOrder,
            String fullName,
            String department,
            String district,
            String phone,
            String whatsapp,
            String email,
            String facebookUrl,
            String linkedinUrl,
            String bio,
            String photoUrl,
            String status
    ) {}

    public record MemberUpsertInput(
            String position,
            String fullName,
            String department,
            String district,
            String phone,
            String whatsapp,
            String email,
            String facebookUrl,
            String linkedinUrl,
            String bio,
            String photoUrl
    ) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public CommitteeService(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    public static int resolveHierarchyTier(String position) {
        String p = position == null ? "" : position.toLowerCase();
        if (p.contains("president") && !p.contains("vice")) return 1;
        if (p.contains("vice president") || p.contains("general secretary") || p.contains("treasurer")) return 2;
        if (p.contains("secretary") || p.contains("coordinator") || p.contains("convener")) return 3;
        return 4;
    }

    @Transactional(readOnly = true)
    public List<CommitteeTermDto> listTerms(UUID associationId) {
        return jdbc.sql("""
                SELECT id, association_id, title, starts_on, ends_on, status
                FROM committee_terms
                WHERE association_id = :assocId
                ORDER BY starts_on DESC
                """)
                .param("assocId", associationId)
                .query((rs, row) -> new CommitteeTermDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("title"),
                        rs.getObject("starts_on", LocalDate.class),
                        rs.getObject("ends_on", LocalDate.class),
                        rs.getString("status")
                ))
                .list();
    }

    @Transactional(readOnly = true)
    public List<CommitteeMemberDto> listMembers(UUID associationId) {
        return jdbc.sql("""
                SELECT ca.id,
                       ca.association_id,
                       ca.term_id,
                       ca.position_label,
                       ca.hierarchy_tier,
                       ca.display_order,
                       COALESCE(ca.full_name, u.display_name, 'Committee Member') AS full_name,
                       ca.department,
                       ca.district,
                       ca.phone,
                       ca.whatsapp,
                       COALESCE(ca.email, u.email) AS email,
                       ca.facebook_url,
                       ca.linkedin_url,
                       ca.bio,
                       ca.photo_url,
                       ca.status
                FROM committee_appointments ca
                LEFT JOIN users u ON u.id = ca.user_id
                WHERE ca.association_id = :assocId AND ca.status = 'ACTIVE'
                ORDER BY ca.hierarchy_tier ASC, ca.display_order ASC, ca.created_at ASC
                """)
                .param("assocId", associationId)
                .query((rs, row) -> new CommitteeMemberDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("association_id", UUID.class),
                        rs.getObject("term_id", UUID.class),
                        rs.getString("position_label"),
                        rs.getInt("hierarchy_tier"),
                        rs.getInt("display_order"),
                        rs.getString("full_name"),
                        rs.getString("department"),
                        rs.getString("district"),
                        rs.getString("phone"),
                        rs.getString("whatsapp"),
                        rs.getString("email"),
                        rs.getString("facebook_url"),
                        rs.getString("linkedin_url"),
                        rs.getString("bio"),
                        rs.getString("photo_url"),
                        rs.getString("status")
                ))
                .list();
    }

    @Transactional
    public CommitteeMemberDto addMember(UUID actorId, UUID associationId, MemberUpsertInput req) {
        scopeAuth.requirePermission(actorId, "COMMITTEE_MANAGE", associationId);

        UUID termId = jdbc.sql("""
                SELECT id FROM committee_terms
                WHERE association_id = :assocId AND status = 'ACTIVE'
                ORDER BY starts_on DESC LIMIT 1
                """)
                .param("assocId", associationId)
                .query(UUID.class)
                .optional()
                .orElseGet(() -> createTerm(
                        actorId,
                        associationId,
                        "Executive Committee " + LocalDate.now().getYear(),
                        LocalDate.now(),
                        LocalDate.now().plusYears(1)
                ).id());

        int tier = resolveHierarchyTier(req.position());
        UUID id = jdbc.sql("""
                INSERT INTO committee_appointments (
                    term_id, university_id, association_id, position_label, hierarchy_tier,
                    full_name, department, district, phone, whatsapp, email, facebook_url, linkedin_url,
                    bio, photo_url, public_consent, starts_on, status
                ) VALUES (
                    :termId, :univId, :assocId, :pos, :tier,
                    :fullName, :dept, :district, :phone, :whatsapp, :email, :fb, :li,
                    :bio, :photoUrl, TRUE, CURRENT_DATE, 'ACTIVE'
                )
                RETURNING id
                """)
                .param("termId", termId)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", associationId)
                .param("pos", req.position().trim())
                .param("tier", tier)
                .param("fullName", req.fullName().trim())
                .param("dept", req.department())
                .param("district", req.district())
                .param("phone", req.phone())
                .param("whatsapp", req.whatsapp())
                .param("email", req.email())
                .param("fb", req.facebookUrl())
                .param("li", req.linkedinUrl())
                .param("bio", req.bio())
                .param("photoUrl", req.photoUrl())
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, associationId, "COMMITTEE_MEMBER_ADDED", "COMMITTEE_APPOINTMENT", id, req.position() + " - " + req.fullName());
        return new CommitteeMemberDto(
                id, associationId, termId, req.position().trim(), tier, 0,
                req.fullName().trim(), req.department(), req.district(), req.phone(),
                req.whatsapp(), req.email(), req.facebookUrl(), req.linkedinUrl(),
                req.bio(), req.photoUrl(), "ACTIVE"
        );
    }

    @Transactional
    public CommitteeMemberDto updateMember(UUID actorId, UUID associationId, UUID memberId, MemberUpsertInput req) {
        scopeAuth.requirePermission(actorId, "COMMITTEE_MANAGE", associationId);
        int tier = resolveHierarchyTier(req.position());
        int updated = jdbc.sql("""
                UPDATE committee_appointments
                SET position_label = :pos,
                    hierarchy_tier = :tier,
                    full_name      = :fullName,
                    department     = :dept,
                    district       = :district,
                    phone          = :phone,
                    whatsapp       = :whatsapp,
                    email          = :email,
                    facebook_url   = :fb,
                    linkedin_url   = :li,
                    bio            = :bio,
                    photo_url      = COALESCE(:photoUrl, photo_url)
                WHERE id = :id AND association_id = :assocId
                """)
                .param("id", memberId)
                .param("assocId", associationId)
                .param("pos", req.position().trim())
                .param("tier", tier)
                .param("fullName", req.fullName().trim())
                .param("dept", req.department())
                .param("district", req.district())
                .param("phone", req.phone())
                .param("whatsapp", req.whatsapp())
                .param("email", req.email())
                .param("fb", req.facebookUrl())
                .param("li", req.linkedinUrl())
                .param("bio", req.bio())
                .param("photoUrl", req.photoUrl())
                .update();
        if (updated == 0) {
            throw ApiException.notFound("MEMBER_NOT_FOUND", "Committee member not found.");
        }
        auditLogger.log(actorId, DEFAULT_SEU_ID, associationId, "COMMITTEE_MEMBER_UPDATED", "COMMITTEE_APPOINTMENT", memberId, req.position() + " - " + req.fullName());
        return listMembers(associationId).stream()
                .filter(m -> m.id().equals(memberId))
                .findFirst()
                .orElseThrow(() -> ApiException.notFound("MEMBER_NOT_FOUND", "Committee member not found."));
    }

    @Transactional
    public void deleteMember(UUID actorId, UUID associationId, UUID memberId) {
        scopeAuth.requirePermission(actorId, "COMMITTEE_MANAGE", associationId);
        int updated = jdbc.sql("""
                UPDATE committee_appointments
                SET status = 'ENDED', ends_on = CURRENT_DATE
                WHERE id = :id AND association_id = :assocId AND status = 'ACTIVE'
                """)
                .param("id", memberId)
                .param("assocId", associationId)
                .update();
        if (updated == 0) {
            throw ApiException.notFound("MEMBER_NOT_FOUND", "Active committee member not found.");
        }
        auditLogger.log(actorId, DEFAULT_SEU_ID, associationId, "COMMITTEE_MEMBER_REMOVED", "COMMITTEE_APPOINTMENT", memberId, null);
    }

    @Transactional
    public CommitteeTermDto createTerm(UUID actorId, UUID associationId, String title, LocalDate startsOn, LocalDate endsOn) {
        scopeAuth.requirePermission(actorId, "COMMITTEE_MANAGE", associationId);
        if (!endsOn.isAfter(startsOn)) {
            throw ApiException.badRequest("INVALID_DATES", "Term end date must be after start date.");
        }

        UUID id = jdbc.sql("""
                INSERT INTO committee_terms (university_id, association_id, title, starts_on, ends_on)
                VALUES (:univId, :assocId, :title, :startsOn, :endsOn)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", associationId)
                .param("title", title.trim())
                .param("startsOn", startsOn)
                .param("endsOn", endsOn)
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, associationId, "COMMITTEE_TERM_CREATED", "COMMITTEE_TERM", id, title);
        return new CommitteeTermDto(id, associationId, title.trim(), startsOn, endsOn, "ACTIVE");
    }

    @Transactional
    public CommitteeAppointmentDto addAppointment(
            UUID actorId, UUID associationId, UUID termId, UUID userId, String positionLabel, boolean publicConsent
    ) {
        scopeAuth.requirePermission(actorId, "COMMITTEE_MANAGE", associationId);
        int tier = resolveHierarchyTier(positionLabel);

        UUID id = jdbc.sql("""
                INSERT INTO committee_appointments
                    (term_id, university_id, association_id, user_id, position_label, hierarchy_tier, public_consent, starts_on)
                VALUES (:termId, :univId, :assocId, :userId, :position, :tier, :consent, CURRENT_DATE)
                RETURNING id
                """)
                .param("termId", termId)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", associationId)
                .param("userId", userId)
                .param("position", positionLabel.trim())
                .param("tier", tier)
                .param("consent", publicConsent)
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, associationId, "COMMITTEE_APPOINTED", "COMMITTEE_APPOINTMENT", id, positionLabel);
        return new CommitteeAppointmentDto(id, termId, userId, positionLabel.trim(), publicConsent, "ACTIVE");
    }

    @Transactional
    public void endAppointment(UUID actorId, UUID associationId, UUID appointmentId) {
        scopeAuth.requirePermission(actorId, "COMMITTEE_MANAGE", associationId);
        int updated = jdbc.sql("""
                UPDATE committee_appointments
                SET status = 'ENDED', ends_on = CURRENT_DATE
                WHERE id = :id AND association_id = :assocId AND status = 'ACTIVE'
                """)
                .param("id", appointmentId)
                .param("assocId", associationId)
                .update();
        if (updated == 0) {
            throw ApiException.notFound("APPOINTMENT_NOT_FOUND", "Active appointment not found in this association.");
        }
        auditLogger.log(actorId, DEFAULT_SEU_ID, associationId, "COMMITTEE_ENDED", "COMMITTEE_APPOINTMENT", appointmentId, null);
    }
}
