/* ==========================================================================
   HCMUS RPG — True Gen 5 High-Detail Pixel Art Monster & Boss Engine (72x72)
   - Authentic integer-grid pixel rasterizer (NO blurry anti-aliased vector curves!)
   - Features: Midpoint pixel ellipses, integer scanline polygons, Bresenham lines,
     checkerboard pixel dithering, multi-tone color ramps & automatic 1px pixel ink
     outline pass (just like Pokémon Platinum / Black & White pixel sprites!).
   - Boss 1: GRIMOIRE ĐRL-1962 -> MEGA CODEX ĐRL-X (Arcane Mystic Living Book!)
   - Boss 2: GPA-PHANTOM REAPER (Detailed Pixel Grim Reaper w/ Scythe & Hourglass)
   - FIT-BOT (fit@hcmus): Exact Pixel-Art Official Teardrop Robot (Steel / Electric)
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.SpritesMonsters = (() => {
  const GRID = 72;
  const INK = "#0b1120";

  // Reusable 72x72 offscreen crisp pixel buffer
  const buf = document.createElement("canvas");
  buf.width = GRID;
  buf.height = GRID;
  const bctx = buf.getContext("2d", { willReadFrequently: true });
  bctx.imageSmoothingEnabled = false;

  // Pixel rasterizer writing directly to a 72x72 palette grid for 100% crisp pixel art!
  function createPixelBuffer() {
    const cells = new Array(GRID * GRID).fill(null);

    function set(x, y, col) {
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix < 1 || ix >= GRID - 1 || iy < 1 || iy >= GRID - 1) return;
      cells[iy * GRID + ix] = col;
    }

    function rect(x, y, w, h, col, ditherCol = null) {
      const x0 = Math.round(x), y0 = Math.round(y);
      const x1 = Math.round(x + w), y1 = Math.round(y + h);
      for (let py = y0; py < y1; py++) {
        for (let px = x0; px < x1; px++) {
          set(px, py, ditherCol && (px + py) % 2 === 0 ? ditherCol : col);
        }
      }
    }

    function line(x0, y0, x1, y1, col, thick = 1) {
      let ix0 = Math.round(x0), iy0 = Math.round(y0);
      const ix1 = Math.round(x1), iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0), dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1, sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;
      while (true) {
        if (thick <= 1) set(ix0, iy0, col);
        else rect(ix0 - Math.floor(thick / 2), iy0 - Math.floor(thick / 2), thick, thick, col);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; ix0 += sx; }
        if (e2 < dx) { err += dx; iy0 += sy; }
      }
    }

    function ell(cx, cy, rx, ry, col, shadeCol = null, hiCol = null) {
      const rxi = Math.max(1, rx), ryi = Math.max(1, ry);
      const x0 = Math.floor(cx - rxi), x1 = Math.ceil(cx + rxi);
      const y0 = Math.floor(cy - ryi), y1 = Math.ceil(cy + ryi);
      for (let py = y0; py <= y1; py++) {
        for (let px = x0; px <= x1; px++) {
          const nx = (px - cx) / rxi;
          const ny = (py - cy) / ryi;
          const d = nx * nx + ny * ny;
          if (d <= 1.0) {
            let c = col;
            if (shadeCol && (ny > 0.35 || (ny > 0.15 && (px + py) % 2 === 0 && nx > 0.1))) c = shadeCol;
            else if (hiCol && ny < -0.35 && nx < 0.15 && d < 0.72) c = hiCol;
            set(px, py, c);
          }
        }
      }
    }

    function poly(pts, col, shadeCol = null, borderCol = null) {
      let minY = GRID, maxY = 0;
      for (const p of pts) {
        if (p[1] < minY) minY = p[1];
        if (p[1] > maxY) maxY = p[1];
      }
      const yStart = Math.max(1, Math.floor(minY));
      const yEnd = Math.min(GRID - 2, Math.ceil(maxY));
      const span = Math.max(1, yEnd - yStart);

      for (let y = yStart; y <= yEnd; y++) {
        const xs = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const xi = pts[i][0], yi = pts[i][1];
          const xj = pts[j][0], yj = pts[j][1];
          if ((yi > y) !== (yj > y)) {
            xs.push(xi + ((y - yi) * (xj - xi)) / (yj - yi));
          }
        }
        xs.sort((a, b) => a - b);
        const relY = (y - yStart) / span;
        for (let k = 0; k < xs.length; k += 2) {
          if (xs[k + 1] === undefined) break;
          const x0 = Math.ceil(xs[k]);
          const x1 = Math.floor(xs[k + 1]);
          for (let x = x0; x <= x1; x++) {
            const c = shadeCol && (relY > 0.68 || (relY > 0.55 && (x + y) % 2 === 0)) ? shadeCol : col;
            set(x, y, c);
          }
        }
      }
      if (borderCol) {
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          line(a[0], a[1], b[0], b[1], borderCol, 1);
        }
      }
    }

    function eye(cx, cy, rx, ry, iris, angry = 0) {
      ell(cx, cy, rx, ry, "#ffffff");
      ell(cx, cy + 0.3, Math.max(1, rx - 1), Math.max(1, ry - 0.8), iris);
      set(cx, cy + 0.5, INK);
      if (rx >= 3) set(cx + 1, cy + 0.5, INK);
      set(cx - Math.max(1, Math.floor(rx * 0.4)), cy - Math.max(1, Math.floor(ry * 0.4)), "#ffffff");
      if (angry !== 0) line(cx - rx - 1, cy - ry + angry, cx + rx + 1, cy - ry - angry, INK, 1);
    }

    // Automatic authentic Gen 5 1px dark pixel outline around every painted sprite!
    function flushToBuffer(outlineCol = INK) {
      const out = cells.slice();
      for (let y = 1; y < GRID - 1; y++) {
        for (let x = 1; x < GRID - 1; x++) {
          if (cells[y * GRID + x] !== null) continue;
          if (
            cells[(y - 1) * GRID + x] !== null ||
            cells[(y + 1) * GRID + x] !== null ||
            cells[y * GRID + (x - 1)] !== null ||
            cells[y * GRID + (x + 1)] !== null
          ) {
            out[y * GRID + x] = outlineCol;
          }
        }
      }
      bctx.clearRect(0, 0, GRID, GRID);
      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          const c = out[y * GRID + x];
          if (c) {
            bctx.fillStyle = c;
            bctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }

    return { set, rect, line, ell, poly, eye, flushToBuffer };
  }

  // Tiny 3x5 pixel-font writer for authentic pixel text (e.g. "fit@hcmus", "1962", "F")
  const TINY_FONT = {
    f: ["111", "100", "110", "100", "100"],
    i: ["010", "000", "010", "010", "010"],
    t: ["010", "111", "010", "010", "001"],
    "@": ["111", "101", "111", "100", "111"],
    h: ["100", "100", "111", "101", "101"],
    c: ["000", "111", "100", "100", "111"],
    m: ["000", "101", "111", "101", "101"],
    u: ["000", "101", "101", "101", "111"],
    s: ["000", "011", "100", "010", "110"],
    F: ["111", "100", "110", "100", "100"],
    D: ["110", "101", "101", "101", "110"],
    R: ["110", "101", "110", "101", "101"],
    L: ["100", "100", "100", "100", "111"],
  };
  function drawPixelText(px, text, startX, startY, col) {
    let cx = Math.round(startX);
    for (const ch of text) {
      const g = TINY_FONT[ch];
      if (!g) { cx += 3; continue; }
      for (let r = 0; r < g.length; r++) {
        for (let c = 0; c < g[r].length; c++) {
          if (g[r][c] === "1") px.set(cx + c, startY + r, col);
        }
      }
      cx += 4;
    }
  }

  // ========================================================================
  // 15. BOSS 1: GRIMOIRE ĐRL-1962 -> FIERCE MEGA CODEX ĐRL-X (MYSTIC BOOK!)
  //     72x72 Ultra-Detailed Gen 5 Pixel Art — Normal Tome vs Demonic Mega Tome!
  // ========================================================================
  function drawBossBook(px, t, isMega) {
    const flap = Math.round(Math.sin(t * (isMega ? 7.2 : 3.8)) * (isMega ? 3 : 2));
    const chainSw = Math.round(Math.sin(t * 5.0) * 2);

    if (isMega) {
      // ===== FIERCE DEMONIC MEGA CODEX ĐRL-X (HORNED, FANGED, BLAZING WINGS!) =====
      const fl2 = Math.round(Math.cos(t * 9) * 2);

      // 1. Huge Blazing Dark-Crimson & Magenta Demonic Energy Wings bursting wide!
      px.poly([[18, 26], [1, 4 + flap], [7, 19 + flap], [1, 29 + fl2], [9, 36 + flap], [2, 46 + fl2], [18, 43]], "#dc2626", "#7f1d1d");
      px.poly([[17, 27], [6, 12 + flap], [10, 26 + fl2], [7, 39 + flap], [17, 39]], "#f59e0b", "#c026d3");
      px.poly([[54, 26], [71, 4 + flap], [65, 19 + flap], [71, 29 - fl2], [63, 36 + flap], [70, 46 - fl2], [54, 43]], "#dc2626", "#7f1d1d");
      px.poly([[55, 27], [66, 12 + flap], [62, 26 - fl2], [65, 39 + flap], [55, 39]], "#f59e0b", "#c026d3");

      // 2. Massive Spiked Obsidian-Crimson Demon Horns erupting from top spine!
      px.poly([[29, 17], [17, 2], [23, 14], [32, 16]], "#1e1b4b", "#090414");
      px.poly([[26, 14], [19, 5], [29, 13]], "#ef4444");
      px.poly([[43, 17], [55, 2], [49, 14], [40, 16]], "#1e1b4b", "#090414");
      px.poly([[46, 14], [53, 5], [43, 13]], "#ef4444");
      // Blazing Crown Spike & Magenta Halo Core
      px.poly([[32, 15], [36, 1], [40, 15]], "#facc15", "#b45309");
      px.ell(36, 10, 2.5, 3, "#ec4899", "#9d174d", "#ffffff");

      // 3. Heavy Thick Iron Chain Anchors erupting from underneath the Mega Book!
      for (let i = 0; i < 4; i++) {
        const ly = 53 + i * 4;
        px.rect(20 + chainSw, ly, 6, 4, "#475569", "#1e293b");
        px.rect(22 + chainSw, ly + 1, 2, 2, "#ef4444");
        px.rect(46 - chainSw, ly, 6, 4, "#475569", "#1e293b");
        px.rect(48 - chainSw, ly + 1, 2, 2, "#ef4444");
      }
      // Shredded Blazing Bookmark Tentacles
      px.poly([[32, 52], [40, 52], [43 + chainSw, 69], [36, 62], [30 + chainSw, 69]], "#dc2626", "#7f1d1d");
      px.line(36, 53, 36 + chainSw, 63, "#fde047", 2);

      // 4. Jagged Armored Obsidian-Crimson Hardcover Wings (Fiercer & Wider!)
      px.poly([[35, 16], [7, 10 + flap], [4, 50 + flap], [34, 55]], "#1f0510", "#090414", INK);
      px.poly([[33, 19], [10, 14 + flap], [7, 46 + flap], [32, 51]], "#7f1d1d", "#450a0a");
      px.poly([[37, 16], [65, 10 + flap], [68, 50 + flap], [38, 55]], "#1f0510", "#090414", INK);
      px.poly([[39, 19], [62, 14 + flap], [65, 46 + flap], [40, 51]], "#7f1d1d", "#450a0a");

      // Razor Metallic Steel Fangs / Spiked Teeth lining both outer edges of the Book!
      for (let k = 0; k < 4; k++) {
        const ty = 17 + k * 8 + flap;
        px.poly([[11, ty], [16, ty + 2], [11, ty + 5]], "#f8fafc", "#94a3b8");
        px.poly([[61, ty], [56, ty + 2], [61, ty + 5]], "#f8fafc", "#94a3b8");
      }
      // Heavy Spiked Gold Corner Claws
      px.poly([[7, 10 + flap], [16, 12 + flap], [10, 20 + flap]], "#facc15", "#b45309");
      px.poly([[4, 50 + flap], [14, 51 + flap], [8, 41 + flap]], "#facc15", "#b45309");
      px.poly([[65, 10 + flap], [56, 12 + flap], [62, 20 + flap]], "#facc15", "#b45309");
      px.poly([[68, 50 + flap], [58, 51 + flap], [64, 41 + flap]], "#facc15", "#b45309");

      // 5. Charred Glowing Pages with Crackling Crimson-Violet Curse Veins!
      px.poly([[35, 19], [14, 15 + flap], [12, 46 + flap], [34, 50]], "#fde68a", "#d97706");
      px.poly([[37, 19], [58, 15 + flap], [60, 46 + flap], [38, 50]], "#fde68a", "#d97706");
      // Crackling crimson curse veins & red violation crosses on pages
      px.line(16, 22 + flap, 28, 30, "#dc2626", 1);
      px.line(28, 22 + flap, 16, 32, "#dc2626", 1);
      px.line(44, 22 + flap, 56, 30, "#dc2626", 1);
      px.line(56, 22 + flap, 44, 32, "#dc2626", 1);
      for (let row = 0; row < 3; row++) {
        const ly = 35 + row * 4 + Math.round(flap * 0.5);
        px.line(16, ly, 29, ly + 1, "#701a75", 1);
        px.line(43, ly + 1, 56, ly, "#701a75", 1);
      }

      // 6. Reinforced Spiked Spine & FURIOUS CRACKED BLOOD-RED MYSTIC EYE!
      px.rect(31, 15, 10, 39, "#090414");
      px.rect(32, 16, 8, 37, "#b45309", "#facc15");
      // Huge Menacing Eye Socket with Jagged Spiked Brow Ridge (SUPER FIERCE!)
      px.ell(36, 34, 11, 10, "#facc15", "#92400e");
      px.ell(36, 34, 9, 8, "#090414");
      const lookX = Math.round(Math.sin(t * 4.5) * 2);
      px.ell(36, 34, 7.5, 5.5, "#fef08a", "#fca5a5");
      px.ell(36 + lookX, 34, 4.5, 4.8, "#ef4444", "#991b1b");
      px.rect(36 + lookX, 30, 1, 8, "#090414"); // Razor demon vertical slit!
      px.set(34 + lookX, 31, "#ffffff");
      px.set(35 + lookX, 31, "#ffffff");
      // Furious Heavy Angry V-Shaped Armored Eyebrows slamming down over Eye!
      px.poly([[23, 25], [35, 31], [35, 28], [24, 21]], "#090414");
      px.poly([[24, 24], [34, 29], [25, 22]], "#facc15");
      px.poly([[49, 25], [37, 31], [37, 28], [48, 21]], "#090414");
      px.poly([[48, 24], [38, 29], [47, 22]], "#facc15");

      // Blazing Crimson Lightning Arcs around Book
      if (Math.floor(t * 8) % 2 === 0) {
        px.line(12, 8, 19, 15, "#fde047", 1);
        px.line(60, 8, 53, 15, "#ec4899", 1);
      }
      drawPixelText(px, "DRL", 30, 47, "#fef08a");
      return;
    }

    // ===== NORMAL FORM: GRIMOIRE ĐRL-1962 (Ancient Floating Mystic Tome) =====
    const pal = { cover: "#4c1d95", coverHi: "#7e22ce", coverDk: "#2e1065", gold: "#f59e0b", goldDk: "#92400e", page: "#fef9c3", pageSh: "#e7d3a3", aura: "#c084fc", eye: "#ef4444" };

    // Orbiting floating Talisman Penalty Papers
    for (let i = 0; i < 4; i++) {
      const a = t * 1.9 + (i * Math.PI) / 2;
      const tx = Math.round(36 + Math.cos(a) * 30);
      const ty = Math.round(30 + Math.sin(a) * 20);
      px.rect(tx - 2, ty - 3, 5, 6, "#fef3c7");
      px.line(tx - 1, ty - 1, tx + 1, ty - 1, "#dc2626");
      px.line(tx - 1, ty + 1, tx + 1, ty + 1, "#7e22ce");
    }

    // Hanging Chains & Red Bookmark Ribbon
    for (let i = 0; i < 3; i++) {
      const ly = 52 + i * 4;
      px.ell(24 + chainSw * 0.5, ly, 2, 2, "#64748b", "#334155");
      px.ell(47 - chainSw * 0.5, ly, 2, 2, "#64748b", "#334155");
    }
    px.poly([[33, 50], [38, 50], [39 + chainSw, 65], [35 + chainSw, 61], [32 + chainSw, 66]], "#dc2626", "#991b1b");

    // Hardcover Book Wings
    px.poly([[35, 18], [9, 13 + flap], [6, 47 + flap], [34, 52]], pal.cover, pal.coverDk, INK);
    px.poly([[33, 21], [12, 17 + flap], [9, 44 + flap], [32, 48]], pal.coverHi, pal.cover);
    px.poly([[37, 18], [63, 13 + flap], [66, 47 + flap], [38, 52]], pal.cover, pal.coverDk, INK);
    px.poly([[39, 21], [60, 17 + flap], [63, 44 + flap], [40, 48]], pal.coverHi, pal.cover);

    // Golden Corner Clasps
    px.poly([[9, 13 + flap], [16, 14 + flap], [11, 21 + flap]], pal.gold, pal.goldDk);
    px.poly([[6, 47 + flap], [14, 48 + flap], [9, 40 + flap]], pal.gold, pal.goldDk);
    px.poly([[63, 13 + flap], [56, 14 + flap], [61, 21 + flap]], pal.gold, pal.goldDk);
    px.poly([[66, 47 + flap], [58, 48 + flap], [63, 40 + flap]], pal.gold, pal.goldDk);

    // Thick Layered Parchment Pages + Printed Text Lines
    px.poly([[35, 20], [13, 16 + flap], [11, 44 + flap], [34, 48]], pal.pageSh, "#c4a47c");
    px.poly([[35, 19], [15, 14 + flap], [13, 41 + flap], [34, 45]], pal.page, pal.pageSh);
    px.poly([[37, 20], [59, 16 + flap], [61, 44 + flap], [38, 48]], pal.pageSh, "#c4a47c");
    px.poly([[37, 19], [57, 14 + flap], [59, 41 + flap], [38, 45]], pal.page, pal.pageSh);

    for (let row = 0; row < 5; row++) {
      const ly = 21 + row * 4 + Math.round(flap * 0.6);
      px.line(17, ly, 29, ly + 1, row === 2 ? "#dc2626" : "#475569");
      px.line(43, ly + 1, 55, ly, row === 1 ? "#dc2626" : "#475569");
    }
    px.ell(51, 36 + Math.round(flap * 0.6), 3, 3, "#dc2626", "#991b1b");
    px.set(51, 36 + Math.round(flap * 0.6), "#fde047");

    // Spine, Crown & Living Eye
    px.rect(32, 16, 8, 35, pal.coverDk, pal.cover);
    px.rect(34, 18, 4, 31, pal.gold);
    px.poly([[31, 16], [28, 8], [34, 13], [36, 5], [38, 13], [44, 8], [41, 16]], pal.gold, pal.goldDk);

    px.ell(36, 33, 9, 9, pal.gold, pal.goldDk);
    px.ell(36, 33, 7, 7, "#090414");
    const lookX = Math.round(Math.sin(t * 2.8) * 2);
    px.ell(36, 33, 6, 4.5, "#fef2f2");
    px.ell(36 + lookX, 33, 3.2, 3.8, pal.eye, "#7f1d1d");
    px.rect(36 + lookX, 30, 1, 6, "#090414");
    px.set(34 + lookX, 31, "#ffffff");
    drawPixelText(px, "DRL", 30, 44, "#fef08a");
  }

  // ========================================================================
  // 16. BOSS 2: GPA-PHANTOM REAPER -> MEGA GPA-OMEGA REAPER (72x72 Pixel Boss!)
  // ========================================================================
  function drawBossGpa(px, t, isMega = false) {
    const hov = Math.round(Math.sin(t * (isMega ? 7.0 : 4.5)) * 2);
    const w = Math.round(Math.sin(t * (isMega ? 9 : 6)) * 2);

    if (isMega) {
      // Blazing Crimson-Violet Mathematical Energy Wings behind MEGA GPA-OMEGA REAPER!
      px.poly([[23, 28], [4, 10 + hov], [8, 30], [3, 44 - hov], [18, 48]], "#991b1b", "#450a0a");
      px.poly([[22, 30], [9, 18 + hov], [13, 36], [19, 44]], "#ef4444", "#dc2626");
      px.poly([[49, 28], [68, 10 - hov], [64, 30], [69, 44 + hov], [54, 48]], "#991b1b", "#450a0a");
      px.poly([[50, 30], [63, 18 - hov], [59, 36], [53, 44]], "#ef4444", "#dc2626");
      // Second Left Spectral Scythe (Twin Scythes in Mega Form!)
      px.line(12, 12 - hov, 19, 64 - hov, "#dc2626", 2);
      px.poly([[11, 11 - hov], [32, 4 - hov], [46, 13 - hov], [35, 14 - hov], [21, 14 - hov], [13, 18 - hov]], "#ef4444", "#991b1b");
      px.poly([[15, 11 - hov], [32, 7 - hov], [41, 12 - hov], [22, 12 - hov]], "#fef08a");
    }

    // Floating Ghostly Wisps / Convergent Series Runes
    for (let i = 0; i < (isMega ? 6 : 4); i++) {
      const a = t * (isMega ? 3.8 : 2.4) + (i * Math.PI * 2) / (isMega ? 6 : 4);
      px.ell(36 + Math.cos(a) * 31, 32 + Math.sin(a) * 22, 2, 2, isMega ? (i % 2 ? "#ef4444" : "#fde047") : (i % 2 ? "#22d3ee" : "#c084fc"));
    }

    // MASSIVE ORNATE INTEGRAL SCYTHE (∫) HELD BY RIGHT CLAW!
    px.line(60, 11 + hov, 53, 64 + hov, isMega ? "#dc2626" : "#7e22ce", 2);
    px.line(60, 11 + hov, 53, 64 + hov, isMega ? "#fde047" : "#c084fc", 1);
    px.poly([[61, 10 + hov], [40, 4 + hov], [24, 13 + hov], [34, 14 + hov], [50, 14 + hov], [59, 18 + hov]], isMega ? "#ef4444" : "#06b6d4", isMega ? "#7f1d1d" : "#1d4ed8");
    px.poly([[56, 11 + hov], [39, 7 + hov], [29, 12 + hov], [49, 12 + hov]], isMega ? "#fef08a" : "#e0f2fe");

    // Tattered Floating Phantom Cloak with Dithered Shadow Folds
    px.poly([
      [21, 22], [49, 22], [55, 50],
      [48 + w, 66], [42, 56], [35 - w, 67], [28, 57], [21 + w, 66], [16, 50]
    ], isMega ? "#3b0764" : "#4c1d95", isMega ? "#1a032b" : "#2e1065");
    px.poly([[26, 26], [44, 26], [47, 50], [35, 57], [23, 50]], isMega ? "#0f0318" : "#1e1b4b", "#090414");

    // Glowing Skeletal Bone Ribs & Crimson "F" / "∑" Seal on Chest!
    px.line(27, 32, 43, 32, isMega ? "#fca5a5" : "#e9d5ff", 2);
    px.line(28, 36, 42, 36, isMega ? "#f87171" : "#c4b5fd", 1);
    px.ell(35, 44, isMega ? 8 : 7, isMega ? 8 : 7, "#090414");
    px.ell(35, 44, isMega ? 7 : 6, isMega ? 7 : 6, isMega ? "#dc2626" : "#7f1d1d", "#450a0a");
    drawPixelText(px, "F", 34, 42, isMega ? "#ffffff" : "#fef08a");

    // Detached Clawed Spectral Hands
    px.poly([[51, 31 + hov], [62, 29 + hov], [63, 36 + hov], [53, 37 + hov]], isMega ? "#f87171" : "#c084fc", isMega ? "#991b1b" : "#7e22ce");
    px.poly([[18, 33 - hov], [8, 32 - hov], [7, 39 - hov], [17, 39 - hov]], isMega ? "#f87171" : "#c084fc", isMega ? "#991b1b" : "#7e22ce");
    if (!isMega) {
      px.poly([[6, 19 - hov], [16, 19 - hov], [11, 26 - hov], [16, 33 - hov], [6, 33 - hov], [11, 26 - hov]], "#facc15", "#b45309");
      px.rect(9, 21 - hov, 4, 3, "#ef4444");
    }

    // Horned Reaper Hood & Pitch-Black Abyssal Face (+ Jagged Golden-Crimson Mega Crown!)
    px.poly([[23, 15], [13, 2], [29, 11]], isMega ? "#dc2626" : "#6b21a8", isMega ? "#7f1d1d" : "#3b0764");
    px.poly([[47, 15], [57, 2], [41, 11]], isMega ? "#dc2626" : "#6b21a8", isMega ? "#7f1d1d" : "#3b0764");
    if (isMega) {
      px.poly([[29, 10], [32, 2], [35, 8], [38, 2], [41, 10]], "#facc15", "#b45309");
    }
    px.poly([[20, 17], [35, 7], [50, 17], [48, 29], [35, 32], [22, 29]], isMega ? "#450a0a" : "#581c87", "#2e0527");
    px.ell(35, 22, 10, 8, "#020617");
    // Fierce Blazing Eyes & Spectral Jagged Grin
    px.poly([[27, 19], [33, 21], [28, 23]], isMega ? "#ef4444" : "#fde047");
    px.poly([[43, 19], [37, 21], [42, 23]], isMega ? "#ef4444" : "#fde047");
    if (isMega) { px.set(29, 21, "#fef08a"); px.set(41, 21, "#fef08a"); }
    px.line(29, 26, 32, 27, isMega ? "#fde047" : "#22d3ee"); px.line(32, 27, 35, 25, isMega ? "#fde047" : "#22d3ee");
    px.line(35, 25, 38, 27, isMega ? "#fde047" : "#22d3ee"); px.line(38, 27, 41, 26, isMega ? "#fde047" : "#22d3ee");
  }

  // ========================================================================
  // 1. FIT-BOT (fit@hcmus) — Official Teardrop Pixel Robot (Steel / Electric)
  // ========================================================================
  function drawFitbot(px, t, isBack) {
    const ab = Math.round(Math.sin(t * 5.5) * 1.5);
    // Electric pixel sparks
    if (Math.floor(t * 6) % 2 === 0) {
      px.set(9, 14, "#38bdf8"); px.set(10, 15, "#fde047");
      px.set(62, 16, "#fde047"); px.set(61, 17, "#38bdf8");
    }
    // Cute tiny white top nub
    px.ell(36, 9, 3.5, 3, "#ffffff", "#cbd5e1");

    // Cute round white chubby side arms o( ... )o
    px.ell(13, 35 + ab, 7.5, 7, "#f8fafc", "#cbd5e1", "#ffffff");
    px.ell(59, 35 - ab, 7.5, 7, "#f8fafc", "#cbd5e1", "#ffffff");

    // Exact Teardrop White Plush/Metallic Body (scanline pixel curve!)
    for (let y = 10; y <= 63; y++) {
      const p = (y - 10) / 53;
      const halfW = p < 0.65
        ? Math.sin(Math.pow(p / 0.65, 0.78) * Math.PI * 0.5) * 23.5
        : Math.cos(((p - 0.65) / 0.35) * Math.PI * 0.5) * 23.5;
      const x0 = Math.round(36 - halfW), x1 = Math.round(36 + halfW);
      for (let x = x0; x <= x1; x++) {
        let col = "#f8fafc";
        if (p > 0.82 || (p > 0.72 && (x + y) % 2 === 0)) col = "#cbd5e1";
        else if (x < 28 && p > 0.14 && p < 0.42) col = "#ffffff";
        px.set(x, y, col);
      }
    }

    if (!isBack) {
      // Jet-Black Rounded Teardrop Visor Screen
      for (let y = 17; y <= 46; y++) {
        const p = (y - 17) / 29;
        const halfW = p < 0.68
          ? Math.sin(Math.pow(p / 0.68, 0.8) * Math.PI * 0.5) * 16.5
          : Math.cos(((p - 0.68) / 0.32) * Math.PI * 0.5) * 16.5;
        for (let x = Math.round(36 - halfW); x <= Math.round(36 + halfW); x++) {
          px.set(x, y, "#090d16");
        }
      }
      // Subtle visor glass specular pixel pixels
      px.line(27, 23, 25, 28, "#1e293b", 2);

      // Happy Sky-Blue LED Crescent Eyes (^   ^)
      for (let dx = -4; dx <= 4; dx++) {
        const dy = Math.round((dx * dx) / 4.5);
        px.rect(29 + dx, 31 + dy, 1, 2, "#38bdf8");
        px.set(29 + dx, 31 + dy, "#bae6fd");
        px.rect(43 + dx, 31 + dy, 1, 2, "#38bdf8");
        px.set(43 + dx, 31 + dy, "#bae6fd");
      }
      // Happy Sky-Blue LED Smile (‿)
      for (let dx = -4; dx <= 4; dx++) {
        const dy = Math.round(3.5 - (dx * dx) / 4.5);
        px.rect(36 + dx, 37 + dy, 1, 2, "#60a5fa");
      }

      // Crisp Royal-Blue Pixel Text "fit@hcmus" on lower white belly!
      drawPixelText(px, "fit@hcmus", 18, 51, "#1d4ed8");
    } else {
      // Sleek Metallic Back Panel + Glowing Electric Core
      px.ell(36, 37, 13, 13, "#e2e8f0", "#94a3b8");
      px.ell(36, 37, 8, 8, "#0284c7", "#0369a1", "#7dd3fc");
      px.line(36, 18, 36, 24, "#38bdf8", 2);
      px.line(23, 52, 49, 52, "#94a3b8", 1);
    }
  }

  // ========================================================================
  // 2..14: ALL 13 REMAINING SPECIES IN CRISP 72x72 GEN 5 PIXEL ART!
  // ========================================================================
  function drawFlorabio(px, t, isBack) {
    const fl = Math.round(Math.sin(t * 5) * 2);
    px.poly([[18, 30], [4, 24 + fl], [7, 42 + fl], [16, 49], [23, 45]], "#15803d", "#14532d");
    px.poly([[17, 33], [8, 32 + fl], [11, 44 + fl], [19, 46]], "#22c55e");
    px.poly([[54, 30], [68, 24 - fl], [65, 42 - fl], [56, 49], [49, 45]], "#15803d", "#14532d");
    px.poly([[55, 33], [64, 32 - fl], [61, 44 - fl], [53, 46]], "#22c55e");
    px.poly([[26, 56], [23, 64], [28, 62], [31, 57]], "#f59e0b", "#b45309");
    px.poly([[46, 56], [49, 64], [44, 62], [41, 57]], "#f59e0b", "#b45309");
    px.ell(36, 39, 19, 20, "#22c55e", "#15803d", "#4ade80");
    px.ell(36, 44, 13, 14, "#dcfce7", "#bbf7d0");
    px.poly([[36, 38], [27, 34], [28, 41]], "#f472b6", "#db2777");
    px.poly([[36, 38], [45, 34], [44, 41]], "#f472b6", "#db2777");
    px.ell(36, 38, 3, 3, "#fde047");
    px.poly([[20, 21], [14, 10], [27, 17]], "#16a34a", "#15803d");
    px.poly([[52, 21], [58, 10], [45, 17]], "#16a34a", "#15803d");
    px.line(36, 18, 36, 8, "#15803d", 2);
    px.ell(31, 9, 5, 3, "#4ade80", "#16a34a");
    px.ell(41, 9, 5, 3, "#f472b6", "#db2777");
    if (!isBack) {
      px.ell(28, 28, 7, 6, "#f0fdf4"); px.ell(44, 28, 7, 6, "#f0fdf4");
      px.eye(28, 28, 4, 4, "#f59e0b"); px.eye(44, 28, 4, 4, "#f59e0b");
      px.poly([[33, 30], [39, 30], [36, 36]], "#f59e0b", "#b45309");
    }
  }

  function drawAqualily(px, t, isBack) {
    const w = Math.round(Math.sin(t * 5) * 3);
    px.poly([[46, 48], [64, 39 + w], [68, 48 + w], [57, 56 + w], [46, 54]], "#0284c7", "#0369a1");
    px.poly([[50, 49], [62, 43 + w], [58, 52 + w]], "#7dd3fc");
    px.ell(25, 60, 7, 4, "#0369a1", "#0c4a6e");
    px.ell(45, 60, 7, 4, "#0369a1", "#0c4a6e");
    px.ell(35, 45, 16, 15, "#0ea5e9", "#0284c7", "#38bdf8");
    px.ell(35, 47, 10, 11, "#e0f2fe");
    px.poly([[19, 35], [27, 41], [35, 38], [43, 41], [51, 35], [43, 31], [27, 31]], "#22c55e", "#15803d");
    px.ell(35, 47, 5, 5, "#fde047", "#ca8a04");
    px.ell(21, 44, 5, 4, "#0284c7"); px.ell(49, 44, 5, 4, "#0284c7");
    px.ell(20, 19, 5, 5, "#0369a1"); px.ell(50, 19, 5, 5, "#0369a1");
    px.poly([[35, 6], [31, 16], [39, 16]], "#4ade80", "#16a34a");
    px.ell(35, 24, 15, 12, "#38bdf8", "#0284c7", "#bae6fd");
    px.ell(35, 28, 10, 7, "#f0f9ff");
    if (!isBack) {
      px.eye(28, 23, 3.5, 4, "#0369a1"); px.eye(42, 23, 3.5, 4, "#0369a1");
      px.ell(35, 27, 2.5, 2, INK);
      px.line(18, 27, 24, 27, INK); px.line(18, 30, 24, 29, INK);
      px.line(46, 27, 52, 27, INK); px.line(46, 29, 52, 30, INK);
    }
  }

  function drawAlgebrowl(px, t, isBack) {
    for (let i = 0; i < 3; i++) {
      const a = t * 2.5 + (i * Math.PI * 2) / 3;
      px.ell(36 + Math.cos(a) * 29, 24 + Math.sin(a) * 11, 3, 3, "#fde047", "#ca8a04");
    }
    const fl = Math.round(Math.sin(t * 4.5) * 2);
    px.poly([[20, 32], [5, 25 + fl], [9, 46 + fl], [21, 51]], "#3730a3", "#1e1b4b");
    px.poly([[52, 32], [67, 25 - fl], [63, 46 - fl], [51, 51]], "#3730a3", "#1e1b4b");
    px.poly([[27, 57], [24, 65], [30, 63], [32, 57]], "#eab308");
    px.poly([[45, 57], [48, 65], [42, 63], [40, 57]], "#eab308");
    px.ell(36, 41, 17, 18, "#4f46e5", "#312e81", "#818cf8");
    px.poly([[26, 35], [46, 35], [42, 57], [30, 57]], "#c7d2fe", "#a5b4fc");
    px.poly([[36, 38], [42, 46], [36, 54], [30, 46]], "#38bdf8", "#0284c7");
    px.poly([[22, 19], [14, 6], [30, 15]], "#312e81");
    px.poly([[50, 19], [58, 6], [42, 15]], "#312e81");
    px.ell(36, 23, 14, 12, "#6366f1", "#4338ca", "#a5b4fc");
    px.poly([[36, 11], [39, 16], [36, 20], [33, 16]], "#fde047");
    if (!isBack) {
      px.ell(29, 25, 6, 5, "#eab308"); px.ell(43, 25, 6, 5, "#eab308");
      px.eye(29, 25, 4, 4, "#0ea5e9"); px.eye(43, 25, 4, 4, "#0ea5e9");
      px.poly([[33, 29], [39, 29], [36, 34]], "#eab308");
    }
  }

  function drawPhotonix(px, t, isBack) {
    const fl = Math.round(Math.sin(t * 8) * 4);
    px.poly([[25, 32], [3, 16 + fl], [12, 30 + fl], [4, 38 + fl], [15, 42 + fl], [25, 42]], "#eab308", "#ca8a04");
    px.poly([[23, 33], [9, 23 + fl], [15, 36 + fl], [24, 39]], "#ef4444");
    px.poly([[47, 32], [69, 16 - fl], [60, 30 - fl], [68, 38 - fl], [57, 42 - fl], [47, 42]], "#eab308", "#ca8a04");
    px.poly([[49, 33], [63, 23 - fl], [57, 36 - fl], [48, 39]], "#ef4444");
    px.poly([[30, 53], [24, 67], [36, 60], [48, 67], [42, 53]], "#f97316", "#c2410c");
    px.poly([[33, 54], [36, 64], [39, 54]], "#fef08a");
    px.ell(36, 40, 13, 16, "#facc15", "#ca8a04", "#fef08a");
    px.ell(36, 43, 8, 11, "#fef9c3");
    px.poly([[36, 16], [28, 4], [34, 12], [36, 3], [39, 12], [45, 5], [39, 17]], "#ef4444", "#b91c1c");
    px.ell(36, 23, 11, 10, "#facc15", "#ca8a04");
    if (!isBack) {
      px.eye(31, 22, 3.2, 3.2, "#38bdf8", 1); px.eye(41, 22, 3.2, 3.2, "#38bdf8", -1);
      px.poly([[33, 25], [39, 25], [36, 32]], "#ef4444", "#991b1b");
    }
  }

  function drawAlchemix(px, t, isBack) {
    const bub = Math.round(Math.sin(t * 6) * 2);
    px.rect(28, 6 + Math.round(bub * 0.5), 16, 8, "#b45309", "#78350f");
    px.ell(23, 12 - bub, 3, 3, "#38bdf8"); px.ell(49, 10 + bub, 3.5, 3.5, "#f472b6");
    px.poly([[16, 40], [6, 31 + bub], [9, 45], [18, 48]], "#f97316", "#c2410c");
    px.poly([[56, 40], [66, 31 - bub], [63, 45], [54, 48]], "#38bdf8", "#0284c7");
    px.poly([[28, 15], [44, 15], [43, 27], [58, 52], [54, 62], [18, 62], [14, 52], [29, 27]], "#e0f2fe", "#bae6fd");
    px.rect(25, 13, 22, 5, "#bae6fd", "#7dd3fc");
    px.poly([[22, 37], [50, 37], [56, 52], [52, 60], [20, 60], [16, 52]], "#ec4899", "#be185d");
    px.ell(36, 37, 13, 3, "#fbcfe8");
    px.ell(26, 53 + Math.round(bub * 0.5), 3, 3, "#38bdf8");
    px.ell(46, 50 - Math.round(bub * 0.5), 2.5, 2.5, "#fde047");
    px.line(23, 35, 18, 50, "#ffffff", 2);
    if (!isBack) {
      px.eye(29, 44, 4, 4.2, "#fde047"); px.eye(43, 44, 4, 4.2, "#fde047");
      px.line(33, 50, 36, 52, "#ffffff"); px.line(36, 52, 39, 50, "#ffffff");
    }
  }

  function drawCrystalox(px, t, isBack) {
    px.poly([[23, 22], [13, 5], [29, 15]], "#38bdf8", "#0284c7");
    px.poly([[36, 18], [36, 3], [44, 17]], "#7dd3fc", "#0ea5e9");
    px.poly([[49, 22], [59, 5], [43, 15]], "#0284c7", "#0369a1");
    px.rect(18, 50, 12, 14, "#475569", "#334155");
    px.rect(42, 50, 12, 14, "#475569", "#334155");
    px.poly([[18, 25], [5, 29], [4, 49], [14, 52], [20, 40]], "#64748b", "#334155");
    px.poly([[7, 32], [15, 29], [14, 38], [6, 39]], "#38bdf8");
    px.poly([[54, 25], [67, 29], [68, 49], [58, 52], [52, 40]], "#64748b", "#334155");
    px.poly([[65, 32], [57, 29], [58, 38], [66, 39]], "#38bdf8");
    px.poly([[22, 17], [50, 17], [56, 34], [50, 52], [22, 52], [16, 34]], "#94a3b8", "#475569");
    px.poly([[26, 21], [46, 21], [50, 33], [45, 48], [27, 48], [22, 33]], "#cbd5e1", "#94a3b8");
    if (!isBack) {
      px.poly([[24, 26], [48, 26], [45, 33], [27, 33]], "#0f172a");
      px.ell(30, 29, 3, 2, "#f59e0b"); px.ell(42, 29, 3, 2, "#f59e0b");
      px.poly([[36, 36], [43, 41], [36, 46], [29, 41]], "#38bdf8", "#0284c7");
      px.ell(36, 41, 2.5, 2.5, "#ffffff");
    }
  }

  function drawVoltchip(px, t, isBack) {
    const z = Math.round(Math.sin(t * 9) * 2);
    px.poly([[49, 46], [60, 38 + z], [57, 33 + z], [68, 22 + z], [64, 37 + z], [69, 40 + z], [52, 52]], "#facc15", "#ca8a04");
    px.rect(18, 50, 9, 14, "#0c4a6e"); px.rect(42, 50, 9, 14, "#0c4a6e");
    px.ell(22, 63, 5, 3, "#facc15"); px.ell(46, 63, 5, 3, "#facc15");
    px.ell(35, 46, 16, 13, "#0284c7", "#0369a1", "#38bdf8");
    px.poly([[20, 36], [28, 44], [35, 39], [42, 44], [50, 36], [43, 31], [27, 31]], "#38bdf8", "#0284c7");
    px.rect(30, 43, 10, 8, "#0f172a"); px.rect(32, 45, 6, 4, "#facc15");
    px.poly([[21, 19], [14, 5], [30, 15]], "#0c4a6e"); px.poly([[20, 17], [17, 9], [27, 15]], "#facc15");
    px.poly([[49, 19], [56, 5], [40, 15]], "#0c4a6e"); px.poly([[50, 17], [53, 9], [43, 15]], "#facc15");
    px.poly([[20, 24], [27, 15], [43, 15], [50, 24], [45, 35], [35, 37], [25, 35]], "#0284c7", "#0369a1");
    px.poly([[26, 28], [44, 28], [35, 36]], "#bae6fd");
    if (!isBack) {
      px.eye(28, 25, 3.5, 3.2, "#facc15", 1); px.eye(42, 25, 3.5, 3.2, "#facc15", -1);
      px.ell(35, 30, 2, 1.5, INK);
    }
  }

  function drawTerragon(px, t, isBack) {
    px.poly([[48, 49], [65, 46], [68, 53], [51, 58]], "#b45309", "#78350f");
    px.poly([[63, 42], [70, 48], [64, 54]], "#10b981", "#047857");
    px.poly([[32, 14], [36, 4], [40, 14]], "#10b981", "#047857");
    px.poly([[21, 18], [15, 8], [27, 15]], "#10b981", "#047857");
    px.poly([[51, 18], [57, 8], [45, 15]], "#10b981", "#047857");
    px.rect(19, 50, 11, 14, "#92400e", "#78350f");
    px.rect(42, 50, 11, 14, "#92400e", "#78350f");
    px.ell(36, 43, 17, 16, "#d97706", "#b45309", "#f59e0b");
    px.ell(36, 46, 11, 12, "#fde68a", "#fcd34d");
    px.poly([[19, 36], [6, 37], [4, 50], [15, 53], [21, 46]], "#78350f", "#451a03");
    px.ell(10, 44, 3.5, 3.5, "#10b981");
    px.poly([[53, 36], [66, 37], [68, 50], [57, 53], [51, 46]], "#78350f", "#451a03");
    px.ell(62, 44, 3.5, 3.5, "#10b981");
    px.poly([[21, 20], [28, 13], [44, 13], [51, 20], [48, 33], [36, 36], [24, 33]], "#d97706", "#b45309");
    if (!isBack) {
      px.eye(29, 23, 3.5, 3.2, "#ef4444", 1); px.eye(43, 23, 3.5, 3.2, "#ef4444", -1);
      px.poly([[28, 29], [44, 29], [42, 34], [30, 34]], "#fef3c7");
    }
  }

  function drawPrismyx(px, t, isBack) {
    const w = Math.round(Math.sin(t * 5.8) * 3);
    px.poly([[47, 46], [66, 29 + w], [69, 39 + w], [53, 52]], "#8b5cf6", "#6d28d9");
    px.poly([[60, 34 + w], [68, 32 + w], [66, 39 + w]], "#f59e0b");
    px.poly([[48, 50], [65, 47 - w], [64, 57 - w], [49, 57]], "#a78bfa", "#7c3aed");
    px.poly([[59, 49 - w], [65, 50 - w], [63, 56 - w]], "#22d3ee");
    px.rect(21, 50, 7, 14, "#5b21b6"); px.rect(40, 50, 7, 14, "#5b21b6");
    px.ell(35, 46, 14, 13, "#8b5cf6", "#6d28d9", "#c4b5fd");
    px.poly([[22, 35], [29, 46], [35, 43], [41, 46], [48, 35], [35, 31]], "#f5f3ff", "#ddd6fe");
    px.poly([[21, 19], [11, 5], [29, 14]], "#7c3aed"); px.poly([[20, 17], [15, 9], [26, 14]], "#f59e0b");
    px.poly([[49, 19], [59, 5], [41, 14]], "#7c3aed"); px.poly([[50, 17], [55, 9], [44, 14]], "#22d3ee");
    px.poly([[21, 23], [28, 14], [42, 14], [49, 23], [43, 34], [35, 36], [27, 34]], "#8b5cf6", "#6d28d9");
    px.poly([[35, 15], [38, 19], [35, 24], [32, 19]], "#22d3ee");
    if (!isBack) {
      px.eye(28, 25, 3.5, 3.8, "#22d3ee"); px.eye(42, 25, 3.5, 3.8, "#22d3ee");
      px.ell(35, 30, 2, 1.5, INK);
    }
  }

  function drawLeafsprite(px, t, isBack) {
    const sw = Math.round(Math.sin(t * 6) * 2);
    px.ell(27, 15 + sw, 8, 5, "#22c55e", "#15803d");
    px.ell(45, 15 - sw, 8, 5, "#22c55e", "#15803d");
    px.poly([[30, 19], [36, 5], [42, 19]], "#facc15", "#ca8a04");
    px.ell(28, 60, 6, 4, "#15803d"); px.ell(44, 60, 6, 4, "#15803d");
    px.ell(36, 41, 17, 18, "#4ade80", "#16a34a", "#bbf7d0");
    px.poly([[19, 41], [28, 51], [36, 46], [44, 51], [53, 41], [49, 33], [23, 33]], "#16a34a", "#15803d");
    if (!isBack) {
      px.eye(29, 33, 3.5, 4, "#0f172a"); px.eye(43, 33, 3.5, 4, "#0f172a");
      px.ell(24, 37, 2.5, 1.5, "#f472b6"); px.ell(48, 37, 2.5, 1.5, "#f472b6");
    }
  }

  function drawDroplet(px, t, isBack) {
    const b = Math.round(Math.sin(t * 7) * 2);
    px.ell(27, 11 + b, 3.5, 3.5, "#bae6fd"); px.ell(45, 13 - b, 3, 3, "#bae6fd");
    px.poly([[18, 40], [5, 32 + b], [9, 48], [21, 50]], "#0284c7", "#0369a1");
    px.poly([[54, 40], [67, 32 - b], [63, 48], [51, 50]], "#0284c7", "#0369a1");
    for (let y = 10; y <= 62; y++) {
      const p = (y - 10) / 52;
      const hw = p < 0.7 ? Math.pow(p / 0.7, 0.85) * 19 : Math.cos(((p - 0.7) / 0.3) * Math.PI * 0.5) * 19;
      for (let x = Math.round(36 - hw); x <= Math.round(36 + hw); x++) {
        px.set(x, y, p > 0.78 ? "#0284c7" : x < 31 && p > 0.3 && p < 0.6 ? "#bae6fd" : "#38bdf8");
      }
    }
    if (!isBack) {
      px.eye(29, 41, 3.5, 4, "#0369a1"); px.eye(43, 41, 3.5, 4, "#0369a1");
      px.line(33, 47, 36, 49, INK); px.line(36, 49, 39, 47, INK);
    }
  }

  function drawSparkrat(px, t, isBack) {
    const z = Math.round(Math.sin(t * 10) * 2);
    px.poly([[47, 48], [58, 39 + z], [54, 35 + z], [68, 21 + z], [63, 36 + z], [67, 40 + z], [49, 54]], "#eab308", "#ca8a04");
    px.poly([[25, 20], [15, 5], [31, 16]], "#facc15"); px.poly([[19, 10], [15, 5], [24, 11]], INK);
    px.poly([[47, 20], [57, 5], [41, 16]], "#facc15"); px.poly([[53, 10], [57, 5], [48, 11]], INK);
    px.ell(26, 60, 6, 3.5, "#ca8a04"); px.ell(45, 60, 6, 3.5, "#ca8a04");
    px.ell(35, 45, 16, 15, "#facc15", "#eab308", "#fef08a");
    px.ell(35, 48, 10, 9, "#fef9c3");
    px.ell(35, 25, 14, 12, "#facc15", "#eab308", "#fef08a");
    if (!isBack) {
      px.eye(29, 23, 3.2, 3.6, "#0f172a"); px.eye(41, 23, 3.2, 3.6, "#0f172a");
      px.ell(24, 28, 3.5, 3, "#ef4444"); px.ell(46, 28, 3.5, 3, "#ef4444");
    } else {
      px.rect(26, 39, 18, 4, "#92400e"); px.rect(28, 47, 14, 4, "#92400e");
    }
  }

  function drawGearbug(px, t, isBack) {
    for (let i = 0; i < 3; i++) {
      const ly = 37 + i * 8;
      px.line(20, ly, 9, ly + 4, "#334155", 2); px.line(9, ly + 4, 6, ly + 11, "#334155", 2);
      px.line(52, ly, 63, ly + 4, "#334155", 2); px.line(63, ly + 4, 66, ly + 11, "#334155", 2);
    }
    const sp = t * 3.5;
    for (let i = 0; i < 8; i++) {
      const a = sp + (i * Math.PI) / 4;
      px.ell(36 + Math.cos(a) * 16, 27 + Math.sin(a) * 10, 3.2, 3.2, "#cbd5e1", "#64748b");
    }
    px.ell(36, 41, 18, 16, "#94a3b8", "#475569", "#e2e8f0");
    px.line(36, 26, 36, 56, "#334155", 2);
    px.ell(36, 27, 9, 5, "#f97316", "#c2410c");
    px.poly([[26, 24], [17, 11], [25, 15], [30, 22]], "#475569");
    px.poly([[46, 24], [55, 11], [47, 15], [42, 22]], "#475569");
    if (!isBack) {
      px.ell(28, 35, 4, 3, "#ef4444"); px.set(27, 34, "#fef08a");
      px.ell(44, 35, 4, 3, "#ef4444"); px.set(43, 34, "#fef08a");
    }
  }

  // ========================================================================
  // MAIN ENTRYPOINT: Blit 72x72 Crisp Pixel Buffer onto Target Canvas!
  // ========================================================================
  function drawMonster(ctx, speciesId, cx, cy, scale = 3.0, time = 0, opts = {}) {
    const resolved = speciesId === "bytefox" ? "fitbot" : speciesId;
    const isBack = Boolean(opts.isBack);
    const isMega = Boolean(opts.isMega);

    const px = createPixelBuffer();
    switch (resolved) {
      case "fitbot":        drawFitbot(px, time, isBack); break;
      case "florabio":      drawFlorabio(px, time, isBack); break;
      case "aqualily":      drawAqualily(px, time, isBack); break;
      case "algebrowl":     drawAlgebrowl(px, time, isBack); break;
      case "photonix":      drawPhotonix(px, time, isBack); break;
      case "alchemix":      drawAlchemix(px, time, isBack); break;
      case "crystalox":     drawCrystalox(px, time, isBack); break;
      case "voltchip":      drawVoltchip(px, time, isBack); break;
      case "terragon":      drawTerragon(px, time, isBack); break;
      case "prismyx":       drawPrismyx(px, time, isBack); break;
      case "leafsprite":    drawLeafsprite(px, time, isBack); break;
      case "droplet":       drawDroplet(px, time, isBack); break;
      case "sparkrat":      drawSparkrat(px, time, isBack); break;
      case "gearbug":       drawGearbug(px, time, isBack); break;
      case "drl_metagolem": drawBossBook(px, time, isMega); break;
      case "gpa_phantom":   drawBossGpa(px, time, isMega); break;
      default:              drawFitbot(px, time, isBack); break;
    }
    px.flushToBuffer(INK);

    const drawSize = Math.round(scale * 36);
    const bob = Math.round(Math.sin(time * (isMega ? 6.5 : 4.2)) * scale * 1.4);
    const dx = Math.round(cx - drawSize / 2 + (opts.shakeX || 0));
    const dy = Math.round(cy - drawSize / 2 + bob + (opts.shakeY || 0));

    // Grounded elliptical pixel shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.30)";
    ctx.beginPath();
    ctx.ellipse(Math.round(cx + (opts.shakeX || 0)), Math.round(cy + drawSize * 0.42), Math.round(drawSize * 0.32), Math.round(drawSize * 0.09), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (opts.hitFlash) ctx.filter = "brightness(3.2)";
    ctx.drawImage(buf, dx, dy, drawSize, drawSize);
    ctx.restore();
  }

  return { drawMonster };
})();
