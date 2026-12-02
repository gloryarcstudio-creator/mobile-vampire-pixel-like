// input.js — virtual joystick (touch/mouse drag anywhere) + keyboard.
// mode 'follow': the base follows a finger that runs past the rim; 'fixed': the base stays where the finger landed.
// Produces a plain {x, y} vector, length <= 1.

function createInput(el, { onPause } = {}) {
  const keys = new Set();
  let dashWanted = false;   // Рывок: the button or Space asked for a dash; the next simulation step takes it
  const joy = { active: false, id: null, ox: 0, oy: 0, kx: 0, ky: 0, R: 46, mode: 'follow' };

  el.addEventListener('pointerdown', e => {
    if (joy.active) return;
    joy.active = true; joy.id = e.pointerId;
    joy.ox = joy.kx = e.clientX; joy.oy = joy.ky = e.clientY;
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });
  el.addEventListener('pointermove', e => {
    if (!joy.active || e.pointerId !== joy.id) return;
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
    const d = Math.hypot(dx, dy);
    if (d > joy.R && joy.mode === 'follow') { // stick base follows the finger
      joy.ox = e.clientX - dx / d * joy.R; joy.oy = e.clientY - dy / d * joy.R;
    }
    if (d > joy.R && joy.mode === 'fixed') { joy.kx = joy.ox + dx / d * joy.R; joy.ky = joy.oy + dy / d * joy.R; }   // the knob stops at the rim
    else { joy.kx = e.clientX; joy.ky = e.clientY; }
    e.preventDefault();
  });
  const end = e => { if (e.pointerId === joy.id) { joy.active = false; joy.id = null; } };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  const MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  window.addEventListener('keydown', e => {
    if (MAP[e.code]) { keys.add(MAP[e.code]); e.preventDefault(); }
    if ((e.code === 'Escape' || e.code === 'KeyP') && onPause) onPause();
    if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) { dashWanted = true; e.preventDefault(); }
  });
  window.addEventListener('keyup', e => { if (MAP[e.code]) keys.delete(MAP[e.code]); });
  window.addEventListener('blur', () => { keys.clear(); joy.active = false; });

  function get() {
    let x = 0, y = 0;
    if (joy.active) {
      const dx = joy.kx - joy.ox, dy = joy.ky - joy.oy, d = Math.hypot(dx, dy);
      if (d > joy.R * 0.12) { x = dx / joy.R; y = dy / joy.R; }
    }
    if (keys.has('l')) x -= 1; if (keys.has('r')) x += 1;
    if (keys.has('u')) y -= 1; if (keys.has('d')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  function reset() { keys.clear(); joy.active = false; joy.id = null; dashWanted = false; }
  function pressDash() { dashWanted = true; }
  function takeDash() { const d = dashWanted; dashWanted = false; return d; }
  function setMode(mode, R) { joy.mode = mode === 'fixed' ? 'fixed' : 'follow'; joy.R = R || 46; }

  return { get, joy, reset, setMode, pressDash, takeDash };
}
