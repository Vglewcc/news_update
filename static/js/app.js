const state = {
  user: null,
  csrfToken: "",
  authMode: "login", // 'login' | 'register'
  sources: [],
  filterSource: "all",
  filterCategory: "all",
  filterSaved: false,
  filterSearch: "",
  deferredPwaPrompt: null,
  sse: null,
};

const $ = (id) => document.getElementById(id);

const SMTP_PRESETS = {
  outlook: { host: "smtp.office365.com", port: 587 },
  gmail: { host: "smtp.gmail.com", port: 587 },
};

// ---------- Security & Utilities ----------
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHref(url) {
  const s = String(url || "").trim();
  if (/^https?:\/\//i.test(s)) return escapeHtml(s);
  return "#";
}

function showToast(message, isError = false) {
  const el = document.createElement("div");
  el.className = "toast";
  if (isError) el.style.borderLeftColor = "#ef4444";
  el.textContent = message;
  $("toastContainer").appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

function formatDateTimeVN(str) {
  if (!str) return "Chưa có";
  const d = new Date(str.replace(" ", "T"));
  if (isNaN(d.getTime())) return str;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function formatDayMonth(str) {
  const d = new Date((str || "").replace(" ", "T"));
  if (isNaN(d.getTime())) return { day: "--", month: "TH--" };
  return {
    day: String(d.getDate()).padStart(2, "0"),
    month: `TH${d.getMonth() + 1}`,
  };
}

function formatShortDate(yyyyMmDd) {
  if (!yyyyMmDd) return "";
  const parts = yyyyMmDd.split("-");
  if (parts.length !== 3) return yyyyMmDd;
  return `${parts[2]}/${parts[1]}`;
}

function getDeadlineCountdown(yyyyMmDd) {
  if (!yyyyMmDd) return { text: "", urgent: false };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${yyyyMmDd}T00:00:00`);
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return { text: "Hạn hôm nay", urgent: true };
  if (diffDays === 1) return { text: "Hạn ngày mai", urgent: true };
  if (diffDays <= 3) return { text: `Còn ${diffDays} ngày`, urgent: true };
  return { text: `Còn ${diffDays} ngày`, urgent: false };
}

async function api(url, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (state.csrfToken && options.method && options.method.toUpperCase() !== "GET") {
    headers["X-CSRF-Token"] = state.csrfToken;
  }
  const resp = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers,
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error(data.error || data.message || `HTTP ${resp.status}`);
    err.status = resp.status;
    throw err;
  }
  return data;
}

// ---------- Auth ----------
async function loadAuthMe() {
  try {
    const data = await api("/api/auth/me");
    state.user = data.authenticated ? data.user : null;
    state.csrfToken = data.csrf_token || "";
  } catch (_) {
    state.user = null;
    state.csrfToken = "";
  }
  renderAuthUI();
}

function renderAuthUI() {
  const loggedIn = Boolean(state.user);
  $("btnOpenAuth").classList.toggle("hidden", loggedIn);
  $("userChip").classList.toggle("hidden", !loggedIn);
  if (loggedIn) {
    $("userChipName").textContent = state.user.display_name || state.user.email;
  }
  $("settingsAuthGate").classList.toggle("hidden", loggedIn);
  $("settingsContent").classList.toggle("hidden", !loggedIn);
  $("btnSaveSettings").classList.toggle("hidden", !loggedIn);
  $("adminScheduleBox").classList.toggle("hidden", !(loggedIn && state.user.role === "admin"));
}

function openAuthModal(mode = "login") {
  state.authMode = mode;
  $("authModal").classList.remove("hidden");
  $("authErrorMsg").textContent = "";
  $("authPassword").value = "";
  setAuthMode(mode);
}

function setAuthMode(mode) {
  state.authMode = mode;
  const isReg = mode === "register";
  $("tabLoginBtn").classList.toggle("active", !isReg);
  $("tabRegisterBtn").classList.toggle("active", isReg);
  $("authNameField").classList.toggle("hidden", !isReg);
  $("authModalTitle").textContent = isReg ? "Đăng ký tài khoản NewsHub" : "Đăng nhập NewsHub";
  $("btnAuthSubmit").textContent = isReg ? "Tạo tài khoản" : "Đăng nhập";
  $("authPassword").autocomplete = isReg ? "new-password" : "current-password";
}

function closeAuthModal() {
  $("authModal").classList.add("hidden");
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  $("authErrorMsg").textContent = "";
  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;
  const display_name = $("authName").value.trim();

  const endpoint = state.authMode === "register" ? "/api/auth/register" : "/api/auth/login";
  try {
    const res = await api(endpoint, {
      method: "POST",
      body: JSON.stringify({ email, password, display_name }),
    });
    state.user = res.user;
    state.csrfToken = res.csrf_token;
    closeAuthModal();
    renderAuthUI();
    showToast(
      state.authMode === "register"
        ? `Chào mừng ${res.user.display_name}! Bạn đã đăng ký thành công.`
        : `Xin chào ${res.user.display_name}!`
    );
    reconnectSSE();
    await loadFeed();
    await loadNotifications();
    await loadSettings();
  } catch (err) {
    $("authErrorMsg").textContent = err.message;
  }
}

async function handleLogout() {
  try {
    await api("/api/auth/logout", { method: "POST", body: "{}" });
  } catch (_) {}
  state.user = null;
  state.csrfToken = "";
  state.filterSaved = false;
  $("btnFilterSaved").classList.remove("active");
  renderAuthUI();
  updateNotifBadge(0);
  $("notifList").innerHTML = `<div class="empty-mini">Đăng nhập để xem thông báo cá nhân.</div>`;
  reconnectSSE();
  await loadFeed();
  showToast("Đã đăng xuất an toàn.");
}

// ---------- Tabs & Theme ----------
function switchTab(tabName) {
  document.querySelectorAll(".nav-tab[data-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${tabName}`);
  });
  if (tabName === "sources") loadSources();
  if (tabName === "settings") loadSettings();
  if (tabName === "feed") loadFeed();
}

