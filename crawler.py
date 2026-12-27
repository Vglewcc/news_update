import re
import email.utils
import xml.etree.ElementTree as ET
from datetime import datetime
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

import security

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/128.0.0.0 Safari/537.36 NewsHubBot/1.0"
    ),
    "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8",
}

CATEGORY_RULES = [
    ("Học bổng", ["học bổng", "scholarship", "trợ cấp", "miễn giảm học phí"]),
    ("Cơ hội", ["tuyển dụng", "thực tập", "intern", "việc làm", "chuyên viên", "cơ hội", "career", "job"]),
    ("Sự kiện", ["hội thảo", "workshop", "seminar", "symposium", "cuộc thi", "hackathon", "ngày hội", "sự kiện", "talkshow"]),
    ("Học vụ", ["đăng ký học phần", "lịch thi", "thời khóa biểu", "tốt nghiệp", "học vụ", "điểm rèn luyện", "bảo vệ khóa luận"]),
    ("Thông báo", ["thông báo", "kế hoạch", "quyết định", "hướng dẫn"]),
]

DEADLINE_PATTERNS = [
    r"(?:hạn\s*(?:nộp|chót|cuối|đăng\s*ký|nhận\s*hồ\s*sơ|hoàn\s*tất)?|thời\s*hạn(?:\s*đăng\s*ký|\s*nộp)?|hết\s*hạn|deadline)\s*[:\-]?\s*(?:trước\s*)?(?:\d{1,2}\s*[h:]\s*\d{0,2}\s*)?(?:ngày\s*)?(\d{1,2})[/\-.](\d{1,2})(?:[/\-.](\d{2,4}))?",
    r"(?:trước|đến\s*hết|đến|đóng\s*(?:đơn|form|link|cổng)|kết\s*thúc)\s*[:\-]?\s*(?:\d{1,2}\s*[h:]\s*\d{0,2}\s*)?(?:ngày\s*)?(\d{1,2})[/\-.](\d{1,2})(?:[/\-.](\d{2,4}))?",
    r"\b(?:hạn)\s+(\d{1,2})[/\-.](\d{1,2})(?:[/\-.](\d{2,4}))?",
]


def clean_html_text(raw: str, max_len: int = 260) -> str:
    if not raw:
        return ""
    text = BeautifulSoup(raw, "html.parser").get_text(" ", strip=True)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > max_len:
        text = text[: max_len - 1].rsplit(" ", 1)[0] + "…"
    return text


def detect_category(title: str, summary: str, default_category: str = "Thông báo") -> str:
    haystack = f"{title} {summary}".lower()
    for cat, keywords in CATEGORY_RULES:
        if any(kw in haystack for kw in keywords):
            return cat
    return default_category or "Thông báo"


NON_DEADLINE_TITLE_KEYWORDS = [
    "lịch sử dụng phòng họp",
    "thời khóa biểu",
    "nghỉ tết",
    "nghỉ lễ",
    "tổng kết",
    "đạt giải",
    "kết quả học bổng",
    "kết quả xét duyệt",
    "kết quả sinh viên",
]


def extract_deadline(text: str) -> str:
    if not text:
        return ""
    lower = text.lower()
    # Skip false-positive room schedules / timetables / results unless an explicit deadline phrase exists
    is_non_deadline = any(k in lower[:220] for k in NON_DEADLINE_TITLE_KEYWORDS)
    has_explicit_deadline_word = any(
        w in lower for w in ("hạn nộp", "hạn chót", "hạn cuối", "hạn đăng ký", "deadline", "đóng đơn", "gia hạn")
    )
    if is_non_deadline and not has_explicit_deadline_word:
        return ""

    now = datetime.now()
    patterns = DEADLINE_PATTERNS[:1] if is_non_deadline else DEADLINE_PATTERNS
    for pattern in patterns:
        m = re.search(pattern, lower)
        if m:
            day = int(m.group(1))
            month = int(m.group(2))
            year_raw = m.group(3)
            if year_raw:
                year = int(year_raw)
                if year < 100:
                    year += 2000
            else:
                year = now.year
                if month < now.month - 2:
                    year += 1
            try:
                dt = datetime(year, month, day)
                return dt.strftime("%Y-%m-%d")
            except ValueError:
                continue
    return ""


