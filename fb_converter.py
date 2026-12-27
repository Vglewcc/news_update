"""
Official Facebook Page URL -> RSS Converter (no anti-bot bypass).
Supports 4 clean, sanctioned resolution paths:
  1. Built-in verified HCMUS Facebook -> RSS registry
  2. Official RSS.app REST API (when RSSAPP_API_KEY & RSSAPP_API_SECRET env vars are set)
  3. Official Meta Graph API -> local RSS 2.0 XML endpoint (when META_PAGE_ACCESS_TOKEN is set)
  4. Self-hosted RSS-Bridge (when RSS_BRIDGE_URL is set)
"""
import os
import re
import xml.etree.ElementTree as ET
from datetime import datetime
from email.utils import format_datetime
from urllib.parse import quote, urlparse

import requests

import security

FB_HANDLE_RE = re.compile(r"^[A-Za-z0-9._\-]{2,80}$")

# Pre-verified HCMUS Facebook Page -> RSS feeds (instant zero-config conversion)
KNOWN_FB_RSS = {
    "fit.hcmus.hoatdong": {
        "name": "Facebook - Khoa FIT",
        "rss_url": "https://rss.app/feeds/ZgteILmibZlNa0it.xml",
    },
    "osa.hcmus": {
        "name": "Facebook - Phòng CTSV (OSA)",
        "rss_url": "https://rss.app/feeds/iDNeHFjdjiciwZf9.xml",
    },
    "doankhoalienchihoi.cntt.khtn": {
        "name": "Facebook - Đoàn Khoa LCH CNTT",
        "rss_url": "https://rss.app/feeds/UxAS6aevf5nmFpVr.xml",
    },
}


def extract_facebook_handle(url: str) -> str:
    """Extract clean Facebook page handle from URL like https://www.facebook.com/MSTFaculty/."""
    if not url:
        return ""
    parsed = urlparse(url.strip())
    host = (parsed.hostname or "").lower()
    if not (host == "facebook.com" or host.endswith(".facebook.com") or host == "fb.com" or host.endswith(".fb.com")):
        return ""
    segments = [s for s in parsed.path.split("/") if s]
    if not segments:
        return ""
    first = segments[0]
    if first.lower() in ("pages", "pg", "p") and len(segments) >= 2:
        first = segments[1]
    if first.lower() in ("profile.php", "sharer", "watch", "reel", "events", "groups", "login"):
        return ""
    if not FB_HANDLE_RE.match(first):
        return ""
    return first


