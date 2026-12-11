# ==================================================================
# api/_writings.py — పాఠకుల రచనలు (వ్యాసం, కథ, కవిత, పుస్తకం)
#
#   Google తో ప్రవేశించిన వారు పంపుతారు → admin చూసి ఆమోదిస్తే → పుస్తకమాల "మీ రచనలు" లో అందరూ
#   చదవవచ్చు, మొత్తం వినవచ్చు. పాఠం (టెక్స్ట్) తప్పనిసరి కాదు: PDF మాత్రమే పంపినా సరే
#   (అప్పుడు చదివేవారికి PDF; వినడానికి admin పాఠం చేర్చవచ్చు).
#
#   వాడుకరి:  create(token, body) · mine(token) · delete_mine(token, id)
#   అందరూ:    public_list(cursor) · public_one(cursor, id) · public_pdf(cursor, id)   (ఆమోదించినవి మాత్రమే)
#   admin:    admin_list(cursor) · admin_one(cursor, id) · admin_pdf(cursor, id) · admin_review(cursor, body)
#
# Table: app_user_writings (api/_users.py లోని app_users కు FK). ఖాతా తొలగిస్తే రచనలూ పోతాయి.
# ==================================================================

from __future__ import annotations

import base64
import re
from typing import Any

import _users as users

