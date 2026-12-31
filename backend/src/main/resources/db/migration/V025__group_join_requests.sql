-- V025: Persistent table for official external group join requests (WhatsApp / Facebook / Telegram)
CREATE TABLE IF NOT EXISTS external_group_join_requests (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_link_id UUID NOT NULL REFERENCES external_group_links(id) ON DELETE CASCADE,
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status        VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                  CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    decided_by    UUID REFERENCES users(id) ON DELETE SET NULL,
    decided_at    TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (group_link_id, user_id)
);

CREATE INDEX IF NOT EXISTS ix_ext_group_join_status
    ON external_group_join_requests (group_link_id, status, created_at DESC);
