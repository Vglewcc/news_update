/* ==========================================================================
   HCMUS Pixel Battle V2 — Smooth Campus 2 (Linh Trung) Overworld + 2-Boss RPG
   - Smooth 60 FPS continuous pixel movement & smooth camera follow
   - Full Campus 2 Landmarks (Cổng Chính, Nhà Điều Hành, Hồ Đài Phun Nước, Tòa B/C/D/E/F, Căng tin)
   - SPACE inspection for every landmark & NPC (Giảng viên + SV các khoa áo Navy / Đỏ đô)
   - Live Mini-map + Full Interactive Map [B]
   - Storyline:
       1. Go to Nhà Điều Hành -> Boss 1 (DRL-Metagolem -> Mega DRL-Titan X) leaps out!
       2. After beating Boss 1 -> Late for Toán Rời Rạc! Only route to Tòa F allowed ->
          While running to Tòa F, Boss 2 (GPA-Phantom Reaper, Ghost/Dark) leaps out!
   ========================================================================== */

(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const miniCanvas = document.getElementById("minimapCanvas");
  const miniCtx = miniCanvas.getContext("2d");
  const fullMapCanvas = document.getElementById("fullMapCanvas");
  const fullMapCtx = fullMapCanvas.getContext("2d");

  const $ = (id) => document.getElementById(id);

  // ---------- World Dimensions (32 x 22 tiles = 1024 x 704 px) ----------
  const TILE = 32;
  const MAP_COLS = 32;
  const MAP_ROWS = 22;
  const WORLD_W = MAP_COLS * TILE;
  const WORLD_H = MAP_ROWS * TILE;
  const VIEW_W = canvas.width;  // 540
  const VIEW_H = canvas.height; // 360

  // ---------- Core Game State ----------
  let mode = "overworld"; // 'overworld' | 'ambush' | 'transition' | 'battle'
  let questStage = "go_ndh"; // 'go_ndh' | 'rush_to_f' | 'done'
  let frame = 0;
  let busy = false;
  let particles = [];
  let floatingTexts = [];
  let screenShake = 0;
  let flashColor = null;
  let flashAlpha = 0;
  let transitionProgress = 0;
  let pendingBossIndex = 0;

  // Smooth continuous player state on Campus 2 map
  const keysHeld = new Set();
  const touchDir = { active: null };
  const playerOw = {
    x: 5.5 * TILE, // Spawn right inside Main Gate (Cổng Chính ĐH KHTN CS2)
    y: 18.2 * TILE,
    dir: "up",
    walkPhase: 0,
    moving: false,
  };
  const cam = { x: 0, y: 0 };

  // Ambush animation state (Boss leaping out of Nhà Điều Hành or Tòa F!)
  let ambush = null;

  // ---------- Buildings & Colliders (Matching Aerial Photo 2 + Facade Photo 1!) ----------
  // Coordinates in tile units: { id, tx, ty, tw, th, solid, name, roof, wall, info }
  const BUILDINGS = [
    {
      id: "ndh",
      tx: 11, ty: 1, tw: 9, th: 4,
      name: "Nhà Điều Hành (11 tầng)",
      info: "🏛️ NHÀ ĐIỀU HÀNH (NĐH) — Biểu tượng 11 tầng của ĐH KHTN Cơ sở 2 với 6 trụ cột nghiêng và dòng chữ vàng 'TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN'. Nơi đặt Phòng Đào tạo, Phòng CTSV và hội trường lớn.",
    },
    {
      id: "canteen",
      tx: 22, ty: 2, tw: 6, th: 3,
      name: "Căng tin & Nhà Đa Năng",
      roof: "#b91c1c", wall: "#f8fafc",
      info: "🍜 CĂNG TIN & NHÀ ĐA NĂNG — Nơi sinh viên các khoa nghỉ trưa, uống trà sữa nạp năng lượng và tổ chức các hoạt động thể thao, câu lạc bộ.",
    },
    {
      id: "toab",
      tx: 2, ty: 5, tw: 6, th: 3,
      name: "Tòa B · Phòng TN",
      roof: "#0f766e", wall: "#e2e8f0",
      info: "🧪 TÒA B — Khu giảng đường & phòng thí nghiệm Hóa học, Sinh học, Vật lý đại cương của Cơ sở 2 Linh Trung.",
    },
    {
      id: "toac",
      tx: 2, ty: 10, tw: 6, th: 3,
      name: "Tòa C · Giảng đường",
      roof: "#0f766e", wall: "#e2e8f0",
      info: "📚 TÒA C & TÒA D — Dãy phòng học lý thuyết rợp bóng cây xanh phía Tây Quảng trường Đài phun nước.",
    },
    {
      id: "toae",
      tx: 16, ty: 12, tw: 5, th: 4,
      name: "Tòa E · Giảng đường",
      roof: "#991b1b", wall: "#f1f5f9",
      info: "🏫 TÒA E (Mái ngói đỏ) — Dãy giảng đường lớn nằm cạnh Hồ Đài phun nước, nơi diễn ra nhiều lớp đại cương Vi tích phân, Đại số tuyến tính.",
    },
    {
      id: "toaf",
      tx: 24, ty: 13, tw: 6, th: 4,
      name: "Tòa F · Toán Rời Rạc",
      roof: "#64748b", wall: "#f8fafc",
      info: "📐 TÒA F — Dãy giảng đường hiện đại phía Đông Nam Cơ sở 2. Nơi diễn ra tiết học TOÁN RỜI RẠC (MTH00045) và nhiều lớp Khoa CNTT / Toán - Tin!",
    },
  ];

  // Oval Fountain Park collider (center of campus — Aerial Photo 2!)
  const FOUNTAIN = {
    cx: 13.5 * TILE,
    cy: 11.2 * TILE,
    rx: 76,
    ry: 46,
    name: "Quảng trường Hồ Đài Phun Nước",
    info: "⛲ QUẢNG TRƯỜNG HỒ ĐÀI PHUN NƯỚC — Trái tim xanh của ĐH KHTN Cơ sở 2 với hồ nước bầu dục cắt tia mặt trời tuyệt đẹp, thảm cỏ xanh mướt và lối đi tỏa ra tất cả các tòa nhà.",
  };

  // Interactive Landmarks (press SPACE nearby!)
  const LANDMARKS = [
    {
      id: "gate",
      x: 5.5 * TILE, y: 20.2 * TILE, radius: 56,
      label: "Cổng Chính ĐH KHTN CS2",
      info: "🚪 CỔNG CHÍNH TRƯỜNG ĐH KHOA HỌC TỰ NHIÊN — CƠ SỞ 2 (Khu đô thị ĐHQG-HCM, P. Đông Hòa / Linh Trung, Thủ Đức). Nơi đón hàng chục ngàn tân sinh viên KHTN mỗi năm! (Bấm phím B để mở Bản đồ toàn trường).",
    },
    {
      id: "board",
      x: 9.5 * TILE, y: 16.5 * TILE, radius: 44,
      label: "Bảng Tin Sinh Viên",
      info: "📌 BẢNG TIN KHTN: 'Nhắc nhở sinh viên K26: 1) Tới cổng Nhà Điều Hành kiểm tra minh chứng ĐRL. 2) Kiểm tra lịch học Toán Rời Rạc tại Tòa F kẻo trễ giờ! Hãy bật NewsHub để không bỏ lỡ thông báo.'",
    },
    {
      id: "fountain_sign",
      x: FOUNTAIN.cx, y: FOUNTAIN.cy + FOUNTAIN.ry + 14, radius: 52,
      label: FOUNTAIN.name,
      info: FOUNTAIN.info,
    },
  ];

  // Campus NPCs: Professors + Students from other faculties wearing the exact 3 HCMUS uniform variants!
  const NPCS = [
    {
      id: "guard",
      name: "Chú Bảo vệ Cổng Chính",
      role: "guard",
      x: 8.2 * TILE, y: 19.3 * TILE, dir: "left",
      talk: () =>
        "👮 Chú Bảo vệ: Chào tân sinh viên áo trắng KHTN! Em có thể bấm SPACE trước cổng trường để xem thông tin, bấm B mở Bản đồ CS2, rồi đi thẳng lên Nhà Điều Hành phía Bắc nhé!",
    },
    {
      id: "sv_math",
      name: "Sinh viên Khoa Toán - Tin (Áo Navy)",
      role: "navy",
      x: 10.6 * TILE, y: 12.6 * TILE, dir: "right",
      talk: () =>
        "👕 SV Khoa Toán - Tin (Áo Polo Xanh Navy): Nghe tin gì chưa bạn ơi? Quy chế ĐRL mới nghe đâu có thêm Mục 6 và giới hạn trần điểm kiếm được đó! Nhớ bật NewsHub Radar nếu đụng Quái vật ĐRL trước Nhà Điều Hành nha!",
    },
    {
      id: "sv_chem",
      name: "Sinh viên Khoa Hóa học (Áo Đỏ Đô)",
      role: "maroon",
      x: 8.8 * TILE, y: 8.4 * TILE, dir: "down",
      talk: () =>
        "👕 SV Khoa Hóa học (Áo Polo Đỏ Đô): Tụi mình vừa làm thí nghiệm ở Tòa B xong! Phía trước là Nhà Điều Hành 11 tầng đó, cẩn thận con Quái vật Hệ Thép hay nhảy ra từ cổng chính lắm!",
    },
    {
      id: "prof_ctsv",
      name: "Cô Phòng Công tác Sinh viên",
      role: "prof",
      x: 11.2 * TILE, y: 6.2 * TILE, dir: "down",
      talk: () =>
        "👩‍🏫 Cô Phòng CTSV: Chào em! Nhà Điều Hành ở ngay phía trước. Khi đối mặt Quái vật Điểm Rèn Luyện, nếu nó tích tụ chiêu INFORMATION INCURSION, em phải dùng 'Bật NewsHub Radar' ngay lượt đó để không bị trừ sạch ĐRL nhé!",
    },
    {
      id: "sv_bio",
      name: "Sinh viên Khoa Sinh học - CNSH (Áo Đỏ Đô)",
      role: "maroon",
      x: 22.8 * TILE, y: 6.4 * TILE, dir: "left",
      talk: () =>
        "👕 SV Khoa Sinh học - CNSH (Áo Polo Đỏ Đô): Ở Căng tin có Trà Sữa 227 cực ngon, uống vào hồi ĐRL nhanh lắm! Chúc bạn qua môn suôn sẻ!",
    },
    {
      id: "prof_math",
      name: "Thầy Giảng viên Toán Rời Rạc",
      role: "prof",
      x: 19.6 * TILE, y: 10.4 * TILE, dir: "down",
      talk: () =>
        questStage === "rush_to_f"
          ? "👨‍🏫 Thầy Toán Rời Rạc: Trời ơi em trễ giờ rồi! Chạy nhanh qua Tòa F phía bên phải đi, coi chừng Quái vật Điểm Môn Học (Hệ Ma & Bóng tối) phục kích trên đường!"
          : "👨‍🏫 Thầy Toán Rời Rạc: Chiều nay lớp Toán Rời Rạc (MTH00045) học ở Tòa F bên Đông Nam nhé em! Xong việc ở Nhà Điều Hành nhớ chạy sang ngay kẻo trễ điểm danh!",
    },
    {
      id: "sv_mst",
      name: "Sinh viên Khoa Vật liệu (Áo Navy)",
      role: "navy",
      x: 22.8 * TILE, y: 16.8 * TILE, dir: "up",
      talk: () =>
        "👕 SV Khoa KH&CN Vật liệu (Áo Polo Xanh Navy): Tòa F nằm ngay bên phải đây rồi! Nghe đồn gần giờ thi, một bóng ma mang chữ F (0.0) hay xuất hiện chắn đường vào lớp Toán Rời Rạc lắm!",
    },
  ];

  // ---------- Player Battle Moves & Items (Crisp Vietnamese) ----------
  const PLAYER_MOVES = [
    {
      id: "cay_de",
      name: "Cày Đề Xuyên Đêm",
      tag: "Ổn định · Chính xác",
      power: 34,
      pp: 15,
      maxPp: 15,
    },
    {
      id: "xtn",
      name: "Xuân Tình Nguyện",
      tag: "Cộng ĐRL · Hồi +22",
      power: 24,
      heal: 22,
      pp: 8,
      maxPp: 8,
    },
    {
      id: "newshub",
      name: "Bật NewsHub Radar",
      tag: "Khiên · Chặn Incursion",
      power: 0,
      shield: true,
      pp: 6,
      maxPp: 6,
    },
    {
      id: "do_an",
      name: "All-In Đồ Án Cuối Kỳ",
      tag: "Chí mạng cực mạnh",
      power: 50,
      recoil: 8,
      pp: 5,
      maxPp: 5,
    },
  ];

  function createFreshBag() {
    return [
      { id: "trasua", name: "Trà Sữa Căng Tin CS2", qty: 3, desc: "Hồi +35 điểm" },
      { id: "caphe", name: "Cà Phê Đá Làng ĐH", qty: 2, desc: "Giải Choáng/Lú lẫn +20" },
      { id: "newshub_pass", name: "Thông Báo Sớm NewsHub", qty: 2, desc: "Phá trần ĐRL về 100 + Khiên" },
      { id: "quychuan", name: "Sổ Tay Quy Chế HCMUS", qty: 2, desc: "Tăng 40% sát thương (3 lượt)" },
    ];
  }

  function createBoss(bossIdx) {
    if (bossIdx === 0) {
      return {
        index: 0,
        name: "DRL-METAGOLEM",
        megaName: "MEGA DRL-TITAN X",
        lv: "LV.50",
        types: [{ label: "HỆ THÉP · ĐRL", cls: "steel" }],
        megaTypes: [
          { label: "MEGA THÉP", cls: "mega" },
          { label: "MỤC 6 MỚI", cls: "steel" },
        ],
        hp: 200,
        maxHp: 200,
        isMega: false,
        chargingIncursion: false,
        incursionUsedCount: 0,
        turnCount: 0,
        enraged: false,
        introText:
          "Từ cổng Nhà Điều Hành, quái vật hệ THÉP DRL-METAGOLEM (Điểm Rèn Luyện) đã chặn đường bạn!",
        infoText:
          "BOSS 1 (HỆ THÉP): Confusion (mất ĐRL vì không hiểu luật), Explosion of News (gây Choáng), Late Updates (trừ ĐRL). Dưới 55% HP sẽ MEGA EVOLVE (thêm Mục 6, khóa trần ĐRL xuống 70/100) và tung INFORMATION INCURSION trừ sạch ĐRL nếu bạn không bật NewsHub Radar!",
      };
    }
    return {
      index: 1,
      name: "GPA-PHANTOM REAPER",
      megaName: "GPA-PHANTOM REAPER",
      lv: "LV.65",
      types: [
        { label: "HỆ MA", cls: "ghost" },
        { label: "BÓNG TỐI · MÔN HỌC", cls: "dark" },
      ],
      megaTypes: [],
      hp: 240,
      maxHp: 240,
      isMega: false,
      chargingVoid: false,
      turnCount: 0,
      enraged: false,
      introText:
        "Trên đường chạy trễ tới Tòa F, GPA-PHANTOM REAPER (Hệ MA & BÓNG TỐI — Quái Vật Điểm Môn Học) bất ngờ nhảy ra chặn lối!",
      infoText:
        "BOSS 2 (HỆ MA / BÓNG TỐI): Shadow Bell Curve (kéo phổ điểm giảm sát thương), Phantom Deadline 23:59 (gieo Lời nguyền mất điểm mỗi lượt), Retake Curse (hút điểm để hồi máu Boss) và Void Academic Warning F (0.0)!",
    };
  }

  let battle = null;

  // ---------- Dialogue Typewriter ----------
  let typingTimer = null;
  function showDialogue(text, onDone = null, holdMs = 1050) {
    if (typingTimer) clearInterval(typingTimer);
    const el = $("dialogueText");
    const cur = $("dialogueCursor");
    el.textContent = "";
    cur.classList.add("hidden");
    let i = 0;
    typingTimer = setInterval(() => {
      el.textContent += text[i] || "";
      i++;
      if (i >= text.length) {
        clearInterval(typingTimer);
        typingTimer = null;
        cur.classList.remove("hidden");
        if (onDone) setTimeout(onDone, holdMs);
      }
    }, 15);
  }

  function setInstantDialogue(text) {
    if (typingTimer) { clearInterval(typingTimer); typingTimer = null; }
    $("dialogueText").textContent = text;
    $("dialogueCursor").classList.add("hidden");
  }

  // ---------- Quest Pill Updater ----------
  function updateQuestUI() {
    const pill = $("questPill");
    const txt = $("questText");
    if (questStage === "go_ndh") {
      pill.classList.remove("urgent");
      txt.textContent = "Nhiệm vụ 1: Khám phá Cơ sở 2 & tới cổng Nhà Điều Hành nộp ĐRL";
    } else if (questStage === "rush_to_f") {
      pill.classList.add("urgent");
      txt.textContent = "⏰ TRỄ GIỜ TOÁN RỜI RẠC! Chạy hết tốc lực tới Tòa F (Đông Nam)!";
    } else {
      pill.classList.remove("urgent");
      txt.textContent = "🏆 Đã vượt ải cả 2 Boss! Tự do khám phá ĐH KHTN Cơ sở 2";
    }
  }

  // ---------- Collision Detection (Smooth Bounding Box) ----------
  function isBlocked(nx, ny) {
    // Outer campus fence/tree perimeter
    const pad = 12;
    if (nx < TILE * 1.2 || nx > WORLD_W - TILE * 1.8 || ny < TILE * 1.2 || ny > WORLD_H - TILE * 1.6) {
      return true;
    }

    // During "rush_to_f" (Trễ giờ Toán Rời Rạc): restrict player from wandering back to far West/South Gate
    if (questStage === "rush_to_f") {
      if (nx < 9.2 * TILE || ny > 18.2 * TILE) {
        if (frame % 35 === 0) {
          setInstantDialogue("⏰ Đang TRỄ GIỜ TOÁN RỜI RẠC rồi! Lúc này chỉ được chạy thẳng về phía Tòa F (Đông Nam) thôi!");
        }
        return true;
      }
    }

    // Building solid footprints
    for (const b of BUILDINGS) {
      const bx1 = b.tx * TILE - 8;
      const by1 = b.ty * TILE - 4;
      const bx2 = (b.tx + b.tw) * TILE - 8;
      const by2 = (b.ty + b.th) * TILE - 10;
      if (nx + pad > bx1 && nx - pad < bx2 && ny + pad > by1 && ny - pad < by2) {
        return true;
      }
    }

    // Oval Fountain water basin collider (keep walkways around it smoothly walkable!)
    const dx = (nx + 14 - FOUNTAIN.cx) / (FOUNTAIN.rx - 14);
    const dy = (ny + 14 - FOUNTAIN.cy) / (FOUNTAIN.ry - 12);
    if (dx * dx + dy * dy < 0.85) return true;

    // NPC colliders
    for (const n of NPCS) {
      if (Math.hypot(nx - n.x, ny - n.y) < 22) return true;
    }

    return false;
  }

  // ---------- Nearby Interactable Lookup (for SPACE prompt & inspection) ----------
  function getNearestInteractable() {
    const px = playerOw.x + 16;
    const py = playerOw.y + 16;

    // 1. Check NPCs first
    let best = null;
    let bestDist = 48;
    for (const n of NPCS) {
      const d = Math.hypot(px - (n.x + 16), py - (n.y + 16));
      if (d < bestDist) {
        bestDist = d;
        best = { label: `Nói chuyện: ${n.name}`, action: () => showDialogue(n.talk(), null, 0) };
      }
    }
    if (best) return best;

    // 2. Check Landmarks (Cổng trường, Bảng tin, Đài phun nước)
    for (const lm of LANDMARKS) {
      const d = Math.hypot(px - lm.x, py - lm.y);
      if (d < lm.radius) {
        return { label: `Xem: ${lm.label}`, action: () => showDialogue(lm.info, null, 0) };
      }
    }

    // 3. Check Buildings (standing right below / beside any building)
    for (const b of BUILDINGS) {
      const bx1 = b.tx * TILE - 22;
      const by1 = b.ty * TILE - 14;
      const bx2 = (b.tx + b.tw) * TILE + 22;
      const by2 = (b.ty + b.th) * TILE + 30;
      if (px >= bx1 && px <= bx2 && py >= by1 && py <= by2) {
        return { label: `Xem: ${b.name}`, action: () => showDialogue(b.info, null, 0) };
      }
    }

    return null;
  }

  function triggerSpaceInspect() {
    if (mode !== "overworld") return;
    RetroAudio.ensureCtx();
    RetroAudio.startBgm("overworld");
    const target = getNearestInteractable();
    if (target) {
      RetroAudio.sfx.blip();
      target.action();
    } else {
      RetroAudio.sfx.blip();
      setInstantDialogue("📍 Bạn đang ở khuôn viên ĐH Khoa học Tự nhiên — Cơ sở 2 (Linh Trung). Hãy lại gần Cổng trường, Tòa nhà hoặc Giảng viên/Sinh viên rồi bấm SPACE!");
    }
  }

  // ---------- Boss Ambush Cutscenes on Overworld! ----------
  function triggerBossAmbush(bossIdx) {
    if (mode !== "overworld") return;
    mode = "ambush";
    keysHeld.clear();
    touchDir.active = null;
    RetroAudio.ensureCtx();
    RetroAudio.stopBgm();
    RetroAudio.sfx.encounter();

    const startX = bossIdx === 0 ? 15 * TILE : 26.5 * TILE;
    const startY = bossIdx === 0 ? 4.2 * TILE : 15.2 * TILE;
    const targetX = playerOw.x + (bossIdx === 0 ? 0 : 42);
    const targetY = playerOw.y + (bossIdx === 0 ? -48 : -16);

    ambush = {
      bossIdx,
      t: 0,
      startX,
      startY,
      targetX,
      targetY,
      x: startX,
      y: startY,
      landed: false,
    };

    const shout =
      bossIdx === 0
        ? "❗ CẢNH BÁO! Ngay trước cổng Nhà Điều Hành, Quái vật Điểm Rèn Luyện DRL-METAGOLEM (Hệ Thép) bất ngờ NHẢY VỌT RA chặn đường bạn!"
        : "❗ BÓNG TỐI ẬP ĐẾN! Đang chạy trễ giờ Toán Rời Rạc tới Tòa F, Quái vật Điểm Môn Học GPA-PHANTOM REAPER (Hệ Ma & Bóng tối) nhảy ra từ bóng tối Tòa F!";
    setInstantDialogue(shout);
  }

  function startEncounterTransition(bossIdx = 0) {
    mode = "transition";
    transitionProgress = 0;
    pendingBossIndex = bossIdx;
    $("overworldUi").classList.add("hidden");
    $("owSidePanel").classList.add("hidden");
    $("campusMapModal").classList.add("hidden");
    RetroAudio.ensureCtx();
    RetroAudio.stopBgm();
    RetroAudio.sfx.encounter();
  }

  function returnToOverworld(afterVictoryBossIdx = null) {
    mode = "overworld";
    busy = false;
    battle = null;
    ambush = null;
    $("battleHud").classList.add("hidden");
    hideAllActionPanels();
    $("overworldUi").classList.remove("hidden");
    $("owSidePanel").classList.remove("hidden");
    RetroAudio.startBgm("overworld");

    // Story transition right after defeating Boss 1 -> Late for Toán Rời Rạc -> Run to Tòa F!
    if (afterVictoryBossIdx === 0 && questStage === "go_ndh") {
      questStage = "rush_to_f";
      playerOw.x = 15 * TILE;
      playerOw.y = 6.2 * TILE;
      playerOw.dir = "down";
      updateQuestUI();
      RetroAudio.sfx.lateUpdate();
      showCinematic(
        "⏰ TING TING! TRỄ GIỜ HỌC TOÁN RỜI RẠC!<br/><span style='font-size:14px;color:#fff'>Bạn đã hạ gục Boss ĐRL, nhưng đã quá giờ điểm danh tại TÒA F!<br/>Hãy chạy hết tốc lực sang TÒA F ngay!</span>",
        2400,
        () => {
          showDialogue(
            "⏰ THÔNG BÁO KHẨN: Đã trễ giờ học TOÁN RỜI RẠC tại Tòa F! Hãy chạy theo mũi tên vàng về phía Đông Nam (Tòa F) ngay lập tức!",
            null,
            0
          );
        }
      );
      return;
    }

    if (afterVictoryBossIdx === 1) {
      questStage = "done";
      playerOw.x = 25 * TILE;
      playerOw.y = 17.6 * TILE;
      playerOw.dir = "up";
      updateQuestUI();
      showDialogue(
        "🏆 CHÚC MỪNG! Bạn đã đánh bại cả Quái vật ĐRL lẫn Quái vật Môn học, kịp vào lớp Toán Rời Rạc tại Tòa F và giữ vững học bổng KHTN!",
        null,
        0
      );
      return;
    }

    updateQuestUI();
    setInstantDialogue("Bạn đang ở sân trường ĐH KHTN Cơ sở 2. Dùng WASD/mũi tên để đi lại, SPACE để xem địa danh, B để mở Bản đồ.");
  }

  // ---------- Battle Engine ----------
  function initBattle(bossIdx = 0) {
    mode = "battle";
    busy = true;
    particles = [];
    floatingTexts = [];
    $("overworldUi").classList.add("hidden");
    $("owSidePanel").classList.add("hidden");
    $("campusMapModal").classList.add("hidden");
    $("battleHud").classList.remove("hidden");
    $("endPanel").classList.add("hidden");

    const boss = createBoss(bossIdx);
    const moves = PLAYER_MOVES.map((m) => ({ ...m }));

    battle = {
      bossIdx,
      boss,
      player: {
        hp: 100,
        maxHp: 100,
        hpCap: 100,
        confusedTurns: 0,
        stunned: false,
        cursedTurns: 0,
        shieldTurns: 0,
        atkBuffTurns: 0,
        atkDebuffTurns: 0,
        blinkTimer: 0,
        shakeTimer: 0,
      },
      bossBlinkTimer: 0,
      bossShakeTimer: 0,
      moves,
      bag: createFreshBag(),
      over: false,
      won: false,
    };

    RetroAudio.ensureCtx();
    RetroAudio.startBgm(bossIdx === 0 ? "boss1" : "boss2");
    updateHud();
    hideAllActionPanels();

    showDialogue(boss.introText, () => {
      busy = false;
      showMainMenu();
    });
  }

  function hideAllActionPanels() {
    $("owSidePanel").classList.add("hidden");
    $("mainMenuPanel").classList.add("hidden");
    $("movesPanel").classList.add("hidden");
    $("bagPanel").classList.add("hidden");
    $("endPanel").classList.add("hidden");
  }

  function showMainMenu() {
    if (!battle || battle.over) return;
    hideAllActionPanels();
    $("mainMenuPanel").classList.remove("hidden");
    const metric = battle.bossIdx === 0 ? "ĐRL" : "GPA";
    setInstantDialogue(`SV HCMUS sẽ chọn hành động gì? (${metric}: ${battle.player.hp}/${battle.player.hpCap})`);
  }

  function showMovesMenu() {
    hideAllActionPanels();
    const panel = $("movesPanel");
    panel.innerHTML =
      battle.moves
        .map(
          (m, idx) => `
      <button class="cmd-btn" data-move-idx="${idx}" ${m.pp <= 0 ? "disabled" : ""}>
        <span>${m.name}</span>
        <span class="move-meta">${m.tag} · PP ${m.pp}/${m.maxPp}</span>
      </button>`
        )
        .join("") + `<button class="cmd-btn back-btn" data-back="1">← Quay lại</button>`;
    panel.classList.remove("hidden");
  }

  function showBagMenu() {
    hideAllActionPanels();
    const panel = $("bagPanel");
    panel.innerHTML =
      battle.bag
        .map(
          (it, idx) => `
      <button class="cmd-btn" data-item-idx="${idx}" ${it.qty <= 0 ? "disabled" : ""}>
        <span>${it.name} (x${it.qty})</span>
        <span class="move-meta">${it.desc}</span>
      </button>`
        )
        .join("") + `<button class="cmd-btn back-btn" data-back="1">← Quay lại</button>`;
    panel.classList.remove("hidden");
  }

  function showEndMenu(won) {
    hideAllActionPanels();
    const btn = $("btnNextOrRetry");
    if (won && battle.bossIdx === 0) {
      btn.textContent = "🏃 TIẾP TỤC · CHẠY TỚI TÒA F (TOÁN RỜI RẠC)";
    } else if (won && battle.bossIdx === 1) {
      btn.textContent = "🏆 HOÀN THÀNH · VỀ SÂN TÒA F";
    } else {
      btn.textContent = "🔄 PHỤC THÙ NGAY";
    }
    $("endPanel").classList.remove("hidden");
  }

  function updateHud() {
    if (!battle) return;
    const b = battle.boss;
    const p = battle.player;

    $("enemyName").textContent = b.isMega ? b.megaName : b.name;
    $("enemyLv").textContent = b.isMega ? "MEGA" : b.lv;
    const types = b.isMega && b.megaTypes.length ? b.megaTypes : b.types;
    $("enemyTypes").innerHTML = types.map((t) => `<span class="type-pill ${t.cls}">${t.label}</span>`).join("");

    const ePct = Math.max(0, Math.min(100, (b.hp / b.maxHp) * 100));
    const eFill = $("enemyHpFill");
    eFill.style.width = `${ePct}%`;
    eFill.className = `hp-fill ${ePct <= 25 ? "crit" : ePct <= 50 ? "warn" : ""}`;
    $("enemyHpNum").textContent = `${Math.max(0, b.hp)}/${b.maxHp}`;

    const eTags = [];
    if (b.chargingIncursion) eTags.push(`<span class="st-tag incursion">INCURSION!</span>`);
    if (b.chargingVoid) eTags.push(`<span class="st-tag curse">VOID F!</span>`);
    if (b.isMega) eTags.push(`<span class="st-tag conf">TRẦN ĐRL MỚI</span>`);
    $("enemyStatusText").innerHTML = eTags.join("");

    const isBoss2 = battle.bossIdx === 1;
    $("playerHpLabel").textContent = isBoss2 ? "GPA" : "ĐRL";
    const pPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
    const pFill = $("playerHpFill");
    pFill.style.width = `${pPct}%`;
    pFill.className = `hp-fill ${pPct <= 25 ? "crit" : pPct <= 55 ? "warn" : ""}`;

    const lockedPct = Math.max(0, 100 - (p.hpCap / p.maxHp) * 100);
    $("playerCapLock").style.width = `${lockedPct}%`;
    const capBadge = $("playerCapBadge");
    if (p.hpCap < p.maxHp) {
      capBadge.textContent = `TRẦN ĐRL: ${p.hpCap}`;
      capBadge.classList.remove("hidden");
    } else {
      capBadge.classList.add("hidden");
    }

    if (isBoss2) {
      $("playerHpNum").textContent = `${((Math.max(0, p.hp) / 100) * 4.0).toFixed(2)}/4.00`;
    } else {
      $("playerHpNum").textContent = `${Math.max(0, p.hp)}/${p.hpCap}`;
    }

    const pTags = [];
    if (p.shieldTurns > 0) pTags.push(`<span class="st-tag shield">NEWSHUB KHIÊN</span>`);
    if (p.confusedTurns > 0) pTags.push(`<span class="st-tag conf">LÚ LẪN</span>`);
    if (p.stunned) pTags.push(`<span class="st-tag stun">CHOÁNG</span>`);
    if (p.cursedTurns > 0) pTags.push(`<span class="st-tag curse">NGUYỀN</span>`);
    $("playerStatusText").innerHTML = pTags.join("");
  }

  function spawnParticles(x, y, colors, count = 20, speed = 4) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1 + Math.random() * speed;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1,
        size: 3 + Math.floor(Math.random() * 4),
        color: colors[i % colors.length],
        life: 24 + Math.floor(Math.random() * 20),
      });
    }
  }

  function addFloatText(x, y, text, color = "#ef4444") {
    floatingTexts.push({ x, y, text, color, life: 48 });
  }

  function triggerFlash(color, alpha = 0.75) {
    flashColor = color;
    flashAlpha = alpha;
  }

  function showCinematic(html, durationMs = 1500, cb = null) {
    const ov = $("cinematicOverlay");
    $("cinematicText").innerHTML = html;
    ov.classList.remove("hidden");
    setTimeout(() => {
      ov.classList.add("hidden");
      if (cb) cb();
    }, durationMs);
  }

  function damageBoss(dmg, isCrit = false) {
    battle.boss.hp = Math.max(0, battle.boss.hp - dmg);
    battle.bossBlinkTimer = 20;
    battle.bossShakeTimer = 14;
    screenShake = isCrit ? 12 : 6;
    spawnParticles(388, 128, isCrit ? ["#fde047", "#f97316", "#ffffff"] : ["#38bdf8", "#f8fafc", "#f59e0b"], isCrit ? 28 : 16, 4.5);
    addFloatText(370, 92, isCrit ? `-${dmg} CHÍ MẠNG!` : `-${dmg}`, isCrit ? "#fde047" : "#ffffff");
    updateHud();
  }

  function damagePlayer(dmg, label = null, color = "#ef4444") {
    battle.player.hp = Math.max(0, battle.player.hp - dmg);
    battle.player.blinkTimer = 20;
    battle.player.shakeTimer = 14;
    screenShake = Math.min(18, Math.max(6, Math.floor(dmg / 3)));
    spawnParticles(142, 245, [color, "#f8fafc", "#f97316"], 18, 4);
    addFloatText(118, 204, label || `-${dmg}`, color);
    updateHud();
  }

  function healPlayer(amount) {
    const p = battle.player;
    const before = p.hp;
    p.hp = Math.min(p.hpCap, p.hp + amount);
    const actual = p.hp - before;
    RetroAudio.sfx.heal();
    spawnParticles(142, 242, ["#22c55e", "#86efac", "#fde047"], 16, 3);
    addFloatText(118, 204, actual > 0 ? `+${actual}` : "CHẠM TRẦN!", actual > 0 ? "#4ade80" : "#f59e0b");
    updateHud();
    return actual;
  }

  function executePlayerMove(moveIdx) {
    if (busy || !battle || battle.over) return;
    const move = battle.moves[moveIdx];
    if (!move || move.pp <= 0) return;

    busy = true;
    hideAllActionPanels();
    RetroAudio.sfx.confirm();
    const p = battle.player;

    if (p.stunned && !move.shield) {
      p.stunned = false;
      updateHud();
      showDialogue("SV HCMUS bị CHOÁNG vì bùng nổ tin tức (Explosion of News), mất lượt này!", () => endPlayerTurn());
      return;
    }

    if (p.confusedTurns > 0) {
      p.confusedTurns--;
      if (!move.shield && Math.random() < 0.36) {
        RetroAudio.sfx.confusion();
        damagePlayer(10, "-10 LÚ LẪN!", "#f59e0b");
        showDialogue("SV HCMUS đang LÚ LẪN vì không hiểu luật quy chế, tự nộp nhầm minh chứng và mất 10 điểm!", () => {
          if (!checkBattleOver()) endPlayerTurn();
        });
        return;
      }
    }

    move.pp--;

    if (move.shield) {
      p.shieldTurns = 2;
      p.stunned = false;
      p.confusedTurns = 0;
      p.cursedTurns = 0;
      p.atkBuffTurns = 2;
      RetroAudio.sfx.shield();
      triggerFlash("#38bdf8", 0.38);
      spawnParticles(142, 240, ["#38bdf8", "#0284c7", "#fde047"], 26, 4.5);
      updateHud();
      showDialogue(
        "SV HCMUS bật NEWSHUB RADAR! Giải mọi trạng thái xấu, dựng KHIÊN chặn Information Incursion và tăng mạnh sát thương!",
        () => endPlayerTurn(),
        1200
      );
      return;
    }

    let mult = 1.0;
    if (p.atkBuffTurns > 0) mult *= 1.35;
    if (p.atkDebuffTurns > 0) mult *= 0.8;
    const isCrit = move.id === "do_an" ? Math.random() < 0.45 : Math.random() < 0.14;
    if (isCrit) mult *= 1.4;
    const dmg = Math.round((move.power + Math.floor(Math.random() * 8)) * mult);

    if (isCrit) RetroAudio.sfx.crit();
    else RetroAudio.sfx.hit();

    damageBoss(dmg, isCrit);

    let msg = `SV HCMUS dùng ${move.name}! Gây ${dmg} sát thương${isCrit ? " (CHÍ MẠNG!)" : ""}!`;
    if (move.heal) {
      const gained = healPlayer(move.heal);
      msg += gained > 0 ? ` Hồi +${gained} điểm!` : ` (Đã chạm trần ${p.hpCap}!)`;
    }
    if (move.recoil && battle.boss.hp > 0) {
      p.hp = Math.max(1, p.hp - move.recoil);
      updateHud();
      msg += ` (Thức khuya tốn ${move.recoil} thể lực).`;
    }

    showDialogue(msg, () => {
      if (!checkBattleOver()) checkMegaEvolutionThenBossTurn();
    });
  }

  function useBagItem(itemIdx) {
    if (busy || !battle || battle.over) return;
    const it = battle.bag[itemIdx];
    if (!it || it.qty <= 0) return;

    busy = true;
    hideAllActionPanels();
    it.qty--;
    const p = battle.player;

    if (it.id === "trasua") {
      const g = healPlayer(35);
      showDialogue(
        g > 0 ? `Uống Trà Sữa Căng Tin CS2! Hồi +${g} điểm (trần hiện tại ${p.hpCap}).` : `Trà sữa rất ngon nhưng điểm đang bị khóa trần ${p.hpCap}!`,
        () => endPlayerTurn()
      );
    } else if (it.id === "caphe") {
      p.stunned = false;
      p.confusedTurns = 0;
      p.cursedTurns = 0;
      const g = healPlayer(20);
      showDialogue(`Uống Cà Phê Đá Làng ĐH! Tỉnh táo tức thì, giải mọi hiệu ứng xấu & hồi +${g} điểm!`, () => endPlayerTurn());
    } else if (it.id === "newshub_pass") {
      p.hpCap = 100;
      p.shieldTurns = 2;
      RetroAudio.sfx.shield();
      triggerFlash("#0ea5e9", 0.45);
      updateHud();
      showDialogue("Dùng THÔNG BÁO SỚM NEWSHUB! Phá trần giới hạn ĐRL về 100/100 và bật KHIÊN bảo vệ!", () => endPlayerTurn(), 1200);
    } else if (it.id === "quychuan") {
      p.atkBuffTurns = 3;
      p.atkDebuffTurns = 0;
      RetroAudio.sfx.confirm();
      updateHud();
      showDialogue("Nắm chắc Sổ Tay Quy Chế HCMUS! Sát thương tăng mạnh 40% trong 3 lượt!", () => endPlayerTurn());
    }
  }

  function endPlayerTurn() {
    const p = battle.player;
    if (p.cursedTurns > 0) {
      p.cursedTurns--;
      RetroAudio.sfx.ghostAttack();
      damagePlayer(8, "-8 NGUYỀN", "#a855f7");
      showDialogue("Lời nguyền Phantom Deadline làm bạn mất thêm 8 điểm!", () => {
        if (!checkBattleOver()) checkMegaEvolutionThenBossTurn();
      });
      return;
    }
    checkMegaEvolutionThenBossTurn();
  }

  function checkMegaEvolutionThenBossTurn() {
    const b = battle.boss;
    if (b.index === 0 && !b.isMega && b.hp <= b.maxHp * 0.55) {
      b.isMega = true;
      b.hp = Math.min(b.maxHp, b.hp + 45);
      battle.player.hpCap = 70;
      if (battle.player.hp > battle.player.hpCap) battle.player.hp = battle.player.hpCap;

      RetroAudio.sfx.megaEvolve();
      RetroAudio.startBgm("mega");
      triggerFlash("#ec4899", 0.85);
      screenShake = 16;
      spawnParticles(388, 128, ["#ec4899", "#f59e0b", "#38bdf8", "#ffffff"], 45, 6);
      updateHud();

      showCinematic("⚡ TIẾN HÓA MEGA ⚡<br/>MEGA DRL-TITAN X<br/><span style='font-size:14px;color:#fff'>Quy chế ĐRL mới thêm MỤC 6 &amp; Khóa trần điểm!</span>", 1850, () => {
        showDialogue(
          "DRL-METAGOLEM tiến hóa MEGA thành MEGA DRL-TITAN X! Quy chế mới thêm MỤC 6 và KHÓA GIỚI HẠN ĐRL của bạn xuống tối đa 70/100!",
          () => executeBossTurn(),
          1550
        );
      });
      return;
    }

    if (b.index === 1 && !b.enraged && b.hp <= b.maxHp * 0.45) {
      b.enraged = true;
      RetroAudio.sfx.ghostAttack();
      triggerFlash("#7e22ce", 0.7);
      screenShake = 12;
      spawnParticles(388, 128, ["#a855f7", "#22d3ee", "#ef4444"], 36, 5.5);
      showCinematic("👻 BÓNG TỐI CẢNH BÁO HỌC VỤ 👻<br/>GPA-PHANTOM REAPER CUỒNG NỘ!", 1450, () => executeBossTurn());
      return;
    }

    executeBossTurn();
  }

  function executeBossTurn() {
    if (!battle || battle.over) return;
    const b = battle.boss;
    const p = battle.player;
    b.turnCount++;

    const tickBuffs = () => {
      if (p.shieldTurns > 0) p.shieldTurns--;
      if (p.atkBuffTurns > 0) p.atkBuffTurns--;
      if (p.atkDebuffTurns > 0) p.atkDebuffTurns--;
      updateHud();
    };

    // ==================== BOSS 1: DRL-METAGOLEM & MEGA DRL-TITAN X ====================
    if (b.index === 0) {
      if (b.chargingIncursion) {
        b.chargingIncursion = false;
        RetroAudio.sfx.incursionBlast();
        triggerFlash("#ec4899", 0.92);
        screenShake = 22;
        spawnParticles(142, 242, ["#ec4899", "#38bdf8", "#f59e0b", "#ffffff"], 55, 7);

        showCinematic("💥 INFORMATION INCURSION 💥<br/>SỤP ĐỔ ĐA NGUỒN THÔNG TIN!", 1600, () => {
          if (p.shieldTurns > 0) {
            damagePlayer(14, "-14 (ĐÃ CHẶN!)", "#38bdf8");
            showDialogue(
              "KHIÊN NEWSHUB RADAR đồng bộ kịp toàn bộ thông báo! Bạn chặn đứng INFORMATION INCURSION và chỉ mất 14 ĐRL!",
              () => { tickBuffs(); if (!checkBattleOver()) { busy = false; showMainMenu(); } },
              1400
            );
          } else {
            const wipeDmg = p.hp;
            damagePlayer(wipeDmg, `-${wipeDmg} XÓA SẠCH ĐRL!`, "#ec4899");
            showDialogue(
              "INFORMATION INCURSION cuốn trôi mọi nguồn tin! Toàn bộ Điểm Rèn Luyện của sinh viên bị TRỪ SẠCH VỀ 0/100!",
              () => { tickBuffs(); checkBattleOver(); },
              1450
            );
          }
        });
        return;
      }

      if (b.isMega && (b.incursionUsedCount === 0 || b.turnCount % 3 === 0)) {
        b.chargingIncursion = true;
        b.incursionUsedCount++;
        RetroAudio.sfx.incursionCharge();
        triggerFlash("#38bdf8", 0.5);
        screenShake = 10;
        updateHud();
        showDialogue(
          "⚠️ MEGA DRL-TITAN X đang tích tụ INFORMATION INCURSION! Lượt tới sẽ TRỪ SẠCH toàn bộ ĐRL — hãy dùng 'Bật NewsHub Radar' ngay!",
          () => { tickBuffs(); busy = false; showMainMenu(); },
          1500
        );
        return;
      }

      const roll = Math.random();
      const shieldMult = p.shieldTurns > 0 ? 0.5 : 1.0;

      if (roll < 0.34) {
        RetroAudio.sfx.confusion();
        const dmg = Math.round(16 * shieldMult);
        damagePlayer(dmg, `-${dmg} ĐRL`, "#f59e0b");
        if (p.shieldTurns === 0) p.confusedTurns = 2;
        updateHud();
        showDialogue(
          `${b.isMega ? b.megaName : b.name} tung CONFUSION! Không hiểu luật quy chế, bạn mất ${dmg} ĐRL${p.shieldTurns === 0 ? " và rơi vào trạng thái LÚ LẪN!" : " (Khiên đã chặn Lú lẫn!)"}`,
          () => { tickBuffs(); if (!checkBattleOver()) { busy = false; showMainMenu(); } }
        );
      } else if (roll < 0.67) {
        RetroAudio.sfx.explosion();
        triggerFlash("#f97316", 0.6);
        const dmg = Math.round(18 * shieldMult);
        damagePlayer(dmg, `-${dmg} CHOÁNG!`, "#f97316");
        if (p.shieldTurns === 0) p.stunned = true;
        updateHud();
        showDialogue(
          `${b.isMega ? b.megaName : b.name} tung EXPLOSION OF NEWS! Thông báo rác nổ tung gây ${dmg} sát thương${p.shieldTurns === 0 ? " và làm bạn CHOÁNG mất lượt!" : " (Khiên đã chặn Choáng!)"}`,
          () => { tickBuffs(); if (!checkBattleOver()) { busy = false; showMainMenu(); } }
        );
      } else {
        RetroAudio.sfx.lateUpdate();
        const dmg = Math.round((b.isMega ? 26 : 22) * shieldMult);
        damagePlayer(dmg, `-${dmg} TRỄ HẠN!`, "#ef4444");
        let extra = "";
        if (b.isMega && p.hpCap > 55 && p.shieldTurns === 0) {
          p.hpCap -= 10;
          if (p.hp > p.hpCap) p.hp = p.hpCap;
          extra = ` Trần ĐRL bị siết thêm xuống ${p.hpCap}/100!`;
          updateHud();
        }
        showDialogue(
          `${b.isMega ? b.megaName : b.name} tung LATE UPDATES! Cập nhật trễ hạn, form đã đóng — trừ thẳng ${dmg} ĐRL!${extra}`,
          () => { tickBuffs(); if (!checkBattleOver()) { busy = false; showMainMenu(); } }
        );
      }
      return;
    }

    // ==================== BOSS 2: GPA-PHANTOM REAPER (GHOST / DARK) ====================
    const shieldMult = p.shieldTurns > 0 ? 0.45 : 1.0;

    if (b.chargingVoid) {
      b.chargingVoid = false;
      RetroAudio.sfx.incursionBlast();
      triggerFlash("#6b21a8", 0.85);
      screenShake = 18;
      spawnParticles(142, 242, ["#6b21a8", "#22d3ee", "#ef4444"], 45, 6);
      const dmg = Math.round(52 * shieldMult);
      showCinematic("💀 VOID ACADEMIC WARNING 💀<br/>ĐIỂM F (0.0) NUỐT CHỬNG BẢNG ĐIỂM!", 1450, () => {
        damagePlayer(dmg, `-${dmg} VOID F!`, "#a855f7");
        showDialogue(
          `GPA-PHANTOM REAPER giáng đòn VOID ACADEMIC WARNING! ${p.shieldTurns > 0 ? `Khiên NewsHub giảm sát thương còn -${dmg}!` : `Bảng điểm chìm trong bóng tối, mất ${dmg} GPA!`}`,
          () => { tickBuffs(); if (!checkBattleOver()) { busy = false; showMainMenu(); } }
        );
      });
      return;
    }

    if (b.enraged && b.turnCount % 3 === 0) {
      b.chargingVoid = true;
      RetroAudio.sfx.ghostAttack();
      triggerFlash("#3b0764", 0.55);
      updateHud();
      showDialogue(
        "⚠️ GPA-PHANTOM REAPER đang triệu hồi VOID ACADEMIC WARNING (F-0.0)! Hãy dựng Khiên NewsHub Radar hoặc dứt điểm ngay!",
        () => { tickBuffs(); busy = false; showMainMenu(); },
        1350
      );
      return;
    }

    const roll2 = Math.random();
    if (roll2 < 0.34) {
      RetroAudio.sfx.ghostAttack();
      const dmg = Math.round(20 * shieldMult);
      damagePlayer(dmg, `-${dmg} BELL CURVE`, "#7e22ce");
      if (p.shieldTurns === 0) p.atkDebuffTurns = 2;
      showDialogue(
        `GPA-PHANTOM REAPER dùng SHADOW BELL CURVE! Kéo phổ điểm cả lớp tụt dốc, mất ${dmg} GPA và giảm sức đánh của bạn!`,
        () => { tickBuffs(); if (!checkBattleOver()) { busy = false; showMainMenu(); } }
      );
    } else if (roll2 < 0.67) {
      RetroAudio.sfx.ghostAttack();
      triggerFlash("#22d3ee", 0.35);
      const dmg = Math.round(18 * shieldMult);
      damagePlayer(dmg, `-${dmg} 23:59!`, "#22d3ee");
      if (p.shieldTurns === 0) p.cursedTurns = 2;
      updateHud();
      showDialogue(
        `GPA-PHANTOM REAPER dùng PHANTOM DEADLINE 23:59! Xuất hiện bài tập bí ẩn lúc nửa đêm, trừ ${dmg} GPA${p.shieldTurns === 0 ? " và gieo LỜI NGUYỀN mất điểm mỗi lượt!" : "!"}`,
        () => { tickBuffs(); if (!checkBattleOver()) { busy = false; showMainMenu(); } }
      );
    } else {
      RetroAudio.sfx.ghostAttack();
      const dmg = Math.round(22 * shieldMult);
      const drain = Math.round(dmg * 0.65);
      damagePlayer(dmg, `-${dmg} HỌC LẠI!`, "#c084fc");
      b.hp = Math.min(b.maxHp, b.hp + drain);
      addFloatText(370, 92, `+${drain} HÚT ĐIỂM`, "#a855f7");
      updateHud();
      showDialogue(
        `GPA-PHANTOM REAPER tung RETAKE CURSE (Lời Nguyền Học Lại)! Hút ${dmg} GPA và hồi lại +${drain} HP cho chính nó!`,
        () => { tickBuffs(); if (!checkBattleOver()) { busy = false; showMainMenu(); } }
      );
    }
  }

  function checkBattleOver() {
    if (battle.boss.hp <= 0) {
      battle.over = true;
      battle.won = true;
      RetroAudio.stopBgm();
      RetroAudio.sfx.victory();
      triggerFlash("#fde047", 0.7);
      spawnParticles(388, 128, ["#fde047", "#38bdf8", "#22c55e", "#ffffff"], 55, 6);

      const msg =
        battle.bossIdx === 0
          ? "🎉 CHIẾN THẮNG! Bạn đã đánh bại MEGA DRL-TITAN X ngay trước Nhà Điều Hành! Bấm TIẾP TỤC — đồng hồ sắp điểm giờ học Toán Rời Rạc rồi!"
          : "🏆 HUYỀN THOẠI HCMUS! Bạn đã đánh bại GPA-PHANTOM REAPER ngay trước Tòa F — Kịp giờ Toán Rời Rạc & giữ vững GPA Xuất sắc!";

      showDialogue(msg, () => { busy = false; showEndMenu(true); }, 900);
      return true;
    }

    if (battle.player.hp <= 0) {
      battle.over = true;
      battle.won = false;
      RetroAudio.stopBgm();
      RetroAudio.sfx.defeat();
      triggerFlash("#dc2626", 0.65);

      const msg =
        battle.bossIdx === 0
          ? "💀 THẤT BẠI! Điểm Rèn Luyện đã về 0 trước sức mạnh của Quái vật ĐRL! Mẹo: Bật 'NewsHub Radar' ngay khi Boss tích tụ INFORMATION INCURSION!"
          : "💀 CẢNH BÁO HỌC VỤ! GPA đã chạm đáy 0.00 trước GPA-PHANTOM REAPER! Hãy phục thù ngay!";

      showDialogue(msg, () => { busy = false; showEndMenu(false); }, 900);
      return true;
    }
    return false;
  }

  // ---------- Smooth Overworld Movement & Quest Triggers ----------
  function updateOverworld() {
    let dx = 0;
    let dy = 0;
    if (keysHeld.has("arrowup") || keysHeld.has("w") || touchDir.active === "up") dy -= 1;
    if (keysHeld.has("arrowdown") || keysHeld.has("s") || touchDir.active === "down") dy += 1;
    if (keysHeld.has("arrowleft") || keysHeld.has("a") || touchDir.active === "left") dx -= 1;
    if (keysHeld.has("arrowright") || keysHeld.has("d") || touchDir.active === "right") dx += 1;

    if (dx !== 0 || dy !== 0) {
      RetroAudio.ensureCtx();
      RetroAudio.startBgm("overworld");
      if (Math.abs(dx) >= Math.abs(dy)) playerOw.dir = dx < 0 ? "left" : "right";
      else playerOw.dir = dy < 0 ? "up" : "down";

      const len = Math.hypot(dx, dy);
      const isSprint = keysHeld.has("shift") || questStage === "rush_to_f";
      const spd = isSprint ? 3.4 : 2.4;
      const vx = (dx / len) * spd;
      const vy = (dy / len) * spd;

      if (!isBlocked(playerOw.x + vx, playerOw.y)) playerOw.x += vx;
      if (!isBlocked(playerOw.x, playerOw.y + vy)) playerOw.y += vy;
      playerOw.moving = true;
      playerOw.walkPhase += isSprint ? 0.34 : 0.24;
    } else {
      playerOw.moving = false;
      playerOw.walkPhase = 0;
    }

    // Smooth camera lerp following player
    const targetCamX = Math.max(0, Math.min(WORLD_W - VIEW_W, playerOw.x + 16 - VIEW_W / 2));
    const targetCamY = Math.max(0, Math.min(WORLD_H - VIEW_H, playerOw.y + 16 - VIEW_H / 2));
    cam.x += (targetCamX - cam.x) * 0.16;
    cam.y += (targetCamY - cam.y) * 0.16;

    // Update SPACE interaction hint pill
    const near = getNearestInteractable();
    const hint = $("interactHint");
    if (near) {
      hint.innerHTML = `Bấm <b>SPACE</b> · ${near.label}`;
      hint.classList.remove("hidden");
    } else {
      hint.classList.add("hidden");
    }

    // Story Trigger 1: Reaching the entrance of Nhà Điều Hành -> Boss 1 leaps out!
    if (questStage === "go_ndh") {
      const ndhDoorX = 15.3 * TILE;
      const ndhDoorY = 5.3 * TILE;
      if (Math.hypot(playerOw.x + 16 - ndhDoorX, playerOw.y + 16 - ndhDoorY) < 42) {
        triggerBossAmbush(0);
      }
    }

    // Story Trigger 2: Running toward Tòa F (late for Toán Rời Rạc!) -> Boss 2 leaps out!
    if (questStage === "rush_to_f") {
      const fApproachX = 23.0 * TILE;
      const fApproachY = 15.5 * TILE;
      if (Math.hypot(playerOw.x + 16 - fApproachX, playerOw.y + 16 - fApproachY) < 62) {
        triggerBossAmbush(1);
      }
    }
  }

  // ---------- Render Campus 2 Overworld ----------
  function drawCampusWorld() {
    ctx.save();
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));

    // 1. Lush Tropical Green Campus Lawn Background
    ctx.fillStyle = "#15803d";
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        if ((r + c) % 2 === 0) {
          ctx.fillStyle = "rgba(34, 197, 94, 0.18)";
          ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
        }
      }
    }

    // 2. Paved Campus Roads & Sidewalks (Matching Aerial Photo 2 layout!)
    const drawRoad = (x, y, w, h) => {
      ctx.fillStyle = "#64748b";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
    };
    // Main Entrance Avenue from Cổng Chính -> Quảng trường -> Nhà Điều Hành
    drawRoad(4 * TILE, 15.5 * TILE, 5.5 * TILE, 5.5 * TILE);
    drawRoad(8.2 * TILE, 5.2 * TILE, 14 * TILE, 11.8 * TILE);
    // East Avenue connecting Nhà Điều Hành -> Căng tin -> Tòa E -> Tòa F
    drawRoad(21 * TILE, 5.2 * TILE, 9 * TILE, 13.5 * TILE);
    drawRoad(15 * TILE, 16.2 * TILE, 14 * TILE, 2.6 * TILE);

    // Zebra Crosswalk at Main Gate (like Aerial Photo 2!)
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(4.4 * TILE + i * 22, 19.6 * TILE, 13, 24);
    }

    // Cổng Chính Trường ĐH KHTN Cơ sở 2 Archway (South-West)
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(3.6 * TILE, 20.5 * TILE, 5.8 * TILE, 26);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(3.8 * TILE, 20.6 * TILE, 5.4 * TILE, 20);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 9px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CỔNG CHÍNH ĐH KHTN · CƠ SỞ 2", 6.5 * TILE, 21.0 * TILE + 5);
    ctx.textAlign = "left";

    // Notice Board at (9.5, 16.5)
    ctx.fillStyle = "#111827";
    ctx.fillRect(9.2 * TILE, 16.0 * TILE, 28, 26);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(9.2 * TILE + 3, 16.0 * TILE + 3, 22, 16);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(9.2 * TILE + 5, 16.0 * TILE + 6, 16, 4);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(9.2 * TILE + 5, 16.0 * TILE + 12, 12, 4);

    // 3. Iconic Oval Fountain Park in Center of Campus!
    PixelSprites.drawOvalFountainPark(ctx, FOUNTAIN.cx, FOUNTAIN.cy, FOUNTAIN.rx, FOUNTAIN.ry, frame);

    // 4. Glowing Quest Path Chevrons (Guiding to Nhà Điều Hành or Urgent Sprint to Tòa F!)
    const drawChevron = (x, y, txt, col) => {
      const a = 0.45 + 0.45 * Math.sin(frame * 0.16);
      ctx.fillStyle = col;
      ctx.globalAlpha = a;
      ctx.font = "bold 14px 'Be Vietnam Pro', sans-serif";
      ctx.fillText(txt, x, y);
      ctx.globalAlpha = 1;
    };
    if (questStage === "go_ndh") {
      drawChevron(15.2 * TILE - 8, 6.2 * TILE, "▲ NĐH", "#fde047");
    } else if (questStage === "rush_to_f") {
      drawChevron(17 * TILE, 7.6 * TILE, "▶▶", "#fde047");
      drawChevron(21.5 * TILE, 9.5 * TILE, "▼▼", "#fde047");
      drawChevron(22.2 * TILE, 14.2 * TILE, "▼▼ TÒA F", "#ef4444");
      drawChevron(24.5 * TILE, 17.5 * TILE, "⚡ TOÁN RỜI RẠC", "#fde047");
    }

    // 5. Draw Campus Buildings
    for (const b of BUILDINGS) {
      const bx = b.tx * TILE;
      const by = b.ty * TILE;
      const bw = b.tw * TILE;
      const bh = b.th * TILE;
      if (b.id === "ndh") {
        PixelSprites.drawNhaDieuHanh(ctx, bx, by, bw, bh, frame);
      } else {
        PixelSprites.drawCampusBlock(
          ctx, bx, by, bw, bh, b.name, b.roof, b.wall,
          b.id === "toaf" && questStage === "rush_to_f",
          frame
        );
      }
    }

    // 6. Perimeter Tropical Campus Trees (Dense canopy like Aerial Photo 2!)
    for (let c = 0; c < MAP_COLS; c++) {
      if (c < 10 || c > 20) PixelSprites.drawTreeCanopy(ctx, c * TILE, 0, TILE, c % 2);
      if (c < 3 || c > 9) PixelSprites.drawTreeCanopy(ctx, c * TILE, (MAP_ROWS - 1) * TILE, TILE, c % 2);
    }
    for (let r = 1; r < MAP_ROWS - 1; r++) {
      PixelSprites.drawTreeCanopy(ctx, 0, r * TILE, TILE, r % 2);
      PixelSprites.drawTreeCanopy(ctx, (MAP_COLS - 1) * TILE, r * TILE, TILE, r % 2);
    }
    // Decorative campus avenue trees
    [[9, 4], [20, 4], [10, 15], [16, 15], [29, 9], [29, 10]].forEach(([tc, tr], i) => {
      PixelSprites.drawTreeCanopy(ctx, tc * TILE, tr * TILE, TILE, i % 2);
    });

    // 7. Y-Sorted Characters (NPCs + Player) for true 2.5D RPG depth!
    const entities = [
      ...NPCS.map((n) => ({ y: n.y, draw: () => PixelSprites.drawOverworldCharacter(ctx, n.x, n.y, TILE, n.role, n.dir, 0) })),
      { y: playerOw.y, draw: () => PixelSprites.drawOverworldCharacter(ctx, playerOw.x, playerOw.y, TILE, "player", playerOw.dir, playerOw.walkPhase) },
    ];
    entities.sort((a, b) => a.y - b.y);
    entities.forEach((e) => e.draw());

    // 8. Boss Ambush Leap Animation right on the Overworld!
    if (mode === "ambush" && ambush) {
      // Darken sky slightly for Ghost Boss 2 ambush!
      if (ambush.bossIdx === 1) {
        ctx.fillStyle = "rgba(30, 10, 60, 0.45)";
        ctx.fillRect(cam.x, cam.y, VIEW_W, VIEW_H);
      }
      // Red "!" Exclamation above student
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(playerOw.x + 8, playerOw.y - 34, 16, 18);
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 2;
      ctx.strokeRect(playerOw.x + 8, playerOw.y - 34, 16, 18);
      ctx.fillStyle = "#dc2626";
      ctx.font = "bold 14px 'Be Vietnam Pro', sans-serif";
      ctx.fillText("!", playerOw.x + 13, playerOw.y - 20);

      // Leaping Boss Sprite
      const jumpArc = Math.sin(Math.min(1, ambush.t) * Math.PI) * 58;
      if (ambush.bossIdx === 0) {
        PixelSprites.drawSteelBoss(ctx, ambush.x - 42, ambush.y - 54 - jumpArc, 2.3, frame, {});
      } else {
        PixelSprites.drawGhostBoss(ctx, ambush.x - 42, ambush.y - 54 - jumpArc, 2.3, frame, { enraged: true });
      }
    }

    ctx.restore();
  }

  // ---------- Render Mini-Map & Full Interactive Campus 2 Map ----------
  function renderCampusMapTo(targetCtx, w, h, detailed = false) {
    const sx = w / WORLD_W;
    const sy = h / WORLD_H;

    targetCtx.fillStyle = "#14532d";
    targetCtx.fillRect(0, 0, w, h);

    // Roads
    targetCtx.fillStyle = "#94a3b8";
    targetCtx.fillRect(4 * TILE * sx, 15.5 * TILE * sy, 5.5 * TILE * sx, 5.5 * TILE * sy);
    targetCtx.fillRect(8.2 * TILE * sx, 5.2 * TILE * sy, 14 * TILE * sx, 11.8 * TILE * sy);
    targetCtx.fillRect(21 * TILE * sx, 5.2 * TILE * sy, 9 * TILE * sx, 13.5 * TILE * sy);

    // Fountain
    targetCtx.fillStyle = "#38bdf8";
    targetCtx.beginPath();
    targetCtx.ellipse(FOUNTAIN.cx * sx, FOUNTAIN.cy * sy, FOUNTAIN.rx * sx, FOUNTAIN.ry * sy, 0, 0, Math.PI * 2);
    targetCtx.fill();

    // Buildings
    for (const b of BUILDINGS) {
      targetCtx.fillStyle = b.id === "ndh" ? "#ef4444" : b.id === "toaf" ? "#a855f7" : "#f1f5f9";
      targetCtx.fillRect(b.tx * TILE * sx, b.ty * TILE * sy, b.tw * TILE * sx, b.th * TILE * sy);
      if (detailed) {
        targetCtx.fillStyle = "#0f172a";
        targetCtx.font = "bold 9px 'Be Vietnam Pro', sans-serif";
        targetCtx.fillText(b.name.split("·")[0].trim(), b.tx * TILE * sx + 3, (b.ty + b.th) * TILE * sy - 4);
      }
    }

    if (detailed) {
      targetCtx.fillStyle = "#fde047";
      targetCtx.font = "bold 9px 'Be Vietnam Pro', sans-serif";
      targetCtx.fillText("Cổng Chính", 3.5 * TILE * sx, 20.5 * TILE * sy);
      targetCtx.fillStyle = "#e0f2fe";
      targetCtx.fillText("Hồ Đài Phun Nước", (FOUNTAIN.cx - 46) * sx, (FOUNTAIN.cy + 4) * sy);
    }

    // Quest Goal Pulse Marker
    if (questStage !== "done") {
      const gx = (questStage === "go_ndh" ? 15.3 : 24.5) * TILE * sx;
      const gy = (questStage === "go_ndh" ? 5.2 : 16.5) * TILE * sy;
      targetCtx.fillStyle = frame % 20 < 10 ? "#fde047" : "#ef4444";
      targetCtx.beginPath();
      targetCtx.arc(gx, gy, detailed ? 6 : 3.5, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Player Live Position Dot
    const px = (playerOw.x + 16) * sx;
    const py = (playerOw.y + 16) * sy;
    targetCtx.fillStyle = "#38bdf8";
    targetCtx.beginPath();
    targetCtx.arc(px, py, detailed ? 5.5 : 3.2, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.strokeStyle = "#ffffff";
    targetCtx.lineWidth = 1.5;
    targetCtx.stroke();
  }

  // ---------- Render Battle Arena ----------
  function drawBattleArena() {
    const isBoss2 = battle && battle.bossIdx === 1;
    const isMega = battle && battle.boss.isMega;

    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    if (isBoss2) {
      grad.addColorStop(0, "#120624");
      grad.addColorStop(0.55, "#2e1065");
      grad.addColorStop(1, "#0f172a");
    } else if (isMega) {
      grad.addColorStop(0, "#1e1b4b");
      grad.addColorStop(0.55, "#4c1d45");
      grad.addColorStop(1, "#1e293b");
    } else {
      grad.addColorStop(0, "#38bdf8");
      grad.addColorStop(0.55, "#e0f2fe");
      grad.addColorStop(1, "#bae6fd");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Background HCMUS Campus Silhouette or Mega/Ghost Particles
    if (isBoss2 || isMega) {
      ctx.fillStyle = isBoss2 ? "rgba(192,132,252,0.35)" : "rgba(253,224,71,0.35)";
      for (let i = 0; i < 20; i++) {
        const sx = (i * 79 + frame * (isMega ? 1.2 : 0.45)) % VIEW_W;
        const sy = (i * 43) % 190;
        ctx.fillRect(Math.floor(sx), sy, 3, 3);
      }
    } else {
      ctx.fillStyle = "rgba(2, 132, 199, 0.16)";
      ctx.fillRect(24, 146, 86, 62);
      ctx.fillRect(126, 118, 120, 90);
      ctx.fillRect(270, 140, 92, 68);
      ctx.fillRect(400, 130, 115, 78);
    }

    const drawPlatform = (cx, cy, rx, ry, topCol, rimCol) => {
      ctx.fillStyle = rimCol;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx - 4, ry - 2, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isBoss2) {
      drawPlatform(390, 188, 106, 28, "#3b0764", "#1e1b4b");
      drawPlatform(144, 318, 128, 32, "#312e81", "#1e1b4b");
    } else if (isMega) {
      drawPlatform(390, 188, 106, 28, "#475569", "#be185d");
      drawPlatform(144, 318, 128, 32, "#334155", "#f59e0b");
    } else {
      drawPlatform(390, 188, 106, 28, "#86efac", "#16a34a");
      drawPlatform(144, 318, 128, 32, "#4ade80", "#15803d");
    }

    if (battle && battle.boss.hp > 0) {
      const bShakeX = battle.bossShakeTimer > 0 ? (Math.random() - 0.5) * 8 : 0;
      const bOpts = {
        isMega: battle.boss.isMega,
        enraged: battle.boss.enraged,
        chargingIncursion: battle.boss.chargingIncursion,
        blink: battle.bossBlinkTimer > 0,
        shakeX: bShakeX,
      };
      if (battle.bossIdx === 0) {
        PixelSprites.drawSteelBoss(ctx, 306, 52, 4.1, frame, bOpts);
      } else {
        PixelSprites.drawGhostBoss(ctx, 312, 54, 4.1, frame, bOpts);
      }
    }

    if (battle && battle.player.hp > 0) {
      const pShakeX = battle.player.shakeTimer > 0 ? (Math.random() - 0.5) * 8 : 0;
      PixelSprites.drawStudentBack(ctx, 72, 186, 4.1, frame, {
        blink: battle.player.blinkTimer > 0,
        shakeX: pShakeX,
        shieldActive: battle.player.shieldTurns > 0,
        confused: battle.player.confusedTurns > 0,
        stunned: battle.player.stunned,
        cursed: battle.player.cursedTurns > 0,
      });
    }

    particles.forEach((pt) => {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    });

    floatingTexts.forEach((ft) => {
      ctx.font = "800 15px 'Be Vietnam Pro', sans-serif";
      ctx.fillStyle = "#090d16";
      ctx.fillText(ft.text, Math.round(ft.x) + 2, Math.round(ft.y) + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    });
  }

  // ---------- Main 60 FPS Loop ----------
  function loop() {
    frame++;

    if (mode === "overworld") {
      updateOverworld();
    } else if (mode === "ambush" && ambush) {
      ambush.t += 0.032;
      const p = Math.min(1, ambush.t);
      ambush.x = ambush.startX + (ambush.targetX - ambush.startX) * p;
      ambush.y = ambush.startY + (ambush.targetY - ambush.startY) * p;
      if (p >= 1 && !ambush.landed) {
        ambush.landed = true;
        screenShake = 14;
        RetroAudio.sfx.explosion();
      }
      if (ambush.t >= 1.55) {
        const idx = ambush.bossIdx;
        ambush = null;
        startEncounterTransition(idx);
      }
    }

    if (battle) {
      if (battle.bossBlinkTimer > 0) battle.bossBlinkTimer--;
      if (battle.bossShakeTimer > 0) battle.bossShakeTimer--;
      if (battle.player.blinkTimer > 0) battle.player.blinkTimer--;
      if (battle.player.shakeTimer > 0) battle.player.shakeTimer--;
    }

    particles = particles.filter((pt) => {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.14;
      pt.life--;
      return pt.life > 0;
    });

    floatingTexts = floatingTexts.filter((ft) => {
      ft.y -= 0.7;
      ft.life--;
      return ft.life > 0;
    });

    ctx.save();
    if (screenShake > 0) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
      screenShake = Math.max(0, screenShake - 1);
    }

    if (mode === "overworld" || mode === "ambush") {
      drawCampusWorld();
      renderCampusMapTo(miniCtx, miniCanvas.width, miniCanvas.height, false);
      if (!$("campusMapModal").classList.contains("hidden")) {
        renderCampusMapTo(fullMapCtx, fullMapCanvas.width, fullMapCanvas.height, true);
      }
    } else if (mode === "transition") {
      drawCampusWorld();
      transitionProgress += 0.045;
      const stripes = 8;
      const sh = VIEW_H / stripes;
      ctx.fillStyle = transitionProgress < 0.25 && Math.floor(frame / 3) % 2 === 0 ? "#ffffff" : "#090d16";
      for (let i = 0; i < stripes; i++) {
        const w = Math.min(VIEW_W, Math.max(0, (transitionProgress - 0.18) * 700));
        const x = i % 2 === 0 ? 0 : VIEW_W - w;
        ctx.fillRect(x, i * sh, w, sh + 1);
      }
      if (transitionProgress >= 1.0) initBattle(pendingBossIndex);
    } else {
      drawBattleArena();
    }

    if (flashAlpha > 0 && flashColor) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
      flashAlpha = Math.max(0, flashAlpha - 0.045);
    }
    ctx.restore();

    requestAnimationFrame(loop);
  }

  // ---------- Map Modal Toggle ----------
  function toggleMapModal() {
    if (mode === "battle") return;
    RetroAudio.sfx.blip();
    const m = $("campusMapModal");
    m.classList.toggle("hidden");
    if (!m.classList.contains("hidden")) {
      renderCampusMapTo(fullMapCtx, fullMapCanvas.width, fullMapCanvas.height, true);
    }
  }

  // ---------- Event Bindings ----------
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (k === "m") {
      const muted = RetroAudio.toggleMute();
      $("btnAudioToggle").textContent = muted ? "🔇 TẮT" : "🔊 8-BIT";
      $("btnAudioToggle").classList.toggle("audio-on", !muted);
      return;
    }
    if (k === "b") {
      toggleMapModal();
      return;
    }
    if (k === " " || k === "enter") {
      if (mode === "overworld") triggerSpaceInspect();
      return;
    }
    keysHeld.add(k);
  });

  window.addEventListener("keyup", (e) => {
    keysHeld.delete(e.key.toLowerCase());
  });

  document.querySelectorAll(".dpad-btn[data-dir]").forEach((btn) => {
    const dir = btn.dataset.dir;
    const start = (e) => { e.preventDefault(); touchDir.active = dir; };
    const stop = () => { if (touchDir.active === dir) touchDir.active = null; };
    btn.addEventListener("pointerdown", start);
    btn.addEventListener("pointerup", stop);
    btn.addEventListener("pointerleave", stop);
    btn.addEventListener("pointercancel", stop);
  });

  $("btnOwInteract").addEventListener("click", triggerSpaceInspect);
  $("btnSideInspect").addEventListener("click", triggerSpaceInspect);
  $("btnToggleMap").addEventListener("click", toggleMapModal);
  $("btnOpenMapQuick").addEventListener("click", toggleMapModal);
  $("btnSideMap").addEventListener("click", toggleMapModal);
  $("minimapCard").addEventListener("click", toggleMapModal);
  $("btnCloseMapModal").addEventListener("click", toggleMapModal);

  $("btnModeOverworld").addEventListener("click", () => { RetroAudio.sfx.blip(); returnToOverworld(null); });
  $("btnModeBoss1").addEventListener("click", () => { RetroAudio.sfx.confirm(); startEncounterTransition(0); });
  $("btnModeBoss2").addEventListener("click", () => { RetroAudio.sfx.confirm(); startEncounterTransition(1); });
  $("btnAudioToggle").addEventListener("click", () => {
    RetroAudio.ensureCtx();
    const muted = RetroAudio.toggleMute();
    $("btnAudioToggle").textContent = muted ? "🔇 TẮT" : "🔊 8-BIT";
    $("btnAudioToggle").classList.toggle("audio-on", !muted);
  });

  $("mainMenuPanel").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cmd]");
    if (!btn || busy) return;
    RetroAudio.sfx.blip();
    const cmd = btn.dataset.cmd;
    if (cmd === "fight") showMovesMenu();
    else if (cmd === "bag") showBagMenu();
    else if (cmd === "info") {
      busy = true;
      hideAllActionPanels();
      showDialogue(battle.boss.infoText, () => { busy = false; showMainMenu(); }, 1800);
    } else if (cmd === "run") {
      returnToOverworld(null);
    }
  });

  $("movesPanel").addEventListener("click", (e) => {
    if (e.target.closest("[data-back]")) { RetroAudio.sfx.blip(); showMainMenu(); return; }
    const btn = e.target.closest("[data-move-idx]");
    if (btn) executePlayerMove(Number(btn.dataset.moveIdx));
  });

  $("bagPanel").addEventListener("click", (e) => {
    if (e.target.closest("[data-back]")) { RetroAudio.sfx.blip(); showMainMenu(); return; }
    const btn = e.target.closest("[data-item-idx]");
    if (btn) useBagItem(Number(btn.dataset.itemIdx));
  });

  $("btnNextOrRetry").addEventListener("click", () => {
    RetroAudio.sfx.confirm();
    if (battle && battle.won) {
      returnToOverworld(battle.bossIdx);
    } else {
      initBattle(battle ? battle.bossIdx : 0);
    }
  });

  $("btnBackOverworld").addEventListener("click", () => {
    RetroAudio.sfx.blip();
    returnToOverworld(null);
  });

  // Boot smoothly right inside Cổng Chính ĐH KHTN Cơ sở 2!
  updateQuestUI();
  cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, playerOw.x + 16 - VIEW_W / 2));
  cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, playerOw.y + 16 - VIEW_H / 2));
  loop();
})();
