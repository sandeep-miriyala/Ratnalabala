-- Single-owner admin login and revocable browser sessions.
-- On first login, api/main.py seeds one salted PBKDF2 hash from ADMIN_INITIAL_PASSWORD.
-- Never insert plaintext passwords.

CREATE TABLE IF NOT EXISTS admin_users (
    username         VARCHAR(32) PRIMARY KEY,
    password_salt    BYTEA NOT NULL,
    password_hash    BYTEA NOT NULL,
    hash_iterations  INTEGER NOT NULL CHECK (hash_iterations >= 300000),
    is_active        BOOLEAN NOT NULL DEFAULT TRUE,
    failed_attempts  INTEGER NOT NULL DEFAULT 0,
    locked_until     TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash     CHAR(64) PRIMARY KEY,
    username       VARCHAR(32) NOT NULL REFERENCES admin_users(username) ON DELETE CASCADE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at     TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_admin_sessions_expiry ON admin_sessions (expires_at);
