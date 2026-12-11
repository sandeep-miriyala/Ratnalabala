"""పాఠకుల రచనలు (api/_writings.py) — database అక్కర్లేని తనిఖీలు, వ్యాసం JSON.

    python -m unittest discover -s tests/python -v
"""

from __future__ import annotations

import base64
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "api"))

import _writings as w  # noqa: E402

TELUGU = "మా ఊరి చివర ఒక పెద్ద చెరువు ఉంది. వేసవిలో పిల్లలందరూ అక్కడే ఆడుకుంటారు. " * 3
PDF = "data:application/pdf;base64," + base64.b64encode(b"%PDF-1.4\n%fake\n").decode()


def ok_body(**over):
    body = {"title": "మా ఊరి చెరువు", "kind": "vyasam", "author": "రచయిత", "body": TELUGU, "consent": True}
    body.update(over)
    return body


class ValidateTests(unittest.TestCase):
    def test_good(self):
        clean, err = w.validate(ok_body())
        self.assertEqual(err, "")
        self.assertEqual(clean["kind"], "vyasam")
        self.assertIsNone(clean["pdf"])

    def test_title_and_kind(self):
        self.assertIsNone(w.validate(ok_body(title="అ"))[0])
        self.assertIsNone(w.validate(ok_body(title="x" * 151))[0])
        self.assertIsNone(w.validate(ok_body(kind="spam"))[0])

    def test_consent_must_be_true(self):
        self.assertIsNone(w.validate(ok_body(consent=False))[0])
        self.assertIsNone(w.validate(ok_body(consent="yes"))[0])

    def test_short_text_needs_pdf(self):
        self.assertIsNone(w.validate(ok_body(body="చిన్నది"))[0])
        clean, err = w.validate(ok_body(body="", pdf=PDF))
        self.assertEqual(err, "")
        self.assertTrue(clean["pdf"].startswith(b"%PDF-"))

    def test_mostly_english_rejected(self):
        self.assertIsNone(w.validate(ok_body(body="This is an English essay. " * 10))[0])

    def test_fake_pdf_rejected(self):
        fake = "data:application/pdf;base64," + base64.b64encode(b"<html>not a pdf</html>").decode()
        self.assertIsNone(w.validate(ok_body(pdf=fake))[0])
        self.assertIsNone(w.validate(ok_body(pdf="data:application/pdf;base64,@@@"))[0])

    def test_too_big_pdf_rejected(self):
        big = "data:application/pdf;base64," + base64.b64encode(b"%PDF-" + b"0" * (w.PDF_MAX_BYTES + 10)).decode()
        self.assertIsNone(w.decode_pdf(big))

    def test_body_cleaned(self):
        clean, _ = w.validate(ok_body(body="మొదటి పేరా  \r\n\r\n\r\n\r\nరెండో\x00 పేరా " + TELUGU))
        self.assertNotIn("\r", clean["body"])
        self.assertNotIn("\x00", clean["body"])
        self.assertNotIn("\n\n\n", clean["body"])

    def test_too_long(self):
        self.assertIsNone(w.validate(ok_body(body="అ" * (w.BODY_MAX + 1)))[0])

    def test_telugu_share(self):
        self.assertEqual(w.telugu_share(""), 0.0)
        self.assertEqual(w.telugu_share("తెలుగు"), 1.0)
        self.assertLess(w.telugu_share("abc తె"), 0.5)


class FakeCursor:
    def __init__(self, rowcount=1):
        self.sql: list[tuple[str, tuple]] = []
        self.rowcount = rowcount

    def execute(self, sql, args=()):
        self.sql.append((sql, args))


class AdminReviewTests(unittest.TestCase):
    def setUp(self):
        w._ready = True  # schema అడగకుండా

    def test_bad_status(self):
        self.assertEqual(w.admin_review(FakeCursor(), {"id": 1, "status": "maybe"})[0], 400)

    def test_approve_with_edits(self):
        cur = FakeCursor()
        status, _ = w.admin_review(cur, {"id": "7", "status": "approved", "title": "కొత్త శీర్షిక", "body": "పాఠం", "note": "బాగుంది"})
        self.assertEqual(status, 200)
        sql, args = cur.sql[-1]
        self.assertIn("title = %s", sql)
        self.assertIn("body = %s", sql)
        self.assertEqual(args[-1], 7)
        self.assertEqual(args[0], "approved")

    def test_delete(self):
        cur = FakeCursor()
        self.assertEqual(w.admin_review(cur, {"id": 3, "delete": True})[0], 200)
        self.assertTrue(cur.sql[-1][0].startswith("DELETE"))

    def test_not_found(self):
        self.assertEqual(w.admin_review(FakeCursor(rowcount=0), {"id": 3, "status": "rejected"})[0], 404)


class VyasamDataTests(unittest.TestCase):
    def test_ai_article_clean(self):
        idx = json.loads((ROOT / "public" / "vyasalu" / "index.json").read_text(encoding="utf-8"))
        self.assertTrue(any(v["slug"] == "ai-yugamlo-bhashalu" for v in idx))
        art = json.loads((ROOT / "public" / "vyasalu" / "ai-yugamlo-bhashalu.json").read_text(encoding="utf-8"))
        text = " ".join(p for s in art["sections"] for p in s["paras"])
        self.assertGreater(len(art["sections"]), 10)
        # పాత OCR తప్పులు ఇక లేవు
        for bad in ("&]", "0010", "౦౮", "3౮45", "&!", "10॥"):
            self.assertNotIn(bad, text)
        for good in ("BHASHINI", "OCR", "Synthetic Data", "Annotated Data", "Text-to-Speech"):
            self.assertIn(good, text)
        self.assertTrue((ROOT / "public" / art["pdf"].lstrip("/")).exists())


if __name__ == "__main__":
    unittest.main()
