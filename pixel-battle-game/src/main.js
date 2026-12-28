/* ==========================================================================
   HCMUS RPG — Phase 1 Main Bootstrap & 60 FPS Delta-Time Game Loop
   Cleanly orchestrates WorldMap, Physics (Corner Sliding), Camera (Smooth Lerp),
   Renderer (2.5D Y-Sorting + Particles + Iris Wipe), AudioManager & UI
   ========================================================================== */
(() => {
  const G = window.HCMUSGame;
  const World = G.WorldMap;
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

  // ---------- Player & Runtime Entities ----------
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

  // Clone NPCs with runtime patrol state
  const npcs = World.NPCS.map((n) => ({
    ...n,
    patrolIdx: 0,
    pauseTimer: 1.5 + Math.random() * 2,
    moving: false,
  }));

  const fxParticles = [];
  const rustleMap = new Map(); // "col,row" -> intensity (0..1)
  const keys = new Set();
  const touchDir = { active: null };
  let bufferedInteract = 0;

  let currentZone = null;
  let lastTileCoord = "";
  let totalTime = 0;
  let lastTimestamp = performance.now();
  let audioUnlocked = false;

  // Smooth fade / iris transition object (used on boot & door transitions)
  const transition = { active: true, type: "iris", alpha: 1.0, dir: -1, speed: 1.8, onMid: null };

  function triggerTransition(type = "fade", onMid = null) {
    transition.active = true;
    transition.type = type;
    transition.dir = 1;
    transition.alpha = 0;
    transition.speed = 2.6;
    transition.onMid = onMid;
  }

  function unlockAudioOnce() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    Audio.ensureContext();
    Audio.crossfadeBgm("overworld");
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

  // ---------- Find Nearest Door / NPC / Building / Sign ----------
  function findNearestInteraction() {
    const px = player.x + 16;
    const py = player.y + 20;

    // 1. Check Building Doors first!
    for (const b of World.BUILDINGS) {
      if (!b.door) continue;
      if (Math.hypot(px - b.door.x, py - (b.door.y + 8)) < 34) {
        return {
          kind: "door",
          label: `Vào ${b.label}`,
          run: () => {
            Audio.sfx.doorOpen();
            player.bubble = "!";
            player.bubbleTimer = 0.7;
            triggerTransition("iris", () => {
              UI.openDialogue({
                speaker: b.label,
                role: b.kind === "ndh" ? "prof" : b.kind === "nvh" ? "nurse" : b.kind === "gym" ? "gym" : "player",
                voiceType: b.kind === "ndh" ? "prof" : "npc",
                text: `${b.info} (Nội thất chi tiết & sự kiện bên trong sẽ mở khóa ngay ở Phase 2!)`,
              });
            });
          },
        };
      }
    }

    // 2. Check NPCs
    for (const n of npcs) {
      if (Math.hypot(px - (n.x + 16), py - (n.y + 20)) < 46) {
        return {
          kind: "npc",
          label: `Nói chuyện: ${n.name}`,
          run: () => {
            // Turn NPC to face the player naturally!
            const dx = player.x - n.x;
            const dy = player.y - n.y;
            if (Math.abs(dx) > Math.abs(dy)) n.dir = dx > 0 ? "right" : "left";
            else n.dir = dy > 0 ? "down" : "up";
            n.pauseTimer = 3.5;
            UI.openDialogue({
              speaker: n.name,
              role: n.role,
              voiceType: n.role === "prof" ? "prof" : "npc",
              text: n.talk,
            });
          },
        };
      }
    }

    // 3. Check Notice Boards & Street Signposts
    for (const p of World.PROPS) {
      if (p.info && Math.hypot(px - (p.x + 16), py - (p.y + 18)) < 44) {
        return {
          kind: "board",
          label: "Đọc bảng thông tin",
          run: () => UI.openDialogue({ speaker: "Bảng chỉ dẫn ĐH KHTN", role: "player", voiceType: "npc", text: p.info }),
        };
      }
    }

    // 4. Check Fountain
    if (Math.hypot(px - World.FOUNTAIN.cx, py - World.FOUNTAIN.cy) < World.FOUNTAIN.r + 36) {
      return {
        kind: "fountain",
        label: "Ngắm Đài Phun Nước",
        run: () => UI.openDialogue({ speaker: "Quảng trường E – F", role: "player", voiceType: "npc", text: World.FOUNTAIN.info }),
      };
    }

    // 5. Check Building Facade Info
    for (const b of World.BUILDINGS) {
      if (px >= b.x - 16 && px <= b.x + b.w + 16 && py >= b.y - 12 && py <= b.y + b.h + 26) {
        return {
          kind: "building",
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
      UI.setPassiveHint("Hãy lại gần cửa tòa nhà, bảng chỉ dẫn hoặc NPC rồi nhấn SPACE / E để tương tác!");
    }
  }

  // ---------- NPC Patrol Update (Smooth & Avoids Player Collision!) ----------
  function updateNpcs(dt) {
    for (const n of npcs) {
      if (!n.patrol || n.patrol.length < 2) continue;
      if (n.pauseTimer > 0) {
        n.pauseTimer -= dt;
        n.moving = false;
        continue;
      }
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
      // Pause politely if player blocks the NPC's path!
      const stepSpd = 38 * dt;
      const nx = n.x + (dx / dist) * stepSpd;
      const ny = n.y + (dy / dist) * stepSpd;
      if (Math.hypot(nx - player.x, ny - player.y) < 30) {
        n.moving = false;
        continue;
      }
      n.x = nx;
      n.y = ny;
      n.moving = true;
      if (Math.abs(dx) >= Math.abs(dy)) n.dir = dx > 0 ? "right" : "left";
      else n.dir = dy > 0 ? "down" : "up";
    }
  }

  // ---------- Main Delta-Time Update ----------
  function update(dt) {
    totalTime += dt;
    UI.updateDialogue(dt);

    // Update Iris/Fade Transition
    if (transition.active) {
      transition.alpha += transition.dir * transition.speed * dt;
      if (transition.dir > 0 && transition.alpha >= 1) {
        transition.alpha = 1;
        transition.dir = -1;
        if (transition.onMid) {
          const fn = transition.onMid;
          transition.onMid = null;
          fn();
        }
      } else if (transition.dir < 0 && transition.alpha <= 0) {
        transition.alpha = 0;
        transition.active = false;
      }
    }

    // Input buffering decay
    if (bufferedInteract > 0) {
      bufferedInteract -= dt;
      if (!transition.active) {
        bufferedInteract = 0;
        handleInteract();
      }
    }

    // Decay tall grass rustle animation
    for (const [k, v] of rustleMap.entries()) {
      const nv = v - dt * 2.2;
      if (nv <= 0) rustleMap.delete(k);
      else rustleMap.set(k, nv);
    }

    // Update FX particles
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const pt = fxParticles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 65 * dt;
      pt.life -= dt;
      if (pt.life <= 0) fxParticles.splice(i, 1);
    }

    if (player.bubbleTimer > 0) player.bubbleTimer = Math.max(0, player.bubbleTimer - dt);

    // Freeze movement while dialogue or modal is open
    const modalOpen =
      !document.getElementById("campusMapModal").classList.contains("hidden") ||
      !document.getElementById("audioModal").classList.contains("hidden");

    if (!UI.isDialogueOpen() && !modalOpen && !transition.active) {
      updateNpcs(dt);

      let ix = 0;
      let iy = 0;
      if (keys.has("arrowup") || keys.has("w") || touchDir.active === "up") iy -= 1;
      if (keys.has("arrowdown") || keys.has("s") || touchDir.active === "down") iy += 1;
      if (keys.has("arrowleft") || keys.has("a") || touchDir.active === "left") ix -= 1;
      if (keys.has("arrowright") || keys.has("d") || touchDir.active === "right") ix += 1;

      if (ix !== 0 || iy !== 0) {
        unlockAudioOnce();
        const len = Math.hypot(ix, iy);
        player.sprinting = keys.has("shift");
        const speed = player.sprinting ? 178 : 118; // px/sec (smooth 60 FPS delta-time!)
        if (Math.abs(ix) >= Math.abs(iy)) player.dir = ix < 0 ? "left" : "right";
        else player.dir = iy < 0 ? "up" : "down";

        const moved = Physics.moveWithCornerSlide(World, player, (ix / len) * speed * dt, (iy / len) * speed * dt, npcs);
        player.moving = moved;
        if (moved) {
          player.animTime += dt;
          player.stepAccum += dt;
          if (player.stepAccum >= (player.sprinting ? 0.24 : 0.34)) {
            player.stepAccum = 0;
            Audio.sfx.step(player.sprinting);
          }
          // Sprint foot dust particles!
          if (player.sprinting) {
            player.dustAccum += dt;
            if (player.dustAccum >= 0.08) {
              player.dustAccum = 0;
              spawnParticles(player.x + 16, player.y + 28, ["#e2e8f0", "#cbd5e1", "#fef3c7"], 2, 22, 3);
            }
          }

          // Tall Grass Rustle + Leaf Burst when stepping into new tall-grass tile!
          const tc = Math.floor((player.x + 16) / World.TILE);
          const tr = Math.floor((player.y + 24) / World.TILE);
          const coordKey = `${tc},${tr}`;
          if (coordKey !== lastTileCoord) {
            lastTileCoord = coordKey;
            const tileVal = Physics.getTileAt(World, player.x + 16, player.y + 24);
            if (tileVal >= 3) {
              rustleMap.set(coordKey, 1.0);
              Audio.sfx.grassRustle();
              spawnParticles(player.x + 16, player.y + 24, ["#4ade80", "#22c55e", "#bbf7d0"], 6, 48, 3);
            }
          }
        }
      } else {
        player.moving = false;
        player.animTime += dt;
      }

      // Check Zone Change -> Slide Down Zone Banner!
      const z = World.getZoneAt(player.x + 16, player.y + 20);
      if (!currentZone || currentZone.id !== z.id) {
        currentZone = z;
        UI.showZoneBanner(z.name, z.sub);
      }

      // Show Contextual SPACE / E Prompt
      const near = findNearestInteraction();
      UI.setInteractPrompt(near ? near.label : null);
    } else {
      player.moving = false;
    }

    Camera.follow(player.x + 16, player.y + 16, VIEW_W, VIEW_H, World.WIDTH, World.HEIGHT, dt);
  }

  function render() {
    const camOffset = Camera.getOffset();
    Renderer.renderWorld(
      ctx, VIEW_W, VIEW_H, World, player, npcs, fxParticles, rustleMap, totalTime, camOffset, currentZone, transition
    );
    if (!document.getElementById("minimapCard").classList.contains("hidden")) {
      Renderer.renderMinimap(miniCtx, miniCanvas.width, miniCanvas.height, World, player, totalTime, false);
    }
    if (!document.getElementById("campusMapModal").classList.contains("hidden")) {
      Renderer.renderMinimap(fullMapCtx, fullMapCanvas.width, fullMapCanvas.height, World, player, totalTime, true);
    }
  }

  function tick(now) {
    // Clamp dt to max 50ms so tab switching never causes huge teleport jumps!
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;
    update(dt);
    render();
    requestAnimationFrame(tick);
  }

  // ---------- Input & UI Bindings ----------
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    unlockAudioOnce();

    if (k === "m") { UI.toggleMinimap(); return; }
    if (k === "b") { UI.toggleFullMap(); return; }
    if (k === "p") { UI.toggleAudioModal(); return; }
    if (k === "escape") {
      document.getElementById("campusMapModal").classList.add("hidden");
      document.getElementById("audioModal").classList.add("hidden");
      return;
    }
    if (k === " " || k === "e" || k === "enter") {
      bufferedInteract = 0.14; // Input buffer window!
      return;
    }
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
  document.getElementById("btnToggleMinimap").addEventListener("click", UI.toggleMinimap);
  document.getElementById("btnToggleFullMap").addEventListener("click", UI.toggleFullMap);
  document.getElementById("minimapCard").addEventListener("click", UI.toggleFullMap);
  document.getElementById("btnCloseMapModal").addEventListener("click", UI.toggleFullMap);
  UI.bindAudioSliders();

  // Boot smoothly at Nhà Điều Hành Plaza!
  SC.drawPortrait(document.getElementById("portraitCanvas").getContext("2d"), "player");
  Camera.snap(player.x + 16, player.y + 16, VIEW_W, VIEW_H, World.WIDTH, World.HEIGHT);
  currentZone = World.getZoneAt(player.x + 16, player.y + 20);
  UI.showZoneBanner(currentZone.name, currentZone.sub);
  requestAnimationFrame(tick);
})();
