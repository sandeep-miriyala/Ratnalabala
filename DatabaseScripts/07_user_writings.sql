-- పాఠకుల రచనలు (వ్యాసం, కథ, కవిత, పుస్తకం) — పుస్తకమాల "మీ రచనలు"
-- api/_writings.py మొదటిసారి నడిచినప్పుడు ఈ table తనంతట తానే తయారవుతుంది; ఇది చూడటానికి / చేతితో నడపడానికి మాత్రమే.
-- app_users (06_google_users.sql) ముందు ఉండాలి. ఖాతా తొలగిస్తే రచనలూ పోతాయి (ON DELETE CASCADE).

CREATE TABLE IF NOT EXISTS app_user_writings (
    writing_id   BIGSERIAL PRIMARY KEY,
    user_id      BIGINT NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
    title        VARCHAR(150) NOT NULL,
    kind         VARCHAR(10) NOT NULL DEFAULT 'vyasam',   -- vyasam / katha / kavita / pustakam / itara
    author       VARCHAR(100),                            -- చూపే రచయిత పేరు
    body         TEXT NOT NULL DEFAULT '',                -- పాఠం (60,000 అక్షరాల లోపు); PDF మాత్రమే అయితే ఖాళీ
    pdf          BYTEA,                                   -- ఐచ్ఛికం, 2.5 MB లోపు
    status       VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    admin_note   VARCHAR(300),                            -- రచయితకు admin మాట
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS ix_app_user_writings_status ON app_user_writings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_app_user_writings_user ON app_user_writings (user_id, created_at DESC);

-- ఆగినవి:   SELECT writing_id, title, author, created_at FROM app_user_writings WHERE status = 'pending' ORDER BY created_at;
