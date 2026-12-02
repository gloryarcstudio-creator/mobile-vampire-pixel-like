// render.js — Canvas 2D renderer. Draws a low-res frame and scales it by an integer factor
// for crisp pixels. Reads game state only; never changes it (except state.view size).

function buildSprite(rows) {
  const h = rows.length, w = rows[0].length;
  const mk = (flip, white) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const ch = rows[j][i];
      if (ch === '.') continue;
      x.fillStyle = white ? '#ffffff' : PAL[ch];
      x.fillRect(flip ? w - 1 - i : i, j, 1, 1);
    }
    return c;
  };
  return { w, h, n: mk(false, false), f: mk(true, false), wn: mk(false, true), wf: mk(true, true) };
}

function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const low = document.createElement('canvas');
  const l = low.getContext('2d');
  let W = 220, H = 400, scale = 3, dpr = 1, vignette = null;

  const SP = {};
  for (const k in SPRITES) SP[k] = SPRITES[k].map(buildSprite);

  // ground tile: twilight meadow
  const tile = document.createElement('canvas'); tile.width = tile.height = 64;
  {
    const t = tile.getContext('2d'), rng = makeRng(7);
    t.fillStyle = '#3d7550'; t.fillRect(0, 0, 64, 64);
    const cols = ['#468458', '#356a48', '#4f9162', '#30603f'];
    for (let i = 0; i < 90; i++) {
      t.fillStyle = cols[Math.floor(rng() * cols.length)];
      const x = Math.floor(rng() * 64), y = Math.floor(rng() * 64);
      t.fillRect(x, y, 1, 2 + Math.floor(rng() * 2));
    }
  }
  const groundPat = l.createPattern(tile, 'repeat');
  const DECOR = ['tuft', 'tuft', 'tuft', 'flowerY', 'flowerP', 'stone', 'mushroom', 'bones'];

  function hash(x, y) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    const short = Math.min(canvas.width, canvas.height * 0.62);
    scale = Math.max(1, Math.round(short / CONFIG.targetViewWidth));
    W = Math.ceil(canvas.width / scale); H = Math.ceil(canvas.height / scale);
    low.width = W; low.height = H;
    vignette = document.createElement('canvas'); vignette.width = W; vignette.height = H;
    const v = vignette.getContext('2d');
    const g = v.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    g.addColorStop(0, 'rgba(18,8,40,0)'); g.addColorStop(1, 'rgba(24,10,56,0.5)');
    v.fillStyle = g; v.fillRect(0, 0, W, H);
  }

  function spr(name, frame, x, y, flip, white, alpha) {
    const s = SP[name][frame % SP[name].length];
    const img = white ? (flip ? s.wf : s.wn) : (flip ? s.f : s.n);
    if (alpha !== undefined) l.globalAlpha = alpha;
    l.drawImage(img, Math.round(x - s.w / 2), Math.round(y - s.h / 2));
    if (alpha !== undefined) l.globalAlpha = 1;
    return s;
  }

  function shadow(x, y, w) {
    l.fillStyle = 'rgba(10,6,24,0.35)';
    l.fillRect(Math.round(x - w / 2), Math.round(y), w, 2);
    l.fillRect(Math.round(x - w / 2 + 1), Math.round(y - 1), w - 2, 1);
  }

  function digits(x, y, n, color) {
    const str = String(n), w = str.length * 4 - 1;
    let px = Math.round(x - w / 2); const py = Math.round(y);
    for (const ch of str) {
      const d = DIGITS[ch.charCodeAt(0) - 48];
      for (let i = 0; i < 15; i++) if (d[i] === '1') {
        const dx = px + (i % 3), dy = py + Math.floor(i / 3);
        l.fillStyle = '#1b1226'; l.fillRect(dx + 1, dy + 1, 1, 1);
        l.fillStyle = color; l.fillRect(dx, dy, 1, 1);
      }
      px += 4;
    }
  }

  function draw(s, joy) {
    s.view.w = W; s.view.h = H;
    const h = s.hero;
    const camX = Math.round(h.x - W / 2), camY = Math.round(h.y - H / 2);
    const X = x => x - camX, Y = y => y - camY;
    l.imageSmoothingEnabled = false;

    // ground
    l.save(); l.translate(-camX, -camY); l.fillStyle = groundPat; l.fillRect(camX, camY, W, H); l.restore();
    const C = 34;
    for (let cx = Math.floor(camX / C) - 1; cx <= Math.floor((camX + W) / C) + 1; cx++)
      for (let cy = Math.floor(camY / C) - 1; cy <= Math.floor((camY + H) / C) + 1; cy++) {
        const r = hash(cx, cy);
        if (r > 0.42) continue;
        const name = DECOR[Math.floor(hash(cy, cx) * DECOR.length)];
        spr(name, 0, X(cx * C + r * 60), Y(cy * C + hash(cx + 9, cy) * C), false, false);
      }

    // aura (under everything)
    for (const w of s.weapons) if (w.id === 'aura') {
      const R = w.radius, cx = X(h.x), cy = Y(h.y + 3);
      l.fillStyle = 'rgba(255,190,70,0.13)';
      l.beginPath(); l.ellipse(cx, cy, R, R * 0.8, 0, 0, Math.PI * 2); l.fill();
      const n = Math.floor(R * 1.6);
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + s.t * 0.8;
        const flick = (i + Math.floor(s.t * 12)) % 3;
        l.fillStyle = flick ? '#ffd54a' : '#ff7a3d';
        l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * 0.8 - flick), 1, 1 + (flick === 0 ? 1 : 0));
      }
    }

    // pickups
    for (const g of s.gems) {
      const name = g.v >= 10 ? 'gemRed' : g.v >= 3 ? 'gemGreen' : 'gemBlue';
      spr(name, 0, X(g.x), Y(g.y) + Math.round(Math.sin(s.t * 4 + g.x) * 0.6), false, false);
    }
    for (const p of s.pickups) {
      shadow(X(p.x), Y(p.y) + 4, 7);
      spr(p.kind, 0, X(p.x), Y(p.y) + Math.round(Math.sin(s.t * 3) * 1.2), false, false);
    }

    // actors sorted by y
    const actors = s.enemies.slice();
    actors.push(h);
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) {
      if (a === h) {
        const sx = X(h.x), sy = Y(h.y);
        shadow(sx, sy + 7, 9);
        const blink = h.iframes > 0 && Math.floor(s.t * 20) % 2 === 0;
        if (!blink) spr('hero', h.moving ? Math.floor(s.t * 8) : 0, sx, sy, h.facing < 0, h.hurt > 0);
        // hp bar
        const bw = 14, frac = Math.max(0, h.hp / h.maxHp);
        l.fillStyle = '#1b1226'; l.fillRect(Math.round(sx - bw / 2) - 1, Math.round(sy + 10), bw + 2, 3);
        l.fillStyle = '#8e1f2e'; l.fillRect(Math.round(sx - bw / 2), Math.round(sy + 11), bw, 1);
        l.fillStyle = '#e0433f'; l.fillRect(Math.round(sx - bw / 2), Math.round(sy + 11), Math.round(bw * frac), 1);
        continue;
      }
      const d = ENEMIES[a.type];
      const sx = X(a.x), sy = Y(a.y);
      if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue;
      const sz = SP[d.sprite][0];
      if (!d.ghost) shadow(sx, sy + sz.h / 2 - 1, Math.max(6, sz.w - 2));
      const fr = Math.floor(s.t * (d.wobble ? 10 : 5) + a.phase);
      const bob = d.ghost ? Math.round(Math.sin(s.t * 3 + a.phase) * 1.5) : 0;
      spr(d.sprite, fr, sx, sy + bob, h.x < a.x, a.flash > 0, d.ghost ? 0.82 : undefined);
    }

    // orbit blades
    for (const w of s.weapons) if (w.id === 'orbit')
      for (const b of w.blades) spr('blade', 0, X(b.x), Y(b.y), false, false);

    // projectiles
    for (const p of s.projectiles) {
      if (p.kind === 'bolt') {
        l.fillStyle = 'rgba(192,140,255,0.5)';
        l.fillRect(Math.round(X(p.x - p.vx * 0.02)) - 1, Math.round(Y(p.y - p.vy * 0.02)) - 1, 2, 2);
        spr('bolt', 0, X(p.x), Y(p.y), false, false);
      } else if (p.kind === 'axe') {
        const sa = SP.axe[0];
        l.save(); l.translate(Math.round(X(p.x)), Math.round(Y(p.y))); l.rotate(Math.round(p.rot / (Math.PI / 4)) * (Math.PI / 4));
        l.drawImage(sa.n, -Math.floor(sa.w / 2), -Math.floor(sa.h / 2)); l.restore();
      }
    }

    // effects
    for (const f of s.fx) {
      if (f.type === 'spark') {
        l.globalAlpha = 1 - f.t / f.life;
        l.fillStyle = f.c; l.fillRect(Math.round(X(f.x)), Math.round(Y(f.y)), 1, 1);
        l.globalAlpha = 1;
      } else if (f.type === 'zap') {
        const rng = makeRng(f.seed + Math.floor(s.t * 30));
        const tx = X(f.x), ty = Y(f.y);
        let px = tx + (rng() - 0.5) * 20, py = 0;
        const pts = [[px, py]];
        const steps = 7;
        for (let i = 1; i <= steps; i++) {
          const k = i / steps;
          pts.push([px + (tx - px) * k + (i < steps ? (rng() - 0.5) * 10 : 0), py + (ty - py) * k]);
        }
        l.globalAlpha = 1 - f.t / f.life;
        for (const [col, wdt] of [['rgba(120,200,255,0.6)', 3], ['#ffffff', 1]]) {
          l.strokeStyle = col; l.lineWidth = wdt; l.beginPath();
          pts.forEach(([x, y], i) => i ? l.lineTo(x, y) : l.moveTo(x, y)); l.stroke();
        }
        l.fillStyle = 'rgba(255,255,200,0.5)';
        l.beginPath(); l.arc(tx, ty, 6 * (1 - f.t / f.life) + 2, 0, Math.PI * 2); l.fill();
        l.globalAlpha = 1;
      }
    }
    for (const f of s.fx) if (f.type === 'num') {
      l.globalAlpha = f.t < f.life * 0.6 ? 1 : 1 - (f.t - f.life * 0.6) / (f.life * 0.4);
      digits(X(f.x), Y(f.y), f.v, f.v >= 30 ? '#ffd54a' : '#ffffff');
      l.globalAlpha = 1;
    }

    // atmosphere
    l.drawImage(vignette, 0, 0);
    if (h.hp / h.maxHp < 0.3 && !s.over) {
      l.fillStyle = `rgba(200,20,40,${0.12 + Math.sin(s.t * 6) * 0.06})`;
      l.fillRect(0, 0, W, 3); l.fillRect(0, H - 3, W, 3); l.fillRect(0, 0, 3, H); l.fillRect(W - 3, 0, 3, H);
    }
    if (h.hurt > 0) { l.fillStyle = 'rgba(224,67,63,0.15)'; l.fillRect(0, 0, W, H); }

    // blit
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(low, 0, 0, W * scale, H * scale);

    // virtual joystick (device pixels, crisp)
    if (joy && joy.active) {
      const ox = joy.ox * dpr, oy = joy.oy * dpr, kx = joy.kx * dpr, ky = joy.ky * dpr, R = joy.R * dpr;
      ctx.lineWidth = 3 * dpr;
      ctx.strokeStyle = 'rgba(255,245,220,0.5)'; ctx.fillStyle = 'rgba(20,10,40,0.25)';
      ctx.beginPath(); ctx.arc(ox, oy, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,213,74,0.85)';
      ctx.beginPath(); ctx.arc(kx, ky, R * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(27,18,38,0.8)'; ctx.stroke();
    }
  }

  function iconURL(name, px = 4) {
    const s = SP[name][0];
    const c = document.createElement('canvas'); c.width = s.w * px; c.height = s.h * px;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(s.n, 0, 0, c.width, c.height);
    return c.toDataURL();
  }

  resize();
  return { draw, resize, iconURL };
}
