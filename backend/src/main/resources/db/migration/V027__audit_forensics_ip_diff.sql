-- V027: Forensic Audit Trail Upgrade — client IP, device/user-agent, target label, before/after JSON diffs
-- Supports Super Admin forensic review in Asia/Dhaka 12h local time with row-click deep linking.

ALTER TABLE audit_logs
    ADD COLUMN IF NOT EXISTS ip_address   VARCHAR(64),
    ADD COLUMN IF NOT EXISTS user_agent   VARCHAR(255),
    ADD COLUMN IF NOT EXISTS target_label VARCHAR(200),
    ADD COLUMN IF NOT EXISTS before_data  TEXT,
    ADD COLUMN IF NOT EXISTS after_data   TEXT;

CREATE INDEX IF NOT EXISTS idx_audit_logs_action_time
    ON audit_logs (action, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_time
    ON audit_logs (resource_type, occurred_at DESC);
