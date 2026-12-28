/* Static GitHub Pages Frontend for NewsHub (24/7 Serverless Edition) */
const $ = (id) => document.getElementById(id);

const appState = {
  articles: [],
  sources: [],
  feedMeta: {},
  savedUrls: new Set(JSON.parse(localStorage.getItem("nh_saved_urls") || "[]")),
  seenUrls: new Set(JSON.parse(localStorage.getItem("nh_seen_urls") || "[]")),
  filterChannel: "all",
  filterSource: "all",
  filterCategory: "all",
  filterSaved: false,
  filterSearch: "",
  viewMode: localStorage.getItem("nh_view_mode") || "grid",
  studyData: null,
  studyProfile: JSON.parse(localStorage.getItem("nh_study_profile") || "null"),
  studyCourses: JSON.parse(localStorage.getItem("nh_study_courses") || "[]"),
  drlHistory: JSON.parse(localStorage.getItem("nh_drl_history") || "[]"),
  customSources: JSON.parse(localStorage.getItem("nh_custom_sources") || "[]"),
  selectedFaculty: localStorage.getItem("nh_selected_faculty") || "none",
  enabledFacultySourceIds: new Set(JSON.parse(localStorage.getItem("nh_faculty_source_ids") || "[]")),
  drlValues: { c1: 16, c2: 25, c3: 15, c4: 20, c5: 5 },
  selectedSemFilter: "current",
};

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHref(u) {
  const s = String(u || "").trim();
  return /^https?:\/\//i.test(s) ? escapeHtml(s) : "#";
}

function isFacebookArticle(a) {
  return String(a.source_name || "").toLowerCase().includes("facebook") || String(a.url || "").toLowerCase().includes("facebook.com");
}

function showToast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  $("toastContainer").appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function showPopup({ title, body = "", url = "#", sourceName = "NewsHub", channelTag = "Khoa / Trường", urgent = false }) {
  const stack = $("popupStack");
  const card = document.createElement("div");
  card.className = `notif-popup ${urgent ? "urgent" : ""}`;
  card.innerHTML = `
    <div class="notif-popup-head">
      <div class="notif-popup-badges">
        <span class="popup-channel-tag">${escapeHtml(channelTag)}</span>
        <span class="popup-source-tag">${escapeHtml(sourceName)}</span>
      </div>
      <button class="popup-close-btn">✕</button>
    </div>
    <a class="notif-popup-title" href="${safeHref(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(title)}</a>
    ${body ? `<p class="notif-popup-body">${escapeHtml(body)}</p>` : ""}
    <div class="notif-popup-actions">
      <a class="action-chip primary-chip" href="${safeHref(url)}" target="_blank" rel="noopener noreferrer">Xem ngay ↗</a>
      <span class="muted-text" style="font-size:11.5px;">Vừa xong</span>
    </div>
  `;
  card.querySelector(".popup-close-btn").addEventListener("click", () => card.remove());
  stack.prepend(card);
  while (stack.children.length > 4) stack.lastElementChild.remove();
  setTimeout(() => card.remove(), 11000);
}

function formatDateBanner(str) {
  if (!str) return { dateText: "Chưa rõ ngày", relText: "" };
  const d = new Date(str.replace(" ", "T"));
  if (isNaN(d.getTime())) return { dateText: str, relText: "" };
  const pad = (n) => String(n).padStart(2, "0");
  const dateText = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((today - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
  let relText = diff === 0 ? "Hôm nay" : diff === 1 ? "Hôm qua" : (diff > 1 && diff <= 14 ? `${diff} ngày trước` : "");
  return { dateText, relText };
}

function formatFullDateVN(ymd) {
  if (!ymd) return "";
  const p = ymd.split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : ymd;
}

function getDeadlineCountdown(ymd) {
  if (!ymd) return { text: "", urgent: false, expired: false, diff: 999 };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((new Date(`${ymd}T00:00:00`) - today) / 86400000);
  if (diff < 0) return { text: "Đã hết hạn", urgent: false, expired: true, diff };
  if (diff === 0) return { text: "Hạn hôm nay", urgent: true, expired: false, diff };
  if (diff === 1) return { text: "Hạn ngày mai", urgent: true, expired: false, diff };
  return { text: `Còn ${diff} ngày`, urgent: diff <= 3, expired: false, diff };
}

function isRegistration(a) {
  const t = `${a.title || ""} ${a.summary || ""}`.toLowerCase();
  return ["đăng ký", "mở đơn", "đóng đơn", "nộp hồ sơ", "ứng tuyển", "tuyển dụng", "học bổng", "khảo sát", "gia hạn"].some((k) => t.includes(k));
}

function downloadIcs(art) {
  const dt = (art.deadline_at || "").replace(/-/g, "");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT",
    `DTSTART;VALUE=DATE:${dt}`, `DTEND;VALUE=DATE:${dt}`,
    `SUMMARY:[Hạn chót] ${art.title}`, `DESCRIPTION:${art.source_name} - ${art.url}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `nhac-han-${art.id}.ics`;
  a.click();
}

// ---------- Feed ----------
async function loadFeed(isPoll = false) {
  try {
    // When running inside Capacitor Android APK, fetch live 2h feed from GitHub Pages with offline local fallback
    let resp;
    if (window.Capacitor) {
      try {
        resp = await fetch(`https://vglewcc.github.io/news_update/data/feed.json?t=${Date.now()}`);
        if (!resp.ok) throw new Error("remote failed");
      } catch (_) {
        resp = await fetch(`./data/feed.json?t=${Date.now()}`);
      }
    } else {
      resp = await fetch(`./data/feed.json?t=${Date.now()}`);
    }
    const data = await resp.json();
    const prevSeen = appState.seenUrls;
    const hadPrev = prevSeen.size > 0;
    appState.articles = data.articles || [];
    appState.sources = data.sources || [];
    appState.feedMeta = data;

    // Detect brand new articles during live polling
    const fresh = appState.articles.filter((a) => !prevSeen.has(a.url));
    appState.articles.forEach((a) => prevSeen.add(a.url));
    localStorage.setItem("nh_seen_urls", JSON.stringify([...prevSeen].slice(-250)));

    if (isPoll && hadPrev && fresh.length > 0) {
      const first = fresh[0];
      const tag = isFacebookArticle(first) ? "Facebook" : "Khoa / Trường";
      showPopup({ title: first.title, body: first.summary, url: first.url, sourceName: first.source_name, channelTag: tag });
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(`[${tag}] ${first.source_name}`, { body: first.title, icon: "./static/icons/icon.svg" });
      }
    }

    $("crawlStatusText").textContent = `Tự động thu thập mỗi ${data.interval_hours || 2} giờ · Gần nhất: ${data.generated_at || ""}`;
    const visibleSrcs = appState.sources.filter(
      (s) => DEFAULT_SCHOOL_SOURCE_IDS.has(Number(s.id)) || appState.enabledFacultySourceIds.has(Number(s.id))
    );
    $("statTotal").textContent = getVisibleArticlesByFaculty(appState.articles).length;
    $("statSources").textContent = visibleSrcs.length;
    $("statSaved").textContent = appState.savedUrls.size;

    const srcSel = $("filterSource");
    const curSrc = srcSel.value;
    srcSel.innerHTML = `<option value="all">Tất cả nguồn</option>` +
      visibleSrcs.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("");
    if (visibleSrcs.some((s) => String(s.id) === String(curSrc))) srcSel.value = curSrc;
    else { srcSel.value = "all"; appState.filterSource = "all"; }

    const visibleArticles = getVisibleArticlesByFaculty(appState.articles);
    const cats = [...new Set(visibleArticles.map((a) => a.category).filter(Boolean))].sort();
    const catSel = $("filterCategory");
    const curCat = catSel.value;
    catSel.innerHTML = `<option value="all">Tất cả loại</option>` + cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    if (cats.includes(curCat)) catSel.value = curCat;

    renderFeed();
    renderSourcesTab();
  } catch (err) {
    $("articlesList").innerHTML = `<div class="card empty-box">Không tải được dữ liệu bảng tin: ${escapeHtml(err.message)}</div>`;
  }
}

const DEFAULT_SCHOOL_SOURCE_IDS = new Set([1, 3, 5, 8, 9]); // HCMUS chung, CTSV web, FB CTSV (OSA), Phòng Khảo thí web, FB Phòng Khảo thí

