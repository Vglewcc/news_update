/* ==========================================================================
   HCMUS RPG — High-Detail Pokémon-Grade Monster & Boss Sprite Engine
   - Every single one of the 16 species has its OWN unique anatomical design!
   - Drawn on a crisp 64x64 logical coordinate space with dark ink outlines,
     3-tone shading (shadow / base / highlight), expressive eyes with catchlights,
     distinct limbs, claws, wings, ears, tails, gear, and animated Boss effects.
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.SpritesMonsters = (() => {
  const INK = "#0b1120";

  // Helper drawing primitives on logical 64x64 space centered at (32, 32)
  function createPainter(ctx, ox, oy, u) {
    const X = (x) => ox + x * u;
    const Y = (y) => oy + y * u;
    const S = (v) => v * u;
    const lw = Math.max(1.3, 1.45 * u);

    function poly(pts, fill, stroke = INK, lineW = lw) {
      ctx.beginPath();
      ctx.moveTo(X(pts[0][0]), Y(pts[0][1]));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(X(pts[i][0]), Y(pts[i][1]));
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW; ctx.lineJoin = "round"; ctx.stroke(); }
    }

    function ell(cx, cy, rx, ry, fill, stroke = INK, rot = 0, lineW = lw) {
      ctx.beginPath();
      ctx.ellipse(X(cx), Y(cy), Math.max(0.5, S(rx)), Math.max(0.5, S(ry)), rot, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW; ctx.stroke(); }
    }

    function rrect(x, y, w, h, r, fill, stroke = INK, lineW = lw) {
      const rx = X(x), ry = Y(y), rw = S(w), rh = S(h), rr = Math.min(S(r), rw / 2, rh / 2);
      ctx.beginPath();
      ctx.moveTo(rx + rr, ry);
      ctx.lineTo(rx + rw - rr, ry);
      ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rr);
      ctx.lineTo(rx + rw, ry + rh - rr);
      ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rr, ry + rh);
      ctx.lineTo(rx + rr, ry + rh);
      ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rr);
      ctx.lineTo(rx, ry + rr);
      ctx.quadraticCurveTo(rx, ry, rx + rr, ry);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW; ctx.stroke(); }
    }

    function line(pts, stroke, lineW = lw) {
      ctx.beginPath();
      ctx.moveTo(X(pts[0][0]), Y(pts[0][1]));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(X(pts[i][0]), Y(pts[i][1]));
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    }

    function eye(cx, cy, rx, ry, irisCol, angry = 0) {
      ell(cx, cy, rx, ry, "#ffffff", INK, 0, lw * 0.8);
      ell(cx + (angry ? 0.3 : 0), cy + 0.3, rx * 0.62, ry * 0.68, irisCol, null);
      ell(cx + 0.2, cy + 0.4, rx * 0.34, ry * 0.38, INK, null);
      ell(cx - rx * 0.28, cy - ry * 0.32, rx * 0.26, ry * 0.26, "#ffffff", null);
      if (angry !== 0) {
        line([[cx - rx * 1.15, cy - ry * 0.9 + angry], [cx + rx * 1.15, cy - ry * 0.9 - angry]], INK, lw * 1.15);
      }
    }

    return { X, Y, S, lw, poly, ell, rrect, line, eye };
  }

  // ========================================================================
  // 1. FIT-BOT (fit@hcmus) — Official Teardrop Robot Mascot (Steel / Electric)
  // ========================================================================
  function drawFitbot(ctx, p, t, isBack) {
    const armBob = Math.sin(t * 5.5) * 1.5;
    // Electric sparks around mascot
    for (let i = 0; i < 3; i++) {
      const a = t * 2.8 + i * 2.1;
      p.ell(32 + Math.cos(a) * 26, 28 + Math.sin(a) * 16, 1.3, 1.3, i % 2 ? "#38bdf8" : "#fde047", null);
    }
    // Top nub antenna
    p.ell(32, 6.2, 3.6, 3.2, "#f8fafc", INK);
    p.ell(31.2, 5.4, 1.5, 1.2, "#ffffff", null);

    // Cute chubby white round side arms o( ... )o with subtle metallic socket ring
    p.ell(10.5, 30 + armBob, 7.2, 6.6, "#f8fafc", INK);
    p.ell(10.5, 32 + armBob, 5.2, 3.2, "rgba(148,163,184,0.35)", null);
    p.ell(53.5, 30 - armBob, 7.2, 6.6, "#f8fafc", INK);
    p.ell(53.5, 32 - armBob, 5.2, 3.2, "rgba(148,163,184,0.35)", null);

    // Main White Teardrop Robot Body (Exact Silhouette from photo!)
    ctx.beginPath();
    ctx.moveTo(p.X(32), p.Y(7.5));
    ctx.bezierCurveTo(p.X(45), p.Y(10), p.X(55.5), p.Y(27.5), p.X(53), p.Y(43));
    ctx.bezierCurveTo(p.X(50.5), p.Y(54), p.X(42), p.Y(57.5), p.X(32), p.Y(57.5));
    ctx.bezierCurveTo(p.X(22), p.Y(57.5), p.X(13.5), p.Y(54), p.X(11), p.Y(43));
    ctx.bezierCurveTo(p.X(8.5), p.Y(27.5), p.X(19), p.Y(10), p.X(32), p.Y(7.5));
    ctx.closePath();
    const bodyG = ctx.createLinearGradient(p.X(14), p.Y(10), p.X(48), p.Y(56));
    bodyG.addColorStop(0, "#ffffff");
    bodyG.addColorStop(0.72, "#f1f5f9");
    bodyG.addColorStop(1, "#cbd5e1");
    ctx.fillStyle = bodyG;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = p.lw * 1.1;
    ctx.stroke();

    // Glossy specular sheen on upper left
    p.ell(23, 18, 3.6, 6.5, "rgba(255,255,255,0.85)", null, 0.35);

    if (!isBack) {
      // Jet-Black Rounded Teardrop Visor Screen
      ctx.beginPath();
      ctx.moveTo(p.X(32), p.Y(13.5));
      ctx.bezierCurveTo(p.X(41.5), p.Y(15), p.X(47.8), p.Y(26), p.X(46.2), p.Y(34.5));
      ctx.bezierCurveTo(p.X(44.8), p.Y(40.2), p.X(39), p.Y(41.2), p.X(32), p.Y(41.2));
      ctx.bezierCurveTo(p.X(25), p.Y(41.2), p.X(19.2), p.Y(40.2), p.X(17.8), p.Y(34.5));
      ctx.bezierCurveTo(p.X(16.2), p.Y(26), p.X(22.5), p.Y(15), p.X(32), p.Y(13.5));
      ctx.closePath();
      ctx.fillStyle = "#090d16";
      ctx.fill();
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = p.lw * 0.7;
      ctx.stroke();

      // Visor glass reflection
      p.ell(25, 20.5, 2.2, 4.2, "rgba(255,255,255,0.12)", null, 0.4);

      // Happy Glowing Cyan-Blue LED Crescent Eyes (^   ^)
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = Math.max(2, 2.4 * p.S(1));
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(p.X(26), p.Y(29.5), p.S(4.1), Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.X(38), p.Y(29.5), p.S(4.1), Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();

      // Inner lighter cyan LED glow
      ctx.strokeStyle = "#bae6fd";
      ctx.lineWidth = Math.max(1, 0.9 * p.S(1));
      ctx.beginPath(); ctx.arc(p.X(26), p.Y(29.5), p.S(4.1), Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.X(38), p.Y(29.5), p.S(4.1), Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();

      // Happy Glowing Blue LED Smile (‿)
      ctx.strokeStyle = "#60a5fa";
      ctx.lineWidth = Math.max(2, 2.3 * p.S(1));
      ctx.beginPath(); ctx.arc(p.X(32), p.Y(32.5), p.S(3.8), Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();

      // Crisp Royal-Blue "fit@hcmus" text print on white belly
      ctx.fillStyle = "#1d4ed8";
      ctx.font = `800 ${Math.max(8, Math.round(p.S(6.4)))}px 'Be Vietnam Pro', sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("fit@hcmus", p.X(32), p.Y(49.8));
      ctx.textAlign = "left";
    } else {
      // Metallic-Tech Back Shell View for Battle!
      p.ell(32, 33, 12.5, 12.5, "#e2e8f0", "#64748b", 0, p.lw * 0.9);
      p.ell(32, 33, 7.2, 7.2, "#0284c7", INK);
      p.ell(32, 33, 3.8, 3.8, "#7dd3fc", null);
      p.line([[32, 16], [32, 21]], "#38bdf8", p.lw);
      p.line([[20, 44], [44, 44]], "#94a3b8", p.lw * 0.85);
    }
  }

  // ========================================================================
  // 2. FLORABIO — DNA Leaf Owl (Khoa Sinh học - CNSH · Grass)
  // ========================================================================
  function drawFlorabio(ctx, p, t, isBack) {
    const fl = Math.sin(t * 5.2) * 2.5;
    // Layered Leaf Wings (with feather veins)
    p.poly([[16, 26], [3, 21 + fl], [6, 36 + fl], [14, 44], [20, 40]], "#15803d");
    p.poly([[15, 29], [6, 28 + fl], [9, 39 + fl], [17, 42]], "#22c55e", INK, p.lw * 0.8);
    p.poly([[48, 26], [61, 21 - fl], [58, 36 - fl], [50, 44], [44, 40]], "#15803d");
    p.poly([[49, 29], [58, 28 - fl], [55, 39 - fl], [47, 42]], "#22c55e", INK, p.lw * 0.8);

    // Perched Golden Talons
    p.poly([[23, 51], [20, 57], [24, 56], [26, 58], [28, 52]], "#f59e0b");
    p.poly([[41, 51], [44, 57], [40, 56], [38, 58], [36, 52]], "#f59e0b");

    // Plump Owl Torso + Layered Leaf Belly
    p.ell(32, 34, 17, 19, "#22c55e", INK);
    p.ell(32, 39, 12.5, 13, "#dcfce7", "#15803d", 0, p.lw * 0.8);
    // DNA Leaf Bowtie on chest
    p.poly([[32, 33], [24, 29], [25, 36]], "#f472b6");
    p.poly([[32, 33], [40, 29], [39, 36]], "#f472b6");
    p.ell(32, 33, 2.5, 2.5, "#fde047", INK);

    // Ear-Leaf Tufts & Blooming DNA Sprout Crest
    p.poly([[18, 18], [13, 8], [24, 14]], "#16a34a");
    p.poly([[46, 18], [51, 8], [40, 14]], "#16a34a");
    p.line([[32, 15], [32, 6]], "#15803d", p.lw * 1.2);
    p.ell(28, 7, 4.2, 2.4, "#4ade80", INK, -0.5);
    p.ell(36, 7, 4.2, 2.4, "#f472b6", INK, 0.5);

    if (!isBack) {
      // Owl Facial Discs & Expressive Amber Eyes
      p.ell(24.5, 24, 6.2, 5.8, "#f0fdf4", "#15803d", 0, p.lw * 0.7);
      p.ell(39.5, 24, 6.2, 5.8, "#f0fdf4", "#15803d", 0, p.lw * 0.7);
      p.eye(25, 24.2, 3.6, 3.8, "#f59e0b");
      p.eye(39, 24.2, 3.6, 3.8, "#f59e0b");
      // Curved Owl Beak
      p.poly([[29.2, 26.5], [34.8, 26.5], [32, 31.8]], "#f59e0b");
    } else {
      p.poly([[23, 22], [32, 30], [41, 22], [38, 42], [26, 42]], "#15803d", INK, p.lw * 0.8);
    }
  }

  // ========================================================================
  // 3. AQUALILY — Fountain Aqua Otter (Khoa Môi trường · Water / Grass)
  // ========================================================================
  function drawAqualily(ctx, p, t, isBack) {
    const wag = Math.sin(t * 5) * 3;
    // Sweeping Translucent Water-Fin Tail
    p.poly([[42, 42], [58, 35 + wag], [61, 43 + wag], [52, 50 + wag], [41, 48]], "#0284c7");
    p.poly([[45, 43], [57, 39 + wag], [53, 47 + wag]], "#7dd3fc", null);

    // Hind Webbed Feet
    p.ell(22, 53, 6.2, 3.5, "#0369a1", INK);
    p.ell(40, 53, 6.2, 3.5, "#0369a1", INK);

    // Sleek Otter Body & Cream Belly
    p.ell(31, 40, 14.5, 14, "#0ea5e9", INK);
    p.ell(31, 42, 9.5, 10, "#e0f2fe", null);
    // Lily-pad Leaf Scarf Collar & Shell Shield
    p.poly([[17, 31], [24, 36], [31, 33], [38, 36], [45, 31], [38, 28], [24, 28]], "#22c55e");
    p.ell(31, 42, 4.5, 4.2, "#fde047", INK); // Golden shell crest
    // Cute Forepaws
    p.ell(19, 39, 4.5, 3.2, "#0284c7", INK, -0.4);
    p.ell(43, 39, 4.5, 3.2, "#0284c7", INK, 0.4);

    // Rounded Otter Ears + Water Fin Crest
    p.ell(18, 16, 4.5, 4.5, "#0369a1", INK);
    p.ell(44, 16, 4.5, 4.5, "#0369a1", INK);
    p.poly([[31, 5], [27, 14], [35, 14]], "#4ade80");
    // Otter Head
    p.ell(31, 21, 13.5, 11, "#38bdf8", INK);
    p.ell(31, 24, 9.5, 6.8, "#f0f9ff", null);

    if (!isBack) {
      p.eye(25.2, 20, 3.1, 3.4, "#0369a1");
      p.eye(36.8, 20, 3.1, 3.4, "#0369a1");
      p.ell(31, 23.2, 2.4, 1.6, "#1e293b", null); // Cute button nose
      p.line([[28.5, 25.5], [31, 26.8], [33.5, 25.5]], INK, p.lw * 0.9);
      // Whiskers
      p.line([[16, 23], [21, 23.5]], INK, p.lw * 0.7);
      p.line([[16, 26], [21, 25.5]], INK, p.lw * 0.7);
      p.line([[41, 23.5], [46, 23]], INK, p.lw * 0.7);
      p.line([[41, 25.5], [46, 26]], INK, p.lw * 0.7);
    }
  }

  // ========================================================================
  // 4. ALGEBROWL — Scholarly Psychic Owl-Griffin (Khoa Toán - Tin · Psychic)
  // ========================================================================
  function drawAlgebrowl(ctx, p, t, isBack) {
    // Orbiting Psychic Geometry Runes
    for (let i = 0; i < 3; i++) {
      const a = t * 2.5 + (i * Math.PI * 2) / 3;
      p.poly([
        [32 + Math.cos(a) * 26, 22 + Math.sin(a) * 10 - 3],
        [32 + Math.cos(a) * 26 + 3, 22 + Math.sin(a) * 10],
        [32 + Math.cos(a) * 26, 22 + Math.sin(a) * 10 + 3],
        [32 + Math.cos(a) * 26 - 3, 22 + Math.sin(a) * 10],
      ], "#fde047", "#4f46e5", p.lw * 0.7);
    }
    const fl = Math.sin(t * 4.5) * 2;
    // Layered Indigo Starry Wings
    p.poly([[18, 28], [4, 22 + fl], [7, 41 + fl], [18, 45]], "#3730a3");
    p.poly([[46, 28], [60, 22 - fl], [57, 41 - fl], [46, 45]], "#3730a3");
    // Feet
    p.poly([[24, 52], [21, 58], [27, 57], [28, 52]], "#eab308");
    p.poly([[40, 52], [43, 58], [37, 57], [36, 52]], "#eab308");

    // Body + Academic Robe Cloak Pattern
    p.ell(32, 36, 15.5, 17, "#4f46e5", INK);
    p.poly([[23, 30], [41, 30], [38, 51], [26, 51]], "#c7d2fe", "#3730a3", p.lw * 0.8);
    // Golden Geometric Crest on chest
    p.poly([[32, 34], [37, 41], [32, 48], [27, 41]], "#38bdf8", "#1e1b4b", p.lw * 0.8);

    // Tall Pointed Crown Tufts & Head
    p.poly([[20, 17], [12, 5], [27, 13]], "#312e81");
    p.poly([[44, 17], [52, 5], [37, 13]], "#312e81");
    p.ell(32, 20, 13, 11.5, "#6366f1", INK);
    // Scholarly Golden Forehead Gem
    p.poly([[32, 10], [35, 14], [32, 18], [29, 14]], "#fde047");

    if (!isBack) {
      // Golden Spectacle Rim & Wise Cyan Eyes
      p.ell(25.5, 21.5, 5.2, 4.6, "#eef2ff", "#eab308", 0, p.lw);
      p.ell(38.5, 21.5, 5.2, 4.6, "#eef2ff", "#eab308", 0, p.lw);
      p.line([[30.5, 21.5], [33.5, 21.5]], "#eab308", p.lw);
      p.eye(25.5, 21.5, 3.0, 3.2, "#0ea5e9");
      p.eye(38.5, 21.5, 3.0, 3.2, "#0ea5e9");
      p.poly([[29.8, 25], [34.2, 25], [32, 29.5]], "#eab308");
    }
  }

  // ========================================================================
  // 5. PHOTONIX — Quantum Lightning Phoenix (Khoa Vật lý · Electric / Fire)
  // ========================================================================
  function drawPhotonix(ctx, p, t, isBack) {
    const fl = Math.sin(t * 8.5) * 4.2;
    // Jagged Sweeping Lightning Wings (Zapdos/Phoenix style!)
    p.poly([[22, 28], [2, 14 + fl], [10, 26 + fl], [3, 33 + fl], [13, 37 + fl], [22, 37]], "#eab308");
    p.poly([[20, 29], [7, 20 + fl], [13, 31 + fl], [21, 34]], "#ef4444", INK, p.lw * 0.7);
    p.poly([[42, 28], [62, 14 - fl], [54, 26 - fl], [61, 33 - fl], [51, 37 - fl], [42, 37]], "#eab308");
    p.poly([[44, 29], [57, 20 - fl], [51, 31 - fl], [43, 34]], "#ef4444", INK, p.lw * 0.7);

    // Flaming Tail Plumes
    p.poly([[27, 47], [22, 60], [32, 54], [42, 60], [37, 47]], "#f97316");
    p.poly([[29, 48], [32, 58], [35, 48]], "#fef08a", null);

    // Aerodynamic Raptor Body & Chest
    p.ell(32, 36, 11.5, 14.5, "#facc15", INK);
    p.ell(32, 38, 7.5, 10, "#fef9c3", null);
    // Sharp Talons
    p.poly([[25, 49], [22, 55], [27, 54], [29, 49]], "#ea580c");
    p.poly([[39, 49], [42, 55], [37, 54], [35, 49]], "#ea580c");

    // Crown Lightning Plumes & Head
    p.poly([[32, 14], [25, 3], [30, 10], [32, 2], [35, 10], [40, 4], [35, 15]], "#ef4444");
    p.ell(32, 20, 10, 9.5, "#facc15", INK);

    if (!isBack) {
      p.eye(27.2, 19.5, 2.8, 3.0, "#38bdf8", 1.2);
      p.eye(36.8, 19.5, 2.8, 3.0, "#38bdf8", -1.2);
      // Sharp Hooked Beak
      p.poly([[29, 22], [35, 22], [32, 28.5]], "#ef4444");
    }
  }

  // ========================================================================
  // 6. ALCHEMIX — Bubbling Flask Spirit (Khoa Hóa học · Fire / Water)
  // ========================================================================
  function drawAlchemix(ctx, p, t, isBack) {
    const bub = Math.sin(t * 6) * 2;
    // Floating Magic Cork Crown + Rising Reagent Bubbles
    p.rrect(25, 4 + bub * 0.5, 14, 7, 2.5, "#b45309");
    p.ell(21, 10 - bub, 2.8, 2.8, "#38bdf8", INK, 0, p.lw * 0.7);
    p.ell(44, 8 + bub, 3.4, 3.4, "#f472b6", INK, 0, p.lw * 0.7);

    // Cute Flame-Wisp Side Arms
    p.poly([[14, 36], [5, 28 + bub], [8, 40], [16, 43]], "#f97316");
    p.poly([[50, 36], [59, 28 - bub], [56, 40], [48, 43]], "#38bdf8");

    // Erlenmeyer Glass Flask Silhouette!
    p.poly([[25, 13], [39, 13], [38, 23], [52, 46], [48, 55], [16, 55], [12, 46], [26, 23]], "#e0f2fe", INK, p.lw * 1.1);
    // Flask Rim Lip
    p.rrect(22, 11.5, 20, 4, 2, "#bae6fd");

    // Swirling Glowing Pink-Magenta Chemical Elixir inside lower half
    p.poly([[20, 33], [44, 33], [50, 46], [46.5, 53.5], [17.5, 53.5], [14, 46]], "#ec4899", null);
    p.ell(32, 33, 12, 2.8, "#fbcfe8", "#be185d", 0, p.lw * 0.7);
    // Bubbles inside elixir
    p.ell(23, 47 + bub * 0.4, 2.8, 2.8, "#38bdf8", null);
    p.ell(41, 44 - bub * 0.4, 2.2, 2.2, "#fde047", null);
    // Glass Specular Streak
    p.line([[21, 31], [16, 45]], "rgba(255,255,255,0.85)", p.lw * 1.4);

    if (!isBack) {
      // Mischievous Sparkling Spirit Eyes right on the glass front
      p.eye(25.5, 39.5, 3.4, 3.8, "#fde047");
      p.eye(38.5, 39.5, 3.4, 3.8, "#fde047");
      p.line([[29.5, 44.5], [32, 46.5], [34.5, 44.5]], "#ffffff", p.lw);
    }
  }

  // ========================================================================
  // 7. CRYSTALOX — Faceted Nano-Crystal Golem (Khoa Vật liệu · Steel)
  // ========================================================================
  function drawCrystalox(ctx, p, t, isBack) {
    // Faceted Cyan Quartz Dorsal Crystal Spikes!
    p.poly([[20, 20], [12, 4], [25, 13]], "#38bdf8");
    p.poly([[32, 16], [32, 2], [39, 15]], "#7dd3fc");
    p.poly([[44, 20], [52, 4], [39, 13]], "#0284c7");

    // Heavy Segmented Armored Legs
    p.rrect(16, 45, 11, 12, 3, "#475569");
    p.rrect(37, 45, 11, 12, 3, "#475569");
    p.rrect(15, 53, 13, 5, 2, "#334155");
    p.rrect(36, 53, 13, 5, 2, "#334155");

    // Massive Angular Shoulder Pauldrons & Articulated Arms
    p.poly([[16, 22], [4, 26], [3, 44], [12, 47], [17, 36]], "#64748b");
    p.poly([[6, 28], [13, 25], [12, 33], [5, 34]], "#38bdf8", INK, p.lw * 0.7);
    p.poly([[48, 22], [60, 26], [61, 44], [52, 47], [47, 36]], "#64748b");
    p.poly([[58, 28], [51, 25], [52, 33], [59, 34]], "#38bdf8", INK, p.lw * 0.7);

    // Armored Hexagonal Torso
    p.poly([[20, 15], [44, 15], [50, 30], [44, 47], [20, 47], [14, 30]], "#94a3b8");
    p.poly([[23, 18], [41, 18], [45, 29], [40, 43], [24, 43], [19, 29]], "#cbd5e1", "#475569", p.lw * 0.8);

    if (!isBack) {
      // Glowing Visor Slit & Hexagonal Nano-Core
      p.poly([[21, 23], [43, 23], [40, 29], [24, 29]], "#0f172a");
      p.ell(27, 26, 2.8, 1.8, "#f59e0b", null);
      p.ell(37, 26, 2.8, 1.8, "#f59e0b", null);
      p.poly([[32, 33], [38, 37], [32, 41], [26, 37]], "#38bdf8");
      p.poly([[32, 35], [35, 37], [32, 39], [29, 37]], "#ffffff", null);
    }
  }

  // ========================================================================
  // 8. VOLTCHIP — Cyber Circuit Lynx (Khoa ĐTVT · Electric / Steel)
  // ========================================================================
  function drawVoltchip(ctx, p, t, isBack) {
    const z = Math.sin(t * 9) * 2;
    // Jagged Golden Lightning-Plug Tail!
    p.poly([[44, 41], [54, 34 + z], [51, 29 + z], [61, 20 + z], [58, 33 + z], [62, 36 + z], [47, 46]], "#facc15");

    // Agile Cyber Paws (4 legs)
    p.rrect(16, 44, 8, 13, 3, "#0c4a6e");
    p.rrect(38, 44, 8, 13, 3, "#0c4a6e");
    p.ell(20, 56, 5, 2.6, "#facc15", INK);
    p.ell(42, 56, 5, 2.6, "#facc15", INK);

    // Sleek Armored Feline Body + Electric Blue Mane
    p.ell(31, 41, 14, 12, "#0284c7", INK);
    p.poly([[18, 32], [25, 39], [31, 35], [37, 39], [44, 32], [38, 28], [24, 28]], "#38bdf8");
    // Glowing Circuit Chip Core on chest
    p.rrect(26.5, 38, 9, 7, 1.5, "#0f172a");
    p.rrect(28.5, 39.8, 5, 3.4, 0.8, "#facc15", null);

    // Tall Pointed Circuit-Trace Ears
    p.poly([[19, 17], [13, 4], [27, 13]], "#0c4a6e");
    p.poly([[18, 15], [16, 8], [24, 13]], "#facc15", null);
    p.poly([[43, 17], [49, 4], [35, 13]], "#0c4a6e");
    p.poly([[44, 15], [46, 8], [38, 13]], "#facc15", null);

    // Fierce Lynx Head
    p.poly([[18, 21], [24, 13], [38, 13], [44, 21], [40, 31], [31, 33], [22, 31]], "#0284c7");
    p.poly([[23, 25], [39, 25], [31, 32]], "#bae6fd", null);

    if (!isBack) {
      p.eye(25.2, 22, 3.1, 2.8, "#facc15", 1.2);
      p.eye(36.8, 22, 3.1, 2.8, "#facc15", -1.2);
      p.poly([[29.5, 26], [32.5, 26], [31, 28]], INK, null);
    }
  }

  // ========================================================================
  // 9. TERRAGON — Tectonic Crystal Dragon (Khoa Địa chất · Fighting)
  // ========================================================================
  function drawTerragon(ctx, p, t, isBack) {
    // Spiked Tail with Emerald Crystal Tip
    p.poly([[43, 44], [58, 41], [61, 47], [46, 52]], "#b45309");
    p.poly([[57, 38], [63, 43], [58, 48]], "#10b981");

    // Emerald Dorsal Spikes
    p.poly([[29, 12], [32, 3], [36, 12]], "#10b981");
    p.poly([[19, 16], [14, 7], [24, 13]], "#10b981");
    p.poly([[45, 16], [50, 7], [40, 13]], "#10b981");

    // Sturdy Clawed Dragon Legs
    p.rrect(17, 45, 10, 12, 3, "#92400e");
    p.rrect(37, 45, 10, 12, 3, "#92400e");
    p.poly([[17, 56], [15, 59], [20, 58], [23, 59], [26, 56]], "#fef3c7");
    p.poly([[38, 56], [41, 59], [44, 58], [49, 59], [47, 56]], "#fef3c7");

    // Dragon Torso & Armored Plated Belly
    p.ell(32, 38, 15.5, 15, "#d97706", INK);
    p.ell(32, 41, 10, 11, "#fde68a", "#92400e", 0, p.lw * 0.8);
    p.line([[24, 38], [40, 38]], "#b45309", p.lw * 0.7);
    p.line([[24, 44], [40, 44]], "#b45309", p.lw * 0.7);

    // Huge Rock-Gauntlet Fighting Fists!
    p.poly([[17, 32], [5, 33], [3, 44], [13, 47], [19, 41]], "#78350f");
    p.ell(8, 39, 3, 3, "#10b981", INK, 0, p.lw * 0.7);
    p.poly([[47, 32], [59, 33], [61, 44], [51, 47], [45, 41]], "#78350f");
    p.ell(56, 39, 3, 3, "#10b981", INK, 0, p.lw * 0.7);

    // Armored Snout & Head
    p.poly([[19, 17], [25, 11], [39, 11], [45, 17], [43, 29], [32, 32], [21, 29]], "#d97706");
    if (!isBack) {
      p.eye(25.5, 20.5, 3.2, 2.8, "#ef4444", 1.3);
      p.eye(38.5, 20.5, 3.2, 2.8, "#ef4444", -1.3);
      p.poly([[25, 26], [39, 26], [37, 30], [27, 30]], "#fef3c7");
      p.poly([[27, 26], [28.5, 29], [30, 26]], "#ffffff", INK, p.lw * 0.6);
      p.poly([[34, 26], [35.5, 29], [37, 26]], "#ffffff", INK, p.lw * 0.6);
    }
  }

  // ========================================================================
  // 10. PRISMYX — Twin-Tailed Prism Kitsune (Khoa KH Liên ngành · Psychic/Normal)
  // ========================================================================
  function drawPrismyx(ctx, p, t, isBack) {
    const wag = Math.sin(t * 5.8) * 3;
    // Twin Iridescent Prism-Tipped Fluffy Tails!
    p.poly([[42, 41], [59, 26 + wag], [62, 35 + wag], [48, 46]], "#8b5cf6");
    p.poly([[54, 30 + wag], [61, 28 + wag], [59, 35 + wag]], "#f59e0b", null);
    p.poly([[43, 45], [58, 42 - wag], [57, 51 - wag], [44, 51]], "#a78bfa");
    p.poly([[53, 44 - wag], [58, 45 - wag], [56, 50 - wag]], "#22d3ee", null);

    // Graceful Slender Paws
    p.rrect(19, 45, 6.5, 12, 3, "#5b21b6");
    p.rrect(36, 45, 6.5, 12, 3, "#5b21b6");
    // Kitsune Body & Fluffy Cream Chest Ruff
    p.ell(31, 41, 13, 11.5, "#8b5cf6", INK);
    p.poly([[20, 31], [26, 41], [31, 38], [36, 41], [42, 31], [31, 28]], "#f5f3ff");

    // Large Graceful Fox Ears
    p.poly([[19, 17], [10, 4], [26, 12]], "#7c3aed");
    p.poly([[18, 15], [14, 8], [23, 12]], "#f59e0b", null);
    p.poly([[43, 17], [52, 4], [36, 12]], "#7c3aed");
    p.poly([[44, 15], [48, 8], [39, 12]], "#22d3ee", null);

    // Elegant Fox Head & Forehead Prism Gem
    p.poly([[19, 20], [25, 12], [37, 12], [43, 20], [38, 30], [31, 32], [24, 30]], "#8b5cf6");
    p.poly([[31, 13], [34, 17], [31, 21], [28, 17]], "#22d3ee");

    if (!isBack) {
      p.eye(25.2, 22, 3.0, 3.3, "#22d3ee");
      p.eye(36.8, 22, 3.0, 3.3, "#22d3ee");
      p.ell(31, 26.5, 1.8, 1.2, INK, null);
    }
  }

  // ========================================================================
  // 11. LEAFSPRITE — Park Blooming Bud Pixie (Wild · Grass)
  // ========================================================================
  function drawLeafsprite(ctx, p, t, isBack) {
    const sw = Math.sin(t * 6) * 2;
    // 3-Petal Blooming Flower Bud Crown
    p.ell(24, 13 + sw * 0.4, 7, 4.2, "#22c55e", INK, -0.5);
    p.ell(40, 13 - sw * 0.4, 7, 4.2, "#22c55e", INK, 0.5);
    p.poly([[27, 17], [32, 4], [37, 17]], "#facc15");
    // Tiny Stubby Feet
    p.ell(25, 53, 5, 3.2, "#15803d", INK);
    p.ell(39, 53, 5, 3.2, "#15803d", INK);
    // Round Leaf-Wrapped Body + Leaf Cape
    p.ell(32, 36, 15, 16, "#4ade80", INK);
    p.poly([[17, 36], [25, 45], [32, 41], [39, 45], [47, 36], [44, 29], [20, 29]], "#16a34a");
    if (!isBack) {
      p.eye(26, 29, 3.0, 3.4, "#0f172a");
      p.eye(38, 29, 3.0, 3.4, "#0f172a");
      p.ell(21.5, 33, 2.2, 1.4, "#f472b6", null);
      p.ell(42.5, 33, 2.2, 1.4, "#f472b6", null);
      p.line([[29.5, 33], [32, 35], [34.5, 33]], INK, p.lw);
    }
  }

  // ========================================================================
  // 12. DROPLET — Fountain Water-Fin Spirit (Wild · Water)
  // ========================================================================
  function drawDroplet(ctx, p, t, isBack) {
    const bob = Math.sin(t * 7) * 2;
    // Floating Water Bubble Crown
    p.ell(24, 10 + bob, 3.2, 3.2, "#bae6fd", "#0284c7", 0, p.lw * 0.7);
    p.ell(40, 12 - bob, 2.5, 2.5, "#bae6fd", "#0284c7", 0, p.lw * 0.7);
    // Splashing Side Water Fins
    p.poly([[16, 36], [4, 28 + bob], [8, 43], [19, 45]], "#0284c7");
    p.poly([[48, 36], [60, 28 - bob], [56, 43], [45, 45]], "#0284c7");
    // Teardrop Glossy Water Body
    ctx.beginPath();
    ctx.moveTo(p.X(32), p.Y(8));
    ctx.bezierCurveTo(p.X(45), p.Y(22), p.X(52), p.Y(38), p.X(47), p.Y(49));
    ctx.bezierCurveTo(p.X(42), p.Y(56), p.X(22), p.Y(56), p.X(17), p.Y(49));
    ctx.bezierCurveTo(p.X(12), p.Y(38), p.X(19), p.Y(22), p.X(32), p.Y(8));
    ctx.closePath();
    ctx.fillStyle = "#38bdf8"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = p.lw; ctx.stroke();
    p.ell(25, 26, 3.2, 6, "rgba(255,255,255,0.6)", null, 0.3);
    if (!isBack) {
      p.eye(25.5, 36, 3.2, 3.6, "#0369a1");
      p.eye(38.5, 36, 3.2, 3.6, "#0369a1");
      p.line([[29.5, 41.5], [32, 43.2], [34.5, 41.5]], INK, p.lw);
    }
  }

  // ========================================================================
  // 13. SPARKRAT — Parking Electric Mouse (Wild · Electric / Normal)
  // ========================================================================
  function drawSparkrat(ctx, p, t, isBack) {
    const z = Math.sin(t * 10) * 2.5;
    // Classic Zigzag Lightning Bolt Tail
    p.poly([[42, 43], [52, 35 + z], [48, 31 + z], [61, 18 + z], [56, 32 + z], [60, 36 + z], [44, 48]], "#eab308");
    // Pointed Black-Tipped Ears
    p.poly([[22, 18], [13, 4], [28, 14]], "#facc15");
    p.poly([[16.5, 9], [13, 4], [21, 9.5]], INK, null);
    p.poly([[42, 18], [51, 4], [36, 14]], "#facc15");
    p.poly([[47.5, 9], [51, 4], [43, 9.5]], INK, null);
    // Feet & Plump Mouse Body
    p.ell(23, 53, 5.5, 3, "#ca8a04", INK);
    p.ell(40, 53, 5.5, 3, "#ca8a04", INK);
    p.ell(31, 40, 14, 14, "#facc15", INK);
    p.ell(31, 43, 9, 8.5, "#fef9c3", null);
    // Little Paws
    p.ell(21, 39, 3.5, 2.8, "#eab308", INK);
    p.ell(41, 39, 3.5, 2.8, "#eab308", INK);
    // Round Cheeks Head
    p.ell(31, 22, 13, 11, "#facc15", INK);
    if (!isBack) {
      p.eye(25.5, 20.5, 2.8, 3.2, "#0f172a");
      p.eye(36.5, 20.5, 2.8, 3.2, "#0f172a");
      p.ell(21, 25, 3.1, 2.8, "#ef4444", INK, 0, p.lw * 0.6); // Electric red cheeks!
      p.ell(41, 25, 3.1, 2.8, "#ef4444", INK, 0, p.lw * 0.6);
      p.line([[28.5, 25.5], [31, 27], [33.5, 25.5]], INK, p.lw * 0.9);
    } else {
      p.rrect(23, 35, 16, 3.5, 1, "#92400e", null);
      p.rrect(25, 42, 12, 3.5, 1, "#92400e", null);
    }
  }

  // ========================================================================
  // 14. GEARBUG — Mechanical Scarab Beetle (Wild · Steel / Normal)
  // ========================================================================
  function drawGearbug(ctx, p, t, isBack) {
    // 6 Articulated Mechanical Beetle Legs
    for (let i = 0; i < 3; i++) {
      const ly = 33 + i * 7;
      p.line([[18, ly], [8, ly + 4], [5, ly + 10]], "#334155", p.lw * 1.4);
      p.line([[46, ly], [56, ly + 4], [59, ly + 10]], "#334155", p.lw * 1.4);
    }
    // Spinning Metallic Gear Crest on Back!
    const spin = t * 3.5;
    for (let i = 0; i < 8; i++) {
      const a = spin + (i * Math.PI) / 4;
      p.ell(32 + Math.cos(a) * 14, 24 + Math.sin(a) * 9, 3, 3, "#cbd5e1", INK, 0, p.lw * 0.7);
    }
    // Armored Scarab Carapace
    p.ell(32, 36, 16.5, 15, "#94a3b8", INK);
    p.line([[32, 23], [32, 50]], "#334155", p.lw);
    p.ell(32, 24, 8, 5, "#f97316", INK);
    // Pincer Mandibles
    p.poly([[23, 21], [15, 10], [22, 13], [27, 20]], "#475569");
    p.poly([[41, 21], [49, 10], [42, 13], [37, 20]], "#475569");
    if (!isBack) {
      p.ell(25, 31, 3.4, 2.6, "#ef4444", INK);
      p.ell(39, 31, 3.4, 2.6, "#ef4444", INK);
      p.ell(24.5, 30.5, 1.2, 1.0, "#fef08a", null);
      p.ell(38.5, 30.5, 1.2, 1.0, "#fef08a", null);
    }
  }

  // ========================================================================
  // 15. BOSS 1: DRL-METAGOLEM -> MEGA DRL-TITAN X (Full Mechanical Titan Boss!)
  // ========================================================================
  function drawBossDrl(ctx, p, t, isMega) {
    const pal = isMega
      ? { armor: "#334155", dark: "#0f172a", trim: "#f59e0b", glow: "#ec4899", visor: "#38bdf8", plate: "#475569" }
      : { armor: "#94a3b8", dark: "#334155", trim: "#cbd5e1", glow: "#ef4444", visor: "#ef4444", plate: "#64748b" };
    const armShift = Math.sin(t * (isMega ? 6 : 3.5)) * 1.8;

    // MEGA EVOLUTION 6-POINT ORBITING HALO BLADES & ENERGY AURA!
    if (isMega) {
      p.ell(32, 32, 29, 27, "rgba(236, 72, 153, 0.14)", "#f59e0b", 0, p.lw * 0.8);
      for (let i = 0; i < 6; i++) {
        const a = t * 2.4 + (i * Math.PI) / 3;
        const hx = 32 + Math.cos(a) * 28;
        const hy = 30 + Math.sin(a) * 21;
        p.poly([[hx, hy - 4], [hx + 3.5, hy], [hx, hy + 4], [hx - 3.5, hy]], i % 2 ? "#f59e0b" : "#ec4899", INK, p.lw * 0.7);
      }
    }

    // Heavy Mechanical Legs with Knee Guards & Thruster Boots
    p.poly([[19, 44], [27, 44], [25, 58], [15, 58]], pal.dark);
    p.poly([[37, 44], [45, 44], [49, 58], [39, 58]], pal.dark);
    p.rrect(16, 46, 10, 6, 2, pal.armor);
    p.rrect(38, 46, 10, 6, 2, pal.armor);
    p.rrect(13.5, 54, 13, 5, 2, pal.plate);
    p.rrect(37.5, 54, 13, 5, 2, pal.plate);

    // Waist Piston Assembly
    p.rrect(22, 39, 20, 8, 2, pal.dark);
    p.rrect(25, 41, 14, 4, 1, pal.trim);

    // Massive Articulated Left & Right Armored Arms + Clawed Gauntlets!
    // Left arm
    p.poly([[18, 22], [4, 24 + armShift], [2, 38 + armShift], [13, 42 + armShift], [18, 33]], pal.plate);
    p.poly([[4, 38 + armShift], [1, 46 + armShift], [6, 44 + armShift], [9, 47 + armShift], [13, 41 + armShift]], pal.trim);
    // Right arm
    p.poly([[46, 22], [60, 24 - armShift], [62, 38 - armShift], [51, 42 - armShift], [46, 33]], pal.plate);
    p.poly([[60, 38 - armShift], [63, 46 - armShift], [58, 44 - armShift], [55, 47 - armShift], [51, 41 - armShift]], pal.trim);

    // Broad Layered Shoulder Pauldrons with Steel Rivets & Hazard Vents
    p.poly([[17, 15], [4, 18], [5, 27], [19, 25]], pal.armor);
    p.poly([[7, 19], [16, 17], [15, 22], [7, 23]], pal.trim, INK, p.lw * 0.7);
    p.poly([[47, 15], [60, 18], [59, 27], [45, 25]], pal.armor);
    p.poly([[57, 19], [48, 17], [49, 22], [57, 23]], pal.trim, INK, p.lw * 0.7);

    // Ribbed Heavy Armored Chestplate
    p.poly([[17, 18], [47, 18], [44, 41], [20, 41]], pal.armor);
    p.poly([[21, 21], [43, 21], [40, 38], [24, 38]], pal.plate, INK, p.lw * 0.8);

    // Glowing ĐRL Core Reactor on Chest (with metallic X-cross Metagross-style crest!)
    p.line([[23, 24], [41, 36]], pal.trim, p.lw * 1.5);
    p.line([[41, 24], [23, 36]], pal.trim, p.lw * 1.5);
    p.ell(32, 30, 6.2, 6.2, "#090d16", pal.trim, 0, p.lw);
    p.ell(32, 30, 3.8, 3.8, pal.glow, null);
    p.ell(31, 29, 1.5, 1.5, "#ffffff", null);

    // Helmeted Titan Head + Crowned Horns (Mega adds glowing golden V-crest!)
    if (isMega) {
      p.poly([[23, 12], [14, 2], [27, 9]], "#f59e0b");
      p.poly([[41, 12], [50, 2], [37, 9]], "#f59e0b");
      p.poly([[29, 9], [32, 1], [35, 9]], "#ec4899");
    } else {
      p.poly([[26, 10], [23, 4], [29, 8]], pal.trim);
      p.poly([[38, 10], [41, 4], [35, 8]], pal.trim);
    }
    p.poly([[21, 9], [43, 9], [45, 20], [32, 23], [19, 20]], pal.armor);

    // Menacing Cyber Scanner Visor with Moving Laser Eye!
    p.poly([[22, 13], [42, 13], [40, 18.5], [24, 18.5]], "#090d16");
    const scanX = 26 + Math.sin(t * 5) * 6;
    p.rrect(24, 14.8, 16, 2.2, 1, pal.visor, null);
    p.ell(scanX + 4, 15.9, 3.0, 1.6, "#ffffff", null);
  }

  // ========================================================================
  // 16. BOSS 2: GPA-PHANTOM REAPER (Full Spectral Ghost / Dark Grim Reaper!)
  // ========================================================================
  function drawBossGpa(ctx, p, t) {
    const hover = Math.sin(t * 4.5) * 2.2;

    // Swirling Ghostly Aura Orbs & Spectral Flames
    for (let i = 0; i < 5; i++) {
      const a = t * 2.6 + (i * Math.PI * 2) / 5;
      p.ell(32 + Math.cos(a) * 26, 28 + Math.sin(a) * 18, 2.4, 2.8, i % 2 ? "#22d3ee" : "#c084fc", null);
    }

    // MASSIVE ORNATE INTEGRAL SCYTHE (∫) HELD IN RIGHT HAND!
    p.line([[54, 10 + hover], [48, 56 + hover]], "#a855f7", p.lw * 1.9);
    // Glowing Curved Cyan-Violet Scythe Blade
    p.poly([
      [54, 10 + hover], [36, 4 + hover], [24, 11 + hover], [33, 12 + hover], [46, 13 + hover], [53, 16 + hover]
    ], "#22d3ee", "#1e1b4b", p.lw);
    p.poly([[48, 11 + hover], [34, 8 + hover], [28, 11 + hover], [45, 12.5 + hover]], "#f0f9ff", null);

    // Floating Tattered Phantom Cloak with Rippling Wisps!
    const w1 = Math.sin(t * 6) * 3;
    const w2 = Math.cos(t * 6) * 3;
    p.poly([
      [18, 20], [44, 20], [49, 44],
      [44 + w1, 59], [37, 50], [32 + w2, 60], [26, 51], [19 - w1, 59], [14, 44]
    ], "#4c1d95");
    // Inner Midnight Abyss Robe & Ribbed Spectral Bone Collar!
    p.poly([[23, 24], [39, 24], [42, 46], [31, 52], [20, 46]], "#1e1b4b", "#7e22ce", p.lw * 0.8);
    // Glowing Spectral Bone Ribs across Chest
    p.line([[24, 30], [38, 30]], "#e9d5ff", p.lw * 1.2);
    p.line([[25, 35], [37, 35]], "#e9d5ff", p.lw * 1.1);
    // Glowing Crimson "F" / 0.00 GPA Core Seal on Chest!
    p.ell(31, 39, 6.2, 6.2, "#090414", "#ef4444", 0, p.lw);
    ctx.fillStyle = "#ef4444";
    ctx.font = `800 ${Math.max(8, Math.round(p.S(8.5)))}px 'JetBrains Mono', monospace`;
    ctx.textAlign = "center";
    ctx.fillText("F", p.X(31), p.Y(42));
    ctx.textAlign = "left";

    // Detached Floating Spectral Clawed Hands!
    // Right claw gripping Scythe
    p.poly([[45, 29 + hover], [55, 27 + hover], [56, 34 + hover], [47, 35 + hover]], "#c084fc");
    // Left claw conjuring Cursed 23:59 Deadline Hourglass!
    p.poly([[16, 30 - hover], [7, 29 - hover], [6, 36 - hover], [15, 36 - hover]], "#c084fc");
    p.poly([[5, 19 - hover], [15, 19 - hover], [10, 25 - hover], [15, 31 - hover], [5, 31 - hover], [10, 25 - hover]], "#fde047", INK, p.lw * 0.8);

    // Horned Spectral Reaper Hood & Floating Flame Plumes!
    p.poly([[21, 13], [14, 3], [26, 9]], "#7e22ce");
    p.poly([[41, 13], [48, 3], [36, 9]], "#7e22ce");
    p.poly([[18, 14], [31, 6], [44, 14], [43, 26], [31, 29], [19, 26]], "#581c87");
    // Deep Pitch-Black Abyssal Face under Hood
    p.ell(31, 19, 9.5, 7.5, "#020617", "#a855f7", 0, p.lw * 0.8);
    // Menacing Glowing Golden-Cyan Slitted Reaper Eyes & Jagged Phantom Smile!
    p.poly([[23.5, 16.5], [29.5, 18.5], [24.5, 20.5]], "#fde047", null);
    p.poly([[38.5, 16.5], [32.5, 18.5], [37.5, 20.5]], "#fde047", null);
    p.line([[25, 23], [28, 24.5], [31, 22.8], [34, 24.5], [37, 23]], "#22d3ee", p.lw * 0.95);
  }

  // ========================================================================
  // MAIN ENTRYPOINT: drawMonster(ctx, speciesId, cx, cy, scale, time, opts)
  // ========================================================================
  function drawMonster(ctx, speciesId, cx, cy, scale = 3.0, time = 0, opts = {}) {
    const resolved = speciesId === "bytefox" ? "fitbot" : speciesId;
    const isBack = Boolean(opts.isBack);
    const isMega = Boolean(opts.isMega);

    // Keep identical screen footprint as prior 32*scale system by setting unit u = scale / 2
    const u = scale * 0.52;
    const bob = Math.sin(time * (isMega ? 6.5 : 4.2)) * 2.2 * u;
    const ox = cx - 32 * u + (opts.shakeX || 0);
    const oy = cy - 32 * u + bob + (opts.shakeY || 0);

    // Soft elliptical drop shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.30)";
    ctx.beginPath();
    ctx.ellipse(cx + (opts.shakeX || 0), cy + 25 * u, 21 * u, 6 * u, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (opts.hitFlash) ctx.filter = "brightness(3.2)";

    const p = createPainter(ctx, ox, oy, u);
    switch (resolved) {
      case "fitbot":        drawFitbot(ctx, p, time, isBack); break;
      case "florabio":      drawFlorabio(ctx, p, time, isBack); break;
      case "aqualily":      drawAqualily(ctx, p, time, isBack); break;
      case "algebrowl":     drawAlgebrowl(ctx, p, time, isBack); break;
      case "photonix":      drawPhotonix(ctx, p, time, isBack); break;
      case "alchemix":      drawAlchemix(ctx, p, time, isBack); break;
      case "crystalox":     drawCrystalox(ctx, p, time, isBack); break;
      case "voltchip":      drawVoltchip(ctx, p, time, isBack); break;
      case "terragon":      drawTerragon(ctx, p, time, isBack); break;
      case "prismyx":       drawPrismyx(ctx, p, time, isBack); break;
      case "leafsprite":    drawLeafsprite(ctx, p, time, isBack); break;
      case "droplet":       drawDroplet(ctx, p, time, isBack); break;
      case "sparkrat":      drawSparkrat(ctx, p, time, isBack); break;
      case "gearbug":       drawGearbug(ctx, p, time, isBack); break;
      case "drl_metagolem": drawBossDrl(ctx, p, time, isMega); break;
      case "gpa_phantom":   drawBossGpa(ctx, p, time); break;
      default:              drawFitbot(ctx, p, time, isBack); break;
    }

    ctx.restore();
  }

  return { drawMonster };
})();
