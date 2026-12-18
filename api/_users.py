# ==================================================================
# api/_users.py — Google తో ప్రవేశం (ఐచ్ఛికం) + database లో నమోదు
#
# ఎలా పనిచేస్తుంది (popup లేదు, బయటి script లేదు — Android యాప్‌లోనూ పనిచేస్తుంది):
#   1. "Google తో ప్రవేశించండి" → /api/auth/google/start
#      → state, nonce cookie లో పెట్టి Google పేజీకి పంపుతాం.
#   2. Google → /api/auth/google (POST, id_token) — state, nonce సరిచూసి,
#      Google నుంచే token నిజమో కాదో (tokeninfo) అడిగి తెలుసుకుంటాం.
#   3. app_users లో వ్యక్తి (కొత్తవారైతే చేర్చి), app_user_logins లో ప్రతి ప్రవేశం,
#      app_user_sessions లో ఒక రహస్య token (hash మాత్రమే) → HttpOnly cookie.
#   ADMIN_GOOGLE_EMAILS లో ఉన్న email అయితే admin dashboard కూడా తెరుచుకుంటుంది.
#
# గోప్యత: Google ఇచ్చే పేరు, email, బొమ్మ link మాత్రమే. password లు లేవు.
#   వాడుకరి ఎప్పుడైనా "నా ఖాతా తొలగించు" నొక్కితే అన్నీ పూర్తిగా తొలగుతాయి.
#   ప్రవేశం ఐచ్ఛికం: లాగిన్ లేకుండానే site మొత్తం పనిచేస్తుంది.
#
# Vercel Environment Variables (మీరే పెట్టండి):
#   GOOGLE_CLIENT_ID      Google Cloud → APIs & Services → Credentials → OAuth client ID (Web)
#                         Authorized redirect URI: https://<మీ site>/api/auth/google
#   ADMIN_GOOGLE_EMAILS   (ఐచ్ఛికం) admin గా ప్రవేశించే Gmail లు, కామాతో
#
# "_" తో మొదలవుతుంది → Vercel దీన్ని వేరే function గా చేయదు; main.py వాడుతుంది.
#
# ──────────────────────────────────────────────────────────────────────────
# "మన తిథులు" Google Calendar ఏకీకరణ (ఐచ్ఛికం, ఈ ఫైల్ చివర్లో) — పైది గుర్తింపు
# మాత్రమే (id_token flow); ఇది వేరే, నిజమైన OAuth authorization-code flow:
# వాడుకరి సొంత Google Calendar లో event లు రాయాలంటే access_type=offline తో
# refresh_token కావాలి, client_secret తో మార్చుకోవాలి. ఎలా పనిచేస్తుంది:
#   1. వాడుకరి ముందే పైని id_token flow తో ప్రవేశించి ఉండాలి (rb_user cookie).
#      "నా Google Calendar లో తిథులు చేర్చండి" → /api/auth/calendar/start
#      → state cookie (ఇందులో user_id బంధించి) → Google consent పేజీ (calendar.events scope).
#   2. Google → /api/auth/calendar/callback (GET, ?code=...&state=...)
#      → code ను access_token + refresh_token కోసం మార్చుకుంటాం,
#      → ఒక కొత్త విడి Calendar సృష్టించి ("రత్నాలబాల పంచాంగం"),
#      → refresh_token ను AES-256-GCM encrypt చేసి app_calendar_links లో దాస్తాం.
#   3. ప్రతి రోజు ఒక Vercel Cron (vercel.json) → app/api/panchangam-calendar-sync
#      (Node/TypeScript route, lib/panchangam/engine.ts లెక్కలతో) ఈ పట్టిక చదివి,
#      రాబోయే 45 రోజుల తిథులు ప్రతి వాడుకరి క్యాలెండర్‌లో upsert చేస్తుంది.
#   4. "డిస్కనెక్ట్" → Google వద్ద token revoke + ఈ పట్టికలో వరుస తొలగింపు
#      (లేదా "నా ఖాతా తొలగించు" నొక్కినా ON DELETE CASCADE తో ఇది కూడా పోతుంది).
#
# కొత్త Environment Variables:
#   GOOGLE_CLIENT_SECRET     Google Cloud → Credentials → అదే OAuth client → Client secret
#                            (పైని id_token flow కి అక్కర్లేదు, దీనికే కావాలి)
#   CALENDAR_TOKEN_ENC_KEY   32 byte key, base64. తయారీ: python3 -c
#                            "import secrets,base64;print(base64.b64encode(secrets.token_bytes(32)).decode())"
#   CRON_SECRET              (ఇప్పటికే ఉంది) — sync route ను Vercel Cron మాత్రమే పిలవగలదు
#
# Google Cloud Console లో మీరే చేయాల్సినవి (code తో సాధ్యం కాదు):
#   1. అదే ప్రాజెక్ట్‌లో "Google Calendar API" ని ఎనేబుల్ చేయండి.
#   2. OAuth consent screen → Scopes → జోడించండి: https://www.googleapis.com/auth/calendar.events
#      (ఇది "sensitive scope" — Google verification review కావాలి: privacy policy URL
#      (/privacy ఇప్పటికే ఉంది), scope justification, ఒక చిన్న demo వీడియో. కొన్ని రోజులు పట్టొచ్చు.)
#   3. సమీక్ష పూర్తయ్యేలోపు: అదే consent screen లో "Test users" కింద మీ, మీ మిత్రుల Gmail లు
#      చేర్చండి — వాళ్ళు వెంటనే వాడొచ్చు (ఒక హెచ్చరిక పేజీ చూసి "Continue" నొక్కితే).
#   4. Authorized redirect URI జోడించండి: https://<మీ site>/api/auth/calendar/callback
# ==================================================================

from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import secrets
import time
from typing import Any
from urllib.parse import quote, unquote, urlencode

import httpx
import psycopg
from psycopg.rows import dict_row

DB_URL = os.environ.get("NEON_DATABASE_URL", "")

