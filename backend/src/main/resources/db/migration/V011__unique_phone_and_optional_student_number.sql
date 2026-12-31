-- V011: Registration uses unique normalized phone number instead of requiring student ID.
-- Guarantees ZERO duplicate accounts by email (users.normalized_email UNIQUE)
-- AND ZERO duplicate accounts by phone (uq_student_profiles_phone).

ALTER TABLE student_profiles
    ALTER COLUMN student_number DROP NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_student_profiles_phone
    ON student_profiles (phone)
    WHERE phone IS NOT NULL AND phone <> '';
