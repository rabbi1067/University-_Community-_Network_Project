-- V020: Division-Scoped Delegatable Roles for Association Admins
-- Allows Association Admins (e.g., Rajshahi / Dhaka Admin) to safely delegate scoped roles
-- INSIDE their own division ONLY (never global/SUPER_ADMIN/CENTRAL_MODERATOR).

INSERT INTO roles (code, name, scope_kind)
VALUES
    ('TREASURER',         'Treasurer',          'ASSOCIATION'),
    ('EVENT_COORDINATOR', 'Event Coordinator',  'ASSOCIATION'),
    ('REPRESENTATIVE',    'Representative',     'ASSOCIATION'),
    ('MODERATOR',         'Division Moderator', 'ASSOCIATION')
ON CONFLICT (code) DO NOTHING;

-- Attach scoped permissions cleanly (idempotent)
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN ('ASSOCIATION_READ', 'MEMBERS_READ', 'FINANCE_MANAGE', 'FINANCE_APPROVE', 'AUDIT_READ')
WHERE r.code = 'TREASURER'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN ('ASSOCIATION_READ', 'MEMBERS_READ', 'EVENT_MANAGE', 'CAMPAIGN_MANAGE', 'VOLUNTEER_MANAGE', 'NOTICE_MANAGE')
WHERE r.code = 'EVENT_COORDINATOR'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN ('ASSOCIATION_READ', 'MEMBERS_READ', 'NOTICE_MANAGE', 'WELFARE_MANAGE', 'BLOOD_MANAGE')
WHERE r.code = 'REPRESENTATIVE'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN ('ASSOCIATION_READ', 'MEMBERS_READ', 'MODERATION_MANAGE', 'NOTICE_MANAGE', 'WELFARE_MANAGE', 'BLOOD_MANAGE')
WHERE r.code = 'MODERATOR'
ON CONFLICT DO NOTHING;

ALTER TABLE memberships
    ADD COLUMN IF NOT EXISTS delegated_role VARCHAR(40) NOT NULL DEFAULT 'STUDENT';
