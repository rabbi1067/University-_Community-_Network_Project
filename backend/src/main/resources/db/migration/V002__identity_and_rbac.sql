-- V002: Identity, Student Profiles, Roles, Permissions, and Scoped Role Assignments

CREATE TABLE users (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    normalized_email  VARCHAR(254) NOT NULL UNIQUE,
    password_hash     VARCHAR(255) NOT NULL,
    status            VARCHAR(24)  NOT NULL DEFAULT 'ACTIVE'
                          CHECK (status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED')),
    email_verified_at TIMESTAMPTZ,
    last_login_at     TIMESTAMPTZ,
    version           BIGINT       NOT NULL DEFAULT 0,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE student_profiles (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID         NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
    university_id       UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    student_number      VARCHAR(64)  NOT NULL,
    display_name        VARCHAR(120) NOT NULL,
    department_name     VARCHAR(120),
    batch_label         VARCHAR(40),
    home_geo_id         UUID REFERENCES geo_areas(id) ON DELETE RESTRICT,
    phone               VARCHAR(32),
    verification_status VARCHAR(24)  NOT NULL DEFAULT 'UNVERIFIED'
                            CHECK (verification_status IN ('UNVERIFIED', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED')),
    version             BIGINT       NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (university_id, student_number)
);

CREATE TABLE roles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code        VARCHAR(64)  NOT NULL UNIQUE,
    name        VARCHAR(120) NOT NULL,
    scope_kind  VARCHAR(24)  NOT NULL
                    CHECK (scope_kind IN ('UNIVERSITY', 'ASSOCIATION')),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE permissions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code        VARCHAR(96)  NOT NULL UNIQUE,
    description VARCHAR(255) NOT NULL
);

CREATE TABLE role_permissions (
    role_id       UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- NOTE: association_id FK is added in V003 after associations table is created
-- to avoid circular migration ordering issues.
CREATE TABLE role_assignments (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    role_id        UUID        NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    university_id  UUID        NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id UUID,
    granted_by     UUID REFERENCES users(id) ON DELETE RESTRICT,
    starts_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    ends_at        TIMESTAMPTZ,
    revoked_at     TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (ends_at IS NULL OR ends_at > starts_at)
);

-- Active university-wide assignment uniqueness
CREATE UNIQUE INDEX uq_role_assign_univ_active
    ON role_assignments (user_id, role_id, university_id)
    WHERE association_id IS NULL AND revoked_at IS NULL;

-- Active association-scoped assignment uniqueness
CREATE UNIQUE INDEX uq_role_assign_assoc_active
    ON role_assignments (user_id, role_id, university_id, association_id)
    WHERE association_id IS NOT NULL AND revoked_at IS NULL;

CREATE INDEX idx_role_assignments_user ON role_assignments (user_id) WHERE revoked_at IS NULL;
