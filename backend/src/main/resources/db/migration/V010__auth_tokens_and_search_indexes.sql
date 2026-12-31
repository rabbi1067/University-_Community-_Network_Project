-- V010: Single-use hashed auth tokens (forgot password & email verify) + public search indexes
-- Never store raw tokens in the database — only SHA-256 hashes (token_hash).

CREATE TABLE auth_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose     VARCHAR(32) NOT NULL
                    CHECK (purpose IN ('EMAIL_VERIFY', 'PASSWORD_RESET')),
    token_hash  CHAR(64)    NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_auth_tokens_user_purpose
    ON auth_tokens (user_id, purpose)
    WHERE consumed_at IS NULL;

-- Fast case-insensitive prefix/lookup indexes for live public search
CREATE INDEX idx_associations_lower_name ON associations (lower(name));
CREATE INDEX idx_events_lower_title ON events (lower(title)) WHERE status = 'PUBLISHED';
CREATE INDEX idx_notices_lower_title ON notices (lower(title)) WHERE status = 'PUBLISHED';
CREATE INDEX idx_campaigns_lower_title ON campaigns (lower(title)) WHERE status IN ('PUBLISHED', 'COMPLETED');
CREATE INDEX idx_careers_lower_title ON career_listings (lower(title)) WHERE status = 'PUBLISHED';
CREATE INDEX idx_research_lower_title ON research_listings (lower(title)) WHERE status = 'OPEN';
CREATE INDEX idx_housing_lower_title ON housing_listings (lower(title)) WHERE status = 'PUBLISHED';
CREATE INDEX idx_lost_found_lower_title ON lost_found_listings (lower(title)) WHERE status IN ('OPEN', 'CLAIM_PENDING');
