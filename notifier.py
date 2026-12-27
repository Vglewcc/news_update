import json
import queue
import smtplib
import threading
from collections import defaultdict
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from html import escape

import requests

import db
import security


class EventBroker:
    """Thread-safe, user-isolated Server-Sent Events (SSE) broadcaster."""

    def __init__(self):
        self._lock = threading.Lock()
        self._user_clients = defaultdict(list)  # user_id -> [Queue]
        self._public_clients = []

    def subscribe(self, user_id=None) -> queue.Queue:
        q = queue.Queue(maxsize=50)
        with self._lock:
            if user_id is not None:
                self._user_clients[int(user_id)].append(q)
            else:
                self._public_clients.append(q)
        return q

    def unsubscribe(self, q: queue.Queue, user_id=None):
        with self._lock:
            if user_id is not None:
                clients = self._user_clients.get(int(user_id), [])
                if q in clients:
                    clients.remove(q)
                if not clients:
                    self._user_clients.pop(int(user_id), None)
            elif q in self._public_clients:
                self._public_clients.remove(q)

    def _enqueue(self, clients: list, msg: str):
        dead = []
        for q in clients:
            try:
                q.put_nowait(msg)
            except queue.Full:
                dead.append(q)
        for q in dead:
            clients.remove(q)

    def publish_to_user(self, user_id: int, event: str, payload: dict):
        msg = f"event: {event}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"
        with self._lock:
            clients = self._user_clients.get(int(user_id))
            if clients:
                self._enqueue(clients, msg)

    def publish_broadcast(self, event: str, payload: dict):
        """Broadcast non-sensitive feed refresh events (no user PII)."""
        msg = f"event: {event}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"
        with self._lock:
            self._enqueue(self._public_clients, msg)
            for clients in self._user_clients.values():
                self._enqueue(clients, msg)


broker = EventBroker()


def _matches_keywords(article: dict, keywords_str: str) -> bool:
    if not keywords_str or not keywords_str.strip():
        return True
    keywords = [k.strip().lower() for k in keywords_str.split(",") if k.strip()]
    if not keywords:
        return True
    haystack = f"{article.get('title', '')} {article.get('summary', '')} {article.get('category', '')}".lower()
    return any(kw in haystack for kw in keywords)


def send_email_digest(
    articles: list,
    recipient_email: str,
    smtp_host: str,
    smtp_port: int,
    smtp_user: str,
    smtp_password: str,
    recipient_name: str = "",
) -> tuple[bool, str]:
    ok_host, clean_host = security.validate_smtp_host(smtp_host)
    if not ok_host:
        return False, clean_host

    ok_from, clean_user = security.validate_email(smtp_user)
    if not ok_from:
        return False, f"Email gửi (SMTP User) không hợp lệ: {clean_user}"

    ok_to, clean_to = security.validate_email(recipient_email)
    if not ok_to:
        return False, f"Email nhận thông báo không hợp lệ: {clean_to}"

    if not smtp_password:
        return False, "Chưa cấu hình Mật khẩu ứng dụng (App Password) cho tài khoản SMTP."

    try:
        port = int(smtp_port)
        if port not in (25, 465, 587, 2525):
            return False, "SMTP Port phải là 587 (STARTTLS) hoặc 465 (SSL)."
    except (ValueError, TypeError):
        return False, "SMTP Port không hợp lệ."

    count = len(articles)
    subject = security.sanitize_header_value(
        f"[NewsHub] Có {count} tin tức mới vừa được cập nhật", 180
    )
    greeting = f"Chào {escape(recipient_name)}," if recipient_name else "Xin chào,"

    rows_html = []
    for a in articles[:15]:
        deadline_badge = (
            f"<span style='background:#fef3c7;color:#b45309;padding:2px 8px;border-radius:10px;font-size:12px;margin-left:6px;'>Hạn {escape(a['deadline_at'])}</span>"
            if a.get("deadline_at")
            else ""
        )
        safe_url = a.get("url", "#")
        if not str(safe_url).startswith(("http://", "https://")):
            safe_url = "#"
        rows_html.append(
            f"""
            <div style="border:1px solid #dbeafe;border-radius:10px;padding:14px 16px;margin-bottom:12px;background:#ffffff;">
              <div style="font-size:12px;color:#0284c7;font-weight:600;margin-bottom:4px;">
                {escape(a.get('source_name', ''))} · {escape(a.get('category', ''))} {deadline_badge}
              </div>
              <a href="{escape(safe_url)}" style="font-size:15px;font-weight:700;color:#0f172a;text-decoration:none;">
                {escape(a.get('title', ''))}
              </a>
              <p style="margin:6px 0 0;font-size:13px;color:#475569;line-height:1.5;">
                {escape(a.get('summary', ''))}
              </p>
            </div>
            """
        )

    html_body = f"""
    <div style="font-family:Inter,Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;background:#f4f9ff;padding:20px;border-radius:12px;border:1px solid #dbeafe;">
      <h2 style="margin:0 0 8px;color:#0369a1;">NewsHub · Cập nhật tin tức mới</h2>
      <p style="margin:0 0 16px;font-size:14px;color:#334155;">{greeting} hệ thống vừa thu thập được <b>{count}</b> tin mới phù hợp với cài đặt của bạn:</p>
      {''.join(rows_html)}
      <p style="font-size:12px;color:#64748b;margin-top:16px;">Email được gửi tự động từ tài khoản NewsHub của bạn.</p>
    </div>
    """

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = clean_user
    msg["To"] = clean_to
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    try:
        if port == 465:
            with smtplib.SMTP_SSL(clean_host, port, timeout=15) as server:
                server.login(clean_user, smtp_password)
                server.sendmail(clean_user, [clean_to], msg.as_string())
        else:
            with smtplib.SMTP(clean_host, port, timeout=15) as server:
                server.ehlo()
                server.starttls()
                server.ehlo()
                server.login(clean_user, smtp_password)
                server.sendmail(clean_user, [clean_to], msg.as_string())
        return True, f"Đã gửi email thông báo thành công tới {clean_to}."
    except Exception as exc:
        return False, f"Không thể gửi email ({type(exc).__name__}): vui lòng kiểm tra lại SMTP Host, Port và App Password."


