-- V004: Baseline Seed — Southeast University, 8 Divisions, 5 Core Operational Roles & Permissions
-- No real personal data or production credentials are seeded here.

-- 1. University
INSERT INTO universities (id, name, slug, status, timezone)
VALUES ('00000000-0000-0000-0000-000000000001', 'Southeast University', 'seu', 'ACTIVE', 'Asia/Dhaka')
ON CONFLICT (slug) DO NOTHING;

-- 2. Eight Divisions of Bangladesh
INSERT INTO geo_areas (id, kind, code, name_en, name_bn) VALUES
    ('00000000-0000-0000-0001-000000000001', 'DIVISION', 'BD-DHA', 'Dhaka',      'ঢাকা'),
    ('00000000-0000-0000-0001-000000000002', 'DIVISION', 'BD-RAJ', 'Rajshahi',   'রাজশাহী'),
    ('00000000-0000-0000-0001-000000000003', 'DIVISION', 'BD-CTG', 'Chattogram', 'চট্টগ্রাম'),
    ('00000000-0000-0000-0001-000000000004', 'DIVISION', 'BD-KHL', 'Khulna',     'খুলনা'),
    ('00000000-0000-0000-0001-000000000005', 'DIVISION', 'BD-RNG', 'Rangpur',    'রংপুর'),
    ('00000000-0000-0000-0001-000000000006', 'DIVISION', 'BD-BAR', 'Barishal',   'বরিশাল'),
    ('00000000-0000-0000-0001-000000000007', 'DIVISION', 'BD-SYL', 'Sylhet',     'সিলেট'),
    ('00000000-0000-0000-0001-000000000008', 'DIVISION', 'BD-MYM', 'Mymensingh', 'ময়মনসিংহ')
ON CONFLICT (code) DO NOTHING;

