/* ==========================================================================
   HCMUS RPG — 2.5D Campus World Architecture, Props & Environmental Tiles
   Faithfully renders all zones from the official HCMUS CS2 Map Schematic:
   - Tòa A..G, Công viên & Đài phun nước E-F, Nhà Xe chéo, Nhà Điều Hành xanh-trắng,
     Nhà Thể Dục mái vòm oval, Nhà Văn Hóa Sinh Viên (vòng xoay phía Nam), Trường PTNK
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.SpritesWorld = (() => {
  const P = window.HCMUSGame.Palettes;

  // Deterministic pseudo-random per tile for organic non-repeating tile variations
  function hashTile(c, r) {
    let n = (c * 374761393 + r * 668265263) ^ 0x5bf03635;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) % 100;
  }

  function drawGrassTile(ctx, x, y, s, c, r) {
    const h = hashTile(c, r);
    ctx.fillStyle = h % 3 === 0 ? P.grass.alt : P.grass.base;
    ctx.fillRect(x, y, s, s);
    // Organic grass tufts & tiny wildflowers
    if (h < 35) {
      ctx.fillStyle = P.grass.light;
      ctx.fillRect(x + (h % 20) + 4, y + ((h * 7) % 20) + 4, 3, 2);
      ctx.fillRect(x + (h % 20) + 5, y + ((h * 7) % 20) + 2, 2, 2);
    } else if (h > 88) {
      ctx.fillStyle = P.grass.shade;
      ctx.fillRect(x + 8, y + 12, 4, 2);
      ctx.fillStyle = h % 3 === 0 ? P.grass.flower1 : h % 3 === 1 ? P.grass.flower2 : P.grass.flower3;
      ctx.fillRect(x + 9, y + 10, 3, 3);
    }
  }

  function drawPaverTile(ctx, x, y, s, c, r) {
    const h = hashTile(c, r);
    ctx.fillStyle = (c + r) % 2 === 0 ? P.road.paverA : P.road.paverB;
    ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = P.road.paverGrout;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    if (h < 22) {
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(x + 4, y + 4, 8, 3);
    }
  }

  function drawAsphaltTile(ctx, x, y, s, c, r, dashedH = false, dashedV = false) {
    const h = hashTile(c, r);
    ctx.fillStyle = h % 4 === 0 ? P.road.asphaltAlt : P.road.asphalt;
    ctx.fillRect(x, y, s, s);
    if (h < 18) {
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(x + (h % 24), y + ((h * 3) % 24), 3, 2);
    }
    if (dashedH && c % 2 === 0) {
      ctx.fillStyle = P.road.lineYellow;
      ctx.fillRect(x + 6, y + s / 2 - 2, s - 12, 4);
    }
    if (dashedV && r % 2 === 0) {
      ctx.fillStyle = P.road.lineYellow;
      ctx.fillRect(x + s / 2 - 2, y + 6, 4, s - 12);
    }
  }

  // Swaying Tall Wild Grass with rustle shake!
  function drawTallGrass(ctx, x, y, s, c, r, time, rustleIntensity = 0) {
    drawGrassTile(ctx, x, y, s, c, r);
    const sway = Math.sin(time * 2.6 + c * 0.7 + r * 0.5) * 1.6 + rustleIntensity * Math.sin(time * 28) * 3.5;
    for (let i = 0; i < 4; i++) {
      const bx = x + 3 + i * 7;
      const by = y + 10 + (i % 2) * 8;
      ctx.fillStyle = P.tallGrass.dark;
      ctx.fillRect(bx, by + 4, 5, 10);
      ctx.fillStyle = P.tallGrass.mid;
      ctx.fillRect(bx + sway * 0.4, by + 1, 5, 8);
      ctx.fillStyle = P.tallGrass.tip;
      ctx.fillRect(bx + sway, by - 2, 4, 5);
      ctx.fillStyle = P.tallGrass.highlight;
      ctx.fillRect(bx + sway + 1, by - 3, 2, 2);
    }
  }

  // Multi-layered Tree Canopy (Y-sorted prop with soft drop shadow)
  function drawTree(ctx, x, y, variant = 0, time = 0) {
    const sway = Math.sin(time * 1.8 + x * 0.02) * 1.1;
    // Soft shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.26)";
    ctx.beginPath();
    ctx.ellipse(x + 18, y + 27, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.fillStyle = "#5c3a21";
    ctx.fillRect(x + 12, y + 14, 8, 14);
    ctx.fillStyle = "#7c5233";
    ctx.fillRect(x + 13, y + 14, 3, 13);

    // 3-tier shaded foliage crown
    const cols = variant === 0
      ? ["#14532d", "#15803d", "#22c55e", "#86efac"]
      : variant === 1
      ? ["#064e3b", "#047857", "#10b981", "#6ee7b7"]
      : ["#365314", "#4d7c0f", "#84cc16", "#d9f99d"];

    ctx.fillStyle = cols[0];
    ctx.beginPath(); ctx.arc(x + 16 + sway * 0.4, y + 10, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cols[1];
    ctx.beginPath(); ctx.arc(x + 15 + sway * 0.7, y + 6, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cols[2];
    ctx.beginPath(); ctx.arc(x + 13 + sway, y + 2, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cols[3];
    ctx.fillRect(x + 9 + sway, y - 3, 5, 3);
    ctx.fillRect(x + 18 + sway, y + 3, 4, 2);
  }

  function drawBench(ctx, x, y) {
    ctx.fillStyle = "rgba(15,23,42,0.22)";
    ctx.fillRect(x + 3, y + 17, 34, 6);
    ctx.fillStyle = "#475569";
    ctx.fillRect(x + 5, y + 12, 4, 8);
    ctx.fillRect(x + 31, y + 12, 4, 8);
    ctx.fillStyle = "#b45309";
    ctx.fillRect(x + 2, y + 4, 36, 5);
    ctx.fillStyle = "#d97706";
    ctx.fillRect(x + 2, y + 10, 36, 5);
    ctx.fillStyle = "#fcd34d";
    ctx.fillRect(x + 4, y + 5, 32, 1.5);
  }

  function drawLampPost(ctx, x, y, time = 0) {
    ctx.fillStyle = "rgba(15,23,42,0.22)";
    ctx.beginPath(); ctx.ellipse(x + 6, y + 30, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x + 4, y - 8, 4, 38);
    ctx.fillStyle = "#475569";
    ctx.fillRect(x + 2, y + 24, 8, 6);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(x + 1, y - 14, 10, 7);
    const glow = 0.12 + 0.04 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(254, 240, 138, ${glow})`;
    ctx.beginPath(); ctx.arc(x + 6, y - 10, 18, 0, Math.PI * 2); ctx.fill();
  }

  function drawNoticeBoard(ctx, x, y) {
    ctx.fillStyle = "rgba(15,23,42,0.22)";
    ctx.fillRect(x + 2, y + 26, 30, 5);
    ctx.fillStyle = "#5c3a21";
    ctx.fillRect(x + 4, y + 14, 4, 15);
    ctx.fillRect(x + 26, y + 14, 4, 15);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(x, y, 34, 20);
    ctx.fillStyle = "#fefce8";
    ctx.fillRect(x + 3, y + 3, 28, 14);
    ctx.fillStyle = "#0284c7"; ctx.fillRect(x + 5, y + 5, 11, 5);
    ctx.fillStyle = "#ef4444"; ctx.fillRect(x + 18, y + 5, 10, 4);
    ctx.fillStyle = "#10b981"; ctx.fillRect(x + 5, y + 11, 18, 3);
  }

  function drawMotorbike(ctx, x, y, color = "#dc2626") {
    ctx.fillStyle = "rgba(15,23,42,0.24)";
    ctx.fillRect(x + 2, y + 15, 22, 6);
    ctx.fillStyle = "#111827";
    ctx.fillRect(x + 2, y + 12, 6, 6);
    ctx.fillRect(x + 18, y + 12, 6, 6);
    ctx.fillStyle = color;
    ctx.fillRect(x + 4, y + 6, 16, 7);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x + 6, y + 4, 9, 3);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(x + 18, y + 3, 3, 6);
  }

  // 2.5D Angled Building Shadow helper
  function drawBuildingShadow(ctx, x, y, w, h) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.24)";
    ctx.beginPath();
    ctx.moveTo(x + w, y + 12);
    ctx.lineTo(x + w + 16, y + 24);
    ctx.lineTo(x + w + 16, y + h + 12);
    ctx.lineTo(x + 14, y + h + 12);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
  }

  // Draw 2.5D Academic Building (Tòa A -> G & Trường PTNK)
  function drawAcademicBuilding(ctx, b, time = 0) {
    const { x, y, w, h, label, subtitle, style } = b;
    drawBuildingShadow(ctx, x, y, w, h);

    const roofH = Math.round(h * 0.44);
    const roofCol = style === "silver" ? P.buildings.buildingGRoof : P.buildings.academicRoof;
    const roofShade = style === "silver" ? "#94a3b8" : P.buildings.academicRoofShade;
    const wallCol = style === "silver" ? P.buildings.buildingGWall : P.buildings.academicWall;
    const wallShade = style === "silver" ? "#cbd5e1" : P.buildings.academicWallShade;

    // Outer crisp outline
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);

    // 2.5D Roof with border & corrugated rib highlights
    ctx.fillStyle = roofCol;
    ctx.fillRect(x, y, w, roofH);
    ctx.fillStyle = roofShade;
    ctx.fillRect(x, y + roofH - 7, w, 7);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(x + 4, y + 4, w - 8, 5);
    for (let rx = x + 14; rx < x + w - 16; rx += 26) {
      ctx.fillStyle = "rgba(15,23,42,0.12)";
      ctx.fillRect(rx, y + 10, 10, roofH - 20);
    }

    // Front 2.5D Facade with Balcony Slats & Reflective Glass Windows
    const wy = y + roofH;
    const wh = h - roofH;
    ctx.fillStyle = wallCol;
    ctx.fillRect(x, wy, w, wh);
    ctx.fillStyle = wallShade;
    ctx.fillRect(x, wy, w, 5); // Under-roof overhang shadow

    const winCols = Math.max(2, Math.floor((w - 18) / 26));
    const winStep = (w - 18) / winCols;
    for (let row = 0; row < 2; row++) {
      const py = wy + 9 + row * 20;
      if (py + 12 > y + h - 22) continue;
      for (let col = 0; col < winCols; col++) {
        const px = x + 10 + col * winStep;
        ctx.fillStyle = "#334155";
        ctx.fillRect(px, py, 16, 12);
        ctx.fillStyle = "#7dd3fc";
        ctx.fillRect(px + 2, py + 2, 12, 8);
        ctx.fillStyle = "#e0f2fe";
        ctx.fillRect(px + 3, py + 3, 4, 3); // Window glint
      }
    }

    // Entry stairs & Glass Double Doors (if building has an interactive door!)
    if (b.door) {
      const dx = b.door.x - 16;
      const dy = y + h - 24;
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(dx - 6, y + h, 44, 6); // Front concrete step
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(dx, dy, 32, 24);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(dx + 3, dy + 3, 12, 21);
      ctx.fillRect(dx + 17, dy + 3, 12, 21);
      // Floating gentle door indicator arrow
      const arrY = y + h + 10 + Math.sin(time * 5) * 2;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.moveTo(b.door.x, arrY - 5);
      ctx.lineTo(b.door.x - 5, arrY + 2);
      ctx.lineTo(b.door.x + 5, arrY + 2);
      ctx.closePath();
      ctx.fill();
    }

    // Building Nameplate Signboard
    const signW = Math.min(w - 10, 96);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x + (w - signW) / 2, y + 8, signW, 18);
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + (w - signW) / 2, y + 8, signW, 18);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 10.5px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x + w / 2, y + 20.5);
    if (subtitle) {
      ctx.fillStyle = "rgba(15,23,42,0.78)";
      ctx.fillRect(x + (w - signW) / 2, y + 28, signW, 13);
      ctx.fillStyle = "#fde047";
      ctx.font = "700 8.5px 'Be Vietnam Pro', sans-serif";
      ctx.fillText(subtitle, x + w / 2, y + 37.5);
    }
    ctx.textAlign = "left";
  }

  // Iconic Blue-White NHÀ ĐIỀU HÀNH (Professor's HQ & Lab)
  function drawNhaDieuHanh(ctx, b, time = 0) {
    const { x, y, w, h } = b;
    drawBuildingShadow(ctx, x, y, w, h);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = P.buildings.ndhLight;
    ctx.fillRect(x, y, w, h);

    // Blue-tinted rooftop glass block
    const roofH = 42;
    ctx.fillStyle = "#1e3a8a";
    ctx.fillRect(x, y, w, roofH);
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(x + 6, y + 5, w - 12, roofH - 12);
    // Rooftop louver stripes
    for (let lx = x + 12; lx < x + w - 14; lx += 16) {
      ctx.fillStyle = "rgba(191, 219, 254, 0.35)";
      ctx.fillRect(lx, y + 9, 8, roofH - 20);
    }

    // Modern blue-framed curtain wall windows
    for (let r = 0; r < 2; r++) {
      const wy = y + roofH + 6 + r * 20;
      for (let c = 0; c < 6; c++) {
        const wx = x + 12 + c * ((w - 24) / 6);
        ctx.fillStyle = "#1e3a8a";
        ctx.fillRect(wx, wy, 24, 13);
        ctx.fillStyle = "#60a5fa";
        ctx.fillRect(wx + 2, wy + 2, 20, 9);
        ctx.fillStyle = "#dbeafe";
        ctx.fillRect(wx + 4, wy + 3, 6, 3);
      }
    }

    // Iconic Cantilevered Concrete Awning + Golden HCMUS Text
    const awnY = y + h - 46;
    ctx.fillStyle = "#334155";
    ctx.fillRect(x - 8, awnY, w + 16, 18);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(x - 6, awnY + 2, w + 12, 10);
    ctx.fillStyle = "#fde047";
    ctx.font = "800 9px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("NHÀ ĐIỀU HÀNH · PHÒNG LAB GIÁO SƯ", x + w / 2, awnY + 11);

    // 6 Iconic Cylindrical Columns + Wide Glass Main Doors
    const gY = awnY + 18;
    const gH = y + h - gY;
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(x + 4, gY, w - 8, gH);
    for (let i = 0; i < 6; i++) {
      const cx = x + 10 + i * ((w - 26) / 5);
      ctx.fillStyle = "#334155"; ctx.fillRect(cx, gY, 6, gH);
      ctx.fillStyle = "#e2e8f0"; ctx.fillRect(cx + 1, gY, 2, gH);
    }

    // Main Sliding Door + Steps + Arrow
    const dx = b.door.x - 22;
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(dx - 8, y + h, 60, 8);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(dx, gY + 4, 44, gH - 4);
    const pulse = 0.45 + 0.2 * Math.sin(time * 4);
    ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
    ctx.fillRect(dx + 3, gY + 7, 18, gH - 7);
    ctx.fillRect(dx + 23, gY + 7, 18, gH - 7);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(dx - 5, gY + 4, 3, gH - 4);
    ctx.fillRect(dx + 46, gY + 4, 3, gH - 4);

    const arrY = y + h + 13 + Math.sin(time * 5) * 2;
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.moveTo(b.door.x, arrY - 5);
    ctx.lineTo(b.door.x - 6, arrY + 3);
    ctx.lineTo(b.door.x + 6, arrY + 3);
    ctx.closePath();
    ctx.fill();
    ctx.textAlign = "left";
  }

  // Iconic Oval-Domed NHÀ THỂ DỤC (GYM ARENA at Top Center!)
  function drawNhaTheDuc(ctx, b, time = 0) {
    const { x, y, w, h } = b;
    const cx = x + w / 2;
    const cy = y + h * 0.48;

    // Soft oval drop shadow
    ctx.fillStyle = "rgba(15,23,42,0.28)";
    ctx.beginPath();
    ctx.ellipse(cx + 10, cy + 18, w * 0.52, h * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lower Arena Base Wall
    ctx.fillStyle = "#7c5f2c";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, w * 0.5, h * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    // Giant Iconic Oval Dome Roof with radial rib shading!
    ctx.fillStyle = P.buildings.gymDomeShade;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.5, h * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.buildings.gymDome;
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy - 5, w * 0.44, h * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.ellipse(cx - 12, cy - 12, w * 0.24, h * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Roof dome structural lines
    ctx.strokeStyle = "rgba(124, 95, 44, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.36, h * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Gym Banners & Title Badge
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(cx - 64, cy - 12, 128, 22);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 64, cy - 12, 128, 22);
    ctx.fillStyle = "#fde047";
    ctx.font = "800 10.5px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🏆 NHÀ THỂ DỤC (GYM)", cx, cy + 3);
    ctx.textAlign = "left";

    // Championship fluttering flags flanking front entrance
    const fl = Math.sin(time * 6) * 2;
    [b.door.x - 42, b.door.x + 36].forEach((fx) => {
      ctx.fillStyle = "#475569"; ctx.fillRect(fx, y + h - 30, 3, 30);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(fx + 3, y + h - 28 + fl * 0.4, 14, 9);
      ctx.fillStyle = "#fde047"; ctx.fillRect(fx + 7, y + h - 25 + fl * 0.4, 5, 3);
    });

    // Front Gym Door
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(b.door.x - 20, y + h - 22, 40, 22);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(b.door.x - 16, y + h - 18, 32, 18);
    const arrY = y + h + 9 + Math.sin(time * 5) * 2;
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.moveTo(b.door.x, arrY - 5); ctx.lineTo(b.door.x - 6, arrY + 3); ctx.lineTo(b.door.x + 6, arrY + 3);
    ctx.closePath(); ctx.fill();
  }

  // Iconic Multi-Story Green NHÀ VĂN HÓA SINH VIÊN (PokéCenter + Library + Shop in South Roundabout!)
  function drawNhaVanHoa(ctx, b, time = 0) {
    const { x, y, w, h } = b;
    drawBuildingShadow(ctx, x, y, w, h);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = P.buildings.nvhGreen;
    ctx.fillRect(x, y, w, h);

    // Tiered emerald-glass floors (matching schematic!)
    for (let fl = 0; fl < 5; fl++) {
      const fy = y + 10 + fl * 16;
      ctx.fillStyle = "#064e3b";
      ctx.fillRect(x + 8, fy, w - 16, 11);
      ctx.fillStyle = P.buildings.nvhGlass;
      ctx.fillRect(x + 12, fy + 2, w - 24, 6);
      ctx.fillStyle = P.buildings.nvhGreenLight;
      ctx.fillRect(x + 4, fy + 11, w - 8, 4);
    }

    // Center Badge & Healing Cross Icon
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x + w / 2 - 72, y + h - 42, 144, 18);
    ctx.fillStyle = "#a7f3d0";
    ctx.font = "800 9.5px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✚ NHÀ VĂN HÓA SV · HỒI PHỤC", x + w / 2, y + h - 30);
    ctx.textAlign = "left";

    // Entry Door
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(b.door.x - 20, y + h - 22, 40, 22);
    ctx.fillStyle = "#34d399";
    ctx.fillRect(b.door.x - 16, y + h - 18, 32, 18);
    const arrY = y + h + 9 + Math.sin(time * 5) * 2;
    ctx.fillStyle = "#6ee7b7";
    ctx.beginPath();
    ctx.moveTo(b.door.x, arrY - 5); ctx.lineTo(b.door.x - 6, arrY + 3); ctx.lineTo(b.door.x + 6, arrY + 3);
    ctx.closePath(); ctx.fill();
  }

  // Angled NHÀ XE (Parking Shed below Tòa A-D, matching schematic!)
  function drawNhaXe(ctx, b) {
    const { x, y, w, h } = b;
    drawBuildingShadow(ctx, x, y, w, h);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = P.buildings.parkingRoof;
    ctx.fillRect(x, y, w, h - 16);
    // Corrugated metal roof panels
    for (let px = x + 10; px < x + w - 10; px += 18) {
      ctx.fillStyle = P.buildings.parkingShade;
      ctx.fillRect(px, y + 3, 6, h - 22);
    }
    // Parking floor strip underneath + neat motorbikes
    ctx.fillStyle = "#64748b";
    ctx.fillRect(x, y + h - 16, w, 16);
    for (let mx = x + 14; mx < x + w - 34; mx += 36) {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(mx - 4, y + h - 16, 2, 16);
      drawMotorbike(ctx, mx, y + h - 18, mx % 72 === 14 ? "#dc2626" : "#0284c7");
    }
    // Red-white security barrier at east end
    ctx.fillStyle = "#ef4444"; ctx.fillRect(x + w + 4, y + h - 10, 26, 5);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(x + w + 10, y + h - 10, 6, 5);
    ctx.fillRect(x + w + 22, y + h - 10, 6, 5);
    // Label
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x + w / 2 - 44, y + 10, 88, 18);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 10.5px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🛵 NHÀ XE SV", x + w / 2, y + 23);
    ctx.textAlign = "left";
  }

  // Circular Fountain Plaza between Tòa E & Tòa F (Animated water ripples!)
  function drawFountainPlaza(ctx, cx, cy, r, time = 0) {
    // Stone plaza circle
    ctx.fillStyle = "#d6d3cb";
    ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2; ctx.stroke();

    // Stone fountain basin
    ctx.fillStyle = P.water.rim;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.water.deep;
    ctx.beginPath(); ctx.arc(cx, cy, r - 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.water.mid;
    ctx.beginPath(); ctx.arc(cx, cy, r - 11, 0, Math.PI * 2); ctx.fill();

    // Animated expanding ripple rings
    for (let i = 0; i < 2; i++) {
      const rp = ((time * 18 + i * 16) % (r - 12)) + 4;
      ctx.strokeStyle = `rgba(224, 242, 254, ${Math.max(0, 1 - rp / r)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, cy, rp, 0, Math.PI * 2); ctx.stroke();
    }

    // Center Fountain Tier & Animated Water Spray
    const sp = Math.sin(time * 8) * 2.5;
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 2, cy - 11 - Math.abs(sp), 4, 10);
    ctx.fillRect(cx - 7, cy - 6 - sp * 0.4, 3, 3);
    ctx.fillRect(cx + 4, cy - 6 + sp * 0.4, 3, 3);
  }

  // Iconic HCMUS Linh Trung Terracotta Stone Gate Wall + Accordion Inox Gate + Guard Booth
  // Directly modeled on the user's 3 Google Street View photos next to Nhà Điều Hành!
  function drawHcmusMainGate(ctx, x, y, time = 0) {
    // 1. Zebra Crosswalk on Đ. Số 5A leading straight up to Nhà Điều Hành
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = "rgba(248, 250, 252, 0.85)";
      ctx.fillRect(x + 150 + i * 20, y + 36, 12, 26);
    }

    // 2. Terracotta Stone Monument Wall ("ĐHQG TP.HCM / TRƯỜNG ĐẠI HỌC / KHOA HỌC TỰ NHIÊN")
    // Soft shadow behind monument
    ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
    ctx.fillRect(x + 6, y + 32, 134, 14);
    // Stone masonry base (đá hộc xám)
    ctx.fillStyle = "#475569";
    ctx.fillRect(x, y + 26, 134, 10);
    for (let sx = x + 4; sx < x + 130; sx += 14) {
      ctx.fillStyle = sx % 28 === 4 ? "#64748b" : "#94a3b8";
      ctx.fillRect(sx, y + 28, 10, 6);
    }
    // Main terracotta/rose-sandstone wall slab
    ctx.fillStyle = "#9a5b42";
    ctx.fillRect(x - 2, y - 10, 138, 38);
    ctx.fillStyle = "#c98566";
    ctx.fillRect(x, y - 8, 134, 34);
    ctx.fillStyle = "#de9e7e";
    ctx.fillRect(x + 2, y - 6, 130, 5); // Top sunlight bevel
    // Raised metallic 3-line inscription matching photo 1!
    ctx.textAlign = "center";
    ctx.fillStyle = "#1e293b";
    ctx.font = "700 6.5px 'Be Vietnam Pro', sans-serif";
    ctx.fillText("ĐẠI HỌC QUỐC GIA TP. HỒ CHÍ MINH", x + 67, y + 2);
    ctx.font = "800 7.5px 'Be Vietnam Pro', sans-serif";
    ctx.fillText("TRƯỜNG ĐẠI HỌC", x + 67, y + 11);
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 10.5px 'Be Vietnam Pro', sans-serif";
    ctx.fillText("KHOA HỌC TỰ NHIÊN", x + 68, y + 22.5);
    ctx.fillStyle = "#334155";
    ctx.fillText("KHOA HỌC TỰ NHIÊN", x + 67, y + 21.5);
    ctx.textAlign = "left";
    // Lush green hedge planter right at the bottom of the stone wall (like photo 3!)
    for (let hx = x + 4; hx < x + 126; hx += 12) {
      ctx.fillStyle = "#15803d";
      ctx.beginPath(); ctx.arc(hx + 5, y + 34, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath(); ctx.arc(hx + 4, y + 32, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    // 3. Silver Accordion Stainless-Steel Gate (Cổng xếp inox kéo ngay cạnh tường đá!)
    const gx = x + 136;
    const gy = y + 8;
    ctx.fillStyle = "rgba(15,23,42,0.2)";
    ctx.fillRect(gx, gy + 18, 56, 5);
    for (let ix = gx; ix < gx + 54; ix += 9) {
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(ix, gy, 2, 20);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(ix + 1, gy, 1, 20);
      // X-cross lattice bars
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ix + 1, gy + 3); ctx.lineTo(ix + 8, gy + 17);
      ctx.moveTo(ix + 8, gy + 3); ctx.lineTo(ix + 1, gy + 17);
      ctx.stroke();
    }
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(gx, gy, 54, 2);

    // 4. White Security Guard Booth right beside the entrance (like Street View photos 2 & 3!)
    const bx = x + 266;
    const by = y - 14;
    ctx.fillStyle = "rgba(15,23,42,0.24)";
    ctx.fillRect(bx + 4, by + 34, 34, 8);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(bx - 1, by - 1, 36, 38);
    ctx.fillStyle = "#0284c7"; // Blue roof overhang
    ctx.fillRect(bx - 4, by - 4, 42, 10);
    ctx.fillStyle = "#f8fafc"; // White booth walls
    ctx.fillRect(bx, by + 6, 34, 30);
    ctx.fillStyle = "#38bdf8"; // Glass window
    ctx.fillRect(bx + 5, by + 10, 24, 12);
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(bx + 7, by + 12, 8, 4);
    const glint = 0.5 + 0.5 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(253, 224, 71, ${0.4 + glint * 0.4})`;
    ctx.fillRect(bx + 15, by - 2, 4, 3);
  }

  return {
    drawGrassTile,
    drawPaverTile,
    drawAsphaltTile,
    drawTallGrass,
    drawTree,
    drawBench,
    drawLampPost,
    drawNoticeBoard,
    drawMotorbike,
    drawAcademicBuilding,
    drawNhaDieuHanh,
    drawNhaTheDuc,
    drawNhaVanHoa,
    drawNhaXe,
    drawFountainPlaza,
    drawHcmusMainGate,
  };
})();
