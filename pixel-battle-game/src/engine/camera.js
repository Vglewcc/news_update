/* ==========================================================================
   HCMUS RPG — Smooth Delta-Time Lerp Camera with Map Bounds & Screen Shake
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.Camera = (() => {
  const cam = {
    x: 0,
    y: 0,
    shakePower: 0,
    shakeTime: 0,
  };

  function snap(targetX, targetY, viewW, viewH, worldW, worldH) {
    cam.x = Math.max(0, Math.min(Math.max(0, worldW - viewW), targetX - viewW / 2));
    cam.y = Math.max(0, Math.min(Math.max(0, worldH - viewH), targetY - viewH / 2));
  }

  function follow(targetX, targetY, viewW, viewH, worldW, worldH, dt) {
    const desiredX = Math.max(0, Math.min(Math.max(0, worldW - viewW), targetX - viewW / 2));
    const desiredY = Math.max(0, Math.min(Math.max(0, worldH - viewH), targetY - viewH / 2));
    // Frame-rate independent smooth exponential lerp
    const factor = 1 - Math.exp(-9.5 * dt);
    cam.x += (desiredX - cam.x) * factor;
    cam.y += (desiredY - cam.y) * factor;

    if (cam.shakeTime > 0) {
      cam.shakeTime = Math.max(0, cam.shakeTime - dt);
      if (cam.shakeTime === 0) cam.shakePower = 0;
    }
  }

  function shake(power = 6, duration = 0.25) {
    cam.shakePower = Math.max(cam.shakePower, power);
    cam.shakeTime = Math.max(cam.shakeTime, duration);
  }

  function getOffset() {
    let ox = -Math.round(cam.x);
    let oy = -Math.round(cam.y);
    if (cam.shakeTime > 0 && cam.shakePower > 0) {
      ox += Math.round((Math.random() - 0.5) * 2 * cam.shakePower);
      oy += Math.round((Math.random() - 0.5) * 2 * cam.shakePower);
    }
    return { ox, oy };
  }

  return { cam, snap, follow, shake, getOffset };
})();
