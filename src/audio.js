// audio.js — tiny synthesized sound effects (WebAudio), throttled per sound.

function createAudio() {
  let ctx = null, on = true;
  const last = {};
  try { on = localStorage.getItem('sr_sound') !== '0'; } catch (_) {}

  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { ctx = null; }
  }

  function tone(f0, f1, dur, type, vol, delay = 0) {
    if (!ctx || !on) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }

  const SFX = {
    hit:     [50,  () => tone(260, 120, 0.05, 'square', 0.025)],
    kill:    [70,  () => tone(180, 60, 0.08, 'square', 0.03)],
    gem:     [45,  () => tone(880 + Math.random() * 200, 1500, 0.06, 'triangle', 0.035)],
    shoot:   [90,  () => tone(700, 300, 0.07, 'sine', 0.02)],
    throw:   [120, () => tone(300, 500, 0.1, 'triangle', 0.03)],
    zap:     [120, () => { tone(1200, 80, 0.18, 'sawtooth', 0.035); }],
    hurt:    [150, () => tone(200, 60, 0.18, 'sawtooth', 0.06)],
    coin:    [60, () => tone(1320, 1760, 0.05, 'square', 0.025)],
    cast:    [220, () => tone(420, 980, 0.12, 'sine', 0.025)],
    charge:  [250, () => { tone(160, 80, 0.22, 'sawtooth', 0.035); }],
    volley:  [300, () => { tone(300, 900, 0.18, 'triangle', 0.035); tone(200, 600, 0.2, 'sine', 0.03, 0.04); }],
    summon:  [400, () => { tone(600, 200, 0.35, 'sine', 0.04); }],
    enrage:  [500, () => { tone(110, 55, 0.7, 'sawtooth', 0.06); tone(165, 80, 0.6, 'square', 0.035, 0.08); }],
    finale:  [500, () => { [98, 92, 87, 82].forEach((f, i) => tone(f, f * 0.95, 0.5, 'sawtooth', 0.05, i * 0.22)); }],
    victory: [800, () => { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, f, i === 6 ? 0.6 : 0.16, 'square', 0.05, i * 0.11)); }],
    dusk:    [500, () => { [330, 262, 196].forEach((f, i) => tone(f, f * 0.98, 0.5, 'triangle', 0.04, i * 0.18)); }],
    revive:  [500, () => { [392, 523, 659, 784].forEach((f, i) => tone(f, f * 1.01, 0.22, 'triangle', 0.06, i * 0.09)); }],
    magnet:  [300, () => { [880, 1175, 1568].forEach((f, i) => tone(f, f * 1.5, 0.2, 'sine', 0.04, i * 0.05)); }],
    heal:    [100, () => { tone(500, 900, 0.15, 'sine', 0.05); }],
    levelup: [200, () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.12, 'square', 0.04, i * 0.07)); }],
    evolve:  [500, () => { [262, 392, 523, 784, 1046, 1568].forEach((f, i) => tone(f, f, 0.18, 'square', 0.045, i * 0.07)); }],
    elite:   [500, () => tone(300, 150, 0.4, 'square', 0.04)],
    chest:   [200, () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.05, i * 0.08)); }],
    boss:    [500, () => { tone(90, 50, 0.8, 'sawtooth', 0.07); tone(120, 60, 0.8, 'square', 0.04, 0.1); }],
    bossdown:[500, () => { tone(400, 40, 0.6, 'square', 0.06); }],
    swarm:   [500, () => { tone(600, 200, 0.4, 'triangle', 0.04); }],
    gameover:[500, () => { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.98, 0.25, 'square', 0.05, i * 0.2)); }],
  };

  function play(name) {
    const s = SFX[name];
    if (!s || !ctx || !on) return;
    const now = performance.now();
    if (last[name] && now - last[name] < s[0]) return;
    last[name] = now;
    s[1]();
  }

  function toggle() {
    on = !on;
    try { localStorage.setItem('sr_sound', on ? '1' : '0'); } catch (_) {}
    return on;
  }

  return { unlock, play, toggle, get on() { return on; } };
}
