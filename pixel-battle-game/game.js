/* ==========================================================================
   HCMUS Pixel Battle — GBC Overworld + 2-Boss Turn-Based Pokémon RPG Engine
   Boss 1: Quái vật Điểm Rèn Luyện (Steel -> Mega Evolve + Point Cap + Information Incursion)
   Boss 2: Quái vật Điểm Môn Học (Ghost / Dark · GPA-Phantom Reaper)
   ========================================================================== */

(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const $ = (id) => document.getElementById(id);

  // ---------- Game State ----------
  let mode = "overworld"; // 'overworld' | 'transition' | 'battle'
  let frame = 0;
  let busy = false;
  let particles = [];
  let floatingTexts = [];
  let screenShake = 0;
  let flashColor = null;
  let flashAlpha = 0;
  let transitionProgress = 0;
  let pendingBossIndex = 0;

  // ---------- Overworld Map (Matching user's GBC Pokémon style) ----------
  const TILE = 32; // 480/32 = 15 cols, 320/32 = 10 rows
  const ow = {
    px: 7,
    py: 7,
    dir: "up",
    step: 0,
    cooldown: 0,
  };

  // ---------- Player Definition (Sinh viên HCMUS áo trắng vai xanh navy) ----------
  const PLAYER_MOVES = [
    {
      id: "cay_de",
      name: "Cày Đề Xuyên Đêm",
      tag: "Tâm linh · Ổn định",
      power: 32,
      pp: 15,
      maxPp: 15,
      desc: "Sát thương chuẩn, ít hụt.",
    },
    {
      id: "xtn",
      name: "Xuân Tình Nguyện",
      tag: "Cộng ĐRL · Hồi máu",
      power: 22,
      heal: 22,
      pp: 8,
      maxPp: 8,
      desc: "Đánh Boss + hồi 22 điểm (trong trần ĐRL).",
    },
    {
      id: "newshub",
      name: "Bật NewsHub Radar",
      tag: "Khiên · Phá Incursion",
      power: 0,
      shield: true,
      pp: 6,
      maxPp: 6,
      desc: "Giải Choáng/Lú lẫn, tạo KHIÊN chặn Information Incursion & tăng ATK!",
    },
    {
      id: "do_an",
      name: "All-In Đồ Án Cuối Kỳ",
      tag: "Chí mạng · Sát thương lớn",
      power: 48,
      recoil: 8,
      pp: 5,
      maxPp: 5,
      desc: "Đòn cực mạnh, dễ chí mạng (tốn 8 thể lực).",
    },
  ];

  function createFreshBag() {
    return [
      { id: "trasua", name: "Trà Sữa 227 NVC", qty: 3, desc: "Hồi +35 HP / ĐRL" },
      { id: "caphe", name: "Cà Phê KTX", qty: 2, desc: "Giải Choáng/Lú lẫn/Nguyền +20 HP" },
      { id: "newshub_pass", name: "Thông Báo Sớm NewsHub", qty: 2, desc: "Phá trần ĐRL về 100 + bật Khiên!" },
      { id: "quychuan", name: "Sổ Tay Quy Chế", qty: 2, desc: "Tăng 40% sát thương 2 lượt" },
    ];
  }

  // ---------- Boss Definitions ----------
  function createBoss(bossIdx) {
    if (bossIdx === 0) {
      return {
        index: 0,
        id: "drl_steel",
        name: "DRL-METAGOLEM",
        megaName: "MEGA DRL-TITAN X",
        lv: "Lv.50",
        types: [{ label: "THÉP (ĐRL)", cls: "steel" }],
        megaTypes: [
          { label: "MEGA THÉP", cls: "mega" },
          { label: "MỤC 6 MỚI", cls: "steel" },
        ],
        hp: 200,
        maxHp: 200,
        isMega: false,
        chargingIncursion: false,
        incursionUsedCount: 0,
        turnCount: 0,
        enraged: false,
        introText:
          "Một con quái vật hệ THÉP khổng lồ xuất hiện! Đó là DRL-METAGOLEM — Quái Vật Điểm Rèn Luyện!",
        infoText:
          "BOSS 1 (HỆ THÉP): Có Confusion (mất ĐRL vì không hiểu luật), Explosion of News (gây Choáng), Late Updates (trừ ĐRL). Dưới 55% HP sẽ MEGA EVOLVE giới hạn trần ĐRL của bạn và tung INFORMATION INCURSION xóa sạch ĐRL nếu bạn không bật NewsHub Radar!",
      };
    }
    return {
      index: 1,
      id: "gpa_ghost",
      name: "GPA-PHANTOM REAPER",
      megaName: "GPA-PHANTOM REAPER",
      lv: "Lv.65",
      types: [
        { label: "MA", cls: "ghost" },
        { label: "BÓNG TỐI", cls: "dark" },
      ],
      megaTypes: [],
      hp: 240,
      maxHp: 240,
      isMega: false,
      chargingVoid: false,
      turnCount: 0,
      enraged: false,
      introText:
        "Bóng tối bao trùm giảng đường... GPA-PHANTOM REAPER (Hệ MA & BÓNG TỐI — Quái Vật Điểm Môn Học) trỗi dậy!",
      infoText:
        "BOSS 2 (HỆ MA / BÓNG TỐI): Có Shadow Bell Curve (giảm ATK), Phantom Deadline 23:59 (gây Nguyền rủa mất máu mỗi lượt), Retake Curse (hút điểm để hồi máu cho Boss) và Void Academic Warning F (0.0)!",
    };
  }

  let battle = null;

  function initBattle(bossIdx = 0) {
    mode = "battle";
    busy = true;
    particles = [];
    floatingTexts = [];
    $("overworldUi").classList.add("hidden");
    $("battleHud").classList.remove("hidden");
    $("endPanel").classList.add("hidden");

    const boss = createBoss(bossIdx);
    const moves = PLAYER_MOVES.map((m) => ({ ...m }));

    battle = {
      bossIdx,
      boss,
      player: {
        hp: 100,
        maxHp: 100,
        hpCap: 100, // Reduced by Mega DRL-Titan X (e.g. 70/100)!
        confusedTurns: 0,
        stunned: false,
        cursedTurns: 0,
        shieldTurns: 0,
        atkBuffTurns: 0,
        atkDebuffTurns: 0,
        blinkTimer: 0,
        shakeTimer: 0,
      },
      bossBlinkTimer: 0,
      bossShakeTimer: 0,
      moves,
      bag: createFreshBag(),
      over: false,
      won: false,
    };

    RetroAudio.ensureCtx();
    RetroAudio.startBgm(bossIdx === 0 ? "boss1" : "boss2");
    updateHud();
    hideAllActionPanels();

    showDialogue(boss.introText, () => {
      busy = false;
      showMainMenu();
    });
  }

  // ---------- Dialogue Typewriter ----------
  let typingTimer = null;
  function showDialogue(text, onDone = null, holdMs = 1050) {
    if (typingTimer) clearInterval(typingTimer);
    const el = $("dialogueText");
    const cur = $("dialogueCursor");
    el.textContent = "";
    cur.classList.add("hidden");
    let i = 0;
    typingTimer = setInterval(() => {
      el.textContent += text[i] || "";
      i++;
      if (i >= text.length) {
        clearInterval(typingTimer);
        typingTimer = null;
        cur.classList.remove("hidden");
        if (onDone) setTimeout(onDone, holdMs);
      }
    }, 18);
  }

  // ---------- UI Panels ----------
  function hideAllActionPanels() {
    $("mainMenuPanel").classList.add("hidden");
    $("movesPanel").classList.add("hidden");
    $("bagPanel").classList.add("hidden");
    $("endPanel").classList.add("hidden");
  }

  function showMainMenu() {
    if (!battle || battle.over) return;
    hideAllActionPanels();
    $("mainMenuPanel").classList.remove("hidden");
    const metric = battle.bossIdx === 0 ? "ĐRL" : "GPA";
    $("dialogueText").textContent = `SV HCMUS sẽ làm gì tiếp theo? (${metric}: ${battle.player.hp}/${battle.player.hpCap})`;
  }

  function showMovesMenu() {
    hideAllActionPanels();
    const panel = $("movesPanel");
    panel.innerHTML =
      battle.moves
        .map(
          (m, idx) => `
      <button class="cmd-btn" data-move-idx="${idx}" ${m.pp <= 0 ? "disabled" : ""}>
        <span>${m.name}</span>
        <span class="move-meta">${m.tag} · PP ${m.pp}/${m.maxPp}</span>
      </button>`
        )
        .join("") + `<button class="cmd-btn back-btn" data-back="1">← Quay lại</button>`;
    panel.classList.remove("hidden");
  }

  function showBagMenu() {
    hideAllActionPanels();
    const panel = $("bagPanel");
    panel.innerHTML =
      battle.bag
        .map(
          (it, idx) => `
      <button class="cmd-btn" data-item-idx="${idx}" ${it.qty <= 0 ? "disabled" : ""}>
        <span>${it.name} (x${it.qty})</span>
        <span class="move-meta">${it.desc}</span>
      </button>`
        )
        .join("") + `<button class="cmd-btn back-btn" data-back="1">← Quay lại</button>`;
    panel.classList.remove("hidden");
  }

  function showEndMenu(won) {
    hideAllActionPanels();
    const btn = $("btnNextOrRetry");
    if (won && battle.bossIdx === 0) {
      btn.textContent = "👻 ĐẤU BOSS 2: QUÁI VẬT MÔN HỌC (GPA)";
    } else if (won && battle.bossIdx === 1) {
      btn.textContent = "🏆 CHƠI LẠI TỪ BOSS 1";
    } else {
      btn.textContent = "🔄 PHỤC THÙ NGAY";
    }
    $("endPanel").classList.remove("hidden");
  }

  // ---------- HUD Sync ----------
  function updateHud() {
    if (!battle) return;
    const b = battle.boss;
    const p = battle.player;

    $("enemyName").textContent = b.isMega ? b.megaName : b.name;
    $("enemyLv").textContent = b.isMega ? "MEGA" : b.lv;
    const types = b.isMega && b.megaTypes.length ? b.megaTypes : b.types;
    $("enemyTypes").innerHTML = types.map((t) => `<span class="type-pill ${t.cls}">${t.label}</span>`).join("");

    const ePct = Math.max(0, Math.min(100, (b.hp / b.maxHp) * 100));
    const eFill = $("enemyHpFill");
    eFill.style.width = `${ePct}%`;
    eFill.className = `hp-fill ${ePct <= 25 ? "crit" : ePct <= 50 ? "warn" : ""}`;
    $("enemyHpNum").textContent = `${Math.max(0, b.hp)}/${b.maxHp}`;

    const eTags = [];
    if (b.chargingIncursion) eTags.push(`<span class="st-tag incursion">INCURSION!</span>`);
    if (b.chargingVoid) eTags.push(`<span class="st-tag curse">VOID F!</span>`);
    if (b.isMega) eTags.push(`<span class="st-tag conf">GIỚI HẠN ĐRL</span>`);
    $("enemyStatusText").innerHTML = eTags.join("");

    // Player HUD
    const isBoss2 = battle.bossIdx === 1;
    $("playerHpLabel").textContent = isBoss2 ? "GPA" : "ĐRL";
    const pPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
    const pFill = $("playerHpFill");
    pFill.style.width = `${pPct}%`;
    pFill.className = `hp-fill ${pPct <= 25 ? "crit" : pPct <= 55 ? "warn" : ""}`;

    // Locked Max HP Cap overlay (Mega DRL-Titan X mechanic!)
    const lockedPct = Math.max(0, 100 - (p.hpCap / p.maxHp) * 100);
    $("playerCapLock").style.width = `${lockedPct}%`;
    const capBadge = $("playerCapBadge");
    if (p.hpCap < p.maxHp) {
      capBadge.textContent = `TRẦN ĐRL: ${p.hpCap}`;
      capBadge.classList.remove("hidden");
    } else {
      capBadge.classList.add("hidden");
    }

    if (isBoss2) {
      const gpaVal = ((Math.max(0, p.hp) / 100) * 4.0).toFixed(2);
      $("playerHpNum").textContent = `${gpaVal}/4.00`;
    } else {
      $("playerHpNum").textContent = `${Math.max(0, p.hp)}/${p.hpCap}`;
    }

    const pTags = [];
    if (p.shieldTurns > 0) pTags.push(`<span class="st-tag shield">NEWSHUB SHIELD</span>`);
    if (p.confusedTurns > 0) pTags.push(`<span class="st-tag conf">LÚ LẪN</span>`);
    if (p.stunned) pTags.push(`<span class="st-tag stun">CHOÁNG</span>`);
    if (p.cursedTurns > 0) pTags.push(`<span class="st-tag curse">NGUYỀN</span>`);
    $("playerStatusText").innerHTML = pTags.join("");
  }

  // ---------- Visual FX Helpers ----------
  function spawnParticles(x, y, colors, count = 20, speed = 4) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1 + Math.random() * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1,
        size: 3 + Math.floor(Math.random() * 4),
        color: colors[i % colors.length],
        life: 24 + Math.floor(Math.random() * 20),
      });
    }
  }

  function addFloatText(x, y, text, color = "#ef4444") {
    floatingTexts.push({ x, y, text, color, life: 48 });
  }

  function triggerFlash(color, alpha = 0.75) {
    flashColor = color;
    flashAlpha = alpha;
  }

  function showCinematic(text, durationMs = 1500, cb = null) {
    const ov = $("cinematicOverlay");
    $("cinematicText").innerHTML = text;
    ov.classList.remove("hidden");
    setTimeout(() => {
      ov.classList.add("hidden");
      if (cb) cb();
    }, durationMs);
  }

  // ---------- Damage / Heal Helpers ----------
  function damageBoss(dmg, isCrit = false) {
    battle.boss.hp = Math.max(0, battle.boss.hp - dmg);
    battle.bossBlinkTimer = 20;
    battle.bossShakeTimer = 14;
    screenShake = isCrit ? 12 : 6;
    spawnParticles(345, 118, isCrit ? ["#fde047", "#f97316", "#ffffff"] : ["#38bdf8", "#f8fafc", "#f59e0b"], isCrit ? 28 : 16, 4.5);
    addFloatText(340, 88, isCrit ? `-${dmg} CRIT!` : `-${dmg}`, isCrit ? "#fde047" : "#ffffff");
    updateHud();
  }

  function damagePlayer(dmg, label = null, color = "#ef4444") {
    battle.player.hp = Math.max(0, battle.player.hp - dmg);
    battle.player.blinkTimer = 20;
    battle.player.shakeTimer = 14;
    screenShake = Math.min(18, Math.max(6, Math.floor(dmg / 3)));
    spawnParticles(128, 222, [color, "#f8fafc", "#f97316"], 18, 4);
    addFloatText(115, 185, label || `-${dmg}`, color);
    updateHud();
  }

  function healPlayer(amount) {
    const p = battle.player;
    const before = p.hp;
    p.hp = Math.min(p.hpCap, p.hp + amount);
    const actual = p.hp - before;
    RetroAudio.sfx.heal();
    spawnParticles(128, 220, ["#22c55e", "#86efac", "#fde047"], 16, 3);
    addFloatText(115, 185, actual > 0 ? `+${actual}` : "CHẠM TRẦN!", actual > 0 ? "#4ade80" : "#f59e0b");
    updateHud();
    return actual;
  }

  // ---------- Turn Resolution ----------
  function executePlayerMove(moveIdx) {
    if (busy || !battle || battle.over) return;
    const move = battle.moves[moveIdx];
    if (!move || move.pp <= 0) return;

    busy = true;
    hideAllActionPanels();
    RetroAudio.sfx.confirm();
    const p = battle.player;

    // 1. Check Stunned (from Explosion of News!) — except Bật NewsHub Radar can break stun!
    if (p.stunned && !move.shield) {
      p.stunned = false;
      updateHud();
      showDialogue("SV HCMUS bị CHOÁNG vì bùng nổ tin tức (Explosion of News), mất lượt này!", () => {
        endPlayerTurn();
      });
      return;
    }

    // 2. Check Confused (from Confusion!)
    if (p.confusedTurns > 0) {
      p.confusedTurns--;
      if (!move.shield && Math.random() < 0.38) {
        RetroAudio.sfx.confusion();
        damagePlayer(10, "-10 LÚ LẪN!", "#f59e0b");
        showDialogue("SV HCMUS đang LÚ LẪN không hiểu quy chế, tự nộp nhầm minh chứng và mất 10 điểm!", () => {
          if (!checkBattleOver()) endPlayerTurn();
        });
        return;
      }
    }

    move.pp--;

    // 3. Move: Bật NewsHub Radar (Defensive / Anti-Incursion!)
    if (move.shield) {
      p.shieldTurns = 2;
      p.stunned = false;
      p.confusedTurns = 0;
      p.cursedTurns = 0;
      p.atkBuffTurns = 2;
      RetroAudio.sfx.shield();
      triggerFlash("#38bdf8", 0.38);
      spawnParticles(128, 218, ["#38bdf8", "#0284c7", "#fde047"], 26, 4.5);
      updateHud();
      showDialogue(
        "SV HCMUS bật NEWSHUB RADAR! Xóa mọi trạng thái xấu, dựng KHIÊN chống Information Incursion và tăng mạnh sát thương!",
        () => endPlayerTurn(),
        1250
      );
      return;
    }

    // 4. Offensive Moves
    let mult = 1.0;
    if (p.atkBuffTurns > 0) mult *= 1.35;
    if (p.atkDebuffTurns > 0) mult *= 0.8;
    const isCrit = move.id === "do_an" ? Math.random() < 0.45 : Math.random() < 0.14;
    if (isCrit) mult *= 1.4;
    const dmg = Math.round((move.power + Math.floor(Math.random() * 8)) * mult);

    if (isCrit) RetroAudio.sfx.crit();
    else RetroAudio.sfx.hit();

    damageBoss(dmg, isCrit);

    let msg = `SV HCMUS dùng ${move.name}! Gây ${dmg} sát thương${isCrit ? " (CHÍ MẠNG!)" : ""}!`;
    if (move.heal) {
      const gained = healPlayer(move.heal);
      msg += gained > 0 ? ` Hồi +${gained} điểm!` : ` (Đã chạm trần ${p.hpCap}!)`;
    }
    if (move.recoil && battle.boss.hp > 0) {
      p.hp = Math.max(1, p.hp - move.recoil);
      updateHud();
      msg += ` (Thức khuya mất ${move.recoil} thể lực).`;
    }

    showDialogue(msg, () => {
      if (!checkBattleOver()) checkMegaEvolutionThenBossTurn();
    });
  }

  function useBagItem(itemIdx) {
    if (busy || !battle || battle.over) return;
    const it = battle.bag[itemIdx];
    if (!it || it.qty <= 0) return;

    busy = true;
    hideAllActionPanels();
    it.qty--;
    const p = battle.player;

    if (it.id === "trasua") {
      const g = healPlayer(35);
      showDialogue(
        g > 0
          ? `Uống Trà Sữa 227 NVC! Hồi +${g} điểm (trần hiện tại ${p.hpCap}).`
          : `Uống Trà Sữa 227 NVC nhưng thanh điểm đang bị khóa ở trần ${p.hpCap}!`,
        () => endPlayerTurn()
      );
    } else if (it.id === "caphe") {
      p.stunned = false;
      p.confusedTurns = 0;
      p.cursedTurns = 0;
      const g = healPlayer(20);
      showDialogue(`Uống Cà Phê KTX! Tỉnh táo hoàn toàn, giải mọi hiệu ứng xấu & hồi +${g} điểm!`, () => endPlayerTurn());
    } else if (it.id === "newshub_pass") {
      p.hpCap = 100;
      p.shieldTurns = 2;
      RetroAudio.sfx.shield();
      triggerFlash("#0ea5e9", 0.45);
      updateHud();
      showDialogue(
        "Dùng THÔNG BÁO SỚM NEWSHUB! Phá vỡ Giới hạn trần ĐRL về 100/100 và kích hoạt KHIÊN phòng thủ!",
        () => endPlayerTurn(),
        1250
      );
    } else if (it.id === "quychuan") {
      p.atkBuffTurns = 3;
      p.atkDebuffTurns = 0;
      RetroAudio.sfx.confirm();
      updateHud();
      showDialogue("Đọc kỹ Sổ Tay Quy Chế HCMUS! Sát thương tăng mạnh 40% trong 3 lượt!", () => endPlayerTurn());
    }
  }

  function endPlayerTurn() {
    const p = battle.player;
    // Curse DoT from Boss 2
    if (p.cursedTurns > 0) {
      p.cursedTurns--;
      RetroAudio.sfx.ghostAttack();
      damagePlayer(8, "-8 NGUYỀN", "#a855f7");
      showDialogue("Lời nguyền Phantom Deadline làm bạn mất thêm 8 điểm!", () => {
        if (!checkBattleOver()) checkMegaEvolutionThenBossTurn();
      });
      return;
    }
    checkMegaEvolutionThenBossTurn();
  }

  // ---------- MEGA EVOLUTION TRIGGER (Boss 1: Quái vật ĐRL) ----------
  function checkMegaEvolutionThenBossTurn() {
    const b = battle.boss;
    if (b.index === 0 && !b.isMega && b.hp <= b.maxHp * 0.55) {
      b.isMega = true;
      b.hp = Math.min(b.maxHp, b.hp + 45);
      // Apply the NEW ĐRL RULE: Point Cap reduces max obtainable ĐRL (HP Cap)!
      battle.player.hpCap = 70;
      if (battle.player.hp > battle.player.hpCap) {
        battle.player.hp = battle.player.hpCap;
      }

      RetroAudio.sfx.megaEvolve();
      RetroAudio.startBgm("mega");
      triggerFlash("#ec4899", 0.85);
      screenShake = 16;
      spawnParticles(345, 118, ["#ec4899", "#f59e0b", "#38bdf8", "#ffffff"], 45, 6);
      updateHud();

      showCinematic("⚡ MEGA EVOLUTION ⚡<br/>MEGA DRL-TITAN X<br/>(QUY CHẾ MỚI · MỤC 6)", 1900, () => {
        showDialogue(
          "DRL-METAGOLEM tiến hóa MEGA thành MEGA DRL-TITAN X! Quy chế mới thêm MỤC 6 và KHÓA TRẦN ĐRL của bạn xuống tối đa 70/100!",
          () => executeBossTurn(),
          1600
        );
      });
      return;
    }

    // Boss 2 Enrage at <= 45% HP
    if (b.index === 1 && !b.enraged && b.hp <= b.maxHp * 0.45) {
      b.enraged = true;
      RetroAudio.sfx.ghostAttack();
      triggerFlash("#7e22ce", 0.7);
      screenShake = 12;
      spawnParticles(345, 118, ["#a855f7", "#22d3ee", "#ef4444"], 36, 5.5);
      showCinematic("👻 BÓNG TỐI CẢNH BÁO HỌC VỤ 👻<br/>GPA-PHANTOM REAPER CUỒNG NỘ!", 1500, () => {
        executeBossTurn();
      });
      return;
    }

    executeBossTurn();
  }

  // ---------- BOSS AI (Boss 1 Steel/Mega & Boss 2 Ghost/Dark) ----------
  function executeBossTurn() {
    if (!battle || battle.over) return;
    const b = battle.boss;
    const p = battle.player;
    b.turnCount++;

    // Decrement player buffs at end of round later
    const tickBuffs = () => {
      if (p.shieldTurns > 0) p.shieldTurns--;
      if (p.atkBuffTurns > 0) p.atkBuffTurns--;
      if (p.atkDebuffTurns > 0) p.atkDebuffTurns--;
      updateHud();
    };

    // ==================== BOSS 1: DRL-METAGOLEM & MEGA DRL-TITAN X ====================
    if (b.index === 0) {
      // Phase 2 Ultimate Release: INFORMATION INCURSION!
      if (b.chargingIncursion) {
        b.chargingIncursion = false;
        RetroAudio.sfx.incursionBlast();
        triggerFlash("#ec4899", 0.92);
        screenShake = 22;
        spawnParticles(128, 220, ["#ec4899", "#38bdf8", "#f59e0b", "#ffffff"], 55, 7);

        showCinematic("💥 INFORMATION INCURSION 💥<br/>SỤP ĐỔ ĐA NGUỒN THÔNG TIN!", 1650, () => {
          if (p.shieldTurns > 0) {
            damagePlayer(14, "-14 (CHẶN!)", "#38bdf8");
            showDialogue(
              "KHIÊN NEWSHUB RADAR đã đồng bộ kịp toàn bộ thông báo! Bạn chặn đứng INFORMATION INCURSION và chỉ mất 14 ĐRL!",
              () => {
                tickBuffs();
                if (!checkBattleOver()) {
                  busy = false;
                  showMainMenu();
                }
              },
              1450
            );
          } else {
            // Wipes ALL remaining ĐRL to 0 (Doomsday-inspired Information Incursion!)
            const wipeDmg = p.hp;
            damagePlayer(wipeDmg, `-${wipeDmg} XÓA SẠCH ĐRL!`, "#ec4899");
            showDialogue(
              "INFORMATION INCURSION nghiền nát mọi nguồn tin! Toàn bộ Điểm Rèn Luyện của sinh viên bị TRỪ SẠCH VỀ 0/100!",
              () => {
                tickBuffs();
                checkBattleOver();
              },
              1500
            );
          }
        });
        return;
      }

      // Mega Boss charges INFORMATION INCURSION every 3rd turn after Mega Evolve
      if (b.isMega && (b.incursionUsedCount === 0 || b.turnCount % 3 === 0)) {
        b.chargingIncursion = true;
        b.incursionUsedCount++;
        RetroAudio.sfx.incursionCharge();
        triggerFlash("#38bdf8", 0.5);
        screenShake = 10;
        updateHud();
        showDialogue(
          "⚠️ MEGA DRL-TITAN X đang tích tụ INFORMATION INCURSION! Lượt tới sẽ TRỪ SẠCH toàn bộ ĐRL của bạn — hãy bật NewsHub Radar ngay!",
          () => {
            tickBuffs();
            busy = false;
            showMainMenu();
          },
          1500
        );
        return;
      }

      // Standard Boss 1 Moves: Confusion, Explosion of News, Late Updates
      const roll = Math.random();
      const shieldMult = p.shieldTurns > 0 ? 0.5 : 1.0;

      if (roll < 0.34) {
        // 1. CONFUSION (Mất điểm rèn luyện vì không hiểu luật)
        RetroAudio.sfx.confusion();
        const dmg = Math.round(16 * shieldMult);
        damagePlayer(dmg, `-${dmg} ĐRL`, "#f59e0b");
        if (p.shieldTurns === 0) p.confusedTurns = 2;
        updateHud();
        showDialogue(
          `${b.isMega ? b.megaName : b.name} tung CONFUSION! Sinh viên không hiểu luật quy chế, mất ${dmg} ĐRL${p.shieldTurns === 0 ? " và rơi vào trạng thái LÚ LẪN!" : " (Khiên đã chặn Lú lẫn!)"}`,
          () => {
            tickBuffs();
            if (!checkBattleOver()) {
              busy = false;
              showMainMenu();
            }
          }
        );
      } else if (roll < 0.67) {
        // 2. EXPLOSION OF NEWS (Gây choáng!)
        RetroAudio.sfx.explosion();
        triggerFlash("#f97316", 0.6);
        const dmg = Math.round(18 * shieldMult);
        damagePlayer(dmg, `-${dmg} CHOÁNG!`, "#f97316");
        if (p.shieldTurns === 0) p.stunned = true;
        updateHud();
        showDialogue(
          `${b.isMega ? b.megaName : b.name} tung EXPLOSION OF NEWS! Hàng chục thông báo rác nổ tung gây ${dmg} sát thương${p.shieldTurns === 0 ? " và làm bạn CHOÁNG mất lượt!" : " (Khiên chặn Choáng!)"}`,
          () => {
            tickBuffs();
            if (!checkBattleOver()) {
              busy = false;
              showMainMenu();
            }
          }
        );
      } else {
        // 3. LATE UPDATES (Trừ điểm rèn luyện nặng + siết trần nếu đang Mega!)
        RetroAudio.sfx.lateUpdate();
        const dmg = Math.round((b.isMega ? 26 : 22) * shieldMult);
        damagePlayer(dmg, `-${dmg} TRỄ HẠN!`, "#ef4444");
        let extra = "";
        if (b.isMega && p.hpCap > 55 && p.shieldTurns === 0) {
          p.hpCap -= 10;
          if (p.hp > p.hpCap) p.hp = p.hpCap;
          extra = ` Trần ĐRL bị siết thêm xuống ${p.hpCap}/100!`;
          updateHud();
        }
        showDialogue(
          `${b.isMega ? b.megaName : b.name} tung LATE UPDATES! Form đăng ký đã đóng từ hôm qua — trừ thẳng ${dmg} ĐRL!${extra}`,
          () => {
            tickBuffs();
            if (!checkBattleOver()) {
              busy = false;
              showMainMenu();
            }
          }
        );
      }
      return;
    }

    // ==================== BOSS 2: GPA-PHANTOM REAPER (GHOST / DARK) ====================
    const shieldMult = p.shieldTurns > 0 ? 0.45 : 1.0;

    if (b.chargingVoid) {
      b.chargingVoid = false;
      RetroAudio.sfx.incursionBlast();
      triggerFlash("#6b21a8", 0.85);
      screenShake = 18;
      spawnParticles(128, 220, ["#6b21a8", "#22d3ee", "#ef4444"], 45, 6);
      const dmg = Math.round(52 * shieldMult);
      showCinematic("💀 VOID ACADEMIC WARNING 💀<br/>ĐIỂM F (0.0) NUỐT CHỬNG!", 1500, () => {
        damagePlayer(dmg, `-${dmg} VOID F!`, "#a855f7");
        showDialogue(
          `GPA-PHANTOM REAPER giáng đòn VOID ACADEMIC WARNING! ${p.shieldTurns > 0 ? `Khiên NewsHub giảm sát thương còn -${dmg}!` : `Bảng điểm chìm trong bóng tối, mất ${dmg} GPA!`}`,
          () => {
            tickBuffs();
            if (!checkBattleOver()) {
              busy = false;
              showMainMenu();
            }
          }
        );
      });
      return;
    }

    if (b.enraged && b.turnCount % 3 === 0) {
      b.chargingVoid = true;
      RetroAudio.sfx.ghostAttack();
      triggerFlash("#3b0764", 0.55);
      updateHud();
      showDialogue(
        "⚠️ GPA-PHANTOM REAPER đang triệu hồi VOID ACADEMIC WARNING (F-0.0)! Hãy dựng Khiên NewsHub Radar hoặc dứt điểm ngay!",
        () => {
          tickBuffs();
          busy = false;
          showMainMenu();
        },
        1400
      );
      return;
    }

    const roll2 = Math.random();
    if (roll2 < 0.34) {
      // 1. SHADOW BELL CURVE (Dark — damage + ATK down)
      RetroAudio.sfx.ghostAttack();
      const dmg = Math.round(20 * shieldMult);
      damagePlayer(dmg, `-${dmg} BELL CURVE`, "#7e22ce");
      if (p.shieldTurns === 0) p.atkDebuffTurns = 2;
      showDialogue(
        `GPA-PHANTOM REAPER dùng SHADOW BELL CURVE! Kéo phổ điểm cả lớp tụt dốc, mất ${dmg} GPA và giảm sát thương của bạn!`,
        () => {
          tickBuffs();
          if (!checkBattleOver()) {
            busy = false;
            showMainMenu();
          }
        }
      );
    } else if (roll2 < 0.67) {
      // 2. PHANTOM DEADLINE 23:59 (Ghost — damage + Curse DoT)
      RetroAudio.sfx.ghostAttack();
      triggerFlash("#22d3ee", 0.35);
      const dmg = Math.round(18 * shieldMult);
      damagePlayer(dmg, `-${dmg} 23:59!`, "#22d3ee");
      if (p.shieldTurns === 0) p.cursedTurns = 2;
      updateHud();
      showDialogue(
        `GPA-PHANTOM REAPER dùng PHANTOM DEADLINE 23:59! Bỗng dưng hiện ra bài tập bí ẩn, trừ ${dmg} GPA${p.shieldTurns === 0 ? " và gieo LỜI NGUYỀN mất máu mỗi lượt!" : "!"}`,
        () => {
          tickBuffs();
          if (!checkBattleOver()) {
            busy = false;
            showMainMenu();
          }
        }
      );
    } else {
      // 3. RETAKE CURSE (Ghost/Dark — drains HP to heal boss!)
      RetroAudio.sfx.ghostAttack();
      const dmg = Math.round(22 * shieldMult);
      const drain = Math.round(dmg * 0.65);
      damagePlayer(dmg, `-${dmg} HỌC LẠI!`, "#c084fc");
      b.hp = Math.min(b.maxHp, b.hp + drain);
      addFloatText(340, 88, `+${drain} HÚT ĐIỂM`, "#a855f7");
      updateHud();
      showDialogue(
        `GPA-PHANTOM REAPER tung RETAKE CURSE (Lời Nguyền Học Lại)! Hút ${dmg} GPA và hồi lại +${drain} HP cho chính nó!`,
        () => {
          tickBuffs();
          if (!checkBattleOver()) {
            busy = false;
            showMainMenu();
          }
        }
      );
    }
  }

  function checkBattleOver() {
    if (battle.boss.hp <= 0) {
      battle.over = true;
      battle.won = true;
      RetroAudio.stopBgm();
      RetroAudio.sfx.victory();
      triggerFlash("#fde047", 0.7);
      spawnParticles(345, 118, ["#fde047", "#38bdf8", "#22c55e", "#ffffff"], 55, 6);

      const msg =
        battle.bossIdx === 0
          ? "🎉 CHIẾN THẮNG! Bạn đã đánh bại MEGA DRL-TITAN X, giữ vững ĐRL Xuất sắc! Phía trước còn Trùm Cuối: Quái vật Điểm Môn Học (Hệ Ma & Bóng tối)!"
          : "🏆 HUYỀN THOẠI HCMUS! Bạn đã hạ gục cả Quái Vật ĐRL lẫn GPA-PHANTOM REAPER — Đạt Học Bổng & Tốt Nghiệp Loại Xuất Sắc!";

      showDialogue(msg, () => {
        busy = false;
        showEndMenu(true);
      }, 900);
      return true;
    }

    if (battle.player.hp <= 0) {
      battle.over = true;
      battle.won = false;
      RetroAudio.stopBgm();
      RetroAudio.sfx.defeat();
      triggerFlash("#dc2626", 0.65);

      const msg =
        battle.bossIdx === 0
          ? "💀 THẤT BẠI! Điểm Rèn Luyện đã về 0 vì INFORMATION INCURSION / Trễ hạn! Mẹo: Hãy dùng 'Bật NewsHub Radar' khi Boss tích tụ Incursion!"
          : "💀 CẢNH BÁO HỌC VỤ! GPA đã chạm đáy 0.00 trước GPA-PHANTOM REAPER! Hãy phục thù ngay!";

      showDialogue(msg, () => {
        busy = false;
        showEndMenu(false);
      }, 900);
      return true;
    }
    return false;
  }

  // ---------- Overworld Movement & Encounter Transition ----------
  function startEncounterTransition(bossIdx = 0) {
    if (mode === "transition") return;
    mode = "transition";
    transitionProgress = 0;
    pendingBossIndex = bossIdx;
    $("overworldUi").classList.add("hidden");
    RetroAudio.ensureCtx();
    RetroAudio.stopBgm();
    RetroAudio.sfx.encounter();
  }

  function returnToOverworld() {
    mode = "overworld";
    busy = false;
    battle = null;
    ow.px = 7;
    ow.py = 7;
    ow.dir = "up";
    $("battleHud").classList.add("hidden");
    hideAllActionPanels();
    $("overworldUi").classList.remove("hidden");
    $("dialogueText").textContent =
      "Sân trường ĐH KHTN (227 NVC): Di chuyển lên cổng trên cùng hoặc bấm 'VÀO TRẬN NGAY' để khiêu chiến Boss!";
    RetroAudio.startBgm("overworld");
  }

  function moveOverworld(dir) {
    if (mode !== "overworld" || ow.cooldown > 0) return;
    RetroAudio.ensureCtx();
    RetroAudio.startBgm("overworld");
    ow.dir = dir;
    let nx = ow.px;
    let ny = ow.py;
    if (dir === "up") ny--;
    if (dir === "down") ny++;
    if (dir === "left") nx--;
    if (dir === "right") nx++;

    // Keep within courtyard bounds (trees on cols 0..1 & 13..14, fences on row 8)
    if (nx < 2 || nx > 12 || ny < 1 || ny > 8) return;
    // Notice board obstacle at (3, 3)
    if (nx === 3 && ny === 3) {
      RetroAudio.sfx.blip();
      $("dialogueText").textContent =
        "📌 BẢNG TIN HCMUS: 'Cảnh báo! Quái vật ĐRL hệ Thép đang phục kích ở cổng trường phía trên!'";
      return;
    }
    // Guard NPC at (9, 1)
    if (nx === 9 && ny === 1) {
      RetroAudio.sfx.blip();
      $("dialogueText").textContent =
        "👮 Bảo vệ KHTN: 'Nhớ bật NewsHub Radar khi Mega Boss tích tụ Information Incursion nhé sinh viên!'";
      return;
    }

    ow.px = nx;
    ow.py = ny;
    ow.step++;
    ow.cooldown = 6;

    // Trigger Boss 1 when stepping up to the Campus Gate (row 1, cols 5..8) or tall grass right (col 12)
    if ((ny === 1 && nx >= 5 && nx <= 8) || (nx === 12 && ny >= 5 && ny <= 7)) {
      startEncounterTransition(0);
    }
  }

  // ---------- Canvas Render Loop ----------
  function drawOverworld() {
    // 1. Lavender-slate pebbled GBC courtyard (inspired by user's uploaded Pokémon screenshot!)
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 15; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#7c80b8" : "#7478b0";
        ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
        // Subtle pixel pebble texture
        ctx.fillStyle = "#8f93c9";
        ctx.fillRect(c * TILE + 6, r * TILE + 8, 4, 2);
        ctx.fillRect(c * TILE + 20, r * TILE + 22, 4, 2);
      }
    }

    // 2. Top HCMUS Campus Building / Gate
    ctx.fillStyle = "#475569";
    ctx.fillRect(4 * TILE, 0, 7 * TILE, TILE);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(4 * TILE + 4, 4, 7 * TILE - 8, TILE - 10);
    // Glowing Boss Gate Door
    const pulse = 0.5 + 0.5 * Math.sin(frame * 0.14);
    ctx.fillStyle = `rgba(239, 68, 68, ${0.4 + pulse * 0.45})`;
    ctx.fillRect(6 * TILE + 4, 6, 2 * TILE - 8, TILE - 6);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px monospace";
    ctx.fillText("BOSS GATE", 6 * TILE + 4, 22);

    // 3. Tall grass patches on right side (classic GBC wild encounter grass)
    for (let r = 5; r <= 7; r++) {
      for (let c = 11; c <= 12; c++) {
        ctx.fillStyle = "#2d6a6a";
        ctx.fillRect(c * TILE + 4, r * TILE + 8, 6, 16);
        ctx.fillRect(c * TILE + 14, r * TILE + 6, 6, 18);
        ctx.fillRect(c * TILE + 22, r * TILE + 10, 6, 14);
        ctx.fillStyle = "#14b8a6";
        ctx.fillRect(c * TILE + 5, r * TILE + 8, 3, 6);
        ctx.fillRect(c * TILE + 15, r * TILE + 6, 3, 6);
      }
    }

    // 4. Pine Trees on left & right columns (matching GBC image!)
    for (let r = 0; r < 10; r++) {
      PixelSprites.drawPineTree(ctx, 0, r * TILE, TILE);
      PixelSprites.drawPineTree(ctx, 14 * TILE, r * TILE, TILE);
    }
    PixelSprites.drawPineTree(ctx, 1 * TILE, 0, TILE);
    PixelSprites.drawPineTree(ctx, 13 * TILE, 0, TILE);

    // 5. White Pixel Picket Fences at bottom
    for (let c = 1; c < 14; c++) {
      if (c >= 6 && c <= 8) continue; // Center path gap
      ctx.fillStyle = "#111827";
      ctx.fillRect(c * TILE + 4, 9 * TILE + 4, 24, 24);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(c * TILE + 7, 9 * TILE + 6, 6, 20);
      ctx.fillRect(c * TILE + 18, 9 * TILE + 6, 6, 20);
      ctx.fillRect(c * TILE + 4, 9 * TILE + 14, 24, 5);
    }

    // 6. Notice Board at (3, 3)
    ctx.fillStyle = "#111827";
    ctx.fillRect(3 * TILE + 3, 3 * TILE + 4, 26, 24);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(3 * TILE + 6, 3 * TILE + 7, 20, 15);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(3 * TILE + 8, 3 * TILE + 10, 14, 3);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(3 * TILE + 8, 3 * TILE + 15, 10, 3);

    // 7. NPCs (Guard top-right, 2 students bottom)
    PixelSprites.drawOverworldNPC(ctx, 9 * TILE, 1 * TILE, TILE, "#2563eb", "#1d4ed8");
    PixelSprites.drawOverworldNPC(ctx, 4 * TILE, 8 * TILE, TILE, "#f97316");
    PixelSprites.drawOverworldNPC(ctx, 10 * TILE, 8 * TILE, TILE, "#0f294a");

    // 8. Player (HCMUS Student in white polo + navy shoulders)
    PixelSprites.drawOverworldPlayer(ctx, ow.px * TILE, ow.py * TILE, TILE, ow.dir, ow.step);
  }

  function drawBattleArena() {
    const isBoss2 = battle && battle.bossIdx === 1;
    const isMega = battle && battle.boss.isMega;

    // 1. Dynamic Retro Sky / Arena Gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 320);
    if (isBoss2) {
      grad.addColorStop(0, "#120624");
      grad.addColorStop(0.55, "#2e1065");
      grad.addColorStop(1, "#0f172a");
    } else if (isMega) {
      grad.addColorStop(0, "#1e1b4b");
      grad.addColorStop(0.55, "#4c1d45");
      grad.addColorStop(1, "#1e293b");
    } else {
      grad.addColorStop(0, "#7dd3fc");
      grad.addColorStop(0.58, "#e0f2fe");
      grad.addColorStop(1, "#bae6fd");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 480, 320);

    // Subtle pixel scanline grid / stars
    if (isBoss2 || isMega) {
      ctx.fillStyle = isBoss2 ? "rgba(192,132,252,0.35)" : "rgba(253,224,71,0.35)";
      for (let i = 0; i < 18; i++) {
        const sx = (i * 73 + frame * (isMega ? 1.2 : 0.4)) % 480;
        const sy = (i * 41) % 175;
        ctx.fillRect(Math.floor(sx), sy, 3, 3);
      }
    } else {
      // Distant HCMUS campus pixel skyline silhouette
      ctx.fillStyle = "rgba(2, 132, 199, 0.16)";
      ctx.fillRect(20, 128, 70, 52);
      ctx.fillRect(100, 106, 95, 74);
      ctx.fillRect(210, 134, 80, 46);
      ctx.fillRect(360, 118, 100, 62);
    }

    // 2. Classic Pokémon Oval Battle Platforms
    const drawPlatform = (cx, cy, rx, ry, topCol, rimCol) => {
      ctx.fillStyle = rimCol;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 5, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx - 3, ry - 2, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isBoss2) {
      drawPlatform(350, 166, 95, 25, "#3b0764", "#1e1b4b");
      drawPlatform(128, 282, 115, 28, "#312e81", "#1e1b4b");
    } else if (isMega) {
      drawPlatform(350, 166, 95, 25, "#475569", "#be185d");
      drawPlatform(128, 282, 115, 28, "#334155", "#f59e0b");
    } else {
      drawPlatform(350, 166, 95, 25, "#86efac", "#16a34a");
      drawPlatform(128, 282, 115, 28, "#4ade80", "#15803d");
    }

    // 3. Draw Boss Sprite (Top Right)
    if (battle && battle.boss.hp > 0) {
      const bShakeX = battle.bossShakeTimer > 0 ? (Math.random() - 0.5) * 8 : 0;
      const bOpts = {
        isMega: battle.boss.isMega,
        enraged: battle.boss.enraged,
        chargingIncursion: battle.boss.chargingIncursion,
        blink: battle.bossBlinkTimer > 0,
        shakeX: bShakeX,
      };
      if (battle.bossIdx === 0) {
        PixelSprites.drawSteelBoss(ctx, 278, 52, 4.1, frame, bOpts);
      } else {
        PixelSprites.drawGhostBoss(ctx, 282, 54, 4.3, frame, bOpts);
      }
    }

    // 4. Draw Player Sprite (HCMUS Student Back View, Bottom Left)
    if (battle && battle.player.hp > 0) {
      const pShakeX = battle.player.shakeTimer > 0 ? (Math.random() - 0.5) * 8 : 0;
      PixelSprites.drawStudentBack(ctx, 64, 174, 4.1, frame, {
        blink: battle.player.blinkTimer > 0,
        shakeX: pShakeX,
        shieldActive: battle.player.shieldTurns > 0,
        confused: battle.player.confusedTurns > 0,
        stunned: battle.player.stunned,
        cursed: battle.player.cursedTurns > 0,
      });
    }

    // 5. Particles & Floating Damage Numbers
    particles.forEach((pt) => {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    });

    floatingTexts.forEach((ft) => {
      ctx.font = "bold 16px 'Press Start 2P', monospace";
      ctx.fillStyle = "#090d16";
      ctx.fillText(ft.text, Math.round(ft.x) + 2, Math.round(ft.y) + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    });
  }

  function loop() {
    frame++;
    if (ow.cooldown > 0) ow.cooldown--;

    if (battle) {
      if (battle.bossBlinkTimer > 0) battle.bossBlinkTimer--;
      if (battle.bossShakeTimer > 0) battle.bossShakeTimer--;
      if (battle.player.blinkTimer > 0) battle.player.blinkTimer--;
      if (battle.player.shakeTimer > 0) battle.player.shakeTimer--;
    }

    particles = particles.filter((pt) => {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.14;
      pt.life--;
      return pt.life > 0;
    });

    floatingTexts = floatingTexts.filter((ft) => {
      ft.y -= 0.7;
      ft.life--;
      return ft.life > 0;
    });

    ctx.save();
    if (screenShake > 0) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
      screenShake = Math.max(0, screenShake - 1);
    }

    if (mode === "overworld") {
      drawOverworld();
    } else if (mode === "transition") {
      drawOverworld();
      transitionProgress += 0.045;
      // Classic Pokémon horizontal blind shutter wipe + blink!
      const stripes = 8;
      const sh = 320 / stripes;
      ctx.fillStyle = transitionProgress < 0.25 && Math.floor(frame / 3) % 2 === 0 ? "#ffffff" : "#090d16";
      for (let i = 0; i < stripes; i++) {
        const w = Math.min(480, Math.max(0, (transitionProgress - 0.18) * 620));
        const x = i % 2 === 0 ? 0 : 480 - w;
        ctx.fillRect(x, i * sh, w, sh + 1);
      }
      if (transitionProgress >= 1.0) {
        initBattle(pendingBossIndex);
      }
    } else {
      drawBattleArena();
    }

    if (flashAlpha > 0 && flashColor) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, 480, 320);
      ctx.globalAlpha = 1;
      flashAlpha = Math.max(0, flashAlpha - 0.045);
    }
    ctx.restore();

    requestAnimationFrame(loop);
  }

  // ---------- Event Bindings ----------
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "m") {
      const m = RetroAudio.toggleMute();
      $("btnAudioToggle").textContent = m ? "🔇 TẮT" : "🔊 8-BIT";
      $("btnAudioToggle").classList.toggle("audio-on", !m);
      return;
    }
    if (mode === "overworld") {
      if (k === "arrowup" || k === "w") { e.preventDefault(); moveOverworld("up"); }
      if (k === "arrowdown" || k === "s") { e.preventDefault(); moveOverworld("down"); }
      if (k === "arrowleft" || k === "a") { e.preventDefault(); moveOverworld("left"); }
      if (k === "arrowright" || k === "d") { e.preventDefault(); moveOverworld("right"); }
      if (k === "enter" || k === " ") { e.preventDefault(); startEncounterTransition(0); }
    }
  });

  document.querySelectorAll(".dpad-btn[data-dir]").forEach((btn) => {
    btn.addEventListener("click", () => moveOverworld(btn.dataset.dir));
  });
  $("btnOwInteract").addEventListener("click", () => startEncounterTransition(0));
  $("btnStartBattleQuick").addEventListener("click", () => startEncounterTransition(0));

  $("btnModeOverworld").addEventListener("click", () => { RetroAudio.sfx.blip(); returnToOverworld(); });
  $("btnModeBoss1").addEventListener("click", () => { RetroAudio.sfx.confirm(); startEncounterTransition(0); });
  $("btnModeBoss2").addEventListener("click", () => { RetroAudio.sfx.confirm(); startEncounterTransition(1); });
  $("btnAudioToggle").addEventListener("click", () => {
    RetroAudio.ensureCtx();
    const m = RetroAudio.toggleMute();
    $("btnAudioToggle").textContent = m ? "🔇 TẮT" : "🔊 8-BIT";
    $("btnAudioToggle").classList.toggle("audio-on", !m);
  });

  $("mainMenuPanel").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cmd]");
    if (!btn || busy) return;
    RetroAudio.sfx.blip();
    const cmd = btn.dataset.cmd;
    if (cmd === "fight") showMovesMenu();
    else if (cmd === "bag") showBagMenu();
    else if (cmd === "info") {
      busy = true;
      hideAllActionPanels();
      showDialogue(battle.boss.infoText, () => {
        busy = false;
        showMainMenu();
      }, 1800);
    } else if (cmd === "run") {
      returnToOverworld();
    }
  });

  $("movesPanel").addEventListener("click", (e) => {
    if (e.target.closest("[data-back]")) { RetroAudio.sfx.blip(); showMainMenu(); return; }
    const btn = e.target.closest("[data-move-idx]");
    if (btn) executePlayerMove(Number(btn.dataset.moveIdx));
  });

  $("bagPanel").addEventListener("click", (e) => {
    if (e.target.closest("[data-back]")) { RetroAudio.sfx.blip(); showMainMenu(); return; }
    const btn = e.target.closest("[data-item-idx]");
    if (btn) useBagItem(Number(btn.dataset.itemIdx));
  });

  $("btnNextOrRetry").addEventListener("click", () => {
    RetroAudio.sfx.confirm();
    if (battle && battle.won && battle.bossIdx === 0) initBattle(1);
    else if (battle && battle.won && battle.bossIdx === 1) initBattle(0);
    else initBattle(battle ? battle.bossIdx : 0);
  });

  $("btnBackOverworld").addEventListener("click", () => {
    RetroAudio.sfx.blip();
    returnToOverworld();
  });

  // Boot into GBC Overworld
  loop();
})();
