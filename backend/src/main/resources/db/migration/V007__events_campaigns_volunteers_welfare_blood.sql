-- V007: Events, Campaigns, Volunteers, Welfare (Help), Blood, Notifications, Outbox, Finance (P1)

-- Events
CREATE TABLE events (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id  UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id UUID,
    organizer_id   UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title          VARCHAR(200) NOT NULL,
    description    TEXT         NOT NULL,
    venue          VARCHAR(200) NOT NULL,
    starts_at      TIMESTAMPTZ  NOT NULL,
    ends_at        TIMESTAMPTZ  NOT NULL,
    capacity       INT          NOT NULL DEFAULT 50 CHECK (capacity >= 0),
    audience       VARCHAR(24)  NOT NULL DEFAULT 'PUBLIC'
                       CHECK (audience IN ('PUBLIC', 'STUDENTS', 'MEMBERS')),
    status         VARCHAR(24)  NOT NULL DEFAULT 'DRAFT'
                       CHECK (status IN ('DRAFT', 'PUBLISHED', 'CLOSED', 'COMPLETED', 'CANCELLED', 'ARCHIVED')),
    version        BIGINT       NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK (ends_at > starts_at),
    CONSTRAINT fk_events_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

CREATE INDEX idx_events_status_start ON events (university_id, status, starts_at ASC);

CREATE TABLE event_registrations (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id          UUID        NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    user_id           UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status            VARCHAR(24) NOT NULL
                          CHECK (status IN ('CONFIRMED', 'WAITLISTED', 'CHECKED_IN', 'CANCELLED')),
    waitlist_sequence INT,
    registered_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    cancelled_at      TIMESTAMPTZ,
    UNIQUE (event_id, user_id)
);

CREATE INDEX idx_event_reg_waitlist ON event_registrations (event_id, status, waitlist_sequence ASC);

-- Campaigns (Central, Division, or Joint)
CREATE TABLE campaigns (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id  UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id UUID,
    coordinator_id UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    scope          VARCHAR(24)  NOT NULL DEFAULT 'DIVISION'
                       CHECK (scope IN ('CENTRAL', 'DIVISION', 'JOINT')),
    category       VARCHAR(48)  NOT NULL,
    title          VARCHAR(200) NOT NULL,
    objectives     TEXT         NOT NULL,
    service_area   VARCHAR(160),
    starts_at      TIMESTAMPTZ  NOT NULL,
    ends_at        TIMESTAMPTZ  NOT NULL,
    status         VARCHAR(24)  NOT NULL DEFAULT 'DRAFT'
                       CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PUBLISHED', 'COMPLETED', 'ARCHIVED')),
    review_reason  VARCHAR(500),
    reviewed_by    UUID REFERENCES users(id) ON DELETE RESTRICT,
    version        BIGINT       NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK (ends_at > starts_at),
    CONSTRAINT fk_campaigns_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

CREATE TABLE campaign_participants (
    campaign_id UUID        NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    joined_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (campaign_id, user_id)
);

-- Volunteers
CREATE TABLE volunteer_profiles (
    user_id      UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    availability VARCHAR(120) NOT NULL DEFAULT 'FLEXIBLE',
    skills       VARCHAR(500),
    active       BOOLEAN      NOT NULL DEFAULT TRUE,
    consent_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE volunteer_tasks (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id    UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id   UUID,
    title            VARCHAR(200) NOT NULL,
    assigned_user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    status           VARCHAR(24)  NOT NULL DEFAULT 'OPEN'
                         CHECK (status IN ('OPEN', 'ASSIGNED', 'ACCEPTED', 'DONE', 'VERIFIED', 'DECLINED')),
    hours            NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (hours >= 0),
    evidence_note    VARCHAR(500),
    reviewed_by      UUID REFERENCES users(id) ON DELETE RESTRICT,
    due_at           TIMESTAMPTZ,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT fk_volunteer_tasks_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

-- Welfare / Emergency Help (Private Cases)
CREATE TABLE help_requests (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id      UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id     UUID,
    requester_id       UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    reference          VARCHAR(48)  NOT NULL UNIQUE,
    category           VARCHAR(48)  NOT NULL
                           CHECK (category IN ('MEDICAL', 'FINANCIAL', 'HOUSING', 'TRANSPORT', 'FOOD', 'OTHER')),
    urgency            VARCHAR(24)  NOT NULL DEFAULT 'NORMAL'
                           CHECK (urgency IN ('LOW', 'NORMAL', 'HIGH', 'CRITICAL')),
    description        TEXT         NOT NULL,
    coarse_location    VARCHAR(160),
    assigned_to        UUID REFERENCES users(id) ON DELETE RESTRICT,
    status             VARCHAR(24)  NOT NULL DEFAULT 'SUBMITTED'
                           CHECK (status IN ('SUBMITTED', 'VERIFIED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED')),
    resolution_summary VARCHAR(500),
    version            BIGINT       NOT NULL DEFAULT 0,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT fk_help_requests_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

-- Blood Coordination (NO medical eligibility or compatibility decisions!)
CREATE TABLE blood_donor_profiles (
    user_id            UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    blood_group        VARCHAR(8)  NOT NULL
                           CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    geo_area_id        UUID REFERENCES geo_areas(id) ON DELETE RESTRICT,
    last_donation_date DATE,
    available          BOOLEAN     NOT NULL DEFAULT TRUE,
    consent_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE blood_requests (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id     UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id    UUID,
    requester_id      UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    blood_group       VARCHAR(8)   NOT NULL
                          CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    hospital          VARCHAR(200) NOT NULL,
    coarse_location   VARCHAR(160),
    needed_at         TIMESTAMPTZ  NOT NULL,
    status            VARCHAR(24)  NOT NULL DEFAULT 'SUBMITTED'
                          CHECK (status IN ('SUBMITTED', 'VERIFIED', 'MATCHING', 'FULFILLED', 'UNFULFILLED', 'CANCELLED', 'CLOSED')),
    verification_note VARCHAR(500),
    verified_by       UUID REFERENCES users(id) ON DELETE RESTRICT,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT fk_blood_requests_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

CREATE TABLE blood_request_responses (
    blood_request_id UUID        NOT NULL REFERENCES blood_requests(id) ON DELETE CASCADE,
    donor_user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status           VARCHAR(24) NOT NULL CHECK (status IN ('ACCEPTED', 'DECLINED', 'WITHDRAWN')),
    responded_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (blood_request_id, donor_user_id)
);

-- Notifications & Transactional Outbox
CREATE TABLE notifications (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type         VARCHAR(64)  NOT NULL,
    title        VARCHAR(160) NOT NULL,
    safe_body    VARCHAR(500) NOT NULL,
    target_url   VARCHAR(255),
    read_at      TIMESTAMPTZ,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_recipient ON notifications (recipient_id, read_at, created_at DESC);

CREATE TABLE outbox_events (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type   VARCHAR(96) NOT NULL,
    aggregate_id UUID        NOT NULL,
    payload      JSONB       NOT NULL,
    state        VARCHAR(24) NOT NULL DEFAULT 'PENDING'
                     CHECK (state IN ('PENDING', 'PROCESSED', 'FAILED')),
    attempts     INT         NOT NULL DEFAULT 0,
    available_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_outbox_pending ON outbox_events (state, available_at) WHERE state = 'PENDING';

-- Finance (P1 — maker-checker, NO self-approval, compensating reversal only)
CREATE TABLE donations (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id     UUID           NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id    UUID,
    campaign_id       UUID REFERENCES campaigns(id) ON DELETE RESTRICT,
    amount            NUMERIC(14,2)  NOT NULL CHECK (amount > 0),
    currency          CHAR(3)        NOT NULL DEFAULT 'BDT',
    receipt_reference VARCHAR(96)    NOT NULL UNIQUE,
    status            VARCHAR(24)    NOT NULL DEFAULT 'SUBMITTED'
                          CHECK (status IN ('SUBMITTED', 'APPROVED', 'REJECTED', 'REVERSED')),
    created_by        UUID           NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_by       UUID REFERENCES users(id) ON DELETE RESTRICT,
    posted_at         TIMESTAMPTZ,
    created_at        TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CONSTRAINT fk_donations_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

CREATE TABLE expenses (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id  UUID           NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id UUID,
    campaign_id    UUID REFERENCES campaigns(id) ON DELETE RESTRICT,
    category       VARCHAR(64)    NOT NULL,
    description    VARCHAR(500)   NOT NULL,
    amount         NUMERIC(14,2)  NOT NULL CHECK (amount > 0),
    currency       CHAR(3)        NOT NULL DEFAULT 'BDT',
    status         VARCHAR(24)    NOT NULL DEFAULT 'SUBMITTED'
                       CHECK (status IN ('SUBMITTED', 'APPROVED', 'REJECTED', 'REVERSED')),
    created_by     UUID           NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_by    UUID REFERENCES users(id) ON DELETE RESTRICT,
    posted_at      TIMESTAMPTZ,
    created_at     TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CONSTRAINT fk_expenses_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

CREATE TABLE financial_reversals (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donation_id UUID REFERENCES donations(id) ON DELETE RESTRICT,
    expense_id  UUID REFERENCES expenses(id) ON DELETE RESTRICT,
    amount      NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    reason      VARCHAR(500)  NOT NULL,
    approved_by UUID          NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    posted_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),
    -- Dual-target constraint: EXACTLY ONE of donation_id or expense_id must be non-null
    CHECK ((donation_id IS NOT NULL AND expense_id IS NULL) OR (donation_id IS NULL AND expense_id IS NOT NULL))
);
