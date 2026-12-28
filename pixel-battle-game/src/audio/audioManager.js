/* ==========================================================================
   HCMUS RPG — Full AudioManager (Web Audio Multi-Channel Retro-Synth + MP3 Hook)
   - Master / BGM / SFX gain buses + Live Volume Sliders + Quick Mute
   - Smooth BGM Crossfade across zones (Overworld, Lab, Center, Gym, Battle, Victory)
   - Rich SFX: Footstep, Tall Grass Rustle, Door Open/Close, UI, Voice Blips,
     Elemental Moves, Ball Throw/Shake/Catch, Heal Jingle, Level Up
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.AudioManager = (() => {
  let ctx = null;
  let masterGain = null;
  let bgmBus = null;
  let bgmFilter = null;
  let sfxBus = null;

  const state = {
    muted: false,
    masterVol: 0.75,
    bgmVol: 0.45,
    sfxVol: 0.8,
    currentTrack: null,
    bgmTimer: null,
    bgmStep: 0,
    externalTracks: {}, // Hook for optional real .mp3/.ogg files
    activeHtmlAudio: null,
    cutsceneAudio: null,
    cutsceneEnv: 1.0,
    preloadedAudios: {},
  };

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      bgmBus = ctx.createGain();
      bgmFilter = ctx.createBiquadFilter();
      bgmFilter.type = "lowpass";
      bgmFilter.frequency.value = 2300;
      bgmFilter.Q.value = 0.7;
      sfxBus = ctx.createGain();
      bgmBus.connect(bgmFilter);
      bgmFilter.connect(masterGain);
      sfxBus.connect(masterGain);
      masterGain.connect(ctx.destination);
      applyVolumes();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function applyVolumes() {
    if (masterGain && bgmBus && sfxBus && ctx) {
      const now = ctx.currentTime;
      masterGain.gain.setTargetAtTime(state.muted ? 0 : state.masterVol, now, 0.03);
      bgmBus.gain.setTargetAtTime(state.bgmVol, now, 0.05);
      sfxBus.gain.setTargetAtTime(state.sfxVol, now, 0.03);
    }
    if (state.activeHtmlAudio) {
      state.activeHtmlAudio.volume = state.muted ? 0 : state.masterVol * state.bgmVol;
    }
    if (state.cutsceneAudio) {
      state.cutsceneAudio.volume = state.muted ? 0 : Math.max(0, Math.min(1, state.masterVol * 0.95 * state.cutsceneEnv));
    }
  }

  function playNote(bus, freq, dur, type = "square", vol = 0.12, delay = 0, endFreq = null) {
    if (state.muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const targetBus = bus === "bgm" ? bgmBus : sfxBus;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t0 + dur);
    }
    const attack = bus === "bgm" ? 0.018 : 0.008;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(g);
    g.connect(targetBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.025);
  }

  function playNoise(dur, vol = 0.14, delay = 0, filterFreq = 1800) {
    if (state.muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(filterFreq, t0);
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(sfxBus);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // Multi-voice Pokémon-style nostalgic BGM scores (lead + bass)
  const BGM_SCORES = {
    overworld: {
      tempoMs: 185,
      leadType: "square",
      bassType: "triangle",
      lead: [523, 587, 659, 784, 659, 587, 523, 392, 440, 523, 587, 659, 587, 523, 494, 0,
             523, 659, 784, 880, 784, 659, 587, 523, 440, 494, 523, 659, 587, 494, 523, 0],
      bass: [262, 0, 196, 0, 262, 0, 196, 0, 220, 0, 175, 0, 196, 0, 247, 0,
             262, 0, 196, 0, 220, 0, 175, 0, 175, 0, 196, 0, 196, 0, 262, 0],
    },
    lab: {
      tempoMs: 245,
      leadType: "triangle",
      bassType: "sine",
      lead: [392, 494, 587, 494, 523, 659, 587, 0, 440, 523, 659, 523, 494, 440, 392, 0],
      bass: [196, 0, 247, 0, 262, 0, 294, 0, 220, 0, 262, 0, 196, 0, 196, 0],
    },
    center: {
      tempoMs: 225,
      leadType: "triangle",
      bassType: "triangle",
      lead: [587, 659, 784, 659, 587, 523, 587, 0, 659, 784, 880, 784, 659, 587, 523, 0],
      bass: [294, 0, 220, 0, 247, 0, 196, 0, 262, 0, 220, 0, 196, 0, 262, 0],
    },
    gym: {
      tempoMs: 150,
      leadType: "square",
      bassType: "sawtooth",
      lead: [330, 330, 392, 440, 494, 440, 392, 330, 294, 330, 392, 494, 587, 494, 440, 0],
      bass: [165, 165, 196, 165, 220, 196, 165, 147, 147, 165, 196, 196, 220, 220, 196, 165],
    },
    battle_wild: {
      tempoMs: 132,
      leadType: "square",
      bassType: "triangle",
      lead: [330, 392, 494, 440, 392, 440, 523, 494, 330, 392, 587, 523, 494, 440, 392, 330],
      bass: [165, 220, 165, 220, 196, 247, 196, 247, 165, 220, 147, 196, 165, 196, 147, 165],
    },
    battle_boss: {
      tempoMs: 118,
      leadType: "sawtooth",
      bassType: "square",
      lead: [220, 262, 330, 311, 220, 330, 392, 370, 262, 330, 440, 415, 392, 330, 311, 247],
      bass: [110, 110, 165, 110, 110, 165, 196, 147, 131, 131, 196, 131, 147, 165, 147, 110],
    },
  };

  function crossfadeBgm(trackName) {
    if (state.currentTrack === trackName && (state.bgmTimer || state.activeHtmlAudio)) return;
    const ac = ensureContext();

    // Smooth fade-out existing BGM bus before switching
    if (ac && bgmBus) {
      const now = ac.currentTime;
      bgmBus.gain.cancelScheduledValues(now);
      bgmBus.gain.setValueAtTime(bgmBus.gain.value, now);
      bgmBus.gain.linearRampToValueAtTime(0.001, now + 0.18);
    }

    setTimeout(() => {
      stopBgmImmediate();
      state.currentTrack = trackName;
      if (!trackName) return;

      // External .mp3/.ogg hook support
      if (state.externalTracks[trackName]) {
        const audio = new Audio(state.externalTracks[trackName]);
        audio.loop = true;
        audio.volume = state.muted ? 0 : state.masterVol * state.bgmVol;
        audio.play().catch(() => {});
        state.activeHtmlAudio = audio;
        return;
      }

      const score = BGM_SCORES[trackName];
      if (!score) return;
      state.bgmStep = 0;

      if (ac && bgmBus) {
        const now = ac.currentTime;
        bgmBus.gain.setValueAtTime(0.001, now);
        bgmBus.gain.linearRampToValueAtTime(state.bgmVol, now + 0.25);
      }

      state.bgmTimer = setInterval(() => {
        if (state.muted || !ctx || ctx.state !== "running") return;
        const idx = state.bgmStep % score.lead.length;
        const lf = score.lead[idx];
        const bf = score.bass[idx];
        const dur = (score.tempoMs / 1000) * 0.85;
        if (lf > 0) playNote("bgm", lf, dur, score.leadType, 0.085);
        if (bf > 0) playNote("bgm", bf, dur * 1.1, score.bassType, 0.09);
        state.bgmStep++;
      }, score.tempoMs);
    }, 185);
  }

  function stopBgmImmediate() {
    if (state.bgmTimer) {
      clearInterval(state.bgmTimer);
      state.bgmTimer = null;
    }
    if (state.activeHtmlAudio) {
      state.activeHtmlAudio.pause();
      state.activeHtmlAudio = null;
    }
  }

  const sfx = {
    uiMove: () => playNote("sfx", 620, 0.04, "square", 0.08),
    uiConfirm: () => {
      playNote("sfx", 587, 0.055, "square", 0.09, 0);
      playNote("sfx", 880, 0.085, "square", 0.09, 0.055);
    },
    uiCancel: () => playNote("sfx", 420, 0.08, "triangle", 0.1, 0, 260),
    blipProf: () => playNote("sfx", 210 + Math.random() * 25, 0.035, "triangle", 0.09),
    blipNpc: () => playNote("sfx", 460 + Math.random() * 60, 0.03, "square", 0.055),
    blipPlayer: () => playNote("sfx", 540 + Math.random() * 40, 0.03, "square", 0.055),
    step: (sprint = false) => playNoise(0.035, sprint ? 0.065 : 0.038, 0, sprint ? 900 : 650),
    grassRustle: () => playNoise(0.085, 0.09, 0, 2600),
    doorOpen: () => {
      playNote("sfx", 330, 0.07, "triangle", 0.11, 0, 523);
      playNoise(0.08, 0.07, 0.03, 1200);
    },
    doorClose: () => playNote("sfx", 440, 0.09, "triangle", 0.1, 0, 220),
    zoneChime: () => {
      playNote("sfx", 659, 0.09, "triangle", 0.07, 0);
      playNote("sfx", 987, 0.14, "triangle", 0.07, 0.08);
    },
    encounter: () => {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => playNote("sfx", f, 0.065, "square", 0.11, i * 0.055));
    },
    hit: () => {
      playNoise(0.14, 0.15, 0, 800);
      playNote("sfx", 200, 0.14, "sawtooth", 0.11, 0, 55);
    },
    superEffective: () => {
      playNoise(0.22, 0.18, 0, 1400);
      playNote("sfx", 520, 0.08, "square", 0.12, 0, 960);
      playNote("sfx", 260, 0.2, "sawtooth", 0.12, 0.07, 50);
    },
    notEffective: () => playNote("sfx", 240, 0.12, "triangle", 0.09, 0, 150),
    fireVfx: () => {
      playNoise(0.28, 0.16, 0, 600);
      playNote("sfx", 280, 0.25, "sawtooth", 0.1, 0, 520);
    },
    waterVfx: () => {
      playNoise(0.24, 0.13, 0, 2200);
      playNote("sfx", 560, 0.22, "sine", 0.11, 0, 260);
    },
    grassVfx: () => {
      [523, 659, 784, 659].forEach((f, i) => playNote("sfx", f, 0.06, "triangle", 0.1, i * 0.05));
    },
    electricVfx: () => {
      [980, 620, 1140, 540, 1280].forEach((f, i) => playNote("sfx", f, 0.045, "sawtooth", 0.09, i * 0.04));
    },
    steelVfx: () => {
      playNote("sfx", 880, 0.16, "square", 0.1, 0, 440);
      playNoise(0.16, 0.12, 0.04, 3200);
    },
    ghostVfx: () => {
      playNote("sfx", 622, 0.18, "triangle", 0.11, 0, 311);
      playNote("sfx", 466, 0.24, "sawtooth", 0.08, 0.1, 185);
    },
    ballThrow: () => playNote("sfx", 320, 0.18, "sine", 0.1, 0, 760),
    ballShake: () => {
      playNote("sfx", 340, 0.07, "triangle", 0.11, 0, 240);
      playNote("sfx", 290, 0.07, "triangle", 0.1, 0.08, 390);
    },
    catchSuccess: () => {
      [523, 659, 784, 1046].forEach((f, i) => playNote("sfx", f, i === 3 ? 0.35 : 0.09, "square", 0.11, i * 0.1));
    },
    healJingle: () => {
      [523, 523, 523, 440, 659].forEach((f, i) => playNote("sfx", f, i === 4 ? 0.38 : 0.11, "triangle", 0.14, i * 0.13));
    },
    levelUp: () => {
      [440, 554, 659, 880, 1108].forEach((f, i) => playNote("sfx", f, 0.12, "square", 0.11, i * 0.09));
    },
    megaEvolve: () => {
      [262, 330, 392, 523, 659, 784, 1046, 1318, 1568].forEach((f, i) => {
        playNote("sfx", f, 0.12, "square", 0.1, i * 0.08);
        playNote("sfx", f * 0.5, 0.14, "triangle", 0.1, i * 0.08);
      });
    },
    incursionCharge: () => playNote("sfx", 120, 0.55, "sawtooth", 0.11, 0, 740),
    incursionBlast: (volScale = 1.0) => {
      playNoise(0.65, 0.2 * volScale, 0, 620);
      playNote("sfx", 420, 0.5, "triangle", 0.13 * volScale, 0, 36);
    },
    victory: () => {
      const notes = [523, 523, 523, 659, 587, 659, 784, 1046];
      const times = [0, 0.11, 0.22, 0.34, 0.52, 0.64, 0.76, 0.94];
      notes.forEach((f, i) => playNote("sfx", f, i === 7 ? 0.45 : 0.1, "square", 0.11, times[i]));
    },
    defeat: () => {
      [392, 370, 349, 311, 262].forEach((f, i) => playNote("sfx", f, 0.22, "triangle", 0.11, i * 0.18));
    },
  };

  function preloadCutsceneTrack(url) {
    if (!url || state.preloadedAudios[url]) return;
    try {
      const a = new Audio(url);
      a.preload = "auto";
      a.load();
      state.preloadedAudios[url] = a;
    } catch (_) {}
  }

  function stopCutsceneTrack() {
    if (state.cutsceneAudio) {
      try {
        state.cutsceneAudio.pause();
        state.cutsceneAudio.currentTime = 0;
      } catch (_) {}
      state.cutsceneAudio = null;
      state.cutsceneEnv = 1.0;
    }
  }

  function setCutsceneEnvelope(env) {
    state.cutsceneEnv = Math.max(0, Math.min(1, env));
    if (state.cutsceneAudio) {
      state.cutsceneAudio.volume = state.muted ? 0 : Math.max(0, Math.min(1, state.masterVol * 0.95 * state.cutsceneEnv));
    }
  }

  function playCutsceneTrack(url, startAt = 0) {
    stopBgmImmediate();
    stopCutsceneTrack();
    state.currentTrack = null;
    try {
      const audio = state.preloadedAudios[url] || new Audio(url);
      audio.loop = false;
      audio.currentTime = startAt;
      state.cutsceneEnv = 0.0;
      audio.volume = 0;
      audio.play().catch(() => {});
      state.cutsceneAudio = audio;
      return audio;
    } catch (_) {
      return null;
    }
  }

  return {
    ensureContext,
    crossfadeBgm,
    stopBgm: stopBgmImmediate,
    preloadCutsceneTrack,
    playCutsceneTrack,
    setCutsceneEnvelope,
    stopCutsceneTrack,
    registerExternalAudio: (name, url) => { state.externalTracks[name] = url; },
    setVolumes: ({ master, bgm, sfx: sfxV }) => {
      if (typeof master === "number") state.masterVol = Math.max(0, Math.min(1, master));
      if (typeof bgm === "number") state.bgmVol = Math.max(0, Math.min(1, bgm));
      if (typeof sfxV === "number") state.sfxVol = Math.max(0, Math.min(1, sfxV));
      applyVolumes();
    },
    getVolumes: () => ({ master: state.masterVol, bgm: state.bgmVol, sfx: state.sfxVol, muted: state.muted }),
    toggleMute: () => {
      state.muted = !state.muted;
      applyVolumes();
      return state.muted;
    },
    sfx,
  };
})();
