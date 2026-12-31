-- V024: Add login_hero_image_url key in site_settings so the Login hero image is 100% DB-driven
INSERT INTO site_settings (setting_key, setting_value)
VALUES ('login_hero_image_url', NULL)
ON CONFLICT (setting_key) DO NOTHING;
