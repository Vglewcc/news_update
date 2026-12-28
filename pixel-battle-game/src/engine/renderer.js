/* ==========================================================================
   HCMUS RPG — HD-2D Layered Renderer (Viewport Culling, Y-Sorting, Particles, Tint, Iris Wipe)
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.Renderer = (() => {
  const SW = window.HCMUSGame.SpritesWorld;
  const SC = window.HCMUSGame.SpritesChars;
  const P = window.HCMUSGame.Palettes;

  // Ambient floating leaves & sunlit motes
  const ambientLeaves = Array.from({ length: 16 }, () => ({
    x: Math.random() * 2048,
    y: Math.random() * 1728,
    vx: 10 + Math.random() * 14,
    vy: 6 + Math.random() * 10,
    phase: Math.random() * Math.PI * 2,
    kind: Math.random() < 0.65 ? "leaf" : "sun",
  }));

  function renderWorld(ctx, viewW, viewH, world, player, npcs, fxParticles, rustleMap, time, camOffset, currentZone, transition) {
    const T = world.TILE;
    const { ox, oy } = camOffset;

    ctx.save();
    ctx.translate(ox, oy);

    // 1. Viewport-culled Ground & Roads Layer (blazing fast 60 FPS!)
    const startCol = Math.max(0, Math.floor(-ox / T) - 1);
    const endCol = Math.min(world.COLS - 1, Math.ceil((-ox + viewW) / T) + 1);
    const startRow = Math.max(0, Math.floor(-oy / T) - 1);
    const endRow = Math.min(world.ROWS - 1, Math.ceil((-oy + viewH) / T) + 1);

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const tile = world.grid[r][c];
        const tx = c * T;
        const ty = r * T;
        if (tile === 0) {
          SW.drawGrassTile(ctx, tx, ty, T, c, r);
        } else if (tile === 1) {
          SW.drawPaverTile(ctx, tx, ty, T, c, r);
        } else if (tile === 2) {
          const isH = r === 8 || r === 21 || r === 35 || r === 46 || r === 48 || r === 36;
          const isV = c === 52 || c === 11 || c === 18 || c === 35 || c === 27;
          SW.drawAsphaltTile(ctx, tx, ty, T, c, r, isH && !isV, isV && !isH);
        } else if (tile >= 3) {
          const key = `${c},${r}`;
          const rustle = rustleMap.get(key) || 0;
          SW.drawTallGrass(ctx, tx, ty, T, c, r, time, rustle);
        }
      }
    }

    // Subtle Road Name Markings on major avenues (Đ. Số 1, Đ. Số 2, Đ. Số 4, Đ. Lưu Hữu Phước...)
    ctx.fillStyle = "rgba(241, 245, 249, 0.55)";
    ctx.font = "700 9.5px 'Be Vietnam Pro', sans-serif";
    ctx.fillText("Đ. SỐ 2", 18 * T, 9.2 * T);
    ctx.fillText("Đ. SỐ 1", 34 * T, 22.2 * T);
    ctx.fillText("Đ. QUẢNG TRƯỜNG SÁNG TẠO", 12.6 * T, 34.4 * T);
    ctx.fillText("Đ. LƯU HỮU PHƯỚC", 24 * T, 49.2 * T);
    ctx.fillText("Đ. WILLIAM SHAKESPEARE → ĐH QUỐC TẾ", 53.5 * T, 37.2 * T);
    ctx.fillText("← HƯỚNG ĐH KHXH&NV · BÁCH KHOA", 3.5 * T, 47.2 * T);

    // 2. Fountain Plaza Layer & Iconic HCMUS Stone Gate (next to Nhà Điều Hành!)
    if (world.FOUNTAIN) {
      SW.drawFountainPlaza(ctx, world.FOUNTAIN.cx, world.FOUNTAIN.cy, world.FOUNTAIN.r, time);
    }

    // 3. True Y-Sorted Render Queue (Buildings, Main Gate, Props, NPCs, Player!)
    const drawList = [];

    if (world.MAIN_GATE) {
      drawList.push({
        sortY: world.MAIN_GATE.y + 32,
        draw: () => SW.drawHcmusMainGate(ctx, world.MAIN_GATE.x, world.MAIN_GATE.y, time),
      });
    }

    for (const b of world.BUILDINGS) {
      // Viewport cull buildings with generous margin
      if (b.x + b.w < -ox - 40 || b.x > -ox + viewW + 40 || b.y + b.h < -oy - 40 || b.y > -oy + viewH + 40) continue;
      drawList.push({
        sortY: b.y + b.h,
        draw: () => {
          if (b.kind === "ndh") SW.drawNhaDieuHanh(ctx, b, time);
          else if (b.kind === "gym") SW.drawNhaTheDuc(ctx, b, time);
          else if (b.kind === "nvh") SW.drawNhaVanHoa(ctx, b, time);
          else if (b.kind === "parking") SW.drawNhaXe(ctx, b);
          else SW.drawAcademicBuilding(ctx, b, time);
        },
      });
    }

    for (const p of world.PROPS) {
      if (p.x < -ox - 50 || p.x > -ox + viewW + 50 || p.y < -oy - 50 || p.y > -oy + viewH + 50) continue;
      drawList.push({
        sortY: p.y + 24,
        draw: () => {
          if (p.type === "tree") SW.drawTree(ctx, p.x, p.y, p.variant, time);
          else if (p.type === "bench") SW.drawBench(ctx, p.x, p.y);
          else if (p.type === "lamp") SW.drawLampPost(ctx, p.x, p.y, time);
          else if (p.type === "board") SW.drawNoticeBoard(ctx, p.x, p.y);
        },
      });
    }

    for (const n of npcs) {
      if (n.x < -ox - 50 || n.x > -ox + viewW + 50 || n.y < -oy - 50 || n.y > -oy + viewH + 50) continue;
      drawList.push({
        sortY: n.y + 26,
        draw: () => {
          SC.drawCharacter(ctx, n.x, n.y, T, n.role, n.dir, time, Boolean(n.moving), false);
          if (n.bubble) SC.drawBubble(ctx, n.x + 16, n.y, n.bubble, time);
        },
      });
    }

    // Player
    drawList.push({
      sortY: player.y + 26,
      draw: () => {
        SC.drawCharacter(ctx, player.x, player.y, T, player.role || "player", player.dir, player.animTime, player.moving, player.sprinting);
        if (player.bubble && player.bubbleTimer > 0) {
          SC.drawBubble(ctx, player.x + 16, player.y, player.bubble, time);
        }
      },
    });

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawList) item.draw();

    // 4. Gameplay FX Particles (Foot sprint dust, grass leaf burst!)
    for (const pt of fxParticles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 5. Drifting Ambient Leaves & Sunlit Motes (Environmental Juice)
    for (const lf of ambientLeaves) {
      lf.x = (lf.x + lf.vx * 0.016) % world.WIDTH;
      lf.y = (lf.y + lf.vy * 0.016 + Math.sin(time * 2 + lf.phase) * 0.35 + world.HEIGHT) % world.HEIGHT;
      if (lf.x < -ox - 10 || lf.x > -ox + viewW + 10 || lf.y < -oy - 10 || lf.y > -oy + viewH + 10) continue;
      if (lf.kind === "leaf") {
        ctx.fillStyle = "rgba(134, 239, 172, 0.75)";
        ctx.fillRect(Math.round(lf.x), Math.round(lf.y), 4, 2.5);
      } else {
        ctx.fillStyle = `rgba(254, 249, 195, ${0.28 + 0.2 * Math.sin(time * 3 + lf.phase)})`;
        ctx.beginPath();
        ctx.arc(lf.x, lf.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    // 6. Subtle Atmospheric Zone Lighting Tint
    const tint = P.zoneTints[currentZone?.tint || "outdoorWarm"];
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // 7. Smooth Fade / Iris Wipe Transition Curtain
    if (transition && transition.alpha > 0) {
      ctx.save();
      if (transition.type === "iris") {
        const maxR = Math.hypot(viewW / 2, viewH / 2);
        const openR = Math.max(0, maxR * (1 - transition.alpha));
        ctx.fillStyle = "#090d16";
        ctx.beginPath();
        ctx.rect(0, 0, viewW, viewH);
        ctx.arc(viewW / 2, viewH / 2, openR, 0, Math.PI * 2, true);
        ctx.fill("evenodd");
      } else if (transition.type === "battle_wipe") {
        const bands = 10;
        const bh = Math.ceil(viewH / bands);
        for (let i = 0; i < bands; i++) {
          const w = viewW * Math.min(1, transition.alpha * 1.25);
          ctx.fillStyle = transition.alpha < 0.35 && Math.floor(transition.alpha * 30) % 2 === 0 ? "#ffffff" : "#090d16";
          ctx.fillRect(i % 2 === 0 ? 0 : viewW - w, i * bh, w, bh + 1);
        }
      } else {
        ctx.fillStyle = `rgba(9, 13, 22, ${transition.alpha})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }
      ctx.restore();
    }
  }

  // Render crisp Minimap / Full Interactive Campus Map
  function renderMinimap(mctx, w, h, world, player, time, detailed = false) {
    const sx = w / world.WIDTH;
    const sy = h / world.HEIGHT;

    mctx.fillStyle = "#2d6a3e";
    mctx.fillRect(0, 0, w, h);

    // Draw roads & tall grass patches
    for (let r = 0; r < world.ROWS; r++) {
      for (let c = 0; c < world.COLS; c++) {
        const t = world.grid[r][c];
        if (t === 0) continue;
        mctx.fillStyle = t === 2 ? "#64748b" : t === 1 ? "#cbd5e1" : "#15803d";
        mctx.fillRect(c * world.TILE * sx, r * world.TILE * sy, Math.ceil(world.TILE * sx), Math.ceil(world.TILE * sy));
      }
    }

    // Fountain
    if (world.FOUNTAIN) {
      mctx.fillStyle = "#38bdf8";
      mctx.beginPath();
      mctx.arc(world.FOUNTAIN.cx * sx, world.FOUNTAIN.cy * sy, Math.max(3, world.FOUNTAIN.r * sx), 0, Math.PI * 2);
      mctx.fill();
    }

    // Buildings color-coded by role
    for (const b of world.BUILDINGS) {
      mctx.fillStyle =
        b.kind === "ndh" ? "#2563eb"
        : b.kind === "gym" ? "#f59e0b"
        : b.kind === "nvh" ? "#10b981"
        : b.kind === "parking" ? "#475569"
        : "#e2e8f0";
      mctx.fillRect(b.x * sx, b.y * sy, Math.max(3, b.w * sx), Math.max(3, b.h * sy));
      if (detailed) {
        mctx.fillStyle = "#0f172a";
        mctx.font = "800 8.5px 'Be Vietnam Pro', sans-serif";
        mctx.fillText(b.label, b.x * sx + 2, (b.y + b.h * 0.6) * sy);
      }
    }

    if (detailed) {
      mctx.fillStyle = "#fde047";
      mctx.font = "700 8.5px 'Be Vietnam Pro', sans-serif";
      mctx.fillText("← ĐH KHXH&NV / Bách Khoa", 6, h - 10);
      mctx.fillText("ĐH Quốc Tế →", w - 78, h - 10);
      mctx.fillStyle = "#bae6fd";
      mctx.fillText("Đài phun nước", world.FOUNTAIN.cx * sx - 28, world.FOUNTAIN.cy * sy - 10);
    }

    // Live pulsing player marker
    const px = (player.x + 16) * sx;
    const py = (player.y + 16) * sy;
    mctx.fillStyle = Math.floor(time * 4) % 2 === 0 ? "#fde047" : "#38bdf8";
    mctx.beginPath();
    mctx.arc(px, py, detailed ? 5 : 3.2, 0, Math.PI * 2);
    mctx.fill();
    mctx.strokeStyle = "#ffffff";
    mctx.lineWidth = 1.5;
    mctx.stroke();
  }

  function renderTransitionOverlay(ctx, viewW, viewH, transition) {
    if (!transition || transition.alpha <= 0) return;
    ctx.save();
    if (transition.type === "iris") {
      const maxR = Math.hypot(viewW / 2, viewH / 2);
      const openR = Math.max(0, maxR * (1 - transition.alpha));
      ctx.fillStyle = "#090d16";
      ctx.beginPath();
      ctx.rect(0, 0, viewW, viewH);
      ctx.arc(viewW / 2, viewH / 2, openR, 0, Math.PI * 2, true);
      ctx.fill("evenodd");
    } else if (transition.type === "battle_wipe") {
      const bands = 10;
      const bh = Math.ceil(viewH / bands);
      for (let i = 0; i < bands; i++) {
        const w = viewW * Math.min(1, transition.alpha * 1.25);
        ctx.fillStyle = transition.alpha < 0.35 && Math.floor(transition.alpha * 30) % 2 === 0 ? "#ffffff" : "#090d16";
        ctx.fillRect(i % 2 === 0 ? 0 : viewW - w, i * bh, w, bh + 1);
      }
    } else {
      ctx.fillStyle = `rgba(9, 13, 22, ${transition.alpha})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
    ctx.restore();
  }

  return { renderWorld, renderMinimap, renderTransitionOverlay };
})();
