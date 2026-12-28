/* ==========================================================================
   HCMUS RPG — Phase 3 UI Manager
   - Zone Banner, Minimap [M], Full Map [B], Audio Sliders [P]
   - 10-Faculty Starter Picker Modal (Live pixel monster sprites!)
   - Quest Log Modal [Q / Tab] & Live Trainer Status Strip
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.UI = (() => {
  const $ = (id) => document.getElementById(id);
  const Audio = window.HCMUSGame.AudioManager;
  const MD = window.HCMUSGame.MonsterData;
  const SM = window.HCMUSGame.SpritesMonsters;
  const Quests = window.HCMUSGame.Quests;

  let zoneHideTimer = null;
  let selectedStarterId = "bytefox";
  let starterAnimFrame = null;
  let onStarterPickedCb = null;

  function showZoneBanner(name, sub) {
    const el = $("zoneBanner");
    if (!el) return;
    $("zoneBannerTitle").textContent = name;
    $("zoneBannerSub").textContent = sub || "";
    el.classList.remove("hidden");
    el.classList.add("show");
    Audio.sfx.zoneChime();
    clearTimeout(zoneHideTimer);
    zoneHideTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  function setPassiveHint(text) {
    if (window.HCMUSGame.DialogueSystem.isOpen()) return;
    $("dialogueSpeaker").textContent = "ĐH KHTN · CƠ SỞ 2";
    $("dialogueText").textContent = text;
    $("dialogueCursor").classList.add("hidden");
  }

  function setInteractPrompt(label) {
    const el = $("interactHint");
    if (!el) return;
    if (label) {
      el.innerHTML = `Nhấn <b>SPACE / E</b> · ${label}`;
      el.classList.remove("hidden");
    } else {
      el.classList.add("hidden");
    }
  }

  function syncTrainerHud(gs) {
    const lead = gs.party[0];
    $("hudFacultyText").textContent = lead ? MD.SPECIES[lead.speciesId].facultyName : "Chưa chọn Khoa (vào Nhà Điều Hành!)";
    $("hudStarterText").textContent = lead ? `${lead.name} · Lv.${lead.level} (${lead.hp}/${lead.maxHp} HP)` : "Chưa có Linh thú Khởi đầu";
    $("hudBagSummary").textContent = `💰 ${gs.coins} Xu · 🔴 ${gs.bag.campus_ball + gs.bag.super_ball} Bóng · 🏆 ${gs.badges.length} Huy hiệu`;
    $("questStripText").textContent = Quests.getActiveObjective(gs);
  }

  // ---------- 10-FACULTY STARTER PICKER MODAL ----------
  function renderStarterDetail(speciesId) {
    selectedStarterId = speciesId;
    const sp = MD.SPECIES[speciesId];
    if (!sp) return;

    document.querySelectorAll(".faculty-starter-card").forEach((el) => {
      el.classList.toggle("selected", el.dataset.spId === speciesId);
    });

    $("starterDetailFaculty").textContent = sp.facultyName;
    $("starterDetailName").textContent = sp.name;
    $("starterDetailTypes").innerHTML = sp.types
      .map((t) => `<span class="el-badge" style="background:${MD.TYPES[t].bg};border-color:${MD.TYPES[t].color}">${MD.TYPES[t].name}</span>`)
      .join("");
    $("starterDetailDesc").textContent = sp.desc;

    const stats = [
      ["HP", sp.base.hp, "#22c55e"],
      ["Tấn công", sp.base.atk, "#ef4444"],
      ["Phòng thủ", sp.base.def, "#38bdf8"],
      ["Tốc độ", sp.base.spd, "#eab308"],
    ];
    $("starterDetailStats").innerHTML = stats
      .map(
        ([lbl, val, col]) => `
        <div class="stat-row">
          <span>${lbl}</span>
          <div class="stat-bar"><div style="width:${Math.min(100, val)}%;background:${col}"></div></div>
          <b>${val}</b>
        </div>`
      )
      .join("");
  }

  function openStarterPicker(onPick) {
    onStarterPickedCb = onPick;
    const grid = $("facultyStarterGrid");
    grid.innerHTML = MD.STARTER_LIST.map((sp) => {
      const tHtml = sp.types
        .map((t) => `<span class="el-mini" style="background:${MD.TYPES[t].bg}">${MD.TYPES[t].name}</span>`)
        .join("");
      return `
        <button class="faculty-starter-card" data-sp-id="${sp.id}">
          <canvas class="starter-mini-cv" width="56" height="56" data-mini-sp="${sp.id}"></canvas>
          <div class="fsc-info">
            <div class="fsc-fac">${sp.facultyName}</div>
            <div class="fsc-name">${sp.name}</div>
            <div class="fsc-types">${tHtml}</div>
          </div>
        </button>`;
    }).join("");

    // Draw crisp static thumbnails for all 10 faculty starters
    grid.querySelectorAll("canvas[data-mini-sp]").forEach((cv) => {
      const c2 = cv.getContext("2d");
      c2.imageSmoothingEnabled = false;
      SM.drawMonster(c2, cv.dataset.miniSp, 28, 30, 1.55, 0.4);
    });

    renderStarterDetail(selectedStarterId);
    $("starterModal").classList.remove("hidden");
    Audio.sfx.uiConfirm();

    // Live animated big preview canvas for selected Faculty Starter!
    let t = 0;
    const prevCv = $("starterPreviewCanvas");
    const pCtx = prevCv.getContext("2d");
    pCtx.imageSmoothingEnabled = false;
    const animatePreview = () => {
      if ($("starterModal").classList.contains("hidden")) return;
      t += 0.03;
      pCtx.clearRect(0, 0, prevCv.width, prevCv.height);
      const g = pCtx.createRadialGradient(56, 62, 8, 56, 62, 56);
      g.addColorStop(0, "rgba(56, 189, 248, 0.35)");
      g.addColorStop(1, "rgba(15, 23, 42, 0.1)");
      pCtx.fillStyle = g;
      pCtx.fillRect(0, 0, prevCv.width, prevCv.height);
      SM.drawMonster(pCtx, selectedStarterId, 56, 60, 2.8, t);
      starterAnimFrame = requestAnimationFrame(animatePreview);
    };
    if (starterAnimFrame) cancelAnimationFrame(starterAnimFrame);
    animatePreview();
  }

  function closeStarterPicker() {
    $("starterModal").classList.add("hidden");
    if (starterAnimFrame) { cancelAnimationFrame(starterAnimFrame); starterAnimFrame = null; }
  }

  // ---------- QUEST LOG MODAL [Q / TAB] ----------
  function renderQuestLog(gs) {
    const list = $("questLogList");
    const order = ["q1_starter", "q2_park", "q3_gym", "sq_treasures"];
    list.innerHTML = order
      .map((qid) => {
        const def = Quests.QUEST_DEFS[qid];
        const st = gs.quests[qid] || "locked";
        const badge =
          st === "done" ? `<span class="q-badge done">✓ Đã hoàn thành</span>`
          : st === "ready" ? `<span class="q-badge ready">? Chờ trả nhiệm vụ</span>`
          : st === "active" ? `<span class="q-badge active">! Đang thực hiện</span>`
          : `<span class="q-badge locked">🔒 Chưa mở</span>`;
        return `
          <div class="quest-item ${st}">
            <div class="quest-item-head">
              <b>${def.title}</b>
              ${badge}
            </div>
            <p>${def.desc}</p>
            <div class="quest-reward">🎁 Phần thưởng: ${def.reward}</div>
          </div>`;
      })
      .join("");
  }

  function toggleQuestModal(gs) {
    const m = $("questModal");
    if (!m) return;
    m.classList.toggle("hidden");
    Audio.sfx.uiMove();
    if (!m.classList.contains("hidden")) renderQuestLog(gs);
  }

  function toggleMinimap() {
    const card = $("minimapCard");
    if (!card) return;
    card.classList.toggle("hidden");
    Audio.sfx.uiMove();
  }

  function toggleFullMap() {
    const m = $("campusMapModal");
    if (!m) return false;
    m.classList.toggle("hidden");
    Audio.sfx.uiMove();
    return !m.classList.contains("hidden");
  }

  function toggleAudioModal() {
    const m = $("audioModal");
    if (!m) return;
    m.classList.toggle("hidden");
    Audio.sfx.uiMove();
  }

  function bindAllControls(getGameState) {
    const syncMuteBtn = () => {
      const muted = Audio.getVolumes().muted;
      $("btnQuickMute").textContent = muted ? "🔇 Tắt tiếng" : "🔊 Âm thanh";
      $("btnQuickMute").classList.toggle("audio-on", !muted);
    };

    $("volMaster").addEventListener("input", (e) => {
      $("volMasterVal").textContent = `${e.target.value}%`;
      Audio.setVolumes({ master: Number(e.target.value) / 100 });
    });
    $("volBgm").addEventListener("input", (e) => {
      $("volBgmVal").textContent = `${e.target.value}%`;
      Audio.setVolumes({ bgm: Number(e.target.value) / 100 });
    });
    $("volSfx").addEventListener("input", (e) => {
      $("volSfxVal").textContent = `${e.target.value}%`;
      Audio.setVolumes({ sfx: Number(e.target.value) / 100 });
    });
    $("btnQuickMute").addEventListener("click", () => { Audio.ensureContext(); Audio.toggleMute(); syncMuteBtn(); });
    $("btnAudioSettings").addEventListener("click", toggleAudioModal);
    $("btnCloseAudioModal").addEventListener("click", toggleAudioModal);
    syncMuteBtn();

    $("btnQuestLog").addEventListener("click", () => toggleQuestModal(getGameState()));
    $("btnCloseQuestModal").addEventListener("click", () => toggleQuestModal(getGameState()));

    $("facultyStarterGrid").addEventListener("click", (e) => {
      const card = e.target.closest(".faculty-starter-card");
      if (!card) return;
      Audio.sfx.uiMove();
      renderStarterDetail(card.dataset.spId);
    });

    $("btnConfirmStarter").addEventListener("click", () => {
      const picked = selectedStarterId;
      closeStarterPicker();
      if (onStarterPickedCb) onStarterPickedCb(picked);
    });
    $("btnCancelStarter").addEventListener("click", () => {
      Audio.sfx.uiCancel();
      closeStarterPicker();
    });
  }

  return {
    showZoneBanner,
    setPassiveHint,
    setInteractPrompt,
    syncTrainerHud,
    openStarterPicker,
    closeStarterPicker,
    toggleQuestModal,
    toggleMinimap,
    toggleFullMap,
    toggleAudioModal,
    bindAllControls,
  };
})();
