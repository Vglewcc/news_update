import hashlib
import hmac
import ipaddress
import os
import re
import secrets
import socket
import threading
import time
from collections import defaultdict, deque
from urllib.parse import urlparse

from cryptography.fernet import Fernet, InvalidToken
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
os.makedirs(DATA_DIR, exist_ok=True)
KEY_FILE = os.path.join(DATA_DIR, ".secret.key")

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9.\-]{1,253}\.[A-Za-z]{2,24}$")
HOST_RE = re.compile(r"^[A-Za-z0-9.\-]{1,253}$")
NTFY_TOPIC_RE = re.compile(r"^[A-Za-z0-9_\-]{3,64}$")

SMTP_PRESETS = {
    "outlook": {"host": "smtp.office365.com", "port": 587, "label": "Outlook / Microsoft 365"},
    "gmail": {"host": "smtp.gmail.com", "port": 587, "label": "Gmail"},
}


def _load_or_create_fernet() -> Fernet:
    env_key = os.environ.get("NEWSHUB_SECRET_KEY", "").strip()
    if env_key:
        return Fernet(env_key.encode("utf-8"))
    if os.path.exists(KEY_FILE):
        with open(KEY_FILE, "rb") as f:
            key = f.read().strip()
        return Fernet(key)
    key = Fernet.generate_key()
    with open(KEY_FILE, "wb") as f:
        f.write(key)
    try:
        os.chmod(KEY_FILE, 0o600)
    except OSError:
        pass
    return Fernet(key)


_fernet = _load_or_create_fernet()


def encrypt_secret(plaintext: str) -> str:
    if not plaintext:
        return ""
    return _fernet.encrypt(plaintext.encode("utf-8")).decode("utf-8")


def decrypt_secret(ciphertext: str) -> str:
    if not ciphertext:
        return ""
    try:
        return _fernet.decrypt(ciphertext.encode("utf-8")).decode("utf-8")
    except (InvalidToken, ValueError):
        return ""


def hash_password(password: str) -> str:
    return generate_password_hash(password, method="scrypt", salt_length=16)


def verify_password(password_hash: str, password: str) -> bool:
    if not password_hash or not password:
        return False
    return check_password_hash(password_hash, password)


def generate_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def hash_session_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def constant_time_equal(a: str, b: str) -> bool:
    return hmac.compare_digest(str(a or ""), str(b or ""))


def sanitize_header_value(value: str, max_len: int = 200) -> str:
    """Prevent CRLF / SMTP / HTTP Header Injection."""
    if not value:
        return ""
    cleaned = str(value).replace("\r", "").replace("\n", "").replace("\x00", "").strip()
    return cleaned[:max_len]


def validate_email(email: str) -> tuple[bool, str]:
    if not email:
        return False, "Email không được để trống."
    if "\r" in email or "\n" in email or "\x00" in email:
        return False, "Email chứa ký tự không hợp lệ."
    norm = email.strip().lower()
    if len(norm) > 254 or not EMAIL_RE.match(norm):
        return False, "Định dạng email không hợp lệ."
    return True, norm


def validate_password_strength(password: str) -> tuple[bool, str]:
    if not isinstance(password, str) or len(password) < 8:
        return False, "Mật khẩu phải có ít nhất 8 ký tự."
    if len(password) > 128:
        return False, "Mật khẩu quá dài (tối đa 128 ký tự)."
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        return False, "Mật khẩu phải bao gồm cả chữ cái và chữ số."
    return True, ""


def validate_smtp_host(host: str) -> tuple[bool, str]:
    cleaned = sanitize_header_value(host, 253).lower()
    if not cleaned or not HOST_RE.match(cleaned):
        return False, "SMTP Host không hợp lệ."
    if cleaned in ("localhost", "127.0.0.1", "::1", "0.0.0.0"):
        return False, "Không cho phép SMTP Host nội bộ."
    try:
        ip = ipaddress.ip_address(cleaned)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            return False, "Không cho phép địa chỉ IP nội bộ làm SMTP Host."
    except ValueError:
        pass
    return True, cleaned


def validate_safe_url(url: str, resolve_dns: bool = True) -> tuple[bool, str]:
    """SSRF & XSS URL validation: only http/https to public internet hosts."""
    if not url or not isinstance(url, str):
        return False, "URL không được để trống."
    cleaned = url.strip()
    if len(cleaned) > 2048 or any(c in cleaned for c in ("\r", "\n", "\x00", "\t")):
        return False, "URL chứa ký tự không hợp lệ."

    parsed = urlparse(cleaned)
    if parsed.scheme.lower() not in ("http", "https"):
        return False, "Chỉ cho phép giao thức http:// hoặc https://."
    if parsed.username or parsed.password:
        return False, "URL không được chứa thông tin đăng nhập (user:pass@)."
    hostname = (parsed.hostname or "").strip().lower()
    if not hostname:
        return False, "URL thiếu tên miền."
    if hostname in ("localhost", "localhost.localdomain", "metadata.google.internal") or hostname.endswith(".local"):
        return False, "Không cho phép truy cập địa chỉ nội bộ (SSRF protection)."

    def _is_forbidden_ip(ip_str: str) -> bool:
        try:
            ip_obj = ipaddress.ip_address(ip_str)
            if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj in ipaddress.ip_network("64:ff9b::/96"):
                embedded_v4 = ipaddress.IPv4Address(int(ip_obj) & 0xFFFFFFFF)
                return not embedded_v4.is_global
            return not ip_obj.is_global
        except ValueError:
            return False

    # Direct IP literal check
    if _is_forbidden_ip(hostname):
        return False, "Không cho phép địa chỉ IP nội bộ / loopback / metadata."

    if resolve_dns:
        try:
            infos = socket.getaddrinfo(hostname, parsed.port or (443 if parsed.scheme == "https" else 80), type=socket.SOCK_STREAM)
            for info in infos:
                ip_addr = info[4][0]
                if _is_forbidden_ip(ip_addr):
                    return False, "Tên miền trỏ về địa chỉ IP nội bộ (bị chặn để chống SSRF)."
        except socket.gaierror:
            # Allow saving URLs if offline/unresolvable only when not obviously local;
            # crawler will still re-validate before making HTTP requests.
            pass

    return True, cleaned


class RateLimiter:
    """In-memory sliding-window rate limiter to stop brute-force & abuse."""

    def __init__(self):
        self._lock = threading.Lock()
        self._hits = defaultdict(deque)

    def check(self, key: str, limit: int, window_seconds: int) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            dq = self._hits[key]
            while dq and dq[0] < cutoff:
                dq.popleft()
            if len(dq) >= limit:
                retry_after = max(1, int(dq[0] + window_seconds - now))
                return False, retry_after
            dq.append(now)
            return True, 0

    def reset(self, key: str):
        with self._lock:
            self._hits.pop(key, None)


rate_limiter = RateLimiter()
