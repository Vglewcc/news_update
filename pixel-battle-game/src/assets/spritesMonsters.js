/* ==========================================================================
   HCMUS RPG — Detailed Multi-Layered Monster Pixel Sprite Renderer
   Renders all 16 species (Front & Back/3-4 poses) with crisp outlines,
   2-3 tone shading, expressive eyes, elemental crests/tails/wings & shadows.
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.SpritesMonsters = (() => {
  function px(ctx, ox, oy, s, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(ox + x * s), Math.round(oy + y * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
  }

  function drawMonster(ctx, speciesId, cx, cy, scale = 3.0, time = 0, opts = {}) {
    const MD = window.HCMUSGame.MonsterData;
    const sp = MD.SPECIES[speciesId] || MD.SPECIES.bytefox;
    const C = sp.colors;
    const isBack = Boolean(opts.isBack);
    const isMega = Boolean(opts.isMega);
    const s = scale;
    const bob = Math.sin(time * (isMega ? 7 : 4.2)) * 1.4;
    const ox = cx - 16 * s + (opts.shakeX || 0);
    const oy = cy - 16 * s + bob * s + (opts.shakeY || 0);

    // Soft elliptical drop shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
    ctx.beginPath();
    ctx.ellipse(cx + (opts.shakeX || 0), cy + 13 * s, 11 * s, 3.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (opts.hitFlash) {
      ctx.save();
      ctx.filter = "brightness(3.5)";
    }

    const shape = sp.shape;

    if (shape === "fox") {
      // Multi-layered Fire/Psychic Fox (Bytefox / Prismyx)
      const tailWag = Math.sin(time * 7) * 1.4;
      // Glowing Elemental Tail (fluffy multi-layer)
      px(ctx, ox, oy, s, 21, 12 + tailWag, 9, 10, "#0f172a");
      px(ctx, ox, oy, s, 22, 13 + tailWag, 7, 8, C.accent);
      px(ctx, ox, oy, s, 24, 11 + tailWag, 5, 5, "#fef08a");
      // Legs & Paws
      px(ctx, ox, oy, s, 9, 22, 4, 6, "#0f172a"); px(ctx, ox, oy, s, 10, 23, 2, 4, C.shade);
      px(ctx, ox, oy, s, 17, 22, 4, 6, "#0f172a"); px(ctx, ox, oy, s, 18, 23, 2, 4, C.shade);
      // Body + Chest Ruff
      px(ctx, ox, oy, s, 8, 14, 14, 10, "#0f172a");
      px(ctx, ox, oy, s, 9, 15, 12, 8, C.main);
      px(ctx, ox, oy, s, 9, 19, 12, 4, C.shade);
      px(ctx, ox, oy, s, 11, 15, 7, 5, C.light);
      // Large Pointed Ears
      px(ctx, ox, oy, s, 6, 2, 5, 7, "#0f172a"); px(ctx, ox, oy, s, 7, 3, 3, 5, C.main); px(ctx, ox, oy, s, 8, 4, 1.5, 3, C.accent);
      px(ctx, ox, oy, s, 19, 2, 5, 7, "#0f172a"); px(ctx, ox, oy, s, 20, 3, 3, 5, C.main); px(ctx, ox, oy, s, 20.5, 4, 1.5, 3, C.accent);
      // Head
      px(ctx, ox, oy, s, 7, 6, 16, 10, "#0f172a");
      px(ctx, ox, oy, s, 8, 7, 14, 8, C.main);
      px(ctx, ox, oy, s, 9, 7, 10, 3, C.light);
      if (!isBack) {
        px(ctx, ox, oy, s, 10, 10, 2.5, 3, "#0f172a"); px(ctx, ox, oy, s, 10.5, 10.5, 1.2, 1.2, C.eye);
        px(ctx, ox, oy, s, 17.5, 10, 2.5, 3, "#0f172a"); px(ctx, ox, oy, s, 18, 10.5, 1.2, 1.2, C.eye);
        px(ctx, ox, oy, s, 14, 12.5, 2, 1.5, "#0f172a"); // Nose
      } else {
        // Back elemental rune stripe
        px(ctx, ox, oy, s, 13, 15, 4, 6, C.accent);
      }
    } else if (shape === "owl") {
      // Multi-layered Leaf/Math Owl (Florabio / Algebrowl)
      const flap = Math.sin(time * 6) * 1.2;
      // Spread Leaf/Rune Wings
      px(ctx, ox, oy, s, 2, 12 + flap, 7, 11, "#0f172a"); px(ctx, ox, oy, s, 3, 13 + flap, 5, 9, C.shade); px(ctx, ox, oy, s, 4, 14 + flap, 3, 5, C.accent);
      px(ctx, ox, oy, s, 23, 12 - flap, 7, 11, "#0f172a"); px(ctx, ox, oy, s, 24, 13 - flap, 5, 9, C.shade); px(ctx, ox, oy, s, 25, 14 - flap, 3, 5, C.accent);
      // Talons
      px(ctx, ox, oy, s, 11, 24, 3, 4, "#f59e0b"); px(ctx, ox, oy, s, 18, 24, 3, 4, "#f59e0b");
      // Plump Owl Body + Belly Feathers
      px(ctx, ox, oy, s, 7, 6, 18, 19, "#0f172a");
      px(ctx, ox, oy, s, 8, 7, 16, 17, C.main);
      px(ctx, ox, oy, s, 10, 14, 12, 9, C.light);
      px(ctx, ox, oy, s, 12, 16, 8, 2, C.accent); // Leaf bowtie / Math emblem
      // Ear Tufts / Sprout Crest
      px(ctx, ox, oy, s, 8, 2, 4, 5, "#0f172a"); px(ctx, ox, oy, s, 9, 3, 2, 4, C.accent);
      px(ctx, ox, oy, s, 20, 2, 4, 5, "#0f172a"); px(ctx, ox, oy, s, 21, 3, 2, 4, C.accent);
      if (!isBack) {
        px(ctx, ox, oy, s, 9.5, 9, 4.5, 4.5, "#ffffff"); px(ctx, ox, oy, s, 11, 10.5, 2, 2.5, "#0f172a"); px(ctx, ox, oy, s, 11.2, 10.5, 0.9, 0.9, C.eye);
        px(ctx, ox, oy, s, 18, 9, 4.5, 4.5, "#ffffff"); px(ctx, ox, oy, s, 19, 10.5, 2, 2.5, "#0f172a"); px(ctx, ox, oy, s, 19.2, 10.5, 0.9, 0.9, C.eye);
        px(ctx, ox, oy, s, 14.5, 12, 3, 2.5, "#f59e0b"); // Beak
      }
    } else if (shape === "otter") {
      // Aqua Otter / Fountain Spirit (Aqualily / Droplet)
      const tailS = Math.sin(time * 5.5) * 1.5;
      px(ctx, ox, oy, s, 20, 18 + tailS, 9, 6, "#0f172a"); px(ctx, ox, oy, s, 21, 19 + tailS, 7, 4, C.shade); px(ctx, ox, oy, s, 24, 19 + tailS, 3, 2, C.light);
      px(ctx, ox, oy, s, 8, 13, 15, 13, "#0f172a");
      px(ctx, ox, oy, s, 9, 14, 13, 11, C.main);
      px(ctx, ox, oy, s, 11, 16, 9, 7, C.light);
      // Leaf/Shell Shield on chest
      px(ctx, ox, oy, s, 13, 17, 5, 5, C.accent);
      // Round Head + Water Fin Crest
      px(ctx, ox, oy, s, 13, 2, 6, 5, "#0f172a"); px(ctx, ox, oy, s, 14, 3, 4, 4, C.accent);
      px(ctx, ox, oy, s, 8, 6, 15, 10, "#0f172a");
      px(ctx, ox, oy, s, 9, 7, 13, 8, C.main);
      px(ctx, ox, oy, s, 10, 7, 9, 3, C.light);
      if (!isBack) {
        px(ctx, ox, oy, s, 11, 10, 2.5, 2.8, "#0f172a"); px(ctx, ox, oy, s, 11.4, 10.4, 1, 1, "#ffffff");
        px(ctx, ox, oy, s, 17.5, 10, 2.5, 2.8, "#0f172a"); px(ctx, ox, oy, s, 17.9, 10.4, 1, 1, "#ffffff");
        px(ctx, ox, oy, s, 14.5, 12.2, 2, 1.4, "#0f172a");
      }
    } else if (shape === "bird") {
      // Quantum Lightning Phoenix (Photonix)
      const wing = Math.sin(time * 8.5) * 2.4;
      px(ctx, ox, oy, s, 1, 8 + wing, 11, 8, "#0f172a"); px(ctx, ox, oy, s, 2, 9 + wing, 9, 6, C.main); px(ctx, ox, oy, s, 3, 9 + wing, 7, 2.5, C.light); px(ctx, ox, oy, s, 2, 13 + wing, 6, 2, C.accent);
      px(ctx, ox, oy, s, 20, 8 - wing, 11, 8, "#0f172a"); px(ctx, ox, oy, s, 21, 9 - wing, 9, 6, C.main); px(ctx, ox, oy, s, 22, 9 - wing, 7, 2.5, C.light); px(ctx, ox, oy, s, 24, 13 - wing, 6, 2, C.accent);
      px(ctx, ox, oy, s, 10, 7, 12, 18, "#0f172a");
      px(ctx, ox, oy, s, 11, 8, 10, 16, C.main);
      px(ctx, ox, oy, s, 12, 13, 8, 8, C.light);
      px(ctx, ox, oy, s, 13, 2, 6, 6, C.accent); // Crown feathers
      if (!isBack) {
        px(ctx, ox, oy, s, 12, 10, 2.5, 2.5, "#0f172a"); px(ctx, ox, oy, s, 12.4, 10.3, 1, 1, C.eye);
        px(ctx, ox, oy, s, 17.5, 10, 2.5, 2.5, "#0f172a"); px(ctx, ox, oy, s, 17.9, 10.3, 1, 1, C.eye);
        px(ctx, ox, oy, s, 14.5, 12.2, 3, 2.5, "#ef4444");
      }
    } else if (shape === "slime_flask") {
      // Bubbling Chemistry Flask Spirit / Leaf Sprite
      const bub = Math.sin(time * 6) * 1.4;
      px(ctx, ox, oy, s, 12, 2, 8, 5, "#0f172a"); px(ctx, ox, oy, s, 13, 3, 6, 4, C.light);
      px(ctx, ox, oy, s, 14, -1 + bub, 4, 3, C.accent);
      px(ctx, ox, oy, s, 6, 8, 20, 18, "#0f172a");
      px(ctx, ox, oy, s, 7, 9, 18, 16, C.main);
      px(ctx, ox, oy, s, 8, 16, 16, 8, C.shade);
      px(ctx, ox, oy, s, 9, 10, 6, 4, C.light);
      px(ctx, ox, oy, s, 19, 18 - bub, 3, 3, C.accent);
      if (!isBack) {
        px(ctx, ox, oy, s, 10.5, 13, 2.8, 3.2, "#0f172a"); px(ctx, ox, oy, s, 11, 13.4, 1.1, 1.1, C.eye);
        px(ctx, ox, oy, s, 18.5, 13, 2.8, 3.2, "#0f172a"); px(ctx, ox, oy, s, 19, 13.4, 1.1, 1.1, C.eye);
      }
    } else if (shape === "mech_cat") {
      // Circuit Mech Cat / Electric Spark Rat (Voltchip / Sparkrat)
      const tailZ = Math.sin(time * 9) * 1.5;
      // Lightning bolt tail
      px(ctx, ox, oy, s, 21, 12 + tailZ, 4, 3, C.accent);
      px(ctx, ox, oy, s, 24, 9 + tailZ, 5, 3, C.accent);
      px(ctx, ox, oy, s, 26, 6 + tailZ, 4, 3, "#ffffff");
      // Ears / Antennas
      px(ctx, ox, oy, s, 7, 3, 4, 6, "#0f172a"); px(ctx, ox, oy, s, 8, 4, 2, 4, C.accent);
      px(ctx, ox, oy, s, 19, 3, 4, 6, "#0f172a"); px(ctx, ox, oy, s, 20, 4, 2, 4, C.accent);
      // Armored Body & Head
      px(ctx, ox, oy, s, 8, 8, 15, 17, "#0f172a");
      px(ctx, ox, oy, s, 9, 9, 13, 15, C.main);
      px(ctx, ox, oy, s, 10, 9, 11, 4, C.light);
      px(ctx, ox, oy, s, 11, 17, 9, 5, C.shade);
      px(ctx, ox, oy, s, 13, 18, 5, 3, C.accent); // Circuit core
      if (!isBack) {
        px(ctx, ox, oy, s, 10.5, 12, 2.8, 2.8, "#0f172a"); px(ctx, ox, oy, s, 11, 12.4, 1.2, 1.2, C.eye);
        px(ctx, ox, oy, s, 17.7, 12, 2.8, 2.8, "#0f172a"); px(ctx, ox, oy, s, 18.2, 12.4, 1.2, 1.2, C.eye);
      }
    } else if (shape === "dragon") {
      // Geo Tectonic Dragon (Terragon)
      px(ctx, ox, oy, s, 21, 18, 9, 6, "#0f172a"); px(ctx, ox, oy, s, 22, 19, 7, 4, C.shade); px(ctx, ox, oy, s, 25, 17, 3, 3, C.accent);
      // Crystal Back Spikes
      px(ctx, ox, oy, s, 13, 2, 6, 5, C.accent);
      px(ctx, ox, oy, s, 7, 6, 16, 20, "#0f172a");
      px(ctx, ox, oy, s, 8, 7, 14, 18, C.main);
      px(ctx, ox, oy, s, 10, 14, 10, 10, C.light);
      // Heavy Fists
      px(ctx, ox, oy, s, 3, 15, 6, 7, "#0f172a"); px(ctx, ox, oy, s, 4, 16, 4, 5, C.shade);
      px(ctx, ox, oy, s, 22, 15, 6, 7, "#0f172a"); px(ctx, ox, oy, s, 23, 16, 4, 5, C.shade);
      if (!isBack) {
        px(ctx, ox, oy, s, 10, 9.5, 3, 2.5, "#0f172a"); px(ctx, ox, oy, s, 10.6, 10, 1.4, 1.4, C.eye);
        px(ctx, ox, oy, s, 17, 9.5, 3, 2.5, "#0f172a"); px(ctx, ox, oy, s, 17.6, 10, 1.4, 1.4, C.eye);
      }
    } else if (shape === "boss_steel" || shape === "golem") {
      // Steel Golem / DRL-METAGOLEM / MEGA DRL-TITAN X!
      const pal = isMega
        ? { main: "#334155", shade: "#0f172a", light: "#f59e0b", accent: "#ec4899", eye: "#38bdf8" }
        : C;
      if (isMega) {
        for (let i = 0; i < 6; i++) {
          const ang = time * 3.5 + (i * Math.PI * 2) / 6;
          px(ctx, cx + Math.cos(ang) * 16 * s, cy + Math.sin(ang) * 10 * s, s, -1, -1, 2.4, 2.4, i % 2 === 0 ? "#f59e0b" : "#ec4899");
        }
      }
      // Heavy Steel Shoulders & Arms
      px(ctx, ox, oy, s, 2, 10, 7, 13, "#0f172a"); px(ctx, ox, oy, s, 3, 11, 5, 11, pal.shade); px(ctx, ox, oy, s, 3.5, 11.5, 4, 3, pal.light);
      px(ctx, ox, oy, s, 23, 10, 7, 13, "#0f172a"); px(ctx, ox, oy, s, 24, 11, 5, 11, pal.shade); px(ctx, ox, oy, s, 24.5, 11.5, 4, 3, pal.light);
      // Armored Torso
      px(ctx, ox, oy, s, 7, 5, 18, 21, "#0f172a");
      px(ctx, ox, oy, s, 8, 6, 16, 19, pal.main);
      px(ctx, ox, oy, s, 9, 6.5, 14, 4, pal.light);
      px(ctx, ox, oy, s, 9, 20, 14, 4.5, pal.shade);
      // Scanner Visor & Core Seal
      if (!isBack) {
        px(ctx, ox, oy, s, 10, 10, 12, 3.5, "#0f172a");
        px(ctx, ox, oy, s, 11, 10.8, 10, 2, pal.accent);
        px(ctx, ox, oy, s, 11 + ((time * 14) % 7), 10.8, 2.5, 2, "#ffffff");
        px(ctx, ox, oy, s, 12, 16, 8, 5, "#0f172a");
        px(ctx, ox, oy, s, 13, 17, 6, 3, pal.eye);
      }
    } else if (shape === "boss_ghost") {
      // GPA-PHANTOM REAPER (Ghost / Dark) with Spectral Integral Scythe!
      for (let i = 0; i < 4; i++) {
        const ang = time * 3 + (i * Math.PI * 2) / 4;
        px(ctx, cx + Math.cos(ang) * 15 * s, cy + Math.sin(ang) * 9 * s, s, -1, -1, 2.2, 2.6, i % 2 === 0 ? "#22d3ee" : "#c084fc");
      }
      // Scythe
      px(ctx, ox, oy, s, 26, 4, 2, 22, "#a855f7");
      px(ctx, ox, oy, s, 19, 3, 9, 2.4, "#22d3ee");
      px(ctx, ox, oy, s, 16, 5, 5, 2.2, "#e879f9");
      // Hooded Spectral Cloak
      px(ctx, ox, oy, s, 7, 3, 18, 22, "#090414");
      px(ctx, ox, oy, s, 8, 4, 16, 20, C.main);
      px(ctx, ox, oy, s, 10, 6, 12, 8, "#020617");
      if (!isBack) {
        px(ctx, ox, oy, s, 11, 8.5, 3.5, 2, C.eye); px(ctx, ox, oy, s, 17.5, 8.5, 3.5, 2, C.eye);
        px(ctx, ox, oy, s, 12, 12, 8, 1.5, "#f8fafc");
        // Glowing Red F Seal on chest
        px(ctx, ox, oy, s, 13, 16, 6, 5, "#090414");
        px(ctx, ox, oy, s, 14.5, 16.8, 3, 1, "#ef4444");
        px(ctx, ox, oy, s, 14.5, 16.8, 1, 3.4, "#ef4444");
        px(ctx, ox, oy, s, 14.5, 18.4, 2.2, 0.9, "#ef4444");
      }
    }

    if (opts.hitFlash) ctx.restore();
  }

  return { drawMonster };
})();
