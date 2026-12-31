-- V001: Core University and Geography Tables
-- Conventions: UUID PKs, timestamptz UTC, explicit constraints.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE universities (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(160) NOT NULL,
    slug        VARCHAR(80)  NOT NULL UNIQUE,
    status      VARCHAR(24)  NOT NULL DEFAULT 'ACTIVE'
                    CHECK (status IN ('ACTIVE', 'INACTIVE', 'ARCHIVED')),
    timezone    VARCHAR(64)  NOT NULL DEFAULT 'Asia/Dhaka',
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE geo_areas (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id   UUID REFERENCES geo_areas(id) ON DELETE RESTRICT,
    kind        VARCHAR(24)  NOT NULL
                    CHECK (kind IN ('DIVISION', 'DISTRICT', 'UPAZILA')),
    code        VARCHAR(32)  NOT NULL UNIQUE,
    name_en     VARCHAR(120) NOT NULL,
    name_bn     VARCHAR(120),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE INDEX idx_geo_areas_kind_parent ON geo_areas (kind, parent_id);
