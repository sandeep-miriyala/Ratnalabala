"""ఆటల ప్రగతి / నా చదువు కలపడం (api/_users.py), రోజువారీ admin సారాంశం (api/main.admin_digest).

    python -m unittest discover -s tests/python -v
"""

from __future__ import annotations

import os
import sys
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "api"))

import _users as users  # noqa: E402
import main  # noqa: E402


def rec(rid, **kw):
    base = {"id": rid, "kind": "poem", "title": "పద్యం", "module": "శతకమాల", "href": "/shatakamu", "favorite": False,
            "openCount": 1, "readingSeconds": 10, "lastReadAt": 1000}
    base.update(kw)
    return base


class MergeTests(unittest.TestCase):
    def test_games_keep_best_stars(self):
        m = users.merge_progress({"games": {"letters": {"1": 3, "2": 1}}}, {"games": {"letters": {"2": 2, "3": 1}, "numbers": {"1": 1}}})
        self.assertEqual(m["games"]["letters"], {"1": 3, "2": 2, "3": 1})
        self.assertEqual(m["games"]["numbers"], {"1": 1})

    def test_games_reject_bad_values(self):
        m = users.merge_progress({}, {"games": {"letters": {"9": 3, "1": 7, "2": "x"}, "hack": {"1": 3}}})
        self.assertEqual(m["games"]["letters"], {})
        self.assertNotIn("hack", m["games"])

    def test_reading_counts_never_go_down(self):
        m = users.merge_progress({"reading": [rec("a", openCount=5, readingSeconds=100, lastReadAt=5000)]},
                                 {"reading": [rec("a", openCount=2, readingSeconds=300, lastReadAt=3000)]})
        r = m["reading"][0]
        self.assertEqual((r["openCount"], r["readingSeconds"], r["lastReadAt"]), (5, 300, 5000))

    def test_latest_favorite_change_wins(self):
        old = {"reading": [rec("a", favorite=True, favoriteAt=100, favUpdatedAt=100)]}
        unfav = {"reading": [rec("a", favorite=False, favUpdatedAt=200)]}
        self.assertFalse(users.merge_progress(old, unfav)["reading"][0]["favorite"])
        stale = {"reading": [rec("a", favorite=False, favUpdatedAt=50)]}
        self.assertTrue(users.merge_progress(old, stale)["reading"][0]["favorite"])

    def test_reading_validation(self):
        bad = [rec("x", href="https://evil.example"), rec("", kind="poem"), rec("y", kind="spam"), "junk"]
        self.assertEqual(users.merge_progress({}, {"reading": bad})["reading"], [])
        ok = users.merge_progress({}, {"reading": [rec("b", kind="essay", title="  పెద్ద   శీర్షిక ")]})["reading"][0]
        self.assertEqual(ok["title"], " పెద్ద శీర్షిక ")

    def test_reading_capped(self):
        many = [rec(f"r{i}", lastReadAt=i) for i in range(users.READING_MAX + 50)]
        self.assertEqual(len(users.merge_progress({}, {"reading": many})["reading"]), users.READING_MAX)


class DigestTests(unittest.TestCase):
    def test_needs_secret(self):
        with mock.patch.dict(os.environ, {"CRON_SECRET": ""}):
            self.assertEqual(main.admin_digest("x")[0], 503)
        with mock.patch.dict(os.environ, {"CRON_SECRET": "right"}):
            self.assertEqual(main.admin_digest("wrong")[0], 401)
            self.assertEqual(main.admin_digest("")[0], 401)


if __name__ == "__main__":
    unittest.main()
