-- V013: Profile photos, editable cover images, and full Alumni promotion workflow

-- 1. Profile avatar (set NULL on remove)
ALTER TABLE student_profiles
    ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- 2. Admin-editable cover images for Associations, Events, Campaigns & Notices
ALTER TABLE associations ADD COLUMN IF NOT EXISTS cover_image_url TEXT;
ALTER TABLE events       ADD COLUMN IF NOT EXISTS cover_image_url TEXT;
ALTER TABLE campaigns    ADD COLUMN IF NOT EXISTS cover_image_url TEXT;
ALTER TABLE notices      ADD COLUMN IF NOT EXISTS cover_image_url TEXT;

-- 3. Rich Alumni profile & Student -> Alumni promotion workflow
ALTER TABLE alumni_profiles
    ADD COLUMN IF NOT EXISTS association_id UUID REFERENCES associations(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS batch_label    VARCHAR(40),
    ADD COLUMN IF NOT EXISTS phone          VARCHAR(32),
    ADD COLUMN IF NOT EXISTS email_public   VARCHAR(255),
    ADD COLUMN IF NOT EXISTS facebook_url   VARCHAR(500),
    ADD COLUMN IF NOT EXISTS linkedin_url   VARCHAR(500),
    ADD COLUMN IF NOT EXISTS photo_url      TEXT,
    ADD COLUMN IF NOT EXISTS cover_url      TEXT,
    ADD COLUMN IF NOT EXISTS bio            VARCHAR(1000);
