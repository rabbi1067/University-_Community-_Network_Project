-- V017: Rich details for Events (guests, highlights) and Campaigns (donation instructions)

ALTER TABLE events
    ADD COLUMN IF NOT EXISTS guests     VARCHAR(600),
    ADD COLUMN IF NOT EXISTS highlights VARCHAR(600);

ALTER TABLE campaigns
    ADD COLUMN IF NOT EXISTS service_area  VARCHAR(160),
    ADD COLUMN IF NOT EXISTS donation_info VARCHAR(1000);
