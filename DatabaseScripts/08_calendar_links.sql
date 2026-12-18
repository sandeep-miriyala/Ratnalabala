-- "మన తిథులు" Google Calendar ఏకీకరణ (ఐచ్ఛికం) — api/_users.py (ensure_cal_schema) మొదటిసారి
-- తనంతట తానే ఈ table తయారు చేస్తుంది. చేతితో కావాలంటే Neon SQL editor లో ఇది నడపండి.
-- గోప్యత: refresh_token ఎప్పుడూ plain text గా దాచము — AES-256-GCM encrypt (CALENDAR_TOKEN_ENC_KEY
-- తో) చేసిందే ఇక్కడ. వాడుకరి డిస్కనెక్ట్ చేసినా, "నా ఖాతా తొలగించు" నొక్కినా (ON DELETE CASCADE తో)
-- ఈ వరుస పూర్తిగా తొలగుతుంది.

CREATE TABLE IF NOT EXISTS app_calendar_links (
    link_id            BIGSERIAL PRIMARY KEY,
    user_id            BIGINT NOT NULL UNIQUE REFERENCES app_users(user_id) ON DELETE CASCADE,
    google_calendar_id VARCHAR(300) NOT NULL,   -- Google ఇచ్చిన విడి ("రత్నాలబాల పంచాంగం") calendar id
    refresh_token_enc  TEXT NOT NULL,            -- AES-256-GCM encrypted — ఇక్కడ ఎప్పుడూ plain text రాదు
    city               VARCHAR(100) NOT NULL DEFAULT 'హైదరాబాద్',
    lat                DOUBLE PRECISION NOT NULL DEFAULT 17.385,
    lng                DOUBLE PRECISION NOT NULL DEFAULT 78.486,
    tz                 VARCHAR(60) NOT NULL DEFAULT 'Asia/Kolkata',
    synced_until       DATE,                     -- రోలింగ్ విండో ఎంతవరకు పంపామో (app/api/panchangam-calendar-sync)
    last_sync_error    TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_app_calendar_links_user ON app_calendar_links (user_id);
