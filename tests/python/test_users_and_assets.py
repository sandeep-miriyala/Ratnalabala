"""Google ప్రవేశం (api/_users.py), auto fonts (api/fonts_auto.json), Svara వేగంగా విఫలం.

Database, internet అక్కర్లేదు — శుద్ధమైన తనిఖీలు మాత్రమే:
    python -m unittest discover -s tests/python -v
"""

from __future__ import annotations

import json
import os
import sys
import time
import unittest
from pathlib import Path
from unittest import mock
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "api"))

import _users as users  # noqa: E402
import main  # noqa: E402

CLIENT = "123-abc.apps.googleusercontent.com"


def good_claims(nonce: str) -> dict:
    return {
        "aud": CLIENT,
        "iss": "https://accounts.google.com",
        "exp": str(int(time.time()) + 300),
        "email_verified": "true",
        "nonce": nonce,
        "sub": "1098765",
        "email": "reader@gmail.com",
        "name": "Reader",
    }


@mock.patch.dict(os.environ, {"GOOGLE_CLIENT_ID": CLIENT})
class GoogleLoginTests(unittest.TestCase):
    def test_safe_next_keeps_only_site_paths(self):
        self.assertEqual(users.safe_next("/panchangam?d=2026-12-11"), "/panchangam?d=2026-12-11")
        for bad in ("https://evil.example", "//evil.example", "/\\evil", "evil", "", None, "/" + "a" * 400, "/a\nb"):
            self.assertEqual(users.safe_next(bad), "/", bad)

    def test_start_builds_google_url_and_cookie(self):
        url, cookie = users.start("ratnalabala.vercel.app", "/geeta")
        q = parse_qs(urlparse(url).query)
        self.assertTrue(url.startswith(users.GOOGLE_AUTH_URL))
        self.assertEqual(q["client_id"], [CLIENT])
        self.assertEqual(q["redirect_uri"], ["https://ratnalabala.vercel.app/api/auth/google"])
        self.assertEqual(q["response_type"], ["id_token"])
        self.assertEqual(q["response_mode"], ["form_post"])
        self.assertIn("SameSite=None", cookie)
        self.assertIn("Secure", cookie)
        self.assertIn("HttpOnly", cookie)
        value = cookie.split(";")[0].split("=", 1)[1]
        state, nonce, back = users.read_oauth_cookie(value)
        self.assertEqual(q["state"], [state])
        self.assertEqual(q["nonce"], [nonce])
        self.assertEqual(back, "/geeta")

    def test_bad_oauth_cookie_is_rejected(self):
        for bad in ("", "a.b.c", "x" * 30, "short.short./"):
            self.assertIsNone(users.read_oauth_cookie(bad))

    def test_check_claims_accepts_good_token(self):
        self.assertIsNone(users.check_claims(good_claims("n" * 30), "n" * 30))

    def test_check_claims_rejects_each_problem(self):
        n = "n" * 30
        cases = {
            "aud": {"aud": "someone-else"},
            "iss": {"iss": "https://evil.example"},
            "expired": {"exp": str(int(time.time()) - 5)},
            "email_not_verified": {"email_verified": "false"},
            "nonce": {"nonce": "m" * 30},
            "claims": {"sub": "not-a-number"},
        }
        for reason, change in cases.items():
            claims = {**good_claims(n), **change}
            self.assertEqual(users.check_claims(claims, n), reason)

    def test_verify_uses_google_and_fails_closed(self):
        class Res:
            def __init__(self, status, body):
                self.status_code, self._body = status, body

            def json(self):
                return self._body

        def client(res):
            c = mock.MagicMock()
            c.__enter__.return_value.get.return_value = res
            return mock.MagicMock(return_value=c)

        n = "n" * 30
        with mock.patch.object(users.httpx, "Client", client(Res(200, good_claims(n)))):
            self.assertEqual(users.verify_id_token("a.b.c", n)["email"], "reader@gmail.com")
        with mock.patch.object(users.httpx, "Client", client(Res(400, {}))):
            self.assertIsNone(users.verify_id_token("a.b.c", n))
        self.assertIsNone(users.verify_id_token("", n))
        self.assertIsNone(users.verify_id_token("x" * 5000, n))

    def test_device_of(self):
        self.assertEqual(users.device_of("Mozilla/5.0 (Linux; Android 14) Mobile"), "phone")
        self.assertEqual(users.device_of("Mozilla/5.0 (iPad; CPU OS 17)"), "tablet")
        self.assertEqual(users.device_of("Mozilla/5.0 (Windows NT 10.0)"), "desktop")

    def test_admin_emails_case_insensitive(self):
        with mock.patch.dict(os.environ, {"ADMIN_GOOGLE_EMAILS": " Boss@Gmail.com , x@y.in "}):
            self.assertEqual(users.admin_emails(), {"boss@gmail.com", "x@y.in"})

    def test_me_without_token_or_db(self):
        self.assertEqual(users.me("")["user"], None)
        self.assertEqual(users.me("not a token")["user"], None)


class AutoFontTests(unittest.TestCase):
    def test_auto_font_file_is_valid_json_list(self):
        data = json.loads((ROOT / "api" / "fonts_auto.json").read_text(encoding="utf-8"))
        self.assertIsInstance(data, list)

    def test_auto_fonts_are_added_and_unsafe_names_skipped(self):
        sample = [
            {"value": "Ramsha-Regular", "label": "Ramsha Regular", "file": "Ramsha-Regular.otf", "weight": 400, "italic": False},
            {"value": "Bad\"Name", "label": "x", "file": "x.ttf"},
            {"value": "PathTrick", "label": "x", "file": "../secret.ttf"},
            {"value": "Gurajada", "label": "dup", "file": "Gurajada-Regular.ttf"},
        ]
        catalog, files, values = list(main.FONT_CATALOG), dict(main.FONT_FILES), set(main.FONT_VALUES)
        try:
            with mock.patch.object(main._FONT_AUTO_FILE.__class__, "read_text", return_value=json.dumps(sample)):
                added = main._load_auto_fonts()
            self.assertEqual(added, ["Ramsha-Regular"])
            payload = main.font_payload({"label": "Ramsha Regular", "value": "Ramsha-Regular"})
            self.assertEqual(payload["src"][0]["url"], "/Fonts/Ramsha-Regular.otf")
        finally:
            main.FONT_CATALOG[:] = catalog
            main.FONT_FILES.clear()
            main.FONT_FILES.update(files)
            main.FONT_VALUES.clear()
            main.FONT_VALUES.update(values)

    def test_every_catalog_font_has_a_file(self):
        self.assertFalse(main.FONT_VALUES - set(main.FONT_FILES))
        fonts_dir = ROOT / "public" / "Fonts"
        for value, (files, _w, _i) in main.FONT_FILES.items():
            for name in files:
                self.assertTrue((fonts_dir / name).is_file(), f"{value}: {name}")


if __name__ == "__main__":
    unittest.main()
