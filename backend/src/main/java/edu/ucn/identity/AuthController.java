package edu.ucn.identity;

import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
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
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Hardened session-based authentication endpoints.
 *   - Uses opaque server-side sessions (HttpOnly cookie; Redis in prod), never localStorage tokens.
 *   - Newly registered accounts start with verification_status = UNDER_REVIEW (admin must approve before member access).
 *   - Generic 401 Unauthorized on invalid login to prevent user enumeration.
 *   - Session rotation on login to prevent session fixation.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final UUID STUDENT_ROLE_ID = UUID.fromString("00000000-0000-0000-0003-000000000001");

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcScopeAuthorization scopeAuth;
    private final JdbcClient jdbc;
    private final AuditLogger auditLogger;
    private final String googleClientId;

    public AuthController(
            UserRepository userRepository,
            StudentProfileRepository profileRepository,
            PasswordEncoder passwordEncoder,
            JdbcScopeAuthorization scopeAuth,
            JdbcClient jdbc,
            AuditLogger auditLogger,
            @Value("${ucn.oauth.google-client-id:}") String googleClientId
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.passwordEncoder = passwordEncoder;
        this.scopeAuth = scopeAuth;
        this.jdbc = jdbc;
        this.auditLogger = auditLogger;
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
    }

    public record RegisterRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotBlank @Size(max = 120) String displayName,
            @NotBlank @Size(min = 11, max = 20) String phone,
            @Size(max = 80) String divisionSlug,
            @Size(max = 80) String district,
            @Size(max = 80) String upazila
    ) {}

    public record LoginRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(max = 72) String password
    ) {}

    public record GoogleLoginRequest(
            @NotBlank @Size(max = 4096) String idToken
    ) {}

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("token", token.getToken(), "headerName", token.getHeaderName());
    }

    @PostMapping("/register")
    @Transactional
    public ResponseEntity<Map<String, Object>> register(@Valid @RequestBody RegisterRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        String normalizedPhone = normalizeBdPhone(req.phone());

        if (userRepository.existsByNormalizedEmail(normalizedEmail)) {
            throw ApiException.conflict("EMAIL_EXISTS", "An account with this email already exists.");
        }
        if (profileRepository.existsByPhone(normalizedPhone)) {
            throw ApiException.conflict("PHONE_EXISTS", "An account with this phone number already exists.");
        }

        User user = userRepository.saveAndFlush(new User(normalizedEmail, passwordEncoder.encode(req.password())));

        // Starts as UNDER_REVIEW — admin must approve before member access is granted
        profileRepository.saveAndFlush(StudentProfile.createWithPhone(user.getId(), DEFAULT_SEU_ID, normalizedPhone, req.displayName().trim()));

        jdbc.sql("""
                INSERT INTO role_assignments (user_id, role_id, university_id)
                VALUES (:userId, :roleId, :univId)
                """)
                .param("userId", user.getId())
                .param("roleId", STUDENT_ROLE_ID)
                .param("univId", DEFAULT_SEU_ID)
                .update();

        String cleanDistrict = req.district() == null || req.district().isBlank() ? null : req.district().trim();
        String cleanUpazila = req.upazila() == null || req.upazila().isBlank() ? null : req.upazila().trim();
        if (cleanDistrict != null || cleanUpazila != null) {
            jdbc.sql("""
                    UPDATE student_profiles
                    SET home_district = :district, home_upazila = :upazila
                    WHERE user_id = :userId
                    """)
                    .param("district", cleanDistrict)
                    .param("upazila", cleanUpazila)
                    .param("userId", user.getId())
                    .update();
        }

        UUID routedAssocId = null;
        String routedAssocName = null;
        if (req.divisionSlug() != null && !req.divisionSlug().isBlank()) {
            var assocOpt = jdbc.sql("""
                    SELECT id, name FROM associations
                    WHERE university_id = :univId AND lower(slug) = :slug
                    """)
                    .param("univId", DEFAULT_SEU_ID)
                    .param("slug", req.divisionSlug().trim().toLowerCase())
                    .query((rs, r) -> new Object[]{rs.getObject("id", UUID.class), rs.getString("name")})
                    .optional();

            if (assocOpt.isPresent()) {
                routedAssocId = (UUID) assocOpt.get()[0];
                routedAssocName = (String) assocOpt.get()[1];
                String locLabel = cleanDistrict != null
                        ? (cleanUpazila != null ? cleanDistrict + " · " + cleanUpazila : cleanDistrict)
                        : "registration";
                jdbc.sql("""
                        INSERT INTO memberships (university_id, association_id, user_id, status, is_primary, home_district, home_upazila, reason)
                        VALUES (:univId, :assocId, :userId, 'PENDING', TRUE, :district, :upazila, :reason)
                        """)
                        .param("univId", DEFAULT_SEU_ID)
                        .param("assocId", routedAssocId)
                        .param("userId", user.getId())
                        .param("district", cleanDistrict)
                        .param("upazila", cleanUpazila)
                        .param("reason", "Registered from " + locLabel + " — routed to " + routedAssocName + " admin")
                        .update();
            }
        }

        String message = routedAssocName != null
                ? "Account created! Join request sent exclusively to " + routedAssocName + " Admin for verification."
                : "Registration submitted. An administrator must approve your account before member access.";

        auditLogger.logWithDiff(
                user.getId(), DEFAULT_SEU_ID, routedAssocId,
                "USER_REGISTERED", "USER", user.getId(),
                req.displayName().trim(),
                routedAssocName != null ? "Registered and routed to " + routedAssocName : "Student registration submitted",
                null,
                "{\"email\":\"" + safeJson(normalizedEmail) + "\",\"phone\":\"" + safeJson(normalizedPhone) + "\",\"division\":\"" + safeJson(routedAssocName != null ? routedAssocName : "") + "\"}"
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "userId", user.getId(),
                "email", user.getNormalizedEmail(),
                "phone", normalizedPhone,
                "associationId", routedAssocId != null ? routedAssocId.toString() : "",
                "associationName", routedAssocName != null ? routedAssocName : "",
                "verificationStatus", "UNDER_REVIEW",
                "message", message
        ));
    }

    /** Normalizes Bangladesh mobile numbers (+8801XXXXXXXXX / 8801XXXXXXXXX / 01XXXXXXXXX -> 01XXXXXXXXX). */
    static String normalizeBdPhone(String raw) {
        if (raw == null) {
            throw ApiException.badRequest("INVALID_PHONE", "Enter a valid Bangladesh phone number (01XXXXXXXXX).");
        }
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.startsWith("880") && digits.length() == 13) {
            digits = digits.substring(2);
        }
        if (!digits.matches("^01[3-9][0-9]{8}$")) {
            throw ApiException.badRequest("INVALID_PHONE", "Enter a valid Bangladesh phone number (01XXXXXXXXX).");
        }
        return digits;
    }

    @PostMapping("/login")
    @Transactional
    public Map<String, Object> login(@Valid @RequestBody LoginRequest req, HttpServletRequest httpRequest) {
        String normalizedEmail = req.email().trim().toLowerCase();
        Optional<User> optionalUser = userRepository.findByNormalizedEmail(normalizedEmail);

        if (optionalUser.isEmpty()) {
            throw ApiException.unauthorized("INVALID_CREDENTIALS", "Invalid email or password.");
        }

        User user = optionalUser.get();
        boolean passwordOk = passwordEncoder.matches(req.password(), user.getPasswordHash());
        if (!passwordOk || !user.isActive()) {
            // Generic 401 prevents leaking whether the email exists or is suspended
            throw ApiException.unauthorized("INVALID_CREDENTIALS", "Invalid email or password.");
        }

        user.markLogin();
        userRepository.save(user);

        // Rotate session on login to prevent session fixation attacks
        HttpSession oldSession = httpRequest.getSession(false);
        if (oldSession != null) {
            oldSession.invalidate();
        }

        Set<String> roles = scopeAuth.findRoles(user.getId());
        List<SimpleGrantedAuthority> authorities = roles.stream()
                .map(r -> new SimpleGrantedAuthority("ROLE_" + r))
                .toList();

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
                new UsernamePasswordAuthenticationToken(user.getId().toString(), null, authorities)
        );
        SecurityContextHolder.setContext(context);

        HttpSession newSession = httpRequest.getSession(true);
        newSession.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);

        String verificationStatus = profileRepository.findByUserId(user.getId())
                .map(StudentProfile::getVerificationStatus)
                .orElse("UNDER_REVIEW");

        String primaryRole = roles.stream().findFirst().orElse("STUDENT");
        auditLogger.logWithDiff(
                user.getId(), DEFAULT_SEU_ID, null,
                "LOGIN_SUCCESS", "AUTH", user.getId(),
                user.getNormalizedEmail(),
                "Signed in with role " + primaryRole,
                null,
                "{\"email\":\"" + safeJson(user.getNormalizedEmail()) + "\",\"role\":\"" + safeJson(primaryRole) + "\",\"method\":\"PASSWORD\"}"
        );

        return Map.of(
                "userId", user.getId(),
                "email", user.getNormalizedEmail(),
                "verificationStatus", verificationStatus,
                "roles", roles
        );
    }

    /**
     * Direct Google Sign-In endpoint (server-verified ID token ONLY — never trusts client email/role).
     * New Google accounts start without phone, division, blood group, or address,
     * triggering the mandatory 7-day profile completion gate in GET /api/v1/me.
     */
    @PostMapping("/google")
    @Transactional
    public Map<String, Object> loginWithGoogle(@Valid @RequestBody GoogleLoginRequest req, HttpServletRequest httpRequest) {
        if (googleClientId.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "OAUTH_NOT_CONFIGURED",
                    "Google Sign-In is not configured yet on this server.");
        }
        String verifiedEmail;
        String verifiedName;
        try {
            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
            String url = "https://oauth2.googleapis.com/tokeninfo?id_token="
                    + URLEncoder.encode(req.idToken().trim(), StandardCharsets.UTF_8);
            HttpRequest gReq = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(5))
                    .GET()
                    .build();
            HttpResponse<String> gRes = client.send(gReq, HttpResponse.BodyHandlers.ofString());
            if (gRes.statusCode() != 200) {
                throw ApiException.unauthorized("INVALID_GOOGLE_TOKEN", "Google token verification failed.");
            }
            String body = gRes.body();
            String aud = extractJsonField(body, "aud");
            String emailVerified = extractJsonField(body, "email_verified");
            verifiedEmail = extractJsonField(body, "email");
            verifiedName = extractJsonField(body, "name");
            if (!googleClientId.equals(aud) || !"true".equalsIgnoreCase(emailVerified) || verifiedEmail == null || verifiedEmail.isBlank()) {
                throw ApiException.unauthorized("INVALID_GOOGLE_TOKEN", "Google account verification failed.");
            }
            verifiedEmail = verifiedEmail.trim().toLowerCase();
            if (verifiedName == null || verifiedName.isBlank()) {
                verifiedName = verifiedEmail.substring(0, verifiedEmail.indexOf('@'));
            }
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw ApiException.unauthorized("GOOGLE_VERIFY_ERROR", "Could not verify Google sign-in right now.");
        }

        Optional<User> existing = userRepository.findByNormalizedEmail(verifiedEmail);
        User user;
        if (existing.isPresent()) {
            user = existing.get();
            if (!user.isActive()) {
                throw ApiException.unauthorized("ACCOUNT_INACTIVE", "This account is suspended or deactivated.");
            }
        } else {
            // Random unusable local password hash — Google users cannot password-login unless reset
            user = userRepository.saveAndFlush(new User(verifiedEmail, passwordEncoder.encode(UUID.randomUUID() + "!G")));
            String placeholderNum = "G-" + user.getId().toString().substring(0, 8).toUpperCase();
            jdbc.sql("""
                    INSERT INTO student_profiles (user_id, university_id, student_number, display_name, verification_status)
                    VALUES (:u, :univId, :num, :name, 'UNDER_REVIEW')
                    """)
                    .param("u", user.getId())
                    .param("univId", DEFAULT_SEU_ID)
                    .param("num", placeholderNum)
                    .param("name", verifiedName.trim())
                    .update();
            jdbc.sql("""
                    INSERT INTO role_assignments (user_id, role_id, university_id)
                    VALUES (:userId, :roleId, :univId)
                    """)
                    .param("userId", user.getId())
                    .param("roleId", STUDENT_ROLE_ID)
                    .param("univId", DEFAULT_SEU_ID)
                    .update();
            jdbc.sql("UPDATE users SET email_verified_at = now(), updated_at = now() WHERE id = :id")
                    .param("id", user.getId())
                    .update();
        }

        user.markLogin();
        userRepository.save(user);

        HttpSession oldSession = httpRequest.getSession(false);
        if (oldSession != null) oldSession.invalidate();

        Set<String> roles = scopeAuth.findRoles(user.getId());
        List<SimpleGrantedAuthority> authorities = roles.stream()
                .map(r -> new SimpleGrantedAuthority("ROLE_" + r))
                .toList();
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken(user.getId().toString(), null, authorities));
        SecurityContextHolder.setContext(context);
        HttpSession newSession = httpRequest.getSession(true);
        newSession.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);

        String verificationStatus = profileRepository.findByUserId(user.getId())
                .map(StudentProfile::getVerificationStatus)
                .orElse("UNDER_REVIEW");

        auditLogger.logWithDiff(
                user.getId(), DEFAULT_SEU_ID, null,
                "LOGIN_GOOGLE_SUCCESS", "AUTH", user.getId(),
                user.getNormalizedEmail(),
                "Signed in via Google OAuth",
                null,
                "{\"email\":\"" + safeJson(user.getNormalizedEmail()) + "\",\"method\":\"GOOGLE_OAUTH\"}"
        );

        return Map.of(
                "userId", user.getId(),
                "email", user.getNormalizedEmail(),
                "verificationStatus", verificationStatus,
                "roles", roles,
                "authProvider", "GOOGLE"
        );
    }

    private String extractJsonField(String json, String field) {
        if (json == null || field == null) return null;
        String needle = "\"" + field + "\"";
        int idx = json.indexOf(needle);
        if (idx < 0) return null;
        int colon = json.indexOf(':', idx + needle.length());
        if (colon < 0) return null;
        int start = colon + 1;
        while (start < json.length() && Character.isWhitespace(json.charAt(start))) start++;
        if (start >= json.length()) return null;
        if (json.charAt(start) == '"') {
            int end = json.indexOf('"', start + 1);
            return end > start ? json.substring(start + 1, end) : null;
        }
        int end = start;
        while (end < json.length() && json.charAt(end) != ',' && json.charAt(end) != '}' && !Character.isWhitespace(json.charAt(end))) {
            end++;
        }
        return json.substring(start, end);
    }

    private String safeJson(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ").replace("\r", " ");
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest httpRequest, org.springframework.security.core.Authentication auth) {
        if (auth != null && auth.getName() != null) {
            try {
                UUID uid = UUID.fromString(auth.getName());
                auditLogger.logWithDiff(uid, DEFAULT_SEU_ID, null, "LOGOUT", "AUTH", uid, "Session", "User signed out", "{\"session\":\"active\"}", "{\"session\":\"revoked\"}");
            } catch (Exception ignored) {}
        }
        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
        return ResponseEntity.noContent().build();
    }
}
