// title.js — the title scene over the main menu and the app icon. Browser glue, render only:
// a dusk sky with a moon, mountains and a dark forest beyond the rampart; the chosen hero stands
// on the wall walk beside a banner, torches flicker on the parapet, bats cross the moon and eyes
// blink in the trees. Drawn into a low-res buffer (2 CSS px per pixel) so it matches the field.

function createTitleArt(renderer) {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16);
  const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  const SKY = ['#0d0720', '#140b2a', '#1c1036', '#271442', '#36184c', '#4b1f52', '#672853', '#86334e', '#a84a40'];
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const PX = 2;   // CSS pixels per scene pixel

  // ---- the still layer: sky, moon, mountains, forest, parapet, wall ----
  function stillLayer(W, H) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    const img = x.createImageData(W, H), d = img.data;
    const put = (px, py, hex) => {
      if (px < 0 || py < 0 || px >= W || py >= H) return;
      const n = parseInt(hex.slice(1), 16), i = (py * W + px) * 4;
      d[i] = n >> 16 & 255; d[i + 1] = n >> 8 & 255; d[i + 2] = n & 255; d[i + 3] = 255;
    };
    const L = layout(W, H);
    // sky: a dithered ramp from night at the top to embers at the horizon
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const t = Math.min(1, py / L.horizon) * (SKY.length - 1);
      put(px, py, SKY[Math.max(0, Math.min(SKY.length - 1, Math.floor(t + bay(px, py) - 0.25)))]);
    }
    // moon glow, then the moon: lit from the low sun on the left, a few craters
    const { mx, my, mr } = L;
    for (let py = my - mr - 9; py <= my + mr + 9; py++) for (let px = mx - mr - 9; px <= mx + mr + 9; px++) {
      const r = Math.hypot(px + 0.5 - mx, py + 0.5 - my);
      if (r > mr && r < mr + 9 && (1 - (r - mr) / 9) * 0.75 > bay(px, py)) put(px, py, r < mr + 4 ? '#5a3a78' : '#3e2662');
    }
    const craters = [[-4, -3, 2.6], [3, 2, 2], [-1, 5, 1.6], [5, -5, 1.4], [-6, 3, 1.2]];
    for (let py = my - mr; py <= my + mr; py++) for (let px = mx - mr; px <= mx + mr; px++) {
      const dx = px + 0.5 - mx, dy = py + 0.5 - my, r = Math.hypot(dx, dy);
      if (r > mr) continue;
      const lit = -(dx * 0.75 + dy * 0.45) / mr + (1 - r / mr) * 0.6;
      let col = lit + bay(px, py) * 0.5 > 0.55 ? '#fbf1d6' : lit + bay(px, py) * 0.5 > 0.05 ? '#ecdcb4' : '#cbb68c';
      for (const [cx, cy, cr] of craters) {
        const q = Math.hypot(dx - cx, dy - cy);
        if (q < cr) col = q < cr - 0.8 && dx - cx < 0 ? '#b09c74' : '#c4ae84';
      }
      if (r > mr - 1 && dx > 0) col = '#b9a47c';
      put(px, py, col);
    }
    // far mountains with a sunset rim along the ridge
    const ridge = px => L.horizon - 9 - 6 * Math.abs(Math.sin(px * 0.045 + 1.3)) - 3 * Math.abs(Math.sin(px * 0.13 + 0.4)) - 1.5 * hash(px >> 1, 3);
    for (let px = 0; px < W; px++) {
      const top = Math.round(ridge(px));
      for (let py = top; py < H; py++) put(px, py, py === top ? '#5a2d58' : py === top + 1 && bay(px, py) > 0.4 ? '#41234e' : '#2a173e');
    }
    // nearer hills
    const hill = px => L.horizon - 3 - 3 * Math.sin(px * 0.07 + 2) - 1.5 * Math.sin(px * 0.19);
    for (let px = 0; px < W; px++) for (let py = Math.round(hill(px)); py < H; py++) put(px, py, (py + px) % 7 === 0 && py < hill(px) + 2 ? '#2a173e' : '#1f1232');
    // the forest beyond the wall: rows of pines
    for (let row = 0; row < 2; row++) {
      const base = L.forest + row * 3, col = row ? '#120a20' : '#170d28', step = row ? 5 : 4;
      for (let tx = -4 + row * 2; tx < W + 4; tx += step + Math.floor(hash(tx, row) * 3)) {
        const th = 6 + Math.floor(hash(tx, row + 7) * 7) + row * 2;
        for (let k = 0; k < th; k++) {
          const half = Math.floor(k * 0.42 + (k % 3 === 2 ? 0.9 : 0));
          for (let q = -half; q <= half; q++) put(tx + q, base - th + k, col);
        }
        put(tx, base - th - 1, col);
      }
      for (let py = base; py < H; py++) for (let px = 0; px < W; px++) put(px, py, col);
    }
    // the parapet: merlons along the far edge of the wall walk
    for (let px = 0; px < W; px++) {
      const m = (px + L.mOff) % L.mStep, merlon = m < L.mW;
      const top = merlon ? L.walk - L.mH : L.walk - 2;
      for (let py = top; py < L.walk; py++) {
        let col = '#3b3052';
        if (py === top) col = '#7a5a72';                                       // the last of the sunset on the stone
        else if (merlon && (m === 0 || m === L.mW - 1)) col = '#2c2440';
        else if ((py - top) % 3 === 0 && merlon) col = '#30273f';
        put(px, py, col);
      }
    }
    // wall walk and the inner face of the wall: staggered bricks, darker towards the bottom
    for (let px = 0; px < W; px++) {
      put(px, L.walk, '#6e5c86'); put(px, L.walk + 1, '#544468');
      for (let py = L.walk + 2; py < H; py++) {
        const row = Math.floor((py - L.walk - 2) / 3), off = row % 2 ? 3 : 0, bx = (px + off) % 7, by = (py - L.walk - 2) % 3;
        const deep = (py - L.walk) / (H - L.walk);
        let col = by === 2 || bx === 6 ? '#1e1730' : by === 0 && bx < 5 ? (deep < 0.5 ? '#4e4266' : '#3e3456') : (deep < 0.5 ? '#3f3456' : '#2f2744');
        if (deep > 0.75 && bay(px, py) < deep - 0.6) col = '#1a1428';
        if (hash(Math.floor((px + off) / 7), row) > 0.86 && by < 2 && bx < 6) col = '#352b4a';   // an odd darker stone
        put(px, py, col);
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  // where everything sits for a scene of W×H pixels
  function layout(W, H) {
    const walk = H - 13;
    return {
      horizon: walk - 6, forest: walk - 4, walk,
      mx: W - 28, my: 27, mr: 11,             // low over the mountains, clear of the title
      mW: 7, mH: 7, mStep: 12, mOff: 3,       // a merlon is centred on every 12th pixel
      heroX: Math.round(W * 0.25), banner: Math.round(W * 0.07),
      torches: [0.45, 0.72, 0.92].map(f => Math.round(W * f / 12) * 12).filter(x => x < W - 2),
    };
  }

  // a dithered warm glow: a few prebuilt radii picked by the flicker
  const glows = [];
  for (let r = 5; r <= 10; r++) {
    const c = document.createElement('canvas'); c.width = c.height = r * 2 + 1;
    const x = c.getContext('2d');
    for (let py = 0; py <= r * 2; py++) for (let px = 0; px <= r * 2; px++) {
      const q = Math.hypot(px - r, py - r) / r;
      if (q < 1 && (1 - q) * 0.85 > bay(px, py)) { x.fillStyle = q < 0.45 ? 'rgba(255,190,110,.42)' : 'rgba(255,140,70,.28)'; x.fillRect(px, py, 1, 1); }
    }
    glows.push(c);
  }

  let cvs = null, ctx = null, still = null, W = 0, H = 0, hero = 'hero', raf = 0, t0 = 0, L = null;
  const stars = [], eyes = [], bats = [];
  const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } })();

  function build() {
    W = Math.max(80, Math.round(cvs.clientWidth / PX)); H = Math.max(56, Math.round(cvs.clientHeight / PX));
    cvs.width = W; cvs.height = H;
    ctx = cvs.getContext('2d'); ctx.imageSmoothingEnabled = false;
    L = layout(W, H); still = stillLayer(W, H);
    stars.length = 0;
    for (let i = 0; i < Math.round(W / 6); i++) {
      const sx = Math.floor(hash(i, 1) * W), sy = Math.floor(hash(i, 2) * (L.horizon - 16));
      if (Math.hypot(sx - L.mx, sy - L.my) < L.mr + 8) continue;
      stars.push({ x: sx, y: sy, ph: hash(i, 3) * 6.28, sp: 0.8 + hash(i, 4) * 2, big: hash(i, 5) > 0.9 });
    }
    eyes.length = 0;
    for (let i = 0; i < 5; i++) eyes.push({ x: Math.floor(W * (0.1 + 0.8 * hash(i, 9))), y: L.forest - 1 - Math.floor(hash(i, 8) * 3), red: i % 2 === 0, ph: hash(i, 10) * 9 });
    bats.length = 0;
    for (let i = 0; i < 3; i++) bats.push({ off: hash(i, 12) * (W + 40), y: 24 + hash(i, 13) * 14, sp: 9 + hash(i, 14) * 6, ph: hash(i, 15) * 6 });
  }

  const px1 = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };
  const BAT_UP = [[0, 0], [4, 0], [1, 1], [2, 1], [3, 1], [2, 2]], BAT_DN = [[1, 1], [2, 1], [3, 1], [0, 2], [4, 2], [2, 2]];

  let last = 0;
  function frame(now) {
    if (!cvs || !cvs.isConnected) { stop(); return; }
    if (now - last < 30 && raf) { raf = requestAnimationFrame(frame); return; }   // about 30 frames a second is plenty
    last = now;
    if (Math.round(cvs.clientWidth / PX) !== W && cvs.clientWidth > 0) build();
    const t = (now - t0) / 1000;
    ctx.drawImage(still, 0, 0);
    // stars twinkle
    for (const s of stars) {
      const v = 0.5 + 0.5 * Math.sin(t * s.sp + s.ph);
      if (v < 0.15) continue;
      px1(s.x, s.y, v > 0.7 ? '#fff6d8' : '#a99ad0');
      if (s.big && v > 0.8) { px1(s.x - 1, s.y, '#8f80b8'); px1(s.x + 1, s.y, '#8f80b8'); px1(s.x, s.y - 1, '#8f80b8'); px1(s.x, s.y + 1, '#8f80b8'); }
    }
    // a falling star now and then
    const fs = t % 9;
    if (fs < 0.7) {
      const k = Math.floor(t / 9), sx = W * (0.15 + 0.5 * hash(k, 21)), sy = 4 + 8 * hash(k, 22), p = fs / 0.7;
      for (let i = 0; i < 6; i++) px1(Math.round(sx + p * 34 - i), Math.round(sy + p * 14 - i * 0.4), i === 0 ? '#fffbe8' : i < 3 ? '#cdbfff' : '#6e5c9e');
    }
    // bats crossing the sky, flapping
    for (const b of bats) {
      const bx = Math.round((b.off + t * b.sp) % (W + 40) - 20), by = Math.round(b.y + Math.sin(t * 1.7 + b.ph) * 3);
      ctx.fillStyle = '#07040e';
      for (const [dx, dy] of Math.sin(t * 14 + b.ph) > 0 ? BAT_UP : BAT_DN) ctx.fillRect(bx + dx, by + dy, 1, 1);
    }
    // eyes in the trees, blinking
    for (const e of eyes) {
      const cyc = (t + e.ph) % 4.3;
      if (cyc < 0.16 || (cyc > 2.1 && cyc < 2.4 && e.red)) continue;
      const c = e.red ? '#ff4b3a' : '#ffd23f';
      px1(e.x, e.y, c); px1(e.x + 2, e.y, c);
    }
    // mist drifting along the treeline
    ctx.fillStyle = 'rgba(160,130,200,.30)';
    for (let py = L.forest - 5; py < L.walk - 1; py++) for (let qx = 0; qx < W; qx++) {
      const dens = 0.35 + 0.3 * Math.sin(qx * 0.09 + t * 0.35 + py * 0.6) + 0.25 * Math.sin(qx * 0.023 - t * 0.2) - Math.abs(py - (L.forest - 2)) * 0.09;
      if (dens > bay(qx, py) + 0.15) ctx.fillRect(qx, py, 1, 1);
    }
    // torches on the merlons: a glow, a sconce and a flickering flame
    L.torches.forEach((tx, i) => {
      const fl = Math.sin(t * 9 + i * 2) * 0.5 + Math.sin(t * 23 + i) * 0.5, ty = L.walk - L.mH - 1;
      const g = glows[Math.max(0, Math.min(glows.length - 1, Math.round(3 + fl * 2)))];
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(g, tx - (g.width >> 1), ty - 2 - (g.height >> 1));
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#1a1220'; ctx.fillRect(tx - 1, ty, 3, 1); ctx.fillRect(tx, ty + 1, 1, 2);
      const fh = 3 + Math.round(fl + 1);
      for (let k = 0; k < fh; k++) {
        const w = k < fh - 2 ? 3 : 1, sway = k > 1 ? Math.round(Math.sin(t * 12 + k + i)) * (k > 2 ? 1 : 0) : 0;
        ctx.fillStyle = k === 0 ? '#ff6a2a' : k < fh - 1 ? '#ffb347' : '#fff1a0';
        ctx.fillRect(tx - (w >> 1) + sway, ty - 1 - k, w, 1);
      }
      px1(tx, ty - 2, '#fff1a0');
    });
    // the banner beside the hero, flapping in the wind
    const bp = L.banner, top = L.walk - 30;
    ctx.fillStyle = '#2a1a14'; ctx.fillRect(bp, top, 1, 30);
    px1(bp, top - 1, '#ffd54a');
    for (let fx = 0; fx < 12; fx++) {
      const wave = Math.round(Math.sin(t * 4 - fx * 0.6) * (fx / 11) * 1.6), len = 9 - Math.floor(fx / 4);
      for (let fy = 0; fy < len; fy++) {
        const edge = fy === 0 || fy === len - 1 || fx === 11;
        const shade = Math.sin(t * 4 - fx * 0.6 + 0.8) > 0.35;
        px1(bp + 1 + fx, top + 1 + fy + wave, edge ? '#c9902a' : shade ? '#86202e' : '#b8343e');
      }
    }
    // a crescent sewn on the cloth
    const cw = Math.round(Math.sin(t * 4 - 3) * 0.6);
    px1(bp + 5, top + 3 + cw, '#ffd54a'); px1(bp + 4, top + 4 + cw, '#ffd54a'); px1(bp + 4, top + 5 + cw, '#ffd54a'); px1(bp + 5, top + 6 + cw, '#ffd54a');
    // the hero on the wall walk, idling
    const sp = renderer.sprite(hero, 4 + Math.floor(t / 0.6) % 2), ss = renderer.spriteSize(hero);
    ctx.drawImage(sp, L.heroX - (ss.w >> 1), L.walk + 1 - ss.h);
    if (!reduce) raf = requestAnimationFrame(frame);
  }

  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; cvs = null; }

  // draws the scene into `canvas` (sized by CSS) and keeps it moving until the canvas leaves the page
  function mount(canvas, heroSprite) {
    stop();
    cvs = canvas; hero = heroSprite || 'hero'; t0 = last = performance.now();
    build();
    frame(t0);
  }

  // the app icon: moon, parapet and the hero, size×size pixels scaled by `px`
  function iconURL(heroSprite = 'hero', px = 4) {
    const S = 45, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    for (let py = 0; py < S; py++) for (let qx = 0; qx < S; qx++) {
      const t = Math.min(1, py / 34) * (SKY.length - 1);
      x.fillStyle = SKY[Math.max(0, Math.min(SKY.length - 1, Math.floor(t + bay(qx, py) - 0.25)))]; x.fillRect(qx, py, 1, 1);
    }
    const mx = 31, my = 12, mr = 8;
    for (let py = 0; py < 24; py++) for (let qx = 18; qx < S; qx++) {
      const dx = qx + 0.5 - mx, dy = py + 0.5 - my, r = Math.hypot(dx, dy);
      if (r <= mr) x.fillStyle = -(dx * 0.75 + dy * 0.45) / mr + (1 - r / mr) * 0.6 + bay(qx, py) * 0.5 > 0.3 ? '#fbf1d6' : '#d9c79c';
      else if (r < mr + 5 && (1 - (r - mr) / 5) * 0.7 > bay(qx, py)) x.fillStyle = '#4e3270';
      else continue;
      x.fillRect(qx, py, 1, 1);
    }
    [[-3, -2, 1.8], [2, 2, 1.5]].forEach(([cx, cy, cr]) => { x.fillStyle = '#c4ae84'; x.beginPath(); x.arc(mx + cx, my + cy, cr, 0, 7); x.fill(); });
    for (let qx = 0; qx < S; qx++) {
      const merlon = (qx + 2) % 9 < 5;
      x.fillStyle = '#3b3052'; x.fillRect(qx, merlon ? 30 : 33, 1, 4);
      x.fillStyle = '#7a5a72'; x.fillRect(qx, merlon ? 30 : 33, 1, 1);
      x.fillStyle = '#6e5c86'; x.fillRect(qx, 37, 1, 1);
      for (let py = 38; py < S; py++) { x.fillStyle = (py - 38) % 3 === 2 || (qx + ((py - 38) / 3 | 0) % 2 * 3) % 7 === 6 ? '#1e1730' : '#3f3456'; x.fillRect(qx, py, 1, 1); }
    }
    const sp = renderer.sprite(heroSprite, 4), ss = renderer.spriteSize(heroSprite);
    x.drawImage(sp, Math.round(S / 2 - ss.w / 2) - 3, 38 - ss.h);
    const o = document.createElement('canvas'); o.width = o.height = S * px;
    const ox = o.getContext('2d'); ox.imageSmoothingEnabled = false; ox.drawImage(c, 0, 0, S * px, S * px);
    return o.toDataURL();
  }

  return { mount, stop, iconURL, running: () => !!raf };
}