function initTheme() {
  const saved = localStorage.getItem("newshub_theme");
  const isDark = saved === "dark";
  document.body.classList.toggle("dark", isDark);
  $("iconMoon").classList.toggle("hidden", isDark);
  $("iconSun").classList.toggle("hidden", !isDark);
}

function toggleTheme() {
  const isDark = !document.body.classList.contains("dark");
  document.body.classList.toggle("dark", isDark);
  localStorage.setItem("newshub_theme", isDark ? "dark" : "light");
  $("iconMoon").classList.toggle("hidden", isDark);
  $("iconSun").classList.toggle("hidden", !isDark);
}

// ---------- Feed Loading & Rendering ----------
async function loadFeed() {
  const params = new URLSearchParams();
  if (state.filterSource !== "all") params.set("source_id", state.filterSource);
  if (state.filterCategory !== "all") params.set("category", state.filterCategory);
  if (state.filterSaved) params.set("saved", "1");
  if (state.filterSearch) params.set("q", state.filterSearch);

  try {
    const data = await api(`/api/feed?${params.toString()}`);
    renderCrawlStatus(data.crawl_status);
    renderCategories(data.categories);
    renderDeadlines(data.deadlines);
    renderArticles(data.articles, data.total);
    renderStats(data.stats);
  } catch (err) {
    $("articlesList").innerHTML = `<div class="empty-box">Lỗi tải bảng tin: ${escapeHtml(err.message)}</div>`;
  }
}

function renderCrawlStatus(cs) {
  if (!cs) return;
  const parts = [`Tự động thu thập mỗi ${cs.interval_hours} giờ`];
  if (cs.last_crawl_at) parts.push(`Gần nhất: ${formatDateTimeVN(cs.last_crawl_at)}`);
  if (cs.next_crawl_at) parts.push(`Tiếp theo: ${formatDateTimeVN(cs.next_crawl_at)}`);
  $("crawlStatusText").textContent = parts.join(" · ");
}

function renderCategories(categories) {
  const sel = $("filterCategory");
  const current = state.filterCategory;
  sel.innerHTML = `<option value="all">Tất cả loại</option>` +
    categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  if (categories.includes(current)) {
    sel.value = current;
  } else {
    sel.value = "all";
    state.filterCategory = "all";
  }
}

