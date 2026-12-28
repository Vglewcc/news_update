/* ==========================================================================
   HCMUS Pixel Battle — 8-Bit Game Boy Chiptune Web Audio Engine
   Synthesizes retro SFX + toggleable battle BGM with zero external MP3s
   ========================================================================== */

const RetroAudio = (() => {
  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let bgmMode = "none"; // 'overworld' | 'boss1' | 'mega' | 'boss2'
  let bgmStep = 0;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = "square", vol = 0.08, delay = 0, endFreq = null) {
    if (muted) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function noise(dur, vol = 0.1, delay = 0) {
    if (muted) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const bufSize = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  const sfx = {
    blip: () => tone(660, 0.055, "square", 0.06),
    confirm: () => {
      tone(587, 0.06, "square", 0.07, 0);
      tone(880, 0.09, "square", 0.07, 0.06);
    },
    encounter: () => {
      const notes = [523, 659, 784, 1046, 784, 1046, 1318];
      notes.forEach((f, i) => tone(f, 0.07, "square", 0.09, i * 0.06));
    },
    hit: () => {
      noise(0.14, 0.12, 0);
      tone(190, 0.13, "sawtooth", 0.09, 0, 55);
    },
    crit: () => {
      noise(0.22, 0.15, 0);
      tone(440, 0.08, "square", 0.1, 0, 880);
      tone(220, 0.2, "sawtooth", 0.11, 0.07, 45);
    },
    heal: () => {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.1, "triangle", 0.11, i * 0.075));
    },
    shield: () => {
      [392, 523, 659, 987].forEach((f, i) => tone(f, 0.08, "square", 0.07, i * 0.05));
    },
    confusion: () => {
      [500, 380, 540, 340, 480, 310].forEach((f, i) => tone(f, 0.08, "triangle", 0.1, i * 0.065));
    },
    explosion: () => {
      noise(0.42, 0.18, 0);
      tone(160, 0.35, "sawtooth", 0.12, 0, 32);
      tone(95, 0.4, "square", 0.1, 0.08, 28);
    },
    lateUpdate: () => {
      tone(440, 0.12, "sawtooth", 0.09, 0, 220);
      tone(330, 0.18, "sawtooth", 0.09, 0.12, 110);
    },
    megaEvolve: () => {
      const seq = [262, 330, 392, 523, 659, 784, 1046, 1318, 1568];
      seq.forEach((f, i) => {
        tone(f, 0.12, "square", 0.09, i * 0.085);
        tone(f * 0.5, 0.14, "triangle", 0.09, i * 0.085);
      });
      noise(0.3, 0.12, 0.72);
    },
    incursionCharge: () => {
      tone(110, 0.5, "sawtooth", 0.09, 0, 660);
      tone(165, 0.5, "square", 0.07, 0.1, 880);
    },
    incursionBlast: () => {
      noise(0.7, 0.22, 0);
      tone(620, 0.25, "sawtooth", 0.14, 0, 40);
      tone(310, 0.55, "square", 0.13, 0.15, 25);
    },
    ghostAttack: () => {
      tone(622, 0.16, "triangle", 0.11, 0, 311);
      tone(466, 0.22, "sawtooth", 0.08, 0.12, 185);
    },
    victory: () => {
      const fanfare = [523, 523, 523, 659, 587, 659, 784, 1046];
      const times = [0, 0.12, 0.24, 0.36, 0.54, 0.66, 0.78, 0.98];
      fanfare.forEach((f, i) => tone(f, i === 7 ? 0.45 : 0.11, "square", 0.09, times[i]));
    },
    defeat: () => {
      [392, 370, 349, 311, 262].forEach((f, i) => tone(f, 0.22, "triangle", 0.1, i * 0.18));
    },
  };

  // Retro 8-bit melody loops
  const BGM_PATTERNS = {
    overworld: { tempo: 240, notes: [392, 440, 494, 587, 523, 494, 440, 392, 330, 392, 440, 523, 494, 440, 392, 0] },
    boss1: { tempo: 145, notes: [220, 262, 330, 294, 220, 330, 392, 349, 262, 330, 440, 392, 349, 330, 294, 247] },
    mega: { tempo: 115, notes: [294, 349, 440, 466, 440, 349, 523, 440, 392, 349, 330, 294, 440, 523, 587, 523] },
    boss2: { tempo: 130, notes: [196, 233, 294, 277, 196, 277, 370, 311, 233, 294, 370, 349, 311, 277, 233, 185] },
  };

  function startBgm(mode) {
    if (bgmMode === mode && bgmTimer) return;
    stopBgm();
    bgmMode = mode;
    const pat = BGM_PATTERNS[mode];
    if (!pat) return;
    bgmStep = 0;
    bgmTimer = setInterval(() => {
      if (muted || !ctx || ctx.state !== "running") return;
      const f = pat.notes[bgmStep % pat.notes.length];
      if (f > 0) {
        tone(f, (pat.tempo / 1000) * 0.8, mode === "boss2" ? "triangle" : "square", 0.032);
        if (bgmStep % 2 === 0) tone(f * 0.5, (pat.tempo / 1000) * 0.9, "triangle", 0.025);
      }
      bgmStep++;
    }, pat.tempo);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    bgmMode = "none";
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return { sfx, startBgm, stopBgm, toggleMute, isMuted: () => muted, ensureCtx };
})();
