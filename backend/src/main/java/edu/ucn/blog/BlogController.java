package edu.ucn.blog;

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
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Blog & Memories Gallery module: Facebook-style photo stories for picnics,
 * past events, cultural nights, and welfare campaigns with search, likes & comments.
 */
@RestController
@RequestMapping("/api/v1")
public class BlogController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record BlogPostDto(
            UUID id,
            UUID associationId,
            String associationName,
            UUID authorId,
            String authorName,
            String category,
            String title,
            String caption,
            LocalDate eventDate,
            String location,
            String coverImageUrl,
            Instant createdAt,
            int likeCount,
            int commentCount,
            boolean likedByMe
    ) {}

    public record CreateBlogRequest(
            UUID associationId,
            @NotBlank @Size(max = 32) String category,
            @NotBlank @Size(max = 200) String title,
            @NotBlank @Size(max = 4000) String caption,
            LocalDate eventDate,
            @Size(max = 200) String location,
            @Size(max = 7_000_000) String coverImageUrl
    ) {}

    public record BlogCommentDto(
            UUID id,
            UUID postId,
            UUID authorId,
            String authorName,
            String body,
            Instant createdAt,
            int likeCount,
            int dislikeCount,
            String myReaction
    ) {}
    public record CommentBody(@NotBlank @Size(max = 1000) String body) {}
    public record ReactionBody(@NotBlank String reaction) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public BlogController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @GetMapping("/public/blog")
    public List<BlogPostDto> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) UUID associationId,
            Authentication auth
    ) {
        UUID viewerId = auth != null ? UUID.fromString(auth.getName()) : null;
        String search = (q == null || q.isBlank()) ? null : "%" + q.trim().toLowerCase() + "%";
        String cat = (category == null || category.isBlank() || category.equalsIgnoreCase("ALL")) ? null : category.trim().toUpperCase();

        return jdbc.sql("""
                SELECT bp.id,
                       bp.association_id,
                       COALESCE(a.name, 'Central Community') AS association_name,
                       bp.author_id,
                       COALESCE(sp.display_name, u.email) AS author_name,
                       bp.category,
                       bp.title,
                       bp.caption,
                       bp.event_date,
                       bp.location,
                       bp.cover_image_url,
                       bp.created_at,
                       (SELECT COUNT(1) FROM blog_likes bl WHERE bl.post_id = bp.id) AS like_count,
                       (SELECT COUNT(1) FROM blog_comments bc WHERE bc.post_id = bp.id) AS comment_count,
                       EXISTS (SELECT 1 FROM blog_likes bl WHERE bl.post_id = bp.id AND bl.user_id = :viewerId) AS liked_by_me
                FROM blog_posts bp
                LEFT JOIN associations a ON a.id = bp.association_id
                LEFT JOIN users u ON u.id = bp.author_id
                LEFT JOIN student_profiles sp ON sp.user_id = bp.author_id
                WHERE bp.status = 'PUBLISHED'
                  AND (:cat IS NULL OR bp.category = :cat)
                  AND (:assocId IS NULL OR bp.association_id = :assocId)
                  AND (:search IS NULL OR LOWER(bp.title || ' ' || bp.caption || ' ' || COALESCE(bp.location, '')) LIKE :search)
                ORDER BY COALESCE(bp.event_date, bp.created_at::date) DESC, bp.created_at DESC
                LIMIT 60
                """)
                .param("viewerId", viewerId)
                .param("cat", cat)
                .param("assocId", associationId)
                .param("search", search)
                .query((rs, row) -> new BlogPostDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("association_name"),
                        rs.getObject("author_id", UUID.class),
                        rs.getString("author_name"),
                        rs.getString("category"),
                        rs.getString("title"),
                        rs.getString("caption"),
                        rs.getObject("event_date", LocalDate.class),
                        rs.getString("location"),
                        rs.getString("cover_image_url"),
                        PgTime.readInstant(rs, "created_at"),
                        rs.getInt("like_count"),
                        rs.getInt("comment_count"),
                        rs.getBoolean("liked_by_me")
                ))
                .list();
    }

    @PostMapping("/blog")
    @Transactional
    public ResponseEntity<UUID> create(@Valid @RequestBody CreateBlogRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        String cat = req.category().trim().toUpperCase();
        if (!List.of("PICNIC", "EVENT", "CAMPAIGN", "CULTURAL", "OTHER").contains(cat)) {
            throw ApiException.badRequest("INVALID_CATEGORY", "Invalid blog category.");
        }
        String img = req.coverImageUrl();
        if (img != null && !img.isBlank()) {
            boolean ok = img.startsWith("https://")
                    || img.startsWith("data:image/png;base64,")
                    || img.startsWith("data:image/jpeg;base64,")
                    || img.startsWith("data:image/webp;base64,");
            if (!ok) throw ApiException.badRequest("INVALID_IMAGE", "Only PNG, JPEG, WebP or HTTPS images are allowed.");
        }

        UUID id = jdbc.sql("""
                INSERT INTO blog_posts (university_id, association_id, author_id, category, title, caption, event_date, location, cover_image_url)
                VALUES (:univId, :assocId, :authorId, :cat, :title, :caption, :eventDate, :location, :img)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", req.associationId())
                .param("authorId", actorId)
                .param("cat", cat)
                .param("title", req.title().trim())
                .param("caption", req.caption().trim())
                .param("eventDate", req.eventDate())
                .param("location", req.location())
                .param("img", (img == null || img.isBlank()) ? null : img.trim())
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, req.associationId(), "BLOG_POST_CREATED", "BLOG", id, req.title().trim());
        return ResponseEntity.status(HttpStatus.CREATED).body(id);
    }

    @PatchMapping("/blog/{id}")
    @Transactional
    public ResponseEntity<Void> update(@PathVariable UUID id, @Valid @RequestBody CreateBlogRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        var row = jdbc.sql("SELECT author_id, association_id FROM blog_posts WHERE id = :id")
                .param("id", id)
                .query((rs, r) -> new UUID[]{rs.getObject("author_id", UUID.class), rs.getObject("association_id", UUID.class)})
                .optional()
                .orElseThrow(() -> ApiException.notFound("BLOG_NOT_FOUND", "Blog story not found."));

        if (!actorId.equals(row[0])) {
            requireBlogModeration(actorId, row[1]);
        }
        String cat = req.category().trim().toUpperCase();
        if (!List.of("PICNIC", "EVENT", "CAMPAIGN", "CULTURAL", "OTHER").contains(cat)) {
            throw ApiException.badRequest("INVALID_CATEGORY", "Invalid blog category.");
        }
        String img = req.coverImageUrl();
        if (img != null && !img.isBlank()) {
            boolean ok = img.startsWith("https://")
                    || img.startsWith("data:image/png;base64,")
                    || img.startsWith("data:image/jpeg;base64,")
                    || img.startsWith("data:image/webp;base64,");
            if (!ok) throw ApiException.badRequest("INVALID_IMAGE", "Only PNG, JPEG, WebP or HTTPS images are allowed.");
        }

        jdbc.sql("""
                UPDATE blog_posts
                SET category = :cat,
                    title = :title,
                    caption = :caption,
                    event_date = COALESCE(:eventDate, event_date),
                    location = COALESCE(:location, location),
                    cover_image_url = COALESCE(:img, cover_image_url),
                    updated_at = now()
                WHERE id = :id
                """)
                .param("cat", cat)
                .param("title", req.title().trim())
                .param("caption", req.caption().trim())
                .param("eventDate", req.eventDate())
                .param("location", req.location())
                .param("img", (img == null || img.isBlank()) ? null : img.trim())
                .param("id", id)
                .update();

        auditLogger.log(actorId, DEFAULT_SEU_ID, row[1], "BLOG_POST_UPDATED", "BLOG", id, req.title().trim());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/blog/{id}/like")
    @Transactional
    public ResponseEntity<Void> like(@PathVariable UUID id, Authentication auth) {
        jdbc.sql("INSERT INTO blog_likes (post_id, user_id) VALUES (:p, :u) ON CONFLICT DO NOTHING")
                .param("p", id).param("u", UUID.fromString(auth.getName())).update();
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/blog/{id}/like")
    @Transactional
    public ResponseEntity<Void> unlike(@PathVariable UUID id, Authentication auth) {
        jdbc.sql("DELETE FROM blog_likes WHERE post_id = :p AND user_id = :u")
                .param("p", id).param("u", UUID.fromString(auth.getName())).update();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/blog/{id}/comments")
    public List<BlogCommentDto> listComments(@PathVariable UUID id, Authentication auth) {
        UUID viewerId = auth != null ? UUID.fromString(auth.getName()) : null;
        return jdbc.sql("""
                SELECT bc.id,
                       bc.post_id,
                       bc.author_id,
                       COALESCE(sp.display_name, u.email) AS author_name,
                       bc.body,
                       bc.created_at,
                       (SELECT COUNT(1) FROM blog_comment_reactions r WHERE r.comment_id = bc.id AND r.reaction = 'LIKE') AS like_count,
                       (SELECT COUNT(1) FROM blog_comment_reactions r WHERE r.comment_id = bc.id AND r.reaction = 'DISLIKE') AS dislike_count,
                       (SELECT r.reaction FROM blog_comment_reactions r WHERE r.comment_id = bc.id AND r.user_id = :viewerId) AS my_reaction
                FROM blog_comments bc
                LEFT JOIN users u ON u.id = bc.author_id
                LEFT JOIN student_profiles sp ON sp.user_id = bc.author_id
                WHERE bc.post_id = :id
                ORDER BY bc.created_at ASC
                LIMIT 100
                """)
                .param("id", id)
                .param("viewerId", viewerId)
                .query((rs, row) -> new BlogCommentDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("post_id", UUID.class),
                        rs.getObject("author_id", UUID.class),
                        rs.getString("author_name"),
                        rs.getString("body"),
                        PgTime.readInstant(rs, "created_at"),
                        rs.getInt("like_count"),
                        rs.getInt("dislike_count"),
                        rs.getString("my_reaction")
                ))
                .list();
    }

    @PostMapping("/blog/comments/{commentId}/react")
    @Transactional
    public ResponseEntity<Void> reactComment(@PathVariable UUID commentId, @Valid @RequestBody ReactionBody req, Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        String reaction = req.reaction().trim().toUpperCase();
        if ("NONE".equals(reaction)) {
            jdbc.sql("DELETE FROM blog_comment_reactions WHERE comment_id = :c AND user_id = :u")
                    .param("c", commentId).param("u", userId).update();
            return ResponseEntity.noContent().build();
        }
        if (!List.of("LIKE", "DISLIKE").contains(reaction)) {
            throw ApiException.badRequest("INVALID_REACTION", "Reaction must be LIKE, DISLIKE, or NONE.");
        }
        jdbc.sql("""
                INSERT INTO blog_comment_reactions (comment_id, user_id, reaction)
                VALUES (:c, :u, :r)
                ON CONFLICT (comment_id, user_id) DO UPDATE SET reaction = EXCLUDED.reaction
                """)
                .param("c", commentId).param("u", userId).param("r", reaction).update();
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/blog/comments/{commentId}")
    @Transactional
    public ResponseEntity<Void> deleteComment(@PathVariable UUID commentId, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        var row = jdbc.sql("""
                SELECT bc.author_id, bp.association_id
                FROM blog_comments bc
                JOIN blog_posts bp ON bp.id = bc.post_id
                WHERE bc.id = :id
                """)
                .param("id", commentId)
                .query((rs, r) -> new UUID[]{rs.getObject("author_id", UUID.class), rs.getObject("association_id", UUID.class)})
                .optional()
                .orElseThrow(() -> ApiException.notFound("COMMENT_NOT_FOUND", "Comment not found."));
        if (!actorId.equals(row[0])) {
            requireBlogModeration(actorId, row[1]);
        }
        jdbc.sql("DELETE FROM blog_comments WHERE id = :id").param("id", commentId).update();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/blog/{id}/comments")
    @Transactional
    public ResponseEntity<UUID> addComment(@PathVariable UUID id, @Valid @RequestBody CommentBody req, Authentication auth) {
        UUID cid = jdbc.sql("INSERT INTO blog_comments (post_id, author_id, body) VALUES (:p, :u, :body) RETURNING id")
                .param("p", id).param("u", UUID.fromString(auth.getName())).param("body", req.body().trim())
                .query(UUID.class).single();
        return ResponseEntity.status(HttpStatus.CREATED).body(cid);
    }

    @DeleteMapping("/blog/{id}")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        var row = jdbc.sql("SELECT author_id, association_id FROM blog_posts WHERE id = :id")
                .param("id", id)
                .query((rs, r) -> new UUID[]{rs.getObject("author_id", UUID.class), rs.getObject("association_id", UUID.class)})
                .optional()
                .orElseThrow(() -> ApiException.notFound("BLOG_NOT_FOUND", "Blog story not found."));

        if (!actorId.equals(row[0])) {
            requireBlogModeration(actorId, row[1]);
        }
        jdbc.sql("UPDATE blog_posts SET status = 'ARCHIVED', updated_at = now() WHERE id = :id").param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, row[1], "BLOG_POST_ARCHIVED", "BLOG", id, null);
        return ResponseEntity.noContent().build();
    }

    /**
     * Super Admin & Central Admin can moderate any blog story/comment platform-wide;
     * Association Admins can only moderate items belonging to their own division.
     */
    private void requireBlogModeration(UUID actorId, UUID assocId) {
        if (scopeAuth.hasPermission(actorId, "ROLE_MANAGE", null)
                || scopeAuth.hasPermission(actorId, "ASSOCIATION_MANAGE", null)) {
            return;
        }
        scopeAuth.requirePermission(actorId, "NOTICE_MANAGE", assocId);
    }
}
