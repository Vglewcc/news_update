/* ==========================================================================
   HCMUS RPG — Phase 2: 5 Detailed Building Interiors & Warp System
   1. lab_ndh    : Bên trong Nhà Điều Hành (Phòng Lab Giáo Sư + 3 Quả cầu Starter)
   2. nvh_center : Bên trong Nhà Văn Hóa SV (Trung tâm Hồi phục + Căn-tin + Thư viện)
   3. gym        : Bên trong Nhà Thể Dục (Sàn gỗ cam + Khán đài đỏ-xanh + Thủ lĩnh Gym)
   4. toa_e      : Bên trong Giảng đường Tòa E/F (Bàn gỗ bậc thang + Khăn xanh HCMUS + Bảng Toán Rời Rạc)
   5. toa_a      : Bên trong Tòa A (Lớp học + Góc Nhà ăn mini + Item ball ẩn)
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.Interiors = (() => {
  const T = 32;

  const ROOMS = {
    // 1. NHÀ ĐIỀU HÀNH — PHÒNG LAB GIÁO SƯ & SẢNH LỄ TÂN
    lab_ndh: {
      id: "lab_ndh",
      name: "Nhà Điều Hành · Phòng Lab Giáo Sư",
      sub: "Phòng Thí Nghiệm Quái Vật & Quầy Lễ Tân",
      bgm: "lab",
      tint: "interiorLab",
      cols: 18,
      rows: 13,
      floorStyle: "lab",
      wallTopColor: "#dbeafe",
      wallTrimColor: "#1d4ed8",
      exitMat: { c: 8, r: 11, w: 2 },
      spawn: { x: 8.5 * T, y: 9.8 * T, dir: "up" },
      solids: [
        // Reception desk bottom-left
        { x: 2 * T, y: 7.5 * T, w: 3.5 * T, h: 1.5 * T, kind: "desk_blue", label: "LỄ TÂN" },
        // Starter Capsule Pedestal Table (Center-Right!)
        { x: 10.5 * T, y: 4.4 * T, w: 4.5 * T, h: 1.6 * T, kind: "starter_table" },
        // Lab Computers & Monster Analyzer (North-Left)
        { x: 2 * T, y: 2.2 * T, w: 4 * T, h: 1.5 * T, kind: "computer_bank", info: "🖥️ MÁY PHÂN TÍCH QUÁI VẬT: Đang quét dữ liệu sinh thái Công viên Đài phun nước (Cỏ/Nước) và Khu Nhà Xe (Điện/Thép)!" },
        // Tall Research Bookshelves
        { x: 13 * T, y: 2.1 * T, w: 3 * T, h: 1.4 * T, kind: "bookshelf", info: "📚 TỦ TÀI LIỆU KHTN: Lưu trữ Quy chế ĐRL K2026 và 33 Chương trình Đào tạo của 10 Khoa!" },
        // Decorative indoor plants
        { x: 1.3 * T, y: 10.2 * T, w: 0.9 * T, h: 0.9 * T, kind: "plant" },
        { x: 15.8 * T, y: 10.2 * T, w: 0.9 * T, h: 0.9 * T, kind: "plant" },
      ],
      interactables: [
        {
          id: "starter_capsules",
          x: 12.7 * T, y: 5.6 * T, r: 58,
          label: "Mở Giao diện Chọn 10 Khoa Khởi Đầu",
          speaker: "Bàn Chọn Khoa & Linh Thú Khởi Đầu",
          role: "prof",
          text: "10 Linh thú đại diện cho 10 Khoa ĐH Khoa học Tự nhiên (CNTT, Sinh học, Môi trường, Toán-Tin, Vật lý, Hóa học, Vật liệu, ĐTVT, Địa chất, KH Liên ngành) đang chờ bạn lựa chọn!",
        },
      ],
      npcs: [
        {
          id: "prof_lab",
          name: "Giáo Sư Khoa Học Tự Nhiên",
          role: "prof",
          x: 8.5 * T, y: 3.4 * T, dir: "down",
          bubble: "!",
          voiceType: "prof",
          talk: "Chào mừng Tân sinh viên đến Phòng Lab tại Nhà Điều Hành! Trên bàn bên phải là Thiết bị Chọn Khoa & Linh thú Khởi đầu của 10 Khoa trường ĐH Khoa học Tự nhiên!",
        },
        {
          id: "assist_lab",
          name: "Trợ lý Phòng Thí Nghiệm",
          role: "assist",
          x: 3.2 * T, y: 8.9 * T, dir: "right",
          talk: "Nếu đội hình của bạn bị mất máu sau khi chiến đấu ở công viên E–F, hãy ghé Nhà Văn Hóa Sinh Viên (tòa nhà xanh ở vòng xoay phía Nam) để hồi phục miễn phí nhé!",
        },
      ],
    },

    // 2. NHÀ VĂN HÓA SINH VIÊN — TRUNG TÂM HỒI PHỤC, CĂN-TIN & THƯ VIỆN
    nvh_center: {
      id: "nvh_center",
      name: "Nhà Văn Hóa SV · Trung Tâm Hồi Phục",
      sub: "Quầy Y Tá · Căn-tin Vật Phẩm · Thư Viện Tri Thức",
      bgm: "center",
      tint: "interiorWarm",
      cols: 18,
      rows: 13,
      floorStyle: "center",
      wallTopColor: "#d1fae5",
      wallTrimColor: "#047857",
      exitMat: { c: 8, r: 11, w: 2 },
      spawn: { x: 8.5 * T, y: 9.8 * T, dir: "up" },
      solids: [
        // Healing Machine behind Nurse counter
        { x: 6.5 * T, y: 2.0 * T, w: 5 * T, h: 1.8 * T, kind: "heal_counter" },
        // Shop / Canteen counter (East wing)
        { x: 13.0 * T, y: 5.5 * T, w: 3.2 * T, h: 3.2 * T, kind: "shop_counter" },
        // Library Knowledge Bookshelves (West wing)
        { x: 1.5 * T, y: 3.5 * T, w: 3.0 * T, h: 1.4 * T, kind: "bookshelf", info: "📖 CẨM NANG KHẮC HỆ: Lửa khắc Cỏ & Thép · Nước khắc Lửa · Cỏ khắc Nước · Điện khắc Nước · Giác đấu khắc Thép & Thường · Bóng tối khắc Ma & Tâm linh!" },
        { x: 1.5 * T, y: 6.5 * T, w: 3.0 * T, h: 1.4 * T, kind: "bookshelf", info: "📘 SỔ TAY THU PHỤC: Làm yếu HP quái hoang dã xuống vùng Đỏ hoặc gây Trạng thái bất lợi trước khi ném Bóng để tăng tối đa tỉ lệ bắt thành công!" },
        // Lounge plants
        { x: 1.3 * T, y: 10.2 * T, w: 0.9 * T, h: 0.9 * T, kind: "plant" },
        { x: 15.8 * T, y: 10.2 * T, w: 0.9 * T, h: 0.9 * T, kind: "plant" },
      ],
      interactables: [],
      npcs: [
        {
          id: "nurse_nvh",
          name: "Cô Y Tá Campus",
          role: "nurse",
          x: 8.5 * T, y: 4.0 * T, dir: "down",
          bubble: "♥",
          action: "heal_party",
          talk: "Chào mừng đến Trung tâm Hồi phục Nhà Văn Hóa Sinh Viên! Để mình kích hoạt máy hồi phục toàn bộ HP và PP cho đội hình của bạn nhé!",
        },
        {
          id: "shop_nvh",
          name: "Nhân Viên Căn-tin",
          role: "shop",
          x: 12.2 * T, y: 6.8 * T, dir: "left",
          talk: "Chào bạn! Quầy Căn-tin Nhà Văn Hóa bán đầy đủ Bóng Thu Phục, Siêu Bóng, Trà Sữa hồi máu và Thuốc giải trạng thái. Bạn muốn mua gì nào?",
        },
        {
          id: "sv_reader",
          name: "Sinh viên Ôn thi",
          role: "navy",
          x: 3.8 * T, y: 8.4 * T, dir: "up",
          talk: "Thư viện Nhà Văn Hóa yên tĩnh thật! Bạn thử nhấn SPACE vào các kệ sách bên trái để đọc bí kíp khắc hệ nhé.",
        },
        {
          id: "tired_nvh",
          name: "Sinh viên Kiệt Sức Cuối Kỳ",
          role: "tired_maroon",
          x: 5.8 * T, y: 9.2 * T, dir: "down", bubble: "...",
          talk: "Mình vào Nhà Văn Hóa uống ly cà phê hồi sức đây... Tuần thi kết thúc học phần mà báo cáo môn học với hoạt động cộng điểm ĐRL dồn ập tới một lượt, nhìn ai ngoài sân cũng rã rời hết trơn...",
        },
      ],
    },

    // 3. NHÀ THỂ DỤC — ĐẤU TRƯỜNG GYM (BÁM SÁT ẢNH SÀN GỖ CAM & KHÁN ĐÀI ĐỎ-XANH!)
    gym: {
      id: "gym",
      name: "Nhà Thể Dục · Đấu Trường Gym CS2",
      sub: "Sàn Gỗ Thi Đấu · Khán Đài Đỏ–Xanh · Tranh Huy Hiệu",
      bgm: "gym",
      tint: "interiorWarm",
      cols: 20,
      rows: 16,
      floorStyle: "gym_court",
      wallTopColor: "#fef3c7",
      wallTrimColor: "#b45309",
      exitMat: { c: 9, r: 14, w: 2 },
      spawn: { x: 9.5 * T, y: 12.6 * T, dir: "up" },
      solids: [
        // Left Red/Blue Bleachers (Khán đài bên trái như ảnh thực tế!)
        { x: 1.0 * T, y: 3.2 * T, w: 2.3 * T, h: 10.2 * T, kind: "bleacher_v" },
        // Right Red/Blue Bleachers
        { x: 16.7 * T, y: 3.2 * T, w: 2.3 * T, h: 10.2 * T, kind: "bleacher_v" },
        // Top Far Grandstand Bleachers
        { x: 4.5 * T, y: 1.3 * T, w: 11 * T, h: 1.5 * T, kind: "bleacher_h" },
        // Gym Leader Championship Platform
        { x: 8.2 * T, y: 3.3 * T, w: 3.6 * T, h: 1.1 * T, kind: "podium_gym" },
      ],
      interactables: [
        {
          id: "gym_statue",
          x: 6.2 * T, y: 12.5 * T, r: 36,
          label: "Đọc Bảng Danh Dự Đấu Trường",
          speaker: "Bảng Danh Dự Gym CS2",
          role: "gym",
          text: "🏆 ĐẤU TRƯỜNG NHÀ THỂ DỤC ĐH KHTN CS2 — Thủ lĩnh: Huấn Luyện Viên Trưởng KHTN. Đánh bại 2 Huấn luyện viên phụ & Thủ lĩnh để giành HUY HIỆU CAMPUS đầu tiên!",
        },
      ],
      npcs: [
        {
          id: "gym_leader",
          name: "Thủ Lĩnh Nhà Thể Dục",
          role: "gym",
          x: 9.5 * T, y: 4.3 * T, dir: "down",
          bubble: "!",
          talk: "Chào người thách đấu áo trắng KHTN! Sàn gỗ đấu trường Nhà Thể Dục luôn rực lửa! Hãy tập hợp đội hình từ Giáo Sư rồi quay lại đây tranh Huy hiệu Campus với ta!",
        },
        {
          id: "gym_trainer_1",
          name: "Huấn Luyện Viên Phụ #1",
          role: "rival",
          x: 6.5 * T, y: 9.2 * T, dir: "right",
          talk: "Muốn gặp Thủ lĩnh ở cuối sân đấu, trước tiên bạn phải vượt qua bài khởi động Thể chất của tụi mình đã!",
        },
        {
          id: "gym_trainer_2",
          name: "Huấn Luyện Viên Phụ #2",
          role: "navy",
          x: 12.5 * T, y: 7.0 * T, dir: "left",
          talk: "Sân đấu này mô phỏng y hệt Nhà Thể Dục Cơ sở 2 với khán đài xanh–đỏ và mái vòm giàn thép đó!",
        },
      ],
    },

    // 4. GIẢNG ĐƯỜNG TÒA E / F (BÁM SÁT ẢNH BÀN GỖ BẬC THANG & KHĂN XANH HCMUS!)
    toa_e: {
      id: "toa_e",
      name: "Giảng Đường Lớn · Tòa E / F",
      sub: "Hội trường bậc gỗ · Khăn bàn xanh HCMUS · Lớp Toán Rời Rạc",
      bgm: "lab",
      tint: "interiorLab",
      cols: 18,
      rows: 14,
      floorStyle: "lecture_hall",
      wallTopColor: "#e0f2fe",
      wallTrimColor: "#0369a1",
      exitMat: { c: 8, r: 12, w: 2 },
      spawn: { x: 8.5 * T, y: 10.6 * T, dir: "up" },
      solids: [
        // Front Royal-Blue HCMUS Draped Tables (exact photo detail!)
        { x: 3.0 * T, y: 3.3 * T, w: 4.8 * T, h: 1.2 * T, kind: "hcmus_blue_table" },
        { x: 9.8 * T, y: 3.3 * T, w: 4.8 * T, h: 1.2 * T, kind: "hcmus_blue_table" },
        // Warm Wooden Lecturer Podium with Flowers on front-right!
        { x: 15.0 * T, y: 2.8 * T, w: 1.6 * T, h: 1.6 * T, kind: "wood_podium" },
        // Tiered Wooden Student Desk Rows Left & Right (with wide center aisle!)
        { x: 1.8 * T, y: 5.8 * T, w: 5.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
        { x: 10.6 * T, y: 5.8 * T, w: 5.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
        { x: 1.8 * T, y: 7.8 * T, w: 5.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
        { x: 10.6 * T, y: 7.8 * T, w: 5.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
        { x: 1.8 * T, y: 9.8 * T, w: 5.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
        { x: 10.6 * T, y: 9.8 * T, w: 5.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
      ],
      interactables: [
        {
          id: "item_ball_e",
          x: 15.6 * T, y: 11.2 * T, r: 30,
          isItemBall: true,
          collected: false,
          itemName: "Siêu Thuốc Hồi Máu (Super Potion)",
          label: "Nhặt Vật Phẩm Ẩn",
          speaker: "Vật Phẩm Ẩn",
          role: "player",
          text: "✨ Bạn vừa nhặt được [Siêu Thuốc Hồi Máu] giấu ở góc cuối Giảng đường! Đã cất vào Túi đồ.",
        },
      ],
      npcs: [
        {
          id: "prof_math_in",
          name: "Thầy Giảng Viên Toán Rời Rạc",
          role: "prof",
          x: 13.8 * T, y: 2.3 * T, dir: "down",
          voiceType: "prof",
          talk: "Chào em! Giảng đường bậc gỗ này quen không? Hôm nay lớp học Đồ thị & Logic mệnh đề (MTH00045). Nhớ đi học đúng giờ kẻo gặp Quái vật Môn học đó nhé!",
        },
        {
          id: "sv_lecture_1",
          name: "Sinh viên Ngồi Bàn Đầu",
          role: "maroon",
          x: 4.5 * T, y: 6.7 * T, dir: "up",
          talk: "Nghe bảo ở góc cuối bên phải giảng đường có ai để quên một quả cầu vật phẩm ẩn đấy!",
        },
        {
          id: "tired_toae_in",
          name: "Sinh viên Gục Bàn Môn Học",
          role: "tired_white",
          x: 12.2 * T, y: 6.7 * T, dir: "down", bubble: "...",
          talk: "Tuần sau thi kết thúc học phần rồi mà đề cương Toán Rời Rạc dài cả trăm trang... Đã vậy chiều nay còn hạn chót nộp bài thu hoạch điểm rèn luyện nữa, đầu óc quay cuồng quá...",
        },
      ],
    },

    // 5. GIẢNG ĐƯỜNG TÒA A & GÓC NHÀ ĂN MINI
    toa_a: {
      id: "toa_a",
      name: "Tòa A · Lớp Học & Góc Nhà Ăn",
      sub: "Phòng học phía Tây · Khu nghỉ trưa sinh viên",
      bgm: "lab",
      tint: "interiorWarm",
      cols: 16,
      rows: 13,
      floorStyle: "toa_a",
      wallTopColor: "#fef9c3",
      wallTrimColor: "#b45309",
      exitMat: { c: 7, r: 11, w: 2 },
      spawn: { x: 7.5 * T, y: 9.8 * T, dir: "up" },
      solids: [
        // Left Classroom Desks
        { x: 1.8 * T, y: 4.2 * T, w: 4.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
        { x: 1.8 * T, y: 6.4 * T, w: 4.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
        // Right Mini Dining Tables
        { x: 10.5 * T, y: 4.4 * T, w: 3.5 * T, h: 1.5 * T, kind: "dining_table" },
        { x: 10.5 * T, y: 7.4 * T, w: 3.5 * T, h: 1.5 * T, kind: "dining_table" },
        // Bookcase
        { x: 1.5 * T, y: 1.9 * T, w: 3.2 * T, h: 1.2 * T, kind: "bookshelf", info: "📗 BẢNG THÔNG BÁO TÒA A: Nhiệm vụ phụ — Hãy tìm vật phẩm ẩn trong phòng và rèn luyện đội hình ở bãi cỏ ven Nhà Xe!" },
      ],
      interactables: [
        {
          id: "item_ball_a",
          x: 14.2 * T, y: 3.0 * T, r: 30,
          isItemBall: true,
          collected: false,
          itemName: "2× Bóng Thu Phục (Campus Ball)",
          label: "Nhặt Vật Phẩm Ẩn",
          speaker: "Vật Phẩm Ẩn",
          role: "player",
          text: "✨ Tuyệt vời! Bạn tìm thấy [2× Bóng Thu Phục] trong góc Tòa A! Đã thêm vào Túi đồ.",
        },
      ],
      npcs: [
        {
          id: "sv_toa_a",
          name: "Sinh viên Ăn Trưa Tòa A",
          role: "navy",
          x: 11.4 * T, y: 6.0 * T, dir: "down",
          talk: "Cơm trưa Tòa A ngon bổ rẻ lắm! Mà bạn đã vào Nhà Điều Hành gặp Giáo Sư nhận Quái vật Khởi đầu chưa?",
        },
      ],
    },

    // 6. PHÒNG THI LẠI — NƠI BOSS MÔN HỌC DỊCH CHUYỂN SINH VIÊN KHI BỊ HỘI TỤ SÁT THƯƠNG (GPA 1.0/4.0!)
    retake_room: {
      id: "retake_room",
      name: "Phòng Thi Lại · Cải Thiện GPA",
      sub: "Khu Thi Bổ Túc · Toán Rời Rạc · Con Trỏ C++ · Giải Tích",
      bgm: "lab",
      tint: "interiorLab",
      cols: 16,
      rows: 13,
      floorStyle: "retake_hall",
      wallTopColor: "#cbd5e1",
      wallTrimColor: "#7f1d1d",
      exitMat: { c: 7, r: 11, w: 2 },
      spawn: { x: 7.5 * T, y: 8.6 * T, dir: "up" },
      solids: [
        // Proctor Desk at Front
        { x: 6.0 * T, y: 3.1 * T, w: 4.0 * T, h: 1.1 * T, kind: "desk_blue", label: "GIÁM THỊ" },
        // Retake Exam Desk Rows
        { x: 1.8 * T, y: 5.5 * T, w: 4.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
        { x: 9.7 * T, y: 5.5 * T, w: 4.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
        { x: 1.8 * T, y: 7.7 * T, w: 4.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
        { x: 9.7 * T, y: 7.7 * T, w: 4.5 * T, h: 1.0 * T, kind: "wood_desk_row" },
        { x: 1.4 * T, y: 2.0 * T, w: 2.8 * T, h: 1.1 * T, kind: "bookshelf", info: "📋 DANH SÁCH PHÒNG THI LẠI: Sinh viên GPA 1.0/4.0 bị triệu hồi bởi [MEGA GPA-OMEGA REAPER] do dính chiêu Hội Tụ Sát Thương mà chưa có Khiên NewsHub tổng hợp tín chỉ & đề cương!" },
      ],
      interactables: [],
      npcs: [
        {
          id: "proctor_retake",
          name: "Giám Thị Phòng Thi Lại",
          role: "prof",
          x: 7.5 * T, y: 2.2 * T, dir: "down",
          voiceType: "prof",
          talk: "Nghiêm túc làm bài! Em vừa bị Boss Môn Học tung [Hội Tụ Sát Thương] kéo tụt xuống GPA 1.0/4.0 và dịch chuyển thẳng vào Phòng Thi Lại đấy! Nói chuyện với Chị Tiền Bối Áo Đỏ cạnh cửa để lấy lại phong độ nhé!",
        },
        {
          id: "mentor_girl_retake",
          name: "Chị Tiền Bối HCMUS (Áo Polo Đỏ)",
          role: "girl_maroon",
          x: 10.6 * T, y: 9.4 * T, dir: "left",
          bubble: "!",
          talk: "Ôi bạn vừa bị Boss Môn Học đá vào Phòng Thi Lại hả? Để mình bật NewsHub tổng hợp tín chỉ & đề cương môn học rồi đưa bạn ra tái đấu lấy 4.00 GPA nhé!",
        },
        {
          id: "tired_retake_1",
          name: "Sinh viên Rớt Con Trỏ C++",
          role: "tired_white",
          x: 3.2 * T, y: 6.4 * T, dir: "up", bubble: "...",
          talk: "Mình vừa bị tia Laser Con Trỏ Tối Thượng (Advanced Pointers) bắn xuyên qua rồi... Segmentation Fault bay luôn GPA...",
        },
        {
          id: "tired_retake_2",
          name: "Sinh viên Ám Ảnh Sơ Đồ Hasse",
          role: "tired_navy",
          x: 11.4 * T, y: 6.4 * T, dir: "up", bubble: "...",
          talk: "Tam giác Sơ đồ Hasse với Dãy số Hội tụ của Boss Môn Học ghê quá... Lần này phải có tấm khiên NewsHub tổng hợp tín chỉ mới đỡ nổi...",
        },
      ],
    },
  };

  // Render any Interior Room with rich 2.5D lighting, floorboards/tiles, furniture & exit mat!
  function renderInterior(ctx, viewW, viewH, room, player, npcs, fxParticles, time, camOffset, healFlash = 0) {
    const W = room.cols * T;
    const H = room.rows * T;

    // Dark cozy letterbox backdrop around smaller rooms
    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, viewW, viewH);

    // Center room cleanly if smaller than viewport, else follow smooth camera
    const ox = W < viewW ? Math.round((viewW - W) / 2) : camOffset.ox;
    const oy = H < viewH ? Math.round((viewH - H) / 2) : camOffset.oy;

    ctx.save();
    ctx.translate(ox, oy);

    // 1. Interior Floor Style
    for (let r = 2; r < room.rows - 1; r++) {
      for (let c = 1; c < room.cols - 1; c++) {
        const x = c * T;
        const y = r * T;
        if (room.floorStyle === "gym_court") {
          // Exact Golden-Orange Polished Basketball Court from User's Photo!
          ctx.fillStyle = (c + r) % 2 === 0 ? "#ea9a38" : "#e0902f";
          ctx.fillRect(x, y, T, T);
          ctx.fillStyle = "rgba(255,255,255,0.06)";
          ctx.fillRect(x, y + 6, T, 2);
        } else if (room.floorStyle === "lecture_hall") {
          // Bright Cream Center Aisle + Stepped Wood Floor on Left/Right!
          const isAisle = c >= 7 && c <= 10;
          ctx.fillStyle = isAisle ? ((c + r) % 2 === 0 ? "#f1ece1" : "#e7e0d2") : ((c + r) % 2 === 0 ? "#d9b98c" : "#cfa977");
          ctx.fillRect(x, y, T, T);
        } else if (room.floorStyle === "center") {
          ctx.fillStyle = (c + r) % 2 === 0 ? "#f0fdf4" : "#e6f9ed";
          ctx.fillRect(x, y, T, T);
        } else if (room.floorStyle === "toa_a") {
          ctx.fillStyle = (c + r) % 2 === 0 ? "#fefce8" : "#f7f2d4";
          ctx.fillRect(x, y, T, T);
        } else if (room.floorStyle === "retake_hall") {
          ctx.fillStyle = (c + r) % 2 === 0 ? "#e2e8f0" : "#cbd5e1";
          ctx.fillRect(x, y, T, T);
        } else {
          // Modern Lab Grid Tiles
          ctx.fillStyle = (c + r) % 2 === 0 ? "#f1f5f9" : "#e8eef5";
          ctx.fillRect(x, y, T, T);
        }
        ctx.strokeStyle = "rgba(15, 23, 42, 0.05)";
        ctx.strokeRect(x, y, T, T);
      }
    }

    // Special Gym Court White Lines (matching real Nhà Thể Dục photo!)
    if (room.floorStyle === "gym_court") {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(4 * T, 4.6 * T, 12 * T, 8.8 * T);
      ctx.beginPath();
      ctx.moveTo(4 * T, 9 * T); ctx.lineTo(16 * T, 9 * T);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10 * T, 9 * T, 42, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Back Interior Wall (2 tiles high) + Side/Bottom Framing + Windows!
    ctx.fillStyle = room.wallTopColor;
    ctx.fillRect(T, 0, W - 2 * T, 2 * T);
    ctx.fillStyle = room.wallTrimColor;
    ctx.fillRect(T, 2 * T - 6, W - 2 * T, 6);
    // Side & Bottom Wall Framing
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, T, H);
    ctx.fillRect(W - T, 0, T, H);
    ctx.fillRect(0, H - T, W, T);
    ctx.fillRect(0, 0, W, 10);

    // Sunlit Windows along Top Wall (casting soft diagonal daylight onto the floor!)
    for (let wc = 2; wc < room.cols - 3; wc += 4) {
      if (room.id === "gym" || (room.id === "toa_e" && wc >= 5 && wc <= 12)) continue;
      ctx.fillStyle = "#334155";
      ctx.fillRect(wc * T, 14, 52, 30);
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(wc * T + 3, 17, 46, 24);
      ctx.fillStyle = "rgba(254, 249, 195, 0.14)";
      ctx.beginPath();
      ctx.moveTo(wc * T + 3, 2 * T);
      ctx.lineTo(wc * T + 49, 2 * T);
      ctx.lineTo(wc * T + 66, 4.2 * T);
      ctx.lineTo(wc * T + 18, 4.2 * T);
      ctx.closePath();
      ctx.fill();
    }

    // Chalkboard on North Wall of Lecture Hall (Tòa E / Tòa A / Phòng Thi Lại!)
    if (room.id === "toa_e" || room.id === "toa_a" || room.id === "retake_room") {
      const bx = room.id === "toa_e" ? 4.5 * T : room.id === "retake_room" ? 4.4 * T : 6.2 * T;
      const bw = room.id === "toa_e" ? 9 * T : room.id === "retake_room" ? 7.6 * T : 6.5 * T;
      ctx.fillStyle = room.id === "retake_room" ? "#450a0a" : "#78350f";
      ctx.fillRect(bx - 4, 14, bw + 8, 42);
      ctx.fillStyle = room.id === "retake_room" ? "#1e1b4b" : "#14532d";
      ctx.fillRect(bx, 18, bw, 34);
      ctx.fillStyle = room.id === "retake_room" ? "#fca5a5" : "rgba(255,255,255,0.85)";
      ctx.font = "800 9.5px 'Be Vietnam Pro', sans-serif";
      const txt =
        room.id === "toa_e"
          ? "TOÁN RỜI RẠC (MTH00045)  ·  P ⇒ Q  ·  G = (V, E)"
          : room.id === "retake_room"
            ? "🚨 PHÒNG THI LẠI · GPA 1.0/4.0 · CẢI THIỆN HỌC PHẦN"
            : "LỚP HỌC TÒA A · ĐH KHTN CS2";
      ctx.fillText(txt, bx + 10, 38);
    }

    // 3. Red Exit Welcome Mat (Thảm đỏ cửa ra!)
    const ex = room.exitMat.c * T;
    const ey = room.exitMat.r * T;
    const ew = room.exitMat.w * T;
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(ex, ey + 6, ew, 22);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(ex + 3, ey + 9, ew - 6, 16);
    ctx.fillStyle = "#fde047";
    ctx.font = "800 8.5px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("▼ LỐI RA", ex + ew / 2, ey + 20);
    ctx.textAlign = "left";

    // 4. Y-Sorted Furniture, Item Balls, NPCs & Player!
    const SC = window.HCMUSGame.SpritesChars;
    const drawList = [];

    for (const s of room.solids) {
      drawList.push({
        sortY: s.y + s.h,
        draw: () => drawFurniture(ctx, s, time, healFlash),
      });
    }

    for (const it of room.interactables) {
      if (it.isItemBall && !it.collected) {
        drawList.push({
          sortY: it.y + 12,
          draw: () => drawItemBall(ctx, it.x, it.y, time),
        });
      }
    }

    for (const n of npcs) {
      drawList.push({
        sortY: n.y + 26,
        draw: () => {
          SC.drawCharacter(ctx, n.x, n.y, T, n.role, n.dir, time, false, false);
          if (n.bubble) SC.drawBubble(ctx, n.x + 16, n.y, n.bubble, time);
        },
      });
    }

    drawList.push({
      sortY: player.y + 26,
      draw: () => {
        SC.drawCharacter(ctx, player.x, player.y, T, player.role || "player", player.dir, player.animTime, player.moving, player.sprinting);
        if (player.bubble && player.bubbleTimer > 0) SC.drawBubble(ctx, player.x + 16, player.y, player.bubble, time);
      },
    });

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const d of drawList) d.draw();

    // FX particles inside room
    for (const pt of fxParticles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function drawItemBall(ctx, cx, cy, time) {
    const bob = Math.sin(time * 4) * 1.5;
    ctx.fillStyle = "rgba(15,23,42,0.28)";
    ctx.beginPath(); ctx.ellipse(cx, cy + 9, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.arc(cx, cy + bob, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath(); ctx.arc(cx, cy + bob, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy + bob, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#0f172a"; ctx.fillRect(cx - 8, cy + bob - 1, 16, 2);
    ctx.fillStyle = "#fde047";
    ctx.beginPath(); ctx.arc(cx, cy + bob, 2.8, 0, Math.PI * 2); ctx.fill();
  }

  function drawFurniture(ctx, s, time, healFlash) {
    const { x, y, w, h, kind } = s;
    ctx.fillStyle = "rgba(15,23,42,0.18)";
    ctx.fillRect(x + 3, y + h - 2, w, 6);

    if (kind === "starter_table") {
      // High-tech Professor Table holding 3 Glowing Starter Capsules!
      ctx.fillStyle = "#1e293b"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      ctx.fillStyle = "#e2e8f0"; ctx.fillRect(x, y, w, h - 10);
      ctx.fillStyle = "#94a3b8"; ctx.fillRect(x, y + h - 10, w, 10);
      const colors = ["#ef4444", "#0284c7", "#22c55e"];
      colors.forEach((col, i) => {
        const bx = x + 28 + i * 44;
        const by = y + 18 + Math.sin(time * 4 + i) * 1.5;
        ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(bx, by + 2, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx, by, 9, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI); ctx.fill();
        ctx.fillStyle = "#0f172a"; ctx.fillRect(bx - 9, by - 1, 18, 2);
        ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fill();
      });
    } else if (kind === "computer_bank") {
      ctx.fillStyle = "#334155"; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(x + 8, y + 6, 42, 24);
      ctx.fillStyle = "#38bdf8"; ctx.fillRect(x + 11, y + 9, 36, 18);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(x + 62, y + 6, 52, 24);
      const wave = Math.sin(time * 6) * 4;
      ctx.fillStyle = "#22c55e"; ctx.fillRect(x + 66, y + 16 + wave * 0.4, 42, 4);
    } else if (kind === "heal_counter") {
      ctx.fillStyle = "#065f46"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      ctx.fillStyle = "#ecfdf5"; ctx.fillRect(x, y, w, h - 10);
      ctx.fillStyle = "#10b981"; ctx.fillRect(x, y + h - 10, w, 10);
      // Sparkling PokéCenter Healing Machine
      const glow = healFlash > 0 ? 0.95 : 0.45 + 0.2 * Math.sin(time * 5);
      ctx.fillStyle = "#1e293b"; ctx.fillRect(x + w / 2 - 28, y + 8, 56, 24);
      ctx.fillStyle = `rgba(56, 189, 248, ${glow})`;
      ctx.fillRect(x + w / 2 - 24, y + 12, 48, 16);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(x + w / 2 - 3, y + 14, 6, 12);
      ctx.fillRect(x + w / 2 - 6, y + 17, 12, 6);
    } else if (kind === "shop_counter") {
      ctx.fillStyle = "#78350f"; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#fef3c7"; ctx.fillRect(x + 4, y + 4, w - 8, h - 12);
      ctx.fillStyle = "#f59e0b"; ctx.fillRect(x + 10, y + 12, 18, 12);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(x + 36, y + 12, 18, 12);
      ctx.fillStyle = "#0284c7"; ctx.fillRect(x + 62, y + 12, 18, 12);
    } else if (kind === "bookshelf") {
      ctx.fillStyle = "#5c3a21"; ctx.fillRect(x, y, w, h);
      const bookCols = ["#ef4444", "#0284c7", "#22c55e", "#f59e0b", "#a855f7"];
      for (let bx = x + 6; bx < x + w - 10; bx += 11) {
        ctx.fillStyle = bookCols[(bx / 11 | 0) % bookCols.length];
        ctx.fillRect(bx, y + 6, 8, 14);
        ctx.fillStyle = bookCols[((bx / 11 | 0) + 2) % bookCols.length];
        ctx.fillRect(bx, y + 24, 8, 14);
      }
    } else if (kind === "bleacher_v" || kind === "bleacher_h") {
      // Exact Red & Blue Tiered Spectator Bleachers from User's Nhà Thể Dục Photo!
      ctx.fillStyle = "#cbd5e1"; ctx.fillRect(x, y, w, h);
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#dc2626" : "#2563eb";
        if (kind === "bleacher_v") {
          ctx.fillRect(x + 4 + i * ((w - 8) / steps), y + 4, (w - 14) / steps, h - 8);
        } else {
          ctx.fillRect(x + 4, y + 4 + i * ((h - 8) / steps), w - 8, (h - 12) / steps);
        }
      }
    } else if (kind === "podium_gym") {
      ctx.fillStyle = "#78350f"; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#f59e0b"; ctx.fillRect(x + 4, y + 4, w - 8, h - 10);
      ctx.fillStyle = "#fde047"; ctx.fillRect(x + 12, y + 8, w - 24, 6);
    } else if (kind === "hcmus_blue_table") {
      // Exact Royal-Blue HCMUS Draped Tables from User's Lecture Hall Photo!
      ctx.fillStyle = "#1e3a8a"; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#1d4ed8"; ctx.fillRect(x + 3, y + 3, w - 6, h - 8);
      ctx.fillStyle = "#93c5fd"; ctx.fillRect(x + w / 2 - 16, y + 10, 32, 6); // White/blue HCMUS crest emblem
    } else if (kind === "wood_podium") {
      ctx.fillStyle = "#78350f"; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#b45309"; ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      // Flowers on podium (exact photo detail!)
      ctx.fillStyle = "#22c55e"; ctx.fillRect(x + 6, y + 2, w - 12, 8);
      ctx.fillStyle = "#fde047"; ctx.fillRect(x + 10, y + 3, 6, 5);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(x + 22, y + 3, 6, 5);
    } else if (kind === "wood_desk_row" || kind === "dining_table") {
      ctx.fillStyle = "#78350f"; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = kind === "dining_table" ? "#f59e0b" : "#b45309";
      ctx.fillRect(x + 3, y + 3, w - 6, h - 9);
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(x + 5, y + 5, w - 10, 3);
    } else if (kind === "desk_blue") {
      ctx.fillStyle = "#1e3a8a"; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#eff6ff"; ctx.fillRect(x + 4, y + 4, w - 8, h - 10);
    } else if (kind === "plant") {
      ctx.fillStyle = "#9a3412"; ctx.fillRect(x + 6, y + 14, 16, 12);
      ctx.fillStyle = "#15803d"; ctx.beginPath(); ctx.arc(x + 14, y + 10, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.arc(x + 12, y + 7, 6, 0, Math.PI * 2); ctx.fill();
    }
  }

  function isInteriorBlocked(room, x, y, npcs) {
    const hx = x + 8;
    const hy = y + 18;
    const hw = 16;
    const hh = 12;
    const W = room.cols * T;
    const H = room.rows * T;

    // Walls (leave exit mat bottom strip walkable!)
    if (hx < T + 2 || hx + hw > W - T - 2 || hy < 2 * T - 2 || hy + hh > H - T + 2) {
      return true;
    }
    for (const s of room.solids) {
      if (hx < s.x + s.w && hx + hw > s.x && hy < s.y + s.h && hy + hh > s.y) return true;
    }
    for (const n of npcs) {
      if (hx < n.x + 24 && hx + hw > n.x + 8 && hy < n.y + 28 && hy + hh > n.y + 16) return true;
    }
    return false;
  }

  return { ROOMS, renderInterior, isInteriorBlocked };
})();