-- 3. Eight Division Associations (Dhaka & Rajshahi initially ACTIVE per START_HERE.md)
INSERT INTO associations (id, university_id, geo_area_id, slug, name, level, status, description, mission) VALUES
    ('00000000-0000-0000-0002-000000000001', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000001', 'dhaka',      'Dhaka Association',      'DIVISION', 'ACTIVE',     'Regional student community for Dhaka division at Southeast University.',      'Connect, support, and empower students from Dhaka division.'),
    ('00000000-0000-0000-0002-000000000002', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000002', 'rajshahi',   'Rajshahi Association',   'DIVISION', 'ACTIVE',     'Regional student community for Rajshahi division at Southeast University.',   'Celebrate culture and support students from Rajshahi division.'),
    ('00000000-0000-0000-0002-000000000003', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000003', 'chattogram', 'Chattogram Association', 'DIVISION', 'ONBOARDING', 'Regional student community for Chattogram division at Southeast University.', 'Onboarding — awaiting appointed association administrators.'),
    ('00000000-0000-0000-0002-000000000004', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000004', 'khulna',     'Khulna Association',     'DIVISION', 'ONBOARDING', 'Regional student community for Khulna division at Southeast University.',     'Onboarding — awaiting appointed association administrators.'),
    ('00000000-0000-0000-0002-000000000005', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000005', 'rangpur',    'Rangpur Association',    'DIVISION', 'ONBOARDING', 'Regional student community for Rangpur division at Southeast University.',    'Onboarding — awaiting appointed association administrators.'),
    ('00000000-0000-0000-0002-000000000006', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000006', 'barishal',   'Barishal Association',   'DIVISION', 'ONBOARDING', 'Regional student community for Barishal division at Southeast University.',   'Onboarding — awaiting appointed association administrators.'),
    ('00000000-0000-0000-0002-000000000007', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000007', 'sylhet',     'Sylhet Association',     'DIVISION', 'ONBOARDING', 'Regional student community for Sylhet division at Southeast University.',     'Onboarding — awaiting appointed association administrators.'),
    ('00000000-0000-0000-0002-000000000008', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0001-000000000008', 'mymensingh', 'Mymensingh Association', 'DIVISION', 'ONBOARDING', 'Regional student community for Mymensingh division at Southeast University.', 'Onboarding — awaiting appointed association administrators.')
ON CONFLICT (university_id, slug) DO NOTHING;

-- 4. Five Operational Role Groups (matching the single shared dashboard.html)
INSERT INTO roles (id, code, name, scope_kind) VALUES
    ('00000000-0000-0000-0003-000000000001', 'STUDENT',           'Student',           'UNIVERSITY'),
    ('00000000-0000-0000-0003-000000000002', 'COMMITTEE_MEMBER',  'Committee Member',  'ASSOCIATION'),
    ('00000000-0000-0000-0003-000000000003', 'ASSOCIATION_ADMIN', 'Association Admin', 'ASSOCIATION'),
    ('00000000-0000-0000-0003-000000000004', 'CENTRAL_ADMIN',     'Central Admin',     'UNIVERSITY'),
    ('00000000-0000-0000-0003-000000000005', 'SUPER_ADMIN',       'Super Admin',       'UNIVERSITY')
ON CONFLICT (code) DO NOTHING;

-- 5. Fine-grained permissions
INSERT INTO permissions (id, code, description) VALUES
    ('00000000-0000-0000-0004-000000000001', 'MEMBERS_READ',        'View member list within authorized scope'),
    ('00000000-0000-0000-0004-000000000002', 'MEMBERS_APPLY',       'Apply to join an active association'),
    ('00000000-0000-0000-0004-000000000003', 'MEMBERS_DECIDE',      'Approve, reject, suspend, or reinstate memberships'),
    ('00000000-0000-0000-0004-000000000004', 'ASSOCIATION_READ',    'View association workspace details'),
    ('00000000-0000-0000-0004-000000000005', 'ASSOCIATION_MANAGE',  'Create, update, activate, suspend, or archive associations'),
    ('00000000-0000-0000-0004-000000000006', 'AUDIT_READ',          'Read redacted audit logs within scope')
ON CONFLICT (code) DO NOTHING;

-- 6. Role -> Permission mappings
INSERT INTO role_permissions (role_id, permission_id) VALUES
    -- STUDENT: can read associations & apply for membership
    ('00000000-0000-0000-0003-000000000001', '00000000-0000-0000-0004-000000000002'),
    ('00000000-0000-0000-0003-000000000001', '00000000-0000-0000-0004-000000000004'),
    -- COMMITTEE_MEMBER: can view members & association
    ('00000000-0000-0000-0003-000000000002', '00000000-0000-0000-0004-000000000001'),
    ('00000000-0000-0000-0003-000000000002', '00000000-0000-0000-0004-000000000004'),
    -- ASSOCIATION_ADMIN: can view/decide members & view scoped audit logs
    ('00000000-0000-0000-0003-000000000003', '00000000-0000-0000-0004-000000000001'),
    ('00000000-0000-0000-0003-000000000003', '00000000-0000-0000-0004-000000000003'),
    ('00000000-0000-0000-0003-000000000003', '00000000-0000-0000-0004-000000000004'),
    ('00000000-0000-0000-0003-000000000003', '00000000-0000-0000-0004-000000000006'),
    -- CENTRAL_ADMIN: university-wide read, decide, manage associations, audit
    ('00000000-0000-0000-0003-000000000004', '00000000-0000-0000-0004-000000000001'),
    ('00000000-0000-0000-0003-000000000004', '00000000-0000-0000-0004-000000000003'),
    ('00000000-0000-0000-0003-000000000004', '00000000-0000-0000-0004-000000000004'),
    ('00000000-0000-0000-0003-000000000004', '00000000-0000-0000-0004-000000000005'),
    ('00000000-0000-0000-0003-000000000004', '00000000-0000-0000-0004-000000000006'),
    -- SUPER_ADMIN: full permissions (still audited)
    ('00000000-0000-0000-0003-000000000005', '00000000-0000-0000-0004-000000000001'),
    ('00000000-0000-0000-0003-000000000005', '00000000-0000-0000-0004-000000000002'),
    ('00000000-0000-0000-0003-000000000005', '00000000-0000-0000-0004-000000000003'),
    ('00000000-0000-0000-0003-000000000005', '00000000-0000-0000-0004-000000000004'),
    ('00000000-0000-0000-0003-000000000005', '00000000-0000-0000-0004-000000000005'),
    ('00000000-0000-0000-0003-000000000005', '00000000-0000-0000-0004-000000000006')
ON CONFLICT DO NOTHING;
