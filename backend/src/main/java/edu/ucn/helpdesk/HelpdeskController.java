package edu.ucn.helpdesk;

import edu.ucn.identity.ScopeAuthorization;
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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * Private Helpdesk threads & Official external group links (HTTPS-only validated).
 */
@RestController
@RequestMapping("/api/v1")
public class HelpdeskController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record CreateConversationRequest(UUID associationId, @NotBlank @Size(max = 200) String subject, String category) {}
    public record MessageRequest(@NotBlank @Size(max = 2000) String body) {}
    public record CreateGroupLinkRequest(UUID associationId, @NotBlank String platform, @NotBlank @Size(max = 160) String title, @NotBlank String groupUrl) {}
    public record GroupLinkDto(UUID id, UUID associationId, String platform, String title, String groupUrl, String status) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;

    public HelpdeskController(JdbcClient jdbc, ScopeAuthorization scopeAuth) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
    }

    @PostMapping("/conversations")
    @Transactional
    public ResponseEntity<UUID> createConversation(@Valid @RequestBody CreateConversationRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        String ref = "TKT-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        UUID id = jdbc.sql("""
                INSERT INTO conversations (university_id, association_id, requester_id, reference, subject, category)
                VALUES (:univId, :assocId, :reqId, :ref, :subject, :category)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", req.associationId())
                .param("reqId", actorId)
                .param("ref", ref)
                .param("subject", req.subject().trim())
                .param("category", (req.category() == null || req.category().isBlank()) ? "GENERAL" : req.category().trim().toUpperCase())
                .query(UUID.class)
                .single();
        return ResponseEntity.status(HttpStatus.CREATED).body(id);
    }

    @PostMapping("/conversations/{id}/messages")
    @Transactional
    public ResponseEntity<UUID> sendMessage(@PathVariable UUID id, @Valid @RequestBody MessageRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID ownerId = jdbc.sql("SELECT requester_id FROM conversations WHERE id = :id")
                .param("id", id)
                .query(UUID.class)
                .optional()
                .orElseThrow(() -> ApiException.notFound("CONVERSATION_NOT_FOUND", "Conversation not found."));

        if (!actorId.equals(ownerId) && !scopeAuth.hasPermission(actorId, "WELFARE_MANAGE", null)) {
            throw ApiException.forbidden("CONVERSATION_FORBIDDEN", "You cannot post to this conversation.");
        }

        UUID msgId = jdbc.sql("""
                INSERT INTO messages (conversation_id, sender_id, body)
                VALUES (:convId, :senderId, :body)
                RETURNING id
                """)
                .param("convId", id)
                .param("senderId", actorId)
                .param("body", req.body().trim())
                .query(UUID.class)
                .single();
        return ResponseEntity.status(HttpStatus.CREATED).body(msgId);
    }

    @GetMapping("/group-links")
    public List<GroupLinkDto> listGroupLinks() {
        return jdbc.sql("""
                SELECT id, association_id, platform, title, group_url, status
                FROM external_group_links
                WHERE status = 'ACTIVE'
                ORDER BY title ASC
                """)
                .query((rs, row) -> new GroupLinkDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("platform"),
                        rs.getString("title"),
                        rs.getString("group_url"),
                        rs.getString("status")
                ))
                .list();
    }

    @PostMapping("/group-links")
    @Transactional
    public ResponseEntity<GroupLinkDto> createGroupLink(@Valid @RequestBody CreateGroupLinkRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "NOTICE_MANAGE", req.associationId());
        if (!SafeUrl.isHttpsUrl(req.groupUrl())) {
            throw ApiException.badRequest("INVALID_URL", "Only valid HTTPS URLs are allowed.");
        }
        String platform = req.platform().trim().toUpperCase();
        UUID id = jdbc.sql("""
                INSERT INTO external_group_links (university_id, association_id, platform, title, group_url)
                VALUES (:univId, :assocId, :platform, :title, :url)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", req.associationId())
                .param("platform", platform)
                .param("title", req.title().trim())
                .param("url", req.groupUrl().trim())
                .query(UUID.class)
                .single();
        return ResponseEntity.status(HttpStatus.CREATED).body(new GroupLinkDto(id, req.associationId(), platform, req.title().trim(), req.groupUrl().trim(), "ACTIVE"));
    }

    @DeleteMapping("/group-links/{id}")
    @Transactional
    public ResponseEntity<Void> deleteGroupLink(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = jdbc.sql("SELECT association_id FROM external_group_links WHERE id = :id")
                .param("id", id)
                .query((rs, r) -> rs.getObject("association_id", UUID.class))
                .optional()
                .orElseThrow(() -> ApiException.notFound("GROUP_LINK_NOT_FOUND", "Group link not found."));
        scopeAuth.requirePermission(actorId, "NOTICE_MANAGE", assocId);
        jdbc.sql("DELETE FROM external_group_links WHERE id = :id").param("id", id).update();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/group-join-requests")
    public List<java.util.Map<String, Object>> listGroupJoinRequests(Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "NOTICE_MANAGE", null);
        return jdbc.sql("""
                SELECT r.id, r.group_link_id, g.title AS group_title, g.platform,
                       r.user_id, COALESCE(sp.display_name, u.normalized_email) AS display_name,
                       u.normalized_email AS email, r.status, r.created_at
                FROM external_group_join_requests r
                JOIN external_group_links g ON g.id = r.group_link_id
                JOIN users u ON u.id = r.user_id
                LEFT JOIN student_profiles sp ON sp.user_id = r.user_id
                ORDER BY r.created_at DESC
                LIMIT 100
                """)
                .query((rs, row) -> java.util.Map.<String, Object>of(
                        "id", rs.getObject("id", UUID.class),
                        "groupLinkId", rs.getObject("group_link_id", UUID.class),
                        "groupTitle", String.valueOf(rs.getString("group_title")),
                        "platform", String.valueOf(rs.getString("platform")),
                        "userId", rs.getObject("user_id", UUID.class),
                        "displayName", String.valueOf(rs.getString("display_name")),
                        "email", String.valueOf(rs.getString("email")),
                        "status", rs.getString("status")
                )).list();
    }

    @PostMapping("/group-links/{id}/request-join")
    @Transactional
    public ResponseEntity<UUID> requestJoinGroup(@PathVariable UUID id, Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        UUID reqId = jdbc.sql("""
                INSERT INTO external_group_join_requests (group_link_id, user_id, status)
                VALUES (:gid, :uid, 'PENDING')
                ON CONFLICT (group_link_id, user_id) DO UPDATE SET status = 'PENDING', created_at = now()
                RETURNING id
                """)
                .param("gid", id)
                .param("uid", userId)
                .query(UUID.class)
                .single();
        return ResponseEntity.status(HttpStatus.CREATED).body(reqId);
    }

    @PostMapping("/group-join-requests/{id}/approve")
    @Transactional
    public ResponseEntity<Void> approveGroupJoinRequest(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = jdbc.sql("""
                SELECT g.association_id FROM external_group_join_requests r
                JOIN external_group_links g ON g.id = r.group_link_id
                WHERE r.id = :id
                """)
                .param("id", id)
                .query((rs, row) -> rs.getObject("association_id", UUID.class))
                .optional()
                .orElseThrow(() -> ApiException.notFound("REQUEST_NOT_FOUND", "Group join request not found."));
        scopeAuth.requirePermission(actorId, "NOTICE_MANAGE", assocId);
        jdbc.sql("UPDATE external_group_join_requests SET status = 'APPROVED', decided_by = :actor, decided_at = now() WHERE id = :id")
                .param("actor", actorId)
                .param("id", id)
                .update();
        return ResponseEntity.noContent().build();
    }
}
