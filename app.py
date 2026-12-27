import os
import queue
import threading
from datetime import datetime, timedelta
from functools import wraps

from apscheduler.schedulers.background import BackgroundScheduler
from flask import Flask, Response, g, jsonify, make_response, render_template, request, send_from_directory

import ai_assistant
import crawler
import curriculum
import db
import fb_converter
import notifier
import security

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024  # 1MB max request body
app.config["TEMPLATES_AUTO_RELOAD"] = True
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0

SESSION_COOKIE_NAME = "newshub_session"
FORCE_SECURE_COOKIE = os.environ.get("FORCE_SECURE_COOKIE", "0") == "1"

db.init_db()

crawl_lock = threading.Lock()
scheduler = BackgroundScheduler(daemon=True)


# ---------- Security Middleware & Decorators ----------

def _client_ip() -> str:
    if os.environ.get("TRUST_PROXY", "0") == "1":
        xff = request.headers.get("X-Forwarded-For", "")
        if xff:
            return xff.split(",")[0].strip()[:64]
    return (request.remote_addr or "unknown")[:64]


@app.before_request
def load_authenticated_user():
    raw_token = request.cookies.get(SESSION_COOKIE_NAME, "")
    user, csrf_token = db.get_session_user(raw_token)
    g.user = user
    g.csrf_token = csrf_token
    g.raw_session_token = raw_token


@app.after_request
def apply_security_headers(resp: Response):
    is_hf = os.environ.get("HF_SPACE", "0") == "1"
    resp.headers["X-Content-Type-Options"] = "nosniff"
    if not is_hf:
        resp.headers["X-Frame-Options"] = "DENY"
    resp.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    resp.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    frame_ancestors = "'self' https://huggingface.co" if is_hf else "'none'"
    resp.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "script-src 'self'; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "img-src 'self' data:; "
        "connect-src 'self'; "
        f"frame-ancestors {frame_ancestors}; "
        "base-uri 'self'; "
        "form-action 'self'"
    )
    if request.path == "/" or request.path.startswith(("/api/auth", "/api/user", "/api/notifications", "/api/settings")):
        resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
        resp.headers["Pragma"] = "no-cache"
    return resp


def _verify_csrf() -> bool:
    if not g.csrf_token:
        return False
    header_token = request.headers.get("X-CSRF-Token", "")
    return security.constant_time_equal(header_token, g.csrf_token)


