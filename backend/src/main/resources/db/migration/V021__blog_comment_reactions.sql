-- V021: Blog Comment Reactions (Like / Dislike toggle per user)

CREATE TABLE IF NOT EXISTS blog_comment_reactions (
    comment_id  UUID        NOT NULL REFERENCES blog_comments(id) ON DELETE CASCADE,
    user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reaction    VARCHAR(10) NOT NULL CHECK (reaction IN ('LIKE', 'DISLIKE')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (comment_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_blog_comment_reactions_comment
    ON blog_comment_reactions (comment_id);
