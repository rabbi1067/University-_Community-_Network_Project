package edu.ucn.association;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "associations")
public class Association {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "university_id", nullable = false)
    private UUID universityId;

    @Column(name = "geo_area_id", nullable = false)
    private UUID geoAreaId;

    @Column(nullable = false, length = 80)
    private String slug;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(nullable = false, length = 24)
    private String level;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private AssociationStatus status;

    @Column(length = 1000)
    private String description;

    @Column(length = 1000)
    private String mission;

    @Column(name = "official_contact", length = 255)
    private String officialContact;

    @Column(name = "membership_open", nullable = false)
    private boolean membershipOpen = true;

    @Version
    private Long version;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Association() {}

    public UUID getId() { return id; }
    public UUID getUniversityId() { return universityId; }
    public UUID getGeoAreaId() { return geoAreaId; }
    public String getSlug() { return slug; }
    public String getName() { return name; }
    public String getLevel() { return level; }
    public AssociationStatus getStatus() { return status; }
    public String getDescription() { return description; }
    public String getMission() { return mission; }
    public String getOfficialContact() { return officialContact; }
    public boolean isMembershipOpen() { return membershipOpen; }
    public Long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public boolean isActive() {
        return this.status == AssociationStatus.ACTIVE;
    }

    public boolean isJoinable() {
        return isActive() && this.membershipOpen;
    }
}
