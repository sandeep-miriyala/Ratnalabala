"""api/main.py unit tests (Python stdlib unittest మాత్రమే — కొత్త package అక్కర్లేదు).

నడపడానికి (repo root నుంచి):
    python -m unittest discover -s tests/python -v

Database, Groq, Redis, internet ఏవీ అక్కర్లేదు: ఇవి శుద్ధమైన (pure) functions,
admin login లోని ముందస్తు తనిఖీలు, handler లోని origin / cookie తనిఖీలు మాత్రమే పరీక్షిస్తాయి.
"""

from __future__ import annotations

import json
import os
import sys
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "api"))

import main  # noqa: E402  (api/main.py)


class FontTests(unittest.TestCase):
    def test_device_for_width(self):
        self.assertEqual(main.device_for_width(390), "phone")
        self.assertEqual(main.device_for_width(599), "phone")
        self.assertEqual(main.device_for_width(600), "tablet")
        self.assertEqual(main.device_for_width(1023), "tablet")
        self.assertEqual(main.device_for_width(1024), "desktop")

    def test_decide_font_unknown_type_falls_back_to_ui(self):
        a = main.decide_font("no-such-type", 1200)
        b = main.decide_font("ui", 1200)
        self.assertEqual(a, b)

    def test_decide_font_clamps_silly_widths(self):
        self.assertEqual(main.decide_font("ui", -5), main.decide_font("ui", 240))
        self.assertEqual(main.decide_font("ui", 10**9), main.decide_font("ui", 7680))

    def test_pick_font_returns_known_font(self):
        for kind in main.CONTENT_TYPES:
            font = main.pick_font(kind)
            self.assertTrue(font in main.FONT_VALUES or font == main.DEFAULT_FONT, font)

    def test_first_accepts_lists_and_strings(self):
        self.assertEqual(main._first({"a": ["x", "y"]}, "a", "d"), "x")
        self.assertEqual(main._first({"a": "  z "}, "a", "d"), "z")
        self.assertEqual(main._first({"a": []}, "a", "d"), "d")
        self.assertEqual(main._first({}, "a", "d"), "d")
        self.assertEqual(main._first({"a": "   "}, "a", "d"), "d")


class TextTests(unittest.TestCase):
    def test_chunk_text_respects_limit(self):
        text = "అమ్మ ఒడి. " * 200
        chunks = main.chunk_text(text, max_chars=100)
        self.assertTrue(chunks)
        self.assertTrue(all(len(c) <= 100 for c in chunks))
        self.assertEqual("".join(chunks).replace(" ", ""), text.replace(" ", ""))

    def test_chunk_text_splits_long_sentence(self):
        long = "అ" * 250
        chunks = main.chunk_text(long, max_chars=100)
        self.assertEqual([len(c) for c in chunks], [100, 100, 50])

    def test_chunk_text_empty(self):
        self.assertEqual(main.chunk_text(""), [])

    def test_sanitize_telugu_collapses_space(self):
        out = main.sanitize_telugu("  తెలుగు \n\n  భాష  ")
        self.assertEqual(out, "తెలుగు భాష")

    def test_strip_markdown(self):
        self.assertEqual(main.strip_markdown("**బలం** మరియు *సొగసు*"), "బలం మరియు సొగసు")
        self.assertEqual(main.strip_markdown("# శీర్షిక\n- ఒకటి\n* రెండు"), "శీర్షిక\nఒకటి\nరెండు")

    def test_snippet(self):
        self.assertEqual(main._snippet("  చిన్న  "), "చిన్న")
        long = "క" * (main.BHAVALAMALA_SNIPPET_CHARS + 10)
        out = main._snippet(long)
        self.assertTrue(out.endswith("…"))
        self.assertEqual(len(out), main.BHAVALAMALA_SNIPPET_CHARS + 1)

    def test_join_lines_keeps_sentence_ends(self):
        text = "ఇది ఒక పొడవైన వాక్యం యొక్క మొదటి భాగం, ఇంకా కొనసాగుతూనే ఉంది\nరెండో భాగం."
        self.assertNotIn("\n", main._join_lines(text))
        self.assertIn("\n", main._join_lines("శీర్షిక\nమొదటి వాక్యం."))


