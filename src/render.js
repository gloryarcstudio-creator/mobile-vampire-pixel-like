// render.js — Canvas 2D renderer. Draws a low-res frame and scales it by an integer factor
// for crisp pixels. World units (game logic) are converted to pixels with CONFIG.pixelsPerUnit,
// so art resolution can change without touching gameplay. Reads state; only writes state.view.

function buildSprite(pixels) {
  return {
    w: pixels.w, h: pixels.h,
    n: PF.toCanvas(pixels), f: PF.toCanvas(pixels, { flip: true }),
    wn: PF.toCanvas(pixels, { white: true }), wf: PF.toCanvas(pixels, { flip: true, white: true }),
  };
}

// edge arrows to finds left off screen: the arrow's colour per pickup kind (the sprite of the same name sits beside it)
// (chests and the star shard are shown at any distance, the rest within two screens; the shard, which burns out, first)
// Элита-вожак: the last second before it calls its kin shows (rings closing in), so there is time to strike it first
const LEADER_TELL = 1;
const FIND_ARROW = { starshard: '#ffffff', chest: '#ffcf5a', magnet: '#7cc4ff', scroll: '#a9d2ff', freeze: '#c8f0ff', drum: '#ffb04a', flies: '#dcff8a', ward: '#ff7a64', salute: '#ffb0d8', sword: '#8cf0e0', seine: '#ffe2a0', mortar: '#9ff58c', mirage: '#e0a8ff', key: '#d0844a', chalk: '#f2eedf' };
const DRUM_BEAT = 0.4;   // Боевой барабан: the beat its glow throbs to, s (150 a minute)
const MELT_WARN = 3;   // Тающие кристаллы: seconds of fading before a crystal melts
// low on health (below the low-health tip's share): potions on the field throb rose and the nearest one off screen, within
// two screens, gets an arrow ahead of every other find
const POTION_ARROW = '#ff6f8e';
const wantsPotion = s => !s.over && s.hero.hp < s.hero.maxHp * TIP_LOWHP;

function createRenderer(canvas) {
  // The visible canvas IS the low-res buffer; CSS upscales it by an exact integer with
  // image-rendering: pixelated, so there is no full-screen blit at device resolution.
  const l = canvas.getContext('2d');
  const PPU = CONFIG.pixelsPerUnit;
  let W = 300, H = 520, scale = 3, dpr = 1, vignette = null, whiteout = null, alarmVig = null, bloodVig = null;
  let moonGrad = null;   // Кровавая луна: the red moonlight, made once per screen height
  const PRINT_STEP = 6, PRINT_LIFE = 5;   // a footprint every this many world units walked; it fades over this many seconds
  let shakeAmp = 0, shakeT = 0, lastNow = 0;
  const prints = []; let printRun = null, printLast = null, printSide = 1;   // the hero's footprints (MAPS[id].look.prints)
  const skids = []; let skidLast = null;   // «Гололёд»: the hero's skid marks while he slides (h.slip), like the prints
  const SKID_STEP = 3, SKID_LIFE = 1.8;
  const opt = { flash: true, nums: true, life: true, zoom: 0, hudTop: 0, dashBox: null, covers: [] };   // screen options from Настройки; the HUD rows, the dash button, a banner and pop-up up now (CSS px)
  let coversWere = [], coversAt = -1e9;   // the banner and pop-up boxes before the last change, and when it came: arrows glide between
  function setOptions(o) {
    const z = opt.zoom, c = opt.covers;
    Object.assign(opt, o);
    if (o.covers && JSON.stringify(o.covers) !== JSON.stringify(c)) { coversWere = c; coversAt = performance.now(); }
    if (opt.zoom !== z) resize();
  }
  function shake(amp) { if (amp >= shakeAmp * (shakeT / 0.3)) { shakeAmp = amp; shakeT = 0.3; } }
  let thumpAt = -1e9;
  function thump() { thumpAt = performance.now(); }   // a guardian's footfall off screen: its edge arrow jumps
  let beatAt = -1e9, danger = 0, fellAt = 0, heroHid = 0;   // heroHid: how far a crowd covers the hero (0..1, eased)
  // Подорожник: while the wound mends, small green leaves rise round the hero and fade, a soft green glow at his chest
  function leafRise(s, sx, sy) {
    l.globalCompositeOperation = 'lighter';
    glow(sx, sy - 2, 15, 'rgba(120,230,110,A)', 0.22 + 0.05 * Math.sin(s.t * 8));
    l.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 5; i++) {   // each leaf: a dark underside, a green blade, a pale tip, turning over as it rises
      const q = (s.t * 0.8 + i / 5) % 1, x = Math.round(sx + Math.sin(i * 2.3 + q * 5) * (5 + i % 2 * 3)), y = Math.round(sy + 4 - q * 18), f = (i + Math.floor(q * 4)) % 2;
      l.globalAlpha = Math.min(1, (1 - q) * 1.6);
      l.fillStyle = '#1f4a26'; l.fillRect(x + (f ? 2 : 0), y + 1, 1, 1);
      l.fillStyle = '#8ee07a'; l.fillRect(x + 1, y, 1, 2);
      l.fillStyle = '#eaffd8'; l.fillRect(x + (f ? 0 : 2), y, 1, 1);
    }
    for (let i = 0; i < 2; i++) {   // a pale twinkle at his chest now and then
      const q = (s.t * 1.3 + i * 0.5) % 1;
      if (q > 0.35) continue;
      const x = Math.round(sx + (i ? 5 : -6)), y = Math.round(sy - 4 - i * 5);
      l.globalAlpha = 1 - q / 0.35; l.fillStyle = '#eaffd8'; l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);
    }
    l.globalAlpha = 1;
  }
  // Репейная элита: a burdock burr, a dark-rimmed brown ball with hooked spines and a lilac tuft on top; `lg` the bigger
  // one (in flight, on the ground), else the small one (on the hero, on its elite's hide); `a` turns the spines, `big` 1
  // bristles them out (its elite winding up), `dead` greys it (withered)
  const BURR_C = ['#1a0e08', '#6a4424', '#a87848', '#d8b070', '#fff0c8', '#c050c8', '#f0a0f0'];
  const BURR_DEAD = ['#1a1614', '#5a5048', '#7e7468', '#9a9080', '#c8c0b0', '#7a6a78', '#a898a6'];
  function burrPx(x, y, a, big, dead, lg) {
    const C = dead ? BURR_DEAD : BURR_C, cx = Math.round(x), cy = Math.round(y), n = lg ? 8 : 4, R = (lg ? 4 : 3);
    l.fillStyle = C[3];
    for (let i = 0; i < n; i++) { const b = a + i * Math.PI * 2 / n; l.fillRect(Math.round(cx + Math.cos(b) * R), Math.round(cy + Math.sin(b) * R), 1, 1); }
    if (big) { l.fillStyle = C[4]; for (let i = 0; i < n; i++) { const b = a + i * Math.PI * 2 / n; l.fillRect(Math.round(cx + Math.cos(b) * (R + 1)), Math.round(cy + Math.sin(b) * (R + 1)), 1, 1); } }
    l.fillStyle = C[0];
    if (lg) { l.fillRect(cx - 3, cy - 2, 7, 5); l.fillRect(cx - 2, cy - 3, 5, 7); } else { l.fillRect(cx - 2, cy - 1, 5, 3); l.fillRect(cx - 1, cy - 2, 3, 5); }
    l.fillStyle = C[1];
    if (lg) { l.fillRect(cx - 2, cy - 1, 5, 3); l.fillRect(cx - 1, cy - 2, 3, 5); } else l.fillRect(cx - 1, cy - 1, 3, 3);
    l.fillStyle = C[2]; l.fillRect(cx - 1, cy - 1, lg ? 2 : 1, 1); if (lg) l.fillRect(cx - 1, cy, 1, 1);
    l.fillStyle = C[5]; l.fillRect(cx - 1, cy - (lg ? 4 : 3), 3, 1);
    l.fillStyle = C[6]; l.fillRect(cx, cy - (lg ? 5 : 3), 1, 1);
  }
  // where the burrs sit on the hero (a new one takes the next spot), and a pip for each by his health bar; one about to
  // fall off blinks
  const BURR_SPOTS = [[-4, -3], [3, 0], [-2, 4], [4, -6], [0, -1], [-5, 2], [2, 5], [-1, -7]];
  function heroBurrs(s, sx, sy, flip) {
    for (const b of s.burrs) {
      if (b.t < 1 && Math.floor(s.t * 10) % 2) continue;
      const [ox, oy] = BURR_SPOTS[b.spot];
      burrPx(sx + (flip ? -ox : ox), sy + oy, b.spot * 0.9, 0, false);
    }
    for (let i = 0; i < s.burrs.length; i++) {
      const px = sx + 12 + i * 3, py = sy + 15;
      l.fillStyle = '#120a1c'; l.fillRect(px - 1, py - 1, 4, 4);
      l.fillStyle = '#8a5a2e'; l.fillRect(px, py, 2, 2);
      l.fillStyle = '#e080e0'; l.fillRect(px, py, 1, 1);
    }
  }
  // its hide: burrs stuck all over it; winding up they bristle and shake, and three dotted lines show where the fan will fly
  const BURR_HIDE = [[-0.28, 0.3], [0.22, 0.36], [-0.06, 0.5], [0.3, 0.6], [-0.3, 0.68], [0.08, 0.78], [-0.12, 0.22]];   // where on it (of its width and height)
  // Элита-пиявка: the light it has drunk, a blue bubble in its belly that swells with it (a level's worth fills it) and
  // throbs with each sip while it drinks
  function leechBelly(s, a, sx, top, dw, dh) {
    const k = Math.min(1, a.sipXp / s.xpNext), beat = a.sipIn ? Math.max(0, a.sipBeat / CONFIG.elite.traits.leech.beat) : 0;
    const cx = Math.round(sx), cy = Math.round(top + dh * 0.6), R = 2 + Math.round(4 * k + (beat > 0.7 ? 1 : 0));
    l.globalCompositeOperation = 'lighter'; glow(cx, cy, 8 + R * 2, 'rgba(147,210,255,A)', 0.25 + 0.3 * k + (a.sipIn ? 0.15 : 0)); l.globalCompositeOperation = 'source-over';
    pxEllipse(l, cx, cy, R + 1, R, '#120a1c');
    pxEllipse(l, cx, cy, R, R - 1, '#3d6fd1');
    if (R > 2) pxEllipse(l, cx, cy - 1, R - 1, Math.max(1, R - 2), '#93d2ff');
    l.fillStyle = '#f0f8ff'; l.fillRect(cx - Math.ceil(R / 2), cy - Math.ceil(R / 2), 1, 1);
  }
  // …and while it drinks, his light runs to it: blue motes on a sagging arc from him to its mouth, fading in off him
  function leechStream(s, e, X, Y) {
    const h = s.hero, x0 = X(h.x), y0 = Y(h.y) - 4, x1 = X(e.x), y1 = Y(e.y) - 2, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, px = -dy / L, py = dx / L;
    for (let i = 0; i < 8; i++) {
      const q = (s.t * 1.4 + i / 8 + e.phase) % 1, bow = Math.sin(Math.PI * q) * Math.min(10, L * 0.15) + Math.sin(q * 14 + i) * 1.5;
      const mx = Math.round(x0 + dx * q + px * bow), my = Math.round(y0 + dy * q + py * bow);
      const al = Math.min(1, q * 6) * (0.6 + 0.4 * (1 - q)), big = i % 3 === 0;
      l.globalCompositeOperation = 'lighter'; glow(mx, my, big ? 7 : 5, 'rgba(110,180,255,A)', 0.45 * al); l.globalCompositeOperation = 'source-over';
      l.globalAlpha = al;
      l.fillStyle = '#10204a'; l.fillRect(mx - 1, my - 1, big ? 4 : 3, big ? 4 : 3);
      l.fillStyle = '#5aa8ff'; l.fillRect(mx, my, big ? 2 : 1, big ? 2 : 1);
      if (big) { l.fillStyle = '#f0f8ff'; l.fillRect(mx, my, 1, 1); }
    }
    l.globalAlpha = 1;
  }
  function burrHide(s, a, sx, top, dw, dh, ice) {
    const T = CONFIG.elite.traits.burr, up = a.burrT > 0 && !ice, k = up ? 1 - a.burrT / T.windup : 0;
    for (let i = 0; i < BURR_HIDE.length; i++) {
      const [u, v] = BURR_HIDE[i], j = up ? ((Math.floor(s.t * 24) + i) % 2 ? 1 : -1) : 0;
      burrPx(sx + u * dw + j, top + dh * v, i * 0.7 + (up ? s.t * 3 : 0), up ? 1 : 0, false);
    }
    if (!up) return;
    const h = s.hero, a0 = Math.atan2(h.y - a.y, h.x - a.x), cy = top + dh / 2, L = 18 + 22 * k;
    l.fillStyle = `rgba(230,150,230,${(0.25 + 0.5 * k).toFixed(3)})`;
    for (let i = 0; i < T.n; i++) {
      const b = a0 + (i - (T.n - 1) / 2) * T.fan, c = Math.cos(b), sn = Math.sin(b);
      for (let d = dw * 0.4; d < dw * 0.4 + L; d += 4) l.fillRect(Math.round(sx + c * d), Math.round(cy + sn * d), 1, 1);
    }
  }
  // a burr in flight (spinning, in a low arc over its shadow) or lying where it fell (a glint now and then; it fades at the end)
  function drawBurr(s, z, X, Y) {
    const cx = X(z.x), cy = Y(z.y);
    if (cx < -10 || cy < -10 || cx > W + 10 || cy > H + 10) return;
    if (z.lay) {
      l.globalAlpha = Math.min(1, (z.life - z.t) / 0.6);
      pxEllipse(l, cx, cy + 2, 3, 1, 'rgba(10,6,14,0.4)');
      burrPx(cx, cy, z.seed * 6, 0, false, true);
      if ((z.t + z.seed * 1.5) % 1.5 < 0.12) { l.fillStyle = '#fff4d8'; l.fillRect(Math.round(cx) + 1, Math.round(cy) - 1, 1, 1); }
      l.globalAlpha = 1;
      return;
    }
    const q = Math.min(1, z.t / z.fly), lift = Math.round(Math.sin(Math.PI * q) * 5) + Math.round(4 * (1 - q));
    pxEllipse(l, cx, cy + 3, 2, 1, 'rgba(10,6,14,0.35)');
    for (let k = 1; k <= 2; k++) {   // a short streak of fluff behind it
      l.fillStyle = `rgba(240,200,150,${(0.5 - k * 0.15).toFixed(2)})`; l.fillRect(Math.round(X(z.x - z.vx * 0.035 * k)), Math.round(Y(z.y - z.vy * 0.035 * k)) - lift, 2, 2);
    }
    burrPx(cx, cy - lift, z.t * 14 + z.seed * 6, 0, false, true);
  }
  // «Тяжёлая сума»: a burlap pouch on the hero's back, on a strap over his shoulder, swelling as the experience bar fills;
  // crystals peep out of its neck, more of them the fuller it is, and it bobs with his step
  function heroPouch(s, sx, sy, flip, fr) {
    const k = pouchLoad(s), f = flip ? -1 : 1, bob = s.hero.moving ? fr % 2 : 0;
    const rx = 3.5 + 2.5 * k, ry = 4 + 3 * k, cx = Math.round(sx - f * (7 + 2 * k)), cy = Math.round(sy - 1 - 2 * k + bob);
    l.fillStyle = '#4a3420'; for (let i = 1; i <= 4; i++) l.fillRect(Math.round(cx + f * i * 1.5), Math.round(cy - ry + i * 1.2), 1, 1);   // the strap across to his shoulder
    pxEllipse(l, cx, cy, rx + 1, ry + 1, '#2a1c10');
    pxEllipse(l, cx, cy, rx, ry, '#8a6a42');
    pxEllipse(l, cx - f, cy - 1, Math.max(1, rx - 1.5), Math.max(1, ry - 2), '#b08c5a');
    l.fillStyle = '#5a4228'; l.fillRect(cx - 2, Math.round(cy - ry) + 1, 5, 1);   // its tied neck
    l.fillStyle = '#d8c08a'; l.fillRect(cx - 1, Math.round(cy - ry) + 1, 3, 1);
    const n = 1 + Math.round(k * 3);   // crystals heaped in its mouth: one in an empty pouch, four in a full one
    for (let i = 0; i < n; i++) {
      const tw = Math.floor(s.t * 4 + i * 1.7) % 4 === 0, x = cx - 2 + i * 1.4, y = Math.round(cy - ry) - (i % 2);
      l.fillStyle = '#1e5a8a'; l.fillRect(Math.round(x), y - 1, 2, 2);
      l.fillStyle = tw ? '#ffffff' : '#7ad4ff'; l.fillRect(Math.round(x), y - 1, 1, 1);
    }
  }
  // Колесо года: the season drifts round the hero: spring petals and autumn leaves fall swaying, summer sparks rise, winter
  // snow falls straight; each mote fades in and out at the ends of its way
  const YEAR_C = [['#ffb0cc', '#ffe4ee', '#c0607e'], ['#ffd860', '#fff4b8', '#c08a20'], ['#e0702c', '#f4a848', '#8a3a14'], ['#ffffff', '#c8e4ff', '#6a8ab0']];
  function yearMotes(s, sx, sy) {
    const n = s.yearSeason, C = YEAR_C[n], up = n === 1;
    for (let i = 0; i < 8; i++) {
      const q = (s.t * (up ? 0.5 : 0.34) + i / 8) % 1, sway = n === 3 ? 0 : Math.sin(s.t * 2.2 + i * 1.9) * (n === 1 ? 1 : 3);
      const x = Math.round(sx + (i * 5 % 8) * 4.6 - 16 + sway), y = Math.round(up ? sy + 10 - q * 32 : sy - 22 + q * 34);
      l.globalAlpha = Math.min(1, Math.sin(q * Math.PI) * 1.8);
      if (n === 0) { l.fillStyle = C[2]; l.fillRect(x, y + 1, 2, 1); l.fillStyle = C[0]; l.fillRect(x, y, 2, 1); l.fillStyle = C[1]; l.fillRect(x, y, 1, 1); }   // a petal
      else if (n === 1) { l.fillStyle = C[0]; l.fillRect(x, y, 2, 2); l.fillStyle = C[1]; l.fillRect(x, y, 1, 1); }   // a spark
      else if (n === 2) { l.fillStyle = C[2]; l.fillRect(x + 1, y + 1, 2, 1); l.fillStyle = i % 2 ? C[0] : C[1]; l.fillRect(x, y, 3, 1); l.fillRect(x + 1, y - 1, 1, 1); }   // a leaf
      else { l.fillStyle = C[i % 2]; l.fillRect(x, y - 1, 1, 3); l.fillRect(x - 1, y, 3, 1); }   // a snowflake
    }
    l.globalAlpha = 1;
  }
  // …and the wheel itself turns at his feet: four arcs of the seasons' colours, the season now bright, the rest dim; it
  // makes one turn in a year
  function yearWheel(s, sx, sy) {
    const Y = CONFIG.omen.year, rot = -(s.yearT / (Y.span * 4)) * Math.PI * 2, cy = sy + 8;
    for (let i = 0; i < 28; i++) {
      const q = Math.floor(i / 7), a = (i + 0.5) / 28 * Math.PI * 2 + rot, on = q === s.yearSeason;
      l.globalAlpha = on ? 0.95 : 0.3; l.fillStyle = YEAR_C[q][on ? 1 : 0];
      l.fillRect(Math.round(sx + Math.cos(a) * 13), Math.round(cy + Math.sin(a) * 5), on ? 2 : 1, 1);
    }
    l.globalAlpha = 1;
  }
  // Отсрочка: the bill floats at his front shoulder, smouldering away from left to right as its time runs out; the lines of ink
  // go one by one as foes are felled, then the seal turns green. In the last second it shakes
  const BILL_AT = [14, -10];
  function drawBill(s, X, Y) {
    const b = s.debt, B = CONFIG.omen.debt, h = s.hero, floor = b.d * (1 - B.share), q = Math.min(1, (s.t - b.t0) / B.t), left = B.t * (1 - q);
    const fr = b.left - floor < 1e-6 ? 4 : Math.min(3, Math.floor(4 * (b.d - b.left) / (b.d - floor))), sp = SP.debtBill[fr];
    const pop = Math.min(1, (s.t - b.t0) / 0.18), jit = left < 1 ? (Math.floor(s.t * 20) % 2 ? 1 : 0) : 0;
    const cx = Math.round(X(h.x)) + (h.facing < 0 ? -1 : 1) * BILL_AT[0] + jit, cy = Math.round(Y(h.y) - heroUp(s)) + BILL_AT[1] - Math.round((1 - pop) * -8) + Math.round(Math.sin(s.t * 3) * 1.2);
    const x0 = cx - Math.floor(sp.w / 2), y0 = cy - Math.floor(sp.h / 2), cut = Math.min(sp.w - 2, Math.round(q * (sp.w - 3)));
    l.globalCompositeOperation = 'lighter'; glow(x0 + cut + 1, cy, 9, fr === 4 ? 'rgba(130,240,120,A)' : 'rgba(255,140,50,A)', 0.35 + (left < 1 ? 0.3 : 0)); l.globalCompositeOperation = 'source-over';
    l.drawImage(sp.n, cut, 0, sp.w - cut, sp.h, x0 + cut, y0, sp.w - cut, sp.h);
    if (cut > 0) for (let y = 1; y < sp.h - 1; y++) {   // the smouldering edge, ragged, and a wisp of ash off it
      const k = (y * 5 + Math.floor(s.t * 9)) % 3;
      l.fillStyle = k === 0 ? '#ffe08a' : k === 1 ? '#ff8a2a' : '#c03a14'; l.fillRect(x0 + cut + (k === 2 ? 1 : 0), y0 + y, 1, 1);
    }
    if (cut > 0) for (let i = 0; i < 2; i++) { const a = (s.t * 1.4 + i * 0.5) % 1; l.globalAlpha = 0.7 * (1 - a); l.fillStyle = i ? '#ffb060' : '#8a7a78'; l.fillRect(x0 + cut - Math.round(a * 4), y0 + 2 - Math.round(a * 8) + i * 4, 1, 1); }
    l.globalAlpha = 1;
  }
  function heroBar(h, sx, sy, s) {   // the hero's health under his feet (and, in «Голодный край», his fullness under it)
    const full = s && s.scar > 0 ? s.stats.maxHp : h.maxHp;   // «Шрамы»: the bar stands for his whole health, the scars at its end
    const bw = 20, frac = Math.max(0, h.hp / full), bx = sx - bw / 2, by = sy + (s && inMortar(s) ? 28 : 16);   // under the mortar's foot while he flies
    l.fillStyle = '#120a1c'; l.fillRect(bx - 1, by - 1, bw + 2, 4);
    l.fillStyle = '#5a1020'; l.fillRect(bx, by, bw, 2);
    if (full !== h.maxHp) {   // the scarred end: a dark welt with pale stitches across it, which nothing heals
      const x0 = Math.min(bw - 1, Math.round(bw * h.maxHp / full));
      l.fillStyle = '#463444'; l.fillRect(bx + x0, by, bw - x0, 2);
      l.fillStyle = '#120a1c'; l.fillRect(bx + x0, by, 1, 2);
      l.fillStyle = '#e8c0c8'; for (let x = x0 + 2; x < bw; x += 2) l.fillRect(bx + x, by, 1, 2);
    }
    const throb = danger > 0.2 && opt.flash && heartPulse() > 0.5;   // low health: the bar flares at each heartbeat
    l.fillStyle = throb ? '#ff6a5a' : '#e0433f'; l.fillRect(bx, by, Math.round(bw * frac), 2);
    l.fillStyle = throb ? '#ffd0c4' : '#ff8a7a'; l.fillRect(bx, by, Math.round(bw * frac), 1);
    if (s && s.stats.horn > 0 && s.hornN > 0) {   // Охотничий рог: how far this streak has got toward the next call, a brass line over the bar
      const w = Math.min(bw, Math.round(bw * s.hornN / hornNeed(s)));
      l.fillStyle = '#120a1c'; l.fillRect(bx - 1, by - 3, bw + 2, 2);
      l.fillStyle = '#4a3414'; l.fillRect(bx, by - 2, bw, 1);
      l.fillStyle = '#ffd060'; l.fillRect(bx, by - 2, w, 1);
    }
    if (s && s.leafPool > 0.5) {   // Подорожник: the part of the wound that will mend, green after the red; blinking bright as it mends
      const x0 = Math.round(bw * frac), x1 = Math.min(bw, Math.round(bw * (h.hp + s.leafPool) / full)), on = s.leafOn && Math.floor(s.t * 6) % 2 === 0;
      if (x1 > x0) { l.fillStyle = on ? '#8ee07a' : '#4e8a46'; l.fillRect(bx + x0, by, x1 - x0, 2); l.fillStyle = on ? '#d8ffc8' : '#7cb86a'; l.fillRect(bx + x0, by, x1 - x0, 1); }
    }
    if (s && s.debt && h.hp > 0) {   // Отсрочка: the health already owed, at the end of what he has, amber with a light running along it
      const x1 = Math.round(bw * frac), x0 = Math.min(Math.max(0, x1 - 1), Math.round(bw * Math.max(0, h.hp - s.debt.left) / full)), run = Math.floor(s.t * 5);
      for (let x = x0; x < x1; x++) { const on = (x + run) % 3 === 0; l.fillStyle = on ? '#fff0b8' : '#ffa24a'; l.fillRect(bx + x, by, 1, 1); l.fillStyle = on ? '#ffb45a' : '#b0521c'; l.fillRect(bx + x, by + 1, 1, 1); }
    }
    if (throb) { l.fillStyle = 'rgba(255,90,80,0.45)'; l.fillRect(bx - 2, by - 2, bw + 4, 1); l.fillRect(bx - 2, by + 3, bw + 4, 1); l.fillRect(bx - 2, by - 1, 1, 4); l.fillRect(bx + bw + 1, by - 1, 1, 4); }
    if (s && hungerOn(s) && !s.over) {   // «Голодный край»: fullness, an amber bar just under the health; low, it flickers red; empty, its trough throbs
      const C = CONFIG.hunger, f = Math.max(0, Math.min(1, s.full / C.max)), y2 = by + 3, blink = Math.floor(s.t * 8) % 2 === 0;
      l.fillStyle = '#120a1c'; l.fillRect(bx - 1, y2 - 1, bw + 2, 4);
      l.fillStyle = f <= 0 && blink ? '#8a1a10' : '#3a2a12'; l.fillRect(bx, y2, bw, 2);
      const low = s.full < C.warn && blink, w2 = Math.max(f > 0 ? 1 : 0, Math.round(bw * f));
      l.fillStyle = low ? '#ff5a3a' : '#e8a23a'; l.fillRect(bx, y2, w2, 2);
      l.fillStyle = low ? '#ffb09a' : '#ffd98a'; l.fillRect(bx, y2, w2, 1);
    }
  }
  // the fallen hero, turned onto his side about his feet; `k` 0..1 how far over he has toppled (it speeds up as he goes)
  function fallenHero(s, sx, sy, k) {
    const h = s.hero, hs = SP[heroSprite(s)][4], ang = k * k * Math.PI / 2;
    l.save(); l.translate(sx, sy + 8); l.rotate(-h.facing * ang);
    l.drawImage(h.facing < 0 ? hs.f : hs.n, -Math.floor(hs.w / 2), -hs.h + 4); l.restore();
  }
  function beat() { beatAt = performance.now(); }   // low health: main beats the heart, the dark red at the edges throbs with it
  const LOW_HP = 0.3;
  function heartPulse() {   // lub-dub: a strong throb, a softer one 0.17 s later
    const t = (performance.now() - beatAt) / 1000;
    return Math.min(1, Math.exp(-t / 0.12) + (t > 0.17 ? 0.6 * Math.exp(-(t - 0.17) / 0.12) : 0));
  }

  const SP = {};
  for (const k in SPRITES) {
    const d = SPRITES[k];
    SP[k] = [];
    for (let f = 0; f < d.n; f++) SP[k].push(buildSprite(d.make(f)));
  }
  // the hero as he is dressed this run: Облик победителя if it was picked (and there is one)
  const heroSprite = s => { const b = HEROES[s.heroId].sprite; return s.look === 'alt' && SP[b + 'Alt'] ? b + 'Alt' : b; };

  // ---------- deaths (drawn only, the simulation never sees them) ----------
  // A beaten foe bursts into chunks of its own sprite: they fly out, bounce and settle, then fade. Each kind leaves
  // a mark on the ground for a few seconds: bones, a splat, a scorch, frost or a small stain. Spirits rise and thin
  // away instead of breaking. Lanterns and altar stones break into chunks and leave nothing.
  const DEATH_KIND = { skeleton: 'bones', slime: 'splat', ooze: 'splat', mudling: 'splat', toad: 'splat', kikimora: 'splat',
    wraith: 'spirit', wisp: 'spirit', dusklord: 'spirit', cinder: 'scorch', beetle: 'scorch', brooder: 'scorch', emberEgg: 'scorch', bloater: 'scorch', imp: 'scorch', ashgolem: 'scorch',
    frostling: 'frost', icegolem: 'frost', archer: 'bones', bannerman: 'bones', convict: 'bones', armored: 'rust', irongolem: 'rust', necro: 'bones', worm: 'scorch', yeti: 'frost', miner: 'bones', shardling: 'frost', gemeater: 'frost', gemeater2: 'frost', gemeater3: 'frost', crystalgolem: 'frost', ringer: 'frost', shieldman: 'frost', frostwitch: 'frost', shieldmanCracked: 'frost', shieldmanBare: 'frost', sandling: 'sand', blower: 'sand', sandgolem: 'sand' };
  const chunkCache = {};
  function chunksOf(name) {   // the sprite cut into small blocks that have something in them
    if (chunkCache[name]) return chunkCache[name];
    const p = SPRITES[name].make(0), B = p.w > 32 ? 4 : 3, list = [];
    for (let by = 0; by < p.h; by += B) for (let bx = 0; bx < p.w; bx += B) {
      let n = 0;
      for (let y = by; y < Math.min(p.h, by + B); y++) for (let x = bx; x < Math.min(p.w, bx + B); x++) if (p.px[y * p.w + x]) n++;
      if (n >= B) list.push([bx, by, Math.min(B, p.w - bx), Math.min(B, p.h - by)]);
    }
    return (chunkCache[name] = { w: p.w, h: p.h, list });
  }
  let bits = [], marks = [], deathGame = null, deathT = 0;
  function drawArrow(x, y, vx, vy) {   // a dead archer's arrow: iron head, wooden shaft, pale fletching
    const v = Math.hypot(vx, vy) || 1, dx = vx / v, dy = vy / v;
    for (let i = 0; i <= 9; i++) {
      l.fillStyle = i < 2 ? '#e8ecf4' : i < 8 ? '#a8784a' : '#efe6d4';
      l.fillRect(Math.round(x - dx * i), Math.round(y - dy * i), 1, 1);
      if (i === 1) { l.fillStyle = '#9aa2b8'; l.fillRect(Math.round(x - dx + dy), Math.round(y - dy - dx), 1, 1); l.fillRect(Math.round(x - dx - dy), Math.round(y - dy + dx), 1, 1); }
      if (i >= 8) { l.fillStyle = '#d8cfbe'; l.fillRect(Math.round(x - dx * i + dy * 1.4), Math.round(y - dy * i - dx * 1.4), 1, 1); l.fillRect(Math.round(x - dx * i - dy * 1.4), Math.round(y - dy * i + dx * 1.4), 1, 1); }
    }
  }
  // Самострельщик's quarrel: a pale rush of air behind, a thick dark shaft, red fletching, an iron head with a bright tip
  // Солнцелов: where the middle of his lens is on the screen, for his sprite drawn at (x, y) (LENS_AT, sprites.js)
  // (an elite is drawn bigger, always in his walking sprite, where the lens is a little lower: LENS_WALK)
  function lensAt(e, x, y, flip) {
    if (e.elite) {
      const sp = SP[ENEMIES[e.type].sprite][0], k = (sp.w > 24 ? 1.5 : 2) * (e.grow || 1), dw = Math.round(sp.w * k), dh = Math.round(sp.h * k);
      return [Math.round(x - dw / 2) + ((flip ? sp.w - 1 - LENS_WALK[0] : LENS_WALK[0]) + 0.5) * k, Math.round(y - dh / 2 - (k - 1) * 4) + (LENS_WALK[1] + 0.5) * k];
    }
    const sp = SP[e.spr || ENEMIES[e.type].sprite][0];
    return [Math.round(x - sp.w / 2) + (flip ? sp.w - 1 - LENS_AT[0] : LENS_AT[0]) + 0.5, Math.round(y - sp.h / 2) + LENS_AT[1] + 0.5];
  }
  // the light from the lens down to the spot on the sand: a pale shaft, a brighter thread in it, motes running down it
  function drawSunBeam(s, z, X, Y) {
    const o = s.enemies.find(e => e.id === z.from);
    if (!o || o.dead) return;
    const fade = z.out >= 0 ? Math.max(0, 1 - (z.t - z.out) / 0.35) : Math.min(1, z.t / 0.15);
    const [x0, y0] = lensAt(o, X(o.x), Y(o.y), o.cdx < 0), x1 = X(z.x), y1 = Y(z.y), len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 2 || fade <= 0) return;
    l.globalCompositeOperation = 'lighter';
    l.strokeStyle = `rgba(255,200,100,${(0.12 * fade).toFixed(3)})`; l.lineWidth = 4;
    l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
    l.strokeStyle = `rgba(255,240,190,${(0.28 * fade).toFixed(3)})`; l.lineWidth = 1;
    l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
    l.fillStyle = `rgba(255,250,225,${(0.8 * fade).toFixed(3)})`;
    for (let i = 0; i < 3; i++) {
      const q = (s.t * 1.8 + i / 3) % 1;
      l.fillRect(Math.round(x0 + (x1 - x0) * q), Math.round(y0 + (y1 - y0) * q), 1, 1);
    }
    l.globalCompositeOperation = 'source-over';
  }
  // Горнодув's jet of flame: a tongue of fire out from his nozzle along the sweep's angle, widest at its middle, a hot
  // yellow core, ragged red edges flickering; embers left hanging behind it in the swept fan
  function drawJet(s, z, X, Y) {
    const J = ENEMIES[z.by].jet, cx = X(z.x), cy = Y(z.y), L = J.len * PPU, S0 = J.start * PPU, ux = Math.cos(z.a), uy = Math.sin(z.a);
    if (cx < -L || cy < -L || cx > W + L || cy > H + L) return;
    const fl = Math.floor(s.t * 30), on = Math.min(1, z.t / 0.08);
    l.globalCompositeOperation = 'lighter';
    for (let i = 1; i <= 3; i++) glow(cx + ux * L * i / 3.6, cy + uy * L * i / 3.6, 9 + i * 2, 'rgba(255,140,50,A)', 0.32 * on);
    l.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) {   // embers hanging in the fan behind the jet
      const q = (i * 0.618 + z.seed + fl * 0.031) % 1, ang = z.a - z.dir * (0.04 + i * 0.03), rr = S0 + (L - S0) * q;
      l.globalAlpha = 1 - i / 9; l.fillStyle = i % 2 ? '#ffb43a' : '#e2461e';
      l.fillRect(Math.round(cx + Math.cos(ang) * rr), Math.round(cy + Math.sin(ang) * rr - i * 0.6), 1, 1);
    }
    l.globalAlpha = 1;
    const reach = S0 + (L - S0) * on, cols = ['#a8240f', '#f0641c', '#ffb43a', '#fff4c4'];
    for (let pass = 0; pass < 4; pass++) {   // the flame in four layers, dark edge first, white-hot core last
      l.fillStyle = cols[pass];
      for (let d = S0; d <= reach; d += 1.5) {
        const q = (d - S0) / (L - S0), w = 0.8 + q * 2.8 - pass * (0.7 + q * 0.5);
        if (w < 0 || (pass === 3 && q > 0.55) || (pass === 2 && q > 0.85)) continue;
        if (q > 0.78 && (fl + Math.round(d * 0.7)) % 3 === 0) continue;   // the ragged tip
        const j = Math.sin(d * 0.9 + fl * 2.3) * q * 1.8, px = Math.round(cx + ux * d - uy * j), py = Math.round(cy + uy * d + ux * j), r = Math.round(w);
        l.fillRect(px - r, py - r, r * 2 + 1, r * 2 + 1);
      }
    }
    for (let i = 0; i < 3; i++) {   // smoke rolling off the tip
      const q = (s.t * 2.2 + i / 3) % 1, tx = cx + ux * (L + q * 6), ty = cy + uy * (L + q * 6) - q * 8;
      l.globalAlpha = (1 - q) * 0.6 * on; l.fillStyle = '#5a4e48';
      l.fillRect(Math.round(tx + (i - 1) * 2), Math.round(ty), 2, 2);
    }
    l.globalAlpha = 1;
  }
  // Саранча: the band on the ground under the lane of a heap about to rise (and what is left of it while the swarm flies)
  function plagueLane(s, X, Y) {
    const P = s.plague, K = ENEMIES.locust.plague, stir = P.st === 'stir', k = stir ? 1 - P.t / K.stir : 1, len = (stir ? P.len : P.t * K.fly) * PPU, hw = (K.wide + 3) * PPU;
    const cx = X(P.x), cy = Y(P.y) + 5, ux = P.ux, uy = P.uy;
    if (len < 4) return;
    l.fillStyle = `rgba(150,40,16,${(stir ? 0.1 + 0.16 * k : 0.12).toFixed(3)})`;
    l.beginPath(); l.moveTo(cx - uy * hw, cy + ux * hw); l.lineTo(cx + ux * len - uy * hw, cy + uy * len + ux * hw); l.lineTo(cx + ux * len + uy * hw, cy + uy * len - ux * hw); l.lineTo(cx + uy * hw, cy - ux * hw); l.closePath(); l.fill();
    if (!stir) return;
    const run = s.t * (P.t <= K.lock ? 90 : 34) % 22;
    for (let r = 14 + run; r < len; r += 22) {   // chevrons, pointing the way it will go
      const q = Math.min(1, (r - 10) / 20, (len - r) / 24) * (0.3 + 0.5 * k), c = P.t <= K.lock ? '255,214,130' : '255,140,70';
      for (const [o, col] of [[1, `rgba(40,14,10,${(q * 0.7).toFixed(3)})`], [0, `rgba(${c},${q.toFixed(3)})`]]) {
        l.fillStyle = col;
        for (let i = -7; i <= 7; i++) { const b = r - Math.abs(i) * 0.8; l.fillRect(Math.round(cx + ux * b - uy * i) - 1, Math.round(cy + uy * b + ux * i) - 1 + o, 2, 2); }
      }
    }
  }
  // ...and the haze of small fry round the big ones: a cloud of dark specks that gathers over the heap and flies with it
  function plagueCloud(s, X, Y) {
    const P = s.plague, K = ENEMIES.locust.plague, fly = P.st === 'fly', k = fly ? 1 : Math.max(0, 1 - P.t / (K.stir * 0.7)), n = Math.round(k * (10 + P.n * 3)), ice = s.freezeT > 0, t = ice ? 0 : s.t;
    for (let i = 0; i < n; i++) {
      const a = t * (2.2 + hash(i, 3) * 2.6) * (i % 2 ? 1 : -1) + hash(i, 5) * 6.28, R = (5 + hash(i, 7) * (K.wide + 7)) * PPU, back = fly ? hash(i, 11) * 26 : 0;
      const x = Math.round(X(P.x) + Math.cos(a) * R - P.ux * back), y = Math.round(Y(P.y) - (fly ? 13 : 4 + k * 9) + Math.sin(a) * R * 0.6 - P.uy * back + Math.sin(t * 13 + i) * 2);
      l.fillStyle = '#1a0c12'; l.fillRect(x - 1, y, 3, 1); l.fillStyle = Math.floor(t * 20 + i) % 2 ? '#e8b85a' : '#7a3e1c'; l.fillRect(x - 1 + i % 2, y - 1, 2, 1);
    }
  }
  // Жница's sickle flying its loop: a faint streak along the way it came, its shadow on the ground, the sickle spinning
  function drawSerp(s, z, X, Y) {
    const cx = X(z.x), cy = Y(z.y);
    if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) return;
    const T = ENEMIES[z.by].toss, u = Math.min(1, z.t / z.life);
    for (let i = 1; i <= 8; i++) {   // the air it cut through
      const [px, py] = serpAt(z.ox, z.oy, z.ax, z.ay, z.side, T.wide, z.ex, z.ey, Math.max(0, u - i * 0.014));
      l.fillStyle = `rgba(236,240,255,${(0.5 - i * 0.055).toFixed(3)})`; l.fillRect(Math.round(X(px)) - 1, Math.round(Y(py)) - 1, 2, 2);
    }
    pxEllipse(l, cx, cy + 7, 3, 1, 'rgba(10,6,14,0.35)');
    const q = Math.floor(s.t * 20) % 4, a0 = s.t * 20 * z.side;
    l.strokeStyle = 'rgba(230,236,255,0.4)'; l.lineWidth = 1;   // the blur of its whirl
    l.beginPath(); l.arc(cx, cy, 8, a0, a0 + Math.PI * 1.2); l.stroke();
    spr('serp', z.side > 0 ? q : 3 - q, cx, cy, false, false);
  }
  function drawQuarrel(s, z, X, Y) {
    const x = X(z.x), y = Y(z.y), v = Math.hypot(z.vx, z.vy) || 1, dx = z.vx / v, dy = z.vy / v, back = Math.min(30, Math.hypot(z.x - z.ox, z.y - z.oy) * PPU);
    if (x < -40 || y < -40 || x > W + 40 || y > H + 40) return;
    for (let i = 18; i < back + 12; i++) {   // the air it tore through
      const a = 0.5 * (1 - (i - 18) / 24);
      if (a <= 0) break;
      l.fillStyle = `rgba(255,244,220,${a.toFixed(3)})`;
      l.fillRect(Math.round(x - dx * i), Math.round(y - dy * i), 1, 1); l.fillRect(Math.round(x - dx * i - dy), Math.round(y - dy * i + dx), 1, 1);
    }
    for (let i = 0; i <= 18; i++) {
      const px = Math.round(x - dx * i), py = Math.round(y - dy * i);
      if (i < 4) {   // the iron head, broad at its back
        l.fillStyle = i === 0 ? '#ffffff' : '#d6deef'; l.fillRect(px, py, 1, 1); l.fillStyle = '#8c98b8'; l.fillRect(Math.round(px - dy), Math.round(py + dx), 1, 1);
        if (i === 3) { l.fillStyle = '#5e6a8c'; l.fillRect(Math.round(px + dy), Math.round(py - dx), 1, 1); l.fillRect(Math.round(px - dy * 2), Math.round(py + dx * 2), 1, 1); }
        continue;
      }
      l.fillStyle = i < 14 ? '#2e1c10' : '#c83a2e'; l.fillRect(px, py, 1, 1);
      l.fillStyle = i < 14 ? '#8a5a30' : '#ff7a5a'; l.fillRect(Math.round(px - dy), Math.round(py + dx), 1, 1);   // two pixels thick
      if (i >= 14) { l.fillStyle = '#f0e6d0'; l.fillRect(Math.round(px + dy * 1.6), Math.round(py - dx * 1.6), 1, 1); l.fillRect(Math.round(px - dy * 2.6), Math.round(py + dx * 2.6), 1, 1); }
    }
  }
  function drawQuill(x, y, vx, vy) {   // a hedgehog's quill: a bright point and a dark shaft two pixels thick, a faint streak behind
    const v = Math.hypot(vx, vy) || 1, dx = vx / v, dy = vy / v;
    for (let i = 0; i <= 8; i++) {
      const w = i < 6 ? 2 : 1;
      l.fillStyle = i < 2 ? '#fff4dc' : i < 3 ? '#cdb894' : i < 6 ? '#3e2b1d' : 'rgba(255,236,200,0.3)';
      l.fillRect(Math.round(x - dx * i) - (w > 1 ? 1 : 0), Math.round(y - dy * i) - (w > 1 ? 1 : 0), w, w);
    }
  }
  function onDeath(f) {
    const kind = f.how || DEATH_KIND[f.sprite] || (ENEMIES[f.sprite] ? 'stain' : 'debris');
    if (kind === 'sink' || kind === 'fade') return;   // these keep the old squash
    const sp = SP[f.sprite][0], ek = f.elite ? eliteScale(f.sprite) : 1, big = sp.w > 32 || ek > 1, feet = f.y + sp.h * ek / 2 / PPU - 1, seed = Math.floor(f.x * 13) ^ Math.floor(f.y * 7);
    if (kind === 'spirit') { bits.push({ ghost: true, name: f.sprite, flip: f.flip, zs: ek, x: f.x, y: f.y, t: 0, life: big ? 1.1 : 0.7 }); return; }
    if (bits.length < 460) {
      const C = chunksOf(f.sprite), step = bits.length > 280 ? 2 : 1, pow = big ? 1.5 : 1;   // a crowded screen gets half the chunks
      // an elite is drawn bigger (crowned), so it breaks into bigger chunks over its whole size, not a small foe's
      C.list.forEach((c, i) => {
        if (i % step) return;
        const r1 = hash(i * 7 + 1, seed), r2 = hash(i * 11 + 3, seed + 1), r3 = hash(i + 5, seed + 2);
        const ox = (c[0] + c[2] / 2 - C.w / 2) * (f.flip ? -1 : 1) * ek, oy = (c[1] + c[3] / 2 - C.h / 2) * ek;   // art pixels from the centre
        bits.push({ name: f.sprite, flip: f.flip, c, zs: ek, x: f.x + ox / PPU, y: f.y + oy / PPU,
          vx: (ox * 1.1 + (r1 - 0.5) * 22) * pow, vy: (oy * 0.7 - 28 - r2 * 34) * pow,
          z: feet + (r3 - 0.5) * 4, t: 0, life: (big ? 1.6 : 0.85) + r3 * 0.4 });
      });
    }
    if (kind === 'debris' || f.apart) return;   // (a knight whose helmet rolled aside: helmLie draws his plates)
    marks.push({ kind, x: f.x, y: feet, t: 0, life: kind === 'bones' || kind === 'rust' ? 4.5 : 3, col: ENEMY_BLOOD[f.sprite] || '#c8c0b0', seed: hash(seed, 9), big });
    if (marks.length > 80) marks.shift();
  }
  // a spinning blade (axe, sickle) in eighth turns, with two faint ghosts a turn-step behind it: the whirl reads as a blur
  // of motion rather than a picture jumping between angles. The ghosts trail back along its flight a little too
  function whirled(x, y, p, img, w, h) {   // x, y: where it is on screen
    const st = Math.PI / 4, a = Math.round(p.rot / st) * st, dir = p.spin < 0 ? -1 : 1;
    for (let k = 2; k >= 1; k--) {
      l.globalAlpha = k === 1 ? 0.4 : 0.17;
      l.save(); l.translate(Math.round(x - p.vx * 0.006 * k * PPU), Math.round(y - p.vy * 0.006 * k * PPU)); l.rotate(a - dir * st * k);
      l.drawImage(img, -Math.floor(w / 2), -Math.floor(h / 2)); l.restore();
    }
    l.globalAlpha = 1;
    l.save(); l.translate(x, y); l.rotate(a); l.drawImage(img, -Math.floor(w / 2), -Math.floor(h / 2)); l.restore();
  }
  function stepDeaths(s, fdt) {
    if (deathGame !== s) { deathGame = s; bits = []; marks = []; deathT = s.t; }
    for (const f of s.fx) if (f.type === 'die' && !f.seen) { f.seen = true; onDeath(f); }
    const dt = s.over ? fdt * 0.5 : Math.max(0, Math.min(0.1, s.t - deathT));   // freezes with the game; slow during the last fall
    deathT = s.t;
    if (!dt) return;
    for (const b of bits) {
      b.t += dt;
      if (b.ghost || b.rest) continue;
      b.vy += 230 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y >= b.z && b.vy > 0) {   // hits the ground: bounces lower each time, then lies still
        b.y = b.z; b.vy *= -0.32; b.vx *= 0.5;
        if (Math.abs(b.vy) < 14) b.rest = true;
      }
    }
    bits = bits.filter(b => b.t < b.life);
    for (const m of marks) m.t += dt;
    marks = marks.filter(m => m.t < m.life);
  }
  function quakeLines(f) {   // the cracks one hammer blow leaves: five jagged lines out from the middle
    const seed = Math.floor(f.x * 7) ^ Math.floor(f.y * 13), out = [];
    for (let i = 0; i < 5; i++) {
      const a = f.a + (i / 5) * Math.PI * 2 + (hash(i, seed) - 0.5) * 0.8, len = f.r * PPU * (0.55 + hash(i + 9, seed) * 0.45), pts = [[0, 0]];
      for (let k = 1; k <= 4; k++) { const q = k / 4, j = (hash(i * 5 + k, seed + 3) - 0.5) * 4; pts.push([Math.cos(a) * len * q - Math.sin(a) * j, (Math.sin(a) * len * q + Math.cos(a) * j) * 0.7]); }
      out.push(pts);
    }
    return out;
  }
  function drawQuakes(X, Y, s) {   // Боевой молот: the ground cracks where it lands, then the cracks fade
    for (const f of s.fx) {
      if (f.type !== 'quake') continue;
      const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 4;
      if (!f.lines) f.lines = quakeLines(f);
      l.globalAlpha = Math.min(1, (1 - k) * 2);
      for (const [col, wdt] of f.big ? [['#140c0a', 3], [k < 0.6 ? '#ff7a24' : '#6e2a14', 1]] : [['#1a1614', 2]]) {
        l.strokeStyle = col; l.lineWidth = wdt; l.beginPath();
        for (const pts of f.lines) pts.forEach(([x, y], i) => i ? l.lineTo(Math.round(cx + x) + 0.5, Math.round(cy + y) + 0.5) : l.moveTo(cx + 0.5, cy + 0.5));
        l.stroke();
      }
      l.globalAlpha = 1;
    }
  }
  function drawHammer(X, Y, s, h, sx, sy) {   // the hammer raised over the hero's head, then down on the ground
    for (const w of s.weapons) {
      const sw = w.swing;
      if (!sw || WEAPONS[w.id].kind !== 'hammer') continue;
      const sp = SP[w.id === 'quake' ? 'hammerBig' : 'hammer'][0], side = Math.cos(sw.a) >= 0 ? 1 : -1, wu = 0.22;
      const strike = Math.atan2(Math.sin(sw.a) * 0.8, Math.cos(sw.a)) + Math.PI / 2;
      let th, a = 1;
      if (sw.t < wu) th = -side * (0.25 + 1.0 * sw.t / wu);   // tipping back over the shoulder
      else { th = strike; a = Math.min(1, (0.42 - sw.t) / 0.1); }
      th = Math.round(th / (Math.PI / 8)) * (Math.PI / 8);
      const px = sx + side * 4, py = sy + 2;
      if (sw.t >= wu && sw.t < wu + 0.07) {   // the swing's white trail
        l.globalAlpha = 0.5; l.strokeStyle = '#ffffff'; l.lineWidth = 2; l.beginPath();
        const r0 = sp.h - 3, a0 = -Math.PI / 2 - side * 1.25, a1 = strike - Math.PI / 2;
        l.arc(px, py, r0, Math.min(a0, a1), Math.max(a0, a1)); l.stroke(); l.globalAlpha = 1;
      }
      l.globalAlpha = Math.max(0, a);
      l.save(); l.translate(px, py); l.rotate(th); l.drawImage(side < 0 ? sp.f : sp.n, -Math.floor(sp.w / 2), -sp.h + 2); l.restore();
      l.globalAlpha = 1;
    }
  }
  function drawMarks(X, Y, s) {   // what the dead leave on the ground
    for (const m of marks) {
      const sx = X(m.x), sy = Y(m.y), a = Math.min(1, (m.life - m.t) / 1, m.t / 0.12), sc = m.big ? 2 : 1;
      if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) continue;
      l.globalAlpha = a;
      if (m.kind === 'bones') spr('bones', 0, sx, sy - 1, m.seed > 0.5);
      else if (m.kind === 'splat') {
        pxEllipse(l, sx, sy, (6 + m.seed * 3) * sc, 2.4 * sc, m.col, m.seed);
        l.fillStyle = m.col;
        for (let i = 0; i < 4; i++) { const q = hash(i, Math.floor(m.seed * 999)); l.fillRect(Math.round(sx + (q - 0.5) * 22 * sc), Math.round(sy + (hash(i, 7) - 0.5) * 8), 1 + (i % 2), 1); }
      } else if (m.kind === 'scorch') {
        pxEllipse(l, sx, sy, 7 * sc, 2.6 * sc, 'rgba(24,14,12,0.55)', m.seed);
        if (m.t < 1.6) for (let i = 0; i < 3; i++) {
          l.fillStyle = (Math.floor(s.t * 8) + i) % 3 ? '#ff7a24' : '#ffe890';
          l.fillRect(Math.round(sx + (hash(i, Math.floor(m.seed * 999)) - 0.5) * 10 * sc), Math.round(sy + (hash(i, 3) - 0.5) * 3), 1, 1);
        }
      } else if (m.kind === 'frost') {
        pxEllipse(l, sx, sy, 6 * sc, 2.2 * sc, 'rgba(190,230,255,0.55)', m.seed);
        l.fillStyle = '#ffffff';
        for (let i = 0; i < 3; i++) l.fillRect(Math.round(sx + (hash(i, Math.floor(m.seed * 999)) - 0.5) * 12 * sc), Math.round(sy - 1 + (hash(i, 5) - 0.5) * 3), 1, 2);
      } else if (m.kind === 'sand') {   // a whirl dropping its grit: a low heap of sand and a few grains round it
        pxEllipse(l, sx, sy, 5 * sc, 1.8 * sc, 'rgba(150,110,62,0.6)', m.seed);
        pxEllipse(l, sx - sc, sy - 1, 3 * sc, 1.2 * sc, 'rgba(226,196,138,0.75)', m.seed);
        l.fillStyle = '#d8b878';
        for (let i = 0; i < 5; i++) l.fillRect(Math.round(sx + (hash(i, Math.floor(m.seed * 999)) - 0.5) * 16 * sc), Math.round(sy + (hash(i, 13) - 0.5) * 5), 1, 1);
      } else if (m.kind === 'rust') {   // empty plate falls apart: rust flakes and a dented helm
        pxEllipse(l, sx, sy, 7 * sc, 2.4 * sc, 'rgba(60,34,22,0.5)', m.seed);
        for (let i = 0; i < 6; i++) {
          const q = hash(i, Math.floor(m.seed * 999));
          l.fillStyle = i % 3 ? '#6c4029' : '#93613d';
          l.fillRect(Math.round(sx + (q - 0.5) * 16 * sc), Math.round(sy + (hash(i, 11) - 0.5) * 4 * sc), 1 + (i % 2), 1);
        }
        if (!m.big) {
          const hx = Math.round(sx + (m.seed - 0.5) * 6);
          pxEllipse(l, hx, sy - 1, 3, 2, '#6c4029'); l.fillStyle = '#93613d'; l.fillRect(hx - 2, sy - 3, 3, 1);
          l.fillStyle = '#22130e'; l.fillRect(hx - 1, sy - 1, 3, 1);   // the visor slit
        }
      } else {   // a small stain in the foe's colour
        l.globalAlpha = a * 0.55;
        pxEllipse(l, sx, sy, (3 + m.seed * 2) * sc, 1.4 * sc, m.col, m.seed);
        l.fillStyle = m.col; l.fillRect(Math.round(sx + 5 * sc), Math.round(sy), 1, 1); l.fillRect(Math.round(sx - 6 * sc), Math.round(sy + 1), 1, 1);
      }
    }
    l.globalAlpha = 1;
  }
  function drawBits(X, Y) {   // flying chunks and rising spirits
    for (const b of bits) {
      const a = Math.min(1, (b.life - b.t) / 0.35);
      if (b.ghost) {
        const sp = SP[b.name][0], k = b.t / b.life, z = b.zs || 1, dw = Math.max(1, Math.round(sp.w * z * (1 - k * 0.55))), dh = Math.round(sp.h * z * (1 + k * 0.9));
        const sx = X(b.x), sy = Y(b.y) - Math.round(k * 14);
        l.globalCompositeOperation = 'lighter';
        glow(sx, sy, sp.w * 0.7, 'rgba(160,220,255,A)', 0.35 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        l.globalAlpha = 0.85 * (1 - k);
        l.drawImage(b.flip ? sp.f : sp.n, sx - Math.floor(dw / 2), sy + Math.floor(sp.h / 2) - dh, dw, dh);
        continue;
      }
      const sp = SP[b.name][0], c = b.c, sx = X(b.x), sy = Y(b.y);
      if (sx < -10 || sy < -10 || sx > W + 10 || sy > H + 10) continue;
      l.globalAlpha = a;
      const cw = Math.round(c[2] * (b.zs || 1)), ch = Math.round(c[3] * (b.zs || 1));   // an elite's chunks are as big as it was drawn
      l.drawImage(b.flip ? sp.f : sp.n, b.flip ? sp.w - c[0] - c[2] : c[0], c[1], c[2], c[3], sx - (cw >> 1), sy - (ch >> 1), cw, ch);
    }
    l.globalAlpha = 1;
  }

  // ground tile per map (MAPS[id].look): a base colour with layered blades/flakes and a few specks
  function groundTile(look) {
    const tile = document.createElement('canvas'); tile.width = tile.height = 96;
    const t = tile.getContext('2d'), rng = makeRng(7);
    t.fillStyle = look.ground; t.fillRect(0, 0, 96, 96);
    for (const [col, n] of look.blades) {
      t.fillStyle = col;
      for (let i = 0; i < n; i++) {
        const x = Math.floor(rng() * 96), y = Math.floor(rng() * 96), hgt = 1 + Math.floor(rng() * 3);
        if (look.grain === 'ripple') {   // sand: short flat strokes, the odd one bent, like ripples the wind combed
          t.fillRect(x, y, hgt + 1, 1);
          if (rng() < 0.3) t.fillRect(x + hgt + 1, y - 1, 2, 1);
          continue;
        }
        t.fillRect(x, y, 1, hgt);
        if (rng() < 0.3) t.fillRect(x + 1, y + 1, 1, hgt);
      }
    }
    t.fillStyle = look.specks;
    for (let i = 0; i < 8; i++) t.fillRect(Math.floor(rng() * 96), Math.floor(rng() * 96), 1, 1);
    return tile;
  }
  const GROUNDS = {};
  function ground(id) {
    if (!GROUNDS[id]) { const look = MAPS[id].look, tile = groundTile(look); GROUNDS[id] = { tile, pat: l.createPattern(tile, 'repeat'), look }; }
    return GROUNDS[id];
  }

  function hash(x, y) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  // Испытание «Тесный круг»: the dusk outside the ring (a violet murk with a hole where the ring is), its edge (a dark
  // band, a creeping dashed rim, mist curling off it outward), the next ring while it is shown or closing (a pale pulsing
  // dashed line), and for a hero outside: violet edges throbbing and chevrons at his feet pointing back in
  function closingRing(s, X, Y) {
    const cx = X(s.closeX), cy = Y(s.closeY), R = s.closeR * PPU, t = s.t, N = closeRing(s.t).next;
    l.fillStyle = 'rgba(26,8,44,0.42)';
    l.beginPath(); l.rect(0, 0, W, H); l.arc(cx, cy, R, 0, Math.PI * 2, true); l.fill();
    l.strokeStyle = 'rgba(40,10,60,0.45)'; l.lineWidth = 7;
    l.beginPath(); l.arc(cx, cy, R + 3, 0, Math.PI * 2); l.stroke();
    l.setLineDash([7, 5]); l.lineDashOffset = -t * 9; l.lineWidth = 2;
    l.strokeStyle = `rgba(200,140,255,${(0.65 + 0.2 * Math.sin(t * 3)).toFixed(3)})`;
    l.beginPath(); l.arc(cx, cy, R, 0, Math.PI * 2); l.stroke();
    l.setLineDash([]);
    const n = Math.min(240, Math.ceil(R * Math.PI * 2 / 16));
    for (let i = 0; i < n; i++) {   // mist curling off the rim, outward, only where it is on screen
      const a = i / n * Math.PI * 2 + t * 0.03, ca = Math.cos(a), sa = Math.sin(a);
      const ex = cx + ca * R, ey = cy + sa * R;
      if (ex < -20 || ey < -20 || ex > W + 20 || ey > H + 20) continue;
      const q = (t * 0.45 + hash(i, 77)) % 1, d = R + 2 + q * 16;
      l.fillStyle = `rgba(165,105,225,${(0.5 * (1 - q)).toFixed(3)})`;
      l.fillRect(Math.round(cx + ca * d + Math.sin(t * 2 + i) * 1.5), Math.round(cy + sa * d), i % 3 ? 2 : 3, i % 3 ? 1 : 2);
    }
    if (N && N.r * PPU < R - 1) {   // where the dusk will stand: shown first, then the rim closes onto it
      const pa = 0.55 + 0.3 * Math.sin(t * (N.warn ? 7 : 4));
      l.setLineDash([4, 5]); l.lineDashOffset = t * 6;
      for (const [c, lw, k] of [['40,10,60', 3, 0.6], ['255,236,255', 1, 1]]) {   // a dark under-stroke, else lost on pale ground
        l.strokeStyle = `rgba(${c},${(pa * k).toFixed(3)})`; l.lineWidth = lw;
        l.beginPath(); l.arc(cx, cy, N.r * PPU, 0, Math.PI * 2); l.stroke();
      }
      l.setLineDash([]); l.lineWidth = 1;
    }
    if (s.closeOut) {   // outside: the screen's edges throb violet, chevrons at his feet point back into the ring
      const q = 0.5 + 0.5 * Math.sin(t * 9);
      l.fillStyle = `rgba(170,70,230,${(0.18 + 0.22 * q).toFixed(3)})`;
      l.fillRect(0, 0, W, 4); l.fillRect(0, H - 4, W, 4); l.fillRect(0, 0, 4, H); l.fillRect(W - 4, 0, 4, H);
      const hx = X(s.hero.x), hy = Y(s.hero.y), dx = cx - hx, dy = cy - hy, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
      l.lineWidth = 2;
      for (let j = 0; j < 3; j++) {
        const o = 14 + j * 6 + ((t * 18) % 6), px = hx + ux * o, py = hy + 4 + uy * o, al = 0.9 - j * 0.25;
        for (const [c, lw] of [['30,8,50', 4], ['225,180,255', 2]]) {
          l.strokeStyle = `rgba(${c},${al.toFixed(2)})`; l.lineWidth = lw;
          l.beginPath(); l.moveTo(px - ux * 3 - uy * 4, py - uy * 3 + ux * 4); l.lineTo(px, py); l.lineTo(px - ux * 3 + uy * 4, py - uy * 3 - ux * 4); l.stroke();
        }
      }
      l.lineWidth = 1;
    }
  }
  // Ледяная ворожея's hex: a six-spoked snowflake of radius r turned by a, side ticks once it is big enough
  function snowflake(cx, cy, r, a, alpha = 1) {
    for (const [c, lw] of [['30,60,110', 3], ['232,251,255', 1]]) { snowSpokes(cx, cy, r, a, `rgba(${c},${(alpha * (lw > 1 ? 0.55 : 1)).toFixed(3)})`, lw); }
  }
  function snowSpokes(cx, cy, r, a, col, lw) {
    l.strokeStyle = col; l.lineWidth = lw;
    l.beginPath();
    for (let i = 0; i < 6; i++) {
      const c = Math.cos(a + i * Math.PI / 3), sn = Math.sin(a + i * Math.PI / 3);
      l.moveTo(cx + 0.5, cy + 0.5); l.lineTo(cx + 0.5 + c * r, cy + 0.5 + sn * r);
      if (r >= 3.5) {
        const mx = cx + 0.5 + c * r * 0.6, my = cy + 0.5 + sn * r * 0.6, t = r * 0.3;
        l.moveTo(mx, my); l.lineTo(mx + Math.cos(a + i * Math.PI / 3 + 0.8) * t, my + Math.sin(a + i * Math.PI / 3 + 0.8) * t);
        l.moveTo(mx, my); l.lineTo(mx + Math.cos(a + i * Math.PI / 3 - 0.8) * t, my + Math.sin(a + i * Math.PI / 3 - 0.8) * t);
      }
    }
    l.stroke();
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    const box = canvas.parentElement || document.body;
    const dw = Math.round(box.clientWidth * dpr), dh = Math.round(box.clientHeight * dpr);
    // a tall phone: its width is the short side (or the height, on a squat screen); a wide one: most of its height.
    // Масштаб поля in Настройки draws a step bigger or smaller than that
    const short = dw > dh ? dh * CONFIG.wideView : Math.min(dw, dh * 0.62);
    scale = Math.max(1, Math.round(short / CONFIG.targetViewWidth) + (opt.zoom || 0));
    W = Math.ceil(dw / scale); H = Math.ceil(dh / scale);
    canvas.width = W; canvas.height = H;
    canvas.style.width = (W * scale / dpr) + 'px'; canvas.style.height = (H * scale / dpr) + 'px';
    dark = document.createElement('canvas'); dark.width = W; dark.height = H; dctx = dark.getContext('2d');
    vignette = document.createElement('canvas'); vignette.width = W; vignette.height = H;
    const v = vignette.getContext('2d');
    const g = v.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    g.addColorStop(0, 'rgba(24,10,56,0)'); g.addColorStop(1, 'rgba(24,10,56,0.55)');
    v.fillStyle = g; v.fillRect(0, 0, W, H);
    alarmVig = document.createElement('canvas'); alarmVig.width = W; alarmVig.height = H;   // Набат: red closing in from the edges
    const av = alarmVig.getContext('2d'), ag = av.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    ag.addColorStop(0, 'rgba(200,30,20,0)'); ag.addColorStop(0.6, 'rgba(200,30,20,0.2)'); ag.addColorStop(1, 'rgba(230,40,20,0.62)');
    av.fillStyle = ag; av.fillRect(0, 0, W, H);
    bloodVig = document.createElement('canvas'); bloodVig.width = W; bloodVig.height = H;   // low health: dark blood seeping in from the edges
    const bv = bloodVig.getContext('2d'), bg = bv.createRadialGradient(0, 0, 0.6, 0, 0, 1.45);   // an ellipse the shape of the screen: every edge reddens alike
    bg.addColorStop(0, 'rgba(110,0,24,0)'); bg.addColorStop(0.45, 'rgba(120,0,26,0.4)'); bg.addColorStop(1, 'rgba(150,4,30,0.85)');
    bv.setTransform(W / 2, 0, 0, H / 2, W / 2, H / 2); bv.fillStyle = bg; bv.fillRect(-1, -1, 2, 2);
    whiteout = document.createElement('canvas'); whiteout.width = W; whiteout.height = H;   // Метель: snow haze closing in from the edges
    const wv = whiteout.getContext('2d'), wg = wv.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    wg.addColorStop(0, 'rgba(226,236,252,0)'); wg.addColorStop(0.55, 'rgba(226,236,252,0.35)'); wg.addColorStop(1, 'rgba(236,244,255,0.8)');
    wv.fillStyle = wg; wv.fillRect(0, 0, W, H);
  }

  const PROP_GLOW = { lantern: '255,180,90', icelamp: '140,210,255', brazier: '255,130,50', bogLamp: '170,240,110', censer: '255,170,70' };   // warm or cold flame of each lantern
  const CRIMSON = [64, 4, 26];   // night colour of Вечная ночь

  // frozen enemies (Ледяная печать) are drawn through an icy tint, made once per frame image
  const iceCache = new WeakMap();
  function icy(img) {
    let c = iceCache.get(img);
    if (!c) {
      c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(150,215,255,0.6)'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 0, c.width, Math.ceil(c.height * 0.3));
      iceCache.set(img, c);
    }
    return c;
  }

  // Восковая кукла: a foe of the pricked kind goes waxen a moment (cached per image)
  const waxCache = new WeakMap();
  function waxy(img) {
    let c = waxCache.get(img);
    if (!c) {
      c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(255,212,130,0.6)'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgba(255,248,222,0.45)'; g.fillRect(0, 0, c.width, Math.ceil(c.height * 0.35));
      waxCache.set(img, c);
    }
    return c;
  }

  // Морок: the hero's double, his sprite washed lilac (cached per image)
  const hazeCache = new WeakMap();
  function hazy(img) {
    let c = hazeCache.get(img);
    if (!c) {
      c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(196,140,255,0.55)'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgba(255,230,255,0.35)'; g.fillRect(0, 0, c.width, Math.ceil(c.height * 0.25));
      hazeCache.set(img, c);
    }
    return c;
  }
  // drawn two rows at a time, each pair swaying a pixel as air over a fire; `spread` tears the rows apart sideways (it bursts)
  function hazeDraw(img, x, y, t, amp, spread, alpha) {
    const x0 = Math.round(x - img.width / 2), y0 = Math.round(y - img.height / 2);
    l.globalAlpha = alpha;
    for (let r = 0; r < img.height; r += 2) {
      const tear = spread ? ((r >> 1) % 2 ? 1 : -1) * spread * (0.5 + 0.5 * hash(r, 3)) : 0;
      l.drawImage(img, 0, r, img.width, 2, x0 + Math.round(Math.sin(t * 7 + r * 0.6) * amp + tear), y0 + r, img.width, 2);
    }
    l.globalAlpha = 1;
  }
  // Тень-спутница: the hero's own sprite gone dark violet-black, a shade of him
  const umbraCache = new Map();
  function umbral(img) {
    let c = umbraCache.get(img);
    if (!c) {
      c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = '#160a28'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgba(120,80,200,0.35)'; g.fillRect(0, 0, c.width, Math.ceil(c.height * 0.3));   // a dull violet sheen up top
      umbraCache.set(img, c);
      const r = document.createElement('canvas'); r.width = img.width; r.height = img.height;   // and its rim: the same shape all violet
      const q = r.getContext('2d'); q.drawImage(img, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#9a6cf0'; q.fillRect(0, 0, r.width, r.height);
      umbraCache.set(c, r);
    }
    return c;
  }
  // Долгая тень: the hero's own sprite as a flat shadow on the rye, cool violet-black
  const shadeSilCache = new Map();
  function shadeSil(img) {
    let c = shadeSilCache.get(img);
    if (!c) {
      c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = '#1a0e26'; g.fillRect(0, 0, c.width, c.height);
      shadeSilCache.set(img, c);
    }
    return c;
  }
  // the hero's long shadow stretched away over the rye from his feet: the band it holds walkers in, faint, and his own
  // figure drawn long and flat along it; a dark pool with violet tendrils at the feet of each walker it holds
  function longShade(s, X, Y) {
    const S = shadeLine(s), h = s.hero;
    if (!S || S.L < 1 || h.fly || (s.shaft && s.shaft.ride)) return;
    const fx = X(h.x), fy = Y(h.y) + 12, len = S.L * PPU, ux = S.ux, uy = S.uy, px = -uy, py = ux;
    const w0 = S.w0 * PPU / 2, w1 = S.w1 * PPU / 2;
    l.fillStyle = `rgba(26,14,38,${(0.2 * S.k).toFixed(3)})`;
    l.beginPath();
    l.moveTo(fx + px * w0, fy + py * w0); l.lineTo(fx + ux * len + px * w1, fy + uy * len + py * w1);
    l.lineTo(fx + ux * len - px * w1, fy + uy * len - py * w1); l.lineTo(fx - px * w0, fy - py * w0);
    l.closePath(); l.fill();
    const list = SP[heroSprite(s)], fr = h.moving ? Math.floor(s.t * 9) % 4 : 4 + Math.floor(s.t * 1.6) % 2, sp = list[fr % list.length];
    l.save(); l.translate(fx, fy); l.rotate(Math.atan2(uy, ux) + Math.PI / 2); l.scale(1.3, len / sp.h);
    l.globalAlpha = 0.55 * S.k; l.drawImage(shadeSil(h.facing < 0 ? sp.f : sp.n), -Math.floor(sp.w / 2), -sp.h);
    l.restore(); l.globalAlpha = 1;
    for (const e of s.enemies) {
      if (e.dead || !(e.lshadeT > 0)) continue;
      const ex = X(e.x), ey = Y(e.y + e.r * 0.6) + 2, k = Math.min(1, e.lshadeT / CONFIG.longshade.hold);
      if (ex < -20 || ey < -20 || ex > W + 20 || ey > H + 20) continue;
      const rx = Math.round(e.r * PPU * 0.8) + 3;
      pxEllipse(l, ex, ey, rx, 3, `rgba(20,10,32,${(0.6 * k).toFixed(3)})`);
      l.strokeStyle = `rgba(160,110,240,${(0.75 * k).toFixed(3)})`; l.lineWidth = 1;   // a violet rim round the pool, out past its feet
      l.beginPath(); l.ellipse(ex, ey, rx + 1, 3.5, 0, 0, Math.PI * 2); l.stroke();
      l.fillStyle = `rgba(150,100,230,${(0.8 * k).toFixed(3)})`;
      for (let i = 0; i < 4; i++) {   // tendrils of the shadow curling up at the rim
        const q = (s.t * 1.6 + i / 4 + e.phase) % 1, x = Math.round(ex + (i < 2 ? -1 : 1) * (rx - (i % 2) * 2)), hgt = 2 + Math.round(3 * Math.sin(q * Math.PI));
        l.fillRect(x, ey - hgt, 1, hgt);
      }
    }
  }
  // the low sun's warm light coming in from the west while the shadows are long
  let shadeGrad = null;
  function longshadeLight(s) {
    const S = shadeLine(s);
    if (!S || S.k <= 0) return;
    if (!shadeGrad || shadeGrad.w !== W) {
      shadeGrad = l.createLinearGradient(0, 0, W, 0); shadeGrad.w = W;
      shadeGrad.addColorStop(0, 'rgba(255,120,40,0.3)'); shadeGrad.addColorStop(0.6, 'rgba(255,150,70,0.08)'); shadeGrad.addColorStop(1, 'rgba(255,170,90,0)');
    }
    l.globalAlpha = S.k; l.fillStyle = shadeGrad; l.fillRect(0, 0, W, H); l.globalAlpha = 1;
  }
  // the shade walks the hero's way a second behind him: a dark pool at its feet, the figure itself half see-through, two
  // pale eyes, and wisps of dusk coming off it
  function umbraShade(s, X, Y) {
    const sh = umbraAt(s);
    if (!sh) return;
    const sx = X(sh.x), sy = Y(sh.y), list = SP[heroSprite(s)];
    if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) return;
    const fr = sh.moving ? Math.floor((s.t - CONFIG.omen.umbra.lag) * 9) % 4 : 4 + Math.floor(s.t * 1.6) % 2, sp = list[fr % list.length];
    pxEllipse(l, sx, sy + Math.round(sp.h / 2) - 1, 7, 2, 'rgba(14,6,26,0.4)');
    l.globalCompositeOperation = 'lighter';
    glow(sx, sy + 4, 13, 'rgba(110,60,190,A)', 0.22 + 0.05 * Math.sin(s.t * 4));
    l.globalCompositeOperation = 'source-over';
    const img = umbral(sh.flip ? sp.f : sp.n), x0 = Math.round(sx - sp.w / 2), y0 = Math.round(sy - sp.h / 2);
    l.globalAlpha = 0.4 + 0.1 * Math.sin(s.t * 5);   // a violet rim one pixel round it, so it shows on any ground
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) l.drawImage(umbraCache.get(img), x0 + dx, y0 + dy);
    l.globalAlpha = 0.78;
    l.drawImage(img, x0, y0);
    l.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {   // wisps rising off it
      const q = (s.t * 0.8 + i / 4) % 1, x = Math.round(sx - 5 + i * 3.3 + Math.sin(s.t * 3 + i * 2) * 1.5), y = Math.round(sy - sp.h / 2 + 6 - q * 12);
      l.fillStyle = `rgba(150,105,235,${(0.55 * (1 - q)).toFixed(3)})`; l.fillRect(x, y, 1, 2);
    }
  }
  const mirageImg = (s, flip, fr) => { const list = SP[heroSprite(s)], sp = list[fr % list.length]; return hazy(flip ? sp.f : sp.n); };
  // the ground round the double: a lilac glow at its feet and waves of haze closing in on it from as far as it beckons
  // Летучая ступа: how many pixels up he is now: up with a bounce, bobbing on the air, down like a stone
  function heroUp(s) {
    if (!inMortar(s)) return 0;
    const M = CONFIG.props.mortar, f = s.hero.fly, a = Math.min(1, (s.t - f.t0) / M.up), b = Math.max(0, Math.min(1, (f.end - s.t) / M.down));
    const rise = a < 1 ? 1 - (1 - a) * (1 - a) + 0.18 * Math.sin(a * Math.PI) : 1, k = rise * (1 - (1 - b) * (1 - b));
    return Math.round((M.lift * PPU + Math.sin(s.t * 3.1) * 2) * k);
  }
  // …on the ground beneath: his small shadow, and for the last `warn` s the green ring where it will come down, a second ring
  // closing in on it as the time runs out (`over`: once more, thin, over the crowd's heads)
  function mortarRing(s, X, Y, over) {
    const M = CONFIG.props.mortar, h = s.hero, left = h.fly.end - s.t, cx = X(h.x), cy = Y(h.y) + 12;
    if (!over) shadow(cx, cy, Math.round(12 - 4 * Math.min(1, heroUp(s) / (M.lift * PPU))));
    if (left > M.warn) return;
    const k = 1 - Math.max(0, left) / M.warn, R = M.r * PPU, S = M.squash, fade = Math.min(1, (M.warn - left) / 0.25), beat = 0.5 + 0.5 * Math.sin(s.t * (8 + 10 * k));
    if (!over) {
      pxEllipse(l, cx, cy, R, R * S, `rgba(90,230,110,${(fade * (0.08 + 0.12 * k)).toFixed(3)})`);
      l.lineWidth = 3; l.strokeStyle = `rgba(10,40,20,${(0.5 * fade).toFixed(3)})`;
      l.beginPath(); l.ellipse(cx, cy, R, R * S, 0, 0, Math.PI * 2); l.stroke();
    }
    l.lineWidth = 1; l.strokeStyle = `rgba(170,255,150,${(fade * (over ? 0.35 : 0.65 + 0.35 * beat)).toFixed(3)})`;
    l.beginPath(); l.ellipse(cx, cy, R, R * S, 0, 0, Math.PI * 2); l.stroke();
    if (k < 1) {
      const q = R * (1 - k);
      l.strokeStyle = `rgba(236,255,208,${(fade * (over ? 0.5 : 0.8)).toFixed(3)})`;
      l.beginPath(); l.ellipse(cx, cy, q, q * S, 0, 0, Math.PI * 2); l.stroke();
    }
    l.fillStyle = `rgba(236,255,208,${(fade * (over ? 0.5 : 0.9)).toFixed(3)})`;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + s.t * 0.8; l.fillRect(Math.round(cx + Math.cos(a) * R) - 1, Math.round(cy + Math.sin(a) * R * S) - 1, 2, 2); }
  }
  // the tub under him: green witch-fire streams from its foot, the besom sweeps behind (front = the near wall, over his legs)
  function mortarTub(s, sx, sy, front) {
    const h = s.hero, fl = h.facing < 0, bx = sx, by = sy + 12;
    if (front) { spr('mortarTub', 1, bx, by, fl); return; }
    const down = h.fly.end - s.t < CONFIG.props.mortar.down;
    l.globalCompositeOperation = 'lighter'; glow(bx, by + 12, 18, 'rgba(110,255,130,A)', 0.4 + 0.1 * Math.sin(s.t * 17)); l.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 14; i++) {
      const q = (s.t * 2.4 + i / 14 * 3.7) % 1, side = Math.sin(i * 2.4) * (6 - 3 * q), dir = down ? -1 : 1;
      const x = bx + side - (h.moving ? h.dirX * q * 13 : 0), y = by + 11 + dir * q * 15 - (h.moving ? h.dirY * q * 6 : 0), r = q < 0.35 ? 3 : q < 0.7 ? 2 : 1;
      l.globalAlpha = 1 - q * q; l.fillStyle = q < 0.2 ? '#ecffd0' : q < 0.45 ? '#9ff58c' : q < 0.75 ? '#4fc96a' : '#1f7a44';
      l.fillRect(Math.round(x - r / 2), Math.round(y - r / 2), r, r);
    }
    l.globalAlpha = 1;
    const sw = Math.sin(s.t * 7), bf = sw < -0.4 ? 0 : sw < 0.4 ? 1 : 2, side = fl ? 1 : -1;
    spr('mortarBroom', bf, bx + side * 11, by - 2, fl);
    spr('mortarTub', 0, bx, by, fl);
  }
  // Невод: how hot the strands glow, by what they have stored against the health of foes now
  const seineHeat = (s, S) => 1 - Math.exp(-S.pool / (55 * enemyHpMul(s)));
  const SEINE_COLD = [[92, 66, 40], [196, 164, 106], [240, 222, 170]], SEINE_HOT = [[150, 74, 20], [255, 190, 60], [255, 246, 200]];
  const seineCol = (i, k) => 'rgb(' + SEINE_COLD[i].map((v, j) => Math.round(v + (SEINE_HOT[i][j] - v) * k)).join(',') + ')';
  // the height of the heap in the bag, and how high one of those in it lies (they jerk about)
  const seineHeap = S => Math.min(13, S.n * 0.5) * (S.st === 'haul' ? 1 + 0.5 * Math.min(1, S.t / CONFIG.props.seine.haul) : 1);
  function seineLift(S, a, t) {
    const q = Math.min(1, Math.hypot(a.x - S.x, (a.y - S.y) / CONFIG.props.seine.squash) / Math.max(1, S.r));
    return Math.round(seineHeap(S) * (1 - q * q) + Math.max(0, Math.sin(t * 9 + a.phase * 6)) * 2);
  }
  // the net's edge: a dark line with a pale one on it, a red cork every so often; a0–a1: which part of the ring
  function seineRim(cx, cy, R, Q, a0, a1, k, t) {
    const n = Math.max(6, Math.ceil(R * (a1 - a0) / 1.4)), dark = seineCol(0, k), pale = seineCol(2, k), corks = Math.max(6, Math.round(R * 0.42));
    for (let pass = 0; pass < 2; pass++) {
      l.fillStyle = pass ? pale : dark;
      for (let i = 0; i <= n; i++) {
        const a = a0 + (a1 - a0) * i / n, w = 1 + 0.03 * Math.sin(a * 7 + t * 3);
        l.fillRect(Math.round(cx + Math.cos(a) * R * w) - 1, Math.round(cy + Math.sin(a) * R * w * Q) + (pass ? 0 : 1), 2, 1);
      }
    }
    for (let i = 0; i < corks; i++) {
      const a = (i + 0.5) / corks * Math.PI * 2;
      if (a < a0 || a > a1) continue;
      const w = 1 + 0.03 * Math.sin(a * 7 + t * 3), x = Math.round(cx + Math.cos(a) * R * w), y = Math.round(cy + Math.sin(a) * R * w * Q + Math.sin(t * 5 + i * 1.7) * 0.7);
      l.fillStyle = '#4a1512'; l.fillRect(x - 2, y - 2, 4, 4);
      l.fillStyle = '#d8503c'; l.fillRect(x - 1, y - 2, 3, 3);
      l.fillStyle = '#ffc2a8'; l.fillRect(x - 1, y - 2, 1, 1);
    }
  }
  // the mesh: two sets of strands crossing, bulging over the heap (H px high in the middle)
  function seineMesh(cx, cy, R, Q, H, k, t, hum) {
    const m = Math.max(2, Math.round(R / 9)), c = Math.SQRT1_2, dark = seineCol(0, k), mid = seineCol(1, k), pale = seineCol(2, k);
    for (let pass = 0; pass < 2; pass++) for (let f = -1; f <= 1; f += 2) for (let i = -m + 1; i < m; i++) {
      const o = i / m, half = Math.sqrt(1 - o * o), n = Math.max(2, Math.round(half * R * 0.72));
      for (let j = 0; j <= n; j++) {
        const e = half * (2 * j / n - 1), u = c * (o + e), v = c * f * (e - o), z = H * (1 - u * u - v * v) + hum * Math.sin(e * 9 + t * 60 + i);
        l.fillStyle = pass ? (u + v * 1.3 < -0.15 ? pale : mid) : dark;
        l.fillRect(Math.round(cx + u * R), Math.round(cy + v * R * Q - z) + (pass ? 0 : 1), 2, 1);
      }
    }
  }
  function seineGround(s, X, Y) {
    const S = s.seine, Q = CONFIG.props.seine.squash, cx = X(S.x), cy = Y(S.y) + 6, R = S.r * PPU, k = seineHeat(s, S);
    if (S.st === 'cast') { pxEllipse(l, cx, cy, R * 0.8, R * Q * 0.8, 'rgba(14,8,20,0.28)'); return; }
    pxEllipse(l, cx, cy + 2, R + 1, R * Q + 1, 'rgba(14,8,20,0.34)');
    if (k > 0.02) { l.globalCompositeOperation = 'lighter'; glow(cx, cy, R * 1.25, 'rgba(255,180,60,A)', 0.4 * k); l.globalCompositeOperation = 'source-over'; }
    const v = Math.hypot(S.vx, S.vy);
    if (S.st === 'drag' && v > 12) for (let i = 0; i < 7; i++) {   // dust and torn grass behind it
      const q = (s.t * 1.9 + i / 7) % 1, a = Math.atan2(-S.vy, -S.vx) + (hash(i, 31) - 0.5) * 2.2;
      l.globalAlpha = 0.5 * (1 - q); pxEllipse(l, cx + Math.cos(a) * (R + q * 12), cy + Math.sin(a) * (R + q * 12) * Q - q * 4, 2 + q * 3, 1.5 + q * 2, i % 2 ? '#b8ab8a' : '#8a7c5c');
    }
    l.globalAlpha = 1;
    seineRim(cx, cy, R, Q, Math.PI, Math.PI * 2, k, s.t);
  }
  // Потешные огни. A rocket's colours: main, pale, deep; its burst's shape goes by its number too
  const SAL_COL = [['255,96,76', '255,214,170', '196,44,52'], ['96,168,255', '226,244,255', '52,95,210'], ['255,200,60', '255,246,196', '204,138,28'], ['120,236,130', '240,255,214', '38,154,88'], ['196,132,255', '248,232,255', '134,64,204'], ['255,130,184', '255,232,242', '208,58,132'], ['255,150,44', '255,242,190', '226,90,22']];
  const SAL_N = [30, 28, 24, 35, 36, 34, 40];
  const salVec = [0, 0];
  // where spark i of burst k flies: inside the unit circle
  function salDir(k, i) {
    const n = SAL_N[k];
    let x, y;
    if (k === 1) { const a = i / 20 * Math.PI * 2, r = i < 20 ? 1 : 0.38; x = Math.cos(i < 20 ? a : i * 0.7854) * r; y = Math.sin(i < 20 ? a : i * 0.7854) * r; }   // a ring and a heart in it
    else if (k === 2) { const a = i / n * Math.PI * 2 + hash(i, 3) * 0.3, r = 0.55 + 0.45 * hash(i, 9); x = Math.cos(a) * r; y = Math.sin(a) * r; }   // a willow
    else if (k === 3) {   // a five-pointed star
      const q = i / n * 10, j = Math.floor(q), f = q - j, a0 = j * Math.PI / 5 - Math.PI / 2, a1 = a0 + Math.PI / 5, r0 = j % 2 ? 0.42 : 1, r1 = j % 2 ? 1 : 0.42;
      x = Math.cos(a0) * r0 * (1 - f) + Math.cos(a1) * r1 * f; y = Math.sin(a0) * r0 * (1 - f) + Math.sin(a1) * r1 * f;
    } else if (k === 4) { const out = i < 22, a = i / (out ? 22 : 14) * Math.PI * 2, r = out ? 1 : 0.5; x = Math.cos(a) * r; y = Math.sin(a) * r; }   // two rings
    else if (k === 5) { const a = i / n * Math.PI * 2, sn = Math.sin(a); x = sn * sn * sn; y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17; }   // a heart
    else if (k === 6) { const a = i / 10 * Math.PI * 2, r = 0.34 + 0.22 * Math.floor(i / 10); x = Math.cos(a) * r; y = Math.sin(a) * r; }   // a crown of ten rays
    else { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n); x = Math.cos(a) * r; y = Math.sin(a) * r; }   // a full ball
    salVec[0] = x; salVec[1] = y;
  }
  // on the ground: the cord from rocket to rocket (the last one's runs to his hands), what has burnt of it, the scorched holes, the
  // rings where sparks will come down
  function saluteGround(s, X, Y) {
    const C = CONFIG.props.salute, h = s.hero;
    const cord = (x0, y0, x1, y1, d0, at, odd) => {
      const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), n = Math.max(1, Math.floor(L / 2));
      for (let j = 0; j < n; j++) {
        const q = j / n, w = Math.sin(q * Math.PI) * (odd ? 3 : -3), x = Math.round(x0 + dx * q - dy / (L || 1) * w), y = Math.round(y0 + dy * q + dx / (L || 1) * w);
        if (d0 + L / PPU * q < at) { if (j % 2 === 0) { l.fillStyle = 'rgba(26,20,20,0.5)'; l.fillRect(x, y, 2, 1); } continue; }
        l.fillStyle = 'rgba(10,6,16,0.4)'; l.fillRect(x, y + 1, 2, 1);
        l.fillStyle = j % 3 === 0 ? '#8a6236' : '#e2c48a'; l.fillRect(x, y, 2, 1);
      }
    };
    for (const row of s.salRows) {
      const P = row.pts, at = row.lit ? row.at : -1;
      for (let i = 1; i < P.length; i++) cord(X(P[i - 1].x) + 2, Y(P[i - 1].y), X(P[i].x) - 2, Y(P[i].y), P[i - 1].d, at, i % 2);
      if (!row.lit && s.salute && !h.fly) { const p = P[P.length - 1]; cord(X(p.x) + 2, Y(p.y), X(h.x), Y(h.y) + 4, 0, -1, P.length % 2); }
      for (const p of P) {
        if (p.t < 0) continue;
        const x = Math.round(X(p.x)), y = Math.round(Y(p.y));
        l.fillStyle = 'rgba(20,14,16,0.55)'; l.fillRect(x - 3, y - 1, 6, 3); l.fillRect(x - 2, y - 2, 4, 5);
        const c = SAL_COL[p.k % 7], w = Math.min(1, p.t / C.rise), R = C.r * PPU, cx = X(p.bx), cy = Y(p.by), e = p.t < C.rise + C.fall ? 1 : Math.max(0, 1 - (p.t - C.rise - C.fall) / 0.4);
        if (cx < -R || cy < -R || cx > W + R || cy > H + R || e <= 0) continue;
        l.fillStyle = `rgba(${c[0]},${(0.5 * w * e).toFixed(3)})`;
        for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2 + s.t * 0.8; l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * C.squash), i % 2 ? 1 : 2, 1); }
        if (p.t >= C.rise) {   // its light on the ground
          const u = (p.t - C.rise) / C.fall;
          l.globalCompositeOperation = 'lighter'; glow(cx, cy, R * 1.25, `rgba(${c[0]},A)`, 0.34 * Math.max(0, 1 - u * 0.75) * e); l.globalCompositeOperation = 'source-over';
        }
      }
    }
  }
  // one that stands yet: it drops into the ground as he sets it
  function drawRocket(s, p, X, Y) {
    const x = X(p.x), y = Y(p.y), q = Math.min(1, (s.t - p.at) / 0.16), img = SP.rocket[p.k % 7];
    if (x < -20 || y < -10 || x > W + 20 || y > H + 40) return;
    shadow(x, y + 1, 7);
    l.drawImage(img.n, Math.round(x - img.w / 2), Math.round(y - img.h + 2 - (1 - q) * 9));
  }
  // the rockets he still holds stick out over his back
  function saluteBack(s, sx, sy) {
    const S = s.salute, h = s.hero, n = Math.min(3, S.left), k0 = CONFIG.props.salute.n - S.left % CONFIG.props.salute.n;
    for (let i = 0; i < n; i++) {
      const c = SAL_COL[(k0 + i) % 7], x = Math.round(sx - (h.facing || 1) * (5 + i * 3)), y = Math.round(sy - 14 + i * 2 + (i % 2));
      l.fillStyle = '#1a0e18'; l.fillRect(x - 2, y - 3, 5, 12);
      l.fillStyle = `rgb(${c[0]})`; l.fillRect(x - 1, y - 1, 3, 9); l.fillRect(x, y - 2, 1, 1);
      l.fillStyle = `rgb(${c[1]})`; l.fillRect(x - 1, y + 1, 3, 1); l.fillRect(x - 1, y - 1, 1, 2);
    }
  }
  // over the night and the crowd: the fire on the cord, rockets on their way up, the bursts, those who stare, the Firebird
  // Гусли-самогуды: where the psaltery floats, behind his shoulder
  const gusliAt = (s, X, Y) => { const h = s.hero; return [Math.round(X(h.x) - (h.facing < 0 ? -1 : 1) * 21), Math.round(Y(h.y) - 17 + Math.sin(s.t * 2.2) * 2)]; };
  function gusliGround(s, X, Y) {   // each beat goes out over the ground as a ring of dashes
    const h = s.hero;
    for (const w of s.weapons) {
      const T = w.tune;
      if (!T || T.k < 1 && T.t > 0.3) continue;
      const g = WEAPONS[w.id].evolved, B = WEAPONS[w.id].base, q = Math.min(1, Math.max(0, 1 - T.t / B.beat)), r = 12 + (B.range * s.stats.area * PPU - 12) * (1 - (1 - q) * (1 - q)), a = (1 - q) * 0.75, n = 44;
      if (a <= 0.02) continue;
      for (let i = 0; i < n; i++) {
        if (i % 4 === 3) continue;
        const an = i / n * Math.PI * 2 + T.k * 0.4 + T.dir * q * 0.5;
        l.fillStyle = i % 4 === 1 ? `rgba(255,248,214,${a.toFixed(3)})` : g ? `rgba(255,150,120,${a.toFixed(3)})` : `rgba(255,206,96,${a.toFixed(3)})`;
        l.fillRect(Math.round(X(h.x) + Math.cos(an) * r) - 1, Math.round(Y(h.y) + 6 + Math.sin(an) * r), i % 4 === 1 ? 2 : 3, 1);
      }
    }
  }
  // Гусляр's soloist: the circle its boots reach, a warm patch of ground with a ring of dashes going round
  const soloOn = e => e.jigT > 0 && e.solo === e.jigN && !e.dead && !e.under;
  const soloBeat = e => Math.min(1.15, e.jigA / (e.jigD / 0.7));   // how far through its beat it is (JIG.air in core.js)
  function soloGround(s, X, Y) {
    for (const e of s.enemies) if (soloOn(e)) {
      const S = SP[ENEMIES[e.type].sprite], x = X(e.x), y = Math.round(Y(e.y) + (S ? S[0].h / 2 : 9) - 3), r = CONFIG.hero.solo.r * s.stats.area * PPU, k = Math.min(1, soloBeat(e)), a = 0.5 + 0.3 * (1 - k);
      if (x < -r || y < -r || x > W + r || y > H + r) continue;
      pxEllipse(l, x, y, r, r, 'rgba(255,190,90,0.10)'); pxEllipse(l, x, y, r * 0.62, r * 0.62, 'rgba(255,214,130,0.10)');
      for (let i = 0; i < 30; i++) {
        if (i % 3 === 2) continue;
        const an = i / 30 * Math.PI * 2 + s.t * 1.4;
        l.fillStyle = i % 3 ? `rgba(232,56,76,${a.toFixed(3)})` : `rgba(255,232,160,${a.toFixed(3)})`; l.fillRect(Math.round(x + Math.cos(an) * r) - 1, Math.round(y + Math.sin(an) * r), 3, 1);
      }
    }
  }
  // …it squats and throws out one leg and then the other, two to a beat: wide blue trousers over its feet, red boots with their
  // toes up, a cap with a flower over one ear (an elite keeps its crown)
  const soloHeads = {};
  function soloHead(name) {   // where its head is: how far down the picture and how far from the middle
    if (soloHeads[name]) return soloHeads[name];
    const p = SPRITES[name].make(0);
    let y = 0, x0 = 0, n = 0;
    for (; y < p.h - 3; y++) { let c = 0; for (let x = 0; x < p.w; x++) if (p.px[y * p.w + x]) c++; if (c >= 3) break; }
    for (let j = y; j < y + 3; j++) for (let x = 0; x < p.w; x++) if (p.px[j * p.w + x]) { x0 += x; n++; }
    return soloHeads[name] = [Math.round(x0 / Math.max(1, n) - p.w / 2 + 0.5), y];
  }
  const SOLO_CAP = [[0, 0, 7, 1, '#3c62b8'], [-1, 1, 9, 2, '#26438c'], [0, 3, 8, 1, '#141c44']];
  function soloSign(s, e, X, Y) {
    const S = SP[ENEMIES[e.type].sprite], z = e.elite ? (S && S[0].w > 24 ? 1.5 : 2) * (e.grow || 1) : 1, hw = (S ? S[0].w / 2 : 8) * z, hh = (S ? S[0].h / 2 : 9) * z, up = (z - 1) * 6;
    const ph = soloBeat(e) * 2, n = Math.floor(ph) % 2, ext = Math.sin(Math.PI * (ph % 1)), sd = (e.jigK % 2 ? 1 : -1) * (n ? -1 : 1), x = Math.round(X(e.x)), by = Math.round(Y(e.y) + hh - up), top = Math.round(Y(e.y) - hh - up) + soloBob(e);
    if (x < -30 || by < -20 || x > W + 30 || by > H + 50) return;
    const rx = Math.round(Math.min(9, hw * 0.45) + 1), leg = (x0, y0, x1, y1, q) => {   // from the hip to the heel; `q`: the toe up
      const m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))), o = x1 >= x0 ? 1 : -1, bx = Math.round(x1), yy = Math.round(y1);
      for (const [d, c] of [[1, '#120c1e'], [0, '#4a5cac']]) for (let i = 0; i <= m; i++) { l.fillStyle = c; l.fillRect(Math.round(x0 + (x1 - x0) * i / m) - d, Math.round(y0 + (y1 - y0) * i / m) - d, 3 + d * 2, 3 + d * 2); }
      l.fillStyle = '#120c1e'; l.fillRect(bx - (o > 0 ? 2 : 5), yy - (q ? 4 : 2), 9, q ? 9 : 7);
      l.fillStyle = '#c42236'; l.fillRect(bx - 1, yy - 1, 4, 4); l.fillRect(o > 0 ? bx - 1 : bx - 4, yy + 1, 7, 3); if (q) l.fillRect(o > 0 ? bx + 4 : bx - 4, yy - 3, 2, 5);
      l.fillStyle = '#ff7a6e'; l.fillRect(o > 0 ? bx : bx + 1, yy, 1, 3); l.fillStyle = '#ffd54a'; l.fillRect(bx - 1, yy - 1, 4, 1);
    };
    leg(x + sd * (rx - 4), by - 3, x + sd * (rx + 1 + ext * 11), by - 1 - ext * 7, ext > 0.4);
    for (const [d, c] of [[1, '#120c1e'], [0, '']]) for (let i = -4 - d; i <= 3 + d; i++) {
      const w = Math.round((rx + d) * Math.sqrt(1 - (i / (4.8 + d)) * (i / (4.8 + d))));
      l.fillStyle = c || (i < -2 ? '#7488d6' : i < 1 ? '#4a5cac' : '#2c3876'); l.fillRect(x - w, by - 1 + i, w * 2, 1);
    }
    leg(x - sd * 2, by, x - sd * (rx - 2), by + 2, false);
    l.fillStyle = '#e8384c'; l.fillRect(x - rx + 2, by - 5, rx * 2 - 4, 1); l.fillStyle = '#ffd54a'; l.fillRect(x - 1, by - 5, 2, 1);   // a sash
    if (e.elite) return;
    const [ox0, oy0] = soloHead(ENEMIES[e.type].sprite), cx = x - 3 + (e.jigK % 2 ? ox0 : -ox0), cy = top + oy0 - 2, fx = cx + (sd > 0 ? -2 : 7);
    l.fillStyle = '#0c0a1c'; l.fillRect(cx - 2, cy - 1, 11, 6);
    for (const [ox, oy, w, hg, c] of SOLO_CAP) { l.fillStyle = c; l.fillRect(cx + ox, cy + oy, w, hg); }
    l.fillStyle = '#0c0a1c'; l.fillRect(fx - 1, cy - 2, 5, 5); l.fillStyle = '#ff5a6a'; l.fillRect(fx, cy - 1, 3, 3); l.fillStyle = '#ffe48a'; l.fillRect(fx + 1, cy, 1, 1);
  }
  const soloBob = e => 5 - Math.round(Math.abs(Math.sin(Math.PI * soloBeat(e) * 2)) * 5);
  function soloKickFx(f, X, Y) {   // dust and sparks fly out where it kicked
    const k = f.t / f.life, q = 1 - (1 - k) * (1 - k), x = X(f.x), y = Y(f.y), R = f.r * PPU, n = f.last ? 22 : 14;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + f.sd * (0.3 + q * 0.9), r = R * (0.3 + 0.7 * q), px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r), z = i % 3 === 0 ? 3 : 2;
      l.fillStyle = i % 2 ? `rgba(226,206,164,${(0.85 * (1 - k)).toFixed(3)})` : f.last ? `rgba(255,228,138,${(1 - k).toFixed(3)})` : `rgba(255,248,226,${(0.9 * (1 - k)).toFixed(3)})`;
      l.fillRect(px - 1, py, z + (k < 0.5 ? 1 : 0), z - 1);
      if (i % 2 === 0) { const r1 = r - 5 - 5 * (1 - k); l.fillRect(Math.round(x + Math.cos(a - f.sd * 0.09) * r1), Math.round(y + Math.sin(a - f.sd * 0.09) * r1), 2, 1); }
    }
  }
  // every dancer waves a kerchief, now on this side, now on that, and comes down in a puff of dust; a ribbon runs from hand to
  // hand round the ring
  const KERCH_COL = [['#e8384c', '#ff9a94', '#8a1a2c'], ['#fff2d8', '#ffffff', '#e8384c'], ['#f0a830', '#ffe48a', '#a8501a']];
  function jigSigns(s, X, Y) {
    const h = s.hero, L = [];
    for (const e of s.enemies) if (e.jigT > 0 && e.solo !== e.jigN && !e.dead && !e.under) {
      const S = SP[ENEMIES[e.type].sprite], hw = S ? S[0].w / 2 : 8, hh = S ? S[0].h / 2 : 9, z = Math.sin(Math.PI * Math.min(1, e.jigA / e.jigD)) * 7;
      L.push({ e, x: X(e.x), y: Y(e.y), z, hw, hh, a: Math.atan2(e.y - h.y, e.x - h.x), g: e.jigN });
    }
    L.sort((p, q) => p.g - q.g || p.a - q.a || p.e.id - q.e.id);
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      let j = i + 1;
      if (j >= L.length || L[j].g !== p.g) { j = i; while (j > 0 && L[j - 1].g === p.g) j--; if (i - j < 2) continue; }   // the last one gives a hand to the first
      const q = L[j], x0 = p.x, y0 = p.y - p.z + 1, x1 = q.x, y1 = q.y - q.z + 1, d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 2.2);
      if (d > 62 || d < 9) continue;
      for (let k = 2; k < n - 1; k++) {
        const u = k / n, x = Math.round(x0 + (x1 - x0) * u), y = Math.round(y0 + (y1 - y0) * u + Math.sin(Math.PI * u) * (3 + 2 * Math.sin(s.t * 9 + i)));
        l.fillStyle = 'rgba(60,8,20,0.55)'; l.fillRect(x, y + 1, 2, 1);
        l.fillStyle = Math.floor(k / 2) % 3 === 2 ? '#fff2d8' : '#e8384c'; l.fillRect(x, y, 2, 1);
      }
    }
    for (const p of L) {
      const { e, x, y, z, hw, hh } = p;
      if (x < -12 || y < -12 || x > W + 12 || y > H + 24) continue;
      const sd = e.jigK % 2 ? 1 : -1, fl = Math.floor(s.t * 14 + e.phase) % 2, kx = Math.round(x + sd * (hw * 0.62 + 4)), ky = Math.round(y - hh * 0.6 - z * 1.3 - 3), c = KERCH_COL[e.id % 3];
      l.fillStyle = '#1c1008'; l.fillRect(kx - 3, ky - 1 + fl, 7, 5); l.fillRect(kx - 2, ky - 2 + (1 - fl), 5, 6);
      l.fillStyle = c[0]; l.fillRect(kx - 2, ky + fl, 5, 3); l.fillRect(kx - 1, ky - 1 + (1 - fl) * 2, 3, 3);
      l.fillStyle = c[1]; l.fillRect(kx - sd, ky, 2, 1); l.fillStyle = c[2]; l.fillRect(kx + sd * 2, ky + 2, 1, 1);
      const d = (e.jigA - e.jigD) / 0.16;
      if (d >= 0 && d < 1) {
        l.fillStyle = `rgba(222,206,170,${(0.8 * (1 - d)).toFixed(3)})`;
        for (const o of [-1, 1]) { const px = Math.round(x + o * (hw * 0.5 + d * 7)), py = Math.round(y + hh - 1 - d * 2); l.fillRect(px - 1, py, 4, 1); l.fillRect(px, py - 1, 2, 1); }
      }
    }
  }
  const NOTE_COL = ['#ffe48a', '#fff6d8', '#ffb060', '#9ce8ff'];
  function drawGusli(s, X, Y) {
    for (const w of s.weapons) {
      if (WEAPONS[w.id].kind !== 'gusli') continue;
      const g = WEAPONS[w.id].evolved, T = w.tune, [x, y0] = gusliAt(s, X, Y), beat = T && T.k > 0 ? Math.max(0, 1 - (WEAPONS[w.id].base.beat - T.t) / 0.14) : 0, y = y0 - Math.round(beat * 2);
      if (T) glow(x, y, 20, g ? 'rgba(255,130,110,A)' : 'rgba(255,206,110,A)', 0.3 + 0.25 * beat);
      spr('gusli', (g ? 3 : 0) + (T ? 1 + Math.floor(s.t * 16) % 2 : 0), x, y, s.hero.facing < 0);
      if (T) for (let i = 0; i < 4; i++) {   // notes fly up off the strings
        const q = (s.t * 0.8 + i / 4) % 1, nx = Math.round(x + Math.sin(q * 5 + i * 1.7) * 7 + (i - 1.5) * 4), ny = Math.round(y - 8 - q * 22);
        l.globalAlpha = Math.min(1, (1 - q) * 1.6);
        l.fillStyle = '#1c1008'; l.fillRect(nx - 1, ny - 1, 4, 3); l.fillRect(nx + 1, ny - 6, 3 + i % 2, 6);
        l.fillStyle = NOTE_COL[i]; l.fillRect(nx - 1, ny, 3, 1); l.fillRect(nx, ny - 1, 2, 1); l.fillRect(nx + 2, ny - 5, 1, 5); if (i % 2) l.fillRect(nx + 3, ny - 5, 1, 2);
        l.globalAlpha = 1;
      }
    }
  }
  const SMOKE_COL = [[1, 1, '88,78,116'], [0, 0.92, '164,154,190'], [-1, 0.6, '226,220,238']];   // a puff: its shadow, its body, the light on it
  function gusliSmoke(s, X, Y) {   // Дым коромыслом: a low cloud, and over it the smoke bent like a yoke, its ends hanging
    for (const w of s.weapons) if (w.smokes) for (const c of w.smokes) {
      const g = Math.min(1, c.t / 0.45), a = g * Math.min(1, (c.life - c.t) / 0.7), x = X(c.x), y = Y(c.y), R = c.r * PPU * (0.6 + 0.4 * g);
      if (a <= 0) continue;
      const sd0 = c.id % 50, puff = (px, py, pr, k) => { for (const [o, f, col] of SMOKE_COL) pxEllipse(l, px + o * pr * 0.12, py + o * pr * 0.16, pr * f * 1.15, pr * f * 0.85, `rgba(${col},${(k * a).toFixed(3)})`); };
      for (let i = 0; i < 26; i++) {   // the cloud over the ground, thicker towards the rim
        const an = i * 2.4 + s.t * 0.2, r = R * Math.sqrt((i + 1.5) / 28) * 0.92;
        pxEllipse(l, x + Math.cos(an) * r, y + 5 + Math.sin(an) * r + Math.sin(s.t * 1.3 + i) * 2, 20 + hash(i, sd0) * 9, 10 + hash(i, sd0 + 9) * 5, `rgba(${i % 2 ? '142,132,170' : '186,178,208'},${(0.2 * a).toFixed(3)})`);
      }
      for (let i = 0; i <= 18; i++) {
        const q = i / 18, an = Math.PI * (1 + q), sw = Math.sin(s.t * 1.8 + i * 1.1);
        puff(x + Math.cos(an) * R * 0.86 + (hash(i, sd0 + 3) - 0.5) * 5, y - 4 + Math.sin(an) * 60 * g + sw * 2 + (hash(i, sd0 + 5) - 0.5) * 6, 7 + 4 * Math.sin(Math.PI * q) + hash(i, sd0 + 7) * 3 + sw * 0.6, 0.3);
      }
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) puff(x + sd * (R * 0.86 + Math.sin(s.t * 2 + i) * 2), y - 2 + i * 6, 7.5 - i, 0.3);   // the ends hang down like pails on it
    }
  }
  function saluteSky(s, X, Y) {
    const C = CONFIG.props.salute;
    for (const e of s.enemies) {   // little coloured stars over each head turned up
      if (!(e.gazeT > 0) || e.dead || e.under) continue;
      const x = X(e.x), y = Y(e.y);
      if (x < -10 || y < -10 || x > W + 10 || y > H + 30) continue;
      const hgt = SP[ENEMIES[e.type].sprite] ? SP[ENEMIES[e.type].sprite][0].h : 20, c = SAL_COL[Math.floor(s.t * 3 + e.phase * 3) % 7], tw = Math.floor(s.t * 8 + e.phase * 5) % 4, px = Math.round(x + (tw % 2 ? 3 : -3)), py = Math.round(y - hgt / 2 - 4);
      l.fillStyle = `rgba(${c[0]},0.9)`; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
      if (tw < 2) { l.fillStyle = `rgb(${c[1]})`; l.fillRect(px, py, 1, 1); }
    }
    l.globalCompositeOperation = 'lighter';
    for (const row of s.salRows) {
      const P = row.pts;
      if (row.lit && row.at < P[P.length - 1].d) {   // the fire runs along the cord
        let i = 1; while (i < P.length - 1 && P[i].d < row.at) i++;
        const a = P[i - 1], b = P[i], q = Math.max(0, Math.min(1, (row.at - a.d) / Math.max(0.001, b.d - a.d))), x = X(a.x + (b.x - a.x) * q), y = Y(a.y + (b.y - a.y) * q);
        glow(x, y, 12, 'rgba(255,190,90,A)', 0.8);
        for (let j = 0; j < 9; j++) { const g = (s.t * 5 + j / 9) % 1, an = hash(j, Math.floor(s.t * 5 + j / 9)) * 6.28; l.fillStyle = j % 2 ? `rgba(255,226,150,${(1 - g).toFixed(3)})` : `rgba(255,140,50,${(1 - g).toFixed(3)})`; l.fillRect(Math.round(x + Math.cos(an) * g * 9), Math.round(y + Math.sin(an) * g * 6 - g * 5), j % 3 ? 1 : 2, 1); }
      }
      for (const p of P) if (p.t >= 0) saluteShot(s, p, X, Y);
    }
    l.globalCompositeOperation = 'source-over';
    for (const row of s.salRows) if (row.bird) drawFirebird(s, row.bird, X, Y);
  }
  function saluteShot(s, p, X, Y) {
    const C = CONFIG.props.salute, k = p.k % 7, c = SAL_COL[k], x0 = X(p.x), y0 = Y(p.y) - 8, cx = X(p.bx), gy = Y(p.by), cy = gy - C.high * PPU, R = C.r * PPU;
    if (cx < -R - 30 || cx > W + R + 30 || gy < -R || cy > H + R) return;
    if (p.t < C.rise) {
      const w = p.t / C.rise, on = q => { const e = 1 - (1 - q) * (1 - q); salVec[0] = x0 + (cx - x0) * q + Math.sin(q * 9 + k) * 1.5; salVec[1] = y0 + (cy - y0) * e; };
      for (let j = 14; j >= 1; j--) { const q = w - j * 0.035; if (q < 0) continue; on(q); const al = (1 - j / 15) * 0.9; l.fillStyle = j < 4 ? `rgba(255,240,190,${al.toFixed(3)})` : j % 2 ? `rgba(255,170,70,${al.toFixed(3)})` : `rgba(${c[0]},${al.toFixed(3)})`; l.fillRect(Math.round(salVec[0] + (hash(j, k) - 0.5) * j * 0.5), Math.round(salVec[1] + j * 0.4), j < 6 ? 2 : 1, 2); }
      on(w); const x = Math.round(salVec[0]), y = Math.round(salVec[1]);
      glow(x, y + 5, 11, 'rgba(255,200,110,A)', 0.8);
      l.globalCompositeOperation = 'source-over';
      const img = SP.rocket[k], lean = Math.round(Math.max(-0.6, Math.min(0.6, (cx - x0) / 90)) / (Math.PI / 32)) * (Math.PI / 32);
      l.save(); l.translate(x, y); l.rotate(lean); l.drawImage(img.n, -Math.floor(img.w / 2), -7); l.restore();
      l.globalCompositeOperation = 'lighter';
      return;
    }
    const q = p.t - C.rise, u = q / C.fall, n = SAL_N[k], long = k === 2 || k === 6 ? 6 : 4;
    if (u < 0.45) glow(cx, cy, R * (0.4 + 0.7 * u), `rgba(${c[u < 0.12 ? 1 : 0]},A)`, 0.75 * (1 - u / 0.45));
    if (u > 1.7) return;
    l.globalCompositeOperation = 'source-over';   // (added up they would all turn white)
    for (let i = 0; i < n; i++) {
      salDir(k, i);
      const ux = salVec[0], uy = salVec[1];
      if (u >= 1) {   // it lies where it fell, twinkling, and goes out
        const g = (u - 1) / 0.7 * (0.7 + 0.6 * hash(i, 5)); if (g >= 1 || Math.floor(s.t * 14 + i) % 3 === 0) continue;
        l.fillStyle = `rgba(${c[i % 3 ? 0 : 1]},${(1 - g).toFixed(3)})`; l.fillRect(Math.round(cx + ux * R), Math.round(gy + uy * R * C.squash), 1 + (i % 2), 1); continue;
      }
      for (let j = long; j >= 0; j--) {
        const v = u - j * 0.045; if (v < 0) continue;
        const o = 1 - v, e = 1 - o * o * o * o, sq = 0.95 + (C.squash - 0.95) * v, x = cx + ux * R * e, y = cy + uy * R * sq * e + C.high * PPU * Math.pow(v, 2.6), al = (1 - j / (long + 1)) * (u > 0.8 ? 0.85 : 1);
        l.fillStyle = `rgba(${c[u < 0.16 ? 1 : j === 0 ? (Math.floor(s.t * 18 + i * 3) % 4 === 0 ? 1 : 0) : j < 3 ? 0 : 2]},${al.toFixed(3)})`;
        l.fillRect(Math.round(x), Math.round(y), j < 2 && u < 0.75 ? 2 : 1, j < 2 ? 2 : 1);
      }
    }
    l.globalCompositeOperation = 'lighter';
  }
  function drawFirebird(s, B, X, Y) {
    const F = CONFIG.props.salute.bird, out = B.end > 0 ? 1 - B.end / F.away : B.i < 0 ? 1 : 0, x = X(B.x), gy = Y(B.y), y = gy - F.high * PPU - out * out * 70 - Math.sin(B.t * 5) * 2, al = Math.min(1, B.t / 0.25) * (1 - Math.max(0, out - 0.4) / 0.6);
    if (x < -70 || x > W + 70 || y < -70 || gy > H + 130 || al <= 0) return;
    const img = SP.firebird[Math.floor(B.t * 9) % 4], tilt = Math.round(Math.max(-0.6, Math.min(0.6, B.dy * 0.5)) * (B.flip ? -1 : 1) / (Math.PI / 32)) * (Math.PI / 32);
    if (!out) shadow(x, gy + 4, 26);
    l.globalCompositeOperation = 'lighter';
    glow(x, gy, F.r * PPU * 1.3, 'rgba(255,150,50,A)', 0.4 * al * (1 - out));
    glow(x, y, 46, 'rgba(255,190,80,A)', 0.55 * al);
    for (let i = 0; i < 34; i++) {   // her feathers shed sparks that rain on the row
      const g = (B.t * 1.5 + i / 34) % 1, a = g * 0.66; if (a > B.t) continue;
      const bx = x - B.dx * F.speed * PPU * a * (out ? 0.3 : 1) + (hash(i, 2) - 0.5) * 40, by = y - B.dy * F.speed * PPU * a * (out ? 0.3 : 1) + (hash(i, 7) - 0.5) * 18 + g * g * F.high * PPU;
      l.fillStyle = i % 3 === 0 ? `rgba(255,246,200,${(al * (1 - g)).toFixed(3)})` : i % 3 === 1 ? `rgba(255,176,60,${(al * (1 - g)).toFixed(3)})` : `rgba(255,96,40,${(al * (1 - g)).toFixed(3)})`;
      l.fillRect(Math.round(bx), Math.round(by), i % 2 ? 2 : 1, 2);
    }
    l.globalCompositeOperation = 'source-over';
    l.globalAlpha = al;
    l.save(); l.translate(Math.round(x), Math.round(y)); l.rotate(tilt); l.drawImage(B.flip ? img.f : img.n, -Math.floor(img.w / 2), -Math.floor(img.h / 2)); l.restore();
    l.globalAlpha = 1;
  }
  // Меч-кладенец: the blade lies along its angle, the hand by his chest; behind him when it points up the screen, else over
  // him and those before him. `W.len` picks the frame (its lit runes go with it)
  const swordFrame = W => Math.max(0, Math.min(8, Math.round((W.len - 38) / 5.75)));
  function swordAt(img, px, py, a) { l.save(); l.translate(Math.round(px), Math.round(py)); l.rotate(Math.round(a / (Math.PI / 48)) * (Math.PI / 48)); l.drawImage(img.n, -8, -Math.floor(img.h / 2)); l.restore(); }
  const swordSweeping = (s, W) => W.st === 'hold' && (W.w >= 0 || s.t - W.last < 0.14);
  // the bright wake of a sweep: wedges of a ring, paler the older they are
  function swordWake(s, W, px, py) {
    const dir = W.da < 0 ? -1 : 1, gone = W.w >= 0 ? 0 : (s.t - W.last) / 0.14, run = W.w >= 0 ? Math.abs(W.a - W.a0) : Math.abs(W.da), span = Math.min(run, Math.abs(W.da) > 4 ? 2.4 : 1.5) * (1 - gone), R = W.len * PPU, r = R * 0.34, end = W.w >= 0 ? W.a : W.a0 + W.da, N = 6;
    for (let k = 0; k < N; k++) {
      const b0 = end - dir * span * k / N, b1 = end - dir * span * (k + 1) / N, al = (1 - (k + 0.5) / N) * (1 - gone);
      for (const [q0, q1, col, m] of [[0, 1, '120,240,226', 0.34], [0.8, 1, '236,255,252', 0.5]]) {
        const a0 = r + (R - r) * Math.max(q0, k / N * 0.6), a1 = r + (R - r) * q1;
        l.fillStyle = `rgba(${col},${(al * m).toFixed(3)})`; l.beginPath();
        for (let i = 0; i <= 4; i++) { const b = b0 + (b1 - b0) * i / 4; l[i ? 'lineTo' : 'moveTo'](px + Math.cos(b) * a1, py + Math.sin(b) * a1); }
        for (let i = 4; i >= 0; i--) { const b = b0 + (b1 - b0) * i / 4; l.lineTo(px + Math.cos(b) * a0, py + Math.sin(b) * a0); }
        l.closePath(); l.fill();
      }
    }
  }
  function drawSword(s, W, X, Y) {
    const C = CONFIG.props.sword, h = s.hero, img = SP.kladenets[swordFrame(W)];
    if (W.st === 'fly') {
      const cx = X(W.x), cy = Y(W.y) - 4, half = img.w / 2, dir = W.side;
      for (let k = 3; k >= 0; k--) {   // whirling, its ghosts behind it
        l.globalAlpha = k ? 0.34 - k * 0.09 : 1;
        l.save(); l.translate(Math.round(cx - W.dx * k * 5), Math.round(cy - W.dy * k * 5)); l.rotate(W.a - dir * k * 0.5); l.drawImage(img.n, -Math.floor(half), -Math.floor(img.h / 2)); l.restore();
      }
      l.globalAlpha = 1;
      return;
    }
    if (W.st === 'stuck') {   // it stands in the ground, quivers, and sinks into it
      const cx = Math.round(X(W.x)), gy = Math.round(Y(W.y)) + 8, q = Math.max(0, W.t / C.stuck - 0.35) / 0.65, dn = 14 + Math.round(q * q * (img.w - 6)), sway = Math.sin(W.t * 34) * 0.12 * Math.max(0, 1 - W.t / 0.4);
      shadow(cx, gy, 14);
      l.save(); l.beginPath(); l.rect(cx - 60, gy - img.w - 20, 120, img.w + 20); l.clip();
      l.translate(cx, gy + dn); l.rotate(-Math.PI / 2 + sway); l.scale(-1, 1); l.drawImage(img.n, -img.w, -Math.floor(img.h / 2)); l.restore();
      l.fillStyle = 'rgba(20,14,10,0.55)'; l.fillRect(cx - 6, gy - 1, 12, 2); l.fillStyle = 'rgba(255,255,255,0.18)'; l.fillRect(cx - 7, gy - 2, 4, 1); l.fillRect(cx + 3, gy - 2, 4, 1);
      return;
    }
    const px = X(h.x) + Math.cos(W.a) * 4, py = Y(h.y) + 1 + Math.sin(W.a) * 3;
    if (W.st === 'up') {   // drawn over his head, the blade runs out of the hilt
      const q = Math.min(1, W.t / C.up), e = 1 - (1 - q) * (1 - q), hy = Y(h.y) - 4 - 6 * e;
      l.globalCompositeOperation = 'lighter'; glow(px, hy - 20 * e, 26, 'rgba(120,240,226,A)', 0.7 * (1 - q * 0.6)); l.globalCompositeOperation = 'source-over';
      l.save(); l.translate(Math.round(px), Math.round(hy)); l.rotate(-Math.PI / 2); l.scale(0.25 + 0.75 * e, 1); l.drawImage(img.n, -8, -Math.floor(img.h / 2)); l.restore();
      return;
    }
    if (swordSweeping(s, W)) swordWake(s, W, px, py);
    swordAt(img, px, py, W.a);
    if (s.t - W.last > 0.2 && s.t % 1.3 < 0.12) {   // a glint runs along it as it rests
      const q = (s.t % 1.3) / 0.12, d = 12 + (img.w - 20) * q; l.fillStyle = '#ffffff'; l.fillRect(Math.round(px + Math.cos(W.a) * d) - 1, Math.round(py + Math.sin(W.a) * d) - 1, 3, 2);
    }
  }
  // the way it will fly at the end: a pale lane ahead of him, chevrons running along it
  function swordLane(s, W, X, Y) {
    const C = CONFIG.props.sword, h = s.hero, left = C.t - W.t;
    if (W.st !== 'hold' || left > C.warn || h.fly) return;
    const k = Math.min(1, (C.warn - left) / 0.25), ln = Math.hypot(h.dirX, h.dirY) || 1, ux = h.dirX / ln, uy = h.dirY / ln, x0 = X(h.x), y0 = Y(h.y) + 6, D = C.far * PPU, w = W.len * C.wide * PPU;
    const at = (d, o) => [x0 + ux * d - uy * o, y0 + uy * d + ux * o];
    l.fillStyle = `rgba(120,240,226,${(0.1 * k).toFixed(3)})`; l.beginPath(); [[14, -w], [D, -w], [D, w], [14, w]].forEach(([d, o], i) => { const [x, y] = at(d, o); l[i ? 'lineTo' : 'moveTo'](x, y); }); l.closePath(); l.fill();
    for (const [o, col] of [[1, `rgba(12,44,52,${(0.4 * k).toFixed(3)})`], [0, `rgba(190,255,246,${(0.75 * k).toFixed(3)})`]]) {
      l.fillStyle = col;
      for (let d = 14; d <= D; d += 2) for (const sd of [-w, w]) { if (Math.floor(d / 8) % 2) continue; const [x, y] = at(d, sd); l.fillRect(Math.round(x), Math.round(y) + o, 2, 1); }
      for (let i = 0; i < 6; i++) { const d = 20 + ((i * 48 + s.t * 120) % 288) / 288 * (D - 30); for (let j = 0; j <= 7; j++) for (const sd of [-1, 1]) { const [x, y] = at(d - j, sd * j); l.fillRect(Math.round(x), Math.round(y) + o, 2, 1); } }
    }
  }
  function drawSeine(s, S, X, Y) {
    const N = CONFIG.props.seine, h = s.hero, Q = N.squash, R = S.r * PPU, k = seineHeat(s, S), hx = X(h.x) + (h.facing || 1) * 5, hy = Y(h.y) + 2 - heroUp(s);
    let cx = X(S.x), cy = Y(S.y) + 6;
    if (S.st === 'cast') {   // in the air: a bundle opening into a disc, the rope paying out behind it
      const q = S.t / N.fly, z = Math.sin(Math.PI * Math.min(1, q)) * 26;
      cy -= z;
      ropeCurve(hx, hy, (hx + cx) / 2, (hy + cy) / 2 + 8 * (1 - q), cx, cy, null);
      seineMesh(cx, cy, R, Q, 5 + 6 * (1 - q), 0, s.t, 0);
      seineRim(cx, cy, R, Q, 0, Math.PI * 2, 0, s.t);
      return;
    }
    const haul = S.st === 'haul' ? Math.min(1, S.t / N.haul) : 0, H = 3 + seineHeap(S), hum = Math.max(0, 1 - (s.t - S.hum) / 0.18) * 1.3;
    if (haul) cx += Math.round(Math.sin(s.t * 70) * 1.5 * haul);
    seineMesh(cx, cy, R, Q, H, Math.max(k, haul * 0.6), s.t, hum + haul);
    seineRim(cx, cy, R, Q, 0, Math.PI, Math.max(k, haul * 0.6), s.t);
    // the strands run together towards him into a knot, and the rope from it to his hand
    const dx = hx - cx, dy = hy - cy, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy / Q, dx), kx = cx + dx / d * (R * (Math.abs(dx) / d * (1 - Q) + Q) + 9), ky = cy + dy / d * (R * (Math.abs(dx) / d * (1 - Q) + Q) + 9);
    if (d > R + 6) {
      for (let i = -2; i <= 2; i++) { const b = a + i * 0.34; ropeCurve(cx + Math.cos(b) * R, cy + Math.sin(b) * R * Q, cx + Math.cos(b) * R * 0.5 + kx * 0.5 - cx * 0.5, cy + Math.sin(b) * R * Q * 0.5 + ky * 0.5 - cy * 0.5, kx, ky, null); }
      const slack = S.taut || haul ? 0 : Math.min(9, 3 + (S.len - Math.hypot(h.x - S.x, h.y - S.y)) * 0.35), shake = haul || (S.told && Math.sin(s.t * 13) > 0.2) ? Math.sin(s.t * 60) * 1.6 : 0;
      ropeCurve(kx, ky, (kx + hx) / 2, (ky + hy) / 2 + Math.max(0, slack) + shake, hx, hy, null);
      l.fillStyle = '#3a2717'; l.fillRect(Math.round(kx) - 2, Math.round(ky) - 1, 4, 4); l.fillStyle = seineCol(2, k); l.fillRect(Math.round(kx) - 1, Math.round(ky) - 1, 2, 2);
    }
    if (k > 0.25) for (let i = 0; i < Math.round(k * 10); i++) {   // sparks rise off the hot strands
      const q = (s.t * (0.9 + hash(i, 12) * 0.6) + hash(i, 5)) % 1, b = hash(i, 9) * Math.PI * 2, r = R * Math.sqrt(hash(i, 3));
      l.globalAlpha = 1 - q; l.fillStyle = i % 2 ? '#fff3b8' : '#ffbe4a';
      l.fillRect(Math.round(cx + Math.cos(b) * r), Math.round(cy + Math.sin(b) * r * Q - H * 0.6 - q * 16), 1, i % 3 ? 1 : 2);
    }
    l.globalAlpha = 1;
  }
  function mirageGround(s, X, Y) {
    const m = s.mirage, M = CONFIG.props.mirage, sx = X(m.x), sy = Y(m.y) + 12, age = M.t - m.t, inK = Math.min(1, age / 0.35);
    const R = M.r * PPU;
    l.strokeStyle = '#d9a6ff'; l.lineWidth = 1;
    for (let k = 0; k < 2; k++) {
      const q = (age / M.wave + k / 2) % 1, r = (R - 10) * (1 - q) + 10;
      l.globalAlpha = 0.3 * Math.sin(Math.PI * q) * inK * (m.t < M.warn ? m.t / M.warn : 1);
      l.beginPath(); l.ellipse(sx, sy, r, r * 0.55, 0, 0, Math.PI * 2); l.stroke();
    }
    l.globalAlpha = 1;
    l.globalCompositeOperation = 'lighter';
    glow(sx, sy - 6, 22, 'rgba(160,100,255,A)', 0.32 * inK);
    l.globalCompositeOperation = 'source-over';
  }
  // the double itself: the hero standing at rest, lilac and see-through, swaying; it flickers ever faster before it bursts;
  // motes of haze rise off it
  function drawMirage(s, m, X, Y) {
    const M = CONFIG.props.mirage, sx = X(m.x), sy = Y(m.y), age = M.t - m.t, inK = Math.min(1, age / 0.35);
    if (sx < -40 || sy < -50 || sx > W + 40 || sy > H + 50) return;
    const flick = m.t < M.warn ? 0.5 + 0.5 * Math.abs(Math.cos((M.warn - m.t) * (5 + (M.warn - m.t) * 9))) : 1;
    hazeDraw(mirageImg(s, m.flip, 4 + Math.floor(s.t * 1.6) % 2), sx, sy, s.t, 1, 0, 0.8 * inK * flick);
    for (let i = 0; i < 6; i++) {
      const q = (s.t * 0.55 + i / 6) % 1;
      l.fillStyle = i % 2 ? '#f3d8ff' : '#b98cff'; l.globalAlpha = 0.75 * (1 - q) * inK;
      l.fillRect(Math.round(sx + Math.sin(i * 2.3 + s.t * 1.7) * 7), Math.round(sy + 10 - q * 30), 1, i % 3 ? 1 : 2);
    }
    l.globalAlpha = 1;
  }

  // slowed by ice (Ледяное копьё, Копьё зимы, Ледяной вихрь): a lighter rime than the frozen look, frost on the top rows
  const frostCache = new WeakMap();
  function frosty(img) {
    let c = frostCache.get(img);
    if (!c) {
      c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(165,225,255,0.32)'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgba(235,250,255,0.55)'; g.fillRect(0, 0, c.width, 2);
      frostCache.set(img, c);
    }
    return c;
  }
  // «Тень по пятам»: the hero's own shadow, his sprite gone near-black with a cold lilac edge along its top rows
  const shadyCache = new WeakMap();
  function shady(img) {
    let c = shadyCache.get(img);
    if (!c) {
      c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'), d = document.createElement('canvas'); d.width = img.width; d.height = img.height;
      const dg = d.getContext('2d');
      dg.drawImage(img, 0, 0); dg.globalCompositeOperation = 'source-in'; dg.fillStyle = '#0d0918'; dg.fillRect(0, 0, d.width, d.height);
      g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#9a8ee0'; g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'source-atop'; g.drawImage(d, 0, 1); g.drawImage(d, -1, 1);   // dark all through but the rows lit from above
      shadyCache.set(img, c);
    }
    return c;
  }
  // what a slowed foe sheds, by what slowed it (`slowBy`): ice flakes drift down, the star trail's dust twinkles at
  // its feet, the rainbow beam leaves coloured motes, the rune's glyph sparks rise
  const SLOW_SPECKS = { yoke: ['#dcd8ff', '#8a80e0'], ice: ['#eaf8ff', '#a6dcff'], star: ['#ffe9a0', '#fff6d8'], prism: ['#ff8a8a', '#ffd36a', '#8af06c', '#7fd2ff', '#c69cff'], rune: ['#9fb8ff', '#d2b0ff'], dusk: ['#b48cff', '#e2ccff'], mirage: ['#e0a8ff', '#fbe4ff'], thread: ['#eef4ff', '#b8c8e6'], steam: ['#f4f8fc', '#bff2ee'], chalk: ['#fffbea', '#f2eedf'], kite: ['#ffffff', '#fff2cc', '#ffd27a'], wax: ['#ffe9b4', '#e0b060'] };
  const SLOW_RING = { yoke: 'rgba(110,98,210,0.42)', ice: 'rgba(200,238,255,0.4)', star: 'rgba(255,224,130,0.35)', prism: 'rgba(255,205,240,0.3)', rune: 'rgba(170,150,255,0.38)', dusk: 'rgba(120,70,220,0.42)', mirage: 'rgba(215,150,255,0.34)', thread: 'rgba(225,235,255,0.34)', steam: 'rgba(95,208,204,0.45)', chalk: 'rgba(250,244,220,0.4)', kite: 'rgba(255,236,200,0.4)', doll: 'rgba(220,200,255,0.4)', wax: 'rgba(240,200,120,0.5)' };
  function slowSpecks(a, sx, sy, w, hgt, t) {
    if (a.slowBy === 'doll') {   // Кукловод: the foe hangs on two pale strings running up out of sight
      const x0 = Math.round(sx), y0 = Math.round(sy - hgt / 2);
      for (const ox of [-2, 2]) for (let i = 0; i < 14; i++) {
        l.globalAlpha = 0.75 * (1 - i / 14); l.fillStyle = i % 3 ? '#e4dafa' : '#ffe9a8'; l.fillRect(x0 + ox, y0 - i, 1, 1);
      }
      l.globalAlpha = 1;
      return;
    }
    const pal = SLOW_SPECKS[a.slowBy];
    if (!pal) return;
    for (let i = 0; i < 4; i++) {
      const q = (t * (a.slowBy === 'star' ? 0.9 : 0.7) + i / 4 + a.phase * 0.37) % 1, ox = Math.round((hash(i, Math.floor(a.phase * 97)) - 0.5) * w);
      let x = sx + ox, y;
      if (a.slowBy === 'ice' || a.slowBy === 'dusk' || a.slowBy === 'wax' || a.slowBy === 'yoke') y = sy - hgt / 2 + q * hgt;   // flakes fall past it (the dark water drips off it)
      else if (a.slowBy === 'rune' || a.slowBy === 'mirage' || a.slowBy === 'steam') y = sy + hgt / 2 - q * hgt;   // sparks rise off it (the haze clings and rises)
      else if (a.slowBy === 'kite') { x = sx + (q - 0.5) * w * 1.5; y = sy - hgt * 0.3 + i * hgt * 0.2; }   // gusts off the kite blow past it
      else { y = sy + hgt / 2 - 1 - Math.round(Math.abs(Math.sin(q * Math.PI)) * 3); x += Math.round(Math.sin(q * 6.28 + i) * 2); }   // dust at its feet
      if (a.slowBy === 'star' && (q * 7 + i) % 1 > 0.6) continue;   // a twinkle, not a steady glow
      l.fillStyle = pal[(i + Math.floor(t * 4)) % pal.length];
      x = Math.round(x); y = Math.round(y);
      if (a.slowBy === 'star' || a.slowBy === 'prism' && i % 2) { l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3); }   // a little cross of light
      else if (a.slowBy === 'kite') l.fillRect(x, y, 3 + (i & 1), 1);
      else l.fillRect(x, y, 1, a.slowBy === 'ice' ? 1 : 2);
    }
  }

  function spr(name, frame, x, y, flip, white, alpha) {
    const list = SP[name], s = list[((frame % list.length) + list.length) % list.length];
    const img = white === 'ice' ? icy(flip ? s.f : s.n) : white === 'frost' ? frosty(flip ? s.f : s.n) : white === 'wax' ? waxy(flip ? s.f : s.n) : white ? (flip ? s.wf : s.wn) : (flip ? s.f : s.n);
    if (alpha !== undefined) l.globalAlpha = alpha;
    l.drawImage(img, Math.round(x - s.w / 2), Math.round(y - s.h / 2));
    if (alpha !== undefined) l.globalAlpha = 1;
    return s;
  }

  // the hero's outline, for when a crowd closes over him: a 1-px warm ring round the sprite, nothing inside
  const lineCache = new WeakMap(), veilCache = new WeakMap();
  const moteTrail = new WeakMap();   // Пчелиный рой: each bee's last few places on screen
  function outlined(img, pale) {   // `pale`: the blue-white line of a hero under Шапка-невидимка
    const cache = pale ? veilCache : lineCache;
    let c = cache.get(img);
    if (!c) {
      c = document.createElement('canvas'); c.width = img.width + 2; c.height = img.height + 2;
      const g = c.getContext('2d');
      for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(img, dx, dy);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = pale ? '#cfe8ff' : '#fff0b0'; g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'destination-out'; g.drawImage(img, 1, 1);
      cache.set(img, c);
    }
    return c;
  }

  // a crisp pixel ellipse, filled row by row
  function pxEllipse(c, cx, cy, rx, ry, col, wob = 0) {
    c.fillStyle = col;
    for (let y = -Math.floor(ry); y <= Math.floor(ry); y++) {
      const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)) + (wob ? Math.sin(y * 1.9 + wob * 7) * 0.8 : 0));
      if (hw > 0) c.fillRect(Math.round(cx) - hw, Math.round(cy) + y, hw * 2, 1);
    }
  }
  // Туманная топь: one pool of mire, drawn once per size and look: muddy rim, dark water, lilies, reeds behind
  const bogCache = new Map();
  function bogImage(rx, seed) {
    const ry = Math.round(rx * CONFIG.bog.flat), key = rx + '|' + Math.floor(seed * 6);
    let c = bogCache.get(key);
    if (c) return c;
    c = document.createElement('canvas'); c.width = rx * 2 + 10; c.height = ry * 2 + 22;
    const x = c.getContext('2d'), cx = rx + 5, cy = ry + 16, rng = makeRng(Math.floor(seed * 1e6) + rx);
    const put = (name, fr, px, py) => { const sp = SP[name][fr]; x.drawImage(sp.n, Math.round(px - sp.w / 2), Math.round(py - sp.h)); };
    pxEllipse(x, cx, cy + 1, rx + 3, ry + 2, '#272515', seed + 1);
    pxEllipse(x, cx, cy, rx + 1, ry + 0.5, '#33301c', seed + 2);
    pxEllipse(x, cx, cy, rx, ry, '#132822');
    pxEllipse(x, cx - rx * 0.1, cy - ry * 0.12, rx * 0.8, ry * 0.68, '#1b382f');
    x.fillStyle = '#3f6e5e';
    for (let i = 0; i < 3; i++) x.fillRect(Math.round(cx - rx * 0.5 + rng() * rx * 0.6), Math.round(cy - ry * 0.45 + i * ry * 0.3), 3 + Math.floor(rng() * 4), 1);
    for (let i = 0, n = 1 + Math.floor(seed * 3); i < n; i++) {   // lily pads
      const a = seed * 6.283 + i * 2.3, d = 0.35 + rng() * 0.3, sp = SP.lily[0];
      x.drawImage(SP.lily[i === 0 && seed > 0.5 ? 1 : 0].n, Math.round(cx + Math.cos(a) * rx * d - sp.w / 2), Math.round(cy + Math.sin(a) * ry * d - sp.h / 2));
    }
    for (let i = 0; i < 2 + Math.floor(seed * 2); i++) {   // reeds along the far bank
      const a = Math.PI * (1.15 + rng() * 0.7);
      put('reed', i % 3, cx + Math.cos(a) * rx * 0.95, cy + Math.sin(a) * ry * 0.9 + 3);
    }
    bogCache.set(key, c);
    return c;
  }
  // Сугробы: one bank of snow, drawn once per size and look: a blue shadow on the snow round its foot, the bank raised
  // above it, lit from the upper left, with a bright crest and a ragged edge
  const bankCache = new Map();
  function bankImage(rx, seed) {
    const ry = Math.round(rx * CONFIG.snowbank.flat), w = Math.floor(seed * 6), key = rx + '|' + w;
    let c = bankCache.get(key);
    if (c) return c;
    c = document.createElement('canvas'); c.width = rx * 2 + 12; c.height = ry * 2 + 16;
    const x = c.getContext('2d'), cx = rx + 5, cy = ry + 9;
    pxEllipse(x, cx + 2, cy + 3, rx + 4, ry + 2, '#5d6a94', w + 1);   // its shadow on the snow
    pxEllipse(x, cx, cy, rx + 2, ry + 1, '#3f4a72', w + 2);   // a dark rim, so the bank reads against the snowy ground
    pxEllipse(x, cx, cy - 1, rx + 1, ry, '#93a3cc', w + 2);   // the shaded foot of the bank
    pxEllipse(x, cx - 1, cy - 3, rx, ry, '#ccd7ef', w + 3);
    pxEllipse(x, cx - rx * 0.12 - 1, cy - 3 - ry * 0.28, rx * 0.8, ry * 0.62, '#e6edfa', w + 4);
    pxEllipse(x, cx - rx * 0.25 - 1, cy - 3 - ry * 0.5, rx * 0.45, ry * 0.3, '#fbfdff');   // the crest
    x.fillStyle = '#a7b6da';   // wind ridges across its face
    for (let i = 0; i < 3; i++) {
      const yy = Math.round(cy - 2 + (i - 1) * ry * 0.38 + ry * 0.2), hw = Math.round(rx * (0.62 - Math.abs(i - 1) * 0.16)), ox = Math.round(cx + 2 + (i - 1) * rx * 0.1 + (w - 2.5));
      x.fillRect(ox - hw, yy, hw * 2 - 3, 1);
      x.fillRect(ox + hw - 3, yy - 1, 3, 1);
    }
    bankCache.set(key, c);
    return c;
  }
  // Тонкий лёд: a sheet of thin ice (glassy, a dark rim so it reads on the snow), and the hole it leaves (black water,
  // a jagged white edge, floes), each drawn once per size and look
  const sheetCache = new Map();
  function sheetImage(rx, seed, hole) {
    const ry = Math.round(rx * CONFIG.thinice.flat), w = Math.floor(seed * 6), key = rx + '|' + w + (hole ? 'h' : 'i');
    let c = sheetCache.get(key);
    if (c) return c;
    c = document.createElement('canvas'); c.width = rx * 2 + 8; c.height = ry * 2 + 8;
    const x = c.getContext('2d'), cx = rx + 4, cy = ry + 4;
    pxEllipse(x, cx, cy + 1, rx + 2, ry + 1, '#4a5c8c', w + 1);   // the dark rim
    if (!hole) {
      pxEllipse(x, cx, cy, rx + 1, ry, '#9fc8e6', w + 2);
      pxEllipse(x, cx - 1, cy - 1, rx - 1, ry - 1, '#c4e2f6', w + 3);
      x.fillStyle = '#eef9ff';   // glints across the glass
      for (let i = 0; i < 3; i++) { const gx = Math.round(cx - rx * 0.5 + i * rx * 0.38 + (w - 2.5)), gy = Math.round(cy - ry * 0.35 + (i % 2) * ry * 0.4); x.fillRect(gx, gy, 4, 1); x.fillRect(gx + 3, gy - 1, 2, 1); }
      x.fillStyle = '#86b0d4';   // old hairline cracks
      for (let i = 0; i < 2; i++) { const gx = Math.round(cx + (i ? -1 : 1) * rx * 0.35), gy = Math.round(cy + (i ? -1 : 1) * ry * 0.2); x.fillRect(gx, gy, 3, 1); x.fillRect(gx + (i ? -2 : 3), gy + 1, 2, 1); }
    } else {
      pxEllipse(x, cx, cy, rx + 1, ry, '#e6f4ff', w + 2);   // the broken edge
      pxEllipse(x, cx, cy + 1, rx - 2, ry - 2, '#21425f', w + 4);
      pxEllipse(x, cx + 1, cy + 2, rx * 0.6, ry * 0.5, '#183249', w + 5);
      x.fillStyle = '#e6f4ff';   // floes
      for (let i = 0; i < 4; i++) {
        const a = seed * 20 + i * 1.7, fx = Math.round(cx + Math.cos(a) * rx * 0.55), fy = Math.round(cy + 1 + Math.sin(a) * ry * 0.45);
        x.fillRect(fx - 2, fy, 4 + (i % 2), 2); x.fillRect(fx - 1, fy - 1, 2, 1);
      }
      x.fillStyle = '#5d86ad'; x.fillRect(Math.round(cx - rx * 0.3), Math.round(cy + ry * 0.25), Math.round(rx * 0.5), 1);   // a ripple
    }
    sheetCache.set(key, c);
    return c;
  }
  // drifting banks of mist (Туманная топь), above the actors and under the night
  let mistPuff = null;
  function drawMist(t, camX, camY) {
    if (!mistPuff) {
      mistPuff = document.createElement('canvas'); mistPuff.width = 128; mistPuff.height = 64;
      const x = mistPuff.getContext('2d'), g = x.createRadialGradient(64, 32, 4, 64, 32, 62);
      g.addColorStop(0, 'rgba(206,232,222,1)'); g.addColorStop(0.5, 'rgba(198,226,216,0.4)'); g.addColorStop(1, 'rgba(190,220,210,0)');
      x.setTransform(1, 0, 0, 0.5, 0, 16); x.fillStyle = g; x.fillRect(0, -32, 128, 192);
    }
    const P = 150, dx = t * 7, oy = Math.sin(t * 0.2) * 6;
    for (let cx = Math.floor((camX - dx) / P) - 1; cx <= Math.floor((camX - dx + W) / P) + 1; cx++)
      for (let cy = Math.floor(camY / P) - 1; cy <= Math.floor((camY + H) / P) + 1; cy++) {
        const r = hash(cx * 5 + 11, cy * 3 + 4);
        if (r > 0.45) continue;   // patchy, so the field stays readable
        const sc = 1.4 + r * 2.2, w = 128 * sc, hh = 64 * sc;
        const px = cx * P + hash(cx, cy + 21) * P + dx - camX, py = cy * P + hash(cx + 13, cy) * P + oy - camY;
        l.globalAlpha = 0.05 + r * 0.14;
        l.drawImage(mistPuff, Math.round(px - w / 2), Math.round(py - hh / 2), Math.round(w), Math.round(hh));
      }
    l.globalAlpha = 1;
  }

  // Чёрный ворон: its shadow on the ground (fainter the higher it flies), the bird flapping over the hero or diving with
  // its wings swept back and a dark streak behind
  // Воздушный змей: the kite's shadow on the ground, the string from the hero's hand (a dark under-line so it reads on snow
  // and sand, sagging a little when the hero stands), the tail streaming away downwind (bows on a cord; the dragon's a
  // scaled body tapering off), then the kite fluttering
  // Зачарованные пузыри: a bubble in the air (fading in and out, weaving, a faint shadow under it), and a foe caught in
  // one, hanging up in a big bubble that shivers as it squeezes and flickers just before it bursts
  function bubbleBall(cx, cy, rr, a, seed) {   // a soft fill, a pale rim with a play of colour round it, a fleck at the top left
    l.globalAlpha = 0.16 * a; l.fillStyle = '#c8ecff';
    l.beginPath(); l.arc(cx, cy, rr, 0, Math.PI * 2); l.fill();
    const n = Math.max(12, Math.round(rr * 6.3));
    for (let i = 0; i < n; i++) {
      const q = i / n, ang = q * Math.PI * 2, hue = (q + seed * 0.07) % 1;
      l.globalAlpha = (0.45 + 0.35 * Math.sin(ang - 2.2)) * a;
      l.fillStyle = hue < 0.33 ? '#ffc0ea' : hue < 0.66 ? '#b8fff0' : '#e8f6ff';
      l.fillRect(Math.round(cx + Math.cos(ang) * rr), Math.round(cy + Math.sin(ang) * rr), 1, 1);
    }
    l.globalAlpha = 0.9 * a; l.fillStyle = '#ffffff';
    l.fillRect(Math.round(cx - rr * 0.45), Math.round(cy - rr * 0.5), rr > 4 ? 2 : 1, 1);
    if (rr > 5) l.fillRect(Math.round(cx - rr * 0.55), Math.round(cy - rr * 0.3), 1, 1);
    l.globalAlpha = 1;
  }
  // how high a caught foe hangs: it floats up in the first quarter second and bobs there
  function bubLift(a) {
    const B = a.bub, k = Math.min(1, B.ht / 0.25);
    return Math.round(k * 9 + Math.sin(B.ht * 4 + B.seed) * 1.5 * k);
  }
  // Аркан: a roped foe stands caught while the rope flies out, then goes up over the crowd tumbling (`LASSO_PEAK` at the top)
  const LASSO_PEAK = 30, SPIN_LIFT = 8, ROPE = ['#3a2412', '#b8925a', '#dcbc84'];
  function lassoLift(a) {
    const L = a.lasso;
    if (L.ph === 'pull') return Math.round(Math.sin(L.t * 50) * (L.t > L.pull * 0.6 ? 1 : 0));
    if (L.ph === 'spin') return SPIN_LIFT + Math.round(Math.sin(L.t * 30));   // Табунщик swings it round at head height
    const k = Math.min(1, L.t / L.air);
    return Math.round(LASSO_PEAK * 4 * k * (1 - k));
  }
  // a hemp rope along a sagging curve, a dark line under a pale one; `loop`: an open noose at its end
  function ropeCurve(x0, y0, cx, cy, x1, y1, loop) {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.2));
    for (let pass = 0; pass < 2; pass++) {
      l.fillStyle = pass ? ROPE[1] : ROPE[0];
      for (let i = 0; i <= n; i++) {
        const k = i / n, q = 1 - k, x = q * q * x0 + 2 * q * k * cx + k * k * x1, y = q * q * y0 + 2 * q * k * cy + k * k * y1;
        l.fillRect(Math.round(x), Math.round(y) + (pass ? 0 : 1), 1, 1);
      }
    }
    if (loop) {
      const [rx, ry] = loop;
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < 24; i++) {
          const a = i / 24 * Math.PI * 2, x = Math.round(x1 + Math.cos(a) * rx), y = Math.round(y1 + ry + Math.sin(a) * ry);
          l.fillStyle = pass ? (Math.sin(a) < 0 ? ROPE[2] : ROPE[1]) : ROPE[0];
          l.fillRect(x, y + (pass ? 0 : 1), 1, 1);
        }
      }
    }
  }
  // the rope from his hand: flying out to the foe with the noose open, then taut as he swings it up, let go a third of
  // the way through the throw
  function drawLassos(s, X, Y) {
    const h = s.hero, hx = X(h.x) + (h.facing || 1) * 5, hy = Y(h.y) + 1 - heroUp(s);
    for (const e of s.enemies) {
      const L = e.lasso;
      if (!L || e.dead) continue;
      const es = SP[ENEMIES[e.type].sprite][0], ex = X(e.x), ey = Y(e.y) - lassoLift(e) - Math.round(es.h * 0.2);
      if (L.ph === 'pull') {
        const k = Math.min(1, L.t / L.pull), tx = hx + (ex - hx) * k, ty = hy + (ey - 3 - hy) * k;
        ropeCurve(hx, hy, (hx + tx) / 2, (hy + ty) / 2 + 5 * (1 - k), tx, ty, [4, 2]);
      } else if (L.ph === 'spin') {   // Табунщик: round him on a taut rope from his raised hand, a ring of dust behind it
        const k = Math.min(1, L.t / L.spin), rr = Math.hypot(e.x - h.x, e.y - h.y);
        l.fillStyle = '#f4ead2';
        for (let j = 1; j <= 8; j++) {
          const q = k - j * 0.035;
          if (q <= 0) break;
          const a = L.a + L.dir * q * Math.PI * 2, px = Math.round(X(h.x + Math.cos(a) * rr)), py = Math.round(Y(h.y + Math.sin(a) * rr) - SPIN_LIFT);
          l.globalAlpha = 0.75 - j * 0.08; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
        }
        l.globalAlpha = 1;
        ropeCurve(hx, hy - 4, (hx + ex) / 2, (hy - 4 + ey) / 2 - 2, ex, ey - 2, null);
        spr(ENEMIES[e.type].sprite, 0, ex, Y(e.y) - lassoLift(e), Math.floor(L.t * 12) % 2 === 0, e.flash > 0);
      } else {   // over the crowd: a streak of dust along its arc behind it, and the foe itself drawn on top, tumbling
        const k = Math.min(1, L.t / L.air);
        l.fillStyle = '#efe4c8';
        for (let j = 1; j <= 3; j++) {
          const q = k - j * 0.08;
          if (q <= 0) break;
          const px = Math.round(X(L.x0 + (L.x1 - L.x0) * q)), py = Math.round(Y(L.y0 + (L.y1 - L.y0) * q) - LASSO_PEAK * 4 * q * (1 - q));
          l.globalAlpha = 0.55 - j * 0.14; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
        }
        l.globalAlpha = 1;
        spr(ENEMIES[e.type].sprite, 0, ex, Y(e.y) - lassoLift(e), Math.floor(L.t * 12) % 2 === 0, e.flash > 0);
        if (k > 0.35) continue;
        l.globalAlpha = k < 0.2 ? 1 : 1 - (k - 0.2) / 0.15;
        ropeCurve(hx, hy, (hx + ex) / 2, (hy + ey) / 2 - 3, ex, ey - 2, [3, 1.5]);
        l.globalAlpha = 1;
      }
    }
  }
  // Застывший миг: while the foes' time stands all but still, a cold veil thickens toward the screen's edges, and over the
  // hero's head a ring of 16 beads shows how much of it is left
  function drawStasis(s, X, Y) {
    const C = CONFIG.hero.stasis, k = Math.max(0, Math.min(1, (s.t - s.stasisAt) / C.fade, s.stasisT / C.fade));
    if (k <= 0) return;
    l.fillStyle = '#b8d6f8';
    l.globalAlpha = 0.08 * k; l.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) {
      const t = Math.round((5 - i) * Math.min(W, H) * 0.035);
      l.globalAlpha = 0.06 * k;
      l.fillRect(0, 0, W, t); l.fillRect(0, H - t, W, t); l.fillRect(0, t, t, H - 2 * t); l.fillRect(W - t, t, t, H - 2 * t);
    }
    const h = s.hero, cx = X(h.x), cy = Y(h.y) - 34 - heroUp(s), n = 16, lit = Math.ceil(n * s.stasisT / (s.stasisDur || 1));
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i / n * Math.PI * 2;
      l.globalAlpha = k; l.fillStyle = i < lit ? '#e6f4ff' : '#4a6a90';
      l.fillRect(Math.round(cx + Math.cos(a) * 7), Math.round(cy + Math.sin(a) * 7), 1, 1);
    }
    l.fillStyle = '#e6f4ff'; l.fillRect(Math.round(cx), Math.round(cy) - 4, 1, 4);   // a clock hand standing at noon
    l.globalAlpha = 1;
  }
  // Ловчий аркан: a foe lying bound where it fell: turns of rope round its middle, the knot on top
  function boundCoils(cx, cy, w, hh) {
    const x0 = Math.round(cx - w * 0.42), x1 = Math.round(cx + w * 0.42);
    for (let i = 0; i < 3; i++) {
      const y = Math.round(cy - hh * 0.15 + i * 3);
      l.fillStyle = ROPE[0]; l.fillRect(x0, y + 1, x1 - x0 + 1, 1);
      l.fillStyle = ROPE[1]; l.fillRect(x0, y, x1 - x0 + 1, 1);
      l.fillStyle = ROPE[2]; l.fillRect(x0 + 1 + i, y, 2, 1);
    }
    l.fillStyle = ROPE[0]; l.fillRect(Math.round(cx) - 1, Math.round(cy - hh * 0.15) - 2, 3, 2);
    l.fillStyle = ROPE[2]; l.fillRect(Math.round(cx), Math.round(cy - hh * 0.15) - 2, 1, 1);
  }
  function drawBubbles(s, X, Y) {
    for (const b of s.bubbles) {
      if (b.dead) continue;
      const a = Math.min(1, b.t / 0.12) * Math.min(1, (b.life - b.t) / 0.3), rr = Math.max(2, Math.round(b.r * PPU * 0.8 * (0.6 + 0.4 * Math.min(1, b.t / 0.12))));
      const cx = X(b.x) + Math.round(Math.sin(b.t * 5 + b.seed) * 2), cy = Y(b.y) - 7 + Math.round(Math.sin(b.t * 3.3 + b.seed) * 1.5);
      l.globalAlpha = 0.35 * a; shadow(X(b.x), Y(b.y) + 2, rr * 1.4); l.globalAlpha = 1;
      bubbleBall(cx, cy, rr, a, b.seed);
    }
    for (const e of s.enemies) {
      if (e.dead || !e.bub) continue;
      const B = e.bub, sz = SP[ENEMIES[e.type].sprite][0], late = B.hold - B.ht < 0.3 && Math.floor(s.t * 20) % 2 === 0;
      const rr = Math.round(Math.max(sz.w, sz.h) / 2 + 2) - (B.tick - B.tk < 0.08 ? 1 : 0);
      bubbleBall(X(e.x), Y(e.y) - bubLift(e), rr, late ? 0.55 : 1, B.seed);
    }
  }
  function drawKites(s, X, Y) {
    const h = s.hero, reel = (HEROES[s.heroId] || {}).sprite === 'flyer', hx = X(h.x) + (h.facing < 0 ? -1 : 1) * (reel ? 8 : 4), hy = Y(h.y) - (reel ? 4 : 1) - heroUp(s);   // Летунья holds it from her reel
    for (const w of s.weapons) {
      if (!w.kites || WEAPONS[w.id].kind !== 'kite') continue;
      const dragon = !!WEAPONS[w.id].evolved, lift = 6;
      w.kites.forEach((k, i) => {
        const kx = X(k.x), gy = Y(k.y), ky = gy - lift;
        let ux = kx - hx, uy = ky - hy; const ud = Math.hypot(ux, uy) || 1; ux /= ud; uy /= ud;
        l.globalAlpha = 0.6; shadow(kx, gy + 6, 8); l.globalAlpha = 1;
        const sag = h.moving ? 1 : 3, n = Math.max(2, Math.round(ud));
        for (let pass = 0; pass < 2; pass++) {   // the string, pixel by pixel
          l.fillStyle = pass ? (dragon ? '#ffd27a' : '#f4ecd8') : 'rgba(20,12,24,0.5)';
          l.globalAlpha = pass ? 0.9 : 1;
          for (let j = 1; j < n; j++) {
            const q = j / n, x = hx + (kx - hx) * q, y = hy + (ky - hy) * q + Math.sin(q * Math.PI) * sag;
            l.fillRect(Math.round(x), Math.round(y) + (pass ? 0 : 1), 1, 1);
          }
        }
        l.globalAlpha = 1;
        const px = -uy, py = ux, seg = dragon ? 11 : 9;   // the tail, from the kite's foot on downwind
        for (let j = 0; j < seg; j++) {
          const d = 6 + j * (dragon ? 2.6 : 2.4), wig = Math.sin(s.t * 9 - j * 0.9 + i * 2) * (0.5 + j * 0.25);
          const x = Math.round(kx + ux * d + px * wig), y = Math.round(ky + 3 + uy * d + py * wig);
          if (dragon) {
            const r = j < 3 ? 2 : j < 7 ? 1.5 : 1;
            l.fillStyle = '#5a0e14'; l.fillRect(x - Math.ceil(r), y - Math.ceil(r) + 1, Math.ceil(r) * 2, Math.ceil(r) * 2);
            l.fillStyle = j % 2 ? '#e0423e' : '#a8202a'; l.fillRect(x - Math.floor(r), y - Math.floor(r), Math.max(1, Math.floor(r) * 2), Math.max(1, Math.floor(r) * 2));
            if (j % 2 === 0) { l.fillStyle = '#ffe48a'; l.fillRect(x, y - 1, 1, 1); }
          } else {
            l.fillStyle = '#2a1a10'; l.fillRect(x, y, 1, 1);
            if (j % 2 === 1) {   // a bow: two little wings of cloth either side of the knot
              l.fillStyle = j % 4 === 1 ? '#ff5a4a' : '#5a8eff';
              for (const g of [-1, 1]) l.fillRect(Math.round(x + px * g * 1.6) - (px * g < 0 ? 1 : 0), Math.round(y + py * g * 1.6) - (py * g < 0 ? 1 : 0), 2, 2);
              l.fillStyle = '#1a0e08'; l.fillRect(x, y, 1, 1);
            }
          }
        }
        spr(dragon ? 'dragonKite' : 'kite', Math.floor(s.t * 7 + i * 1.3) % 3, kx, ky);
      });
    }
  }
  function drawRavens(s, X, Y) {
    for (const w of s.weapons) {
      if (!w.ravens || WEAPONS[w.id].kind !== 'raven') continue;
      const name = w.id === 'seers' ? 'seer' : 'raven';
      w.ravens.forEach((r, i) => {
        const sx = X(r.x), gy = Y(r.y), sy = Math.round(gy - r.z * PPU * 0.6);
        if (sx < -20 || sy < -30 || sx > W + 20 || gy > H + 20) return;
        l.globalAlpha = Math.max(0.35, 1 - r.z / 30); shadow(sx, gy + 5, 8); l.globalAlpha = 1;
        const dive = r.mode === 'dive';
        if (dive && r.ux !== undefined) for (let k = 1; k <= 3; k++) {   // the streak of the dive
          l.globalAlpha = 0.4 - k * 0.1; l.fillStyle = '#1a1626';
          l.fillRect(Math.round(sx - r.ux * k * 4) - 1, Math.round(sy - r.uy * k * 4), 3, 1);
        }
        l.globalAlpha = 1;
        spr(name, dive ? 3 : Math.floor(s.t * 11 + i * 1.3) % 3, sx, sy, r.face < 0);
      });
    }
  }
  // Болотный морок: a pale murk over the field with a clear ring round the hero as wide as the foes' sight there (it
  // closes in as the murk thickens), and slow banks of it rolling through; under the night
  function drawMurk(s, X, Y, camX, camY) {
    const M = s.murk, k = M.k;
    if (k <= 0.01) return;
    const hx = X(s.hero.x), hy = Y(s.hero.y) - 4, R = Math.min(M.sight * PPU, (W + H) * 2), A = 0.66 * k;
    const g = l.createRadialGradient(hx, hy, R * 0.62, hx, hy, R * 1.18);
    g.addColorStop(0, 'rgba(214,228,220,0)'); g.addColorStop(0.45, `rgba(208,224,216,${(A * 0.45).toFixed(3)})`); g.addColorStop(1, `rgba(200,218,210,${A.toFixed(3)})`);
    l.fillStyle = g; l.fillRect(0, 0, W, H);
    if (!mistPuff) return;   // (drawMist makes it: the murk lies only over maps with mist)
    const P = 110, dx = s.t * 16, oy = Math.sin(s.t * 0.3) * 8;
    for (let cx = Math.floor((camX - dx) / P) - 1; cx <= Math.floor((camX - dx + W) / P) + 1; cx++)
      for (let cy = Math.floor(camY / P) - 1; cy <= Math.floor((camY + H) / P) + 1; cy++) {
        const r = hash(cx * 7 + 3, cy * 5 + 17);
        if (r > 0.7) continue;
        const sc = 1.2 + r * 1.8, w = 128 * sc, hh = 64 * sc;
        const px = cx * P + hash(cx + 4, cy + 9) * P + dx - camX, py = cy * P + hash(cx + 2, cy + 31) * P + oy - camY;
        const far = Math.max(0, Math.min(1, (Math.hypot(px - hx, py - hy) - R * 0.5) / (R * 0.6)));   // the banks keep off the clear ring
        if (far <= 0) continue;
        l.globalAlpha = (0.12 + r * 0.22) * k * far;
        l.drawImage(mistPuff, Math.round(px - w / 2), Math.round(py - hh / 2), Math.round(w), Math.round(hh));
      }
    l.globalAlpha = 1;
  }
  // Болотный морок: a «?» rises over a foe that has just lost the hero, a red «!» jumps over one that finds him again
  // (bold glyphs with a dark rim, made once, so they read on the pale murk and in the night)
  const MURK_GLYPH = { q: ['.####.', '##..##', '...##.', '..##..', '......', '..##..'], x: ['##', '##', '##', '##', '..', '##'] };
  const murkGlyphs = {};
  function murkGlyph(k, color) {
    if (murkGlyphs[k]) return murkGlyphs[k];
    const rows = MURK_GLYPH[k], w = rows[0].length + 2, h = rows.length + 2, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#16201c';
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') x.fillRect(i, j, 3, 3); }));
    x.fillStyle = color;
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') x.fillRect(i + 1, j + 1, 1, 1); }));
    return (murkGlyphs[k] = c);
  }
  function drawMurkMarks(s, X, Y) {
    for (const e of s.enemies) {
      if (e.dead) continue;
      const lost = e.lost && s.t - e.lostAt < 1.6, found = !e.lost && e.foundAt !== undefined && s.t - e.foundAt < 0.8;
      if (!lost && !found) continue;
      const sx = X(e.x), sy = Y(e.y);
      if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 40) continue;
      const d = ENEMIES[e.type], sp = SP[e.spr || d.sprite], hh = sp ? sp[0].h : 12, top0 = sy - hh / 2 - 11 - (e.vet ? e.vet * 3 + 2 : 0);
      if (lost) {
        const q = (s.t - e.lostAt) / 1.6, g = murkGlyph('q', '#f2faf4');
        l.globalAlpha = q < 0.15 ? q / 0.15 : Math.min(1, (1 - q) * 2.5);
        l.drawImage(g, Math.round(sx - g.width / 2), Math.round(top0 - q * 5));
      } else {
        const q = (s.t - e.foundAt) / 0.8, g = murkGlyph('x', '#ff5a3a');
        l.globalAlpha = Math.min(1, (1 - q) * 3);
        l.drawImage(g, Math.round(sx - g.width / 2), Math.round(top0 - Math.sin(Math.min(1, q * 3) * Math.PI) * 4));
      }
      l.globalAlpha = 1;
    }
  }

  // Погода и живность (look.ambient / look.glowLife): small life over the field. `drawAmbient` runs over the actors
  // and under the night, so the dark covers it like everything else; `drawGlowLife` runs after the night and glows.
  const wrap = (a, m) => ((a % m) + m) % m;
  let windAcc = 0;   // how far the blizzard has carried the falling snow, in pixels
  // rising embers of the ash wastes, shared by the day pass and the glowing night pass
  function emberAt(i, t, camX, camY) {
    const sp = 10 + (i % 4) * 4, x = wrap(hash(i, 41) * 1531 + Math.sin(t * 1.3 + i) * 5 - camX, W + 10) - 5;
    return [x, wrap(hash(i, 43) * 1297 - t * sp - camY, H + 20) - 10, 0.4 + 0.6 * Math.max(0, Math.sin(t * 5 + i * 1.7))];
  }
  function drawAmbient(kind, t, camX, camY) {
    if (kind === 'snow') {   // two layers of flakes, the near one bigger and faster, both swaying
      for (let i = 0; i < 72; i++) {
        const near = i % 3 === 0, par = near ? 1.2 : 0.75;
        const x = wrap(hash(i, 3) * 977 + t * (near ? 9 : 5) + windAcc * (near ? 1.3 : 0.8) + Math.sin(t * 0.9 + i) * 3 - camX * par, W + 8) - 4;
        const y = wrap(hash(i, 7) * 911 + t * (near ? 26 : 14) - camY * par, H + 8) - 4;
        l.fillStyle = near ? 'rgba(255,255,255,0.85)' : 'rgba(228,238,255,0.55)';
        l.fillRect(Math.round(x), Math.round(y), near ? 2 : 1, near ? 2 : 1);
      }
    } else if (kind === 'leaves') {   // a few leaves tumbling down across the forest
      for (let i = 0; i < 16; i++) {
        const x = Math.round(wrap(hash(i, 11) * 1409 + t * 11 + Math.sin(t * 1.6 + i * 2) * 7 - camX, W + 40) - 20);
        const y = Math.round(wrap(hash(i, 13) * 1213 + t * 16 - camY, H + 40) - 20);
        const ph = Math.sin(t * 3.2 + i * 3);   // the leaf turns as it falls: broad, edge-on, broad the other way
        l.fillStyle = 'rgba(14,30,16,0.28)'; l.fillRect(x, y + 12, 4, 1);   // its shadow on the grass below
        spr(i % 3 ? 'leafG' : 'leafO', ph > 0.35 ? 0 : ph > -0.35 ? 1 : 2, x, y, Math.sin(t * 0.7 + i) > 0);
      }
    } else if (kind === 'embers') {   // sparks rising off the ash, and grey flakes settling
      for (let i = 0; i < 36; i++) {
        const [x, y, a] = emberAt(i, t, camX, camY);
        l.fillStyle = i % 3 ? `rgba(255,150,50,${(0.85 * a).toFixed(3)})` : `rgba(255,232,150,${a.toFixed(3)})`;
        l.fillRect(Math.round(x), Math.round(y), 1 + (i % 5 === 0), 1 + (i % 5 === 0));
      }
      for (let i = 0; i < 16; i++) {
        const x = wrap(hash(i, 17) * 997 + t * 4 + Math.sin(t * 0.7 + i) * 4 - camX * 0.9, W + 8) - 4;
        const y = wrap(hash(i, 19) * 887 + t * 9 - camY * 0.9, H + 8) - 4;
        l.fillStyle = 'rgba(160,145,140,0.6)'; l.fillRect(Math.round(x), Math.round(y), 1 + (i % 2), 1);
      }
    } else if (kind === 'dust') {   // rock dust sifting down from the roof of the mines, drifting slowly
      for (let i = 0; i < 30; i++) {
        const x = wrap(hash(i, 47) * 1153 + Math.sin(t * 0.5 + i) * 6 + t * 2 - camX, W + 10) - 5;
        const y = wrap(hash(i, 53) * 1061 + t * (4 + (i % 3) * 2) - camY, H + 10) - 5;
        l.fillStyle = i % 5 ? 'rgba(190,180,210,0.45)' : 'rgba(225,215,245,0.7)';
        l.fillRect(Math.round(x), Math.round(y), 1, 1 + (i % 5 === 0));
      }
    } else if (kind === 'sand') {   // grains of sand skimming low along the ground on the wind, now and then a long streak
      for (let i = 0; i < 40; i++) {
        const sp = 30 + (i % 4) * 12, x = wrap(hash(i, 61) * 1297 + t * sp - camX, W + 30) - 15;
        const y = wrap(hash(i, 67) * 1129 + Math.sin(t * 2 + i) * 2 - camY, H + 10) - 5;
        l.fillStyle = i % 3 ? 'rgba(240,214,160,0.55)' : 'rgba(255,240,200,0.8)';
        l.fillRect(Math.round(x), Math.round(y), i % 7 === 0 ? 6 : 1 + (i % 2), 1);
      }
    } else if (kind === 'chaff') {   // the field: chaff and husks blown along on the wind in gusts, now and then a loose ear tumbling past
      const gust = 1 + 0.6 * Math.max(0, Math.sin(t * 0.45));
      for (let i = 0; i < 34; i++) {
        const x = wrap(hash(i, 81) * 1373 + t * (18 + (i % 4) * 7) * gust + Math.sin(t * 1.7 + i) * 4 - camX, W + 20) - 10;
        const y = wrap(hash(i, 83) * 1187 + Math.sin(t * 2.3 + i * 1.3) * 4 + t * 3 - camY, H + 10) - 5;
        l.fillStyle = i % 3 ? 'rgba(232,200,120,0.6)' : 'rgba(255,236,170,0.85)';
        l.fillRect(Math.round(x), Math.round(y), i % 4 === 0 ? 2 : 1, 1);
      }
      for (let i = 0; i < 4; i++) {   // the ear turns end over end as it goes
        const x = Math.round(wrap(hash(i, 87) * 1511 + t * 24 * gust - camX, W + 40) - 20), y = Math.round(wrap(hash(i, 89) * 1301 + Math.sin(t * 2 + i) * 6 + t * 2 - camY, H + 40) - 20);
        l.fillStyle = 'rgba(214,176,84,0.9)';
        if (Math.floor(t * 6 + i * 2) % 2) l.fillRect(x - 2, y, 5, 1); else l.fillRect(x, y - 2, 1, 5);
        l.fillStyle = 'rgba(150,110,46,0.9)'; l.fillRect(x, y, 1, 1);
      }
    } else if (kind === 'thistle') {   // the fallen outpost: thistle down drifting over the ruins, now and then a crow's feather spinning down
      for (let i = 0; i < 28; i++) {
        const x = Math.round(wrap(hash(i, 71) * 1291 + t * (7 + (i % 3) * 3) + Math.sin(t * 0.7 + i * 1.9) * 10 - camX, W + 12) - 6);
        const y = Math.round(wrap(hash(i, 73) * 1171 + Math.sin(t * 1.1 + i) * 5 + t * 1.5 - camY, H + 12) - 6);
        const big = i % 3 === 0;
        l.fillStyle = 'rgba(30,28,24,0.22)'; l.fillRect(x - 1, y + 9, 3, 1);   // a faint shadow on the ground below
        l.fillStyle = 'rgba(96,82,64,0.85)'; l.fillRect(x, y + 2, 1, big ? 2 : 1);   // the seed hanging under its tuft
        l.fillStyle = 'rgba(250,246,232,0.7)';
        l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);
        if (big) {   // a full head of down: a soft round tuft
          l.fillStyle = 'rgba(250,246,232,0.38)';
          l.fillRect(x - 2, y - 1, 5, 1); l.fillRect(x - 2, y + 1, 5, 1); l.fillRect(x - 1, y - 2, 3, 1); l.fillRect(x - 3, y, 1, 1); l.fillRect(x + 3, y, 1, 1);
        }
        l.fillStyle = 'rgba(255,255,250,0.95)'; l.fillRect(x, y, 1, 1);
      }
      for (let i = 0; i < 5; i++) {   // a feather sways from side to side as it falls, tipping one way then the other
        const sw = Math.sin(t * 1.4 + i * 2.3), x = Math.round(wrap(hash(i, 79) * 1433 + t * 3 + sw * 14 - camX, W + 40) - 20);
        const y = Math.round(wrap(hash(i, 83) * 1259 + t * (9 + i % 2 * 3) - Math.abs(sw) * 3 - camY, H + 40) - 20);
        const a = 0.35 + sw * 0.9, dx = Math.cos(a), dy = Math.sin(a);
        l.fillStyle = 'rgba(20,18,26,0.25)'; l.fillRect(x - 2, y + 14, 5, 1);   // its shadow on the flagstones below
        for (let j = -4; j <= 4; j++) {
          l.fillStyle = j === 4 ? '#8a8498' : j > 1 ? '#3e3a4a' : '#1e1b26';   // dark vane, a paler quill end
          l.fillRect(Math.round(x + dx * j), Math.round(y + dy * j), 1, 1);
          if (j > -4 && j < 3) { l.fillStyle = j < 0 ? '#2a2634' : '#34303f'; l.fillRect(Math.round(x + dx * j - dy), Math.round(y + dy * j + dx), 1, 1); }
          if (j === -1) { l.fillStyle = '#5a5468'; l.fillRect(Math.round(x + dx * j + dy), Math.round(y + dy * j - dx), 1, 1); }   // a sheen on the vane
        }
      }
    } else if (kind === 'spores') {   // pale spores drifting low over the marsh
      for (let i = 0; i < 34; i++) {
        const x = wrap(hash(i, 23) * 1187 + t * 6 + Math.sin(t * 0.6 + i) * 9 - camX, W + 10) - 5;
        const y = wrap(hash(i, 29) * 1033 + Math.sin(t * 0.8 + i * 1.3) * 6 - t * 2 - camY, H + 10) - 5;
        l.fillStyle = i % 4 ? 'rgba(232,240,190,0.55)' : 'rgba(250,255,220,0.8)';
        l.fillRect(Math.round(x), Math.round(y), 1 + (i % 4 === 0), 1 + (i % 4 === 0));
      }
    }
  }
  // fireflies in the forest, will-o'-the-wisps over the marsh, embers in the ash: they glow as dusk deepens (k)
  function moth(x, y, t, i, a) {   // a pale moth: wings open and shut quickly, a soft glow where the light catches it
    glow(x, y, 6, 'rgba(255,236,190,A)', 0.35 * a);
    const rx = Math.round(x), ry = Math.round(y), open = Math.floor(t * 20 + i * 3) % 2 === 0;
    l.fillStyle = `rgba(255,246,220,${a.toFixed(3)})`;
    if (open) { l.fillRect(rx - 2, ry, 2, 1); l.fillRect(rx + 1, ry, 2, 1); l.fillRect(rx - 1, ry - 1, 1, 1); l.fillRect(rx + 1, ry - 1, 1, 1); }
    else { l.fillRect(rx - 1, ry - 1, 1, 2); l.fillRect(rx + 1, ry - 1, 1, 2); }
    l.fillStyle = `rgba(150,130,110,${a.toFixed(3)})`; l.fillRect(rx, ry - 1, 1, 2);   // the body
  }
  function drawGlowLife(kind, t, camX, camY, k, props) {
    l.globalCompositeOperation = 'lighter';
    if (kind === 'moths') {   // the fallen outpost at night: moths swarm round every burning brazier, a few flit between the columns
      for (const p of props || []) {
        if (p.dead) continue;
        const fx = p.x * PPU - camX, fy = p.y * PPU - camY - 13;
        if (fx < -30 || fy < -30 || fx > W + 30 || fy > H + 30) continue;
        for (let i = 0; i < 4; i++) {   // erratic loops round the flame, now close, now wide
          const ph = (p.seed || 0) * 20 + i * 1.7, a = t * (2.1 + i * 0.37) + Math.sin(t * 4.3 + ph) * 0.9 + ph;
          const r = 9 + 5 * Math.sin(t * 2.9 + ph * 2) + (i % 2) * 3;
          moth(fx + Math.cos(a) * r, fy + Math.sin(a) * r * 0.7 + Math.sin(t * 7 + ph) * 1.5, t, i + ph, k);
        }
      }
      const P = 130;
      for (let cx = Math.floor(camX / P) - 1; cx <= Math.floor((camX + W) / P) + 1; cx++)
        for (let cy = Math.floor(camY / P) - 1; cy <= Math.floor((camY + H) / P) + 1; cy++) {
          const r = hash(cx * 11 + 7, cy * 13 + 3);
          if (r > 0.45) continue;
          const ph = r * 60, x = cx * P + hash(cx, cy + 59) * P + Math.sin(t * 0.9 + ph) * 16 + Math.sin(t * 2.7 + ph * 2) * 4 - camX;
          const y = cy * P + hash(cx + 61, cy) * P + Math.sin(t * 1.8 + ph) * 7 + Math.cos(t * 3.3 + ph) * 3 - camY;
          if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
          moth(x, y, t, ph, 0.7 * k);
        }
    } else if (kind === 'embers') {
      for (let i = 0; i < 36; i++) { const [x, y, a] = emberAt(i, t, camX, camY); glow(x, y, 5, 'rgba(255,140,40,A)', 0.7 * a * k); }
    } else if (kind === 'scarabs') {   // glow-beetles crawling over the cooling sand in straight slow lines, turning now and then
      const P = 110;
      for (let cx = Math.floor(camX / P) - 1; cx <= Math.floor((camX + W) / P) + 1; cx++)
        for (let cy = Math.floor(camY / P) - 1; cy <= Math.floor((camY + H) / P) + 1; cy++) {
          const r = hash(cx * 3 + 5, cy * 7 + 2);
          if (r > 0.55) continue;
          const leg = Math.floor(t / 6 + r * 9), q = (t / 6 + r * 9) % 1, a0 = hash(cx + leg, cy) * 6.28, a1 = hash(cx + leg + 1, cy) * 6.28;
          const bx = cx * P + hash(cx, cy + 41) * P, by = cy * P + hash(cx + 43, cy) * P;   // they wander round a home spot
          const x = bx + Math.cos(a0) * 14 * (1 - q) + Math.cos(a1) * 14 * q - camX, y = by + Math.sin(a0) * 8 * (1 - q) + Math.sin(a1) * 8 * q - camY;
          if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
          const a = (0.55 + 0.45 * Math.sin(t * 1.3 + r * 30)) * k;
          glow(x, y, 7, 'rgba(90,255,210,A)', 0.5 * a);
          l.fillStyle = `rgba(200,255,240,${a.toFixed(3)})`; l.fillRect(Math.round(x), Math.round(y), 2, 1);
        }
    } else if (kind === 'ryegleam') {   // the field at night: ears of rye catch the moon, and the wind runs a slow wave of shimmer through them
      const P = 46;
      for (let cx = Math.floor(camX / P) - 1; cx <= Math.floor((camX + W) / P) + 1; cx++)
        for (let cy = Math.floor(camY / P) - 1; cy <= Math.floor((camY + H) / P) + 1; cy++) {
          const r = hash(cx * 9 + 4, cy * 11 + 6);
          if (r > 0.7) continue;
          const x = cx * P + hash(cx, cy + 71) * P - camX, y = cy * P + hash(cx + 73, cy) * P - camY;
          if (x < -8 || y < -8 || x > W + 8 || y > H + 8) continue;
          const b = Math.max(0, Math.sin(t * 1.2 - (cx + cy * 0.4) * P * 0.02 + r * 2)), a = b * b * k;
          if (a < 0.03) continue;
          glow(x, y, 6, 'rgba(255,230,150,A)', 0.45 * a);
          l.fillStyle = `rgba(255,246,210,${(0.9 * a).toFixed(3)})`; l.fillRect(Math.round(x), Math.round(y) - 1, 1, 2);
        }
    } else if (kind === 'glints') {   // the crystals in the walls catch the dark: violet glints that flare and fade
      const P = 70;
      for (let cx = Math.floor(camX / P) - 1; cx <= Math.floor((camX + W) / P) + 1; cx++)
        for (let cy = Math.floor(camY / P) - 1; cy <= Math.floor((camY + H) / P) + 1; cy++) {
          const r = hash(cx * 5 + 1, cy * 3 + 7);
          if (r > 0.6) continue;
          const x = cx * P + hash(cx, cy + 13) * P - camX, y = cy * P + hash(cx + 29, cy) * P - camY;
          if (x < -8 || y < -8 || x > W + 8 || y > H + 8) continue;
          const b = Math.max(0, Math.sin(t * (0.9 + r) + r * 50)), a = b * b * b * k;
          if (a < 0.02) continue;
          glow(x, y, 10, 'rgba(170,120,255,A)', 0.9 * a);
          const rx = Math.round(x), ry = Math.round(y), arm = a > 0.5 ? 2 : 1;   // a bright glint throws a longer star
          l.fillStyle = `rgba(240,230,255,${a.toFixed(3)})`; l.fillRect(rx, ry - arm, 1, arm * 2 + 1); l.fillRect(rx - arm, ry, arm * 2 + 1, 1);
        }
    } else {
      const wisp = kind === 'marshlights', P = wisp ? 170 : 95;
      for (let cx = Math.floor(camX / P) - 1; cx <= Math.floor((camX + W) / P) + 1; cx++)
        for (let cy = Math.floor(camY / P) - 1; cy <= Math.floor((camY + H) / P) + 1; cy++) {
          const r = hash(cx * 7 + 3, cy * 5 + 9);
          if (r > (wisp ? 0.5 : 0.85)) continue;
          const ph = r * 40, sx = wisp ? 0.35 : 0.9;
          const x = cx * P + hash(cx, cy + 31) * P + Math.sin(t * sx + ph) * (wisp ? 18 : 12) - camX;
          const y = cy * P + hash(cx + 17, cy) * P + Math.cos(t * sx * 1.3 + ph) * (wisp ? 6 : 9) - camY;
          if (x < -12 || y < -12 || x > W + 12 || y > H + 12) continue;
          const b = 0.5 + 0.5 * Math.sin(t * (wisp ? 0.8 : 1.9) + ph * 3), a = (0.2 + 0.8 * b * b) * k;   // a slow pulse
          if (wisp) { glow(x, y, 14, 'rgba(140,255,190,A)', 0.5 * a); glow(x, y, 4, 'rgba(220,255,230,A)', a); }
          else { glow(x, y, 9, 'rgba(200,255,110,A)', 0.55 * a); l.fillStyle = `rgba(250,255,200,${a.toFixed(3)})`; l.fillRect(Math.round(x), Math.round(y), 2, 1); }
        }
    }
    l.globalCompositeOperation = 'source-over';
  }

  // Корнехват's sprung roots: thick gnarled roots arch from the ring up over its middle and sink back (up 0..1);
  // `near` draws the ones on the near side of the ring, the rest are drawn before the actors
  function rootArches(z, cx, cy, R, up, near) {
    const hgt = 24 * Math.sin(Math.PI * Math.min(1, up * 1.6));
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283 + z.seed * 3;
      if ((Math.sin(a) >= 0) !== near) continue;
      const bx = cx + Math.cos(a) * R, by = cy + Math.sin(a) * R * 0.6;
      for (const [ink, grow] of [['#1a1008', 1], [null, 0]]) {
        for (let j = 0; j <= 9; j++) {
          const q = j / 9, x = bx + (cx - bx) * q * 0.75, y = by + (cy - by) * q * 0.75 - Math.sin(Math.PI * q * 0.85) * hgt;
          const w = (j < 3 ? 3 : j < 7 ? 2 : 1) + grow;
          l.fillStyle = ink || (j < 3 ? '#40261a' : j < 7 ? '#64402a' : '#8c6040');
          l.fillRect(Math.round(x) - (grow ? 1 : 0), Math.round(y) - (grow ? 1 : 0), w, 2 + grow);
        }
      }
      if (i % 3 === 0) { l.fillStyle = '#3a8a48'; l.fillRect(Math.round(bx + (cx - bx) * 0.4) + 2, Math.round(by + (cy - by) * 0.4 - Math.sin(Math.PI * 0.4) * hgt) - 1, 2, 1); }   // a leaf on a root
    }
  }
  // Пустынный гриф: how high it flies, in render pixels: up in the sky and hanging over its lane, down along its dive
  // (it reaches the sand a third of the way and skims it), climbing back as it rises
  // Элита-метательница: how high its foe is: lifted over its head (`HURL_PEAK` higher at the top of the throw), coming down
  const HURL_PEAK = 26;
  function hurlLift(a, sz) {
    const T = CONFIG.elite.traits.hurler, Q = a.hurl, es = SP[ENEMIES[Q.type].sprite][0], hold = Math.round(es.h * (es.w > 24 ? 1.5 : 2) * 0.5 + 4 + sz.h * 0.45);
    if (Q.ph === 'lift') return Math.round(hold * Math.min(1, Q.t / 0.15) + Math.sin(Q.t * 40) * (Q.t > 0.15 ? 1 : 0));
    const k = Math.min(1, Q.t / T.air);
    return Math.round(hold * (1 - k) + HURL_PEAK * 4 * k * (1 - k));
  }
  // Пугало (ENEMIES.*.gaze): how high it is in its hop (`a.hopP` 0..1 through a hop and the rest after it), and its frame:
  // 0 standing still, 1 crouched on its pole, 2 in the air, 3 landing
  function swimDip(a) { const C = CONFIG.thinice; return Math.max(0, Math.min(1, (C.swim - a.swimT) / 0.25, a.swimT / 0.4)); }   // Тонкий лёд: how far under, going down and coming out
  function crowLift(a, G) { const air = G.hop / (G.hop + G.rest); return a.hopP < air ? Math.round(Math.sin(Math.PI * a.hopP / air) * 6) : 0; }
  // Седая волчица: 0–3 trotting, 4–5 howling; her wolves run faster in the spring, and fidget crouched or stunned
  function packFrame(a, d, ice, t, fr) {
    if (d.howl) return a.state === 'howl' && !ice ? 4 + (a.stateT > d.howl.tell - 0.2 ? 0 : Math.floor(t * 7) % 2) : fr % 4;
    return !a.state ? fr : ice ? 0 : Math.floor(t * (a.state === 'ringrush' ? 16 : 5) + a.phase);
  }
  // Шальной ковёр (ENEMIES.carpet.rides): how high the carpet flies, how high one of its riders is, the carpet itself, the
  // place it will come down on, and the tame one on the ground
  function rugLift(a, K, t, ice) {
    const top = K.high * PPU, bob = ice ? 0 : Math.sin(t * 3 + a.phase) * 1.6;
    if (a.state === 'load') return 1 + (1 - a.stateT / K.load) * 2;
    if (a.state === 'fly') { const q = Math.min(1, (K.long - a.stateT) / K.up); return 3 + (top - 3) * q * (2 - q) + bob * q; }
    if (a.state === 'land') { const q = Math.min(1, Math.max(0, a.stateT) / K.down); return top * q * (2 - q) + bob * q; }
    return a.state === 'off' ? 0 : (a.state === 'seek' ? 4 : 9) + bob;
  }
  function riderLift(s, a) {
    const K = ENEMIES.carpet.rides;
    if (a.rideP === 'fall') { const q = 1 - a.rideT / K.drop; return Math.round((K.high * PPU + 6) * (1 - q * q)); }
    if (a.rideP === 'off') { const q = 1 - a.rideT / K.hop; return Math.round((1 - q) * 4 + Math.sin(Math.PI * q) * 9); }
    if (a.rideP === 'up') { const q = 1 - a.rideT / K.load, u = Math.max(0, Math.min(1, q * 1.6 - a.rideI * 0.2)); return Math.round(u * 6 + Math.sin(Math.PI * u) * 10); }
    const c = s.enemies.find(e => e.id === a.ride);
    return c ? Math.round(rugLift(c, K, s.t, s.freezeT > 0)) + 5 + (s.freezeT > 0 ? 0 : Math.round(Math.sin(s.t * 9 + a.rideI * 2.1) * 1.2)) : 0;
  }
  function drawCarpet(s, a, d, sx, sy, ice) {
    const K = d.rides, z = Math.round(rugLift(a, K, s.t, ice)), flat = a.state === 'load' || a.state === 'off', flip = a.cdx < 0, fast = a.state === 'fly' || a.state === 'land' || a.state === 'seek', gy = sy + 9;
    pxEllipse(l, sx, gy, Math.round(19 - z * 0.25), Math.max(2, Math.round(6 - z * 0.08)), `rgba(20,8,20,${(0.42 - z * 0.006).toFixed(3)})`);
    if (fast && !ice) {   // threads of gold trail off its fringe
      const v = Math.hypot(a.cdx, a.cdy) || 1, ux = a.state === 'land' ? a.landX - a.x : a.cdx, uy = a.state === 'land' ? a.landY - a.y : a.cdy, ul = Math.hypot(ux, uy) || v;
      for (let i = 0; i < 10; i++) {
        const q = (s.t * 2.6 + i / 10) % 1, x = Math.round(sx - ux / ul * (16 + q * 26) + (hash(i, 3) - 0.5) * 26), y = Math.round(sy + 6 - z - uy / ul * (6 + q * 26) + (hash(i, 5) - 0.5) * 10 + q * 5);
        l.globalAlpha = 0.85 * (1 - q); l.fillStyle = i % 3 ? '#ffd870' : '#fff6cc'; l.fillRect(x, y, q < 0.5 ? 2 : 1, 1);
      }
      l.globalAlpha = 1;
    }
    const jit = a.fearT > 0 && !ice && Math.floor(s.t * 20 + a.id) % 3 === 0 ? 1 : 0;
    spr('carpet', flat ? 6 : ice ? 0 : Math.floor(s.t * (fast ? 13 : 7) + a.phase), sx + jit, sy + 5 - z, flip, a.flash > 0 && !a.soft ? true : ice ? 'ice' : a.slowT > 0 && a.slowBy === 'ice' ? 'frost' : false);
    if (a.flash > 0 && a.soft) spr('carpet', flat ? 6 : Math.floor(s.t * (fast ? 13 : 7) + a.phase), sx, sy + 5 - z, flip, true, 0.4 * Math.min(1, a.flash / 0.1));
  }
  function rugMark(s, a, K, X, Y) {   // a red rug drawn in light on the sand, its lines closing in as the carpet comes down
    const cx = Math.round(X(a.landX)), cy = Math.round(Y(a.landY)) + 9, k = 1 - Math.max(0, a.stateT) / K.lock, hot = a.stateT < 0.32 && Math.floor(s.t * 16) % 2, w = 25, hh = 9, g = Math.round((1 - k) * 16);
    l.fillStyle = `rgba(170,20,30,${(0.12 + 0.22 * k).toFixed(3)})`; l.fillRect(cx - w, cy - hh, w * 2, hh * 2);
    for (const [o, col] of [[1, 'rgba(50,8,14,0.6)'], [0, hot ? 'rgba(255,240,200,0.95)' : `rgba(255,92,72,${(0.55 + 0.4 * k).toFixed(3)})`]]) {
      l.fillStyle = col;
      l.fillRect(cx - w, cy - hh + o, w * 2, 1); l.fillRect(cx - w, cy + hh - 1 + o, w * 2, 1);
      for (let i = 0; i < 5; i++) { const y = cy - hh + 1 + i * 4 + o; l.fillRect(cx - w - 4, y, 4, 1); l.fillRect(cx + w, y, 4, 1); }   // the fringe
      for (let i = 0; i <= 7; i++) { l.fillRect(cx - i * 2 - 1, cy - 7 + i + o, 2, 1); l.fillRect(cx + i * 2 - 1, cy - 7 + i + o, 2, 1); l.fillRect(cx - i * 2 - 1, cy + 7 - i + o, 2, 1); l.fillRect(cx + i * 2 - 1, cy + 7 - i + o, 2, 1); }   // the medallion
      if (g > 1) for (const [sg, tg] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + sg * (w + g), y = cy + tg * (hh + Math.round(g * 0.5)) + o; l.fillRect(sg > 0 ? x - 6 : x, y, 6, 1); l.fillRect(sg > 0 ? x - 1 : x, tg > 0 ? y - 3 : y, 1, 4); }   // corners closing in
    }
  }
  function drawRug(s, r, X, Y) {
    const K = ENEMIES.carpet.rides, sx = Math.round(X(r.x)), gy = Math.round(Y(r.y)), ice = s.freezeT > 0;
    if (sx < -40 || gy < -50 || sx > W + 40 || gy > H + 40) return;
    if (r.t < K.drop) {   // fluttering down
      const q = r.t / K.drop, z = Math.round(K.high * PPU * (1 - q * q));
      pxEllipse(l, sx, gy, 14 + Math.round(q * 5), 5, 'rgba(20,8,20,0.35)');
      spr('carpet', Math.floor(s.t * 22), sx + Math.round(Math.sin(q * 9) * 3 * (1 - q)), gy - 6 - z, r.flip);
      return;
    }
    const left = K.rug.life - r.t, blink = left < 2 && Math.floor(s.t * 7) % 2, puls = 0.5 + 0.5 * Math.sin(s.t * 4), up = Math.floor((s.t * 1.1 % 1) * 6);
    l.globalCompositeOperation = 'lighter'; glow(sx, gy - 2, 30, 'rgba(255,206,96,A)', (0.2 + 0.14 * puls) * (blink ? 0.4 : 1)); l.globalCompositeOperation = 'source-over';
    spr('carpet', 6, sx, gy - 6, r.flip, false, blink ? 0.6 : undefined);
    for (let i = 0; i < 6; i++) { const q = (s.t * 0.7 + i / 6) % 1; l.globalAlpha = 1 - q; l.fillStyle = i % 2 ? '#ffe694' : '#fffbe0'; l.fillRect(Math.round(sx - 20 + hash(i, r.n) * 40), Math.round(gy - 4 + (hash(i, r.n + 9) - 0.5) * 8 - q * 14), 1, 2); }
    l.globalAlpha = 1;
    if (!s.hero.fly) for (const [o, col] of [[1, '#3a1c08'], [0, '#ffe694']]) { l.fillStyle = col; for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const y = gy - 20 - up + j * 4 + i + o; l.fillRect(sx - i - 1, y, 2, 1); l.fillRect(sx + i - 1, y, 2, 1); } }   // two chevrons pointing up over it: step on
  }
  function rugFlight(s, sx, sy, gy) {   // under the hero's feet, sparks streaming off the fringe
    const h = s.hero, z = gy - sy;
    pxEllipse(l, sx, gy + 13, Math.max(10, 19 - Math.round(z * 0.2)), 5, 'rgba(20,8,20,0.32)');
    for (let i = 0; i < 16; i++) {
      const q = (s.t * 3 + i / 16) % 1;
      l.globalAlpha = 0.95 * (1 - q); l.fillStyle = i % 3 ? '#ffd870' : '#fff6cc';
      l.fillRect(Math.round(sx - h.dashX * (12 + q * 34) + (hash(i, 7) - 0.5) * 28), Math.round(sy + 13 - h.dashY * (4 + q * 34) + (hash(i, 11) - 0.5) * 10 + q * 4), q < 0.5 ? 2 : 1, q < 0.3 ? 2 : 1);
    }
    l.globalAlpha = 1;
    l.globalCompositeOperation = 'lighter'; glow(sx, sy + 12, 26, 'rgba(255,206,96,A)', 0.3); l.globalCompositeOperation = 'source-over';
    spr('carpet', Math.floor(s.t * 15), sx, sy + 13, h.dashX < 0);
  }
  // Гуси (ENEMIES.goose.gaggle): their pose and frame in the file, at the run after him, in flight and shaking themselves; a loose
  // feather; what flies round them: hissing at the run, sweat as they begin to lose their nerve, feathers left behind in flight
  const GOOSE_POSE = { chase: 'Rush', flee: 'Flap', rest: 'Rest' };
  const goosePose = a => a.gan && GOOSE_POSE[a.state] ? (a.spr || 'goose') + GOOSE_POSE[a.state] : a.spr || 'goose';
  const gooseFrame = (a, ice, t, fr) => ice ? 0 : a.state === 'chase' || a.state === 'flee' || a.state === 'rest' ? Math.floor(t * (a.state === 'rest' ? 9 : 12) + a.phase) % 2 : fr % 4;
  function featherAt(x, y, sway, alpha) {
    l.globalAlpha = alpha;
    if (Math.abs(sway) < 0.35) { l.fillStyle = '#8c98ac'; l.fillRect(x - 2, y + 1, 4, 1); l.fillStyle = '#ffffff'; l.fillRect(x - 2, y, 5, 1); }
    else for (let i = -2; i <= 2; i++) { l.fillStyle = i === -2 ? '#8c98ac' : '#ffffff'; l.fillRect(x + i, y - Math.round(i * 0.5 * Math.sign(sway)), 1, i % 2 ? 2 : 1); }
    l.globalAlpha = 1;
  }
  function gooseSigns(s, a, sx, py, sz, flip) {
    const t = s.t, dir = flip ? -1 : 1, G = s.gaggles.find(g => g.id === a.gan);
    if (a.state === 'chase') {   // dust kicked up behind it, and its hiss
      const fy = Math.round(py + sz.h / 2) - 1;
      for (let i = 0; i < 3; i++) {
        const q = (t * 3.2 + i / 3 + a.phase) % 1;
        l.globalAlpha = 0.7 * (1 - q); l.fillStyle = i % 2 ? '#e8d49a' : '#c8ac6c';
        l.fillRect(Math.round(sx - a.cdx * (4 + q * 16)), Math.round(fy - a.cdy * (q * 14) - q * 4), 2, 2);
      }
      l.globalAlpha = 1;
      if (Math.floor(t * 9 + a.phase) % 3) {
        const x = Math.round(sx + dir * (sz.w / 2 + 1)), y = Math.round(py + 2);
        l.fillStyle = '#ffffff';
        for (const [o, m] of [[-3, 0], [0, 2], [3, 0]]) l.fillRect(dir > 0 ? x + m : x - m - 3, y + o, 3, 1);
      }
    } else if (a.state === 'flee') {   // feathers whirl in its wake
      for (let i = 0; i < 3; i++) {
        const q = (t * 1.5 + i / 3 + a.phase * 0.37) % 1, w = Math.sin(q * 9 + i * 2 + a.phase);
        featherAt(Math.round(sx - a.cdx * (8 + q * 34) + w * 4), Math.round(py - a.cdy * (8 + q * 34) - 6 + q * 14), w, q < 0.75 ? 1 : (1 - q) * 4);
      }
    }
    if (G && G.nerve > 0 && a.state !== 'flee' && a.state !== 'rest') {
      const q = (t * 2.4 + a.phase) % 1, x = Math.round(sx - dir * 2 - dir * q * 5), y = Math.round(py - sz.h / 2 - 1 - Math.sin(Math.PI * q) * 4);
      l.fillStyle = '#3c86d8'; l.fillRect(x, y, 2, 2); l.fillStyle = '#c8ecff'; l.fillRect(x, y - 1, 1, 2);
    }
  }
  // Саранча (ENEMIES.*.plague): how high it is (in a hop on its own, in the hops of the heap going after him, in the air with
  // the swarm), and what it looks like: green 0–1 sitting, 2 in a hop; dark in the heap, each turning in its own time; winged
  function locustLift(a, K, P, t) {
    if (a.state === 'swarm') return 13 + Math.round(Math.sin(t * 11 + a.phase * 5) * 2.5);
    if (a.state === 'stir' && P) { const q = (K.stir - P.t) / K.step % 1; return P.t > K.lock && q < 0.7 ? Math.round(Math.sin(Math.PI * q / 0.7) * 6) : 0; }
    return a.hopT > 0 ? Math.round(Math.sin(Math.PI * (1 - a.hopT / K.hop)) * 7) : 0;
  }
  const locustDark = (a, K, P) => a.state === 'stir' && P && K.stir - P.t > a.phase * 0.05 % 0.45;
  function locustPose(a, K, P) { return a.state === 'swarm' ? 'locustFly' : locustDark(a, K, P) ? 'locustDark' : 'locust'; }
  function locustFrame(a, K, P, t, ice) { return ice ? 0 : a.state === 'swarm' ? Math.floor(t * 22 + a.phase) : a.state === 'stir' ? Math.floor(t * 24 + a.phase) % 2 : a.hopT > 0 ? 2 : Math.floor(t * 2.2 + a.phase) % 5 === 0 ? 1 : 0; }
  function crowFrame(a, G, ice) {
    if (ice || a.state !== 'hop') return 0;
    const q = a.hopP / (G.hop / (G.hop + G.rest));
    return q < 0.15 ? 1 : q < 0.8 ? 2 : 3;
  }
  // Цапля (ENEMIES.*.jab): her frame (0 standing on one leg, 1 neck drawn back, 2 the strike, 3–4 wingbeats, 5 swallowing)
  // and how high she flies: up off the ground over the first steps of a flight and down again over the last
  function heronFrame(a, ice, t) {
    if (ice) return a.state === 'fly' ? 3 : a.state === 'aim' ? 1 : 0;
    return a.state === 'fly' ? 3 + Math.floor(t * 7 + a.phase) % 2 : a.state === 'aim' ? 1 : a.state === 'jab' ? 2 : a.state === 'gulp' ? 5 : 0;
  }
  // Жница (ENEMIES.*.toss): 0–3 walking with the sickle, 4 raised to throw, 5–8 walking with her hand empty (it is flying)
  function harvFrame(a, fr) { return a.state === 'wind' ? 4 : a.state === 'toss' ? 5 + fr % 4 : fr % 4; }
  // Сохатый (ENEMIES.*.elk): 0–1 walking, 2 antlers lowered, 3–4 at the gallop, 5 snorting
  function elkFrame(a, ice, t, fr) {
    if (ice) return a.state === 'tell' || a.state === 'charge' ? 2 : 0;
    return a.state === 'tell' ? 2 : a.state === 'charge' ? 3 + Math.floor(t * 10 + a.phase) % 2 : a.state === 'snort' ? 5 : ((fr % 2) + 2) % 2;
  }
  function heronLift(a, J) { return Math.round(J.lift * Math.max(0, Math.min(1, (a.flyD0 - a.flyD) / 20, a.flyD / 20))); }
  function flyLift(a, V) {
    if (a.state === 'feed') return 0;   // Падаль: down on the sand
    if (a.state === 'glide') return Math.round(V.height * Math.min(1, a.glideD / 40));   // coming down to it
    if (a.state === 'dive') return Math.round(V.height * Math.max(0, 1 - (1 - a.stateT / a.diveT0) * 3));
    if (a.state === 'rise') return Math.round(V.height * (1 - a.stateT / V.rise));
    return V.height + Math.round(Math.sin(a.phase + lastNow * 2) * 1.5);
  }
  function shadow(x, y, w) {
    const hw = Math.round(w / 2);
    l.fillStyle = 'rgba(12,8,30,0.32)';
    l.fillRect(Math.round(x) - hw, Math.round(y) - 1, hw * 2, 3);
    l.fillRect(Math.round(x) - hw + 2, Math.round(y) - 2, hw * 2 - 4, 5);
  }

  // Каторжник: his iron ball on its chain. Walking (or reeling), it drags along the ground behind him; winding up, it
  // lifts off the flagstones and climbs to head height; while it whirls it flies round him over his head, its shadow
  // running along the red ring below. The chain runs from his hand; the ball is drawn behind him when it is further
  // up the screen than he is and in front of him otherwise (`front` picks which half this call draws).
  const CONVICT_HAND = { walk: [5.6, 3.6], spin: [0.6, -13] };
  function convictBall(a, X, Y, sx, cy, half, flip, front, k = 1) {   // cy, half: his sprite's middle and half height on screen
    const K = ENEMIES[a.type].chainBall;
    if (a.bx === undefined || (Y(a.by) >= Y(a.y)) !== front) return;
    const spin = a.state === 'wind' || a.state === 'whirl', G = Math.round(cy + half - Y(a.y)) - 1;   // G: from his middle to his feet
    let up = 0;   // 0 the ball rests on the ground, 1 it flies at head height
    if (a.state === 'whirl') up = 1;
    else if (a.state === 'wind') up = Math.min(1, (1 - a.stateT / K.wind) * 1.8);
    else if (a.state === 'dizzy') up = Math.max(0, 1 - (K.dizzy - a.stateT) / 0.18);   // it thuds down as the whirl ends
    const bx = X(a.bx), gy = Y(a.by) + G, by = Math.round(gy - 4 - up * (G + 6));
    const hd = spin ? CONVICT_HAND.spin : CONVICT_HAND.walk, hx = Math.round(sx + (flip ? -hd[0] : hd[0]) * k), hy = Math.round(cy + hd[1] * k);
    if (up > 0.05) shadow(bx, gy, 7);
    if (a.state === 'whirl') {   // a blur of the ball behind it along its path
      for (const [o, al] of [[0.34, 0.35], [0.68, 0.16]]) {
        const A = a.whirlA - a.whirlDir * o;
        spr('ironBall', 0, X(a.x + Math.cos(A) * K.R), Math.round(Y(a.y + Math.sin(A) * K.R * K.sq) + G - 4 - (G + 6)), false, false, al);
      }
    }
    const n = Math.max(3, Math.round(Math.hypot(bx - hx, by - hy) / 3)), sag = spin ? 1 : 4;   // the chain: a link every 3 px from
    for (let i = 1; i < n; i++) {                                                               // the hand to the ball, sagging between
      const q = i / n, x = Math.round(hx + (bx - hx) * q), y = Math.round(hy + (by - hy) * q + Math.sin(q * Math.PI) * sag);
      l.fillStyle = '#26282f'; l.fillRect(x - 1, y - 1, 3, 3);
      l.fillStyle = i % 2 ? '#c3c9d4' : '#8a909c'; l.fillRect(x, y, i % 2 ? 2 : 1, i % 2 ? 1 : 2);
    }
    spr('ironBall', 0, bx, by, false, false);
  }

  // Глыба стража: a boulder of the guardian's own land (moss, rime, ember cracks, mud, rust, crystal, red bands): dark,
  // mid, lit side and its marks; drawn once per guardian and turn (it tumbles a quarter turn at a time through the air)
  const BOULDER_TINT = { golem: ['#4e4a44', '#7c776c', '#aca596', '#62a040'], icegolem: ['#4a6078', '#7f9fba', '#cfe8fa', '#ffffff'],
    ashgolem: ['#2e2624', '#4e423a', '#76665a', '#ff7a30'], boggolem: ['#3e3e28', '#605e3c', '#8e8a58', '#8ab840'],
    irongolem: ['#44464f', '#6c707e', '#9ea4b2', '#b0602e'], crystalgolem: ['#3e3458', '#6a5a90', '#a890d8', '#f0e6ff'],
    sandgolem: ['#7a5a34', '#a8825a', '#d8b884', '#b04a30'], strawgolem: ['#5a4a2a', '#8a7442', '#c8aa62', '#d8402a'] };
  const boulderCache = new Map();
  const CONE_BITS = ['#7c4e24', '#a8783e', '#4e2c14'];   // Белка-шишкомёт: scales knocked off a cone
  function boulderImg(type, fr) {
    const key = type + fr;
    let c = boulderCache.get(key);
    if (c) return c;
    const T = BOULDER_TINT[type] || BOULDER_TINT.golem, cw = 21, ch = 18, cx = 10, cy = 8.5, turn = fr * Math.PI / 2;
    c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d');
    const inside = (i, j) => {   // a lumpy oval: its outline dips in at eleven spots round it, turning with it
      const dx = (i - cx) / 9.4, dy = (j - cy) / 7.9, b = Math.floor(((Math.atan2(dy, dx) - turn) / (Math.PI * 2) + 2) * 11) % 11;
      return dx * dx + dy * dy < (1 - 0.15 * hash(b, 77)) ** 2;
    };
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      if (!inside(i, j)) {
        if (inside(i - 1, j) || inside(i + 1, j) || inside(i, j - 1) || inside(i, j + 1)) { g.fillStyle = '#1c1820'; g.fillRect(i, j, 1, 1); }
        continue;
      }
      const sh = (i - cx) * 0.5 + (j - cy) * 0.8 + (hash(i * 3 + fr, j * 5) - 0.5) * 1.2;   // lit from the upper left, grainy
      g.fillStyle = sh < -3.6 ? T[2] : sh > 2.6 ? T[0] : T[1];
      g.fillRect(i, j, 1, 1);
    }
    g.fillStyle = T[0];   // two cracks across it
    for (const [a0, o] of [[2.5, 0], [0.9, 2.5]]) for (let q = -4; q <= 4; q++) {
      const a = turn + a0, x = Math.round(cx + Math.cos(a) * q + Math.cos(a + 1.57) * o + (q % 3 === 0 ? 1 : 0)), y = Math.round(cy + Math.sin(a) * q * 0.8 + Math.sin(a + 1.57) * o);
      if (Math.abs(q) < (o ? 3 : 5) && inside(x, y) && inside(x + 1, y) && inside(x - 1, y) && inside(x, y - 1)) g.fillRect(x, y, 1, 1);
    }
    g.fillStyle = T[3];   // and the marks of its land
    for (let k = 0; k < 6; k++) {
      const a = turn + k * 1.13 + 0.4, r = 2.5 + (k % 3) * 1.9, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.8);
      if (inside(x, y) && inside(x + 1, y)) g.fillRect(x, y, k % 2 ? 1 : 2, 1);
    }
    boulderCache.set(key, c);
    return c;
  }
  function drawBoulder(x, y, type, fr) { l.drawImage(boulderImg(type, ((fr % 4) + 4) % 4), Math.round(x) - 10, Math.round(y) - 9); }
  const RING_RGB = {};
  function ringRGB(type) {   // a guardian's slam colour as 'r,g,b'
    if (RING_RGB[type]) return RING_RGB[type];
    const c = ((ENEMIES[type] || {}).slam || {}).ring || '#ffd27a';
    return (RING_RGB[type] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(','));
  }

  // Явление Владыки: a pool of shadow opens on the ground (violet lip, glow, motes drawn in), then he rises out of it,
  // clipped at the ground line and fading in, the pool's front lip over his hem; it shrinks shut as he stands
  function lordRise(s, a, d, sx, sy, sz) {
    const T = d.lord.arrive.time, k = Math.max(0, Math.min(1, 1 - a.stateT / T)), gy = sy + Math.round(sz.h / 2) - 4;
    const open = Math.min(1, k / 0.25), close = k > 0.9 ? 1 - (k - 0.9) / 0.1 * 0.35 : 1;   // ends at 17 px across: lordpool takes it from there
    const rx = Math.round((5 + open * 21) * close), ry = Math.max(2, Math.round(rx * 0.34)), t = s.t;
    l.globalCompositeOperation = 'lighter';
    glow(sx, gy - 4, rx + 20, 'rgba(165,90,255,A)', 0.22 + open * 0.3 + Math.sin(t * 9) * 0.05);
    l.globalCompositeOperation = 'source-over';
    pxEllipse(l, sx, gy, rx + 3, ry + 1.5, '#4a2678', k * 7);   // a ragged violet lip
    pxEllipse(l, sx, gy, rx + 1, ry + 0.5, '#24123a', k * 7 + 1);
    pxEllipse(l, sx, gy, rx - 1, ry - 0.5, '#0c0614');
    for (let i = 0; i < 12; i++) {   // motes drawn into the dark from all round
      const q = (t * 0.8 + i / 12 + (i % 3) * 0.13) % 1, an = i / 12 * Math.PI * 2 + i * 0.9, dd = rx + 4 + (1 - q) * 30;
      l.globalAlpha = Math.min(1, q * 2) * (0.35 + open * 0.65);
      l.fillStyle = i % 3 ? '#c58cff' : '#f4e8ff';
      const m = i % 2 ? 2 : 1;
      l.fillRect(Math.round(sx + Math.cos(an) * dd), Math.round(gy - 3 + Math.sin(an) * dd * 0.42), m, m);
    }
    l.globalAlpha = 1;
    const r = Math.max(0, Math.min(1, (k - 0.22) / 0.7)), e = r * r * (3 - 2 * r);
    if (r <= 0) return;
    l.save(); l.beginPath(); l.rect(sx - 60, gy - 140, 120, 140); l.clip();   // only what has come up above the ground
    spr(d.sprite, Math.floor(t * 5), sx, sy + Math.round((1 - e) * (sz.h - 6)), s.hero.x < a.x, false, 0.3 + 0.7 * e);
    l.restore();
    l.save(); l.beginPath(); l.rect(sx - rx - 4, gy, rx * 2 + 8, ry + 4); l.clip();   // the front half of the lip over his hem
    pxEllipse(l, sx, gy, rx + 3, ry + 1.5, '#4a2678', k * 7);
    pxEllipse(l, sx, gy, rx + 1, ry + 0.5, '#24123a', k * 7 + 1);
    l.restore();
    l.fillStyle = '#2a1640';   // wisps of the dark rising off him
    for (let i = 0; i < 6; i++) { const q = (t * 1.5 + i / 6) % 1; l.fillRect(Math.round(sx - 12 + ((i * 9) % 24)), Math.round(gy - 2 - q * 30 * e), 2, 3); }
  }

  // Лавина: a crag pushes up out of the snow (its foot at c.y), throwing snow off; `t` since the slope began to rumble
  function drawCrag(s, c, i, t, X, Y) {
    const sp = SP.crag[i % 2], cx = Math.round(X(c.x)), gy = Math.round(Y(c.y)) + 3;
    if (cx < -20 || cx > W + 20 || gy < -4 || gy > H + 40) return;
    const r = Math.min(1, t / 0.45), e = 1 - (1 - r) * (1 - r);
    pxEllipse(l, cx, gy - 1, 11, 3, 'rgba(40,56,100,0.35)');
    l.save(); l.beginPath(); l.rect(cx - 14, gy - 40, 28, 40); l.clip();
    l.drawImage(sp.n, cx - Math.round(sp.w / 2), gy - sp.h + Math.round((1 - e) * sp.h));
    l.restore();
    if (r < 1) {   // snow thrown off as it comes up
      l.fillStyle = '#ffffff';
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI + Math.PI, d = 4 + r * 12; l.globalAlpha = 1 - r; l.fillRect(Math.round(cx + Math.cos(a) * d * 1.3), Math.round(gy - 3 + Math.sin(a) * d * 0.5 - r * 4), 2, 2); }
      l.globalAlpha = 1;
    }
  }
  // Без царапины: a ring of `cap` sparks round the hero's feet, one lit for each step grown since the last wound, from the
  // front round to his left; the half behind him is drawn before him (`back`). All lit, the ring itself shines gold
  // (wide enough that the health bar under his feet sits inside it and the sparks show round its ends)
  const FORGE_FX = { t0: 0.3, hit: 0.36, hold: 0.5, spark: 0.7 };   // Кузня's opening: first blow, gap between blows, the pause before it rises, sparks' life
  const POISE_RX = 17, POISE_RY = 6.5, POISE_Y = 13.5;
  const poiseAt = (i, n) => { const a = Math.PI / 2 + i / n * Math.PI * 2; return [Math.cos(a) * POISE_RX, POISE_Y + Math.sin(a) * POISE_RY, Math.sin(a)]; };
  // Гранёный венец: the crown floats over the hero's head, bobbing a pixel; while shards wait in it, it glows the colour of
  // the next one to fly
  const SHARD_GLOW = ['rgba(147,210,255,A)', 'rgba(138,240,108,A)', 'rgba(255,110,94,A)'], SHARD_DOT = ['#d4f0ff', '#d0ffc0', '#ffc8bc'];
  // a shard leaves the crown and drops to the foes' height (where it really flies) over its first CROWN.drop s
  const shardLift = p => p.kid ? 0 : Math.round((CROWN.lift - 2) * PPU * Math.max(0, 1 - (p.life0 - p.life) / CROWN.drop));   // (Княжна's splinters burst from a foe)
  function heroCrown(s, sx, sy) {
    const w = s.weapons.find(o => WEAPONS[o.id].kind === 'crown');
    if (!w) return;
    const q = w.q ? w.q.length : 0, cy = sy - Math.round(CROWN.lift * PPU) + 3 + Math.round(Math.sin(s.t * 2.6));
    if (q) {
      l.globalCompositeOperation = 'lighter';
      glow(sx, cy, 8 + Math.min(4, q * 0.25), SHARD_GLOW[w.q[0].tier], 0.3 + Math.min(0.3, q * 0.03));
      l.globalCompositeOperation = 'source-over';
    }
    spr('crown', w.id === 'crown' ? 0 : 1, sx, cy);
  }
  // Восковая кукла: the doll hangs at the hero's back shoulder, bobbing; a pin just gone in shows in it a moment (frame
  // 1), warm light round it. Кукловод: it hangs from a small wooden cross on three strings, cross and doll swaying
  const DOLL = { pin: 0.3, wax: 0.35 };
  function heroDoll(s, sx, sy, h) {
    const w = s.weapons.find(o => WEAPONS[o.id].kind === 'doll');
    if (!w) return;
    const evo = w.id !== 'doll', x = sx - h.facing * 11, y = sy - 9 + Math.round(Math.sin(s.t * 2.2) * 1.5);
    const age = w.pinAt === undefined ? 9 : s.t - w.pinAt, pin = age < DOLL.pin;
    if (pin) { l.globalCompositeOperation = 'lighter'; glow(x, y, 10, evo ? 'rgba(210,180,255,A)' : 'rgba(255,214,140,A)', 0.5 * (1 - age / DOLL.pin)); l.globalCompositeOperation = 'source-over'; }
    if (evo) {
      const sw = Math.round(Math.sin(s.t * 3)), by = y - 15, cx = x + sw;
      l.fillStyle = '#e8dcff'; l.globalAlpha = 0.7;
      for (let yy = by + 1; yy <= y; yy++) { l.fillRect(cx - 5, yy, 1, 1); l.fillRect(cx + 5, yy, 1, 1); }   // to its hands
      for (let yy = by + 2; yy <= y - 7; yy++) l.fillRect(cx, yy, 1, 1);   // to its head
      l.globalAlpha = 1;
      l.fillStyle = '#28150a'; l.fillRect(cx - 6, by - 1, 13, 3); l.fillRect(cx - 1, by - 3, 3, 7);   // the cross, dark rim first
      l.fillStyle = '#b5783c'; l.fillRect(cx - 5, by, 11, 1); l.fillRect(cx, by - 2, 1, 5);
    }
    spr(evo ? 'dollEvo' : 'doll', pin ? 1 : 0, x, y, false);
  }
  // Помело: the sweep's dust on the ground: pale streaks drawn out behind the twigs, thinning with their age, puffs rolling
  // where the twigs have just been
  function broomTrail(w, h, X, Y) {
    const b = w.sweep, evo = !!w.st.clean, cx = X(h.x), cy = Y(h.y) + 4, R = b.R * PPU, T = Math.PI * 2, out = b.done ? Math.max(0, 1 - (b.t - w.st.dur) / BROOM.fade) : 1;
    const C = evo ? ['#7fae52', '#dcf2a4', '#ffffff'] : ['#8a7046', '#dcc48c', '#fff2cc'], tail = Math.min(b.a, 1.5);
    for (let i = 0; i < b.n; i++) {
      const a0 = b.a0 + b.dir * (b.a + i * T / b.n);
      for (let j = 0; j < 9; j++) {
        const r = R * (0.52 + 0.055 * j), len = tail * (0.55 + 0.45 * hash(j, b.id % 53)), n = Math.ceil(len * r / 2);
        for (let k = 0; k < n; k++) {
          const q = k / n, a = a0 - b.dir * len * q;
          if (hash(k + j * 31, b.id % 41) < q * 0.75) continue;
          l.globalAlpha = 0.75 * (1 - q) * out; l.fillStyle = C[j % 3 === 1 ? 2 : j % 2];
          l.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 2, 1);
        }
      }
      for (let k = 0; k < 7; k++) {   // puffs
        const q = (k + 0.5) / 7, a = a0 - b.dir * tail * q, r = R * (0.62 + 0.36 * hash(k, b.id % 37)), z = 3 + q * 5;
        l.globalAlpha = 0.34 * (1 - q) * out; pxEllipse(l, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r - q * 5), Math.round(z), Math.round(z * 0.7), evo ? '#cfe0a8' : '#c8b48c');
      }
    }
    l.globalAlpha = 1;
  }
  // Портновская игла: a thread through the points `P` (on the screen), hanging `sag` px between two of them; `a` how plainly it
  // shows, `hot` 0…1 how brightly it is pulled. A dark line under it keeps it plain over a crowd, lighter turns run along it
  const SEW_INK = [['#4a0c1a', '#e8384c', '#ff9a94'], ['#2c1048', '#b05cf0', '#ffe08a']];
  function sewLine(P, sag, gold, a, hot, t) {
    const C = SEW_INK[gold ? 1 : 0];
    let run = Math.floor(t * 26);
    for (let i = 1; i < P.length; i++) {
      const [x0, y0] = P[i - 1], [x1, y1] = P[i], n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      if (n > 600) continue;
      for (let pass = 0; pass < 2; pass++) for (let j = 0; j <= n; j++) {
        const q = j / n, x = Math.round(x0 + (x1 - x0) * q), y = Math.round(y0 + (y1 - y0) * q + sag * 4 * q * (1 - q));
        if (!pass) { l.globalAlpha = 0.6 * a; l.fillStyle = C[0]; l.fillRect(x, y + 1, 1, 1); if (hot > 0.3) l.fillRect(x, y - 1, 1, 1); continue; }
        l.globalAlpha = a; l.fillStyle = hot > 0.75 ? '#ffffff' : ((j - run) % 5 + 5) % 5 < 2 ? C[2] : C[1]; l.fillRect(x, y, 1, 1);
      }
      run -= n;
    }
    l.globalAlpha = 1;
  }
  function sewCross(x, y, gold, a) {   // the stitch it left on a foe
    const C = SEW_INK[gold ? 1 : 0];
    l.globalAlpha = 0.7 * a; l.fillStyle = C[0]; for (let i = -2; i <= 2; i++) { l.fillRect(x + i, y + i + 1, 1, 1); l.fillRect(x - i, y + i + 1, 1, 1); }
    l.globalAlpha = a; for (let i = -2; i <= 2; i++) { l.fillStyle = C[1]; l.fillRect(x + i, y + i, 1, 1); l.fillStyle = i ? C[2] : C[1]; l.fillRect(x - i, y + i, 1, 1); }
    l.globalAlpha = 1;
  }
  // the needle, its point at (x, y): steel with a white edge (gold for Шито-крыто), the thread knotted through its eye
  function needleShape(x, y, ux, uy, gold) {
    const N = 11, C = gold ? ['#7a4a10', '#f0b830', '#fff2b0'] : ['#46506a', '#b4c0d8', '#ffffff'], at = i => [Math.round(x - ux * i), Math.round(y - uy * i)];
    l.fillStyle = '#140c20';
    for (let i = -1; i <= N + 1; i++) { const [a, b] = at(i), w = i > 6 ? 1 : 0; l.fillRect(a - 1, b, 3, 1); l.fillRect(a, b - 1, 1, 3); if (w) l.fillRect(a - 1, b - 1, 3, 3); }
    for (let i = 0; i <= N; i++) { const [a, b] = at(i); l.fillStyle = i < 3 ? C[2] : i > N - 1 ? C[0] : i % 4 === 1 ? C[2] : C[1]; l.fillRect(a, b, 1, 1); }
    const [ex, ey] = at(N - 2); l.fillStyle = SEW_INK[gold ? 1 : 0][1]; l.fillRect(ex, ey, 1, 1);
  }
  function drawNeedle(s, c, X, Y) {
    const h = s.hero, gold = c.gold, pull = c.st === 'pull', q = pull ? Math.min(1, c.t / SEW.tight) : 0, up = p => [X(p.x), Y(p.y) - 3];
    const K = pull ? c.k.filter(p => p.on) : c.k, P = K.map(up), tip = [X(c.x), Y(c.y) - 4];
    if (!pull) {
      if (c.k.length < 2) sewLine([[X(h.x), Y(h.y) - 5], ...(P.length ? P : [tip])], P.length ? 7 : 4, gold, P.length ? 0.55 : 1, 0, s.t);   // still in his hand
      else {   // the loose end hangs off the first stitch and sways
        const [x, y] = P[0], b = Math.sin(s.t * 9 + c.id) * 2;
        sewLine([[x - c.ux * 3, y + 3], [x - 5 + b, y + 8], [x - 3 + b * 1.6, y + 13]], 0, gold, 0.9, 0, s.t);
      }
      if (P.length) sewLine([...P, tip], 5, gold, 1, 0, s.t);
    } else if (P.length > 1) {
      l.globalCompositeOperation = 'lighter';
      for (let i = 1; i < P.length; i++) glow((P[i][0] + P[i - 1][0]) / 2, (P[i][1] + P[i - 1][1]) / 2, 13, gold ? 'rgba(170,90,255,A)' : 'rgba(255,60,80,A)', 0.35 * q);
      l.globalCompositeOperation = 'source-over';
      sewLine(P, 4 * (1 - Math.min(1, q * 3)), gold, 1, q < 0.15 ? 0 : q < 0.6 ? 0.5 : 1, s.t);
    }
    for (let i = 0; i < K.length; i++) if (K[i].on) sewCross(Math.round(P[i][0]), Math.round(P[i][1]), gold, 1);
    if (!pull) needleShape(tip[0], tip[1], c.ux, c.uy, gold);
  }
  // …the thread left behind drops to the ground: whole if it held nobody, in curling pieces after the pull
  function sewFall(f, X, Y) {
    const q = f.t / f.life, P = f.pts.map(p => [X(p.x), Y(p.y) - 3 + q * q * 9]);
    if (!f.up) { if (P.length > 1) sewLine(P, 5 + q * 3, f.gold, 1 - q, 0, 0); return; }
    for (let i = 0; i < 9; i++) {
      const a = (i + hash(i, f.seed)) / 9 * Math.PI * 2, d = 5 + 17 * Math.sqrt(q) * (0.6 + 0.6 * hash(i, 7)), p = P.length ? P[i % P.length] : [X(f.x), Y(f.y)], x = p[0] + Math.cos(a) * d, y = p[1] + Math.sin(a) * d * 0.7 + q * q * 10, b = a + q * 7;
      sewLine([[x - Math.cos(b) * 3, y - Math.sin(b) * 3], [x + Math.cos(b) * 3, y + Math.sin(b) * 3]], i % 2 ? 2 : -2, f.gold, 1 - q, 0, 0);
    }
  }
  // Солнечный зайчик: gold by day; once it is truly dark (or all night long under «Безлунье») it is a hare of moonlight
  const HARE_RIM = [['#ffd25a', '#fff6c8', 'rgba(255,190,70,A)'], ['#8ab8ff', '#e8f4ff', 'rgba(110,160,255,A)']];
  const hareMoon = s => (chMod(s, 'dark', 0, Math.max) > 0 || s.t > (CONFIG.late.from + 1.5) * 60) && !(s.won && !s.endless) ? 1 : 0;
  // on the ground: the pool of light it stands in, a dotted trail of light along its hop, and (Солнцеворот) the lit patches
  function hareGround(s, w, X, Y) {
    const m = hareMoon(s), C = HARE_RIM[m];
    if (w.suns) for (const p of w.suns) {
      const x = Math.round(X(p.x)), y = Math.round(Y(p.y)), R = p.r * PPU, left = w.st.glow - p.t, a = Math.min(1, left / 0.4), g = Math.min(1, p.t / 0.08), q = 0.5 + 0.5 * Math.sin(p.t * 21);
      if (x < -R || y < -R || x > W + R || y > H + R) continue;
      l.globalCompositeOperation = 'lighter';
      glow(x, y, R * 1.15, C[2], (0.32 + 0.1 * q) * a * g);
      l.globalAlpha = 0.11 * a * g; pxEllipse(l, x, y, Math.round(R * 0.96), Math.round(R * 0.96), C[0]);
      l.globalCompositeOperation = 'source-over';
      const n = Math.round(R * 1.5);
      for (let i = 0; i < n; i++) {   // the rim, broken, creeping round
        const an = i / n * Math.PI * 2 + p.t * 0.7;
        if (i % 4 > 1) continue;
        l.globalAlpha = 0.85 * a; l.fillStyle = i % 4 ? C[0] : C[1];
        l.fillRect(Math.round(x + Math.cos(an) * R * g), Math.round(y + Math.sin(an) * R * g), 2, 1);
      }
      for (let i = 0; i < 9; i++) {   // light rises off it like heat
        const u = (p.t * (0.9 + 0.5 * hash(i, 3)) + hash(i, 7)) % 1, an = hash(i, 11) * Math.PI * 2, d = R * Math.sqrt(hash(i, 13)) * 0.9;
        l.globalAlpha = a * (1 - u); l.fillStyle = i % 3 ? C[0] : '#ffffff';
        l.fillRect(Math.round(x + Math.cos(an) * d), Math.round(y + Math.sin(an) * d - u * 16), 1, i % 3 ? 2 : 3);
      }
    }
    for (const c of w.hares) {
      const x = X(c.x), y = Y(c.y), k = c.up ? Math.min(1, c.t / HARE.fly) : 0;
      l.globalCompositeOperation = 'lighter';
      glow(x, y + 2, 26, C[2], c.up ? 0.4 : 0.6);
      l.globalCompositeOperation = 'source-over';
      if (c.up || c.t < HARE.fly + 0.12) {   // the arc it flew, fading behind it
        const x0 = X(c.x0), y0 = Y(c.y0), x1 = X(c.x1), y1 = Y(c.y1), e = c.up ? k : 1, out = c.up ? 1 : Math.max(0, 1 - (c.t - HARE.fly) / 0.12);
        for (let i = 0; i < 12; i++) {
          const u = i / 12 * e, z = Math.sin(Math.PI * u) * hareHigh(c);
          l.globalAlpha = out * (0.15 + 0.6 * i / 12); l.fillStyle = i % 2 ? C[0] : C[1];
          l.fillRect(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u - z - 6), i > 6 ? 2 : 1, i > 6 ? 2 : 1);
        }
      }
    }
    l.globalAlpha = 1;
  }
  // Коромысло: a bent yoke across the hero's shoulders, a pail swinging from each end: on the left dead water, dark and violet,
  // on the right living water, green gold. The water shines through the staves as high as it stands; a full pail glows and
  // drips over, one just tipped hangs over on its side
  const YOKE_WATER = [['#2a1c66', '#5648b8', '#9a8ff0', '#e8e4ff'], ['#0c5a50', '#1fa07c', '#7ce8a0', '#fff6b0']];
  function heroYoke(s, sx, sy, fr) {
    const h = s.hero, need = yokeNeed(s), bob = h.moving ? fr % 2 : 0, y = Math.round(sy) - 5 + bob, x = Math.round(sx);
    spr('yokeBeam', 0, x, y - 1);
    for (let i = 0; i < 2; i++) {
      const n = i ? s.yokeB : s.yokeA, age = s.t - (i ? s.yokeAtB : s.yokeAtA), tip = age < 0.4, full = n >= need, W4 = YOKE_WATER[i];
      const sw = Math.round(Math.sin(s.t * (h.moving ? 9 : 2) + i * 2) * (h.moving ? 1.2 : 0.6)), px = x + (i ? 16 : -16) + sw, py = y + 10;
      l.fillStyle = '#d8c49a'; l.fillRect(x + (i ? 15 : -16), y + 1, 1, 3); l.fillRect(px - 2, y + 4, 1, 1); l.fillRect(px + 1, y + 4, 1, 1);   // the cord and the bail
      if (full) { l.globalCompositeOperation = 'lighter'; glow(px, py, 9, i ? 'rgba(140,255,170,A)' : 'rgba(150,130,255,A)', 0.32 + 0.14 * Math.sin(s.t * 6 + i)); l.globalCompositeOperation = 'source-over'; }
      spr('pail', tip ? 1 : 0, px, py, i === 1);
      if (tip) continue;
      const lv = Math.round(Math.min(1, n / need) * 5);
      for (let k = 0; k < lv; k++) { l.fillStyle = W4[k === lv - 1 ? 2 : 1]; l.fillRect(px - 2, py + 2 - k, 4, 1); }   // …through the staves
      if (n > 0) { l.fillStyle = W4[2]; l.fillRect(px - 3, py - 3, 6, 1); if ((s.t * 2 + i) % 1 < 0.3) { l.fillStyle = W4[3]; l.fillRect(px - 2 + Math.floor(s.t * 3) % 4, py - 3, 1, 1); } }
      if (full) for (let k = 0; k < 2; k++) { const q = (s.t * 1.3 + k / 2 + i * 0.3) % 1; l.globalAlpha = 1 - q; l.fillStyle = W4[3]; l.fillRect(px + (k ? 3 : -4), Math.round(py - 3 + q * 10), 1, 2); l.globalAlpha = 1; }   // it drips over
    }
  }
  // …the wave of dead water: a crest with foam on it, the water behind it thinning out into streaks, all in cells of 2 px
  const WAVE_C = ['#f6f4ff', '#c4bcfa', '#8478dc', '#5648b8', '#3a2c8c'];
  function drawWave(s, w, X, Y) {
    const C = CONFIG.hero.yoke, A = s.stats.area, len = C.len * A, F = yokeFront(C, w.t) * len, over = Math.max(0, w.t - C.run) / 0.6, ox = X(w.x), oy = Y(w.y) + 4, dep = 30 * (1 - over * 0.6);
    const hw = yokeHalf(C, F, len) * A + 4, px = -w.uy, py = w.ux, xs = [], ys = [];
    for (const a of [Math.max(0, F - dep - 6), F + 6]) for (const c of [-hw, hw]) { xs.push(ox + (w.ux * a + px * c) * PPU); ys.push(oy + (w.uy * a + py * c) * PPU); }
    const x0 = Math.max(-2, Math.floor(Math.min(...xs) / 2) * 2), x1 = Math.min(W + 2, Math.max(...xs)), y0 = Math.max(-2, Math.floor(Math.min(...ys) / 2) * 2), y1 = Math.min(H + 2, Math.max(...ys));
    l.globalAlpha = 0.92 * (1 - over * over);
    for (let y = y0; y <= y1; y += 2) {
      let from = 0, was = -1;
      for (let x = x0; x <= x1 + 2; x += 2) {
        let ink = -1;
        const dx = (x + 1 - ox) / PPU, dy = (y + 1 - oy) / PPU, a = dx * w.ux + dy * w.uy, c = dx * px + dy * py, half = yokeHalf(C, a, len) * A, u = Math.abs(c) / half;
        if (x <= x1 && a > 3 && u < 1) {
          const crest = F - u * u * 9 + Math.sin(c * 0.32 + w.t * 11 + w.id) * 1.6 + Math.sin(c * 0.75 - w.t * 7) * 0.8, d = crest - a, D = dep * (1 - u * u * 0.4);
          if (d >= 0 && d < D) {
            const q = d / D, g = hash(Math.floor(c / 1.4) + w.id * 7, Math.floor((a - F * 0.35) / 2.2));
            if (q > 0.35 && g < (q - 0.35) * 1.5 + over * 0.7) ink = -1;   // it tears into streaks
            else ink = d < 2 ? 0 : d < 4.5 ? (g < 0.45 ? 0 : 1) : d < 9 ? (g < 0.18 ? 1 : 2) : g < 0.1 ? 1 : g < 0.55 ? 3 : 4;
          }
        }
        if (ink !== was) { if (was >= 0) { l.fillStyle = WAVE_C[was]; l.fillRect(from, y, x - from, 2); } was = ink; from = x; }
      }
    }
    l.globalAlpha = 1;
    for (let i = 0; i < 26; i++) {   // the wet it leaves glints a while; drops fly off the crest
      const a = hash(i, w.id) * len, c = (hash(i, w.id + 9) * 2 - 1) * yokeHalf(C, a, len) * A * 0.9, x = Math.round(ox + (w.ux * a + px * c) * PPU), y = Math.round(oy + (w.uy * a + py * c) * PPU);
      if (a < F - 14) { l.globalAlpha = 0.5 * Math.max(0, 1 - w.t / (C.run + 0.6)); l.fillStyle = i % 3 ? '#6a5cc8' : '#c4bcfa'; l.fillRect(x - 2, y, 3 + i % 3, 1); }
      else if (a < F + 4 && !over) { const q = (F + 4 - a) / 18; l.globalAlpha = 1 - q; l.fillStyle = i % 2 ? '#f6f4ff' : '#a498f0'; l.fillRect(x, Math.round(y - Math.sin(Math.PI * q) * 11), 2, 2); }
    }
    l.globalAlpha = 1;
  }
  // …living water poured over him: it runs down in green gold, and grass and flowers spring up round his feet and fade again
  function yokeHealFx(s, f, X, Y) {
    const h = s.hero, t = f.t, k = f.t / f.life, cx = X(h.x), cy = Y(h.y);
    if (t < 0.45) for (let i = 0; i < 16; i++) {   // the pour
      const q = t / 0.45 * 1.4 - hash(i, f.seed) * 0.4;
      if (q < 0 || q > 1) continue;
      const x = Math.round(cx + (hash(i, f.seed + 3) - 0.5) * 18), y = Math.round(cy - 20 + q * q * 32);
      l.globalAlpha = 0.9 * (1 - q * 0.4); l.fillStyle = YOKE_WATER[1][1 + i % 3]; l.fillRect(x, y, 1 + i % 2, 3 + i % 3);
    }
    const gx = X(f.x), gy = Y(f.y) + 13, up = Math.min(1, t / 0.35), out = Math.min(1, (f.life - t) / 0.4);
    l.globalAlpha = 0.5 * out * up; l.strokeStyle = '#7ce8a0'; l.lineWidth = 1; l.beginPath(); l.ellipse(gx, gy, 6 + 16 * up, (6 + 16 * up) * 0.5, 0, 0, Math.PI * 2); l.stroke();
    for (let i = 0; i < 15; i++) {   // the grass
      const a = i / 15 * Math.PI * 2 + hash(i, f.seed + 5) * 0.4, r = 11 + hash(i, f.seed + 7) * 11, x = Math.round(gx + Math.cos(a) * r), y = Math.round(gy + Math.sin(a) * r * 0.5), n = Math.sin(a) < 0 && Math.abs(x - gx) < 11 ? 0 : Math.round((3 + hash(i, f.seed + 1) * 4) * Math.max(0, Math.min(1, up * 1.5 - i % 4 * 0.12)));
      l.globalAlpha = out;
      for (let j = 0; j < n; j++) { l.fillStyle = j === n - 1 ? '#a8f080' : j ? '#4fae4c' : '#256a34'; l.fillRect(x + (j > 2 ? (i % 2 ? 1 : -1) : 0), y - j, 1, 1); }
      if (i % 3 === 0 && n > 3) { const fx = x + (i % 2 ? 1 : -1), fy = y - n; l.fillStyle = ['#ffe07c', '#ff9ac0', '#ffffff', '#8ad4ff', '#ffb060'][i / 3 % 5]; l.fillRect(fx - 1, fy, 3, 1); l.fillRect(fx, fy - 1, 1, 3); l.fillStyle = '#b06a10'; l.fillRect(fx, fy, 1, 1); }
    }
    l.globalAlpha = 1;
  }
  // Лоскутница's quilt. The cloth is a grid of cells 2 px wide: 64 × 44 of them, a red binding round 6 × 4 patches of ten
  // cells, a patch for every scrap. `quiltCloth`: what each cell shows, ramp × 4 + shade
  const QUILT_C = [['#5a101c', '#9c2434', '#d04a4c', '#f48a78'], ['#5e3c08', '#a8741a', '#e0ac34', '#ffe07c'], ['#08343c', '#14626a', '#2c9698', '#74d0c4'], ['#6c5c42', '#b0a07c', '#e6dab4', '#fffaea'],
    ['#321642', '#5e3076', '#9058ac', '#c496d8'], ['#163a14', '#34661f', '#5c9838', '#a0d068'], ['#3a0a12', '#7a1626', '#b02a38', '#ffe6c8']];
  const QUILT_W = 64, QUILT_H = 44, quiltCloths = new Map();
  function quiltCloth(seed) {
    let c = quiltCloths.get(seed);
    if (c) return c;
    c = new Uint8Array(QUILT_W * QUILT_H);
    for (let j = 0; j < QUILT_H; j++) for (let i = 0; i < QUILT_W; i++) {
      const u = i - 2, v = j - 2;
      let r = 6, sh = 2;
      if (u >= 0 && v >= 0 && u < 60 && v < 40) {
        const px = Math.floor(u / 10), py = Math.floor(v / 10), a = u % 10, b = v % 10, m = Math.floor(hash(px * 7 + py, seed + 3) * 5);
        r = (px * 2 + py * 3 + seed + Math.floor(hash(px + py * 11, seed) * 2)) % 6;
        if (a === 0 || b === 0) { sh = (a + b) % 4 === 2 ? 3 : 0; if (sh) r = 3; }   // the seams, cream stitches along them
        else if (m === 1) sh = a % 3 === 2 && b % 3 === 2 ? 3 : 1;   // dots
        else if (m === 2) sh = a % 4 < 2 ? 1 : 2;   // stripes
        else if (m === 3) sh = (Math.floor(a / 3) + Math.floor(b / 3)) % 2 ? 1 : 2;   // checks
        else if (m === 4) sh = (a + b) % 5 < 2 ? 3 : 2;   // slanting
      } else sh = (i + j) % 4 < 2 && (i === 1 || j === 1 || i === QUILT_W - 2 || j === QUILT_H - 2) ? 3 : 1;
      c[j * QUILT_W + i] = r * 4 + sh;
    }
    quiltCloths.set(seed, c);
    return c;
  }
  // …thrown it flutters open as it flies; lying, it humps over whoever is under it, and they struggle; then it comes apart
  // patch by patch
  const quiltHump = new Float32Array(QUILT_W * QUILT_H);
  function drawQuilt(s, q, X, Y) {
    const Q = CONFIG.hero.quilt, cl = quiltCloth(q.seed), end = Q.fly + Q.lie, u = Math.min(1, q.t / Q.fly), up = u < 1, off = Math.max(0, (q.t - end) / Q.off);
    const wx = q.x0 + (q.x - q.x0) * u, wy = q.y0 + (q.y - q.y0) * u, k = up ? 0.25 + 0.75 * u : 1, cs = 2 * k, w = QUILT_W * cs, hg = QUILT_H * cs;
    const cx = X(wx), cy = Y(wy) + 3, z = up ? Math.sin(Math.PI * u) * 34 + (1 - u) * 8 : 0, x0 = cx - w / 2, y0 = cy - hg / 2 - z;
    if (cx + w < -8 || cx - w > W + 8 || cy + hg < -8 || y0 > H + 30) return;
    l.globalAlpha = up ? 0.12 + 0.2 * u : 0.34 * (1 - off); l.fillStyle = '#0a0812'; l.fillRect(Math.round(cx - w / 2) + 2, Math.round(cy - hg / 2) + 4, Math.round(w), Math.round(hg));   // its shadow
    if (off > 0) {   // each patch blows off by itself
      for (let py = 0; py < 4; py++) for (let px = 0; px < 6; px++) {
        const n = px + py * 6, d = Math.max(0, Math.min(1, off * 1.5 - hash(n, q.seed) * 0.5)), a = Math.atan2(py - 1.5, px - 2.5) + (hash(n, 5) - 0.5), f = Math.abs(Math.cos(d * 9 + n)), cw = Math.max(3, Math.round(18 * (1 - d * 0.6) * (d > 0 ? 0.35 + 0.65 * f : 1))), ch = Math.round(18 * (1 - d * 0.6));
        if (d >= 1) continue;
        const x = Math.round(x0 + 4 + px * 20 + 10 + Math.cos(a) * 26 * d - cw / 2), y = Math.round(y0 + 4 + py * 20 + 10 + Math.sin(a) * 14 * d - 22 * d - ch / 2), C = QUILT_C[cl[(py * 10 + 7) * QUILT_W + px * 10 + 7] >> 2];
        l.globalAlpha = 1 - d * d; l.fillStyle = C[0]; l.fillRect(x - 1, y - 1, cw + 2, ch + 2); l.fillStyle = C[2]; l.fillRect(x, y, cw, ch); l.fillStyle = C[3]; l.fillRect(x, y, cw, 2); l.fillStyle = C[1]; l.fillRect(x, y + ch - 3, cw, 3);
      }
      l.globalAlpha = 1;
      return;
    }
    const hump = quiltHump;
    hump.fill(0);
    if (!up) for (const e of s.enemies) if (e.quiltN === q.id && !e.dead) {
      const sz = SP[e.spr || ENEMIES[e.type].sprite][0], R = Math.max(5, Math.min(12, sz.w * 0.3)), top = Math.min(20, 5 + sz.h * 0.34) * (1 + 0.16 * Math.sin(s.t * 11 + e.phase * 3)) * Math.min(1, (q.t - Q.fly) * 9);
      const ex = (X(e.x) + Math.sin(s.t * 13 + e.phase * 5) * 1.6 - x0) / 2, ey = (Y(e.y) + 4 - y0) / 2, lift = e.flash > 0 ? 3 : 0;
      for (let j = Math.max(0, Math.floor(ey - R)); j <= Math.min(QUILT_H - 1, ey + R); j++) for (let i = Math.max(0, Math.floor(ex - R)); i <= Math.min(QUILT_W - 1, ex + R); i++) {
        const d = ((i - ex) * (i - ex) + (j - ey) * (j - ey)) / (R * R);
        if (d < 1) hump[j * QUILT_W + i] = Math.max(hump[j * QUILT_W + i], (top + lift) * (1 - d) * (1 - d * 0.5));
      }
    }
    const wave = up ? 5 * (1 - u * 0.5) : 5 * Math.exp(-(q.t - Q.fly) * 9), hi = (i, j) => hump[j * QUILT_W + i] + (wave > 0.2 ? wave * (Math.sin(i * 0.28 + q.t * 22) + Math.cos(j * 0.36 + q.t * 17)) * 0.6 : 0);
    const sewn = up ? 0 : Math.min(1, (q.t - Q.fly) / 0.3) * 216;   // cream stitches run round it as it settles
    let clear = 1;   // over a spot a blow is about to land on it goes sheer, so the warning under it shows
    for (const z of s.hazards) if (Math.abs(z.x - q.x) < Q.hw + (z.r || 0) && Math.abs(z.y - q.y) < Q.hh + (z.r || 0)) clear = 0.5;
    l.globalAlpha = clear;
    for (let i = 0; i < QUILT_W; i++) {
      const x = Math.round(x0 + i * cs), x1 = Math.max(x + 1, Math.round(x0 + (i + 1) * cs));
      let y = Math.round(y0 - hi(i, 0)), hy = hi(i, 0), from = y, was = '';   // cells of one colour in a row go down at once
      for (let j = 0; j < QUILT_H; j++) {
        const last = j === QUILT_H - 1, h1 = last ? hy : hi(i, j + 1), y1 = Math.round(y0 + (j + 1) * cs - h1), hl = i > 0 ? hi(i - 1, j) : hy;
        if (y1 > y) {
          const c = cl[j * QUILT_W + i], edge = i === 0 || j === 0 || i === QUILT_W - 1 || last, n = j === 0 ? i : i === QUILT_W - 1 ? 64 + j : last ? 172 - i : 216 - j, sl = (hy - hl) * 0.55 + (h1 - hy) * 0.45;
          let sh = c & 3;
          if (sl > 0.9) sh++; else if (sl < -0.9) sh--;
          if (sl < -2.2) sh--;
          const ink = edge && !up ? (n < sewn && n % 5 < 3 ? '#fff4d8' : QUILT_C[6][0]) : QUILT_C[c >> 2][Math.max(0, Math.min(3, sh))];
          if (ink !== was) { if (y > from) { l.fillStyle = was; l.fillRect(x, from, x1 - x, y - from); } was = ink; from = y; }
          y = y1;
        }
        hy = h1;
      }
      if (y > from) { l.fillStyle = was; l.fillRect(x, from, x1 - x, y - from); }
      l.fillStyle = '#24060e'; l.fillRect(x, y, x1 - x, 2);   // its thickness
    }
    l.globalAlpha = 1;
  }
  // …the scraps she has in hand lie folded over her arm, more of them the nearer the next quilt is
  const quiltPile = s => Math.min(4, Math.floor(s.scraps / CONFIG.hero.quilt.need * 5));
  // Зеркальщица: a mirror drops into place, the hare looking out of it; it flashes when a reflection leaps out, cracks as they
  // are spent, and trembles before it falls apart
  function drawGlass(s, p, X, Y) {
    const G = CONFIG.hero.glass, x = X(p.x), y = Y(p.y), k = Math.min(1, p.t / 0.18), left = Math.min(G.life - p.t, p.n > 0 ? 9 : 0), used = G.uses - p.n;
    if (x < -20 || y < -40 || x > W + 20 || y > H + 40) return;
    l.globalAlpha = 0.35 * k; pxEllipse(l, x, y + 2, 9, 3, '#0a0f18'); l.globalAlpha = 1;
    const jig = left < 1 ? Math.round(Math.sin(s.t * 50)) : 0, f = (used < 2 ? 0 : used < G.uses - 1 ? 4 : 8) + Math.floor(s.t * 3 + p.seed) % 4;
    spr('glassStand', f, x + jig, y - 11 - Math.round((1 - k) * 12), false, p.rest > G.gap - 0.08, k);
    if (p.rest > 0) { l.globalCompositeOperation = 'lighter'; glow(x, y - 13, 22, HARE_RIM[1 - hareMoon(s)][2], 0.7 * p.rest / G.gap); l.globalCompositeOperation = 'source-over'; }
  }
  // …the reflections: silver by day, gold by night, always the other light than the hare's own
  function drawEcho(s, c, X, Y) {
    const m = (1 - hareMoon(s)) * 5, k = Math.min(1, c.t / HARE.fly), h = hareHigh(c), left = HARE.fly + 0.3 - c.t;
    if (k >= 1) { spr('hare', m, X(c.x), Y(c.y) - 7, c.flip, false, Math.max(0, Math.min(1, left / 0.2)) * 0.9); return; }
    for (let i = 2; i >= 0; i--) {
      const u = k - i * 0.16;
      if (u < 0) continue;
      spr('hare', m + (u < 0.33 ? 2 : u < 0.68 ? 3 : 4), X(c.x0 + (c.x1 - c.x0) * u), Y(c.y0 + (c.y1 - c.y0) * u) - 7 - (1 - u) * 5 - Math.sin(Math.PI * u) * h, c.flip, false, i ? 0.42 / i : 1);
    }
  }
  const hareHigh = c => 7 + Math.min(17, Math.hypot(c.x1 - c.x0, c.y1 - c.y0) * 0.28);
  // the hare: it springs, flies stretched out with two fading copies behind it, comes down; then sits, and pricks its ears before the next hop
  function drawHare(s, w, c, X, Y) {
    const m = hareMoon(s) * 5, cd = w.st.cd * s.stats.cd;
    if (!c.up) { spr('hare', m + (c.t > cd - 0.14 || (s.t * 1.3 + c.x) % 2 < 0.2 ? 1 : 0), X(c.x), Y(c.y) - 7, c.flip, false, 0.95); return; }
    const k = Math.min(1, c.t / HARE.fly), h = hareHigh(c);
    for (let i = 2; i >= 0; i--) {
      const u = k - i * 0.16;
      if (u < 0) continue;
      spr('hare', m + (u < 0.33 ? 2 : u < 0.68 ? 3 : 4), X(c.x0 + (c.x1 - c.x0) * u), Y(c.y0 + (c.y1 - c.y0) * u) - 7 - Math.sin(Math.PI * u) * h, c.flip, false, i ? 0.42 / i : 1);
    }
  }
  // …and the besom itself: its handle from the hero's hands to the twigs at the end of its reach
  function drawBroom(s, w, i, X, Y) {
    const h = s.hero, b = w.sweep, evo = !!w.st.clean, a = b.a0 + b.dir * (b.a + i * Math.PI * 2 / b.n), ux = Math.cos(a), uy = Math.sin(a), R = b.R * PPU, up = heroUp(s);
    const x0 = X(h.x) + ux * 5, y0 = Y(h.y) + 1 + uy * 4 - up, len = Math.max(4, R - 44), x1 = X(h.x) + ux * len, y1 = Y(h.y) + 1 + uy * len, v = b.done ? 0 : Math.sin(Math.min(1, b.t / w.st.dur) * Math.PI);
    l.globalAlpha = b.done ? Math.max(0, 1 - (b.t - w.st.dur) / BROOM.fade) : Math.min(1, b.t / 0.06);
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (const [o, c] of [[0, '#180e06'], [1, '#6a4422'], [2, '#d8a86a']]) {   // the handle: dark under, lit on top
      l.fillStyle = c;
      for (let k = 0; k <= n; k++) l.fillRect(Math.round(x0 + (x1 - x0) * k / n) - (o ? 0 : 1), Math.round(y0 + (y1 - y0) * k / n) - (o === 2 ? 1 : o ? 0 : 2), o ? 2 : 4, o === 2 ? 1 : o ? 2 : 4);
    }
    const sp = SP[evo ? 'broomEvo' : 'broom'][v < 0.35 ? 0 : b.dir > 0 ? 1 : 2];
    l.save(); l.translate(Math.round(x1), Math.round(y1)); l.rotate(Math.round(a / (Math.PI / 48)) * (Math.PI / 48)); l.drawImage(sp.n, -4, -Math.floor(sp.h / 2) - 1); l.restore();
    l.globalAlpha = 1;
  }
  // Метельщица's heap of dry leaves: autumn colours heaped highest in the middle, settling as it falls; embers glow in it and
  // breathe, a thin smoke goes up; at the end it burns down to ash
  const LEAF_C = ['#8a2a0c', '#c84a14', '#e8872a', '#f4b844', '#a86a1c', '#6e3a14'];
  function leafGround(s, p, x, y) {
    const C = CONFIG.hero.leaf, R = C.r * s.stats.area * PPU;
    if (x < -R || y < -R - 14 || x > W + R || y > H + R) return;
    const k = Math.min(1, p.t / 0.3), left = C.life - p.t, a = Math.min(1, left / 0.9), ash = Math.max(0, Math.min(1, (2.4 - left) / 1.6)), n = Math.round(R * 0.9);
    x = Math.round(x); y = Math.round(y);
    l.globalAlpha = 0.3 * a; pxEllipse(l, x, y + 1, Math.round(R * 0.95 * (0.5 + 0.5 * k)), Math.round(R * C.flat * 0.8 * (0.5 + 0.5 * k)), '#1c0f08');
    for (let i = 0; i < n; i++) {   // loose leaves scattered round it, out to where it catches
      const an = hash(i, p.seed) * Math.PI * 2, d = R * (0.7 + 0.35 * hash(i + 60, p.seed)), lx = Math.round(x + Math.cos(an) * d * k), ly = Math.round(y + Math.sin(an) * d * C.flat * k - (1 - k) * (10 + 14 * hash(i + 9, p.seed)));
      l.globalAlpha = a; l.fillStyle = '#2a1208'; l.fillRect(lx, ly + 1, 2, 1);
      l.fillStyle = hash(i + 33, p.seed) < ash ? '#7a726a' : LEAF_C[i % 6]; l.fillRect(lx - (i & 1), ly, 2 + (i & 1), 1); l.fillRect(lx, ly - 1, 1, 1);
    }
    if (k > 0.35) spr('leafHeap', ash > 0.66 ? 3 : ash > 0.2 ? 2 : p.seed & 1, x, y - 3 - Math.round((1 - k) * 5), false, false, a * Math.min(1, (k - 0.35) / 0.3));
    for (let i = 0; i < 6; i++) {   // embers breathing among them
      const an = hash(i + 200, p.seed) * Math.PI * 2, d = R * 0.6 * hash(i + 210, p.seed), g = 0.5 + 0.5 * Math.sin(s.t * (3 + i) + i * 2 + p.seed);
      if (g < 0.35) continue;
      l.globalAlpha = a * g * k; l.fillStyle = g > 0.75 ? '#ffe27a' : '#ff7a28'; l.fillRect(Math.round(x + Math.cos(an) * d), Math.round(y + Math.sin(an) * d * C.flat - 3), g > 0.8 ? 2 : 1, 1);
    }
    l.globalCompositeOperation = 'lighter'; glow(x, y - 3, R * 0.85, 'rgba(255,120,40,A)', (0.2 + 0.07 * Math.sin(s.t * 5 + p.seed)) * a * k); l.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 4; i++) {   // smoke
      const q = (s.t * 0.45 + i / 4 + p.seed * 0.13) % 1;
      l.globalAlpha = 0.34 * (1 - q) * a * k; const z = 1 + Math.round(q * 2);
      l.fillStyle = '#d8d0c4'; l.fillRect(Math.round(x + Math.sin(q * 5 + i + p.seed) * 3 - z / 2), Math.round(y - 7 - q * 20), z, z);
    }
    l.globalAlpha = 1;
  }
  // …the leaves a sweep has taken along whirl before the twigs with the pile
  function leafWhirl(s, h, b, i, X, Y) {
    const a0 = b.a0 + b.dir * (b.a + i * Math.PI * 2 / b.n), r0 = b.R * BROOM.mid, n = Math.min(40, 18 * b.leaf[i]);
    for (let j = 0; j < n; j++) {
      const an = a0 + b.dir * (0.05 + 0.5 * hash(j, 61)), r = r0 + (hash(j, 62) - 0.5) * 34, z = 3 + 9 * Math.abs(Math.sin(s.t * 9 + j * 1.7)), c = LEAF_C[j % 6];
      l.fillStyle = c; l.fillRect(X(h.x + Math.cos(an) * r), Y(h.y + Math.sin(an) * r) - Math.round(z), j % 3 ? 2 : 1, j % 3 ? 1 : 2);
    }
  }
  // Свечница's candle stub in its pool of wax: an uneven spill, each side of it running out its own way
  function waxPool(x, y, rx, ry, seed, col) {
    l.fillStyle = col;
    for (let i = -Math.floor(ry); i <= Math.floor(ry); i++) {
      const q = i / ry, w = rx * Math.sqrt(Math.max(0, 1 - q * q)), a = Math.round(w * (1 + 0.16 * Math.sin(q * 3.1 + seed * 2.1))), b = Math.round(w * (1 + 0.16 * Math.sin(q * 3.9 + seed * 1.3)));
      if (a + b > 0) l.fillRect(x - a, y + i, a + b, 1);
    }
  }
  function stubGround(s, p, x, y) {
    const C = CONFIG.hero.stub, R = C.r * s.stats.area * PPU;
    if (x < -R || y < -R || x > W + R || y > H + R) return;
    const k = Math.min(1, p.t / 0.25), left = C.life - p.t, a = Math.min(1, left / 0.8), rx = Math.round(R * (0.35 + 0.65 * k)), ry = Math.round(R * C.flat * (0.35 + 0.65 * k));
    x = Math.round(x); y = Math.round(y);
    l.globalAlpha = 0.4 * a; waxPool(x, y + 1, rx, ry, p.seed, '#2e1c0c');   // its dark edge on the ground
    l.globalAlpha = 0.6 * a; waxPool(x, y, rx - 1, ry - 1, p.seed, '#c89244');
    l.globalAlpha = 0.55 * a; waxPool(x, y - 1, rx - 2, ry - 2, p.seed, '#f6dc9a');
    if (rx > 8) {   // paler where it is thick, wet light on the lit side
      l.globalAlpha = 0.6 * a; waxPool(x, y, rx * 0.5, ry * 0.5, p.seed + 1, '#fdf0c8');
      l.globalAlpha = 0.8 * a; l.fillStyle = '#fffbea'; const gy = y - Math.round(ry * 0.55), gx = x - Math.round(rx * 0.55);
      l.fillRect(gx, gy, 4, 1); l.fillRect(gx - 2, gy + 1, 2, 1); l.fillRect(x + Math.round(rx * 0.4), y + Math.round(ry * 0.5), 3, 1);
    }
    const hgt = 3 + Math.ceil(5 * Math.max(0, left - 1) / C.life);
    l.globalAlpha = a;
    l.fillStyle = '#8a5a24'; l.fillRect(x - 3, y - hgt, 1, hgt + 1); l.fillRect(x + 2, y - hgt + 1, 1, hgt); l.fillRect(x - 4, y + 1, 8, 1); l.fillRect(x - 2, y - hgt - 1, 4, 1);
    l.fillStyle = '#d9b06a'; l.fillRect(x - 2, y - hgt, 4, hgt + 1); l.fillStyle = '#fff4d4'; l.fillRect(x - 2, y - hgt, 2, hgt + 1); l.fillRect(x - 3, y, 1, 1);
    l.fillStyle = '#ffffff'; l.fillRect(x + 1, y - hgt, 1, 2);   // a run of wax down its side
    l.fillStyle = '#2a1a0c'; l.fillRect(x, y - hgt - 2, 1, 2);   // the wick
    if (left > 0.6) {
      const fl = Math.floor(s.t * 9 + p.seed) % 3, fx = fl === 1 ? 1 : fl === 2 ? -1 : 0;
      l.globalCompositeOperation = 'lighter'; glow(x, y - hgt - 4, 10 + fl * 0.5, 'rgba(255,160,60,A)', 0.4 * k); l.globalCompositeOperation = 'source-over';
      l.fillStyle = '#e8641c'; l.fillRect(x - 1, y - hgt - 5, 3, 3); l.fillRect(x + fx, y - hgt - 7, 1, 2);
      l.fillStyle = '#ffc04a'; l.fillRect(x, y - hgt - 6, 1, 4); l.fillRect(x - 1, y - hgt - 4, 2, 2); l.fillStyle = '#fffbe0'; l.fillRect(x, y - hgt - 4, 1, 2);
    } else {   // out: a grey wisp rises off the wick
      l.fillStyle = '#c8c0b8';
      for (let i = 0; i < 4; i++) { l.globalAlpha = a * (0.7 - i * 0.15); l.fillRect(x + (Math.floor(s.t * 6 + i) & 1), y - hgt - 4 - i * 2 - Math.round((0.6 - left) * 6), 1, 2); }
    }
    l.globalAlpha = 1;
  }
  // a pin stands in a foe of the pricked kind while it is waxen: driven in from the upper right over the first beat, the
  // bead red, fading at the end
  function waxPin(sx, py, hgt, age) {
    const q = age / DOLL.wax, tx = Math.round(sx) + 1, ty = Math.round(py - hgt / 2) + 2, len = 6 - Math.round(Math.min(1, q * 4) * 2);
    l.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1;
    for (let i = 0; i < len; i++) { l.fillStyle = i % 2 ? '#aab4c4' : '#eef2f8'; l.fillRect(tx + i, ty - i, 1, 1); }
    l.fillStyle = '#e8344a'; l.fillRect(tx + len, ty - len - 1, 2, 2); l.fillStyle = '#ffb0b8'; l.fillRect(tx + len + 1, ty - len - 1, 1, 1);
    l.globalAlpha = 1;
  }
  function poiseRing(s, sx, sy, back) {
    if (!(s.omens || []).includes('poise')) return;
    const P = CONFIG.omen.poise, full = s.poise >= P.cap, cy = sy + POISE_Y;
    if (full) {   // all lit: a gold ring joins them, breathing, with a soft glow under him
      const a = (0.45 + 0.2 * Math.sin(s.t * 4)).toFixed(2);
      if (back) { l.globalCompositeOperation = 'lighter'; glow(sx, cy, 22, 'rgba(255,214,110,A)', 0.2 + 0.08 * Math.sin(s.t * 4)); l.globalCompositeOperation = 'source-over'; }
      l.strokeStyle = `rgba(255,220,120,${a})`; l.lineWidth = 1;
      l.beginPath(); l.ellipse(sx, cy, POISE_RX, POISE_RY, 0, back ? Math.PI : 0, back ? Math.PI * 2 : Math.PI); l.stroke();
    }
    for (let i = 0; i < P.cap; i++) {
      const [x, y, z] = poiseAt(i, P.cap);
      if ((z < 0) !== back) continue;
      const px = Math.round(sx + x), py = Math.round(sy + y);
      if (i < s.poise) {   // a lit spark: a small gold cross with a white heart, on a dark shadow so it shows on any ground
        l.globalAlpha = full ? 0.8 + 0.2 * Math.sin(s.t * 6 + i) : 1;
        l.fillStyle = '#2a1608'; l.fillRect(px - 2, py - 2, 5, 3); l.fillRect(px - 1, py - 3, 3, 5);   // its dark rim
        l.fillStyle = '#f0a828'; l.fillRect(px - 1, py - 1, 3, 1); l.fillRect(px, py - 2, 1, 3);
        l.fillStyle = '#fff6d0'; l.fillRect(px, py - 1, 1, 1);
      } else { l.globalAlpha = 0.7; l.fillStyle = '#14101f'; l.fillRect(px - 1, py - 1, 2, 2); l.fillStyle = '#5a4a3a'; l.fillRect(px - 1, py - 1, 1, 1); }   // a dark slot
    }
    l.globalAlpha = 1;
  }
  // Разбег: streaks of wind trail behind the running hero, more and longer as the steps add up, pale blue at first and
  // gold once full; full, a gold bow-wave chevron also rides ahead of his feet. Drawn behind his sprite
  function rushWind(s, sx, sy, h) {
    if (!(s.rush > 0) || !(s.omens || []).includes('rush')) return;
    const cap = CONFIG.omen.rush.cap, k = Math.min(1, s.rush / cap), full = s.rush >= cap;
    let dx = h.moving ? h.dirX : h.facing, dy = h.moving ? h.dirY : 0;
    const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const px = -dy, py = dx, cy = sy + 1, n = 3 + Math.round(k * 5), L = 5 + Math.round(k * 9);
    const body = full ? '#ffd060' : k > 0.5 ? '#e4f0ff' : '#c4dcff', head = full ? '#fff8d8' : '#ffffff';
    if (full) { l.globalCompositeOperation = 'lighter'; glow(sx, cy + 6, 14, 'rgba(255,210,110,A)', 0.16 + 0.06 * Math.sin(s.t * 9)); l.globalCompositeOperation = 'source-over'; }
    for (let i = 0; i < n; i++) {
      const q = (s.t * 2.6 + i * 0.37) % 1, o = ((i * 0.618) % 1 - 0.5) * 16, d0 = 6 + q * 9;
      const fade = Math.min(1, (1 - q) * 1.6) * (0.55 + 0.45 * k);
      for (let j = 0; j < L; j++) {
        const x = Math.round(sx - dx * (d0 + j) + px * o), y = Math.round(cy - dy * (d0 + j) * 0.8 + py * o * 0.7), a = fade * (1 - j / L * 0.75);
        l.globalAlpha = a * 0.45; l.fillStyle = '#1a2440'; l.fillRect(x, y + 1, 1, 1);   // a dark edge under it, so it shows on pale ground too
        l.globalAlpha = a; l.fillStyle = j === 0 ? head : body; l.fillRect(x, y, 1, 1);
      }
    }
    if (full) {   // the bow wave ahead of his feet
      const ax = sx + dx * 11, ay = cy + 6 + dy * 8, pulse = 0.55 + 0.35 * Math.sin(s.t * 9);
      l.globalAlpha = pulse; l.fillStyle = '#ffe08a';
      for (let j = 1; j <= 4; j++) for (const sg of [-1, 1]) l.fillRect(Math.round(ax - dx * j * 1.5 + px * sg * j * 1.6), Math.round(ay - dy * j * 1.2 + py * sg * j * 1.2), 1, 1);
      l.fillStyle = '#ffffff'; l.fillRect(Math.round(ax), Math.round(ay), 1, 1);
    }
    l.globalAlpha = 1;
  }
  // Рябиновый оберег: the berries circling the hero's waist, the ones behind him (`back`) drawn before his sprite and the
  // ones in front after it; each a glossy red bead with a leaf trailing it, blinking in the last 3 s
  function wardBerries(s, X, Y, back) {
    if (!(s.wardN > 0 && s.wardT > 0) || (s.wardT < 3 && Math.floor(s.t * 8) % 2)) return;
    const W = CONFIG.props.ward, hx = X(s.hero.x), hy = Y(s.hero.y - 2);
    if (back) {   // a faint ring of rowan light along their path
      l.fillStyle = 'rgba(255,120,90,0.32)';
      for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2 + s.t * 0.5; l.fillRect(Math.round(hx + Math.cos(a) * W.r * PPU), Math.round(hy + Math.sin(a) * W.r * PPU * 0.55), 1, 1); }
    }
    for (let i = 0; i < s.wardN; i++) {
      const [x, y, z] = wardPos(s, i);
      if ((z < 0) !== back) continue;
      const bx = Math.round(X(x)), by = Math.round(Y(y)), a = s.t * W.spin + i / W.n * Math.PI * 2;
      l.globalCompositeOperation = 'lighter'; glow(bx, by, 9, 'rgba(255,70,50,A)', back ? 0.25 : 0.45); l.globalCompositeOperation = 'source-over';
      const lx = Math.round(bx + Math.sin(a) * 4), ly = Math.round(by - Math.cos(a) * 2) - 2;   // a leaf trails behind along the ring
      l.fillStyle = back ? '#2f5e28' : '#4f8f3a'; l.fillRect(lx - 1, ly, 3, 1); l.fillRect(lx, ly - 1, 1, 1);
      l.fillStyle = back ? '#5a0e18' : '#40091a'; l.fillRect(bx - 2, by - 1, 5, 3); l.fillRect(bx - 1, by - 2, 3, 5);   // dark edge
      l.fillStyle = back ? '#a82830' : '#e8383a'; l.fillRect(bx - 1, by - 1, 3, 3);
      l.fillStyle = back ? '#7a1420' : '#a81c28'; l.fillRect(bx, by + 1, 2, 1); l.fillRect(bx + 1, by, 1, 1);
      if (!back) { l.fillStyle = '#ffd0c0'; l.fillRect(bx - 1, by - 1, 1, 1); }
    }
  }

  // Кикимора: a clump of mire, a dark brown blob with a wet top and drips (`k` 0..1 how gathered); held over her head
  function muckBlob(x, y, k, t) {
    const r = 1 + Math.round(3 * k);
    pxEllipse(l, x, y, r + 1, r * 0.8 + 1, '#1a160c');
    pxEllipse(l, x, y, r, r * 0.8, '#4a3e22');
    if (r > 1) { l.fillStyle = '#7c6a3e'; l.fillRect(Math.round(x - r / 2), Math.round(y - r * 0.6), Math.max(1, r - 1), 1); l.fillStyle = '#6a9234'; l.fillRect(Math.round(x + r / 2), Math.round(y - 1), 1, 1); }
    l.fillStyle = '#3a3220';
    for (let i = 0; i < 2; i++) { const q = (t * 2 + i * 0.5) % 1; if (k > 0.3) l.fillRect(Math.round(x - 1 + i * 2), Math.round(y + r * 0.8 + q * 6), 1, 2); }
  }
  // a puddle of thrown mire: it splats out, lies dark and wet with a bubble now and then, and dries pale at the end
  function muckPuddle(s, z, X, Y) {
    const cx = Math.round(X(z.x)), cy = Math.round(Y(z.y)), R = z.r * PPU;
    if (cx < -R || cy < -R || cx > W + R || cy > H + R) return;
    const grow = Math.min(1, z.t / 0.2), sp = 1 - (1 - grow) * (1 - grow), dry = Math.max(0, Math.min(1, (z.life - z.t) / 1.5)), rx = R * sp, ry = rx * CONFIG.bog.flat;
    l.globalAlpha = 0.4 + 0.6 * dry;
    pxEllipse(l, cx, cy + 1, rx + 2, ry + 1.5, '#272414', z.seed + 1);
    pxEllipse(l, cx, cy, rx, ry, dry < 1 ? '#3a341e' : '#1c2618', z.seed + 2);
    pxEllipse(l, cx - rx * 0.12, cy - ry * 0.15, rx * 0.72, ry * 0.6, '#24321f');
    l.fillStyle = '#5a6a3a';
    for (let i = 0; i < 3; i++) l.fillRect(Math.round(cx - rx * 0.5 + hash(i, Math.floor(z.seed * 97)) * rx * 0.8), Math.round(cy - ry * 0.4 + i * ry * 0.3), 2 + i, 1);
    if (dry > 0.5) for (let i = 0; i < 2; i++) {   // a bubble swells and pops
      const q = (z.t * 0.8 + i * 0.5 + z.seed) % 1, bx = Math.round(cx + (hash(i + 3, Math.floor(z.seed * 89)) - 0.5) * rx), by = Math.round(cy + (hash(i + 7, Math.floor(z.seed * 83)) - 0.5) * ry);
      l.strokeStyle = `rgba(150,170,110,${(0.7 * (1 - q)).toFixed(2)})`; l.lineWidth = 1;
      l.beginPath(); l.arc(bx, by, 0.5 + q * 2, 0, Math.PI * 2); l.stroke();
    }
    l.globalAlpha = 1;
  }
  // Цепной кистень: the chain runs from the hero's hand to the ball, link by link, sagging a little; the ball flies a few
  // pixels over its shadow, spinning, and leaves fading copies behind it when it whips round fast. Цепь возмездия's
  // chain glows red-hot and its balls burn while they rage after a wound
  function drawFlail(s, w, b, i, X, Y) {
    const h = s.hero, hx = Math.round(X(h.x)) + h.facing * 3, hy = Math.round(Y(h.y)) + 1 - heroUp(s), gx = Math.round(X(b.x)), gy = Math.round(Y(b.y));
    if (gx < -20 || gy < -20 || gx > W + 20 || gy > H + 20) return;
    const wrath = !!w.st.wrath, rage = w.rage > 0, lift = Math.round(FLAIL.lift * PPU), bx = gx, by = gy - lift, name = wrath ? 'flailBallW' : 'flailBall';
    const fr = Math.floor(s.t * 14 + i) % 4, fast = Math.max(0, Math.min(1, (b.f - 1.1) / 0.4));
    shadow(gx, gy + 3, wrath ? 6 : 5);
    const dx = bx - hx, dy = by - hy, d = Math.hypot(dx, dy), n = Math.max(3, Math.round(d / 2.6));
    const C = rage ? ['#40091a', '#cc3434', '#ffcabd'] : wrath ? ['#1e0f0c', '#6e3626', '#c08a60'] : ['#1c1f30', '#6a7494', '#d6deef'];
    for (let k = 1; k < n; k++) {   // the links, a dark ring with a lit top every other one, side on in between
      const t = k / n, x = Math.round(hx + dx * t), y = Math.round(hy + dy * t + Math.sin(t * Math.PI) * 1.5);
      l.fillStyle = C[0]; l.fillRect(x - 1, y - 1, 2, 2);
      l.fillStyle = k % 2 ? C[2] : C[1]; l.fillRect(x - 1, y - 1, 1, 1);
    }
    if (fast > 0) for (const q of [2, 1]) spr(name, (fr + q) % 4, Math.round(bx - b.vx * 0.022 * q * PPU), Math.round(by - b.vy * 0.022 * q * PPU), false, false, (0.42 - q * 0.14) * fast);   // whipping round: fading copies
    if (rage) glow(bx, by, 12, 'rgba(255,90,60,A)', 0.45 + 0.15 * Math.sin(s.t * 18));
    spr(name, fr, bx, by, false, false);
  }
  // Пленный стрелок: tied, he stands bound to a stake, struggling now and then, a «!» bobbing over him; the hero's cutting
  // shakes the stake. Freed, he walks at the hero's back with his bow, drawing it as he shoots; leaving, he fades away
  // Знак ловчего: four red corner brackets round the marked foe, breathing, snapping in from wide when it is marked,
  // and a small red arrowhead bobbing over its head. Drawn over the night, so the mark is never lost in the dark
  function markCorners(cx, cy, hw, hh, arm, a) {
    l.globalAlpha = a;
    for (const [o, c] of [[1, '#3a0a10'], [0, '#ff5a48']]) {   // a dark shadow under the red, so it reads on snow and on ash
      l.fillStyle = c;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const x = Math.round(cx + sx * hw) + o, y = Math.round(cy + sy * hh) + o;
        l.fillRect(sx < 0 ? x : x - arm + 1, y, arm, 1);
        l.fillRect(x, sy < 0 ? y : y - arm + 1, 1, arm);
      }
    }
    l.globalAlpha = 1;
  }
  // Связующая элита: a glowing chain from its middle to each foe it holds, thrown out link by link over a fifth of a
  // second; it sags when the foe is near and pulls taut (flickering red) as the foe strays toward `snap`. A blow on
  // the elite sends a bright bead down every chain to the foe that takes its share; a gold shackle rings that foe's feet
  // Заговорённая элита: a thread of jade light from the charm stone's head to its elite, wavering, with motes running
  // down it to the elite (the charm flowing in); it flickers when the stone is chipped. Over the night and the crowd
  function drawCharms(s, X, Y) {
    for (const c of s.charms) {
      if (c.dead) continue;
      const e = s.enemies.find(o => o.id === c.charmOf && !o.dead);
      if (!e) continue;
      const ax = X(c.x), ay = Y(c.y) - 14, bx = X(e.x), by = Y(e.y), len = Math.hypot(bx - ax, by - ay);
      if (len < 6) continue;
      if (Math.max(ax, bx) < -20 || Math.min(ax, bx) > W + 20 || Math.max(ay, by) < -20 || Math.min(ay, by) > H + 20) continue;
      const nx = -(by - ay) / len, ny = (bx - ax) / len, grow = Math.min(1, c.t / 0.35);
      const hit = Math.max(0, 1 - (s.t - c.restAt) / 0.25), dim = hit > 0 && Math.floor(s.t * 30) % 2 ? 0.5 : 1;
      const n = Math.max(2, Math.round(len / 1.5)), upto = Math.round(n * grow);
      const P = i => { const u = i / n, w = Math.sin(u * Math.PI) * (1.6 + Math.sin(s.t * 3 + c.id) * 0.8) * Math.sin(u * 9 - s.t * 7); return [ax + (bx - ax) * u + nx * w, ay + (by - ay) * u + ny * w]; };
      l.globalCompositeOperation = 'lighter';
      for (let i = 0; i <= upto; i += 4) { const [x, y] = P(i); glow(x, y, 6, 'rgba(90,230,190,A)', 0.16 * dim); }
      l.globalCompositeOperation = 'source-over';
      l.globalAlpha = dim;
      l.fillStyle = 'rgba(8,34,26,0.6)';   // a dark underline, so it shows on snow and sand
      for (let i = 0; i <= upto; i++) { const [x, y] = P(i); l.fillRect(Math.round(x), Math.round(y) + 1, 1, 1); }
      for (let i = 0; i <= upto; i++) {
        const [x, y] = P(i), run = (i + Math.floor(s.t * 24)) % 14;
        l.fillStyle = run < 2 ? '#dcfff2' : '#7ff0c8'; l.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
      l.globalAlpha = 1;
      if (grow >= 1) for (let j = 0; j < 3; j++) {   // motes running down to the elite
        const q = (s.t * 0.9 + j / 3 + c.id * 0.13) % 1, [x, y] = P(Math.round(q * n));
        l.fillStyle = '#dcfff2'; l.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
        l.fillStyle = '#7ff0c8'; l.fillRect(Math.round(x - (bx - ax) / len * 3), Math.round(y - (by - ay) / len * 3), 1, 1);
      }
    }
  }
  // Испытание «Матёрые»: a foe's rank in red chevrons over its head (the top rank gold-edged and glowing), over the crowd
  const RANK_ROWS = ['..1..', '.1.1.', '1...1'];
  function rankMark(x, y, col) {
    l.fillStyle = '#1a0a10';   // a dark drop under each stroke, so it reads on snow and sand
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) if (RANK_ROWS[j][i] === '1') l.fillRect(x + i - 2, y + j + 1, 1, 1);
    l.fillStyle = col;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) if (RANK_ROWS[j][i] === '1') l.fillRect(x + i - 2, y + j, 1, 1);
  }
  // Страшная личина: a scared foe shakes, a pale «!!» jumps over its head and drops of cold sweat fly off it
  function drawFrights(s, X, Y) {
    for (const e of s.enemies) {
      if (!(e.fearT > 0) || e.dead) continue;
      const sx = X(e.x), sy = Y(e.y);
      if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 40) continue;
      const d = ENEMIES[e.type], sp = SP[e.spr || d.sprite], hh = sp ? sp[0].h : 12, k = e.fearT / CONFIG.hero.dread.t;
      const top = Math.round(sy - hh / 2 - 9 - (e.vet ? e.vet * 3 + 2 : 0) - (k > 0.85 ? (1 - k) * 20 : 3) + (Math.floor(s.t * 12 + e.id) % 2));
      for (const ox of [-2, 1]) {   // «!!»
        l.fillStyle = '#1a0a24'; l.fillRect(sx + ox, top + 1, 2, 4); l.fillRect(sx + ox, top + 6, 2, 2);
        l.fillStyle = '#efe0ff'; l.fillRect(sx + ox, top, 1, 4); l.fillRect(sx + ox, top + 5, 1, 1);
      }
      for (let i = 0; i < 2; i++) {   // sweat drops flung up and back off its head
        const q = (s.t * 2.2 + i * 0.5 + e.id * 0.17) % 1, side = (i ? 1 : -1) * (e.cdx < 0 ? -1 : 1);
        l.globalAlpha = 1 - q; l.fillStyle = '#bfe6ff';
        l.fillRect(Math.round(sx + side * (4 + q * 6)), Math.round(sy - hh / 2 + 1 - Math.sin(q * Math.PI) * 6 + q * 4), 1, 2);
      }
      l.globalAlpha = 1;
    }
  }
  // Колдовская свирель: a spellbound foe has two green notes going round over its head and a ring of green motes round its
  // feet; both fade as the spell runs out
  const NOTE_ROWS = ['.11', '.1.', '.1.', '11.', '11.'];
  function pipeNote(x, y, col) {
    l.fillStyle = '#0c2014';
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (NOTE_ROWS[j][i] === '1') l.fillRect(x + i, y + j + 1, 1, 1);
    l.fillStyle = col;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (NOTE_ROWS[j][i] === '1') l.fillRect(x + i, y + j, 1, 1);
  }
  function drawThralls(s, X, Y) {
    for (const e of s.enemies) {
      if (!e.thrall || e.dead) continue;
      const sx = X(e.x), sy = Y(e.y);
      if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 40) continue;
      const d = ENEMIES[e.type], sp = SP[e.spr || d.sprite], hh = sp ? sp[0].h : 12, a = Math.min(1, e.thrall.t / 0.6);
      const rx = Math.max(5, e.r * PPU + 2), ry = rx * 0.45, fy = sy + hh / 2 - 1;
      l.globalCompositeOperation = 'lighter'; glow(sx, fy, rx + 4, 'rgba(90,255,140,A)', 0.3 * a); l.globalCompositeOperation = 'source-over';   // a green glow it stands in
      l.globalAlpha = a;
      for (let i = 0; i < 10; i++) {   // motes round its feet
        const an = s.t * 3 + i / 10 * Math.PI * 2;
        l.fillStyle = i % 2 ? '#7cf0a0' : '#d8ffd0';
        l.fillRect(Math.round(sx + Math.cos(an) * rx), Math.round(fy + Math.sin(an) * ry), 1, 1);
      }
      const top = sy - hh / 2 - 9 - (e.vet ? e.vet * 3 + 2 : 0);
      for (let i = 0; i < 2; i++) {   // notes round its head
        const an = s.t * 2.5 + i * Math.PI + e.id;
        pipeNote(Math.round(sx - 1 + Math.cos(an) * 6), Math.round(top + Math.sin(an) * 2), i ? '#9cf7b4' : '#e4ffd8');
      }
      l.globalAlpha = 1;
    }
  }
  function drawRanks(s, X, Y) {
    for (const e of s.enemies) {
      if (!e.vet || e.dead || e.under || e.blink || e.quiltN > 0) continue;
      const sx = X(e.x), sy = Y(e.y);
      if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 40) continue;
      const d = ENEMIES[e.type], sp = SP[e.spr || d.sprite], hh = sp ? sp[0].h : 12, top = Math.round(sy - hh / 2 - 6 - (e.vet - 1) * 3);
      if (e.vet >= CONFIG.seasoned.max) { l.globalCompositeOperation = 'lighter'; glow(sx, top + 4, 8, 'rgba(255,70,50,A)', 0.3 + Math.sin(s.t * 6 + e.id) * 0.1); l.globalCompositeOperation = 'source-over'; }
      for (let k = 0; k < e.vet; k++) rankMark(sx, top + k * 3, e.vet >= CONFIG.seasoned.max ? (k === 0 ? '#ffd54a' : '#ff6a3a') : '#ff4a4a');
    }
  }
  const CHAIN_DARK = '#3a2206', CHAIN_LO = '#c47a1e', CHAIN_HI = '#ffe08a';
  // Кандальная элита: the iron chain from its fist to the cuff on the hero's ankle. Slack, it sags; taut, it runs straight,
  // shivers and glows red with the strain. In its last second the cuff blinks: it is about to spring open
  const CHAIN_IRON = ['#1c2032', '#7c88a8', '#d8e0f0'];
  function ironLinks(pts, red) {
    pts.forEach(([x, y], i) => {
      const px = Math.round(x), py = Math.round(y);
      if (i % 2 === 0) {   // a link face-on
        l.fillStyle = CHAIN_IRON[0]; l.fillRect(px - 2, py - 1, 4, 3);
        l.fillStyle = red ? '#ff8a6a' : CHAIN_IRON[1]; l.fillRect(px - 1, py - 1, 2, 1); l.fillRect(px - 2, py, 1, 1); l.fillRect(px + 1, py, 1, 1); l.fillRect(px - 1, py + 1, 2, 1);
        l.fillStyle = CHAIN_IRON[2]; l.fillRect(px - 1, py - 1, 1, 1);
      } else {   // edge-on
        l.fillStyle = CHAIN_IRON[0]; l.fillRect(px - 1, py - 1, 3, 2);
        l.fillStyle = red ? '#ffc0a8' : CHAIN_IRON[2]; l.fillRect(px - 1, py - 1, 2, 1);
      }
    });
  }
  // Искра в склянке: a crackling pixel thread from (x0, y0) to (x1, y1), its kinks jumping every frame `fr`: a dark
  // under-line (it reads on snow and sand too), a mint fringe, a pale (or, fresh, white) core
  function joltLine(x0, y0, x1, y1, seed, a, core, fr) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(2, Math.round(L / 6)), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, pts = [[x0, y0]];
    for (let i = 1; i <= n; i++) { const k = i / n, w = i < n ? (hash(seed * 7 + i, fr) - 0.5) * 7 : 0; pts.push([x0 + (x1 - x0) * k + nx * w, y0 + (y1 - y0) * k + ny * w]); }
    for (const pass of [0, 1, 2]) {
      l.globalAlpha = a * (pass === 1 ? 0.6 : pass === 0 ? 0.7 : 1);
      l.fillStyle = pass === 0 ? '#0c2a30' : pass === 1 ? '#3ee0b4' : core ? '#ffffff' : '#c4fff2';
      for (let i = 1; i < pts.length; i++) {
        const [px, py] = pts[i - 1], [qx, qy] = pts[i], m = Math.max(1, Math.round(Math.max(Math.abs(qx - px), Math.abs(qy - py))));
        for (let j = 0; j <= m; j++) {
          const x = Math.round(px + (qx - px) * j / m), y = Math.round(py + (qy - py) * j / m);
          if (pass === 0) l.fillRect(x, y + 1, 1, 1);
          else if (pass === 1) { l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3); }
          else l.fillRect(x, y, 1, 1);
        }
      }
    }
    l.globalAlpha = 1;
  }
  function drawShackle(s, X, Y) {
    const c = s.shackle;
    if (!c || s.over) return;
    const e = s.enemies.find(o => o.id === c.by && !o.dead);
    if (!e) return;
    const h = s.hero, hsp = SP[heroSprite(s)], ex = X(e.x), ey = Y(e.y) + 2, hx = X(h.x), hy = Y(h.y) + Math.round((hsp ? hsp[0].h : 20) / 2) - 3;   // to his ankle
    const len = Math.hypot(hx - ex, hy - ey), d = Math.hypot(h.x - e.x, h.y - e.y);
    if (len < 3) return;
    const grow = Math.min(1, c.age / 0.12), strain = Math.max(0, Math.min(1, (d - (c.L - 6)) / 6));   // the chain flies out to him over its first frames
    const sag = Math.min(14, Math.max(0, c.L - d) * PPU * 0.5) * (1 - strain), qx = (ex + hx) / 2, qy = (ey + hy) / 2 + sag * 2;
    const nx = -(hy - ey) / len, ny = (hx - ex) / len, jit = strain > 0.5 ? (Math.floor(s.t * 30) % 2 ? 1 : -1) * 0.8 : 0;
    const P = u => { const a = 1 - u; return [a * a * ex + 2 * a * u * qx + u * u * hx + nx * jit * Math.sin(u * Math.PI), a * a * ey + 2 * a * u * qy + u * u * hy + ny * jit * Math.sin(u * Math.PI)]; };
    const n = Math.max(2, Math.round(len / 2.5)), upto = Math.round(n * grow), pts = [];
    for (let i = 0; i <= upto; i++) pts.push(P(i / n));
    if (strain > 0) {   // pulled tight: a red glow of strain along it
      l.globalCompositeOperation = 'lighter';
      for (let i = 0; i < pts.length; i += 3) glow(pts[i][0], pts[i][1], 6, 'rgba(255,90,60,A)', 0.25 * strain);
      l.globalCompositeOperation = 'source-over';
    }
    ironLinks(pts, strain > 0.6 && Math.floor(s.t * 10) % 2);
    l.fillStyle = CHAIN_IRON[0]; l.fillRect(Math.round(ex) - 2, Math.round(ey) - 2, 5, 5); l.fillStyle = CHAIN_IRON[1]; l.fillRect(Math.round(ex) - 1, Math.round(ey) - 1, 3, 3);   // its fist round the end
    if (grow < 1) return;
    const last = c.t < 1 && Math.floor(s.t * 12) % 2;   // the cuff
    l.strokeStyle = CHAIN_IRON[0]; l.lineWidth = 3; l.beginPath(); l.ellipse(hx, hy, 4, 2, 0, 0, Math.PI * 2); l.stroke();
    l.strokeStyle = last ? '#ffffff' : strain > 0.6 ? '#ff8a6a' : CHAIN_IRON[1]; l.lineWidth = 1; l.beginPath(); l.ellipse(hx, hy, 4, 2, 0, 0, Math.PI * 2); l.stroke();
    l.fillStyle = CHAIN_IRON[2]; l.fillRect(Math.round(hx) - 3, Math.round(hy) - 2, 2, 1);
  }
  // Испытание «Спящий великан»: the ground over him leans. `gullyBand`: a stripe of the ground along the slope, `a`..`b` px to
  // the side of the gully's middle line, by rows of two pixels. `giantGround`: the slope's light and shade over the whole
  // field, the gully with its turf rims, arrowheads streaming down it, pebbles rolling on both sides. `giantOver`: which way
  // to step out of it. `rollFoe`: a foe head over heels, turned by eighths; `rollDust`: the dust it kicks up
  const gullyWind = q => Math.round(Math.sin(q * 0.031) * 4 + Math.sin(q * 0.083 + 1.3) * 2);   // it winds a little, px aside at `q` px along
  function gullyBand(cx, cy, ux, uy, a, b, col) {
    l.fillStyle = col;
    if (Math.abs(uy) < 0.01) { const y0 = ux > 0 ? a : -b, h = Math.round(b - a); for (let x = 0; x < W; x += 2) l.fillRect(x, Math.round(cy + y0) + (ux > 0 ? 1 : -1) * gullyWind((x - Math.round(cx)) * ux), 2, h); return; }
    const w = Math.round((b - a) / Math.abs(uy)), o = (uy > 0 ? -b : a) / Math.abs(uy);
    for (let y = 0; y < H; y += 2) { const x = Math.round(cx + (y - cy) * ux / uy + o) - Math.sign(uy) * gullyWind((y - Math.round(cy)) / uy); if (x < W && x + w > 0) l.fillRect(x, y, w, 2); }
  }
  let leanGrad = null;
  function giantDepth(s) {   // how deep the gully has sunk, 0..1
    const G = s.giant, C = CONFIG.giant;
    return G.st === 'warn' ? G.set ? 0.45 + 0.55 * Math.min(1, (G.t - C.warn + C.set) / 0.25) : 0.45 * Math.min(1, G.t / 0.6) : G.st === 'lean' ? 1 : Math.max(0, 1 - Math.max(0, G.t - 0.5) / 1.3);
  }
  function giantRow(s, G) { const C = CONFIG.giant; return G.st === 'warn' ? G.t * 26 : G.st === 'lean' ? C.warn * 26 + G.t * 130 : C.warn * 26 + C.lean * 130; }   // how far the arrowheads have run
  function giantGround(s, X, Y) {
    const G = s.giant, C = CONFIG.giant, ux = Math.cos(G.a), uy = Math.sin(G.a), dir = Math.round(G.a / (Math.PI / 4)) % 8, dp = giantDepth(s), HW = C.half * PPU, L = Math.abs(ux) * W / 2 + Math.abs(uy) * H / 2;
    if (dp <= 0) return;
    const shake = G.st === 'warn' && !s.over ? Math.round(Math.sin(s.t * 40) * 1) : 0, cx = X(G.x) + shake, cy = Y(G.y) + 8;
    const k = G.st === 'lean' ? G.k : G.st === 'warn' ? 0.35 * dp : 0;
    if (k > 0) {   // the high side catches the light, the low side falls into shade
      if (!leanGrad || leanGrad.d !== dir || leanGrad.w !== W || leanGrad.h !== H) {
        leanGrad = l.createLinearGradient(W / 2 - ux * L, H / 2 - uy * L, W / 2 + ux * L, H / 2 + uy * L); leanGrad.d = dir; leanGrad.w = W; leanGrad.h = H;
        leanGrad.addColorStop(0, 'rgba(255,240,196,0.26)'); leanGrad.addColorStop(0.45, 'rgba(255,240,196,0)'); leanGrad.addColorStop(0.55, 'rgba(14,6,30,0)'); leanGrad.addColorStop(1, 'rgba(14,6,30,0.5)');
      }
      l.globalAlpha = k; l.fillStyle = leanGrad; l.fillRect(0, 0, W, H); l.globalAlpha = 1;
    }
    // the gully: worn earth, darkest down the middle, a lit rim of turf on one side, a shaded one on the other
    gullyBand(cx, cy, ux, uy, -HW - 3, HW + 3, `rgba(20,10,16,${(0.2 * dp).toFixed(3)})`);
    gullyBand(cx, cy, ux, uy, -HW, HW, `rgba(58,34,20,${(0.42 * dp).toFixed(3)})`);
    gullyBand(cx, cy, ux, uy, -HW * 0.55, HW * 0.55, `rgba(24,12,14,${(0.3 * dp).toFixed(3)})`);
    const up = -uy + ux * 0.4 > 0 ? 1 : -1;   // which side of it faces the light
    gullyBand(cx, cy, ux, uy, up > 0 ? HW - 2 : -HW, up > 0 ? HW : -HW + 2, `rgba(255,232,180,${(0.4 * dp).toFixed(3)})`);
    gullyBand(cx, cy, ux, uy, up > 0 ? -HW : HW - 3, up > 0 ? -HW + 3 : HW, `rgba(10,4,12,${(0.5 * dp).toFixed(3)})`);
    for (let i = -18; i < 18; i++) for (const sd of [-1, 1]) {   // clods and tufts along the rims
      const q = i * 22 + hash(i, sd + G.a) * 16, r = (HW + 1 + hash(i + 40, sd) * 4) * sd + gullyWind(q), x = Math.round(cx + ux * q - uy * r), y = Math.round(cy + uy * q + ux * r), z = 2 + Math.floor(hash(i, sd + 9) * 3);
      if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
      l.fillStyle = `rgba(30,16,12,${(0.8 * dp).toFixed(3)})`; l.fillRect(x - 1, y, z + 2, 3); l.fillStyle = `rgba(${i % 3 ? '122,86,52' : '150,132,74'},${dp.toFixed(3)})`; l.fillRect(x, y - 1, z, 2);
    }
    const late = G.st === 'warn' && G.set && Math.floor(s.t * 10) % 2 === 0, hot = G.st === 'lean' || late ? 8 : 0, step = 34, run = giantRow(s, G) % step;
    l.globalAlpha = (G.st === 'doze' ? 0.5 : G.st === 'warn' && !G.set ? 0.55 + 0.25 * Math.sin(s.t * 9) : 0.9) * Math.min(1, dp * 2);
    for (let i = -11; i <= 11; i++) {
      const q = i * step + run, r = gullyWind(q), x = Math.round(cx + ux * q - uy * r), y = Math.round(cy + uy * q + ux * r);
      if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
      l.drawImage(SP.giantChev[dir + hot].n, x - 8, y - 8);
    }
    l.globalAlpha = 1;
    if (G.st !== 'lean') return;
    for (let i = 0; i < 26; i++) {   // loose stones bounding down the slope
      const v = 0.8 + 0.7 * hash(i, 3), q = G.t * C.roll * PPU * v, w = W + 40, m = H + 40, x = (((hash(i, 1) * w + ux * q + X(0)) % w) + w) % w - 20, y = (((hash(i, 2) * m + uy * q + Y(0)) % m) + m) % m - 20, hop = Math.round(Math.abs(Math.sin(G.t * 9 * v + i)) * 4), z = i % 4 ? 2 : 3;
      l.globalAlpha = Math.min(1, G.k * 1.4) * 0.9; l.fillStyle = 'rgba(12,6,16,0.5)'; l.fillRect(Math.round(x), Math.round(y) + 2, z + 1, 1);
      l.fillStyle = '#4a3a34'; l.fillRect(Math.round(x), Math.round(y) - hop, z, z); l.fillStyle = '#b8a88e'; l.fillRect(Math.round(x), Math.round(y) - hop, z - 1, 1);
    }
    l.globalAlpha = 1;
  }
  function giantLights(s, X, Y, light) {   // the arrowheads are seen in the dark
    const G = s.giant, ux = Math.cos(G.a), uy = Math.sin(G.a), run = giantRow(s, G) % 34, dp = giantDepth(s);
    for (let i = -11; i <= 11; i += 1) { const q = i * 34 + run, x = X(G.x) + ux * q, y = Y(G.y) + 8 + uy * q; if (x > -20 && y > -20 && x < W + 20 && y < H + 20) light(x, y, 22, 0.55 * dp); }
  }
  function giantOver(s, X, Y) {
    const G = s.giant, C = CONFIG.giant, h = s.hero;
    if (G.st !== 'warn' || !G.set) return;
    const ux = Math.cos(G.a), uy = Math.sin(G.a), la = (h.x - G.x) * -uy + (h.y - G.y) * ux;
    if (Math.abs(la) > C.half + h.r) return;
    const dir = Math.round(G.a / (Math.PI / 4)), out = Math.round(2 + 4 * ((s.t * 3) % 1));
    for (const sd of [-1, 1]) {   // out of it, this way or that
      const r = C.half * PPU + 12 + out - la * PPU * sd, x = Math.round(X(h.x) - uy * sd * r), y = Math.round(Y(h.y) + 4 + ux * sd * r);
      l.drawImage(SP.giantChev[(dir + sd * 2 + 8) % 8].n, x - 8, y - 8);
    }
  }
  function rollDust(s, x, y, ph) {
    const G = s.giant; if (!G) return;
    const ux = Math.cos(G.a), uy = Math.sin(G.a);
    for (let i = 0; i < 3; i++) { const q = (s.t * 3 + i / 3 + ph) % 1; l.fillStyle = `rgba(214,190,150,${(0.6 * (1 - q)).toFixed(3)})`; const z = 2 + Math.round(q * 2); l.fillRect(Math.round(x - ux * (6 + q * 12) + (i - 1) * 3), Math.round(y - uy * (5 + q * 9) - q * 5), z, z); }
  }
  function rollFoe(s, a, d, sx, sy, sz, fr, ice, flip) {
    const list = SP[d.sprite], fs = list[((fr % list.length) + list.length) % list.length], wt = a.flash > 0, down = !(a.rollV > 0), img = wt ? (flip ? fs.wf : fs.wn) : ice ? icy(flip ? fs.f : fs.n) : flip ? fs.f : fs.n;
    const ang = down ? (a.rollA < 0 ? -1 : 1) * Math.PI / 2 : Math.round(a.rollA / Math.PI * 4) * Math.PI / 4, hop = down ? 0 : Math.round(Math.abs(Math.sin(a.rollA)) * 4 * Math.min(1, a.rollV / 30)), foot = Math.round(sy + sz.h / 2 - 1);
    pxEllipse(l, sx, foot, Math.round(Math.max(fs.w, fs.h) * 0.4), 2, 'rgba(10,6,20,0.45)');
    if (!down && a.rollV > 20 && !ice) rollDust(s, sx, foot, a.phase);
    l.save(); l.translate(Math.round(sx), Math.round(sy - hop + (down ? sz.h / 2 - fs.w / 2 : 0))); l.rotate(ang); l.drawImage(img, -Math.floor(fs.w / 2), -Math.floor(fs.h / 2)); l.restore();
    if (down && !ice) dazeStars(sx, Math.round(sy) - 5, s.t * 5 + a.phase, 1);
  }
  function drawRiled(s, X, Y) {   // up again, and angry: a red cross vein pops over the head, steam puffs off it
    for (const e of s.enemies) {
      if (!(e.rileT > 0) || e.dazeT > 0.1 || e.dead || e.under || e.rollV > 0) continue;
      const sx = Math.round(X(e.x)), sy = Y(e.y); if (sx < -10 || sy < -20 || sx > W + 10 || sy > H + 30) continue;
      const sp = SP[e.spr || ENEMIES[e.type].sprite], y = Math.round(sy - (sp ? sp[0].h : 12) / 2) - 5, big = Math.floor(s.t * 6 + e.id) % 3 === 0 ? 1 : 0, q = (s.t * 1.8 + e.id * 0.37) % 1;
      l.globalAlpha = Math.min(1, e.rileT * 2);
      const V = [[0, 1], [1, 1], [1, 0], [3, 0], [3, 1], [4, 1], [0, 3], [1, 3], [1, 4], [3, 4], [3, 3], [4, 3]];
      l.fillStyle = '#4a0a14'; for (const [i, j] of V) l.fillRect(sx + 1 + i, y - big + j, 3, 2);
      l.fillStyle = big ? '#ff9a5a' : '#ff4a3a'; for (const [i, j] of V) l.fillRect(sx + 2 + i, y - big + j, 1, 1);
      l.globalAlpha *= 0.7 * (1 - q); l.fillStyle = '#f4ece0'; l.fillRect(sx - 4 - Math.round(q * 4), y + 3 - Math.round(q * 6), 2 + Math.round(q * 2), 2);
    }
    l.globalAlpha = 1;
  }
  function giantThudFx(f, X, Y) {   // he settles: the ground jumps, dust all along the gully and a ring of it far out
    const t = f.t / f.life, q = 1 - (1 - t) * (1 - t), x = X(f.x), y = Y(f.y) + 8;
    for (let j = 0; j < 2; j++) {
      const r = (30 + 150 * q) * (1 - j * 0.3), n = 44 - j * 12;
      l.fillStyle = `rgba(${j ? '255,240,205' : '196,170,130'},${(0.75 * (1 - t)).toFixed(3)})`;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + j * 0.07; l.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.62 - Math.sin(Math.PI * t) * 3), 3, 2); }
    }
    for (let i = 0; i < 30; i++) {
      const px = hash(i, 5) * W, py = hash(i, 6) * H, z = 3 + Math.round(3 * q), u = Math.round(Math.sin(Math.PI * Math.min(1, t * 1.3)) * (4 + 6 * hash(i, 7)));
      l.fillStyle = `rgba(206,184,146,${(0.5 * (1 - t)).toFixed(3)})`; l.fillRect(Math.round(px), Math.round(py) - u, z, z - 1); l.fillStyle = `rgba(70,50,36,${(0.7 * (1 - t)).toFixed(3)})`; l.fillRect(Math.round(px) + 3, Math.round(py) - u * 2, 2, 2);
    }
  }
  function giantZzFx(f, X, Y) {   // fast asleep again: three Zs rise out of the ground
    for (let i = 0; i < 3; i++) {
      const q = (f.t - i * 0.4) / 1.4; if (q <= 0 || q >= 1) continue;
      const z = 2 + (i > 0 ? 1 : 0), x = Math.round(X(f.x) + 16 + i * 14 + Math.sin(q * 5 + i) * 3), y = Math.round(Y(f.y) - 6 - i * 10 - q * 26);
      for (const [ox, c] of [[1, '#1a1026'], [0, '#dff0ff']]) { l.globalAlpha = Math.min(1, q * 5, (1 - q) * 3); l.fillStyle = c; for (const [a, b] of [[0, 0], [1, 0], [2, 0], [3, 0], [2, 1], [1, 2], [0, 3], [1, 3], [2, 3], [3, 3]]) l.fillRect(x + a * z + ox, y + b * z + ox, z, z); }
    }
    l.globalAlpha = 1;
  }
  // Испытание «Дырявый пояс»: the weapon that fell, drawn by its own icon. `beltPic`: the icon at a tilt, a pale line round
  // it if `line`; `beltGround`: the mark under it: a dent, clods, a ring at arm's reach that runs out with the time left,
  // ripples out to where it draws the foes from; `drawBelt`: it stands in the ground, quivering at first, a glint on it,
  // a pillar of light over it; `beltOver` (over the crowd): the weapon loose at his hip, in the air, or its outline
  // through those who hide it, and question marks over the gapers
  const BELT_ASK = ['111', '..1', '.11', '...', '.1.'];
  function beltPic(id, x, y, rot, k, al, line) {
    const sp = SP[WEAPONS[id].icon][0], out = line ? outlined(sp.n, false) : null;
    l.save(); l.globalAlpha = al; l.translate(Math.round(x), Math.round(y)); if (rot) l.rotate(rot); if (k !== 1) l.scale(k, k);
    if (out) l.drawImage(out, -Math.round(sp.w / 2) - 1, -Math.round(sp.h / 2) - 1);
    l.drawImage(sp.n, -Math.round(sp.w / 2), -Math.round(sp.h / 2)); l.restore(); l.globalAlpha = 1;
  }
  function beltGround(s, X, Y) {
    const b = s.belt, C = CONFIG.belt, x = Math.round(X(b.x)), y = Math.round(Y(b.y)) + 9;
    if (b.st === 'fall') {   // its shadow runs ahead to where it will stick
      const k = b.t / C.fall, sx = X(b.x0 + (b.x - b.x0) * k), sy = Y(b.y0 + (b.y - b.y0) * k) + 10;
      l.globalAlpha = 0.45; pxEllipse(l, Math.round(sx), Math.round(sy), 4 + Math.round(3 * k), 2, '#120a1c');
      l.globalAlpha = 0.5 * k; l.fillStyle = '#ffd54a'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + s.t * 3; l.fillRect(Math.round(x + Math.cos(a) * 12), Math.round(y + Math.sin(a) * 7), 2, 1); }
      l.globalAlpha = 1; return;
    }
    if (b.st !== 'lie') return;
    const wait = s.weapons.length ? C.wait : C.alone, left = Math.max(0, 1 - b.t / wait), R = Math.round(C.reach * PPU), sq = 0.62, n = 40, late = b.t > wait - 4 && Math.floor(s.t * 6) % 2 === 0;
    for (let j = 0; j < 2; j++) {   // ripples: the crowd hears of it
      const q = ((s.t * 0.45 + j * 0.5) % 1), r = R + (C.lure * PPU - R) * q, m = Math.round(22 + 26 * q);
      if (b.t < C.gape) break;
      l.fillStyle = '#ffc890'; l.globalAlpha = 0.4 * (1 - q) * Math.min(1, q * 6);
      for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2 + j * 0.06; l.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * sq), 2, 1); }
    }
    l.globalAlpha = 0.28; pxEllipse(l, x, y, R - 2, Math.round((R - 2) * sq), '#5a3410');
    for (let i = 0; i < n; i++) {   // the ring at arm's reach: gold for the time left
      const a = -Math.PI / 2 + i / n * Math.PI * 2, on = i < n * left, px = Math.round(x + Math.cos(a) * R), py = Math.round(y + Math.sin(a) * R * sq);
      l.globalAlpha = on ? 0.95 : 0.35; l.fillStyle = '#120a1c'; l.fillRect(px - 1, py, 5, 3); l.fillStyle = on ? (late ? '#ff7a4a' : '#ffd54a') : '#8a6a4a'; l.fillRect(px, py, 3, 1);
    }
    l.globalAlpha = 0.8; pxEllipse(l, x, y, 8, 3, '#1c1008'); l.globalAlpha = 1;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.4; l.fillStyle = i % 2 ? '#7a5230' : '#4e3018'; l.fillRect(Math.round(x + Math.cos(a) * 9) - 1, Math.round(y + Math.sin(a) * 4), 3, 2); }
  }
  function drawBelt(s, b, X, Y) {
    const C = CONFIG.belt, x = Math.round(X(b.x)), y = Math.round(Y(b.y)), q = Math.max(0, 1 - b.t / 0.45), sh = q > 0 ? Math.sin(b.t * 60) * 0.3 * q : 0, up = Math.round(Math.sin(s.t * 3) * 1), beam = 0.16 + 0.07 * Math.sin(s.t * 4);
    l.globalCompositeOperation = 'lighter';
    for (const [w, h, a] of [[10, 34, 0.5], [6, 46, 0.8], [2, 58, 1]]) for (let i = 0; i < h; i += 2) { l.fillStyle = `rgba(255,214,120,${(beam * a * (1 - i / h)).toFixed(3)})`; l.fillRect(x - w / 2, y + 6 - i, w, 2); }
    l.globalCompositeOperation = 'source-over';
    beltPic(b.w.id, x, y - 1 + (q > 0 ? 0 : up * 0), sh, 1, 1, true);
    l.fillStyle = '#3a2210'; l.fillRect(x - 6, y + 7, 12, 3); l.fillStyle = '#6a4424'; l.fillRect(x - 5, y + 7, 4, 1); l.fillRect(x + 1, y + 8, 4, 1);   // the earth it stands in
    const g = (s.t * 0.8) % 1;   // the glint slides up it
    if (g < 0.4) { const gx = x - 5 + Math.round(g / 0.4 * 9), gy = y + 5 - Math.round(g / 0.4 * 10), z = g > 0.12 && g < 0.28 ? 3 : 1; l.fillStyle = '#ffffff'; l.fillRect(gx - z, gy, z * 2 + 1, 1); l.fillRect(gx, gy - z, 1, z * 2 + 1); }
  }
  function beltOver(s, X, Y) {
    const b = s.belt, C = CONFIG.belt, h = s.hero;
    if (b.st === 'slip') {
      const id = s.weapons[b.i].id, q = Math.min(1, b.t / C.slip), side = h.facing > 0 ? -1 : 1, x = X(h.x) + side * 8, y = Y(h.y) + 1 + 5 * q;
      l.fillStyle = '#120a1c'; l.fillRect(Math.round(x) - side * 2 - 1, Math.round(y) - 10, 3, 6); l.fillStyle = '#a06a3a'; l.fillRect(Math.round(x) - side * 2, Math.round(y) - 10, 1, 5);   // the strap it hangs by
      beltPic(id, x, y, side * (0.3 + 0.7 * q) + Math.sin(s.t * 15) * 0.22 * (0.4 + q), 0.75 + 0.25 * q, 1, true);
      const g = b.t * 3.2 % 1;   // threads and studs jump off it
      for (let i = 0; i < 3; i++) { l.fillStyle = i ? '#ffd54a' : '#c08a54'; l.globalAlpha = 1 - g; l.fillRect(Math.round(x + side * (2 + i * 3) * g * 2), Math.round(y - 8 - 7 * g + 16 * g * g + i), 2, 1); }
      l.globalAlpha = 1; return;
    }
    if (b.st === 'fall' || b.st === 'home') {
      const back = b.st === 'home', k = Math.min(1, b.t / (back ? C.home : C.fall));
      for (let i = 3; i >= 0; i--) {   // three ghosts trail it
        const q = Math.max(0, k - i * 0.07), e = back ? q * q : q, tx = back ? h.x : b.x, ty = back ? h.y : b.y;
        const x = X(b.x0 + (tx - b.x0) * e), y = Y(b.y0 + (ty - b.y0) * e) - Math.sin(q * Math.PI) * (back ? 30 : 42);
        beltPic(b.w.id, x, y, q * (back ? 12.566 : 9.425), 1, i ? 0.32 - i * 0.08 : 1, !i);
      }
      return;
    }
    beltPic(b.w.id, X(b.x), Y(b.y) - 1, 0, 1, 0.45, true);   // seen through those who crowd round it
    let n = 0;
    for (const e of s.enemies) {   // they wonder what it is
      if (n >= 7 || e.dead || e.boss || e.prop || e.sleep || e.under) continue;
      const dx = e.x - b.x, dy = e.y - b.y, d2 = dx * dx + dy * dy, near = C.stop + 12;
      if (d2 > near * near || b.t < C.gape + 0.3) continue;
      const p = s.t * 1.3 + e.id * 0.37, on = p % 1;
      n++;
      if (on > 0.62) continue;
      const x = Math.round(X(e.x)) - 3, y = Math.round(Y(e.y)) - 22 - Math.round(Math.sin(Math.min(1, on * 5) * 1.5708) * 4);
      l.fillStyle = '#120a1c'; l.fillRect(x - 1, y - 1, 8, 12);
      l.fillStyle = '#ffe9a0'; for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (BELT_ASK[r][c] === '1') l.fillRect(x + c * 2, y + r * 2, 2, 2);
    }
  }
  // the rested weapon is quick in his hand: gold sparks circle him and rise, fewer as it wears off
  function beltEager(s, X, Y) {
    let q = 0; for (const w of s.weapons) q = Math.max(q, w.eagerT || 0);
    if (!(q > 0) || s.over) return;
    const x = X(s.hero.x), y = Y(s.hero.y) + 8, n = 3 + Math.ceil(q);
    for (let i = 0; i < n; i++) {
      const p = (s.t * 1.1 + i / n) % 1, a = i * 2.4 + s.t * 4, r = 13 - 4 * p;
      l.globalAlpha = Math.min(1, q) * (1 - p); l.fillStyle = i % 3 ? '#ffd54a' : '#fff6d0';
      l.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.45 - 26 * p), i % 3 ? 1 : 2, 2);
    }
    l.globalAlpha = 1;
  }
  // Испытание «Око сумрака»: an eye on the ground round the hero. `stareOpen`: how far its lids are apart, 0..1: a third a
  // beat while it opens, wide as it looks. The first pass, under everything: the dark between the lids, the iris with the
  // hero in its pupil, the lids and lashes. The second, over the night and the crowd: the field outside the lids goes dim
  // while it looks, the lids and the iris once more, thin; three lights over his head count the beats
  const STARE_LID = '#b98cff', STARE_IRIS = '#ffcf5a', STARE_RED = '#ff5a4a';
  function stareOpen(w) {
    const C = CONFIG.stare, e = q => { q = Math.max(0, Math.min(1, q)); return q * (2 - q); };
    if (w.st === 'open') { const b = w.t / C.warn * C.beats, i = Math.floor(b); return Math.min(0.84, (i + e((b - i) * 2.4)) / C.beats * 0.84); }
    return w.st === 'look' ? 0.84 + 0.16 * e(w.t / 0.12) : 1 - e(w.t / C.shut);
  }
  function drawStare(s, X, Y, over) {
    const w = s.stare, C = CONFIG.stare, R = Math.round(C.r * PPU), H0 = C.h * PPU, cx = Math.round(X(w.x)), cy = Math.round(Y(w.y)), o = stareOpen(w), look = w.st === 'look';
    const born = w.st === 'open' ? Math.min(1, w.t / 0.3) : 1, a = w.st === 'shut' ? 1 - w.t / C.shut * 0.6 : born, reach = 2 * Math.max(2, Math.round(R / 2 * (w.st === 'open' ? 0.3 + 0.7 * Math.min(1, w.t / 0.35) : 1)));   // it grows out from the middle
    const half = dx => { const q = dx / reach; return H0 * o * (1 - q * q); }, sag = dx => { const q = dx / reach; return (1 - o) * H0 * 0.2 * (1 - q * q); };   // a lid's height at dx, and how the shut lids hang
    const red = w.seen && look, lid = red ? STARE_RED : STARE_LID, hue = red ? STARE_RED : look ? STARE_IRIS : '#c9a0ff';
    if (over && look) {   // all but what lies between the lids goes dim
      const k = Math.min(1, w.t / 0.15) * 0.42;
      l.fillStyle = `rgba(14,4,30,${k.toFixed(3)})`;
      if (cx - R > 0) l.fillRect(0, 0, cx - R, H);
      if (cx + R < W) l.fillRect(cx + R, 0, W - cx - R, H);
      for (let dx = -R; dx < R; dx += 2) { const h = Math.round(half(dx + 1)); l.fillRect(cx + dx, 0, 2, Math.max(0, cy - h)); l.fillRect(cx + dx, cy + h, 2, Math.max(0, H - cy - h)); }
    }
    if (!over) {   // between the lids: a deep violet, a pale light over it while it looks
      l.fillStyle = `rgba(24,8,46,${((look ? 0.4 : 0.5) * a).toFixed(3)})`;
      for (let dx = -reach; dx < reach; dx += 2) { const h = Math.round(half(dx + 1)); if (h > 0) l.fillRect(cx + dx, Math.round(cy + sag(dx + 1)) - h, 2, h * 2); }
    }
    // the iris: round the hero's feet, held between the lids; it draws together as it looks, its rim runs out with the time left
    const hx = Math.round(X(s.hero.x)), hy = Math.round(Y(s.hero.y + CONFIG.bog.foot)), lx = Math.max(-R * 0.75, Math.min(R * 0.75, hx - cx)), ly = Math.max(-half(lx) * 0.5, Math.min(half(lx) * 0.5, hy - cy));
    const ix = cx + lx, iy = Math.round(cy + ly + sag(lx)), q = look ? Math.min(1, w.t / C.look) : 0, r = (look ? 50 - 12 * Math.min(1, w.t / 0.3) : 50) + (red ? Math.sin(s.t * 40) * 1.5 : 0), sq = 0.62;
    const inside = (x, y) => Math.abs(x - cx) < reach && Math.abs(y - cy - sag(x - cx)) < half(x - cx) - 1;
    if (o > 0.06) {
      if (!over) for (let dy = -Math.ceil(r * sq); dy < r * sq; dy += 2) {   // its body, and the pupil he stands in
        const t = dy / (r * sq), wd = r * Math.sqrt(Math.max(0, 1 - t * t)), tp = dy / (r * 0.36 * sq), wp = Math.abs(tp) < 1 ? r * 0.36 * Math.sqrt(1 - tp * tp) : 0;
        for (const [c, al, ww] of [[hue, 0.24, wd], ['#12061e', 0.55, wp]]) {
          if (ww < 1) continue;
          let x0 = Math.round(ix - ww), x1 = Math.round(ix + ww); while (x0 < x1 && !inside(x0, iy + dy)) x0++; while (x1 > x0 && !inside(x1, iy + dy)) x1--;
          l.globalAlpha = al * a; l.fillStyle = c; if (x1 > x0) l.fillRect(x0, iy + dy, x1 - x0, 2);
        }
      }
      if (!over) for (let i = 0; i < 40; i++) {   // the spokes of the iris
        const g = i / 40 * Math.PI * 2 + s.t * (look ? 0.5 : 0.15), c = Math.cos(g), sn = Math.sin(g) * sq, r0 = r * (i % 2 ? 0.5 : 0.42), r1 = r * (i % 2 ? 0.8 : 0.94);
        l.fillStyle = hue; l.globalAlpha = (i % 2 ? 0.34 : 0.5) * a * (look ? 1.3 : 1);
        for (let d = r0; d < r1; d += 2) { const x = Math.round(ix + c * d), y = Math.round(iy + sn * d); if (inside(x, y)) l.fillRect(x, y, 2, 1); }
      }
      const n = 72, left = look ? Math.ceil(n * (1 - q)) : n;
      for (let i = 0; i < n; i++) {   // its rim
        const g = -Math.PI / 2 + i / n * Math.PI * 2, x = Math.round(ix + Math.cos(g) * r), y = Math.round(iy + Math.sin(g) * r * sq);
        if (!inside(x, y)) continue;
        const on = i < left;
        l.globalAlpha = a * (over ? 0.5 : 1) * (on ? 1 : 0.25); l.fillStyle = '#12061e'; l.fillRect(x - 1, y, 4, 2); l.fillStyle = on ? hue : '#6a4a90'; l.fillRect(x, y, 2, 1);
      }
      if (!over) for (let i = 0; i < 28; i++) { const g = i / 28 * Math.PI * 2, x = Math.round(ix + Math.cos(g) * r * 0.36), y = Math.round(iy + Math.sin(g) * r * 0.36 * sq); if (inside(x, y)) { l.globalAlpha = 0.8 * a; l.fillStyle = '#12061e'; l.fillRect(x - 1, y - 1, 3, 2); } }   // the pupil's edge
    }
    // the lids: a dark edge, the violet line, lashes fanning out of them
    const line = (c, th, al) => { l.globalAlpha = al * a; l.fillStyle = c; for (let dx = -reach; dx < reach; dx += 2) { const h = half(dx + 1), y = sag(dx + 1); l.fillRect(cx + dx, Math.round(cy + y - h - th / 2), 2, th); if (o > 0.03) l.fillRect(cx + dx, Math.round(cy + y + h - th / 2), 2, th); } };
    if (over) line(lid, 1, 0.55); else { line('#12061e', 6, 0.6); line(red ? '#a01e3a' : '#7a4ac8', 4, 0.9); line(red ? '#ffb0a0' : '#dcc0ff', 1, 0.95); }
    if (!over) for (let j = 0; j < 2; j++) for (let i = -4; i <= 4; i++) {
      if (j && i % 2 || born < 1) continue;   // fewer below
      const dx = i * reach / 5, up = j ? 1 : -1, y0 = cy + sag(dx) + up * half(dx), L = (j ? 6 : 11) + 3 * Math.sin(s.t * 3 + i) * (look ? 0 : 0.4), bx = i * (j ? 0.8 : 1.3);
      for (const [c, th, al] of [['#12061e', 3, 0.5], [lid, 2, 0.9]]) { l.globalAlpha = al * a; l.fillStyle = c; for (let d = 2; d < L; d++) l.fillRect(Math.round(cx + dx + bx * d / 3) - (th >> 1), Math.round(y0 + up * d), th, 1); }
    }
    l.globalAlpha = 1;
    if (over && w.st === 'open') for (let i = 0; i < C.beats; i++) {   // the beats, over his head
      const on = i <= w.beat, last = i === w.beat ? Math.max(0, 1 - (w.t / C.warn * C.beats - i) * 3) : 0, x = Math.round(X(s.hero.x)) + (i - (C.beats - 1) / 2) * 9 - 2, y = Math.round(Y(s.hero.y)) - 38 - Math.round(last * 3);
      l.fillStyle = '#12061e'; l.fillRect(x - 1, y - 1, 7, 7); l.fillStyle = on ? last > 0.4 ? '#ffffff' : STARE_IRIS : '#4a3468'; l.fillRect(x, y, 5, 5); if (on) { l.fillStyle = '#fff2c0'; l.fillRect(x + 1, y + 1, 2, 1); }
    }
  }
  // Элита-подменыш: two threads between it and the hero, each bowed out to its own side, sparks running along them: his
  // (blue) to its place, its own (coral) to his. A pale outline of each already stands where he will be, a ring turning at
  // its feet; the threads pale and tremble as he nears the end of their reach. In the air each trails its thread behind it
  const SWAP_HUE = ['#7ee8ff', '#ff9a70'];
  function swapDot(x, y, c, a, big) {
    x = Math.round(x); y = Math.round(y);
    l.globalAlpha = a * 0.6; l.fillStyle = '#0c0a18'; l.fillRect(x - 1, y - 1, big ? 5 : 4, big ? 5 : 4);
    l.globalAlpha = a; l.fillStyle = c; l.fillRect(x, y, big ? 3 : 2, big ? 3 : 2);
  }
  function drawSwap(s, X, Y) {
    const T = CONFIG.elite.traits.swap, h = s.hero;
    if (s.over) return;
    if (s.swap) {
      const w = s.swap, q = Math.min(1, w.t / T.air), x0 = X(w.x0), y0 = Y(w.y0), dx = X(w.x1) - x0, dy = Y(w.y1) - y0;
      for (let i = 0; i < 18; i++) {
        const v = q - i * 0.035; if (v < 0) break;
        const k = v * v * (3 - 2 * v), o = Math.sin(v * Math.PI) * T.bow, up = Math.sin(v * Math.PI), a = 0.9 * (1 - i / 18);
        swapDot(x0 + dx * k - dy * o, y0 + dy * k + dx * o - up * 30 + 6, SWAP_HUE[0], a, i < 5);
        swapDot(x0 + dx * (1 - k) + dy * o, y0 + dy * (1 - k) - dx * o - up * 24 + 6, SWAP_HUE[1], a, i < 5);
      }
      l.globalAlpha = 1;
      return;
    }
    for (const e of s.enemies) {
      if (e.dead || e.trait !== 'swap' || !(e.swapT > 0)) continue;
      const k = 1 - e.swapT / T.windup, d = Math.hypot(h.x - e.x, h.y - e.y), pull = Math.max(0, Math.min(1, (d / T.near - 0.95) / (T.slip - 0.95)));
      const hx = X(h.x), hy = Y(h.y), ex = X(e.x), ey = Y(e.y), dx = ex - hx, dy = ey - hy, len = Math.hypot(dx, dy) || 1, n = Math.max(6, Math.round(len / 5));
      const grow = Math.min(1, k * 4), a = (0.6 + 0.4 * k) * (1 - 0.55 * pull), last = e.swapT < 0.22 && Math.floor(s.t * 18) % 2, march = s.t * (16 + 26 * k);
      for (let j = 0; j < 2; j++) {
        const m = Math.max(1, Math.round(n * grow)), P = i => {   // each grows out from its own end
          const u = i / n, v = j ? 1 - u : u, o = Math.sin(v * Math.PI) * T.bow * (1 - 0.6 * pull) * (j ? -1 : 1), jit = pull > 0.4 ? Math.sin(s.t * 60 + i * 2) * 1.5 * pull : 0;
          return [hx + dx * v - dy * o - dy / len * jit, hy + dy * v + dx * o + dx / len * jit + 6];
        };
        for (const [c, w, al] of [['#0c0a18', 4, 0.5], [last ? '#ffffff' : SWAP_HUE[j], 2, 1]]) {
          l.strokeStyle = c; l.lineWidth = w; l.globalAlpha = a * al; l.beginPath(); l.moveTo(P(0)[0], P(0)[1]);
          for (let i = 1; i <= m; i++) { const [x, y] = P(i); l.lineTo(x, y); }
          l.stroke();
        }
        for (let i = ((march % 7) + 7) % 7; i < m; i += 7) { const [x, y] = P(i); swapDot(x - 1, y - 1, '#ffffff', a, true); }   // sparks running along it
      }
      l.globalAlpha = 1; l.lineWidth = 1;
      const rg = (x, y, r, c) => {
        l.strokeStyle = '#0c0a18'; l.globalAlpha = 0.5 * a; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = last ? '#ffffff' : c; l.globalAlpha = a; l.lineWidth = 1; l.setLineDash([4, 3]); l.lineDashOffset = -march; l.beginPath(); l.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2); l.stroke(); l.setLineDash([]);
      };
      const list = SP[ENEMIES[e.type].sprite], es = list[0], z = (es.w > 24 ? 1.5 : 2) * (e.grow || 1), hs = SP[heroSprite(s)][4], el = hx > ex, eh = Math.round(es.h * z), hl = h.facing < 0;
      rg(hx, hy + 12, Math.max(12, Math.round(es.w * z * 0.4)), SWAP_HUE[1]); rg(ex, ey + Math.round(eh / 2) - (z - 1) * 4, Math.max(12, Math.round(es.w * z * 0.5)), SWAP_HUE[0]);
      l.globalAlpha = Math.min(1, k * 2.5) * (0.6 + 0.3 * Math.sin(s.t * 14));   // who will stand where
      const eo = outlined(el ? es.f : es.n, true), ho = outlined(hl ? hs.f : hs.n, true);
      l.drawImage(eo, Math.round(hx - eo.width * z / 2), Math.round(hy + 12 - eh - z), Math.round(eo.width * z), Math.round(eo.height * z));
      l.drawImage(ho, Math.round(ex - hs.w / 2) - 1, Math.round(ey + eh / 2 - (z - 1) * 4 - hs.h) - 1);
      l.globalAlpha = 1;
    }
  }
  function drawBinds(s, X, Y) {
    const T = CONFIG.elite.traits.bind;
    for (const e of s.enemies) {
      if (e.dead || e.trait !== 'bind' || !e.links || !e.links.length) continue;
      const ex = X(e.x), ey = Y(e.y) + 2, bead = Math.max(0, 1 - (s.t - e.bindHit) / 0.22);
      if (ex < -140 || ey < -140 || ex > W + 140 || ey > H + 140) continue;
      for (const k of e.links) {
        const m = s.enemies.find(o => o.id === k.id && !o.dead);
        if (!m) continue;
        const mx = X(m.x), my = Y(m.y) + 1, len = Math.hypot(mx - ex, my - ey);
        if (len < 4) continue;
        const taut = Math.max(0, Math.min(1, (Math.hypot(m.x - e.x, m.y - e.y) / T.snap - 0.72) / 0.28));
        const sag = Math.min(10, len * 0.16) * (1 - taut), grow = Math.min(1, (s.t - k.t) / 0.2);
        const qx = (ex + mx) / 2, qy = (ey + my) / 2 + sag * 2;   // the control point of the sagging curve
        const P = u => { const a = 1 - u; return [a * a * ex + 2 * a * u * qx + u * u * mx, a * a * ey + 2 * a * u * qy + u * u * my]; };
        const n = Math.max(2, Math.round(len / 2.5)), upto = Math.round(n * grow);
        l.globalCompositeOperation = 'lighter';
        for (let i = 0; i <= upto; i += 3) { const [x, y] = P(i / n); glow(x, y, 7, 'rgba(255,170,60,A)', 0.16 + 0.14 * taut); }
        l.globalCompositeOperation = 'source-over';
        const red = taut > 0.4 && Math.floor(s.t * 12 + k.id) % 2;
        for (let i = 0; i <= upto; i++) {
          const [x, y] = P(i / n), px = Math.round(x), py = Math.round(y);
          if (i % 2 === 0) {   // a link face-on: a ring with a dark eye
            l.fillStyle = CHAIN_DARK; l.fillRect(px - 2, py - 1, 4, 3);
            l.fillStyle = red ? '#ff7a4a' : CHAIN_LO; l.fillRect(px - 1, py - 1, 2, 1); l.fillRect(px - 2, py, 1, 1); l.fillRect(px + 1, py, 1, 1); l.fillRect(px - 1, py + 1, 2, 1);
            l.fillStyle = CHAIN_HI; l.fillRect(px - 1, py - 1, 1, 1);
          } else {   // and edge-on, a bright bar
            l.fillStyle = CHAIN_DARK; l.fillRect(px - 1, py - 1, 3, 2);
            l.fillStyle = red ? '#ffb08a' : CHAIN_HI; l.fillRect(px - 1, py - 1, 2, 1);
          }
        }
        if (grow < 1) {   // the hook at the head of a chain being thrown
          const [x, y] = P(upto / n);
          l.fillStyle = CHAIN_DARK; l.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5);
          l.fillStyle = CHAIN_HI; l.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
          continue;
        }
        const fy = Y(m.y) + Math.round(m.r * PPU * 0.75), fr = Math.max(4, Math.round(m.r * PPU * 0.7));   // the shackle
        l.strokeStyle = CHAIN_DARK; l.lineWidth = 3; l.beginPath(); l.ellipse(mx, fy, fr, 2.5, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = red ? '#ff7a4a' : CHAIN_LO; l.lineWidth = 1; l.beginPath(); l.ellipse(mx, fy, fr, 2.5, 0, 0, Math.PI * 2); l.stroke();
        l.fillStyle = CHAIN_HI; l.fillRect(Math.round(mx - fr * 0.6), fy - 2, 2, 1);
        if (bead > 0) {   // a blow's share running down to it
          const [x, y] = P(1 - bead);
          l.globalCompositeOperation = 'lighter'; glow(x, y, 9, 'rgba(255,210,120,A)', 0.9); l.globalCompositeOperation = 'source-over';
          l.fillStyle = '#ffffff'; l.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
        }
      }
    }
  }
  // Жадная лоза: a thorny green shoot from the hero's hand to each foe it holds, swaying a little and drooping, thorns
  // along it and a leaf here and there; while it reaches out a bright bud leads it. A coil of it rings the foe's middle.
  // Each sip sends a drop of red back down it to the hero. Let go, it withers brown back to the hand. Ненасытный вьюн:
  // darker, red-thorned, and red flowers open along it as its drinking grows
  const VINE_LOOK = {
    vine: { dark: '#13301a', mid: '#2f7a34', hi: '#7cd04a', thorn: '#e8dca0', leaf: '#5fb45a', bud: '#c8f58a' },
    gorge: { dark: '#2a0f1a', mid: '#4f7a2a', hi: '#a8d860', thorn: '#ff6e5e', leaf: '#3a8a48', bud: '#ff9a8a' },
  };
  function drawVines(s, X, Y) {
    const h = s.hero;
    if (s.over) return;
    for (const w of s.weapons) {
      if (!w.vines || WEAPONS[w.id].kind !== 'vine') continue;
      const C = VINE_LOOK[w.st.ramp ? 'gorge' : 'vine'], cx = X(h.x), cy = Y(h.y) + 4 - heroUp(s);
      w.vines.forEach((v, vi) => {
        const live = !!v.id, k = live ? v.k : (v.fk || 0) * (v.fall / VINE.fall);
        if (k <= 0.02) return;
        const fx = X(v.x), fy = Y(v.y) + 2, a = Math.atan2(fy - cy, fx - cx);
        const hx = cx + Math.cos(a) * 6, hy = cy + Math.sin(a) * 4;   // it springs from the hero's side that faces its foe, not across him
        const dx = fx - hx, dy = fy - hy, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
        if (Math.min(hx, fx) > W + 20 || Math.max(hx, fx) < -20 || Math.min(hy, fy) > H + 20 || Math.max(hy, fy) < -20) return;
        const sway = vi * 1.7 + (live ? 0 : 2);
        const P = u => {
          const b = Math.sin(u * Math.PI), o = Math.sin(u * len / 6 - s.t * 4 + sway) * 2.2 * b;
          return [hx + dx * u + nx * o, hy + dy * u + ny * o + b * Math.min(8, len * 0.08)];
        };
        const n = Math.max(2, Math.ceil(len * k / 1.3));
        if (!live) l.globalAlpha = 0.85;
        const dark = live ? C.dark : '#2e2410', mid = live ? C.mid : '#6b5a2e', hi = live ? C.hi : '#9a8450';
        for (let i = 0; i <= n; i++) { const [x, y] = P(i / n * k); l.fillStyle = dark; l.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); }
        for (let i = 0; i <= n; i++) { const [x, y] = P(i / n * k); l.fillStyle = mid; l.fillRect(Math.round(x) - 1, Math.round(y), 2, 1); l.fillStyle = hi; l.fillRect(Math.round(x), Math.round(y) - 1, 1, 1); }
        for (let d = 7, j = 0; d < len * k - 3; d += 5, j++) {   // thorns, by turns on each side, and a leaf every few
          const u = d / len, [x, y] = P(u), sd = j % 2 ? 1 : -1;
          if (j % 3 === 1) { l.fillStyle = live ? C.leaf : '#7a6634'; l.fillRect(Math.round(x + nx * sd * 3) - 1, Math.round(y + ny * sd * 3) - 1, 2, 2); }
          else { l.fillStyle = live ? C.thorn : '#8a7a58'; l.fillRect(Math.round(x + nx * sd * 2), Math.round(y + ny * sd * 2), 1, 1); }
        }
        if (w.st.ramp && live && v.sips) {   // Ненасытный вьюн: red flowers open along it as it drinks harder
          const fl = Math.min(4, Math.floor((Math.min(w.st.rampMax, 1 + w.st.ramp * v.sips) - 1) / (w.st.rampMax - 1) * 4 + 0.001));
          for (let i = 0; i < fl; i++) {
            const [x, y] = P((i + 1) / 5), px = Math.round(x), py = Math.round(y) - 1;
            l.fillStyle = '#861b2c'; l.fillRect(px - 1, py - 1, 3, 3);
            l.fillStyle = '#ff6e5e'; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
            l.fillStyle = '#ffd36a'; l.fillRect(px, py, 1, 1);
          }
        }
        l.globalAlpha = 1;
        if (!live) return;
        if (v.k < 1) {   // the bud at its head as it reaches out
          const [x, y] = P(k);
          l.fillStyle = C.dark; l.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
          l.fillStyle = C.bud; l.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
          return;
        }
        const m = s.enemies.find(o => o.id === v.id), rr = m ? Math.max(4, Math.round(m.r * PPU * 0.8)) : 5;   // the coil round its middle
        l.strokeStyle = C.dark; l.lineWidth = 3; l.beginPath(); l.ellipse(fx, fy, rr, 2.5, 0, 0.1, Math.PI - 0.1); l.stroke();
        l.strokeStyle = C.mid; l.lineWidth = 1; l.beginPath(); l.ellipse(fx, fy, rr, 2.5, 0, 0.1, Math.PI - 0.1); l.stroke();
        l.fillStyle = C.thorn; l.fillRect(Math.round(fx - rr * 0.5), fy + 3, 1, 1); l.fillRect(Math.round(fx + rr * 0.6), fy + 2, 1, 1);
        const q = (s.t - (v.sipT ?? -9)) / 0.35;
        if (q >= 0 && q < 1) {   // a sip: a drop of red runs back to the hero
          const [x, y] = P(1 - q);
          l.globalCompositeOperation = 'lighter'; glow(x, y, 7, 'rgba(255,60,70,A)', 0.5); l.globalCompositeOperation = 'source-over';
          l.fillStyle = '#40091a'; l.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
          l.fillStyle = '#cc3434'; l.fillRect(Math.round(x) - 1, Math.round(y), 2, 1); l.fillRect(Math.round(x), Math.round(y) - 1, 1, 2);
          l.fillStyle = '#ffcabd'; l.fillRect(Math.round(x), Math.round(y) - 1, 1, 1);
        }
      });
    }
  }
  // Кварцевый звонарь: while he raises his fork, pale lanes run out from his feet where the ring will open (brighter as the
  // strike nears); then the ring of sound runs out over the floor: a bright band between dim edges, broken at the lanes,
  // with quartz glints at each opening's sides. Over the crowd and the night: where the openings are must always be seen
  function ringLanes(cx, cy, off, n, gw, L, a, r0) {
    if (a <= 0.01) return;
    for (let i = 0; i < n; i++) {
      const an = off + i * Math.PI * 2 / n, ux = Math.cos(an), uy = Math.sin(an);
      l.globalAlpha = a;
      const th = a > 0.5 ? 2 : 1;
      for (let d = Math.max(6, r0 + 6); d < L; d += 4) { l.fillStyle = '#e2f6ff'; l.fillRect(Math.round(cx + ux * d), Math.round(cy + uy * d), 2, th); }
      l.globalAlpha = a * 0.55;
      for (const sd of [-1, 1]) {
        const ex = Math.cos(an + sd * gw / 2), ey = Math.sin(an + sd * gw / 2);
        for (let d = Math.max(10, r0 + 6); d < L; d += 7) { l.fillStyle = '#9a86e8'; l.fillRect(Math.round(cx + ex * d), Math.round(cy + ey * d), 1, 1); }
      }
    }
    l.globalAlpha = 1;
  }
  // Ветродуй: while he fills his cheeks a pale wedge shows on the sand where he will blow (dotted edges, chevrons creeping
  // out along it, grains drawn in to his mouth); then the sand streams out along it, thinning towards its far end
  function drawBlasts(s, X, Y) {
    for (const e of s.enemies) {
      if (e.dead || (e.state !== 'tell' && e.state !== 'blow') || e.blowA === undefined || !ENEMIES[e.type].blow) continue;
      const K = ENEMIES[e.type].blow, cx = X(e.x), cy = Y(e.y), L = K.len * PPU, a0 = e.blowA, tell = e.state === 'tell';
      if (cx < -L - 20 || cy < -L - 20 || cx > W + L + 20 || cy > H + L + 20) continue;
      const q = tell ? 1 - e.stateT / K.tell : e.stateT / K.blow, ux = Math.cos(a0), uy = Math.sin(a0);
      l.globalAlpha = tell ? 0.06 + 0.14 * q : 0.04 + 0.1 * q;
      l.fillStyle = '#fff6dc';
      l.beginPath(); l.moveTo(cx, cy); l.arc(cx, cy, L, a0 - K.arc, a0 + K.arc); l.closePath(); l.fill();
      l.globalAlpha = tell ? 0.3 + 0.55 * q : 0.6 * q;
      l.fillStyle = '#fff3d0';
      for (const sd of [-1, 1]) { const ex = Math.cos(a0 + sd * K.arc), ey = Math.sin(a0 + sd * K.arc); for (let d = 9; d < L; d += 5) l.fillRect(Math.round(cx + ex * d), Math.round(cy + ey * d), 1, 1); }
      for (let an = -K.arc; an <= K.arc; an += 4 / L) l.fillRect(Math.round(cx + Math.cos(a0 + an) * L), Math.round(cy + Math.sin(a0 + an) * L), 1, 1);
      if (tell) {
        l.strokeStyle = '#fff3d0'; l.lineWidth = 1;
        for (let k = 0; k < 3; k++) {   // chevrons creeping out the way it will blow
          const d = 12 + ((s.t * 1.2 + k / 3) % 1) * (L - 18), w = 2 + d * Math.tan(K.arc) * 0.25;
          l.globalAlpha = (0.25 + 0.55 * q) * Math.sin(Math.PI * ((s.t * 1.2 + k / 3) % 1));
          l.beginPath(); l.moveTo(cx + ux * (d - 3) - uy * w, cy + uy * (d - 3) + ux * w); l.lineTo(cx + ux * d, cy + uy * d); l.lineTo(cx + ux * (d - 3) + uy * w, cy + uy * (d - 3) - ux * w); l.stroke();
        }
        const mx = cx + (e.cdx < 0 ? -7 : 7), my = cy - 3;   // grains sucked in to its mouth
        for (let i = 0; i < 8; i++) {
          const u = (s.t * 2.2 + i / 8) % 1, an = i * 2.4 + e.id, r = 16 * (1 - u) + 1;
          l.globalAlpha = 0.9 * u; l.fillStyle = i % 2 ? '#fff0c8' : '#c89a5a';
          l.fillRect(Math.round(mx + Math.cos(an) * r), Math.round(my + Math.sin(an) * r * 0.8), 1, 1);
        }
      } else {
        l.strokeStyle = '#ffffff'; l.lineWidth = 1;
        for (let k = 0; k < 4; k++) {   // gusts: arcs of wind rushing out along the wedge
          const u = (s.t * 2.4 + k / 4) % 1, r = 8 + u * (L - 8), sp = K.arc * (0.35 + 0.3 * hash(k, Math.floor(s.t * 2.4 + k / 4)));
          l.globalAlpha = Math.min(1, q * 4) * 0.55 * (1 - u);
          l.beginPath(); l.arc(cx, cy, r, a0 - sp + (hash(k, 3) - 0.5) * K.arc * 0.6, a0 + sp + (hash(k, 3) - 0.5) * K.arc * 0.6); l.stroke();
        }
      }
      if (!tell) for (let i = 0; i < 80; i++) {   // the blast: grains flying out along the wedge
        const u = (s.t * 2.6 + hash(i, e.id % 97)) % 1, an = a0 + (hash(i, 7) - 0.5) * 2 * K.arc * 0.95;
        const d = 7 + u * (L - 7);
        l.globalAlpha = Math.min(1, q * 4) * (1 - u * 0.6);
        const gx = cx + Math.cos(an) * d, gy = cy + Math.sin(an) * d - 4 * (1 - u);
        l.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#fff2c8' : '#6a4424';
        if (i % 4 === 0) {   // a streak: a grain smeared along its flight
          l.beginPath(); l.moveTo(gx, gy); l.lineTo(gx - Math.cos(an) * 7, gy - Math.sin(an) * 7); l.strokeStyle = l.fillStyle; l.lineWidth = 1; l.stroke();
        } else l.fillRect(Math.round(gx), Math.round(gy), i % 2 ? 2 : 1, 1);
      }
      l.globalAlpha = 1;
    }
  }
  function drawRings(s, X, Y) {
    for (const e of s.enemies) {
      if (e.dead || e.state !== 'tell' || !ENEMIES[e.type].ring || e.ringOff === undefined) continue;
      const K = ENEMIES[e.type].ring, q = 1 - e.stateT / K.tell;
      ringLanes(X(e.x), Y(e.y + CONFIG.bog.foot), e.ringOff, K.gaps, K.gapW, K.reach * PPU, 0.2 + 0.6 * q, 0);
    }
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'ringwave') continue;
      const cx = X(z.x), cy = Y(z.y), R = z.R * PPU, reach = z.life * z.speed * PPU;
      if (cx < -reach - 20 || cy < -reach - 20 || cx > W + reach + 20 || cy > H + reach + 20) continue;
      const fade = z.t > z.life ? Math.max(0, 1 - (z.t - z.life) / 0.25) : 1, k = Math.min(1, z.t / z.life);
      ringLanes(cx, cy, z.off, z.n, z.gw, reach, 0.5 * (1 - k) * fade, R);
      if (R < 2) continue;
      const hb = z.band * PPU / 2, step = Math.min(0.2, 1.6 / R), gstep = Math.max(step, 11 / R);
      l.globalCompositeOperation = 'lighter';
      for (let an = 0, g = 0; an < Math.PI * 2; an += gstep, g++) if (!ringGap(z, an)) glow(cx + Math.cos(an) * R, cy + Math.sin(an) * R, 7, 'rgba(160,130,255,A)', 0.3 * fade);
      l.globalCompositeOperation = 'source-over';
      l.globalAlpha = fade;
      for (let an = 0; an < Math.PI * 2; an += step) {
        if (ringGap(z, an)) continue;
        const ux = Math.cos(an), uy = Math.sin(an);
        l.fillStyle = '#7a62d0'; l.fillRect(Math.round(cx + ux * (R - hb)), Math.round(cy + uy * (R - hb)), 1, 1); l.fillRect(Math.round(cx + ux * (R + hb)), Math.round(cy + uy * (R + hb)), 1, 1);
        l.fillStyle = '#b8a4ff'; l.fillRect(Math.round(cx + ux * (R - hb / 2)), Math.round(cy + uy * (R - hb / 2)), 1, 1);
        l.fillStyle = '#f2ecff'; l.fillRect(Math.round(cx + ux * R), Math.round(cy + uy * R), 2, 2);
      }
      for (let i = 0; i < z.n; i++) for (const sd of [-1, 1]) {   // quartz glints at the sides of each opening
        const an = z.off + i * Math.PI * 2 / z.n + sd * z.gw / 2, px = Math.round(cx + Math.cos(an) * R), py = Math.round(cy + Math.sin(an) * R);
        l.fillStyle = '#2a1650'; l.fillRect(px - 1, py - 2, 3, 5);
        l.fillStyle = '#c6faff'; l.fillRect(px, py - 1, 1, 3); l.fillStyle = '#ffffff'; l.fillRect(px, py - 1, 1, 1);
      }
      l.globalAlpha = 1;
    }
  }
  function drawMark(s, e, X, Y) {
    const d = ENEMIES[e.type], list = SP[e.spr || d.sprite], sp = list ? list[0] : { w: 16, h: 16 }, ek = e.elite ? eliteScale(d.sprite) : 1;
    const cx = X(e.x), cy = Y(e.y), age = s.t - (e.markAt || 0), snap = age < 0.25 ? 1 + (1 - age / 0.25) * 1.2 : 1;
    if (cx < -40 || cy < -60 || cx > W + 40 || cy > H + 60) return;
    const breathe = Math.round(Math.sin(s.t * 6) * 0.8);
    const hw = Math.round((sp.w * ek / 2 + 2 + breathe) * snap), hh = Math.round((sp.h * ek / 2 + 1 + breathe) * snap), arm = sp.w * ek > 26 ? 5 : 4;
    markCorners(cx, cy, hw, hh, arm, age < 0.25 ? 0.4 + 0.6 * age / 0.25 : 1);
    const top = Math.round(cy - sp.h * ek / 2 - 5 + Math.sin(s.t * 5) * 1.5);   // the arrowhead over its head
    l.fillStyle = '#3a0a10'; l.fillRect(Math.round(cx) - 3, top - 1, 7, 2); l.fillRect(Math.round(cx) - 2, top + 1, 5, 1); l.fillRect(Math.round(cx) - 1, top + 2, 3, 1);
    l.fillStyle = '#ff5a48'; l.fillRect(Math.round(cx) - 2, top - 1, 5, 1); l.fillRect(Math.round(cx) - 1, top, 3, 1); l.fillRect(Math.round(cx), top + 1, 1, 1);
    l.fillStyle = '#ffcabd'; l.fillRect(Math.round(cx) - 1, top - 1, 1, 1);
  }
  // Чёрная кошка: her trail on the ground: small paw prints, left and right by turns, along the part she has run, each
  // with a faint violet glow so it shows on ash and in the mines; the trail fades over its last second
  function catGround(s, X, Y) {
    const c = s.cat, K = CONFIG.omen.cat, fade = c.d < c.len ? 1 : Math.max(0, Math.min(1, (K.life - c.t) / 1));
    if (fade <= 0) return;
    const pts = [];
    for (let d = 2, i = 0; d < c.d; d += 4.5, i++) {
      const o = i % 2 ? 1.2 : -1.2, x = Math.round(X(c.x + c.ux * d + c.nx * o)), y = Math.round(Y(c.y + c.uy * d + c.ny * o));
      if (x > -4 && y > -4 && x < W + 4 && y < H + 4) pts.push([x, y]);
    }
    l.globalCompositeOperation = 'lighter';
    for (const [x, y] of pts) glow(x, y, 4, 'rgba(170,130,255,A)', 0.22 * fade);
    l.globalCompositeOperation = 'source-over';
    l.globalAlpha = 0.85 * fade;
    for (const [x, y] of pts) { l.fillStyle = '#1a1226'; l.fillRect(x - 1, y, 2, 1); l.fillRect(x - 1, y - 1, 1, 1); l.fillRect(x + 1, y - 1, 1, 1); l.fillStyle = '#b496f0'; l.fillRect(x, y - 1, 1, 1); }
    l.globalAlpha = 1;
  }
  // Созвездие: a thread of light, dotted pixels creeping from (x0, y0) to (x1, y1); `q` of it is drawn
  function starThread(x0, y0, x1, y1, q, t, bright) {
    const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), m = Math.round(n * q), run = Math.floor(t * 14);
    for (let i = 0; i <= m; i++) {
      const k = (((i - run) % 7) + 7) % 7;
      l.fillStyle = k === 0 ? '#ffffff' : k < 3 || bright ? '#a9cdff' : '#4a78d8';
      l.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
    }
  }
  // Распутье: how far the stone is out of the ground (0..1), and how bright its roads are (they blink through the last seconds)
  const FORK_C = { might: ['#ff6a4a', '255,106,74', '#ffc0a0'], gold: ['#ffd24a', '255,210,74', '#fff2b0'], mend: ['#5fe07a', '95,224,122', '#d8ffd0'] };
  const forkRise = k => { const F = CONFIG.omen.fork; return Math.max(0, Math.min(1, k.t / 0.5, k.got >= 0 ? 1 - (k.gt - 0.3) / (F.sink - 0.3) : (F.life - k.t) / F.sink)); };
  const forkGlow = k => { const F = CONFIG.omen.fork, left = F.life - k.t; return k.got < 0 && left < F.warn && left > F.sink && Math.floor(left * 5) % 2 ? 0.5 : 1; };
  // the three roads on the ground: a strip of worn earth and flags, lights of its colour running along it to the ring at its
  // end. Until they ripen the roads only grow out from the stone; the taken one flares, the others crumble
  function forkGround(s, X, Y) {
    const F = CONFIG.omen.fork, k = s.fork, grow = Math.min(1, k.t / F.ripe), live = k.t >= F.ripe, rise = forkRise(k), dim = forkGlow(k);
    for (let i = 0; i < 3; i++) {
      const [ex, ey] = forkEnd(k, i), C = FORK_C[k.kinds[i]], x0 = X(k.x), y0 = Y(k.y), x1 = X(ex), y1 = Y(ey), L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L;
      const lost = k.got >= 0 && k.got !== i, a = (lost ? Math.max(0, 1 - k.gt / 0.35) : 1) * rise;
      if (a <= 0) continue;
      const R = F.end * PPU, ry = R * F.flat, from = 9, to = (L - R * 0.8 - from) * grow + from;
      l.globalAlpha = 0.34 * a; l.fillStyle = '#2a1c14';
      l.beginPath(); l.moveTo(x0 + ux * from - uy * 3, y0 + uy * from + ux * 3); l.lineTo(x0 + ux * to - uy * 5, y0 + uy * to + ux * 5); l.lineTo(x0 + ux * to + uy * 5, y0 + uy * to - ux * 5); l.lineTo(x0 + ux * from + uy * 3, y0 + uy * from - ux * 3); l.closePath(); l.fill();
      for (let d = from + 2, n = 0; d < to; d += 4, n++) {   // the flags, laid left and right in turn, and the light running over them
        const o = (n % 2 ? 2 : -2) + (hash(n, i) - 0.5) * 1.5, px = Math.round(x0 + ux * d - uy * o), py = Math.round(y0 + uy * d + ux * o), run = live && !lost ? Math.max(0, 1 - Math.abs(((s.t * 34 + i * 9) % 46) - (d - from)) / 9) : 0;
        l.globalAlpha = 0.75 * a; l.fillStyle = '#1c1a2a'; l.fillRect(px - 2, py, 4, 2);
        l.globalAlpha = 0.8 * a; l.fillStyle = n % 3 ? '#8a8ea6' : '#a4a8bc'; l.fillRect(px - 2, py - 1, 4, 2);
        l.globalAlpha = (0.3 + 0.7 * run) * a * dim; l.fillStyle = C[0]; l.fillRect(px - 2, py - 1, 4, 2);
        if (run > 0.6) { l.globalAlpha = a * dim; l.fillStyle = C[2]; l.fillRect(px - 1, py - 1, 2, 1); }
      }
      if (grow < 1) continue;
      const b = Math.min(1, (k.t - F.ripe) / 0.25), won = k.got === i ? Math.max(0, 1 - k.gt / 0.6) : 0, pul = 0.5 + 0.5 * Math.sin(s.t * 5 + i);
      l.globalAlpha = (0.16 + 0.06 * pul + 0.4 * won) * a * dim; l.fillStyle = C[0]; l.beginPath(); l.ellipse(x1, y1, R * b, ry * b, 0, 0, Math.PI * 2); l.fill();
      l.globalAlpha = 0.5 * a; l.strokeStyle = '#120a1c'; l.lineWidth = 1; l.beginPath(); l.ellipse(x1, y1 + 1, R * b, ry * b, 0, 0, Math.PI * 2); l.stroke();
      l.globalAlpha = 0.95 * a * dim; l.strokeStyle = C[0]; l.beginPath(); l.ellipse(x1, y1, R * b, ry * b, 0, 0, Math.PI * 2); l.stroke();
      for (let j = 0; j < 4; j++) { const q = (s.t * 0.8 + j / 4 + i * 0.13) % 1, an = j * 2.1 + i; l.globalAlpha = (1 - q) * a * dim; l.fillStyle = C[2]; l.fillRect(Math.round(x1 + Math.cos(an) * R * 0.7), Math.round(y1 + Math.sin(an) * ry * 0.7 - q * 16), 1, 2); }
    }
    l.globalAlpha = 1;
  }
  // the signs hang over the ends of the roads and over the crowd, swaying; the taken one flies up and out
  function forkSigns(s, X, Y) {
    const F = CONFIG.omen.fork, k = s.fork, rise = forkRise(k), live = k.t >= F.ripe;
    for (let i = 0; i < 3; i++) {
      const [ex, ey] = forkEnd(k, i), C = FORK_C[k.kinds[i]], mine = k.got === i, lost = k.got >= 0 && !mine;
      const q = Math.max(0, Math.min(1, (k.t - 0.25 - i * 0.12) / 0.3)), a = (lost ? Math.max(0, 1 - k.gt / 0.3) : mine ? Math.max(0, 1 - k.gt / 0.7) : q * rise) * forkGlow(k);
      if (a <= 0) continue;
      const x = Math.round(X(ex)), y = Math.round(Y(ey) - 17 + (1 - q) * 8 + Math.sin(s.t * 2.6 + i * 2) * 1.4 - (mine ? k.gt * 34 : 0) + (lost ? k.gt * 20 : 0)), sp = SP.forkSign[FORK_ROADS.indexOf(k.kinds[i])];
      l.globalCompositeOperation = 'lighter'; glow(x, y, 15, `rgba(${C[1]},A)`, (live ? 0.6 : 0.3) * a); l.globalCompositeOperation = 'source-over';
      l.globalAlpha = a; l.drawImage(sp.n, x - Math.floor(sp.w / 2), y - Math.floor(sp.h / 2));
    }
    l.globalAlpha = 1;
  }
  // the threads on the ground from star to star, a pool of light under each; the full figure's outline runs round before it flares
  // Хвостатая звезда: her tail on the ground, a soft fan of cold light, bent back a little the way she turns, with ribbons of
  // dust streaming out along it, brighter with each foe felled there; as she lashes it, the fans it has just left trail after it
  function cometTail(s, X, Y) {
    const C = CONFIG.omen.comet, k = s.comet, h = s.hero, cx = X(h.x), cy = Y(h.y) + 4, lash = k.whip >= 0, up = Math.min(1, (s.t - k.at) / 0.7), R = C.reach * PPU * up, full = lash || k.full > 0, bend = -k.dir * (lash ? 0.5 : 0.16);
    const pow = (full ? 1 : 0.5 + 0.35 * k.n / C.need) * (s.t < k.rest ? 0.6 : 1) * up, fan = (a, w, z, c, al) => {   // (flat leaves one in another, not a gradient: they are wide, and a phone draws them in half the time)
      const L = R * z, tp = z < 0.9 ? 0.55 : 0; l.fillStyle = `rgba(${c},${al.toFixed(3)})`; l.beginPath(); l.moveTo(cx, cy);
      for (let i = 0; i <= 6; i++) { const q = i / 6, b = a - w * (1 - tp * q * q * q) + bend * (q * q - 0.4); l.lineTo(cx + Math.cos(b) * L * q, cy + Math.sin(b) * L * q); }
      for (let i = 1; i < 6; i++) { const b = a + w * (1 - tp) * (i / 3 - 1) + bend * 0.6, z1 = L * (1 + tp * 0.3 * Math.sin(i / 6 * Math.PI)); l.lineTo(cx + Math.cos(b) * z1, cy + Math.sin(b) * z1); }
      for (let i = 6; i > 0; i--) { const q = i / 6, b = a + w * (1 - tp * q * q * q) + bend * (q * q - 0.4); l.lineTo(cx + Math.cos(b) * L * q, cy + Math.sin(b) * L * q); }
      l.closePath(); l.fill();
    };
    l.globalCompositeOperation = 'lighter';
    if (lash) for (let j = 3; j >= 1; j--) { const q = Math.max(0, k.whip - j * 0.05) / C.whip; fan(k.a0 + k.dir * Math.PI * 2 * q * q * (3 - 2 * q), C.half * 0.9, 0.95, '90,140,255', 0.11 * (1 - j / 4)); }
    fan(k.a, C.half, 1, '90,120,255', 0.1 * pow); fan(k.a, C.half * 0.8, 0.86, '100,150,255', 0.08 * pow); fan(k.a, C.half * 0.55, 0.68, '120,180,255', 0.08 * pow); fan(k.a, C.half * 0.3, 0.46, '150,205,255', 0.08 * pow);
    l.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 90; i++) {   // the dust: strokes running out along the ribbons, thinning towards the end
      const v = 0.3 + 0.35 * hash(i, 2) + (full ? 0.5 : 0), q = (s.t * v + hash(i, 3)) % 1, rib = (i % 9) / 8 * 2 - 1, a0 = k.a + (rib * 0.88 + (hash(i, 1) - 0.5) * 0.16) * C.half, al = Math.min(1, q * 6) * (1 - q * 0.85) * (0.5 + 0.5 * pow), n = i % 3 === 0 ? 6 : 3;
      for (let j = 0; j < n; j++) {
        const u = q - j * 0.011; if (u < 0.03) break;
        const a = a0 + bend * (u * u - 0.4), x = Math.round(cx + Math.cos(a) * R * u), y = Math.round(cy + Math.sin(a) * R * u);
        l.fillStyle = `rgba(${i % 10 === 0 ? '255,230,150' : j === 0 ? '240,250,255' : i % 2 ? '160,212,255' : '128,160,255'},${(al * (1 - j / n)).toFixed(3)})`; l.fillRect(x, y, j < 2 && i % 3 === 0 ? 2 : 1, j < 2 && i % 3 === 0 ? 2 : 1);
      }
    }
  }
  const COMET_UP = 40;   // px from his feet to the star
  // …and the star herself over his head, sparks falling from her to the ground along the tail; six motes round her light up as
  // the foes are felled
  function cometStar(s, X, Y) {
    const C = CONFIG.omen.comet, k = s.comet, h = s.hero, up = Math.min(1, (s.t - k.at) / 0.7), full = k.whip >= 0 || k.full > 0, x = Math.round(X(h.x)), y = Math.round(Y(h.y) + 4 - COMET_UP * up + Math.sin(s.t * 2.2) * 1.5);
    const g = full ? 1 : k.n / C.need;
    l.globalCompositeOperation = 'lighter';
    glow(x, y, 14 + 8 * g, 'rgba(90,140,255,A)', 0.4 + 0.2 * g);
    if (full) glow(x, y, 30, 'rgba(255,214,120,A)', 0.24 + 0.1 * Math.sin(s.t * 40));
    l.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 16; i++) {   // sparks from the star down to the head of the fan
      const q = (s.t * (0.9 + 0.5 * hash(i, 5)) + hash(i, 6)) % 1, a = k.a + (hash(i, 7) * 2 - 1) * C.half * 0.8, r = 6 + q * 44;
      l.fillStyle = `rgba(${i % 4 === 0 ? '255,236,170' : i % 2 ? '200,232,255' : '130,180,255'},${((1 - q) * 0.95 * up).toFixed(3)})`;
      l.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + 2 + (Y(h.y) + 4 - y) * q * q + Math.sin(a) * r), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
    }
    const sp = SP.cometStar[Math.floor(s.t * (full ? 16 : 6)) % 4]; l.drawImage(sp.n, x - 10, y - 10);
    if (up === 1) for (let i = 0; i < 6; i++) {
      const on = full || k.n >= (i + 1) * C.need / 6, a = i / 6 * Math.PI * 2 + s.t * 0.9, px = Math.round(x + Math.cos(a) * 14), py = Math.round(y + Math.sin(a) * 5 + 2);
      if (Math.sin(a) < 0 && Math.abs(px - x) < 8) continue;   // behind the star
      l.fillStyle = on ? '#fff0b0' : 'rgba(60,80,150,0.8)'; l.fillRect(px, py, on ? 2 : 1, on ? 2 : 1);
    }
  }
  function zodiacGround(s, X, Y) {
    const Z = CONFIG.omen.zodiac, z = s.zodiac, S = z.stars, n = S.length;
    if (!n) return;
    l.globalCompositeOperation = 'lighter';
    for (const p of S) glow(X(p.x), Y(p.y), 16, 'rgba(90,140,255,A)', 0.5 * zodiacFade(s, p));
    l.globalCompositeOperation = 'source-over';
    for (let i = 1; i < n; i++) {
      l.globalAlpha = 0.8 * zodiacFade(s, S[i - 1]);
      starThread(X(S[i - 1].x), Y(S[i - 1].y), X(S[i].x), Y(S[i].y), Math.min(1, (s.t - S[i].t) / 0.3), s.t, false);
    }
    if (z.shut) {
      const H = zodiacHull(S), k = Math.max(0, Math.min(1, 1 - (z.shut - s.t) / Z.close));
      l.globalAlpha = 0.16 * k; l.fillStyle = '#7fa4ff'; l.beginPath(); H.forEach((p, i) => i ? l.lineTo(X(p.x), Y(p.y)) : l.moveTo(X(p.x), Y(p.y))); l.closePath(); l.fill();
      l.globalAlpha = 1;
      H.forEach((p, i) => { const q = H[(i + 1) % H.length]; starThread(X(p.x), Y(p.y), X(q.x), Y(q.y), k, s.t, true); });
    }
    l.globalAlpha = 1;
  }
  // a star blinks through its last three seconds
  function zodiacFade(s, p) {
    const left = CONFIG.omen.zodiac.life - (s.t - p.t);
    return s.zodiac.shut || left > 3 ? 1 : Math.floor(left * 5) % 2 ? 0.35 : 0.9;
  }
  // the stars themselves hang over the crowd, dropping in from above
  function zodiacStars(s, X, Y) {
    for (const p of s.zodiac.stars) {
      const a = s.t - p.t, x = Math.round(X(p.x)), y = Math.round(Y(p.y) - 14 - Math.max(0, 1 - a / 0.25) * 26 + Math.sin(s.t * 2.5 + p.x) * 1.2), f = zodiacFade(s, p);
      l.globalCompositeOperation = 'lighter'; glow(x, y, 15, 'rgba(120,170,255,A)', 0.8 * f); l.globalCompositeOperation = 'source-over';
      l.globalAlpha = 0.45 * f; l.fillStyle = '#a9cdff'; for (let j = y + 7; j < Y(p.y); j += 2) l.fillRect(x, j, 1, 1);
      l.globalAlpha = f; const sp = SP.zodStar[(Math.floor(s.t * 6 + p.t * 3) % 4)]; l.drawImage(sp.n, x - 8, y - 8);
    }
    l.globalAlpha = 1;
  }
  // Сухостой: the turn that lays the tree along the way it falls (from standing, its crown up the screen)
  const dwTurn = k => { const a = Math.atan2(k.uy, k.ux) + Math.PI / 2; return a > Math.PI ? a - 2 * Math.PI : a; };
  // while it creaks, a band of dots on the ground where the trunk will come down, warmer as it goes; then the trunk lies
  // there broken off its stump, crumbling to dust at the end
  function dwGround(s, X, Y) {
    const k = s.dw, C = CONFIG.deadwood, sx = X(k.x), sy = Y(k.y);
    if (k.st === 'creak' || k.st === 'drop') {
      const q = k.st === 'drop' ? 1 : k.stT / C.creak, L = C.len * PPU, w = C.wide * PPU, n = Math.max(2, Math.round(L / 5));
      const warm = 0.35 + 0.45 * q * Math.abs(Math.sin(k.stT * 14));
      l.fillStyle = `rgba(226,74,44,${(0.12 + 0.24 * q).toFixed(3)})`;   // the band itself, filling in as it creaks
      l.beginPath(); l.moveTo(sx + k.uy * w, sy - k.ux * w); l.lineTo(sx + k.ux * L + k.uy * w, sy + k.uy * L - k.ux * w);
      l.lineTo(sx + k.ux * L - k.uy * w, sy + k.uy * L + k.ux * w); l.lineTo(sx - k.uy * w, sy + k.ux * w); l.closePath(); l.fill();
      for (const side of [-1, 1]) for (let i = 0; i <= n; i++) {
        const t = i / n * L, x = Math.round(sx + k.ux * t + k.uy * w * side), y = Math.round(sy + k.uy * t - k.ux * w * side);
        l.fillStyle = 'rgba(30,12,10,0.35)'; l.fillRect(x - 1, y, 3, 2);
        l.fillStyle = `rgba(214,96,52,${warm.toFixed(3)})`; l.fillRect(x, y, 2, 1);
      }
      for (let j = -2; j <= 2; j++) {   // the far end
        const x = Math.round(sx + k.ux * L + k.uy * w * j / 2), y = Math.round(sy + k.uy * L - k.ux * w * j / 2);
        l.fillStyle = `rgba(214,96,52,${warm.toFixed(3)})`; l.fillRect(x, y, 2, 2);
      }
      return;
    }
    if (k.st !== 'log') return;
    const al = Math.max(0, Math.min(1, (C.log - k.stT) / C.fade));
    if (al <= 0) return;
    const r = Math.round(dwTurn(k) / (Math.PI / 32)) * (Math.PI / 32);
    l.globalAlpha = al;
    l.save(); l.translate(sx, sy); l.rotate(r); l.drawImage(SP.deadtree[4].n, -18, -64); l.restore();
    spr('deadtree', 3, sx, sy - 40, false, false, al);
    l.globalAlpha = 1;
  }
  // Росянка: where its head is, in screen pixels: swaying over the leaves, leaning to its prey, darting out to it and back
  const DEW = { neck: 26, out: 0.1, back: 0.28, bulge: 0.4 };
  function dewHead(s, k, X, Y) {
    const C = CONFIG.sundew, bx = X(k.x), by = Y(k.y), q = Math.min(1, k.t / C.rise), up = q * q * (3 - 2 * q), since = s.t - k.snapAt;
    let x = bx + Math.sin(s.t * 1.7 + k.seed * 6) * 2.5, y = by - 8 - (DEW.neck + 5 * k.ate / C.need) * up + Math.sin(s.t * 2.3) * 1.2;
    if (since < DEW.out + DEW.back) {   // it darts out and comes back with what it caught
      const u = since < DEW.out ? since / DEW.out : 1 - (since - DEW.out) / DEW.back, w = u * u * (3 - 2 * u);
      x += (X(k.tx) - x) * w; y += (Y(k.ty) - 4 - y) * w;
    } else if (k.prey && !k.end) {
      const o = k.prey < 0 ? s.hero : s.enemies.find(e => e.id === k.prey);
      if (o) { const dx = X(o.x) - x, dy = Y(o.y) - y, d = Math.hypot(dx, dy) || 1, w = Math.max(0, Math.min(1, 1 - k.cd / C.wind)); x += dx / d * 12 * w; y += dy / d * 9 * w; }
    }
    if (k.end === 'wither') { const w = Math.min(1, k.endT / (C.wither * 0.55)); x += (k.seed < 0.5 ? -15 : 15) * w; y += 27 * w * w; }
    return { x, y, bx, by: by - 7, since, up };
  }
  // the ground under it: how far it reaches, a bead for each foe it wants, red ones for those it has had; whoever it leans
  // to is ringed, the hero in red
  function dewGround(s, X, Y) {
    const k = s.sundew, C = CONFIG.sundew, cx = X(k.x), cy = Y(k.y), fd = k.end ? Math.max(0, 1 - k.endT / 0.6) : Math.min(1, k.t / C.rise);
    pxEllipse(l, cx, cy, 24 * fd, 9 * fd, 'rgba(16,8,14,0.4)');
    if (fd <= 0) return;
    const R = C.reach * PPU * (k.end === 'bloom' ? 1 + k.endT : 1) * (0.6 + 0.4 * fd), S = R * C.squash, me = k.prey < 0, late = !k.end && k.t > C.life - 5 && Math.floor(s.t * 6) % 2 === 0;
    l.fillStyle = me ? 'rgba(255,70,80,0.9)' : 'rgba(255,150,176,0.75)';
    l.globalAlpha = fd * (late ? 0.45 : 1);
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2 + s.t * 0.12; l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * S), i % 2 ? 1 : 2, 1); }
    for (let i = 0; i < C.need; i++) {
      const a = i / C.need * Math.PI * 2 - Math.PI / 2, x = Math.round(cx + Math.cos(a) * R), y = Math.round(cy + Math.sin(a) * S), on = i < k.ate, new1 = i === k.ate - 1 && s.t - k.snapAt < 0.5;
      l.fillStyle = '#1a0a14'; l.fillRect(x - 2, y - 3, 5, 6);
      l.fillStyle = on ? (new1 ? '#ffffff' : '#ff4a68') : '#5a4a58'; l.fillRect(x - 1, y - 2, 3, 4);
      if (on) { l.fillStyle = '#ffd0d8'; l.fillRect(x - 1, y - 2, 1, 1); }
    }
    const o = me ? s.hero : k.prey ? s.enemies.find(e => e.id === k.prey) : null;
    if (o && !k.end) {
      const w = Math.max(0, Math.min(1, 1 - k.cd / C.wind)), ox = X(o.x), oy = Y(o.y + (me ? CONFIG.bog.foot : o.r * 0.6)), r = (me ? 11 : o.r * PPU + 3) + (1 - w) * 10;
      l.strokeStyle = me ? '#ff3a4a' : '#ff9ab4'; l.lineWidth = me ? 2 : 1; l.globalAlpha = 0.35 + 0.65 * w;
      l.beginPath(); l.ellipse(ox, oy, r, r * 0.55, 0, 0, Math.PI * 2); l.stroke();
      if (me) { l.fillStyle = 'rgba(255,58,74,0.25)'; l.beginPath(); l.ellipse(ox, oy, r, r * 0.55, 0, 0, Math.PI * 2); l.fill(); }
    }
    l.lineWidth = 1; l.globalAlpha = 1;
  }
  // its neck and head, over the crowd: the caught foe in its maw on the way back, a lump going down the neck after it
  function drawDewHead(s, k, X, Y) {
    const C = CONFIG.sundew, H = dewHead(s, k, X, Y), B = k.end === 'bloom', al = k.end ? Math.max(0, Math.min(1, (C[k.end] - k.endT) / 0.5)) : 1;
    const g = Math.min(2, Math.floor(k.ate / C.need * 3)), hx = Math.round(H.x), hy = Math.round(H.y);
    const mx = (H.bx * 2 + H.x) / 3, my = Math.min(H.y, H.by) - (k.end === 'wither' ? 14 : 4), n = Math.max(10, Math.ceil(Math.hypot(H.x - H.bx, H.y - H.by) / 2));
    const lump = H.since > DEW.out + DEW.back && H.since < DEW.out + DEW.back + DEW.bulge && k.ate ? 1 - (H.since - DEW.out - DEW.back) / DEW.bulge : -1, dry = k.end === 'wither';
    l.globalAlpha = al;
    for (const [w, c] of [[5, dry ? '#120c08' : '#0e1c14'], [3, dry ? '#6a4c30' : '#3e7a3a'], [1, dry ? '#8e6e48' : '#86c45c']]) {
      l.fillStyle = c;
      for (let i = 0; i <= n; i++) {
        const u = i / n, v = 1 - u, x = v * v * H.bx + 2 * v * u * mx + u * u * H.x, y = v * v * H.by + 2 * v * u * my + u * u * H.y, f = lump >= 0 && Math.abs(u - lump) < 0.12 && w > 1 ? 4 : 0;
        l.fillRect(Math.round(x - (w + f) / 2), Math.round(y - (w + f) / 2), w + f, w + f);
      }
    }
    if (k.meal && H.since < DEW.out + DEW.back) {   // whom it caught: there till it bites, then in its maw, drawn in as it comes back
      const list = SP[k.meal], im = list && list[0], out = H.since < DEW.out, q = out ? 1 : 1 - 0.65 * (H.since - DEW.out) / DEW.back;
      if (im) { const w = Math.max(1, Math.round(im.w * q)), h = Math.max(1, Math.round(im.h * q)); l.drawImage(k.flip ? im.f : im.n, Math.round((out ? X(k.tx) : H.x) - w / 2), Math.round((out ? Y(k.ty) : H.y + 3) - h / 2), w, h); }
    }
    const shut = H.since >= DEW.out && H.since < DEW.out + DEW.back + 0.1, open = !k.end && !shut && (H.since < DEW.out || k.prey !== 0);
    if (B) {   // fed: it trembles, swells, and bursts into flower, petals and dew flying
      const q = k.endT - C.swell;
      if (q < 0) spr('sundewHead', 2, hx + (Math.floor(s.t * 40) % 2 ? 1 : -1), hy, false, q > -0.1, al);
      else {
        l.globalCompositeOperation = 'lighter'; glow(hx, hy, 26 + 10 * Math.sin(Math.min(1, q) * Math.PI), 'rgba(255,170,200,A)', 0.45 * al); l.globalCompositeOperation = 'source-over';
        if (q < 0.5) { l.strokeStyle = `rgba(255,214,228,${(0.8 * (1 - q / 0.5)).toFixed(3)})`; l.beginPath(); l.ellipse(H.bx, H.by + 7, 14 + q * 110, (14 + q * 110) * C.squash, 0, 0, Math.PI * 2); l.stroke(); }   // a ring runs out over the ground
        for (let i = 0; i < 26; i++) {
          const a = i / 26 * Math.PI * 2 + k.seed * 9, v = 26 + 52 * hash(i, k.seed), d = v * Math.min(1, q * 1.3) * (1.2 - 0.2 * q), x = Math.round(hx + Math.cos(a) * d + Math.sin(s.t * 3 + i) * 2), y = Math.round(hy + Math.sin(a) * d * 0.7 + q * q * 9);
          l.globalAlpha = al * Math.max(0, 1 - q / 1.9);
          const flat = (i + Math.floor(q * 5 + hash(i, 3) * 2)) % 2;   // each petal turns as it falls
          l.fillStyle = '#7a2a4a'; l.fillRect(x - 1, y - 1, flat ? 5 : 4, flat ? 4 : 5); l.fillStyle = i % 4 === 0 ? '#d8f4ff' : i % 2 ? '#ffb4cc' : '#ffeef4'; l.fillRect(x, y, flat ? 3 : 2, flat ? 2 : 3);
        }
        spr('sundewHead', 6, hx, hy, false, q < 0.06, al);
      }
    } else spr('sundewHead', dry ? 7 : g + (open ? 3 : 0), hx, hy, false, false, al);
    l.globalAlpha = 1;
  }
  // Самовар: its shadow and the pine cones lying round it, each ringed so it is seen in the rye; at the boil a dotted line
  // marks how far the steam goes; when the tea is ready a gold ring marks where to stand
  function samGround(s, X, Y) {
    const k = s.samovar, C = CONFIG.samovar, cx = X(k.x), cy = Y(k.y), up = Math.min(1, k.t / C.rise), fd = k.st === 'gone' ? Math.max(0, 1 - k.stT / C.fade) : up;
    pxEllipse(l, cx, cy + 3, 22 * fd, 7 * fd, 'rgba(18,10,4,0.4)');
    if (k.st === 'whistle' || k.st === 'boil') {
      const R = C.len * PPU, f = k.st === 'whistle' ? 0.4 + 0.4 * Math.sin(k.stT * 14) ** 2 : 0.75 * Math.min(1, (C.boil - k.stT) / 0.4);
      l.globalAlpha = Math.max(0, f); l.fillStyle = '#e8f4ff';
      for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2 + s.t * 0.2; l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * C.squash), i % 3 ? 1 : 2, 1); }
    }
    if (k.st === 'tea') {
      const r = C.cup * PPU + Math.sin(s.t * 4) * 1.5, late = k.stT > C.tea - 3 && Math.floor(s.t * 6) % 2 === 0;
      l.globalAlpha = late ? 0.35 : 0.9; l.strokeStyle = '#ffd86a'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, r, r * C.squash, 0, 0, Math.PI * 2); l.stroke();
      l.globalAlpha *= 0.18; l.fillStyle = '#ffd86a'; l.beginPath(); l.ellipse(cx, cy, r, r * C.squash, 0, 0, Math.PI * 2); l.fill();
    }
    if (k.st === 'cold' || (k.st === 'gone' && k.fed < C.cones)) k.cones.forEach((c, i) => {
      if (c.ft >= 0) return;
      const x = Math.round(X(c.x)), y = Math.round(Y(c.y)), late = k.t > C.life - 6 && Math.floor(s.t * 6) % 2 === 0, b = Math.abs(Math.sin(s.t * 3 + i * 1.3)) * 3 * up, drop = Math.round((1 - up) * (1 - up) * 26);
      l.globalAlpha = fd * 0.5; pxEllipse(l, x, y + 1, 5, 2, '#140a04');
      l.globalAlpha = fd * (late ? 0.3 : 0.95); l.strokeStyle = '#ffc860'; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y, 8 + b * 0.5, (8 + b * 0.5) * 0.55, 0, 0, Math.PI * 2); l.stroke();
      spr('cone', i % 2 ? 0 : 1, x, y - 5 - Math.round(b) - drop, i % 3 === 0, false, fd * (late ? 0.6 : 1));
      if (Math.floor(s.t * 2 + i * 0.7) % 3 === 0) { l.globalAlpha = fd * 0.9; l.fillStyle = '#fff4c0'; const gx = x + 3, gy = y - 8 - Math.round(b); l.fillRect(gx - 1, gy, 3, 1); l.fillRect(gx, gy - 1, 1, 3); }
    });
    l.globalAlpha = 1;
  }
  // …the samovar itself: it comes up out of the rye, trembles at the boil, its firebox glows the brighter the more cones it has had
  function drawSamovar(s, k, X, Y) {
    const C = CONFIG.samovar, sx = Math.round(X(k.x)), sy = Math.round(Y(k.y));
    if (sx < -40 || sy < -70 || sx > W + 40 || sy > H + 60) return;
    const up = Math.min(1, k.t / C.rise), full = k.fed >= C.cones, al = k.st === 'gone' ? Math.max(0, 1 - k.stT / C.fade) : 1, hot = k.st === 'whistle' || k.st === 'boil';
    const late = k.st === 'cold' && k.t > C.life - 5 && Math.floor(s.t * 6) % 2 === 0, sh = hot ? (Math.floor(s.t * 36) % 2 ? 1 : 0) : 0, f = k.st === 'boil' || k.st === 'whistle' ? 2 : k.st === 'tea' || (k.st === 'gone' && full) ? 3 : k.fed ? 1 : 0;
    if (up < 1) { l.save(); l.beginPath(); l.rect(sx - 26, sy - 60, 52, 66); l.clip(); }
    spr('samovar', f, sx + sh, sy - 22 + Math.round((1 - up) * (1 - up) * 50), false, false, al * (late ? 0.65 : 1));
    if (up < 1) l.restore();
    if (k.fed && !full || hot) { l.globalCompositeOperation = 'lighter'; glow(sx, sy - 11, hot ? 30 : 9 + k.fed * 3, 'rgba(255,130,40,A)', (hot ? 0.5 : 0.18 + 0.07 * k.fed) * al * (0.85 + 0.15 * Math.sin(s.t * 9))); l.globalCompositeOperation = 'source-over'; }
    if (k.st === 'cold' && up >= 1) for (let i = 0; i < C.cones; i++) {   // how many cones it has had
      const x = sx - C.cones * 3 + i * 6, y = sy - 60, on = i < k.fed;
      l.globalAlpha = al; l.fillStyle = '#1a0e06'; l.fillRect(x, y, 5, 6); l.fillStyle = on ? '#ff9a30' : '#6a5a48'; l.fillRect(x + 1, y + 1, 3, 4); if (on) { l.fillStyle = '#ffe6a0'; l.fillRect(x + 1, y + 1, 1, 2); }
    }
    l.globalAlpha = 1;
  }
  // Шапка-невидимка: how far the hero is out of sight (0..1): he fades as the cap comes down over him and comes back as it flies off
  function hatVeil(s) {
    if (!(s.hatN > 0) || s.hero.hp <= 0 || s.over) return 0;
    return s.hatT > 0 ? Math.min(1, (s.t - s.hatAt) / 0.22) : Math.max(0, 1 - (s.t - s.hatOff) / 0.3);
  }
  // he shows as a pale outline with the cap afloat on it, over the crowd and the night, so he is never lost; under his health a
  // blue bar runs out with the time he has left
  function drawHat(s, X, Y) {
    const C = CONFIG.hero.hat, h = s.hero, k = hatVeil(s), on = s.hatT > 0;
    if (!(k > 0)) return;
    const sx = X(h.x), sy = Y(h.y) - heroUp(s), fl = h.facing < 0, fr = h.moving ? Math.floor(s.t * 9) % 4 : 4 + Math.floor(s.t * 1.6) % 2, list = SP[heroSprite(s)], sp = list[fr % list.length], img = fl ? sp.f : sp.n;
    l.globalAlpha = k * (0.7 + 0.2 * Math.sin(s.t * 7)); l.drawImage(outlined(img, true), Math.round(sx - sp.w / 2) - 1, Math.round(sy - sp.h / 2) - 1);
    if (on) {
      const by = sy + (hungerOn(s) ? 21 : 18), w = Math.ceil(20 * s.hatT / (C.dur + C.durPer * (s.stats.hat - 1)));
      l.globalAlpha = k; l.fillStyle = '#0e1430'; l.fillRect(sx - 11, by, 22, 3); l.fillStyle = '#8ab8ff'; l.fillRect(sx - 10, by + 1, w, 1);
    }
    l.globalAlpha = 1;
    const e = 1 - k, lift = on ? e * e * 26 : (1 - (1 - e) * (1 - e)) * 26;
    spr('hat', Math.floor(s.t * 6) % 4, sx + (fl ? -1 : 1), Math.round(sy - sp.h / 2 + 2 - lift + (h.moving ? Math.floor(s.t * 9) % 2 : 0)), fl, false, on ? Math.min(1, k * 2) : k);
    for (let i = 0; i < 5; i++) {   // star dust sifts off the cap
      const q = (s.t * 0.9 + i / 5) % 1, x = Math.round(sx - 8 + ((i * 7) % 17) + Math.sin(q * 6 + i) * 2), y = Math.round(sy - sp.h / 2 + 6 + q * 22);
      l.globalAlpha = k * (1 - q); l.fillStyle = i % 2 ? '#ffffff' : '#9cc0ff'; l.fillRect(x, y, 1, 1);
    }
    l.globalAlpha = 1;
  }
  // where the foes think he still is: a pale likeness of him that shakes as they snatch at it
  function drawHatGhost(s, X, Y) {
    const x = X(s.hatX), y = Y(s.hatY), k = Math.min(1, (s.t - s.hatAt) / 0.15, s.hatT / 0.25), jig = Math.floor(s.t * 14) % 3 - 1;
    shadow(x, y + 12, 10);
    l.strokeStyle = '#9cc0ff'; l.lineWidth = 1;
    for (let i = 0; i < 2; i++) { const q = (s.t * 0.8 + i / 2) % 1; l.globalAlpha = 0.6 * (1 - q) * k; l.beginPath(); l.ellipse(x, y + 12, 26 - q * 18, (26 - q * 18) * 0.45, 0, 0, Math.PI * 2); l.stroke(); }
    l.globalAlpha = 1;
    spr(heroSprite(s), 4, x + jig, y, s.hatFace < 0, 'ice', k * (0.62 + 0.14 * Math.sin(s.t * 11)));
  }
  // Часы с кукушкой: the clock comes down over the hero's head a moment before the hour, its pendulum going; at each call the
  // doors stand open and the bird sings out, the hero aglow while his weapons hurry; then it is gone
  function drawCuckoo(s, X, Y) {
    const C = CONFIG.hero.cuckoo, h = s.hero, since = s.t - s.cuckAt, call = s.cuckLeft > 0 && since < C.beat * 1.5 || since < C.beat;
    if (h.hp <= 0 || s.over) return;
    const a = call ? 1 : s.cuckT <= C.warn ? Math.min(1, (C.warn - s.cuckT) / 0.25) : 1 - (since - C.beat) / C.shut;
    if (a <= 0) return;
    const hx = X(h.x), hy = Y(h.y) - heroUp(s);
    if (s.cuckRush > 0) {
      const k = Math.min(1, s.cuckRush / 0.15);
      l.globalCompositeOperation = 'lighter'; glow(hx, hy - 4, 30, 'rgba(255,200,90,A)', 0.5 * k); l.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 10; i++) { const q = (s.t * 3 + i / 10) % 1, b = i * 2.4 + s.t * 6; l.globalAlpha = (1 - q) * k; l.fillStyle = i % 3 ? '#ffd86a' : '#ffffff'; l.fillRect(Math.round(hx + Math.cos(b) * (8 + q * 14)), Math.round(hy - 4 + Math.sin(b) * (6 + q * 10)), i % 2 ? 1 : 2, 1); }
      l.globalAlpha = 1;
    }
    const kick = call && since < 0.12 ? 2 : 0, open = call ? (since < 0.17 || since > 0.22 && since < 0.46 ? 3 : 2) : s.cuckT <= C.warn ? s.cuckTk % 2 : 0;
    spr('cuckoo', open, Math.round(hx), Math.round(hy - 46 - (1 - a) * (call || s.cuckT <= C.warn ? 14 : -6) - kick), h.facing < 0, false, Math.min(1, a));
  }
  // …and all that is in the air about it: cones flying into the pipe, smoke, the whistle's plume, the jets of steam going
  // round; the wisps off the tea, and off the hero while it warms him
  function samAir(s, X, Y) {
    const k = s.samovar, C = CONFIG.samovar;
    if (k) {
      const cx = X(k.x), cy = Y(k.y), top = cy - 52;
      for (let i = 0; i < k.cones.length; i++) {
        const c = k.cones[i]; if (c.ft < 0 || c.ft >= C.fly || k.st !== 'cold') continue;
        const q = c.ft / C.fly, x0 = X(c.hx), y0 = Y(c.hy) - 8;
        for (let j = 2; j >= 0; j--) { const p = Math.max(0, q - j * 0.05), x = x0 + (cx - x0) * p, y = y0 + (top - y0) * p - Math.sin(Math.PI * p) * 26; spr('cone', Math.floor(s.t * 18 + i), x, y, false, false, j ? 0.35 - j * 0.1 : 1); }
      }
      if (k.fed && k.st === 'cold') for (let i = 0; i < 3 + k.fed; i++) {   // smoke, thicker with every cone
        const q = (s.t * 0.5 + i / (3 + k.fed)) % 1, z = 1.5 + q * (2 + k.fed * 0.7);
        l.globalAlpha = (0.2 + 0.07 * k.fed) * (1 - q); pxEllipse(l, Math.round(cx + Math.sin(q * 4 + i * 2 + k.seed * 6) * 3 + q * 6), Math.round(top - q * (16 + k.fed * 3)), Math.round(z), Math.round(z), i % 2 ? '#8a8078' : '#b8aea4');
      }
      if (k.st === 'whistle' || k.st === 'boil') {   // straight up out of the pipe
        const g = k.st === 'whistle' ? Math.min(1, k.stT / 0.3) : 0.6 * Math.min(1, (C.boil - k.stT) / 0.4);
        for (let i = 0; i < 14; i++) { const q = (s.t * 2.4 + i / 14) % 1, z = 1.5 + q * 5; l.globalAlpha = 0.6 * (1 - q) * g; pxEllipse(l, Math.round(cx + (hash(i, 3) - 0.5) * q * 10), Math.round(top - q * 44 * g), Math.round(z), Math.round(z * 0.8), i % 3 ? '#ffffff' : '#cfe2f2'); }
      }
      if (k.st === 'boil') {
        const on = Math.min(1, k.stT / 0.35) * Math.min(1, Math.max(0, C.boil - k.stT) / 0.35), L = C.len * PPU * on;
        for (let i = 0; i < C.jets; i++) {
          const a = k.a + i * Math.PI * 2 / C.jets, ux = Math.cos(a), uy = Math.sin(a);
          for (let j = 0; j < 40; j++) {   // puffs rolling out, wider and thinner the further they go
            const q = (j / 40 + s.t * 1.5 + i * 0.21) % 1, d = 8 + q * (L - 8), w = C.w * PPU * (0.35 + 0.65 * q), o = (hash(j, i + 11) - 0.5) * 1.4 * w, z = 3 + q * 8;
            const x = cx + ux * d - uy * o, y = cy + (uy * d + ux * o) * C.squash - 15 * (1 - q) - 3;
            l.globalAlpha = (0.46 - 0.3 * q) * on; pxEllipse(l, Math.round(x), Math.round(y), Math.round(z), Math.round(z * 0.72), j % 4 === 0 ? '#c4d8ea' : '#f6fbff');
          }
          l.fillStyle = '#ffffff';
          for (let j = 0; j < 9; j++) {   // bright streaks at its heart
            const q = (j / 9 + s.t * 3.1) % 1, d = 6 + q * (L * 0.8 - 6), o = (hash(j, i + 31) - 0.5) * C.w * PPU * 0.5 * q;
            l.globalAlpha = 0.85 * (1 - q) * on; const x = cx + ux * d - uy * o, y = cy + (uy * d + ux * o) * C.squash - 15 * (1 - q) - 3;
            for (let m = 0; m < 4; m++) l.fillRect(Math.round(x + ux * m * 1.6), Math.round(y + uy * m * 1.6 * C.squash), 1, 1);
          }
        }
      }
      if (k.st === 'tea') {
        for (let i = 0; i < 6; i++) { const q = (s.t * 0.55 + i / 6) % 1, pot = i % 2; l.globalAlpha = 0.55 * (1 - q); l.fillStyle = '#fff6ea'; const x = cx + (pot ? 9 : 11) + Math.sin(q * 6 + i) * 2, y = (pot ? cy - 48 : cy - 7) - q * 14; l.fillRect(Math.round(x), Math.round(y), 1, 2); l.fillRect(Math.round(x) + 1, Math.round(y) - 1, 1, 1); }
        const b = Math.round(Math.abs(Math.sin(s.t * 4)) * 4); l.globalAlpha = 1;   // an arrow over it: come and drink
        const ax = Math.round(cx), ay = Math.round(cy - 72 - b);
        l.fillStyle = '#2a1404'; for (let i = 0; i < 7; i++) l.fillRect(ax - 7 + i, ay + i, 15 - i * 2, 2);
        for (let i = 0; i < 5; i++) { l.fillStyle = i ? '#ffd86a' : '#fff2b8'; l.fillRect(ax - 5 + i, ay + 1 + i, 11 - i * 2, 1); }
      }
    }
    if (s.briskT > 0 && s.hero.hp > 0 && !s.over) {   // warm through: wisps off him
      const hx = X(s.hero.x), hy = Y(s.hero.y) - heroUp(s), g = Math.min(1, s.briskT / 1.5);
      for (let i = 0; i < 5; i++) { const q = (s.t * 0.9 + i / 5) % 1, x = Math.round(hx + (hash(i, 7) - 0.5) * 14 + Math.sin(q * 7 + i) * 2), y = Math.round(hy - 12 - q * 16); l.globalAlpha = 0.7 * (1 - q) * g; l.fillStyle = i % 2 ? '#ffe2b0' : '#ffffff'; l.fillRect(x, y, 1, 2); l.fillRect(x + (i % 2 ? 1 : -1), y - 2, 1, 2); }
    }
    l.globalAlpha = 1;
  }
  // Драконье яйцо: its nest on the ground (the back half of it, the rim comes before the egg), a sea-green ring that says pick
  // it up; the circle the hatching burst takes in; the little dragon's shadow, and the ground its breath will scorch
  function drakeGround(s, X, Y) {
    const k = s.drake, C = CONFIG.drake, cx = X(k.x), cy = Y(k.y);
    if (k.st === 'egg' || k.st === 'lost') {
      const up = Math.min(1, k.t / C.rise), fd = k.st === 'lost' ? Math.max(0, 1 - k.stT / C.fade) : up, late = k.st === 'egg' && k.t > C.life - 6 && Math.floor(s.t * 6) % 2 === 0;
      l.globalAlpha = fd * 0.5; pxEllipse(l, Math.round(cx), Math.round(cy + 2), 20, 8, '#0a0608');
      const r = C.take * PPU + 3 + Math.sin(s.t * 4) * 1.5;
      l.globalAlpha = fd * (late ? 0.3 : 0.85); l.strokeStyle = '#6fe8d8'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, r, r * C.squash * 0.8, 0, 0, Math.PI * 2); l.stroke();
      l.globalAlpha *= 0.16; l.fillStyle = '#6fe8d8'; l.beginPath(); l.ellipse(cx, cy, r, r * C.squash * 0.8, 0, 0, Math.PI * 2); l.fill();
    } else if (k.st === 'held') {   // the open lava about him: rings to stand in
      const R = (C.pool + C.near) * PPU, fy = s.hero.y + CONFIG.bog.foot;
      for (const [x, y] of lavaPools(s, s.hero.x, fy, 150)) {
        const px = X(x), py = Y(y), inn = Math.hypot(x - s.hero.x, (y - fy) / C.squash) < C.pool + C.near;
        l.globalAlpha = inn ? 0.95 : 0.65 + 0.25 * Math.sin(s.t * 4); l.fillStyle = inn ? '#fff2b0' : '#ffb040';
        for (let i = 0; i < 48; i++) { if (i % 4 === 3) continue; const a = i / 48 * Math.PI * 2 + s.t * 0.35; l.fillRect(Math.round(px + Math.cos(a) * R), Math.round(py + Math.sin(a) * R * C.squash), 2, 1); }
      }
    } else if (k.st === 'hatch') {
      const q = k.stT / C.hatch, R = C.burst * PPU;
      l.globalAlpha = 0.25 + 0.5 * q; l.fillStyle = '#8ff4e4';
      for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2 + s.t * 0.8; l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * 0.8), i % 3 ? 1 : 2, 1); }
      l.globalAlpha = 0.45; pxEllipse(l, Math.round(cx), Math.round(cy), 8, 3, '#0a0608');
    } else if (k.st === 'fly' || k.st === 'gone') {
      l.globalAlpha = 0.4 * (k.st === 'gone' ? Math.max(0, 1 - k.stT / C.fade) : 1); pxEllipse(l, Math.round(cx), Math.round(cy + 1), 10, 4, '#0a0608');
      if (k.blow > 0) {
        const L = C.len * PPU, ux = Math.cos(k.a), uy = Math.sin(k.a);
        l.globalCompositeOperation = 'lighter';
        for (let i = 1; i < 5; i++) glow(cx + ux * L * i / 4.6, cy + uy * L * i / 4.6, 10 + i * 8, 'rgba(40,150,190,A)', 0.26);
        l.globalCompositeOperation = 'source-over';
      }
    }
    l.globalAlpha = 1;
  }
  // …the egg in its nest: it settles up out of the ash, rocks now and then; hatching it stands by the hero, shaking
  function drawDragonEgg(s, k, X, Y) {
    const C = CONFIG.drake, sx = Math.round(X(k.x)), sy = Math.round(Y(k.y));
    if (sx < -40 || sy < -50 || sx > W + 40 || sy > H + 40) return;
    if (k.st === 'hatch') {
      const q = k.stT / C.hatch, hop = Math.round(Math.abs(Math.sin(Math.min(1, q * 2.4) * Math.PI)) * 10), sh = Math.floor(s.t * 40) % 2 ? 1 : -1;
      l.globalCompositeOperation = 'lighter'; glow(sx, sy - 11 - hop, 16 + 18 * q, 'rgba(255,220,120,A)', 0.35 + 0.5 * q); l.globalCompositeOperation = 'source-over';
      spr('dregg', 3, sx + (q > 0.35 ? sh : 0), sy - 10 - hop);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + k.seed * 6, d = 9 + 26 * ((s.t * 2 + i * 0.37) % 1) * q; l.globalAlpha = q; l.fillStyle = '#fff2b0'; l.fillRect(Math.round(sx + Math.cos(a) * d), Math.round(sy - 11 - hop + Math.sin(a) * d), 2, 2); }
      l.globalAlpha = 1;
      return;
    }
    const up = Math.min(1, k.t / C.rise), al = k.st === 'lost' ? Math.max(0, 1 - k.stT / C.fade) : 1, late = k.st === 'egg' && k.t > C.life - 6 && Math.floor(s.t * 6) % 2 === 0, sink = k.st === 'lost' ? Math.round(12 * (1 - al)) : Math.round((1 - up) * (1 - up) * 18);
    const beat = (s.t * 0.8 + k.seed) % 1, rock = beat < 0.24 ? Math.round(Math.sin(beat / 0.24 * Math.PI * 4)) : 0;
    spr('dreggNest', 0, sx, sy - 2, false, false, al * up);
    l.save(); l.beginPath(); l.rect(sx - 14, sy - 40, 28, 43); l.clip();
    spr('dregg', 0, sx + rock, sy - 9 + sink, false, false, al * (late ? 0.6 : 1));
    l.restore();
    spr('dreggNest', 1, sx, sy + 1, false, false, al * up);
    l.globalCompositeOperation = 'lighter'; glow(sx, sy - 9 + sink, 15, 'rgba(90,230,210,A)', (0.18 + 0.12 * Math.sin(s.t * 3)) * al * up); l.globalCompositeOperation = 'source-over';
    l.globalAlpha = 1;
  }
  // …and all that is in the air: the egg over the hero's head with its bar, the heat streaming to it from the fires about; the
  // little dragon on the wing, its breath of blue fire; at the end it soars away
  function drakeAir(s, X, Y) {
    const k = s.drake, C = CONFIG.drake, h = s.hero;
    if (k.st === 'held') {
      const hx = Math.round(X(h.x)), bob = h.moving ? Math.round(Math.abs(Math.sin(s.t * 9)) * 2) : Math.round(Math.sin(s.t * 2.5)), hy = Math.round(Y(h.y) - heroUp(s) - 27 - bob), q = Math.min(1, k.heat / C.need), hot = k.fires > 0;
      const fires = [];
      for (const z of s.hazards) if (z.kind === 'ember' && !z.dead && Math.hypot(z.x - h.x, z.y - h.y) < z.r + C.near) fires.push([X(z.x), Y(z.y), z.x * 0.37]);
      for (const [x, y] of lavaPools(s, h.x, h.y + CONFIG.bog.foot, C.pool + C.near)) fires.push([X(x), Y(y), x * 0.37]);
      if (s.rift && s.rift.open) for (const [x, y] of s.rift.pts) if (Math.hypot(x - h.x, y - h.y - CONFIG.bog.foot) < C.near + 14) fires.push([X(x), Y(y), x * 0.37]);
      for (const v of s.geysers) { const P = geyserPhase(v); if (P && P.blow && Math.hypot(v.x - h.x, v.y - h.y - CONFIG.bog.foot) < CONFIG.geyser.r + C.near) fires.push([X(v.x), Y(v.y) - 10, v.x * 0.37]); }
      fires.length = Math.min(fires.length, 6);
      for (const [fx, fy, sd] of fires) for (let i = 0; i < 6; i++) {   // heat on its way into the shell
        const p = (s.t * 1.6 + i / 6 + sd) % 1, x = fx + (hx - fx) * p + Math.sin(p * 9 + i + sd) * 3 * (1 - p), y = fy + (hy - fy) * p - Math.sin(p * Math.PI) * 12;
        l.globalAlpha = 0.35 + 0.6 * p; l.fillStyle = p > 0.66 ? '#fff2b0' : i % 2 ? '#ffb040' : '#ff7a24'; l.fillRect(Math.round(x), Math.round(y), p > 0.5 ? 1 : 2, 2);
      }
      l.globalAlpha = 1; l.globalCompositeOperation = 'lighter'; glow(hx, hy, 14 + 12 * q, hot ? 'rgba(255,170,70,A)' : 'rgba(90,230,210,A)', 0.2 + 0.35 * q + (hot ? 0.15 : 0)); l.globalCompositeOperation = 'source-over';
      spr('dregg', k.part, hx + (q > 0.7 && Math.floor(s.t * 14) % 5 === 0 ? 1 : 0), hy);
      const bw = 20, bx = hx - 10, by = hy - 17;   // how warm it is
      l.fillStyle = '#0a0a14'; l.fillRect(bx - 1, by - 1, bw + 2, 5); l.fillStyle = '#2a3440'; l.fillRect(bx, by, bw, 3);
      const f = Math.round(bw * q); l.fillStyle = hot ? '#ff9a30' : '#4ac8bc'; l.fillRect(bx, by, f, 3); l.fillStyle = hot ? '#ffe6a0' : '#c6fff0'; l.fillRect(bx, by, f, 1);
      return;
    }
    if (k.st !== 'fly' && k.st !== 'gone') return;
    const gone = k.st === 'gone', q = gone ? k.stT / C.fade : 0, on = k.blow > 0, near = !gone && !on && k.cd < 0.35 && k.stT < C.dur && k.stT > 0.7;
    const grow = Math.min(1, k.stT / 0.35), sx = Math.round(X(k.x) + (gone ? k.face * 90 * q * q : 0)), sy = Math.round(Y(k.y) - C.up * PPU * (gone ? 1 : grow) - 3 + Math.sin(s.t * 5) * 2 - (gone ? 260 * q * q : 0)), late = !gone && k.stT > C.dur - 4 && Math.floor(s.t * 6) % 2 === 0;
    if (on) {   // the breath, out of its jaws to the ground
      const t = 1 - k.blow / C.blow, L = C.len * PPU * Math.min(1, t * 5), fade = Math.min(1, k.blow / 0.2), ux = Math.cos(k.a), uy = Math.sin(k.a), mx = sx + k.face * 14, my = sy - 2, ex = X(k.x), ey = Y(k.y) - 4;
      for (let j = 0; j < 80; j++) {
        const p = (j / 80 + s.t * 2.1) % 1, w = (5 + p * C.len * C.flare) * PPU, o = (hash(j, 5) - 0.5) * 1.7 * w * p, z = 2 + p * 6 * (0.6 + 0.7 * hash(j, 9));
        const gx = ex + ux * L * p - uy * o, gy = ey + uy * L * p + ux * o, m = Math.min(1, p * 1.6), x = mx + (gx - mx) * m, y = my + (gy - my) * m;
        l.globalAlpha = (0.85 - 0.6 * p) * fade; pxEllipse(l, Math.round(x), Math.round(y), Math.round(z), Math.round(z * 0.8), p < 0.22 ? '#f4fffb' : p < 0.45 ? '#a8fff0' : j % 3 ? '#3cc8e0' : '#2a78d8');
      }
      l.fillStyle = '#ffffff';
      for (let j = 0; j < 14; j++) { const p = (j / 14 + s.t * 2.8) % 1, o = (hash(j, 21) - 0.5) * C.len * C.flare * PPU * p, gx = ex + ux * L * p - uy * o, gy = ey + uy * L * p + ux * o, m = Math.min(1, p * 1.6); l.globalAlpha = 0.9 * (1 - p) * fade; l.fillRect(Math.round(mx + (gx - mx) * m), Math.round(my + (gy - my) * m), 2, 1); }
      l.globalAlpha = 1; l.globalCompositeOperation = 'lighter'; glow(mx, my, 16, 'rgba(120,240,255,A)', 0.6 * fade); l.globalCompositeOperation = 'source-over';
    }
    spr('drakeling', on ? 5 : near ? 4 : Math.floor(s.t * (gone ? 16 : 10)) % 4, sx, sy, k.face < 0, false, gone ? Math.max(0, 1 - q * 0.8) : late ? 0.6 : 1);
    if (gone) for (let i = 0; i < 8; i++) { const p = Math.max(0, q - i * 0.05), x = X(k.x) + k.face * 90 * p * p, y = Y(k.y) - C.up * PPU - 260 * p * p; l.globalAlpha = 0.8 * (1 - i / 8) * (1 - q); l.fillStyle = i % 2 ? '#ffd86a' : '#8ff4e4'; l.fillRect(Math.round(x + (hash(i, 3) - 0.5) * 10), Math.round(y + 8 + i * 2), 2, 2); }
    l.globalAlpha = 1;
  }
  // Снеговик: the furrow the ball has rolled in the snow, its shadow; lying, a ring of frost that says come up to it; left
  // alone big enough, a ring of dots closing round it till it stands up; the puddle he leaves
  const smanPx = q => smanK(CONFIG.snowman.r, q) * PPU, smanSize = q => q >= 1 ? 2 : q >= 0.5 ? 1 : 0;
  function smanGround(s, X, Y) {
    const k = s.sman, C = CONFIG.snowman, cx = X(k.x), cy = Y(k.y), r = smanPx(k.q);
    if (k.tr.length > 2) {   // one strip, its tail narrowing as the snow fills it in; pressed blue-grey, its rims heaped white
      const n = k.tr.length, L = [], R = [];
      for (let i = 0; i < n; i++) {
        const o = k.tr[i], p = k.tr[Math.max(0, i - 1)], q = k.tr[Math.min(n - 1, i + 1)], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
        const w = o.r * PPU * Math.min(1, Math.max(0, 1 - (s.t - o.t) / 5) * 2.5), x = X(o.x), y = Y(o.y), ox = -dy / d * w * 0.8, oy = dx / d * w * 0.4;
        L.push([x + ox, y + oy]); R.push([x - ox, y - oy]);
      }
      l.globalAlpha = 0.38; l.fillStyle = '#56699c'; l.beginPath(); l.moveTo(L[0][0], L[0][1]);
      for (let i = 1; i < n; i++) l.lineTo(L[i][0], L[i][1]);
      for (let i = n - 1; i >= 0; i--) l.lineTo(R[i][0], R[i][1]);
      l.closePath(); l.fill();
      l.globalAlpha = 0.6; l.strokeStyle = '#ffffff'; l.lineWidth = 1;
      for (const E of [L, R]) { l.beginPath(); l.moveTo(E[0][0], E[0][1]); for (let i = 1; i < n; i++) l.lineTo(E[i][0], E[i][1]); l.stroke(); }
    }
    const fd = k.st === 'gone' || k.st === 'lost' ? Math.max(0, 1 - k.stT / C.fade) : Math.min(1, k.t / C.rise);
    l.globalAlpha = 0.4 * fd; pxEllipse(l, Math.round(cx + 2), Math.round(cy), r * 1.12, r * 0.42, '#101830');
    if (k.st === 'gone') { l.globalAlpha = 0.6 * Math.sin(Math.min(1, k.stT / C.fade) * Math.PI); pxEllipse(l, Math.round(cx), Math.round(cy + 1), r * 1.5, r * 0.6, '#4a78b8'); pxEllipse(l, Math.round(cx - 2), Math.round(cy), r * 1.1, r * 0.38, '#9ccaf0'); }
    if (k.st === 'ball' && !k.push && k.t > C.rise) {
      const wait = k.q >= C.least, late = k.idle > C.life - 6 && Math.floor(s.t * 6) % 2 === 0, R = r + 9 + (wait ? 0 : Math.sin(s.t * 4) * 1.5), n = 36, on = wait ? Math.round(n * Math.min(1, k.idle / C.leave)) : n;
      for (let i = 0; i < n; i++) {
        if (!wait && i % 3 === 2) continue;
        const a = i / n * Math.PI * 2 - Math.PI / 2 + (wait ? 0 : s.t * 0.6);
        l.globalAlpha = i < on ? (late ? 0.35 : 0.95) : 0.3; l.fillStyle = i < on ? wait ? '#fff2b0' : '#1f6ea8' : '#3a4a78';
        l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy - r * 0.2 + Math.sin(a) * R * 0.62), 2, 2);
      }
    }
    l.globalAlpha = 1;
  }
  // …the ball itself; standing up, the second and the third ball hop out of it one after the other in a whirl of snow; the
  // snowman, his arm back and forward as he throws; near his end he drips and settles
  function drawSman(s, k, X, Y) {
    const C = CONFIG.snowman, sx = Math.round(X(k.x)), sy = Math.round(Y(k.y)), r = smanPx(k.q);
    if (sx < -60 || sy < -30 || sx > W + 60 || sy > H + 90) return;
    if (k.st === 'ball' || k.st === 'lost') {
      const up = Math.min(1, k.t / C.rise), sink = k.st === 'lost' ? k.stT / C.fade : 1 - up;
      l.save(); l.beginPath(); l.rect(sx - 40, sy - 60, 80, 62); l.clip();
      snowball(sx, sy - r + 1 + sink * sink * r * 2.2, r, k.roll, k.ux, k.uy * 0.7);
      l.restore();
      if (k.push) for (let i = 0; i < 5; i++) { const q = (s.t * 2.6 + i / 5) % 1; l.globalAlpha = 0.9 * (1 - q); l.fillStyle = i % 2 ? '#ffffff' : '#c8d6ee'; l.fillRect(Math.round(sx - k.ux * r * 0.7 - k.uy * (i - 2) * r * 0.35 - k.ux * q * 9), Math.round(sy - 1 - k.uy * r * 0.4 + k.ux * (i - 2) * r * 0.2 - Math.sin(q * Math.PI) * 7), 2, 2); }   // snow flung up behind it
      l.globalAlpha = 1;
      return;
    }
    const z = smanSize(k.q), G = SMAN[z], name = ['snowmanS', 'snowmanM', 'snowmanL'][z];
    if (k.st === 'up') {
      const q = k.stT / C.up, hop = a => { const p = Math.max(0, Math.min(1, (q - a) / 0.3)); return p <= 0 ? 0 : p < 1 ? p + 0.35 * Math.sin(p * Math.PI) : 1; };
      for (const [i, a] of [[2, 0.42], [1, 0.12], [0, -1]]) { const p = i ? hop(a) : 1; if (p > 0) snowball(sx, sy - G.up[0] - (G.up[i] - G.up[0]) * p + 1, G.r[i] * (i ? Math.min(1, 0.4 + p * 0.6) : 1), i ? undefined : k.roll, k.ux, k.uy); }
      for (let i = 0; i < 26; i++) {   // the whirl
        const p = (s.t * 1.3 + i / 26) % 1, a = i * 2.4 + s.t * 9, R = r * (1.7 - 0.7 * p);
        l.globalAlpha = 0.95 * Math.min(1, q * 4) * Math.sin(p * Math.PI); l.fillStyle = i % 3 ? '#ffffff' : '#9cc4f0'; l.fillRect(Math.round(sx + Math.cos(a) * R), Math.round(sy + Math.sin(a) * R * 0.35 - p * (G.up[2] + 14)), i % 4 ? 2 : 3, 2);
      }
      l.globalAlpha = 1;
      return;
    }
    const gone = k.st === 'gone', dur = smanK(C.dur, k.q), left = gone ? 0 : dur - k.stT, melt = gone ? 1 : Math.max(0, 1 - left / 3), sink = Math.round(gone ? 5 + k.stT / C.fade * G.h : melt * 5);
    const thrown = !gone && !(k.wind > 0) && k.cd > smanK(C.gap, k.q) - C.windup - 0.2 && k.stT > 0.4, f = k.wind > 0 ? 2 : thrown ? 3 : gone || (s.t + k.seed * 4) % 2.6 < 0.16 ? 1 : 0, sway = k.wind > 0 || thrown ? 0 : Math.round(Math.sin(s.t * 2.2 + k.seed * 6) * 0.8);
    l.save(); l.beginPath(); l.rect(sx - 50, sy - 90, 100, 92); l.clip();
    spr(name, f, sx + sway + (k.face < 0 ? -1 : 1), sy - G.h / 2 + 2 + sink, k.face < 0);
    l.restore();
    if (z === 2 && !gone) { l.globalCompositeOperation = 'lighter'; glow(sx + sway - k.face * 21, sy - 31 + sink, 15, 'rgba(255,190,90,A)', 0.42 + 0.06 * Math.sin(s.t * 7)); l.globalCompositeOperation = 'source-over'; }
    if (melt > 0) for (let i = 0; i < 6; i++) { const q = (s.t * 1.2 + i / 6) % 1; l.globalAlpha = 0.9 * (1 - q) * (gone ? Math.max(0, 1 - k.stT / C.fade) : melt); l.fillStyle = '#3a78c8'; l.fillRect(Math.round(sx + (hash(i, 3) - 0.5) * r * 2), Math.round(sy - G.up[2] * (1 - i / 7) + q * q * 22), 1, 3); }
    l.globalAlpha = 1;
  }
  // Ванька-встанька: out he hops head over heels, sways from side to side (the picture for the way and the lean nearest to his),
  // whirls round when the hero dashed into him, and at the end springs up and thumps down. Under him on the side he leans to runs
  // a row of dashes, as far off as his head will reach: gold at a small lean, red at a full one
  const vankaPic = (way, lean) => { const n = Math.min(4, Math.round(lean * 4)); return n > 0 ? 1 + ((Math.round(way / (Math.PI / 4)) % 8 + 8) % 8) * 4 + n - 1 : 0; };
  function vankaPose(v) {   // [picture, how high he is off the ground, how far along from where he hopped]
    const C = CONFIG.hero.vanka;
    if (v.st === 'hop') { const k = Math.min(1, v.t / C.rise); return [vankaPic(k * Math.PI * 4 * (v.ux < 0 ? -1 : 1), 1), 34 * 4 * k * (1 - k), k]; }
    if (v.st === 'bow') { const k = v.t / C.fall; return k < 1 ? [vankaPic(k * Math.PI * 4, 0.5), 30 * 4 * k * (1 - k), 1] : [vankaPic(Math.PI / 2, 0.55 * Math.sin(Math.min(1, (v.t - C.fall) / (C.off0 - C.fall)) * Math.PI)), 0, 1]; }
    if (v.spin > 0) return [vankaPic(Math.atan2(v.uy, v.ux) + (v.n + v.ph) * Math.PI * 2, 0.75), 0, 1];
    return [vankaPic(Math.atan2(v.uy, v.ux), v.a * Math.sin(Math.PI * v.ph)), 0, 1];
  }
  function vankaGround(s, v, X, Y) {
    const C = CONFIG.hero.vanka, [, z, k] = vankaPose(v), x = X(v.x0 + (v.x - v.x0) * k), y = Y(v.y0 + (v.y - v.y0) * k) + 4, r = Math.round(14 - z * 0.16);
    if (x < -90 || y < -90 || x > W + 90 || y > H + 90) return;
    pxEllipse(l, x, y, r, Math.round(r * 0.42), 'rgba(8,4,16,0.4)');
    if (v.st !== 'sway') return;
    const R = (C.reach + C.far * v.a) * s.stats.area * PPU, a0 = Math.atan2(v.uy, v.ux), all = v.spin > 0, q = Math.sin(Math.PI * Math.min(1, v.ph)), n = Math.max(6, Math.round(R * (all ? 0.9 : 0.38)));
    for (let i = 0; i <= n; i++) {
      if (i % 3 === 2) continue;
      const an = all ? i / n * Math.PI * 2 + s.t * 5 : a0 + (i / n * 2 - 1) * 1.36;
      l.fillStyle = v.a > 0.7 ? `rgba(255,96,72,${(0.18 + 0.6 * q).toFixed(3)})` : `rgba(255,214,110,${(0.18 + 0.6 * q).toFixed(3)})`;
      l.fillRect(Math.round(x + Math.cos(an) * R) - 1, Math.round(y + Math.sin(an) * R), 2, 1);
    }
  }
  function drawVanka(s, v, X, Y) {
    const [f, z, k] = vankaPose(v), x = Math.round(X(v.x0 + (v.x - v.x0) * k)), y = Math.round(Y(v.y0 + (v.y - v.y0) * k) + 4 - z);
    if (x < -40 || y < -30 || x > W + 40 || y > H + 50) return;
    spr('vanka', f, x, y - 16);
  }
  // …his head sweeps over that side: a crescent of air, thicker the further he leans, and where it struck somebody stars fly
  function vankaSlapFx(f, X, Y) {
    const k = f.t / f.life, R = f.r * PPU, x = X(f.x), y = Y(f.y) + 2, a0 = Math.atan2(f.uy, f.ux), w = 2 + Math.round(4 * f.a), half = f.all ? Math.PI : 1.36, n = Math.round(R * half * 1.1), al = 0.85 * (1 - k);
    for (let i = 0; i <= n; i++) {
      const u = i / n * 2 - 1, an = a0 + u * half, th = f.all ? w * 0.6 : w * (1 - u * u), r = R * (0.82 + 0.18 * k);
      if (th < 0.6) continue;
      for (let j = 0; j < th; j++) { l.fillStyle = j < th * 0.4 ? `rgba(255,255,255,${al.toFixed(3)})` : `rgba(255,${f.a > 0.7 ? 150 : 222},${f.a > 0.7 ? 96 : 140},${(al * 0.7).toFixed(3)})`; l.fillRect(Math.round(x + Math.cos(an) * (r - j * 1.4)), Math.round(y + Math.sin(an) * (r - j * 1.4)), 2, 2); }
    }
    if (f.n) for (let i = 0; i < 4 + 2 * Math.min(4, f.n); i++) {
      const an = f.all ? hash(i, f.seed) * 6.283 : a0 + (hash(i, f.seed) * 2 - 1) * 1.1, r = R * (0.5 + 0.75 * Math.sqrt(k) * (0.6 + 0.4 * hash(i, f.seed + 5))), px = Math.round(x + Math.cos(an) * r), py = Math.round(y + Math.sin(an) * r - 14 * k * (1 - k) * 4);
      l.fillStyle = `rgba(255,${i % 2 ? 236 : 180},${i % 2 ? 150 : 80},${(1 - k).toFixed(3)})`; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
    }
  }
  function vankaPushFx(f, X, Y) {   // a shove: three strokes at his side
    const k = f.t / f.life, x = X(f.x), y = Y(f.y) - 6;
    l.fillStyle = `rgba(255,250,232,${(0.9 * (1 - k)).toFixed(3)})`;
    for (const o of [-1, 0, 1]) { const px = x - f.ux * (3 + 9 * k) - f.uy * o * (4 + 3 * k), py = y - f.uy * (3 + 9 * k) + f.ux * o * (4 + 3 * k); l.fillRect(Math.round(px), Math.round(py), 2, 2); l.fillRect(Math.round(px - f.ux * 3), Math.round(py - f.uy * 3), 1, 1); }
  }
  function vankaThumpFx(f, X, Y) {   // he comes down: two rings run out, bits of turf fly
    const k = f.t / f.life, q = 1 - (1 - k) * (1 - k), R = f.r * PPU, x = X(f.x), y = Y(f.y) + 3;
    for (const [d, c] of [[0, '255,236,170'], [0.22, '255,130,88']]) {
      const r = R * (q - d) / (1 - d); if (r <= 2) continue;
      const n = Math.round(r * 3.2); l.fillStyle = `rgba(${c},${(0.9 * (1 - k)).toFixed(3)})`;
      for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2; l.fillRect(Math.round(x + Math.cos(an) * r), Math.round(y + Math.sin(an) * r), 2, 2); }
    }
    for (let i = 0; i < 18; i++) {
      const an = i / 18 * Math.PI * 2 + f.seed, r = R * q * (0.45 + 0.5 * hash(i, f.seed)), h = 60 * k * (1 - k) * (0.4 + 0.6 * hash(i, f.seed + 3));
      l.fillStyle = `rgba(${i % 3 ? '214,190,146' : '255,248,224'},${(1 - k).toFixed(3)})`; l.fillRect(Math.round(x + Math.cos(an) * r) - 1, Math.round(y + Math.sin(an) * r - h), i % 2 ? 2 : 3, 2);
    }
  }
  // Бархан: the dune with the sand still up on its crest, cut piece by piece from the picture of it whole and the one with
  // all its sand slid down. Along the crest still standing glints run and grains blow off into the hollow; till he first sets
  // foot on it, footprints walk along it to show the way
  const BKH_PIC = [0, 2, 2, 4, 4];   // by which way it opens: the picture; the third and the fifth are turned over
  function bkhCut(k, cx, cy, i0, i1, r0, r1) {   // the outline of pieces i0 to i1 between two distances from the middle (px); the horns' ends go with the first and the last
    const C = CONFIG.barkhan, h = C.span / C.n / 2, a0 = bkhAng(k, i0) - h - (i0 === 0 ? 0.2 : 0), a1 = bkhAng(k, i1) + h + (i1 === C.n - 1 ? 0.2 : 0), m = (i1 - i0 + 1) * 4;
    for (let j = 0; j <= m; j++) { const a = a0 + (a1 - a0) * j / m, x = cx + Math.cos(a) * r1, y = cy + Math.sin(a) * r1; if (j) l.lineTo(x, y); else l.moveTo(x, y); }
    for (let j = m; j >= 0; j--) { const a = a0 + (a1 - a0) * j / m; l.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); }
    l.closePath();
  }
  const bkhShow = k => k.st === 'gone' ? Math.max(0, 1 - k.stT / CONFIG.barkhan.fade) : Math.min(1, k.t / CONFIG.barkhan.rise);
  function bkhGround(s, X, Y) {
    const k = s.bkh, C = CONFIG.barkhan, R = C.r * PPU, cx = Math.round(X(k.x)), cy = Math.round(Y(k.y)), sh = bkhShow(k), far = R + BARKHAN.out + 6, flip = k.o === 2 || k.o === 4;
    if (cx < -far || cy < -far || cx > W + far || cy > H + far) return;
    const lo = [];   // for each piece: how near the middle its sand has come; 0 all down, `far` still up
    for (let i = 0; i < C.n; i++) lo.push(k.down.includes(i) ? 0 : far);
    for (const z of k.pour) lo[z.i] = Math.max(0, R * (1 - z.t / C.run));
    const pic = (n, up) => {   // the pieces that show it, neighbours as one
      l.save(); l.beginPath();
      for (let i = 0; i < C.n; i++) {
        if (up ? lo[i] <= 0 : lo[i] >= far) continue;
        let j = i; while (j + 1 < C.n && lo[j + 1] === lo[i]) j++;
        bkhCut(k, cx, cy, i, j, up ? 6 : Math.max(6, lo[i]), up ? lo[i] : far);
        i = j;
      }
      l.clip(); spr('barkhan', BKH_PIC[k.o] + n, cx, cy + Math.round((1 - Math.min(1, k.t / C.rise)) * 7), flip, false, sh * 0.96); l.restore();
    };
    if (k.down.length) pic(1, false);
    if (k.down.length < C.n || k.pour.length) pic(0, true);
    for (const z of k.pour) {   // the sand on its way: streaks running down behind the front, a pale roll at it
      const q = Math.min(1, z.t / C.run), a = bkhAng(k, z.i), h = C.span / C.n / 2, end = z.t > C.run ? 1 - (z.t - C.run) / 0.25 : 1;
      for (let j = 0; j < 34; j++) {
        const b = a + (hash(j, 7) * 2 - 1) * h, u = R * (1 - q * ((j / 34 + s.t * 1.7) % 1)), L = 3 + hash(j, 3) * 5;
        l.globalAlpha = 0.75 * end; l.fillStyle = j % 3 === 0 ? '#fdf0c8' : j % 3 === 1 ? '#8c6638' : '#ecd29c';
        for (let m = 0; m < L; m += 2) l.fillRect(Math.round(cx + Math.cos(b) * (u + m)), Math.round(cy + Math.sin(b) * (u + m)), 1 + (j & 1), 1);
      }
      const r = R * (1 - q), wd = Math.max(C.lane * PPU, C.r * C.span / C.n / 2 * PPU * (1 - q)), fx = cx + Math.cos(a) * r, fy = cy + Math.sin(a) * r;
      for (let j = -3; j <= 3; j++) { const x = fx - Math.sin(a) * wd * j / 3, y = fy + Math.cos(a) * wd * j / 3, b = 3.4 - Math.abs(j) * 0.5 + hash(j + 9, z.i) * 1.4; l.globalAlpha = 0.9 * end; pxEllipse(l, x, y + 1, b + 1, b * 0.8 + 1, '#a07844'); pxEllipse(l, x, y, b, b * 0.8, j & 1 ? '#fdf0c8' : '#ecd29c'); }
    }
    if (k.st === 'up' && k.got > 0) {   // what lies buried in the hollow begins to shine through, the brighter the more foes the sand has taken
      const g = Math.min(1, k.got / C.need);
      l.globalCompositeOperation = 'lighter'; glow(cx, cy, 10 + 16 * g, 'rgba(255,200,90,A)', (0.15 + 0.4 * g) * (0.85 + 0.15 * Math.sin(s.t * 5))); l.globalCompositeOperation = 'source-over';
      for (let j = 0; j < Math.min(k.got, C.need); j++) {
        const q = (s.t * 0.8 + hash(j, 11)) % 1, a = hash(j, 13) * 6.283, u = 3 + hash(j, 17) * 15 * g, x = Math.round(cx + Math.cos(a) * u), y = Math.round(cy + Math.sin(a) * u * 0.7 - q * 7);
        l.globalAlpha = Math.sin(q * Math.PI); l.fillStyle = j % 3 ? '#ffd45a' : '#ffffff'; l.fillRect(x, y, 1, 1); if (q > 0.35 && q < 0.65) { l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3); }
      }
    }
    if (k.prize === 'chest') {   // the song over, the chest comes up out of the sand in a shaft of light
      const q = Math.min(1, k.stT / C.show), e = 1 - (1 - q) * (1 - q), py = cy - CONFIG.bog.foot * PPU, top = Math.round(54 * e);
      l.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 3; j++) for (let m = 0; m < top; m += 3) { l.fillStyle = `rgba(255,206,110,${(0.2 * e * (1 - m / 54)).toFixed(3)})`; l.fillRect(cx - 4 - j * 4, Math.round(py) + 4 - m, 8 + j * 8, 3); }
      glow(cx, py, 22, 'rgba(255,210,90,A)', 0.5 * e); l.globalCompositeOperation = 'source-over';
      l.globalAlpha = 0.8; pxEllipse(l, cx, py + 7, 13, 4, '#6e4a28'); l.globalAlpha = 1;
      l.save(); l.beginPath(); l.rect(cx - 16, py - 30, 32, 38); l.clip(); spr('chest', 0, cx, py + (1 - e) * 15); l.restore();
      for (let j = 0; j < 12; j++) { const v = hash(j, 21), p = Math.min(1, q * (1 + v)), x = (hash(j, 23) - 0.5) * 34 * p; l.globalAlpha = 1 - p; l.fillStyle = j % 2 ? '#fdf0c8' : '#d6b47a'; l.fillRect(Math.round(cx + x), Math.round(py + 5 - 26 * v * Math.sin(p * Math.PI)), 2, 2); }
      l.globalAlpha = 1;
    }
    if (k.st === 'up' && k.down.length < C.n && sh >= 1) {
      const late = k.t > C.rise + C.life - 6 && Math.floor(s.t * 6) % 2 === 0, a0 = bkhAng(k, 0), a1 = bkhAng(k, C.n - 1), at = p => a0 + (a1 - a0) * p, pc = p => Math.min(C.n - 1, Math.floor(p * C.n));
      for (let j = 0; j < 66; j++) {   // the crest glints, a wave of light along it
        const p = (j + 0.5) / 66; if (lo[pc(p)] < far) continue;
        const g = Math.sin(p * 14 - s.t * 5) * 0.5 + 0.5, a = at(p);
        l.globalAlpha = (0.25 + 0.75 * g * g) * (late ? 0.25 : 1); l.fillStyle = '#ffffff';
        l.fillRect(Math.round(cx + Math.cos(a) * R) - (g > 0.75 ? 1 : 0), Math.round(cy + Math.sin(a) * R) - (g > 0.75 ? 1 : 0), g > 0.75 ? 2 : 1, g > 0.75 ? 2 : 1);
      }
      for (let j = 0; j < 30; j++) {   // grains blown off it
        const q = (s.t * (0.5 + 0.4 * hash(j, 2)) + hash(j, 5)) % 1, p = hash(j, 9); if (lo[pc(p)] < far) continue;
        const a = at(p) + q * 0.12, u = R - 2 - q * 22; l.globalAlpha = 0.8 * (1 - q); l.fillStyle = j % 3 ? '#ecd29c' : '#fdf0c8'; l.fillRect(Math.round(cx + Math.cos(a) * u), Math.round(cy + Math.sin(a) * u), 1, 1);
      }
      if (!k.down.length) for (let j = 0; j < 7; j++) {   // footprints on their way along it, from the horn nearest him
        const h = s.hero, d0 = Math.hypot(k.x + Math.cos(a0) * C.r - h.x, k.y + Math.sin(a0) * C.r - h.y), d1 = Math.hypot(k.x + Math.cos(a1) * C.r - h.x, k.y + Math.sin(a1) * C.r - h.y);
        const q = s.t * 0.35 % 1.25 - j * 0.045; if (q < 0 || q > 1) continue;
        const st = Math.floor(q * 22) / 22, a = at(d0 < d1 ? st : 1 - st), sd = Math.floor(q * 22) % 2 ? 3 : -3, x = Math.round(cx + Math.cos(a) * (R + sd)), y = Math.round(cy + Math.sin(a) * (R + sd));
        l.globalAlpha = 0.9 - j * 0.11; l.fillStyle = '#3a200c'; l.fillRect(x - 1, y - 1, 3, 3); l.fillStyle = '#fff8dc'; l.fillRect(x, y - 1, 1, 2);
      }
    }
    l.globalAlpha = 1;
  }
  // …over the foes: dust where the dune heaves up or blows away, and before each slide
  function bkhOver(s, X, Y) {
    const k = s.bkh, C = CONFIG.barkhan, R = C.r * PPU, cx = X(k.x), cy = Y(k.y), rise = k.t < C.rise ? Math.sin(k.t / C.rise * Math.PI) : k.st === 'gone' ? Math.sin(Math.min(1, k.stT / C.fade) * Math.PI) * 0.8 : 0;
    if (cx < -R * 2 || cy < -R * 2 || cx > W + R * 2 || cy > H + R * 2) return;
    if (rise > 0) for (let i = 0; i < 26; i++) {
      const a = bkhAng(k, hash(i, 4) * C.n - 0.5), q = (s.t * 0.9 + hash(i, 6)) % 1, u = R + (hash(i, 8) - 0.4) * 26, b = 3 + 5 * q;
      l.globalAlpha = 0.5 * rise * (1 - q); pxEllipse(l, cx + Math.cos(a) * u + q * 9, cy + Math.sin(a) * u - q * 14, b, b * 0.75, i % 3 ? '#e2c48c' : '#fbeabc');
    }
    for (const z of k.pour) {
      const q = Math.min(1, z.t / C.run), a = bkhAng(k, z.i), r = R * (1 - q), end = z.t > C.run ? 1 - (z.t - C.run) / 0.25 : 1;
      for (let i = 0; i < 9; i++) {
        const w = (hash(i, z.i) - 0.5) * 24 * (0.5 + 0.5 * (1 - q)), v = hash(i, z.i + 20), b = 2 + 4 * v * (0.4 + q), x = cx + Math.cos(a) * (r + v * 10) - Math.sin(a) * w, y = cy + Math.sin(a) * (r + v * 10) + Math.cos(a) * w - 3 - 9 * v * Math.sin(q * Math.PI);
        l.globalAlpha = 0.55 * end; pxEllipse(l, x, y, b, b * 0.8, i % 3 ? '#e2c48c' : '#fdf0c8');
      }
      for (let i = 0; i < 12; i++) { const v = hash(i, z.i + 40), p = (q * 1.6 + v) % 1, w = (hash(i, z.i + 60) - 0.5) * 26; l.globalAlpha = 0.95 * (1 - p) * end; l.fillStyle = i % 2 ? '#fdf0c8' : '#7a5430'; l.fillRect(Math.round(cx + Math.cos(a) * (r - p * 9) - Math.sin(a) * w), Math.round(cy + Math.sin(a) * (r - p * 9) + Math.cos(a) * w - 26 * p * (1 - p) * 2), 2, 2); }
    }
    l.globalAlpha = 1;
  }
  const bkhSunk = (s, a) => a.bkhT > s.t && !a.dead ? Math.min(1, (a.bkhT - s.t) / 0.3) : 0;   // how deep a foe sits in the sand
  // …his snowballs on their way, each with flakes behind it
  function drawSmanBalls(s, X, Y) {
    const C = CONFIG.snowman;
    for (const b of s.smanBalls) {
      const at = p => [X(b.x0 + (b.x - b.x0) * p), Y(b.y0 + (b.y - b.y0) * p) - b.up * PPU * (1 - p) - 6 * p - Math.sin(p * Math.PI) * 16], p = Math.min(1, b.t / C.fly), r = 2.6 + 2 * b.q;
      for (let i = 1; i < 6; i++) { const q = p - i * 0.05; if (q < 0) break; const [x, y] = at(q); l.globalAlpha = 0.8 - i * 0.13; l.fillStyle = i % 2 ? '#ffffff' : '#a6c4ee'; l.fillRect(Math.round(x + (hash(i, 5) - 0.5) * 4), Math.round(y + (hash(i, 8) - 0.5) * 4), 2, 2); }
      l.globalAlpha = 1; const [x, y] = at(p); snowball(x, y, r);
    }
  }
  // Скирда: under a rick alight the rye scorches dark out to the flames' reach, an orange rim marking it; after it falls in
  // the scorch fades with the smoke
  function rickGround(s, X, Y) {
    const k = s.rick, C = CONFIG.rick, cx = X(k.x), cy = Y(k.y), R = C.R * PPU;
    if (!k.lit) return;
    const fd = k.end ? Math.max(0, 1 - k.endT / C.fade) : 1, grow = Math.min(1, k.litT / 0.6);
    pxEllipse(l, cx, cy, R * grow, R * C.squash * grow, `rgba(26,14,6,${(0.42 * fd).toFixed(3)})`);
    if (k.end) return;
    l.strokeStyle = `rgba(255,${130 + Math.round(40 * Math.sin(s.t * 9))},40,${(0.5 + 0.15 * Math.sin(s.t * 7)).toFixed(3)})`; l.lineWidth = 1;
    l.beginPath(); l.ellipse(cx, cy, R * grow, R * C.squash * grow, 0, 0, Math.PI * 2); l.stroke();
    for (let i = 0; i < 14; i++) {   // small flames running in the stubble along the rim
      const b = i / 14 * Math.PI * 2 + k.seed * 6, q = (s.t * 2.4 + i * 0.41) % 1, x = Math.round(cx + Math.cos(b) * R * grow), y = Math.round(cy + Math.sin(b) * R * C.squash * grow);
      l.fillStyle = q < 0.5 ? '#ff7a24' : '#ffc04a'; l.fillRect(x, y - 1 - Math.round(q * 3), 1, 2);
    }
  }
  // the flames licking up a rick alight, lower as it burns down; sparks and smoke going up from it
  function rickFlames(s, k, sx, sy, burnt) {
    const top = 31 * (1 - burnt * 0.7), n = 13;
    l.globalCompositeOperation = 'lighter';
    glow(sx, sy - top * 0.6, 30 + 6 * (1 - burnt), 'rgba(255,130,40,A)', 0.32 + 0.06 * Math.sin(s.t * 13));
    l.globalCompositeOperation = 'source-over';
    for (let i = 0; i < n; i++) {
      const dx = -17 + i * 2.85, w = dx / 18, surf = top * Math.sqrt(Math.max(0, 1 - w * w)), q = Math.sin(s.t * (9 + i % 3) + i * 1.7 + k.seed * 20);
      const hgt = Math.round((6 + 8 * (1 - Math.abs(dx) / 18)) * (0.75 + 0.25 * q) * (1 - burnt * 0.5)), x = Math.round(sx + dx + Math.sin(s.t * 5 + i) * 0.8), y0 = Math.round(sy - 2 - surf * 0.55);
      l.fillStyle = '#c83a14'; l.fillRect(x, y0 - Math.round(hgt * 0.4), 2, Math.round(hgt * 0.4) + 1);
      l.fillStyle = '#ff7a24'; l.fillRect(x, y0 - Math.round(hgt * 0.75), 2, Math.round(hgt * 0.35));
      l.fillStyle = '#ffc04a'; l.fillRect(x + (i % 2), y0 - hgt, 1, Math.round(hgt * 0.25) + 1);
    }
    for (let i = 0; i < 8; i++) {   // sparks
      const q = (s.t * 0.9 + i / 8 + k.seed) % 1, x = Math.round(sx + Math.sin(s.t * 3 + i * 2.1) * (4 + q * 10)), y = Math.round(sy - top - 4 - q * 36);
      l.globalAlpha = 1 - q; l.fillStyle = i % 2 ? '#ffd27a' : '#ff9a30'; l.fillRect(x, y, 1, 1);
    }
    for (let i = 0; i < 4; i++) {   // smoke
      const q = (s.t * 0.35 + i / 4 + k.seed) % 1, z = Math.round(3 + q * 6), x = Math.round(sx + 3 + q * 10 + Math.sin(s.t + i) * 2), y = Math.round(sy - top - 10 - q * 40);
      l.globalAlpha = 0.35 * (1 - q) * Math.min(1, q * 4); l.fillStyle = '#4a4440'; l.fillRect(x - z, y - z, z * 2, z * 2 - 1);
    }
    l.globalAlpha = 1;
  }
  // the burning tufts it flings, each on its arc to where it falls
  function drawRickEmbers(s, X, Y) {
    const C = CONFIG.rick;
    for (const m of s.rick.embers) {
      const q = Math.min(1, m.t / C.fly);
      for (let j = 3; j >= 0; j--) {   // a trail behind it
        const p = Math.max(0, q - j * 0.06), x = Math.round(X(m.x + (m.tx - m.x) * p)), y = Math.round(Y(m.y + (m.ty - m.y) * p) - Math.sin(Math.PI * p) * 22);
        l.globalAlpha = j ? 0.5 - j * 0.12 : 1; l.fillStyle = j ? '#ff7a24' : '#ffd27a'; l.fillRect(x - (j ? 0 : 1), y - (j ? 0 : 1), j ? 1 : 3, j ? 1 : 2);
        if (!j) { l.fillStyle = HAY[3]; l.fillRect(x - 2, y + 1, 1, 1); l.fillRect(x + 2, y, 1, 1); }
      }
    }
    l.globalAlpha = 1;
  }
  // the cat herself, over the crowd and the night: a soft violet halo, her shadow, the running cat, her yellow eyes glinting
  function drawCat(s, X, Y) {
    const c = s.cat;
    if (c.d >= c.len) return;
    const x = X(c.x + c.ux * c.d), y = Y(c.y + c.uy * c.d);
    if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return;
    const fr = Math.floor(s.t * 14) % 4, flip = c.ux < 0;
    l.globalCompositeOperation = 'lighter'; glow(x, y - 3, 12, 'rgba(150,110,255,A)', 0.3); l.globalCompositeOperation = 'source-over';
    shadow(x, y + 2, 9);
    spr('blackcat', fr, x, Math.round(y - 4 - (fr % 2)), flip, false);
    const ex = Math.round(x + (flip ? -6 : 6)), ey = Math.round(y - 6 - (fr % 2));
    l.globalCompositeOperation = 'lighter'; glow(ex, ey, 3, 'rgba(255,224,64,A)', 0.6); l.globalCompositeOperation = 'source-over';
  }
  // a jinxed foe: a small black cat's head with yellow eyes bobbing over it, rimmed in violet so it reads on any ground;
  // it blinks out over the last second
  function drawJinx(s, X, Y) {
    for (const e of s.enemies) {
      if (!(e.jinxT > 0) || e.dead || e.under) continue;
      if (e.jinxT < 1 && Math.floor(s.t * 10) % 2) continue;
      const sx = Math.round(X(e.x)), sy = Y(e.y);
      if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 40) continue;
      const d = ENEMIES[e.type], sp = SP[e.spr || d.sprite], ek = e.elite ? eliteScale(d.sprite) : 1, hh = (sp ? sp[0].h : 12) * ek;
      const top = Math.round(sy - hh / 2 - 9 + Math.sin(s.t * 5 + e.id) * 1.2) - (e.fearT > 0 ? 9 : 0);
      l.fillStyle = 'rgba(184,150,240,0.75)';   // the rim
      l.fillRect(sx - 4, top + 1, 9, 4); l.fillRect(sx - 3, top + 5, 7, 1); l.fillRect(sx - 3, top - 1, 2, 2); l.fillRect(sx + 2, top - 1, 2, 2);
      l.fillStyle = '#0c0812';
      l.fillRect(sx - 3, top + 1, 7, 3); l.fillRect(sx - 2, top + 4, 5, 1); l.fillRect(sx - 3, top, 1, 1); l.fillRect(sx + 3, top, 1, 1); l.fillRect(sx - 2, top, 1, 1); l.fillRect(sx + 2, top, 1, 1);
      l.fillStyle = '#ffe040'; l.fillRect(sx - 2, top + 2, 1, 1); l.fillRect(sx + 2, top + 2, 1, 1);
    }
  }
  // Болотные огни. wispPos: where the light is now (flitting from the last spot to the new one along a low arc)
  function wispPos(w) {
    const p = w.pts[w.k];
    if (!(w.fly > 0) || !w.k) return p;
    const q = 1 - w.fly / CONFIG.wisps.fly, e = q * q * (3 - 2 * q), o = w.pts[w.k - 1];
    return { x: o.x + (p.x - o.x) * e, y: o.y + (p.y - o.y) * e, lift: Math.sin(Math.PI * e) * 10 };
  }
  // the ground under the lights: a shimmer of gas left along the way the hero followed them (it is what will burn),
  // the cold glow of the light on the mire; then the flame running back along the path from the last light, brightest at its front
  function wispGround(s, X, Y) {
    const w = s.wisps, C = CONFIG.wisps, F = C.flare;
    if (w.flare) {
      const fl = w.flare, top = Math.min(fl.d, fl.len), fr = Math.floor(s.t * 14);
      l.globalCompositeOperation = 'lighter';
      for (let d = 0; d < top; d += 3) {
        const age = (fl.d - d) / F.speed; if (age >= F.glow) continue;
        const a = 1 - age / F.glow, p = wispAlong(w.flare.pts, d), x = X(p.x), y = Y(p.y);
        if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
        glow(x, y - 3, 11, 'rgba(255,120,40,A)', 0.3 * a);
      }
      if (fl.d < fl.len) { const p = wispAlong(w.flare.pts, fl.d); glow(X(p.x), Y(p.y) - 4, 22, 'rgba(255,230,150,A)', 0.9); glow(X(p.x), Y(p.y) - 3, 8, 'rgba(255,255,230,A)', 0.9); }
      l.globalCompositeOperation = 'source-over';
      for (let d = 0, i = 0; d < top; d += 3, i++) {   // tongues of flame, tallest just behind the front
        const age = (fl.d - d) / F.speed; if (age >= F.glow) continue;
        const a = 1 - age / F.glow, p = wispAlong(w.flare.pts, d), bx = X(p.x), by = Y(p.y);
        if (bx < -20 || by < -20 || bx > W + 20 || by > H + 20) continue;
        l.globalAlpha = Math.min(1, a * 1.6);
        for (let j = 0; j < 2; j++) {
          const x = Math.round(bx + (hash(i, j * 3 + 1) - 0.5) * 8), y = Math.round(by + (hash(i, j * 3 + 2) - 0.5) * 4);
          const ht = Math.max(2, Math.round((4 + 9 * hash(i * 2 + j, fr)) * Math.pow(a, 0.7) * (age < 0.25 ? 1.25 : 1)));
          l.fillStyle = '#a02a12'; l.fillRect(x - 1, y - Math.round(ht * 0.55), 3, Math.round(ht * 0.55) + 1);
          l.fillStyle = a > 0.35 ? '#ff8a2a' : '#d8501e'; l.fillRect(x - (ht > 6 ? 1 : 0), y - Math.round(ht * 0.85), ht > 6 ? 2 : 1, Math.round(ht * 0.85));
          l.fillRect(x, y - ht, 1, 1);
          if (a > 0.45) { l.fillStyle = '#ffe680'; l.fillRect(x, y - Math.round(ht * 0.55), 1, Math.max(1, Math.round(ht * 0.45))); }
        }
        if (age > 0.4 && hash(i, fr + 7) < 0.35) { l.fillStyle = '#ffb060'; l.fillRect(Math.round(bx + (hash(i, fr) - 0.5) * 8), Math.round(by - 6 - age * 12), 1, 1); }   // embers
      }
      l.globalAlpha = 1;
      return;
    }
    const fade = w.end ? 1 - w.endT / C.fade : 1, cur = wispPos(w);
    const trail = w.pts.slice(0, w.k).concat(w.k ? [cur] : []);
    for (let i = 1; i < trail.length; i++) {   // the gas the lights left behind: dotted, faintly shimmering
      const a = trail[i - 1], b = trail[i], L = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = 0, j = 0; d < L; d += 4, j++) {
        const x = Math.round(X(a.x + (b.x - a.x) * d / L)), y = Math.round(Y(a.y + (b.y - a.y) * d / L));
        if (x < -8 || y < -8 || x > W + 8 || y > H + 8) continue;
        const sh = 0.5 + 0.5 * Math.sin(s.t * 3 - (i * 40 + d) * 0.15);
        if (j % 3 === 0) { l.globalCompositeOperation = 'lighter'; glow(x, y, 8, 'rgba(120,230,200,A)', 0.3 * fade); l.globalCompositeOperation = 'source-over'; }
        l.fillStyle = `rgba(190,255,230,${((0.5 + 0.4 * sh) * fade).toFixed(3)})`;
        l.fillRect(x + (j % 2 ? 1 : -1), y, 2, 1);
        if (hash(i * 97 + j, 11) < 0.18) {   // a bubble of gas rising off the trail
          const u = (s.t * 0.8 + hash(j, i)) % 1;
          l.fillStyle = `rgba(200,255,235,${(0.6 * (1 - u) * fade).toFixed(3)})`;
          l.fillRect(x + 2, Math.round(y - 2 - u * 7), 1, 1);
        }
      }
    }
    const gx = X(cur.x), gy = Y(cur.y);
    l.globalCompositeOperation = 'lighter';
    glow(gx, gy, 12, 'rgba(110,220,255,A)', 0.3 * fade);
    l.globalCompositeOperation = 'source-over';
  }
  // Гремучий газ. gasBlob: an oval of dithered haze, thicker to the middle, cached per size and colour (the cloud's body
  // on the ground, its drifting wisps over the crowd). gasLook: how grown and how thick a cloud is now, and its size on screen
  const gasCache = new Map();
  function gasBlob(R, rgb) {
    R = Math.max(3, Math.round(R / 2) * 2);
    const key = R + ':' + rgb;
    let c = gasCache.get(key);
    if (c) return c;
    if (gasCache.size > 80) gasCache.clear();
    const ry = Math.max(2, Math.round(R * CONFIG.gas.squash)), [cr, cg, cb] = rgb.split(',').map(Number), w = R * 2, hh = ry * 2;
    c = document.createElement('canvas'); c.width = w; c.height = hh;
    const g = c.getContext('2d'), img = g.createImageData(w, hh), D = img.data;
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot((x + 0.5 - R) / R, (y + 0.5 - ry) / ry);
      if (d >= 1) continue;
      const band = Math.min(3, Math.floor(3 * Math.pow(1 - d, 0.6) + BAYER[(y & 3) * 4 + (x & 3)] / 16));
      if (!band) continue;
      const i = (y * w + x) * 4; D[i] = cr; D[i + 1] = cg; D[i + 2] = cb; D[i + 3] = band * 72;
    }
    g.putImageData(img, 0, 0);
    gasCache.set(key, c);
    return c;
  }
  function gasLook(c, X, Y) {
    const C = CONFIG.gas, grow = Math.min(1, c.t / C.rise), a = c.lit ? 1 : Math.min(grow, Math.max(0, (c.life - c.t) / C.fade));
    const R = c.r * C.reach * PPU * (0.55 + 0.45 * grow);
    return { a, R, ry: R * C.squash, cx: X(c.x), cy: Y(c.y), q: c.lit ? Math.max(0, Math.min(1, 1 - c.fuse / (c.fuse0 || C.fuse))) : 0 };
  }
  // on the ground: a sickly yellow haze where the cloud lies, a dotted rim drifting round it, bubbles winking up out of the
  // floor; once lit it glows red from the spark outward and the rim blinks orange
  function gasGround(s, X, Y) {
    for (const c of s.gas) {
      const { a, R, ry, cx, cy, q } = gasLook(c, X, Y);
      if (a <= 0 || cx < -R || cy < -ry || cx > W + R || cy > H + ry) continue;
      const b = gasBlob(R, '176,198,78');
      l.globalAlpha = a; l.drawImage(b, Math.round(cx - b.width / 2), Math.round(cy - b.height / 2));
      if (c.lit) {   // the floor under the burnt part goes red
        l.save(); l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.clip();
        l.globalCompositeOperation = 'lighter';
        glow(X(c.sx), Y(c.sy), Math.max(6, q * R * 2.2), 'rgba(255,110,30,A)', 0.55);
        l.restore();
      }
      const blink = c.lit ? 0.6 + 0.4 * Math.sin(s.t * 40) : 1;
      l.globalAlpha = 1;
      l.strokeStyle = c.lit ? `rgba(255,150,60,${(0.9 * blink).toFixed(3)})` : `rgba(222,238,128,${(0.5 * a).toFixed(3)})`; l.lineWidth = 1;
      l.setLineDash([2, 3]); l.lineDashOffset = s.t * (c.lit ? 30 : 4);
      l.beginPath(); l.ellipse(Math.round(cx) + 0.5, Math.round(cy) + 0.5, R, ry, 0, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]);
      const sd = Math.floor(c.seed * 1000);
      for (let i = 0; i < 8; i++) {   // bubbles of gas rising out of cracks in the floor
        const u = (s.t * 0.6 + hash(i, sd)) % 1, an = hash(i + 10, sd) * 6.283, d = Math.sqrt(hash(i + 20, sd)) * 0.8;
        l.fillStyle = `rgba(236,248,150,${((1 - u) * 0.8 * a).toFixed(3)})`;
        l.fillRect(Math.round(cx + Math.cos(an) * d * R), Math.round(cy + Math.sin(an) * d * ry - u * 9), 1, u < 0.3 ? 2 : 1);
      }
    }
    l.globalAlpha = 1;
  }
  // over the crowd: slow wisps of the cloud drift across whoever stands in it (thin, so foes stay readable); lit, a
  // front of flame tongues runs out from the spark through the cloud and leaves embers behind
  function gasVeil(s, X, Y) {
    const fr = Math.floor(s.t * 14);
    for (const c of s.gas) {
      const { a, R, ry, cx, cy, q } = gasLook(c, X, Y);
      if (a <= 0 || cx < -R || cy < -ry - 20 || cx > W + R || cy > H + ry) continue;
      const sd = Math.floor(c.seed * 1000), pr = c.r * PPU * 0.32;
      for (let i = 0; i < 8; i++) {
        const an = hash(i, sd) * 6.283 + s.t * (0.12 + 0.1 * hash(i + 9, sd)) * (i % 2 ? 1 : -1), d = Math.sqrt(hash(i + 30, sd)) * 0.72;
        const b = gasBlob(pr * (0.8 + 0.5 * hash(i + 40, sd)), '214,228,120');
        l.globalAlpha = (c.lit ? 0.4 * (1 - q) : 0.42) * a;
        l.drawImage(b, Math.round(cx + Math.cos(an) * d * R - b.width / 2), Math.round(cy + Math.sin(an) * d * ry - 5 - 3 * Math.sin(s.t * 0.7 + i) - b.height / 2));
      }
      l.globalAlpha = 1;
      if (!c.lit) continue;
      const sx = X(c.sx), sy = Y(c.sy), far = Math.hypot(Math.abs(sx - cx) + R, (Math.abs(sy - cy) + ry) / CONFIG.gas.squash), rf = q * far;
      for (let i = 0, n = 26; i < n; i++) {   // the front: tongues of flame where it crosses the cloud
        const an = i / n * 6.283 + hash(i, sd) * 0.2, x = sx + Math.cos(an) * rf, y = sy + Math.sin(an) * rf * CONFIG.gas.squash;
        if (((x - cx) / R) ** 2 + ((y - cy) / ry) ** 2 >= 1) continue;
        const bx = Math.round(x), by = Math.round(y), ht = Math.max(3, Math.round(5 + 8 * hash(i, fr)));
        l.fillStyle = '#a02a12'; l.fillRect(bx - 1, by - Math.round(ht * 0.55), 3, Math.round(ht * 0.55) + 1);
        l.fillStyle = '#ff8a2a'; l.fillRect(bx - (ht > 7 ? 1 : 0), by - Math.round(ht * 0.85), ht > 7 ? 2 : 1, Math.round(ht * 0.85));
        l.fillRect(bx, by - ht, 1, 1);
        l.fillStyle = '#ffe680'; l.fillRect(bx, by - Math.round(ht * 0.5), 1, Math.max(1, Math.round(ht * 0.4)));
      }
      for (let i = 0; i < 10; i++) {   // embers in the burnt part behind it
        const an = hash(i + 70, sd) * 6.283, d = hash(i + 80, fr) * rf, x = sx + Math.cos(an) * d, y = sy + Math.sin(an) * d * CONFIG.gas.squash;
        if (((x - cx) / R) ** 2 + ((y - cy) / ry) ** 2 >= 1) continue;
        l.fillStyle = i % 2 ? '#ffb060' : '#ff6a20'; l.fillRect(Math.round(x), Math.round(y - 2 - hash(i, fr) * 6), 1, 1);
      }
      l.globalCompositeOperation = 'lighter';
      glow(sx, sy - 3, 8 + q * 10, 'rgba(255,200,90,A)', 0.7);
      l.globalCompositeOperation = 'source-over';
    }
  }
  // the light itself: a cold flickering flame over the mire, bobbing, a row of pips above it (lights caught out of n);
  // it blinks in its last seconds and goes out in a wisp of smoke; flitting on, it leaves a short streak
  function drawWisp(s, w, X, Y) {
    const C = CONFIG.wisps, p = wispPos(w), bob = Math.sin(s.t * 3 + w.seed * 9) * 2;
    const sx = X(p.x), sy = Y(p.y) - C.hover * PPU + bob - (p.lift || 0) * PPU;
    if (sx < -30 || sy < -40 || sx > W + 30 || sy > H + 30) return;
    const fade = w.end ? 1 - w.endT / C.fade : 1, late = !w.end && w.t > C.wait - C.blink, blink = late && Math.floor(w.t * 6) % 2 === 1;
    const al = fade * (blink ? 0.4 : 1), fr = Math.floor(s.t * 9 + w.seed * 4);
    if (w.fly > 0 && w.k) for (let j = 1; j <= 3; j++) {   // the streak behind a flitting light
      const q = Math.max(0, 1 - w.fly / C.fly - j * 0.08), e = q * q * (3 - 2 * q), o = w.pts[w.k - 1], n = w.pts[w.k];
      const tx = X(o.x + (n.x - o.x) * e), ty = Y(o.y + (n.y - o.y) * e) - C.hover * PPU - Math.sin(Math.PI * e) * 10 * PPU + bob;
      spr('bogLight', fr + j, tx, ty, false, false, 0.3 / j);
    }
    l.globalCompositeOperation = 'lighter';
    glow(sx, sy + 1, 18, 'rgba(110,220,255,A)', 0.45 * al);
    glow(sx, sy + 2, 6, 'rgba(230,255,255,A)', 0.6 * al);
    l.globalCompositeOperation = 'source-over';
    spr('bogLight', fr, sx, w.end ? sy - (1 - fade) * 6 : sy, false, false, al);
    if (w.end) {   // gone out: a curl of grey smoke
      for (let i = 0; i < 5; i++) {
        l.fillStyle = `rgba(150,160,160,${(0.6 * fade).toFixed(3)})`;
        l.fillRect(Math.round(sx + Math.sin(i * 1.7 + w.endT * 6) * 2), Math.round(sy - 4 - i * 2 - (1 - fade) * 10), 1, 1);
      }
      return;
    }
    const n = C.n, px0 = Math.round(sx - (n - 1) * 2), py = Math.round(sy - 13);
    for (let i = 0; i < n; i++) {   // lights caught so far, out of n
      const x = px0 + i * 4;
      l.fillStyle = '#10262c'; l.fillRect(x - 1, py - 1, 4, 4);
      l.fillStyle = i < w.k ? '#e8ffff' : i === w.k ? (Math.floor(s.t * 4) % 2 ? '#7fd8e8' : '#3a7a88') : '#2a4a52';
      l.fillRect(x, py, 2, 2);
    }
  }

  // Сторожевой костёр. On the ground: the warm circle where the hero mends (an amber dotted ring, livelier while he is
  // in it) and a gold arc running round the hearth as far as the fire has held
  // Сухая гроза: before a bolt, a cloud's shadow darkens the spot and static crackles in it; the grass it lit burns in
  // ragged tongues over a smouldering bed, blackens under them and lies as ash, still glinting with embers for a while;
  // smoke and sparks rise. The scorch and the ash are drawn once per step of a cell's burning onto a canvas that keeps
  // them (one per bolt, in world pixels), so a frame only lays that down. A cell's rim is drawn under its own core and
  // its neighbours' (they are drawn again over it), so the burnt patches merge with no seams
  const thunderKeep = { id: -1, packs: [] };
  function thunderPack(st, b) {
    if (thunderKeep.id !== st.id) { thunderKeep.id = st.id; thunderKeep.packs = []; }
    let P = thunderKeep.packs[b];
    if (!P) {
      const B = st.bolts[b], C = CONFIG.thunder, half = B.R * 1.15 + C.cell * 2, sz = Math.ceil(half * 2 * PPU) + 4, cv = document.createElement('canvas');
      cv.width = cv.height = sz;
      P = thunderKeep.packs[b] = { ox: Math.floor((B.x - half) * PPU), oy: Math.floor((B.y - half) * PPU), sz, cv, stage: {} };
    }
    return P;
  }
  function thunderScorch(st, P, c, stage, rim) {   // a cell's scorch at a step of its burning: the brown rim, or the dark core (flecked once it is ash)
    const C = CONFIG.thunder, cs = C.cell * PPU, k = stage / 4, hj = hash(c.i * 31 + c.j * 17 + 5), x = (c.i + 0.5) * cs - P.ox, y = (c.j + 0.5) * cs - P.oy, q = P.cv.getContext('2d');
    if (rim) { pxEllipse(q, x + (hj - 0.5) * 3, y, cs * (0.5 + 0.38 * k), cs * (0.45 + 0.35 * k), '#3d2d1f'); return; }
    pxEllipse(q, x - (hj - 0.5) * 3, y + 1, cs * (0.4 + 0.37 * k), cs * (0.36 + 0.36 * k), stage < 4 ? '#221d19' : '#1b1815');
    if (stage === 4) for (let f = 0; f < 4; f++) {   // grey flecks of burnt grass in the ash
      q.fillStyle = f === 3 ? '#151210' : '#4d4741';
      q.fillRect(Math.round(x + (hash(c.i * 7 + c.j * 13 + f) - 0.5) * cs), Math.round(y + (hash(c.i * 11 + c.j * 5 + f * 3) - 0.5) * cs), 1 + (f === 0), 1);
    }
  }
  function thunderGround(s, X, Y) {
    const st = s.thunder, C = CONFIG.thunder, cs = C.cell * PPU, fade = st.out < 0 ? 1 : Math.max(0, 1 - (st.t - st.out) / C.scar);
    const fire = [], fresh = [];
    for (const key in st.cells) {   // bring each kept scorch up to the cell's step: four while it burns, then ash
      const c = st.cells[key], age = st.t - c.at;
      if (age < 0) continue;
      const stage = age >= C.burn ? 4 : Math.floor(age / C.burn * 4), P = thunderPack(st, c.b);
      if (age < C.burn) fire.push(c); else if (age < C.burn + 3) fresh.push(c);
      if ((P.stage[key] ?? -1) >= stage) continue;
      P.stage[key] = stage;
      thunderScorch(st, P, c, stage, true);
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {   // its core and the neighbours' over the new rim
        const nk = (c.i + di) + ',' + (c.j + dj), n = st.cells[nk], ns = P.stage[nk];
        if (n && n.b === c.b && ns >= 0) thunderScorch(st, P, n, ns, false);
      }
    }
    const x0 = X(0), y0 = Y(0);
    l.globalAlpha = 0.8 * fade;
    for (const P of thunderKeep.packs) if (P && x0 + P.ox < W && y0 + P.oy < H && x0 + P.ox + P.sz > 0 && y0 + P.oy + P.sz > 0) l.drawImage(P.cv, x0 + P.ox, y0 + P.oy);
    l.globalAlpha = 1;
    const seen = c => { const x = X((c.i + 0.5) * C.cell), y = Y((c.j + 0.5) * C.cell); return x > -cs && y > -cs && x < W + cs && y < H + cs; };
    for (const c of fresh) {   // embers still glinting in fresh ash
      if (!seen(c)) continue;
      const after = st.t - c.at - C.burn, x = X((c.i + 0.5) * C.cell), y = Y((c.j + 0.5) * C.cell);
      for (let q = 0; q < 2; q++) {
        const hq = hash(c.i * 3 + c.j * 29 + q * 7);
        if (Math.sin(s.t * (3 + hq * 4) + hq * 20) <= 0.2 + after * 0.25) continue;
        l.fillStyle = after < 1.2 ? '#ff8a2a' : '#c2401c';
        l.fillRect(Math.round(x + (hq - 0.5) * cs * 0.8), Math.round(y + (hash(c.j * 3 + c.i * 23 + q) - 0.5) * cs * 0.7), 1, 1);
      }
    }
    const burning = fire.filter(seen);
    if (burning.length) {   // the burning cells: a smouldering bed, one soft glow for every 2×2 of them, the tongues of flame, smoke and sparks
      l.fillStyle = 'rgba(86,26,12,0.8)';
      for (const c of burning) {
        const age = st.t - c.at, hot = Math.min(1, age / 0.3) * Math.min(1, (C.burn - age) / 0.7);
        if (hot < 0.15) continue;
        l.beginPath(); l.ellipse(X((c.i + 0.5) * C.cell), Y((c.j + 0.5) * C.cell), cs * 0.78 * hot, cs * 0.7 * hot, 0, 0, Math.PI * 2); l.fill();
      }
      l.fillStyle = '#d2481c';
      for (const c of burning) {
        const age = st.t - c.at;
        if (age < 0.15 || C.burn - age < 0.4) continue;
        const x = X((c.i + 0.5) * C.cell), y = Y((c.j + 0.5) * C.cell);
        for (let q = 0; q < 5; q++) l.fillRect(Math.round(x + (hash(c.i * 19 + c.j * 7 + q * 5) - 0.5) * cs * 0.9), Math.round(y + (hash(c.j * 17 + c.i * 11 + q) - 0.5) * cs * 0.8), 2, 1);
      }
      l.globalCompositeOperation = 'lighter';
      for (const c of burning) {
        if ((c.i & 1) || (c.j & 1)) continue;
        const age = st.t - c.at, hot = Math.min(1, age / 0.25) * Math.min(1, (C.burn - age) / 0.5);
        glow(X((c.i + 1) * C.cell), Y((c.j + 1) * C.cell) - 4, cs * 1.8, 'rgba(255,100,30,A)', 0.15 * hot);
      }
      l.globalCompositeOperation = 'source-over';
      burning.sort((p, q) => p.j - q.j);
      const BANDS = [[0, 4, '#b8321a'], [0.18, 4, '#ff7a24'], [0.3, 3, '#ff7a24'], [0.5, 3, '#ffc54a'], [0.62, 2, '#ffc54a'], [0.85, 1, '#fff0b0']];
      for (const c of burning) {
        const age = st.t - c.at, hot = Math.min(1, age / 0.3) * Math.min(1, (C.burn - age) / 0.6);
        const cx0 = X(c.i * C.cell), cy0 = Y(c.j * C.cell);
        for (let q = 0; q < 3; q++) {   // a tongue in bands: wide and dark red at its root, narrow and yellow higher, a pale tip
          const hx = hash(c.i * 41 + c.j * 7 + q * 13), hy = hash(c.j * 37 + c.i * 3 + q * 19);
          const bx = Math.round(cx0 + (0.1 + 0.8 * hx) * cs), by = Math.round(cy0 + (0.2 + 0.7 * (q / 3 + hy / 3)) * cs);
          const fl = Math.sin(s.t * (11 + hx * 7) + hy * 30) * 0.5 + 0.5, hgt = Math.round((7 + 9 * hy + 5 * fl) * hot);
          if (hgt < 2) continue;
          for (let n = 0; n < BANDS.length; n++) {
            const [u0, wdt, col] = BANDS[n], r0 = Math.round(u0 * hgt), r1 = n + 1 < BANDS.length ? Math.round(BANDS[n + 1][0] * hgt) : hgt;
            if (r1 <= r0) continue;
            const sway = Math.round(Math.sin(s.t * 9 + hx * 12 + n * 1.3) * u0 * 2.4);
            l.fillStyle = col; l.fillRect(bx - (wdt >> 1) + sway, by - r1 + 1, wdt, r1 - r0);
          }
          if (hgt > 6) { l.fillStyle = '#ffe48a'; l.fillRect(bx - 1, by - 3, 2, 2); }   // the white-hot heart at its root
        }
        const hs = hash(c.i * 13 + c.j * 59);
        if (hs < 0.35) {   // smoke curling up off some of the cells, sparks off others
          const ph = (s.t * 0.6 + hs * 9) % 1;
          l.fillStyle = `rgba(70,62,58,${(0.45 * (1 - ph) * hot).toFixed(3)})`;
          l.fillRect(Math.round(cx0 + cs * 0.5 + Math.sin(ph * 5 + hs * 20) * 3), Math.round(cy0 + cs * 0.2 - ph * 34), 3, 2);
        } else if (hs > 0.7) {
          const ph = (s.t * 1.3 + hs * 7) % 1;
          l.fillStyle = `rgba(255,${Math.round(150 + 80 * (1 - ph))},60,${(hot * (1 - ph)).toFixed(3)})`;
          l.fillRect(Math.round(cx0 + cs * hs + Math.sin(ph * 8) * 2), Math.round(cy0 + cs * 0.3 - ph * 28), 1, 1);
        }
      }
    }
    for (const B of st.bolts) {   // the spot a bolt is about to strike: a cloud's shadow, static crackling in it
      if (B.hit) continue;
      const k = Math.max(0, 1 - (B.at - st.t) / C.warn), x = X(B.x), y = Y(B.y), R = C.boltR * PPU;
      pxEllipse(l, x, y, R * (0.6 + 0.4 * k), R * (0.45 + 0.3 * k), `rgba(14,16,30,${(0.15 + 0.35 * k).toFixed(3)})`);
      pxEllipse(l, x, y, R * 0.45 * (0.6 + 0.4 * k), R * 0.32 * (0.6 + 0.4 * k), `rgba(14,16,30,${(0.1 + 0.3 * k).toFixed(3)})`);
      const blink = 0.55 + 0.45 * Math.sin(s.t * (8 + 16 * k));   // a pale ring round where it will strike, blinking faster as it nears
      l.strokeStyle = `rgba(215,228,255,${((0.3 + 0.5 * k) * blink).toFixed(3)})`; l.lineWidth = 1; l.setLineDash([3, 3]); l.lineDashOffset = -s.t * 12;
      l.beginPath(); l.ellipse(Math.round(x) + 0.5, Math.round(y) + 0.5, R, R * 0.62, 0, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]); l.lineDashOffset = 0;
      const fr = Math.floor(s.t * 20);
      if (k > 0.4 && hash(fr * 7 + B.x) < 0.25 + 0.5 * k) {   // a crackle of static
        l.strokeStyle = `rgba(210,225,255,${(0.4 + 0.5 * k).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath();
        let px = x + (hash(fr * 3) - 0.5) * R, py = y + (hash(fr * 5) - 0.5) * R * 0.6;
        l.moveTo(Math.round(px), Math.round(py));
        for (let q = 0; q < 3; q++) { px += (hash(fr * 11 + q) - 0.5) * 8; py -= 2 + hash(fr * 13 + q) * 3; l.lineTo(Math.round(px), Math.round(py)); }
        l.stroke();
      }
    }
  }

  // Маятник: where the blade is now on its swing (ground point), how high it hangs over the ground (px) and how fast it
  // goes (0–1, signed along the line). Coming down it hangs at the far end; rising away it keeps swinging as it goes up
  function pendPose(s, p) {
    const C = CONFIG.pendulum, sw = Math.max(0, p.t - C.warn), th = 2 * Math.PI * sw / C.period, c = Math.cos(th);
    const down = p.t < C.warn ? 1 - p.t / C.warn : 0, up = p.t > C.warn + C.life ? (p.t - C.warn - C.life) / C.rise : 0;
    return { x: p.x + p.ux * C.amp * c, y: p.y + p.uy * C.amp * c, lift: 5 + 12 * c * c + 150 * (down * down + up * up), v: -Math.sin(th), down, up };
  }
  // the swing line: a dotted rust-red line from end to end, two notches at its ends; the blade's shadow on it, darker as it comes down
  function pendGround(s, X, Y) {
    const C = CONFIG.pendulum, p = s.pend, q = pendPose(s, p), fade = Math.min(1, p.t / 0.5, (C.warn + C.life + C.rise - p.t) / C.rise);
    const ax = X(p.x - p.ux * C.amp), ay = Y(p.y - p.uy * C.amp), bx = X(p.x + p.ux * C.amp), by = Y(p.y + p.uy * C.amp), n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 5));
    const warm = p.t < C.warn ? 0.35 + 0.35 * Math.abs(Math.sin(p.t * 9)) : 0.35;
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = Math.round(ax + (bx - ax) * k), y = Math.round(ay + (by - ay) * k);
      l.fillStyle = `rgba(30,12,10,${(0.4 * fade).toFixed(3)})`; l.fillRect(x - 1, y, 3, 2);
      l.fillStyle = `rgba(196,74,52,${(warm * fade).toFixed(3)})`; l.fillRect(x, y, 2, 1);
    }
    for (const [ex, ey] of [[ax, ay], [bx, by]]) {
      l.fillStyle = `rgba(196,74,52,${(0.6 * fade).toFixed(3)})`;
      l.fillRect(Math.round(ex - p.uy * 4) - 1, Math.round(ey + p.ux * 4) - 1, 2, 2); l.fillRect(Math.round(ex + p.uy * 4) - 1, Math.round(ey - p.ux * 4) - 1, 2, 2);
    }
    const sh = Math.max(0, 1 - q.lift / 160);   // the blade's shadow under it
    l.fillStyle = `rgba(12,8,30,${(0.38 * sh * fade).toFixed(3)})`;
    l.beginPath(); l.ellipse(X(q.x), Y(q.y), 14 - 6 * (1 - sh), 3, 0, 0, Math.PI * 2); l.fill();
  }
  // the chain from high above the middle of the swing down to the blade, and the blade with a blur behind it while fast
  function drawPend(s, p, X, Y) {
    const C = CONFIG.pendulum, q = pendPose(s, p), cx = X(q.x), cy = Y(q.y) - q.lift, px = X(p.x), py = Y(p.y) - 230;
    const n = Math.max(4, Math.round(Math.hypot(cx - px, cy - 20 - py) / 4));
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {   // links, dark and lit in turn, over a dark outline
      const k = i / n, x = Math.round(px + (cx - px) * k), y = Math.round(py + (cy - 20 - py) * k);
      if (pass) { l.fillStyle = i % 2 ? '#5a4c52' : '#a8989a'; l.fillRect(x - 1, y - 1, 2, 3); } else { l.fillStyle = '#1a1216'; l.fillRect(x - 2, y - 2, 4, 5); }
    }
    const fast = Math.abs(q.v) >= C.fast && !q.down && !q.up;
    if (fast) for (let k = 3; k >= 1; k--) {   // a blur of the blade behind it
      const bx = X(q.x - p.ux * Math.sign(q.v) * k * 5), by = Y(q.y - p.uy * Math.sign(q.v) * k * 5) - q.lift;
      spr('pendBlade', 0, bx, by - 9, false, false, 0.16 * (4 - k) * Math.abs(q.v));
    }
    spr('pendBlade', fast ? 1 : 0, cx, cy - 9);
  }
  function watchGround(s, X, Y) {
    const f = s.watch, C = CONFIG.watch, cx = X(f.x), cy = Y(f.y);
    if (cx < -80 || cy < -60 || cx > W + 80 || cy > H + 60) return;
    const fade = f.end ? 1 - Math.min(1, f.endT / C.fade) : Math.min(1, f.t / 0.5), R = C.warm * PPU, ry = R * 0.8;
    const h = s.hero, warm = !f.end && Math.hypot(h.x - f.x, (h.y + CONFIG.bog.foot - f.y) / 0.8) < C.warm;
    l.globalCompositeOperation = 'lighter'; glow(cx, cy, R * 0.9, 'rgba(255,150,60,A)', (f.end === 'out' ? 0.05 : 0.16) * fade * (0.6 + 0.4 * f.hp / C.hp)); l.globalCompositeOperation = 'source-over';
    if (f.end) return;
    for (let i = 0; i < 40; i++) {   // the warm circle: short amber dashes creeping round
      const a = i / 40 * Math.PI * 2 + s.t * 0.25;
      l.fillStyle = `rgba(255,${warm ? 206 : 170},96,${((warm ? 0.9 : 0.6) * fade).toFixed(2)})`;
      l.fillRect(Math.round(cx + Math.cos(a) * R) - 1, Math.round(cy + Math.sin(a) * ry), 2, 1);
    }
    const q = Math.min(1, f.t / C.hold);   // how long it has held, round the hearth from the top
    l.strokeStyle = 'rgba(30,14,8,0.6)'; l.lineWidth = 3; l.beginPath(); l.ellipse(cx, cy + 1, 17, 7, 0, 0, Math.PI * 2); l.stroke();
    l.strokeStyle = '#ffd36a'; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy + 1, 17, 7, 0, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); l.stroke();
    l.lineWidth = 1;
  }
  // Песчаная ладья, beached: a gold dashed ring round where to step aboard, breathing, and the last seconds it waits
  // drawn as an arc that runs out
  // Гейзеры: each vent is a low cone of pale crust round a dark throat on a patch of wet ground as wide as its reach. A
  // dashed ring marks the reach: faint at rest, brighter and quicker as it bubbles, solid white while it blows
  function geyserGround(s, X, Y) {
    const C = CONFIG.geyser, R = C.r * PPU, ry = R * C.squash;
    for (const v of s.geysers) {
      const cx = X(v.x), cy = Y(v.y);
      if (cx < -R - 10 || cy < -60 || cx > W + R + 10 || cy > H + ry + 10) continue;
      const P = geyserPhase(v), inA = Math.min(1, v.t / C.open), out = Math.max(0, Math.min(1, (C.life - v.t) / 1.2)), a = inA * out;
      const tell = P && P.tell ? P.q / C.tell : 0, blow = P && P.blow;
      const jit = tell > 0.5 && Math.floor(s.t * 30) % 2 ? 1 : 0;
      l.globalAlpha = 0.42 * a; pxEllipse(l, cx, cy, R, ry, '#6a625a', v.seed);   // pale sinter crust over its reach, in rough terraces
      l.globalAlpha = 0.3 * a; pxEllipse(l, cx, cy - 1, R * 0.72, ry * 0.7, '#8c8276', v.seed + 0.3);
      l.globalAlpha = 0.5 * a; pxEllipse(l, cx + 2, cy + 1, R * 0.45, ry * 0.4, '#2a2c2e', v.seed + 0.6);   // wet where it falls back
      l.globalAlpha = a;
      pxEllipse(l, cx + jit, cy + 1, 8, 3.2, '#3e3530');   // the cone, built up in rings: dark foot to pale top, then the throat
      pxEllipse(l, cx + jit, cy - 1, 6.5, 2.7, '#6e6252');
      pxEllipse(l, cx + jit, cy - 2.5, 5, 2.2, '#a49678');
      pxEllipse(l, cx + jit, cy - 3.5, 4, 1.7, '#d4c8a4');
      pxEllipse(l, cx + jit, cy - 3.5, 2.4, 1, '#0c0a0c');
      l.fillStyle = '#d8c040'; l.fillRect(Math.round(cx - 6 + jit), Math.round(cy), 1, 1); l.fillRect(Math.round(cx + 5 + jit), Math.round(cy - 1), 1, 1); l.fillRect(Math.round(cx - 1 + jit), Math.round(cy + 3), 2, 1);   // sulfur
      if (tell > 0) {   // bubbling: the throat glows pale, droplets hop out of it, wisps rise
        glow(cx, cy - 4, 6 + tell * 6, 'rgba(220,240,250,A)', 0.25 + 0.45 * tell);
        l.fillStyle = '#e8f6fc';
        for (let i = 0; i < 5; i++) {
          const q = (s.t * (2.4 + tell * 3) + i / 5 + v.seed) % 1, ox = Math.sin(i * 2.3 + v.seed * 9) * 3;
          l.globalAlpha = a * (1 - q); l.fillRect(Math.round(cx + ox), Math.round(cy - 4 - Math.sin(q * Math.PI) * (3 + tell * 5)), 1, 1);
        }
        for (let i = 0; i < 3; i++) {
          const q = (s.t * 0.9 + i / 3) % 1;
          l.globalAlpha = a * 0.35 * tell * (1 - q); pxEllipse(l, cx + Math.sin(s.t * 2 + i) * 2, cy - 4 - q * 18, 2 + q * 3, 1.5 + q * 2, '#e4eef2');
        }
      } else if (!blow) {   // at rest a thin wisp
        const q = (s.t * 0.5 + v.seed) % 1;
        l.globalAlpha = a * 0.25 * (1 - q); pxEllipse(l, cx + Math.sin(s.t + v.seed * 5) * 2, cy - 3 - q * 12, 1.5 + q * 2, 1 + q * 1.5, '#d8e4e8');
      }
      l.globalAlpha = 1;
      const ring = blow ? 0.9 : 0.4 + 0.5 * tell;
      l.strokeStyle = `rgba(${blow ? '255,255,255' : '200,226,236'},${(ring * a).toFixed(3)})`; l.lineWidth = blow ? 2 : 1;
      if (!blow) { l.setLineDash([3, 3]); l.lineDashOffset = -s.t * (6 + tell * 30); }
      l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]);
    }
  }
  // Самоцветная жила: cracks run out from where it broke the floor, a violet seam glowing in them; crystal grit lies about.
  // The cracks close up as it sinks
  // Старая штольня: the two mouths (rising out of the floor, then fallen in to rubble), a dotted glimmer under the floor
  // running from one to the other, a lamp-pip over each for every run left; underground, a furrow of thrown-up earth runs
  // behind the hero and a mound heaves where he is
  function shaftGround(s, X, Y) {
    const C = CONFIG.shaft, m = s.shaft, up = Math.min(1, m.t / C.rise), ax = X(m.ax), ay = Y(m.ay), bx = X(m.bx), by = Y(m.by);
    if (!m.end && m.t >= C.rise && !m.ride) {   // the way between them: pale dots, a brighter pulse running along it
      const L = Math.hypot(bx - ax, by - ay), n = Math.floor(L / 8);
      for (let i = 1; i < n; i++) {
        const q = i / n, d = q * L;
        if (d < 16 || L - d < 16) continue;
        const x = Math.round(ax + (bx - ax) * q), y = Math.round(ay + (by - ay) * q);
        if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
        const ph = ((q - s.t * 0.7) % 1 + 1) % 1, wave = Math.max(0, Math.cos(ph * Math.PI * 2));
        l.globalAlpha = 0.55 + 0.45 * wave * wave; l.fillStyle = '#120a1c'; l.fillRect(x - 1, y - 1, 5, 4);
        l.fillStyle = wave > 0.75 ? '#ffffff' : '#c9a6ff'; l.fillRect(x, y, 3, 2);
      }
      l.globalAlpha = 1;
    }
    const R = m.ride;
    if (R) {   // underground: the furrow behind him and the heaving mound
      const hx = X(s.hero.x), hy = Y(s.hero.y + CONFIG.bog.foot), x0 = X(R.x0), y0 = Y(R.y0), L = Math.hypot(hx - x0, hy - y0);
      for (let d = 0; d < L; d += 3) {
        const q = d / (L || 1), x = Math.round(x0 + (hx - x0) * q), y = Math.round(y0 + (hy - y0) * q), j = Math.floor(d / 3);
        l.globalAlpha = 0.4 + 0.6 * q; l.fillStyle = '#14121c'; l.fillRect(x - 2, y - 1, 5, 3);
        l.fillStyle = j % 3 ? '#6a6480' : '#a8a0b8'; l.fillRect(x - 1 + (j % 2), y - (j % 3 === 1 ? 1 : 0), 2, 1);
        if (j % 2 === 0) { l.fillStyle = '#b89cff'; l.fillRect(x + (j % 4 ? 2 : -2), y + 1, 1, 1); }   // a crystal seam glints where he broke through
      }
      l.globalAlpha = 1;
      l.globalCompositeOperation = 'lighter'; glow(hx, hy - 2, 16, 'rgba(180,150,255,A)', 0.55); l.globalCompositeOperation = 'source-over';
      l.fillStyle = '#14121c'; l.beginPath(); l.ellipse(hx, hy, 9, 4.5, 0, 0, Math.PI * 2); l.fill();
      l.fillStyle = '#6a6480'; l.beginPath(); l.ellipse(hx, hy - 1, 7, 3.5, 0, 0, Math.PI * 2); l.fill();
      l.fillStyle = '#a8a0b8'; l.fillRect(hx - 3, hy - 4, 5, 1); l.fillStyle = '#d4c0ff'; l.fillRect(hx + 2, hy - 3, 1, 1);
      for (let i = 0; i < 5; i++) {   // pebbles thrown up off the mound
        const q = (s.t * 4 + i / 5) % 1, an = i * 1.3 + Math.floor(s.t * 4 + i / 5) * 0.7;
        l.fillStyle = i % 2 ? '#6a6480' : '#9a72e8';
        l.fillRect(Math.round(hx + Math.cos(an) * (3 + q * 7)), Math.round(hy - 2 - Math.sin(q * Math.PI) * 7 + Math.sin(an) * 2), 1, 1);
      }
    }
    const left = C.trips - m.trips;
    for (const [cx, cy] of [[ax, ay], [bx, by]]) {
      if (cx < -30 || cy < -40 || cx > W + 30 || cy > H + 30) continue;
      if (m.end) { spr('shaft', 2, cx, cy - 3, false, false, Math.max(0, 1 - m.endT / C.fall)); continue; }
      spr('shaft', Math.floor(s.t * 6 + cx * 0.1) % 2, cx, Math.round(cy - 4 + (1 - up) * 6), false, false, up);
      if (m.t < C.rise) continue;
      for (let i = 0; i < left; i++) {   // a lamp-pip for every run left
        const x = Math.round(cx - (left - 1) * 2.5 + i * 5) - 1, y = cy - 22;
        l.fillStyle = '#120a1c'; l.fillRect(x - 1, y - 1, 4, 4); l.fillStyle = m.cd > 0 ? '#a8691a' : '#ffd27a'; l.fillRect(x, y, 2, 2);
      }
    }
  }
  function veinGround(s, X, Y) {
    const C = CONFIG.vein, v = s.vein, cx = X(v.x), cy = Y(v.y);
    if (cx < -60 || cy < -40 || cx > W + 60 || cy > H + 40) return;
    const up = v.end ? Math.max(0, 1 - v.endT / C.sink) : Math.min(1, v.t / C.rise), full = v.left / C.n;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7 + v.seed) * Math.PI * 2, L = (14 + ((i * 37 + Math.floor(v.seed * 100)) % 9)) * up, wob = ((i * 13) % 5) - 2;
      const x0 = cx + Math.cos(a) * 11, y0 = cy + Math.sin(a) * 11 * C.squash, x1 = cx + Math.cos(a) * (11 + L), y1 = cy + Math.sin(a) * (11 + L) * C.squash;
      const mx = (x0 + x1) / 2 + wob, my = (y0 + y1) / 2 - wob * 0.5;
      l.strokeStyle = '#0a0812'; l.lineWidth = 2; l.beginPath(); l.moveTo(x0, y0); l.lineTo(mx, my); l.lineTo(x1, y1); l.stroke();
      l.strokeStyle = `rgba(170,140,255,${(0.25 + 0.45 * full * up).toFixed(2)})`; l.lineWidth = 1; l.beginPath(); l.moveTo(x0, y0); l.lineTo(mx, my); l.stroke();
    }
    l.fillStyle = '#9a72e8';
    for (let i = 0; i < 9; i++) { const a = i * 2.39 + v.seed * 6, d = 13 + (i * 7) % 12; if (up > 0.3) l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * C.squash), 1, 1); }
  }
  // Горячий источник: the snow melts back round a pool of steaming turquoise water, dark wet stones at its lip, bubbles
  // coming up and steam drifting off; the hero wading in sends rings out from his feet. Icing over, the water pales, a
  // white crust creeps in from the rim and the steam thins away
  function springGround(s, X, Y) {
    const C = CONFIG.hotspring, v = s.spring, R = C.r * PPU, ry = R * C.squash, cx = X(v.x), cy = Y(v.y);
    if (cx < -R - 12 || cy < -60 || cx > W + R + 12 || cy > H + ry + 12) return;
    const open = Math.min(1, v.t / C.open), ice = v.t > C.life - C.fade ? Math.min(1, (v.t - (C.life - C.fade)) / C.fade) : 0;
    const out = Math.max(0, Math.min(1, (C.life - v.t) / 0.5)), sd = v.seed;
    l.globalAlpha = 0.5 * open * out; pxEllipse(l, cx, cy + 1, R * 1.3, ry * 1.3, '#5c6378', sd);   // thawed ground through the snow
    l.globalAlpha = 0.7 * open * out; pxEllipse(l, cx, cy, R * 1.1, ry * 1.1, '#343a4c', sd + 0.4);   // wet dark earth at the lip
    const wr = R * (0.25 + 0.75 * open), wy = wr * C.squash;
    l.globalAlpha = out;   // the water: deep teal at the rim, bright and shallow in the middle
    pxEllipse(l, cx, cy, wr, wy, '#1f6f86', sd + 0.7);
    pxEllipse(l, cx - 1, cy - 0.5, wr * 0.78, wy * 0.78, '#2f9eac', sd + 0.9);
    pxEllipse(l, cx - 2, cy - 1, wr * 0.45, wy * 0.45, '#5fd0cc');
    l.fillStyle = '#c8f6f0';   // glints on the water, slowly moving
    for (let i = 0; i < 4; i++) {
      const a = s.t * 0.4 + i * 1.7 + sd * 5, q = 0.35 + 0.4 * hash(i, Math.floor(sd * 97));
      l.fillRect(Math.round(cx + Math.cos(a) * wr * q), Math.round(cy + Math.sin(a) * wy * q), i % 2 ? 2 : 1, 1);
    }
    if (ice > 0) {   // icing over: a pale skin, then a white crust from the rim with cracks
      l.globalAlpha = out * Math.min(1, ice * 1.3) * 0.75; pxEllipse(l, cx, cy, wr, wy, '#b9d6ea', sd + 0.7);
      l.globalAlpha = out * ice; pxEllipse(l, cx, cy, wr, wy, '#e8f2fa', sd + 0.7);
      l.globalAlpha = out * (1 - ice * 0.6); pxEllipse(l, cx, cy, wr * (1 - ice), wy * (1 - ice), '#7fb4cc', sd);
      l.fillStyle = '#9ab8d0';
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + sd * 4; for (let d = 0; d < Math.round(ice * wr * 0.8); d++) l.fillRect(Math.round(cx + Math.cos(a + Math.sin(d * 0.9) * 0.2) * (wr - d)), Math.round(cy + Math.sin(a + Math.sin(d * 0.9) * 0.2) * (wy - d * C.squash)), 1, 1); }
    }
    l.globalAlpha = out * open;
    for (let i = 0; i < 9; i++) {   // stones round the lip, each with a cap of snow
      const a = i / 9 * Math.PI * 2 + sd * 6 + hash(i, 31) * 0.4, px = Math.round(cx + Math.cos(a) * R * 1.04), py = Math.round(cy + Math.sin(a) * ry * 1.06);
      const w = 2 + Math.round(hash(i, 37) * 2);
      l.fillStyle = '#262a36'; l.fillRect(px - 1, py - 1, w + 1, 3);
      l.fillStyle = '#4c5266'; l.fillRect(px - 1, py - 1, w, 2);
      l.fillStyle = '#e6eefa'; l.fillRect(px - 1, py - 2, w - 1, 1);
    }
    const warm = (1 - ice) * open * (0.35 + 0.65 * Math.min(1, (v.left ?? C.pool) / C.pool));   // the steam thins as it gives its warmth
    if (warm > 0) {
      l.fillStyle = '#e8fffc';   // bubbles coming up and popping
      for (let i = 0; i < 6; i++) {
        const q = (s.t * (0.8 + hash(i, 41) * 0.8) + hash(i, 43)) % 1, a = hash(i, 47) * Math.PI * 2, d = hash(i, 53) * 0.7;
        l.globalAlpha = out * warm * (q < 0.85 ? 0.8 : (1 - q) * 5);
        l.fillRect(Math.round(cx + Math.cos(a) * wr * d), Math.round(cy + Math.sin(a) * wy * d), q > 0.8 ? 2 : 1, 1);
      }
      for (let i = 0; i < 5; i++) {   // steam rising off the water and drifting
        const q = (s.t * 0.35 + i / 5 + sd) % 1, ox = Math.sin(i * 2.1 + sd * 9) * wr * 0.6 + Math.sin(s.t * 0.8 + i) * 3 * q;
        l.globalAlpha = out * warm * 0.5 * Math.sin(Math.PI * q);
        pxEllipse(l, cx + ox, cy - 2 - q * 28, 3 + q * 6, 2 + q * 3.5, '#f4f8fc');
      }
      if (v.in) {   // the hero wading: rings go out from his feet
        const h = s.hero, hx = X(h.x), hy = Y(h.y + CONFIG.bog.foot);
        for (let i = 0; i < 2; i++) {
          const q = (s.t * 1.2 + i / 2) % 1;
          l.globalAlpha = out * 0.7 * (1 - q); l.strokeStyle = '#bff2ee'; l.lineWidth = 1;
          l.beginPath(); l.ellipse(hx, hy, 3 + q * 9, (3 + q * 9) * C.squash, 0, 0, Math.PI * 2); l.stroke();
        }
      }
    }
    l.globalAlpha = 1;
  }
  // Свет фонарей: a lantern (or a false one asleep: it must look the same) burns brighter, a gold ring runs out over the
  // ground from its foot again and again, and sparks rise off its flame
  function lampMark(s, sx, sy, seed) {
    const q = (s.t * 0.8 + seed) % 1;
    l.globalCompositeOperation = 'lighter';
    glow(sx, sy - 13, 22, 'rgba(255,196,90,A)', 0.2 + Math.sin(s.t * 3 + seed * 5) * 0.06);
    l.globalCompositeOperation = 'source-over';
    l.lineWidth = 1;
    for (let k = 0; k < 2; k++) {   // two rings running out from the foot, half a beat apart, each with a dark under-line
      const qq = (q + k * 0.5) % 1, rx = 6 + qq * 14, a = 1 - qq;
      l.globalAlpha = 0.45 * a; l.strokeStyle = '#2a1808';
      l.beginPath(); l.ellipse(sx, sy + 4, rx, rx * 0.45, 0, 0, Math.PI * 2); l.stroke();
      l.globalAlpha = 0.95 * a; l.strokeStyle = '#ffd27a';
      l.beginPath(); l.ellipse(sx, sy + 3, rx, rx * 0.45, 0, 0, Math.PI * 2); l.stroke();
    }
    l.fillStyle = '#fff2b0';
    for (let i = 0; i < 3; i++) { const k = (s.t * 0.9 + i / 3 + seed) % 1; l.globalAlpha = 1 - k; l.fillRect(Math.round(sx + Math.sin(k * 6 + i * 2 + seed * 9) * 3), Math.round(sy - 18 - k * 14), 1, 1); }
    l.globalAlpha = 1;
  }
  // Обережный мел: the circle on the ground. A dark under-line so it reads on snow too, the chalk line over it, drawn round
  // in its first moments; an inner thin ring with six signs between the two, four short candles on the line, a faint warm
  // light inside. Its last seconds it flickers and the line wears away in gaps
  function chalkGround(s, X, Y) {
    const C = CONFIG.props.chalk, c = s.chalk, R = C.r * PPU, ry = R * C.squash, cx = X(c.x), cy = Y(c.y);
    if (cx < -R - 8 || cy < -ry - 30 || cx > W + R + 8 || cy > H + ry + 8) return;
    const drawn = Math.min(1, c.age / 0.35), late = c.t < C.warn ? 1 - c.t / C.warn : 0;
    const blink = late ? 0.6 + 0.4 * Math.cos(c.t * (8 + late * 16)) : 1, out = Math.min(1, c.t / 0.3);
    const a0 = -Math.PI / 2, n = Math.max(24, Math.round(Math.PI * 2 * R / 1.6));
    l.globalAlpha = 0.11 * blink * out * drawn; pxEllipse(l, cx, cy, R, ry, '#fff4d8');   // the warm hush inside
    for (let pass = 0; pass < 2; pass++) {   // the dark under-line, then the chalk itself
      l.fillStyle = pass ? '#f6f2e4' : 'rgba(30,24,40,0.5)';
      for (let j = 0; j < n * drawn; j++) {
        if (late && hash(j, c.n * 7 + 3) < late * 0.7) continue;   // worn away
        const a = a0 + j / n * Math.PI * 2, px = Math.round(cx + Math.cos(a) * R), py = Math.round(cy + Math.sin(a) * ry);
        const grain = hash(j, c.n + 11);
        l.globalAlpha = (pass ? 0.65 + 0.35 * grain : 0.8) * blink * out;
        if (pass) l.fillRect(px, py, 2, grain > 0.3 ? 2 : 1); else l.fillRect(px - 1, py - 1, 4, 4);
      }
    }
    if (drawn >= 1) {
      l.fillStyle = '#efe9d6';   // the thin inner ring, dotted
      for (let j = 0; j < n; j += 2) {
        if (late && hash(j, c.n * 5 + 1) < late) continue;
        const a = a0 + j / n * Math.PI * 2;
        l.globalAlpha = 0.6 * blink * out; l.fillRect(Math.round(cx + Math.cos(a) * R * 0.72), Math.round(cy + Math.sin(a) * ry * 0.72), 1, 1);
      }
      const SIGNS = [[0, 1, 2, 4, 7], [1, 3, 4, 5, 7], [0, 2, 4, 6, 8], [1, 4, 6, 7, 8], [0, 3, 4, 5, 8], [2, 4, 5, 6, 7]];   // 3×3 marks
      for (let i = 0; i < 6; i++) {   // six signs between the rings
        const a = a0 + (i + 0.5) / 6 * Math.PI * 2, gx = Math.round(cx + Math.cos(a) * R * 0.86) - 1, gy = Math.round(cy + Math.sin(a) * ry * 0.86) - 1;
        l.globalAlpha = 0.85 * blink * out;
        for (const b of SIGNS[(i + c.n) % 6]) { l.fillStyle = 'rgba(30,24,40,0.45)'; l.fillRect(gx + b % 3, gy + Math.floor(b / 3) + 1, 1, 1); }
        l.fillStyle = '#fbf8ee';
        for (const b of SIGNS[(i + c.n) % 6]) l.fillRect(gx + b % 3, gy + Math.floor(b / 3), 1, 1);
      }
      for (let i = 0; i < 4; i++) {   // four short candles on the line, their flames trembling
        const a = Math.PI / 4 + i * Math.PI / 2, px = Math.round(cx + Math.cos(a) * R), py = Math.round(cy + Math.sin(a) * ry);
        l.globalAlpha = out;
        l.fillStyle = 'rgba(20,16,28,0.45)'; l.fillRect(px - 2, py, 5, 1);
        l.fillStyle = '#e9dfc4'; l.fillRect(px - 1, py - 4, 3, 4);
        l.fillStyle = '#c4b594'; l.fillRect(px + 1, py - 4, 1, 4);
        const fl = Math.sin(s.t * 13 + i * 2.1) > 0 ? 1 : 0;
        l.globalAlpha = out * blink;
        l.fillStyle = '#ffb347'; l.fillRect(px, py - 6 - fl, 1, 2 + fl);
        l.fillStyle = '#fff3c2'; l.fillRect(px, py - 5, 1, 1);
      }
    }
    l.globalAlpha = 1;
  }
  // over the actors: a faint ward light along the line and motes rising off it, so the circle still reads through a crowd
  // standing on it (a thin lighter stroke, not a fill: a fill would wash out the hero and the foes)
  function chalkVeil(s, X, Y) {
    const C = CONFIG.props.chalk, c = s.chalk, R = C.r * PPU, ry = R * C.squash, cx = X(c.x), cy = Y(c.y);
    if (cx < -R - 8 || cy < -ry - 30 || cx > W + R + 8 || cy > H + ry + 8) return;
    const late = c.t < C.warn ? 1 - c.t / C.warn : 0, blink = late ? 0.6 + 0.4 * Math.cos(c.t * (8 + late * 16)) : 1;
    const k = blink * Math.min(1, c.t / 0.3) * Math.min(1, c.age / 0.35);
    l.globalCompositeOperation = 'lighter';
    l.globalAlpha = 0.2 * k; l.strokeStyle = '#fff2c8'; l.lineWidth = 1;
    l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.stroke();
    l.fillStyle = '#fff6d8';
    for (let i = 0; i < 16; i++) {   // motes rising off the line
      const q = (s.t * 0.6 + hash(i, c.n + 5)) % 1, a = i / 16 * Math.PI * 2 + c.n;
      l.globalAlpha = k * 0.75 * Math.sin(Math.PI * q);
      l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * ry - q * 16), 1, q < 0.5 ? 2 : 1);
    }
    l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1;
  }
  // Снежные ловчие: the rope hangs between the pair's hands, sagging the more the closer they are; taut it glints, a glint
  // running along it; past the most it holds it hangs slack and dim (it catches no one); the moment it catches, it flashes
  function trapperRopes(s, X, Y) {
    const K = ENEMIES.trapper.rope;
    for (const e of s.enemies) {
      if (e.dead || e.side !== 1 || e.mate == null || !ENEMIES[e.type].rope) continue;
      const m = trapperMate(s, e);
      if (!m) continue;
      const md = Math.hypot(m.x - e.x, m.y - e.y), slack = md > K.max;
      const ax = X(e.x) + (m.x > e.x ? 5 : -5), ay = Y(e.y) + 1, bx = X(m.x) + (e.x > m.x ? 5 : -5), by = Y(m.y) + 1;
      if (Math.max(ax, bx) < -10 || Math.min(ax, bx) > W + 10 || Math.max(ay, by) < -10 || Math.min(ay, by) > H + 30) continue;
      const sag = slack ? 10 : 2 + Math.max(0, K.span - md) * PPU * 0.18, cx = (ax + bx) / 2, cy = (ay + by) / 2 + sag * 2;
      const hit = s.t - (e.ropeAt ?? -1e9) < 0.25;
      l.globalAlpha = slack ? 0.45 : 1;
      l.strokeStyle = 'rgba(16,30,52,0.75)'; l.lineWidth = hit ? 4 : 3;
      l.beginPath(); l.moveTo(ax, ay + 1); l.quadraticCurveTo(cx, cy + 1, bx, by + 1); l.stroke();
      l.strokeStyle = hit ? '#ffffff' : '#bfe6ff'; l.lineWidth = hit ? 2 : 1;
      l.beginPath(); l.moveTo(ax, ay); l.quadraticCurveTo(cx, cy, bx, by); l.stroke();
      if (!slack) {   // frost glints running along it
        l.fillStyle = '#ffffff';
        for (let i = 0; i < 2; i++) {
          const q = (s.t * 0.7 + i * 0.5 + e.phase) % 1, x = (1 - q) * (1 - q) * ax + 2 * q * (1 - q) * cx + q * q * bx, y = (1 - q) * (1 - q) * ay + 2 * q * (1 - q) * cy + q * q * by;
          l.fillRect(Math.round(x), Math.round(y) - 1, 1, 1); l.fillRect(Math.round(x) - 1, Math.round(y), 3, 1);
        }
      }
      l.globalAlpha = 1;
    }
  }
  function damGround(s, X, Y) {
    const by = {};
    for (const m of s.mounds) if (m.dam) (by[m.dam] = by[m.dam] || []).push(m);
    for (const id in by) {
      const L = by[id].sort((a, b) => a.i - b.i), m0 = L[0], up = Math.min(1, m0.t / 0.2);
      const sink = Math.max(0, Math.min(1, (m0.life - m0.t) / ENEMIES.beaver.dam.sink));
      l.globalAlpha = up * sink;
      for (let i = 1; i < L.length; i++) {
        const a = L[i - 1], b = L[i], ax = X(a.x), ay = Y(a.y), bx = X(b.x), bly = Y(b.y);
        if (Math.max(ax, bx) < -20 || Math.min(ax, bx) > W + 20 || Math.max(ay, bly) < -20 || Math.min(ay, bly) > H + 20) continue;
        l.strokeStyle = '#2a1c10'; l.lineWidth = 9; l.lineCap = 'round'; l.beginPath(); l.moveTo(ax, ay); l.lineTo(bx, bly); l.stroke();
        l.strokeStyle = '#4a3420'; l.lineWidth = 5; l.beginPath(); l.moveTo(ax, ay - 1); l.lineTo(bx, bly - 1); l.stroke(); l.lineCap = 'butt';
        const mx = (ax + bx) / 2, my = (ay + bly) / 2, nx = (bly - ay), ny = -(bx - ax), nl = Math.hypot(nx, ny) || 1;
        l.strokeStyle = '#7a5a34'; l.lineWidth = 1;   // a stick laid across the gap
        l.beginPath(); l.moveTo(mx - (bx - ax) * 0.35 + nx / nl * 2, my - (bly - ay) * 0.35 + ny / nl * 2); l.lineTo(mx + (bx - ax) * 0.3 - nx / nl, my + (bly - ay) * 0.3 - ny / nl); l.stroke();
      }
      l.globalAlpha = 1;
    }
  }
  function damShadow(s, e, X, Y) {
    const D = e.dam, K = ENEMIES[e.type].dam, k = 1 - Math.max(0, e.stateT) / K.windup, R = K.log * PPU;
    const blink = k > 0.7 ? (Math.floor(s.t * 14) % 2 ? 1 : 0.6) : 1, a = (0.55 + 0.45 * k) * blink;
    const p0 = D.logs[0], p1 = D.logs[D.logs.length - 1];
    l.strokeStyle = `rgba(20,12,6,${(a * 0.8).toFixed(3)})`; l.lineWidth = 4;   // a dark under-stroke, or it is lost on the green mire
    l.beginPath(); l.moveTo(X(p0.x), Y(p0.y)); l.lineTo(X(p1.x), Y(p1.y)); l.stroke();
    l.strokeStyle = `rgba(240,214,160,${a.toFixed(3)})`; l.lineWidth = 1; l.setLineDash([3, 3]); l.lineDashOffset = -s.t * 20;
    l.beginPath(); l.moveTo(X(p0.x), Y(p0.y)); l.lineTo(X(p1.x), Y(p1.y)); l.stroke(); l.setLineDash([]);
    for (const g of D.logs) {
      const cx = X(g.x), cy = Y(g.y), r = R * (0.55 + 0.45 * k);
      pxEllipse(l, cx, cy, r, r * CONFIG.cavein.squash, `rgba(30,20,10,${(0.35 + 0.3 * k).toFixed(3)})`);
      l.strokeStyle = `rgba(20,12,6,${(a * 0.7).toFixed(3)})`; l.lineWidth = 3;
      l.beginPath(); l.ellipse(cx, cy, r, r * CONFIG.cavein.squash, 0, 0, Math.PI * 2); l.stroke();
      l.strokeStyle = `rgba(250,224,168,${a.toFixed(3)})`; l.lineWidth = 1;
      l.beginPath(); l.ellipse(cx, cy, r, r * CONFIG.cavein.squash, 0, 0, Math.PI * 2); l.stroke();
      const sh = Math.round(3 + 9 * k);   // the stake's ghost growing up out of its ring
      l.fillStyle = `rgba(250,224,168,${(a * 0.45).toFixed(3)})`; l.fillRect(Math.round(cx) - 1, Math.round(cy) - sh, 3, sh);
      const q = (s.t * 1.6 + g.x * 0.01) % 1;   // a ripple going out from each spot
      l.strokeStyle = `rgba(200,220,200,${(0.35 * (1 - q) * k).toFixed(3)})`;
      l.beginPath(); l.ellipse(cx, cy, r + q * 8, (r + q * 8) * CONFIG.cavein.squash, 0, 0, Math.PI * 2); l.stroke();
    }
  }
  function sailGround(s, X, Y) {
    const b = s.sail, C = CONFIG.sail;
    if (b.ride || b.end) return;
    const cx = X(b.x), cy = Y(b.y), R = (C.board + 3) * PPU * (1 + 0.06 * Math.sin(s.t * 5)), ry = R * 0.8;
    if (cx < -80 || cy < -60 || cx > W + 80 || cy > H + 60) return;
    const fade = Math.min(1, b.t / 0.4);
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2 - s.t * 0.6;
      l.fillStyle = `rgba(255,226,140,${(0.85 * fade).toFixed(2)})`;
      l.fillRect(Math.round(cx + Math.cos(a) * R) - 1, Math.round(cy + Math.sin(a) * ry), 2, 1);
    }
    const q = Math.max(0, 1 - b.t / C.wait);
    l.strokeStyle = 'rgba(40,24,10,0.55)'; l.lineWidth = 3; l.beginPath(); l.ellipse(cx, cy + 2, R + 4, ry + 3, 0, 0, Math.PI * 2); l.stroke();
    l.strokeStyle = q < 0.25 ? '#ff9a5a' : '#ffd36a'; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy + 2, R + 4, ry + 3, 0, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); l.stroke();
    l.lineWidth = 1;
  }
  // Обережная борозда: the furrow the plough has cut, dark turned earth with a gold glow breathing down it (it fades once
  // the plough falls to dust); while the plough waits, a ring of pale dots round it and the time it has left
  function ploughGround(s, X, Y) {
    const p = s.plough, C = CONFIG.plough;
    if (p.pts.length) {
      const a = p.end ? Math.max(0, 1 - p.endT / C.fade) : 1;
      if (a > 0) {
        l.lineCap = 'round'; l.lineJoin = 'round';
        l.beginPath(); l.moveTo(X(p.pts[0].x), Y(p.pts[0].y));
        for (let i = 1; i < p.pts.length; i++) l.lineTo(X(p.pts[i].x), Y(p.pts[i].y));
        if (!p.end) l.lineTo(X(p.x), Y(p.y));
        l.strokeStyle = `rgba(24,14,6,${(0.8 * a).toFixed(3)})`; l.lineWidth = 7; l.stroke();
        l.strokeStyle = `rgba(96,60,28,${(0.95 * a).toFixed(3)})`; l.lineWidth = 4; l.stroke();
        l.globalCompositeOperation = 'lighter';   // the charm in it: a gold glow breathing down the furrow
        l.strokeStyle = `rgba(255,196,90,${((0.6 + 0.25 * Math.sin(s.t * 6)) * a).toFixed(3)})`; l.lineWidth = 2; l.stroke();
        l.globalCompositeOperation = 'source-over';
        l.lineCap = 'butt'; l.lineJoin = 'miter'; l.lineWidth = 1;
      }
    }
    if (p.held || p.end) return;
    const cx = X(p.x), cy = Y(p.y), R = (C.take + 3) * PPU * (1 + 0.06 * Math.sin(s.t * 5)), ry = R * 0.8;
    if (cx < -80 || cy < -60 || cx > W + 80 || cy > H + 60) return;
    const fade = Math.min(1, p.t / 0.4);
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2 + s.t * 0.6;
      l.fillStyle = `rgba(206,222,255,${(0.8 * fade).toFixed(2)})`;
      l.fillRect(Math.round(cx + Math.cos(a) * R) - 1, Math.round(cy + Math.sin(a) * ry), 2, 1);
    }
    const q = Math.max(0, 1 - p.t / C.wait);
    l.strokeStyle = 'rgba(20,14,30,0.55)'; l.lineWidth = 3; l.beginPath(); l.ellipse(cx, cy + 2, R + 4, ry + 3, 0, 0, Math.PI * 2); l.stroke();
    l.strokeStyle = q < 0.25 ? '#ff9a5a' : '#ffd36a'; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy + 2, R + 4, ry + 3, 0, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); l.stroke();
    l.lineWidth = 1;
  }
  // the ghost plough among the actors: waiting, it stands in a pale glow with a gold chevron bobbing over it; dragged, it
  // leans after the hero with a clod curling off its shares; left alone, it fades into the rye
  function drawPlough(s, p, X, Y) {
    const C = CONFIG.plough, cx = X(p.x), cy = Y(p.y), flip = Math.cos(p.a) < 0;
    if (p.end === 'gone') { spr('plough', 0, cx, cy - 10, flip, false, 0.85 * (1 - Math.min(1, p.endT / C.fade))); return; }
    if (p.end) return;
    shadow(cx, cy + 1, 22);
    l.globalCompositeOperation = 'lighter';
    glow(cx, cy - 10, 18, 'rgba(150,180,255,A)', 0.16 + 0.06 * Math.sin(s.t * 4));
    l.globalCompositeOperation = 'source-over';
    spr('plough', p.held ? 1 : 0, cx, cy - 10, flip, false, 0.88);
    if (p.held) return;
    const bob = Math.round(Math.sin(s.t * 6) * 2), ay = cy - 34 + bob;   // take its handles here
    l.fillStyle = '#2a1608'; for (let i = 0; i < 4; i++) l.fillRect(cx - 4 + i, ay + i - 1, 9 - 2 * i, 3);
    l.fillStyle = '#ffd36a'; for (let i = 0; i < 4; i++) l.fillRect(cx - 3 + i, ay + i, 7 - 2 * i, 1);
  }
  // В гуще: the circle round the hero where foes count, as a gauge of `cap` arcs lit from the top clockwise, one for each foe
  // inside it now; all lit, the gauge turns gold and breathes, with a faint warm glow inside. Unlit arcs are only a dim trace
  function thickGround(s, X, Y) {
    const T = CONFIG.omen.thick, h = s.hero, cx = X(h.x), cy = Y(h.y), R = T.r * PPU, n = s.thick || 0, full = n >= T.cap;
    const seg = Math.PI * 2 / T.cap, span = seg * 0.72, b = 0.5 + 0.5 * Math.sin(s.t * 5);
    if (full) { l.globalCompositeOperation = 'lighter'; glow(cx, cy, R * 0.95, 'rgba(255,150,60,A)', 0.07 + 0.04 * b); l.globalCompositeOperation = 'source-over'; }
    for (let i = 0; i < T.cap; i++) {
      const a0 = -Math.PI / 2 + i * seg + (seg - span) / 2, a1 = a0 + span, lit = i < n;
      if (lit) {
        l.strokeStyle = 'rgba(40,10,4,0.5)'; l.lineWidth = 4; l.beginPath(); l.arc(cx, cy, R, a0, a1); l.stroke();   // a dark bed, so it shows on snow and sand
        l.strokeStyle = full ? `rgba(255,${210 + Math.round(30 * b)},110,${(0.75 + 0.2 * b).toFixed(3)})` : 'rgba(255,128,56,0.8)'; l.lineWidth = 2;
      } else { l.strokeStyle = 'rgba(255,170,120,0.22)'; l.lineWidth = 1; }
      l.beginPath(); l.arc(cx, cy, R, a0, a1); l.stroke();
    }
    l.lineWidth = 1;
  }
  // the yacht itself, beached among the actors: the sail up and flapping, a gold chevron bobbing over it; left to the wind,
  // it sinks into the sand, the sail furled; under the hero (drawn with him, see the hero) under full sail
  // Жернов: the stone on its edge, turning as it rolls; at rest with the hero near, pale chevrons on the ground show which
  // way a push sends it; cracks run over its face in its last seconds
  // Шлем латника: the plates of a felled knight in a heap, his helmet rolled aside with the ember in its slit. Twelve sparks
  // round the helmet light one by one: when the ring is full he stands. In the last second and a half the plates rattle and
  // creep to it
  const PLATE_AT = [[-7, 0], [5, 2], [-1, -3], [10, -1]], PLATE_TO = [[-2, 1], [-7, 1], [6, 2], [8, -2]];
  function helmTurned(m, x, y, dark, a) {   // the helmet turned by its roll, in eighths; stopped, it lies on a side
    const sp = SP.helmet[dark ? 1 : 0], st = m.vx || m.vy ? Math.PI / 4 : Math.PI / 2;
    l.globalAlpha = a; l.save(); l.translate(Math.round(x), Math.round(y)); l.rotate(Math.round(m.rot / st) * st); l.drawImage(sp.n, -Math.floor(sp.w / 2), -Math.floor(sp.h / 2)); l.restore(); l.globalAlpha = 1;
  }
  function helmLie(s, m, X, Y) {
    const C = CONFIG.helm, cx = Math.round(X(m.x)), cy = Math.round(Y(m.y)), ax = X(m.px), ay = Y(m.py);
    if (cx < -60 || cy < -60 || cx > W + 60 || cy > H + 60) return;
    const q = Math.max(0, m.t - C.gather + 1.5) / 1.5, g = q * q, drop = m.t < 0.22 ? (1 - m.t / 0.22) * 12 : 0;
    for (let i = 0; i < 4; i++) {
      const r = q > 0 ? Math.round(Math.sin(s.t * 46 + i * 2 + m.seed) * 0.8) : 0;
      const x = ax + PLATE_AT[i][0] + (cx + PLATE_TO[i][0] - ax - PLATE_AT[i][0]) * g + r, y = ay + PLATE_AT[i][1] + (cy + PLATE_TO[i][1] - ay - PLATE_AT[i][1]) * g - drop * (1 + i * 0.3);
      l.globalAlpha = 0.35; l.fillStyle = '#0c0808'; l.fillRect(Math.round(x) - 4, Math.round(y) + 3, 8, 2); l.globalAlpha = 1;
      spr('plates', i, x, y, i === 1);
    }
    const lit = m.t / C.gather * 12;
    for (let i = 0; i < 12; i++) {
      const b = -Math.PI / 2 + i * Math.PI / 6, on = i < lit;
      l.fillStyle = on ? (q > 0 && Math.floor(s.t * 10) % 2 ? '#fff0b0' : '#ffb04a') : 'rgba(255,190,110,0.28)';
      l.fillRect(Math.round(cx + Math.cos(b) * 12), Math.round(cy + Math.sin(b) * 6) + 1, on ? 2 : 1, 1);
    }
    pxEllipse(l, cx, cy + 3, 6, 2, 'rgba(8,4,4,0.45)');
    const beat = 0.7 + 0.3 * Math.sin(s.t * (4 + 10 * q) + m.seed);
    l.globalCompositeOperation = 'lighter'; glow(cx, cy - 2, 11 + 5 * q, 'rgba(255,140,50,A)', (0.3 + 0.3 * q) * beat); l.globalCompositeOperation = 'source-over';
    helmTurned(m, cx, cy - 2 - drop - (q > 0 ? Math.floor(s.t * 14) % 2 : 0), false, 1);
  }
  function helmFly(s, m, cx, cy) {   // kicked, it goes in low hops, spinning, embers streaming off it; at rest it lies dark and fades
    if (cx < -40 || cy < -40 || cx > W + 40 || cy > H + 40) return;
    const fly = m.st === 'fly', v = Math.hypot(m.vx, m.vy), z = fly ? Math.abs(Math.sin(m.run / 17)) * Math.min(7, v / 24) : 0, a = fly ? 1 : Math.max(0, 1 - m.t / CONFIG.helm.fade);
    l.globalAlpha = a; pxEllipse(l, Math.round(cx), Math.round(cy) + 3, 6 - z * 0.3, 2, 'rgba(8,4,4,0.45)'); l.globalAlpha = 1;
    if (fly && v > 0) {
      const ux = m.vx / v, uy = m.vy / v;
      for (let k = 3; k >= 1; k--) helmTurned(m, cx - ux * k * 7, cy - 3 - z - uy * k * 7, false, 0.3 - k * 0.07);   // its ghosts behind it
      for (let i = 0; i < 5; i++) { const q = (s.t * 5 + i / 5) % 1; l.fillStyle = i % 2 ? '#ffb04a' : '#ff7a24'; l.fillRect(Math.round(cx - ux * (8 + q * 20) + Math.sin(i * 2.4) * 3), Math.round(cy - 4 - z - uy * (8 + q * 20) + Math.cos(i * 3.1) * 3 - q * 4), 1, 1); }
    }
    helmTurned(m, cx, cy - 3 - z, !fly, a);
  }
  function drawMill(s, m, X, Y) {
    const C = CONFIG.mill, h = s.hero, cx = X(m.x), gy = Y(m.y), v = Math.hypot(m.vx, m.vy);
    const drop = m.t < 0.22 ? Math.round((1 - m.t / 0.22) ** 2 * 34) : 0;
    shadow(cx, gy, 30 - Math.min(14, drop * 0.4));
    const hx = h.x, hy = h.y + CONFIG.bog.foot, dx = m.x - hx, dy = m.y - hy, d = Math.hypot(dx, dy);
    if (v < C.crush && d < 80 && d > 0.1 && !drop) {   // which way it would go
      const ux = dx / d, uy = dy / d * 0.8, a0 = 0.5 + 0.45 * Math.max(0, 1 - (d - 20) / 60);
      for (let i = 0; i < 3; i++) {   // three chevrons drifting outward
        const q = (s.t * 1.4 + i / 3) % 1, o = 24 + (i + q) * 11, px = cx + ux * o, py = gy + uy * o, sx = -uy, sy = ux, al = a0 * Math.sin(Math.PI * (i + q) / 3);
        const pts = [[0, 0], [-2, -2.5], [-4, -5], [-2, 2.5], [-4, 5]];
        for (const [col, dy, aa] of [['20,14,10', 1, 0.6], ['236,226,200', 0, 1]]) {
          l.fillStyle = `rgba(${col},${(al * aa).toFixed(2)})`;
          for (const [a, b] of pts) l.fillRect(Math.round(px + ux * a + sx * b), Math.round(py + uy * a + sy * b) + dy, 2, 2);
        }
      }
    }
    const turn = ((Math.floor(m.rot / (Math.PI / 16)) % 4) + 4) % 4, top = gy - 16 - drop;
    spr('millstone', turn, cx, top);
    const left = C.life - m.t;
    if (left < C.crack) {   // cracks run out from the eye, turning with it
      const k = 1 - left / C.crack;
      for (let i = 0; i < 4; i++) {
        if (k < i * 0.2) continue;
        const a = m.rot + i * 1.7 + m.seed * 6, len = Math.min(13, 3 + (k - i * 0.2) * 22);
        for (const [col, o] of [['#e8dcc0', 1], ['#120c08', 0]]) {   // a dark split with a pale lip
          l.strokeStyle = col; l.lineWidth = o ? 1 : 2;
          l.beginPath(); l.moveTo(Math.round(cx + Math.cos(a) * 3) + o, Math.round(top + Math.sin(a) * 3) + o);
          for (let j = 1; j <= 3; j++) { const r = 3 + len * j / 3, b = a + (j % 2 ? 0.2 : -0.14); l.lineTo(Math.round(cx + Math.cos(b) * r) + o, Math.round(top + Math.sin(b) * r) + o); }
          l.stroke();
        }
      }
    }
    if (v >= C.crush) {   // fast enough to crush: grit flies off its tread
      l.fillStyle = '#b9ab92';
      for (let i = 0; i < 3; i++) { const q = (s.t * 9 + i / 3) % 1; l.fillRect(Math.round(cx - m.vx / v * (14 + q * 10) + (i - 1) * 4), Math.round(gy - 3 - q * 8), 1, 1); }
    }
  }
  function drawSailBoat(s, b, X, Y) {
    const C = CONFIG.sail, cx = X(b.x), cy = Y(b.y), flip = Math.cos(b.a) < 0;
    if (b.end === 'gone') {
      const k = Math.min(1, b.endT / C.fade);
      shadow(cx, cy + 5, 30 * (1 - k));
      l.save(); l.beginPath(); l.rect(cx - 30, cy - 60, 60, 60 + 6); l.clip();   // sinks below the sand line
      spr('sailBoat', 0, cx, cy - 12 + Math.round(k * 26), flip, false, 1 - k * 0.6); l.restore();
      return;
    }
    if (b.end || b.ride) return;
    shadow(cx, cy + 5, 34);
    spr('sailBoat', 1 + Math.floor(s.t * 2.5) % 2, cx, cy - 12, flip);   // the sail up, flapping slowly in the wind
    const bob = Math.round(Math.sin(s.t * 6) * 2), ay = cy - 42 + bob;   // step aboard here
    l.fillStyle = '#2a1608'; for (let i = 0; i < 4; i++) l.fillRect(cx - 4 + i, ay + i - 1, 9 - 2 * i, 3);
    l.fillStyle = '#ffd36a'; for (let i = 0; i < 4; i++) l.fillRect(cx - 3 + i, ay + i, 7 - 2 * i, 1);
  }
  // the fire itself, among the actors: the hearth, the flame as big as it is strong (it gutters and smokes when low and
  // throws sparks while the dead stamp on it), a strength bar over it; trampled out, a heap of smoke; held, a tall flame
  function drawWatch(s, f, X, Y) {
    const C = CONFIG.watch, cx = Math.round(X(f.x)), cy = Math.round(Y(f.y));
    if (cx < -40 || cy < -60 || cx > W + 40 || cy > H + 30) return;
    const fade = f.end ? 1 - Math.min(1, f.endT / C.fade) : 1, k = f.hp / C.hp, rise = f.end ? 1 : Math.min(1, f.t / 0.4);
    spr('watchHearth', 0, cx, cy - 2, false, false, f.end ? fade : 1);
    if (f.end === 'out') {   // smoke rising off the dead coals
      for (let i = 0; i < 12; i++) {
        const u = (f.endT * 0.8 + i / 12) % 1, r = 1.5 + u * 4;
        l.fillStyle = `rgba(${i % 3 ? '120,118,126' : '170,166,160'},${(0.7 * (1 - u) * fade).toFixed(2)})`;
        l.beginPath(); l.arc(Math.round(cx + Math.sin(i * 2.1 + f.endT * 3) * (2 + u * 6)), Math.round(cy - 6 - u * 30), r, 0, Math.PI * 2); l.fill();
      }
      for (const [x, y] of [[-4, -3], [2, -2], [5, -4], [-1, -5]]) { l.fillStyle = Math.floor(s.t * 3 + x) % 2 ? '#c83c18' : '#6e180c'; l.fillRect(cx + x, cy + y, 1, 1); }   // a last few embers
      return;
    }
    const size = f.end === 'held' ? 0 : k > 0.6 ? 0 : k > 0.3 ? 1 : 2, fr = Math.floor(s.t * 10 + f.seed * 7) % 4;
    const low = !f.end && k <= 0.3 && Math.floor(s.t * 8) % 3 === 0;
    l.globalCompositeOperation = 'lighter'; glow(cx, cy - 10, f.end === 'held' ? 30 : 12 + 10 * k, 'rgba(255,150,50,A)', (f.end ? 0.8 : 0.35 + 0.3 * k) * fade); l.globalCompositeOperation = 'source-over';
    const sp = SP.watchFlame[size * 4 + fr], tall = f.end === 'held' ? 1 + 0.6 * Math.sin(Math.min(1, f.endT / 0.3) * Math.PI / 2) : rise;
    l.globalAlpha = fade * (low ? 0.6 : 1);
    l.drawImage(sp.n, cx - Math.round(sp.w / 2), Math.round(cy - 3 - sp.h * tall), sp.w, Math.round(sp.h * tall));
    l.globalAlpha = 1;
    if (f.n > 0 && !f.end) for (let i = 0; i < 4; i++) {   // sparks kicked up by the stamping feet
      const u = (s.t * 2.6 + i / 4) % 1, a = f.seed * 7 + i * 1.9 + Math.floor(s.t * 2.6 + i / 4) * 2.3;
      l.fillStyle = i % 2 ? '#ffc54a' : '#ff7a24'; l.globalAlpha = 1 - u;
      l.fillRect(Math.round(cx + Math.cos(a) * (4 + u * 12)), Math.round(cy - 4 - u * 14 + u * u * 8), 1, 1);
      l.globalAlpha = 1;
    }
    if (!f.end) {   // its strength, over the flame
      const bw = 22, bx = cx - bw / 2, by = cy - 34;
      l.fillStyle = '#120a1c'; l.fillRect(bx - 1, by - 1, bw + 2, 4);
      l.fillStyle = '#4a1a0a'; l.fillRect(bx, by, bw, 2);
      l.fillStyle = k > 0.3 || Math.floor(s.t * 6) % 2 ? '#ff9a3a' : '#ff4a2a'; l.fillRect(bx, by, Math.round(bw * k), 2);
      l.fillStyle = '#ffd890'; l.fillRect(bx, by, Math.round(bw * k), 1);
    }
  }

  function drawCaptive(s, c, X, Y) {
    const sx = Math.round(X(c.x)), sy = Math.round(Y(c.y)) - 11;
    if (sx < -30 || sy < -40 || sx > W + 30 || sy > H + 30) return;
    shadow(sx, sy + 11, 9);
    if (c.state === 'tied') {
      const shake = c.cut > 0 ? Math.round(Math.sin(s.t * 40)) : 0, tug = Math.floor(s.t * 1.3 + c.n) % 4 === 0 ? Math.floor(s.t * 8) % 2 : 0;
      spr('captiveTied', tug, sx + shake, sy, c.face < 0);
      const bob = Math.round(Math.sin(s.t * 4) * 1.5);
      if (!(c.cut > 0)) { l.fillStyle = '#1a1020'; l.fillRect(sx - 1, sy - 22 + bob, 3, 7); l.fillStyle = '#9fe07a'; l.fillRect(sx, sy - 21 + bob, 1, 4); l.fillRect(sx, sy - 16 + bob, 1, 1); }
      return;
    }
    const fade = c.state === 'leave' ? Math.max(0, 1 - c.t / 1.2) : 1;
    const fr = c.aim > 0 ? 0 : c.moving ? Math.floor(s.t * 9) % 4 : 4 + Math.floor(s.t * 1.6) % 2;
    spr(c.aim > 0 ? 'bowmanShoot' : 'bowman', fr, sx, sy, c.face < 0, false, fade);
  }
  // «Тень по пятам»: the hero's shadow walking his path. It rises out of the ground when it sets out, a dark pool at
  // its feet and dark smoke curling off it; when it is about to reach a hero who stands still it flares cold lilac
  function drawHeel(s, e, X, Y) {
    const sx = Math.round(X(e.x)), sy = Math.round(Y(e.y));
    if (sx < -30 || sy < -40 || sx > W + 30 || sy > H + 40) return;
    const C = CONFIG.heels, up = Math.min(1, e.age / C.rise), lag = heelLag(s), tt = s.t - lag;
    const list = SP[heroSprite(s)], sp = list[(e.moving ? Math.floor(tt * 9) % 4 : 4 + Math.floor(tt * 1.6) % 2) % list.length];
    const img = shady(e.face < 0 ? sp.f : sp.n), gy = sy + Math.round(sp.h / 2), hgt = Math.max(1, Math.round(sp.h * (1 - (1 - up) * (1 - up))));
    const flare = s.heelWarn ? 0.5 + 0.5 * Math.sin(s.t * 14) : 0;
    pxEllipse(l, sx, gy - 1, 7 + 4 * up, 2.2 + up, 'rgba(6,3,14,0.6)');
    glow(sx, sy, 16, 'rgba(140,120,255,A)', up < 1 ? 0.12 + 0.3 * (1 - up) : 0.12 + 0.22 * flare);
    l.globalAlpha = 0.86;
    l.drawImage(img, 0, 0, sp.w, hgt, sx - Math.round(sp.w / 2), gy - hgt, sp.w, hgt);   // the head comes up first
    l.globalAlpha = 1;
    l.fillStyle = '#1c1530';   // dark smoke curling up off it
    for (let i = 0; i < 5; i++) {
      const q = (s.t * 0.9 + i / 5) % 1, x = sx - 6 + ((i * 7) % 13) + Math.round(Math.sin(q * 6 + i) * 2);
      l.globalAlpha = 0.7 * (1 - q) * up; l.fillRect(x, Math.round(gy - 6 - q * (sp.h + 4)), 2, 2);
    }
    l.globalAlpha = 1;
    if (up < 1) {   // rising: the ground gives way round it
      l.fillStyle = '#8f84d8';
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; l.globalAlpha = 1 - up; l.fillRect(Math.round(sx + Math.cos(a) * (6 + up * 8)), Math.round(gy - 1 + Math.sin(a) * (2 + up * 3)), 1, 1); }
      l.globalAlpha = 1;
    }
  }
  // Лавина: the wall of snow rolling down the screen, column by column: haze off its back, a packed body, a rolling
  // white front of lumps with a shadow under it, spray thrown ahead. In a crag's lee it stops at the rock
  function avalWall(s, X, Y) {
    const v = s.aval, A = CONFIG.avalanche, t = s.t;
    const yb = Y(v.wy), yt = Y(v.wy - A.depth), xa = Math.max(0, Math.floor(X(v.x0))), xb = Math.min(W, Math.ceil(X(v.x1)));
    if (yb < -14 || yt > H + 14) return;
    const lees = v.crags.map(c => [X(c.x - A.lee / 2), X(c.x + A.lee / 2), Y(c.y) + 2]);
    for (let x = xa; x < xb; x += 2) {
      const n = Math.sin(x * 0.23 + t * 8) * 2.5 + Math.sin(x * 0.071 - t * 3.1) * 3.5;
      let front = Math.round(yb + n), back = Math.round(yt + n * 0.4);
      const cut = lees.find(([a, b, cy]) => x + 1 >= a && x <= b && cy < front);
      if (cut) { if (cut[2] <= back) continue; front = Math.round(cut[2]); }   // the snow piles against the rock and goes round it
      l.fillStyle = 'rgba(235,243,255,0.5)'; l.fillRect(x, back - 8, 2, 10);   // haze off its back
      l.fillStyle = '#d2ddf2'; l.fillRect(x, back, 2, Math.max(0, front - back - 8));
      l.fillStyle = '#aebfe0';   // lumps rolling in the body
      for (let y = back + ((Math.floor(t * 30) + (x >> 1) * 3) % 7); y < front - 12; y += 7) l.fillRect(x, y, 2, 1);
      l.fillStyle = '#f0f5ff'; l.fillRect(x, front - 11, 2, 8);
      l.fillStyle = (x + Math.floor(t * 20)) % 6 < 2 ? '#ffffff' : '#f8fbff'; l.fillRect(x, front - 11, 2, 2);
      l.fillStyle = '#7d90bb'; l.fillRect(x, front - 3, 2, 3);   // the underside of the rolling front
      l.fillStyle = 'rgba(30,45,95,0.35)'; l.fillRect(x, front, 2, 4);   // its shadow on the snow ahead
    }
    l.fillStyle = '#ffffff';
    for (let i = 0; i < 46; i++) {   // spray thrown ahead and up
      const x = xa + hash(i, 91) * (xb - xa), q = (t * 2.2 + hash(i, 93)) % 1;
      if (lees.some(([a, b, cy]) => x >= a && x <= b && cy < yb)) continue;
      l.globalAlpha = 1 - q; l.fillRect(Math.round(x + Math.sin(i + t * 5) * 3), Math.round(yb - 6 + q * 10 - q * q * 22), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
    }
    l.globalAlpha = 1;
  }

  // Теневая элита (a.blink): going down into a pool of shadow, gone (a dark mark where it will come up, its eyes opening
  // in the mark near the end), coming up out of the mark. Drawn at the elite's size, only what is above the ground
  function shadeBlink(s, a, d, sx, sy) {
    const T = CONFIG.elite.traits.shade, B = a.blink, t = s.t, k = eliteScale(d.sprite), list = SP[d.sprite], im = list[Math.floor(t * 5 + a.phase) % list.length];
    const dw = Math.round(im.w * k), dh = Math.round(im.h * k), gy = Math.round(sy + dh / 2 - (k - 1) * 4) - 2;
    const q = Math.min(1, B.t / (B.phase === 'sink' ? T.sink : B.phase === 'hide' ? T.warn : T.rise));
    const full = Math.round(dw * 0.42) + 4, rx = Math.round(B.phase === 'sink' ? 5 + Math.min(1, q / 0.35) * (full - 5) : B.phase === 'hide' ? 3 + q * (full - 3) : full);
    const ry = Math.max(2, Math.round(rx * 0.36)), hot = B.phase === 'hide' ? q : 1;
    l.globalCompositeOperation = 'lighter';
    glow(sx, gy - 2, rx + 12, 'rgba(165,100,255,A)', 0.12 + hot * 0.25 + (B.phase === 'hide' ? Math.sin(t * 14) * 0.06 * q : 0));
    l.globalCompositeOperation = 'source-over';
    const lip = () => { pxEllipse(l, sx, gy, rx + 2, ry + 1, B.phase === 'hide' && q > 0.5 && Math.sin(t * 16) > 0 ? '#8a5ad0' : '#4a2678'); pxEllipse(l, sx, gy, rx, ry, '#0c0614'); };
    lip();
    if (B.phase === 'hide' && q > 0.5 && (t * 3 + a.phase) % 1 > 0.12) {   // two eyes look up out of the dark (a blink now and then)
      l.fillStyle = '#ff7ad8'; l.fillRect(Math.round(sx - 4), gy - 1, 2, 1); l.fillRect(Math.round(sx + 2), gy - 1, 2, 1);
      l.fillStyle = '#ffe0f6'; l.fillRect(Math.round(sx - 4), gy - 1, 1, 1); l.fillRect(Math.round(sx + 2), gy - 1, 1, 1);
    }
    if (B.phase !== 'hide') {
      const r = B.phase === 'sink' ? 1 - q : q, e = r * r * (3 - 2 * r), flip = s.hero.x < a.x, top = Math.round(gy + 2 - dh + (1 - e) * (dh - 3));
      l.save(); l.beginPath(); l.rect(sx - dw, gy - dh * 2, dw * 2, dh * 2); l.clip();   // only what is above the ground
      l.globalAlpha = 0.35 + 0.65 * e; l.drawImage(flip ? im.f : im.n, Math.round(sx - dw / 2), top, dw, dh); l.globalAlpha = 1;
      l.restore();
      l.save(); l.beginPath(); l.rect(sx - rx - 3, gy, rx * 2 + 6, ry + 3); l.clip(); lip(); l.restore();   // the near half of the pool over it
    }
    l.fillStyle = '#2a1640';   // wisps of the dark rising off the pool
    for (let i = 0; i < 5; i++) { const w = (t * 1.6 + i / 5) % 1; l.globalAlpha = 1 - w; l.fillRect(Math.round(sx - rx + 2 + ((i * 7) % (rx * 2 - 2))), Math.round(gy - 2 - w * 18 * hot), 2, 3); }
    l.globalAlpha = 1;
  }

  // a snowball: an outlined ball shaded from the upper left; flecks of packed snow roll round it as it goes (phase)
  function snowball(cx, cy, r, phase, ux, uy) {
    cx = Math.round(cx); cy = Math.round(cy);
    pxEllipse(l, cx, cy, r + 1, r + 1, '#1c2448');
    pxEllipse(l, cx, cy, r, r, '#6b7fae');
    pxEllipse(l, cx - r * 0.12, cy - r * 0.14, r * 0.86, r * 0.86, '#a6b8da');
    pxEllipse(l, cx - r * 0.28, cy - r * 0.3, r * 0.6, r * 0.6, '#dde7f6');
    if (r >= 4) pxEllipse(l, cx - r * 0.42, cy - r * 0.44, r * 0.24, r * 0.2, '#ffffff');
    if (phase === undefined || r < 4) return;
    for (let i = 0; i < 6; i++) {   // flecks on the rolling surface, only on the near side
      const a = phase + i * 1.047, side = ((i * 5) % 7) / 7 - 0.45;
      if (Math.cos(a) < 0.15) continue;
      const along = Math.sin(a) * r * 0.78, across = side * r * 1.2;
      l.fillStyle = i % 2 ? '#7c90bc' : '#ffffff';
      l.fillRect(Math.round(cx + ux * along - uy * across), Math.round(cy + uy * along + ux * across), i % 3 ? 1 : 2, 1);
    }
  }

  // an angler's lure: a glowing bead that pulses (ph), and blazes up (k 0..1) while he winds up a cast
  function lureBulb(x, y, k, ph) {
    x = Math.round(x); y = Math.round(y);
    l.globalCompositeOperation = 'lighter';
    glow(x, y, 5 + k * 9, 'rgba(210,255,110,A)', 0.35 + Math.sin(ph) * 0.08 + k * 0.5);
    l.globalCompositeOperation = 'source-over';
    l.fillStyle = '#bede40'; l.fillRect(x - 1, y - 1, 3, 3);
    l.fillStyle = '#fbffd8'; l.fillRect(x - 1, y - 1, 2, 2);
  }

  // the snowball a yeti holds over its head while it heaves, swelling to the size it will roll at
  function heldSnowball(a, d, sx, top, k) {
    const Rl = d.roll, q = 1 - a.stateT / Rl.windup, r = Math.max(2, Math.round((2 + (Rl.r[0] * PPU - 2) * Math.min(1, q * 1.4)) * k));
    snowball(sx + Math.round(k), top - r + Math.round(3 * k), r);
  }

  // «Пугливые кристаллы»: a crystal on two thin legs with wide eyes that watch the hero: it stands, runs from him with little
  // hops, or sits out of breath with its eyes shut, a drop of sweat flying off it
  const SHY_LEG = { gemBlue: ['#1b2a5e', '#5aa8ff'], gemGreen: ['#17451f', '#8af06c'], gemRed: ['#5e1420', '#ff8a7a'] };
  function shyGem(s, g, name, gx, gy, x0, y0) {
    const pant = g.pant > 0, run = g.run && !pant, big = name === 'gemRed' ? 1 : 0, grow = Math.min(1, (s.t - g.born - CONFIG.shy.wake) / 0.25);
    const w = s.t * 17 + (g.gait || 0) * 9, st = Math.sin(w), hop = run ? Math.round(Math.abs(Math.cos(w)) * 2) : 0, up = pant ? 0 : Math.round(3 * grow) + hop;
    const [dark, lit] = SHY_LEG[name], hx = x0 >= gx ? 1 : -1, hy = y0 >= gy ? 1 : 0, foot = gy + 6 + big, cy = gy - up + (pant ? 2 + (Math.floor(s.t * 5 + g.gait * 5) % 2) : 0);
    for (const sg of [-1, 1]) {   // the legs: out from under its lower edges to two feet that go back and forth
      const fx = pant ? gx + sg * 4 : Math.round(gx + sg * 2 + (run ? st * sg * 2.4 : 0)), fy = pant ? foot : foot - (run && st * sg > 0.3 ? 2 : 0), ty = cy + 2 + big;
      l.fillStyle = dark; for (let y = ty; y < fy; y++) l.fillRect(Math.round(gx + sg * 2 + (fx - gx - sg * 2) * (y - ty) / Math.max(1, fy - ty)), y, 1, 1);
      l.fillStyle = '#120a1c'; l.fillRect(fx - 1, fy, 3, 2); l.fillStyle = lit; l.fillRect(fx - 1, fy, 2, 1);
    }
    spr(name, 0, gx, cy);
    if (grow < 1) return;
    l.fillStyle = dark; l.fillRect(gx - 3, cy - 3, 6, 1); l.fillRect(gx - 4, cy - 2, 8, pant ? 2 : 3);
    for (const ex of [gx - 3, gx + 1]) {   // the eyes
      if (pant) { l.fillStyle = lit; l.fillRect(ex, cy - 2, 2, 1); continue; }
      l.fillStyle = '#ffffff'; l.fillRect(ex, cy - 2, 2, 2); l.fillStyle = '#120a1c'; l.fillRect(hx > 0 ? ex + 1 : ex, cy - 2 + hy, 1, 1);
    }
    if (pant || run) {   // out of breath, or running flat out: sweat
      const q = (s.t * 1.7 + g.gait) % 1, side = pant ? 1 : hx;
      l.fillStyle = `rgba(214,240,255,${(1 - q).toFixed(3)})`; l.fillRect(Math.round(gx + side * (3 + q * 4)), Math.round(cy - 5 - Math.sin(q * Math.PI) * 3), 1, 2);
    }
    if (run) for (let i = 0; i < 2; i++) {   // dust kicked up behind it
      const q = (s.t * 3 + i / 2 + g.gait) % 1;
      l.fillStyle = `rgba(214,200,170,${(0.7 * (1 - q)).toFixed(3)})`; l.fillRect(Math.round(gx + hx * (3 + q * 5)), Math.round(foot + 1 - q * 3), q < 0.5 ? 2 : 1, 1);
    }
  }
  // Элита с бубном: the tambourine in its raised hand: it shivers, higher and higher, before the beat, and is struck flat on it
  function tabDrum(s, a, sx, top, dw, flip, ice) {
    const T = CONFIG.elite.traits.tabor, q = ice || a.tabCd > T.hush ? 0 : 1 - a.tabCd / T.hush, hit = ice ? 0 : Math.max(0, 1 - (T.every - a.tabCd) / 0.2);
    const x = Math.round(sx + (flip ? -1 : 1) * (dw * 0.5 + 2)) + (q > 0 ? Math.floor(s.t * 24) % 2 : 0), y = Math.round(top + 6 - q * 6 + hit * 2), rx = 7 + Math.round(hit * 2), ry = 7 - Math.round(hit * 3);
    if (q > 0 || hit > 0) { l.globalCompositeOperation = 'lighter'; glow(x, y, 12 + Math.round(hit * 8), 'rgba(255,214,90,A)', 0.2 + q * 0.3 + hit * 0.4); l.globalCompositeOperation = 'source-over'; }
    pxEllipse(l, x, y, rx + 1, ry + 1, '#1c0e06');
    pxEllipse(l, x, y, rx, ry, '#a4501e');
    pxEllipse(l, x, y, rx - 2, ry - 2, '#f6e6c0');
    l.fillStyle = '#c23a28'; l.fillRect(x - 1, y - 1, 2, 2);
    const tw = q > 0 ? s.t * 9 : a.phase;
    for (let i = 0; i < 5; i++) {   // the jingles in its rim
      const an = i / 5 * Math.PI * 2 + 0.5, b = Math.sin(tw * 3 + i * 2) > 0;
      l.fillStyle = b ? '#fff6c8' : '#ffc83c'; l.fillRect(Math.round(x + Math.cos(an) * rx) - 1, Math.round(y + Math.sin(an) * ry) - 1, 2, 2);
    }
  }
  // Заводная элита: the brass key in her back. `p`: how far it has turned (its bow is seen edge-on twice a turn), dir: the side it sticks out on
  const BRASS = ['#3a2208', '#b06c20', '#e0a038', '#ffd36a', '#fff2b8'];
  function toyKey(x, y, dir, p) {
    const hh = Math.round(11 * Math.abs(Math.cos(p))), lit = Math.sin(p) > 0 ? 3 : 2, bx = x + dir * 11, x0 = Math.min(x, bx);
    l.fillStyle = BRASS[0]; l.fillRect(x0 - 1, y - 2, 13, 5);
    l.fillStyle = BRASS[2]; l.fillRect(x0, y - 1, 11, 3); l.fillStyle = BRASS[4]; l.fillRect(x0, y - 1, 11, 1);
    if (hh < 4) {   // edge-on: a bar
      l.fillStyle = BRASS[0]; l.fillRect(bx - 3, y - hh - 2, 7, hh * 2 + 5);
      l.fillStyle = BRASS[lit]; l.fillRect(bx - 2, y - hh - 1, 5, hh * 2 + 3); l.fillStyle = BRASS[4]; l.fillRect(bx - 2, y - hh - 1, 2, hh * 2 + 3);
      return;
    }
    for (const o of [-1, 1]) {   // two rings, one above the shaft and one below
      const cy = y + o * Math.round(hh * 0.7), ry = Math.max(2, Math.round(hh * 0.55));
      pxEllipse(l, bx, cy, 7, ry + 1, BRASS[0]); pxEllipse(l, bx, cy, 6, ry, BRASS[lit]); pxEllipse(l, bx, cy, 2, Math.max(1, ry - 2), BRASS[0]);
      l.fillStyle = BRASS[4]; l.fillRect(bx - 3, cy - ry + 1, 4, 1);
    }
  }
  // her dial on the ground: a ring of notches; the hero's run round her lays a bright arc along it, from where he began to where
  // he is, and when it comes to the red stop the spring breaks. With no arc yet, three sparks run round it: this way
  function toyDial(s, e, X, Y) {
    const T = CONFIG.elite.traits.toy, h = s.hero, d = Math.hypot(h.x - e.x, h.y - e.y), cx = X(e.x), cy = Y(e.y) + 7, R = (e.r + 11) * PPU, F = 0.66;
    if (cx < -R - 4 || cy < -R - 4 || cx > W + R + 4 || cy > H + R + 4) return;
    const at = a => { const c = Math.cos(a), n = Math.sin(a), r = R / Math.hypot(c, n / F); return [Math.round(cx + c * r), Math.round(cy + n * r)]; };   // on the ray from her, so the arc ends towards him
    const A = Math.abs(e.toyA), q = Math.min(1, A / (T.turns * Math.PI * 2)), vis = Math.max(0.25, Math.min(1, 1.6 - d / T.near));
    l.globalAlpha = 0.75 * vis;
    for (let i = 0; i < 24; i++) { const [x, y] = at(i / 24 * Math.PI * 2), big = i % 6 === 0; l.fillStyle = BRASS[0]; l.fillRect(x - 2, y - 1, big ? 5 : 4, big ? 5 : 4); l.fillStyle = big ? BRASS[3] : BRASS[2]; l.fillRect(x - 1, y, big ? 3 : 2, big ? 3 : 2); }
    if (A > 0.02) {
      const n = Math.ceil(A / 0.07), sg = e.toyA > 0 ? 1 : -1, hot = q > 0.75 && Math.floor(s.t * 12) % 2 === 0, c = hot ? '#ffffff' : q > 0.75 ? '#ff8a3c' : q > 0.5 ? '#ffb43c' : '#ffd84a';
      { const [x, y] = at(e.toyB + sg * (T.turns * Math.PI * 2 - A)), z = q > 0.6 ? 1 + Math.floor(s.t * 8) % 2 : 1;   // the stop: how far he has to go yet
        l.globalAlpha = 1; l.fillStyle = '#2a0608'; l.fillRect(x - 4 - z, y - 7 - z, 8 + z * 2, 13 + z * 2); l.fillStyle = '#ff4a3a'; l.fillRect(x - 3 - z, y - 6 - z, 6 + z * 2, 11 + z * 2); l.fillStyle = '#ffd0c0'; l.fillRect(x - 2, y - 5, 2, 9); }
      for (let i = 0; i <= n; i++) { const [x, y] = at(e.toyB - sg * A * i / n); l.fillStyle = BRASS[0]; l.fillRect(x - 3, y - 2, 6, 6); }
      for (let i = 0; i <= n; i++) { const [x, y] = at(e.toyB - sg * A * i / n); l.fillStyle = c; l.fillRect(x - 2, y - 1, 4, 4); if (i % 3 === 0) { l.fillStyle = '#fff6c8'; l.fillRect(x - 1, y - 1, 2, 1); } }
      const [x, y] = at(e.toyB);   // its head, towards the hero
      l.fillStyle = BRASS[0]; l.fillRect(x - 4, y - 3, 9, 9); l.fillStyle = '#ffffff'; l.fillRect(x - 3, y - 2, 7, 7); l.fillStyle = c; l.fillRect(x - 1, y, 3, 3);
    } else if (d < T.near * 1.5) {
      l.globalAlpha = vis;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const [x, y] = at(s.t * 1.9 + j / 3 * Math.PI * 2 - i * 0.13); l.fillStyle = i ? BRASS[4 - i] : '#ffffff'; l.fillRect(x - 1, y, 4 - i, 4 - i); }
    }
    l.globalAlpha = 1;
  }
  // the whirl round her as she spins: three rings of streaks, wide at the top, and dust at her foot
  function toyWhirl(s, x, top, dw, dh, front) {
    for (let j = 0; j < 4; j++) {
      const y = top + dh * (0.25 + j * 0.23), rx = dw * (0.78 - j * 0.12), ph = s.t * 19 + j * 1.7;
      for (let i = 0; i < 14; i++) {
        const an = front ? i / 14 * Math.PI : Math.PI + i / 14 * Math.PI, k = ((an - ph) / (Math.PI * 2) % 1 + 1) % 1;
        if (k > 0.55) continue;
        l.globalAlpha = 0.85 * (1 - k / 0.55); l.fillStyle = j % 2 ? '#ffd36a' : '#fff6d8';
        l.fillRect(Math.round(x + Math.cos(an) * rx) - 2, Math.round(y + Math.sin(an) * rx * 0.26), 4, 2);
      }
    }
    l.globalAlpha = 1;
  }
  // the spring breaks: the key flies up turning, cogs scatter, the spring itself springs out
  function toyCog(x, y, r, a, c) {
    l.fillStyle = BRASS[0]; for (let i = 0; i < 6; i++) { const b = a + i / 6 * Math.PI * 2; l.fillRect(Math.round(x + Math.cos(b) * (r + 1)) - 1, Math.round(y + Math.sin(b) * (r + 1)) - 1, 3, 3); }
    pxEllipse(l, x, y, r, r, c); l.fillStyle = BRASS[0]; l.fillRect(x - 1, y - 1, 2, 2);
  }
  function toyBurstFx(f, X, Y) {
    const x = X(f.x), y = Y(f.y), t = f.t, gone = Math.min(1, (f.life - t) / 0.3), fall = (v, w) => Math.min(8, v * t + 190 * t * t * w);
    if (t < 0.3) { const k = t / 0.3; l.strokeStyle = `rgba(255,232,150,${(0.9 * (1 - k)).toFixed(3)})`; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y + 4, 10 + 40 * k, (10 + 40 * k) * 0.62, 0, 0, Math.PI * 2); l.stroke(); l.lineWidth = 1; }
    l.globalAlpha = gone;
    for (let i = 0; i < 9; i++) {
      const a = hash(i, f.seed) * Math.PI * 2, v = 26 + hash(i + 9, f.seed) * 44, up = -70 - hash(i + 20, f.seed) * 60, dy = fall(up, 1.1);
      toyCog(Math.round(x + Math.cos(a) * v * t), Math.round(y - 6 + Math.sin(a) * v * t * 0.6 + dy), 2 + i % 3, a + t * 9, BRASS[1 + i % 3]);
    }
    const sx = x + f.dir * 34 * t, sy = y - 10 + fall(-150, 1);   // the spring, stretched out and shaking
    for (let i = 0; i < 12; i++) { const w = 3 + Math.sin(t * 30) * 1.5; l.fillStyle = i % 3 === 0 ? '#fff6d8' : '#c8d0e0'; l.fillRect(Math.round(sx + Math.sin(i * 1.6) * 4) - 2, Math.round(sy - 14 + i * w), 4, 2); }
    toyKey(Math.round(x - f.dir * 44 * t), Math.round(y - 14 + fall(-190, 1)), f.dir, t * 22);
    l.globalAlpha = 1;
  }
  // a foe that lost its footing (thrown, knocked off the beat): three little stars wheel over its head
  function dazeStars(x0, y0, t, z = 1) {   // `z`: twice the size over an elite
    for (let i = 0; i < 3; i++) {
      const an = t + i / 3 * Math.PI * 2, x = Math.round(x0 + Math.cos(an) * 6 * z), y = Math.round(y0 + Math.sin(an) * 2 * z);
      l.fillStyle = '#5a4210'; l.fillRect(x - z, y + z, 3 * z, z);
      if (z > 1) { l.fillRect(x - z - 1, y - 1, 3 * z + 2, z + 2); l.fillRect(x - 1, y - z - 1, z + 2, 3 * z + 2); }   // rimmed, or it is lost on a pale skull
      l.fillStyle = Math.sin(an) > 0 ? '#fff0a0' : '#e0b040';
      l.fillRect(x - z, y, 3 * z, z); l.fillRect(x, y - z, z, 3 * z);
    }
  }

  // Элита-матрёшка. A shell is one picture cut at its seam (MATRY_SEAM): the lid above, the bottom below. While she wears it, it
  // leans from side to side as she hops (four bands, each shifted a pixel more), the lid jumps a little as she lands or is struck
  // and her eyes glint in the gap, and it cracks as it wears out
  function matryBody(img, lv, x, top, lean, gap, eye) {
    const [w, h] = MATRY_SIZE[lv], S = MATRY_SEAM[lv], x0 = Math.round(x - w / 2), n = 4;
    if (gap > 0) {   // the dark inside, and who looks out of it
      const m = Math.round(w * 0.27), o = Math.round(lean * 2);
      l.fillStyle = '#160a12'; l.fillRect(Math.round(x) - m + o, top + S - gap - 1, m * 2, gap + 3);
      if (gap > 1) { l.fillStyle = eye || '#ffe04a'; l.fillRect(Math.round(x) - 5 + o, top + S - gap + 1, 3, Math.min(2, gap - 1)); l.fillRect(Math.round(x) + 2 + o, top + S - gap + 1, 3, Math.min(2, gap - 1)); }
    }
    if (!lean) { if (gap > 0) { l.drawImage(img, 0, S, w, h - S, x0, top + S, w, h - S); l.drawImage(img, 0, 0, w, S, x0, top - gap, w, S); } else l.drawImage(img, x0, top); return; }
    for (let i = 0; i < n; i++) {
      const a = i < 2 ? Math.round(S * i / 2) : S + Math.round((h - S) * (i - 2) / 2), b = i < 1 ? Math.round(S / 2) : i < 2 ? S : i < 3 ? S + Math.round((h - S) / 2) : h;
      l.drawImage(img, 0, a, w, b - a, x0 + Math.round(lean * (n - 1 - i)), top + a - (i < 2 ? gap : 0), w, b - a);
    }
  }
  function matryCracks(lv, x, top, f, seed) {   // `f`: how much of the shell is left
    const [w, h] = MATRY_SIZE[lv], S = MATRY_SEAM[lv], n = f > 0.75 ? 0 : f > 0.5 ? 1 : f > 0.25 ? 2 : 4;
    l.fillStyle = '#1c0a10';
    for (let i = 0; i < n; i++) {
      let px = Math.round(x + (hash(seed, i) - 0.5) * w * 0.5), py = top + S + 3 + Math.floor(hash(seed + 5, i) * (h - S) * 0.35);
      const d = hash(seed + 9, i) < 0.5 ? -1 : 1;
      for (let j = 0; j < 4; j++) { const v = j % 2 ? d : -d; l.fillRect(px, py, 1, 3); if (j < 3) l.fillRect(Math.min(px, px + v), py + 2, 2, 1); px += v; py += 2; }
    }
  }
  // the lid lying beside the bottom: in the first third of a second it flies off her and comes down there
  function drawHusk(s, k, X, Y) {
    const T = CONFIG.elite.traits.matry, im = SP.matry[k.lv], [w, h] = MATRY_SIZE[k.lv], S = MATRY_SEAM[k.lv], x = Math.round(X(k.x)), y = Math.round(Y(k.y)) + 8;
    if (x < -40 || y < -40 || x > W + 40 || y > H + 60) return;
    const left = T.lie - k.t, q = Math.min(1, k.t / 0.34), shy = k.who > 0 && !(s.freezeT > 0) ? Math.floor(s.t * 22) % 2 : 0;
    if (left < 2 && Math.floor(s.t * 9) % 2) l.globalAlpha = 0.45;
    const bx = x - Math.round(w * 0.3 * q) + shy, by = y - (h - S), rx = Math.round(w * 0.3), lx = x + Math.round(w * 0.42 * q), ly = Math.round(y + 3 * q - (h - S) * (1 - q) - Math.sin(Math.PI * q) * 26) - S;
    pxEllipse(l, bx, y - 1, Math.round(w * 0.36), 3, 'rgba(10,6,20,0.45)'); if (q >= 1) pxEllipse(l, lx, y + 3, Math.round(w * 0.34), 3, 'rgba(10,6,20,0.45)');
    l.drawImage(im.n, 0, S, w, h - S, Math.round(bx - w / 2), by, w, h - S);
    pxEllipse(l, bx, by + 1, rx, 3, '#d8a468'); pxEllipse(l, bx, by + 1, rx - 1, 2, '#24101a');   // the open rim
    const g = Math.floor(s.t * 5 + k.id) % 4;   // what glitters inside
    for (const [i, ox, c] of [[0, -4, '#8af06c'], [1, 1, '#93d2ff'], [2, 5, '#ffe48a']]) { l.fillStyle = c; l.fillRect(bx + ox - 1, by - 2 - (i === g ? 1 : 0), 2, 3); if (i === g) { l.fillStyle = '#ffffff'; l.fillRect(bx + ox - 1, by - 3, 1, 1); } }
    l.drawImage(im.n, 0, 0, w, S, Math.round(lx - w / 2) + (q >= 1 ? shy : 0), ly, w, S);
    l.globalAlpha = 1;
  }
  function huskGround(s, k, X, Y) {   // a dotted ring round the halves: step in here
    const T = CONFIG.elite.traits.matry;
    if (k.t < T.young || k.t > T.lie) return;
    const x = Math.round(X(k.x)), y = Math.round(Y(k.y)) + 6, r = (s.hero.r + T.tread) * PPU + 3, n = 18, a = 0.45 + 0.25 * Math.sin(s.t * 6 + k.id);
    for (let i = 0; i < n; i++) { const b = i / n * Math.PI * 2 + s.t * 0.8; l.fillStyle = `rgba(40,20,10,${(a * 0.6).toFixed(3)})`; const px = Math.round(x + Math.cos(b) * r), py = Math.round(y + Math.sin(b) * r * 0.62); l.fillRect(px - 1, py + 1, 3, 1); l.fillStyle = `rgba(255,224,140,${a.toFixed(3)})`; l.fillRect(px - 1, py, 3, 1); }
  }
  // a foe sitting in one of her shells: the bottom up to its chest, the lid on its head, its face in between
  function drawHusked(s, a, d, sx, sy, lift, sz, fr, ice, flip) {
    const lv = a.huskL, im = SP.matry[lv], [w, h] = MATRY_SIZE[lv], S = MATRY_SEAM[lv], list = SP[d.sprite], fs = list[((fr % list.length) + list.length) % list.length];
    const wt = a.flash > 0, pick = o => wt ? o.wn : ice ? icy(o.n) : o.n, age = s.t - a.huskAt, hop = ice || a.dazeT > 0 || a.trapT > 0 ? 0 : Math.abs(Math.sin(s.t * 7 + a.phase)), up = Math.round(hop * 4) + lift;
    const foot = Math.round(sy + sz.h / 2 + 2), y = foot - up, rim = y - (h - S), gap = Math.round(Math.max(6, Math.min(9, fs.h * 0.31))) + (hop < 0.25 && !ice ? 2 : 0) + Math.round(Math.max(0, 1 - age / 0.3) * 16), ft = rim - gap - Math.round(fs.h * 0.1), sway = ice ? 0 : Math.round(Math.cos(s.t * 7 + a.phase) * 1.2);
    pxEllipse(l, sx, foot - 1, Math.round(w * 0.34), 3, 'rgba(10,6,20,0.45)');
    const rx = Math.round(w * 0.3);
    pxEllipse(l, sx, rim + 1, rx, 3, '#24101a');
    l.save(); l.beginPath(); l.rect(sx - 40, ft - 20, 80, rim + 3 - ft + 20); l.clip();
    l.drawImage(wt ? (flip ? fs.wf : fs.wn) : ice ? icy(flip ? fs.f : fs.n) : flip ? fs.f : fs.n, Math.round(sx - fs.w / 2) + sway, ft);
    l.restore();
    l.drawImage(pick(im), 0, S, w, h - S, Math.round(sx - w / 2), rim, w, h - S);
    if (!wt && !ice) matryCracks(lv, sx, rim - S, a.huskHp / a.huskMax, a.id % 89);
    l.drawImage(pick(im), 0, 0, w, S, Math.round(sx - w / 2) + sway, rim - gap - S, w, S);
    return rim - gap - S;
  }
  const matryChip = (lv, i) => { const C = MATRY_COL[lv]; return ['#e0b078', C.dress[2], C.shawl[2], '#a8703c', C.dress[3], C.shawl[3]][i % 6]; };
  function matryBurstFx(f, X, Y) {   // splinters fly out as far as they strike
    const t = f.t / f.life, q = 1 - (1 - t) * (1 - t), x = X(f.x), y = Y(f.y), R = f.r * PPU, n = 30 - f.lv * 5;
    if (t < 0.45) { l.strokeStyle = `rgba(255,232,176,${(0.9 * (1 - t / 0.45)).toFixed(3)})`; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, R * Math.min(1, t / 0.3), R * 0.7 * Math.min(1, t / 0.3), 0, 0, Math.PI * 2); l.stroke(); l.lineWidth = 1; }
    for (let i = 0; i < n; i++) {
      const a = (i + hash(f.seed, i) * 0.8) / n * Math.PI * 2, r = R * (0.45 + 0.65 * hash(f.seed + 3, i)) * q, z = Math.sin(Math.PI * Math.min(1, t * 1.25)) * (6 + 12 * hash(f.seed + 7, i)), px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r * 0.75 - 4 * (1 - q) - z), turn = Math.floor(t * 16 + i) % 4, m = i % 3 ? 5 : 8;
      if (t > 0.75 && (i + Math.floor(t * 40)) % 2) continue;
      l.fillStyle = '#1a0a10'; if (turn === 0) l.fillRect(px - m / 2 - 1, py - 1, m + 2, 4); else if (turn === 2) l.fillRect(px - 1, py - m / 2 - 1, 4, m + 2); else l.fillRect(px - 2, py - 2, 5, 5);
      l.fillStyle = matryChip(f.lv, i); if (turn === 0) l.fillRect(px - m / 2, py, m, 2); else if (turn === 2) l.fillRect(px, py - m / 2, 2, m); else { l.fillRect(px - 1, py - 1, 2, 2); l.fillRect(px, py, 2, 2); }
    }
  }
  function matryOpenFx(f, X, Y) {   // the pop of a shell coming apart: rays, and a few painted petals
    const t = f.t / f.life, x = X(f.x), y = Y(f.y) - 6, q = 1 - (1 - t) * (1 - t), C = MATRY_COL[f.lv];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + f.seed, r0 = 14 + 22 * q, r1 = r0 + 8 * (1 - t);
      l.fillStyle = `rgba(255,244,204,${(1 - t).toFixed(3)})`;
      for (let r = r0; r < r1; r += 2) l.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.8), 2, 2);
      const b = a + 0.26, r = 10 + 30 * q, px = Math.round(x + Math.cos(b) * r), py = Math.round(y + Math.sin(b) * r * 0.7 + 14 * t * t);
      l.globalAlpha = Math.min(1, 2 - 2 * t); l.fillStyle = i % 3 ? C.bloom[1] : C.bloom[0]; l.fillRect(px - 1, py, 3, 2); l.fillRect(px, py - 1, 2, 3); l.globalAlpha = 1;
    }
  }
  // elite gifts: aura colour and a tiny 5×5 sign next to the crown
  const eliteScale = name => SP[name][0].w > 24 ? 1.5 : 2;   // an elite is drawn this much bigger than its kind
  const ELITE_GLOW = { matry: '255,120,90', toy: '240,176,70', swift: '120,220,255', ward: '140,180,255', volatile: '255,90,60', leader: '150,235,110', mend: '255,140,200', frost: '215,242,255', shade: '175,120,255', bind: '255,178,64', viscous: '255,226,150', twins: '214,170,255', glutton: '205,235,60', charm: '90,230,190', gyre: '214,190,150', shackle: '170,184,220', hurler: '255,150,90', rewind: '255,110,220', burr: '200,110,215', leech: '235,60,95', tabor: '255,205,60', swap: '110,235,240' };
  const ELITE_SIGN = {
    swift:    ['#8ae0ff', ['1.1..', '.1.1.', '..1.1', '.1.1.', '1.1..']],   // »
    ward:     ['#b0d0ff', ['11111', '1...1', '1...1', '.1.1.', '..1..']],   // a shield
    volatile: ['#ff7a4a', ['..1..', '.11..', '.111.', '11111', '.111.']],   // a flame
    leader:   ['#9af06c', ['1....', '111..', '11111', '111..', '1....']],   // a pennant
    mend:     ['#ff9ad0', ['..1..', '..1..', '11111', '..1..', '..1..']],   // a healer's cross
    frost:    ['#dff6ff', ['1.1.1', '.111.', '11.11', '.111.', '1.1.1']],   // a snowflake
    shade:    ['#c9a6ff', ['.111.', '11...', '11...', '11...', '.111.']],   // a crescent
    bind:     ['#ffc45a', ['111..', '1.1..', '11111', '..1.1', '..111']],   // two links of a chain
    viscous:  ['#ffe29a', ['11111', '.111.', '..1..', '.1.1.', '11111']],   // an hourglass
    twins:    ['#dcb0ff', ['.1.1.', '11111', '.1.1.', '.1.1.', '1.1.1']],   // two of a kind, hand in hand
    glutton:  ['#d6f04a', ['11111', '1.1.1', '.....', '1.1.1', '11111']],   // open jaws, teeth top and bottom
    charm:    ['#7ff0c8', ['.111.', '11.11', '1.1.1', '11.11', '.111.']],   // a rune in a ring, as cut on its stone
    gyre:     ['#d6be96', ['.1.1.', '1...1', '..1..', '1...1', '.1.1.']],   // stones round a heart
    shackle:  ['#b8c4e0', ['.111.', '1...1', '.111.', '..1..', '.111.']],   // a cuff with a link hanging off it
    hurler:   ['#ff9a5a', ['.111.', '1...1', '1...1', '..1.1', '...11']],   // an arc with an arrow's head: a throw
    rewind:   ['#ff8ae6', ['1..11', '1.111', '11111', '1.111', '1..11']],   // back to the start: a bar and a triangle pointing at it
    burr:     ['#d878d8', ['.1.1.', '..1..', '.111.', '11111', '.111.']],   // a burr with its tuft
    leech:    ['#ff5a7e', ['1...1', '.1.1.', '..1..', '.111.', '.111.']],   // a mouth drawing a drop in
    tabor:    ['#ffd23c', ['1.1.1', '.111.', '11.11', '.111.', '1.1.1']],   // a tambourine, jingles round it
    matry:    ['#ff9a7a', ['.111.', '.1.1.', '.111.', '11111', '11111']],   // a nesting doll
    toy:      ['#ffce5a', ['11.11', '1.1.1', '11.11', '..1..', '..1..']],   // a wind-up key
    swap:     ['#8af0f4', ['.1...', '1111.', '.....', '.1111', '...1.']],   // two arrows passing each other
  };
  function eliteSign(tr, x, y) {
    const [c, rows] = ELITE_SIGN[tr];
    l.fillStyle = '#120a1c'; l.fillRect(x - 1, y - 1, 7, 7);
    l.fillStyle = c;
    rows.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') l.fillRect(x + i, y + j, 1, 1); });
  }

  // soft glows are pre-rendered once per (colour, radius) and stamped with globalAlpha
  const glowCache = new Map();
  function glow(x, y, r, color, a) {
    r = Math.max(1, Math.round(r));
    const key = color + r;
    let c = glowCache.get(key);
    if (!c) {
      if (glowCache.size > 256) glowCache.clear();
      c = document.createElement('canvas'); c.width = c.height = r * 2;
      const gc = c.getContext('2d'), g = gc.createRadialGradient(r, r, 0, r, r, r);
      g.addColorStop(0, color.replace('A', 1)); g.addColorStop(1, color.replace('A', 0));
      gc.fillStyle = g; gc.fillRect(0, 0, r * 2, r * 2);
      glowCache.set(key, c);
    }
    const ga = l.globalAlpha;
    l.globalAlpha = ga * Math.max(0, Math.min(1, a));
    l.drawImage(c, Math.round(x) - r, Math.round(y) - r);
    l.globalAlpha = ga;
  }

  // Night lighting. After dusk a darkness layer covers the field and light pools are cut out of
  // it: the hero's torch, fire, magic, gems, chests, glowing foes. Pools are banded with an
  // ordered dither so they read as pixel art, and cached per radius.
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const lightCache = new Map();
  function lightSprite(r) {
    let c = lightCache.get(r);
    if (c) return c;
    if (lightCache.size > 96) lightCache.clear();
    const n = r * 2;
    c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'), img = g.createImageData(n, n), D = img.data;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = Math.hypot(x + 0.5 - r, (y + 0.5 - r) / 0.8) / r;    // a little flattened, lying on the ground
      if (d >= 1) continue;
      const band = Math.min(3, Math.floor(3 * Math.pow(1 - d, 0.75) + BAYER[(y & 3) * 4 + (x & 3)] / 16));
      D[(y * n + x) * 4 + 3] = band * 85;
    }
    g.putImageData(img, 0, 0);
    lightCache.set(r, c);
    return c;
  }
  let dark = null, dctx = null, dawnAt = null;

  // outlined 3x5 digit glyphs, cached per colour and size
  const glyphCache = new Map();
  function glyph(ch, color, k) {
    const key = ch + color + k;
    let c = glyphCache.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = 3 * k + 2; c.height = 5 * k + 2;
      const g = c.getContext('2d'), d = GLYPH_SIGNS[ch] || DIGITS[ch.charCodeAt(0) - 48];
      for (const pass of [0, 1]) for (let i = 0; i < 15; i++) if (d[i] === '1') {
        const dx = 1 + (i % 3) * k, dy = 1 + Math.floor(i / 3) * k;
        if (pass === 0) { g.fillStyle = '#120a1c'; g.fillRect(dx - 1, dy - 1, k + 2, k + 2); }
        else { g.fillStyle = color; g.fillRect(dx, dy, k, k); }
      }
      glyphCache.set(key, c);
    }
    return c;
  }
  const STREAK_TINT = ['#ffd54a', '#ffd54a', '#ffa040', '#ff6a5a', '#ff6a5a', '#d9a0ff', '#d9a0ff'];   // Серия: by the mark, gold to violet
  function digits(x, y, n, color, k = 1) {
    const str = String(n), w = (str.length * 4 - 1) * k;
    let cx = Math.round(x - w / 2); const py = Math.round(y);
    for (const ch of str) { l.drawImage(glyph(ch, color, k), cx - 1, py - 1); cx += 4 * k; }
  }

  function draw(s, joy, focusY = 0.5, dim = 0) {
    s.view.w = W / PPU; s.view.h = H / PPU;
    const h = s.hero;
    const now = performance.now() / 1000, fdt = Math.min(0.05, now - lastNow); lastNow = now;
    windAcc += (s.wind || 0) * 110 * fdt;
    let sx0 = 0, sy0 = 0;
    if (shakeT > 0) {
      shakeT -= fdt;
      const a = shakeAmp * Math.max(0, shakeT / 0.3);
      sx0 = Math.round((Math.random() * 2 - 1) * a); sy0 = Math.round((Math.random() * 2 - 1) * a);
    }
    const camX = Math.round(h.x * PPU - W / 2) + sx0, camY = Math.round(h.y * PPU - H * focusY) + sy0;
    const X = x => Math.round(x * PPU) - camX, Y = y => Math.round(y * PPU) - camY;
    l.imageSmoothingEnabled = false;

    // ground
    const G = ground(s.mapId || 'forest'), DECOR = G.look.decor;
    l.save(); l.translate(-camX, -camY); l.fillStyle = G.pat; l.fillRect(camX, camY, W, H); l.restore();
    const PC = 120, glowSpots = [];
    for (let cx = Math.floor(camX / PC) - 1; cx <= Math.floor((camX + W) / PC) + 1; cx++)
      for (let cy = Math.floor(camY / PC) - 1; cy <= Math.floor((camY + H) / PC) + 1; cy++) {
        const r = hash(cx * 3 + 1, cy * 5 + 2);
        if (r >= 0.55) continue;
        const px = cx * PC + hash(cx, cy + 7) * PC - camX, py = cy * PC + hash(cx + 3, cy) * PC - camY;
        spr(G.look.patch, r < 0.3 ? 0 : 1, px, py);
        if (G.look.patchGlow) glowSpots.push(px, py, r < 0.3 ? 0 : 1);   // magma pools light up the night
      }
    const C = 44;
    for (let cx = Math.floor(camX / C) - 1; cx <= Math.floor((camX + W) / C) + 1; cx++)
      for (let cy = Math.floor(camY / C) - 1; cy <= Math.floor((camY + H) / C) + 1; cy++) {
        const r = hash(cx, cy);
        if (r > 0.5) continue;
        const [name, fr] = DECOR[Math.floor(hash(cy, cx) * DECOR.length)];
        spr(name, fr, cx * C + r * 80 - camX, cy * C + hash(cx + 9, cy) * C - camY);
      }
    if (iceGrip(s)) {   // «Гололёд»: a cold film over the whole field, glassy plates with a bright rim, a crack and a glint
      l.fillStyle = 'rgba(176,218,255,0.12)'; l.fillRect(0, 0, W, H);
      const IC = 90;
      for (let cx = Math.floor(camX / IC) - 1; cx <= Math.floor((camX + W) / IC) + 1; cx++)
        for (let cy = Math.floor(camY / IC) - 1; cy <= Math.floor((camY + H) / IC) + 1; cy++) {
          const r = hash(cx * 7 + 3, cy * 11 + 5);
          if (r > 0.75) continue;
          const px = Math.round(cx * IC + hash(cx + 5, cy + 1) * IC - camX), py = Math.round(cy * IC + hash(cx + 1, cy + 9) * IC - camY);
          const rx = 18 + Math.round(r * 30), ry = Math.round(rx * 0.42);
          if (px < -rx - 4 || px > W + rx + 4 || py < -ry - 4 || py > H + ry + 4) continue;
          pxEllipse(l, px, py + 1, rx, ry, 'rgba(28,70,112,0.18)', r * 9);   // the lower edge, a shade darker
          pxEllipse(l, px, py, rx, ry, 'rgba(196,234,255,0.26)', r * 9);
          pxEllipse(l, px - rx * 0.15, py - ry * 0.2, rx * 0.62, ry * 0.5, 'rgba(240,250,255,0.16)');
          l.fillStyle = 'rgba(255,255,255,0.45)';   // the rim catches the light along the top left
          for (let a = Math.PI * 1.02; a < Math.PI * 1.62; a += 0.07) l.fillRect(Math.round(px + Math.cos(a) * (rx - 1)), Math.round(py + Math.sin(a) * (ry - 1)), 1, 1);
          l.fillStyle = 'rgba(255,255,255,0.5)';   // the shine: two short slanted streaks
          for (let i = 0; i < 6; i++) l.fillRect(px - Math.round(rx * 0.5) + i * 2, py - Math.round(ry * 0.15) - i, 2, 1);
          for (let i = 0; i < 3; i++) l.fillRect(px - Math.round(rx * 0.5) + 5 + i * 2, py - Math.round(ry * 0.15) + 2 - i, 2, 1);
          l.fillStyle = 'rgba(40,92,140,0.38)';   // a crack, a few kinked pixel steps
          let qx = px + Math.round(rx * 0.12), qy = py - Math.round(ry * 0.2);
          for (let i = 0; i < 9; i++) { l.fillRect(qx, qy, 1, 1); qx += hash(cx + i, cy - i) < 0.5 ? 1 : 2; qy += hash(cx - i, cy + i) < 0.35 ? 0 : 1; }
          const tw = (s.t * 0.7 + r * 13) % 1;   // the glint flares now and then
          if (tw < 0.14) {
            const gx = px + Math.round((hash(cx, cy + 3) - 0.5) * rx), gy = py + Math.round((hash(cx + 4, cy) - 0.5) * ry), a = tw < 0.07 ? 1 : 0.6;
            l.fillStyle = `rgba(255,255,255,${a})`; l.fillRect(gx, gy, 1, 1); l.fillRect(gx - 2, gy, 2, 1); l.fillRect(gx + 1, gy, 2, 1); l.fillRect(gx, gy - 2, 1, 2); l.fillRect(gx, gy + 1, 1, 2);
          }
        }
    }
    if (MAPS[s.mapId || 'forest'].bog) {   // pools of mire, laid out per run by bogPool in core.js
      const B = CONFIG.bog, CW = B.cell * PPU;
      for (let cx = Math.floor(camX / CW) - 1; cx <= Math.floor((camX + W) / CW) + 1; cx++)
        for (let cy = Math.floor(camY / CW) - 1; cy <= Math.floor((camY + H) / CW) + 1; cy++) {
          const b = bogPool(s, cx, cy);
          if (!b) continue;
          const rx = Math.round(b.r * PPU), img = bogImage(rx, b.seed), bx = X(b.x), by = Y(b.y);
          if (s.tide > 0) {   // Прилив: the water spills over the banks, rings spreading on it
            const m = 1 + CONFIG.tide.grow * s.tide, fx = rx * m, fy = rx * B.flat * m;
            pxEllipse(l, bx, by + 1, fx + 2, fy + 1.5, '#2a3320', b.seed + 3);
            pxEllipse(l, bx, by, fx, fy, '#173029', b.seed + 4);
            l.strokeStyle = `rgba(140,190,170,${(0.3 * s.tide).toFixed(3)})`; l.lineWidth = 1;
            for (let q = 0; q < 2; q++) {
              const k = (s.t * 0.4 + q * 0.5 + b.seed) % 1;
              l.beginPath(); l.ellipse(bx, by, fx * (0.55 + 0.45 * k), fy * (0.55 + 0.45 * k), 0, 0, Math.PI * 2); l.stroke();
            }
          }
          l.drawImage(img, bx - rx - 5, by - Math.round(rx * B.flat) - 16);
          const k = (s.t * 0.55 + b.seed * 7) % 1;   // a bubble rises and pops now and then
          if (k < 0.3) {
            const a = b.seed * 40 + Math.floor(s.t * 0.55 + b.seed * 7), qx = Math.round(bx + Math.cos(a) * rx * 0.45), qy = Math.round(by + Math.sin(a) * rx * B.flat * 0.4);
            l.fillStyle = k < 0.15 ? '#5e8e7c' : 'rgba(120,170,150,0.6)';
            if (k < 0.15) l.fillRect(qx, qy, 2, 2);
            else { const rr = Math.round(2 + (k - 0.15) * 20); l.fillRect(qx - rr, qy, 1, 1); l.fillRect(qx + rr, qy, 1, 1); l.fillRect(qx, qy - Math.ceil(rr / 2), 1, 1); l.fillRect(qx, qy + Math.ceil(rr / 2), 1, 1); }
          }
        }
    }
    if (MAPS[s.mapId || 'forest'].banks) {   // Сугробы: banks of snow, laid out per run by snowBank in core.js; a glint winks on each now and then
      const B = CONFIG.snowbank, CW = B.cell * PPU;
      for (let cx = Math.floor(camX / CW) - 1; cx <= Math.floor((camX + W) / CW) + 1; cx++)
        for (let cy = Math.floor(camY / CW) - 1; cy <= Math.floor((camY + H) / CW) + 1; cy++) {
          const b = snowBank(s, cx, cy);
          if (!b) continue;
          const rx = Math.round(b.rx * PPU), ry = Math.round(rx * B.flat), bx = X(b.x), by = Y(b.y);
          if (bx < -rx - 10 || bx > W + rx + 10 || by < -ry - 20 || by > H + ry + 20) continue;
          l.drawImage(bankImage(rx, b.seed), Math.round(bx) - rx - 5, Math.round(by) - ry - 9);
          const k = (s.t * 0.4 + b.seed * 9) % 1;
          if (k < 0.12) {
            const a = b.seed * 50 + Math.floor(s.t * 0.4 + b.seed * 9), gx = Math.round(bx - 1 + Math.cos(a) * rx * 0.5), gy = Math.round(by - 4 + Math.sin(a) * ry * 0.4);
            l.fillStyle = `rgba(255,255,255,${k < 0.06 ? 1 : 0.6})`; l.fillRect(gx, gy, 1, 1); l.fillRect(gx - 2, gy, 2, 1); l.fillRect(gx + 1, gy, 2, 1); l.fillRect(gx, gy - 2, 1, 2); l.fillRect(gx, gy + 1, 1, 2);
          }
        }
    }
    if (MAPS[s.mapId || 'forest'].thinice) {   // Тонкий лёд: sheets laid out by iceSheet in core.js; cracks spread under a heavy foot; the holes
      const C = CONFIG.thinice, CW = CONFIG.snowbank.cell * PPU;
      for (let cx = Math.floor(camX / CW) - 1; cx <= Math.floor((camX + W) / CW) + 1; cx++)
        for (let cy = Math.floor(camY / CW) - 1; cy <= Math.floor((camY + H) / CW) + 1; cy++) {
          const b = iceSheet(s, cx, cy);
          if (!b) continue;
          const rx = Math.round(b.rx * PPU), ry = Math.round(rx * C.flat), bx = X(b.x), by = Y(b.y);
          if (bx < -rx - 10 || bx > W + rx + 10 || by < -ry - 10 || by > H + ry + 10) continue;
          const o = s.ice.find(q => q.cx === cx && q.cy === cy), ox = Math.round(bx) - rx - 4, oy = Math.round(by) - ry - 4;
          if (o && o.open) {
            l.drawImage(sheetImage(rx, b.seed, true), ox, oy);
            const q = (o.t - (C.open - C.refreeze)) / C.refreeze;   // freezing over
            if (q > 0) { l.globalAlpha = Math.min(1, q); l.drawImage(sheetImage(rx, b.seed, false), ox, oy); l.globalAlpha = 1; }
            continue;
          }
          l.drawImage(sheetImage(rx, b.seed, false), ox, oy);
          if (o) {   // cracking: dark rays run out from the middle
            const k = Math.min(1, o.t / C.crack);
            l.fillStyle = '#2f4f7d';
            for (let i = 0; i < 6; i++) {
              const a = i / 6 * Math.PI * 2 + b.seed * 3, n = Math.round(rx * 0.9 * k);
              for (let j = 0; j < n; j += 2) l.fillRect(Math.round(bx + Math.cos(a) * j + ((j >> 2) % 2 ? 1 : -1) * (i % 2)), Math.round(by + Math.sin(a) * j * C.flat), 2, 1);
            }
          }
        }
    }
    for (const c of s.carrion || []) {   // Падаль: a carcass on the sand, fading at the end, flies circling over it
      const cx = X(c.x), cy = Y(c.y);
      if (cx < -30 || cy < -30 || cx > W + 30 || cy > H + 30) continue;
      const A = CONFIG.carrion, a = Math.max(0, Math.min(1, (A.life - c.t) / 1.5, c.t / 0.2));
      spr('carrion', c.big ? 1 : 0, cx, cy, c.seed > 0.5, false, a);
      l.fillStyle = `rgba(26,18,8,${a.toFixed(3)})`;
      for (let i = 0; i < 3; i++) { const g = s.t * (4 + i) + c.seed * 9 + i * 2.1; l.fillRect(Math.round(cx + Math.cos(g) * (5 + i * 2)), Math.round(cy - 8 + Math.sin(g * 1.3) * 2.5), 1, 1); }
    }
    for (const r of s.risers || []) {   // a beaten drowned under the surface: rings and bubbles where it will come up
      const cx = X(r.e.x), cy = Y(r.e.y) + 8;
      if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
      pxEllipse(l, cx, cy, 9, 4, 'rgba(20,44,38,0.6)');
      const k = (s.t * 2.2) % 1;
      l.strokeStyle = `rgba(150,200,180,${(0.7 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
      l.beginPath(); l.ellipse(cx, cy, 4 + k * 9, (4 + k * 9) * 0.45, 0, 0, Math.PI * 2); l.stroke();
      l.fillStyle = '#7ab0a0'; l.fillRect(cx - 2 + Math.floor(s.t * 9) % 5, cy - 1 - Math.floor(s.t * 6) % 3, 1, 1);
    }

    // footprints: on snow, ash and sand (look.prints: dent, rim) the hero's steps sink in, left and right in turn,
    // and fade over PRINT_LIFE s of the run; only on screen, never in the sim
    const PR = G.look.prints;
    if (printRun !== s) { printRun = s; prints.length = 0; printLast = null; skids.length = 0; skidLast = null; }
    if (PR) {
      if (!printLast) printLast = { x: h.x, y: h.y };
      const dx = h.x - printLast.x, dy = h.y - printLast.y, d = Math.hypot(dx, dy);
      if (d > 30 || s.t < (prints.length ? prints[prints.length - 1].t : 0)) { printLast = { x: h.x, y: h.y }; prints.length = 0; }   // a jump or a reload: afresh
      else if (d >= PRINT_STEP) {
        printSide = -printSide;
        prints.push({ x: h.x - dy / d * 2.2 * printSide, y: h.y + CONFIG.bog.foot + dx / d * 2.2 * printSide, t: s.t });
        if (prints.length > 80) prints.shift();
        printLast = { x: h.x, y: h.y };
      }
      for (const p of prints) {
        const age = s.t - p.t;
        if (age > PRINT_LIFE) continue;
        const cx = X(p.x), cy = Y(p.y);
        if (cx < -4 || cy < -4 || cx > W + 4 || cy > H + 4) continue;
        l.globalAlpha = 0.9 * Math.min(1, 1.6 * (1 - age / PRINT_LIFE));
        l.fillStyle = PR[0]; l.fillRect(cx - 1, cy - 1, 3, 2); l.fillRect(cx, cy - 2, 1, 4);   // a small rounded dent
        l.fillStyle = PR[1]; l.fillRect(cx - 1, cy + 2, 3, 1);   // the snow (sand, ash) pushed up behind the heel
      }
      l.globalAlpha = 1;
    }
    if (printRun === s && iceGrip(s)) {   // «Гололёд»: two pale scratches from the boots while he skids, fading over SKID_LIFE s
      const sp = Math.hypot(h.vx || 0, h.vy || 0);
      if (!skidLast || s.t < skidLast.t || Math.hypot(h.x - skidLast.x, h.y - skidLast.y) > 30) { skidLast = { x: h.x, y: h.y, t: s.t }; skids.length = 0; }
      else if (Math.hypot(h.x - skidLast.x, h.y - skidLast.y) >= SKID_STEP) {
        if ((h.slip || 0) > 0.3 && sp > 1) skids.push({ x: h.x, y: h.y + CONFIG.bog.foot, ux: h.vx / sp, uy: h.vy / sp, t: s.t, k: Math.min(1, h.slip) });
        if (skids.length > 120) skids.shift();
        skidLast = { x: h.x, y: h.y, t: s.t };
      }
      for (const m of skids) {
        const age = s.t - m.t;
        if (age > SKID_LIFE || age < 0) continue;
        const a = (0.35 + 0.5 * m.k) * Math.min(1, 1.5 * (1 - age / SKID_LIFE));
        for (const side of [-1, 1]) {
          const bx = X(m.x - m.uy * 2.2 * side), by = Y(m.y + m.ux * 1.4 * side);
          if (bx < -6 || by < -6 || bx > W + 6 || by > H + 6) continue;
          l.fillStyle = `rgba(40,86,128,${(a * 0.5).toFixed(3)})`;
          for (let i = 0; i < 6; i++) l.fillRect(Math.round(bx - m.ux * i * 1.2), Math.round(by - m.uy * i * 1.2) + 1, 1, 1);
          l.fillStyle = `rgba(240,250,255,${a.toFixed(3)})`;
          for (let i = 0; i < 6; i++) l.fillRect(Math.round(bx - m.ux * i * 1.2), Math.round(by - m.uy * i * 1.2), 1, 1);
        }
      }
    }

    const al = s.altar;   // Алтарь обета: the dais, a charge ring while the hero stands on it, a pulse to draw the eye
    if (al) {
      const cx = X(al.x), cy = Y(al.y);
      if (cx > -40 && cy > -40 && cx < W + 40 && cy < H + 40) {
        const on = !!s.vow || al.charge > 0, A = CONFIG.altar;
        spr('altarDais', on ? 1 : 0, cx, cy);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy - 1, 26, 'rgba(169,121,255,A)', s.vow ? 0.3 + Math.sin(s.t * 6) * 0.08 : on ? 0.25 : 0.1 + Math.sin(s.t * 3) * 0.06);
        l.globalCompositeOperation = 'source-over';
        if (!s.vow && al.charge > 0) {   // the vow fills in as a gold ring
          const k = Math.min(1, al.charge / A.hold);
          l.strokeStyle = 'rgba(18,10,28,0.45)'; l.lineWidth = 2;
          l.beginPath(); l.ellipse(cx, cy - 1, 22, 10, 0, 0, Math.PI * 2); l.stroke();
          l.strokeStyle = '#ffd27a'; l.lineWidth = 2;
          l.beginPath(); l.ellipse(cx, cy - 1, 22, 10, 0, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); l.stroke();
        } else if (!s.vow) {   // waiting: a slow ring rises off the rim
          const k = (s.t * 0.7) % 1;
          l.strokeStyle = `rgba(201,166,255,${(0.5 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy - 1 - k * 4, 20 + k * 6, 9 + k * 2.5, 0, 0, Math.PI * 2); l.stroke();
        }
      }
    }

    const ca = s.cache;   // Ржавый ключ: the buried cache: a gold X scratched on the ground, the mound over it, a ring of the
    if (ca) {               // time it waits yet draining round it (faster blinks in its last seconds), glints rising off the lid
      const cx = X(ca.x), cy = Y(ca.y), K = CONFIG.props.key, k = Math.max(0, ca.t / K.t), late = ca.t < 8;
      if (cx > -40 && cy > -40 && cx < W + 40 && cy < H + 40) {
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 24, 'rgba(255,213,74,A)', 0.14 + Math.sin(s.t * (late ? 9 : 3)) * 0.06);
        l.globalCompositeOperation = 'source-over';
        for (const [c, o] of [['rgba(30,16,8,0.55)', 1], ['#ffd54a', 0]]) {   // the X, on a dark line so it shows on sand and snow
          l.fillStyle = c;
          for (let i = -9; i <= 9; i++) { if (Math.abs(i) < 2) continue; l.fillRect(Math.round(cx + i * 1.5), Math.round(cy + i * 0.55) + o, 2, 1); l.fillRect(Math.round(cx + i * 1.5), Math.round(cy - i * 0.55) + o, 2, 1); }
        }
        spr('cache', 0, cx, cy - 3);
        if (!late || Math.floor(s.t * 6) % 2) {
          l.strokeStyle = 'rgba(18,10,28,0.5)'; l.lineWidth = 2;
          l.beginPath(); l.ellipse(cx, cy, 15, 7, 0, 0, Math.PI * 2); l.stroke();
          l.strokeStyle = late ? '#ff9a4a' : '#ffd54a'; l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy, 15, 7, 0, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); l.stroke();
        }
        for (let i = 0; i < 3; i++) {   // glints rising off the lid
          const q = (s.t * 0.9 + i / 3) % 1;
          l.globalAlpha = 1 - q; l.fillStyle = i % 2 ? '#fff2b0' : '#ffd54a';
          l.fillRect(Math.round(cx - 3 + i * 3 + Math.sin(q * 6 + i) * 1.5), Math.round(cy - 7 - q * 12), 1, 1);
        }
        l.globalAlpha = 1;
      }
    }

    const cap = s.captive;   // Пленный стрелок: a ring at the stake that fills while the hero cuts the ropes
    if (cap && cap.state === 'tied') {
      const cx = X(cap.x), cy = Y(cap.y);
      if (cx > -40 && cy > -40 && cx < W + 40 && cy < H + 40) {
        const C = CONFIG.captive, R = C.r * PPU;
        if (cap.cut > 0) {
          const k = Math.min(1, cap.cut / C.need);
          l.strokeStyle = 'rgba(18,10,28,0.45)'; l.lineWidth = 2;
          l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, 0, Math.PI * 2); l.stroke();
          l.strokeStyle = '#9fe07a'; l.lineWidth = 2;
          l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); l.stroke();
        } else {
          const k = (s.t * 0.8) % 1;
          l.strokeStyle = `rgba(160,230,120,${(0.5 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy - k * 3, R * (0.85 + k * 0.3), R * 0.45 * (0.85 + k * 0.3), 0, 0, Math.PI * 2); l.stroke();
        }
      }
    }
    const tr = s.trader;   // Странствующий торговец: a rug spread on the ground, a ring that fills while the hero stands by
    if (tr) {
      const cx = X(tr.x), cy = Y(tr.y);
      if (cx > -40 && cy > -40 && cx < W + 40 && cy < H + 40) {
        pxEllipse(l, cx, cy, 18, 7, '#5a1a24'); pxEllipse(l, cx, cy, 15, 5.5, '#8a2a34');
        l.fillStyle = '#eaa92e'; for (let i = -12; i <= 12; i += 6) l.fillRect(cx + i, cy - 1, 2, 1);
        const T = CONFIG.trader;
        if (tr.charge > 0) {
          const k = Math.min(1, tr.charge / T.hold);
          l.strokeStyle = 'rgba(18,10,28,0.45)'; l.lineWidth = 2;
          l.beginPath(); l.ellipse(cx, cy, 22, 10, 0, 0, Math.PI * 2); l.stroke();
          l.strokeStyle = '#ffd54a'; l.lineWidth = 2;
          l.beginPath(); l.ellipse(cx, cy, 22, 10, 0, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); l.stroke();
        } else {
          const k = (s.t * 0.8) % 1;
          l.strokeStyle = `rgba(255,213,74,${(0.5 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy - k * 4, 20 + k * 6, 9 + k * 2.5, 0, 0, Math.PI * 2); l.stroke();
        }
      }
    }

    // Ветряной оберег: a ring of wind runs out over the ground, pale arcs whirling along it, and lingers a moment at its edge
    for (const w of s.weapons) if (WEAPONS[w.id].kind === 'gust' && w.gust && !s.over) {
      const g = w.gust, dur = w.st.dur, eye = !!w.st.reflect, k = Math.min(1, g.t / dur), R = Math.max(2, g.R * k * PPU), cx = X(h.x), cy = Y(h.y) + 6;
      const a = g.t <= dur ? 1 : Math.max(0, 1 - (g.t - dur) / GUST_FADE);
      l.fillStyle = eye ? `rgba(110,150,255,${0.12 * a})` : `rgba(215,240,255,${0.09 * a})`;
      l.beginPath(); l.ellipse(cx, cy, R, R * 0.78, 0, 0, Math.PI * 2); l.fill();
      l.lineWidth = 2; l.strokeStyle = eye ? `rgba(170,200,255,${0.75 * a})` : `rgba(235,250,255,${0.7 * a})`;
      l.beginPath(); l.ellipse(cx, cy, R, R * 0.78, 0, 0, Math.PI * 2); l.stroke();
      l.lineWidth = 1; l.strokeStyle = eye ? `rgba(255,236,160,${0.8 * a})` : `rgba(255,255,255,${0.8 * a})`;
      for (let i = 0; i < 6; i++) {   // the whirl: short arcs racing round inside the ring
        const a0 = i / 6 * Math.PI * 2 + g.t * 9, r = R * (0.7 + 0.12 * (i % 2));
        l.beginPath(); l.ellipse(cx, cy, r, r * 0.78, 0, a0, a0 + 0.55); l.stroke();
      }
    }

    for (const w of s.weapons) if (w.sweep && WEAPONS[w.id].kind === 'broom' && !s.over) broomTrail(w, h, X, Y);   // Помело
    for (const w of s.weapons) if (w.hares && !s.over) hareGround(s, w, X, Y);   // Солнечный зайчик

    // aura: warm disc with a ring of dancing flames
    for (const w of s.weapons) if (WEAPONS[w.id].kind === 'aura' || w.id === 'aura') {
      if (s.over) break;
      const phx = w.id === 'phoenix';
      const R = w.radius * PPU, cx = X(h.x), cy = Y(h.y) + 6;
      l.fillStyle = phx ? 'rgba(255,90,90,0.14)' : 'rgba(255,170,60,0.12)';
      l.beginPath(); l.ellipse(cx, cy, R, R * 0.78, 0, 0, Math.PI * 2); l.fill();
      l.fillStyle = 'rgba(255,200,90,0.10)';
      l.beginPath(); l.ellipse(cx, cy, R * 0.65, R * 0.5, 0, 0, Math.PI * 2); l.fill();
      const n = Math.max(8, Math.floor(R / 5));
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + s.t * 0.9;
        spr(phx ? 'flameP' : 'flame', Math.floor(s.t * 10 + i), cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.78 - 4);
      }
    }

    // pickups
    const melt = gemMelt(s);   // Тающие кристаллы: in its last MELT_WARN seconds a crystal on the ground fades in and out, faster at the end
    const strew = s.omens.includes('strew') ? CONFIG.omen.strew.ripe : 0;   // Россыпь: a ripe crystal glints
    const shy = chMod(s, 'shy', 0, Math.max) > 0 ? CONFIG.shy.wake : 0;   // «Пугливые кристаллы»
    for (const g of s.gems) {
      const name = g.v >= 10 ? 'gemRed' : g.v >= 3 ? 'gemGreen' : 'gemBlue';
      const gx = X(g.x), gy = Y(g.y);
      if (gx < -10 || gy < -10 || gx > W + 10 || gy > H + 10) continue;
      shadow(gx, gy + 6, 5);
      const left = melt && !g.mag ? melt - (s.t - g.born) : 1e9;
      const bob = Math.round(Math.sin(s.t * 4 + g.x) * 1), ripe = strew && !g.mag && !g.spent && s.t - g.born >= strew;
      const q = ripe ? 0.5 + 0.5 * Math.sin(s.t * 5 + g.x * 0.7 + g.y * 0.3) : 0, c = g.v >= 10 ? '255,110,94' : g.v >= 3 ? '138,240,108' : '147,210,255';
      if (ripe) glow(gx, gy + bob, 10, 'rgba(' + c + ',A)', 0.3 + 0.25 * q * Math.min(1, (s.t - g.born - strew) * 3));
      if (left < MELT_WARN) l.globalAlpha = 0.3 + 0.7 * Math.abs(Math.cos(s.t * (left < 1 ? 13 : 6)));
      if (shy && !g.mag && s.t - g.born > shy) { shyGem(s, g, name, gx, gy, X(s.hero.x), Y(s.hero.y)); l.globalAlpha = 1; continue; }
      spr(name, 0, gx, gy + bob);
      l.globalAlpha = 1;
      if (ripe && q > 0.35) {   // a small four-point glint over its shoulder, coming and going
        const sx = Math.round(gx + 3), sy = Math.round(gy + bob - 5), a = Math.min(1, (q - 0.35) * 2.2);
        l.fillStyle = `rgba(255,255,236,${a.toFixed(3)})`; l.fillRect(sx, sy - 1, 1, 3); l.fillRect(sx - 1, sy, 3, 1);
      }
    }
    if (s.weasel) {   // Свисток ласки: the weasel trotting at his heels (sitting up, sniffing, while he stands), bounding off to the gems and back
      const wz = s.weasel, h = s.hero, wx = X(wz.x), wy = Y(wz.y);
      const still = wz.st === 'home' && !h.moving && Math.hypot(wz.x - (h.x - (h.facing || 1) * CONFIG.hero.weasel.home), wz.y - h.y - 4) < 1;
      shadow(wx, wy + 4, 5);
      spr('weasel', still ? 4 + Math.floor(s.t * 1.5) % 2 : Math.floor(s.t * 14) % 4, wx, wy, wz.face < 0);
    }
    const thirsty = wantsPotion(s);
    for (const p of s.pickups) {
      const px = X(p.x), py = Y(p.y);
      if (p.kind === 'potion' && thirsty) {   // a rose throb and a small cross rising off it: health is lying here
        glow(px, py, 24, 'rgba(255,90,130,A)', 0.55 + Math.sin(s.t * 6) * 0.18);
        const k = (s.t * 0.9 + p.x * 0.013) % 1, cx = Math.round(px + Math.sin(k * 6.283) * 2), cy = Math.round(py - 9 - k * 10);
        l.globalAlpha = Math.min(1, (1 - k) * 2.2);
        l.fillStyle = '#3a0c1c'; l.fillRect(cx - 2, cy - 1, 5, 3); l.fillRect(cx - 1, cy - 2, 3, 5);
        l.fillStyle = '#ff9db4'; l.fillRect(cx - 1, cy, 3, 1); l.fillRect(cx, cy - 1, 1, 3);
        l.globalAlpha = 1;
      }
      if (p.kind === 'chest') glow(px, py, p.big ? 30 : 22, 'rgba(255,210,90,A)', (p.big ? 0.45 : 0.35) + Math.sin(s.t * 4) * 0.1);
      if (p.big) {   // Сундук стража: a slow green pulse from the rune on its lock, and a ring of gold motes going round it
        glow(px, py - 1, 16, 'rgba(110,255,140,A)', 0.18 + Math.sin(s.t * 2.5) * 0.08);
        l.fillStyle = '#ffe48a';
        for (let i = 0; i < 5; i++) { const a = s.t * 1.4 + i * 1.2566, rr = 17; l.fillRect(Math.round(px + Math.cos(a) * rr), Math.round(py + 2 + Math.sin(a) * rr * 0.45), 1, 1); }
      }
      if (p.kind === 'magnet') glow(px, py, 18, 'rgba(120,190,255,A)', 0.4 + Math.sin(s.t * 5) * 0.15);
      if (p.kind === 'scroll') glow(px, py, 18, 'rgba(150,200,255,A)', 0.4 + Math.sin(s.t * 7) * 0.15);
      if (p.kind === 'freeze') glow(px, py, 18, 'rgba(190,235,255,A)', 0.45 + Math.sin(s.t * 4) * 0.15);
      if (p.kind === 'drum') glow(px, py, 18, 'rgba(255,150,70,A)', 0.3 + Math.pow(1 - (s.t % DRUM_BEAT) / DRUM_BEAT, 2) * 0.3);
      if (p.kind === 'flies') glow(px, py, 18, 'rgba(210,255,120,A)', 0.35 + Math.sin(s.t * 5) * 0.12);
      if (p.kind === 'ward') glow(px, py, 18, 'rgba(255,90,70,A)', 0.32 + Math.sin(s.t * 4) * 0.12);
      if (p.kind === 'mirage') glow(px, py, 18, 'rgba(200,140,255,A)', 0.34 + Math.sin(s.t * 3) * 0.12);
      if (p.kind === 'salute') glow(px, py + 1, 20, ['rgba(255,120,100,A)', 'rgba(120,190,255,A)', 'rgba(255,214,90,A)'][Math.floor(s.t * 1.5) % 3], 0.4 + Math.sin(s.t * 9.42) * 0.12);
      if (p.kind === 'sword') glow(px, py + 2, 21, 'rgba(110,240,224,A)', 0.36 + Math.sin(s.t * 3) * 0.13);
      if (p.kind === 'seine') glow(px, py + 1, 19, 'rgba(255,214,130,A)', 0.34 + Math.sin(s.t * 3.5) * 0.12);
      if (p.kind === 'mortar') glow(px, py + 2, 20, 'rgba(120,255,130,A)', 0.36 + Math.sin(s.t * 4) * 0.12);
      if (p.kind === 'chalk') glow(px, py, 18, 'rgba(255,246,220,A)', 0.3 + Math.sin(s.t * 3.5) * 0.12);
      if (p.kind === 'starshard') {   // Падающая звезда: it shines and twinkles, and flickers in its last seconds
        const end = p.life < 5 ? 0.5 + 0.5 * Math.cos(p.life * 14) : 1;
        l.globalCompositeOperation = 'lighter';
        glow(px, py, 30, 'rgba(170,215,255,A)', (0.45 + Math.sin(s.t * 5) * 0.15) * end);
        l.globalCompositeOperation = 'source-over';
        l.fillStyle = `rgba(255,255,255,${(0.8 * end).toFixed(3)})`;
        for (let i = 0; i < 4; i++) { const a = s.t * 1.6 + i * Math.PI / 2, rr = 11 + Math.sin(s.t * 3 + i) * 3; l.fillRect(Math.round(px + Math.cos(a) * rr), Math.round(py + Math.sin(a) * rr * 0.7), 1, 1); }
        shadow(px, py + 8, 8);
        spr('starshard', 0, px, py + Math.round(Math.sin(s.t * 3) * 1.5) - 2, false, false, end);
        continue;
      }
      if (p.kind === 'coin') { shadow(px, py + 5, 5); spr('coin', Math.floor(s.t * 8 + p.x), px, py); continue; }
      shadow(px, py + 8, p.big ? 15 : 12);
      spr(p.big ? 'chestBig' : p.kind, p.kind === 'flies' || p.kind === 'mortar' || p.kind === 'salute' ? Math.floor(s.t * 3) % 2 : p.kind === 'mirage' ? Math.floor(s.t * 2.5) % 2 : p.kind === 'seine' || p.kind === 'sword' ? (s.t % 1.6 < 0.16 ? 1 : 0) : 0, px, py + (p.kind === 'sword' ? -3 : Math.round(Math.sin(s.t * 3) * 1.5)));   // (the sword stands in its stone: it does not bob)
    }

    // ice slicks left by frost wisps: pale ellipse with a glint, fading at the end
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'frost') continue;
      const cx = X(z.x), cy = Y(z.y), R = z.r * PPU;
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      const a = Math.min(1, z.t / 0.25, (z.life - z.t) / 0.6);
      l.globalAlpha = a;
      l.fillStyle = 'rgba(70,110,170,0.55)'; l.beginPath(); l.ellipse(cx, cy, R, R * 0.62, 0, 0, Math.PI * 2); l.fill();
      l.fillStyle = 'rgba(205,235,255,0.7)'; l.beginPath(); l.ellipse(cx, cy - 1, R - 2, R * 0.62 - 2, 0, 0, Math.PI * 2); l.fill();
      l.fillStyle = 'rgba(235,248,255,0.9)'; l.beginPath(); l.ellipse(cx - R * 0.3, cy - R * 0.2, R * 0.35, R * 0.12, -0.3, 0, Math.PI * 2); l.fill();
      const gl = (Math.floor(s.t * 3 + z.x) % 4);
      l.fillStyle = '#ffffff'; l.fillRect(Math.round(cx + R * 0.35 - gl), Math.round(cy - 2), 1, 1); l.fillRect(Math.round(cx - R * 0.5 + gl), Math.round(cy + 3), 1, 1);
      l.globalAlpha = 1;
    }

    // Павший знаменосец: the reach of his banner on the ground (the ellipse the sim checks): a faint crimson wash, a dashed
    // rim marching round, a few red sparks rising off it. Foes inside march faster (marked where they are drawn)
    if (!(s.freezeT > 0)) for (const e of s.enemies) {
      if (e.dead || e.under || !ENEMIES[e.type].banner) continue;
      const B = ENEMIES[e.type].banner, cx = X(e.x), cy = Y(e.y), R = B.r * PPU, ry = R * B.flat;
      if (cx < -R || cy < -ry || cx > W + R || cy > H + ry) continue;
      const pulse = 0.5 + Math.sin(s.t * 3 + e.phase) * 0.5;
      l.fillStyle = `rgba(200,50,50,${(0.06 + pulse * 0.03).toFixed(3)})`; l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.fill();
      l.setLineDash([6, 5]); l.lineDashOffset = -s.t * 14;
      l.strokeStyle = 'rgba(40,8,14,0.4)'; l.lineWidth = 3;
      l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.stroke();
      l.strokeStyle = `rgba(255,110,90,${(0.45 + pulse * 0.25).toFixed(3)})`; l.lineWidth = 1;
      l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]);
      for (let i = 0; i < 8; i++) {   // sparks rising off the rim
        const a = i / 8 * Math.PI * 2 + e.phase, q = (s.t * 0.7 + i * 0.37 + e.phase) % 1;
        l.fillStyle = `rgba(255,${120 + (i % 3) * 40},90,${(0.7 * (1 - q)).toFixed(3)})`;
        l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * ry - q * 14), 1, 2);
      }
    }

    // Стужевая элита: hoarfrost on the ground round it, as far as the cold reaches (the same ellipse the sim checks),
    // a dashed rim creeping round, flakes drifting inside; brighter while the hero wades in it. Still under the seal
    if (!(s.freezeT > 0)) for (const e of s.enemies) {
      if (e.dead || e.trait !== 'frost' || e.under) continue;
      const T = CONFIG.elite.traits.frost, cx = X(e.x), cy = Y(e.y), R = T.r * PPU, ry = R * T.flat;
      if (cx < -R || cy < -ry || cx > W + R || cy > H + ry) continue;
      const on = e.frostIn ? 1 : 0, pulse = 0.5 + Math.sin(s.t * 2.2 + e.phase) * 0.5;
      l.fillStyle = `rgba(150,200,255,${(0.1 + on * 0.06).toFixed(3)})`; l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.fill();
      l.fillStyle = `rgba(215,240,255,${(0.08 + pulse * 0.05 + on * 0.05).toFixed(3)})`; l.beginPath(); l.ellipse(cx, cy, R * 0.55, ry * 0.55, 0, 0, Math.PI * 2); l.fill();
      l.setLineDash([5, 4]); l.lineDashOffset = -s.t * 8;
      l.strokeStyle = `rgba(20,40,70,${(0.35 + on * 0.15).toFixed(3)})`; l.lineWidth = 3;
      l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.stroke();
      l.strokeStyle = `rgba(215,242,255,${(0.5 + on * 0.35).toFixed(3)})`; l.lineWidth = 1;
      l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]);
      for (let i = 0; i < 12; i++) {   // flakes circling slowly inward, fading as they reach the middle
        const q = (s.t * 0.25 + i * 0.37 + e.phase) % 1, an = i / 12 * Math.PI * 2 + s.t * 0.5 + e.phase, d = 1 - q * 0.75;
        const fx = Math.round(cx + Math.cos(an) * R * d), fy = Math.round(cy + Math.sin(an) * ry * d);
        l.fillStyle = `rgba(240,250,255,${(0.85 * (1 - q * 0.8)).toFixed(3)})`;
        if (i % 3) l.fillRect(fx, fy, 1, 1); else { l.fillRect(fx - 1, fy, 3, 1); l.fillRect(fx, fy - 1, 1, 3); }
      }
    }

    // Элита с бубном: its circle on the ground. Before a beat a golden ring closes in from the rim to its feet (the count); then
    // the beat runs back out as a bright wave
    if (!(s.freezeT > 0)) for (const e of s.enemies) {
      if (e.dead || e.trait !== 'tabor' || e.under || e.blink) continue;
      const T = CONFIG.elite.traits.tabor, cx = X(e.x), cy = Y(e.y), R = T.r * PPU, ry = R * T.flat;
      if (cx < -R || cy < -ry || cx > W + R || cy > H + ry) continue;
      const q = e.tabCd <= T.hush ? 1 - e.tabCd / T.hush : 0;
      l.strokeStyle = `rgba(255,214,90,${(0.16 + q * 0.2).toFixed(3)})`; l.lineWidth = 1; l.setLineDash([2, 6]);
      l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.stroke(); l.setLineDash([]);
      if (q > 0) {
        const k = 1 - q * q * 0.86;
        l.fillStyle = `rgba(255,196,60,${(0.05 + q * 0.07).toFixed(3)})`; l.beginPath(); l.ellipse(cx, cy, R * k, ry * k, 0, 0, Math.PI * 2); l.fill();
        l.strokeStyle = `rgba(60,34,4,${(0.25 + q * 0.3).toFixed(3)})`; l.lineWidth = 4; l.beginPath(); l.ellipse(cx, cy, R * k, ry * k, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = `rgba(255,214,90,${(0.35 + q * 0.6).toFixed(3)})`; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, R * k, ry * k, 0, 0, Math.PI * 2); l.stroke();
      }
      if (e.tabW >= 0) {
        const f = Math.max(0.05, e.tabW / T.r), al = 1 - f * 0.55;
        for (const [o, a, c, w] of [[0, 0.95, '255,244,200', 3], [-7, 0.6, '255,205,60', 2], [-14, 0.35, '214,130,30', 2]]) {
          const rr = R * f + o; if (rr < 4) continue;
          l.strokeStyle = `rgba(${c},${(a * al).toFixed(3)})`; l.lineWidth = w; l.beginPath(); l.ellipse(cx, cy, rr, rr * T.flat, 0, 0, Math.PI * 2); l.stroke();
        }
        l.lineWidth = 1;
      }
    }

    for (const e of s.enemies) if (e.trait === 'toy' && !e.dead && (e.toySt === 'run' || e.toySt === 'rest') && !e.under && !e.blink && !(s.freezeT > 0)) toyDial(s, e, X, Y);   // Заводная элита

    // Элита-пиявка: its ring on the ground (the ellipse the sim checks): a faint crimson wash, a dashed rim creeping round;
    // while it drinks the wash throbs darker and specks of light run in from the rim to it
    if (!(s.freezeT > 0)) for (const e of s.enemies) {
      if (e.dead || e.trait !== 'leech' || e.under) continue;
      const T = CONFIG.elite.traits.leech, cx = X(e.x), cy = Y(e.y), R = T.r * PPU, ry = R * T.flat;
      if (cx < -R || cy < -ry || cx > W + R || cy > H + ry) continue;
      const on = e.sipIn ? 1 : 0, pulse = 0.5 + Math.sin(s.t * (on ? 9 : 2.4) + e.phase) * 0.5;
      l.fillStyle = `rgba(200,30,70,${(0.09 + on * (0.06 + pulse * 0.06)).toFixed(3)})`; l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.fill();
      l.setLineDash([3, 5]); l.lineDashOffset = s.t * 6;
      l.strokeStyle = `rgba(40,6,18,${(0.35 + on * 0.15).toFixed(3)})`; l.lineWidth = 3;
      l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.stroke();
      l.strokeStyle = `rgba(255,96,128,${(0.45 + on * 0.4).toFixed(3)})`; l.lineWidth = 1;
      l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]);
      if (on) for (let i = 0; i < 10; i++) {
        const q = (s.t * 0.9 + i * 0.41 + e.phase) % 1, an = i / 10 * Math.PI * 2 + e.phase, d = 1 - q * 0.85;
        l.fillStyle = `rgba(255,150,170,${(0.8 * (1 - q)).toFixed(3)})`;
        l.fillRect(Math.round(cx + Math.cos(an) * R * d), Math.round(cy + Math.sin(an) * ry * d), 1, 1);
      }
    }

    // Вязкая элита: the circle where time runs thick (the circle the sim checks): an amber haze, a slow dashed rim, twelve
    // hour marks round it and one bright mote creeping round like a second hand; specks of dust hang still in it
    if (!(s.freezeT > 0)) for (const e of s.enemies) {
      if (e.dead || e.trait !== 'viscous' || e.under) continue;
      const T = CONFIG.elite.traits.viscous, cx = X(e.x), cy = Y(e.y), R = T.r * PPU;
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      const pulse = 0.5 + Math.sin(s.t * 1.3 + e.phase) * 0.5;
      l.fillStyle = `rgba(255,214,130,${(0.09 + pulse * 0.04).toFixed(3)})`; l.beginPath(); l.arc(cx, cy, R, 0, Math.PI * 2); l.fill();
      l.setLineDash([4, 6]); l.lineDashOffset = -s.t * 2;
      l.strokeStyle = 'rgba(50,30,10,0.35)'; l.lineWidth = 3; l.beginPath(); l.arc(cx, cy, R, 0, Math.PI * 2); l.stroke();
      l.strokeStyle = `rgba(255,226,150,${(0.45 + pulse * 0.2).toFixed(3)})`; l.lineWidth = 1; l.beginPath(); l.arc(cx, cy, R, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]);
      for (let i = 0; i < 12; i++) {   // the hour marks, the quarters bigger
        const a = i / 12 * Math.PI * 2, big = i % 3 === 0, mx = Math.round(cx + Math.cos(a) * (R - 3)), my = Math.round(cy + Math.sin(a) * (R - 3));
        l.fillStyle = big ? '#ffe29a' : 'rgba(255,226,150,0.6)';
        if (big) l.fillRect(mx - 1, my - 1, 2, 2); else l.fillRect(mx, my, 1, 1);
      }
      const sa = s.t * 0.6 + e.phase;   // the second hand: a bright mote creeping round, a short fading tail behind it
      for (let j = 4; j >= 0; j--) {
        const a = sa - j * 0.07;
        l.fillStyle = j ? `rgba(255,240,200,${(0.5 - j * 0.1).toFixed(2)})` : '#fff6d8';
        l.fillRect(Math.round(cx + Math.cos(a) * R) - (j ? 0 : 1), Math.round(cy + Math.sin(a) * R) - (j ? 0 : 1), j ? 1 : 2, j ? 1 : 2);
      }
      for (let i = 0; i < 9; i++) {   // dust hanging in the thick air, barely drifting
        const q = hash(i, Math.floor(e.phase * 97)), a = q * Math.PI * 2 + s.t * 0.05, d = R * (0.3 + hash(Math.floor(e.phase * 97), i) * 0.6);
        l.fillStyle = `rgba(255,236,190,${(0.35 + 0.25 * Math.sin(s.t * 0.8 + i)).toFixed(3)})`;
        l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d + Math.sin(s.t * 0.4 + i) * 2), 1, 1);
      }
    }

    // smouldering patches left by fire beetles: scorched ground, flickering embers, small flames
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'ember') continue;
      const cx = X(z.x), cy = Y(z.y), R = z.r * PPU;
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      l.globalAlpha = Math.max(0, Math.min(1, z.t / 0.2, (z.life - z.t) / 0.6));
      if (z.trail) {   // Огненная саламандра's track: a glowing coal that catches after 0.3 s into one small flame
        l.fillStyle = 'rgba(28,10,8,0.45)'; l.beginPath(); l.ellipse(cx, cy, R * 0.8, R * 0.48, 0, 0, Math.PI * 2); l.fill();
        l.fillStyle = z.t < 0.3 ? '#ffa030' : '#ffe890'; l.fillRect(Math.round(cx) - 1, Math.round(cy), 2, 1);
        if (z.t >= 0.3) spr('flame', Math.floor(s.t * 10 + z.seed * 7), cx + (z.seed - 0.5) * 3, cy - 3);
        l.globalAlpha = 1;
        continue;
      }
      l.fillStyle = 'rgba(28,10,8,0.55)'; l.beginPath(); l.ellipse(cx, cy, R, R * 0.6, 0, 0, Math.PI * 2); l.fill();
      l.fillStyle = 'rgba(232,80,26,0.32)'; l.beginPath(); l.ellipse(cx, cy, R * 0.72, R * 0.42, 0, 0, Math.PI * 2); l.fill();
      const rng = makeRng(Math.floor(z.seed * 1e6) + Math.floor(s.t * 10));
      for (let k = 0; k < 7; k++) {
        const a = rng() * 6.283, d = Math.sqrt(rng()) * R * 0.85;
        l.fillStyle = k % 3 ? '#ffa030' : '#ffe890';
        l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6), 1, 1);
      }
      for (let k = 0; k < 3; k++) {
        const a = z.seed * 6.283 + k * 2.1;
        spr('flame', Math.floor(s.t * 10 + k), cx + Math.cos(a) * R * 0.45, cy + Math.sin(a) * R * 0.25 - 3);
      }
      l.globalAlpha = 1;
    }

    // Солнцелов: the scorched trail the spot of sunlight leaves on the sand; a glint where the light will fall while he
    // lifts the lens; then the spot itself: a warm halo, a bright pool, a white-hot heart, a rim of heat running round it
    // (white and red, blinking, once it has the hero's feet) and smoke curling up off the heart
    for (const f of s.fx) {
      if (f.type !== 'sunscorch') continue;
      const cx = X(f.x), cy = Y(f.y), R = f.r * PPU;
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      pxEllipse(l, cx, cy, R, R * 0.6, `rgba(64,30,10,${(0.2 * (1 - f.t / f.life)).toFixed(3)})`, f.seed);
    }
    for (const e of s.enemies) {
      if (e.dead || e.state !== 'lift' || !ENEMIES[e.type].lens) continue;
      const L = ENEMIES[e.type].lens, fy = h.y + CONFIG.bog.foot, ux = e.x - h.x, uy = e.y - fy, ul = Math.hypot(ux, uy) || 1, o = Math.min(L.start, ul * 0.5);
      const cx = X(h.x + ux / ul * o), cy = Y(fy + uy / ul * o), k = 1 - e.stateT / L.set;
      if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
      l.globalCompositeOperation = 'lighter';
      glow(cx, cy, 4 + 10 * k, 'rgba(255,200,90,A)', 0.2 + 0.4 * k);
      l.globalCompositeOperation = 'source-over';
      if (Math.floor(s.t * 14) % 2) { l.fillStyle = '#fff4c8'; l.fillRect(Math.round(cx) - 1, Math.round(cy), 3, 1); l.fillRect(Math.round(cx), Math.round(cy) - 1, 1, 3); }
    }
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'sun') continue;
      const cx = X(z.x), cy = Y(z.y), R = z.r * PPU, sq = ENEMIES[z.by].lens.sq;
      if (cx < -R - 6 || cy < -R - 6 || cx > W + R + 6 || cy > H + R + 6) continue;
      const fade = z.out >= 0 ? Math.max(0, 1 - (z.t - z.out) / 0.35) : Math.min(1, z.t / 0.15), fl = Math.floor(s.t * 12 + z.from) % 2;
      l.globalCompositeOperation = 'lighter';
      pxEllipse(l, cx, cy, R + 4, (R + 4) * sq, `rgba(255,130,30,${(0.16 * fade).toFixed(3)})`);
      pxEllipse(l, cx, cy, R, R * sq, `rgba(255,186,70,${(0.3 * fade).toFixed(3)})`);
      pxEllipse(l, cx, cy, R * 0.62, R * 0.62 * sq, `rgba(255,232,150,${(0.36 * fade).toFixed(3)})`);
      pxEllipse(l, cx + (fl ? 1 : 0), cy, R * 0.28 + 1, (R * 0.28 + 1) * sq, `rgba(255,255,236,${(0.75 * fade).toFixed(3)})`);
      l.globalCompositeOperation = 'source-over';
      const hot = z.inT > 0 && z.out < 0;
      for (let i = 0; i < 14; i++) {   // the rim of heat
        const a = i / 14 * Math.PI * 2 + s.t * 1.6;
        l.fillStyle = hot ? (Math.floor(s.t * 16) % 2 ? '#fff4d8' : '#ff4a2a') : i % 2 ? 'rgba(255,220,130,0.85)' : 'rgba(255,150,50,0.7)';
        l.globalAlpha = fade;
        l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * sq), hot ? 2 : 1, 1);
      }
      for (let i = 0; i < 3; i++) {   // smoke off the heart
        const q = (s.t * 0.9 + i / 3 + z.from * 0.13) % 1;
        l.globalAlpha = fade * (1 - q) * 0.7;
        l.fillStyle = q < 0.3 ? '#8a7a68' : '#5e544a';
        l.fillRect(Math.round(cx + Math.sin(q * 5 + i * 2) * 2 + (i - 1) * 2), Math.round(cy - 2 - q * 16), q < 0.5 ? 1 : 2, 1);
      }
      l.globalAlpha = 1;
    }
    // Горнодув: the fan of ash his jet will sweep glows as he pumps the bellows; as the jet sweeps it, the part behind it
    // lies scorched and the part ahead still glows
    const fanFill = (cx, cy, r0, r1, a0, a1, col) => {
      l.fillStyle = col; l.beginPath(); l.arc(cx, cy, r1, Math.min(a0, a1), Math.max(a0, a1)); l.arc(cx, cy, r0, Math.max(a0, a1), Math.min(a0, a1), true); l.closePath(); l.fill();
    };
    for (const e of s.enemies) {
      if (e.dead || e.state !== 'pump' || !ENEMIES[e.type].jet) continue;
      const J = ENEMIES[e.type].jet, cx = X(e.x), cy = Y(e.y), L = J.len * PPU, k = 1 - e.stateT / J.set;
      if (cx < -L || cy < -L || cx > W + L || cy > H + L) continue;
      fanFill(cx, cy, J.start * PPU, L, e.jetA - J.arc / 2, e.jetA + J.arc / 2, `rgba(255,120,40,${(0.06 + 0.12 * k).toFixed(3)})`);
    }
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'jet') continue;
      const J = ENEMIES[z.by].jet, cx = X(z.x), cy = Y(z.y), L = J.len * PPU, a2 = z.a0 + z.dir * J.arc;
      if (cx < -L || cy < -L || cx > W + L || cy > H + L) continue;
      fanFill(cx, cy, J.start * PPU, L, z.a0, z.a, 'rgba(40,14,6,0.22)');
      fanFill(cx, cy, J.start * PPU, L, z.a, a2, 'rgba(255,120,40,0.16)');
    }
    // Водомерка: rings run out on the water from the tips of its legs at each push of the oars (brighter on the mire),
    // and a few pale dots ahead of it show the line it skates along
    for (const f of s.fx) {
      if (f.type !== 'skate') continue;
      const cx = X(f.x), cy = Y(f.y), k = f.t / f.life, fl = f.dx < 0 ? -1 : 1;
      if (cx < -30 || cy < -30 || cx > W + 30 || cy > H + 30) continue;
      l.fillStyle = f.wet ? `rgba(200,236,222,${(0.6 * (1 - k)).toFixed(3)})` : `rgba(176,186,150,${(0.45 * (1 - k)).toFixed(3)})`;
      const rx = 1 + 4.5 * k, ry = rx * 0.55, n = Math.max(8, Math.round(rx * 5));
      for (const [ox, oy] of [[-10, -8.4], [-10, 8.4], [-13.4, -7], [-13.4, 7]]) {
        const tx = cx + ox * fl, ty = cy + 0.5 + oy;
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; l.fillRect(Math.round(tx + Math.cos(a) * rx), Math.round(ty + Math.sin(a) * ry), 1, 1); }
      }
    }
    for (const e of s.enemies) {
      if (e.dead || e.sdx === undefined || !ENEMIES[e.type].skate) continue;
      const cx = X(e.x), cy = Y(e.y);
      if (cx < -40 || cy < -40 || cx > W + 40 || cy > H + 40) continue;
      for (let i = 0; i < 3; i++) {
        l.fillStyle = `rgba(214,230,206,${[0.42, 0.28, 0.16][i]})`;
        l.fillRect(Math.round(X(e.x + e.sdx * (14 + i * 7))), Math.round(Y(e.y + e.sdy * (14 + i * 7))), 1, 1);
      }
    }
    // Снежный барс: its pawprints in the snow as it prowls (two dents a step, fading), and while it crouches, claw marks
    // running out along the lane it will spring down
    for (const f of s.fx) {
      if (f.type !== 'leopardpaw') continue;
      const cx = X(f.x), cy = Y(f.y);
      if (cx < -10 || cy < -10 || cx > W + 10 || cy > H + 10) continue;
      const k = f.t / f.life, px = Math.round(cx), py = Math.round(cy);
      l.fillStyle = `rgba(44,54,92,${(0.6 * (1 - k)).toFixed(3)})`;
      l.fillRect(px - 1, py, 3, 2); l.fillRect(px + Math.round(f.dx * 3) - 1, py + Math.round(f.dy * 3) - 1, 1, 1); l.fillRect(px + Math.round(f.dx * 3) + 1, py + Math.round(f.dy * 3) - 1, 1, 1);
    }
    // Саранча: the lane a dark heap is about to fly down, a warm band on the ground with chevrons running along it
    if (s.plague && !(s.freezeT > 0)) plagueLane(s, X, Y);
    if (s.gusN && !s.over) gusliGround(s, X, Y);   // Гусли-самогуды
    for (const k of s.husks) huskGround(s, k, X, Y);   // Элита-матрёшка
    if (s.vanka) vankaGround(s, s.vanka, X, Y);   // Ванька-встанька
    if (s.vankaN) for (const f of s.fx) if (f.type === 'vankathump') vankaThumpFx(f, X, Y); else if (f.type === 'vankaslap') vankaSlapFx(f, X, Y);
    if (s.soloN) { soloGround(s, X, Y); for (const f of s.fx) if (f.type === 'solokick') soloKickFx(f, X, Y); }   // Гусляр
    if (s.salRows.length) saluteGround(s, X, Y);   // Потешные огни: the cord, the rings where sparks come down
    if (s.sword && !s.over) swordLane(s, s.sword, X, Y);   // Меч-кладенец: where it will fly
    // Шальной ковёр: where one is about to set its riders down
    for (const e of s.enemies) if (e.state === 'land' && !e.dead && ENEMIES[e.type].rides) rugMark(s, e, ENEMIES[e.type].rides, X, Y);
    // Седая волчица: once the pack crouches, paw prints run out from each wolf to the spot they have their eyes on, and a
    // ring closes on it
    for (const e of s.enemies) {
      if (e.dead || !e.howlSet || s.freezeT > 0) continue;
      const K = ENEMIES[e.type].howl, k = Math.min(1, 1 - e.stateT / K.lock), cx = Math.round(X(e.howlX)), cy = Math.round(Y(e.howlY + CONFIG.bog.foot));
      const fixed = e.stateT <= K.fix, rx = fixed ? 13 : 13 + e.stateT / K.lock * 16;
      for (const [dy, col] of [[1, 'rgba(24,30,58,0.7)'], [0, fixed ? '#ff5a50' : 'rgba(255,150,130,0.75)']]) {   // it closes while it follows him, and burns red once it stands still
        l.strokeStyle = col; l.lineWidth = fixed ? 2 : 1; l.beginPath(); l.ellipse(cx, cy + dy, rx, rx * 0.5, 0, 0, Math.PI * 2); l.stroke();
      }
      for (const o of s.enemies) {
        if (o.dead || o.den !== e.id || o.state !== 'ringset') continue;
        const fy = o.y + o.r * 0.8, dx = e.howlX - o.x, dy = e.howlY + CONFIG.bog.foot - fy, D = Math.hypot(dx, dy) || 1, ux = dx / D, uy = dy / D;
        let i = 0;
        for (let r = 8; r < 8 + (D - 12) * k; r += 5) {   // left, right, left: a pad and two toes each
          const g = i++ % 2 ? 1.6 : -1.6, x = Math.round(X(o.x + ux * r - uy * g)), y = Math.round(Y(fy + uy * r + ux * g));
          l.fillStyle = 'rgba(38,48,92,0.8)';
          l.fillRect(x - 1, y, 3, 2); l.fillRect(x + Math.round(ux * 3) - 1, y + Math.round(uy * 3) - 1, 1, 1); l.fillRect(x + Math.round(ux * 3) + 1, y + Math.round(uy * 3) - 1, 1, 1);
        }
      }
    }
    // Слепыш: while one hears him, the hero's steps ring out on the ground round his feet
    for (const f of s.fx) {
      if (f.type !== 'molestep') continue;
      const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
      for (const [r0, a0] of [[5, 0.95], [2, 0.55]]) {   // two rings, the inner one fainter
        const rx = r0 + k * 13;
        l.strokeStyle = `rgba(24,16,20,${(0.6 * a0 * (1 - k)).toFixed(3)})`; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy + 1, rx, rx * 0.4, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = `rgba(255,226,206,${(a0 * (1 - k)).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, rx, rx * 0.4, 0, 0, Math.PI * 2); l.stroke();
      }
    }
    for (const e of s.enemies) {
      if (e.dead || e.state !== 'crouch' || !ENEMIES[e.type].prowl) continue;
      const P = ENEMIES[e.type].prowl, k = Math.min(1, 1 - e.stateT / P.crouch), L = e.leapL * k, fy = e.y + e.r * 0.8;
      if (s.freezeT > 0) continue;
      for (let r = 9; r < L; r += 7) {
        const q = r / P.far, x = X(e.x + e.cdx * r), y = Y(fy + e.cdy * r);
        if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
        l.fillStyle = `rgba(48,60,104,${(0.85 - 0.45 * q).toFixed(3)})`;
        for (const o of [-2, 0, 2]) l.fillRect(Math.round(x - e.cdy * o), Math.round(y + e.cdx * o), 2, 1);   // three claw scratches
      }
    }
    // Цапля: rings spread on the water round a heron standing in her pool; drawing back her neck she marks the line of her
    // strike on the water, a row of pale dashes running out to its reach
    for (const e of s.enemies) {
      if (e.dead || !e.state || e.state === 'fly' || !ENEMIES[e.type].jab) continue;
      const J = ENEMIES[e.type].jab, fy = e.y + e.r * 0.8, cx = X(e.x), cy = Y(fy);
      if (cx < -80 || cy < -80 || cx > W + 80 || cy > H + 80) continue;
      for (let i = 0; i < 2; i++) {
        const q = (s.t * 0.7 + i / 2 + e.phase) % 1, rx = 4 + q * 9;
        l.strokeStyle = `rgba(200,222,212,${(0.45 * (1 - q)).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(Math.round(cx), Math.round(cy), rx, rx * 0.4, 0, 0, Math.PI * 2); l.stroke();
      }
      if (e.state !== 'aim') continue;
      const k = Math.min(1, 1 - e.stateT / J.tell), L = J.reach * (0.35 + 0.65 * k);
      for (const [dy, col] of [[1, `rgba(14,20,14,${(0.3 + 0.4 * k).toFixed(3)})`], [0, `rgba(255,240,170,${(0.5 + 0.5 * k).toFixed(3)})`]]) {   // dark under, pale over
        l.fillStyle = col;
        for (let r = 6; r < L; r += 5) l.fillRect(Math.round(X(e.x + e.cdx * r)) - 1, Math.round(Y(fy + e.cdy * r)) + dy, 3, 1);
      }
    }
    // Частокол: fresh earth thrown up round each stake as it bursts out of the ground (a ring of clods running out and a
    // dark scar that stays while it stands)
    for (const k of s.stakes) {
      if (k.dead || k.t < 0) continue;
      const cx = X(k.x), cy = Y(k.y);
      if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
      const fade = Math.max(0, Math.min(1, (k.life - k.t) / STAKE.sink));
      l.globalAlpha = 0.5 * fade; pxEllipse(l, Math.round(cx), Math.round(cy) + 1, 5, 2, '#1a120a'); l.globalAlpha = 1;
      if (k.t < 0.3) {
        const q = k.t / 0.3, R = 3 + q * 7;
        l.fillStyle = `rgba(92,70,44,${(0.8 * (1 - q)).toFixed(3)})`;
        for (let i = 0; i < 7; i++) { const a = i * 0.9 + k.seed * 6; l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + 1 + Math.sin(a) * R * 0.45 - Math.sin(q * Math.PI) * 3), 1 + (i & 1), 1); }
      }
    }

    if (s.stare) drawStare(s, X, Y, false);   // «Око сумрака»
    if (s.giant) giantGround(s, X, Y);   // «Спящий великан»
    if (s.belt) beltGround(s, X, Y);   // «Дырявый пояс»
    // Место силы: a golden circle on the ground: a warm wash, two rings with runes turning slowly between them, motes rising
    // inside; it comes down as a shaft of light, blinks the last `warn` s and fades; brighter while the hero stands in it
    if (s.place) {
      const p = s.place, P = CONFIG.omen.place, R = P.r * PPU, ry = R * P.flat, cx = X(p.x), cy = Y(p.y);
      if (cx > -R - 12 && cy > -ry - 40 && cx < W + R + 12 && cy < H + ry + 16) {
        const grow = Math.max(0.05, Math.min(1, p.t / 0.6)), fade = Math.max(0, Math.min(1, (P.life - p.t) / 0.5));
        const blink = p.t > P.life - P.warn && Math.floor(p.t * 6) % 2 === 1, k = grow * fade * (blink ? 0.55 : 1), on = s.placeIn;
        l.globalAlpha = (on ? 0.2 : 0.12) * k; l.fillStyle = '#ffe08a'; l.beginPath(); l.ellipse(cx, cy, R * grow, ry * grow, 0, 0, Math.PI * 2); l.fill();
        l.strokeStyle = on ? '#fff2b0' : '#f0c050'; l.lineWidth = 1;
        l.globalAlpha = 0.85 * k; l.beginPath(); l.ellipse(cx, cy, R * grow, ry * grow, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 0.5 * k; l.beginPath(); l.ellipse(cx, cy, R * grow * 0.78, ry * grow * 0.78, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = k; l.fillStyle = on ? '#ffffff' : '#ffe9a0';
        for (let i = 0; i < 8; i++) {   // the runes: little crosses between the rings
          const a = i / 8 * Math.PI * 2 + s.t * 0.4, mx = Math.round(cx + Math.cos(a) * R * grow * 0.89), my = Math.round(cy + Math.sin(a) * ry * grow * 0.89);
          l.fillRect(mx, my - 1, 1, 3); l.fillRect(mx - 1, my, 3, 1);
        }
        for (let i = 0; i < 6; i++) {   // motes drifting up inside
          const q = (s.t * 0.6 + i / 6 + p.seed) % 1, a = i * 2.4 + p.seed * 6, rr = 0.25 + (i * 37 % 10) / 14;
          l.globalAlpha = k * (1 - q) * (on ? 1 : 0.7); l.fillStyle = q < 0.4 ? '#fff6c8' : '#ffd060';
          l.fillRect(Math.round(cx + Math.cos(a) * R * rr * 0.9), Math.round(cy + Math.sin(a) * ry * rr * 0.9 - q * 22), 1, q < 0.3 ? 2 : 1);
        }
        if (p.t < 0.8) {   // it comes down as a shaft of light
          const b = 1 - p.t / 0.8;
          l.globalCompositeOperation = 'lighter'; l.globalAlpha = 0.5 * b; l.fillStyle = '#ffe9a0';
          l.fillRect(Math.round(cx - R * 0.5 * b - 2), 0, Math.round(R * b + 4), Math.max(0, Math.round(cy))); l.globalCompositeOperation = 'source-over';
        }
        l.globalAlpha = 1;
      }
    }

    // Элита-метательница: a red ring where the thrown foe will come down, filling in as it nears, blinking at the end
    for (const a of s.enemies) {
      if (a.dead || !a.hurl) continue;
      const T = CONFIG.elite.traits.hurler, Q = a.hurl, R = T.r * PPU, ry = R * T.flat, cx = X(Q.x1), cy = Y(Q.y1);
      if (cx < -R - 4 || cy < -ry - 4 || cx > W + R + 4 || cy > H + ry + 4) continue;
      const p = Math.min(1, ((Q.ph === 'air' ? T.lift : 0) + Q.t) / (T.lift + T.air)), late = Q.ph === 'air' && Q.t > T.air * 0.6 && Math.floor(s.t * 16) % 2 === 1;
      l.globalAlpha = (0.1 + 0.16 * p) * (late ? 1.6 : 1); l.fillStyle = '#ff5a40'; l.beginPath(); l.ellipse(cx, cy, R * p, ry * p, 0, 0, Math.PI * 2); l.fill();
      l.globalAlpha = late ? 1 : 0.55 + 0.35 * p; l.strokeStyle = '#ff5a40'; l.lineWidth = 1;
      l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.stroke();
      l.globalAlpha = 0.8; l.fillStyle = '#ffd0b0';   // a cross at the heart of it
      l.fillRect(Math.round(cx) - 2, Math.round(cy), 5, 1); l.fillRect(Math.round(cx), Math.round(cy) - 1, 1, 3);
      l.globalAlpha = 1;
    }

    // Волчий капкан: a set trap lies open on the ground, a glint running over its teeth now and then, fading as it rusts.
    // «Забытые капканы»: the old ones are rust-brown (frames 2–3), come up out of the ground and lie till sprung; spent, they lie shut and fade
    // away; a sprung one stands shut round its foe's feet, and opens and fades once the foe is free
    if (s.traps.length) {
      const C = CONFIG.hero.trap, S = CONFIG.snares;
      for (const k of s.traps) {
        if (k.dead) continue;
        const cx = X(k.x), cy = Y(k.y);
        if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
        const a = k.wild ? (k.armed ? Math.min(1, k.t / S.rise) : k.open ? Math.max(0, 1 - (s.t - k.open) / S.open) : 1)
          : k.armed ? Math.min(1, (C.life - k.t) / 1.5, k.t / 0.15) : k.open ? Math.max(0, 1 - (s.t - k.open) / C.open) : 1;
        const up = k.armed || (k.open && !k.wild);   // an old one, once sprung, lies shut while it fades
        l.globalAlpha = 0.35 * a; pxEllipse(l, Math.round(cx), Math.round(cy) + 2, 7, 2, '#0e0a08'); l.globalAlpha = 1;
        spr('trap', (up ? 0 : 1) + (k.wild ? 2 : 0), cx, cy - (up ? 0 : 2), false, false, a);
        const gp = k.wild ? 2.2 : 1.6, gt = (k.t + k.seed * 3) % gp;
        if (k.armed && gt < 0.12) { l.globalAlpha = a; l.fillStyle = k.wild ? '#ffe2b8' : '#ffffff'; l.fillRect(Math.round(cx) - 4 + Math.floor(gt / 0.12 * 8), Math.round(cy) - 3, 1, 1); l.globalAlpha = 1; }
      }
    }

    // Пороховая ночь: a charge left where a foe fell, its fuse fizzing; the ring it will burst in reddens as the fuse
    // burns down, and the charge blinks faster at the end (the ring's edge is drawn again over the crowd, below)
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'powder') continue;
      const cx = X(z.x), cy = Y(z.y), R = z.r * PPU, k = Math.min(1, z.t / z.life);
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      if (z.sap && !z.lit) {   // a goblin's charge, set and smouldering: no ring of fire yet, only an ember on its fuse
        const em = Math.floor(s.t * 1.6 + z.x * 0.1) % 2 === 0;
        glow(cx, cy - 2, 9, 'rgba(255,120,50,A)', em ? 0.22 : 0.12);   // a warm halo so the black charge shows on dark rock
        pxEllipse(l, cx, cy + 2, 4, 1.5, 'rgba(10,4,14,0.45)');
        l.fillStyle = '#2a2230'; l.fillRect(cx - 3, cy - 4, 6, 5); l.fillRect(cx - 2, cy - 5, 4, 7);
        l.fillStyle = '#6a5a74'; l.fillRect(cx - 2, cy - 3, 1, 2); l.fillRect(cx - 1, cy - 5, 2, 1);   // a dull shine on its top
        l.fillStyle = '#8a6a4a'; l.fillRect(cx + 1, cy - 7, 1, 2);
        l.fillStyle = em ? '#ffb060' : '#c0482a'; l.fillRect(cx + 1, cy - 8, 1, 1);
        glow(cx + 1, cy - 8, 4, 'rgba(255,110,40,A)', em ? 0.45 : 0.25);
        continue;
      }
      l.fillStyle = `rgba(255,${Math.round(150 - 90 * k)},50,${(0.1 + 0.22 * k).toFixed(3)})`;
      l.beginPath(); l.ellipse(cx, cy, R * (0.4 + 0.6 * k), R * 0.62 * (0.4 + 0.6 * k), 0, 0, Math.PI * 2); l.fill();
      const lit = Math.floor(s.t * (8 + 22 * k)) % 2 === 0;
      pxEllipse(l, cx, cy + 2, 4, 1.5, 'rgba(10,4,14,0.45)');   // its shadow
      l.fillStyle = '#2a2230'; l.fillRect(cx - 3, cy - 4, 6, 5); l.fillRect(cx - 2, cy - 5, 4, 7);   // a round black charge
      l.fillStyle = lit ? '#ff5a3a' : '#5a4a62'; l.fillRect(cx - 2, cy - 3, 1, 2);   // its glint blinks red as time runs out
      l.fillStyle = '#8a6a4a'; l.fillRect(cx + 1, cy - 7, 1, 2);   // the fuse
      l.fillStyle = lit ? '#ffffff' : '#ffd36a'; l.fillRect(cx + 1 + (lit ? 1 : 0), cy - 8 - (lit ? 1 : 0), 1, 1);   // and its spark
      glow(cx + 1, cy - 8, 5, 'rgba(255,190,80,A)', 0.5);
    }

    stepDeaths(s, fdt);
    drawMarks(X, Y, s);
    for (const m of s.helms) if (m.st === 'lie') helmLie(s, m, X, Y);   // Шлем латника: the fallen knight's plates and helmet
    // Свечница: a foe her pin felled lies as a pool of wax with a candle stub burning in the middle: the pool runs out
    // over the first beat, the stub burns down, and at the end the flame goes out in a wisp and the wax sinks away
    if (s.stubs.length) for (const p of s.stubs) stubGround(s, p, X(p.x), Y(p.y));
    if (s.leaves.length) for (const p of s.leaves) leafGround(s, p, X(p.x), Y(p.y));   // Метельщица's smouldering leaves
    drawQuakes(X, Y, s);

    // thorn thickets grow on the ground, under everyone
    for (const p of s.projectiles) {
      if (p.kind !== 'thorn') continue;
      const cx = X(p.x), cy = Y(p.y), R = p.r * PPU;
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      const k = 1 - p.life / p.maxLife, fr = k < 0.12 ? 0 : k > 0.85 ? 2 : 1;
      l.globalAlpha = k > 0.85 ? Math.max(0, (1 - k) / 0.15) : 1;
      l.fillStyle = 'rgba(30,16,10,0.3)';
      l.beginPath(); l.ellipse(cx, cy + 2, R, R * 0.6, 0, 0, Math.PI * 2); l.fill();
      const n = 1 + Math.floor(p.r / 9);
      for (let i = 0; i < n; i++) {
        const a = p.seed * 6.283 + i / n * 6.283, d = i === 0 ? 0 : R * 0.5;
        spr('thorns', fr, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.55 - 2, i % 2 === 1);
      }
      l.globalAlpha = 1;
    }

    // Сумеречный омут: a dark pool opens on the ground, a pale violet rim round it; arms of dusk wind into its middle and
    // motes spiral down them. In its last moments it shrinks a little and its rim flares: it is about to burst.
    // The Бездна's pools are blacker, ringed in magenta, with stars glinting deep inside
    for (const w of s.weapons) if (WEAPONS[w.id].kind === 'well' && w.wells && !s.over) for (const p of w.wells) {
      const cx = X(p.x), cy = Y(p.y) + 3, deep = !!w.st.gems;
      const open = Math.min(1, p.t / WELL.open), left = p.life - p.t, end = left < 0.35 ? 1 - left / 0.35 : 0;
      const R = Math.max(2, p.R * PPU * (1 - Math.pow(1 - open, 3)) * (1 - 0.15 * end)), ry = 0.62;
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      const rim = deep ? [232, 110, 255] : [178, 130, 255];
      for (let i = 0; i < 3; i++) {   // the pool, darker toward its middle
        const r = R * (1 - i * 0.28);
        l.fillStyle = deep ? `rgba(8,0,22,${0.34 + i * 0.16})` : `rgba(26,10,52,${0.26 + i * 0.13})`;
        l.beginPath(); l.ellipse(cx, cy, r, r * ry, 0, 0, Math.PI * 2); l.fill();
      }
      l.lineWidth = 1;
      for (let i = 0; i < 3; i++) {   // arms of dusk winding in, turning the way the pool turns
        const a0 = i / 3 * Math.PI * 2 + p.t * 2.6 * p.spin;
        l.strokeStyle = `rgba(${rim},${0.5 * open})`;
        l.beginPath();
        for (let j = 0; j <= 10; j++) {
          const q = j / 10, r = R * (0.95 - 0.8 * q), a = a0 + q * 2.2 * p.spin;
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * ry;
          j ? l.lineTo(x, y) : l.moveTo(x, y);
        }
        l.stroke();
      }
      for (let i = 0; i < 7; i++) {   // motes sinking down the arms
        const q = (p.t * 0.9 + i / 7) % 1, a = i * 2.4 + q * 3 * p.spin + p.t * 1.5 * p.spin, r = R * (1 - q);
        l.fillStyle = i % 3 ? `rgba(220,200,255,${(1 - q) * open})` : `rgba(255,255,255,${(1 - q) * open})`;
        l.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * ry), 1, 1);
      }
      if (deep) for (let i = 0; i < 5; i++) {   // the Бездна: stars far down in it
        const tw = 0.5 + 0.5 * Math.sin(s.t * 5 + i * 1.9), a = i * 1.3 + 0.4, r = R * 0.3 * ((i * 0.37) % 1 + 0.2);
        l.fillStyle = `rgba(255,240,255,${(0.3 + 0.7 * tw) * open})`;
        l.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * ry), 1, 1);
      }
      l.globalCompositeOperation = 'lighter';
      glow(cx, cy, R * 0.9, `rgba(${rim},A)`, (0.1 + 0.35 * end) * open);
      l.globalCompositeOperation = 'source-over';
      l.strokeStyle = `rgba(${rim},${(0.65 + 0.35 * end) * open})`; l.lineWidth = end > 0 ? 2 : 1.5;
      l.beginPath(); l.ellipse(cx, cy, R, R * ry, 0, 0, Math.PI * 2); l.stroke();
    }

    // Серебряная нить: silver pegs in the ground, a thread strung between their heads at knee height, a faint shadow of
    // it on the ground under it, a glint running along it; a peg just thrown flies there in a low arc. A thread that rings
    // shivers (fx 'twang', over the foes). Поющая сеть: pale gold threads, every peg tied to every other one
    for (const w of s.weapons) if (WEAPONS[w.id].kind === 'thread' && w.pegs && !s.over) {
      const evo = !!w.st.web, col = evo ? '255,226,150' : '222,236,255', HEAD = 5;
      l.lineWidth = 1;
      for (const [a, b] of threadLinks(w, w.st, s.stats.area)) {
        const ax = X(a.x), ay = Y(a.y), bx = X(b.x), by = Y(b.y);
        if (Math.max(ax, bx) < -4 || Math.min(ax, bx) > W + 4 || Math.max(ay, by) < -4 || Math.min(ay, by) > H + 12) continue;
        const fade = Math.min(1, a.life / 0.4, b.life / 0.4), rang = (w.tw[a.n + ':' + b.n] ?? -1e9) > s.t;
        l.strokeStyle = `rgba(20,16,32,${(0.24 * fade).toFixed(2)})`;
        l.beginPath(); l.moveTo(ax + 0.5, ay + 2.5); l.lineTo(bx + 0.5, by + 2.5); l.stroke();   // its shadow on the ground
        const on = (rang ? 0.45 : 0.8 + 0.15 * Math.sin(s.t * 3 + a.n)) * fade;
        l.strokeStyle = `rgba(${col},${(on * 0.3).toFixed(2)})`; l.lineWidth = s.stats.threadW ? 5 : 3;   // a soft sheen round it (wider for Пряха)
        l.beginPath(); l.moveTo(ax + 0.5, ay - HEAD + 0.5); l.lineTo(bx + 0.5, by - HEAD + 0.5); l.stroke();
        l.strokeStyle = `rgba(${col},${on.toFixed(2)})`; l.lineWidth = 1;
        l.beginPath(); l.moveTo(ax + 0.5, ay - HEAD + 0.5); l.lineTo(bx + 0.5, by - HEAD + 0.5); l.stroke();
        const q = (s.t * 0.7 + a.n * 0.37 + b.n * 0.11) % 1;   // a glint running along it
        l.fillStyle = `rgba(255,255,255,${(0.9 * fade).toFixed(2)})`;
        l.fillRect(Math.round(ax + (bx - ax) * q), Math.round(ay - HEAD + (by - ay) * q), 1, 1);
      }
      for (const p of w.pegs) {
        const k = Math.min(1, p.age / THREAD.rise), cx = X(p.x), cy = Y(p.y);
        if (cx < -10 || cy < -16 || cx > W + 10 || cy > H + 16) continue;
        const fade = Math.min(1, p.life / 0.4);
        if (k < 1) {   // in flight: from the hero's hand out to its spot, a low arc, turning over; its shadow slides under it
          const at = q => [X(p.x0 + (p.x - p.x0) * q), Y(p.y0 + (p.y - p.y0) * q) - Math.sin(q * Math.PI) * 14];
          const [x, y] = at(k), gy = Y(p.y0 + 6 + (p.y - p.y0 - 6) * k);
          pxEllipse(l, x, gy + 2, 2.5, 1, 'rgba(20,16,32,0.35)');
          for (let j = 1; j <= 4; j++) {   // a silver streak behind it along the arc
            const q = k - j * 0.08; if (q <= 0) break;
            const [tx, ty] = at(q);
            l.fillStyle = `rgba(${col},${(0.75 - j * 0.15).toFixed(2)})`; l.fillRect(Math.round(tx), Math.round(ty) - 7, j < 3 ? 2 : 1, 1);
          }
          spr(evo ? 'pegGold' : 'peg', 0, x, y - 3.5);
          continue;
        }
        pxEllipse(l, cx, cy + 2, 3, 1, 'rgba(40,30,24,0.45)');   // the earth it went into
        l.globalCompositeOperation = 'lighter';   // its ring glints; brighter as it bites
        glow(cx, cy - 8, p.age < THREAD.rise + 0.15 ? 9 : 5, `rgba(${col},A)`, (p.age < THREAD.rise + 0.15 ? 0.7 : 0.22 + 0.08 * Math.sin(s.t * 4 + p.n)) * fade);
        l.globalCompositeOperation = 'source-over';
        spr(evo ? 'pegGold' : 'peg', 0, cx, cy - 3.5 + Math.round((1 - fade) * 4), false, false, fade);
      }
    }

    // Звёздная поступь: a trail of twinkling stars on the ground behind the hero, the hurting area a faint pool under each
    // (pale blue; violet-white, wider and denser for the Млечный путь); they flare up on landing and dim out at the end
    for (const p of s.projectiles) {
      if (p.kind !== 'star' || p.life <= 0) continue;
      const cx = X(p.x), cy = Y(p.y);
      if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
      const age = p.maxLife - p.life, a = Math.min(1, p.life / 0.6), tw = 0.5 + 0.5 * Math.sin(s.t * 9 + p.seed * 40);
      l.globalCompositeOperation = 'lighter';
      glow(cx, cy, p.R * PPU * 0.9, p.gold ? 'rgba(170,120,255,A)' : 'rgba(110,180,255,A)', a * (0.26 + (age < 0.15 ? 0.3 : 0)));
      l.globalCompositeOperation = 'source-over';
      const k = (age < 0.12 ? 4 : tw > 0.7 ? 3 : 2) + (p.gold ? 1 : 0), ox = Math.round((p.seed - 0.5) * p.R * PPU * 0.8), x = Math.round(cx + ox), y = Math.round(cy);
      l.globalAlpha = a;
      l.fillStyle = p.gold ? '#c9a2ff' : '#8fd0ff';
      l.fillRect(x - k, y, 2 * k + 1, 1); l.fillRect(x, y - k, 1, 2 * k + 1);
      l.fillStyle = '#ffffff'; l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);   // a white heart to the star
      if (p.gold) { const x2 = Math.round(cx - ox * 0.7), y2 = y + (p.seed > 0.5 ? 3 : -3); l.fillStyle = tw > 0.5 ? '#ffffff' : '#e3d2ff'; l.fillRect(x2, y2, 1, 1); }   // the river is thicker with stars
      l.globalAlpha = 1;
    }

    // runes traced on the ground: drawn in over a moment (dim until armed), then they glow and pulse
    for (const p of s.projectiles) {
      if (p.kind !== 'rune') continue;
      const cx = X(p.x), cy = Y(p.y);
      if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
      const inK = Math.min(1, (p.maxLife - p.life) / 0.25), out = Math.min(1, p.life / 0.8), armed = p.arm <= 0;
      const blink = p.life < 2 ? 0.55 + 0.45 * Math.cos(p.life * 18) : 1;   // about to fade: it flickers
      const a = inK * out * blink, pulse = 0.5 + 0.5 * Math.sin(s.t * 5 + p.seed * 9), lit = p.fuse > 0;   // lit: a foe stepped on it
      l.globalCompositeOperation = 'lighter';
      glow(cx, cy, (p.gold ? 16 : 13) * (lit ? 1.4 : 1), p.gold ? 'rgba(255,196,80,A)' : 'rgba(160,100,255,A)',
        a * (lit ? 0.6 + 0.3 * Math.sin(s.t * 60) : armed ? 0.22 + 0.12 * pulse + (p.flash > 0 ? 0.4 : 0) : 0.08));
      l.globalCompositeOperation = 'source-over';
      spr(p.gold ? 'sigilMark' : 'runeMark', armed ? 1 + Math.floor(s.t * 8 + p.seed * 3) % 3 : 0, cx, cy, false, false, a);
      if (armed && p.lured > 0 && !lit) {   // Манящая руна: rings drawing in towards the glyph while it beckons someone
        const R = RUNE.lure.r * s.stats.area * (1 + (s.stats.runeLure || 0)) * PPU;
        l.strokeStyle = p.gold ? '#ffd27a' : '#b48cff'; l.lineWidth = 1;
        const q = (s.t * 0.9 + p.seed) % 1, r = R * (1 - q) * 0.7 + 6;
        l.globalAlpha = a * 0.4 * Math.sin(Math.PI * q);
        l.beginPath(); l.ellipse(cx, cy + 1, r, r * 0.5, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1;
      }
    }
    // ...and a beckoned foe trails motes of rune light that drift ahead of it, towards the rune
    {
      const lures = s.projectiles.filter(p => p.lured > 0 && p.life > 0 && (p.kind === 'idol' || (p.kind === 'rune' && p.arm <= 0 && p.charges > 0 && !(p.fuse > 0))));
      if (s.mirage && s.mirage.lured > 0) lures.push(s.mirage);   // Морок: lilac haze towards the double
      if (lures.length) for (const e of s.enemies) {
        if (e.dead || e.sleep) continue;
        const p = lureOf(s, e, ENEMIES[e.type], lures);
        if (!p) continue;
        const ex = X(e.x), ey = Y(e.y);
        if (ex < -20 || ey < -20 || ex > W + 20 || ey > H + 20) continue;
        const px = X(p.x), py = Y(p.y), ph = e.phase || 0;
        l.fillStyle = p === s.mirage ? (Math.floor(ph * 10) % 2 ? '#f3d8ff' : '#d39cff') : p.kind === 'idol' ? (p.gold ? '#ffd54a' : '#ff9a4a') : p.gold ? '#ffd27a' : '#c9a8ff';   // a beckoning idol: embers
        for (let k = 0; k < 3; k++) {
          const q = (s.t * 1.4 + k / 3 + ph) % 1;
          l.globalAlpha = 0.8 * Math.sin(Math.PI * q);
          l.fillRect(Math.round(ex + (px - ex) * q * 0.8), Math.round(ey + (py - ey) * q * 0.8 - 2), 2, 2);
        }
      }
      l.globalAlpha = 1;
    }

    // a guardian winding up a slam: the ring it will strike fills from the middle
    for (const e of s.enemies) {
      if (e.state !== 'slam') continue;
      const S = ENEMIES[e.type].slam, k = 1 - e.stateT / S.windup, R = S.r * PPU, cx = X(e.x), cy = Y(e.y) + 6;
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      l.fillStyle = `rgba(255,70,50,${(0.1 + 0.14 * k).toFixed(3)})`;
      l.beginPath(); l.ellipse(cx, cy, R * k, R * k * 0.7, 0, 0, Math.PI * 2); l.fill();
      l.strokeStyle = `rgba(255,90,70,${(0.35 + 0.5 * k).toFixed(3)})`; l.lineWidth = 2;
      l.setLineDash([5, 4]); l.lineDashOffset = -s.t * 20;
      l.beginPath(); l.ellipse(cx, cy, R, R * 0.7, 0, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]);
    }

    // Каторжник whirling his ball: a red ring on the ground where it will fly (faint while he winds up), a band as wide
    // as the ball, and a marker under the ball itself running round it
    for (const e of s.enemies) {
      const K = ENEMIES[e.type].chainBall;
      if (!K || (e.state !== 'wind' && e.state !== 'whirl')) continue;
      const R = K.R * PPU, cx = X(e.x), cy = Y(e.y) + 13;
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      const spin = e.state === 'whirl', k = spin ? 1 : Math.min(1, 1 - e.stateT / K.wind);
      l.strokeStyle = `rgba(255,70,50,${(0.06 + 0.12 * k).toFixed(3)})`; l.lineWidth = Math.round(K.ball * 2 * PPU);
      l.beginPath(); l.ellipse(cx, cy, R, R * K.sq, 0, 0, Math.PI * 2); l.stroke();
      l.strokeStyle = `rgba(255,90,70,${(0.3 + 0.55 * k).toFixed(3)})`; l.lineWidth = spin ? 2 : 1;
      l.setLineDash([5, 4]); l.lineDashOffset = -s.t * 30 * (e.whirlDir || 1);
      l.beginPath(); l.ellipse(cx, cy, R, R * K.sq, 0, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]);
    }

    // the Dusk Lord fading into the dark: a pool of shadow gathers where he will step out, beside the hero
    for (const e of s.enemies) {
      if (e.state !== 'fade' || !ENEMIES[e.type].lord) continue;
      const St = ENEMIES[e.type].lord.step, k = 1 - e.stateT / St.fade;
      const cx = X(h.x + Math.cos(e.stepA) * St.dist), cy = Y(h.y + Math.sin(e.stepA) * St.dist) + 10, R = (8 + 14 * k) * PPU / 1.7;
      l.globalCompositeOperation = 'lighter'; glow(cx, cy - 4, R + 10, 'rgba(150,90,230,A)', 0.15 + 0.2 * k); l.globalCompositeOperation = 'source-over';
      l.fillStyle = `rgba(20,6,40,${(0.25 + 0.45 * k).toFixed(3)})`;
      l.beginPath(); l.ellipse(cx, cy, R, R * 0.5, 0, 0, Math.PI * 2); l.fill();
      l.strokeStyle = `rgba(197,140,255,${(0.3 + 0.6 * k).toFixed(3)})`; l.lineWidth = 2;
      l.setLineDash([3, 3]); l.lineDashOffset = s.t * 18;
      l.beginPath(); l.ellipse(cx, cy, R + 3, (R + 3) * 0.5, 0, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]);
    }

    // the Dusk Lord aiming a rush: his lane reddens and chevrons run along it toward the far end
    for (const e of s.enemies) {
      if (e.state !== 'aim' || !ENEMIES[e.type].lord) continue;
      const Rr = ENEMIES[e.type].lord.rush, k = 1 - e.stateT / Rr.windup, half = (e.r + h.r) * PPU, len = Rr.len * PPU;
      l.save(); l.translate(X(e.x), Y(e.y) + 6); l.rotate(Math.atan2(e.cdy, e.cdx));
      l.fillStyle = `rgba(255,50,90,${(0.08 + 0.18 * k).toFixed(3)})`;
      l.fillRect(0, -half, len * Math.min(1, 0.35 + k * 1.3), half * 2);
      l.strokeStyle = `rgba(255,90,120,${(0.35 + 0.5 * k).toFixed(3)})`; l.lineWidth = 2;
      l.setLineDash([6, 4]); l.lineDashOffset = -s.t * 30;
      l.beginPath(); l.moveTo(0, -half); l.lineTo(len, -half); l.moveTo(0, half); l.lineTo(len, half); l.stroke();
      l.setLineDash([]);
      l.fillStyle = `rgba(255,150,170,${(0.3 + 0.5 * k).toFixed(3)})`;
      const step = 16, sh = (s.t * 60) % step;
      for (let x = sh; x < len - 6; x += step) {   // chevrons: two little steps of pixels pointing along the lane
        for (let j = 0; j < 5; j++) { l.fillRect(Math.round(x - j), -j - 1, 2, 2); l.fillRect(Math.round(x - j), j - 1, 2, 2); }
      }
      l.restore();
    }

    // Пустынный гриф hanging over its dive: a lane of shadowed sand from under it through where the hero is heading,
    // darker as the dive draws near, sand-coloured chevrons running along it
    for (const e of s.enemies) {
      if (e.dead || e.state !== 'aim' || !ENEMIES[e.type].dive) continue;
      const V = ENEMIES[e.type].dive, k = 1 - e.stateT / V.aim, half = (e.r + h.r) * PPU, len = e.diveLen * PPU;
      l.save(); l.translate(X(e.x), Y(e.y) + 6); l.rotate(Math.atan2(e.cdy, e.cdx));
      l.fillStyle = `rgba(60,24,10,${(0.1 + 0.22 * k).toFixed(3)})`;
      l.fillRect(0, -half, len * Math.min(1, 0.3 + k * 1.4), half * 2);
      l.strokeStyle = `rgba(255,170,80,${(0.35 + 0.5 * k).toFixed(3)})`; l.lineWidth = 2;
      l.setLineDash([5, 4]); l.lineDashOffset = -s.t * 30;
      l.beginPath(); l.moveTo(0, -half); l.lineTo(len, -half); l.moveTo(0, half); l.lineTo(len, half); l.stroke();
      l.setLineDash([]);
      l.fillStyle = `rgba(255,220,150,${(0.3 + 0.5 * k).toFixed(3)})`;
      const step = 14, sh = (s.t * 50) % step;
      for (let x = sh; x < len - 6; x += step) for (let j = 0; j < 4; j++) { l.fillRect(Math.round(x - j), -j - 1, 2, 2); l.fillRect(Math.round(x - j), j - 1, 2, 2); }
      l.restore();
    }

    // Мёртвый дозорный: his lantern throws a cone of warm light on the ground ahead, brighter as his eye fills on the hero,
    // red while he blows his horn; shuttered for a while after a call
    for (const e of s.enemies) {
      const Wt = !e.dead && ENEMIES[e.type].watch;
      if (!Wt || e.restT > 0 || e.state === 'leave' || !e.state || s.freezeT > 0) continue;
      const cx = X(e.x) + e.cdx * 4, cy = Y(e.y) + 6, len = Wt.len * PPU;
      if (cx < -len || cy < -len || cx > W + len || cy > H + len) continue;
      const k = e.state === 'horn' ? 1 : Math.min(1, (e.eye || 0) / Wt.spot), a0 = Math.atan2(e.cdy, e.cdx);
      const rgb = e.state === 'horn' ? '255,90,60' : k > 0.6 ? '255,170,90' : '255,214,120';
      const g = l.createRadialGradient(cx, cy, 2, cx, cy, len);
      g.addColorStop(0, `rgba(${rgb},${(0.2 + 0.2 * k).toFixed(3)})`); g.addColorStop(0.75, `rgba(${rgb},${(0.1 + 0.12 * k).toFixed(3)})`); g.addColorStop(1, `rgba(${rgb},0)`);
      l.globalCompositeOperation = 'lighter'; l.fillStyle = g;
      l.beginPath(); l.moveTo(cx, cy); l.arc(cx, cy, len, a0 - Wt.cone, a0 + Wt.cone); l.closePath(); l.fill();
      l.globalCompositeOperation = 'source-over';
      l.strokeStyle = `rgba(${rgb},${(0.3 + 0.5 * k).toFixed(3)})`; l.lineWidth = 1;   // its edges, so the light reads on pale stone
      l.setLineDash([3, 3]); l.lineDashOffset = -s.t * 12;
      l.beginPath();
      for (const sg of [-1, 1]) { l.moveTo(cx, cy); l.lineTo(cx + Math.cos(a0 + sg * Wt.cone) * len, cy + Math.sin(a0 + sg * Wt.cone) * len); }
      l.stroke(); l.setLineDash([]);
    }

    // Поющий лик: waking, the arc its song will sweep shows on the sand (and where the ray starts); singing, a golden ray turns
    // through it, rings of sound running out along it; the part already swept is safe again and no longer shown
    for (const e of s.enemies) {
      const F = !e.dead && ENEMIES[e.type].song;
      if (!F || (e.state !== 'wake' && e.state !== 'sing') || s.freezeT > 0) continue;
      const cx = X(e.x), cy = Y(e.y) + 4, len = F.len * PPU;
      if (cx < -len || cy < -len || cx > W + len || cy > H + len) continue;
      const end = e.ang0 + e.spin * F.sweep, wake = e.state === 'wake', k = wake ? 1 - e.stateT / F.wake : 1;
      const lo = Math.min(e.ang, end), hi = Math.max(e.ang, end);
      l.fillStyle = `rgba(140,60,10,${(0.06 + 0.1 * k).toFixed(3)})`;   // what is still to come: shaded, so it reads on pale sand
      l.beginPath(); l.moveTo(cx, cy); l.arc(cx, cy, len, lo, hi); l.closePath(); l.fill();
      l.strokeStyle = `rgba(150,60,10,${(0.45 + 0.35 * k).toFixed(3)})`; l.lineWidth = 1.5;
      l.setLineDash([3, 3]); l.lineDashOffset = -s.t * 10 * e.spin;
      l.beginPath(); l.arc(cx, cy, len, lo, hi); l.moveTo(cx, cy); l.lineTo(cx + Math.cos(end) * len, cy + Math.sin(end) * len); l.stroke(); l.setLineDash([]);
      if (wake) {   // where the song will begin: a line that brightens as it wakes (dark under it, so pale sand does not swallow it)
        l.strokeStyle = 'rgba(90,40,8,0.5)'; l.lineWidth = 4;
        l.beginPath(); l.moveTo(cx, cy); l.lineTo(cx + Math.cos(e.ang) * len, cy + Math.sin(e.ang) * len); l.stroke();
        l.strokeStyle = `rgba(255,240,170,${(0.3 + 0.6 * k * (0.75 + 0.25 * Math.sin(s.t * 24))).toFixed(3)})`; l.lineWidth = 2;
        l.beginPath(); l.moveTo(cx, cy); l.lineTo(cx + Math.cos(e.ang) * len, cy + Math.sin(e.ang) * len); l.stroke();
        continue;
      }
      const g = l.createRadialGradient(cx, cy, 2, cx, cy, len);   // the ray itself
      g.addColorStop(0, 'rgba(255,230,140,0.55)'); g.addColorStop(0.8, 'rgba(255,200,90,0.3)'); g.addColorStop(1, 'rgba(255,190,80,0)');
      l.globalCompositeOperation = 'lighter'; l.fillStyle = g;
      l.beginPath(); l.moveTo(cx, cy); l.arc(cx, cy, len, e.ang - F.w, e.ang + F.w); l.closePath(); l.fill();
      l.strokeStyle = 'rgba(255,240,180,0.55)'; l.lineWidth = 2;   // rings of sound running out along it
      for (let i = 0; i < 4; i++) {
        const r = (s.t * 120 + i * len / 4) % len;
        l.beginPath(); l.arc(cx, cy, r, e.ang - F.w * 0.9, e.ang + F.w * 0.9); l.stroke();
      }
      l.globalCompositeOperation = 'source-over';
    }

    // Пепельный червь about to burst out: the ash darkens under the mark, cracks run out from it and glow hotter
    for (const e of s.enemies) {
      if (e.dead || e.state !== 'warn' || !ENEMIES[e.type].burrow) continue;
      const B = ENEMIES[e.type].burrow, k = 1 - e.stateT / B.warn, R = B.r * PPU, cx = Math.round(X(e.wx)), cy = Math.round(Y(e.wy)) + 6;
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      l.fillStyle = `rgba(30,12,6,${(0.2 + 0.35 * k).toFixed(3)})`;
      l.beginPath(); l.ellipse(cx, cy, R * (0.5 + 0.5 * k), R * (0.5 + 0.5 * k) * 0.55, 0, 0, Math.PI * 2); l.fill();
      l.globalCompositeOperation = 'lighter'; glow(cx, cy, R * 0.8, 'rgba(255,110,30,A)', 0.12 + 0.35 * k * (0.8 + Math.sin(s.t * 30) * 0.2)); l.globalCompositeOperation = 'source-over';
      l.fillStyle = k > 0.7 ? '#ffe890' : '#ff7a24';
      for (let i = 0; i < 7; i++) {   // jagged cracks growing outward
        const a = i / 7 * Math.PI * 2 + e.id, len = R * Math.min(1, 0.3 + k);
        let px = cx, py = cy;
        for (let j = 0; j < len; j += 2) {
          px += Math.cos(a + Math.sin(j * 0.7 + i) * 0.6) * 2; py += Math.sin(a + Math.sin(j * 0.7 + i) * 0.6) * 1.1;
          l.fillRect(Math.round(px), Math.round(py), 1, 1);
        }
      }
    }

    // Костяной жрец calling up the dead: green runes turn on the ground where they will climb out, then it opens
    for (const e of s.enemies) {
      if (e.dead || e.state !== 'raise' || !e.runes) continue;
      const k = 1 - e.stateT / ENEMIES[e.type].raise.windup, rr = Math.round(9 - 2 * k);
      for (const r of e.runes) {
        const cx = Math.round(X(r.x)), cy = Math.round(Y(r.y)) + 6;
        if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
        l.globalCompositeOperation = 'lighter'; glow(cx, cy, 10 + k * 6, 'rgba(120,255,110,A)', 0.15 + 0.3 * k); l.globalCompositeOperation = 'source-over';
        if (k > 0.55) { l.fillStyle = `rgba(24,16,14,${((k - 0.55) * 1.8).toFixed(3)})`; l.beginPath(); l.ellipse(cx, cy, 6 * k, 3 * k, 0, 0, Math.PI * 2); l.fill(); }
        const c = `rgba(160,255,130,${(0.35 + 0.55 * k).toFixed(3)})`;
        l.strokeStyle = c; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.5, 0, 0, Math.PI * 2); l.stroke();
        l.fillStyle = c;
        for (let i = 0; i < 4; i++) {   // four glyphs creeping round the ring
          const a = s.t * 1.6 + i * Math.PI / 2;
          l.fillRect(Math.round(cx + Math.cos(a) * rr) - 1, Math.round(cy + Math.sin(a) * rr * 0.5) - 1, 2, 2);
        }
      }
    }

    // Корнехват's roots: root tips break the soil in a ring where the hero stood, then the roots shoot up and sink back
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'roots') continue;
      const R = z.r * PPU, cx = X(z.x), cy = Y(z.y);
      if (cx < -R - 20 || cy < -R - 30 || cx > W + R + 20 || cy > H + R + 20) continue;
      const k = Math.min(1, z.t / z.warn), up = z.t >= z.warn ? (z.t - z.warn) / (z.life - z.warn) : -1;
      const fade = up < 0 ? 1 : Math.max(0, 1 - Math.max(0, up - 0.5) * 2);
      l.globalAlpha = fade;
      l.fillStyle = `rgba(40,24,12,${(0.16 + 0.3 * k).toFixed(3)})`;
      l.beginPath(); l.ellipse(cx, cy, R, R * 0.6, 0, 0, Math.PI * 2); l.fill();
      if (up < 0) {   // the warning: a ring of tips pushing up, the soil cracking towards the middle
        l.strokeStyle = `rgba(214,160,96,${(0.25 + 0.55 * k).toFixed(3)})`; l.lineWidth = 1;
        l.setLineDash([3, 3]); l.lineDashOffset = -s.t * 10;
        l.beginPath(); l.ellipse(cx, cy, R, R * 0.6, 0, 0, Math.PI * 2); l.stroke();
        l.setLineDash([]);
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * 6.283 + z.seed * 3, tip = Math.round(1 + k * 3 + ((i * 5) % 3) * k), bx = Math.round(cx + Math.cos(a) * R), by = Math.round(cy + Math.sin(a) * R * 0.6);
          l.fillStyle = '#40261a'; l.fillRect(bx, by - tip, 2, tip);
          l.fillStyle = '#8c6040'; l.fillRect(bx, by - tip, 1, tip);
          if (i % 3 === 0) { l.fillStyle = '#5a4630'; l.fillRect(bx + (i % 2 ? 2 : -2), by + 1, 2, 1); }
        }
      } else rootArches(z, cx, cy, R, up, false);   // sprung: the far roots arch up behind whoever stands there
      l.globalAlpha = 1;
    }
    // Каменный страж's cracks: the split runs out from the blow, its lip glowing while the roots are still to come; behind
    // the front the roots burst up along it, lean this way and that, and sink back
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'rootline') continue;
      const STEP = 6, crack = Math.min(z.len, z.t * z.speed), n = Math.floor(crack / STEP);
      const ox = X(z.x), oy = Y(z.y), ex = X(z.x + z.dx * crack), ey = Y(z.y + z.dy * crack);
      if (Math.max(ox, ex) < -20 || Math.min(ox, ex) > W + 20 || Math.max(oy, ey) < -10 || Math.min(oy, ey) > H + 30 || n < 1) continue;
      const nx = -z.dy, ny = z.dx;
      const pt = j => { const d = j * STEP, w = j ? Math.sin(j * 2.3 + z.seed * 17) * 1.4 : 0; return [Math.round(X(z.x + z.dx * d + nx * w)), Math.round(Y(z.y + z.dy * d + ny * w))]; };
      l.globalAlpha = Math.max(0, Math.min(1, (z.life - z.t) / 0.35));
      const lit = z.t < z.warn + z.len / z.speed ? 0.35 + 0.35 * Math.abs(Math.sin(s.t * 9)) : 0.2;
      for (const [ink, lw, dy] of [['#1a1008', 3, 0], [`rgba(214,160,96,${lit.toFixed(3)})`, 1, 1.5]]) {
        l.strokeStyle = ink; l.lineWidth = lw; l.beginPath();
        for (let j = 0; j <= n; j++) { const [x, y] = pt(j); if (j) l.lineTo(x, y + dy); else l.moveTo(x, y + dy); }
        l.stroke();
      }
      for (let j = 1; j <= n; j++) {
        const u = (z.t - z.warn - j * STEP / z.speed) / z.up;
        if (u <= 0 || u >= 1) continue;
        const [bx, by] = pt(j), hgt = Math.round(Math.sin(Math.PI * Math.min(1, u * 1.4)) * (12 + (j % 3) * 4)), lean = (j % 2 ? 1 : -1) * hgt * 0.3;
        if (u < 0.25) { l.fillStyle = '#5a4630'; l.fillRect(bx - 3, by - 1, 2, 1); l.fillRect(bx + 2, by - 2, 2, 1); }   // soil thrown up
        for (const [pass, col] of [[1, '#1a1008'], [0, null]]) for (let k = 0; k < hgt; k++) {
          const q = k / Math.max(1, hgt), x = Math.round(bx + lean * q * q), y = by - k, w = q < 0.3 ? 4 : q < 0.6 ? 3 : q < 0.85 ? 2 : 1;
          l.fillStyle = col || (q < 0.4 ? '#40261a' : q < 0.75 ? '#64402a' : '#8c6040');
          l.fillRect(x - 1 - pass, y - pass, w + pass * 2, 1 + pass);
        }
        if (j % 4 === 0 && hgt > 6) { l.fillStyle = '#3a8a48'; l.fillRect(Math.round(bx + lean * 0.3) + 2, by - Math.round(hgt * 0.55), 2, 1); }   // a leaf on a root
      }
      l.globalAlpha = 1;
    }

    // Кикимора: puddles of thrown mire, and where a clump in flight will come down the ground darkens under a closing ring
    for (const z of s.hazards) if (!z.dead && z.kind === 'muck') muckPuddle(s, z, X, Y);
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'muckball') continue;
      const k = Math.min(1, z.t / z.life), R = z.r * PPU * 1.3, cx = X(z.x), cy = Y(z.y);
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      pxEllipse(l, cx, cy, R * (0.3 + 0.7 * k), R * (0.3 + 0.7 * k) * 0.62, `rgba(30,24,10,${(0.2 + 0.35 * k).toFixed(3)})`);
    }

    // Бобр-запрудник: under a standing dam a band of packed mud and sticks joins its stakes; while a beaver slaps his
    // tail, the stakes-to-be show as pale rings on the mire with a dashed line through them, firmer as they are about to rise
    if (s.mounds.length) damGround(s, X, Y);
    for (const e of s.enemies) if (!e.dead && e.state === 'slap' && e.dam) damShadow(s, e, X, Y);

    // Белка-шишкомёт: the ground darkens where a pine cone will come down, more as it nears
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'cone') continue;
      const k = Math.min(1, z.t / z.life), R = z.r * PPU, cx = X(z.x), cy = Y(z.y);
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      pxEllipse(l, cx, cy, R * (0.3 + 0.7 * k), R * (0.3 + 0.7 * k) * 0.62, `rgba(34,22,8,${(0.16 + 0.3 * k).toFixed(3)})`);
    }

    // Репейная элита: burrs lying where they fell
    for (const z of s.hazards) if (!z.dead && z.kind === 'burr' && z.lay) drawBurr(s, z, X, Y);

    // Глыба стража: the ground darkens where the boulder will come down, more as it nears
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'boulder') continue;
      const k = Math.min(1, z.t / z.life), R = z.r * PPU, cx = X(z.x), cy = Y(z.y);
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      pxEllipse(l, cx, cy, R * (0.3 + 0.7 * k), R * (0.3 + 0.7 * k) * 0.62, `rgba(24,16,10,${(0.2 + 0.38 * k).toFixed(3)})`);
    }

    // Огненный дождь: where a stone will land the ground darkens and a ring tightens to the mark
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'meteor') continue;
      const k = Math.min(1, z.t / z.life), R = z.r * PPU, cx = X(z.x), cy = Y(z.y);
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      l.fillStyle = `rgba(30,8,4,${(0.18 + 0.34 * k).toFixed(3)})`;
      l.beginPath(); l.ellipse(cx, cy, R * (0.35 + 0.65 * k), R * (0.35 + 0.65 * k) * 0.62, 0, 0, Math.PI * 2); l.fill();
      l.strokeStyle = `rgba(255,${Math.round(150 - 80 * k)},40,${(0.4 + 0.5 * k).toFixed(3)})`; l.lineWidth = 2;
      l.setLineDash([4, 3]); l.lineDashOffset = s.t * 24;
      l.beginPath(); l.ellipse(cx, cy, R, R * 0.62, 0, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]);
    }

    // Обвал: the floor darkens under the cracking roof, cracks run out from the middle, the shadow of the heap-to-be
    // spreads and the rim blinks faster and faster until the rock comes down
    if (s.cave) {
      const c = s.cave, C = CONFIG.cavein, k = Math.min(1, c.t / c.life), R = c.r * PPU, ry = R * C.squash, cx = X(c.x), cy = Y(c.y);
      if (cx > -R && cy > -ry && cx < W + R && cy < H + ry) {
        l.fillStyle = `rgba(8,4,16,${(0.22 + 0.36 * k).toFixed(3)})`;
        l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.fill();
        const mr = C.mound.r * PPU * (0.3 + 0.7 * k);
        l.fillStyle = `rgba(0,0,0,${(0.3 * k).toFixed(3)})`;
        l.beginPath(); l.ellipse(cx, cy, mr, mr * C.squash, 0, 0, Math.PI * 2); l.fill();
        l.fillStyle = '#05030a';
        for (let i = 0; i < 8; i++) {   // jagged cracks, longer as the roof gives way
          let a = i / 8 * 6.283 + c.seed * 9, x = cx, y = cy;
          const len = R * (0.3 + 0.6 * k) * (0.75 + 0.25 * ((i * 5) % 3) / 2);
          for (let d = 0; d < len; d++) {
            a += Math.sin(c.seed * 40 + i * 3 + d * 0.35) * 0.18;
            x += Math.cos(a); y += Math.sin(a) * C.squash;
            l.fillRect(Math.round(x), Math.round(y), 1, 1);
            if (d > 6 && d % 11 === 0) l.fillRect(Math.round(x + Math.sin(a) * 2), Math.round(y - Math.cos(a)), 1, 1);   // a hair crack off it
          }
        }
        const blink = 0.55 + 0.45 * Math.sin(c.t * (6 + k * 22));
        l.strokeStyle = `rgba(222,204,255,${((0.45 + 0.45 * k) * blink).toFixed(3)})`; l.lineWidth = 2;
        l.setLineDash([5, 4]); l.lineDashOffset = -s.t * 20;
        l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.stroke();
        l.setLineDash([]);
      }
    }

    if (s.gas.length) gasGround(s, X, Y);   // Гремучий газ: the clouds' haze on the floor
    if (s.geysers.length) geyserGround(s, X, Y);   // Гейзеры: the vents, wet ground round them, bubbling before they blow
    if (s.spring) springGround(s, X, Y);   // Горячий источник: the steaming pool in the snow
    if (s.vein) veinGround(s, X, Y);   // Самоцветная жила: the floor cracked round it, a violet seam glowing in the cracks
    if (s.shaft) shaftGround(s, X, Y);   // Старая штольня: the two mouths and the way between them
    if (s.chalk) chalkGround(s, X, Y);   // Обережный мел: the circle no foe steps over
    if (s.ropePairs) trapperRopes(s, X, Y);   // Снежные ловчие: the ropes of ice between the pairs, at hand height

    // Воронка: while the sand sings, grains start to circle and a shallow dip shows; once open, the sand runs down in
    // three spiral arms to a dark throat, quicker the deeper it goes; as it fills in, it all slows and fades
    if (s.funnel) {
      const f = s.funnel, C = CONFIG.funnel, R = C.r * PPU, cx = X(f.x), cy = Y(f.y);
      if (cx > -R && cy > -R && cx < W + R && cy < H + R) {
        const T = f.t - C.warn, open = T >= 0, k = open ? Math.max(0, Math.min(1, T / C.ramp, (C.dur - T) / C.fade)) : 0;
        const w = open ? Math.max(0, Math.min(1, (C.dur - T) / C.fade)) : f.t / C.warn;   // how much of it shows
        const spin = f.seed * 6.283 + (open ? 0.4 * C.warn + 2.6 * T : 0.4 * f.t * f.t / C.warn);   // circling faster once open
        for (let i = 6; i >= 1; i--) {   // the dip, darker towards the middle
          l.fillStyle = `rgba(74,44,16,${(0.06 * w + 0.05 * k).toFixed(3)})`;
          l.beginPath(); l.arc(cx, cy, R * i / 6 * (open ? 1 : 0.55 + 0.45 * w), 0, Math.PI * 2); l.fill();
        }
        for (let j = 0; j < 3; j++) for (let i = 4; i < 90; i++) {   // spiral arms of pale sand with a shadow beside them
          const q = i / 90, rr = R * (1 - q) * (open ? 1 : 0.6 + 0.4 * w), a = spin + j * 2.094 + q * 2.8;
          const x = Math.round(cx + Math.cos(a) * rr), y = Math.round(cy + Math.sin(a) * rr);
          l.fillStyle = `rgba(110,72,30,${(0.55 * w).toFixed(3)})`; l.fillRect(x + 1, y + 1, 2, 2);
          l.fillStyle = `rgba(244,220,160,${(0.7 * w).toFixed(3)})`; l.fillRect(x, y, 2, 2);
        }
        for (let g = 0; g < 22; g++) {   // grains riding the spiral down
          const u = (f.t * (open ? 0.55 : 0.12) + g / 22) % 1, rr = R * (open ? 1 - u : 0.8 + 0.1 * Math.sin(g)), a = spin * 1.3 + g * 2.39 + u * 4.5;
          l.fillStyle = g % 3 ? `rgba(250,232,180,${(0.8 * w).toFixed(3)})` : `rgba(122,86,52,${(0.8 * w).toFixed(3)})`;
          l.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr), 1, 1);
        }
        if (open) {   // the throat, with a pale lip
          const cr = C.core * PPU * (0.5 + 0.5 * w);
          l.fillStyle = `rgba(232,200,138,${(0.7 * w).toFixed(3)})`; l.beginPath(); l.arc(cx, cy, cr + 2, 0, Math.PI * 2); l.fill();
          l.fillStyle = `rgba(46,26,10,${(0.9 * w).toFixed(3)})`; l.beginPath(); l.arc(cx, cy + 1, cr, 0, Math.PI * 2); l.fill();
          l.fillStyle = `rgba(16,8,2,${(0.9 * w).toFixed(3)})`; l.beginPath(); l.arc(cx, cy + 2, cr * 0.55, 0, Math.PI * 2); l.fill();
        }
      }
    }

    // Ведьмин круг: pale mushrooms pop up in turn round a faint glade; standing in it lights them one by one from the top,
    // a thin line of light runs round as far as it has charged, spores drift up while the hero is inside. A woken ring's
    // mushrooms puff into spore clouds; one left alone blinks in its last seconds and sinks into the grass
    if (s.fairy) {
      const f = s.fairy, C = CONFIG.fairy, R = C.r * PPU, ry = R * C.flat, cx = X(f.x), cy = Y(f.y);
      if (cx > -R - 12 && cy > -ry - 16 && cx < W + R + 12 && cy < H + ry + 16) {
        const grow = Math.min(1, f.t / 0.7), endK = f.end ? Math.min(1, f.endT / C.wither) : 0, q = Math.min(1, f.charge / C.need);
        const h = s.hero, hx = (h.x - f.x) / C.r, hy = (h.y + CONFIG.bog.foot - f.y) / (C.r * C.flat), inside = !f.end && hx * hx + hy * hy < 1;
        const late = !f.end && f.t > C.life - 3, blink = late && Math.floor(f.t * 6) % 2 === 1;
        l.globalAlpha = (0.08 + 0.16 * q + (inside ? 0.05 : 0)) * grow * (1 - endK);   // the glade: a soft mint wash, brighter as it charges
        l.fillStyle = '#b8ffd0'; l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, Math.PI * 2); l.fill();
        l.globalAlpha = 1;
        if (q > 0 && !f.end) {   // how far round it has charged
          l.strokeStyle = 'rgba(214,255,190,0.85)'; l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy, R, ry, 0, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); l.stroke();
        }
        for (let i = 0; i < C.n; i++) {
          const a = -Math.PI / 2 + i / C.n * Math.PI * 2, mx = cx + Math.cos(a) * R, my = cy + Math.sin(a) * ry - 3;
          if (f.end === 'done') {   // a puff of spores where each mushroom stood
            const r = 2 + endK * 7;
            l.globalAlpha = 0.7 * (1 - endK); l.fillStyle = '#dcffe6';
            l.beginPath(); l.arc(mx, my - endK * 6, r, 0, Math.PI * 2); l.fill();
            l.globalAlpha = 1;
            continue;
          }
          const up = Math.max(0, Math.min(1, grow * 1.8 - i / C.n * 0.8)), lit = i < f.lit;
          if (up <= 0) continue;
          if (lit) { l.globalCompositeOperation = 'lighter'; glow(mx, my - 1, 7, 'rgba(150,255,170,A)', 0.45 * (1 - endK)); l.globalCompositeOperation = 'source-over'; }
          const sink = f.end === 'gone' ? endK * 6 : (1 - up) * 4;
          l.save(); l.beginPath(); l.rect(mx - 8, my - 12, 16, 17); l.clip();   // they rise out of the grass and sink back into it
          spr('fairyShroom', lit ? 0 : 1, mx, my + sink, i % 2 === 1, false, (blink ? 0.45 : 1) * (1 - endK * 0.6) * Math.min(1, up * 1.5));
          l.restore();
        }
        if (inside) for (let g = 0; g < 8; g++) {   // spores drifting up from the glade while the hero stands in it
          const u = (s.t * 0.7 + g / 8) % 1, a = f.seed * 9 + g * 2.4;
          l.fillStyle = `rgba(220,255,200,${(0.8 * (1 - u)).toFixed(3)})`;
          l.fillRect(Math.round(cx + Math.cos(a) * R * 0.7), Math.round(cy + Math.sin(a) * ry * 0.7 - u * 22), 1, 1);
        }
      }
    }

    if (s.watch) watchGround(s, X, Y);   // Сторожевой костёр: the warm circle round it and how long it has held
    if (s.pend) pendGround(s, X, Y);   // Маятник: its swing line and the blade's shadow
    if (s.sail) sailGround(s, X, Y);   // Песчаная ладья: where to step aboard
    if (s.plough) ploughGround(s, X, Y);   // Обережная борозда: the furrow, and where the plough waits
    if (s.lshade) longShade(s, X, Y);   // Долгая тень: the hero's shadow over the rye, and the walkers it holds
    if (s.sundew) dewGround(s, X, Y);   // Росянка: its reach, what it has eaten, whom it leans to
    if (s.rick) rickGround(s, X, Y);   // Скирда: the rye scorched round it while it burns
    if (s.bkh) bkhGround(s, X, Y);   // Бархан: the dune, its crest, the sand on its way down
    if (s.sman) smanGround(s, X, Y);   // Снеговик: the furrow behind the ball, the ring round it
    if (s.drake) drakeGround(s, X, Y);   // Драконье яйцо: its nest's ring, the dragon's shadow
    if (s.samovar) samGround(s, X, Y);   // Самовар: the cones round it, how far its steam goes
    if (s.dw) dwGround(s, X, Y);   // Сухостой: where it will fall, and the trunk lying there
    if (s.omens.includes('thick') && !s.over) thickGround(s, X, Y);   // В гуще: where the foes count, and how many do now
    if (inMortar(s) && !s.over) mortarRing(s, X, Y, false);   // Летучая ступа
    if (s.seine) seineGround(s, X, Y);   // Невод: its shadow, the far edge
    if (s.mirage) mirageGround(s, X, Y);   // Морок: the double's glow and its beckoning waves
    if (s.omens.includes('umbra') && !s.over) umbraShade(s, X, Y);   // Тень-спутница: the shade on the ground under the crowd
    if (s.cat) catGround(s, X, Y);   // Чёрная кошка: her paw prints
    if (s.comet && !s.over && !(s.shaft && s.shaft.ride)) cometTail(s, X, Y);   // Хвостатая звезда
    if (s.zodiac && !s.over) zodiacGround(s, X, Y);   // Созвездие: the threads between its stars
    if (s.fork && !s.over) forkGround(s, X, Y);   // Распутье: the three roads
    for (const w of s.waves) drawWave(s, w, X, Y);   // Коромысло: the wave of dead water
    if (s.thunder) thunderGround(s, X, Y);   // Сухая гроза: the bolt's mark, the running fire, the ash it leaves
    if (s.wisps) wispGround(s, X, Y);   // Болотные огни: the trail of gas behind the caught lights, the light's glow on the mire, the flame along the path

    // Разлом: the crack runs along its course and glows hotter as it is about to open; then a seam of lava, crusted at
    // its edges, bubbling, with embers rising off it; it narrows and darkens to a scar as it cools
    if (s.rift) {
      const r = s.rift, C = CONFIG.rift, P = r.pts.map(([x, y]) => [X(x), Y(y)]);
      const segL = [], tot = P.slice(1).reduce((n, p, i) => { const d = Math.hypot(p[0] - P[i][0], p[1] - P[i][1]); segL.push(d); return n + d; }, 0);
      const path = (upto, from) => {   // the line from the end it starts at, `upto` of its length
        const Q = from ? P.slice().reverse() : P, L = from ? segL.slice().reverse() : segL;
        l.beginPath(); l.moveTo(Q[0][0], Q[0][1]);
        let left = upto * tot, tip = Q[0];
        for (let i = 1; i < Q.length && left > 0; i++) {
          const k = Math.min(1, left / L[i - 1]); tip = [Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * k, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * k];
          l.lineTo(tip[0], tip[1]); left -= L[i - 1];
        }
        return tip;
      };
      l.lineCap = 'round'; l.lineJoin = 'round';
      if (r.t < C.warn) {
        const g = Math.min(1, r.t / C.grow), heat = Math.max(0, (r.t - C.grow) / (C.warn - C.grow)), fl = 0.55 + 0.45 * Math.sin(s.t * (10 + heat * 26));
        if (heat > 0) { l.strokeStyle = `rgba(255,96,32,${(0.1 + 0.16 * heat * fl).toFixed(3)})`; l.lineWidth = C.w * PPU * 2; path(1, 0); l.stroke(); }   // where the lava will reach
        l.strokeStyle = 'rgba(20,8,6,0.85)'; l.lineWidth = 3 + heat * 3; path(g, r.from); l.stroke();
        l.strokeStyle = `rgba(255,${Math.round(110 + 80 * heat)},40,${(0.45 + 0.5 * fl * Math.max(0.4, heat)).toFixed(3)})`; l.lineWidth = 1.5 + heat * 1.5;
        const tip = path(g, r.from); l.stroke();
        if (g < 1) for (let i = 0; i < 4; i++) {   // the running tip throws grit and sparks
          const a = s.t * 23 + i * 1.7, d = (Math.sin(a * 3.1) * 0.5 + 0.5) * 6;
          l.fillStyle = i % 2 ? '#ffc54a' : '#5a4a44'; l.fillRect(Math.round(tip[0] + Math.cos(a) * d), Math.round(tip[1] + Math.sin(a) * d - d * 0.6), 1, 1);
        }
        if (heat > 0) {   // heat shimmering up out of the whole crack before it opens
          l.globalCompositeOperation = 'lighter';
          for (let i = 0; i < P.length; i += 2) glow(P[i][0], P[i][1], 10 + 6 * heat, 'rgba(255,90,30,A)', 0.12 + 0.3 * heat * fl);
          l.globalCompositeOperation = 'source-over';
        }
      } else {
        const end = C.warn + C.open, open = r.t < end, cool = open ? 0 : Math.min(1, (r.t - end) / C.cool), w = C.w * PPU;
        const rise = Math.min(1, (r.t - C.warn) / 0.3), wide = (open ? rise : 1 - cool * 0.7);
        l.strokeStyle = open ? '#2a0f08' : `rgba(26,12,8,${(1 - cool * 0.6).toFixed(3)})`; l.lineWidth = w * 2 * wide; path(1, 0); l.stroke();   // the crust at its edges
        if (cool < 1) {
          const hot = 1 - cool, fl = 0.85 + 0.15 * Math.sin(s.t * 13);
          l.strokeStyle = `rgba(200,60,24,${hot.toFixed(3)})`; l.lineWidth = w * 1.4 * wide; path(1, 0); l.stroke();
          l.strokeStyle = `rgba(255,${Math.round(160 + 40 * fl)},74,${(hot * fl).toFixed(3)})`; l.lineWidth = Math.max(1, w * 0.6 * wide); path(1, 0); l.stroke();
          l.globalCompositeOperation = 'lighter';
          for (let i = 0; i < P.length; i++) glow(P[i][0], P[i][1], w * 2.4, 'rgba(255,110,40,A)', (open && r.t - C.warn < 0.35 ? 0.6 : 0.22) * hot);
          l.globalCompositeOperation = 'source-over';
          for (let i = 0; i < 24; i++) {   // bubbles popping on the lava and embers rising off it
            const seg = i % (P.length - 1), u = (Math.sin(i * 12.9898 + r.id * 7.1) * 43758.5453) % 1, k = u < 0 ? u + 1 : u;
            const bx = P[seg][0] + (P[seg + 1][0] - P[seg][0]) * k, by = P[seg][1] + (P[seg + 1][1] - P[seg][1]) * k;
            const ph = (s.t * (0.8 + k) + k * 5) % 1;
            if (i % 3) { l.fillStyle = `rgba(255,236,150,${(hot * (1 - ph)).toFixed(3)})`; l.fillRect(Math.round(bx + (k - 0.5) * w), Math.round(by), 1, 1); }
            else { l.fillStyle = `rgba(255,140,50,${(hot * (1 - ph)).toFixed(3)})`; l.fillRect(Math.round(bx + Math.sin(ph * 6 + i) * 3), Math.round(by - ph * 22), 1, 1); }
          }
        }
      }
      l.lineCap = 'butt'; l.lineJoin = 'miter';
    }

    // Лавина: below each crag the lee where the snow will part: a pale band down to where the wall stops, its edges
    // marching down while the slope rumbles; it fades once the wall has gone by
    if (s.aval) {
      const v = s.aval, A = CONFIG.avalanche, k = Math.min(1, v.t / A.warn), hw = Math.round(A.lee / 2 * PPU), yEnd = Math.round(Y(v.y1));
      const fade = v.wy === null ? 1 : Math.max(0, Math.min(1, (v.y1 - v.wy) / 60)), m = Math.floor(s.t * 24) % 8;
      for (const c of v.crags) {
        const cx = Math.round(X(c.x)), yA = Math.max(Math.round(Y(c.y)) + 2, -8), yB = Math.min(H + 8, yEnd);
        if (cx < -hw - 4 || cx > W + hw + 4 || yB <= yA) continue;
        l.fillStyle = `rgba(225,242,255,${(0.28 * k * fade).toFixed(3)})`; l.fillRect(cx - hw, yA, hw * 2, yB - yA);
        l.fillStyle = `rgba(255,255,255,${((0.45 + 0.35 * Math.sin(s.t * 9)) * k * fade).toFixed(3)})`;
        for (let y = yA - 8 + m; y < yB; y += 8) if (y >= yA) { l.fillRect(cx - hw, y, 1, 4); l.fillRect(cx + hw - 1, y, 1, 4); }
      }
    }

    // Сумеречное стадо: the lane the stags will take. While they gather, dust lines march along its edges,
    // arrows point the way and a dust cloud swells at the edge they come from; once they run, a dusty trail
    if (s.herd) {
      const g = s.herd, Hd = CONFIG.herd, cy = Math.round(Y(g.y)), hh = Math.round(Hd.half * PPU), dir = g.dir;
      if (cy > -hh - 20 && cy < H + hh + 20) {
        const k = g.deer ? 1 : Math.max(0, Math.min(1, 1 - (g.go - s.t) / Hd.warn)), blink = g.deer ? 0.55 : 0.8 + 0.2 * Math.sin(s.t * (8 + k * 14));
        l.fillStyle = `rgba(150,140,220,${(0.1 + 0.12 * k).toFixed(3)})`; l.fillRect(0, cy - hh, W, hh * 2);
        const march = Math.floor(s.t * 40) % 9;
        l.fillStyle = `rgba(232,224,255,${((0.5 + 0.4 * k) * blink).toFixed(3)})`;
        for (let x = -9; x < W + 9; x += 9) {   // dust lines marching the way the herd will run
          const xx = dir > 0 ? x + march : x - march;
          l.fillRect(xx, cy - hh, 5, 2); l.fillRect(xx, cy + hh - 2, 5, 2);
        }
        if (!g.deer) for (let x = -32; x < W + 32; x += 32) {   // pixel chevrons pointing the way
          const xx = Math.round(x + ((s.t * 60) % 32) * dir);
          for (let j = -3; j <= 3; j++) l.fillRect(xx + (3 - Math.abs(j)) * dir, cy + j, 2, 1);
        }
        const ex = dir > 0 ? 0 : W, grow = g.deer ? 1 : k;   // the cloud at the edge they come from
        for (let i = 0; i < 6; i++) {
          const r = (5 + (i % 3) * 3) * (0.5 + grow * 0.7), px = ex + dir * (Math.abs(Math.sin(i * 1.7 + s.t * 3)) * 14 * grow - 4), py = cy + (i / 5 - 0.5) * hh * 1.6;
          pxEllipse(l, px, py, r, r * 0.7, `rgba(200,190,235,${(0.18 + 0.2 * grow).toFixed(3)})`);
        }
      }
    }

    // charge lanes: telegraph where a winding-up enemy is about to dash
    for (const e of s.enemies) {
      if (e.state !== 'windup') continue;
      const C = ENEMIES[e.type].charge, k = 1 - e.stateT / C.windup;
      if (C.hop) continue;   // a toad's crouch is its own warning
      const len = C.speed * C.dash * PPU, ex = X(e.x), ey = Y(e.y) + 5;
      if (ex < -len || ey < -len || ex > W + len || ey > H + len) continue;
      l.fillStyle = `rgba(255,70,90,${0.18 + 0.4 * k})`;
      for (let d = 8; d < len; d += 5) {
        const sz = d < len * k + 8 ? 3 : 2;
        l.fillRect(Math.round(ex + e.cdx * d) - 1, Math.round(ey + e.cdy * d) - 1, sz, sz);
      }
    }

    // snowball lanes: while a yeti heaves, the lane the ball will roll down
    for (const e of s.enemies) {
      if (e.state !== 'heave') continue;
      const Rl = ENEMIES[e.type].roll, k = 1 - e.stateT / Rl.windup, len = Rl.lane * PPU, ex = X(e.x), ey = Y(e.y) + 5;
      if (ex < -len || ey < -len || ex > W + len || ey > H + len) continue;
      const half = Rl.r[1] * PPU * 0.8, nx = -e.cdy, ny = e.cdx;
      l.fillStyle = `rgba(255,70,90,${0.16 + 0.4 * k})`;
      for (let d = 10; d < len; d += 6) {
        const sz = d < len * k + 10 ? 3 : 2;
        for (const o of [-half, half]) l.fillRect(Math.round(ex + e.cdx * d + nx * o) - 1, Math.round(ey + e.cdy * d + ny * o) - 1, sz, sz);
        if (d % 12 === 10) l.fillRect(Math.round(ex + e.cdx * d) - 1, Math.round(ey + e.cdy * d) - 1, 2, 2);
      }
    }

    // Сохатый: while it lowers its antlers, the lane it will charge down, as wide as it is
    for (const e of s.enemies) {
      if (e.state !== 'tell' || !ENEMIES[e.type].elk) continue;
      const K = ENEMIES[e.type].elk, k = 1 - e.stateT / K.tell, len = K.speed * K.run * PPU, ex = X(e.x), ey = Y(e.y) + 5;
      if (ex < -len || ey < -len || ex > W + len || ey > H + len) continue;
      const half = e.r * PPU * 0.8, nx = -e.cdy, ny = e.cdx;
      l.fillStyle = `rgba(255,70,90,${0.16 + 0.4 * k})`;
      for (let d = 12; d < len; d += 6) {
        const sz = d < len * k + 12 ? 3 : 2;
        for (const o of [-half, half]) l.fillRect(Math.round(ex + e.cdx * d + nx * o) - 1, Math.round(ey + e.cdy * d + ny * o) - 1, sz, sz);
      }
    }

    // hook lines: while an angler's lure blazes, the line his hook will fly down
    for (const e of s.enemies) {
      if (e.state !== 'lure') continue;
      const K = ENEMIES[e.type].hook, k = 1 - e.stateT / K.windup, [lx, ly] = lureAt(e, K), ex = X(lx), ey = Y(ly), len = K.len * PPU;
      if (ex < -len || ey < -len || ex > W + len || ey > H + len) continue;
      l.fillStyle = `rgba(255,70,90,${0.2 + 0.45 * k})`;
      for (let d = 6; d < len; d += 5) l.fillRect(Math.round(ex + e.cdx * d) - 1, Math.round(ey + e.cdy * d) - 1, d < len * k + 6 ? 2 : 1, d < len * k + 6 ? 2 : 1);
    }

    // sting marks: where a rearing scorpion's tail will come down, a ring on the sand closing in as the strike nears
    for (const e of s.enemies) {
      if (e.state !== 'sting') continue;
      const K = ENEMIES[e.type].sting, k = 1 - e.stateT / K.windup, cx = X(e.stx), cy = Y(e.sty) + 4, R = K.r * PPU;
      if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
      pxEllipse(l, cx, cy, R * (0.25 + 0.75 * k), R * 0.55 * (0.25 + 0.75 * k), `rgba(255,70,90,${(0.08 + 0.16 * k).toFixed(3)})`);
      l.fillStyle = `rgba(255,70,90,${(0.3 + 0.45 * k).toFixed(3)})`;
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; l.fillRect(Math.round(cx + Math.cos(a) * R) - 1, Math.round(cy + Math.sin(a) * R * 0.55) - 1, 2, 2); }
    }

    // actors sorted by y
    let seenHero = null;
    const actors = s.enemies.map(e => ENEMIES[e.type].rides && (e.state === 'load' || e.state === 'off') ? { rugFlat: e, x: e.x, y: e.y - 16 } : e);   // Шальной ковёр spread on the ground: under those who hop on or off
    for (const p of s.props) if (!p.dead) actors.push(p);
    for (const c of s.charms) if (!c.dead) actors.push({ charmS: c, x: c.x, y: c.y });
    if (s.fork && !s.over) actors.push({ forkS: s.fork, x: s.fork.x, y: s.fork.y - CONFIG.bog.foot });
    if (s.vein) actors.push({ veinS: s.vein, x: s.vein.x, y: s.vein.y - 3 });   // Самоцветная жила
    if (s.sundew) { const k = s.sundew; actors.push({ dewS: k, x: k.x, y: k.y - CONFIG.bog.foot }, { dewH: k, x: k.x, y: 1e9 }); }   // Росянка: its leaves among the crowd, its head over it
    if (s.rick && s.rick.end !== 'gone') actors.push({ rickS: s.rick, x: s.rick.x, y: s.rick.y - CONFIG.bog.foot });   // Скирда
    if (s.drake && (s.drake.st === 'egg' || s.drake.st === 'lost' || s.drake.st === 'hatch')) actors.push({ eggS: s.drake, x: s.drake.x, y: s.drake.y - CONFIG.bog.foot });   // Драконье яйцо
    if (s.sman) actors.push({ smanS: s.sman, x: s.sman.x, y: s.sman.y - CONFIG.bog.foot });   // Снеговик
    for (const k of s.husks) actors.push({ huskS: k, x: k.x, y: k.y });   // Элита-матрёшка: her empty shells
    if (s.vanka) actors.push({ vankaS: s.vanka, x: s.vanka.x, y: s.vanka.y - CONFIG.bog.foot + 8 });   // Ванька-встанька
    if (s.samovar) actors.push({ samS: s.samovar, x: s.samovar.x, y: s.samovar.y - CONFIG.bog.foot });   // Самовар
    if (s.caravan) for (const c of s.caravan.camels) actors.push({ camelS: c, x: c.x, y: c.y - CONFIG.bog.foot });   // Призрачный караван
    for (const c of s.gyres) if (!c.dead && !c.hid && !c.gone) actors.push({ gyreS: c, x: c.x, y: c.y });
    for (const m of s.mounds) if (!m.trunk) actors.push({ mound: m, x: m.x, y: m.y });   // a fallen dead tree is drawn on the ground (dwGround)
    if (s.dw && s.dw.st !== 'log') actors.push({ dwS: s.dw, x: s.dw.x, y: s.dw.y - CONFIG.bog.foot });   // Сухостой
    for (let j = 0; j < s.stakes.length; j++) {   // Частокол: the stakes, and the rope between two standing side by side
      const k = s.stakes[j], n = s.stakes[j + 1];
      if (k.dead || k.t < 0) continue;
      actors.push({ stakeK: k, x: k.x, y: k.y - CONFIG.bog.foot });
      if (n && !n.dead && n.row === k.row && n.i === k.i + 1 && n.t >= STAKE.lag && k.t < k.life - STAKE.sink && n.t < n.life - STAKE.sink) actors.push({ stakeRope: k, next: n, x: k.x, y: Math.max(k.y, n.y) - CONFIG.bog.foot + 0.01 });
    }
    if (al) actors.push({ altarStone: true, x: al.x, y: al.y - 9 / PPU });
    if (s.trader) actors.push({ peddler: s.trader, x: s.trader.x, y: s.trader.y - 2 / PPU });
    if (s.captive) actors.push({ captive: s.captive, x: s.captive.x, y: s.captive.y });
    for (const row of s.salRows) for (const p of row.pts) if (p.t < 0) actors.push({ salS: p, x: p.x, y: p.y });   // Потешные огни: those that stand yet
    if (s.sword && !s.over) {   // Меч-кладенец: behind him when it points up, else over those it reaches across
      const W = s.sword, sn = Math.sin(W.a), own = W.st === 'up' || W.st === 'hold';
      if (!own || !(h.fly || (s.shaft && s.shaft.ride))) actors.push({ swordS: W, x: W.x, y: own ? (sn < -0.15 ? h.y - 0.01 : h.y + 1 + Math.max(0, sn) * W.len) : W.st === 'fly' ? W.y + W.len * 0.4 : W.y });
    }
    if (s.seine) actors.push({ seineS: s.seine, x: s.seine.x, y: s.seine.st === 'cast' ? 1e9 : s.seine.y + s.seine.r * CONFIG.props.seine.squash + 3 });   // Невод: over those it holds
    if (s.mirage) actors.push({ mirageD: s.mirage, x: s.mirage.x, y: s.mirage.y });
    if (s.belt && s.belt.st === 'lie') actors.push({ beltS: s.belt, x: s.belt.x, y: s.belt.y });   // «Дырявый пояс»
    if (s.watch) actors.push({ watchF: s.watch, x: s.watch.x, y: s.watch.y - 2 / PPU });
    if (s.sail && !s.sail.ride && s.sail.end !== 'wreck') actors.push({ sailB: s.sail, x: s.sail.x, y: s.sail.y - CONFIG.bog.foot });
    for (const m of s.helms) if (m.st !== 'lie') actors.push({ helmF: m, x: m.x, y: m.y - CONFIG.bog.foot });
    if (s.mill) actors.push({ millS: s.mill, x: s.mill.x, y: s.mill.y - CONFIG.bog.foot });
    if (s.plough && s.plough.end !== 'dust') actors.push({ ploughP: s.plough, x: s.plough.x, y: s.plough.y - CONFIG.bog.foot });
    if (s.pend) { const q = pendPose(s, s.pend); actors.push({ pendB: s.pend, x: q.x, y: q.y - CONFIG.bog.foot + 0.02 }); }
    if (s.wisps && !s.wisps.flare) { const p = wispPos(s.wisps); actors.push({ wispL: s.wisps, x: p.x, y: p.y - CONFIG.bog.foot }); }
    for (const q of s.quilts) {   // Лоскутница's quilts: lying, under all who walk over them; in the air, over all but her
      const Q = CONFIG.hero.quilt, on = Math.abs(h.x - q.x) < Q.hw + 12 && Math.abs(h.y - q.y) < Q.hh + 16;
      actors.push({ quilt: q, x: q.x, y: q.t >= Q.fly ? q.y - Q.hh : on ? h.y - 0.1 : 1e9 });
    }
    if (s.glasses.length && !s.over) for (const p of s.glasses) actors.push({ glass: p, x: p.x, y: p.y });   // Зеркальщица's mirrors
    if (s.hatT > 0 && !s.over) actors.push({ hatS: true, x: s.hatX, y: s.hatY });   // Шапка-невидимка: his likeness where they last saw him
    for (const w of s.weapons) if (w.pets && WEAPONS[w.id].kind === 'familiar') for (const p of w.pets) actors.push({ pet: p, moon: w.id === 'moonpack', x: p.x, y: p.y });
    if (s.herd && s.herd.deer) for (const d of s.herd.deer) actors.push({ stag: d, x: d.x, y: d.y });
    if (s.aval) s.aval.crags.forEach((c, i) => actors.push({ crag: c, i, x: c.x, y: c.y }));
    if (s.heel) actors.push({ heel: s.heel, x: s.heel.x, y: s.heel.y - 0.01 });
    for (const w of s.weapons) if (w.sweep && WEAPONS[w.id].kind === 'broom' && !s.over) for (let i = 0; i < w.sweep.n; i++) actors.push({ besom: true, w, i, x: h.x, y: h.y + Math.sin(w.sweep.a0 + w.sweep.dir * (w.sweep.a + i * Math.PI * 2 / w.sweep.n)) * w.sweep.R * 0.7 });   // Помело, sorted by its twigs
    for (const w of s.weapons) if (w.balls && WEAPONS[w.id].kind === 'flail' && !s.over) w.balls.forEach((b, i) => actors.push({ ball: b, w, i, x: b.x, y: b.y }));   // just behind the hero when they stand on one spot
    for (const p of s.projectiles) if (p.kind === 'idol' && p.life > 0) actors.push({ idol: p, x: p.x, y: p.y });
    for (const r of s.rugs) actors.push({ rugS: r, x: r.x, y: r.y - CONFIG.bog.foot - 5 });   // Шальной ковёр, tame
    const aloft = inMortar(s) && !s.over, onRug = h.fly && h.fly.rug && !s.over;   // Летучая ступа (or on Шальной ковёр): he flies over everyone's heads
    actors.push(aloft || onRug ? { flyer: true, x: h.x, y: 1e9 } : h);
    const frozen = s.freezeT > 0, propSpr = G.look.prop || 'lantern', lampsOn = s.omens.includes('lamps');   // Свет фонарей: lanterns marked
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) {
      if (a === h || a.flyer) {
        if (s.shaft && s.shaft.ride) continue;   // Старая штольня: underground (the mound is drawn with the floor)
        const fq = onRug ? (s.t - h.fly.t0) / h.fly.air : 0;   // on the carpet: up at once, level, down at the end
        const fly = onRug ? 0.95 * Math.min(1, fq * 5, (1 - fq) * 5) + 0.05 * Math.sin(s.t * 6) : h.fly && !h.fly.mortar ? Math.sin(Math.PI * Math.min(1, (s.t - h.fly.t0) / h.fly.air)) : 0;   // Гейзеры: thrown up over the crowd
        const foxK = (s.t - s.foxAt) / 0.24, hop = foxK >= 0 && foxK < 1 ? Math.round(Math.sin(foxK * Math.PI) * 7) * s.foxSide : 0;   // Лисий хвост: a whisk aside
        const sx = X(h.x) + hop, sy = Y(h.y) - Math.round(fly * 30) - (aloft ? heroUp(s) : 0), sail = s.sail && s.sail.ride && !s.sail.end ? s.sail : null;
        if (aloft) { mortarRing(s, X, Y, true); mortarTub(s, sx, sy, false); }
        else if (onRug) rugFlight(s, sx, sy, Y(h.y));
        else if (h.fly && !h.fly.mortar) {   // his shadow stays on the ground, smaller the higher he is; steam streams off his feet (Элита-подменыш: sparks of his thread)
          const w = s.swap, wl = w ? Math.hypot(w.x1 - w.x0, w.y1 - w.y0) || 1 : 1, bx = w ? (w.x1 - w.x0) / wl : h.dashX, by = w ? (w.y1 - w.y0) / wl : h.dashY;
          shadow(sx, Y(h.y) + 12, Math.round(12 - fly * 6));
          for (let i = 0; i < 4; i++) {
            const q = (s.t * 5 + i / 4) % 1;
            l.globalAlpha = 0.55 * (1 - q); l.fillStyle = i % 2 ? w ? SWAP_HUE[0] : '#dfeef4' : '#ffffff';
            l.fillRect(Math.round(sx - bx * q * 14 + (i - 1.5) * 2), Math.round(sy + 12 - by * q * 10 + q * 6), 2, 2);
          }
          l.globalAlpha = 1;
        } else if (sail) {   // Песчаная ладья: he stands at the bow of the yacht, the sail full behind him (two frames as it flaps)
          const fl = h.facing < 0, bx = sx + (fl ? 9 : -9);
          shadow(bx, sy + 23, 36);
          spr('sailBoat', 1 + Math.floor(s.t * 7) % 2, bx, sy + 4, fl);
        } else shadow(sx, sy + 12, 12);
        if (s.over && (!s.won || s.endless)) {   // fallen hero: struck down, he is drawn last, over the foes and the dark (see fallenHero)
          if (!(h.hp <= 0)) fallenHero(s, sx, sy, 1);
          continue;
        }
        if (h.tumT > 0) {   // «Спящий великан»: knocked off his feet, he rolls along with them
          const im = SP[heroSprite(s)][4];
          l.save(); l.translate(sx, sy + 3 - Math.round(Math.abs(Math.sin(h.tumA)) * 4)); l.rotate(Math.round(h.tumA / Math.PI * 4) * Math.PI / 4); l.drawImage(h.facing < 0 ? im.f : im.n, -Math.floor(im.w / 2), -Math.floor(im.h / 2)); l.restore();
          rollDust(s, sx, sy + 12, 0);
          continue;
        }
        for (const f of s.fx) if (f.type === 'dashGhost') {   // Рывок: fading copies left along the way, tinted like the night air
          spr(heroSprite(s), 1, X(f.x), Y(f.y), f.flip, false, 0.5 * (1 - f.t / f.life));
        }
        const blink = h.iframes > 0 && !(h.dashT > 0) && !aloft && !s.swap && !(s.t - s.foxAt < CONFIG.hero.fox.iframes) && Math.floor(s.t * 20) % 2 === 0;   // a dodge is no wound: no blinking
        if (s.foxT > 0) {   // Лисий хвост: off at a run after a dodge, orange fox-fire streaming back off the feet
          const k = Math.min(1, s.foxT / 0.3), dx = h.moving ? -h.facing : -s.foxSide;
          l.globalCompositeOperation = 'lighter';
          glow(sx, sy + 8, 12, 'rgba(255,150,60,A)', 0.3 * k);
          l.globalCompositeOperation = 'source-over';
          for (let i = 0; i < 6; i++) {
            const q = (s.t * 3.5 + i / 6) % 1, x = Math.round(sx + dx * (4 + q * 14)), y = Math.round(sy + 3 + (i % 3) * 3 - q * 3);
            l.globalAlpha = 0.9 * (1 - q) * k; l.fillStyle = i % 2 ? '#ff9a3a' : '#ffd08a';
            l.fillRect(dx > 0 ? x : x - 3, y, 4, 1); l.fillStyle = '#fff2d8'; l.fillRect(dx > 0 ? x : x + 3, y, 1, 1);
          }
          l.globalAlpha = 1;
        }
        const fr = h.moving && !sail && !aloft && !onRug ? Math.floor(s.t * 9) % 4 : 4 + Math.floor(s.t * 1.6) % 2;   // aboard he stands
        if (!sail && !aloft) rushWind(s, sx, sy, h);
        wardBerries(s, X, Y, true);
        poiseRing(s, sx, sy, true);
        if (s.yearSeason >= 0 && !s.over) yearWheel(s, sx, sy);   // Колесо года at his feet
        const veil = hatVeil(s);   // Шапка-невидимка: he and all he wears go out of sight
        if (!blink && pouchOn(s) && veil < 0.5) heroPouch(s, sx, sy, h.facing < 0, fr);   // «Тяжёлая сума» on his back
        if (!blink && veil < 0.5) heroDoll(s, sx, sy, h);   // Восковая кукла at his back shoulder
        if (veil > 0) spr(heroSprite(s), fr, sx, sy, h.facing < 0, false, 1 - 0.8 * veil);
        else if (!blink) spr(heroSprite(s), fr, sx, sy, h.facing < 0, h.hurt > 0);
        if (s.stats.quilt > 0 && s.scraps > 0 && !blink && !(veil > 0)) spr('quiltPile', quiltPile(s), sx + (h.facing < 0 ? 7 : -7), sy + 2 + (h.moving ? fr % 2 : 0), h.facing < 0, s.scraps >= CONFIG.hero.quilt.need && Math.sin(s.t * 12) > 0.6);   // Лоскутница's scraps
        if (aloft) mortarTub(s, sx, sy, true);
        if (veil < 0.5) heroCrown(s, sx, sy);
        if (s.salute && veil < 0.5 && !blink && !h.fly) saluteBack(s, sx, sy);   // Потешные огни
        if (s.stats.yoke > 0 && veil < 0.5 && !blink) heroYoke(s, sx, sy, fr);   // Коромысло
        poiseRing(s, sx, sy, false);
        wardBerries(s, X, Y, false);
        if (s.stats.grace > 0 && h.iframes > 0 && !(h.dashT > 0) && !aloft) {   // Медный колокольчик: a gold ring holds round the hero while he can't be hurt
          const k = Math.min(1, h.iframes / (CONFIG.hero.iframes + s.stats.grace)), R = 10 + (1 - k) * 5;
          l.globalAlpha = 0.2 + 0.5 * k; l.strokeStyle = '#ffd27a'; l.lineWidth = 1;
          l.beginPath(); l.ellipse(sx, sy + 1, R, R * 0.92, 0, 0, Math.PI * 2); l.stroke();
          l.fillStyle = '#fff3b8'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + s.t * 3; l.fillRect(Math.round(sx + Math.cos(a) * R), Math.round(sy + 1 + Math.sin(a) * R * 0.92), 1, 1); }
          l.globalAlpha = 1;
        }
        if (h.snareT > 0 && !s.traps.some(k => k.hero && !k.open && !k.dead)) {   // held by roots: they coil round the legs, a twitch now and then as the hero strains (an old trap shows itself)
          const tw = Math.floor(s.t * 8) % 4 === 0 ? 1 : 0;
          for (let i = 0; i < 4; i++) {
            const y0 = sy + 12 - i * 2.5, w = 7 - i * 0.5;
            l.fillStyle = i % 2 ? '#64402a' : '#40261a';
            for (let j = 0; j < 9; j++) { const q = j / 8; l.fillRect(Math.round(sx - w + q * w * 2 + tw), Math.round(y0 - Math.sin(q * Math.PI) * 1.5 + (i % 2 ? q * 2 : -q * 2)), 2, 1); }
          }
          l.fillStyle = '#8c6040'; l.fillRect(sx - 8, sy + 8, 1, 4); l.fillRect(sx + 7, sy + 7, 1, 5); l.fillRect(sx - 2, sy + 5, 1, 2);
          l.fillStyle = '#3a8a48'; l.fillRect(sx + 7, sy + 6, 2, 1);
        }
        if (s.forkMight > 0) {   // Распутье, the sword's road: a red heat about him, embers whirling up; it fades out in the last three seconds
          const k = Math.min(1, s.forkMight / 3) * (s.forkMight < 3 && Math.floor(s.t * 6) % 2 ? 0.5 : 1);
          l.globalCompositeOperation = 'lighter'; glow(sx, sy + 2, 15, 'rgba(255,90,60,A)', (0.34 + 0.07 * Math.sin(s.t * 7)) * k); l.globalCompositeOperation = 'source-over';
          for (let i = 0; i < 5; i++) { const q = (s.t * 1.1 + i / 5) % 1, an = q * 5 + i * 1.26; l.globalAlpha = (1 - q) * k; l.fillStyle = i % 2 ? '#ffb060' : '#ff6a4a'; l.fillRect(Math.round(sx + Math.cos(an) * (9 - q * 4)), Math.round(sy + 9 - q * 24), 1, 2); }
          l.globalAlpha = 1;
        } else if (s.forkWeak > 0) {   // the heart's road: green leaves of light sink about him while his arm is weak
          const k = Math.min(1, s.forkWeak / 2);
          for (let i = 0; i < 4; i++) { const q = (s.t * 0.7 + i / 4) % 1; l.globalAlpha = Math.sin(q * Math.PI) * 0.9 * k; l.fillStyle = i % 2 ? '#8af0a0' : '#4ab866'; const px = Math.round(sx - 8 + i * 5 + Math.sin(q * 6 + i) * 2), py = Math.round(sy - 10 + q * 20); l.fillRect(px, py, 2, 1); l.fillRect(px + (i & 1), py + 1, 1, 1); }
          l.globalAlpha = 1;
        }
        for (const k of s.traps) if (k.hero && !k.open && !k.dead) spr('trap', 3, X(k.x), Y(k.y) - 2);   // «Забытые капканы»: the old jaws shut on his leg, over his feet
        if (s.placeLeft > 0) {   // Место силы: a golden glow about him, sparks rising off him; out of the circle it dims as the gold wears off
          const k = Math.min(1, s.placeLeft / CONFIG.omen.place.linger * 1.5);
          l.globalCompositeOperation = 'lighter'; glow(sx, sy + 2, 14, 'rgba(255,214,110,A)', (0.28 + 0.06 * Math.sin(s.t * 5)) * k); l.globalCompositeOperation = 'source-over';
          for (let i = 0; i < 3; i++) { const q = (s.t * 1.2 + i / 3) % 1; l.globalAlpha = (1 - q) * k; l.fillStyle = '#fff2b0'; l.fillRect(Math.round(sx - 5 + i * 5 + Math.sin(q * 6 + i) * 1.5), Math.round(sy + 8 - q * 20), 1, 2); }
          l.globalAlpha = 1;
        }
        if (s.ropeT > 0) {   // Снежные ловчие: loops of the ice rope round his legs, frost glinting; they loosen in the last half second
          const k = Math.min(1, s.ropeT / 0.5);
          l.globalAlpha = k;
          for (let i = 0; i < 3; i++) {
            const y0 = sy + 11 - i * 2.5, w = 7 - i;
            l.strokeStyle = 'rgba(16,30,52,0.8)'; l.lineWidth = 2;
            l.beginPath(); l.ellipse(sx, y0, w, 1.6, 0.15 * (i - 1), 0, Math.PI * 2); l.stroke();
            l.strokeStyle = i % 2 ? '#bfe6ff' : '#e8f8ff'; l.lineWidth = 1;
            l.beginPath(); l.ellipse(sx, y0, w, 1.6, 0.15 * (i - 1), 0, Math.PI * 2); l.stroke();
          }
          l.fillStyle = '#ffffff'; const g = Math.floor(s.t * 8) % 4;
          l.fillRect(Math.round(sx - 5 + g * 3), Math.round(sy + 9), 1, 1);
          l.globalAlpha = 1;
        }
        drawHammer(X, Y, s, h, sx, sy);
        if (h.wade && !blink) {   // knee-deep in the mire: water over the feet, rings when walking
          pxEllipse(l, sx, sy + 11, 8, 2.5, '#1b382f');
          l.fillStyle = '#3f6e5e'; l.fillRect(sx - 6, sy + 10, 4, 1); l.fillRect(sx + 2, sy + 12, 3, 1);
          if (h.moving) {
            const k = (s.t * 2.5) % 1;
            l.strokeStyle = `rgba(150,200,180,${(0.6 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
            l.beginPath(); l.ellipse(sx, sy + 11, 8 + k * 8, (8 + k * 8) * 0.35, 0, 0, Math.PI * 2); l.stroke();
          }
        }
        if (h.chillT > 0) {   // frosted feet while sliding on ice
          glow(sx, sy + 10, 12, 'rgba(150,210,255,A)', 0.5);
          l.fillStyle = '#e6f6ff';
          for (let k = 0; k < 3; k++) l.fillRect(Math.round(sx - 6 + ((s.t * 20 + k * 5) % 12)), Math.round(sy + 6 + ((k * 7 + Math.floor(s.t * 8)) % 6)), 1, 1);
        }
        if (s.drumT > 0 && !blink) {   // Боевой барабан: a warm beat rings out from the hero's feet, fading in its last second
          const k = Math.min(1, s.drumT), q = (s.t % DRUM_BEAT) / DRUM_BEAT, rr = 6 + q * 12;
          glow(sx, sy + 6, 18, 'rgba(255,140,60,A)', (0.3 + 0.35 * (1 - q)) * k);
          l.strokeStyle = `rgba(255,190,90,${(0.95 * (1 - q) * k).toFixed(2)})`; l.lineWidth = 1;
          l.beginPath(); l.ellipse(sx, sy + 11, rr, rr * 0.35, 0, 0, Math.PI * 2); l.stroke();
        }
        if (s.lullOn && !blink) {   // Затишье: a still pool of pale light at the hero's feet, a few motes rising slowly
          glow(sx, sy + 8, 16, 'rgba(160,200,255,A)', 0.28);
          l.strokeStyle = `rgba(190,220,255,${(0.55 + 0.25 * Math.sin(s.t * 3)).toFixed(2)})`; l.lineWidth = 1;
          l.beginPath(); l.ellipse(sx, sy + 11, 10, 3.5, 0, 0, Math.PI * 2); l.stroke();
          l.fillStyle = '#e8f2ff';
          for (let k = 0; k < 3; k++) { const t = (s.t * 0.6 + k / 3) % 1; l.globalAlpha = 1 - t; l.fillRect(Math.round(sx - 7 + k * 7), Math.round(sy + 8 - t * 16), 1, 1); }
          l.globalAlpha = 1;
        }
        if (s.beastOn && !blink) {   // Загнанный зверь: a crimson glow at his feet throbs like a racing heart, each beat sends a ring out, red sparks fly up off him
          const q = s.t % 0.7, beat = opt.flash ? Math.min(1, Math.exp(-q / 0.09) + (q > 0.16 ? 0.6 * Math.exp(-(q - 0.16) / 0.09) : 0)) : 0.4;
          l.globalCompositeOperation = 'lighter';
          glow(sx, sy + 4, 22, 'rgba(255,40,40,A)', 0.22 + 0.3 * beat);
          l.globalCompositeOperation = 'source-over';
          l.strokeStyle = `rgba(255,70,60,${(0.5 + 0.45 * beat).toFixed(2)})`; l.lineWidth = 1;
          l.beginPath(); l.ellipse(sx, sy + 11, 10 + 2 * beat, 3.6 + beat * 0.7, 0, 0, Math.PI * 2); l.stroke();
          if (opt.flash && q < 0.45) {   // the beat's ring runs out over the ground and fades
            const k = q / 0.45;
            l.strokeStyle = `rgba(255,110,90,${(0.75 * (1 - k)).toFixed(2)})`;
            l.beginPath(); l.ellipse(sx, sy + 11, 11 + k * 14, 3.9 + k * 5, 0, 0, Math.PI * 2); l.stroke();
          }
          for (let k = 0; k < 6; k++) {
            const t = (s.t * 1.4 + k / 6) % 1, side = k % 2 ? 1 : -1;
            l.globalAlpha = 1 - t * t; l.fillStyle = t < 0.35 ? '#ffd0b0' : '#ff4a3a';
            l.fillRect(Math.round(sx + side * (4 + (k % 3) * 2) + side * t * 4), Math.round(sy - 2 - t * 16), 1, 2);
          }
          l.globalAlpha = 1;
        }
        if (s.heelWarn && s.heel && !blink) {   // «Тень по пятам»: he has stood too long, his shadow is nearly on him; a cold ring closes in
          const W2 = CONFIG.heels.warn, k = Math.max(0, Math.min(1, (s.stillT - (heelLag(s) - W2)) / W2)), R = 22 - 12 * k;
          pxEllipse(l, sx, sy + 11, R, R * 0.36, `rgba(20,10,40,${(0.18 + 0.3 * k).toFixed(2)})`);
          l.lineWidth = 1;
          for (const [o, c] of [[0, '196,180,255'], [1.5, '110,90,220']]) {
            l.strokeStyle = `rgba(${c},${(0.55 + 0.45 * k).toFixed(2)})`;
            l.beginPath(); l.ellipse(sx, sy + 11, R + o, (R + o) * 0.36, 0, 0, Math.PI * 2); l.stroke();
          }
          l.fillStyle = '#efeaff';
          for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + s.t * 2; l.fillRect(Math.round(sx + Math.cos(a) * R), Math.round(sy + 11 + Math.sin(a) * R * 0.36) - 1, 1, 2); }
        }
        if (s.numbT > 0 && !blink) {   // Ледяная ворожея: numb hands: a pale ring at his feet runs down with the time left, ice glints round him
          const k = Math.min(1, s.numbT / ENEMIES.frostwitch.numb.t), fade = Math.min(1, s.numbT / 0.5);
          l.strokeStyle = `rgba(20,40,70,${(0.45 * fade).toFixed(2)})`; l.lineWidth = 3;
          l.beginPath(); l.ellipse(sx, sy + 11, 13, 4.7, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); l.stroke();
          l.strokeStyle = `rgba(190,235,255,${(0.9 * fade).toFixed(2)})`; l.lineWidth = 1;
          l.beginPath(); l.ellipse(sx, sy + 11, 13, 4.7, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); l.stroke();
          for (let i = 0; i < 5; i++) {
            const a = i / 5 * Math.PI * 2 + s.t * 0.8, tw = 0.5 + 0.5 * Math.sin(s.t * 7 + i * 1.7);
            const gx = Math.round(sx + Math.cos(a) * 10), gy = Math.round(sy - 1 + Math.sin(a) * 7);
            l.fillStyle = `rgba(220,248,255,${(fade * (0.35 + 0.65 * tw)).toFixed(2)})`;
            l.fillRect(gx, gy, 1, 1); if (tw > 0.8) { l.fillRect(gx - 1, gy, 3, 1); l.fillRect(gx, gy - 1, 1, 3); }
          }
          for (let i = 0; i < 3; i++) {   // flakes falling off his hands
            const q = (s.t * 0.9 + i / 3) % 1, fx2 = Math.round(sx + (i - 1) * 6 + Math.sin(s.t * 3 + i) * 1.5), fy2 = Math.round(sy - 2 + q * 14);
            l.fillStyle = `rgba(240,252,255,${(fade * 0.8 * (1 - q)).toFixed(2)})`; l.fillRect(fx2, fy2, 1, 1);
          }
        }
        if (s.burrs.length && !blink) heroBurrs(s, sx, sy, h.facing < 0);   // Репейная элита: burrs stuck on him
        heroBar(h, sx, sy, s);
        if (s.leafOn) leafRise(s, sx, sy);   // Подорожник: leaves drift up round him while the wound mends
        if (s.yearSeason >= 0 && !s.over) yearMotes(s, sx, sy);   // Колесо года
        seenHero = { fr, sx, sy, blink };
        continue;
      }
      if (a.stakeK) {   // Частокол: bursts up out of the ground point first, stands leaning out towards the foes, cracks as it wears,
        // and at the end sinks back; Калёный острог's points glow
        const k = a.stakeK, wr = k.hp <= k.wear / 3 ? 2 : k.hp <= k.wear * 2 / 3 ? 1 : 0, sp = SP[k.hot ? 'stakeHot' : 'stake'][wr + (k.seed < 0.6 ? 3 : 0)];
        const sx = X(k.x), foot = Y(k.y) + 2;
        if (sx < -20 || foot < -10 || sx > W + 20 || foot > H + 40) continue;
        const up = Math.min(1, k.t / 0.08), sink = Math.max(0, Math.min(1, (k.life - k.t) / STAKE.sink));
        const hgt = Math.max(1, Math.round(sp.h * Math.min(up, sink)));
        l.drawImage(k.lean < 0 ? sp.f : sp.n, 0, 0, sp.w, hgt, Math.round(sx - sp.w / 2), foot - hgt, sp.w, hgt);   // the point comes up first and goes down last
        if (k.hot) { l.globalCompositeOperation = 'lighter'; glow(sx + k.lean, foot - hgt + 3, 6, 'rgba(255,130,40,A)', 0.22 + 0.08 * Math.sin(s.t * 7 + k.seed * 9)); l.globalCompositeOperation = 'source-over'; }
        continue;
      }
      if (a.stakeRope) {   // a rope lashing two stakes together, sagging between them, a dark under-line so it reads on snow
        const k = a.stakeRope, n = a.next, x0 = X(k.x), y0 = Y(k.y) - 7, x1 = X(n.x), y1 = Y(n.y) - 7, len = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
        if (x0 < -30 && x1 < -30 || x0 > W + 30 && x1 > W + 30 || y0 < -30 && y1 < -30 || y0 > H + 40 && y1 > H + 40) continue;
        for (let i = 1; i < len; i++) {
          const q = i / len, x = Math.round(x0 + (x1 - x0) * q), y = Math.round(y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * 1.6);
          l.fillStyle = '#2e1e0c'; l.fillRect(x, y + 1, 1, 1);
          l.fillStyle = i % 3 ? '#b89458' : '#d8b878'; l.fillRect(x, y, 1, 1);
        }
        continue;
      }
      if (a.mound && a.mound.dam) {   // Бобр-запрудник: a stake of the dam shoots up out of the mire, stands, and at the end sinks back
        const m = a.mound, sp = SP.damLog[(m.i + m.dam) % 2], sx = X(m.x), foot = Y(m.y) + 3;
        if (sx < -20 || foot < -10 || sx > W + 20 || foot > H + 30) continue;
        const up = Math.min(1, m.t / 0.14), sink = Math.max(0, Math.min(1, (m.life - m.t) / ENEMIES.beaver.dam.sink));
        const hgt = Math.max(1, Math.round(sp.h * Math.min(up, 0.35 + 0.65 * sink)));
        l.globalAlpha = 0.4 + 0.6 * sink;
        l.drawImage(sp.n, 0, 0, sp.w, hgt, Math.round(sx - sp.w / 2), foot - hgt, sp.w, hgt);   // the top comes up first and goes down last
        l.globalAlpha = 1;
        continue;
      }
      if (a.mound) {   // Обвал: the heap drops into place, lies there, and at the end sinks into the dust
        const m = a.mound, sp = SP.caveheap[Math.floor(m.seed * 2) % 2], sx = X(m.x), sy = Y(m.y);
        if (sx < -40 || sy < -20 || sx > W + 40 || sy > H + 50) continue;
        const drop = Math.max(0, 1 - m.t / 0.16), fade = Math.max(0, Math.min(1, (m.life - m.t) / 1.5));
        l.globalAlpha = fade;
        l.drawImage(sp.n, Math.round(sx - sp.w / 2), Math.round(sy - 30 - drop * 26 + (1 - fade) * 8));
        l.globalAlpha = 1;
        continue;
      }
      if (a.idol) {   // Сторожевой идол: grinds up out of the ground, its eyes flare as it throws, it flickers before it falls
        const p = a.idol, sp = SP[p.gold ? 'idolGold' : 'idol'][p.flash > 0 ? 1 : 0], sx = X(p.x), foot = Y(p.y) + 8;
        if (sx < -20 || foot < -10 || sx > W + 20 || foot > H + 30) continue;
        const up = Math.min(1, p.age / IDOL.rise), hgt = Math.max(1, Math.round(sp.h * up));
        shadow(sx, foot, 7);
        if (p.lured > 0 && up >= 1) {   // Ваятель: rings of ember light drawing in towards a beckoning idol
          const R = IDOL.lure * s.stats.area * PPU, q = (s.t * 0.9 + p.seed) % 1, r = R * (1 - q) * 0.7 + 6;
          l.strokeStyle = p.gold ? '#ffd27a' : '#ff9a4a'; l.lineWidth = 1; l.globalAlpha = 0.35 * Math.sin(Math.PI * q);
          l.beginPath(); l.ellipse(sx, foot - 1, r, r * 0.5, 0, 0, Math.PI * 2); l.stroke(); l.globalAlpha = 1;
        }
        l.globalAlpha = p.life < 1 ? 0.6 + 0.4 * Math.cos(p.life * 22) : 1;
        l.drawImage(sp.n, 0, 0, sp.w, hgt, Math.round(sx - sp.w / 2), foot - hgt + 1, sp.w, hgt);   // the top comes up first
        l.globalAlpha = 1;
        if (p.flash > 0) { l.globalCompositeOperation = 'lighter'; glow(sx, foot - 13, 7, p.gold ? 'rgba(255,210,90,A)' : 'rgba(255,140,60,A)', 0.5 * p.flash / 0.14); l.globalCompositeOperation = 'source-over'; }
        continue;
      }
      if (a.pet) {   // Дух-волк: a see-through wolf with a soft glow, lunging when it bites
        const p = a.pet, hop = Math.round((p.hop || 0) * 1.6), sx = X(p.x) + (p.bite > 0 ? p.face * 3 : 0), sy = Y(p.y) - 4 - hop;
        if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) continue;
        const name = a.moon ? 'moonWolf' : 'spiritWolf';
        if (p.leap) {   // Прыжок: a ghostly streak back along the arc, a shadow left on the ground below
          shadow(X(p.x), Y(p.y) + 7, Math.max(5, 10 - hop * 0.3));
          const J = p.leap;
          for (let k = 1; k <= 3; k++) {
            const kk = Math.max(0, J.k - k * 0.12), q = 1 - (1 - kk) * (1 - kk);
            spr(name, 1, X(J.x0 + (J.tx - J.x0) * q), Y(J.y0 + (J.ty - J.y0) * q) - 4 - Math.round(Math.sin(Math.PI * kk) * 16), p.face < 0, false, 0.26 - k * 0.06);
          }
        }
        l.globalCompositeOperation = 'lighter';
        glow(sx, sy, 16, a.moon ? 'rgba(170,150,255,A)' : 'rgba(110,180,255,A)', p.leap ? 0.45 : 0.28);
        l.globalCompositeOperation = 'source-over';
        if (p.leap) { spr(name, 1, sx, sy, p.face < 0, false, 0.92); continue; }
        if (p.run) for (const [o, al2] of [[7, 0.12], [3.5, 0.22]]) spr(name, Math.floor(s.t * 12), sx - p.face * o, sy, p.face < 0, false, al2);
        spr(name, p.run ? Math.floor(s.t * 12) : 0, sx, sy, p.face < 0, p.bite > 0.08, 0.88);
        continue;
      }
      if (a.heel) { drawHeel(s, a.heel, X, Y); continue; }
      if (a.camelS) {   // Призрачный караван: a ghost camel on its lane, half see-through, its bundles (solid goods) on its back
        const c = a.camelS, v = s.caravan, C = CONFIG.caravan, sx = X(c.x), sy = Y(c.y);
        if (!v || sx < -50 || sy < -50 || sx > W + 50 || sy > H + 30) continue;
        const fade = v.end ? Math.max(0, 1 - v.endT / C.fade) : Math.min(1, v.t / 0.8), flip = v.dir < 0, fr = Math.floor(v.t * 5 + c.i * 1.3) % 4;
        const sh = s.t - c.knockAt < 0.15 ? (Math.floor(s.t * 40) % 2 ? 1 : -1) : 0, ox = sx - 23 + sh, oy = sy - 37;
        pxEllipse(l, sx, sy, 17, 3.5, `rgba(10,34,38,${(0.22 * fade).toFixed(3)})`);
        const ahead = v.camels[c.i - 1];
        if (ahead) {   // the halter rope to the tail of the camel ahead, sagging
          const ax = X(ahead.x) + (flip ? 16 : -16), ay = Y(ahead.y) - 21, bx = sx + (flip ? -20 : 20), by = sy - 30;
          l.globalAlpha = 0.85 * fade; l.fillStyle = '#5a3a1e';
          for (let i = 0; i <= 12; i++) { const k = i / 12; l.fillRect(Math.round(ax + (bx - ax) * k), Math.round(ay + (by - ay) * k + Math.sin(k * Math.PI) * 3), 1, 1); }
          l.globalAlpha = 1;
        }
        l.globalCompositeOperation = 'lighter';
        glow(sx, sy - 18, 26, 'rgba(110,220,200,A)', (0.1 + Math.sin(s.t * 2 + c.i) * 0.03) * fade);
        l.globalCompositeOperation = 'source-over';
        spr('camel', fr, sx + sh, sy - 18, flip, false, 0.74 * fade);
        const PACK_AT = [[14.6, 13.4], [22.2, 13.4], [18.4, 7.6], [10.8, 17], [26, 17]];
        for (let k = 0; k < c.packs; k++) { const [px, py] = PACK_AT[k]; spr('camelPack', (c.i + k) % 3, ox + (flip ? 46 - px : px), oy + py, flip, false, fade); }
        if (!v.end) for (let i = 0; i < 3; i++) {   // ghost dust lifting off its feet
          const q = (s.t * 0.8 + i / 3 + c.i * 0.37) % 1;
          l.globalAlpha = 0.5 * (1 - q) * fade; l.fillStyle = '#c4f2e6';
          l.fillRect(Math.round(sx + (flip ? 1 : -1) * (8 + i * 6 + q * 6)), Math.round(sy - 1 - q * 10), 1, 1);
        }
        l.globalAlpha = 1;
        continue;
      }
      if (a.dwS) {   // Сухостой: it comes up out of the mist; a blow shakes it and chips fly; felled, it creaks and leans, then
        // falls about its foot (in 64ths of a turn), breaking at the notch: the stump stays (dwGround draws the trunk lying)
        const k = a.dwS, C = CONFIG.deadwood, sx = X(k.x), sy = Y(k.y);
        if (sx < -90 || sy < -20 || sx > W + 90 || sy > H + 140) continue;
        const al = k.st === 'gone' ? Math.max(0, 1 - k.stT / C.fade) : Math.min(1, k.t / C.rise);
        pxEllipse(l, sx, sy, 12, 4, `rgba(10,8,6,${(0.4 * al).toFixed(3)})`);
        if (k.st === 'creak' || k.st === 'drop') {
          const turn = dwTurn(k), q = k.st === 'drop' ? k.stT / C.drop : 0;
          const r = k.st === 'creak' ? Math.sign(turn || 1) * (0.02 + 0.06 * k.stT / C.creak) * (1 + 0.4 * Math.sin(k.stT * 40)) : turn * (0.08 + 0.92 * q * q);
          spr('deadtree', 3, sx, sy - 40);
          l.save(); l.translate(sx, sy - Math.round(15 * (1 - q * q))); l.rotate(Math.round(r / (Math.PI / 32)) * (Math.PI / 32)); l.drawImage(SP.deadtree[4].n, -18, -64); l.restore();
          continue;
        }
        const hit = k.st === 'stand' && s.t - k.restAt < 0.15, late = k.st === 'stand' && k.t > C.life - 4 && Math.floor(s.t * 8) % 4 === 0;
        spr('deadtree', Math.min(2, k.hits), sx + (hit || late ? (Math.floor(s.t * 40) % 2 ? 1 : -1) : 0), sy - 40, false, false, al);
        continue;
      }
      if (a.dewH) { drawDewHead(s, a.dewH, X, Y); continue; }
      if (a.dewS) {   // Росянка: its leaves unfold flat on the ground
        const k = a.dewS, C = CONFIG.sundew, q = Math.min(1, k.t / C.rise), dry = k.end === 'wither', sx = X(k.x), sy = Y(k.y), al = k.end ? Math.max(0, Math.min(1, (C[k.end] - k.endT) / 0.5)) : 1;
        if (q < 1) { l.save(); l.beginPath(); l.rect(sx - 24 * q, sy - 24, 48 * q, 36); l.clip(); }
        spr('sundewBase', dry && k.endT > 0.3 ? 1 : 0, sx, sy - 2, false, false, al);
        if (q < 1) l.restore();
        continue;
      }
      if (a.rickS) {   // Скирда: it stands up out of the rye; a blow shakes it and straw flies; alight, it burns down to a charred heap
        const k = a.rickS, C = CONFIG.rick, sx = X(k.x), sy = Y(k.y);
        if (sx < -40 || sy < -70 || sx > W + 40 || sy > H + 30) continue;
        pxEllipse(l, sx, sy, 26, 7, 'rgba(20,12,4,0.4)');
        if (k.end === 'out') { spr('rick', 2, sx, sy - 14, false, false, Math.max(0, 1 - k.endT / C.fade)); continue; }
        const up = Math.min(1, k.t / C.rise), hit = s.t - k.restAt < 0.15, burnt = k.lit ? Math.min(1, k.litT / C.burn) : 0;
        const late = !k.lit && k.t > C.life - 4 && Math.floor(s.t * 8) % 4 === 0, sh = hit || late ? (Math.floor(s.t * 40) % 2 ? 1 : -1) : 0;
        if (up < 1) { l.save(); l.beginPath(); l.rect(sx - 26, sy - 48, 52, 50); l.clip(); }
        spr('rick', hit ? 1 : 0, sx + sh, sy - 14 + Math.round((1 - up) * 30), false, false, 1 - burnt * 0.85);
        if (up < 1) l.restore();
        if (burnt > 0) spr('rick', 2, sx, sy - 14, false, false, Math.min(1, burnt * 1.4));
        if (k.lit) rickFlames(s, k, sx, sy, burnt);
        continue;
      }
      if (a.smanS) { drawSman(s, a.smanS, X, Y); continue; }   // Снеговик
      if (a.huskS) { drawHusk(s, a.huskS, X, Y); continue; }   // Элита-матрёшка
      if (a.vankaS) { drawVanka(s, a.vankaS, X, Y); continue; }   // Ванька-встанька
      if (a.eggS) { drawDragonEgg(s, a.eggS, X, Y); continue; }   // Драконье яйцо
      if (a.samS) { drawSamovar(s, a.samS, X, Y); continue; }   // Самовар
      if (a.veinS) {   // Самоцветная жила: it pushes up out of the floor; a blow or the hero's digging shakes it and knocks a crystal out; it sinks back
        const v = a.veinS, C = CONFIG.vein, sx = X(v.x), sy = Y(v.y);
        if (sx < -30 || sy < -50 || sx > W + 30 || sy > H + 30) continue;
        const up = v.end ? Math.max(0, 1 - v.endT / C.sink) : Math.min(1, v.t / C.rise), f = v.end === 'done' ? 5 : Math.min(4, Math.floor((1 - v.left / C.n) * 5));
        const late = !v.end && v.t > C.life - 4, sh = s.t - v.restAt < 0.12 || (v.digging && v.digT > C.dig * 0.7) || (late && Math.floor(s.t * 8) % 4 === 0) || (v.end === 'done' && v.endT < 0.3) ? (Math.floor(s.t * 40) % 2 ? 1 : -1) : 0;
        pxEllipse(l, sx, sy, 14, 4, 'rgba(12,8,30,0.45)');
        if (f < 5) {
          l.globalCompositeOperation = 'lighter';
          glow(sx, sy - 10, 22, 'rgba(150,120,255,A)', (0.16 + Math.sin(s.t * 3 + v.seed * 9) * 0.05) * up * (0.4 + 0.6 * v.left / C.n));
          l.globalCompositeOperation = 'source-over';
        }
        if (up < 1) { l.save(); l.beginPath(); l.rect(sx - 16, sy - 40, 32, 42); l.clip(); }
        spr('vein', f, sx + sh, sy - 9 + Math.round((1 - up) * 22));
        if (up < 1) l.restore();
        if (f < 5 && up >= 1) {   // a twinkle on a crystal
          const q = (s.t * 1.3 + v.seed) % 1, pts = [[-9, -14], [8, -15], [-5, -19], [4, -21], [0, -23]], k = Math.floor(s.t * 1.3 + v.seed * 7) % (5 - f) + f;
          if (q < 0.35) { const [px, py] = pts[Math.min(4, k)]; l.globalAlpha = 1 - q / 0.35; l.fillStyle = '#ffffff'; l.fillRect(sx + px, sy + py - 1, 1, 3); l.fillRect(sx + px - 1, sy + py, 3, 1); l.globalAlpha = 1; }
        }
        if (v.digging) {   // the hero at it: sparks fly where he digs
          const hx = X(s.hero.x), hy = Y(s.hero.y) + 2, ux = sx - hx, uy = sy - 8 - hy, ul = Math.hypot(ux, uy) || 1, bx = Math.round(hx + ux / ul * 6), by = Math.round(hy + uy / ul * 6);
          const k = v.digT / C.dig;
          if (k > 0.75) for (let i = 0; i < 4; i++) { const an = i * 1.7 + s.t * 20; l.fillStyle = i % 2 ? '#ffd27a' : '#ffffff'; l.fillRect(bx + Math.round(Math.cos(an) * (2 + (k - 0.75) * 16)), by + Math.round(Math.sin(an) * (2 + (k - 0.75) * 10)), 1, 1); }
        }
        continue;
      }
      if (a.forkS) {   // Распутье: the rune stone grinds up out of the ground, its runes lighting one row after another; taken or left, it sinks back
        const k = a.forkS, sx = X(k.x), sy = Y(k.y), rise = forkRise(k), moving = k.t < 0.5 || rise < 1, sh = moving ? (Math.floor(s.t * 40) % 2 ? 1 : -1) : 0;
        if (sx < -20 || sy < -10 || sx > W + 20 || sy > H + 40) continue;
        pxEllipse(l, sx, sy, Math.max(1, Math.round(13 * rise)), 4, 'rgba(12,8,30,0.42)');
        l.save(); l.beginPath(); l.rect(sx - 16, sy - 40, 32, 42); l.clip();
        const top = sy + 2 - 14.5 + Math.round((1 - rise) * 31);
        spr('forkStone', k.t > 0.5 && rise === 1 ? 1 : 0, sx + sh, top);
        l.restore();
        if (rise === 1) { l.globalCompositeOperation = 'lighter'; k.kinds.forEach((_, i) => { if (k.t > 0.5 + i * 0.2) glow(sx - 1, sy - 17 + i * 6, 9, `rgba(${FORK_C[FORK_ROADS[i]][1]},A)`, 0.2 + 0.08 * Math.sin(s.t * 3 + i * 2)); }); l.globalCompositeOperation = 'source-over'; }
        if (moving) for (let i = 0; i < 8; i++) { const q = (s.t * 2.4 + i * 0.37) % 1, an = i * 0.8; l.globalAlpha = (1 - q) * 0.8; l.fillStyle = i % 3 ? '#8a7258' : '#c0a888'; l.fillRect(Math.round(sx + Math.cos(an) * (10 + q * 9)), Math.round(sy + Math.sin(an) * 3 - Math.sin(q * Math.PI) * 6), 2, 1 + (i & 1)); }
        l.globalAlpha = 1;
        continue;
      }
      if (a.charmS) {   // Заговорённая элита: the charm stone grinds up out of the ground; it shudders when a blow chips it
        const c = a.charmS, sx = X(c.x), sy = Y(c.y);
        if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 20) continue;
        const T = CONFIG.elite.traits.charm, f = Math.min(3, T.hits - c.hits), rise = Math.min(1, c.t / 0.35), sh = s.t - c.restAt < 0.18 ? (Math.floor(s.t * 40) % 2 ? 1 : -1) : 0;
        pxEllipse(l, sx, sy + 2, 9, 3, 'rgba(12,8,30,0.4)');
        const R = Math.round((c.r + s.hero.r) * PPU * 0.8);   // where to step: a jade ring of runes on the ground round its root
        l.strokeStyle = 'rgba(8,34,26,0.45)'; l.lineWidth = 1; l.beginPath(); l.ellipse(sx, sy + 3, R, R * 0.4, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = `rgba(127,240,200,${(0.85 * rise).toFixed(2)})`; l.lineWidth = 1; l.setLineDash([3, 2]); l.lineDashOffset = s.t * 8;
        l.beginPath(); l.ellipse(sx, sy + 2, R, R * 0.4, 0, 0, Math.PI * 2); l.stroke(); l.setLineDash([]);
        l.globalCompositeOperation = 'lighter';
        glow(sx, sy - 6, 16, 'rgba(90,230,190,A)', (0.16 + Math.sin(s.t * 4 + c.id) * 0.05) * rise);
        l.globalCompositeOperation = 'source-over';
        if (rise < 1) { l.save(); l.beginPath(); l.rect(sx - 12, sy - 40, 24, 43); l.clip(); }
        spr('charmStone', f, sx + sh, sy + 2 - 10 + Math.round((1 - rise) * 20));
        if (rise < 1) l.restore();
        const q = (s.t * 0.7 + c.id * 0.31) % 1;   // a fleck of light rising off the rune
        l.globalAlpha = 1 - q; l.fillStyle = '#dcfff2'; l.fillRect(Math.round(sx + Math.sin(q * 7 + c.id) * 2), Math.round(sy - 10 - q * 14), 1, 1); l.globalAlpha = 1;
        continue;
      }
      if (a.gyreS) {   // Элита в каменном вихре: a stone whirling round its elite, tumbling, a trail of dust behind it; it shudders when chipped
        const c = a.gyreS, sx = X(c.x), sy = Y(c.y);
        if (sx < -20 || sy < -30 || sx > W + 20 || sy > H + 20) continue;
        const T = CONFIG.elite.traits.gyre, lift = 7, grow = Math.min(1, c.t / 0.3), sh = s.t - c.restAt < 0.15 ? (Math.floor(s.t * 40) % 2 ? 1 : -1) : 0;
        pxEllipse(l, sx, sy + 1, Math.max(1, Math.round(4 * grow)), 1.5, 'rgba(12,8,30,0.35)');
        for (let k = 1; k <= 3; k++) {   // dust kicked up along the way it came
          const an = c.a - k * 0.22;
          const dx = Math.round(sx - (Math.cos(c.a) - Math.cos(an)) * (T.R + 8) * PPU), dy = Math.round(sy - lift - (Math.sin(c.a) - Math.sin(an)) * (T.R + 8) * T.flat * PPU);
          l.globalAlpha = 0.5 - k * 0.13; l.fillStyle = k === 1 ? '#c8b08a' : '#8a7458'; l.fillRect(dx, dy + (k % 2), k === 1 ? 2 : 1, 1);
        }
        l.globalAlpha = 1;
        const f = Math.min(2, T.hits - c.hits) * 2 + (Math.floor(s.t * 9 + c.i) % 2);
        if (grow < 1) spr('gyreStone', f, sx + sh, sy - lift, false, false, grow);
        else spr('gyreStone', f, sx + sh, sy - lift);
        continue;
      }
      if (a.ball) { drawFlail(s, a.w, a.ball, a.i, X, Y); continue; }
      if (a.glass) { drawGlass(s, a.glass, X, Y); continue; }
      if (a.quilt) { drawQuilt(s, a.quilt, X, Y); continue; }
      if (a.quiltN > 0) continue;   // under a quilt: only its hump shows
      if (a.hatS) { drawHatGhost(s, X, Y); continue; }
      if (a.rugS) { drawRug(s, a.rugS, X, Y); continue; }
      if (a.besom) { drawBroom(s, a.w, a.i, X, Y); if (a.w.sweep.leaf[a.i] && !a.w.sweep.done) leafWhirl(s, h, a.w.sweep, a.i, X, Y); continue; }
      if (a.crag) { drawCrag(s, a.crag, a.i, s.aval.t, X, Y); continue; }   // Лавина: a crag the snow will part round
      if (a.stag) {   // a twilight stag at full gallop: see-through, glowing, an afterimage and dust behind it
        const d = a.stag, dir = s.herd.dir, sx = X(d.x), sy = Y(d.y) - 6;
        if (sx < -40 || sy < -40 || sx > W + 40 || sy > H + 40) continue;
        const fr = Math.floor(s.t * 13 + d.ph);
        shadow(sx, sy + 17, 20);
        l.fillStyle = 'rgba(210,200,240,0.55)';
        for (let i = 0; i < 4; i++) {
          const q = (s.t * 3 + i * 0.25 + d.ph) % 1;
          l.fillRect(Math.round(sx - dir * (8 + q * 16)), Math.round(sy + 16 - q * 5 - (i % 2) * 2), 2, 1 + (q < 0.5));
        }
        l.globalCompositeOperation = 'lighter';
        glow(sx, sy, 18, 'rgba(160,150,255,A)', 0.3);
        l.globalCompositeOperation = 'source-over';
        spr('stag', fr - 1, sx - dir * 6, sy, dir < 0, false, 0.18);
        spr('stag', fr, sx, sy, dir < 0, false, 0.92);
        continue;
      }
      if (a.captive) { drawCaptive(s, a.captive, X, Y); continue; }
      if (a.wispL) { drawWisp(s, a.wispL, X, Y); continue; }
      if (a.watchF) { drawWatch(s, a.watchF, X, Y); continue; }
      if (a.sailB) { drawSailBoat(s, a.sailB, X, Y); continue; }
      if (a.helmF) { helmFly(s, a.helmF, X(a.helmF.x), Y(a.helmF.y)); continue; }
      if (a.millS) { drawMill(s, a.millS, X, Y); continue; }
      if (a.ploughP) { drawPlough(s, a.ploughP, X, Y); continue; }
      if (a.pendB) { drawPend(s, a.pendB, X, Y); continue; }
      if (a.seineS) { drawSeine(s, a.seineS, X, Y); continue; }
      if (a.salS) { drawRocket(s, a.salS, X, Y); continue; }
      if (a.swordS) { drawSword(s, a.swordS, X, Y); continue; }
      if (a.mirageD) { drawMirage(s, a.mirageD, X, Y); continue; }
      if (a.beltS) { drawBelt(s, a.beltS, X, Y); continue; }
      if (a.peddler) {   // the merchant on his rug, lantern flickering, a coin bobbing over his hat
        const tr = a.peddler, sx = X(tr.x), sy = Y(tr.y) - 14;
        if (sx < -30 || sy < -50 || sx > W + 30 || sy > H + 30) continue;
        const fl = Math.floor(s.t * 6 + tr.n) % 2, bob = Math.round(Math.sin(s.t * 3) * 1.5), flip = h.x < tr.x;
        spr('trader', fl, sx, sy, flip);
        l.globalCompositeOperation = 'lighter';
        glow(sx + (flip ? -11 : 11), sy - 6, 10, 'rgba(255,190,90,A)', 0.35 + fl * 0.1);
        l.globalCompositeOperation = 'source-over';
        spr('coin', Math.floor(s.t * 8) % 4, sx, sy - 22 + bob);
        continue;
      }
      if (a.altarStone) {   // the standing stone at the back of the dais, a crystal bobbing over it
        const sx = X(a.x), sy = Y(al.y) - 21;
        if (sx < -20 || sy < -50 || sx > W + 20 || sy > H + 30) continue;
        const on = s.vow || al.charge > 0 ? 1 : 0, bob = Math.round(Math.sin(s.t * 2.4) * 1.5);
        spr('altarStone', on, sx, sy);
        spr('altarGem', on, sx, sy - 22 + bob);
        l.globalCompositeOperation = 'lighter';
        glow(sx, sy - 22 + bob, 12, 'rgba(169,121,255,A)', on ? 0.5 : 0.25 + Math.sin(s.t * 3) * 0.08);
        l.globalCompositeOperation = 'source-over';
        continue;
      }
      if (a.prop) {   // lantern: stands on its base, flame flickers
        const sx = X(a.x), sy = Y(a.y);
        if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 20) continue;
        const ps = SP[propSpr][0];
        shadow(sx, sy + 2, 14);
        spr(propSpr, Math.floor(s.t * 8 + a.seed * 4), sx, sy + 3 - ps.h / 2);
        l.globalCompositeOperation = 'lighter';
        glow(sx, sy - 13, 12, `rgba(${PROP_GLOW[propSpr] || PROP_GLOW.lantern},A)`, 0.22 + Math.sin(s.t * 9 + a.seed * 7) * 0.05);
        l.globalCompositeOperation = 'source-over';
        if (lampsOn) lampMark(s, sx, sy, a.seed);
        continue;
      }
      if (a.rugFlat) { const e = a.rugFlat; const x = X(e.x), y = Y(e.y); if (x > -40 && y > -40 && x < W + 40 && y < H + 40) drawCarpet(s, e, ENEMIES[e.type], x, y, frozen); continue; }
      const d = a.spr ? { ...ENEMIES[a.type], sprite: a.spr } : ENEMIES[a.type];   // Рудоед grows into bigger sprites
      const sx = X(a.x), sy = Y(a.y);
      if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) continue;
      if (d.mimic) {   // Фонарь-обманка: asleep, drawn exactly as this map's lantern (only it blinks now and then); awake, up on its legs
        const pglow = `rgba(${PROP_GLOW[propSpr] || PROP_GLOW.lantern},A)`;
        if (a.sleep) {
          const ps = SP[propSpr][0];
          shadow(sx, sy + 2, 14);
          spr(propSpr, Math.floor(s.t * 8 + a.phase * 4), sx, sy + 3 - ps.h / 2);
          l.globalCompositeOperation = 'lighter';
          glow(sx, sy - 13, 12, pglow, 0.22 + Math.sin(s.t * 9 + a.phase * 7) * 0.05);
          l.globalCompositeOperation = 'source-over';
          if (lampsOn) lampMark(s, sx, sy, a.phase);
          if ((s.t + a.phase * 3) % 4.2 < 0.24) {   // the tell: two eyes open for a blink
            const F = MIMIC_FACE[propSpr] || MIMIC_FACE.lantern, x0 = Math.round(sx - ps.w / 2), y0 = Math.round(sy + 3 - ps.h);
            for (const [ex, ey] of F.eyes) {
              const x = x0 + Math.round(ex), y = y0 + Math.round(ey);
              l.fillStyle = '#1a0608'; l.fillRect(x - 1, y, 3, 1);
              l.fillStyle = '#fff6d0'; l.fillRect(x, y, 1, 1);
            }
          }
          continue;
        }
        const ice = frozen, name = mimicSprite(s), ms = SP[name][0], gy = sy + 3;
        const k = a.state === 'wake' ? Math.min(1, 1 - a.stateT / d.mimic.rise) : 1;
        shadow(sx, sy + 2, 18);
        const jit = a.state === 'wake' && !ice ? (Math.floor(s.t * 30) % 2 ? 1 : -1) : 0;
        l.save(); l.beginPath(); l.rect(sx - 40, gy - 80, 80, 80); l.clip();   // the legs unfold out of the ground
        spr(name, ice ? 0 : Math.floor(s.t * 12 + a.phase), sx + jit, gy - ms.h / 2 + Math.round((1 - k) * 6), h.x < a.x, a.flash > 0 ? true : ice ? 'ice' : false);
        l.restore();
        l.globalCompositeOperation = 'lighter';
        glow(sx, gy - ms.h + 9, 12, pglow, 0.3 + Math.sin(s.t * 13 + a.phase) * 0.08);
        l.globalCompositeOperation = 'source-over';
        continue;
      }
      const body = d.chain && !a.head ? d.chain.part : d.sprite;   // Жильный многоног: its parts behind the head
      const sz = SP[body][0];
      const ice = frozen && !a.boss;
      if (d.lord && a.state === 'arrive') { lordRise(s, a, d, sx, sy, sz); continue; }   // Явление: still rising out of the shadow
      if (a.blink) { shadeBlink(s, a, d, sx, sy); continue; }   // Теневая элита: going into its shadow, gone, or coming up
      if (d.rides) { drawCarpet(s, a, d, sx, sy, ice); if (a.dazeT > 0.1 && !ice) dazeStars(sx, sy - 14, s.t * 5 + a.phase, 2); continue; }   // Шальной ковёр
      if (a.rideP === 'on') { /* aboard one: the carpet casts the shadow */ }
      else if (a.illusion) { /* Двоящаяся элита: a double is haze and casts no shadow — the one tell of the real one */ }
      else if (a.state === 'latch' || a.state === 'hide') { /* Лесной клещ on the hero or in the grass: no shadow of its own */ }
      else if (d.dive) { const up = flyLift(a, d.dive); shadow(sx, sy + sz.h / 2 - 1, up > 12 ? 12 : 18); }   // Пустынный гриф: high up, a small shadow
      else if (d.plague) shadow(sx, sy + sz.h / 2 - 1, a.state === 'swarm' ? 9 : 11);   // Саранча: its shadow stays on the ground
      else if (!d.ghost && !d.float) shadow(sx, sy + sz.h / 2 - 1, Math.max(8, sz.w * 0.7));
      else shadow(sx, sy + sz.h / 2 + 3, d.float ? Math.max(8, sz.w * 0.55) : 8);
      if (a.rallyT > 0 && !ice && !a.state) {   // rallied by a banner: crimson streaks flying off behind it as it marches
        const bx = a.x > h.x ? 1 : -1, fy = sy + Math.round(sz.h / 2), x0 = Math.round(sx + bx * (sz.w / 2 - 1)), k = (s.t * 6 + a.phase) % 1;
        l.fillStyle = 'rgba(255,90,70,0.75)';
        for (const [oy, len] of [[-6, 4], [-2, 6], [2, 3]]) l.fillRect(bx > 0 ? x0 + Math.round(k * 3) : x0 - len - Math.round(k * 3), fy + oy - Math.round(sz.h * 0.25), len, 1);
      }
      const surge = a.surgeT > 0 && !ice && !a.elite, held = a.hushT > 0 && !surge && !ice && !a.elite;   // Элита с бубном: bounding on the beat, or holding still before it
      if (surge) {   // golden streaks fly off behind it
        const ax = a.x - h.x, ay = a.y - h.y, k = a.surgeT / CONFIG.elite.traits.tabor.surge;
        l.fillStyle = `rgba(255,216,100,${(0.3 + 0.6 * k).toFixed(3)})`;
        for (const [o, len] of [[-5, 5], [-1, 9], [3, 6]]) {
          if (Math.abs(ax) >= Math.abs(ay)) { const x0 = Math.round(sx + Math.sign(ax) * sz.w / 2); l.fillRect(ax > 0 ? x0 : x0 - len, sy + o, len, 1); }
          else { const y0 = Math.round(sy + Math.sign(ay) * sz.h / 2) - 5; l.fillRect(sx + o, ay > 0 ? y0 : y0 - len, 1, len); }
        }
      } else if (held) {   // two golden ticks under its planted feet
        const fy = sy + Math.round(sz.h / 2) + 1, w = Math.max(3, Math.round(sz.w * 0.22));
        l.fillStyle = 'rgba(255,216,100,0.85)'; l.fillRect(Math.round(sx - w - 2), fy, w, 1); l.fillRect(Math.round(sx + 2), fy, w, 1);
      }
      const slowed = a.slowT > 0 && !ice && !a.boss, aT = slowed ? s.t * 0.45 : s.t;   // a slowed foe's legs drag too
      const fr = ice || held || a.rideP === 'on' ? Math.floor(a.phase) : Math.floor(aT * (d.moth ? (a.litT > 0 ? 18 : 13) : d.wobble ? 12 : d.float ? 5 : 7) + a.phase);
      const bob = ice || d.plague ? 0 : d.ghost || d.float ? Math.round(Math.sin(s.t * 3 + a.phase) * 2)
        : a.leapT > 0 ? -Math.round(Math.sin(Math.PI * (1 - a.leapT / d.latch.air)) * 6)   // Лесной клещ: up in its leap
        : a.jigT > 0 && a.solo === a.jigN ? soloBob(a)   // Гусляр: squatting and springing up
        : a.jigT > 0 ? -Math.round(Math.sin(Math.PI * Math.min(1, a.jigA / a.jigD)) * 7)   // Гусли-самогуды: a hop in the round dance
        : a.gazeT > 0 ? -Math.round(Math.abs(Math.sin(s.t * 7 + a.phase)) * 2) : 0;   // Потешные огни: it hops for a better look
      if (d.latch && a.state === 'hide') {   // Лесной клещ in wait: a tuft of grass like any other, but it twitches now and then
        const tw = !ice && (s.t * 1.1 + a.phase) % 1.8 < 0.35, j = tw ? (Math.floor(s.t * 26) % 2 ? 1 : -1) : 0;
        pxEllipse(l, sx, sy + 3, 4, 1.5, '#24432e');   // the grass grows thicker where they sit
        spr('tuft', 2, sx + j, sy);
        if (tw) {   // a glimpse of its back and legs
          l.fillStyle = '#6a2a22'; l.fillRect(Math.round(sx - 1 + j), Math.round(sy + 2), 3, 1);
          l.fillStyle = '#3a1612'; l.fillRect(Math.round(sx - 3 + j), Math.round(sy + 3), 1, 1); l.fillRect(Math.round(sx + 3 + j), Math.round(sy + 3), 1, 1);
        }
        continue;
      }
      if (d.burrow && a.under) {   // under the ash: a mound of cinders creeping along, sparks rising off it
        const gy = sy + Math.round(sz.h / 2) - 2;
        l.globalCompositeOperation = 'lighter'; glow(sx, gy - 1, 9, 'rgba(255,110,30,A)', 0.14 + Math.sin(s.t * 7 + a.phase) * 0.05); l.globalCompositeOperation = 'source-over';
        pxEllipse(l, sx, gy, 6, 2.5, '#3a2a24');
        pxEllipse(l, sx, gy - 1, 4, 1.6, '#4e3a30');
        l.fillStyle = '#ff7a24';
        for (let i = 0; i < 3; i++) l.fillRect(Math.round(sx - 4 + i * 3 + Math.sin(s.t * 9 + i + a.phase)), gy - (i % 2), 1, 1);
        l.fillStyle = '#ffc54a';
        for (let i = 0; i < 2; i++) { const q = (s.t * 1.4 + i / 2 + a.phase) % 1; l.fillRect(Math.round(sx - 2 + i * 4 + Math.sin(q * 9) * 1.5), Math.round(gy - 2 - q * 9), 1, 1); }
        continue;
      }
      if (d.burrow && !ice && (a.state === 'dive' || (a.state === 'up' && a.stateT > d.burrow.up - 0.25))) {   // bursting out, or sinking back
        const k = a.state === 'dive' ? a.stateT / d.burrow.dive : (d.burrow.up - a.stateT) / 0.25, gy = sy + Math.round(sz.h / 2);
        l.save(); l.beginPath(); l.rect(sx - 40, gy - 80, 80, 80); l.clip();
        spr(d.sprite, fr, sx, sy + Math.round((1 - k) * sz.h * 0.85), h.x < a.x, a.flash > 0);
        l.restore();
        pxEllipse(l, sx, gy, 8, 2.5, '#2a1e1c');
        continue;
      }
      if (a.master && !ice) glow(sx, sy - 3, 13, 'rgba(120,255,110,A)', 0.22 + Math.sin(s.t * 5 + a.phase) * 0.06);   // raised by a priest
      if (a.boss) glow(sx, sy, d.final ? 48 : 36, d.final ? 'rgba(170,110,255,A)' : 'rgba(255,120,40,A)', d.final ? 0.2 : 0.12);
      if (d.lord && a.state === 'rush') {   // afterimages streaming behind a rush
        for (const [o, al] of [[18, 0.16], [11, 0.26], [5, 0.4]]) spr(d.sprite, 0, sx - a.cdx * o * PPU, sy + bob - a.cdy * o * PPU, a.cdx < 0, false, al);
      }
      if (d.lord && a.state === 'spin' && !ice) {   // a slow violet halo while the spiral turns
        l.globalCompositeOperation = 'lighter';
        glow(sx, sy - 4, 40, 'rgba(197,140,255,A)', 0.18 + Math.sin(s.t * 14) * 0.06);
        l.globalCompositeOperation = 'source-over';
      }
      if (d.lord && a.state === 'cast') {   // gathering ring before a volley
        const k = 1 - a.stateT / d.lord.windup, rr = Math.round((1 - k) * 46 + 12);
        l.globalAlpha = 0.3 + k * 0.6; l.strokeStyle = '#ff5a8a'; l.lineWidth = 2;
        l.beginPath(); l.ellipse(sx, sy - 4, rr, rr * 0.8, 0, 0, Math.PI * 2); l.stroke(); l.globalAlpha = 1;
      }
      const hop = d.charge && d.charge.hop;   // toads: 0 sit, 1 crouch, 2 in the air, 3 land
      const hfr = hop ? (ice ? 0 : { windup: 1, dash: 2, rest: 3 }[a.state] || 0) : d.howl || a.den > 0 ? packFrame(a, d, ice, s.t, fr): d.gaggle ? gooseFrame(a, ice, s.t, fr) : d.plague ? locustFrame(a, d.plague, s.plague, s.t, ice): d.gaze ? crowFrame(a, d.gaze, ice) : d.toss ? harvFrame(a, fr) : d.jab ? heronFrame(a, ice, s.t) : d.elk ? elkFrame(a, ice, s.t, fr) : fr;
      const lift = (d.dive ? flyLift(a, d.dive) : hop && a.state === 'dash' && !ice ? Math.round(Math.sin(Math.PI * (1 - a.stateT / d.charge.dash)) * 7) : 0)
        + (a.tossAt != null && s.t - a.tossAt < a.tossDur ? Math.round(Math.sin(Math.PI * (s.t - a.tossAt) / a.tossDur) * 16) : 0)   // Гейзеры: flung up by the steam
        + (a.state === 'ringrush' && !ice ? Math.round(Math.sin(Math.PI * Math.max(0, Math.min(1, 1 - (a.stateT - ENEMIES.shewolf.howl.on) / ENEMIES.shewolf.howl.fly))) * 11) : 0)   // Седая волчица: her wolves in the leap
        + (surge && !a.state ? Math.round(Math.sin(Math.PI * a.surgeT / CONFIG.elite.traits.tabor.surge) * 7) : held ? -1 : 0)   // Элита с бубном: up in the bound, or crouched for it
        + (a.toySt === 'run' && !ice ? Math.round(Math.abs(Math.sin(s.t * 13)) * 5 * a.toyT / CONFIG.elite.traits.toy.run) : 0)   // Заводная элита: hopping along while the spring is strong
        + (a.swapFly && s.swap ? Math.round(Math.sin(Math.PI * Math.min(1, s.swap.t / CONFIG.elite.traits.swap.air)) * 24) : 0)   // Элита-подменыш: flying to the hero's place
        + (a.matT > 0 ? Math.round(Math.sin(Math.PI * (1 - a.matT / CONFIG.elite.traits.matry.air)) * 26) : a.matN > 0 && !ice && !(a.dazeT > 0) && !(a.trapT > 0) ? Math.round(Math.abs(Math.sin(s.t * (7 + 1.5 * (3 - a.matN)) + a.phase)) * 5) : 0)   // Элита-матрёшка: leaping out of her shell, or hopping along in it
        + (a.hurl ? hurlLift(a, sz) : 0)   // Элита-метательница: held up over its head, or flying
        + (a.lasso ? lassoLift(a) : 0)   // Аркан: caught, or flying back into the crowd
        + (a.net && s.seine ? seineLift(s.seine, a, s.t) : 0)   // Невод: heaped up in the bag, struggling
        + (a.bub ? bubLift(a) : 0)   // Зачарованные пузыри: hanging in a bubble
        + (a.ride ? riderLift(s, a) : 0)   // Шальной ковёр: hopping on, aboard, hopping off or falling
        + (d.gaze && a.state === 'hop' && !ice ? crowLift(a, d.gaze) : 0)   // Пугало: up off its pole and down
        + (d.plague && !ice ? locustLift(a, d.plague, s.plague, s.t) : 0)   // Саранча: hopping, or on the wing
        + (d.gaggle && a.state === 'flee' && !ice ? Math.round(Math.abs(Math.sin(s.t * 9 + a.phase)) * 5) : 0)   // Гуси: half running, half flying
        + (d.jab && a.state === 'fly' ? heronLift(a, d.jab) : 0)   // Цапля: in flight to a pool
        - (a.swimT > 0 && !ice ? Math.round(sz.h * (a.elite ? 1.7 : 1) * 0.3 * swimDip(a)) : 0)   // Тонкий лёд: sunk to the chest
        - (a.bkhT > s.t && !ice ? Math.round(sz.h * (a.elite ? 1.7 : 1) * 0.2 * bkhSunk(s, a)) : 0);   // Бархан: sunk to the waist in sand
      if (a.riseT > 0) {   // a drowned climbing back out of the mire, or the dead out of the ground
        const k = 1 - a.riseT / (a.riseMax || CONFIG.bog.riseT), gy = sy + Math.round(sz.h / 2);
        l.save(); l.beginPath(); l.rect(sx - 40, gy - 80, 80, 80); l.clip();
        spr(d.sprite, 0, sx, sy + Math.round((1 - k) * sz.h * 0.8), h.x < a.x, a.flash > 0, a.restless ? 0.75 : undefined);
        if (a.restless) spr(d.sprite, 0, sx, sy + Math.round((1 - k) * sz.h * 0.8), h.x < a.x, true, 0.45 * (1 - k) + 0.25);   // «Неупокоенные»: a pale shade, palest as it breaks the ground
        l.restore();
        pxEllipse(l, sx, gy, 8, 2.5, MAPS[s.mapId || 'forest'].bog ? '#1b382f' : '#26221e');   // mire, or a hole under the flagstones
        continue;
      }
      if (a.elite) {
        const heave = d.roll && a.state === 'heave' && !ice;
        const doll = a.matN > 0 ? CONFIG.elite.traits.matry.n - a.matN : -1, k1 = (sz.w > 24 ? 1.5 : 2) * (a.grow || 1);   // Элита-матрёшка: which of her shells she has on
        const k = doll >= 0 ? 1 : k1, list = SP[heave ? 'yetiHeave' : d.sprite], im = doll >= 0 ? SP.matry[doll] : list[((hfr % list.length) + list.length) % list.length];   // Ненасытная элита grows on its meals
        const whirl = a.toySt === 'spin' && !ice;   // Заводная элита: spinning like a top
        const flip = whirl ? Math.cos(s.t * 24) < 0 : a.state && a.state !== 'cast' ? a.cdx < 0 : h.x < a.x;
        const img = a.flash > 0 ? (flip ? im.wf : im.wn) : ice ? icy(flip ? im.f : im.n) : (flip ? im.f : im.n);
        const tr = a.trait, tc = ELITE_GLOW[tr] || '255,210,80';
        glow(sx, sy, Math.round(26 * (a.grow || 1)), `rgba(${tc},A)`, (tr === 'volatile' ? 0.4 + Math.sin(s.t * 11) * 0.18 : 0.35 + Math.sin(s.t * 6) * 0.1));
        const gq = tr === 'glutton' ? Math.max(0, 1 - (s.t - a.gulpAt) / 0.35) : 0;   // Ненасытная элита: it swells as a meal goes down
        const dw = Math.round(im.w * k * (1 + 0.2 * gq) * (whirl ? 0.4 + 0.6 * Math.abs(Math.cos(s.t * 24)) : 1)), dh = Math.round(im.h * k * (1 - 0.08 * gq)), top = doll >= 0 ? Math.round(sy - lift + sz.h * k1 / 2 - (k1 - 1) * 4) - dh : Math.round(sy + bob - lift - dh / 2 - (k - 1) * 4);
        if (tr === 'swift' && !ice) {   // afterimages trailing away from the hero
          const ax = sx - X(h.x), ay = sy - Y(h.y), al = Math.hypot(ax, ay) || 1;
          for (const [o, al2] of [[10, 0.18], [5, 0.32]]) {
            l.globalAlpha = al2; l.drawImage(flip ? im.wf : im.wn, Math.round(sx - dw / 2 + ax / al * o), Math.round(top + ay / al * o), dw, dh);
          }
          l.globalAlpha = 1;
        }
        if (tr === 'shade' && !ice) {   // its shadow pools darker under it and smokes
          pxEllipse(l, sx, top + dh - 1, Math.round(dw * 0.36), Math.max(2, Math.round(dw * 0.12)), '#1a0e2a');
          l.fillStyle = '#3a2258';
          for (let i = 0; i < 4; i++) { const w = (s.t * 0.9 + i / 4 + a.phase) % 1; l.globalAlpha = 0.8 * (1 - w); l.fillRect(Math.round(sx - dw * 0.3 + ((i * 11) % Math.max(1, Math.round(dw * 0.6)))), Math.round(top + dh - 3 - w * dh * 0.7), 2, 2); }
          l.globalAlpha = 1;
        }
        if (tr === 'twins' && !a.illusion) pxEllipse(l, sx, top + dh - 1, Math.round(dw * 0.36), Math.max(2, Math.round(dw * 0.12)), 'rgba(12,8,30,0.5)');   // Двоящаяся элита: the real one's shadow at its feet, the tell
        if (tr === 'rewind' && a.past && a.past.length && !ice) {   // Возвратная элита: its echo where it was `back` s ago, a dotted thread of time to it
          const o = a.past[0], q = Math.min(1, (a.rwClock - o.c) / CONFIG.elite.traits.rewind.back);
          if (q > 0.15) {
            const ox = X(o.x), oy = Y(o.y), fo = dh / 2 - (k - 1) * 4 - 1, ofl = ox > X(h.x), ot = Math.round(oy - dh / 2 - (k - 1) * 4);
            l.fillStyle = `rgba(255,120,220,${(0.6 * q).toFixed(3)})`;
            for (let i = 1; i < 6; i++) { const u = i / 6; l.fillRect(Math.round(ox + (sx - ox) * u) - 1, Math.round(oy + fo + (sy - oy) * u), 3, 2); }
            l.globalCompositeOperation = 'lighter'; glow(ox, oy, 22, 'rgba(255,110,220,A)', 0.3 * q); l.globalCompositeOperation = 'source-over';
            l.globalAlpha = 0.3 * q; l.drawImage(ofl ? im.f : im.n, Math.round(ox - dw / 2), ot, dw, dh);
            l.globalAlpha = (0.32 + 0.1 * Math.sin(s.t * 7 + a.phase)) * q; l.drawImage(ofl ? im.wf : im.wn, Math.round(ox - dw / 2), ot, dw, dh);
            l.globalAlpha = 1;
          }
        }
        if (a.toySt === 'run' || a.toySt === 'rest') toyKey(Math.round(sx + (flip ? 1 : -1) * dw * 0.3) + (a.toySt === 'rest' && !ice ? Math.floor(s.t * 20) % 2 : 0), Math.round(top + dh * 0.5), flip ? 1 : -1, a.toyKey);   // Заводная элита: the key in her back
        if (whirl) toyWhirl(s, sx, top, im.w * k, dh, false);
        if (d.ghost) l.globalAlpha = 0.85;
        if (d.chainBall) convictBall(a, X, Y, sx, top + dh / 2, dh / 2, flip, false, k);
        if (doll >= 0) {   // Элита-матрёшка: swaying as she hops, cracked as the shell wears out
          const w = s.t * (7 + 1.5 * doll) + a.phase, still = ice || a.dazeT > 0 || a.trapT > 0;
          matryBody(a.flash > 0 ? im.wn : ice ? icy(im.n) : im.n, doll, sx, top, still || a.matT > 0 ? 0 : Math.cos(w) * 0.9, still ? 0 : a.matT > 0 ? 3 : Math.abs(Math.sin(w)) < 0.3 ? 2 : 0);
          if (!(a.flash > 0) && !ice) matryCracks(doll, sx, top, a.hp / a.maxHp, a.id % 89 + doll);
        } else
        l.drawImage(img, Math.round(sx - dw / 2), top, dw, dh);
        l.globalAlpha = 1;
        if (a.illusion && !ice) {   // Двоящаяся элита: now and then a pale band runs down a double, as through haze
          const q = (s.t * 0.8 + a.id * 0.37) % 1;
          if (q < 0.3) { const row = Math.floor(q / 0.3 * (im.h - 1)); l.globalAlpha = 0.5; l.drawImage(flip ? im.wf : im.wn, 0, row, im.w, 2, Math.round(sx - dw / 2), top + Math.round(row * k), dw, Math.round(2 * k)); l.globalAlpha = 1; }
        }
        if (d.chainBall) convictBall(a, X, Y, sx, top + dh / 2, dh / 2, flip, true, k);
        if (heave) heldSnowball(a, d, sx, top, k);
        if (d.hook && a.state !== 'reel') lureBulb(sx + (flip ? -1 : 1) * Math.round(d.hook.lure[0] * PPU * k), top + dh / 2 + Math.round(d.hook.lure[1] * PPU * k), a.state === 'lure' ? 1 - a.stateT / d.hook.windup : 0, s.t * 4 + a.phase);
        if (tr === 'rewind' && a.backT > 0 && !ice) {   // turning its glass: a dial round it, the hand running backwards
          const q = 1 - a.backT / CONFIG.elite.traits.rewind.windup, R = Math.round(dw * 0.62), cy = top + dh / 2, b = -Math.PI / 2 - q * Math.PI * 2;
          l.strokeStyle = `rgba(255,140,230,${(0.45 + 0.4 * q).toFixed(3)})`; l.lineWidth = 1;
          l.beginPath(); l.ellipse(sx, cy, R, R * 0.8, 0, 0, Math.PI * 2); l.stroke();
          l.fillStyle = '#ffd0f4';
          for (let i = 0; i < 12; i++) { const c = i / 12 * Math.PI * 2; l.fillRect(Math.round(sx + Math.cos(c) * R) - 1, Math.round(cy + Math.sin(c) * R * 0.8) - 1, 2, 2); }
          l.strokeStyle = '#ffffff'; l.lineWidth = 2;
          l.beginPath(); l.moveTo(sx, cy); l.lineTo(Math.round(sx + Math.cos(b) * R * 0.85), Math.round(cy + Math.sin(b) * R * 0.68)); l.stroke(); l.lineWidth = 1;
        }
        if (whirl) toyWhirl(s, sx, top, im.w * k, dh, true);
        if (tr === 'burr') burrHide(s, a, sx, top, dw, dh, ice);   // Репейная элита: its burrs, bristling as it winds up
        if (tr === 'tabor') tabDrum(s, a, sx, top, dw, flip, ice);   // Элита с бубном: the tambourine in its hand
        if (tr === 'leech' && a.sipXp > 0 && !ice) leechBelly(s, a, sx, top, dw, dh);   // Элита-пиявка: the light it drank
        if (tr === 'ward' && a.ward > 0) {   // a shimmering bubble, as thick as the shield is full
          const f = a.ward / a.wardMax, rx = dw / 2 + 4, ry = dh / 2 + 3, cy = top + dh / 2;
          l.globalCompositeOperation = 'lighter';
          glow(sx, cy, Math.max(rx, ry) + 4, 'rgba(120,170,255,A)', 0.12 + f * 0.18);
          l.globalCompositeOperation = 'source-over';
          l.strokeStyle = `rgba(170,205,255,${(0.35 + f * 0.5).toFixed(2)})`; l.lineWidth = f > 0.5 ? 2 : 1;
          l.beginPath(); l.ellipse(sx, cy, rx, ry, 0, 0, Math.PI * 2); l.stroke();
          const sh = (s.t * 1.6 + a.phase) % (Math.PI * 2);   // a glint running round the rim
          l.strokeStyle = 'rgba(235,245,255,0.85)'; l.lineWidth = 1;
          l.beginPath(); l.ellipse(sx, cy, rx, ry, 0, sh, sh + 0.7); l.stroke();
        } else if (tr === 'mend' && a.mendT > 0 && !ice) {   // gathering light: pink motes drawn in, the glow swelling
          const T = CONFIG.elite.traits.mend, k = 1 - a.mendT / T.windup, cy = top + dh / 2;
          l.globalCompositeOperation = 'lighter'; glow(sx, cy, 18 + k * 14, 'rgba(255,140,200,A)', 0.25 + k * 0.35); l.globalCompositeOperation = 'source-over';
          for (let i = 0; i < 8; i++) {
            const an = i / 8 * Math.PI * 2 + a.phase, d = (1 - k) * (T.r * PPU * 0.55) + 3;
            l.fillStyle = i % 2 ? '#ffffff' : '#ff9ad0';
            l.fillRect(Math.round(sx + Math.cos(an) * d), Math.round(cy + Math.sin(an) * d * 0.6), 2, 2);
          }
        } else if (tr === 'shackle' && a.shackT > 0 && !ice) {   // Кандальная элита winding up: an iron chain whirled in a loop over its head, faster and faster, the cuff at its end
          const k = 1 - a.shackT / CONFIG.elite.traits.shackle.windup, cy = top - 11, sp = s.t * (8 + k * 14) + a.phase, rx = Math.round(dw * 0.3) + 3, ry = 3, n = 12;
          l.strokeStyle = `rgba(200,210,235,${(0.25 + k * 0.4).toFixed(2)})`; l.lineWidth = 1; l.beginPath(); l.ellipse(sx, cy, rx, ry, 0, 0, Math.PI * 2); l.stroke();   // the blur of the loop
          const pts = []; for (let i = 0; i < n; i++) { const an = sp - i * 0.45; pts.push([sx + Math.cos(an) * rx, cy + Math.sin(an) * ry]); }
          pts.push([sx + (flip ? -1 : 1) * 3, cy + 6]);   // down to its fist
          ironLinks(pts.slice(1), false);
          const [cx, cyy] = pts[0], hot = k > 0.6 && Math.floor(s.t * 16) % 2;   // the cuff
          l.strokeStyle = CHAIN_IRON[0]; l.lineWidth = 3; l.beginPath(); l.ellipse(Math.round(cx), Math.round(cyy), 3.5, 2.5, 0, 0, Math.PI * 2); l.stroke();
          l.strokeStyle = hot ? '#ff6a4a' : CHAIN_IRON[2]; l.lineWidth = 1; l.beginPath(); l.ellipse(Math.round(cx), Math.round(cyy), 3.5, 2.5, 0, 0, Math.PI * 2); l.stroke();
        } else if (tr === 'leader' && a.callCd > 0 && a.callCd < LEADER_TELL && !ice) {   // about to call its kin: green rings drawn in, the glow swelling
          const k = 1 - a.callCd / LEADER_TELL, cy = top + dh / 2;
          l.globalCompositeOperation = 'lighter'; glow(sx, cy, 18 + k * 12, 'rgba(154,240,108,A)', 0.2 + k * 0.4); l.globalCompositeOperation = 'source-over';
          for (let j = 0; j < 2; j++) {   // two rings closing in on it, one after the other, brighter as they near
            const q = (k * 2 + j * 0.5) % 1, R = dw * 1.7 * (1 - q) + dw * 0.5;
            l.strokeStyle = `rgba(20,40,10,${(0.35 * q + 0.1).toFixed(2)})`; l.lineWidth = 3;
            l.beginPath(); l.ellipse(sx, cy, R, R * 0.6, 0, 0, Math.PI * 2); l.stroke();
            l.strokeStyle = `rgba(170,250,120,${(0.3 + 0.6 * q).toFixed(2)})`; l.lineWidth = 1;
            l.beginPath(); l.ellipse(sx, cy, R, R * 0.6, 0, 0, Math.PI * 2); l.stroke();
          }
        } else if (tr === 'volatile' && !ice) {   // sparks rising off it
          l.fillStyle = '#ffb24a';
          for (let i = 0; i < 3; i++) {
            const q = (s.t * 1.3 + i / 3 + a.phase) % 1;
            l.fillRect(Math.round(sx - dw / 3 + ((i * 7 + Math.floor(a.phase * 5)) % Math.max(1, Math.round(dw * 0.66)))), Math.round(top + dh * 0.7 - q * (dh * 0.9)), 1, q < 0.5 ? 2 : 1);
          }
        }
        if (tr === 'gyre' && !ice) {   // Элита в каменном вихре: the path its stones sweep, a faint dotted ring of churned earth round its feet
          const T = CONFIG.elite.traits.gyre, fy = Y(a.y), rx = Math.round((a.r + T.R) * PPU), ry = Math.max(3, Math.round(rx * T.flat));
          l.strokeStyle = 'rgba(40,26,14,0.35)'; l.lineWidth = 2; l.beginPath(); l.ellipse(sx, fy + 1, rx, ry, 0, 0, Math.PI * 2); l.stroke();
          l.strokeStyle = 'rgba(214,190,150,0.45)'; l.lineWidth = 1; l.setLineDash([1, 3]); l.lineDashOffset = -s.t * T.spin * rx * 0.5;
          l.beginPath(); l.ellipse(sx, fy, rx, ry, 0, 0, Math.PI * 2); l.stroke(); l.setLineDash([]);
        }
        if (tr === 'charm' && a.charm > 0 && !ice) {   // Заговорённая элита: a ring of jade runes turning at its feet, a faint shell over it
          const fy = top + dh - 1, rx = Math.round(dw * 0.55) + 3, ry = Math.max(3, Math.round(rx * 0.32)), cy = top + dh / 2;
          l.globalCompositeOperation = 'lighter'; glow(sx, cy, Math.max(dw, dh) / 2 + 6, 'rgba(90,230,190,A)', 0.1 + Math.sin(s.t * 5 + a.phase) * 0.04); l.globalCompositeOperation = 'source-over';
          l.strokeStyle = 'rgba(10,40,32,0.55)'; l.lineWidth = 2; l.beginPath(); l.ellipse(sx, fy + 1, rx, ry, 0, 0, Math.PI * 2); l.stroke();
          l.strokeStyle = 'rgba(127,240,200,0.75)'; l.lineWidth = 1; l.setLineDash([3, 2]); l.lineDashOffset = -s.t * 10;
          l.beginPath(); l.ellipse(sx, fy, rx, ry, 0, 0, Math.PI * 2); l.stroke(); l.setLineDash([]);
          for (let i = 0; i < 3; i++) {   // three rune marks riding the ring
            const an = s.t * 1.4 + i * Math.PI * 2 / 3 + a.phase, x = Math.round(sx + Math.cos(an) * rx), y = Math.round(fy + Math.sin(an) * ry);
            l.fillStyle = '#0f3a30'; l.fillRect(x - 1, y - 2, 3, 4);
            l.fillStyle = Math.sin(an) > 0 ? '#dcfff2' : '#7ff0c8'; l.fillRect(x, y - 2, 1, 4); l.fillRect(x - 1, y - 1 + (i % 2) * 2, 1, 1); l.fillRect(x + 1, y - 1 + ((i + 1) % 2) * 2, 1, 1);
          }
        }
        // crown marker, and the gift's sign beside it
        l.fillStyle = '#ffd54a'; const cy0 = top - 5;
        l.fillRect(sx - 3, cy0 + 1, 7, 2); l.fillRect(sx - 3, cy0 - 1, 1, 2); l.fillRect(sx, cy0 - 2, 1, 3); l.fillRect(sx + 3, cy0 - 1, 1, 2);
        if (tr) eliteSign(tr, sx + 7, cy0 - 2);
        if (a.dazeT > 0.1 && !ice) dazeStars(sx, top + 3, s.t * 5 + a.phase, 2);   // wheeling round its crown
        continue;
      }
      if (a.rollV > 0 || (a.rollA && s.giant && s.giant.st === 'doze' && a.dazeT > 0.12)) {   // «Спящий великан»: head over heels, or laid out after it
        rollFoe(s, a, d, sx, sy, sz, fr, ice, h.x < a.x);
        continue;
      }
      if (a.huskHp > 0) {   // Элита-матрёшка: a foe in one of her shells
        const top = drawHusked(s, a, d, sx, sy + bob, lift, sz, fr, ice, h.x < a.x);
        if (a.dazeT > 0.1 && !ice) dazeStars(sx, top + 3, s.t * 5 + a.phase, 1);
        continue;
      }
      const charging = a.state === 'windup' || a.state === 'dash' || a.state === 'rest' || a.state === 'aim' || a.state === 'rush';
      const flip = a.jigT > 0 && !a.net ? a.jigK % 2 === 0 : a.gazeT > 0 && !a.net ? a.gazeX < a.x : a.rideP === 'fall' ? Math.floor(s.t * 14 + a.rideI) % 2 === 0 : a.net ? Math.floor(s.t * 2.2 + a.phase * 3) % 2 === 0 : a.hurl && a.hurl.ph === 'air' ? Math.floor(a.hurl.t * 10) % 2 === 0 : a.lasso && a.lasso.ph !== 'pull' ? Math.floor(a.lasso.t * 12) % 2 === 0 : charging || d.thief || d.watch || d.chain || (d.dive && a.state !== 'sky') || (d.hook && a.state) || (d.sting && a.state) || (d.blast && a.state) || (d.blow && a.state) || (d.eat && a.gem) || (d.sap && a.state) || (d.siege && a.state) || (d.lens && a.state) || (d.jet && a.state) || (d.prowl && a.state) || (d.howl && a.state) || a.den > 0 || (d.hear && a.state) || d.plague || a.gan > 0 || (d.jab && a.state && a.state !== 'stand' && a.state !== 'rest') || d.elk || d.skate || a.fearT > 0 || a.lost ? a.cdx < 0 : h.x < a.x;   // the magpie faces where it flies, an angler down his line
      const jit = (a.fearT > 0 && !ice && Math.floor(s.t * 20 + a.id) % 3 === 0) || (a.state === 'windup' && !ice && !hop) || (d.elk && a.state === 'tell' && !ice) || (d.blast && a.state === 'swell' && !ice && a.stateT < d.blast.fuse * 0.65) || (d.song && a.state === 'wake' && !ice) || (d.egg && a.hatchT < d.egg.crack && !ice && Math.floor(s.t * (8 + 16 * (1 - a.hatchT / d.egg.crack))) % 3 === 0) || a.state === 'slam' || a.state === 'aim' || a.state === 'roar' || a.state === 'root' || (a.state === 'heft' && a.stateT < CONFIG.guardThrow.heft * 0.7) ? (Math.floor(s.t * 30) % 2 ? 1 : -1) : 0;
      const raise = a.state === 'slam' ? Math.round((1 - a.stateT / d.slam.windup) * 5) : a.state === 'heft' ? Math.round((1 - a.stateT / CONFIG.guardThrow.heft) * 3) : 0;   // rising up before the blow (or the throw)
      const afr = d.egg ? Math.min(2, Math.floor(Math.max(0, 1 - a.hatchT / d.egg.hatch) * 3)) : d.song ? (a.state === 'sing' ? 1 + Math.floor(s.t * 8) % 2 : a.state === 'wake' ? 1 : 0) : hop ? hfr : d.prowl ? (ice || a.state === 'rest' ? 0 : a.state === 'crouch' ? 2 : a.state === 'leap' ? 3 : fr % 2) : d.howl || a.den > 0 ? packFrame(a, d, ice, s.t, fr): d.gaggle ? gooseFrame(a, ice, s.t, fr) : d.plague ? locustFrame(a, d.plague, s.plague, s.t, ice): d.gaze ? crowFrame(a, d.gaze, ice) : d.toss ? harvFrame(a, fr) : d.jab ? heronFrame(a, ice, s.t) : d.elk ? elkFrame(a, ice, s.t, fr) : d.hear ? (ice ? 0 : a.state === 'listen' ? 2 : a.state === 'sniff' ? 3 + Math.floor(s.t * 5 + a.phase) % 2 : a.state === 'run' ? Math.floor(s.t * 16 + a.phase) % 2 : fr % 2) : d.thief ? (a.state === 'perch' || ice ? 0 : 1 + Math.floor(s.t * 12 + a.phase) % 3)
        : ice ? fr : d.lens && a.state ? (a.state === 'focus' ? Math.floor(s.t * 6 + a.phase) : 0) : d.jet && a.state ? (a.state === 'pump' ? Math.floor(s.t * 5 + a.phase) : 0) : d.skate ? (a.skT < d.skate.push ? 2 : a.skT > d.skate.push + d.skate.glide - 0.14 ? 1 : 0) : d.siege ? (a.state === 'span' ? Math.floor(s.t * 5 + a.phase) : a.state === 'sight' && a.aimLock ? 1 : a.state ? 0 : fr) : d.sap ? (a.state === 'run' || a.state === 'flee' ? Math.floor(s.t * 14 + a.phase) : a.state === 'plant' ? Math.floor(s.t * 12) : a.state ? 0 : fr) : a.state === 'dash' || a.state === 'rush' ? Math.floor(s.t * 16) : d.dive ? Math.floor(s.t * 4 + a.phase) : d.watch ? (a.state === 'turn' ? 0 : a.state === 'horn' ? Math.floor(s.t * 12) : fr) : a.state ? 0 : fr;   // a vulture's slow wingbeat
      if (slowed && SLOW_RING[a.slowBy] && !d.dive && !d.float && !d.ghost && !d.wobble) pxEllipse(l, sx, sy + sz.h / 2 - 1, Math.max(4, Math.round(sz.w * 0.4)), 1.6, SLOW_RING[a.slowBy]);   // rime (or star dust, or rune light) on the ground at its feet
      if (d.thief && !ice) glow(sx, sy + bob, 16, 'rgba(255,214,90,A)', 0.22 + Math.sin(s.t * 8) * 0.08);   // the hoard glints
      if (d.tongue && a.bellyT > 0 && !ice) glow(sx, sy + bob + 2, 10, 'rgba(255,110,200,A)', 0.45 * Math.min(1, a.bellyT / 0.5) * (0.8 + 0.2 * Math.sin(s.t * 12)));   // Жабий язык: the swallowed spell glows in its belly
      if (d.hear && a.state === 'listen' && !ice) {   // Слепыш: it listens, ears spread; faint rings of hearing ripple out from them
        for (const sg of [-1, 1]) for (let i = 0; i < 2; i++) {
          const q = (s.t * 1.6 + i / 2 + a.phase) % 1, R = 3 + q * 6, ex = sx + sg * 5 + (flip ? -1 : 1), ey = sy + bob - 5;
          l.strokeStyle = `rgba(244,210,200,${(0.75 * (1 - q)).toFixed(3)})`; l.lineWidth = 1;
          l.beginPath(); l.arc(ex, ey, R, sg > 0 ? -0.7 : Math.PI - 0.7, sg > 0 ? 0.7 : Math.PI + 0.7); l.stroke();
        }
      }
      if (d.hear && a.state === 'run' && !ice) {   // ...and at the run it throws earth up behind it
        for (let i = 0; i < 3; i++) {
          const q = (s.t * 4 + i / 3 + a.phase) % 1, bx = sx + (flip ? 1 : -1) * (6 + q * 7), by = sy + 5 - q * 4 + (hash(i, Math.floor(s.t * 4 + a.phase)) - 0.5) * 3;
          l.fillStyle = `rgba(120,96,80,${(0.8 * (1 - q)).toFixed(3)})`; l.fillRect(Math.round(bx), Math.round(by), q < 0.3 ? 2 : 1, q < 0.3 ? 2 : 1);
        }
      }
      if (d.sap && (a.state === 'light' || a.state === 'run') && !ice) {   // Гоблин-подрывник: the fuse of the charge he hugs fizzes
        const fx0 = sx + (flip ? -6 : 6), fy0 = sy + bob - 4;
        l.globalCompositeOperation = 'lighter'; glow(fx0, fy0, 8, 'rgba(255,190,80,A)', 0.5 + Math.sin(s.t * 40) * 0.2); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 3; i++) {
          const q = (s.t * 3 + i / 3 + a.phase) % 1;
          l.fillStyle = q < 0.4 ? '#fff0b0' : '#ff8a3a';
          l.fillRect(Math.round(fx0 + (hash(i, Math.floor(s.t * 12)) - 0.5) * 6 * q), Math.round(fy0 - q * 6), 1, 1);
        }
      }
      if (d.egg && !ice) {   // Жаркое яйцо: the heat throbs round it, quicker and brighter as it nears hatching
        const k = Math.max(0, 1 - a.hatchT / d.egg.hatch);
        l.globalCompositeOperation = 'lighter';
        glow(sx, sy + 1, 7 + 7 * k, 'rgba(255,110,30,A)', (0.25 + 0.45 * k) * (0.75 + 0.25 * Math.sin(s.t * (4 + 18 * k) + a.phase)));
        l.globalCompositeOperation = 'source-over';
      } else if (d.lay && !ice) {   // Пепельная наседка: her craw glows, brightest while she squats
        l.globalCompositeOperation = 'lighter';
        glow(sx + (flip ? -4 : 4), sy + 3, a.state === 'squat' ? 14 : 9, 'rgba(255,120,40,A)', a.state === 'squat' ? 0.5 : 0.25);
        l.globalCompositeOperation = 'source-over';
      } else if (d.blast && !ice) {   // Жаробрюх: its belly glows through the cracks; swelling, hotter and faster to throb
        const q = a.state === 'swell' ? 1 - a.stateT / d.blast.fuse : 0;
        l.globalCompositeOperation = 'lighter';
        glow(sx, sy - 1, 9 + 12 * q, 'rgba(255,110,30,A)', (0.2 + 0.45 * q) * (0.8 + 0.2 * Math.sin(s.t * (5 + 30 * q) + a.phase)));
        l.globalCompositeOperation = 'source-over';
      }
      if (d.slam && a.rage && !ice) {   // Страж в ярости: a red heat throbs round it and cinders rise off its shoulders
        l.globalCompositeOperation = 'lighter';
        glow(sx, sy - 2, sz.w * 1.3, 'rgba(255,70,40,A)', 0.34 + Math.sin(s.t * 10) * 0.1);
        l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 9; i++) {
          const q = (s.t * 1.2 + i / 9 + a.phase) % 1, big = q < 0.55;
          l.fillStyle = big ? '#ffb04a' : '#ff5a2a';
          l.fillRect(Math.round(sx - sz.w * 0.4 + ((i * 7) % Math.max(1, Math.round(sz.w * 0.8)))), Math.round(sy - sz.h * 0.3 - q * sz.h * 0.8), big ? 2 : 1, big ? 2 : 1);
        }
      }
      const fade = d.lord && a.state === 'fade' ? 1 - 0.85 * (1 - a.stateT / d.lord.step.fade) : d.lord && a.state === 'emerge' ? 0.15 + 0.85 * (1 - a.stateT / d.lord.step.emerge) : null;
      if (fade !== null) {   // melting into the dark or stepping out of it: wisps rise off him
        l.globalCompositeOperation = 'lighter'; glow(sx, sy, 30, 'rgba(150,90,230,A)', 0.3 * (1 - fade) + 0.1); l.globalCompositeOperation = 'source-over';
        l.fillStyle = '#2a1640';
        for (let i = 0; i < 6; i++) { const q = (s.t * 1.7 + i / 6) % 1; l.fillRect(Math.round(sx - 12 + ((i * 9) % 24)), Math.round(sy + 14 - q * 34), 2, 3); }
      }
      const heave = d.roll && a.state === 'heave' && !ice, rooting = d.snare && a.state === 'root' && !ice, rearing = d.sting && a.state === 'sting' && !ice;
      const swelling = d.blast && a.state === 'swell' && !ice;   // Жаробрюх puffing up: a bigger body, frame by how far the fuse has burnt
      const rear = rearing ? Math.round((SP.scorpionSting[0].h - sz.h) / 2) : swelling ? Math.round((SP.bloaterSwell[0].h - sz.h) / 2) : 0;   // the taller pose keeps its feet where they were
      const curled = d.quills && a.state === 'curl' && !ice;   // Колючий ёж: rays mark where each quill will fly, growing out to their reach
      if (curled) {
        const Q = d.quills, k = Math.min(1, 1 - a.stateT / Q.tell), reach = Q.speed * Q.life * PPU, oy = sy - 3 * PPU;
        for (let i = 0; i < Q.n; i++) {
          const an = a.phase + i / Q.n * Math.PI * 2, c = Math.cos(an), sn = Math.sin(an);
          for (let r = 9; r < 9 + (reach - 9) * k; r += 7) {
            l.fillStyle = `rgba(255,${150 - Math.round(r / reach * 60)},90,${0.55 - 0.3 * r / reach})`;
            l.fillRect(Math.round(sx + c * r) - 1, Math.round(oy + sn * r) - 1, 2, 2);
          }
        }
      }
      const pose = d.gaggle ? goosePose(a) : d.plague ? locustPose(a, d.plague, s.plague) : a.state === 'ringset' ? 'wolfSet' : a.state === 'ringdown' ? 'wolfDown' : d.moth && a.litT > 0 && !ice ? 'firemothLit' : heave ? 'yetiHeave' : rooting ? 'rootlingCast' : rearing ? 'scorpionSting' : swelling ? 'bloaterSwell' : curled ? 'hedgehogCurl' : d.dive && a.state === 'dive' && !ice ? 'vultureDive' : d.dive && a.state === 'feed' ? 'vultureFeed' : d.watch && a.state === 'horn' && !ice ? 'sentryHorn' : body;
      const pfr = d.dive && a.state === 'feed' ? (ice || Math.floor(s.t * 2.5 + a.phase * 3) % 3 === 0 ? 1 : 0) : a.state === 'slam' ? 0 : swelling ? Math.min(2, Math.floor((1 - a.stateT / d.blast.fuse) * 3)) : curled ? (a.stateT < d.quills.tell * 0.5 ? 1 : 0) : heave ? Math.floor(s.t * 6) : rooting ? Math.floor(s.t * 10) : rearing ? Math.floor(s.t * 8) : d.whirl && (a.state === 'whirl' || a.state === 'wind') && !ice ? Math.floor(s.t * (a.state === 'whirl' ? 10 : 5)) : afr, py = sy + bob - lift - raise - rear;
      const hard = a.flash > 0 && !a.soft, alpha = fade !== null ? fade : d.ghost ? 0.85 : d.prowl && !a.state && !ice && Math.hypot(a.x - h.x, a.y - h.y) > d.prowl.near ? d.prowl.hide : a.restless && !ice ? 0.72 : undefined;
      if (s.stats.shove > 0 && !a.boss && !ice) {   // Медвежья лапа: a foe sent flying trails streaks of dust behind it
        const kv = Math.hypot(a.kbx, a.kby), P = CONFIG.hero.paw;
        if (kv > P.min) {
          const ux = a.kbx / kv, uy = a.kby / kv, cx = sx + jit - ux * sz.w * 0.35, cy = py - uy * sz.h * 0.2, len = Math.min(22, 6 + kv * 0.06);
          l.fillStyle = '#efe6d2';
          for (const [o, f] of [[-0.28, 0.7], [0, 1], [0.28, 0.8]]) for (let i = 0; i < len * f; i++) {
            l.globalAlpha = Math.min(0.9, (kv - P.min) / 90 + 0.45) * (1 - i / (len * f));
            l.fillRect(Math.round(cx - ux * i - uy * o * sz.h), Math.round(cy - uy * i + ux * o * sz.h), 1, 1);
          }
          l.globalAlpha = 1;
        }
      }
      if (d.moth && a.litT > 0 && !ice) {   // Огнёвка alight: a halo of fire round it (throbbing faster as its fire runs out), sparks trailing
        const end = a.litT < 1, k = end ? 0.75 + 0.25 * Math.sin(s.t * 40) : 0.8 + 0.2 * Math.sin(s.t * 14 + a.phase);
        l.globalCompositeOperation = 'lighter'; glow(sx + jit, py, (end ? 13 : 10) * k, 'rgba(255,140,40,A)', 0.55 * k); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 4; i++) {
          const q = (s.t * 3 + i / 4 + a.phase) % 1, ox = Math.round(-a.cdx * q * 12 + Math.sin(i * 2.3 + a.phase) * 2), oy = Math.round(q * 8 - 3);
          l.fillStyle = q < 0.35 ? '#fff3b8' : q < 0.7 ? '#ffb040' : '#a8401a'; l.fillRect(Math.round(sx + jit) + ox, Math.round(py) + oy, 1, 1);
        }
      }
      if (d.chainBall) convictBall(a, X, Y, sx + jit, py, sz.h / 2, flip, false);
      const waxT = a.waxAt === undefined || ice ? 9 : s.t - a.waxAt;   // Восковая кукла: pricked, it goes waxen a moment
      spr(pose, pfr, sx + jit, py, flip, waxT < DOLL.wax ? 'wax' : hard ? true : ice ? 'ice' : slowed && a.slowBy === 'ice' ? 'frost' : false, alpha);
      if (waxT < DOLL.wax) waxPin(sx + jit, py, sz.h, waxT);
      if (a.gan > 0 && !ice) gooseSigns(s, a, sx + jit, py, sz, flip);   // Гуси
      if (d.lens && (a.state === 'lift' || a.state === 'focus') && !ice) {   // Солнцелов: the lens catches the sun, brighter as he lifts it
        const [lx, ly] = lensAt(a, sx + jit, py, flip), k = a.state === 'focus' ? 1 : 1 - a.stateT / d.lens.set;
        l.globalCompositeOperation = 'lighter'; glow(lx, ly, 5 + 6 * k, 'rgba(255,230,140,A)', (0.35 + 0.45 * k) * (0.85 + 0.15 * Math.sin(s.t * 20))); l.globalCompositeOperation = 'source-over';
      }
      if (d.jet && (a.state === 'pump' || a.state === 'blow') && !ice && !a.elite && pose === 'bellowsSet') {   // Горнодув: the nozzle's mouth heats as he pumps
        const sp = SP.bellowsSet[0], nx = Math.round(sx + jit - sp.w / 2) + (flip ? sp.w - 1 - BELLOWS_TIP[0] : BELLOWS_TIP[0]) + 0.5, ny = Math.round(py - sp.h / 2) + BELLOWS_TIP[1] + 0.5;
        const k = a.state === 'blow' ? 1 : 1 - a.stateT / d.jet.set;
        l.globalCompositeOperation = 'lighter'; glow(nx, ny, 3 + 5 * k, 'rgba(255,160,60,A)', 0.3 + 0.5 * k); l.globalCompositeOperation = 'source-over';
      }
      // a scorch (the holy flame's tick, a burn): a pale wash over its own colours, not the white of a blow, so a crowd
      // standing in the flame round the hero doesn't pulse into a white cloud every tick
      if (a.flash > 0 && a.soft) spr(pose, pfr, sx + jit, py, flip, true, (alpha ?? 1) * 0.4 * Math.min(1, a.flash / 0.1));
      if (a.restless && !ice && !hard) {   // «Неупокоенные»: a pale shade: a cold wash over it, a chill glow, motes of grave-light drifting up off it
        spr(pose, pfr, sx + jit, py, flip, true, 0.24 + Math.sin(s.t * 3 + a.id) * 0.06);
        l.globalCompositeOperation = 'lighter'; glow(sx, py, Math.max(10, sz.w * 0.8), 'rgba(140,200,255,A)', 0.16); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 3; i++) {
          const q = (s.t * 0.9 + i / 3 + a.id * 0.137) % 1;
          l.fillStyle = q < 0.5 ? 'rgba(220,240,255,0.8)' : `rgba(150,200,255,${(0.9 * (1 - q)).toFixed(2)})`;
          l.fillRect(Math.round(sx - sz.w * 0.3 + ((i * 5 + a.id) % Math.max(1, Math.round(sz.w * 0.6))) + Math.sin(q * 6 + i) * 1.5), Math.round(py + sz.h * 0.2 - q * sz.h * 0.9), 1, q < 0.3 ? 2 : 1);
        }
      }
      if (slowed) slowSpecks(a, sx + jit, sy + bob - lift, sz.w, sz.h, s.t);
      if (d.gaze && a.state === 'hop' && !ice) {   // Пугало: its eyes burn while it hops at his back
        const ey = py - sz.h / 2 + 7 + (pfr === 1 || pfr === 3 ? 1 : 0);
        l.globalCompositeOperation = 'lighter'; glow(sx + jit, ey, 5, 'rgba(255,150,50,A)', 0.28 + Math.sin(s.t * 12 + a.phase) * 0.08); l.globalCompositeOperation = 'source-over';
      }
      if (a.trapT > 0) {   // Волчий капкан, «Забытые капканы»: the shut jaws on its feet, in front of it; else Ловчий аркан's rope round it
        let jaw = null;
        for (const k of s.traps) if (k.foe === a.id && !k.armed && !k.open && !k.dead) { jaw = k; break; }
        if (jaw) spr('trap', jaw.wild ? 3 : 1, X(jaw.x), Y(jaw.y) - 2);
        else boundCoils(sx, py, sz.w, sz.h);
      }
      if (d.howl && a.state === 'howl' && !ice) {   // Седая волчица: her howl goes out in thin rings from her muzzle to the sky
        const mx = sx + (flip ? -1 : 1) * 10, my = py - Math.round(sz.h / 2) + 2;
        for (let i = 0; i < 3; i++) {
          const q = (s.t * 1.5 + i / 3) % 1, R = 4 + q * 26, m = flip ? Math.PI + 0.9 : -0.9;
          l.strokeStyle = `rgba(24,30,58,${(0.5 * (1 - q)).toFixed(3)})`; l.lineWidth = 2;
          l.beginPath(); l.arc(mx, my + 1, R, m - 0.75, m + 0.75); l.stroke();
          l.strokeStyle = `rgba(240,246,255,${(0.95 * (1 - q)).toFixed(3)})`; l.lineWidth = q < 0.5 ? 2 : 1;
          l.beginPath(); l.arc(mx, my, R, m - 0.75, m + 0.75); l.stroke();
        }
      }
      if (a.state === 'ringset' && !ice) glow(sx + (flip ? -8 : 8), py + 2, 4, 'rgba(150,230,255,A)', 0.5 + 0.25 * Math.sin(s.t * 18));   // eyes alight, ready to spring
      if (a.dazeT > 0.1 && !ice && !a.boss && !a.hurl && !a.lasso && !a.bub) dazeStars(sx + jit, py - sz.h / 2 - 3, s.t * 5 + a.phase);
      if (a.state === 'ringdown' && !ice) {   // seeing stars
        for (let i = 0; i < 3; i++) {
          const an = s.t * 5 + i / 3 * Math.PI * 2 + a.phase, x = Math.round(sx + (flip ? -8 : 8) + Math.cos(an) * 6), y = Math.round(py - 4 + Math.sin(an) * 2);
          l.fillStyle = '#5a4210'; l.fillRect(x - 1, y + 1, 3, 1);
          l.fillStyle = Math.sin(an) > 0 ? '#fff0a0' : '#e0b040';
          l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);
        }
      }
      if (d.chainBall) {
        convictBall(a, X, Y, sx + jit, py, sz.h / 2, flip, true);
        if (a.state === 'dizzy' && !ice) {   // reeling after the whirl: three little stars wheel round his head
          for (let i = 0; i < 3; i++) {
            const an = s.t * 5 + i / 3 * Math.PI * 2, x = Math.round(sx + Math.cos(an) * 7), y = Math.round(py - sz.h / 2 - 1 + Math.sin(an) * 2);
            l.fillStyle = Math.sin(an) > 0 ? '#ffe08a' : '#c9a640';
            l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);
          }
        }
      }
      if (d.slam && a.state === 'heft' && !ice) {   // Глыба стража: a boulder tears out of the ground at its feet and goes up over its head
        const k = Math.min(1, 1 - a.stateT / CONFIG.guardThrow.heft), gy = sy + Math.round(sz.h / 2) - 1, top = py - Math.round(sz.h / 2) - 7;
        const up = k < 0.3 ? 0 : (k - 0.3) / 0.7, e2 = 1 - (1 - up) * (1 - up), side = flip ? -1 : 1;
        const bx = sx + jit + side * Math.round((1 - e2) * 11), by = k < 0.3 ? gy - 6 + Math.round((1 - k / 0.3) * 14) : Math.round(gy - 6 - (gy - 6 - top) * e2);
        const hx = sx + side * 11;
        if (k < 0.7) {   // the ground breaks open where it comes out, clods and dust kick up
          const q = k / 0.7, T = BOULDER_TINT[a.type] || BOULDER_TINT.golem;
          pxEllipse(l, hx, gy + 1, 12, 3.5, `rgba(20,14,10,${(0.55 * (1 - q * 0.6)).toFixed(3)})`);
          l.fillStyle = `rgba(20,14,10,${(0.7 * (1 - q)).toFixed(3)})`;
          for (let i = 0; i < 4; i++) { const ca = i * 1.6 + 0.3; for (let r = 9; r < 15; r++) l.fillRect(Math.round(hx + Math.cos(ca) * r), Math.round(gy + 1 + Math.sin(ca) * r * 0.3), 1, 1); }
          for (let i = 0; i < 9; i++) {
            const dxp = (i - 4) * (2 + q * 4), hh = Math.sin(Math.min(1, q * 1.4) * Math.PI) * (6 + (i % 3) * 4);
            l.globalAlpha = 1 - q * 0.7; l.fillStyle = i % 3 === 2 ? T[2] : i % 2 ? T[0] : T[1];
            l.fillRect(Math.round(hx + dxp), Math.round(gy - hh), i % 3 ? 2 : 3, i % 3 ? 2 : 3);
          }
          l.globalAlpha = 1;
        }
        if (k < 0.3) { l.save(); l.beginPath(); l.rect(bx - 12, by - 12, 24, gy + 1 - (by - 12)); l.clip(); drawBoulder(bx, by, a.type, 0); l.restore(); }
        else drawBoulder(bx, by, a.type, 0);
      }
      if (d.song && (a.state === 'wake' || a.state === 'sing') && !ice) {   // Поющий лик: its eyes and the sign on its brow kindle
        l.globalCompositeOperation = 'lighter';
        for (const ox of [-3.5, 3.5]) glow(sx + ox, sy, 4, 'rgba(255,214,90,A)', 0.5);
        glow(sx, sy - 6, 6, 'rgba(255,214,90,A)', 0.4 + Math.sin(s.t * 12) * 0.15);
        l.globalCompositeOperation = 'source-over';
      }
      if (d.chain && a.head && !ice) {   // Жильный многоног: the head's eyes glow like its veins
        l.globalCompositeOperation = 'lighter'; glow(sx + (flip ? -4 : 4), sy + 1, 5, 'rgba(86,216,226,A)', 0.3 + Math.sin(s.t * 7 + a.phase) * 0.1); l.globalCompositeOperation = 'source-over';
      }
      if (rearing) {   // venom gathers on the raised sting
        l.globalCompositeOperation = 'lighter';
        glow(sx + (flip ? -5 : 5), sy - rear - 6, 6, 'rgba(190,255,80,A)', 0.25 + 0.4 * (1 - a.stateT / d.sting.windup));
        l.globalCompositeOperation = 'source-over';
      }
      if (d.eat && a.belly > 0 && !ice) {   // Рудоед: the gems in his sac glow, brighter the more he has swallowed
        l.globalCompositeOperation = 'lighter';
        glow(sx + jit + (flip ? 1 : -1) * Math.round(sz.w * 0.06), sy + bob - lift - Math.round(sz.h * 0.1), Math.round(sz.w * 0.4), 'rgba(120,170,255,A)', Math.min(0.55, 0.15 + a.belly * 0.015) + Math.sin(s.t * 5 + a.phase) * 0.05);
        l.globalCompositeOperation = 'source-over';
      }
      if (d.lamp && !ice) {   // the dead miner's lamp still burns on his helmet; a sentry's lantern, held low while he blows
        const lp = d.watch && a.state === 'horn' ? [4, 7] : d.lamp, dim = a.restT > 0 ? 0.45 : 1;
        l.globalCompositeOperation = 'lighter';
        glow(sx + jit + (flip ? -lp[0] : lp[0]), sy + bob - lift + lp[1], 7, 'rgba(255,214,120,A)', (0.4 + Math.sin(s.t * 9 + a.phase * 6) * 0.08) * dim);
        l.globalCompositeOperation = 'source-over';
      }
      if (d.watch && !ice) {   // Мёртвый дозорный: an eye-bar over his hat fills while the hero stands in his light; a red «!» as he blows
        const tx = Math.round(sx + jit), ty = Math.round(sy + bob - lift - sz.h / 2) - 4;
        if (a.state === 'horn') {
          if (Math.floor(s.t * 8) % 2 === 0) { l.fillStyle = '#1a1020'; l.fillRect(tx - 2, ty - 10, 4, 10); l.fillStyle = '#ff5a4a'; l.fillRect(tx - 1, ty - 9, 2, 5); l.fillRect(tx - 1, ty - 3, 2, 2); }
        } else if (a.eye > 0) {
          const k = Math.min(1, a.eye / d.watch.spot);
          l.fillStyle = '#1a1020'; l.fillRect(tx - 7, ty - 4, 14, 4);
          l.fillStyle = k > 0.6 ? '#ff8a4a' : '#ffd27a'; l.fillRect(tx - 6, ty - 3, Math.max(1, Math.round(12 * k)), 2);
        }
      }
      if (a.psnT > 0 && !ice) {   // Гриб-пылевик: poisoned, it stands in a sickly haze and green bubbles rise off it, one a layer (five at most)
        const n = Math.min(5, a.psn || 1), fa = Math.min(1, a.psnT / 0.5), top = sy + bob - lift - raise;
        pxEllipse(l, sx, sy + sz.h / 2 - 1, Math.max(4, Math.round(sz.w * 0.42)), 1.8, `rgba(150,205,60,${(0.45 * fa).toFixed(2)})`);
        for (let i = 0; i < n; i++) {
          const q = (s.t * 0.7 + i / n + a.phase * 0.31) % 1, x = Math.round(sx + jit + (hash(i, Math.floor(a.phase * 97)) - 0.5) * sz.w * 0.8), y = Math.round(top + sz.h * 0.25 - q * sz.h * 0.85);
          l.globalAlpha = fa * (q < 0.8 ? 1 : (1 - q) * 5);
          l.fillStyle = '#26360c'; l.fillRect(x - 1, y - 1, 4, 4);
          l.fillStyle = q < 0.5 ? '#8fcf34' : '#b8e65a'; l.fillRect(x, y, 2, 2);
          l.fillStyle = '#f0ffc0'; l.fillRect(x, y, 1, 1);
        }
        l.globalAlpha = 1;
      }
      if (a.burnT > 0 && !ice) {   // set alight by the holy flame: small tongues of fire lick up off it
        const n = sz.w > 40 ? 3 : sz.w > 22 ? 2 : 1, fa = Math.min(1, a.burnT / 0.4);
        for (let i = 0; i < n; i++) {
          const ox = n === 1 ? 0 : (i / (n - 1) - 0.5) * sz.w * 0.5, oy = -sz.h * (0.15 + 0.12 * ((i + 1) % 2));
          spr('flame', Math.floor(s.t * 10 + a.phase * 7 + i * 2), sx + jit + ox, sy + bob - lift - raise + oy, i % 2 === 1, false, 0.85 * fa);
        }
      }
      if (heave) heldSnowball(a, d, sx, sy - Math.floor(sz.h / 2), 1);
      if (d.ring && a.state === 'tell' && !ice) {   // Кварцевый звонарь: the raised fork rings, white light swelling at its prongs
        const q = 1 - a.stateT / d.ring.tell, fy = sy + bob - Math.floor(sz.h / 2) + 2, fx = sx + (flip ? -1 : 1);
        l.globalCompositeOperation = 'lighter'; glow(fx, fy, 8 + q * 8, 'rgba(190,160,255,A)', 0.35 + q * 0.5); l.globalCompositeOperation = 'source-over';
        l.strokeStyle = `rgba(230,220,255,${(0.3 + 0.6 * q).toFixed(2)})`; l.lineWidth = 1;
        for (const k of [0, 1]) { const rr = 4 + ((s.t * 14 + k * 4) % 8); l.beginPath(); l.arc(fx, fy, rr, Math.PI * 1.1, Math.PI * 1.9); l.stroke(); }
      }
      if (d.muck && a.state === 'gather' && !ice) muckBlob(sx, sy + bob - Math.floor(sz.h / 2) - 3, 1 - a.stateT / d.muck.windup, s.t);   // Кикимора gathers her clump of mire
      if (d.hook && a.state !== 'reel') lureBulb(sx + (flip ? -1 : 1) * Math.round(d.hook.lure[0] * PPU), sy + bob + Math.round(d.hook.lure[1] * PPU), ice ? 0 : a.state === 'lure' ? 1 - a.stateT / d.hook.windup : 0, s.t * 4 + a.phase);
      if (a.state === 'raise' && !ice) {   // the skull on the staff blazes while the priest calls
        const k = 1 - a.stateT / d.raise.windup, [ox, oy] = d.raise.hand;
        l.globalCompositeOperation = 'lighter';
        glow(sx + (flip ? -ox : ox), sy + bob + oy, 5 + k * 10, 'rgba(120,255,110,A)', 0.4 + k * 0.45);
        l.globalCompositeOperation = 'source-over';
      }
      if (a.swimT > 0 && !ice) {   // Тонкий лёд: in the water up to the chest, rings going out round it
        const hh = sz.h * (a.elite ? 1.7 : 1), ww = sz.w * (a.elite ? 1.7 : 1), S = Math.round(hh * 0.3 * swimDip(a)), wl = Math.round(sy + bob + hh / 2) - 1;
        pxEllipse(l, sx, wl + S / 2 + 1, Math.round(ww * 0.6), Math.round(S / 2) + 2, '#21425f');
        const rr = (s.t * 1.6 + a.phase) % 1;
        l.strokeStyle = `rgba(214,236,255,${(0.8 * (1 - rr)).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(sx, wl + 1, ww * (0.45 + rr * 0.4), 2 + rr * 2, 0, 0, Math.PI * 2); l.stroke();
      }
      if (a.bkhT > s.t && !ice) {   // Бархан: a heap of sand up to the waist
        const hh = sz.h * (a.elite ? 1.7 : 1), ww = sz.w * (a.elite ? 1.7 : 1), S = Math.round(hh * 0.2 * bkhSunk(s, a)), wl = Math.round(sy + bob + hh / 2), rx = Math.round(ww * 0.5) + 1, up = Math.round(S * 0.9) + 2, dn = S + 1;
        for (let y = -up; y <= dn; y++) {   // a low heap, lit from the left; its foot hides what is under the ground
          const v = (y + up) / (up + dn), w = Math.round(rx * (0.35 + 0.65 * Math.sqrt(v))) - (y === dn ? 2 : 0);
          l.fillStyle = y === dn ? '#6e4a28' : y < 1 - up ? '#fdf0c8' : v < 0.35 ? '#ecd29c' : v < 0.7 ? '#d6b47a' : '#c09a62'; l.fillRect(sx - w, wl + y, w * 2, 1);
          const e = Math.round(w * 0.45); if (y > -up) { l.fillStyle = y === dn ? '#54361c' : v < 0.5 ? '#b48e58' : '#a07844'; l.fillRect(sx + e, wl + y, w - e, 1); }
        }
        for (let i = 0; i < 7; i++) { l.fillStyle = i % 2 ? '#fdf0c8' : '#8c6638'; l.fillRect(Math.round(sx + (hash(i, 3) - 0.5) * rx * 1.4), Math.round(wl + dn * 0.7 - hash(i, 8) * (up + dn) * 0.7), 1, 1); }
      }
      if (d.peck && a.state === 'peck' && !ice) {   // Грач на огонёк: speed lines trail the rook diving at a glow
        const ux = a.cdx || 0, uy = a.cdy || 0, cx = sx, cy = sy + bob - lift;
        for (let i = -1; i <= 1; i++) {
          const ox = -uy * i * 3, oy = ux * i * 3, L = i === 0 ? 14 : 9;
          const x0 = Math.round(cx - ux * 6 + ox) + 0.5, y0 = Math.round(cy - uy * 6 + oy) + 0.5, x1 = Math.round(cx - ux * (6 + L) + ox) + 0.5, y1 = Math.round(cy - uy * (6 + L) + oy) + 0.5;
          l.strokeStyle = 'rgba(16,10,22,0.55)'; l.lineWidth = 3; l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
          l.strokeStyle = 'rgba(235,228,255,0.7)'; l.lineWidth = 1; l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
        }
      }
      if ((a.state === 'cast' || a.state === 'spin') && !ice) {
        const k = a.state === 'spin' ? 0.8 : 1 - a.stateT / (d.ranged || d.lord).windup;
        const hand = d.lord ? [14, -21] : d.ranged.hand || [6, -10], ox = hand[0], oy = hand[1];
        l.globalCompositeOperation = 'lighter';
        glow(sx + (flip ? -ox : ox), sy + bob + oy, (d.lord ? 8 : 4) + k * (d.lord ? 14 : 8), d.ranged && d.ranged.arrow ? 'rgba(255,200,120,A)' : d.ranged && d.ranged.hex ? 'rgba(150,215,255,A)' : 'rgba(255,60,110,A)', (d.ranged && d.ranged.arrow ? 0.25 : 0.5) + k * 0.4);
        l.globalCompositeOperation = 'source-over';
        if (d.ranged && d.ranged.hex) snowflake(Math.round(sx + (flip ? -ox : ox)), Math.round(sy + bob + oy), 1.5 + k * 3, s.t * (3 + k * 6), 0.6 + 0.4 * k);   // Ледяная ворожея: the hex spins up on her staff
      }
    }

    if (s.gas.length) gasVeil(s, X, Y);   // Гремучий газ: wisps of the clouds over the crowd, and the flame running through a lit one

    // the rims of the blows about to land, again over the crowd: the marks lie on the ground and a crowd standing on
    // them hid where a slam, a falling stone, the roof, the roots or a sting would strike. Only the edge comes up here
    // (dark under, the warning colour over it), so the foes stay readable
    const rim = (cx, cy, rx, ry, col, a, dash, off) => {
      l.setLineDash(dash); l.lineDashOffset = off;
      l.strokeStyle = `rgba(10,4,14,${(0.5 * a).toFixed(3)})`; l.lineWidth = 4;
      l.beginPath(); l.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); l.stroke();
      l.strokeStyle = `rgba(${col},${a.toFixed(3)})`; l.lineWidth = 2;
      l.beginPath(); l.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); l.stroke();
      l.setLineDash([]);
    };
    const onScreen = (cx, cy, R) => cx > -R && cy > -R && cx < W + R && cy < H + R;
    const arcRim = (cx, cy, r, a0, a1, col, a, dash, off) => {   // part of a ring (a song's sweep still to come)
      l.setLineDash(dash); l.lineDashOffset = off;
      l.strokeStyle = `rgba(10,4,14,${(0.5 * a).toFixed(3)})`; l.lineWidth = 4;
      l.beginPath(); l.arc(cx, cy, r, a0, a1); l.stroke();
      l.strokeStyle = `rgba(${col},${a.toFixed(3)})`; l.lineWidth = 2;
      l.beginPath(); l.arc(cx, cy, r, a0, a1); l.stroke();
      l.setLineDash([]);
    };
    // and the lanes of the rushes about to come (a boar's or the Lord's charge, a yeti's ball, an angler's hook, a
    // vulture's dive): their edges, the same way
    const lane = (x0, y0, x1, y1, col, a, dash, off) => {
      l.setLineDash(dash); l.lineDashOffset = off;
      l.strokeStyle = `rgba(10,4,14,${(0.5 * a).toFixed(3)})`; l.lineWidth = 4;
      l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
      l.strokeStyle = `rgba(${col},${a.toFixed(3)})`; l.lineWidth = 2;
      l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
      l.setLineDash([]);
    };
    const path = (pts, col, a, dash, off) => {   // a line through the points [x0, y0, x1, y1, ...] (Жница's loop)
      l.setLineDash(dash); l.lineDashOffset = off;
      for (const [c, w] of [[`rgba(10,4,14,${(0.5 * a).toFixed(3)})`, 4], [`rgba(${col},${a.toFixed(3)})`, 2]]) {
        l.strokeStyle = c; l.lineWidth = w;
        l.beginPath(); l.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) l.lineTo(pts[i], pts[i + 1]);
        l.stroke();
      }
      l.setLineDash([]);
    };
    const edges = (ox, oy, ux, uy, from, len, half, col, a, dash, off) => {   // both sides of a lane running from (ox, oy) along (ux, uy)
      for (const o of half ? [-half, half] : [0]) lane(ox + ux * from - uy * o, oy + uy * from + ux * o, ox + ux * len - uy * o, oy + uy * len + ux * o, col, a, dash, off);
    };
    if (s.plague && s.plague.st === 'stir') {   // Саранча: the lane of the swarm, dashed while it follows the hero, solid and blinking once set
      const P = s.plague, K = ENEMIES.locust.plague, k = 1 - P.t / K.stir, set = P.t <= K.lock, ex = X(P.x), ey = Y(P.y) + 5, len = P.len * PPU;
      if (onScreen(ex, ey, len)) edges(ex, ey, P.ux, P.uy, 10, len, (K.wide + 3) * PPU, set && Math.floor(s.t * 16) % 2 ? '255,236,190' : '255,80,50', set ? 0.85 : 0.25 + 0.45 * k, set ? [] : [4, 3], set ? 0 : -s.t * 30);
    }
    for (const e of s.enemies) {
      if (e.dead) continue;
      const d = ENEMIES[e.type];
      if (e.state === 'windup' && d.charge && !d.charge.hop) {
        const k = 1 - e.stateT / d.charge.windup, len = d.charge.speed * d.charge.dash * PPU, ex = X(e.x), ey = Y(e.y) + 5;
        if (onScreen(ex, ey, len)) edges(ex, ey, e.cdx, e.cdy, 8, len, 0, '255,70,90', 0.3 + 0.5 * k, [3, 2], 0);
      } else if (e.state === 'tell' && d.elk) {   // Сохатый: its lane, dashed while the antlers follow the hero, solid once they are set
        const K = d.elk, k = 1 - e.stateT / K.tell, len = K.speed * K.run * PPU, ex = X(e.x), ey = Y(e.y) + 5, set = e.stateT <= K.lock;
        if (onScreen(ex, ey, len)) edges(ex, ey, e.cdx, e.cdy, 12, len, e.r * PPU * 0.8, set && Math.floor(s.t * 16) % 2 ? '255,236,190' : '255,70,90', set ? 0.9 : 0.3 + 0.5 * k, set ? [] : [3, 3], 0);
      } else if (e.state === 'wind' && d.toss) {   // Жница: the loop her sickle will fly, dashed while it follows the hero, solid and blinking once set
        const T = d.toss, set = e.stateT <= T.lock, k = 1 - e.stateT / T.windup, ox = e.x, oy = e.y - 4;
        if (onScreen(X(ox), Y(oy), T.reach * PPU + 20)) {
          const pts = [];
          for (let i = 0; i <= 32; i++) { const [px, py] = serpAt(ox, oy, e.aimX, e.aimY, e.side, T.wide, ox, oy, i / 32); pts.push(X(px), Y(py) + 5); }
          path(pts, set && Math.floor(s.t * 16) % 2 ? '255,236,190' : '255,80,50', set ? 0.85 : 0.3 + 0.45 * k, set ? [] : [4, 3], set ? 0 : -s.t * 30);
        }
      } else if (e.state === 'heave' && d.roll) {
        const k = 1 - e.stateT / d.roll.windup, len = d.roll.lane * PPU, ex = X(e.x), ey = Y(e.y) + 5;
        if (onScreen(ex, ey, len)) edges(ex, ey, e.cdx, e.cdy, 10, len, d.roll.r[1] * PPU * 0.8, '255,70,90', 0.3 + 0.5 * k, [3, 3], 0);
      } else if (e.state === 'lure' && d.hook) {
        const k = 1 - e.stateT / d.hook.windup, [lx, ly] = lureAt(e, d.hook), ex = X(lx), ey = Y(ly), len = d.hook.len * PPU;
        if (onScreen(ex, ey, len)) edges(ex, ey, e.cdx, e.cdy, 6, len, 0, '255,70,90', 0.3 + 0.5 * k, [2, 3], 0);
      } else if (e.state === 'sight' && d.siege) {   // Самострельщик: the line his quarrel will fly, red and creeping while he aims, still and blinking once he holds
        const P = d.siege, lock = e.stateT <= P.lock, k = Math.min(1, Math.max(0, 1 - (e.stateT - P.lock) / (P.aim - P.lock))), len = P.len * PPU, ex = X(e.x), ey = Y(e.y);
        if (onScreen(ex, ey, len)) edges(ex, ey, Math.cos(e.aimA), Math.sin(e.aimA), P.nose * PPU, len, 0, lock ? (Math.floor(s.t * 16) % 2 ? '255,236,190' : '255,56,40') : '255,70,90',
          lock ? 0.95 : 0.25 + 0.45 * k, lock ? [] : [5, 3], lock ? 0 : -s.t * 46);
      } else if (e.state === 'aim' && (d.lord || d.dive)) {
        const k = 1 - e.stateT / (d.lord ? d.lord.rush.windup : d.dive.aim), len = (d.lord ? d.lord.rush.len : e.diveLen) * PPU, ex = X(e.x), ey = Y(e.y) + 6;
        const a = Math.atan2(e.cdy, e.cdx);
        if (onScreen(ex, ey, len)) edges(ex, ey, Math.cos(a), Math.sin(a), 0, len, (e.r + h.r) * PPU, d.lord ? '255,90,120' : '255,170,80', 0.35 + 0.5 * k, [6, 4], -s.t * 30);
      } else if (e.state === 'pump' && d.jet) {   // Горнодув: the rim of the fan his jet will sweep; the edge it starts from bright, blinking at the last
        const J = d.jet, k = 1 - e.stateT / J.set, len = J.len * PPU, r0 = J.start * PPU, ex = X(e.x), ey = Y(e.y), b0 = e.jetA - e.jetDir * J.arc / 2, b1 = e.jetA + e.jetDir * J.arc / 2;
        if (onScreen(ex, ey, len)) {
          arcRim(ex, ey, len, Math.min(b0, b1), Math.max(b0, b1), '255,150,60', 0.3 + 0.45 * k, [4, 3], -s.t * 20);
          lane(ex + Math.cos(b1) * r0, ey + Math.sin(b1) * r0, ex + Math.cos(b1) * len, ey + Math.sin(b1) * len, '255,150,60', 0.3 + 0.45 * k, [4, 3], -s.t * 20);
          lane(ex + Math.cos(b0) * r0, ey + Math.sin(b0) * r0, ex + Math.cos(b0) * len, ey + Math.sin(b0) * len, k > 0.7 && Math.floor(s.t * 16) % 2 ? '255,244,200' : '255,90,40', 0.5 + 0.5 * k, [], 0);
        }
      }
      if (e.trait === 'shackle' && e.shackT > 0) {   // Кандальная элита winding up: a red line runs from it to the hero, as far as the chain will reach (grey and short of him once he is out of reach)
        const T = CONFIG.elite.traits.shackle, k = 1 - e.shackT / T.windup, dx = h.x - e.x, dy = h.y - e.y, dd = Math.hypot(dx, dy) || 1, out = dd > T.near * 1.15;
        const len = Math.min(dd, T.near * 1.15) * PPU * Math.min(1, 0.4 + k * 1.2), ex = X(e.x), ey = Y(e.y);
        if (onScreen(ex, ey, len)) edges(ex, ey, dx / dd, dy / dd, e.r * PPU, len, 0, out ? '170,184,220' : '255,70,90', out ? 0.35 : 0.3 + 0.55 * k, [4, 3], -s.t * 40);
      }
      if (e.state === 'slam' && d.slam) {
        const k = 1 - e.stateT / d.slam.windup, R = d.slam.r * PPU, cx = X(e.x), cy = Y(e.y) + 6;
        if (onScreen(cx, cy, R)) rim(cx, cy, R, R * 0.7, '255,110,80', 0.4 + 0.5 * k, [5, 4], -s.t * 20);
      } else if (e.state === 'sting' && d.sting) {
        const k = 1 - e.stateT / d.sting.windup, R = d.sting.r * PPU, cx = X(e.stx), cy = Y(e.sty) + 4;
        if (onScreen(cx, cy, R)) rim(cx, cy, R, R * 0.55, '255,90,110', 0.3 + 0.4 * k, [2, 3], 0);
      } else if (e.state === 'swell' && d.blast) {   // Жаробрюх swelling: its reach burns on the ground, the heat filling it in from the middle
        const k = 1 - e.stateT / d.blast.fuse, R = (d.blast.r + h.r) * PPU, cx = X(e.x), cy = Y(e.y) + 5;
        if (onScreen(cx, cy, R)) {
          l.globalAlpha = 0.1 + 0.16 * k; pxEllipse(l, cx, cy, Math.max(2, R * k), Math.max(1, R * k * 0.62), '#ff5a28'); l.globalAlpha = 1;
          rim(cx, cy, R, R * 0.62, k > 0.7 && Math.floor(s.t * 14) % 2 ? '255,236,150' : '255,90,50', 0.4 + 0.5 * k, [4, 3], -s.t * 24);
        }
      } else if (e.state === 'warn' && d.burrow) {
        const k = 1 - e.stateT / d.burrow.warn, R = d.burrow.r * PPU * (0.5 + 0.5 * k), cx = Math.round(X(e.wx)), cy = Math.round(Y(e.wy)) + 6;
        if (onScreen(cx, cy, R)) rim(cx, cy, R, R * 0.55, k > 0.7 ? '255,232,144' : '255,122,36', 0.3 + 0.4 * k, [3, 3], -s.t * 16);
      } else if (d.song && (e.state === 'wake' || e.state === 'sing') && !(s.freezeT > 0)) {
        // a singing face: the sweep still to come, and where the song starts (waking) or both sides of the ray (singing)
        const F = d.song, cx = X(e.x), cy = Y(e.y) + 4, len = F.len * PPU, end = e.ang0 + e.spin * F.sweep, wake = e.state === 'wake';
        if (onScreen(cx, cy, len)) {
          const k = wake ? 1 - e.stateT / F.wake : 1;
          arcRim(cx, cy, len, Math.min(e.ang, end), Math.max(e.ang, end), '255,180,80', 0.35 + 0.35 * k, [3, 3], -s.t * 10 * e.spin);
          for (const a of wake ? [e.ang] : [e.ang - F.w, e.ang + F.w])
            lane(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len, wake ? '255,236,160' : '255,196,80', wake ? 0.3 + 0.6 * k : 0.85, wake ? [] : [4, 3], -s.t * 40);
        }
      }
    }
    for (const z of s.hazards) {
      if (z.dead) continue;
      if (z.kind === 'serp') {   // Жница's sickle in flight: the rest of its loop, faint, so you see where it is going
        const T = ENEMIES[z.by].toss, u0 = Math.min(1, z.t / z.life), pts = [];
        if (!onScreen(X(z.x), Y(z.y), T.reach * PPU + 20)) continue;
        for (let i = 0; i <= 24; i++) { const [px, py] = serpAt(z.ox, z.oy, z.ax, z.ay, z.side, T.wide, z.ex, z.ey, u0 + (1 - u0) * i / 24); pts.push(X(px), Y(py) + 5); }
        path(pts, '255,236,190', 0.5, [3, 4], 0);
        continue;
      }
      if (z.kind === 'meteor') {
        const k = Math.min(1, z.t / z.life), R = z.r * PPU, cx = X(z.x), cy = Y(z.y);
        if (onScreen(cx, cy, R)) rim(cx, cy, R, R * 0.62, `255,${Math.round(150 - 80 * k)},40`, 0.4 + 0.5 * k, [4, 3], s.t * 24);
      } else if (z.kind === 'roots' && z.t < z.warn) {
        const k = Math.min(1, z.t / z.warn), R = z.r * PPU, cx = X(z.x), cy = Y(z.y);
        if (onScreen(cx, cy, R)) rim(cx, cy, R, R * 0.6, '214,160,96', 0.2 + 0.45 * k, [3, 3], -s.t * 10);
      } else if (z.kind === 'muckball') {   // Кикимора: where her clump of mire will land
        const k = Math.min(1, z.t / z.life), R = z.r * PPU * 1.3, cx = X(z.x), cy = Y(z.y);
        if (onScreen(cx, cy, R)) rim(cx, cy, R * (1.25 - 0.25 * k), R * (1.25 - 0.25 * k) * 0.62, `${Math.round(200 + 55 * k)},${Math.round(150 - 70 * k)},70`, 0.4 + 0.5 * k, [3, 3], -s.t * 18);
      } else if (z.kind === 'cone') {   // Белка-шишкомёт: where the cone will land, closing in; before it first lands, faint
        // dots run on along its flight to a smaller dashed ring: the spot it will bounce to
        const k = Math.min(1, z.t / z.life), R = z.r * PPU * (1.3 - 0.3 * k), cx = X(z.x), cy = Y(z.y);
        if (onScreen(cx, cy, R)) rim(cx, cy, R, R * 0.62, `255,${Math.round(196 - 70 * k)},${Math.round(90 - 40 * k)}`, 0.45 + 0.5 * k, [3, 2], s.t * 20);
        if (!z.hop) {
          const L = ENEMIES[z.by].lob, bx = X(z.x + z.ux * L.hop), by = Y(z.y + z.uy * L.hop), R2 = L.r2 * PPU, a = 0.3 + 0.4 * k;
          if (onScreen(bx, by, R2 + 40)) {
            rim(bx, by, R2, R2 * 0.62, '255,190,110', a, [2, 3], -s.t * 16);
            for (let i = 1; i <= 3; i++) {   // the way it will hop: three dots from ring to ring along a low arc
              const q = (i + 0.5) / 5, up = Math.sin(q * Math.PI) * 6, dx = Math.round(cx + (bx - cx) * q), dy = Math.round(cy + (by - cy) * q - up);
              l.fillStyle = `rgba(10,4,14,${(0.45 * a).toFixed(3)})`; l.fillRect(dx - 2, dy - 1, 4, 3); l.fillRect(dx - 1, dy - 2, 2, 5);
              l.fillStyle = `rgba(255,200,120,${a.toFixed(3)})`; l.fillRect(dx - 1, dy - 1, 2, 2);
            }
          }
        }
      } else if (z.kind === 'boulder') {   // Глыба стража: where the boulder will come down, in its guardian's colour, closing in
        const k = Math.min(1, z.t / z.life), R = z.r * PPU * (1.35 - 0.35 * k), cx = X(z.x), cy = Y(z.y);
        if (onScreen(cx, cy, R)) rim(cx, cy, R, R * 0.62, ringRGB(z.by), 0.45 + 0.5 * k, [4, 3], s.t * 22);
      } else if (z.kind === 'powder' && z.sap && !z.lit) {   // a goblin's charge smouldering: how near is too near, a slow pulse
        const R = z.trip * PPU, cx = X(z.x), cy = Y(z.y), q = 0.5 + 0.5 * Math.sin(s.t * 4 + z.x);
        if (onScreen(cx, cy, R)) rim(cx, cy, R, R * 0.62, '255,120,60', 0.42 + 0.25 * q, [2, 3], s.t * 8);
      } else if (z.kind === 'powder') {   // Пороховая ночь: where the charge will burst
        const k = Math.min(1, z.t / z.life), R = z.r * PPU, cx = X(z.x), cy = Y(z.y);
        if (onScreen(cx, cy, R)) rim(cx, cy, R, R * 0.62, `255,${Math.round(170 - 100 * k)},50`, 0.3 + 0.6 * k, [3, 3], s.t * 30);
      }
    }
    for (const c of s.gas) if (c.lit) {   // a lit cloud: its edge blinking orange, the way out
      const { R, ry, cx, cy } = gasLook(c, X, Y);
      if (onScreen(cx, cy, R)) rim(cx, cy, R, ry, '255,150,60', 0.6 + 0.4 * Math.sin(s.t * 40), [4, 3], s.t * 30);
    }
    if (s.cave) {
      const c = s.cave, C = CONFIG.cavein, k = Math.min(1, c.t / c.life), R = c.r * PPU, cx = X(c.x), cy = Y(c.y);
      if (onScreen(cx, cy, R)) rim(cx, cy, R, R * C.squash, '222,204,255', (0.45 + 0.45 * k) * (0.55 + 0.45 * Math.sin(c.t * (6 + k * 22))), [5, 4], -s.t * 20);
    }
    if (s.aval) {   // Лавина: the wall over everything, then the crags over the wall (it parts round them)
      const v = s.aval, A = CONFIG.avalanche;
      if (v.wy === null) {   // the slope rumbles: snow pours over the top edge, more and more
        const k = Math.min(1, v.t / A.warn);
        l.fillStyle = `rgba(240,246,255,${(0.18 + 0.3 * k).toFixed(3)})`; l.fillRect(0, 0, W, Math.round(4 + 14 * k));
        l.fillStyle = '#ffffff';
        for (let i = 0; i < 40; i++) { const q = (s.t * (1.2 + hash(i, 97)) + hash(i, 95)) % 1; l.globalAlpha = (1 - q) * k; l.fillRect(Math.round(hash(i, 99) * W), Math.round(q * (10 + 40 * k)), 1, 2); }
        l.globalAlpha = 1;
      } else {
        avalWall(s, X, Y);
        v.crags.forEach((c, i) => drawCrag(s, c, i, v.t, X, Y));
      }
    }
    if (s.herd && !s.herd.deer) {   // the stags' lane while they gather: its two edges, marching the way they will run
      const g = s.herd, Hd = CONFIG.herd, cy = Math.round(Y(g.y)), hh = Math.round(Hd.half * PPU);
      if (cy > -hh - 20 && cy < H + hh + 20) {
        const k = Math.max(0, Math.min(1, 1 - (g.go - s.t) / Hd.warn)), march = Math.floor(s.t * 40) % 9;
        const a = (0.55 + 0.4 * k) * (0.85 + 0.15 * Math.sin(s.t * (8 + k * 14)));
        for (const y of [cy - hh + 1, cy + hh - 1]) lane(0, y, W, y, '232,224,255', a, [5, 4], g.dir > 0 ? -march : march);
      }
    }

    // a crowd in front of the hero (drawn after him, below his feet) hides him and his health: then he shows through
    // it, half seen and ringed in warm light, his bar on top. It fades in and out, so a foe passing by doesn't flicker it
    if (aloft || onRug) heroHid = 0;   // Летучая ступа (or Шальной ковёр): above them all
    else if (seenHero) {
      const { fr, sx, sy, blink } = seenHero, hi = actors.indexOf(h);
      let over = 0;
      for (let i = hi + 1; i < actors.length && over < 3; i++) {
        if (actors[i].vankaS) { const v = actors[i]; if (v.vankaS.st !== 'hop' && Math.abs(X(v.x) - sx) < 14 && Y(v.y) > sy - 4 && Y(v.y) < sy + 26) over += 2; continue; }   // Ванька-встанька: the hero behind him shows through
        const a = actors[i]; if (a.smanS) { if (a.smanS.st !== 'gone' && a.smanS.st !== 'lost' && Math.abs(X(a.x) - sx) < 17 && Y(a.y) > sy - 2 && Y(a.y) < sy + 30) over += 2; continue; }   // Снеговик: behind the ball or him the hero shows through too
        if (a.huskS) continue;   // Элита-матрёшка: her empty shells lie low
        if ((a.matN > 0 || a.huskHp > 0) && !a.dead && !a.under && Math.abs(X(a.x) - sx) < 16 && Y(a.y) > sy - 2 && Y(a.y) < sy + 30) over++;   // …and a doll is tall
        if (a.dead || a.prop || a.mound || a.under || a.rugS || a.rugFlat || a.forkS || a.charmS || a.gyreS || a.veinS || a.rickS || a.eggS || a.smanS || a.samS || a.dewS || a.dewH || a.dwS || a.hatS || a.camelS || a.stakeK || a.stakeRope) continue;
        const ax = X(a.x), ay = Y(a.y);
        if (ay > sy + 30) break;   // sorted by y: the rest stand lower, clear of him
        if (Math.abs(ax - sx) < 13 && ay > sy - 2) over++;
      }
      heroHid += ((over >= 2 ? 1 : over * 0.5) - heroHid) * Math.min(1, fdt * 9);
      if (heroHid > 0.03) {   // blinking after a blow, the body blinks and the ring stays: he is never lost
        const name = heroSprite(s), list = SP[name], sp = list[fr % list.length], img = h.facing < 0 ? sp.f : sp.n;
        if (!blink && !(hatVeil(s) > 0)) spr(name, fr, sx, sy, h.facing < 0, false, 0.75 * heroHid);   // his own colours: the white flash of a blow would turn him into a blob
        l.globalAlpha = heroHid * (1 - hatVeil(s)); l.drawImage(outlined(img), Math.round(sx - sp.w / 2) - 1, Math.round(sy - sp.h / 2) - 1); l.globalAlpha = 1;
      }
      if (heroHid > 0.03) heroBar(h, sx, sy, s);
    } else heroHid = 0;

    // snowballs rolling down their lanes, above the crowd they flatten
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'snowball') continue;
      const cx = X(z.x), cy = Y(z.y), r = Math.round(z.r * PPU);
      if (cx < -r * 2 || cy < -r * 2 || cx > W + r * 2 || cy > H + r * 2) continue;
      const vl = Math.hypot(z.vx, z.vy) || 1, ux = z.vx / vl, uy = z.vy / vl;
      l.fillStyle = 'rgba(205,220,245,0.55)';   // the track it presses into the snow
      for (let d = r; d < r + 14; d += 2) l.fillRect(Math.round(cx - ux * d) - 1, Math.round(cy + r - 1 - uy * d), 3, 1);
      shadow(cx, cy + r, r * 2);
      snowball(cx, cy, r, z.t * vl * PPU / Math.max(1, r), ux, uy);
    }

    // hooks: the line from the angler's stalk to the hook, the hook itself a glowing lure on a barb
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'hook') continue;
      const e = s.enemies.find(o => o.id === z.from && !o.dead);
      if (!e) continue;
      const K = ENEMIES[e.type].hook, [lx, ly] = lureAt(e, K), ax = X(lx), ay = Y(ly), bx = X(z.x), by = Y(z.y);
      if (Math.min(ax, bx) > W + 10 || Math.max(ax, bx) < -10 || Math.min(ay, by) > H + 10 || Math.max(ay, by) < -10) continue;
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 2)), sag = z.mode === 'pull' ? 0 : 4;
      l.fillStyle = 'rgba(226,240,200,0.85)';
      for (let i = 0; i <= n; i++) {   // a slack line, taut while it drags the hero
        const q = i / n;
        l.fillRect(Math.round(ax + (bx - ax) * q), Math.round(ay + (by - ay) * q + Math.sin(q * Math.PI) * sag), 1, 1);
      }
      l.fillStyle = '#c8d0e4'; l.fillRect(Math.round(bx) - 1, Math.round(by) + 1, 1, 2); l.fillRect(Math.round(bx), Math.round(by) + 3, 2, 1); l.fillRect(Math.round(bx) + 2, Math.round(by) + 2, 1, 1);   // the barb
      lureBulb(bx, by, z.mode === 'out' ? 0.6 : 0.3, s.t * 4 + e.phase);
    }

    // orbit blades with a faint trail
    for (const w of s.weapons) if ((WEAPONS[w.id].kind === 'orbit' || w.id === 'orbit') && !s.over) {
      const big = w.id === 'maelstrom';
      for (const b of w.blades) {
        const R = (b.r || w.st.radius * s.stats.area) * PPU;
        for (let k = 1; k <= 3; k++) {
          const ta = b.a - k * 0.18;
          l.fillStyle = `rgba(185,239,255,${0.35 - k * 0.1})`;
          l.fillRect(Math.round(X(h.x) + Math.cos(ta) * R) - 1, Math.round(Y(h.y) + Math.sin(ta) * R) - 1, 3, 3);
        }
        if (w.ext > 0.05 && b.r > w.st.radius * s.stats.area * 1.02) {   // flung out: a slash of light sweeps behind it, a streak runs back toward the hero
          l.strokeStyle = big ? `rgba(170,230,255,${(0.6 * w.ext).toFixed(3)})` : `rgba(225,210,255,${(0.6 * w.ext).toFixed(3)})`;
          l.lineWidth = 2;
          l.beginPath(); l.arc(X(h.x), Y(h.y), R, b.a - 0.9 * w.ext, b.a); l.stroke();
          l.strokeStyle = `rgba(255,255,255,${(0.5 * w.ext).toFixed(3)})`; l.lineWidth = 1;
          l.beginPath(); l.arc(X(h.x), Y(h.y), R, b.a - 0.35 * w.ext, b.a); l.stroke();
          for (let k = 1; k <= 5; k++) {
            const rr = R * (1 - k * 0.09 * w.ext), ta = b.a - k * 0.06;
            l.fillStyle = big ? `rgba(160,225,255,${(0.5 - k * 0.08) * w.ext})` : `rgba(215,200,255,${(0.5 - k * 0.08) * w.ext})`;
            l.fillRect(Math.round(X(h.x) + Math.cos(ta) * rr) - 1, Math.round(Y(h.y) + Math.sin(ta) * rr) - 1, 2, 2);
          }
        }
        spr(big ? 'bladeBig' : 'blade', 0, X(b.x), Y(b.y));
      }
    }

    // Пчелиный рой: each bee is a little striped body with a dark head and wings beating fast; it hovers bobbing on its
    // ring and, darting at a foe or flying back, leaves a short dotted buzz line behind (its last few places, kept here:
    // the simulation never sees them). Гнев улья: angry rust-red bees, their lines red
    for (const w of s.weapons) if (WEAPONS[w.id].kind === 'bees' && w.motes && !s.over) {
      const evo = !!w.st.alarm, C = evo ? ['#ff5a2a', '#2a1410', '#ffb08a'] : ['#ffd23a', '#2a2014', '#fff2a8'];
      for (let i = 0; i < w.motes.length; i++) {
        const m = w.motes[i], x = Math.round(X(m.x)), y = Math.round(Y(m.y));
        let tr = moteTrail.get(m);
        if (!tr) { tr = []; moteTrail.set(m, tr); }
        tr.unshift([x, y]); if (tr.length > 6) tr.length = 6;
        if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
        const fly = m.st !== 'ring', f = m.face < 0 ? -1 : 1, wing = Math.floor(s.t * 30 + i * 7) % 2;
        if (fly) for (let k = 2; k < tr.length; k += 1) {   // the buzz line: every other of its last places, fading
          if (k % 2) continue;
          l.globalAlpha = 0.6 * (1 - k / tr.length); l.fillStyle = evo ? '#ff8a5a' : '#fff6c8';
          l.fillRect(tr[k][0], tr[k][1] + 1, 1, 1);
        }
        l.globalAlpha = 1;
        l.fillStyle = 'rgba(12,8,30,0.25)'; l.fillRect(x - 2, y + 6, 5, 1);   // a speck of shadow on the ground below
        const P = (dx, dy, c) => { l.fillStyle = c; l.fillRect(x + f * dx - (f < 0 ? 0 : 0), y + dy, 1, 1); };
        for (const dx of [-2, 0, 2]) P(dx, 0, C[0]);   // the body: yellow (or red) bands…
        P(0, -1, C[2]); P(0, 1, C[0]);
        for (const dx of [-1, 1]) { P(dx, -1, C[1]); P(dx, 0, C[1]); P(dx, 1, C[1]); }   // …between black ones
        P(3, 0, C[1]); P(3, -1, C[1]);   // the head
        P(-3, 0, evo && fly ? C[2] : '#5a4a30');   // the sting
        l.fillStyle = 'rgba(235,245,255,0.9)';   // the wings, a blur of up and down
        if (wing) { l.fillRect(x + f * -1 - (f < 0 ? 1 : 0), y - 3, 2, 2); }
        else { l.fillRect(x + f * -1 - (f < 0 ? 1 : 0), y - 2, 2, 1); l.fillRect(x + f * -2 - (f < 0 ? 1 : 0), y - 2, 1, 1); }
      }
    }

    // Кристальная призма: the crystal turns over the hero's head; a beam is a soft glow down its length with a crisp
    // body and a white core, a flare at the crystal and a spark at the tip. The rainbow one shifts hue along the beam
    for (const w of s.weapons) if (WEAPONS[w.id].kind === 'prism' && w.px !== undefined && !s.over) {
      const rb = !!w.st.ring, ox = X(w.px), oy = Y(w.py), dur = w.st.dur, L = (w.L || w.st.len * s.stats.area) * PPU;
      const bw = Math.max(2, Math.min(5, Math.round(w.st.width * s.stats.area * PPU * 0.3)));
      const hue = i => Math.floor((i * 3 + s.t * 500) / 30) % 12 * 30;   // twelve bands, so the glows stay cached
      // one ray from (x0, y0) along angle a, from i0 to n px out (hues counted on from `h0`, so a split ray carries on the colours)
      const ray = (x0, y0, a, i0, n, k, wd0, h0) => {
        const c = Math.cos(a), sn = Math.sin(a);
        l.globalCompositeOperation = 'lighter';
        for (let i = i0 + 3; i < n; i += 9) glow(x0 + c * i, y0 + sn * i, w.st.width * PPU * 0.9 + 4, rb ? `hsla(${hue(i + h0)},90%,60%,A)` : 'rgba(120,220,255,A)', 0.32 * k);
        glow(x0 + c * n, y0 + sn * n, 9, 'rgba(255,255,255,A)', 0.5 * k);
        l.globalCompositeOperation = 'source-over';
        l.globalAlpha = k;
        for (let i = i0; i <= n; i++) {   // the body, pixel by pixel, a touch thinner towards the tip
          const x = Math.round(x0 + c * i), y = Math.round(y0 + sn * i), wd = i > n * 0.8 ? wd0 - 1 : wd0;
          l.fillStyle = rb ? `hsl(${hue(i + h0)},95%,70%)` : '#7fe0ff';
          l.fillRect(x - (wd >> 1), y - (wd >> 1), wd, wd);
        }
        l.fillStyle = '#ffffff';
        for (let i = i0; i <= n; i++) l.fillRect(Math.round(x0 + c * i), Math.round(y0 + sn * i), 1, 1);
        l.globalAlpha = 1;
      };
      for (const b of w.beams || []) {
        const k = b.t <= dur ? 1 : Math.max(0, 1 - (b.t - dur) / 0.14), n = Math.round(L);
        ray(ox, oy, b.a, 3, n, k, bw, 0);
        if (w.fork) {   // Огранщица: half way out the beam splits in three, a bright knot where it breaks
          const at = Math.round(n * PRISM.fork.at), tx = ox + Math.cos(b.a) * at, ty = oy + Math.sin(b.a) * at, m = n - at;
          for (const sg of [-1, 1]) ray(tx, ty, b.a + sg * PRISM.fork.a, 1, m, k, Math.max(2, bw - 1), at);
          l.globalCompositeOperation = 'lighter'; glow(tx, ty, 12, rb ? 'rgba(255,230,255,A)' : 'rgba(200,250,255,A)', 0.7 * k); l.globalCompositeOperation = 'source-over';
          l.fillStyle = '#ffffff'; l.globalAlpha = k; l.fillRect(Math.round(tx) - 1, Math.round(ty) - 1, 3, 3); l.globalAlpha = 1;
        }
      }
      const fl = Math.max(0, ...(w.beams || []).map(b => b.t <= dur ? 1 : 1 - (b.t - dur) / 0.14));   // one flare at the crystal, however many beams
      if (fl > 0) { l.globalCompositeOperation = 'lighter'; glow(ox, oy, 16, rb ? 'rgba(255,230,255,A)' : 'rgba(190,245,255,A)', 0.6 * fl); l.globalCompositeOperation = 'source-over'; }
      spr(rb ? 'prismRainbow' : 'prism', Math.floor(s.t * 8), ox, oy + Math.round(Math.sin(s.t * 3) * 1.5));
    }

    // Фонарь душ: the lantern hangs over the hero's back shoulder, swaying a little, its glow growing with the souls it
    // holds; the souls circle it as pale motes. Brass and a deeper blue for Негасимый фонарь
    for (const w of s.weapons) if (WEAPONS[w.id].kind === 'souls' && w.lx !== undefined && !s.over) {
      const evo = !!w.st.burn, n = w.souls || 0, ox = X(w.lx), oy = Y(w.ly) + Math.round(Math.sin(s.t * 2.6) * 1.2);
      const sinceShot = w.st.cd * s.stats.cd - w.cd, flare = sinceShot >= 0 ? Math.max(0, 1 - sinceShot / 0.3) : 0;   // just after a volley
      l.globalCompositeOperation = 'lighter';
      glow(ox, oy, 9 + Math.min(10, n) * 0.9 + flare * 6, evo ? 'rgba(90,120,255,A)' : 'rgba(110,200,255,A)', 0.28 + Math.min(10, n) * 0.025 + flare * 0.4);
      for (let i = 0; i < n; i++) {   // the souls it holds, round it
        const a = s.t * 2.4 + i / n * Math.PI * 2, mx = Math.round(ox + Math.cos(a) * 8), my = Math.round(oy + 1 + Math.sin(a) * 5);
        l.globalAlpha = 0.65 + 0.35 * Math.sin(s.t * 9 + i * 1.7);
        l.fillStyle = evo ? '#6f8cff' : '#7fd0ff'; l.fillRect(mx - 1, my, 2, 2);
        l.fillStyle = '#ffffff'; l.fillRect(mx, my, 1, 1);
      }
      l.globalAlpha = 1; l.globalCompositeOperation = 'source-over';
      spr(evo ? 'soulLampFire' : 'soulLamp', Math.floor(s.t * 7), ox, oy);
    }

    // projectiles
    l.globalCompositeOperation = 'lighter';
    for (const p of s.projectiles) if (p.kind === 'soul') glow(X(p.x), Y(p.y), p.burn ? 11 : 9, p.burn ? 'rgba(80,120,255,A)' : 'rgba(110,200,255,A)', 0.5 * Math.min(1, p.life / 0.3));
    for (const p of s.projectiles) if (p.kind === 'whirl') glow(X(p.x), Y(p.y), 12, 'rgba(200,220,255,A)', 0.35);
    for (const p of s.projectiles) if (p.lag) {   // Вязкая элита: a shot crawling through the thick time: an amber glow, and the
      const sp = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / sp, uy = p.vy / sp, x = X(p.x), y = Y(p.y);   // echoes it leaves behind
      glow(x, y, 12, 'rgba(255,200,110,A)', 0.6);
      l.lineWidth = 1; l.globalCompositeOperation = 'source-over';
      for (let j = 1; j <= 3; j++) {
        l.strokeStyle = `rgba(255,214,130,${(0.8 - j * 0.18).toFixed(2)})`;
        l.beginPath(); l.arc(Math.round(x - ux * j * 6) + 0.5, Math.round(y - uy * j * 6) + 0.5, 4 - j * 0.7, 0, Math.PI * 2); l.stroke();
      }
      l.globalCompositeOperation = 'lighter';
    }
    for (const p of s.projectiles) if (p.kind === 'sickle') glow(X(p.x), Y(p.y), p.big ? 15 : 10, p.big ? 'rgba(170,140,255,A)' : 'rgba(205,220,255,A)', 0.4);
    for (const p of s.projectiles) if (p.kind === 'auger' && p.st === 'bore') {   // Гномий бурав: the hole it bores glows hotter as it spins up
      const k = (Math.min(p.top, 1 + p.ramp * p.spun) - 1) / Math.max(1, p.top - 1);
      if (k > 0.02) glow(X(p.x), Y(p.y), 5 + k * 7, p.gold ? 'rgba(140,210,255,A)' : 'rgba(255,140,60,A)', 0.2 + 0.45 * k);
    }
    for (const p of s.projectiles) if (p.kind === 'stone' && p.lucky) glow(X(p.x), Y(p.y), 9, 'rgba(150,240,120,A)', 0.45);   // Счастливый камень
    for (const p of s.projectiles) if (p.kind === 'disc')   // Зеркальный диск: a warm gleam round it, brighter as it glances off an edge
      glow(X(p.x), Y(p.y), (p.pearl ? 14 : p.big ? 12 : 10) + (p.edge > 0 ? Math.min(6, p.glances) : 0), p.edge > 0 && p.glances >= 3 ? 'rgba(255,170,90,A)' : p.pearl ? 'rgba(255,215,245,A)' : 'rgba(255,236,190,A)', (0.3 + (p.flash > 0 ? 0.25 : 0)) * Math.min(1, p.life / DISC.fade));
    for (const p of s.projectiles) if (p.kind === 'spear') {   // an ice spear sheds rime behind it: a fading streak and a few glinting flakes
      glow(X(p.x), Y(p.y), p.size > 1.2 ? 12 : 9, 'rgba(140,215,255,A)', 0.45);
      const v = Math.hypot(p.vx, p.vy) || 1, nx = -p.vy / v, ny = p.vx / v, big = p.size > 1.2;
      for (let k = 1; k <= 4; k++) {
        l.fillStyle = `rgba(${k < 3 ? '225,245,255' : '150,210,255'},${(0.55 - k * 0.11).toFixed(2)})`;
        const w = big && k < 3 ? 3 : 2;
        l.fillRect(Math.round(X(p.x - p.vx * 0.011 * (k + 1))) - (w >> 1), Math.round(Y(p.y - p.vy * 0.011 * (k + 1))) - (w >> 1), w, w);
      }
      for (let k = 0; k < (big ? 3 : 2); k++) {   // flakes fall off to the sides, each twinkling a moment, then left behind
        const ph = (s.t * 7 + k * 0.37 + p.x * 0.05) % 1, back = 0.03 + ph * 0.06, side = (hash(k, Math.floor(s.t * 7 + p.x * 0.05)) - 0.5) * 7;
        l.fillStyle = `rgba(240,250,255,${(0.85 * (1 - ph)).toFixed(2)})`;
        l.fillRect(Math.round(X(p.x - p.vx * back) + nx * side), Math.round(Y(p.y - p.vy * back) + ny * side * 0.7 + ph * 2), 1, 1);
      }
    }
    for (const p of s.projectiles) if (p.kind === 'dart') {   // a stone dart: a warm glint and a short streak of sparks behind it
      glow(X(p.x), Y(p.y), 6, p.gold ? 'rgba(255,200,80,A)' : 'rgba(255,130,60,A)', 0.4);
      for (let k = 1; k <= 3; k++) {
        l.fillStyle = p.gold ? `rgba(255,214,110,${0.5 - k * 0.13})` : `rgba(255,150,80,${0.45 - k * 0.12})`;
        l.fillRect(Math.round(X(p.x - p.vx * 0.014 * k)) - 1, Math.round(Y(p.y - p.vy * 0.014 * k)) - 1, 2, 2);
      }
    }
    for (const p of s.projectiles) if (p.kind === 'crack') glow(X(p.x), Y(p.y) + 4, 12, 'rgba(255,120,40,A)', 0.6 * Math.min(1, p.life / 0.15));
    for (const p of s.projectiles) if (p.kind === 'shard') {   // Гранёный венец: a soft glow and a short glitter behind each shard
      const up = shardLift(p);
      glow(X(p.x), Y(p.y) - up, p.kid ? 5 : 7, SHARD_GLOW[p.tier], 0.45);
      for (let k = 1; k <= (p.kid ? 2 : 3); k++) {
        l.fillStyle = SHARD_GLOW[p.tier].replace('A', (0.55 - k * 0.15).toFixed(2));
        l.fillRect(Math.round(X(p.x - p.vx * 0.014 * k)), Math.round(Y(p.y - p.vy * 0.014 * k)) - up, k > 2 ? 1 : 2, 1);
      }
    }
    for (const p of s.projectiles) if (p.kind === 'bolt') {
      glow(X(p.x), Y(p.y), p.star ? 11 : 9, p.star ? 'rgba(255,200,80,A)' : 'rgba(160,100,255,A)', 0.5);
      for (let k = 1; k <= 3; k++) {
        l.fillStyle = p.star ? `rgba(255,220,120,${0.55 - k * 0.13})` : `rgba(185,140,255,${0.5 - k * 0.13})`;
        l.fillRect(Math.round(X(p.x - p.vx * 0.012 * k)) - 1, Math.round(Y(p.y - p.vy * 0.012 * k)) - 1, 3 - (k > 2), 3 - (k > 2));
      }
    }
    for (const p of s.projectiles) if (p.tempered) {   // Калёный наконечник: a shot that went on through a foe glows white-hot, hotter
      const n = Math.min(3, p.tempered), v = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / v, uy = p.vy / v, x = X(p.x), y = Y(p.y);   // each time,
      glow(x, y, 7 + n * 3, 'rgba(255,150,50,A)', 0.45 + n * 0.15);   // with a long streak of embers behind it
      for (let k = 1; k <= 3 + n * 3; k++) {
        const w = (hash(k + Math.round(p.vx), Math.floor(s.t * 20)) - 0.5) * (1 + k * 0.25);
        l.fillStyle = k <= 2 ? `rgba(255,244,200,${(0.9 - k * 0.15).toFixed(2)})` : `rgba(255,${Math.max(80, 200 - k * 12)},50,${Math.max(0.15, 0.85 - k * 0.06).toFixed(2)})`;
        const sz = k <= 3 ? 2 : 1;
        l.fillRect(Math.round(x - ux * k * 2.4 - uy * w) - (sz >> 1), Math.round(y - uy * k * 2.4 + ux * w) - (sz >> 1), sz, sz);
      }
    }
    for (const k of s.jolts) {   // Искра в склянке: a spark leaping from the fallen foe to the next one, glowing mint
      const o = k.o, f = Math.min(1, k.t / CONFIG.hero.spill.fly), x0 = X(k.x), y0 = Y(k.y);
      k.hx = x0 + (X(o.x) - x0) * f; k.hy = y0 + (Y(o.y - o.r * 0.4) - y0) * f;
      glow(k.hx, k.hy, 8, 'rgba(90,255,210,A)', 0.9);
    }
    l.globalCompositeOperation = 'source-over';
    for (const k of s.jolts) if (k.hx !== undefined) {   // and the thread it draws behind it
      joltLine(X(k.x), Y(k.y), k.hx, k.hy, k.n, 0.9, true, Math.floor(s.t * 30));
      l.fillStyle = '#ffffff'; l.fillRect(Math.round(k.hx) - 1, Math.round(k.hy) - 1, 3, 3);
    }
    for (const p of s.projectiles) {
      if (p.kind === 'bolt') spr(p.star ? 'star' : 'bolt', 0, X(p.x), Y(p.y));
      else if (p.kind === 'soul') {   // Фонарь душ: a pale flame with a wavering tail back along its flight, a white heart
        const v = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / v, uy = p.vy / v, sx = X(p.x), sy = Y(p.y), C = p.burn ? SOUL_FIRE : SOUL_FL, fade = Math.min(1, p.life / 0.3);
        for (let k = 5; k >= 1; k--) {
          const wv = Math.sin(s.t * 20 + k * 1.3 + p.seed) * k * 0.35;
          l.globalAlpha = fade * (0.8 - k * 0.13); l.fillStyle = C[k > 3 ? 0 : 1];
          l.fillRect(Math.round(sx - ux * k * 2.2 - uy * wv) - (k < 3 ? 1 : 0), Math.round(sy - uy * k * 2.2 + ux * wv) - (k < 3 ? 1 : 0), k < 3 ? 2 : 1, k < 3 ? 2 : 1);
        }
        const hx = Math.round(sx), hy = Math.round(sy);
        l.globalAlpha = fade; l.fillStyle = C[1]; l.fillRect(hx - 2, hy, 5, 1); l.fillRect(hx, hy - 2, 1, 5);   // a little cross of flame
        l.fillStyle = C[2]; l.fillRect(hx - 1, hy - 1, 3, 3);
        l.fillStyle = C[3]; l.fillRect(hx, hy, 1, 1); l.fillRect(Math.round(sx + ux * 2), Math.round(sy + uy * 2), 1, 1); l.globalAlpha = 1;
      }
      else if (p.kind === 'shard') {   // a cut shard, point first, turned to where it flies (in sixteenth turns)
        const sp = SP.shard[p.tier + (p.kid ? 3 : 0)], a = Math.round(Math.atan2(p.vy, p.vx) / (Math.PI / 8)) * (Math.PI / 8);
        l.save(); l.translate(X(p.x), Y(p.y) - shardLift(p)); l.rotate(a); l.drawImage(sp.n, -Math.floor(sp.w / 2), -Math.floor(sp.h / 2)); l.restore();
      }
      else if (p.kind === 'dart') {   // a stone dart, turned to where it flies (in sixteenth turns)
        const sp = SP[p.gold ? 'dartGold' : 'dart'][0], a = Math.round(Math.atan2(p.vy, p.vx) / (Math.PI / 8)) * (Math.PI / 8);
        l.save(); l.translate(X(p.x), Y(p.y)); l.rotate(a); l.drawImage(sp.n, -Math.floor(sp.w / 2), -Math.floor(sp.h / 2)); l.restore();
      }
      else if (p.kind === 'spear') {
        const sp = SP[p.size > 1.2 ? 'spearBig' : 'spear'][0], a = Math.round(Math.atan2(p.vy, p.vx) / (Math.PI / 8)) * (Math.PI / 8);
        l.save(); l.translate(X(p.x), Y(p.y)); l.rotate(a); l.drawImage(sp.n, -Math.floor(sp.w / 2), -Math.floor(sp.h / 2)); l.restore();
      }
      else if (p.kind === 'crack') {   // Раскол земли: a fiery split runs along the ground behind the tip
        const ox = X(p.ox), oy = Y(p.oy) + 4, tx = X(p.x), ty = Y(p.y) + 4, len = Math.hypot(tx - ox, ty - oy), n = Math.max(1, Math.round(len / 5));
        const nx = -(ty - oy) / (len || 1), ny = (tx - ox) / (len || 1), seed = Math.floor(p.ox * 31) ^ Math.floor(p.vx);
        l.globalAlpha = Math.min(1, p.life / 0.15);
        const cool = 1 - p.life / p.maxLife;   // the split cools from the middle out
        for (const [col, wdt] of [['#140c0a', 3], [cool < 0.55 ? '#ff7a24' : '#a8341a', 1]]) {
          l.strokeStyle = col; l.lineWidth = wdt; l.beginPath(); l.moveTo(ox + 0.5, oy + 0.5);
          for (let i = 1; i <= n; i++) { const q = i / n, j = i < n ? (hash(i, seed) - 0.5) * 4 : 0; l.lineTo(Math.round(ox + (tx - ox) * q + nx * j) + 0.5, Math.round(oy + (ty - oy) * q + ny * j) + 0.5); }
          l.stroke();
        }
        l.fillStyle = '#ffe890'; l.fillRect(tx - 1, ty - 1, 2, 2);
        l.globalAlpha = 1;
      }
      else if (p.kind === 'allyarrow') {   // Пленный стрелок's arrow: a pale shaft with a dark head and two fletchings, drawn along its flight
        const v = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / v, uy = p.vy / v, sx = X(p.x), sy = Y(p.y);
        l.fillStyle = '#c8f0a0';   // a pale green streak behind, the colour of his ring, so his shots read apart from the foes'
        for (let k = 4; k <= 9; k++) { l.globalAlpha = 0.55 - k * 0.05; l.fillRect(Math.round(sx - ux * k), Math.round(sy - uy * k), 1, 1); }
        l.globalAlpha = 1; l.fillStyle = '#d8c49a';
        for (let k = -3; k <= 2; k++) l.fillRect(Math.round(sx + ux * k), Math.round(sy + uy * k), 1, 1);
        l.fillStyle = '#3a3e4a'; l.fillRect(Math.round(sx + ux * 3), Math.round(sy + uy * 3), 1, 1); l.fillRect(Math.round(sx + ux * 4), Math.round(sy + uy * 4), 1, 1);
        l.fillStyle = '#e8eef8'; for (const q of [-1, 1]) l.fillRect(Math.round(sx - ux * 3 - uy * q), Math.round(sy - uy * 3 + ux * q), 1, 1);
      }
      else if (p.kind === 'gale' && p.pearl) {   // Перламутровая раковина: the glanced shot flies back, a pearl with a shimmering trail
        const v = Math.hypot(p.vx, p.vy) || 1, sx = Math.round(X(p.x)), sy = Math.round(Y(p.y)), PEARL = ['#ffd6ec', '#d6f4ff', '#fff1c4'];
        for (let k = 1; k <= 4; k++) { l.globalAlpha = 0.75 - k * 0.15; l.fillStyle = PEARL[(k + Math.floor(s.t * 12)) % 3]; l.fillRect(Math.round(sx - p.vx / v * k * 2.5), Math.round(sy - p.vy / v * k * 2.5), 2, 2); }
        l.globalAlpha = 1; l.fillStyle = '#e8dcf0'; l.fillRect(sx - 1, sy - 1, 3, 3); l.fillStyle = '#ffffff'; l.fillRect(sx - 1, sy - 1, 1, 1);
        l.fillStyle = '#b8a8d0'; l.fillRect(sx + 1, sy + 1, 1, 1);
      }
      else if (p.kind === 'gale') {   // Око бури: a blown shot thrown back at the foes, a pale gold spark with a streak of wind behind
        const v = Math.hypot(p.vx, p.vy) || 1, sx = Math.round(X(p.x)), sy = Math.round(Y(p.y));
        l.fillStyle = '#cfe6ff';
        for (let k = 1; k <= 3; k++) { l.globalAlpha = 0.6 - k * 0.15; l.fillRect(Math.round(sx - p.vx / v * k * 3), Math.round(sy - p.vy / v * k * 3), 2, 1); }
        l.globalAlpha = 1; l.fillStyle = '#ffd54a'; l.fillRect(sx - 1, sy - 1, 3, 3); l.fillStyle = '#ffffff'; l.fillRect(sx, sy, 1, 1);
      }
      else if (p.kind === 'stone') {   // Праща: a pebble with a short fading tail back along its flight
        const sp = SP[p.lucky ? 'pebbleLucky' : 'pebble'][0], v = Math.hypot(p.vx, p.vy) || 1, sx = X(p.x), sy = Y(p.y);
        l.fillStyle = p.lucky ? '#9cf07a' : '#d8d0c0';
        for (let k = 1; k <= 3; k++) { l.globalAlpha = 0.5 - k * 0.13; l.fillRect(Math.round(sx - p.vx / v * k * 3) - 1, Math.round(sy - p.vy / v * k * 3) - 1, 2, 2); }
        l.globalAlpha = 1;
        l.drawImage(sp.n, Math.round(sx - sp.w / 2), Math.round(sy - sp.h / 2));
      }
      else if (p.kind === 'auger') {   // Гномий бурав: point first, its thread turning as it flies (four frames), over a small
        // shadow, a few fading specks behind; flying home it turns its point to the hero. In a foe it sinks in to the collar
        // from where it went in, and chips and then sparks spray back out of the hole, more and hotter as it spins up, a
        // ring round the hole filling as it nears its top spin
        const bore = p.st === 'bore', fr = SP[p.gold ? 'augerEver' : 'auger'][Math.floor(p.rot) & 3];
        const k = (Math.min(p.top, 1 + p.ramp * p.spun) - 1) / Math.max(1, p.top - 1);
        const a = Math.round(Math.atan2(p.uy, p.ux) / (Math.PI / 8)) * (Math.PI / 8), ca = Math.cos(a), sa = Math.sin(a);
        const ex = X(p.x), ey = Y(p.y), cx = Math.round(bore ? ex - ca * 3.5 : ex), cy = Math.round(bore ? ey - sa * 3.5 : ey);
        if (!bore) {
          shadow(cx, cy + 6, 6);
          for (let j = 1; j <= (p.st === 'thru' ? 5 : 3); j++) {
            l.fillStyle = p.gold ? `rgba(180,225,255,${(0.6 - j * 0.1).toFixed(2)})` : `rgba(200,205,215,${(0.55 - j * 0.1).toFixed(2)})`;
            l.fillRect(Math.round(cx - ca * (6 + j * 3)), Math.round(cy - sa * (6 + j * 3)), 1, 1);
          }
        }
        l.save(); l.translate(cx, cy); l.rotate(a); l.drawImage(fr.n, -8, -3); l.restore();
        if (bore) {
          const n = 2 + Math.round(k * 5), nx = -sa, ny = ca;
          for (let i = 0; i < n; i++) {
            const q = (s.t * 5 + i * 0.29 + (p.tid % 7) * 0.13) % 1, side = (hash(i, Math.floor(s.t * 5 + i * 0.29 + (p.tid % 7) * 0.13)) - 0.5) * 2;
            const hot = i % 2 === 1 || k > 0.6, c = !hot ? '200,170,120' : p.gold ? '190,235,255' : k > 0.5 ? '255,236,150' : '255,160,70';
            l.fillStyle = `rgba(${c},${(0.95 * (1 - q)).toFixed(2)})`;
            l.fillRect(Math.round(ex - ca * (2 + q * 9) + nx * side * q * 7), Math.round(ey - sa * (2 + q * 9) + ny * side * q * 7 + q * q * 3), 1, 1);
          }
          if (k > 0.02) {
            l.strokeStyle = p.gold ? 'rgba(170,225,255,0.85)' : 'rgba(255,150,70,0.85)'; l.lineWidth = 1;
            l.beginPath(); l.arc(Math.round(ex) + 0.5, Math.round(ey) + 0.5, 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); l.stroke();
          }
        }
      }
      else if (p.kind === 'tumble') {   // Перекати-поле: the bush hops along over its shadow, turning over in sixteenth turns as it
        // rolls (a frame for each size), a burr on its rim for each foe it took; dust kicks up behind where it lands
        const sp = SP[p.gold ? 'tumblePale' : 'tumble'], R = p.r * PPU, fr = sp[Math.max(0, Math.min(8, Math.round((R - 5) / 3)))];
        const v = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / v, uy = p.vy / v, hop = Math.round(Math.abs(Math.sin(p.age * 9 + p.seed * 6)) * (1.5 + R * 0.15));
        const sx = Math.round(X(p.x)), gy = Math.round(Y(p.y) + R * 0.55), cy = Math.round(Y(p.y) - R * 0.35) - hop;
        shadow(sx, gy, Math.max(4, Math.round(R * 1.5) - hop));
        for (let k = 1; k <= 3; k++) {   // the dust it raised
          const q = (p.age * 3 + k * 0.33) % 1;
          l.fillStyle = p.gold ? `rgba(255,226,160,${(0.45 * (1 - q)).toFixed(3)})` : `rgba(196,176,140,${(0.4 * (1 - q)).toFixed(3)})`;
          l.fillRect(Math.round(sx - ux * (R * 0.8 + q * 10) - uy * (k - 2) * 3), Math.round(gy - 1 - uy * (R * 0.5 + q * 8) - q * 3), 2, 2);
        }
        const a = Math.round(p.rot / (Math.PI / 8)) * (Math.PI / 8);
        l.save(); l.translate(sx, cy); l.rotate(a); l.drawImage(fr.n, -Math.floor(fr.w / 2), -Math.floor(fr.h / 2)); l.restore();
        for (let k = 0; k < Math.min(p.n, 12); k++) {   // the burrs turn with it
          const b = a + hash(k, Math.floor(p.seed * 1e4)) * Math.PI * 2, bx = Math.round(sx + Math.cos(b) * R * 0.8), by = Math.round(cy + Math.sin(b) * R * 0.8);
          l.fillStyle = '#22300e'; l.fillRect(bx - 1, by, 2, 1); l.fillStyle = '#6a8a2e'; l.fillRect(bx - 1, by - 1, 1, 1);
        }
      }
      else if (p.kind === 'disc') {   // Зеркальный диск: the glint turns an eighth a frame as it spins, two fading copies behind it,
        // a white flash as it glances off an edge, and it dims away at the end of its flight
        const sp = SP[p.pearl ? 'discPearl' : p.big ? 'discBig' : 'disc'], fr = sp[((Math.floor(p.rot / (Math.PI / 4)) % 4) + 4) % 4];
        const sx = X(p.x), sy = Y(p.y), fade = Math.min(1, p.life / DISC.fade);
        for (let k = 2; k >= 1; k--) {
          l.globalAlpha = (k === 1 ? 0.35 : 0.15) * fade;
          l.drawImage(fr.n, Math.round(sx - p.vx * 0.01 * k * PPU - fr.w / 2), Math.round(sy - p.vy * 0.01 * k * PPU - fr.h / 2));
        }
        l.globalAlpha = fade; l.drawImage(p.flash > 0.1 ? fr.wn : fr.n, Math.round(sx - fr.w / 2), Math.round(sy - fr.h / 2)); l.globalAlpha = 1;
        if (p.edge > 0 && p.glances > 0) {   // Скоморох: a bead of fire circles the disc for each glance it has taken, gold, then
          // orange, then red-hot, so a throw that has gathered its damage is seen coming
          const n = Math.min(6, p.glances), R = fr.w / 2 + 4, dir = p.spin < 0 ? -1 : 1, C = n < 3 ? ['#ffe27a', '#fff6d0'] : n < 5 ? ['#ff9a3a', '#ffd890'] : ['#ff4a2a', '#ffc080'];
          for (let k = 0; k < n; k++) {
            const a = s.t * 9 * dir + k / n * Math.PI * 2, bx = Math.round(sx + Math.cos(a) * R), by = Math.round(sy + Math.sin(a) * R * 0.8);
            for (let j = 1; j <= 2; j++) {   // its trail along the circle
              const b = a - dir * j * 0.32; l.globalAlpha = fade * (0.55 - j * 0.2); l.fillStyle = C[0];
              l.fillRect(Math.round(sx + Math.cos(b) * R), Math.round(sy + Math.sin(b) * R * 0.8), 1, 1);
            }
            l.globalAlpha = fade; l.fillStyle = '#2a1008'; l.fillRect(bx - 1, by, 2, 1);
            l.fillStyle = C[0]; l.fillRect(bx - 1, by - 1, 2, 2); l.fillStyle = C[1]; l.fillRect(bx - 1, by - 1, 1, 1);
          }
          l.globalAlpha = 1;
        }
      }
      else if (p.kind === 'sickle') {   // spins in eighth turns, like the axes
        const sk = SP[p.big ? 'sickleBig' : 'sickle'][0];
        whirled(X(p.x), Y(p.y), p, sk.n, sk.w, sk.h);
      }
      else if (p.kind === 'axe' || p.kind === 'whirl') {
        const sa = SP.axe[0];
        whirled(X(p.x), Y(p.y), p, p.vx < 0 ? sa.f : sa.n, sa.w, sa.h);
      }
    }

    drawVines(s, X, Y);   // Жадная лоза, over the crowd it holds, under the night
    drawRavens(s, X, Y);   // Чёрный ворон, over the crowd, under the night
    if (!s.over && !(s.shaft && s.shaft.ride)) drawGusli(s, X, Y);   // Гусли-самогуды
    if (s.gusN) gusliSmoke(s, X, Y);
    drawKites(s, X, Y);   // Воздушный змей, over the crowd too
    if (s.bubbles.length || s.bubbleCaught) drawBubbles(s, X, Y);   // Зачарованные пузыри, over the crowd
    if (s.lassoCaught) drawLassos(s, X, Y);   // Аркан: the ropes, over the crowd
    if (s.stasisT > 0) drawStasis(s, X, Y);   // Застывший миг

    if (G.look.mist) drawMist(s.t, camX, camY);
    if (s.murk) drawMurk(s, X, Y, camX, camY);
    if (opt.life && G.look.ambient) drawAmbient(G.look.ambient, s.t, camX, camY);

    if (s.lshade) longshadeLight(s);   // Долгая тень: the low sun from the west
    // time of day: golden hour for two minutes before dusk, then night falls over four minutes
    // (deeper when the Dusk Lord comes); beating him brings dawn back. Enemy orbs stay bright on top.
    {
      const m = s.t / 60, L = CONFIG.late.from, look = G.look;
      if (s.won && !s.endless) { if (dawnAt === null) dawnAt = now; } else dawnAt = null;
      const dawn = dawnAt === null ? 1 : Math.max(0, 1 - (now - dawnAt) / 1.5);
      const moonless = chMod(s, 'dark', 0, Math.max) > 0;   // «Безлунье»: night from the first minute
      const nightK = (moonless ? 1 : Math.max(0, Math.min(1, (m - L) / 4))) * dawn;
      const goldK = Math.max(0, Math.min(1, (m - L + 2) / 2)) * (1 - nightK) * dawn;
      if (goldK > 0) {
        l.globalCompositeOperation = 'soft-light';
        l.fillStyle = `rgba(${look.sunset},${(goldK * 0.75).toFixed(3)})`; l.fillRect(0, 0, W, H);
        l.globalCompositeOperation = 'source-over';
      }
      // Вечная ночь: the night turns crimson over a few seconds and stays a little deeper
      const red = s.endless ? Math.min(1, (s.t - s.endlessFrom) / 3) : 0;
      const darkA = nightK * (s.finale ? 0.54 : 0.46) + red * 0.04;
      if (red > 0) {   // a blood-red cast over everything, the lit circles included
        l.globalCompositeOperation = 'soft-light';
        l.fillStyle = `rgba(255,40,70,${(red * 0.3).toFixed(3)})`; l.fillRect(0, 0, W, H);
        l.globalCompositeOperation = 'source-over';
      }
      if (darkA > 0.01) {
        const d = dctx;
        d.globalCompositeOperation = 'copy'; d.globalAlpha = 1;
        const nc = red ? look.night.split(',').map((v, i) => Math.round(+v + (CRIMSON[i] - v) * red)).join(',') : look.night;
        d.fillStyle = `rgba(${nc},${darkA.toFixed(3)})`; d.fillRect(0, 0, W, H);
        d.globalCompositeOperation = 'destination-out';
        let budget = 90;                                                     // caps the cost in a crowded late game
        const light = (x, y, r, a) => {
          r = Math.max(4, Math.round(r / 2) * 2);
          if (budget <= 0 || a <= 0 || x < -r || y < -r || x > W + r || y > H + r) return;
          budget--; d.globalAlpha = Math.min(1, a);
          d.drawImage(lightSprite(r), Math.round(x) - r, Math.round(y) - r);
        };
        const hx = X(h.x), hy = Y(h.y) + 4;
        light(hx, hy, 80 + (Math.floor(now * 7) % 3) * 2, 1);                    // the hero's own torch
        for (const w of s.weapons) {
          const k = WEAPONS[w.id].kind || w.id;
          if (k === 'aura' && w.radius) light(hx, hy + 2, w.radius * PPU + 14, 0.85);
          if (k === 'orbit') for (const b of w.blades) light(X(b.x), Y(b.y), 10, 0.4);
          if (k === 'thread' && w.pegs) for (const p of w.pegs) light(X(p.x), Y(p.y) - 3, 10, 0.3);   // Серебряная нить: each peg glints in the dark
          if (k === 'flail' && w.balls && w.rage > 0) for (const b of w.balls) light(X(b.x), Y(b.y) - 5, 16, 0.6);
          if (k === 'vine' && w.vines) for (const v of w.vines) if (v.id && v.k >= 1) light(X(v.x), Y(v.y) + 2, 12, s.t - (v.sipT ?? -9) < 0.35 ? 0.45 : 0.2);   // a held foe stays in sight   // Цепь возмездия's balls glow red-hot in their rage
          if (k === 'prism' && w.px !== undefined) {   // the crystal glimmers; a beam lights the ground along its length
            light(X(w.px), Y(w.py), 14, 0.5);
            for (const b of w.beams || []) {
              const L = (w.L || w.st.len * s.stats.area) * PPU, q = b.done ? 0.5 : 0.9;
              for (let i = 18; i < L; i += 26) light(X(w.px) + Math.cos(b.a) * i, Y(w.py) + Math.sin(b.a) * i, 16, q);
              if (w.fork) light(X(w.px) + Math.cos(b.a) * L * PRISM.fork.at, Y(w.py) + Math.sin(b.a) * L * PRISM.fork.at, 26, q);   // and where it splits
            }
          }
        }
        for (const z of s.hazards) if (!z.dead && z.kind === 'sun') light(X(z.x), Y(z.y), z.r * PPU + 14, z.out >= 0 ? 0.4 : 0.85);   // Солнцелов's spot: sunlight in the night
        for (const z of s.hazards) if (!z.dead && z.kind === 'jet') { const L = ENEMIES[z.by].jet.len, ux = Math.cos(z.a), uy = Math.sin(z.a); for (let i = 1; i <= 3; i++) light(X(z.x + ux * L * i / 3.5), Y(z.y + uy * L * i / 3.5), 22, 0.75); }   // Горнодув's jet lights the night
        for (const z of s.hazards) if (!z.dead && z.kind && z.kind !== 'meteor' && z.kind !== 'sun' && z.kind !== 'jet') light(X(z.x), Y(z.y), z.r * PPU + (z.kind === 'ember' ? 8 : 2), z.kind === 'ember' ? 0.7 : 0.3);   // orbs glow on top anyway
        for (const z of s.hazards) if (!z.dead && z.kind === 'meteor') { const q = 1 - z.t / z.life; light(X(z.x) - q * 60, Y(z.y) - q * 150, 26, 0.9); }
        for (const m of s.helms) if (m.st !== 'rest') light(X(m.x), Y(m.y) - 3, m.st === 'fly' ? 20 : 16, 0.6);   // the ember in a knight's helmet
        for (const p of s.leaves) light(X(p.x), Y(p.y) - 3, 26, 0.42 * Math.min(1, p.t / 0.3, (CONFIG.hero.leaf.life - p.t) / 0.9));   // Метельщица's smouldering leaves
        for (const p of s.stubs) if (CONFIG.hero.stub.life - p.t > 0.6) light(X(p.x), Y(p.y) - 6, 26, 0.55 * Math.min(1, p.t / 0.25));   // Свечница's candle stubs
        if (s.chalk) light(X(s.chalk.x), Y(s.chalk.y) - 3, CONFIG.props.chalk.r * PPU + 4, 0.4 * Math.min(1, s.chalk.t / 0.5));   // Обережный мел: the four candles light the circle
        if (s.shaft && !s.shaft.end) for (const [x, y] of [[s.shaft.ax, s.shaft.ay], [s.shaft.bx, s.shaft.by]]) light(X(x), Y(y) - 14, 22, 0.55 * Math.min(1, s.shaft.t / CONFIG.shaft.rise));   // Старая штольня: the miners' lanterns
        if (s.sundew) { const k = s.sundew, H = dewHead(s, k, X, Y), B = k.end === 'bloom'; if (k.end !== 'wither') light(H.x, H.y, B ? 60 : 34, (B ? 0.85 : 0.55) * H.up * (B ? Math.max(0, 1 - k.endT / CONFIG.sundew.bloom) : 1)); }   // Росянка: the dew on it glimmers
        if (s.drake) { const k = s.drake, C = CONFIG.drake, q = Math.min(1, k.heat / C.need); if (k.st === 'held') light(X(s.hero.x), Y(s.hero.y) - 27, 22 + 20 * q, 0.4 + 0.4 * q); else if (k.st === 'fly') { light(X(k.x), Y(k.y) - 30, 30, 0.5); if (k.blow > 0) light(X(k.x) + Math.cos(k.a) * C.len * 0.6 * PPU, Y(k.y) + Math.sin(k.a) * C.len * 0.6 * PPU, 64, 0.85); } else if (k.st !== 'gone') light(X(k.x), Y(k.y) - 10, k.st === 'hatch' ? 50 : 26, (k.st === 'hatch' ? 0.85 : 0.6) * (k.st === 'lost' ? Math.max(0, 1 - k.stT / C.fade) : 1)); }   // Драконье яйцо: it glimmers, the breath lights the ground
        if (s.bkh) light(X(s.bkh.x), Y(s.bkh.y), CONFIG.barkhan.r * PPU * 1.25, 0.42 * bkhShow(s.bkh));   // Бархан: the pale sand shows in the dark
        if (s.sman && s.sman.st !== 'gone' && s.sman.st !== 'lost') { const k = s.sman, L = k.st === 'man' && k.q >= 1; light(X(k.x) - (L ? k.face * 21 : 0), Y(k.y) - (L ? 28 : 12), L ? 58 : 24 + 10 * k.q, L ? 0.85 : 0.5); }   // Снеговик: snow shows in the dark, the big one's lantern lights the ground
        if (s.samovar && s.samovar.st !== 'gone') { const k = s.samovar, hot = k.st === 'whistle' || k.st === 'boil'; light(X(k.x), Y(k.y) - 14, hot ? 60 : 22 + k.fed * 5, hot ? 0.8 : 0.45 + 0.06 * k.fed); for (const c of k.cones) if (c.ft < 0 && k.st === 'cold') light(X(c.x), Y(c.y) - 4, 12, 0.5); }   // Самовар: its fire, and a glint on each cone
        if (s.rick && s.rick.lit && !s.rick.end) light(X(s.rick.x), Y(s.rick.y) - 14, 56, 0.85);   // Скирда: the fire lights the field round it
        if (s.vein && !s.vein.dead) light(X(s.vein.x), Y(s.vein.y) - 10, 30 + 12 * s.vein.left / CONFIG.vein.n, 0.55 * Math.min(1, s.vein.t / CONFIG.vein.rise));   // Самоцветная жила: its crystals glow in the dark
        if (s.caravan) { const v = s.caravan, fd = v.end ? Math.max(0, 1 - v.endT / CONFIG.caravan.fade) : 1; for (const c of v.camels) light(X(c.x), Y(c.y) - 18, 30, 0.32 * fd); }   // Призрачный караван: the ghosts glow faintly
        if (s.spring) { const w = springWarm(s.spring); if (w > 0) light(X(s.spring.x), Y(s.spring.y), CONFIG.hotspring.r * PPU + 6, 0.45 * w); }   // Горячий источник: the warm water glows in the dark
        if (s.heel) light(X(s.heel.x), Y(s.heel.y), 20, 0.5);   // «Тень по пятам»: the shadow stands dark in a cold glow, seen coming at night too
        if (s.fliesT > 0) for (let i = 0; i < CONFIG.props.flies.n; i++) { const [x, y] = flyPos(s, i); light(X(x), Y(y), 20, 0.55 * Math.min(1, s.fliesT / 1.5)); }   // the fireflies light the dark round the hero
        for (let i = 0; i < glowSpots.length; i += 3) light(glowSpots[i] - 1, glowSpots[i + 1], glowSpots[i + 2] ? 26 : 18, glowSpots[i + 2] ? 0.75 : 0.4);
        for (const e of s.enemies) {
          const ed = ENEMIES[e.type];
          if (e.boss) light(X(e.x), Y(e.y), ed.final ? 44 : 34, 0.5);
          else if (e.elite) light(X(e.x), Y(e.y), 20, 0.55);
          else if (ed.float) light(X(e.x), Y(e.y), 16, 0.7);
          else if (ed.lamp) {
            light(X(e.x), Y(e.y) + ed.lamp[1] + 4, 26, 0.75);   // a miner's lamp lights the dark around his head
            if (ed.watch && e.state && e.state !== 'leave' && !(e.restT > 0)) for (const q of [0.3, 0.55, 0.8])   // a sentry's light cone shows in the dark
              light(X(e.x) + e.cdx * ed.watch.len * PPU * q, Y(e.y) + 6 + e.cdy * ed.watch.len * PPU * q, ed.watch.len * PPU * Math.tan(ed.watch.cone) * q + 6, 0.55);
          }
          else if (ed.song && (e.state === 'wake' || e.state === 'sing')) {   // Поющий лик: its eyes, and its song along the ray
            light(X(e.x), Y(e.y), 20, 0.6);
            if (e.state === 'sing') for (const q of [0.35, 0.65, 0.9]) light(X(e.x) + Math.cos(e.ang) * ed.song.len * PPU * q, Y(e.y) + 4 + Math.sin(e.ang) * ed.song.len * PPU * q, 14 + 10 * q, 0.6);
          }
          else if (ed.chain) light(X(e.x), Y(e.y) - 1, e.head ? 16 : 9, e.head ? 0.6 : 0.3);   // Жильный многоног: its veins glow in the dark, the head's eyes most
          else if (ed.sting && e.state === 'sting') light(X(e.stx), Y(e.sty) + 4, 22, 0.6);   // the mark on the sand shows in the dark
          else if (ed.eat && e.belly > 0) light(X(e.x), Y(e.y) - 4, Math.min(30, 12 + e.belly), 0.6);   // and a full sac lights the dark round him
          else if (ed.egg) { const k = Math.max(0, 1 - e.hatchT / ed.egg.hatch); light(X(e.x), Y(e.y), 12 + 10 * k, 0.4 + 0.4 * k); }   // Жаркое яйцо glows in the dark, hotter near hatching
          else if (ed.lay) light(X(e.x), Y(e.y) + 2, 16, e.state === 'squat' ? 0.7 : 0.45);   // and so does a brooder's craw
          else if (ed.blast) light(X(e.x), Y(e.y), e.state === 'swell' ? 30 : 12, e.state === 'swell' ? 0.85 : 0.35);   // a bloater's cracked belly
        }
        if (s.funnel && s.funnel.t > CONFIG.funnel.warn * 0.5) light(X(s.funnel.x), Y(s.funnel.y), CONFIG.funnel.r * PPU * 0.75, 0.35);   // pale running sand shows in the dark
        if (s.watch && s.watch.end !== 'out') light(X(s.watch.x), Y(s.watch.y) - 10, s.watch.end ? 90 * (1 - s.watch.endT / CONFIG.watch.fade) : 40 + 40 * s.watch.hp / CONFIG.watch.hp, s.watch.end ? 1 : 0.8);   // the watch fire lights the ruins round it
        if (s.giant) giantLights(s, X, Y, light);   // «Спящий великан»
        if (s.belt && s.belt.st === 'lie') light(X(s.belt.x), Y(s.belt.y), 46, 0.8);   // «Дырявый пояс»: the weapon gleams in the dark
        if (s.stare) { const o = stareOpen(s.stare), R = CONFIG.stare.r * PPU; for (const i of [-1, 0, 1]) light(X(s.stare.x) + i * R * 0.5, Y(s.stare.y), (i ? 40 : 66) * (0.4 + 0.6 * o), (s.stare.st === 'look' ? 0.75 : 0.5) * Math.min(1, o * 2)); }   // «Око сумрака» glows
        if (s.place) light(X(s.place.x), Y(s.place.y), CONFIG.omen.place.r * PPU * 1.3, (s.placeIn ? 0.6 : 0.45) * Math.max(0, Math.min(1, s.place.t / 0.6, (CONFIG.omen.place.life - s.place.t) / 0.5)));   // Место силы: the circle lights the night
        if (s.fork) { const k = s.fork, r = forkRise(k); light(X(k.x), Y(k.y) - 10, 30, 0.7 * r); for (let i = 0; i < 3; i++) if (k.got < 0 || k.got === i) { const [x, y] = forkEnd(k, i); light(X(x), Y(y) - 8, 30, 0.8 * r); light(X((x + k.x) / 2), Y((y + k.y) / 2), 20, 0.5 * r); } }   // Распутье: its roads shine in the dark
        if (s.comet) { const k = s.comet, R = CONFIG.omen.comet.reach * PPU, x = X(s.hero.x), y = Y(s.hero.y), a = Math.min(1, (s.t - k.at) / 0.7); light(x, y - COMET_UP, 30, 0.8 * a); for (const [q, r] of [[0.1, 20], [0.2, 32], [0.33, 48], [0.5, 68], [0.72, 92]]) light(x + k.ux * R * q, y + k.uy * R * q, r, 0.7 * a); }   // Хвостатая звезда: her tail lights the dark
        if (s.zodiac) for (const p of s.zodiac.stars) light(X(p.x), Y(p.y) - 8, 16, 0.6 * zodiacFade(s, p));   // Созвездие: its stars shine in the dark
        if (s.fairy && s.fairy.end !== 'done') light(X(s.fairy.x), Y(s.fairy.y), CONFIG.fairy.r * PPU * 1.2, (0.25 + 0.45 * s.fairy.lit / CONFIG.fairy.n) * (s.fairy.end ? 1 - s.fairy.endT / CONFIG.fairy.wither : 1));   // the glowing mushrooms light their glade
        for (const p of s.pickups) light(X(p.x), Y(p.y), p.kind === 'chest' ? 26 : p.kind === 'coin' || p.kind === 'potion' ? 10 : 18, p.kind === 'chest' ? 0.85 : 0.5);
        for (const p of s.props) if (!p.dead) light(X(p.x), Y(p.y) - 12, 34 + (Math.floor(now * 6 + p.seed * 5) % 3) * 2, 0.95);   // lanterns light the night
        for (const m of s.mounds) if (!m.dam && !m.trunk) light(X(m.x), Y(m.y) - 16, 26, 0.4 * Math.min(1, (m.life - m.t) / 1.5));   // the crystals in a fresh heap glimmer
        for (const e of s.enemies) if (!e.dead && ENEMIES[e.type].mimic) light(X(e.x), Y(e.y) - 12, 34 + (Math.floor(now * 6 + e.phase * 5) % 3) * 2, 0.95);   // and so do the false ones
        for (const e of s.enemies) if (!e.dead && e.burnT > 0) light(X(e.x), Y(e.y) - 8, 14, 0.5);   // foes set alight glow
        for (const e of s.enemies) if (!e.dead && e.litT > 0) light(X(e.x), Y(e.y) - 6, 24, 0.75);   // so does a moth alight, brighter
        if (s.altar) light(X(s.altar.x), Y(s.altar.y) - 14, s.vow ? 46 : 34, 0.8);
        if (s.trader) light(X(s.trader.x), Y(s.trader.y) - 18, 36, 0.85);   // the merchant's lantern
        if (s.captive) light(X(s.captive.x), Y(s.captive.y) - 12, 26, 0.6);
        if (inMortar(s)) light(X(h.x), Y(h.y) + 12 - heroUp(s) + 10, 34, 0.8);   // the witch-fire under the mortar
        for (const row of s.salRows) for (const p of row.pts) {   // Потешные огни light up the night
          const C = CONFIG.props.salute, z = C.high * PPU;
          if (p.t < 0) light(X(p.x), Y(p.y) - 8, 14, 0.35);
          else if (p.t < C.rise) { const w = p.t / C.rise; light(X(p.x + (p.bx - p.x) * w), Y(p.y + (p.by - p.y) * w) - z * w, 26, 0.8); }
          else if (p.t < C.rise + C.fall * 1.6) { const u = (p.t - C.rise) / C.fall, a = u < 1 ? 1 : 1 - (u - 1) / 0.6; light(X(p.bx), Y(p.by) - z * (1 - Math.min(1, u)), 84, a); light(X(p.bx), Y(p.by), 74, 0.9 * a); }
        }
        for (const row of s.salRows) if (row.bird) { const B = row.bird, F = CONFIG.props.salute.bird, a = B.end > 0 ? B.end / F.away : 1; light(X(B.x), Y(B.y) - F.high * PPU, 64, a); light(X(B.x), Y(B.y), 60, 0.8 * a); }
        if (s.sword) { const W = s.sword, c = W.st === 'up' || W.st === 'hold' ? W.len * 0.55 : 0; light(X(W.x + Math.cos(W.a) * c), Y(W.y + Math.sin(W.a) * c), 18 + W.len * 0.7, 0.75); }   // Меч-кладенец: the runes light his way
        if (s.seine) light(X(s.seine.x), Y(s.seine.y), 14 + s.seine.r * PPU * 0.8, 0.45 + 0.35 * seineHeat(s, s.seine));   // Невод: the strands glimmer
        if (s.mirage) light(X(s.mirage.x), Y(s.mirage.y), 30, 0.6);   // the double glimmers in the dark
        for (const c of s.gas) light(X(c.x), Y(c.y), c.r * PPU * (c.lit ? 1.4 : 0.8), c.lit ? 0.8 : 0.16 * Math.min(1, c.t / CONFIG.gas.rise));   // Гремучий газ glows faintly; a lit one burns bright
        if (s.wisps) {   // the marsh light shows from afar in the dark; the burning path lights its way
          const w = s.wisps, C = CONFIG.wisps;
          if (!w.flare) { const p = wispPos(w); light(X(p.x), Y(p.y) - C.hover * PPU, 34, 0.8 * (w.end ? 1 - w.endT / C.fade : 1)); }
          else for (let d = 0; d < Math.min(w.flare.d, w.flare.len); d += 22) {
            const age = (w.flare.d - d) / C.flare.speed; if (age >= C.flare.glow) continue;
            const p = wispAlong(w.flare.pts, d); light(X(p.x), Y(p.y), 30, 0.85 * (1 - age / C.flare.glow));
          }
        }
        if (s.thunder) {   // Сухая гроза: the burning grass lights the night (one light for every 2×2 cells), a bolt flashes it white
          const st = s.thunder, C = CONFIG.thunder;
          for (const k in st.cells) {
            const c = st.cells[k], age = st.t - c.at;
            if (age < 0 || age >= C.burn || (c.i & 1) || (c.j & 1)) continue;
            light(X((c.i + 1) * C.cell), Y((c.j + 1) * C.cell), 34, 0.75 * Math.min(1, age / 0.3, (C.burn - age) / 0.5));
          }
          for (const B of st.bolts) if (B.hit && st.t - B.at < 0.5) light(X(B.x), Y(B.y), 90, 1 - (st.t - B.at) / 0.5);
        }
        if (s.rift && s.rift.t > CONFIG.rift.warn * 0.5) for (let i = 0; i < s.rift.pts.length; i += 2) light(X(s.rift.pts[i][0]), Y(s.rift.pts[i][1]), 30, s.rift.t < CONFIG.rift.warn ? 0.35 : 0.8 * Math.max(0, 1 - Math.max(0, s.rift.t - CONFIG.rift.warn - CONFIG.rift.open) / CONFIG.rift.cool));   // the lava lights the night
        if (s.markId != null) for (const e of s.enemies) if (e.marked && !e.dead) { light(X(e.x), Y(e.y), 20, 0.5); break; }
        for (const r of s.rugs) light(X(r.x), Y(r.y) - 4, 30, 0.6);   // Шальной ковёр, tame, glints in the dark
        for (const c of s.charms) if (!c.dead) light(X(c.x), Y(c.y) - 10, 26, 0.6);   // Заговорённая элита: the stone's rune glows in the dark
        for (const e of s.enemies) if (e.trait === 'toy' && !e.dead && !e.under && !e.blink && e.toySt !== 'done') light(X(e.x), Y(e.y), e.toySt === 'spin' ? 46 : 34, e.toySt === 'spin' ? 0.7 : 0.4);   // Заводная элита: her brass, her dial
        for (const e of s.enemies) if (e.trait === 'tabor' && !e.dead && !e.under && !e.blink) light(X(e.x), Y(e.y), 26, e.tabCd <= CONFIG.elite.traits.tabor.hush ? 0.6 : 0.35);   // Элита с бубном: the gleam of its jingles
        for (const e of s.enemies) if (e.trait === 'leech' && !e.dead && e.sipXp > 0) light(X(e.x), Y(e.y) - 4, 18, 0.5);   // Элита-пиявка: the light it drank glows in it
        for (const e of s.enemies) if (e.trait === 'bind' && !e.dead && e.links && e.links.length) for (const k of e.links) {   // the chains glow in the dark
          const m = s.enemies.find(o => o.id === k.id && !o.dead); if (m) light(X((e.x + m.x) / 2), Y((e.y + m.y) / 2) + 6, 18, 0.45);
        }   // the marked foe is never lost in the dark   // the captive archer stays in sight in the dark
        if (s.herd && s.herd.deer) for (const d of s.herd.deer) light(X(d.x), Y(d.y) - 8, 24, 0.7);   // the stags shine in the dark
        for (const w of s.weapons) if (w.pets) for (const p of w.pets) light(X(p.x), Y(p.y) - 4, 18, 0.5);
        if (s.hatT > 0) light(X(s.hatX), Y(s.hatY), 26, 0.6);   // Шапка-невидимка: the likeness glimmers
        for (const w of s.waves) { const F = yokeFront(CONFIG.hero.yoke, w.t) * CONFIG.hero.yoke.len * s.stats.area; light(X(w.x + w.ux * F), Y(w.y + w.uy * F), 60, 0.7 * Math.max(0, 1 - w.t / (CONFIG.hero.yoke.run + 0.6))); }   // Коромысло's wave
        for (const q of s.quilts) light(X(q.x), Y(q.y), 74, 0.5 * Math.min(1, q.t / CONFIG.hero.quilt.fly, (CONFIG.hero.quilt.fly + CONFIG.hero.quilt.lie + CONFIG.hero.quilt.off - q.t) / 0.5));   // Лоскутница's quilts
        for (const p of s.glasses) light(X(p.x), Y(p.y) - 12, 24, 0.55 * Math.min(1, p.t / 0.3));   // Зеркальщица's mirrors gleam
        for (const w of s.weapons) if (w.echoes) for (const c of w.echoes) light(X(c.x), Y(c.y) - 4, 26, 0.7);
        for (const w of s.weapons) if (w.tune) { const [gx, gy] = gusliAt(s, X, Y); light(gx, gy, 26, 0.6); }   // Гусли-самогуды
        for (const k of s.husks) light(X(k.x), Y(k.y), 36, 0.65);   // Элита-матрёшка
        for (const e of s.enemies) if (!e.dead && (e.matN > 0 || e.huskHp > 0)) light(X(e.x), Y(e.y) - 6, e.matN > 0 ? 40 : 26, e.matN > 0 ? 0.6 : 0.45);
        if (s.vanka) light(X(s.vanka.x), Y(s.vanka.y), 66, 0.9);   // Ванька-встанька
        if (s.soloN) for (const e of s.enemies) if (soloOn(e)) light(X(e.x), Y(e.y), 40, 0.6);   // Гусляр: his soloist
        for (const w of s.weapons) if (w.needles) for (const c of w.needles) { if (c.st === 'fly') light(X(c.x), Y(c.y) - 4, 18, 0.7); for (const p of c.k) if (p.on) light(X(p.x), Y(p.y) - 3, 13, 0.4); }   // Портновская игла
        for (const w of s.weapons) if (w.hares) { for (const c of w.hares) light(X(c.x), Y(c.y) - 4, 30, 0.85); if (w.suns) for (const p of w.suns) light(X(p.x), Y(p.y), p.r * PPU * 1.1, 0.7 * Math.min(1, (w.st.glow - p.t) / 0.4)); }   // Солнечный зайчик
        for (const w of s.weapons) if (w.wells) for (const p of w.wells) light(X(p.x), Y(p.y) + 3, p.R * PPU, 0.25 * Math.min(1, p.t / WELL.open));   // a pool of dusk glows faintly at its rim
        for (const p of s.projectiles) {
          if (p.kind === 'bolt') light(X(p.x), Y(p.y), p.star ? 18 : 14, 0.8);
          else if (p.kind === 'spear') light(X(p.x), Y(p.y), p.size > 1.2 ? 18 : 14, 0.6);
          else if (p.kind === 'thorn') light(X(p.x), Y(p.y), p.r * PPU, 0.15);
          else if (p.kind === 'sickle') light(X(p.x), Y(p.y), p.big ? 22 : 14, 0.6);
          else if (p.kind === 'disc') light(X(p.x), Y(p.y), p.pearl ? 20 : 15, (p.flash > 0 ? 0.8 : 0.55) * Math.min(1, p.life / DISC.fade));
          else if (p.kind === 'stone' && p.lucky) light(X(p.x), Y(p.y), 12, 0.5);
          else if (p.kind === 'crack') light(X(p.x), Y(p.y) + 4, 18, 0.7);
          else if (p.kind === 'rune') light(X(p.x), Y(p.y), p.gold ? 16 : 12, p.arm <= 0 ? 0.45 : 0.15);
          else if (p.kind === 'idol') light(X(p.x), Y(p.y) - 5, p.gold ? 16 : 13, p.flash > 0 ? 0.6 : 0.3);   // the embers in its eyes
          else if (p.kind === 'dart') light(X(p.x), Y(p.y), 8, 0.3);
          else if (p.kind === 'star') light(X(p.x), Y(p.y), p.R * PPU * 0.9, 0.22 * Math.min(1, p.life / 0.6));
          else light(X(p.x), Y(p.y), 10, 0.35);
        }
        for (const f of s.fx) {
          if (f.type === 'zap') light(X(f.x), Y(f.y), 40, 0.9 * (1 - f.t / f.life));
          else if (f.type === 'joltarc') light(X(f.tx), Y(f.ty), 18, 0.5 * (1 - f.t / f.life));   // Искра в склянке
          else if (f.type === 'fall') light(X(f.x), Y(f.y), 96, 1.2 * (1 - f.t / f.life));
          else if (f.type === 'ring') light(X(f.x), Y(f.y), f.r * PPU * 0.8, 0.6 * (1 - f.t / f.life));
          else if (f.type === 'strew') light(X(f.x), Y(f.y), f.r * PPU * 0.9, 0.7 * (1 - f.t / f.life));   // Россыпь
          else if (f.type === 'runeburst') light(X(f.x), Y(f.y), f.r * PPU, 0.9 * (1 - f.t / f.life));
          else if (f.type === 'wellburst') light(X(f.x), Y(f.y), f.r * PPU, 0.9 * (1 - f.t / f.life));
          else if (f.type === 'watchflare') light(X(f.x), Y(f.y), 110, 1 - f.t / f.life);
          else if (f.type === 'fairyburst') light(X(f.x), Y(f.y), 60, 0.9 * (1 - f.t / f.life));
          else if (f.type === 'wispcatch') light(X(f.x), Y(f.y), 36, 0.9 * (1 - f.t / f.life));
          else if (f.type === 'gasboom') light(X(f.x), Y(f.y), f.r * PPU * 1.8, 1 - f.t / f.life);
          else if (f.type === 'blast') light(X(f.x), Y(f.y), f.r * PPU * 1.6, 1 - f.t / f.life);
          else if (f.type === 'mothfire') light(X(f.x), Y(f.y), f.r * PPU * 1.5, 0.9 * (1 - f.t / f.life));
          else if (f.type === 'mothlight') light(X(f.x), Y(f.y), 22, 0.8 * (1 - f.t / f.life));
          else if (f.type === 'misfire') light(X(f.x), Y(f.y), f.r * PPU * 1.3, 0.8 * (1 - f.t / f.life));
          else if (f.type === 'zodiac') light(X(f.x), Y(f.y), Math.min(110, 20 + Math.max(...f.pts.map(p => Math.hypot(p.x - f.x, p.y - f.y))) * PPU), 0.9 * (1 - f.t / f.life));
          else if (f.type === 'glassbreak') light(X(f.x), Y(f.y) - 6, f.r * PPU * 1.2, 0.9 * (1 - f.t / f.life));
          else if (f.type === 'sewheap') light(X(f.x), Y(f.y), 26 + Math.min(12, f.n) * 2, 0.8 * (1 - f.t / f.life));
          else if (f.type === 'hareland') light(X(f.x), Y(f.y), f.r * PPU * 1.5, 0.9 * (1 - f.t / f.life));
          else if (f.type === 'seineburst') light(X(f.x), Y(f.y), 40 + f.r * PPU, 0.95 * (1 - f.t / f.life));
          else if (f.type === 'mirageburst') light(X(f.x), Y(f.y), 40, 0.8 * (1 - f.t / f.life));
          else if (f.type === 'tabfall') light(X(f.x), Y(f.y), 40, 0.7 * (1 - f.t / f.life));   // Элита с бубном
          else if (f.type === 'beltgrab') light(X(f.x), Y(f.y), CONFIG.belt.r * PPU, 0.9 * (1 - f.t / f.life));   // «Дырявый пояс»
          else if (f.type === 'starehit') light(X(f.x), Y(f.y), 44, 0.8 * (1 - f.t / f.life));   // «Око сумрака»
          else if (f.type === 'swapland') { light(X(f.x), Y(f.y), 36, 0.7 * (1 - f.t / f.life)); light(X(f.ex), Y(f.ey), 36, 0.7 * (1 - f.t / f.life)); }   // Элита-подменыш
          else if (f.type === 'leechspill') light(X(f.x), Y(f.y), 44, 0.8 * (1 - f.t / f.life));   // Элита-пиявка
          else if (f.type === 'matburst' || f.type === 'matopen') light(X(f.x), Y(f.y), 44, 0.8 * (1 - f.t / f.life));   // Элита-матрёшка
          else if (f.type === 'toyburst') light(X(f.x), Y(f.y), 60, 0.9 * (1 - f.t / f.life));   // Заводная элита
          else if (f.type === 'yokeheal') light(X(f.x), Y(f.y), 46, 0.8 * (1 - f.t / f.life));   // Коромысло
          else if (f.type === 'hat' || f.type === 'hatoff') light(X(f.x), Y(f.y), 44, 0.8 * (1 - f.t / f.life));   // Шапка-невидимка
          else if (f.type === 'cuckoo') light(X(f.x), Y(f.y) - 20, 60, 0.6 * (1 - f.t / f.life));
          else if (f.type === 'hornblow') light(X(f.x), Y(f.y), f.r * PPU * 0.8, 0.45 * (1 - f.t / f.life));
          else if (f.type === 'revenge') light(X(f.x), Y(f.y), f.r * PPU * 0.9, 0.6 * (1 - f.t / f.life));
          else if (f.type === 'shieldbreak') light(X(f.x), Y(f.y), 34, 0.7 * (1 - f.t / f.life));
          else if (f.type === 'quake' && f.big) light(X(f.x), Y(f.y) + 4, f.r * PPU, 0.7 * (1 - f.t / f.life));
        }
        d.globalAlpha = 1; d.globalCompositeOperation = 'source-over';
        l.drawImage(dark, 0, 0);
        l.globalCompositeOperation = 'lighter';                               // warm flicker around the torch
        glow(hx, hy - 2, 44, 'rgba(255,160,80,A)', nightK * (0.1 + 0.03 * Math.sin(now * 9)));
        const pg = `rgba(${PROP_GLOW[G.look.prop] || PROP_GLOW.lantern},A)`;
        for (const p of s.props) if (!p.dead) glow(X(p.x), Y(p.y) - 13, 26, pg, nightK * (0.22 + 0.05 * Math.sin(now * 8 + p.seed * 9)));
        for (const e of s.enemies) if (!e.dead && e.sleep) glow(X(e.x), Y(e.y) - 13, 26, pg, nightK * (0.22 + 0.05 * Math.sin(now * 8 + e.phase * 9)));
        l.globalCompositeOperation = 'source-over';
      }
      const lifeK = Math.max(nightK, goldK * 0.5);
      if (opt.life && look.glowLife && lifeK > 0.02) drawGlowLife(look.glowLife, s.t, camX, camY, lifeK, s.props);
    }

    // the near roots of a sprung ring arch up in front of whoever stands in it
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'roots' || !(z.t >= z.warn)) continue;
      const R = z.r * PPU, cx = X(z.x), cy = Y(z.y), up = (z.t - z.warn) / (z.life - z.warn);
      if (cx < -R - 20 || cy < -R - 30 || cx > W + R + 20 || cy > H + R + 20) continue;
      l.globalAlpha = Math.max(0, 1 - Math.max(0, up - 0.5) * 2);
      rootArches(z, cx, cy, R, up, true);
      l.globalAlpha = 1;
    }

    // Связующая элита's chains and Кварцевый звонарь's rings, over the night and the crowd
    drawBinds(s, X, Y);
    drawShackle(s, X, Y);   // Кандальная элита's chain on the hero
    drawSwap(s, X, Y);   // Элита-подменыш's threads, or the two of them in the air
    if (s.stare) drawStare(s, X, Y, true);   // «Око сумрака», over the crowd
    if (s.giant && !s.over) giantOver(s, X, Y);   // «Спящий великан»
    if (s.giantN) drawRiled(s, X, Y);
    if (s.belt && !s.over) beltOver(s, X, Y);   // «Дырявый пояс»
    if (s.beltGrabs) beltEager(s, X, Y);
    drawCharms(s, X, Y);
    drawRanks(s, X, Y);
    drawFrights(s, X, Y);
    if (s.rick && s.rick.embers.length) drawRickEmbers(s, X, Y);   // Скирда: burning tufts in the air
    if (s.stats.cuckoo > 0) drawCuckoo(s, X, Y);   // Часы с кукушкой
    if (s.smanBalls.length) drawSmanBalls(s, X, Y);   // Снеговик: his snowballs
    if (s.bkh) bkhOver(s, X, Y);   // Бархан: its dust
    if (s.drake) drakeAir(s, X, Y);   // Драконье яйцо: the egg in his hands, the little dragon and its fire
    if (s.samovar || s.briskT > 0) samAir(s, X, Y);   // Самовар: cones in the air, smoke and steam
    if (s.omens.includes('cat')) { drawJinx(s, X, Y); if (s.cat) drawCat(s, X, Y); }   // Чёрная кошка: the jinxed, and the cat running across
    if (s.debt && !s.over) drawBill(s, X, Y);   // Отсрочка
    if (s.comet && !s.over && !(s.shaft && s.shaft.ride)) cometStar(s, X, Y);   // Хвостатая звезда
    if (s.zodiac && !s.over) zodiacStars(s, X, Y);   // Созвездие
    if (s.fork && !s.over) forkSigns(s, X, Y);   // Распутье: the signs over the roads
    if (s.thralls) drawThralls(s, X, Y);
    if (s.murkN || s.hatN || s.needleHid) drawMurkMarks(s, X, Y);
    if (s.hatN) drawHat(s, X, Y);   // Шапка-невидимка
    drawRings(s, X, Y);
    drawBlasts(s, X, Y);
    if (s.gusN) jigSigns(s, X, Y);   // Гусли-самогуды
    if (s.soloN) for (const e of s.enemies) if (soloOn(e)) soloSign(s, e, X, Y);   // Гусляр
    if (s.salRows.length || s.salute) saluteSky(s, X, Y);   // Потешные огни

    // Знак ловчего: the marked foe, over the night and the crowd
    if (s.markId != null) for (const e of s.enemies) if (e.marked && !e.dead) { drawMark(s, e, X, Y); break; }

    // enemy orbs
    l.globalCompositeOperation = 'lighter';
    if (s.stats.veil > 0) {   // Туманная вуаль: a ring of mist drifting slowly round the hero, where the foes' shots slow down
      const C = CONFIG.hero.veil, R = (C.r + C.rPer * s.stats.veil) * s.stats.area * PPU, hx = X(s.hero.x), hy = Y(s.hero.y), n = 18;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + s.t * 0.22 + Math.sin(s.t * 0.7 + i * 2.3) * 0.08, rr = R * (0.93 + 0.07 * Math.sin(s.t * 1.3 + i * 1.7));
        glow(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr, 10 + (i % 3) * 2, 'rgba(190,210,236,A)', 0.15 + 0.05 * Math.sin(s.t * 2.1 + i));
      }
    }
    for (const z of s.hazards) {
      if (z.dead || z.kind) continue;
      const zx = X(z.x), zy = Y(z.y);
      if (zx < -12 || zy < -12 || zx > W + 12 || zy > H + 12) continue;
      if (z.veiled) glow(zx, zy, 11, 'rgba(200,220,244,A)', 0.28);   // caught in the mist: a pale haze round it
      if (z.arrow) { glow(zx, zy, 7, 'rgba(255,210,140,A)', 0.3); continue; }
      if (z.quill) continue;
      if (z.drop) { glow(zx, zy, 5, 'rgba(150,225,255,A)', 0.3); continue; }   // Водомерка's spray
      if (z.numb) {   // Ледяная ворожея's hex: a cold glow, snow dust left hanging behind it
        glow(zx, zy, 13 + Math.sin(s.t * 9 + z.x) * 1.5, 'rgba(140,210,255,A)', 0.6);
        for (let k = 1; k <= 5; k++) {
          const q = hash(k, Math.floor(z.t * 20)), tx = X(z.x - z.vx * 0.05 * k) + (q - 0.5) * 4, ty = Y(z.y - z.vy * 0.05 * k) + (hash(Math.floor(z.t * 20), k) - 0.5) * 4;
          l.fillStyle = `rgba(220,245,255,${(0.6 - k * 0.1).toFixed(2)})`; l.fillRect(Math.round(tx), Math.round(ty), 1, 1);
        }
        continue;
      }
      glow(zx, zy, 10 + Math.sin(s.t * 12 + z.x) * 1.5, 'rgba(255,50,100,A)', 0.55);
      for (let k = 1; k <= 3; k++) {
        l.fillStyle = `rgba(255,90,140,${0.5 - k * 0.13})`;
        l.fillRect(Math.round(X(z.x - z.vx * 0.04 * k)) - 1, Math.round(Y(z.y - z.vy * 0.04 * k)) - 1, 3 - (k > 1), 3 - (k > 1));
      }
    }
    if (s.fliesT > 0) {   // Банка светлячков: soft yellow-green glows circling the hero, each blinking on its own beat
      const F = CONFIG.props.flies, fade = Math.min(1, s.fliesT / 1.5);
      for (let i = 0; i < F.n; i++) {
        const [x, y] = flyPos(s, i), fx = Math.round(X(x)), fy = Math.round(Y(y)), b = 0.55 + 0.45 * Math.sin(s.t * 7 + i * 2.1);
        glow(fx, fy, 9, 'rgba(210,255,110,A)', 0.7 * b * fade);
        l.fillStyle = `rgba(200,255,110,${(0.35 * b * fade).toFixed(3)})`; l.fillRect(fx - 2, fy - 1, 4, 2); l.fillRect(fx - 1, fy - 2, 2, 4);
        l.fillStyle = `rgba(250,255,215,${((0.6 + 0.4 * b) * fade).toFixed(3)})`; l.fillRect(fx - 1, fy - 1, 2, 2);
      }
    }
    l.globalCompositeOperation = 'source-over';
    for (const z of s.hazards) if (!z.dead && z.kind === 'sun') drawSunBeam(s, z, X, Y);
    for (const z of s.hazards) if (!z.dead && z.kind === 'jet') drawJet(s, z, X, Y);
    for (const z of s.hazards) if (!z.dead && z.kind === 'quarrel') drawQuarrel(s, z, X, Y);
    for (const z of s.hazards) if (!z.dead && z.kind === 'burr' && !z.lay) drawBurr(s, z, X, Y);   // Репейная элита: burrs in flight
    if (!(s.freezeT > 0)) for (const e of s.enemies) if (e.trait === 'leech' && e.sipIn && !e.dead) leechStream(s, e, X, Y);   // Элита-пиявка drinking
    for (const z of s.hazards) if (!z.dead && z.kind === 'serp') drawSerp(s, z, X, Y);   // Жница: sickles on their loops
    if (s.plague) plagueCloud(s, X, Y);   // Саранча: the haze round a swarm
    for (const z of s.hazards) if (!z.dead && !z.kind) {
      if (z.arrow) drawArrow(X(z.x), Y(z.y), z.vx, z.vy);
      else if (z.quill) drawQuill(X(z.x), Y(z.y), z.vx, z.vy);
      else if (z.drop) {   // a drop of marsh water: a pale streak behind it, a white glint on top
        const zx = Math.round(X(z.x)), zy = Math.round(Y(z.y)), vl = Math.hypot(z.vx, z.vy) || 1;
        l.fillStyle = 'rgba(160,214,236,0.45)'; l.fillRect(Math.round(zx - z.vx / vl * 2.5), Math.round(zy - z.vy / vl * 2.5), 1, 1);
        l.fillStyle = '#8cc8e4'; l.fillRect(zx - 1, zy - 1, 2, 2);
        l.fillStyle = '#ffffff'; l.fillRect(zx - 1, zy - 1, 1, 1);
      }
      else if (z.numb) {
        const zx = Math.round(X(z.x)), zy = Math.round(Y(z.y));
        snowflake(zx, zy, 5.5, s.t * 5 + z.x);
        l.fillStyle = '#ffffff'; l.fillRect(zx - 1, zy - 1, 2, 2);
      }
      else spr('hex', Math.floor(s.t * 8), X(z.x), Y(z.y));
    }

    // Огненный дождь: stones fall from the upper left onto their marks
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'meteor') continue;
      const q = 1 - z.t / z.life, mx = X(z.x) - q * 60, my = Y(z.y) - q * 150;
      if (q > 0.8 || mx < -20 || my < -20 || mx > W + 20 || my > H + 20) continue;
      l.globalCompositeOperation = 'lighter';
      glow(mx, my, 16, 'rgba(255,120,40,A)', 0.5);
      l.globalCompositeOperation = 'source-over';
      spr('meteor', Math.floor(s.t * 12) % 2, mx - 4, my - 4);
    }

    // Глыба стража: boulders tumble through the air to their marks, a shadow growing on the ground below
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'boulder') continue;
      const q = Math.min(1, z.t / z.life), gx = X(z.x0 + (z.x - z.x0) * q), gy = Y(z.y0 + (z.y - z.y0) * q), arc = 4 * q * (1 - q) * 38 + (1 - q) * z.h0 * PPU;
      if (gx < -30 || gy < -90 || gx > W + 30 || gy > H + 30) continue;
      shadow(Math.round(gx), Math.round(gy), Math.round(10 + 10 * q));
      drawBoulder(gx, gy - arc, z.by, Math.floor(z.t * 9 + z.seed * 4));
    }

    // Кикимора: clumps of mire arc through the air to their marks, a shadow sliding over the ground below
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'muckball') continue;
      const q = Math.min(1, z.t / z.life), gx = X(z.x0 + (z.x - z.x0) * q), gy = Y(z.y0 + 12 + (z.y - z.y0 - 12) * q), arc = 4 * q * (1 - q) * 34 + (1 - q) * 12 * PPU;
      if (gx < -30 || gy < -60 || gx > W + 30 || gy > H + 30) continue;
      shadow(Math.round(gx), Math.round(gy), 4);
      muckBlob(Math.round(gx), Math.round(gy - arc), 1, s.t);
    }

    // Белка-шишкомёт: pine cones arc through the air to their marks, tumbling, a small shadow below; the bounce is a low hop
    for (const z of s.hazards) {
      if (z.dead || z.kind !== 'cone') continue;
      const q = Math.min(1, z.t / z.life), top = z.hop ? 9 : 30, gx = X(z.x0 + (z.x - z.x0) * q), gy = Y(z.y0 + (z.y - z.y0) * q);
      const arc = 4 * q * (1 - q) * top + (1 - q) * z.h0 * PPU;
      if (gx < -20 || gy < -60 || gx > W + 20 || gy > H + 20) continue;
      shadow(Math.round(gx), Math.round(gy), z.hop ? 5 : 3 + Math.round(3 * q));
      spr('cone', Math.floor(z.t * (z.hop ? 18 : 12) + z.seed * 4) * (z.ux < 0 ? -1 : 1), gx, gy - arc - 3);
    }

    // Обвал: grit and pebbles trickle from the roof into the oval, thicker as it gives way
    if (s.cave) {
      const c = s.cave, C = CONFIG.cavein, k = Math.min(1, c.t / c.life), R = c.r * PPU, cx = X(c.x), cy = Y(c.y), sd = Math.floor(c.seed * 1000);
      for (let i = 0, n = 6 + Math.round(k * 18); i < n; i++) {
        const ph = (c.t / 0.5 + hash(i, sd)) % 1, a = hash(i + 50, sd + 7) * 6.283, d = Math.sqrt(hash(i + 90, sd + 3)) * 0.9;
        const gx = Math.round(cx + Math.cos(a) * R * d), gy = Math.round(cy + Math.sin(a) * R * d * C.squash), y = Math.round(gy - (1 - ph) * 90);
        if (gx < -4 || gx > W + 4 || gy < -4 || y > H + 4) continue;
        l.fillStyle = i % 5 ? '#6a6480' : '#c8a8ff';
        l.fillRect(gx, y, i % 3 ? 1 : 2, i % 3 ? 2 : 3);
        if (ph > 0.88) { l.fillStyle = 'rgba(170,160,200,0.55)'; l.fillRect(gx - 2, gy, 5, 1); l.fillRect(gx - 1, gy - 1, 3, 1); }   // a puff where it lands
      }
    }

    // effects
    if (s.chalk) chalkVeil(s, X, Y);   // Обережный мел: the line glows through the crowd on it
    for (const e of s.enemies) if (!e.dead && e.state === 'sight' && e.aimLock && ENEMIES[e.type].siege) {   // a held aim shows through the crowd on its line
      const P = ENEMIES[e.type].siege, ux = Math.cos(e.aimA), uy = Math.sin(e.aimA), ex = X(e.x), ey = Y(e.y), n = P.nose * PPU, len = P.len * PPU;
      l.strokeStyle = `rgba(255,${Math.floor(s.t * 16) % 2 ? 220 : 90},${Math.floor(s.t * 16) % 2 ? 180 : 70},0.5)`; l.lineWidth = 1;
      l.beginPath(); l.moveTo(ex + ux * n, ey + uy * n); l.lineTo(ex + ux * len, ey + uy * len); l.stroke();
    }
    drawBits(X, Y);
    for (const f of s.fx) {
      if (f.type === 'die' && !f.how) {   // the chunks take over; the foe only flashes white for a moment
        if (f.t > 0.06 || DEATH_KIND[f.sprite] === 'spirit') continue;
        const sp = SP[f.sprite][0], ek = f.elite ? eliteScale(f.sprite) : 1, dw = Math.round(sp.w * ek), dh = Math.round(sp.h * ek);
        l.drawImage(f.flip ? sp.wf : sp.wn, X(f.x) - Math.floor(dw / 2), Y(f.y) - Math.floor(dh / 2) - (ek - 1) * 4, dw, dh);
      } else if (f.type === 'crown') {   // an elite's crown pops off and tumbles up, a ring of its gift's colour runs out
        const k = f.t / f.life, sp = SP[f.sprite][0], ek = eliteScale(f.sprite), sx = X(f.x), top = Y(f.y) - Math.round(sp.h * ek / 2) - (ek - 1) * 4;
        const tc = ELITE_GLOW[f.trait] || '255,210,80';
        if (f.t < 0.4) {
          const q = f.t / 0.4, R = 8 + 40 * Math.sqrt(q);
          l.strokeStyle = `rgba(${tc},${(1 - q).toFixed(3)})`; l.lineWidth = 2;
          l.beginPath(); l.ellipse(sx, Y(f.y) + 4, R, R * 0.78, 0, 0, Math.PI * 2); l.stroke();
        }
        const up = 30 * (1 - (1 - k) * (1 - k)), wob = Math.cos(k * Math.PI * 5), w = Math.max(1, Math.round(7 * Math.abs(wob)));
        const cx = Math.round(sx + k * 6 * (f.x % 2 < 1 ? 1 : -1)), cy = Math.round(top - 5 - up);
        l.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        l.fillStyle = wob > 0 ? '#ffd54a' : '#c99a1e';   // turning over: the inside is darker
        l.fillRect(cx - (w >> 1), cy + 1, w, 2);
        if (w >= 5) { l.fillRect(cx - (w >> 1), cy - 1, 1, 2); l.fillRect(cx, cy - 2, 1, 3); l.fillRect(cx + (w >> 1), cy - 1, 1, 2); }
        if (Math.floor(f.t * 14) % 3 === 0) { l.fillStyle = '#fff6c8'; l.fillRect(cx + 4, cy - 3, 1, 1); l.fillRect(cx - 4, cy + 3, 1, 1); }   // a glint
        l.globalAlpha = 1;
      } else if (f.type === 'die') {
        const k = f.t / f.life, sp = SP[f.sprite][0];
        const dw = Math.round(sp.w * (1 + k * 0.5)), dh = Math.max(1, Math.round(sp.h * (1 - k)));
        l.globalAlpha = 1 - k;
        l.drawImage(f.flip ? sp.wf : sp.wn, X(f.x) - Math.floor(dw / 2), Y(f.y) + Math.floor(sp.h / 2) - dh, dw, dh);
        l.globalAlpha = 1;
      } else if (f.type === 'blown') {   // Ветряной оберег: a foe's shot torn apart, its bits flung outward on the wind
        const k = f.t / f.life, d = Math.hypot(f.vx, f.vy) || 1, ux = f.vx / d, uy = f.vy / d, cx = X(f.x), cy = Y(f.y);
        l.globalAlpha = 1 - k; l.fillStyle = '#eef8ff';
        for (let i = 0; i < 3; i++) { const o = (i - 1) * 3, r = 2 + k * 12 + i * 2; l.fillRect(Math.round(cx + ux * r - uy * o), Math.round(cy + uy * r + ux * o), 2, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'spores') {   // Гриб-пылевик: a cloud of spores bursts out in a cone (all round for Грибница), drifts on and thins away
        const k = f.t / f.life, n = f.ring ? 44 : 18, grow = Math.min(1, 0.25 + k * 2.6), cx = X(f.x), cy = Y(f.y) - 3;
        l.globalAlpha = 0.16 * (1 - k); l.fillStyle = '#e6f08c';   // the haze of the whole cloud, so its shape reads on grass and snow alike
        l.beginPath(); if (f.ring) l.arc(cx, cy, f.r * PPU * grow, 0, Math.PI * 2); else { l.moveTo(cx, cy); l.arc(cx, cy, f.r * PPU * grow, f.a - f.arc, f.a + f.arc); l.closePath(); }
        l.fill();
        for (let i = 0; i < n; i++) {
          const u = hash(i, f.seed), v = hash(i + 41, f.seed), a = f.ring ? (i + u * 0.8) / n * Math.PI * 2 : f.a + (u * 2 - 1) * f.arc * 0.95;
          const d = f.r * (0.12 + 0.88 * v) * grow, x = Math.round(X(f.x + Math.cos(a) * d)), y = Math.round(Y(f.y + Math.sin(a) * d) - 3 - k * 5);
          const pr = Math.max(2, Math.round((1.8 + v * 2.6) * (0.75 + k * 0.6)));   // fluffy: the far ones swell as they drift
          l.globalAlpha = 0.9 * (1 - k * k);
          const blob = (q, c) => { l.fillStyle = c; l.fillRect(x - q + 1, y - q, q * 2 - 2, q * 2); l.fillRect(x - q, y - q + 1, q * 2, q * 2 - 2); };   // round-ish
          blob(pr + 1, '#3a4612');   // a dark rim
          blob(pr, i % 4 === 0 ? '#f4f8c4' : i % 3 ? '#d2e264' : '#aec448');
          l.fillStyle = '#fbffe6'; l.fillRect(x - pr + 2, y - pr + 1, Math.max(1, pr - 2), 1);   // lit from above
        }
        l.globalAlpha = 1;
      } else if (f.type === 'sage') {   // Чаша мудреца: the crystal counted twice, its gold-rimmed twin rises off the hero's shoulder with «×2»
        const k = f.t / f.life, cx = Math.round(X(f.x) + f.side * 9), cy = Math.round(Y(f.y) - 12 - Math.min(1, k * 1.8) * 12);
        l.globalAlpha = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
        if (k < 0.35) {   // a gold glint runs out round it
          const r = 3 + k / 0.35 * 7; l.strokeStyle = 'rgba(255,213,74,' + (0.8 * (1 - k / 0.35)).toFixed(2) + ')'; l.lineWidth = 1;
          l.beginPath(); l.arc(cx + 0.5, cy + 0.5, r, 0, Math.PI * 2); l.stroke();
        }
        l.globalCompositeOperation = 'lighter'; glow(cx, cy, 7, 'rgba(255,210,90,A)', 0.5 * (1 - k)); l.globalCompositeOperation = 'source-over';   // a gold halo: not a crystal on the ground
        spr(f.c === '#ff6e5e' ? 'gemRed' : f.c === '#8af06c' ? 'gemGreen' : 'gemBlue', 0, cx, cy);   // the crystal itself, so it is not taken for a coin
        digits(cx + f.side * 11, cy - 2, '×2', k < 0.12 ? '#ffffff' : '#ffd54a');
        l.globalAlpha = 1;
      } else if (f.type === 'gulp') {   // Ненасытная элита: the swallowed foe is pulled into it, shrinking, with a green slaver trail
        const k = f.t / f.life, e2 = k * k, list = SP[f.sprite], im = list && list[0];
        if (im) {
          const x = X(f.x + (f.tx - f.x) * e2), y = Y(f.y + (f.ty - f.y) * e2) - Math.sin(k * Math.PI) * 6, q = 1 - 0.75 * e2;
          const w = Math.max(1, Math.round(im.w * q)), hh = Math.max(1, Math.round(im.h * q));
          l.globalAlpha = 1 - 0.5 * k; l.drawImage(f.flip ? im.f : im.n, Math.round(x - w / 2), Math.round(y - hh / 2), w, hh);
          l.fillStyle = '#c8e040'; for (let i = 1; i <= 3; i++) { const b = Math.max(0, e2 - i * 0.12); l.fillRect(Math.round(X(f.x + (f.tx - f.x) * b)), Math.round(Y(f.y + (f.ty - f.y) * b)), 1, 1); }
          l.globalAlpha = 1;
          // the maw where the foe goes: two toothed jaws, wide open at first, snap shut as it arrives
          const jx = Math.round(X(f.tx)), jy = Math.round(Y(f.ty)), open = Math.round(6 * (1 - e2)) + 1;
          glow(jx, jy, 9, 'rgba(205,235,60,A)', 0.55 * (1 - k * 0.6));
          l.fillStyle = '#2a3010'; l.fillRect(jx - 5, jy - open - 1, 11, 1); l.fillRect(jx - 5, jy + open + 1, 11, 1);
          l.fillStyle = '#d6f04a'; l.fillRect(jx - 5, jy - open, 11, 1); l.fillRect(jx - 5, jy + open, 11, 1);
          for (let i = -4; i <= 4; i += 2) { l.fillRect(jx + i, jy - open + 1, 1, 1); l.fillRect(jx + i + 1, jy + open - 1, 1, 1); }
        }
      } else if (f.type === 'twang') {   // Серебряная нить rings: the thread shivers between its pegs, bright, the wave dying out
        const k = f.t / f.life, ax = X(f.x), ay = Y(f.y) - 5, bx = X(f.x2), by = Y(f.y2) - 5, L = Math.hypot(bx - ax, by - ay) || 1;
        const nx = -(by - ay) / L, ny = (bx - ax) / L, A = 3 * (1 - k), m = Math.max(2, Math.round(L / 22)), steps = Math.max(8, Math.round(L / 3));
        const col = f.evo ? '255,226,150' : '235,244,255';
        l.globalCompositeOperation = 'lighter';
        glow((ax + bx) / 2, (ay + by) / 2, Math.min(24, L / 2 + 4), `rgba(${col},A)`, 0.14 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        l.lineWidth = 1;
        for (const [w, c] of [[2, `rgba(${col},${(0.35 * (1 - k)).toFixed(2)})`], [1, `rgba(255,255,255,${(0.95 * (1 - k)).toFixed(2)})`]]) {
          l.strokeStyle = c; l.lineWidth = w; l.beginPath();
          for (let j = 0; j <= steps; j++) {
            const q = j / steps, o = Math.sin(q * Math.PI * m + f.t * 70) * Math.sin(q * Math.PI) * A;
            const x = ax + (bx - ax) * q + nx * o, y = ay + (by - ay) * q + ny * o;
            j ? l.lineTo(x, y) : l.moveTo(x, y);
          }
          l.stroke();
        }
        l.lineWidth = 1;
        for (let i = 0; i < 4; i++) {   // sparks shaken off it
          const q = (hash(i, f.seed) * 0.8 + 0.1), d = k * 8, sx = ax + (bx - ax) * q, sy = ay + (by - ay) * q, sg = i % 2 ? 1 : -1;
          l.globalAlpha = 1 - k; l.fillStyle = i % 2 ? '#ffffff' : f.evo ? '#ffd98a' : '#cfe0ff';
          l.fillRect(Math.round(sx + nx * d * sg), Math.round(sy + ny * d * sg + k * 3), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'pegout') {   // a peg's time is up: it pulls out of the ground and flakes away into silver dust
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 + 0.4, d = 2 + k * 7;
          l.globalAlpha = 1 - k; l.fillStyle = i % 2 ? '#ffffff' : f.evo ? '#ffd98a' : '#b8c8e6';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy - 4 + Math.sin(a) * d * 0.6 - k * 6), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'ropesnap') {   // Снежные ловчие: the rope bites: ice chips burst off round his feet
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2, d = 3 + k * 12;
          l.globalAlpha = 1 - k; l.fillStyle = i % 2 ? '#ffffff' : '#9fd4ff';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.5 - k * 4), 1, 1);
        }
        l.strokeStyle = `rgba(220,244,255,${(0.8 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, 4 + k * 10, 1.6 + k * 4, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1;
      } else if (f.type === 'ropedrop') {   // its mate fallen, the rope shatters into ice dust where it hung
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        for (let i = 0; i < 7; i++) {
          const x = cx + (i - 3) * 4 + Math.sin(i * 2.1) * 2, y = cy + 1 + k * 8 + (i % 2) * 2;
          l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#cfeeff' : '#ffffff'; l.fillRect(Math.round(x), Math.round(y), 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'geyserjet') {   // Гейзеры: the column of steam shoots up, stands, then tears into drifting cloud; spray falls round it
        const C = CONFIG.geyser, k = f.t / f.life, cx = X(f.x), cy = Y(f.y), up = Math.min(1, f.t / 0.12), stand = f.t < C.blow;
        const top = 78 * up, fade = stand ? 1 : 1 - (f.t - C.blow) / (f.life - C.blow);
        for (let j = 0; j <= 10; j++) {
          const q = j / 10, y = cy - 2 - q * top - (stand ? 0 : (f.t - C.blow) * 30 * q), wob = Math.sin(f.t * 14 + j * 1.7 + f.seed * 9) * (1 + q * 2);
          const r = 4 + q * 5 + (stand ? 0 : (f.t - C.blow) * 14);
          l.globalAlpha = Math.max(0, fade * (0.9 - q * 0.25));
          pxEllipse(l, cx + wob, y + 1, r, r * 0.8, '#a9bfca');
          pxEllipse(l, cx + wob - 1, y - 1, r * 0.85, r * 0.65, '#eef7fa');
        }
        if (stand) {   // white core and the splash at its foot
          l.globalAlpha = 0.9; l.fillStyle = '#ffffff'; l.fillRect(Math.round(cx) - 1, Math.round(cy - top), 3, Math.round(top));
          pxEllipse(l, cx, cy, 10 + f.t * 20, 3.5 + f.t * 6, 'rgba(230,244,250,0.5)');
        }
        l.fillStyle = '#e4f2f8';
        for (let i = 0; i < 14; i++) {   // spray flung out, falling back
          const a = (hash(f.seed * 100 | 0, i) - 0.5) * 2.4 - Math.PI / 2, v = 40 + hash(i, f.seed * 100 | 0) * 50, t = f.t;
          const x = cx + Math.cos(a) * v * t * 1.2, y = cy - top * 0.7 * up + Math.sin(a) * v * t + 160 * t * t;
          if (y > cy + 6) continue;
          l.globalAlpha = 1 - k; l.fillRect(Math.round(x), Math.round(y), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'springopen') {   // Горячий источник breaks out: the snow heaves and bursts in white clods, steam puffs out
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2 + f.seed * 5, q = Math.min(1, k * 1.5), d = 4 + q * (10 + hash(i, 61) * 8);
          l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#f2f6fc' : '#b8c4d8';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.62 - Math.sin(Math.PI * q) * 8), 2, 2);
        }
        for (let i = 0; i < 4; i++) { const q = Math.min(1, k * 1.2 + i * 0.08); l.globalAlpha = 0.55 * (1 - q); pxEllipse(l, cx + (i - 1.5) * 4, cy - 2 - q * 16, 3 + q * 5, 2 + q * 3, '#eef4f8'); }
        l.globalAlpha = 1;
      } else if (f.type === 'springfreeze') {   // the spring ices shut: a white flash on the crust, a few ice glints, the last breath of steam
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = CONFIG.hotspring.r * PPU;
        l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = '#ffffff'; l.lineWidth = 1;   // the crust's rim flashes white
        l.beginPath(); l.ellipse(cx, cy, R * (1 + k * 0.15), R * CONFIG.hotspring.squash * (1 + k * 0.15), 0, 0, Math.PI * 2); l.stroke();
        l.fillStyle = '#ffffff';
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + f.seed * 3, d = R * 0.5; l.globalAlpha = (1 - k) * (Math.floor(f.t * 20 + i) % 2 ? 1 : 0.4); l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.62), 1, 1); }
        l.globalAlpha = 0.4 * (1 - k); pxEllipse(l, cx, cy - 4 - k * 14, 3 + k * 5, 2 + k * 3, '#eef4f8');
        l.globalAlpha = 1;
      } else if (f.type === 'chalkdraw') {   // Обережный мел: the circle is drawn: a white ring runs out to the line, chalk dust kicked up on it
        const k = f.t / f.life, C = CONFIG.props.chalk, cx = X(f.x), cy = Y(f.y), R = C.r * PPU * (0.55 + 0.5 * Math.min(1, k * 2));
        l.globalAlpha = 0.85 * (1 - k); l.strokeStyle = '#fffbea'; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy, R, R * C.squash, 0, 0, Math.PI * 2); l.stroke();
        l.fillStyle = '#f4efe0';
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2 + 0.2, d = C.r * PPU;
          l.globalAlpha = 0.7 * (1 - k); l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * C.squash - k * 8 - (i % 3)), i % 2 ? 2 : 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'chalkspark') {   // a foe pressing on the line: white-gold sparks thrown back out, a bright stroke on the line
        const k = f.t / f.life, q = CONFIG.props.chalk.squash, cx = X(f.x), cy = Y(f.y), ux = Math.cos(f.a), uy = Math.sin(f.a) * q;
        l.globalAlpha = 1 - k; l.fillStyle = '#ffffff';
        for (let d = -3; d <= 3; d++) l.fillRect(Math.round(cx - uy * d * 1.2), Math.round(cy + ux * d * 0.8), 1, 1);
        l.fillStyle = '#ffe9a8';
        for (let i = 0; i < 3; i++) {
          const sp = (i - 1) * 0.6, d = 2 + k * 7;
          l.fillRect(Math.round(cx + (ux - uy * sp) * d), Math.round(cy + (uy + ux * sp * q) * d - Math.sin(Math.PI * k) * 2), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'chalkshot') {   // a shot crumbles on the line: a white star where it struck, a puff of chalk dust, chips falling
        const k = f.t / f.life, cx = Math.round(X(f.x)), cy = Math.round(Y(f.y));
        if (k < 0.4) {
          const q = 1 - k / 0.4, a = Math.round(2 + q * 4);
          l.globalAlpha = q; l.fillStyle = '#ffffff';
          l.fillRect(cx - a, cy, a * 2 + 1, 1); l.fillRect(cx, cy - a, 1, a * 2 + 1); l.fillRect(cx - 1, cy - 1, 3, 3);
        }
        l.globalAlpha = 0.7 * (1 - k); pxEllipse(l, cx, cy - k * 4, 2.5 + k * 6, 2 + k * 4, '#f6f2e4');
        l.fillStyle = '#fffbe8';
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5, d = 3 + k * 8; l.globalAlpha = 1 - k; l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6 + k * k * 8), 1, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'chalkgone') {   // the circle wears out: the line flares and a bright ring runs out over the crowd it throws back, then chalk dust drifts up
        const k = f.t / f.life, C = CONFIG.props.chalk, cx = X(f.x), cy = Y(f.y), R = C.r * PPU;
        if (k < 0.5) {
          const q = k / 0.5, rr = R + C.flare * PPU * q;
          l.globalCompositeOperation = 'lighter';
          l.globalAlpha = 0.9 * (1 - q); l.strokeStyle = '#fff6d0'; l.lineWidth = 2;
          l.beginPath(); l.ellipse(cx, cy, rr, rr * C.squash, 0, 0, Math.PI * 2); l.stroke();
          l.globalAlpha = 0.6 * (1 - q); l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy - 2, rr * 0.92, rr * 0.92 * C.squash, 0, 0, Math.PI * 2); l.stroke();
          l.globalCompositeOperation = 'source-over';
        }
        l.globalAlpha = 0.5 * (1 - k); l.strokeStyle = '#f6f2e4'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, R, R * C.squash, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2 + 0.3;
          l.globalAlpha = 0.45 * (1 - k); pxEllipse(l, cx + Math.cos(a) * R, cy + Math.sin(a) * R * C.squash - k * 10, 1.5 + k * 3, 1 + k * 2, '#efeadb');
        }
        l.globalAlpha = 1;
      } else if (f.type === 'springsplash') {   // stepping in: drops jump up round the feet
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.fillStyle = '#c8f6f0';
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = 3 + k * 9; l.globalAlpha = 1 - k; l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6 - Math.sin(Math.PI * k) * 6), 1, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'springheal') {   // warming up: a small green cross and a wisp of steam rise off the hero
        const k = f.t / f.life, cx = Math.round(X(f.x) + Math.sin(f.x * 3 + f.y) * 4), cy = Math.round(Y(f.y) - 10 - k * 12);
        l.globalAlpha = 1 - k * k;
        l.fillStyle = '#1e5a2a'; l.fillRect(cx - 2, cy - 1, 5, 3); l.fillRect(cx - 1, cy - 2, 3, 5);
        l.fillStyle = '#7cf08a'; l.fillRect(cx - 1, cy, 3, 1); l.fillRect(cx, cy - 1, 1, 3);
        l.globalAlpha = 0.3 * (1 - k); pxEllipse(l, cx + 4, cy + 4, 2 + k * 3, 1.5 + k * 2, '#eef4f8');
        l.globalAlpha = 1;
      } else if (f.type === 'geyseropen') {   // the ground cracks open in a star and puffs of ash and steam break out
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.fillStyle = '#120c0e';
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 + f.seed * 6, n = Math.round(Math.min(1, k * 1.6) * 12);
          for (let d = 2; d < n; d++) l.fillRect(Math.round(cx + Math.cos(a + Math.sin(d) * 0.15) * d), Math.round(cy + Math.sin(a + Math.sin(d) * 0.15) * d * 0.7), 1, 1);
        }
        for (let i = 0; i < 5; i++) {
          const q = Math.min(1, k * 1.3 + i * 0.05), a = i / 5 * Math.PI * 2 + f.seed * 3;
          l.globalAlpha = 0.6 * (1 - q); pxEllipse(l, cx + Math.cos(a) * (4 + q * 10), cy + Math.sin(a) * (3 + q * 6) - q * 8, 2 + q * 4, 1.5 + q * 3, i % 2 ? '#7a6c66' : '#d8e4e8');
        }
        l.globalAlpha = 1;
      } else if (f.type === 'geyserclose') {   // spent: the last steam sighs out and the crust settles
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        for (let i = 0; i < 3; i++) { l.globalAlpha = 0.45 * (1 - k); pxEllipse(l, cx + (i - 1) * 4, cy - 3 - k * (10 + i * 4), 2 + k * 4, 1.5 + k * 3, '#dfe8ec'); }
        l.globalAlpha = 1;
      } else if (f.type === 'mortarup') {   // Летучая ступа: it leaps off the ground: a green ring runs out, dust and leaves whirl up after it
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = 8 + 34 * Math.sqrt(k);
        l.strokeStyle = `rgba(160,255,140,${(0.9 * (1 - k)).toFixed(3)})`; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2 + k * 3, d = 6 + 16 * k + (i % 3) * 2;
          l.globalAlpha = 1 - k; l.fillStyle = i % 3 === 0 ? '#ecffd0' : i % 3 === 1 ? '#7fdc6a' : '#8a7a5a';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.45 - k * (14 + (i * 7) % 12)), i % 2 ? 2 : 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'swordcut') {   // Меч-кладенец: a shot cut in two: the halves part, sparks
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), nx = -Math.sin(f.a), ny = Math.cos(f.a), d = 2 + 10 * Math.sqrt(k), al = 1 - k;
        for (const sd of [-1, 1]) { const x = Math.round(cx + nx * d * sd), y = Math.round(cy + ny * d * sd); l.fillStyle = `rgba(255,120,150,${al.toFixed(3)})`; l.fillRect(x - 2, y - 1, 4, 3); l.fillStyle = `rgba(255,240,244,${al.toFixed(3)})`; l.fillRect(x - 1, y - 1, 2, 1); }
        l.fillStyle = `rgba(230,255,252,${al.toFixed(3)})`;
        for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + hash(i, 5), r = 3 + (10 + 8 * hash(i, 8)) * Math.sqrt(k); l.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), i % 2 ? 1 : 2, 1); }
      } else if (f.type === 'swordstick') {   // …it drives into the ground: clods, a low ring of dust
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 8, R = 6 + 24 * Math.sqrt(k), al = 1 - k;
        l.strokeStyle = `rgba(214,240,232,${(0.6 * al).toFixed(3)})`; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, v = 30 + 40 * hash(i, 3), z = Math.max(0, (46 + 50 * hash(i, 6)) * f.t - 230 * f.t * f.t); l.fillStyle = i % 3 ? `rgba(70,52,38,${al.toFixed(3)})` : `rgba(150,240,228,${al.toFixed(3)})`; l.fillRect(Math.round(cx + Math.cos(a) * v * f.t), Math.round(cy + Math.sin(a) * v * f.t * 0.45 - z), 2, 2); }
      } else if (f.type === 'swordgone') {   // …and is gone: motes of its light rise from the place
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 6;
        for (let i = 0; i < 14; i++) { const z = (10 + 34 * hash(i, 2)) * k, al = Math.max(0, 1 - k * (1 + 0.5 * hash(i, 7))); l.fillStyle = i % 2 ? `rgba(120,240,226,${al.toFixed(3)})` : `rgba(236,255,252,${al.toFixed(3)})`; l.fillRect(Math.round(cx + (hash(i, 4) - 0.5) * 16 + Math.sin(k * 7 + i) * 2), Math.round(cy - z), i % 3 ? 1 : 2, i % 3 ? 2 : 1); }
      } else if (f.type === 'seineland') {   // Невод: it slaps down: a ring of dust, bits of grass jump up
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 6, Q = CONFIG.props.seine.squash, R = f.r * PPU * (0.9 + 0.25 * Math.sqrt(k));
        l.strokeStyle = `rgba(255,236,190,${(0.7 * (1 - k)).toFixed(3)})`; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy, R, R * Q, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 16; i++) {
          const a = i / 16 * Math.PI * 2 + hash(i, 4), z = Math.sin(Math.PI * k) * (4 + 7 * hash(i, 6));
          l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#b8ab8a' : '#8fae62';
          l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * Q - z), 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'matburst') {   // Элита-матрёшка: a shell in splinters
        matryBurstFx(f, X, Y);
      } else if (f.type === 'matopen') {
        matryOpenFx(f, X, Y);
      } else if (f.type === 'matfade') {   // …or one that lay too long, falling to dust
        const [w, h] = MATRY_SIZE[f.lv], S = MATRY_SEAM[f.lv], q = f.t / f.life, x = Math.round(X(f.x)), y = Math.round(Y(f.y)) + 8, im = SP.matry[f.lv], c = Math.round((h - S) * q);
        l.globalAlpha = 1 - q; l.drawImage(im.n, 0, S, w, h - S - c, Math.round(x - Math.round(w * 0.3) - w / 2), y - (h - S) + c, w, h - S - c); l.drawImage(im.n, 0, 0, w, S - Math.round(S * q), Math.round(x + Math.round(w * 0.42) - w / 2), y + 3 - S + Math.round(S * q), w, S - Math.round(S * q)); l.globalAlpha = 1;
      } else if (f.type === 'toyburst') {   // Заводная элита: her spring breaks
        toyBurstFx(f, X, Y);
      } else if (f.type === 'yokeheal') {   // Коромысло: living water
        yokeHealFx(s, f, X, Y);
      } else if (f.type === 'vankapush') {   // Ванька-встанька
        vankaPushFx(f, X, Y);
      } else if (f.type === 'yokehit') {   // …the wave breaks over a foe
        const k = f.t / f.life, x = X(f.x), y = Y(f.y);
        for (let i = 0; i < 7; i++) {
          const a = Math.atan2(f.uy, f.ux) + (i - 3) * 0.42, r = 4 + (12 + hash(i, f.seed) * 8) * (1 - (1 - k) * (1 - k)), z = Math.sin(Math.PI * k) * (6 + i % 3 * 3);
          l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#dcd8ff' : '#7a6ce0'; l.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.8 - z), 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'scrap') {   // Лоскутница: a scrap of cloth flutters over to her
        const k = f.t / f.life, q = k * k * (3 - 2 * k), x = X(f.x) + (X(h.x) - X(f.x)) * q, y = Y(f.y) + (Y(h.y) - 2 - Y(f.y)) * q - Math.sin(Math.PI * k) * 16, C = QUILT_C[f.seed % 6], w = 2 + Math.round(Math.abs(Math.cos(f.t * 16 + f.seed)) * 3);
        l.globalAlpha = Math.min(1, (1 - k) * 5); l.fillStyle = C[0]; l.fillRect(Math.round(x) - 1, Math.round(y) - 1, w + 2, 7); l.fillStyle = C[2]; l.fillRect(Math.round(x), Math.round(y), w, 5); l.fillStyle = C[3]; l.fillRect(Math.round(x), Math.round(y), w, 1);
        l.globalAlpha = 1;
      } else if (f.type === 'stitch') {   // Портновская игла: it goes through a foe: a white prick and two ticks of thread thrown out behind
        const k = f.t / f.life, x = X(f.x), y = Y(f.y) - 3, C = SEW_INK[f.gold ? 1 : 0], r = 2 + Math.round(3 * (1 - k));
        l.globalAlpha = 1 - k; l.fillStyle = '#ffffff'; l.fillRect(Math.round(x) - r, Math.round(y), r * 2 + 1, 1); l.fillRect(Math.round(x), Math.round(y) - r, 1, r * 2 + 1);
        for (const sd of [-0.5, 0.5]) { const a = Math.atan2(-f.uy, -f.ux) + sd, d = 5 + 9 * Math.sqrt(k); l.fillStyle = C[2]; l.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 2, 1); l.fillStyle = C[1]; l.fillRect(Math.round(x + Math.cos(a) * (d + 3)), Math.round(y + Math.sin(a) * (d + 3)), 1, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'sewheap') {   // …the thread is pulled tight: a seam of stitches springs out round the heap, dust under it
        const k = f.t / f.life, x = Math.round(X(f.x)), y = Math.round(Y(f.y)), big = Math.min(12, f.n), R0 = (10 + 2.2 * big) * PPU * 0.75, q = Math.min(1, k / 0.4), R = R0 * (0.35 + 0.65 * Math.sqrt(q)), C = SEW_INK[f.gold ? 1 : 0], m = 10 + big;
        l.globalCompositeOperation = 'lighter'; glow(x, y, R0 * 1.1, f.gold ? 'rgba(170,90,255,A)' : 'rgba(255,70,80,A)', 0.55 * (1 - k)); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < m; i++) {
          const a = (i + hash(f.seed, 3)) / m * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a), px = x + cx * R, py = y + cy * R * 0.8;
          l.globalAlpha = Math.min(1, (1 - k) * 1.7);
          for (let j = -2; j <= 2; j++) { l.fillStyle = C[0]; l.fillRect(Math.round(px - cy * j), Math.round(py + cx * j) + 1, 1, 1); }
          for (let j = -2; j <= 2; j++) { l.fillStyle = k < 0.25 ? '#ffffff' : j % 2 ? C[2] : C[1]; l.fillRect(Math.round(px - cy * j), Math.round(py + cx * j), 1, 1); }
          l.globalAlpha = 0.6 * (1 - k); l.fillStyle = '#cbb894'; const d = R0 * (0.3 + 0.8 * hash(i, f.seed)) * Math.sqrt(k); l.fillRect(Math.round(x + cx * d), Math.round(y + cy * d * 0.6 + 4 - Math.sin(Math.PI * k) * 5), 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'hareland') {   // Солнечный зайчик: where it lands the light splashes out: a flash, a pixel ring, rays that jump up
        const k = f.t / f.life, x = Math.round(X(f.x)), y = Math.round(Y(f.y)), R1 = f.r * PPU, q = Math.min(1, k / 0.35), R = R1 * (0.45 + 0.55 * Math.sqrt(q)), C = HARE_RIM[f.moon ? 1 - hareMoon(s) : hareMoon(s)], b = f.n ? 1 : 0.55;
        l.globalCompositeOperation = 'lighter';
        glow(x, y, R1 * 1.25, C[2], 0.6 * b * (1 - k));
        if (k < 0.4) { l.globalAlpha = 0.34 * b * (1 - k / 0.4); pxEllipse(l, x, y, Math.round(R), Math.round(R), C[0]); }
        l.globalCompositeOperation = 'source-over';
        const n = Math.round(R * 2.6);
        for (let i = 0; i < n; i++) {
          if (k > 0.45 && hash(i, 5) < (k - 0.45) * 2.2) continue;
          const a = i / n * Math.PI * 2;
          l.globalAlpha = b * Math.min(1, (1 - k) * 1.6); l.fillStyle = i % 3 ? C[0] : C[1];
          l.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y + Math.sin(a) * R), 2, k < 0.3 ? 2 : 1);
        }
        if (f.n) for (let i = 0; i < 10; i++) {
          const a = (i + hash(i, 17)) / 10 * Math.PI * 2, d = R1 * (0.35 + 0.6 * Math.sqrt(k)), z = Math.sin(Math.PI * Math.min(1, k * 1.15)) * (8 + 9 * hash(i, 23));
          l.globalAlpha = 1 - k; l.fillStyle = i % 2 ? C[1] : '#ffffff';
          l.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d - z), 1, i % 2 ? 3 : 4);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'glassbreak') {   // Зеркальщица: a mirror shatters: a white flash, a ring where the splinters reach, splinters of glass and gilt that fly out, turn and glint
        const k = f.t / f.life, x = X(f.x), y = Y(f.y), R1 = f.r * PPU, q = Math.min(1, k / 0.3);
        l.globalCompositeOperation = 'lighter'; glow(x, y - 8, R1 * 1.1, 'rgba(150,205,255,A)', 0.7 * Math.max(0, 1 - k / 0.45)); l.globalCompositeOperation = 'source-over';
        if (q < 1) for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, R = R1 * (0.3 + 0.7 * Math.sqrt(q)); l.globalAlpha = 1 - q; l.fillStyle = i % 2 ? '#dff4ff' : '#8ec4f0'; l.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y + Math.sin(a) * R), 2, 1); }
        for (let i = 0; i < 30; i++) {
          const a = (i + hash(i, f.seed)) / 30 * Math.PI * 2, v = R1 * (0.5 + 0.6 * hash(i + 30, f.seed)), e = 1 - (1 - k) * (1 - k), z = Math.max(0, (14 + 40 * hash(i + 60, f.seed)) * k * 2 - 62 * k * k + 10 * (1 - k)), gx = Math.round(x + Math.cos(a) * v * e), gy = Math.round(y + Math.sin(a) * v * e - z), t = Math.floor(f.t * 16 + i) % 4;
          l.globalAlpha = Math.min(1, (1 - k) * 2.2); const g = i % 5 === 0;
          l.fillStyle = g ? '#e09a1a' : t === 0 ? '#ffffff' : i % 2 ? '#a4d0ee' : '#d8f2ff';
          if (t === 0) l.fillRect(gx - 1, gy, 3, 1); else if (t === 1) { l.fillRect(gx, gy, 1, 1); l.fillRect(gx + 1, gy - 1, 1, 1); l.fillRect(gx - 1, gy + 1, 1, 1); } else if (t === 2) l.fillRect(gx, gy - 1, 1, 3); else { l.fillRect(gx, gy, 2, 1); l.fillRect(gx, gy - 1, 1, 1); }
        }
        l.globalAlpha = 1;
      } else if (f.type === 'cometmote') {   // Хвостатая звезда: a light goes up from the felled to the star
        const k = f.t / f.life, q = k * k * (3 - 2 * k), x1 = X(s.hero.x), y1 = Y(s.hero.y) + 4 - COMET_UP, x0 = X(f.x), y0 = Y(f.y);
        for (let j = 0; j < 5; j++) { const v = Math.max(0, q - j * 0.05), x = x0 + (x1 - x0) * v, y = y0 + (y1 - y0) * v - Math.sin(v * Math.PI) * 14; l.fillStyle = `rgba(${j ? '150,205,255' : '255,246,200'},${(1 - j * 0.2).toFixed(3)})`; l.fillRect(Math.round(x) - (j ? 0 : 1), Math.round(y) - (j ? 0 : 1), j ? 1 : 3, j ? 1 : 3); }
      } else if (f.type === 'zodiac') {   // Созвездие: the figure flares white-blue, star dust rises inside it, a ray stands up at each star
        const k = f.t / f.life, a = 1 - k, H = f.pts, flash = Math.max(0, 1 - f.t / 0.18);
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (const p of H) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
        l.beginPath(); H.forEach((p, i) => i ? l.lineTo(X(p.x), Y(p.y)) : l.moveTo(X(p.x), Y(p.y))); l.closePath();
        l.globalCompositeOperation = 'lighter';
        l.fillStyle = `rgba(110,150,255,${(0.3 * a * a + 0.35 * flash).toFixed(3)})`; l.fill();
        l.lineJoin = 'round';
        l.strokeStyle = `rgba(80,130,255,${(0.8 * a).toFixed(3)})`; l.lineWidth = 4; l.stroke();
        l.strokeStyle = `rgba(230,243,255,${(0.95 * a).toFixed(3)})`; l.lineWidth = 1; l.stroke();
        l.lineJoin = 'miter';
        const dust = Math.min(90, Math.round((x1 - x0) * (y1 - y0) / 60));
        for (let i = 0; i < dust; i++) {   // star dust
          const x = x0 + hash(i, 11) * (x1 - x0), y = y0 + hash(i, 23) * (y1 - y0);
          if (!inZodiac(H, x, y, 0)) continue;
          const rise = k * (10 + 16 * hash(i, 5)), px = Math.round(X(x)), py = Math.round(Y(y) - rise), tw = Math.floor(f.t * 12 + i) % 3;
          l.fillStyle = `rgba(${tw ? '169,205,255' : '255,255,255'},${(0.9 * a).toFixed(3)})`;
          l.fillRect(px, py, 1, 1); if (tw === 0 && i % 3 === 0) { l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3); }
        }
        for (const p of H) {   // the rays
          const hgt = Math.round(46 * Math.min(1, k * 5) * a), px = Math.round(X(p.x)), py = Math.round(Y(p.y));
          glow(px, py, 14, 'rgba(120,170,255,A)', 0.7 * a);
          l.fillStyle = `rgba(120,170,255,${(0.45 * a).toFixed(3)})`; l.fillRect(px - 1, py - hgt, 3, hgt);
          l.fillStyle = `rgba(255,255,255,${(0.85 * a).toFixed(3)})`; l.fillRect(px, py - hgt - 3, 1, hgt + 3);
        }
        l.globalCompositeOperation = 'source-over';
      } else if (f.type === 'seineburst') {   // …and bursts: a golden ring, the torn strands and the corks fly, how many it held
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 2, Q = CONFIG.props.seine.squash, R1 = f.r * PPU, q = Math.min(1, k / 0.4), R = R1 * (0.4 + 0.95 * Math.sqrt(q));
        if (k < 0.3) { l.globalCompositeOperation = 'lighter'; glow(cx, cy - 4, R1 * 1.3, 'rgba(255,205,100,A)', 0.9 * (1 - k / 0.3)); l.globalCompositeOperation = 'source-over'; }
        if (q < 1) {
          l.strokeStyle = `rgba(90,40,10,${(0.6 * (1 - q)).toFixed(3)})`; l.lineWidth = 5; l.beginPath(); l.ellipse(cx, cy, R, R * Q, 0, 0, Math.PI * 2); l.stroke();
          l.strokeStyle = `rgba(255,240,180,${(1 - q).toFixed(3)})`; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, R, R * Q, 0, 0, Math.PI * 2); l.stroke();
        }
        for (let i = 0; i < 26; i++) {   // strands, every fourth a cork
          const a = Math.PI * 2 * (i + hash(i, 21)) / 26, v = 45 + 75 * hash(i, 4), tt = k * f.life, z = Math.max(0, (60 + 60 * hash(i, 9)) * tt - 210 * tt * tt), x = cx + Math.cos(a) * (R1 * 0.4 + v * tt), y = cy + Math.sin(a) * (R1 * 0.4 + v * tt) * Q - z;
          l.globalAlpha = Math.min(1, (1 - k) * 2);
          if (i % 4 === 0) { l.fillStyle = '#4a1512'; l.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); l.fillStyle = '#d8503c'; l.fillRect(Math.round(x) - 1, Math.round(y) - 2, 3, 3); }
          else { l.fillStyle = i % 2 ? '#fbf1cc' : '#dcb060'; const w = Math.floor(f.t * 14 + i) % 4; for (let j = -2; j <= 2; j++) l.fillRect(Math.round(x) + (w === 1 ? 0 : j), Math.round(y) + (w === 0 ? 0 : w === 1 ? j : w === 2 ? j : -j), 1, 1); }
        }
        l.globalAlpha = 1;
        if (f.n >= 5) { const z = Math.round(Math.min(1, k * 5) * 8); l.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4; digits(cx, cy - R1 * Q - 12 - z, '×' + f.n, f.t < 0.08 ? '#ffffff' : '#ffe08a', 2); l.globalAlpha = 1; }   // how many it held
      } else if (f.type === 'mortarland') {   // …and comes down: a flash of witch-fire, dust running out to the ring, the ground cracked, its staves flying
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), S = CONFIG.props.mortar.squash, R1 = f.r * PPU, q = Math.min(1, k / 0.45), R = R1 * (0.25 + 0.75 * Math.sqrt(q));
        l.globalAlpha = 0.75 * (1 - k); l.strokeStyle = '#1a1410'; l.lineWidth = 1;   // cracks
        for (let i = 0; i < 9; i++) {
          const a = i / 9 * Math.PI * 2 + 0.3, n = 4;
          l.beginPath(); l.moveTo(cx, cy);
          for (let j = 1; j <= n; j++) { const d = R1 * (0.5 + 0.35 * hash(i, 5)) * j / n * Math.min(1, k * 7), b = a + (hash(i * 7 + j, 11) - 0.5) * 0.5; l.lineTo(cx + Math.cos(b) * d, cy + Math.sin(b) * d * S); }
          l.stroke();
        }
        l.globalAlpha = 1;
        if (k < 0.25) { l.globalCompositeOperation = 'lighter'; glow(cx, cy - 4, 46, 'rgba(150,255,140,A)', 0.8 * (1 - k / 0.25)); l.globalCompositeOperation = 'source-over'; }
        if (q < 1) {
          l.strokeStyle = `rgba(30,24,16,${(0.6 * (1 - q)).toFixed(3)})`; l.lineWidth = 4;
          l.beginPath(); l.ellipse(cx, cy, R, R * S, 0, 0, Math.PI * 2); l.stroke();
          l.strokeStyle = `rgba(200,255,170,${(0.95 * (1 - q)).toFixed(3)})`; l.lineWidth = 2;
          l.beginPath(); l.ellipse(cx, cy, R, R * S, 0, 0, Math.PI * 2); l.stroke();
        }
        for (let i = 0; i < 14; i++) {   // dust
          const a = i / 14 * Math.PI * 2 + hash(i, 3), d = R1 * (0.35 + 0.5 * hash(i, 8)) * Math.sqrt(Math.min(1, k * 1.6));
          l.globalAlpha = 0.55 * (1 - k); pxEllipse(l, cx + Math.cos(a) * d, cy + Math.sin(a) * d * S - k * 9, 3 + k * 5, 2 + k * 3.5, i % 2 ? '#b8ab92' : '#8f8472');
        }
        for (let i = 0; i < 12; i++) {   // staves and hoops
          const a = Math.PI * 2 * (i + hash(i, 21)) / 12, v = 40 + 50 * hash(i, 4), tt = k * f.life, z = Math.max(0, (70 + 50 * hash(i, 9)) * tt - 190 * tt * tt), x = cx + Math.cos(a) * v * tt, y = cy + Math.sin(a) * v * tt * S - z, w = Math.floor(f.t * 14 + i) % 4;
          l.globalAlpha = Math.min(1, (1 - k) * 2.5); l.fillStyle = i % 4 === 3 ? '#8b98a8' : i % 2 ? '#a8754a' : '#5c3a22';
          if (w === 0) l.fillRect(Math.round(x) - 3, Math.round(y), 6, 2); else if (w === 2) l.fillRect(Math.round(x), Math.round(y) - 3, 2, 6);
          else for (let j = -2; j <= 2; j++) l.fillRect(Math.round(x) + j, Math.round(y) + (w === 1 ? j : -j), 2, 1);
        }
        l.globalAlpha = 1;
        if (f.n >= 5) { const z = Math.round(Math.min(1, k * 5) * 8); l.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4; digits(cx, cy - 46 - z, '×' + f.n, f.t < 0.08 ? '#ffffff' : '#c8ff9a', 2); l.globalAlpha = 1; }   // how many it fell on
      } else if (f.type === 'geyserland') {   // he comes down: a ring of ash runs out over the reach of the thud, dust kicks up
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU * (0.35 + 0.65 * Math.sqrt(k));
        l.strokeStyle = `rgba(30,22,24,${(0.6 * (1 - k)).toFixed(2)})`; l.lineWidth = 3;
        l.beginPath(); l.ellipse(cx, cy, R, R * 0.4, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = `rgba(220,206,190,${(0.85 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, R, R * 0.4, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2, d = R * (0.7 + 0.2 * (i % 2));
          l.globalAlpha = 0.5 * (1 - k); pxEllipse(l, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.4 - k * 6, 2 + k * 3, 1.5 + k * 2, '#9a8a80');
        }
        l.globalAlpha = 1;
      } else if (f.type === 'cacheopen') {   // Ржавый ключ: the lid bursts off the cache: a gold flash, clods and coins flung up
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalCompositeOperation = 'lighter'; glow(cx, cy - 4, 30, 'rgba(255,220,110,A)', 0.5 * (1 - k)); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 12; i++) {
          const a = -Math.PI * (0.1 + 0.8 * hash(i, 7)), v = 22 + hash(i, 3) * 26, tt = k * 0.8;
          const x = cx + Math.cos(a) * v * tt * (i % 2 ? 1 : -1), y = cy - 4 + Math.sin(a) * v * tt + 60 * tt * tt;
          l.globalAlpha = 1 - k; l.fillStyle = i % 3 === 0 ? '#ffd54a' : i % 3 === 1 ? '#5a3c22' : '#7c5634';
          l.fillRect(Math.round(x), Math.round(y), i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
        }
        l.globalAlpha = 0.8 * (1 - k); l.strokeStyle = '#ffe08a'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, 8 + k * 22, (8 + k * 22) * 0.45, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1;
      } else if (f.type === 'fright') {   // Страшная личина: the foe takes fright: the mask flashes over it, shock lines burst out
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - Math.round(f.r * PPU);
        if (k < 0.6) spr('iDread', 0, cx, cy - 12 - Math.round(k * 8), false, false, (1 - k / 0.6) * 0.9);
        l.globalAlpha = 1 - k; l.fillStyle = '#d8b8ff';
        for (let i = 0; i < 6; i++) {
          const an = i / 6 * Math.PI * 2 + 0.3, r0 = 6 + k * 6, r1 = r0 + 3;
          for (let j = 0; j <= 3; j++) { const rr = r0 + (r1 - r0) * j / 3; l.fillRect(Math.round(cx + Math.cos(an) * rr), Math.round(cy + Math.sin(an) * rr * 0.8), 1, 1); }
        }
        l.globalAlpha = 1;
      } else if (f.type === 'rankup') {   // «Матёрые»: a foe takes a rank: a red ring snaps in round it, a chevron rises off its head
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU * (2 - 1 * k);
        l.globalAlpha = 1 - k; l.strokeStyle = f.k >= CONFIG.seasoned.max ? '#ffd54a' : '#ff4a4a'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, R, R * 0.8, 0, 0, Math.PI * 2); l.stroke();
        rankMark(cx, Math.round(cy - f.r * PPU - 10 - k * 10), f.k >= CONFIG.seasoned.max ? '#ffd54a' : '#ff6a5a');
        l.globalAlpha = 1;
      } else if (f.type === 'gyrerise') {   // Элита в каменном вихре: its stones tear up out of the ground round it: a ring of dust, clods flying out
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = Math.round(f.r * PPU * (0.5 + k * 0.7));
        l.globalAlpha = 1 - k; l.strokeStyle = '#c8b08a'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, R, R * 0.8, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2, d = R + 2 + k * 6; l.fillStyle = i % 2 ? '#6e4a30' : '#8a7458'; l.fillRect(Math.round(cx + Math.cos(an) * d), Math.round(cy + Math.sin(an) * d * 0.8 - Math.sin(k * Math.PI) * 6), 2, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'gyrechip' || f.type === 'gyreregrow') {   // a blow chips a stone: grey flakes spray off it; a stone grows back: a puff of dust
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 7, chip = f.type === 'gyrechip';
        l.globalAlpha = 1 - k;
        for (let i = 0; i < 5; i++) { const an = i * 1.3 + (f.x % 3), d = 2 + k * (chip ? 7 : 5); l.fillStyle = chip ? (i % 2 ? '#bcc2d8' : '#595d7c') : '#a89070'; l.fillRect(Math.round(cx + Math.cos(an) * d), Math.round(cy + Math.sin(an) * d * 0.7 + (chip ? k * k * 6 : -k * 3)), 1, 1); }
        if (chip && k < 0.3) { l.fillStyle = '#ffffff'; l.fillRect(cx, cy - 1, 1, 3); l.fillRect(cx - 1, cy, 3, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'gyrebreak' || f.type === 'gyrefall') {   // a stone split by blows flies apart along its way; one whose elite fell drops and crumbles
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), brk = f.type === 'gyrebreak';
        if (brk) {
          const tx = -Math.sin(f.a), ty = Math.cos(f.a) * 0.8;   // on along the whirl
          for (let i = 0; i < 4; i++) {
            const sp = 6 + i * 3, ox = (i - 1.5) * 2, x = Math.round(cx + tx * sp * k * 2 + ox * k * 3), y = Math.round(cy - 7 + ty * sp * k * 2 + k * k * 10 - Math.sin(k * Math.PI) * 4);
            l.globalAlpha = 1 - k * k; l.fillStyle = '#1f2030'; l.fillRect(x - 1, y - 1, 5, 4); l.fillStyle = i % 2 ? '#bcc2d8' : '#868ca8'; l.fillRect(x, y, 3, 2);
          }
          if (k < 0.25) { l.globalAlpha = 1 - k * 4; l.fillStyle = '#ffffff'; l.fillRect(cx - 4, cy - 8, 9, 1); l.fillRect(cx, cy - 12, 1, 9); l.fillRect(cx - 2, cy - 10, 5, 5); }   // the crack's flash
          l.globalAlpha = (1 - k) * 0.6; l.fillStyle = '#c8b08a';
          for (let i = 0; i < 6; i++) l.fillRect(Math.round(cx + Math.cos(i) * (3 + k * 8)), Math.round(cy - 4 + Math.sin(i) * (2 + k * 4)), 1, 1);
        } else {
          const y = Math.round(cy - 7 + Math.min(1, k * 2.5) * 7);
          if (k < 0.45) spr('gyreStone', 4, cx, y, false, false, 1);
          l.globalAlpha = Math.max(0, 1 - k) * 0.7; l.fillStyle = '#8a7458';
          if (k >= 0.4) for (let i = 0; i < 6; i++) l.fillRect(Math.round(cx + (i - 2.5) * (1 + k * 3)), Math.round(cy - (i % 2) * k * 3), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'shackhit') {   // Кандальная элита: the cuff claps shut on the hero's ankle: an iron ring closing in, sparks, a white flash
        const k = f.t / f.life, sp = SP[heroSprite(s)], cx = X(f.x), cy = Y(f.y) + Math.round((sp ? sp[0].h : 20) / 2) - 3, R = 4 + Math.round((1 - Math.min(1, k * 3)) * 8);
        l.globalAlpha = 1 - k;
        l.strokeStyle = '#1c2032'; l.lineWidth = 3; l.beginPath(); l.ellipse(cx, cy, R, R * 0.5, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = '#d8e0f0'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, R, R * 0.5, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2 + 0.3, dd = 5 + k * 9; l.fillStyle = i % 2 ? '#ffd27a' : '#ffffff'; l.fillRect(Math.round(cx + Math.cos(an) * dd), Math.round(cy + Math.sin(an) * dd * 0.5 - Math.sin(k * Math.PI) * 3), 1, 1); }
        if (k < 0.2) { l.globalAlpha = 1 - k * 5; l.fillStyle = '#ffffff'; l.fillRect(cx - 5, cy, 11, 1); l.fillRect(cx, cy - 3, 1, 7); }
        l.globalAlpha = 1;
      } else if (f.type === 'shacksnap' || f.type === 'shackfree') {   // the chain snaps (a dash): links fly apart from the middle, a flash at the cuff; it springs open (or its elite fell): the cuff falls off in two halves and the chain slithers back
        const k = f.t / f.life, sp = SP[heroSprite(s)], hx = X(f.x), hy = Y(f.y) + Math.round((sp ? sp[0].h : 20) / 2) - 3, ex = X(f.ex), ey = Y(f.ey) + 2;
        if (f.type === 'shacksnap') {
          const mx = (hx + ex) / 2, my = (hy + ey) / 2, ux = hx - ex, uy = hy - ey, ul = Math.hypot(ux, uy) || 1, nx = -uy / ul, ny = ux / ul;
          if (k < 0.15) { l.globalAlpha = 1 - k / 0.15; l.strokeStyle = '#ffffff'; l.lineWidth = 2; l.beginPath(); l.moveTo(ex, ey); l.lineTo(hx, hy); l.stroke(); }   // the chain flashing white as it goes
          for (let i = 0; i < 12; i++) {   // links thrown out sideways and falling
            const u = (i + 0.5) / 12, bx = ex + ux * u, by = ey + uy * u, side = (i % 2 ? 1 : -1) * (5 + (i * 7) % 6), push = (u - 0.5) * 2;
            const x = Math.round(bx + nx * side * k * 3 + (ux / ul) * push * k * 14), y = Math.round(by + ny * side * k * 3 + (uy / ul) * push * k * 14 + k * k * 16 - Math.sin(k * Math.PI) * 7);
            l.globalAlpha = 1 - k * k; l.fillStyle = CHAIN_IRON[0]; l.fillRect(x - 2, y - 2, 5, 4); l.fillStyle = i % 2 ? CHAIN_IRON[1] : CHAIN_IRON[2]; l.fillRect(x - 1, y - 2, 3, 1); l.fillRect(x - 2, y - 1, 1, 2); l.fillRect(x + 2, y - 1, 1, 2);
          }
          if (k < 0.3) { l.globalAlpha = 1 - k / 0.3; l.fillStyle = '#ffffff'; l.fillRect(Math.round(mx) - 6, Math.round(my), 13, 1); l.fillRect(Math.round(mx), Math.round(my) - 6, 1, 13); l.fillRect(Math.round(mx) - 2, Math.round(my) - 2, 5, 5); l.fillRect(hx - 5, hy, 11, 1); }
        } else {
          const pts = [], m = 14, upto = Math.round(m * (1 - k));   // the chain gone slack, pulled back to its elite link by link
          for (let i = 0; i <= upto; i++) { const u = i / m; pts.push([ex + (hx - ex) * u, ey + (hy - ey) * u + Math.sin(u * Math.PI) * 8]); }
          l.globalAlpha = Math.min(1, 1.6 - k * 1.6); ironLinks(pts, false);
          for (const side of [-1, 1]) {   // the cuff's two halves dropping off his ankle
            const x = Math.round(hx + side * (4 + k * 10)), y = Math.round(hy - Math.sin(Math.min(1, k * 2) * Math.PI) * 4 + Math.min(1, k * 1.6) * 7);
            l.globalAlpha = 1 - k * k; l.fillStyle = CHAIN_IRON[0]; l.fillRect(x - 3, y - 1, 6, 3); l.fillStyle = CHAIN_IRON[2]; l.fillRect(x - 2, y - 1, 4, 1);
          }
          if (k < 0.2) { l.globalAlpha = 1 - k * 5; l.fillStyle = '#ffffff'; l.fillRect(hx - 4, hy - 1, 9, 1); }
        }
        l.globalAlpha = 1;
      } else if (f.type === 'gyrehit') {   // a whirling stone strikes the hero: a dull grey burst
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 7, R = 2 + Math.round(k * 5);
        l.globalAlpha = 1 - k; l.fillStyle = '#e8e0d0';
        for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; l.fillRect(Math.round(cx + Math.cos(an) * R), Math.round(cy + Math.sin(an) * R * 0.7), i % 2 ? 1 : 2, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'shaftopen' || f.type === 'shaftfall') {   // Старая штольня: the floor gives way round a mouth (clods thrown out); falling in, a cloud of dust
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), open = f.type === 'shaftopen', R = Math.round(open ? 9 + k * 12 : 10 + k * 10);
        l.globalAlpha = (1 - k) * (open ? 0.8 : 0.6); l.fillStyle = '#8a8098';
        if (!open) { l.beginPath(); l.ellipse(cx, cy - 2 - k * 6, R, R * 0.5, 0, 0, Math.PI * 2); l.fill(); }
        l.strokeStyle = '#8a8098'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, R, R * 0.55, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 10; i++) {
          const an = i / 10 * Math.PI * 2 + (f.seed || 0) * 3, d = R + 2, hop = Math.sin(Math.min(1, k * 1.6) * Math.PI) * (open ? 5 + (i % 3) * 3 : 2 + (i % 2) * 2);
          l.fillStyle = i % 3 ? '#4c475e' : i % 2 ? '#824c25' : '#6a6480'; l.fillRect(Math.round(cx + Math.cos(an) * d), Math.round(cy + Math.sin(an) * d * 0.55 - hop), i % 2 ? 2 : 1, i % 2 ? 2 : 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'shaftdive') {   // he drops in: dust puffs off the rim, a dark ring closes on the pit
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalAlpha = 1 - k; l.strokeStyle = '#05040a'; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, 12 - k * 8, (12 - k * 8) * 0.5, 0, 0, Math.PI * 2); l.stroke();
        l.fillStyle = '#a8a0b8';
        for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2, d = 10 + k * 8; l.fillRect(Math.round(cx + Math.cos(an) * d), Math.round(cy + Math.sin(an) * d * 0.5 - k * 5), 2, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'shaftburst') {   // rock bursts out of the mouth after him: a ring of dust, stones flung out, violet sparks
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4, R = Math.round(8 + k * CONFIG.shaft.burst * PPU);
        l.globalAlpha = 0.7 * (1 - k); l.strokeStyle = '#b8b0c8'; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy + 4, R, R * 0.55, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1 - k;
        for (let i = 0; i < 12; i++) {
          const an = i / 12 * Math.PI * 2 + (f.seed || 0) * 6, d = 4 + k * (24 + (i % 3) * 8), x = Math.round(cx + Math.cos(an) * d), y = Math.round(cy + Math.sin(an) * d * 0.55 - Math.sin(Math.min(1, k * 1.3) * Math.PI) * (8 + (i % 4) * 3));
          if (i % 3 === 2) { l.fillStyle = '#d4c0ff'; l.fillRect(x, y, 1, 1); l.fillStyle = '#9a72e8'; l.fillRect(x + 1, y, 1, 1); }
          else { l.fillStyle = '#14121c'; l.fillRect(x - 1, y - 1, 4, 3); l.fillStyle = i % 2 ? '#4c475e' : '#6a6480'; l.fillRect(x, y - 1, 2, 1); }
        }
        l.globalAlpha = 1;
      } else if (f.type === 'veinrise' || f.type === 'veinsink') {   // Самоцветная жила breaks the floor: a ring of dust, rock clods thrown out; sinking, dust settles round it
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), rise = f.type === 'veinrise', R = Math.round((rise ? 10 + k * 12 : 18 - k * 6));
        l.globalAlpha = (1 - k) * 0.8; l.strokeStyle = '#8a8098'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, R, R * 0.55, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 10; i++) {
          const an = i / 10 * Math.PI * 2 + (f.seed || 0) * 3, d = R + 2 + (rise ? k * 8 : 0), hop = rise ? Math.sin(Math.min(1, k * 1.6) * Math.PI) * (5 + (i % 3) * 3) : 0;
          l.fillStyle = i % 3 ? '#4c475e' : '#6a6480'; l.fillRect(Math.round(cx + Math.cos(an) * d), Math.round(cy + Math.sin(an) * d * 0.55 - hop), i % 2 ? 2 : 1, i % 2 ? 2 : 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'packdrop') {   // Призрачный караван: a bundle knocked off a camel tumbles to the sand and bursts there
        const k = Math.min(1, f.t / (f.life * 0.7)), x0 = X(f.x), y0 = Y(f.y) - 24, x1 = X(f.tx), y1 = Y(f.ty) - 2;
        if (f.t < f.life * 0.7) spr('camelPack', f.kind === 'gem' ? 2 : f.kind === 'coin' ? 1 : 0, Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 9));
        else {   // a puff of sand and a glint where it burst
          const q = (f.t - f.life * 0.7) / (f.life * 0.3);
          l.globalAlpha = 1 - q; l.fillStyle = '#e8d2a0';
          for (let i = 0; i < 6; i++) { const an = i * 1.05 + f.seed * 6; l.fillRect(Math.round(x1 + Math.cos(an) * (2 + q * 7)), Math.round(y1 + Math.sin(an) * (1 + q * 3) - q * 2), 1, 1); }
          l.fillStyle = f.kind === 'gem' ? '#9fe8ff' : f.kind === 'coin' ? '#ffe48a' : '#ff8a8a'; l.fillRect(x1 - 2, y1 - 3, 5, 1); l.fillRect(x1, y1 - 5, 1, 5);
          l.globalAlpha = 1;
        }
      } else if (f.type === 'veinchip') {   // a crystal knocked out of the vein flies in a low arc to where it lands, a sparkle where it broke off
        const k = Math.min(1, f.t / (f.life * 0.8)), x0 = X(f.x), y0 = Y(f.y) - 12, x1 = X(f.tx), y1 = Y(f.ty), x = Math.round(x0 + (x1 - x0) * k), y = Math.round(y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 10);
        if (f.t < f.life * 0.8) {
          l.fillStyle = '#120a1c'; l.fillRect(x - 1, y - 1, f.heart ? 5 : 4, f.heart ? 5 : 4);
          l.fillStyle = f.heart ? '#d4c0ff' : f.dig ? '#c4f2ff' : '#9a72e8'; l.fillRect(x, y, f.heart ? 3 : 2, f.heart ? 3 : 2); l.fillStyle = '#ffffff'; l.fillRect(x, y, 1, 1);
          l.globalAlpha = 0.5; l.fillStyle = '#b89cff'; l.fillRect(Math.round(x0 + (x1 - x0) * k * 0.8), Math.round(y0 + (y1 - y0) * k * 0.8 - Math.sin(k * 0.8 * Math.PI) * 10), 1, 1); l.globalAlpha = 1;
        }
        const q = f.t / f.life;
        if (q < 0.35) {   // where it broke off: a star of light and grit
          l.globalAlpha = 1 - q / 0.35; l.fillStyle = '#ffffff'; const R = f.heart ? 6 : 3;
          l.fillRect(x0 - R, y0, R * 2 + 1, 1); l.fillRect(x0, y0 - R, 1, R * 2 + 1);
          l.fillStyle = '#d4c0ff'; for (let i = 0; i < 5; i++) { const an = i * 1.26 + f.tx; l.fillRect(Math.round(x0 + Math.cos(an) * (3 + q * 14)), Math.round(y0 + Math.sin(an) * (2 + q * 9) + q * q * 10), 1, 1); }
          l.globalAlpha = 1;
        }
      } else if (f.type === 'veinheart') {   // its heart out, the vein bursts with light and its rock falls apart
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 10;
        l.globalCompositeOperation = 'lighter'; glow(cx, cy, 30, 'rgba(180,150,255,A)', 0.8 * (1 - k)); l.globalCompositeOperation = 'source-over';
        if (k < 0.5) { l.globalAlpha = 1 - k * 2; l.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2, r0 = 6 + k * 20, r1 = r0 + 6; l.fillRect(Math.round(cx + Math.cos(an) * r1), Math.round(cy + Math.sin(an) * r1 * 0.7), 1, 1); l.fillRect(Math.round(cx + Math.cos(an) * r0), Math.round(cy + Math.sin(an) * r0 * 0.7), 1, 1); } }
        l.globalAlpha = 1 - k;
        for (let i = 0; i < 8; i++) { const an = i * 0.8 + (f.seed || 0) * 5, d = 6 + k * 16, x = Math.round(cx + Math.cos(an) * d), y = Math.round(cy + 6 + Math.sin(an) * d * 0.5 - Math.sin(Math.min(1, k * 2) * Math.PI) * 6 + k * k * 8);
          l.fillStyle = '#14121c'; l.fillRect(x - 1, y - 1, 4, 3); l.fillStyle = i % 2 ? '#4c475e' : '#6a6480'; l.fillRect(x, y - 1, 2, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'charmrise') {   // Заговорённая элита: the stone breaks the ground: a jade flash, clods thrown aside
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalCompositeOperation = 'lighter'; glow(cx, cy - 8, 22, 'rgba(90,230,190,A)', 0.5 * (1 - k)); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 8; i++) {
          const an = i / 8 * Math.PI * 2 + 0.3, d = 4 + k * 14;
          l.globalAlpha = 1 - k; l.fillStyle = i % 2 ? '#6a5a48' : '#8a7a66';
          l.fillRect(Math.round(cx + Math.cos(an) * d), Math.round(cy + Math.sin(an) * d * 0.45 - Math.sin(k * Math.PI) * 6), 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'charmglance') {   // a blow glances off a charmed elite: a jade shell flashes round it, sparks skip off
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU * 1.9 + 3 + k * 4;
        l.globalAlpha = 1 - k; l.strokeStyle = '#7ff0c8'; l.lineWidth = 1;
        l.beginPath(); for (let i = 0; i <= 6; i++) { const an = i / 6 * Math.PI * 2 + Math.PI / 6; l[i ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * R, cy + Math.sin(an) * R * 0.85); } l.stroke();
        l.fillStyle = '#dcfff2';
        for (let i = 0; i < 3; i++) { const an = (f.x * 7 + f.y * 3 + i * 2.1) % (Math.PI * 2); l.fillRect(Math.round(cx + Math.cos(an) * (R + k * 8)), Math.round(cy + Math.sin(an) * (R + k * 8) * 0.85), 1, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'charmchip') {   // a weapon chips the stone: stone flakes and a jade spark fly off it
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 10;
        l.globalCompositeOperation = 'lighter'; glow(cx, cy, 10, 'rgba(90,230,190,A)', 0.45 * (1 - k)); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 5; i++) {
          const an = -Math.PI / 2 + (i - 2) * 0.55, d = 3 + k * 12;
          l.globalAlpha = 1 - k; l.fillStyle = i === 2 ? '#dcfff2' : i % 2 ? '#868ca8' : '#595d7c';
          l.fillRect(Math.round(cx + Math.cos(an) * d), Math.round(cy + Math.sin(an) * d + k * k * 10), i === 2 ? 1 : 2, i === 2 ? 1 : 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'charmbreak' || f.type === 'charmfade') {   // the stone bursts (broken: a jade flash, shards, the thread
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), brk = f.type === 'charmbreak';   // snapping back to the elite) or crumbles to dust
        if (brk) {
          l.globalCompositeOperation = 'lighter'; glow(cx, cy - 8, 26, 'rgba(90,230,190,A)', 0.6 * (1 - k)); l.globalCompositeOperation = 'source-over';
          if (k < 0.5) {   // the snapped thread whips back into the elite and goes out
            const ex = X(f.ex), ey = Y(f.ey), u = k * 2;
            l.globalAlpha = 1 - u; l.strokeStyle = '#dcfff2'; l.lineWidth = 1;
            l.beginPath(); l.moveTo(cx + (ex - cx) * u, cy - 14 + (ey - cy + 14) * u); l.lineTo(ex, ey); l.stroke(); l.globalAlpha = 1;
          }
          l.globalAlpha = Math.max(0, 1 - k * 1.6); l.strokeStyle = '#7ff0c8'; l.beginPath(); l.ellipse(cx, cy, 6 + k * 22, (6 + k * 22) * 0.45, 0, 0, Math.PI * 2); l.stroke(); l.globalAlpha = 1;
        } else if (k < 0.6) spr('charmStone', 3, cx, cy - 8 + Math.round(k * 16), false, false, 1 - k / 0.6);
        for (let i = 0; i < (brk ? 10 : 7); i++) {
          const an = i / (brk ? 10 : 7) * Math.PI * 2 + 0.4, sp = brk ? 10 + (i % 3) * 7 : 4 + (i % 2) * 3, d = sp * Math.min(1, k * 2.2);
          l.globalAlpha = 1 - k; l.fillStyle = brk ? (i % 4 === 0 ? '#7ff0c8' : i % 2 ? '#868ca8' : '#595d7c') : '#8a8478';
          if (brk) l.fillRect(Math.round(cx + Math.cos(an) * d), Math.round(cy - 10 + Math.sin(an) * d * 0.7 + k * k * 18), 2, 2);
          else pxEllipse(l, cx + Math.cos(an) * d, cy - 2 - k * 6 + Math.sin(an) * d * 0.4, 1.5 + k * 3, 1 + k * 2, '#8a8478');
        }
        l.globalAlpha = 1;
      } else if (f.type === 'cachelost') {   // Ржавый ключ: missed: the mound slumps back into the ground in a puff of dust
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        if (k < 0.5) spr('cache', 0, cx, cy - 3 + Math.round(k * 8), false, false, 1 - k * 2);
        for (let i = 0; i < 6; i++) { l.globalAlpha = 0.6 * (1 - k); pxEllipse(l, cx + (i - 2.5) * 4, cy - k * 5 + (i % 2), 2 + k * 3, 1.5 + k * 2, '#8a7a66'); }
        l.globalAlpha = 1;
      } else if (f.type === 'rushfull') {   // Разбег at full: three gold chevrons burst ahead of the hero and a ring of wind runs out
        const k = f.t / f.life, dl = Math.hypot(f.dx, f.dy) || 1, dx = f.dx / dl, dy = f.dy / dl, px = -dy, py = dx;
        const cx = X(s.hero.x), cy = Y(s.hero.y) + 4;
        for (let c = 0; c < 3; c++) {
          const d = 8 + (k * 26) + c * 6, a = (1 - k) * (1 - c * 0.25);
          if (a <= 0) continue;
          l.globalAlpha = a; l.fillStyle = c ? '#ffd870' : '#fff6d0';
          for (let j = 0; j <= 4; j++) for (const sg of [-1, 1]) l.fillRect(Math.round(cx + dx * (d - j * 1.4) + px * sg * j * 1.5), Math.round(cy + dy * (d - j * 1.4) * 0.8 + py * sg * j * 1.1), 1, 1);
        }
        l.globalAlpha = 0.6 * (1 - k); l.strokeStyle = '#ffe08a'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy + 2, 6 + k * 20, (6 + k * 20) * 0.45, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1;
      } else if (f.type === 'rushdrop') {   // Разбег lost: the wind dies at his feet in a scuff of dust, the streaks falling apart
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 9, m = Math.min(8, 3 + f.n / 3);
        for (let i = 0; i < m; i++) {
          const a = Math.PI * (0.05 + 0.9 * i / Math.max(1, m - 1)), d = 4 + k * 10;
          l.globalAlpha = 0.75 * (1 - k); pxEllipse(l, cx + Math.cos(a) * d * (i % 2 ? 1 : -1), cy - Math.sin(a) * d * 0.3 - k * 4, 2 + k * 3, 1.5 + k * 2, '#b8aca0');
          l.globalAlpha = 0.8 * (1 - k); l.fillStyle = '#a8c4f0'; l.fillRect(Math.round(cx + (i - m / 2) * 3), Math.round(cy - 10 + k * 8 + (i % 3)), 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'yearturn') {   // Колесо года turns: a ring of the new season's motes bursts out round the hero
        const k = f.t / f.life, C = YEAR_C[f.n], cx = X(f.x), cy = Y(f.y) - 2, R = 5 + k * 28;
        for (let i = 0; i < 14; i++) {
          const b = i / 14 * Math.PI * 2 + k * 0.8;
          l.globalAlpha = 1 - k; l.fillStyle = C[i % 2];
          l.fillRect(Math.round(cx + Math.cos(b) * R), Math.round(cy + Math.sin(b) * R * 0.7), 2, i % 3 ? 1 : 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'pouchlight') {   // «Тяжёлая сума» emptied at a new level: its crystals fly up out of it and melt into light
        const k = f.t / f.life, cx = X(f.x) - (f.flip ? -1 : 1) * 8, cy = Y(f.y) - 5;
        for (let i = 0; i < 8; i++) {
          const b = -Math.PI / 2 + (i - 3.5) * 0.3, d = 3 + k * (14 + (i % 3) * 4), x = Math.round(cx + Math.cos(b) * d), y = Math.round(cy + Math.sin(b) * d + k * k * 6);
          l.globalAlpha = 1 - k * k;
          l.fillStyle = '#1e5a8a'; l.fillRect(x - 1, y - 1, 3, 3);
          l.fillStyle = i % 2 ? '#7ad4ff' : '#5ab8ff'; l.fillRect(x - 1, y - 1, 2, 2);
          l.fillStyle = '#ffffff'; l.fillRect(x - 1, y - 1, 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'scarheal') {   // «Шрамы»: a new level heals the scars: a pale gold light runs along his health bar from the
        // healed end, and motes rise off it
        const k = f.t / f.life, h = s.hero, cx = X(h.x), by = Y(h.y) + 16, bx = cx - 10, x0 = Math.round(20 * (1 - f.v));
        const run = Math.round(x0 + (20 - x0) * Math.min(1, k * 2.2));
        l.globalAlpha = 1 - k;
        l.globalCompositeOperation = 'lighter'; glow(bx + run, by + 1, 10, 'rgba(255,230,160,A)', 0.6); l.globalCompositeOperation = 'source-over';
        l.fillStyle = '#fff2c0'; l.fillRect(bx + x0, by, Math.max(1, run - x0), 1);
        for (let i = 0; i < 5; i++) { const q = (k * 1.4 + i * 0.2) % 1; l.fillStyle = i % 2 ? '#ffe6a0' : '#ffffff'; l.fillRect(Math.round(bx + x0 + (20 - x0) * (i + 0.5) / 5), Math.round(by - 2 - q * 12), 1, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'tabfall') {   // Элита с бубном falls: the skin tears, the rim breaks in two, the jingles scatter; the circle breaks up
        const T = CONFIG.elite.traits.tabor, k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = T.r * PPU * (0.92 + 0.08 * k);
        l.strokeStyle = `rgba(255,214,90,${(0.8 * (1 - k)).toFixed(3)})`; l.lineWidth = 2; l.setLineDash([10 * (1 - k) + 1, 8 + k * 14]); l.lineDashOffset = k * 20;
        l.beginPath(); l.ellipse(cx, cy, R, R * T.flat, 0, 0, Math.PI * 2); l.stroke(); l.setLineDash([]); l.lineWidth = 1;
        l.globalAlpha = 1 - k * k;
        const top = cy - f.r * PPU, up = Math.sin(Math.PI * Math.min(1, k * 1.2)) * 12;
        for (const sg of [-1, 1]) {   // the two halves of its rim
          const x = Math.round(cx + sg * (4 + k * 12)), y = Math.round(top - up + k * 14);
          l.fillStyle = '#1c0e06'; l.fillRect(x - 3, y - 5, 6, 10); l.fillStyle = '#a4501e'; l.fillRect(x - 2, y - 4, 4, 8); l.fillStyle = '#f6e6c0'; l.fillRect(sg > 0 ? x - 2 : x, y - 3, 2, 6);
        }
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2 + 0.4, d = 4 + k * (16 + (i % 3) * 7);
          l.fillStyle = Math.sin(k * 30 + i * 2) > 0 ? '#fff6c8' : '#ffc83c';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(top + Math.sin(a) * d * 0.7 - up + k * 16), 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'giantthud') {   // «Спящий великан»
        giantThudFx(f, X, Y);
      } else if (f.type === 'giantzz') {
        giantZzFx(f, X, Y);
      } else if (f.type === 'beltland') {   // «Дырявый пояс»: it sticks in the ground: a ring of dust, clods thrown up
        const k = f.t / f.life, x = X(f.x), y = Y(f.y) + 9, r = 6 + 20 * Math.sqrt(k);
        l.globalAlpha = 0.7 * (1 - k); l.fillStyle = '#c8a878';
        for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; l.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r * 0.5), i % 3 ? 2 : 3, 2); }
        l.globalAlpha = 1 - k * k; l.fillStyle = '#6a4424';
        for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.5, v = 10 + i % 3 * 5; l.fillRect(Math.round(x + Math.cos(a) * v * k * 1.6), Math.round(y + Math.sin(a) * v * k * 0.7 - (20 + i % 2 * 10) * k * (1 - k) * 2), 2, 2); }
        l.globalAlpha = 1;
      } else if (f.type === 'beltgrab') {   // snatched up: a gold swing right round, the weapon held up over the hero
        const k = f.t / f.life, x = X(f.x), y = Y(f.y) + 4, R = CONFIG.belt.r * PPU, go = Math.min(1, k / 0.45), a = 1 - k, h0 = -Math.PI / 2 + go * Math.PI * 2, n = 120;
        l.globalCompositeOperation = 'lighter';
        for (let i = 0; i < n; i++) {   // the blade's wake, brightest at its head
          const q = i / n, g = h0 - q * Math.min(Math.PI * 1.7, go * Math.PI * 2), fade = (1 - q) * a;
          if (fade < 0.04) continue;
          for (const [r, wd, al, c] of [[R * 0.64, 9, 0.1, '255,170,70'], [R * 0.79, 8, 0.2, '255,214,120'], [R * 0.93, 4, 0.7, '255,246,208']]) { l.fillStyle = `rgba(${c},${(al * fade).toFixed(3)})`; l.fillRect(Math.round(x + Math.cos(g) * r - wd / 2), Math.round(y + Math.sin(g) * r * 0.72 - wd / 2), wd, wd); }
        }
        l.globalCompositeOperation = 'source-over';
        l.globalAlpha = a * 0.8; l.strokeStyle = '#ffd54a'; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, R * (0.4 + 0.6 * go), R * (0.4 + 0.6 * go) * 0.72, 0, 0, Math.PI * 2); l.stroke(); l.lineWidth = 1; l.globalAlpha = 1;
        const z = k < 0.2 ? 1 + 5 * k : 2 - Math.min(1, (k - 0.2) * 1.2);
        beltPic(f.id, X(s.hero.x), Y(s.hero.y) - 24 - 8 * Math.min(1, k * 3), 0, z, k > 0.75 ? (1 - k) * 4 : 1, true);
      } else if (f.type === 'starehit') {   // «Око сумрака»: the gaze strikes him: a red bolt out of the dark above, a ring at his feet
        const k = f.t / f.life, x = X(f.x), y = Y(f.y), a = 1 - k;
        for (const [c, wd, al] of [['60,0,20', 7, 0.5], ['255,70,60', 4, 0.9], ['255,230,210', 1, 1]]) {
          l.strokeStyle = `rgba(${c},${(al * a).toFixed(3)})`; l.lineWidth = wd * (1 - k * 0.6); l.beginPath(); l.moveTo(x + 14, y - 190);
          for (let i = 1; i < 8; i++) l.lineTo(x + 14 * (1 - i / 8) + (i % 2 ? 7 : -7) * (1 - i / 9), y - 190 * (1 - i / 8));
          l.lineTo(x, y - 8); l.stroke();
        }
        l.strokeStyle = `rgba(255,90,70,${a.toFixed(3)})`; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, 8 + 30 * k, (8 + 30 * k) * 0.5, 0, 0, Math.PI * 2); l.stroke(); l.lineWidth = 1;
      } else if (f.type === 'stareturn') {   // it has not found him: a golden flash runs from the pupil to the lids, rays with it
        const k = f.t / f.life, x = Math.round(X(f.x)), y = Math.round(Y(f.y)), C = CONFIG.stare, R = C.r * PPU, H0 = C.h * PPU, g = Math.min(1, k * 3.4), a = 1 - k;
        const hh = dx => { const q = dx / (R * g); return H0 * g * Math.max(0, 1 - q * q); };
        l.globalCompositeOperation = 'lighter'; l.fillStyle = `rgba(255,214,120,${(0.55 * a).toFixed(3)})`;
        for (let dx = -Math.round(R * g); dx < R * g; dx += 2) { const h = Math.round(hh(dx + 1)); if (h > 0) l.fillRect(x + dx, y - h, 2, h * 2); }
        l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 22; i++) {
          const n = i / 22 * Math.PI * 2 + 0.1, c = Math.cos(n), sn = Math.sin(n), t = 1 / Math.max(Math.abs(c), Math.abs(sn) * R / H0 + c * c * 0.4), d1 = R * g * t * 0.94, d0 = d1 * (0.45 + 0.5 * k);
          l.fillStyle = i % 2 ? '#fff4c8' : STARE_IRIS; l.globalAlpha = a;
          for (let d = d0; d < d1; d += 2) l.fillRect(Math.round(x + c * d), Math.round(y + sn * d), 2, 1);
        }
        l.globalAlpha = a; l.fillStyle = '#fff4c8';
        for (let dx = -Math.round(R * g); dx < R * g; dx += 2) { const h = Math.round(hh(dx + 1)); l.fillRect(x + dx, y - h - 1, 2, 2); l.fillRect(x + dx, y + h - 1, 2, 2); }
        l.globalAlpha = 1;
      } else if (f.type === 'swapland') {   // Элита-подменыш: both come down in the other's place, a ring of each one's own light and a puff of dust
        const k = f.t / f.life, es = SP[f.sprite][0], z = es.w > 24 ? 1.5 : 2, foot = Math.round(es.h * z / 2 - (z - 1) * 4) - 2;
        for (let j = 0; j < 2; j++) {
          const cx = X(j ? f.ex : f.x), cy = j ? Y(f.ey) + foot : Y(f.y) + 11, R = 8 + (1 - (1 - k) * (1 - k)) * (j ? 26 : 20);
          l.globalAlpha = 0.5 * (1 - k); l.strokeStyle = '#0c0a18'; l.lineWidth = 4; l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, 0, Math.PI * 2); l.stroke();
          l.globalAlpha = 1 - k; l.strokeStyle = SWAP_HUE[j]; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, 0, Math.PI * 2); l.stroke();
          for (let i = 0; i < 9; i++) {
            const an = i / 9 * Math.PI * 2 + j, q = R * (0.75 + (i % 3) * 0.2);
            l.fillStyle = i % 3 ? SWAP_HUE[j] : '#ffffff'; l.fillRect(Math.round(cx + Math.cos(an) * q), Math.round(cy + Math.sin(an) * q * 0.45 - Math.sin(k * Math.PI) * (5 + (i % 3) * 4)), 2, 2);
          }
        }
        l.globalAlpha = 1; l.lineWidth = 1;
      } else if (f.type === 'swapsnap') {   // …the threads break: they part in the middle and whip back, a white flash where they gave
        const k = f.t / f.life, hx = X(f.x), hy = Y(f.y) + 6, dx = X(f.ex) - hx, dy = Y(f.ey) + 6 - hy, n = Math.max(6, Math.round(Math.hypot(dx, dy) / 5)), B = CONFIG.elite.traits.swap.bow;
        for (let j = 0; j < 2; j++) for (let i = 1; i < n; i++) {
          const u = i / n, c = Math.abs(u - 0.5) * 2;   // 0 in the middle, 1 at the ends
          if (c < k * 1.1) continue;
          const o = Math.sin(u * Math.PI) * B * (j ? -1 : 1) * (1 + k * 1.4), wave = Math.sin(u * 22 + k * 26) * 5 * k * (1 - c);
          swapDot(hx + dx * u - dy * o + wave, hy + dy * u + dx * o + k * k * 10, SWAP_HUE[j], 1 - k);
        }
        if (k < 0.35) {
          const a = 1 - k / 0.35;
          for (const g of [-1, 1]) { const x = Math.round(hx + dx / 2 - dy * B * g), y = Math.round(hy + dy / 2 + dx * B * g); l.globalAlpha = a; l.fillStyle = '#ffffff'; l.fillRect(x - 5, y, 11, 1); l.fillRect(x, y - 5, 1, 11); l.fillRect(x - 1, y - 1, 3, 3); }
        }
        l.globalAlpha = 1;
      } else if (f.type === 'leechspill') {   // Элита-пиявка falls: the light it drank bursts out of it in a blue splash of sparks
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4, R = f.r * PPU;
        l.globalCompositeOperation = 'lighter'; glow(cx, cy, R + 10 + k * 24, 'rgba(147,210,255,A)', 0.55 * (1 - k)); l.globalCompositeOperation = 'source-over';
        l.strokeStyle = `rgba(255,96,128,${(0.8 * (1 - k)).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy + 4, R * (0.6 + k * 1.4), R * (0.6 + k * 1.4) * 0.62, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2 + 0.3, d = 3 + k * (14 + (i % 3) * 6);
          l.globalAlpha = 1 - k * k; l.fillStyle = i % 3 ? '#93d2ff' : '#ffffff';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.8 - Math.sin(Math.PI * k) * 6), 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'burrthrow') {   // Репейная элита lets fly: a puff of burdock fluff off its hide, drifting the way it threw
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4, c = Math.cos(f.a), sn = Math.sin(f.a);
        for (let i = 0; i < 6; i++) {
          const d = 4 + k * (10 + i * 2), sp = (i - 2.5) * 0.35;
          l.globalAlpha = 0.85 * (1 - k); l.fillStyle = i % 2 ? '#f4e2b0' : '#d8b0d8';
          l.fillRect(Math.round(cx + (c - sn * sp) * d), Math.round(cy + (sn + c * sp) * d - k * 4), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'burrstick') {   // a burr catches on the hero: a ring of spines flies off and its tuft flashes
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = 4 + k * 6;
        l.globalAlpha = 1 - k; l.fillStyle = '#f4e2b0';
        for (let i = 0; i < 6; i++) { const b = i / 6 * Math.PI * 2 + 0.3; l.fillRect(Math.round(cx + Math.cos(b) * R), Math.round(cy - 2 + Math.sin(b) * R * 0.8), 1, 1); }
        if (k < 0.3) { l.fillStyle = '#d070d0'; l.fillRect(Math.round(cx) - 1, Math.round(cy) - 3, 3, 1); l.fillRect(Math.round(cx), Math.round(cy) - 4, 1, 3); }
        l.globalAlpha = 1;
      } else if (f.type === 'burroff') {   // its time up, a burr drops off his cloak to the ground
        const k = f.t / f.life, [ox, oy] = BURR_SPOTS[f.spot];
        l.globalAlpha = 1 - k; burrPx(X(f.x) + (f.flip ? -ox : ox), Y(f.y) + oy + k * k * 12, f.spot * 0.9 + k * 3, 0, false); l.globalAlpha = 1;
      } else if (f.type === 'burrshed') {   // its elite fell: all of its burrs wither grey and drop off him at once
        const k = f.t / f.life;
        l.globalAlpha = 1 - k;
        for (let i = 0; i < f.n; i++) { const [ox, oy] = BURR_SPOTS[(i * 3) % 8]; burrPx(X(f.x) + (f.flip ? -ox : ox) + (i % 2 ? 1 : -1) * k * 4, Y(f.y) + oy + k * k * 14, i + k * 4, 0, true); }
        l.globalAlpha = 1;
      } else if (f.type === 'burrwilt') {   // a burr in the air or on the ground withers and crumbles
        const k = f.t / f.life;
        l.globalAlpha = 1 - k; burrPx(X(f.x), Y(f.y) + k * 2, 0, 0, true, true); l.globalAlpha = 1;
      } else if (f.type === 'leafmend') {   // Подорожник: the wound starts to mend: a ring of green runs out at his feet and leaves
        // spin up and away round him
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), R = 6 + k * 12;
        l.strokeStyle = `rgba(142,224,122,${(0.7 * a).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy + 3, R, R * 0.45, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 7; i++) {
          const b = i / 7 * Math.PI * 2 + f.seed * 6 + k * 3, d = 4 + k * 10, x = Math.round(cx + Math.cos(b) * d), y = Math.round(cy - 2 + Math.sin(b) * d * 0.5 - k * 12);
          l.globalAlpha = a; l.fillStyle = '#2e6a34'; l.fillRect(x, y + 1, 2, 1); l.fillStyle = i % 2 ? '#8ee07a' : '#d8ffc8'; l.fillRect(x + (i % 2), y, 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'foxdodge') {   // Лисий хвост: the blow meets only a fading pale copy where the hero stood, and a
        // bushy orange tail sweeps over it from the side the blow came from, white at its tip, shedding tufts of fur
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 1, sd = f.side, R = 13;
        if (k < 0.4) spr(heroSprite(s), 4, cx, cy - 1, f.flip, true, 0.4 * (1 - k / 0.4));
        const head = Math.min(1, k / 0.35), fade = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45, N = 14;
        const at = q => { const th = Math.PI * (1.15 - 1.25 * q); return [Math.round(cx + sd * Math.cos(th) * R), Math.round(cy - Math.sin(th) * R * 0.8)]; };
        for (const pass of [0, 1]) for (let j = 0; j <= N; j++) {   // a dark rim first, then the fur
          const q = head - (N - j) / N * 0.65; if (q < 0) continue;
          const [x, y] = at(q), tip = j >= N - 2, r = tip ? 2 : j > N * 0.4 ? 2 : 1;
          l.globalAlpha = fade * (0.35 + 0.65 * j / N);
          l.fillStyle = pass ? (tip ? '#ffffff' : j % 3 === 0 ? '#ffb45a' : '#e8741e') : '#3a1606';
          const e = pass ? 0 : 1; l.fillRect(x - r - e, y - r - e, r * 2 + 1 + e * 2, r * 2 + 1 + e * 2);
        }
        for (let i = 0; i < 5; i++) {   // tufts drifting off behind the sweep
          const [x0, y0] = at(Math.max(0, head - 0.2 - i * 0.12)), dr = k * 9;
          l.globalAlpha = 0.85 * (1 - k); l.fillStyle = i % 2 ? '#ffd9a8' : '#ff9a3a';
          l.fillRect(Math.round(x0 - sd * dr * 0.4), Math.round(y0 - dr + i), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'soulin') {   // Фонарь душ: a soul rises off the fallen foe and arcs up into the lantern, trailing light
        const w = s.weapons.find(q => WEAPONS[q.id].kind === 'souls');
        if (w && w.lx !== undefined) {
          const tx = X(w.lx), ty = Y(w.ly), x0 = X(f.x), y0 = Y(f.y), cx = (x0 + tx) / 2 + (hash(f.seed, 3) - 0.5) * 30, cy = Math.min(y0, ty) - 22, C = w.st.burn ? SOUL_FIRE : SOUL_FL;
          const at = q => { q = Math.max(0, Math.min(1, q)); q = q * q * (3 - 2 * q); return [(1 - q) * (1 - q) * x0 + 2 * q * (1 - q) * cx + q * q * tx, (1 - q) * (1 - q) * y0 + 2 * q * (1 - q) * cy + q * q * ty]; };
          const k = f.t / f.life;
          l.globalCompositeOperation = 'lighter';
          for (let j = 5; j >= 1; j--) {   // the trail of light behind it, thinning
            const [x, y] = at(k - j * 0.05);
            l.globalAlpha = (1 - j * 0.16) * (k < 0.1 ? k / 0.1 : 1); l.fillStyle = C[j < 3 ? 2 : j < 5 ? 1 : 0];
            l.fillRect(Math.round(x) - (j < 3 ? 1 : 0), Math.round(y) - (j < 3 ? 1 : 0), j < 3 ? 2 : 1, j < 3 ? 2 : 1);
          }
          const [hx, hy] = at(k), rx = Math.round(hx), ry = Math.round(hy);
          glow(hx, hy, 7, w.st.burn ? 'rgba(90,120,255,A)' : 'rgba(150,220,255,A)', 0.5);
          l.globalAlpha = k < 0.1 ? k / 0.1 : 1; l.fillStyle = C[2]; l.fillRect(rx - 1, ry, 3, 1); l.fillRect(rx, ry - 1, 1, 3);   // the soul itself
          l.fillStyle = C[3]; l.fillRect(rx, ry, 1, 1);
          if (k > 0.85) glow(tx, ty, 8, 'rgba(220,245,255,A)', (k - 0.85) / 0.15 * 0.6);   // it reaches the lantern
          l.globalAlpha = 1; l.globalCompositeOperation = 'source-over';
        }
      } else if (f.type === 'soulburst') {   // the lantern lets its souls out: a flash and a ring of light round it
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), r = 3 + k * (8 + Math.min(8, f.n));
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 10 + Math.min(10, f.n), f.fire ? 'rgba(90,120,255,A)' : 'rgba(150,225,255,A)', 0.6 * (1 - k));
        l.strokeStyle = f.fire ? '#8fb0ff' : '#bff0ff'; l.globalAlpha = 0.7 * (1 - k); l.lineWidth = 1;
        l.beginPath(); l.ellipse(Math.round(cx) + 0.5, Math.round(cy) + 0.5, r, r * 0.75, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1; l.globalCompositeOperation = 'source-over';
      } else if (f.type === 'shardhit') {   // a shard strikes: a flash of its colour and four glints thrown off
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), C = SHARD_DOT[f.tier];
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 6, SHARD_GLOW[f.tier], 0.55 * (1 - k));
        l.globalAlpha = 1 - k; l.fillStyle = C;
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, d = 2 + k * 5; l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 1, 1); }
        l.globalAlpha = 1; l.globalCompositeOperation = 'source-over';
      } else if (f.type === 'shardburst') {   // Княжна: a felled foe's shard bursts, a bright star of its colour and a ring
        const k = f.t / f.life, cx = Math.round(X(f.x)), cy = Math.round(Y(f.y)), C = SHARD_DOT[f.tier], d = Math.round(2 + k * 4);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 9, SHARD_GLOW[f.tier], 0.7 * (1 - k));
        l.globalAlpha = 1 - k; l.fillStyle = C;
        l.fillRect(cx - d, cy, d * 2 + 1, 1); l.fillRect(cx, cy - d, 1, d * 2 + 1);
        l.fillStyle = '#ffffff'; l.fillRect(cx, cy, 1, 1);
        l.globalAlpha = 1; l.globalCompositeOperation = 'source-over';
      } else if (f.type === 'soulhit') {   // a soul flame strikes: a small pale flash, four motes thrown off
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), C = f.fire ? SOUL_FIRE : SOUL_FL;
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 7, f.fire ? 'rgba(90,120,255,A)' : 'rgba(150,225,255,A)', 0.6 * (1 - k));
        l.globalAlpha = 1 - k; l.fillStyle = C[2];
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6, d = 2 + k * 6; l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d - k * 3), 1, 1); }
        l.globalAlpha = 1; l.globalCompositeOperation = 'source-over';
      } else if (f.type === 'sapplant') {   // Гоблин-подрывник sets the charge down: a puff of dust round it and a few grit specks
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 2;
        l.fillStyle = `rgba(180,160,130,${(0.6 * (1 - k)).toFixed(2)})`;
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; l.fillRect(Math.round(cx + Math.cos(a) * (3 + k * 8)), Math.round(cy + Math.sin(a) * (1 + k * 3)), 2, 1); }
      } else if (f.type === 'sapflare') {   // the hero stepped too near a goblin's charge: its fuse flares up white with a spray of sparks
        const k = f.t / f.life, cx = X(f.x) + 1, cy = Y(f.y) - 8;
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 6 + k * 8, 'rgba(255,200,90,A)', 0.9 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2 + 0.3, v = 3 + k * 9;
          l.fillStyle = i % 2 ? '#ffffff' : '#ffb040';
          l.fillRect(Math.round(cx + Math.cos(a) * v), Math.round(cy + Math.sin(a) * v * 0.7 - k * 2), 1, 1);
        }
      } else if (f.type === 'restlessmark') {   // «Неупокоенные»: the fallen one's soul lifts off, hangs a moment, then dives back into the
        const k = f.t / f.life, cx = X(f.x), gy = Y(f.y) + 4;   // ground, and a cold crack opens where it went in
        const up = k < 0.45 ? k / 0.45 : 1 - (k - 0.45) / 0.55, sy = gy - 4 - up * 14 + (k > 0.45 ? (k - 0.45) / 0.55 * 4 : 0);
        l.globalCompositeOperation = 'lighter';
        glow(cx, sy, 6, 'rgba(150,210,255,A)', 0.5 * (1 - k * 0.5));
        glow(cx, gy, 6 + k * 6, 'rgba(110,170,255,A)', 0.35 * k);
        l.globalCompositeOperation = 'source-over';
        l.fillStyle = '#e8f6ff'; l.fillRect(Math.round(cx) - 1, Math.round(sy) - 1, 3, 3);   // the soul: a pale mote with a wavering tail
        l.fillStyle = 'rgba(160,210,255,0.8)';
        for (let i = 1; i <= 4; i++) l.fillRect(Math.round(cx + Math.sin(f.t * 14 + i) * 1.2), Math.round(sy + (k < 0.45 ? i * 2 : -i * 2)), 1, 1);
        if (k > 0.4) {   // the crack, opening
          const w = Math.round((k - 0.4) / 0.6 * 6);
          l.fillStyle = '#121620'; l.fillRect(Math.round(cx) - w, gy, w * 2 + 1, 1);
          l.fillStyle = '#9ad0ff'; l.fillRect(Math.round(cx) - Math.floor(w / 2), gy - 1, w + 1, 1);
        }
      } else if (f.type === 'restless') {   // «Неупокоенные»: grave-light seeps up round the shade climbing out, and a ring of cold mist
        const k = f.t / f.life, cx = X(f.x), gy = Y(f.y) + 4, R = (f.r || 5) * PPU;   // spreads at its feet
        l.globalCompositeOperation = 'lighter';
        glow(cx, gy - 4, R + 8, 'rgba(120,190,255,A)', 0.45 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        l.strokeStyle = `rgba(200,230,255,${(0.6 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, gy, R + k * 10, (R + k * 10) * 0.35, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 7; i++) {
          const q = (k * 1.4 + hash(f.seed, i)) % 1, x = cx + (hash(i, f.seed) - 0.5) * R * 2.2 + Math.sin(q * 7 + i) * 1.5;
          l.fillStyle = q < 0.4 ? '#eaf6ff' : '#8cc4ff'; l.globalAlpha = (1 - q) * (1 - k * 0.6);
          l.fillRect(Math.round(x), Math.round(gy - q * 22), 1, q < 0.25 ? 2 : 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'temper') {   // Калёный наконечник: the shot punches out of the foe's far side: a white-hot star, a ring
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), ux = f.ux, uy = f.uy, a0 = Math.atan2(uy, ux);   // of heat bursting forward
        l.globalCompositeOperation = 'lighter';   // and a cone of embers thrown on the way it flies, more the hotter it is
        if (k < 0.3) {
          const q = 1 - k / 0.3, r = 2 + Math.round(q * 2);
          glow(cx, cy, 7 + f.heat * 2, 'rgba(255,170,70,A)', 0.9 * q);
          l.fillStyle = '#fffbe8';
          l.fillRect(Math.round(cx) - r, Math.round(cy), r * 2 + 1, 1); l.fillRect(Math.round(cx), Math.round(cy) - r, 1, r * 2 + 1);
          l.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 3, 3);
        }
        l.globalCompositeOperation = 'source-over';   // the ring and the embers keep their own reds over any ground
        if (k < 0.6) {   // the ring: an arc opening forward
          const R = 4 + k * 22, sz = k < 0.25 ? 2 : 1; l.fillStyle = k < 0.25 ? '#ffe2a0' : '#ff8a2a'; l.globalAlpha = 1 - k / 0.6;
          for (let i = -4; i <= 4; i++) { const a = a0 + i * 0.28; l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * 0.8), sz, sz); }
        }
        for (let i = 0; i < 6 + f.heat * 3; i++) {
          const a = a0 + (hash(f.seed, i) - 0.5) * 1.4, v = 60 + hash(i, f.seed) * 70, t = f.t * (1 - k * 0.45);
          const x = cx + Math.cos(a) * v * t, y = cy + Math.sin(a) * v * t + 50 * t * t, big = k < 0.5 && i % 2 === 0;
          l.fillStyle = k < 0.3 ? '#fff0c0' : k < 0.65 ? '#ffb24a' : '#e8601e'; l.globalAlpha = 1 - k * k;
          l.fillRect(Math.round(x), Math.round(y), big ? 2 : 1, big ? 2 : 1);
          l.fillRect(Math.round(x - Math.cos(a) * 2), Math.round(y - Math.sin(a) * 2), 1, 1);
        }
        l.globalAlpha = 1; l.globalCompositeOperation = 'source-over';
      } else if (f.type === 'joltarc') {   // Искра в склянке: the spark struck: the thread it ran along crackles a moment and fades,
        const k = f.t / f.life, tx = X(f.tx), ty = Y(f.ty);   // a white star where it hit, a few sparks thrown off (more down the chain)
        joltLine(X(f.x), Y(f.y), tx, ty, f.seed, 1 - k * k, k < 0.35, Math.floor(s.t * 30));
        l.globalCompositeOperation = 'lighter';
        glow(tx, ty, 8 + f.hop * 2, 'rgba(90,255,210,A)', 0.9 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        if (k < 0.5) { const r = 1 + Math.round((1 - k / 0.5) * (1 + f.hop)); l.fillStyle = '#ffffff'; l.fillRect(Math.round(tx) - r, Math.round(ty), r * 2 + 1, 1); l.fillRect(Math.round(tx), Math.round(ty) - r, 1, r * 2 + 1); }
        for (let i = 0; i < 3 + f.hop * 2; i++) {
          const a = hash(f.seed, i) * 6.283, v = 30 + hash(i, f.seed) * 40;
          l.fillStyle = i % 2 ? '#7ff5d4' : '#ffffff'; l.globalAlpha = 1 - k;
          l.fillRect(Math.round(tx + Math.cos(a) * v * f.t), Math.round(ty + Math.sin(a) * v * f.t), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'joltfizz') {   // a spark whose foe fell before it came: it fizzles out, a few dim motes drifting up
        const k = f.t / f.life;
        for (let i = 0; i < 4; i++) {
          l.fillStyle = i % 2 ? '#3ee0b4' : '#c4fff2'; l.globalAlpha = 0.8 * (1 - k);
          l.fillRect(Math.round(X(f.x) + (hash(f.seed, i) - 0.5) * 8 * (0.4 + k)), Math.round(Y(f.y) - k * 8 - hash(i, f.seed) * 3), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'flint') {   // Огниво: steel strikes the flint on the foe: a white star, then sparks fan up and fall in arcs
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalCompositeOperation = 'lighter';
        if (k < 0.3) {
          const q = 1 - k / 0.3, r = Math.round(1 + q * 2);
          glow(cx, cy, 6, 'rgba(255,190,80,A)', 0.7 * q);
          l.fillStyle = '#fff6d0'; l.fillRect(Math.round(cx) - r, Math.round(cy), r * 2 + 1, 1); l.fillRect(Math.round(cx), Math.round(cy) - r, 1, r * 2 + 1);
        }
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (hash(f.seed, i) - 0.5) * 2.6, v = 26 + hash(i, f.seed) * 22, t = f.t;
          const x = cx + Math.cos(a) * v * t, y = cy + Math.sin(a) * v * t + 70 * t * t, vx = Math.cos(a) * v, vy = Math.sin(a) * v + 140 * t, n = Math.hypot(vx, vy) || 1;
          l.fillStyle = k < 0.35 ? '#fff0b0' : k < 0.7 ? '#ffc54a' : '#ff7a24'; l.globalAlpha = 1 - k * k;
          l.fillRect(Math.round(x), Math.round(y), 1, 1); l.fillRect(Math.round(x - vx / n * 1.6), Math.round(y - vy / n * 1.6), 1, 1);
        }
        l.globalAlpha = 1; l.globalCompositeOperation = 'source-over';
      } else if (f.type === 'melt') {   // Тающие кристаллы: the crystal runs into a puddle of its colour that soaks away
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 5, w = Math.round(2 + k * 5);
        l.globalAlpha = 0.8 * (1 - k); l.fillStyle = f.c;
        l.fillRect(cx - w, cy, w * 2 + 1, 1); l.fillRect(cx - w + 2, cy - 1, Math.max(1, w * 2 - 3), 1);
        for (let i = 0; i < 3; i++) l.fillRect(cx - 3 + i * 3, Math.round(cy - 8 + k * 7 + (i % 2) * 2), 1, 2);
        l.globalAlpha = 1;
      } else if (f.type === 'puff') {
        const k = f.t / f.life, r = f.r * PPU * (0.6 + k), up = f.smoke ? k * 12 : 0;   // smoke (a gas burst) rolls upward
        l.fillStyle = f.dark ? `rgba(180,120,255,${0.7 * (1 - k)})` : f.sand ? `rgba(232,204,150,${0.6 * (1 - k)})` : f.smoke ? `rgba(58,50,62,${0.6 * (1 - k)})` : `rgba(220,215,235,${0.45 * (1 - k)})`;   // dark: melted by the Lord's arrival
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 + f.x;
          const pr = Math.max(1, Math.round(3 * (1 - k) + 1));
          l.fillRect(Math.round(X(f.x) + Math.cos(a) * r) - pr, Math.round(Y(f.y) + Math.sin(a) * r * 0.5 - up) - pr, pr * 2, pr * 2);
        }
      } else if (f.type === 'egghatch') {   // Жаркое яйцо bursts: a hot flash, shell shards flung out, embers drifting up
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), sd = Math.floor(f.seed * 1000);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 10 + 10 * k, 'rgba(255,140,50,A)', 0.9 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 8; i++) {
          const a = hash(i, sd) * 6.283, d = (4 + 14 * hash(i + 9, sd)) * Math.sqrt(k), z = Math.sin(Math.PI * Math.min(1, k * 1.4)) * (3 + 5 * hash(i + 20, sd));
          l.globalAlpha = 1 - k * 0.7; l.fillStyle = i % 3 ? '#3e2e32' : '#62504c';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6 - z), 2, 1 + (i % 2));
        }
        for (let i = 0; i < 6; i++) { const q = (k + i / 6) % 1; l.globalAlpha = 1 - q; l.fillStyle = i % 2 ? '#ffb040' : '#ff6a20'; l.fillRect(Math.round(cx - 5 + ((i * 7) % 11)), Math.round(cy - 2 - q * 14), 1, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'blast') {   // Жаробрюх bursts: a white-hot flash, fire running out over the ground to its reach and
        // standing up in tongues there, scraps of charred hide and embers flung out (felled first, the same: only the hero is spared)
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 4, R = f.r * PPU, sd = Math.floor((f.x * 7 + f.y * 13) % 997);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy - 4, R * (0.6 + 0.5 * k), 'rgba(255,120,30,A)', 0.8 * (1 - k));
        if (k < 0.25) glow(cx, cy - 4, R * 0.5, 'rgba(255,246,200,A)', 1 - k / 0.25);
        l.globalCompositeOperation = 'source-over';
        const rr = R * Math.min(1, 0.3 + k * 2.2);   // the fire runs out to the reach in a quarter of its life and burns there
        l.globalAlpha = 0.5 * (1 - k); pxEllipse(l, cx, cy, rr, rr * 0.62, '#2a0e08'); l.globalAlpha = 1;   // the scorch under it
        l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = k < 0.3 ? '#fff0b0' : '#ff8a3a'; l.lineWidth = k < 0.3 ? 2 : 1;
        l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.62, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 14; i++) {   // tongues of flame standing up round the ring, white, then orange, then dark red
          const a = i / 14 * Math.PI * 2 + hash(i, sd) * 0.4, d = rr * (0.75 + 0.25 * hash(i + 20, sd));
          const px = Math.round(cx + Math.cos(a) * d), py = Math.round(cy + Math.sin(a) * d * 0.62), ht = Math.round((4 + 6 * hash(i + 40, sd)) * Math.sin(Math.PI * Math.min(1, k * 1.6)));
          if (ht < 1) continue;   // each a flame: wide and red at the root, thin and yellow up top, a pale tip; cooling to dark red
          const sway = Math.round(Math.sin(s.t * 18 + i) * 0.6);
          l.fillStyle = k < 0.55 ? '#e8501a' : '#7a2a1a'; l.fillRect(px - 1, py - Math.ceil(ht * 0.45), 3, Math.ceil(ht * 0.45));
          l.fillStyle = k < 0.55 ? '#ffb040' : '#c03a18'; l.fillRect(px + sway, py - ht, 1, Math.ceil(ht * 0.6));
          if (k < 0.55) { l.fillStyle = '#fff3b8'; l.fillRect(px + sway, py - ht, 1, 1); }
        }
        for (let i = 0; i < 12; i++) {   // scraps of hide and embers flung out, arcing down
          const a = hash(i + 60, sd) * Math.PI * 2, v = R * (0.5 + 0.8 * hash(i + 80, sd)), q = Math.min(1, k * 1.3);
          const px = Math.round(cx + Math.cos(a) * v * q), py = Math.round(cy - 4 + Math.sin(a) * v * q * 0.62 - Math.sin(Math.PI * q) * 14);
          l.fillStyle = i % 3 === 0 ? '#1c0e10' : i % 3 === 1 ? '#ffc54a' : '#ff7a24';
          l.fillRect(px, py, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'gasboom') {   // Гремучий газ bursts: a white-hot flash, a ball of fire rolling out to the cloud's edge, a ring of flame
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU, sd = Math.floor(f.seed * 1000);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy - 6, R * (0.7 + 0.6 * k), 'rgba(255,140,40,A)', 0.85 * (1 - k));
        if (k < 0.3) glow(cx, cy - 6, R * 0.55, 'rgba(255,248,210,A)', 1 - k / 0.3);
        l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 18; i++) {   // tongues of the fireball, white, then orange, then dark red as they cool
          const a = hash(i, sd) * 6.283, d = Math.sqrt(hash(i + 30, sd)) * R * (0.35 + 0.75 * Math.sqrt(k));
          const px = Math.round(cx + Math.cos(a) * d), py = Math.round(cy + Math.sin(a) * d * 0.7 - 4 - k * 14 * hash(i + 60, sd));
          const pr = Math.max(1, Math.round((3 + 4 * hash(i + 90, sd)) * (1 - k * 0.8)));
          l.fillStyle = k < 0.3 ? (i % 3 ? '#fff0a0' : '#ffffff') : k < 0.6 ? (i % 3 ? '#ff9a30' : '#ffd060') : (i % 2 ? '#c03a18' : '#7a2a1a');
          l.fillRect(px - pr, py - pr, pr * 2, pr * 2);
        }
        l.globalAlpha = 0.85 * (1 - k); l.strokeStyle = k < 0.4 ? '#ffd060' : '#ff7a28'; l.lineWidth = k < 0.4 ? 3 : 2;
        const rr = R * (0.6 + 0.55 * Math.sqrt(k));
        l.beginPath(); l.ellipse(cx, cy, rr, rr * CONFIG.gas.squash, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1;
      } else if (f.type === 'quake') {   // a ring of dust rolls out and pebbles jump up
        const k = Math.min(1, f.t / 0.4), cx = X(f.x), cy = Y(f.y) + 4, R = f.r * PPU;
        if (k < 1) {
          const r = R * (0.35 + 0.75 * Math.sqrt(k));
          l.globalAlpha = 0.7 * (1 - k); l.strokeStyle = f.big ? '#ffb070' : '#e6dcc8'; l.lineWidth = k < 0.4 ? 3 : 2;
          l.beginPath(); l.ellipse(cx, cy, r, r * 0.6, 0, 0, Math.PI * 2); l.stroke();
          for (let i = 0; i < 8; i++) {
            const a = i / 8 * Math.PI * 2 + f.a, d = R * 0.9 * k, z = Math.sin(Math.PI * k) * (6 + (i % 3) * 3);
            l.fillStyle = i % 2 ? '#8a7e6c' : '#c2b49a'; l.globalAlpha = 1 - k * 0.6;
            l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6 - z), 2, 2);
          }
          l.globalAlpha = 1;
        }
        if (f.t < 0.08 && opt.flash) { l.globalCompositeOperation = 'lighter'; glow(cx, cy, R * 0.8, f.big ? 'rgba(255,150,60,A)' : 'rgba(255,240,210,A)', 0.6); l.globalCompositeOperation = 'source-over'; }
      } else if (f.type === 'runeburst') {   // a rune goes off: a flash at the glyph, a flat ring rolling out, shards of light flying up
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU, c = f.gold ? [255, 205, 100] : [185, 130, 255];
        l.globalCompositeOperation = 'lighter';
        if (k < 0.35) glow(cx, cy - 2, R * (0.5 + k), `rgba(${c},A)`, 0.7 * (1 - k / 0.35));
        l.globalCompositeOperation = 'source-over';
        const r = R * (0.3 + 0.7 * Math.sqrt(k));
        l.globalAlpha = 1 - k;
        l.strokeStyle = `rgb(${c})`; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy, r, r * 0.6, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = 'rgba(255,255,255,0.8)'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, r * 0.7, r * 0.42, 0, 0, Math.PI * 2); l.stroke();
        l.fillStyle = f.gold ? '#fff2a8' : '#e2ccff';
        for (let i = 0; i < 7; i++) {   // shards of the glyph thrown up
          const a = hash(i, f.seed) * 6.283, d = R * 0.5 * Math.sqrt(k) * (0.6 + hash(i + 9, f.seed) * 0.6), z = 26 * k * (1 - k) * (0.6 + hash(i + 3, f.seed));
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6 - z), 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'wellburst') {   // a pool of dusk closes: a flash in its middle, a ring thrown out past its rim, shards of dusk
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 3, R = f.r * PPU, c = f.deep ? [236, 120, 255] : [190, 140, 255];
        l.globalCompositeOperation = 'lighter';
        if (k < 0.4) glow(cx, cy - 2, R * (0.5 + k), `rgba(${c},A)`, 0.8 * (1 - k / 0.4));
        l.globalCompositeOperation = 'source-over';
        const r = R * (0.35 + 0.8 * Math.sqrt(k));
        l.globalAlpha = 1 - k;
        l.strokeStyle = `rgb(${c})`; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy, r, r * 0.62, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = 'rgba(255,255,255,0.75)'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, r * 0.75, r * 0.46, 0, 0, Math.PI * 2); l.stroke();
        l.fillStyle = f.deep ? '#f4c8ff' : '#dcc8ff';
        for (let i = 0; i < 9; i++) {   // shards flung up and out
          const a = i / 9 * 6.283 + hash(i, f.seed) * 0.5, d = R * (0.2 + 0.9 * Math.sqrt(k)) * (0.7 + hash(i + 9, f.seed) * 0.5), z = 20 * k * (1 - k) * (0.6 + hash(i + 3, f.seed));
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.62 - z), 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'ram') {   // Песчаная ладья rams a foe: a white star where the bow struck and sand thrown the way it flies
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4, r = Math.round(3 + 5 * (1 - k));
        l.globalAlpha = 1 - k; l.fillStyle = '#ffffff';
        l.fillRect(cx - r, cy, r * 2 + 1, 1); l.fillRect(cx, cy - r, 1, r * 2 + 1);
        l.fillStyle = '#ffe9a8'; l.fillRect(cx - 1, cy - 1, 3, 3);
        l.fillStyle = '#e8cc96';
        for (let i = 0; i < 6; i++) {
          const d = (6 + i * 2.5) * k * PPU, sp = (i - 2.5) * 0.35;
          l.fillRect(Math.round(cx + (f.nx - f.ny * sp) * d), Math.round(cy + 4 + (f.ny + f.nx * sp) * d * 0.7 - 6 * k * (1 - k)), 2, 1 + (i % 2));
        }
        l.globalAlpha = 1;
      } else if (f.type === 'icebreak') {   // Тонкий лёд: the sheet gives way, shards of it jump up and fall back
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), t = f.t, R = f.rx * PPU;
        for (let i = 0; i < 12; i++) {
          const an = i / 12 * Math.PI * 2 + 0.2, v = R * (0.8 + (i % 3) * 0.3), px = Math.round(cx + Math.cos(an) * v * Math.min(t, 0.3) * 2.2), py = Math.round(cy + Math.sin(an) * v * 0.5 * Math.min(t, 0.3) * 2.2 - 60 * t + 160 * t * t);
          l.fillStyle = `rgba(42,64,108,${(0.7 * a).toFixed(3)})`; l.fillRect(px - 1, py - 1, 4, 3);
          l.fillStyle = `rgba(236,248,255,${a.toFixed(3)})`; l.fillRect(px, py, i % 2 ? 2 : 3, 1);
        }
      } else if (f.type === 'icedunk') {   // a foe falls into the water: a splash and drops
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), t = f.t, R = f.r * PPU;
        l.strokeStyle = `rgba(214,236,255,${(0.9 * a).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, R * (0.8 + k * 1.2), R * 0.35 * (0.8 + k * 1.2), 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 7; i++) {
          const an = -Math.PI / 2 + (i - 3) * 0.35, v = 40 + (i % 3) * 12;
          l.fillStyle = i % 2 ? `rgba(236,248,255,${a.toFixed(3)})` : `rgba(80,130,180,${a.toFixed(3)})`;
          l.fillRect(Math.round(cx + Math.cos(an) * v * t), Math.round(cy - 2 + Math.sin(an) * v * t + 120 * t * t), 2, 2);
        }
      } else if (f.type === 'toadtongue') {   // Жабий язык: the tongue flicks out to the spell and back, a pink glow at its tip
        const k = f.t / f.life, out = k < 0.45 ? k / 0.45 : 1 - (k - 0.45) / 0.55, cx = X(f.x), cy = Y(f.y);
        const ex = cx + (X(f.tx) - cx) * out, ey = cy + (Y(f.ty) - cy) * out, n = Math.max(1, Math.round(Math.hypot(ex - cx, ey - cy)));
        for (let i = 0; i <= n; i++) {
          const q = i / n, x = Math.round(cx + (ex - cx) * q), y = Math.round(cy + (ey - cy) * q);
          l.fillStyle = '#3a0e1c'; l.fillRect(x, y + 1, 1, 1);
          l.fillStyle = '#e8708e'; l.fillRect(x, y, 1, 1);
        }
        l.fillStyle = '#ff9ab8'; l.fillRect(Math.round(ex) - 1, Math.round(ey) - 1, 3, 2);
        if (k < 0.5) glow(ex, ey, 7, 'rgba(255,110,200,A)', 0.5 * (1 - k * 2));
      } else if (f.type === 'heronjab') {   // Цапля: the beak darts out along its line, a pale streak fading back from the tip
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y) - 4, ux = Math.cos(f.a), uy = Math.sin(f.a), L = f.len * PPU;
        const out = L * Math.min(1, k / 0.25);   // the tip runs out in the first quarter
        for (let r = 4; r < out; r++) {
          l.fillStyle = `rgba(255,236,170,${(a * (0.2 + 0.7 * r / L)).toFixed(3)})`;
          l.fillRect(Math.round(cx + ux * r), Math.round(cy + uy * r), 1, 1);
        }
        if (k < 0.45) {
          const tx = Math.round(cx + ux * out), ty = Math.round(cy + uy * out);
          l.fillStyle = `rgba(255,255,240,${(1 - k / 0.45).toFixed(3)})`; l.fillRect(tx - 1, ty, 3, 1); l.fillRect(tx, ty - 1, 1, 3);
        }
      } else if (f.type === 'rookpeck') {   // Грач на огонёк: the beak strikes the glow, black feathers fly and drift down
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), t = f.t;
        if (k < 0.3) { l.fillStyle = `rgba(255,255,240,${(1 - k / 0.3).toFixed(3)})`; l.fillRect(Math.round(cx) - 3, Math.round(cy), 7, 1); l.fillRect(Math.round(cx), Math.round(cy) - 3, 1, 7); }
        for (let i = 0; i < 8; i++) {
          const an = i / 8 * Math.PI * 2 + 0.4, v = 22 + (i % 3) * 8, sway = Math.sin(t * 9 + i * 1.7) * 3 * k;
          const px = Math.round(cx + Math.cos(an) * v * Math.min(t, 0.25) * 2 + sway), py = Math.round(cy + Math.sin(an) * v * Math.min(t, 0.25) * 1.4 + 20 * t * t);
          l.fillStyle = `rgba(200,190,220,${(0.5 * a).toFixed(3)})`; l.fillRect(px - 1, py - 1, i % 2 ? 4 : 3, 3);
          l.fillStyle = `rgba(18,12,26,${a.toFixed(3)})`; l.fillRect(px, py, i % 2 ? 3 : 2, 1);
        }
      } else if (f.type === 'misfire') {   // Осечка: the spell bursts in the caster's hand, a ring running out to its reach, shards flying, smoke left
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), R = f.r * PPU, rr = R * (0.25 + 0.75 * Math.sqrt(k));
        const col = f.hex ? '150,215,255' : '255,70,120', hot = f.hex ? '235,250,255' : '255,225,150';
        l.fillStyle = `rgba(40,24,48,${(0.45 * a).toFixed(3)})`;   // smoke where it went off
        l.beginPath(); l.ellipse(cx, cy - k * 8, 3 + k * 7, 2 + k * 5, 0, 0, Math.PI * 2); l.fill();
        l.lineWidth = 3; l.strokeStyle = `rgba(20,8,24,${(0.55 * a).toFixed(3)})`;   // the ring, dark under so it reads on snow and rye
        l.beginPath(); l.ellipse(cx, cy + 3, rr, rr * 0.55, 0, 0, Math.PI * 2); l.stroke();
        l.lineWidth = 1.5; l.strokeStyle = `rgba(${col},${(0.95 * a).toFixed(3)})`;
        l.beginPath(); l.ellipse(cx, cy + 3, rr, rr * 0.55, 0, 0, Math.PI * 2); l.stroke();
        if (k < 0.45) {   // the flash at the hand
          l.globalCompositeOperation = 'lighter';
          glow(cx, cy, 6 + 10 * (1 - k / 0.45), `rgba(${hot},A)`, 0.9 * (1 - k / 0.45));
          l.globalCompositeOperation = 'source-over';
        }
        for (let i = 0; i < 10; i++) {   // shards of the spell
          const an = i / 10 * Math.PI * 2 + 0.3, v = R * (0.9 + (i % 3) * 0.25), px = Math.round(cx + Math.cos(an) * v * Math.sqrt(k)), py = Math.round(cy + Math.sin(an) * v * 0.6 * Math.sqrt(k) + 18 * k * k);
          l.fillStyle = `rgba(20,8,24,${(0.6 * a).toFixed(3)})`; l.fillRect(px - 1, py - 1, 4, 4);
          l.fillStyle = i % 3 ? `rgba(${col},${a.toFixed(3)})` : `rgba(${hot},${a.toFixed(3)})`; l.fillRect(px, py, 2, 2);
        }
      } else if (f.type === 'pipenote') {   // Колдовская свирель: a note flies from the pipe in an arc to the foe it takes
        const k = f.t / f.life, a = 1 - k * k, px = f.x + (f.tx - f.x) * k, py = f.y + (f.ty - f.y) * k - Math.sin(k * Math.PI) * (10 + f.seed * 2);
        l.globalCompositeOperation = 'lighter'; glow(X(px), Y(py) + 2, 6, 'rgba(120,255,160,A)', 0.5 * a); l.globalCompositeOperation = 'source-over';
        l.globalAlpha = a; pipeNote(Math.round(X(px)) - 1, Math.round(Y(py)) - 2, '#e4ffd8'); l.globalAlpha = 1;
      } else if (f.type === 'thrallbite') {   // a spellbound foe bites its own: two green fangs snap shut
        const k = f.t / f.life, a = 1 - k, cx = Math.round(X(f.x)), cy = Math.round(Y(f.y)), g = Math.round(4 * (1 - k));
        l.fillStyle = `rgba(12,32,20,${(0.7 * a).toFixed(3)})`; l.fillRect(cx - 3, cy - g - 3, 7, 3); l.fillRect(cx - 3, cy + g + 1, 7, 3);
        l.fillStyle = `rgba(200,255,200,${a.toFixed(3)})`;
        for (const x of [-2, 0, 2]) { l.fillRect(cx + x, cy - g - 2, 1, 2); l.fillRect(cx + x, cy + g + 1, 1, 2); }
      } else if (f.type === 'thrallend') {   // the spell breaks: the notes fall off it as grey flakes
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y);
        for (let i = 0; i < 4; i++) {
          const px = Math.round(cx + (i - 1.5) * 4 + Math.sin(k * 6 + i) * 1.5), py = Math.round(cy + k * 10 + (i % 2) * 2);
          l.fillStyle = `rgba(24,28,24,${(0.6 * a).toFixed(3)})`; l.fillRect(px, py + 1, 2, 2);
          l.fillStyle = `rgba(160,190,160,${a.toFixed(3)})`; l.fillRect(px, py, 1, 2);
        }
      } else if (f.type === 'rickup' || f.type === 'rickhit' || f.type === 'rickgone') {   // Скирда: chaff puffs up as it stands up out of the
        // rye; a blow sends straws flying off it; the wind takes it, straws streaming off one way and fading
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), gone = f.type === 'rickgone', n = gone ? 40 : f.type === 'rickhit' ? 12 : 16;
        if (f.type === 'rickup') {
          l.fillStyle = `rgba(214,190,120,${(0.45 * a).toFixed(3)})`;
          for (let i = 0; i < 20; i++) { const b = i / 20 * Math.PI * 2; l.fillRect(Math.round(cx + Math.cos(b) * (10 + k * 18)) - 1, Math.round(cy + Math.sin(b) * (10 + k * 18) * 0.6), 2, 2); }
        }
        if (gone) { spr('rick', 0, cx + k * 30, cy - 14 - k * 6, false, false, Math.max(0, 0.9 - k * 1.6)); }
        for (let i = 0; i < n; i++) {
          const b = gone ? -0.4 + hash(i, f.seed) * 0.8 : hash(i, f.seed) * Math.PI * 2, d = (gone ? 20 + 70 * hash(i + 40, f.seed) : 8 + 18 * hash(i + 40, f.seed)) * Math.min(1, k * (gone ? 1 : 2));
          const x = Math.round(cx + (gone ? (hash(i + 60, f.seed) - 0.5) * 26 : 0) + Math.cos(b) * d), y = Math.round(cy - 4 - (gone ? hash(i + 80, f.seed) * 26 : 14) + Math.sin(b) * d * 0.6 + (gone ? 0 : k * k * 12));
          l.globalAlpha = a; l.fillStyle = HAY[2 + i % 3];
          if (i % 2) l.fillRect(x, y, 3, 1); else l.fillRect(x, y, 1, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'ricklit') {   // it goes up: a white-hot flash at its heart and a ring of fire running out over the stubble
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), R = CONFIG.rick.R * PPU * Math.min(1, k * 1.6);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy - 12, 40, 'rgba(255,200,90,A)', 0.6 * a);
        l.globalCompositeOperation = 'source-over';
        l.strokeStyle = `rgba(255,150,40,${(0.8 * a).toFixed(3)})`; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy, R, R * CONFIG.rick.squash, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 18; i++) { const b = i / 18 * Math.PI * 2; l.fillStyle = i % 2 ? '#ffd27a' : '#ff7a24'; l.globalAlpha = a; l.fillRect(Math.round(cx + Math.cos(b) * R), Math.round(cy + Math.sin(b) * R * CONFIG.rick.squash) - 3, 1, 3); }
        l.globalAlpha = 1;
      } else if (f.type === 'smanhit') {   // Снеговик: a snowball bursts: a ring of snow running out to its reach, flakes thrown up and falling back
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4, R = f.r * PPU * Math.min(1, 0.35 + k * 1.3), t = f.t;
        l.globalAlpha = 0.75 * (1 - k); l.fillStyle = '#ffffff'; l.beginPath(); l.ellipse(cx, cy, R * 0.7, R * 0.5, 0, 0, Math.PI * 2); l.fill();
        l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = '#4a6cb0'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy + 3, R, R * 0.62, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + f.seed * 6, v = (30 + 34 * hash(i, 4)) * f.r / 14, x = Math.round(cx + Math.cos(a) * v * t), y = Math.round(cy + Math.sin(a) * v * 0.6 * t - 46 * t + 150 * t * t), z = i % 3 ? 2 : 3; l.globalAlpha = Math.min(1, 2 * (1 - k)); l.fillStyle = '#3f4a72'; l.fillRect(x - 1, y + 1, z + 1, z); l.fillStyle = i % 4 ? '#ffffff' : '#b9d4f6'; l.fillRect(x, y, z, z); }
        l.globalAlpha = 1;
      } else if (f.type === 'smangrow') {   // …the ball a quarter bigger: a white ring springs off it
        const k = f.t / f.life, r = f.r * PPU, K = s.sman, cx = K ? X(K.x) : X(f.x), cy = (K ? Y(K.y) : Y(f.y)) - r * 0.8;
        l.globalAlpha = 1 - k; l.strokeStyle = '#ffffff'; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, r + 2 + 12 * k, r + 2 + 12 * k, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = '#6fb4f0'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, r + 4 + 14 * k, r + 4 + 14 * k, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1;
      } else if (f.type === 'bkhsong') {   // Бархан: all its sand down, the dune sings: rings of sound go out, the grains dance on them
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU;
        for (let j = 0; j < 4; j++) {
          const q = k * 1.5 - j * 0.14; if (q <= 0 || q >= 1) continue;
          const r = R * (1 - (1 - q) * (1 - q)), n = 90;
          l.globalAlpha = 0.9 * (1 - q); l.strokeStyle = j % 2 ? '#fff2c0' : '#ffc860'; l.lineWidth = j ? 1 : 2; l.beginPath();
          for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, w = r + Math.sin(a * 18 + f.t * 30) * 2.4 * (1 - q), x = cx + Math.cos(a) * w, y = cy + Math.sin(a) * w; if (i) l.lineTo(x, y); else l.moveTo(x, y); }
          l.stroke();
        }
        for (let i = 0; i < 70; i++) { const a = i * 2.39996 + f.seed * 6, u = R * 0.9 * Math.sqrt((i + 1) / 70), late = k * 1.5 - u / R * 0.7; if (late <= 0 || late >= 0.8) continue; const j = Math.abs(Math.sin(late * 16)) * (1 - late / 0.8); l.globalAlpha = 1 - late / 0.8; l.fillStyle = i % 3 ? '#fdf0c8' : '#ffb84a'; l.fillRect(Math.round(cx + Math.cos(a) * u), Math.round(cy + Math.sin(a) * u - j * 9), 2, 2); }
        l.globalAlpha = 1;
      } else if (f.type === 'smanup') {   // …he stands: the whirl bursts outward
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), r = f.r * PPU, t = f.t;
        l.globalAlpha = 0.8 * Math.max(0, 1 - k * 2.2); pxEllipse(l, Math.round(cx), Math.round(cy - r * 1.8), r * (1.2 + k), r * (2 + k), '#ffffff');
        l.globalAlpha = 1 - k; l.strokeStyle = '#ffffff'; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, r * (1.2 + 2.2 * k), r * (0.5 + 1.1 * k), 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 28; i++) { const a = i * 2.4 + f.seed * 6, v = 30 + 60 * hash(i, 6), x = Math.round(cx + Math.cos(a) * (r * 0.8 + v * t)), y = Math.round(cy - r * 3.4 * hash(i, 2) + Math.sin(a) * v * 0.4 * t - 30 * t + 120 * t * t); l.globalAlpha = Math.min(1, 2 * (1 - k)); l.fillStyle = i % 3 ? '#ffffff' : '#8fb8ee'; l.fillRect(x, y, i % 4 ? 2 : 3, 2); }
        l.globalAlpha = 1;
      } else if (f.type === 'drakechip') {   // Драконье яйцо: a crack runs over it: light and chips fly off
        const k = f.t / f.life, cx = X(s.hero.x), cy = Y(s.hero.y) - 27;
        l.globalCompositeOperation = 'lighter'; glow(cx, cy, 20, 'rgba(255,230,140,A)', 0.8 * (1 - k)); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 9; i++) { const vx = (hash(i, f.seed) - 0.5) * 90, vy = -20 - 50 * hash(i + 9, f.seed), t = f.t; l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#8ff4e4' : '#ffe27a'; l.fillRect(Math.round(cx + vx * t), Math.round(cy + vy * t + 110 * t * t), 2, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'drakehatch') {   // …the shell bursts: a ring of blue fire, the shards of it tumbling, gold sparks
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU * Math.min(1, 0.25 + 1.5 * k), a = Math.max(0, 1 - k * 1.3);
        l.globalCompositeOperation = 'lighter'; glow(cx, cy - 8, f.r * PPU * 0.9, 'rgba(120,240,220,A)', 0.8 * a); l.globalCompositeOperation = 'source-over';
        for (const [dr, w, c] of [[0, 3, '#3cc8e0'], [-2, 1, '#f4fffb']]) { l.globalAlpha = a; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(cx, cy, Math.max(1, R + dr), Math.max(1, (R + dr) * 0.8), 0, 0, Math.PI * 2); l.stroke(); }
        for (let i = 0; i < 14; i++) {
          const b = i / 14 * Math.PI * 2 + f.seed * 6, v = 40 + 50 * hash(i, f.seed), t = f.t, x = Math.round(cx + Math.cos(b) * v * t), y = Math.round(cy - 12 + Math.sin(b) * v * 0.6 * t - 60 * t + 170 * t * t), z = 2 + i % 3;
          l.globalAlpha = Math.min(1, 2 * (1 - k)); l.fillStyle = '#0a2c3c'; l.fillRect(x - 1, y - 1, z + 2, z + 1); l.fillStyle = i % 4 === 0 ? '#ffe27a' : i % 2 ? '#5cd0c4' : '#c6fff0'; l.fillRect(x, y, z, z - 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'drakesip') {   // …it drinks up a fire: the flame streams off the ground up to its jaws
        const k = f.t / f.life, x0 = X(f.x), y0 = Y(f.y), D = s.drake, x1 = D ? X(D.x) + D.face * 12 : x0, y1 = D ? Y(D.y) - CONFIG.drake.up * PPU : y0 - 30;
        for (let i = 0; i < 12; i++) { const p = Math.max(0, Math.min(1, k * 1.7 - i * 0.06)), x = x0 + (x1 - x0) * p + Math.sin(p * 8 + i) * 3 * (1 - p), y = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * 8; if (p >= 1) continue; l.globalAlpha = 0.95; l.fillStyle = i % 3 === 0 ? '#fff2b0' : i % 3 === 1 ? '#ffb040' : '#ff7a24'; l.fillRect(Math.round(x), Math.round(y), 2, 2); }
        l.globalAlpha = 0.5 * (1 - k); pxEllipse(l, Math.round(x0), Math.round(y0), 8, 4, '#1a1216');
        l.globalAlpha = 1;
      } else if (f.type === 'samfuel') {   // Самовар: a cone goes down the pipe: sparks shoot up out of it
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 52;
        l.globalCompositeOperation = 'lighter'; glow(cx, cy + 2, 14, 'rgba(255,170,60,A)', 0.7 * (1 - k)); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 12; i++) { const v = 30 + 50 * hash(i, f.seed), t = f.t, x = cx + (hash(i + 20, f.seed) - 0.5) * 60 * t, y = cy - v * t + 60 * t * t; l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#ffb040' : '#fff0b0'; l.fillRect(Math.round(x), Math.round(y), 1, i % 2 ? 2 : 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'samcup') {   // …he drinks: a warm ring runs out round him
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = 8 + k * 26;
        l.globalCompositeOperation = 'lighter'; glow(cx, cy - 4, 26, 'rgba(255,190,90,A)', 0.55 * (1 - k)); l.globalCompositeOperation = 'source-over';
        l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = '#ffe0a0'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy + 6, R, R * 0.6, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1;
      } else if (f.type === 'rickland') {   // a burning tuft falls: a little burst of fire where it lands
        const k = f.t / f.life, a = 1 - k, cx = Math.round(X(f.x)), cy = Math.round(Y(f.y));
        l.globalAlpha = a;
        for (let i = 0; i < 6; i++) { const b = i / 6 * Math.PI * 2 + 0.3, d = 2 + k * 7; l.fillStyle = i % 2 ? '#ffc04a' : '#ff7a24'; l.fillRect(Math.round(cx + Math.cos(b) * d), Math.round(cy - 3 + Math.sin(b) * d * 0.6 - k * 3), 1, 2); }
        l.fillStyle = '#fff0b0'; if (k < 0.4) l.fillRect(cx - 1, cy - 4, 2, 2);
        l.globalAlpha = 1;
      } else if (f.type === 'dwup') {   // Сухостой: mist curls away from its foot as it comes out of it
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y);
        for (let i = 0; i < 10; i++) {
          const b = i / 10 * Math.PI * 2 + f.seed * 6, d = 6 + k * 18 + 4 * hash(i, f.seed), z = Math.round(2 + k * 4);
          l.globalAlpha = 0.45 * a; l.fillStyle = i % 2 ? '#c8ccd4' : '#9aa0ac';
          l.fillRect(Math.round(cx + Math.cos(b) * d) - z, Math.round(cy - 4 + Math.sin(b) * d * 0.45 - k * 8) - 1, z * 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'dwhit') {   // a blow bites into it: pale chips spring out of the notch and fall
        const k = f.t / f.life, cx = X(f.x) + 3, cy = Y(f.y) - 16;
        for (let i = 0; i < 8; i++) {
          const b = -Math.PI * (0.1 + 0.8 * hash(i, f.seed)) + (i % 2 ? 0 : Math.PI * 0.2), d = (4 + 12 * hash(i + 9, f.seed)) * Math.min(1, k * 3);
          l.globalAlpha = Math.max(0, 1 - k * 1.4); l.fillStyle = i % 3 ? '#d8b680' : '#f2dcae';
          l.fillRect(Math.round(cx + Math.cos(b) * d), Math.round(cy + Math.sin(b) * d + k * k * 22), i % 3 ? 1 : 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'dwfall') {   // it comes down: dust bursts up all along the trunk and twigs jump off it
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), L = CONFIG.deadwood.len * PPU;
        for (let i = 0; i < 9; i++) {
          const t = (0.1 + i / 9) * L, z = Math.round(3 + k * 7 + 2 * hash(i, f.seed)), x = Math.round(cx + f.dx * t), y = Math.round(cy + f.dy * t - k * (6 + 6 * hash(i + 3, f.seed)));
          l.globalAlpha = 0.5 * a; l.fillStyle = i % 2 ? '#8a7e6a' : '#a89c84'; l.fillRect(x - z, y - z + 2, z * 2, z * 2 - 2);
        }
        for (let i = 0; i < 12; i++) {
          const t = hash(i + 30, f.seed) * L, side = i % 2 ? 1 : -1, d = (4 + 10 * hash(i + 50, f.seed)) * Math.min(1, k * 2.5);
          l.globalAlpha = Math.max(0, 1 - k * 1.6); l.fillStyle = i % 3 ? '#4e463a' : '#9e937c';
          l.fillRect(Math.round(cx + f.dx * t + f.dy * side * d), Math.round(cy + f.dy * t - f.dx * side * d - d * 0.6 + k * k * 10), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'rickout') {   // it falls in: a burst of sparks, then smoke rolling up off the heap
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y);
        for (let i = 0; i < 16; i++) {
          const b = -Math.PI * (0.15 + 0.7 * hash(i, f.seed)), d = (10 + 26 * hash(i + 20, f.seed)) * Math.min(1, k * 2.5);
          l.globalAlpha = Math.max(0, 1 - k * 2); l.fillStyle = i % 2 ? '#ffd27a' : '#ff7a24';
          l.fillRect(Math.round(cx + Math.cos(b) * d), Math.round(cy - 8 + Math.sin(b) * d + k * k * 30), 1, 1);
        }
        for (let i = 0; i < 6; i++) {
          const q = Math.min(1, k * 1.2 + i * 0.05), z = Math.round(3 + q * 7), x = Math.round(cx - 8 + i * 3.5 + q * 6), y = Math.round(cy - 6 - q * (20 + i * 5));
          l.globalAlpha = 0.4 * a; l.fillStyle = i % 2 ? '#3a3430' : '#5a524c'; l.fillRect(x - z, y - z, z * 2, z * 2 - 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'augerbite') {   // Гномий бурав bites in: grey chips kicked back out the way it came, and a dull ring
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), nx = -f.dy, ny = f.dx;
        l.strokeStyle = `rgba(${f.gold ? '190,230,255' : '220,215,200'},${(0.7 * a).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath(); l.arc(Math.round(cx) + 0.5, Math.round(cy) + 0.5, 2 + k * 5, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 5; i++) {
          const side = (hash(i, f.seed) - 0.5) * 1.6, d = (3 + 9 * hash(i + 20, f.seed)) * Math.min(1, k * 2.2);
          l.fillStyle = i % 2 ? `rgba(150,140,125,${a.toFixed(3)})` : `rgba(215,200,170,${a.toFixed(3)})`;
          l.fillRect(Math.round(cx + (f.dx + nx * side) * d), Math.round(cy + (f.dy + ny * side) * d + k * k * 5), 1, 1);
        }
      } else if (f.type === 'augerburst') {   // the auger bursts out through a felled foe: a flash, and a fan of sparks and chips
        // thrown on along its way, hotter for the spin it had
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), nx = -f.dy, ny = f.dx;
        const hot = f.gold ? '190,235,255' : f.k > 0.5 ? '255,236,150' : '255,170,80';
        l.globalCompositeOperation = 'lighter'; glow(cx, cy, 6 + 6 * f.k + 4 * k, `rgba(${hot},A)`, 0.8 * a); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 8; i++) {
          const side = (hash(i, f.seed) - 0.5) * 1.3, d = (4 + 14 * hash(i + 30, f.seed)) * Math.min(1, k * 1.8);
          l.fillStyle = `rgba(${i % 3 === 2 ? '200,190,170' : hot},${a.toFixed(3)})`;
          const x = Math.round(cx + (f.dx + nx * side) * d), y = Math.round(cy + (f.dy + ny * side) * d + k * k * 4);
          l.fillRect(x, y, i % 3 === 2 ? 1 : 2, 1);
        }
      } else if (f.type === 'tumbleburst') {   // Перекати-поле falls apart: a puff of dust and chaff, a ring of dust running out over the
        // ground, and stems and thorns flying out to its reach and dropping
        const k = f.t / f.life, a = 1 - k, R = f.r * PPU, cx = X(f.x), cy = Y(f.y), n = 14 + Math.min(26, f.n * 3), C = f.gold ? TUMBLE_PALE : TUMBLE_C;
        const dust = f.gold ? '255,226,160' : '196,176,140';
        for (let i = 0; i < 7; i++) {
          const b = hash(i + 80, f.seed) * Math.PI * 2, d = R * 0.45 * Math.min(1, k * 2.5), z = Math.round(2 + R * 0.1 * (1 - k * 0.5));
          l.fillStyle = `rgba(${dust},${(0.4 * a).toFixed(3)})`;
          l.fillRect(Math.round(cx + Math.cos(b) * d) - z, Math.round(cy - R * 0.25 + Math.sin(b) * d * 0.7) - z, z * 2, z * 2 - 1);
        }
        l.fillStyle = `rgba(${dust},${(0.55 * a).toFixed(3)})`;
        for (let i = 0; i < 24; i++) { const b = i / 24 * Math.PI * 2; l.fillRect(Math.round(cx + Math.cos(b) * R * k) - 1, Math.round(cy + Math.sin(b) * R * k * 0.7), 2, 2); }
        for (let i = 0; i < n; i++) {
          const b = hash(i, f.seed) * Math.PI * 2, d = R * (0.3 + 0.9 * hash(i + 40, f.seed)) * Math.min(1, k * 1.8);
          const x = Math.round(cx + Math.cos(b) * d), y = Math.round(cy - R * 0.35 + Math.sin(b) * d * 0.8 + k * k * 10);
          l.globalAlpha = a; l.fillStyle = C[0];
          if (i % 2) { l.fillRect(x, y + 1, 3, 1); l.fillStyle = C[2 + i % 3 % 2]; l.fillRect(x, y, 3, 1); }
          else { l.fillRect(x + 1, y, 1, 3); l.fillStyle = C[2 + i % 3 % 2]; l.fillRect(x, y, 1, 3); }
        }
        l.globalAlpha = 1;
      } else if (f.type === 'mothlight') {   // Огнёвка catches fire: a puff of flame where it touched, sparks jumping up
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y);
        l.globalCompositeOperation = 'lighter'; glow(cx, cy, 5 + 8 * k, 'rgba(255,200,90,A)', 0.9 * a); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 6; i++) {
          const an = -Math.PI / 2 + (i - 2.5) * 0.45, v = 6 + 10 * k + (i % 2) * 3;
          l.fillStyle = i % 2 ? `rgba(255,243,184,${a.toFixed(3)})` : `rgba(255,140,40,${a.toFixed(3)})`;
          l.fillRect(Math.round(cx + Math.cos(an) * v), Math.round(cy + Math.sin(an) * v), 1, 2);
        }
      } else if (f.type === 'mothfire') {   // Огнёвка bursts: a white flash, a ring of fire running out to its reach, burning
        // scraps of wing fluttering off and down, a wisp of smoke (felled first, the same: only the hero is spared)
        const k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y) + 2, R = f.r * PPU, rr = R * (0.3 + 0.7 * Math.sqrt(k)), sd = Math.floor((f.x * 7 + f.y * 13) % 997);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy - 3, R * (0.5 + 0.4 * k), 'rgba(255,130,40,A)', 0.75 * a);
        if (k < 0.3) glow(cx, cy - 3, R * 0.45, 'rgba(255,246,210,A)', 1 - k / 0.3);
        l.globalCompositeOperation = 'source-over';
        l.globalAlpha = 0.4 * a; pxEllipse(l, cx, cy, rr, rr * 0.6, '#2a0e08'); l.globalAlpha = 1;   // the scorch under it
        l.lineWidth = 3; l.strokeStyle = `rgba(42,12,6,${(0.5 * a).toFixed(3)})`;
        l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.6, 0, 0, Math.PI * 2); l.stroke();
        l.lineWidth = k < 0.3 ? 2 : 1; l.strokeStyle = k < 0.3 ? `rgba(255,240,176,${a.toFixed(3)})` : `rgba(255,138,58,${a.toFixed(3)})`;
        l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.6, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 8; i++) {   // burning scraps of wing, flung out, then fluttering down
          const an = i / 8 * Math.PI * 2 + hash(i, sd) * 0.6, v = R * (0.5 + 0.6 * hash(i + 10, sd));
          const px = Math.round(cx + Math.cos(an) * v * Math.sqrt(k) + Math.sin(s.t * 12 + i) * 1.5), py = Math.round(cy - 4 + Math.sin(an) * v * 0.6 * Math.sqrt(k) + 14 * k * k);
          l.fillStyle = `rgba(42,12,6,${(0.6 * a).toFixed(3)})`; l.fillRect(px - 1, py - 1, 3, 3);
          l.fillStyle = k < 0.5 ? (i % 2 ? '#ffc54a' : '#ff7a24') : (i % 2 ? '#c03a18' : '#6a4c40'); l.globalAlpha = a; l.fillRect(px, py, 2, 1); l.globalAlpha = 1;
        }
        if (k > 0.3) { l.fillStyle = `rgba(60,44,48,${(0.5 * a).toFixed(3)})`; l.beginPath(); l.ellipse(cx, cy - 6 - k * 8, 2 + k * 4, 1.5 + k * 3, 0, 0, Math.PI * 2); l.fill(); }
      } else if (f.type === 'shadehold') {   // Долгая тень: the shadow takes hold of a walker's feet, a dark ring closing on them
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 2, r = 10 * (1 - k) + 3;
        l.strokeStyle = `rgba(150,100,230,${(0.8 * (1 - k)).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, r, r * 0.4, 0, 0, Math.PI * 2); l.stroke();
        l.fillStyle = `rgba(26,14,38,${(0.6 * (1 - k)).toFixed(3)})`;
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + k * 2; l.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.4) - 1, 2, 2); }
      } else if (f.type === 'bankpuff') {   // Сугробы: a shot buried in the snow throws up a puff of it, the flakes falling back
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4, t = k * f.life;
        l.fillStyle = `rgba(63,74,114,${(0.85 * (1 - k)).toFixed(3)})`;   // the hole it left in the snow
        l.beginPath(); l.ellipse(cx, cy + 3, 3 + k * 2, 1.5 + k, 0, 0, Math.PI * 2); l.fill();
        l.beginPath(); l.ellipse(cx, cy - 2 - k * 6, 4 + k * 8, 3 + k * 6, 0, 0, Math.PI * 2);   // the white burst where it sank, rimmed so it reads on the bank
        l.fillStyle = `rgba(250,252,255,${(0.85 * (1 - k)).toFixed(3)})`; l.fill();
        l.strokeStyle = `rgba(63,74,114,${(0.7 * (1 - k)).toFixed(3)})`; l.lineWidth = 1; l.stroke();
        for (let i = 0; i < 11; i++) {
          const a = -Math.PI / 2 + (i - 5) * 0.3, v = 18 + (i % 3) * 9;
          l.fillStyle = i % 2 ? `rgba(255,255,255,${(1 - k).toFixed(3)})` : `rgba(80,94,140,${(1 - k).toFixed(3)})`;
          const sz = i % 4 === 0 ? 3 : 2;
          l.fillRect(Math.round(cx + Math.cos(a) * v * t), Math.round(cy + Math.sin(a) * v * t + 70 * t * t), sz, sz);
        }
      } else if (f.type === 'furrowring') {   // Обережная борозда: the ring the furrow closed flares gold and burns out, sparks going up its rim
        const k = f.t / f.life, a = 1 - k;
        l.beginPath(); l.moveTo(X(f.pts[0].x), Y(f.pts[0].y));
        for (let i = 1; i < f.pts.length; i++) l.lineTo(X(f.pts[i].x), Y(f.pts[i].y));
        l.closePath();
        l.globalCompositeOperation = 'lighter';
        l.fillStyle = `rgba(255,190,90,${(0.32 * a * a).toFixed(3)})`; l.fill();
        l.lineJoin = 'round';
        l.strokeStyle = `rgba(255,150,50,${(0.85 * a).toFixed(3)})`; l.lineWidth = 4; l.stroke();
        l.strokeStyle = `rgba(255,244,200,${(0.95 * a).toFixed(3)})`; l.lineWidth = 1; l.stroke();
        l.lineJoin = 'miter'; l.lineWidth = 1;
        const step = Math.max(1, Math.floor(f.pts.length / 16));
        for (let i = 0; i < f.pts.length; i += step) {   // flames licking up off the rim
          const q = f.pts[i], hgt = Math.round((6 + 10 * hash(i, 7)) * Math.min(1, k * 4) * a);
          l.fillStyle = `rgba(255,${180 + Math.round(60 * hash(i, 3))},110,${(0.8 * a).toFixed(3)})`;
          l.fillRect(Math.round(X(q.x)), Math.round(Y(q.y)) - hgt, 1, hgt);
        }
        l.globalCompositeOperation = 'source-over';
      } else if (f.type === 'furrowhit') {   // a foe inside the ring: a tongue of gold fire licks up him
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 10, 'rgba(255,170,70,A)', 0.7 * (1 - k));
        l.fillStyle = `rgba(255,226,150,${(0.9 * (1 - k)).toFixed(3)})`;
        for (let i = 0; i < 3; i++) l.fillRect(Math.round(cx - 3 + i * 3), Math.round(cy + 4 - k * 16 - i * 2), 1, 3);
        l.globalCompositeOperation = 'source-over';
      } else if (f.type === 'ploughdust') {   // the plough's time is up: it fades upward as pale dust drifts off it
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        spr('plough', 0, cx, cy - 10 - Math.round(k * 6), Math.cos(f.a) < 0, false, 0.85 * (1 - k));
        l.fillStyle = `rgba(206,222,255,${(0.7 * (1 - k)).toFixed(3)})`;
        for (let i = 0; i < 10; i++) l.fillRect(Math.round(cx - 13 + hash(i, 5) * 26), Math.round(cy - 4 - hash(i, 9) * 18 - k * 14), 1, 1);
      } else if (f.type === 'sailwreck') {   // the sail tears and the yacht falls to planks: boards tumble out, a strip of cloth flutters off
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), back = Math.cos(f.a) < 0 ? 1 : -1;
        l.globalAlpha = Math.min(1, 2.2 * (1 - k));
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI / 2 + (hash(i, f.seed) - 0.5) * 2.6, v = 26 + hash(i + 9, f.seed) * 40, t = Math.min(k, 0.75) * f.life;
          const x = cx + Math.cos(a) * v * t, y = cy - 4 + Math.sin(a) * v * t + 70 * t * t, long = i % 3 !== 0;
          l.fillStyle = i % 2 ? '#824c25' : '#b5783c';
          if (long) l.fillRect(Math.round(x) - 3, Math.round(y), 7, 2); else l.fillRect(Math.round(x), Math.round(y) - 3, 2, 6);
        }
        const cxk = cx + back * 30 * k, cyk = cy - 26 - 10 * k + Math.sin(k * 12) * 3;   // the torn sail blown off behind
        l.fillStyle = '#e4cfa6'; l.fillRect(Math.round(cxk) - 4, Math.round(cyk), 8, 5); l.fillRect(Math.round(cxk) - 2 + Math.round(Math.sin(k * 20)), Math.round(cyk) + 5, 5, 2);
        l.fillStyle = '#9a3424'; l.fillRect(Math.round(cxk) - 4, Math.round(cyk) + 2, 8, 1);
        l.globalAlpha = 1;
      } else if (f.type === 'watchflare' || f.type === 'watchout') {   // Сторожевой костёр held: a pillar of light goes up and a ring of
        // fire runs out to where it burns the dead; trampled out: a puff of ash and grey smoke
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        if (f.type === 'watchflare') {
          l.globalCompositeOperation = 'lighter';
          glow(cx, cy - 10, 40, 'rgba(255,170,70,A)', 0.9 * (1 - k));
          const pw = Math.round(10 * (1 - k)) + 2;   // the pillar
          l.fillStyle = `rgba(255,210,120,${(0.55 * (1 - k)).toFixed(2)})`; l.fillRect(Math.round(cx - pw / 2), 0, pw, Math.round(cy - 4));
          l.fillStyle = `rgba(255,250,220,${(0.7 * (1 - k)).toFixed(2)})`; l.fillRect(Math.round(cx - pw / 4), 0, Math.max(1, Math.round(pw / 2)), Math.round(cy - 4));
          l.globalCompositeOperation = 'source-over';
          const R = f.r * PPU * Math.min(1, k * 2.5);
          l.strokeStyle = `rgba(255,150,50,${(0.9 * (1 - k)).toFixed(2)})`; l.lineWidth = 3; l.beginPath(); l.ellipse(cx, cy, R, R * 0.8, 0, 0, Math.PI * 2); l.stroke();
          l.strokeStyle = `rgba(255,230,150,${(0.9 * (1 - k)).toFixed(2)})`; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, R, R * 0.8, 0, 0, Math.PI * 2); l.stroke();
          for (let i = 0; i < 18; i++) {   // embers thrown out with the ring
            const a = i / 18 * Math.PI * 2 + f.seed * 6, d = R * (0.7 + 0.3 * ((i * 7) % 5) / 5);
            l.fillStyle = i % 3 ? '#ffc54a' : '#ff7a24'; l.globalAlpha = 1 - k;
            l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.8 - k * 10), 2, 2);
          }
          l.globalAlpha = 1;
        } else {
          for (let i = 0; i < 10; i++) {
            const a = i / 10 * Math.PI * 2 + f.seed * 5, d = 4 + k * 16;
            l.fillStyle = `rgba(${i % 2 ? '90,90,100' : '150,140,130'},${(0.7 * (1 - k)).toFixed(2)})`;
            l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy - 4 + Math.sin(a) * d * 0.5 - k * 12), 3, 2);
          }
        }
      } else if (f.type === 'fairyburst') {   // a woken ring: a flash in its middle and a ring of spores blown out past it
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU * Math.sqrt(k);
        l.globalCompositeOperation = 'lighter';
        if (k < 0.35) glow(cx, cy - 2, 30, 'rgba(170,255,190,A)', 0.8 * (1 - k / 0.35));
        l.globalCompositeOperation = 'source-over';
        l.globalAlpha = 1 - k;
        l.strokeStyle = 'rgba(200,255,210,0.9)'; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy, R, R * 0.62, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 24; i++) {   // spores riding the ring out
          const a = i / 24 * 6.283 + hash(i, Math.floor(f.seed * 1e4)) * 0.3, d = R * (0.85 + hash(i + 3, 7) * 0.3);
          l.fillStyle = i % 3 ? '#e8ffe0' : '#9af0b0';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.62 - 6 * k), 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'trophy') {   // Охотничий азарт: the felled elite's fang flies to the hero, then a gold-red ring bursts round him
        const H = CONFIG.omen.hunt, h = s.hero, hx = X(h.x), hy = Y(h.y) - 6;
        if (f.t < H.fly) {
          const q = f.t / H.fly, e = q * q * (3 - 2 * q), sx = X(f.x), sy = Y(f.y);
          const x = sx + (hx - sx) * e, y = sy + (hy - sy) * e - Math.sin(Math.PI * e) * 26;
          for (let j = 1; j <= 4; j++) {   // a trail of embers behind it
            const qe = Math.max(0, q - j * 0.05), ee = qe * qe * (3 - 2 * qe);
            l.fillStyle = j % 2 ? '#ffd54a' : '#ff7a3c'; l.globalAlpha = 0.8 - j * 0.15;
            l.fillRect(Math.round(sx + (hx - sx) * ee), Math.round(sy + (hy - sy) * ee - Math.sin(Math.PI * ee) * 26), 1, 1);
          }
          l.globalAlpha = 1;
          l.globalCompositeOperation = 'lighter'; glow(x, y, 13, f.full ? 'rgba(200,200,200,A)' : 'rgba(255,170,60,A)', 0.8); l.globalCompositeOperation = 'source-over';
          spr('trophyFang', 0, x, y, false, false, f.full ? 0.6 : 1);
        } else {
          const k = (f.t - H.fly) / (f.life - H.fly), R = 8 + 16 * Math.sqrt(k);
          if (!f.full) { l.globalCompositeOperation = 'lighter'; glow(hx, hy, 14 + 8 * k, 'rgba(255,140,50,A)', 0.6 * (1 - k)); l.globalCompositeOperation = 'source-over'; }
          l.globalAlpha = 1 - k; l.strokeStyle = f.full ? '#c8c8c8' : '#ffd54a'; l.lineWidth = 1;
          l.beginPath(); l.ellipse(hx, hy + 6, R, R * 0.55, 0, 0, Math.PI * 2); l.stroke();
          if (!f.full) {   // the damage the trophies give now, rising over his head
            l.globalAlpha = Math.min(1, (1 - k) * 1.6);
            digits(hx, hy - 16 - Math.round(8 * k), '+' + Math.round(Math.min(f.n, H.cap) * H.step * 100) + '%', '#ffd54a');
            l.globalAlpha = 1 - k;
          }
          if (!f.full) for (let i = 0; i < 8; i++) {   // sparks thrown up off him
            const a = i / 8 * 6.283 + f.n, d = R * 0.8;
            l.fillStyle = i % 2 ? '#ff7a3c' : '#ffe680';
            l.fillRect(Math.round(hx + Math.cos(a) * d), Math.round(hy + 6 + Math.sin(a) * d * 0.55 - 10 * k), 1, 2);
          }
          l.globalAlpha = 1;
        }
      } else if (f.type === 'poiseup' || f.type === 'poisebreak') {   // Без царапины: the new spark flashes (all lit: a gold ring runs out);
        // a wound: the lit sparks fly off the ring as glassy shards and a pale ring bursts at his feet
        const P = CONFIG.omen.poise, k = f.t / f.life, hx = X(s.hero.x), hy = Y(s.hero.y);
        if (f.type === 'poiseup') {
          const [x, y] = poiseAt(f.n - 1, P.cap), cx = Math.round(hx + x), cy = Math.round(hy + y), r = 1 + Math.round(4 * Math.sqrt(k));
          l.globalCompositeOperation = 'lighter'; glow(cx, cy, 7, 'rgba(255,220,130,A)', 0.8 * (1 - k)); l.globalCompositeOperation = 'source-over';
          l.globalAlpha = 1 - k; l.fillStyle = '#fff6d0';
          l.fillRect(cx - r, cy, r * 2 + 1, 1); l.fillRect(cx, cy - r, 1, r * 2 + 1);
          if (f.full) { l.strokeStyle = `rgba(255,214,110,${(0.9 * (1 - k)).toFixed(2)})`; l.lineWidth = 1; l.beginPath(); l.ellipse(hx, hy + POISE_Y, POISE_RX + k * 16, POISE_RY + k * 6, 0, 0, Math.PI * 2); l.stroke(); }
          l.globalAlpha = 1;
        } else {
          l.globalCompositeOperation = 'lighter'; glow(hx, hy + POISE_Y, 24, 'rgba(220,235,255,A)', 0.5 * (1 - k)); l.globalCompositeOperation = 'source-over';
          l.strokeStyle = `rgba(235,244,255,${(0.9 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
          l.beginPath(); l.ellipse(hx, hy + POISE_Y, POISE_RX + k * 12, POISE_RY + k * 5, 0, 0, Math.PI * 2); l.stroke();
          for (let i = 0; i < f.n; i++) {   // each lit spark flies off outward as a glassy shard, arcs up and falls
            const [x, y] = poiseAt(i, P.cap), q = ((f.seed * (i + 3) * 7) % 13) / 13, dx = x / POISE_RX, dy = (y - POISE_Y) / POISE_RY;
            const out = (14 + 14 * q) * Math.sqrt(k), px = Math.round(hx + x + dx * out), py = Math.round(hy + y + dy * out * 0.5 - 16 * k + 26 * k * k);
            l.globalAlpha = Math.min(1, 1.6 * (1 - k)); l.fillStyle = 'rgba(20,12,30,0.5)'; l.fillRect(px - 1, py + 1, 3, 1);
            l.fillStyle = i % 2 ? '#ffcf4a' : '#e6f2ff';
            if (k < 0.5) { l.fillRect(px - 1, py - 1, 2, 2); l.fillStyle = '#ffffff'; l.fillRect(px - 1, py - 1, 1, 1); } else l.fillRect(px, py, 1 + (i % 2), 1);
          }
          l.globalAlpha = 1;
        }
      } else if (f.type === 'kit') {   // Походный мешок: the pack pops up over the hero's head in a warm glow, motes spilling out
        const k = f.t / f.life, hx = Math.round(X(s.hero.x)), iy = Math.round(Y(s.hero.y)) - 30 - Math.round(Math.min(1, k * 4) * 6), a = Math.min(1, k * 6, (1 - k) * 3);
        l.globalCompositeOperation = 'lighter'; glow(hx, iy, 16, 'rgba(255,200,110,A)', 0.5 * a); l.globalCompositeOperation = 'source-over';
        spr('iPack', 0, hx, iy, false, k < 0.06, a);
        for (let i = 0; i < 6; i++) {   // a few bright motes jump out of it
          const an = -Math.PI / 2 + (i - 2.5) * 0.45, d = 6 + k * 18;
          l.globalAlpha = a; l.fillStyle = i % 2 ? '#ffe48a' : '#ffffff';
          l.fillRect(Math.round(hx + Math.cos(an) * d), Math.round(iy - 4 + Math.sin(an) * d + k * k * 10), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'forge') {   // Кузня: as the run opens the hero's weapon rings over his head under a blow per level it was forged up:
        // each blow flashes it white, throws a spray of sparks and lights one more gold pip under it; then it rises and fades
        const F = FORGE_FX, hx = Math.round(X(s.hero.x)), k = Math.max(0, (f.t - F.t0 - F.hit * f.n - F.hold) / (f.life - F.t0 - F.hit * f.n - F.hold));
        const iy = Math.round(Y(s.hero.y)) - 34 - Math.round(10 * k * k), a = Math.min(1, f.t / F.t0, 1 - k);
        const hits = Math.max(0, Math.min(f.n, Math.floor((f.t - F.t0) / F.hit) + 1)), last = F.t0 + F.hit * (hits - 1), since = hits ? f.t - last : 9;
        l.globalCompositeOperation = 'lighter'; glow(hx, iy, 14 + (since < 0.2 ? 6 * (1 - since / 0.2) : 0), 'rgba(255,150,60,A)', 0.55 * a); l.globalCompositeOperation = 'source-over';
        spr(f.icon, 0, hx, iy, false, since < 0.07, a);
        const lit = f.lv - f.n + hits, px0 = hx - Math.round((f.lv * 3 - 1) / 2);
        for (let i = 0; i < f.lv; i++) {   // the weapon's level as pips, the forged ones lighting blow by blow
          const on = i < lit, fresh = on && i === lit - 1 && hits && since < 0.25;
          l.globalAlpha = a; l.fillStyle = 'rgba(20,12,30,0.7)'; l.fillRect(px0 + i * 3 - 1, iy + 9, 4, 4);
          l.fillStyle = fresh ? '#ffffff' : on ? '#ffd54a' : '#5a4a3a'; l.fillRect(px0 + i * 3, iy + 10, 2, 2);
        }
        for (let b = 0; b < hits; b++) {   // the sparks of each blow, arcing out and falling
          const q = f.t - F.t0 - F.hit * b;
          if (q >= F.spark) continue;
          const fade = 1 - q / F.spark;
          if (q < 0.18) { l.globalAlpha = (1 - q / 0.18) * a; l.strokeStyle = '#ffe08a'; l.lineWidth = 1; l.beginPath(); l.ellipse(hx, iy, 8 + q * 70, 5 + q * 40, 0, 0, Math.PI * 2); l.stroke(); }
          for (let j = 0; j < 12; j++) {
            const an = j / 12 * 6.283 + b * 0.9 + 0.3, v = 42 + ((j * 7 + b * 3) % 5) * 12;
            const x = Math.round(hx + Math.cos(an) * v * q), y = Math.round(iy + Math.sin(an) * v * q * 0.75 + 120 * q * q), big = q < 0.22;
            l.globalAlpha = Math.min(1, fade * 2) * a;
            l.fillStyle = 'rgba(40,16,8,0.6)'; l.fillRect(x, y + (big ? 2 : 1), big ? 2 : 1, 1);
            l.fillStyle = j % 3 ? '#ffb43c' : '#fff3b8'; l.fillRect(x, y, big ? 2 : 1, big ? 2 : 1 + (j % 2));
          }
        }
        // the hammer: held up beside the weapon, it comes down on it at each blow and springs back, then fades with it
        const gap = F.t0 + F.hit * (f.n - 1) + 0.2;
        if (f.t < gap) {
          const b = Math.max(0, Math.min(f.n - 1, Math.ceil((f.t - F.t0) / F.hit - 0.4))), rel = f.t - F.t0 - F.hit * b;
          const UP = -1.95, HIT = -3.14, A = rel < -0.12 ? UP : rel < 0 ? UP + (HIT - UP) * Math.pow(1 + rel / 0.12, 2) : HIT + (UP - HIT) * Math.min(1, rel / 0.2) * 0.6;
          const px = hx + 18, py = iy + 3, cx = Math.cos(A), cy = Math.sin(A), ha = a * Math.min(1, (gap - f.t) / 0.12);
          l.globalAlpha = ha;
          for (let i = 0; i <= 10; i += 0.5) { l.fillStyle = i < 2.5 ? '#512d18' : '#a8692e'; l.fillRect(Math.round(px + cx * i), Math.round(py + cy * i), 1, 1); }
          for (let d = 9; d <= 12.5; d += 0.5) for (let k = -3.5; k <= 3.5; k += 0.5) {
            l.fillStyle = d >= 12.5 ? '#ffffff' : Math.abs(k) >= 3.5 || d <= 9 ? '#262a40' : k < -1 ? '#d6deef' : '#8d97b6';
            l.fillRect(Math.round(px + cx * d - cy * k), Math.round(py + cy * d + cx * k), 1, 1);
          }
        }
        l.globalAlpha = 1;
      } else if (f.type === 'bump') {   // Медвежья лапа: one foe crashes into another: a white star at the point of the crash,
        // a puff of dust thrown out sideways and, down a long run of skittles, a gold ring growing with the count
        const k = f.t / f.life, cx = Math.round(X(f.x)), cy = Math.round(Y(f.y)), arm = 3 + Math.round(5 * Math.sqrt(k)), px = -f.ny, py = f.nx;
        l.globalAlpha = 1 - k; l.fillStyle = '#ffffff';
        l.fillRect(cx - arm, cy, arm * 2 + 1, 1); l.fillRect(cx, cy - arm, 1, arm * 2 + 1);
        l.fillStyle = '#ffe08a';
        for (let i = 0; i < 4; i++) {   // and four short rays between its arms
          const ra = (i + 0.5) * Math.PI / 2, r0 = 2 + Math.round(3 * Math.sqrt(k));
          for (let j = 0; j < 2; j++) l.fillRect(Math.round(cx + Math.cos(ra) * (r0 + j)), Math.round(cy + Math.sin(ra) * (r0 + j)), 1, 1);
        }
        if (k < 0.4) { l.fillStyle = '#fff6d0'; l.fillRect(cx - 1, cy - 1, 3, 3); }
        for (let i = 0; i < 6; i++) {   // dust flung out either side of the line of flight
          const sd = i % 2 ? 1 : -1, q = 3 + (i >> 1) * 3 + 10 * Math.sqrt(k), fw = ((i >> 1) - 1) * 2;
          l.fillStyle = i < 2 ? '#e8dcc0' : '#bfae8c'; l.globalAlpha = (1 - k) * 0.85;
          l.fillRect(Math.round(cx + px * sd * q + f.nx * fw), Math.round(cy + py * sd * q * 0.7 + f.ny * fw - 4 * k), 2, 1);
        }
        if (f.n > 1) { l.globalAlpha = (1 - k) * 0.8; l.strokeStyle = f.n > 2 ? '#ffd54a' : '#f0e6d0'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, 4 + 10 * k + f.n, (4 + 10 * k + f.n) * 0.6, 0, 0, Math.PI * 2); l.stroke(); }
        l.globalAlpha = 1;
      } else if (f.type === 'bsting') {   // Пчелиный рой: a bee stings: a tiny white prick with four short rays, gold (red for the angry hive)
        const k = f.t / f.life, cx = Math.round(X(f.x)), cy = Math.round(Y(f.y)), r = 1 + Math.round(3 * Math.sqrt(k));
        l.globalAlpha = 1 - k; l.fillStyle = f.evo ? '#ff9a6a' : '#ffe27a';
        l.fillRect(cx - r - 1, cy, 2, 1); l.fillRect(cx + r, cy, 2, 1); l.fillRect(cx, cy - r - 1, 1, 2); l.fillRect(cx, cy + r, 1, 2);
        if (k < 0.4) { l.fillStyle = '#ffffff'; l.fillRect(cx, cy, 1, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'ballhit') {   // Каторжник's ball smacks into one of his own: a grey-white burst at the ball,
        // up where it flies, and chips of stone flung out
        const k = f.t / f.life, cx = Math.round(X(f.x)), cy = Math.round(Y(f.y)) - 10, r = 3 + Math.round(6 * Math.sqrt(k));
        l.globalAlpha = 1 - k; l.fillStyle = '#ffffff';
        if (k < 0.35) l.fillRect(cx - 2, cy - 2, 5, 5);
        l.fillStyle = '#c9c4b8';
        for (let i = 0; i < 8; i++) {
          const an = i / 8 * Math.PI * 2 + 0.4;
          l.fillRect(Math.round(cx + Math.cos(an) * r), Math.round(cy + Math.sin(an) * r * 0.8), i % 2 ? 1 : 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'discglint') {   // Зеркальный диск glances off an edge of the view: a four-pointed star flashes there,
        // its long arms along the edge it struck, and a couple of sparks fly off it
        const k = f.t / f.life, cx = Math.round(X(f.x)), cy = Math.round(Y(f.y)), long = 4 + Math.round(7 * Math.sqrt(k)), short = 2 + Math.round(2 * Math.sqrt(k));
        const C = f.pearl ? ['#ffffff', '#ffd6ec', '#d6f4ff'] : ['#ffffff', '#ffe08a', '#fff1c4'], ax = f.side === 1 ? short : long, ay = f.side === 1 ? long : short;
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 9 + 4 * k, f.pearl ? 'rgba(255,210,245,A)' : 'rgba(255,230,170,A)', 0.8 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        l.globalAlpha = 1 - k;
        l.fillStyle = C[1]; l.fillRect(cx - ax, cy, ax * 2 + 1, 1); l.fillRect(cx, cy - ay, 1, ay * 2 + 1);
        l.fillStyle = C[0]; l.fillRect(cx - Math.ceil(ax / 2), cy, ax + 1, 1); l.fillRect(cx, cy - Math.ceil(ay / 2), 1, ay + 1); l.fillRect(cx - 1, cy - 1, 3, 3);
        l.fillStyle = C[2]; for (const q of [-1, 1]) l.fillRect(cx + q * (2 + Math.round(4 * k)), cy + q * (2 + Math.round(4 * k)), 1, 1);
        l.globalAlpha = 1;
      } else if (f.type === 'glance') {   // Перламутровая раковина: a shot glances off the hero: a pearly shell-shaped flash opening
        // towards where it flies back, and a few rainbow glints
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), r = 5 + 6 * Math.sqrt(k), PEARL = ['#ffd6ec', '#d6f4ff', '#fff1c4', '#ffffff'];
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 10 + 6 * k, 'rgba(230,200,255,A)', 0.7 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 7; i++) {   // the ribs of a scallop fanned out away from where it flies, as if it rang off the shell
          const an = f.a + Math.PI + (i - 3) * 0.32;
          l.globalAlpha = 1 - k; l.fillStyle = PEARL[i % 4];
          l.fillRect(Math.round(cx + Math.cos(an) * r), Math.round(cy + Math.sin(an) * r), 1, 1);
          l.fillRect(Math.round(cx + Math.cos(an) * r * 0.6), Math.round(cy + Math.sin(an) * r * 0.6), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'mirageburst') {   // Морок: the double tears apart row by row and the haze bursts out in a lilac ring
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = CONFIG.props.mirage.burst * PPU * (0.25 + 0.75 * Math.sqrt(k));
        if (k < 0.6) hazeDraw(mirageImg(s, f.flip, 4), cx, cy - Math.round(5 * k), s.t, 1, 16 * Math.sqrt(k / 0.6), 0.7 * (1 - k / 0.6));
        l.globalCompositeOperation = 'lighter';
        if (k < 0.4) glow(cx, cy, 20 + 12 * k, 'rgba(190,120,255,A)', 0.75 * (1 - k / 0.4));
        l.globalCompositeOperation = 'source-over';
        l.globalAlpha = 1 - k; l.strokeStyle = '#e0a8ff'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy + 12, R, R * 0.55, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 14; i++) {   // shreds of haze flung out and drifting up
          const a = i / 14 * 6.283 + 0.4, d = R * (0.55 + 0.45 * hash(i, 11));
          l.fillStyle = i % 2 ? '#fbe4ff' : '#b98cff';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + 12 + Math.sin(a) * d * 0.55 - 12 * k), i % 3 ? 1 : 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'wispcatch') {   // a caught marsh light bursts into cold sparks before it flits on
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 14 + 8 * k, 'rgba(120,230,255,A)', 0.7 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * 6.283 + f.seed * 7, d = 3 + 15 * Math.sqrt(k) * (0.7 + 0.3 * hash(i, 5));
          l.fillStyle = i % 2 ? '#e8ffff' : '#7fe0f0'; l.globalAlpha = 1 - k;
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.7 - 9 * k), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'hat') {   // Шапка-невидимка: a ring closes in on him and he is gone in a whirl of stars
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = 30 * (1 - k) + 4;
        l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = '#9cc0ff'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy + 4, R, R * 0.6, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2 + k * 5, r = 6 + (1 - (1 - k) * (1 - k)) * 20, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy - 2 + Math.sin(a) * r * 0.75 - k * 6);
          l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#cfe8ff' : '#ffd860'; l.fillRect(x, y, 1, 1);
          if (i % 2 === 0) { l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3); }
        }
        l.globalAlpha = 1;
      } else if (f.type === 'hatoff') {   // …and when it wears off his likeness comes apart like smoke
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalCompositeOperation = 'lighter'; glow(cx, cy, 14 + k * 12, 'rgba(150,190,255,A)', 0.4 * (1 - k)); l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 20; i++) {
          const a = i * 2.4, r = (3 + (i % 5) * 2) + k * (10 + (i % 4) * 5), z = i % 3 ? 2 : 3;
          l.globalAlpha = 0.9 * (1 - k); l.fillStyle = ['#cfe8ff', '#9cc0ff', '#5a78d8'][i % 3]; l.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy - 2 + Math.sin(a) * r * 0.9 - k * 10), z, z);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'cuckoo') {   // Часы с кукушкой: a gold ring runs out from the hero, two notes fly up off the clock
        const k = f.t / f.life, e = 1 - (1 - k) * (1 - k), cx = X(f.x), cy = Y(f.y), R = 10 + e * 46;
        l.globalAlpha = 0.85 * (1 - k); l.strokeStyle = '#ffd86a'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy + 4, R, R * 0.62, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 0.45 * (1 - k); l.strokeStyle = '#fff4c8'; l.beginPath(); l.ellipse(cx, cy + 4, R * 0.82, R * 0.51, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 2; i++) {
          const q = f.t - i * 0.2; if (q < 0) continue;
          const d = (f.n + i) % 2 ? 1 : -1, x = Math.round(cx + d * (18 + q * 26)), y = Math.round(cy - 56 - q * 26 + Math.sin(q * 14) * 2), c = i ? '#ffd86a' : '#ffffff';
          l.globalAlpha = Math.max(0, 1 - q / 0.6);
          l.fillStyle = '#2a1404'; l.fillRect(x - 1, y - 1, 5, 4); l.fillRect(x + 2, y - 7, 5, 8); l.fillStyle = c; l.fillRect(x, y, 3, 2); l.fillRect(x + 3, y - 6, 1, 7); l.fillRect(x + 4, y - 6, 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'hornblow') {   // Охотничий рог: he lifts the horn to his lips, its bell toward where he faces, and three
        // brass rings of sound roll out to its reach, broken like a call carried on the wind
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), sd = f.flip ? -1 : 1;
        l.globalCompositeOperation = 'lighter';
        if (k < 0.35) glow(cx + sd * 10, cy - 16, 14 + 8 * k, 'rgba(255,200,90,A)', 0.6 * (1 - k / 0.35));
        l.globalCompositeOperation = 'source-over';
        for (let j = 0; j < 3; j++) {
          const q = (k - j * 0.14) / 0.58; if (q <= 0 || q >= 1) continue;
          const R = f.r * PPU * (0.25 + 0.75 * Math.sqrt(q)), a = (1 - q) * (j ? 0.75 : 1), segs = 14 + j * 2;
          for (const [w, c] of [[3, '#5a3a10'], [1, j === 0 ? '#fff0a8' : '#ffc850']]) {
            l.globalAlpha = a; l.strokeStyle = c; l.lineWidth = w;
            for (let i = 0; i < segs; i++) {   // a broken ring: each piece a little longer than its gap
              const a0 = (i + 0.2 + j * 0.33) / segs * Math.PI * 2, a1 = a0 + 0.62 / segs * Math.PI * 2;
              l.beginPath(); l.ellipse(cx, cy + 2, R, R * 0.7, 0, a0, a1); l.stroke();
            }
          }
        }
        if (k < 0.75) {   // the horn at his lips, raised in a blink and lowered at the end
          const up = Math.min(1, k / 0.08), dn = k > 0.6 ? (k - 0.6) / 0.15 : 0;
          spr('iHorn', 0, cx + sd * 9, cy - 14 - Math.round(5 * up) + Math.round(6 * dn), f.flip, false, 1 - dn);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'revenge') {   // Медальон возмездия: a wound strikes back, a bronze-red ring with spikes flies out to its reach
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 2, R = f.r * PPU * (0.35 + 0.65 * Math.sqrt(k)), e = 1 - k;
        l.globalCompositeOperation = 'lighter';
        if (k < 0.4) glow(cx, cy - 4, 16 + 10 * k, 'rgba(255,90,60,A)', 0.7 * (1 - k / 0.4));
        l.globalCompositeOperation = 'source-over';
        l.globalAlpha = e;
        l.strokeStyle = '#7a1a22'; l.lineWidth = 3;
        l.beginPath(); l.ellipse(cx, cy, R, R * 0.7, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = '#ffb04a'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, R, R * 0.7, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 12; i++) {   // spikes standing out of the ring, pointing away
          const a = i / 12 * Math.PI * 2 + 0.26, c = Math.cos(a), sn = Math.sin(a) * 0.7, px = cx + c * R, py = cy + sn * R;
          l.strokeStyle = i % 2 ? '#ff6e5e' : '#ffe48a'; l.lineWidth = 2;
          l.beginPath(); l.moveTo(Math.round(px), Math.round(py)); l.lineTo(Math.round(px + c * 5 * e), Math.round(py + sn * 5 * e)); l.stroke();
        }
        l.globalAlpha = 1;
      } else if (f.type === 'thunderbolt') {   // Сухая гроза: the bolt falls from above the screen, forks, and the spot flashes
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), e = 1 - k, on = k < 0.08 || (k > 0.13 && k < 0.24);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy - 4, 30 + 26 * k, 'rgba(200,215,255,A)', 0.9 * e * e);
        if (k < 0.3) glow(cx, cy - 4, 14, 'rgba(255,255,240,A)', 1);
        l.globalCompositeOperation = 'source-over';
        if (on) {
          const pts = [[cx, cy]], top = -12, n = 9;
          for (let q = 1; q <= n; q++) pts.push([cx + (hash(f.seed * 17 + q, 3) - 0.5) * 18 * (q / n), cy + (top - cy) * q / n]);
          const line = (P, w, col) => { l.strokeStyle = col; l.lineWidth = w; l.beginPath(); l.moveTo(Math.round(P[0][0]), Math.round(P[0][1])); for (const p of P) l.lineTo(Math.round(p[0]), Math.round(p[1])); l.stroke(); };
          l.lineJoin = 'bevel';
          line(pts, 5, 'rgba(150,170,255,0.35)'); line(pts, 2, '#ffffff');
          for (const q of [3, 6]) {   // two forks
            const [fx0, fy0] = pts[q], sd = hash(f.seed * 5 + q, 9) < 0.5 ? -1 : 1;
            line([[fx0, fy0], [fx0 + sd * 7, fy0 + 6], [fx0 + sd * 10, fy0 + 14]], 1, '#dfe6ff');
          }
          l.lineJoin = 'miter';
        }
        if (k > 0.1) {   // scorch ring and sparks thrown off the spot
          l.globalAlpha = e; l.strokeStyle = '#ffd27a'; l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy, 6 + 22 * k, (6 + 22 * k) * 0.6, 0, 0, Math.PI * 2); l.stroke(); l.globalAlpha = 1;
          for (let q = 0; q < 10; q++) {
            const a = q / 10 * Math.PI * 2 + f.seed, d = 4 + k * 20;
            l.fillStyle = q % 2 ? `rgba(255,240,180,${e.toFixed(3)})` : `rgba(255,150,60,${e.toFixed(3)})`;
            l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6 - k * 10), 1, 1);
          }
        }
      } else if (f.type === 'thunderhit') {   // Сухая гроза: the flames catch at the hero's feet
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), e = 1 - k;
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy - 6, 14 + 8 * k, 'rgba(255,120,40,A)', 0.75 * e);
        l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2 + 0.4, d = 3 + k * 10;
          l.fillStyle = i % 2 ? `rgba(255,213,74,${e.toFixed(3)})` : `rgba(255,110,40,${e.toFixed(3)})`;
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.5 - k * 18), 1, 2);
        }
      } else if (f.type === 'rifthit') {   // Разлом: the lava catches the hero's feet, a burst of flame and sparks
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), e = 1 - k;
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy - 6, 16 + 8 * k, 'rgba(255,110,40,A)', 0.8 * e);
        l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2, d = 4 + k * 14;
          l.fillStyle = i % 2 ? `rgba(255,197,74,${e.toFixed(3)})` : `rgba(255,110,40,${e.toFixed(3)})`;
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.5 - k * 16), 2, 2);
        }
      } else if (f.type === 'markdown') {   // Знак ловчего: the marked foe falls, its brackets fly apart and a red flash rings out
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), e = 1 - k, R = (f.r * PPU + 4) * (1 + 1.6 * k);
        l.globalCompositeOperation = 'lighter';
        if (k < 0.5) glow(cx, cy, 14 + 10 * k, 'rgba(255,80,60,A)', 0.8 * (1 - k / 0.5));
        l.globalCompositeOperation = 'source-over';
        markCorners(cx, cy, Math.round(R), Math.round(R * 0.9), 4, e);
        l.globalAlpha = e * 0.9; l.strokeStyle = '#ffcabd'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, R * 0.8, R * 0.6, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1;
      } else if (f.type === 'cragsink') {   // the avalanche is over: the crag settles back under the snow
        const sp = SP.crag[f.v % 2], k = f.t / f.life, cx = Math.round(X(f.x)), gy = Math.round(Y(f.y)) + 3;
        l.save(); l.beginPath(); l.rect(cx - 14, gy - 40, 28, 40); l.clip();
        l.drawImage(sp.n, cx - Math.round(sp.w / 2), gy - sp.h + Math.round(k * k * sp.h));
        l.restore();
        pxEllipse(l, cx, gy - 1, Math.round(11 * (1 - k)) + 1, 2, 'rgba(235,243,255,0.8)');
      } else if (f.type === 'kitecut') {   // the string bites: a white nick across it and three flecks thrown off (gold and red from the dragon)
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 6;
        if (k < 0.45) {
          l.globalAlpha = 1 - k / 0.45; l.fillStyle = '#ffffff';
          for (let j = -3; j <= 3; j++) l.fillRect(Math.round(cx + f.vx * j), Math.round(cy + f.vy * j), 1, 1);
        }
        for (let j = 0; j < 3; j++) {
          const a = j * 2.1 + f.x, dd = 2 + k * 8;
          l.globalAlpha = 1 - k; l.fillStyle = f.dragon ? (j % 2 ? '#ffd27a' : '#ff5a3a') : (j % 2 ? '#fff2c8' : '#ff7a6a');
          l.fillRect(Math.round(cx + Math.cos(a) * dd), Math.round(cy + Math.sin(a) * dd * 0.7 + k * 3), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'packcrash') {   // Седая волчица: heads knock: a jagged white flash, sparks flying out, snow thrown up all round
        const q = f.t / f.life, cx = Math.round(X(f.x)), cy = Math.round(Y(f.y));
        if (q < 0.45) {
          const R = 5 + q * 22;
          for (let i = 0; i < 8; i++) {
            const a = i / 8 * Math.PI * 2 + 0.2, L = i % 2 ? R : R * 0.62;
            for (let r = 2; r < L; r += 1) { l.fillStyle = r < L * 0.5 ? '#ffffff' : '#ffe27a'; l.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.8), r < L * 0.4 ? 2 : 1, r < L * 0.4 ? 2 : 1); }
          }
        }
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2, R = 8 + q * 20, y = Math.round(cy + 6 + Math.sin(a) * R * 0.5 - Math.sin(q * Math.PI) * (4 + i % 3 * 2));
          l.fillStyle = `rgba(255,255,255,${(0.9 * (1 - q)).toFixed(3)})`; l.fillRect(Math.round(cx + Math.cos(a) * R), y, 1 + i % 2, 1 + i % 2);
        }
      } else if (f.type === 'cattrip') {   // Чёрная кошка: a foe trips on her trail: a puff of dust at its feet, two little stars spinning up
        const q = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.fillStyle = `rgba(150,130,110,${(0.7 * (1 - q)).toFixed(3)})`;
        for (let i = 0; i < 6; i++) { const a = i * 1.05, R = 2 + q * 6; l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + 3 + Math.sin(a) * R * 0.4), 1 + (i & 1), 1); }
        for (let i = 0; i < 2; i++) {
          const a = s.t * 9 + i * Math.PI, sx = Math.round(cx + Math.cos(a) * 4), sy = Math.round(cy - 8 - q * 6 + Math.sin(a) * 1.5);
          l.globalAlpha = 1 - q; l.fillStyle = '#fff2a0'; l.fillRect(sx, sy - 1, 1, 3); l.fillRect(sx - 1, sy, 3, 1); l.globalAlpha = 1;
        }
      } else if (f.type === 'forktake') {   // Распутье: the road taken flares up in its colour, a ring and a shaft of light at its end
        const k = f.t / f.life, a = 1 - k, C = FORK_C[f.kind], cx = X(f.x), cy = Y(f.y), R = CONFIG.omen.fork.end * PPU * (1 + 1.9 * Math.sqrt(k)), hgt = Math.round(70 * Math.min(1, k * 6) * a), w = Math.max(1, Math.round(9 * a));
        l.globalCompositeOperation = 'lighter'; glow(cx, cy - 6, 34, `rgba(${C[1]},A)`, 0.75 * a);
        l.fillStyle = `rgba(${C[1]},${(0.35 * a).toFixed(3)})`; l.fillRect(Math.round(cx - w), Math.round(cy - hgt), w * 2, hgt);
        l.fillStyle = `rgba(255,255,255,${(0.5 * a).toFixed(3)})`; l.fillRect(Math.round(cx - w / 3), Math.round(cy - hgt - 4), Math.max(1, Math.round(w * 0.66)), hgt + 4);
        l.globalCompositeOperation = 'source-over';
        l.strokeStyle = `rgba(${C[1]},${(0.95 * a).toFixed(3)})`; l.lineWidth = k < 0.3 ? 2 : 1; l.beginPath(); l.ellipse(cx, cy, R, R * CONFIG.omen.fork.flat, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 14; i++) { const an = i * 0.449 * 2, r = R * (0.35 + 0.5 * hash(i, 3)), up = k * (18 + 22 * hash(i, 7)); l.fillStyle = `rgba(${i % 2 ? C[1] : '255,255,255'},${a.toFixed(3)})`; l.fillRect(Math.round(cx + Math.cos(an) * r), Math.round(cy + Math.sin(an) * r * 0.6 - up), i % 3 ? 1 : 2, 2); }
      } else if (f.type === 'placein') {   // Место силы: stepping into the circle, a ring of gold runs out from his feet
        const k = f.t / f.life, rr = 4 + k * 22;
        l.globalAlpha = 1 - k; l.strokeStyle = '#ffe08a'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(X(f.x), Y(f.y + CONFIG.bog.foot), rr, rr * 0.62, 0, 0, Math.PI * 2); l.stroke(); l.globalAlpha = 1;
      } else if (f.type === 'bubcatch') {   // Зачарованные пузыри: a foe caught: a pale ring closes round it
        const k = f.t / f.life, rr = Math.round(f.r * PPU + 8 - k * 6);
        l.globalAlpha = 0.8 * (1 - k); l.strokeStyle = '#e8f8ff'; l.lineWidth = 1;
        l.beginPath(); l.arc(X(f.x), Y(f.y) - 6, Math.max(2, rr), 0, Math.PI * 2); l.stroke(); l.globalAlpha = 1;
      } else if (f.type === 'bubblepop') {   // a bubble bursts: a ring that flies apart into droplets
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 7, R0 = f.r * PPU * 0.8;
        if (k < 0.3) { l.globalAlpha = 0.7 * (1 - k / 0.3); l.strokeStyle = '#ffffff'; l.lineWidth = 1; l.beginPath(); l.arc(cx, cy, R0 + k * 12, 0, Math.PI * 2); l.stroke(); }
        for (let j = 0; j < 8; j++) {
          const a = j / 8 * Math.PI * 2 + f.seed * 0.4, dd = R0 + k * 12;
          l.globalAlpha = 1 - k; l.fillStyle = j % 3 === 0 ? '#ffc0ea' : j % 3 === 1 ? '#b8fff0' : '#e8f8ff';
          l.fillRect(Math.round(cx + Math.cos(a) * dd), Math.round(cy + Math.sin(a) * dd + k * k * 8), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'bubblefade') {   // a bubble that caught no one thins away
        const k = f.t / f.life;
        bubbleBall(X(f.x), Y(f.y) - 7, Math.max(2, Math.round(f.r * PPU * 0.8 * (1 + k * 0.3))), 0.6 * (1 - k), 0);
      } else if (f.type === 'hurlland') {   // Элита-метательница: the thrown foe comes down: a ring of dust, clods flying out
        const T = CONFIG.elite.traits.hurler, k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = T.r * PPU;
        l.globalAlpha = 0.5 * (1 - k); pxEllipse(l, Math.round(cx), Math.round(cy), Math.round(R * (0.5 + k * 0.6)), Math.round(R * T.flat * (0.5 + k * 0.6)), '#8a7a62');
        l.fillStyle = '#5a4a36';
        for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2 + 0.4, dd = 4 + k * R * 0.9; l.globalAlpha = 1 - k; l.fillRect(Math.round(cx + Math.cos(a) * dd), Math.round(cy + Math.sin(a) * dd * T.flat - Math.sin(k * Math.PI) * 6), 2, 2); }
        l.globalAlpha = 1;
      } else if (f.type === 'weaselscoop') {   // Свисток ласки: where the weasel scoops the gems up, a ring of gold runs out and sparks rise
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 3, rr = f.r * PPU * (0.35 + 0.65 * k);
        l.globalAlpha = 0.7 * (1 - k); l.strokeStyle = '#ffe48a'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.6, 0, 0, Math.PI * 2); l.stroke();
        for (let j = 0; j < 6; j++) {
          const a = j / 6 * Math.PI * 2 + 0.3, dd = rr * 0.5;
          l.globalAlpha = 1 - k; l.fillStyle = j % 2 ? '#fff6d8' : '#93d2ff';
          l.fillRect(Math.round(cx + Math.cos(a) * dd), Math.round(cy + Math.sin(a) * dd * 0.6 - k * 10), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'stasisin') {   // Застывший миг: two pale rings run out from the hero as the foes' time stops
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 6;
        l.strokeStyle = '#d8ecff'; l.lineWidth = 1;
        for (let j = 0; j < 2; j++) {
          const q = Math.max(0, k - j * 0.25), rr = 70 * q;
          if (q <= 0) continue;
          l.globalAlpha = 0.8 * (1 - q); l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.7, 0, 0, Math.PI * 2); l.stroke();
        }
        l.globalAlpha = 1;
      } else if (f.type === 'leafblaze') {   // Метельщица: the leaves in the pile go up: a warm flash, flames licking up, burning leaves flying
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalCompositeOperation = 'lighter'; glow(cx, cy - 4, 34 + k * 16, 'rgba(255,140,50,A)', 0.75 * (1 - k)); l.globalCompositeOperation = 'source-over';
        for (let j = 0; j < 14; j++) {   // flames
          const x = Math.round(cx + (hash(j, f.seed) - 0.5) * 44), y0 = cy + (hash(j + 20, f.seed) - 0.5) * 26, hg = (8 + 12 * hash(j + 40, f.seed)) * Math.sin(Math.min(1, k * 1.15) * Math.PI);
          l.globalAlpha = 0.9 * (1 - k * k);
          for (let q = 0; q < hg; q++) { const w = Math.max(1, Math.round((1 - q / hg) * 3.4)); l.fillStyle = q < hg * 0.3 ? '#fff0a0' : q < hg * 0.65 ? '#ffb03c' : '#e8561c'; l.fillRect(x - (w >> 1) + (Math.floor(q / 2 + f.t * 20) % 2), Math.round(y0 - q), w, 1); }
        }
        for (let j = 0; j < 16; j++) {   // burning leaves
          const a = hash(j + 70, f.seed) * Math.PI * 2, v = 30 + 60 * hash(j + 90, f.seed);
          l.globalAlpha = 1 - k; l.fillStyle = j % 3 ? LEAF_C[j % 4] : '#ffe27a';
          l.fillRect(Math.round(cx + Math.cos(a) * v * f.t + Math.sin(f.t * 12 + j) * 2), Math.round(cy + Math.sin(a) * v * f.t * 0.6 - 60 * f.t), 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'broomheap') {   // Помело: the pile is flung on: dust bursts out the way it went, straws fly, the pile's count over a big one
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), m = Math.min(1, 0.45 + f.n * 0.07);
        for (let j = 0; j < 12; j++) {
          const a = f.a + (hash(j, f.seed) - 0.5) * 2.2, d = (6 + 44 * m * hash(j + 5, f.seed)) * Math.sqrt(k), z = (3 + 4 * hash(j + 9, f.seed)) * m * (0.7 + k * 0.7);
          l.globalAlpha = 0.6 * (1 - k); pxEllipse(l, Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d - k * 6), Math.round(z), Math.round(z * 0.7), j % 2 ? '#d8c69c' : '#a08a60');
        }
        for (let j = 0; j < 10; j++) {   // straws
          const a = f.a + (hash(j + 21, f.seed) - 0.5) * 2.6, tt = f.t, v = 60 + 90 * hash(j + 3, f.seed), z = Math.max(0, 80 * tt - 200 * tt * tt), x = Math.round(cx + Math.cos(a) * v * tt), y = Math.round(cy + Math.sin(a) * v * tt - z), t2 = (j + Math.floor(f.t * 14)) % 3;
          l.globalAlpha = Math.min(1, (1 - k) * 2.5); l.fillStyle = j % 2 ? '#f0d68c' : '#a87c38';
          if (t2 === 0) l.fillRect(x - 1, y, 3, 1); else if (t2 === 1) l.fillRect(x, y - 1, 1, 3); else { l.fillRect(x, y, 1, 1); l.fillRect(x + 1, y - 1, 1, 1); l.fillRect(x - 1, y + 1, 1, 1); }
        }
        if (f.n >= 4) { l.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; digits(cx, cy - 50 - Math.min(1, k * 2) * 8, '×' + f.n, f.n >= 8 ? '#ffd54a' : '#fff2cc', f.n >= 8 ? 2 : 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'lassoland') {   // Аркан: the thrown foe hits the ground: a ring of dust runs out, clods fly
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 4, rr = f.r * PPU * (0.4 + 0.6 * k);
        l.globalAlpha = 0.6 * (1 - k); l.strokeStyle = '#e0cca4'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, rr, rr * f.flat, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 0.4 * (1 - k); pxEllipse(l, Math.round(cx), Math.round(cy), Math.round(5 + k * 8), Math.round(2 + k * 3), '#9a8466'); l.globalAlpha = 1;
        for (let j = 0; j < 6; j++) {
          const a = j / 6 * Math.PI * 2 + f.seed, dd = 3 + k * rr * 0.7;
          l.globalAlpha = 1 - k; l.fillStyle = j % 2 ? '#6a5236' : '#b89c72';
          l.fillRect(Math.round(cx + Math.cos(a) * dd), Math.round(cy + Math.sin(a) * dd * f.flat - Math.sin(k * Math.PI) * 5), 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'trapsnap') {   // Волчий капкан: the jaws snap shut: iron sparks jump off the teeth, a puff of dust
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalAlpha = 0.45 * (1 - k); pxEllipse(l, Math.round(cx), Math.round(cy) + 1, Math.round(4 + k * 6), Math.round(1 + k * 2), '#8a7e6e'); l.globalAlpha = 1;
        for (let j = 0; j < 4; j++) {
          const a = -Math.PI / 2 + (j - 1.5) * 0.7 + f.seed, dd = 2 + k * 8;
          l.globalAlpha = 1 - k; l.fillStyle = j % 2 ? '#fff4c8' : '#ffd060';
          l.fillRect(Math.round(cx + Math.cos(a) * dd), Math.round(cy - 4 + Math.sin(a) * dd + k * k * 7), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'stakehit') {   // Частокол: a foe runs onto a stake: chips of wood fly off it (sparks off a red-hot one)
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 7;
        for (let j = 0; j < 3; j++) {
          const a = j * 2.1 + f.x * 1.7, dd = 1 + k * 7;
          l.globalAlpha = 1 - k; l.fillStyle = f.fire ? (j % 2 ? '#ffd060' : '#ff7a2a') : (j % 2 ? '#e4c48c' : '#a87a44');
          l.fillRect(Math.round(cx + Math.cos(a) * dd), Math.round(cy + Math.sin(a) * dd * 0.6 + k * k * 6), 1 + (j === 0), 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'stakebreak') {   // a stake snaps: its point spins off away from the hero, chips and a puff of dust
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalAlpha = 0.5 * (1 - k); pxEllipse(l, Math.round(cx), Math.round(cy), Math.round(3 + k * 7), Math.round(1 + k * 3), '#8a7a62'); l.globalAlpha = 1;
        const px = Math.round(cx + f.side * k * 12), py = Math.round(cy - 14 - Math.sin(k * Math.PI) * 8 + k * 10), spin = Math.floor(k * 8) % 2;
        l.globalAlpha = 1 - k * k;
        l.fillStyle = f.fire ? '#ff8a2a' : '#c09058'; l.fillRect(px, py, spin ? 3 : 1, spin ? 1 : 3);
        l.fillStyle = f.fire ? '#fff0b0' : '#f6e6c0'; l.fillRect(px + (spin ? 2 : 0), py, 1, 1);
        for (let j = 0; j < 5; j++) {
          const a = j * 1.26 + f.seed * 6, dd = 2 + k * 10;
          l.fillStyle = f.fire ? (j % 2 ? '#ffd060' : '#ff5a1a') : (j % 2 ? '#e4c48c' : '#6a4a26');
          l.fillRect(Math.round(cx + Math.cos(a) * dd), Math.round(cy - 6 + Math.sin(a) * dd * 0.6 + k * k * 8), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'splinters') {   // Калёный острог: a broken stake bursts into red-hot splinters flying out all round
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 6, R = f.r * PPU;
        if (k < 0.35) { l.globalCompositeOperation = 'lighter'; glow(cx, cy, Math.round(R * 0.6), 'rgba(255,140,50,A)', 0.4 * (1 - k / 0.35)); l.globalCompositeOperation = 'source-over'; }
        for (let j = 0; j < 9; j++) {
          const a = j * 0.698 + f.seed * 6, d0 = R * k, d1 = R * Math.min(1, k + 0.18);
          l.globalAlpha = 1 - k; l.fillStyle = j % 3 ? '#ff8a2a' : '#fff0a0';
          const ax = cx + Math.cos(a) * d0, ay = cy + Math.sin(a) * d0 * 0.6, bx = cx + Math.cos(a) * d1, by = cy + Math.sin(a) * d1 * 0.6;
          for (let q = 0; q <= 2; q++) l.fillRect(Math.round(ax + (bx - ax) * q / 2), Math.round(ay + (by - ay) * q / 2), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'ravenpeck') {   // Чёрный ворон: the beak strikes, a white glint and two black feathers fluttering down
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4;
        if (k < 0.4) { l.globalAlpha = 1 - k / 0.4; l.fillStyle = '#ffffff'; l.fillRect(cx - 2, cy, 5, 1); l.fillRect(cx, cy - 2, 1, 5); }
        for (let i = 0; i < 2; i++) {
          const sw = Math.sin(k * 9 + i * 2) * 3, fx = Math.round(cx + (i ? 4 : -4) * f.face * -1 + sw), fy = Math.round(cy - 2 + k * 9 + i * 2);
          l.globalAlpha = 1 - k; l.fillStyle = '#100c1a'; l.fillRect(fx - 1, fy, 3, 1); l.fillStyle = '#3e3a5e'; l.fillRect(fx, fy - 1, 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'ravenexec') {   // finished off: a dark cross slashed over it, white at its heart, and a puff of black feathers
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4, R = Math.round(3 + Math.min(1, k * 4) * 4);
        l.globalAlpha = Math.min(1, (1 - k) * 2);
        for (let j = -R; j <= R; j++) {
          l.fillStyle = '#0c0814'; l.fillRect(cx + j - 1, cy + j, 3, 1); l.fillRect(cx + j - 1, cy - j, 3, 1);
          if (Math.abs(j) < R - 1) { l.fillStyle = Math.abs(j) < 2 ? '#ffffff' : '#c8b8ff'; l.fillRect(cx + j, cy + j, 1, 1); l.fillRect(cx + j, cy - j, 1, 1); }
        }
        for (let i = 0; i < 5; i++) {
          const a = i / 5 * Math.PI * 2 + 0.4, dd = 3 + k * 9;
          l.fillStyle = '#16121f'; l.fillRect(Math.round(cx + Math.cos(a) * dd), Math.round(cy + Math.sin(a) * dd * 0.7 + k * 4), 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'ravenchain') {   // Вещунья's raven goes straight on after a kill: a lilac flick of light round it, a gold spark
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 6, R = Math.round(2 + k * 7);
        l.globalAlpha = 1 - k;
        l.fillStyle = '#c8b8ff';
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + k * 2; l.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * 0.7), 1, 1); }
        l.fillStyle = '#ffd860'; l.fillRect(cx, cy - Math.round(k * 4), 1, 2); l.fillRect(cx - 1, cy + 1 - Math.round(k * 4), 3, 1);
        l.globalAlpha = 1;
      } else if (f.type === 'umbrahit') {   // Тень-спутница: the shade's touch, three dark claw marks raked across the foe and a violet glint
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 3, dir = f.flip ? -1 : 1;
        for (let i = -1; i <= 1; i++) for (let j = 0; j < 6; j++) {
          if (j > 6 * (k * 2.2)) break;   // they rake in fast
          const x = Math.round(cx + (j - 3) * dir + i * 2), y = Math.round(cy - 3 + j + i * 2);
          l.globalAlpha = (1 - k) * 0.9; l.fillStyle = '#1a0c30'; l.fillRect(x, y + 1, 1, 1);
          l.fillStyle = j === 5 || j === 0 ? '#e4d4ff' : '#a47cf0'; l.fillRect(x, y, 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'coneland') {   // Белка-шишкомёт: the cone thumps down: a puff of dust, a few scales flying; where it
        // stopped (struck the hero, or after its bounce) it lies a moment, fading
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU, sd = Math.floor(f.seed * 1000);
        l.globalAlpha = 0.5 * (1 - k); l.fillStyle = '#d2c09a';
        for (const sg of [-1, 1]) { const px = Math.round(cx + sg * R * (0.3 + 0.5 * k)), py = Math.round(cy - 2 * k), w = 3 + Math.round(3 * k); l.fillRect(px - w, py - 1, w * 2, 3); l.fillRect(px - w + 1, py - 2, w * 2 - 2, 4); }
        for (let i = 0; i < 6; i++) {
          const a = (i / 6 + hash(i, sd) * 0.1) * Math.PI * 2, q = Math.min(1, k * 1.8), dd = 2 + q * (6 + (i % 3) * 3), up = Math.sin(q * Math.PI) * (5 + (i % 2) * 3);
          l.globalAlpha = Math.min(1, 2.5 * (1 - k)); l.fillStyle = CONE_BITS[i % 3];
          l.fillRect(Math.round(cx + Math.cos(a) * dd), Math.round(cy + Math.sin(a) * dd * 0.6 - up), i % 2 ? 2 : 1, 1);
        }
        l.globalAlpha = 1;
        if (f.hop || f.hit) spr('cone', 2, cx, cy - 2, false, false, Math.min(1, 2 * (1 - k)));
      } else if (f.type === 'boulderland') {   // Глыба стража: the boulder bursts on the ground, stones and dust fly out, a dent stays a moment
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU, T = BOULDER_TINT[f.by] || BOULDER_TINT.golem, sd = Math.floor(f.seed * 1000);
        if (k < 0.25) { l.globalCompositeOperation = 'lighter'; glow(cx, cy - 4, R * 1.1, `rgba(${ringRGB(f.by)},A)`, 0.5 * (1 - k / 0.25)); l.globalCompositeOperation = 'source-over'; }
        l.strokeStyle = `rgba(${ringRGB(f.by)},${(0.9 * (1 - k)).toFixed(3)})`; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy, R * (0.6 + 1.0 * k), R * (0.6 + 1.0 * k) * 0.62, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 9; i++) {   // dust rolls out
          const a = i / 9 * Math.PI * 2 + 0.5, dd = R * (0.45 + k * 0.95), w = 4 + Math.round(k * 5);
          const px = Math.round(cx + Math.cos(a) * dd), py = Math.round(cy + Math.sin(a) * dd * 0.62 - k * 7);
          l.globalAlpha = 0.42 * (1 - k); l.fillStyle = T[2];
          l.fillRect(px - w, py - 1, w * 2, 3); l.fillRect(px - w + 2, py - 3, w * 2 - 4, 6);
        }
        for (let i = 0; i < 14; i++) {   // and the pieces of it fly, then lie a moment where they fell
          const a = (i / 14 + hash(i, sd) * 0.06) * Math.PI * 2, far = 0.9 + (i % 3) * 0.35, q = Math.min(1, k * 1.6);
          const dd = R * (0.2 + q * far), up = Math.sin(q * Math.PI) * (8 + (i % 4) * 4);
          l.globalAlpha = Math.min(1, 3 * (1 - k)); l.fillStyle = i % 5 === 4 ? T[3] : T[i % 3];
          const w = i % 3 === 0 ? 4 : i % 3 === 1 ? 3 : 2;
          l.fillRect(Math.round(cx + Math.cos(a) * dd) - 1, Math.round(cy + Math.sin(a) * dd * 0.62 - up) - 1, w, w - (i % 2));
        }
        l.globalAlpha = 1;
      } else if (f.type === 'logsplash') {   // Бобр-запрудник: a stake bursts up out of the mire: muddy water flies, a ring spreads
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.strokeStyle = `rgba(190,210,190,${(0.7 * (1 - k)).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, 5 + k * 10, (5 + k * 10) * 0.6, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 7; i++) {
          const a = i / 7 * Math.PI * 2 + f.seed, d = 2 + k * (6 + (i % 3) * 3);
          l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#4a3a22' : '#a8c0b0';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6 - Math.sin(k * Math.PI) * 9), i % 2 + 1, i % 2 + 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'rewind') {   // Возвратная элита: a pale streak from where it stood back to its echo, a ring closing on the echo
        const k = f.t / f.life, ax = X(f.x), ay = Y(f.y) - 6, bx = X(f.ex), by = Y(f.ey) - 6, rr = 16 * (1 - k) + 4;
        for (let i = 0; i <= 10; i++) {
          const u = i / 10; if (u < k) continue;
          l.fillStyle = `rgba(255,${190 + i * 6},245,${((1 - k) * (0.4 + 0.6 * u)).toFixed(3)})`; l.fillRect(Math.round(ax + (bx - ax) * u) - 1, Math.round(ay + (by - ay) * u) - 1, 3, 2);
        }
        l.strokeStyle = `rgba(255,140,230,${(1 - k).toFixed(3)})`; l.lineWidth = 2;
        l.beginPath(); l.ellipse(bx, by, rr, rr * 0.8, 0, 0, Math.PI * 2); l.stroke(); l.lineWidth = 1;
      } else if (f.type === 'rewindbreak') {   // the echo shatters: pale shards fly off and fall
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 8, rr = 6 + k * 22;
        l.strokeStyle = `rgba(255,170,240,${(0.8 * (1 - k)).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy + 6, rr, rr * 0.6, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2 + 0.3, d = 4 + k * 28 * (0.7 + (i % 3) * 0.2);
          l.fillStyle = `rgba(${i % 2 ? '255,200,245' : '255,255,255'},${(1 - k).toFixed(3)})`; l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.8 + k * k * 12), 3, i % 3 ? 2 : 3);
        }
      } else if (f.type === 'pendcut') {   // Маятник: a bright slash across the foe the way the blade went, sparks flying on
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4, sx = -f.dy, sy = f.dx;
        for (let i = -6; i <= 6; i++) {
          const x = Math.round(cx + sx * i + f.dx * (k * 10 + Math.abs(i) * 0.4)), y = Math.round(cy + sy * i * 0.8 + f.dy * (k * 10 + Math.abs(i) * 0.4));
          l.fillStyle = `rgba(255,${Math.abs(i) < 3 ? 250 : 190},${Math.abs(i) < 3 ? 230 : 160},${(1 - k).toFixed(3)})`; l.fillRect(x, y, 2, 1);
        }
        l.fillStyle = `rgba(255,170,90,${(1 - k).toFixed(3)})`;
        for (let i = 0; i < 4; i++) l.fillRect(Math.round(cx + f.dx * (8 + k * 18) + sx * (i - 1.5) * 4), Math.round(cy + f.dy * (8 + k * 18) + sy * (i - 1.5) * 3), 1, 1);
      } else if (f.type === 'helmkick') {   // Шлем латника: the boot lands: dust back, a white arc ahead
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 2, a = Math.atan2(f.dy, f.dx);
        l.strokeStyle = `rgba(255,244,214,${(0.9 * (1 - k)).toFixed(2)})`; l.lineWidth = 2; l.beginPath(); l.arc(cx, cy, 6 + k * 12, a - 0.9, a + 0.9); l.stroke();
        for (let i = 0; i < 6; i++) { const b = a + Math.PI + (i - 2.5) * 0.3, d = 4 + k * (12 + (i % 3) * 5); l.fillStyle = `rgba(190,176,150,${(0.8 * (1 - k)).toFixed(2)})`; l.fillRect(Math.round(cx + Math.cos(b) * d), Math.round(cy + 4 + Math.sin(b) * d * 0.6), 2, 1); }
      } else if (f.type === 'helmhit') {   // …it rings off a foe: a star and sparks
        const k = f.t / f.life, cx = Math.round(X(f.x)), cy = Math.round(Y(f.y)) - 4, r = Math.round(7 * (1 - k)) + 1;
        l.fillStyle = k < 0.4 ? '#ffffff' : '#ffd27a'; l.fillRect(cx - r, cy, r * 2 + 1, 1); l.fillRect(cx, cy - r, 1, r * 2 + 1); l.fillRect(cx - 1, cy - 1, 3, 3);
        for (let i = 0; i < 5; i++) { const b = i * 1.26 + f.n, d = 4 + k * 14; l.fillStyle = `rgba(255,170,80,${(1 - k).toFixed(2)})`; l.fillRect(Math.round(cx + Math.cos(b) * d), Math.round(cy + Math.sin(b) * d), 1, 1); }
      } else if (f.type === 'helmrise') {   // …nobody kicked it: the plates snap together
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.strokeStyle = `rgba(255,160,70,${(0.8 * (1 - k)).toFixed(2)})`; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, 8 + k * 14, 3.5 + k * 6, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 8; i++) { const b = i * 0.785 + f.seed, d = 14 * (1 - k); l.fillStyle = i % 2 ? '#bb8858' : '#ffb04a'; l.globalAlpha = 1 - k * 0.6; l.fillRect(Math.round(cx + Math.cos(b) * d), Math.round(cy - 4 - k * 16 + Math.sin(b) * d * 0.5), 2, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'millland' || f.type === 'millcrush') {   // Жернов: it drops on its edge (a ring of dust); it runs over a foe (grit and a flash)
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), land = f.type === 'millland';
        l.strokeStyle = `rgba(214,202,174,${(0.8 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, (land ? 12 : 6) + k * (land ? 20 : 10), ((land ? 12 : 6) + k * (land ? 20 : 10)) * 0.45, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < (land ? 10 : 7); i++) {
          const a = i / (land ? 10 : 7) * Math.PI * 2 + 0.4, d = 3 + k * (land ? 22 : 12) * (0.7 + (i % 3) * 0.2);
          l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#8f836f' : '#d6caae';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.45 - Math.sin(k * Math.PI) * (land ? 5 : 8)), 2, i % 2 + 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'millbreak') {   // it splits: chunks of stone fly out and drop, dust hangs
        const k = f.t / f.life, cx = X(f.x), gy = Y(f.y);
        l.globalAlpha = 0.5 * (1 - k); l.fillStyle = '#b9ab92';
        pxEllipse(l, cx, gy - 6 - k * 6, 14 + k * 14, 7 + k * 6, '#b9ab92');
        l.globalAlpha = 1;
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI / 2 + (i - 3) * 0.45 + f.seed, sp = 26 + (i % 3) * 10, x = cx + Math.cos(a) * sp * k * 1.4, y = gy - 16 + Math.sin(a) * sp * k + 60 * k * k;
          const z = i % 3 ? 3 : 5;
          l.fillStyle = '#140e0a'; l.fillRect(Math.round(x) - 1, Math.round(Math.min(y, gy - 1)) - 1, z + 2, z + 1);
          l.fillStyle = i % 2 ? '#b9ab92' : '#d6caae'; l.fillRect(Math.round(x), Math.round(Math.min(y, gy - 1)), z, z - 1);
          l.fillStyle = '#8f836f'; l.fillRect(Math.round(x), Math.round(Math.min(y, gy - 1)) + z - 2, z, 1);
        }
      } else if (f.type === 'twinswap') {   // Двоящаяся элита: a shimmer runs up each of them as the real one takes another place
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = Math.max(8, f.r * PPU);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, R + 6, 'rgba(214,170,255,A)', 0.45 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 7; i++) {   // thin lilac streaks going up
          const x = Math.round(cx - R * 0.8 + (i * 7) % Math.max(1, Math.round(R * 1.6))), y = Math.round(cy + R * 0.6 - k * R * 1.6 - (i % 3) * 3);
          l.globalAlpha = 0.9 * (1 - k); l.fillStyle = i % 2 ? '#dcb0ff' : '#ffffff';
          l.fillRect(x, y, 1, 3 + (i % 2) * 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'twinpop') {   // a double bursts: its pale shape swells and thins out into lilac haze
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = Math.max(8, f.r * PPU);
        if (f.sprite && SP[f.sprite]) {
          const sp = SP[f.sprite][0], ek = eliteScale(f.sprite), dw = Math.round(sp.w * ek * (1 + k * 0.7)), dh = Math.round(sp.h * ek * (1 - k * 0.3));
          l.globalAlpha = 0.75 * (1 - k) * (1 - k);
          l.drawImage(f.flip ? sp.wf : sp.wn, Math.round(cx - dw / 2), Math.round(cy - dh / 2 - (ek - 1) * 4 - k * 6), dw, dh);
          l.globalAlpha = 1;
        }
        l.globalCompositeOperation = 'lighter'; glow(cx, cy, R * 1.8, 'rgba(214,170,255,A)', 0.55 * (1 - k)); l.globalCompositeOperation = 'source-over';
        l.strokeStyle = `rgba(220,180,255,${(0.8 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy + R * 0.5, R * (0.7 + k * 1.2), R * (0.7 + k * 1.2) * 0.5, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2 + 0.3, d = R * (0.4 + k * (1.1 + (i % 3) * 0.3)), z = i % 2 ? 3 : 2;
          l.globalAlpha = 0.9 * (1 - k); l.fillStyle = i % 3 ? '#b48ae6' : '#f0dcff';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.7 - k * 8), z, z);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'mucksplash') {   // Кикимора: the clump splats, mire flies out in drops
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2 + 0.2, d = 3 + k * (12 + (i % 3) * 4);
          l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#3a3220' : '#7c6a3e';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6 - Math.sin(k * Math.PI) * 6), 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'wardpop') {   // Рябиновый оберег: a berry bursts as it turns a blow aside, red juice and a leaf fly off, a ring flashes round the hero
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), hx = X(s.hero.x), hy = Y(s.hero.y);
        l.strokeStyle = `rgba(255,190,170,${(0.85 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(hx, hy, 11 + k * 9, (11 + k * 9) * 0.9, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2 + 0.4, d = 2 + k * (7 + (i % 3) * 3);
          l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#d8282a' : '#ff9a7a';
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.8 + k * k * 6), i % 3 ? 2 : 1, i % 3 ? 2 : 1);
        }
        l.fillStyle = '#4f8f3a'; l.fillRect(Math.round(cx + 2 + k * 8), Math.round(cy - 3 - k * 10 + k * k * 14), 2, 1);
        l.globalAlpha = 1;
      } else if (f.type === 'ropes') {   // Пленный стрелок cut free: bits of rope fly off and a green ring of joy goes up
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 12;
        l.strokeStyle = `rgba(170,240,130,${(0.8 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy + 10, 8 + k * 14, (8 + k * 14) * 0.45, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1 - k; l.fillStyle = '#c8a46a';
        for (let j = 0; j < 7; j++) { const a = j / 7 * Math.PI * 2 + 0.3, d = 3 + k * 12; l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.7 + k * k * 10), j % 2 ? 2 : 1, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'flailhit') {   // Цепной кистень struck hard: sparks spray on along its flight, a ring of dust where it hit
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - FLAIL.lift * PPU, a0 = Math.atan2(f.vy, f.vx), R = 3 + k * 7;
        l.strokeStyle = f.rage ? `rgba(255,120,90,${(0.8 * (1 - k)).toFixed(2)})` : `rgba(230,236,255,${(0.7 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy, R, R * 0.8, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1 - k;
        for (let j = 0; j < 6; j++) {
          const a = a0 + (j - 2.5) * 0.32, dd = 3 + k * (8 + (j % 3) * 4) * Math.min(1.6, f.big);
          l.fillStyle = f.rage ? (j % 2 ? '#ff6e5e' : '#ffcabd') : (j % 2 ? '#ffd27a' : '#ffffff');
          l.fillRect(Math.round(cx + Math.cos(a) * dd), Math.round(cy + Math.sin(a) * dd + k * k * 4), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'heelhit') {   // the shadow caught the hero: dark smoke bursts off him and a cold ring flies out
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = 6 + k * 16;
        l.strokeStyle = `rgba(170,150,255,${(0.8 * (1 - k)).toFixed(2)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy + 6, R, R * 0.45, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2 + 0.3, d = 3 + k * (10 + (i % 3) * 4);
          l.globalAlpha = 0.85 * (1 - k); l.fillStyle = i % 3 ? '#140e24' : '#4a3a86';
          l.fillRect(Math.round(cx + Math.cos(a) * d) - 1, Math.round(cy + Math.sin(a) * d * 0.7 - k * 6) - 1, 3, 3);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'shadepool') {   // a Теневая элита's pool shuts behind it
        const k = f.t / f.life, ek = eliteScale(f.sprite), sp = SP[f.sprite][0], cx = X(f.x), gy = Math.round(Y(f.y) + sp.h * ek / 2 - (ek - 1) * 4) - 2;
        const rx = Math.round((sp.w * ek * 0.42 + 4) * (1 - k) * (1 - k)) + 1;
        if (rx > 1) { pxEllipse(l, cx, gy, rx + 2, Math.max(1, rx * 0.36 + 1), '#4a2678'); pxEllipse(l, cx, gy, rx, Math.max(1, rx * 0.36), '#0c0614'); }
        l.globalAlpha = 1 - k; l.fillStyle = '#c58cff';
        for (let i = 0; i < 5; i++) l.fillRect(Math.round(cx - 8 + i * 4), Math.round(gy - 2 - k * (10 + (i % 3) * 6)), 1, 1);
        l.globalAlpha = 1;
      } else if (f.type === 'lordpool') {   // the pool of shadow the Lord rose out of shrinks shut, its last motes flying up
        const k = f.t / f.life, cx = X(f.x), gy = Y(f.y) + Math.round(SP.dusklord[0].h / 2) - 4, rx = Math.round(17 * (1 - k) * (1 - k)) + 1;
        if (rx > 1) {
          pxEllipse(l, cx, gy, rx + 3, Math.max(1, rx * 0.34 + 1.5), '#4a2678');
          pxEllipse(l, cx, gy, rx, Math.max(1, rx * 0.34), '#0c0614');
        }
        l.globalAlpha = 1 - k;
        for (let i = 0; i < 8; i++) {
          l.fillStyle = i % 3 ? '#c58cff' : '#f4e8ff';
          l.fillRect(Math.round(cx - 14 + i * 4 + Math.sin(i * 2.3) * 2), Math.round(gy - 2 - k * (16 + (i % 3) * 8)), i % 2 ? 2 : 1, i % 2 ? 2 : 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'thickfull') {   // В гуще, packed in all round: a gold ring runs out from the gauge, sparks fly off each arc
        const k = f.t / f.life, cx = X(s.hero.x), cy = Y(s.hero.y), R = CONFIG.omen.thick.r * PPU, n = CONFIG.omen.thick.cap;
        l.strokeStyle = `rgba(255,214,120,${(0.8 * (1 - k)).toFixed(3)})`; l.lineWidth = 2;
        l.beginPath(); l.arc(cx, cy, R + 16 * k, 0, Math.PI * 2); l.stroke(); l.lineWidth = 1;
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i + 0.5) / n * Math.PI * 2, d = R + 4 + 22 * k;
          l.fillStyle = `rgba(${i % 2 ? '255,240,190' : '255,150,70'},${(1 - k).toFixed(3)})`;
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 2, 2);
        }
      } else if (f.type === 'rime') {   // Иней: a ring of frost runs out from the hero's feet, a pale bloom of rime fading behind it, flakes along its edge
        const k = f.t / f.life, e = 1 - Math.pow(1 - Math.min(1, k / 0.55), 3), cx = Math.round(X(f.x)), cy = Math.round(Y(f.y) + 5), R = CONFIG.omen.rime.r * PPU * e, a = 1 - k;
        l.fillStyle = `rgba(200,236,255,${(0.16 * a).toFixed(3)})`; l.beginPath(); l.arc(cx, cy, R, 0, Math.PI * 2); l.fill();
        l.lineWidth = 3; l.strokeStyle = `rgba(24,52,104,${(0.45 * a).toFixed(3)})`; l.beginPath(); l.arc(cx, cy, R, 0, Math.PI * 2); l.stroke();
        l.lineWidth = 1.5; l.strokeStyle = `rgba(226,246,255,${(0.95 * a).toFixed(3)})`; l.beginPath(); l.arc(cx, cy, R, 0, Math.PI * 2); l.stroke(); l.lineWidth = 1;
        for (let i = 0; i < 14; i++) {   // flakes riding the edge: a little white cross with a blue rim
          const an = (i + (f.seed || 0) * 0.37) / 14 * Math.PI * 2, x = Math.round(cx + Math.cos(an) * R), y = Math.round(cy + Math.sin(an) * R);
          l.fillStyle = `rgba(120,190,255,${a.toFixed(3)})`; l.fillRect(x - 2, y, 5, 1); l.fillRect(x, y - 2, 1, 5);
          l.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);
        }
        for (let i = 0; i < 26; i++) {   // rime left on the ground inside the ring, twinkling out
          const q = ((i * 0.618 + (f.seed || 0) * 0.29) % 1), d = Math.sqrt((i * 0.377 + 0.13) % 1) * R, an = q * Math.PI * 2;
          if ((i + Math.floor(k * 12)) % 3 === 0) continue;
          l.fillStyle = `rgba(${i % 2 ? '255,255,255' : '170,220,255'},${(0.85 * a).toFixed(3)})`;
          l.fillRect(Math.round(cx + Math.cos(an) * d), Math.round(cy + Math.sin(an) * d), 1, 1);
        }
      } else if (f.type === 'closeburn') {   // Тесный круг: the dusk scorches the hero: a violet flare, sparks curling up
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4;
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 13, 'rgba(190,90,255,A)', 0.6 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 + f.x, d = 4 + 6 * k;
          l.fillStyle = `rgba(${i % 2 ? '230,190,255' : '170,90,240'},${(1 - k).toFixed(3)})`;
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6 - 12 * k), 1, 2);
        }
      } else if (f.type === 'numb') {   // Ледяная ворожея: a hex bursts on the hero: a cold flash, a ring of rime, shards of ice flung out
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 3;
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 14, 'rgba(150,215,255,A)', 0.7 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        l.strokeStyle = `rgba(220,248,255,${(1 - k).toFixed(3)})`; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy + 14, 6 + 14 * k, (6 + 14 * k) * 0.36, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2 + 0.3, d = 3 + 16 * Math.sqrt(k);
          l.fillStyle = i % 2 ? `rgba(191,232,255,${(1 - k).toFixed(3)})` : `rgba(255,255,255,${(1 - k).toFixed(3)})`;
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.8), i % 3 ? 1 : 2, 1);
        }
      } else if (f.type === 'iceblock') {   // a shot shatters on a shieldman's slab: a white flash, a brief arc of the slab lit, flecks of ice thrown back
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), a0 = Math.atan2(f.dy, f.dx);
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, 10, 'rgba(170,230,255,A)', 0.8 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        l.globalAlpha = 1 - k;
        l.strokeStyle = '#e8fbff'; l.lineWidth = 1;
        l.beginPath(); l.arc(cx, cy, 5 + 4 * k, a0 - 0.9, a0 + 0.9); l.stroke();
        for (let i = 0; i < 5; i++) {   // flecks fly back the way the shot came, then drop
          const a = a0 + (hash(i, f.seed) - 0.5) * 1.8, d = 4 + 14 * Math.sqrt(k) * (0.6 + hash(i + 5, f.seed) * 0.6);
          const qx = Math.round(cx + Math.cos(a) * d), qy = Math.round(cy + Math.sin(a) * d * 0.7 + 10 * k * k);
          l.fillStyle = '#2b73ad'; l.fillRect(qx, qy + 1, i % 3 ? 1 : 2, 1);
          l.fillStyle = i % 2 ? '#bfe8ff' : '#ffffff'; l.fillRect(qx, qy, i % 3 ? 1 : 2, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'shieldbreak') {   // the slab bursts: a flash, a ring of frost, chunks of ice flung out that tumble to the ground
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), a0 = Math.atan2(f.dy, f.dx);
        l.globalCompositeOperation = 'lighter';
        if (k < 0.35) glow(cx, cy, 22, 'rgba(160,225,255,A)', 0.9 * (1 - k / 0.35));
        l.globalCompositeOperation = 'source-over';
        l.globalAlpha = 1 - k;
        const r = 4 + 18 * Math.sqrt(k);
        l.strokeStyle = '#3a8cc4'; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy + 6, r, r * 0.55, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = '#e8fbff'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy + 5, r, r * 0.55, 0, Math.PI * 1.05, Math.PI * 1.95); l.stroke();
        for (let i = 0; i < 12; i++) {   // chunks: mostly towards the hero (the side the blow broke), some every way
          const a = i < 8 ? a0 + (hash(i, f.seed) - 0.5) * 2.4 : hash(i, f.seed) * 6.283;
          const v = 18 + 26 * hash(i + 4, f.seed), d = v * k, z = 22 * (0.5 + hash(i + 8, f.seed)) * k - 60 * k * k;
          const px = Math.round(cx + Math.cos(a) * d), py = Math.round(cy + Math.sin(a) * d * 0.6 - Math.max(z, -8));
          const big = i % 3 === 0, w = big ? 4 : 3, hh = big ? 3 : 2;   // a dark edge so the ice reads on snow too
          l.fillStyle = '#1c4f80'; l.fillRect(px - 1, py - 1, w, hh + 1);
          l.fillStyle = '#74c2ea'; l.fillRect(px, py, w - 2, hh - 1);
          l.fillStyle = i % 2 ? '#ffffff' : '#bfeeff'; l.fillRect(px, py - 1 + 1, 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'shock') {   // the hammer's wave rolls through the ground past the blow's circle: a low ridge of dust
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 4, r = (f.r0 + (f.r - f.r0) * Math.sqrt(k)) * PPU;
        l.globalAlpha = (1 - k) * 0.85;
        l.strokeStyle = f.big ? '#c8603a' : '#cdb88e'; l.lineWidth = 3;
        l.beginPath(); l.ellipse(cx, cy, r, r * 0.62, 0, 0, Math.PI * 2); l.stroke();
        l.strokeStyle = f.big ? '#ffb070' : '#f0e2c0'; l.lineWidth = 1;
        l.beginPath(); l.ellipse(cx, cy - 1, r, r * 0.62, 0, Math.PI * 1.05, Math.PI * 1.95); l.stroke();   // the lit top of the ridge
        l.fillStyle = f.big ? '#8a3a20' : '#9a8460';
        for (let i = 0; i < 14; i++) {   // grit kicked up off the ridge
          const a = i / 14 * 6.283 + hash(i, Math.floor(f.x * 7)) * 0.4, z = 7 * Math.sin(Math.PI * Math.min(1, k * 1.6));
          l.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.62 - z * (0.5 + hash(i, 3))), 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'pounce') {   // a wolf lands: a burst of ghost light, claw rakes and spirit sparks
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 3, r = f.r * PPU * (0.45 + 0.55 * Math.sqrt(k));
        const c1 = f.moon ? '#b9a6ff' : '#8fd0ff', c2 = f.moon ? '#f2ecff' : '#e8f8ff';
        l.globalAlpha = (1 - k) * 0.8;
        l.strokeStyle = c1; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy, r, r * 0.55, 0, 0, Math.PI * 2); l.stroke();
        l.fillStyle = c2;
        for (let i = 0; i < 3; i++) {   // three claw rakes across the spot
          const ox = (i - 1) * 4, len = Math.round(9 * Math.min(1, k * 4));
          for (let j = 0; j < len; j++) l.fillRect(Math.round(cx + ox - 4 + j * 0.9), Math.round(cy - 7 + j * 1.1), 1, 1);
        }
        l.fillStyle = c1;
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * 6.283 + hash(i, Math.floor(f.x * 5)) * 0.5, d = r * (0.7 + 0.5 * k), z = 9 * k * (1 - k) * 4 * hash(i + 5, 2);
          l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.55 - z), 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'idolfall') {   // an idol's time is up: it sinks back into the ground as chips of stone fly off it
        const k = f.t / f.life, sp = SP[f.gold ? 'idolGold' : 'idol'][0], sx = X(f.x), foot = Y(f.y) + 8, hgt = Math.max(1, Math.round(sp.h * (1 - k)));
        l.globalAlpha = 1 - k * 0.5;
        l.drawImage(sp.n, 0, 0, sp.w, hgt, Math.round(sx - sp.w / 2), foot - hgt + 1, sp.w, hgt);
        for (let i = 0; i < 7; i++) {
          const a = hash(i, f.seed) * Math.PI * 2, v = 10 + hash(i + 9, f.seed) * 14, z = 26 * k - 40 * k * k + 4;
          l.fillStyle = i % 3 === 0 ? (f.gold ? '#ffd54a' : '#868ca8') : (f.gold ? '#3e3652' : '#595d7c');
          l.fillRect(Math.round(sx + Math.cos(a) * v * k * 1.6), Math.round(foot - 8 + Math.sin(a) * v * k * 0.6 - z), 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'runefade') {   // the oldest rune lets go so a new one can be drawn
        spr(f.gold ? 'sigilMark' : 'runeMark', 0, X(f.x), Y(f.y), false, false, 0.8 * (1 - f.t / f.life));
      } else if (f.type === 'starland') {   // Падающая звезда strikes: a white burst, rays out of it and a scorched ring
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU;
        l.globalCompositeOperation = 'lighter';
        glow(cx, cy, R * (0.6 + k), 'rgba(200,230,255,A)', 0.8 * (1 - k));
        l.globalCompositeOperation = 'source-over';
        l.fillStyle = `rgba(255,255,255,${(1 - k).toFixed(3)})`;
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2 + 0.3, r0 = R * 0.3 * (1 + k), r1 = R * (0.5 + k * 0.9);
          for (let t = r0; t < r1; t += 2) l.fillRect(Math.round(cx + Math.cos(a) * t), Math.round(cy + Math.sin(a) * t * 0.6), 1, 1);
        }
        l.strokeStyle = `rgba(60,40,70,${(0.5 * (1 - k)).toFixed(3)})`; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy + 3, R * 0.7, R * 0.42, 0, 0, Math.PI * 2); l.stroke();
      } else if (f.type === 'strew') {   // Россыпь: the crystal flares, a ring of its colour runs out and six sparks fly off
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), r = f.r * PPU * (0.2 + 0.8 * Math.sqrt(k));
        glow(cx, cy, 14 * (1 - k) + 4, 'rgba(' + f.c + ',A)', 0.8 * (1 - k));
        l.globalAlpha = 1 - k;
        l.strokeStyle = 'rgb(' + f.c + ')'; l.lineWidth = 2;
        l.beginPath(); l.ellipse(cx, cy + 2, r, r * 0.72, 0, 0, Math.PI * 2); l.stroke();
        l.fillStyle = '#fffbe8';
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 + (f.x * 3 + f.y) % 1, d = r * 0.8;
          l.fillRect(Math.round(cx + Math.cos(a) * d) - 1, Math.round(cy + 2 + Math.sin(a) * d * 0.72) - 1, 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'ring') {
        const k = f.t / f.life, r = f.r * PPU * (0.25 + 0.75 * Math.sqrt(k));
        l.globalAlpha = 1 - k;
        l.strokeStyle = f.c; l.lineWidth = 2;
        l.beginPath(); l.ellipse(X(f.x), Y(f.y) + 4, r, r * 0.78, 0, 0, Math.PI * 2); l.stroke();
        l.globalAlpha = 1;
      } else if (f.type === 'fall') {   // a guardian falls: rays of its colour break out of it and turn slowly, a ring runs out
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y), grow = Math.min(1, f.t / 0.2), turn = (f.x * 7 + f.y * 3) % 6.283 + f.t * 0.45;
        l.fillStyle = f.c; l.globalAlpha = 0.5 * (1 - k) * (1 - k);
        for (let i = 0; i < 12; i++) {
          const a = turn + i / 12 * Math.PI * 2, len = (i % 2 ? 58 : 96) * grow * (1 + k * 0.25), w = 0.065;
          l.beginPath(); l.moveTo(cx, cy);
          l.lineTo(cx + Math.cos(a - w) * len, cy + Math.sin(a - w) * len * 0.8); l.lineTo(cx + Math.cos(a + w) * len, cy + Math.sin(a + w) * len * 0.8);
          l.closePath(); l.fill();
        }
        const hr = Math.round(16 * (1 - k) * grow);   // a white heart that shrinks away
        if (hr > 0) { l.globalAlpha = 0.85 * (1 - k); l.fillStyle = '#fffbe8'; l.beginPath(); l.arc(cx, cy, hr, 0, Math.PI * 2); l.fill(); }
        if (f.t < 0.5) {   // the blast ring, thick and quick
          const q = f.t / 0.5, R = 12 + 84 * Math.sqrt(q);
          l.globalAlpha = 1 - q; l.strokeStyle = f.c; l.lineWidth = 3;
          l.beginPath(); l.ellipse(cx, cy + 4, R, R * 0.78, 0, 0, Math.PI * 2); l.stroke();
        }
        l.globalAlpha = 1;
      }
    }
    for (const f of s.fx) {
      if (f.type === 'tongue') {   // a tongue of the holy flame lashing out past the circle: shoots out, then falls back
        const k = f.t / f.life, out = Math.min(1, k / 0.35), fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        const x0 = X(f.x), y0 = Y(f.y) + 2, x1 = X(f.tx), y1 = Y(f.ty) - 2, len = Math.hypot(x1 - x0, y1 - y0) || 1;
        const nx = -(y1 - y0) / len, ny = (x1 - x0) / len, col = f.phx ? ['#7a1236', '#d2304a', '#ff7a5a', '#ffd27a'] : ['#6e180c', '#ff7a24', '#ffc54a', '#fff3b8'];
        const steps = Math.ceil(len), reach = out * (k < 0.6 ? 1 : 1 - (k - 0.6) * 1.2), lit = Math.floor(f.t * 30);
        l.globalAlpha = fade;
        l.globalCompositeOperation = 'lighter';   // a warm glow along the tongue
        for (let i = 0; i <= steps * reach; i += 6) { const q = i / steps; glow(Math.round(x0 + (x1 - x0) * q), Math.round(y0 + (y1 - y0) * q), 7 - q * 3, f.phx ? 'rgba(255,80,110,A)' : 'rgba(255,150,50,A)', 0.35 * fade); }
        l.globalCompositeOperation = 'source-over';
        const pts = [];
        for (let i = 0; i <= steps * reach; i++) {
          const q = i / steps, wob = Math.sin(q * 8 + f.t * 40 + (f.seed || 0)) * 3 * q * (1 - q) * 2;
          pts.push([Math.round(x0 + (x1 - x0) * q + nx * wob), Math.round(y0 + (y1 - y0) * q + ny * wob), q < 0.3 ? 4 : q < 0.6 ? 3 : 2]);
        }
        l.fillStyle = col[0]; for (const [px, py, w] of pts) l.fillRect(px - (w >> 1) - 1, py - (w >> 1) - 1, w + 2, w + 2);   // dark rim first
        for (const [px, py, w] of pts) { l.fillStyle = col[1]; l.fillRect(px - (w >> 1), py - (w >> 1), w, w); }
        pts.forEach(([px, py, w], i) => { if (w > 2) { l.fillStyle = col[(i + lit) % 5 < 2 ? 3 : 2]; l.fillRect(px - (w >> 1) + 1, py - (w >> 1) + 1, w - 2, w - 2); } else if ((i + lit) % 3 === 0) { l.fillStyle = col[2]; l.fillRect(px, py, 1, 1); } });
        if (out >= 1 && k < 0.6) {   // it bites: a burst at the tip
          l.globalCompositeOperation = 'lighter'; glow(x1, y1, 9, f.phx ? 'rgba(255,90,110,A)' : 'rgba(255,170,60,A)', 0.55 * (1 - k / 0.6)); l.globalCompositeOperation = 'source-over';
          l.fillStyle = col[3];
          for (let i = 0; i < 4; i++) { const a = i * 1.57 + f.t * 9; l.fillRect(Math.round(x1 + Math.cos(a) * (2 + k * 8)), Math.round(y1 + Math.sin(a) * (2 + k * 8) * 0.7), 1, 1); }
        }
        l.globalAlpha = 1;
      } else if (f.type === 'quarrelloose') {   // the crossbow looses: dust kicked up at the nose, the string's snap in two short lines
        const k = f.t / f.life, x = X(f.x), y = Y(f.y), ux = Math.cos(f.a), uy = Math.sin(f.a);
        l.globalAlpha = 1 - k;
        for (let i = 0; i < 5; i++) { const a = f.a + Math.PI + (i - 2) * 0.5, r = 3 + k * 9; l.fillStyle = i % 2 ? '#d8c8a8' : '#f4ecd8'; l.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.7), 2, 1); }
        l.fillStyle = '#ffffff';
        for (const sd of [-3, 3]) for (let i = 2; i < 7; i++) l.fillRect(Math.round(x + ux * i - uy * sd), Math.round(y + uy * i + ux * sd), 1, 1);
        l.globalAlpha = 1;
      } else if (f.type === 'quarrelhit') {   // it went through: splinters and a spark flung on along its flight
        const k = f.t / f.life, x = X(f.x), y = Y(f.y);
        l.globalAlpha = 1 - k;
        for (let i = 0; i < 6; i++) {
          const a = f.a + (i - 2.5) * 0.32, r = 2 + k * (10 + i * 2);
          l.fillStyle = i % 3 === 0 ? '#fff2c8' : f.foe ? '#e0d6c0' : '#ff7a6a';
          l.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), i % 3 === 0 ? 2 : 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'arrowfoe') {   // Мёртвый стрелок: an arrow stuck in a foe that was in its way, quivering, a few chips off it
        const k = f.t / f.life, x = Math.round(X(f.x)), y = Math.round(Y(f.y)) - 4, ca = Math.cos(f.a), sa = Math.sin(f.a), wob = f.t < 0.25 ? Math.sin(f.t * 70) * (1 - f.t / 0.25) : 0;
        l.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        for (let i = 1; i <= 6; i++) {   // the shaft out behind the tip, then the fletching
          const px = Math.round(x - ca * i * PPU * 0.6 - sa * wob * i * 0.3), py = Math.round(y - sa * i * PPU * 0.6 + ca * wob * i * 0.3);
          l.fillStyle = i < 5 ? '#6a4a2a' : '#d8d0c0'; l.fillRect(px, py, 1, 1);
          if (i >= 5) { l.fillStyle = '#a89c88'; l.fillRect(px + (sa > 0 ? 1 : -1), py + (ca > 0 ? -1 : 1), 1, 1); }
        }
        if (k < 0.5) for (let i = 0; i < 3; i++) {   // chips of old bone
          const q = k / 0.5, an = f.a + Math.PI + (i - 1) * 0.8;
          l.fillStyle = '#e8e0cc'; l.fillRect(Math.round(x + Math.cos(an) * (2 + q * 6)), Math.round(y + Math.sin(an) * (2 + q * 6) + q * q * 4), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'rugland') {   // Шальной ковёр comes down: sand puffs out from under its edges
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 10;
        l.globalAlpha = (1 - k) * 0.9;
        for (let i = 0; i < 18; i++) {
          const a = i / 18 * Math.PI * 2, R = 20 + k * 16, x = Math.round(cx + Math.cos(a) * R), y = Math.round(cy + Math.sin(a) * R * 0.42 - Math.sin(Math.PI * k) * 4);
          l.fillStyle = i % 2 ? '#f2d8a0' : '#c89a5a'; l.fillRect(x - 1, y, k < 0.5 ? 3 : 2, k < 0.4 ? 2 : 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'rugfade') {   // a tame one comes apart into gold thread
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 6;
        spr('carpet', 6, cx, cy, f.flip, false, Math.max(0, 1 - k * 1.8));
        for (let i = 0; i < 24; i++) { const u = hash(i, 21), x = Math.round(cx - 20 + u * 40 + Math.sin(k * 6 + i) * 2), y = Math.round(cy - 5 + hash(i, 23) * 12 - k * (8 + hash(i, 25) * 16)); l.globalAlpha = 1 - k; l.fillStyle = i % 3 ? '#ffd870' : '#d8504c'; l.fillRect(x, y, 2, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'gfeather') {   // Гуси: feathers fly: thrown up, then they sway down
        const k = f.t / f.life;
        for (let i = 0; i < f.n; i++) {
          const a = hash(i, f.seed) * 6.28, R = (3 + hash(i, f.seed + 1) * 11) * PPU * (1 - (1 - k) * (1 - k)), z = 10 + Math.sin(Math.PI * Math.min(1, k * 1.6 + 0.1)) * (8 + hash(i, f.seed + 2) * 12) - k * 8, w = Math.sin(k * 9 + i * 1.7);
          featherAt(Math.round(X(f.x) + Math.cos(a) * R + w * 3), Math.round(Y(f.y) + Math.sin(a) * R * 0.5 - z + 8), w, k < 0.7 ? 1 : (1 - k) / 0.3);
        }
      } else if (f.type === 'locrise') {   // Саранча: chaff and bits of ear thrown up where a swarm leaves the ground or comes down
        const k = f.t / f.life;
        for (let i = 0; i < 16; i++) {
          const a = hash(i, f.seed) * 6.28, R = (4 + hash(i, f.seed + 1) * 14) * PPU * (0.5 + k * 0.7), z = Math.sin(Math.PI * Math.min(1, k * 1.15)) * (6 + hash(i, f.seed + 2) * 12);
          const x = Math.round(X(f.x) + Math.cos(a) * R), y = Math.round(Y(f.y) + 5 + Math.sin(a) * R * 0.55 - z);
          l.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4;
          l.fillStyle = '#5a3c14'; l.fillRect(x, y + 1, 2, 1); l.fillStyle = i % 3 ? '#f2d078' : '#fff2b8'; l.fillRect(x, y, i % 2 ? 2 : 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'locpeck') {   // Саранча: a rook has one: the beak's flash, a green leg and a wing falling
        const k = f.t / f.life, x = Math.round(X(f.x)), y = Math.round(Y(f.y));
        if (k < 0.3) { l.fillStyle = '#ffffff'; l.fillRect(x - 2, y, 5, 1); l.fillRect(x, y - 2, 1, 5); }
        l.globalAlpha = 1 - k * k;
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + 0.4, R = 3 + k * (7 + i % 3 * 3);
          l.fillStyle = i % 2 ? '#2a4a18' : '#a8d850'; l.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y + Math.sin(a) * R * 0.7 + k * k * 9), i % 3 ? 1 : 2, i % 3 ? 2 : 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'harvcut') {   // Жница's sickle cut: a pale slash across its way, a few red (or straw) flecks flung on
        const k = f.t / f.life, x = X(f.x), y = Y(f.y), ca = Math.cos(f.a), sa = Math.sin(f.a);
        l.globalAlpha = 1 - k;
        for (let i = -4; i <= 4; i++) {   // the slash, bowed a little
          const bow = (16 - i * i) * 0.12, px = x + ca * i * 1.2 - sa * bow, py = y + sa * i * 1.2 + ca * bow;
          l.fillStyle = Math.abs(i) < 2 ? '#ffffff' : '#c8d2e6'; l.fillRect(Math.round(px), Math.round(py), 1, 1);
        }
        for (let i = 0; i < 5; i++) {
          const a = f.a + (i - 2) * 0.4, r = 3 + k * (8 + i * 2);
          l.fillStyle = f.foe ? '#e8d6a8' : '#ff6a5a'; l.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'serpfall') {   // its reaper fell: the sickle drops and lies in the stubble, then fades
        const k = f.t / f.life, x = X(f.x), y = Y(f.y) + Math.min(1, f.t / 0.2) * 6;
        l.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        pxEllipse(l, x, Y(f.y) + 8, 3, 1, 'rgba(10,6,14,0.35)');
        spr('serp', 1, x, y, false, false);
        l.globalAlpha = 1;
      } else if (f.type === 'quarrelstuck') {   // spent, it sticks in the ground at the end of its flight, quivering, then fades
        const k = f.t / f.life, x = Math.round(X(f.x)), y = Math.round(Y(f.y)) + 4, dx = Math.cos(f.a) >= 0 ? 1 : -1, wob = f.t < 0.4 ? Math.round(Math.sin(f.t * 60) * (1 - f.t / 0.4)) : 0;
        l.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        l.fillStyle = 'rgba(30,20,14,0.35)'; l.fillRect(x - 2, y, 5, 1);
        for (let i = 0; i < 8; i++) { const px = x - dx * Math.round(i * 0.7) + (i > 4 ? wob : 0), py = y - i; l.fillStyle = i < 6 ? '#3a2414' : '#d8483a'; l.fillRect(px, py, 1, 1); l.fillStyle = i < 6 ? '#8a5a30' : '#f0e6d0'; l.fillRect(px + dx, py, 1, 1); }
        l.globalAlpha = 1;
      } else if (f.type === 'sunsear') {   // Солнцелов's light burns: a white-hot fleck, a puff of smoke going up, sparks (more on the hero)
        const k = f.t / f.life, x = Math.round(X(f.x)), y = Math.round(Y(f.y)), n = f.foe ? 2 : 4;
        if (k < 0.3) { l.fillStyle = '#fffbe0'; l.fillRect(x - 1, y - 1, 3, 2); }
        l.globalAlpha = 1 - k;
        l.fillStyle = '#6a5e52'; l.fillRect(x - 1, Math.round(y - 3 - k * 10), 2, 2); l.fillRect(x + 1, Math.round(y - 6 - k * 12), 1, 1);
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.7;
          l.fillStyle = i % 2 ? '#ffd27a' : '#ff8a30';
          l.fillRect(Math.round(x + Math.cos(a) * k * 9), Math.round(y + Math.sin(a) * k * 9 + k * k * 6), 1, 1);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'graze') {   // a foe's shot just missed the hero: pale wind streaks trail it as it flies on
        const k = f.t / f.life, vl = Math.hypot(f.vx, f.vy) || 1, ux = f.vx / vl, uy = f.vy / vl;
        const hx = X(f.x + f.vx * f.t), hy = Y(f.y + f.vy * f.t), len = 14 + k * 10;
        l.globalAlpha = 1 - k * k;
        for (const [sd, from] of [[-3.5, 5], [0, 8], [3.5, 5]]) {   // three speed lines, the middle one starting further back
          for (let i = from; i < len + (sd ? 0 : 4); i++) {
            const px = Math.round(hx - ux * i - uy * sd), py = Math.round(hy - uy * i + ux * sd);
            l.fillStyle = i < from + 5 ? '#ffffff' : '#bfe6ff'; l.fillRect(px, py, 1, 1);
          }
        }
        l.globalAlpha = 1;
      } else if (f.type === 'ringhit') {   // the ring struck the hero: a sharp white ring and violet chips flying off
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalAlpha = 1 - k;
        l.strokeStyle = '#f2ecff'; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, 4 + k * 14, 2 + k * 7, 0, 0, Math.PI * 2); l.stroke();
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, d = 3 + k * 12; l.fillStyle = i % 2 ? '#d4c0ff' : '#9a72e8'; l.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy - 4 + Math.sin(a) * d * 0.6 - k * 4), 2, 2); }
        l.globalAlpha = 1;
      } else if (f.type === 'bindsnap') {   // a chain snaps: a spark, and its links fly apart and drop
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
        l.globalCompositeOperation = 'lighter'; glow(cx, cy, 8 + k * 10, 'rgba(255,180,70,A)', 0.55 * (1 - k)); l.globalCompositeOperation = 'source-over';
        l.globalAlpha = 1 - k * k;
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 + 0.4, d = 3 + k * 13, px = Math.round(cx + Math.cos(a) * d), py = Math.round(cy + Math.sin(a) * d * 0.7 + k * k * 12);
          l.fillStyle = CHAIN_DARK; l.fillRect(px - 1, py - 1, 3, 3);
          l.fillStyle = i % 2 ? CHAIN_HI : CHAIN_LO; l.fillRect(px - 1, py - 1, 2, 2);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'mend') {   // a healed foe: pink crosses float up off it
        const k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - f.r * PPU;
        l.globalAlpha = 1 - k * k;
        for (let i = 0; i < 3; i++) {
          const q = Math.min(1, k * 1.4 + i * 0.12), px = Math.round(cx + (i - 1) * 5 + Math.sin(q * 6 + i) * 1.5), py = Math.round(cy - 2 - q * 14 - i * 3);
          l.fillStyle = '#120a1c'; l.fillRect(px - 2, py - 1, 5, 3); l.fillRect(px - 1, py - 2, 3, 5);
          l.fillStyle = i === 1 ? '#ffffff' : '#ff9ad0'; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
        }
        l.globalAlpha = 1;
      } else if (f.type === 'spark') {
        l.globalAlpha = 1 - f.t / f.life;
        l.fillStyle = f.c;
        const sz = f.t < f.life * 0.4 ? 2 : 1;
        l.fillRect(X(f.x), Y(f.y), sz, sz);
        l.globalAlpha = 1;
      } else if (f.type === 'zap') {
        const rng = makeRng(f.seed + Math.floor(s.t * 30));
        const tx = X(f.x), ty = Y(f.y);
        const chain = f.fromX !== undefined;
        const sx0 = chain ? X(f.fromX) : tx + (rng() - 0.5) * 30, sy0 = chain ? Y(f.fromY) : 0;
        const pts = [[sx0, sy0]];
        const steps = chain ? 5 : 9;
        for (let i = 1; i <= steps; i++) {
          const k = i / steps;
          pts.push([sx0 + (tx - sx0) * k + (i < steps ? (rng() - 0.5) * (chain ? 8 : 14) : 0), sy0 + (ty - sy0) * k]);
        }
        const fade = 1 - f.t / f.life;
        l.globalAlpha = fade;
        for (const [col, wdt] of [['rgba(90,170,255,0.45)', 5], ['rgba(170,225,255,0.9)', 2], ['#ffffff', 1]]) {
          l.strokeStyle = col; l.lineWidth = wdt; l.beginPath();
          pts.forEach(([x, y], i) => i ? l.lineTo(x, y) : l.moveTo(x, y)); l.stroke();
        }
        l.globalAlpha = 1;
        l.globalCompositeOperation = 'lighter';
        glow(tx, ty, 16 * fade + 6, 'rgba(200,230,255,A)', 0.8);
        l.globalCompositeOperation = 'source-over';
      }
    }
    // Падающая звезда in the sky: a white head with a long tail streaking down to where it will strike, and a ring
    // on the ground there that closes in as it comes
    if (s.star && !s.over) {
      const st = s.star, F = CONFIG.starfall, k = Math.max(0, Math.min(1, 1 - (st.at - s.t) / F.fall)), cx = X(st.x), cy = Y(st.y);
      const R = F.r * PPU * (1.6 - 0.6 * k);
      l.strokeStyle = `rgba(220,240,255,${(0.3 + 0.5 * k).toFixed(3)})`; l.lineWidth = 1;
      l.beginPath(); l.ellipse(cx, cy + 3, R, R * 0.6, 0, 0, Math.PI * 2); l.stroke();
      const sx = cx - 90 * (1 - k), sy = cy - 260 * (1 - k);   // it comes in steeply from up and to the left
      l.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 14; i++) {
        const q = i / 14, tx = sx - 90 * 0.22 * q * 3, ty = sy - 260 * 0.22 * q * 3;
        glow(tx, ty, 9 - i * 0.5, 'rgba(170,210,255,A)', 0.5 * (1 - q));
      }
      glow(sx, sy, 16, 'rgba(230,245,255,A)', 0.9);
      l.globalCompositeOperation = 'source-over';
      l.fillStyle = '#ffffff'; l.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 3, 3);
    }

    if (opt.nums) for (const f of s.fx) if (f.type === 'num') {
      l.globalAlpha = f.t < f.life * 0.6 ? 1 : 1 - (f.t - f.life * 0.6) / (f.life * 0.4);
      if (f.gold || f.heal || f.starve) digits(X(f.x), Y(f.y) - 12, f.v, f.heal ? '#7be37f' : f.starve ? '#ff8a4a' : '#ffd54a');   // gold picked up, health back, health hunger took
      else if (f.crit) digits(X(f.x), Y(f.y) - 10 - Math.round(Math.max(0, 0.1 - f.t) * 30), f.v, f.charm ? '#7ff0c8' : f.ward ? '#9cc8ff' : f.bound ? '#f0a850' : '#ff9a3c', 2);
      else digits(X(f.x), Y(f.y) - 6, f.v, f.jolt ? '#a6ffe6' : f.snow ? '#b9efff' : f.charm ? '#7ff0c8' : f.ward ? '#9cc8ff' : f.bound ? '#f0a850' : f.plate ? '#b8bcc8' : f.tick ? (f.hot > s.t ? '#ff9a3c' : '#ffcf9e') : f.v >= 30 ? '#ffd54a' : '#ffffff');   // peach: the flame's ticks, counted up (orange a moment after a double one)   // blue: the hit went into a ward; grey: into rusty plate; jade: it glanced off a charm
      l.globalAlpha = 1;
    }
    for (const w of s.weapons) if (w.echoes && !s.over) for (const c of w.echoes) drawEcho(s, c, X, Y);
    for (const f of s.fx) if (f.type === 'sewcut') sewFall(f, X, Y); else if (f.type === 'sewheap') {   // Портновская игла: over the heap a knot is tied, and rises
      const k = f.t / f.life, x = X(f.x), y = Y(f.y) - 5 - Math.round(9 * k * k), z = k < 0.12 ? 1 : 0;
      spr('sewKnot', (f.gold ? 2 : 0) + z, x, y, false, false, Math.min(1, (1 - k) * 2.2));
    }
    for (const w of s.weapons) if (w.needles && !s.over) for (const c of w.needles) drawNeedle(s, c, X, Y);
    for (const w of s.weapons) if (w.hares && !s.over) for (const c of w.hares) drawHare(s, w, c, X, Y);   // Солнечный зайчик: light, so nothing hides it, the numbers neither
    for (const f of s.fx) if (f.type === 'debtcut' || f.type === 'debthalf' || f.type === 'debtpay') {   // Отсрочка: a line struck off, the half gone, the debt called in
      const q = f.t / f.life, side = h.facing < 0 ? -1 : 1, bx = X(h.x) + side * BILL_AT[0], by = Y(h.y) - heroUp(s) + BILL_AT[1];
      if (f.type === 'debtcut') {   // a scrap of parchment flies off
        const x = Math.round(bx + side * (3 + q * 12)), y = Math.round(by - 2 + (f.n % 3) * 3 - 10 * q + 16 * q * q);
        l.globalAlpha = 1 - q * q; l.fillStyle = '#120a1c'; l.fillRect(x - 1, y - 1, 4, 3); l.fillStyle = f.n % 2 ? '#fff4d2' : '#ecd9a8'; l.fillRect(x, y, 2, 1);
      } else if (f.type === 'debthalf') {   // a green stamp of light round the bill
        const r = 6 + q * 12;
        l.globalCompositeOperation = 'lighter'; glow(bx, by, 14, 'rgba(130,240,120,A)', 0.7 * (1 - q)); l.globalCompositeOperation = 'source-over';
        l.globalAlpha = 1 - q; l.strokeStyle = '#b8f0a0'; l.lineWidth = 1; l.beginPath(); l.arc(bx, by, r, 0, Math.PI * 2); l.stroke();
        l.fillStyle = '#e8ffd8'; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.4; l.fillRect(Math.round(bx + Math.cos(a) * (r + 2)), Math.round(by + Math.sin(a) * (r + 2)), 1, 1); }
      } else {   // the bill bursts into red scraps, what was left of the wound rises off him
        const k = Math.min(1, q * 1.6);
        if (k < 1) {
          l.globalCompositeOperation = 'lighter'; glow(X(f.x), Y(f.y), 16, 'rgba(255,60,50,A)', 0.55 * (1 - k)); l.globalCompositeOperation = 'source-over';
          for (let i = 0; i < 8; i++) {
            const a = i / 8 * Math.PI * 2 + 0.3, d = 4 + 13 * Math.sqrt(k), x = Math.round(bx + Math.cos(a) * d), y = Math.round(by + Math.sin(a) * d * 0.8 + 10 * k * k);
            l.globalAlpha = 1 - k; l.fillStyle = i % 3 === 0 ? '#d02a34' : i % 3 === 1 ? '#ffb060' : '#ecd9a8'; l.fillRect(x, y, i % 2 ? 2 : 1, 1);
          }
        }
        l.globalAlpha = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4;
        digits(X(f.x), Y(f.y) - 25 - Math.round(q * 9), '-' + f.n, f.t < 0.08 ? '#ffffff' : '#ff5a4a', 2);
      }
      l.globalAlpha = 1;
    }
    for (const f of s.fx) if (f.type === 'helmcount') {   // Шлем латника: how many one kick struck
      const q = f.t / f.life;
      l.globalAlpha = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4; digits(X(f.x), Y(f.y) - 12 - Math.round(q * 8), '×' + f.n, f.t < 0.08 ? '#ffffff' : f.n > 9 ? '#ff9a3c' : '#ffd54a', 2); l.globalAlpha = 1;
    }
    // Серия: a mark reached, «×100» swells in over the hero, rises and fades, a ring of its colour runs out at his feet
    for (const f of s.fx) if (f.type === 'streak') {
      const q = f.t / f.life, c = STREAK_TINT[Math.min(STREAK_TINT.length - 1, f.tier - 1)], hx = X(h.x), hy = Y(h.y);
      if (q < 0.4) {
        const r = 10 + q / 0.4 * 44;
        l.globalAlpha = 0.75 * (1 - q / 0.4); l.strokeStyle = c; l.lineWidth = 2;
        l.beginPath(); l.ellipse(hx, hy + 12, r, r * 0.4, 0, 0, Math.PI * 2); l.stroke();
      }
      l.globalAlpha = q < 0.7 ? 1 : 1 - (q - 0.7) / 0.3;
      digits(hx, hy - 34 - Math.round(Math.min(1, q * 1.6) * 12), '×' + f.n, f.t < 0.08 ? '#ffffff' : c, f.t < 0.16 ? 3 : 2);
      l.globalAlpha = 1;
    }

    // atmosphere
    l.drawImage(vignette, 0, 0);
    // low health: below 30% dark blood seeps in from the edges, deeper as it falls, and throbs at each heartbeat;
    // healed, it drains away. Without flashes it stays still
    const hpf = h.hp / h.maxHp, want = s.over || !(hpf < LOW_HP) ? 0 : 0.35 + 0.65 * Math.min(1, (LOW_HP - hpf) / 0.22);
    danger += (want - danger) * Math.min(1, fdt * (want > danger ? 6 : 2.5));
    if (danger > 0.01) {
      l.globalAlpha = Math.min(1, danger * (opt.flash ? 0.5 + 0.5 * heartPulse() : 0.7)); l.drawImage(bloodVig, 0, 0); l.globalAlpha = 1;
    }
    if (h.hurt > 0) { l.fillStyle = 'rgba(224,67,63,0.15)'; l.fillRect(0, 0, W, H); }
    if (s.raining || (s.rainEnd && s.t - s.rainEnd < 1.5)) {   // Огненный дождь: the sky reddens and ash drifts down
      const k = s.raining ? Math.min(1, (s.t - (s.rainEnd - CONFIG.meteor.dur)) / 1.2, (s.rainEnd - s.t) / 1.2 + 0.4) : Math.max(0, 1 - (s.t - s.rainEnd) / 1.5) * 0.4;
      l.fillStyle = `rgba(255,80,30,${(0.09 * k).toFixed(3)})`; l.fillRect(0, 0, W, H);
      for (let i = 0; i < 28; i++) {
        const x = (i * 53.7 + s.t * (14 + i % 5 * 3)) % (W + 20) - 10, y = (i * 97.3 + s.t * (40 + i % 7 * 6)) % (H + 20) - 10;
        l.fillStyle = i % 4 ? `rgba(255,160,70,${(0.55 * k).toFixed(3)})` : `rgba(255,236,160,${(0.7 * k).toFixed(3)})`;
        l.fillRect(Math.round(x), Math.round(y), 1, 1 + (i % 3 === 0));
      }
    }
    if (s.alarm > 0) {   // Набат: the edges burn red, and each stroke of the bell rolls out from the hero
      const since = s.t - (s.tollT - CONFIG.alarm.toll), p = Math.max(0, 1 - since / 0.9);
      l.globalAlpha = s.alarm * (0.45 + 0.55 * p); l.drawImage(alarmVig, 0, 0); l.globalAlpha = 1;
      for (let i = 0; i < 2; i++) {
        const q = (since - i * 0.18) / 1.1;
        if (q <= 0 || q >= 1) continue;
        l.strokeStyle = `rgba(255,${150 + i * 40},90,${(0.55 * (1 - q) * s.alarm).toFixed(3)})`; l.lineWidth = 2 - i;
        l.beginPath(); l.ellipse(Math.round(X(h.x)), Math.round(Y(h.y)) - 6, 14 + q * 150, (14 + q * 150) * 0.7, 0, 0, Math.PI * 2); l.stroke();
      }
    }
    if (s.tide > 0) {   // Прилив: a cold drizzle slants down over the marsh
      l.fillStyle = `rgba(175,205,215,${(0.4 * s.tide).toFixed(3)})`;
      for (let i = 0; i < 60; i++) {
        const x = wrap(hash(i, 61) * 1607 - s.t * 18 - camX * 1.1, W + 20) - 10, y = wrap(hash(i, 67) * 1409 + s.t * 120 - camY * 1.1, H + 20) - 10;
        l.fillRect(Math.round(x), Math.round(y), 1, 3); l.fillRect(Math.round(x) - 1, Math.round(y) + 3, 1, 2);
      }
      l.fillStyle = `rgba(20,50,45,${(0.08 * s.tide).toFixed(3)})`; l.fillRect(0, 0, W, H);
    }
    if (s.wind) {   // Метель: haze from the edges and snow driven sideways in streaks
      const k = Math.abs(s.wind), dir = Math.sign(s.wind);
      l.globalAlpha = k; l.drawImage(whiteout, 0, 0); l.globalAlpha = 1;
      l.fillStyle = `rgba(230,240,255,${(0.07 * k).toFixed(3)})`; l.fillRect(0, 0, W, H);
      for (let i = 0; i < 80; i++) {
        const len = 4 + (i % 5) * 2, x = wrap(hash(i, 51) * 1777 + windAcc * (1.6 + (i % 3) * 0.5) - camX * 1.2, W + 40) - 20;
        const y = wrap(hash(i, 53) * 1543 + s.t * (10 + i % 5 * 4) + Math.sin(s.t * 2 + i) * 3 - camY * 1.2, H + 10) - 5;
        const sx = Math.round(x - (dir > 0 ? len : 0)), sy = Math.round(y);
        l.fillStyle = `rgba(90,110,160,${(0.22 * k).toFixed(3)})`; l.fillRect(sx, sy + 1, len, 1);   // a faint shadow so it shows on snow
        l.fillStyle = `rgba(255,255,255,${((i % 3 ? 0.6 : 0.95) * k).toFixed(3)})`; l.fillRect(sx, sy, len, 1);
        if (i % 7 === 0) l.fillRect(sx + (dir > 0 ? len - 2 : 0), sy - 1, 2, 1);   // the flake at the head of the streak
      }
    }
    if (s.freezeT > 0) {   // Ледяная печать: frosted edges while the world stands still
      const k = Math.min(1, s.freezeT / 0.6);
      l.fillStyle = `rgba(170,225,255,${(0.1 * k).toFixed(3)})`; l.fillRect(0, 0, W, H);
      l.fillStyle = `rgba(220,245,255,${(0.35 * k).toFixed(3)})`;
      l.fillRect(0, 0, W, 3); l.fillRect(0, H - 3, W, 3); l.fillRect(0, 0, 3, H); l.fillRect(W - 3, 0, 3, H);
    }
    if (s.drumT > 0) {   // Боевой барабан: warm edges throb to the beat while the weapons run fast (steady with flashes off)
      const k = Math.min(1, s.drumT), q = 1 - (s.t % DRUM_BEAT) / DRUM_BEAT;
      l.fillStyle = `rgba(255,150,60,${((opt.flash ? 0.12 + 0.3 * q * q : 0.2) * k).toFixed(3)})`;
      l.fillRect(0, 0, W, 3); l.fillRect(0, H - 3, W, 3); l.fillRect(0, 0, 3, H); l.fillRect(W - 3, 0, 3, H);
    }
    if (s.closeR > 0) closingRing(s, X, Y);   // Испытание «Тесный круг»
    if (moonTrial(s)) {   // Испытание «Кровавая луна»: while it is up, red moonlight pours down from the top and red motes drift
      const P = moonPhase(s.t), k = P.up ? Math.min(1, (s.t - P.start) / 1.2, P.left / 1.2) : 0;
      if (k > 0) {
        if (!moonGrad || moonGrad.h !== H) { moonGrad = l.createLinearGradient(0, 0, 0, H); moonGrad.addColorStop(0, 'rgba(190,20,50,0.30)'); moonGrad.addColorStop(0.45, 'rgba(150,10,40,0.16)'); moonGrad.addColorStop(1, 'rgba(110,0,30,0.22)'); moonGrad.h = H; }
        l.globalAlpha = k; l.fillStyle = moonGrad; l.fillRect(0, 0, W, H); l.globalAlpha = 1;
        for (let i = 0; i < 24; i++) {
          const x = wrap(hash(i, 71) * 1301 + Math.sin(s.t * 0.7 + i) * 6 - camX * 1.05, W + 10) - 5, y = wrap(hash(i, 73) * 1709 - s.t * (8 + i % 4 * 3) - camY * 1.05, H + 10) - 5;
          l.fillStyle = `rgba(${i % 3 ? '255,70,90' : '255,190,190'},${(0.6 * k).toFixed(3)})`; l.fillRect(Math.round(x), Math.round(y), 1, 1);
        }
        l.fillStyle = `rgba(255,60,80,${(0.35 * k).toFixed(3)})`;   // and the edges glow red
        l.fillRect(0, 0, W, 2); l.fillRect(0, H - 2, W, 2); l.fillRect(0, 0, 2, H); l.fillRect(W - 2, 0, 2, H);
      }
    }
    if (s.numbT > 0) {   // Ледяная ворожея: numb hands: frost creeps in from the corners of the screen while the weapons run slow
      const k = Math.min(1, s.numbT / 0.6), grow = Math.min(1, (ENEMIES.frostwitch.numb.t - s.numbT + 0.25) / 0.35);
      l.fillStyle = `rgba(170,220,255,${(0.16 * k).toFixed(3)})`;
      l.fillRect(0, 0, W, 3); l.fillRect(0, H - 3, W, 3); l.fillRect(0, 0, 3, H); l.fillRect(W - 3, 0, 3, H);
      l.lineWidth = 1;
      for (let c = 0; c < 4; c++) {
        const cx = c % 2 ? W : 0, cy = c < 2 ? 0 : H, sx2 = c % 2 ? -1 : 1, sy2 = c < 2 ? 1 : -1;
        for (let i = 0; i < 7; i++) {   // jagged frost spikes fanning out of the corner, each with a twig
          const a = (i + 0.5) / 7 * Math.PI / 2 + (hash(i, c) - 0.5) * 0.15, L = (22 + hash(c, i + 9) * 36) * grow;
          const ex = cx + Math.cos(a) * L * sx2, ey = cy + Math.sin(a) * L * sy2, mx = cx + Math.cos(a) * L * 0.55 * sx2, my = cy + Math.sin(a) * L * 0.55 * sy2;
          for (const [c2, lw, al] of [['40,80,140', 3, 0.4], ['215,242,255', 1, 0.85]]) {   // a dark edge under it, so it shows on snow too
            l.strokeStyle = `rgba(${c2},${(al * k).toFixed(3)})`; l.lineWidth = lw;
            l.beginPath(); l.moveTo(cx, cy); l.lineTo(ex, ey);
            l.moveTo(mx, my); l.lineTo(mx + Math.cos(a + 0.7) * L * 0.25 * sx2, my + Math.sin(a + 0.7) * L * 0.25 * sy2); l.stroke();
          }
        }
        l.lineWidth = 1;
        l.fillStyle = `rgba(110,170,235,${(0.22 * k).toFixed(3)})`;
        l.beginPath(); l.moveTo(cx, cy); l.arc(cx, cy, 30 * grow, c === 0 ? 0 : c === 1 ? Math.PI / 2 : c === 2 ? -Math.PI / 2 : Math.PI, (c === 0 ? 0 : c === 1 ? Math.PI / 2 : c === 2 ? -Math.PI / 2 : Math.PI) + Math.PI / 2); l.fill();
      }
    }
    if (opt.flash) for (const f of s.fx) if (f.type === 'flash') { l.fillStyle = `rgba(${f.c},${(0.45 * (1 - f.t / f.life)).toFixed(3)})`; l.fillRect(0, 0, W, H); }

    // arrows toward an off-screen boss (red) and a waiting altar (violet). They keep below the HUD rows (clock, kills,
    // boss and vow bars) and off the dash button: something hidden under the HUD counts as off screen too
    const k = dpr / scale, top = Math.min(H * 0.4, Math.ceil(opt.hudTop * k)), db = opt.dashBox;
    const edgeSpot = (bx, by, m) => {
      const cx = W / 2, cy = H / 2, dx = bx - cx, dy = by - cy;
      const t = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (dy < 0 ? cy - top - m : H - cy - m) / Math.abs(dy || 1e-6));
      let ax = cx + dx * t, ay = cy + dy * t;
      if (db) {   // under the dash button: slide along the edge, away from its corner
        const l0 = db.left * k - 6, r0 = db.right * k + 6, t0 = db.top * k - 6, b0 = db.bottom * k + 6;
        if (ax > l0 && ax < r0 && ay > t0 && ay < b0) {
          if (ay > H - m - 1) ax = ax > W / 2 ? l0 : r0;
          else ay = t0;
        }
      }
      // under a banner or a pop-up (they hang below the HUD, over the top edge): step down below it while it shows,
      // with the picture still clear of it, and glide there and back. They stack, so the lower one is looked at after the upper
      const under = cs => { let y = ay; for (const c of cs) if (ax > c.left * k - 10 && ax < c.right * k + 10 && y > c.top * k - m && y < c.bottom * k + m) y = c.bottom * k + m; return y; };
      const g = Math.min(1, (performance.now() - coversAt) / 220), e = g * g * (3 - 2 * g);
      ay = e >= 1 ? under(opt.covers) : under(coversWere) + (under(opt.covers) - under(coversWere)) * e;
      return [ax, ay];
    };
    const edgeArrow = (wx, wy, col, m, pic, big = 1) => {
      const bx = X(wx), by = Y(wy);
      if (bx >= 0 && by >= top && bx <= W && by <= H) return false;
      const [ax, ay] = edgeSpot(bx, by, m), a = Math.atan2(by - ay, bx - ax);
      const pulse = (1 + Math.sin(s.t * 8) * 0.15) * big;
      l.save(); l.translate(Math.round(ax), Math.round(ay)); l.rotate(a); l.scale(pulse, pulse);
      l.fillStyle = '#120a1c'; l.beginPath(); l.moveTo(9, 0); l.lineTo(-6, -7); l.lineTo(-3, 0); l.lineTo(-6, 7); l.closePath(); l.fill();
      l.fillStyle = col; l.beginPath(); l.moveTo(7, 0); l.lineTo(-4, -5); l.lineTo(-1.5, 0); l.lineTo(-4, 5); l.closePath(); l.fill();
      l.restore();
      if (pic) {   // what waits there, beside the tip, on a dark badge ringed in the arrow's colour: a sign, not a thing lying on the field
        const sp = SP[pic][0], r = Math.ceil(Math.max(sp.w, sp.h) / 2) + 2, off = r + 9;
        const px = Math.round(ax - Math.cos(a) * off), py = Math.round(ay - Math.sin(a) * off + Math.sin(s.t * 3) * 1.5);
        pxEllipse(l, px, py, r + 1, r + 1, '#120a1c'); pxEllipse(l, px, py, r, r, col); pxEllipse(l, px, py, r - 1, r - 1, '#241538');
        l.drawImage(sp.n, Math.round(px - sp.w / 2), Math.round(py - sp.h / 2));
      }
      return true;
    };
    if (s.boss && !s.over) edgeArrow(s.boss.x, s.boss.y, '#e0433f', 22, null, 1.4 * (1 + 0.5 * Math.exp(-(performance.now() - thumpAt) / 110)));   // bigger, and it jumps at each footfall
    if (s.altar && !s.vow && !s.over) edgeArrow(s.altar.x, s.altar.y - 8, '#a979ff', 24);
    if (s.trader && !s.over) edgeArrow(s.trader.x, s.trader.y - 8, '#ffd54a', 24);
    if (s.captive && s.captive.state === 'tied' && !s.over) edgeArrow(s.captive.x, s.captive.y - 8, '#9fe07a', 24);
    if (s.belt && s.belt.st === 'lie' && !s.over) edgeArrow(s.belt.x, s.belt.y, '#ffd54a', 30, WEAPONS[s.belt.w.id].icon, 1.1);   // «Дырявый пояс»: where the weapon lies
    if (s.cache && !s.over) edgeArrow(s.cache.x, s.cache.y - 4, '#ffd54a', 30, 'key', 1.1);
    if (!s.over) for (const c of s.charms) if (!c.dead) edgeArrow(c.x, c.y - 6, '#7ff0c8', 30, 'charmStone');   // Заговорённая элита: where its stone stands   // Ржавый ключ: where the cache waits
    if (s.fairy && !s.fairy.end && !s.over) edgeArrow(s.fairy.x, s.fairy.y, '#b8ffc8', 24);
    if (s.place && !s.over) edgeArrow(s.place.x, s.place.y, '#ffe08a', 24);   // Место силы
    if (s.fork && s.fork.got < 0 && !s.over) edgeArrow(s.fork.x, s.fork.y - 8, '#c8d0f0', 24);   // Распутье: where the stone stands
    if (s.watch && !s.watch.end && !s.over) edgeArrow(s.watch.x, s.watch.y - 6, '#ffa24a', 24);   // the watch fire off screen
    if (s.sail && !s.sail.ride && !s.sail.end && !s.over) edgeArrow(s.sail.x, s.sail.y - 10, '#ffe08a', 24);
    if (s.plough && !s.plough.held && !s.plough.end && !s.over) edgeArrow(s.plough.x, s.plough.y - 10, '#cddcff', 24);   // Обережная борозда: where the plough waits
    if (s.shaft && !s.shaft.end && !s.over) for (const [x, y] of [[s.shaft.ax, s.shaft.ay], [s.shaft.bx, s.shaft.by]]) edgeArrow(x, y - 10, '#ffd27a', 30, 'shaft');   // Старая штольня off screen
    if (s.vein && !s.vein.dead && !s.over) edgeArrow(s.vein.x, s.vein.y - 10, '#b89cff', 30, 'vein');   // Самоцветная жила off screen
    if (s.caravan && !s.caravan.end && !s.over) {   // Призрачный караван off screen: toward the nearest camel still laden
      let best = null, bd = 1e9;
      for (const c of s.caravan.camels) { const d = Math.hypot(c.x - h.x, c.y - h.y); if (c.packs > 0 && d < bd) { bd = d; best = c; } }
      if (best && !s.caravan.camels.some(c => { const x = X(c.x), y = Y(c.y); return x >= 0 && x <= W && y >= top && y <= H; })) edgeArrow(best.x, best.y - 16, '#9fe8d8', 30, 'camelPack');
    }
    if (s.bkh && s.bkh.st === 'up' && !s.over) edgeArrow(s.bkh.x, s.bkh.y, '#ffe0a0', 24);   // Бархан off screen
    if (s.sman && s.sman.st === 'ball' && !s.over) edgeArrow(s.sman.x, s.sman.y - 6, '#dff0ff', 24);   // the ball of snow off screen
    if (s.mill && !s.over) edgeArrow(s.mill.x, s.mill.y - 10, '#d8ccb4', 24);   // the millstone off screen   // a beached sand yacht off screen
    if (s.pend && !s.over) edgeArrow(s.pend.x, s.pend.y - 10, '#c44a34', 24);   // the pendulum off screen
    if (s.wisps && !s.wisps.end && !s.wisps.flare && !s.over) { const p = wispPos(s.wisps); edgeArrow(p.x, p.y - CONFIG.bog.foot - CONFIG.wisps.hover, '#a8f0ff', 24); }   // a marsh light off screen   // a ring of mushrooms off screen
    if (s.star && !s.over) edgeArrow(s.star.x, s.star.y, '#ffffff', 30, 'starshard');   // where the falling star will strike
    if (!s.over && s.omens.includes('lamps')) {   // Свет фонарей: the lanterns off screen, a sleeping false one among them
      const h = s.hero, near = Math.max(W, H) * CONFIG.omen.lamps.arrow, lit = o => Math.hypot(X(o.x) - X(h.x), Y(o.y) - Y(h.y)) < near;
      for (const p of s.props) if (!p.dead && lit(p)) edgeArrow(p.x, p.y - 10, '#ffc861', 24);
      for (const e of s.enemies) if (e.sleep && !e.dead && lit(e)) edgeArrow(e.x, e.y - 10, '#ffc861', 24);
    }
    if (!s.over) {   // finds left off screen: chests (any distance, two at most) and, within two screens, a magnet, scroll or ice seal
      const h = s.hero, near = Math.max(W, H) * 2, far = [], thirsty = wantsPotion(s);
      let potion = null;
      for (const p of s.pickups) {
        if (p.kind === 'potion' && thirsty) {   // only the nearest potion, and only when it is off screen
          const d = Math.hypot(X(p.x) - X(h.x), Y(p.y) - Y(h.y)), bx = X(p.x), by = Y(p.y);
          if (d < near && (bx < 0 || by < top || bx > W || by > H) && (!potion || d < potion.d)) potion = { p, col: POTION_ARROW, d };
          continue;
        }
        const col = FIND_ARROW[p.kind]; if (!col) continue;
        const d = Math.hypot(X(p.x) - X(h.x), Y(p.y) - Y(h.y));
        if (p.kind === 'chest' || p.kind === 'starshard' || d < near) far.push({ p, col, d: p.kind === 'starshard' ? d - 2e6 : p.kind === 'chest' ? d - 1e6 : d });   // the shard, then chests
      }
      if (potion) far.push({ ...potion, d: potion.d - 3e6 });   // health first, even before the star's shard
      far.sort((a, b) => a.d - b.d);
      let chests = 0, shown = 0;
      for (const { p, col } of far) {
        if (shown >= 3) break;
        if (p.kind === 'chest' && chests >= 2) continue;
        if (edgeArrow(p.x, p.y, col, 30, p.kind)) { shown++; if (p.kind === 'chest') chests++; }
      }
    }
    // shot from off screen: a red glow and a notch on that edge for 0.8 s, so the shooter is easy to find
    const hf = s.hurtFrom, hage = hf ? s.t - hf.t : 9;
    if (hf && hage >= 0 && hage < 0.8 && !s.over) {
      const bx = X(hf.x), by = Y(hf.y);
      if (bx < 0 || by < top || bx > W || by > H) {
        const [ax, ay] = edgeSpot(bx, by, 4), a = Math.atan2(by - ay, bx - ax), k = 1 - hage / 0.8;
        const gr = l.createRadialGradient(ax, ay, 0, ax, ay, 70);
        gr.addColorStop(0, `rgba(230,40,40,${(0.55 * k).toFixed(3)})`); gr.addColorStop(1, 'rgba(230,40,40,0)');
        l.fillStyle = gr; l.fillRect(ax - 70, ay - 70, 140, 140);
        l.save(); l.translate(Math.round(ax - Math.cos(a) * 14), Math.round(ay - Math.sin(a) * 14)); l.rotate(a);
        l.fillStyle = `rgba(255,96,80,${Math.min(1, k * 2.5).toFixed(3)})`;
        l.beginPath(); l.moveTo(8, 0); l.lineTo(-3, -9); l.lineTo(0, 0); l.lineTo(-3, 9); l.closePath(); l.fill();
        l.restore();
      }
    }
    // the hero falls: he topples over the foes that buried him, and the dark closes in on everything but him
    const fell = s.over && h.hp <= 0;
    if (fell && !fellAt) fellAt = performance.now(); else if (!fell) fellAt = 0;
    if (fell) {
      const ft = (performance.now() - fellAt) / 1000, hx = X(h.x), hy = Y(h.y) - 4, R = Math.max(W, H) * 0.75;
      const gr = l.createRadialGradient(hx, hy, 18, hx, hy, R), a = Math.min(1, ft / 1.2);
      gr.addColorStop(0, `rgba(30,4,16,${(0.12 * a).toFixed(3)})`); gr.addColorStop(0.25, `rgba(30,4,16,${(0.55 * a).toFixed(3)})`); gr.addColorStop(1, `rgba(30,4,16,${(0.8 * a).toFixed(3)})`);
      l.fillStyle = gr; l.fillRect(0, 0, W, H);
      fallenHero(s, hx, hy + 4, Math.min(1, ft / 0.32));
      if (ft > 0.3 && ft < 1) {   // dust where he lands
        const k = (ft - 0.3) / 0.7;
        l.fillStyle = `rgba(190,170,150,${(0.7 * (1 - k)).toFixed(3)})`;
        for (let i = 0; i < 8; i++) { const sd = i < 4 ? -1 : 1, d = 6 + k * (10 + (i % 4) * 4); l.fillRect(Math.round(hx + sd * d), Math.round(hy + 12 - (i % 4) * k * 3), 2, 1); }
      }
    } else if (dim > 0) { l.fillStyle = `rgba(30,4,16,${dim * 0.6})`; l.fillRect(0, 0, W, H); }

    // virtual joystick: two DOM circles, crisp at any pixel ratio
    const on = !!(joy && joy.active);
    if (on !== joyOn) { joyOn = on; joyEl.style.display = on ? 'block' : 'none'; }
    if (on && joy.R !== joyR) {   // the size picked in Настройки: base 2R, knob a bit over 2/5 of it
      joyR = joy.R; const k = Math.round(joyR * 0.85);
      Object.assign(joyEl.style, { width: 2 * joyR + 'px', height: 2 * joyR + 'px', margin: `${-joyR - 3}px 0 0 ${-joyR - 3}px` });
      Object.assign(joyKnob.style, { width: k + 'px', height: k + 'px', margin: `${-k / 2 - 3}px 0 0 ${-k / 2 - 3}px` });
    }
    if (on) {
      const t1 = `translate(${joy.ox}px,${joy.oy}px)`, t2 = `translate(${joy.kx - joy.ox}px,${joy.ky - joy.oy}px)`;
      if (t1 !== joyT1) { joyT1 = t1; joyEl.style.transform = t1; }
      if (t2 !== joyT2) { joyT2 = t2; joyKnob.style.transform = t2; }
    }
  }
  const joyEl = document.createElement('div'), joyKnob = document.createElement('i');
  joyEl.className = 'joy'; joyEl.appendChild(joyKnob);
  (canvas.parentElement || document.body).appendChild(joyEl);
  let joyOn = false, joyT1 = '', joyT2 = '', joyR = 46;

  // `dark` draws a flat silhouette (unknown bestiary entries)
  function iconURL(name, px = 3, frame = 0, dark = false) {
    const s = SP[name][frame];
    const c = document.createElement('canvas'); c.width = s.w * px; c.height = s.h * px;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(s.n, 0, 0, c.width, c.height);
    if (dark) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#4a3a72'; x.fillRect(0, 0, c.width, c.height); }
    return c.toDataURL();
  }
  const spriteSize = name => ({ w: SP[name][0].w, h: SP[name][0].h });
  // Дары элиты in the bestiary: the gift's sign under a crown, in its glow, as by an elite's crown on the field
  // (`dark`: one flat silhouette until the gift is met)
  function giftIconURL(tr, px = 2, dark = false) {
    const c = document.createElement('canvas'); c.width = c.height = 22 * px;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.scale(px, px);
    if (!dark) {
      const g = x.createRadialGradient(11, 13, 1, 11, 13, 11);
      g.addColorStop(0, `rgba(${ELITE_GLOW[tr]},0.65)`); g.addColorStop(1, `rgba(${ELITE_GLOW[tr]},0)`);
      x.fillStyle = g; x.fillRect(0, 0, 22, 22);
    }
    x.fillStyle = '#ffd54a'; x.fillRect(8, 5, 7, 2); x.fillRect(8, 3, 1, 2); x.fillRect(11, 2, 1, 3); x.fillRect(14, 3, 1, 2);   // the crown
    const [col, rows] = ELITE_SIGN[tr];
    x.fillStyle = '#120a1c'; x.fillRect(5, 8, 12, 12);
    x.fillStyle = col; rows.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') x.fillRect(6 + i * 2, 9 + j * 2, 2, 2); });
    if (dark) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#4a3a72'; x.fillRect(0, 0, 22, 22); }
    return c.toDataURL();
  }

  // little postcard of a map for the picker: its ground, a drift, decor and three locals
  // `crop` [x, y, w, h]: only that part of the postcard (a map's chip on the achievements screen)
  function mapPreviewURL(id, px = 2, crop = null) {
    const G = ground(id), w = crop ? crop[2] : 120, h = crop ? crop[3] : 52;
    const c = document.createElement('canvas'); c.width = w * px; c.height = h * px;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.scale(px, px);
    if (crop) x.translate(-crop[0], -crop[1]);
    x.drawImage(G.tile, 0, 0); x.drawImage(G.tile, 96, 0);
    const put = (name, fr, cx, cy) => { const sp = SP[name][fr]; x.drawImage(sp.n, Math.round(cx - sp.w / 2), Math.round(cy - sp.h / 2)); };
    put(G.look.patch, 1, 70, 34);
    if (MAPS[id].bog) x.drawImage(bogImage(22, 0.8), 84 - 27, 30 - 30);   // a pool of mire
    G.look.decor.slice(0, 9).forEach(([n, fr], i) => put(n, fr, 8 + hash(i, 3) * 104, 6 + hash(3, i) * 40));
    G.look.preview.forEach((n, i) => put(n, 0, 26 + i * 34, 30 + (i % 2) * 6));
    return c.toDataURL();
  }

  resize();
  const sprite = (name, f = 0) => SP[name][f % SP[name].length].n;   // a sprite frame's canvas, for scenes outside the field
  return { draw, resize, iconURL, giftIconURL, spriteSize, sprite, mapPreviewURL, shake, thump, beat, setOptions };
}
