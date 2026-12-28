/* ==========================================================================
   HCMUS RPG — UI & HUD Manager (9-Slice RPG Dialogue with Portrait,
   Sliding Zone Banner, Minimap [M], Full Campus Map [B], Audio Sliders)
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.UI = (() => {
  const $ = (id) => document.getElementById(id);
  const Audio = window.HCMUSGame.AudioManager;
  const SC = window.HCMUSGame.SpritesChars;

  let zoneHideTimer = null;
  let dialogueState = {
    active: false,
    fullText: "",
    shown: 0,
    timer: 0,
    voiceType: "npc",
    onClose: null,
  };

  function showZoneBanner(name, sub) {
    const el = $("zoneBanner");
    if (!el) return;
    $("zoneBannerTitle").textContent = name;
    $("zoneBannerSub").textContent = sub || "";
    el.classList.remove("hidden");
    el.classList.add("show");
    Audio.sfx.zoneChime();
    clearTimeout(zoneHideTimer);
    zoneHideTimer = setTimeout(() => {
      el.classList.remove("show");
    }, 3200);
  }

  function openDialogue({ speaker = "Thông báo", role = "player", text = "", voiceType = "npc", onClose = null }) {
    dialogueState = {
      active: true,
      fullText: text,
      shown: 0,
      timer: 0,
      voiceType,
      onClose,
    };
    $("dialogueSpeaker").textContent = speaker;
    $("dialogueText").textContent = "";
    $("dialogueCursor").classList.add("hidden");

    const pCanvas = $("portraitCanvas");
    if (pCanvas) {
      SC.drawPortrait(pCanvas.getContext("2d"), role);
    }
    $("dialogueBox").classList.add("active-dialogue");
  }

  function updateDialogue(dt) {
    if (!dialogueState.active) return;
    if (dialogueState.shown < dialogueState.fullText.length) {
      dialogueState.timer += dt;
      const charsPerSec = 52;
      const target = Math.min(dialogueState.fullText.length, Math.floor(dialogueState.timer * charsPerSec));
      if (target > dialogueState.shown) {
        if (target % 3 === 0) {
          if (dialogueState.voiceType === "prof") Audio.sfx.blipProf();
          else if (dialogueState.voiceType === "player") Audio.sfx.blipPlayer();
          else Audio.sfx.blipNpc();
        }
        dialogueState.shown = target;
        $("dialogueText").textContent = dialogueState.fullText.slice(0, dialogueState.shown);
      }
      if (dialogueState.shown >= dialogueState.fullText.length) {
        $("dialogueCursor").classList.remove("hidden");
      }
    }
  }

  function advanceOrCloseDialogue() {
    if (!dialogueState.active) return false;
    if (dialogueState.shown < dialogueState.fullText.length) {
      dialogueState.shown = dialogueState.fullText.length;
      $("dialogueText").textContent = dialogueState.fullText;
      $("dialogueCursor").classList.remove("hidden");
      Audio.sfx.uiMove();
      return true;
    }
    const cb = dialogueState.onClose;
    dialogueState.active = false;
    $("dialogueCursor").classList.add("hidden");
    $("dialogueBox").classList.remove("active-dialogue");
    Audio.sfx.uiConfirm();
    if (cb) cb();
    return true;
  }

  function setPassiveHint(text) {
    if (dialogueState.active) return;
    $("dialogueSpeaker").textContent = "ĐH KHTN · CƠ SỞ 2";
    $("dialogueText").textContent = text;
    $("dialogueCursor").classList.add("hidden");
  }

  function setInteractPrompt(label) {
    const el = $("interactHint");
    if (!el) return;
    if (label) {
      el.innerHTML = `Nhấn <b>SPACE / E</b> · ${label}`;
      el.classList.remove("hidden");
    } else {
      el.classList.add("hidden");
    }
  }

  function toggleMinimap() {
    const card = $("minimapCard");
    if (!card) return;
    card.classList.toggle("hidden");
    Audio.sfx.uiMove();
  }

  function toggleFullMap() {
    const m = $("campusMapModal");
    if (!m) return false;
    m.classList.toggle("hidden");
    Audio.sfx.uiMove();
    return !m.classList.contains("hidden");
  }

  function toggleAudioModal() {
    const m = $("audioModal");
    if (!m) return;
    m.classList.toggle("hidden");
    Audio.sfx.uiMove();
  }

  function bindAudioSliders() {
    const syncMuteBtn = () => {
      const muted = Audio.getVolumes().muted;
      $("btnQuickMute").textContent = muted ? "🔇 Tắt tiếng" : "🔊 Âm thanh";
      $("btnQuickMute").classList.toggle("audio-on", !muted);
    };

    $("volMaster").addEventListener("input", (e) => {
      const v = Number(e.target.value) / 100;
      $("volMasterVal").textContent = `${e.target.value}%`;
      Audio.setVolumes({ master: v });
    });
    $("volBgm").addEventListener("input", (e) => {
      const v = Number(e.target.value) / 100;
      $("volBgmVal").textContent = `${e.target.value}%`;
      Audio.setVolumes({ bgm: v });
    });
    $("volSfx").addEventListener("input", (e) => {
      const v = Number(e.target.value) / 100;
      $("volSfxVal").textContent = `${e.target.value}%`;
      Audio.setVolumes({ sfx: v });
    });
    $("btnQuickMute").addEventListener("click", () => {
      Audio.ensureContext();
      Audio.toggleMute();
      syncMuteBtn();
    });
    $("btnAudioSettings").addEventListener("click", toggleAudioModal);
    $("btnCloseAudioModal").addEventListener("click", toggleAudioModal);
    syncMuteBtn();
  }

  return {
    showZoneBanner,
    openDialogue,
    updateDialogue,
    advanceOrCloseDialogue,
    isDialogueOpen: () => dialogueState.active,
    setPassiveHint,
    setInteractPrompt,
    toggleMinimap,
    toggleFullMap,
    toggleAudioModal,
    bindAudioSliders,
  };
})();