const FACULTY_CHANNELS_CATALOG = {
  fit: {
    name: "Khoa Công nghệ thông tin (FIT)",
    channels: [
      { sourceId: 2, name: "Website Khoa CNTT (FIT - HCMUS)", url: "https://www.fit.hcmus.edu.vn/", type: "HTML", live: true },
      { sourceId: 4, name: "Facebook - Khoa FIT (Kênh hoạt động)", url: "https://www.facebook.com/fit.hcmus.hoatdong", type: "Facebook RSS", live: true },
      { sourceId: 6, name: "Facebook - Đoàn Khoa LCH CNTT", url: "https://www.facebook.com/DoanKhoaLienChiHoi.CNTT.KHTN", type: "Facebook RSS", live: true },
    ],
  },
  mst: {
    name: "Khoa Khoa học & Công nghệ Vật liệu (MST)",
    channels: [
      { sourceId: 7, name: "Website Khoa KH&CN Vật liệu (MST - HCMUS)", url: "https://mst.hcmus.edu.vn/", type: "HTML", live: true },
      { sourceId: null, name: "Facebook - Khoa KH&CN Vật liệu (MST Faculty)", url: "https://www.facebook.com/MSTFaculty/", type: "Facebook", live: false },
    ],
  },
  math: {
    name: "Khoa Toán - Tin học",
    channels: [
      { sourceId: null, name: "Website Khoa Toán - Tin học (www.math.hcmus.edu.vn)", url: "https://www.math.hcmus.edu.vn/", type: "HTML", live: false },
      { sourceId: null, name: "Facebook - Khoa Toán - Tin học", url: "https://www.facebook.com/khoatoantinhoc", type: "Facebook", live: false },
    ],
  },
  phys: {
    name: "Khoa Vật lý - Vật lý Kỹ thuật",
    channels: [
      { sourceId: null, name: "Website Khoa Vật lý - VLKT (phys.hcmus.edu.vn/vi)", url: "https://phys.hcmus.edu.vn/vi", type: "HTML", live: false },
      { sourceId: null, name: "Facebook - Khoa Vật lý - VLKT", url: "https://www.facebook.com/Khoavatly.HCMUS", type: "Facebook", live: false },
    ],
  },
  chem: {
    name: "Khoa Hóa học",
    channels: [
      { sourceId: null, name: "Website Khoa Hóa học (chemistry.hcmus.edu.vn)", url: "https://chemistry.hcmus.edu.vn/wp-json/wp/v2/posts?per_page=15", type: "WP-JSON", live: false },
    ],
  },
  bio: {
    name: "Khoa Sinh học - Công nghệ Sinh học",
    channels: [
      { sourceId: null, name: "Website Khoa Sinh học - CNSH (fbb.hcmus.edu.vn)", url: "https://fbb.hcmus.edu.vn/wp-json/wp/v2/posts?per_page=15", type: "WP-JSON", live: false },
      { sourceId: null, name: "Facebook - Khoa Sinh học - CNSH", url: "https://www.facebook.com/khoashcnsh", type: "Facebook", live: false },
    ],
  },
  fetel: {
    name: "Khoa Điện tử - Viễn thông",
    channels: [
      { sourceId: null, name: "Website Khoa Điện tử - Viễn thông (fetel.hcmus.edu.vn)", url: "https://fetel.hcmus.edu.vn/wp-json/wp/v2/posts?per_page=15", type: "WP-JSON", live: false },
      { sourceId: null, name: "Facebook - Trợ lý Sinh viên Khoa ĐTVT", url: "https://www.facebook.com/trolysinhvienfetelhcmus", type: "Facebook", live: false },
    ],
  },
  geo: {
    name: "Khoa Địa chất",
    channels: [
      { sourceId: null, name: "Website Khoa Địa chất (geology.hcmus.edu.vn)", url: "https://geology.hcmus.edu.vn/wp-json/wp/v2/posts?per_page=15", type: "WP-JSON", live: false },
      { sourceId: null, name: "Facebook - Khoa Địa chất HCMUS", url: "https://www.facebook.com/khoadiachatKHTNHCM", type: "Facebook", live: false },
    ],
  },
  env: {
    name: "Khoa Môi trường",
    channels: [
      { sourceId: null, name: "Website Khoa Môi trường (environment.hcmus.edu.vn)", url: "https://environment.hcmus.edu.vn/", type: "HTML", live: false },
      { sourceId: null, name: "Facebook - Khoa Môi trường HCMUS", url: "https://www.facebook.com/khoamoitruongKHTN/", type: "Facebook", live: false },
    ],
  },
  fis: {
    name: "Khoa Khoa học Liên ngành (FIS)",
    channels: [
      { sourceId: null, name: "Website Khoa Khoa học Liên ngành (fis.hcmus.edu.vn)", url: "https://fis.hcmus.edu.vn/", type: "HTML", live: false },
    ],
  },
};

function getVisibleArticlesByFaculty(list) {
  return list.filter(
    (a) =>
      DEFAULT_SCHOOL_SOURCE_IDS.has(Number(a.source_id)) ||
      appState.enabledFacultySourceIds.has(Number(a.source_id))
  );
}

function getChannelFiltered(list) {
  const scoped = getVisibleArticlesByFaculty(list);
  if (appState.filterChannel === "facebook") return scoped.filter(isFacebookArticle);
  if (appState.filterChannel === "web") return scoped.filter((a) => !isFacebookArticle(a));
  if (appState.filterChannel === "mail") return [];
  return scoped;
}

function renderFeed() {
  $("mailBanner").classList.toggle("hidden", appState.filterChannel !== "mail");
  const base = getChannelFiltered(appState.articles);

  // Deadlines (next 14 days, scoped to active channel)
  const deadlines = base
    .filter((a) => {
      if (!a.deadline_at) return false;
      const cd = getDeadlineCountdown(a.deadline_at);
      return !cd.expired && cd.diff <= 14;
    })
    .sort((a, b) => a.deadline_at.localeCompare(b.deadline_at))
    .slice(0, 12);

  const chLabels = { all: "Tất cả", web: "Khoa / Trường", facebook: "Facebook", mail: "Mail" };
  $("deadlinesSub").textContent = `Trong 14 ngày tới · ${chLabels[appState.filterChannel]}`;
  $("deadlinesCard").classList.toggle("hidden", deadlines.length === 0);
  if (deadlines.length && !sessionStorage.getItem("nh_pages_dl_popup")) {
    const urg = deadlines.find((d) => {
      const c = getDeadlineCountdown(d.deadline_at);
      return c.text === "Hạn hôm nay" || c.text === "Hạn ngày mai";
    });
    if (urg) {
      sessionStorage.setItem("nh_pages_dl_popup", "1");
      const c = getDeadlineCountdown(urg.deadline_at);
      showPopup({
        title: `${c.text}: ${urg.title}`,
        body: `Hạn chót ${formatFullDateVN(urg.deadline_at)} · Đừng bỏ lỡ thông báo đăng ký này.`,
        url: urg.url,
        sourceName: urg.source_name,
        channelTag: "Sắp hết hạn",
        urgent: true,
      });
    }
  }
  $("deadlinesList").innerHTML = deadlines
    .map((d) => {
      const cd = getDeadlineCountdown(d.deadline_at);
      return `<div class="deadline-row">
        <div class="deadline-left">
          <span class="deadline-badge ${cd.urgent ? "" : "soon"}">${escapeHtml(cd.text)}</span>
          <a class="deadline-title" href="${safeHref(d.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(d.title)}</a>
        </div>
        <span class="deadline-source">${escapeHtml(d.source_name)}</span>
      </div>`;
    })
    .join("");

  // Filter articles
  let filtered = base;
  if (appState.filterSource !== "all") filtered = filtered.filter((a) => String(a.source_id) === String(appState.filterSource));
  if (appState.filterCategory !== "all") filtered = filtered.filter((a) => a.category === appState.filterCategory);
  if (appState.filterSaved) filtered = filtered.filter((a) => appState.savedUrls.has(a.url));
  if (appState.filterSearch) {
    const q = appState.filterSearch.toLowerCase();
    filtered = filtered.filter((a) => `${a.title} ${a.summary} ${a.source_name}`.toLowerCase().includes(q));
  }

  $("feedCountLabel").textContent = `${filtered.length} tin`;
  const box = $("articlesList");
  if (!filtered.length) {
    box.innerHTML = `<div class="card empty-box" style="grid-column:1/-1;">${
      appState.filterChannel === "mail"
        ? "Bật thông báo Mail (Outlook / Gmail) trong tab <b>Thông báo 24/7</b> qua GitHub Secrets để nhận bản tin tự động về hộp thư."
        : "Không có tin nào khớp bộ lọc hiện tại."
    }</div>`;
    return;
  }

  box.innerHTML = filtered
    .map((art) => {
      const db = formatDateBanner(art.published_at);
      const dl = formatFullDateVN(art.deadline_at);
      const cd = getDeadlineCountdown(art.deadline_at);
      const saved = appState.savedUrls.has(art.url);
      let dlHtml = "";
      if (dl) {
        const cls = cd.expired ? "expired" : cd.urgent ? "urgent" : "";
        dlHtml = `<div class="deadline-strip ${cls}">
          <div class="deadline-strip-left"><span>Hạn thông báo: <b>${escapeHtml(dl)}</b></span><span class="deadline-strip-pill">${escapeHtml(cd.text)}</span></div>
          ${!cd.expired ? `<button class="link-btn" style="padding:0;font-size:12px;" data-ics-id="${art.id}">+ Nhắc lịch</button>` : ""}
        </div>`;
      } else if (isRegistration(art)) {
        dlHtml = `<div class="deadline-strip info"><div class="deadline-strip-left"><span>Hoạt động đăng ký · Xem thời hạn chi tiết trong bài viết</span></div></div>`;
      }
      return `<article class="article-card"><div class="article-body">
        <div class="article-card-head">
          <span class="article-date-banner">Ngày đăng: ${escapeHtml(db.dateText)}${db.relText ? ` <span class="date-rel">· ${escapeHtml(db.relText)}</span>` : ""}</span>
          <button class="bookmark-btn ${saved ? "saved" : ""}" data-save-url="${escapeHtml(art.url)}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="${saved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg>
          </button>
        </div>
        <div class="article-meta" style="margin:8px 0 6px;">
          <span class="meta-source">${escapeHtml(art.source_name)}</span>
          <span class="meta-cat">${escapeHtml(art.category)}</span>
        </div>
        <a class="article-title" href="${safeHref(art.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(art.title)}</a>
        ${art.summary ? `<p class="article-summary">${escapeHtml(art.summary)}</p>` : ""}
        ${dlHtml}
        <div class="article-footer">
          <a class="action-chip primary-chip" href="${safeHref(art.url)}" target="_blank" rel="noopener noreferrer">Xem chi tiết ↗</a>
          <span class="muted-text" style="font-size:12px;">${escapeHtml(art.source_name)}</span>
        </div>
      </div></article>`;
    })
    .join("");
}

