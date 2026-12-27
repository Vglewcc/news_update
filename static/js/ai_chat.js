/* Floating "Hỏi AI" Widget for Local Flask App (uses /api/ai/ask with Gemini 2.5 Flash or Local Smart Search) */
(function () {
  const getEl = (id) => document.getElementById(id);

  function appendMsg(role, text, sources = []) {
    const box = getEl("aiMessages");
    if (!box) return;
    const div = document.createElement("div");
    div.className = `ai-msg ${role}`;
    div.textContent = text;
    if (sources && sources.length && role === "bot") {
      const srcBox = document.createElement("div");
      srcBox.style.marginTop = "8px";
      srcBox.style.paddingTop = "6px";
      srcBox.style.borderTop = "1px dashed var(--border)";
      srcBox.style.fontSize = "11.5px";
      srcBox.innerHTML = sources
        .map(
          (s) =>
            `<div>• <a href="${safeHref(s.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);font-weight:600;">${escapeHtml(s.title)}</a></div>`
        )
        .join("");
      div.appendChild(srcBox);
    }
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  async function sendQuestion(q) {
    const text = String(q || "").trim();
    if (!text) return;
    appendMsg("user", text);
    const inp = getEl("aiQuestionInput");
    if (inp) inp.value = "";

    const thinking = document.createElement("div");
    thinking.className = "ai-msg bot";
    thinking.textContent = "Đang tìm thông tin & tổng hợp câu trả lời...";
    getEl("aiMessages").appendChild(thinking);
    getEl("aiMessages").scrollTop = getEl("aiMessages").scrollHeight;

    try {
      const savedKey = localStorage.getItem("newshub_gemini_key") || "";
      const res = await api("/api/ai/ask", {
        method: "POST",
        body: JSON.stringify({ question: text, gemini_key: savedKey }),
      });
      thinking.remove();
      appendMsg("bot", res.answer || "Không có câu trả lời.", res.sources || []);
    } catch (err) {
      thinking.remove();
      appendMsg("bot", `Lỗi: ${err.message}`);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const fab = getEl("btnAiFab");
    const drawer = getEl("aiDrawer");
    if (!fab || !drawer) return;

    fab.addEventListener("click", () => drawer.classList.toggle("hidden"));
    getEl("btnCloseAiDrawer").addEventListener("click", () => drawer.classList.add("hidden"));

    const keyInput = getEl("aiGeminiKeyInput");
    if (keyInput && localStorage.getItem("newshub_gemini_key")) {
      keyInput.placeholder = "Đã lưu Gemini API Key (để trống nếu không đổi)";
    }
    getEl("btnSaveGeminiKey").addEventListener("click", () => {
      const k = keyInput.value.trim();
      if (k) {
        localStorage.setItem("newshub_gemini_key", k);
        keyInput.value = "";
        keyInput.placeholder = "Đã lưu Gemini API Key!";
        showToast("Đã lưu Gemini API Key (chỉ lưu trên trình duyệt của bạn)!");
      } else {
        localStorage.removeItem("newshub_gemini_key");
        keyInput.placeholder = "Dán Gemini API Key miễn phí (tùy chọn)";
        showToast("Đã xóa Gemini API Key.");
      }
    });

    getEl("aiChatForm").addEventListener("submit", (e) => {
      e.preventDefault();
      sendQuestion(getEl("aiQuestionInput").value);
    });

    document.querySelectorAll(".ai-chip[data-ai-q]").forEach((chip) => {
      chip.addEventListener("click", () => sendQuestion(chip.dataset.aiQ));
    });
  });
})();