def parse_date_string(raw: str) -> str:
    if not raw:
        return datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    raw = raw.strip()

    # Try RFC 2822 (RSS pubDate)
    try:
        dt = email.utils.parsedate_to_datetime(raw)
        if dt.tzinfo:
            dt = dt.astimezone().replace(tzinfo=None)
        return dt.strftime("%Y-%m-%d %H:%M:%S")
    except Exception:
        pass

    # Try ISO 8601 (Atom)
    try:
        iso = raw.replace("Z", "+00:00")
        dt = datetime.fromisoformat(iso)
        if dt.tzinfo:
            dt = dt.astimezone().replace(tzinfo=None)
        return dt.strftime("%Y-%m-%d %H:%M:%S")
    except Exception:
        pass

    # Try Vietnamese dd/mm/yyyy or dd-mm-yyyy
    m = re.search(r"(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})", raw)
    if m:
        day, month, year = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if year < 100:
            year += 2000
        try:
            dt = datetime(year, month, day, 8, 0, 0)
            return dt.strftime("%Y-%m-%d %H:%M:%S")
        except ValueError:
            pass

    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _strip_ns(tag: str) -> str:
    return tag.split("}", 1)[-1] if "}" in tag else tag


def parse_rss_or_atom(content: bytes, base_url: str, default_category: str, max_items: int = 25):
    root = ET.fromstring(content)
    root_tag = _strip_ns(root.tag).lower()
    items = []

    if root_tag == "rss" or root.find(".//item") is not None:
        for item_el in root.findall(".//item")[:max_items]:
            title = (item_el.findtext("title") or "").strip()
            link = (item_el.findtext("link") or "").strip()
            desc = item_el.findtext("description") or ""
            pub = item_el.findtext("pubDate") or ""
            if not title or not link:
                continue
            link = urljoin(base_url, link)
            full_desc = clean_html_text(desc, 3500)
            summary = clean_html_text(desc, 260)
            combined = f"{title} {full_desc}"
            items.append(
                {
                    "title": clean_html_text(title, 200),
                    "url": link,
                    "summary": summary,
                    "category": detect_category(title, summary, default_category),
                    "published_at": parse_date_string(pub),
                    "deadline_at": extract_deadline(combined),
                }
            )
    else:
        # Atom feed
        for entry in root:
            if _strip_ns(entry.tag).lower() != "entry":
                continue
            title = ""
            link = ""
            summary_raw = ""
            pub = ""
            for child in entry:
                ctag = _strip_ns(child.tag).lower()
                if ctag == "title" and child.text:
                    title = child.text.strip()
                elif ctag == "link":
                    href = child.attrib.get("href", "")
                    rel = child.attrib.get("rel", "alternate")
                    if href and (not link or rel == "alternate"):
                        link = href.strip()
                elif ctag in ("summary", "content") and child.text and not summary_raw:
                    summary_raw = child.text
                elif ctag in ("published", "updated") and child.text and not pub:
                    pub = child.text.strip()
            if not title or not link:
                continue
            link = urljoin(base_url, link)
            full_desc = clean_html_text(summary_raw, 3500)
            summary = clean_html_text(summary_raw, 260)
            combined = f"{title} {full_desc}"
            items.append(
                {
                    "title": clean_html_text(title, 200),
                    "url": link,
                    "summary": summary,
                    "category": detect_category(title, summary, default_category),
                    "published_at": parse_date_string(pub),
                    "deadline_at": extract_deadline(combined),
                }
            )
            if len(items) >= max_items:
                break

    return items


