/* ==========================================================================
   HCMUS RPG — Pixel-Art Boss Cutscene Engine (60 FPS on #battleCanvas)
   1. playMegaOrbCharge  : Final Exam Week erupts -> Reports, SHCD & Deadlines
      fly everywhere -> Fuse into a colossal dark-crimson Orb orbited by
      glowing red -5, -10, -15 numbers!
   2. playIncursionDefeat: Without NewsHub -> Boss hurls the giant Orb ->
      Crimson explosion rains -5/-10/-15 -> Student collapses at 0 ĐRL!
   3. playNewsHubReflect : With NewsHub -> Student raises NewsHub -> Catches
      every scattered notice -> Flips -5/-10/-15 into +5/+10/+15 ✓ ->
      Blasts purified giant Orb straight back into MEGA CODEX ĐRL-X!
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.BattleCutscenes = (() => {
  const SM = window.HCMUSGame.SpritesMonsters;
  const SC = window.HCMUSGame.SpritesChars;
  const Audio = window.HCMUSGame.AudioManager;

  const PAPER_TAGS = ["BÁO CÁO", "SHCD", "KHẢO SÁT", "ĐỒ ÁN", "LỊCH THI", "THU HOẠCH", "MINH CHỨNG", "DEADLINE"];
  const PENALTY_NUMS = ["-5", "-10", "-15", "-10", "-5", "-15", "-10", "-15"];
  const BOSS_ORBIT_NUMS = ["-5", "-10", "-15", "-25", "-10", "-15"];

  // Helper: Draw a single Heavy Thick Pixel-Art Iron Chain Link!
  function drawHeavyChainLink(ctx, x, y, ang, glowRed = true) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(ang);
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(-11, -6, 22, 12);
    ctx.fillStyle = "#475569";
    ctx.fillRect(-9, -4, 18, 8);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-8, -4, 16, 2);
    ctx.fillStyle = glowRed ? "#dc2626" : "#0b1120";
    ctx.fillRect(-5, -2, 10, 4);
    ctx.restore();
  }

  // Draw a Massive Heavy Iron Binding Chain from (x1,y1) -> (x2,y2) + 3 Tight Coils & Giant Padlock around Student!
  function drawBindingChains(ctx, bossX, bossY, stuX, stuY, t, progress = 1.0) {
    if (progress <= 0) return;
    ctx.save();
    const curX = bossX + (stuX - bossX) * progress;
    const curY = bossY + (stuY - bossY) * progress;
    const dx = curX - bossX, dy = curY - bossY;
    const dist = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const links = Math.max(2, Math.floor(dist / 15));

    // Main taut heavy iron chain stretching from Mega Book to Student!
    for (let i = 0; i <= links; i++) {
      const p = i / Math.max(1, links);
      const sag = Math.sin(p * Math.PI) * 14 * (1 - progress * 0.45);
      const lx = bossX + dx * p;
      const ly = bossY + dy * p + sag + Math.sin(t * 9 + i) * 1.2;
      drawHeavyChainLink(ctx, lx, ly, ang + (i % 2 ? 0.14 : -0.14), i % 3 === 0);
    }

    // Once chain reaches Student, wrap 3 thick heavy iron coils tightly around Student + Giant Crimson Padlock!
    if (progress >= 0.88) {
      const wrapShake = Math.sin(t * 14) * 1.1;
      for (let row = -1; row <= 1; row++) {
        for (let k = -2; k <= 2; k++) {
          const cx = stuX + k * 15 + wrapShake;
          const cy = stuY + 6 + row * 17 + k * (row * 2.5);
          drawHeavyChainLink(ctx, cx, cy, row * 0.22, k === 0);
        }
      }
      // Giant Spiked Crimson-Iron Padlock sealing Student's torso!
      const px = Math.round(stuX + 12), py = Math.round(stuY + 8);
      ctx.fillStyle = "#0b1120"; ctx.fillRect(px - 13, py - 11, 26, 22);
      ctx.fillStyle = "#64748b"; ctx.fillRect(px - 11, py - 9, 22, 18);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(px - 8, py - 6, 16, 12);
      ctx.fillStyle = "#0b1120"; ctx.fillRect(px - 2, py - 3, 4, 6);
      ctx.fillStyle = "#fde047"; ctx.fillRect(px - 1, py - 2, 2, 3);
      // Shackle top
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, py - 11, 7, Math.PI, 0); ctx.stroke();
    }
    ctx.restore();
  }

  // Draw Glowing Floating Penalty Numbers (-5, -10, -15, -25) Orbiting Around Mega Boss's Body!
  function drawBossOrbitNumbers(ctx, bossX, bossY, t) {
    for (let i = 0; i < BOSS_ORBIT_NUMS.length; i++) {
      const a = t * 2.2 + (i * Math.PI * 2) / BOSS_ORBIT_NUMS.length;
      const nx = bossX + Math.cos(a) * 68;
      const ny = bossY + Math.sin(a) * 44;
      drawGlowingNumber(ctx, nx, ny, BOSS_ORBIT_NUMS[i], false, 0.95 + Math.sin(t * 8 + i) * 0.14);
    }
  }

  // Helper: Draw a crisp pixel-art flying document / report sheet
  function drawPixelPaper(ctx, x, y, rot, tag, purified = false) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(rot);
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(-19, -11, 38, 22);
    ctx.fillStyle = purified ? "#ecfeff" : "#fef3c7";
    ctx.fillRect(-17, -9, 34, 18);
    ctx.fillStyle = purified ? "#06b6d4" : "#dc2626";
    ctx.fillRect(-17, -9, 34, 4);
    ctx.fillStyle = purified ? "#0f766e" : "#475569";
    ctx.fillRect(-14, -2, 20, 2);
    ctx.fillRect(-14, 2, 26, 2);
    ctx.fillStyle = purified ? "#0369a1" : "#991b1b";
    ctx.font = "800 7px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(tag, 0, 7);
    ctx.restore();
  }

  // Helper: Draw a glowing floating pixel number (-5, -10, -15 or purified +5, +10, +15)
  function drawGlowingNumber(ctx, x, y, text, purified = false, scale = 1.0) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    ctx.font = "800 14px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // Pixel glow shadow
    ctx.shadowColor = purified ? "#22d3ee" : "#ef4444";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#0b1120";
    ctx.fillText(text, 2, 2);
    ctx.fillStyle = purified ? "#4ade80" : "#ff3b3b";
    ctx.fillText(text, 0, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = purified ? "#ecfeff" : "#fecaca";
    ctx.font = "800 13px 'JetBrains Mono', monospace";
    ctx.fillText(text, -0.5, -0.5);
    ctx.restore();
  }

  // Helper: Draw the Colossal Pulsing Pixel-Art Incursion Orb (Red Chaos OR Cyan Purified!)
  function drawGiantOrb(ctx, cx, cy, r, t, purified = false) {
    if (r <= 1) return;
    const pulse = Math.sin(t * 14) * 3;
    const rr = Math.max(4, r + pulse);

    // Outer pixelated aura rings
    ctx.save();
    ctx.fillStyle = purified ? "rgba(34, 211, 238, 0.24)" : "rgba(239, 68, 68, 0.26)";
    ctx.beginPath(); ctx.arc(cx, cy, rr * 1.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = purified ? "rgba(74, 222, 128, 0.28)" : "rgba(168, 85, 247, 0.32)";
    ctx.beginPath(); ctx.arc(cx, cy, rr * 1.18, 0, Math.PI * 2); ctx.fill();

    // Stepped pixel-style core sphere
    const step = 3;
    for (let dy = -rr; dy <= rr; dy += step) {
      for (let dx = -rr; dx <= rr; dx += step) {
        const d = Math.hypot(dx, dy) / rr;
        if (d > 1) continue;
        let col;
        if (purified) {
          col = d < 0.35 ? "#ffffff" : d < 0.65 ? "#38bdf8" : d < 0.88 ? "#0284c7" : "#0b1120";
        } else {
          col = d < 0.3 ? "#fef08a" : d < 0.58 ? "#ef4444" : d < 0.84 ? "#581c87" : "#0b1120";
        }
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), step, step);
      }
    }

    // Crackling pixel lightning arcs around the orb
    ctx.strokeStyle = purified ? "#bae6fd" : "#fde047";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = t * 5 + (i * Math.PI) / 2;
      const x1 = cx + Math.cos(a) * rr * 0.9;
      const y1 = cy + Math.sin(a) * rr * 0.9;
      const x2 = cx + Math.cos(a + 0.35) * rr * 1.32;
      const y2 = cy + Math.sin(a + 0.35) * rr * 1.32;
      ctx.beginPath();
      ctx.moveTo(Math.round(x1), Math.round(y1));
      ctx.lineTo(Math.round((x1 + x2) / 2 + Math.sin(t * 25 + i) * 6), Math.round((y1 + y2) / 2));
      ctx.lineTo(Math.round(x2), Math.round(y2));
      ctx.stroke();
    }

    // Orbiting glowing -5 / -10 / -15 (or +5 / +10 / +15) floating numbers!
    const count = PENALTY_NUMS.length;
    for (let i = 0; i < count; i++) {
      const a = t * (purified ? 3.8 : 2.3) + (i * Math.PI * 2) / count;
      const ox = cx + Math.cos(a) * (rr + 24);
      const oy = cy + Math.sin(a) * (rr * 0.65 + 16);
      const txt = purified ? PENALTY_NUMS[i].replace("-", "+") : PENALTY_NUMS[i];
      drawGlowingNumber(ctx, ox, oy, txt, purified, 0.95 + Math.sin(t * 7 + i) * 0.14);
    }
    ctx.restore();
  }

  // Helper: Draw Collapsed / Exhausted Student on the ground for Defeat Cutscene
  function drawStudentCollapsed(ctx, cx, cy) {
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    // Scattered exam papers around fallen student
    drawPixelPaper(ctx, -46, 18, -0.35, "ĐRL 0", false);
    drawPixelPaper(ctx, 44, 22, 0.4, "SHCD", false);
    drawPixelPaper(ctx, -20, 32, 0.15, "BÁO CÁO", false);

    // Shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
    ctx.beginPath(); ctx.ellipse(0, 22, 42, 12, 0, 0, Math.PI * 2); ctx.fill();

    // Collapsed pixel student body (kneeling/slumped on floor wearing HCMUS white-navy raglan polo)
    const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    // Dark outline base
    r(-34, -4, 68, 28, "#0b1120");
    // Navy pants kneeling
    r(-30, 8, 26, 14, "#1e293b");
    // Slumped White HCMUS Raglan Polo torso
    r(-12, -2, 34, 20, "#f8fafc");
    r(-12, 12, 34, 6, "#cbd5e1");
    // Navy Raglan shoulder/arm collapsed forward
    r(12, 0, 18, 12, "#0f2557");
    r(26, 6, 8, 6, "#fbd4b4");
    // Navy backpack tilted on back
    r(-18, -10, 22, 16, "#1e3a8a");
    // Head bowed down in exhaustion
    r(14, -14, 18, 16, "#0b1120");
    r(16, -12, 14, 12, "#1e293b");
    r(24, -4, 6, 5, "#fbd4b4");
    // Dizzy pixel spiral stars above head
    ctx.fillStyle = "#fde047";
    ctx.fillRect(28, -22, 4, 4); ctx.fillRect(36, -18, 4, 4); ctx.fillRect(20, -24, 3, 3);
    ctx.restore();
  }

  // Helper: Draw a dramatic cinema letterbox banner inside the 600x280 logical viewport
  function drawCinemaBanner(ctx, text, accent = "#ef4444") {
    ctx.fillStyle = "rgba(9, 13, 22, 0.92)";
    ctx.fillRect(0, 0, 600, 28);
    ctx.fillRect(0, 252, 600, 28);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 27, 600, 2);
    ctx.fillRect(0, 251, 600, 2);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 11.5px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(text, 300, 18);
    ctx.textAlign = "left";
  }

  // ========================================================================
  // CUTSCENE 1: MEGA EVOLUTION — KÌ THI KẾT THÚC HỌC PHẦN & QUẢ CẦU -5/-10/-15!
  // ========================================================================
  function playMegaOrbCharge(canvas, onDone) {
    const ctx = canvas.getContext("2d");
    const W = 600, H = 280;
    const papers = Array.from({ length: 22 }, (_, i) => ({
      tag: PAPER_TAGS[i % PAPER_TAGS.length],
      ang: (i / 22) * Math.PI * 2,
      rad: 260 + (i % 4) * 35,
      rot: (i * 0.7) % 6,
      spin: (i % 2 ? 1 : -1) * (3 + (i % 3)),
      vx: (Math.random() - 0.5) * 180,
      vy: (Math.random() - 0.5) * 140,
    }));

    const startTs = performance.now();
    const DUR = 6.8; // 6.8s full dramatic cutscene incl. binding chains!
    let sfxStage = 0;

    function frame(now) {
      const t = (now - startTs) / 1000;
      if (t >= DUR) {
        if (onDone) onDone();
        return;
      }

      if (sfxStage === 0) { sfxStage = 1; Audio.sfx.megaEvolve(); }
      if (sfxStage === 1 && t > 1.8) { sfxStage = 2; Audio.sfx.incursionCharge(); }
      if (sfxStage === 2 && t > 3.9) { sfxStage = 3; Audio.sfx.steelVfx(); }
      if (sfxStage === 3 && t > 5.0) { sfxStage = 4; Audio.sfx.incursionCharge(); }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.scale(canvas.width / W, canvas.height / H);

      // Stormy Crimson-Violet Final Exam Backdrop
      const shake = (t < 1.5 || (t > 3.9 && t < 4.7) || t > 5.2) ? (Math.random() - 0.5) * 8 : 0;
      ctx.translate(shake, shake * 0.6);
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#1c0519");
      bg.addColorStop(0.55, "#4c0519");
      bg.addColorStop(1, "#090d16");
      ctx.fillStyle = bg;
      ctx.fillRect(-16, -16, W + 32, H + 32);

      // Speedlines radiating from center
      ctx.strokeStyle = "rgba(232, 121, 249, 0.16)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const a = t * 1.4 + (i * Math.PI) / 8;
        ctx.beginPath();
        ctx.moveTo(300 + Math.cos(a) * 35, 140 + Math.sin(a) * 35);
        ctx.lineTo(300 + Math.cos(a) * 340, 140 + Math.sin(a) * 200);
        ctx.stroke();
      }

      if (t < 1.8) {
        // ACT 1: FINAL EXAM EXPLOSION & BOOK MEGA EVOLVES INTO FIERCE HORNED MEGA CODEX ĐRL-X!
        const flash = Math.max(0, 1 - Math.abs(t - 0.9) * 2.2);
        SM.drawMonster(ctx, "drl_metagolem", 300, 152, 3.8 + t * 0.35, t, { isMega: t > 0.85, hitFlash: flash > 0.65 });
        if (t > 0.9) drawBossOrbitNumbers(ctx, 300, 152, t);
        if (flash > 0.1) {
          ctx.fillStyle = `rgba(253, 224, 71, ${flash * 0.55})`;
          ctx.fillRect(0, 0, W, H);
        }
        ctx.fillStyle = "#7f1d1d";
        ctx.fillRect(156, 36, 288, 28);
        ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2; ctx.strokeRect(156, 36, 288, 28);
        ctx.fillStyle = "#fef08a";
        ctx.font = "800 12.5px 'Be Vietnam Pro', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("📅 BÙNG NỔ KÌ THI KẾT THÚC HỌC PHẦN!", 300, 54);
        ctx.textAlign = "left";
        drawCinemaBanner(ctx, "🚨 GRIMOIRE ĐRL-1962 HÓA QUÁI THƯ DỮ TỢN → MEGA CODEX ĐRL-X!", "#ec4899");
      } else if (t < 3.8) {
        // ACT 2: REPORTS, SHCD, SURVEYS & DEADLINES EXPLODE EVERYWHERE!
        const p = (t - 1.8) / 2.0;
        SM.drawMonster(ctx, "drl_metagolem", 300, 172, 3.6, t, { isMega: true });
        drawBossOrbitNumbers(ctx, 300, 172, t);
        papers.forEach((pp, i) => {
          const scatter = Math.sin(p * Math.PI * 0.85);
          const px = 300 + Math.cos(pp.ang + p * 3.5) * (40 + scatter * 230);
          const py = 138 + Math.sin(pp.ang + p * 3.5) * (24 + scatter * 105);
          drawPixelPaper(ctx, px, py, pp.rot + t * pp.spin, pp.tag, false);
          if (i % 3 === 0) {
            drawGlowingNumber(ctx, px + 18, py - 14, PENALTY_NUMS[i % PENALTY_NUMS.length], false, 0.9);
          }
        });
        drawCinemaBanner(ctx, "📄 BÁO CÁO · BÀI SINH HOẠT · KHẢO SÁT · LỊCH THI BÙNG NỔ BAY TỨ TUNG!", "#f59e0b");
      } else if (t < 5.0) {
        // ACT 3: GIANT IRON BINDING CHAINS SHOOT OUT FROM MEGA BOSS & WRAP TIGHTLY AROUND STUDENT!
        const p = Math.min(1, (t - 3.8) / 0.85);
        SM.drawMonster(ctx, "drl_metagolem", 445, 110, 3.8, t, { isMega: true });
        drawBossOrbitNumbers(ctx, 445, 110, t);
        SC.drawStudentBattleBack(ctx, 155, 194, 3.6, t, { hitFlash: p > 0.85 && p < 0.98 });
        drawBindingChains(ctx, 430, 145, 155, 194, t, p);
        drawCinemaBanner(ctx, "⛓️ XIỀNG XÍCH QUY CHẾ KHỔNG LỒ LAO RA TRÓI CHẶT SINH VIÊN!", "#ef4444");
      } else {
        // ACT 4: ALL PAPERS FUSE INTO THE COLOSSAL -5 / -10 / -15 ORB WHILE STUDENT IS CHAINED!
        const p = Math.min(1, (t - 5.0) / 1.7);
        SM.drawMonster(ctx, "drl_metagolem", 445, 126, 3.6, t, { isMega: true });
        drawBossOrbitNumbers(ctx, 445, 126, t);
        SC.drawStudentBattleBack(ctx, 155, 194, 3.6, t, {});
        drawBindingChains(ctx, 430, 155, 155, 194, t, 1.0);
        if (p < 0.65) {
          const pull = 1 - p / 0.65;
          papers.forEach((pp) => {
            const ang = pp.ang + t * 5.2;
            drawPixelPaper(ctx, 360 + Math.cos(ang) * (200 * pull + 10), 86 + Math.sin(ang) * (95 * pull + 10), ang, pp.tag, false);
          });
        }
        drawGiantOrb(ctx, 355, 86, 16 + Math.min(1, p * 1.25) * 34, t, false);
        drawCinemaBanner(ctx, "☢️ HỢP THỂ QUẢ CẦU KHỦNG HOẢNG THÔNG TIN (-5 · -10 · -15 ĐRL)!", "#ef4444");
      }

      ctx.restore();
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  // ========================================================================
  // CUTSCENE 2A: NO NEWSHUB -> BOSS HURLS ORB -> STUDENT COLLAPSES AT 0 ĐRL!
  // ========================================================================
  function playIncursionDefeat(canvas, onDone) {
    const ctx = canvas.getContext("2d");
    const W = 600, H = 280;
    const startTs = performance.now();
    const DUR = 4.8;
    let blasted = false;

    function frame(now) {
      const t = (now - startTs) / 1000;
      if (t >= DUR) {
        if (onDone) onDone();
        return;
      }

      if (!blasted && t > 1.5) { blasted = true; Audio.sfx.incursionBlast(); }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.scale(canvas.width / W, canvas.height / H);

      const shake = (t > 1.5 && t < 3.0) ? (Math.random() - 0.5) * 18 : 0;
      ctx.translate(shake, shake * 0.7);

      // Dark crimson arena backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#240310"); bg.addColorStop(1, "#090d16");
      ctx.fillStyle = bg;
      ctx.fillRect(-20, -20, W + 40, H + 40);

      // Platforms
      ctx.fillStyle = "#334155";
      ctx.beginPath(); ctx.ellipse(445, 132, 92, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(155, 232, 112, 26, 0, 0, Math.PI * 2); ctx.fill();

      SM.drawMonster(ctx, "drl_metagolem", 445, 98, 3.85, t, { isMega: true });
      drawBossOrbitNumbers(ctx, 445, 98, t);

      if (t < 1.55) {
        // Boss hurls the colossal glowing -5 / -10 / -15 Orb while Student is trapped in heavy chains!
        const p = t / 1.55;
        const ox = 430 + (155 - 430) * (p * p);
        const oy = 68 + (185 - 68) * (p * p);
        SC.drawStudentBattleBack(ctx, 155, 194, 3.6, t, { hitFlash: p > 0.85 });
        drawBindingChains(ctx, 430, 132, 155, 194, t, 1.0);
        drawGiantOrb(ctx, ox, oy, 38 + p * 12, t, false);
        drawCinemaBanner(ctx, "☢️ BỊ XIỀNG XÍCH TRÓI CHẶT! QUẢ CẦU KHỦNG HOẢNG THÔNG TIN LAO THẲNG TỚI!", "#ef4444");
      } else if (t < 2.9) {
        // Colossal Crimson Explosion + Raining glowing red -5 / -10 / -15!
        const p = (t - 1.55) / 1.35;
        const rad = 30 + p * 220;
        ctx.fillStyle = `rgba(239, 68, 68, ${Math.max(0, 0.85 - p * 0.6)})`;
        ctx.beginPath(); ctx.arc(155, 190, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(254, 240, 138, ${Math.max(0, 0.9 - p * 1.1)})`;
        ctx.beginPath(); ctx.arc(155, 190, rad * 0.5, 0, Math.PI * 2); ctx.fill();

        for (let i = 0; i < 12; i++) {
          const nx = 60 + ((i * 47) % 480);
          const ny = 40 + ((p * 240 + i * 33) % 210);
          drawGlowingNumber(ctx, nx, ny, PENALTY_NUMS[i % PENALTY_NUMS.length], false, 1.15);
        }
        drawCinemaBanner(ctx, "💥 -5 · -10 · -15 · -25 ĐRL! TOÀN BỘ ĐIỂM RÈN LUYỆN BỊ THỔI BAY!", "#dc2626");
      } else {
        // Student collapses defeated amidst scattered papers & 0 ĐRL!
        drawStudentCollapsed(ctx, 165, 206);
        for (let i = 0; i < 6; i++) {
          const ny = 150 - ((t - 2.9) * 28 + i * 16) % 70;
          drawGlowingNumber(ctx, 110 + i * 24, ny, PENALTY_NUMS[i % PENALTY_NUMS.length], false, 0.9);
        }
        drawCinemaBanner(ctx, "💀 ĐIỂM RÈN LUYỆN TỤT VỀ 0/100... SINH VIÊN GỤC NGÃ TRONG BIỂN THÔNG BÁO!", "#991b1b");
      }

      ctx.restore();
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  // ========================================================================
  // CUTSCENE 2B: WITH NEWSHUB -> CATCH ALL INFO -> REFLECT STRAIGHT AT BOSS!
  // ========================================================================
  function playNewsHubReflect(canvas, onDone) {
    const ctx = canvas.getContext("2d");
    const W = 600, H = 280;
    const startTs = performance.now();
    const DUR = 5.6;
    let sfxStep = 0;

    function frame(now) {
      const t = (now - startTs) / 1000;
      if (t >= DUR) {
        if (onDone) onDone();
        return;
      }

      if (sfxStep === 0 && t > 0.9) { sfxStep = 1; Audio.sfx.steelVfx(); Audio.sfx.electricVfx(); }
      if (sfxStep === 1 && t > 2.6) { sfxStep = 2; Audio.sfx.superEffective(); }
      if (sfxStep === 2 && t > 3.7) { sfxStep = 3; Audio.sfx.incursionBlast(); }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.scale(canvas.width / W, canvas.height / H);

      const shake = (t > 3.65 && t < 4.9) ? (Math.random() - 0.5) * 18 : 0;
      ctx.translate(shake, shake * 0.7);

      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, t > 1.2 ? "#082f49" : "#240310");
      bg.addColorStop(1, "#090d16");
      ctx.fillStyle = bg;
      ctx.fillRect(-20, -20, W + 40, H + 40);

      // Platforms
      ctx.fillStyle = "#334155";
      ctx.beginPath(); ctx.ellipse(445, 132, 92, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(155, 232, 112, 26, 0, 0, Math.PI * 2); ctx.fill();

      SM.drawMonster(ctx, "drl_metagolem", 445, 98, 3.85, t, { isMega: true, hitFlash: t > 3.7 && t < 4.5 });
      if (t < 3.8) drawBossOrbitNumbers(ctx, 445, 98, t);
      SC.drawStudentBattleBack(ctx, 155, 194, 3.6, t, {});

      if (t < 1.1) {
        // ACT 1: Student still bound in giant chains as chaotic Orb flies in!
        const p = t / 1.1;
        drawBindingChains(ctx, 430, 132, 155, 194, t, 1.0);
        const ox = 430 + (230 - 430) * p;
        const oy = 70 + (158 - 70) * p;
        drawGiantOrb(ctx, ox, oy, 38, t, false);
        drawCinemaBanner(ctx, "☢️ QUẢ CẦU THÔNG BÁO HỖN LOẠN ĐANG LAO THẲNG TỚI!", "#ef4444");
      } else if (t < 2.8) {
        // ACT 2: NEWSHUB SHATTERS THE GIANT CHAINS INTO FLYING SHARDS & CATCHES ALL INFO!
        const p = (t - 1.1) / 1.7;
        if (p < 0.45) {
          // Shattering iron chain shards flying outward!
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2 + 0.3;
            drawHeavyChainLink(ctx, 155 + Math.cos(a) * p * 260, 190 + Math.sin(a) * p * 180, a + p * 8, false);
          }
        }
        // Expanding Cyan NewsHub Radar Dome
        ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(215, 162, 34 + p * 54, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "rgba(34, 211, 238, 0.16)";
        ctx.beginPath(); ctx.arc(215, 162, 34 + p * 54, 0, Math.PI * 2); ctx.fill();

        const purified = p > 0.45;
        drawGiantOrb(ctx, 235, 152, 36 + Math.sin(p * Math.PI) * 8, t, purified);
        for (let i = 0; i < 6; i++) {
          const a = t * 4.5 + (i * Math.PI) / 3;
          const dist = 76 * (1 - p * 0.45);
          drawPixelPaper(ctx, 235 + Math.cos(a) * dist, 152 + Math.sin(a) * dist * 0.65, a, PAPER_TAGS[i], purified);
        }
        drawCinemaBanner(ctx, purified
          ? "📱 PHÁ TAN XIỀNG XÍCH! NEWSHUB GOM TRỌN 100% THÔNG BÁO TRƯỜNG · KHOA · MAIL ✓"
          : "📱 SINH VIÊN KÍCH HOẠT NEWSHUB! SÓNG RADAR ĐẬP TAN XIỀNG XÍCH TRÓI BUỘC!", "#22d3ee");
      } else if (t < 3.7) {
        // ACT 3: STUDENT REFLECTS THE PURIFIED GIANT CYAN ORB STRAIGHT BACK AT THE BOSS!
        const p = (t - 2.8) / 0.9;
        const ox = 235 + (445 - 235) * p;
        const oy = 152 + (98 - 152) * p;
        // Blazing cyan energy beam trail behind the reflected orb
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 18;
        ctx.beginPath(); ctx.moveTo(195, 168); ctx.lineTo(ox, oy); ctx.stroke();
        ctx.strokeStyle = "#ecfeff"; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(195, 168); ctx.lineTo(ox, oy); ctx.stroke();
        drawGiantOrb(ctx, ox, oy, 40, t, true);
        drawCinemaBanner(ctx, "⚡ PHẢN ĐÒN NEWSHUB! DỘI NGƯỢC TOÀN BỘ QUẢ CẦU THÔNG TIN THẲNG VÀO BOSS!", "#38bdf8");
      } else {
        // ACT 4: MASSIVE CYAN-GOLD EXPLOSION SHATTERING MEGA CODEX ĐRL-X!
        const p = (t - 3.7) / 1.9;
        const rad = 28 + Math.min(1, p * 1.4) * 180;
        ctx.fillStyle = `rgba(34, 211, 238, ${Math.max(0, 0.85 - p * 0.7)})`;
        ctx.beginPath(); ctx.arc(445, 98, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(254, 240, 138, ${Math.max(0, 0.9 - p * 1.0)})`;
        ctx.beginPath(); ctx.arc(445, 98, rad * 0.52, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 8; i++) {
          const a = i * 0.8 + p * 2.5;
          drawGlowingNumber(ctx, 445 + Math.cos(a) * (30 + p * 120), 98 + Math.sin(a) * (20 + p * 80), "+10", true, 1.1);
        }
        drawCinemaBanner(ctx, "💥 TRỰC DIỆN! MEGA CODEX ĐRL-X CHỊU PHẢN SÁT THƯƠNG CỰC LỚN TỪ NEWSHUB!", "#4ade80");
      }

      ctx.restore();
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  return {
    drawGiantOrb,
    drawBindingChains,
    drawBossOrbitNumbers,
    playMegaOrbCharge,
    playIncursionDefeat,
    playNewsHubReflect,
  };
})();
