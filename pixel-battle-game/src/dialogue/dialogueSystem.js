/* ==========================================================================
   HCMUS RPG — Phase 3: Multi-Page Dialogue System with Branching Choices
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.DialogueSystem = (() => {
  const $ = (id) => document.getElementById(id);
  const Audio = window.HCMUSGame.AudioManager;
  const SC = window.HCMUSGame.SpritesChars;

  let state = {
    active: false,
    pages: [],
    pageIdx: 0,
    shown: 0,
    timer: 0,
    choices: null,
    selectedChoice: 0,
    onDone: null,
  };

  function start(pages, opts = {}) {
    state = {
      active: true,
      pages: Array.isArray(pages) ? pages : [pages],
      pageIdx: 0,
      shown: 0,
      timer: 0,
      choices: opts.choices || null,
      selectedChoice: 0,
      onDone: opts.onDone || null,
    };
    $("choiceBox").classList.add("hidden");
    renderCurrentPageHeader();
    $("dialogueBox").classList.add("active-dialogue");
  }

  function renderCurrentPageHeader() {
    const pg = state.pages[state.pageIdx];
    $("dialogueSpeaker").textContent = pg.speaker || "Thông báo";
    $("dialogueText").textContent = "";
    $("dialogueCursor").classList.add("hidden");
    const pCanvas = $("portraitCanvas");
    if (pCanvas) SC.drawPortrait(pCanvas.getContext("2d"), pg.role || "player");
  }

  function showChoices() {
    const box = $("choiceBox");
    box.innerHTML = state.choices
      .map(
        (ch, i) =>
          `<button class="choice-btn ${i === state.selectedChoice ? "selected" : ""}" data-ch-idx="${i}">${ch.label}</button>`
      )
      .join("");
    box.classList.remove("hidden");
  }

  function update(dt) {
    if (!state.active) return;
    const pg = state.pages[state.pageIdx];
    if (!pg) return;
    if (state.shown < pg.text.length) {
      state.timer += dt;
      const target = Math.min(pg.text.length, Math.floor(state.timer * 56));
      if (target > state.shown) {
        if (target % 3 === 0) {
          if (pg.voiceType === "prof") Audio.sfx.blipProf();
          else if (pg.voiceType === "player") Audio.sfx.blipPlayer();
          else Audio.sfx.blipNpc();
        }
        state.shown = target;
        $("dialogueText").textContent = pg.text.slice(0, state.shown);
      }
      if (state.shown >= pg.text.length) {
        const isLast = state.pageIdx === state.pages.length - 1;
        if (isLast && state.choices && state.choices.length) showChoices();
        else $("dialogueCursor").classList.remove("hidden");
      }
    }
  }

  function moveChoice(delta) {
    if (!state.active || !state.choices || $("choiceBox").classList.contains("hidden")) return false;
    state.selectedChoice = (state.selectedChoice + delta + state.choices.length) % state.choices.length;
    Audio.sfx.uiMove();
    showChoices();
    return true;
  }

  function selectChoice(idx) {
    if (!state.active || !state.choices) return;
    const picked = state.choices[idx];
    close();
    Audio.sfx.uiConfirm();
    if (picked && picked.onSelect) picked.onSelect();
  }

  function advance() {
    if (!state.active) return false;
    const pg = state.pages[state.pageIdx];
    if (state.shown < pg.text.length) {
      state.shown = pg.text.length;
      $("dialogueText").textContent = pg.text;
      const isLast = state.pageIdx === state.pages.length - 1;
      if (isLast && state.choices && state.choices.length) showChoices();
      else $("dialogueCursor").classList.remove("hidden");
      Audio.sfx.uiMove();
      return true;
    }

    const isLast = state.pageIdx === state.pages.length - 1;
    if (isLast && state.choices && state.choices.length) {
      selectChoice(state.selectedChoice);
      return true;
    }

    if (!isLast) {
      state.pageIdx++;
      state.shown = 0;
      state.timer = 0;
      Audio.sfx.uiConfirm();
      renderCurrentPageHeader();
      return true;
    }

    const cb = state.onDone;
    close();
    Audio.sfx.uiConfirm();
    if (cb) cb();
    return true;
  }

  function close() {
    state.active = false;
    $("choiceBox").classList.add("hidden");
    $("dialogueCursor").classList.add("hidden");
    $("dialogueBox").classList.remove("active-dialogue");
  }

  // Click choice buttons directly
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-ch-idx]");
    if (btn && state.active) selectChoice(Number(btn.dataset.chIdx));
  });

  return {
    start,
    update,
    advance,
    moveChoice,
    close,
    isOpen: () => state.active,
  };
})();
