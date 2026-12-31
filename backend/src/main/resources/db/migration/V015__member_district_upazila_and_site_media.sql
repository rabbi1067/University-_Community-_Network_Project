-- V015: Registration District/Upazila routing + Site Settings for editable Explore Hero Banner

ALTER TABLE student_profiles
    ADD COLUMN IF NOT EXISTS home_district VARCHAR(80),
    ADD COLUMN IF NOT EXISTS home_upazila  VARCHAR(80);

ALTER TABLE memberships
    ADD COLUMN IF NOT EXISTS home_district VARCHAR(80),
    ADD COLUMN IF NOT EXISTS home_upazila  VARCHAR(80);

ALTER TABLE associations
    ADD COLUMN IF NOT EXISTS cover_image_url TEXT;

CREATE TABLE IF NOT EXISTS site_settings (
    setting_key   VARCHAR(64) PRIMARY KEY,
    setting_value TEXT,
    updated_by    UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO site_settings (setting_key, setting_value)
VALUES ('explore_hero_image_url', NULL)
ON CONFLICT (setting_key) DO NOTHING;
