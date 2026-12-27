"""
Grounded AI Assistant for NewsHub (Gemini 2.5 Flash Free Tier + Local Smart Fallback).
Answers student questions using live crawled HCMUS/FIT/CTSV/Facebook news,
upcoming deadlines, and official K2026 curricula.
"""
import os
import re

import requests

import curriculum
import db

GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"


def _build_grounded_context(question: str, user_id=None) -> tuple[str, list]:
    q_lower = question.lower()
    words = [w for w in re.findall(r"[a-zA-ZÀ-ỹ0-9]{2,}", q_lower) if len(w) >= 2]

    all_articles, _ = db.query_articles(user_id=user_id, limit=80)
    deadlines = db.get_upcoming_deadlines(days=21)

    # Rank articles by keyword overlap with user's question
    scored = []
    for a in all_articles:
        hay = f"{a['title']} {a['summary']} {a['source_name']} {a['category']}".lower()
        score = sum(2 if w in a["title"].lower() else 1 for w in words if w in hay)
        if score > 0:
            scored.append((score, a))
    scored.sort(key=lambda x: x[0], reverse=True)
    top_articles = [a for _, a in scored[:8]] or all_articles[:6]

    lines = ["=== THÔNG BÁO SẮP HẾT HẠN (21 NGÀY TỚI) ==="]
    for d in deadlines[:8]:
        lines.append(f"- [Hạn {d['deadline_at']}] ({d['source_name']}) {d['title']} | {d['url']}")

    lines.append("\n=== TIN TỨC LIÊN QUAN GẦN ĐÂY ===")
    for a in top_articles:
        dl = f" | Hạn: {a['deadline_at']}" if a.get("deadline_at") else ""
        lines.append(
            f"- [{a['published_at'][:10]}] ({a['source_name']} - {a['category']}{dl}) {a['title']}: {(a.get('summary') or '')[:180]} | {a['url']}"
        )

    # Add K2026 curriculum snippet if question mentions study/course/GPA/DRL
    if any(k in q_lower for k in ("môn", "học kỳ", "hk", "ctdt", "ctđt", "ngành", "tín chỉ", "gpa", "đrl", "rèn luyện", "trí tuệ", "tài năng", "khmt", "ktpm", "httt", "cntt")):
        lines.append("\n=== CHƯƠNG TRÌNH ĐÀO TẠO K2026 (FIT - HCMUS, 138 TC) ===")
        for prog in curriculum.CURRICULA.values():
            hk1 = ", ".join(f"{c['code']} {c['name']} ({c['credits']}TC)" for c in prog["semesters"].get(1, []))
            lines.append(f"- {prog['name']}: HK1 gồm {hk1}")

    return "\n".join(lines), top_articles


def _local_fallback_answer(question: str, top_articles: list) -> str:
    q_lower = question.lower()
    deadlines = db.get_upcoming_deadlines(days=21)

    if any(k in q_lower for k in ("hạn", "deadline", "đăng ký", "sắp hết")):
        if not deadlines:
            return "Hiện tại chưa có thông báo nào có hạn đăng ký trong 21 ngày tới."
        bullets = "\n".join(
            f"• **Hạn {d['deadline_at']}** — {d['title']} ({d['source_name']})"
            for d in deadlines[:6]
        )
        return f"Các thông báo **sắp hết hạn** gần nhất:\n{bullets}\n\n*(Mẹo: thêm `GEMINI_API_KEY` miễn phí trong Cài đặt để AI phân tích sâu hơn.)*"

    if any(k in q_lower for k in ("hk1", "học kỳ 1", "trí tuệ nhân tạo", "tài năng", "ctđt", "ngành")):
        prog_id = "fit-ttnt-2026"
        if "tài năng" in q_lower:
            prog_id = "fit-cntn-2026"
        elif "phần mềm" in q_lower or "ktpm" in q_lower:
            prog_id = "fit-ktpm-2026"
        elif "hệ thống" in q_lower or "httt" in q_lower:
            prog_id = "fit-httt-2026"
        elif "khoa học máy tính" in q_lower or "khmt" in q_lower:
            prog_id = "fit-khmt-2026"
        elif "công nghệ thông tin" in q_lower or "cntt" in q_lower:
            prog_id = "fit-cntt-2026"
        prog = curriculum.get_curriculum(prog_id)
        hk1 = "\n".join(f"• `{c['code']}` {c['name']} ({c['credits']} TC)" for c in prog["semesters"][1])
        return f"**{prog['name']}** (138 TC) — Các môn **Học kỳ 1**:\n{hk1}\n\nBạn có thể xem đủ 8 học kỳ trong tab **Học tập**."

    bullets = "\n".join(
        f"• **[{a['published_at'][:10]}]** {a['title']} ({a['source_name']})"
        for a in top_articles[:5]
    )
    return f"Mình tìm thấy các tin tức liên quan nhất trong hệ thống:\n{bullets}\n\n*(Để bật trả lời & tóm tắt bằng **Gemini AI**, hãy lấy API key miễn phí tại aistudio.google.com/apikey và nhập vào tab **Thông báo & Cài đặt**.)*"


def ask_ai(question: str, user_id=None, api_key_override: str = "") -> dict:
    context, top_articles = _build_grounded_context(question, user_id=user_id)
    api_key = (api_key_override or os.environ.get("GEMINI_API_KEY", "")).strip()

    if not api_key:
        # Also check encrypted system setting if admin saved one
        sys_settings = db.get_settings(include_decrypted_secret=False)
        if sys_settings.get("gemini_api_key_enc"):
            import security
            api_key = security.decrypt_secret(sys_settings["gemini_api_key_enc"])

    if not api_key:
        return {
            "mode": "local_search",
            "answer": _local_fallback_answer(question, top_articles),
            "sources": [{"title": a["title"], "url": a["url"], "source_name": a["source_name"]} for a in top_articles[:4]],
        }

    system_prompt = (
        "Bạn là trợ lý học tập AI của NewsHub dành cho sinh viên Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM (HCMUS). "
        "Hãy trả lời ngắn gọn, rõ ràng bằng tiếng Việt dựa trên dữ liệu tin tức và CTĐT K2026 dưới đây. "
        "Luôn nêu rõ ngày hạn đăng ký nếu có. Nếu dữ liệu không có thông tin, hãy nói rõ thay vì bịa.\n\n"
        f"{context}"
    )

    try:
        resp = requests.post(
            GEMINI_ENDPOINT,
            params={"key": api_key},
            json={
                "contents": [
                    {"role": "user", "parts": [{"text": f"{system_prompt}\n\nCâu hỏi của sinh viên: {question}"}]}
                ],
                "generationConfig": {"temperature": 0.3, "maxOutputTokens": 650},
            },
            timeout=18,
        )
        resp.raise_for_status()
        data = resp.json()
        text = (
            data.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "")
            .strip()
        )
        if not text:
            raise ValueError("Empty Gemini response")
        return {
            "mode": "gemini",
            "answer": text,
            "sources": [{"title": a["title"], "url": a["url"], "source_name": a["source_name"]} for a in top_articles[:4]],
        }
    except Exception:
        return {
            "mode": "local_fallback",
            "answer": _local_fallback_answer(question, top_articles),
            "sources": [{"title": a["title"], "url": a["url"], "source_name": a["source_name"]} for a in top_articles[:4]],
        }