def login_required(require_csrf: bool = True):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            if not g.user:
                return jsonify({"error": "Vui lòng đăng nhập để thực hiện thao tác này."}), 401
            if require_csrf and request.method in ("POST", "PUT", "DELETE", "PATCH"):
                if not _verify_csrf():
                    return jsonify({"error": "CSRF token không hợp lệ hoặc đã hết hạn."}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def admin_required(fn):
    @wraps(fn)
    @login_required(require_csrf=True)
    def wrapper(*args, **kwargs):
        if g.user.get("role") != "admin":
            return jsonify({"error": "Chỉ quản trị viên mới có quyền thực hiện thao tác này."}), 403
        return fn(*args, **kwargs)
    return wrapper


def _set_session_cookie(resp: Response, raw_token: str):
    is_secure = FORCE_SECURE_COOKIE or request.is_secure
    resp.set_cookie(
        SESSION_COOKIE_NAME,
        raw_token,
        max_age=7 * 24 * 3600,
        httponly=True,
        samesite="Lax",
        secure=is_secure,
        path="/",
    )


# ---------- Crawl & Scheduler ----------

def run_crawl_all(notify: bool = True):
    if not crawl_lock.acquire(blocking=False):
        return {"busy": True, "added": 0, "errors": [], "message": "Đang thu thập dữ liệu..."}

    total_added = 0
    all_new_articles = []
    errors = []

    try:
        sources = db.list_sources(enabled_only=True)
        for src in sources:
            try:
                items = crawler.crawl_source(src)
                inserted = db.insert_articles(src["id"], src["name"], items)
                total_added += len(inserted)
                all_new_articles.extend(inserted)
                db.mark_source_crawl_result(
                    src["id"], f"OK ({len(items)} tin, +{len(inserted)} mới)", ""
                )
            except Exception as exc:
                err_msg = str(exc)
                errors.append({"source": src["name"], "error": err_msg[:200]})
                db.mark_source_crawl_result(src["id"], "Lỗi", err_msg[:300])

        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        db.update_settings({"last_crawl_at": now_str, "last_crawl_added": str(total_added)})

        if notify and all_new_articles:
            notifier.notify_new_articles(all_new_articles)

        notifier.broker.publish_broadcast(
            "crawl_finished",
            {"added": total_added, "last_crawl_at": now_str, "errors": len(errors)},
        )
        return {
            "busy": False,
            "added": total_added,
            "last_crawl_at": now_str,
            "errors": errors,
        }
    finally:
        crawl_lock.release()


def configure_scheduler():
    settings = db.get_settings()
    try:
        hours = max(1, min(168, int(settings.get("crawl_interval_hours", "2"))))
    except ValueError:
        hours = 2

    if scheduler.get_job("auto_crawl"):
        scheduler.remove_job("auto_crawl")

    scheduler.add_job(
        run_crawl_all,
        "interval",
        hours=hours,
        id="auto_crawl",
        next_run_time=datetime.now() + timedelta(hours=hours),
        replace_existing=True,
    )


def get_next_crawl_time_str() -> str:
    job = scheduler.get_job("auto_crawl")
    if job and job.next_run_time:
        return job.next_run_time.strftime("%Y-%m-%d %H:%M:%S")
    return ""


# ---------- Web & PWA Routes ----------

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/manifest.json")
def manifest():
    return send_from_directory(os.path.join(app.root_path, "static"), "manifest.json")


@app.route("/sw.js")
def service_worker():
    resp = send_from_directory(os.path.join(app.root_path, "static"), "sw.js")
    resp.headers["Service-Worker-Allowed"] = "/"
    resp.headers["Cache-Control"] = "no-cache"
    return resp


# ---------- Auth APIs ----------

@app.route("/api/auth/me", methods=["GET"])
def api_auth_me():
    if not g.user:
        return jsonify({"authenticated": False, "user": None, "csrf_token": ""})
    return jsonify(
        {
            "authenticated": True,
            "user": g.user,
            "csrf_token": g.csrf_token,
        }
    )


@app.route("/api/auth/register", methods=["POST"])
def api_auth_register():
    ip = _client_ip()
    allowed, retry = security.rate_limiter.check(f"reg:{ip}", limit=10, window_seconds=300)
    if not allowed:
        return jsonify({"error": f"Quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau {retry} giây."}), 429

    data = request.get_json(silent=True) or {}
    ok_email, email_or_err = security.validate_email(data.get("email", ""))
    if not ok_email:
        return jsonify({"error": email_or_err}), 400

    display_name = security.sanitize_header_value(data.get("display_name", ""), 80)
    if len(display_name) < 2:
        display_name = email_or_err.split("@")[0][:40]

    ok_pw, pw_err = security.validate_password_strength(data.get("password", ""))
    if not ok_pw:
        return jsonify({"error": pw_err}), 400

    try:
        user = db.create_user(email_or_err, display_name, data["password"])
    except Exception:
        return jsonify({"error": "Không thể tạo tài khoản. Email này có thể đã được đăng ký."}), 409

    sess = db.create_session(user["id"], ip, request.headers.get("User-Agent", ""))
    resp = make_response(
        jsonify({"user": user, "csrf_token": sess["csrf_token"]}), 201
    )
    _set_session_cookie(resp, sess["raw_token"])
    return resp


@app.route("/api/auth/login", methods=["POST"])
def api_auth_login():
    ip = _client_ip()
    ok_ip, retry_ip = security.rate_limiter.check(f"login_ip:{ip}", limit=15, window_seconds=300)
    if not ok_ip:
        return jsonify({"error": f"Quá nhiều lần thử đăng nhập. Vui lòng chờ {retry_ip} giây."}), 429

    data = request.get_json(silent=True) or {}
    raw_email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if raw_email:
        ok_acct, retry_acct = security.rate_limiter.check(f"login_acct:{raw_email}", limit=8, window_seconds=300)
        if not ok_acct:
            return jsonify({"error": f"Tài khoản tạm khóa do nhập sai nhiều lần. Vui lòng chờ {retry_acct} giây."}), 429

    ok_email, norm_email = security.validate_email(raw_email)
    user = db.authenticate_user(norm_email, password) if ok_email else None
    if not user:
        return jsonify({"error": "Email hoặc mật khẩu không đúng."}), 401

    security.rate_limiter.reset(f"login_acct:{norm_email}")
    # Rotate session on login (prevents session fixation)
    if g.raw_session_token:
        db.delete_session(g.raw_session_token)
    sess = db.create_session(user["id"], ip, request.headers.get("User-Agent", ""))
    resp = make_response(jsonify({"user": user, "csrf_token": sess["csrf_token"]}), 200)
    _set_session_cookie(resp, sess["raw_token"])
    return resp


@app.route("/api/auth/logout", methods=["POST"])
@login_required(require_csrf=True)
def api_auth_logout():
    db.delete_session(g.raw_session_token)
    resp = make_response(jsonify({"ok": True}), 200)
    resp.delete_cookie(SESSION_COOKIE_NAME, path="/")
    return resp


@app.route("/api/auth/change-password", methods=["POST"])
@login_required(require_csrf=True)
def api_change_password():
    data = request.get_json(silent=True) or {}
    current_pw = data.get("current_password") or ""
    new_pw = data.get("new_password") or ""

    if not db.authenticate_user(g.user["email"], current_pw):
        return jsonify({"error": "Mật khẩu hiện tại không đúng."}), 400
    ok_pw, pw_err = security.validate_password_strength(new_pw)
    if not ok_pw:
        return jsonify({"error": pw_err}), 400

    db.update_user_password(g.user["id"], new_pw)
    db.delete_all_user_sessions(g.user["id"])
    sess = db.create_session(g.user["id"], _client_ip(), request.headers.get("User-Agent", ""))
    resp = make_response(jsonify({"ok": True, "csrf_token": sess["csrf_token"]}), 200)
    _set_session_cookie(resp, sess["raw_token"])
    return resp


# ---------- Per-User Notification Preferences (Outlook / Gmail / ntfy) ----------

@app.route("/api/user/preferences", methods=["GET", "POST"])
@login_required(require_csrf=True)
def api_user_preferences():
    uid = g.user["id"]
    if request.method == "GET":
        prefs = db.get_user_prefs(uid, include_decrypted_secret=False)
        return jsonify({"preferences": prefs, "presets": security.SMTP_PRESETS})

    data = request.get_json(silent=True) or {}
    provider = str(data.get("email_provider", "outlook")).lower()
    if provider not in ("outlook", "gmail", "custom"):
        provider = "outlook"

    recipient = (data.get("recipient_email") or g.user["email"]).strip()
    ok_to, norm_to = security.validate_email(recipient)
    if not ok_to:
        return jsonify({"error": f"Email nhận thông báo: {norm_to}"}), 400

    use_custom_smtp = bool(data.get("use_custom_smtp"))
    if provider in security.SMTP_PRESETS:
        smtp_host = security.SMTP_PRESETS[provider]["host"]
        smtp_port = security.SMTP_PRESETS[provider]["port"]
    else:
        smtp_host = (data.get("smtp_host") or "").strip()
        try:
            smtp_port = int(data.get("smtp_port") or 587)
        except ValueError:
            return jsonify({"error": "SMTP Port phải là số."}), 400

    if use_custom_smtp or provider == "custom":
        ok_host, clean_host = security.validate_smtp_host(smtp_host)
        if not ok_host:
            return jsonify({"error": clean_host}), 400
        smtp_host = clean_host
        if smtp_port not in (25, 465, 587, 2525):
            return jsonify({"error": "SMTP Port chỉ hỗ trợ 587 (STARTTLS) hoặc 465 (SSL)."}), 400

    smtp_user = (data.get("smtp_user") or "").strip()
    if smtp_user:
        ok_u, norm_u = security.validate_email(smtp_user)
        if not ok_u:
            return jsonify({"error": f"Email gửi (SMTP User): {norm_u}"}), 400
        smtp_user = norm_u

    ntfy_topic = security.sanitize_header_value(data.get("ntfy_topic", ""), 64)
    if ntfy_topic and not security.NTFY_TOPIC_RE.match(ntfy_topic):
        return jsonify({"error": "Topic ntfy chỉ được chứa chữ, số, dấu - hoặc _ (3–64 ký tự)."}), 400

    ntfy_server = (data.get("ntfy_server") or "https://ntfy.sh").strip()
    if data.get("notify_ntfy"):
        ok_srv, clean_srv = security.validate_safe_url(ntfy_server, resolve_dns=True)
        if not ok_srv:
            return jsonify({"error": f"Máy chủ ntfy không hợp lệ: {clean_srv}"}), 400
        ntfy_server = clean_srv

    keywords = security.sanitize_header_value(data.get("notify_keywords", ""), 300)

    db.update_user_prefs(
        uid,
        {
            "notify_browser": bool(data.get("notify_browser", True)),
            "notify_email": bool(data.get("notify_email", False)),
            "email_provider": provider,
            "recipient_email": norm_to,
            "use_custom_smtp": use_custom_smtp,
            "smtp_host": smtp_host,
            "smtp_port": smtp_port,
            "smtp_user": smtp_user,
            "smtp_password": data.get("smtp_password") or "",
            "clear_smtp_password": bool(data.get("clear_smtp_password", False)),
            "notify_ntfy": bool(data.get("notify_ntfy", False)),
            "ntfy_topic": ntfy_topic,
            "ntfy_server": ntfy_server,
            "notify_keywords": keywords,
        },
    )
    return jsonify({"ok": True, "preferences": db.get_user_prefs(uid, include_decrypted_secret=False)})


@app.route("/api/user/test-email", methods=["POST"])
@login_required(require_csrf=True)
def api_user_test_email():
    allowed, retry = security.rate_limiter.check(f"testmail:{g.user['id']}", limit=5, window_seconds=300)
    if not allowed:
        return jsonify({"error": f"Vui lòng đợi {retry} giây trước khi gửi thử lại."}), 429

    prefs = db.get_user_prefs(g.user["id"], include_decrypted_secret=True)
    sys_settings = db.get_settings(include_decrypted_secret=True)
    host, port, smtp_user, smtp_pw = notifier._resolve_smtp_for_user(prefs, sys_settings)
    recipient = prefs.get("recipient_email") or g.user["email"]

    sample = [
        {
            "source_name": "NewsHub Security",
            "category": "Kiểm tra",
            "title": "Xác nhận kết nối thông báo Email (Outlook / Gmail) thành công!",
            "url": request.host_url,
            "summary": "Tài khoản NewsHub của bạn đã sẵn sàng nhận thông báo tự động mỗi khi có tin tức mới.",
            "deadline_at": "",
        }
    ]
    ok, msg = notifier.send_email_digest(
        sample, recipient, host, port, smtp_user, smtp_pw, g.user["display_name"]
    )
    return jsonify({"ok": ok, "message": msg}), (200 if ok else 400)


@app.route("/api/user/test-ntfy", methods=["POST"])
@login_required(require_csrf=True)
def api_user_test_ntfy():
    allowed, retry = security.rate_limiter.check(f"testntfy:{g.user['id']}", limit=5, window_seconds=300)
    if not allowed:
        return jsonify({"error": f"Vui lòng đợi {retry} giây trước khi gửi thử lại."}), 429

    prefs = db.get_user_prefs(g.user["id"], include_decrypted_secret=False)
    sample = [
        {
            "source_name": "NewsHub",
            "title": "Thử nghiệm thông báo điện thoại thành công!",
            "url": request.host_url,
        }
    ]
    ok, msg = notifier.send_ntfy_push(
        sample, prefs.get("ntfy_topic", ""), prefs.get("ntfy_server", "https://ntfy.sh")
    )
    return jsonify({"ok": ok, "message": msg}), (200 if ok else 400)


@app.route("/api/user/test-popup", methods=["POST"])
@login_required(require_csrf=True)
def api_user_test_popup():
    """End-to-end real SSE + DB + Browser Notification popup test per channel."""
    uid = g.user["id"]
    allowed, retry = security.rate_limiter.check(f"testpopup:{uid}", limit=20, window_seconds=60)
    if not allowed:
        return jsonify({"error": f"Bạn đang bấm test quá nhanh, vui lòng chờ {retry} giây."}), 429

    data = request.get_json(silent=True) or {}
    channel = str(data.get("channel", "web")).lower()

    samples = {
        "web": {
            "source_name": "Khoa CNTT (FIT - HCMUS)",
            "title": "[TEST] Thông báo mở đăng ký học phần & học bổng học kỳ mới",
            "summary": "Đây là thông báo thử nghiệm chạy thật qua SSE từ máy chủ cho kênh Khoa / Trường.",
            "url": "https://www.fit.hcmus.edu.vn/",
        },
        "facebook": {
            "source_name": "Facebook - Đoàn Khoa LCH CNTT",
            "title": "[TEST] Mở đơn đăng ký hoạt động tình nguyện & sự kiện sinh viên",
            "summary": "Đây là thông báo thử nghiệm chạy thật qua SSE từ máy chủ cho kênh Facebook.",
            "url": "https://www.facebook.com/DoanKhoaLienChiHoi.CNTT.KHTN",
        },
        "mail": {
            "source_name": "Thông báo Mail (Outlook / Gmail)",
            "title": "[TEST] Bản tin tổng hợp mới đã sẵn sàng gửi về hộp thư của bạn",
            "summary": "Đây là thông báo thử nghiệm chạy thật qua SSE từ máy chủ cho kênh Mail.",
            "url": request.host_url,
        },
        "deadline": {
            "source_name": "Phòng Công tác Sinh viên (CTSV)",
            "title": "[TEST] Hạn ngày mai: Hoàn tất đăng ký hoạt động & nộp hồ sơ",
            "summary": "Cảnh báo thử nghiệm cho thông báo sắp hết hạn trong 24 giờ tới.",
            "url": "https://ctsv.hcmus.edu.vn/",
        },
    }
    art = samples.get(channel, samples["web"])
    db.add_notification(uid, art)
    prefs = db.get_user_prefs(uid, include_decrypted_secret=False)

    notifier.broker.publish_to_user(
        uid,
        "new_articles",
        {
            "count": 1,
            "articles": [art],
            "notify_browser": bool(prefs.get("notify_browser", 1)),
            "urgent": channel == "deadline",
            "channel_tag": "Sắp hết hạn" if channel == "deadline" else "",
        },
    )
    return jsonify({"ok": True, "message": "Đã phát thông báo Pop-up thử nghiệm qua máy chủ SSE!"})


# ---------- Feed & Article APIs ----------

@app.route("/api/feed")
def api_feed():
    source_id = request.args.get("source_id")
    category = request.args.get("category")
    channel = (request.args.get("channel") or "all").strip().lower()
    if channel not in ("all", "web", "facebook", "mail"):
        channel = "all"
    saved_only = request.args.get("saved") == "1"
    q = (request.args.get("q") or "").strip()[:120]
    try:
        limit = max(1, min(200, int(request.args.get("limit", 80))))
        offset = max(0, int(request.args.get("offset", 0)))
    except ValueError:
        return jsonify({"error": "Tham số phân trang không hợp lệ."}), 400

    parsed_source_id = None
    if source_id and source_id != "all":
        try:
            parsed_source_id = int(source_id)
        except ValueError:
            return jsonify({"error": "source_id không hợp lệ."}), 400

    uid = g.user["id"] if g.user else None
    mail_keywords = None
    mail_summary = None
    mail_active = False
    if channel == "mail" and uid:
        prefs = db.get_user_prefs(uid, include_decrypted_secret=False)
        mail_keywords = prefs.get("notify_keywords", "")
        mail_active = bool(prefs.get("notify_email"))
        mail_summary = {
            "notify_email": mail_active,
            "email_provider": prefs.get("email_provider", "outlook"),
            "recipient_email": prefs.get("recipient_email") or g.user["email"],
            "notify_keywords": mail_keywords,
        }

    if channel == "mail" and not mail_active:
        articles, total = [], 0
        deadlines = []
    else:
        articles, total = db.query_articles(
            user_id=uid,
            source_id=parsed_source_id,
            category=category if category and category != "all" else None,
            channel=channel if channel in ("web", "facebook") else None,
            keywords=mail_keywords if channel == "mail" else None,
            saved_only=saved_only,
            q=q or None,
            limit=limit,
            offset=offset,
        )
        deadlines = db.get_upcoming_deadlines(
            days=14,
            channel=channel if channel in ("web", "facebook") else None,
            keywords=mail_keywords if channel == "mail" else None,
            source_id=parsed_source_id,
        )
    settings = db.get_settings()

    return jsonify(
        {
            "articles": articles,
            "total": total,
            "deadlines": deadlines,
            "categories": db.get_categories(),
            "stats": db.get_stats(user_id=uid),
            "mail_summary": mail_summary,
            "crawl_status": {
                "interval_hours": int(settings.get("crawl_interval_hours", "2")),
                "last_crawl_at": settings.get("last_crawl_at", ""),
                "next_crawl_at": get_next_crawl_time_str(),
                "last_crawl_added": int(settings.get("last_crawl_added", "0")),
            },
        }
    )


@app.route("/api/articles/<int:article_id>/save", methods=["POST"])
@login_required(require_csrf=True)
def api_toggle_save(article_id: int):
    state = db.toggle_user_saved_article(g.user["id"], article_id)
    if state is None:
        return jsonify({"error": "Không tìm thấy bài viết"}), 404
    return jsonify({"id": article_id, "is_saved": state})


@app.route("/api/articles/<int:article_id>/reminder.ics")
def api_article_ics(article_id: int):
    art = db.get_article(article_id)
    if not art:
        return "Not found", 404

    date_str = art.get("deadline_at") or datetime.now().strftime("%Y-%m-%d")
    dt_compact = date_str.replace("-", "")
    uid = f"newshub-{art['id']}@local"
    summary = security.sanitize_header_value(art["title"] or "Nhắc hạn", 180)
    desc = security.sanitize_header_value(f"Nguồn: {art['source_name']} - Link: {art['url']}", 400)

    ics = (
        "BEGIN:VCALENDAR\r\n"
        "VERSION:2.0\r\n"
        "PRODID:-//NewsHub//Deadline Reminder//VI\r\n"
        "BEGIN:VEVENT\r\n"
        f"UID:{uid}\r\n"
        f"DTSTART;VALUE=DATE:{dt_compact}\r\n"
        f"DTEND;VALUE=DATE:{dt_compact}\r\n"
        f"SUMMARY:[Hạn chót] {summary}\r\n"
        f"DESCRIPTION:{desc}\r\n"
        f"URL:{security.sanitize_header_value(art['url'], 512)}\r\n"
        "END:VEVENT\r\n"
        "END:VCALENDAR\r\n"
    )
    return Response(
        ics,
        mimetype="text/calendar",
        headers={"Content-Disposition": f'attachment; filename="nhac-han-{art["id"]}.ics"'},
    )


# ---------- Crawl & Sources APIs ----------

@app.route("/api/crawl", methods=["POST"])
@admin_required
def api_crawl_now():
    allowed, retry = security.rate_limiter.check(f"crawl:{g.user['id']}", limit=6, window_seconds=120)
    if not allowed:
        return jsonify({"error": f"Vui lòng đợi {retry} giây trước khi thu thập lại."}), 429
    result = run_crawl_all(notify=True)
    result["next_crawl_at"] = get_next_crawl_time_str()
    return jsonify(result)


@app.route("/api/sources", methods=["GET", "POST"])
def api_sources():
    if request.method == "GET":
        return jsonify({"sources": db.list_sources()})

    # POST requires login + CSRF + SSRF URL validation (students can add their own faculty sources)
    if not g.user:
        return jsonify({"error": "Vui lòng đăng nhập để thêm nguồn mới."}), 401
    if not _verify_csrf():
        return jsonify({"error": "CSRF token không hợp lệ."}), 403

    data = request.get_json(silent=True) or {}
    name = security.sanitize_header_value(data.get("name", ""), 120)
    if not name or not data.get("url"):
        return jsonify({"error": "Tên nguồn và URL là bắt buộc."}), 400

    # Auto-convert raw Facebook Page URLs to RSS if pasted directly
    raw_url = data["url"].strip()
    if fb_converter.extract_facebook_handle(raw_url):
        conv = fb_converter.resolve_facebook_to_rss(raw_url, base_host_url=request.host_url)
        if not conv.get("ok"):
            return jsonify({"error": conv.get("error", "Không thể chuyển link Facebook sang RSS.")}), 400
        raw_url = conv["rss_url"]
        data["source_type"] = "rss"

    ok_url, url_or_err = security.validate_safe_url(raw_url, resolve_dns=True)
    if not ok_url:
        return jsonify({"error": url_or_err}), 400

    # Block duplicate URLs even when differing by trailing slash, www./m., or casing
    def _norm_url(u: str) -> str:
        from urllib.parse import urlparse
        p = urlparse(u.strip())
        host = (p.hostname or "").lower()
        for prefix in ("www.", "m."):
            if host.startswith(prefix):
                host = host[len(prefix):]
        path = (p.path or "").rstrip("/").lower()
        return f"{host}{path}?{p.query}" if p.query else f"{host}{path}"

    new_norm = _norm_url(url_or_err)
    for existing in db.list_sources():
        if _norm_url(existing.get("url", "")) == new_norm:
            return jsonify({"error": f'Link nguồn này đã tồn tại ("{existing["name"]}") — không thể thêm trùng.'}), 409

    data["name"] = name
    data["url"] = url_or_err
    owner_id = None if g.user.get("role") == "admin" else g.user["id"]
    try:
        new_id = db.create_source(data, owner_user_id=owner_id)
        return jsonify({"id": new_id, "source": db.get_source(new_id)}), 201
    except Exception:
        return jsonify({"error": "Không thể thêm nguồn (URL có thể đã tồn tại)."}), 400


@app.route("/api/sources/<int:source_id>", methods=["PUT", "DELETE"])
@login_required(require_csrf=True)
def api_source_detail(source_id: int):
    src = db.get_source(source_id)
    if not src:
        return jsonify({"error": "Không tìm thấy nguồn."}), 404
    is_admin = g.user.get("role") == "admin"
    is_owner = src.get("owner_user_id") == g.user["id"]
    if not (is_admin or is_owner):
        return jsonify({"error": "Bạn chỉ có thể chỉnh sửa hoặc xóa nguồn do chính mình thêm."}), 403

    if request.method == "DELETE":
        db.delete_source(source_id)
        return jsonify({"deleted": True})

    data = request.get_json(silent=True) or {}
    name = security.sanitize_header_value(data.get("name", ""), 120)
    if not name or not data.get("url"):
        return jsonify({"error": "Tên nguồn và URL là bắt buộc."}), 400

    # Auto-convert raw Facebook Page URLs to RSS if pasted directly
    raw_url = data["url"].strip()
    if fb_converter.extract_facebook_handle(raw_url):
        conv = fb_converter.resolve_facebook_to_rss(raw_url, base_host_url=request.host_url)
        if not conv.get("ok"):
            return jsonify({"error": conv.get("error", "Không thể chuyển link Facebook sang RSS.")}), 400
        raw_url = conv["rss_url"]
        data["source_type"] = "rss"

    ok_url, url_or_err = security.validate_safe_url(raw_url, resolve_dns=True)
    if not ok_url:
        return jsonify({"error": url_or_err}), 400

    # Block duplicate URLs even when differing by trailing slash, www./m., or casing
    def _norm_url(u: str) -> str:
        from urllib.parse import urlparse
        p = urlparse(u.strip())
        host = (p.hostname or "").lower()
        for prefix in ("www.", "m."):
            if host.startswith(prefix):
                host = host[len(prefix):]
        path = (p.path or "").rstrip("/").lower()
        return f"{host}{path}?{p.query}" if p.query else f"{host}{path}"

    new_norm = _norm_url(url_or_err)
    for existing in db.list_sources():
        if existing["id"] != source_id and _norm_url(existing.get("url", "")) == new_norm:
            return jsonify({"error": f'Link nguồn này đã tồn tại ("{existing["name"]}") — không thể thêm trùng.'}), 409

    data["name"] = name
    data["url"] = url_or_err
    try:
        db.update_source(source_id, data)
        return jsonify({"source": db.get_source(source_id)})
    except Exception:
        return jsonify({"error": "Không thể cập nhật nguồn."}), 400


@app.route("/api/sources/<int:source_id>/test", methods=["POST"])
@login_required(require_csrf=True)
def api_test_source(source_id: int):
    src = db.get_source(source_id)
    if not src:
        return jsonify({"error": "Không tìm thấy nguồn"}), 404
    if g.user.get("role") != "admin" and src.get("owner_user_id") != g.user["id"]:
        return jsonify({"error": "Bạn chỉ có thể test crawl nguồn do mình thêm."}), 403
    try:
        items = crawler.crawl_source(src)
        return jsonify({"ok": True, "count": len(items), "preview": items[:5]})
    except Exception as exc:
        return jsonify({"ok": False, "error": str(exc)[:200]}), 400


@app.route("/api/sources/resolve-facebook", methods=["POST"])
@login_required(require_csrf=True)
def api_resolve_facebook():
    data = request.get_json(silent=True) or {}
    fb_url = (data.get("url") or "").strip()
    res = fb_converter.resolve_facebook_to_rss(fb_url, base_host_url=request.host_url)
    return jsonify(res), (200 if res.get("ok") else 400)


@app.route("/api/rss/facebook/<page_handle>.xml", methods=["GET"])
def api_facebook_graph_rss(page_handle: str):
    try:
        ok, xml_or_err = fb_converter.render_meta_graph_rss(page_handle)
        if not ok:
            return jsonify({"error": xml_or_err}), 400
        return Response(xml_or_err, mimetype="application/rss+xml; charset=utf-8")
    except Exception as exc:
        return jsonify({"error": f"Lỗi Meta Graph API: {type(exc).__name__}"}), 502


# ---------- Per-User Notifications & System Settings ----------

@app.route("/api/notifications", methods=["GET"])
@login_required(require_csrf=False)
def api_notifications():
    items, unread = db.list_user_notifications(g.user["id"], limit=30)
    return jsonify({"notifications": items, "unread": unread})


@app.route("/api/notifications/read", methods=["POST"])
@login_required(require_csrf=True)
def api_notifications_read():
    data = request.get_json(silent=True) or {}
    db.mark_user_notifications_read(g.user["id"], data.get("id"))
    return jsonify({"ok": True})


@app.route("/api/events")
def api_sse_events():
    uid = g.user["id"] if g.user else None
    q = notifier.broker.subscribe(user_id=uid)

    def stream():
        try:
            yield "event: connected\ndata: {}\n\n"
            while True:
                try:
                    msg = q.get(timeout=25)
                    yield msg
                except queue.Empty:
                    yield ": keepalive\n\n"
        finally:
            notifier.broker.unsubscribe(q, user_id=uid)

    return Response(
        stream(),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.route("/api/settings", methods=["GET", "POST"])
def api_settings():
    if request.method == "GET":
        s = db.get_settings(include_decrypted_secret=False)
        # Only expose system SMTP metadata to admins; regular users only see crawl schedule
        if not g.user or g.user.get("role") != "admin":
            return jsonify(
                {
                    "crawl_interval_hours": s.get("crawl_interval_hours", "2"),
                    "last_crawl_at": s.get("last_crawl_at", ""),
                    "last_crawl_added": s.get("last_crawl_added", "0"),
                }
            )
        return jsonify(s)

    # POST requires admin + CSRF
    if not g.user:
        return jsonify({"error": "Vui lòng đăng nhập."}), 401
    if not _verify_csrf():
        return jsonify({"error": "CSRF token không hợp lệ."}), 403
    if g.user.get("role") != "admin":
        return jsonify({"error": "Chỉ quản trị viên mới có thể thay đổi cài đặt hệ thống."}), 403

    data = request.get_json(silent=True) or {}
    updates = {}
    if "crawl_interval_hours" in data:
        try:
            hrs = max(1, min(168, int(data["crawl_interval_hours"])))
            updates["crawl_interval_hours"] = str(hrs)
        except ValueError:
            return jsonify({"error": "Chu kỳ thu thập không hợp lệ."}), 400

    if "smtp_host" in data and data["smtp_host"]:
        ok_h, clean_h = security.validate_smtp_host(data["smtp_host"])
        if not ok_h:
            return jsonify({"error": clean_h}), 400
        updates["smtp_host"] = clean_h
    if "smtp_port" in data and data["smtp_port"]:
        try:
            port = int(data["smtp_port"])
            if port not in (25, 465, 587, 2525):
                return jsonify({"error": "SMTP Port chỉ hỗ trợ 587 hoặc 465."}), 400
            updates["smtp_port"] = str(port)
        except ValueError:
            return jsonify({"error": "SMTP Port không hợp lệ."}), 400
    if "smtp_user" in data and data["smtp_user"]:
        ok_u, clean_u = security.validate_email(data["smtp_user"])
        if not ok_u:
            return jsonify({"error": clean_u}), 400
        updates["smtp_user"] = clean_u
    if "smtp_password" in data and data["smtp_password"]:
        updates["smtp_password"] = data["smtp_password"]

    db.update_settings(updates)
    if "crawl_interval_hours" in updates:
        configure_scheduler()

    return jsonify({"ok": True, "next_crawl_at": get_next_crawl_time_str()})


# ---------- Study Workspace APIs (Curriculum, GPA, DRL) ----------

@app.route("/api/study/catalog", methods=["GET"])
def api_study_catalog():
    return jsonify(
        {
            "curricula": curriculum.list_curricula_summary(),
            "electives": curriculum.ELECTIVES_CATALOG,
            "drl_criteria": curriculum.DRL_CRITERIA,
            "default_term": curriculum.detect_current_semester(),
        }
    )


@app.route("/api/study/preview", methods=["GET"])
def api_study_preview():
    program_id = (request.args.get("program_id") or "fit-ttnt-2026").strip()
    class_code = security.sanitize_header_value(request.args.get("class_code", ""), 32)
    try:
        cohort_year = int(request.args.get("cohort_year") or 0)
    except ValueError:
        cohort_year = 0

    prog = curriculum.get_curriculum(program_id)
    detected = curriculum.detect_current_semester(class_code=class_code, cohort_year=cohort_year)
    flat_courses = []
    for sem, clist in sorted(prog["semesters"].items()):
        for idx, c in enumerate(clist):
            flat_courses.append(
                {
                    "id": f"preview-{sem}-{idx}",
                    "semester": sem,
                    "code": c["code"],
                    "name": c["name"],
                    "credits": c["credits"],
                    "score": None,
                }
            )
    return jsonify(
        {
            "program": {
                "id": prog["id"],
                "name": prog["name"],
                "faculty": prog["faculty"],
                "total_credits": prog["total_credits"],
                "official_url": prog["official_url"],
            },
            "detected": detected,
            "courses": flat_courses,
        }
    )


@app.route("/api/study/state", methods=["GET"])
@login_required(require_csrf=False)
def api_study_state():
    uid = g.user["id"]
    profile = db.get_study_profile(uid)
    courses = db.list_user_courses(uid)
    drl = db.list_user_drl(uid)
    return jsonify(
        {
            "profile": profile,
            "courses": courses,
            "drl": drl,
            "curricula": curriculum.list_curricula_summary(),
            "electives": curriculum.ELECTIVES_CATALOG,
            "drl_criteria": curriculum.DRL_CRITERIA,
            "default_term": curriculum.detect_current_semester(),
        }
    )


@app.route("/api/study/setup", methods=["POST"])
@login_required(require_csrf=True)
def api_study_setup():
    uid = g.user["id"]
    data = request.get_json(silent=True) or {}
    program_id = (data.get("program_id") or "fit-ttnt-2026").strip()
    if program_id not in curriculum.CURRICULA:
        program_id = "fit-ttnt-2026"
    class_code = security.sanitize_header_value(data.get("class_code", ""), 32)
    try:
        cohort_year = int(data.get("cohort_year") or 0)
    except ValueError:
        cohort_year = 0
    detected = curriculum.detect_current_semester(class_code=class_code, cohort_year=cohort_year)

    try:
        cur_sem = int(data.get("current_semester") or detected["semester_number"])
        cur_sem = max(1, min(8, cur_sem))
    except ValueError:
        cur_sem = detected["semester_number"]

    try:
        target_gpa = float(data.get("target_gpa") or 8.0)
        target_gpa = max(5.0, min(10.0, round(target_gpa, 2)))
    except ValueError:
        target_gpa = 8.0

    db.save_study_profile(uid, program_id, class_code, detected["cohort_year"], cur_sem, target_gpa)

    if data.get("load_template", False) or not db.list_user_courses(uid):
        prog = curriculum.get_curriculum(program_id)
        flat = []
        for sem, clist in sorted(prog["semesters"].items()):
            for c in clist:
                flat.append(
                    {
                        "semester": sem,
                        "code": c["code"],
                        "name": c["name"],
                        "credits": c["credits"],
                        "score": None,
                    }
                )
        db.replace_user_courses(uid, flat)

    return jsonify(
        {
            "ok": True,
            "profile": db.get_study_profile(uid),
            "courses": db.list_user_courses(uid),
            "detected": detected,
        }
    )


@app.route("/api/study/import-url", methods=["POST"])
@login_required(require_csrf=True)
def api_study_import_url():
    uid = g.user["id"]
    data = request.get_json(silent=True) or {}
    url = (data.get("url") or "").strip()
    try:
        imported = curriculum.import_curriculum_from_url(url)
    except Exception as exc:
        return jsonify({"error": f"Không thể nhập CTĐT từ URL: {exc}"}), 400

    if not imported:
        return jsonify({"error": "Không tìm thấy bảng môn học (mã môn dạng CSC10001 / MTH00003...) trên trang này."}), 400

    db.replace_user_courses(uid, imported)
    return jsonify({"ok": True, "count": len(imported), "courses": db.list_user_courses(uid)})


@app.route("/api/study/courses", methods=["POST"])
@login_required(require_csrf=True)
def api_study_add_course():
    uid = g.user["id"]
    data = request.get_json(silent=True) or {}
    name = security.sanitize_header_value(data.get("name", ""), 140)
    if not name:
        return jsonify({"error": "Tên môn học không được để trống."}), 400
    code = security.sanitize_header_value(data.get("code", ""), 24).upper()
    try:
        semester = max(1, min(8, int(data.get("semester", 1))))
        credits = max(1, min(15, int(data.get("credits", 3))))
    except ValueError:
        return jsonify({"error": "Học kỳ và số tín chỉ phải là số nguyên."}), 400

    score = None
    if data.get("score") not in (None, ""):
        try:
            score = round(float(data["score"]), 2)
            if not (0.0 <= score <= 10.0):
                return jsonify({"error": "Điểm phải nằm trong khoảng 0 đến 10."}), 400
        except ValueError:
            return jsonify({"error": "Điểm không hợp lệ."}), 400

    cid = db.add_user_course(uid, semester, code, name, credits, score)
    return jsonify({"ok": True, "id": cid, "courses": db.list_user_courses(uid)}), 201


@app.route("/api/study/courses/<int:course_id>", methods=["PUT", "DELETE"])
@login_required(require_csrf=True)
def api_study_course_detail(course_id: int):
    uid = g.user["id"]
    if request.method == "DELETE":
        db.delete_user_course(uid, course_id)
        return jsonify({"ok": True, "courses": db.list_user_courses(uid)})

    data = request.get_json(silent=True) or {}
    score_val = "__KEEP__"
    if "score" in data:
        if data["score"] in (None, ""):
            score_val = None
        else:
            try:
                score_val = round(float(data["score"]), 2)
                if not (0.0 <= score_val <= 10.0):
                    return jsonify({"error": "Điểm phải từ 0 đến 10."}), 400
            except ValueError:
                return jsonify({"error": "Điểm không hợp lệ."}), 400

    credits_val = None
    if "credits" in data:
        try:
            credits_val = max(1, min(15, int(data["credits"])))
        except ValueError:
            return jsonify({"error": "Số tín chỉ không hợp lệ."}), 400

    name_val = security.sanitize_header_value(data["name"], 140) if "name" in data else None
    sem_val = None
    if "semester" in data:
        try:
            sem_val = max(1, min(8, int(data["semester"])))
        except ValueError:
            return jsonify({"error": "Học kỳ không hợp lệ."}), 400

    ok = db.update_user_course(uid, course_id, score=score_val, credits=credits_val, name=name_val, semester=sem_val)
    if not ok:
        return jsonify({"error": "Không tìm thấy môn học."}), 404
    return jsonify({"ok": True, "courses": db.list_user_courses(uid)})


@app.route("/api/study/drl", methods=["POST"])
@login_required(require_csrf=True)
def api_study_save_drl():
    uid = g.user["id"]
    data = request.get_json(silent=True) or {}
    term_name = security.sanitize_header_value(data.get("term_name", ""), 60)
    if not term_name:
        return jsonify({"error": "Tên học kỳ không được để trống."}), 400
    try:
        res = db.upsert_user_drl(
            uid,
            term_name,
            int(data.get("c1", 0)),
            int(data.get("c2", 0)),
            int(data.get("c3", 0)),
            int(data.get("c4", 0)),
            int(data.get("c5", 0)),
            security.sanitize_header_value(data.get("note", ""), 200),
        )
    except ValueError:
        return jsonify({"error": "Điểm các tiêu chí phải là số nguyên."}), 400
    return jsonify({"ok": True, "saved": res, "drl": db.list_user_drl(uid)})


@app.route("/api/study/drl/<int:record_id>", methods=["DELETE"])
@login_required(require_csrf=True)
def api_study_delete_drl(record_id: int):
    db.delete_user_drl(g.user["id"], record_id)
    return jsonify({"ok": True, "drl": db.list_user_drl(g.user["id"])})


# ---------- AI Assistant API (Hỏi AI) ----------

@app.route("/api/ai/ask", methods=["POST"])
def api_ai_ask():
    ip = _client_ip()
    uid = g.user["id"] if g.user else None
    if g.user and not _verify_csrf():
        return jsonify({"error": "CSRF token không hợp lệ."}), 403

    allowed, retry = security.rate_limiter.check(f"ai:{uid or ip}", limit=15, window_seconds=120)
    if not allowed:
        return jsonify({"error": f"Bạn hỏi AI hơi nhanh, vui lòng đợi {retry} giây."}), 429

    data = request.get_json(silent=True) or {}
    question = security.sanitize_header_value(data.get("question", ""), 400)
    if len(question) < 2:
        return jsonify({"error": "Vui lòng nhập câu hỏi."}), 400

    # Optional user-supplied Gemini key for this session (never logged or returned)
    user_key = (data.get("gemini_key") or "").strip()
    result = ai_assistant.ask_ai(question, user_id=uid, api_key_override=user_key)
    return jsonify(result)


if not scheduler.running:
    scheduler.start()
    configure_scheduler()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5050))
    app.run(host="0.0.0.0", port=port, debug=False, threaded=True)
