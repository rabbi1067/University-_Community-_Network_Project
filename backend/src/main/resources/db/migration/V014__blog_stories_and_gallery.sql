-- V014: Blog, Photo Stories & Event Memories (picnics, past events, welfare campaigns)

CREATE TABLE blog_posts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id   UUID         NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
    association_id  UUID REFERENCES associations(id) ON DELETE SET NULL,
    author_id       UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    category        VARCHAR(32)  NOT NULL DEFAULT 'EVENT'
                        CHECK (category IN ('PICNIC', 'EVENT', 'CAMPAIGN', 'CULTURAL', 'OTHER')),
    title           VARCHAR(200) NOT NULL,
    caption         TEXT         NOT NULL,
    event_date      DATE,
    location        VARCHAR(200),
    cover_image_url TEXT,
    status          VARCHAR(24)  NOT NULL DEFAULT 'PUBLISHED'
                        CHECK (status IN ('PUBLISHED', 'ARCHIVED')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_blog_posts_pub ON blog_posts (university_id, status, created_at DESC);
CREATE INDEX idx_blog_posts_cat ON blog_posts (category, event_date DESC);

CREATE TABLE blog_likes (
    post_id    UUID        NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
    user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (post_id, user_id)
);

CREATE TABLE blog_comments (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id    UUID        NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
    author_id  UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    body       TEXT        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_blog_comments_post ON blog_comments (post_id, created_at ASC);