def send_ntfy_push(articles: list, topic: str, server_url: str = "https://ntfy.sh") -> tuple[bool, str]:
    clean_topic = security.sanitize_header_value(topic, 64)
    if not clean_topic or not security.NTFY_TOPIC_RE.match(clean_topic):
        return False, "Topic ntfy chỉ được chứa chữ, số, dấu gạch ngang/dưới (3–64 ký tự)."

    ok_url, clean_server = security.validate_safe_url(server_url or "https://ntfy.sh", resolve_dns=True)
    if not ok_url:
        return False, f"Máy chủ ntfy không hợp lệ: {clean_server}"
    clean_server = clean_server.rstrip("/")

    count = len(articles)
    first = articles[0]
    title = security.sanitize_header_value(
        f"NewsHub: {count} tin mới" if count > 1 else f"Tin mới: {first.get('source_name', 'NewsHub')}",
        120,
    )
    lines = [f"• {a.get('title', '')}" for a in articles[:5]]
    if count > 5:
        lines.append(f"... và {count - 5} tin khác.")
    body = "\n".join(lines)

    click_url = first.get("url", "")
    if not str(click_url).startswith(("http://", "https://")):
        click_url = ""

    try:
        headers = {"Title": title.encode("utf-8"), "Tags": "newspaper"}
        if click_url:
            headers["Click"] = security.sanitize_header_value(click_url, 512)
        resp = requests.post(
            f"{clean_server}/{clean_topic}",
            data=body.encode("utf-8"),
            headers=headers,
            timeout=10,
            allow_redirects=False,
        )
        resp.raise_for_status()
        return True, "Đã gửi thông báo đẩy ntfy thành công."
    except Exception:
        return False, "Không thể gửi thông báo tới máy chủ ntfy."


def _resolve_smtp_for_user(user_pref: dict, system_settings: dict):
    if user_pref.get("use_custom_smtp"):
        return (
            user_pref.get("smtp_host", ""),
            user_pref.get("smtp_port", 587),
            user_pref.get("smtp_user", ""),
            user_pref.get("smtp_password", ""),
        )
    return (
        system_settings.get("smtp_host", ""),
        int(system_settings.get("smtp_port") or 587),
        system_settings.get("smtp_user", ""),
        system_settings.get("smtp_password", ""),
    )


def notify_new_articles(new_articles: list):
    """Dispatch personalized notifications per registered user (DB + SSE + Outlook/Gmail + ntfy)."""
    if not new_articles:
        return

    users = db.list_active_users_with_prefs()
    if not users:
        return

    system_settings = db.get_settings(include_decrypted_secret=True)

    for u in users:
        uid = u["user_id"]
        matched = [a for a in new_articles if _matches_keywords(a, u.get("notify_keywords", ""))]
        if not matched:
            continue

        # 1. Per-user DB inbox
        for art in matched[:20]:
            db.add_notification(uid, art)

        # 2. Per-user real-time SSE push
        broker.publish_to_user(
            uid,
            "new_articles",
            {
                "count": len(matched),
                "articles": matched[:5],
                "notify_browser": bool(u.get("notify_browser")),
            },
        )

        # 3. Per-user Email (Outlook / Gmail / Custom SMTP)
        if u.get("notify_email"):
            recipient = u.get("recipient_email") or u.get("email")
            host, port, smtp_user, smtp_pw = _resolve_smtp_for_user(u, system_settings)
            if recipient and host and smtp_user and smtp_pw:
                threading.Thread(
                    target=send_email_digest,
                    args=(matched, recipient, host, port, smtp_user, smtp_pw, u.get("display_name", "")),
                    daemon=True,
                ).start()

        # 4. Per-user Mobile push (ntfy)
        if u.get("notify_ntfy") and u.get("ntfy_topic"):
            threading.Thread(
                target=send_ntfy_push,
                args=(matched, u.get("ntfy_topic", ""), u.get("ntfy_server", "https://ntfy.sh")),
                daemon=True,
            ).start()
