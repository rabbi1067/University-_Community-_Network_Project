-- V016: Full backend alignment for Events/Campaigns CRUD, Volunteer Calls visibility,
-- Lost & Found resolved history & contacts, Housing multi-photo/details, and Career v2.

-- Events cover image (idempotent)
ALTER TABLE events
    ADD COLUMN IF NOT EXISTS cover_image_url TEXT;

-- Campaigns cover & progress + Participant approval queue
ALTER TABLE campaigns
    ADD COLUMN IF NOT EXISTS cover_image_url TEXT,
    ADD COLUMN IF NOT EXISTS progress_pct    INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS raised_label    VARCHAR(120);

ALTER TABLE campaign_participants
    ADD COLUMN IF NOT EXISTS id     UUID DEFAULT gen_random_uuid(),
    ADD COLUMN IF NOT EXISTS note   VARCHAR(400),
    ADD COLUMN IF NOT EXISTS status VARCHAR(24) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'));

CREATE UNIQUE INDEX IF NOT EXISTS uq_campaign_participants_id ON campaign_participants (id);

-- Volunteer Calls & Applications (supports ALL_ASSOCIATIONS vs DIVISION_ONLY scope!)
CREATE TABLE IF NOT EXISTS volunteer_calls (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id   UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id  UUID,
    title           VARCHAR(200) NOT NULL,
    event_name      VARCHAR(200) NOT NULL,
    shift           VARCHAR(120) NOT NULL,
    hours           INT          NOT NULL DEFAULT 4 CHECK (hours >= 1),
    slots           INT          NOT NULL DEFAULT 10 CHECK (slots >= 1),
    visibility      VARCHAR(24)  NOT NULL DEFAULT 'ALL_ASSOCIATIONS'
                        CHECK (visibility IN ('ALL_ASSOCIATIONS', 'DIVISION_ONLY')),
    cover_image_url TEXT,
    status          VARCHAR(24)  NOT NULL DEFAULT 'OPEN'
                        CHECK (status IN ('OPEN', 'CLOSED', 'COMPLETED')),
    created_by      UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT fk_volunteer_calls_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS volunteer_applications (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id            UUID         NOT NULL REFERENCES volunteer_calls(id) ON DELETE CASCADE,
    user_id            UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    applicant_division VARCHAR(160),
    phone              VARCHAR(32),
    skills             VARCHAR(500),
    status             VARCHAR(24)  NOT NULL DEFAULT 'PENDING'
                           CHECK (status IN ('PENDING', 'SELECTED', 'REJECTED')),
    reviewed_by        UUID REFERENCES users(id) ON DELETE RESTRICT,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (call_id, user_id)
);

-- Lost & Found cross-association fields + contact + resolved history metadata
ALTER TABLE lost_found_listings
    ADD COLUMN IF NOT EXISTS association_id  UUID,
    ADD COLUMN IF NOT EXISTS cover_image_url TEXT,
    ADD COLUMN IF NOT EXISTS poster_name     VARCHAR(120),
    ADD COLUMN IF NOT EXISTS poster_phone    VARCHAR(32),
    ADD COLUMN IF NOT EXISTS poster_whatsapp VARCHAR(32),
    ADD COLUMN IF NOT EXISTS poster_email    VARCHAR(254),
    ADD COLUMN IF NOT EXISTS resolved_at     TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS resolved_note   VARCHAR(500);

ALTER TABLE lost_found_claims
    ADD COLUMN IF NOT EXISTS claimant_phone VARCHAR(32),
    ADD COLUMN IF NOT EXISTS claimant_email VARCHAR(254);

-- Housing multi-photo gallery, address, utilities & owner contact
ALTER TABLE housing_listings
    DROP CONSTRAINT IF EXISTS housing_listings_housing_type_check;
ALTER TABLE housing_listings
    ADD CONSTRAINT housing_listings_housing_type_check
    CHECK (housing_type IN ('MESS', 'HOSTEL', 'SUBLET', 'ROOMMATE', 'SEAT'));

ALTER TABLE housing_listings
    ADD COLUMN IF NOT EXISTS association_id  UUID,
    ADD COLUMN IF NOT EXISTS house_no        VARCHAR(80),
    ADD COLUMN IF NOT EXISTS road_no         VARCHAR(80),
    ADD COLUMN IF NOT EXISTS floor_label     VARCHAR(80),
    ADD COLUMN IF NOT EXISTS deposit_bdt     NUMERIC(12,2),
    ADD COLUMN IF NOT EXISTS seats_available INT NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS gender_pref     VARCHAR(16) NOT NULL DEFAULT 'ANY',
    ADD COLUMN IF NOT EXISTS details         TEXT,
    ADD COLUMN IF NOT EXISTS images_json     JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS owner_name      VARCHAR(120),
    ADD COLUMN IF NOT EXISTS owner_phone     VARCHAR(32),
    ADD COLUMN IF NOT EXISTS owner_whatsapp  VARCHAR(32),
    ADD COLUMN IF NOT EXISTS owner_email     VARCHAR(254);

-- Career v2 metadata (public summary flag, skills, stipend, custom cover)
ALTER TABLE career_listings
    ADD COLUMN IF NOT EXISTS skills           VARCHAR(500),
    ADD COLUMN IF NOT EXISTS stipend          VARCHAR(120),
    ADD COLUMN IF NOT EXISTS is_public        BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS association_name VARCHAR(160) DEFAULT 'Central (All Divisions)',
    ADD COLUMN IF NOT EXISTS cover_image_url  TEXT;
