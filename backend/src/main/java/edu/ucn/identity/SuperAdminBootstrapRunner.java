package edu.ucn.identity;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Idempotent, env-var-driven initial SUPER_ADMIN bootstrap for cloud deploys (e.g. Render).
 * - Runs ONLY when NO active SUPER_ADMIN exists in role_assignments.
 * - Reads credentials strictly from environment variables (never hardcoded, never logged).
 * - Remove BOOTSTRAP_ADMIN_PASSWORD from Render env vars after first sign-in.
 */
@Component
public class SuperAdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SuperAdminBootstrapRunner.class);
    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    private final JdbcClient jdbc;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String bootstrapEmail;
    private final String bootstrapPassword;
    private final String bootstrapName;

    public SuperAdminBootstrapRunner(
            JdbcClient jdbc,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${ucn.bootstrap-admin.email:}") String bootstrapEmail,
            @Value("${ucn.bootstrap-admin.password:}") String bootstrapPassword,
            @Value("${ucn.bootstrap-admin.name:UCN Super Admin}") String bootstrapName
    ) {
        this.jdbc = jdbc;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.bootstrapEmail = bootstrapEmail != null ? bootstrapEmail.trim().toLowerCase() : "";
        this.bootstrapPassword = bootstrapPassword != null ? bootstrapPassword : "";
        this.bootstrapName = bootstrapName != null && !bootstrapName.isBlank() ? bootstrapName.trim() : "UCN Super Admin";
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (bootstrapEmail.isBlank() || bootstrapPassword.isBlank()) {
            return;
        }
        if (bootstrapPassword.length() < 8) {
            log.warn("BOOTSTRAP_ADMIN_PASSWORD is shorter than 8 characters; skipping Super Admin bootstrap.");
            return;
        }

        Integer existingSupers = jdbc.sql("""
                SELECT COUNT(1) FROM role_assignments ra
                JOIN roles r ON r.id = ra.role_id
                WHERE r.code = 'SUPER_ADMIN' AND ra.revoked_at IS NULL
                """)
                .query(Integer.class)
                .single();
        if (existingSupers != null && existingSupers > 0) {
            log.info("Active SUPER_ADMIN already exists ({}); bootstrap skipped.", existingSupers);
            return;
        }

        UUID superRoleId = jdbc.sql("SELECT id FROM roles WHERE code = 'SUPER_ADMIN'")
                .query(UUID.class)
                .optional()
                .orElse(null);
        if (superRoleId == null) {
            log.warn("SUPER_ADMIN role not found; skipping bootstrap.");
            return;
        }

        User admin = userRepository.findByNormalizedEmail(bootstrapEmail)
                .orElseGet(() -> userRepository.saveAndFlush(new User(bootstrapEmail, passwordEncoder.encode(bootstrapPassword))));

        jdbc.sql("UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()), status = 'ACTIVE', updated_at = now() WHERE id = :id")
                .param("id", admin.getId())
                .update();

        int updatedProfile = jdbc.sql("""
                UPDATE student_profiles
                SET verification_status = 'VERIFIED', updated_at = now()
                WHERE user_id = :u
                """)
                .param("u", admin.getId())
                .update();
        if (updatedProfile == 0) {
            jdbc.sql("""
                    INSERT INTO student_profiles (user_id, university_id, student_number, display_name, verification_status)
                    VALUES (:u, :univId, :num, :name, 'VERIFIED')
                    ON CONFLICT (user_id) DO NOTHING
                    """)
                    .param("u", admin.getId())
                    .param("univId", DEFAULT_SEU_ID)
                    .param("num", "SEU-SUPER-001")
                    .param("name", bootstrapName)
                    .update();
        }

        jdbc.sql("""
                INSERT INTO role_assignments (user_id, role_id, university_id, granted_by)
                VALUES (:u, :r, :univId, :u)
                ON CONFLICT DO NOTHING
                """)
                .param("u", admin.getId())
                .param("r", superRoleId)
                .param("univId", DEFAULT_SEU_ID)
                .update();

        log.info("Initial SUPER_ADMIN account ensured for bootstrap email (password not logged).");
    }
}