function renderSourcesTab() {
  const defBox = $("defaultSourcesList");
  if (defBox) {
    const visible = appState.sources.filter(
      (s) => DEFAULT_SCHOOL_SOURCE_IDS.has(Number(s.id)) || appState.enabledFacultySourceIds.has(Number(s.id))
    );
    defBox.innerHTML = visible
      .map((s) => {
        const isSchool = DEFAULT_SCHOOL_SOURCE_IDS.has(Number(s.id));
        const urlHtml = s.url
          ? `<div class="source-url"><a href="${safeHref(s.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);text-decoration:none;">${escapeHtml(s.url)}</a></div>`
          : "";
        return `<div class="source-item"><div class="source-info"><div class="source-title-row"><span class="source-name">${escapeHtml(s.name)}</span><span class="status-tag ${isSchool ? "on" : ""}">${isSchool ? "Mặc định toàn trường" : "Kênh của Khoa"}</span><span class="status-tag on">${escapeHtml(s.status || "Đang bật")}</span></div>${urlHtml}</div></div>`;
      })
      .join("");
  }
  const cusBox = $("customSourcesList");
  if (!cusBox) return;
  if (!appState.customSources.length) {
    cusBox.innerHTML = `<div class="empty-mini">Chưa có nguồn cá nhân nào. Hãy chọn khoa của bạn ở trên để thêm!</div>`;
    return;
  }
  cusBox.innerHTML = appState.customSources
    .map((s, idx) => `<div class="source-item"><div class="source-info"><div class="source-title-row"><span class="source-name">${escapeHtml(s.name)}</span><span class="status-tag">${escapeHtml((s.type || "json").toUpperCase())}</span></div><div class="source-url">${escapeHtml(s.url)}</div></div><button class="link-btn danger" data-del-cs="${idx}">Xóa</button></div>`)
    .join("");
}

