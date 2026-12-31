package edu.ucn.housing;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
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
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * F35 — Mess & Hostel Finder (non-negative rent validation, moderation, consent-gated contacts).
 */
@RestController
@RequestMapping("/api/v1")
public class HousingController {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record HousingDto(
            UUID id, String areaName, String houseNo, String roadNo, String floor,
            String housingType, String title, BigDecimal rentBdt, BigDecimal depositBdt,
            int seatsAvailable, String gender, String amenities, String details,
            String imagesJson, UUID associationId, String associationName,
            UUID ownerId, String ownerName, String ownerPhone, String ownerWhatsapp, String ownerEmail,
            LocalDate availableFrom, String status
    ) {}
    public record CreateHousingRequest(
            @NotBlank @Size(max = 160) String areaName, @Size(max = 80) String houseNo,
            @Size(max = 80) String roadNo, @Size(max = 80) String floor,
            @NotBlank String housingType, @NotBlank @Size(max = 180) String title,
            @NotNull BigDecimal rentBdt, BigDecimal depositBdt, Integer seatsAvailable,
            String gender, LocalDate availableFrom, String amenities, String details,
            String imagesJson, UUID associationId, @Size(max = 120) String ownerName,
            @Size(max = 32) String ownerPhone, @Size(max = 32) String ownerWhatsapp, @Size(max = 254) String ownerEmail
    ) {}
    public record ContactRequest(@Size(max = 400) String message) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public HousingController(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @GetMapping("/public/housing")
    public List<HousingDto> listPublic() {
        return jdbc.sql("""
                SELECT h.id, h.area_name, h.house_no, h.road_no, h.floor_label, h.housing_type, h.title,
                       h.rent_bdt, h.deposit_bdt, h.seats_available, h.gender_pref, h.amenities, h.details,
                       h.images_json::text AS images_json, h.association_id, COALESCE(a.name, 'Central (All Divisions)') AS assoc_name,
                       h.owner_id, h.owner_name, h.owner_phone, h.owner_whatsapp, h.owner_email, h.available_from, h.status
                FROM housing_listings h
                LEFT JOIN associations a ON a.id = h.association_id
                WHERE h.status = 'PUBLISHED'
                ORDER BY h.created_at DESC LIMIT 100
                """)
                .query((rs, row) -> new HousingDto(
                        rs.getObject("id", UUID.class), rs.getString("area_name"), rs.getString("house_no"),
                        rs.getString("road_no"), rs.getString("floor_label"), rs.getString("housing_type"),
                        rs.getString("title"), rs.getBigDecimal("rent_bdt"), rs.getBigDecimal("deposit_bdt"),
                        rs.getInt("seats_available"), rs.getString("gender_pref"), rs.getString("amenities"),
                        rs.getString("details"), rs.getString("images_json"), rs.getObject("association_id", UUID.class),
                        rs.getString("assoc_name"), rs.getObject("owner_id", UUID.class), rs.getString("owner_name"),
                        rs.getString("owner_phone"), rs.getString("owner_whatsapp"), rs.getString("owner_email"),
                        rs.getObject("available_from", LocalDate.class), rs.getString("status")
                )).list();
    }

    @PostMapping("/housing")
    @Transactional
    public ResponseEntity<HousingDto> create(@Valid @RequestBody CreateHousingRequest req, Authentication auth) {
        if (req.rentBdt().compareTo(BigDecimal.ZERO) < 0) {
            throw ApiException.badRequest("INVALID_RENT", "Rent cannot be negative.");
        }
        UUID ownerId = UUID.fromString(auth.getName());
        String type = req.housingType().trim().toUpperCase();
        String imgs = req.imagesJson() != null && !req.imagesJson().isBlank() ? req.imagesJson() : "[]";
        UUID id = jdbc.sql("""
                INSERT INTO housing_listings (university_id, owner_id, association_id, area_name, house_no, road_no, floor_label,
                    housing_type, title, rent_bdt, deposit_bdt, seats_available, gender_pref, available_from, amenities, details,
                    images_json, owner_name, owner_phone, owner_whatsapp, owner_email)
                VALUES (:univId, :ownerId, :assocId, :area, :house, :road, :floor, :type, :title, :rent, :dep, :seats, :gender,
                    :avail, :amenities, :details, CAST(:imgs AS jsonb), :oName, :oPhone, :oWa, :oEmail)
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID).param("ownerId", ownerId).param("assocId", req.associationId())
                .param("area", req.areaName().trim()).param("house", req.houseNo()).param("road", req.roadNo()).param("floor", req.floor())
                .param("type", type).param("title", req.title().trim()).param("rent", req.rentBdt())
                .param("dep", req.depositBdt() != null ? req.depositBdt() : req.rentBdt())
                .param("seats", req.seatsAvailable() != null ? Math.max(1, req.seatsAvailable()) : 1)
                .param("gender", req.gender() != null ? req.gender().toUpperCase() : "ANY")
                .param("avail", req.availableFrom()).param("amenities", req.amenities()).param("details", req.details())
                .param("imgs", imgs).param("oName", req.ownerName()).param("oPhone", req.ownerPhone())
                .param("oWa", req.ownerWhatsapp()).param("oEmail", req.ownerEmail())
                .query(UUID.class).single();
        auditLogger.log(ownerId, DEFAULT_SEU_ID, req.associationId(), "HOUSING_LISTING_POSTED", "HOUSING", id, req.title());
        return ResponseEntity.status(HttpStatus.CREATED).body(new HousingDto(id, req.areaName().trim(), req.houseNo(), req.roadNo(), req.floor(), type, req.title().trim(), req.rentBdt(), req.depositBdt(), req.seatsAvailable() != null ? req.seatsAvailable() : 1, req.gender(), req.amenities(), req.details(), imgs, req.associationId(), null, ownerId, req.ownerName(), req.ownerPhone(), req.ownerWhatsapp(), req.ownerEmail(), req.availableFrom(), "DRAFT"));
    }

    @PatchMapping("/housing/{id}")
    @Transactional
    public ResponseEntity<Void> update(@PathVariable UUID id, @Valid @RequestBody CreateHousingRequest req, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        requireOwnerOrModerator(id, actorId);
        jdbc.sql("""
                UPDATE housing_listings
                SET area_name = COALESCE(:area, area_name), house_no = COALESCE(:house, house_no), road_no = COALESCE(:road, road_no),
                    floor_label = COALESCE(:floor, floor_label), housing_type = COALESCE(:type, housing_type), title = COALESCE(:title, title),
                    rent_bdt = COALESCE(:rent, rent_bdt), deposit_bdt = COALESCE(:dep, deposit_bdt), seats_available = COALESCE(:seats, seats_available),
                    gender_pref = COALESCE(:gender, gender_pref), amenities = COALESCE(:amenities, amenities), details = COALESCE(:details, details),
                    images_json = COALESCE(CAST(:imgs AS jsonb), images_json), owner_phone = COALESCE(:oPhone, owner_phone),
                    owner_whatsapp = COALESCE(:oWa, owner_whatsapp), owner_email = COALESCE(:oEmail, owner_email), updated_at = now()
                WHERE id = :id
                """)
                .param("area", req.areaName()).param("house", req.houseNo()).param("road", req.roadNo()).param("floor", req.floor())
                .param("type", req.housingType()).param("title", req.title()).param("rent", req.rentBdt()).param("dep", req.depositBdt())
                .param("seats", req.seatsAvailable()).param("gender", req.gender()).param("amenities", req.amenities()).param("details", req.details())
                .param("imgs", req.imagesJson()).param("oPhone", req.ownerPhone()).param("oWa", req.ownerWhatsapp()).param("oEmail", req.ownerEmail())
                .param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "HOUSING_LISTING_UPDATED", "HOUSING", id, req.title());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/housing/{id}")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        requireOwnerOrModerator(id, actorId);
        jdbc.sql("DELETE FROM housing_listings WHERE id = :id").param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "HOUSING_LISTING_DELETED", "HOUSING", id, "Removed by owner/admin");
        return ResponseEntity.noContent().build();
    }

    private void requireOwnerOrModerator(UUID listingId, UUID actorId) {
        UUID ownerId = jdbc.sql("SELECT owner_id FROM housing_listings WHERE id = :id")
                .param("id", listingId).query(UUID.class).optional()
                .orElseThrow(() -> ApiException.notFound("HOUSING_NOT_FOUND", "Housing listing not found."));
        boolean mod = scopeAuth.hasPermission(actorId, "OPPORTUNITY_MODERATE", null)
                || scopeAuth.hasPermission(actorId, "MODERATION_MANAGE", null)
                || scopeAuth.hasPermission(actorId, "ASSOCIATION_MANAGE", null);
        if (!actorId.equals(ownerId) && !mod) {
            throw ApiException.forbidden("HOUSING_FORBIDDEN", "Only the poster or an admin can modify this listing.");
        }
    }

    @PostMapping("/housing/{id}/approve")
    @Transactional
    public ResponseEntity<Void> approve(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        scopeAuth.requirePermission(actorId, "OPPORTUNITY_MODERATE", null);
        jdbc.sql("UPDATE housing_listings SET status = 'PUBLISHED', reviewed_by = :actorId, updated_at = now() WHERE id = :id")
                .param("actorId", actorId).param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "HOUSING_APPROVED", "HOUSING", id, null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/housing/{id}/contact-requests")
    @Transactional
    public ResponseEntity<UUID> requestContact(@PathVariable UUID id, @Valid @RequestBody(required = false) ContactRequest req, Authentication auth) {
        UUID reqId = jdbc.sql("""
                INSERT INTO housing_contact_requests (listing_id, requester_id, message)
                VALUES (:listingId, :requesterId, :msg)
                RETURNING id
                """)
                .param("listingId", id).param("requesterId", UUID.fromString(auth.getName()))
                .param("msg", req != null ? req.message() : null)
                .query(UUID.class).single();
        return ResponseEntity.status(HttpStatus.CREATED).body(reqId);
    }

    @GetMapping("/housing/{id}/contact-requests")
    public List<java.util.Map<String, Object>> listContactRequests(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        requireOwnerOrModerator(id, actorId);
        return jdbc.sql("""
                SELECT hcr.id, hcr.listing_id, hcr.requester_id, COALESCE(sp.display_name, u.normalized_email) AS requester_name,
                       u.normalized_email AS email, sp.phone, hcr.message, hcr.status, hcr.created_at
                FROM housing_contact_requests hcr
                JOIN users u ON u.id = hcr.requester_id
                LEFT JOIN student_profiles sp ON sp.user_id = hcr.requester_id
                WHERE hcr.listing_id = :id
                ORDER BY hcr.created_at DESC
                LIMIT 100
                """)
                .param("id", id)
                .query((rs, r) -> java.util.Map.<String, Object>of(
                        "id", rs.getObject("id", UUID.class),
                        "listingId", rs.getObject("listing_id", UUID.class),
                        "requesterId", rs.getObject("requester_id", UUID.class),
                        "requesterName", String.valueOf(rs.getString("requester_name")),
                        "email", String.valueOf(rs.getString("email")),
                        "phone", rs.getString("phone") != null ? rs.getString("phone") : "",
                        "message", rs.getString("message") != null ? rs.getString("message") : "",
                        "status", rs.getString("status")
                )).list();
    }

    @PostMapping("/housing/{id}/mark-booked")
    @Transactional
    public ResponseEntity<Void> markBooked(@PathVariable UUID id, Authentication auth) {
        UUID actorId = UUID.fromString(auth.getName());
        requireOwnerOrModerator(id, actorId);
        jdbc.sql("UPDATE housing_listings SET status = 'EXPIRED', seats_available = 0, updated_at = now() WHERE id = :id")
                .param("id", id).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "HOUSING_BOOKED", "HOUSING", id, "Marked booked");
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/housing/contact-requests/{requestId}/accept")
    @Transactional
    public ResponseEntity<Void> acceptContact(@PathVariable UUID requestId, Authentication auth) {
        int updated = jdbc.sql("""
                UPDATE housing_contact_requests hcr SET status = 'ACCEPTED'
                FROM housing_listings hl
                WHERE hcr.id = :reqId AND hcr.listing_id = hl.id AND hl.owner_id = :ownerId
                """)
                .param("reqId", requestId).param("ownerId", UUID.fromString(auth.getName())).update();
        if (updated == 0) throw ApiException.forbidden("HOUSING_FORBIDDEN", "Only the listing owner can consent to contact.");
        return ResponseEntity.noContent().build();
    }
}
