-- V005: Admin user management, student verification decision permissions,
-- and rejection_reason on student_profiles.

ALTER TABLE student_profiles
    ADD COLUMN IF NOT EXISTS verification_reason VARCHAR(500),
    ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;

INSERT INTO permissions (id, code, description) VALUES
    ('00000000-0000-0000-0004-000000000007', 'USER_MANAGE',         'View and edit user information including email, phone, and status'),
    ('00000000-0000-0000-0004-000000000008', 'VERIFICATION_DECIDE', 'Approve or reject student verification before member access')
ON CONFLICT (code) DO NOTHING;

-- Only CENTRAL_ADMIN and SUPER_ADMIN receive USER_MANAGE and VERIFICATION_DECIDE
INSERT INTO role_permissions (role_id, permission_id) VALUES
    ('00000000-0000-0000-0003-000000000004', '00000000-0000-0000-0004-000000000007'),
    ('00000000-0000-0000-0003-000000000004', '00000000-0000-0000-0004-000000000008'),
    ('00000000-0000-0000-0003-000000000005', '00000000-0000-0000-0004-000000000007'),
    ('00000000-0000-0000-0003-000000000005', '00000000-0000-0000-0004-000000000008')
ON CONFLICT DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_student_profiles_verif_status
    ON student_profiles (verification_status, created_at DESC);
