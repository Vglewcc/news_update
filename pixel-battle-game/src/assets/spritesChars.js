/* ==========================================================================
   HCMUS RPG — 4-Direction Animated Characters, Portraits & Emotion Bubbles
   - Player: HCMUS White Polo + Navy Raglan Shoulders (Idle breathe, 4-frame Walk, Sprint)
   - NPCs: Professor, Assistant, Guard, Nurse, Gym Leader, Navy Polo SV, Maroon Polo SV, Rival
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.SpritesChars = (() => {
  function px(ctx, ox, oy, s, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(ox + x * s), Math.round(oy + y * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
  }

  const OUTFITS = {
    player: { body: "#ffffff", sleeve: "#0f294a", collar: "#ffffff", trim: "#0f294a", badge: "#0284c7", pants: "#1e293b", hair: "#111827", skin: "#fed7aa", name: "Sinh viên HCMUS" },
    navy:   { body: "#0f1d3a", sleeve: "#0f1d3a", collar: "#0f1d3a", trim: "#ffffff", badge: "#f8fafc", pants: "#334155", hair: "#1e1b4b", skin: "#fed7aa", name: "SV Khoa Toán-Tin / Vật liệu" },
    maroon: { body: "#6b0f26", sleeve: "#6b0f26", collar: "#ffffff", trim: "#ffffff", badge: "#f8fafc", pants: "#1e293b", hair: "#3b1d14", skin: "#ffedd5", name: "SV Khoa Hóa / Sinh" },
    prof:   { body: "#f8fafc", sleeve: "#f1f5f9", collar: "#ffffff", trim: "#0284c7", badge: "#dc2626", pants: "#334155", hair: "#94a3b8", skin: "#fed7aa", glasses: true, labcoat: true, name: "Giáo sư KHTN" },
    assist: { body: "#e0f2fe", sleeve: "#bae6fd", collar: "#ffffff", trim: "#0369a1", badge: "#0284c7", pants: "#1e293b", hair: "#1e293b", skin: "#ffedd5", glasses: true, name: "Trợ lý Giáo sư" },
    guard:  { body: "#2563eb", sleeve: "#1d4ed8", collar: "#1e3a8a", trim: "#fde047", badge: "#fde047", pants: "#1e293b", hair: "#1e3a8a", skin: "#fdba74", cap: "#1d4ed8", name: "Bác Bảo vệ" },
    nurse:  { body: "#fdf2f8", sleeve: "#fbcfe8", collar: "#ffffff", trim: "#ec4899", badge: "#ef4444", pants: "#f8fafc", hair: "#db2777", skin: "#ffedd5", cap: "#ffffff", name: "Cô Y tá Campus" },
    shop:   { body: "#fef3c7", sleeve: "#f59e0b", collar: "#ffffff", trim: "#b45309", badge: "#78350f", pants: "#334155", hair: "#451a03", skin: "#fed7aa", name: "Nhân viên Căn-tin" },
    rival:  { body: "#1e293b", sleeve: "#dc2626", collar: "#111827", trim: "#fde047", badge: "#f59e0b", pants: "#0f172a", hair: "#450a0a", skin: "#fed7aa", name: "Đối thủ" },
    gym:    { body: "#b45309", sleeve: "#78350f", collar: "#fde047", trim: "#fde047", badge: "#fef08a", pants: "#1c1917", hair: "#0f172a", skin: "#fdba74", headband: "#ef4444", name: "Thủ lĩnh Gym" },
  };

  // Draw crisp 4-direction animated character (24x32 feel on 32px tiles)
  function drawCharacter(ctx, x, y, tileSize, role = "player", dir = "down", animTime = 0, moving = false, sprinting = false) {
    const s = tileSize / 16;
    const o = OUTFITS[role] || OUTFITS.player;

    // 4-frame stride cycle when moving, gentle idle breathing when standing
    const phase = moving ? Math.floor(animTime * (sprinting ? 11 : 7.5)) % 4 : 0;
    const legL = phase === 1 ? -1.1 : phase === 3 ? 0.9 : 0;
    const legR = phase === 3 ? -1.1 : phase === 1 ? 0.9 : 0;
    const bob = moving ? (phase % 2 === 1 ? -1.0 : 0) : Math.sin(animTime * 2.8) * 0.35;
    const oy = y - 5 * s + bob * s;

    // Soft elliptical ground shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.30)";
    ctx.beginPath();
    ctx.ellipse(x + 8 * s, y + 14.4 * s, 5.6 * s, 2.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs & Shoes
    if (dir === "left" || dir === "right") {
      const f = dir === "right" ? 1 : -1;
      px(ctx, x, oy, s, 6.2 + legL * f, 15, 3.2, 3.5, "#0f172a");
      px(ctx, x, oy, s, 6.6 + legL * f, 15, 2.4, 2.2, o.pants);
      px(ctx, x, oy, s, 6.4 + legR * f, 15.2, 3.2, 3.5, "#0f172a");
      px(ctx, x, oy, s, 6.8 + legR * f, 15.2, 2.4, 2.2, o.pants);
    } else {
      px(ctx, x, oy, s, 4.8, 15 + legL * 0.4, 2.8, 3.6, "#0f172a");
      px(ctx, x, oy, s, 5.2, 15 + legL * 0.4, 2.0, 2.3, o.pants);
      px(ctx, x, oy, s, 8.4, 15 + legR * 0.4, 2.8, 3.6, "#0f172a");
      px(ctx, x, oy, s, 8.8, 15 + legR * 0.4, 2.0, 2.3, o.pants);
    }

    // Torso / Uniform / Labcoat
    const torsoH = o.labcoat ? 7.2 : 6.2;
    px(ctx, x, oy, s, 3.3, 9.2, 9.4, torsoH, "#0f172a");
    px(ctx, x, oy, s, 3.9, 9.7, 8.2, torsoH - 1.0, o.sleeve);
    px(ctx, x, oy, s, 5.0, 9.7, 6.0, torsoH - 1.0, o.body);
    // Collar & sleeve cuffs
    px(ctx, x, oy, s, 5.6, 9.4, 4.8, 1.1, o.collar);
    px(ctx, x, oy, s, 3.9, 13.4, 1.4, 0.8, o.trim);
    px(ctx, x, oy, s, 10.7, 13.4, 1.4, 0.8, o.trim);
    // Hands swinging slightly
    px(ctx, x, oy, s, 3.9, 14.1 + legR * 0.35, 1.3, 1.2, o.skin);
    px(ctx, x, oy, s, 10.8, 14.1 + legL * 0.35, 1.3, 1.2, o.skin);

    if (dir === "up") {
      if (role === "player") {
        // HCMUS Student Backpack on back
        px(ctx, x, oy, s, 5.0, 10.2, 6.0, 4.8, "#0f172a");
        px(ctx, x, oy, s, 5.5, 10.7, 5.0, 3.8, "#1e3a8a");
        px(ctx, x, oy, s, 6.2, 11.4, 3.6, 1.6, "#0284c7");
        px(ctx, x, oy, s, 7.5, 11.7, 1.0, 1.0, "#fde047");
      } else if (role === "navy") {
        // Exact white back print from HCMUS Navy Polo photo
        px(ctx, x, oy, s, 5.4, 11.2, 5.2, 0.7, "#e2e8f0");
        px(ctx, x, oy, s, 6.0, 12.4, 4.0, 0.6, "#cbd5e1");
      }
    } else if (dir === "down") {
      if (role === "player") px(ctx, x, oy, s, 7.5, 9.9, 1.0, 2.2, "#0f294a");
      if (o.labcoat) px(ctx, x, oy, s, 7.5, 10.2, 1.0, 4.2, "#0284c7"); // Professor shirt/tie under labcoat
      px(ctx, x, oy, s, 9.0, 11.0, 1.4, 1.4, o.badge); // Circular HCMUS logo / badge
    }

    // Head & Hair (Detailed 2-tone shading)
    px(ctx, x, oy, s, 3.7, 1.8, 8.6, 7.8, "#0f172a");
    if (dir === "up") {
      px(ctx, x, oy, s, 4.3, 2.4, 7.4, 6.6, o.hair);
      px(ctx, x, oy, s, 5.5, 3.0, 3.2, 1.2, "rgba(255,255,255,0.18)");
    } else {
      px(ctx, x, oy, s, 4.3, 4.8, 7.4, 4.2, o.skin);
      px(ctx, x, oy, s, 4.3, 2.4, 7.4, 3.1, o.hair);
      // Hair highlight
      px(ctx, x, oy, s, 5.5, 2.8, 2.6, 0.9, "rgba(255,255,255,0.22)");
      // Side hair framing
      if (dir === "down") {
        px(ctx, x, oy, s, 4.3, 4.6, 1.0, 2.2, o.hair);
        px(ctx, x, oy, s, 10.7, 4.6, 1.0, 2.2, o.hair);
      }
      // Eyes
      const ex = dir === "left" ? -1.0 : dir === "right" ? 1.0 : 0;
      if (dir === "left") {
        px(ctx, x, oy, s, 5.4, 6.2, 1.2, 1.6, "#0f172a");
        px(ctx, x, oy, s, 5.4, 6.2, 0.5, 0.6, "#ffffff");
      } else if (dir === "right") {
        px(ctx, x, oy, s, 9.4, 6.2, 1.2, 1.6, "#0f172a");
        px(ctx, x, oy, s, 9.9, 6.2, 0.5, 0.6, "#ffffff");
      } else {
        px(ctx, x, oy, s, 5.7 + ex, 6.2, 1.2, 1.6, "#0f172a");
        px(ctx, x, oy, s, 9.1 + ex, 6.2, 1.2, 1.6, "#0f172a");
        px(ctx, x, oy, s, 5.8, 6.2, 0.5, 0.6, "#ffffff");
        px(ctx, x, oy, s, 9.2, 6.2, 0.5, 0.6, "#ffffff");
      }
      if (o.glasses && dir === "down") {
        px(ctx, x, oy, s, 5.1, 5.9, 2.4, 2.1, "rgba(56, 189, 248, 0.35)");
        px(ctx, x, oy, s, 8.5, 5.9, 2.4, 2.1, "rgba(56, 189, 248, 0.35)");
        px(ctx, x, oy, s, 7.5, 6.6, 1.0, 0.5, "#334155");
      }
    }

    if (o.cap) {
      px(ctx, x, oy, s, 3.6, 1.2, 8.8, 2.3, o.cap);
      px(ctx, x, oy, s, 7.2, 1.7, 1.6, 1.1, role === "nurse" ? "#ef4444" : "#fde047");
    }
    if (o.headband) {
      px(ctx, x, oy, s, 4.1, 4.1, 7.8, 1.1, o.headband);
    }
  }

  // Draw RPG Dialogue Portrait onto a 64x64 portrait canvas!
  function drawPortrait(ctx, role = "prof") {
    ctx.clearRect(0, 0, 64, 64);
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    if (role === "boss_drl" || role === "boss_gpa") {
      g.addColorStop(0, role === "boss_drl" ? "#7f1d1d" : "#3b0764");
      g.addColorStop(1, "#090d16");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      if (window.HCMUSGame.SpritesMonsters) {
        window.HCMUSGame.SpritesMonsters.drawMonster(ctx, role === "boss_drl" ? "drl_metagolem" : "gpa_phantom", 32, 34, 1.75, 0.5);
      }
      return;
    }
    g.addColorStop(0, "#1e3a8a");
    g.addColorStop(1, "#0f172a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    drawCharacter(ctx, 8, 22, 48, role, "down", 0, false, false);
  }

  // Floating RPG Emotion / Quest Icon Bubble (!, ?, ..., ♥)
  function drawBubble(ctx, x, y, type = "!", animTime = 0) {
    const bob = Math.sin(animTime * 6) * 2.5;
    const bx = Math.round(x - 10);
    const by = Math.round(y - 34 + bob);
    const colors = {
      "!": { bg: "#fef08a", border: "#b45309", fg: "#dc2626" },
      "?": { bg: "#e0f2fe", border: "#0369a1", fg: "#0284c7" },
      "...": { bg: "#f8fafc", border: "#475569", fg: "#334155" },
      "♥": { bg: "#fce7f3", border: "#be185d", fg: "#ec4899" },
    };
    const c = colors[type] || colors["!"];
    ctx.fillStyle = c.bg;
    ctx.fillRect(bx, by, 20, 18);
    ctx.strokeStyle = c.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, 20, 18);
    // Speech pointer tail
    ctx.fillStyle = c.bg;
    ctx.fillRect(bx + 8, by + 18, 4, 3);
    ctx.fillStyle = c.fg;
    ctx.font = "800 12px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(type, bx + 10, by + 13);
    ctx.textAlign = "left";
  }

  // Large Battle Back-Sprite of the HCMUS Student (White Polo + Dark Navy Raglan Shoulders + Blue Crest!)
  // Used when the Student DIRECTLY fights Boss 1 (DRL-METAGOLEM) & Boss 2 (GPA-PHANTOM REAPER)!
  function drawStudentBattleBack(ctx, cx, cy, scale = 3.4, time = 0, opts = {}) {
    const s = scale;
    const bob = Math.sin(time * 4.5) * 1.1;
    const ox = cx - 16 * s + (opts.shakeX || 0);
    const oy = cy - 16 * s + bob * s + (opts.shakeY || 0);

    // Drop shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.32)";
    ctx.beginPath();
    ctx.ellipse(cx + (opts.shakeX || 0), cy + 13 * s, 11 * s, 3.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (opts.hitFlash) {
      ctx.save();
      ctx.filter = "brightness(3.5)";
    }

    const r = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(ox + x * s), Math.round(oy + y * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
    };

    // Dark navy jeans / pants lower stance
    r(10, 23, 5, 5, "#0f172a"); r(17, 23, 5, 5, "#0f172a");
    r(11, 24, 3.5, 4, "#1e293b"); r(17.5, 24, 3.5, 4, "#1e293b");

    // Torso — Official HCMUS White Raglan Polo Shirt!
    r(7, 11, 18, 13, "#0f172a");
    r(8, 12, 16, 11, "#f8fafc");  // Pure crisp white body
    r(8, 20, 16, 3, "#e2e8f0");   // Soft shadow fold

    // Iconic Dark Navy Raglan Shoulders & Sleeves (exact match to user's uploaded HCMUS shirt!)
    r(5, 11.5, 5.5, 8.5, "#0f172a"); r(6, 12.2, 4, 6.8, "#0f2557");
    r(21.5, 11.5, 5.5, 8.5, "#0f172a"); r(22, 12.2, 4, 6.8, "#0f2557");
    // White sleeve cuff trim
    r(6, 18.2, 4, 1, "#f8fafc");
    r(22, 18.2, 4, 1, "#f8fafc");
    // White collar with navy stripe
    r(11, 10.4, 10, 2.2, "#ffffff");
    r(11.5, 11.8, 9, 0.7, "#1e3a8a");

    // Stylish student backpack strap / subtle back HCMUS stripe
    r(10, 13.5, 1.5, 9, "#334155");
    r(20.5, 13.5, 1.5, 9, "#334155");
    r(12.5, 14.5, 7, 1.2, "#1d4ed8"); // Back emblem line
    r(13.5, 16.5, 5, 0.9, "#60a5fa");

    // Right arm raised holding glowing Student ID / Laptop Code Tablet!
    r(25, 10, 4.5, 5.5, "#0f172a");
    r(25.6, 10.6, 3.3, 4.2, "#38bdf8");
    r(26.2, 11.3, 2.1, 1, "#fef08a");

    // Head & Hair (3/4 back-side confident profile!)
    r(9.5, 2.5, 13, 9.2, "#0f172a");
    r(10.3, 3.2, 11.4, 7.8, "#1e293b"); // Crisp dark hair
    r(11.2, 4.2, 4.5, 1.8, "#334155");  // Hair highlight
    // Side ear & neck skin
    r(12, 10, 8, 1.6, "#f5cba7");
    r(21, 6.5, 1.8, 2.6, "#f5cba7");

    if (opts.hitFlash) ctx.restore();
  }

  return { drawCharacter, drawPortrait, drawBubble, drawStudentBattleBack, OUTFITS };
})();
