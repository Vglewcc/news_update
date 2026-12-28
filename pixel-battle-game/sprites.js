/* ==========================================================================
   HCMUS Pixel Battle V2 — GBA Gen-3 Style High-Detail Pixel Art Renderer
   - Exact HCMUS Uniforms: White/Navy Raglan (Player), Navy Polo, Maroon Polo, Professor
   - Upgraded Bosses: DRL-Metagolem -> Mega DRL-Titan X (Steel) & GPA-Phantom Reaper (Ghost/Dark)
   - Detailed HCMUS Campus 2 (Linh Trung) Architecture: Nhà Điều Hành, Oval Fountain, Tòa B/C/D/E/F
   ========================================================================== */

const PixelSprites = (() => {
  function px(ctx, ox, oy, s, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(ox + x * s), Math.round(oy + y * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
  }

  // =========================================================================
  // 1. PLAYER — HCMUS STUDENT BATTLE BACK-VIEW (White Polo + Navy Shoulders)
  //    GBA Trainer proportions (40x36 grid, sharp shading, backpack, HCMUS logo)
  // =========================================================================
  function drawStudentBack(ctx, x, y, s, frame = 0, opts = {}) {
    const bob = Math.sin(frame * 0.12) > 0 ? 0 : 0.8;
    const ox = x + (opts.shakeX || 0);
    const oy = y + bob * s + (opts.shakeY || 0);

    // Ground ellipse shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.30)";
    ctx.beginPath();
    ctx.ellipse(ox + 18 * s, oy + 33 * s, 14 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // NewsHub Radar Barrier Aura
    if (opts.shieldActive) {
      const pulse = 0.25 + 0.14 * Math.sin(frame * 0.22);
      ctx.save();
      ctx.strokeStyle = `rgba(14, 165, 233, ${pulse + 0.55})`;
      ctx.lineWidth = Math.max(2, s * 0.9);
      ctx.beginPath();
      ctx.arc(ox + 18 * s, oy + 17 * s, 19 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(56, 189, 248, ${pulse * 0.55})`;
      ctx.fill();
      ctx.restore();
    }

    if (opts.blink && Math.floor(frame / 3) % 2 === 0) return;

    // --- Hair & Head (3/4 Back-Right Trainer Pose) ---
    px(ctx, ox, oy, s, 12, 1, 12, 2, "#0f172a"); // Hair top outline
    px(ctx, ox, oy, s, 10, 3, 16, 9, "#111827"); // Hair silhouette
    px(ctx, ox, oy, s, 11, 3, 14, 7, "#1e293b"); // Hair fill
    px(ctx, ox, oy, s, 13, 3, 4, 2, "#3b82f6");  // Anime hair shine
    px(ctx, ox, oy, s, 19, 4, 3, 1.5, "#3b82f6");
    px(ctx, ox, oy, s, 9, 7, 2, 4, "#111827");   // Left hair tuft
    px(ctx, ox, oy, s, 25, 6, 2, 4, "#111827");  // Right hair tuft
    // Cheek/Ear & Neck
    px(ctx, ox, oy, s, 23, 8, 2.5, 3, "#fdba74"); // Right ear
    px(ctx, ox, oy, s, 14, 11, 8, 3, "#fed7aa");  // Neck
    px(ctx, ox, oy, s, 14, 11, 3, 2, "#f59e0b");  // Neck shadow

    // --- HCMUS White Polo Collar with Navy Stripe ---
    px(ctx, ox, oy, s, 12, 13, 12, 2.5, "#0f172a");
    px(ctx, ox, oy, s, 13, 13.3, 10, 2, "#ffffff");
    px(ctx, ox, oy, s, 13, 13.3, 10, 0.7, "#0f294a"); // Collar navy trim

    // --- Raglan Dark Navy Shoulders & Sleeves (Exact HCMUS White/Navy Shirt!) ---
    // Left Shoulder/Sleeve
    px(ctx, ox, oy, s, 5, 15, 8, 9, "#090d16");
    px(ctx, ox, oy, s, 6, 15.5, 7, 7.5, "#0f294a");
    px(ctx, ox, oy, s, 7, 16, 2, 4, "#1e3a8a"); // Sleeve highlight
    px(ctx, ox, oy, s, 5.5, 22, 7.5, 1.8, "#ffffff"); // White cuff stripe
    px(ctx, ox, oy, s, 5.5, 23.3, 7.5, 0.7, "#0f294a");
    // Right Shoulder/Sleeve (raised slightly forward like throwing a Pokéball / Radar!)
    px(ctx, ox, oy, s, 23, 14, 9, 8.5, "#090d16");
    px(ctx, ox, oy, s, 23.5, 14.5, 8, 7, "#0f294a");
    px(ctx, ox, oy, s, 25, 15.5, 2.5, 3.5, "#1e3a8a");
    px(ctx, ox, oy, s, 24.5, 21, 7, 1.8, "#ffffff"); // White cuff stripe

    // --- Crisp White Polo Torso ---
    px(ctx, ox, oy, s, 11, 15, 14, 14, "#0f172a");
    px(ctx, ox, oy, s, 12, 15.5, 12, 13, "#ffffff");
    px(ctx, ox, oy, s, 12, 15.5, 3, 13, "#e2e8f0"); // Left fold shading
    px(ctx, ox, oy, s, 21, 22, 3, 6.5, "#cbd5e1");

    // --- Student Backpack Straps + Mini Blue HCMUS Badge on Turned Shoulder ---
    px(ctx, ox, oy, s, 11.5, 15.5, 2, 12, "#334155"); // Left strap
    px(ctx, ox, oy, s, 22.5, 15.5, 2, 11, "#334155"); // Right strap
    // Compact backpack on back with HCMUS Sky-Blue patch
    px(ctx, ox, oy, s, 13.5, 17, 9, 10, "#0f172a");
    px(ctx, ox, oy, s, 14.2, 17.7, 7.6, 8.6, "#1e3a8a");
    px(ctx, ox, oy, s, 15, 18.5, 6, 3.5, "#0284c7"); // Sky blue pocket
    px(ctx, ox, oy, s, 17, 19.3, 2, 2, "#fde047");   // Gold sun emblem

    // --- Arms & Hands ---
    px(ctx, ox, oy, s, 6.5, 24, 4, 5, "#fed7aa");
    px(ctx, ox, oy, s, 6.5, 24, 1.2, 5, "#fdba74");
    px(ctx, ox, oy, s, 26, 22.5, 4.5, 4.5, "#fed7aa");
    // Glowing NewsHub Phone held in right hand!
    px(ctx, ox, oy, s, 28, 19.5, 4, 5.5, "#0f172a");
    px(ctx, ox, oy, s, 28.6, 20.2, 2.8, 4, "#38bdf8");
    px(ctx, ox, oy, s, 29.3, 21, 1.2, 2, "#fde047");

    // --- Dark Student Trousers ---
    px(ctx, ox, oy, s, 11.5, 28.5, 13, 5, "#0f172a");
    px(ctx, ox, oy, s, 12.2, 29, 5, 4, "#1e293b");
    px(ctx, ox, oy, s, 18.5, 29, 5, 4, "#334155");

    // Status overlays
    if (opts.confused) {
      for (let i = 0; i < 3; i++) {
        const ang = frame * 0.18 + (i * Math.PI * 2) / 3;
        const sx = ox + 18 * s + Math.cos(ang) * 10 * s;
        const sy = oy - 1.5 * s + Math.sin(ang) * 2.8 * s;
        px(ctx, sx, sy, s, 0, 0, 2.2, 2.2, i % 2 === 0 ? "#facc15" : "#fb7185");
      }
    }
    if (opts.stunned) {
      const sp = frame % 12 < 6 ? "#fde047" : "#f97316";
      px(ctx, ox, oy, s, 4, 5, 2.5, 1.2, sp);
      px(ctx, ox, oy, s, 5, 6.2, 2.5, 1.2, sp);
      px(ctx, ox, oy, s, 28, 7, 2.5, 1.2, sp);
      px(ctx, ox, oy, s, 27, 8.2, 2.5, 1.2, sp);
    }
    if (opts.cursed) {
      const cy = Math.sin(frame * 0.2) * 2;
      px(ctx, ox, oy, s, 3, 12 + cy, 2.2, 3.2, "#a855f7");
      px(ctx, ox, oy, s, 31, 14 - cy, 2.2, 3.2, "#7e22ce");
    }
  }

  // =========================================================================
  // 2. BOSS 1 — DRL-METAGOLEM (STEEL) & MEGA DRL-TITAN X (GBA High-Detail)
  // =========================================================================
  function drawSteelBoss(ctx, x, y, s, frame = 0, opts = {}) {
    const isMega = Boolean(opts.isMega);
    const hover = Math.sin(frame * (isMega ? 0.15 : 0.085)) * (isMega ? 2.8 : 1.6);
    const ox = x + (opts.shakeX || 0);
    const oy = y + hover * s + (opts.shakeY || 0);

    // Ground shadow
    ctx.fillStyle = isMega ? "rgba(236, 72, 153, 0.28)" : "rgba(15, 23, 42, 0.34)";
    ctx.beginPath();
    ctx.ellipse(ox + 20 * s, y + 34 * s, (isMega ? 18 : 15) * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (opts.blink && Math.floor(frame / 3) % 2 === 0) return;

    const C = isMega
      ? {
          out: "#090d16",
          metal: "#334155",
          light: "#f59e0b",
          mid: "#1e293b",
          dark: "#0f172a",
          eye: "#ec4899",
          core: "#38bdf8",
          accent: "#fde047",
        }
      : {
          out: "#0f172a",
          metal: "#94a3b8",
          light: "#f1f5f9",
          mid: "#64748b",
          dark: "#334155",
          eye: "#ef4444",
          core: "#f97316",
          accent: "#e2e8f0",
        };

    // Mega Aura Rings + 6 Orbiting "MỤC 6" Rule Crystals
    if (isMega) {
      ctx.save();
      const pulse = 0.38 + 0.22 * Math.sin(frame * 0.2);
      ctx.strokeStyle = `rgba(236, 72, 153, ${pulse + 0.3})`;
      ctx.lineWidth = Math.max(2, s * 0.85);
      ctx.beginPath();
      ctx.ellipse(ox + 20 * s, oy + 16 * s, 24 * s, 16 * s, Math.sin(frame * 0.05) * 0.18, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const ang = frame * 0.075 + (i * Math.PI * 2) / 6;
        const gx = ox + 20 * s + Math.cos(ang) * 23 * s;
        const gy = oy + 14 * s + Math.sin(ang) * 14 * s;
        px(ctx, gx - 1.4 * s, gy - 1.4 * s, s, 0, 0, 3, 3, i % 2 === 0 ? "#f59e0b" : "#ec4899");
        px(ctx, gx - 0.6 * s, gy - 0.6 * s, s, 0, 0, 1.3, 1.3, "#ffffff");
      }
      // Crown crest above head
      px(ctx, ox, oy, s, 16, -6, 8, 3.5, "#090d16");
      px(ctx, ox, oy, s, 17, -5.2, 6, 2.2, "#f59e0b");
      px(ctx, ox, oy, s, 18.5, -8, 3, 3, "#ec4899");
      px(ctx, ox, oy, s, 19.3, -7, 1.4, 1.5, "#38bdf8");
      ctx.restore();
    }

    // Orbiting Steel Regulation Gears on left & right
    [-3, 37].forEach((gxOff, idx) => {
      const gyOff = 11 + Math.sin(frame * 0.1 + idx * 3.1) * 2.5;
      px(ctx, ox, oy, s, gxOff, gyOff, 6, 6, C.out);
      px(ctx, ox, oy, s, gxOff + 1, gyOff + 1, 4, 4, C.light);
      px(ctx, ox, oy, s, gxOff + 2, gyOff + 2, 2, 2, C.eye);
      // Gear teeth
      const t = Math.floor(frame / 6) % 2;
      px(ctx, ox, oy, s, gxOff + 2 + t * 0.5, gyOff - 1.2, 2, 1.2, C.metal);
      px(ctx, ox, oy, s, gxOff + 2 - t * 0.5, gyOff + 6, 2, 1.2, C.metal);
    });

    // --- Massive Armored Torso & Shoulder Pauldrons ---
    // Heavy legs
    px(ctx, ox, oy, s, 11, 25, 6.5, 8, C.out);
    px(ctx, ox, oy, s, 12, 26, 4.5, 6, C.dark);
    px(ctx, ox, oy, s, 12.5, 26, 2, 5, C.metal);
    px(ctx, ox, oy, s, 22.5, 25, 6.5, 8, C.out);
    px(ctx, ox, oy, s, 23.5, 26, 4.5, 6, C.dark);
    px(ctx, ox, oy, s, 24, 26, 2, 5, C.metal);

    // Shoulder Pauldrons (Metagross/Aggron steel plates)
    px(ctx, ox, oy, s, 3, 9, 10, 10, C.out);
    px(ctx, ox, oy, s, 4, 10, 8, 8, C.metal);
    px(ctx, ox, oy, s, 4.5, 10.5, 7, 2.5, C.light);
    px(ctx, ox, oy, s, 27, 9, 10, 10, C.out);
    px(ctx, ox, oy, s, 28, 10, 8, 8, C.metal);
    px(ctx, ox, oy, s, 28.5, 10.5, 7, 2.5, C.light);

    // Heavy Steel Forearms / Claw Shields
    const armBob = Math.cos(frame * 0.1) * 1;
    px(ctx, ox, oy, s, 1.5, 17 + armBob, 7, 10, C.out);
    px(ctx, ox, oy, s, 2.5, 18 + armBob, 5, 8, C.mid);
    px(ctx, ox, oy, s, 3, 18.5 + armBob, 2, 6, C.light);
    px(ctx, ox, oy, s, 2, 27 + armBob, 2, 2.5, C.accent);
    px(ctx, ox, oy, s, 6, 27 + armBob, 2, 2.5, C.accent);

    px(ctx, ox, oy, s, 31.5, 17 - armBob, 7, 10, C.out);
    px(ctx, ox, oy, s, 32.5, 18 - armBob, 5, 8, C.mid);
    px(ctx, ox, oy, s, 33, 18.5 - armBob, 2, 6, C.light);
    px(ctx, ox, oy, s, 32, 27 - armBob, 2, 2.5, C.accent);
    px(ctx, ox, oy, s, 36, 27 - armBob, 2, 2.5, C.accent);

    // Main Hexagonal Steel Body
    px(ctx, ox, oy, s, 9, 5, 22, 22, C.out);
    px(ctx, ox, oy, s, 10, 6, 20, 20, C.metal);
    px(ctx, ox, oy, s, 11, 6.8, 18, 4, C.light);
    px(ctx, ox, oy, s, 10.5, 20, 19, 5.5, C.dark);

    // Helmet Crest & Steel Horns
    px(ctx, ox, oy, s, 14, 1, 12, 5, C.out);
    px(ctx, ox, oy, s, 15, 2, 10, 3.5, C.light);
    px(ctx, ox, oy, s, 10, 3, 4, 3, C.out);
    px(ctx, ox, oy, s, 26, 3, 4, 3, C.out);

    // Glowing Crimson Visor Scanner (Sweeping light!)
    px(ctx, ox, oy, s, 12.5, 9.5, 15, 4.5, C.out);
    px(ctx, ox, oy, s, 13.5, 10.5, 13, 2.5, C.eye);
    const scanX = 14 + ((frame * 0.45) % 9);
    px(ctx, ox, oy, s, scanX, 10.5, 3, 2.5, "#ffffff");

    // Chest Core Padlock / "ĐRL" Seal
    px(ctx, ox, oy, s, 14, 16, 12, 8.5, C.out);
    px(ctx, ox, oy, s, 15, 17, 10, 6.5, C.dark);
    px(ctx, ox, oy, s, 16.5, 18, 7, 4.5, C.core);
    px(ctx, ox, oy, s, 18.5, 19, 3, 2.5, "#ffffff");

    // Charging INFORMATION INCURSION dimensional cracks
    if (opts.chargingIncursion) {
      const r = (frame % 18) * 1.5 * s;
      ctx.strokeStyle = frame % 6 < 3 ? "#38bdf8" : "#ec4899";
      ctx.lineWidth = Math.max(2, s);
      ctx.beginPath();
      ctx.arc(ox + 20 * s, oy + 17 * s, Math.max(5, 29 * s - r), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // =========================================================================
  // 3. BOSS 2 — GPA-PHANTOM REAPER (GHOST / DARK — GBA High-Detail)
  // =========================================================================
  function drawGhostBoss(ctx, x, y, s, frame = 0, opts = {}) {
    const floatY = Math.sin(frame * 0.11) * 3.4;
    const ox = x + (opts.shakeX || 0);
    const oy = y + floatY * s + (opts.shakeY || 0);

    // Spectral dark vortex shadow
    ctx.fillStyle = "rgba(88, 28, 135, 0.38)";
    ctx.beginPath();
    ctx.ellipse(ox + 19 * s, y + 33 * s, 16 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (opts.blink && Math.floor(frame / 3) % 2 === 0) return;

    // Orbiting Ghost Flames & Cursed "0.0" Exam Pages
    const count = opts.enraged ? 6 : 3;
    for (let i = 0; i < count; i++) {
      const ang = frame * 0.08 + (i * Math.PI * 2) / count;
      const wx = ox + 19 * s + Math.cos(ang) * 23 * s;
      const wy = oy + 14 * s + Math.sin(ang) * 12 * s;
      px(ctx, wx, wy, s, 0, 0, 2.6, 3.2, i % 2 === 0 ? "#22d3ee" : "#c084fc");
      px(ctx, wx, wy - 0.8 * s, s, 0.5, 0, 1.4, 1.4, "#ffffff");
    }

    // Spectral Integral Scythe (Right side)
    const scBob = Math.cos(frame * 0.11) * 1.6;
    const sx = ox + 32 * s;
    const sy = oy + (2 + scBob) * s;
    px(ctx, sx, sy, s, 1, 2, 2.2, 24, "#090414");
    px(ctx, sx, sy, s, 1.4, 2, 1.2, 24, "#a855f7");
    // Glowing cyan-violet blade
    px(ctx, sx, sy, s, -7, 0.5, 10, 2.6, "#090414");
    px(ctx, sx, sy, s, -6, 1.2, 8.5, 1.8, "#22d3ee");
    px(ctx, sx, sy, s, -10, 3, 6, 2.5, "#38bdf8");
    px(ctx, sx, sy, s, -12, 5.5, 4, 2.5, "#e879f9");

    // --- Tattered Spectral Hood & Cloak ---
    px(ctx, ox, oy, s, 12, 1, 14, 4, "#090414");
    px(ctx, ox, oy, s, 9, 4, 20, 12, "#090414");
    px(ctx, ox, oy, s, 10, 5, 18, 10, "#3b0764");
    px(ctx, ox, oy, s, 12, 3, 14, 3, "#581c87"); // Hood ridge highlight

    // Deep Void Face Inside Hood
    px(ctx, ox, oy, s, 12, 7, 14, 8, "#020617");
    // Piercing Slanted Ghost Eyes
    px(ctx, ox, oy, s, 13.5, 9, 3.8, 2.2, "#fde047");
    px(ctx, ox, oy, s, 20.7, 9, 3.8, 2.2, "#fde047");
    px(ctx, ox, oy, s, 15, 9.5, 1.4, 1.4, "#22d3ee");
    px(ctx, ox, oy, s, 22, 9.5, 1.4, 1.4, "#22d3ee");
    // Sinister Gengar-like Grin
    px(ctx, ox, oy, s, 14, 12.6, 10, 1.8, "#f8fafc");
    px(ctx, ox, oy, s, 16, 12.6, 1, 1.8, "#020617");
    px(ctx, ox, oy, s, 19, 12.6, 1, 1.8, "#020617");
    px(ctx, ox, oy, s, 22, 12.6, 1, 1.8, "#020617");

    // Spectral Body & Flowing Cloak Arms
    px(ctx, ox, oy, s, 6, 14, 26, 13, "#090414");
    px(ctx, ox, oy, s, 7, 15, 24, 11, "#2e1065");
    px(ctx, ox, oy, s, 9, 16, 20, 8, "#4c1d95");
    // Left ghostly claw holding burning exam sheet
    px(ctx, ox, oy, s, 2, 16, 6, 5, "#090414");
    px(ctx, ox, oy, s, 3, 17, 4, 3, "#a855f7");
    px(ctx, ox, oy, s, 0.5, 13, 4.5, 5.5, "#f8fafc"); // Cursed exam sheet
    px(ctx, ox, oy, s, 1.5, 14.5, 2.5, 1, "#ef4444"); // Red F mark
    px(ctx, ox, oy, s, 1.5, 16.3, 2, 1, "#ef4444");

    // Glowing Crimson "F" Seal on Chest
    px(ctx, ox, oy, s, 15, 17, 8, 7, "#090414");
    px(ctx, ox, oy, s, 16, 18, 6, 5, "#7e22ce");
    px(ctx, ox, oy, s, 17.5, 18.8, 3.2, 0.9, "#ef4444");
    px(ctx, ox, oy, s, 17.5, 18.8, 1.0, 3.6, "#ef4444");
    px(ctx, ox, oy, s, 17.5, 20.5, 2.4, 0.9, "#ef4444");

    // Animated Wispy Cloak Tails
    const w = Math.sin(frame * 0.2) * 1.3;
    px(ctx, ox, oy, s, 8 + w, 26, 4, 4, "#3b0764");
    px(ctx, ox, oy, s, 16 - w, 27, 5, 4.5, "#581c87");
    px(ctx, ox, oy, s, 25 + w, 26, 4, 4, "#3b0764");
  }

  // =========================================================================
  // 4. OVERWORLD FIGURES — PLAYER (White/Navy), NAVY POLO, MAROON POLO, PROFESSOR
  //    Smooth 24x28 GBA-style Chibi Overworld Sprites!
  // =========================================================================
  function drawOverworldCharacter(ctx, x, y, tileSize, role = "player", dir = "down", walkPhase = 0) {
    const s = tileSize / 16;
    const step = Math.sin(walkPhase) * 1.4;
    const bounce = Math.abs(Math.sin(walkPhase)) * 0.9;
    const oy = y - 4 * s - bounce * s; // Slightly taller than 1 tile like GBA Pokémon!

    // Soft ground shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.30)";
    ctx.beginPath();
    ctx.ellipse(x + 8 * s, y + 14.5 * s, 5.5 * s, 2 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outfit palettes matching user's 3 uploaded HCMUS uniforms + Professor!
    const OUTFITS = {
      player: { body: "#ffffff", sleeve: "#0f294a", collar: "#ffffff", trim: "#0f294a", badge: "#0284c7", pants: "#1e293b", hair: "#111827" },
      navy: { body: "#0f1d3a", sleeve: "#0f1d3a", collar: "#0f1d3a", trim: "#ffffff", badge: "#f8fafc", pants: "#334155", hair: "#1e1b4b" },
      maroon: { body: "#6b0f26", sleeve: "#6b0f26", collar: "#ffffff", trim: "#ffffff", badge: "#f8fafc", pants: "#1e293b", hair: "#291a12" },
      prof: { body: "#e0f2fe", sleeve: "#bae6fd", collar: "#ffffff", trim: "#0369a1", badge: "#1e293b", pants: "#0f172a", hair: "#475569" },
      guard: { body: "#2563eb", sleeve: "#1d4ed8", collar: "#1e3a8a", trim: "#fde047", badge: "#fde047", pants: "#1e293b", hair: "#1e3a8a" },
    };
    const o = OUTFITS[role] || OUTFITS.player;

    // Legs & Shoes (smoothly alternating with walkPhase)
    px(ctx, x, oy, s, 5, 14.5, 2.6, 3.2 + Math.max(0, step * 0.6), "#0f172a");
    px(ctx, x, oy, s, 5.3, 14.5, 2, 2.2, o.pants);
    px(ctx, x, oy, s, 8.4, 14.5, 2.6, 3.2 + Math.max(0, -step * 0.6), "#0f172a");
    px(ctx, x, oy, s, 8.7, 14.5, 2, 2.2, o.pants);

    // Torso & Uniform
    px(ctx, x, oy, s, 3.5, 9, 9, 6, "#0f172a"); // Outline
    px(ctx, x, oy, s, 4, 9.5, 8, 5, o.sleeve);  // Sleeves/shoulders
    px(ctx, x, oy, s, 5.2, 9.5, 5.6, 5, o.body); // Shirt body
    // Collar + Cuff trim
    px(ctx, x, oy, s, 5.8, 9.2, 4.4, 1.2, o.collar);
    px(ctx, x, oy, s, 4, 13, 1.5, 0.8, o.trim);
    px(ctx, x, oy, s, 10.5, 13, 1.5, 0.8, o.trim);

    if (dir === "up") {
      // Back details: Navy polo has white back text lines (exact photo 4!), player has backpack
      if (role === "navy") {
        px(ctx, x, oy, s, 5.5, 11, 5, 0.7, "#e2e8f0");
        px(ctx, x, oy, s, 6, 12.2, 4, 0.6, "#cbd5e1");
      } else if (role === "player") {
        px(ctx, x, oy, s, 5.4, 10.2, 5.2, 4.2, "#1e3a8a");
        px(ctx, x, oy, s, 6.4, 11, 3.2, 1.6, "#0284c7");
      }
    } else {
      // Front details: Placket + HCMUS circular badge on left chest!
      if (role === "player") {
        px(ctx, x, oy, s, 7.5, 9.8, 1, 2.2, "#0f294a"); // Navy button placket
      } else if (role === "prof") {
        px(ctx, x, oy, s, 7.6, 10, 0.9, 3.6, "#dc2626"); // Professor tie!
      }
      px(ctx, x, oy, s, 9, 10.8, 1.4, 1.4, o.badge); // Circular HCMUS logo
    }

    // Head & Hair
    px(ctx, x, oy, s, 4, 2, 8, 7.5, "#0f172a");
    if (dir === "up") {
      px(ctx, x, oy, s, 4.6, 2.6, 6.8, 6.2, o.hair);
      px(ctx, x, oy, s, 5.8, 3.2, 2.5, 1, "#334155");
    } else {
      px(ctx, x, oy, s, 4.6, 5, 6.8, 4, "#fed7aa"); // Face
      px(ctx, x, oy, s, 4.6, 2.5, 6.8, 3.2, o.hair); // Hair bangs
      if (role === "guard") {
        px(ctx, x, oy, s, 4, 1.6, 8, 2.4, "#1d4ed8"); // Guard cap
        px(ctx, x, oy, s, 7.2, 2.2, 1.6, 1, "#fde047");
      }
      // Eyes
      const ex = dir === "left" ? -0.7 : dir === "right" ? 0.7 : 0;
      px(ctx, x, oy, s, 5.8 + ex, 6.4, 1.1, 1.5, "#0f172a");
      px(ctx, x, oy, s, 9.1 + ex, 6.4, 1.1, 1.5, "#0f172a");
      if (role === "prof") {
        // Professor glasses!
        px(ctx, x, oy, s, 5.3 + ex, 6.1, 2.2, 2, "rgba(56,189,248,0.45)");
        px(ctx, x, oy, s, 8.6 + ex, 6.1, 2.2, 2, "rgba(56,189,248,0.45)");
        px(ctx, x, oy, s, 7.5 + ex, 6.8, 1.1, 0.5, "#0f172a");
      }
    }
  }

  // =========================================================================
  // 5. CAMPUS 2 ARCHITECTURE HELPERS (Based on User's 2 Real HCMUS Photos!)
  // =========================================================================
  function drawTreeCanopy(ctx, x, y, tileSize, variant = 0) {
    const s = tileSize / 16;
    ctx.fillStyle = "rgba(15, 23, 42, 0.22)";
    ctx.beginPath();
    ctx.ellipse(x + 8 * s, y + 14.5 * s, 7 * s, 2.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, x, y, s, 6.5, 11, 3, 4, "#5c3a21"); // Trunk
    const cols =
      variant === 0
        ? ["#14532d", "#15803d", "#22c55e", "#86efac"]
        : ["#064e3b", "#047857", "#10b981", "#6ee7b7"];
    px(ctx, x, y, s, 2, 5, 12, 7.5, cols[0]);
    px(ctx, x, y, s, 3, 2.5, 10, 8, cols[1]);
    px(ctx, x, y, s, 4, 2, 8, 5, cols[2]);
    px(ctx, x, y, s, 5, 3, 3, 2, cols[3]);
    px(ctx, x, y, s, 9.5, 4.5, 2, 1.5, cols[3]);
  }

  // Iconic Nhà Điều Hành Facade (Matching Photo 1: 6 cylindrical columns + golden HCMUS sign!)
  function drawNhaDieuHanh(ctx, ox, oy, w, h, frame = 0) {
    // Tall 11-floor modern white tower behind portico (from Aerial Photo 2!)
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(ox - 2, oy - 2, w + 4, h + 4);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(ox, oy, w, h);

    // Upper facade stories with neat grid windows
    for (let row = 0; row < 3; row++) {
      const wy = oy + 8 + row * 19;
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(ox + 4, wy - 2, w - 8, 16);
      for (let col = 0; col < 7; col++) {
        const wx = ox + 10 + col * ((w - 20) / 7);
        ctx.fillStyle = "#334155";
        ctx.fillRect(wx, wy, 20, 11);
        ctx.fillStyle = "#7dd3fc";
        ctx.fillRect(wx + 2, wy + 2, 7, 7);
        ctx.fillRect(wx + 11, wy + 2, 7, 7);
      }
    }

    // Iconic Cantilevered Concrete Awning (Mái đón lớn Nhà Điều Hành!)
    const awnY = oy + 64;
    ctx.fillStyle = "#475569";
    ctx.fillRect(ox - 6, awnY, w + 12, 22);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(ox - 4, awnY + 2, w + 8, 12);
    // Golden 3D letters on top of awning: TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN
    ctx.fillStyle = "#78350f";
    ctx.font = "bold 9px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN", ox + w / 2 + 1, awnY + 11);
    ctx.fillStyle = "#fde047";
    ctx.fillText("TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN", ox + w / 2, awnY + 10);

    // Ground Floor Atrium + 6 Iconic Cylindrical Columns (from Photo 1!)
    const gY = awnY + 22;
    const gH = oy + h - gY;
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(ox + 6, gY, w - 12, gH);

    // Secondary golden text: UNIVERSITY OF SCIENCE
    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 8px 'Be Vietnam Pro', sans-serif";
    ctx.fillText("UNIVERSITY OF SCIENCE", ox + w / 2, gY + 11);

    // 6 Columns
    for (let i = 0; i < 6; i++) {
      const cx = ox + 12 + i * ((w - 30) / 5);
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx, gY, 7, gH);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(cx + 1, gY, 3, gH);
    }

    // Center Main Entrance Glass Doors (glows subtly when Boss 1 is waiting!)
    const doorW = 46;
    const doorX = ox + (w - doorW) / 2;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(doorX - 3, gY + 14, doorW + 6, gH - 14);
    const glow = 0.25 + 0.15 * Math.sin(frame * 0.12);
    ctx.fillStyle = `rgba(56, 189, 248, ${0.45 + glow})`;
    ctx.fillRect(doorX, gY + 17, doorW, gH - 17);
    // Red vertical Tet/HCMUS banners flanking the glass entrance (like Photo 1!)
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(doorX - 7, gY + 14, 4, gH - 14);
    ctx.fillRect(doorX + doorW + 3, gY + 14, 4, gH - 14);
    ctx.textAlign = "left";
  }

  // Academic Building Block (Tòa B/C/D, Tòa E red roof, Tòa F white/slate roof)
  function drawCampusBlock(ctx, ox, oy, w, h, label, roofColor = "#991b1b", wallColor = "#f1f5f9", highlight = false, frame = 0) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(ox - 2, oy - 2, w + 4, h + 4);
    // Roof
    ctx.fillStyle = roofColor;
    ctx.fillRect(ox, oy, w, Math.floor(h * 0.38));
    // Roof skylights / AC boxes (like Aerial Photo 2!)
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    for (let x = ox + 12; x < ox + w - 20; x += 38) {
      ctx.fillRect(x, oy + 6, 16, 10);
    }
    // Facade walls
    const wallY = oy + Math.floor(h * 0.38);
    const wallH = h - Math.floor(h * 0.38);
    ctx.fillStyle = wallColor;
    ctx.fillRect(ox, wallY, w, wallH);
    // Windows rows
    const cols = Math.max(3, Math.floor((w - 16) / 24));
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = ox + 10 + c * ((w - 20) / cols);
        const wy = wallY + 7 + r * 17;
        if (wy + 10 > oy + h - 14) continue;
        ctx.fillStyle = "#334155";
        ctx.fillRect(wx, wy, 14, 10);
        ctx.fillStyle = "#93c5fd";
        ctx.fillRect(wx + 2, wy + 2, 10, 6);
      }
    }
    // Entrance Door
    const dx = ox + w / 2 - 14;
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(dx, oy + h - 18, 28, 18);
    ctx.fillStyle = highlight ? `rgba(250, 204, 21, ${0.55 + 0.35 * Math.sin(frame * 0.2)})` : "#38bdf8";
    ctx.fillRect(dx + 3, oy + h - 15, 22, 15);

    // Clear Vietnamese Signboard
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(ox + w / 2 - 44, oy + 5, 88, 16);
    ctx.fillStyle = highlight ? "#fde047" : "#ffffff";
    ctx.font = "bold 10px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, ox + w / 2, oy + 16);
    ctx.textAlign = "left";
  }

  // Iconic Oval Fountain Park (Quảng trường Hồ tròn Cơ sở 2 — directly from Aerial Photo 2!)
  function drawOvalFountainPark(ctx, cx, cy, rx, ry, frame = 0) {
    // Lush lawn rectangle border
    ctx.fillStyle = "#16a34a";
    ctx.fillRect(cx - rx - 18, cy - ry - 14, (rx + 18) * 2, (ry + 14) * 2);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(cx - rx - 14, cy - ry - 10, (rx + 14) * 2, (ry + 10) * 2);

    // Radial white concrete walkways converging on fountain (just like Photo 2!)
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(cx - rx - 18, cy - 8, (rx + 18) * 2, 16);
    ctx.fillRect(cx - 8, cy - ry - 14, 16, (ry + 14) * 2);

    // Outer white stone ring
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Shimmering blue fountain water
    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 7, ry - 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner cross bridges & central pedestal (exact radial design in Aerial Photo 2!)
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(cx - rx + 7, cy - 3, (rx - 7) * 2, 6);
    ctx.fillRect(cx - 3, cy - ry + 6, 6, (ry - 6) * 2);

    // Center animated fountain spray
    const sp = Math.sin(frame * 0.25) * 2.5;
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(cx, cy, 6 + sp * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 2, cy - 7 - Math.abs(sp), 4, 7);
    ctx.fillRect(cx - 6, cy - 4, 3, 2);
    ctx.fillRect(cx + 3, cy - 4, 3, 2);
  }

  return {
    drawStudentBack,
    drawSteelBoss,
    drawGhostBoss,
    drawOverworldCharacter,
    drawTreeCanopy,
    drawNhaDieuHanh,
    drawCampusBlock,
    drawOvalFountainPark,
  };
})();