def parse_html_page(html: str, source: dict, max_items: int = 25):
    soup = BeautifulSoup(html, "html.parser")
    base_url = source["url"]
    default_category = source.get("default_category", "Thông báo")
    item_sel = (source.get("item_selector") or "").strip()
    title_sel = (source.get("title_selector") or "").strip()
    link_sel = (source.get("link_selector") or "").strip()
    summary_sel = (source.get("summary_selector") or "").strip()
    date_sel = (source.get("date_selector") or "").strip()

    items = []
    seen_urls = set()

    if item_sel:
        blocks = soup.select(item_sel)
        for blk in blocks:
            t_el = blk.select_one(title_sel) if title_sel else blk.find(["h1", "h2", "h3", "h4", "a"])
            l_el = blk.select_one(link_sel) if link_sel else (t_el if t_el and t_el.name == "a" else blk.find("a", href=True))
            if not t_el or not l_el:
                continue
            href = l_el.get("href", "").strip()
            if not href or href.startswith("#") or href.startswith("javascript:"):
                continue
            full_url = urljoin(base_url, href)
            if full_url in seen_urls:
                continue
            seen_urls.add(full_url)

            title = clean_html_text(t_el.get_text(" ", strip=True), 200)
            if len(title) < 6:
                continue

            s_el = blk.select_one(summary_sel) if summary_sel else blk.find("p")
            summary = clean_html_text(s_el.get_text(" ", strip=True)) if s_el else ""

            d_el = blk.select_one(date_sel) if date_sel else blk.find("time")
            pub_raw = d_el.get("datetime") or d_el.get_text(" ", strip=True) if d_el else ""

            combined = f"{title} {summary}"
            items.append(
                {
                    "title": title,
                    "url": full_url,
                    "summary": summary,
                    "category": detect_category(title, summary, default_category),
                    "published_at": parse_date_string(pub_raw),
                    "deadline_at": extract_deadline(combined),
                }
            )
            if len(items) >= max_items:
                break
        # Enrich newest HTML items lacking summary/deadline (e.g., all 15 FIT homepage cards)
        for it in items[:15]:
            if not it["summary"] or not it["deadline_at"]:
                _enrich_article_from_detail(it)
        return items

    # Smart auto-extraction when no CSS selector is specified:
    # 1. Check if the page advertises an RSS/Atom feed <link rel="alternate">
    feed_link = soup.find("link", attrs={"type": re.compile(r"(rss|atom)\+xml", re.I)})
    if feed_link and feed_link.get("href"):
        feed_url = urljoin(base_url, feed_link["href"])
        try:
            resp = requests.get(feed_url, headers=HEADERS, timeout=12)
            resp.raise_for_status()
            rss_items = parse_rss_or_atom(resp.content, feed_url, default_category, max_items)
            if rss_items:
                return rss_items
        except Exception:
            pass

    # 2. Extract from semantic containers: <article>, or headings with links
    candidates = soup.find_all("article")
    if not candidates:
        candidates = soup.select("h2 a[href], h3 a[href], h4 a[href], .post a[href], .news a[href], .item a[href]")

    for node in candidates:
        if node.name == "a":
            a_tag = node
            parent = node.parent.parent if node.parent and node.parent.parent else node.parent
        else:
            a_tag = node.find("a", href=True)
            parent = node

        if not a_tag:
            continue
        href = a_tag.get("href", "").strip()
        if not href or href.startswith("#") or href.startswith("javascript:"):
            continue
        full_url = urljoin(base_url, href)
        if full_url in seen_urls:
            continue

        title = clean_html_text(a_tag.get_text(" ", strip=True), 200)
        if len(title) < 12:
            continue

        seen_urls.add(full_url)
        p_tag = parent.find("p") if parent else None
        summary = clean_html_text(p_tag.get_text(" ", strip=True)) if p_tag else ""
        t_tag = parent.find("time") if parent else None
        pub_raw = (t_tag.get("datetime") or t_tag.get_text(" ", strip=True)) if t_tag else ""

        combined = f"{title} {summary}"
        items.append(
            {
                "title": title,
                "url": full_url,
                "summary": summary,
                "category": detect_category(title, summary, default_category),
                "published_at": parse_date_string(pub_raw),
                "deadline_at": extract_deadline(combined),
            }
        )
        if len(items) >= max_items:
            break

    return items


def _enrich_article_from_detail(item: dict):
    """Fetch detail page briefly to extract summary & deadline when listing page only has title."""
    url = item.get("url", "")
    ok, _ = security.validate_safe_url(url, resolve_dns=False)
    if not ok:
        return
    try:
        r = requests.get(url, headers=HEADERS, timeout=6, allow_redirects=True)
        if r.status_code != 200 or "html" not in (r.headers.get("Content-Type") or "").lower():
            return
        soup = BeautifulSoup(r.text, "html.parser")
        # Remove nav/header/footer noise
        for tag in soup.select("nav, header, footer, script, style, aside"):
            tag.decompose()
        main = soup.select_one("article, .post-content, .entry-content, main, .content") or soup.body
        if not main:
            return
        full_text = clean_html_text(main.get_text(" ", strip=True), 3500)
        if not item.get("summary"):
            paragraphs = [clean_html_text(p.get_text(" ", strip=True), 260) for p in main.find_all("p")]
            paragraphs = [p for p in paragraphs if len(p) >= 35]
            item["summary"] = paragraphs[0] if paragraphs else clean_html_text(full_text, 240)
        if not item.get("deadline_at"):
            item["deadline_at"] = extract_deadline(f"{item.get('title', '')} {full_text}")
    except Exception:
        pass


