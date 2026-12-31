-- V012: Admin-controlled association membership intake window
-- Allows each association's own admin (or Central/Super Admin) to open or close new member applications.
ALTER TABLE associations
    ADD COLUMN membership_open BOOLEAN NOT NULL DEFAULT TRUE;
