/* ==========================================================================
   HCMUS RPG — Phase 4: Complete Pokémon-Style Battle & Capture Engine
   - Wild Encounters (by Habitat), Gym Trainers, Gym Leader, & 2 Story Bosses:
       * Boss 1: DRL-METAGOLEM -> MEGA DRL-TITAN X (Mục 6 + HP Cap Lock + Information Incursion!)
       * Boss 2: GPA-PHANTOM REAPER (Ghost/Dark + Curse + HP Drain)
   - 60 FPS Canvas Battle Juice: Idle bob, attack lunge, hit-stop, hit-flash,
     screen shake, faint drop, elemental VFX per type, 3-shake Pokéball arc!
   - Smooth HP bar (Green -> Yellow -> Red) & XP bar + Level-Up + 4 Commands
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.BattleSystem = (() => {
  const $ = (id) => document.getElementById(id);
  const MD = window.HCMUSGame.MonsterData;
  const SM = window.HCMUSGame.SpritesMonsters;
  const SC = window.HCMUSGame.SpritesChars;
  const CS = window.HCMUSGame.BattleCutscenes;
  const Audio = window.HCMUSGame.AudioManager;

  const SHOP_ITEMS = [
    { id: "campus_ball",  name: "Bóng Thu Phục",         icon: "🔴", price: 100, desc: "Bóng chuẩn Campus dùng thu phục quái hoang dã (Tỉ lệ ×1.0)." },
    { id: "super_ball",   name: "Siêu Bóng Campus",      icon: "🔵", price: 250, desc: "Bóng cao cấp tăng mạnh tỉ lệ bắt thành công (×1.65)." },
    { id: "potion",       name: "Trà Sữa Hồi Máu",       icon: "🧋", price: 80,  desc: "Hồi ngay +35 HP cho Linh thú đang chiến đấu." },
    { id: "super_potion", name: "Siêu Thuốc Hồi Máu",    icon: "⚡", price: 180, desc: "Hồi ngay +80 HP cho Linh thú đang chiến đấu." },
    { id: "antidote",     name: "Thuốc Giải Trạng Thái", icon: "🧪", price: 90,  desc: "Xóa Choáng / Lú / Nguyền & gỡ khóa trần HP của Boss ĐRL." },
  ];

  let b = null; // Active battle runtime state
  let rafId = null;
  let lastTs = 0;

  function sleep(ms) {
    return new Promise((res) => setTimeout(res, ms));
  }

  function isActive() {
    return Boolean(b && b.active);
  }

  function getActivePlayerMon() {
    return b.studentMode ? b.studentFighter : b.gameState.party[b.playerIdx];
  }

  function getActiveEnemyMon() {
    return b.enemyParty[b.enemyIdx];
  }

  // ---------- Status & Stat Helpers ----------
  function ensureRuntimeFields(mon) {
    if (mon.hpCap === undefined || mon.hpCap > mon.maxHp) mon.hpCap = mon.maxHp;
    if (mon.status === undefined) mon.status = null;
    if (mon.shield === undefined) mon.shield = false;
  }

  function levelUpCheck(mon) {
    const logs = [];
    while (mon.xp >= mon.nextXp && mon.level < 50) {
      mon.xp -= mon.nextXp;
      mon.level += 1;
      const sp = MD.SPECIES[mon.speciesId];
      const oldMax = mon.maxHp;
      mon.maxHp = Math.floor((sp.base.hp * 2 * mon.level) / 50) + mon.level + 22;
      mon.hpCap = mon.maxHp;
      mon.hp = Math.min(mon.maxHp, mon.hp + (mon.maxHp - oldMax) + 4);
      mon.atk = Math.floor((sp.base.atk * 2 * mon.level) / 50) + 10;
      mon.def = Math.floor((sp.base.def * 2 * mon.level) / 50) + 10;
      mon.spd = Math.floor((sp.base.spd * 2 * mon.level) / 50) + 10;
      mon.nextXp = mon.level * mon.level * 14;
      logs.push(`⭐ ${mon.name} đã LÊN CẤP Lv.${mon.level}! (HP ${mon.maxHp} · ATK ${mon.atk} · DEF ${mon.def})`);
    }
    return logs;
  }

  // ---------- Typewriter Battle Log ----------
  async function say(msg, pauseMs = 900) {
    if (!b || !b.active) return;
    const el = $("battleLogText");
    el.textContent = "";
    for (let i = 1; i <= msg.length; i++) {
      if (!b || !b.active) return;
      el.textContent = msg.slice(0, i);
      if (i % 4 === 0) Audio.sfx.blipNpc();
      await sleep(16);
    }
    await sleep(pauseMs);
  }

  // ---------- HUD Synchronization (Smooth Animated Bars!) ----------
  function syncHud(instant = false) {
    if (!b) return;
    const pm = getActivePlayerMon();
    const em = getActiveEnemyMon();
    if (!pm || !em) return;

    if (instant) {
      b.dispPlayerHp = pm.hp;
      b.dispEnemyHp = em.hp;
      b.dispPlayerXp = pm.xp;
    }

    $("bEnemyName").textContent = em.isMega ? "MEGA CODEX ĐRL-X" : em.name;
    $("bEnemyLv").textContent = `Lv.${em.level}`;
    $("bEnemyTypes").innerHTML = em.types
      .map((t) => `<span class="el-mini" style="background:${MD.TYPES[t].bg}">${MD.TYPES[t].name}</span>`)
      .join("") + (em.isMega ? `<span class="el-mini mega-tag">MEGA</span>` : "");
    $("bEnemyHpText").textContent = `${Math.max(0, Math.ceil(em.hp))}/${em.maxHp}`;

    $("bPlayerName").textContent = pm.name;
    $("bPlayerLv").textContent = b.studentMode ? (b.studentType === "drl" ? "ĐRL 2026" : "GPA 4.0") : `Lv.${pm.level}`;
    const statusLabel =
      pm.status === "confused" ? "🌀 Lú Quy Chế"
      : pm.status === "stunned" ? "⚡ Choáng Tin"
      : pm.status === "cursed" ? "👻 Ám Deadline"
      : "";
    const chainBadge = em.isMega && b.studentMode && b.newsHubTurns <= 0 ? "⛓️ Xích trói " : "";
    const nhBadge = b.newsHubTurns > 0
      ? `📱 NewsHub (${b.newsHubTurns}) `
      : (b.studentMode && b.gameState.hasNewsHub ? "📱 Trang bị NewsHub " : "");
    $("bPlayerStatus").textContent = chainBadge + nhBadge + (pm.shield ? (b.studentMode ? "🛡️ Khiên Minh Chứng " : "🛡️ Radar ") : "") + statusLabel;
    const capNote = pm.hpCap < pm.maxHp ? ` (Trần ${pm.hpCap})` : "";
    if (b.studentMode && b.studentType === "drl") {
      $("bPlayerHpText").textContent = `ĐRL: ${Math.max(0, Math.ceil(pm.hp))}/${pm.maxHp}đ${capNote}`;
    } else if (b.studentMode && b.studentType === "gpa") {
      const gpaVal = Math.max(0, (pm.hp / 25)).toFixed(2);
      $("bPlayerHpText").textContent = `GPA ${gpaVal}/4.00 (${Math.max(0, Math.ceil(pm.hp))}%)`;
    } else {
      $("bPlayerHpText").textContent = `${Math.max(0, Math.ceil(pm.hp))}/${pm.maxHp}${capNote}`;
    }

    // Enemy party pokeball indicators (for trainers/gym)
    const dots = b.enemyParty
      .map((m, idx) => `<span class="b-ball-dot ${m.hp <= 0 ? "fainted" : idx === b.enemyIdx ? "active" : ""}"></span>`)
      .join("");
    $("bEnemyPartyDots").innerHTML = b.isWild ? "" : dots;
    $("bArenaTitle").textContent = b.title;
  }

  function setHpBarVisual(fillEl, val, max, cap = max) {
    const pct = Math.max(0, Math.min(100, (val / Math.max(1, max)) * 100));
    fillEl.style.width = `${pct}%`;
    fillEl.classList.remove("hp-high", "hp-mid", "hp-low");
    if (pct > 50) fillEl.classList.add("hp-high");
    else if (pct > 20) fillEl.classList.add("hp-mid");
    else fillEl.classList.add("hp-low");

    const lockEl = fillEl.parentElement.querySelector(".hp-cap-lock");
    if (lockEl) {
      const lockedPct = Math.max(0, ((max - cap) / Math.max(1, max)) * 100);
      lockEl.style.width = `${lockedPct}%`;
    }
  }

  // ---------- Battle Command Menus ----------
  function showMenu(mode) {
    if (!b) return;
    b.menuMode = mode;
    ["bMenuRoot", "bMenuMoves", "bMenuBag", "bMenuParty"].forEach((id) => $(id).classList.add("hidden"));
    if (mode === "busy") return;

    if (mode === "root") {
      $("bMenuRoot").classList.remove("hidden");
      const em = getActiveEnemyMon();
      const chained = Boolean(b.studentMode && em && em.isMega && b.newsHubTurns <= 0);
      $("bBtnRun").disabled = chained || (!b.isWild && !b.allowRetreat);
      $("bBtnRun").textContent = chained ? "⛓️ Bị xích trói!" : b.isWild ? "🏃 Chạy trốn" : "🏳️ Rút lui";
      const nhBtn = $("bBtnNewsHub");
      if (b.studentMode) {
        if (b.gameState.hasNewsHub) {
          nhBtn.classList.remove("hidden");
          nhBtn.classList.toggle("nh-active", b.newsHubTurns > 0);
          if (b.newsHubTurns > 0) {
            nhBtn.textContent = `📱 NewsHub (Đang bật · ${b.newsHubTurns} lượt)`;
            nhBtn.disabled = true;
          } else if (b.newsHubCd > 0) {
            nhBtn.textContent = `📱 NewsHub (chờ ${b.newsHubCd} lượt)`;
            nhBtn.disabled = true;
          } else {
            nhBtn.textContent = "📱 NewsHub";
            nhBtn.disabled = false;
          }
        } else {
          // First fight before Mentor equips NewsHub onto Student -> hidden!
          nhBtn.classList.add("hidden");
        }
        $("bBtnParty").textContent = b.assistCd > 0 ? `🤖 Hỗ trợ (chờ ${b.assistCd} lượt)` : "🤖 Gọi Linh thú Phụ";
        $("bBtnParty").disabled = b.assistCd > 0 || b.gameState.party.length === 0;
      } else {
        nhBtn.classList.add("hidden");
        $("bBtnParty").textContent = "🐾 Đội hình";
        $("bBtnParty").disabled = false;
      }
    } else if (mode === "moves") {
      renderMoveButtons();
      $("bMenuMoves").classList.remove("hidden");
    } else if (mode === "bag") {
      renderBagButtons();
      $("bMenuBag").classList.remove("hidden");
    } else if (mode === "party") {
      renderPartyButtons(false);
      $("bMenuParty").classList.remove("hidden");
    } else if (mode === "force_swap") {
      renderPartyButtons(true);
      $("bMenuParty").classList.remove("hidden");
    }
  }

  function renderMoveButtons() {
    const pm = getActivePlayerMon();
    const em = getActiveEnemyMon();
    const grid = $("bMovesGrid");
    grid.innerHTML = pm.moves
      .map((mv, i) => {
        const ti = MD.TYPES[mv.type] || MD.TYPES.normal;
        const eff = mv.power > 0 ? MD.getEffectiveness(mv.type, em.types) : 1;
        const effBadge =
          eff >= 1.5 ? `<span class="mv-eff super">×${eff}</span>`
          : eff < 1 ? `<span class="mv-eff weak">×${eff}</span>`
          : "";
        return `
          <button class="b-move-btn" data-mv-idx="${i}" title="${mv.ruleNote || ""}" ${mv.curPp <= 0 ? "disabled" : ""} style="border-color:${ti.color}">
            <div class="b-mv-top"><b>${mv.name}</b>${effBadge}</div>
            <div class="b-mv-bot">
              <span class="el-mini" style="background:${ti.bg}">${ti.name}</span>
              <span>${mv.shortTag || (mv.power > 0 ? `PWR ${mv.power}` : "HỖ TRỢ")} · PP ${mv.curPp}/${mv.pp}</span>
            </div>
          </button>`;
      })
      .join("");
  }

  function renderBagButtons() {
    const bag = b.gameState.bag;
    const grid = $("bBagGrid");
    const items = [
      { id: "campus_ball",  label: "🔴 Bóng Thu Phục",        cnt: bag.campus_ball,  hint: "Bắt quái (×1.0)" },
      { id: "super_ball",   label: "🔵 Siêu Bóng Campus",     cnt: bag.super_ball,   hint: "Bắt quái (×1.65)" },
      { id: "potion",       label: "🧋 Trà Sữa (+35 HP)",     cnt: bag.potion,       hint: "Hồi máu nhẹ" },
      { id: "super_potion", label: "⚡ Siêu Thuốc (+80 HP)",  cnt: bag.super_potion, hint: "Hồi máu mạnh" },
      { id: "antidote",     label: "🧪 Giải Trạng Thái",     cnt: bag.antidote,     hint: "Xóa độc & mở trần HP" },
    ];
    grid.innerHTML = items
      .map(
        (it) => `
        <button class="b-bag-btn" data-bag-id="${it.id}" ${it.cnt <= 0 ? "disabled" : ""}>
          <div><b>${it.label}</b><small>${it.hint}</small></div>
          <span class="bag-qty">×${it.cnt}</span>
        </button>`
      )
      .join("");
  }

  function renderPartyButtons(forced) {
    const grid = $("bPartyGrid");
    $("bBtnPartyBack").classList.toggle("hidden", forced);
    if (b.studentMode) {
      grid.innerHTML = b.gameState.party
        .map((m, i) => `
          <button class="b-party-btn" data-party-idx="${i}">
            <div><b>🤖 Gọi Hỗ trợ: ${m.name}</b> <small>Lv.${m.level} · Đòn combo nhân vật phụ!</small></div>
            <span>⚡ Tung chiêu!</span>
          </button>`)
        .join("");
      return;
    }
    grid.innerHTML = b.gameState.party
      .map((m, i) => {
        const active = i === b.playerIdx;
        const fainted = m.hp <= 0;
        return `
          <button class="b-party-btn ${active ? "is-active" : ""}" data-party-idx="${i}" ${active || fainted ? "disabled" : ""}>
            <div><b>${m.name}</b> <small>Lv.${m.level}</small></div>
            <span>${fainted ? "💀 Gục" : active ? "⚔️ Đang đấu" : `HP ${m.hp}/${m.maxHp}`}</span>
          </button>`;
      })
      .join("");
  }

  // ---------- VFX & Elemental Animation Engine ----------
  function spawnVfx(fxType, targetSide) {
    const tx = targetSide === "enemy" ? 445 : 155;
    const ty = targetSide === "enemy" ? 96 : 196;
    const fx = { type: fxType, tx, ty, t: 0, dur: 0.55, parts: [] };

    if (fxType === "fire") {
      Audio.sfx.fireVfx();
      for (let i = 0; i < 24; i++) {
        fx.parts.push({ x: tx + (Math.random() - 0.5) * 44, y: ty + 18, vx: (Math.random() - 0.5) * 90, vy: -45 - Math.random() * 110, r: 4 + Math.random() * 6, c: i % 2 ? "#f97316" : "#fde047" });
      }
    } else if (fxType === "water") {
      Audio.sfx.waterVfx();
      for (let i = 0; i < 22; i++) {
        const ang = (i / 22) * Math.PI * 2;
        fx.parts.push({ x: tx, y: ty, vx: Math.cos(ang) * (45 + Math.random() * 65), vy: Math.sin(ang) * (35 + Math.random() * 50) - 20, r: 3 + Math.random() * 5, c: i % 2 ? "#38bdf8" : "#e0f2fe" });
      }
    } else if (fxType === "grass") {
      Audio.sfx.grassVfx();
      for (let i = 0; i < 20; i++) {
        fx.parts.push({ ang: (i / 20) * Math.PI * 2, rad: 48, r: 4 + (i % 3) * 2, c: i % 2 ? "#4ade80" : "#16a34a" });
      }
    } else if (fxType === "electric") {
      Audio.sfx.electricVfx();
      for (let i = 0; i < 16; i++) {
        fx.parts.push({ x: tx + (Math.random() - 0.5) * 60, y: ty + (Math.random() - 0.5) * 50, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.5) * 120, r: 3, c: "#fde047" });
      }
    } else if (fxType === "steel") {
      Audio.sfx.steelVfx();
      for (let i = 0; i < 18; i++) {
        fx.parts.push({ x: tx + (Math.random() - 0.5) * 40, y: ty + (Math.random() - 0.5) * 40, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 140, r: 3.5, c: i % 2 ? "#e2e8f0" : "#38bdf8" });
      }
    } else if (fxType === "ghost" || fxType === "dark") {
      Audio.sfx.ghostVfx();
      for (let i = 0; i < 22; i++) {
        const ang = (i / 22) * Math.PI * 2;
        fx.parts.push({ x: tx + Math.cos(ang) * 42, y: ty + Math.sin(ang) * 32, vx: -Math.cos(ang) * 75, vy: -Math.sin(ang) * 55, r: 4 + Math.random() * 4, c: i % 2 ? "#a855f7" : "#22d3ee" });
      }
    } else if (fxType === "psychic") {
      Audio.sfx.ghostVfx();
      fx.dur = 0.6;
    } else if (fxType === "incursion") {
      Audio.sfx.incursionBlast();
      fx.dur = 0.9;
      for (let i = 0; i < 36; i++) {
        const ang = Math.random() * Math.PI * 2;
        fx.parts.push({ x: tx, y: ty, vx: Math.cos(ang) * (70 + Math.random() * 140), vy: Math.sin(ang) * (60 + Math.random() * 110), r: 4 + Math.random() * 6, c: i % 2 ? "#ec4899" : "#f59e0b" });
      }
    } else {
      Audio.sfx.hit();
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        fx.parts.push({ x: tx, y: ty, vx: Math.cos(ang) * 90, vy: Math.sin(ang) * 90, r: 4, c: fxType === "fighting" ? "#f97316" : "#f8fafc" });
      }
    }
    b.vfxList.push(fx);
  }

  // ---------- Core Damage & Turn Execution ----------
  async function executeMove(side, move) {
    const isPlayer = side === "player";
    const atkMon = isPlayer ? getActivePlayerMon() : getActiveEnemyMon();
    const defMon = isPlayer ? getActiveEnemyMon() : getActivePlayerMon();
    ensureRuntimeFields(atkMon);
    ensureRuntimeFields(defMon);

    // Status checks before acting (NewsHub makes Student 100% immune!)
    if (isPlayer && b.newsHubTurns > 0) {
      atkMon.status = null;
    }
    if (atkMon.status === "stunned") {
      atkMon.status = null;
      await say(`⚡ ${atkMon.name} bị choáng giữa cơn bão thông báo và mất lượt!`, 950);
      return;
    }
    if (atkMon.status === "confused" && Math.random() < 0.35) {
      const selfDmg = Math.max(5, Math.round(atkMon.maxHp * 0.1));
      atkMon.hp = Math.max(0, atkMon.hp - selfDmg);
      Audio.sfx.hit();
      if (isPlayer) { b.playerHitFlash = 0.25; b.shake = 0.25; }
      else { b.enemyHitFlash = 0.25; b.shake = 0.25; }
      syncHud();
      await say(`🌀 ${atkMon.name} bị Lú Quy Chế 1962 nên tự làm mất ${selfDmg} ĐRL!`, 950);
      return;
    }

    if (move.curPp !== undefined) move.curPp = Math.max(0, move.curPp - 1);
    await say(`${isPlayer ? "▶" : "◀"} ${atkMon.isMega ? "MEGA CODEX ĐRL-X" : atkMon.name} tung chiêu [${move.name}]!`, 480);

    // Attack Lunge!
    if (isPlayer) b.playerLunge = 1.0;
    else b.enemyLunge = 1.0;

    // Utility / Buff / Heal moves
    if (move.power === 0) {
      spawnVfx(move.fx || "electric", isPlayer ? "player" : "enemy");
      if (move.healPct) {
        const heal = Math.round(atkMon.maxHp * move.healPct);
        atkMon.hp = Math.min(atkMon.hpCap, atkMon.hp + heal);
        Audio.sfx.healJingle();
        syncHud();
        await say(`💚 ${atkMon.name} hồi phục +${heal} HP!`, 850);
      }
      if (move.shield) {
        atkMon.shield = true;
        if (move.clearStatus) {
          atkMon.status = null;
          atkMon.hpCap = Math.min(atkMon.maxHp, atkMon.hpCap + Math.round(atkMon.maxHp * 0.2));
        }
        Audio.sfx.uiConfirm();
        syncHud();
        await say(`🛡️ ${atkMon.name} kích hoạt lá chắn giảm 70% sát thương đòn tiếp theo & lọc nhiễu trạng thái!`, 950);
      }
      return;
    }

    // Accuracy check
    if (Math.random() * 100 > (move.acc || 95)) {
      await say(`💨 Nhưng chiêu [${move.name}] đã trượt mục tiêu!`, 800);
      return;
    }

    // Elemental VFX + Hit-Stop + Screen Shake!
    spawnVfx(move.fx || move.type, isPlayer ? "enemy" : "player");
    await sleep(240);

    const eff = MD.getEffectiveness(move.type, defMon.types);
    const stab = atkMon.types.includes(move.type) ? 1.15 : 1.0;
    const rand = 0.88 + Math.random() * 0.16;
    const megaMult = atkMon.isMega ? 1.3 : 1.0;
    const isIcpcCrit = Boolean(move.critHealFlat && Math.random() < 0.28);
    const critMult = isIcpcCrit ? 1.45 : 1.0;
    const newsHubAtkBoost = isPlayer && b.studentMode && b.newsHubTurns > 0 ? 1.45 : 1.0;
    let dmg = Math.max(3, Math.round((((2 * atkMon.level) / 5 + 2) * move.power * (atkMon.atk / Math.max(10, defMon.def)) / 18 + 3) * stab * eff * rand * megaMult * critMult * newsHubAtkBoost));

    // BRUTAL BOSS 1 ULTIMATE: INFORMATION INCURSION — ONLY SURVIVABLE WITH NEWSHUB!
    let incursionBlockedByNewsHub = false;
    let incursionFatal = false;
    if (move.id === "information_incursion") {
      if (b.newsHubTurns > 0) {
        incursionBlockedByNewsHub = true;
        dmg = 8;
      } else {
        incursionFatal = true;
        dmg = 999; // Instant wipe — regular shield CANNOT survive Information Incursion!
      }
    } else {
      if (!isPlayer && b.studentMode && b.newsHubTurns > 0) {
        dmg = Math.max(4, Math.round(dmg * 0.45));
      }
      if (defMon.shield) {
        defMon.shield = false;
        dmg = Math.max(2, Math.round(dmg * 0.35));
      }
    }

    defMon.hp = Math.max(0, defMon.hp - dmg);
    if (isPlayer) { b.enemyHitFlash = 0.28; b.shake = eff >= 1.5 || isIcpcCrit ? 0.38 : 0.2; }
    else { b.playerHitFlash = 0.28; b.shake = move.id === "information_incursion" ? 0.72 : 0.28; }

    if (incursionBlockedByNewsHub) Audio.sfx.electricVfx();
    else if (eff >= 1.5 || isIcpcCrit || incursionFatal) Audio.sfx.superEffective();
    else if (eff < 1) Audio.sfx.notEffective();
    else Audio.sfx.hit();

    syncHud();
    await sleep(380);

    if (incursionFatal) {
      await say("💀 KHÔNG CÓ NEWSHUB LỌC THÔNG BÁO ĐA NGUỒN! INFORMATION INCURSION thổi bay -999 ĐRL — CHÁY SẠCH ĐIỂM RÈN LUYỆN!", 1450);
    } else if (incursionBlockedByNewsHub) {
      await say("📡 RADAR NEWSHUB HCMUS ĐÃ ĐÁNH CHẶN TOÀN BỘ BÃO INFORMATION INCURSION! Chỉ mất 8 ĐRL!", 1100);
      const counterDmg = 45;
      atkMon.hp = Math.max(0, atkMon.hp - counterDmg);
      b.enemyHitFlash = 0.32;
      b.shake = 0.4;
      spawnVfx("electric", "enemy");
      syncHud();
      await say(`⚡ NewsHub phản đòn đồng bộ minh chứng thời gian thực — gây ${counterDmg} sát thương chuẩn vào MEGA CODEX ĐRL-X!`, 1150);
    } else if (isIcpcCrit) await say(`🏆 CHÍ MẠNG! Đạt giải ICPC Quốc tế (Mục 5.1)! Gây ${dmg} sát thương cực mạnh!`, 900);
    else if (eff >= 1.5) await say(`🔥 SIÊU HIỆU QUẢ! Gây ${dmg} sát thương!`, 780);
    else if (eff < 1) await say(`🛡️ Hệ Mystic kháng đòn! Chỉ gây ${dmg} sát thương.`, 750);
    else await say(`💥 Gây ${dmg} sát thương!`, 650);

    // Official HCMUS Student Move Bonuses (+ĐRL, Shield, Clear Status, Cap Restore!)
    if (isPlayer && atkMon.isStudent && atkMon.hp > 0) {
      if (move.clearStatus && atkMon.status) {
        atkMon.status = null;
      }
      if (move.unlockCap && atkMon.hpCap < atkMon.maxHp) {
        atkMon.hpCap = Math.min(atkMon.maxHp, atkMon.hpCap + move.unlockCap);
      }
      let bonusPts = move.healFlat || 0;
      let bonusReason = "";
      if (isIcpcCrit && move.critHealFlat) {
        bonusPts = move.critHealFlat;
        bonusReason = " (Mục 5.1: Giải Quốc tế)";
      } else if (move.bonusHealFlat && Math.random() < 0.45) {
        bonusPts = move.bonusHealFlat;
        bonusReason = " (Đạt giải Mục 3.2!)";
      }
      if (bonusPts > 0) {
        const before = atkMon.hp;
        atkMon.hp = Math.min(atkMon.hpCap, atkMon.hp + bonusPts);
        const gained = atkMon.hp - before;
        const unit = b.studentType === "drl" ? "ĐRL" : "HP";
        Audio.sfx.healJingle();
        syncHud();
        await say(`📋 Quy chế 1962/HD-KHTN: Cộng +${bonusPts} ${unit}${bonusReason}! ${gained < bonusPts ? `(Đụng trần ${atkMon.hpCap})` : ""}`, 900);
      }
      if (move.shield) {
        atkMon.shield = true;
        Audio.sfx.uiConfirm();
        syncHud();
        await say("🛡️ Đã nộp Giấy chứng nhận cho Phòng CTSV — dựng Khiên Minh Chứng chặn 72% sát thương đòn tiếp theo!", 950);
      }
    }

    // Secondary Move Effects
    if (defMon.hp > 0) {
      const protectedByNewsHub = !isPlayer && b.studentMode && b.newsHubTurns > 0;
      if (move.status && !defMon.status) {
        if (protectedByNewsHub) {
          await say("📱 NewsHub tự động lọc nhiễu thông báo — bạn hoàn toàn miễn nhiễm!", 850);
        } else if (Math.random() < 0.45) {
          defMon.status = move.status;
          syncHud();
          const stName = move.status === "confused" ? "LÚ QUY CHẾ" : move.status === "stunned" ? "CHOÁNG TIN TỨC" : "ÁM DEADLINE 23:59";
          await say(`⚠️ ${defMon.name} dính trạng thái [${stName}]!`, 850);
        }
      }
      if (move.lowerCap) {
        if (protectedByNewsHub) {
          await say("📱 NewsHub nhắc hạn sớm — chặn đứng bẫy khóa trần ĐRL!", 850);
        } else {
          defMon.hpCap = Math.max(Math.round(defMon.maxHp * 0.65), defMon.hpCap - 10);
          if (defMon.hp > defMon.hpCap) defMon.hp = defMon.hpCap;
          syncHud();
          await say(`🔒 Trễ hạn nộp minh chứng! Trần ĐRL tối đa tụt xuống ${defMon.hpCap}/100!`, 850);
        }
      }
      if (move.drain) {
        const heal = Math.max(4, Math.round(dmg * move.drain));
        atkMon.hp = Math.min(atkMon.maxHp, atkMon.hp + heal);
        syncHud();
        await say(`👻 ${atkMon.name} hút ngược +${heal} HP từ học phí học lại!`, 800);
      }
    }
  }

  // Helper: Run a full 60 FPS Pixel-Art Cutscene directly on #battleCanvas!
  function runCutscene(playFn) {
    return new Promise((resolve) => {
      b.inCutscene = true;
      $("battleOverlay").classList.add("in-cutscene");
      playFn($("battleCanvas"), () => {
        b.inCutscene = false;
        $("battleOverlay").classList.remove("in-cutscene");
        resolve();
      });
    });
  }

  // ---------- Boss 1 Mystic Book Mega Evolution Cutscene & Incursion Branching ----------
  async function checkBossMegaPhase() {
    const em = getActiveEnemyMon();
    if (em.speciesId === "drl_metagolem" && !em.isMega && em.hp > 0 && em.hp <= em.maxHp * 0.62) {
      await say("📅 ĐỘT NGỘT BÙNG NỔ TUẦN LỄ THI KẾT THÚC HỌC PHẦN! Cuốn Cổ Thư bắt đầu phát sáng dữ dội...", 950);
      await runCutscene(CS.playMegaOrbCharge);

      em.isMega = true;
      em.name = "MEGA CODEX ĐRL-X";
      if (!em.types.includes("dark")) em.types.push("dark");
      em.hp = Math.min(em.maxHp, em.hp + 45);
      em.incursionReady = true;
      em.megaTurnCount = 1;
      const pm = getActivePlayerMon();
      if (b.newsHubTurns <= 0) {
        pm.hpCap = Math.min(pm.hpCap, 72);
        if (pm.hp > pm.hpCap) pm.hp = pm.hpCap;
      }
      syncHud();
      await say("☢️ MEGA CODEX ĐRL-X đã trói chặt bạn bằng xiềng xích và hợp thể 2 Quả cầu Khủng hoảng Thông tin (-5 · -10 · -15) chuẩn bị tung đòn ở lượt sau!", 1500);
      return true;
    }
    return false;
  }

  async function enemyTurn() {
    const em = getActiveEnemyMon();
    const pm = getActivePlayerMon();
    if (!em || em.hp <= 0 || !pm || pm.hp <= 0) return;

    const justEvolved = await checkBossMegaPhase();
    if (justEvolved) return; // Give player 1 tense decision turn while the giant -5/-10/-15 orb looms above!

    // Boss 1 Mega Incursion — Branching Pixel-Art Cutscenes!
    if (em.isMega) {
      em.megaTurnCount = (em.megaTurnCount || 0) + 1;
      if (em.incursionReady) {
        em.incursionReady = false;
        if (b.newsHubTurns > 0) {
          // CUTSCENE 2B: NEWSHUB CATCHES BOTH ORBS & REFLECTS STRAIGHT BACK INTO BOSS!
          await say("📱 Sinh viên nâng [NewsHub] lên đón đầu cả 2 Quả cầu Khủng hoảng Thông tin!", 750);
          await runCutscene(CS.playNewsHubReflect);
          const reflectDmg = 115;
          em.hp = Math.max(0, em.hp - reflectDmg);
          pm.hpCap = pm.maxHp;
          pm.hp = Math.min(pm.maxHp, pm.hp + 15);
          syncHud();
          await say(`⚡ ĐÒN PHẢN NEWSHUB TUYỆT ĐỈNH! Cả 2 Quả cầu Thông tin & điểm trừ đã được gom trọn và dội ngược thẳng vào MEGA CODEX ĐRL-X gây ${reflectDmg} sát thương cực đại!`, 1450);
        } else {
          // CUTSCENE 2A: NO NEWSHUB -> TWIN PLANETARY ORBS COLLISION + 0 ĐRL!
          await say("☢️ MEGA CODEX ĐRL-X phóng thích cả 2 Quả cầu Khủng hoảng Thông tin hóa khổng lồ như hai hành tinh ép chặt vào bạn!", 850);
          await runCutscene(CS.playIncursionDefeat);
          pm.hp = 0;
          b.incursionDefeated = true;
          syncHud();
        }
        return;
      }
      if (em.megaTurnCount % 3 === 0) {
        em.incursionReady = true;
        Audio.sfx.incursionCharge();
        b.shake = 0.42;
        await say("☢️ MEGA CODEX ĐRL-X tiếp tục gom hàng trăm báo cáo & điểm trừ (-5 · -10 · -15) tạo 2 Quả cầu Khủng hoảng Thông tin mới!", 1400);
        return;
      }
    }

    const mv = em.moves[Math.floor(Math.random() * em.moves.length)];
    await executeMove("enemy", mv);

    // Curse DoT at end of turn
    if (pm.hp > 0 && pm.status === "cursed") {
      const dot = Math.max(4, Math.round(pm.maxHp * 0.09));
      pm.hp = Math.max(0, pm.hp - dot);
      Audio.sfx.ghostVfx();
      syncHud();
      await say(`👻 Ám Deadline 23:59 rút thêm ${dot} điểm của ${pm.name}!`, 800);
    }
  }

  function tickStudentCooldowns() {
    if (b.assistCd > 0) b.assistCd -= 1;
    if (b.newsHubTurns > 0) {
      b.newsHubTurns -= 1;
      if (b.newsHubTurns === 0) b.newsHubCd = 1;
    } else if (b.newsHubCd > 0) {
      b.newsHubCd -= 1;
    }
    syncHud();
  }

  async function onActivateNewsHub() {
    if (!b || b.busy || !b.studentMode || !b.gameState.hasNewsHub || b.newsHubTurns > 0 || b.newsHubCd > 0) return;
    b.busy = true;
    showMenu("busy");
    const pm = getActivePlayerMon();
    b.newsHubTurns = 3;
    pm.status = null;
    pm.hpCap = pm.maxHp;
    const before = pm.hp;
    pm.hp = Math.min(pm.maxHp, pm.hp + 15);
    Audio.sfx.electricVfx();
    spawnVfx("electric", "player");
    syncHud();
    await say(`📱 Đã bật [NewsHub] (3 lượt)! Toàn bộ kênh tin HCMUS · CTSV · Khảo thí · Khoa · Facebook · Mail đang đồng bộ thời gian thực (+${pm.hp - before} ĐRL)!`, 1200);

    await enemyTurn();
    const st = await handleFaintChecks();
    if (st === "continue") {
      tickStudentCooldowns();
      b.busy = false;
      showMenu("root");
    } else {
      b.busy = false;
    }
  }

  // ---------- Faint / Victory / Defeat Resolution ----------
  async function handleFaintChecks() {
    const em = getActiveEnemyMon();
    const pm = getActivePlayerMon();

    if (em.hp <= 0) {
      b.enemyFaint = 1.0;
      await say(`💥 ${em.isMega ? "MEGA CODEX ĐRL-X" : em.name} đã bị đánh bại!`, 950);

      // Grant XP & check Level Up!
      if (b.studentMode) {
        if (b.gameState.party.length) {
          b.gameState.party.forEach((pMon) => {
            pMon.xp += 65;
            levelUpCheck(pMon);
          });
          await say("✨ Các Linh thú đồng hành trong đội cũng nhận được +65 XP cổ vũ!", 850);
        }
      } else {
        const xpGain = Math.round(em.level * (b.isBoss ? 28 : b.isWild ? 12 : 18));
        pm.xp += xpGain;
        syncHud();
        await say(`✨ ${pm.name} nhận được +${xpGain} XP!`, 800);
        const lvlLogs = levelUpCheck(pm);
        if (lvlLogs.length) {
          Audio.sfx.levelUp();
          syncHud();
          for (const msg of lvlLogs) await say(msg, 1100);
        }
      }

      // Check if enemy trainer has another monster!
      const nextIdx = b.enemyParty.findIndex((m) => m.hp > 0);
      if (nextIdx !== -1) {
        b.enemyIdx = nextIdx;
        b.enemyFaint = 0;
        const nextMon = getActiveEnemyMon();
        ensureRuntimeFields(nextMon);
        if (!b.gameState.dexSeen.includes(nextMon.speciesId)) b.gameState.dexSeen.push(nextMon.speciesId);
        syncHud(true);
        await say(`⚡ Đối thủ tung ra [${nextMon.name}] (Lv.${nextMon.level})!`, 950);
        return "continue";
      }

      // Full Victory!
      Audio.stopBgm();
      Audio.sfx.victory();
      const coinGain = b.rewardCoins || (b.isWild ? em.level * 18 : em.level * 45);
      b.gameState.coins += coinGain;
      await say(`🏆 CHIẾN THẮNG! Bạn nhận được +${coinGain} Xu Campus!`, 1350);
      finishBattle({ outcome: "win", caught: false });
      return "ended";
    }

    if (pm.hp <= 0) {
      b.playerFaint = 1.0;
      if (b.studentMode && b.incursionDefeated) {
        // Seamless cinematic handoff straight from "0 ĐRL" pitch-black cutscene -> HCMUS Mentor RPG Chatbox!
        Audio.stopBgm();
        finishBattle({ outcome: "lose", caught: false, fromIncursion: true });
        return "ended";
      }
      await say(b.studentMode ? `💫 ${b.studentType === "drl" ? "Điểm Rèn Luyện đã tụt về 0!" : "Áp lực Môn học đã khiến bạn kiệt sức!"}` : `💫 ${pm.name} đã kiệt sức!`, 950);
      if (b.studentMode) {
        Audio.stopBgm();
        Audio.sfx.defeat();
        finishBattle({ outcome: "lose", caught: false });
        return "ended";
      }
      const aliveIdx = b.gameState.party.findIndex((m) => m.hp > 0);
      if (aliveIdx === -1) {
        Audio.stopBgm();
        Audio.sfx.defeat();
        await say("🏥 Toàn đội hình đã kiệt sức! Bạn được đưa khẩn cấp về Trung tâm Hồi phục Nhà Văn Hóa Sinh Viên...", 1500);
        finishBattle({ outcome: "lose", caught: false });
        return "ended";
      }
      await say("Hãy chọn Linh thú tiếp theo ra sân!", 500);
      showMenu("force_swap");
      return "await_swap";
    }
    return "continue";
  }

  // ---------- Player Action Handlers ----------
  async function onPickMove(mvIdx) {
    if (!b || b.busy) return;
    const pm = getActivePlayerMon();
    const em = getActiveEnemyMon();
    const mv = pm.moves[mvIdx];
    if (!mv || mv.curPp <= 0) return;

    b.busy = true;
    showMenu("busy");

    const playerFirst = pm.spd >= em.spd;
    if (playerFirst) {
      await executeMove("player", mv);
      const st1 = await handleFaintChecks();
      if (st1 !== "continue") { b.busy = false; return; }
      await enemyTurn();
      const st2 = await handleFaintChecks();
      if (st2 !== "continue") { b.busy = false; return; }
    } else {
      await enemyTurn();
      const st1 = await handleFaintChecks();
      if (st1 !== "continue") { b.busy = false; return; }
      await executeMove("player", mv);
      const st2 = await handleFaintChecks();
      if (st2 !== "continue") { b.busy = false; return; }
    }

    tickStudentCooldowns();
    b.busy = false;
    showMenu("root");
  }

  // ---------- 3-Shake Pokéball Capture Arc Animation ----------
  async function throwCaptureBall(ballId) {
    const bag = b.gameState.bag;
    if (!b.isWild) {
      Audio.sfx.uiCancel();
      await say("🚫 Không thể ném Bóng thu phục Quái vật của Huấn luyện viên hoặc Boss!", 1000);
      showMenu("root");
      b.busy = false;
      return;
    }
    if ((bag[ballId] || 0) <= 0) { b.busy = false; showMenu("root"); return; }

    bag[ballId] -= 1;
    const em = getActiveEnemyMon();
    const ballColor = ballId === "super_ball" ? "#2563eb" : "#ef4444";
    const ballMult = ballId === "super_ball" ? 1.65 : 1.0;

    await say(`🔴 Bạn ném [${ballId === "super_ball" ? "Siêu Bóng Campus" : "Bóng Thu Phục"}] về phía ${em.name}!`, 420);
    Audio.sfx.ballThrow();

    // 1. Parabolic Throw Arc
    b.ballAnim = { phase: "arc", t: 0, dur: 0.55, color: ballColor, sx: 150, sy: 195, ex: 445, ey: 96, angle: 0, stars: [] };
    await sleep(560);

    // 2. Suction Beam Flash
    b.ballAnim.phase = "absorb";
    b.ballAnim.t = 0;
    b.enemyHiddenByBall = true;
    Audio.sfx.electricVfx();
    await sleep(320);

    // 3. Drop onto Platform & Shake 1..3 times!
    b.ballAnim.phase = "drop";
    b.ballAnim.t = 0;
    await sleep(320);

    const hpFactor = 1 - (em.hp / em.maxHp) * 0.72;
    const statusBonus = em.status ? 0.18 : 0;
    const catchProb = Math.min(0.95, Math.max(0.24, hpFactor * 0.65 * ballMult + statusBonus));
    const success = Math.random() < catchProb;
    const shakes = success ? 3 : 1 + Math.floor(Math.random() * 2);

    for (let s = 1; s <= shakes; s++) {
      b.ballAnim.phase = "shake";
      b.ballAnim.t = 0;
      Audio.sfx.ballShake();
      await sleep(620);
    }

    if (success) {
      b.ballAnim.phase = "caught";
      b.ballAnim.t = 0;
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        b.ballAnim.stars.push({ vx: Math.cos(ang) * 95, vy: Math.sin(ang) * 75 - 30 });
      }
      Audio.stopBgm();
      Audio.sfx.catchSuccess();
      await sleep(650);

      // Register in Party (up to 6) or PC Box!
      em.hp = Math.max(1, em.hp);
      if (!b.gameState.dexCaught.includes(em.speciesId)) b.gameState.dexCaught.push(em.speciesId);
      if (b.gameState.party.length < 6) {
        b.gameState.party.push(em);
        await say(`🌟 TUYỆT VỜI! Đã thu phục thành công [${em.name}]! Đã thêm vào Đội hình (${b.gameState.party.length}/6)!`, 1450);
      } else {
        b.gameState.pcBox = b.gameState.pcBox || [];
        b.gameState.pcBox.push(em);
        await say(`🌟 Đã thu phục thành công [${em.name}]! Đội hình đã đủ 6 nên Linh thú được chuyển vào Kho Lab Giáo Sư!`, 1450);
      }
      finishBattle({ outcome: "win", caught: true });
      return;
    }

    // Escaped!
    b.ballAnim = null;
    b.enemyHiddenByBall = false;
    Audio.sfx.uiCancel();
    await say(`💨 Ôi không! ${em.name} đã thoát khỏi Bóng! Hãy làm yếu HP của nó thêm nữa!`, 1000);
    await enemyTurn();
    const st = await handleFaintChecks();
    if (st === "continue") { tickStudentCooldowns(); b.busy = false; showMenu("root"); }
    else b.busy = false;
  }

  async function onUseBagItem(itemId) {
    if (!b || b.busy) return;
    b.busy = true;
    showMenu("busy");

    if (itemId === "campus_ball" || itemId === "super_ball") {
      await throwCaptureBall(itemId);
      return;
    }

    const bag = b.gameState.bag;
    const pm = getActivePlayerMon();
    ensureRuntimeFields(pm);
    if ((bag[itemId] || 0) <= 0) { b.busy = false; showMenu("root"); return; }
    bag[itemId] -= 1;

    if (itemId === "potion" || itemId === "super_potion") {
      const amount = itemId === "super_potion" ? 80 : 35;
      const before = pm.hp;
      pm.hp = Math.min(pm.hpCap, pm.hp + amount);
      Audio.sfx.healJingle();
      syncHud();
      await say(`💚 Đã dùng ${itemId === "super_potion" ? "Siêu Thuốc" : "Trà Sữa"}! ${pm.name} hồi +${pm.hp - before} HP!`, 900);
    } else if (itemId === "antidote") {
      pm.status = null;
      pm.hpCap = pm.maxHp;
      Audio.sfx.healJingle();
      syncHud();
      await say(`🧪 Đã giải toàn bộ Trạng thái bất lợi & mở khóa lại trần HP tối đa (${pm.maxHp}) cho ${pm.name}!`, 950);
    }

    await enemyTurn();
    const st = await handleFaintChecks();
    if (st === "continue") { tickStudentCooldowns(); b.busy = false; showMenu("root"); }
    else b.busy = false;
  }

  async function onSwapParty(newIdx) {
    if (!b || b.busy) return;
    if (b.studentMode) {
      // Summon Partner Monster as Sidekick Support Assist!
      const ally = b.gameState.party[newIdx];
      const em = getActiveEnemyMon();
      if (!ally || !em) return;
      b.busy = true;
      showMenu("busy");
      b.assistCd = 3;
      b.assistSprite = { speciesId: ally.speciesId, t: 0 };
      Audio.sfx.uiConfirm();
      await say(`🤖 Nhân vật phụ [${ally.name}] (Lv.${ally.level}) nhảy vào hỗ trợ Sinh viên HCMUS!`, 650);
      const atkMove = ally.moves.find((m) => m.power > 0) || ally.moves[0];
      spawnVfx(atkMove.fx || atkMove.type, "enemy");
      await sleep(280);
      const eff = MD.getEffectiveness(atkMove.type, em.types);
      const dmg = Math.max(12, Math.round((22 + ally.level * 2.5) * eff));
      em.hp = Math.max(0, em.hp - dmg);
      b.enemyHitFlash = 0.28;
      b.shake = 0.26;
      if (eff >= 1.5) Audio.sfx.superEffective();
      else Audio.sfx.hit();
      syncHud();
      await say(`⚡ [${ally.name}] tung đòn hỗ trợ [${atkMove.name}] gây ${dmg} sát thương rồi lùi về hậu tuyến!`, 950);
      b.assistSprite = null;
      const st1 = await handleFaintChecks();
      if (st1 !== "continue") { b.busy = false; return; }
      await enemyTurn();
      const st2 = await handleFaintChecks();
      if (st2 === "continue") { tickStudentCooldowns(); b.busy = false; showMenu("root"); }
      else b.busy = false;
      return;
    }

    const wasForced = b.menuMode === "force_swap";
    b.busy = true;
    showMenu("busy");
    b.playerIdx = newIdx;
    b.playerFaint = 0;
    const pm = getActivePlayerMon();
    ensureRuntimeFields(pm);
    syncHud(true);
    Audio.sfx.uiConfirm();
    await say(`📣 Tiến lên nào, [${pm.name}] (Lv.${pm.level})!`, 850);

    if (!wasForced) {
      await enemyTurn();
      const st = await handleFaintChecks();
      if (st !== "continue") { b.busy = false; return; }
    }
    tickStudentCooldowns();
    b.busy = false;
    showMenu("root");
  }

  async function onRunBattle() {
    if (!b || b.busy) return;
    b.busy = true;
    showMenu("busy");
    Audio.sfx.uiCancel();
    await say(b.isWild ? "🏃 Bạn đã rút lui an toàn khỏi bãi cỏ cao!" : "🏳️ Bạn tạm thời rút lui để chuẩn bị lại đội hình!", 900);
    finishBattle({ outcome: "flee", caught: false });
  }

  // ---------- 60 FPS Canvas Battle Scene Renderer ----------
  function renderBattleFrame(dt) {
    const cv = $("battleCanvas");
    if (!cv || !b || b.inCutscene) return;
    const ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const W = 600, H = 280;
    const scaleX = cv.width / W;
    const scaleY = cv.height / H;
    b.time += dt;

    // Smooth HP & XP interpolation
    const pm = getActivePlayerMon();
    const em = getActiveEnemyMon();
    if (pm) {
      b.dispPlayerHp += (pm.hp - b.dispPlayerHp) * Math.min(1, dt * 8);
      b.dispPlayerXp += (pm.xp - b.dispPlayerXp) * Math.min(1, dt * 7);
      setHpBarVisual($("bPlayerHpFill"), b.dispPlayerHp, pm.maxHp, pm.hpCap);
      const xpPct = Math.max(0, Math.min(100, (b.dispPlayerXp / Math.max(1, pm.nextXp)) * 100));
      $("bPlayerXpFill").style.width = `${xpPct}%`;
    }
    if (em) {
      b.dispEnemyHp += (em.hp - b.dispEnemyHp) * Math.min(1, dt * 8);
      setHpBarVisual($("bEnemyHpFill"), b.dispEnemyHp, em.maxHp, em.maxHp);
    }

    // Decay timers
    if (b.shake > 0) b.shake = Math.max(0, b.shake - dt);
    if (b.playerHitFlash > 0) b.playerHitFlash = Math.max(0, b.playerHitFlash - dt);
    if (b.enemyHitFlash > 0) b.enemyHitFlash = Math.max(0, b.enemyHitFlash - dt);
    if (b.playerLunge > 0) b.playerLunge = Math.max(0, b.playerLunge - dt * 3.8);
    if (b.enemyLunge > 0) b.enemyLunge = Math.max(0, b.enemyLunge - dt * 3.8);
    if (b.megaFlash > 0) b.megaFlash = Math.max(0, b.megaFlash - dt * 1.4);

    const sx = b.shake > 0 ? (Math.random() - 0.5) * 14 * (b.shake / 0.4) : 0;
    const sy = b.shake > 0 ? (Math.random() - 0.5) * 10 * (b.shake / 0.4) : 0;

    ctx.save();
    ctx.scale(scaleX, scaleY);
    ctx.translate(sx, sy);

    // 1. Arena Backdrop Gradient by Habitat / Boss!
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (b.arena === "boss_gpa") {
      bg.addColorStop(0, "#1e1b4b"); bg.addColorStop(0.55, "#3b0764"); bg.addColorStop(1, "#0f172a");
    } else if (b.arena === "boss_drl" || (em && em.isMega)) {
      bg.addColorStop(0, em && em.isMega ? "#4c0519" : "#0f172a");
      bg.addColorStop(0.55, em && em.isMega ? "#7f1d1d" : "#1e3a8a");
      bg.addColorStop(1, "#1e293b");
    } else if (b.arena === "gym") {
      bg.addColorStop(0, "#7c2d12"); bg.addColorStop(0.5, "#d97706"); bg.addColorStop(1, "#f59e0b");
    } else if (b.arena === "parking") {
      bg.addColorStop(0, "#334155"); bg.addColorStop(0.5, "#64748b"); bg.addColorStop(1, "#475569");
    } else {
      bg.addColorStop(0, "#38bdf8"); bg.addColorStop(0.52, "#bae6fd"); bg.addColorStop(0.53, "#4ade80"); bg.addColorStop(1, "#15803d");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // Horizon details (Trees / Bleachers / Campus skyline)
    if (b.arena === "gym") {
      ctx.fillStyle = "#dc2626"; ctx.fillRect(0, 88, W, 16);
      ctx.fillStyle = "#2563eb"; ctx.fillRect(0, 104, W, 16);
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 155); ctx.lineTo(W, 155); ctx.stroke();
    } else if (b.arena === "boss_drl" || b.arena === "boss_gpa") {
      ctx.strokeStyle = em && em.isMega ? "rgba(244,114,182,0.28)" : "rgba(56,189,248,0.2)";
      ctx.lineWidth = 2;
      for (let gx = 0; gx < W; gx += 40) {
        ctx.beginPath(); ctx.moveTo(gx, 140); ctx.lineTo(gx + (gx - W / 2) * 0.5, H); ctx.stroke();
      }
    } else {
      // Distant HCMUS Academic Silhouette & Trees
      ctx.fillStyle = "rgba(30, 58, 138, 0.25)";
      ctx.fillRect(40, 86, 120, 58); ctx.fillRect(420, 74, 140, 70);
      ctx.fillStyle = "rgba(21, 128, 61, 0.55)";
      for (let tx = 10; tx < W; tx += 52) {
        ctx.beginPath(); ctx.arc(tx, 140, 26, Math.PI, 0); ctx.fill();
      }
    }

    // 2. Battle Ground Platforms (Classic Gen 4–5 Ellipses)
    const platCol = b.arena === "gym" ? "#fbbf24" : b.arena.startsWith("boss") ? "#334155" : "#86efac";
    const platRim = b.arena === "gym" ? "#92400e" : b.arena.startsWith("boss") ? "#38bdf8" : "#166534";
    // Enemy top-right platform
    ctx.fillStyle = platRim; ctx.beginPath(); ctx.ellipse(445, 136, 98, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = platCol; ctx.beginPath(); ctx.ellipse(445, 132, 92, 22, 0, 0, Math.PI * 2); ctx.fill();
    // Player bottom-left platform
    ctx.fillStyle = platRim; ctx.beginPath(); ctx.ellipse(155, 240, 118, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = platCol; ctx.beginPath(); ctx.ellipse(155, 235, 112, 26, 0, 0, Math.PI * 2); ctx.fill();

    // 3. Draw Enemy Monster (Front Pose)
    if (em && !b.enemyHiddenByBall) {
      const ex = 445 - Math.sin(b.enemyLunge * Math.PI) * 34;
      const ey = 96 + Math.sin(b.enemyLunge * Math.PI) * 14 + b.enemyFaint * 58;
      ctx.save();
      if (b.enemyFaint > 0) ctx.globalAlpha = Math.max(0, 1 - b.enemyFaint);
      SM.drawMonster(ctx, em.speciesId, ex, ey, em.isMega ? 4.1 : 3.45, b.time, {
        isBack: false,
        isMega: Boolean(em.isMega),
        hitFlash: b.enemyHitFlash > 0,
      });
      // Continuous Glowing Penalty Numbers (-5, -10, -15, -25) orbiting Mega Boss body!
      if (em.isMega) {
        CS.drawBossOrbitNumbers(ctx, ex, ey, b.time);
      }
      // TWO Hovering Giant -5 / -10 / -15 Incursion Orbs flanking MEGA CODEX ĐRL-X while player chooses!
      if (em.isMega && em.incursionReady) {
        CS.drawGiantOrb(ctx, ex - 76, ey - 28, 20, b.time, false, 0);
        CS.drawGiantOrb(ctx, ex + 74, ey - 28, 20, b.time, false, 2.5);
      }
      ctx.restore();
    }

    // 4. Draw Player Sprite: Direct HCMUS Student (for 2 Bosses) OR Partner Monster (for Wild/Gym)
    if (pm) {
      const px = 155 + Math.sin(b.playerLunge * Math.PI) * 38;
      const py = 194 - Math.sin(b.playerLunge * Math.PI) * 16 + b.playerFaint * 58;
      ctx.save();
      if (b.playerFaint > 0) ctx.globalAlpha = Math.max(0, 1 - b.playerFaint);
      if (pm.isStudent) {
        const isChained = Boolean(em && em.isMega && b.newsHubTurns <= 0 && b.playerFaint === 0);
        SC.drawStudentBattleBack(ctx, px, py, 3.8, b.time, {
          hitFlash: b.playerHitFlash > 0,
          chained: isChained,
          hasNewsHub: Boolean(b.gameState.hasNewsHub),
        });
      } else {
        SM.drawMonster(ctx, pm.speciesId, px, py, 3.65, b.time, {
          isBack: true,
          hitFlash: b.playerHitFlash > 0,
        });
      }
      if (b.newsHubTurns > 0) {
        // Pixelated Cyan NewsHub Radar Dome protecting Student!
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.ellipse(px, py + 2, 62, 54, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(34, 211, 238, 0.14)";
        ctx.beginPath();
        ctx.ellipse(px, py + 2, 60, 52, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (pm.shield) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(px, py + 4, 54, 46, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Giant Heavy Iron Binding Chains from Mega Boss wrapping Student tightly!
      if (b.studentMode && em && em.isMega && b.newsHubTurns <= 0 && b.playerFaint === 0) {
        CS.drawBindingChains(ctx, 430, 134, px, py, b.time, 1.0);
      }
      ctx.restore();
    }

    // Optional Sidekick Assist Monster Jump-in during Student Boss Battle!
    if (b.assistSprite) {
      b.assistSprite.t += dt;
      const ax = 248 + Math.sin(b.assistSprite.t * 10) * 14;
      const ay = 188 - Math.abs(Math.sin(b.assistSprite.t * 8)) * 18;
      SM.drawMonster(ctx, b.assistSprite.speciesId, ax, ay, 2.6, b.time, { isBack: false });
    }

    // 5. Render Pokéball Capture Arc / Shake / Star Burst!
    if (b.ballAnim) {
      const ba = b.ballAnim;
      ba.t += dt;
      let bx = ba.ex, by = ba.ey + 28, rot = 0;
      if (ba.phase === "arc") {
        const p = Math.min(1, ba.t / ba.dur);
        bx = ba.sx + (ba.ex - ba.sx) * p;
        by = ba.sy + (ba.ey - ba.sy) * p - Math.sin(p * Math.PI) * 105;
        rot = p * Math.PI * 4;
      } else if (ba.phase === "absorb") {
        bx = ba.ex; by = ba.ey - 10;
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.beginPath(); ctx.arc(ba.ex, ba.ey + 8, 42 * (1 - Math.min(1, ba.t / 0.3)), 0, Math.PI * 2); ctx.fill();
      } else if (ba.phase === "drop") {
        const p = Math.min(1, ba.t / 0.3);
        bx = ba.ex; by = ba.ey - 10 + p * 38 - Math.abs(Math.sin(p * Math.PI * 2)) * 12 * (1 - p);
      } else if (ba.phase === "shake") {
        rot = Math.sin(ba.t * 16) * 0.55;
      } else if (ba.phase === "caught") {
        ba.stars.forEach((st) => {
          const stx = bx + st.vx * ba.t;
          const sty = by + st.vy * ba.t + 65 * ba.t * ba.t;
          ctx.fillStyle = "#fde047";
          ctx.fillRect(stx - 3, sty - 3, 6, 6);
        });
      }
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ba.color; ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
      ctx.fillStyle = "#0f172a"; ctx.fillRect(-10, -1.5, 20, 3);
      ctx.fillStyle = ba.phase === "caught" ? "#fde047" : "#ffffff";
      ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 6. Elemental VFX Overlay
    for (let i = b.vfxList.length - 1; i >= 0; i--) {
      const fx = b.vfxList[i];
      fx.t += dt;
      const p = fx.t / fx.dur;
      if (p >= 1) { b.vfxList.splice(i, 1); continue; }

      if (fx.type === "psychic") {
        ctx.strokeStyle = `rgba(236,72,153,${1 - p})`;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(fx.tx, fx.ty, 14 + p * 68, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(56,189,248,${1 - p})`;
        ctx.beginPath(); ctx.arc(fx.tx, fx.ty, 6 + p * 44, 0, Math.PI * 2); ctx.stroke();
      } else if (fx.type === "electric") {
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(fx.tx, fx.ty - 95);
        ctx.lineTo(fx.tx - 16, fx.ty - 45);
        ctx.lineTo(fx.tx + 14, fx.ty - 15);
        ctx.lineTo(fx.tx - 8, fx.ty + 25);
        ctx.stroke();
        fx.parts.forEach((pt) => {
          ctx.fillStyle = pt.c;
          ctx.fillRect(pt.x + pt.vx * fx.t, pt.y + pt.vy * fx.t, pt.r, pt.r);
        });
      } else if (fx.type === "grass") {
        fx.parts.forEach((pt) => {
          const ang = pt.ang + fx.t * 9;
          const r = pt.rad * (1 - p * 0.5);
          ctx.fillStyle = pt.c;
          ctx.fillRect(fx.tx + Math.cos(ang) * r, fx.ty + Math.sin(ang) * r * 0.65, pt.r * 1.4, pt.r);
        });
      } else {
        fx.parts.forEach((pt) => {
          ctx.fillStyle = pt.c;
          ctx.globalAlpha = Math.max(0, 1 - p);
          ctx.beginPath();
          ctx.arc(pt.x + pt.vx * fx.t, pt.y + pt.vy * fx.t, pt.r * (1 - p * 0.35), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        });
      }
    }

    if (b.megaFlash > 0) {
      ctx.fillStyle = `rgba(253, 224, 71, ${b.megaFlash * 0.65})`;
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }

    ctx.restore();
  }

  function loop(ts) {
    if (!b || !b.active) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    renderBattleFrame(dt);
    rafId = requestAnimationFrame(loop);
  }

  // ---------- Start / End Battle Lifecycle ----------
  async function start(opts) {
    const {
      gameState, enemyParty, title, arena = "park",
      isWild = true, isBoss = false, allowRetreat = false, rewardCoins = 0,
      playerMode = "monster", studentType = "drl",
      introText, onEnd,
    } = opts;

    const studentMode = playerMode === "student";
    let firstAlive = 0;
    let studentFighter = null;

    if (studentMode) {
      studentFighter = MD.createStudentFighter(studentType, gameState.chosenFaculty || "fit");
    } else {
      firstAlive = gameState.party.findIndex((m) => m.hp > 0);
      if (firstAlive === -1) return;
      gameState.party.forEach(ensureRuntimeFields);
    }

    enemyParty.forEach((em) => {
      ensureRuntimeFields(em);
      if (!gameState.dexSeen.includes(em.speciesId)) gameState.dexSeen.push(em.speciesId);
    });

    const initPlayerMon = studentMode ? studentFighter : gameState.party[firstAlive];

    b = {
      active: true,
      busy: true,
      gameState,
      studentMode,
      studentType,
      studentFighter,
      assistCd: 0,
      assistSprite: null,
      newsHubTurns: 0,
      newsHubCd: 0,
      inCutscene: false,
      incursionDefeated: false,
      playerIdx: firstAlive,
      enemyParty,
      enemyIdx: 0,
      title,
      arena,
      isWild,
      isBoss,
      allowRetreat,
      rewardCoins,
      onEnd,
      menuMode: "busy",
      time: 0,
      shake: 0,
      megaFlash: 0,
      playerHitFlash: 0,
      enemyHitFlash: 0,
      playerLunge: 0,
      enemyLunge: 0,
      playerFaint: 0,
      enemyFaint: 0,
      enemyHiddenByBall: false,
      ballAnim: null,
      vfxList: [],
      dispPlayerHp: initPlayerMon.hp,
      dispEnemyHp: enemyParty[0].hp,
      dispPlayerXp: initPlayerMon.xp,
    };

    $("battleOverlay").classList.remove("hidden");
    Audio.sfx.encounter();
    Audio.crossfadeBgm(isBoss || !isWild ? "battle_boss" : "battle_wild");
    if (isBoss && studentMode) Audio.preloadCutsceneTrack("./assets/incursion_end.mp3");
    syncHud(true);
    showMenu("busy");

    lastTs = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);

    const em = enemyParty[0];
    await say(introText || (isWild ? `🌿 Một [${em.name}] hoang dã (Lv.${em.level}) bất ngờ nhảy ra từ bãi cỏ cao!` : `⚔️ ${title} tung ra [${em.name}] (Lv.${em.level})!`), 1050);
    if (!b || !b.active) return;
    tickStudentCooldowns();
    b.busy = false;
    showMenu("root");
  }

  function finishBattle(result) {
    if (!b) return;
    const cb = b.onEnd;
    const bossId = b.enemyParty && b.enemyParty[0] ? b.enemyParty[0].speciesId : null;
    const studentType = b.studentType;
    b.active = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    $("battleOverlay").classList.add("hidden");
    $("battleOverlay").classList.remove("in-cutscene");
    b = null;
    if (cb) cb({ ...result, bossId, studentType });
  }

  function bindBattleControls() {
    $("bBtnNewsHub").addEventListener("click", onActivateNewsHub);
    $("bBtnFight").addEventListener("click", () => { Audio.sfx.uiConfirm(); showMenu("moves"); });
    $("bBtnBag").addEventListener("click", () => { Audio.sfx.uiConfirm(); showMenu("bag"); });
    $("bBtnParty").addEventListener("click", () => { Audio.sfx.uiConfirm(); showMenu("party"); });
    $("bBtnRun").addEventListener("click", onRunBattle);
    $("bBtnMovesBack").addEventListener("click", () => { Audio.sfx.uiCancel(); showMenu("root"); });
    $("bBtnBagBack").addEventListener("click", () => { Audio.sfx.uiCancel(); showMenu("root"); });
    $("bBtnPartyBack").addEventListener("click", () => { Audio.sfx.uiCancel(); showMenu("root"); });

    $("bMovesGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mv-idx]");
      if (btn && !btn.disabled) onPickMove(Number(btn.dataset.mvIdx));
    });
    $("bBagGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-bag-id]");
      if (btn && !btn.disabled) onUseBagItem(btn.dataset.bagId);
    });
    $("bPartyGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-party-idx]");
      if (btn && !btn.disabled) onSwapParty(Number(btn.dataset.partyIdx));
    });
  }

  return { SHOP_ITEMS, start, isActive, bindBattleControls };
})();