def resolve_facebook_to_rss(fb_url: str, base_host_url: str = "") -> dict:
    """Convert a Facebook Page URL to a crawlable RSS URL via official/configured converters."""
    handle = extract_facebook_handle(fb_url)
    if not handle:
        return {
            "ok": False,
            "error": "Không nhận diện được tên Fanpage từ link Facebook này (hãy dán link dạng https://www.facebook.com/<ten-page>).",
        }

    key = handle.lower()

    # 1. Built-in verified HCMUS registry
    if key in KNOWN_FB_RSS:
        hit = KNOWN_FB_RSS[key]
        return {
            "ok": True,
            "method": "registry",
            "handle": handle,
            "rss_url": hit["rss_url"],
            "suggested_name": hit["name"],
            "message": f"Đã tự động chuyển đổi @{handle} sang link RSS sẵn có!",
        }

    # 2. Official RSS.app API (if configured in environment)
    rssapp_key = os.environ.get("RSSAPP_API_KEY", "").strip()
    rssapp_secret = os.environ.get("RSSAPP_API_SECRET", "").strip()
    if rssapp_key and rssapp_secret:
        try:
            resp = requests.post(
                "https://api.rss.app/v1/feeds",
                headers={
                    "Authorization": f"Bearer {rssapp_key}:{rssapp_secret}",
                    "Content-Type": "application/json",
                },
                json={"url": f"https://www.facebook.com/{handle}"},
                timeout=15,
            )
            resp.raise_for_status()
            data = resp.json()
            rss_url = data.get("rss_feed_url") or data.get("feed_url") or ""
            if rss_url:
                return {
                    "ok": True,
                    "method": "rssapp_api",
                    "handle": handle,
                    "rss_url": rss_url,
                    "suggested_name": data.get("title") or f"Facebook - {handle}",
                    "message": f"Đã tự động tạo link RSS cho @{handle} qua RSS.app API!",
                }
        except Exception as exc:
            return {"ok": False, "error": f"Lỗi gọi RSS.app API: {type(exc).__name__}"}

    # 3. Official Meta Graph API -> local RSS 2.0 endpoint
    if os.environ.get("META_PAGE_ACCESS_TOKEN", "").strip() and base_host_url:
        rss_url = f"{base_host_url.rstrip('/')}/api/rss/facebook/{quote(handle)}.xml"
        return {
            "ok": True,
            "method": "meta_graph_api",
            "handle": handle,
            "rss_url": rss_url,
            "suggested_name": f"Facebook - {handle}",
            "message": f"Đã chuyển @{handle} sang cổng RSS Meta Graph API nội bộ!",
        }

    # 4. Self-hosted RSS-Bridge (if configured)
    bridge_base = os.environ.get("RSS_BRIDGE_URL", "").strip().rstrip("/")
    if bridge_base:
        ok_b, clean_b = security.validate_safe_url(bridge_base, resolve_dns=False)
        if ok_b:
            rss_url = f"{clean_b}/?action=display&bridge=Facebook&context=Username&u={quote(handle)}&format=Atom"
            return {
                "ok": True,
                "method": "rss_bridge",
                "handle": handle,
                "rss_url": rss_url,
                "suggested_name": f"Facebook - {handle}",
                "message": f"Đã tự động chuyển @{handle} qua RSS-Bridge!",
            }

    return {
        "ok": False,
        "handle": handle,
        "needs_config": True,
        "error": (
            f"Đã nhận diện Fanpage @{handle}, nhưng máy chủ chưa cấu hình bộ chuyển đổi tự động "
            "(cần đặt 1 trong 3 biến môi trường: RSSAPP_API_KEY + RSSAPP_API_SECRET, META_PAGE_ACCESS_TOKEN, hoặc RSS_BRIDGE_URL)."
        ),
    }


def render_meta_graph_rss(page_handle: str) -> tuple[bool, str]:
    """Generate a valid RSS 2.0 XML feed using official Meta Graph API."""
    if not FB_HANDLE_RE.match(page_handle):
        return False, "Tên trang Facebook không hợp lệ."
    token = os.environ.get("META_PAGE_ACCESS_TOKEN", "").strip()
    if not token:
        return False, "Chưa cấu hình META_PAGE_ACCESS_TOKEN."

    resp = requests.get(
        f"https://graph.facebook.com/v21.0/{quote(page_handle)}/posts",
        params={
            "fields": "id,message,created_time,permalink_url",
            "limit": 15,
            "access_token": token,
        },
        timeout=12,
    )
    resp.raise_for_status()
    posts = resp.json().get("data", [])

    rss = ET.Element("rss", version="2.0")
    channel = ET.SubElement(rss, "channel")
    ET.SubElement(channel, "title").text = f"Facebook - {page_handle}"
    ET.SubElement(channel, "link").text = f"https://www.facebook.com/{page_handle}"
    ET.SubElement(channel, "description").text = f"RSS feed for Facebook page @{page_handle}"

    for p in posts:
        msg = (p.get("message") or "").strip()
        if not msg:
            continue
        item = ET.SubElement(channel, "item")
        ET.SubElement(item, "title").text = msg.splitlines()[0][:140]
        ET.SubElement(item, "link").text = p.get("permalink_url", f"https://www.facebook.com/{page_handle}")
        ET.SubElement(item, "description").text = msg
        try:
            dt = datetime.fromisoformat(p["created_time"].replace("+0000", "+00:00"))
            ET.SubElement(item, "pubDate").text = format_datetime(dt)
        except Exception:
            pass

    return True, ET.tostring(rss, encoding="utf-8", xml_declaration=True).decode("utf-8")
