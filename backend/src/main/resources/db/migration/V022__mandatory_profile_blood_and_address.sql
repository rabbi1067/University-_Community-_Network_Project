-- V022: Mandatory Blood Group & Present Address (7-day grace period enforcement for ALL profiles)

ALTER TABLE student_profiles
    ADD COLUMN IF NOT EXISTS blood_group          VARCHAR(6)
        CHECK (blood_group IS NULL OR blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    ADD COLUMN IF NOT EXISTS present_address      VARCHAR(300),
    ADD COLUMN IF NOT EXISTS department_name      VARCHAR(120),
    ADD COLUMN IF NOT EXISTS batch_label          VARCHAR(40),
    ADD COLUMN IF NOT EXISTS profile_completed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_student_profiles_blood_group
    ON student_profiles (blood_group)
    WHERE blood_group IS NOT NULL;
