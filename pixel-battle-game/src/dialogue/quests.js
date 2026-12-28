/* ==========================================================================
   HCMUS RPG — Phase 3: Branching RPG Dialogue System + Professor Quest Chain
   - Multi-page dialogue with Portrait, speaker badge, voice blips & Yes/No choices
   - 3 Core Quests with Professor + Side Quest + Quest Log [Q / Tab]
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.Quests = (() => {
  const QUEST_DEFS = {
    q1_starter: {
      id: "q1_starter",
      title: "Gặp Giáo Sư & Chọn Khoa Khởi Đầu",
      giver: "Giáo Sư Khoa Học Tự Nhiên",
      desc: "Bước vào Nhà Điều Hành, gặp Giáo Sư trong Phòng Lab để chọn Khoa học tập của bạn và nhận Linh thú Khởi đầu + Monsterdex + 5 Bóng Thu Phục.",
      reward: "Linh thú Khoa (Lv.5) + Monsterdex + 5× Bóng Thu Phục",
    },
    q2_park: {
      id: "q2_park",
      title: "Khảo sát Sinh thái Công viên E–F",
      giver: "Giáo Sư Khoa Học Tự Nhiên",
      desc: "Ra bãi cỏ cao ở Công viên Đài phun nước (giữa Tòa E và Tòa F) hoặc ven Nhà Xe để chiến đấu/thu phục ít nhất 1 quái vật hoang dã, sau đó quay về báo cáo Giáo Sư.",
      reward: "500 Xu Campus + 3× Siêu Bóng + Mở khóa Thách đấu Gym",
    },
    q3_gym: {
      id: "q3_gym",
      title: "Chinh phục Đấu trường Nhà Thể Dục (Gym)",
      giver: "Giáo Sư Khoa Học Tự Nhiên",
      desc: "Rèn luyện đội hình vững mạnh, tiến vào Nhà Thể Dục mái vòm phía Bắc đánh bại Thủ lĩnh Gym để giành Huy hiệu Tự Nhiên đầu tiên!",
      reward: "🏆 Huy hiệu Tự Nhiên (HCMUS Badge #1) + 1.000 Xu",
    },
    sq_treasures: {
      id: "sq_treasures",
      title: "[Phụ] Kho báu Giảng đường Tòa A & E/F",
      giver: "Sinh viên Tòa A / E",
      desc: "Tìm và nhặt 2 Quả cầu Vật phẩm ẩn nằm trong Giảng đường Tòa E/F và Tòa A.",
      reward: "Siêu Thuốc Hồi Máu + 2× Bóng Thu Phục",
    },
  };

  function createInitialState() {
    return {
      chosenFaculty: null,
      starterId: null,
      party: [],
      pcBox: [],
      defeatedTrainers: [],
      savedPos: null,
      bag: {
        campus_ball: 0,
        super_ball: 0,
        potion: 2,
        super_potion: 0,
        antidote: 2,
      },
      coins: 300,
      badges: [],
      dexSeen: [],
      dexCaught: [],
      wildDefeatedOrCaught: 0,
      itemsFound: [],
      gymDefeated: false,
      bossDrlDefeated: false,
      bossGpaDefeated: false,
      hasNewsHub: false,
      playerGender: "male",
      quests: {
        q1_starter: "active",   // active | ready | done
        q2_park: "locked",
        q3_gym: "locked",
        sq_treasures: "active",
      },
    };
  }

  function getActiveObjective(gs) {
    if (gs.quests.q1_starter === "active") return "NV1: Vào Nhà Điều Hành gặp Giáo Sư để chọn Khoa & nhận Linh thú Khởi đầu!";
    if (gs.quests.q2_park === "active") return `NV2: Ra bãi cỏ cao Công viên E–F đấu/bắt quái hoang dã (${gs.wildDefeatedOrCaught}/1)!`;
    if (gs.quests.q2_park === "ready") return "NV2: Quay về Phòng Lab Nhà Điều Hành báo cáo Giáo Sư nhận thưởng!";
    if (gs.quests.q3_gym === "active") return "NV3: Vào Nhà Thể Dục (phía Bắc) đánh bại Thủ lĩnh Gym nhận Huy hiệu!";
    if (!gs.bossDrlDefeated) return "🔥 SỰ KIỆN ĐẶC BIỆT: Ra cổng Nhà Điều Hành (hoặc hỏi Trợ lý) đối đầu Boss ĐRL-METAGOLEM!";
    if (!gs.bossGpaDefeated) return "⏰ KHẨN CẤP: Trễ giờ Toán Rời Rạc! Chạy ngay lên Tòa F đối đầu Boss GPA-PHANTOM REAPER!";
    return "🏆 CHIẾN THẦN KHTN! Đã chinh phục Gym + 2 Boss ĐRL/GPA! Tự do khám phá & hoàn thiện 16/16 Monsterdex!";
  }

  return { QUEST_DEFS, createInitialState, getActiveObjective };
})();
