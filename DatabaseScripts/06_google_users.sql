-- Google తో ప్రవేశం (ఐచ్ఛికం) — api/_users.py మొదటిసారి తనంతట తానే ఈ tables తయారు చేస్తుంది.
-- చేతితో కావాలంటే Neon SQL editor లో ఇది నడపండి. Password లు ఇక్కడ ఉండవు.
-- గోప్యత: Google ఇచ్చే పేరు, email, బొమ్మ link మాత్రమే. వాడుకరి "నా ఖాతా తొలగించు" నొక్కితే
-- app_users వరుస తొలగుతుంది; ON DELETE CASCADE తో ప్రవేశాల చరిత్ర, sessions కూడా.

CREATE TABLE IF NOT EXISTS app_users (
    user_id        BIGSERIAL PRIMARY KEY,
    google_sub     VARCHAR(64) NOT NULL UNIQUE,      -- Google ఖాతా సంఖ్య (మారదు)
    email          VARCHAR(320) NOT NULL,
    name           VARCHAR(200),
    picture_url    VARCHAR(1000),
    is_active      BOOLEAN NOT NULL DEFAULT TRUE,
    login_count    INTEGER NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),  -- మొదటి ప్రవేశం
    last_login_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_app_users_last_login ON app_users (last_login_at DESC);

-- ప్రతి ప్రవేశం ఒక వరుస (ఎప్పుడు, ఏ పరికరం: phone / tablet / desktop)
CREATE TABLE IF NOT EXISTS app_user_logins (
    login_id      BIGSERIAL PRIMARY KEY,
    user_id       BIGINT NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
    logged_in_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    device        VARCHAR(10),
    is_admin      BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS ix_app_user_logins_time ON app_user_logins (logged_in_at DESC);

-- browser cookie లోని token యొక్క SHA-256 మాత్రమే (token కాదు)
CREATE TABLE IF NOT EXISTS app_user_sessions (
    token_hash    CHAR(64) PRIMARY KEY,
    user_id       BIGINT NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at    TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_app_user_sessions_expiry ON app_user_sessions (expires_at);
