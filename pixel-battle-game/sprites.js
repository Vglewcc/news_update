/* ==========================================================================
   HCMUS Pixel Battle — Hand-crafted Retro GBC/GBA Pixel Art Renderer
   Zero external image assets: crisp integer-pixel sprites drawn on Canvas
   ========================================================================== */

const PixelSprites = (() => {
  function px(ctx, ox, oy, s, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(ox + x * s), Math.round(oy + y * s), Math.round(w * s), Math.round(h * s));
  }

  function drawMatrix(ctx, ox, oy, s, rows, palette) {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        const col = palette[ch];
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(Math.round(ox + x * s), Math.round(oy + y * s), Math.ceil(s), Math.ceil(s));
        }
      }
    }
  }

  // =========================================================================
  // 1. PLAYER — HCMUS STUDENT (Back 3/4 view in white polo + navy shoulders)
  // =========================================================================
  const STUDENT_BACK = [
    ".........KKKKKKKKKK.............",
    ".......KKHHHHHHHHHHKK...........",
    "......KHHHHHHHHHHHHHHK..........",
    ".....KHHHhHHHHHHHHhHHHK.........",
    ".....KHHHHHHHHHHHHHHHHK.........",
    "....KHHHHHHHHHHHHHHHHHHK........",
    "....KHHHHHHKKKKKKHHHHHHK........",
    "....KHHHHKKSSSSSSKKHHHHK........",
    ".....KKK.KSSSSSSSSK.KKK.........",
    ".........KSSssssSSK.............",
    "........KKWWwwwwWWKK............",
    "......KKNNWWNNNNWWNNKK..........",
    "....KKNNNNWWWWWWWWNNNNKK........",
    "...KNNNNNNWWWWWWWWNNNNNNK.......",
    "..KNNNNNNNWWWWWWWWNNNNNNNK......",
    "..KNNNnNNNWWWBBWWWNNNnNNNK......",
    "..KNNNNNNNWWBYYBWWNNNNNNNK......",
    "..KWWwwWWKWWBBBBWWKWWwwWWK......",
    "..KNNNNNK.KWWWWWWK.KNNNNNK......",
    "..KSSSSSK.KWWWWWWK.KSSSSSK......",
    "..KSSSSSK.KWWwwWWK.KSSSSSK......",
    "...KSSSK..KWWWWWWK..KSSSK.......",
    "....KKK...KWWWWWWK...KKK........",
    "..........KWWwwWWK..............",
    ".........KWWWWWWWWK.............",
    ".........KDDDDDDDDK.............",
    ".........KDDDDDDDDK.............",
    "........KDDDDKKDDDDK............",
    "........KDDDK..KDDDK............",
  ];

  const STUDENT_PALETTE = {
    K: "#111827", // Crisp pixel outline
    H: "#1e293b", // Dark hair
    h: "#3b82f6", // Hair highlight
    S: "#fed7aa", // Skin
    s: "#fdba74", // Skin shade
    W: "#ffffff", // HCMUS White polo body
    w: "#cbd5e1", // White polo shadow
    N: "#0f294a", // HCMUS Dark Navy shoulders/sleeves/placket
    n: "#1e3a8a", // Navy highlight
    B: "#0284c7", // Circular HCMUS Blue Badge
    Y: "#fde047", // Gold sun accent on badge
    D: "#334155", // Dark trousers
  };

  function drawStudentBack(ctx, x, y, s, frame = 0, opts = {}) {
    const bob = Math.sin(frame * 0.12) > 0 ? 0 : 1;
    const ox = x + (opts.shakeX || 0);
    const oy = y + bob * s + (opts.shakeY || 0);

    // Ground shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
    ctx.beginPath();
    ctx.ellipse(ox + 15 * s, oy + 28.5 * s, 12 * s, 3.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // NewsHub Radar Aura when shield is active
    if (opts.shieldActive) {
      const pulse = 0.25 + 0.15 * Math.sin(frame * 0.22);
      ctx.strokeStyle = `rgba(14, 165, 233, ${pulse + 0.45})`;
      ctx.lineWidth = Math.max(2, s);
      ctx.beginPath();
      ctx.arc(ox + 14 * s, oy + 15 * s, 16 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(56, 189, 248, ${pulse * 0.6})`;
      ctx.fill();
    }

    if (opts.blink && Math.floor(frame / 3) % 2 === 0) return;

    drawMatrix(ctx, ox, oy, s, STUDENT_BACK, STUDENT_PALETTE);

    // Status icon: Confused orbiting stars/birds
    if (opts.confused) {
      for (let i = 0; i < 3; i++) {
        const ang = frame * 0.18 + (i * Math.PI * 2) / 3;
        const sx = ox + 14 * s + Math.cos(ang) * 9 * s;
        const sy = oy - 1.5 * s + Math.sin(ang) * 2.6 * s;
        px(ctx, sx, sy, s, 0, 0, 2, 2, i % 2 === 0 ? "#facc15" : "#fb7185");
      }
    }

    // Status icon: Stunned electric sparks
    if (opts.stunned) {
      const sp = frame % 12 < 6 ? "#fde047" : "#f97316";
      px(ctx, ox, oy, s, 2, 4, 2, 1, sp);
      px(ctx, ox, oy, s, 3, 5, 2, 1, sp);
      px(ctx, ox, oy, s, 23, 6, 2, 1, sp);
      px(ctx, ox, oy, s, 22, 7, 2, 1, sp);
    }

    // Status icon: Cursed ghostly wisps
    if (opts.cursed) {
      const cy = Math.sin(frame * 0.2) * 2;
      px(ctx, ox, oy, s, 1, 10 + cy, 2, 3, "#a855f7");
      px(ctx, ox, oy, s, 25, 12 - cy, 2, 3, "#7e22ce");
    }
  }

  // =========================================================================
  // 2. BOSS 1 — DRL-METAGOLEM (STEEL) & MEGA DRL-TITAN X (MEGA EVOLVE)
  // =========================================================================
  const STEEL_BOSS = [
    ".............KKKKKKKK.............",
    "...........KKSSSSSSSSKK...........",
    ".........KKSSLLLLLLLLSSKK.........",
    "........KSSLLSSSSSSSSLLSSK........",
    ".......KSSLSSKKKKKKKKSSLSSK.......",
    "......KSSLSKKDDDDDDDDKKSLSSK......",
    ".....KSSLSKDDKKKKKKKKDDKSLSSK.....",
    ".....KSSLSKDKRRRRRRRRKDKSLSSK.....",
    "....KSSSLSKDKRRYYYYRRKDKSLSSSK....",
    "....KSSSLSKDDKKKKKKKKDDKSLSSSK....",
    "...KSSSSSLSKKDDDDDDDDKKSLSSSSSK...",
    "..KKKSSSSSSLLKKKKKKKKLLSSSSSSKKK..",
    ".KDDKSSLLLLLLLLLLLLLLLLLLLLSSKDDK.",
    "KDDDKSSLLSSDDDDDDDDDDDDSSLLSSKDDDK",
    "KDDK.KSSLSKDDDDRRRRDDDDKSLSSK.KDDK",
    "KSSK.KSSLSKDDDRYYYYRDDDDKSLSSK.KSSK",
    "KSSK.KSSLSKDDDRRYYRRDDDDKSLSSK.KSSK",
    "KDDK.KSSLSKDDDDRRRRDDDDKSLSSK.KDDK",
    "KDDK..KSSLSDDDDDDDDDDDDSLSSK..KDDK",
    ".KK...KSSSSLLLLLLLLLLLLSSSSK...KK.",
    "......KDDDDSSSSSSSSSSSSDDDDK......",
    "......KKDDDDKKKKKKKKKKDDDDKK......",
    ".......KDDDDK........KDDDDK.......",
    "......KSSSSSK........KSSSSSK......",
    "......KDDDDDK........KDDDDDK......",
    ".....KDDDDDDK........KDDDDDDK.....",
    ".....KKKKKKKK........KKKKKKKK.....",
  ];

  const STEEL_PALETTE = {
    K: "#0f172a", // Deep steel outline
    S: "#94a3b8", // Steel mid
    L: "#e2e8f0", // Steel specular light
    D: "#475569", // Dark gunmetal
    R: "#ef4444", // Crimson scanner red
    Y: "#fef08a", // Core glow
  };

  const MEGA_STEEL_PALETTE = {
    K: "#090d16", // Obsidian outline
    S: "#334155", // Dark titanium armor
    L: "#f59e0b", // Golden Mega trim
    D: "#1e1b4b", // Void steel shadow
    R: "#ec4899", // Mega chaos magenta
    Y: "#38bdf8", // Incursion cyan core
  };

  function drawSteelBoss(ctx, x, y, s, frame = 0, opts = {}) {
    const isMega = Boolean(opts.isMega);
    const hover = Math.sin(frame * (isMega ? 0.16 : 0.09)) * (isMega ? 2.6 : 1.5);
    const ox = x + (opts.shakeX || 0);
    const oy = y + hover * s + (opts.shakeY || 0);

    // Shadow
    ctx.fillStyle = isMega ? "rgba(236, 72, 153, 0.25)" : "rgba(15, 23, 42, 0.30)";
    ctx.beginPath();
    ctx.ellipse(ox + 17 * s, y + 29 * s, (isMega ? 16 : 13) * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (opts.blink && Math.floor(frame / 3) % 2 === 0) return;

    // Mega Aura Rings & 6 Rule Spikes ("Mục 6 - Giới hạn điểm rèn luyện mới")
    if (isMega) {
      const pulse = 0.4 + 0.25 * Math.sin(frame * 0.2);
      ctx.save();
      ctx.strokeStyle = `rgba(236, 72, 153, ${pulse + 0.3})`;
      ctx.lineWidth = Math.max(2, s * 0.8);
      ctx.beginPath();
      ctx.ellipse(ox + 17 * s, oy + 14 * s, 21 * s, 15 * s, Math.sin(frame * 0.05) * 0.2, 0, Math.PI * 2);
      ctx.stroke();

      // 6 Floating Mega Criteria Spikes orbiting
      for (let i = 0; i < 6; i++) {
        const ang = frame * 0.07 + (i * Math.PI * 2) / 6;
        const gx = ox + 17 * s + Math.cos(ang) * 20 * s;
        const gy = oy + 12 * s + Math.sin(ang) * 13 * s;
        px(ctx, gx - s, gy - s, s, 0, 0, 2.5, 2.5, i % 2 === 0 ? "#f59e0b" : "#ec4899");
        px(ctx, gx - 0.5 * s, gy - 0.5 * s, s, 0, 0, 1.2, 1.2, "#ffffff");
      }

      // Floating Crown "MỤC 6" crystal above head
      px(ctx, ox, oy, s, 14, -5, 6, 3, "#f59e0b");
      px(ctx, ox, oy, s, 15, -7, 4, 2, "#ec4899");
      px(ctx, ox, oy, s, 16, -4, 2, 2, "#38bdf8");
      ctx.restore();
    }

    // Floating Steel Gears flanking the boss
    const gearAngle = frame * (isMega ? 0.15 : 0.08);
    [-4, 34].forEach((gxOff, idx) => {
      const gyOff = 9 + Math.sin(gearAngle + idx * 3) * 2;
      const gCol = isMega ? "#f59e0b" : "#cbd5e1";
      const gIn = isMega ? "#ec4899" : "#ef4444";
      px(ctx, ox, oy, s, gxOff, gyOff, 4, 4, "#0f172a");
      px(ctx, ox, oy, s, gxOff + 0.5, gyOff + 0.5, 3, 3, gCol);
      px(ctx, ox, oy, s, gxOff + 1.5, gyOff + 1.5, 1, 1, gIn);
    });

    // Main body
    drawMatrix(ctx, ox, oy, s, STEEL_BOSS, isMega ? MEGA_STEEL_PALETTE : STEEL_PALETTE);

    // Charging INFORMATION INCURSION dimensional cracks
    if (opts.chargingIncursion) {
      const r = (frame % 18) * 1.4 * s;
      ctx.strokeStyle = frame % 6 < 3 ? "#38bdf8" : "#ec4899";
      ctx.lineWidth = Math.max(2, s);
      ctx.beginPath();
      ctx.arc(ox + 17 * s, oy + 14 * s, Math.max(4, 26 * s - r), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // =========================================================================
  // 3. BOSS 2 — GPA-PHANTOM REAPER (GHOST / DARK)
  // =========================================================================
  const GHOST_BOSS = [
    "............KKKKKKKK............",
    "..........KKPPPPPPPPKK..........",
    "........KKPPVVVVVVVVPPKK........",
    ".......KPPVVDDDDDDDDVVPPK.......",
    "......KPVVDDKKKKKKKKDDVPK.......",
    ".....KPVVDKKBBBBBBBBKKDVPK......",
    ".....KPVDKBBYYBBBBYYBKDVPK......",
    "....KPPVDKBBYGBBBGYBBKDVPPK.....",
    "....KPPVDKBBBBBBBBBBBBKDVPK.....",
    "....KPPVDKKBBWWWWWWBBKKDVPK.....",
    "...KPPVVDDKKBBBBBBBBKKDDVPPK....",
    "..KPPVVDDDDKKKKKKKKKKDDDDVPPK...",
    ".KPPVVDDPPPPCCWWWWCCPPPPDDVPPK..",
    ".KPVVDDPPPPPCCWFFWCCPPPPPDDVPK..",
    "KPVVDDPPPPPCCCWWWWCCCPPPPPDDVPK.",
    "KPVDDPPPPPPCCCCCCCCCMPPPPPPDDVK.",
    "KPK.KPPPPPPVVVVVVVVVVPPPPPPK.KPK",
    ".K..KPPPVVVVVVVVVVVVVVVVPPPK..K.",
    "....KPPVVDDDDVVVVVVDDDDVVPPK....",
    "....KPVVDDD..KVVVVK..DDDVPK.....",
    "...KPVVDDK....KVVK....KDDVPK....",
    "...KPVDK.......KK.......KDVK....",
    "...KKK....................KK....",
  ];

  const GHOST_PALETTE = {
    K: "#090414", // Abyss outline
    P: "#3b0764", // Deep phantom violet
    V: "#6b21a8", // Spectral purple
    D: "#1e1b4b", // Shadow cloak
    B: "#020617", // Void face
    Y: "#fde047", // Piercing cursed eye glow
    G: "#22d3ee", // Ghost cyan pupil
    W: "#f8fafc", // Spectral teeth / mask
    C: "#a855f7", // Rune glow
    F: "#ef4444", // Red "F" grade sigil
    M: "#7e22ce",
  };

  function drawGhostBoss(ctx, x, y, s, frame = 0, opts = {}) {
    const floatY = Math.sin(frame * 0.11) * 3.2;
    const ox = x + (opts.shakeX || 0);
    const oy = y + floatY * s + (opts.shakeY || 0);

    // Shadow mist on platform
    ctx.fillStyle = "rgba(88, 28, 135, 0.34)";
    ctx.beginPath();
    ctx.ellipse(ox + 16 * s, y + 26 * s, 13 * s, 3.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (opts.blink && Math.floor(frame / 3) % 2 === 0) return;

    // Swirling Ghost Will-o-Wisps & Cursed "F" Exam Papers
    const count = opts.enraged ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const ang = frame * 0.08 + (i * Math.PI * 2) / count;
      const wx = ox + 16 * s + Math.cos(ang) * 19 * s;
      const wy = oy + 12 * s + Math.sin(ang) * 10 * s;
      px(ctx, wx, wy, s, 0, 0, 2.2, 2.8, i % 2 === 0 ? "#22d3ee" : "#c084fc");
      px(ctx, wx, wy - s, s, 0.5, 0, 1.2, 1.2, "#ffffff");
    }

    // Spectral Integral Scythe (Lưỡi hái dấu Tích phân / Đường cong GPA tụt dốc)
    const scytheBob = Math.cos(frame * 0.11) * 1.5;
    const sx = ox + 29 * s;
    const sy = oy + (2 + scytheBob) * s;
    // Handle
    px(ctx, sx, sy, s, 1, 2, 1.6, 20, "#1e1b4b");
    px(ctx, sx, sy, s, 1.3, 2, 0.8, 20, "#a855f7");
    // Curved glowing scythe blade
    px(ctx, sx, sy, s, -5, 1, 8, 2, "#22d3ee");
    px(ctx, sx, sy, s, -8, 3, 5, 2, "#38bdf8");
    px(ctx, sx, sy, s, -10, 5, 3, 2, "#e879f9");

    // Main Phantom Reaper body
    drawMatrix(ctx, ox, oy, s, GHOST_BOSS, GHOST_PALETTE);

    // Animated wispy tail pixels
    const wisp = frame % 16 < 8 ? 0 : 1;
    px(ctx, ox, oy, s, 6 + wisp, 22, 2, 2, "#6b21a8");
    px(ctx, ox, oy, s, 15 - wisp, 23, 2, 2, "#a855f7");
    px(ctx, ox, oy, s, 23 + wisp, 22, 2, 2, "#6b21a8");
  }

  // =========================================================================
  // 4. OVERWORLD SPRITES (Matching user's GBC Pokémon reference image!)
  // =========================================================================
  function drawOverworldPlayer(ctx, x, y, tileSize, dir = "up", step = 0) {
    const s = tileSize / 16;
    const legOff = step % 2 === 0 ? 0 : 1;
    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(x + 3 * s, y + 13.5 * s, 10 * s, 2 * s);
    // Hair / Head
    px(ctx, x, y, s, 4, 1, 8, 5, "#111827");
    px(ctx, x, y, s, 5, 2, 6, 3, "#1e293b");
    if (dir !== "up") {
      // Face
      px(ctx, x, y, s, 5, 4, 6, 3, "#fed7aa");
      px(ctx, x, y, s, 6, 5, 1, 1, "#111827");
      px(ctx, x, y, s, 9, 5, 1, 1, "#111827");
    } else {
      px(ctx, x, y, s, 5, 5, 6, 2, "#111827");
    }
    // HCMUS White Polo + Dark Navy Shoulders
    px(ctx, x, y, s, 3, 7, 10, 5, "#0f294a"); // Navy sleeves/shoulders
    px(ctx, x, y, s, 5, 7, 6, 5, "#ffffff"); // White polo body
    if (dir !== "up") {
      px(ctx, x, y, s, 8.5, 8.5, 1.5, 1.5, "#0284c7"); // HCMUS circular badge
    }
    // Pants & animated shoes
    px(ctx, x, y, s, 5, 12, 2.5, 2 + legOff, "#1e293b");
    px(ctx, x, y, s, 8.5, 12, 2.5, 3 - legOff, "#1e293b");
  }

  function drawOverworldNPC(ctx, x, y, tileSize, shirtColor, hatColor = null) {
    const s = tileSize / 16;
    ctx.fillStyle = "rgba(0,0,0,0.26)";
    ctx.fillRect(x + 3 * s, y + 13.5 * s, 10 * s, 2 * s);
    if (hatColor) {
      px(ctx, x, y, s, 4, 1, 8, 3, hatColor);
      px(ctx, x, y, s, 3, 3, 10, 1, "#111827");
    } else {
      px(ctx, x, y, s, 4, 1, 8, 4, "#111827");
    }
    px(ctx, x, y, s, 5, 4, 6, 3, "#fed7aa");
    px(ctx, x, y, s, 6, 5, 1, 1, "#111827");
    px(ctx, x, y, s, 9, 5, 1, 1, "#111827");
    px(ctx, x, y, s, 4, 7, 8, 5, shirtColor);
    px(ctx, x, y, s, 5, 12, 2.5, 2.5, "#1e293b");
    px(ctx, x, y, s, 8.5, 12, 2.5, 2.5, "#1e293b");
  }

  function drawPineTree(ctx, x, y, tileSize) {
    const s = tileSize / 16;
    px(ctx, x, y, s, 6, 12, 4, 4, "#3f2e21");
    px(ctx, x, y, s, 2, 9, 12, 4, "#0f3d3e");
    px(ctx, x, y, s, 3, 6, 10, 4, "#134e4a");
    px(ctx, x, y, s, 4, 3, 8, 4, "#115e59");
    px(ctx, x, y, s, 6, 1, 4, 3, "#0d9488");
    // Highlight dots
    px(ctx, x, y, s, 5, 4, 2, 1, "#2dd4bf");
    px(ctx, x, y, s, 4, 7, 2, 1, "#2dd4bf");
    px(ctx, x, y, s, 3, 10, 2, 1, "#14b8a6");
  }

  return {
    drawStudentBack,
    drawSteelBoss,
    drawGhostBoss,
    drawOverworldPlayer,
    drawOverworldNPC,
    drawPineTree,
  };
})();
