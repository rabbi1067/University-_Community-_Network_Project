-- V026: Rolling Audit Log Retention Policy (Super Admin configurable: 30 / 90 / 180 / 365 days)
-- Index supports instant global ordering & fast daily rolling purge.

CREATE INDEX IF NOT EXISTS idx_audit_logs_occurred_at_desc
    ON audit_logs (occurred_at DESC);

INSERT INTO site_settings (setting_key, setting_value, updated_at)
VALUES ('audit_retention_days', '90', now())
ON CONFLICT (setting_key) DO NOTHING;
