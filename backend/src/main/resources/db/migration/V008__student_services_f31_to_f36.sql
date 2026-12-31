-- V008: V2 Required Student Services (F31 Career, F32 Mentorship, F33 Research, F34 Lost & Found, F35 Housing, F36 Alumni)
-- NOTE: Project Showcase is explicitly EXCLUDED per START_HERE.md.

-- F31: Career Portal
CREATE TABLE career_listings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id   UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    owner_id        UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title           VARCHAR(200) NOT NULL,
    employer        VARCHAR(160) NOT NULL,
    listing_type    VARCHAR(32)  NOT NULL CHECK (listing_type IN ('JOB', 'INTERNSHIP', 'FELLOWSHIP')),
    description     TEXT         NOT NULL,
    location        VARCHAR(160),
    application_url VARCHAR(500) NOT NULL,
    deadline        DATE,
    status          VARCHAR(24)  NOT NULL DEFAULT 'DRAFT'
                        CHECK (status IN ('DRAFT', 'REVIEW', 'PUBLISHED', 'REJECTED', 'EXPIRED', 'ARCHIVED')),
    review_reason   VARCHAR(500),
    reviewed_by     UUID REFERENCES users(id) ON DELETE RESTRICT,
    version         BIGINT       NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE career_saves (
    user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    listing_id UUID        NOT NULL REFERENCES career_listings(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, listing_id)
);

-- F32: Senior-Junior Mentorship
CREATE TABLE mentor_profiles (
    user_id      UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    topics       VARCHAR(500) NOT NULL,
    availability VARCHAR(120) NOT NULL DEFAULT 'OPEN',
    bio          VARCHAR(600),
    status       VARCHAR(24)  NOT NULL DEFAULT 'ACTIVE'
                     CHECK (status IN ('ACTIVE', 'PAUSED', 'SUSPENDED')),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE mentorship_requests (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mentor_id  UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    mentee_id  UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    topic      VARCHAR(160) NOT NULL,
    message    VARCHAR(500),
    status     VARCHAR(24)  NOT NULL DEFAULT 'REQUESTED'
                   CHECK (status IN ('REQUESTED', 'ACCEPTED', 'DECLINED', 'COMPLETED', 'CANCELLED')),
    decided_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK (mentor_id <> mentee_id)
);

-- F33: Research Partner Finder
CREATE TABLE research_listings (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id       UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    owner_id            UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title               VARCHAR(200) NOT NULL,
    domain              VARCHAR(120) NOT NULL,
    skills              VARCHAR(400) NOT NULL,
    methodology_summary VARCHAR(800),
    availability        VARCHAR(120) NOT NULL DEFAULT 'OPEN',
    status              VARCHAR(24)  NOT NULL DEFAULT 'DRAFT'
                            CHECK (status IN ('DRAFT', 'REVIEW', 'OPEN', 'REJECTED', 'CLOSED')),
    review_reason       VARCHAR(500),
    reviewed_by         UUID REFERENCES users(id) ON DELETE RESTRICT,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE research_requests (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id   UUID         NOT NULL REFERENCES research_listings(id) ON DELETE CASCADE,
    requester_id UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    message      VARCHAR(500) NOT NULL,
    status       VARCHAR(24)  NOT NULL DEFAULT 'PENDING'
                     CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED')),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (listing_id, requester_id)
);

-- F34: Lost & Found
CREATE TABLE lost_found_listings (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id        UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    owner_id             UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    kind                 VARCHAR(16)  NOT NULL CHECK (kind IN ('LOST', 'FOUND')),
    category             VARCHAR(64)  NOT NULL,
    title                VARCHAR(160) NOT NULL,
    description          TEXT         NOT NULL,
    approximate_location VARCHAR(160) NOT NULL,
    status               VARCHAR(24)  NOT NULL DEFAULT 'OPEN'
                             CHECK (status IN ('OPEN', 'CLAIM_PENDING', 'RESOLVED', 'EXPIRED', 'REMOVED')),
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE lost_found_claims (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id    UUID         NOT NULL REFERENCES lost_found_listings(id) ON DELETE CASCADE,
    claimant_id   UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    evidence_note VARCHAR(600) NOT NULL,
    status        VARCHAR(24)  NOT NULL DEFAULT 'PENDING'
                      CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED')),
    reviewed_by   UUID REFERENCES users(id) ON DELETE RESTRICT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_lost_found_one_accepted_claim
    ON lost_found_claims (listing_id)
    WHERE status = 'ACCEPTED';

-- F35: Mess & Hostel Finder
CREATE TABLE housing_listings (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id  UUID          NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    owner_id       UUID          NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    area_name      VARCHAR(160)  NOT NULL,
    housing_type   VARCHAR(32)   NOT NULL CHECK (housing_type IN ('MESS', 'HOSTEL', 'SUBLET', 'ROOMMATE')),
    title          VARCHAR(180)  NOT NULL,
    rent_bdt       NUMERIC(12,2) NOT NULL CHECK (rent_bdt >= 0),
    available_from DATE,
    amenities      VARCHAR(500),
    status         VARCHAR(24)   NOT NULL DEFAULT 'DRAFT'
                       CHECK (status IN ('DRAFT', 'REVIEW', 'PUBLISHED', 'REJECTED', 'EXPIRED', 'REMOVED')),
    review_reason  VARCHAR(500),
    reviewed_by    UUID REFERENCES users(id) ON DELETE RESTRICT,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE TABLE housing_contact_requests (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id   UUID         NOT NULL REFERENCES housing_listings(id) ON DELETE CASCADE,
    requester_id UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    message      VARCHAR(400),
    status       VARCHAR(24)  NOT NULL DEFAULT 'PENDING'
                     CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED')),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (listing_id, requester_id)
);

CREATE TABLE housing_saves (
    user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    listing_id UUID        NOT NULL REFERENCES housing_listings(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, listing_id)
);

-- F36: Alumni Network
CREATE TABLE alumni_profiles (
    user_id             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    graduation_year     INT          NOT NULL CHECK (graduation_year >= 2000 AND graduation_year <= 2100),
    department_name     VARCHAR(120) NOT NULL,
    occupation          VARCHAR(160),
    employer            VARCHAR(160),
    directory_opt_in    BOOLEAN      NOT NULL DEFAULT FALSE,
    verification_status VARCHAR(24)  NOT NULL DEFAULT 'PENDING'
                            CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    review_reason       VARCHAR(500),
    reviewed_by         UUID REFERENCES users(id) ON DELETE RESTRICT,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE alumni_connections (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    recipient_id UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status       VARCHAR(24) NOT NULL DEFAULT 'PENDING'
                     CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED')),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (requester_id <> recipient_id)
);

-- Listing Abuse Reports (typed target_type registry)
CREATE TABLE listing_reports (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    target_type VARCHAR(32)  NOT NULL
                    CHECK (target_type IN ('CAREER', 'MENTORSHIP', 'RESEARCH', 'LOST_FOUND', 'HOUSING', 'ALUMNI')),
    target_id   UUID         NOT NULL,
    reason      VARCHAR(500) NOT NULL,
    status      VARCHAR(24)  NOT NULL DEFAULT 'OPEN'
                    CHECK (status IN ('OPEN', 'RESOLVED', 'DISMISSED')),
    resolved_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
