/* ==========================================================================
   HCMUS RPG — Phase 4 Complete UI Manager
   - Zone Banner, Minimap [M], Full Map [B], Audio & Save Settings [P]
   - 10-Faculty Starter Picker Modal (Live pixel monster sprites!)
   - Quest Log [Q/Tab], Canteen Shop, Party & Bag [T], Monsterdex 16 Species [X]
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.UI = (() => {
  const $ = (id) => document.getElementById(id);
  const Audio = window.HCMUSGame.AudioManager;
  const MD = window.HCMUSGame.MonsterData;
  const SM = window.HCMUSGame.SpritesMonsters;
  const Quests = window.HCMUSGame.Quests;
  const BS = window.HCMUSGame.BattleSystem;

  let zoneHideTimer = null;
  let selectedStarterId = "fitbot";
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
    $("hudStarterText").textContent = lead
      ? `${lead.name} · Lv.${lead.level} (${Math.ceil(lead.hp)}/${lead.maxHp} HP) · Đội ${gs.party.length}/6`
      : "Chưa có Linh thú Khởi đầu";
    $("hudBagSummary").textContent = `💰 ${gs.coins} Xu · 🔴 ${gs.bag.campus_ball + gs.bag.super_ball} Bóng · 🏆 ${gs.badges.length} Huy hiệu · 📖 ${gs.dexCaught.length}/16`;
    $("questStripText").textContent = Quests.getActiveObjective(gs);
    const gBtn = $("btnToggleGender");
    if (gBtn) {
      const isGirl = gs.playerGender === "female";
      gBtn.textContent = isGirl ? "👩 Nữ · Polo Đỏ" : "👤 Nam · Trắng";
      gBtn.classList.toggle("is-male", !isGirl);
    }
    const nhBtn = $("btnToggleNewsHubTest");
    if (nhBtn) {
      nhBtn.textContent = gs.hasNewsHub ? "📱 NewsHub: Đang trang bị (Tắt để test)" : "📱 NewsHub: Chưa trang bị (Bật để test)";
    }
    const rmNhBtn = $("btnRematchToggleNh");
    if (rmNhBtn) {
      rmNhBtn.textContent = gs.hasNewsHub ? "📱 NewsHub: Đang trang bị (Bấm để tắt)" : "📱 NewsHub: Chưa trang bị (Bấm để bật)";
    }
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
          <canvas class="starter-mini-cv" width="96" height="96" data-mini-sp="${sp.id}"></canvas>
          <div class="fsc-info">
            <div class="fsc-fac">${sp.facultyName}</div>
            <div class="fsc-name">${sp.name}</div>
            <div class="fsc-types">${tHtml}</div>
          </div>
        </button>`;
    }).join("");

    grid.querySelectorAll("canvas[data-mini-sp]").forEach((cv) => {
      const c2 = cv.getContext("2d");
      c2.imageSmoothingEnabled = false;
      SM.drawMonster(c2, cv.dataset.miniSp, 48, 50, 2.55, 0.4);
    });

    renderStarterDetail(selectedStarterId);
    $("starterModal").classList.remove("hidden");
    Audio.sfx.uiConfirm();

    let t = 0;
    const prevCv = $("starterPreviewCanvas");
    const pCtx = prevCv.getContext("2d");
    pCtx.imageSmoothingEnabled = false;
    const animatePreview = () => {
      if ($("starterModal").classList.contains("hidden")) return;
      t += 0.03;
      pCtx.clearRect(0, 0, prevCv.width, prevCv.height);
      const g = pCtx.createRadialGradient(112, 120, 16, 112, 120, 110);
      g.addColorStop(0, "rgba(56, 189, 248, 0.35)");
      g.addColorStop(1, "rgba(15, 23, 42, 0.1)");
      pCtx.fillStyle = g;
      pCtx.fillRect(0, 0, prevCv.width, prevCv.height);
      SM.drawMonster(pCtx, selectedStarterId, 112, 118, 5.4, t);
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

  // ---------- CANTEEN SHOP MODAL (Nhà Văn Hóa Sinh Viên) ----------
  function renderShop(gs) {
    $("shopCoinsVal").textContent = `💰 ${gs.coins} Xu Campus`;
    $("shopItemList").innerHTML = BS.SHOP_ITEMS.map((it) => {
      const owned = gs.bag[it.id] || 0;
      const canBuy = gs.coins >= it.price;
      return `
        <div class="shop-row">
          <div class="shop-info">
            <div class="shop-title">${it.icon} <b>${it.name}</b> <span class="shop-owned">(Đang có: ×${owned})</span></div>
            <p>${it.desc}</p>
          </div>
          <button class="cmd-btn shop-buy-btn" data-buy-id="${it.id}" ${canBuy ? "" : "disabled"}>Mua · ${it.price} Xu</button>
        </div>`;
    }).join("");
  }

  function openShopModal(gs) {
    renderShop(gs);
    $("shopModal").classList.remove("hidden");
    Audio.sfx.uiConfirm();
  }

  function closeShopModal() {
    $("shopModal").classList.add("hidden");
  }

  // ---------- PARTY & BAG MODAL [T] ----------
  function renderPartyModal(gs) {
    const bag = gs.bag;
    $("partyBagStrip").innerHTML = `
      <span>💰 <b>${gs.coins}</b> Xu</span>
      <span>🔴 Bóng: <b>${bag.campus_ball}</b></span>
      <span>🔵 Siêu Bóng: <b>${bag.super_ball}</b></span>
      <span>🧋 Trà Sữa: <b>${bag.potion}</b></span>
      <span>⚡ Siêu Thuốc: <b>${bag.super_potion}</b></span>
      <span>🧪 Giải Độc: <b>${bag.antidote}</b></span>
    `;
    if (!gs.party.length) {
      $("partyList").innerHTML = `<div class="empty-msg">Bạn chưa có Linh thú nào! Hãy vào Nhà Điều Hành gặp Giáo Sư để chọn Khoa &amp; nhận Linh thú Khởi đầu.</div>`;
    } else {
      $("partyList").innerHTML = gs.party
        .map((m, idx) => {
          const hpPct = Math.round((m.hp / Math.max(1, m.maxHp)) * 100);
          const hpClass = hpPct > 50 ? "hp-high" : hpPct > 20 ? "hp-mid" : "hp-low";
          const types = m.types.map((t) => `<span class="el-mini" style="background:${MD.TYPES[t].bg}">${MD.TYPES[t].name}</span>`).join("");
          const canHeal = m.hp < m.maxHp && (bag.potion > 0 || bag.super_potion > 0);
          return `
            <div class="party-card ${idx === 0 ? "lead" : ""}">
              <canvas class="party-cv" width="112" height="112" data-party-sp="${m.speciesId}"></canvas>
              <div class="party-info">
                <div class="party-head">
                  <b>${idx === 0 ? "⭐ " : ""}${m.name}</b>
                  <span class="party-lv">Lv.${m.level}</span>
                  <div class="party-types">${types}</div>
                </div>
                <div class="party-hp-line">
                  <div class="mini-hp-track"><div class="mini-hp-fill ${hpClass}" style="width:${hpPct}%"></div></div>
                  <span>HP ${Math.ceil(m.hp)}/${m.maxHp} · XP ${m.xp}/${m.nextXp}</span>
                </div>
                <div class="party-moves">${m.moves.map((mv) => `${mv.name} (${mv.curPp}/${mv.pp})`).join(" · ")}</div>
              </div>
              <div class="party-actions">
                ${idx > 0 ? `<button class="mini-key" data-set-lead="${idx}">Đặt Chủ lực</button>` : `<span class="lead-badge">CHỦ LỰC</span>`}
                ${canHeal ? `<button class="mini-key heal-btn" data-heal-idx="${idx}">🧋 Hồi HP</button>` : ""}
              </div>
            </div>`;
        })
        .join("");
      $("partyList").querySelectorAll("canvas[data-party-sp]").forEach((cv) => {
        const c2 = cv.getContext("2d");
        c2.imageSmoothingEnabled = false;
        SM.drawMonster(c2, cv.dataset.partySp, 56, 60, 3.0, 0.3);
      });
    }
    const boxCount = (gs.pcBox || []).length;
    $("pcBoxInfo").textContent = boxCount > 0 ? `💻 Kho Lab Giáo Sư hiện đang lưu giữ thêm ${boxCount} Linh thú đã thu phục.` : `🏆 Huy hiệu: ${gs.badges.length ? gs.badges.join(", ") : "Chưa có (Thách đấu Nhà Thể Dục!)"}`;
  }

  function togglePartyModal(gs) {
    const m = $("partyModal");
    if (!m) return;
    m.classList.toggle("hidden");
    Audio.sfx.uiMove();
    if (!m.classList.contains("hidden")) renderPartyModal(gs);
  }

  // ---------- MONSTERDEX MODAL [X] (ALL 16 SPECIES!) ----------
  function renderDexModal(gs) {
    const allSp = Object.values(MD.SPECIES).sort((a, b) => a.dexNo - b.dexNo);
    $("dexProgressText").textContent = `Đã gặp: ${gs.dexSeen.length}/16 · Đã thu phục: ${gs.dexCaught.length}/16`;
    $("dexGrid").innerHTML = allSp
      .map((sp) => {
        const seen = gs.dexSeen.includes(sp.id);
        const caught = gs.dexCaught.includes(sp.id);
        const tHtml = seen ? sp.types.map((t) => `<span class="el-mini" style="background:${MD.TYPES[t].bg}">${MD.TYPES[t].name}</span>`).join("") : `<span class="el-mini" style="background:#334155">???</span>`;
        return `
          <div class="dex-card ${caught ? "caught" : seen ? "seen" : "unknown"}">
            <div class="dex-top">
              <span class="dex-no">#${String(sp.dexNo).padStart(2, "0")}</span>
              <span class="dex-status">${caught ? "★ Đã bắt" : seen ? "👁️ Đã gặp" : "🔒 Ẩn"}</span>
            </div>
            <canvas class="dex-cv ${seen ? "" : "silhouette"}" width="128" height="128" data-dex-sp="${sp.id}"></canvas>
            <div class="dex-name">${seen ? sp.name : "???"}</div>
            <div class="dex-types">${tHtml}</div>
            <p class="dex-desc">${seen ? (sp.facultyName || sp.habitat || sp.desc) : "Khám phá Công viên E–F, Nhà Xe hoặc Phòng Lab để khám phá loài này!"}</p>
          </div>`;
      })
      .join("");

    $("dexGrid").querySelectorAll("canvas[data-dex-sp]").forEach((cv) => {
      const c2 = cv.getContext("2d");
      c2.imageSmoothingEnabled = false;
      SM.drawMonster(c2, cv.dataset.dexSp, 64, 68, 3.4, 0.2);
    });
  }

  function toggleDexModal(gs) {
    const m = $("dexModal");
    if (!m) return;
    m.classList.toggle("hidden");
    Audio.sfx.uiMove();
    if (!m.classList.contains("hidden")) renderDexModal(gs);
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

  function openMentorStage(variant = "male") {
    const ov = $("mentorStageOverlay");
    const st = $("screenStage");
    const img = $("nhMentorImg");
    const tag = $("mentorStageTag");
    if (img) img.src = variant === "girl" ? "./assets/mentor_girl_maroon.png" : "./assets/newshub_mentor.png";
    if (tag) {
      tag.textContent = variant === "girl"
        ? "🎓 CHỊ TIỀN BỐI ĐH KHTN · ÁO POLO ĐỎ · NEWSHUB"
        : "🎓 TIỀN BỐI ĐH KHTN · HCMUS · NEWSHUB";
    }
    if (ov) ov.classList.remove("hidden");
    if (st) st.classList.add("mentor-active");
    Audio.sfx.zoneChime();
  }

  function closeMentorStage() {
    const ov = $("mentorStageOverlay");
    const st = $("screenStage");
    if (ov) ov.classList.add("hidden");
    if (st) st.classList.remove("mentor-active");
  }

  function toggleAudioModal() {
    const m = $("audioModal");
    if (!m) return;
    m.classList.toggle("hidden");
    $("saveStatusMsg").textContent = "";
    Audio.sfx.uiMove();
  }

  function toggleBossRematchModal(gs) {
    const m = $("bossRematchModal");
    if (!m) return;
    m.classList.toggle("hidden");
    Audio.sfx.uiMove();
    if (!m.classList.contains("hidden") && gs) syncTrainerHud(gs);
  }

  function bindAllControls(getGameState, hooks = {}) {
    const syncMuteBtn = () => {
      const muted = Audio.getVolumes().muted;
      $("btnQuickMute").textContent = muted ? "🔇" : "🔊";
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
    $("btnPartyModal").addEventListener("click", () => togglePartyModal(getGameState()));
    $("btnClosePartyModal").addEventListener("click", () => togglePartyModal(getGameState()));
    $("btnDexModal").addEventListener("click", () => toggleDexModal(getGameState()));
    $("btnCloseDexModal").addEventListener("click", () => toggleDexModal(getGameState()));
    $("btnCloseShopModal").addEventListener("click", closeShopModal);
    $("btnToggleGender").addEventListener("click", () => {
      Audio.sfx.uiConfirm();
      if (hooks.onToggleGender) hooks.onToggleGender();
    });
    $("btnBossRematch").addEventListener("click", () => toggleBossRematchModal(getGameState()));
    $("btnCloseBossRematch").addEventListener("click", () => toggleBossRematchModal(getGameState()));
    $("btnFightBoss1").addEventListener("click", () => {
      $("bossRematchModal").classList.add("hidden");
      Audio.sfx.uiConfirm();
      if (hooks.onRematchBoss1) hooks.onRematchBoss1();
    });
    $("btnFightBoss2").addEventListener("click", () => {
      $("bossRematchModal").classList.add("hidden");
      Audio.sfx.uiConfirm();
      if (hooks.onRematchBoss2) hooks.onRematchBoss2();
    });
    $("btnRematchToggleNh").addEventListener("click", () => {
      const gs = getGameState();
      gs.hasNewsHub = !gs.hasNewsHub;
      Audio.sfx.uiConfirm();
      if (hooks.onSave) hooks.onSave();
    });
    $("btnToggleNewsHubTest").addEventListener("click", () => {
      const gs = getGameState();
      gs.hasNewsHub = !gs.hasNewsHub;
      Audio.sfx.uiConfirm();
      if (hooks.onSave) hooks.onSave();
      $("saveStatusMsg").textContent = gs.hasNewsHub
        ? "📱 Đã BẬT trang bị NewsHub trên người (sẽ phá xích Boss 1 & dựng Khiên Tín chỉ chặn Hội Tụ Sát Thương Boss 2)!"
        : "🔒 Đã TẮT NewsHub trên người (lượt đánh Boss 1/Boss 2 tiếp theo sẽ chạy cutscene chưa có NewsHub)!";
    });

    // Manual Save & Reset Save buttons inside Settings [P]
    $("btnManualSave").addEventListener("click", () => {
      if (hooks.onSave) hooks.onSave();
      Audio.sfx.uiConfirm();
      $("saveStatusMsg").textContent = "✅ Đã lưu toàn bộ tiến độ, đội hình, túi đồ & vị trí vào trình duyệt!";
    });
    $("btnResetSave").addEventListener("click", () => {
      if (!window.confirm("Bạn chắc chắn muốn xóa dữ liệu lưu hiện tại và bắt đầu hành trình mới từ đầu?")) return;
      if (hooks.onReset) hooks.onReset();
    });

    // Shop Buy Delegation
    $("shopItemList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-buy-id]");
      if (!btn || btn.disabled) return;
      const gs = getGameState();
      const item = BS.SHOP_ITEMS.find((i) => i.id === btn.dataset.buyId);
      if (!item || gs.coins < item.price) return;
      gs.coins -= item.price;
      gs.bag[item.id] = (gs.bag[item.id] || 0) + 1;
      Audio.sfx.uiConfirm();
      if (hooks.onSave) hooks.onSave();
      renderShop(gs);
    });

    // Party Reorder & Out-of-Battle Heal
    $("partyList").addEventListener("click", (e) => {
      const leadBtn = e.target.closest("[data-set-lead]");
      const healBtn = e.target.closest("[data-heal-idx]");
      const gs = getGameState();
      if (leadBtn) {
        const idx = Number(leadBtn.dataset.setLead);
        if (idx > 0 && idx < gs.party.length) {
          const [picked] = gs.party.splice(idx, 1);
          gs.party.unshift(picked);
          Audio.sfx.uiConfirm();
          if (hooks.onSave) hooks.onSave();
          renderPartyModal(gs);
        }
      } else if (healBtn) {
        const idx = Number(healBtn.dataset.healIdx);
        const mon = gs.party[idx];
        if (!mon) return;
        if (gs.bag.potion > 0) { gs.bag.potion -= 1; mon.hp = Math.min(mon.maxHp, mon.hp + 35); }
        else if (gs.bag.super_potion > 0) { gs.bag.super_potion -= 1; mon.hp = Math.min(mon.maxHp, mon.hp + 80); }
        else return;
        Audio.sfx.healJingle();
        if (hooks.onSave) hooks.onSave();
        renderPartyModal(gs);
      }
    });

    // Starter Picker Delegation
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
    openShopModal,
    closeShopModal,
    openMentorStage,
    closeMentorStage,
    toggleQuestModal,
    togglePartyModal,
    toggleDexModal,
    toggleMinimap,
    toggleFullMap,
    toggleAudioModal,
    toggleBossRematchModal,
    bindAllControls,
  };
})();
