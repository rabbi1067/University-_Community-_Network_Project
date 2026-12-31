-- V019: Event/Campaign Linked Donations, Sponsorships, Treasury Tracking & Clickable Audit Routes

ALTER TABLE donations
    ADD COLUMN IF NOT EXISTS entry_kind     VARCHAR(24)  NOT NULL DEFAULT 'DONATION'
        CHECK (entry_kind IN ('DONATION', 'SPONSORSHIP')),
    ADD COLUMN IF NOT EXISTS target_type    VARCHAR(24)  NOT NULL DEFAULT 'GENERAL'
        CHECK (target_type IN ('GENERAL', 'CAMPAIGN', 'EVENT')),
    ADD COLUMN IF NOT EXISTS target_id      UUID,
    ADD COLUMN IF NOT EXISTS target_title   VARCHAR(180),
    ADD COLUMN IF NOT EXISTS donor_name     VARCHAR(140),
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(40),
    ADD COLUMN IF NOT EXISTS txn_id         VARCHAR(80),
    ADD COLUMN IF NOT EXISTS note           TEXT,
    ADD COLUMN IF NOT EXISTS reject_reason  TEXT;

ALTER TABLE expenses
    ADD COLUMN IF NOT EXISTS target_type    VARCHAR(24)  NOT NULL DEFAULT 'GENERAL'
        CHECK (target_type IN ('GENERAL', 'CAMPAIGN', 'EVENT')),
    ADD COLUMN IF NOT EXISTS target_id      UUID,
    ADD COLUMN IF NOT EXISTS target_title   VARCHAR(180),
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(40),
    ADD COLUMN IF NOT EXISTS txn_id         VARCHAR(80),
    ADD COLUMN IF NOT EXISTS reject_reason  TEXT;

ALTER TABLE audit_logs
    ADD COLUMN IF NOT EXISTS target_route   VARCHAR(80),
    ADD COLUMN IF NOT EXISTS actor_role     VARCHAR(64);

CREATE INDEX IF NOT EXISTS idx_donations_target
    ON donations (association_id, target_type, target_id, status);

CREATE INDEX IF NOT EXISTS idx_expenses_target
    ON expenses (association_id, target_type, target_id, status);

CREATE INDEX IF NOT EXISTS idx_audit_logs_assoc_time
    ON audit_logs (association_id, occurred_at DESC);
