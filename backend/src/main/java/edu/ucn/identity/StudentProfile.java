package edu.ucn.identity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "student_profiles")
public class StudentProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "university_id", nullable = false)
    private UUID universityId;

    @Column(name = "student_number", length = 64)
    private String studentNumber;

    @Column(name = "display_name", nullable = false, length = 120)
    private String displayName;

    @Column(name = "department_name", length = 120)
    private String departmentName;

    @Column(name = "batch_label", length = 40)
    private String batchLabel;

    @Column(name = "home_geo_id")
    private UUID homeGeoId;

    @Column(length = 32)
    private String phone;

    @Column(name = "verification_status", nullable = false, length = 24)
    private String verificationStatus = "UNDER_REVIEW";

    @Column(name = "verification_reason", length = 500)
    private String verificationReason;

    @Column(name = "verified_by")
    private UUID verifiedBy;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Version
    private Long version;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected StudentProfile() {}

    public StudentProfile(UUID userId, UUID universityId, String studentNumber, String displayName) {
        this.userId = userId;
        this.universityId = universityId;
        this.studentNumber = studentNumber;
        this.displayName = displayName;
        this.verificationStatus = "UNDER_REVIEW";
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public static StudentProfile createWithPhone(UUID userId, UUID universityId, String phone, String displayName) {
        StudentProfile profile = new StudentProfile(userId, universityId, null, displayName);
        profile.phone = phone;
        return profile;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public UUID getUniversityId() { return universityId; }
    public String getStudentNumber() { return studentNumber; }
    public String getDisplayName() { return displayName; }
    public String getDepartmentName() { return departmentName; }
    public String getBatchLabel() { return batchLabel; }
    public UUID getHomeGeoId() { return homeGeoId; }
    public String getPhone() { return phone; }
    public String getVerificationStatus() { return verificationStatus; }
    public String getVerificationReason() { return verificationReason; }
    public UUID getVerifiedBy() { return verifiedBy; }
    public Instant getVerifiedAt() { return verifiedAt; }
    public Long getVersion() { return version; }

    public boolean isVerified() {
        return "VERIFIED".equals(this.verificationStatus);
    }

    /** Self-editable fields only — email and studentNumber are NEVER changed here. */
    public void updateSelf(String displayName, String departmentName, String batchLabel, String phone, UUID homeGeoId) {
        if (displayName != null && !displayName.isBlank()) this.displayName = displayName.trim();
        if (departmentName != null) this.departmentName = departmentName.trim();
        if (batchLabel != null) this.batchLabel = batchLabel.trim();
        if (phone != null) this.phone = phone.trim();
        if (homeGeoId != null) this.homeGeoId = homeGeoId;
        this.updatedAt = Instant.now();
    }

    /** Admin/Super-Admin editable fields (includes studentNumber). */
    public void updateByAdmin(
            String displayName,
            String studentNumber,
            String departmentName,
            String batchLabel,
            String phone,
            UUID homeGeoId
    ) {
        updateSelf(displayName, departmentName, batchLabel, phone, homeGeoId);
        if (studentNumber != null && !studentNumber.isBlank()) this.studentNumber = studentNumber.trim();
    }

    public void approveVerification(UUID actorId, String reason) {
        this.verificationStatus = "VERIFIED";
        this.verificationReason = reason;
        this.verifiedBy = actorId;
        this.verifiedAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public void rejectVerification(UUID actorId, String reason) {
        this.verificationStatus = "REJECTED";
        this.verificationReason = reason;
        this.verifiedBy = actorId;
        this.verifiedAt = Instant.now();
        this.updatedAt = Instant.now();
    }
}
