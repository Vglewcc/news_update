/* ==========================================================================
   HCMUS RPG — True Crisp Pixel Art Character, Portrait & Battle Trainer Engine
   - Overworld Sprites: Crisp 32x32 integer pixel grid + automatic 1px ink outline
   - Battle Student Trainer: Crisp 72x72 Gen 5 pixel grid (White HCMUS Raglan Polo
     + Navy Shoulders + Backpack + FIT-BOT Keychain + Glowing NewsHub Tablet!)
   - Dialogue Portraits: Crisp 64x64 pixel-art bust portraits + Boss Book/Reaper!
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.SpritesChars = (() => {
  const INK = "#0b1120";

  const OUTFITS = {
    player: {
      hair: "#1e293b", hairHi: "#475569", skin: "#fbd4b4", skinSh: "#e4ad84",
      shirt: "#f8fafc", shirtSh: "#cbd5e1", shoulder: "#0f2557", collar: "#ffffff",
      pants: "#1e293b", shoe: "#2563eb", backpack: "#1e3a8a", style: "raglan", eye: "#1e3a8a",
    },
    navy: {
      hair: "#27272a", hairHi: "#52525b", skin: "#f7cfaa", skinSh: "#dfa87f",
      shirt: "#0f2557", shirtSh: "#09183b", shoulder: "#0f2557", collar: "#f8fafc",
      pants: "#334155", shoe: "#e2e8f0", style: "navy_polo", eye: "#0f172a",
    },
    maroon: {
      hair: "#3b1d12", hairHi: "#6d3b27", skin: "#fbd4b4", skinSh: "#e4ad84",
      shirt: "#6b1b29", shirtSh: "#4c101b", shoulder: "#6b1b29", collar: "#ffffff",
      pants: "#1e293b", shoe: "#0f172a", style: "maroon_polo", hairLong: true, eye: "#451a03",
    },
    prof: {
      hair: "#94a3b8", hairHi: "#e2e8f0", skin: "#f6c9a4", skinSh: "#d9a278",
      shirt: "#f8fafc", shirtSh: "#dbeafe", shoulder: "#ffffff", collar: "#2563eb",
      pants: "#334155", shoe: "#451a03", glasses: true, mustache: true, coat: true, tie: "#dc2626", eye: "#334155",
    },
    assist: {
      hair: "#3f2e21", hairHi: "#78573f", skin: "#fbd4b4", skinSh: "#e4ad84",
      shirt: "#e0f2fe", shirtSh: "#bae6fd", shoulder: "#38bdf8", collar: "#ffffff",
      pants: "#1e3a8a", shoe: "#0284c7", coat: true, ponytail: true, eye: "#0369a1",
    },
    guard: {
      hair: "#1e293b", hairHi: "#475569", skin: "#eab68e", skinSh: "#cb9369",
      shirt: "#7dd3fc", shirtSh: "#38bdf8", shoulder: "#0284c7", collar: "#0369a1",
      pants: "#0f172a", shoe: "#090d16", cap: "#0f2557", badge: true, eye: "#0f172a",
    },
    nurse: {
      hair: "#ec4899", hairHi: "#fbcfe8", skin: "#fde0c8", skinSh: "#ebbc98",
      shirt: "#fce7f3", shirtSh: "#fbcfe8", shoulder: "#f472b6", collar: "#ffffff",
      pants: "#be185d", shoe: "#f8fafc", cap: "#ffffff", nurseCap: true, hairLong: true, eye: "#be185d",
    },
    shop: {
      hair: "#5c2d0e", hairHi: "#92400e", skin: "#f7cfaa", skinSh: "#dfa87f",
      shirt: "#f8fafc", shirtSh: "#e2e8f0", shoulder: "#16a34a", collar: "#15803d",
      pants: "#1e293b", shoe: "#166534", apron: "#16a34a", cap: "#15803d", eye: "#14532d",
    },
    gym: {
      hair: "#b91c1c", hairHi: "#f87171", skin: "#f0be96", skinSh: "#d3986d",
      shirt: "#f59e0b", shirtSh: "#d97706", shoulder: "#1e293b", collar: "#fef08a",
      pants: "#0f172a", shoe: "#ef4444", headband: "#dc2626", spiky: true, eye: "#991b1b",
    },
    rival: {
      hair: "#0f172a", hairHi: "#38bdf8", skin: "#fbd4b4", skinSh: "#e4ad84",
      shirt: "#1e293b", shirtSh: "#0f172a", shoulder: "#f97316", collar: "#38bdf8",
      pants: "#0f172a", shoe: "#f97316", spiky: true, eye: "#0284c7",
    },
    tired_white: {
      hair: "#1e293b", hairHi: "#475569", skin: "#e9d5c5", skinSh: "#cbb19e",
      shirt: "#f1f5f9", shirtSh: "#cbd5e1", shoulder: "#0f2557", collar: "#ffffff",
      pants: "#1e293b", shoe: "#334155", style: "raglan", tired: true, eye: "#475569",
    },
    tired_navy: {
      hair: "#27272a", hairHi: "#52525b", skin: "#e6cfc0", skinSh: "#c5a998",
      shirt: "#0f2557", shirtSh: "#09183b", shoulder: "#0f2557", collar: "#e2e8f0",
      pants: "#334155", shoe: "#64748b", style: "navy_polo", tired: true, eye: "#475569",
    },
    tired_maroon: {
      hair: "#3b1d12", hairHi: "#6d3b27", skin: "#e9d5c5", skinSh: "#cbb19e",
      shirt: "#6b1b29", shirtSh: "#4c101b", shoulder: "#6b1b29", collar: "#e2e8f0",
      pants: "#1e293b", shoe: "#0f172a", style: "maroon_polo", hairLong: true, tired: true, eye: "#475569",
    },
  };

  function makeGrid(size) {
    const cv = document.createElement("canvas");
    cv.width = size;
    cv.height = size;
    const gctx = cv.getContext("2d");
    gctx.imageSmoothingEnabled = false;
    return { cv, gctx, size };
  }

  const owBuf = makeGrid(32);
  const trBuf = makeGrid(72);
  const ptBuf = makeGrid(64);

  function createRaster(size) {
    const cells = new Array(size * size).fill(null);

    function set(x, y, col) {
      const ix = Math.round(x), iy = Math.round(y);
      if (ix < 1 || ix >= size - 1 || iy < 1 || iy >= size - 1) return;
      cells[iy * size + ix] = col;
    }

    function rect(x, y, w, h, col, dither = null) {
      const x0 = Math.round(x), y0 = Math.round(y);
      const x1 = Math.round(x + w), y1 = Math.round(y + h);
      for (let py = y0; py < y1; py++) {
        for (let px = x0; px < x1; px++) {
          set(px, py, dither && (px + py) % 2 === 0 ? dither : col);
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

    function ell(cx, cy, rx, ry, col, shade = null, hi = null) {
      const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
      const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
      for (let py = y0; py <= y1; py++) {
        for (let px = x0; px <= x1; px++) {
          const nx = (px - cx) / Math.max(1, rx), ny = (py - cy) / Math.max(1, ry);
          const d = nx * nx + ny * ny;
          if (d <= 1.0) {
            let c = col;
            if (shade && (ny > 0.36 || (ny > 0.16 && (px + py) % 2 === 0))) c = shade;
            else if (hi && ny < -0.32 && nx < 0.2 && d < 0.72) c = hi;
            set(px, py, c);
          }
        }
      }
    }

    function poly(pts, col, shade = null) {
      let minY = size, maxY = 0;
      for (const p of pts) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
      const yStart = Math.max(1, Math.floor(minY)), yEnd = Math.min(size - 2, Math.ceil(maxY));
      const span = Math.max(1, yEnd - yStart);
      for (let y = yStart; y <= yEnd; y++) {
        const xs = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
          if ((yi > y) !== (yj > y)) xs.push(xi + ((y - yi) * (xj - xi)) / (yj - yi));
        }
        xs.sort((a, b) => a - b);
        const relY = (y - yStart) / span;
        for (let k = 0; k < xs.length; k += 2) {
          if (xs[k + 1] === undefined) break;
          for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) {
            set(x, y, shade && (relY > 0.68 || (relY > 0.54 && (x + y) % 2 === 0)) ? shade : col);
          }
        }
      }
    }

    function flush(target, outlineCol = INK, flipX = false) {
      const out = cells.slice();
      for (let y = 1; y < size - 1; y++) {
        for (let x = 1; x < size - 1; x++) {
          if (cells[y * size + x] !== null) continue;
          if (
            cells[(y - 1) * size + x] !== null ||
            cells[(y + 1) * size + x] !== null ||
            cells[y * size + (x - 1)] !== null ||
            cells[y * size + (x + 1)] !== null
          ) {
            out[y * size + x] = outlineCol;
          }
        }
      }
      target.gctx.clearRect(0, 0, size, size);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const c = out[y * size + x];
          if (c) {
            target.gctx.fillStyle = c;
            target.gctx.fillRect(flipX ? size - 1 - x : x, y, 1, 1);
          }
        }
      }
    }

    return { set, rect, line, ell, poly, flush };
  }

  // ========================================================================
  // 1. CRISP 32x32 PIXEL-ART OVERWORLD CHARACTER SPRITE
  // ========================================================================
  function drawCharacter(ctx, x, y, size = 32, role = "player", dir = "down", animTime = 0, moving = false, sprinting = false) {
    const o = OUTFITS[role] || OUTFITS.player;
    const walkFreq = sprinting ? 13 : 8.5;
    const stride = moving ? Math.sin(animTime * walkFreq) : 0;
    const bob = moving ? Math.round(Math.abs(Math.sin(animTime * walkFreq)) * 2) : (Math.sin(animTime * 2.5) > 0.35 ? 1 : 0);
    const isSide = dir === "left" || dir === "right";
    const px = createRaster(32);

    const lf = Math.round(stride * 2);
    const rf = -lf;
    const by = o.tired ? 1 - Math.min(1, bob) : -bob;

    // Legs & Sneakers
    if (!isSide) {
      px.rect(11, 23 + by + Math.min(0, lf), 4, 4, o.pants);
      px.rect(10, 27 + by + Math.min(0, lf), 5, 3, o.shoe);
      px.rect(10, 29 + by + Math.min(0, lf), 5, 1, "#ffffff");
      px.rect(17, 23 + by + Math.min(0, rf), 4, 4, o.pants);
      px.rect(17, 27 + by + Math.min(0, rf), 5, 3, o.shoe);
      px.rect(17, 29 + by + Math.min(0, rf), 5, 1, "#ffffff");
    } else {
      px.rect(14 + rf, 23 + by, 4, 4, o.pants);
      px.rect(13 + rf, 27 + by, 6, 3, o.shoe);
      px.rect(14 + lf, 23 + by, 4, 4, o.pants);
      px.rect(13 + lf, 27 + by, 6, 3, o.shoe);
    }

    // Backpack (side)
    if (o.backpack && isSide) px.rect(8, 15 + by, 5, 9, o.backpack, "#172554");

    // Torso, Sleeves & Hands
    if (!isSide) {
      px.rect(7, 16 + by + Math.round(rf * 0.5), 3, 5, o.shoulder);
      px.rect(7, 21 + by + Math.round(rf * 0.5), 3, 2, o.skin);
      px.rect(22, 16 + by + Math.round(lf * 0.5), 3, 5, o.shoulder);
      px.rect(22, 21 + by + Math.round(lf * 0.5), 3, 2, o.skin);

      px.rect(10, 15 + by, 12, 9, o.shirt, o.shirtSh);
      if (o.style === "raglan") {
        px.rect(10, 15 + by, 3, 4, o.shoulder);
        px.rect(19, 15 + by, 3, 4, o.shoulder);
      }
      px.rect(12, 14 + by, 8, 2, o.collar);

      if (dir === "down") {
        if (o.style === "raglan") {
          px.rect(15, 16 + by, 2, 3, "#0f2557");
          px.rect(18, 17 + by, 2, 2, "#2563eb");
        }
        if (o.coat) {
          px.rect(14, 16 + by, 4, 7, "#bae6fd");
          if (o.tie) px.rect(15, 16 + by, 2, 5, o.tie);
        }
        if (o.apron) px.rect(11, 17 + by, 10, 6, o.apron);
        if (o.badge) { px.rect(18, 17 + by, 2, 2, "#facc15"); px.rect(10, 22 + by, 12, 1, "#0f172a"); }
      } else if (dir === "up") {
        if (o.backpack) {
          px.rect(11, 15 + by, 10, 8, o.backpack, "#172554");
          px.rect(13, 19 + by, 6, 3, "#2563eb");
        } else if (o.style === "navy_polo") {
          px.rect(12, 17 + by, 8, 1, "#e2e8f0");
          px.rect(13, 19 + by, 6, 1, "#e2e8f0");
        }
      }
    } else {
      px.rect(11, 15 + by, 10, 9, o.shirt, o.shirtSh);
      px.rect(13 + Math.round(lf * 0.5), 16 + by, 4, 5, o.shoulder);
      px.rect(14 + Math.round(lf * 0.5), 21 + by, 3, 2, o.skin);
    }

    // Head, Hair & Face
    if (o.hairLong) px.rect(9, 8 + by, 14, 9, o.hair);
    px.ell(16, 10 + by, 6.5, 5.5, o.skin, o.skinSh);
    // Hair cap + bangs
    px.ell(16, 7 + by, 7, 4.5, o.hair, null, o.hairHi);
    px.rect(9, 7 + by, 14, 2, o.hair);
    if (dir === "up") {
      px.rect(10, 8 + by, 12, 6, o.hair);
    } else {
      px.set(11, 9 + by, o.hair); px.set(15, 9 + by, o.hair); px.set(20, 9 + by, o.hair);
    }
    if (o.spiky) {
      px.poly([[10, 5 + by], [9, 2 + by], [14, 4 + by], [16, 1 + by], [19, 4 + by], [23, 2 + by], [22, 5 + by]], o.hair);
    }

    if (dir === "down") {
      if (o.tired) {
        // Exhausted half-closed droopy eyes + dark purple under-eye bags + messy sweat drop!
        px.line(11, 10 + by, 14, 10 + by, INK);
        px.line(18, 10 + by, 21, 10 + by, INK);
        px.rect(12, 11 + by, 2, 1, "#6b21a8"); // Dark eyebag
        px.rect(18, 11 + by, 2, 1, "#6b21a8");
        px.line(14, 13 + by, 18, 13 + by, "#64748b"); // Tired flat/wavy frown
        px.rect(22, 8 + by, 1, 2, "#38bdf8"); // Sweat drop
        // Floating dark purple gloom streaks above messy hair!
        if (Math.floor(animTime * 3) % 2 === 0) {
          px.line(10, 2 + by, 10, 5 + by, "#7e22ce");
          px.line(13, 1 + by, 13, 4 + by, "#9333ea");
          px.line(21, 2 + by, 21, 5 + by, "#7e22ce");
        }
      } else {
        px.rect(12, 10 + by, 2, 2, INK); px.set(12, 10 + by, "#ffffff");
        px.rect(18, 10 + by, 2, 2, INK); px.set(18, 10 + by, "#ffffff");
        px.set(11, 12 + by, "#f472b6"); px.set(20, 12 + by, "#f472b6");
      }
      if (o.glasses) {
        px.line(11, 9 + by, 21, 9 + by, "#d97706");
        px.line(11, 12 + by, 14, 12 + by, "#d97706");
        px.line(18, 12 + by, 21, 12 + by, "#d97706");
      }
      if (o.mustache) px.rect(14, 13 + by, 4, 1, "#e2e8f0");
    } else if (isSide) {
      px.rect(19, 10 + by, 2, 2, INK); px.set(19, 10 + by, "#ffffff");
      if (o.glasses) px.line(18, 9 + by, 21, 9 + by, "#d97706");
    }

    if (o.cap) {
      px.rect(10, 3 + by, 12, 3, o.cap);
      if (o.nurseCap) { px.set(16, 3 + by, "#ef4444"); px.rect(15, 4 + by, 3, 1, "#ef4444"); px.set(16, 5 + by, "#ef4444"); }
      else px.rect(15, 4 + by, 2, 1, "#facc15");
    }
    if (o.headband) px.rect(9, 7 + by, 14, 2, o.headband);

    px.flush(owBuf, INK, dir === "left");

    // Grounded elliptical shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.30)";
    ctx.beginPath();
    ctx.ellipse(Math.round(x + size / 2), Math.round(y + size * 0.91), Math.round(size * 0.30), Math.round(size * 0.11), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(owBuf.cv, Math.round(x), Math.round(y), size, size);
    ctx.restore();
  }

  // ========================================================================
  // 2. CRISP 64x64 PIXEL-ART RPG DIALOGUE BUST PORTRAIT
  // ========================================================================
  function drawPortrait(ctx, role = "prof") {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    if (role === "boss_drl" || role === "boss_gpa") {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, role === "boss_drl" ? "#581c87" : "#312e81");
      g.addColorStop(1, "#090d16");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      if (window.HCMUSGame.SpritesMonsters) {
        window.HCMUSGame.SpritesMonsters.drawMonster(ctx, role === "boss_drl" ? "drl_metagolem" : "gpa_phantom", W / 2, H / 2, W / 38, 0.4);
      }
      return;
    }

    const o = OUTFITS[role] || OUTFITS.player;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1d4ed8");
    g.addColorStop(1, "#0f172a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const px = createRaster(64);
    // Shoulders & Clothing
    px.rect(10, 44, 44, 19, o.shirt, o.shirtSh);
    if (o.style === "raglan") {
      px.rect(10, 44, 12, 19, o.shoulder);
      px.rect(42, 44, 12, 19, o.shoulder);
      px.rect(30, 48, 4, 14, "#0f2557");
      px.ell(40, 54, 3, 3, "#2563eb", "#1d4ed8", "#ffffff");
    }
    if (o.coat) {
      px.rect(24, 46, 16, 17, "#bae6fd");
      if (o.tie) px.poly([[30, 47], [34, 47], [35, 62], [29, 62]], o.tie);
    }
    px.rect(26, 38, 12, 9, o.skinSh);
    px.rect(21, 43, 22, 5, o.collar);
    if (o.hairLong) px.rect(14, 19, 36, 30, o.hair);

    // Ears & Face
    px.ell(16, 29, 3.5, 4.5, o.skin, o.skinSh);
    px.ell(48, 29, 3.5, 4.5, o.skin, o.skinSh);
    px.ell(32, 28, 15, 15, o.skin, o.skinSh);

    // Sculpted Pixel Hair Crown & Bangs
    px.ell(32, 19, 16.5, 11.5, o.hair, null, o.hairHi);
    px.poly([[15, 22], [17, 29], [22, 22], [27, 26], [32, 20], [37, 26], [42, 22], [47, 29], [49, 22], [47, 14], [17, 14]], o.hair);
    px.rect(22, 12, 14, 2, o.hairHi);

    // Pixel Eyes w/ White Sclera, Colored Iris & Crisp Catchlight (or Exhausted Dark Eyebags!)
    if (o.tired) {
      // Messy stray hair + dark purple gloom lines at top of portrait
      px.line(14, 4, 14, 12, "#7e22ce", 2);
      px.line(18, 3, 18, 10, "#9333ea", 1);
      px.line(48, 4, 48, 12, "#7e22ce", 2);
      // Heavy droopy eyelids + deep purple eye-bags + cold sweat drop!
      [24, 40].forEach((ex) => {
        px.rect(ex - 3, 28, 6, 4, "#ffffff");
        px.rect(ex - 2, 29, 4, 3, "#475569");
        px.rect(ex - 1, 30, 2, 2, INK);
        px.rect(ex - 4, 26, 8, 2, o.skinSh); // Heavy droopy lid
        px.line(ex - 4, 28, ex + 3, 28, INK, 1);
        px.line(ex - 3, 33, ex + 2, 33, "#6b21a8", 2); // Deep dark circles!
        px.line(ex - 4, 24, ex + 3, 25, o.hair, 1);
      });
      px.rect(45, 22, 3, 5, "#38bdf8"); px.set(46, 23, "#ffffff"); // Sweat drop
      px.line(28, 38, 30, 37, "#64748b", 1); px.line(30, 37, 34, 38, "#64748b", 1); px.line(34, 38, 36, 37, "#64748b", 1);
    } else {
      [24, 40].forEach((ex) => {
        px.rect(ex - 3, 26, 6, 7, "#ffffff");
        px.rect(ex - 2, 27, 4, 5, o.eye || "#1e3a8a");
        px.rect(ex - 1, 29, 2, 3, INK);
        px.rect(ex - 2, 27, 2, 2, "#ffffff");
        px.line(ex - 4, 24, ex + 3, 24, o.hair, 1);
      });
      px.rect(19, 34, 3, 2, "#f472b6"); px.rect(42, 34, 3, 2, "#f472b6");
      px.line(29, 37, 35, 37, "#9a3412", 1);
    }

    if (o.glasses) {
      px.line(19, 25, 29, 25, "#d97706"); px.line(19, 33, 29, 33, "#d97706");
      px.line(19, 25, 19, 33, "#d97706"); px.line(29, 25, 29, 33, "#d97706");
      px.line(35, 25, 45, 25, "#d97706"); px.line(35, 33, 45, 33, "#d97706");
      px.line(35, 25, 35, 33, "#d97706"); px.line(45, 25, 45, 33, "#d97706");
      px.line(30, 29, 34, 29, "#d97706");
    }
    if (o.mustache) px.rect(26, 35, 12, 3, "#e2e8f0", "#cbd5e1");
    if (o.cap) {
      px.rect(17, 6, 30, 8, o.cap);
      if (o.nurseCap) { px.rect(30, 7, 4, 6, "#ef4444"); px.rect(28, 9, 8, 2, "#ef4444"); }
      else px.rect(30, 8, 4, 4, "#facc15");
    }
    if (o.headband) px.rect(15, 16, 34, 4, o.headband);

    px.flush(ptBuf, INK);
    ctx.drawImage(ptBuf.cv, 0, 0, W, H);
  }

  // ========================================================================
  // 3. CRISP 72x72 GEN 5 PIXEL-ART BATTLE TRAINER: SINH VIÊN HCMUS ÁO TRẮNG!
  // ========================================================================
  function drawStudentBattleBack(ctx, cx, cy, scale = 3.5, time = 0, opts = {}) {
    const px = createRaster(72);

    // Dark Navy Jeans Lower Stance
    px.rect(20, 53, 12, 15, "#1e293b", "#0f172a");
    px.rect(36, 53, 12, 15, "#1e293b", "#0f172a");

    // Outstretched Right Commanding Arm (Dark Navy Raglan Sleeve + White Cuff + NewsHub Tablet!)
    px.poly([[45, 29], [61, 23], [63, 32], [47, 40]], "#0f2557", "#09183b");
    px.line(58, 24, 60, 32, "#ffffff", 2);
    px.ell(63, 27, 4, 3.5, "#fbd4b4", "#e4ad84");
    // Glowing NewsHub / fit@hcmus Code Tablet!
    px.rect(57, 11, 11, 13, "#0f172a");
    px.rect(58, 12, 9, 11, "#0284c7", "#38bdf8");
    px.rect(59, 14, 6, 2, "#fef08a");
    px.rect(59, 18, 5, 1, "#ffffff");
    px.rect(59, 20, 7, 1, "#bae6fd");

    // Official HCMUS White Raglan Polo Torso (with subtle pixel dither shading!)
    px.poly([[18, 27], [49, 27], [48, 55], [19, 55]], "#f8fafc", "#cbd5e1");

    // Left Dark Navy Raglan Shoulder & Sleeve + White Cuff + Hand
    px.poly([[24, 26], [11, 31], [9, 46], [20, 47], [22, 36]], "#0f2557", "#09183b");
    px.line(10, 44, 19, 45, "#ffffff", 2);
    px.ell(14, 49, 4, 3.5, "#fbd4b4", "#e4ad84");

    // Crisp White Polo Collar w/ Navy Stripe
    px.rect(25, 23, 19, 6, "#ffffff", "#e2e8f0");
    px.line(27, 27, 42, 27, "#1e3a8a", 1);

    // Navy Campus Backpack + Pocket + Cute Pixel FIT-BOT Keychain!
    px.rect(21, 30, 23, 22, "#1e3a8a", "#172554");
    px.rect(24, 40, 17, 9, "#1d4ed8", "#1e40af");
    px.line(26, 42, 39, 42, "#93c5fd", 1);
    // Tiny FIT-BOT keychain!
    px.ell(44, 46, 3, 3.5, "#ffffff", "#cbd5e1");
    px.rect(43, 45, 2, 2, "#090d16");
    px.set(43, 45, "#38bdf8");

    // Neck, Sculpted 3/4 Face Profile, Ear & Layered Pixel Anime Hair!
    px.rect(29, 19, 10, 6, "#e4ad84");
    px.ell(35, 16, 12, 11, "#fbd4b4", "#e4ad84");
    px.ell(44, 17, 3, 3.5, "#fbd4b4");
    px.poly([
      [21, 18], [21, 9], [28, 4], [39, 4], [47, 9], [48, 17],
      [43, 15], [40, 22], [33, 24], [25, 23]
    ], "#1e293b", "#0f172a");
    px.line(27, 8, 39, 8, "#475569", 2);
    px.line(29, 11, 36, 11, "#334155", 1);

    px.flush(trBuf, INK);

    const drawSize = Math.round(scale * 36);
    const bob = Math.round(Math.sin(time * 4.2) * scale * 1.1);
    const dx = Math.round(cx - drawSize / 2 + (opts.shakeX || 0));
    const dy = Math.round(cy - drawSize / 2 + bob + (opts.shakeY || 0));

    ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
    ctx.beginPath();
    ctx.ellipse(Math.round(cx + (opts.shakeX || 0)), Math.round(cy + drawSize * 0.42), Math.round(drawSize * 0.32), Math.round(drawSize * 0.09), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (opts.hitFlash) ctx.filter = "brightness(3.2)";
    ctx.drawImage(trBuf.cv, dx, dy, drawSize, drawSize);
    ctx.restore();
  }

  // Floating RPG Emotion / Quest Icon Bubble (!, ?, ..., ♥)
  function drawBubble(ctx, x, y, type = "!", animTime = 0) {
    const bob = Math.round(Math.sin(animTime * 6) * 2.5);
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
    ctx.fillStyle = c.bg;
    ctx.fillRect(bx + 8, by + 18, 4, 3);
    ctx.fillStyle = c.fg;
    ctx.font = "800 12px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(type, bx + 10, by + 13);
    ctx.textAlign = "left";
  }

  return { drawCharacter, drawPortrait, drawBubble, drawStudentBattleBack, OUTFITS };
})();
