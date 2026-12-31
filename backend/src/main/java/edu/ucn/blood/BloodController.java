package edu.ucn.blood;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.db.PgTime;
import edu.ucn.platform.error.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Blood Coordination module (opt-in donors + coordinator-verified requests).
 * IMPORTANT: Never exposes private donor phone numbers publicly and makes NO medical eligibility claims.
 */
@RestController
@RequestMapping("/api/v1")
public class BloodController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record DonorProfileRequest(@NotBlank String bloodGroup, UUID geoAreaId, LocalDate lastDonationDate, boolean available) {}
    public record CreateBloodRequest(UUID associationId, @NotBlank String bloodGroup, @NotBlank @Size(max = 200) String hospital, String coarseLocation, @NotNull Instant neededAt) {}
    public record RespondRequest(@NotBlank String status) {}
    public record BloodRequestDto(
            UUID id,
            UUID associationId,
            String associationName,
            UUID requesterId,
            String bloodGroup,
            String hospital,
            String coarseLocation,
            Instant neededAt,
            String status,
            int responseCount
    ) {}
    public record DonorContactDto(
            UUID donorUserId,
            String fullName,
            String email,
            String phone,
            String status,
            Instant respondedAt
    ) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public BloodController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @PutMapping("/me/blood-donor-profile")
    @Transactional
    public ResponseEntity<Void> upsertDonor(@Valid @RequestBody DonorProfileRequest req, Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        jdbc.sql("""
                INSERT INTO blood_donor_profiles (user_id, blood_group, geo_area_id, last_donation_date, available, consent_at, updated_at)
                VALUES (:userId, :bg, :geoId, :lastDate, :available, now(), now())
                ON CONFLICT (user_id) DO UPDATE
                SET blood_group = EXCLUDED.blood_group, geo_area_id = EXCLUDED.geo_area_id,
                    last_donation_date = EXCLUDED.last_donation_date, available = EXCLUDED.available, updated_at = now()
                """)
                .param("userId", userId)
                .param("bg", req.bloodGroup().trim().toUpperCase())
                .param("geoId", req.geoAreaId())
                .param("lastDate", req.lastDonationDate())
                .param("available", req.available())
                .update();
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/me/blood-donor-profile")
    @Transactional
    public ResponseEntity<Void> withdrawDonor(Authentication auth) {
        jdbc.sql("DELETE FROM blood_donor_profiles WHERE user_id = :userId")
                .param("userId", UUID.fromString(auth.getName())).update();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/public/urgent-blood-calls")
    public List<BloodRequestDto> publicVerifiedCalls() {
        return fetchActiveBloodCalls();
    }

    /**
     * Cross-association university-wide feed for verified students.
     * Example: A Rajshahi blood request is visible to Dhaka & all other division members
     * so ANY eligible donor can contribute safely via coordinator routing (no raw phones exposed).
     */
    @GetMapping("/blood-requests/active")
    public List<BloodRequestDto> activeCrossAssociationCalls() {
        return fetchActiveBloodCalls();
    }

    private List<BloodRequestDto> fetchActiveBloodCalls() {
        return jdbc.sql("""
                SELECT br.id,
                       br.association_id,
                       COALESCE(a.name, 'Central Community') AS association_name,
                       br.requester_id,
                       br.blood_group,
                       br.hospital,
                       br.coarse_location,
                       br.needed_at,
                       br.status,
                       (SELECT COUNT(1) FROM blood_request_responses r
                         WHERE r.blood_request_id = br.id AND r.status = 'ACCEPTED') AS response_count
                FROM blood_requests br
                LEFT JOIN associations a ON a.id = br.association_id
                WHERE br.status IN ('VERIFIED', 'MATCHING')
                ORDER BY br.needed_at ASC
                LIMIT 30
                """)
                .query((rs, row) -> new BloodRequestDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("association_name"),
                        rs.getObject("requester_id", UUID.class),
                        rs.getString("blood_group"),
                        rs.getString("hospital"),
                        rs.getString("coarse_location"),
                        PgTime.readInstant(rs, "needed_at"),
                        rs.getString("status"),
                        rs.getInt("response_count")
                ))
                .list();
    }

    @PostMapping("/blood-requests")
    @Transactional
    public ResponseEntity<BloodRequestDto> submit(@Valid @RequestBody CreateBloodRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        String bg = req.bloodGroup().trim().toUpperCase();
        UUID id = jdbc.sql("""
                INSERT INTO blood_requests (university_id, association_id, requester_id, blood_group, hospital, coarse_location, needed_at)
                VALUES (:univId, :assocId, :reqId, :bg, :hospital, :location, :neededAt)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", req.associationId())
                .param("reqId", actorId)
                .param("bg", bg)
                .param("hospital", req.hospital().trim())
                .param("location", req.coarseLocation())
                .param("neededAt", PgTime.toUtc(req.neededAt()))
                .query(UUID.class)
                .single();
        auditLogger.log(actorId, DEFAULT_SEU_ID, req.associationId(), "BLOOD_REQUEST_SUBMITTED", "BLOOD_REQUEST", id, bg);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                new BloodRequestDto(id, req.associationId(), "Pending association", actorId, bg, req.hospital().trim(), req.coarseLocation(), req.neededAt(), "SUBMITTED", 0)
        );
    }

    @PostMapping("/blood-requests/{id}/verify")
    @Transactional
    public ResponseEntity<Void> verify(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        UUID assocId = jdbc.sql("SELECT association_id FROM blood_requests WHERE id = :id")
                .param("id", id)
                .query((rs, row) -> rs.getObject("association_id", UUID.class))
                .optional()
                .orElseThrow(() -> ApiException.notFound("BLOOD_REQUEST_NOT_FOUND", "Blood request not found."));
        scopeAuth.requirePermission(actorId, "BLOOD_MANAGE", assocId);
        jdbc.sql("UPDATE blood_requests SET status = 'VERIFIED', verified_by = :actorId, updated_at = now() WHERE id = :id")
                .param("actorId", actorId).param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, assocId, "BLOOD_REQUEST_VERIFIED", "BLOOD_REQUEST", id, null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/blood-requests/{id}/respond")
    @Transactional
    public ResponseEntity<Void> respond(@PathVariable UUID id, @Valid @RequestBody RespondRequest req, Authentication auth) {
        UUID donorId = UUID.fromString(auth.getName());
        String status = req.status().trim().toUpperCase();
        if (!status.equals("ACCEPTED") && !status.equals("DECLINED") && !status.equals("WITHDRAWN")) {
            throw ApiException.badRequest("INVALID_STATUS", "Status must be ACCEPTED, DECLINED, or WITHDRAWN.");
        }
        jdbc.sql("""
                INSERT INTO blood_request_responses (blood_request_id, donor_user_id, status, responded_at)
                VALUES (:reqId, :donorId, :status, now())
                ON CONFLICT (blood_request_id, donor_user_id) DO UPDATE
                SET status = EXCLUDED.status, responded_at = now()
                """)
                .param("reqId", id).param("donorId", donorId).param("status", status).update();

        // Notify the requester privately when a verified donor consents to share contact info
        if (status.equals("ACCEPTED")) {
            jdbc.sql("SELECT requester_id, blood_group, hospital FROM blood_requests WHERE id = :id")
                    .param("id", id)
                    .query((rs, row) -> new Object[]{
                            rs.getObject("requester_id", UUID.class),
                            rs.getString("blood_group"),
                            rs.getString("hospital")
                    })
                    .optional()
                    .ifPresent(info -> {
                        UUID requesterId = (UUID) info[0];
                        if (!requesterId.equals(donorId)) {
                            String bg = (String) info[1];
                            String hospital = (String) info[2];
                            jdbc.sql("""
                                    INSERT INTO notifications (recipient_id, type, title, safe_body, target_url)
                                    VALUES (:recipientId, 'BLOOD_DONOR_MATCH', :title, :body, '/dashboard.html#support')
                                    """)
                                    .param("recipientId", requesterId)
                                    .param("title", "Donor responded for " + bg)
                                    .param("body", "A donor agreed to share their name, email & phone for " + hospital + ". Open Blood Calls to contact them.")
                                    .update();
                        }
                    });
        }
        return ResponseEntity.noContent().build();
    }

    /**
     * Private donor contact directory — STRICTLY limited to the blood request's owner (requester)
     * or an authorized Blood Coordinator / Admin with BLOOD_MANAGE permission.
     * Unrelated users receive 403 Forbidden (phone & email are NEVER exposed publicly).
     */
    @GetMapping("/blood-requests/{id}/responses")
    public List<DonorContactDto> listDonorResponses(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        var row = jdbc.sql("SELECT requester_id, association_id FROM blood_requests WHERE id = :id")
                .param("id", id)
                .query((rs, r) -> new UUID[]{rs.getObject("requester_id", UUID.class), rs.getObject("association_id", UUID.class)})
                .optional()
                .orElseThrow(() -> ApiException.notFound("BLOOD_REQUEST_NOT_FOUND", "Blood request not found."));

        boolean isRequester = actorId.equals(row[0]);
        if (!isRequester) {
            scopeAuth.requirePermission(actorId, "BLOOD_MANAGE", row[1]);
        }

        return jdbc.sql("""
                SELECT r.donor_user_id,
                       COALESCE(sp.display_name, u.email) AS full_name,
                       u.email,
                       COALESCE(sp.phone, '') AS phone,
                       r.status,
                       r.responded_at
                FROM blood_request_responses r
                JOIN users u ON u.id = r.donor_user_id
                LEFT JOIN student_profiles sp ON sp.user_id = r.donor_user_id
                WHERE r.blood_request_id = :reqId AND r.status = 'ACCEPTED'
                ORDER BY r.responded_at DESC
                """)
                .param("reqId", id)
                .query((rs, r) -> new DonorContactDto(
                        rs.getObject("donor_user_id", UUID.class),
                        rs.getString("full_name"),
                        rs.getString("email"),
                        rs.getString("phone"),
                        rs.getString("status"),
                        PgTime.readInstant(rs, "responded_at")
                ))
                .list();
    }
}
