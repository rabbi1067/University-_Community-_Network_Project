package edu.ucn.identity;

import edu.ucn.platform.db.PgTime;
import edu.ucn.platform.error.ApiException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

/**
 * Manages single-use, expiring auth tokens for EMAIL_VERIFY and PASSWORD_RESET.
 * Security rules:
 *   - Uses SecureRandom (32 bytes = 256-bit entropy).
 *   - Stores ONLY SHA-256 hash in PostgreSQL (never raw token).
 *   - Revokes previous unused tokens for the same user & purpose before issuing a new one.
 *   - Atomic consume check (unconsumed AND unexpired).
 */
@Service
public class AuthTokenService {

    public static final String PURPOSE_EMAIL_VERIFY = "EMAIL_VERIFY";
    public static final String PURPOSE_PASSWORD_RESET = "PASSWORD_RESET";

    private static final SecureRandom RANDOM = new SecureRandom();

    private final JdbcClient jdbc;

    public AuthTokenService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional
    public String issueToken(UUID userId, String purpose, Duration ttl) {
        // Invalidate any previous unused tokens for the same user + purpose
        jdbc.sql("""
                UPDATE auth_tokens
                SET consumed_at = now()
                WHERE user_id = :userId AND purpose = :purpose AND consumed_at IS NULL
                """)
                .param("userId", userId)
                .param("purpose", purpose)
                .update();

        String rawToken = generateRawToken();
        String tokenHash = sha256Hex(rawToken);
        Instant expiresAt = Instant.now().plus(ttl);

        jdbc.sql("""
                INSERT INTO auth_tokens (user_id, purpose, token_hash, expires_at)
                VALUES (:userId, :purpose, :tokenHash, :expiresAt)
                """)
                .param("userId", userId)
                .param("purpose", purpose)
                .param("tokenHash", tokenHash)
                .param("expiresAt", PgTime.toUtc(expiresAt))
                .update();

        return rawToken;
    }

    @Transactional
    public UUID consumeToken(String rawToken, String expectedPurpose) {
        if (rawToken == null || rawToken.isBlank()) {
            throw ApiException.badRequest("INVALID_TOKEN", "Token is invalid or has expired.");
        }
        String tokenHash = sha256Hex(rawToken.trim());

        UUID userId = jdbc.sql("""
                UPDATE auth_tokens
                SET consumed_at = now()
                WHERE token_hash = :hash
                  AND purpose = :purpose
                  AND consumed_at IS NULL
                  AND expires_at > now()
                RETURNING user_id
                """)
                .param("hash", tokenHash)
                .param("purpose", expectedPurpose)
                .query(UUID.class)
                .optional()
                .orElseThrow(() -> ApiException.badRequest("INVALID_TOKEN", "Token is invalid or has expired."));

        return userId;
    }

    static String generateRawToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String sha256Hex(String raw) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
        }
    }
}
