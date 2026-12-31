-- V018: Executive Committee Hierarchy, Contact Channels & District Representation
-- Supports 4 clear tiers: 1=President, 2=Core Leadership (VP/GS/Treasurer), 3=Secretaries, 4=Executive Members

ALTER TABLE committee_appointments
    ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE committee_appointments
    ADD COLUMN IF NOT EXISTS full_name       VARCHAR(120),
    ADD COLUMN IF NOT EXISTS hierarchy_tier  SMALLINT     NOT NULL DEFAULT 4 CHECK (hierarchy_tier BETWEEN 1 AND 4),
    ADD COLUMN IF NOT EXISTS department      VARCHAR(120),
    ADD COLUMN IF NOT EXISTS district        VARCHAR(80),
    ADD COLUMN IF NOT EXISTS phone           VARCHAR(40),
    ADD COLUMN IF NOT EXISTS whatsapp        VARCHAR(40),
    ADD COLUMN IF NOT EXISTS email           VARCHAR(160),
    ADD COLUMN IF NOT EXISTS facebook_url    VARCHAR(280),
    ADD COLUMN IF NOT EXISTS linkedin_url    VARCHAR(280),
    ADD COLUMN IF NOT EXISTS bio             TEXT,
    ADD COLUMN IF NOT EXISTS photo_url       TEXT;

CREATE INDEX IF NOT EXISTS idx_committee_appt_hierarchy
    ON committee_appointments (association_id, status, hierarchy_tier, display_order);
