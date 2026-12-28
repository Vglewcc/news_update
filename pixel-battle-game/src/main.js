/* ==========================================================================
   HCMUS RPG — Phase 3 Main Loop
   Overworld + 5 Interiors + Branching Dialogue + 10-Faculty Starter Picker
   + Professor Quest Chain + Dynamic NPC Quest Icons (!/?) + Auto-Save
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

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const miniCanvas = document.getElementById("minimapCanvas");
  const miniCtx = miniCanvas.getContext("2d");
  const fullMapCanvas = document.getElementById("fullMapCanvas");
  const fullMapCtx = fullMapCanvas.getContext("2d");

  const VIEW_W = canvas.width;
  const VIEW_H = canvas.height;
  const SAVE_KEY = "hcmus_rpg_save_v1";

  // ---------- Persistent RPG State ----------
  let gameState = loadSave();

  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (raw && raw.quests && Array.isArray(raw.party)) return raw;
    } catch (_) {}
    return Quests.createInitialState();
  }

  function persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(gameState));
    } catch (_) {}
    UI.syncTrainerHud(gameState);
    syncDynamicNpcIcons();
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

  const player = {
    id: "player",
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

  function triggerTransition(type = "iris", onMid = null) {
    transition.active = true;
    transition.type = type;
    transition.dir = 1;
    transition.alpha = 0;
    transition.speed = 2.8;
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

  // ---------- Dynamic Quest Icons (! / ?) Above NPCs ----------
  function syncDynamicNpcIcons() {
    const assistOut = outdoorNpcs.find((n) => n.id === "assist_ndh");
    if (assistOut) assistOut.bubble = gameState.quests.q1_starter === "active" ? "!" : null;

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
      Dialogue.start([
        {
          speaker: "Giáo Sư Khoa Học Tự Nhiên",
          role: "prof",
          voiceType: "prof",
          text: `Đã cập nhật! Bạn vừa đổi sang đại diện ${sp.facultyName} cùng Linh thú [${sp.name}] (Lv.${mon.level})!`,
        },
      ]);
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
        text: "Ta tặng bạn Từ điển Quái vật (Monsterdex) cùng 5× Bóng Thu Phục và 3× Thuốc Hồi Máu. Hãy nhấn Q bất kỳ lúc nào để mở Nhật ký Nhiệm vụ (Quest Log)!",
      },
      {
        speaker: "Giáo Sư Khoa Học Tự Nhiên",
        role: "prof",
        voiceType: "prof",
        text: "Nhiệm vụ 2: Hãy ra bãi cỏ cao ở Công viên Đài phun nước giữa Tòa E và Tòa F để khảo sát & thu phục quái hoang dã, rồi quay lại báo cáo cho ta nhé!",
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
          text: "Nhận ngay phần thưởng 500 Xu Campus + 3× Siêu Bóng! Nhiệm vụ 3 đã mở: Hãy tiến lên phía Bắc vào Nhà Thể Dục (Gym) thách đấu Thủ lĩnh để giành Huy hiệu Tự Nhiên!",
        },
      ]);
    } else {
      const sp = MD.SPECIES[gameState.starterId];
      Dialogue.start(
        [
          {
            speaker: "Giáo Sư Khoa Học Tự Nhiên",
            role: "prof",
            voiceType: "prof",
            text: `Linh thú [${sp ? sp.name : "Khởi đầu"}] của ${sp ? sp.facultyName : "bạn"} đang rất sung sức! Bạn có muốn đổi lại Khoa Khởi đầu không?`,
          },
        ],
        {
          choices: [
            { label: "🔄 Xem / Đổi Khoa & Linh thú Khởi đầu", onSelect: () => UI.openStarterPicker(handlePickStarter) },
            { label: "📜 Xem Nhật ký Nhiệm vụ [Q]", onSelect: () => UI.toggleQuestModal(gameState) },
            { label: "👋 Cảm ơn Giáo Sư!", onSelect: () => {} },
          ],
        }
      );
    }
  }

  function talkToNurse() {
    Dialogue.start(
      [
        {
          speaker: "Cô Y Tá Campus",
          role: "nurse",
          voiceType: "npc",
          text: "Chào mừng đến Trung tâm Hồi phục Nhà Văn Hóa Sinh Viên! Bạn có muốn mình hồi phục toàn bộ HP & PP cho đội hình hoàn toàn miễn phí không?",
        },
      ],
      {
        choices: [
          {
            label: "💚 Có! Hồi phục toàn bộ đội hình ngay",
            onSelect: () => {
              healFlashTimer = 1.5;
              Audio.sfx.healJingle();
              gameState.party.forEach((m) => {
                m.hp = m.maxHp;
                m.hpCap = m.maxHp;
                m.moves.forEach((mv) => { mv.curPp = mv.pp; });
              });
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
            const extra =
              n.id === "assist_ndh" && gameState.starterId
                ? ` Tuyệt quá, bạn đã chọn [${MD.SPECIES[gameState.starterId].name}] của ${MD.SPECIES[gameState.starterId].facultyName}! Hãy ra Công viên E–F thử sức nhé!`
                : "";
            Dialogue.start([{ speaker: n.name, role: n.role, voiceType: n.role === "prof" ? "prof" : "npc", text: n.talk + extra }]);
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
      !document.getElementById("campusMapModal").classList.contains("hidden") ||
      !document.getElementById("audioModal").classList.contains("hidden") ||
      !document.getElementById("starterModal").classList.contains("hidden") ||
      !document.getElementById("questModal").classList.contains("hidden")
    );
  }

  function update(dt) {
    totalTime += dt;
    Dialogue.update(dt);
    if (warpCooldown > 0) warpCooldown = Math.max(0, warpCooldown - dt);
    if (healFlashTimer > 0) healFlashTimer = Math.max(0, healFlashTimer - dt);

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
      if (!transition.active) { bufferedInteract = 0; handleInteract(); }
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
              const tc = Math.floor((player.x + 16) / World.TILE), tr = Math.floor((player.y + 24) / World.TILE);
              const coordKey = `${tc},${tr}`;
              if (coordKey !== lastTileCoord) {
                lastTileCoord = coordKey;
                if (Physics.getTileAt(World, player.x + 16, player.y + 24) >= 3) {
                  rustleMap.set(coordKey, 1.0);
                  Audio.sfx.grassRustle();
                  spawnParticles(player.x + 16, player.y + 24, ["#4ade80", "#22c55e", "#bbf7d0"], 6, 48, 3);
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
    const camOffset = Camera.getOffset();
    if (activeRoom) {
      Interiors.renderInterior(ctx, VIEW_W, VIEW_H, activeRoom, player, activeRoom.npcs, fxParticles, totalTime, camOffset, healFlashTimer);
      Renderer.renderTransitionOverlay(ctx, VIEW_W, VIEW_H, transition);
    } else {
      Renderer.renderWorld(ctx, VIEW_W, VIEW_H, World, player, outdoorNpcs, fxParticles, rustleMap, totalTime, camOffset, currentZone, transition);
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

    if (Dialogue.isOpen()) {
      if (k === "arrowup" || k === "w") { Dialogue.moveChoice(-1); return; }
      if (k === "arrowdown" || k === "s") { Dialogue.moveChoice(1); return; }
      if (k === " " || k === "e" || k === "enter") { Dialogue.advance(); return; }
      return;
    }

    if (k === "escape") {
      ["campusMapModal", "audioModal", "questModal"].forEach((id) => document.getElementById(id).classList.add("hidden"));
      UI.closeStarterPicker();
      return;
    }
    if (isAnyModalOpen()) {
      if (k === "q" || k === "tab") {
        if (!document.getElementById("questModal").classList.contains("hidden")) UI.toggleQuestModal(gameState);
      } else if (k === "b" && !document.getElementById("campusMapModal").classList.contains("hidden")) {
        UI.toggleFullMap();
      } else if (k === "p" && !document.getElementById("audioModal").classList.contains("hidden")) {
        UI.toggleAudioModal();
      }
      return;
    }
    if (k === "q" || k === "tab") { UI.toggleQuestModal(gameState); return; }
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
  document.getElementById("btnToggleMinimap").addEventListener("click", () => { if (!activeRoom) UI.toggleMinimap(); });
  document.getElementById("btnToggleFullMap").addEventListener("click", () => { if (!activeRoom) UI.toggleFullMap(); });
  document.getElementById("minimapCard").addEventListener("click", () => { if (!activeRoom) UI.toggleFullMap(); });
  document.getElementById("btnCloseMapModal").addEventListener("click", UI.toggleFullMap);
  UI.bindAllControls(() => gameState);

  // Boot!
  SC.drawPortrait(document.getElementById("portraitCanvas").getContext("2d"), "player");
  UI.syncTrainerHud(gameState);
  syncDynamicNpcIcons();
  Camera.snap(player.x + 16, player.y + 16, VIEW_W, VIEW_H, World.WIDTH, World.HEIGHT);
  currentZone = World.getZoneAt(player.x + 16, player.y + 20);
  UI.showZoneBanner(currentZone.name, currentZone.sub);
  requestAnimationFrame(tick);
})();
