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

    public record SiteSettingsBody(@Size(max = 7_000_000) String exploreHeroImageUrl) {}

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
        String banner = jdbc.sql("SELECT setting_value FROM site_settings WHERE setting_key = 'explore_hero_image_url'")
                .query((rs, r) -> rs.getString("setting_value"))
                .optional()
                .orElse(null);
        return Map.of("exploreHeroImageUrl", banner != null ? banner : "");
    }

    @PatchMapping("/admin/site-settings")
    @Transactional
    public Map<String, String> updateSettings(@Valid @RequestBody SiteSettingsBody body, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "ASSOCIATION_MANAGE", null);

        String val = body.exploreHeroImageUrl() == null || body.exploreHeroImageUrl().isBlank()
                ? null
                : body.exploreHeroImageUrl();

        jdbc.sql("""
                INSERT INTO site_settings (setting_key, setting_value, updated_by, updated_at)
                VALUES ('explore_hero_image_url', :val, :actor, now())
                ON CONFLICT (setting_key)
                DO UPDATE SET setting_value = EXCLUDED.setting_value,
                              updated_by = EXCLUDED.updated_by,
                              updated_at = now()
                """)
                .param("val", val)
                .param("actor", actorId)
                .update();

        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "SITE_BANNER_UPDATED", "ASSOCIATION", null, "Updated Explore hero banner image");
        return Map.of("exploreHeroImageUrl", val != null ? val : "");
    }
}
