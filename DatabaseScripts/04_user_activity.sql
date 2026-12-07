-- ================================================================
-- వినియోగదారుల కార్యకలాపాలు (user activity)
-- api/_activity.py ఇక్కడ నమోదు చేస్తుంది.
-- వ్యక్తిగత వివరాలు (పేరు, email, IP) ఏవీ లేవు.
-- ================================================================

CREATE TABLE IF NOT EXISTS user_activity (
    activity_id  BIGSERIAL     PRIMARY KEY,
    session_id   VARCHAR(64)   NOT NULL,          -- ప్రతి సందర్శనకు యాదృచ్ఛికం
    event_name   VARCHAR(40)   NOT NULL,          -- ఉదా: page_view, speak, pdf_export
    page_path    VARCHAR(300),                    -- ఉదా: /aksharamala
    letter       VARCHAR(20),                     -- ఉదా: క
    detail       VARCHAR(200),                    -- ఉదా: male / server / grid
    success      BOOLEAN,                         -- ఉదా: పలకడం సరైందా
    device       VARCHAR(10),                     -- phone / tablet / desktop
    language     VARCHAR(20),                     -- ఉదా: te-IN
    client_time  TIMESTAMPTZ,                     -- బ్రౌజర్ సమయం
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_user_activity_created ON user_activity (created_at);
CREATE INDEX IF NOT EXISTS ix_user_activity_event   ON user_activity (event_name, created_at);
CREATE INDEX IF NOT EXISTS ix_user_activity_page    ON user_activity (page_path, created_at);

-- పాతవి శుభ్రం (ఐచ్ఛికం — నెలకోసారి): 180 రోజుల కంటే పాతవి తీసేయడం
-- Obsolete: retention is 90 days; do not run this 180-day example.

-- త్వరిత సారాంశం (Neon console లో నడపవచ్చు)
-- SELECT event_name, COUNT(*) FROM user_activity
-- WHERE created_at >= NOW() - INTERVAL '7 days'
-- GROUP BY event_name ORDER BY 2 DESC;

CREATE TABLE IF NOT EXISTS user_sessions (
    session_id       VARCHAR(64) PRIMARY KEY,
    started_at       TIMESTAMPTZ NOT NULL,
    last_seen_at     TIMESTAMPTZ NOT NULL,
    ended_at         TIMESTAMPTZ,
    duration_seconds INTEGER,
    page_views       INTEGER NOT NULL DEFAULT 0,
    first_page       VARCHAR(300),
    last_page        VARCHAR(300),
    device           VARCHAR(10),
    language         VARCHAR(20)
);

CREATE INDEX IF NOT EXISTS ix_user_sessions_started ON user_sessions (started_at);

-- Daily Vercel Cron calls /api/main?endpoint=activity_prune with Authorization: Bearer CRON_SECRET.
-- It deletes activity and sessions older than 90 days, and expired admin sessions after 30 days.
-- Manual cleanup, if needed:
-- DELETE FROM user_activity WHERE created_at < NOW() - INTERVAL '90 days';
-- DELETE FROM user_sessions WHERE started_at < NOW() - INTERVAL '90 days';