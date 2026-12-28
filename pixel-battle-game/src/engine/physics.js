/* ==========================================================================
   HCMUS RPG — Physics, AABB Collision, Smooth Corner Sliding & Triggers
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.Physics = (() => {
  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function isPositionBlocked(map, x, y, npcs, ignoreNpcId = null) {
    // Feet hitbox (16x12 px centered at character's feet -> natural 2.5D head overlap!)
    const hx = x + 8;
    const hy = y + 18;
    const hw = 16;
    const hh = 12;

    if (hx < map.TILE * 1.4 || hx + hw > map.WIDTH - map.TILE * 1.4 || hy < map.TILE * 1.2 || hy + hh > map.HEIGHT - map.TILE * 1.4) {
      return true;
    }

    // Buildings solid base (leaving top roof overhang walkable behind for true 2.5D depth!)
    for (const b of map.BUILDINGS) {
      const topInset = b.kind === "gym" ? 18 : 14;
      if (rectsOverlap(hx, hy, hw, hh, b.x + 2, b.y + topInset, b.w - 4, b.h - topInset - 2)) {
        return true;
      }
    }

    // Fountain circular water collider
    if (map.FOUNTAIN) {
      const cx = hx + hw / 2;
      const cy = hy + hh / 2;
      const dist = Math.hypot(cx - map.FOUNTAIN.cx, cy - map.FOUNTAIN.cy);
      if (dist < map.FOUNTAIN.r + 4) return true;
    }

    // Iconic HCMUS Stone Monument Wall & Guard Booth (open roadway gap between inox gate & booth!)
    if (map.MAIN_GATE) {
      const gx = map.MAIN_GATE.x;
      const gy = map.MAIN_GATE.y;
      if (rectsOverlap(hx, hy, hw, hh, gx - 2, gy - 4, 192, 34)) return true; // Stone wall + inox fence
      if (rectsOverlap(hx, hy, hw, hh, gx + 265, gy - 12, 36, 36)) return true; // Security guard booth
    }

    // Solid props (tree trunks, benches, notice boards)
    for (const p of map.PROPS) {
      if (!p.solid) continue;
      if (p.type === "tree") {
        if (rectsOverlap(hx, hy, hw, hh, p.x + 8, p.y + 16, 16, 12)) return true;
      } else if (p.type === "bench") {
        if (rectsOverlap(hx, hy, hw, hh, p.x + 2, p.y + 6, 36, 12)) return true;
      } else if (p.type === "board") {
        if (rectsOverlap(hx, hy, hw, hh, p.x + 2, p.y + 12, 30, 14)) return true;
      }
    }

    // NPCs
    for (const n of npcs) {
      if (n.id === ignoreNpcId) continue;
      if (rectsOverlap(hx, hy, hw, hh, n.x + 8, n.y + 16, 16, 12)) return true;
    }

    return false;
  }

  // Smooth sub-pixel movement with automatic corner sliding!
  function moveWithCornerSlide(map, entity, vx, vy, npcs) {
    let movedX = false;
    let movedY = false;

    // Horizontal pass + vertical corner slide assist
    if (vx !== 0) {
      if (!isPositionBlocked(map, entity.x + vx, entity.y, npcs, entity.id)) {
        entity.x += vx;
        movedX = true;
      } else if (vy === 0) {
        const slide = 10;
        if (!isPositionBlocked(map, entity.x + vx, entity.y - slide, npcs, entity.id)) {
          entity.y -= Math.min(Math.abs(vx), 1.8);
          movedY = true;
        } else if (!isPositionBlocked(map, entity.x + vx, entity.y + slide, npcs, entity.id)) {
          entity.y += Math.min(Math.abs(vx), 1.8);
          movedY = true;
        }
      }
    }

    // Vertical pass + horizontal corner slide assist
    if (vy !== 0) {
      if (!isPositionBlocked(map, entity.x, entity.y + vy, npcs, entity.id)) {
        entity.y += vy;
        movedY = true;
      } else if (vx === 0) {
        const slide = 10;
        if (!isPositionBlocked(map, entity.x - slide, entity.y + vy, npcs, entity.id)) {
          entity.x -= Math.min(Math.abs(vy), 1.8);
          movedX = true;
        } else if (!isPositionBlocked(map, entity.x + slide, entity.y + vy, npcs, entity.id)) {
          entity.x += Math.min(Math.abs(vy), 1.8);
          movedX = true;
        }
      }
    }

    return movedX || movedY;
  }

  function getTileAt(map, px, py) {
    const c = Math.floor(px / map.TILE);
    const r = Math.floor(py / map.TILE);
    if (r < 0 || r >= map.ROWS || c < 0 || c >= map.COLS) return 0;
    return map.grid[r][c];
  }

  function moveInsideRoom(room, entity, vx, vy, npcs) {
    const Interiors = window.HCMUSGame.Interiors;
    let moved = false;
    if (vx !== 0) {
      if (!Interiors.isInteriorBlocked(room, entity.x + vx, entity.y, npcs)) {
        entity.x += vx; moved = true;
      } else if (vy === 0) {
        if (!Interiors.isInteriorBlocked(room, entity.x + vx, entity.y - 8, npcs)) { entity.y -= Math.min(Math.abs(vx), 1.6); moved = true; }
        else if (!Interiors.isInteriorBlocked(room, entity.x + vx, entity.y + 8, npcs)) { entity.y += Math.min(Math.abs(vx), 1.6); moved = true; }
      }
    }
    if (vy !== 0) {
      if (!Interiors.isInteriorBlocked(room, entity.x, entity.y + vy, npcs)) {
        entity.y += vy; moved = true;
      } else if (vx === 0) {
        if (!Interiors.isInteriorBlocked(room, entity.x - 8, entity.y + vy, npcs)) { entity.x -= Math.min(Math.abs(vy), 1.6); moved = true; }
        else if (!Interiors.isInteriorBlocked(room, entity.x + 8, entity.y + vy, npcs)) { entity.x += Math.min(Math.abs(vy), 1.6); moved = true; }
      }
    }
    return moved;
  }

  return { isPositionBlocked, moveWithCornerSlide, moveInsideRoom, getTileAt };
})();
