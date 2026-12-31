package edu.ucn.identity;

import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import edu.ucn.platform.mail.MailSender;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;

/**
 * Forgot password & Email verification endpoints.
 * Security guarantees:
 *   - Forgot/resend always return generic 202 Accepted (zero account enumeration).
 *   - Tokens are single-use, SHA-256 hashed in DB, and expire quickly (30m reset / 24h verify).
 *   - Password reset invalidates the current session immediately.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class PasswordAndVerificationController {

    private static final Duration RESET_TTL = Duration.ofMinutes(30);
    private static final Duration VERIFY_TTL = Duration.ofHours(24);
    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record EmailOnlyRequest(@NotBlank @Email @Size(max = 254) String email) {}
    public record TokenOnlyRequest(@NotBlank @Size(max = 256) String token) {}
    public record ResetPasswordRequest(
            @NotBlank @Size(max = 256) String token,
            @NotBlank @Size(min = 8, max = 72) String newPassword
    ) {}

    private final UserRepository userRepository;
    private final AuthTokenService tokenService;
    private final MailSender mailSender;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogger auditLogger;
    private final JdbcClient jdbc;
    private final String publicBaseUrl;

    public PasswordAndVerificationController(
            UserRepository userRepository,
            AuthTokenService tokenService,
            MailSender mailSender,
            PasswordEncoder passwordEncoder,
            AuditLogger auditLogger,
            JdbcClient jdbc,
            @Value("${ucn.public-url:http://localhost:5500}") String publicBaseUrl
    ) {
        this.userRepository = userRepository;
        this.tokenService = tokenService;
        this.mailSender = mailSender;
        this.passwordEncoder = passwordEncoder;
        this.auditLogger = auditLogger;
        this.jdbc = jdbc;
        this.publicBaseUrl = publicBaseUrl;
    }

    @PostMapping("/password/forgot")
    @Transactional
    public ResponseEntity<Map<String, String>> forgotPassword(@Valid @RequestBody EmailOnlyRequest req) {
        String normalized = req.email().trim().toLowerCase();
        userRepository.findByNormalizedEmail(normalized)
                .filter(User::isActive)
                .ifPresent(user -> {
                    String rawToken = tokenService.issueToken(user.getId(), AuthTokenService.PURPOSE_PASSWORD_RESET, RESET_TTL);
                    String link = publicBaseUrl + "/login.html?token=" + rawToken + "#reset";
                    mailSender.sendEmail(
                            user.getNormalizedEmail(),
                            "UCN Password Reset Request",
                            "Reset your password using this single-use link (expires in 30 minutes): " + link
                    );
                    auditLogger.log(user.getId(), DEFAULT_SEU_ID, null, "PASSWORD_RESET_REQUESTED", "USER", user.getId(), null);
                });

        return ResponseEntity.status(HttpStatus.ACCEPTED).body(Map.of(
                "message", "If an active account matches that email, password reset instructions have been sent."
        ));
    }

    @PostMapping("/password/reset")
    @Transactional
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest req,
            HttpServletRequest httpRequest
    ) {
        UUID userId = tokenService.consumeToken(req.token(), AuthTokenService.PURPOSE_PASSWORD_RESET);
        User user = userRepository.findById(userId)
                .filter(User::isActive)
                .orElseThrow(() -> ApiException.badRequest("INVALID_TOKEN", "Token is invalid or has expired."));

        user.changePasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);

        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();

        auditLogger.log(user.getId(), DEFAULT_SEU_ID, null, "PASSWORD_RESET_COMPLETED", "USER", user.getId(), null);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully. Please sign in again."));
    }

    @PostMapping("/email/resend")
    @Transactional
    public ResponseEntity<Map<String, String>> resendVerification(@Valid @RequestBody EmailOnlyRequest req) {
        String normalized = req.email().trim().toLowerCase();
        userRepository.findByNormalizedEmail(normalized)
                .filter(u -> u.isActive() && u.getEmailVerifiedAt() == null)
                .ifPresent(user -> {
                    String rawToken = tokenService.issueToken(user.getId(), AuthTokenService.PURPOSE_EMAIL_VERIFY, VERIFY_TTL);
                    String link = publicBaseUrl + "/login.html?verifyToken=" + rawToken + "#login";
                    mailSender.sendEmail(
                            user.getNormalizedEmail(),
                            "Verify your UCN email address",
                            "Verify your email using this single-use link (expires in 24 hours): " + link
                    );
                });

        return ResponseEntity.status(HttpStatus.ACCEPTED).body(Map.of(
                "message", "If your email requires verification, a verification link has been sent."
        ));
    }

    @PostMapping("/email/verify")
    @Transactional
    public ResponseEntity<Map<String, String>> verifyEmail(@Valid @RequestBody TokenOnlyRequest req) {
        UUID userId = tokenService.consumeToken(req.token(), AuthTokenService.PURPOSE_EMAIL_VERIFY);
        jdbc.sql("UPDATE users SET email_verified_at = now(), updated_at = now() WHERE id = :id")
                .param("id", userId)
                .update();
        auditLogger.log(userId, DEFAULT_SEU_ID, null, "EMAIL_VERIFIED", "USER", userId, null);
        return ResponseEntity.ok(Map.of("message", "Email verified successfully."));
    }
}