class PoemTests(unittest.TestCase):
    def test_normalize_poem_text(self):
        self.assertEqual(main._normalize_poem_text("  అ \r\n  ఆ  \n"), "అ\nఆ")
        self.assertEqual(main._normalize_poem_text(None), "")

    def test_pick_poem_row(self):
        rows = [{"content": "ఒకటి"}, {"content": "రెండు\n"}]
        self.assertIsNone(main.pick_poem_row([]))
        self.assertIs(main.pick_poem_row(rows[:1], "ఏదైనా"), rows[0])
        self.assertIs(main.pick_poem_row(rows, " రెండు "), rows[1])
        self.assertIs(main.pick_poem_row(rows, "లేదు"), rows[0])

    def test_safe_paths_block_traversal(self):
        for bad in ("", "   ", "../../etc", "/etc"):
            with self.assertRaises(ValueError, msg=bad):
                main.safe_collection_path(bad)
        with self.assertRaises(ValueError):
            main.safe_poem_path("x", "../../secret.md")
        with self.assertRaises(ValueError):
            main.safe_poem_path("x", "poem.txt")
        with self.assertRaises(ValueError):
            main.safe_poem_path("x", "")


class NewsUrlTests(unittest.TestCase):
    def test_public_urls_pass(self):
        main._check_news_url("https://www.example.com/news/1")
        main._check_news_url("http://telugu.example.org/")

    def test_internal_urls_blocked(self):
        for url in (
            "ftp://example.com",
            "https://localhost/x",
            "http://127.0.0.1:8080",
            "http://10.0.0.5",
            "http://192.168.1.1",
            "http://172.16.0.1",
            "http://169.254.169.254/latest/meta-data",
            "http://printer.local",
            "http://db.internal",
            "http://[::1]/",
            "http://[fd00::1]/",
            "http://app.localhost/",
            "not a url",
        ):
            with self.assertRaises(ValueError, msg=url):
                main._check_news_url(url)


class SearchMathTests(unittest.TestCase):
    def test_grams_and_cosine(self):
        a = main.weigh(main._tf_slots(main.text_grams("తెలుగు పద్యం")), [1.0] * main.VEC_DIM)
        b = main.weigh(main._tf_slots(main.text_grams("తెలుగు పద్యం")), [1.0] * main.VEC_DIM)
        c = main.weigh(main._tf_slots(main.text_grams("ఆకాశం నీలం")), [1.0] * main.VEC_DIM)
        self.assertAlmostEqual(main.cosine(a, b), 1.0, places=6)
        self.assertLess(main.cosine(a, c), 0.5)

    def test_slot_is_stable(self):
        self.assertEqual(main._slot(" తె"), main._slot(" తె"))
        i, sign = main._slot("abc")
        self.assertTrue(0 <= i < main.VEC_DIM)
        self.assertIn(sign, (1.0, -1.0))

    def test_sparsevec_format(self):
        self.assertEqual(main.to_sparsevec({0: 0.5, 9: -0.25, 3: 0.0}), "{1:0.500000,10:-0.250000}/" + str(main.VEC_DIM))

    def test_build_idf_rare_terms_weigh_more(self):
        idf = main.build_idf([{1: 1.0, 2: 1.0}, {1: 1.0}])
        self.assertGreater(idf[2], idf[1])

    def test_diversify_by_mala(self):
        rows = [{"mala": "a", "similarity": 0.9 - i / 100} for i in range(6)] + [{"mala": "b", "similarity": 0.5}]
        out = main.diversify_by_mala(rows, 4)
        self.assertEqual(len(out), 4)
        self.assertIn("b", [r["mala"] for r in out])
        sims = [r["similarity"] for r in out]
        self.assertEqual(sims, sorted(sims, reverse=True))

    def test_to_pgvector_normalizes(self):
        vec = [3.0, 4.0] + [0.0] * (main.BHAVALAMALA_EMBEDDING_DIM - 2)
        out = main._to_pgvector(vec)
        self.assertTrue(out.startswith("[0.6000000,0.8000000,"))
        with self.assertRaises(main.AIServiceError):
            main._to_pgvector([1.0, 2.0])

    def test_valid_doc_id(self):
        good = "123e4567-e89b-12d3-a456-426614174000"
        self.assertEqual(main._valid_doc_id(good.upper()), good)
        with self.assertRaises(main.PdfRuleError):
            main._valid_doc_id("../etc/passwd")


