-- V003: Associations, Memberships, Membership History, and Append-Only Audit Logs

CREATE TABLE associations (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id    UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    geo_area_id      UUID         NOT NULL REFERENCES geo_areas(id) ON DELETE RESTRICT,
    slug             VARCHAR(80)  NOT NULL,
    name             VARCHAR(160) NOT NULL,
    level            VARCHAR(24)  NOT NULL DEFAULT 'DIVISION'
                         CHECK (level IN ('DIVISION', 'DISTRICT')),
    status           VARCHAR(24)  NOT NULL DEFAULT 'ONBOARDING'
                         CHECK (status IN ('ONBOARDING', 'ACTIVE', 'SUSPENDED', 'ARCHIVED')),
    description      VARCHAR(1000),
    mission          VARCHAR(1000),
    official_contact VARCHAR(255),
    version          BIGINT       NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (university_id, slug),
    UNIQUE (university_id, geo_area_id, level),
    -- Enables composite scoped FKs from child tables so cross-university leaks are impossible
    UNIQUE (university_id, id)
);

CREATE INDEX idx_associations_univ_status ON associations (university_id, status, geo_area_id);

-- Now add composite FK from role_assignments -> associations
ALTER TABLE role_assignments
    ADD CONSTRAINT fk_role_assignments_assoc_scope
    FOREIGN KEY (university_id, association_id)
    REFERENCES associations (university_id, id)
    ON DELETE RESTRICT;

CREATE TABLE memberships (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id     UUID        NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id    UUID        NOT NULL,
    user_id           UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status            VARCHAR(24) NOT NULL DEFAULT 'PENDING'
                          CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'SUSPENDED', 'LEFT')),
    is_primary        BOOLEAN     NOT NULL DEFAULT FALSE,
    membership_number VARCHAR(64) UNIQUE,
    reason            VARCHAR(500),
    applied_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    decided_by        UUID REFERENCES users(id) ON DELETE RESTRICT,
    decided_at        TIMESTAMPTZ,
    version           BIGINT      NOT NULL DEFAULT 0,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_memberships_assoc_scope
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id)
        ON DELETE RESTRICT
);

-- One active/open membership per user per association
CREATE UNIQUE INDEX uq_membership_open_per_assoc
    ON memberships (association_id, user_id)
    WHERE status IN ('PENDING', 'APPROVED', 'SUSPENDED');

-- One primary division membership per user per university
CREATE UNIQUE INDEX uq_membership_primary_per_univ
    ON memberships (university_id, user_id)
    WHERE is_primary = TRUE AND status IN ('APPROVED', 'SUSPENDED');

CREATE INDEX idx_memberships_assoc_status ON memberships (association_id, status, created_at DESC, id);
CREATE INDEX idx_memberships_user_status ON memberships (user_id, status);

CREATE TABLE membership_history (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    membership_id UUID        NOT NULL REFERENCES memberships(id) ON DELETE RESTRICT,
    from_status   VARCHAR(24),
    to_status     VARCHAR(24) NOT NULL,
    actor_id      UUID REFERENCES users(id) ON DELETE RESTRICT,
    reason        VARCHAR(500),
    changed_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_membership_history_mid ON membership_history (membership_id, changed_at DESC);

CREATE TABLE audit_logs (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id       UUID REFERENCES users(id) ON DELETE RESTRICT,
    university_id  UUID REFERENCES universities(id) ON DELETE RESTRICT,
    association_id UUID,
    action         VARCHAR(96)  NOT NULL,
    resource_type  VARCHAR(64)  NOT NULL,
    resource_id    UUID,
    reason         VARCHAR(500),
    safe_diff      JSONB,
    request_id     VARCHAR(128),
    occurred_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_scope ON audit_logs (university_id, association_id, occurred_at DESC);
