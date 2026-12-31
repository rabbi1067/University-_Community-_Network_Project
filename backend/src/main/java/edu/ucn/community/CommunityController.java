package edu.ucn.community;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.db.PgTime;
import edu.ucn.platform.error.ApiException;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Community feed module: posts, comments, reactions, abuse reports, moderation.
 */
@RestController
@RequestMapping("/api/v1")
public class CommunityController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record PostDto(
            UUID id,
            UUID associationId,
            String associationName,
            UUID authorId,
            String authorName,
            String body,
            String visibility,
            Instant publishedAt,
            int supportCount,
            int commentCount,
            boolean supportedByMe
    ) {}
    public record CommentDto(UUID id, UUID postId, UUID authorId, String authorName, String body, Instant createdAt) {}
    public record ContentReportDto(UUID id, UUID postId, UUID commentId, String reason, String state, Instant createdAt) {}
    public record CreatePostRequest(UUID associationId, @NotBlank @Size(max = 2000) String body, String visibility) {}
    public record CommentRequest(@NotBlank @Size(max = 1000) String body) {}
    public record ReactionRequest(@NotBlank String reactionType) {}
    public record ReportRequest(UUID postId, UUID commentId, @NotBlank @Size(max = 500) String reason) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public CommunityController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @GetMapping("/posts")
    public List<PostDto> list(Authentication auth) {
        UUID viewerId = auth != null ? UUID.fromString(auth.getName()) : null;
        return jdbc.sql("""
                SELECT p.id,
                       p.association_id,
                       COALESCE(a.name, 'Central Community') AS association_name,
                       p.author_id,
                       COALESCE(sp.display_name, u.email) AS author_name,
                       p.body,
                       p.visibility,
                       p.published_at,
                       (SELECT COUNT(1) FROM reactions r WHERE r.post_id = p.id) AS support_count,
                       (SELECT COUNT(1) FROM comments c WHERE c.post_id = p.id AND c.status = 'PUBLISHED') AS comment_count,
                       EXISTS (SELECT 1 FROM reactions r WHERE r.post_id = p.id AND r.user_id = :viewerId) AS supported_by_me
                FROM posts p
                LEFT JOIN associations a ON a.id = p.association_id
                LEFT JOIN users u ON u.id = p.author_id
                LEFT JOIN student_profiles sp ON sp.user_id = p.author_id
                WHERE p.moderation_status = 'PUBLISHED'
                ORDER BY p.published_at DESC
                LIMIT 50
                """)
                .param("viewerId", viewerId)
                .query((rs, row) -> new PostDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("association_name"),
                        rs.getObject("author_id", UUID.class),
                        rs.getString("author_name"),
                        rs.getString("body"),
                        rs.getString("visibility"),
                        PgTime.readInstant(rs, "published_at"),
                        rs.getInt("support_count"),
                        rs.getInt("comment_count"),
                        rs.getBoolean("supported_by_me")
                ))
                .list();
    }

    @GetMapping("/posts/{postId}/comments")
    public List<CommentDto> listComments(@PathVariable UUID postId) {
        return jdbc.sql("""
                SELECT c.id, c.post_id, c.author_id, COALESCE(sp.display_name, u.email) AS author_name, c.body, c.created_at
                FROM comments c
                LEFT JOIN users u ON u.id = c.author_id
                LEFT JOIN student_profiles sp ON sp.user_id = c.author_id
                WHERE c.post_id = :postId AND c.status = 'PUBLISHED'
                ORDER BY c.created_at ASC
                LIMIT 100
                """)
                .param("postId", postId)
                .query((rs, row) -> new CommentDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("post_id", UUID.class),
                        rs.getObject("author_id", UUID.class),
                        rs.getString("author_name"),
                        rs.getString("body"),
                        PgTime.readInstant(rs, "created_at")
                ))
                .list();
    }

    @PostMapping("/posts")
    @Transactional
    public ResponseEntity<PostDto> create(@Valid @RequestBody CreatePostRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        String visibility = (req.visibility() == null || req.visibility().isBlank()) ? "STUDENTS" : req.visibility().trim().toUpperCase();
        UUID id = jdbc.sql("""
                INSERT INTO posts (university_id, association_id, author_id, body, visibility)
                VALUES (:univId, :assocId, :authorId, :body, :visibility)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", req.associationId())
                .param("authorId", actorId)
                .param("body", req.body().trim())
                .param("visibility", visibility)
                .query(UUID.class)
                .single();
        return ResponseEntity.status(HttpStatus.CREATED).body(
                new PostDto(id, req.associationId(), "Community", actorId, "You", req.body().trim(), visibility, Instant.now(), 0, 0, false)
        );
    }

    @PostMapping("/posts/{postId}/comments")
    @Transactional
    public ResponseEntity<UUID> comment(@PathVariable UUID postId, @Valid @RequestBody CommentRequest req, Authentication auth) {
        UUID id = jdbc.sql("""
                INSERT INTO comments (post_id, author_id, body)
                VALUES (:postId, :authorId, :body)
                RETURNING id
                """)
                .param("postId", postId)
                .param("authorId", UUID.fromString(auth.getName()))
                .param("body", req.body().trim())
                .query(UUID.class)
                .single();
        return ResponseEntity.status(HttpStatus.CREATED).body(id);
    }

    @PutMapping("/posts/{postId}/reaction")
    @Transactional
    public ResponseEntity<Void> react(@PathVariable UUID postId, @Valid @RequestBody ReactionRequest req, Authentication auth) {
        String type = req.reactionType().trim().toUpperCase();
        if (!type.equals("LIKE") && !type.equals("SUPPORT") && !type.equals("HELPFUL")) {
            throw ApiException.badRequest("INVALID_REACTION", "Reaction must be LIKE, SUPPORT, or HELPFUL.");
        }
        jdbc.sql("""
                INSERT INTO reactions (post_id, user_id, reaction_type)
                VALUES (:postId, :userId, :type)
                ON CONFLICT (post_id, user_id) DO UPDATE SET reaction_type = EXCLUDED.reaction_type
                """)
                .param("postId", postId)
                .param("userId", UUID.fromString(auth.getName()))
                .param("type", type)
                .update();
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/posts/{postId}/reaction")
    @Transactional
    public ResponseEntity<Void> removeReaction(@PathVariable UUID postId, Authentication auth) {
        jdbc.sql("DELETE FROM reactions WHERE post_id = :postId AND user_id = :userId")
                .param("postId", postId)
                .param("userId", UUID.fromString(auth.getName()))
                .update();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/moderation/reports")
    public List<ContentReportDto> listReports(Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "MODERATION_MANAGE", null);
        return jdbc.sql("""
                SELECT id, post_id, comment_id, reason, state, created_at
                FROM content_reports
                WHERE state = 'OPEN'
                ORDER BY created_at DESC
                LIMIT 50
                """)
                .query((rs, row) -> new ContentReportDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("post_id", UUID.class),
                        rs.getObject("comment_id", UUID.class),
                        rs.getString("reason"),
                        rs.getString("state"),
                        PgTime.readInstant(rs, "created_at")
                ))
                .list();
    }
    @PostMapping("/content-reports")
    @Transactional
    public ResponseEntity<UUID> report(@Valid @RequestBody ReportRequest req, Authentication auth) {
        boolean hasPost = req.postId() != null;
        boolean hasComment = req.commentId() != null;
        if (hasPost == hasComment) {
            throw ApiException.badRequest("INVALID_REPORT_TARGET", "Provide exactly one of postId or commentId.");
        }
        UUID id = jdbc.sql("""
                INSERT INTO content_reports (reporter_id, post_id, comment_id, reason)
                VALUES (:reporterId, :postId, :commentId, :reason)
                RETURNING id
                """)
                .param("reporterId", UUID.fromString(auth.getName()))
                .param("postId", req.postId())
                .param("commentId", req.commentId())
                .param("reason", req.reason().trim())
                .query(UUID.class)
                .single();
        return ResponseEntity.status(HttpStatus.CREATED).body(id);
    }

    @PostMapping("/moderation/reports/{reportId}/resolve")
    @Transactional
    public ResponseEntity<Void> resolveReport(@PathVariable UUID reportId, @Valid @RequestBody CommentRequest resolution, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "MODERATION_MANAGE", null);
        jdbc.sql("""
                UPDATE content_reports
                SET state = 'RESOLVED', moderator_id = :modId, resolution = :resolution, resolved_at = now()
                WHERE id = :id
                """)
                .param("modId", actorId).param("resolution", resolution.body().trim()).param("id", reportId).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "REPORT_RESOLVED", "CONTENT_REPORT", reportId, resolution.body().trim());
        return ResponseEntity.noContent().build();
    }
}
