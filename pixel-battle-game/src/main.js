/* ==========================================================================
   HCMUS RPG — Phase 2 Main Loop: Seamless Overworld <-> 5 Interiors Warp Engine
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

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const miniCanvas = document.getElementById("minimapCanvas");
  const miniCtx = miniCanvas.getContext("2d");
  const fullMapCanvas = document.getElementById("fullMapCanvas");
  const fullMapCtx = fullMapCanvas.getContext("2d");

  const VIEW_W = canvas.width;
  const VIEW_H = canvas.height;

  // ---------- Scene & Warp State ----------
  let activeRoom = null; // null = Overworld, otherwise Interiors.ROOMS[id]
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

  // ---------- Building Enter / Exit Warp ----------
  function enterBuilding(building) {
    const targetRoom = Interiors.ROOMS[building.door.targetInterior];
    if (!targetRoom || transition.active) return;

    // Remember exact outdoor position cleanly outside the door facing DOWN!
    outdoorReturn = {
      x: building.door.x - 16,
      y: building.door.y + 8,
      dir: "down",
    };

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
      UI.setPassiveHint(`Bạn đang ở bên trong ${targetRoom.name}. Bước lên thảm đỏ ▼ LỐI RA phía dưới để quay lại sân trường!`);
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

  // ---------- Contextual Interactions (Overworld & Interiors) ----------
  function findNearestInteraction() {
    const px = player.x + 16;
    const py = player.y + 20;

    if (activeRoom) {
      // 1. Interior NPCs
      for (const n of activeRoom.npcs) {
        if (Math.hypot(px - (n.x + 16), py - (n.y + 20)) < 48) {
          return {
            label: `Nói chuyện: ${n.name}`,
            run: () => {
              const dx = player.x - n.x;
              const dy = player.y - n.y;
              if (Math.abs(dx) > Math.abs(dy)) n.dir = dx > 0 ? "right" : "left";
              else n.dir = dy > 0 ? "down" : "up";
              if (n.action === "heal_party") {
                healFlashTimer = 1.4;
                Audio.sfx.healJingle();
                player.bubble = "♥";
                player.bubbleTimer = 1.3;
                spawnParticles(n.x + 16, n.y - 8, ["#38bdf8", "#4ade80", "#fde047"], 16, 48, 3);
              }
              UI.openDialogue({
                speaker: n.name,
                role: n.role,
                voiceType: n.voiceType || "npc",
                text: n.talk,
              });
            },
          };
        }
      }
      // 2. Interior Interactables (Starter Capsules, Item Balls, Gym Statue)
      for (const it of activeRoom.interactables) {
        if (it.isItemBall && it.collected) continue;
        if (Math.hypot(px - it.x, py - it.y) < (it.r || 36)) {
          return {
            label: it.label,
            run: () => {
              if (it.isItemBall) {
                it.collected = true;
                Audio.sfx.catchSuccess();
                player.bubble = "!";
                player.bubbleTimer = 0.9;
                spawnParticles(it.x, it.y, ["#fde047", "#38bdf8", "#f472b6"], 16, 52, 3);
              }
              UI.openDialogue({ speaker: it.speaker, role: it.role || "player", voiceType: "npc", text: it.text });
            },
          };
        }
      }
      // 3. Bookshelves / Computers with info
      for (const s of activeRoom.solids) {
        if (!s.info) continue;
        if (px >= s.x - 18 && px <= s.x + s.w + 18 && py >= s.y - 14 && py <= s.y + s.h + 24) {
          return {
            label: "Đọc tài liệu / Kiểm tra",
            run: () => UI.openDialogue({ speaker: activeRoom.name, role: "player", voiceType: "npc", text: s.info }),
          };
        }
      }
      return null;
    }

    // --- OVERWORLD INTERACTIONS ---
    // 1. Building Doors (Enter interior!)
    for (const b of World.BUILDINGS) {
      if (!b.door) continue;
      if (Math.hypot(px - b.door.x, py - (b.door.y + 8)) < 36) {
        return { label: `Vào bên trong ${b.label}`, run: () => enterBuilding(b) };
      }
    }
    // 2. Iconic HCMUS Terracotta Stone Gate right beside Nhà Điều Hành!
    if (World.MAIN_GATE && Math.hypot(px - (World.MAIN_GATE.x + 68), py - (World.MAIN_GATE.y + 24)) < 78) {
      return {
        label: "Xem Cổng Chính ĐH KHTN CS2",
        run: () => UI.openDialogue({ speaker: "Cổng Chính ĐH KHTN · Cơ Sở Linh Trung", role: "player", voiceType: "npc", text: World.MAIN_GATE.info }),
      };
    }
    // 3. Outdoor NPCs
    for (const n of outdoorNpcs) {
      if (Math.hypot(px - (n.x + 16), py - (n.y + 20)) < 46) {
        return {
          label: `Nói chuyện: ${n.name}`,
          run: () => {
            const dx = player.x - n.x;
            const dy = player.y - n.y;
            if (Math.abs(dx) > Math.abs(dy)) n.dir = dx > 0 ? "right" : "left";
            else n.dir = dy > 0 ? "down" : "up";
            n.pauseTimer = 3.5;
            UI.openDialogue({ speaker: n.name, role: n.role, voiceType: n.role === "prof" ? "prof" : "npc", text: n.talk });
          },
        };
      }
    }
    // 4. Notice Boards & Signposts
    for (const p of World.PROPS) {
      if (p.info && Math.hypot(px - (p.x + 16), py - (p.y + 18)) < 44) {
        return {
          label: "Đọc bảng thông tin",
          run: () => UI.openDialogue({ speaker: "Bảng chỉ dẫn ĐH KHTN", role: "player", voiceType: "npc", text: p.info }),
        };
      }
    }
    // 5. Fountain
    if (Math.hypot(px - World.FOUNTAIN.cx, py - World.FOUNTAIN.cy) < World.FOUNTAIN.r + 36) {
      return {
        label: "Ngắm Đài Phun Nước",
        run: () => UI.openDialogue({ speaker: "Quảng trường E – F", role: "player", voiceType: "npc", text: World.FOUNTAIN.info }),
      };
    }
    // 6. Building Info
    for (const b of World.BUILDINGS) {
      if (px >= b.x - 16 && px <= b.x + b.w + 16 && py >= b.y - 12 && py <= b.y + b.h + 26) {
        return {
          label: `Xem: ${b.label}`,
          run: () => UI.openDialogue({ speaker: b.label, role: "player", voiceType: "npc", text: b.info }),
        };
      }
    }
    return null;
  }

  function handleInteract() {
    unlockAudioOnce();
    if (UI.isDialogueOpen()) {
      UI.advanceOrCloseDialogue();
      return;
    }
    const target = findNearestInteraction();
    if (target) {
      Audio.sfx.uiConfirm();
      target.run();
    } else {
      Audio.sfx.uiMove();
    }
  }

  function updateOutdoorNpcs(dt) {
    for (const n of outdoorNpcs) {
      if (!n.patrol || n.patrol.length < 2) continue;
      if (n.pauseTimer > 0) { n.pauseTimer -= dt; n.moving = false; continue; }
      const goal = n.patrol[n.patrolIdx];
      const dx = goal.x - n.x;
      const dy = goal.y - n.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) {
        n.patrolIdx = (n.patrolIdx + 1) % n.patrol.length;
        n.pauseTimer = 2.0 + Math.random() * 1.8;
        n.moving = false;
        continue;
      }
      const stepSpd = 38 * dt;
      const nx = n.x + (dx / dist) * stepSpd;
      const ny = n.y + (dy / dist) * stepSpd;
      if (Math.hypot(nx - player.x, ny - player.y) < 30) { n.moving = false; continue; }
      n.x = nx; n.y = ny; n.moving = true;
      if (Math.abs(dx) >= Math.abs(dy)) n.dir = dx > 0 ? "right" : "left";
      else n.dir = dy > 0 ? "down" : "up";
    }
  }

  function update(dt) {
    totalTime += dt;
    UI.updateDialogue(dt);
    if (warpCooldown > 0) warpCooldown = Math.max(0, warpCooldown - dt);
    if (healFlashTimer > 0) healFlashTimer = Math.max(0, healFlashTimer - dt);

    if (transition.active) {
      transition.alpha += transition.dir * transition.speed * dt;
      if (transition.dir > 0 && transition.alpha >= 1) {
        transition.alpha = 1;
        transition.dir = -1;
        if (transition.onMid) { const fn = transition.onMid; transition.onMid = null; fn(); }
      } else if (transition.dir < 0 && transition.alpha <= 0) {
        transition.alpha = 0;
        transition.active = false;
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

    const modalOpen =
      !document.getElementById("campusMapModal").classList.contains("hidden") ||
      !document.getElementById("audioModal").classList.contains("hidden");

    if (!UI.isDialogueOpen() && !modalOpen && !transition.active) {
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
          if (player.stepAccum >= (player.sprinting ? 0.24 : 0.34)) {
            player.stepAccum = 0;
            Audio.sfx.step(player.sprinting);
          }
          if (player.sprinting) {
            player.dustAccum += dt;
            if (player.dustAccum >= 0.08) {
              player.dustAccum = 0;
              spawnParticles(player.x + 16, player.y + 28, ["#e2e8f0", "#cbd5e1", "#fef3c7"], 2, 22, 3);
            }
          }

          // Check automatic Door Warp when walking straight up into doorway (Overworld) or onto Red Exit Mat (Interior)!
          if (warpCooldown <= 0) {
            if (activeRoom) {
              const ex = activeRoom.exitMat.c * World.TILE;
              const ey = activeRoom.exitMat.r * World.TILE;
              const ew = activeRoom.exitMat.w * World.TILE;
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
              // Tall grass rustle outside
              const tc = Math.floor((player.x + 16) / World.TILE);
              const tr = Math.floor((player.y + 24) / World.TILE);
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
        if (!currentZone || currentZone.id !== z.id) {
          currentZone = z;
          UI.showZoneBanner(z.name, z.sub);
        }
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

  // ---------- Controls ----------
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    unlockAudioOnce();
    if (k === "m" && !activeRoom) { UI.toggleMinimap(); return; }
    if (k === "b" && !activeRoom) { UI.toggleFullMap(); return; }
    if (k === "p") { UI.toggleAudioModal(); return; }
    if (k === "escape") {
      document.getElementById("campusMapModal").classList.add("hidden");
      document.getElementById("audioModal").classList.add("hidden");
      return;
    }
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
  document.getElementById("dialogueBox").addEventListener("click", () => { if (UI.isDialogueOpen()) UI.advanceOrCloseDialogue(); });
  document.getElementById("btnToggleMinimap").addEventListener("click", () => { if (!activeRoom) UI.toggleMinimap(); });
  document.getElementById("btnToggleFullMap").addEventListener("click", () => { if (!activeRoom) UI.toggleFullMap(); });
  document.getElementById("minimapCard").addEventListener("click", () => { if (!activeRoom) UI.toggleFullMap(); });
  document.getElementById("btnCloseMapModal").addEventListener("click", UI.toggleFullMap);
  UI.bindAudioSliders();

  SC.drawPortrait(document.getElementById("portraitCanvas").getContext("2d"), "player");
  Camera.snap(player.x + 16, player.y + 16, VIEW_W, VIEW_H, World.WIDTH, World.HEIGHT);
  currentZone = World.getZoneAt(player.x + 16, player.y + 20);
  UI.showZoneBanner(currentZone.name, currentZone.sub);
  requestAnimationFrame(tick);
})();
