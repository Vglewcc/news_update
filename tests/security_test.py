"""
Comprehensive Security & Injection Test Suite for NewsHub.
Tests: SQLi, XSS, CSRF, SSRF, IDOR, Email Header Injection, Encryption at Rest,
Session Revocation, Privilege Escalation, Rate Limiting, and Security Headers.
"""
import os
import sqlite3
import tempfile
import unittest

# Use an isolated temporary database so real user data is never touched
_tmp_dir = tempfile.mkdtemp(prefix="newshub_sec_test_")
import db
db.DB_PATH = os.path.join(_tmp_dir, "test_security.db")
db.init_db()

import app as app_module
import security


class NewsHubSecurityTest(unittest.TestCase):
    def setUp(self):
        security.rate_limiter._hits.clear()
        self.app = app_module.app
        self.app.config["TESTING"] = True
        self.client = self.app.test_client()

    def _register(self, client, email, password, name="Test User"):
        return client.post(
            "/api/auth/register",
            json={"email": email, "password": password, "display_name": name},
        )

    def _login(self, client, email, password):
        return client.post("/api/auth/login", json={"email": email, "password": password})

    def test_01_security_headers_present(self):
        resp = self.client.get("/")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.headers.get("X-Content-Type-Options"), "nosniff")
        self.assertEqual(resp.headers.get("X-Frame-Options"), "DENY")
        self.assertIn("script-src 'self'", resp.headers.get("Content-Security-Policy", ""))
        self.assertIn("frame-ancestors 'none'", resp.headers.get("Content-Security-Policy", ""))

    def test_02_unauthenticated_access_blocked(self):
        for method, path in [
            ("GET", "/api/user/preferences"),
            ("POST", "/api/user/preferences"),
            ("GET", "/api/notifications"),
            ("POST", "/api/notifications/read"),
            ("POST", "/api/articles/1/save"),
            ("POST", "/api/crawl"),
            ("POST", "/api/sources"),
            ("POST", "/api/settings"),
        ]:
            resp = self.client.open(path, method=method, json={})
            self.assertEqual(resp.status_code, 401, f"{method} {path} should require auth")

    def test_03_weak_password_and_user_enumeration_protection(self):
        # Weak password rejected
        r_weak = self._register(self.client, "weak@outlook.com", "12345")
        self.assertEqual(r_weak.status_code, 400)

        # Valid admin user (first user)
        r_ok = self._register(self.client, "alice@outlook.com", "SecurePass123", "Alice")
        self.assertEqual(r_ok.status_code, 201)
        data = r_ok.get_json()
        self.assertNotIn("password_hash", str(data))
        self.assertEqual(data["user"]["role"], "admin")

        # Verify HttpOnly and SameSite=Lax on session cookie
        set_cookie = r_ok.headers.get("Set-Cookie", "")
        self.assertIn("HttpOnly", set_cookie)
        self.assertIn("SameSite=Lax", set_cookie)

        # User enumeration check: wrong password vs non-existent user must return identical message & status
        c2 = self.app.test_client()
        r_wrong_pw = self._login(c2, "alice@outlook.com", "WrongPass999")
        r_no_user = self._login(c2, "nobody999@outlook.com", "WrongPass999")
        self.assertEqual(r_wrong_pw.status_code, 401)
        self.assertEqual(r_no_user.status_code, 401)
        self.assertEqual(r_wrong_pw.get_json()["error"], r_no_user.get_json()["error"])

    def test_04_csrf_protection_enforced(self):
        c = self.app.test_client()
        r = self._register(c, "csrfuser@gmail.com", "StrongPass99", "CSRF User")
        self.assertEqual(r.status_code, 201)
        csrf = r.get_json()["csrf_token"]

        # Without CSRF token -> 403
        r_no_csrf = c.post("/api/user/preferences", json={"notify_email": True})
        self.assertEqual(r_no_csrf.status_code, 403)

        # With forged CSRF token -> 403
        r_bad_csrf = c.post(
            "/api/user/preferences",
            json={"notify_email": True},
            headers={"X-CSRF-Token": "forged-token-123"},
        )
        self.assertEqual(r_bad_csrf.status_code, 403)

        # With valid CSRF token -> 200
        r_good = c.post(
            "/api/user/preferences",
            json={"notify_email": True, "email_provider": "outlook", "recipient_email": "csrfuser@outlook.com"},
            headers={"X-CSRF-Token": csrf},
        )
        self.assertEqual(r_good.status_code, 200)

    def test_05_sql_injection_blocked(self):
        sqli_payloads = [
            "' OR '1'='1' --",
            "alice@outlook.com' OR 1=1 --",
            "'; DROP TABLE users; --",
            "' UNION SELECT email, password_hash, role, '', '', '', '', '', '', '', '' FROM users --",
        ]
        # 1. Login SQLi
        for p in sqli_payloads:
            r = self._login(self.client, p, "anything123")
            self.assertEqual(r.status_code, 401, f"Login SQLi should fail: {p}")

        # 2. Feed search SQLi
        for p in sqli_payloads:
            r = self.client.get("/api/feed", query_string={"q": p})
            self.assertEqual(r.status_code, 200)
            body = r.get_data(as_text=True)
            self.assertNotIn("scrypt:", body)
            self.assertNotIn("alice@outlook.com", body)

        # 3. source_id SQLi
        r_sid = self.client.get("/api/feed", query_string={"source_id": "1 OR 1=1"})
        self.assertEqual(r_sid.status_code, 400)

        # Verify users table is still intact
        with db.get_db() as conn:
            cnt = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            self.assertGreaterEqual(cnt, 1)

    def test_06_encryption_at_rest_and_no_secret_leakage(self):
        c = self.app.test_client()
        r = self._register(c, "outlook_owner@outlook.com", "OutlookPass123", "Outlook Owner")
        self.assertEqual(r.status_code, 201)
        csrf = r.get_json()["csrf_token"]
        uid = r.get_json()["user"]["id"]

        secret_app_pw = "MySuperSecret-Outlook-AppPassword-9876!"
        r_save = c.post(
            "/api/user/preferences",
            json={
                "notify_email": True,
                "email_provider": "outlook",
                "recipient_email": "outlook_owner@outlook.com",
                "use_custom_smtp": True,
                "smtp_user": "outlook_owner@outlook.com",
                "smtp_password": secret_app_pw,
            },
            headers={"X-CSRF-Token": csrf},
        )
        self.assertEqual(r_save.status_code, 200)
        # API must never echo back the plaintext SMTP password
        self.assertNotIn(secret_app_pw, r_save.get_data(as_text=True))

        # Check raw SQLite database: secret must be encrypted (Fernet), not plaintext
        conn = sqlite3.connect(db.DB_PATH)
        row = conn.execute(
            "SELECT smtp_password_enc FROM user_notification_prefs WHERE user_id = ?", (uid,)
        ).fetchone()
        conn.close()
        self.assertIsNotNone(row)
        self.assertTrue(row[0].startswith("gAAAAA"), "SMTP password must be Fernet-encrypted at rest")
        self.assertNotIn(secret_app_pw, row[0])
        self.assertEqual(security.decrypt_secret(row[0]), secret_app_pw)

        # GET /api/user/preferences must never expose secret
        r_get = c.get("/api/user/preferences")
        self.assertEqual(r_get.status_code, 200)
        self.assertNotIn(secret_app_pw, r_get.get_data(as_text=True))
        self.assertTrue(r_get.get_json()["preferences"]["has_smtp_password"])

    def test_07_idor_and_cross_user_isolation(self):
        c_a = self.app.test_client()
        c_b = self.app.test_client()
        ra = self._register(c_a, "user_a@outlook.com", "PasswordA123", "User A")
        rb = self._register(c_b, "user_b@gmail.com", "PasswordB123", "User B")
        csrf_a = ra.get_json()["csrf_token"]
        csrf_b = rb.get_json()["csrf_token"]
        uid_a = ra.get_json()["user"]["id"]

        # Ensure an article exists in the isolated test DB
        src_id = db.list_sources()[0]["id"]
        inserted = db.insert_articles(
            src_id, "FIT", [{"title": "Test Article", "url": "https://example.com/art-1", "summary": "S"}]
        )
        art_id = inserted[0]["id"] if inserted else 1

        # Add a private notification only for User A
        notif_id_a = db.add_notification(
            uid_a,
            {"id": art_id, "title": "Private Alert For User A Only", "summary": "Secret", "url": "https://example.com/art-1", "source_name": "FIT"},
        )
        # User A saves article
        c_a.post(f"/api/articles/{art_id}/save", headers={"X-CSRF-Token": csrf_a})

        # User B must NOT see User A's notification or saved article
        notifs_b = c_b.get("/api/notifications").get_json()
        self.assertNotIn("Private Alert For User A Only", str(notifs_b))

        # User B tries to mark User A's notification as read -> must NOT affect User A
        c_b.post("/api/notifications/read", json={"id": notif_id_a}, headers={"X-CSRF-Token": csrf_b})
        notifs_a = c_a.get("/api/notifications").get_json()
        self.assertEqual(notifs_a["unread"], 1)

        # User B (non-admin) tries to change system settings -> 403 Forbidden
        r_priv = c_b.post(
            "/api/settings",
            json={"crawl_interval_hours": 1},
            headers={"X-CSRF-Token": csrf_b},
        )
        self.assertEqual(r_priv.status_code, 403)

    def test_08_ssrf_and_url_scheme_injection_blocked(self):
        c = self.app.test_client()
        r = self._login(c, "alice@outlook.com", "SecurePass123")
        csrf = r.get_json()["csrf_token"]

        bad_urls = [
            "http://127.0.0.1:5050/api/auth/me",
            "http://localhost/admin",
            "http://169.254.169.254/latest/meta-data/",
            "http://192.168.1.1/",
            "http://10.0.0.1/internal",
            "file:///etc/passwd",
            "javascript:alert(1)",
            "http://user:pass@example.com/feed",
        ]
        for bad_url in bad_urls:
            resp = c.post(
                "/api/sources",
                json={"name": "Bad Source", "url": bad_url},
                headers={"X-CSRF-Token": csrf},
            )
            self.assertEqual(resp.status_code, 400, f"SSRF/XSS URL should be blocked: {bad_url}")

        # Internal SMTP host & ntfy server blocked
        r_smtp = c.post(
            "/api/user/preferences",
            json={
                "notify_email": True,
                "email_provider": "custom",
                "recipient_email": "ssrf_tester@outlook.com",
                "use_custom_smtp": True,
                "smtp_host": "127.0.0.1",
                "smtp_port": 587,
            },
            headers={"X-CSRF-Token": csrf},
        )
        self.assertEqual(r_smtp.status_code, 400)

        r_ntfy = c.post(
            "/api/user/preferences",
            json={
                "notify_ntfy": True,
                "ntfy_topic": "mytopic123",
                "ntfy_server": "http://127.0.0.1:8080",
            },
            headers={"X-CSRF-Token": csrf},
        )
        self.assertEqual(r_ntfy.status_code, 400)

    def test_09_email_header_injection_blocked(self):
        c = self.app.test_client()
        r = self._register(c, "hdr_tester@outlook.com", "HeaderPass123", "Header Tester")
        csrf = r.get_json()["csrf_token"]

        r_inj = c.post(
            "/api/user/preferences",
            json={
                "notify_email": True,
                "email_provider": "outlook",
                "recipient_email": "victim@outlook.com\r\nBcc: attacker@evil.com",
            },
            headers={"X-CSRF-Token": csrf},
        )
        self.assertEqual(r_inj.status_code, 400)

    def test_10_session_revocation_on_logout(self):
        c = self.app.test_client()
        r = self._register(c, "logout_user@outlook.com", "LogoutPass123", "Logout User")
        csrf = r.get_json()["csrf_token"]

        # Extract raw cookie value
        raw_cookie = c.get_cookie("newshub_session").value
        # Verify raw session token is NOT stored in plaintext in DB
        with db.get_db() as conn:
            plain = conn.execute(
                "SELECT id FROM user_sessions WHERE token_hash = ?", (raw_cookie,)
            ).fetchone()
            self.assertIsNone(plain, "Raw session token must be hashed in DB")

        # Logout
        r_out = c.post("/api/auth/logout", json={}, headers={"X-CSRF-Token": csrf})
        self.assertEqual(r_out.status_code, 200)

        # Replay old session cookie -> must be rejected (401)
        c.set_cookie("newshub_session", raw_cookie)
        r_replay = c.get("/api/user/preferences")
        self.assertEqual(r_replay.status_code, 401)

    def test_11_brute_force_rate_limiting(self):
        c = self.app.test_client()
        hit_429 = False
        for i in range(12):
            r = self._login(c, "alice@outlook.com", f"WrongPass{i}")
            if r.status_code == 429:
                hit_429 = True
                break
        self.assertTrue(hit_429, "Brute-force login attempts must trigger HTTP 429 rate limit")

    def test_12_study_idor_ssrf_and_source_admin_lock(self):
        c_a = self.app.test_client()
        c_b = self.app.test_client()
        ra = self._register(c_a, "study_a@outlook.com", "StudyPassA123", "Study A")
        rb = self._register(c_b, "study_b@gmail.com", "StudyPassB123", "Study B")
        csrf_a = ra.get_json()["csrf_token"]
        csrf_b = rb.get_json()["csrf_token"]

        # Non-admin student CAN add their own faculty source (201)
        r_src = c_a.post(
            "/api/sources",
            json={"name": "Khoa Toán - Tin", "url": "https://math.hcmus.edu.vn/"},
            headers={"X-CSRF-Token": csrf_a},
        )
        self.assertEqual(r_src.status_code, 201)
        my_src_id = r_src.get_json()["id"]

        # Student B CANNOT delete Student A's source or Admin's system source (403)
        r_del_other = c_b.delete(f"/api/sources/{my_src_id}", headers={"X-CSRF-Token": csrf_b})
        self.assertEqual(r_del_other.status_code, 403)
        r_del_sys = c_a.delete("/api/sources/1", headers={"X-CSRF-Token": csrf_a})
        self.assertEqual(r_del_sys.status_code, 403)

        # User A creates a course & DRL record
        rc = c_a.post(
            "/api/study/courses",
            json={"semester": 1, "code": "CSC10013", "name": "Cơ sở lập trình AI", "credits": 4, "score": 9.5},
            headers={"X-CSRF-Token": csrf_a},
        )
        self.assertEqual(rc.status_code, 201)
        course_id_a = rc.get_json()["id"]

        rd = c_a.post(
            "/api/study/drl",
            json={"term_name": "HK1 (2026-2027)", "c1": 20, "c2": 25, "c3": 18, "c4": 22, "c5": 8},
            headers={"X-CSRF-Token": csrf_a},
        )
        self.assertEqual(rd.status_code, 200)
        drl_id_a = rd.get_json()["drl"][0]["id"]

        # User B tries to edit/delete User A's course (IDOR) -> must fail (404) & leave User A intact
        r_idor_put = c_b.put(
            f"/api/study/courses/{course_id_a}",
            json={"score": 1.0},
            headers={"X-CSRF-Token": csrf_b},
        )
        self.assertEqual(r_idor_put.status_code, 404)
        c_b.delete(f"/api/study/courses/{course_id_a}", headers={"X-CSRF-Token": csrf_b})
        c_b.delete(f"/api/study/drl/{drl_id_a}", headers={"X-CSRF-Token": csrf_b})

        state_a = c_a.get("/api/study/state").get_json()
        self.assertEqual(len(state_a["courses"]), 1)
        self.assertEqual(state_a["courses"][0]["score"], 9.5)
        self.assertEqual(len(state_a["drl"]), 1)

        # SSRF on /api/study/import-url blocked
        r_ssrf = c_a.post(
            "/api/study/import-url",
            json={"url": "http://127.0.0.1:5050/api/auth/me"},
            headers={"X-CSRF-Token": csrf_a},
        )
        self.assertEqual(r_ssrf.status_code, 400)


if __name__ == "__main__":
    unittest.main(verbosity=2)