KINDS = {"vyasam": "వ్యాసం", "katha": "కథ", "kavita": "కవిత", "pustakam": "పుస్తకం", "itara": "ఇతర"}
TITLE_MIN, TITLE_MAX = 3, 150
AUTHOR_MAX = 100
BODY_MIN, BODY_MAX = 100, 60_000
PDF_MAX_BYTES = 2_500_000  # base64 తో ~3.4 MB; Vercel body పరిమితి 4.5 MB లోపే
PER_DAY = 5
NOTE_MAX = 300

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS app_user_writings (
    writing_id   BIGSERIAL PRIMARY KEY,
    user_id      BIGINT NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
    title        VARCHAR(150) NOT NULL,
    kind         VARCHAR(10) NOT NULL DEFAULT 'vyasam',
    author       VARCHAR(100),
    body         TEXT NOT NULL DEFAULT '',
    pdf          BYTEA,
    status       VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    admin_note   VARCHAR(300),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS ix_app_user_writings_status ON app_user_writings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_app_user_writings_user ON app_user_writings (user_id, created_at DESC);
"""

_ready = False
_CONTROL_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_TELUGU_RE = re.compile(r"[ఀ-౿]")
_LATIN_RE = re.compile(r"[A-Za-z]")


def ensure_schema(cursor) -> None:
    global _ready
    if _ready:
        return
    users.ensure_schema(cursor)  # app_users ముందు ఉండాలి
    cursor.execute(SCHEMA_SQL)
    _ready = True


# ── శుభ్రం చేయడం, తనిఖీలు (database అక్కర్లేదు — పరీక్షలు ఇక్కడే) ────────────

def clean_line(value: Any, limit: int) -> str:
    text = _CONTROL_RE.sub("", str(value or ""))
    return re.sub(r"\s+", " ", text).strip()[:limit]


def clean_body(value: Any) -> str:
    text = str(value or "").replace("\r\n", "\n").replace("\r", "\n")
    text = _CONTROL_RE.sub("", text)
    text = re.sub(r"[ \t ]+", " ", text)
    text = re.sub(r" *\n *", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def telugu_share(text: str) -> float:
    """తెలుగు అక్షరాలు / (తెలుగు + English అక్షరాలు). అక్షరాలే లేకపోతే 0."""
    te = len(_TELUGU_RE.findall(text))
    en = len(_LATIN_RE.findall(text))
    return te / (te + en) if te + en else 0.0


def decode_pdf(value: Any) -> bytes | None:
    """data:application/pdf;base64,... → bytes (నిజంగా PDF అయితేనే)."""
    if not isinstance(value, str) or not value:
        return None
    raw = value.split(",", 1)[1] if value.startswith("data:") else value
    if len(raw) > PDF_MAX_BYTES * 4 // 3 + 8:
        return None
    try:
        data = base64.b64decode(raw, validate=True)
    except (ValueError, TypeError):
        return None
    if len(data) > PDF_MAX_BYTES or not data.startswith(b"%PDF-"):
        return None
    return data


def validate(body: dict[str, Any]) -> tuple[dict[str, Any] | None, str]:
    """పంపినది సరిగ్గా ఉంటే (శుభ్రం చేసిన విలువలు, ""), లేకపోతే (None, తెలుగు తప్పు మాట)."""
    title = clean_line(body.get("title"), TITLE_MAX + 1)
    if not TITLE_MIN <= len(title) <= TITLE_MAX:
        return None, f"శీర్షిక {TITLE_MIN}–{TITLE_MAX} అక్షరాల్లో రాయండి."
    kind = str(body.get("kind") or "vyasam")
    if kind not in KINDS:
        return None, "రకం ఎంచుకోండి."
    author = clean_line(body.get("author"), AUTHOR_MAX)
    text = clean_body(body.get("body"))
    if len(text) > BODY_MAX:
        return None, f"పాఠం {BODY_MAX:,} అక్షరాల లోపు ఉండాలి. పెద్దదైతే భాగాలుగా పంపండి."
    pdf = None
    if body.get("pdf"):
        pdf = decode_pdf(body.get("pdf"))
        if pdf is None:
            return None, "PDF ఫైల్ మాత్రమే, 2.5 MB లోపు."
    if not pdf and len(text) < BODY_MIN:
        return None, f"పాఠం కనీసం {BODY_MIN} అక్షరాలు ఉండాలి (లేదా PDF జత చేయండి)."
    if text and telugu_share(text) < 0.5:
        return None, "పాఠం ఎక్కువగా తెలుగులో ఉండాలి. PDF నుంచి వచ్చిన అక్షరాలు విరిగిపోతే, తీసేసి PDF మాత్రమే పంపండి."
    if body.get("consent") is not True:
        return None, "ఇది మీ రచన అని (లేదా ప్రచురించే అనుమతి ఉందని) ఒప్పుకోండి."
    return {"title": title, "kind": kind, "author": author, "body": text, "pdf": pdf}, ""


# ── వాడుకరి ───────────────────────────────────────────────────────────────

def create(token: str, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    clean, error = validate(body)
    if not clean:
        return 400, {"error": error}

    def work(cursor, user):
        ensure_schema(cursor)
        cursor.execute(
            "SELECT COUNT(*) AS n FROM app_user_writings WHERE user_id = %s AND created_at > NOW() - INTERVAL '1 day'",
            (user["user_id"],),
        )
        if cursor.fetchone()["n"] >= PER_DAY:
            return 429, {"error": f"ఒక రోజులో {PER_DAY} రచనలు మాత్రమే. రేపు మళ్ళీ పంపండి."}
        author = clean["author"] or clean_line(
            " ".join(x for x in (user.get("first_name"), user.get("last_name")) if x) or user.get("name"), AUTHOR_MAX
        )
        cursor.execute(
            """
            INSERT INTO app_user_writings (user_id, title, kind, author, body, pdf)
            VALUES (%s, %s, %s, %s, %s, %s) RETURNING writing_id
            """,
            (user["user_id"], clean["title"], clean["kind"], author, clean["body"], clean["pdf"]),
        )
        return 200, {"ok": True, "id": cursor.fetchone()["writing_id"]}

    return users._with_user(token, work)


def mine(token: str) -> tuple[int, dict[str, Any]]:
    def work(cursor, user):
        ensure_schema(cursor)
        cursor.execute(
            """
            SELECT writing_id AS id, title, kind, status, admin_note AS note, created_at::text AS created_at,
                   length(body) AS chars, (pdf IS NOT NULL) AS has_pdf
            FROM app_user_writings WHERE user_id = %s ORDER BY created_at DESC LIMIT 100
            """,
            (user["user_id"],),
        )
        return 200, {"writings": [dict(r) for r in cursor.fetchall()]}

    return users._with_user(token, work)


def delete_mine(token: str, writing_id: int) -> tuple[int, dict[str, Any]]:
    def work(cursor, user):
        ensure_schema(cursor)
        cursor.execute(
            "DELETE FROM app_user_writings WHERE writing_id = %s AND user_id = %s AND status <> 'approved'",
            (writing_id, user["user_id"]),
        )
        return (200, {"ok": True}) if cursor.rowcount else (404, {"error": "దొరకలేదు (ఆమోదించినవి admin మాత్రమే తీయగలరు)."})

    return users._with_user(token, work)


# ── అందరూ (ఆమోదించినవి మాత్రమే) ───────────────────────────────────────────

def public_list(cursor) -> list[dict[str, Any]]:
    ensure_schema(cursor)
    cursor.execute(
        """
        SELECT writing_id AS id, title, kind, author, COALESCE(reviewed_at, created_at)::date::text AS date,
               length(body) AS chars, (pdf IS NOT NULL) AS has_pdf
        FROM app_user_writings WHERE status = 'approved'
        ORDER BY COALESCE(reviewed_at, created_at) DESC LIMIT 300
        """
    )
    return [dict(r) for r in cursor.fetchall()]


def public_one(cursor, writing_id: int) -> dict[str, Any] | None:
    ensure_schema(cursor)
    cursor.execute(
        """
        SELECT writing_id AS id, title, kind, author, body, COALESCE(reviewed_at, created_at)::date::text AS date,
               (pdf IS NOT NULL) AS has_pdf
        FROM app_user_writings WHERE writing_id = %s AND status = 'approved'
        """,
        (writing_id,),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def _pdf(cursor, writing_id: int, approved_only: bool) -> tuple[bytes, str] | None:
    ensure_schema(cursor)
    cursor.execute(
        "SELECT pdf FROM app_user_writings WHERE writing_id = %s AND pdf IS NOT NULL"
        + (" AND status = 'approved'" if approved_only else ""),
        (writing_id,),
    )
    row = cursor.fetchone()
    return (bytes(row["pdf"]), "application/pdf") if row else None


def public_pdf(cursor, writing_id: int):
    return _pdf(cursor, writing_id, True)


# ── admin ─────────────────────────────────────────────────────────────────

def admin_list(cursor) -> dict[str, Any]:
    ensure_schema(cursor)
    cursor.execute(
        """
        SELECT w.writing_id AS id, w.title, w.kind, w.author, w.status, w.admin_note AS note,
               w.created_at::text AS created_at, w.reviewed_at::text AS reviewed_at,
               length(w.body) AS chars, (w.pdf IS NOT NULL) AS has_pdf, left(w.body, 280) AS preview,
               u.email, COALESCE(NULLIF(TRIM(CONCAT(u.first_name, ' ', u.last_name)), ''), u.name) AS sender
        FROM app_user_writings w JOIN app_users u ON u.user_id = w.user_id
        ORDER BY (w.status = 'pending') DESC, w.created_at DESC LIMIT 300
        """
    )
    rows = [dict(r) for r in cursor.fetchall()]
    return {"writings": rows, "pending": sum(1 for r in rows if r["status"] == "pending")}


def admin_one(cursor, writing_id: int) -> dict[str, Any] | None:
    ensure_schema(cursor)
    cursor.execute(
        "SELECT writing_id AS id, title, kind, author, body, status, admin_note AS note, (pdf IS NOT NULL) AS has_pdf FROM app_user_writings WHERE writing_id = %s",
        (writing_id,),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def admin_pdf(cursor, writing_id: int):
    return _pdf(cursor, writing_id, False)


def admin_review(cursor, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    """{id, status, note?, title?, body?} — admin ఆమోదించే ముందు శీర్షిక / పాఠం సరిచేయవచ్చు; delete: true తో పూర్తిగా తీసేయవచ్చు."""
    ensure_schema(cursor)
    try:
        writing_id = int(body.get("id", 0))
    except (TypeError, ValueError):
        return 400, {"error": "id"}
    if body.get("delete") is True:
        cursor.execute("DELETE FROM app_user_writings WHERE writing_id = %s", (writing_id,))
        return (200, {"ok": True}) if cursor.rowcount else (404, {"error": "not found"})
    status = str(body.get("status") or "")
    if status not in ("pending", "approved", "rejected"):
        return 400, {"error": "status"}
    note = clean_line(body.get("note"), NOTE_MAX) or None
    sets, args = ["status = %s", "admin_note = %s", "reviewed_at = NOW()"], [status, note]
    if body.get("title") is not None:
        title = clean_line(body.get("title"), TITLE_MAX + 1)
        if not TITLE_MIN <= len(title) <= TITLE_MAX:
            return 400, {"error": "title"}
        sets.append("title = %s")
        args.append(title)
    if body.get("body") is not None:
        text = clean_body(body.get("body"))
        if len(text) > BODY_MAX:
            return 400, {"error": "body too long"}
        sets.append("body = %s")
        args.append(text)
    cursor.execute(f"UPDATE app_user_writings SET {', '.join(sets)} WHERE writing_id = %s", (*args, writing_id))
    return (200, {"ok": True}) if cursor.rowcount == 1 else (404, {"error": "not found"})


def pending_count(cursor) -> int:
    ensure_schema(cursor)
    cursor.execute("SELECT COUNT(*) AS n FROM app_user_writings WHERE status = 'pending'")
    return int(cursor.fetchone()["n"])
