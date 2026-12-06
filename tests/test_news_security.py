import socket
import unittest
from unittest.mock import patch

from api.main import _check_news_url, _resolve_public_addresses


class NewsUrlSecurityTests(unittest.TestCase):
    def test_accepts_public_http_and_https_urls(self):
        _check_news_url("https://example.com/article")
        _check_news_url("http://example.com:80/article")

    def test_rejects_non_web_and_internal_urls(self):
        for url in (
            "file:///etc/passwd",
            "http://127.0.0.1/",
            "http://[::1]/",
            "http://user:password@example.com/",
            "https://example.com:8443/",
        ):
            with self.subTest(url=url), self.assertRaises(ValueError):
                _check_news_url(url)

    def test_rejects_private_dns_answers(self):
        records = [
            (socket.AF_INET, socket.SOCK_STREAM, socket.IPPROTO_TCP, "", ("93.184.216.34", 80)),
            (socket.AF_INET, socket.SOCK_STREAM, socket.IPPROTO_TCP, "", ("10.0.0.4", 80)),
        ]
        with patch("api.main.socket.getaddrinfo", return_value=records):
            with self.assertRaises(ValueError):
                _resolve_public_addresses("news.example", 443)

    def test_returns_only_validated_public_addresses(self):
        records = [
            (socket.AF_INET, socket.SOCK_STREAM, socket.IPPROTO_TCP, "", ("93.184.216.34", 80)),
        ]
        with patch("api.main.socket.getaddrinfo", return_value=records):
            self.assertEqual(_resolve_public_addresses("news.example", 443), ["93.184.216.34"])


if __name__ == "__main__":
    unittest.main()
