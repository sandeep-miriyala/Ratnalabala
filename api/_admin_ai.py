# ==================================================================
# api/_admin_ai.py — Admin dashboard కోసం AI సహాయం (Groq, ఉచితం)
#
#   alerts(dash)            హెచ్చరికలు — AI లేకుండానే, లెక్కలతో (ఎప్పుడూ పనిచేస్తాయి)
#   summary(dash)           ఈ కాలం సారాంశం, సాదా తెలుగులో (3–5 వాక్యాలు)
#   ask(dash, question)     "నిన్న ఎంతమంది ఫోన్‌లో వచ్చారు?" — dashboard అంకెల నుంచే జవాబు
#   picture_check(...)      పాఠకుడు పంపిన బొమ్మ ఆ పదానికి సరిపోతుందా? (vision model)
#   writing_check(...)      పాఠకుడు పంపిన రచన: తెలుగులో ఉందా, అందరికీ తగినదా, చిన్న సారాంశం
#
# AI కి వెళ్ళేది: లెక్కలు మాత్రమే (మొత్తాలు, పేజీల పేర్లు, రోజువారీ అంకెలు).
# వాడుకరుల పేర్లు, email లు, session id లు ఎప్పుడూ పంపము.
# ==================================================================

from __future__ import annotations

import base64
import json
import os
import re
from typing import Any

import httpx

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
CHAT_MODEL = os.environ.get("ADMIN_AI_MODEL") or os.environ.get("GROQ_CHAT_MODEL", "openai/gpt-oss-120b")
VISION_MODEL = os.environ.get("GROQ_VISION_MODEL", "meta-llama/llama-4-scout-17b-16e-instruct")

SYSTEM = (
    "నువ్వు రత్నాలబాల (తెలుగు నేర్చుకునే ఉచిత website) admin కు సహాయకుడివి. "
    "ఇచ్చిన అంకెల (JSON) నుంచి మాత్రమే జవాబు చెప్పు; అంకెల్లో లేనిది ఊహించకు, 'ఈ సమాచారం dashboard లో లేదు' అని చెప్పు. "
    "సాదా, చిన్న తెలుగు వాక్యాలు. అంకెలు అలాగే (1,234). markdown, పట్టికలు, emoji వద్దు."
)


class AdminAIError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


def _key() -> str:
    key = os.environ.get("GROQ_API_KEY", "")
    if not key:
        raise AdminAIError(503, "AI ఏర్పాటు కాలేదు (Vercel లో GROQ_API_KEY).")
    return key


def _chat(messages: list[dict[str, Any]], model: str, max_tokens: int = 500) -> str:
    try:
        res = httpx.post(
            GROQ_URL,
            headers={"Authorization": f"Bearer {_key()}"},
            json={"model": model, "temperature": 0.2, "max_tokens": max_tokens, "messages": messages},
            timeout=40,
        )
    except httpx.HTTPError:
        raise AdminAIError(502, "AI అందుబాటులో లేదు. కొద్దిసేపటి తర్వాత ప్రయత్నించండి.")
    if res.status_code == 429:
        raise AdminAIError(429, "AI ఇప్పుడు బిజీ. ఒక నిమిషం తర్వాత ప్రయత్నించండి.")
    if res.status_code >= 400:
        raise AdminAIError(502, f"AI పనిచేయలేదు (HTTP {res.status_code}).")
    choices = res.json().get("choices") or []
    text = (choices[0].get("message", {}).get("content") if choices else "") or ""
    text = re.sub(r"[*#`|]+", "", text).strip()
    if not text:
        raise AdminAIError(502, "AI ఖాళీ జవాబు ఇచ్చింది.")
    return text


# ── అంకెలు మాత్రమే (వ్యక్తిగత సమాచారం లేకుండా) ──────────────────────────────

