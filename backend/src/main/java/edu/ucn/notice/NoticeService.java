package edu.ucn.notice;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.db.PgTime;
import edu.ucn.platform.error.ApiException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Shared Notices module (central or association scoped).
 * Matches frontend sidebar: js/modules/notices.js
 */
@Service
public class NoticeService {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record NoticeDto(
            UUID id, UUID associationId, String title, String body, String audience,
            String status, boolean urgent, boolean pinned, Instant publishAt
    ) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public NoticeService(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @Transactional(readOnly = true)
    public List<NoticeDto> listPublic() {
        return jdbc.sql("""
                SELECT id, association_id, title, body, audience, status, urgent, pinned, publish_at
                FROM notices
                WHERE status = 'PUBLISHED'
                  AND audience = 'PUBLIC'
                  AND association_id IS NULL
                  AND (expires_at IS NULL OR expires_at > now())
                ORDER BY pinned DESC, urgent DESC, publish_at DESC
                LIMIT 50
                """)
                .query((rs, row) -> new NoticeDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("title"),
                        rs.getString("body"),
                        rs.getString("audience"),
                        rs.getString("status"),
                        rs.getBoolean("urgent"),
                        rs.getBoolean("pinned"),
                        PgTime.readInstant(rs, "publish_at")
                ))
                .list();
    }

    /**
     * Authenticated feed: university-wide public notices + ONLY the user's own
     * association notices (or all divisions for Central / Super Admins).
     */
    @Transactional(readOnly = true)
    public List<NoticeDto> listForUser(UUID userId) {
        boolean isGlobal = scopeAuth.hasPermission(userId, "ASSOCIATION_MANAGE", null)
                || scopeAuth.hasPermission(userId, "ROLE_MANAGE", null);
        return jdbc.sql("""
                SELECT n.id, n.association_id, n.title, n.body, n.audience, n.status, n.urgent, n.pinned, n.publish_at
                FROM notices n
                WHERE n.status = 'PUBLISHED'
                  AND (n.expires_at IS NULL OR n.expires_at > now())
                  AND (
                        (n.audience = 'PUBLIC' AND n.association_id IS NULL)
                        OR :isGlobal = TRUE
                        OR EXISTS (
                            SELECT 1 FROM memberships m
                            WHERE m.user_id = :u
                              AND m.association_id = n.association_id
                              AND m.status = 'APPROVED'
                        )
                  )
                ORDER BY n.pinned DESC, n.urgent DESC, n.publish_at DESC
                LIMIT 80
                """)
                .param("isGlobal", isGlobal)
                .param("u", userId)
                .query((rs, row) -> new NoticeDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("title"),
                        rs.getString("body"),
                        rs.getString("audience"),
                        rs.getString("status"),
                        rs.getBoolean("urgent"),
                        rs.getBoolean("pinned"),
                        PgTime.readInstant(rs, "publish_at")
                ))
                .list();
    }

    @Transactional
    public NoticeDto createDraft(UUID actorId, UUID associationId, String title, String body, String audience, boolean urgent, boolean pinned) {
        scopeAuth.requirePermission(actorId, "NOTICE_MANAGE", associationId);
        String safeAudience = (audience == null || audience.isBlank()) ? "PUBLIC" : audience.trim().toUpperCase();

        UUID id = jdbc.sql("""
                INSERT INTO notices (university_id, association_id, author_id, title, body, audience, urgent, pinned)
                VALUES (:univId, :assocId, :authorId, :title, :body, :audience, :urgent, :pinned)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", associationId)
                .param("authorId", actorId)
                .param("title", title.trim())
                .param("body", body.trim())
                .param("audience", safeAudience)
                .param("urgent", urgent)
                .param("pinned", pinned)
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, associationId, "NOTICE_CREATED", "NOTICE", id, title);
        return new NoticeDto(id, associationId, title.trim(), body.trim(), safeAudience, "DRAFT", urgent, pinned, null);
    }

    @Transactional
    public void publish(UUID actorId, UUID noticeId) {
        UUID assocId = findAssocId(noticeId);
        scopeAuth.requirePermission(actorId, "NOTICE_MANAGE", assocId);
        jdbc.sql("UPDATE notices SET status = 'PUBLISHED', publish_at = now(), updated_at = now() WHERE id = :id")
                .param("id", noticeId)
                .update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "NOTICE_PUBLISHED", "NOTICE", noticeId, null);
    }

    @Transactional
    public void archive(UUID actorId, UUID noticeId) {
        UUID assocId = findAssocId(noticeId);
        scopeAuth.requirePermission(actorId, "NOTICE_MANAGE", assocId);
        jdbc.sql("UPDATE notices SET status = 'ARCHIVED', updated_at = now() WHERE id = :id")
                .param("id", noticeId)
                .update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "NOTICE_ARCHIVED", "NOTICE", noticeId, null);
    }

    @Transactional
    public void update(UUID actorId, UUID noticeId, String title, String body, String audience, Boolean urgent, Boolean pinned) {
        UUID assocId = findAssocId(noticeId);
        scopeAuth.requirePermission(actorId, "NOTICE_MANAGE", assocId);
        String cleanTitle = (title == null || title.isBlank()) ? null : title.trim();
        String cleanBody = (body == null || body.isBlank()) ? null : body.trim();
        String cleanAudience = (audience == null || audience.isBlank()) ? null : audience.trim().toUpperCase();
        jdbc.sql("""
                UPDATE notices
                SET title = COALESCE(:title, title),
                    body = COALESCE(:body, body),
                    audience = COALESCE(:audience, audience),
                    urgent = COALESCE(:urgent, urgent),
                    pinned = COALESCE(:pinned, pinned),
                    updated_at = now()
                WHERE id = :id
                """)
                .param("title", cleanTitle)
                .param("body", cleanBody)
                .param("audience", cleanAudience)
                .param("urgent", urgent)
                .param("pinned", pinned)
                .param("id", noticeId)
                .update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "NOTICE_UPDATED", "NOTICE", noticeId, cleanTitle);
    }

    @Transactional
    public void delete(UUID actorId, UUID noticeId) {
        UUID assocId = findAssocId(noticeId);
        scopeAuth.requirePermission(actorId, "NOTICE_MANAGE", assocId);
        jdbc.sql("DELETE FROM notices WHERE id = :id").param("id", noticeId).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "NOTICE_DELETED", "NOTICE", noticeId, null);
    }

    @Transactional
    public void markRead(UUID actorId, UUID noticeId) {
        jdbc.sql("""
                INSERT INTO notice_reads (notice_id, user_id)
                VALUES (:noticeId, :userId)
                ON CONFLICT DO NOTHING
                """)
                .param("noticeId", noticeId)
                .param("userId", actorId)
                .update();
    }

    private UUID findAssocId(UUID noticeId) {
        return jdbc.sql("SELECT association_id FROM notices WHERE id = :id")
                .param("id", noticeId)
                .query((rs, row) -> rs.getObject("association_id", UUID.class))
                .optional()
                .orElseThrow(() -> ApiException.notFound("NOTICE_NOT_FOUND", "Notice not found."));
    }
}
