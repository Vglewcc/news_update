"""
Serverless 24/7 Crawler + Notifier + GitHub Pages Static Builder.
Runs in GitHub Actions every 2 hours (or locally) to:
  1. Crawl all 6 configured HCMUS & Facebook RSS sources.
  2. Detect brand-new articles compared to previous docs/data/feed.json.
  3. Dispatch instant notifications via Outlook/Gmail SMTP and/or ntfy.sh Mobile Push
     using GitHub Repository Secrets (zero secrets stored in code).
  4. Export the complete static web app into docs/ for GitHub Pages.
"""
import hashlib
import json
import os
import shutil
import sys
from datetime import datetime, timedelta, timezone

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

import crawler
import curriculum
import notifier

DOCS_DIR = os.path.join(BASE_DIR, "docs")
DOCS_DATA_DIR = os.path.join(DOCS_DIR, "data")
DOCS_STATIC_DIR = os.path.join(DOCS_DIR, "static")

VN_TZ = timezone(timedelta(hours=7))

SOURCES = [
    {
        "id": 1,
        "name": "HCMUS - Thông tin chung",
        "url": "https://hcmus.edu.vn/wp-json/wp/v2/posts?per_page=20",
        "source_type": "json",
        "default_category": "Thông báo",
        "scope": "school",
    },
    {
        "id": 2,
        "name": "Khoa CNTT (FIT - HCMUS)",
        "url": "https://www.fit.hcmus.edu.vn/",
        "source_type": "html",
        "default_category": "Cơ hội",
        "scope": "faculty",
        "faculty": "fit",
        "item_selector": "article",
        "title_selector": ".post-header h6 a",
        "link_selector": ".post-header h6 a",
        "summary_selector": "",
        "date_selector": ".post-footer .post-date",
    },
    {
        "id": 3,
        "name": "Phòng Công tác Sinh viên (CTSV)",
        "url": "https://ctsv.hcmus.edu.vn/api/news?limit=20",
        "source_type": "json",
        "default_category": "Thông báo",
        "scope": "school",
    },
    {
        "id": 4,
        "name": "Facebook - Khoa FIT",
        "url": os.environ.get("FB_FIT_RSS_URL", "").strip() or "https://rss.app/feeds/ZgteILmibZlNa0it.xml",
        "source_type": "rss",
        "default_category": "Sự kiện",
        "scope": "faculty",
        "faculty": "fit",
    },
    {
        "id": 5,
        "name": "Facebook - Phòng CTSV (OSA)",
        "url": os.environ.get("FB_CTSV_RSS_URL", "").strip() or "https://rss.app/feeds/iDNeHFjdjiciwZf9.xml",
        "source_type": "rss",
        "default_category": "Thông báo",
        "scope": "school",
    },
    {
        "id": 6,
        "name": "Facebook - Đoàn Khoa LCH CNTT",
        "url": os.environ.get("FB_DOANKHOA_RSS_URL", "").strip() or "https://rss.app/feeds/UxAS6aevf5nmFpVr.xml",
        "source_type": "rss",
        "default_category": "Sự kiện",
        "scope": "faculty",
        "faculty": "fit",
    },
    {
        "id": 7,
        "name": "Khoa KH&CN Vật liệu (MST - HCMUS)",
        "url": "https://mst.hcmus.edu.vn/",
        "source_type": "auto",
        "default_category": "Thông báo",
        "scope": "faculty",
        "faculty": "mst",
    },
    {
        "id": 8,
        "name": "Phòng Khảo thí & ĐBCL (KTĐBCL)",
        "url": "https://ktdbcl.hcmus.edu.vn/index.php/thong-bao?format=feed&type=rss",
        "display_url": "https://ktdbcl.hcmus.edu.vn/",
        "source_type": "rss",
        "default_category": "Thông báo",
        "scope": "school",
    },
    {
        "id": 9,
        "name": "Facebook - Phòng Khảo thí & ĐBCL (KTĐBCL)",
        "url": os.environ.get("FB_KTDBCL_RSS_URL", "").strip(),
        "display_url": "https://www.facebook.com/ktdbcl.hcmus",
        "source_type": "rss",
        "default_category": "Thông báo",
        "scope": "school",
    },
]


