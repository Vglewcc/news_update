/* ==========================================================================
   HCMUS RPG — High-Detail Pokémon-Style Character, Portrait & Battle Trainer Art
   - Overworld Sprites (4 directions, idle breathing, 4-frame walk & sprint)
   - Dedicated 128x128 HD Bust Portraits for every role + both Bosses
   - High-Detail Battle Back/3-4 Sprite for the HCMUS White-Polo Student!
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.SpritesChars = (() => {
  const INK = "#0b1120";

  const OUTFITS = {
    player: {
      hair: "#1e293b", hairHi: "#475569", skin: "#fbd4b4", skinShade: "#e8b38c",
      shirt: "#f8fafc", shirtShade: "#e2e8f0", shoulder: "#0f2557", collar: "#ffffff",
      pants: "#1e293b", shoe: "#2563eb", backpack: "#1e3a8a", style: "raglan", eye: "#1e3a8a",
    },
    navy: {
      hair: "#27272a", hairHi: "#52525b", skin: "#f7cfaa", skinShade: "#e0ae84",
      shirt: "#0f2557", shirtShade: "#09183b", shoulder: "#0f2557", collar: "#f8fafc",
      pants: "#334155", shoe: "#e2e8f0", style: "navy_polo", eye: "#0f172a",
    },
    maroon: {
      hair: "#3b1d12", hairHi: "#6d3b27", skin: "#fbd4b4", skinShade: "#e8b38c",
      shirt: "#6b1b29", shirtShade: "#4c101b", shoulder: "#6b1b29", collar: "#ffffff",
      pants: "#1e293b", shoe: "#0f172a", style: "maroon_polo", hairLong: true, eye: "#451a03",
    },
    prof: {
      hair: "#94a3b8", hairHi: "#e2e8f0", skin: "#f6c9a4", skinShade: "#dfaa80",
      shirt: "#f8fafc", shirtShade: "#dbeafe", shoulder: "#ffffff", collar: "#2563eb",
      pants: "#334155", shoe: "#451a03", glasses: true, mustache: true, coat: true, tie: "#dc2626", eye: "#334155",
    },
    assist: {
      hair: "#3f2e21", hairHi: "#78573f", skin: "#fbd4b4", skinShade: "#e8b38c",
      shirt: "#e0f2fe", shirtShade: "#bae6fd", shoulder: "#38bdf8", collar: "#ffffff",
      pants: "#1e3a8a", shoe: "#0284c7", coat: true, ponytail: true, eye: "#0369a1",
    },
    guard: {
      hair: "#1e293b", hairHi: "#475569", skin: "#eab68e", skinShade: "#cf966b",
      shirt: "#7dd3fc", shirtShade: "#38bdf8", shoulder: "#0284c7", collar: "#0369a1",
      pants: "#0f172a", shoe: "#090d16", cap: "#0f2557", badge: true, eye: "#0f172a",
    },
    nurse: {
      hair: "#ec4899", hairHi: "#fbcfe8", skin: "#fde0c8", skinShade: "#eec09e",
      shirt: "#fce7f3", shirtShade: "#fbcfe8", shoulder: "#f472b6", collar: "#ffffff",
      pants: "#be185d", shoe: "#f8fafc", cap: "#ffffff", nurseCap: true, hairLong: true, eye: "#be185d",
    },
    shop: {
      hair: "#5c2d0e", hairHi: "#92400e", skin: "#f7cfaa", skinShade: "#e0ae84",
      shirt: "#f8fafc", shirtShade: "#e2e8f0", shoulder: "#16a34a", collar: "#15803d",
      pants: "#1e293b", shoe: "#166534", apron: "#16a34a", cap: "#15803d", eye: "#14532d",
    },
    gym: {
      hair: "#b91c1c", hairHi: "#f87171", skin: "#f0be96", skinShade: "#d69c72",
      shirt: "#f59e0b", shirtShade: "#d97706", shoulder: "#1e293b", collar: "#fef08a",
      pants: "#0f172a", shoe: "#ef4444", headband: "#dc2626", spiky: true, eye: "#991b1b",
    },
    rival: {
      hair: "#0f172a", hairHi: "#38bdf8", skin: "#fbd4b4", skinShade: "#e8b38c",
      shirt: "#1e293b", shirtShade: "#0f172a", shoulder: "#f97316", collar: "#38bdf8",
      pants: "#0f172a", shoe: "#f97316", spiky: true, eye: "#0284c7",
    },
  };

  function ell(ctx, cx, cy, rx, ry, fill, stroke = INK, lw = 1.2) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  function rrect(ctx, x, y, w, h, r, fill, stroke = INK, lw = 1.2) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  // ========================================================================
  // 1. HIGH-DETAIL OVERWORLD CHARACTER SPRITE (32x32 HD-2D Pokémon Style)
  // ========================================================================
  function drawCharacter(ctx, x, y, size = 32, role = "player", dir = "down", animTime = 0, moving = false, sprinting = false) {
    const o = OUTFITS[role] || OUTFITS.player;
    const u = size / 32;
    const lw = Math.max(1.0, 1.15 * u);
    const walkFreq = sprinting ? 13 : 8.5;
    const stride = moving ? Math.sin(animTime * walkFreq) : 0;
    const bounce = moving ? Math.abs(Math.sin(animTime * walkFreq)) * 2.0 * u : Math.sin(animTime * 2.6) * 0.65 * u;

    const X = (v) => x + v * u;
    const Y = (v) => y + v * u - bounce;
    const S = (v) => v * u;

    // Grounded elliptical shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.32)";
    ctx.beginPath();
    ctx.ellipse(x + 16 * u, y + 29.5 * u, 9.5 * u, 3.6 * u, 0, 0, Math.PI * 2);
    ctx.fill();

    const isSide = dir === "left" || dir === "right";
    const flip = dir === "left" ? -1 : 1;

    ctx.save();
    if (isSide && flip === -1) {
      ctx.translate(x + 32 * u, 0);
      ctx.scale(-1, 1);
      x = 0;
    }

    const pxX = (v) => (isSide && flip === -1 ? v * u : x + v * u);
    const lFoot = stride * 2.6;
    const rFoot = -stride * 2.6;

    // --- LEGS & SNEAKERS ---
    if (!isSide) {
      // Left leg
      rrect(ctx, pxX(10.5), Y(22.5 + Math.min(0, lFoot * 0.5)), S(4.5), S(5.2), S(1.4), o.pants, INK, lw);
      rrect(ctx, pxX(9.8), Y(26.4 + Math.min(0, lFoot * 0.6)), S(5.6), S(3.2), S(1.4), o.shoe, INK, lw);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(pxX(10.5), Y(28.3 + Math.min(0, lFoot * 0.6)), S(4.2), S(0.9));
      // Right leg
      rrect(ctx, pxX(17.0), Y(22.5 + Math.min(0, rFoot * 0.5)), S(4.5), S(5.2), S(1.4), o.pants, INK, lw);
      rrect(ctx, pxX(16.6), Y(26.4 + Math.min(0, rFoot * 0.6)), S(5.6), S(3.2), S(1.4), o.shoe, INK, lw);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(pxX(17.3), Y(28.3 + Math.min(0, rFoot * 0.6)), S(4.2), S(0.9));
    } else {
      // Side stride legs
      rrect(ctx, pxX(13.5 + rFoot * 0.8), Y(22.5), S(4.6), S(5.2), S(1.4), o.pants, INK, lw);
      rrect(ctx, pxX(13.2 + rFoot * 0.8), Y(26.5), S(6.2), S(3.0), S(1.4), o.shoe, INK, lw);
      rrect(ctx, pxX(13.5 + lFoot * 0.8), Y(22.5), S(4.6), S(5.2), S(1.4), o.pants, INK, lw);
      rrect(ctx, pxX(13.2 + lFoot * 0.8), Y(26.5), S(6.4), S(3.0), S(1.4), o.shoe, INK, lw);
    }

    // --- BACKPACK (side/back view for Player) ---
    if (o.backpack && isSide) {
      rrect(ctx, pxX(7.5), Y(14.5), S(5.5), S(9.2), S(2), o.backpack, INK, lw);
    }

    // --- TORSO, SHIRT, SLEEVES & ARMS ---
    if (!isSide) {
      // Arms with sleeve + skin hand
      const armL = Y(15.2 + rFoot * 0.35);
      const armR = Y(15.2 + lFoot * 0.35);
      rrect(ctx, pxX(6.4), armL, S(3.8), S(5.4), S(1.6), o.shoulder, INK, lw);
      ell(ctx, pxX(8.3), armL + S(6.2), S(1.7), S(1.7), o.skin, INK, lw * 0.9);
      rrect(ctx, pxX(21.8), armR, S(3.8), S(5.4), S(1.6), o.shoulder, INK, lw);
      ell(ctx, pxX(23.7), armR + S(6.2), S(1.7), S(1.7), o.skin, INK, lw * 0.9);

      // Main torso polo/coat
      rrect(ctx, pxX(9.4), Y(13.8), S(13.2), S(10.0), S(2.8), o.shirt, INK, lw);
      // Raglan navy shoulders on HCMUS White Polo!
      if (o.style === "raglan") {
        rrect(ctx, pxX(9.4), Y(13.8), S(3.4), S(4.2), S(1.2), o.shoulder, null);
        rrect(ctx, pxX(19.2), Y(13.8), S(3.4), S(4.2), S(1.2), o.shoulder, null);
      }
      // Collar trim
      rrect(ctx, pxX(12.2), Y(13.2), S(7.6), S(2.2), S(1.0), o.collar, INK, lw * 0.8);

      if (dir === "down") {
        if (o.style === "raglan") {
          // Navy button placket + circular blue HCMUS chest crest
          ctx.fillStyle = "#0f2557"; ctx.fillRect(pxX(15.2), Y(15.2), S(1.6), S(3.6));
          ell(ctx, pxX(19.0), Y(17.5), S(1.6), S(1.6), "#2563eb", "#ffffff", lw * 0.6);
        }
        if (o.coat) {
          ctx.fillStyle = "#bae6fd"; ctx.fillRect(pxX(14.0), Y(15.4), S(4.0), S(7.6));
          if (o.tie) { ctx.fillStyle = o.tie; ctx.fillRect(pxX(15.3), Y(15.4), S(1.4), S(5.5)); }
        }
        if (o.apron) {
          rrect(ctx, pxX(11.0), Y(16.6), S(10.0), S(6.8), S(1.2), o.apron, INK, lw * 0.7);
        }
        if (o.badge) {
          ctx.fillStyle = "#facc15"; ctx.fillRect(pxX(18.0), Y(16.8), S(2.2), S(2.0));
          ctx.fillStyle = "#0f172a"; ctx.fillRect(pxX(9.8), Y(21.6), S(12.4), S(1.6));
        }
      } else if (dir === "up") {
        if (o.backpack) {
          rrect(ctx, pxX(10.4), Y(14.5), S(11.2), S(8.6), S(2.2), o.backpack, INK, lw);
          rrect(ctx, pxX(12.2), Y(18.5), S(7.6), S(3.4), S(1.0), "#2563eb", INK, lw * 0.7);
        } else if (o.style === "navy_polo") {
          ctx.fillStyle = "#e2e8f0";
          ctx.fillRect(pxX(12.0), Y(16.5), S(8.0), S(1.1));
          ctx.fillRect(pxX(12.8), Y(18.4), S(6.4), S(1.1));
        }
      }
    } else {
      // Side Torso & Swinging Arm
      rrect(ctx, pxX(11.0), Y(13.8), S(10.2), S(10.0), S(2.6), o.shirt, INK, lw);
      rrect(ctx, pxX(13.0 + lFoot * 0.4), Y(15.0), S(4.5), S(6.0), S(1.8), o.shoulder, INK, lw);
      ell(ctx, pxX(15.2 + lFoot * 0.4), Y(21.6), S(1.8), S(1.8), o.skin, INK, lw * 0.9);
    }

    // --- HEAD, SCULPTED HAIR & EXPRESSIVE FACE ---
    if (o.hairLong) {
      rrect(ctx, pxX(8.6), Y(7.5), S(14.8), S(9.5), S(4.2), o.hair, INK, lw);
    }
    // Rounded Head Base
    ell(ctx, pxX(16.0), Y(8.8), S(7.4), S(6.8), o.skin, INK, lw);

    // Sculpted Hair Cap + Bangs + Highlights
    ctx.beginPath();
    ctx.ellipse(pxX(16.0), Y(6.5), S(7.8), S(5.4), 0, Math.PI, Math.PI * 2);
    ctx.lineTo(pxX(23.5), Y(8.8));
    if (dir === "up") {
      ctx.lineTo(pxX(22.5), Y(13.5));
      ctx.lineTo(pxX(9.5), Y(13.5));
    } else {
      ctx.lineTo(pxX(21.5), Y(6.8));
      ctx.lineTo(pxX(19.0), Y(8.6));
      ctx.lineTo(pxX(16.0), Y(6.2));
      ctx.lineTo(pxX(13.0), Y(8.6));
      ctx.lineTo(pxX(10.5), Y(6.8));
    }
    ctx.lineTo(pxX(8.5), Y(8.8));
    ctx.closePath();
    ctx.fillStyle = o.hair; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();

    // Hair highlight shine arc
    ell(ctx, pxX(14.0), Y(4.2), S(3.2), S(1.1), o.hairHi, null);

    if (o.spiky) {
      ctx.fillStyle = o.hair;
      ctx.beginPath();
      ctx.moveTo(pxX(11), Y(3.5)); ctx.lineTo(pxX(9), Y(0.5)); ctx.lineTo(pxX(14.5), Y(2.2));
      ctx.lineTo(pxX(16.5), Y(0)); ctx.lineTo(pxX(19), Y(2.4)); ctx.lineTo(pxX(23), Y(0.8)); ctx.lineTo(pxX(21.5), Y(4));
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.9; ctx.stroke();
    }

    // Face features (Down or Side)
    if (dir === "down") {
      // Eyes with iris & white catchlight!
      ell(ctx, pxX(13.0), Y(10.0), S(1.35), S(1.65), INK, null);
      ell(ctx, pxX(12.6), Y(9.4), S(0.55), S(0.55), "#ffffff", null);
      ell(ctx, pxX(19.0), Y(10.0), S(1.35), S(1.65), INK, null);
      ell(ctx, pxX(18.6), Y(9.4), S(0.55), S(0.55), "#ffffff", null);
      // Warm blush cheeks
      ell(ctx, pxX(10.8), Y(11.6), S(1.1), S(0.65), "rgba(244,114,182,0.45)", null);
      ell(ctx, pxX(21.2), Y(11.6), S(1.1), S(0.65), "rgba(244,114,182,0.45)", null);
      if (o.glasses) {
        rrect(ctx, pxX(10.6), Y(8.6), S(4.6), S(3.0), S(0.8), "rgba(224,242,254,0.45)", "#d97706", lw * 0.8);
        rrect(ctx, pxX(16.8), Y(8.6), S(4.6), S(3.0), S(0.8), "rgba(224,242,254,0.45)", "#d97706", lw * 0.8);
      }
      if (o.mustache) {
        rrect(ctx, pxX(13.5), Y(12.2), S(5.0), S(1.4), S(0.7), "#e2e8f0", INK, lw * 0.5);
      } else {
        ctx.strokeStyle = "#9a3412"; ctx.lineWidth = lw * 0.7;
        ctx.beginPath(); ctx.arc(pxX(16.0), Y(12.2), S(1.4), 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    } else if (isSide) {
      ell(ctx, pxX(19.4), Y(10.0), S(1.3), S(1.65), INK, null);
      ell(ctx, pxX(19.6), Y(9.4), S(0.5), S(0.5), "#ffffff", null);
      if (o.glasses) {
        rrect(ctx, pxX(17.5), Y(8.6), S(4.4), S(3.0), S(0.8), "rgba(224,242,254,0.45)", "#d97706", lw * 0.8);
      }
    }

    // Accessories (Cap, Nurse Cap, Headband)
    if (o.cap) {
      rrect(ctx, pxX(9.2), Y(2.0), S(13.6), S(3.4), S(1.5), o.cap, INK, lw);
      if (o.nurseCap) {
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(pxX(15.2), Y(2.6), S(1.6), S(2.4));
        ctx.fillRect(pxX(14.5), Y(3.2), S(3.0), S(1.2));
      } else {
        ctx.fillStyle = "#facc15";
        ctx.fillRect(pxX(14.8), Y(2.8), S(2.4), S(1.6));
      }
    }
    if (o.headband) {
      rrect(ctx, pxX(8.6), Y(6.2), S(14.8), S(2.1), S(0.8), o.headband, INK, lw * 0.8);
    }

    ctx.restore();
  }

  // ========================================================================
  // 2. TRUE HD RPG BUST PORTRAIT (128x128 Backing Resolution!)
  // ========================================================================
  function drawPortrait(ctx, role = "prof") {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const u = W / 64;
    ctx.clearRect(0, 0, W, H);

    // Boss 1 & Boss 2 Dramatic Monster Portraits!
    if (role === "boss_drl" || role === "boss_gpa") {
      const g = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.08, W * 0.5, H * 0.5, W * 0.65);
      g.addColorStop(0, role === "boss_drl" ? "#991b1b" : "#581c87");
      g.addColorStop(1, "#090d16");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      if (window.HCMUSGame.SpritesMonsters) {
        window.HCMUSGame.SpritesMonsters.drawMonster(ctx, role === "boss_drl" ? "drl_metagolem" : "gpa_phantom", W * 0.5, H * 0.52, 1.85 * u, 0.4);
      }
      return;
    }

    const o = OUTFITS[role] || OUTFITS.player;
    const lw = 1.6 * u;
    const X = (v) => v * u;
    const Y = (v) => v * u;
    const S = (v) => v * u;

    // Warm RPG Portrait Backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#1d4ed8");
    bg.addColorStop(1, "#0f172a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    // Subtle decorative light ring behind bust
    ell(ctx, X(32), Y(30), S(24), S(24), "rgba(56,189,248,0.16)", null);

    // Shoulders & Clothing Bust
    rrect(ctx, X(8), Y(44), S(48), S(24), S(14), o.shirt, INK, lw);
    if (o.style === "raglan") {
      rrect(ctx, X(8), Y(44), S(14), S(22), S(10), o.shoulder, INK, lw);
      rrect(ctx, X(42), Y(44), S(14), S(22), S(10), o.shoulder, INK, lw);
      ctx.fillStyle = "#0f2557"; ctx.fillRect(X(30), Y(48), S(4), S(14));
      ell(ctx, X(41), Y(54), S(3.5), S(3.5), "#2563eb", "#ffffff", lw * 0.6);
    }
    if (o.coat) {
      ctx.fillStyle = "#bae6fd"; ctx.fillRect(X(24), Y(46), S(16), S(18));
      if (o.tie) {
        ctx.fillStyle = o.tie;
        ctx.beginPath(); ctx.moveTo(X(30), Y(47)); ctx.lineTo(X(34), Y(47)); ctx.lineTo(X(35), Y(62)); ctx.lineTo(X(29), Y(62)); ctx.closePath(); ctx.fill();
      }
    }
    // Collar & Neck
    rrect(ctx, X(26), Y(38), S(12), S(10), S(3), o.skinShade, INK, lw * 0.8);
    rrect(ctx, X(21), Y(43), S(22), S(6), S(2.5), o.collar, INK, lw * 0.9);

    // Back Hair for long hair roles
    if (o.hairLong) rrect(ctx, X(13), Y(18), S(38), S(32), S(12), o.hair, INK, lw);

    // Ears & Sculpted Anime Face
    ell(ctx, X(16), Y(29), S(3.5), S(4.8), o.skin, INK, lw * 0.85);
    ell(ctx, X(48), Y(29), S(3.5), S(4.8), o.skin, INK, lw * 0.85);
    ell(ctx, X(32), Y(27), S(16), S(16.5), o.skin, INK, lw);

    // Hair Crown & Styled Bangs
    ctx.beginPath();
    ctx.ellipse(X(32), Y(20), S(17.5), S(13.5), 0, Math.PI, Math.PI * 2);
    ctx.lineTo(X(49), Y(27));
    ctx.lineTo(X(44), Y(20));
    ctx.lineTo(X(38), Y(24));
    ctx.lineTo(X(32), Y(18));
    ctx.lineTo(X(26), Y(24));
    ctx.lineTo(X(20), Y(20));
    ctx.lineTo(X(15), Y(27));
    ctx.closePath();
    ctx.fillStyle = o.hair; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
    ell(ctx, X(28), Y(13), S(7.5), S(2.2), o.hairHi, null);

    // Expressive Portrait Eyes (Sclera + Iris + Pupil + Catchlight!)
    [24.5, 39.5].forEach((ex) => {
      ell(ctx, X(ex), Y(29), S(3.8), S(4.2), "#ffffff", INK, lw * 0.85);
      ell(ctx, X(ex), Y(29.4), S(2.5), S(2.9), o.eye || "#1e3a8a", null);
      ell(ctx, X(ex), Y(29.6), S(1.4), S(1.6), INK, null);
      ell(ctx, X(ex - 1.1), Y(27.8), S(1.1), S(1.1), "#ffffff", null);
    });
    // Eyebrows
    ctx.strokeStyle = o.hair; ctx.lineWidth = lw * 1.1; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(X(20.5), Y(23.5)); ctx.lineTo(X(28.5), Y(23.8)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(35.5), Y(23.8)); ctx.lineTo(X(43.5), Y(23.5)); ctx.stroke();

    // Blush & Nose & Smile
    ell(ctx, X(20), Y(33.5), S(2.4), S(1.3), "rgba(244,114,182,0.4)", null);
    ell(ctx, X(44), Y(33.5), S(2.4), S(1.3), "rgba(244,114,182,0.4)", null);
    ctx.strokeStyle = "#9a3412"; ctx.lineWidth = lw * 0.9;
    ctx.beginPath(); ctx.arc(X(32), Y(35.2), S(3.5), 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();

    if (o.glasses) {
      rrect(ctx, X(18.5), Y(25), S(11.5), S(8), S(2.5), "rgba(224,242,254,0.35)", "#d97706", lw);
      rrect(ctx, X(34), Y(25), S(11.5), S(8), S(2.5), "rgba(224,242,254,0.35)", "#d97706", lw);
      ctx.strokeStyle = "#d97706"; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(X(30), Y(29)); ctx.lineTo(X(34), Y(29)); ctx.stroke();
    }
    if (o.mustache) {
      rrect(ctx, X(25), Y(34.5), S(14), S(3.4), S(1.7), "#e2e8f0", INK, lw * 0.7);
    }
    if (o.cap) {
      rrect(ctx, X(16), Y(5), S(32), S(9), S(4), o.cap, INK, lw);
      if (o.nurseCap) {
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(X(30), Y(6.8), S(4), S(5.5));
        ctx.fillRect(X(28.2), Y(8.5), S(7.6), S(2.2));
      } else {
        ell(ctx, X(32), Y(9.5), S(2.8), S(2.4), "#facc15", INK, lw * 0.7);
      }
    }
    if (o.headband) {
      rrect(ctx, X(15), Y(16), S(34), S(4.5), S(1.5), o.headband, INK, lw * 0.85);
    }
  }

  // ========================================================================
  // 3. HIGH-DETAIL BATTLE BACK/3-4 TRAINER SPRITE: SINH VIÊN HCMUS ÁO TRẮNG!
  //    (Used when the Student DIRECTLY battles Boss 1 ĐRL & Boss 2 GPA!)
  // ========================================================================
  function drawStudentBattleBack(ctx, cx, cy, scale = 3.5, time = 0, opts = {}) {
    const u = scale * 0.54;
    const lw = Math.max(1.3, 1.45 * u);
    const bob = Math.sin(time * 4.2) * 1.8 * u;
    const ox = cx - 32 * u + (opts.shakeX || 0);
    const oy = cy - 32 * u + bob + (opts.shakeY || 0);
    const X = (v) => ox + v * u;
    const Y = (v) => oy + v * u;
    const S = (v) => v * u;

    // Drop Shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
    ctx.beginPath();
    ctx.ellipse(cx + (opts.shakeX || 0), cy + 25 * u, 21 * u, 6 * u, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (opts.hitFlash) ctx.filter = "brightness(3.2)";

    // Dark Navy Jeans Lower Stance
    rrect(ctx, X(18), Y(47), S(11), S(12), S(3), "#1e293b", INK, lw);
    rrect(ctx, X(33), Y(47), S(11), S(12), S(3), "#1e293b", INK, lw);

    // RIGHT COMMANDING ARM (Extended forward pointing toward Boss!)
    ctx.beginPath();
    ctx.moveTo(X(42), Y(26));
    ctx.lineTo(X(56), Y(21));
    ctx.lineTo(X(58), Y(29));
    ctx.lineTo(X(44), Y(36));
    ctx.closePath();
    ctx.fillStyle = "#0f2557"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
    // White sleeve cuff trim
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = lw * 1.4;
    ctx.beginPath(); ctx.moveTo(X(53.5), Y(22)); ctx.lineTo(X(55.5), Y(29.5)); ctx.stroke();
    // Commanding hand + glowing fit@hcmus Student ID / Code Tablet!
    ell(ctx, X(58), Y(24.5), S(4.2), S(3.8), "#fbd4b4", INK, lw);
    rrect(ctx, X(53), Y(11), S(9.5), S(11.5), S(2), "#0f172a", "#38bdf8", lw);
    rrect(ctx, X(54.5), Y(12.5), S(6.5), S(8.5), S(1), "#38bdf8", null);
    ctx.fillStyle = "#fef08a"; ctx.fillRect(X(55.6), Y(14.5), S(4.2), S(1.5));
    ctx.fillStyle = "#ffffff"; ctx.fillRect(X(55.6), Y(17.5), S(3.5), S(1.2));

    // TORSO — Official HCMUS White Raglan Polo Shirt (3/4 Dynamic Angle!)
    ctx.beginPath();
    ctx.moveTo(X(16), Y(24));
    ctx.lineTo(X(45), Y(24));
    ctx.lineTo(X(44), Y(49));
    ctx.lineTo(X(17), Y(49));
    ctx.closePath();
    const shirtG = ctx.createLinearGradient(X(16), Y(24), X(45), Y(49));
    shirtG.addColorStop(0, "#ffffff");
    shirtG.addColorStop(0.75, "#f1f5f9");
    shirtG.addColorStop(1, "#cbd5e1");
    ctx.fillStyle = shirtG; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();

    // Iconic Dark Navy Raglan Left Shoulder & Sleeve (exact HCMUS uniform!)
    ctx.beginPath();
    ctx.moveTo(X(22), Y(23));
    ctx.lineTo(X(10), Y(28));
    ctx.lineTo(X(8), Y(41));
    ctx.lineTo(X(18), Y(42));
    ctx.lineTo(X(20), Y(32));
    ctx.closePath();
    ctx.fillStyle = "#0f2557"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
    // White ribbed cuff trim + left forearm
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = lw * 1.4;
    ctx.beginPath(); ctx.moveTo(X(8.5), Y(39.5)); ctx.lineTo(X(17.5), Y(40.5)); ctx.stroke();
    ell(ctx, X(13), Y(44), S(3.6), S(3.6), "#fbd4b4", INK, lw);

    // Sculpted White Polo Collar with Navy Stripe
    rrect(ctx, X(22), Y(20.5), S(18), S(5.2), S(2.2), "#ffffff", INK, lw);
    ctx.strokeStyle = "#1e3a8a"; ctx.lineWidth = lw * 0.9;
    ctx.beginPath(); ctx.moveTo(X(24), Y(24)); ctx.lineTo(X(38), Y(24)); ctx.stroke();

    // Detailed Navy Campus Backpack + Straps + Keycharm on Back!
    rrect(ctx, X(19), Y(26), S(21), S(20), S(5), "#1e3a8a", INK, lw);
    rrect(ctx, X(22), Y(35), S(15), S(8.5), S(2.5), "#1d4ed8", INK, lw * 0.85);
    ctx.strokeStyle = "#93c5fd"; ctx.lineWidth = lw * 0.9;
    ctx.beginPath(); ctx.moveTo(X(24), Y(37)); ctx.lineTo(X(35), Y(37)); ctx.stroke(); // Zipper
    // Tiny cute FIT-BOT keychain dangling off backpack!
    ell(ctx, X(39), Y(42), S(2.4), S(2.8), "#ffffff", INK, lw * 0.7);
    ell(ctx, X(39), Y(41.8), S(1.2), S(1.1), "#090d16", null);

    // HEAD — Sculpted 3/4 Profile (Neck, Ear, Jawline & Layered Dark Anime Hair!)
    rrect(ctx, X(26), Y(17), S(9), S(6), S(2), "#e8b38c", INK, lw * 0.85);
    ell(ctx, X(32), Y(14), S(11.5), S(10.5), "#fbd4b4", INK, lw);
    // Ear on right side of 3/4 profile
    ell(ctx, X(39), Y(15), S(2.8), S(3.4), "#fbd4b4", INK, lw * 0.9);
    // Layered Dark Hair with Swept Strands & Specular Highlight!
    ctx.beginPath();
    ctx.moveTo(X(20), Y(16));
    ctx.bezierCurveTo(X(18), Y(6), X(27), Y(2), X(36), Y(3.5));
    ctx.bezierCurveTo(X(44), Y(5), X(46), Y(12), X(43), Y(17));
    ctx.lineTo(X(39), Y(13));
    ctx.lineTo(X(37), Y(19));
    ctx.lineTo(X(31), Y(21));
    ctx.lineTo(X(24), Y(20.5));
    ctx.lineTo(X(19), Y(18.5));
    ctx.closePath();
    ctx.fillStyle = "#1e293b"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
    // Hair highlight shine
    ell(ctx, X(30), Y(7.2), S(6.5), S(2.0), "#475569", null);

    ctx.restore();
  }

  // Floating RPG Emotion / Quest Icon Bubble (!, ?, ..., ♥)
  function drawBubble(ctx, x, y, type = "!", animTime = 0) {
    const bob = Math.sin(animTime * 6) * 2.5;
    const bx = Math.round(x - 10);
    const by = Math.round(y - 34 + bob);
    const colors = {
      "!": { bg: "#fef08a", border: "#b45309", fg: "#dc2626" },
      "?": { bg: "#e0f2fe", border: "#0369a1", fg: "#0284c7" },
      "...": { bg: "#f8fafc", border: "#475569", fg: "#334155" },
      "♥": { bg: "#fce7f3", border: "#be185d", fg: "#ec4899" },
    };
    const c = colors[type] || colors["!"];
    ctx.fillStyle = c.bg;
    ctx.fillRect(bx, by, 20, 18);
    ctx.strokeStyle = c.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, 20, 18);
    ctx.fillStyle = c.bg;
    ctx.fillRect(bx + 8, by + 18, 4, 3);
    ctx.fillStyle = c.fg;
    ctx.font = "800 12px 'Be Vietnam Pro', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(type, bx + 10, by + 13);
    ctx.textAlign = "left";
  }

  return { drawCharacter, drawPortrait, drawBubble, drawStudentBattleBack, OUTFITS };
})();
