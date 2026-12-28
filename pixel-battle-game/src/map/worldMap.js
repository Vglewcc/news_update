/* ==========================================================================
   HCMUS RPG — Official HCMUS Cơ Sở 2 (Linh Trung) Open-World Overworld Map
   Directly modeled on the attached Campus 2 schematic:
   - Tòa A..G, Công viên & Đài phun nước (giữa E–F), Nhà Xe, Nhà Điều Hành,
     Nhà Thể Dục (Gym mái vòm), Vòng xoay Nhà Văn Hóa Sinh Viên, Trường PTNK,
     Cổng hướng ĐH KHXH&NV / Bách Khoa & ĐH Quốc Tế.
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.WorldMap = (() => {
  const TILE = 32;
  const COLS = 64;
  const ROWS = 54;
  const WIDTH = COLS * TILE;
  const HEIGHT = ROWS * TILE;

  // Tile types: 0=grass, 1=paver, 2=asphalt, 3=tallGrass_park, 4=tallGrass_parking, 5=tallGrass_academic
  const grid = Array.from({ length: ROWS }, () => new Uint8Array(COLS));

  function fillRect(c1, r1, c2, r2, val) {
    for (let r = Math.max(0, r1); r <= Math.min(ROWS - 1, r2); r++) {
      for (let c = Math.max(0, c1); c <= Math.min(COLS - 1, c2); c++) {
        grid[r][c] = val;
      }
    }
  }

  // 1. Paved Campus Roads (Asphalt = 2) matching Đ. Số 6, Đ. Số 2, Đ. Số 1, Đ. Số 4,
  //    Đ. Quảng Trường Sáng Tạo, Đ. Lưu Hữu Phước & Đ. William Shakespeare
  fillRect(3, 8, 53, 9, 2);     // Đ. Số 2 (North of Tòa A-G, South of Nhà Thể Dục)
  fillRect(4, 21, 53, 22, 2);   // Đ. Số 1 (Between A-G and Nhà Điều Hành)
  fillRect(52, 8, 53, 49, 2);   // Đ. Số 4 & Đông Đ. Quảng Trường Sáng Tạo
  fillRect(10, 48, 53, 49, 2);  // Đ. Lưu Hữu Phước (South connector)
  fillRect(11, 29, 12, 49, 2);  // Tây Đ. Quảng Trường Sáng Tạo
  fillRect(11, 29, 28, 30, 2);  // Nhánh nối lên sân Nhà Điều Hành
  fillRect(52, 36, 62, 37, 2);  // Đ. William Shakespeare (hướng Trường PTNK & ĐH Quốc Tế)
  fillRect(3, 46, 12, 47, 2);   // Lối kết nối Tây Nam (ĐH KHXH&NV / ĐH Bách Khoa)

  // Grand Southern Roundabout surrounding Nhà Văn Hóa Sinh Viên!
  fillRect(18, 35, 36, 36, 2);  // Roundabout North arc
  fillRect(18, 46, 36, 47, 2);  // Roundabout South arc
  fillRect(18, 35, 19, 47, 2);  // Roundabout West arc
  fillRect(35, 35, 36, 47, 2);  // Roundabout East arc
  fillRect(26, 30, 28, 36, 2);  // North roundabout spoke to Nhà Điều Hành
  fillRect(26, 46, 28, 49, 2);  // South roundabout spoke to Đ. Lưu Hữu Phước

  // 2. Clean Stone Paver Courtyards & Inter-building Walkways (Paver = 1)
  fillRect(24, 6, 39, 7, 1);    // Sân trước Nhà Thể Dục (Gym plaza)
  fillRect(4, 10, 51, 20, 1);   // Nền hành lang dãy Giảng đường A–G
  // Re-carve lush green park lawn right between Tòa E & Tòa F!
  fillRect(32, 11, 40, 19, 0);
  // Park cross walkways converging on Fountain Plaza
  fillRect(35, 11, 37, 19, 1);
  fillRect(32, 14, 40, 16, 1);

  // Sân trước & xung quanh Nhà Điều Hành (wide welcoming plaza)
  fillRect(29, 24, 44, 34, 1);
  // Nền quảng trường Trung tâm Nhà Văn Hóa Sinh Viên (inside roundabout)
  fillRect(21, 38, 33, 45, 1);
  // Nền khu Nhà Xe & ATM
  fillRect(6, 20, 26, 24, 1);
  // Sân trước Trường PTNK & Cổng Đông/Tây
  fillRect(54, 29, 60, 34, 1);

  // 3. Tall Wild Grass Ecological Zones (Swaying + Rustle + Encounters!)
  // Park E-F corners -> Hệ Cỏ / Nước (3)
  fillRect(32, 11, 34, 13, 3);
  fillRect(38, 11, 40, 13, 3);
  fillRect(32, 17, 34, 19, 3);
  fillRect(38, 17, 40, 19, 3);
  // Ven khu Nhà Xe -> Hệ Điện / Thép / Thường nhỏ (4)
  fillRect(6, 25, 14, 27, 4);
  fillRect(16, 25, 22, 26, 4);
  // Bãi cỏ nhỏ gần Giảng đường A-D & vườn Nam -> Hệ Tâm linh / Thường (5)
  fillRect(43, 25, 49, 28, 5);
  fillRect(40, 40, 48, 44, 5);

  // ---------- Buildings (Exact Schematic Positions + Interactive Doors!) ----------
  const BUILDINGS = [
    {
      id: "gym", kind: "gym",
      x: 26 * TILE, y: 1.5 * TILE, w: 11 * TILE, h: 5.5 * TILE,
      label: "NHÀ THỂ DỤC",
      door: { x: 31.5 * TILE, y: 7 * TILE, targetInterior: "gym" },
      info: "🏆 NHÀ THỂ DỤC (ĐẤU TRƯỜNG GYM) — Công trình mái vòm oval biểu tượng ở phía Bắc ĐH KHTN CS2. Nơi diễn ra các trận tranh Huy hiệu Campus với Thủ lĩnh Gym!",
    },
    {
      id: "toa_a", kind: "academic", style: "gold",
      x: 4 * TILE, y: 11 * TILE, w: 4 * TILE, h: 6 * TILE,
      label: "TÒA A", subtitle: "Nhà Ăn · Lớp Học",
      door: { x: 6 * TILE, y: 17 * TILE, targetInterior: "toa_a" },
      info: "🍽️ TÒA A — Khu giảng đường phía Tây kèm khu Nhà ăn sinh viên cực tiện lợi. Bước vào cửa để khám phá lớp học & nhiệm vụ phụ!",
    },
    {
      id: "toa_b", kind: "academic", style: "gold",
      x: 10 * TILE, y: 12 * TILE, w: 3.5 * TILE, h: 4.5 * TILE,
      label: "TÒA B", subtitle: "Quầy Giáo Trình",
      info: "📘 TÒA B — Nơi đặt Quầy Giáo trình và Khu vực Tự học yên tĩnh cho sinh viên KHTN.",
    },
    {
      id: "toa_c", kind: "academic", style: "gold",
      x: 15 * TILE, y: 11 * TILE, w: 4 * TILE, h: 6 * TILE,
      label: "TÒA C", subtitle: "Thư Viện · ATM",
      info: "📖 TÒA C — Khu phòng học, Thư viện chi nhánh Cơ sở 2 và trụ ATM ngay phía trước cổng tòa.",
    },
    {
      id: "toa_d", kind: "academic", style: "gold",
      x: 21 * TILE, y: 11 * TILE, w: 4 * TILE, h: 6 * TILE,
      label: "TÒA D", subtitle: "Khu Tự Học",
      info: "💻 TÒA D — Dãy phòng học lý thuyết và khu vực tự học nhóm trước giờ kiểm tra.",
    },
    {
      id: "toa_e", kind: "academic", style: "gold",
      x: 27 * TILE, y: 11 * TILE, w: 4 * TILE, h: 8 * TILE,
      label: "TÒA E", subtitle: "Giảng Đường Lớn",
      door: { x: 29 * TILE, y: 19 * TILE, targetInterior: "toa_e" },
      info: "🏫 TÒA E — Dãy giảng đường bậc thang lớn nằm sát Công viên Đài phun nước. Bạn có thể bước vào cửa để tham quan giảng đường bậc gỗ đặc trưng HCMUS!",
    },
    {
      id: "toa_f", kind: "academic", style: "gold",
      x: 41 * TILE, y: 11 * TILE, w: 4 * TILE, h: 8 * TILE,
      label: "TÒA F", subtitle: "Toán Rời Rạc · FIT",
      door: { x: 43 * TILE, y: 19 * TILE, targetInterior: "toa_e" },
      info: "📐 TÒA F — Dãy giảng đường lớn phía Đông Công viên, nơi học môn Toán Rời Rạc (MTH00045) và các học phần cơ sở Khoa CNTT.",
    },
    {
      id: "toa_g", kind: "academic", style: "silver",
      x: 47 * TILE, y: 11 * TILE, w: 4 * TILE, h: 8 * TILE,
      label: "TÒA G", subtitle: "Khu Học Tập Mới",
      info: "🏢 TÒA G — Tòa nhà hiện đại nằm bên cạnh Đ. Số 4 ở phía Đông dãy giảng đường.",
    },
    {
      id: "nha_xe", kind: "parking",
      x: 7 * TILE, y: 20.4 * TILE, w: 15.5 * TILE, h: 3.1 * TILE,
      label: "NHÀ XE",
      info: "🛵 NHÀ XE SINH VIÊN — Khu giữ xe mái che chạy dài dưới dãy Tòa A–D có chốt bảo vệ & barie. Bãi cỏ ven nhà xe thường xuất hiện quái vật hệ Điện, Thép & Thường!",
    },
    {
      id: "ndh", kind: "ndh",
      x: 32 * TILE, y: 24.8 * TILE, w: 9 * TILE, h: 6.2 * TILE,
      label: "NHÀ ĐIỀU HÀNH",
      door: { x: 36.5 * TILE, y: 31 * TILE, targetInterior: "lab_ndh" },
      info: "🏛️ NHÀ ĐIỀU HÀNH (TRỤ SỞ & PHÒNG LAB GIÁO SƯ) — Tòa nhà xanh–trắng nổi bật gồm Phòng Đào tạo, Phòng CTSV, Văn phòng Đoàn–Hội, Phòng Khảo thí & ĐBCL và Phòng Thí nghiệm của Giáo Sư!",
    },
    {
      id: "nvh", kind: "nvh",
      x: 24 * TILE, y: 37.5 * TILE, w: 6.5 * TILE, h: 7 * TILE,
      label: "NHÀ VĂN HÓA SV",
      door: { x: 27.25 * TILE, y: 44.5 * TILE, targetInterior: "nvh_center" },
      info: "✚ NHÀ VĂN HÓA SINH VIÊN — Tòa nhà xanh nhiều tầng nằm giữa vòng xoay phía Nam. Bên trong là Trung tâm Hồi phục HP/PP miễn phí, Căn-tin bán vật phẩm và Thư viện tra cứu khắc hệ!",
    },
    {
      id: "ptnk", kind: "academic", style: "silver",
      x: 55 * TILE, y: 21 * TILE, w: 5.5 * TILE, h: 9.5 * TILE,
      label: "TRƯỜNG PTNK", subtitle: "Phổ Thông Năng Khiếu",
      info: "🏫 TRƯỜNG PHỔ THÔNG NĂNG KHIẾU (Cơ sở Thủ Đức) — Nằm phía Đông Đ. Số 4, kế cận ĐH Khoa học Tự nhiên trên tuyến Đ. William Shakespeare.",
    },
  ];

  // Fountain Plaza (Between Tòa E and Tòa F!)
  const FOUNTAIN = {
    cx: 36.5 * TILE,
    cy: 15.5 * TILE,
    r: 36,
    info: "⛲ QUẢNG TRƯỜNG ĐÀI PHUN NƯỚC (GIỮA TÒA E & F) — Trái tim xanh mát của ĐH KHTN CS2. Bãi cỏ cao 4 góc công viên là nơi sinh sống của nhiều loài quái vật hệ Cỏ và Nước!",
  };

  // Iconic HCMUS Terracotta Stone Gate + Inox Gate + Security Booth right beside/in front of Nhà Điều Hành!
  const MAIN_GATE = {
    x: 28.2 * TILE,
    y: 32.4 * TILE,
    info: "🏛️ CỔNG CHÍNH TRƯỜNG ĐH KHOA HỌC TỰ NHIÊN — ĐHQG-HCM (CƠ SỞ LINH TRUNG) · Số 35 Đ. Vào Đại Học Quốc Gia (Đường Số 5A). Ngay cạnh Nhà Điều Hành với bức tường đá đỏ chữ nổi, cổng xếp inox và chốt bảo vệ đặc trưng!",
  };

  // Named Zones for Auto Sliding Zone Banner!
  const ZONES = [
    { id: "gym_plaza", name: "Quảng trường Nhà Thể Dục (Gym)", sub: "Đ. Số 2 · Đấu trường tranh Huy hiệu", x1: 20, y1: 0, x2: 46, y2: 9, tint: "outdoorWarm" },
    { id: "park_ef", name: "Công viên Đài Phun Nước (E – F)", sub: "Cỏ cao · Hệ Cỏ & Nước", x1: 31, y1: 10, x2: 41, y2: 20, tint: "parkFresh" },
    { id: "academic_ad", name: "Dãy Giảng Đường A – B – C – D", sub: "Nhà ăn · Thư viện · Khu tự học", x1: 2, y1: 10, x2: 27, y2: 19, tint: "outdoorWarm" },
    { id: "academic_fg", name: "Khu Giảng Đường F – G", sub: "Toán Rời Rạc · Khoa CNTT", x1: 41, y1: 10, x2: 52, y2: 20, tint: "outdoorWarm" },
    { id: "parking", name: "Khu Nhà Xe Sinh Viên", sub: "Chốt bảo vệ · Cỏ cao Hệ Điện / Thép", x1: 4, y1: 20, x2: 27, y2: 28, tint: "parkingCool" },
    { id: "ndh_plaza", name: "Quảng Trường Nhà Điều Hành", sub: "Trụ sở Chính · Phòng Lab Giáo Sư", x1: 28, y1: 23, x2: 47, y2: 34, tint: "outdoorWarm" },
    { id: "nvh_circle", name: "Vòng Xoay Nhà Văn Hóa Sinh Viên", sub: "Trung tâm Hồi phục · Căn-tin · Thư viện", x1: 15, y1: 34, x2: 39, y2: 50, tint: "parkFresh" },
    { id: "east_gate", name: "Cổng Đông · Trường PTNK & ĐH Quốc Tế", sub: "Đ. Số 4 · Đ. William Shakespeare", x1: 52, y1: 20, x2: 63, y2: 52, tint: "outdoorWarm" },
    { id: "sw_gate", name: "Cổng Tây Nam · ĐH KHXH&NV & Bách Khoa", sub: "Đ. Quảng Trường Sáng Tạo · Đ. Lưu Hữu Phước", x1: 0, y1: 36, x2: 15, y2: 52, tint: "outdoorWarm" },
  ];

  // Y-Sorted Decorative Props (Trees, Benches, Lamps, Notice Boards, Street Signs)
  const PROPS = [];
  // Perimeter tree line (keeps campus lush and naturally framed)
  for (let c = 1; c < COLS - 1; c += 2) {
    if (c < 23 || c > 39) PROPS.push({ type: "tree", x: c * TILE, y: 0.5 * TILE, variant: c % 3, solid: true });
    if (c < 4 || c > 58) PROPS.push({ type: "tree", x: c * TILE, y: 51.5 * TILE, variant: c % 3, solid: true });
  }
  for (let r = 2; r < ROWS - 2; r += 2) {
    if (r < 44 || r > 49) PROPS.push({ type: "tree", x: 1 * TILE, y: r * TILE, variant: r % 3, solid: true });
    if (r < 34 || r > 40) PROPS.push({ type: "tree", x: 61.5 * TILE, y: r * TILE, variant: r % 3, solid: true });
  }
  // Trees flanking Nhà Điều Hành & Park E-F (just like the schematic!)
  [
    [29.5, 24.2], [30.8, 24.2], [42.2, 24.2], [43.8, 24.2],
    [45.5, 24.2], [47.2, 24.2], [49.0, 24.2],
    [32.5, 14.2], [39.5, 14.2], [32.5, 16.5], [39.5, 16.5],
    [20.5, 37.5], [33.5, 37.5], [20.5, 44.5], [33.5, 44.5],
    [13.8, 17.5], [25.5, 17.5],
  ].forEach(([tc, tr], i) => PROPS.push({ type: "tree", x: tc * TILE, y: tr * TILE, variant: i % 3, solid: true }));

  // Benches, Streetlamps & Notice Boards
  [
    [33.2, 15.2], [38.2, 15.2], [30.2, 32.2], [41.5, 32.2], [22.2, 41.0], [31.5, 41.0], [10.8, 17.6],
  ].forEach(([tc, tr]) => PROPS.push({ type: "bench", x: tc * TILE, y: tr * TILE, solid: true }));

  [
    [27, 7.2], [36, 7.2], [29, 22.8], [41, 22.8], [31, 33.2], [42, 33.2], [21, 35.2], [33, 35.2], [14, 47.2], [48, 47.2],
  ].forEach(([tc, tr]) => PROPS.push({ type: "lamp", x: tc * TILE, y: tr * TILE, solid: false }));

  [
    { x: 30.2 * TILE, y: 29.8 * TILE, info: "📌 BẢNG TIN NHÀ ĐIỀU HÀNH: 'Chào mừng Tân sinh viên! Hãy vào Nhà Điều Hành gặp Giáo Sư để nhận Quái vật Khởi đầu, Monsterdex & 5 Bóng thu phục!'" },
    { x: 16.4 * TILE, y: 17.8 * TILE, info: "💳 TRỤ ATM TÒA C & BẢNG TIN HỌC VỤ: 'Đừng quên kiểm tra thông báo từ Khoa, Phòng CTSV và Phòng Khảo thí thường xuyên!'" },
    { x: 6.2 * TILE, y: 45.2 * TILE, info: "🛣️ BIỂN CHỈ ĐƯỜNG TÂY NAM: '← Hướng sang ĐẠI HỌC KHXH&NV & ĐẠI HỌC BÁCH KHOA (Khu đô thị ĐHQG-HCM). Tuyến mở rộng sắp ra mắt!'" },
    { x: 56.5 * TILE, y: 38.2 * TILE, info: "🛣️ BIỂN CHỈ ĐƯỜNG ĐÔNG NAM: '→ Đ. William Shakespeare hướng sang ĐẠI HỌC QUỐC TẾ (IU) & Trường PTNK. Tuyến mở rộng sắp ra mắt!'" },
    { x: 24.4 * TILE, y: 21.8 * TILE, info: "🚧 CHỐT BẢO VỆ NHÀ XE: 'Gửi xe đúng quy định, tốc độ tối đa 15 km/h trong khuôn viên trường!'" },
  ].forEach((nb) => PROPS.push({ type: "board", x: nb.x, y: nb.y, solid: true, info: nb.info }));

  // Ambient Campus NPCs (Patrolling & Stationary — expanded with Quests & Portraits in Phase 3!)
  const NPCS = [
    {
      id: "guard_parking", name: "Bác Bảo vệ Nhà Xe", role: "guard",
      x: 23.6 * TILE, y: 22.8 * TILE, dir: "down",
      talk: "Chào cháu! Nhà Xe ở ngay đây. Đi xuống phía Đông Nam một chút là tới sân rộng Nhà Điều Hành của Giáo Sư đấy!",
    },
    {
      id: "assist_ndh", name: "Trợ lý Giáo sư", role: "assist",
      x: 34.2 * TILE, y: 31.8 * TILE, dir: "down", bubble: "!",
      talk: "Giáo Sư đang chờ bạn bên trong Nhà Điều Hành! Hãy bước tới cửa chính màu xanh phía trước và nhấn SPACE / E để vào nhé!",
    },
    {
      id: "sv_park_navy", name: "Sinh viên Khoa Toán - Tin", role: "navy",
      x: 34.4 * TILE, y: 16.4 * TILE, dir: "right",
      patrol: [{ x: 34.4 * TILE, y: 16.4 * TILE }, { x: 38.2 * TILE, y: 16.4 * TILE }],
      talk: "Công viên Đài phun nước giữa Tòa E và Tòa F mát lắm! Bãi cỏ cao 4 góc vườn có rất nhiều quái vật hệ Cỏ và Nước đấy.",
    },
    {
      id: "sv_chem_maroon", name: "Nữ Sinh Khoa Hóa (Áo Polo Đỏ)", role: "girl_maroon",
      x: 12.2 * TILE, y: 18.2 * TILE, dir: "down",
      patrol: [{ x: 12.2 * TILE, y: 18.2 * TILE }, { x: 18.5 * TILE, y: 18.2 * TILE }],
      talk: "Mình mới đặt áo Polo Đỏ Đô U-Sci Hub của trường nè! Mà bạn nhớ nhấn M bật/tắt Minimap hoặc nút [👤 Nam/Nữ] trên thanh trên cùng nếu muốn đổi sang nhân vật nữ mặc áo Polo Đỏ nhé!",
    },
    {
      id: "sv_girl_ndh", name: "Nữ Sinh HCMUS · Áo Polo Đỏ", role: "girl_maroon",
      x: 36.8 * TILE, y: 31.9 * TILE, dir: "left",
      talk: "Chào bạn! Mình mặc áo Polo Đỏ cổ trắng chính hãng HCMUS nè! Cẩn thận khi đi lên Tòa F gặp Boss Môn Học nhé — nghe đồn nó có tia Laser Con Trỏ Tối Thượng, Sơ đồ Hasse với chiêu Hội Tụ Sát Thương đáng sợ lắm!",
    },
    {
      id: "sv_nvh", name: "Sinh viên Tình Nguyện", role: "player",
      x: 25.0 * TILE, y: 45.2 * TILE, dir: "down",
      talk: "Đây là vòng xoay Nhà Văn Hóa Sinh Viên! Bên trong có Quầy Y tá hồi phục miễn phí, Căn-tin bán bóng bắt quái và Thư viện tra cứu khắc hệ.",
    },
    {
      id: "guard_east", name: "Bảo vệ Cổng Đông", role: "guard",
      x: 56.2 * TILE, y: 36.2 * TILE, dir: "left",
      talk: "Đường William Shakespeare dẫn sang Trường PTNK và Đại học Quốc Tế. Hiện khu vực liên trường đang chuẩn bị cho bản mở rộng tiếp theo!",
    },
    {
      id: "sv_gym", name: "Vận động viên Đấu trường", role: "rival",
      x: 29.2 * TILE, y: 7.4 * TILE, dir: "down",
      talk: "Nhà Thể Dục phía sau mình là Đấu trường Gym của Cơ sở 2! Hãy chuẩn bị đội hình thật mạnh trước khi thách đấu Thủ lĩnh nhé!",
    },
    // Exhausted / Burned-Out HCMUS Students suffering from DRL & GPA chaos!
    {
      id: "tired_ndh_1", name: "Sinh viên Rã Rời (Rớt ĐRL)", role: "tired_white",
      x: 31.3 * TILE, y: 31.4 * TILE, dir: "down", bubble: "...",
      talk: "Haizz... Mắt mình thâm như gấu trúc rồi... Mới coi bảng ĐRL dự kiến xong bị trừ tận -15 điểm vì trễ hạn nộp bài thu hoạch SHCD với quên nộp minh chứng hiến máu... Nhiều trang web với group Facebook quá theo không kịp nổi...",
    },
    {
      id: "tired_ndh_2", name: "Sinh viên Đau Đầu Quy Chế", role: "tired_navy",
      x: 39.2 * TILE, y: 31.8 * TILE, dir: "down", bubble: "...",
      talk: "Quy chế ĐRL mới 1962/HD-KHTN siết trần điểm từng mục rồi bạn ơi... Đang mùa thi kết thúc học phần mà báo cáo, khảo sát bắt buộc cứ nổ thông báo rải rác khắp nơi, rã rời cả người...",
    },
    {
      id: "tired_toaf", name: "Sinh viên Thức Trắng Toán Rời Rạc", role: "tired_maroon",
      x: 42.4 * TILE, y: 20.0 * TILE, dir: "down", bubble: "...",
      talk: "3 đêm liền cày Đồ thị & Logic mệnh đề (MTH00045) ở Tòa F rồi... Sáng nay còn suýt lỡ thông báo đổi phòng thi trên trang Khảo thí, điểm môn học mà tụt chắc mình xỉu ngang luôn quá...",
    },
    {
      id: "tired_park", name: "Sinh viên Hụt Deadline", role: "tired_white",
      x: 33.4 * TILE, y: 19.6 * TILE, dir: "down", bubble: "...",
      talk: "Ủa hôm qua hết hạn đăng ký Xuân Tình Nguyện với giải Thể thao Sinh viên khỏe rồi hả?! Mình lo làm đồ án môn không kịp check mail khoa thế là bay mất điểm cộng luôn...",
    },
    {
      id: "tired_parking", name: "Sinh viên Cạn Pin", role: "tired_navy",
      x: 19.5 * TILE, y: 18.6 * TILE, dir: "down", bubble: "...",
      talk: "Vừa chạy từ Tòa A sang Tòa F nộp báo cáo, quay qua đã thấy 4-5 thông báo mới từ CTSV, Đoàn Hội, Khoa... Giá mà có một nơi gom gọn hết mọi tin quan trọng lại thì đỡ khổ biết mấy...",
    },
  ];

  function getZoneAt(px, py) {
    const tc = px / TILE;
    const tr = py / TILE;
    for (const z of ZONES) {
      if (tc >= z.x1 && tc <= z.x2 && tr >= z.y1 && tr <= z.y2) return z;
    }
    return { id: "campus_general", name: "Khuôn viên ĐH Khoa học Tự nhiên CS2", sub: "Khu đô thị ĐHQG-HCM · Linh Trung", tint: "outdoorWarm" };
  }

  return {
    TILE, COLS, ROWS, WIDTH, HEIGHT,
    grid, BUILDINGS, FOUNTAIN, MAIN_GATE, ZONES, PROPS, NPCS,
    spawn: { x: 35.0 * TILE, y: 33.4 * TILE, dir: "up" }, // Start right by the iconic HCMUS Stone Gate facing Nhà Điều Hành!
    getZoneAt,
  };
})();
