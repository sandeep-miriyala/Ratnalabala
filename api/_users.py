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
# ==================================================================

from __future__ import annotations

import hashlib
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
                INSERT INTO app_users (google_sub, email, name, picture_url, login_count, last_login_at)
                VALUES (%s, %s, %s, %s, 1, NOW())
                ON CONFLICT (google_sub) DO UPDATE
                   SET email = EXCLUDED.email, name = EXCLUDED.name, picture_url = EXCLUDED.picture_url,
                       login_count = app_users.login_count + 1, last_login_at = NOW(), is_active = TRUE
                RETURNING user_id, email, name, picture_url, login_count, created_at::text AS created_at
                """,
                (str(claims["sub"]), email, name, picture or None),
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
    return {
        "name": user.get("name") or "",
        "email": user.get("email") or "",
        "picture": user.get("picture_url") or "",
        "since": user.get("created_at") or "",
        "logins": user.get("login_count") or 0,
    }


def me(token: str) -> dict[str, Any]:
    base: dict[str, Any] = {"enabled": enabled(), "user": None}
    if not base["enabled"] or not token or not TOKEN_RE.fullmatch(token):
        return base
    try:
        with psycopg.connect(DB_URL, connect_timeout=5, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                ensure_schema(cursor)
                cursor.execute(
                    """
                    SELECT u.user_id, u.email, u.name, u.picture_url, u.login_count, u.created_at::text AS created_at
                    FROM app_user_sessions s JOIN app_users u ON u.user_id = s.user_id
                    WHERE s.token_hash = %s AND s.expires_at > NOW() AND u.is_active
                    """,
                    (token_digest(token),),
                )
                row = cursor.fetchone()
                if row:
                    cursor.execute("UPDATE app_user_sessions SET last_seen_at = NOW() WHERE token_hash = %s", (token_digest(token),))
                    base["user"] = _public(dict(row))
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
        SELECT user_id, name, email, login_count, created_at::text AS created_at, last_login_at::text AS last_login_at,
               (SELECT device FROM app_user_logins l WHERE l.user_id = u.user_id ORDER BY logged_in_at DESC LIMIT 1) AS device
        FROM app_users u ORDER BY last_login_at DESC LIMIT 100
        """
    )
    return {"user_summary": summary, "recent_users": [dict(r) for r in cursor.fetchall()]}
