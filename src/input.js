// input.js — virtual joystick (touch/mouse drag anywhere) + keyboard + gamepad.
// mode 'follow': the base follows a finger that runs past the rim; 'fixed': the base stays where the finger landed.
// Produces a plain {x, y} vector, length <= 1.

function createInput(el, { onPause } = {}) {
  const keys = new Set();
  let dashWanted = false;   // Рывок: the button or Space asked for a dash; the next simulation step takes it
  const joy = { active: false, id: null, ox: 0, oy: 0, kx: 0, ky: 0, R: 46, mode: 'follow' };
  // Геймпад (standard mapping): the left stick or the D-pad walks. poll() runs once a frame and returns the buttons
  // pressed since the last frame, plus a menu step ('u' 'd' 'l' 'r') when the stick or D-pad is pushed, repeating while held
  const pad = { x: 0, y: 0, prev: [], dir: '', hold: 0, seen: false, woke: new Set() };
  const DEAD = 0.22;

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

  function poll(dt) {
    let gp = null;
    // a pad without the standard layout counts only after one of its buttons was pressed: some receivers and wheels
    // pose as gamepads with an axis stuck at the end, and the hero must not walk off on his own
    try {
      for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) {
        if (!g || !g.connected) continue;
        if (g.mapping !== 'standard' && !pad.woke.has(g.index) && g.buttons.some(b => b.pressed)) pad.woke.add(g.index);
        if (g.mapping === 'standard' || pad.woke.has(g.index)) { gp = g; break; }
      }
    } catch (_) {}
    if (!gp) { pad.x = pad.y = 0; pad.prev = []; pad.dir = ''; return null; }
    pad.seen = true;
    const on = i => { const b = gp.buttons[i]; return !!b && (b.pressed || b.value > 0.5); };
    let x = gp.axes[0] || 0, y = gp.axes[1] || 0;
    const m = Math.hypot(x, y);
    if (m < DEAD) x = y = 0; else { const k = Math.min(1, (m - DEAD) / (1 - DEAD)) / m; x *= k; y *= k; }   // a resting stick drifts a little
    if (on(14)) x = -1; if (on(15)) x = 1; if (on(12)) y = -1; if (on(13)) y = 1;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    pad.x = x; pad.y = y;
    const now = gp.buttons.map((_, i) => on(i)), down = [];
    now.forEach((v, i) => { if (v && !pad.prev[i]) down.push(i); });
    pad.prev = now;
    const dir = Math.max(Math.abs(x), Math.abs(y)) < 0.5 ? '' : Math.abs(x) > Math.abs(y) ? (x < 0 ? 'l' : 'r') : (y < 0 ? 'u' : 'd');
    let step = '';
    if (dir !== pad.dir) { pad.dir = dir; pad.hold = 0.4; step = dir; }
    else if (dir && (pad.hold -= dt) <= 0) { pad.hold = 0.13; step = dir; }
    return { down, step, id: gp.id };
  }

  function get() {
    let x = 0, y = 0;
    if (joy.active) {
      const dx = joy.kx - joy.ox, dy = joy.ky - joy.oy, d = Math.hypot(dx, dy);
      if (d > joy.R * 0.12) { x = dx / joy.R; y = dy / joy.R; }
    }
    if (keys.has('l')) x -= 1; if (keys.has('r')) x += 1;
    if (keys.has('u')) y -= 1; if (keys.has('d')) y += 1;
    x += pad.x; y += pad.y;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  function reset() { keys.clear(); joy.active = false; joy.id = null; dashWanted = false; pad.x = pad.y = 0; }   // held pad buttons stay held: no fresh press
  function pressDash() { dashWanted = true; }
  function takeDash() { const d = dashWanted; dashWanted = false; return d; }
  function setMode(mode, R) { joy.mode = mode === 'fixed' ? 'fixed' : 'follow'; joy.R = R || 46; }

  return { get, joy, reset, setMode, pressDash, takeDash, poll, get padSeen() { return pad.seen; } };
}
