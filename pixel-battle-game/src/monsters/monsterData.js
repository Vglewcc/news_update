/* ==========================================================================
   HCMUS RPG — Monster Database (10 Faculty Starters + Wild + Bosses = 16 Species)
   & Complete Elemental Type Effectiveness Matrix
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.MonsterData = (() => {
  const TYPES = {
    fire:     { name: "Lửa",       color: "#ef4444", bg: "#991b1b" },
    water:    { name: "Nước",      color: "#0ea5e9", bg: "#0369a1" },
    grass:    { name: "Cỏ",        color: "#22c55e", bg: "#15803d" },
    electric: { name: "Điện",      color: "#eab308", bg: "#a16207" },
    steel:    { name: "Kim loại",  color: "#94a3b8", bg: "#475569" },
    psychic:  { name: "Tâm linh",  color: "#ec4899", bg: "#9d174d" },
    fighting: { name: "Giác đấu",  color: "#f97316", bg: "#9a3412" },
    ghost:    { name: "Ma",        color: "#a855f7", bg: "#581c87" },
    dark:     { name: "Bóng tối",  color: "#475569", bg: "#1e1b4b" },
    mystic:   { name: "Mystic",    color: "#e879f9", bg: "#701a75" },
    normal:   { name: "Thường",    color: "#a8a29e", bg: "#57534e" },
  };

  // Classic Pokémon-style Type Effectiveness Chart (2.0 = Super Effective, 0.5 = Not Very Effective)
  const CHART = {
    fire:     { grass: 2, steel: 2, water: 0.5, fire: 0.5, mystic: 0.5 },
    water:    { fire: 2, grass: 0.5, water: 0.5, mystic: 0.5 },
    grass:    { water: 2, fire: 0.5, grass: 0.5, steel: 0.5, mystic: 0.5 },
    electric: { water: 2, grass: 0.5, electric: 0.5, mystic: 1.5 },
    steel:    { psychic: 1.5, fire: 0.5, water: 0.5, steel: 0.5, mystic: 0.5 },
    psychic:  { fighting: 2, dark: 0.5, steel: 0.5, psychic: 0.5, mystic: 0.5 },
    fighting: { steel: 2, normal: 2, dark: 2, ghost: 0.5, psychic: 0.5, mystic: 1.5 },
    ghost:    { psychic: 2, ghost: 2, dark: 0.5, normal: 0.5 },
    dark:     { psychic: 2, ghost: 2, fighting: 0.5, dark: 0.5 },
    mystic:   { normal: 1.5, psychic: 1.5, fighting: 1.5, electric: 0.5 },
    normal:   { steel: 0.5, ghost: 0.5, mystic: 0.5 },
  };

  function getEffectiveness(moveType, defTypes) {
    let mult = 1.0;
    const row = CHART[moveType] || {};
    for (const dt of defTypes) {
      if (row[dt] !== undefined) mult *= row[dt];
    }
    return mult;
  }

  // Move Library (Elemental VFX + Secondary Effects)
  const MOVES = {
    tackle:        { name: "Húc Vai",            type: "normal",   power: 35, acc: 98, pp: 25, fx: "normal" },
    quick_code:    { name: "Xung Nhịp Code",     type: "electric", power: 48, acc: 96, pp: 20, fx: "electric" },
    fit_pulse:     { name: "Xung Hợp Kim FIT",   type: "steel",    power: 56, acc: 95, pp: 15, fx: "steel" },
    ember_compile: { name: "Biên Dịch Lửa",      type: "fire",     power: 52, acc: 95, pp: 15, fx: "fire" },
    neural_burst:  { name: "Bùng Nổ Neural",     type: "fire",     power: 72, acc: 90, pp: 10, fx: "fire" },
    laser_beam:    { name: "Tia Quang Tử",       type: "electric", power: 60, acc: 94, pp: 12, fx: "electric" },
    photon_dash:   { name: "Bước Nhảy Lượng Tử", type: "fire",     power: 50, acc: 98, pp: 15, fx: "fire" },
    vine_helix:    { name: "Xoắn Ốc DNA",        type: "grass",    power: 48, acc: 96, pp: 18, fx: "grass" },
    photosynth:    { name: "Quang Hợp Sinh Học", type: "grass",    power: 0,  acc: 100, pp: 8,  fx: "grass", healPct: 0.4 },
    leaf_storm:    { name: "Bão Lá Tự Nhiên",    type: "grass",    power: 68, acc: 90, pp: 10, fx: "grass" },
    water_pulse:   { name: "Sóng Đài Phun",      type: "water",    power: 52, acc: 96, pp: 16, fx: "water" },
    aqua_cleanse:  { name: "Thanh Lọc Sinh Thái",type: "water",    power: 66, acc: 92, pp: 10, fx: "water" },
    acid_flask:    { name: "Phản Ứng Bình Cầu",  type: "fire",     power: 55, acc: 94, pp: 15, fx: "fire" },
    exotherm:      { name: "Tỏa Nhiệt Cực Đại",  type: "fire",     power: 70, acc: 90, pp: 10, fx: "fire" },
    crystal_edge:  { name: "Lưỡi Tinh Thể",      type: "steel",    power: 54, acc: 95, pp: 16, fx: "steel" },
    nano_guard:    { name: "Giáp Nano Bán Dẫn",  type: "steel",    power: 0,  acc: 100, pp: 10, fx: "steel", shield: true },
    logic_ray:     { name: "Tia Toán Rời Rạc",   type: "psychic",  power: 56, acc: 96, pp: 15, fx: "psychic" },
    matrix_crush:  { name: "Nghiền Ma Trận",     type: "psychic",  power: 70, acc: 92, pp: 10, fx: "psychic" },
    volt_circuit:  { name: "Xung Vi Mạch",       type: "electric", power: 54, acc: 95, pp: 16, fx: "electric" },
    overclock:     { name: "Ép Xung Hệ Thống",   type: "steel",    power: 66, acc: 90, pp: 10, fx: "steel" },
    quake_strike:  { name: "Địa Chấn Địa Tầng",  type: "fighting", power: 58, acc: 94, pp: 14, fx: "fighting" },
    tectonic_slam: { name: "Đập Kiến Tạo",       type: "fighting", power: 72, acc: 88, pp: 10, fx: "fighting" },
    prism_wave:    { name: "Sóng Liên Ngành",    type: "psychic",  power: 54, acc: 96, pp: 16, fx: "psychic" },
    omni_spark:    { name: "Hội Tụ Tri Thức",    type: "normal",   power: 68, acc: 95, pp: 10, fx: "normal" },
    newshub_radar: { name: "Bật NewsHub Radar",  type: "electric", power: 0,  acc: 100, pp: 6,  fx: "electric", shield: true, clearStatus: true },
    // Wild & Boss Signature Moves
    spark_bite:    { name: "Cắn Tĩnh Điện",      type: "electric", power: 44, acc: 95, pp: 20, fx: "electric" },
    gear_spin:     { name: "Xoay Bánh Răng",     type: "steel",    power: 46, acc: 95, pp: 20, fx: "steel" },
    splash_jet:    { name: "Bắn Tia Nước",       type: "water",    power: 42, acc: 98, pp: 22, fx: "water" },
    gym_smash:     { name: "Cú Đập Đấu Trường",  type: "fighting", power: 64, acc: 94, pp: 12, fx: "fighting" },
    // Boss 1 (DRL Mystic Grimoire) & Boss 2 (GPA Ghost/Dark) Special Moves
    drl_confusion: { name: "Confusion (Lú Quy Chế 1962)", type: "mystic", power: 44, acc: 96, pp: 15, fx: "psychic", status: "confused" },
    drl_explosion: { name: "Explosion of News (Bão Tin)", type: "mystic", power: 48, acc: 94, pp: 12, fx: "fire",    status: "stunned" },
    drl_late:      { name: "Late Updates (Trễ Hạn ĐK)",   type: "mystic", power: 50, acc: 96, pp: 12, fx: "ghost",   lowerCap: true },
    drl_seal_page: { name: "Ấn Triện Trừ Điểm (-10 ĐRL)", type: "mystic", power: 46, acc: 95, pp: 12, fx: "psychic", lowerCap: true },
    shadow_curve:  { name: "Shadow Bell Curve",         type: "dark",  power: 55, acc: 95, pp: 12, fx: "ghost" },
    phantom_2359:  { name: "Phantom Deadline 23:59",    type: "ghost", power: 52, acc: 98, pp: 12, fx: "ghost", status: "cursed" },
    retake_curse:  { name: "Retake Curse (Học Lại)",    type: "ghost", power: 56, acc: 95, pp: 10, fx: "ghost", drain: 0.5 },
    // Boss 2 (GPA-PHANTOM REAPER) — Official HCMUS Course-Themed Signature Moves!
    gpa_adv_pointers: {
      name: "Con Trỏ Tối Thượng (Advanced Pointers)",
      type: "electric", power: 50, acc: 96, pp: 14, fx: "pointer_laser",
      shortTag: "Lập trình C++ · Laser",
    },
    gpa_hasse_diagram: {
      name: "Sơ Đồ Hasse (Toán Rời Rạc)",
      type: "psychic", power: 48, acc: 96, pp: 14, fx: "hasse_triangle",
      shortTag: "Tam giác Hasse · Nổ",
    },
    gpa_stack_overflow: {
      name: "Đệ Quy Vô Hạn (Stack Overflow)",
      type: "ghost", power: 44, acc: 95, pp: 12, fx: "recursion_loop", status: "cursed",
      shortTag: "CTDL · Ám Deadline",
    },
    gpa_integral_abyss: {
      name: "Tích Phân Suy Rộng (∫∞ Giải Tích)",
      type: "dark", power: 46, acc: 95, pp: 12, fx: "integral_wave", drain: 0.4,
      shortTag: "Giải tích · Hút GPA",
    },
    gpa_convergent_strike: {
      name: "Hội Tụ Sát Thương (∑ aₙ → L)",
      type: "dark", power: 99, acc: 100, pp: 5, fx: "pointer_laser",
      shortTag: "MEGA · Dãy số hội tụ",
    },
    // ===== CHIÊU THỨC CHÍNH CHỦ CỦA SINH VIÊN HCMUS ĐẤU 2 BOSS (CHUẨN QUY CHẾ 1962/HD-KHTN) =====
    sv_icpc: {
      name: "Coding ICPC (+10 ĐRL)",
      shortTag: "Mục 2.2/2.3 · +10 ĐRL",
      type: "electric", power: 68, acc: 96, pp: 12, fx: "electric",
      healFlat: 10, critHealFlat: 20,
      ruleNote: "Mục 2.2/2.3: Thi học thuật / ĐHQG-HCM +10 ĐRL (Chí mạng giải Quốc tế Mục 5.1: +20 ĐRL!)",
    },
    sv_xtn: {
      name: "Xuân Tình Nguyện (+10 ĐRL)",
      shortTag: "Mục 4.3 · +10 ĐRL",
      type: "fire", power: 56, acc: 98, pp: 12, fx: "fire",
      healFlat: 10, clearStatus: true,
      ruleNote: "Mục 4.3: Chiến dịch tình nguyện thực tế ≥ 03 ngày (+10 ĐRL/HĐ) & xóa Lú Quy Chế!",
    },
    sv_hien_mau: {
      name: "Hiến Máu Tình Nguyện (+5 ĐRL)",
      shortTag: "Mục 4.2 · +5 ĐRL · Khiên",
      type: "water", power: 36, acc: 100, pp: 10, fx: "water",
      healFlat: 5, shield: true, clearStatus: true, unlockCap: 15,
      ruleNote: "Mục 4.2: Hiến máu có GCN (+5 ĐRL/lần), bật Khiên Minh Chứng giảm 72% sát thương & chặn Incursion!",
    },
    sv_sv_khoe: {
      name: "Thể Thao SV Khỏe (+5~8 ĐRL)",
      shortTag: "Mục 3.2 · +5~8 ĐRL",
      type: "fighting", power: 64, acc: 95, pp: 12, fx: "fighting",
      healFlat: 5, bonusHealFlat: 8,
      ruleNote: "Mục 3.2/3.3: Thể thao Sinh viên khỏe (+5 ĐRL; đạt giải +8 ĐRL) — ×2 SIÊU HIỆU QUẢ hệ Kim loại & Bóng tối!",
    },
    sv_toan_roi_rac: {
      name: "Giải Toán Rời Rạc (MTH00045)",
      shortTag: "Mục 2.1 · +6 GPA",
      type: "psychic", power: 72, acc: 96, pp: 12, fx: "psychic",
      healFlat: 6,
      ruleNote: "Mục 2.1: Thái độ học tập nghiêm túc — tung đòn Tâm linh sắc bén phá lớp giáp GPA-PHANTOM!",
    },
  };

  // 16 Distinct Species (10 Faculty Starters + 4 Wild Ecosystem Monsters + 2 Special Bosses)
  const SPECIES = {
    // ===== 10 STARTERS — MỖI KHOA HCMUS 1 LINH THÚ ĐẶC TRƯNG =====
    fitbot: {
      id: "fitbot", dexNo: 1, name: "FIT-BOT (fit@hcmus)",
      facultyKey: "fit", facultyName: "Khoa Công nghệ Thông tin (FIT)",
      isStarter: true, types: ["steel", "electric"],
      base: { hp: 60, atk: 65, def: 62, spd: 66 },
      moves: ["tackle", "quick_code", "fit_pulse", "newshub_radar"],
      desc: "Linh vật robot biểu tượng fit@hcmus của Khoa CNTT — vỏ trắng hình giọt nước, mặt kính đen mắt LED xanh dương cười tươi, mang hệ Kim loại & Điện siêu bền!",
      colors: { main: "#f8fafc", shade: "#cbd5e1", light: "#ffffff", accent: "#38bdf8", eye: "#38bdf8" },
      shape: "fitbot",
    },
    florabio: {
      id: "florabio", dexNo: 2, name: "Mầm Cú Sinh Học (Florabio)",
      facultyKey: "bio", facultyName: "Khoa Sinh học - Công nghệ Sinh học",
      isStarter: true, types: ["grass"],
      base: { hp: 64, atk: 54, def: 60, spd: 54 },
      moves: ["tackle", "vine_helix", "photosynth", "newshub_radar"],
      desc: "Linh thú Khoa Sinh học - CNSH — đôi cánh lá xanh mang chuỗi xoắn DNA, bền bỉ và hồi phục cực tốt!",
      colors: { main: "#22c55e", shade: "#15803d", light: "#bbf7d0", accent: "#f472b6", eye: "#fef08a" },
      shape: "owl",
    },
    aqualily: {
      id: "aqualily", dexNo: 3, name: "Thủy Rái Môi Trường (Aqualily)",
      facultyKey: "env", facultyName: "Khoa Môi trường",
      isStarter: true, types: ["water", "grass"],
      base: { hp: 62, atk: 56, def: 58, spd: 58 },
      moves: ["tackle", "water_pulse", "vine_helix", "newshub_radar"],
      desc: "Linh thú Khoa Môi trường — sinh ra bên Đài phun nước CS2, điều khiển sóng nước sạch & hệ sinh thái xanh!",
      colors: { main: "#0ea5e9", shade: "#0369a1", light: "#bae6fd", accent: "#4ade80", eye: "#fde047" },
      shape: "otter",
    },
    algebrowl: {
      id: "algebrowl", dexNo: 4, name: "Cú Thuật Toán (Algebrowl)",
      facultyKey: "math", facultyName: "Khoa Toán - Tin học",
      isStarter: true, types: ["psychic"],
      base: { hp: 58, atk: 65, def: 54, spd: 60 },
      moves: ["tackle", "logic_ray", "matrix_crush", "newshub_radar"],
      desc: "Linh thú Khoa Toán - Tin học — ánh mắt tính toán sắc bén mọi định lý, chuyên tung đòn Tâm linh chuẩn xác!",
      colors: { main: "#6366f1", shade: "#3730a3", light: "#c7d2fe", accent: "#fde047", eye: "#38bdf8" },
      shape: "owl",
    },
    photonix: {
      id: "photonix", dexNo: 5, name: "Chim Lượng Tử (Photonix)",
      facultyKey: "phys", facultyName: "Khoa Vật lý - Vật lý Kỹ thuật",
      isStarter: true, types: ["electric", "fire"],
      base: { hp: 54, atk: 66, def: 48, spd: 70 },
      moves: ["tackle", "laser_beam", "photon_dash", "newshub_radar"],
      desc: "Linh thú Khoa Vật lý - VLKT — sải cánh quang tử siêu tốc, làm chủ tia laser và sóng điện từ!",
      colors: { main: "#eab308", shade: "#a16207", light: "#fef08a", accent: "#ef4444", eye: "#38bdf8" },
      shape: "bird",
    },
    alchemix: {
      id: "alchemix", dexNo: 6, name: "Hỏa Linh Bình Cầu (Alchemix)",
      facultyKey: "chem", facultyName: "Khoa Hóa học",
      isStarter: true, types: ["fire", "water"],
      base: { hp: 60, atk: 63, def: 55, spd: 56 },
      moves: ["tackle", "acid_flask", "water_pulse", "newshub_radar"],
      desc: "Linh thú Khoa Hóa học — kết tinh từ phản ứng phòng thí nghiệm Tòa B, linh hoạt giữa Lửa và dung dịch Nước!",
      colors: { main: "#ec4899", shade: "#9d174d", light: "#fbcfe8", accent: "#38bdf8", eye: "#fde047" },
      shape: "slime_flask",
    },
    crystalox: {
      id: "crystalox", dexNo: 7, name: "Tinh Thể Vật Liệu (Crystalox)",
      facultyKey: "mst", facultyName: "Khoa KH&CN Vật liệu (MST)",
      isStarter: true, types: ["steel"],
      base: { hp: 66, atk: 58, def: 72, spd: 44 },
      moves: ["tackle", "crystal_edge", "nano_guard", "newshub_radar"],
      desc: "Linh thú Khoa KH&CN Vật liệu — thân phủ mạng tinh thể nano siêu cứng, phòng thủ vững như bàn thạch!",
      colors: { main: "#64748b", shade: "#334155", light: "#e2e8f0", accent: "#38bdf8", eye: "#f59e0b" },
      shape: "golem",
    },
    voltchip: {
      id: "voltchip", dexNo: 8, name: "Linh Mạch Điện Tử (Voltchip)",
      facultyKey: "fetel", facultyName: "Khoa Điện tử - Viễn thông (FETEL)",
      isStarter: true, types: ["electric", "steel"],
      base: { hp: 56, atk: 62, def: 58, spd: 64 },
      moves: ["tackle", "volt_circuit", "overclock", "newshub_radar"],
      desc: "Linh thú Khoa Điện tử - Viễn thông — trang bị lõi vi mạch bán dẫn, tung xung điện áp đảo đối thủ!",
      colors: { main: "#0284c7", shade: "#0c4a6e", light: "#7dd3fc", accent: "#facc15", eye: "#fef08a" },
      shape: "mech_cat",
    },
    terragon: {
      id: "terragon", dexNo: 9, name: "Địa Long Địa Chất (Terragon)",
      facultyKey: "geo", facultyName: "Khoa Địa chất",
      isStarter: true, types: ["fighting"],
      base: { hp: 66, atk: 64, def: 64, spd: 46 },
      moves: ["tackle", "quake_strike", "tectonic_slam", "newshub_radar"],
      desc: "Linh thú Khoa Địa chất — rồng con mang giáp đá kiến tạo, cú đấm Địa chấn khắc chế cực mạnh hệ Thép!",
      colors: { main: "#d97706", shade: "#78350f", light: "#fde68a", accent: "#10b981", eye: "#ef4444" },
      shape: "dragon",
    },
    prismyx: {
      id: "prismyx", dexNo: 10, name: "Lăng Kính Liên Ngành (Prismyx)",
      facultyKey: "fis", facultyName: "Khoa Khoa học Liên ngành (FIS)",
      isStarter: true, types: ["psychic", "normal"],
      base: { hp: 60, atk: 60, def: 58, spd: 62 },
      moves: ["tackle", "prism_wave", "omni_spark", "newshub_radar"],
      desc: "Linh thú Khoa Khoa học Liên ngành — cân bằng hoàn hảo mọi chỉ số, kết nối đa lĩnh vực khoa học!",
      colors: { main: "#8b5cf6", shade: "#5b21b6", light: "#ddd6fe", accent: "#f59e0b", eye: "#22d3ee" },
      shape: "fox",
    },

    // ===== 4 WILD CAMPUS ECOSYSTEM MONSTERS =====
    leafsprite: {
      id: "leafsprite", dexNo: 11, name: "Mầm Lá Công Viên",
      types: ["grass"], base: { hp: 46, atk: 44, def: 44, spd: 52 },
      moves: ["tackle", "vine_helix", "photosynth"],
      habitat: "Công viên Đài phun nước (E–F)",
      desc: "Linh thú lá non hay ẩn nấp trong bụi cỏ cao quanh Đài phun nước E–F.",
      colors: { main: "#4ade80", shade: "#166534", light: "#dcfce7", accent: "#facc15", eye: "#0f172a" },
      shape: "slime_flask",
    },
    droplet: {
      id: "droplet", dexNo: 12, name: "Giọt Nước Đài Phun",
      types: ["water"], base: { hp: 48, atk: 46, def: 46, spd: 50 },
      moves: ["tackle", "splash_jet", "water_pulse"],
      habitat: "Công viên Đài phun nước (E–F)",
      desc: "Tinh linh giọt nước nhảy múa mỗi khi Đài phun nước Cơ sở 2 bật tia sáng.",
      colors: { main: "#38bdf8", shade: "#0284c7", light: "#e0f2fe", accent: "#ffffff", eye: "#0f172a" },
      shape: "otter",
    },
    sparkrat: {
      id: "sparkrat", dexNo: 13, name: "Chuột Tĩnh Điện",
      types: ["electric", "normal"], base: { hp: 44, atk: 52, def: 40, spd: 66 },
      moves: ["tackle", "spark_bite", "quick_code"],
      habitat: "Bãi cỏ ven Nhà Xe",
      desc: "Chú chuột nhanh nhẹn tích điện từ hàng trăm xe máy và trạm biến áp cạnh Nhà Xe.",
      colors: { main: "#facc15", shade: "#ca8a04", light: "#fef9c3", accent: "#ef4444", eye: "#0f172a" },
      shape: "mech_cat",
    },
    gearbug: {
      id: "gearbug", dexNo: 14, name: "Bọ Bánh Răng Thép",
      types: ["steel", "normal"], base: { hp: 50, atk: 48, def: 62, spd: 40 },
      moves: ["tackle", "gear_spin", "crystal_edge"],
      habitat: "Bãi cỏ ven Nhà Xe",
      desc: "Loài bọ vỏ thép nhỏ hay trú ngụ ven hàng rào Nhà Xe và dãy phòng thí nghiệm.",
      colors: { main: "#94a3b8", shade: "#475569", light: "#f1f5f9", accent: "#f97316", eye: "#ef4444" },
      shape: "golem",
    },

    // ===== SPECIAL BOSSES =====
    drl_metagolem: {
      id: "drl_metagolem", dexNo: 15, name: "GRIMOIRE ĐRL-1962 (Boss Sổ Quy Chế)",
      types: ["mystic"], base: { hp: 100, atk: 62, def: 60, spd: 52 },
      moves: ["drl_confusion", "drl_explosion", "drl_late", "drl_seal_page"],
      desc: "Cuốn Cổ Thư Quy Chế Điểm Rèn Luyện hệ Mystic! Khi vào tuần thi kết thúc học phần sẽ bùng nổ tiến hóa thành MEGA CODEX ĐRL-X và hợp thể mọi báo cáo, bài sinh hoạt thành Quả cầu Khủng hoảng Thông tin (-5 · -10 · -15)!",
      colors: { main: "#7e22ce", shade: "#3b0764", light: "#fef3c7", accent: "#f59e0b", eye: "#ef4444" },
      shape: "boss_book",
    },
    gpa_phantom: {
      id: "gpa_phantom", dexNo: 16, name: "GPA-PHANTOM REAPER (Boss Môn Học)",
      types: ["ghost", "dark"], base: { hp: 96, atk: 72, def: 62, spd: 66 },
      moves: ["gpa_adv_pointers", "gpa_hasse_diagram", "gpa_stack_overflow", "gpa_integral_abyss"],
      desc: "Thực thể Hệ Ma & Bóng tối của các môn học kinh điển (Advanced Pointers, Sơ đồ Hasse, Đệ quy, Tích phân suy rộng)! Khi gần gục sẽ giả vờ ngã rồi hóa MEGA tung [Hội Tụ Sát Thương] kéo GPA xuống 1.0/4.0!",
      colors: { main: "#6b21a8", shade: "#2e1065", light: "#c084fc", accent: "#22d3ee", eye: "#fde047" },
      shape: "boss_ghost",
    },
  };

  function createInstance(speciesId, level = 5) {
    const resolvedId = speciesId === "bytefox" ? "fitbot" : speciesId;
    const sp = SPECIES[resolvedId] || SPECIES.fitbot;
    const maxHp = Math.floor((sp.base.hp * 2 * level) / 50) + level + 22;
    const atk = Math.floor((sp.base.atk * 2 * level) / 50) + 10;
    const def = Math.floor((sp.base.def * 2 * level) / 50) + 10;
    const spd = Math.floor((sp.base.spd * 2 * level) / 50) + 10;
    return {
      uid: `${speciesId}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      speciesId: sp.id,
      name: sp.name,
      level,
      xp: 0,
      nextXp: level * level * 14,
      hp: maxHp,
      maxHp,
      hpCap: maxHp,
      atk,
      def,
      spd,
      types: [...sp.types],
      moves: sp.moves.map((mid) => ({ id: mid, ...MOVES[mid], curPp: MOVES[mid].pp })),
    };
  }

  // Create Direct Student Fighter Instance for Boss 1 (DRL) & Boss 2 (GPA)!
  function createStudentFighter(mode = "drl", facultyKey = "fit") {
    const isDrl = mode === "drl";
    const moveIds = isDrl
      ? ["sv_icpc", "sv_xtn", "sv_hien_mau", "sv_sv_khoe"]
      : ["sv_icpc", "sv_toan_roi_rac", "sv_sv_khoe", "sv_xtn"];
    return {
      uid: `student_${mode}`,
      speciesId: "student_hcmus",
      isStudent: true,
      facultyKey,
      name: isDrl ? "SINH VIÊN HCMUS (Bảng ĐRL)" : "SINH VIÊN HCMUS (Bảng GPA)",
      level: 10,
      xp: 0,
      nextXp: 999,
      hp: 100,
      maxHp: 100,
      hpCap: 100,
      atk: 54,
      def: 46,
      spd: 58,
      types: ["normal"],
      status: null,
      shield: false,
      moves: moveIds.map((mid) => ({ id: mid, ...MOVES[mid], curPp: MOVES[mid].pp })),
    };
  }

  const STARTER_LIST = Object.values(SPECIES).filter((s) => s.isStarter);

  return { TYPES, CHART, MOVES, SPECIES, STARTER_LIST, getEffectiveness, createInstance, createStudentFighter };
})();
