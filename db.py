import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta

import security

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
os.makedirs(DATA_DIR, exist_ok=True)
DB_PATH = os.path.join(DATA_DIR, "news_hub.db")


@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH, timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL UNIQUE,
                display_name TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user', -- 'admin' or 'user'
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS user_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                token_hash TEXT NOT NULL UNIQUE,
                user_id INTEGER NOT NULL,
                csrf_token TEXT NOT NULL,
                ip_addr TEXT DEFAULT '',
                user_agent TEXT DEFAULT '',
                expires_at TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS user_notification_prefs (
                user_id INTEGER PRIMARY KEY,
                notify_browser INTEGER NOT NULL DEFAULT 1,
                notify_email INTEGER NOT NULL DEFAULT 0,
                email_provider TEXT NOT NULL DEFAULT 'outlook', -- 'outlook', 'gmail', 'custom'
                recipient_email TEXT NOT NULL DEFAULT '',
                use_custom_smtp INTEGER NOT NULL DEFAULT 0,
                smtp_host TEXT NOT NULL DEFAULT 'smtp.office365.com',
                smtp_port INTEGER NOT NULL DEFAULT 587,
                smtp_user TEXT NOT NULL DEFAULT '',
                smtp_password_enc TEXT NOT NULL DEFAULT '',
                notify_ntfy INTEGER NOT NULL DEFAULT 0,
                ntfy_topic TEXT NOT NULL DEFAULT '',
                ntfy_server TEXT NOT NULL DEFAULT 'https://ntfy.sh',
                notify_keywords TEXT NOT NULL DEFAULT '',
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS sources (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                url TEXT NOT NULL UNIQUE,
                source_type TEXT NOT NULL DEFAULT 'auto',
                default_category TEXT NOT NULL DEFAULT 'Thông báo',
                item_selector TEXT DEFAULT '',
                title_selector TEXT DEFAULT '',
                link_selector TEXT DEFAULT '',
                summary_selector TEXT DEFAULT '',
                date_selector TEXT DEFAULT '',
                enabled INTEGER NOT NULL DEFAULT 1,
                owner_user_id INTEGER,
                last_crawled_at TEXT,
                last_status TEXT DEFAULT '',
                last_error TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS articles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                source_id INTEGER NOT NULL,
                source_name TEXT NOT NULL,
                title TEXT NOT NULL,
                url TEXT NOT NULL UNIQUE,
                summary TEXT DEFAULT '',
                category TEXT NOT NULL DEFAULT 'Thông báo',
                published_at TEXT NOT NULL,
                deadline_at TEXT DEFAULT '',
                is_saved INTEGER NOT NULL DEFAULT 0,
                is_read INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (source_id) REFERENCES sources(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS user_saved_articles (
                user_id INTEGER NOT NULL,
                article_id INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                PRIMARY KEY (user_id, article_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS notifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                article_id INTEGER,
                title TEXT NOT NULL,
                body TEXT DEFAULT '',
                url TEXT DEFAULT '',
                source_name TEXT DEFAULT '',
                is_read INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS user_study_profiles (
                user_id INTEGER PRIMARY KEY,
                program_id TEXT NOT NULL DEFAULT 'fit-cntt',
                class_code TEXT NOT NULL DEFAULT '',
                cohort_year INTEGER NOT NULL DEFAULT 2024,
                current_semester INTEGER NOT NULL DEFAULT 1,
                target_gpa REAL NOT NULL DEFAULT 8.0,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS user_courses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                semester INTEGER NOT NULL DEFAULT 1,
                code TEXT NOT NULL DEFAULT '',
                name TEXT NOT NULL,
                credits INTEGER NOT NULL DEFAULT 3,
                score REAL,
                is_completed INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS user_drl_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                term_name TEXT NOT NULL,
                c1 INTEGER NOT NULL DEFAULT 16,
                c2 INTEGER NOT NULL DEFAULT 25,
                c3 INTEGER NOT NULL DEFAULT 15,
                c4 INTEGER NOT NULL DEFAULT 20,
                c5 INTEGER NOT NULL DEFAULT 5,
                total INTEGER NOT NULL DEFAULT 81,
                rank_label TEXT NOT NULL DEFAULT 'Tốt',
                note TEXT DEFAULT '',
                updated_at TEXT NOT NULL,
                UNIQUE(user_id, term_name),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_user_courses_uid ON user_courses(user_id, semester);
            CREATE INDEX IF NOT EXISTS idx_user_drl_uid ON user_drl_records(user_id);

            CREATE INDEX IF NOT EXISTS idx_articles_published ON articles(published_at DESC);
            CREATE INDEX IF NOT EXISTS idx_articles_deadline ON articles(deadline_at);
            CREATE INDEX IF NOT EXISTS idx_articles_source ON articles(source_id);
            CREATE INDEX IF NOT EXISTS idx_sessions_token ON user_sessions(token_hash);
            CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);
            """
        )

        # Safe migration for existing databases
        cols = [r["name"] for r in conn.execute("PRAGMA table_info(notifications)").fetchall()]
        if "user_id" not in cols:
            conn.execute("ALTER TABLE notifications ADD COLUMN user_id INTEGER")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read)")

        src_cols = [r["name"] for r in conn.execute("PRAGMA table_info(sources)").fetchall()]
        if "owner_user_id" not in src_cols:
            conn.execute("ALTER TABLE sources ADD COLUMN owner_user_id INTEGER")

        default_settings = {
            "crawl_interval_hours": "2",
            "last_crawl_at": "",
            "last_crawl_added": "0",
            "smtp_host": "smtp.office365.com",
            "smtp_port": "587",
            "smtp_user": "",
            "smtp_password_enc": "",
        }
        for k, v in default_settings.items():
            conn.execute(
                "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", (k, v)
            )

        # Seed initial demo sources + sample articles only on fresh DB
        count = conn.execute("SELECT COUNT(*) FROM sources").fetchone()[0]
        if count == 0:
            now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            seed_sources = [
                (
                    "HCMUS - Thông tin chung",
                    "https://hcmus.edu.vn/wp-json/wp/v2/posts?per_page=20",
                    "json",
                    "Thông báo",
                    "", "", "", "", "", 1, now_str,
                ),
                (
                    "Khoa CNTT (FIT - HCMUS)",
                    "https://www.fit.hcmus.edu.vn/",
                    "html",
                    "Cơ hội",
                    "article", ".post-header h6 a", ".post-header h6 a", "", ".post-footer .post-date", 1, now_str,
                ),
                (
                    "Phòng Công tác Sinh viên (CTSV)",
                    "https://ctsv.hcmus.edu.vn/api/news?limit=20",
                    "json",
                    "Thông báo",
                    "", "", "", "", "", 1, now_str,
                ),
                (
                    "Facebook - Khoa FIT",
                    "https://rss.app/feeds/ZgteILmibZlNa0it.xml",
                    "rss",
                    "Sự kiện",
                    "", "", "", "", "", 1, now_str,
                ),
                (
                    "Facebook - Phòng CTSV (OSA)",
                    "https://rss.app/feeds/iDNeHFjdjiciwZf9.xml",
                    "rss",
                    "Thông báo",
                    "", "", "", "", "", 1, now_str,
                ),
                (
                    "Facebook - Đoàn Khoa LCH CNTT",
                    "https://rss.app/feeds/UxAS6aevf5nmFpVr.xml",
                    "rss",
                    "Sự kiện",
                    "", "", "", "", "", 1, now_str,
                ),
            ]
            conn.executemany(
                """
                INSERT INTO sources (
                    name, url, source_type, default_category,
                    item_selector, title_selector, link_selector,
                    summary_selector, date_selector, enabled, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                seed_sources,
            )


# ---------- Users & Sessions ----------

def _public_user_dict(row) -> dict:
    return {
        "id": row["id"],
        "email": row["email"],
        "display_name": row["display_name"],
        "role": row["role"],
        "created_at": row["created_at"],
    }


def create_user(email: str, display_name: str, password: str) -> dict:
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    pw_hash = security.hash_password(password)
    with get_db() as conn:
        user_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        role = "admin" if user_count == 0 else "user"
        cur = conn.execute(
            """
            INSERT INTO users (email, display_name, password_hash, role, is_active, created_at)
            VALUES (?, ?, ?, ?, 1, ?)
            """,
            (email, display_name, pw_hash, role, now_str),
        )
        user_id = cur.lastrowid

        # Auto-select Outlook preset if Outlook/Hotmail/Live/Edu email, else Gmail
        lower_mail = email.lower()
        is_outlook = any(d in lower_mail for d in ("@outlook.", "@hotmail.", "@live.", "@msn.", ".edu"))
        provider = "outlook" if is_outlook else "gmail"
        preset = security.SMTP_PRESETS[provider]

        conn.execute(
            """
            INSERT INTO user_notification_prefs (
                user_id, notify_browser, notify_email, email_provider,
                recipient_email, use_custom_smtp, smtp_host, smtp_port,
                smtp_user, smtp_password_enc, notify_ntfy, ntfy_topic,
                ntfy_server, notify_keywords, updated_at
            ) VALUES (?, 1, 0, ?, ?, 0, ?, ?, ?, '', 0, '', 'https://ntfy.sh', '', ?)
            """,
            (user_id, provider, email, preset["host"], preset["port"], email, now_str),
        )
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return _public_user_dict(row)


def authenticate_user(email: str, password: str):
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ? AND is_active = 1", (email,)
        ).fetchone()
    if not row:
        # Run dummy hash verify to mitigate timing side-channel
        security.verify_password(
            "scrypt:32768:8:1$dummy$00000000000000000000000000000000", password
        )
        return None
    if not security.verify_password(row["password_hash"], password):
        return None
    return _public_user_dict(row)


def create_session(user_id: int, ip_addr: str = "", user_agent: str = "", days: int = 7) -> dict:
    raw_token = security.generate_token(32)
    token_hash = security.hash_session_token(raw_token)
    csrf_token = security.generate_token(24)
    now = datetime.now()
    expires = now + timedelta(days=days)
    with get_db() as conn:
        # Clean up expired sessions for this user
        conn.execute(
            "DELETE FROM user_sessions WHERE user_id = ? AND expires_at < ?",
            (user_id, now.strftime("%Y-%m-%d %H:%M:%S")),
        )
        conn.execute(
            """
            INSERT INTO user_sessions (token_hash, user_id, csrf_token, ip_addr, user_agent, expires_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                token_hash,
                user_id,
                csrf_token,
                (ip_addr or "")[:64],
                (user_agent or "")[:200],
                expires.strftime("%Y-%m-%d %H:%M:%S"),
                now.strftime("%Y-%m-%d %H:%M:%S"),
            ),
        )
    return {
        "raw_token": raw_token,
        "csrf_token": csrf_token,
        "expires_at": expires.strftime("%Y-%m-%d %H:%M:%S"),
    }


def get_session_user(raw_token: str):
    if not raw_token:
        return None, None
    token_hash = security.hash_session_token(raw_token)
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT s.csrf_token, s.expires_at, u.id, u.email, u.display_name, u.role, u.created_at
            FROM user_sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = ? AND s.expires_at > ? AND u.is_active = 1
            """,
            (token_hash, now_str),
        ).fetchone()
    if not row:
        return None, None
    return _public_user_dict(row), row["csrf_token"]


def delete_session(raw_token: str):
    if not raw_token:
        return
    token_hash = security.hash_session_token(raw_token)
    with get_db() as conn:
        conn.execute("DELETE FROM user_sessions WHERE token_hash = ?", (token_hash,))


def delete_all_user_sessions(user_id: int):
    with get_db() as conn:
        conn.execute("DELETE FROM user_sessions WHERE user_id = ?", (user_id,))


def update_user_password(user_id: int, new_password: str):
    pw_hash = security.hash_password(new_password)
    with get_db() as conn:
        conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (pw_hash, user_id))


# ---------- Per-User Notification Preferences ----------

def get_user_prefs(user_id: int, include_decrypted_secret: bool = False) -> dict:
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM user_notification_prefs WHERE user_id = ?", (user_id,)
        ).fetchone()
    if not row:
        return {}
    d = dict(row)
    has_pw = bool(d.get("smtp_password_enc"))
    if include_decrypted_secret:
        d["smtp_password"] = security.decrypt_secret(d.get("smtp_password_enc", ""))
    else:
        d["smtp_password"] = ""
    d["has_smtp_password"] = has_pw
    d.pop("smtp_password_enc", None)
    return d


def update_user_prefs(user_id: int, data: dict):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as conn:
        existing = conn.execute(
            "SELECT smtp_password_enc FROM user_notification_prefs WHERE user_id = ?", (user_id,)
        ).fetchone()
        enc_pw = existing["smtp_password_enc"] if existing else ""
        if data.get("smtp_password"):
            enc_pw = security.encrypt_secret(data["smtp_password"])
        elif data.get("clear_smtp_password"):
            enc_pw = ""

        conn.execute(
            """
            UPDATE user_notification_prefs SET
                notify_browser = ?,
                notify_email = ?,
                email_provider = ?,
                recipient_email = ?,
                use_custom_smtp = ?,
                smtp_host = ?,
                smtp_port = ?,
                smtp_user = ?,
                smtp_password_enc = ?,
                notify_ntfy = ?,
                ntfy_topic = ?,
                ntfy_server = ?,
                notify_keywords = ?,
                updated_at = ?
            WHERE user_id = ?
            """,
            (
                1 if data.get("notify_browser") else 0,
                1 if data.get("notify_email") else 0,
                data.get("email_provider", "outlook"),
                data.get("recipient_email", ""),
                1 if data.get("use_custom_smtp") else 0,
                data.get("smtp_host", "smtp.office365.com"),
                int(data.get("smtp_port", 587)),
                data.get("smtp_user", ""),
                enc_pw,
                1 if data.get("notify_ntfy") else 0,
                data.get("ntfy_topic", ""),
                data.get("ntfy_server", "https://ntfy.sh"),
                data.get("notify_keywords", ""),
                now_str,
                user_id,
            ),
        )


def list_active_users_with_prefs() -> list:
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name, p.*
            FROM users u
            JOIN user_notification_prefs p ON p.user_id = u.id
            WHERE u.is_active = 1
            """
        ).fetchall()
    result = []
    for r in rows:
        d = dict(r)
        d["smtp_password"] = security.decrypt_secret(d.get("smtp_password_enc", ""))
        d.pop("smtp_password_enc", None)
        result.append(d)
    return result


# ---------- System Settings ----------

def get_settings(include_decrypted_secret: bool = False):
    with get_db() as conn:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
    s = {r["key"]: r["value"] for r in rows}
    has_pw = bool(s.get("smtp_password_enc"))
    if include_decrypted_secret:
        s["smtp_password"] = security.decrypt_secret(s.get("smtp_password_enc", ""))
    else:
        s["smtp_password"] = ""
    s["has_smtp_password"] = has_pw
    s.pop("smtp_password_enc", None)
    s.pop("smtp_password_plain", None)
    return s


def update_settings(updates: dict):
    with get_db() as conn:
        for k, v in updates.items():
            if k == "smtp_password":
                if v:
                    conn.execute(
                        "INSERT INTO settings (key, value) VALUES ('smtp_password_enc', ?) "
                        "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                        (security.encrypt_secret(str(v)),),
                    )
                continue
            conn.execute(
                "INSERT INTO settings (key, value) VALUES (?, ?) "
                "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                (k, str(v)),
            )


# ---------- Sources ----------

def list_sources(enabled_only=False):
    with get_db() as conn:
        if enabled_only:
            rows = conn.execute(
                "SELECT * FROM sources WHERE enabled = 1 ORDER BY id ASC"
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM sources ORDER BY id ASC").fetchall()
        return [dict(r) for r in rows]


def get_source(source_id: int):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM sources WHERE id = ?", (source_id,)).fetchone()
        return dict(row) if row else None


def create_source(data: dict, owner_user_id=None):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO sources (
                name, url, source_type, default_category,
                item_selector, title_selector, link_selector,
                summary_selector, date_selector, enabled, owner_user_id, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                data["name"].strip(),
                data["url"].strip(),
                data.get("source_type", "auto"),
                data.get("default_category", "Thông báo"),
                data.get("item_selector", "").strip(),
                data.get("title_selector", "").strip(),
                data.get("link_selector", "").strip(),
                data.get("summary_selector", "").strip(),
                data.get("date_selector", "").strip(),
                1 if data.get("enabled", True) else 0,
                owner_user_id,
                now_str,
            ),
        )
        return cur.lastrowid


def update_source(source_id: int, data: dict):
    with get_db() as conn:
        conn.execute(
            """
            UPDATE sources SET
                name = ?, url = ?, source_type = ?, default_category = ?,
                item_selector = ?, title_selector = ?, link_selector = ?,
                summary_selector = ?, date_selector = ?, enabled = ?
            WHERE id = ?
            """,
            (
                data["name"].strip(),
                data["url"].strip(),
                data.get("source_type", "auto"),
                data.get("default_category", "Thông báo"),
                data.get("item_selector", "").strip(),
                data.get("title_selector", "").strip(),
                data.get("link_selector", "").strip(),
                data.get("summary_selector", "").strip(),
                data.get("date_selector", "").strip(),
                1 if data.get("enabled", True) else 0,
                source_id,
            ),
        )
        conn.execute(
            "UPDATE articles SET source_name = ? WHERE source_id = ?",
            (data["name"].strip(), source_id),
        )


def delete_source(source_id: int):
    with get_db() as conn:
        conn.execute("DELETE FROM sources WHERE id = ?", (source_id,))


def mark_source_crawl_result(source_id: int, status: str, error: str = ""):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as conn:
        conn.execute(
            "UPDATE sources SET last_crawled_at = ?, last_status = ?, last_error = ? WHERE id = ?",
            (now_str, status, error, source_id),
        )


# ---------- Articles & Per-User Bookmarks ----------

def insert_articles(source_id: int, source_name: str, items: list):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    inserted = []
    with get_db() as conn:
        for item in items:
            url = item.get("url", "").strip()
            title = item.get("title", "").strip()
            if not url or not title:
                continue
            exists = conn.execute("SELECT id FROM articles WHERE url = ?", (url,)).fetchone()
            if exists:
                continue
            cur = conn.execute(
                """
                INSERT INTO articles (
                    source_id, source_name, title, url, summary, category,
                    published_at, deadline_at, is_saved, is_read, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
                """,
                (
                    source_id,
                    source_name,
                    title,
                    url,
                    item.get("summary", "").strip(),
                    item.get("category", "Thông báo"),
                    item.get("published_at") or now_str,
                    item.get("deadline_at", ""),
                    now_str,
                ),
            )
            article_id = cur.lastrowid
            inserted.append(
                {
                    "id": article_id,
                    "source_id": source_id,
                    "source_name": source_name,
                    "title": title,
                    "url": url,
                    "summary": item.get("summary", "").strip(),
                    "category": item.get("category", "Thông báo"),
                    "published_at": item.get("published_at") or now_str,
                    "deadline_at": item.get("deadline_at", ""),
                    "created_at": now_str,
                }
            )
    return inserted


def query_articles(
    user_id=None, source_id=None, category=None, channel=None, keywords=None, saved_only=False, q=None, limit=80, offset=0
):
    clauses = []
    params = []
    if source_id:
        clauses.append("a.source_id = ?")
        params.append(int(source_id))
    if category and category != "all":
        clauses.append("a.category = ?")
        params.append(category)
    if channel == "facebook":
        clauses.append("(a.source_name LIKE 'Facebook%' OR a.url LIKE '%facebook.com%')")
    elif channel == "web":
        clauses.append("NOT (a.source_name LIKE 'Facebook%' OR a.url LIKE '%facebook.com%')")
    if keywords:
        kw_list = [k.strip() for k in keywords.split(",") if k.strip()]
        if kw_list:
            kw_clauses = []
            for kw in kw_list:
                kw_clauses.append("(a.title LIKE ? OR a.summary LIKE ? OR a.category LIKE ?)")
                like_kw = f"%{kw}%"
                params.extend([like_kw, like_kw, like_kw])
            clauses.append(f"({' OR '.join(kw_clauses)})")
    if saved_only:
        if user_id:
            clauses.append("usa.article_id IS NOT NULL")
        else:
            clauses.append("1 = 0")
    if q:
        clauses.append("(a.title LIKE ? OR a.summary LIKE ? OR a.source_name LIKE ?)")
        like = f"%{q}%"
        params.extend([like, like, like])

    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    join_saved = (
        "LEFT JOIN user_saved_articles usa ON usa.article_id = a.id AND usa.user_id = ?"
        if user_id
        else ""
    )
    select_saved = "CASE WHEN usa.article_id IS NOT NULL THEN 1 ELSE 0 END AS is_saved" if user_id else "0 AS is_saved"
    join_params = [user_id] if user_id else []

    with get_db() as conn:
        rows = conn.execute(
            f"""
            SELECT a.id, a.source_id, a.source_name, a.title, a.url, a.summary,
                   a.category, a.published_at, a.deadline_at, a.created_at, {select_saved}
            FROM articles a
            {join_saved}
            {where}
            ORDER BY a.published_at DESC, a.id DESC
            LIMIT ? OFFSET ?
            """,
            (*join_params, *params, limit, offset),
        ).fetchall()
        total = conn.execute(
            f"SELECT COUNT(*) FROM articles a {join_saved} {where}",
            (*join_params, *params),
        ).fetchone()[0]
        return [dict(r) for r in rows], total


def get_upcoming_deadlines(days=14, channel=None, keywords=None, source_id=None):
    today = datetime.now().strftime("%Y-%m-%d")
    until = (datetime.now() + timedelta(days=days)).strftime("%Y-%m-%d")
    clauses = ["deadline_at != ''", "deadline_at >= ?", "deadline_at <= ?"]
    params = [today, until]
    if source_id:
        clauses.append("source_id = ?")
        params.append(int(source_id))
    if channel == "facebook":
        clauses.append("(source_name LIKE 'Facebook%' OR url LIKE '%facebook.com%')")
    elif channel == "web":
        clauses.append("NOT (source_name LIKE 'Facebook%' OR url LIKE '%facebook.com%')")
    if keywords:
        kw_list = [k.strip() for k in keywords.split(",") if k.strip()]
        if kw_list:
            kw_clauses = []
            for kw in kw_list:
                kw_clauses.append("(title LIKE ? OR summary LIKE ? OR category LIKE ?)")
                like_kw = f"%{kw}%"
                params.extend([like_kw, like_kw, like_kw])
            clauses.append(f"({' OR '.join(kw_clauses)})")

    where = " AND ".join(clauses)
    with get_db() as conn:
        rows = conn.execute(
            f"""
            SELECT id, source_id, source_name, title, url, category, deadline_at
            FROM articles
            WHERE {where}
            ORDER BY deadline_at ASC, id DESC
            LIMIT 12
            """,
            tuple(params),
        ).fetchall()
        return [dict(r) for r in rows]


def toggle_user_saved_article(user_id: int, article_id: int):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as conn:
        art = conn.execute("SELECT id FROM articles WHERE id = ?", (article_id,)).fetchone()
        if not art:
            return None
        exists = conn.execute(
            "SELECT 1 FROM user_saved_articles WHERE user_id = ? AND article_id = ?",
            (user_id, article_id),
        ).fetchone()
        if exists:
            conn.execute(
                "DELETE FROM user_saved_articles WHERE user_id = ? AND article_id = ?",
                (user_id, article_id),
            )
            return False
        conn.execute(
            "INSERT INTO user_saved_articles (user_id, article_id, created_at) VALUES (?, ?, ?)",
            (user_id, article_id, now_str),
        )
        return True


def get_article(article_id: int):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM articles WHERE id = ?", (article_id,)).fetchone()
        return dict(row) if row else None


def get_categories():
    with get_db() as conn:
        rows = conn.execute(
            "SELECT DISTINCT category FROM articles WHERE category != '' ORDER BY category ASC"
        ).fetchall()
        return [r["category"] for r in rows]


def get_stats(user_id=None):
    today_prefix = datetime.now().strftime("%Y-%m-%d")
    with get_db() as conn:
        total_articles = conn.execute("SELECT COUNT(*) FROM articles").fetchone()[0]
        today_articles = conn.execute(
            "SELECT COUNT(*) FROM articles WHERE created_at LIKE ?", (f"{today_prefix}%",)
        ).fetchone()[0]
        active_sources = conn.execute(
            "SELECT COUNT(*) FROM sources WHERE enabled = 1"
        ).fetchone()[0]
        total_sources = conn.execute("SELECT COUNT(*) FROM sources").fetchone()[0]
        if user_id:
            saved_articles = conn.execute(
                "SELECT COUNT(*) FROM user_saved_articles WHERE user_id = ?", (user_id,)
            ).fetchone()[0]
            unread_notifications = conn.execute(
                "SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0",
                (user_id,),
            ).fetchone()[0]
        else:
            saved_articles = 0
            unread_notifications = 0
        return {
            "total_articles": total_articles,
            "today_articles": today_articles,
            "saved_articles": saved_articles,
            "active_sources": active_sources,
            "total_sources": total_sources,
            "unread_notifications": unread_notifications,
        }


# ---------- Per-User Notifications ----------

def add_notification(user_id: int, article: dict):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO notifications (user_id, article_id, title, body, url, source_name, is_read, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (
                user_id,
                article.get("id"),
                article.get("title", ""),
                (article.get("summary") or "")[:180],
                article.get("url", ""),
                article.get("source_name", ""),
                now_str,
            ),
        )
        return cur.lastrowid


def list_user_notifications(user_id: int, limit=30):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, article_id, title, body, url, source_name, is_read, created_at "
            "FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT ?",
            (user_id, limit),
        ).fetchall()
        unread = conn.execute(
            "SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0",
            (user_id,),
        ).fetchone()[0]
        return [dict(r) for r in rows], unread


def mark_user_notifications_read(user_id: int, notif_id=None):
    with get_db() as conn:
        if notif_id:
            conn.execute(
                "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
                (int(notif_id), user_id),
            )
        else:
            conn.execute(
                "UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0",
                (user_id,),
            )


# ---------- Study Workspace (Curriculum, GPA, DRL) ----------

def get_study_profile(user_id: int):
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM user_study_profiles WHERE user_id = ?", (user_id,)
        ).fetchone()
        return dict(row) if row else None


def save_study_profile(user_id: int, program_id: str, class_code: str, cohort_year: int, current_semester: int, target_gpa: float):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO user_study_profiles (user_id, program_id, class_code, cohort_year, current_semester, target_gpa, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                program_id = excluded.program_id,
                class_code = excluded.class_code,
                cohort_year = excluded.cohort_year,
                current_semester = excluded.current_semester,
                target_gpa = excluded.target_gpa,
                updated_at = excluded.updated_at
            """,
            (user_id, program_id, class_code, cohort_year, current_semester, target_gpa, now_str),
        )


def list_user_courses(user_id: int):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, semester, code, name, credits, score, is_completed FROM user_courses "
            "WHERE user_id = ? ORDER BY semester ASC, id ASC",
            (user_id,),
        ).fetchall()
        return [dict(r) for r in rows]


def replace_user_courses(user_id: int, courses: list):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as conn:
        conn.execute("DELETE FROM user_courses WHERE user_id = ?", (user_id,))
        conn.executemany(
            """
            INSERT INTO user_courses (user_id, semester, code, name, credits, score, is_completed, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    user_id,
                    max(1, min(8, int(c.get("semester", 1)))),
                    str(c.get("code", ""))[:24],
                    str(c.get("name", ""))[:140],
                    max(1, min(15, int(c.get("credits", 3)))),
                    c.get("score"),
                    1 if c.get("score") is not None else 0,
                    now_str,
                )
                for c in courses
            ],
        )


def add_user_course(user_id: int, semester: int, code: str, name: str, credits: int, score=None):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO user_courses (user_id, semester, code, name, credits, score, is_completed, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, semester, code, name, credits, score, 1 if score is not None else 0, now_str),
        )
        return cur.lastrowid


def update_user_course(user_id: int, course_id: int, score=None, credits=None, name=None, semester=None):
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM user_courses WHERE id = ? AND user_id = ?", (course_id, user_id)
        ).fetchone()
        if not row:
            return False
        new_score = score if score != "__KEEP__" else row["score"]
        new_credits = credits if credits is not None else row["credits"]
        new_name = name if name is not None else row["name"]
        new_sem = semester if semester is not None else row["semester"]
        conn.execute(
            """
            UPDATE user_courses SET semester = ?, name = ?, credits = ?, score = ?, is_completed = ?
            WHERE id = ? AND user_id = ?
            """,
            (new_sem, new_name, new_credits, new_score, 1 if new_score is not None else 0, course_id, user_id),
        )
        return True


def delete_user_course(user_id: int, course_id: int):
    with get_db() as conn:
        conn.execute("DELETE FROM user_courses WHERE id = ? AND user_id = ?", (course_id, user_id))


def list_user_drl(user_id: int):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, term_name, c1, c2, c3, c4, c5, total, rank_label, note, updated_at "
            "FROM user_drl_records WHERE user_id = ? ORDER BY id DESC",
            (user_id,),
        ).fetchall()
        return [dict(r) for r in rows]


def upsert_user_drl(user_id: int, term_name: str, c1: int, c2: int, c3: int, c4: int, c5: int, note: str = ""):
    c1 = max(0, min(20, int(c1)))
    c2 = max(0, min(25, int(c2)))
    c3 = max(0, min(20, int(c3)))
    c4 = max(0, min(25, int(c4)))
    c5 = max(0, min(10, int(c5)))
    total = min(100, c1 + c2 + c3 + c4 + c5)
    if total >= 90:
        rank = "Xuất sắc"
    elif total >= 80:
        rank = "Tốt"
    elif total >= 65:
        rank = "Khá"
    elif total >= 50:
        rank = "Trung bình"
    elif total >= 35:
        rank = "Yếu"
    else:
        rank = "Kém"
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO user_drl_records (user_id, term_name, c1, c2, c3, c4, c5, total, rank_label, note, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, term_name) DO UPDATE SET
                c1 = excluded.c1, c2 = excluded.c2, c3 = excluded.c3,
                c4 = excluded.c4, c5 = excluded.c5, total = excluded.total,
                rank_label = excluded.rank_label, note = excluded.note, updated_at = excluded.updated_at
            """,
            (user_id, term_name, c1, c2, c3, c4, c5, total, rank, note, now_str),
        )
    return {"term_name": term_name, "c1": c1, "c2": c2, "c3": c3, "c4": c4, "c5": c5, "total": total, "rank_label": rank}


def delete_user_drl(user_id: int, record_id: int):
    with get_db() as conn:
        conn.execute("DELETE FROM user_drl_records WHERE id = ? AND user_id = ?", (record_id, user_id))
