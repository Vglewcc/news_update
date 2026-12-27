/* Study Workspace Module: Curriculum, GPA (10 & 4 scale), and DRL (5 criteria HCMUS) */
const studyState = {
  curricula: [],
  electives: [],
  drlCriteria: [],
  profile: null,
  courses: [],
  drlHistory: [],
  selectedSemFilter: "current", // 'current', 'all', or 1..8
  currentSemester: 1,
  targetGpa: 8.0,
  drlValues: { c1: 16, c2: 25, c3: 15, c4: 20, c5: 5 },
};

const NON_GPA_CODES = new Set([
  "ADD00031", "ADD00032", "ADD00033", "ADD00034",
  "BAA00021", "BAA00022", "BAA00030",
]);

function isNonGpaCourse(c) {
  return NON_GPA_CODES.has(String(c.code || "").trim().toUpperCase());
}

function score10To4AndLetter(s) {
  if (s === null || s === undefined || s === "" || isNaN(Number(s))) {
    return { g4: null, letter: "--", passed: null };
  }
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

function academicRank(gpa10) {
  if (gpa10 >= 9.0) return "Xuất sắc";
  if (gpa10 >= 8.0) return "Giỏi";
  if (gpa10 >= 7.0) return "Khá";
  if (gpa10 >= 6.0) return "Trung bình khá";
  if (gpa10 >= 5.0) return "Trung bình";
  return "Cảnh báo học vụ";
}

function drlRank(total) {
  if (total >= 90) return "Xuất sắc";
  if (total >= 80) return "Tốt";
  if (total >= 65) return "Khá";
  if (total >= 50) return "Trung bình";
  if (total >= 35) return "Yếu";
  return "Kém";
}

async function initStudyTab() {
  const guestHint = $("studyGuestHint");
  if (guestHint) guestHint.classList.toggle("hidden", Boolean(state.user));

  try {
    if (state.user) {
      const data = await api("/api/study/state");
      studyState.curricula = data.curricula || [];
      studyState.electives = data.electives || [];
      studyState.drlCriteria = data.drl_criteria || [];
      studyState.profile = data.profile;
      studyState.courses = data.courses || [];
      studyState.drlHistory = data.drl || [];

      populateProgramSelect();
      populateElectivesSelect();
      renderDrlCriteriaInputs();
      renderDrlHistory();

      if (data.default_term && !$("drlTermName").value) {
        $("drlTermName").value = data.default_term.academic_term;
      }

      if (studyState.profile) {
        $("studyProgram").value = studyState.profile.program_id;
        $("studyClassCode").value = studyState.profile.class_code || "";
        $("studyCurrentSem").value = String(studyState.profile.current_semester || 1);
        $("studyTargetGpa").value = String(studyState.profile.target_gpa || 8.0);
        studyState.currentSemester = studyState.profile.current_semester || 1;
        studyState.targetGpa = studyState.profile.target_gpa || 8.0;
        $("studyDetectedBadge").textContent = `Đang ở HK${studyState.currentSemester} · Khóa ${studyState.profile.cohort_year}`;
      }

      if (!studyState.courses.length) {
        await previewCurriculum();
      } else {
        renderStudyAll();
      }
    } else {
      const cat = await api("/api/study/catalog");
      studyState.curricula = cat.curricula || [];
      studyState.electives = cat.electives || [];
      studyState.drlCriteria = cat.drl_criteria || [];
      populateProgramSelect();
      populateElectivesSelect();
      renderDrlCriteriaInputs();
      if (cat.default_term && !$("drlTermName").value) {
        $("drlTermName").value = cat.default_term.academic_term;
      }
      if (!studyState.courses.length) {
        await previewCurriculum();
      } else {
        renderStudyAll();
      }
    }
  } catch (err) {
    showToast(`Lỗi tải không gian học tập: ${err.message}`, true);
  }
}

function populateProgramSelect() {
  const sel = $("studyProgram");
  if (!sel || !studyState.curricula.length) return;
  const current = sel.value || (studyState.profile && studyState.profile.program_id) || "fit-ttnt-2026";
  sel.innerHTML = studyState.curricula
    .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${c.total_credits} TC)</option>`)
    .join("");
  if (studyState.curricula.some((c) => c.id === current)) sel.value = current;
}

function populateElectivesSelect() {
  const sel = $("localElectiveQuickPick");
  if (!sel || !studyState.electives.length) return;
  sel.innerHTML =
    `<option value="">-- Chọn nhanh 1 môn tự chọn Phụ lục 1 (K2026) --</option>` +
    studyState.electives
      .map((e, i) => `<option value="${i}">${escapeHtml(e.code)} · ${escapeHtml(e.name)} (${e.credits} TC)</option>`)
      .join("");
}

async function previewCurriculum() {
  const program_id = $("studyProgram").value || "fit-cntt";
  const class_code = $("studyClassCode").value.trim();
  const params = new URLSearchParams({ program_id, class_code });
  const data = await api(`/api/study/preview?${params.toString()}`);
  studyState.courses = data.courses || [];
  studyState.currentSemester = data.detected.semester_number;
  $("studyCurrentSem").value = String(studyState.currentSemester);
  $("studyDetectedBadge").textContent = `${data.detected.academic_term} · Gợi ý HK${studyState.currentSemester} (K${String(data.detected.cohort_year).slice(-2)})`;
  renderStudyAll();
}

async function applyStudySetup() {
  const program_id = $("studyProgram").value || "fit-cntt";
  const class_code = $("studyClassCode").value.trim();
  const current_semester = Number($("studyCurrentSem").value) || 1;
  const target_gpa = Number($("studyTargetGpa").value) || 8.0;
  studyState.currentSemester = current_semester;
  studyState.targetGpa = target_gpa;

  if (!state.user) {
    await previewCurriculum();
    studyState.currentSemester = current_semester;
    $("studyCurrentSem").value = String(current_semester);
    renderStudyAll();
    showToast("Đã nạp CTĐT xem thử (đăng nhập để lưu bảng điểm lâu dài).");
    return;
  }

  const hasScores = studyState.courses.some((c) => c.score !== null && c.score !== undefined);
  let load_template = true;
  if (hasScores && studyState.profile && studyState.profile.program_id === program_id) {
    load_template = false; // Keep existing scores if user only changed class/semester/target
  } else if (hasScores) {
    load_template = confirm("Đổi ngành sẽ nạp lại danh sách môn của CTĐT mới. Bạn có muốn tiếp tục?");
  }

  try {
    const res = await api("/api/study/setup", {
      method: "POST",
      body: JSON.stringify({ program_id, class_code, current_semester, target_gpa, load_template }),
    });
    studyState.profile = res.profile;
    studyState.courses = res.courses || [];
    $("studyDetectedBadge").textContent = `${res.detected.academic_term} · Đang ở HK${res.profile.current_semester}`;
    renderStudyAll();
    showToast("Đã lưu thiết lập CTĐT & học kỳ hiện tại!");
  } catch (err) {
    showToast(err.message, true);
  }
}

function renderStudyAll() {
  renderSemesterPills();
  renderCoursesTable();
  recalcGpaSummary();
}

function renderSemesterPills() {
  const box = $("studySemPills");
  if (!box) return;
  const cur = studyState.currentSemester;
  const pills = [
    { id: "current", label: `HK đang học (HK${cur})` },
    { id: "all", label: "Tất cả 8 HK" },
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ id: String(n), label: `HK${n}` })),
  ];
  box.innerHTML = pills
    .map(
      (p) =>
        `<button class="sem-pill ${String(studyState.selectedSemFilter) === p.id ? "active" : ""}" data-sem-filter="${p.id}">${escapeHtml(p.label)}</button>`
    )
    .join("");
}

function getFilteredCourses() {
  if (studyState.selectedSemFilter === "all") return studyState.courses;
  const targetSem =
    studyState.selectedSemFilter === "current"
      ? studyState.currentSemester
      : Number(studyState.selectedSemFilter);
  return studyState.courses.filter((c) => Number(c.semester) === targetSem);
}

function renderCoursesTable() {
  const tbody = $("studyCoursesBody");
  if (!tbody) return;
  const rows = getFilteredCourses();
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-mini">Chưa có môn học nào trong học kỳ này. Bấm <b>+ Thêm môn</b> để bổ sung.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((c) => {
      const conv = score10To4AndLetter(c.score);
      const statusHtml =
        conv.passed === true
          ? `<span class="status-tag on">Đạt</span>`
          : conv.passed === false
          ? `<span class="status-tag err">Chưa đạt</span>`
          : `<span class="status-tag">Đang học</span>`;
      const scoreVal = c.score !== null && c.score !== undefined ? c.score : "";
      return `
        <tr>
          <td><b>HK${escapeHtml(c.semester)}</b></td>
          <td><code>${escapeHtml(c.code || "—")}</code></td>
          <td><b>${escapeHtml(c.name)}</b></td>
          <td>${escapeHtml(c.credits)}</td>
          <td>
            <input type="number" class="score-input" data-course-score="${escapeHtml(c.id)}"
                   min="0" max="10" step="0.1" placeholder="—" value="${escapeHtml(scoreVal)}" />
          </td>
          <td><b>${conv.letter}</b> ${conv.g4 !== null ? `<span class="muted-text">(${conv.g4.toFixed(1)})</span>` : ""}</td>
          <td>${statusHtml}</td>
          <td>
            <button class="link-btn danger" data-del-course="${escapeHtml(c.id)}" title="Xóa môn">✕</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function recalcGpaSummary() {
  const calc = (list) => {
    let w10 = 0, w4 = 0, tc = 0, passedTc = 0, count = 0;
    for (const c of list) {
      if (isNonGpaCourse(c)) continue;
      if (c.score === null || c.score === undefined || c.score === "") continue;
      const s = Number(c.score);
      const cr = Number(c.credits) || 0;
      if (isNaN(s) || cr <= 0) continue;
      const conv = score10To4AndLetter(s);
      w10 += s * cr;
      w4 += conv.g4 * cr;
      tc += cr;
      count += 1;
      if (conv.passed) passedTc += cr;
    }
    return {
      gpa10: tc > 0 ? w10 / tc : null,
      gpa4: tc > 0 ? w4 / tc : null,
      tc,
      passedTc,
      count,
    };
  };

  const viewStats = calc(getFilteredCourses());
  const allStats = calc(studyState.courses);
  const tableTc = studyState.courses
    .filter((c) => !isNonGpaCourse(c))
    .reduce((acc, c) => acc + (Number(c.credits) || 0), 0);
  const totalPlanCredits = Math.max(138, tableTc);

  $("gpaSem10").textContent = viewStats.gpa10 !== null ? viewStats.gpa10.toFixed(2) : "--";
  $("gpaSem4").textContent = viewStats.gpa4 !== null ? `Thang 4: ${viewStats.gpa4.toFixed(2)} (${viewStats.tc} TC)` : "Chưa nhập điểm HK này";

  $("gpaCpa10").textContent = allStats.gpa10 !== null ? allStats.gpa10.toFixed(2) : "--";
  $("gpaCpa4").textContent =
    allStats.gpa4 !== null
      ? `Thang 4: ${allStats.gpa4.toFixed(2)} · ${academicRank(allStats.gpa10)}`
      : "Chưa có điểm tích lũy";

  $("gpaCredits").textContent = `${allStats.passedTc}/${totalPlanCredits || 138}`;
  $("gpaCreditsSub").textContent = `Đã có điểm: ${allStats.count} môn (${allStats.tc} TC)`;

  const target = Number($("studyTargetGpa").value) || studyState.targetGpa || 8.0;
  const remainingTc = Math.max(0, totalPlanCredits - allStats.tc);
  if (allStats.tc === 0) {
    $("gpaGoalNeed").textContent = target.toFixed(2);
    $("gpaGoalSub").textContent = `Cần trung bình ≥ ${target.toFixed(2)} toàn khóa`;
  } else if (remainingTc === 0) {
    $("gpaGoalNeed").textContent = allStats.gpa10 >= target ? "Đạt!" : "Hoàn tất";
    $("gpaGoalSub").textContent = `Mục tiêu: ${target.toFixed(2)}`;
  } else {
    const needed = (target * totalPlanCredits - allStats.gpa10 * allStats.tc) / remainingTc;
    if (needed > 10) {
      $("gpaGoalNeed").textContent = ">10";
      $("gpaGoalSub").textContent = `Khó đạt ${target.toFixed(1)} với ${remainingTc} TC còn lại`;
    } else if (needed <= 0) {
      $("gpaGoalNeed").textContent = "Đã vượt!";
      $("gpaGoalSub").textContent = `Bạn đã vượt mục tiêu ${target.toFixed(1)}`;
    } else {
      $("gpaGoalNeed").textContent = needed.toFixed(2);
      $("gpaGoalSub").textContent = `Điểm TB cần đạt cho ${remainingTc} TC còn lại`;
    }
  }
}

// ---------- DRL Module ----------
function renderDrlCriteriaInputs() {
  const box = $("drlCriteriaList");
  if (!box || !studyState.drlCriteria.length) return;
  box.innerHTML = studyState.drlCriteria
    .map((cr) => {
      const val = studyState.drlValues[cr.key] ?? 0;
      return `
        <div class="drl-row">
          <div class="drl-row-top">
            <label for="drl_${cr.key}"><b>${escapeHtml(cr.title)}</b></label>
            <span class="drl-max-tag"><b id="drlVal_${cr.key}">${val}</b> / ${cr.max} điểm</span>
          </div>
          <small class="hint">${escapeHtml(cr.hint)}</small>
          <input type="range" id="drl_${cr.key}" data-drl-key="${cr.key}" min="0" max="${cr.max}" value="${val}" class="drl-slider" />
        </div>
      `;
    })
    .join("");
  updateLiveDrlScore();
}

function updateLiveDrlScore() {
  const v = studyState.drlValues;
  const total = Math.min(100, (v.c1 || 0) + (v.c2 || 0) + (v.c3 || 0) + (v.c4 || 0) + (v.c5 || 0));
  $("drlLiveTotal").textContent = String(total);
  const rank = drlRank(total);
  const pill = $("drlLiveRank");
  pill.textContent = rank;
  pill.className = `drl-rank-pill ${total >= 80 ? "good" : total >= 65 ? "fair" : "warn"}`;
}

function renderDrlHistory() {
  const box = $("drlHistoryList");
  if (!box) return;
  const list = studyState.drlHistory || [];
  if (!list.length) {
    $("drlAvgBadge").textContent = "TB: --";
    box.innerHTML = `<div class="empty-mini">Chưa có học kỳ nào được lưu.</div>`;
    return;
  }
  const avg = list.reduce((s, r) => s + r.total, 0) / list.length;
  $("drlAvgBadge").textContent = `TB: ${avg.toFixed(1)} (${drlRank(avg)})`;
  box.innerHTML = list
    .map(
      (r) => `
      <div class="drl-hist-item">
        <div>
          <b>${escapeHtml(r.term_name)}</b> · <span class="status-tag on">${r.total}/100 (${escapeHtml(r.rank_label)})</span>
          <div class="hint">TC1:${r.c1} · TC2:${r.c2} · TC3:${r.c3} · TC4:${r.c4} · TC5:${r.c5}${r.note ? ` · ${escapeHtml(r.note)}` : ""}</div>
        </div>
        <button class="link-btn danger" data-del-drl="${r.id}">Xóa</button>
      </div>
    `
    )
    .join("");
}

// ---------- Bind Study Events ----------
function bindStudyEvents() {
  // Hook into main tab switching
  document.querySelectorAll('.nav-tab[data-tab="study"]').forEach((btn) => {
    btn.addEventListener("click", () => initStudyTab());
  });

  // Sub-tabs (GPA vs DRL)
  document.querySelectorAll("[data-study-sub]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sub = btn.dataset.studySub;
      document.querySelectorAll("[data-study-sub]").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".study-sub-panel").forEach((p) => p.classList.toggle("active", p.id === `study-sub-${sub}`));
    });
  });

  $("btnStudyLogin").addEventListener("click", () => openAuthModal("login"));
  $("btnApplyStudySetup").addEventListener("click", applyStudySetup);
  $("studyClassCode").addEventListener("change", () => {
    if (!state.user) previewCurriculum();
  });
  $("studyTargetGpa").addEventListener("input", recalcGpaSummary);

  $("btnToggleImportUrl").addEventListener("click", () => {
    $("studyImportUrlBox").classList.toggle("hidden");
  });

  $("btnRunImportUrl").addEventListener("click", async () => {
    if (!state.user) return openAuthModal("login");
    const url = $("studyImportUrlInput").value.trim();
    if (!url) return showToast("Vui lòng dán URL trang CTĐT.", true);
    try {
      const res = await api("/api/study/import-url", { method: "POST", body: JSON.stringify({ url }) });
      studyState.courses = res.courses || [];
      renderStudyAll();
      showToast(`Đã nhập thành công ${res.count} môn học từ trang trường!`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $("studySemPills").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sem-filter]");
    if (!btn) return;
    studyState.selectedSemFilter = btn.dataset.semFilter;
    renderStudyAll();
  });

  $("btnOpenAddCourse").addEventListener("click", () => {
    $("addCourseBox").classList.remove("hidden");
    $("newCourseSem").value = String(
      studyState.selectedSemFilter === "current"
        ? studyState.currentSemester
        : studyState.selectedSemFilter === "all"
        ? 1
        : studyState.selectedSemFilter
    );
  });
  $("btnCancelAddCourse").addEventListener("click", () => $("addCourseBox").classList.add("hidden"));

  $("localElectiveQuickPick").addEventListener("change", (e) => {
    const idx = e.target.value;
    if (idx === "" || !studyState.electives.length) return;
    const item = studyState.electives[Number(idx)];
    if (item) {
      $("newCourseCode").value = item.code;
      $("newCourseName").value = `${item.name} [TC]`;
      $("newCourseCredits").value = String(item.credits);
    }
  });

  $("btnLocalExportStudy").addEventListener("click", () => {
    const backup = {
      version: 1,
      exported_at: new Date().toISOString(),
      studyProfile: studyState.profile || {
        programId: $("studyProgram").value,
        classCode: $("studyClassCode").value.trim(),
        currentSemester: Number($("studyCurrentSem").value) || 1,
        targetGpa: Number($("studyTargetGpa").value) || 8.0,
      },
      studyCourses: studyState.courses,
      drlHistory: studyState.drlHistory,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `newshub-study-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showToast("Đã xuất file sao lưu GPA & ĐRL!");
  });

  $("btnLocalImportStudy").addEventListener("click", () => $("localImportStudyFile").click());
  $("localImportStudyFile").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed.studyCourses)) {
        if (state.user) {
          const existingKeys = new Set(
            studyState.courses.map((x) => `${x.semester}|${(x.code || "").toUpperCase()}|${x.name}`)
          );
          for (const c of parsed.studyCourses) {
            const key = `${c.semester || 1}|${(c.code || "").toUpperCase()}|${c.name || "Môn học"}`;
            if (existingKeys.has(key)) continue;
            await api("/api/study/courses", {
              method: "POST",
              body: JSON.stringify({
                semester: c.semester || 1,
                code: c.code || "",
                name: c.name || "Môn học",
                credits: c.credits || 3,
                score: c.score ?? null,
              }),
            });
          }
        } else {
          studyState.courses = parsed.studyCourses;
        }
      }
      if (Array.isArray(parsed.drlHistory)) {
        if (state.user) {
          for (const d of parsed.drlHistory) {
            const term = d.term_name || d.term;
            if (!term) continue;
            await api("/api/study/drl", {
              method: "POST",
              body: JSON.stringify({
                term_name: term,
                c1: d.c1 ?? 16,
                c2: d.c2 ?? 25,
                c3: d.c3 ?? 15,
                c4: d.c4 ?? 20,
                c5: d.c5 ?? 5,
                note: d.note || "",
              }),
            });
          }
        } else {
          studyState.drlHistory = parsed.drlHistory;
          renderDrlHistory();
        }
      }
      if (state.user) await initStudyTab();
      else renderStudyAll();
      showToast("Đã khôi phục bảng điểm GPA & lịch sử ĐRL thành công!");
    } catch (_) {
      showToast("File sao lưu không hợp lệ.", true);
    }
    e.target.value = "";
  });

  $("addCourseForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      code: $("newCourseCode").value.trim(),
      name: $("newCourseName").value.trim(),
      semester: Number($("newCourseSem").value) || 1,
      credits: Number($("newCourseCredits").value) || 3,
    };
    if (!state.user) {
      studyState.courses.push({ id: `local-${Date.now()}`, ...payload, score: null });
      $("addCourseForm").reset();
      $("addCourseBox").classList.add("hidden");
      renderStudyAll();
      return;
    }
    try {
      const res = await api("/api/study/courses", { method: "POST", body: JSON.stringify(payload) });
      studyState.courses = res.courses || [];
      $("addCourseForm").reset();
      $("addCourseBox").classList.add("hidden");
      renderStudyAll();
      showToast("Đã thêm môn học!");
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Live score input & delete course
  let scoreTimer;
  $("studyCoursesBody").addEventListener("input", (e) => {
    const inp = e.target.closest("[data-course-score]");
    if (!inp) return;
    const cid = inp.dataset.courseScore;
    const raw = inp.value.trim();
    const val = raw === "" ? null : Number(raw);
    if (val !== null && (isNaN(val) || val < 0 || val > 10)) return;

    const course = studyState.courses.find((c) => String(c.id) === String(cid));
    if (course) {
      course.score = val;
      const tr = inp.closest("tr");
      const conv = score10To4AndLetter(val);
      if (tr) {
        tr.children[5].innerHTML = `<b>${conv.letter}</b> ${conv.g4 !== null ? `<span class="muted-text">(${conv.g4.toFixed(1)})</span>` : ""}`;
        tr.children[6].innerHTML =
          conv.passed === true
            ? `<span class="status-tag on">Đạt</span>`
            : conv.passed === false
            ? `<span class="status-tag err">Chưa đạt</span>`
            : `<span class="status-tag">Đang học</span>`;
      }
      recalcGpaSummary();
      if (state.user && !String(cid).startsWith("preview-")) {
        clearTimeout(scoreTimer);
        scoreTimer = setTimeout(() => {
          api(`/api/study/courses/${cid}`, { method: "PUT", body: JSON.stringify({ score: val }) }).catch(() => {});
        }, 400);
      }
    }
  });

  $("studyCoursesBody").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-del-course]");
    if (!btn) return;
    const cid = btn.dataset.delCourse;
    if (!state.user || String(cid).startsWith("preview-") || String(cid).startsWith("local-")) {
      studyState.courses = studyState.courses.filter((c) => String(c.id) !== String(cid));
      renderStudyAll();
      return;
    }
    try {
      const res = await api(`/api/study/courses/${cid}`, { method: "DELETE" });
      studyState.courses = res.courses || [];
      renderStudyAll();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // DRL Sliders & Save
  $("drlCriteriaList").addEventListener("input", (e) => {
    const slider = e.target.closest("[data-drl-key]");
    if (!slider) return;
    const k = slider.dataset.drlKey;
    const v = Number(slider.value) || 0;
    studyState.drlValues[k] = v;
    const lbl = $(`drlVal_${k}`);
    if (lbl) lbl.textContent = String(v);
    updateLiveDrlScore();
  });

  $("btnResetDrl").addEventListener("click", () => {
    studyState.drlValues = { c1: 16, c2: 25, c3: 15, c4: 20, c5: 5 };
    renderDrlCriteriaInputs();
  });

  $("btnSaveDrl").addEventListener("click", async () => {
    if (!state.user) {
      showToast("Đăng nhập để lưu lịch sử Điểm rèn luyện vào tài khoản.");
      openAuthModal("login");
      return;
    }
    const term_name = $("drlTermName").value.trim();
    if (!term_name) return showToast("Vui lòng nhập tên học kỳ.", true);
    try {
      const res = await api("/api/study/drl", {
        method: "POST",
        body: JSON.stringify({
          term_name,
          ...studyState.drlValues,
          note: $("drlNote").value.trim(),
        }),
      });
      studyState.drlHistory = res.drl || [];
      renderDrlHistory();
      showToast(`Đã lưu ĐRL ${term_name}: ${res.saved.total}/100 (${res.saved.rank_label})!`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $("drlHistoryList").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-del-drl]");
    if (!btn) return;
    try {
      const res = await api(`/api/study/drl/${btn.dataset.delDrl}`, { method: "DELETE" });
      studyState.drlHistory = res.drl || [];
      renderDrlHistory();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

document.addEventListener("DOMContentLoaded", bindStudyEvents);