USER_COOKIE = "rb_user"
OAUTH_COOKIE = "rb_g_oauth"
USER_SESSION_DAYS = 30
OAUTH_COOKIE_SECONDS = 600
TOKEN_RE = re.compile(r"^[A-Za-z0-9_-]{40,64}$")
STATE_RE = re.compile(r"^[A-Za-z0-9_-]{20,64}$")
GOOGLE_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}
GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo"
CALLBACK_PATH = "/api/auth/google"

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS app_users (
    user_id        BIGSERIAL PRIMARY KEY,
    google_sub     VARCHAR(64) NOT NULL UNIQUE,
    email          VARCHAR(320) NOT NULL,
    name           VARCHAR(200),
    picture_url    VARCHAR(1000),
    is_active      BOOLEAN NOT NULL DEFAULT TRUE,
    login_count    INTEGER NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_login_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_app_users_last_login ON app_users (last_login_at DESC);
CREATE TABLE IF NOT EXISTS app_user_logins (
    login_id      BIGSERIAL PRIMARY KEY,
    user_id       BIGINT NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
    logged_in_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    device        VARCHAR(10),
    is_admin      BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS ix_app_user_logins_time ON app_user_logins (logged_in_at DESC);
CREATE TABLE IF NOT EXISTS app_user_sessions (
    token_hash    CHAR(64) PRIMARY KEY,
    user_id       BIGINT NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at    TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_app_user_sessions_expiry ON app_user_sessions (expires_at);
-- పేరు విడిగా, నా settings, నా ఫోటో (పాత tables కూ తనంతట తామే చేరతాయి)
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS first_name VARCHAR(100);
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS last_name VARCHAR(100);
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS settings JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS photo BYTEA;
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS photo_type VARCHAR(20);
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS photo_updated_at TIMESTAMPTZ;
-- ఆటల నక్షత్రాలు, నా చదువు — ఫోన్ మారినా పోకుండా (save_progress లో కలిపి దాస్తాం)
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS progress JSONB NOT NULL DEFAULT '{}'::jsonb;
-- వాడుకరులు పంపే పదం బొమ్మలు: admin ఆమోదించాకే site లోకి (public/words)
CREATE TABLE IF NOT EXISTS app_user_pictures (
    picture_id   BIGSERIAL PRIMARY KEY,
    user_id      BIGINT NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
    word         VARCHAR(60) NOT NULL,
    image        BYTEA NOT NULL,
    image_type   VARCHAR(20) NOT NULL,
    status       VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS ix_app_user_pictures_status ON app_user_pictures (status, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_app_user_pictures_user ON app_user_pictures (user_id, created_at DESC);
"""

_schema_ready = False


def log(message: str) -> None:
    print(f"[Ratnalabala] [Google login] {message}")


def client_id() -> str:
    return os.environ.get("GOOGLE_CLIENT_ID", "").strip()


def enabled() -> bool:
    return bool(client_id() and DB_URL)


def admin_emails() -> set[str]:
    return {e.strip().lower() for e in os.environ.get("ADMIN_GOOGLE_EMAILS", "").split(",") if e.strip()}


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("ascii")).hexdigest()


def ensure_schema(cursor) -> None:
    """మొదటిసారి మాత్రమే tables తయారు (DatabaseScripts/06_google_users.sql లోనూ ఇదే)."""
    global _schema_ready
    if not _schema_ready:
        cursor.execute(SCHEMA_SQL)
        _schema_ready = True


def safe_next(path: str | None) -> str:
    """లోపలికి వచ్చాక తిరిగి వెళ్ళే పేజీ — ఈ site లోని path మాత్రమే (వేరే site కి కాదు)."""
    p = (path or "/").strip()
    if not p.startswith("/") or p.startswith("//") or "\\" in p or len(p) > 300 or re.search(r"[\x00-\x1f]", p):
        return "/"
    return p


def device_of(user_agent: str) -> str:
    ua = (user_agent or "").lower()
    if "ipad" in ua or "tablet" in ua:
        return "tablet"
    if "mobi" in ua or "android" in ua or "iphone" in ua:
        return "phone"
    return "desktop"


# ── 1. మొదలు: Google పేజీకి ─────────────────────────────────────────────

def start(host: str, next_path: str) -> tuple[str, str]:
    """(Google URL, Set-Cookie). host = site address (x-forwarded-host)."""
    state = secrets.token_urlsafe(24)
    nonce = secrets.token_urlsafe(24)
    redirect_uri = f"https://{host}{CALLBACK_PATH}"
    params = {
        "client_id": client_id(),
        "redirect_uri": redirect_uri,
        "response_type": "id_token",
        "response_mode": "form_post",
        "scope": "openid email profile",
        "state": state,
        "nonce": nonce,
        "prompt": "select_account",
    }
    # Google POST చేసేటప్పుడు ఈ cookie రావాలి (వేరే site నుంచి POST) → SameSite=None; Secure
    cookie = (
        f"{OAUTH_COOKIE}={state}.{nonce}.{quote(safe_next(next_path), safe='')}; Path=/; HttpOnly; "
        f"Secure; SameSite=None; Max-Age={OAUTH_COOKIE_SECONDS}"
    )
    return f"{GOOGLE_AUTH_URL}?{urlencode(params)}", cookie


def read_oauth_cookie(value: str) -> tuple[str, str, str] | None:
    parts = (value or "").split(".", 2)
    if len(parts) != 3 or not STATE_RE.fullmatch(parts[0]) or not STATE_RE.fullmatch(parts[1]):
        return None
    return parts[0], parts[1], safe_next(unquote(parts[2]))


# ── 2. Google నుంచి తిరిగి: token సరిచూడడం ──────────────────────────────

def check_claims(claims: dict[str, Any], nonce: str, now: float | None = None) -> str | None:
    """సరైన token అయితే None; లేకపోతే కారణం."""
    now = time.time() if now is None else now
    if claims.get("aud") != client_id():
        return "aud"
    if claims.get("iss") not in GOOGLE_ISSUERS:
        return "iss"
    try:
        if int(claims.get("exp", 0)) < now:
            return "expired"
    except (TypeError, ValueError):
        return "exp"
    if str(claims.get("email_verified", "")).lower() != "true":
        return "email_not_verified"
    if not secrets.compare_digest(str(claims.get("nonce", "")), nonce):
        return "nonce"
    if not re.fullmatch(r"\d{1,64}", str(claims.get("sub", ""))) or "@" not in str(claims.get("email", "")):
        return "claims"
    return None


def verify_id_token(id_token: str, nonce: str) -> dict[str, Any] | None:
    if not id_token or len(id_token) > 4096:
        return None
    try:
        with httpx.Client(timeout=8) as client:
            res = client.get(GOOGLE_TOKENINFO_URL, params={"id_token": id_token})
        if res.status_code != 200:
            log(f"tokeninfo rejected ({res.status_code})")
            return None
        claims = res.json()
    except (httpx.HTTPError, ValueError) as error:
        log(f"tokeninfo failed: {type(error).__name__}")
        return None
    problem = check_claims(claims, nonce)
    if problem:
        log(f"token check failed: {problem}")
        return None
    return claims


def save_login(claims: dict[str, Any], device: str) -> tuple[str, dict[str, Any], bool]:
    """వ్యక్తిని నమోదు చేసి session token, user, is_admin ఇస్తుంది."""
    email = str(claims["email"]).strip().lower()[:320]
    name = str(claims.get("name") or email.split("@")[0])[:200]
    first = str(claims.get("given_name") or name.split(" ")[0])[:100]
    last = str(claims.get("family_name") or "")[:100] or None
    picture = str(claims.get("picture") or "")[:1000]
    if not picture.startswith("https://"):
        picture = ""
    is_admin = email in admin_emails()
    token = secrets.token_urlsafe(32)
    with psycopg.connect(DB_URL, connect_timeout=8, row_factory=dict_row) as conn:
        with conn.cursor() as cursor:
            ensure_schema(cursor)
            cursor.execute(
                """
                INSERT INTO app_users (google_sub, email, name, first_name, last_name, picture_url, login_count, last_login_at)
                VALUES (%s, %s, %s, %s, %s, %s, 1, NOW())
                ON CONFLICT (google_sub) DO UPDATE
                   SET email = EXCLUDED.email, name = EXCLUDED.name, first_name = EXCLUDED.first_name,
                       last_name = EXCLUDED.last_name, picture_url = EXCLUDED.picture_url,
                       login_count = app_users.login_count + 1, last_login_at = NOW(), is_active = TRUE
                RETURNING user_id, email, name, picture_url, login_count, created_at::text AS created_at
                """,
                (str(claims["sub"]), email, name, first, last, picture or None),
            )
            user = dict(cursor.fetchone())
            cursor.execute(
                "INSERT INTO app_user_logins (user_id, device, is_admin) VALUES (%s, %s, %s)",
                (user["user_id"], device, is_admin),
            )
            cursor.execute(
                """
                INSERT INTO app_user_sessions (token_hash, user_id, expires_at)
                VALUES (%s, %s, NOW() + make_interval(days => %s))
                """,
                (token_digest(token), user["user_id"], USER_SESSION_DAYS),
            )
            cursor.execute("DELETE FROM app_user_sessions WHERE expires_at < NOW() - INTERVAL '7 days'")
    return token, user, is_admin


def user_cookie(token: str, max_age: int, secure: bool) -> str:
    return f"{USER_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={max_age}" + ("; Secure" if secure else "")


def clear_oauth_cookie() -> str:
    return f"{OAUTH_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0"


# ── 3. ఎవరు లోపల ఉన్నారు / బయటకు / ఖాతా తొలగింపు ─────────────────────────

def _public(user: dict[str, Any]) -> dict[str, Any]:
    photo_v = user.get("photo_v")
    return {
        "name": user.get("name") or "",
        "first_name": user.get("first_name") or "",
        "last_name": user.get("last_name") or "",
        "email": user.get("email") or "",
        # మనం upload చేసిన ఫోటో ఉంటే అదే; లేకపోతే Google బొమ్మ
        "picture": f"/api/main?endpoint=user_photo&v={photo_v}" if photo_v else (user.get("picture_url") or ""),
        "has_photo": bool(photo_v),
        "since": user.get("created_at") or "",
        "logins": user.get("login_count") or 0,
        "settings": user.get("settings") or {},
    }


USER_FIELDS = """u.user_id, u.email, u.name, u.first_name, u.last_name, u.picture_url, u.login_count,
    u.created_at::text AS created_at, u.settings,
    CASE WHEN u.photo IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM u.photo_updated_at)::bigint END AS photo_v"""


def _user_by_token(cursor, token: str) -> dict[str, Any] | None:
    """cookie token → వాడుకరి (చెల్లుబాటు అయితే). cursor dict_row తో ఉండాలి."""
    if not token or not TOKEN_RE.fullmatch(token):
        return None
    ensure_schema(cursor)
    cursor.execute(
        f"""
        SELECT {USER_FIELDS}
        FROM app_user_sessions s JOIN app_users u ON u.user_id = s.user_id
        WHERE s.token_hash = %s AND s.expires_at > NOW() AND u.is_active
        """,
        (token_digest(token),),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def user_for_token(token: str) -> dict[str, Any] | None:
    """cookie token → {user_id, email, name} (చెల్లుబాటు అయితే). ఇతర మాడ్యూల్స్ (ఉదా. _calendar.py) కోసం."""
    if not enabled() or not token or not TOKEN_RE.fullmatch(token):
        return None
    try:
        with psycopg.connect(DB_URL, connect_timeout=5, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                row = _user_by_token(cursor, token)
                return {"user_id": row["user_id"], "email": row["email"], "name": row["name"]} if row else None
    except psycopg.Error as error:
        log(f"user_for_token failed: {type(error).__name__}")
        return None


def me(token: str) -> dict[str, Any]:
    base: dict[str, Any] = {"enabled": enabled(), "user": None}
    if not base["enabled"] or not token or not TOKEN_RE.fullmatch(token):
        return base
    try:
        with psycopg.connect(DB_URL, connect_timeout=5, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                row = _user_by_token(cursor, token)
                if row:
                    cursor.execute("UPDATE app_user_sessions SET last_seen_at = NOW() WHERE token_hash = %s", (token_digest(token),))
                    base["user"] = _public(row)
    except psycopg.Error as error:
        log(f"me failed: {type(error).__name__}")
    return base


def logout(token: str) -> None:
    if not DB_URL or not token or not TOKEN_RE.fullmatch(token):
        return
    try:
        with psycopg.connect(DB_URL, connect_timeout=5) as conn:
            with conn.cursor() as cursor:
                cursor.execute("DELETE FROM app_user_sessions WHERE token_hash = %s", (token_digest(token),))
    except psycopg.Error as error:
        log(f"logout failed: {type(error).__name__}")


def delete_account(token: str) -> bool:
    """వాడుకరి కోరితే: ఖాతా, ప్రవేశాల చరిత్ర, sessions — అన్నీ పూర్తిగా."""
    if not DB_URL or not token or not TOKEN_RE.fullmatch(token):
        return False
    try:
        with psycopg.connect(DB_URL, connect_timeout=5) as conn:
            with conn.cursor() as cursor:
                cursor.execute(
                    """
                    DELETE FROM app_users WHERE user_id = (
                        SELECT user_id FROM app_user_sessions WHERE token_hash = %s AND expires_at > NOW()
                    )
                    """,
                    (token_digest(token),),
                )
                return cursor.rowcount > 0
    except psycopg.Error as error:
        log(f"delete failed: {type(error).__name__}")
        return False


# ── 4. Admin dashboard కోసం ──────────────────────────────────────────────

def admin_summary(cursor, days: int) -> dict[str, Any]:
    ensure_schema(cursor)
    cursor.execute(
        """
        SELECT (SELECT COUNT(*) FROM app_users) AS users,
               (SELECT COUNT(*) FROM app_users WHERE created_at >= NOW() - make_interval(days => %s)) AS new_users,
               (SELECT COUNT(*) FROM app_user_logins WHERE logged_in_at >= NOW() - make_interval(days => %s)) AS logins,
               (SELECT COUNT(DISTINCT user_id) FROM app_user_logins WHERE logged_in_at >= NOW() - make_interval(days => %s)) AS active_users
        """,
        (days, days, days),
    )
    summary = dict(cursor.fetchone())
    cursor.execute(
        """
        SELECT user_id, first_name, last_name, name, email, login_count, created_at::text AS created_at, last_login_at::text AS last_login_at,
               (photo IS NOT NULL) AS has_photo,
               (SELECT COUNT(*) FROM app_user_pictures p WHERE p.user_id = u.user_id) AS pictures,
               (SELECT device FROM app_user_logins l WHERE l.user_id = u.user_id ORDER BY logged_in_at DESC LIMIT 1) AS device
        FROM app_users u ORDER BY last_login_at DESC LIMIT 500
        """
    )
    recent = [dict(r) for r in cursor.fetchall()]
    cursor.execute(
        """
        SELECT p.picture_id, p.word, p.status, p.created_at::text AS created_at, length(p.image) AS bytes,
               u.email, COALESCE(NULLIF(TRIM(CONCAT(u.first_name, ' ', u.last_name)), ''), u.name) AS sender
        FROM app_user_pictures p JOIN app_users u ON u.user_id = p.user_id
        ORDER BY (p.status = 'pending') DESC, p.created_at DESC LIMIT 200
        """
    )
    pictures = [dict(r) for r in cursor.fetchall()]
    cursor.execute("SELECT COUNT(*) AS n FROM app_user_pictures WHERE status = 'pending'")
    summary["pending_pictures"] = cursor.fetchone()["n"]
    return {"user_summary": summary, "recent_users": recent, "user_pictures": pictures}


# ── 5. నా పేజీ: ఫోటో, settings, పదం బొమ్మలు ────────────────────────────────

IMAGE_MAX_BYTES = 300_000  # browser లోనే చిన్నదిగా చేసి (≤ 512px webp) పంపుతాం
PICTURES_PER_DAY = 20
WORD_RE = re.compile(r"^[\u0C00-\u0C7F\u200C\u200D ]{1,40}$")  # తెలుగు అక్షరాలు, ఖాళీ మాత్రమే
FONT_VALUE_RE = re.compile(r"^[\w .()-]{1,80}$")


def image_type(data: bytes) -> str | None:
    """ఫైల్ మొదటి bytes చూసి నిజమైన బొమ్మేనా అని (పేరు / header నమ్మకుండా)."""
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    return None


def decode_image(value: Any) -> tuple[bytes, str] | None:
    """'data:image/webp;base64,....' → (bytes, type). పెద్దవి, బొమ్మ కానివి None."""
    import base64
    import binascii

    if not isinstance(value, str) or len(value) > IMAGE_MAX_BYTES * 4 // 3 + 100:
        return None
    payload = value.split(",", 1)[1] if value.startswith("data:") and "," in value else value
    try:
        data = base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError):
        return None
    if not data or len(data) > IMAGE_MAX_BYTES:
        return None
    kind = image_type(data)
    return (data, kind) if kind else None


def clean_settings(raw: Any) -> dict[str, Any] | None:
    """అనుమతించిన settings మాత్రమే: ఫాంట్ పేరు, అక్షర పరిమాణం, రంగు (theme), రూపం (style)."""
    if not isinstance(raw, dict):
        return None
    out: dict[str, Any] = {}
    font = raw.get("font")
    if isinstance(font, str) and FONT_VALUE_RE.fullmatch(font):
        out["font"] = font
    size = raw.get("size")
    if isinstance(size, (int, float)) and 0.6 <= float(size) <= 3:
        out["size"] = round(float(size), 2)
    if raw.get("theme") in ("light", "dark"):
        out["theme"] = raw["theme"]
    if raw.get("style") in ("chat", "classic"):
        out["style"] = raw["style"]
    return out


def _with_user(token: str, work):
    """లోపల ఉన్న వాడుకరితో ఒక పని. (status, payload)."""
    if not enabled():
        return 503, {"error": "Google ప్రవేశం ఏర్పాటు కాలేదు."}
    try:
        with psycopg.connect(DB_URL, connect_timeout=8, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                user = _user_by_token(cursor, token)
                if not user:
                    return 401, {"error": "మళ్ళీ ప్రవేశించండి."}
                return work(cursor, user)
    except psycopg.Error as error:
        log(f"user action failed: {type(error).__name__}")
        return 500, {"error": "ఇప్పుడు కుదరలేదు. కొద్దిసేపటి తర్వాత ప్రయత్నించండి."}


def save_photo(token: str, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    image = decode_image(body.get("image"))
    if not image:
        return 400, {"error": "బొమ్మ (jpg / png / webp, 300 KB లోపు) మాత్రమే."}

    def work(cursor, user):
        cursor.execute(
            "UPDATE app_users SET photo = %s, photo_type = %s, photo_updated_at = NOW() WHERE user_id = %s",
            (image[0], image[1], user["user_id"]),
        )
        return 200, {"ok": True}

    return _with_user(token, work)


def delete_photo(token: str) -> tuple[int, dict[str, Any]]:
    def work(cursor, user):
        cursor.execute("UPDATE app_users SET photo = NULL, photo_type = NULL, photo_updated_at = NULL WHERE user_id = %s", (user["user_id"],))
        return 200, {"ok": True}

    return _with_user(token, work)


def get_photo(token: str) -> tuple[bytes, str] | None:
    result: list[tuple[bytes, str]] = []

    def work(cursor, user):
        cursor.execute("SELECT photo, photo_type FROM app_users WHERE user_id = %s AND photo IS NOT NULL", (user["user_id"],))
        row = cursor.fetchone()
        if row:
            result.append((bytes(row["photo"]), row["photo_type"]))
        return 200, {}

    _with_user(token, work)
    return result[0] if result else None


def save_settings(token: str, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    settings = clean_settings(body.get("settings"))
    if settings is None:
        return 400, {"error": "settings సరిగ్గా లేవు."}

    def work(cursor, user):
        cursor.execute("UPDATE app_users SET settings = %s::jsonb WHERE user_id = %s", (json.dumps(settings), user["user_id"]))
        return 200, {"ok": True, "settings": settings}

    return _with_user(token, work)


def send_picture(token: str, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    word = re.sub(r"\s+", " ", str(body.get("word") or "")).strip()
    if not WORD_RE.fullmatch(word):
        return 400, {"error": "పదం తెలుగు అక్షరాల్లో రాయండి (40 అక్షరాల లోపు)."}
    image = decode_image(body.get("image"))
    if not image:
        return 400, {"error": "బొమ్మ (jpg / png / webp, 300 KB లోపు) మాత్రమే."}

    def work(cursor, user):
        cursor.execute(
            "SELECT COUNT(*) AS n FROM app_user_pictures WHERE user_id = %s AND created_at > NOW() - INTERVAL '1 day'",
            (user["user_id"],),
        )
        if cursor.fetchone()["n"] >= PICTURES_PER_DAY:
            return 429, {"error": f"ఒక రోజులో {PICTURES_PER_DAY} బొమ్మలు మాత్రమే. రేపు మళ్ళీ పంపండి."}
        cursor.execute(
            "INSERT INTO app_user_pictures (user_id, word, image, image_type) VALUES (%s, %s, %s, %s) RETURNING picture_id",
            (user["user_id"], word, image[0], image[1]),
        )
        return 200, {"ok": True, "id": cursor.fetchone()["picture_id"]}

    return _with_user(token, work)


def my_pictures(token: str) -> tuple[int, dict[str, Any]]:
    def work(cursor, user):
        cursor.execute(
            """
            SELECT picture_id AS id, word, status, created_at::text AS created_at
            FROM app_user_pictures WHERE user_id = %s ORDER BY created_at DESC LIMIT 100
            """,
            (user["user_id"],),
        )
        return 200, {"pictures": [dict(r) for r in cursor.fetchall()]}

    return _with_user(token, work)


def picture_image(picture_id: int, token: str = "", admin_cursor=None) -> tuple[bytes, str] | None:
    """వాడుకరి తన బొమ్మను, లేదా admin (admin_cursor ఇస్తే) ఏ బొమ్మనైనా."""
    if admin_cursor is not None:
        admin_cursor.execute("SELECT image, image_type FROM app_user_pictures WHERE picture_id = %s", (picture_id,))
        row = admin_cursor.fetchone()
        return (bytes(row["image"]), row["image_type"]) if row else None
    found: list[tuple[bytes, str]] = []

    def work(cursor, user):
        cursor.execute(
            "SELECT image, image_type FROM app_user_pictures WHERE picture_id = %s AND user_id = %s",
            (picture_id, user["user_id"]),
        )
        row = cursor.fetchone()
        if row:
            found.append((bytes(row["image"]), row["image_type"]))
        return 200, {}

    _with_user(token, work)
    return found[0] if found else None


def delete_my_picture(token: str, picture_id: int) -> tuple[int, dict[str, Any]]:
    def work(cursor, user):
        cursor.execute(
            "DELETE FROM app_user_pictures WHERE picture_id = %s AND user_id = %s AND status <> 'approved'",
            (picture_id, user["user_id"]),
        )
        return (200, {"ok": True}) if cursor.rowcount else (404, {"error": "దొరకలేదు."})

    return _with_user(token, work)


def admin_set_picture_status(cursor, picture_id: int, status: str) -> bool:
    if status not in ("pending", "approved", "rejected"):
        return False
    ensure_schema(cursor)
    cursor.execute(
        "UPDATE app_user_pictures SET status = %s, reviewed_at = NOW() WHERE picture_id = %s",
        (status, picture_id),
    )
    return cursor.rowcount == 1


def admin_user_photo(cursor, user_id: int) -> tuple[bytes, str] | None:
    ensure_schema(cursor)
    cursor.execute("SELECT photo, photo_type FROM app_users WHERE user_id = %s AND photo IS NOT NULL", (user_id,))
    row = cursor.fetchone()
    return (bytes(row["photo"]), row["photo_type"]) if row else None



# ── 6. ఆటల ప్రగతి, నా చదువు (ఖాతాలో) ───────────────────────────────────────
# పరికరంలో ఉన్నది + ఖాతాలో ఉన్నది కలిపి (merge) దాస్తాం; రెండు పరికరాల్లో ఆడినా ఏదీ పోదు.
#   ఆటలు: ప్రతి స్థాయికి ఎక్కువ నక్షత్రాలు.  చదువు: ఒక్కో అంశానికి ఎక్కువ లెక్కలు, తాజా ఇష్టం (favorite).

GAMES = ("pictures", "letters", "numbers")
READING_KINDS = {"module", "poem", "story", "verse", "proverb", "book", "essay"}
READING_MAX = 1000
PROGRESS_MAX_BYTES = 400_000


def _int(v: Any, lo: int, hi: int) -> int | None:
    try:
        n = int(v)
    except (TypeError, ValueError):
        return None
    return n if lo <= n <= hi else None


def clean_games(raw: Any) -> dict[str, dict[str, int]]:
    out: dict[str, dict[str, int]] = {g: {} for g in GAMES}
    if not isinstance(raw, dict):
        return out
    for g in GAMES:
        levels = raw.get(g)
        if not isinstance(levels, dict):
            continue
        for level, stars in levels.items():
            lv, st = _int(level, 1, 5), _int(stars, 0, 3)
            if lv is not None and st is not None:
                out[g][str(lv)] = st
    return out


def clean_reading(raw: Any) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    if not isinstance(raw, list):
        return out
    for r in raw[: READING_MAX * 2]:
        if not isinstance(r, dict):
            continue
        rid, href = str(r.get("id") or "")[:200], str(r.get("href") or "")[:300]
        kind = str(r.get("kind") or "")
        if not rid or kind not in READING_KINDS or not href.startswith("/"):
            continue
        item: dict[str, Any] = {
            "id": rid,
            "kind": kind,
            "title": re.sub(r"\s+", " ", str(r.get("title") or ""))[:200],
            "module": str(r.get("module") or "")[:60],
            "href": href,
            "favorite": r.get("favorite") is True,
            "openCount": _int(r.get("openCount"), 0, 1_000_000) or 0,
            "readingSeconds": _int(r.get("readingSeconds"), 0, 100_000_000) or 0,
            "lastReadAt": _int(r.get("lastReadAt"), 0, 10**14) or 0,
        }
        for k in ("favoriteAt", "favUpdatedAt"):
            v = _int(r.get(k), 0, 10**14)
            if v:
                item[k] = v
        out.append(item)
    return out


def merge_progress(old: Any, new: Any) -> dict[str, Any]:
    """రెండు ప్రగతులు కలిపి — ఏదీ తగ్గదు, తాజా ఇష్టం గెలుస్తుంది."""
    old = old if isinstance(old, dict) else {}
    new = new if isinstance(new, dict) else {}
    a, b = clean_games(old.get("games")), clean_games(new.get("games"))
    games = {g: {lv: max(a[g].get(lv, 0), b[g].get(lv, 0)) for lv in {*a[g], *b[g]}} for g in GAMES}
    by_id: dict[str, dict[str, Any]] = {r["id"]: r for r in clean_reading(old.get("reading"))}
    for r in clean_reading(new.get("reading")):
        cur = by_id.get(r["id"])
        if not cur:
            by_id[r["id"]] = r
            continue
        merged = {**cur, **{k: r[k] for k in ("title", "module", "href", "kind") if r.get(k)}}
        for k in ("openCount", "readingSeconds", "lastReadAt"):
            merged[k] = max(cur.get(k, 0), r.get(k, 0))
        fav_cur = cur.get("favUpdatedAt") or cur.get("favoriteAt") or 0
        fav_new = r.get("favUpdatedAt") or r.get("favoriteAt") or 0
        winner = r if fav_new >= fav_cur else cur
        merged["favorite"] = winner.get("favorite", False)
        for k in ("favoriteAt", "favUpdatedAt"):
            merged.pop(k, None)
            if winner.get(k):
                merged[k] = winner[k]
        by_id[r["id"]] = merged
    reading = sorted(by_id.values(), key=lambda r: (r.get("favorite", False), r.get("lastReadAt", 0)), reverse=True)[:READING_MAX]
    return {"games": games, "reading": reading}


def get_progress(token: str) -> tuple[int, dict[str, Any]]:
    def work(cursor, user):
        cursor.execute("SELECT progress FROM app_users WHERE user_id = %s", (user["user_id"],))
        row = cursor.fetchone()
        return 200, {"progress": merge_progress(row["progress"] if row else {}, {})}

    return _with_user(token, work)


def save_progress(token: str, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    incoming = body.get("progress")
    if not isinstance(incoming, dict):
        return 400, {"error": "progress"}

    def work(cursor, user):
        # ఒకే వాడుకరి రెండు పరికరాల నుంచి ఒకేసారి పంపినా పోకుండా: వరుసకు తాళం
        cursor.execute("SELECT progress FROM app_users WHERE user_id = %s FOR UPDATE", (user["user_id"],))
        row = cursor.fetchone()
        merged = merge_progress(row["progress"] if row else {}, incoming)
        data = json.dumps(merged, ensure_ascii=False)
        if len(data.encode()) > PROGRESS_MAX_BYTES:
            merged["reading"] = merged["reading"][: READING_MAX // 2]
            data = json.dumps(merged, ensure_ascii=False)
        cursor.execute("UPDATE app_users SET progress = %s::jsonb WHERE user_id = %s", (data, user["user_id"]))
        return 200, {"progress": merged}

    return _with_user(token, work)


# ══════════════════════════════════════════════════════════════════════════
# "మన తిథులు" Google Calendar ఏకీకరణ — పైని వివరణ ఫైల్ మొదట్లో చూడండి.
# ══════════════════════════════════════════════════════════════════════════

CAL_OAUTH_COOKIE = "rb_cal_oauth"
CAL_OAUTH_COOKIE_SECONDS = 600
CAL_CALLBACK_PATH = "/api/auth/calendar/callback"
CAL_SCOPE = "https://www.googleapis.com/auth/calendar.events"
CAL_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
CAL_TOKEN_URL = "https://oauth2.googleapis.com/token"
CAL_REVOKE_URL = "https://oauth2.googleapis.com/revoke"
CAL_API = "https://www.googleapis.com/calendar/v3"
CAL_NAME = "రత్నాలబాల పంచాంగం"
CAL_DESCRIPTION = "ratnalabala.vercel.app నుంచి — మీ రోజువారీ తిథి, నక్షత్రం, వారం. ఎప్పుడైనా డిస్కనెక్ట్ చేసుకోవచ్చు."

CAL_SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS app_calendar_links (
    link_id           BIGSERIAL PRIMARY KEY,
    user_id           BIGINT NOT NULL UNIQUE REFERENCES app_users(user_id) ON DELETE CASCADE,
    google_calendar_id VARCHAR(300) NOT NULL,
    refresh_token_enc TEXT NOT NULL,
    city              VARCHAR(100) NOT NULL DEFAULT 'హైదరాబాద్',
    lat               DOUBLE PRECISION NOT NULL DEFAULT 17.385,
    lng               DOUBLE PRECISION NOT NULL DEFAULT 78.486,
    tz                VARCHAR(60) NOT NULL DEFAULT 'Asia/Kolkata',
    synced_until      DATE,
    last_sync_error   TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_app_calendar_links_user ON app_calendar_links (user_id);
"""
_cal_schema_ready = False


def cal_client_secret() -> str:
    return os.environ.get("GOOGLE_CLIENT_SECRET", "").strip()


def _cal_enc_key() -> bytes | None:
    raw = os.environ.get("CALENDAR_TOKEN_ENC_KEY", "").strip()
    if not raw:
        return None
    try:
        key = base64.b64decode(raw, validate=True)
    except Exception:
        return None
    return key if len(key) == 32 else None


def cal_enabled() -> bool:
    return bool(client_id() and cal_client_secret() and DB_URL and _cal_enc_key())


def ensure_cal_schema(cursor) -> None:
    global _cal_schema_ready
    if not _cal_schema_ready:
        cursor.execute(CAL_SCHEMA_SQL)
        _cal_schema_ready = True


def cal_encrypt(plain: str) -> str:
    """AES-256-GCM: base64(nonce(12) || ciphertext+tag). Node సైడ్ (panchangam-calendar-sync) ఇదే format చదువుతుంది."""
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM

    key = _cal_enc_key()
    if not key:
        raise RuntimeError("CALENDAR_TOKEN_ENC_KEY is not configured")
    nonce = secrets.token_bytes(12)
    ciphertext = AESGCM(key).encrypt(nonce, plain.encode("utf-8"), None)
    return base64.b64encode(nonce + ciphertext).decode("ascii")


def cal_decrypt(encoded: str) -> str:
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM

    key = _cal_enc_key()
    if not key:
        raise RuntimeError("CALENDAR_TOKEN_ENC_KEY is not configured")
    raw = base64.b64decode(encoded)
    nonce, ciphertext = raw[:12], raw[12:]
    return AESGCM(key).decrypt(nonce, ciphertext, None).decode("utf-8")


# ── 1. మొదలు: Google consent పేజీకి ─────────────────────────────────────

def cal_start(host: str, user_id: int, next_path: str) -> tuple[str, str]:
    """(Google URL, Set-Cookie). state cookie లోనే user_id బంధిస్తాం — callback వచ్చేసరికి
    వేరే వాడుకరి సెషన్‌కి ఈ token అతకకుండా."""
    state = secrets.token_urlsafe(24)
    redirect_uri = f"https://{host}{CAL_CALLBACK_PATH}"
    params = {
        "client_id": client_id(),
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": f"openid email {CAL_SCOPE}",
        "state": state,
        "access_type": "offline",
        "prompt": "consent",
        "include_granted_scopes": "true",
    }
    cookie = (
        f"{CAL_OAUTH_COOKIE}={state}.{user_id}.{quote(safe_next(next_path), safe='')}; Path=/; HttpOnly; "
        f"Secure; SameSite=Lax; Max-Age={CAL_OAUTH_COOKIE_SECONDS}"
    )
    return f"{CAL_AUTH_URL}?{urlencode(params)}", cookie


def cal_clear_oauth_cookie() -> str:
    return f"{CAL_OAUTH_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"


def cal_read_oauth_cookie(value: str) -> tuple[str, int, str] | None:
    parts = (value or "").split(".", 2)
    if len(parts) != 3 or not STATE_RE.fullmatch(parts[0]):
        return None
    try:
        user_id = int(parts[1])
    except ValueError:
        return None
    return parts[0], user_id, safe_next(unquote(parts[2]))


# ── 2. Google నుంచి తిరిగి: code → token → calendar సృష్టించడం ──────────

def _cal_exchange_code(code: str, host: str) -> dict[str, Any] | None:
    try:
        with httpx.Client(timeout=10) as client:
            res = client.post(
                CAL_TOKEN_URL,
                data={
                    "code": code,
                    "client_id": client_id(),
                    "client_secret": cal_client_secret(),
                    "redirect_uri": f"https://{host}{CAL_CALLBACK_PATH}",
                    "grant_type": "authorization_code",
                },
            )
        if res.status_code != 200:
            log(f"[Calendar] token exchange rejected ({res.status_code}): {res.text[:300]}")
            return None
        return res.json()
    except (httpx.HTTPError, ValueError) as error:
        log(f"[Calendar] token exchange failed: {type(error).__name__}")
        return None


def _cal_create_calendar(access_token: str) -> str | None:
    try:
        with httpx.Client(timeout=10) as client:
            res = client.post(
                f"{CAL_API}/calendars",
                headers={"Authorization": f"Bearer {access_token}"},
                json={"summary": CAL_NAME, "description": CAL_DESCRIPTION, "timeZone": "Asia/Kolkata"},
            )
        if res.status_code not in (200, 201):
            log(f"[Calendar] calendar create rejected ({res.status_code}): {res.text[:300]}")
            return None
        return res.json().get("id")
    except (httpx.HTTPError, ValueError) as error:
        log(f"[Calendar] calendar create failed: {type(error).__name__}")
        return None


def cal_callback(code: str, host: str, user_id: int) -> bool:
    """code → tokens → కొత్త calendar → database లో దాచడం. విజయమైతే True."""
    if not cal_enabled():
        return False
    tokens = _cal_exchange_code(code, host)
    refresh_token = tokens and tokens.get("refresh_token")
    access_token = tokens and tokens.get("access_token")
    if not refresh_token or not access_token:
        # prompt=consent వాడినా, కొన్నిసార్లు Google refresh_token ఇవ్వకపోవచ్చు —
        # అలాంటప్పుడు వాడుకరికి డిస్కనెక్ట్ చేసి మళ్ళీ ప్రయత్నించమని చెప్పాలి.
        log("[Calendar] no refresh_token in response (ask user to disconnect & reconnect)")
        return False
    calendar_id = _cal_create_calendar(access_token)
    if not calendar_id:
        return False
    try:
        encrypted = cal_encrypt(refresh_token)
    except RuntimeError as error:
        log(f"[Calendar] {error}")
        return False
    try:
        with psycopg.connect(DB_URL, connect_timeout=8, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                ensure_cal_schema(cursor)
                cursor.execute(
                    """
                    INSERT INTO app_calendar_links (user_id, google_calendar_id, refresh_token_enc, synced_until)
                    VALUES (%s, %s, %s, NULL)
                    ON CONFLICT (user_id) DO UPDATE
                       SET google_calendar_id = EXCLUDED.google_calendar_id,
                           refresh_token_enc = EXCLUDED.refresh_token_enc,
                           synced_until = NULL, last_sync_error = NULL, updated_at = NOW()
                    """,
                    (user_id, calendar_id, encrypted),
                )
        return True
    except psycopg.Error as error:
        log(f"[Calendar] save link failed: {type(error).__name__}")
        return False


# ── 3. స్థితి / ఊరు మార్చడం / డిస్కనెక్ట్ (ఇప్పటికే ప్రవేశించిన వారికి) ──

def _cal_with_user(token: str, work):
    if not DB_URL:
        return 503, {"error": "ఏర్పాటు కాలేదు."}
    user = user_for_token(token)
    if not user:
        return 401, {"error": "మళ్ళీ ప్రవేశించండి."}
    try:
        with psycopg.connect(DB_URL, connect_timeout=8, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                ensure_cal_schema(cursor)
                return work(cursor, user["user_id"])
    except psycopg.Error as error:
        log(f"[Calendar] action failed: {type(error).__name__}")
        return 500, {"error": "ఇప్పుడు కుదరలేదు. కొద్దిసేపటి తర్వాత ప్రయత్నించండి."}


def cal_status(token: str) -> tuple[int, dict[str, Any]]:
    def work(cursor, user_id):
        cursor.execute(
            "SELECT city, synced_until::text AS synced_until, last_sync_error FROM app_calendar_links WHERE user_id = %s",
            (user_id,),
        )
        row = cursor.fetchone()
        if not row:
            return 200, {"connected": False}
        return 200, {"connected": True, "city": row["city"], "synced_until": row["synced_until"], "error": row["last_sync_error"]}

    return _cal_with_user(token, work)


def cal_set_city(token: str, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    city = str(body.get("city") or "").strip()[:100]
    try:
        lat = float(body.get("lat"))
        lng = float(body.get("lng"))
    except (TypeError, ValueError):
        return 400, {"error": "ఊరు ఎంచుకోండి."}
    tz = str(body.get("tz") or "Asia/Kolkata").strip()[:60]
    if not city or not (-90 <= lat <= 90) or not (-180 <= lng <= 180):
        return 400, {"error": "ఊరు ఎంచుకోండి."}

    def work(cursor, user_id):
        cursor.execute(
            """
            UPDATE app_calendar_links
               SET city = %s, lat = %s, lng = %s, tz = %s, synced_until = NULL, last_sync_error = NULL, updated_at = NOW()
             WHERE user_id = %s
            """,
            (city, lat, lng, tz, user_id),
        )
        if cursor.rowcount == 0:
            return 404, {"error": "ముందు Google Calendar కనెక్ట్ చేయండి."}
        return 200, {"ok": True}

    return _cal_with_user(token, work)


def cal_disconnect(token: str) -> tuple[int, dict[str, Any]]:
    def work(cursor, user_id):
        cursor.execute("SELECT refresh_token_enc FROM app_calendar_links WHERE user_id = %s", (user_id,))
        row = cursor.fetchone()
        if row:
            # Google వద్ద token రద్దు — ఇది విఫలమైనా డేటాబేస్ వరుస తొలగింపు ఆగకూడదు
            try:
                plain = cal_decrypt(row["refresh_token_enc"])
                with httpx.Client(timeout=8) as client:
                    client.post(CAL_REVOKE_URL, data={"token": plain})
            except Exception as error:
                log(f"[Calendar] revoke failed (continuing): {type(error).__name__}")
        cursor.execute("DELETE FROM app_calendar_links WHERE user_id = %s", (user_id,))
        return 200, {"ok": True}

    return _cal_with_user(token, work)