def load_existing_articles(feed_path: str) -> dict:
    if not os.path.exists(feed_path):
        return {}
    try:
        with open(feed_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return {a["url"]: a for a in data.get("articles", []) if a.get("url")}
    except Exception:
        return {}


def dispatch_secret_notifications(new_articles: list):
    """Send Outlook/Gmail and ntfy push using GitHub Secrets (environment variables)."""
    if not new_articles:
        print("No new articles to notify.")
        return

    keywords = os.environ.get("NOTIFY_KEYWORDS", "").strip()
    if keywords:
        kw_list = [k.strip().lower() for k in keywords.split(",") if k.strip()]
        matched = [
            a for a in new_articles
            if any(k in f"{a.get('title','')} {a.get('summary','')} {a.get('category','')}".lower() for k in kw_list)
        ]
    else:
        matched = new_articles

    if not matched:
        print("New articles did not match NOTIFY_KEYWORDS filter.")
        return

    # 1. ntfy.sh Mobile Push
    ntfy_topic = os.environ.get("NTFY_TOPIC", "").strip()
    ntfy_server = os.environ.get("NTFY_SERVER", "https://ntfy.sh").strip()
    if ntfy_topic:
        ok, msg = notifier.send_ntfy_push(matched, ntfy_topic, ntfy_server)
        print(f"[ntfy] ok={ok} | {msg}")

    # 2. Email (Outlook / Gmail SMTP)
    smtp_host = os.environ.get("SMTP_HOST", "smtp.office365.com").strip()
    smtp_port = int(os.environ.get("SMTP_PORT", "587") or 587)
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    smtp_pass = os.environ.get("SMTP_PASSWORD", "").strip()
    email_to = os.environ.get("EMAIL_TO", smtp_user).strip()
    if smtp_user and smtp_pass and email_to:
        ok, msg = notifier.send_email_digest(
            matched, email_to, smtp_host, smtp_port, smtp_user, smtp_pass, "bạn"
        )
        print(f"[email] ok={ok} | {msg}")


def build_static_site(notify: bool = True):
    os.makedirs(DOCS_DATA_DIR, exist_ok=True)
    os.makedirs(os.path.join(DOCS_STATIC_DIR, "css"), exist_ok=True)
    os.makedirs(os.path.join(DOCS_STATIC_DIR, "js"), exist_ok=True)
    os.makedirs(os.path.join(DOCS_STATIC_DIR, "icons"), exist_ok=True)

    feed_path = os.path.join(DOCS_DATA_DIR, "feed.json")
    existing_by_url = load_existing_articles(feed_path)
    had_previous = len(existing_by_url) > 0

    now_vn = datetime.now(VN_TZ)
    now_str = now_vn.strftime("%Y-%m-%d %H:%M:%S")
    next_str = (now_vn + timedelta(hours=2)).strftime("%Y-%m-%d %H:%M:%S")

    new_articles = []
    source_statuses = []

    for src in SOURCES:
        if not src.get("url"):
            source_statuses.append(
                {
                    "id": src["id"],
                    "name": src["name"],
                    "url": src.get("display_url", ""),
                    "type": "facebook",
                    "scope": src.get("scope", "school"),
                    "status": "Fanpage chính thức (chưa gắn RSS)",
                }
            )
            print(f"[crawl] {src['name']}: skipped (awaiting FB RSS URL)")
            continue
        try:
            items = crawler.crawl_source(src)
            added_here = 0
            for it in items:
                url = it.get("url", "").strip()
                if not url:
                    continue
                is_new = url not in existing_by_url
                stable_id = int(hashlib.sha256(url.encode("utf-8")).hexdigest()[:8], 16)
                record = {
                    "id": stable_id,
                    "source_id": src["id"],
                    "source_name": src["name"],
                    "title": it.get("title", ""),
                    "url": url,
                    "summary": it.get("summary", "") or (existing_by_url.get(url, {}).get("summary", "")),
                    "category": it.get("category", src["default_category"]),
                    "published_at": it.get("published_at") or now_str,
                    "deadline_at": it.get("deadline_at", "") or (existing_by_url.get(url, {}).get("deadline_at", "")),
                    "created_at": existing_by_url.get(url, {}).get("created_at", now_str),
                }
                existing_by_url[url] = record
                if is_new:
                    added_here += 1
                    new_articles.append(record)
            source_statuses.append(
                {
                    "id": src["id"],
                    "name": src["name"],
                    "url": src.get("display_url") or src["url"],
                    "type": src["source_type"],
                    "scope": src.get("scope", "school"),
                    "status": f"OK ({len(items)} tin, +{added_here} mới)",
                }
            )
            print(f"[crawl] {src['name']}: fetched={len(items)}, new={added_here}")
        except Exception as exc:
            source_statuses.append(
                {
                    "id": src["id"],
                    "name": src["name"],
                    "url": src.get("display_url") or src["url"],
                    "type": src["source_type"],
                    "scope": src.get("scope", "school"),
                    "status": f"Lỗi: {str(exc)[:80]}",
                }
            )
            print(f"[crawl ERROR] {src['name']}: {exc}")

    # Sort newest first and keep latest 200 articles
    all_articles = sorted(
        existing_by_url.values(),
        key=lambda a: (a.get("published_at", ""), a.get("id", 0)),
        reverse=True,
    )[:200]

    feed_payload = {
        "generated_at": now_str,
        "next_crawl_at": next_str,
        "interval_hours": 2,
        "added_last_run": len(new_articles),
        "sources": source_statuses,
        "articles": all_articles,
    }
    with open(feed_path, "w", encoding="utf-8") as f:
        json.dump(feed_payload, f, ensure_ascii=False, indent=2)

    # Export K2026 curricula + electives + DRL criteria for offline/GitHub Pages Study Workspace
    study_payload = {
        "curricula": curriculum.CURRICULA,
        "electives": curriculum.ELECTIVES_CATALOG,
        "drl_criteria": curriculum.DRL_CRITERIA,
        "non_gpa_codes": sorted(list(curriculum.NON_GPA_CODES)),
    }
    with open(os.path.join(DOCS_DATA_DIR, "study.json"), "w", encoding="utf-8") as f:
        json.dump(study_payload, f, ensure_ascii=False, indent=2)

    # Copy shared static CSS, icon, and PWA manifest
    shutil.copy2(
        os.path.join(BASE_DIR, "static", "css", "style.css"),
        os.path.join(DOCS_STATIC_DIR, "css", "style.css"),
    )
    for icon_name in ("icon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png"):
        src_icon = os.path.join(BASE_DIR, "static", "icons", icon_name)
        if os.path.exists(src_icon):
            shutil.copy2(src_icon, os.path.join(DOCS_STATIC_DIR, "icons", icon_name))
    shutil.copy2(
        os.path.join(BASE_DIR, "static", "js", "static_app.js"),
        os.path.join(DOCS_STATIC_DIR, "js", "static_app.js"),
    )
    shutil.copy2(
        os.path.join(BASE_DIR, "static", "js", "supabase_client.js"),
        os.path.join(DOCS_STATIC_DIR, "js", "supabase_client.js"),
    )

    manifest = {
        "name": "NewsHub - Bảng tin & Học tập HCMUS",
        "short_name": "NewsHub",
        "description": "Ứng dụng bảng tin tự động HCMUS và Không gian học tập K2026 (GPA · ĐRL · CTĐT)",
        "start_url": "./",
        "scope": "./",
        "display": "standalone",
        "orientation": "portrait-primary",
        "background_color": "#f3f9ff",
        "theme_color": "#0284c7",
        "lang": "vi",
        "icons": [
            {
                "src": "./static/icons/icon-192.png",
                "sizes": "192x192",
                "type": "image/png",
                "purpose": "any maskable",
            },
            {
                "src": "./static/icons/icon-512.png",
                "sizes": "512x512",
                "type": "image/png",
                "purpose": "any maskable",
            },
            {
                "src": "./static/icons/icon.svg",
                "sizes": "any",
                "type": "image/svg+xml",
                "purpose": "any",
            },
        ],
    }
    with open(os.path.join(DOCS_DIR, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    # Prevent GitHub Pages Jekyll from ignoring files
    open(os.path.join(DOCS_DIR, ".nojekyll"), "w").close()

    # Only dispatch notifications when we had a prior snapshot (avoid spamming 70 items on very first run)
    if notify and had_previous and new_articles:
        dispatch_secret_notifications(new_articles)

    print(f"DONE: total_articles={len(all_articles)}, new_articles={len(new_articles)}")


if __name__ == "__main__":
    notify_flag = os.environ.get("ENABLE_NOTIFY", "1") == "1"
    build_static_site(notify=notify_flag)