// ---------- Study Workspace (K2026 CTĐT, GPA, ĐRL - localStorage persisted) ----------
async function initStudy() {
  if (!appState.studyData) {
    const resp = await fetch("./data/study.json");
    appState.studyData = await resp.json();
  }
  const curricula = Object.values(appState.studyData.curricula);
  const sel = $("studyProgram");
  // Group 26 K2026 curricula cleanly by Faculty
  const byFaculty = new Map();
  curricula.forEach((c) => {
    const fName = c.faculty || "Khoa Công nghệ thông tin - HCMUS";
    if (!byFaculty.has(fName)) byFaculty.set(fName, []);
    byFaculty.get(fName).push(c);
  });
  sel.innerHTML = [...byFaculty.entries()]
    .map(
      ([fName, list]) =>
        `<optgroup label="${escapeHtml(fName)}">` +
        list.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${c.total_credits} TC)</option>`).join("") +
        `</optgroup>`
    )
    .join("");

  const elecSel = $("electiveQuickPick");
  if (elecSel && appState.studyData.electives) {
    elecSel.innerHTML = `<option value="">-- Chọn nhanh 1 môn tự chọn Phụ lục 1 --</option>` +
      appState.studyData.electives.map((e, i) => `<option value="${i}">${escapeHtml(e.code)} · ${escapeHtml(e.name)} (${e.credits} TC)</option>`).join("");
  }

  if (appState.studyProfile) {
    sel.value = appState.studyProfile.programId || "fit-ttnt-2026";
    $("studyClassCode").value = appState.studyProfile.classCode || "";
    $("studyCurrentSem").value = String(appState.studyProfile.currentSemester || 1);
    $("studyTargetGpa").value = String(appState.studyProfile.targetGpa || 8.0);
  }
  if (!appState.studyCourses.length) loadProgramTemplate(sel.value, false);
  renderStudy();
  renderDrl();
}

function loadProgramTemplate(programId, save = true) {
  const prog = appState.studyData.curricula[programId] || Object.values(appState.studyData.curricula)[0];
  const flat = [];
  Object.entries(prog.semesters).forEach(([sem, list]) => {
    list.forEach((c, idx) => flat.push({ id: `${programId}-${sem}-${idx}`, semester: Number(sem), code: c.code, name: c.name, credits: c.credits, score: null }));
  });
  appState.studyCourses = flat;
  if (save) localStorage.setItem("nh_study_courses", JSON.stringify(flat));
}

function detectSemesterFromClass(classCode) {
  const now = new Date();
  const m = String(classCode || "").match(/(?:20)?(2[0-9]|1[8-9])/);
  const yearIn = m ? (Number(m[1]) < 100 ? 2000 + Number(m[1]) : Number(m[1])) : now.getFullYear();
  const month = now.getMonth() + 1;
  let acadStart = month >= 9 ? now.getFullYear() : now.getFullYear() - 1;
  let termInYear = (month >= 9 || month <= 1) ? 1 : 2;
  const studyYear = Math.max(1, Math.min(4, acadStart - yearIn + 1));
  const semNum = Math.max(1, Math.min(8, (studyYear - 1) * 2 + termInYear));
  return { yearIn, semNum, label: `HK${termInYear} (${acadStart}-${acadStart + 1})` };
}

function academicRank(g10) {
  if (g10 >= 9.0) return "Xuất sắc";
  if (g10 >= 8.0) return "Giỏi";
  if (g10 >= 7.0) return "Khá";
  if (g10 >= 6.0) return "Trung bình khá";
  if (g10 >= 5.0) return "Trung bình";
  return "Cảnh báo học vụ";
}

function score10To4(s) {
  if (s === null || s === "" || isNaN(Number(s))) return { g4: null, letter: "--", passed: null };
  const v = Number(s);
  if (v >= 9.0) return { g4: 4.0, letter: "A+", passed: true };
  if (v >= 8.0) return { g4: 3.7, letter: "A", passed: true };
  if (v >= 7.0) return { g4: 3.5, letter: "B+", passed: true };
  if (v >= 6.5) return { g4: 3.0, letter: "B", passed: true };
  if (v >= 5.5) return { g4: 2.5, letter: "C+", passed: true };
  if (v >= 5.0) return { g4: 2.0, letter: "C", passed: true };
  if (v >= 4.0) return { g4: 1.5, letter: "D+", passed: false };
  if (v >= 3.0) return { g4: 1.0, letter: "D", passed: false };
  return { g4: 0.0, letter: "F", passed: false };
}

function detectProgramFromClass(classCode) {
  if (!appState.studyData || !appState.studyData.curricula || !classCode) return null;
  const norm = String(classCode).toUpperCase().replace(/[^A-Z0-9_]/g, "");
  let bestProg = null;
  let bestLen = 0;
  Object.values(appState.studyData.curricula).forEach((prog) => {
    (prog.class_prefixes || []).forEach((pfx) => {
      const p = String(pfx || "").toUpperCase();
      if (p.length >= 2 && norm.includes(p) && p.length > bestLen) {
        bestLen = p.length;
        bestProg = prog;
      }
    });
  });
  return bestProg;
}

function updateOfficialPdfLink(programId) {
  const linkEl = $("studyOfficialPdfLink");
  if (!linkEl || !appState.studyData) return;
  const prog = appState.studyData.curricula[programId];
  if (prog && prog.official_url) {
    linkEl.href = prog.official_url;
    linkEl.classList.remove("hidden");
  } else {
    linkEl.classList.add("hidden");
  }
}

function renderStudy() {
  const curSem = Number($("studyCurrentSem").value) || 1;
  const prog = appState.studyData && appState.studyData.curricula[$("studyProgram").value];
  if (prog && prog.verified === "general_only") {
    $("studyDetectedBadge").textContent = `HK${curSem} · Khối Đại cương chuẩn (mở PDF gốc xem môn chuyên ngành)`;
  } else {
    $("studyDetectedBadge").textContent = `HK${curSem} · Đã xác thực 100% từ PDF CTĐT K2026`;
  }
  updateOfficialPdfLink($("studyProgram").value);
  const pills = [{ id: "current", label: `HK đang học (HK${curSem})` }, { id: "all", label: "Tất cả 8 HK" }, ...[1,2,3,4,5,6,7,8].map((n) => ({ id: String(n), label: `HK${n}` }))];
  $("studySemPills").innerHTML = pills.map((p) => `<button class="sem-pill ${String(appState.selectedSemFilter) === p.id ? "active" : ""}" data-sem-f="${p.id}">${p.label}</button>`).join("");

  const rows = appState.selectedSemFilter === "all"
    ? appState.studyCourses
    : appState.studyCourses.filter((c) => Number(c.semester) === (appState.selectedSemFilter === "current" ? curSem : Number(appState.selectedSemFilter)));

  $("studyCoursesBody").innerHTML = rows.map((c) => {
    const conv = score10To4(c.score);
    const st = conv.passed === true ? `<span class="status-tag on">Đạt</span>` : conv.passed === false ? `<span class="status-tag err">Chưa đạt</span>` : `<span class="status-tag">Đang học</span>`;
    return `<tr>
      <td><b>HK${c.semester}</b></td><td><code>${escapeHtml(c.code || "—")}</code></td><td><b>${escapeHtml(c.name)}</b></td><td>${c.credits}</td>
      <td><input type="number" class="score-input" data-cid="${escapeHtml(c.id)}" min="0" max="10" step="0.1" value="${c.score ?? ""}" placeholder="—" /></td>
      <td><b>${conv.letter}</b> ${conv.g4 !== null ? `<span class="muted-text">(${conv.g4.toFixed(1)})</span>` : ""}</td>
      <td>${st}</td><td><button class="link-btn danger" data-del-c="${escapeHtml(c.id)}">✕</button></td>
    </tr>`;
  }).join("") || `<tr><td colspan="8" class="empty-mini">Chưa có môn trong học kỳ này.</td></tr>`;

  recalcGpa(rows);
}

function recalcGpa(viewRows) {
  const nonGpa = new Set((appState.studyData && appState.studyData.non_gpa_codes) || []);
  const calc = (list) => {
    let w10 = 0, w4 = 0, tc = 0, passedTc = 0, cnt = 0;
    list.forEach((c) => {
      if (nonGpa.has(String(c.code || "").toUpperCase())) return;
      if (c.score === null || c.score === "" || isNaN(Number(c.score))) return;
      const s = Number(c.score), cr = Number(c.credits) || 0, conv = score10To4(s);
      w10 += s * cr; w4 += conv.g4 * cr; tc += cr; cnt++;
      if (conv.passed) passedTc += cr;
    });
    return { g10: tc ? w10 / tc : null, g4: tc ? w4 / tc : null, tc, passedTc, cnt };
  };
  const vs = calc(viewRows), as = calc(appState.studyCourses);
  const tableTc = appState.studyCourses.filter((c) => !nonGpa.has(String(c.code || "").toUpperCase())).reduce((a, c) => a + (Number(c.credits) || 0), 0);
  const planTc = Math.max(138, tableTc);
  $("gpaSem10").textContent = vs.g10 !== null ? vs.g10.toFixed(2) : "--";
  $("gpaSem4").textContent = vs.g4 !== null ? `Thang 4: ${vs.g4.toFixed(2)}` : "Chưa nhập điểm";
  $("gpaCpa10").textContent = as.g10 !== null ? as.g10.toFixed(2) : "--";
  $("gpaCpa4").textContent = as.g4 !== null ? `Thang 4: ${as.g4.toFixed(2)} · ${academicRank(as.g10)}` : "Chưa có điểm tích lũy";
  $("gpaCredits").textContent = `${as.passedTc}/${planTc}`;
  $("gpaCreditsSub").textContent = `Đã có điểm: ${as.cnt} môn`;
  const target = Number($("studyTargetGpa").value) || 8.0;
  const rem = Math.max(0, planTc - as.tc);
  if (!as.tc) { $("gpaGoalNeed").textContent = target.toFixed(2); $("gpaGoalSub").textContent = `Mục tiêu ≥ ${target.toFixed(2)}`; }
  else if (!rem) { $("gpaGoalNeed").textContent = as.g10 >= target ? "Đạt!" : "Xong"; }
  else {
    const need = (target * planTc - as.g10 * as.tc) / rem;
    $("gpaGoalNeed").textContent = need > 10 ? ">10" : need <= 0 ? "Đã vượt!" : need.toFixed(2);
    $("gpaGoalSub").textContent = `Cần cho ${rem} TC còn lại`;
  }
}

function renderDrl() {
  const criteria = (appState.studyData && appState.studyData.drl_criteria) || [];
  $("drlCriteriaList").innerHTML = criteria.map((cr) => {
    const v = appState.drlValues[cr.key] ?? 0;
    return `<div class="drl-row"><div class="drl-row-top"><label><b>${escapeHtml(cr.title)}</b></label><span class="drl-max-tag"><b id="dv_${cr.key}">${v}</b> / ${cr.max}</span></div><small class="hint">${escapeHtml(cr.hint)}</small><input type="range" class="drl-slider" data-dk="${cr.key}" min="0" max="${cr.max}" value="${v}" /></div>`;
  }).join("");
  updateDrlLive();
  renderDrlHistory();
}

function updateDrlLive() {
  const v = appState.drlValues;
  const t = Math.min(100, v.c1 + v.c2 + v.c3 + v.c4 + v.c5);
  const rank = t >= 90 ? "Xuất sắc" : t >= 80 ? "Tốt" : t >= 65 ? "Khá" : t >= 50 ? "Trung bình" : "Yếu";
  $("drlLiveTotal").textContent = String(t);
  $("drlLiveRank").textContent = rank;
}

function renderDrlHistory() {
  const list = appState.drlHistory;
  if (!list.length) { $("drlAvgBadge").textContent = "TB: --"; $("drlHistoryList").innerHTML = `<div class="empty-mini">Chưa có học kỳ nào được lưu.</div>`; return; }
  const avg = list.reduce((a, r) => a + r.total, 0) / list.length;
  $("drlAvgBadge").textContent = `TB: ${avg.toFixed(1)}`;
  $("drlHistoryList").innerHTML = list.map((r, i) => `<div class="drl-hist-item"><div><b>${escapeHtml(r.term)}</b> · <span class="status-tag on">${r.total}/100 (${r.rank})</span></div><button class="link-btn danger" data-del-drl="${i}">Xóa</button></div>`).join("");
}

// ---------- Boot & Events ----------
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-tab], [data-goto-tab]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const tab = el.dataset.tab || el.dataset.gotoTab;
      document.querySelectorAll(".nav-tab[data-tab], .mobile-nav-btn[data-tab]").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tab}`));
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (tab === "study") initStudy();
      if (tab === "sources") renderSourcesTab();
    });
  });

  // Register Offline-first Service Worker & 1-Tap PWA Install Prompt
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  let deferredInstallPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });
  if ($("btnInstallApp")) {
    $("btnInstallApp").addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === "accepted") showToast("Đang cài đặt NewsHub lên màn hình chính!");
        deferredInstallPrompt = null;
      } else if ($("installAppModal")) {
        $("installAppModal").classList.remove("hidden");
      }
    });
  }
  if ($("btnCloseInstallModal")) {
    const closeInst = () => $("installAppModal").classList.add("hidden");
    $("btnCloseInstallModal").addEventListener("click", closeInst);
    $("installAppModal").querySelector(".modal-backdrop").addEventListener("click", closeInst);
  }

  document.querySelectorAll(".channel-tab[data-channel]").forEach((b) => {
    b.addEventListener("click", () => {
      appState.filterChannel = b.dataset.channel;
      appState.filterSource = "all";
      $("filterSource").value = "all";
      document.querySelectorAll(".channel-tab[data-channel]").forEach((x) => x.classList.toggle("active", x === b));
      renderFeed();
    });
  });

  $("filterSource").addEventListener("change", (e) => { appState.filterSource = e.target.value; renderFeed(); });
  $("filterCategory").addEventListener("change", (e) => { appState.filterCategory = e.target.value; renderFeed(); });
  $("filterSearch").addEventListener("input", (e) => { appState.filterSearch = e.target.value.trim(); renderFeed(); });
  $("btnFilterSaved").addEventListener("click", () => { appState.filterSaved = !appState.filterSaved; $("btnFilterSaved").classList.toggle("active", appState.filterSaved); renderFeed(); });
  $("btnReloadFeed").addEventListener("click", () => { loadFeed(false); showToast("Đã làm mới dữ liệu bảng tin!"); });

  const setView = (m) => {
    appState.viewMode = m; localStorage.setItem("nh_view_mode", m);
    $("articlesList").classList.toggle("list-mode", m === "list");
    $("btnViewGrid").classList.toggle("active", m === "grid");
    $("btnViewList").classList.toggle("active", m === "list");
  };
  setView(appState.viewMode);
  $("btnViewGrid").addEventListener("click", () => setView("grid"));
  $("btnViewList").addEventListener("click", () => setView("list"));

  $("articlesList").addEventListener("click", (e) => {
    const saveBtn = e.target.closest("[data-save-url]");
    if (saveBtn) {
      const u = saveBtn.dataset.saveUrl;
      if (appState.savedUrls.has(u)) appState.savedUrls.delete(u); else appState.savedUrls.add(u);
      localStorage.setItem("nh_saved_urls", JSON.stringify([...appState.savedUrls]));
      $("statSaved").textContent = appState.savedUrls.size;
      renderFeed();
      return;
    }
    const icsBtn = e.target.closest("[data-ics-id]");
    if (icsBtn) {
      const art = appState.articles.find((a) => String(a.id) === icsBtn.dataset.icsId);
      if (art) downloadIcs(art);
    }
  });

  $("btnQuickPerm").addEventListener("click", async () => {
    if (!("Notification" in window)) return showToast("Trình duyệt không hỗ trợ Pop-up.");
    const p = await Notification.requestPermission();
    showToast(p === "granted" ? "Đã bật thông báo Pop-up!" : "Bạn chưa cấp quyền Pop-up.");
  });
  $("btnTestPopup").addEventListener("click", () => {
    showPopup({ title: "Pop-up hoạt động hoàn hảo!", body: "Hệ thống sẽ tự động báo khi có tin mới từ HCMUS, FIT, CTSV và Facebook.", url: "./", sourceName: "NewsHub 24/7", channelTag: "Khoa / Trường" });
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("NewsHub 24/7", { body: "Thử nghiệm thông báo Pop-up thành công!", icon: "./static/icons/icon.svg" });
    }
  });

  // Study events
  document.querySelectorAll("[data-study-sub]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-study-sub]").forEach((x) => x.classList.toggle("active", x === b));
      document.querySelectorAll(".study-sub-panel").forEach((p) => p.classList.toggle("active", p.id === `study-sub-${b.dataset.studySub}`));
    });
  });

  $("studyClassCode").addEventListener("change", () => {
    const code = $("studyClassCode").value.trim();
    if (!code) return;
    const det = detectSemesterFromClass(code);
    $("studyCurrentSem").value = String(det.semNum);
    const matchedProg = detectProgramFromClass(code);
    if (matchedProg) {
      $("studyProgram").value = matchedProg.id;
      $("studyDetectedBadge").textContent = `${matchedProg.name.split("(")[0].trim()} · Gợi ý HK${det.semNum} (K${String(det.yearIn).slice(-2)})`;
      maybePromptFacultyForProgram(matchedProg.id, `Mã lớp ${code.toUpperCase()} thuộc ngành ${matchedProg.name}`);
    } else {
      $("studyDetectedBadge").textContent = `${det.label} · Gợi ý HK${det.semNum} (K${String(det.yearIn).slice(-2)})`;
    }
    renderStudy();
  });

  $("studyProgram").addEventListener("change", () => {
    const programId = $("studyProgram").value;
    updateOfficialPdfLink(programId);
    const prog = appState.studyData && appState.studyData.curricula[programId];
    if (prog) {
      maybePromptFacultyForProgram(programId, `Bạn vừa chọn ngành ${prog.name}`);
    }
  });

  $("btnApplyStudySetup").addEventListener("click", () => {
    const programId = $("studyProgram").value;
    const classCode = $("studyClassCode").value.trim();
    const currentSemester = Number($("studyCurrentSem").value) || 1;
    const targetGpa = Number($("studyTargetGpa").value) || 8.0;
    const changedProg = !appState.studyProfile || appState.studyProfile.programId !== programId;
    appState.studyProfile = { programId, classCode, currentSemester, targetGpa };
    localStorage.setItem("nh_study_profile", JSON.stringify(appState.studyProfile));
    if (changedProg) loadProgramTemplate(programId, true);
    renderStudy();
    showToast("Đã lưu CTĐT K2026 trên thiết bị của bạn!");
    const prog = appState.studyData && appState.studyData.curricula[programId];
    if (prog) {
      maybePromptFacultyForProgram(programId, `Bạn vừa nạp CTĐT ngành ${prog.name}`);
    }
  });

  $("studySemPills").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sem-f]");
    if (b) { appState.selectedSemFilter = b.dataset.semF; renderStudy(); }
  });
  $("btnOpenAddCourse").addEventListener("click", () => $("addCourseBox").classList.remove("hidden"));
  $("btnCancelAddCourse").addEventListener("click", () => $("addCourseBox").classList.add("hidden"));
  $("electiveQuickPick").addEventListener("change", (e) => {
    const idx = e.target.value;
    if (idx === "" || !appState.studyData || !appState.studyData.electives) return;
    const item = appState.studyData.electives[Number(idx)];
    if (item) {
      $("newCourseCode").value = item.code;
      $("newCourseName").value = `${item.name} [TC]`;
      $("newCourseCredits").value = String(item.credits);
    }
  });

  // Export / Import JSON backup for GPA, DRL, and Saved Bookmarks
  $("btnExportBackup").addEventListener("click", () => {
    const backup = {
      version: 1,
      exported_at: new Date().toISOString(),
      studyProfile: appState.studyProfile,
      studyCourses: appState.studyCourses,
      drlHistory: appState.drlHistory,
      savedUrls: [...appState.savedUrls],
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `newshub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showToast("Đã tải xuống file sao lưu GPA, ĐRL & Tin đã lưu!");
  });

  $("btnImportBackup").addEventListener("click", () => $("importBackupFile").click());
  $("importBackupFile").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.studyProfile) { appState.studyProfile = parsed.studyProfile; localStorage.setItem("nh_study_profile", JSON.stringify(parsed.studyProfile)); }
      if (Array.isArray(parsed.studyCourses)) { appState.studyCourses = parsed.studyCourses; localStorage.setItem("nh_study_courses", JSON.stringify(parsed.studyCourses)); }
      if (Array.isArray(parsed.drlHistory)) { appState.drlHistory = parsed.drlHistory; localStorage.setItem("nh_drl_history", JSON.stringify(parsed.drlHistory)); }
      if (Array.isArray(parsed.savedUrls)) { appState.savedUrls = new Set(parsed.savedUrls); localStorage.setItem("nh_saved_urls", JSON.stringify(parsed.savedUrls)); }
      await initStudy();
      renderFeed();
      showToast("Đã khôi phục dữ liệu sao lưu thành công!");
    } catch (_) {
      showToast("File sao lưu không hợp lệ.");
    }
    e.target.value = "";
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  $("addCourseForm").addEventListener("submit", (e) => {
    e.preventDefault();
    appState.studyCourses.push({
      id: `custom-${Date.now()}`,
      semester: Number($("newCourseSem").value) || 1,
      code: $("newCourseCode").value.trim().toUpperCase(),
      name: $("newCourseName").value.trim(),
      credits: Number($("newCourseCredits").value) || 3,
      score: null,
    });
    localStorage.setItem("nh_study_courses", JSON.stringify(appState.studyCourses));
    $("addCourseForm").reset(); $("addCourseBox").classList.add("hidden");
    renderStudy();
  });

  $("studyCoursesBody").addEventListener("input", (e) => {
    const inp = e.target.closest("[data-cid]");
    if (!inp) return;
    const raw = inp.value.trim();
    const val = raw === "" ? null : Number(raw);
    if (val !== null && (isNaN(val) || val < 0 || val > 10)) return;
    const c = appState.studyCourses.find((x) => String(x.id) === inp.dataset.cid);
    if (!c) return;
    c.score = val;
    localStorage.setItem("nh_study_courses", JSON.stringify(appState.studyCourses));
    const tr = inp.closest("tr");
    const conv = score10To4(val);
    if (tr) {
      tr.children[5].innerHTML = `<b>${conv.letter}</b> ${conv.g4 !== null ? `<span class="muted-text">(${conv.g4.toFixed(1)})</span>` : ""}`;
      tr.children[6].innerHTML =
        conv.passed === true
          ? `<span class="status-tag on">Đạt</span>`
          : conv.passed === false
          ? `<span class="status-tag err">Chưa đạt</span>`
          : `<span class="status-tag">Đang học</span>`;
    }
    const curSem = Number($("studyCurrentSem").value) || 1;
    const viewRows =
      appState.selectedSemFilter === "all"
        ? appState.studyCourses
        : appState.studyCourses.filter((x) => Number(x.semester) === (appState.selectedSemFilter === "current" ? curSem : Number(appState.selectedSemFilter)));
    recalcGpa(viewRows);
  });
  $("studyCoursesBody").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-c]");
    if (!btn) return;
    appState.studyCourses = appState.studyCourses.filter((x) => String(x.id) !== btn.dataset.delC);
    localStorage.setItem("nh_study_courses", JSON.stringify(appState.studyCourses));
    renderStudy();
  });

  $("drlCriteriaList").addEventListener("input", (e) => {
    const s = e.target.closest("[data-dk]");
    if (!s) return;
    appState.drlValues[s.dataset.dk] = Number(s.value) || 0;
    $(`dv_${s.dataset.dk}`).textContent = s.value;
    updateDrlLive();
  });
  $("btnResetDrl").addEventListener("click", () => { appState.drlValues = { c1: 16, c2: 25, c3: 15, c4: 20, c5: 5 }; renderDrl(); });
  $("btnSaveDrl").addEventListener("click", () => {
    const v = appState.drlValues;
    const term = $("drlTermName").value.trim() || "HK1 (2026-2027)";
    const total = Math.min(100, v.c1 + v.c2 + v.c3 + v.c4 + v.c5);
    const rank = total >= 90 ? "Xuất sắc" : total >= 80 ? "Tốt" : total >= 65 ? "Khá" : total >= 50 ? "Trung bình" : "Yếu";
    const entry = { term, c1: v.c1, c2: v.c2, c3: v.c3, c4: v.c4, c5: v.c5, total, rank };
    const idx = appState.drlHistory.findIndex((r) => String(r.term).toLowerCase() === term.toLowerCase());
    if (idx >= 0) appState.drlHistory[idx] = entry;
    else appState.drlHistory.unshift(entry);
    localStorage.setItem("nh_drl_history", JSON.stringify(appState.drlHistory));
    renderDrlHistory();
    showToast(`Đã lưu ĐRL ${term}: ${total}/100 (${rank})!`);
  });
  $("drlHistoryList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-del-drl]");
    if (!b) return;
    appState.drlHistory.splice(Number(b.dataset.delDrl), 1);
    localStorage.setItem("nh_drl_history", JSON.stringify(appState.drlHistory));
    renderDrlHistory();
  });

  // ---------- Faculty Selection & Auto-Popup Channels ----------
  let pendingFacultyKey = null;

  function updateFacultySummaryUI() {
    const sel = $("facultyQuickSelect");
    if (sel) sel.value = appState.selectedFaculty || "none";
    const editBtn = $("btnEditFacultyChannels");
    if (editBtn) editBtn.classList.toggle("hidden", !appState.selectedFaculty || appState.selectedFaculty === "none");
    const lbl = $("activeFacultySummary");
    if (!lbl) return;
    if (!appState.selectedFaculty || appState.selectedFaculty === "none") {
      lbl.textContent = "Đang hiện: Mặc định toàn trường (HCMUS · Phòng CTSV · Phòng Khảo thí)";
    } else {
      const f = FACULTY_CHANNELS_CATALOG[appState.selectedFaculty];
      const liveCnt = appState.enabledFacultySourceIds.size;
      lbl.textContent = `Đang hiện: Toàn trường + ${f ? f.name : appState.selectedFaculty}${liveCnt ? ` (${liveCnt} kênh khoa)` : ""}`;
    }
  }

  function openFacultyPopup(facKey, customIntro = "") {
    const fac = FACULTY_CHANNELS_CATALOG[facKey];
    if (!fac) return;
    pendingFacultyKey = facKey;
    $("facultyPopupTitle").textContent = `Kênh thông báo chính — ${fac.name}`;
    $("facultyPopupDesc").textContent = customIntro
      ? `${customIntro}. Đề xuất thêm tất cả các kênh thông báo chính của ${fac.name} làm mặc định trong bảng tin của bạn:`
      : `Đề xuất thêm tất cả các kênh thông báo chính thức của ${fac.name} vào bảng tin (bên cạnh tin chung HCMUS, Phòng CTSV & Phòng Khảo thí):`;
    $("facultyChannelsChecklist").innerHTML = fac.channels
      .map(
        (ch, idx) => `
        <label class="source-item" style="cursor:pointer;padding:12px 14px;">
          <div style="display:flex;align-items:flex-start;gap:10px;width:100%;">
            <input type="checkbox" data-fac-ch-idx="${idx}" checked style="margin-top:4px;accent-color:var(--primary);" />
            <div class="source-info">
              <div class="source-title-row">
                <span class="source-name">${escapeHtml(ch.name)}</span>
                <span class="status-tag ${ch.live ? "on" : ""}">${ch.live ? "Có sẵn dữ liệu" : "Lưu vào nguồn cá nhân"}</span>
                <span class="status-tag">${escapeHtml(ch.type)}</span>
              </div>
              <div class="source-url">${escapeHtml(ch.url)}</div>
            </div>
          </div>
        </label>`
      )
      .join("");
    $("facultyPopupModal").classList.remove("hidden");
  }

  function maybePromptFacultyForProgram(programId, introText) {
    if (!appState.studyData || !appState.studyData.curricula) return;
    const prog = appState.studyData.curricula[programId];
    if (!prog || !prog.faculty_key) return;
    const facKey = prog.faculty_key;
    if (!FACULTY_CHANNELS_CATALOG[facKey]) return;
    // Skip if user already enabled this exact faculty as default
    if (appState.selectedFaculty === facKey) return;
    openFacultyPopup(facKey, introText);
  }

  $("facultyQuickSelect").addEventListener("change", (e) => {
    const val = e.target.value;
    if (val === "none") {
      appState.selectedFaculty = "none";
      appState.enabledFacultySourceIds = new Set();
      localStorage.setItem("nh_selected_faculty", "none");
      localStorage.setItem("nh_faculty_source_ids", "[]");
      updateFacultySummaryUI();
      renderSourcesTab();
      loadFeed(false);
      showToast("Đã chuyển về chế độ mặc định (chỉ HCMUS · CTSV · Phòng Khảo thí).");
      return;
    }
    openFacultyPopup(val);
  });

  if ($("btnEditFacultyChannels")) {
    $("btnEditFacultyChannels").addEventListener("click", () => {
      if (appState.selectedFaculty && appState.selectedFaculty !== "none") {
        openFacultyPopup(appState.selectedFaculty);
      }
    });
  }

  const closeFacPopup = () => {
    $("facultyPopupModal").classList.add("hidden");
    $("facultyQuickSelect").value = appState.selectedFaculty || "none";
  };
  $("btnCloseFacultyPopup").addEventListener("click", closeFacPopup);
  $("btnCancelFacultyPopup").addEventListener("click", closeFacPopup);
  $("facultyPopupModal").querySelector(".modal-backdrop").addEventListener("click", closeFacPopup);

  $("btnConfirmFacultyChannels").addEventListener("click", () => {
    const fac = FACULTY_CHANNELS_CATALOG[pendingFacultyKey];
    if (!fac) return;
    const checkedIdxs = [...$("facultyChannelsChecklist").querySelectorAll("input[data-fac-ch-idx]:checked")].map((el) => Number(el.dataset.facChIdx));
    const newLiveIds = new Set();
    checkedIdxs.forEach((idx) => {
      const ch = fac.channels[idx];
      if (!ch) return;
      if (ch.sourceId) newLiveIds.add(ch.sourceId);
      else if (!appState.customSources.some((s) => normalizeSourceUrl(s.url) === normalizeSourceUrl(ch.url))) {
        appState.customSources.push({ id: `cs-${Date.now()}-${idx}`, name: ch.name, url: ch.url, type: "auto", category: "Thông báo" });
      }
    });
    appState.selectedFaculty = pendingFacultyKey;
    appState.enabledFacultySourceIds = newLiveIds;
    localStorage.setItem("nh_selected_faculty", appState.selectedFaculty);
    localStorage.setItem("nh_faculty_source_ids", JSON.stringify([...newLiveIds]));
    localStorage.setItem("nh_custom_sources", JSON.stringify(appState.customSources));
    $("facultyPopupModal").classList.add("hidden");
    updateFacultySummaryUI();
    renderSourcesTab();
    loadFeed(false);
    scheduleCloudPush();
    showToast(`Đã bật ${checkedIdxs.length} kênh thông báo chính của ${fac.name}!`);
  });

  updateFacultySummaryUI();

  loadFeed(false);
  setInterval(() => loadFeed(true), 5 * 60 * 1000); // Auto-poll every 5 min for live popups

  // ---------- Custom Faculty Sources Manager (GitHub Pages) ----------
  const FACULTY_PRESETS = {
    mst: { name: "Khoa Khoa học & Công nghệ Vật liệu (MST - HCMUS)", url: "https://mst.hcmus.edu.vn/", type: "auto" },
    math: { name: "Khoa Toán - Tin học (HCMUS)", url: "https://math.hcmus.edu.vn/wp-json/wp/v2/posts?per_page=15", type: "json" },
    phys: { name: "Khoa Vật lý - VLKT (HCMUS)", url: "https://phys.hcmus.edu.vn/wp-json/wp/v2/posts?per_page=15", type: "json" },
    chem: { name: "Khoa Hóa học (HCMUS)", url: "https://chemistry.hcmus.edu.vn/wp-json/wp/v2/posts?per_page=15", type: "json" },
    bio: { name: "Khoa Sinh học - CNSH (HCMUS)", url: "https://fbb.hcmus.edu.vn/wp-json/wp/v2/posts?per_page=15", type: "json" },
    fetel: { name: "Khoa Điện tử - Viễn thông (HCMUS)", url: "https://fetel.hcmus.edu.vn/wp-json/wp/v2/posts?per_page=15", type: "json" },
    geo: { name: "Khoa Địa chất (HCMUS)", url: "https://geology.hcmus.edu.vn/wp-json/wp/v2/posts?per_page=15", type: "json" },
    env: { name: "Khoa Môi trường (HCMUS)", url: "https://environment.hcmus.edu.vn/wp-json/wp/v2/posts?per_page=15", type: "json" },
  };

  $("facultyPresetSelect").addEventListener("change", (e) => {
    const val = e.target.value;
    if (!val) return;
    e.target.value = "";
    openFacultyPopup(val);
  });

  const KNOWN_FB_RSS_MAP = {
    "fit.hcmus.hoatdong": { name: "Facebook - Khoa FIT", rss: "https://rss.app/feeds/ZgteILmibZlNa0it.xml" },
    "osa.hcmus": { name: "Facebook - Phòng CTSV (OSA)", rss: "https://rss.app/feeds/iDNeHFjdjiciwZf9.xml" },
    "doankhoalienchihoi.cntt.khtn": { name: "Facebook - Đoàn Khoa LCH CNTT", rss: "https://rss.app/feeds/UxAS6aevf5nmFpVr.xml" },
  };

  function normalizeSourceUrl(raw) {
    try {
      const u = new URL(String(raw || "").trim());
      const host = u.hostname.toLowerCase().replace(/^(?:www\.|m\.)/, "");
      const path = (u.pathname || "/").replace(/\/+$/, "") || "";
      return `${host}${path.toLowerCase()}${u.search}`;
    } catch (_) {
      return String(raw || "").trim().toLowerCase().replace(/\/+$/, "");
    }
  }

  const SCHOOL_URL_ALIASES = [
    { norm: "hcmus.edu.vn", sourceId: 1, name: "HCMUS - Thông tin chung" },
    { norm: "ctsv.hcmus.edu.vn", sourceId: 3, name: "Phòng Công tác Sinh viên (CTSV)" },
    { norm: "facebook.com/osa.hcmus", sourceId: 5, name: "Facebook - Phòng CTSV (OSA)" },
    { norm: "ktdbcl.hcmus.edu.vn", sourceId: 8, name: "Phòng Khảo thí & ĐBCL (KTĐBCL)" },
    { norm: "facebook.com/ktdbcl.hcmus", sourceId: 9, name: "Facebook - Phòng Khảo thí & ĐBCL (KTĐBCL)" },
  ];

  function findDuplicateSource(rawUrl) {
    const norm = normalizeSourceUrl(rawUrl);
    if (!norm) return null;

    // 1. Check active default school sources & enabled faculty sources
    const activeSys = appState.sources.filter(
      (s) => DEFAULT_SCHOOL_SOURCE_IDS.has(Number(s.id)) || appState.enabledFacultySourceIds.has(Number(s.id))
    );
    for (const s of activeSys) {
      if (s.url && normalizeSourceUrl(s.url) === norm) return s.name;
    }

    // 2. Check root homepage aliases for default school sources (e.g. https://hcmus.edu.vn/ vs wp-json)
    for (const al of SCHOOL_URL_ALIASES) {
      if (norm === al.norm) return al.name;
    }

    // 3. Check personal custom sources
    for (const cs of appState.customSources) {
      if (normalizeSourceUrl(cs.url) === norm) return cs.name;
    }
    return null;
  }

  $("csUrl").addEventListener("change", () => {
    const val = $("csUrl").value.trim();
    const m = val.match(/^https?:\/\/(?:www\.|m\.)?(?:facebook|fb)\.com\/([A-Za-z0-9._\-]+)/i);
    if (!m) return;
    const handle = m[1].toLowerCase();
    if (KNOWN_FB_RSS_MAP[handle]) {
      $("csUrl").value = KNOWN_FB_RSS_MAP[handle].rss;
      $("csType").value = "rss";
      if (!$("csName").value.trim()) $("csName").value = KNOWN_FB_RSS_MAP[handle].name;
      showToast(`Đã tự động chuyển link Facebook @${m[1]} sang RSS!`);
    } else {
      showToast(`Đã nhận diện Facebook @${m[1]} — cần dán link RSS hoặc cấu hình API chuyển đổi trên máy chủ.`);
    }
  });

  $("customSourceForm").addEventListener("submit", (e) => {
    e.preventDefault();
    let name = $("csName").value.trim();
    let url = $("csUrl").value.trim();
    let type = $("csType").value;
    const category = $("csCategory").value.trim() || "Thông báo";
    if (!/^https?:\/\//i.test(url)) return showToast("URL phải bắt đầu bằng http:// hoặc https://");

    // Auto-convert known Facebook URL on submit as well
    const fbMatch = url.match(/^https?:\/\/(?:www\.|m\.)?(?:facebook|fb)\.com\/([A-Za-z0-9._\-]+)/i);
    if (fbMatch && KNOWN_FB_RSS_MAP[fbMatch[1].toLowerCase()]) {
      const hit = KNOWN_FB_RSS_MAP[fbMatch[1].toLowerCase()];
      url = hit.rss;
      type = "rss";
      if (!name) name = hit.name;
    }

    // Block duplicate source URLs (normalized across system + personal sources)
    const dupName = findDuplicateSource(url);
    if (dupName) {
      $("csUrl").focus();
      showToast(`Link nguồn này đã tồn tại ("${dupName}") — không thể thêm trùng!`);
      return;
    }

    appState.customSources.push({ id: `cs-${Date.now()}`, name, url, type, category });
    localStorage.setItem("nh_custom_sources", JSON.stringify(appState.customSources));
    $("customSourceForm").reset();
    renderSourcesTab();
    scheduleCloudPush();
    showToast(`Đã thêm nguồn "${name}" & đồng bộ tài khoản!`);
  });

  $("customSourcesList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-cs]");
    if (!btn) return;
    appState.customSources.splice(Number(btn.dataset.delCs), 1);
    localStorage.setItem("nh_custom_sources", JSON.stringify(appState.customSources));
    renderSourcesTab();
    scheduleCloudPush();
  });

  document.querySelectorAll('[data-tab="sources"]').forEach((b) => b.addEventListener("click", renderSourcesTab));

  // ---------- Cloud Sync (Supabase Free Auth + RLS Postgres) ----------
  let sbMode = "login";
  let cloudSyncTimer = null;

  function renderCloudAuthUI() {
    const sess = typeof SupabaseCloud !== "undefined" ? SupabaseCloud.getSession() : null;
    const loggedIn = Boolean(sess && sess.user);
    $("btnCloudAuth").classList.toggle("hidden", loggedIn);
    $("cloudUserChip").classList.toggle("hidden", !loggedIn);
    if (loggedIn) $("cloudUserEmail").textContent = sess.user.email || "Cloud";
  }

  function scheduleCloudPush() {
    if (typeof SupabaseCloud === "undefined" || !SupabaseCloud.getSession()) return;
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => {
      SupabaseCloud.pushCloudState({
        studyProfile: appState.studyProfile,
        studyCourses: appState.studyCourses,
        drlHistory: appState.drlHistory,
        savedUrls: [...appState.savedUrls],
        customSources: appState.customSources,
      });
    }, 600);
  }

  async function pullAndMergeCloud() {
    if (typeof SupabaseCloud === "undefined" || !SupabaseCloud.getSession()) return;
    const remote = await SupabaseCloud.pullCloudState();
    if (!remote) {
      scheduleCloudPush();
      return;
    }
    if (remote.study_profile && remote.study_profile.programId) {
      appState.studyProfile = remote.study_profile;
      localStorage.setItem("nh_study_profile", JSON.stringify(remote.study_profile));
    }
    if (Array.isArray(remote.study_courses) && remote.study_courses.length) {
      appState.studyCourses = remote.study_courses;
      localStorage.setItem("nh_study_courses", JSON.stringify(remote.study_courses));
    }
    if (Array.isArray(remote.drl_history) && remote.drl_history.length) {
      appState.drlHistory = remote.drl_history;
      localStorage.setItem("nh_drl_history", JSON.stringify(remote.drl_history));
    }
    if (Array.isArray(remote.saved_urls)) {
      appState.savedUrls = new Set(remote.saved_urls);
      localStorage.setItem("nh_saved_urls", JSON.stringify(remote.saved_urls));
      $("statSaved").textContent = appState.savedUrls.size;
    }
    if (Array.isArray(remote.custom_sources)) {
      appState.customSources = remote.custom_sources;
      localStorage.setItem("nh_custom_sources", JSON.stringify(remote.custom_sources));
      renderSourcesTab();
    }
    renderFeed();
    if (appState.studyData) { renderStudy(); renderDrl(); }
  }

  // Hook cloud push whenever local data changes
  ["btnApplyStudySetup", "btnSaveDrl"].forEach((id) => $(id).addEventListener("click", scheduleCloudPush));
  $("articlesList").addEventListener("click", (e) => { if (e.target.closest("[data-save-url]")) scheduleCloudPush(); });
  $("studyCoursesBody").addEventListener("input", scheduleCloudPush);
  $("studyCoursesBody").addEventListener("click", (e) => { if (e.target.closest("[data-del-c]")) scheduleCloudPush(); });
  $("addCourseForm").addEventListener("submit", scheduleCloudPush);

  $("btnCloudAuth").addEventListener("click", () => {
    $("sbAuthErr").textContent = "";
    $("cloudModal").classList.remove("hidden");
  });
  $("btnCloseCloudModal").addEventListener("click", () => $("cloudModal").classList.add("hidden"));
  $("cloudModal").querySelector(".modal-backdrop").addEventListener("click", () => $("cloudModal").classList.add("hidden"));

  $("sbTabLogin").addEventListener("click", () => {
    sbMode = "login";
    $("sbTabLogin").classList.add("active"); $("sbTabSignup").classList.remove("active");
    $("btnSbSubmit").textContent = "Đăng nhập & Đồng bộ";
  });
  $("sbTabSignup").addEventListener("click", () => {
    sbMode = "signup";
    $("sbTabSignup").classList.add("active"); $("sbTabLogin").classList.remove("active");
    $("btnSbSubmit").textContent = "Đăng ký tài khoản Cloud";
  });
  $("sbAuthForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("sbAuthErr").textContent = "";
    try {
      const email = $("sbEmail").value.trim(), pw = $("sbPassword").value;
      if (sbMode === "signup") {
        const r = await SupabaseCloud.signUp(email, pw);
        if (!r.access_token) {
          showToast("Đã gửi email xác nhận! Hãy kiểm tra hộp thư rồi đăng nhập.");
          $("cloudModal").classList.add("hidden");
          return;
        }
      } else {
        await SupabaseCloud.signIn(email, pw);
      }
      renderCloudAuthUI();
      await pullAndMergeCloud();
      $("cloudModal").classList.add("hidden");
      showToast("Đã đăng nhập & đồng bộ dữ liệu Cloud thành công!");
    } catch (err) {
      $("sbAuthErr").textContent = err.message;
    }
  });
  $("btnCloudLogout").addEventListener("click", async () => {
    await SupabaseCloud.signOut();
    renderCloudAuthUI();
    showToast("Đã đăng xuất Cloud.");
  });
  renderCloudAuthUI();
  pullAndMergeCloud();

  // ---------- Floating "Hỏi AI" (Gemini 2.5 Flash Free Tier + Instant Local Q&A) ----------
  function appendAiMsg(role, text, sources = []) {
    const box = $("aiMessages");
    const div = document.createElement("div");
    div.className = `ai-msg ${role}`;
    div.textContent = text;
    if (sources.length && role === "bot") {
      const sb = document.createElement("div");
      sb.style.cssText = "margin-top:8px;padding-top:6px;border-top:1px dashed var(--border);font-size:11.5px;";
      sb.innerHTML = sources.map((s) => `<div>• <a href="${safeHref(s.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);font-weight:600;">${escapeHtml(s.title)}</a></div>`).join("");
      div.appendChild(sb);
    }
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  async function askStaticAi(q) {
    const text = String(q || "").trim();
    if (!text) return;
    appendAiMsg("user", text);
    $("aiQuestionInput").value = "";

    const ql = text.toLowerCase();
    const words = ql.split(/\s+/).filter((w) => w.length >= 2);
    const ranked = appState.articles
      .map((a) => {
        const h = `${a.title} ${a.summary} ${a.source_name} ${a.category}`.toLowerCase();
        const sc = words.reduce((acc, w) => acc + (a.title.toLowerCase().includes(w) ? 2 : h.includes(w) ? 1 : 0), 0);
        return { sc, a };
      })
      .filter((x) => x.sc > 0)
      .sort((x, y) => y.sc - x.sc)
      .slice(0, 6)
      .map((x) => x.a);
    const top = ranked.length ? ranked : appState.articles.slice(0, 5);

    const apiKey = localStorage.getItem("nh_pages_gemini_key") || "";
    if (!apiKey) {
      const dlList = appState.articles.filter((a) => a.deadline_at && !getDeadlineCountdown(a.deadline_at).expired);
      if (ql.includes("hạn") || ql.includes("deadline") || ql.includes("đăng ký")) {
        const ans = dlList.length
          ? "Các thông báo sắp hết hạn:\n" + dlList.slice(0, 6).map((d) => `• Hạn ${formatFullDateVN(d.deadline_at)} — ${d.title}`).join("\n")
          : "Hiện chưa có hạn đăng ký nào sắp tới.";
        appendAiMsg("bot", ans + "\n\n(Dán Gemini API Key miễn phí ở thanh trên để bật AI trả lời chuyên sâu!)", dlList.slice(0, 4));
      } else {
        const ans = "Các tin liên quan nhất mình tìm thấy:\n" + top.slice(0, 5).map((a) => `• [${a.published_at.slice(0, 10)}] ${a.title}`).join("\n");
        appendAiMsg("bot", ans + "\n\n(Dán Gemini API Key miễn phí ở thanh trên để bật AI tóm tắt & tư vấn chi tiết!)", top.slice(0, 4));
      }
      return;
    }

    const thinking = document.createElement("div");
    thinking.className = "ai-msg bot";
    thinking.textContent = "Gemini AI đang đọc tin tức & trả lời...";
    $("aiMessages").appendChild(thinking);
    try {
      const ctx = top.map((a) => `- [${a.published_at.slice(0, 10)}] (${a.source_name}${a.deadline_at ? ", Hạn " + a.deadline_at : ""}) ${a.title}: ${(a.summary || "").slice(0, 160)}`).join("\n");
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: `Bạn là trợ lý học tập HCMUS. Trả lời ngắn gọn tiếng Việt dựa trên tin tức sau:\n${ctx}\n\nCâu hỏi: ${text}` }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 550 },
        }),
      });
      const data = await resp.json();
      thinking.remove();
      const ans = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Không nhận được phản hồi từ Gemini (kiểm tra lại API Key).";
      appendAiMsg("bot", ans, top.slice(0, 4));
    } catch (_) {
      thinking.remove();
      appendAiMsg("bot", "Không kết nối được tới Gemini API. Vui lòng kiểm tra lại API Key của bạn.", top.slice(0, 3));
    }
  }

  $("btnAiFab").addEventListener("click", () => $("aiDrawer").classList.toggle("hidden"));
  $("btnCloseAiDrawer").addEventListener("click", () => $("aiDrawer").classList.add("hidden"));
  if (localStorage.getItem("nh_pages_gemini_key")) $("aiGeminiKeyInput").placeholder = "Đã lưu Gemini API Key!";
  $("btnSaveGeminiKey").addEventListener("click", () => {
    const k = $("aiGeminiKeyInput").value.trim();
    if (k) { localStorage.setItem("nh_pages_gemini_key", k); $("aiGeminiKeyInput").value = ""; $("aiGeminiKeyInput").placeholder = "Đã lưu Gemini API Key!"; showToast("Đã lưu Gemini API Key trên trình duyệt!"); }
    else { localStorage.removeItem("nh_pages_gemini_key"); $("aiGeminiKeyInput").placeholder = "Dán Gemini API Key miễn phí (tùy chọn)"; showToast("Đã xóa Gemini API Key."); }
  });
  $("aiChatForm").addEventListener("submit", (e) => { e.preventDefault(); askStaticAi($("aiQuestionInput").value); });
  document.querySelectorAll(".ai-chip[data-ai-q]").forEach((c) => c.addEventListener("click", () => askStaticAi(c.dataset.aiQ)));
});