function renderDeadlines(deadlines) {
  const card = $("deadlinesCard");
  const list = $("deadlinesList");
  if (!deadlines || deadlines.length === 0) {
    card.classList.add("hidden");
    return;
  }
  card.classList.remove("hidden");
  list.innerHTML = deadlines
    .map((item) => {
      const cd = getDeadlineCountdown(item.deadline_at);
      return `
        <div class="deadline-row">
          <div class="deadline-left">
            <span class="deadline-badge ${cd.urgent ? "" : "soon"}">${escapeHtml(cd.text)}</span>
            <a class="deadline-title" href="${safeHref(item.url)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(item.title)}
            </a>
          </div>
          <span class="deadline-source">${escapeHtml(item.source_name)}</span>
        </div>
      `;
    })
    .join("");
}

function renderArticles(articles, total) {
  $("feedCountLabel").textContent = `${total} tin`;
  const list = $("articlesList");
  if (!articles || articles.length === 0) {
    list.innerHTML = `
      <div class="card empty-box">
        Chưa có tin tức nào phù hợp với bộ lọc hiện tại.
      </div>
    `;
    return;
  }

  list.innerHTML = articles
    .map((art) => {
      const dm = formatDayMonth(art.published_at);
      const deadlineShort = formatShortDate(art.deadline_at);
      const savedClass = art.is_saved ? "saved" : "";
      const bookmarkFill = art.is_saved ? "currentColor" : "none";

      return `
        <article class="article-card">
          <div class="date-box">
            <span class="date-day">${escapeHtml(dm.day)}</span>
            <span class="date-month">${escapeHtml(dm.month)}</span>
          </div>
          <div class="article-body">
            <div class="article-top">
              <div class="article-meta">
                <span class="meta-source">${escapeHtml(art.source_name)}</span>
                <span class="meta-cat">${escapeHtml(art.category)}</span>
                ${deadlineShort ? `<span class="meta-deadline">Hạn ${escapeHtml(deadlineShort)}</span>` : ""}
              </div>
              <button class="bookmark-btn ${savedClass}" data-save-id="${art.id}" title="${art.is_saved ? "Bỏ lưu" : "Lưu tin"}">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="${bookmarkFill}" stroke="currentColor" stroke-width="2">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/>
                </svg>
              </button>
            </div>
            <a class="article-title" href="${safeHref(art.url)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(art.title)}
            </a>
            ${art.summary ? `<p class="article-summary">${escapeHtml(art.summary)}</p>` : ""}
            <div class="article-footer">
              ${
                deadlineShort
                  ? `<a class="action-chip" href="/api/articles/${art.id}/reminder.ics">
                       <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                       Nhắc hạn
                     </a>
                     <span class="muted-text">Hạn ${escapeHtml(deadlineShort)}</span>`
                  : ""
              }
              <a class="action-chip" href="${safeHref(art.url)}" target="_blank" rel="noopener noreferrer">
                Xem tại nguồn ↗
              </a>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderStats(stats) {
  if (!stats) return;
  $("statTotal").textContent = stats.total_articles;
  $("statToday").textContent = stats.today_articles;
  $("statSources").textContent = `${stats.active_sources}/${stats.total_sources}`;
  $("statSaved").textContent = stats.saved_articles;
  updateNotifBadge(stats.unread_notifications);
}

// ---------- Crawl Now ----------
async function triggerCrawlNow() {
  if (!state.user) {
    showToast("Vui lòng đăng nhập để chạy thu thập thủ công.");
    openAuthModal("login");
    return;
  }
  const btn = $("btnCrawlNow");
  const icon = $("crawlIcon");
  const badge = $("crawlResultBadge");
  btn.disabled = true;
  icon.classList.add("spin");
  badge.textContent = "Đang thu thập...";

  try {
    const res = await api("/api/crawl", { method: "POST" });
    if (res.busy) {
      badge.textContent = res.message;
    } else {
      badge.textContent = res.added > 0 ? `Đã thêm ${res.added} tin.` : "Không có tin mới.";
      showToast(res.added > 0 ? `Đã thu thập thêm ${res.added} tin mới!` : "Bảng tin đã là mới nhất.");
      await loadFeed();
      await loadNotifications();
    }
  } catch (err) {
    badge.textContent = "Lỗi thu thập";
    showToast(err.message, true);
  } finally {
    btn.disabled = false;
    icon.classList.remove("spin");
  }
}

// ---------- Sources Management ----------
async function loadSources() {
  try {
    const data = await api("/api/sources");
    state.sources = data.sources || [];
    renderSourceFilterDropdown();
    renderSourcesList();
  } catch (err) {
    showToast(`Không tải được danh sách nguồn: ${err.message}`, true);
  }
}

function renderSourceFilterDropdown() {
  const sel = $("filterSource");
  const current = state.filterSource;
  sel.innerHTML = `<option value="all">Tất cả nguồn</option>` +
    state.sources.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("");
  if (state.sources.some((s) => String(s.id) === String(current))) {
    sel.value = current;
  } else {
    sel.value = "all";
    state.filterSource = "all";
  }
}

function renderSourcesList() {
  const container = $("sourcesList");
  if (!state.sources.length) {
    container.innerHTML = `<div class="card empty-box">Chưa có nguồn nào. Bấm <b>+ Thêm nguồn mới</b> để bắt đầu.</div>`;
    return;
  }

  container.innerHTML = state.sources
    .map((s) => {
      const statusClass = s.last_error ? "err" : s.enabled ? "on" : "";
      const statusText = s.last_error ? "Lỗi" : s.enabled ? s.last_status || "Đang bật" : "Đang tắt";
      return `
        <div class="source-item">
          <div class="source-info">
            <div class="source-title-row">
              <span class="source-name">${escapeHtml(s.name)}</span>
              <span class="status-tag ${statusClass}">${escapeHtml(statusText)}</span>
              <span class="status-tag">${escapeHtml(s.source_type.toUpperCase())}</span>
              <span class="status-tag">${escapeHtml(s.default_category)}</span>
            </div>
            <div class="source-url">${escapeHtml(s.url)}</div>
            <div class="source-meta">
              Lần crawl gần nhất: ${s.last_crawled_at ? formatDateTimeVN(s.last_crawled_at) : "Chưa chạy"}
              ${s.last_error ? ` · <span style="color:var(--danger-text)">${escapeHtml(s.last_error)}</span>` : ""}
            </div>
          </div>
          <div class="source-actions">
            <button class="pill-btn soft-btn" data-test-src="${s.id}">Test crawl</button>
            <button class="pill-btn outline-btn" data-edit-src="${s.id}">Sửa</button>
            <button class="link-btn danger" data-del-src="${s.id}">Xóa</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function openSourceForm(source = null) {
  if (!state.user) {
    showToast("Vui lòng đăng nhập để quản lý nguồn crawl.");
    openAuthModal("login");
    return;
  }
  $("sourceFormCard").classList.remove("hidden");
  $("sourceFormTitle").textContent = source ? "Chỉnh sửa nguồn web" : "Thêm nguồn web mới";
  $("srcId").value = source ? source.id : "";
  $("srcName").value = source ? source.name : "";
  $("srcUrl").value = source ? source.url : "";
  $("srcType").value = source ? source.source_type : "auto";
  $("srcCategory").value = source ? source.default_category : "Thông báo";
  $("srcItemSel").value = source ? source.item_selector || "" : "";
  $("srcTitleSel").value = source ? source.title_selector || "" : "";
  $("srcLinkSel").value = source ? source.link_selector || "" : "";
  $("srcSummarySel").value = source ? source.summary_selector || "" : "";
  $("srcDateSel").value = source ? source.date_selector || "" : "";
  $("srcEnabled").checked = source ? Boolean(source.enabled) : true;
  $("srcName").focus();
}

function closeSourceForm() {
  $("sourceFormCard").classList.add("hidden");
  $("sourceForm").reset();
}

async function handleSourceSubmit(e) {
  e.preventDefault();
  const id = $("srcId").value;
  const payload = {
    name: $("srcName").value.trim(),
    url: $("srcUrl").value.trim(),
    source_type: $("srcType").value,
    default_category: $("srcCategory").value.trim() || "Thông báo",
    item_selector: $("srcItemSel").value.trim(),
    title_selector: $("srcTitleSel").value.trim(),
    link_selector: $("srcLinkSel").value.trim(),
    summary_selector: $("srcSummarySel").value.trim(),
    date_selector: $("srcDateSel").value.trim(),
    enabled: $("srcEnabled").checked,
  };

  try {
    if (id) {
      await api(`/api/sources/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      showToast("Đã cập nhật nguồn web.");
    } else {
      await api("/api/sources", { method: "POST", body: JSON.stringify(payload) });
      showToast("Đã thêm nguồn web mới!");
    }
    closeSourceForm();
    await loadSources();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function testSourceCrawl(sourceId) {
  if (!state.user) {
    openAuthModal("login");
    return;
  }
  const modal = $("testModal");
  const body = $("testModalBody");
  modal.classList.remove("hidden");
  body.innerHTML = `<div class="loading-box">Đang kiểm tra kết nối và phân tích dữ liệu...</div>`;

  try {
    const res = await api(`/api/sources/${sourceId}/test`, { method: "POST" });
    if (!res.preview || !res.preview.length) {
      body.innerHTML = `<div class="empty-mini">Kết nối thành công nhưng không trích xuất được bài viết nào. Hãy thử bổ sung <b>CSS Selector</b> trong phần Sửa nguồn.</div>`;
      return;
    }
    body.innerHTML = `
      <p class="muted-text">Tìm thấy <b>${res.count}</b> bài viết. Xem trước ${res.preview.length} tin đầu tiên:</p>
      ${res.preview
        .map(
          (p) => `
        <div class="preview-item">
          <div style="font-size:12px;color:var(--primary);font-weight:600;">
            ${escapeHtml(p.category)} ${p.deadline_at ? `· Hạn ${escapeHtml(p.deadline_at)}` : ""}
          </div>
          <a href="${safeHref(p.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:700;font-size:14px;">${escapeHtml(p.title)}</a>
          <div class="muted-text" style="margin-top:3px;">${escapeHtml(p.summary)}</div>
        </div>
      `
        )
        .join("")}
    `;
  } catch (err) {
    body.innerHTML = `<div style="color:var(--danger-text);font-size:13.5px;">Lỗi kiểm tra crawl: ${escapeHtml(err.message)}</div>`;
  }
}

// ---------- Notifications & Per-User Preferences ----------
function updateNotifBadge(unread) {
  const badge = $("notifBadge");
  if (unread > 0) {
    badge.textContent = unread > 99 ? "99+" : String(unread);
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

async function loadNotifications() {
  if (!state.user) {
    updateNotifBadge(0);
    $("notifList").innerHTML = `<div class="empty-mini">Đăng nhập để xem hộp thư thông báo cá nhân.</div>`;
    return;
  }
  try {
    const data = await api("/api/notifications");
    updateNotifBadge(data.unread || 0);
    const list = $("notifList");
    if (!data.notifications || !data.notifications.length) {
      list.innerHTML = `<div class="empty-mini">Chưa có thông báo nào.</div>`;
      return;
    }
    list.innerHTML = data.notifications
      .map(
        (n) => `
      <a class="notif-item ${n.is_read ? "" : "unread"}" href="${safeHref(n.url)}" target="_blank" rel="noopener noreferrer">
        <div class="notif-item-title">${escapeHtml(n.title)}</div>
        <div class="notif-item-meta">${escapeHtml(n.source_name)} · ${formatDateTimeVN(n.created_at)}</div>
      </a>
    `
      )
      .join("");
  } catch (_) {}
}

function updateBrowserPermissionUI() {
  const statusEl = $("browserPermStatus");
  const quickBtn = $("btnQuickBrowserPerm");
  if (!("Notification" in window)) {
    if (statusEl) statusEl.textContent = "Trình duyệt hiện tại không hỗ trợ Notification API.";
    quickBtn.textContent = "Không hỗ trợ";
    return;
  }
  const perm = Notification.permission;
  if (perm === "granted") {
    if (statusEl) statusEl.textContent = "Trạng thái: Đã cấp quyền thông báo trình duyệt.";
    quickBtn.textContent = "Đã bật";
    quickBtn.className = "status-tag on";
  } else if (perm === "denied") {
    if (statusEl) statusEl.textContent = "Trạng thái: Đã bị chặn. Hãy mở lại trong cài đặt trình duyệt.";
    quickBtn.textContent = "Bị chặn";
    quickBtn.className = "status-tag err";
  } else {
    if (statusEl) statusEl.textContent = "Trạng thái: Chưa cấp quyền. Bấm nút trên để bật.";
    quickBtn.textContent = "Bật ngay";
    quickBtn.className = "mini-pill";
  }
}

async function requestBrowserPermission() {
  if (!("Notification" in window)) {
    showToast("Trình duyệt không hỗ trợ thông báo.", true);
    return;
  }
  const res = await Notification.requestPermission();
  updateBrowserPermissionUI();
  if (res === "granted") {
    showToast("Đã bật thông báo trình duyệt thành công!");
    sendLocalBrowserNotification("NewsHub", "Bạn sẽ nhận được thông báo ngay khi có tin tức mới.", "/");
  } else {
    showToast("Bạn chưa cấp quyền thông báo trình duyệt.", true);
  }
}

function sendLocalBrowserNotification(title, body, url = "/") {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if (navigator.serviceWorker && navigator.serviceWorker.controller) {
    navigator.serviceWorker.ready.then((reg) => {
      reg.showNotification(title, {
        body,
        icon: "/static/icons/icon.svg",
        data: { url },
      });
    });
  } else {
    const n = new Notification(title, { body, icon: "/static/icons/icon.svg" });
    n.onclick = () => {
      window.focus();
      if (url && url !== "/") window.open(url, "_blank");
    };
  }
}

async function loadSettings() {
  updateBrowserPermissionUI();
  renderAuthUI();
  if (!state.user) {
    $("sideEmailStatus").textContent = "Cần đăng nhập";
    $("sideEmailStatus").className = "status-tag";
    $("sideNtfyStatus").textContent = "Cần đăng nhập";
    $("sideNtfyStatus").className = "status-tag";
    return;
  }
  try {
    const [{ preferences: p }, sys] = await Promise.all([
      api("/api/user/preferences"),
      api("/api/settings"),
    ]);
    $("setNotifyBrowser").checked = Boolean(p.notify_browser);
    $("setNotifyEmail").checked = Boolean(p.notify_email);
    $("setEmailProvider").value = p.email_provider || "outlook";
    $("setRecipientEmail").value = p.recipient_email || state.user.email;
    $("setUseCustomSmtp").checked = Boolean(p.use_custom_smtp);
    $("setSmtpHost").value = p.smtp_host || "smtp.office365.com";
    $("setSmtpPort").value = p.smtp_port || 587;
    $("setSmtpUser").value = p.smtp_user || state.user.email;
    $("setSmtpPass").value = "";
    $("setSmtpPass").placeholder = p.has_smtp_password
      ? "•••••••• (Đã mã hóa & lưu — để trống nếu không đổi)"
      : "Nhập App Password Outlook / Gmail...";
    $("setNotifyNtfy").checked = Boolean(p.notify_ntfy);
    $("setNtfyTopic").value = p.ntfy_topic || "";
    $("setNtfyServer").value = p.ntfy_server || "https://ntfy.sh";
    $("setKeywords").value = p.notify_keywords || "";

    if (sys.crawl_interval_hours) {
      $("setCrawlInterval").value = String(sys.crawl_interval_hours);
    }

    $("sideEmailStatus").textContent = p.notify_email ? `${(p.email_provider || "Email").toUpperCase()}` : "Chưa bật";
    $("sideEmailStatus").className = `status-tag ${p.notify_email ? "on" : ""}`;
    $("sideNtfyStatus").textContent = p.notify_ntfy ? "Đang bật" : "Chưa bật";
    $("sideNtfyStatus").className = `status-tag ${p.notify_ntfy ? "on" : ""}`;
  } catch (err) {
    showToast(`Lỗi tải cài đặt: ${err.message}`, true);
  }
}

async function saveSettings() {
  if (!state.user) {
    openAuthModal("login");
    return;
  }
  const payload = {
    notify_browser: $("setNotifyBrowser").checked,
    notify_email: $("setNotifyEmail").checked,
    email_provider: $("setEmailProvider").value,
    recipient_email: $("setRecipientEmail").value.trim(),
    use_custom_smtp: $("setUseCustomSmtp").checked,
    smtp_host: $("setSmtpHost").value.trim(),
    smtp_port: Number($("setSmtpPort").value) || 587,
    smtp_user: $("setSmtpUser").value.trim(),
    smtp_password: $("setSmtpPass").value,
    notify_ntfy: $("setNotifyNtfy").checked,
    ntfy_topic: $("setNtfyTopic").value.trim(),
    ntfy_server: $("setNtfyServer").value.trim() || "https://ntfy.sh",
    notify_keywords: $("setKeywords").value.trim(),
  };

  try {
    await api("/api/user/preferences", { method: "POST", body: JSON.stringify(payload) });
    showToast("Đã lưu cài đặt thông báo cá nhân (mã hóa bảo mật)!");
    await loadSettings();
  } catch (err) {
    showToast(err.message, true);
  }
}

// ---------- Real-time SSE & PWA ----------
function reconnectSSE() {
  if (state.sse) {
    state.sse.close();
    state.sse = null;
  }
  const es = new EventSource("/api/events");
  state.sse = es;

  es.addEventListener("new_articles", (e) => {
    const data = JSON.parse(e.data || "{}");
    if (!data.count) return;
    const first = (data.articles && data.articles[0]) || {};
    const msg =
      data.count === 1
        ? `Tin mới: ${first.title}`
        : `Có ${data.count} tin mới từ ${first.source_name || "hệ thống"}`;
    showToast(msg);
    if (data.notify_browser) {
      sendLocalBrowserNotification(`NewsHub · ${data.count} tin mới`, first.title || msg, first.url || "/");
    }
    loadNotifications();
    loadFeed();
  });

  es.addEventListener("crawl_finished", () => {
    loadFeed();
  });
}

function initPWA() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    state.deferredPwaPrompt = e;
    $("btnInstallPwa").classList.remove("hidden");
  });
  $("btnInstallPwa").addEventListener("click", async () => {
    if (!state.deferredPwaPrompt) return;
    state.deferredPwaPrompt.prompt();
    await state.deferredPwaPrompt.userChoice;
    state.deferredPwaPrompt = null;
    $("btnInstallPwa").classList.add("hidden");
  });
}

// ---------- Event Listeners ----------
function bindEvents() {
  document.querySelectorAll("[data-tab]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      switchTab(el.dataset.tab);
    });
  });

  document.querySelectorAll("[data-goto-tab]").forEach((el) => {
    el.addEventListener("click", () => switchTab(el.dataset.gotoTab));
  });

  $("btnThemeToggle").addEventListener("click", toggleTheme);

  // Auth modal events
  $("btnOpenAuth").addEventListener("click", () => openAuthModal("login"));
  $("btnGateLogin").addEventListener("click", () => openAuthModal("login"));
  $("btnCloseAuthModal").addEventListener("click", closeAuthModal);
  $("authModal").querySelector(".modal-backdrop").addEventListener("click", closeAuthModal);
  $("tabLoginBtn").addEventListener("click", () => setAuthMode("login"));
  $("tabRegisterBtn").addEventListener("click", () => setAuthMode("register"));
  $("authForm").addEventListener("submit", handleAuthSubmit);
  $("btnLogout").addEventListener("click", handleLogout);

  // Notification dropdown
  $("btnNotifBell").addEventListener("click", (e) => {
    e.stopPropagation();
    $("notifDropdown").classList.toggle("hidden");
    loadNotifications();
  });
  document.addEventListener("click", (e) => {
    if (!$("notifDropdown").contains(e.target) && e.target !== $("btnNotifBell")) {
      $("notifDropdown").classList.add("hidden");
    }
  });
  $("btnMarkAllRead").addEventListener("click", async () => {
    if (!state.user) return;
    await api("/api/notifications/read", { method: "POST", body: "{}" });
    loadNotifications();
  });

  // Filters
  $("filterSource").addEventListener("change", (e) => {
    state.filterSource = e.target.value;
    loadFeed();
  });
  $("filterCategory").addEventListener("change", (e) => {
    state.filterCategory = e.target.value;
    loadFeed();
  });
  $("btnFilterSaved").addEventListener("click", () => {
    if (!state.user) {
      showToast("Đăng nhập để xem danh sách tin đã lưu của riêng bạn.");
      openAuthModal("login");
      return;
    }
    state.filterSaved = !state.filterSaved;
    $("btnFilterSaved").classList.toggle("active", state.filterSaved);
    $("btnFilterSaved").setAttribute("aria-pressed", String(state.filterSaved));
    loadFeed();
  });

  let searchTimer;
  $("filterSearch").addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.filterSearch = e.target.value.trim();
      loadFeed();
    }, 250);
  });

  $("btnCrawlNow").addEventListener("click", triggerCrawlNow);

  // Article bookmark delegation
  $("articlesList").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-save-id]");
    if (!btn) return;
    if (!state.user) {
      showToast("Vui lòng đăng nhập để lưu tin.");
      openAuthModal("login");
      return;
    }
    const id = btn.dataset.saveId;
    try {
      const res = await api(`/api/articles/${id}/save`, { method: "POST" });
      showToast(res.is_saved ? "Đã lưu tin vào mục Đã lưu." : "Đã bỏ lưu tin.");
      loadFeed();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Sources CRUD
  $("btnOpenAddSource").addEventListener("click", () => openSourceForm(null));
  $("btnCloseSourceForm").addEventListener("click", closeSourceForm);
  $("btnCancelSource").addEventListener("click", closeSourceForm);
  $("sourceForm").addEventListener("submit", handleSourceSubmit);

  $("sourcesList").addEventListener("click", async (e) => {
    const testBtn = e.target.closest("[data-test-src]");
    if (testBtn) return testSourceCrawl(testBtn.dataset.testSrc);

    const editBtn = e.target.closest("[data-edit-src]");
    if (editBtn) {
      const src = state.sources.find((s) => String(s.id) === editBtn.dataset.editSrc);
      if (src) openSourceForm(src);
      return;
    }

    const delBtn = e.target.closest("[data-del-src]");
    if (delBtn) {
      if (!state.user) return openAuthModal("login");
      if (!confirm("Bạn có chắc muốn xóa nguồn này và các bài viết thuộc nguồn này?")) return;
      try {
        await api(`/api/sources/${delBtn.dataset.delSrc}`, { method: "DELETE" });
        showToast("Đã xóa nguồn.");
        await loadSources();
        await loadFeed();
      } catch (err) {
        showToast(err.message, true);
      }
    }
  });

  $("btnCloseTestModal").addEventListener("click", () => $("testModal").classList.add("hidden"));
  $("testModal").querySelector(".modal-backdrop").addEventListener("click", () => {
    $("testModal").classList.add("hidden");
  });

  // Email Provider Preset Auto-fill (Outlook / Gmail)
  $("setEmailProvider").addEventListener("change", (e) => {
    const preset = SMTP_PRESETS[e.target.value];
    if (preset) {
      $("setSmtpHost").value = preset.host;
      $("setSmtpPort").value = preset.port;
    }
  });

  // Settings
  $("btnSaveSettings").addEventListener("click", saveSettings);
  $("btnReqBrowserPerm").addEventListener("click", requestBrowserPermission);
  $("btnQuickBrowserPerm").addEventListener("click", requestBrowserPermission);
  $("btnTestBrowserNotif").addEventListener("click", () => {
    if (Notification.permission !== "granted") {
      requestBrowserPermission();
    } else {
      sendLocalBrowserNotification("NewsHub · Thông báo thử", "Thông báo trình duyệt đang hoạt động tốt!", "/");
    }
  });

  $("btnTestEmail").addEventListener("click", async () => {
    await saveSettings();
    $("emailTestResult").textContent = "Đang gửi email thử...";
    try {
      const res = await api("/api/user/test-email", { method: "POST" });
      $("emailTestResult").textContent = res.message;
      showToast(res.message);
    } catch (err) {
      $("emailTestResult").textContent = err.message;
      showToast(err.message, true);
    }
  });

  $("btnTestNtfy").addEventListener("click", async () => {
    await saveSettings();
    $("ntfyTestResult").textContent = "Đang gửi thử về điện thoại...";
    try {
      const res = await api("/api/user/test-ntfy", { method: "POST" });
      $("ntfyTestResult").textContent = res.message;
      showToast(res.message);
    } catch (err) {
      $("ntfyTestResult").textContent = err.message;
      showToast(err.message, true);
    }
  });

  $("btnSaveSystemInterval").addEventListener("click", async () => {
    try {
      await api("/api/settings", {
        method: "POST",
        body: JSON.stringify({ crawl_interval_hours: $("setCrawlInterval").value }),
      });
      showToast("Đã cập nhật chu kỳ tự động thu thập!");
      await loadFeed();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $("changePasswordForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await api("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          current_password: $("cpCurrent").value,
          new_password: $("cpNew").value,
        }),
      });
      if (res.csrf_token) state.csrfToken = res.csrf_token;
      $("changePasswordForm").reset();
      showToast("Đã đổi mật khẩu thành công & thu hồi các phiên cũ!");
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

// ---------- Boot ----------
document.addEventListener("DOMContentLoaded", async () => {
  initTheme();
  initPWA();
  bindEvents();
  await loadAuthMe();
  await loadSources();
  await loadSettings();
  await loadFeed();
  await loadNotifications();
  reconnectSSE();
});