def compact_stats(dash: dict[str, Any]) -> dict[str, Any]:
    act = dash.get("activity_summary") or {}
    ses = dash.get("session_summary") or {}
    prev = dash.get("previous_summary") or {}
    us = dash.get("user_summary") or {}
    return {
        "days": dash.get("days"),
        "this_period": {
            "page_views": act.get("page_views"),
            "visits": act.get("sessions"),
            "events": act.get("events"),
            "failures": act.get("failures"),
            "average_visit_seconds": ses.get("average_duration_seconds"),
        },
        "previous_period": prev,
        "top_pages": [{"page": r.get("page_path"), "views": r.get("count")} for r in (dash.get("top_pages") or [])[:10]],
        "top_events": [{"event": r.get("event_name"), "count": r.get("count")} for r in (dash.get("top_events") or [])[:10]],
        "daily": [{"day": r.get("day"), "page_views": r.get("page_views"), "visits": r.get("sessions")} for r in (dash.get("daily") or [])[-31:]],
        "devices": [{"device": r.get("device"), "visits": r.get("sessions")} for r in (dash.get("devices") or [])],
        "google_users": {
            "total": us.get("users"),
            "new": us.get("new_users"),
            "logins": us.get("logins"),
            "pictures_waiting": us.get("pending_pictures"),
        },
    }


def _pct(now: float, before: float) -> int | None:
    if not before:
        return None
    return round((now - before) * 100 / before)


def alerts(dash: dict[str, Any]) -> list[dict[str, str]]:
    """లెక్కలతో హెచ్చరికలు (AI అక్కర్లేదు). level: good / warn / info."""
    out: list[dict[str, str]] = []
    act = dash.get("activity_summary") or {}
    prev = dash.get("previous_summary") or {}
    days = dash.get("days") or 30

    pv, ppv = int(act.get("page_views") or 0), int(prev.get("page_views") or 0)
    change = _pct(pv, ppv)
    if change is not None and change <= -30:
        out.append({"level": "warn", "text": f"పేజీ చూపులు ముందటి {days} రోజుల కంటే {abs(change)}% తగ్గాయి ({ppv:,} → {pv:,})."})
    elif change is not None and change >= 30:
        out.append({"level": "good", "text": f"పేజీ చూపులు {change}% పెరిగాయి ({ppv:,} → {pv:,})."})

    fails = int(act.get("failures") or 0)
    events = int(act.get("events") or 0)
    if events and fails / events >= 0.05:
        out.append({"level": "warn", "text": f"{fails:,} చర్యలు విఫలమయ్యాయి (మొత్తం చర్యల్లో {round(fails * 100 / events)}%). Recent activity లో success = false చూడండి."})

    daily = dash.get("daily") or []
    if len(daily) >= 8:
        last = int(daily[-1].get("page_views") or 0)
        week = [int(r.get("page_views") or 0) for r in daily[-8:-1]]
        avg = sum(week) / len(week)
        if avg >= 20 and last < avg * 0.4:
            out.append({"level": "warn", "text": f"ఈ రోజు ({daily[-1].get('day')}) చూపులు {last:,} మాత్రమే — గత 7 రోజుల సగటు {round(avg):,}. site లేదా deploy సరిగ్గా ఉందో చూడండి."})
        elif avg >= 10 and last > avg * 2:
            out.append({"level": "good", "text": f"ఈ రోజు చూపులు సగటుకు రెండింతలు ({last:,} vs {round(avg):,})."})

    waiting = int((dash.get("user_summary") or {}).get("pending_pictures") or 0)
    if waiting:
        out.append({"level": "info", "text": f"పాఠకులు పంపిన {waiting} బొమ్మలు మీ పరిశీలన కోసం ఆగాయి."})
    writings_waiting = int((dash.get("user_summary") or {}).get("pending_writings") or 0)
    if writings_waiting:
        out.append({"level": "info", "text": f"పాఠకులు పంపిన {writings_waiting} రచనలు మీ పరిశీలన కోసం ఆగాయి (Writings tab)."})

    if not out:
        out.append({"level": "good", "text": "అసాధారణ మార్పులు ఏమీ లేవు."})
    return out


def summary(dash: dict[str, Any]) -> str:
    stats = json.dumps(compact_stats(dash), ensure_ascii=False)
    return _chat(
        [
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": f"అంకెలు:\n{stats}\n\nఈ కాలంలో site ఎలా నడిచిందో 4–6 చిన్న వాక్యాల్లో చెప్పు: ఎంతమంది, ఏ పేజీలు ఎక్కువ, ముందటి కాలంతో పోలిక, ఒక సలహా."},
        ],
        CHAT_MODEL,
    )


