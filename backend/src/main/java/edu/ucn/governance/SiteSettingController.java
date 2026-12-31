package edu.ucn.governance;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

/**
 * Global site media settings (e.g. Explore page hero banner image).
 * Publicly readable; editable only by Global Admins (ASSOCIATION_MANAGE).
 */
@RestController
@RequestMapping("/api/v1")
public class SiteSettingController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record SiteSettingsBody(
            @Size(max = 7_000_000) String exploreHeroImageUrl,
            @Size(max = 7_000_000) String loginHeroImageUrl
    ) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public SiteSettingController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @GetMapping("/public/site-settings")
    public Map<String, String> getPublicSettings() {
        return Map.of(
                "exploreHeroImageUrl", readSetting("explore_hero_image_url"),
                "loginHeroImageUrl", readSetting("login_hero_image_url")
        );
    }

    @PatchMapping("/admin/site-settings")
    @Transactional
    public Map<String, String> updateSettings(@Valid @RequestBody SiteSettingsBody body, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "ASSOCIATION_MANAGE", null);

        if (body.exploreHeroImageUrl() != null) {
            saveSetting("explore_hero_image_url", body.exploreHeroImageUrl(), actorId);
            auditLogger.log(actorId, DEFAULT_SEU_ID, null, "SITE_BANNER_UPDATED", "ASSOCIATION", null, "Updated Explore hero banner image");
        }
        if (body.loginHeroImageUrl() != null) {
            saveSetting("login_hero_image_url", body.loginHeroImageUrl(), actorId);
            auditLogger.log(actorId, DEFAULT_SEU_ID, null, "LOGIN_HERO_UPDATED", "ASSOCIATION", null, "Updated Login hero image");
        }

        return getPublicSettings();
    }

    private String readSetting(String key) {
        return jdbc.sql("SELECT setting_value FROM site_settings WHERE setting_key = :k")
                .param("k", key)
                .query((rs, r) -> rs.getString("setting_value"))
                .optional()
                .filter(v -> v != null && !v.isBlank())
                .orElse("");
    }

    private void saveSetting(String key, String raw, UUID actorId) {
        String val = (raw == null || raw.isBlank()) ? null : raw.trim();
        jdbc.sql("""
                INSERT INTO site_settings (setting_key, setting_value, updated_by, updated_at)
                VALUES (:k, :val, :actor, now())
                ON CONFLICT (setting_key)
                DO UPDATE SET setting_value = EXCLUDED.setting_value,
                              updated_by = EXCLUDED.updated_by,
                              updated_at = now()
                """)
                .param("k", key)
                .param("val", val)
                .param("actor", actorId)
                .update();
    }
}
