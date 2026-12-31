package edu.ucn.volunteer;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Shared Volunteer module: opt-in profile, tasks, accept/decline, complete, verify.
 */
@RestController
@RequestMapping("/api/v1")
public class VolunteerController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record VolunteerProfileRequest(@NotBlank @Size(max = 120) String availability, @Size(max = 500) String skills, boolean active) {}
    public record CreateTaskRequest(UUID associationId, @NotBlank @Size(max = 200) String title, UUID assignedUserId, BigDecimal hours) {}
    public record TaskDto(UUID id, UUID associationId, String title, UUID assignedUserId, String status, BigDecimal hours) {}
    public record VolunteerCallDto(UUID id, UUID associationId, String associationName, String title, String eventName, String shift, int hours, int slots, String visibility, String coverImageUrl, String status) {}
    public record CreateCallRequest(UUID associationId, @NotBlank @Size(max = 200) String title, @NotBlank @Size(max = 200) String eventName, @NotBlank @Size(max = 120) String shift, int hours, int slots, String visibility, @Size(max = 7_000_000) String coverImageUrl) {}
    public record ApplyCallRequest(@Size(max = 32) String phone, @Size(max = 500) String skills) {}
    public record VolunteerAppDto(UUID id, UUID callId, String callTitle, String hostAssociation, String shift, UUID userId, String applicantName, String applicantDivision, String phone, String skills, String status) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public VolunteerController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @PutMapping("/me/volunteer-profile")
    @Transactional
    public ResponseEntity<Void> upsertProfile(@Valid @RequestBody VolunteerProfileRequest req, Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        jdbc.sql("""
                INSERT INTO volunteer_profiles (user_id, availability, skills, active, consent_at, updated_at)
                VALUES (:userId, :availability, :skills, :active, now(), now())
                ON CONFLICT (user_id) DO UPDATE
                SET availability = EXCLUDED.availability, skills = EXCLUDED.skills,
                    active = EXCLUDED.active, updated_at = now()
                """)
                .param("userId", userId)
                .param("availability", req.availability().trim())
                .param("skills", req.skills())
                .param("active", req.active())
                .update();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/volunteer-tasks")
    public List<TaskDto> myTasks(Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        return jdbc.sql("""
                SELECT id, association_id, title, assigned_user_id, status, hours
                FROM volunteer_tasks
                WHERE assigned_user_id = :userId
                ORDER BY created_at DESC
                """)
                .param("userId", userId)
                .query((rs, row) -> new TaskDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("title"),
                        rs.getObject("assigned_user_id", UUID.class),
                        rs.getString("status"),
                        rs.getBigDecimal("hours")
                ))
                .list();
    }

    @PostMapping("/volunteer-tasks")
    @Transactional
    public ResponseEntity<TaskDto> createTask(@Valid @RequestBody CreateTaskRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "VOLUNTEER_MANAGE", req.associationId());
        BigDecimal safeHours = (req.hours() != null && req.hours().compareTo(BigDecimal.ZERO) >= 0) ? req.hours() : BigDecimal.ZERO;
        String status = req.assignedUserId() != null ? "ASSIGNED" : "OPEN";

        UUID id = jdbc.sql("""
                INSERT INTO volunteer_tasks (university_id, association_id, title, assigned_user_id, status, hours)
                VALUES (:univId, :assocId, :title, :assignedUserId, :status, :hours)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", req.associationId())
                .param("title", req.title().trim())
                .param("assignedUserId", req.assignedUserId())
                .param("status", status)
                .param("hours", safeHours)
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, req.associationId(), "VOLUNTEER_TASK_CREATED", "VOLUNTEER_TASK", id, req.title());
        return ResponseEntity.status(HttpStatus.CREATED).body(new TaskDto(id, req.associationId(), req.title().trim(), req.assignedUserId(), status, safeHours));
    }

    @PostMapping("/volunteer-tasks/{id}/{action}")
    @Transactional
    public ResponseEntity<Void> updateTaskStatus(@PathVariable UUID id, @PathVariable String action, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        String newStatus = switch (action.toLowerCase()) {
            case "accept" -> "ACCEPTED";
            case "decline" -> "DECLINED";
            case "complete" -> "DONE";
            case "verify" -> "VERIFIED";
            default -> throw ApiException.badRequest("INVALID_ACTION", "Unsupported task action.");
        };

        if ("VERIFIED".equals(newStatus)) {
            UUID assocId = jdbc.sql("SELECT association_id FROM volunteer_tasks WHERE id = :id")
                    .param("id", id)
                    .query((rs, row) -> rs.getObject("association_id", UUID.class))
                    .optional()
                    .orElseThrow(() -> ApiException.notFound("TASK_NOT_FOUND", "Volunteer task not found."));
            scopeAuth.requirePermission(actorId, "VOLUNTEER_MANAGE", assocId);
            jdbc.sql("UPDATE volunteer_tasks SET status = 'VERIFIED', reviewed_by = :actorId, updated_at = now() WHERE id = :id")
                    .param("actorId", actorId).param("id", id).update();
        } else {
            int updated = jdbc.sql("UPDATE volunteer_tasks SET status = :status, updated_at = now() WHERE id = :id AND assigned_user_id = :actorId")
                    .param("status", newStatus).param("id", id).param("actorId", actorId).update();
            if (updated == 0) {
                throw ApiException.forbidden("TASK_FORBIDDEN", "Only the assigned volunteer can update this task.");
            }
        }
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/volunteer-calls")
    public List<VolunteerCallDto> listCalls(@RequestParam(required = false) UUID associationId, Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        boolean isGlobal = scopeAuth.hasPermission(userId, "ASSOCIATION_MANAGE", null)
                || scopeAuth.hasPermission(userId, "ROLE_MANAGE", null);
        if (isGlobal && associationId == null) {
            return jdbc.sql("""
                    SELECT vc.id, vc.association_id, COALESCE(a.name, 'Central (All Divisions)') AS assoc_name,
                           vc.title, vc.event_name, vc.shift, vc.hours, vc.slots, vc.visibility, vc.cover_image_url, vc.status
                    FROM volunteer_calls vc
                    LEFT JOIN associations a ON a.id = vc.association_id
                    ORDER BY vc.created_at DESC LIMIT 100
                    """)
                    .query(this::mapCallRow).list();
        }
        return jdbc.sql("""
                SELECT vc.id, vc.association_id, COALESCE(a.name, 'Central (All Divisions)') AS assoc_name,
                       vc.title, vc.event_name, vc.shift, vc.hours, vc.slots, vc.visibility, vc.cover_image_url, vc.status
                FROM volunteer_calls vc
                LEFT JOIN associations a ON a.id = vc.association_id
                WHERE vc.visibility = 'ALL_ASSOCIATIONS'
                   OR vc.association_id IS NULL
                   OR vc.association_id = :assocId
                ORDER BY vc.created_at DESC LIMIT 100
                """)
                .param("assocId", associationId)
                .query(this::mapCallRow).list();
    }

    @PostMapping("/volunteer-calls")
    @Transactional
    public ResponseEntity<VolunteerCallDto> createCall(@Valid @RequestBody CreateCallRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "VOLUNTEER_MANAGE", req.associationId());
        String visibility = "DIVISION_ONLY".equalsIgnoreCase(req.visibility()) ? "DIVISION_ONLY" : "ALL_ASSOCIATIONS";
        UUID id = jdbc.sql("""
                INSERT INTO volunteer_calls (university_id, association_id, title, event_name, shift, hours, slots, visibility, cover_image_url, created_by)
                VALUES (:univId, :assocId, :title, :eventName, :shift, :hours, :slots, :visibility, :cover, :actor)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", req.associationId())
                .param("title", req.title().trim())
                .param("eventName", req.eventName().trim())
                .param("shift", req.shift().trim())
                .param("hours", Math.max(1, req.hours()))
                .param("slots", Math.max(1, req.slots()))
                .param("visibility", visibility)
                .param("cover", req.coverImageUrl())
                .param("actor", actorId)
                .query(UUID.class).single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, req.associationId(), "VOLUNTEER_CALL_POSTED", "VOLUNTEER", id, req.title() + " (" + visibility + ")");
        return ResponseEntity.status(HttpStatus.CREATED).body(
                new VolunteerCallDto(id, req.associationId(), null, req.title().trim(), req.eventName().trim(), req.shift().trim(), Math.max(1, req.hours()), Math.max(1, req.slots()), visibility, req.coverImageUrl(), "OPEN")
        );
    }

    @PostMapping("/volunteer-calls/{id}/apply")
    @Transactional
    public ResponseEntity<UUID> applyCall(@PathVariable UUID id, @Valid @RequestBody(required = false) ApplyCallRequest req, Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        boolean isAlumni = jdbc.sql("""
                SELECT EXISTS (
                    SELECT 1 FROM role_assignments ra
                    JOIN roles r ON r.id = ra.role_id
                    WHERE ra.user_id = :u AND ra.revoked_at IS NULL AND r.code = 'ALUMNI'
                )
                """).param("u", userId).query(Boolean.class).single();
        boolean isAlumniOnly = isAlumni
                && !scopeAuth.hasPermission(userId, "VERIFICATION_DECIDE", null)
                && !scopeAuth.hasPermission(userId, "USER_MANAGE", null);
        if (isAlumniOnly) {
            throw ApiException.forbidden("ALUMNI_RESTRICTED", "Alumni accounts cannot apply for student volunteer shifts.");
        }
        String division = jdbc.sql("""
                SELECT a.name FROM memberships m
                JOIN associations a ON a.id = m.association_id
                WHERE m.user_id = :u AND m.status = 'APPROVED'
                LIMIT 1
                """).param("u", userId).query(String.class).optional().orElse("Central");

        UUID appId = jdbc.sql("""
                INSERT INTO volunteer_applications (call_id, user_id, applicant_division, phone, skills)
                VALUES (:callId, :userId, :division, :phone, :skills)
                RETURNING id
                """)
                .param("callId", id).param("userId", userId).param("division", division)
                .param("phone", req != null ? req.phone() : null)
                .param("skills", req != null ? req.skills() : null)
                .query(UUID.class).single();
        return ResponseEntity.status(HttpStatus.CREATED).body(appId);
    }

    @GetMapping("/volunteer-applications")
    public List<VolunteerAppDto> listApplications(Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        boolean canManage = scopeAuth.hasPermission(userId, "VOLUNTEER_MANAGE", null)
                || scopeAuth.hasPermission(userId, "MEMBERS_DECIDE", null);
        String sql = """
                SELECT va.id, va.call_id, vc.title AS call_title, COALESCE(a.name, 'Central (All Divisions)') AS host_assoc,
                       vc.shift, va.user_id, sp.display_name, va.applicant_division, va.phone, va.skills, va.status
                FROM volunteer_applications va
                JOIN volunteer_calls vc ON vc.id = va.call_id
                LEFT JOIN associations a ON a.id = vc.association_id
                LEFT JOIN student_profiles sp ON sp.user_id = va.user_id
                """ + (canManage ? " ORDER BY va.created_at DESC LIMIT 200" : " WHERE va.user_id = :userId ORDER BY va.created_at DESC");
        var spec = jdbc.sql(sql);
        if (!canManage) spec = spec.param("userId", userId);
        return spec.query((rs, row) -> new VolunteerAppDto(
                rs.getObject("id", UUID.class), rs.getObject("call_id", UUID.class),
                rs.getString("call_title"), rs.getString("host_assoc"), rs.getString("shift"),
                rs.getObject("user_id", UUID.class), rs.getString("display_name"),
                rs.getString("applicant_division"), rs.getString("phone"), rs.getString("skills"),
                rs.getString("status")
        )).list();
    }

    @PostMapping("/volunteer-applications/{id}/{action}")
    @Transactional
    public ResponseEntity<Void> decideApplication(@PathVariable UUID id, @PathVariable String action, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "VOLUNTEER_MANAGE", null);
        String nextStatus = switch (action.toLowerCase()) {
            case "approve" -> "SELECTED";
            case "reject" -> "REJECTED";
            default -> throw ApiException.badRequest("INVALID_ACTION", "Use approve or reject.");
        };
        int updated = jdbc.sql("UPDATE volunteer_applications SET status = :status, reviewed_by = :actor WHERE id = :id")
                .param("status", nextStatus).param("actor", actorId).param("id", id).update();
        if (updated == 0) throw ApiException.notFound("APP_NOT_FOUND", "Volunteer application not found.");
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "VOLUNTEER_APP_" + nextStatus, "VOLUNTEER", id, null);
        return ResponseEntity.noContent().build();
    }

    private VolunteerCallDto mapCallRow(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        return new VolunteerCallDto(
                rs.getObject("id", UUID.class), rs.getObject("association_id", UUID.class),
                rs.getString("assoc_name"), rs.getString("title"), rs.getString("event_name"),
                rs.getString("shift"), rs.getInt("hours"), rs.getInt("slots"),
                rs.getString("visibility"), rs.getString("cover_image_url"), rs.getString("status")
        );
    }
}