def ask(dash: dict[str, Any], question: str) -> str:
    question = re.sub(r"\s+", " ", question or "").strip()[:300]
    if len(question) < 3:
        raise AdminAIError(400, "ప్రశ్న రాయండి.")
    stats = json.dumps(compact_stats(dash), ensure_ascii=False)
    return _chat(
        [
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": f"అంకెలు:\n{stats}\n\nప్రశ్న: {question}"},
        ],
        CHAT_MODEL,
        max_tokens=400,
    )


def picture_check(image: bytes, image_type: str, word: str) -> dict[str, Any]:
    """బొమ్మ ఆ పదానికి సరిపోతుందా — {"fits": bool|None, "reason": str}"""
    data_url = f"data:{image_type};base64,{base64.b64encode(image).decode()}"
    prompt = (
        f"ఈ బొమ్మ పిల్లల తెలుగు పద పాఠం కోసం '{word}' అనే పదానికి పంపారు. "
        "బొమ్మ ఆ పదాన్ని స్పష్టంగా చూపిస్తుందా, పిల్లలకు తగినదా (హింస, అసభ్యత, వ్యక్తుల ముఖాలు, ప్రకటనలు, వేరేవారి logo లు కాకూడదు)? "
        'JSON మాత్రమే ఇవ్వు: {"fits": true లేదా false, "reason": "ఒక చిన్న తెలుగు వాక్యం"}'
    )
    text = _chat(
        [{"role": "user", "content": [{"type": "text", "text": prompt}, {"type": "image_url", "image_url": {"url": data_url}}]}],
        VISION_MODEL,
        max_tokens=200,
    )
    match = re.search(r"\{.*\}", text, re.S)
    if match:
        try:
            data = json.loads(match.group(0))
            return {"fits": bool(data.get("fits")), "reason": str(data.get("reason", ""))[:300]}
        except ValueError:
            pass
    return {"fits": None, "reason": text[:300]}


def writing_check(title: str, body: str) -> dict[str, Any]:
    """రచన ప్రచురణకు తగినదా — {"fits": bool|None, "reason": str, "summary": str}. మొదటి 6,000 అక్షరాలే AI కి."""
    text = (body or "").strip()
    if not text:
        return {"fits": None, "reason": "పాఠం లేదు — PDF మాత్రమే పంపారు. PDF తెరిచి చూడండి.", "summary": ""}
    prompt = (
        "ఇది తెలుగు నేర్చుకునే కుటుంబాల ఉచిత website లో ప్రచురించడానికి ఒక పాఠకుడు పంపిన రచన. "
        "చూడు: (1) ఎక్కువగా తెలుగులో ఉందా, (2) అందరికీ (పిల్లలు సహా) తగినదా — ద్వేషం, అసభ్యత, హింస, ప్రకటనలు, "
        "వ్యక్తిగత వివరాలు (ఫోన్, చిరునామా) ఉండకూడదు, (3) అర్థవంతమైన రచనా (చెత్త / విరిగిన అక్షరాలు కాదు). "
        'JSON మాత్రమే ఇవ్వు: {"fits": true లేదా false, "reason": "ఒక చిన్న తెలుగు వాక్యం", "summary": "రెండు వాక్యాల తెలుగు సారాంశం"}\n\n'
        f"శీర్షిక: {title[:150]}\n\nరచన:\n{text[:6000]}"
    )
    out = _chat([{"role": "user", "content": prompt}], CHAT_MODEL, max_tokens=500)
    match = re.search(r"\{.*\}", out, re.S)
    if match:
        try:
            data = json.loads(match.group(0))
            return {
                "fits": bool(data.get("fits")),
                "reason": str(data.get("reason", ""))[:300],
                "summary": str(data.get("summary", ""))[:600],
            }
        except ValueError:
            pass
    return {"fits": None, "reason": out[:300], "summary": ""}
