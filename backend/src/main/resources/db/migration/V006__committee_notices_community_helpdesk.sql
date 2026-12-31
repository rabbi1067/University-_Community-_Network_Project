-- V006: Committee, Notices, Community (Posts/Comments/Reactions/Reports), Helpdesk & Official Groups

-- Committee
CREATE TABLE committee_terms (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id  UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id UUID         NOT NULL,
    title          VARCHAR(160) NOT NULL,
    starts_on      DATE         NOT NULL,
    ends_on        DATE         NOT NULL,
    status         VARCHAR(24)  NOT NULL DEFAULT 'ACTIVE'
                       CHECK (status IN ('DRAFT', 'ACTIVE', 'ARCHIVED')),
    version        BIGINT       NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK (ends_on > starts_on),
    CONSTRAINT fk_committee_terms_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

CREATE TABLE committee_appointments (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    term_id        UUID         NOT NULL REFERENCES committee_terms(id) ON DELETE RESTRICT,
    university_id  UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id UUID         NOT NULL,
    user_id        UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    position_label VARCHAR(120) NOT NULL,
    display_order  INT          NOT NULL DEFAULT 0,
    public_consent BOOLEAN      NOT NULL DEFAULT FALSE,
    status         VARCHAR(24)  NOT NULL DEFAULT 'ACTIVE'
                       CHECK (status IN ('ACTIVE', 'ENDED')),
    starts_on      DATE         NOT NULL,
    ends_on        DATE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (term_id, user_id, position_label),
    CONSTRAINT fk_committee_appt_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

-- Notices
CREATE TABLE notices (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id  UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id UUID,
    author_id      UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title          VARCHAR(200) NOT NULL,
    body           TEXT         NOT NULL,
    audience       VARCHAR(24)  NOT NULL DEFAULT 'PUBLIC'
                       CHECK (audience IN ('PUBLIC', 'STUDENTS', 'MEMBERS')),
    status         VARCHAR(24)  NOT NULL DEFAULT 'DRAFT'
                       CHECK (status IN ('DRAFT', 'PUBLISHED', 'EXPIRED', 'ARCHIVED')),
    urgent         BOOLEAN      NOT NULL DEFAULT FALSE,
    pinned         BOOLEAN      NOT NULL DEFAULT FALSE,
    publish_at     TIMESTAMPTZ,
    expires_at     TIMESTAMPTZ,
    version        BIGINT       NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT fk_notices_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

CREATE INDEX idx_notices_scope_pub ON notices (university_id, association_id, status, publish_at DESC);

CREATE TABLE notice_reads (
    notice_id UUID        NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
    user_id   UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    read_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (notice_id, user_id)
);

-- Community
CREATE TABLE posts (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id     UUID        NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id    UUID,
    author_id         UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    body              TEXT        NOT NULL,
    visibility        VARCHAR(24) NOT NULL DEFAULT 'STUDENTS'
                          CHECK (visibility IN ('PUBLIC', 'STUDENTS', 'MEMBERS')),
    moderation_status VARCHAR(24) NOT NULL DEFAULT 'PUBLISHED'
                          CHECK (moderation_status IN ('DRAFT', 'PUBLISHED', 'HIDDEN', 'REMOVED')),
    published_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    version           BIGINT      NOT NULL DEFAULT 0,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_posts_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

CREATE INDEX idx_posts_scope ON posts (university_id, association_id, moderation_status, published_at DESC);

CREATE TABLE comments (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id    UUID        NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    author_id  UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    body       TEXT        NOT NULL,
    status     VARCHAR(24) NOT NULL DEFAULT 'PUBLISHED'
                   CHECK (status IN ('PUBLISHED', 'HIDDEN', 'REMOVED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reactions (
    post_id       UUID        NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id       UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reaction_type VARCHAR(24) NOT NULL DEFAULT 'LIKE'
                      CHECK (reaction_type IN ('LIKE', 'SUPPORT', 'HELPFUL')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (post_id, user_id)
);

CREATE TABLE content_reports (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id  UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    post_id      UUID REFERENCES posts(id) ON DELETE CASCADE,
    comment_id   UUID REFERENCES comments(id) ON DELETE CASCADE,
    reason       VARCHAR(500) NOT NULL,
    state        VARCHAR(24)  NOT NULL DEFAULT 'OPEN'
                     CHECK (state IN ('OPEN', 'RESOLVED', 'DISMISSED')),
    moderator_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    resolution   VARCHAR(500),
    resolved_at  TIMESTAMPTZ,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    -- Dual-target constraint: EXACTLY ONE of post_id or comment_id must be non-null
    CHECK ((post_id IS NOT NULL AND comment_id IS NULL) OR (post_id IS NULL AND comment_id IS NOT NULL))
);

-- Helpdesk & Official Groups
CREATE TABLE conversations (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id  UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id UUID,
    requester_id   UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    reference      VARCHAR(48)  NOT NULL UNIQUE,
    subject        VARCHAR(200) NOT NULL,
    category       VARCHAR(48)  NOT NULL DEFAULT 'GENERAL',
    state          VARCHAR(24)  NOT NULL DEFAULT 'OPEN'
                       CHECK (state IN ('OPEN', 'CLOSED')),
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT fk_conversations_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);

CREATE TABLE messages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID        NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id       UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    body            TEXT        NOT NULL,
    sent_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE external_group_links (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id  UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id UUID,
    platform       VARCHAR(32)  NOT NULL
                       CHECK (platform IN ('WHATSAPP', 'MESSENGER', 'TELEGRAM', 'DISCORD', 'OTHER')),
    title          VARCHAR(160) NOT NULL,
    audience       VARCHAR(24)  NOT NULL DEFAULT 'MEMBERS'
                       CHECK (audience IN ('PUBLIC', 'STUDENTS', 'MEMBERS')),
    group_url      VARCHAR(500) NOT NULL,
    status         VARCHAR(24)  NOT NULL DEFAULT 'ACTIVE'
                       CHECK (status IN ('ACTIVE', 'DISABLED', 'BROKEN')),
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT fk_group_links_assoc
        FOREIGN KEY (university_id, association_id)
        REFERENCES associations (university_id, id) ON DELETE RESTRICT
);