class AdminTests(unittest.TestCase):
    def test_digests(self):
        self.assertEqual(len(main._admin_token_digest("abc")), 64)
        d1 = main._admin_password_digest("pw", b"salt" * 4, 1000)
        d2 = main._admin_password_digest("pw", b"salt" * 4, 1000)
        d3 = main._admin_password_digest("pw2", b"salt" * 4, 1000)
        self.assertEqual(d1, d2)
        self.assertNotEqual(d1, d3)

    def test_env_password_matches(self):
        env = {"ADMIN_USERNAME": "Sandeep", "ADMIN_INITIAL_PASSWORD": "a-long-secret-123"}
        with mock.patch.dict(os.environ, env, clear=False):
            self.assertTrue(main._admin_env_password_matches("sandeep", "a-long-secret-123"))
            self.assertFalse(main._admin_env_password_matches("sandeep", "wrong"))
            self.assertFalse(main._admin_env_password_matches("other", "a-long-secret-123"))
        with mock.patch.dict(os.environ, {"ADMIN_USERNAME": "sandeep", "ADMIN_INITIAL_PASSWORD": "short"}, clear=False):
            self.assertFalse(main._admin_env_password_matches("sandeep", "short"))

    def test_bootstrap_needs_strong_secret(self):
        cursor = mock.Mock()
        with mock.patch.dict(os.environ, {"ADMIN_USERNAME": "sandeep", "ADMIN_INITIAL_PASSWORD": "tiny"}, clear=False):
            self.assertFalse(main._bootstrap_admin_if_empty(cursor, "sandeep"))
        cursor.execute.assert_not_called()
        with mock.patch.dict(os.environ, {"ADMIN_USERNAME": "sandeep", "ADMIN_INITIAL_PASSWORD": "x" * 20}, clear=False):
            self.assertTrue(main._bootstrap_admin_if_empty(cursor, "sandeep"))
            self.assertFalse(main._bootstrap_admin_if_empty(cursor, "someone"))
        self.assertEqual(cursor.execute.call_count, 1)

    def test_login_without_database(self):
        with mock.patch.object(main, "RATNALABALA_DATABASE_URL", ""):
            status, body, token = main.admin_login(b'{"username":"sandeep","password":"x"}')
        self.assertEqual(status, 503)
        self.assertIsNone(token)

    def test_login_rejects_bad_requests_before_database(self):
        with mock.patch.object(main, "RATNALABALA_DATABASE_URL", "postgres://unused"), mock.patch.object(main.psycopg, "connect") as connect:
            for raw, want in (
                (b"", 400),
                (b"x" * 5000, 400),
                (b"not json", 400),
                (b"[1,2]", 400),
                (json.dumps({"username": 1, "password": "x"}).encode(), 400),
                (json.dumps({"username": "a b!", "password": "x"}).encode(), 401),
                (json.dumps({"username": "sandeep", "password": ""}).encode(), 401),
            ):
                status, _, token = main.admin_login(raw)
                self.assertEqual(status, want, raw[:40])
                self.assertIsNone(token)
            connect.assert_not_called()

    def test_logout_with_bad_token_skips_database(self):
        # తప్పు token: database ను తాకదు (cookie మాత్రం handler తుడిచేస్తుంది)
        with mock.patch.object(main.psycopg, "connect") as connect:
            status, _ = main.admin_logout("bad token")
        self.assertIn(status, (200, 400, 401))
        connect.assert_not_called()


class HandlerTests(unittest.TestCase):
    """Handler ను socket లేకుండా: headers మాత్రమే పెట్టి."""

    def make(self, headers: dict[str, str]):
        h = object.__new__(main.handler)
        h.headers = headers
        return h

    def test_same_origin(self):
        self.assertTrue(self.make({"Origin": "https://ratnalabala.vercel.app", "Host": "ratnalabala.vercel.app"})._same_origin_request())
        # Vercel: అసలు domain x-forwarded-host లో
        self.assertTrue(
            self.make({"Origin": "https://ratnalabala.vercel.app", "Host": "internal-xyz", "x-forwarded-host": "ratnalabala.vercel.app"})._same_origin_request()
        )
        self.assertFalse(self.make({"Origin": "https://evil.example", "Host": "ratnalabala.vercel.app"})._same_origin_request())
        self.assertFalse(self.make({"Host": "ratnalabala.vercel.app"})._same_origin_request())

    def test_admin_cookie(self):
        c = self.make({"x-forwarded-proto": "https"})._admin_cookie_headers("tok", 60)["Set-Cookie"]
        for part in ("rb_admin_session=tok", "HttpOnly", "SameSite=Strict", "Max-Age=60", "Secure", "Path=/"):
            self.assertIn(part, c)
        plain = self.make({})._admin_cookie_headers("", 0)["Set-Cookie"]
        self.assertNotIn("Secure", plain)
        self.assertIn("Max-Age=0", plain)


if __name__ == "__main__":
    unittest.main()
