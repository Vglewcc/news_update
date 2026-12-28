/* ==========================================================================
   HCMUS RPG — Pixel-Art Boss Cutscene Engine (60 FPS on #battleCanvas)
   1. playMegaOrbCharge       : Boss 1 Mega Evolution -> 2 giant orbs + chains!
   2. playIncursionDefeat     : Boss 1 29.3s Cinema beat-synced to assets/incursion_end.mp3!
      STEPPED PROGRESSIVE ZOOM-OUT SHOTS (Close-up -> Medium -> Deep Space -> Full
      Planetary Collision where Student shrinks invisible -> Molten SURFACE COLLISION
      EXPLOSION on "END OF THE WORLD!!" -> Pitch-Black Void -> "0 ĐRL"!)
   3. playNewsHubReflect      : Boss 1 NewsHub counter -> Shatters chains & reflects BOTH orbs!
   4. playGpaMegaBetrayalDefeat: Boss 2 Fake-out near-death -> Student walks up for 4.0 GPA ->
      Boss Mega Evolves & pierces through Student w/ HỘI TỤ SÁT THƯƠNG -> Collapses at
      1.0 / 4.0 GPA -> Teleported straight to PHÒNG THI LẠI!
   5. playGpaNewsHubVictory   : Boss 2 Fake-out -> NewsHub Shield synthesizes Course Credits &
      Syllabi in time -> Blocks HỘI TỤ SÁT THƯƠNG & finishes Boss to claim 4.00 GPA!
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.BattleCutscenes = (() => {
  const SM = window.HCMUSGame.SpritesMonsters;
  const SC = window.HCMUSGame.SpritesChars;
  const Audio = window.HCMUSGame.AudioManager;

  const PAPER_TAGS = ["BÁO CÁO", "SHCD", "KHẢO SÁT", "ĐỒ ÁN", "LỊCH THI", "THU HOẠCH", "MINH CHỨNG", "DEADLINE"];
  const PENALTY_NUMS = ["-5", "-10", "-15", "-10", "-5", "-15", "-10", "-15"];
  const BOSS_ORBIT_NUMS = ["-5", "-10", "-15", "-25", "-10", "-15"];
  const SERIES_TAGS = ["∑ 1/n²", "lim aₙ", "ε > 0", "**ptr", "HASSE", "∫∞ dx", "O(2ⁿ)", "F = 1.0"];
  const CREDIT_PILLS = ["4 TC · Toán RR", "4 TC · KTLT C++", "3 TC · Giải Tích", "CTĐT K2026 ✓", "Đề cương ✓", "Sơ đồ Hasse ✓", "Pointers ✓", "Tín chỉ ✓"];

  function loadSpriteImg(src) {
    const img = new Image();
    img.src = src;
    return img;
  }
  const IMG_MALE_NORMAL    = loadSpriteImg("./assets/student_hcmus.png");
  const IMG_MALE_CHAINED   = loadSpriteImg("./assets/student_cutscene_chained.png");
  const IMG_MALE_TERRIFIED = loadSpriteImg("./assets/student_cutscene_terrified.png");
  const IMG_GIRL_NORMAL    = loadSpriteImg("./assets/girl_hcmus_maroon.png");
  const IMG_GIRL_CHAINED   = loadSpriteImg("./assets/girl_cutscene_chained.png");
  const IMG_GIRL_TERRIFIED = loadSpriteImg("./assets/girl_cutscene_terrified.png");

  function getCutsceneSprite(gender, state = "normal") {
    const isGirl = gender === "female";
    if (state === "terrified") return isGirl ? IMG_GIRL_TERRIFIED : IMG_MALE_TERRIFIED;
    if (state === "chained") return isGirl ? IMG_GIRL_CHAINED : IMG_MALE_CHAINED;
    return isGirl ? IMG_GIRL_NORMAL : IMG_MALE_NORMAL;
  }

  function drawCutsceneStudentSprite(ctx, cx, cy, drawH, t, opts = {}) {
    const state = opts.state || (opts.terrified ? "terrified" : "chained");
    const img = getCutsceneSprite(opts.gender, state);
    if (img && img.complete && img.naturalWidth > 0) {
      const aspect = img.naturalWidth / img.naturalHeight;
      const drawW = Math.round(drawH * aspect);
      const tremor = opts.noTremor ? 0 : 1;
      const tremorX = tremor ? Math.round(Math.sin(t * 32) * Math.min(3.2, drawH * 0.013)) : 0;
      const tremorY = tremor ? Math.round(Math.cos(t * 25) * Math.min(2.0, drawH * 0.008)) : 0;
      const dx = Math.round(cx - drawW / 2 + tremorX);
      const dy = Math.round(cy - drawH / 2 + tremorY);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (opts.hitFlash) ctx.filter = "brightness(3.0)";
      if (opts.rot) {
        ctx.translate(Math.round(cx), Math.round(cy));
        ctx.rotate(opts.rot);
        ctx.drawImage(img, -Math.round(drawW / 2), -Math.round(drawH / 2), drawW, Math.round(drawH));
      } else {
        ctx.drawImage(img, dx, dy, drawW, Math.round(drawH));
      }
      ctx.restore();
      return;
    }
    SC.drawStudentChainedFront(ctx, cx, cy, drawH / 36, t, { terrified: state === "terrified" });
  }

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

  function drawBindingChains(ctx, bossX, bossY, stuX, stuY, t, progress = 1.0) {
    if (progress <= 0) return;
    ctx.save();
    const curX = bossX + (stuX - bossX) * progress;
    const curY = bossY + (stuY - bossY) * progress;
    const dx = curX - bossX, dy = curY - bossY;
    const dist = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const links = Math.max(2, Math.floor(dist / 15));
    for (let i = 0; i <= links; i++) {
      const p = i / Math.max(1, links);
      const sag = Math.sin(p * Math.PI) * 14 * (1 - progress * 0.45);
      const lx = bossX + dx * p;
      const ly = bossY + dy * p + sag + Math.sin(t * 14 + i) * 1.4;
      drawHeavyChainLink(ctx, lx, ly, ang + (i % 2 ? 0.14 : -0.14), i % 3 === 0);
    }
    if (progress >= 0.88) {
      const wrapShake = Math.sin(t * 28) * 1.8;
      for (let row = -1; row <= 1; row++) {
        for (let k = -2; k <= 2; k++) {
          const cx = stuX + k * 15 + wrapShake;
          const cy = stuY + 6 + row * 17 + k * (row * 2.5);
          drawHeavyChainLink(ctx, cx, cy, row * 0.22, k === 0);
        }
      }
      const px = Math.round(stuX + 12 + wrapShake), py = Math.round(stuY + 8);
      ctx.fillStyle = "#0b1120"; ctx.fillRect(px - 13, py - 11, 26, 22);
      ctx.fillStyle = "#64748b"; ctx.fillRect(px - 11, py - 9, 22, 18);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(px - 8, py - 6, 16, 12);
      ctx.fillStyle = "#0b1120"; ctx.fillRect(px - 2, py - 3, 4, 6);
      ctx.fillStyle = "#fde047"; ctx.fillRect(px - 1, py - 2, 2, 3);
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, py - 11, 7, Math.PI, 0); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBossOrbitNumbers(ctx, bossX, bossY, t) {
    for (let i = 0; i < BOSS_ORBIT_NUMS.length; i++) {
      const a = t * 2.2 + (i * Math.PI * 2) / BOSS_ORBIT_NUMS.length;
      const nx = bossX + Math.cos(a) * 68;
      const ny = bossY + Math.sin(a) * 44;
      drawGlowingNumber(ctx, nx, ny, BOSS_ORBIT_NUMS[i], false, 0.95 + Math.sin(t * 8 + i) * 0.14);
    }
  }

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

  function drawGlowingNumber(ctx, x, y, text, purified = false, scale = 1.0) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    ctx.font = "800 14px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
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

  function drawGiantOrb(ctx, cx, cy, r, t, purified = false, phaseOff = 0) {
    if (r <= 1) return;
    const pulse = Math.sin(t * 14 + phaseOff) * Math.min(3, r * 0.08);
    const rr = Math.max(4, r + pulse);

    ctx.save();
    ctx.fillStyle = purified ? "rgba(34, 211, 238, 0.24)" : "rgba(239, 68, 68, 0.26)";
    ctx.beginPath(); ctx.arc(cx, cy, rr * 1.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = purified ? "rgba(74, 222, 128, 0.28)" : "rgba(168, 85, 247, 0.32)";
    ctx.beginPath(); ctx.arc(cx, cy, rr * 1.18, 0, Math.PI * 2); ctx.fill();

    const step = Math.max(3, Math.floor(rr / 11));
    for (let dy = -rr; dy <= rr; dy += step) {
      for (let dx = -rr; dx <= rr; dx += step) {
        const d = Math.hypot(dx, dy) / rr;
        if (d > 1) continue;
        const col = purified
          ? (d < 0.35 ? "#ffffff" : d < 0.65 ? "#38bdf8" : d < 0.88 ? "#0284c7" : "#0b1120")
          : (d < 0.3 ? "#fef08a" : d < 0.58 ? "#ef4444" : d < 0.84 ? "#581c87" : "#0b1120");
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), step, step);
      }
    }

    ctx.strokeStyle = purified ? "#bae6fd" : "#fde047";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = t * 5 + phaseOff + (i * Math.PI) / 2;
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

    const count = rr > 28 ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const a = t * (purified ? 3.8 : 2.3) + phaseOff + (i * Math.PI * 2) / count;
      const ox = cx + Math.cos(a) * (rr + 18);
      const oy = cy + Math.sin(a) * (rr * 0.68 + 14);
      const txt = purified ? PENALTY_NUMS[i].replace("-", "+") : PENALTY_NUMS[i];
      drawGlowingNumber(ctx, ox, oy, txt, purified, (rr > 28 ? 0.95 : 0.78) + Math.sin(t * 7 + i) * 0.12);
    }
    ctx.restore();
  }

  // Draw a Complete Spherical Pixel-Art Planet Information Orb (w/ glowing atmosphere, storm bands, orbital ring & optional impact cracks!)
  function drawPlanetaryOrb(ctx, cx, cy, r, t, variant = 0, showOrbitRing = true, impactFrac = 0) {
    if (r <= 4) return;
    ctx.save();

    // Planetary outer atmospheric corona
    const atm = ctx.createRadialGradient(cx, cy, r * 0.76, cx, cy, r * 1.34);
    atm.addColorStop(0, variant === 0 ? "rgba(239, 68, 68, 0.58)" : "rgba(192, 38, 211, 0.58)");
    atm.addColorStop(0.55, "rgba(153, 27, 27, 0.24)");
    atm.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = atm;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.34, 0, Math.PI * 2); ctx.fill();

    // Back half of planetary asteroid/debris ring
    if (showOrbitRing && r >= 55) {
      ctx.strokeStyle = variant === 0 ? "rgba(254, 202, 202, 0.28)" : "rgba(232, 121, 249, 0.28)";
      ctx.lineWidth = Math.max(2, r * 0.04);
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.38, r * 0.34, variant === 0 ? -0.22 : 0.22, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    // Stepped chunky pixel-art planetary sphere w/ swirling storm bands & impact molten glow!
    const step = Math.max(4, Math.floor(r / 17));
    const spin = t * (variant === 0 ? 1.15 : -1.25);
    const lightDirX = variant === 0 ? 0.42 : -0.42;

    for (let dy = -r; dy <= r; dy += step) {
      for (let dx = -r; dx <= r; dx += step) {
        const nx = dx / r, ny = dy / r;
        const d2 = nx * nx + ny * ny;
        if (d2 > 1.0) continue;
        const d = Math.sqrt(d2);
        let col;
        if (d > 0.93) {
          col = "#0b1120";
        } else {
          const band = Math.sin(ny * 7.5 + Math.cos(nx * 4.2 + spin) * 1.7 + variant * 2.1);
          const hot = nx * lightDirX + (1 - d) * 0.52;
          // Molten white-gold heat spreading from the facing collision seam!
          const seamDist = Math.hypot(nx - (variant === 0 ? 0.92 : -0.92), ny);
          if (impactFrac > 0 && seamDist < 0.35 + impactFrac * 0.95 && (band > -0.1 || seamDist < 0.45)) {
            col = seamDist < 0.35 + impactFrac * 0.25 ? "#ffffff" : seamDist < 0.6 + impactFrac * 0.4 ? "#fde047" : "#f97316";
          } else if (band > 0.62 && hot > 0.22) col = "#fef08a";
          else if (hot > 0.35 || band > 0.36) col = variant === 0 ? "#ef4444" : "#e11d48";
          else if (hot > 0.08 || band > -0.18) col = variant === 0 ? "#991b1b" : "#7e22ce";
          else if (d < 0.86) col = variant === 0 ? "#450a0a" : "#3b0764";
          else col = "#1c0519";
        }
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), step, step);
      }
    }

    // Front half of planetary ring + orbiting reports & glowing -5 / -10 / -15 numbers!
    if (showOrbitRing && r >= 55) {
      ctx.strokeStyle = variant === 0 ? "rgba(253, 224, 71, 0.35)" : "rgba(244, 114, 182, 0.35)";
      ctx.lineWidth = Math.max(2, r * 0.04);
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.38, r * 0.34, variant === 0 ? -0.22 : 0.22, 0, Math.PI);
      ctx.stroke();
    }

    const ringCount = 5;
    for (let i = 0; i < ringCount; i++) {
      const a = t * (variant === 0 ? 1.55 : -1.65) + (i * Math.PI * 2) / ringCount;
      const rx = cx + Math.cos(a) * (r * 1.12);
      const ry = cy + Math.sin(a) * (r * 0.65);
      if (i % 2 === 0 && r > 62) {
        drawPixelPaper(ctx, rx, ry, a + t * 2, PAPER_TAGS[(i + variant * 3) % PAPER_TAGS.length], false);
      }
      const nx = cx + Math.cos(a + 0.6) * (r * 1.08);
      const ny = cy + Math.sin(a + 0.6) * (r * 0.72);
      drawGlowingNumber(ctx, nx, ny, BOSS_ORBIT_NUMS[(i + variant * 2) % BOSS_ORBIT_NUMS.length], false, Math.min(1.25, 0.65 + r / 170));
    }
    ctx.restore();
  }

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
  // CUTSCENE 1: BOSS 1 MEGA EVOLUTION — 2 QUẢ CẦU -5/-10/-15 + XIỀNG XÍCH!
  // ========================================================================
  function playMegaOrbCharge(canvas, onDone, opts = {}) {
    const ctx = canvas.getContext("2d");
    const W = 600, H = 280;
    const gender = opts.gender || "male";
    const papers = Array.from({ length: 24 }, (_, i) => ({
      tag: PAPER_TAGS[i % PAPER_TAGS.length],
      ang: (i / 24) * Math.PI * 2,
      rot: (i * 0.7) % 6,
      spin: (i % 2 ? 1 : -1) * (3 + (i % 3)),
      orbIdx: i % 2,
    }));

    const startTs = performance.now();
    const DUR = 7.0;
    let sfxStage = 0;

    function frame(now) {
      const t = (now - startTs) / 1000;
      if (t >= DUR) { if (onDone) onDone(); return; }

      if (sfxStage === 0) { sfxStage = 1; Audio.sfx.megaEvolve(); }
      if (sfxStage === 1 && t > 1.8) { sfxStage = 2; Audio.sfx.incursionCharge(); }
      if (sfxStage === 2 && t > 3.7) { sfxStage = 3; Audio.sfx.steelVfx(); }
      if (sfxStage === 3 && t > 5.0) { sfxStage = 4; Audio.sfx.incursionCharge(); }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.scale(canvas.width / W, canvas.height / H);

      const shake = (t < 1.5 || (t > 3.7 && t < 4.7) || t > 5.2) ? (Math.random() - 0.5) * 8 : 0;
      ctx.translate(shake, shake * 0.6);
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#1c0519"); bg.addColorStop(0.55, "#4c0519"); bg.addColorStop(1, "#090d16");
      ctx.fillStyle = bg; ctx.fillRect(-16, -16, W + 32, H + 32);

      ctx.strokeStyle = "rgba(232, 121, 249, 0.16)"; ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const a = t * 1.4 + (i * Math.PI) / 8;
        ctx.beginPath();
        ctx.moveTo(300 + Math.cos(a) * 35, 140 + Math.sin(a) * 35);
        ctx.lineTo(300 + Math.cos(a) * 340, 140 + Math.sin(a) * 200);
        ctx.stroke();
      }

      if (t < 1.8) {
        const flash = Math.max(0, 1 - Math.abs(t - 0.9) * 2.2);
        SM.drawMonster(ctx, "drl_metagolem", 300, 152, 3.8 + t * 0.35, t, { isMega: t > 0.85, hitFlash: flash > 0.65 });
        if (t > 0.9) drawBossOrbitNumbers(ctx, 300, 152, t);
        if (flash > 0.1) { ctx.fillStyle = `rgba(253, 224, 71, ${flash * 0.55})`; ctx.fillRect(0, 0, W, H); }
        ctx.fillStyle = "#7f1d1d"; ctx.fillRect(156, 36, 288, 28);
        ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2; ctx.strokeRect(156, 36, 288, 28);
        ctx.fillStyle = "#fef08a"; ctx.font = "800 12.5px 'Be Vietnam Pro', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("📅 BÙNG NỔ KÌ THI KẾT THÚC HỌC PHẦN!", 300, 54); ctx.textAlign = "left";
        drawCinemaBanner(ctx, "🚨 GRIMOIRE ĐRL-1962 HÓA QUÁI THƯ DỮ TỢN → MEGA CODEX ĐRL-X!", "#ec4899");
      } else if (t < 3.7) {
        const p = (t - 1.8) / 1.9;
        SM.drawMonster(ctx, "drl_metagolem", 300, 172, 3.6, t, { isMega: true });
        drawBossOrbitNumbers(ctx, 300, 172, t);
        papers.forEach((pp, i) => {
          const scatter = Math.sin(p * Math.PI * 0.85);
          const px = 300 + Math.cos(pp.ang + p * 3.5) * (40 + scatter * 230);
          const py = 138 + Math.sin(pp.ang + p * 3.5) * (24 + scatter * 105);
          drawPixelPaper(ctx, px, py, pp.rot + t * pp.spin, pp.tag, false);
          if (i % 3 === 0) drawGlowingNumber(ctx, px + 18, py - 14, PENALTY_NUMS[i % PENALTY_NUMS.length], false, 0.9);
        });
        drawCinemaBanner(ctx, "📄 BÁO CÁO · BÀI SINH HOẠT · KHẢO SÁT · LỊCH THI BÙNG NỔ BAY TỨ TUNG!", "#f59e0b");
      } else if (t < 5.0) {
        const p = Math.min(1, (t - 3.7) / 0.85);
        SM.drawMonster(ctx, "drl_metagolem", 445, 114, 3.8, t, { isMega: true });
        drawBossOrbitNumbers(ctx, 445, 114, t);
        SC.drawStudentBattleBack(ctx, 155, 194, 3.6, t, { gender, chained: p > 0.78, hitFlash: p > 0.82 && p < 0.96 });
        drawBindingChains(ctx, 430, 145, 155, 194, t, p);
        drawCinemaBanner(ctx, "⛓️ XIỀNG XÍCH QUY CHẾ KHỔNG LỒ LAO RA TRÓI CHẶT SINH VIÊN!", "#ef4444");
      } else {
        const p = Math.min(1, (t - 5.0) / 1.9);
        SM.drawMonster(ctx, "drl_metagolem", 445, 134, 3.55, t, { isMega: true });
        drawBossOrbitNumbers(ctx, 445, 134, t);
        SC.drawStudentBattleBack(ctx, 155, 194, 3.6, t, { gender, chained: true });
        drawBindingChains(ctx, 430, 158, 155, 194, t, 1.0);
        const orb1X = 338, orb1Y = 82, orb2X = 528, orb2Y = 82;
        if (p < 0.65) {
          const pull = 1 - p / 0.65;
          papers.forEach((pp) => {
            const ang = pp.ang + t * 5.2;
            const tx = pp.orbIdx === 0 ? orb1X : orb2X;
            const ty = pp.orbIdx === 0 ? orb1Y : orb2Y;
            drawPixelPaper(ctx, tx + Math.cos(ang) * (170 * pull + 10), ty + Math.sin(ang) * (82 * pull + 10), ang, pp.tag, false);
          });
        }
        const orbRad = 13 + Math.min(1, p * 1.25) * 26;
        drawGiantOrb(ctx, orb1X, orb1Y, orbRad, t, false, 0);
        drawGiantOrb(ctx, orb2X, orb2Y, orbRad, t, false, 2.4);
        drawCinemaBanner(ctx, "☢️ HỢP THỂ 2 QUẢ CẦU KHỦNG HOẢNG THÔNG TIN KHỔNG LỒ (-5 · -10 · -15)!", "#ef4444");
      }

      ctx.restore();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ========================================================================
  // CUTSCENE 2A: STEPPED ZOOM-OUT PLANETARY COLLISION + SURFACE EXPLOSION + 0 ĐRL!
  //   Synced 1:1 to assets/incursion_end.mp3 (0:32.6 -> 1:02.2):
  //   Shot 1 (0.0 -> 4.6s)  : Extreme Close-Up of chained Student struggling
  //   Shot 2 (4.6 -> 9.4s)  : JUMP-CUT ZOOM OUT #1 — Medium shot, curved orb rims closing in
  //   Shot 3 (9.4 -> 14.6s) : JUMP-CUT ZOOM OUT #2 — Deep space, TWO COMPLETE PLANETS visible,
  //                           Student now just a tiny 14px speck between two worlds!
  //   Shot 4 (14.6 -> 19.8s): JUMP-CUT ZOOM OUT #3 — Galactic Planetary Scale! Student now
  //                           MICROSCOPIC / INVISIBLE while 2 entire planets hurtle together!
  //   Shot 5 (19.8 -> 23.0s): SURFACE CONTACT EXPLOSION RIGHT ON "END OF THE WORLD!!"
  //                           Both planets crush into each other w/ blazing seam ejecta plume!
  //   Shot 6 (23.0 -> 29.3s): Pitch-black darkness -> Stark glowing "0 ĐRL" -> Smooth fade out!
  // ========================================================================
  function playIncursionDefeat(canvas, onDone, opts = {}) {
    const ctx = canvas.getContext("2d");
    const W = 600, H = 280;
    const gender = opts.gender || "male";
    const startTs = performance.now();
    const DUR = 29.3;
    const IMPACT_T = 19.8;
    let finished = false;
    let blasted = false;

    const trackAudio = Audio.playCutsceneTrack("./assets/incursion_end.mp3", 0);

    const stars = Array.from({ length: 78 }, (_, i) => ({
      x: (i * 97 + 23) % W,
      y: (i * 53 + 17) % H,
      s: (i % 4 === 0) ? 3 : 2,
      col: i % 5 === 0 ? "#ef4444" : i % 3 === 0 ? "#c084fc" : "#e2e8f0",
    }));

    function drawStarryCosmos(t) {
      const bg = ctx.createRadialGradient(300, 146, 12, 300, 146, 360);
      bg.addColorStop(0, "#1c0518");
      bg.addColorStop(0.55, "#070412");
      bg.addColorStop(1, "#020206");
      ctx.fillStyle = bg;
      ctx.fillRect(-30, -30, W + 60, H + 60);
      stars.forEach((st, idx) => {
        ctx.fillStyle = st.col;
        ctx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(t * 2.2 + idx));
        ctx.fillRect(st.x, st.y, st.s, st.s);
      });
      ctx.globalAlpha = 1;
    }

    function finishCutscene() {
      if (finished) return;
      finished = true;
      window.removeEventListener("keydown", onSkipKey);
      canvas.removeEventListener("click", onSkipClick);
      Audio.stopCutsceneTrack();
      if (onDone) onDone();
    }
    function onSkipKey(e) {
      if ((performance.now() - startTs) / 1000 < 2.2) return;
      const k = e.key.toLowerCase();
      if (k === " " || k === "enter" || k === "escape") { e.preventDefault(); finishCutscene(); }
    }
    function onSkipClick() {
      if ((performance.now() - startTs) / 1000 >= 2.2) finishCutscene();
    }
    window.addEventListener("keydown", onSkipKey);
    canvas.addEventListener("click", onSkipClick);

    function frame(now) {
      if (finished) return;
      const wallT = (now - startTs) / 1000;
      const audioLive = trackAudio && !trackAudio.paused && trackAudio.currentTime > 0.02;
      const t = audioLive ? trackAudio.currentTime : wallT;

      // Smooth volume fade-in (0.85s) & fade-out (1.7s)
      let env = 1.0;
      if (t < 0.85) env = t / 0.85;
      else if (t > 27.6) env = Math.max(0, 1 - (t - 27.6) / 1.7);
      Audio.setCutsceneEnvelope(env);

      if (t >= DUR || (trackAudio && trackAudio.ended && wallT > 10)) { finishCutscene(); return; }

      if (!blasted && t >= IMPACT_T) {
        blasted = true;
        Audio.sfx.incursionBlast(0.45);
      }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.scale(canvas.width / W, canvas.height / H);

      let shakeAmp = 0;
      if (t < 4.6) shakeAmp = 1.2;
      else if (t < 14.6) shakeAmp = 1.8;
      else if (t < IMPACT_T) shakeAmp = 3 + ((t - 14.6) / (IMPACT_T - 14.6)) * 13;
      else if (t < 23.0) shakeAmp = Math.max(0, 20 * (1 - (t - IMPACT_T) / 3.2));
      ctx.translate(shakeAmp ? (Math.random() - 0.5) * shakeAmp : 0, shakeAmp ? (Math.random() - 0.5) * shakeAmp * 0.7 : 0);

      // Brief crisp camera jump-cut flash when stepping out to each wider shot!
      const cutFlash =
        (Math.abs(t - 4.6) < 0.14) ? (1 - Math.abs(t - 4.6) / 0.14) * 0.45
        : (Math.abs(t - 9.4) < 0.14) ? (1 - Math.abs(t - 9.4) / 0.14) * 0.45
        : (Math.abs(t - 14.6) < 0.14) ? (1 - Math.abs(t - 14.6) / 0.14) * 0.5
        : 0;

      if (t < 4.6) {
        // SHOT 1 (0.0 -> 4.6s): EXTREME CLOSE-UP OF CHAINED STRUGGLING STUDENT!
        const bg = ctx.createRadialGradient(300, 145, 25, 300, 145, 320);
        bg.addColorStop(0, "#2d0b22"); bg.addColorStop(0.65, "#150512"); bg.addColorStop(1, "#05070d");
        ctx.fillStyle = bg; ctx.fillRect(-24, -24, W + 48, H + 48);

        const edgePulse = 0.24 + 0.18 * Math.sin(t * 4.5) + (t / 4.6) * 0.34;
        const lg = ctx.createLinearGradient(0, 0, 145, 0);
        lg.addColorStop(0, `rgba(239, 68, 68, ${edgePulse})`); lg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = lg; ctx.fillRect(0, 0, 145, H);
        const rg = ctx.createLinearGradient(W, 0, W - 145, 0);
        rg.addColorStop(0, `rgba(192, 38, 211, ${edgePulse})`); rg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rg; ctx.fillRect(W - 145, 0, 145, H);

        drawBindingChains(ctx, -30, 62, 300, 185, t, 0.82);
        drawBindingChains(ctx, 630, 62, 300, 185, t, 0.82);
        drawCutsceneStudentSprite(ctx, 300, 166, 234, t, { gender, state: t > 3.1 ? "terrified" : "chained" });
        for (let i = 0; i < 4; i++) {
          drawGlowingNumber(ctx, (i % 2 === 0 ? 74 : 526) + Math.sin(t * 2.3 + i) * 14, 66 + i * 42, PENALTY_NUMS[i], false, 1.05);
        }
        drawCinemaBanner(ctx, "⛓️ CẬN CẢNH: BỊ XIỀNG XÍCH TRÓI CHẶT — ÁNH ĐỎ ÉP TỚI TỪ HAI PHÍA!", "#ef4444");
      } else if (t < 9.4) {
        // SHOT 2 (4.6 -> 9.4s): STEPPED ZOOM-OUT #1 — MEDIUM WIDE SHOT!
        const p = (t - 4.6) / 4.8;
        drawStarryCosmos(t);
        const stuH = 104 - p * 24;
        ctx.fillStyle = "rgba(248, 250, 252, 0.12)";
        ctx.beginPath(); ctx.arc(300, 148, stuH * 0.55, 0, Math.PI * 2); ctx.fill();
        drawCutsceneStudentSprite(ctx, 300, 148, stuH, t, { gender, state: "terrified" });

        // Looming curved surfaces of the two colossal planets entering both sides!
        const dist = 295 - p * 48;
        drawPlanetaryOrb(ctx, 300 - dist, 148, 172, t, 0, false, 0);
        drawPlanetaryOrb(ctx, 300 + dist, 148, 172, t, 1, false, 0);
        drawCinemaBanner(ctx, "🔭 ZOOM RA XA (1/3): HAI BỀ MẶT QUẢ CẦU KHỔNG LỒ ĐANG ÉP SÁT LẠI!", "#ef4444");
      } else if (t < 14.6) {
        // SHOT 3 (9.4 -> 14.6s): STEPPED ZOOM-OUT #2 — DEEP SPACE! BOTH FULL PLANETS VISIBLE, TINY STUDENT SPECK!
        const p = (t - 9.4) / 5.2;
        drawStarryCosmos(t);

        // Student has now shrunk to a tiny 18px -> 8px helpless pinpoint right between the two planets!
        const stuH = 18 - p * 10;
        ctx.fillStyle = "rgba(248, 250, 252, 0.25)";
        ctx.beginPath(); ctx.arc(300, 146, 8 - p * 3, 0, Math.PI * 2); ctx.fill();
        drawCutsceneStudentSprite(ctx, 300, 146, stuH, t, { gender, state: "terrified" });

        // Two FULL spherical planets clearly visible in cosmic space closing in!
        const planetR = 82;
        const dist = 212 - p * 56;
        drawPlanetaryOrb(ctx, 300 - dist, 146, planetR, t, 0, true, 0);
        drawPlanetaryOrb(ctx, 300 + dist, 146, planetR, t, 1, true, 0);
        drawCinemaBanner(ctx, "🪐 ZOOM RA XA (2/3): HAI QUẢ CẦU HÓA THÀNH 2 HÀNH TINH — BẠN NHỎ BÉ Ở CHÍNH GIỮA!", "#dc2626");
      } else if (t < IMPACT_T) {
        // SHOT 4 (14.6 -> 19.8s): STEPPED ZOOM-OUT #3 — GALACTIC PLANETARY COLLISION SCALE!
        // Student is now SO MICROSCOPIC AS TO BE INVISIBLE between two colossal colliding planets!
        const p = (t - 14.6) / (IMPACT_T - 14.6);
        drawStarryCosmos(t);

        // Faint 1-pixel dying glint at exact midpoint fading out as planets eclipse everything
        if (p < 0.55) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(1 - p / 0.55) * 0.45})`;
          ctx.fillRect(299, 145, 2, 2);
        }

        // Two giant complete spherical planets hurtling directly into collision!
        const planetR = 104;
        const dist = 178 + (planetR - 4 - 178) * Math.pow(p, 1.35);
        const lx = 300 - dist, rx = 300 + dist;
        drawPlanetaryOrb(ctx, lx, 146, planetR, t, 0, true, 0);
        drawPlanetaryOrb(ctx, rx, 146, planetR, t, 1, true, 0);

        // Gravitational lightning bridges ripping between the two approaching planetary crusts!
        ctx.strokeStyle = p > 0.72 ? "#ffffff" : "#fde047";
        ctx.lineWidth = 2 + p * 2.5;
        for (let i = 0; i < 4; i++) {
          const ly = 122 + i * 16 + Math.sin(t * 24 + i) * 7;
          ctx.beginPath();
          ctx.moveTo(lx + planetR * 0.88, ly);
          ctx.lineTo(300 + Math.sin(t * 36 + i) * 10, 146 + (i - 1.5) * 12);
          ctx.lineTo(rx - planetR * 0.88, ly);
          ctx.stroke();
        }
        if (p > 0.88) {
          ctx.fillStyle = `rgba(255, 250, 210, ${((p - 0.88) / 0.12) * 0.55})`;
          ctx.fillRect(-30, -30, W + 60, H + 60);
        }
        drawCinemaBanner(ctx, "🌌 ZOOM CỰC XA (3/3): HAI HÀNH TINH THÔNG TIN ĐÂM THẲNG VÀO NHAU!", "#dc2626");
      } else if (t < 23.0) {
        // SHOT 5 (19.8 -> 23.0s): MOLTEN SURFACE CONTACT EXPLOSION RIGHT AT THE COLLISION SEAM!
        // ("END OF THE WORLD!!" — both planets visibly crushing together with blinding surface eruption!)
        const ep = (t - IMPACT_T) / 3.2;
        drawStarryCosmos(t);

        const planetR = 104;
        const crush = Math.min(18, ep * 26);
        const lx = 300 - (planetR - crush);
        const rx = 300 + (planetR - crush);

        // Both planets remain visible with molten cracks spreading outward from the contact surface!
        drawPlanetaryOrb(ctx, lx, 146, planetR, t, 0, false, Math.min(1, ep * 1.4));
        drawPlanetaryOrb(ctx, rx, 146, planetR, t, 1, false, Math.min(1, ep * 1.4));

        // 1. Towering Vertical Plasma Ejecta Plume blasting UP & DOWN along the planetary contact seam x=300!
        const plumeH = 40 + Math.pow(ep, 0.5) * 260;
        const plumeW = 18 + Math.sin(Math.min(1, ep * 1.5) * Math.PI) * 58;
        const seamG = ctx.createRadialGradient(300, 146, 6, 300, 146, plumeH * 0.85);
        seamG.addColorStop(0, "rgba(255, 255, 255, 0.98)");
        seamG.addColorStop(0.28, "rgba(254, 240, 138, 0.9)");
        seamG.addColorStop(0.62, "rgba(249, 115, 22, 0.65)");
        seamG.addColorStop(1, "rgba(185, 28, 28, 0)");
        ctx.fillStyle = seamG;
        ctx.beginPath(); ctx.ellipse(300, 146, plumeW, plumeH, 0, 0, Math.PI * 2); ctx.fill();

        // 2. Blazing Surface Impact Fireball & Expanding Shockwave Ring right at the contact point (300, 146)!
        const blastR = 26 + Math.pow(ep, 0.55) * 210;
        ctx.fillStyle = `rgba(239, 68, 68, ${Math.max(0, 0.82 - ep * 0.72)})`;
        ctx.beginPath(); ctx.arc(300, 146, blastR, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(254, 240, 138, ${Math.max(0, 0.96 - ep * 0.95)})`;
        ctx.beginPath(); ctx.arc(300, 146, blastR * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, 1.0 - ep * 1.25)})`;
        ctx.beginPath(); ctx.arc(300, 146, blastR * 0.28, 0, Math.PI * 2); ctx.fill();

        // Expanding crisp shockwave ring from the contact surface
        ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, 0.95 - ep)})`;
        ctx.lineWidth = Math.max(1.5, 6 * (1 - ep * 0.7));
        ctx.beginPath(); ctx.ellipse(300, 146, blastR * 0.52, blastR * 1.18, 0, 0, Math.PI * 2); ctx.stroke();

        // Crust debris, sparks & -5/-10/-15 ejecta spraying out from the collision plane!
        for (let i = 0; i < 18; i++) {
          const ang = (i % 2 === 0 ? -Math.PI / 2 : Math.PI / 2) + ((i % 9) - 4) * 0.26;
          const d = 22 + ep * (190 + (i % 3) * 65);
          const bx = 300 + Math.cos(ang) * d;
          const by = 146 + Math.sin(ang) * d;
          ctx.fillStyle = i % 2 ? "#fde047" : "#f97316";
          ctx.fillRect(Math.round(bx - 3), Math.round(by - 3), 6, 6);
          if (i % 2 === 0) drawGlowingNumber(ctx, bx + 10, by - 8, BOSS_ORBIT_NUMS[i % BOSS_ORBIT_NUMS.length], false, 1.15 - ep * 0.25);
        }

        // Initial blinding collision flash
        if (ep < 0.16) {
          ctx.fillStyle = `rgba(255, 255, 255, ${1 - ep / 0.16})`;
          ctx.fillRect(-30, -30, W + 60, H + 60);
        }
        // Pitch-black darkness sweeps smoothly over shattered planets at end of Shot 5
        if (ep > 0.65) {
          ctx.fillStyle = `rgba(0, 0, 0, ${(ep - 0.65) / 0.35})`;
          ctx.fillRect(-30, -30, W + 60, H + 60);
        }
        if (ep < 0.78) {
          drawCinemaBanner(ctx, "💥 VA CHẠM BỀ MẶT HÀNH TINH!! NỔ BÙM — QUÉT SẠCH TOÀN BỘ ĐRL!", "#dc2626");
        }
      } else {
        // SHOT 6 (23.0 -> 29.3s): PITCH-BLACK DARKNESS -> STARK GLOWING "0 ĐRL"!
        const dp = (t - 23.0) / (DUR - 23.0);
        ctx.fillStyle = "#000000";
        ctx.fillRect(-30, -30, W + 60, H + 60);

        if (dp < 0.18) {
          const ember = 1 - dp / 0.18;
          const g = ctx.createRadialGradient(300, 146, 5, 300, 146, 190);
          g.addColorStop(0, `rgba(153, 27, 27, ${ember * 0.35})`); g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
        if (dp > 0.15) {
          const fadeIn = Math.min(1, (dp - 0.15) / 0.28);
          const fadeOut = dp > 0.8 ? Math.max(0, 1 - (dp - 0.8) / 0.2) : 1;
          const alpha = fadeIn * fadeOut;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(300, 134);
          const pulse = 1 + Math.sin(t * 3.8) * 0.025;
          ctx.scale(pulse, pulse);

          const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 155);
          halo.addColorStop(0, "rgba(220, 38, 38, 0.34)"); halo.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = halo; ctx.fillRect(-170, -100, 340, 200);

          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.font = "800 66px 'Silkscreen', 'JetBrains Mono', monospace";
          ctx.shadowColor = "#ef4444"; ctx.shadowBlur = 24;
          ctx.fillStyle = "#7f1d1d"; ctx.fillText("0 ĐRL", 4, 4);
          ctx.fillStyle = "#ef4444"; ctx.fillText("0 ĐRL", 0, 0);
          ctx.shadowBlur = 8; ctx.fillStyle = "#fecaca"; ctx.fillText("0 ĐRL", -1, -1);

          ctx.shadowBlur = 0; ctx.font = "700 12px 'Be Vietnam Pro', sans-serif";
          ctx.fillStyle = "#94a3b8"; ctx.fillText("ĐIỂM RÈN LUYỆN HỌC KỲ · 0 / 100", 0, 52);
          ctx.restore();
        }
      }

      if (cutFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${cutFlash})`;
        ctx.fillRect(-30, -30, W + 60, H + 60);
      }
      if (t < 0.55) {
        ctx.fillStyle = `rgba(0, 0, 0, ${1 - t / 0.55})`;
        ctx.fillRect(-30, -30, W + 60, H + 60);
      }
      if (t >= 2.2 && t < 28.0) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.72)"; ctx.fillRect(462, 256, 132, 20);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.45)"; ctx.lineWidth = 1; ctx.strokeRect(462, 256, 132, 20);
        ctx.fillStyle = "#cbd5e1"; ctx.font = "700 9.5px 'Be Vietnam Pro', sans-serif";
        ctx.textAlign = "center"; ctx.fillText("[SPACE / Click · Bỏ qua]", 528, 269); ctx.textAlign = "left";
      }

      ctx.restore();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ========================================================================
  // CUTSCENE 2B: BOSS 1 WITH EQUIPPED NEWSHUB -> SHATTER CHAINS & REFLECT BOTH ORBS!
  // ========================================================================
  function playNewsHubReflect(canvas, onDone, opts = {}) {
    const ctx = canvas.getContext("2d");
    const W = 600, H = 280;
    const gender = opts.gender || "male";
    const startTs = performance.now();
    const DUR = 5.8;
    let sfxStep = 0;

    function frame(now) {
      const t = (now - startTs) / 1000;
      if (t >= DUR) { if (onDone) onDone(); return; }

      if (sfxStep === 0 && t > 1.0) { sfxStep = 1; Audio.sfx.steelVfx(); Audio.sfx.electricVfx(); }
      if (sfxStep === 1 && t > 2.9) { sfxStep = 2; Audio.sfx.superEffective(); }
      if (sfxStep === 2 && t > 3.9) { sfxStep = 3; Audio.sfx.incursionBlast(); }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.scale(canvas.width / W, canvas.height / H);

      const shake = (t > 3.85 && t < 5.0) ? (Math.random() - 0.5) * 18 : 0;
      ctx.translate(shake, shake * 0.7);
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, t > 1.2 ? "#082f49" : "#240310"); bg.addColorStop(1, "#090d16");
      ctx.fillStyle = bg; ctx.fillRect(-20, -20, W + 40, H + 40);

      ctx.fillStyle = "#334155";
      ctx.beginPath(); ctx.ellipse(445, 132, 92, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(155, 232, 112, 26, 0, 0, Math.PI * 2); ctx.fill();

      SM.drawMonster(ctx, "drl_metagolem", 445, 98, 3.85, t, { isMega: true, hitFlash: t > 3.9 && t < 4.7 });
      if (t < 4.0) drawBossOrbitNumbers(ctx, 445, 98, t);
      SC.drawStudentBattleBack(ctx, 155, 194, 3.6, t, { gender, chained: t < 1.15, hasNewsHub: true });

      if (t < 1.15) {
        const p = t / 1.15;
        drawBindingChains(ctx, 430, 132, 155, 194, t, 1.0);
        drawGiantOrb(ctx, 345 + (210 - 345) * p, 74 + (134 - 74) * p, 30, t, false, 0);
        drawGiantOrb(ctx, 530 + (265 - 530) * p, 74 + (176 - 74) * p, 30, t, false, 2.2);
        drawCinemaBanner(ctx, "☢️ CẢ HAI QUẢ CẦU THÔNG TIN HỖN LOẠN ĐANG LAO THẲNG TỚI!", "#ef4444");
      } else if (t < 3.0) {
        const p = (t - 1.15) / 1.85;
        if (p < 0.45) {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + 0.3;
            drawHeavyChainLink(ctx, 155 + Math.cos(a) * p * 270, 190 + Math.sin(a) * p * 180, a + p * 8, false);
          }
        }
        ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(225, 156, 36 + p * 56, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "rgba(34, 211, 238, 0.16)";
        ctx.beginPath(); ctx.arc(225, 156, 36 + p * 56, 0, Math.PI * 2); ctx.fill();

        const purified = p > 0.42;
        const merge = Math.max(0, (p - 0.35) / 0.65);
        const sep = 36 * (1 - merge);
        if (merge < 0.92) {
          drawGiantOrb(ctx, 235 - sep, 152 - sep * 0.55, 29, t, purified, 0);
          drawGiantOrb(ctx, 235 + sep, 152 + sep * 0.55, 29, t, purified, 2.2);
        } else {
          drawGiantOrb(ctx, 235, 152, 42, t, true, 0);
        }
        for (let i = 0; i < 6; i++) {
          const a = t * 4.5 + (i * Math.PI) / 3;
          const dist = 78 * (1 - p * 0.45);
          drawPixelPaper(ctx, 235 + Math.cos(a) * dist, 152 + Math.sin(a) * dist * 0.65, a, PAPER_TAGS[i], purified);
        }
        drawCinemaBanner(ctx, purified
          ? "📱 PHÁ TAN XIỀNG XÍCH! NEWSHUB HỢP NHẤT & THANH TẨY CẢ 2 QUẢ CẦU THÔNG TIN ✓"
          : "📱 KÍCH HOẠT NEWSHUB TRÊN NGƯỜI! ĐẬP TAN XIỀNG XÍCH & BẮT TRỌN 2 QUẢ CẦU!", "#22d3ee");
      } else if (t < 3.9) {
        const p = (t - 3.0) / 0.9;
        const ox = 235 + (445 - 235) * p, oy = 152 + (98 - 152) * p;
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 20;
        ctx.beginPath(); ctx.moveTo(195, 168); ctx.lineTo(ox, oy); ctx.stroke();
        ctx.strokeStyle = "#ecfeff"; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(195, 168); ctx.lineTo(ox, oy); ctx.stroke();
        drawGiantOrb(ctx, ox, oy, 44, t, true, 0);
        drawCinemaBanner(ctx, "⚡ PHẢN ĐÒN NEWSHUB! DỘI NGƯỢC SIÊU CẦU THÔNG TIN THẲNG VÀO BOSS!", "#38bdf8");
      } else {
        const p = (t - 3.9) / 1.9;
        const rad = 28 + Math.min(1, p * 1.4) * 185;
        ctx.fillStyle = `rgba(34, 211, 238, ${Math.max(0, 0.85 - p * 0.7)})`;
        ctx.beginPath(); ctx.arc(445, 98, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(254, 240, 138, ${Math.max(0, 0.9 - p * 1.0)})`;
        ctx.beginPath(); ctx.arc(445, 98, rad * 0.52, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 8; i++) {
          const a = i * 0.8 + p * 2.5;
          drawGlowingNumber(ctx, 445 + Math.cos(a) * (30 + p * 120), 98 + Math.sin(a) * (20 + p * 80), "+10", true, 1.15);
        }
        drawCinemaBanner(ctx, "💥 TRỰC DIỆN! MEGA CODEX ĐRL-X CHỊU PHẢN SÁT THƯƠNG CỰC LỚN TỪ NEWSHUB!", "#4ade80");
      }

      ctx.restore();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Helper: Draw Glowing Golden GPA 4.00 Medal hovering on arena floor!
  function drawGpaMedal(ctx, x, y, t, scale = 1.0) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + Math.sin(t * 5) * 4));
    ctx.scale(scale, scale);
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    halo.addColorStop(0, "rgba(253, 224, 71, 0.75)");
    halo.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0b1120"; ctx.fillRect(-30, -14, 60, 28);
    ctx.fillStyle = "#eab308"; ctx.fillRect(-28, -12, 56, 24);
    ctx.fillStyle = "#fef08a"; ctx.fillRect(-26, -10, 52, 20);
    ctx.fillStyle = "#78350f"; ctx.font = "800 11px 'JetBrains Mono', monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("★ 4.00", 0, 1);
    ctx.restore();
  }

  // Helper: Draw Hexagonal NewsHub Credit-Synthesis Shield!
  function drawNewsHubHexShield(ctx, cx, cy, r, t) {
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    const pulse = 1 + Math.sin(t * 14) * 0.04;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "rgba(34, 211, 238, 0.28)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const hx = Math.cos(a) * r, hy = Math.sin(a) * r * 1.15;
      if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = "#ecfeff"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const hx = Math.cos(a) * r * 0.72, hy = Math.sin(a) * r * 0.84;
      if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
    }
    ctx.closePath(); ctx.stroke();
    ctx.restore();
  }

  // ========================================================================
  // CUTSCENE 3A: BOSS 2 (CHƯA CÓ NEWSHUB) — GIẢ VỜ GỤC NGÃ -> SINH VIÊN TỚI
  // LẤY 4.0 -> HÓA MEGA BẮN "HỘI TỤ SÁT THƯƠNG" XUYÊN NGƯỜI -> GPA 1.0/4.0
  // -> DỊCH CHUYỂN THẲNG TỚI PHÒNG THI LẠI!
  // ========================================================================
  function playGpaMegaBetrayalDefeat(canvas, onDone, opts = {}) {
    const ctx = canvas.getContext("2d");
    const W = 600, H = 280;
    const gender = opts.gender || "male";
    const startTs = performance.now();
    const DUR = 11.4;
    let sfxStage = 0;

    function frame(now) {
      const t = (now - startTs) / 1000;
      if (t >= DUR) { if (onDone) onDone(); return; }

      if (sfxStage === 0 && t > 3.8) { sfxStage = 1; Audio.sfx.megaEvolve(); }
      if (sfxStage === 1 && t > 5.2) { sfxStage = 2; Audio.sfx.incursionCharge(); }
      if (sfxStage === 2 && t > 6.1) { sfxStage = 3; Audio.sfx.incursionBlast(0.95); }
      if (sfxStage === 3 && t > 7.8) { sfxStage = 4; Audio.sfx.defeat(); }
      if (sfxStage === 4 && t > 9.4) { sfxStage = 5; Audio.sfx.ghostVfx(); }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.scale(canvas.width / W, canvas.height / H);

      const shake = (t > 6.05 && t < 7.6) ? (Math.random() - 0.5) * 18 : (t > 3.8 && t < 4.8 ? (Math.random() - 0.5) * 8 : 0);
      ctx.translate(shake, shake * 0.7);

      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, t > 3.9 ? "#2b0518" : "#1a1438");
      bg.addColorStop(0.6, t > 3.9 ? "#450a1e" : "#2e1065");
      bg.addColorStop(1, "#090d16");
      ctx.fillStyle = bg; ctx.fillRect(-24, -24, W + 48, H + 48);

      // Perspective exam-hall arena floor
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-20, 198, W + 40, 90);
      ctx.strokeStyle = t > 3.9 ? "rgba(239,68,68,0.3)" : "rgba(192,132,252,0.22)";
      ctx.lineWidth = 2;
      for (let gx = 0; gx < W; gx += 46) {
        ctx.beginPath(); ctx.moveTo(gx, 198); ctx.lineTo(gx + (gx - 300) * 0.45, H); ctx.stroke();
      }

      if (t < 3.8) {
        // ACT 1 & 2 (0.0 -> 3.8s): BOSS SLUMPED NEAR DEATH + STUDENT WALKS UP TO CLAIM 4.0 GPA!
        const walkP = Math.max(0, Math.min(1, (t - 0.8) / 2.6));
        const stuX = 115 + walkP * 165;
        const stepBob = walkP > 0 && walkP < 1 ? Math.abs(Math.sin(t * 10)) * 5 : 0;

        // Slumped/weakened GPA-PHANTOM REAPER drooping low on right!
        ctx.save();
        ctx.globalAlpha = 0.72 + Math.sin(t * 8) * 0.1;
        SM.drawMonster(ctx, "gpa_phantom", 455, 168, 3.25, t * 0.4, { isMega: false });
        ctx.restore();

        // Gleaming Golden GPA 4.00 Medal waiting right in front of Boss!
        drawGpaMedal(ctx, 355, 162, t, 1.05);

        // Indie Pixel HCMUS Student walking confidently forward toward GPA 4.00!
        drawCutsceneStudentSprite(ctx, stuX, 172 - stepBob, 128, t, { gender, state: "normal", noTremor: true });

        drawCinemaBanner(
          ctx,
          t < 1.5
            ? "✨ BOSS MÔN HỌC SẮP GỤC NGÃ! TẤM BẢNG GPA 4.00 ĐÃ HIỆN RA TRƯỚC MẶT!"
            : "🎓 SINH VIÊN BƯỚC TỚI TRƯỚC CON BOSS — CHUẨN BỊ LẤY GPA 4.00 VỀ!",
          "#eab308"
        );
      } else if (t < 6.1) {
        // ACT 3A (3.8 -> 6.1s): BETRAYAL! BOSS MEGA EVOLVES & CHARGES CONVERGENT SERIES!
        const p = (t - 3.8) / 2.3;
        const flash = Math.max(0, 1 - Math.abs(t - 4.35) * 3.0);
        // Boss erupts upward into fierce MEGA GPA-OMEGA REAPER!
        SM.drawMonster(ctx, "gpa_phantom", 450, 148 - Math.min(1, p * 2) * 26, 3.85, t, { isMega: true, hitFlash: flash > 0.4 });
        // Shocked student caught right in front of Mega Boss!
        drawCutsceneStudentSprite(ctx, 270 - p * 22, 174, 126, t, { gender, state: "terrified" });

        // Converging mathematical series terms (∑ 1/n², lim aₙ, **ptr, HASSE) rushing into Boss's glowing crimson core!
        const cx = 398, cy = 140;
        for (let i = 0; i < 12; i++) {
          const a = t * 5.2 + (i * Math.PI * 2) / 12;
          const rad = Math.max(6, (1 - p * 0.88) * 175);
          ctx.fillStyle = i % 2 ? "#fde047" : "#ef4444";
          ctx.font = "800 10px 'JetBrains Mono', monospace";
          ctx.textAlign = "center";
          ctx.fillText(SERIES_TAGS[i % SERIES_TAGS.length], cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.65);
        }
        ctx.textAlign = "left";
        // Blazing crimson convergent orb charging at Boss's hands!
        const chargeR = 10 + p * 28;
        ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(cx, cy, chargeR, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(cx, cy, chargeR * 0.55, 0, Math.PI * 2); ctx.fill();
        if (flash > 0.1) { ctx.fillStyle = `rgba(239, 68, 68, ${flash * 0.55})`; ctx.fillRect(-20, -20, W + 40, H + 40); }

        drawCinemaBanner(ctx, "🚨 BẪY HÓA MEGA!! MEGA GPA-OMEGA REAPER TỤ DÃY SỐ [HỘI TỤ SÁT THƯƠNG]!", "#ef4444");
      } else if (t < 7.8) {
        // ACT 3B (6.1 -> 7.8s): HỘI TỤ SÁT THƯƠNG PIERCES STRAIGHT THROUGH THE STUDENT!!
        const p = (t - 6.1) / 1.7;
        SM.drawMonster(ctx, "gpa_phantom", 450, 122, 3.85, t, { isMega: true });
        drawCutsceneStudentSprite(ctx, 240 - p * 48, 174, 126, t, { gender, state: "terrified", hitFlash: p < 0.55 });

        // COLOSSAL PIERCING CONVERGENT SERIES BEAM shooting from (400, 146) STRAIGHT THROUGH Student to x = -20!
        const beamH = Math.max(6, (1 - p * 0.55) * 44);
        ctx.fillStyle = "rgba(220, 38, 38, 0.45)"; ctx.fillRect(-30, 152 - beamH, 435, beamH * 2);
        ctx.fillStyle = "#ef4444"; ctx.fillRect(-30, 152 - beamH * 0.55, 435, beamH * 1.1);
        ctx.fillStyle = "#fef08a"; ctx.fillRect(-30, 152 - beamH * 0.25, 435, beamH * 0.5);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(-30, 152 - 4, 435, 8);

        // Converging mathematical formula streaks flying inside the piercing laser!
        ctx.fillStyle = "#ffffff"; ctx.font = "800 11px 'JetBrains Mono', monospace";
        for (let i = 0; i < 6; i++) {
          const sx = 380 - ((t * 480 + i * 75) % 420);
          ctx.fillText(SERIES_TAGS[i % SERIES_TAGS.length], sx, 134 + (i % 3) * 18);
        }
        // Impact shockwave ring piercing right through student!
        ctx.strokeStyle = "#fde047"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(230, 154, 14 + p * 26, 48 + p * 48, 0, 0, Math.PI * 2); ctx.stroke();
        if (p < 0.2) { ctx.fillStyle = `rgba(255,255,255,${1 - p / 0.2})`; ctx.fillRect(-30, -30, W + 60, H + 60); }
        drawCinemaBanner(ctx, "💥 HỘI TỤ SÁT THƯƠNG (∑ aₙ → L) BẮN XUYÊN THẲNG QUA NGƯỜI SINH VIÊN!", "#dc2626");
      } else if (t < 9.5) {
        // ACT 4 (7.8 -> 9.5s): STUDENT COLLAPSES WITH STARK RED "GPA: 1.0 / 4.0"!
        const p = (t - 7.8) / 1.7;
        ctx.fillStyle = "#08030c"; ctx.fillRect(-24, -24, W + 48, H + 48);
        SM.drawMonster(ctx, "gpa_phantom", 475, 118, 3.2, t, { isMega: true });
        // Collapsed student tilted down on floor!
        drawCutsceneStudentSprite(ctx, 188, 206, 108, t, { gender, state: "chained", rot: -1.18, noTremor: true });

        // Giant Crimson "GPA: 1.0 / 4.0" looming over fallen student!
        ctx.save();
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "800 44px 'Silkscreen', 'JetBrains Mono', monospace";
        ctx.shadowColor = "#ef4444"; ctx.shadowBlur = 20;
        ctx.fillStyle = "#7f1d1d"; ctx.fillText("GPA 1.0 / 4.0", 295 + 3, 96 + 3);
        ctx.fillStyle = "#ef4444"; ctx.fillText("GPA 1.0 / 4.0", 295, 96);
        ctx.shadowBlur = 0; ctx.fillStyle = "#fecaca"; ctx.fillText("GPA 1.0 / 4.0", 294, 95);
        ctx.restore();
        drawCinemaBanner(ctx, "💀 SINH VIÊN GỤC NGÃ — GPA RỚT THẲNG XUỐNG 1.0 / 4.0!", "#991b1b");
      } else {
        // ACT 5 (9.5 -> 11.4s): BOSS OPENS DIMENSIONAL VORTEX & TELEPORTS STUDENT TO PHÒNG THI LẠI!
        const p = (t - 9.5) / 1.9;
        ctx.fillStyle = "#06020d"; ctx.fillRect(-24, -24, W + 48, H + 48);
        // Swirling Purple-Crimson Teleport Vortex pulling student inward!
        for (let r = 5; r >= 1; r--) {
          ctx.strokeStyle = r % 2 ? "#a855f7" : "#ef4444";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(300, 148, r * 28 * (1 - p * 0.25), r * 14 * (1 - p * 0.25), p * 3 + r, 0, Math.PI * 2);
          ctx.stroke();
        }
        const shrinkH = Math.max(4, 118 * (1 - p));
        drawCutsceneStudentSprite(ctx, 300, 148, shrinkH, t, { gender, state: "terrified", rot: p * 6.5, noTremor: true });
        if (p > 0.65) {
          ctx.fillStyle = `rgba(15, 23, 42, ${(p - 0.65) / 0.35})`;
          ctx.fillRect(-24, -24, W + 48, H + 48);
        }
        drawCinemaBanner(ctx, "🌀 BOSS DỊCH CHUYỂN SINH VIÊN THẲNG VÀO PHÒNG THI LẠI!!", "#a855f7");
      }

      ctx.restore();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ========================================================================
  // CUTSCENE 3B: BOSS 2 (ĐÃ TRANG BỊ NEWSHUB) — KHIÊN NEWSHUB TỔNG HỢP TÍN CHỈ
  // & NỘI DUNG MÔN HỌC CHẮN ĐỨNG "HỘI TỤ SÁT THƯƠNG" -> KẾT LIỄU BOSS LẤY 4.0!
  // ========================================================================
  function playGpaNewsHubVictory(canvas, onDone, opts = {}) {
    const ctx = canvas.getContext("2d");
    const W = 600, H = 280;
    const gender = opts.gender || "male";
    const startTs = performance.now();
    const DUR = 10.6;
    let sfxStage = 0;

    function frame(now) {
      const t = (now - startTs) / 1000;
      if (t >= DUR) { if (onDone) onDone(); return; }

      if (sfxStage === 0 && t > 2.6) { sfxStage = 1; Audio.sfx.megaEvolve(); }
      if (sfxStage === 1 && t > 4.0) { sfxStage = 2; Audio.sfx.electricVfx(); Audio.sfx.steelVfx(); }
      if (sfxStage === 2 && t > 6.8) { sfxStage = 3; Audio.sfx.superEffective(); }
      if (sfxStage === 3 && t > 7.6) { sfxStage = 4; Audio.sfx.incursionBlast(0.85); }
      if (sfxStage === 4 && t > 8.7) { sfxStage = 5; Audio.sfx.victory(); }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.scale(canvas.width / W, canvas.height / H);

      const shake = (t > 4.3 && t < 6.4) ? (Math.random() - 0.5) * 8 : (t > 7.5 && t < 8.6 ? (Math.random() - 0.5) * 18 : 0);
      ctx.translate(shake, shake * 0.7);

      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, t > 4.2 ? "#082f49" : "#1a1438");
      bg.addColorStop(0.6, t > 4.2 ? "#0c4a6e" : "#2e1065");
      bg.addColorStop(1, "#090d16");
      ctx.fillStyle = bg; ctx.fillRect(-24, -24, W + 48, H + 48);

      ctx.fillStyle = "#1e293b"; ctx.fillRect(-20, 198, W + 40, 90);

      if (t < 2.6) {
        // ACT 1: Boss fakes collapse -> Student steps forward toward GPA 4.00!
        const walkP = Math.min(1, t / 2.2);
        ctx.save(); ctx.globalAlpha = 0.72;
        SM.drawMonster(ctx, "gpa_phantom", 455, 168, 3.25, t * 0.4, { isMega: false });
        ctx.restore();
        drawGpaMedal(ctx, 355, 162, t, 1.05);
        drawCutsceneStudentSprite(ctx, 115 + walkP * 145, 172 - Math.abs(Math.sin(t * 10)) * 4, 128, t, { gender, state: "normal", noTremor: true });
        drawCinemaBanner(ctx, "🎓 BOSS MÔN HỌC SẮP GỤC — SINH VIÊN BƯỚC TỚI LẤY GPA 4.00!", "#eab308");
      } else if (t < 4.2) {
        // ACT 2: Boss Mega Evolves & fires HỘI TỤ SÁT THƯƠNG point-blank!
        const p = (t - 2.6) / 1.6;
        SM.drawMonster(ctx, "gpa_phantom", 455, 130, 3.8, t, { isMega: true, hitFlash: p < 0.25 });
        drawCutsceneStudentSprite(ctx, 240, 174, 128, t, { gender, state: "normal", noTremor: true });
        const beamLen = p * 185;
        ctx.fillStyle = "#ef4444"; ctx.fillRect(410 - beamLen, 138, beamLen, 28);
        ctx.fillStyle = "#fef08a"; ctx.fillRect(410 - beamLen, 146, beamLen, 12);
        drawCinemaBanner(ctx, "🚨 BẪY HÓA MEGA! MEGA GPA-OMEGA REAPER BẮN [HỘI TỤ SÁT THƯƠNG]!", "#ef4444");
      } else if (t < 6.8) {
        // ACT 3: NEWSHUB SHIELD SYNTHESIZES ALL CREDITS & COURSE SYLLABI TO BLOCK HỘI TỤ SÁT THƯƠNG!
        const p = (t - 4.2) / 2.6;
        SM.drawMonster(ctx, "gpa_phantom", 455, 126, 3.8, t, { isMega: true });
        drawCutsceneStudentSprite(ctx, 210, 174, 128, t, { gender, state: "normal", noTremor: true });

        // Giant Hexagonal Cyan NewsHub Shield at x = 285 blocking the roaring crimson beam!
        drawNewsHubHexShield(ctx, 285, 154, 48 + Math.sin(t * 16) * 3, t);

        // Crimson Convergent Beam slamming & dispersing harmlessly against the Cyan Shield!
        ctx.fillStyle = "rgba(239, 68, 68, 0.55)"; ctx.fillRect(298, 134, 135, 40);
        ctx.fillStyle = "#ef4444"; ctx.fillRect(298, 142, 135, 24);
        ctx.fillStyle = "#fef08a"; ctx.fillRect(298, 149, 135, 10);
        // Deflection sparks shooting up & down off shield surface
        for (let i = 0; i < 8; i++) {
          const ang = (i % 2 ? -1 : 1) * (0.7 + (i % 4) * 0.25);
          const d = 18 + ((t * 140 + i * 25) % 68);
          ctx.fillStyle = i % 2 ? "#38bdf8" : "#fde047";
          ctx.fillRect(292 + Math.cos(ang) * d * 0.35, 154 + Math.sin(ang) * d, 5, 5);
        }

        // Orbiting glowing Course Credit & Syllabus pills feeding the NewsHub Shield!
        for (let i = 0; i < 6; i++) {
          const a = t * 2.8 + (i * Math.PI * 2) / 6;
          const dist = Math.max(48, 125 * (1 - p * 0.55));
          const px = 248 + Math.cos(a) * dist * 0.85;
          const py = 148 + Math.sin(a) * dist * 0.65;
          ctx.fillStyle = "rgba(12, 74, 110, 0.92)";
          ctx.fillRect(px - 44, py - 9, 88, 18);
          ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1.5; ctx.strokeRect(px - 44, py - 9, 88, 18);
          ctx.fillStyle = "#e0f2fe"; ctx.font = "800 8px 'Be Vietnam Pro', sans-serif";
          ctx.textAlign = "center"; ctx.fillText(CREDIT_PILLS[i % CREDIT_PILLS.length], px, py + 3);
        }
        ctx.textAlign = "left";
        drawCinemaBanner(ctx, "🛡️ KHIÊN NEWSHUB KỊP THỜI TỔNG HỢP TÍN CHỈ & ĐỀ CƯƠNG — CHẮN ĐỨNG HỘI TỤ SÁT THƯƠNG!", "#22d3ee");
      } else if (t < 8.7) {
        // ACT 4: COUNTER FINISHER BEAM SHATTERING MEGA GPA-OMEGA REAPER!
        const p = (t - 6.8) / 1.9;
        const bossFade = p > 0.45 ? Math.max(0, 1 - (p - 0.45) / 0.55) : 1;
        ctx.save(); ctx.globalAlpha = bossFade;
        SM.drawMonster(ctx, "gpa_phantom", 455, 126, 3.8, t, { isMega: true, hitFlash: p > 0.28 });
        ctx.restore();
        drawCutsceneStudentSprite(ctx, 210, 174, 128, t, { gender, state: "normal", noTremor: true });
        drawNewsHubHexShield(ctx, 275, 154, 44, t);

        // Blazing Cyan-Gold Finisher Beam slicing straight through Boss!
        const reach = Math.min(1, p * 2.8) * 320;
        ctx.fillStyle = "rgba(34, 211, 238, 0.5)"; ctx.fillRect(278, 126, reach, 54);
        ctx.fillStyle = "#38bdf8"; ctx.fillRect(278, 136, reach, 34);
        ctx.fillStyle = "#fef08a"; ctx.fillRect(278, 146, reach, 14);
        if (p > 0.35) {
          const ep = (p - 0.35) / 0.65;
          ctx.fillStyle = `rgba(56, 189, 248, ${Math.max(0, 0.85 - ep * 0.7)})`;
          ctx.beginPath(); ctx.arc(455, 132, 24 + ep * 170, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(254, 240, 138, ${Math.max(0, 0.9 - ep)})`;
          ctx.beginPath(); ctx.arc(455, 132, 16 + ep * 110, 0, Math.PI * 2); ctx.fill();
        }
        drawCinemaBanner(ctx, "⚡ PHẢN ĐÒN TRI THỨC! KẾT LIỄU MEGA GPA-OMEGA REAPER!", "#4ade80");
      } else {
        // ACT 5: TRIUMPHANT STUDENT CLAIMS RADIANT GOLDEN "GPA 4.00 / 4.00"!
        const p = (t - 8.7) / 1.9;
        drawCutsceneStudentSprite(ctx, 300, 186, 152, t, { gender, state: "normal", noTremor: true });
        drawGpaMedal(ctx, 300, 74, t, 1.55);

        ctx.save();
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "800 32px 'Silkscreen', 'JetBrains Mono', monospace";
        ctx.shadowColor = "#eab308"; ctx.shadowBlur = 18;
        ctx.fillStyle = "#78350f"; ctx.fillText("GPA 4.00 / 4.00", 302, 122);
        ctx.fillStyle = "#fef08a"; ctx.fillText("GPA 4.00 / 4.00", 300, 120);
        ctx.restore();
        for (let i = 0; i < 12; i++) {
          const a = t * 2 + (i * Math.PI) / 6;
          ctx.fillStyle = i % 2 ? "#fde047" : "#38bdf8";
          ctx.fillRect(300 + Math.cos(a) * (65 + p * 80), 115 + Math.sin(a) * (35 + p * 45), 5, 5);
        }
        drawCinemaBanner(ctx, "🏆 CHIẾN THẮNG TUYỆT ĐỐI! BẢO TOÀN GPA 4.00 / 4.00 XUẤT SẮC!", "#facc15");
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
    playGpaMegaBetrayalDefeat,
    playGpaNewsHubVictory,
  };
})();