def parse_json_feed(data, base_url: str, default_category: str, max_items: int = 25):
    """Parse public JSON news APIs (WordPress wp-json/wp/v2/posts, CTSV /api/news, generic JSON)."""
    records = data if isinstance(data, list) else (data.get("data") or data.get("items") or data.get("posts") or [])
    items = []
    for rec in records[:max_items]:
        if not isinstance(rec, dict):
            continue
        # WordPress REST API format
        raw_title = rec.get("title")
        if isinstance(raw_title, dict):
            title = clean_html_text(raw_title.get("rendered", ""), 200)
        else:
            title = clean_html_text(str(raw_title or ""), 200)

        link = rec.get("link") or rec.get("url") or ""
        if not link and rec.get("slug"):
            if "ctsv.hcmus.edu.vn" in base_url:
                link = f"https://ctsv.hcmus.edu.vn/news/{rec['slug']}"
            else:
                link = urljoin(base_url, str(rec["slug"]))
        if not title or not link:
            continue
        link = urljoin(base_url, str(link))

        raw_summary = rec.get("summary") or rec.get("excerpt") or rec.get("description") or ""
        if isinstance(raw_summary, dict):
            summary = clean_html_text(raw_summary.get("rendered", ""))
        else:
            summary = clean_html_text(str(raw_summary))

        # Check full content for deadline extraction & fallback summary when summary is empty (e.g. CTSV)
        raw_content = rec.get("content") or ""
        if isinstance(raw_content, dict):
            content_text = clean_html_text(raw_content.get("rendered", ""), 1200)
        else:
            content_text = clean_html_text(str(raw_content), 1200)

        if not summary and content_text:
            summary = clean_html_text(content_text, 240)

        pub = rec.get("date") or rec.get("publishedAt") or rec.get("createdAt") or rec.get("updatedAt") or ""
        cat_field = rec.get("category")
        cat_default = (
            cat_field.get("name", default_category)
            if isinstance(cat_field, dict) and cat_field.get("name")
            else default_category
        )
        combined = f"{title} {summary} {content_text}"
        items.append(
            {
                "title": title,
                "url": link,
                "summary": summary,
                "category": detect_category(title, summary, cat_default),
                "published_at": parse_date_string(str(pub)),
                "deadline_at": extract_deadline(combined),
            }
        )
    return items


def crawl_source(source: dict, timeout: int = 15):
    """Fetch and parse a single source dict with SSRF protection. Returns list of article dicts."""
    url = source["url"].strip()
    ok, result_or_err = security.validate_safe_url(url, resolve_dns=True)
    if not ok:
        raise ValueError(result_or_err)

    source_type = (source.get("source_type") or "auto").lower()
    default_category = source.get("default_category", "Thông báo")

    resp = requests.get(url, headers=HEADERS, timeout=timeout, allow_redirects=True)
    # Re-validate final URL after redirects to block redirect-based SSRF
    ok_final, err_final = security.validate_safe_url(resp.url, resolve_dns=True)
    if not ok_final:
        raise ValueError(f"Redirect bị chặn: {err_final}")
    resp.raise_for_status()

    content_type = (resp.headers.get("Content-Type") or "").lower()
    body_head = resp.content[:400].lstrip()

    if source_type == "json" or (source_type == "auto" and ("application/json" in content_type or body_head.startswith((b"{", b"[")))):
        return parse_json_feed(resp.json(), resp.url, default_category)

    looks_like_xml = (
        "xml" in content_type
        or "rss" in content_type
        or "atom" in content_type
        or body_head.startswith(b"<?xml")
        or body_head.startswith(b"<rss")
        or body_head.startswith(b"<feed")
    )

    if source_type == "rss" or (source_type == "auto" and looks_like_xml):
        return parse_rss_or_atom(resp.content, url, default_category)

    return parse_html_page(resp.text, source)
