package edu.ucn.membership;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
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

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * OCP extension for scoped Admin / Super Admin membership lifecycle actions:
 * suspend, block, reactivate, and edit member metadata.
 * Fully audited inside membership_history + audit_logs.
 */
@RestController
@RequestMapping("/api/v1/memberships")
public class MemberAdminController {

    private static final Set<String> DELEGATABLE_ROLES = Set.of(
            "STUDENT", "COMMITTEE_MEMBER", "TREASURER", "EVENT_COORDINATOR", "REPRESENTATIVE", "MODERATOR"
    );

    public record ReasonBody(@Size(max = 500) String reason) {}
    public record EditMemberBody(@Size(max = 64) String membershipNumber, @Size(max = 500) String reason) {}
    public record AssignRoleBody(@NotBlank @Size(max = 40) String roleCode, @Size(max = 500) String reason) {}
    public record DelegatableRoleDto(String code, String label, String summary) {}

    @GetMapping("/delegatable-roles")
    public List<DelegatableRoleDto> delegatableRoles() {
        return List.of(
                new DelegatableRoleDto("STUDENT", "Member (Student)", "Standard verified member access"),
                new DelegatableRoleDto("COMMITTEE_MEMBER", "Committee Member", "Volunteer drives, events & submit finance entries"),
                new DelegatableRoleDto("TREASURER", "Treasurer", "Manage & peer-verify division finance (no self-approval)"),
                new DelegatableRoleDto("EVENT_COORDINATOR", "Event Coordinator", "Events, campaigns, volunteers & division notices"),
                new DelegatableRoleDto("REPRESENTATIVE", "Representative", "District/batch care, notices & welfare coordination"),
                new DelegatableRoleDto("MODERATOR", "Division Moderator", "Moderate community feed, blog & welfare requests")
        );
    }

    /**
     * Scoped role delegation: Association Admins can ONLY delegate division-scoped roles
     * inside their own association. Global / privilege-escalating roles are strictly rejected!
     */
    @PostMapping("/{id}/role")
    @Transactional
    public ResponseEntity<Map<String, String>> assignScopedRole(
            @PathVariable UUID id,
            @Valid @RequestBody AssignRoleBody body,
            Authentication auth
    ) {
        UUID actorId = UUID.fromString(auth.getName());
        var row = findScope(id);
        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", row[1]);

        String requested = body.roleCode().trim().toUpperCase();
        boolean isGlobalRoleManager = scopeAuth.hasPermission(actorId, "ROLE_MANAGE", null);
        if (!isGlobalRoleManager && !DELEGATABLE_ROLES.contains(requested)) {
            throw ApiException.forbidden("ROLE_ESCALATION_DENIED",
                    "Association admins can only assign scoped community roles inside their own division.");
        }

        UUID memberUserId = jdbc.sql("SELECT user_id FROM memberships WHERE id = :id")
                .param("id", id).query(UUID.class).single();

        jdbc.sql("UPDATE memberships SET delegated_role = :role, updated_at = now() WHERE id = :id")
                .param("role", requested).param("id", id).update();

        jdbc.sql("""
                INSERT INTO role_assignments (user_id, role_id, university_id, association_id)
                SELECT :userId, r.id, :univId, :assocId
                FROM roles r
                WHERE r.code = :role
                ON CONFLICT DO NOTHING
                """)
                .param("userId", memberUserId)
                .param("univId", row[0])
                .param("assocId", row[1])
                .param("role", requested)
                .update();

        String note = blankToNull(body.reason()) != null ? body.reason().trim() : "Assigned role " + requested;
        auditLogger.log(actorId, row[0], row[1], "MEMBER_ROLE_ASSIGNED", "MEMBERSHIP", id, note);
        return ResponseEntity.ok(Map.of("roleCode", requested, "status", "UPDATED"));
    }

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public MemberAdminController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @PostMapping("/{id}/suspend")
    @Transactional
    public ResponseEntity<Void> suspend(@PathVariable UUID id, @Valid @RequestBody(required = false) ReasonBody body, Authentication auth) {
        return transition(id, "SUSPENDED", body != null ? body.reason() : "Suspended by admin", auth);
    }

    @PostMapping("/{id}/block")
    @Transactional
    public ResponseEntity<Void> block(@PathVariable UUID id, @Valid @RequestBody(required = false) ReasonBody body, Authentication auth) {
        return transition(id, "REJECTED", body != null ? body.reason() : "Blocked by admin", auth);
    }

    @PostMapping("/{id}/reactivate")
    @Transactional
    public ResponseEntity<Void> reactivate(@PathVariable UUID id, @Valid @RequestBody(required = false) ReasonBody body, Authentication auth) {
        return transition(id, "APPROVED", body != null ? body.reason() : "Reactivated by admin", auth);
    }

    @PatchMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> edit(@PathVariable UUID id, @Valid @RequestBody EditMemberBody body, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        var row = findScope(id);
        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", row[1]);

        jdbc.sql("""
                UPDATE memberships
                SET membership_number = COALESCE(:num, membership_number),
                    reason = COALESCE(:reason, reason),
                    updated_at = now()
                WHERE id = :id
                """)
                .param("num", blankToNull(body.membershipNumber()))
                .param("reason", blankToNull(body.reason()))
                .param("id", id)
                .update();

        auditLogger.log(actorId, row[0], row[1], "MEMBERSHIP_UPDATED", "MEMBERSHIP", id, blankToNull(body.reason()));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        var row = findScope(id);
        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", row[1]);

        jdbc.sql("DELETE FROM membership_history WHERE membership_id = :id").param("id", id).update();
        jdbc.sql("DELETE FROM memberships WHERE id = :id").param("id", id).update();

        auditLogger.log(actorId, row[0], row[1], "MEMBERSHIP_DELETED", "MEMBERSHIP", id, "Membership record removed by admin");
        return ResponseEntity.noContent().build();
    }

    private ResponseEntity<Void> transition(UUID id, String target, String reason, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        var row = findScope(id);
        scopeAuth.requirePermission(actorId, "MEMBERS_DECIDE", row[1]);

        String currentStatus = jdbc.sql("SELECT status FROM memberships WHERE id = :id")
                .param("id", id).query(String.class).single();

        jdbc.sql("UPDATE memberships SET status = :target, reason = :reason, decided_by = :actorId, decided_at = now(), updated_at = now() WHERE id = :id")
                .param("target", target).param("reason", reason).param("actorId", actorId).param("id", id).update();

        jdbc.sql("INSERT INTO membership_history (membership_id, from_status, to_status, actor_id, reason) VALUES (:id, :from, :to, :actor, :reason)")
                .param("id", id).param("from", currentStatus).param("to", target).param("actor", actorId).param("reason", reason).update();

        auditLogger.log(actorId, row[0], row[1], "MEMBERSHIP_" + target, "MEMBERSHIP", id, reason);
        return ResponseEntity.noContent().build();
    }

    private UUID[] findScope(UUID id) {
        return jdbc.sql("SELECT university_id, association_id FROM memberships WHERE id = :id")
                .param("id", id)
                .query((rs, r) -> new UUID[]{rs.getObject("university_id", UUID.class), rs.getObject("association_id", UUID.class)})
                .optional()
                .orElseThrow(() -> ApiException.notFound("MEMBERSHIP_NOT_FOUND", "Membership not found."));
    }

    private String blankToNull(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }
}
