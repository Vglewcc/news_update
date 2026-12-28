/* ==========================================================================
   HCMUS RPG — Pixel-Art Boss Cutscene Engine (60 FPS on #battleCanvas)
   1. playMegaOrbCharge  : Final Exam Week erupts -> Reports, SHCD & Deadlines
      fly everywhere -> Giant Iron Chains bind struggling Student -> Fuse into
      TWO colossal dark-crimson Information Orbs (-5, -10, -15)!
   2. playIncursionDefeat: Synced 27s cinema with assets/incursion_end.mp3 (0:33->1:00)!
      Front close-up of chained struggling Student -> Continuous dramatic ZOOM-OUT
      revealing TWO PLANET-SIZED Information Orbs colliding with tiny Student trapped
      in the middle -> Colossal explosion ("NỔ BÙM") -> Pitch-black darkness -> "0 ĐRL"!
   3. playNewsHubReflect : With equipped NewsHub -> Shatters iron chains ->
      Catches & purifies BOTH giant Orbs (-5/-10/-15 -> +5/+10/+15 ✓) ->
      Fuses & blasts straight back into MEGA CODEX ĐRL-X!
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.BattleCutscenes = (() => {
  const SM = window.HCMUSGame.SpritesMonsters;
  const SC = window.HCMUSGame.SpritesChars;
  const Audio = window.HCMUSGame.AudioManager;

  const PAPER_TAGS = ["BÁO CÁO", "SHCD", "KHẢO SÁT", "ĐỒ ÁN", "LỊCH THI", "THU HOẠCH", "MINH CHỨNG", "DEADLINE"];
  const PENALTY_NUMS = ["-5", "-10", "-15", "-10", "-5", "-15", "-10", "-15"];
  const BOSS_ORBIT_NUMS = ["-5", "-10", "-15", "-25", "-10", "-15"];

  // Preload crisp indie pixel-art cutscene sprites (matching exact HCMUS student art style!)
  function loadSpriteImg(src) {
    const img = new Image();
    img.src = src;
    return img;
  }
  const IMG_STU_CHAINED = loadSpriteImg("./assets/student_cutscene_chained.png");
  const IMG_STU_TERRIFIED = loadSpriteImg("./assets/student_cutscene_terrified.png");

  function drawCutsceneStudentSprite(ctx, cx, cy, drawH, t, terrified = false) {
    const img = terrified && IMG_STU_TERRIFIED.complete && IMG_STU_TERRIFIED.naturalWidth > 0
      ? IMG_STU_TERRIFIED
      : IMG_STU_CHAINED;
    if (img && img.complete && img.naturalWidth > 0) {
      const aspect = img.naturalWidth / img.naturalHeight;
      const drawW = Math.round(drawH * aspect);
      const tremorX = Math.round(Math.sin(t * 32) * Math.min(3.5, drawH * 0.014));
      const tremorY = Math.round(Math.cos(t * 25) * Math.min(2.2, drawH * 0.009));
      const dx = Math.round(cx - drawW / 2 + tremorX);
      const dy = Math.round(cy - drawH / 2 + tremorY);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, dx, dy, drawW, Math.round(drawH));
      ctx.restore();
      return;
    }
    // Safe fallback if image hasn't loaded yet
    SC.drawStudentChainedFront(ctx, cx, cy, drawH / 36, t, { terrified });
  }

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
      const ly = bossY + dy * p + sag + Math.sin(t * 14 + i) * 1.4;
      drawHeavyChainLink(ctx, lx, ly, ang + (i % 2 ? 0.14 : -0.14), i % 3 === 0);
    }

    // Once chain reaches Student, wrap 3 thick heavy iron coils tightly around Student + Giant Crimson Padlock!
    if (progress >= 0.88) {
      const wrapShake = Math.sin(t * 28) * 1.8;
      for (let row = -1; row <= 1; row++) {
        for (let k = -2; k <= 2; k++) {
          const cx = stuX + k * 15 + wrapShake;
          const cy = stuY + 6 + row * 17 + k * (row * 2.5);
          drawHeavyChainLink(ctx, cx, cy, row * 0.22, k === 0);
        }
      }
      // Giant Spiked Crimson-Iron Padlock sealing Student's torso!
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

  // Helper: Draw a Pulsing Pixel-Art Incursion Orb (Red Chaos OR Cyan Purified!)
  function drawGiantOrb(ctx, cx, cy, r, t, purified = false, phaseOff = 0) {
    if (r <= 1) return;
    const pulse = Math.sin(t * 14 + phaseOff) * Math.min(3, r * 0.08);
    const rr = Math.max(4, r + pulse);

    ctx.save();
    ctx.fillStyle = purified ? "rgba(34, 211, 238, 0.24)" : "rgba(239, 68, 68, 0.26)";
    ctx.beginPath(); ctx.arc(cx, cy, rr * 1.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = purified ? "rgba(74, 222, 128, 0.28)" : "rgba(168, 85, 247, 0.32)";
    ctx.beginPath(); ctx.arc(cx, cy, rr * 1.18, 0, Math.PI * 2); ctx.fill();

    // Adaptive pixel block size so both small & huge orbs stay crisp pixel art at 60 FPS!
    const step = Math.max(3, Math.floor(rr / 11));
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

    // Orbiting glowing -5 / -10 / -15 (or +5 / +10 / +15) floating numbers!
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

  // Helper: Draw a COLOSSAL PLANET-SIZED Pixel-Art Information Orb (for Zoom-Out Collision!)
  function drawPlanetaryOrb(ctx, cx, cy, r, t, variant = 0) {
    if (r <= 4) return;
    ctx.save();

    // Massive glowing crimson-violet planetary atmosphere corona
    const atm = ctx.createRadialGradient(cx, cy, r * 0.75, cx, cy, r * 1.32);
    atm.addColorStop(0, variant === 0 ? "rgba(239, 68, 68, 0.55)" : "rgba(192, 38, 211, 0.55)");
    atm.addColorStop(0.55, "rgba(153, 27, 27, 0.25)");
    atm.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = atm;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.32, 0, Math.PI * 2); ctx.fill();

    // Stepped chunky pixel-art planetary sphere w/ swirling glowing storm bands & magma cracks!
    const step = Math.max(5, Math.floor(r / 17));
    const spin = t * (variant === 0 ? 1.15 : -1.25);
    const lightDirX = variant === 0 ? 0.38 : -0.38; // Lit toward the colliding center!

    for (let dy = -r; dy <= r; dy += step) {
      for (let dx = -r; dx <= r; dx += step) {
        const nx = dx / r, ny = dy / r;
        const d2 = nx * nx + ny * ny;
        if (d2 > 1.0) continue;
        const d = Math.sqrt(d2);
        let col;
        if (d > 0.92) {
          col = "#0b1120"; // Thick planetary pixel rim
        } else {
          // Swirling storm band pattern across planetary surface
          const band = Math.sin(ny * 7.5 + Math.cos(nx * 4 + spin) * 1.8 + variant * 2.1);
          const hot = nx * lightDirX + (1 - d) * 0.55;
          if (band > 0.62 && hot > 0.22) col = "#fef08a";
          else if (hot > 0.34 || band > 0.35) col = variant === 0 ? "#ef4444" : "#e11d48";
          else if (hot > 0.08 || band > -0.2) col = variant === 0 ? "#991b1b" : "#7e22ce";
          else if (d < 0.85) col = variant === 0 ? "#450a0a" : "#3b0764";
          else col = "#1c0519";
        }
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), step, step);
      }
    }

    // Orbiting deadly asteroid belt of flying Reports & huge glowing -5 / -10 / -15 / -25 numbers!
    const ringCount = 6;
    for (let i = 0; i < ringCount; i++) {
      const a = t * (variant === 0 ? 1.65 : -1.75) + (i * Math.PI * 2) / ringCount;
      const rx = cx + Math.cos(a) * (r * 0.96 + 16);
      const ry = cy + Math.sin(a) * (r * 0.78 + 10);
      if (i % 2 === 0) {
        drawPixelPaper(ctx, rx, ry, a + t * 2, PAPER_TAGS[(i + variant * 3) % PAPER_TAGS.length], false);
      }
      const nx = cx + Math.cos(a + 0.55) * (r * 0.88 + 20);
      const ny = cy + Math.sin(a + 0.55) * (r * 0.72 + 12);
      const numTxt = BOSS_ORBIT_NUMS[(i + variant * 2) % BOSS_ORBIT_NUMS.length];
      drawGlowingNumber(ctx, nx, ny, numTxt, false, Math.min(1.45, 0.8 + r / 180));
    }

    // Crackling planetary rim arcs pointing inward toward the collision!
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const baseA = (variant === 0 ? 0 : Math.PI) + (i - 1.5) * 0.38 + Math.sin(t * 7 + i) * 0.1;
      const x1 = cx + Math.cos(baseA) * r * 0.86;
      const y1 = cy + Math.sin(baseA) * r * 0.86;
      const x2 = cx + Math.cos(baseA) * r * 1.18;
      const y2 = cy + Math.sin(baseA) * r * 1.18;
      ctx.beginPath();
      ctx.moveTo(Math.round(x1), Math.round(y1));
      ctx.lineTo(Math.round((x1 + x2) / 2 + Math.sin(t * 28 + i) * 8), Math.round((y1 + y2) / 2 + Math.cos(t * 24 + i) * 8));
      ctx.lineTo(Math.round(x2), Math.round(y2));
      ctx.stroke();
    }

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
  // CUTSCENE 1: MEGA EVOLUTION — KÌ THI KẾT THÚC HỌC PHẦN & 2 QUẢ CẦU -5/-10/-15!
  // ========================================================================
  function playMegaOrbCharge(canvas, onDone) {
    const ctx = canvas.getContext("2d");
    const W = 600, H = 280;
    const papers = Array.from({ length: 24 }, (_, i) => ({
      tag: PAPER_TAGS[i % PAPER_TAGS.length],
      ang: (i / 24) * Math.PI * 2,
      rad: 260 + (i % 4) * 35,
      rot: (i * 0.7) % 6,
      spin: (i % 2 ? 1 : -1) * (3 + (i % 3)),
      orbIdx: i % 2, // Half coalesce into Left Orb, half into Right Orb!
    }));

    const startTs = performance.now();
    const DUR = 7.0;
    let sfxStage = 0;

    function frame(now) {
      const t = (now - startTs) / 1000;
      if (t >= DUR) {
        if (onDone) onDone();
        return;
      }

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
      } else if (t < 3.7) {
        // ACT 2: REPORTS, SHCD, SURVEYS & DEADLINES EXPLODE EVERYWHERE!
        const p = (t - 1.8) / 1.9;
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
        const p = Math.min(1, (t - 3.7) / 0.85);
        SM.drawMonster(ctx, "drl_metagolem", 445, 114, 3.8, t, { isMega: true });
        drawBossOrbitNumbers(ctx, 445, 114, t);
        SC.drawStudentBattleBack(ctx, 155, 194, 3.6, t, { chained: p > 0.78, hitFlash: p > 0.82 && p < 0.96 });
        drawBindingChains(ctx, 430, 145, 155, 194, t, p);
        drawCinemaBanner(ctx, "⛓️ XIỀNG XÍCH QUY CHẾ KHỔNG LỒ LAO RA TRÓI CHẶT SINH VIÊN!", "#ef4444");
      } else {
        // ACT 4: PAPERS COALESCE INTO TWO COLOSSAL -5 / -10 / -15 INFORMATION ORBS FLANKING MEGA BOSS!
        const p = Math.min(1, (t - 5.0) / 1.9);
        SM.drawMonster(ctx, "drl_metagolem", 445, 134, 3.55, t, { isMega: true });
        drawBossOrbitNumbers(ctx, 445, 134, t);
        SC.drawStudentBattleBack(ctx, 155, 194, 3.6, t, { chained: true });
        drawBindingChains(ctx, 430, 158, 155, 194, t, 1.0);
        const orb1X = 338, orb1Y = 82;
        const orb2X = 528, orb2Y = 82;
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
  // CUTSCENE 2A: NO NEWSHUB — 29.3s CINEMA BEAT-SYNCED TO assets/incursion_end.mp3 (0:33->1:02)!
  //   - Audio fades in smoothly (0.0 -> 0.85s) & fades out smoothly after "your love..." (27.6 -> 29.3s)
  //   - Timeline locked directly to live audio.currentTime so visuals NEVER drift out of sync!
  //   Shot 1 (0.0 -> 5.6s)  : Front close-up of chained indie pixel HCMUS Student visibly struggling
  //   Shot 2 (5.6 -> 19.8s) : Smooth dramatic ZOOM-OUT -> TWO PLANET-SIZED Information Orbs
  //                           accelerating on "Why do the stars..." / "Don't they know..."
  //   Shot 3 (19.8 -> 22.8s): COLOSSAL EXPLOSION ("NỔ BÙM!!") RIGHT ON "END OF THE WORLD!!"
  //   Shot 4 (22.8 -> 29.3s): Pitch-black darkness ("It ended when I lost...") -> Stark glowing
  //                           "0 ĐRL" ("...your love...") -> Smooth fade out to silence!
  // ========================================================================
  function playIncursionDefeat(canvas, onDone) {
    const ctx = canvas.getContext("2d");
    const W = 600, H = 280;
    const startTs = performance.now();
    const DUR = 29.3;
    const IMPACT_T = 19.8; // EXACT vocal & orchestral crash of "END OF THE WORLD!!"
    let finished = false;
    let blasted = false;

    // Play remastered smooth soundtrack with 0.0 initial volume -> smooth fade-in!
    const trackAudio = Audio.playCutsceneTrack("./assets/incursion_end.mp3", 0);

    // Pre-generate cosmic crimson ash / stars for zoom-out space
    const stars = Array.from({ length: 56 }, (_, i) => ({
      x: (i * 97 + 23) % W,
      y: (i * 53 + 17) % H,
      s: (i % 3 === 0) ? 3 : 2,
      col: i % 4 === 0 ? "#ef4444" : i % 3 === 0 ? "#c084fc" : "#cbd5e1",
    }));

    function finishCutscene() {
      if (finished) return;
      finished = true;
      window.removeEventListener("keydown", onSkipKey);
      canvas.removeEventListener("click", onSkipClick);
      Audio.stopCutsceneTrack();
      if (onDone) onDone();
    }

    function onSkipKey(e) {
      const elapsed = (performance.now() - startTs) / 1000;
      if (elapsed < 2.2) return;
      const k = e.key.toLowerCase();
      if (k === " " || k === "enter" || k === "escape") {
        e.preventDefault();
        finishCutscene();
      }
    }
    function onSkipClick() {
      const elapsed = (performance.now() - startTs) / 1000;
      if (elapsed >= 2.2) finishCutscene();
    }
    window.addEventListener("keydown", onSkipKey);
    canvas.addEventListener("click", onSkipClick);

    function frame(now) {
      if (finished) return;
      const wallT = (now - startTs) / 1000;
      // Lock cutscene time directly to actual audio playback clock so beats & visuals stay 100% synced!
      const audioLive = trackAudio && !trackAudio.paused && trackAudio.currentTime > 0.02;
      const t = audioLive ? trackAudio.currentTime : wallT;

      // Silky smooth audio volume envelope: 0.85s fade-in at start, 1.7s fade-out after "your love..."
      let env = 1.0;
      if (t < 0.85) env = t / 0.85;
      else if (t > 27.6) env = Math.max(0, 1 - (t - 27.6) / 1.7);
      Audio.setCutsceneEnvelope(env);

      if (t >= DUR || (trackAudio && trackAudio.ended && wallT > 10)) {
        finishCutscene();
        return;
      }

      if (!blasted && t >= IMPACT_T) {
        blasted = true;
        // Subtle deep sub-boom layered softly so it accents "END OF THE WORLD!!" without drowning the vocals!
        Audio.sfx.incursionBlast(0.45);
      }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.scale(canvas.width / W, canvas.height / H);

      // Screen shake escalates smoothly on "Don't they know..." & peaks on "END OF THE WORLD!!"
      let shakeAmp = 0;
      if (t < 5.6) shakeAmp = 1.2;
      else if (t < IMPACT_T) {
        const zp = (t - 5.6) / (IMPACT_T - 5.6);
        shakeAmp = zp > 0.62 ? Math.pow((zp - 0.62) / 0.38, 1.4) * 16 : 0.8;
      } else if (t < 22.8) {
        shakeAmp = Math.max(0, 22 * (1 - (t - IMPACT_T) / 3.0));
      }
      const sx = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp : 0;
      const sy = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp * 0.7 : 0;
      ctx.translate(sx, sy);

      if (t < 5.6) {
        // ====================================================================
        // SHOT 1 (0.0s -> 5.6s): FRONT CLOSE-UP OF INDIE PIXEL HCMUS STUDENT
        // BOUND IN HEAVY IRON CHAINS & VISIBLY UNCOMFORTABLE!
        // ====================================================================
        const bg = ctx.createRadialGradient(300, 145, 25, 300, 145, 320);
        bg.addColorStop(0, "#2d0b22");
        bg.addColorStop(0.65, "#150512");
        bg.addColorStop(1, "#05070d");
        ctx.fillStyle = bg;
        ctx.fillRect(-24, -24, W + 48, H + 48);

        // Ominous dual red/purple edge glow encroaching from left & right!
        const edgePulse = 0.22 + 0.18 * Math.sin(t * 4.5) + (t / 5.6) * 0.34;
        const leftGlow = ctx.createLinearGradient(0, 0, 145, 0);
        leftGlow.addColorStop(0, `rgba(239, 68, 68, ${edgePulse})`);
        leftGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = leftGlow; ctx.fillRect(0, 0, 145, H);
        const rightGlow = ctx.createLinearGradient(W, 0, W - 145, 0);
        rightGlow.addColorStop(0, `rgba(192, 38, 211, ${edgePulse})`);
        rightGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rightGlow; ctx.fillRect(W - 145, 0, 145, H);

        // Heavy background anchor chains stretching off-frame
        drawBindingChains(ctx, -30, 62, 300, 185, t, 0.82);
        drawBindingChains(ctx, 630, 62, 300, 185, t, 0.82);

        // Exact Indie Pixel-Art HCMUS Student Close-Up!
        drawCutsceneStudentSprite(ctx, 300, 166, 232, t, t > 3.6);

        // Floating red penalty whispers crossing close-up
        for (let i = 0; i < 4; i++) {
          const fx = (i % 2 === 0 ? 74 : 526) + Math.sin(t * 2.3 + i) * 16;
          const fy = 66 + i * 42 + Math.cos(t * 2.8 + i) * 10;
          drawGlowingNumber(ctx, fx, fy, PENALTY_NUMS[i], false, 1.05);
        }

        drawCinemaBanner(
          ctx,
          t < 3.4
            ? "⛓️ BỊ XIỀNG XÍCH QUY CHẾ TRÓI CHẶT! SINH VIÊN KHÓ CHỊU VÙNG VẪY..."
            : "😨 ÁNH ĐỎ RỰC BÙNG LÊN TỪ HAI PHÍA — KHÔNG THỂ THOÁT RA ĐƯỢC!",
          "#ef4444"
        );
      } else if (t < IMPACT_T) {
        // ====================================================================
        // SHOT 2 (5.6s -> 19.8s): CONTINUOUS SILKY ZOOM-OUT — TWO PLANET-SIZED
        // INFORMATION ORBS COLLIDING WITH TINY CHAINED STUDENT IN THE MIDDLE!
        // ====================================================================
        const zp = (t - 5.6) / (IMPACT_T - 5.6); // 0.0 -> 1.0
        const easeZoom = 1 - Math.pow(1 - zp, 2.0);

        const bg = ctx.createRadialGradient(300, 145, 10, 300, 145, 360);
        bg.addColorStop(0, "#1c0412");
        bg.addColorStop(0.6, "#09040e");
        bg.addColorStop(1, "#020308");
        ctx.fillStyle = bg;
        ctx.fillRect(-24, -24, W + 48, H + 48);

        // Pixel cosmic stars & drifting ash
        stars.forEach((st, idx) => {
          ctx.fillStyle = st.col;
          ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 2 + idx));
          ctx.fillRect(st.x, st.y, st.s, st.s);
        });
        ctx.globalAlpha = 1;

        // Exact Indie Pixel HCMUS Student shrinking smoothly from 232px -> tiny 40px at dead center!
        const stuH = Math.max(40, 232 * Math.pow(1 - easeZoom * 0.83, 1.5));
        ctx.fillStyle = "rgba(248, 250, 252, 0.11)";
        ctx.beginPath(); ctx.arc(300, 146, 16 + stuH * 0.34, 0, Math.PI * 2); ctx.fill();
        drawCutsceneStudentSprite(ctx, 300, 146, stuH, t, true);

        // TWO COLOSSAL PLANET-SIZED INFORMATION ORBS rushing inward from Left & Right!
        const planetR = 46 + Math.pow(zp, 0.85) * 148; // Grows 46px -> 194px (PLANET-SIZED!)
        const startDist = 365;
        const endDist = planetR - 8; // Planetary rims collide at x = 300 right at t = 19.8s!
        const curDist = startDist + (endDist - startDist) * Math.pow(zp, 1.2);
        const leftPlanetX = 300 - curDist;
        const rightPlanetX = 300 + curDist;

        drawPlanetaryOrb(ctx, leftPlanetX, 146, planetR, t, 0);
        drawPlanetaryOrb(ctx, rightPlanetX, 146, planetR, t, 1);

        // Crackling plasma lightning arcs leaping across the tiny student on "Don't they know..."!
        if (zp > 0.52) {
          const arcInt = (zp - 0.52) / 0.48;
          ctx.strokeStyle = arcInt > 0.7 ? "#ffffff" : "#fde047";
          ctx.lineWidth = 2 + arcInt * 2.2;
          for (let i = 0; i < 3; i++) {
            const lx1 = Math.max(20, leftPlanetX + planetR * 0.85);
            const lx2 = Math.min(580, rightPlanetX - planetR * 0.85);
            const ly = 132 + i * 14 + Math.sin(t * 22 + i) * 8;
            ctx.beginPath();
            ctx.moveTo(lx1, ly);
            ctx.lineTo(300 + Math.sin(t * 35 + i) * 14, 146 + (i - 1) * 10);
            ctx.lineTo(lx2, ly);
            ctx.stroke();
          }
        }

        // Rising golden-crimson pre-impact glare right before "END OF THE WORLD!!"
        if (zp > 0.88) {
          const glare = (zp - 0.88) / 0.12;
          ctx.fillStyle = `rgba(254, 240, 138, ${glare * 0.52})`;
          ctx.fillRect(-20, -20, W + 40, H + 40);
        }

        drawCinemaBanner(
          ctx,
          zp < 0.52
            ? "🪐 HAI QUẢ CẦU THÔNG TIN HÓA KHỔNG LỒ NHƯ HAI HÀNH TINH ĐANG LAO VÀO NHAU!"
            : "⚠️ BẠN QUÁ NHỎ BÉ Ở CHÍNH GIỮA — HAI HÀNH TINH THÔNG BÁO & ĐIỂM TRỪ SẮP VA CHẠM!",
          "#dc2626"
        );
      } else if (t < 22.8) {
        // ====================================================================
        // SHOT 3 (19.8s -> 22.8s): "NỔ BÙM!!" ON "IT'S THE END OF THE WORLD!!"
        // ====================================================================
        const ep = (t - IMPACT_T) / 3.0; // 0.0 -> 1.0
        ctx.fillStyle = "#090208";
        ctx.fillRect(-30, -30, W + 60, H + 60);

        const rad1 = 35 + Math.pow(ep, 0.55) * 450;
        const rad2 = 20 + Math.pow(ep, 0.65) * 330;
        ctx.fillStyle = `rgba(185, 28, 28, ${Math.max(0, 0.95 - ep * 0.88)})`;
        ctx.beginPath(); ctx.arc(300, 146, rad1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(249, 115, 22, ${Math.max(0, 0.95 - ep * 0.98)})`;
        ctx.beginPath(); ctx.arc(300, 146, rad2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(254, 240, 138, ${Math.max(0, 1.0 - ep * 1.35)})`;
        ctx.beginPath(); ctx.arc(300, 146, rad2 * 0.52, 0, Math.PI * 2); ctx.fill();

        if (ep < 0.24) {
          ctx.fillStyle = `rgba(255, 255, 255, ${1 - ep / 0.24})`;
          ctx.fillRect(-30, -30, W + 60, H + 60);
        }

        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2 + 0.2;
          const dist = 30 + ep * (230 + (i % 3) * 70);
          const bx = 300 + Math.cos(a) * dist;
          const by = 146 + Math.sin(a) * dist * 0.72;
          if (i % 2 === 0) drawPixelPaper(ctx, bx, by, a + ep * 8, PAPER_TAGS[i % PAPER_TAGS.length], false);
          drawGlowingNumber(ctx, bx + 12, by - 10, BOSS_ORBIT_NUMS[i % BOSS_ORBIT_NUMS.length], false, 1.25 - ep * 0.3);
        }

        ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, 0.9 - ep)})`;
        ctx.lineWidth = 6 * (1 - ep * 0.6);
        ctx.beginPath(); ctx.arc(300, 146, rad1 * 0.82, 0, Math.PI * 2); ctx.stroke();

        // Smooth darkness engulfing as "It ended when I lost..." approaches!
        if (ep > 0.66) {
          const darkIn = (ep - 0.66) / 0.34;
          ctx.fillStyle = `rgba(0, 0, 0, ${darkIn * 0.92})`;
          ctx.fillRect(-30, -30, W + 60, H + 60);
        }

        if (ep < 0.78) {
          drawCinemaBanner(ctx, "💥 NỔ BÙM!! HAI HÀNH TINH THÔNG TIN VA CHẠM — QUÉT SẠCH ĐIỂM RÈN LUYỆN!", "#dc2626");
        }
      } else {
        // ====================================================================
        // SHOT 4 (22.8s -> 29.3s): PITCH-BLACK DARKNESS -> STARK GLOWING "0 ĐRL"
        // RIGHT ON "...your love..." -> SILKY FADE TO BLACK & SILENCE!
        // ====================================================================
        const dp = (t - 22.8) / (DUR - 22.8); // 0.0 -> 1.0
        ctx.fillStyle = "#000000";
        ctx.fillRect(-30, -30, W + 60, H + 60);

        if (dp < 0.2) {
          const ember = 1 - dp / 0.2;
          const g = ctx.createRadialGradient(300, 146, 5, 300, 146, 200);
          g.addColorStop(0, `rgba(153, 27, 27, ${ember * 0.38})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
        }

        if (dp > 0.16) {
          const fadeIn = Math.min(1, (dp - 0.16) / 0.28);
          const fadeOut = dp > 0.8 ? Math.max(0, 1 - (dp - 0.8) / 0.2) : 1;
          const alpha = fadeIn * fadeOut;
          const pulse = 1 + Math.sin(t * 3.8) * 0.028;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(300, 134);
          ctx.scale(pulse, pulse);

          const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 155);
          halo.addColorStop(0, "rgba(220, 38, 38, 0.34)");
          halo.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = halo;
          ctx.fillRect(-170, -100, 340, 200);

          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = "800 66px 'Silkscreen', 'JetBrains Mono', monospace";
          ctx.shadowColor = "#ef4444";
          ctx.shadowBlur = 24;
          ctx.fillStyle = "#7f1d1d";
          ctx.fillText("0 ĐRL", 4, 4);
          ctx.fillStyle = "#ef4444";
          ctx.fillText("0 ĐRL", 0, 0);
          ctx.shadowBlur = 8;
          ctx.fillStyle = "#fecaca";
          ctx.fillText("0 ĐRL", -1, -1);

          ctx.shadowBlur = 0;
          ctx.font = "700 12px 'Be Vietnam Pro', sans-serif";
          ctx.fillStyle = "#94a3b8";
          ctx.fillText("ĐIỂM RÈN LUYỆN HỌC KỲ · 0 / 100", 0, 52);
          ctx.restore();
        }
      }

      // Smooth subtle fade-in curtain during first 0.55s
      if (t < 0.55) {
        ctx.fillStyle = `rgba(0, 0, 0, ${1 - t / 0.55})`;
        ctx.fillRect(-30, -30, W + 60, H + 60);
      }

      // Discreet bottom-right skip hint after 2.2s
      if (t >= 2.2 && t < 28.0) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
        ctx.fillRect(462, 256, 132, 20);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = 1;
        ctx.strokeRect(462, 256, 132, 20);
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "700 9.5px 'Be Vietnam Pro', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("[SPACE / Click · Bỏ qua]", 528, 269);
        ctx.textAlign = "left";
      }

      ctx.restore();
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  // ========================================================================
  // CUTSCENE 2B: WITH EQUIPPED NEWSHUB -> SHATTER CHAINS -> CATCH & PURIFY
  // BOTH GIANT ORBS -> BLAST COMBINED SUPER ORB STRAIGHT BACK AT BOSS!
  // ========================================================================
  function playNewsHubReflect(canvas, onDone) {
    const ctx = canvas.getContext("2d");
    const W = 600, H = 280;
    const startTs = performance.now();
    const DUR = 5.8;
    let sfxStep = 0;

    function frame(now) {
      const t = (now - startTs) / 1000;
      if (t >= DUR) {
        if (onDone) onDone();
        return;
      }

      if (sfxStep === 0 && t > 1.0) { sfxStep = 1; Audio.sfx.steelVfx(); Audio.sfx.electricVfx(); }
      if (sfxStep === 1 && t > 2.9) { sfxStep = 2; Audio.sfx.superEffective(); }
      if (sfxStep === 2 && t > 3.9) { sfxStep = 3; Audio.sfx.incursionBlast(); }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.scale(canvas.width / W, canvas.height / H);

      const shake = (t > 3.85 && t < 5.0) ? (Math.random() - 0.5) * 18 : 0;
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

      SM.drawMonster(ctx, "drl_metagolem", 445, 98, 3.85, t, { isMega: true, hitFlash: t > 3.9 && t < 4.7 });
      if (t < 4.0) drawBossOrbitNumbers(ctx, 445, 98, t);
      SC.drawStudentBattleBack(ctx, 155, 194, 3.6, t, { chained: t < 1.15, hasNewsHub: true });

      if (t < 1.15) {
        // ACT 1: BOTH colossal crimson orbs rush toward the chained struggling Student!
        const p = t / 1.15;
        drawBindingChains(ctx, 430, 132, 155, 194, t, 1.0);
        const o1x = 345 + (210 - 345) * p, o1y = 74 + (134 - 74) * p;
        const o2x = 530 + (265 - 530) * p, o2y = 74 + (176 - 74) * p;
        drawGiantOrb(ctx, o1x, o1y, 30, t, false, 0);
        drawGiantOrb(ctx, o2x, o2y, 30, t, false, 2.2);
        drawCinemaBanner(ctx, "☢️ CẢ HAI QUẢ CẦU THÔNG TIN HỖN LOẠN ĐANG LAO THẲNG TỚI!", "#ef4444");
      } else if (t < 3.0) {
        // ACT 2: NEWSHUB SHATTERS IRON CHAINS & CATCHES/PURIFIES BOTH ORBS SIMULTANEOUSLY!
        const p = (t - 1.15) / 1.85;
        if (p < 0.45) {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + 0.3;
            drawHeavyChainLink(ctx, 155 + Math.cos(a) * p * 270, 190 + Math.sin(a) * p * 180, a + p * 8, false);
          }
        }
        // Expanding Cyan NewsHub Radar Dome
        ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(225, 156, 36 + p * 56, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "rgba(34, 211, 238, 0.16)";
        ctx.beginPath(); ctx.arc(225, 156, 36 + p * 56, 0, Math.PI * 2); ctx.fill();

        const purified = p > 0.42;
        // Both orbs spiral inward & merge into one blazing Cyan Super-Orb!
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
        drawCinemaBanner(
          ctx,
          purified
            ? "📱 PHÁ TAN XIỀNG XÍCH! NEWSHUB HỢP NHẤT & THANH TẨY CẢ 2 QUẢ CẦU THÔNG TIN ✓"
            : "📱 KÍCH HOẠT NEWSHUB TRÊN NGƯỜI! ĐẬP TAN XIỀNG XÍCH & BẮT TRỌN 2 QUẢ CẦU!",
          "#22d3ee"
        );
      } else if (t < 3.9) {
        // ACT 3: STUDENT REFLECTS THE FUSED PURIFIED CYAN SUPER-ORB STRAIGHT BACK AT BOSS!
        const p = (t - 3.0) / 0.9;
        const ox = 235 + (445 - 235) * p;
        const oy = 152 + (98 - 152) * p;
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 20;
        ctx.beginPath(); ctx.moveTo(195, 168); ctx.lineTo(ox, oy); ctx.stroke();
        ctx.strokeStyle = "#ecfeff"; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(195, 168); ctx.lineTo(ox, oy); ctx.stroke();
        drawGiantOrb(ctx, ox, oy, 44, t, true, 0);
        drawCinemaBanner(ctx, "⚡ PHẢN ĐÒN NEWSHUB! DỘI NGƯỢC SIÊU CẦU THÔNG TIN THẲNG VÀO BOSS!", "#38bdf8");
      } else {
        // ACT 4: MASSIVE CYAN-GOLD EXPLOSION SHATTERING MEGA CODEX ĐRL-X!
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

  return {
    drawGiantOrb,
    drawBindingChains,
    drawBossOrbitNumbers,
    playMegaOrbCharge,
    playIncursionDefeat,
    playNewsHubReflect,
  };
})();
