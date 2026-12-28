/* ==========================================================================
   HCMUS RPG — Phase 4 Complete Main Loop
   - Overworld + 5 Interiors + 10-Faculty Starter Picker + Professor Quest Chain
   - Wild Tall-Grass Encounters by Habitat (Park E-F / Parking / Academic)
   - Gym Trainers & Gym Leader (Huy hiệu Tự Nhiên)
   - Story & Quick-Challenge Boss 1 (DRL-METAGOLEM -> MEGA DRL-TITAN X)
     & Boss 2 (GPA-PHANTOM REAPER)
   - Canteen Shop, Party Manager [T], Monsterdex [X], Full Save/Reset
   ========================================================================== */
(() => {
  const G = window.HCMUSGame;
  const World = G.WorldMap;
  const Interiors = G.Interiors;
  const Physics = G.Physics;
  const Camera = G.Camera;
  const Renderer = G.Renderer;
  const Audio = G.AudioManager;
  const UI = G.UI;
  const SC = G.SpritesChars;
  const MD = G.MonsterData;
  const Quests = G.Quests;
  const Dialogue = G.DialogueSystem;
  const Battle = G.BattleSystem;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const miniCanvas = document.getElementById("minimapCanvas");
  const miniCtx = miniCanvas.getContext("2d");
  const fullMapCanvas = document.getElementById("fullMapCanvas");
  const fullMapCtx = fullMapCanvas.getContext("2d");

  const VIEW_W = 600;
  const VIEW_H = 390;
  const SAVE_KEY = "hcmus_rpg_save_v1";

  // ---------- Persistent RPG State ----------
  let gameState = loadSave();

  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (raw && raw.quests && Array.isArray(raw.party)) {
        const base = Quests.createInitialState();
        const merged = {
          ...base,
          ...raw,
          bag: { ...base.bag, ...(raw.bag || {}) },
          quests: { ...base.quests, ...(raw.quests || {}) },
          pcBox: Array.isArray(raw.pcBox) ? raw.pcBox : [],
          defeatedTrainers: Array.isArray(raw.defeatedTrainers) ? raw.defeatedTrainers : [],
          hasNewsHub: raw.hasNewsHub !== undefined ? Boolean(raw.hasNewsHub) : false,
          playerGender: raw.playerGender === "female" ? "female" : "male",
        };
        // Auto-migrate legacy bytefox -> official Steel/Electric FIT-BOT (fit@hcmus)!
        if (merged.starterId === "bytefox") merged.starterId = "fitbot";
        merged.dexSeen = merged.dexSeen.map((id) => (id === "bytefox" ? "fitbot" : id));
        merged.dexCaught = merged.dexCaught.map((id) => (id === "bytefox" ? "fitbot" : id));
        merged.party = merged.party.map((m) => (m.speciesId === "bytefox" ? MD.createInstance("fitbot", m.level || 5) : m));
        merged.pcBox = merged.pcBox.map((m) => (m.speciesId === "bytefox" ? MD.createInstance("fitbot", m.level || 5) : m));
        return merged;
      }
    } catch (_) {}
    return Quests.createInitialState();
  }

  // Restore collected interior item balls from save
  Object.values(Interiors.ROOMS).forEach((rm) => {
    rm.interactables.forEach((it) => {
      if (it.isItemBall && gameState.itemsFound.includes(it.id)) it.collected = true;
    });
  });

  // ---------- Scene & Entity State ----------
  let activeRoom = null;
  let outdoorReturn = { x: World.spawn.x, y: World.spawn.y, dir: "down" };
  let warpCooldown = 0;
  let healFlashTimer = 0;
  let wildGrassSteps = 0;
  let ambushCooldown = 0;

  const player = {
    id: "player",
    role: gameState.playerGender === "female" ? "girl_maroon" : "player",
    x: World.spawn.x,
    y: World.spawn.y,
    dir: World.spawn.dir,
    animTime: 0,
    moving: false,
    sprinting: false,
    stepAccum: 0,
    dustAccum: 0,
    bubble: null,
    bubbleTimer: 0,
  };

  // Restore saved player location / active room cleanly
  if (gameState.savedPos) {
    const sp = gameState.savedPos;
    if (sp.roomId && Interiors.ROOMS[sp.roomId]) {
      activeRoom = Interiors.ROOMS[sp.roomId];
      player.x = sp.x;
      player.y = sp.y;
      player.dir = sp.dir || "down";
      if (sp.outdoorReturn) outdoorReturn = sp.outdoorReturn;
      document.getElementById("minimapCard").classList.add("hidden");
    } else if (typeof sp.x === "number" && typeof sp.y === "number") {
      player.x = Math.max(32, Math.min(World.WIDTH - 64, sp.x));
      player.y = Math.max(32, Math.min(World.HEIGHT - 64, sp.y));
      player.dir = sp.dir || "up";
    }
  }

  function persistSave() {
    gameState.savedPos = {
      x: Math.round(player.x),
      y: Math.round(player.y),
      dir: player.dir,
      roomId: activeRoom ? activeRoom.id : null,
      outdoorReturn,
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(gameState));
    } catch (_) {}
    UI.syncTrainerHud(gameState);
    syncDynamicNpcIcons();
  }

  function resetSaveAndReload() {
    try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
    window.location.reload();
  }

  const outdoorNpcs = World.NPCS.map((n) => ({
    ...n,
    patrolIdx: 0,
    pauseTimer: 1.5 + Math.random() * 2,
    moving: false,
  }));

  const fxParticles = [];
  const rustleMap = new Map();
  const keys = new Set();
  const touchDir = { active: null };
  let bufferedInteract = 0;

  let currentZone = null;
  let lastTileCoord = "";
  let totalTime = 0;
  let lastTimestamp = performance.now();
  let audioUnlocked = false;

  const transition = { active: true, type: "iris", alpha: 1.0, dir: -1, speed: 1.8, onMid: null };

  function triggerTransition(type = "iris", onMid = null, speed = 2.8) {
    transition.active = true;
    transition.type = type;
    transition.dir = 1;
    transition.alpha = 0;
    transition.speed = speed;
    transition.onMid = onMid;
  }

  function unlockAudioOnce() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    Audio.ensureContext();
    Audio.crossfadeBgm(activeRoom ? activeRoom.bgm : "overworld");
  }

  function spawnParticles(x, y, colors, count = 6, speed = 42, size = 3) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 12 + Math.random() * speed;
      fxParticles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        size,
        color: colors[i % colors.length],
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  function healEntireParty() {
    gameState.party.forEach((m) => {
      m.hp = m.maxHp;
      m.hpCap = m.maxHp;
      m.status = null;
      m.shield = false;
      m.moves.forEach((mv) => { mv.curPp = mv.pp; });
    });
  }

  // ---------- Dynamic Quest Icons (! / ?) Above NPCs ----------
  function syncDynamicNpcIcons() {
    const assistOut = outdoorNpcs.find((n) => n.id === "assist_ndh");
    if (assistOut) {
      if (gameState.quests.q1_starter === "active") assistOut.bubble = "!";
      else if (gameState.gymDefeated && !gameState.bossDrlDefeated) assistOut.bubble = "!";
      else assistOut.bubble = null;
    }

    const profLab = Interiors.ROOMS.lab_ndh.npcs.find((n) => n.id === "prof_lab");
    if (profLab) {
      if (gameState.quests.q1_starter === "active") profLab.bubble = "!";
      else if (gameState.quests.q2_park === "ready") profLab.bubble = "?";
      else profLab.bubble = null;
    }

    const gymLeader = Interiors.ROOMS.gym.npcs.find((n) => n.id === "gym_leader");
    if (gymLeader) {
      gymLeader.bubble = gameState.quests.q3_gym === "active" ? "!" : null;
    }

    const mathProf = Interiors.ROOMS.toa_e.npcs.find((n) => n.id === "prof_math_in");
    if (mathProf) {
      mathProf.bubble = gameState.bossDrlDefeated && !gameState.bossGpaDefeated ? "!" : null;
    }
  }

  // ---------- Launch Battles (Wild / Gym / Bosses) + Safe Defeat Recovery ----------
  function restoreBgmAfterBattle() {
    Audio.crossfadeBgm(activeRoom ? activeRoom.bgm : "overworld");
  }

  function handleBattleDefeatRecovery() {
    healEntireParty();
    const nvhRoom = Interiors.ROOMS.nvh_center;
    const nvhBuilding = World.BUILDINGS.find((b) => b.id === "nvh");
    if (nvhBuilding) outdoorReturn = { x: nvhBuilding.door.x - 16, y: nvhBuilding.door.y + 8, dir: "down" };
    activeRoom = nvhRoom;
    player.x = 8.5 * World.TILE;
    player.y = 6.2 * World.TILE;
    player.dir = "up";
    healFlashTimer = 1.6;
    warpCooldown = 0.6;
    document.getElementById("minimapCard").classList.add("hidden");
    Camera.snap(player.x + 16, player.y + 16, VIEW_W, VIEW_H, nvhRoom.cols * World.TILE, nvhRoom.rows * World.TILE);
    Audio.crossfadeBgm("center");
    Audio.sfx.healJingle();
    persistSave();
    Dialogue.start([{ speaker: "Cô Y Tá Campus", role: "nurse", text: "💚 Đừng lo lắng! Cô đã hồi phục 100% HP & PP cho toàn bộ đội hình của bạn tại Nhà Văn Hóa Sinh Viên rồi. Hãy nâng cấp thêm ở Công viên E–F hoặc ghé Căn-tin mua thêm vật phẩm nhé!" }]);
  }

  function togglePlayerGender() {
    gameState.playerGender = gameState.playerGender === "female" ? "male" : "female";
    player.role = gameState.playerGender === "female" ? "girl_maroon" : "player";
    SC.drawPortrait(document.getElementById("portraitCanvas").getContext("2d"), player.role);
    persistSave();
    UI.setPassiveHint(
      gameState.playerGender === "female"
        ? "👩 Đã đổi sang Nữ Sinh Viên HCMUS mặc Áo Polo Đỏ Đô (áp dụng cho cả Campus, Trận đấu & Cutscene)!"
        : "👤 Đã đổi sang Nam Sinh Viên HCMUS mặc Áo Polo Trắng phối vai Xanh Navy!"
    );
  }

  // ---------- Teleport to PHÒNG THI LẠI (when Boss 2 Mega pierces w/ Hội Tụ Sát Thương!) ----------
  function teleportToRetakeRoom() {
    healEntireParty();
    const retakeRoom = Interiors.ROOMS.retake_room;
    const toaF = World.BUILDINGS.find((b) => b.id === "toa_f") || World.BUILDINGS.find((b) => b.id === "toa_e");
    if (toaF && toaF.door) outdoorReturn = { x: toaF.door.x - 16, y: toaF.door.y + 8, dir: "down" };
    activeRoom = retakeRoom;
    player.x = retakeRoom.spawn.x;
    player.y = retakeRoom.spawn.y;
    player.dir = "up";
    warpCooldown = 0.6;
    document.getElementById("minimapCard").classList.add("hidden");
    Camera.snap(player.x + 16, player.y + 16, VIEW_W, VIEW_H, retakeRoom.cols * World.TILE, retakeRoom.rows * World.TILE);
    UI.showZoneBanner(retakeRoom.name, retakeRoom.sub);
    persistSave();
    // Chị Tiền Bối HCMUS (Áo Polo Đỏ Đô!) steps up in RPG Chatbox to introduce & equip NewsHub!
    startMentorNewsHubSequence("gpa_phantom");
  }

  // ---------- Post-Defeat HCMUS Mentor RPG Chatbox Sequence (Male Áo Trắng / Female Áo Polo Đỏ!) ----------
  function startMentorNewsHubSequence(bossId) {
    healEntireParty();
    persistSave();
    Audio.crossfadeBgm("lab");
    const isDrl = bossId !== "gpa_phantom";
    const mentorVariant = isDrl ? "male" : "girl";
    const mentorSpeaker = isDrl ? "Tiền bối ĐH KHTN · HCMUS" : "Chị Tiền Bối HCMUS (Áo Polo Đỏ)";
    const mentorRole = isDrl ? "mentor" : "mentor_girl";
    UI.openMentorStage(mentorVariant);

    const firstUnlock = !gameState.hasNewsHub;
    const pages = isDrl
      ? (firstUnlock
        ? [
            {
              speaker: mentorSpeaker, role: mentorRole, voiceType: "npc",
              text: "Này, đứng dậy đi! Hồi mới vào Tự Nhiên, mình cũng từng bị cuốn Cổ Thư Quy Chế trói chặt rồi lãnh trọn cú '0 ĐRL' đau điếng y hệt bạn vậy...",
            },
            {
              speaker: mentorSpeaker, role: mentorRole, voiceType: "npc",
              text: "Thông báo học vụ, bài thu hoạch SHCD, lịch thi hay các hoạt động cộng ĐRL cứ rải rác khắp Web trường, CTSV, Khảo thí, Fanpage Khoa rồi cả Email — tự canh bằng tay không bao giờ kịp đâu!",
            },
            {
              speaker: mentorSpeaker, role: mentorRole, voiceType: "npc",
              text: "Vì thế tụi mình tạo ra NewsHub HCMUS: tự động gom hết thông báo Trường · Khoa · Facebook · Mail về một nơi, lọc hạn chót bật pop-up nhắc sớm, kèm luôn CTĐT 10 Khoa và công cụ tính GPA/ĐRL!",
            },
            {
              speaker: mentorSpeaker, role: mentorRole, voiceType: "npc",
              text: "Mình vừa cài sẵn 📱 NewsHub lên điện thoại cho bạn rồi! Giờ bạn đã trang bị NewsHub trên người — hãy hồi phục sức lực và dùng 📱 NewsHub để phá xích, dội ngược cả 2 Quả cầu Thông tin vào Boss nhé!",
            },
          ]
        : [
            {
              speaker: mentorSpeaker, role: mentorRole, voiceType: "npc",
              text: "Đừng nản chí! Bạn đã cài sẵn 📱 NewsHub trên người rồi — chỉ cần bật 📱 NewsHub đúng lúc MEGA CODEX ĐRL-X gom 2 Quả cầu Thông tin là sẽ phá tan xiềng xích ngay!",
            },
            {
              speaker: mentorSpeaker, role: mentorRole, voiceType: "npc",
              text: "Mình đã hỗ trợ bạn hồi phục đầy đủ thể lực rồi. Bạn muốn tái đấu ngay bây giờ không?",
            },
          ])
      : [
          {
            speaker: mentorSpeaker, role: mentorRole, voiceType: "npc",
            text: "Trời ơi, bạn vừa bị Boss Môn Học giả vờ gục rồi bắn chiêu [Hội Tụ Sát Thương] kéo xuống GPA 1.0/4.0 và dịch chuyển thẳng vô Phòng Thi Lại luôn kìa!",
          },
          {
            speaker: mentorSpeaker, role: mentorRole, voiceType: "npc",
            text: "Con Trỏ Tối Thượng (Advanced Pointers), Sơ đồ Hasse Toán Rời Rạc, Đệ quy hay Tích phân suy rộng... nếu không nắm rõ chương trình đào tạo, số tín chỉ và đề cương môn học thì rất dễ dính bẫy lật kèo đó!",
          },
          {
            speaker: mentorSpeaker, role: mentorRole, voiceType: "npc",
            text: "Trong NewsHub HCMUS có hẳn Không gian Học tập tổng hợp đủ CTĐT 10 Khoa, tín chỉ từng học kỳ, công cụ tính GPA và tự động nhắc lịch thi từ Phòng Khảo thí!",
          },
          {
            speaker: mentorSpeaker, role: mentorRole, voiceType: "npc",
            text: "Chị đã cài sẵn 📱 NewsHub lên máy cho bạn rồi! Lần tái đấu này, tấm khiên NewsHub sẽ kịp thời tổng hợp tín chỉ & nội dung môn học chắn đứng [Hội Tụ Sát Thương] để kết liễu Boss lấy GPA 4.00 về!",
          },
        ];

    const equipAndProceed = (fn) => {
      const newlyEquipped = !gameState.hasNewsHub;
      gameState.hasNewsHub = true;
      healEntireParty();
      persistSave();
      UI.closeMentorStage();
      if (newlyEquipped) Audio.sfx.levelUp();
      fn();
    };

    Dialogue.start(pages, {
      choices: [
        {
          label: isDrl
            ? (firstUnlock ? "📱 Hồi phục & Trang bị NewsHub — Tái đấu Boss ĐRL ngay!" : "⚔️ Hồi phục & Tái đấu Boss ĐRL ngay! (Có NewsHub)")
            : "📱 Hồi phục & Trang bị NewsHub — Tái đấu Boss Môn Học lấy 4.00 GPA!",
          onSelect: () => equipAndProceed(() => (isDrl ? startBossDrlBattle() : startBossGpaBattle())),
        },
        {
          label: isDrl
            ? "🏥 Trang bị NewsHub & Về Nhà Văn Hóa SV nghỉ ngơi trước"
            : "📚 Trang bị NewsHub & Ở lại tham quan Phòng Thi Lại trước",
          onSelect: () => equipAndProceed(() => (isDrl ? handleBattleDefeatRecovery() : restoreBgmAfterBattle())),
        },
      ],
    });
  }

  function launchBattleWithWipe(battleOpts) {
    const isStudentBattle = battleOpts.playerMode === "student";
    if (!isStudentBattle && (!gameState.party.length || !gameState.party.some((m) => m.hp > 0))) {
      Dialogue.start([{ speaker: "Thông báo", role: player.role, text: "Bạn cần vào Nhà Điều Hành gặp Giáo Sư nhận Linh thú Khởi đầu trước khi chiến đấu hoang dã hoặc đấu Gym!" }]);
      return;
    }
    keys.clear();
    touchDir.active = null;
    const userOnEnd = battleOpts.onEnd;
    triggerTransition("battle_wipe", () => {
      Battle.start({
        ...battleOpts,
        gameState,
        onEnd: (res) => {
          persistSave();
          if (res.outcome === "lose") {
            if (res.teleportRetake) {
              teleportToRetakeRoom();
              return;
            }
            if (res.bossId === "drl_metagolem" || res.bossId === "gpa_phantom") {
              startMentorNewsHubSequence(res.bossId);
              return;
            }
            handleBattleDefeatRecovery();
            return;
          }
          transition.type = "fade";
          transition.alpha = 0.85;
          transition.dir = -1;
          transition.active = true;
          restoreBgmAfterBattle();
          if (userOnEnd) userOnEnd(res);
          persistSave();
        },
      });
    }, 3.6);
  }

  function triggerWildEncounter(tileType) {
    const leadLv = gameState.party[0] ? gameState.party[0].level : 5;
    let pool;
    let arena = "park";
    let title = "🌿 QUÁI HOANG DÃ · CÔNG VIÊN E–F";

    if (tileType === 3) {
      pool = ["leafsprite", "droplet", "leafsprite", "droplet", "florabio", "aqualily"];
      arena = "park";
      title = "🌿 QUÁI HOANG DÃ · CÔNG VIÊN ĐÀI PHUN NƯỚC";
    } else if (tileType === 4) {
      pool = ["sparkrat", "gearbug", "sparkrat", "gearbug", "voltchip"];
      arena = "parking";
      title = "⚡ QUÁI HOANG DÃ · VEN KHU NHÀ XE";
    } else {
      pool = ["algebrowl", "prismyx", "sparkrat", "leafsprite"];
      arena = "park";
      title = "✨ QUÁI HOANG DÃ · KHUÔN VIÊN GIẢNG ĐƯỜNG";
    }

    const spId = pool[Math.floor(Math.random() * pool.length)];
    const lvl = Math.max(3, Math.min(12, leadLv - 1 + Math.floor(Math.random() * 3)));
    const enemy = MD.createInstance(spId, lvl);

    player.bubble = "!";
    player.bubbleTimer = 0.7;

    launchBattleWithWipe({
      enemyParty: [enemy],
      title,
      arena,
      isWild: true,
      isBoss: false,
      onEnd: (res) => {
        if (res.outcome === "win") {
          gameState.wildDefeatedOrCaught += 1;
          if (gameState.quests.q2_park === "active" && gameState.wildDefeatedOrCaught >= 1) {
            gameState.quests.q2_park = "ready";
            Audio.sfx.levelUp();
            Dialogue.start([{
              speaker: "Nhiệm vụ Cập nhật!",
              role: "prof",
              voiceType: "prof",
              text: `🎉 Xuất sắc! Bạn đã ${res.caught ? "thu phục" : "đánh bại"} [${enemy.name}]! Hãy quay về Phòng Lab trong Nhà Điều Hành báo cáo Giáo Sư (dấu ? vàng) để nhận 500 Xu + 3× Siêu Bóng nhé!`,
            }]);
          }
        }
      },
    });
  }

  function startBossDrlBattle() {
    const boss = MD.createInstance("drl_metagolem", 10);
    boss.maxHp = 180;
    boss.hp = 180;
    boss.hpCap = 180;
    boss.atk = 46;
    boss.def = 44;
    launchBattleWithWipe({
      enemyParty: [boss],
      title: "📖 BOSS 1: GRIMOIRE ĐRL-1962 (HỆ MYSTIC)",
      arena: "boss_drl",
      isWild: false,
      isBoss: true,
      allowRetreat: true,
      playerMode: "student",
      studentType: "drl",
      rewardCoins: 1000,
      introText: "📖 Cuốn Cổ Thư Quy Chế [GRIMOIRE ĐRL-1962] (Hệ Mystic) mở toang ngay Cổng Nhà Điều Hành! Hàng loạt quy định, thông báo & hạn nộp đang ập đến!",
      onEnd: (res) => {
        ambushCooldown = 5;
        if (res.outcome === "win") {
          const firstClear = !gameState.bossDrlDefeated;
          gameState.bossDrlDefeated = true;
          if (!gameState.dexSeen.includes("drl_metagolem")) gameState.dexSeen.push("drl_metagolem");
          if (!gameState.dexCaught.includes("drl_metagolem")) gameState.dexCaught.push("drl_metagolem");
          Audio.sfx.levelUp();
          Dialogue.start([
            {
              speaker: "Chiến thắng Boss Sổ Quy Chế ĐRL!",
              role: "player",
              text: firstClear
                ? "🔥 PHI THƯỜNG! Bạn đã đánh bại cuốn Cổ Thư [MEGA CODEX ĐRL-X] và bảo toàn thành công Bảng Điểm Rèn Luyện (+1.000 Xu Campus)!"
                : "🔥 Bạn lại một lần nữa chinh phục cuốn sách huyền bí [MEGA CODEX ĐRL-X] (+1.000 Xu Campus)!",
            },
            {
              speaker: "⚠️ THÔNG BÁO KHẨN!",
              role: "prof",
              voiceType: "prof",
              text: "⏰ ÔI KHÔNG! ĐÃ TRỄ GIỜ HỌC MÔN TOÁN RỜI RẠC (MTH00045) TẠI TÒA F RỒI! Hãy chạy ngay lên Tòa F (phía Đông Công viên Đài phun nước) — Boss Quái vật Môn học đang phục kích trên đường!",
            },
          ]);
        }
      },
    });
  }

  function startBossGpaBattle() {
    const boss = MD.createInstance("gpa_phantom", 10);
    boss.maxHp = 140;
    boss.hp = 140;
    boss.hpCap = 140;
    launchBattleWithWipe({
      enemyParty: [boss],
      title: "👻 BOSS 2: QUÁI VẬT MÔN HỌC (SINH VIÊN TRỰC TIẾP ĐẤU!)",
      arena: "boss_gpa",
      isWild: false,
      isBoss: true,
      allowRetreat: true,
      playerMode: "student",
      studentType: "gpa",
      rewardCoins: 1200,
      introText: "👻 Màn sương tím ập xuống lối chạy tới Tòa F! GPA-PHANTOM REAPER vung lưỡi hái Toán Rời Rạc & Deadline 23:59 — Chính Sinh viên HCMUS trực tiếp chiến đấu bảo vệ GPA 4.00!",
      onEnd: (res) => {
        ambushCooldown = 5;
        if (res.outcome === "win") {
          gameState.bossGpaDefeated = true;
          if (!gameState.dexSeen.includes("gpa_phantom")) gameState.dexSeen.push("gpa_phantom");
          if (!gameState.dexCaught.includes("gpa_phantom")) gameState.dexCaught.push("gpa_phantom");
          if (!gameState.badges.includes("Chiến Thần KHTN")) gameState.badges.push("Chiến Thần KHTN");
          Audio.sfx.victory();
          Dialogue.start([
            {
              speaker: "🏆 HOÀN THÀNH ĐẠI CHIẾN KHTN!",
              role: "prof",
              voiceType: "prof",
              text: "🎉 PHI THƯỜNG! Chính bạn đã tự mình hạ gục cả MEGA DRL-TITAN X lẫn GPA-PHANTOM REAPER, giành danh hiệu [Chiến Thần KHTN] + 1.200 Xu! Giờ bạn có thể tự do khám phá trường & sưu tầm 16/16 Monsterdex [X]!",
            },
          ]);
        }
      },
    });
  }

  // ---------- Professor Quest & Faculty Starter Picker Logic ----------
  function handlePickStarter(speciesId) {
    const sp = MD.SPECIES[speciesId];
    if (!sp) return;
    const isFirstPick = !gameState.starterId;
    const prevLeadLvl = gameState.party[0] ? gameState.party[0].level : 5;
    const mon = MD.createInstance(speciesId, Math.max(5, prevLeadLvl));
    gameState.chosenFaculty = sp.facultyKey;
    gameState.starterId = sp.id;
    if (gameState.party.length > 0) gameState.party[0] = mon;
    else gameState.party = [mon];
    gameState.bag.campus_ball = Math.max(gameState.bag.campus_ball, 5);
    gameState.bag.potion = Math.max(gameState.bag.potion, 3);
    if (!gameState.dexSeen.includes(sp.id)) gameState.dexSeen.push(sp.id);
    if (!gameState.dexCaught.includes(sp.id)) gameState.dexCaught.push(sp.id);
    gameState.quests.q1_starter = "done";
    if (gameState.quests.q2_park === "locked") gameState.quests.q2_park = "active";
    persistSave();

    Audio.sfx.levelUp();
    player.bubble = "♥";
    player.bubbleTimer = 1.6;
    spawnParticles(player.x + 16, player.y + 8, ["#fde047", "#38bdf8", "#4ade80", "#f472b6"], 22, 60, 4);

    if (!isFirstPick) {
      Dialogue.start([{
        speaker: "Giáo Sư Khoa Học Tự Nhiên",
        role: "prof",
        voiceType: "prof",
        text: `Đã cập nhật! Bạn vừa đổi sang đại diện ${sp.facultyName} cùng Linh thú [${sp.name}] (Lv.${mon.level})!`,
      }]);
      return;
    }

    Dialogue.start([
      {
        speaker: "Giáo Sư Khoa Học Tự Nhiên",
        role: "prof",
        voiceType: "prof",
        text: `Xuất sắc! Bạn đã chọn đồng hành cùng [${sp.name}] đại diện cho ${sp.facultyName}!`,
      },
      {
        speaker: "Giáo Sư Khoa Học Tự Nhiên",
        role: "prof",
        voiceType: "prof",
        text: "Ta tặng bạn Từ điển Quái vật Monsterdex [X], 5× Bóng Thu Phục và 3× Trà Sữa Hồi Máu. Bạn có thể bấm [T] quản lý Đội hình hoặc [Q] xem Nhiệm vụ!",
      },
      {
        speaker: "Giáo Sư Khoa Học Tự Nhiên",
        role: "prof",
        voiceType: "prof",
        text: "Nhiệm vụ 2: Hãy ra bãi cỏ cao ở Công viên Đài phun nước giữa Tòa E và Tòa F để chiến đấu hoặc ném Bóng thu phục quái hoang dã, rồi quay về báo cáo ta nhé!",
      },
    ]);
  }

  function talkToProfessor() {
    if (gameState.quests.q1_starter === "active") {
      Dialogue.start(
        [
          {
            speaker: "Giáo Sư Khoa Học Tự Nhiên",
            role: "prof",
            voiceType: "prof",
            text: "Chào mừng Tân sinh viên áo trắng KHTN đến với Phòng Thí Nghiệm tại Nhà Điều Hành Cơ sở 2!",
          },
          {
            speaker: "Giáo Sư Khoa Học Tự Nhiên",
            role: "prof",
            voiceType: "prof",
            text: "Mỗi Khoa trong 10 Khoa của trường ĐH Khoa học Tự nhiên đều có một Linh thú đồng hành mang bản sắc khoa học riêng. Bạn đã sẵn sàng chọn Khoa của mình chưa?",
          },
        ],
        {
          choices: [
            { label: "🎓 Mở danh sách 10 Khoa & Chọn Linh thú Khởi đầu!", onSelect: () => UI.openStarterPicker(handlePickStarter) },
            { label: "👀 Để em tham quan Phòng Lab thêm một chút", onSelect: () => {} },
          ],
        }
      );
    } else if (gameState.quests.q2_park === "ready") {
      gameState.quests.q2_park = "done";
      gameState.quests.q3_gym = "active";
      gameState.coins += 500;
      gameState.bag.super_ball += 3;
      persistSave();
      Audio.sfx.levelUp();
      Dialogue.start([
        {
          speaker: "Giáo Sư Khoa Học Tự Nhiên",
          role: "prof",
          voiceType: "prof",
          text: "Tuyệt vời! Em đã hoàn thành xuất sắc khảo sát sinh thái tại Công viên Đài phun nước!",
        },
        {
          speaker: "Giáo Sư Khoa Học Tự Nhiên",
          role: "prof",
          voiceType: "prof",
          text: "Nhận ngay phần thưởng 500 Xu Campus + 3× Siêu Bóng! Nhiệm vụ 3 đã mở: Hãy tiến lên phía Bắc vào Nhà Thể Dục (Gym) đánh bại Thủ lĩnh để giành Huy hiệu Tự Nhiên!",
        },
      ]);
    } else {
      const sp = MD.SPECIES[gameState.starterId];
      Dialogue.start(
        [{
          speaker: "Giáo Sư Khoa Học Tự Nhiên",
          role: "prof",
          voiceType: "prof",
          text: `Linh thú [${sp ? sp.name : "Khởi đầu"}] của ${sp ? sp.facultyName : "bạn"} đang rất sung sức! Monsterdex của bạn đã thu phục ${gameState.dexCaught.length}/16 loài.`,
        }],
        {
          choices: [
            { label: "🔄 Xem / Đổi Khoa & Linh thú Khởi đầu", onSelect: () => UI.openStarterPicker(handlePickStarter) },
            { label: "📖 Mở Từ điển Quái vật [X]", onSelect: () => UI.toggleDexModal(gameState) },
            { label: "📜 Xem Nhật ký Nhiệm vụ [Q]", onSelect: () => UI.toggleQuestModal(gameState) },
            { label: "👋 Cảm ơn Giáo Sư!", onSelect: () => {} },
          ],
        }
      );
    }
  }

  function talkToNurse() {
    Dialogue.start(
      [{
        speaker: "Cô Y Tá Campus",
        role: "nurse",
        voiceType: "npc",
        text: "Chào mừng đến Trung tâm Hồi phục Nhà Văn Hóa Sinh Viên! Bạn có muốn mình hồi phục toàn bộ HP & PP cho đội hình hoàn toàn miễn phí không?",
      }],
      {
        choices: [
          {
            label: "💚 Có! Hồi phục toàn bộ đội hình ngay",
            onSelect: () => {
              healFlashTimer = 1.5;
              Audio.sfx.healJingle();
              healEntireParty();
              persistSave();
              player.bubble = "♥";
              player.bubbleTimer = 1.4;
              const nurse = Interiors.ROOMS.nvh_center.npcs.find((n) => n.id === "nurse_nvh");
              if (nurse) spawnParticles(nurse.x + 16, nurse.y - 8, ["#38bdf8", "#4ade80", "#fde047"], 18, 52, 3);
              Dialogue.start([{ speaker: "Cô Y Tá Campus", role: "nurse", text: "✨ Xong rồi! Toàn bộ Linh thú trong đội hình đã khỏe mạnh 100% HP & PP. Chúc bạn học tốt!" }]);
            },
          },
          { label: "Chưa cần, cảm ơn cô!", onSelect: () => {} },
        ],
      }
    );
  }

  function talkToShop() {
    Dialogue.start(
      [{
        speaker: "Nhân Viên Căn-tin",
        role: "shop",
        voiceType: "npc",
        text: `Chào bạn! Bạn hiện có ${gameState.coins} Xu Campus. Căn-tin đang sẵn hàng Bóng Thu Phục, Siêu Bóng, Trà Sữa & Thuốc giải độc!`,
      }],
      {
        choices: [
          { label: "🛒 Mở Cửa hàng Căn-tin", onSelect: () => UI.openShopModal(gameState) },
          { label: "Để sau nhé!", onSelect: () => {} },
        ],
      }
    );
  }

  function talkToGymNpc(npc) {
    if (!gameState.party.length) {
      Dialogue.start([{ speaker: npc.name, role: npc.role, text: "Bạn chưa có Linh thú! Hãy ghé Nhà Điều Hành gặp Giáo Sư chọn Khoa Khởi đầu rồi quay lại đấu trường nhé!" }]);
      return;
    }

    if (npc.id === "gym_trainer_1") {
      const done = gameState.defeatedTrainers.includes("gym_trainer_1");
      Dialogue.start(
        [{ speaker: npc.name, role: npc.role, text: done ? "Trận trước bạn đánh quá đỉnh! Muốn đấu giao hữu thêm một ván khởi động nữa không?" : "Dừng lại! Muốn gặp Thủ lĩnh Nhà Thể Dục, trước hết hãy vượt qua bài khởi động của mình đã!" }],
        {
          choices: [
            {
              label: "⚔️ Nhận lời thách đấu! (Lv.5)",
              onSelect: () => launchBattleWithWipe({
                enemyParty: [MD.createInstance("sparkrat", 5), MD.createInstance("leafsprite", 5)],
                title: "🏟️ GYM TRAINER #1 · KHỞI ĐỘNG THỂ CHẤT",
                arena: "gym",
                isWild: false,
                rewardCoins: 220,
                onEnd: (res) => {
                  if (res.outcome === "win" && !gameState.defeatedTrainers.includes("gym_trainer_1")) {
                    gameState.defeatedTrainers.push("gym_trainer_1");
                  }
                },
              }),
            },
            { label: "Để mình chuẩn bị thêm", onSelect: () => {} },
          ],
        }
      );
    } else if (npc.id === "gym_trainer_2") {
      const done = gameState.defeatedTrainers.includes("gym_trainer_2");
      Dialogue.start(
        [{ speaker: npc.name, role: npc.role, text: done ? "Đội hình của bạn đã sẵn sàng gặp Thủ lĩnh rồi! Hay muốn đấu lại với mình?" : "Mình là chặng gác cổng cuối cùng trước Thủ lĩnh! Hãy thử sức với cặp linh thú hệ Thép & Nước của mình!" }],
        {
          choices: [
            {
              label: "⚔️ Thách đấu Trainer #2! (Lv.6)",
              onSelect: () => launchBattleWithWipe({
                enemyParty: [MD.createInstance("gearbug", 6), MD.createInstance("droplet", 6)],
                title: "🏟️ GYM TRAINER #2 · ĐẤU TRƯỜNG CS2",
                arena: "gym",
                isWild: false,
                rewardCoins: 260,
                onEnd: (res) => {
                  if (res.outcome === "win" && !gameState.defeatedTrainers.includes("gym_trainer_2")) {
                    gameState.defeatedTrainers.push("gym_trainer_2");
                  }
                },
              }),
            },
            { label: "Để sau nhé", onSelect: () => {} },
          ],
        }
      );
    } else if (npc.id === "gym_leader") {
      Dialogue.start(
        [{
          speaker: npc.name,
          role: "gym",
          text: gameState.gymDefeated
            ? "Chào nhà vô địch mang Huy hiệu Tự Nhiên! Bạn muốn tái đấu giao hữu trên sàn gỗ Nhà Thể Dục không?"
            : "Chào Tân sinh viên áo trắng KHTN! Ta là Thủ lĩnh Nhà Thể Dục Cơ sở 2! Hãy dốc toàn lực để giành lấy [Huy hiệu Tự Nhiên] đầu tiên!",
        }],
        {
          choices: [
            {
              label: "🏆 THÁCH ĐẤU THỦ LĨNH NHÀ THỂ DỤC! (Lv.7–8)",
              onSelect: () => launchBattleWithWipe({
                enemyParty: [MD.createInstance("crystalox", 7), MD.createInstance("terragon", 8)],
                title: "🏆 TRANH HUY HIỆU · THỦ LĨNH NHÀ THỂ DỤC",
                arena: "gym",
                isWild: false,
                isBoss: true,
                allowRetreat: true,
                rewardCoins: 1000,
                introText: "🏆 Thủ lĩnh Nhà Thể Dục bước ra giữa sàn gỗ cam rực lửa! Trận chiến tranh HUY HIỆU TỰ NHIÊN chính thức bắt đầu!",
                onEnd: (res) => {
                  if (res.outcome === "win") {
                    const firstClear = !gameState.gymDefeated;
                    gameState.gymDefeated = true;
                    gameState.quests.q3_gym = "done";
                    if (!gameState.badges.includes("Huy hiệu Tự Nhiên")) gameState.badges.push("Huy hiệu Tự Nhiên");
                    Audio.sfx.levelUp();
                    Dialogue.start([
                      {
                        speaker: "Thủ Lĩnh Nhà Thể Dục",
                        role: "gym",
                        text: firstClear
                          ? "🏆 CHÚC MỪNG! Bạn đã xuất sắc đánh bại ta và giành được [HUY HIỆU TỰ NHIÊN] + 1.000 Xu Campus!"
                          : "🏆 Trận tái đấu quá tuyệt vời! Bạn xứng đáng là nhà vô địch ĐH KHTN CS2!",
                      },
                      {
                        speaker: "🚨 CẢNH BÁO TỪ NHÀ ĐIỀU HÀNH!",
                        role: "prof",
                        voiceType: "prof",
                        text: "⚠️ BÁO ĐỘNG ĐỎ! Quái vật Điểm Rèn Luyện hệ Thép [DRL-METAGOLEM] vừa xuất hiện ngay trước Cổng Nhà Điều Hành! Hãy quay xuống Nhà Điều Hành để ngăn chặn nó ngay!",
                      },
                    ]);
                  }
                },
              }),
            },
            { label: "Để em luyện cấp thêm đã!", onSelect: () => {} },
          ],
        }
      );
    }
  }

  // ---------- Building Enter / Exit Warp ----------
  function enterBuilding(building) {
    const targetRoom = Interiors.ROOMS[building.door.targetInterior];
    if (!targetRoom || transition.active) return;

    outdoorReturn = { x: building.door.x - 16, y: building.door.y + 8, dir: "down" };
    Audio.sfx.doorOpen();
    keys.clear();
    touchDir.active = null;
    triggerTransition("iris", () => {
      activeRoom = targetRoom;
      player.x = targetRoom.spawn.x;
      player.y = targetRoom.spawn.y;
      player.dir = targetRoom.spawn.dir;
      fxParticles.length = 0;
      warpCooldown = 0.45;
      Camera.snap(player.x + 16, player.y + 16, VIEW_W, VIEW_H, targetRoom.cols * World.TILE, targetRoom.rows * World.TILE);
      Audio.crossfadeBgm(targetRoom.bgm);
      UI.showZoneBanner(targetRoom.name, targetRoom.sub);
      UI.setPassiveHint(`Bên trong ${targetRoom.name}. Bước lên thảm đỏ ▼ LỐI RA phía dưới để quay lại sân trường.`);
      document.getElementById("minimapCard").classList.add("hidden");
      persistSave();
    });
  }

  function exitBuilding() {
    if (!activeRoom || transition.active) return;
    Audio.sfx.doorClose();
    keys.clear();
    touchDir.active = null;
    triggerTransition("iris", () => {
      activeRoom = null;
      player.x = outdoorReturn.x;
      player.y = outdoorReturn.y;
      player.dir = "down";
      fxParticles.length = 0;
      warpCooldown = 0.55;
      Camera.snap(player.x + 16, player.y + 16, VIEW_W, VIEW_H, World.WIDTH, World.HEIGHT);
      Audio.crossfadeBgm("overworld");
      const z = World.getZoneAt(player.x + 16, player.y + 20);
      currentZone = z;
      UI.showZoneBanner(z.name, z.sub);
      document.getElementById("minimapCard").classList.remove("hidden");
      persistSave();
    });
  }

  // ---------- Interactions ----------
  function findNearestInteraction() {
    const px = player.x + 16;
    const py = player.y + 20;

    if (activeRoom) {
      for (const n of activeRoom.npcs) {
        if (Math.hypot(px - (n.x + 16), py - (n.y + 20)) < 48) {
          return {
            label: `Nói chuyện: ${n.name}`,
            run: () => {
              const dx = player.x - n.x, dy = player.y - n.y;
              if (Math.abs(dx) > Math.abs(dy)) n.dir = dx > 0 ? "right" : "left";
              else n.dir = dy > 0 ? "down" : "up";
              if (n.id === "prof_lab") return talkToProfessor();
              if (n.id === "nurse_nvh") return talkToNurse();
              if (n.id === "shop_nvh") return talkToShop();
              if (n.id === "gym_leader" || n.id === "gym_trainer_1" || n.id === "gym_trainer_2") return talkToGymNpc(n);
              if (n.id === "mentor_girl_retake") {
                Dialogue.start(
                  [{ speaker: n.name, role: "mentor_girl", voiceType: "npc", text: n.talk }],
                  {
                    choices: [
                      {
                        label: "📱 Trang bị NewsHub & Tái đấu Boss Môn Học ngay!",
                        onSelect: () => { gameState.hasNewsHub = true; persistSave(); startBossGpaBattle(); },
                      },
                      { label: "🚪 Để mình đi ra cửa Phòng Thi Lại trước", onSelect: () => {} },
                    ],
                  }
                );
                return;
              }
              if (n.id === "prof_math_in") {
                Dialogue.start(
                  [{ speaker: n.name, role: "prof", voiceType: "prof", text: n.talk }],
                  {
                    choices: [
                      { label: "👻 Đối đầu Boss 2: GPA-PHANTOM REAPER (Sinh viên trực tiếp đấu!)", onSelect: startBossGpaBattle },
                      { label: "📚 Dạ em đã rõ thưa Thầy!", onSelect: () => {} },
                    ],
                  }
                );
                return;
              }
              Dialogue.start([{ speaker: n.name, role: n.role, voiceType: n.voiceType || "npc", text: n.talk }]);
            },
          };
        }
      }
      for (const it of activeRoom.interactables) {
        if (it.isItemBall && it.collected) continue;
        if (Math.hypot(px - it.x, py - it.y) < (it.r || 36)) {
          return {
            label: it.id === "starter_capsules" ? "Mở Giao diện Chọn 10 Khoa Khởi Đầu" : it.label,
            run: () => {
              if (it.id === "starter_capsules") {
                UI.openStarterPicker(handlePickStarter);
                return;
              }
              if (it.isItemBall) {
                it.collected = true;
                if (!gameState.itemsFound.includes(it.id)) gameState.itemsFound.push(it.id);
                if (it.id === "item_ball_e") gameState.bag.super_potion += 1;
                if (it.id === "item_ball_a") gameState.bag.campus_ball += 2;
                if (gameState.itemsFound.length >= 2) gameState.quests.sq_treasures = "done";
                persistSave();
                Audio.sfx.catchSuccess();
                player.bubble = "!";
                player.bubbleTimer = 0.9;
                spawnParticles(it.x, it.y, ["#fde047", "#38bdf8", "#f472b6"], 16, 52, 3);
              }
              Dialogue.start([{ speaker: it.speaker, role: it.role || "player", text: it.text }]);
            },
          };
        }
      }
      for (const s of activeRoom.solids) {
        if (!s.info) continue;
        if (px >= s.x - 18 && px <= s.x + s.w + 18 && py >= s.y - 14 && py <= s.y + s.h + 24) {
          return {
            label: "Đọc tài liệu / Kiểm tra",
            run: () => Dialogue.start([{ speaker: activeRoom.name, role: "player", text: s.info }]),
          };
        }
      }
      return null;
    }

    // Overworld interactions
    for (const b of World.BUILDINGS) {
      if (!b.door) continue;
      if (Math.hypot(px - b.door.x, py - (b.door.y + 8)) < 36) {
        return { label: `Vào bên trong ${b.label}`, run: () => enterBuilding(b) };
      }
    }
    if (World.MAIN_GATE && Math.hypot(px - (World.MAIN_GATE.x + 68), py - (World.MAIN_GATE.y + 24)) < 78) {
      return {
        label: "Xem Cổng Chính ĐH KHTN CS2",
        run: () => Dialogue.start([{ speaker: "Cổng Chính ĐH KHTN · Linh Trung", role: "player", text: World.MAIN_GATE.info }]),
      };
    }
    for (const n of outdoorNpcs) {
      if (Math.hypot(px - (n.x + 16), py - (n.y + 20)) < 46) {
        return {
          label: `Nói chuyện: ${n.name}`,
          run: () => {
            const dx = player.x - n.x, dy = player.y - n.y;
            if (Math.abs(dx) > Math.abs(dy)) n.dir = dx > 0 ? "right" : "left";
            else n.dir = dy > 0 ? "down" : "up";
            n.pauseTimer = 3.5;

            if (n.id === "assist_ndh") {
              Dialogue.start(
                [{
                  speaker: n.name,
                  role: n.role,
                  text: "Cổng Nhà Điều Hành là nơi Boss Quái vật Điểm Rèn Luyện xuất hiện (chính Sinh viên áo trắng HCMUS trực tiếp ra trận dùng ICPC, Xuân Tình Nguyện, Hiến Máu, Sinh Viên Khỏe!). Còn bên trong Nhà Điều Hành có Giáo Sư chọn Linh thú Khoa (FIT-BOT hệ Kim loại/Điện...) làm bạn đồng hành hỗ trợ!",
                }],
                {
                  choices: [
                    { label: "📖 Đối đầu Boss 1: GRIMOIRE ĐRL-1962 (Hệ Mystic)", onSelect: startBossDrlBattle },
                    { label: "👻 Đối đầu Boss 2: GPA-PHANTOM REAPER (Ma/Bóng tối)", onSelect: startBossGpaBattle },
                    { label: "🏛️ Để mình vào Nhà Điều Hành gặp Giáo Sư trước", onSelect: () => {} },
                  ],
                }
              );
              return;
            }
            Dialogue.start([{ speaker: n.name, role: n.role, voiceType: n.role === "prof" ? "prof" : "npc", text: n.talk }]);
          },
        };
      }
    }
    for (const p of World.PROPS) {
      if (p.info && Math.hypot(px - (p.x + 16), py - (p.y + 18)) < 44) {
        return {
          label: "Đọc bảng thông tin",
          run: () => Dialogue.start([{ speaker: "Bảng chỉ dẫn ĐH KHTN", role: "player", text: p.info }]),
        };
      }
    }
    if (Math.hypot(px - World.FOUNTAIN.cx, py - World.FOUNTAIN.cy) < World.FOUNTAIN.r + 36) {
      return {
        label: "Ngắm Đài Phun Nước",
        run: () => Dialogue.start([{ speaker: "Quảng trường E – F", role: "player", text: World.FOUNTAIN.info }]),
      };
    }
    for (const b of World.BUILDINGS) {
      if (px >= b.x - 16 && px <= b.x + b.w + 16 && py >= b.y - 12 && py <= b.y + b.h + 26) {
        return {
          label: `Xem: ${b.label}`,
          run: () => Dialogue.start([{ speaker: b.label, role: "player", text: b.info }]),
        };
      }
    }
    return null;
  }

  function handleInteract() {
    unlockAudioOnce();
    if (Battle.isActive()) return;
    if (Dialogue.isOpen()) { Dialogue.advance(); return; }
    const target = findNearestInteraction();
    if (target) { Audio.sfx.uiConfirm(); target.run(); }
    else Audio.sfx.uiMove();
  }

  function updateOutdoorNpcs(dt) {
    for (const n of outdoorNpcs) {
      if (!n.patrol || n.patrol.length < 2) continue;
      if (n.pauseTimer > 0) { n.pauseTimer -= dt; n.moving = false; continue; }
      const goal = n.patrol[n.patrolIdx];
      const dx = goal.x - n.x, dy = goal.y - n.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) { n.patrolIdx = (n.patrolIdx + 1) % n.patrol.length; n.pauseTimer = 2 + Math.random() * 1.8; n.moving = false; continue; }
      const stepSpd = 38 * dt;
      const nx = n.x + (dx / dist) * stepSpd, ny = n.y + (dy / dist) * stepSpd;
      if (Math.hypot(nx - player.x, ny - player.y) < 30) { n.moving = false; continue; }
      n.x = nx; n.y = ny; n.moving = true;
      if (Math.abs(dx) >= Math.abs(dy)) n.dir = dx > 0 ? "right" : "left";
      else n.dir = dy > 0 ? "down" : "up";
    }
  }

  function isAnyModalOpen() {
    return (
      Battle.isActive() ||
      !document.getElementById("campusMapModal").classList.contains("hidden") ||
      !document.getElementById("audioModal").classList.contains("hidden") ||
      !document.getElementById("starterModal").classList.contains("hidden") ||
      !document.getElementById("questModal").classList.contains("hidden") ||
      !document.getElementById("shopModal").classList.contains("hidden") ||
      !document.getElementById("partyModal").classList.contains("hidden") ||
      !document.getElementById("dexModal").classList.contains("hidden") ||
      !document.getElementById("bossRematchModal").classList.contains("hidden")
    );
  }

  function closeAllModals() {
    ["campusMapModal", "audioModal", "questModal", "shopModal", "partyModal", "dexModal", "bossRematchModal"].forEach((id) =>
      document.getElementById(id).classList.add("hidden")
    );
    UI.closeStarterPicker();
  }

  function update(dt) {
    totalTime += dt;
    if (Battle.isActive()) return;

    Dialogue.update(dt);
    if (warpCooldown > 0) warpCooldown = Math.max(0, warpCooldown - dt);
    if (healFlashTimer > 0) healFlashTimer = Math.max(0, healFlashTimer - dt);
    if (ambushCooldown > 0) ambushCooldown = Math.max(0, ambushCooldown - dt);

    if (transition.active) {
      transition.alpha += transition.dir * transition.speed * dt;
      if (transition.dir > 0 && transition.alpha >= 1) {
        transition.alpha = 1; transition.dir = -1;
        if (transition.onMid) { const fn = transition.onMid; transition.onMid = null; fn(); }
      } else if (transition.dir < 0 && transition.alpha <= 0) {
        transition.alpha = 0; transition.active = false;
      }
    }

    if (bufferedInteract > 0) {
      bufferedInteract -= dt;
      if (!transition.active && !isAnyModalOpen()) { bufferedInteract = 0; handleInteract(); }
    }

    for (const [k, v] of rustleMap.entries()) {
      const nv = v - dt * 2.2;
      if (nv <= 0) rustleMap.delete(k); else rustleMap.set(k, nv);
    }
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const pt = fxParticles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 65 * dt; pt.life -= dt;
      if (pt.life <= 0) fxParticles.splice(i, 1);
    }
    if (player.bubbleTimer > 0) player.bubbleTimer = Math.max(0, player.bubbleTimer - dt);

    if (!Dialogue.isOpen() && !isAnyModalOpen() && !transition.active) {
      if (!activeRoom) updateOutdoorNpcs(dt);

      let ix = 0, iy = 0;
      if (keys.has("arrowup") || keys.has("w") || touchDir.active === "up") iy -= 1;
      if (keys.has("arrowdown") || keys.has("s") || touchDir.active === "down") iy += 1;
      if (keys.has("arrowleft") || keys.has("a") || touchDir.active === "left") ix -= 1;
      if (keys.has("arrowright") || keys.has("d") || touchDir.active === "right") ix += 1;

      if (ix !== 0 || iy !== 0) {
        unlockAudioOnce();
        const len = Math.hypot(ix, iy);
        player.sprinting = keys.has("shift");
        const speed = player.sprinting ? 176 : 118;
        if (Math.abs(ix) >= Math.abs(iy)) player.dir = ix < 0 ? "left" : "right";
        else player.dir = iy < 0 ? "up" : "down";

        const moved = activeRoom
          ? Physics.moveInsideRoom(activeRoom, player, (ix / len) * speed * dt, (iy / len) * speed * dt, activeRoom.npcs)
          : Physics.moveWithCornerSlide(World, player, (ix / len) * speed * dt, (iy / len) * speed * dt, outdoorNpcs);

        player.moving = moved;
        if (moved) {
          player.animTime += dt;
          player.stepAccum += dt;
          if (player.stepAccum >= (player.sprinting ? 0.24 : 0.34)) { player.stepAccum = 0; Audio.sfx.step(player.sprinting); }
          if (player.sprinting) {
            player.dustAccum += dt;
            if (player.dustAccum >= 0.08) {
              player.dustAccum = 0;
              spawnParticles(player.x + 16, player.y + 28, ["#e2e8f0", "#cbd5e1", "#fef3c7"], 2, 22, 3);
            }
          }

          if (warpCooldown <= 0) {
            if (activeRoom) {
              const ex = activeRoom.exitMat.c * World.TILE, ey = activeRoom.exitMat.r * World.TILE, ew = activeRoom.exitMat.w * World.TILE;
              if (player.dir === "down" && player.x + 16 >= ex && player.x + 16 <= ex + ew && player.y + 24 >= ey + 4) {
                exitBuilding();
                return;
              }
            } else {
              for (const b of World.BUILDINGS) {
                if (!b.door) continue;
                if (player.dir === "up" && Math.hypot(player.x + 16 - b.door.x, player.y + 18 - b.door.y) < 18) {
                  enterBuilding(b);
                  return;
                }
              }

              // Story Boss 1 Ambush right at Cổng Nhà Điều Hành (once Starter picked & Boss 1 not yet beaten!)
              if (ambushCooldown <= 0 && gameState.starterId && !gameState.bossDrlDefeated) {
                const ndh = World.BUILDINGS.find((b) => b.id === "ndh");
                if (ndh && Math.hypot(player.x + 16 - ndh.door.x, player.y + 16 - (ndh.door.y + 42)) < 42) {
                  ambushCooldown = 8;
                  player.bubble = "!";
                  player.bubbleTimer = 1.2;
                  Dialogue.start(
                    [{ speaker: "📖 SỔ QUY CHẾ ĐRL XUẤT HIỆN TẠI NHÀ ĐIỀU HÀNH!", role: "boss_drl", text: "Một cuốn Cổ Thư Quy Chế khổng lồ bốc hào quang tím — [GRIMOIRE ĐRL-1962] (Hệ Mystic) — bay lơ lửng chặn ngay Cổng Nhà Điều Hành!" }],
                    {
                      choices: [
                        { label: "⚔️ Sẵn sàng! Sinh viên HCMUS trực tiếp chiến đấu!", onSelect: startBossDrlBattle },
                        { label: "🏃 Lùi lại chuẩn bị thêm", onSelect: () => {} },
                      ],
                    }
                  );
                  return;
                }
              }

              // Story Boss 2 Ambush on the way to Tòa F after beating Boss 1!
              if (ambushCooldown <= 0 && gameState.bossDrlDefeated && !gameState.bossGpaDefeated) {
                const toaF = World.BUILDINGS.find((b) => b.id === "toa_f");
                if (toaF && Math.hypot(player.x + 16 - toaF.door.x, player.y + 16 - (toaF.door.y + 30)) < 68) {
                  ambushCooldown = 8;
                  player.bubble = "!";
                  player.bubbleTimer = 1.2;
                  Dialogue.start(
                    [{ speaker: "👻 PHỤC KÍCH TRƯỚC TÒA F!", role: "boss_gpa", text: "Màn sương tím lạnh lẽo bao phủ đường chạy tới Tòa F! GPA-PHANTOM REAPER hiện hình ngay khi bạn đang trễ giờ Toán Rời Rạc!" }],
                    {
                      choices: [
                        { label: "⚔️ Đối đầu ngay! Bảo vệ điểm Toán Rời Rạc!", onSelect: startBossGpaBattle },
                        { label: "🏃 Chạy vòng qua chuẩn bị thêm", onSelect: () => {} },
                      ],
                    }
                  );
                  return;
                }
              }

              // Tall Grass Rustle + Wild Encounters!
              const tc = Math.floor((player.x + 16) / World.TILE), tr = Math.floor((player.y + 24) / World.TILE);
              const coordKey = `${tc},${tr}`;
              if (coordKey !== lastTileCoord) {
                lastTileCoord = coordKey;
                const tileVal = Physics.getTileAt(World, player.x + 16, player.y + 24);
                if (tileVal >= 3) {
                  rustleMap.set(coordKey, 1.0);
                  Audio.sfx.grassRustle();
                  spawnParticles(player.x + 16, player.y + 24, ["#4ade80", "#22c55e", "#bbf7d0"], 6, 48, 3);
                  if (gameState.party.length > 0 && gameState.party.some((m) => m.hp > 0)) {
                    wildGrassSteps += 1;
                    if (wildGrassSteps >= 3 && Math.random() < 0.26) {
                      wildGrassSteps = 0;
                      triggerWildEncounter(tileVal);
                      return;
                    }
                  }
                }
              }
            }
          }
        }
      } else {
        player.moving = false;
        player.animTime += dt;
      }

      if (!activeRoom) {
        const z = World.getZoneAt(player.x + 16, player.y + 20);
        if (!currentZone || currentZone.id !== z.id) { currentZone = z; UI.showZoneBanner(z.name, z.sub); }
      }
      const near = findNearestInteraction();
      UI.setInteractPrompt(near ? near.label : null);
    } else {
      player.moving = false;
    }

    const boundW = activeRoom ? activeRoom.cols * World.TILE : World.WIDTH;
    const boundH = activeRoom ? activeRoom.rows * World.TILE : World.HEIGHT;
    Camera.follow(player.x + 16, player.y + 16, VIEW_W, VIEW_H, boundW, boundH, dt);
  }

  function render() {
    if (Battle.isActive()) return;
    const camOffset = Camera.getOffset();
    ctx.save();
    ctx.scale(canvas.width / VIEW_W, canvas.height / VIEW_H);
    if (activeRoom) {
      Interiors.renderInterior(ctx, VIEW_W, VIEW_H, activeRoom, player, activeRoom.npcs, fxParticles, totalTime, camOffset, healFlashTimer);
      Renderer.renderTransitionOverlay(ctx, VIEW_W, VIEW_H, transition);
    } else {
      Renderer.renderWorld(ctx, VIEW_W, VIEW_H, World, player, outdoorNpcs, fxParticles, rustleMap, totalTime, camOffset, currentZone, transition);
    }
    ctx.restore();
    if (!activeRoom) {
      if (!document.getElementById("minimapCard").classList.contains("hidden")) {
        Renderer.renderMinimap(miniCtx, miniCanvas.width, miniCanvas.height, World, player, totalTime, false);
      }
      if (!document.getElementById("campusMapModal").classList.contains("hidden")) {
        Renderer.renderMinimap(fullMapCtx, fullMapCanvas.width, fullMapCanvas.height, World, player, totalTime, true);
      }
    }
  }

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;
    update(dt);
    render();
    requestAnimationFrame(tick);
  }

  // ---------- Key & Button Controls ----------
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(k)) e.preventDefault();
    unlockAudioOnce();
    if (Battle.isActive()) return;

    if (Dialogue.isOpen()) {
      if (k === "arrowup" || k === "w") { Dialogue.moveChoice(-1); return; }
      if (k === "arrowdown" || k === "s") { Dialogue.moveChoice(1); return; }
      if (k === " " || k === "e" || k === "enter") { Dialogue.advance(); return; }
      return;
    }

    if (k === "escape") { closeAllModals(); return; }
    if (isAnyModalOpen()) {
      if ((k === "q" || k === "tab") && !document.getElementById("questModal").classList.contains("hidden")) UI.toggleQuestModal(gameState);
      else if (k === "t" && !document.getElementById("partyModal").classList.contains("hidden")) UI.togglePartyModal(gameState);
      else if (k === "x" && !document.getElementById("dexModal").classList.contains("hidden")) UI.toggleDexModal(gameState);
      else if (k === "b" && !document.getElementById("campusMapModal").classList.contains("hidden")) UI.toggleFullMap();
      else if (k === "p" && !document.getElementById("audioModal").classList.contains("hidden")) UI.toggleAudioModal();
      else if (k === "r" && !document.getElementById("bossRematchModal").classList.contains("hidden")) UI.toggleBossRematchModal(gameState);
      return;
    }

    if (k === "r") { UI.toggleBossRematchModal(gameState); return; }

    if (k === "q" || k === "tab") { UI.toggleQuestModal(gameState); return; }
    if (k === "t") { UI.togglePartyModal(gameState); return; }
    if (k === "x") { UI.toggleDexModal(gameState); return; }
    if (k === "m" && !activeRoom) { UI.toggleMinimap(); return; }
    if (k === "b" && !activeRoom) { UI.toggleFullMap(); return; }
    if (k === "p") { UI.toggleAudioModal(); return; }
    if (k === " " || k === "e" || k === "enter") { bufferedInteract = 0.14; return; }
    keys.add(k);
  });

  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => { keys.clear(); touchDir.active = null; });

  document.querySelectorAll(".dpad-btn[data-dir]").forEach((btn) => {
    const d = btn.dataset.dir;
    const on = (e) => { e.preventDefault(); unlockAudioOnce(); touchDir.active = d; };
    const off = () => { if (touchDir.active === d) touchDir.active = null; };
    btn.addEventListener("pointerdown", on);
    btn.addEventListener("pointerup", off);
    btn.addEventListener("pointerleave", off);
    btn.addEventListener("pointercancel", off);
  });

  document.getElementById("btnOwInteract").addEventListener("click", handleInteract);
  document.getElementById("btnSideInspect").addEventListener("click", handleInteract);
  document.getElementById("dialogueBox").addEventListener("click", () => { if (Dialogue.isOpen()) Dialogue.advance(); });
  document.getElementById("mentorStageOverlay").addEventListener("click", () => { if (Dialogue.isOpen()) Dialogue.advance(); });
  document.getElementById("btnToggleMinimap").addEventListener("click", () => { if (!activeRoom) UI.toggleMinimap(); });
  document.getElementById("btnToggleFullMap").addEventListener("click", () => { if (!activeRoom) UI.toggleFullMap(); });
  document.getElementById("minimapCard").addEventListener("click", () => { if (!activeRoom) UI.toggleFullMap(); });
  document.getElementById("btnCloseMapModal").addEventListener("click", UI.toggleFullMap);

  Battle.bindBattleControls();
  UI.bindAllControls(() => gameState, {
    onSave: persistSave,
    onReset: resetSaveAndReload,
    onToggleGender: togglePlayerGender,
    onRematchBoss1: () => { healEntireParty(); UI.closeMentorStage(); Dialogue.close(); startBossDrlBattle(); },
    onRematchBoss2: () => { healEntireParty(); UI.closeMentorStage(); Dialogue.close(); startBossGpaBattle(); },
  });

  // Boot!
  SC.drawPortrait(document.getElementById("portraitCanvas").getContext("2d"), player.role);
  UI.syncTrainerHud(gameState);
  syncDynamicNpcIcons();
  const initW = activeRoom ? activeRoom.cols * World.TILE : World.WIDTH;
  const initH = activeRoom ? activeRoom.rows * World.TILE : World.HEIGHT;
  Camera.snap(player.x + 16, player.y + 16, VIEW_W, VIEW_H, initW, initH);
  if (activeRoom) {
    UI.showZoneBanner(activeRoom.name, activeRoom.sub);
  } else {
    currentZone = World.getZoneAt(player.x + 16, player.y + 20);
    UI.showZoneBanner(currentZone.name, currentZone.sub);
  }
  requestAnimationFrame(tick);
})();
