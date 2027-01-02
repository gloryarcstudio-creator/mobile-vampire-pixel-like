// main.js — browser glue: loop, HUD, menus. Engine-specific; the rest ports.

const $ = id => document.getElementById(id);
const canvas = $('screen');
const renderer = createRenderer(canvas);
const title = createTitleArt(renderer);
// the app icon for the tab and the home screen, drawn from the same art as the title scene
try {
  const url = title.iconURL('hero', 4);
  for (const rel of ['icon', 'apple-touch-icon']) { const l = document.createElement('link'); l.rel = rel; l.href = url; document.head.appendChild(l); }
} catch (_) { /* no canvas export: the browser keeps its default icon */ }
const sfx = createAudio();
const input = createInput(canvas, { onPause: () => { if (mode === 'play') showPause(); else if (mode === 'pause') resume(); } });
// Клавиатура: on a computer the panels answer keys too. 1–4 take a card (level, chest, omen, the trader's wares),
// R rerolls, B banishes, any of them skips a chest's opening scene; Enter on the results starts the next run.
// The keys press the same buttons a finger would, so a card still guarded for a moment does not answer yet.
// Arrows move a golden frame between the buttons of any menu or panel, Enter presses the framed one, Esc goes back
const ARROWS = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r' };
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.repeat && !(ARROWS[e.code] && mode === 'menu')) return;   // a held arrow runs down a long list; a key held from the run does nothing
  const press = id => { const b = $(id); if (b && !b.disabled && b.offsetParent) { b.click(); e.preventDefault(); } };
  const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code), enter = e.code === 'Enter' || e.code === 'NumpadEnter';
  if (mode === 'play' || mode === 'dying') return;
  if (ARROWS[e.code]) { navMove(ARROWS[e.code]); e.preventDefault(); return; }
  if (mode === 'choice' || mode === 'shop') {
    const fx = $('chestFx');
    if (fx && !fx.classList.contains('done') && (n || enter || e.code === 'Space')) { fx.click(); e.preventDefault(); return; }
    if (n) { const b = document.querySelectorAll('#panel .card')[+n[1] - 1]; if (b && !b.disabled) { b.click(); e.preventDefault(); } }
    else if (e.code === 'KeyR') press('rerollBtn');
    else if (e.code === 'KeyB') press('banishBtn');
    else if (e.code === 'Escape' && mode === 'shop') press('leaveBtn');
  } else if (e.code === 'Escape' && mode === 'menu') { if (navBack()) e.preventDefault(); }
  if (enter) {
    if (nav.on && navPress()) e.preventDefault();
    else if (mode === 'over') press('againBtn');
    else { nav.on = true; navCheck(); e.preventDefault(); }   // the first Enter only shows the frame: no card is taken blind
  }
});

// the frame (Геймпад и стрелки). It lives on a button of the open panel and comes back to the same button when the panel
// is drawn again (a purchase, a tab, a reroll). It shows after an arrow, Enter or a gamepad and hides at a touch or a click
const nav = { el: null, key: '', on: false, x: 0, y: 0, cls: '' };
const navItems = () => $('overlay').hidden ? [] : [...$('panel').querySelectorAll('button')].filter(b => b.offsetParent);
const navKeyOf = b => b.id ? '#' + b.id : `${b.className.split(' ')[0]}|${b.dataset.id ?? b.dataset.i ?? b.dataset.opt ?? b.dataset.tab ?? b.textContent.trim()}`;
const navLive = b => b && b.isConnected && b.offsetParent && !$('overlay').hidden;
function navSet(b) {
  if (nav.el && nav.el !== b) nav.el.classList.remove('navf');
  nav.el = b;
  if (!b) return;
  const r = b.getBoundingClientRect();
  nav.key = navKeyOf(b); nav.x = r.left + r.width / 2; nav.y = r.top + r.height / 2; nav.cls = $('panel').className;
  b.classList.add('navf');
  (b.closest('.hrow,.srow') || b).scrollIntoView({ block: 'nearest', inline: 'nearest' });   // a hero's «Играть» brings the whole row in sight
}
function navOff() { nav.on = false; if (nav.el) nav.el.classList.remove('navf'); nav.el = null; }
// where the frame starts on a fresh panel: the first card, «Продолжить», «В бой», «Ещё раз», the run setup's «Играть»
const NAV_FIRST = ['.card', '#contBtn', '#startBtn', '#resumeBtn', '#againBtn', '#goBtn', '.sel .pick', '.pick'];
function navDefault(items) {
  for (const q of NAV_FIRST) { const b = items.find(x => x.matches(q)); if (b) return b; }
  return items.find(x => x.classList.contains('btn') && !x.classList.contains('ghost')) || items[0] || null;
}
function navCheck() {
  if (!nav.on || mode === 'play' || mode === 'dying') return;
  if (navLive(nav.el)) { nav.el.classList.add('navf'); return; }
  const items = navItems();
  if (!items.length) { nav.el = null; return; }
  const same = $('panel').className === nav.cls && nav.key;
  let b = same && items.find(x => navKeyOf(x) === nav.key);
  if (!b && same) {   // the same panel drawn anew without that button: the nearest one
    let bd = Infinity;
    for (const x of items) { const r = x.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - nav.x, r.top + r.height / 2 - nav.y); if (d < bd) { bd = d; b = x; } }
  }
  navSet(b || navDefault(items));
}
const NAV_DIR = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
function navMove(d) {
  const was = nav.on;
  nav.on = true;
  if (!was || !navLive(nav.el)) { nav.el = null; navCheck(); return; }   // the first push only shows the frame
  const [dx, dy] = NAV_DIR[d], r = nav.el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null, bs = Infinity;
  for (const b of navItems()) {
    if (b === nav.el) continue;
    const q = b.getBoundingClientRect(), ox = q.left + q.width / 2 - cx, oy = q.top + q.height / 2 - cy;
    const along = ox * dx + oy * dy, side = Math.abs(ox * dy - oy * dx);
    if (along < 6) continue;
    const sc = along + side * 2.5;
    if (sc < bs) { bs = sc; best = b; }
  }
  if (best) { navSet(best); sfx.play('nav'); }
}
function navPress() {
  const fx = $('chestFx');
  if ((mode === 'choice' || mode === 'shop') && fx && !fx.classList.contains('done')) { fx.click(); return true; }
  navCheck();
  if (!navLive(nav.el)) return false;
  if (!nav.el.disabled) nav.el.click();
  return true;
}
// Esc or B: the panel's «Назад»/«Готово», the trader's «Уйти», the pause's «Продолжить»
function navBack() {
  const ids = mode === 'pause' ? ['resumeBtn'] : mode === 'shop' ? ['leaveBtn'] : [];
  const b = ids.length ? $(ids[0]) : [...$('panel').querySelectorAll('[id$="Back"]')].filter(x => x.offsetParent).pop();
  if (!b || !b.offsetParent || b.disabled) return false;
  b.click(); return true;
}
window.addEventListener('pointerdown', navOff, true);

// Геймпад: in the run the stick walks (input.js), A, RB or RT dash, Start or Select pause. In the panels the D-pad or the
// stick moves the frame, A presses, B goes back, X rerolls, Y banishes, Start leaves the pause
let padHello = false;
function padTick(dt) {
  const p = input.poll(dt);
  if (!p) return;
  if (!p.down.length && !p.step) return;
  if (!padHello) {   // once a page: what the buttons do
    padHello = true; sfx.unlock();
    toasts.push(`<img src="${icon('iPad')}" alt=""><span><b>Геймпад</b><i>Стик ходит, A рывок, Start пауза. В меню крестовина и A</i></span>`);
    if (!toastBusy) nextToast();
  }
  const has = i => p.down.includes(i);
  nav.on = true;   // whoever plays with a pad sees the frame on every panel that opens
  if (mode === 'play') {
    if (has(0) || has(5) || has(7)) input.pressDash();
    if (has(9) || has(8)) showPause();
    return;
  }
  if (mode === 'dying') return;
  if (p.step) navMove(p.step);
  if (has(0)) navPress();
  else if (has(1)) navBack();
  else if (has(2)) { const b = $('rerollBtn'); if (b && !b.disabled && b.offsetParent) b.click(); }
  else if (has(3)) { const b = $('banishBtn'); if (b && !b.disabled && b.offsetParent) b.click(); }
  else if (has(9)) { if (mode === 'pause') resume(); else if (mode === 'menu' || mode === 'over') navPress(); }
  navCheck();
}

const STEP = 1 / 60;

// control and screen options (Настройки), kept apart from the progress in sr_opts
const OPTS0 = { joy: 'follow', joySize: 1, shake: true, flash: true, nums: true, life: true, dashLeft: false, zoom: 0 };
const JOY_R = [36, 46, 58], JOY_SIZE = ['маленький', 'средний', 'большой'];
const ZOOM = { '-1': 'мельче', 0: 'обычный', 1: 'крупнее' }, ZOOM_NEXT = { '-1': 0, 0: 1, 1: -1 };   // Масштаб поля: a pixel step either way
let opts = { ...OPTS0 };
try {
  const o = JSON.parse(localStorage.getItem('sr_opts') || 'null');
  if (o && typeof o === 'object') for (const k in OPTS0) if (typeof o[k] === typeof OPTS0[k]) opts[k] = o[k];
  opts.joySize = Math.max(0, Math.min(2, Math.round(opts.joySize)));
  opts.zoom = Math.max(-1, Math.min(1, Math.round(opts.zoom) || 0));
} catch (_) {}
function applyOpts() { input.setMode(opts.joy, JOY_R[opts.joySize]); renderer.setOptions({ flash: opts.flash, nums: opts.nums, life: opts.life, zoom: opts.zoom }); $('dashBtn').classList.toggle('left', opts.dashLeft); }
function saveOpts() { try { localStorage.setItem('sr_opts', JSON.stringify(opts)); } catch (_) {} applyOpts(); }
applyOpts();
let mode = 'menu';        // menu | play | choice | pause | dying | over
let burstT = -1, dyingT = 0;
// Страж повержен: the world holds still for a blink, then runs slow and catches up. Level and chest cards wait for it,
// so the fall is seen before the chest opens (only the pace of real time changes: the simulation steps as ever)
const FALL = { hold: 0.1, len: 1.2, low: 0.25 }, FALL_ELITE = { hold: 0.05, len: 0.3, low: 0.4 };   // an elite gets a shorter beat
let fallT = -1, fallP = FALL;
// a guardian on its way: heavy steps are heard before it is seen, louder as it nears, and its edge arrow jumps with
// each; when it comes into view it growls and the ground shakes. Only the look and sound: the march is the same
let guard = null;
function guardSteps(dt) {
  const b = game.boss;
  if (!b || b.dead || ENEMIES[b.type].final) { guard = null; return; }
  if (!guard || guard.e !== b) guard = { e: b, t: 0.6, seen: false };
  if (guard.seen) return;
  const far = Math.max(Math.abs(b.x - game.hero.x) / (game.view.w / 2), Math.abs(b.y - game.hero.y) / (game.view.h / 2));   // 1 is the edge of the view
  if (far < 0.92) { guard.seen = true; sfx.play('bossin'); if (opts.shake) renderer.shake(3); return; }
  if ((guard.t -= dt) > 0) return;
  guard.t = 0.85;
  const k = Math.max(0, Math.min(1, (3 - far) / 2));   // from three half-views away up to the edge
  sfx.footfall(k); renderer.thump();
  if (opts.shake && k > 0.4) renderer.shake(1.2 * k);
}
// low health: below 30% the heart beats, slow at first and quicker as health falls; the renderer throbs the red edges with it
let heartT = 0;
function heartbeat(dt) {
  const h = game.hero, f = h.hp / h.maxHp;
  if (!(f < 0.3) || game.over) { heartT = 0; return; }
  if ((heartT -= dt) > 0) return;
  const k = Math.min(1, (0.3 - f) / 0.22);
  heartT = 1.05 - 0.45 * k;
  sfx.heartbeat(k); renderer.beat();
}
// a picked coin flies from the hero up into the purse (six at most at once, the rest just count); the gold number
// waits for it and jumps as it lands. With reduced motion nothing flies and the number simply changes
const coinsFlying = new Set(), calmMotion = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
let goldShown = 0, coinPics = null;
function flyCoin() {
  if (calmMotion.matches || coinsFlying.size >= 6 || $('hud').hidden) return;
  const end = $('coinIcon').getBoundingClientRect(), cv = $('screen').getBoundingClientRect(), n = coinsFlying.size;
  const x0 = cv.left + cv.width / 2 + (n % 2 ? 1 : -1) * n * 3, y0 = cv.top + cv.height / 2 - 8;
  const x1 = end.left + end.width / 2, y1 = end.top + end.height / 2, mx = (x0 + x1) / 2 + (x1 > x0 ? -40 : 40), my = y0 + (y1 - y0) * 0.35 - 30;
  const el = document.createElement('img'), c = { to: game.gold };
  coinPics = coinPics || [0, 1, 2, 3].map(f => renderer.iconURL('coin', 2, f));   // the field's own coin, each caught mid-turn
  el.className = 'flycoin'; el.alt = ''; el.src = coinPics[n % 4]; $('app').appendChild(el); coinsFlying.add(c);
  const land = () => { el.remove(); if (!coinsFlying.delete(c)) return; goldShown = Math.max(goldShown, c.to); $('gold').textContent = coinsFlying.size ? goldShown : game.gold; popGold(); };
  if (!el.animate) { land(); return; }
  const a = el.animate([{ transform: `translate(${x0}px,${y0}px) scale(1.3)` }, { transform: `translate(${mx}px,${my}px) scale(1.5)`, offset: 0.45 },
    { transform: `translate(${x1}px,${y1}px) scale(0.9)` }], { duration: 430 + n * 50, easing: 'cubic-bezier(.45,0,.75,.55)' });
  a.onfinish = land; a.oncancel = land;
  setTimeout(land, 900 + n * 50);   // a page in the background may never finish it
}
function popGold() { for (const id of ['gold', 'coinIcon']) { const e = $(id); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }
function fallScale(dt) {
  if (fallT < 0) return 1;
  fallT += dt;
  const P = fallP;
  if (fallT >= P.len) { fallT = -1; return 1; }
  if (fallT < P.hold) return 0;
  const k = (fallT - P.hold) / (P.len - P.hold);
  return P.low + (1 - P.low) * k * k;
}
let game = null;
let demo = makeDemo();
let acc = 0, last = performance.now();
let shownBuild = -1, slotSeen = null;   // slotSeen: each slot's level when the row was last drawn (null: draw it plain)
let best = 0;
try { best = +localStorage.getItem('sr_best') || 0; } catch (_) {}

// meta progression lives on the device; core only sees the levels
const DAILY0 = { last: null, streak: 0, bestStreak: 0, bestDay: null, best: 0 };   // Вызов дня: last day played, streak, best time that day
let meta = { aim: null, gold: 0, levels: {}, wins: 0, heroes: [], hero: 'wanderer', maps: [], map: 'forest', tips: null, tipsOff: false, ach: null, chal: [], beasts: {}, wounds: {}, felled: {}, evs: {}, gifts: {}, nightBest: 0, arms: {}, armKills: {}, runs: [], recs: {}, daily: { ...DAILY0 }, looks: {} };
try {
  const m = JSON.parse(localStorage.getItem('sr_meta') || 'null');
  if (m && typeof m.gold === 'number') meta = { gold: m.gold, levels: m.levels || {}, wins: m.wins || 0, heroes: m.heroes || [], hero: HEROES[m.hero] ? m.hero : 'wanderer',
    maps: m.maps || [], map: MAPS[m.map] ? m.map : 'forest', tips: Array.isArray(m.tips) ? m.tips : null, tipsOff: !!m.tipsOff,
    ach: Array.isArray(m.ach) ? m.ach : null, chal: (m.chal || []).filter(id => CHALLENGES[id]),
    beasts: m.beasts && typeof m.beasts === 'object' ? m.beasts : {},
    wounds: m.wounds && typeof m.wounds === 'object' ? m.wounds : {}, felled: m.felled && typeof m.felled === 'object' ? m.felled : {},
    evs: m.evs && typeof m.evs === 'object' ? m.evs : {}, gifts: m.gifts && typeof m.gifts === 'object' ? m.gifts : {},
    nightBest: typeof m.nightBest === 'number' ? m.nightBest : 0,
    arms: m.arms && typeof m.arms === 'object' ? m.arms : {}, armKills: m.armKills && typeof m.armKills === 'object' ? m.armKills : {},
    runs: Array.isArray(m.runs) ? m.runs : [], recs: m.recs && typeof m.recs === 'object' ? m.recs : {},
    daily: { ...DAILY0, ...(m.daily && typeof m.daily === 'object' ? m.daily : {}) },
    quests: m.quests && Array.isArray(m.quests.list) && m.quests.list.every(q => QUESTS[q.k]) ? m.quests : null,
    aim: m.aim && ACHIEVEMENTS[m.aim.id] && !(m.ach || []).includes(m.aim.id) ? { id: m.aim.id, best: +m.aim.best || 0 } : null,
    looks: m.looks && typeof m.looks === 'object' ? m.looks : {} };
} catch (_) {}
// players from before the tips existed already know the basics
if (!meta.tips) meta.tips = best > 0 ? Object.keys(TIPS) : [];
// achievements arrived later: credit what the record and the win counter already prove
if (!meta.ach) {
  meta.ach = [];
  const old = { t: best, won: meta.wins > 0 ? 1 : 0 };
  for (const id in ACHIEVEMENTS) { const a = ACHIEVEMENTS[id]; if (old[a.stat] >= a.goal) { meta.ach.push(id); meta.gold += a.gold; } }
  if (meta.ach.length) saveMeta();
}
if (mapsEarned(meta, best).length) saveMeta();   // a long-enough record also opens maps
function saveMeta() { try { localStorage.setItem('sr_meta', JSON.stringify(meta)); } catch (_) {} }
// Поручения дня: a new set each day (the plan is kept, so opening a map later in the day changes nothing)
function ensureQuests() {
  if (meta.quests && meta.quests.day === dayKey()) return;
  meta.quests = questPlan(dayKey(), meta); saveMeta();
}

const ICONS = {};
const icon = name => (ICONS[name] ||= renderer.iconURL(name));
const portrait = (id, alt) => (ICONS['@' + id + (alt ? '+' : '')] ||= renderer.iconURL(HEROES[id].sprite + (alt ? 'Alt' : ''), 3, 4));
// Облик победителя: open once the hero has beaten the Lord; picked per hero in the list of heroes (meta.looks)
const lookOpen = id => HEROES[id].alt !== undefined && (heroRecs(meta)[id] || {}).wins > 0;
const lookOn = id => lookOpen(id) && !!(meta.looks || {})[id];
const mapPic = id => (ICONS['#' + id] ||= renderer.mapPreviewURL(id));
// bestiary pictures: scaled by a whole number to about `box` pixels, or a dark silhouette
function beastPic(id, dark = false, box = 44) {
  const sp = ENEMIES[id].sprite, sz = renderer.spriteSize(sp), px = Math.max(1, Math.floor(box / Math.max(sz.w, sz.h)));
  return (ICONS['!' + id + box + (dark ? 'd' : '')] ||= renderer.iconURL(sp, px, 0, dark));
}

function makeDemo() {
  const d = createGame(12345, { god: true });
  d.weapons.length = 0;
  applyUpgrade(d, { kind: 'weapon', id: 'bolt', level: 1 });
  applyUpgrade(d, { kind: 'weapon', id: 'orbit', level: 1 });
  applyUpgrade(d, { kind: 'weapon', id: 'aura', level: 1 });
  d.t = 150;  // skip ahead so several enemy types appear
  d.nextSwarm = 1e9; d.nextBoss = 1e9;
  for (let i = 0; i < 300; i++) stepGame(d, STEP, demoInput(d));
  return d;
}
function demoInput(d) { return { x: Math.cos(d.t * 0.5) * 0.6, y: Math.sin(d.t * 0.7) * 0.4 }; }

function fmt(t) { t = Math.floor(t); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); }

// ---------- screens ----------

function openPanel(html, cls = '') {
  $('panel').className = 'panel ' + cls;
  $('overlay').className = cls === 'menu' ? 'low' : '';
  $('panel').innerHTML = html;
  $('overlay').hidden = false;
  // a new screen starts at its top. The overlay kept how far the last one was scrolled, even while hidden: a phone that
  // scrolled the map list down to «Играть» opened its first level-up at the bottom, title and first card out of sight.
  // A screen drawn again in place puts its place back itself (redraw, scrollMark)
  $('overlay').scrollTop = 0;
  parkToast();
}
// a screen drawn again in place (a purchase, a toggle) keeps its lists where they were scrolled, so a phone's list
// does not jump back to the top after each tap
// scrollMark() notes how far the overlay and each scroller in the panel are scrolled (a scroller by its place in the
// panel) and returns a function that puts them back: also for a list left for a detail view (a beast, a weapon) and come back to
function scrollMark() {
  const p = $('panel'), o = $('overlay'), ot = o.scrollTop, at = e => { const r = []; for (; e !== p; e = e.parentElement) r.unshift([...e.parentElement.children].indexOf(e)); return r; };
  const tops = [p, ...p.querySelectorAll('*')].filter(e => e.scrollTop > 0).map(e => [at(e), e.scrollTop]);
  return () => { o.scrollTop = ot; for (const [r, t] of tops) { let e = p; for (const i of r) e = e && e.children[i]; if (e) e.scrollTop = t; } };
}
function redraw(fn) { const back = scrollMark(); fn(); back(); }
function closePanel() {
  $('overlay').hidden = true; $('panel').innerHTML = ''; if (nav.el) nav.el.classList.remove('navf'); nav.el = null; nav.key = '';   // the next panel starts its frame afresh
  placeToast(); if (!toastBusy && toasts.length) nextToast();   // a pop-up that waited for the panel shows now
}

const onOff = v => v ? 'вкл' : 'выкл';
const soundLabel = () => 'Звук: ' + onOff(sfx.on);
const musicLabel = () => 'Музыка: ' + onOff(sfx.musicOn);
const vibeLabel = () => 'Вибрация: ' + onOff(sfx.vibeOn);
function bindToggles() {
  $('soundBtn').onclick = () => { sfx.unlock(); sfx.toggle(); $('soundBtn').textContent = soundLabel(); volPaint(); };
  $('musicBtn').onclick = () => { sfx.unlock(); sfx.toggleMusic(); $('musicBtn').textContent = musicLabel(); volPaint(); };
  document.querySelectorAll('.vb').forEach(b => b.onclick = () => {
    const ch = b.dataset.ch, now = ch === 'music' ? sfx.musLvl : sfx.sfxLvl;
    sfx.unlock(); sfx.setVolume(ch, now + (+b.dataset.d));
    $('soundBtn').textContent = soundLabel(); $('musicBtn').textContent = musicLabel();
    volPaint();
    if (ch === 'sfx') sfx.play('pick');   // a sample at the new loudness; the music is heard as it plays
  });
}
// Громкость in the settings: − and + round five pips; while its sound is switched off the pips are grey
const VOL_LABEL = { sfx: 'Громкость звуков', music: 'Громкость музыки' };
function volBox(ch) {
  const pips = Array.from({ length: sfx.VOL_STEPS }, () => '<i></i>').join('');
  return `<div class="vol" data-ch="${ch}"><small>${VOL_LABEL[ch]}</small><span>` +
    `<button class="vb" data-ch="${ch}" data-d="-1" data-opt="${ch}-" aria-label="Тише">-</button>` +
    `<b class="vp" role="img">${pips}</b>` +
    `<button class="vb" data-ch="${ch}" data-d="1" data-opt="${ch}+" aria-label="Громче">+</button></span></div>`;
}
function volPaint() {
  document.querySelectorAll('.vol').forEach(v => {
    const ch = v.dataset.ch, n = ch === 'music' ? sfx.musLvl : sfx.sfxLvl, live = ch === 'music' ? sfx.musicOn : sfx.on;
    v.classList.toggle('mute', !live);
    v.querySelectorAll('.vp i').forEach((p, i) => p.classList.toggle('on', i < n));
    v.querySelector('.vp').setAttribute('aria-label', live ? Math.round(n / sfx.VOL_STEPS * 100) + '%' : 'выкл');
    v.querySelector('[data-d="-1"]').disabled = n <= 1;
    v.querySelector('[data-d="1"]').disabled = n >= sfx.VOL_STEPS && live;
  });
}

// ---------- saved run: a phone may kill the tab while the game is in the background ----------
const RUN_KEY = 'sr_run';
function persistRun() {
  if (!game || game.over || game.banked || !['play', 'choice', 'pause'].includes(mode)) return;
  try { localStorage.setItem(RUN_KEY, JSON.stringify({ run: saveRun(game), ach: game.achRun || [] })); } catch (_) {}
}
function dropSavedRun() { try { localStorage.removeItem(RUN_KEY); } catch (_) {} }
function savedRun() {
  try {
    const d = JSON.parse(localStorage.getItem(RUN_KEY) || 'null');
    const s = d && loadRun(d.run);
    return s ? { s, ach: d.ach || [] } : null;
  } catch (_) { return null; }
}
// starting over keeps the gold the left-behind run had collected
function abandonSavedRun() {
  const d = savedRun();
  if (d) {
    const g = Math.round((d.s.gold - (d.s.goldBanked || 0)) * runGoldMul(d.s));   // a night after the win banked its first part already
    meta.gold += g; bankBeasts(d.s, meta); bankArms(d.s, meta);
    if (d.s.t >= 10 || d.s.endless) bankChronicle(d.s, meta, chronicleEntry(d.s, d.s.endless ? 'night' : 'quit', dayKey(), g));
    saveMeta();
  }
  dropSavedRun();
}
function continueRun() {
  const d = savedRun();
  if (!d) { showMenu(); return; }
  sfx.unlock();
  game = d.s; game.achRun = d.ach;
  game.seenBeasts = new Set([...Object.keys(game.killsBy), ...evolutionsKnown(null, game).map(id => '%' + id)]);
  const mNow = masteryOfRun(game, meta);   // ranks this run reached before the reload were announced already
  for (const b in mNow) for (let r = 1; r <= masteryRank(mNow[b]); r++) game.seenBeasts.add('#' + b + r);
  input.reset();
  acc = 0; shownBuild = -1; slotSeen = null; aimHit = aimChip = null; $('aim').hidden = true; burstT = -1; fallT = -1; guard = null; coinsFlying.clear();
  streakShown = 0; $('streak').hidden = true; $('banner').hidden = true; renderer.setOptions({ covers: [] });
  resetTips();
  $('hud').hidden = false;
  updateHud();
  sfx.music(fieldMusic(game));
  hideIntro();
  mode = 'play';
  showPause();   // a moment to get ready before the swarm moves again
}

function showMenu() {
  mode = 'menu';
  ensureQuests();
  toasts.length = 0; $('toast').hidden = true;   // pop-ups left over from the run are on the results screen anyway
  sfx.music('menu'); sfx.pauseMusic(false);
  hideIntro();
  $('hud').hidden = true; hudBand = ''; renderer.setOptions({ hudTop: 0, dashBox: null });
  const saved = savedRun();
  openPanel(`
    <div class="mside"><div class="titleArt"><canvas id="titleArt" aria-hidden="true"></canvas><h1>Сумеречный<br>рубеж</h1></div>
    <p class="lead">Оружие бьёт само. Продержись 15 минут и встреть Владыку сумерек.</p></div><div class="mmain">
    ${saved ? `<button class="btn" id="contBtn">Продолжить · ${fmt(saved.s.t)}</button>
    <p class="cont">${saved.s.daily ? 'Вызов дня · ' : ''}${saved.s.endless ? 'Вечная ночь · ' : ''}${HEROES[saved.s.heroId].name} · ${MAPS[saved.s.mapId].name} · уровень ${saved.s.level}</p>` : ''}
    <button class="btn${saved ? ' ghost' : ''}" id="startBtn">${saved ? 'Новый забег' : 'В бой'}</button>
    <button class="btn ghost" id="shrineBtn"><img src="${icon('iCoin')}" alt="">Святилище · ${meta.gold}${shopDot()}</button>
    <div class="quad">
      ${dailyOpen() ? `<button class="btn ghost" id="dailyBtn"><img src="${icon('iDaily')}" alt=""><span>Вызов дня<small>${meta.daily.last !== dayKey() ? 'не сыгран' : meta.daily.streak > 1 ? `серия ${meta.daily.streak}` : 'сыгран'}</small></span>${meta.daily.last !== dayKey() ? '<span class="dot" aria-label="сегодня ещё не сыгран"></span>' : ''}</button>` : ''}
      <button class="btn ghost${dailyOpen() ? '' : ' wide'}" id="questBtn"><img src="${icon('iQuest')}" alt=""><span>Поручения<small>${questsDone()} из 3${questsDone() < 3 ? '' : ' · всё'}</small></span></button>
      <button class="btn ghost" id="achBtn"><img src="${icon('iTrophy')}" alt=""><span>Достижения<small>${meta.ach.length}/${Object.keys(ACHIEVEMENTS).length}</small></span></button>
      <button class="btn ghost" id="beastBtn"><img src="${icon('iSkull')}" alt=""><span>Бестиарий<small>${beastsKnown(meta).length}/${Object.keys(ENEMIES).length}</small></span></button>
      <button class="btn ghost" id="armsBtn"><img src="${icon('iAxe')}" alt=""><span>Оружейная<small>${evolutionsKnown(meta).length}/${Object.keys(WEAPONS_EVOLVED).length}</small></span></button>
      <button class="btn ghost" id="chronBtn"><img src="${icon('iChron')}" alt=""><span>Летопись<small>${meta.recs.n ? fmtNum(meta.recs.n) + ' ' + runsWord(meta.recs.n) : 'пусто'}</small></span></button>
    </div>
    <div class="row2">
      <button class="btn ghost" id="helpBtn">Как играть</button>
      <button class="btn ghost" id="setBtn">Настройки</button>
    </div>
    ${best ? `<p class="best">Рекорд: ${fmt(best)}${meta.nightBest && meta.nightBest >= best ? ' в Вечной ночи' : ''}</p>` : ''}
    ${meta.wins ? `<p class="wins">Побед: ${meta.wins}</p>` : ''}</div>
  `, 'menu');
  title.mount($('titleArt'), (HEROES[meta.hero] || HEROES.wanderer).sprite);   // the hero picked last stands on the wall
  $('startBtn').onclick = showHeroes;
  if (saved) $('contBtn').onclick = continueRun;
  if (dailyOpen()) $('dailyBtn').onclick = () => showDaily(showMenu);
  $('questBtn').onclick = () => showQuests(showMenu);
  $('shrineBtn').onclick = () => showShrine(showMenu);
  $('helpBtn').onclick = () => showHelp(showMenu);
  $('achBtn').onclick = () => showAchievements(showMenu);
  $('beastBtn').onclick = () => showBestiary(showMenu);
  $('armsBtn').onclick = () => showArmory(showMenu);
  $('chronBtn').onclick = () => showChronicle(showMenu);
  $('setBtn').onclick = () => showSettings(showMenu);
}

// a blinking dot on the Shrine button when some upgrade is affordable
function canShop() {
  return Object.entries(SHRINE).some(([id, d]) => { const l = meta.levels[id] || 0; return l < d.max && meta.gold >= shrineCost(id, l + 1); });
}
const shopDot = () => canShop() ? '<span class="dot" aria-label="есть что купить"></span>' : '';

function showHelp(back) {
  const rows = [
    ['iHaste', 'Ходи, ведя пальцем в любом месте экрана. На компьютере WASD или стрелки, Esc ставит паузу.'],
    ['iPad', 'Геймпад: стик или крестовина ходят, A делает рывок, Start ставит паузу. В меню крестовина водит рамку, A нажимает, B возвращает.'],
    ['iBolt', 'Оружие бьёт само. Твоё дело уворачиваться и не давать толпе зажать тебя.'],
    ['iFeather', 'Рывок (кнопка внизу экрана, на компьютере пробел): короткий бросок, во время которого тебя не задеть. Он вырывает из корней и стряхивает клещей.'],
    ['gemBlue', 'Кристаллы дают опыт. На новом уровне выбери одно из трёх улучшений. Слотов 4 под оружие и 4 под предметы.'],
    ['chest', 'Элита и стражи роняют сундуки. Оружие на максимуме и нужный предмет: сундук предложит эволюцию. Чего не хватает, видно на паузе во вкладке «Эволюции», а готовое к эволюции оружие мерцает фиолетовым в углу экрана.'],
    ['coin', 'Зелья лечат. Золото остаётся после забега: трать его в Святилище и на новых героев.'],
    ['lantern', 'Фонари разбиваются оружием или на бегу. Внутри зелье, золото, кристалл, компас, громовой свиток или ледяная печать.'],
    ['iSkull', 'С 8-й минуты сгущаются сумерки. В 15:00 приходит Владыка сумерек. Победи его, и рубеж выстоит.'],
  ];
  openPanel(`
    <h2>Как играть</h2>
    <ul class="howto">${rows.map(([ic, t]) => `<li><img src="${icon(ic)}" alt=""><span>${t}</span></li>`).join('')}</ul>
    <button class="btn" id="helpBack">Понятно</button>
  `, 'shrine');
  $('helpBack').onclick = back;
}

const questsDone = () => meta.quests ? meta.quests.list.filter(q => q.done).length : 0;
const TIME_QUESTS = ['t', 'clean', 'map', 'hero'];
function questProgress(q) {
  const v = Math.min(q.best, q.goal);
  return TIME_QUESTS.includes(QUESTS[q.k].by) ? `${fmt(v)} из ${fmt(q.goal)}` : `${fmtNum(Math.floor(v))} из ${fmtNum(q.goal)}`;
}
function untilMidnight() {
  const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
  const m = Math.max(1, Math.ceil((mid - now) / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : `${m} мин`;
}
function showQuests(back) {
  ensureQuests();
  const Q = meta.quests, C = CONFIG.quests;
  const rows = Q.list.map(q => `<div class="srow arow qrow${q.done ? ' done' : ''}">
      <img src="${icon(QUESTS[q.k].icon)}" alt="">
      <div class="sinfo"><b>${['Лёгкое', 'Среднее', 'Трудное'][q.tier]}</b><span>${q.text}</span>${q.done ? '' : `<i class="afar"><em style="width:${Math.round(100 * Math.min(1, q.best / q.goal))}%"></em><u>${questProgress(q)}</u></i>`}</div>
      <span class="reward">${q.done ? 'Есть' : '+' + C.gold[q.tier]}</span>
    </div>`).join('');
  openPanel(`
    <h2>Поручения дня</h2>
    <p class="sub">Каждое выполняется за один забег, в зачёт идёт лучший. Новые через ${untilMidnight()}</p>
    <div class="slist">${rows}</div>
    <p class="qbonus${Q.bonus ? ' done' : ''}"><img src="${icon('iCoin')}" alt="">${Q.bonus ? `Все три выполнены · +${C.bonus} золота получено` : `За все три ещё +${C.bonus} золота`}</p>
    <button class="btn" id="questBack">Готово</button>
  `, 'shrine');
  $('questBack').onclick = back;
}

// goals that add up across runs show how far along they are
const ACH_SO_FAR = {
  beasts: () => beastsKnown(meta).length, evoKinds: () => evolutionsKnown(meta).length,
  heroesWon: () => heroesWon(meta), magpies: () => (meta.beasts && meta.beasts.magpie) || 0, witnessed: () => witnessed(meta),
};
// the achievements screen in groups, each goal with a picture of what it is about: an item, a map (a chip of its
// postcard: its ground and one of its locals), a foe or a find. A goal left out of the groups lands in the last one
const ACH_GROUPS = [
  ['Забег', ['survive5', 'survive10', 'nohit', 'rich', 'kills1000', 'kills5000', 'level30', 'evolve', 'evolve2', 'boss', 'win', 'night20']],
  ['Карты', ['winPass', 'winAsh', 'winMarsh', 'winRuins', 'winMines', 'winDunes', 'winField', 'rainDry', 'trample', 'helmBowl', 'caveCrush', 'gasBlast', 'veinHeart', 'organFull', 'funnelFeast', 'sailRam', 'rugRide', 'fairyRings', 'wildfire', 'alarmReap', 'watchHeld', 'castleMate', 'laceTorn', 'hillKing', 'freeSkate', 'hosePilot', 'firstAid', 'stoveFull', 'lodeVain', 'mimeBall', 'gateBite', 'tideDry', 'dewBloom', 'hutFace', 'knifeRow', 'genieRubs', 'flaxTales', 'wispChains', 'murkGhost', 'windGems', 'avalDry', 'snowmen', 'duneSong', 'samTea', 'sawSky', 'gooseRun', 'drakes', 'anvilKeys', 'swanBest', 'riddles', 'sledRide', 'noFear', 'switchman', 'singer', 'sunwheel']],
  ['Враги и находки', ['magpie3', 'shookTicks', 'untouched', 'quiet', 'bigSwing', 'quietHour', 'sevenLeague', 'bigFeast', 'bigPull', 'appleRoll', 'potStop', 'milkRun', 'sumaPlay', 'allAlike', 'needleEnd', 'pikeWill', 'oneBlow', 'truSneeze', 'groupPic', 'rodRow', 'seaGame', 'rider', 'buffWon', 'allTagged', 'thirdCock', 'guestSwept', 'goldCage', 'growing', 'allWords', 'cuffed', 'fromBlank', 'butFirst', 'shutOut', 'fineGrind', 'rolledUp', 'onPeel', 'wheelRoad', 'noLook', 'firebird', 'bigCatch', 'mortarDrop', 'unpricked', 'headFirst', 'offKey', 'windEars', 'calm', 'elites4', 'starfall', 'vows3', 'trader', 'bestiary', 'witness']],
  ['Мастерство', ['allHeroes', 'armory4', 'trial', 'wonDark', 'wonLone', 'wonPowder', 'wonMelt', 'wonIce', 'wonHeels', 'wonHunger', 'wonFate', 'wonClosing', 'wonMoon', 'wonSeasoned', 'wonRestless', 'wonSnares', 'wonPouch', 'wonScars', 'wonShy', 'wonStare', 'wonBelt', 'wonGiant', 'wonOdd', 'wonApart', 'wonChasm', 'wonSpud', 'wonVault', 'wonHedge', 'wonCuf', 'wonKnt', 'wonWrm', 'wonPnk', 'wonGrief', 'daily3']],
];
const ACH_PIC = {
  survive5: 'iTome', survive10: 'iOmenDusk', night20: 'iOmenMoons', nohit: 'iArmor', rich: 'iCoin', kills1000: 'iSkull', kills5000: 'iSkull',
  level30: 'iMight', evolve: 'iLaurel', evolve2: 'iLaurel', boss: 's:golem', win: 's:dusklord',
  winPass: 'm:pass', winAsh: 'm:ash', winMarsh: 'm:marsh', winRuins: 'm:ruins', winMines: 'm:mines', winDunes: 'm:dunes', winField: 'm:field',
  sunwheel: 's:kchicon', singer: 's:krvicon', switchman: 's:trlIcon', noFear: 's:jstIcon', sledRide: 's:krsIcon', riddles: 's:sphicon', flaxTales: 's:flxicon', organFull: 's:orgIcon', mimeBall: 's:mime', laceTorn: 's:lacicon', hillKing: 's:rakicon', freeSkate: 's:ermicon', hosePilot: 's:hosicon', firstAid: 's:mumroll', lodeVain: 's:lodicon', stoveFull: 's:loaf', gateBite: 's:gateIcon', rainDry: 's:meteor', trample: 's:stag', helmBowl: 's:helmet', caveCrush: 's:caveheap', gasBlast: 's:gasPuff', veinHeart: 's:vein', funnelFeast: 's:ripple', sailRam: 's:sailIcon', rugRide: 's:carpet', fairyRings: 's:fairyShroom', wildfire: 's:thunderGrass', dewBloom: 's:sundew', samTea: 's:samovar', sawSky: 's:sawIcon', gooseRun: 's:goose', castleMate: 's:castle', drakes: 's:drakeling', anvilKeys: 's:anvKey', swanBest: 's:swnicon', snowmen: 's:snowmanM', duneSong: 's:barkhanIcon', hutFace: 's:hutIcon', knifeRow: 's:vlkIcon', genieRubs: 's:genlamp', wispChains: 's:bogLight', murkGhost: 's:murkBank', alarmReap: 's:armored', watchHeld: 's:watchFire', tideDry: 's:drowned', windGems: 's:gemBlue', avalDry: 's:crag',
  magpie3: 's:magpie', shookTicks: 's:tick', untouched: 's:vulture', quiet: 's:sentry', appleRoll: 's:saucer', potStop: 's:kasha', milkRun: 's:milk', sumaPlay: 's:suma', allAlike: 's:knights', needleEnd: 's:koschei', pikeWill: 's:emelya', oneBlow: 's:swatter', thirdCock: 'iOmenRooster', guestSwept: 'iOmenGuest', goldCage: 'iOmenEagle', growing: 'iOmenSlumber', allWords: 'iOmenDaisy', cuffed: 'iOmenInside', fromBlank: 'iPaper', butFirst: 'iPan', shutOut: 'iOxo', fineGrind: 'iResheto', rolledUp: 'iSkalka', allTagged: 'iApple', groupPic: 's:phocard', rodRow: 'iRod', seaGame: 'iSea', rider: 'iUzda', buffWon: 'iZhmur', onPeel: 'iUhvat', wheelRoad: 'iOmenCrane', truSneeze: 'iOmenSneeze', bigSwing: 's:sword', firebird: 's:salute', sevenLeague: 's:league', bigFeast: 's:cloth', bigPull: 's:turnip', quietHour: 'iYawn', noLook: 's:fern', bigCatch: 's:seine', mortarDrop: 's:mortar', headFirst: 's:crawler', offKey: 's:face', windEars: 's:hex',
  elites4: 's:chestOpen', starfall: 's:starshard', vows3: 's:altarGem', trader: 's:trader', bestiary: 'iBook',
  allHeroes: 's:hero', armory4: 'iPhoenix', trial: 'iSeal', wonDark: 'iEclipse', wonLone: 'iSickle', wonPowder: 's:flame', wonMelt: 's:gemRed', wonIce: 'iIce', wonHeels: 's:heelShade', wonClosing: 'iClosing', wonMoon: 'iBloodMoon', wonSeasoned: 'iRank', wonRestless: 'iRestless', wonSnares: 's:trap', wonPouch: 's:gemBlue', wonScars: 'iScar', wonShy: 'iShy', wonStare: 'iStare', wonBelt: 'iBelt', wonGiant: 'iGiant', wonOdd: 'iOdd', wonApart: 'iApart', wonChasm: 'iChasm', wonSpud: 'iSpud', wonVault: 'iVault', wonHedge: 'iHedge', wonCuf: 'iCuf', wonKnt: 'iKnt', wonWrm: 'iWrm', wonPnk: 'iPnk', wonGrief: 'iGrief', wonHunger: 'iBread', wonFate: 'iDice', calm: 'iGust', unpricked: 's:hedgehog', daily3: 'iDaily', witness: 'g:frost',
};
// a sprite at a whole-number scale that fits `box` px (most foes twice their size); a map chip 18 by 18 round the postcard's middle local, twice as big
function spritePic(sp, box = 44) {   // trimmed to its drawn pixels first, so a small foe on a big canvas still fills the box
  const key = '~' + sp + box;
  if (ICONS[key]) return ICONS[key];
  const c = renderer.sprite(sp, 0), w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return (ICONS[key] = icon('iTrophy'));
  const tw = x1 - x0 + 1, th = y1 - y0 + 1, px = Math.max(1, Math.floor(box / Math.max(tw, th)));
  const o = document.createElement('canvas'); o.width = tw * px; o.height = th * px;
  const x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, x0, y0, tw, th, 0, 0, o.width, o.height);
  return (ICONS[key] = o.toDataURL());
}
const mapChip = id => (ICONS['%' + id] ||= renderer.mapPreviewURL(id, 2, [51, 26, 18, 18]));
function achPicSrc(id) {
  const p = ACH_PIC[id] || 'iTrophy';
  return p.startsWith('m:') && MAPS[p.slice(2)] ? mapChip(p.slice(2)) : p.startsWith('g:') ? giftPic(p.slice(2))   // an elite gift's crown and sign
    : p.startsWith('s:') ? spritePic(p.slice(2)) : icon(p);
}
const achPic = id => `<img${(ACH_PIC[id] || '').startsWith('m:') ? ' class="mp"' : ''} src="${achPicSrc(id)}" alt="">`;
function showAchievements(back) {
  const all = Object.keys(ACHIEVEMENTS), groups = ACH_GROUPS.map(([name, ids]) => [name, ids.filter(id => ACHIEVEMENTS[id])]);
  const placed = new Set(groups.flatMap(g => g[1]));
  groups[groups.length - 1][1].push(...all.filter(id => !placed.has(id)));
  const row = id => {
    const a = ACHIEVEMENTS[id], done = meta.ach.includes(id), far = !done && ACH_SO_FAR[a.stat] ? Math.min(a.goal, ACH_SO_FAR[a.stat]()) : -1;
    const aimed = aimId() === id, tag = done ? 'div' : 'button';
    return `<${tag} class="srow arow${done ? ' done' : ''}${aimed ? ' aimed' : ''}" data-id="${id}"${done ? '' : ` aria-pressed="${aimed}"`}>
      ${achPic(id)}
      <div class="sinfo"><b>${a.name}</b><span>${a.text}</span>${far >= 0 ? `<i class="afar"><em style="width:${Math.round(100 * far / a.goal)}%"></em><u>${far} из ${a.goal}</u></i>` : ''}</div>
      <span class="reward">${aimed ? AIM_ICON() : ''}${done ? 'Есть' : '+' + a.gold}</span>
    </${tag}>`;
  };
  const rows = groups.filter(g => g[1].length).map(([name, ids]) =>
    `<p class="bsec asec">${name}<span>${ids.filter(id => meta.ach.includes(id)).length} из ${ids.length}</span></p>` + ids.map(row).join('')).join('');
  const got = all.filter(id => meta.ach.includes(id)), left = all.filter(id => !meta.ach.includes(id)).reduce((n, id) => n + ACHIEVEMENTS[id].gold, 0);
  openPanel(`
    <h2>Достижения</h2>
    <p class="sub">Получено ${got.length} из ${all.length}${left ? `. За остальные ещё ${fmtNum(left)} золота` : ''}</p>
    ${left ? `<p class="aimlbl">${AIM_ICON()}${aimId() ? `Цель забега: «${ACHIEVEMENTS[aimId()].name}». Нажми ещё раз, чтобы снять` : 'Нажми на достижение, и оно станет целью забега: ход виден в бою, на паузе и в итогах'}</p>` : ''}
    <div class="slist">${rows}</div>
    <button class="btn" id="achBack">Готово</button>
  `, 'shrine');
  $('achBack').onclick = back;
  document.querySelectorAll('button.arow').forEach(b => b.onclick = () => {
    const id = b.dataset.id; setAim(aimId() === id ? null : id);
    sfx.play('gem'); redraw(() => showAchievements(back));
  });
  const on = document.querySelector('.arow.aimed'); if (on) on.scrollIntoView({ block: 'center' });   // opened on the pinned goal
}

// ---------- Цель забега ----------
// One achievement pinned on its screen (meta.aim): its count stands under the HUD in the run, on the pause and in the
// results; «В бой» marks the map or the trial it needs. With nothing pinned the results offer the one the run came nearest to
const aimId = () => meta.aim ? meta.aim.id : null;
const AIM_ICON = () => `<img class="aimi" src="${icon('iAim')}" alt="Цель">`;
const AIM_TIME = ['t', 'cleanT', 'night', 'untouched', 'unpricked', 'quiet'];   // goals counted in seconds
const aimNum = (a, v) => AIM_TIME.includes(a.stat) ? fmt(v) : fmtNum(v);
const aimBar = (a, v) => `<i class="afar"><em style="width:${Math.round(100 * v / a.goal)}%"></em><u>${aimNum(a, v)} из ${aimNum(a, a.goal)}</u></i>`;
let aimHit = null;   // the goal reached in this run
function setAim(id) { meta.aim = id ? { id, best: 0 } : null; if (id) aimHit = null; saveMeta(); aimChip = null; $('aim').hidden = true; }
function aimNeedText(a) {
  return a.maps ? `Нужна карта ${a.maps.map(m => `«${MAPS[m].name}»`).join(' или ')}` : a.chal ? `Нужно испытание «${CHALLENGES[a.chal].name}»` : `Нужно испытаний сразу: ${a.goal}`;
}
function aimPause() {
  const id = aimId(); if (!id) return '';
  const a = ACHIEVEMENTS[id], A = aimState(game, meta, id);
  return `<button class="aimrow" id="aimRow">${achPic(id)}<span><b>Цель: ${a.name}</b><small>${a.text}</small>`
    + (A.need ? `<small class="lost">${aimNeedText(a)}</small>` : A.lost ? '<small class="lost">В этом забеге уже не выйдет</small>' : A.live ? aimBar(a, A.v) : '') + '</span></button>';
}
function aimEnd() {
  if (aimHit) return `<button class="aimrow" id="aimRow">${achPic(aimHit)}<span><b>Цель достигнута: ${ACHIEVEMENTS[aimHit].name}</b><small>Выбрать новую цель</small></span></button>`;
  const id = aimId(), near = id ? null : aimNear(game, meta), a = ACHIEVEMENTS[id || near];
  if (!a) return '';
  const A = aimState(game, meta, id || near);
  if (near) return `<button class="aimrow" id="aimRow" data-near="${near}">${achPic(near)}<span><b>Было близко: ${a.name}</b><small>${a.text}</small>${aimBar(a, A.v)}<small>Нажми, чтобы сделать целью</small></span></button>`;
  const best = meta.aim.best > A.v ? ` · лучшее ${aimNum(a, meta.aim.best)}` : '';
  return `<button class="aimrow" id="aimRow">${achPic(id)}<span><b>Цель: ${a.name}</b><small>${a.text}</small>`
    + (A.need ? `<small class="lost">${aimNeedText(a)}</small>` : A.live ? aimBar(a, A.v) + `<small>Не хватило ${aimNum(a, a.goal - A.v)}${best}</small>` : '') + '</span></button>';
}
function bindAim(back) {
  const b = $('aimRow'); if (!b) return;
  b.onclick = () => {
    sfx.play('gem');
    if (b.dataset.near) { setAim(b.dataset.near); bankAim(game, meta); saveMeta(); redraw(back); } else showAchievements(back);
  };
}
// the count under the HUD, twice a second: it pops at each step (each one of ten, else each quarter), turns gold from
// four fifths on; reached or lost, it says so and fades. A goal that has no count in a run, or needs another map, shows none
let aimChip = null;
function aimHud() {
  const el = $('aim'), id = aimHit && aimChip && aimChip.id === aimHit ? aimHit : aimId();
  if (!id) { if (!el.hidden && !(aimChip && aimChip.end)) el.hidden = true; }
  else if (!aimChip || aimChip.id !== id) {
    const A = aimState(game, meta, id);
    aimChip = { id, step: -1, end: 0 };
    el.className = ''; el.hidden = !A.live || !!A.need || A.lost;
    if (el.hidden) aimChip.end = -1; else $('aimPic').src = achPicSrc(id);
  }
  const c = aimChip; if (!c || c.end < 0) return;
  if (c.end) { if (performance.now() - c.end > 2400) { el.hidden = true; c.end = -1; } return; }
  const a = ACHIEVEMENTS[c.id], A = aimState(game, meta, c.id), hit = aimHit === c.id, v = hit ? a.goal : A.v;
  const txt = `${aimNum(a, v)}/${aimNum(a, a.goal)}`, step = a.goal <= 10 ? v : Math.floor(v / a.goal * 4);
  if ($('aimN').textContent !== txt) $('aimN').textContent = txt;
  $('aimFill').style.width = (v / a.goal * 100).toFixed(1) + '%';
  el.classList.toggle('near', v >= a.goal * 0.8);
  if (step !== c.step) { if (c.step >= 0 && step > c.step) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } c.step = step; }
  if (hit || A.lost) { el.classList.add(hit ? 'hit' : 'lost'); c.end = performance.now(); }
}
// under the HUD rows, or under a banner or a pop-up wide enough to reach it, like the streak across from it
function aimPlace(el) {
  let low = 0;
  for (const id of ['banner', 'toast']) if (!$(id).hidden) { const r = steadyRect($(id)); if (r.left < el.offsetWidth + 16) low = Math.max(low, r.bottom); }
  const top = low ? Math.round(low - $('hud').getBoundingClientRect().top + 6) + 'px' : '';
  if (el.style.top !== top) el.style.top = top;
}

// Bestiary: a card per enemy type, unknown ones as silhouettes; a known card opens its page
const speedWord = v => v <= 0 ? 'не ходит' : v < 22 ? 'медленный' : v < 35 ? 'средний' : 'быстрый';
function showBestiary(back) {
  const ids = Object.keys(ENEMIES), known = beastsKnown(meta);
  const total = ids.reduce((n, id) => n + (meta.beasts[id] || 0), 0), W = meta.wounds || {};
  const worst = ids.filter(id => known.includes(id) && W[id] >= 1).sort((a, b) => W[b] - W[a])[0];
  const cards = ids.map(id => {
    const k = known.includes(id);
    return `<button class="bcard${k ? '' : ' unknown'}${ENEMIES[id].boss ? ' boss' : ''}" data-id="${id}"${k ? '' : ' disabled'}>
      <img src="${beastPic(id, !k)}" alt="">
      <b>${k ? ENEMIES[id].name : '???'}</b>
      ${k ? `<span>×${fmtNum(meta.beasts[id] || 0)}</span>` : ''}
    </button>`;
  }).join('');
  const evIds = Object.keys(MAP_EVENTS), evMet = evIds.filter(id => meta.evs[id]);
  const evCards = evIds.map(id => {
    const k = !!meta.evs[id], E = MAP_EVENTS[id];
    return `<button class="bcard ev${k ? '' : ' unknown'}" data-ev="${id}"${k ? '' : ' disabled'}>
      <img src="${evPic(id, !k)}" alt="">
      <b>${k ? E.name : '???'}</b>
      <span>${k ? `×${fmtNum(meta.evs[id])}` : MAPS[E.map].name}</span>
    </button>`;
  }).join('');
  const gIds = Object.keys(CONFIG.elite.traits), gMet = gIds.filter(id => meta.gifts[id]);
  const giftCards = gIds.map(id => {
    const k = !!meta.gifts[id];
    return `<button class="bcard gift${k ? '' : ' unknown'}" data-gift="${id}"${k ? '' : ' disabled'}>
      <img src="${giftPic(id, !k)}" alt="">
      <b>${k ? CONFIG.elite.traits[id].name : '???'}</b>
      <span>${k ? `×${fmtNum(meta.gifts[id])}` : 'дар элиты'}</span>
    </button>`;
  }).join('');
  openPanel(`
    <h2>Бестиарий</h2>
    <p class="sub">Открыто ${known.length} из ${ids.length}${total ? ` · побеждено всего ${fmtNum(total)}` : ''}${worst ? ` · больше всех ранил: ${ENEMIES[worst].name}` : ''}</p>
    <div class="bgrid">${cards}<p class="bsec">События карт · ${evMet.length} из ${evIds.length}</p>${evCards}<p class="bsec">Дары элиты · ${gMet.length} из ${gIds.length}</p>${giftCards}</div>
    <button class="btn" id="beastBack">Готово</button>
  `, 'shrine');
  document.querySelectorAll('.bcard:not(.unknown)').forEach(b => b.onclick = () => { const mark = scrollMark(), again = () => { showBestiary(back); mark(); }; sfx.play('gem');
    if (b.dataset.ev) showMapEvent(b.dataset.ev, again); else if (b.dataset.gift) showGift(b.dataset.gift, again); else showBeast(b.dataset.id, again); });
  $('beastBack').onclick = back;
}
// ---------- Летопись: totals, records of each map, the last runs ----------
const runsWord = n => (n % 10 === 1 && n % 100 !== 11) ? 'забег' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'забега' : 'забегов';
const chronDay = key => !key ? '' : key === dayKey() ? 'сегодня' : key === dayKey(-1) ? 'вчера' : dayLabel(key);
const hoursLabel = sec => { const m = Math.floor(sec / 60), h = Math.floor(m / 60); return h ? `${h} ч ${m % 60} мин` : `${m} мин`; };
// Рекорды (REC_KEYS in core.js): picture, caption, how the number reads, and the short name on the results screen
const REC_INFO = {
  k:  { pic: 'iSkull', label: 'врагов за забег', short: 'враги за забег', val: v => fmtNum(v) },
  lv: { pic: 's:gemBlue', label: 'уровень', short: 'уровень', val: v => v },
  g:  { pic: 'iCoin', label: 'золота за забег', short: 'золото за забег', val: v => fmtNum(v) },
  td: { pic: 'iMight', label: 'урона одним оружием', short: 'урон одного оружия', val: v => fmtNum(v) },
  n:  { pic: 'iEclipse', label: 'в Вечной ночи', short: 'Вечная ночь', val: fmt },
  st: { pic: 'iStreak', label: 'врагов одной серией', short: 'серия', val: v => fmtNum(v) },
};
const CHRON_RES = { win: ['Победа', 'win'], night: ['Вечная ночь', 'night'], dead: ['Пал', 'dead'], quit: ['Брошен', 'quit'] };
function showChronicle(back) {
  const R = meta.recs || {}, M = R.maps || {};
  const maps = Object.keys(MAPS).map(id => {
    const r = M[id], open = mapUnlocked(meta, id);
    return `<div class="crec${open ? '' : ' locked'}"><img src="${mapPic(id)}" alt=""><b>${MAPS[id].name}</b>
      ${r && r.runs ? `<span>Лучшее <em>${fmt(r.best)}</em></span><span>Побед <em>${r.wins}</em> из ${r.runs}</span>` : `<span>${open ? 'Ещё не было забегов' : 'Карта закрыта'}</span>`}</div>`;
  }).join('');
  const HR = heroRecs(meta);
  const heroCards = Object.keys(HEROES).map(id => {
    const r = HR[id], open = heroUnlocked(meta, id);
    return `<div class="crec hero${open ? '' : ' locked'}${r && r.wins ? ' won' : ''}"><img src="${portrait(id)}" alt=""><b>${HEROES[id].name}</b>
      ${r && r.runs ? `<span>Лучшее <em>${fmt(r.best)}</em></span><span>Побед <em>${r.wins}</em> из ${r.runs}</span>` : `<span>${open ? 'Ещё не было забегов' : 'Герой не открыт'}</span>`}</div>`;
  }).join('');
  const TOP = runRecords(meta), tops = REC_KEYS.map(k => {
    const r = TOP[k], I = REC_INFO[k], w = k === 'td' && r && WEAPONS[r.w] ? r.w : null;
    const pic = w ? armPic(w, false, 2) : I.pic.startsWith('s:') ? spritePic(I.pic.slice(2)) : icon(I.pic);
    if (!r || !r.v) return `<div class="rtop none"><img src="${pic}" alt=""><b>—</b><span>${I.label}</span></div>`;
    return `<div class="rtop"><img src="${pic}" alt=""><b>${I.val(r.v)}</b><span>${I.label}${w ? `: ${WEAPONS[w].name}` : ''}</span>
      <i>${HEROES[r.h] ? HEROES[r.h].name : ''}${MAPS[r.m] ? ' · ' + MAPS[r.m].name : ''}${r.day ? ' · ' + chronDay(r.day) : ''}</i></div>`;
  }).join('');
  const rows = (meta.runs || []).map(e => {
    const [label, cls] = CHRON_RES[e.r] || CHRON_RES.dead, hero = HEROES[e.h] ? e.h : 'wanderer';
    const arms = (e.w || []).filter(id => WEAPONS[id]).map(id => `<img src="${armPic(id, false, 2)}" alt="${WEAPONS[id].name}"${id === e.top ? ' class="top"' : ''}>`).join('');
    const tags = [e.dy ? `<img src="${icon('iDaily')}" alt="">Вызов дня` : '', e.c && e.c.length ? `испытаний: ${e.c.length}` : '',
      e.r === 'night' ? `ночь ${fmt(e.n)}${e.lords ? ` · Владыка пал ещё ${e.lords} ${timesWord(e.lords)}` : ''}` : '',
      e.by ? `<img src="${hurtPic(e.by)}" alt="">сразил: ${hurtName(e.by)}` : ''].filter(Boolean).join(' · ');
    return `<div class="crow ${cls}"><img class="pt" src="${portrait(hero)}" alt="">
      <div class="cmain"><b><i>${label}</i> ${fmt(e.t)}</b><span>${MAPS[e.m] ? MAPS[e.m].name : ''} · ${chronDay(e.day)}</span>${tags ? `<span class="ctag">${tags}</span>` : ''}<span class="carms">${arms}</span></div>
      <div class="cnum"><span>ур. <b>${e.lv}</b></span><span><b>${fmtNum(e.k)}</b> врагов</span><span><img src="${icon('iCoin')}" alt="">${fmtNum(e.g)}</span></div></div>`;
  }).join('');
  openPanel(`
    <h2>Летопись</h2>
    <p class="sub">${R.n ? `${fmtNum(R.n)} ${runsWord(R.n)} · в бою ${hoursLabel(R.time || 0)} · побеждено ${fmtNum(R.kills || 0)}` : 'Здесь появятся твои забеги'}</p>
    ${R.n ? `<p class="lbl">Рекорды</p>
    <div class="rtops">${tops}</div>` : ''}
    <p class="lbl">Карты</p>
    <div class="crecs">${maps}</div>
    <p class="lbl">Герои · победили Владыку ${heroesWon(meta)} из ${Object.keys(HEROES).length}</p>
    <div class="crecs heroes">${heroCards}</div>
    <p class="lbl">Последние забеги${(meta.runs || []).length ? ` · ${meta.runs.length}` : ''}</p>
    <div class="slist chron">${rows || '<p class="cempty">Пока пусто. Сыграй забег, и он ляжет сюда строчкой.</p>'}</div>
    <button class="btn" id="chronBack">Готово</button>
  `, 'shrine');
  $('chronBack').onclick = back;
}
function showBeast(id, back) {
  const d = ENEMIES[id], C = d.chain;
  const traits = [
    ['Здоровье', C ? `${d.hp * C.headHp} у головы, ${d.hp} у кольца` : d.hp], ['Урон', C ? `${d.dmg} голова, ${Math.round(d.dmg * C.bodyDmg)} кольцо` : d.dmg || 'не кусается'],
    ...(C ? [['Цепь', `голова и ${C.n - 1} колец`]] : []), ['Скорость', d.shield ? `${speedWord(d.speed)}, без щита ${speedWord(d.speed * d.shield.fast)}` : d.hear ? `${speedWord(d.speed)}, на звук бежит быстрее тебя` : d.gaze ? 'на виду не двигается, за спиной скачет быстрее тебя' : d.gaggle ? `${speedWord(d.speed)}, в погоне быстрее тебя` : d.jab ? `${speedWord(d.speed)}, летает быстрее тебя` : d.elk ? `${speedWord(d.speed)}, бросается намного быстрее тебя` : speedWord(d.speed)],
    ...(d.shield ? [['Щит', `держит ${d.shield.hits} выстрелов в лицо`]] : []),
    ...(d.ranged && d.ranged.stick ? [['Стрела', `застревает в первом враге на пути и ранит его в ${d.ranged.stick.mul === 2 ? 'два' : d.ranged.stick.mul} раза сильнее, чем тебя: держи толпу между собой и стрелком`]] : []),
    ...(d.dive && MAPS.dunes.carrion ? [['Падаль', `после ${CONFIG.carrion.hunt === 1 ? 'первого броска' : CONFIG.carrion.hunt + ' бросков'}, завидев убитого тролля, вепря или скорпиона за ${CONFIG.carrion.see} шагов, садится клевать и ${CONFIG.carrion.eat} с не трогает тебя; на земле его бьёт оружие`]] : []),
    ...(d.peck ? [['На огонёк', `кидается на огонёк в руке колдуна в ${d.peck.reach} шагах и срывает заклятье`]] : []),
    ...(d.ranged && !d.ranged.arrow ? [['Осечка', `удар, пока горит огонёк, взрывает заклятье: ему и соседям по ${Math.round(CONFIG.misfire.share * 100)}% его здоровья`]] : []),
    ...(d.blast ? [['Взрыв', `через ${String(d.blast.fuse).replace('.', ',')} с, тебе ${d.blast.hurt}, врагам рядом ${d.blast.foe}; убитый раньше, тебя не тронет`]] : []),
    ...(d.moth ? [['На огонь', `летит на огонь в ${d.moth.see} шагах и загорается; горящая ${d.moth.lit} с мчится к тебе, поджигая врагов по пути, и вспыхивает: тебе ${Math.round(d.dmg * d.moth.hurt)}, врагам рядом от ${d.moth.foe}; сбитая вспыхивает там, где упала${d.moth.spare ? ', но тебя не тронет' : ''}`]] : []),
    ...(d.lob ? [['Шишка', `бьёт на ${d.lob.dmg}, отскакивает на ${d.lob.hop} шагов дальше; бросок раз в ${String(d.lob.every).replace('.', ',')} с`]] : []),
    ...(d.lens ? [['Солнце', `пятно жжёт на ${d.lens.dmg} каждые ${String(d.lens.tick).replace('.', ',')} с, врагов в нём на ${d.lens.foe}; ползёт медленнее тебя`]] : []),
    ...(d.jet ? [['Струя', `обжигает на ${d.jet.dmg}, врагов в веере на ${d.jet.foe}; длиной ${d.jet.len} шагов`]] : []),
    ...(d.skate ? [['Брызги', `носится по прямой и у края экрана разворачивается на героя; проскочив мимо, брызжет назад: ${d.skate.spray.n} капли по ${d.skate.spray.dmg}`]] : []),
    ...(d.prowl ? [['Прыжок', `заходит со спины, припадает к земле и прыгает туда, куда ты идёшь: бьёт на ${Math.round(d.dmg * d.prowl.bite)}`]] : []),
    ...(d.howl ? [['Стая', `до ${d.howl.pack} волков кружат в ${d.howl.ring} шагах от тебя и не кусают, пока она не завоет; рядом с ней они ${d.howl.tough === 4 ? 'вчетверо' : `в ${d.howl.tough} раза`} крепче`],
      ['Вой', `через ${String(d.howl.tell).replace('.', ',')} с стая разом бросается туда, куда ты идёшь: укус ${Math.round(ENEMIES[d.howl.kin].dmg * d.howl.bite)}. Сверни, когда красный круг замер, и волки столкнутся: потеряют половину здоровья и ${d.howl.daze} с пролежат оглушённые`],
      ['Без вожачки', `сразишь её, и стая ${d.howl.scare} с бежит от тебя`]] : []),
    ...(d.gaze ? [['Взгляд', `стоит, пока ты смотришь в его сторону (куда шёл последний раз; вбок тоже видно); за спиной в ${Math.round(d.gaze.far)} шагах и ближе скачет к тебе`]] : []),
    ...(d.tongue ? [['Язык', `сидя между прыжками, ловит колдовской сгусток в ${d.tongue.reach} шагах от себя; потом ${String(d.tongue.cd).replace('.', ',')} с переваривает`]] : []),
    ...(d.jab ? [['Клюв', `ждёт в луже у тебя на пути; подойдёшь на ${d.jab.reach} шагов — втянет шею и ударит по прямой туда, куда ты идёшь: на ${d.jab.dmg}. Кто первый на линии, тому и удар: врагу ${d.jab.foe}, мелочь глотает целиком`]] : []),
    ...(d.gaggle ? [['Выводок', `гусак и ${d.gaggle.n - 1} гуся ходят гуськом; у гусака здоровья ${Math.round(d.hp * d.gaggle.lead)}`],
      ['Погоня', `побежишь от них, растопырят крылья и ${d.gaggle.long} с бегут быстрее тебя`],
      ['Испуг', `пойдёшь прямо на них, и вблизи они струсят: ${String(d.gaggle.run).replace('.', ',')} с мчатся туда, куда шёл ты, никого не кусают и сшибают врагов на пути. Каждый теряет ${Math.round(d.gaggle.cut * 100)}% здоровья, элита ${Math.round(d.gaggle.elite * 100)}%`]] : []),
    ...(d.plague ? [['Поодиночке', 'мирная: скачет поодаль, не кусается и сама от тебя отпрыгивает'],
      ['Рой', `собьются ${d.plague.need} и больше, потемнеют и через ${String(d.plague.stir).replace('.', ',')} с пролетят по полосе на земле: чем их больше, тем больнее, восемь жалят на ${Math.round(d.dmg * (d.plague.bite + d.plague.each * 8))}`],
      ['Проредить', `останется меньше ${d.plague.least}, пока темнеют, и рой не взлетит. Грачи клюют её с земли`]] : []),
    ...(d.rides ? [['Седоки', `берёт до трёх пыльников, скелетов или скорпионов, вепря с одним из них либо одного тролля и высаживает их там, куда ты идёшь; место за ${String(d.rides.lock).replace('.', ',')} с проступит на песке`],
      ['Сбитый', `седоки падают: теряют половину здоровья и ${String(d.rides.daze).replace('.', ',')} с лежат. Ковёр ${d.rides.rug.life} с ждёт на песке: встань на него, и он ${String(d.rides.rug.air).replace('.', ',')} с понесёт тебя над толпой`]] : []),
    ...(d.toss ? [['Серп', `в ${d.toss.near} шагах поднимает серп, и на земле ложится петля: серп летит по ней туда, куда ты идёшь, и назад ей в руку. Тебя режет на ${d.toss.dmg}, врагов на петле на ${d.toss.cut}; внутри петли безопасно`]] : []),
    ...(d.elk ? [['Нрав', 'мирный: бредёт мимо и никого не трогает, твоё оружие в него не целится. Заденешь его ударом по площади или шальным выстрелом, и он рассвирепеет'],
      ['Рога', `рассвирепев, ${d.elk.charges === 3 ? 'трижды' : d.elk.charges + ' раза'} бросается на тебя по прямой; врагов на пути бьёт на ${d.elk.gore} и ${Math.round(d.elk.part * 100)}% их здоровья и раскидывает`]] : []),
    ...(d.straw ? [['Солома', `подожжённый горит в ${d.straw.burn === 2 ? 'два' : d.straw.burn} раза сильнее`]] : []),
    ...(d.hear ? [['Слух', `слышит шаги за ${d.hear.r} шагов (крадущегося ближе), рывок в ${String(d.hear.loud).replace('.', ',')} раза дальше; на бегу бьёт на ${Math.round(d.dmg * d.hear.bite)}. Замри на ${String(d.hear.still).replace('.', ',')} с, и он тебя потеряет`]] : []),
    ...(d.siege ? [['Болт', `бьёт на ${d.siege.dmg} по красной линии и пробивает врагов на ${d.siege.foe}; ${d.siege.shots} выстрела с одной рогатины`]] : []),
    ...(d.sap ? [['Заряд', `тлеет, пока не подойдёшь; тогда через ${String(d.sap.fuse).replace('.', ',')} с бьёт на ${d.sap.dmg}, врагов в круге на ${d.sap.foeDmg}`]] : []),
    ...(d.muck ? [['Тина', `ком бьёт на ${d.muck.dmg}, лужа держит ${d.muck.life} секунд`]] : []),
    ...(d.rope ? [['Верёвка', `ходят парой, верёвка бьёт на ${Math.round(d.dmg * d.rope.mul)} и путает ноги на ${String(d.rope.t).replace('.', ',')} с`]] : []),
    ...(d.dam ? [['Запруда', `${d.dam.n} брёвен поперёк пути, стоит ${d.dam.life} секунд, держит и врагов`]] : []),
    ...(d.ring ? [['Кольцо', `бьёт на ${d.ring.hurt}, в нём ${d.ring.gaps} просвета`]] : []),
    ...(d.slam ? [['Глыба', `издали, бьёт на ${Math.round(d.dmg * CONFIG.guardThrow.mul)}`]] : []),
    ...(d.blow ? [['Порыв', `клин на ${d.blow.len} шагов, песок сечёт на ${Math.round(d.dmg * d.blow.sting)}`]] : []),
    ...(d.numb ? [['Обморожение', `${d.numb.t} секунды всё оружие бьёт в ${(1 / d.numb.rate).toFixed(1).replace('.', ',')} раза реже`]] : []),
    ...(d.chainBall ? [['Ядро', `кружит на ${d.chainBall.R} шагов, бьёт на ${Math.round(d.dmg * d.chainBall.mul)}, задевает и своих`]] : []),
    ...(d.rank ? [['Ход', `только прямо; рывок до ${d.rank.far} шагов бьёт на ${Math.round(d.dmg * d.rank.bite)} и давит своих`], ['Камень', `целая держит ${Math.round((1 - d.rank.cut) * 100)}% удара, а застряв, получает на ${Math.round((d.rank.frail - 1) * 100)}% больше`]] : []),
    ...(d.stove ? [['Тяга', `${String(d.stove.draw).replace('.', ',')} с тянет в топку всё перед собой: врагов глотает, тебя обожжёт на ${Math.round(d.dmg * d.stove.bite)} и выплюнет`], ['Караваи', `один за каждых ${d.stove.per} съеденных, лечит ${d.stove.heal} здоровья; голодная плюёт углями`], ['Перекормишь', `на ${d.stove.need}-м враге лопнет и ударит всех вокруг`], ['Кирпич', `за закрытой дверцей удары слабее на ${Math.round((1 - d.stove.closed) * 100)}%, в открытую топку сильнее на ${Math.round((d.stove.opened - 1) * 100)}%`]] : []),
    ...(d.flax ? [['Сказ про лён', `${d.flax.n} примет за ${d.flax.ask} секунд; каждая держит врагов в ${d.flax.bind.r} шагах от себя ${String(d.flax.bind.t).replace('.', ',')} с`],
      ['Доскажешь', `серп обойдёт круг в ${d.flax.reap.r} шага: у врагов ${Math.round(d.flax.reap.part * 100)}% здоровья долой. А рубаха примет на себя ${d.flax.shirt} ран`],
      ['Не успеешь', `станет врагом и ударит серпом на ${Math.round(d.dmg * d.flax.wrath.hurt)}, до ${d.flax.wrath.n} раз`]] : []),
    ...(d.jinn ? [['Ладони', `сходятся там, куда бежит герой: ранят его на ${Math.round(d.dmg * d.jinn.clap.hurt)}, а врагов между ними на половину здоровья`],
      ['Лампа', `потри её, и джинн исполнит ${d.jinn.wish.n} желания: вылечит, хлопнет по толпе или осыплет золотом. Лампа сражённого лежит ещё ${d.jinn.lie} секунд`]] : []),
    ...(d.knife ? [['Нож', `воткнёт в пень и встанет волком на ${d.knife.dur} секунд; пока нож в пне, сражённый волк поднимется до ${d.knife.most} раз`],
      ['Выдернешь', `нож сам полетит в волка и сразит его, а всех на пути и рядом с ним ранит на ${d.knife.cut} и ещё половину их здоровья`]] : []),
    ...(d.hose ? [['Вода', `до ${d.hose.water} с бьёт из шланга на ${d.hose.reach} шагов и поворачивает за тобой: отталкивает и ранит, сносит врагов и тушит огонь. Пока он занят, урон по нему меньше на ${Math.round((1 - d.hose.guard) * 100)}%`],
      ['Наступи на шланг', `вода встанет, а шланг за ${String(d.hose.swell).replace('.', ',')} с раздуется. Из швов бьёт вода и отпихивает тех, кто рядом`],
      ['Сойди', `и пожарный до ${String(d.hose.fly[1]).replace('.', ',')} с полетит на шланге по толпе: кого заденет, потеряет ${Math.round(d.hose.share * 100)}% здоровья, элита ${Math.round(d.hose.own * 100)}%. Потом он ${String(d.hose.sit).replace('.', ',')} с сидит в луже, урон по нему больше на ${Math.round((d.hose.frail - 1) * 100)}%, а тебе +${d.hose.heal} здоровья и кристаллы`]] : []),
    ...(d.wrap ? [['Бинт', `бросит конец бинта и поймает тебя за ногу. Останешься рядом, за ${String(d.wrap.swath).replace('.', ',')} с спеленает: ранит, и ${String(d.wrap.hold).replace('.', ',')} с простоишь, как куколка. Рывок рвёт пелёнки`],
      ['Беги от неё', `бинт натянется, и мумия волчком покатится следом. Каждый из ${d.wrap.coils} витков отнимет у врагов рядом ${Math.round(d.wrap.share * 100)}% здоровья, у элиты ${Math.round(d.wrap.own * 100)}%, а кто попадёт под натянутый бинт, споткнётся`],
      ['Подштанники', `размоталась вся: скелет стесняется ${String(d.wrap.bare).replace('.', ',')} с и получает вдвое больше урона, толпа вокруг хохочет, а тебе +${d.wrap.heal} здоровья и кристаллы`]] : []),
    ...(d.rink ? [['Прорезь', `прыгнет и за ${String(d.rink.turn).replace('.', ',')} с вырежет кольцо вокруг тебя. Замкнёт, и льдина перевернётся: враги на ней потеряют ${Math.round(d.rink.share * 100)}% здоровья, элита ${Math.round(d.rink.own * 100)}%, а тебя ранит и остудит`],
      ['Сойди последним', `дай толпе собраться на льдине и шагни за прорезь перед самым концом. ${d.rink.six} врагов в воде, и судьи поднимут 6,0, а на лёд полетят цветы с кристаллами`],
      ['Подножка', `налети на него, пока он режет: укатится сквозь толпу, отнимая ${Math.round(d.rink.bowlShare * 100)}% здоровья, и ${String(d.rink.down).replace('.', ',')} с пролежит, получая на ${Math.round((d.rink.frail - 1) * 100)}% больше`]] : []),
    ...(d.whistle ? [['Свист', `нагребёт горку, влезет и свистнет ${d.whistle.beats} раза, каждый раз краснее. Всех, до кого дойдёт кольцо, сносит прочь от горки, а кто налетит на тебя, ранит на ${Math.round(d.whistle.bite * 100)}% своего удара`],
      ['Царь горы', `взбеги на горку: рак скатится и ${String(d.whistle.back).replace('.', ',')} с лежит на спине, получая на ${Math.round((d.whistle.frail - 1) * 100)}% больше, а свистулька твоя`],
      ['Своя свистулька', `${d.whistle.shrill} свиста, раз в ${d.whistle.each} с: отбрасывают всех вокруг, глушат и отнимают ${Math.round(d.whistle.share * 100)}% здоровья`]] : []),
    ...(d.lace ? [['Нитки', `до ${d.lace.n} врагов разом; вздёрнет их, а красные круги побегут за тобой; когда круги замрут, куклы прыгнут туда и ранят на ${Math.round(d.dmg * d.lace.bite)}. На нитке враг получает лишь ${Math.round(d.lace.guard * 100)}% удара`],
      ['Порвать', `пробеги сквозь нитку: враг рухнет, потеряет ${Math.round(d.lace.part * 100)}% здоровья и полежит. После ${d.lace.need} порванных она ${String(d.lace.tangle).replace('.', ',')} с барахтается в своём кружеве и получает на ${Math.round((d.lace.frail - 1) * 100)}% больше`],
      ['Сразить её', 'все, кто висел на нитках, упадут и потеряют половину здоровья']] : []),
    ...(d.lode ? [['Железо', `летит к нему по красным полосам: бьёт тебя на ${Math.round(d.dmg * d.lode.hurt)}, а врагов на пути на ${d.lode.foe} и ещё на треть их здоровья`],
      ['Латы', `в железе держит ${Math.round((1 - d.lode.guard) * 100)}% удара, а раскидав его, лежит без сил и получает на ${Math.round((d.lode.frail - 1) * 100)}% больше`], ['Подобрать', `каждая железка стоит монету; не осталось ни одной, и он гудит впустую`]] : []),
    ...(d.mime ? [['Танец', `${d.mime.dur} секунд повторяет твои шаги за чертой; кого заденет, режет, а после ${d.mime.need} порезов разбивается`], ['Черта', `наступишь — потеряешь ${Math.round(d.dmg * d.mime.bump)}, а рывок разобьёт её даром`]] : []),
    ...(d.lay ? [['Кладка', `яйцо раз в ${d.lay.every} секунд, не больше ${d.lay.max} сразу`]] : []),
    ...(d.egg ? [['Вылупится', `через ${d.egg.hatch} секунд, ${d.egg.n} уголька`]] : []),
    ...(d.banner ? [['Знамя', `враги в ${d.banner.r} шагах от него быстрее на ${Math.round((d.banner.speed - 1) * 100)}%`]] : []),
    ['Где', beastMaps(id).map(m => MAPS[m].name).join(', ')],
    ['Побеждено', fmtNum(meta.beasts[id] || 0)],
    ...((meta.wounds || {})[id] >= 1 ? [['Ранил тебя', `${fmtNum(Math.round(meta.wounds[id]))} здоровья${(meta.felled || {})[id] ? `, сразил ${meta.felled[id]} ${timesWord(meta.felled[id])}` : ''}`]] : []),
  ];
  const tip = hurtTip(id);
  openPanel(`
    <div class="bhero${C ? ' chain' : ''}">${C ? [3, 2, 1].map(f => `<img src="${renderer.iconURL(C.part, 4, f)}" alt="">`).join('') : ''}<img src="${beastPic(id, false, C ? 68 : 96)}" alt=""></div>
    <h2>${d.name}</h2>
    ${d.boss ? `<p class="sub">${d.final ? 'Владыка' : 'Страж'}</p>` : ''}
    <p class="lore">${LORE[id] || ''}</p>
    <dl class="btraits">${traits.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    ${tip ? `<p class="htip"><b>Совет</b>${tip}</p>` : ''}
    <button class="btn" id="beastPageBack">Назад</button>
  `, 'shrine');
  $('beastPageBack').onclick = back;
}
// События карт: each map's own event has a card under the foes, dark until met once (sr_meta.evs: times met, counted
// in handleEvents by the event that starts it); its page tells what happens, how often it came, what it took, and advice
const MAP_EVENTS = {
  herd:     { name: 'Сумеречное стадо', map: 'forest', sprite: 'stag', ev: 'herd', hurt: 'herd',
              text: 'Призрачные олени проносятся сквозь лес, три волны подряд. Сперва у края клубится пыль: по этой полосе они и побегут. Кто на ней останется, того растопчут, врагов тоже.' },
  blizzard: { name: 'Метель', map: 'pass', sprite: 'drift', ev: 'blizzard',
              text: 'С перевала налетает ветер и гонит снег через всё поле. По ветру бежишь быстрее, против ветра вязнешь, а кристаллы опыта ветер уносит за собой.',
              tip: 'Иди по ветру и лови кристаллы, которые он несёт' },
  hotspring: { name: 'Горячий источник', map: 'pass', sprite: 'hotSpring', ev: 'springup',
              text: 'Рядом с тобой из-под снега бьёт горячий источник: проталина, камни и бирюзовая вода, над ней пар. Войди в воду, и раны быстро затягиваются, пока источник не отдаст всё тепло (45 здоровья), а замёрзшие руки отогреваются вчетверо быстрее. Враги в воде вязнут, ледяные комки и огоньки тают. Остыв, источник затягивается льдом.',
              tip: 'Ранен? Пробеги через источник, а толпа завязнет в воде за тобой' },
  rain:     { name: 'Огненный дождь', map: 'ash', sprite: 'meteor', ev: 'rain', hurt: 'meteor',
              text: 'С неба падают раскалённые камни. За миг до удара на земле темнеет круг, после остаётся тлеющее пятно. Врагам от камней достаётся не меньше, чем тебе.' },
  rift:     { name: 'Разлом', map: 'ash', sprite: 'riftRock', ev: 'riftcrack', hurt: 'rift',
              text: 'Земля трескается неровной линией через всё поле, совсем рядом с тобой. Пока трещина бежит и раскаляется, есть пара секунд сойти с неё. Потом в ней поднимается лава: кто на ней стоит, обжигается, а враги, что лезут через разлом, сгорают.' },
  geyser:   { name: 'Гейзеры', map: 'ash', sprite: 'geyserVent', ev: 'geyserup',
              text: 'Рядом с тобой земля трескается, и из трещин встают три гейзера. Они бьют по очереди: сперва бурлят, потом выбрасывают столб пара. Врагов на гейзере он ошпарит и подкинет, а тебя перебросит далеко вперёд, над толпой, и там, где ты приземлишься, удар раскидает врагов.',
              tip: 'Окружили? Встань на бурлящий гейзер и улетай, куда шёл' },
  tide:     { name: 'Прилив', map: 'marsh', sprite: 'mire', ev: 'tide',
              text: 'Трясина разливается, и из воды встают утопленники. В разлившейся топи вязнешь, а болотным тварям хоть бы что.',
              tip: 'Держись суши, пока вода не спадёт' },
  wisps:    { name: 'Болотные огни', map: 'marsh', sprite: 'bogLight', ev: 'wispup',
              text: 'Над топью загорается бледный огонёк. Догони его, и он рассыплется искрами, оставит монету и перелетит дальше, чаще всего прямо в трясину. Огонёк, которого долго никто не ловит, гаснет. Шестой поджигает болотный газ по всему пройденному пути: пламя бежит от первого огонька к последнему и жжёт всех врагов, что шли за тобой следом, а там, где оно догорело, остаётся сундук.',
              tip: 'Веди толпу за собой по следу огней: в конце он вспыхнет' },
  murk:     { name: 'Болотный морок', map: 'marsh', sprite: 'murkBank', ev: 'murkup',
              text: 'Над топью встаёт белый туман. В нём враги видят тебя только вблизи, а остальные теряют из виду: бредут туда, где видели тебя в последний раз, принюхиваются и идут наугад. Над потерявшим встаёт «?», над нашедшим «!». Стража, элиту и Владыку туман не обманет.',
              tip: 'Не стой на месте: уйди в туман, и толпа побредёт к пустому месту' },
  alarm:    { name: 'Набат', map: 'ruins', sprite: 'sentryHorn', ev: 'alarm',
              text: 'Над заставой бьёт колокол. Мёртвые гарнизоны бегут на звон быстрее, зато опыта с каждого вдвое.',
              tip: 'Самое время собирать кристаллы, только не дай толпе себя догнать' },
  watch:    { name: 'Сторожевой костёр', map: 'ruins', sprite: 'watchFire', ev: 'watchup',
              text: 'На руинах вспыхивает старый сторожевой костёр, и мертвецы идут на живой огонь, чтобы его затоптать. Каждый у костра гасит его понемногу. Продержи его 20 секунд, и он взметнётся сигнальным столбом: обожжёт и отбросит всех вокруг и оставит сундук. У огня и ты согреваешься.',
              tip: 'Встань у костра и бей тех, кто к нему идёт: они отвлеклись от тебя' },
  mill:     { name: 'Жернов', map: 'ruins', sprite: 'millstone', ev: 'millup',
              text: 'Со старой мельницы срывается жернов и встаёт на ребро рядом с тобой. Он тяжёлый: враги обходят его, а ты упираешься. Врежься в него с разбега, и он покатится прочь от тебя, давя мертвецов на пути, пока не замедлится. Рывком толкнёшь сильнее. Элиту жернов не давит, а только ранит и теряет разгон, а о стража встаёт как вкопанный. Летучих мышей и духов он не задевает. Через полминуты жернов трескается.',
              tip: 'Встань так, чтобы толпа была за жерновом, и толкай его прямо в неё' },
  pendulum: { name: 'Маятник', map: 'ruins', sprite: 'pendBlade', ev: 'pendup', hurt: 'pendulum',
              text: 'С высокой арки заставы на цепи опускается тяжёлая секира и качается поперёк твоего пути, туда и обратно. Пока она летит быстро, режет всех на своей черте: мертвецов насмерть, элиту и стражей ранит. Тебя тоже. У краёв она замедляется и не режет, а рывок проносит под ней. Через 22 секунды её поднимают обратно.',
              tip: 'Перебеги черту, пока секира у края, и уводи толпу за собой: она полезет прямо под лезвие' },
  cavein:   { name: 'Обвал', map: 'mines', sprite: 'caveheap', ev: 'caveup', hurt: 'cavein',
              text: 'Свод копей трескается там, куда ты идёшь, и в тёмный круг рушатся камни. Они ранят тебя и давят врагов, а завал потом придётся обходить.' },
  vein:     { name: 'Самоцветная жила', map: 'mines', sprite: 'vein', ev: 'veinup',
              text: 'Неподалёку от тебя из пола выпирает скала, а из неё растут кристаллы: самоцветная жила. Каждый удар оружия по ней выбивает кристалл опыта, а встав вплотную, ты копаешь сам: кристалл каждые 0,4 секунды. В жиле восемнадцать кристаллов, последний — её сердце, он стоит четырёх. Через полминуты жила уходит под землю со всем, что в ней осталось. Рудоеды охотно подбирают выбитые кристаллы.',
              tip: 'Встань к жиле вплотную, когда вокруг тихо, а оружием по площади выбьешь её ещё быстрее' },
  shaft:    { name: 'Старая штольня', map: 'mines', sprite: 'shaft', ev: 'shaftup',
              text: 'Пол проваливается, и открываются две старые штольни: одна рядом с тобой, другая шагах в ста тридцати, по ту сторону от толпы. Между ними под полом мерцает пунктир. Ступи в одну, и ты пробежишь под землёй к другой: никакой удар тебя там не достанет, а толпа останется на месте. Из штольни, откуда ты вылез, вырываются камни и раскидывают врагов вокруг. Четыре хода туда и обратно или полминуты, и штольни обваливаются.',
              tip: 'Подпусти толпу ближе и ныряй: камни на выходе расчистят место, а толпе придётся идти через всё поле' },
  gas:      { name: 'Гремучий газ', map: 'mines', sprite: 'gasPuff', ev: 'gasup', hurt: 'gas',
              text: 'Из трещин в полу сочится жёлтый газ, и вокруг тебя повисают три облака. Ударь врага, стоящего в облаке, и пламя побежит по нему, а через миг облако рванёт: врагов внутри ранит и раскидает, а соседнее облако загорится следом. Если ты сам в облаке, взрыв ранит и тебя.',
              tip: 'Заманивай толпу в облако и бей, а сам держись снаружи. Вспыхнуло рядом: шаг или рывок из оранжевого круга' },
  fairy:    { name: 'Ведьмин круг', map: 'forest', sprite: 'fairyShroom', ev: 'fairyup',
              text: 'На поляне вырастает кольцо бледных грибов. Кто простоит в нём четыре секунды, пусть и урывками, тот разбудит круг: грибы загорятся один за другим, споры отбросят врагов вокруг, герой подлечится, а в середине останется сундук. Нетронутый круг через шестнадцать секунд увядает.',
              tip: 'Заходи в круг, пока толпа далеко, и кружи внутри него' },
  thunder:  { name: 'Сухая гроза', map: 'forest', sprite: 'thunderGrass', ev: 'thunderup', hurt: 'thunder',
              text: 'Над лесом проходит гроза без дождя. Там, куда ударит молния, сперва темнеет пятно, потом вспыхивает трава, и огонь бежит во все стороны, пока не выгорит поляна. Кто стоит в пламени, тот горит, враги тоже. Выгоревшая трава остаётся чёрной золой, и второй раз она не загорится.',
              tip: 'Отходи на чёрную золу: она уже не горит. А толпу веди через огонь' },
  avalanche: { name: 'Лавина', map: 'pass', sprite: 'crag', ev: 'avalanche', hurt: 'avalanche',
              text: 'Склон над перевалом гудит, и из снега вокруг поднимаются скалы. Через пару секунд сверху через всё поле катится стена снега. Под скалой она расступается, а всех на открытом снегу хоронит: врагов насмерть, тебя ранит и тащит вниз. Летуны и духи проносятся над ней.',
              tip: 'Встань прямо под скалой, в светлую полосу, и жди. Рывок тоже проносит сквозь снег' },
  funnel:   { name: 'Воронка', map: 'dunes', sprite: 'ripple', ev: 'funnelup', hurt: 'funnel',
              text: 'Пески поют, и рядом открывается воронка. Она тянет к середине и глотает врагов целиком, а в самой середине жжёт и тебя.' },
  sail:     { name: 'Песчаная ладья', map: 'dunes', sprite: 'sailIcon', ev: 'sailup',
              text: 'Ветер пригоняет к герою песчаную ладью на полозьях и ждёт 25 секунд. Встань на неё, и 12 секунд она мчит тебя по дюнам вдвое быстрее, чем ты бегаешь. Остановить её нельзя, а рывок ждёт, зато нос таранит каждого врага на пути и отбрасывает в сторону. Потом парус рвётся, и ладья рассыпается на доски.',
              tip: 'Рули джойстиком прямо в толпу: таран бьёт сильнее, чем кажется. Только не правь на стража' },
  caravan:  { name: 'Призрачный караван', map: 'dunes', sprite: 'camel', ev: 'caravanup',
              text: 'Мимо тебя по дюнам бредёт призрачный караван: четыре верблюда, на каждом пять тюков. Иди сквозь верблюдов, и тюки посыплются: из тюка выпадает кристалл, монета или зелье. Оружие проходит сквозь призраков. Тебя они пропускают, а пешие враги упираются в караван и обходят его.',
              tip: 'Перейди караван, и толпа застрянет по ту сторону. Иди рядом, пока сыплются тюки' },
  organ:    { name: 'Хрустальный орган', map: 'mines', sprite: 'orgIcon', ev: 'orgup',
              text: 'Раз в две с половиной минуты над тобой из пола вырастают пять хрустальных труб, а от них вниз ложатся пять светлых струн. Трубы играют, и ноты бегут по струнам. Встань на струну, поймай ноту, и она зазвенит вокруг тебя: волна ударит и отбросит врагов, а под ноги упадёт кристалл опыта. Чем больше нот поймано подряд, тем шире волна и тем медленнее идёт заслушавшаяся толпа, но одна разбитая нота сбивает счёт. Последняя нота золотая и бьёт вдвое сильнее. За восемь нот из десяти орган оставляет сундук, а если не упустить ни одной, запоёт во все трубы. Каждый следующий орган играет дольше и быстрее.',
              tip: 'Отойди от труб вниз по струнам: чем ты дальше, тем раньше видно, какая нота побежит следующей' },
  gate:     { name: 'Ворота заставы', map: 'ruins', sprite: 'gateIcon', ev: 'gateup',
              text: 'Почти раз в три минуты из земли встаёт кусок крепостной стены с воротами и стоит полминуты. Пешие враги обходят стену или лезут в ворота, чужие стрелы об неё ломаются, а твоё оружие бьёт поверх. Пробеги сквозь ворота, и там, откуда ты прибежал, из земли поднимется мёртвый караул и бросится следом. Щиты берегут его от любого оружия, но не от решётки: она рухнет, как только погоня набьётся в ворота. Через пару секунд решётка поднимется, и можно бежать снова. За десятерых раздавленных с башни упадёт сундук. Страж сквозь стену проломится, а под конец она осыпается на всех, кто к ней жмётся.',
              tip: 'Пробежал? Стой напротив ворот шагах в тридцати, чтобы погоня бежала прямо, а не в обход' },
  hut:      { name: 'Избушка на курьих ножках', map: 'forest', sprite: 'hutIcon', ev: 'hutup',
              text: 'Раз в две с половиной минуты через лес шагает избушка, и её куриные лапы топчут врагов. Рядом с тобой она останавливается на полминуты и всё время поворачивается к тебе спиной, а при каждом повороте раскидывает когтями всех, кто рядом. Обеги её быстрее, чем она поворачивается, и встань перед дверью. Тогда избушка плюхнется на землю, оглушит толпу, а из печи вылетят от трёх до восьми пирожков: чем больше врагов она распинала, тем больше. Каждый пирожок лечит 8 здоровья. Потом она встанет и уйдёт прямо по самой густой толпе.',
              tip: 'Бегай почти вплотную к избушке: чем короче круг, тем легче её обогнать. Толпа тянется за тобой и сама попадает под когти. Золотые стрелки ведут к двери' },
  barkhan:  { name: 'Бархан', map: 'dunes', sprite: 'barkhanIcon', ev: 'bkhup',
              text: 'Раз в две с половиной минуты рядом с тобой встаёт бархан: полумесяц с пологим склоном снаружи и крутым внутри. Пробеги по светлому гребню, и песок под ногами сползёт в ложбину. Пеших врагов он ранит, стаскивает к середине и засыпает по пояс: пока не выберутся, они не шагают. Кристаллы съезжают туда же. Обрушь весь гребень, и дюна запоёт: враги вокруг замрут, слушая. Если она засыпала шестерых или больше, в ложбине откроется сундук, иначе только монета. Через 36 секунд бархан развеет ветер.',
              tip: 'Не спеши на гребень: сперва покружи вокруг бархана. Толпа пойдёт к тебе напрямик через ложбину и увязнет в рыхлом песке, вот тогда и беги по гребню от рога до рога' },
  plough:   { name: 'Обережная борозда', map: 'field', sprite: 'plough', ev: 'ploughup',
              text: 'В ржи встаёт призрачная соха и ждёт 20 секунд. Возьмись за неё, и 12 секунд она тащится за тобой, чуть замедляя шаг, а её лемех пашет светлую борозду. Где лемех пересечёт свою же борозду, замкнутое кольцо вспыхнет: все враги внутри него сгорят, элите и стражу достанется меньше. Чем дальше в ночь, тем жарче огонь.',
              tip: 'Обходи толпу по кругу: враги срезают путь внутрь, и кольцо накроет их всех. Маленькие петли не считаются' },
  deadwood: { name: 'Сухостой', map: 'forest', sprite: 'deadtree', ev: 'dwup', hurt: 'deadwood',
              text: 'Раз в 100 секунд рядом с тобой из тумана выходит мёртвое дерево. Третий удар твоего оружия подрубает его, и оно валится туда, где под стволом окажется больше всего врагов (но не на то место, где ты стоишь). Оно скрипит полсекунды (на земле видно, куда ляжет ствол), а потом падает и бьёт всех врагов под стволом на 70 урона (стражам меньше), отбрасывая их в стороны. Тебя оно тоже заденет, если зайдёшь под него, пока оно скрипит. Поваленный ствол 18 секунд лежит поперёк пути: пешие враги обходят его, а ты перешагиваешь. Не срубленное за 40 секунд дерево уходит обратно в туман.',
              tip: 'Стой у дерева, пока толпа не подойдёт, и только тогда руби: оно рухнет туда, где врагов гуще. А ствол потом прикроет тебя с той стороны' },
  swing:    { name: 'Качели', map: 'forest', sprite: 'kchicon', ev: 'kchup',
              text: 'Раз в две с половиной минуты на поляне встают качели: берёзовые стойки, верёвки и доска с конскими головами. Пока тебя нет, на них катается кто-нибудь из врагов; взойди, и он улетит в толпу. Качели сами ходят влево и вправо, а ты жми туда, куда летишь: каждый мах в лад поднимает доску выше, мах невпопад опускает. Доска бьёт всех, кого заденет, и чем выше размах, тем сильнее. После шести махов в лад доска идёт через верх: «солнышко», а с него прыжок в самую гущу, здоровье, золото и кристаллы со всей поляны. Рывок: прыгнуть раньше. Три маха невпопад подряд, и ты свалишься с кружащейся головой.',
              tip: 'Стрелки сбоку показывают, куда жать сейчас; позеленели, значит, всё верно. Меняй сторону, когда доска замирает вверху. На качелях не кусают, а стрелы ранят вдвое слабее. Страж под доской сбивает размах' },
  karavay:  { name: 'Каравай', map: 'field', sprite: 'krvicon', ev: 'krvup',
              text: 'Раз в две с лишним минуты во ржи на вышитом рушнике встаёт огромный каравай. Подойди, и до двенадцати врагов возьмутся за руки и встанут хороводом: не кусаются, чужих не пускают, а выстрелы запутаются в гирлянде. Поют четыре строчки, каждый раз в новом порядке. «Вышины»: беги. «Нижины»: замри. «Ширины»: беги к хороводу. «Ужины»: к хлебу. Попал в лад, и хоровод ударит по всем, кто толпится снаружи. Потом «кого хочешь, выбирай»: коснись любого, он рассыплется крошками, а остальные разлетятся в толпу. За каждую строчку в лад здоровье, кристаллы и золото, за все четыре вдвое больше. Рывком можно выскочить раньше.',
              tip: 'Иди к караваю, когда за спиной толпа: хоровод бьёт тех, кто остался снаружи. Делать, что поют, нужно под самый конец строчки, когда полоска над словом краснеет. Рядом со стражем хоровода не будет' },
  trolley:  { name: 'Вагонетки', map: 'mines', sprite: 'trlIcon', ev: 'trlup', hurt: 'trolley',
              text: 'Раз в две с половиной минуты из-под пола встаёт старая шахтная дорога. За стрелкой она расходится на две ветки, и по ней один за другим летят три состава: три, четыре и пять вагонеток. Кто стоит на светящейся ветке, отлетает в сторону и теряет больше половины здоровья, элита 14%, страж 3,5%. Рычаг у стрелки переводит состав на другую ветку, просто коснись его. После каждого состава стрелка перескакивает сама. Тебя вагонетка тоже собьёт. От последнего состава отцепляется вагонетка и опрокидывается: чем больше врагов сбили все три, тем больше в ней кристаллов и золота',
              tip: 'Встань так, чтобы светящаяся ветка легла между тобой и толпой: погоня сама выйдет на рельсы. Толпа собралась на другой ветке? Хватит одного касания рычага' },
  joust:    { name: 'Призрачный турнир', map: 'ruins', sprite: 'jstIcon', ev: 'jstup', hurt: 'joust',
              text: 'Раз в три с половиной минуты рядом встаёт расписной барьер. У синего флага ждёт призрачный конь, у красного рыцарь на своём. Подойди к коню, и ты в седле: скачешь почти вдвое быстрее, раны на четверть легче, а кто попал под копыта, отлетает и теряет четверть здоровья. Скачи рыцарю навстречу вдоль своей стороны барьера: твоё копьё ударит в щит, и толпу вокруг раскидает. Стоишь на месте или скачешь прочь, и копьё достанется тебе. Кто первым возьмёт два удара, тот и победил. Рыцарь выбит из седла: на земле остаётся золото, а конь ещё 4 секунды твой и топчет больнее. Не пропустил ни удара, и он твой на 8 секунд. Проиграл, и конь ускачет',
              tip: 'После удара скачи дальше, до другого флага, и там разворачивайся: рыцарь ждёт, пока ты не доедешь. Начинай разбег, как только он опустит копьё' },
  carousel: { name: 'Карусель на льду', map: 'pass', sprite: 'krsIcon', ev: 'krsup',
              text: 'Раз в две с половиной минуты изо льда поднимается столб с длинной жердью, а на верёвке за ней едут расписные сани. Упрись в жердь и бегай вокруг столба: чем ближе к нему, тем быстрее всё крутится. Сани сбивают врагов, троих подбирают и катают, а жердь расталкивает толпу. Пока ты толкаешь, раны на две пятых легче. За каждый круг падает баранка, она лечит 6 здоровья. После шести кругов верёвка соскочит с жерди и намотается на столб: сани пройдут по спирали через всю толпу и улетят в сугроб. Если они сбили двадцать разных врагов, у столба останется сундук.',
              tip: 'Держись вплотную к столбу и не меняй сторону: от разворота карусель тормозит. Чем больше толпа вокруг, тем лучше: сани пройдут сквозь неё, а тебя не тронут' },
  sphinx:   { name: 'Каменный сфинкс', map: 'dunes', sprite: 'sphicon', ev: 'sphup', hurt: 'sphinx',
              text: 'Раз в две с половиной минуты из песка встаёт каменный сфинкс, а перед ним три плиты с портретами врагов. Он загадывает до трёх загадок об этом забеге: кого ты сразил больше или меньше, кто крепче, быстрее, кто бьёт больнее. На каждую 11 секунд: встань на плиту и подожди, пока замкнётся кольцо. Верный ответ, и глаза сфинкса вспыхивают: весь названный род вокруг рассыпается песком, а остальные каменеют на две секунды. За три ответа он оставит сундук. За ошибку ударит лапой и уйдёт',
              tip: 'Возле сфинкса враги еле бредут, так что время подумать есть. Живучесть, скорость и силу удара каждого врага знает бестиарий, а своих побеждённых считай сам. Ошибся: сразу беги с плиты, лапа упадёт через миг' },
  swans:    { name: 'Царевна-лягушка', map: 'marsh', sprite: 'swnicon', ev: 'swnup',
              text: 'Раз в две с половиной минуты на кувшинке ждёт лягушка в венце, а неподалёку в землю вонзается стрела. Подбери её и отнеси лягушке за 34 секунды: шкурка спадёт, толпу отбросит, и царевна пустится в пляс. Раз в такт она слушается твоих ног: бежишь влево, из левого рукава разольётся озеро, и враги в нём вязнут; вправо, из правого вылетят лебеди и отнимут 40% здоровья у всех на пути, а у тех, кто в воде, вдвое больше; выстрелы они сбивают крыльями. Стоишь, рукава чередуются. На прощание она оставит зелье, а если лебеди сбили 30 врагов, ещё и сундук',
              tip: 'Начни с озера и заведи в него толпу, а потом беги вправо: по воде лебеди бьют вдвое. Озеро держится 7 секунд' },
  sundew:   { name: 'Росянка', map: 'marsh', sprite: 'sundew', ev: 'dewup', hurt: 'sundew',
              text: 'Раз в две с половиной минуты на твёрдой земле раскрывается огромная росянка. Каждую секунду она хватает того, кто к ней ближе всех: простого врага глотает целиком, даже мошку на лету, от элиты откусывает кусок, а тебя жалит. Стражи и духи ей не по вкусу. Дюжина съеденных, и она расцветёт: вылечит тебя и отдаст вдвое больше кристаллов, чем было во врагах. Не накормленная за 36 секунд, она вянет и роняет только то, что съела.',
              tip: 'Держись за пунктиром или пропусти врагов вперёд, чтобы к росянке они были ближе, чем ты. Красное кольцо у ног значит, что она тянется к тебе' },
  snowman:  { name: 'Снеговик', map: 'pass', sprite: 'snowmanM', ev: 'smanfound',
              text: 'Раз в две с лишним минуты рядом с тобой в снегу лежит ком. Подойди к нему вплотную и иди дальше: он покатится перед тобой и будет расти, по сугробам и в метель быстрее. Ком расталкивает врагов и гасит выстрелы, а ком йети к нему прилипает. Докати его до полного роста или оставь на пару секунд, и он встанет снеговиком. Снеговик кидает снежки: сперва в колдунов, которые плетут чары, потом во всех, кто стреляет. Чем больше был ком, тем он сильнее и тем дольше простоит, до 30 секунд. В горячем источнике тает.',
              tip: 'Кати ком между собой и шаманами: он примет их сгустки на себя. Потом поставь снеговика и держись рядом с ним' },
  drake:    { name: 'Драконье яйцо', map: 'ash', sprite: 'dregg', ev: 'drakeup',
              text: 'Раз в две с половиной минуты в пепле попадается гнездо с драконьим яйцом. Подбери его и носи с собой: в руках яйцо греется само, а рядом с лавой, горящей землёй, разломом или бьющим гейзером впятеро быстрее. Лаву рядом обводят огненные кольца. Пока яйцо у тебя, огонь на земле жжёт вдвое слабее. Согретое яйцо лопается и разбрасывает врагов, и 40 секунд с тобой летает дракончик: дышит лазурным пламенем туда, где врагов гуще, и выпивает горящую землю у тебя под ногами. На прощание он роняет золотую чешуйку. Не подобранное яйцо через 40 секунд заносит пеплом.',
              tip: 'Лава не жжётся: встань с яйцом в кольцо вокруг неё, и за 12 секунд оно согреется. Два огня рядом греют ещё быстрее' },
  anvil:    { name: 'Небесная кузня', map: 'ash', sprite: 'anvIcon', ev: 'anvup', hurt: 'anvil',
              text: 'Раз в две с половиной минуты из пепла встаёт наковальня с раскалённым железом, а из тучи свешивается рука с молотом. Тень молота бегает за тобой, замирает, и через миг туда падает удар: врагов под молотом сминает, а тебя ранит и вбивает в пепел по пояс, как гвоздь. Выскочишь ты сам, туда, куда держишь стик. Попал по наковальне, и железо меняет форму, а от звона толпа отлетает и глохнет. Четыре таких удара, пока железо горячо, и готов ключ, а с ним сундук. На прощание молот пять раз сам бьёт туда, где врагов больше.',
              tip: 'Встань вплотную к наковальне, дождись, пока тень замрёт и кольцо станет золотым, и сразу отбегай' },
  samovar:  { name: 'Самовар косарей', map: 'field', sprite: 'samovar', ev: 'samup',
              text: 'Раз в две с половиной минуты в ржи находится самовар, который забыли косари. Вокруг рассыпаны пять шишек: пробеги по ним, и каждая сама полетит в трубу. С пятой самовар закипит и восемь секунд будет хлестать по кругу четырьмя струями пара. Пар ошпаривает и отталкивает всех врагов и сбивает на лету их выстрелы, а тебе не вредит. Потом чай готов: подойди и выпей, он вернёт 35 здоровья и на 8 секунд ускорит шаг. Холодный самовар через 45 секунд пропадает.',
              tip: 'Пока он кипит, держись у самого самовара: пар разгоняет всех, кто подступает. И не забудь про чай, он стынет за 12 секунд' },
  rick:     { name: 'Скирда', map: 'field', sprite: 'rick', ev: 'rickup',
              text: 'Раз в две с половиной минуты в ржи встаёт скирда сена. Пешие враги вязнут в её сене и идут вдвое медленнее. Второй удар твоего оружия поджигает её, как и горящий враг, забредший в сено. 8 секунд она горит: все вокруг загораются, а горящие пучки летят в тех, кто подальше. Не подожжённую за 40 секунд разносит ветер.',
              tip: 'Заведи толпу в сено и только тогда бей по скирде: увязшие сгорят разом. Снопники и пугала горят вдвое' },
  seesaw:   { name: 'Подкидная доска', map: 'field', sprite: 'sawIcon', ev: 'sawup',
              text: 'Раз в две с половиной минуты в рожь падает доска через бревно: один конец лежит, другой торчит вверх. Пешие враги, даже шаманы, сбегаются посидеть на нижнем, до восьми сразу, и никого не трогают. Наступи на верхний конец, и все они взлетят и рухнут на головы остальным. Потом концы меняются местами. Подбрось десятерых, и из бревна выскочит сундук',
              tip: 'Прыгай с рывка: полетят выше и ударят в полтора раза больнее. Кто сидит дольше восьми секунд, соскучится и уйдёт' },
  longshade: { name: 'Долгая тень', map: 'field', sprite: 'lowSun', ev: 'lshadeup',
              text: 'Раз в две с половиной минуты солнце садится на край нивы, и на 16 секунд твоя тень ложится далеко на восток по ржи, всё длиннее. Пеший враг, ступивший на неё, прирастает к земле, пока стоит на тени, и ещё полсекунды после: кусаться и колдовать он может, шагать нет. Стража тень только замедляет, летучих и духов не держит.',
              tip: 'Беги на запад, к солнцу: тень ляжет за тобой поперёк погони и остановит всех, кто бежит следом' },
};
const EV_MET = Object.fromEntries(Object.entries(MAP_EVENTS).map(([id, E]) => [E.ev, id]));
function evPic(id, dark = false, box = 44) {
  const sp = MAP_EVENTS[id].sprite, sz = renderer.spriteSize(sp), px = Math.max(1, Math.floor(box / Math.max(sz.w, sz.h)));
  return (ICONS['^' + id + box + (dark ? 'd' : '')] ||= renderer.iconURL(sp, px, 0, dark));
}
function metEvent(ev) {   // a map event begins: count it; the first time ever, a pop-up says it is in the bestiary now
  const id = EV_MET[ev];
  if (!id) return;
  const first = !meta.evs[id];
  meta.evs[id] = (meta.evs[id] || 0) + 1;
  if (!first) return;
  toasts.push(`<img src="${evPic(id, false, 32)}" alt=""><span><b>${MAP_EVENTS[id].name}</b><i>Новое событие в бестиарии</i></span>`);
  if (!toastBusy) nextToast();
}
function showMapEvent(id, back) {
  const E = MAP_EVENTS[id], n = meta.evs[id] || 0, hurt = E.hurt && (meta.wounds || {})[E.hurt], tip = E.tip || (E.hurt && HURT_TIP[E.hurt]);
  const traits = [['Где', MAPS[E.map].name], ['Встречено', `${fmtNum(n)} ${timesWord(n)}`], ...(hurt >= 1 ? [['Ранило тебя', `${fmtNum(Math.round(hurt))} здоровья`]] : [])];
  openPanel(`
    <div class="bhero"><img src="${evPic(id, false, 96)}" alt=""></div>
    <h2>${E.name}</h2>
    <p class="sub">Событие карты</p>
    <p class="lore">${E.text}</p>
    <dl class="btraits">${traits.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    ${tip ? `<p class="htip"><b>Совет</b>${tip}</p>` : ''}
    <button class="btn" id="beastPageBack">Назад</button>
  `, 'shrine');
  $('beastPageBack').onclick = back;
}
// Дары элиты: a card per gift under the map events, dark until an elite with it has come (sr_meta.gifts: times met,
// counted when its banner goes up); its page tells what the gift does, how to read it and how to meet it
const GIFT_INFO = {
  swift:    { sign: 'голубой знак »', text: 'Бегает в полтора с лишним раза быстрее обычной элиты, почти как ты, зато здоровья у неё на треть меньше. За ней тянутся следы.',
              tip: 'Убежать не выйдет: встречай её оружием и не давай толпе зажать тебя' },
  ward:     { sign: 'синий щит', text: 'Оберег на половину её здоровья принимает удары первым, цифры урона по нему синие. Если её три секунды не бить, оберег отрастает.',
              tip: 'Бей без передышки, пока оберег не лопнет' },
  volatile: { sign: 'красное пламя', text: 'Мерцает искрами, а погибая, разлетается кольцом из десяти медленных огней. Огни ранят, как сгустки шамана.',
              tip: 'Добивай её издалека или отступи, когда у неё почти не останется здоровья' },
  leader:   { sign: 'зелёный флажок', text: 'Вскоре после появления и потом каждые шесть секунд зовёт троих сородичей. За миг до зова к нему стягиваются зелёные кольца.',
              tip: 'Бей вожака первым: каждый зов прибавляет троих' },
  mend:     { sign: 'розовый крест', text: 'Если рядом есть раненый враг, копит свет и возвращает каждому раненому рядом треть здоровья. Себя и стражей не лечит.',
              tip: 'Сначала её, потом остальных, иначе твой урон уходит впустую' },
  frost:    { sign: 'белая снежинка', text: 'Вокруг неё на земле иней, и в нём ты идёшь на треть медленнее. Сама бьёт не сильнее других, но в её стуже от толпы не убежать.',
              tip: 'Бей её издалека или проскочи иней рывком' },
  shade:    { sign: 'лиловый месяц', text: 'Раз в шесть секунд уходит в свою тень и через миг поднимается у тебя на пути, впереди по ходу бега. Пока она в тени, её не ранить. Где она встанет, видно заранее: на земле темнеет пятно, и из него смотрят два глаза.',
              tip: 'Увидел тёмное пятно впереди? Сверни, и она встанет у тебя за спиной' },
  bind:     { sign: 'золотое звено', text: 'Бросает светящиеся цепи троим врагам рядом. Каждая цепь забирает четверть каждого удара по элите и отдаёт тому, кто на другом конце: пока целы все три, сама она получает лишь четверть. Цепь рвётся, когда враг на ней падёт или отстанет, и через четыре секунды элита бросает новую.',
              tip: 'Бей её посреди толпы: удары по ней валят тех, кто на цепях, а без цепей падёт и она' },
  viscous:  { sign: 'жёлтые песочные часы', text: 'Вокруг неё время течёт густо: на земле янтарный круг с часовыми метками. Стрелы, топоры, копья, вихри и прочие летящие снаряды, влетев в круг, ползут втрое медленнее и поздно доходят до толпы вокруг неё. Снаряд, пущенный изнутри круга, летит как обычно. Клинки вокруг тебя, ауры, лучи и молнии круг не замечают.',
              tip: 'Подойди к ней вплотную: изнутри круга бьёшь в полную силу' },
  twins:    { sign: 'сиреневая пара', text: 'Ходит в ряду из трёх одинаковых фигур: по бокам два пустых двойника. Двойник не кусает и лопается сиреневой дымкой от первого удара, но твоё оружие целит в него так же, как в настоящую, а через четыре секунды на его месте встаёт новый. Каждые шесть секунд все трое мерцают, и настоящая переходит на другое место в ряду. Стреляет только настоящая.',
              tip: 'Ищи тень: она есть только под настоящей' },
  glutton:  { sign: 'жёлто-зелёная пасть', text: 'Раз в две с половиной секунды глотает врага, который её коснулся, до восьми за жизнь. С каждым растёт, прибавляет в здоровье и бьёт больнее. Проглоченные не дают кристаллов, но, погибнув, она высыпает кристаллы за всех них вдвое.',
              tip: 'Убей её, пока она не отъелась, или выбей толпу вокруг. А отъевшаяся щедро платит кристаллами' },
  charm:    { sign: 'зелёная руна', text: 'Едва она появится, позади тебя из земли встаёт камень-оберег с зелёной руной, и от него к элите тянется светлая нить. Пока камень стоит, удары по ней скользят: доходит лишь пятая часть урона. Коснись камня, и он рассыплется. Оружие тоже бьёт его, но камень выдерживает четыре удара, не чаще четырёх в секунду. Падёт элита, и камень раскрошится сам.',
              tip: 'Найди камень по светлой нити и коснись его: заговор спадёт' },
  gyre:     { sign: 'серые камни по кругу', text: 'Вокруг неё по кругу носятся три камня. Стрела, топор или другой выстрел, попав в камень, пропадает на нём, а оружие, что бьёт по площади, задевает и камни. Камень выдерживает два удара и раскалывается, но через восемь секунд на его месте вырастает новый. Камень, что налетит на тебя, бьёт чуть слабее её укуса. Падёт элита, и камни упадут.',
              tip: 'Бей тем, что задевает всех вокруг, а проскочить вихрь можно рывком' },
  shackle:  { sign: 'серое звено', text: 'Раз в восемь секунд раскручивает над головой железную цепь, и к тебе тянется красная линия. Если не отбежишь вовремя и не проскочишь рывком, на ноге защёлкнется кандал, и пять секунд ты прикован к ней. Отбегая дальше цепи, ты тащишь элиту за собой, но бежишь вдвое медленнее. Рывок рвёт цепь, а падёт элита, и кандал спадёт.',
              tip: 'Прикованный, тащи её в своё оружие или рвани рывком' },
  hurler:   { sign: 'оранжевая дуга со стрелкой', text: 'Хватает обычного врага рядом с собой, поднимает над головой и швыряет туда, куда ты бежишь. Красный круг на земле показывает, куда он упадёт: пока она поднимает врага, круг идёт за тобой, а в миг броска замирает. Тогда сверни или проскочи рывком. Упавший бьёт всех в круге, и врагов тоже, а сам лежит оглушённый.',
              tip: 'Видишь красный круг у себя на пути? Сверни. А встанет у толпы, бей её первой: ей есть чем бросаться' },
  rewind:   { sign: 'малиновая черта с треугольником', text: 'За ней бледной тенью идёт отголосок: она сама, какой была две с половиной секунды назад, и тонкий пунктир от него к ней. Раз в шесть секунд, если её успели ранить, вокруг неё вспыхивает циферблат, стрелка бежит назад, и она шагает в отголосок, а все раны с тех пор сходят. Пробеги сквозь отголосок, и он рассыплется: ей некуда будет вернуться.',
              tip: 'Бей её одним натиском, без перерыва, или пробеги сквозь бледную тень позади неё' },
  burr:     { sign: 'бурый репей с лиловой кисточкой', text: 'Вся в репьях. Раз в четыре с половиной секунды, если ты рядом, она топорщит колючки, и от неё к тебе тянутся три пунктира, а потом летит веер из трёх репьёв. Прилипший репей не ранит, но каждая рана, пока он на тебе, сильнее на 15%, а репьёв может быть до четырёх. Промахнувшиеся лежат на земле ещё пять секунд. Репей отпадает сам через шесть секунд, а когда она падает, все её репьи вянут разом',
              tip: 'Когда она ощетинилась, уйди вбок от пунктиров или проскочи рывком. Обходи репьи на земле' },
  leech:    { sign: 'малиновая воронка над каплей', text: 'Вокруг неё на земле малиновый круг. Пока ты в нём, она пьёт твой опыт: полоска до нового уровня тает, за секунду на шестнадцатую часть уровня, а сам уровень она не отнимет. Выпитое синим светится у неё в брюхе, и когда она падает, всё выпитое рассыпается кристаллами, да ещё в полтора раза больше',
              tip: 'Выйди из её круга или бей её, пока пьёт: упадёт, и выпитое вернётся с лихвой' },
  tabor:    { sign: 'жёлтый бубен с колечками', text: 'Держит бубен и раз в три секунды бьёт в него. Перед ударом золотое кольцо сжимается к ней, и толпа вокруг замирает на месте. Потом удар волной бежит по земле, и каждый, до кого он дошёл, прыгает к тебе втрое быстрее обычного. Когда она падает, вся толпа в её круге сбивается с такта и полторы секунды стоит со звёздами над головой',
              tip: 'Толпа замерла? Бей её или проходи мимо. Кольцо сжалось? Отбегай: сейчас прыгнут' },
  swap:     { sign: 'две голубые стрелки навстречу друг другу', text: 'Раз в восемь секунд замирает и протягивает к тебе две нити, голубую и рыжую. Через миг вы меняетесь местами: ты летишь туда, где стояла она, в самую гущу её толпы, а она туда, где был ты. Пока вы летите и ещё полсекунды после, тебя не ранить. Рывок рвёт нити, и она полторы секунды стоит оглушённая. Порвутся они, и если отбежать подальше.',
              tip: 'Рвани, едва увидишь нити. А окружён, так постой: обмен вынесет тебя из толпы, и в ней останется она' },
  matry:    { sign: 'розовая матрёшка', text: 'Сидит в трёх деревянных матрёшках, одна в другой. Разобьёшь одну, она распадётся на половинки, а из неё выпрыгнет следующая: меньше, шустрее и злее. Последней вылезает она сама, маленькая и быстрая. А в пустые половинки через миг забирается враг из толпы, захлопывает крышку и идёт дальше в скорлупе: пока она цела, его не ранить.',
              tip: 'Наступи на пустые половинки раньше врага: внутри кристаллы, а щепки ранят всех вокруг. Не успел? Бей скорлупу посреди толпы, щепки полетят и от неё' },
  door:     { sign: 'голубой дверной проём', text: 'Раз в семь секунд замирает и трижды стучит в пустоту. Мелом рисуются две двери: синяя у её толпы и красная впереди тебя. На четыре с половиной секунды они распахиваются, и до десяти врагов входят в синюю и выскакивают из красной. Коснись любой, и захлопнутся обе: грохот ранит и оглушит всех рядом, а кто был между дверями, вылетит обратно. Упадёт она, и двери хлопнут сами.',
              tip: 'Беги к красной двери и захлопни её рукой. Чем дольше ждёшь, тем больше толпа у синей, но и тем больше врагов успеет пройти' },
  lapta:    { sign: 'жёлтые лапта и мяч', text: 'Останавливается, подбрасывает мяч и бьёт по нему лаптой. Там, куда мяч упадёт, загорается золотой круг, и второе кольцо сжимается к нему. Встань в круг к этой секунде, и отобьёшь мяч сам: он полетит к ней сквозь толпу и ранит всех на пути. Она отобьёт его ещё раз, а второй пропустит: мяч попадёт ей по лбу, оглушит и отскочит от врага к врагу, до восьми подряд. Пока мяч в игре, она отмахивается от ударов, и они вдвое слабее.',
              tip: 'Круг загорается чуть впереди тебя: сверни в него и стой. Не успел? Мяч подскочит ещё раз, прямо на тебя: выйди из красного пятна' },
  photo:    { sign: 'ящик с глазком', text: 'Мастер светописи с ящиком на треноге. Накрывается чёрным платком и ловит тебя в рамку: пока враги в рамке, они улыбаются и не кусаются. Рамка щёлкнула, и через полсекунды вспышка: кто на снимке, тот на две с половиной секунды стал бурым, как старая карточка, стоит и получает урона больше на 70%. Попадёшь на снимок сам, моргнёшь: кадр испорчен, а ты ослеплён и еле идёшь. За каждые три лица на карточке монета',
              tip: 'Рамка целит туда, куда ты бежишь, поэтому после щелчка сворачивай. Беги к ней самой: попадёт в свою же рамку, потеряет треть здоровья, застынет на три секунды, а ящик опрокинется. Рывок сквозь вспышку тоже годится: выйдешь смазанным' },
  gossip:   { sign: 'облачко со словом', text: 'Первая сплетница на деревне. Натягивает через толпу верёвочку с жестяными банками и шепчет приказ: меч на красном облачке значит «Хватай его!» Слово бежит от уха к уху, и все, кто его верно расслышал, в конце разом бросаются на тебя. Пробежал сквозь верёвочку, она загудела, и слово переврали: была сабля, стала рыба, валенок или самовар. Кто услышал чепуху, тут же идёт назад ругаться, и каждый отнимает у неё кусок здоровья. Наврали почти всем, и она сгорает со стыда: стоит, закрыв лицо, удары по ней больнее, а тебе горсть золота.',
              tip: 'Беги наперерез, туда, где слово ещё не прошло: сквозь верёвочку тебя полсекунды и чуть дольше никто не ранит. Переврёшь дважды и трижды, ругать её будут ещё злее' },
  weep:     { sign: 'плачущее лицо', text: 'Царевна из тех, кого никто не мог рассмешить. Плачет в три ручья, и её слёзы ложатся вокруг тебя лужами. Кто наступит, летит вверх тормашками и валит соседей. Поскользнёшься сам, и прокатишься напролом, сбивая всех, как кегли. Каждый упавший её веселит. Развеселишь, и она захохочет до упаду, а с ней и вся толпа вокруг: лежит, дрыгает ногами, и любой удар по ней больнее. Полцарства не даст, но горсть золота отсыплет. А если лужи высохнут, а ей всё не смешно, она наберёт воздуху и заревёт.',
              tip: 'Держи лужу между собой и толпой, а потом катись через неё в самую гущу: твоё падение веселит её вдвое. Загорелся вокруг неё синий круг, значит, сейчас заревёт, уходи из него' },
  brush:    { sign: 'нарисованный человечек', text: 'Отпускает свою кисть погулять, и та рисует вокруг тебя трёх человечков: палка, палка, огуречик. Пока краска сырая, это просто картинка. Высохнет, и человечек встанет с земли и побежит за тобой, быстрый и хрупкий. Пробеги прямо по сырому рисунку, и он размажется, а врагам рядом краска попадёт в глаза. Размажешь всех трёх, и кисть с досады нарисует саму элиту: она ляжет на землю плоской картинкой, а толпа вокруг засмотрится.',
              tip: 'Точки вокруг рисунка гаснут, пока он сохнет: начинай с того, у которого их меньше. По самой элите бегай туда и сюда, каждый шаг стирает её здоровье, а оружие картинку не видит' },
  rope:     { sign: 'человечек под золотой дугой', text: 'Бросает конец длинной верёвки кому-нибудь из толпы, и вдвоём они крутят скакалку прямо над тобой. С каждым оборотом верёвка хлещет по земле между ними, и всем, кто стоит на черте, достаётся: и тебе, и врагам. Пока верёвка вверху, пробеги под ней поперёк. Сделай так в трёх оборотах, и она обовьёт элиту вместе с подручным, а концы хлестнут по всем вокруг. Элита останется стоять спелёнутая.',
              tip: 'Золотые стрелки горят, пока можно успеть проскочить. За один оборот засчитывается один раз, а обежать верёвку с краю не считается. Черта краснеет перед ударом: будь от неё хотя бы в шаге' },
  stilt:    { sign: 'человечек на длинных ногах', text: 'Встанет на расписные ходули и зашагает за тобой: ходуля взлетает и опускается туда, где ты стоишь. Наверху элита не кусает, зато и удары по ней слабее. Пока одна ходуля в воздухе, пробеги по той, что стоит, и выбей её. Элита рухнет, как дерево, вдоль твоего бега, вперёд или назад, туда, где врагов больше: кто окажется под ней, останется почти без половины здоровья, а она сама надолго растянется на земле.',
              tip: 'Стоячую ходулю окружают золотые бусины: пока они горят, время есть. Беги по ней так, чтобы толпа была прямо впереди или прямо за спиной, тогда элита накроет всех. Красный круг показывает, куда ступит другая: не стой в нём' },
  thimble:  { sign: 'серебряный напёрсток', text: 'Хлопнет в ладоши, и с неба упадут три огромных напёрстка: один накроет её, два других тех, кто стоял рядом. Напёрстки четыре раза меняются местами, всё быстрее, и встают: угадывай! Под ними никого не достать, зато коснись верного, и элита останется без трети здоровья и свалится, из-под неё посыплются монеты, а напёрстки поскачут по толпе и отдавят головы всем, кто подвернётся.',
              tip: 'Не своди глаз с того, что накрыл её: он всегда стоит в середине. Сбился? Подожди: под конец верный напёрсток дрожит, и из-под него пробивается свет. Под чужим сидит кулак на пружине, а не выберешь ни одного, и она выйдет отдохнувшей' },
  mantle:   { sign: 'алый шлейф', text: 'За ней тянется алый шлейф в горностае, и удары вязнут в его складках. Раз в три секунды она подбирает мантию, и на земле загорается красная полоса. Миг, и мантия раскатана к твоим ногам, как ковровая дорожка, а по ней бежит вся свита. Наступи на неё, и она вылетит у них из-под ног: у врагов уйдёт почти половина здоровья, элита потеряет треть и упадёт. А мантия на восемь секунд твоя: удары по тебе слабее, и кто наступит на твой шлейф, растянется.',
              tip: 'Отойди с красной полосы на шаг, подожди, пока на дорожку набежит свита, и шагни обратно. На шлейф можно наступить и просто так, забежав ей за спину' },
  balloon:  { sign: 'розовый шарик', text: 'Каждый удар надувает её: она всё круглее и всё медленнее. Надулась до отказа и четыре секунды висит мячом: не кусается, а удары от неё отскакивают. Беги прямо на неё, и она полетит туда, куда бежал ты: собьёт всех на пути, у врагов уйдёт почти половина здоровья, врежется в стража или лопнет посреди толпы и оглушит всех рядом. Сама после этого лежит без сил.',
              tip: 'Зайди так, чтобы толпа была за ней, и беги. Золотые стрелки показывают, куда она полетит. Не пнёшь, и она сдуется: трижды метнётся по красной полосе прямо в тебя' },
  toy:      { sign: 'медный ключ', text: 'В спине у неё медный ключ. Три секунды пружина гонит её вперёд, сперва вдвое быстрее обычного, потом всё тише, и она встаёт завестись. Пока ключ цел, медный корпус гасит половину каждого удара. Беги вокруг неё, в любую сторону: по медному кругу на земле за тобой ляжет дуга, и у красной метки пружина лопнет. Элита трижды пролетит волчком сквозь свою же толпу и упадёт без сил. Пока кружится и лежит, удары ранят её вдвое больнее',
              tip: 'Беги вокруг неё, не ближе трёх шагов и не дальше края экрана. Удобнее всего, пока она стоит и заводится' },
};
const giftPic = (id, dark = false, px = 2) => (ICONS['g:' + id + px + (dark ? 'd' : '')] ||= renderer.giftIconURL(id, px, dark));
function metGift(tr) {   // an elite with this gift has come: count it; the first time ever, a pop-up says it is in the bestiary now
  if (!CONFIG.elite.traits[tr]) return;
  const first = !meta.gifts[tr];
  meta.gifts[tr] = (meta.gifts[tr] || 0) + 1;
  if (!first) return;
  toasts.push(`<img src="${giftPic(tr, false, 1)}" alt=""><span><b>${CONFIG.elite.traits[tr].name}</b><i>Новый дар в бестиарии</i></span>`);
  if (!toastBusy) nextToast();
}
function showGift(id, back) {
  const G = GIFT_INFO[id] || {}, n = meta.gifts[id] || 0;
  const traits = [['Знак', G.sign || ''], ['Встречено', `${fmtNum(n)} ${timesWord(n)}`]];
  openPanel(`
    <div class="bhero"><img src="${giftPic(id, false, 4)}" alt=""></div>
    <h2>${CONFIG.elite.traits[id].name}</h2>
    <p class="sub">Дар элиты</p>
    <p class="lore">${G.text || ''}</p>
    <dl class="btraits">${traits.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    ${G.tip ? `<p class="htip"><b>Совет</b>${G.tip}</p>` : ''}
    <button class="btn" id="beastPageBack">Назад</button>
  `, 'shrine');
  $('beastPageBack').onclick = back;
}
// Оружейная: every weapon with how often it was taken, the evolutions (dark until made once), the items
const armPic = (id, dark = false, px = 3) => (ICONS['%' + id + px + (dark ? 'd' : '')] ||= renderer.iconURL((WEAPONS[id] || PASSIVES[id]).icon, px, 0, dark));
function showArmory(back) {
  const base = Object.keys(WEAPONS).filter(id => !WEAPONS[id].evolved), evos = Object.keys(WEAPONS_EVOLVED), known = evolutionsKnown(meta);
  const arms = meta.arms || {}, K = meta.armKills || {};
  const card = (id, dark, label, count, rank = 0) => `<button class="bcard arm${dark ? ' unknown dim' : ''}" data-id="${id}">
      <img src="${armPic(id, dark)}" alt="">${rank ? `<img class="mast" src="${icon(MAST_ICON[rank])}" alt="${mastName(rank)}">` : ''}<b>${label}</b>${count ? `<span>×${fmtNum(count)}</span>` : ''}</button>`;
  openPanel(`
    <h2>Оружейная</h2>
    <p class="sub">Эволюций открыто ${known.length} из ${evos.length}</p>
    <div class="bgrid tall">
      <p class="bsec">Оружие</p>
      ${base.map(id => card(id, false, WEAPONS[id].name, arms[id], masteryRank(K[id] || 0))).join('')}
      <p class="bsec">Эволюции</p>
      ${evos.map(id => known.includes(id) ? card(id, false, WEAPONS[id].name, arms[id]) : card(id, true, '???', 0)).join('')}
      <p class="bsec">Предметы</p>
      ${Object.keys(PASSIVES).map(id => card(id, false, PASSIVES[id].name, 0)).join('')}
    </div>
    <button class="btn" id="armsBack">Готово</button>
  `, 'shrine');
  document.querySelectorAll('.bcard.arm').forEach(b => b.onclick = () => { const mark = scrollMark(); sfx.play('gem'); showArm(b.dataset.id, () => { showArmory(back); mark(); }); });
  $('armsBack').onclick = back;
}
function showArm(id, back) {
  const W = WEAPONS[id], P = PASSIVES[id], arms = meta.arms || {};
  let title, sub = '', lore, traits = [];
  if (P) {
    title = P.name; lore = P.text;
    const keys = Object.values(WEAPONS_EVOLVED).filter(e => e.needs === id);
    traits = [['Уровней', P.max]];
    if (P.with) {   // a companion item: one weapon, or any of a few
      const ws = [].concat(P.with).map(w => `«${WEAPONS[w].name}»`);
      traits.push(['Выпадает', ws.length === 1 ? `только вместе с ${ws[0]}` : `только тому, у кого есть ${ws.slice(0, -1).join(', ')} или ${ws[ws.length - 1]}`]);
    }
    if (P.dashes) traits.push(['Выпадает', `после ${P.dashes} рывков за забег`]);
    if (P.tweaks) traits.push(['Выпадает', 'после переброса или изгнания карточек за забег']);
    if (P.free) traits.push(['Место', 'не занимает место под предмет']);
    const known = evolutionsKnown(meta);
    for (const e of keys) traits.push(['Эволюция', `«${WEAPONS[e.from].name}» → ${known.some(k => WEAPONS_EVOLVED[k] === e) ? `«${e.name}»` : '???'}`]);
  } else if (W.evolved) {
    const known = evolutionsKnown(meta).includes(id);
    title = known ? W.name : '???'; sub = 'Эволюция';
    lore = known ? W.desc : 'Эта эволюция ещё не создана.';
    traits = [['Из', `«${WEAPONS[W.from].name}» на максимуме`], ['Нужно', `«${PASSIVES[W.needs].name}»`], ['Как', 'Сундук стража или элиты']];
    if (known) traits.push(['Создано', fmtNum(arms[id] || 0)]);
  } else {
    const ev = evolutionOf(id), evKnown = ev && evolutionsKnown(meta).some(e => WEAPONS_EVOLVED[e] === ev);
    title = W.name; lore = W.desc;
    traits = W.levels.map((l, i) => ['Ур. ' + (i + 2), l.text]);
    if (ev) traits.push(['Эволюция', `${evKnown ? `«${ev.name}»` : '???'}: максимум + «${PASSIVES[ev.needs].name}»`]);
    traits.push(['Забегов', fmtNum(arms[id] || 0)]);
    traits.push(['Сражено', fmtNum((meta.armKills || {})[id] || 0)], ['Мастерство', mastText((meta.armKills || {})[id] || 0)]);
  }
  const dark = W && W.evolved && !evolutionsKnown(meta).includes(id);
  openPanel(`
    <div class="bhero"><img src="${armPic(id, dark, 6)}" alt=""></div>
    <h2>${title}</h2>
    ${sub ? `<p class="sub">${sub}</p>` : ''}
    <p class="lore">${lore}</p>
    <dl class="btraits">${traits.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    <button class="btn" id="armPageBack">Назад</button>
  `, 'shrine');
  $('armPageBack').onclick = back;
}
// the first time ever an evolution is made it gets a pop-up too
function checkNewArms() {
  for (const id of evolutionsKnown(null, game)) {
    if ((meta.arms && meta.arms[id]) || game.seenBeasts.has('%' + id)) continue;
    game.seenBeasts.add('%' + id);
    toasts.push(`<img src="${armPic(id, false, 2)}" alt=""><span><b>${WEAPONS[id].name}</b><i>Новая эволюция в Оружейной</i></span>`);
    if (!toastBusy) nextToast();
  }
}
// Мастерство оружия: a weapon that reaches a rank mid-run gets a pop-up (the rank and its gold are banked with the run)
const MAST_ICON = ['', 'iMedal1', 'iMedal2', 'iMedal3'];
const mastName = r => CONFIG.mastery.names[r - 1];
function checkMastery() {
  const now = masteryOfRun(game, meta), K = meta.armKills || {};
  for (const b in now) {
    const r = masteryRank(now[b]), key = '#' + b + r;
    if (r <= masteryRank(K[b] || 0) || game.seenBeasts.has(key)) continue;
    game.seenBeasts.add(key);
    toasts.push(`<img src="${icon(MAST_ICON[r])}" alt=""><span><b>${WEAPONS[b].name}: ${mastName(r)}</b><i>Мастерство оружия · +${CONFIG.mastery.gold[r - 1]} золота после забега</i></span>`);
    if (!toastBusy) nextToast();
  }
}
// a weapon page's «Мастерство» row: the rank with its medal and how many foes to the next («до серебра ещё 3 412 · +100 золота»)
function mastText(n) {
  const M = CONFIG.mastery, r = masteryRank(n);
  const now = r ? `<img class="mdl" src="${icon(MAST_ICON[r])}" alt="">${mastName(r)}` : '';
  if (r >= M.steps.length) return now;
  return `${now}${r ? ' · ' : ''}до ${M.of[r]} ещё ${fmtNum(M.steps[r] - n)} · +${M.gold[r]} золота`;
}
function mastLine(list) {
  if (!list || !list.length) return '';
  const best = {}; for (const m of list) if (!best[m.id] || m.rank > best[m.id]) best[m.id] = m.rank;   // two ranks at once: name the higher
  const ids = Object.keys(best), top = Math.max(...ids.map(id => best[id]));
  return `<p class="ptip new mast"><img src="${icon(MAST_ICON[top])}" alt="">Мастерство оружия: ${ids.map(id => `«${WEAPONS[id].name}» — ${mastName(best[id])}`).join(', ')} · +${list.reduce((n, m) => n + m.gold, 0)} золота</p>`;
}
// the first kill of a type the bestiary has never seen gets a pop-up
function checkNewBeasts() {
  for (const id in game.killsBy) {
    if (meta.beasts[id] || game.seenBeasts.has(id)) continue;
    game.seenBeasts.add(id);
    toasts.push(`<img src="${beastPic(id, false, 32)}" alt=""><span><b>${ENEMIES[id].name}</b><i>Новый враг в бестиарии</i></span>`);
    if (!toastBusy) nextToast();
  }
}

// achievement pop-ups queue up and show one at a time
const toasts = [];
let toastBusy = false, toastNow = '', toastTimer = 0;
// pop-ups one after another, 3 s each. One that finds no room beside an open panel waits until the panel closes
// (and one showing when such a panel opens goes back to wait, to be shown in full afterwards)
function nextToast() {
  const el = $('toast'), html = toasts[0];
  clearTimeout(toastTimer);
  if (!html) { toastBusy = false; toastNow = ''; el.hidden = true; coverMark(); return; }
  el.innerHTML = html; el.hidden = true; void el.offsetWidth; el.hidden = false;
  if (!placeToast()) { toastBusy = false; toastNow = ''; el.hidden = true; coverMark(); return; }
  toasts.shift(); toastBusy = true; toastNow = html;
  toastTimer = setTimeout(nextToast, 3000);
}
function parkToast() {   // a panel has just opened or grown: the pop-up moves out of its way, or waits for it
  if (!toastBusy || placeToast()) return;
  clearTimeout(toastTimer); toasts.unshift(toastNow);
  toastBusy = false; toastNow = ''; $('toast').hidden = true; coverMark();
}
if (window.ResizeObserver) new ResizeObserver(parkToast).observe($('panel'));   // the chest scene turns into cards in place
// a pop-up keeps clear of an open panel: just above it if there is room, else just below it, else beside it (a wide
// screen). Returns false when the panel leaves no room for it
// where a box rests once its slide-in is over: the banner and the pop-up both drop in from 8px higher, and measured
// mid-slide the pop-up came to rest touching the banner instead of 8px below it
function steadyRect(el) {
  const r = el.getBoundingClientRect(), m = getComputedStyle(el).transform;
  const dy = m && m !== 'none' ? new DOMMatrixReadOnly(m).m42 : 0;
  return { top: r.top - dy, bottom: r.bottom - dy, left: r.left, right: r.right, width: r.width, height: r.height };
}
// the edge arrows step down from under a banner or pop-up while it shows (renderer opt.covers), top one first
function coverMark() {
  const covers = [];
  if (!$('hud').hidden) for (const id of ['banner', 'toast']) if (!$(id).hidden) covers.push(steadyRect($(id)));
  renderer.setOptions({ covers: covers.sort((a, b) => a.top - b.top) });
}
function placeToast() {
  const ok = placeToastAt();
  coverMark();
  return ok;
}
function placeToastAt() {
  const el = $('toast');
  el.style.top = el.style.left = '';
  if (el.hidden) return true;
  let t = steadyRect(el), low = 0;   // the boss bar, a vow and a banner stack under the HUD: go below them
  for (const id of ['bossbar', 'vowbar', 'evbar', 'banner']) {
    const b = $(id); if (b.hidden || $('hud').hidden) continue;
    const r = steadyRect(b);
    if (r.bottom > t.top - 4 && r.right > t.left && r.left < t.right) low = Math.max(low, r.bottom);
  }
  if (low) { el.style.top = Math.round(low + 8) + 'px'; t = steadyRect(el); }
  if ($('overlay').hidden) return true;
  const p = $('panel').getBoundingClientRect();
  if (t.bottom <= p.top || t.top >= p.bottom || t.right <= p.left || t.left >= p.right) return true;   // clear of it already
  let floor = 4;   // above the panel only where it leaves the HUD (and a boss bar or banner under it) uncovered
  if (!$('hud').hidden) for (const b of [document.querySelector('#hud .bar'), $('bossbar'), $('vowbar'), $('evbar'), $('banner')]) if (b && !b.hidden) floor = Math.max(floor, steadyRect(b).bottom + 6);
  const need = t.height + 8, side = t.width + 24;
  if (p.top - need >= floor) el.style.top = Math.round(p.top - need) + 'px';
  else if (innerHeight - p.bottom >= need + 4) el.style.top = Math.round(p.bottom + 8) + 'px';
  else if (innerWidth - p.right >= side) el.style.left = Math.round((p.right + innerWidth) / 2) + 'px';
  else if (p.left >= side) el.style.left = Math.round(p.left / 2) + 'px';
  else return false;
  return true;
}
function achToast(id) {
  const a = ACHIEVEMENTS[id];
  toasts.push(`<img src="${icon(aimHit === id ? 'iAim' : 'iTrophy')}" alt=""><span><b>${a.name}</b><i>${aimHit === id ? 'Цель достигнута' : 'Достижение'} · +${a.gold} золота</i></span>`);
  if (!toastBusy) nextToast();
}
function questToast(q) {
  toasts.push(q ? `<img src="${icon('iQuest')}" alt=""><span><b>Поручение выполнено</b><i>${q.text} · +${CONFIG.quests.gold[q.tier]} золота</i></span>`
    : `<img src="${icon('iQuest')}" alt=""><span><b>Все поручения дня</b><i>Награда · +${CONFIG.quests.bonus} золота</i></span>`);
  if (!toastBusy) nextToast();
}
let achT = 0, saveT = 15;
function checkAch(popup) {
  ensureQuests();
  const fresh = checkAchievements(game, meta), qf = checkQuests(game, meta);
  if (!fresh.length && !qf.length) return;
  if (meta.aim && fresh.includes(meta.aim.id)) { aimHit = meta.aim.id; meta.aim = null; }
  saveMeta(); game.achRun.push(...fresh); (game.questRun = game.questRun || []).push(...qf);
  if (popup) { fresh.forEach(achToast); qf.forEach(questToast); }
}

// the touch joystick's settings only where there is a touch screen (a computer with a mouse has no use for them)
const touchy = () => 'ontouchstart' in window || navigator.maxTouchPoints > 0;
function showSettings(back) {
  openPanel(`
    <h2>Настройки</h2>
    <p class="bsec">Звук</p>
    <div class="row2">
      <button class="btn ghost" id="soundBtn">${soundLabel()}</button>
      <button class="btn ghost" id="musicBtn">${musicLabel()}</button>
    </div>
    <div class="row2">${volBox('sfx')}${volBox('music')}</div>
    ${sfx.canVibe || input.padSeen ? `<button class="btn ghost" id="vibeBtn">${vibeLabel()}</button>` : ''}
    <p class="bsec">Управление</p>
    ${touchy() ? `<div class="row2">${optBtn('joy')}${optBtn('joySize')}</div>` : ''}
    ${optBtn('dashLeft')}
    <p class="bsec">Экран</p>
    <div class="row2">${optBtn('shake')}${optBtn('flash')}</div>
    <div class="row2">${optBtn('nums')}${optBtn('life')}</div>
    <div class="row2">${optBtn('zoom')}<button class="btn ghost opt" id="tipsBtn"><small>Подсказки</small>${onOff(!meta.tipsOff)}</button></div>
    <button class="btn ghost" id="tipsReset">Показать подсказки заново</button>
    <button class="btn" id="setBack">Готово</button>
  `, 'pause');
  bindToggles(); volPaint();
  document.querySelectorAll('.opt[data-opt]').forEach(b => b.onclick = () => {
    const k = b.dataset.opt;
    if (k === 'joy') opts.joy = opts.joy === 'follow' ? 'fixed' : 'follow';
    else if (k === 'joySize') opts.joySize = (opts.joySize + 1) % 3;
    else if (k === 'dashLeft') opts.dashLeft = !opts.dashLeft;
    else if (k === 'zoom') opts.zoom = ZOOM_NEXT[opts.zoom];
    else opts[k] = !opts[k];
    saveOpts(); sfx.play('gem'); redraw(() => showSettings(back));
  });
  if ($('vibeBtn')) $('vibeBtn').onclick = () => { sfx.toggleVibe(); $('vibeBtn').textContent = vibeLabel(); };
  $('tipsBtn').onclick = () => { meta.tipsOff = !meta.tipsOff; saveMeta(); redraw(() => showSettings(back)); };
  $('tipsReset').onclick = () => {
    meta.tips = []; meta.tipsOff = false; saveMeta();
    $('tipsBtn').innerHTML = '<small>Подсказки</small>' + onOff(true);
    $('tipsReset').textContent = 'Вернутся в новом забеге'; $('tipsReset').disabled = true;
  };
  $('setBack').onclick = back;
}

// a two-line settings button: what it is, and its value
const OPT_LABEL = { joy: 'Джойстик', joySize: 'Размер джойстика', dashLeft: 'Кнопка рывка', shake: 'Тряска экрана', flash: 'Вспышки', nums: 'Числа урона', life: 'Погода и живность', zoom: 'Масштаб поля' };
function optBtn(k) {
  const v = k === 'joy' ? (opts.joy === 'follow' ? 'за пальцем' : 'на месте') : k === 'joySize' ? JOY_SIZE[opts.joySize] : k === 'dashLeft' ? (opts.dashLeft ? 'слева' : 'справа') : k === 'zoom' ? ZOOM[opts.zoom] : onOff(opts[k]);
  return `<button class="btn ghost opt" data-opt="${k}"><small>${OPT_LABEL[k]}</small>${v}</button>`;
}

function showShrine(back) {
  mode = mode === 'over' ? 'over' : 'menu';
  const rows = Object.entries(SHRINE).map(([id, d]) => {
    const lvl = meta.levels[id] || 0, maxed = lvl >= d.max, cost = maxed ? 0 : shrineCost(id, lvl + 1);
    const pips = Array.from({ length: d.max }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
    return `<div class="srow">
      <img src="${icon(d.icon)}" alt="">
      <div class="sinfo"><b>${d.name}</b><span>${d.text}</span><span class="pips">${pips}</span></div>
      <button class="buy" data-id="${id}" ${maxed || meta.gold < cost ? 'disabled' : ''}>${maxed ? 'Макс.' : cost}</button>
    </div>`;
  }).join('');
  openPanel(`
    <h2>Святилище</h2>
    <p class="sub">Постоянные улучшения для всех будущих забегов</p>
    <p class="purse"><img src="${icon('iCoin')}" alt=""><b>${meta.gold}</b> золота</p>
    <div class="slist shrinelist">${rows}</div>
    <button class="btn" id="shrineBack">Готово</button>
  `, 'shrine');
  document.querySelectorAll('.buy').forEach(b => b.onclick = () => {
    const id = b.dataset.id;
    if (!shrineBuy(meta, id)) return;
    saveMeta(); sfx.unlock(); sfx.play('levelup'); redraw(() => showShrine(back));
    // the purchase lands: its row flashes gold, the new pip pops, the purse number jumps
    const row = document.querySelector(`.buy[data-id="${id}"]`).closest('.srow'), pip = row.querySelectorAll('.pips i.on');
    row.classList.add('bought'); if (pip.length) pip[pip.length - 1].classList.add('new');
    document.querySelector('.purse b').classList.add('pop');
  });
  $('shrineBack').onclick = back;
}

const challengesOpen = () => meta.wins > 0 || best >= CHALLENGE_UNLOCK;

function showHeroes() {
  sfx.unlock();
  mode = 'menu';
  const HR = heroRecs(meta);
  const rows = Object.entries(HEROES).map(([id, h]) => {
    const open = heroUnlocked(meta, id), w = WEAPONS[h.weapon], r = HR[id];
    const perks = h.perks.map(([sign, t]) => `<span class="${sign === '-' ? 'minus' : 'plus'}">${t}</span>`).join('');
    const rec = r && r.runs ? `<span class="hrec">${r.wins ? `Побед ${r.wins} · ` : ''}лучшее ${fmt(r.best)}</span>` : '';
    return `<div class="hrow${id === meta.hero ? ' sel' : ''}${open ? '' : ' locked'}">
      <img class="pt" src="${portrait(id, lookOn(id))}" alt="">
      <div class="hinfo"><b>${h.name}${r && r.wins ? `<img class="won" src="${icon('iLaurel')}" alt="Побеждал Владыку">` : ''}</b><span class="hw"><img src="${icon(w.icon)}" alt="">${w.name}</span>${perks}
      ${open && lookOpen(id) ? `<button class="look" data-id="${id}" aria-pressed="${lookOn(id)}"><img src="${portrait(id, !lookOn(id))}" alt="">${lookOn(id) ? 'Облик победителя' : 'Обычный облик'}<i aria-hidden="true">⇄</i></button>` : ''}${rec}</div>
      ${open ? `<button class="pick" data-id="${id}">Играть</button>`
             : `<button class="buy" data-id="${id}" ${meta.gold < h.cost ? 'disabled' : ''}><img src="${icon('iCoin')}" alt="">${h.cost}</button>`}
    </div>`;
  }).join('');
  if (!mapUnlocked(meta, meta.map)) meta.map = 'forest';
  if (!HEROES[meta.hero] || !heroUnlocked(meta, meta.hero)) meta.hero = 'wanderer';
  sfx.music(mapMusic({ mapId: meta.map }, 'run'));   // the picked map's theme plays while choosing
  const MR = (meta.recs && meta.recs.maps) || {}, mr = MR[meta.map];
  const aim = ACHIEVEMENTS[aimId()];   // Цель забега: the map or the trial it needs is marked
  const maps = Object.entries(MAPS).map(([id, m]) => {
    const open = mapUnlocked(meta, id), won = MR[id] && MR[id].wins > 0;   // a laurel on a map where the Lord fell
    return `<button class="mcard${id === meta.map ? ' sel' : ''}${open ? '' : ' locked'}" data-id="${id}">
      <img src="${mapPic(id)}" alt="">${won ? `<img class="won" src="${icon('iLaurel')}" alt="Владыка здесь повержен">` : ''}${aim && aim.maps && aim.maps.includes(id) ? `<img class="aimm" src="${icon('iAim')}" alt="Цель забега здесь">` : ''}<b>${m.name}</b>
      ${open ? '' : `<span class="mlock"><img src="${icon('iCoin')}" alt="">${m.cost}<i>или ${Math.round(m.unlockAt / 60)} мин в забеге</i></span>`}
    </button>`;
  }).join('');
  openPanel(`
    <h2>В бой</h2>
    <p class="purse"><img src="${icon('iCoin')}" alt=""><b>${meta.gold}</b> золота</p>
    <div class="split${challengesOpen() ? ' trials' : ''}"><div class="sleft"><div class="smap">
    ${aim ? `<p class="aimlbl">${AIM_ICON()}Цель «${aim.name}»<span>: ${aim.text[0].toLowerCase() + aim.text.slice(1)}</span></p>` : ''}<p class="lbl">Карта</p>
    <div class="maps">${maps}</div>
    <p class="mdesc"><span class="diff">Сложность ${skulls(MAPS[meta.map].difficulty)}${mr && mr.runs ? `<span class="mrec">Лучшее <b>${fmt(mr.best)}</b> · побед <b>${mr.wins}</b> из ${mr.runs}</span>` : ''}</span>${MAPS[meta.map].desc}</p></div>
    ${challengesOpen() ? `<div class="strial"><p class="lbl">Испытания · золото ×${goldMultiplier(meta.chal).toFixed(1)}</p>
    <div class="chips">${Object.entries(CHALLENGES).map(([id, c]) =>
      `<button class="chip${meta.chal.includes(id) ? ' on' : ''}" data-id="${id}" aria-pressed="${meta.chal.includes(id)}"><b>${aim && aim.chal === id ? AIM_ICON() : ''}${c.name}</b><span>${c.text}</span><i>+${Math.round(c.gold * 100)}%<small> золота</small></i></button>`).join('')}</div></div>` : ''}
    </div><div class="sright">
    <p class="lbl">Герой</p>
    <div class="slist hlist">${rows}</div>
    </div></div>
    <div class="gobar"><button class="btn ghost" id="heroBack">Назад</button>
      <button class="btn" id="goBtn"><img src="${portrait(meta.hero, lookOn(meta.hero))}" alt=""><span>Играть<small>${HEROES[meta.hero].name} · ${MAPS[meta.map].name}</small></span></button></div>
  `, 'shrine');
  document.querySelectorAll('.chip').forEach(b => b.onclick = () => {
    const id = b.dataset.id;
    meta.chal = meta.chal.includes(id) ? meta.chal.filter(x => x !== id) : [...meta.chal, id];
    saveMeta(); sfx.play('gem'); redraw(showHeroes);
  });
  document.querySelectorAll('.mcard').forEach(b => b.onclick = () => {
    const id = b.dataset.id;
    if (mapUnlocked(meta, id) || mapBuy(meta, id)) {
      if (meta.map !== id || b.classList.contains('locked')) sfx.play('levelup');
      meta.map = id; saveMeta(); redraw(showHeroes);
    } else { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); }
  });
  document.querySelectorAll('.pick').forEach(b => b.onclick = () => { meta.hero = b.dataset.id; saveMeta(); startGame(); });
  document.querySelectorAll('.look').forEach(b => b.onclick = () => {
    const id = b.dataset.id; meta.looks = meta.looks || {}; meta.looks[id] = !meta.looks[id]; meta.hero = id;
    saveMeta(); sfx.play('gem'); redraw(showHeroes);
  });
  document.querySelectorAll('.hrow .buy').forEach(b => b.onclick = () => {
    const id = b.dataset.id;
    if (!heroBuy(meta, id)) return;
    meta.hero = id; saveMeta(); sfx.play('levelup'); redraw(showHeroes);
    const row = document.querySelector(`.pick[data-id="${id}"]`); if (row) row.closest('.hrow').classList.add('bought');   // the new hero's row flashes gold
  });
  $('heroBack').onclick = showMenu;
  $('goBtn').onclick = () => startGame();   // the last hero on the picked map: always in reach at the bottom of a phone
}

// o: a Вызов дня setup ({ seed, hero, map, challenges, daily, dailyBonus }); without it, the menu's choice
// a fresh run opens with the map's name over the field for a moment (not «Продолжить»: that is no new night)
let introT = 0;
function showIntro(g) {
  const el = $('intro'), m = MAPS[g.mapId] || MAPS.forest;
  const chal = (g.challenges || []).map(id => CHALLENGES[id] && CHALLENGES[id].name).filter(Boolean);
  const w = g.weapons[0], forged = g.stats.forge && w && w.level > 1;   // Кузня: the weapon he starts with, already forged up
  el.innerHTML = `<i>${g.daily ? 'Вызов дня · ' : ''}Сложность ${skulls(m.difficulty)}</i><b>${m.name}</b><span>${HEROES[g.heroId].name}${chal.length ? ' · ' + chal.join(', ') : ''}</span>`
    + (forged ? `<em><img src="${icon('iForge')}" alt="">${WEAPONS[w.id].name} · ур. ${w.level}</em>` : '');
  el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(introT); introT = setTimeout(hideIntro, 2900);
}
function hideIntro() { clearTimeout(introT); $('intro').hidden = true; $('intro').classList.remove('show'); }

function startGame(o) {
  sfx.unlock();
  abandonSavedRun();
  game = o ? createGame(o.seed, { meta: meta.levels, hero: o.hero, map: o.map, challenges: o.challenges, daily: o.daily, dailyBonus: o.dailyBonus, look: lookOn(o.hero) ? 'alt' : null })
           : createGame(undefined, { meta: meta.levels, hero: meta.hero, map: meta.map, challenges: challengesOpen() ? meta.chal : [], look: lookOn(meta.hero) ? 'alt' : null });
  game.achRun = []; game.seenBeasts = new Set(); game.chase = chaseBase(game);
  sfx.music(mapMusic(game, 'run')); sfx.pauseMusic(false);
  showIntro(game);
  input.reset();
  acc = 0; shownBuild = -1; slotSeen = null; aimHit = aimChip = null; $('aim').hidden = true; burstT = -1; fallT = -1; guard = null; coinsFlying.clear();
  streakShown = 0; $('streak').hidden = true; $('banner').hidden = true; renderer.setOptions({ covers: [] });
  resetTips();
  wantTip('move', 0.5);
  closePanel();
  $('hud').hidden = false;
  mode = 'play';
}

// Открытие сундука: before a chest's cards a short scene plays on a small canvas that CSS scales up,
// so it stays pixel art. The chest rattles, light leaks from under the lid, then the lid flies open: a flash,
// turning rays, a spray of coins and sparks. From an evolution chest the reborn weapon rises in violet light.
// `done` is called once the scene has played (about a second) or when the player taps it.
function chestScene(evoIcon, done, big = false) {   // `big`: Сундук стража, a bigger chest and more gold flying
  const cv = $('chestCv'), c = cv.getContext('2d'), W = cv.width, H = cv.height;
  c.imageSmoothingEnabled = false;
  const OPEN = 0.55, END = 1.25, cx = W / 2, cy = H - 30;
  const closed = renderer.sprite(big ? 'chestBig' : 'chest'), open = renderer.sprite(big ? 'chestBigOpen' : 'chestOpen'), item = evoIcon ? renderer.sprite(evoIcon) : null;
  const ray = evoIcon ? ['169,121,255', '255,213,74'] : ['255,213,74', '255,240,190'];
  const bits = [];
  let t0 = performance.now(), opened = false, over = false;
  const finish = () => { if (over) return; over = true; done(); };
  $('chestFx').onclick = finish;
  sfx.play('chestshake');
  function burst() {
    opened = true;
    sfx.play(evoIcon ? 'evoopen' : 'chestopen');
    const coins = evoIcon ? 6 : big ? 18 : 11;
    for (let i = 0; i < coins; i++) bits.push({ coin: true, x: cx, y: cy - 6, vx: (Math.random() - 0.5) * 90, vy: -70 - Math.random() * 55, f: Math.random() * 4, t: 0 });
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, v = 25 + Math.random() * 60;
      bits.push({ x: cx, y: cy - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, c: i % 3 ? ray[0] : '255,255,255', t: 0 });
    }
    if (game.chestGold) { const g = $('chestGold'); g.innerHTML = `<img src="${icon('iCoin')}" alt="">+${game.chestGold}`; g.className = 'pop'; }
  }
  let last = 0;
  function tick(now) {
    if (over || !cv.isConnected) return;
    const t = (now - t0) / 1000, dt = Math.min(0.05, t - last); last = t;
    if (!opened && t >= OPEN) burst();
    c.clearRect(0, 0, W, H);
    // glow behind the chest: a seam of light before, a wide halo after
    const k = opened ? Math.min(1, (t - OPEN) / 0.2) : t / OPEN;
    const halo = c.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, opened ? 46 : 10 + k * 10);
    halo.addColorStop(0, `rgba(${ray[1]},${(opened ? 0.55 : 0.35 * k).toFixed(2)})`); halo.addColorStop(1, `rgba(${ray[0]},0)`);
    c.fillStyle = halo; c.fillRect(0, 0, W, H);
    if (opened) {   // rays turning behind the open chest
      const a0 = t * 0.7, len = 64 * Math.min(1, (t - OPEN) / 0.25);
      const fade = [0, 1].map(j => {   // each ray fades out before the edge of the scene
        const g = c.createRadialGradient(cx, cy - 6, 4, cx, cy - 6, len);
        g.addColorStop(0, `rgba(${ray[j]},${(0.4 * k).toFixed(2)})`); g.addColorStop(1, `rgba(${ray[j]},0)`);
        return g;
      });
      for (let i = 0; i < 12; i++) {
        const a = a0 + i / 12 * Math.PI * 2;
        c.fillStyle = fade[i % 2];
        c.beginPath(); c.moveTo(cx, cy - 6);
        c.lineTo(cx + Math.cos(a - 0.08) * len, cy - 6 + Math.sin(a - 0.08) * len);
        c.lineTo(cx + Math.cos(a + 0.08) * len, cy - 6 + Math.sin(a + 0.08) * len);
        c.fill();
      }
    }
    // the chest, drawn at twice its size: rattling and hopping before it opens
    let dx = 0, dy = 0;
    if (!opened) { const amp = 0.4 + t * 2.6; dx = Math.round(Math.sin(t * 55) * amp); dy = t > 0.3 ? -Math.round(Math.abs(Math.sin(t * 24)) * 2) : 0; }
    const img = opened ? open : closed, cw = img.width * 2, ch = img.height * 2;
    c.drawImage(img, Math.round(cx - cw / 2) + dx, Math.round(cy + 15 - ch) + dy, cw, ch);
    if (!opened && t > 0.15) {   // light leaking from under the lid
      c.fillStyle = `rgba(255,240,190,${(0.4 + 0.6 * k).toFixed(2)})`;
      c.fillRect(Math.round(cx - 14) + dx, Math.round(cy + 15 - ch + 12) + dy, 28, 1);
    }
    if (item) {   // the reborn weapon rises out of the chest
      const q = Math.min(1, Math.max(0, (t - OPEN - 0.1) / 0.45)), e = 1 - (1 - q) * (1 - q);
      if (q > 0) {
        const iy = cy - 10 - e * 24 + Math.sin(t * 4) * 1.5;
        const g2 = c.createRadialGradient(cx, iy, 1, cx, iy, 22);
        g2.addColorStop(0, `rgba(230,210,255,${(0.7 * e).toFixed(2)})`); g2.addColorStop(1, 'rgba(169,121,255,0)');
        c.fillStyle = g2; c.fillRect(cx - 24, iy - 24, 48, 48);
        c.globalAlpha = Math.min(1, q * 2);
        c.drawImage(item, Math.round(cx - item.width), Math.round(iy - item.height), item.width * 2, item.height * 2);
        c.globalAlpha = 1;
      }
    }
    for (const b of bits) {   // coins and sparks fly out and fall
      b.t += dt; b.vy += (b.coin ? 170 : 60) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.coin) {
        if (b.y > cy + 13) { b.y = cy + 13; b.vy *= -0.35; b.vx *= 0.6; }
        c.globalAlpha = Math.max(0, Math.min(1, 1.6 - b.t));
        const ci = renderer.sprite('coin', Math.floor(b.f + b.t * 12));
        c.drawImage(ci, Math.round(b.x - ci.width / 2), Math.round(b.y - ci.height / 2));
      } else {
        c.globalAlpha = Math.max(0, 1 - b.t / 0.7);
        c.fillStyle = `rgb(${b.c})`; c.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
      }
    }
    c.globalAlpha = 1;
    if (opened && opts.flash && t - OPEN < 0.25) {   // a white burst where the lid flew off
      const f = c.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, 50);
      f.addColorStop(0, `rgba(255,255,255,${(0.9 * (1 - (t - OPEN) / 0.25)).toFixed(2)})`); f.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = f; c.fillRect(0, 0, W, H);
    }
    if (t >= END) finish();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// Странствующий торговец: the run waits while his wares are open; gold spent here never reaches the purse
// Точильный камень: what one more stone makes of this hero's damage, counted like an item card's «было → станет»
function whetLine() {
  const t = { ...game, whets: (game.whets || 0) + 1, hero: { ...game.hero } };
  recalcStats(t);
  const row = CARD_STAT.might;
  return `<span class="cnow">${row[0]} ${row[1](game.stats)} → <b>${row[1](t.stats)}</b></span>`;
}
function showShop() {
  mode = 'shop';
  input.reset();
  persistRun();
  openPanel(`
    <h2>Торговец</h2>
    <p class="sub" id="shopSub"></p>
    <div class="cards" id="wares"></div>
    <button class="btn ghost" id="leaveBtn">Уйти</button>
  `, 'choice');
  const draw = guard => {
    const sh = game.shop;
    if (!sh) return;
    $('shopSub').innerHTML = `Золото забега: <b class="gold">${game.gold}</b>. Что потратишь здесь, не попадёт в кошелёк`;
    $('wares').innerHTML = sh.wares.map(id => {
      const w = CONFIG.trader.wares[id], price = warePrice(game, id), sold = sh.sold.includes(id), short = !sold && game.gold < price;
      return `<button class="card ware" data-id="${id}" ${sold || short ? 'disabled' : ''}>
        <img src="${icon(w.icon)}" alt="">
        <span class="cname">${w.name}</span>
        <span class="badge price${short ? ' short' : ''}">${sold ? 'Куплено' : `<img src="${icon('iCoin')}" alt="">${price}`}</span>
        <span class="ctext">${w.text}</span>${id === 'whet' && !sold ? whetLine() : ''}
      </button>`;
    }).join('');
    const cards = [...document.querySelectorAll('.ware')];
    if (guard) { cards.forEach(b => b.dataset.lock = '1'); setTimeout(() => cards.forEach(b => delete b.dataset.lock), guard); }   // a steering finger must not buy by accident
    cards.forEach(b => b.onclick = () => {
      if (b.dataset.lock || !buyWare(game, b.dataset.id)) return;
      handleEvents(); updateHud(); persistRun(); draw(150);
    });
  };
  draw(350);
  $('leaveBtn').onclick = () => {
    closeShop(game); handleEvents();
    closePanel(); mode = 'play'; last = performance.now(); persistRun();
  };
}

function showChoice(fresh = !game.offer) {   // a reload shows the same cards again without the opening scene
  const isChest = game.pendingChests > 0 && game.pendingLevels === 0;
  const ck = isChest ? chestTurn(game) : null, big = ck === 'big', more = ck === 'more';   // Сундук стража: two rewards, one scene
  const choices = currentOffer(game);
  const isEvo = choices[0] && choices[0].kind === 'evolve';
  persistRun();
  const tipId = isEvo ? null : isChest ? 'chest' : 'choice';
  const tipHtml = panelTip(tipId);
  const beyond = choices.some(c => c.kind === 'boon') && !choices.some(c => c.kind === 'weapon' || c.kind === 'passive');   // Сверх предела
  const kit = !!game.kitTurn && !isChest;   // Походный мешок: the pack opened at the start of the run
  const sub = kit ? 'Выбери, что взять в дорогу' : isEvo ? 'Оружие готово переродиться' : beyond ? 'Всё оружие и предметы на пределе. Бери дары'
    : more ? 'Вторая награда из сундука стража' : big ? 'В сундуке стража две награды. Выбери первую' : isChest ? 'Выбери награду' : 'Уровень ' + game.level + '. Выбери улучшение';
  const opening = isChest && fresh && !more, fated = fateOn(game);
  mode = 'choice';
  input.reset();
  openPanel(`
    <h2>${kit ? 'Походный мешок' : isEvo ? 'Эволюция!' : big || more ? 'Сундук стража!' : isChest ? 'Сундук!' : 'Новый уровень!'}</h2>
    <p class="sub" id="choiceSub">${sub}</p>
    ${opening ? '<div class="chestfx" id="chestFx"><canvas id="chestCv" width="120" height="84"></canvas><b id="chestGold"></b></div>' : ''}
    <div class="cards${opening ? ' wait' : ''}" id="cards"></div>
    <div class="tweak" id="tweak"></div>
    ${tipHtml}
  `, 'choice');
  let banishing = false, picking = false, spin = null;
  // the picked card lights up and the others drop back for a blink before the field returns, with a bright click
  // (an evolution and a gift have sounds of their own). Reduced motion: it closes at once
  const take = (i) => {
    if (picking) return;
    const kind = game.offer && game.offer[i] && game.offer[i].kind;
    if (!takeOffer(game, i)) return;
    input.takeDash();   // a Space that skipped the chest scene is not a dash
    if (kind === 'weapon' || kind === 'passive') sfx.play('pick');
    const done = () => { closePanel(); mode = 'play'; last = performance.now(); };
    if (calmMotion.matches) { done(); return; }
    picking = true; $('cards').classList.remove('reveal');
    document.querySelectorAll('#cards .card').forEach((b, j) => { b.disabled = true; b.classList.add(j === i ? 'chosen' : 'passed'); });
    $('tweak').querySelectorAll('button').forEach(b => b.disabled = true);
    setTimeout(done, 170);
  };
  const draw = (guard, anim) => {
    const offer = game.offer;
    $('cards').classList.toggle('reveal', !!anim);   // fresh cards (a new level, a reroll) slide in one after another
    $('cards').innerHTML = offer.map((c, i) => {
      const d = describeChoice(c, game);
      return `<button class="card" data-i="${i}">
        <img src="${icon(d.icon)}" alt="">
        <span class="cname">${d.name}</span>
        ${d.badge ? `<span class="badge ${d.badge === 'Новое' ? 'new' : d.badge === 'Эволюция' ? 'evo' : c.kind === 'boon' ? 'boon' : ''}">${d.badge}</span>` : ''}
        ${(wl => wl && wl.swap ? wl.html : statLine(c, d.text) + (wl ? wl.html : ''))(weaponLine(c))}
        ${d.hint ? `<span class="chint">${d.hint}</span>` : ''}
      </button>`;
    }).join('');
    $('cards').classList.toggle('banishing', banishing);
    $('cards').classList.toggle('four', offer.length > 3);   // Четырёхлистник: four cards sit closer to fit a phone
    $('choiceSub').textContent = banishing ? 'Какую карточку изгнать? Она не выпадет до конца забега' : sub;
    const rl = rerollsLeft(game), bl = banishesLeft(game);
    $('tweak').hidden = !offerTweakable(game) || (!rl && !bl && !game.stats.rerolls && !game.stats.banishes);
    $('tweak').innerHTML = `
      <button class="btn ghost" id="rerollBtn" ${rl && !banishing ? '' : 'disabled'}><img src="${icon('iDice')}" alt="">Переброс<b>${rl}</b></button>
      <button class="btn ghost${banishing ? ' on' : ''}" id="banishBtn" ${bl || banishing ? '' : 'disabled'}><img src="${icon('iSeal')}" alt="">${banishing ? 'Отмена' : 'Изгнать<b>' + bl + '</b>'}</button>`;
    const cards = [...document.querySelectorAll('.card')];
    // short guard so a finger that was steering (or still tapping) does not pick a card by accident
    if (guard) { cards.forEach(b => b.disabled = true); setTimeout(() => cards.forEach(b => b.disabled = false), guard); }
    if (fated) { cards.forEach(b => b.classList.add('fate')); $('choiceSub').textContent = 'Жребий выбирает…'; }
    cards.forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      if (fated) { if (spin) spin.land(); return; }   // «Жребий»: a tap only hurries it on
      if (!banishing) { take(i); return; }
      banishing = false;
      if (banishOffer(game, i)) { sfx.play('banish'); persistRun(); }
      draw(200, true);
    });
    $('rerollBtn').onclick = () => { if (rerollOffer(game)) { sfx.play('reroll'); persistRun(); draw(250, true); } };
    $('banishBtn').onclick = () => { banishing = !banishing; sfx.play('gem'); draw(0); };
  };
  // «Жребий»: once the cards have slid in, a gold frame runs over them, slowing with each hop and ticking, and stops on
  // the card the run drew; it glows for a moment and is taken. A tap or a key lands it at once; one card (an evolution)
  // and reduced motion skip the run of the frame
  const fateSpin = () => {
    const n = game.offer.length, at = game.fatePick ?? 0, hops = n > 1 && !calmMotion.matches ? 2 * n + at : 0;
    let k = 0, timer = 0, done = false;
    const show = i => document.querySelectorAll('#cards .card').forEach((b, j) => b.classList.toggle('lit', j === i));
    const land = () => {
      if (done) return;
      done = true; clearTimeout(timer); show(at);
      const b = document.querySelectorAll('#cards .card')[at];
      if (b) b.classList.add('fated');
      $('choiceSub').textContent = 'Жребий брошен';
      sfx.play('fateland');
      setTimeout(() => take(at), calmMotion.matches ? 250 : 650);
    };
    const hop = () => {
      if (done) return;
      show(k % n);
      if (k >= hops) { land(); return; }
      sfx.play('fatetick');
      timer = setTimeout(hop, 70 * Math.pow(1.17, k++));
    };
    spin = { land };
    timer = setTimeout(hop, fresh ? 450 : 200);
  };
  if (!opening) { draw(350, fresh); if (fated) fateSpin(); return; }
  $('tweak').hidden = true;
  chestScene(isEvo ? describeChoice(choices[0], game).icon : null, () => {
    $('chestFx').classList.add('done');
    $('cards').classList.remove('wait');
    draw(300, true);
    if (fated) fateSpin();
  }, big);
}

// Знамения: of three omens the hero keeps one to the end of the run
function showOmen() {
  mode = 'choice';
  input.reset();
  persistRun();
  openPanel(`
    <h2>Знамение</h2>
    <p class="sub">${game.omens.length ? 'Небо снова подаёт знак' : 'Небо подаёт знак'}. Выбери одно: оно останется с тобой до конца забега</p>
    <div class="cards" id="cards">${game.omenOffer.map((id, i) => `<button class="card" data-i="${i}">
      <img src="${icon(OMENS[id].icon)}" alt="">
      <span class="cname">${OMENS[id].name}</span>
      <span class="badge omen">Знамение</span>
      <span class="ctext">${OMENS[id].text}</span>
    </button>`).join('')}</div>
  `, 'omen');
  const cards = [...document.querySelectorAll('.card')];
  cards.forEach(b => b.disabled = true);
  setTimeout(() => cards.forEach(b => b.disabled = false), 400);   // a finger still steering does not pick one by accident
  cards.forEach(b => b.onclick = () => {
    if (!takeOmen(game, +b.dataset.i)) return;
    handleEvents();
    closePanel();
    mode = 'play';
    last = performance.now();
    persistRun();
  });
}

function buildList() {
  const items = armsOf(game).map(w => [WEAPONS[w.id], w.level])
    .concat(Object.entries(game.passives).map(([id, lv]) => [PASSIVES[id], lv]))
    .concat(Object.entries(game.boons || {}).map(([id, n]) => [BOONS[id], '×' + n]))
    .concat((game.omens || []).map(id => [OMENS[id], '']));
  return `<ul class="build">${items.map(([d, lv]) =>
    `<li><img src="${icon(d.icon)}" alt=""><span>${d.name}</span><b>${lv}</b></li>`).join('')}</ul>`;
}

// weapons ranked by the damage they dealt this run, then the passives as a row of icons
const fmtNum = n => Math.round(n).toLocaleString('ru-RU');
function damageList() {
  const r = damageReport(game);
  if (!r.total) return buildList();
  const rows = r.rows.map(x => {
    const d = WEAPONS[x.id];
    return `<li><i style="width:${(x.share * 100).toFixed(1)}%"></i><img src="${icon(d.icon)}" alt=""><span>${d.name}</span><b>${fmtNum(x.dmg)}</b><em>${Math.round(x.share * 100)}%</em></li>`;
  }).join('');
  const pas = Object.entries(game.passives).map(([id, lv]) => `<span title="${PASSIVES[id].name}"><img src="${icon(PASSIVES[id].icon)}" alt="${PASSIVES[id].name}"><b>${lv}</b></span>`).join('') +
    Object.entries(game.boons || {}).map(([id, n]) => `<span class="boon" title="${BOONS[id].name}"><img src="${icon(BOONS[id].icon)}" alt="${BOONS[id].name}"><b>×${n}</b></span>`).join('') +   // Сверх предела
    (game.omens || []).map(id => `<span class="omen" title="${OMENS[id].name}"><img src="${icon(OMENS[id].icon)}" alt="${OMENS[id].name}">${id === 'hunt' && game.trophies ? `<b>×${game.trophies}</b>` : id === 'poise' && game.poise ? `<b>×${game.poise}</b>` : id === 'thick' && game.thick ? `<b>×${game.thick}</b>` : id === 'rush' && game.rush ? `<b>×${game.rush}</b>` : id === 'year' && game.yearSeason >= 0 ? `<b>${YEAR_NAMES[game.yearSeason]}</b>` : ''}</span>`).join('');   // Знамения (Охотничий азарт counts its trophies, Без царапины its sparks, В гуще the foes round him, Разбег its seconds)
  return `<p class="lbl">Урон · ${fmtNum(r.total)} · ${fmtNum(r.dps)} в секунду</p>
    <ul class="dmg">${rows}</ul>
    ${pas ? `<div class="pas">${pas}</div>` : ''}`;
}

// «Раны»: who took the hero's health this run, most first, with the share of all of it; after a fall the last blow is
// marked (and kept in the list even if it took little). Map events have names and pictures of their own
// Испытание «Тесный круг»: the row under the HUD while a new ring is shown (seconds till the dusk moves) or closing
function closeHud(g) {
  if (!(g.closeR > 0)) return null;
  const N = closeRing(g.t).next;
  if (!N) return null;
  return N.warn ? ['closing', 'Сумрак сомкнётся', g.t + N.left, CONFIG.closing.warn] : ['closing', 'Сумрак смыкается', g.t + N.left, CONFIG.closing.shrink];
}
// Испытание «Кровавая луна»: the row under the HUD while the moon is up (seconds till it sets) or about to rise
function moonHud(g) {
  if (!moonTrial(g)) return null;
  const P = moonPhase(g.t), M = CONFIG.moon;
  return P.up ? ['moon', 'Кровавая луна', P.start + M.dur, M.dur] : P.left <= M.warn ? ['moon', 'Луна восходит', P.start, M.warn] : null;
}
// Потешные огни: the row under the HUD: how many stare, of the dozen it takes for the Firebird; how long she flies
function sneezeBar(g) {   // Чих к правде: how long till he sneezes, then how many foes have sneezed after him
  const C = CONFIG.omen.sneeze, k = g.sneeze;
  if (k.st === 'itch') return ['sneeze', 'Сейчас чихнёшь', g.t - k.t + C.itch, C.itch];
  return k.id && (k.live > 0 || k.st === 'blow') ? ['sneeze all', `Чихают · ${k.n}`, g.t + Math.max(0, k.got - k.n) * C.itch / Math.max(1, k.got), C.itch] : null;
}
function insideBar(g) {   // Рубаха наизнанку: how long it is inside out yet, and the cuffs he has had
  const C = CONFIG.omen.inside, k = g.rub;
  if (k.st === 'turn') return ['inside', 'Быть битому!', g.t + Math.max(0.05, C.turn - k.t), C.turn];
  if (k.st === 'on') return [k.n < C.due && k.t > C.on * 0.4 ? 'inside hot' : 'inside', k.n >= C.due ? `Тумаков: ${k.n}` : k.n > 0 ? `Тумаков: ${k.n} из ${C.due}` : 'Лезь под тумаки!', g.t + Math.max(0.05, C.on - k.t), C.on];
  return null;
}
const DSY_NAME = ['Любит', 'Не любит', 'Плюнет', 'Поцелует', 'К сердцу прижмёт', 'К чёрту пошлёт'];
function daisyBar(g) {   // Любит, не любит: the word that is up now, and how many petals are left
  const C = CONFIG.omen.daisy, k = g.daisy, w = k.n > 0 ? (k.n - 1) % 6 : -1;
  if (k.st === 'grow' || k.st === 'pick' && w < 0) return ['daisy', 'Ромашка: беги и гадай', g.t + k.N, k.N];
  if (k.st === 'pick') return [w === 3 || w === 5 ? 'daisy hot' : 'daisy', `${DSY_NAME[w]}? Замри!`, g.t + k.N - k.n, k.N];
  if (k.st === 'last') return ['daisy hot', `Последний: ${DSY_NAME[w].toLowerCase()}`, g.t + Math.max(0.05, C.last - k.t), C.last];
  if (k.st === 'hug') return ['daisy hot', 'К сердцу прижмёт!', g.t + Math.max(0.05, C.hug.t - k.t), C.hug.t];
  return null;
}
function slumberBar(g) {   // Летал во сне: about to drop off; how many are under the way, and how long he will sleep; how many are trampled
  const C = CONFIG.omen.slumber, k = g.slumber;
  if (k.st === 'yawn') return ['slumber', 'Глаза слипаются…', g.t + Math.max(0.05, C.yawn - k.t), C.yawn];
  if (k.st === 'dream') return ['slumber', k.on > 0 ? `Летишь · внизу ${k.on}` : 'Лети над врагами', g.t + C.t - k.t, C.t];
  if (k.st === 'rise') return ['slumber hot', 'Сон сбывается!', g.t + C.rise - k.t, C.rise];
  if (k.st === 'walk') return ['slumber hot', `Растоптано ${k.n}`, g.t + k.px.length - k.gi, k.px.length];
  return null;
}
function eagleBar(g) {   // Орёл или решка: which side is up and for how long, how many stoops to go, how many are in the cage
  const C = CONFIG.omen.eagle, k = g.eagle;
  if (k.st === 'drop') return ['eagle', 'Монета падает', g.t + C.air - k.t, C.air];
  if (k.st === 'spin') { const side = eglSide(k, C), P = C.side + C.flip, u = k.t % P, left = u < C.side ? C.side - u : C.side; return [side ? 'eagle tail' : 'eagle hot', k.row > 0 && k.last === side ? `${side ? 'Решка' : 'Орёл'} · ${k.row + 1}-й раз` : side ? 'Сейчас решка' : 'Сейчас орёл', g.t + left, C.side]; }
  if (k.st === 'bird') return ['eagle hot', `Орёл бьёт · ещё ${k.left}`, g.t + k.left, Math.round(C.bird.n * k.f)];
  if (k.st === 'fall') return ['eagle tail', 'Клетка падает!', g.t + C.cage.fall - k.t, C.cage.fall];
  if (k.st === 'rest') return null;
  const n = g.enemies.filter(e => !e.dead && e.eglC === k.id).length, hold = C.cage.hold * (k.f < 1 ? C.weak : 1);
  return ['eagle hot', `В клетке ${n}`, g.t + (k.st === 'cage' ? hold - k.t : 0.1), hold];
}
function guestBar(g) {   // Упала вилка: what hangs and how many are under it, whom it holds, the guest and what he has left
  const C = CONFIG.omen.guest, k = g.guest, name = ['Вилка', 'Ложка', 'Нож'][k.i];
  if (k.st === 'hang') { const n = gstUnder(g, k, C, 0).length; return [k.t < C.ready ? 'guest' : 'guest hot', k.t < C.ready ? `${name} над полем` : n > 7 ? `Стой! Под тенью ${n}` : n > 2 ? `Сбегаются: ${n}` : 'Веди тень к врагам', g.t + C.hang - k.t, C.hang]; }
  if (k.st === 'fall') return ['guest hot', `${name} падает!`, g.t + 1, 1];
  if (k.st === 'lie' || k.st === 'lift') return ['guest', `${name} · попала в ${k.hits}`.replace('Нож · попала', 'Нож · попал'), g.t + (k.st === 'lie' ? C.lie - k.t : 0) + C.lift, C.lie + C.lift];
  if (k.st === 'come') return ['guest hot', 'Гость идёт!', g.t + C.hand.wait - k.t, C.hand.wait];
  if (k.st === 'sweep') return ['guest hot', `Сметено ${k.swept}`, g.t + 1, 1];
  return k.cake ? ['guest cake', 'Пряник от гостя', g.t + C.cake.t - k.cake.t, C.cake.t] : null;
}
function dawnBar(g) {   // Третьи петухи: is he in the light, how long till the third crow, how many the flood has struck
  const C = CONFIG.omen.rooster, k = g.rooster, all = C.rise + C.gap * 2;
  if (k.st === 'crow') return [k.on ? 'dawn on' : 'dawn', k.on ? `На свету · крик ${k.n}/3` : k.n ? 'Беги на свет!' : 'Скоро петух', g.t - k.t + all, all];
  return k.st === 'flood' || k.st === 'noon' ? ['dawn on', `Заря · ${k.hits}`, g.t + 1, 1] : null;
}
function craneBar(g) {   // Журавлиный клин: how long before they are gone, how long they wheel yet
  const C = CONFIG.omen.crane, k = g.crane, far = (C.pass.from * 2 + 100) / C.pass.speed;
  if (k.st === 'fly') return ['crane', 'Летят журавли', g.t - k.t + far, far];
  return k.st === 'wheel' ? ['crane wheel', `Колесо · ${k.n}`, g.t - k.t + C.wheel.t + C.wheel.join, C.wheel.t + C.wheel.join] : null;
}
function departBar(g) {   // Присядем на дорожку: how far along the road he is, then how long its milestones give him strength
  const C = CONFIG.omen.depart, k = g.depart;
  if (k.st === 'go' && k.n < C.posts) { const near = k.best - Math.hypot(g.hero.x - k.x, g.hero.y - k.y) > C.back * 0.35; return ['depart' + (near ? ' back' : ''), near ? 'Не возвращайся!' : `Верста ${k.n} из ${C.posts}`, g.t - k.t + C.go, C.go]; }
  return g.depGlow > 0 ? ['depart', `Дорога +${Math.round(g.depMight * 100)}%`, g.t + g.depGlow, C.glow] : null;
}
function chinaBar(g) {   // Посуда к счастью: how lucky he is, and for how long
  return ['china', `Счастье +${Math.round(g.chinaLuck * 100)}%`, g.t + g.chinaGlow, CONFIG.omen.china.t];
}
function leagueBar(g) {   // Сапоги-скороходы: how far the row has got, and how long they last
  const C = CONFIG.props.league, L = g.league, n = L.row % C.seven;
  if (L.st === 'solo') return ['league solo', 'Сапоги бегут сами', g.t, 1];
  return [n === C.seven - 1 ? 'league big' : 'league', n === C.seven - 1 ? 'Семимильный шаг!' : `Сапоги · шаг ${n}/${C.seven}`, g.t + L.left, C.t];
}
function kasBar(g) {   // Горшочек каши: how long the one that boils longest has left; done, and in its last seconds, the row says so
  const C = CONFIG.props.kasha, k = g.kas.filter(o => o.st === 'boil').sort((a, b) => b.t - a.t)[0], left = C.t - k.t;
  return [left < C.late ? 'kasha late' : k.t >= C.t * C.ripe ? 'kasha ready' : 'kasha', left < C.late ? 'Сейчас убежит!' : k.t >= C.t * C.ripe ? 'Каша поспела' : 'Горшочек варит', g.t + left, C.t];
}
function muhBar(g) {   // Мухобойка: whose head the fly is after, how many were under the last blow, how long it goes yet
  const P = g.muh, C = CONFIG.props.swatter, held = P.bait && P.st === 'sit' && P.t >= C.self - C.lock;
  return [held ? 'swatter hot' : P.told ? 'swatter few' : 'swatter', held ? 'Отскочи!' : P.bait ? 'Муха на тебе, стой!' : P.n ? `Под ударом: ${P.last}` : 'Мухобойка', g.t + Math.max(0, P.left), C.t];
}
function emlBar(g) {   // Емелина печь: how many it has run over, how hot it is, how long it goes yet
  const P = g.eml, C = CONFIG.props.emelya, n = P.w < C.wish.length ? C.wish[P.w] : C.wish[C.wish.length - 1] + C.next * (P.w - C.wish.length + 1);
  return P.st === 'rise' ? ['emelya', 'Емелина печь', g.t + C.up - P.t, C.up] : [P.hot ? 'emelya ready' : P.told ? 'emelya few' : 'emelya', `${P.hot ? 'Жарко! Дави' : 'Дави толпу'} · ${P.n}/${n}`, g.t + C.t - P.t, C.t];
}
function kosBar(g) {   // Кощеев ларец: what to do now, how many deaths are on the needle, how long there is for it
  const D = g.kos, C = CONFIG.props.koschei, n = D.L.length;
  return D.st === 'chest' ? ['koschei', 'Кощеев ларец', g.t + C.up - D.t, C.up] : D.st === 'hare' ? [D.t > C.hare.t - C.hare.late ? 'koschei few' : 'koschei', `Лови зайца · ${n}`, g.t + C.hare.t - D.t, C.hare.t]
    : D.st === 'duck' ? ['koschei', `Беги под утку · ${n}`, g.t + C.duck.t - D.t, C.duck.t] : D.st === 'egg' ? ['koschei ready', `Лови яйцо · ${n}`, g.t + C.egg.fall - D.t, C.egg.fall]
    : D.st === 'lie' ? ['koschei few', `Подбери иглу · ${n}`, g.t + C.egg.lie - D.t, C.egg.lie] : ['koschei ready', `Ломай иглу · ${n}`, g.t + C.bend - D.t, C.bend];
}
function btrBar(g) {   // Тридцать три богатыря: how many of them are left, how long they march
  const D = g.btr, C = CONFIG.props.knights; return D.st === 'end' ? ['knights ready', 'Богатыри уходят волной', g.t + C.end - D.t, C.end] : [D.L.length + D.out <= C.few ? 'knights few' : 'knights', `Богатыри · ${D.L.length + D.out}`, g.t + C.t - D.t, C.t];
}
function dvoBar(g) {   // Двое из сумы: how many this pair has struck, how long they play
  const D = g.dvo, T = D.T; return D.st === 'end' ? ['suma ready', 'Двое, в суму!', g.t + CONFIG.props.suma.end.wind - D.t, CONFIG.props.suma.end.wind] : ['suma', D.hit > 0 ? `Двое из сумы · ${D.hit}` : 'Двое из сумы', g.t + T - (D.st === 'play' ? D.t : 0), T];
}
function mlkBar(g) {   // Крынка молока: how much is left in the jug; then how many the river has carried off and how long it runs; enough of them, and it is being churned
  const C = CONFIG.props.milk, k = g.mlks.find(o => o.st === 'pour') || g.mlks.filter(o => o.st !== 'dry').sort((a, b) => b.id - a.id)[0], full = k.n >= C.need;
  if (k.st === 'pour') return ['milk', k.n > 0 ? `Молоко льётся · ${k.n}` : 'Молоко льётся', g.t + (1 - k.L / k.len) * C.lay, C.lay];
  if (k.st === 'butter') return ['milk ready', 'Сбили масло!', g.t + C.butter.t - k.t, C.butter.t];
  return [full ? 'milk ready' : 'milk', full ? `Сбивается масло · ${k.n}` : `Молочная река · ${k.n}/${C.need}`, g.t + C.t - k.t, C.t];
}
function kasMightBar(g) { return ['kasha ready', 'Сила от каши', g.t + g.kasMight, CONFIG.props.kasha.strong]; }   // …and how long the strength lasts
function sauBar(g) {   // Яблочко на блюдечке: how many it has struck of those it takes to ripen; how long the saucer lasts
  const C = CONFIG.props.saucer, k = g.sau, left = k.st === 'bite' ? 0 : k.left;
  return [k.ripe ? 'saucer ready' : 'saucer', k.ripe ? `Наливное · ${k.n}` : `Яблочко · ${k.n}/${C.need}`, g.t + left, C.t];
}
function turnipBar(g) {   // Репка: how many pull it, of those it takes; how long they have the strength for it
  const C = CONFIG.props.turnip, k = g.turnip, n = k.row.length;
  if (k.st === 'grow') return ['turnip', 'Репка растёт', g.t + C.grow - k.t, C.grow];
  return n >= C.need ? ['turnip ready', `Берись за хвост! ${n}`, g.t + C.t - k.t, C.t] : ['turnip', `Тянут репку · ${n}/${C.need}`, g.t + C.t - k.t, C.t];
}
function clothBar(g) {   // Скатерть-самобранка: how much is laid, how many sit, how many have eaten their fill
  const C = CONFIG.props.cloth, k = g.cloth, n = k.seats.reduce((a, S) => a + (S.e ? 1 : 0), 0);
  if (k.st === 'lay') return ['cloth', 'Беги: скатерть стелется', g.t + C.lay * Math.max(0, 1 - k.L / C.len), C.lay];
  if (k.st === 'feast') return ['cloth', `Гостей ${n} · сыты ${k.fed}/${C.need}`, g.t + C.t - k.t, C.t];
  return ['cloth tie', `В узле ${k.got}`, g.t, 1];
}
function organBar(g) {   // Хрустальный орган: notes caught, how long the tune goes on yet
  const C = CONFIG.organ, o = g.organ, len = o.tune.length, dur = len * o.beat + (C.len - C.mouth) / C.speed;
  if (o.st === 'coda') return [o.full ? 'organ full' : 'organ', o.full ? 'Ни одной мимо!' : `Поймано ${o.got} из ${len}`, g.t + C.coda - o.stT, C.coda];
  return ['organ', `Лови ноты · ${o.got}/${len}`, g.t + dur - (o.st === 'play' ? o.stT : 0), dur];
}
function fernBar(g) {   // Цвет папоротника: how many the ferns have caught; looking back, the warning
  const C = CONFIG.props.fern, F = g.fern;
  return [F.back > 0 ? 'fern bad' : 'fern', F.back > 0 ? 'Не оглядывайся!' : F.n < C.need ? `Папоротник ${F.n}/${C.need}` : `Папоротник · ${F.n}`, g.t + C.t - F.t, C.t];
}
function saluteBar(g) {
  const C = CONFIG.props.salute, row = g.salRows.find(r => r.lit) || g.salRows[0], last = row.pts[row.pts.length - 1], all = last.d / C.cord + C.rise + C.fall;
  if (row.bird) return ['salute bird', 'Жар-птица', g.t + (row.bird.end > 0 ? row.bird.end : C.bird.away + Math.max(0, row.bird.i + 1) * C.gap / C.bird.speed), C.bird.away + C.n * C.gap / C.bird.speed];
  return ['salute', row.seen < C.need && row.pts.length >= C.n ? `Зрители ${row.seen}/${C.need}` : `Зрители · ${row.seen}`, g.t + Math.max(0, last.t < 0 ? (last.d - row.at) / C.cord + C.rise + C.fall : C.rise + C.fall - last.t), all];
}
// Распутье: the row under the HUD: how long the sword's strength or the heart's weakness lasts, or the stone stands yet
function forkHud(g) {
  const F = CONFIG.omen.fork, k = g.fork;
  return g.forkMight > 0 ? ['fork might', 'Дорога меча', g.t + g.forkMight, F.might.t] : g.forkWeak > 0 ? ['fork mend', 'Удары слабее', g.t + g.forkWeak, F.mend.t]
    : k && k.got < 0 && k.t < F.life - F.sink ? ['fork', 'Распутье', g.t - k.t + F.life - F.sink, F.life - F.sink] : null;
}
// Испытание «Дырявый пояс»: the row while a weapon works loose, lies on the ground (seconds till it comes home by itself)
// and, last of all the rows (`rest`), how long the rested one strikes faster
function beltHud(g, rest) {
  const C = CONFIG.belt, b = g.belt;
  if (rest) { let q = 0; for (const w of g.weapons) q = Math.max(q, w.eagerT || 0); return q > 0 ? ['belt eager', 'Бьёт чаще', g.t + q, C.eager] : null; }
  if (!b || b.st === 'home') return null;
  const wait = g.weapons.length ? C.wait : C.alone;
  return b.st === 'slip' ? ['belt', 'Пояс расползается', g.t + Math.max(0, C.slip - b.t), C.slip] : ['belt lost', 'Подбери оружие', g.t + wait - (b.st === 'lie' ? b.t : 0), wait];
}
// Испытание «Чёт и нечет»: the row while the dice tumble and till the lit tiles burn
function oddHud(g) {
  const w = g.odd, C = CONFIG.odd;
  if (!w) return null;
  if (w.st === 'roll') return ['odd', 'Чёт или нечет?', g.t - w.t + C.roll, C.roll];
  const who = w.k ? 'odd moon' : 'odd sun', second = w.warn === C.second;
  return w.st === 'burn' ? [who, w.k ? 'Луны горят!' : 'Солнца горят!', g.t - w.t + C.burn, C.burn]
    : [who, w.more ? 'Дубль! Прочь с солнц' : second ? 'А теперь прочь с лун!' : w.k ? 'Нечет! Прочь с луны' : 'Чёт! Прочь с солнца', g.t - w.t + w.warn, w.warn];
}
// Испытание «Душа нараспашку»: the row while the soul is out: the sparks it has, the seconds till he freezes; last of all the rows (`rest`), what
// the sparks left behind cost him
function apartHud(g, rest) {
  const w = g.apart, C = CONFIG.apart;
  if (rest) return !w && g.apartLack > 0 ? ['apart lack', `Не хватает искр: ${g.apartLack}`, g.apartT, C.every] : null;
  if (!w) return null;
  if (w.st === 'open') return ['apart', 'Душа рвётся на волю', g.t - w.t + C.open, C.open];
  return w.t > C.cold ? ['apart cold', 'Холодно без души!', g.t, 1] : w.all ? ['apart all', 'Душа цела: к черте!', g.t - w.t + C.cold, C.cold] : ['apart', `Искры души ${w.got}/${C.n}`, g.t - w.t + C.cold, C.cold];
}
// Испытание «Горе верёвочкой»: the row, last of all: how long till it is on his neck; and while it sits there, how much of the ring is run
function griefHud(g) {
  const w = g.grief, C = CONFIG.grief;
  if (!w || (w.st !== 'haul' && w.st !== 'neck')) return null;
  if (w.st === 'neck') { const q = Math.min(1, Math.abs(w.acc) / griefNeed(w)); return ['grief up', `Горе на шее, кружись: ${Math.floor(q * 100)}%`, g.t + q, 1]; }
  return [w.rope < C.rope * 0.5 ? 'grief near' : 'grief', w.rope < C.rope * 0.5 ? 'Пробеги кругом!' : 'Горе лезет к тебе', g.t + (w.rope - C.grab) * C.haul / C.rope, C.haul];
}
// Испытание «Спящий великан»: the row while he stirs (seconds till the ground leans) and while all roll
function giantHud(g) {
  const G = g.giant, C = CONFIG.giant;
  if (!G || G.st === 'doze') return null;
  return G.st === 'warn' ? [G.set ? 'giant set' : 'giant', G.set ? 'Отойди с лощины!' : 'Великан ворочается', g.t - G.t + C.warn, C.warn] : ['giant lean', 'Все катятся!', g.t - G.t + C.lean, C.lean];
}
// Испытание «Живая изгородь»: the row while a maze stands: how long he has, that it has shut and on how many
function hedgeHud(g) {
  const M = g.hdg, C = CONFIG.hedge;
  if (!M) return null;
  if (M.st === 'up') { const hot = M.t > C.stay - C.warn; return [hot ? 'hedge hot' : 'hedge', hot ? 'Изгородь смыкается!' : 'Лабиринт! Ищи фонари', g.t - M.t + C.stay, C.stay]; }
  if (M.st === 'shut') return ['hedge hot', 'Сомкнулась!', g.t + 1, 1];
  return M.t < C.snap + C.hold ? ['hedge', M.n ? `Захлопнулась! Внутри ${M.n}` : 'Выбрался!', g.t - M.t + C.snap + C.hold, C.snap + C.hold] : null;
}
// Испытание «Займи пенёк»: the row while they play: which round, and what to do
function pnkHud(g) {
  const R = g.pnk, C = CONFIG.pnk, n = C.N.length;
  if (g.pnkCrown > g.t) return ['pnk win', 'Король пеньков', g.pnkCrown, C.crown];
  if (!R || R.st === 'king') return null;
  if (R.st === 'lost') return ['pnk out', 'Лишний!', g.t + C.jeer - R.t, C.jeer];
  if (R.st === 'rush') return ['pnk sit', 'Садись!', g.t + C.rush - R.t, C.rush];
  if (R.st === 'won') return ['pnk win', 'Место за тобой', g.t + C.breath - R.t, C.breath];
  return ['pnk', `Круг ${R.r + 1} из ${n}: жди тишины`, null, 0];   // how long the tune is, nobody knows
}
// Испытание «Холодно — горячо»: the row while he looks for the stone: how warm it is here, and how long yet
function wrmHud(g) {
  const R = g.wrm, C = CONFIG.wrm;
  if (g.wrmHot > g.t) return ['wrm b4', 'Тепло с тобой', g.wrmHot, C.thaw];
  if (g.wrmIce > g.t) return ['wrm b0', 'Замёрз', g.wrmIce, C.numb];
  if (!R || R.st === 'out' || R.st === 'ice') return null;
  if (R.st === 'hide') return ['wrm', 'Жар-камень прячется', g.t + C.hide - R.t, C.hide];
  return ['wrm b' + R.b, ['Мороз', 'Холодно', 'Тепло', 'Горячо', 'Жарко'][R.b], g.t + C.time - R.t, C.time];
}
// Испытание «Кто кого перетянет»: the row while the rope is out: what to do now; how much of the ground is his
function kntHud(g) {
  const R = g.knt, C = CONFIG.knt;
  if (!R) return null;
  const q = R.st === 'won' || R.st === 'lie' ? 1 : R.st === 'lost' ? 0 : Math.max(0, Math.min(1, (R.A - C.pool - C.edge) / (2 * (C.half - C.pool - C.edge)))), cue = R.st === 'cue' || R.st === 'heave' && R.t < C.late;
  const say = R.st === 'call' ? 'Хватай канат!' : q === 1 ? 'Перетянул!' : R.st === 'lost' ? 'Плюх! В луже' : cue ? 'И-и-и… К луже!' : R.st === 'sit' ? 'Сели! Тяни!' : R.st === 'heave' ? 'Раз! Упирайся!' : 'Тяни от лужи!';
  return [cue || R.st === 'heave' || R.st === 'lost' ? 'knt hot' : 'knt', `${say} ${Math.round(q * 100)}%`, g.t + q, 1];
}
// Испытание «Цу-е-фа»: the row while a round is on: his sign and whom it beats; how long he has
const CUF_NAMES = ['Камень! Лови ножницы', 'Ножницы! Лови бумагу', 'Бумага! Лови камни'];
function cufHud(g) {
  const M = g.cuf, C = CONFIG.cuf;
  if (!M) return null;
  if (M.st === 'call') return ['cuf', 'Цу-е-фа…', g.t - M.t + C.call, C.call];
  if (M.st === 'play') { const hot = M.t > C.play - C.warn; return [hot ? 'cuf hot' : 'cuf', hot ? `Скорее! Осталось ${M.need - M.n}` : CUF_NAMES[M.k], g.t - M.t + C.play, C.play]; }
  return [M.st === 'win' ? 'cuf' : 'cuf hot', M.st === 'win' ? 'Щелбан толпе!' : 'Щелбан тебе!', g.t - M.t + C.aim + C.gone, C.aim + C.gone];
}
// Испытание «Чехарда»: the row while a row of them is about: they line up, they come, they lie in a heap
function vaultHud(g) {
  const R = g.vlt, C = CONFIG.vault;
  if (!R) return null;
  if (R.st === 'line') return ['vault', 'Чехарда! Встают в ряд', g.t - R.t + C.line + C.set, C.line + C.set];
  if (R.st === 'hop') return R.miss ? ['vault', 'Проскочили мимо!', g.t + 1, 1] : [R.lock ? 'vault hot' : 'vault', R.lock ? 'В сторону!' : 'Подпусти поближе', g.t + Math.max(0.1, (C.leaps - R.n) * C.beat), C.leaps * C.beat];
  return R.st === 'laugh' ? ['vault hot', 'Попали! Смеются', g.t - R.t + C.laugh, C.laugh] : R.st === 'fall' ? ['vault', 'Проскочили мимо!', g.t + 1, 1] : ['vault', 'Повалились: бей!', g.t - R.t + C.lie, C.lie];
}
// Испытание «Горячая картошка»: the row while it is about: how long till it bursts, and what to do with it
function spudHud(g) {
  const P = g.spud, C = CONFIG.spud;
  if (!P) return null;
  if (P.st === 'fly') return ['spud', 'Лови картошку!', g.t - P.t + C.fall, C.fall];
  return P.st === 'hands' ? ['spud hot', 'Отдай картошку!', g.t + P.left, C.fuse] : P.st === 'lob' ? ['spud hot', 'Уворачивайся!', g.t + P.left, C.fuse] : ['spud', 'Не дай её вернуть', g.t + P.left, C.fuse];
}
// Испытание «Око сумрака»: the row under the HUD while the eye opens (seconds till it looks) and while it looks
function stareHud(g) {
  const w = g.stare, C = CONFIG.stare;
  if (!w || w.st === 'shut') return null;
  return w.st === 'open' ? ['stare', 'Око открывается', g.t - w.t + C.warn, C.warn] : [w.seen ? 'stare seen' : 'stare look', w.seen ? 'Око тебя видит!' : 'Замри!', g.t - w.t + C.look, C.look];
}
const HURT_SRC = { rub: ['Своя рубаха', 'iOmenInside'], trolley: ['Вагонетка', 'trlIcon'], joust: ['Копьё рыцаря', 'jstIcon'], sphinx: ['Лапа сфинкса', 'sphicon'], anvil: ['Небесный молот', 'anvIcon'], chasm: ['Своя пропасть', 'iChasm'], spud: ['Горячая картошка', 'iSpud'], vault: ['Чехарда', 'iVault'], hedge: ['Живая изгородь', 'iHedge'], cuf: ['Цу-е-фа', 'iCuf'], knt: ['Кто кого перетянет', 'iKnt'], wrm: ['Холодно — горячо', 'iWrm'], pnk: ['Займи пенёк', 'iPnk'], apart: ['Холод без души', 'iApart'], odd: ['Чёт и нечет', 'iOdd'], stare: ['Око сумрака', 'iStare'], closing: ['Тесный круг', 'iClosing'], hunger: ['Голод', 'iBread'], rift: ['Разлом', 'riftRock'], heels: ['Своя тень', 'heelShade'], avalanche: ['Лавина', 'crag'], herd: ['Сумеречное стадо', 'stag'], thunder: ['Сухая гроза', 'thunderGrass'], deadwood: ['Сухостой', 'deadtree'], meteor: ['Огненный дождь', 'meteor'], cavein: ['Обвал', 'caveheap'], pendulum: ['Маятник', 'pendBlade'], gas: ['Гремучий газ', 'gasPuff'], funnel: ['Воронка', 'ripple'], sundew: ['Росянка', 'sundew'], ember: ['Тлеющее пятно', 'cinder'], powder: ['Пороховой заряд', 'flame'], snares: ['Забытые капканы', 'trap'] };
const hurtName = k => HURT_SRC[k] ? HURT_SRC[k][0] : ENEMIES[k] ? ENEMIES[k].name : 'Неведомое';
const hurtPic = k => spritePic(HURT_SRC[k] ? HURT_SRC[k][1] : ENEMIES[k] ? ENEMIES[k].sprite : 'skeleton', 20);
// a word of advice under «Раны» when one foe or event took a good share of the hero's health (`HURT_TIP_SHARE`):
// how to keep out of its way next time. Shooters and guardians share one each; plain biters get none
const HURT_TIP_SHARE = 0.3;
const HURT_TIP = {
  snares: 'Старые капканы лежат по всему полю: смотри под ноги и обходи их. Попался, рывком вырвешься сразу',
  herd: 'Стадо бежит по пыльной полосе: уходи с неё, пока клубится пыль',
  thunder: 'Огонь бежит от удара молнии во все стороны: уходи на выгоревшую золу или проскочи пламя рывком',
  deadwood: 'Скрипящее дерево показывает на земле, куда ляжет ствол: отойди из-под него',
  avalanche: 'Под скалой снег расступается: пока склон гудит, вставай в светлую полосу под ней',
  pnk: 'Пока играет шарманка, иди рядом с пеньком, но не вплотную. Ноты покраснели и фальшивят, сейчас всё смолкнет! Зрители не кусаются, пока идёт игра, а проиграешь, бросятся все разом',
  wrm: 'Жар-камень не видно, но слышно: теплее или холоднее. Стало холоднее, поверни сразу. Твои следы цветные: красные ближе всего к камню. А если враг на ровном месте подпрыгнул, он на камень и наступил',
  knt: 'Канат тянут по счёту. Пока ватага переводит дух, беги прочь от лужи. На «и-и-и» шагни к ней: ватага дёрнет впустую и сядет, вот тогда тяни. Если тряпица уйдёт за красную черту, в луже окажешься ты',
  cuf: 'Знак над тобой бьёт всех с зелёными табличками: они не кусаются, но оружие их почти не берёт, беги прямо на них. Красные сильнее, их укус отнимает очко. Набери очки, пока не вышло время, и щелбан получит толпа, а не ты',
  hedge: 'В лабиринте три выхода, у каждого по два фонаря, а стрелки по краям экрана ведут к ним. Не жди, пока ходы забьёт толпа: беги к тому выходу, где врагов меньше',
  vault: 'От чехарды не убежишь: она быстрее и бьёт на опережение. Подпусти её поближе, а когда стрелки покраснеют, поверни вбок: свернуть она уже не сможет',
  spud: 'Поймал картошку, сразу беги к ближайшему врагу и коснись его. Потом отбегай: когда она полетит обратно, шагни в сторону от горячего круга',
  chasm: 'Земля проваливается там, где ты уже пробежал. Веди толпу за собой прямо или широкой дугой, а упёрся в пропасть, перемахни её рывком',
  apart: 'Без души холодно: не ходи врозь дольше десяти секунд. Веди душу к искрам, она идёт с тобой вверх и вниз, но влево, когда ты вправо, а потом подойди к черте',
  odd: 'Держись у края клетки: когда кости лягут, до соседней будет один шаг. Дубль зажжёт сперва солнца, сразу за ними луны',
  heels: 'Тень идёт твоей же тропой: не стой на месте дольше трёх секунд, а повернув назад, обходи её сбоку',
  stare: 'Пока Око открыто, оно бьёт по тому, кто движется. Уйди от толпы, пока веки расходятся, а на третьем ударе отпусти стик',
  closing: 'За кольцом сумрака жжёт. Держись ближе к середине, а когда покажется новое кольцо, заходи в него заранее: сумрак смыкается за двадцать секунд',
  hunger: 'Голод ранит, когда пуста жёлтая полоска под здоровьем: держись ближе к врагам и не уходи от боя надолго. Элита и стражи кормят сытнее',
  meteor: 'Камни падают в тёмные круги: выходи из них, как только круг лёг',
  anvil: 'Молот падает туда, где замерла его тень: увидел красное кольцо, выбегай из него',
  rift: 'Трещина бежит по земле пару секунд, прежде чем в ней поднимется лава: сразу шагни в сторону. Через разлом проходит только рывок',
  cavein: 'Свод рушится в тёмный круг под трещинами: беги из него сразу',
  pendulum: 'Секира режет, пока летит быстро: перебегай её черту, когда она у края, или проскочи рывком',
  gas: 'Облако газа рвёт через миг после вспышки: не бей врагов в облаке, пока стоишь в нём сам, а вспыхнуло, выходи из оранжевого круга',
  funnel: 'Воронка жжёт в самой середине: держись её края',
  sundew: 'Росянка хватает того, кто к ней ближе всех: отойди за пунктир или пропусти вперёд врагов',
  ember: 'Тлеющие пятна жгут, пока не погаснут: обходи их',
  powder: 'Заряд взрывается через миг после смерти врага: отступи из красного круга',
  beetle: 'Огнежук сгорает в тлеющее пятно: не стой там, где он упал',
  tick: 'Клещи пьют здоровье, пока сидят на тебе: рывок стряхивает всех разом',
  boar: 'Вепрь бросается по красной дорожке: пока он дрожит, сойди с неё вбок',
  toad: 'Жаба прыгает туда, где ты стоишь: не стой на месте',
  angler: 'Удильщик закидывает крючок по красной линии: сойди с неё, а зацепил, рвись рывком',
  beaver: 'Бобр поднимает запруду там, куда ты бежишь: сворачивай, пока брёвна проступают тенью, или перескочи их рывком. За запрудой можно и укрыться от толпы',
  kikimora: 'Кикимора швыряет ком туда, куда ты идёшь: сверни, пока он летит, а из лужи выходи сразу, в ней вязнешь',
  sapper: 'Заряд подрывника тлеет и ждёт: не заходи в его пунктирный круг. Подошёл близко — фитиль вспыхнет, и через полсекунды взрыв, так что сразу уходи или рывок',
  ringer: 'Когда звонарь поднял камертон, от него бегут светлые дорожки: встань на дорожку, и кольцо пройдёт мимо. Или проскочи его рывком',
  yeti: 'Йети катит ком по красной дорожке: отойди с неё в сторону',
  trapper: 'Ловчие ходят парой: не становись между ними. Верёвку можно перескочить рывком, а если убить одного, она упадёт',
  frostwitch: 'Ледяная ворожея бьёт слабо, но обмороженное оружие бьёт реже. Сворачивай с пути белого вихря или проскакивай его рывком, а её саму добивай первой',
  shieldman: 'Щитоносец без щита бежит быстрее. Сбивай щит заранее или бей его тем, что бьёт вокруг тебя',
  rootling: 'Корни хватают там, где пробились ростки: сойди с круга, а попался, вырвись рывком',
  golem: 'От удара Каменного стража по земле бегут трещины, одна прямо к тебе. Сойди с неё, пока не вырвались корни, а схватили, вырвись рывком. Издали он швыряет глыбу: уйди из тёмного круга, пока она летит',
  salamander: 'Саламандра оставляет огненный след, пока бежит вокруг тебя. Не пересекай его: подожди, пока огоньки погаснут, или выйди там, где они уже гаснут',
  hedgehog: 'Ёж, которого задели, сворачивается и стреляет иглами во все стороны: пока он клубок, отойди',
  worm: 'Червь выныривает там, где загорелись трещины: отойди и бей, пока он наверху',
  crawler: 'Многоног кусает головой: держись сбоку и руби его с головы',
  face: 'Песня лика идёт по кругу: уйди за круг или туда, где она уже прошла',
  vulture: 'Гриф пикирует по полосе на песке: сойди с неё, пока он не упал',
  scorpion: 'Скорпион жалит туда, куда ты идёшь: сверни, когда загорелся круг',
  brooder: 'Наседка медленная, её легко обойти. А яйца бей сразу, пока не треснули',
  squirrel: 'Шишка белки падает в сжимающийся круг и отскакивает дальше по полёту, в малый круг: уходи от неё вбок, а не назад',
  bloater: 'Жаробрюх лопается через секунду после того, как раздулся: выйди из красного круга. А лучше срази его раньше, рядом с толпой',
  emberEgg: 'Яйцо не ранит само: бей его, пока не треснуло',
  blower: 'Ветродуй дует по светлому клину на песке: пока он надувает щёки, уйди из клина вбок или проскочи порыв рывком',
  lensman: 'Пятно солнца ползёт за тобой медленнее шага: не стой в нём и не кружи через него. Сразишь Солнцелова, и свет погаснет',
  strider: 'Водомерка брызжет назад, когда проскочит мимо: шагни вбок с её линии (её показывают точки перед ней) и не держись у неё за спиной',
  shewolf: 'Стая Седой волчицы бросается туда, куда ты идёшь: красный круг замер — сразу сворачивай в просвет между волками',
  leopard: 'Снежный барс прыгает туда, куда ты идёшь, и чаще со спины: услышал рык, сверни вбок с линии когтей, а не беги прямо',
  archer: 'Стрела летит туда, где ты стоял: натянул лук — шагни в сторону. А в толпе она застревает в первом враге на пути: держи толпу между собой и стрелком',
  heron: 'Цапля бьёт клювом туда, куда ты идёшь: втянула шею — сверни или встань, а лучше держи между вами другого врага, он примет удар',
  noon: 'Полудница в гневе залетает вперёд и бьёт серпом: сверни, как только покраснеет полукруг. А лучше доскажи ей сказ про лён, и она станет косить за тебя',
  genie: 'Ладони джинна сходятся слева и справа: шагни вверх или вниз из красной полосы. А потри его лампу, и он станет служить тебе',
  volkodlak: 'Волкодлак припал к земле — сейчас прыгнет по следам, уйди вбок. Бить его без толку, пока нож в пне: добеги до пня, и нож сам найдёт волка',
  elk: 'Сохатый бросается по прямой: опустил рога — уходи вбок, пока полоса не замерла. Оружие в него само не целится, злят его удары по площади и шальные выстрелы',
  scarecrow: 'Пугало подбирается, пока ты к нему спиной. Не беги от него по прямой: уходи вбок, чтобы оно оставалось на виду, и оно замрёт',
  carpet: 'Шальной ковёр высаживает врагов у тебя на дороге: заметил красный узор на песке, сверни. А собьёшь ковёр в воздухе, прокатишься на нём сам',
  goose: 'Гуси догоняют того, кто от них бежит. Повернись и шагни прямо на них: они струсят и бросятся наутёк, сшибая твоих врагов',
  locust: 'Рой саранчи летит туда, куда ты бежишь: как только полоса на земле замерла, сверни с неё вбок. А лучше проредить саранчу, пока она зелёная',
  harvester: 'Серп Жницы летит по петле, что легла на землю: не стой на ней и не перебегай её, пока он летит. Внутри петли безопасно',
  mole: 'Слепыш бежит на звук твоих шагов, и он быстрее тебя: убегать бесполезно. Замри на миг, и он потеряет тебя. Уходи крадучись, едва наклонив стик: тихие шаги он слышит только вблизи',
  bellows: 'Пока Горнодув качает мехи, на пепле видно, где пройдёт струя: выйди за край веера или дальше струи. Рывок проносит сквозь огонь',
  firemoth: 'Огнёвка загорается от огня и вспыхивает рядом с тобой. Сбивай горящую издали, лучше в толпе: сбитая вспыхивает там, где упала',
  arbalist: 'Самострельщик бьёт болтом по красной линии: когда она замрёт, шагни вбок, а не назад. Убегая по линии, ты так и останешься под болтом',
  stove: 'Печь-погорелица тянет тебя к топке. Отходи назад и вбок, веди её тягу по толпе: съеденные враги вернутся караваями, а перекормленная печь лопнет',
  fireman: 'Костяной пожарный бьёт водой из шланга и сбивает с пути. Не убегай вдоль струи: зайди сбоку, наступи на шланг и постой, пока он не раздуется. Сойдёшь, и пожарного понесёт верхом на шланге по толпе',
  mummy: 'Мумия ловит тебя бинтом за ногу и пеленает, если стоять рядом или бежать к ней. Беги прочь: бинт натянется, она закрутится волчком по толпе и размотается до подштанников. А завернула по пояс, выручит рывок',
  ermine: 'Горностай-фигурист вырезает лёд кольцом вокруг тебя. Следи за точками, где ему ещё ехать: покраснели, значит, пора за прорезь. А налетишь на него самого, укатится кубарем, и кольцо останется недорезанным',
  cray: 'Рак-свистун сдувает толпу прямо на тебя. Беги к его горке, а не прочь: столкнёшь рака, и свистулька будет свистеть за тебя. Не успеваешь, так отойди в сторону, чтобы между тобой и горкой никого не было',
  lacer: 'Кружевница швыряет в тебя тех, кого держит на нитках. Красные круги бегут за тобой, пока куклы висят, и замирают, когда те прыгнут: тогда сверни. А пробежишь сквозь нитку, и она порвётся',
  lode: 'Железо летит к Железняку и от него только по красным полосам: одна всегда идёт через тебя, шагни с неё вбок. А если подобрать всё упавшее железо, гудеть ему будет не над чем',
  mime: 'Передразница повторяет твои шаги за светлой чертой: не наступай на черту и уходи вбок от осколков. Бегая вдоль черты, ты ведёшь её сквозь толпу, и о толпу она разобьётся',
  castle: 'Каменная тура едет только прямо, по клеткам, что легли на землю: сойди с них вбок. Когда она застрянет и накренится, бей',
  convict: 'Каторжник раскручивает ядро по красному кругу: отойди за круг или прижмись к нему вплотную, а когда он зашатается, бей',
  dusklord: 'Владыка замирает перед броском напролом: отойди вбок с его пути',
};
const hurtTip = k => HURT_TIP[k] || (!ENEMIES[k] ? ''
  : ENEMIES[k].ranged ? 'Выстрел летит туда, где ты стоял: вспыхнул огонёк в руке, шагни в сторону. Удар в этот миг взорвёт заклятье у него в руке'
  : ENEMIES[k].slam ? 'Страж бьёт по кругу вокруг себя: загорелся круг, выйди из него. Издали он швыряет глыбу: где темнеет круг, туда она и упадёт, не стой на месте. Ранен до трети, он в ярости и бьёт чаще' : '');
function hurtList(fell) {
  const by = game.hurtBy || {}, all = Object.entries(by).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
  if (!all.length) return '';
  const total = all.reduce((n, [, v]) => n + v, 0), last = fell && by[game.lastHurt] ? game.lastHurt : null;
  let top = all.slice(0, 4);
  if (last && !top.some(([k]) => k === last)) top = [...top.slice(0, 3), [last, by[last]]];
  const rows = top.map(([k, v]) => `<li${k === last ? ' class="kill"' : ''} title="${hurtName(k)} · ${fmtNum(v)} · ${Math.round(v / total * 100)}%"><i style="width:${(v / total * 100).toFixed(1)}%"></i><img src="${hurtPic(k)}" alt=""><span>${hurtName(k)}${k === last ? '<small>последний удар</small>' : ''}</span><b>${fmtNum(v)}</b><em>${Math.round(v / total * 100)}%</em></li>`).join('');
  const tip = all[0][1] / total >= HURT_TIP_SHARE ? hurtTip(all[0][0]) : '';
  const dodged = game.dodges || 0, shots = n => n % 10 === 1 && n % 100 !== 11 ? 'выстрела' : 'выстрелов';
  return `<p class="lbl">Раны · ${fmtNum(total)} здоровья${dodged ? ` · ушёл от ${fmtNum(dodged)} ${shots(dodged)}` : ''}</p>
    <ul class="dmg hurt">${rows}</ul>${tip ? `<p class="htip"><b>Совет</b>${tip}</p>` : ''}`;
}

// «Ход забега»: the hero's health through the run (the lowest of each stretch, so no wound hides between two
// samples), a dashed line where «на волоске» begins, day lighter than dusk, the guardians' fights as gold bands and
// the Lord's as violet ones; above it the guardian or the Lord where they came, a new weapon where one evolved and
// an ankh where the hero rose again. Pictures that would overlap are nudged along
const COURSE_STEPS = [1, 2, 3, 5, 10, 15, 30, 60];
function courseChart(g) {
  const pts = (g.trace || []).slice(), T = g.t, last = pts.length ? pts[pts.length - 1][0] : 0;
  if (T > last + 0.5) pts.push([T, Math.round(Math.max(0, Math.min(1, g.traceLow ?? 1)) * 100)]);   // the stretch the run ended in
  if (T < 30 || pts.length < 2) return '';
  const X = t => Math.max(0, Math.min(1000, t / T * 1000)).toFixed(1), P = t => Math.max(0, Math.min(100, t / T * 100));
  let line = '', prev = 0;
  for (const [t, v] of pts) { line += `${line ? 'L' : 'M'}${X(prev)},${100 - v}L${X(t)},${100 - v}`; prev = t; }
  const bands = [], marks = g.marks || [];
  let guard = null, lord = null;
  for (const [t, k] of marks) {
    if (k === 'boss') { if (guard !== null) bands.push(['guard', guard, t]); guard = t; }
    else if (k === 'down' && guard !== null) { bands.push(['guard', guard, t]); guard = null; }
    else if (k === 'lord') { if (lord !== null) bands.push(['lord', lord, t]); lord = t; }
    else if (k === 'lorddown' && lord !== null) { bands.push(['lord', lord, t]); lord = null; }
  }
  if (guard !== null) bands.push(['guard', guard, T]);
  if (lord !== null) bands.push(['lord', lord, T]);
  const dusk = CONFIG.late.from * 60, night = g.endless ? g.endlessFrom : 0;
  const rects = (dusk > 0 ? `<rect class="day" x="0" y="0" width="${X(Math.min(dusk, T))}" height="100"/>` : '')
    + (night && night < T ? `<rect class="night" x="${X(night)}" y="0" width="${(1000 - X(night)).toFixed(1)}" height="100"/>` : '')
    + bands.map(([c, a, b]) => `<rect class="${c}" x="${X(a)}" y="0" width="${Math.max(2, X(b) - X(a)).toFixed(1)}" height="100"/>`).join('');
  const pics = [];
  for (const [t, k, id] of marks) {
    const pic = k === 'boss' && ENEMIES[id] ? [beastPic(id, false, 32), ENEMIES[id].name + ' проснулся']
      : k === 'lord' ? [beastPic('dusklord', false, 32), 'Пришёл Владыка сумерек']
      : k === 'evo' && WEAPONS[id] ? [icon(WEAPONS[id].icon), 'Новое оружие: ' + WEAPONS[id].name]
      : k === 'revive' ? [icon('iAnkh'), 'Второе дыхание'] : null;
    if (pic) pics.push({ at: P(t), x: X(t), t, src: pic[0], title: pic[1] });
  }
  const GAP = 6;   // per cent of the width a picture needs
  for (let i = 0; i < pics.length; i++) pics[i].at = Math.min(100 - GAP / 2, Math.max(GAP / 2, i ? Math.max(pics[i].at, pics[i - 1].at + GAP) : pics[i].at));
  for (let i = pics.length - 2; i >= 0; i--) pics[i].at = Math.min(pics[i].at, pics[i + 1].at - GAP);   // pushed off the right edge: back the earlier ones up
  const step = COURSE_STEPS.find(m => T / 60 / m <= 5) || 60, ticks = [];
  for (let m = step; m * 60 < T * 0.86; m += step) ticks.push(m);   // the last one clear of the run's own time
  const brink = (1 - CONFIG.trace.brink) * 100;
  return `<p class="lbl">Ход забега${g.brinks ? ` · на волоске ${g.brinks} ${timesWord(g.brinks)}` : ''}</p>
    <div class="course"><div class="cpics">${pics.map(p => `<img src="${p.src}" alt="" title="${p.title} · ${fmt(p.t)}" style="left:${p.at.toFixed(2)}%">`).join('')}</div>
    <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${rects}
    <line class="brink" x1="0" x2="1000" y1="${brink}" y2="${brink}"/>${pics.map(p => `<line class="pin" x1="${p.x}" x2="${p.x}" y1="0" y2="100"/>`).join('')}
    <path class="hpa" d="${line}L1000,100L0,100Z"/><path class="hpl" d="${line}"/></svg>
    <div class="cticks"><span style="left:0">0</span>${ticks.map(m => `<span style="left:${P(m * 60).toFixed(2)}%">${m}:00</span>`).join('')}<span class="end">${Math.floor(T / 60)}:${String(Math.floor(T % 60)).padStart(2, '0')}</span></div></div>`;
}

function showPause() {
  persistRun();
  mode = 'pause';
  input.reset();
  sfx.pauseMusic(true);
  openPanel(`
    <div class="phead"><h2>Пауза</h2>
    <p class="sub">${fmt(game.t)} · уровень ${game.level} · побеждено ${game.kills}</p>
    ${game.challenges.length ? `<p class="sub chal">Испытания: ${game.challenges.map(id => CHALLENGES[id].name).join(', ')}</p>` : ''}
    ${game.omens.length ? `<p class="sub chal omens">Знамения: ${game.omens.map(id => OMENS[id].name).join(', ')}</p>` : ''}${aimPause()}</div>
    <div class="ptabs"><div class="seg three" role="tablist">
      <button role="tab" data-tab="dmg" aria-selected="${pauseTab === 'dmg'}">Урон</button>
      <button role="tab" data-tab="evo" aria-selected="${pauseTab === 'evo'}">Эволюции</button>
      <button role="tab" data-tab="hero" aria-selected="${pauseTab === 'hero'}">Герой</button>
    </div>
    <div id="pauseTab">${pauseTabHtml()}</div></div>
    <div class="pbtns"><button class="btn" id="resumeBtn">Продолжить</button>
    <div class="row2">
      <button class="btn ghost" id="soundBtn">${soundLabel()}</button>
      <button class="btn ghost" id="musicBtn">${musicLabel()}</button>
    </div>
    <div class="row2">
      <button class="btn ghost" id="endBtn">${game.endless ? 'Завершить ночь' : 'Завершить забег'}</button>
      <button class="btn ghost" id="quitBtn">Заново</button>
    </div></div>
  `, 'pause');
  $('resumeBtn').onclick = resume;
  bindAim(showPause);
  bindToggles();
  $('quitBtn').onclick = () => game.daily ? startDaily() : startGame();   // the same hero, map and challenges (or the same daily)
  // Завершить: the run ends here as if the hero had fallen (gold, records, the chronicle), but on the player's word.
  // A first tap only asks again, so a stray finger cannot throw a long night away
  let sure = 0;
  $('endBtn').onclick = () => {
    if (performance.now() - sure < 3000) { endRunNow(); return; }
    sure = performance.now(); sfx.play('gem');
    $('endBtn').textContent = 'Точно?'; $('endBtn').classList.add('warn');
    setTimeout(() => { const b = $('endBtn'); if (b && performance.now() - sure >= 2900) { b.textContent = game.endless ? 'Завершить ночь' : 'Завершить забег'; b.classList.remove('warn'); } }, 3000);
  };
  document.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
    pauseTab = b.dataset.tab; sfx.play('gem');
    document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    $('pauseTab').innerHTML = pauseTabHtml();
  });
}
let pauseTab = 'dmg';
const pauseTabHtml = () => pauseTab === 'hero' ? heroStats() : pauseTab === 'evo' ? evoList() : damageList();
// Эволюции: each weapon in hand with what it still lacks to be reborn: its top level, and the item from its recipe (lit
// once in the bag, with a word when the item slots are full); what it turns into stays dark until made once. A weapon
// with both waits for the next chest. Above, how many weapon and item slots are taken
function evoList() {
  const known = evolutionsKnown(meta), wMax = chMod(game, 'weapons', CONFIG.maxWeapons, Math.min);
  const pMax = CONFIG.maxPassives + chMod(game, 'passives', 0, (x, v) => x + v);
  const pCount = Object.keys(game.passives).filter(id => !PASSIVES[id].free).length;
  const arms = armsOf(game), rows = arms.map(w => {
    const W = WEAPONS[w.id];
    if (W.evolved) return `<li class="ok"><img src="${icon(W.icon)}" alt=""><span><b>${W.name}</b><i>Уже переродилось</i></span></li>`;
    const evId = Object.keys(WEAPONS_EVOLVED).find(k => WEAPONS_EVOLVED[k].from === w.id), E = WEAPONS_EVOLVED[evId];
    if (!E) return `<li><img src="${icon(W.icon)}" alt=""><span><b>${W.name}</b><i>Не перерождается</i></span></li>`;
    const P = PASSIVES[E.needs], maxed = w.level >= W.max, has = !!game.passives[E.needs], ready = maxed && has;
    const lacks = [!maxed && `уровень ${w.level} из ${W.max}`, !has && `нужен «${P.name}»${pCount >= pMax && !P.free ? ', но места под предметы нет' : ''}`].filter(Boolean);
    return `<li class="${ready ? 'ok' : ''}"><img src="${icon(W.icon)}" alt=""><span><b>${W.name}</b><i>${ready ? 'Готово: переродится в ближайшем сундуке' : lacks.join(' · ')}</i></span>`
      + `<img class="${has ? '' : 'off'}" src="${icon(P.icon)}" alt="${P.name}" title="${P.name}"><em>→</em>`
      + `<img src="${armPic(evId, !known.includes(evId), 2)}" alt="${known.includes(evId) ? E.name : '???'}" title="${known.includes(evId) ? E.name : '???'}"></li>`;
  }).join('');
  return `<p class="lbl">Оружие ${arms.length} из ${wMax} · предметы ${pCount} из ${pMax}</p><ul class="evo">${rows}</ul>`;
}
// what the hero's stats add up to right now: shrine, hero, items and challenges together
// what an item card changes for this hero, as the pause «Герой» tab counts it: «Скорость −12% → −2%» for the warden.
// The after side runs the sim's own recalcStats on a copy with the item one level up, so hero, shrine, omen and challenge
// bonuses and the caps all count. The feather (dash) has no single number and shows none. `swap`: the item's own text only
// restates the number, so from its second level the card shows just the line, which keeps four cards on a small phone short
const statPct = v => Math.abs(v) < 0.005 ? '0%' : (v > 0 ? '+' : '−') + Math.round(Math.abs(v) * 100) + '%';
const CARD_STAT = {
  might: ['Урон', st => statPct(st.might * (game.dusk ? 1 + st.duskMight : 1) - 1), 'swap'],
  speed: ['Скорость', st => statPct(st.speed - 1), 'swap'],
  cd: ['Перезарядка', st => statPct(st.cd - 1), 'swap'],
  maxHp: ['Здоровье', st => String(st.maxHp)],
  magnet: ['Сбор', st => statPct(st.magnet - 1), 'swap'],
  regen: ['Лечение', st => st.regen > 0.005 ? `+${st.regen.toFixed(1)}/с` : '0', 'swap'],
  armor: ['Броня', st => String(st.armor), 'swap'],
  area: ['Размер атак', st => statPct(st.area - 1), 'swap'],
  amount: ['Снаряды', st => '+' + st.amount],
  crit: ['Крит', st => Math.round(st.crit * 100) + '%', 'swap'],
  dur: ['Длительность', st => statPct(st.dur - 1)],
  luck: ['Удача', st => Math.min(100, Math.round(st.luck * 100)) + '%'],
  grace: ['Передышка', st => (CONFIG.hero.iframes + st.grace).toFixed(1).replace('.', ',') + ' с'],   // Медный колокольчик: unhurtable after a wound
  revenge: ['Возмездие', st => revengeText(st), 'swap'],   // Медальон возмездия: what each wound strikes back with
  shell: ['Отскок', st => shellText(st), 'swap'],   // Перламутровая раковина: the chance a shot glances off
  plantain: ['Заживает', st => leafText(st), 'swap'],
  beads: ['Бусин на нитке', st => beadText(st), 'swap'],   // Стеклянные бусы
  yawn: ['Заснёт', st => yawnText(st), 'swap'],   // Сон-трава: how many one yawn can put to sleep, how often
  rod: ['Рыбалка', st => rodText(st), 'swap'],   // Удочка: how often, how many hooks
  sea: ['Море', st => seaText(st), 'swap'],   // Море в бутылке: how often, for how long they stand
  uzda: ['Верхом', st => uzdaText(st), 'swap'],   // Уздечка: for how long, how often
  zhmur: ['Водит', st => zhmurText(st), 'swap'],   // Платок для жмурок: for how long, how often
  apple: ['Молодеет', st => appleText(st), 'swap'],   // Молодильное яблоко: how many become children, how often
  pyatak: ['Откуп', st => pytText(st), 'swap'],   // Неразменный пятак: how often it can buy off a wound, how many heads it rings on
  mitten: ['Вмещает', st => mitText(st), 'swap'],   // Рукавичка: how many it holds, how often
  clew: ['Нить', st => clewText(st), 'swap'],   // Клубок-путеводник: how long a thread, how often
  comb: ['Лес', st => combText(st), 'swap'],   // Гребень Яги: how wide a wood, how often
  vanka: ['Оплеуха', st => vankaText(st), 'swap'],   // Ванька-встанька: how hard he strikes back at a full lean
  yoke: ['Ведро', st => yokeText(st), 'swap'],   // Коромысло: crystals to a pail
  hat: ['Шапка', st => hatText(st), 'swap'],   // Шапка-невидимка: how long she hides him, how often
  cuckoo: ['Кукушка', st => cuckText(st), 'swap'],   // Часы с кукушкой: calls an hour, and how often
  horn: ['Рог', st => hornText(st), 'swap'],   // Охотничий рог: how many foes of one streak sound it   // Подорожник: the share of each wound that mends back
  veil: ['Туман', st => veilText(st), 'swap'],   // Туманная вуаль: how much slower shots fly in the mist
  shove: ['Толчок', st => statPct(CONFIG.hero.paw.kb * st.shove), 'swap'],   // Медвежья лапа: how much harder blows throw foes
  mark: ['Метка', st => markText(st), 'swap'],   // Знак ловчего: how much harder the marked foe is struck
  sage: ['Кристалл ×2', st => Math.round(st.sage * 100) + '%', 'swap'],   // Чаша мудреца: the chance a crystal counts twice
  ignite: ['Поджог', st => Math.round(st.ignite * 100) + '%', 'swap'],   // Огниво: the chance a blow sets the foe alight
  evade: ['Уворот', st => Math.round(st.evade * 100) + '%', 'swap'],
  weasel: ['Ласка', st => weaselText(st), 'swap'],   // Свисток ласки: how often the weasel runs off for gems
  stasis: ['Застывший миг', st => stasisText(st), 'swap'],   // Застывший миг: how long the foes stand still, how often
  trap: ['Капкан', st => trapText(st), 'swap'],   // Волчий капкан: how hard a trap bites and how long it holds
  spill: ['Искра', st => Math.round(st.spill * 100) + '%', 'swap'],   // Искра в склянке: the share of a felling blow's leftover that leaps on
  temper: ['Насквозь', st => Math.round(st.temper * 100) + '%', 'swap'],   // Калёный наконечник: the chance a stopped shot flies on
  dread: ['Испуг', st => Math.round(st.dread * 100) + '%', 'swap'],   // Страшная личина: the chance a foe right up close takes fright   // Лисий хвост: the chance a foe's blow misses
};
function beadText(st) { const C = CONFIG.hero.beads, n = st.beads; return n ? String(C.n + C.nPer * (n - 1)) : '0'; }   // Стеклянные бусы
function yawnText(st) { const K = CONFIG.hero.yawn, n = st.yawn; return n ? 'до ' + (K.most + K.mostPer * (n - 1)) + ' врагов раз в ' + (K.every + K.everyPer * (n - 1)) + ' с' : '0'; }   // Сон-трава
function rodText(st) { const K = CONFIG.hero.rod, n = st.rod, v = x => String(Math.round(x * 10) / 10).replace('.', ','), c = K.hooks + Math.floor((n - 1) / 2); return n ? 'раз в ' + v(K.every + K.everyPer * (n - 1)) + ' с, ' + c + ' крючка' : 'нет'; }   // Удочка
function seaText(st) { const K = CONFIG.hero.sea, n = st.sea, v = x => String(Math.round(x * 10) / 10).replace('.', ','); return n ? 'раз в ' + v(K.every + K.everyPer * (n - 1)) + ' с, фигуры ' + v(K.hold + K.holdPer * (n - 1)) + ' с' : 'нет'; }   // Море в бутылке
function uzdaText(st) { const K = CONFIG.hero.uzda, n = st.uzda, v = x => String(Math.round(x * 10) / 10).replace('.', ','); return n ? v(K.time + K.timePer * (n - 1)) + ' с раз в ' + v(K.every + K.everyPer * (n - 1)) + ' с' : 'нет'; }   // Уздечка
function zhmurText(st) { const K = CONFIG.hero.zhmur, n = st.zhmur, v = x => String(Math.round(x * 10) / 10).replace('.', ','); return n ? v(K.time + K.timePer * (n - 1)) + ' с раз в ' + v(K.every + K.everyPer * (n - 1)) + ' с' : 'нет'; }   // Платок для жмурок
function appleText(st) { const K = CONFIG.hero.apple, n = st.apple; return n ? 'до ' + (K.most + K.mostPer * (n - 1)) + ' врагов раз в ' + String(Math.round((K.every + K.everyPer * (n - 1)) * 10) / 10).replace('.', ',') + ' с' : 'нет'; }   // Молодильное яблоко
function pytText(st) { const K = CONFIG.hero.pyatak, n = st.pyatak; return n ? 'раз в ' + String(Math.round((K.every + K.everyPer * (n - 1)) * 10) / 10).replace('.', ',') + ' с, до ' + (K.hops + K.hopsPer * (n - 1)) + ' голов' : 'нет'; }   // Неразменный пятак
function mitText(st) { const K = CONFIG.hero.mitten, n = st.mitten; return n ? (K.room + K.roomPer * (n - 1)) + ' врагов раз в ' + (K.every + K.everyPer * (n - 1)) + ' с' : '0'; }   // Рукавичка
function clewText(st) { const K = CONFIG.hero.clew, n = st.clew; return n ? (K.len + K.lenPer * (n - 1)) + ' шагов раз в ' + String(Math.round((K.every + K.everyPer * (n - 1)) * 10) / 10).replace('.', ',') + ' с' : '0'; }   // Клубок-путеводник
function combText(st) { const K = CONFIG.hero.comb, n = st.comb; return n ? 'на ' + String(Math.round((K.stand + K.standPer * (n - 1)) * st.dur * 10) / 10).replace('.', ',') + ' с раз в ' + String(Math.round((K.every + K.everyPer * (n - 1)) * 10) / 10).replace('.', ',') + ' с' : '0'; }   // Гребень Яги
function vankaText(st) { const C = CONFIG.hero.vanka, n = st.vanka; return n ? C.dmg + C.dmgPer * (n - 1) + ' урона' : '0'; }   // Ванька-встанька
function yokeText(st) { const C = CONFIG.hero.yoke, n = st.yoke, k = C.need + C.needPer * (n - 1); return n ? k + ' ' + (k === 1 ? 'кристалл' : 'кристаллов') : '0'; }   // Коромысло
function hatText(st) { const C = CONFIG.hero.hat, n = st.hat; return n ? String(C.dur + C.durPer * (n - 1)).replace('.', ',') + ' с раз в ' + (C.rest + C.restPer * (n - 1)) + ' с' : '0'; }   // Шапка-невидимка
function cuckText(st) { const n = st.cuckoo; return n ? n + (n > 1 && n < 5 ? ' раза' : ' раз') + ' за ' + CONFIG.hero.cuckoo.every + ' с' : '0'; }   // Часы с кукушкой
function hornText(st) { const H = CONFIG.hero.horn; return st.horn ? 'за ' + Math.max(1, H.need + H.needPer * (st.horn - 1)) + ' подряд' : '0'; }   // Охотничий рог
function leafText(st) { const C = CONFIG.hero.plantain; return st.plantain ? Math.round((C.share + C.sharePer * (st.plantain - 1)) * 100) + '%' : '0'; }   // Подорожник
function veilText(st) { const V = CONFIG.hero.veil; return st.veil ? '−' + Math.round((V.slow + V.slowPer * st.veil) * 100) + '%' : '0'; }   // Туманная вуаль
function shellText(st) { const S = CONFIG.hero.shell; return st.shell ? Math.round((S.chance + S.chancePer * st.shell) * 100) + '%' : '0'; }
function markText(st) { return st.mark ? '+' + Math.round((CONFIG.hero.mark.dmg + CONFIG.hero.mark.dmgPer * st.mark) * 100) + '%' : '0'; }
// Медальон возмездия, as cards and the «Герой» tab show it: the damage each wound strikes back with (with might). The
// ring's reach stays out: «32 на 48» did not fit the tab's row on a 390-px phone
function trapText(st) { const T = CONFIG.hero.trap, n = st.trap; return n ? Math.round((T.dmg + T.dmgPer * (n - 1)) * st.might) + ' · ' + String(+(T.hold + T.holdPer * (n - 1)).toFixed(1)).replace('.', ',') + ' с' : '0'; }   // Волчий капкан: its bite and its hold
function stasisText(st) { const C = CONFIG.hero.stasis; return st.stasis ? String(+(C.dur + C.durPer * (st.stasis - 1)).toFixed(2)).replace('.', ',') + ' с раз в ' + Math.round(C.every + C.everyPer * (st.stasis - 1)) + ' с' : '0'; }   // Застывший миг
function weaselText(st) { const W = CONFIG.hero.weasel; return st.weasel ? 'раз в ' + String(+(W.every + W.everyPer * (st.weasel - 1)).toFixed(1)).replace('.', ',') + ' с' : '0'; }   // Свисток ласки
function revengeText(st) { return st.revenge ? String(Math.round(CONFIG.hero.revenge.dmg * st.revenge * st.might)) : '0'; }
function statLine(c, text) {
  const row = c.kind === 'passive' && PASSIVES[c.id] && CARD_STAT[PASSIVES[c.id].stat], plain = `<span class="ctext">${text}</span>`;
  if (!row) return plain;
  const t = { ...game, passives: { ...game.passives, [c.id]: c.level }, hero: { ...game.hero } };
  recalcStats(t);
  const a = row[1](game.stats), b = row[1](t.stats);
  if (a === b) return plain;
  const line = `${row[0]} ${a} → <b>${b}</b>`;
  return row[2] && c.level > 1 ? `<span class="ctext cnow">${line}</span>` : `${plain}<span class="cnow">${line}</span>`;
}

// what a weapon card's next level changes, in the weapon's own numbers (before the hero's might, cooldown and area):
// «Урон 15 → 20», «Перезарядка 1 → 0,8 с», «Круг 33 → 39», so «Круг шире» and «Жжёт чаще» say by how much. When the
// numbers say all the level does, they stand in place of its text, so the cards grow no taller; a level that does more
// than its numbers (the holy flame's lashing tongue, the hammer's blow behind) keeps its text with the numbers under it.
// Counts include Зеркало-двойник and the dancer's extra blade, as the weapon really gets them. A new weapon and an
// evolution show none. Labels by weapon, then the shared ones; '' or no label leaves a number out
const W_NUM = { count: 'Количество', dmg: 'Урон', cd: 'Перезарядка', pierce: 'Пробивает', radius: 'Радиус',
  splash: 'Взрыв', slow: 'Замедляет на', size: 'Размер', life: 'Длится', range: 'Дальность', r: 'Радиус', bounces: 'Отскоки', kb: 'Отбрасывание' };
const W_NUM_BY = {
  bolt: { count: 'Стрелы' }, orbit: { count: 'Клинки' }, aura: { radius: 'Круг', tick: 'Жжёт раз в' }, lightning: { count: 'Молнии' },
  axe: { count: 'Топоры' }, spear: { count: 'Копья' }, thorns: { count: 'Заросли', radius: 'Заросль шириной', life: 'Растут' },
  sickle: { count: 'Серпы' }, hammer: { count: '', radius: 'Круг удара' }, spirit: { count: 'Волки', cd: 'Кусает раз в', range: 'Бегает на' },
  rune: { count: 'Руны', radius: 'Взрыв', cd: 'Чертит раз в' }, prism: { count: 'Лучи', len: 'Длина луча', width: 'Ширина луча' },
  idol: { count: 'Идолы', rate: 'Мечет раз в', life: 'Стоит' }, stride: { tick: 'Жалит раз в', life: 'Горят', r: 'Тропа шириной' },
  sling: { count: 'Камни' }, gust: { r: 'Кольцо', cd: 'Порыв раз в' },
  well: { count: 'Омуты', burst: 'Взрыв', r: 'Омут шириной', cd: 'Открывается раз в', dmg: 'Жало' },
  flail: { count: 'Шары', len: 'Цепь', spin: '' },
  vine: { count: 'Побеги', sip: 'Лечит за глоток', tick: 'Пьёт раз в', snap: '' },
  disc: { count: 'Диски', life: 'Летает' },
  bees: { count: 'Пчёлы', cd: 'Бросается раз в', range: 'Летает на' },
  spores: { count: 'Облака', cd: 'Пыхает раз в', stacks: 'Слоёв яда', tox: 'Яд за слой', dmg: 'Облако' },
  souls: { count: 'Огоньки', cap: 'Душ в залпе', cd: 'Залп раз в', dmg: 'Огонёк', reach: '', range: '', speed: '' },
  thread: { count: 'Колышки', twang: 'Звенит раз в', span: 'Нить длиной', life: 'Стоят', range: '', kb: '', slow: '' },
  raven: { count: 'Вороны', cd: 'Бросается раз в', execute: 'Добивает раненых до', speed: '', range: '' },
  kite: { count: 'Змеи', len: 'Нитка длиной', rehit: 'Режет врага раз в', kb: '' },
  stakes: { count: 'Колья', cd: 'Встаёт раз в', wear: 'Выдерживает ударов', rise: '', rehit: 'Ранит врага раз в', life: 'Стоит', reach: '', back: '', gap: '', kb: '' },
  bubble: { count: 'Пузыри', cd: 'Пузыри раз в', hold: 'Держит', splash: 'Брызги шириной' },
  lasso: { count: 'Арканы', cd: 'Бросок раз в', toss: 'Бросает на', r: 'Круг', reach: '', big: '', pull: '', air: '', flat: '', spl: '', daze: '' },
  crown: { count: 'Осколков с кристалла', range: 'Летит на', gap: '', queue: '', spread: '', speed: '', home: '' },
  pipe: { count: 'Зачарует', cd: 'Играет раз в', spell: 'Чары держатся', rate: 'Кусает раз в', range: 'Слышно на', big: '', seek: '', rush: '', spread: '', cap: '' },
  tumble: { count: 'Кусты', life: 'Катится', gain: 'За каждого сбитого', grow: '', cap: '', drag: '', seek: '', turn: '', speed: '', r: '', burst: '', burstPer: '', spray: '', kb: '',
    split: '', splitMin: '', splitA: '', splitR: '', splitLife: '' },
  auger: { count: 'Буравы', ramp: 'Раскрутка за секунду', top: 'Раскрутка до', life: 'Летает', through: 'Прошивает на', speed: '', range: '', seek: '', tick: '', hold: '',
    burst: '', thru: '', carry: '', r: '', stay: '' },
  doll: { count: 'Видов за раз', twice: 'Булавок вслед', hold: 'Держит на нитях', gap: '' },
  hare: { count: 'Зайчики', cd: 'Скачет раз в', range: 'Скачет на', r: 'Пятно', kb: '', cross: '', glow: 'Земля пылает', tick: '', after: '' },
  needle: { count: 'Иглы', cd: 'Шьёт раз в', stitch: 'Врагов на нитку', pull: 'За каждого на нитке', range: '', reach: '', speed: '', hide: 'Теряют тебя на' },
  paper: { dmg: 'Урон', cd: 'Отдых', count: 'Листов', wide: 'Размах', hold: 'Враг бумажный', doves: 'Голубок бьёт врагов', boats: '' },
  pan: { dmg: 'Урон', cd: 'Отдых', count: 'Блинов в стопке', wide: 'Ширина блина', hold: 'Бредут вслепую', hops: 'Прыжков кома', eat: 'Здоровья за стопку', sun: '' },
  oxo: { dmg: 'Урон крестика', line: 'Урон черты', cd: 'Партия раз в', count: 'Черт за победу', cell: 'Клетка', life: 'Поле держится', think: 'Соперник думает', grip: 'Нолик держит', reach: 'Длина черты', fell: '', blind: '', huge: '' },
  resheto: { dmg: 'Урон взмаха', cd: 'Летит раз в', count: 'Решёт', r: 'Ширина решета', cap: 'Врагов в решете', hold: 'Висит', beat: '', wag: 'Рывков за раз', mesh: '', cast: 'Урон броска', wonder: '', snack: '' },
  skalka: { dmg: 'Урон скалки', cd: 'Катится через', count: 'Скалок', half: 'Длина скалки', len: 'Катится на', speed: '', cap: 'Врагов в рулете', flat: '', cast: 'Урон рулета', heavy: '', kb: '', slice: '', fill: '' },
  uhvat: { dmg: 'Урон тарана', cd: 'Цепляет через', count: 'Врагов на ухвате', grab: '', hold: '', cast: 'Урон броска', heavy: '', fling: '', r: 'Бросок бьёт на', kb: '', oven: '' },
  bow: { dmg: 'Урон стрелы', cd: 'Тетива натянется за', count: 'Стрел', len: 'Стрела летит на', wide: '', kb: '', home: '' },
  gorodki: { dmg: 'Урон рюхи', cd: 'Новая фигура через', count: 'Рюх в фигуре', figs: '', bat: 'Урон биты', fly: 'Рюхи летят на', kb: '', home: '' },
  domino: { count: 'Плит в ряду', cd: 'Новый ряд через', gap: '', len: 'Плита достаёт на', wide: 'В ширину', puff: '', dust: '', beat: '', ring: '', crush: '', boom: '', kb: '', both: '', slip: 'Лежат', share: '' },
  kubar: { count: 'Кубари', cd: 'Новый через', spin: 'Вертится', r: 'Размер', reach: 'Кнут достаёт на', speed: '', grow: 'За каждый удар кнутом', most: '', kb: '', beat: '', grind: '', crack: '', drift: '', lull: 'Манит с', pull: '', wake: 'Будится взрывом на' },
  poloz: { count: 'Змеев', cd: 'Выползает раз в', reach: 'Ищет толпу на', r: 'Кольцо', speed: '', squeeze: 'Сжимает раз', beat: '', each: 'За каждого в кольце', crowd: '', graze: '', grow: '', cap: 'Растёт на', thin: '', charm: '', burst: 'Чешуя летит на', scale: '' },
  luchina: { count: 'Теней', cd: 'Вспыхивает раз в', reach: 'Светит на', len: 'Длина тени', bites: 'Кусают раз', beat: '', own: '', grip: '', walk: 'Тени бегут', turn: '', pull: '' },
  gusli: { count: 'Пляшут сразу', cd: 'Играют раз в', most: 'Хоровод до', beats: 'Тактов', range: 'Слышно на', beat: '', rise: '', r: '', spl: '', hop: '', fin: '', daze: '', smoke: 'Дым стоит', reek: '', choke: 'Дым душит на', tick: '' },
  broom: { count: 'Помела', cd: 'Метёт раз в', range: 'Метёт на', heap: 'За каждого в куче', arc: '', dur: '', cap: '', big: '', r: '', kb: '', clean: '', mendAt: '', mend: 'Куча лечит на' },
};
const W_SEC = new Set(['cd', 'tick', 'rate', 'life', 'slow', 'twang', 'rehit', 'hold', 'spell', 'glow', 'hide', 'smoke', 'spin']);
const W_PCT = new Set(['execute']);   // Чёрный ворон: «Добивает раненых до 15 → 22%»
const wNum = (k, v, unit) => k === 'size' ? '×' + String(+v.toFixed(2)).replace('.', ',') : String(+v.toFixed(W_SEC.has(k) ? 2 : 1)).replace('.', ',') + (unit && W_SEC.has(k) ? ' с' : unit && W_PCT.has(k) ? '%' : '');   // «1 → 0,8 с»
const wLabel = (id, k) => { const own = W_NUM_BY[id] || {}; return k in own ? own[k] : W_NUM[k]; };
function weaponLine(c) {
  const def = c.kind === 'weapon' && WEAPONS[c.id];
  if (!def || !def.levels || c.level < 2 || !def.levels[c.level - 2]) return null;
  const ex = extraCount(game, c.id), a = weaponStats(c.id, c.level - 1, ex), b = weaponStats(c.id, c.level, ex), keys = Object.keys(def.levels[c.level - 2].mod);
  const parts = keys.filter(k => wLabel(c.id, k) && a[k] !== b[k]).map(k => `${wLabel(c.id, k)} ${wNum(k, a[k])} → <b>${wNum(k, b[k], true)}</b>`);
  if (!parts.length) return null;
  const all = parts.length === keys.length;
  return { swap: all, html: `<span class="${all ? 'ctext ' : ''}cnow wnum">${parts.join(' · ')}</span>` };
}

function heroStats() {
  const g = game, st = g.stats;
  const pct = v => Math.abs(v) < 0.005 ? '—' : (v > 0 ? '+' : '−') + Math.round(Math.abs(v) * 100) + '%';
  const might = st.might * (g.dusk ? 1 + st.duskMight : 1) - 1, gm = runGoldMul(g);
  const rows = [
    ['iHeart', 'Здоровье', `${Math.ceil(g.hero.hp)}/${g.hero.maxHp}`, 0],
    ['iMight', 'Урон', pct(might), might],
    ['iTome', 'Перезарядка', pct(st.cd - 1), 1 - st.cd],
    ['iHaste', 'Скорость', pct(st.speed - 1), st.speed - 1],
    ['iArea', 'Размер атак', pct(st.area - 1), st.area - 1],
    ['iMagnet', 'Сбор', pct(st.magnet - 1), st.magnet - 1],
    ['iRegen', 'Лечение', st.regen > 0.005 ? `+${st.regen.toFixed(1)}/с` : '—', st.regen],
    ['iArmor', 'Броня', st.armor ? String(st.armor) : '—', st.armor],
    ...(st.grace ? [['iBell', 'Передышка', (CONFIG.hero.iframes + st.grace).toFixed(1).replace('.', ',') + ' с', st.grace]] : []),
    ...(st.revenge ? [['iRevenge', 'Возмездие', revengeText(st), st.revenge]] : []),
    ...(st.shell ? [['iShell', 'Отскок', shellText(st), st.shell]] : []),
    ...(st.plantain ? [['iPlantain', 'Заживает', leafText(st), st.plantain]] : []),
    ...(st.beads ? [['iBeads', 'Упали на бусинах', String(g.beadFell), st.beads]] : []),
    ...(st.rod ? [['iRod', 'Вытянул рыб, сварил ухи', `${g.rodFish}, ${g.rodSoups}`, st.rod]] : []),
    ...(st.sea ? [['iSea', 'Промокло, расколдовано фигур', `${g.seaWet}, ${g.seaHits}`, st.sea]] : []),
    ...(st.uzda ? [['iUzda', 'Разных скакунов, потоптано и отлягано', `${(g.uzdWho || []).length}, ${g.uzdTrod + g.uzdHits}`, st.uzda]] : []),
    ...(st.zhmur ? [['iZhmur', 'Поймано в жмурки, игр выиграно', `${g.zhmCaught}, ${g.zhmWon}`, st.zhmur]] : []),
    ...(st.apple ? [['iApple', 'Осалил малышей, всех разом', `${g.molTags}, ${g.molAll}`, st.apple]] : []),
    ...(st.pyatak ? [['iPyatak', 'Пятак: откупил, вернул здоровья', `${g.pytN}, ${Math.round(g.pytMend)}`, st.pyatak]] : []),
    ...(st.mitten ? [['iMitten', 'Рукавичка: надета, лопнула', `${g.mitPuts}, ${g.mitBursts}`, st.mitten]] : []),
    ...(st.clew ? [['iClew', 'Клубок: смотан, сшиб', `${g.clewFull}, ${g.clewHit}`, st.clew]] : []),
    ...(st.comb ? [['iComb', 'Увязло в лесу', String(g.combHeld), st.comb], ...(g.combEat ? [['iComb', 'Съедено земляники', String(g.combEat), st.comb]] : [])] : []),
    ...(st.yawn ? [['iYawn', 'Зевнули и уснули', String(g.yawnF), st.yawn], ...(g.dreams ? [['iYawn', 'Раны оказались сном', String(g.dreams), st.yawn]] : [])] : []),
    ...(st.vanka ? [['iVanka', 'Оплеух от Ваньки', String(g.vankaHits), st.vanka]] : []),
    ...(st.yoke ? [['iYoke', 'Вёдра', `${g.yokeA} и ${g.yokeB} из ${yokeNeed(g)}`, st.yoke]] : []),
    ...(st.hat ? [['iHat', 'Шапка прячет', hatText(st), st.hat]] : []),
    ...(st.cuckoo ? [['iCuckoo', 'Кукушка кукует', cuckText(st), st.cuckoo]] : []),
    ...(st.horn ? [['iHorn', 'Рог трубит', hornText(st), st.horn]] : []),
    ...(st.veil ? [['iVeil', 'Туман', veilText(st), st.veil]] : []),
    ...(st.shove ? [['iPaw', 'Толчок', '+' + Math.round(CONFIG.hero.paw.kb * st.shove * 100) + '%', st.shove]] : []),
    ...(st.dashMore ? [['iDash2', 'Рывки', `${1 + st.dashMore} подряд`, st.dashMore]] : []),
    ...(st.forge ? [['iForge', 'Кузня', `+${st.forge} ур.`, st.forge]] : []),
    ...(st.kit ? [['iPack', 'Мешок', st.kit > 1 ? `${st.kit} предмета` : '1 предмет', st.kit]] : []),
    ...(st.feather ? [['iFeather', 'Рывок рассекает', String(Math.round(CONFIG.dash.feather.cut * st.feather * st.might)), st.feather]] : []),
    ...(st.mark ? [['iMark', 'Метка', markText(st), st.mark]] : []),
    ['iStarfall', 'Крит', st.crit > 0.005 ? Math.round(st.crit * 100) + '%' : '—', st.crit],
    ...(st.ignite ? [['iFlint', 'Поджог', Math.round(st.ignite * 100) + '%', st.ignite]] : []),
    ...(st.evade ? [['iFoxtail', 'Уворот', Math.round(st.evade * 100) + '%', st.evade]] : []),
    ...(st.temper ? [['iTemper', 'Насквозь', Math.round(st.temper * 100) + '%', st.temper]] : []),
    ...(st.spill ? [['iSpill', 'Искра', Math.round(st.spill * 100) + '%', st.spill]] : []),
    ...(st.trap ? [['iTrap', 'Капкан', trapText(st), st.trap]] : []),
    ...(st.weasel ? [['iWhistle', 'Ласка', weaselText(st), st.weasel]] : []),
    ...(st.stasis ? [['iStasis', 'Застывший миг', stasisText(st), st.stasis]] : []),
    ...(st.dread ? [['iDread', 'Испуг', Math.round(st.dread * 100) + '%', st.dread]] : []),
    ...(st.amount ? [['iMirror', 'Снаряды', '+' + st.amount, st.amount]] : []),
    ...(st.petMight ? [['iSpirit', 'Укус волков', pct(st.petMight), st.petMight]] : []),
    ...(st.bigMight ? [['iHammer', 'По крупным', pct(st.bigMight), st.bigMight]] : []),
    ...(st.runeLure ? [['iRune', 'Зов рун', pct(st.runeLure), st.runeLure]] : []),
    ...(st.runeMight ? [['iSigil', 'Сила рун', pct(st.runeMight), st.runeMight]] : []),
    ...(st.bladeCount ? [['iOrbit', 'Клинки', '+' + st.bladeCount, st.bladeCount]] : []),
    ...(st.bladeSwing ? [['iMaelstrom', 'Взмах', '×' + (1 + st.bladeSwing), st.bladeSwing]] : []),
    ...(st.zapChain ? [['iZap', 'Цепь молний', '+' + st.zapChain, st.zapChain]] : []),
    ...(st.zapArc ? [['iWrath', 'Сила цепи', Math.round(Math.min(1, 0.7 + st.zapArc) * 100) + '%', st.zapArc]] : []),
    ...(st.beamLen ? [['iPrism', 'Длина луча', pct(st.beamLen), st.beamLen]] : []),
    ...(st.beamFork ? [['iRainbow', 'Раскол луча', '×3', st.beamFork]] : []),
    ...(st.idolLure ? [['iIdol', 'Зов идолов', 'да', st.idolLure]] : []),
    ...(st.idolLife ? [['iCircle', 'Идолы стоят', pct(st.idolLife), st.idolLife]] : []),
    ...(st.trailLife ? [['iStride', 'Тропа горит', pct(st.trailLife), st.trailLife]] : []),
    ...(st.gustGather ? [['iGust', 'Сбор ветром', 'да', st.gustGather]] : []),
    ...(st.gustBack ? [['iStormEye', 'Ответный ветер', String(st.gustBack), st.gustBack]] : []),
    ...(st.wellHeal ? [['iWell', 'Лечит взрыв', '+' + String(st.wellHeal).replace('.', ','), st.wellHeal]] : []),
    ...(st.wellSlow ? [['iAbyss', 'Вязнут', String(st.wellSlow).replace('.', ',') + ' с', st.wellSlow]] : []),
    ...(st.flailRun ? [['iFlail', 'Разгон кистеня', '×' + (1 + st.flailRun), st.flailRun]] : []),
    ...(st.flailLen ? [['iChainWrath', 'Цепь', '+' + st.flailLen, st.flailLen]] : []),
    ...(st.vineSip ? [['iVine', 'Глоток лозы', '+' + Math.round(st.vineSip * 100) + '%', st.vineSip]] : []),
    ...(st.vineJump ? [['iGorge', 'Перескок лозы', 'да', st.vineJump]] : []),
    ...(st.beeCount ? [['iBees', 'Пчёлы', '+' + st.beeCount, st.beeCount]] : []),
    ...(st.beeHop ? [['iHive', 'Перелёт пчелы', '+' + st.beeHop, st.beeHop]] : []),
    ...(st.sporeStacks ? [['iSpores', 'Слои яда', '+' + st.sporeStacks, st.sporeStacks]] : []),
    ...(st.sporeReach ? [['iMycel', 'Облако спор', pct(st.sporeReach), st.sporeReach]] : []),
    ...(st.soulCap ? [['iSouls', 'Души в фонаре', '+' + st.soulCap, st.soulCap]] : []),
    ...(st.soulPierce ? [['iSoulfire', 'Пробой огонька', '+' + st.soulPierce, st.soulPierce]] : []),
    ...(st.ravenCut ? [['iRaven', 'Добивание', '+' + st.ravenCut + '%', st.ravenCut]] : []),
    ...(st.ravenChain ? [['iSeers', 'Цепь охоты', 'да', st.ravenChain]] : []),
    ...(st.kiteLen ? [['iKite', 'Нитка змея', '+' + Math.round(st.kiteLen * 100) + '%', st.kiteLen]] : []),
    ...(st.kiteSlow ? [['iKite', 'Замедление', String(st.kiteSlow).replace('.', ',') + ' с', st.kiteSlow]] : []),
    ...(st.stakeTwin ? [['iStockade', 'Второй ряд', 'да', st.stakeTwin]] : []),
    ...(st.stakeMore ? [['iStakes', 'Колья в ряду', '+' + st.stakeMore, st.stakeMore]] : []),
    ...(st.crownSelf ? [['iCrown', 'Осколок сам', 'раз в ' + String(st.crownSelf).replace('.', ',') + ' с', st.crownSelf]] : []),
    ...(st.crownSplit ? [['iDiadem', 'Раскол осколка', 'на ' + st.crownSplit, st.crownSplit]] : []),
    ...(st.tumbleMore ? [['iTumble', 'Кусты', '+' + st.tumbleMore, st.tumbleMore]] : []),
    ...(st.tumbleHead ? [['iDryrush', 'Куст подрос', 'как после ' + st.tumbleHead, st.tumbleHead]] : []),
    ...(st.divo ? [['iPtichnitsa', 'Прилипло к гусю, встряхнулся раз', `${g.divStuck}, ${g.divN}`, st.divo]] : []),
    ...(st.scamp ? [['iScamp', 'Стукнул лбами, ручейков до конца', `${g.scpN + g.scpPast}, ${g.scpFull}`, st.scamp]] : []),
    ...(st.leshy ? [['iLeshy', 'Наступил на врагов, крикнул «Ау!»', `${g.lshHits}, ${g.lshHoots}`, st.leshy]] : []),
    ...(st.crock ? [['iGorshenya', 'Прятался под корчагой, стуков по ней', `${g.crkN}, ${g.crkRaps}`, st.crock]] : []),
    ...(st.kolob ? [['iKolobok', 'Песенки спеты, сбито кеглями', `${g.kolN}, ${g.kolHits + g.kolBowl}`, st.kolob]] : []),
    ...(st.pave ? [['iKitovras', 'Дороги: пройдено, проложено', `${g.pavEnds}, ${g.pavN}`, st.pave]] : []),
    ...(st.bayun ? [['iBayun', 'Песни, сказки, цепь', `${g.bynSongs}, ${g.bynTales}, ${g.bynChains}`, st.bayun]] : []),
    ...(st.goat ? [['iGoat', 'Рога: подняла, сшибла', `${g.goatN}, ${g.goatBowl}`, st.goat]] : []),
    ...(st.clack ? [['iClack', 'Игрушка: ударов, сшибла', `${g.clackN}, ${g.clackHits}`, st.clack]] : []),
    ...(st.gild ? [['iGild', 'Позолотила врагов', String(g.gildG), st.gild]] : []),
    ...(st.tale ? [['iTale', 'Звери из теней сразили', String(g.taleKills), st.tale]] : []),
    ...(st.solo ? [['iGusli', 'Плясун раскидал', String(g.soloHit), st.solo]] : []),
    ...(st.quilt ? [['iNeedle', 'Лоскуты', g.scraps + ' из ' + CONFIG.hero.quilt.need, st.quilt]] : []),
    ...(st.glass ? [['iHare', 'Зеркала', 'отражений в каждом: ' + CONFIG.hero.glass.uses, st.glass]] : []),
    ...(st.leafHeap ? [['iBroom', 'Куча листьев', 'тлеет ' + CONFIG.hero.leaf.life + ' с', st.leafHeap]] : []),
    ...(st.dollMelt ? [['iDoll', 'Лужицы воска', 'от булавки', st.dollMelt]] : []),
    ...(st.augerMore ? [['iAuger', 'Буравы', '+' + st.augerMore, st.augerMore]] : []),
    ...(st.augerSpin ? [['iEverauger', 'Бурав раскручен', 'как за ' + String(st.augerSpin).replace('.', ',') + ' с', st.augerSpin]] : []),
    ...(st.pipeMore ? [['iPipe', 'Зачарует', '+' + st.pipeMore, st.pipeMore]] : []),
    ...(st.pipeFeed ? [['iFoxpipe', 'Чары от добычи', '+' + String(st.pipeFeed).replace('.', ',') + ' с', st.pipeFeed]] : []),
    ...(st.lassoMore ? [['iLasso', 'Арканы', '+' + st.lassoMore, st.lassoMore]] : []),
    ...(st.lassoSpin ? [['iNoose', 'Раскрутка', 'да', st.lassoSpin]] : []),
    ...(st.bubbleMore ? [['iBubble', 'Пузыри', '+' + st.bubbleMore, st.bubbleMore]] : []),
    ...(st.bubbleDrift ? [['iFroth', 'Унос пузыря', 'да', st.bubbleDrift]] : []),
    ...(st.pegMore ? [['iThread', 'Колышки', '+' + st.pegMore, st.pegMore]] : []),
    ...(st.threadW ? [['iWeb', 'Нить шире', '×' + ((THREAD.w + st.threadW) / THREAD.w).toFixed(0), st.threadW]] : []),
    ...(st.discEdge ? [['iDisc', 'Отскок диска', '+' + Math.round(st.discEdge * 100) + '%', st.discEdge]] : []),
    ...(st.discLife ? [['iPearlDisc', 'Полёт диска', '+' + String(st.discLife).replace('.', ',') + ' с', st.discLife]] : []),
    ...(st.dur !== 1 ? [['iAmber', 'Длительность', pct(st.dur - 1), st.dur - 1]] : []),
    ...(st.omenPick ? [['iOmenStar', 'Знамения', 'из ' + (CONFIG.omen.offer + st.omenPick), st.omenPick]] : []),
    ...((g.omens || []).includes('hunt') ? [['iOmenHunt', 'Трофеи', `${Math.min(g.trophies || 0, CONFIG.omen.hunt.cap)} из ${CONFIG.omen.hunt.cap}`, g.trophies || 0]] : []),
    ...((g.omens || []).includes('poise') ? [['iOmenPoise', 'Без царапины', `+${Math.round((g.poise || 0) * CONFIG.omen.poise.step * 100)}%`, g.poise || 0]] : []),
    ...((g.omens || []).includes('thick') ? [['iOmenThick', 'В гуще', `+${Math.round((g.thick || 0) * CONFIG.omen.thick.step * 100)}%`, g.thick || 0]] : []),
    ...((g.omens || []).includes('umbra') ? [['iOmenUmbra', 'Урон тени', fmtNum(Math.round(g.umbraDmg || 0)), g.umbraHits || 0]] : []),
    ...((g.omens || []).includes('lamps') ? [['iOmenLamps', 'Находки из фонарей', String(g.lampFinds || 0), g.lampFinds || 0]] : []),
    ...((g.omens || []).includes('strew') ? [['iOmenStrew', 'Вспышки россыпи', String(g.strewN || 0), g.strewN || 0]] : []),
    ...((g.omens || []).includes('debt') ? [['iOmenDebt', 'Списано с ран', String(Math.round(g.debtCut || 0)), g.debtCut || 0]] : []),
    ...(g.sneeze ? [['iOmenSneeze', 'Чихнули следом', String(g.snzBest || 0), g.snzN || 0]] : []),
    ...(g.rub ? [['iOmenInside', 'Тумаков за одну рубаху', String(g.rubBest || 0), g.rubCuffs || 0], ['iOmenInside', 'Вывернуто врагов', String(g.rubTurned || 0), g.rubTurned || 0]] : []),
    ...(g.daisy ? [['iOmenDaisy', 'Слов ромашки сбылось', `${g.dsyKinds || 0} из 6`, g.dsyHeld || 0], ['iOmenDaisy', 'Больше всего одним словом', String(g.dsyBest || 0), g.dsyHits || 0]] : []),
    ...(g.slumber ? [['iOmenSlumber', 'Растоптано за один сон', String(g.slmBest || 0), g.slmN || 0], ['iOmenSlumber', 'Подрос во сне', '+' + (g.slmGrew || 0), g.slmGrew || 0]] : []),
    ...(g.eagle ? [['iOmenEagle', 'Больше всех в клетке', String(g.eglBest || 0), (g.eglHead || 0) + (g.eglTail || 0)]] : []),
    ...(g.guest ? [['iOmenGuest', 'Гость смахнул разом', String(g.gstBest || 0), g.gstMeet || 0]] : []),
    ...(g.rooster ? [['iOmenRooster', 'Застала одна заря', String(g.dwnBest || 0), g.dwnMet || 0]] : []),
    ...(g.crane ? [['iOmenCrane', 'Ударов одного клина', String(g.crnBest || 0), g.crnCaught || 0]] : []),
    ...(g.depart ? [['iOmenDepart', 'Присело разом', String(g.depBest || 0), g.depN || 0]] : []),
    ...(g.china ? [['iOmenChina', 'Стопок за один звон', String(g.chinaBest || 0), g.chinaBroke || 0]] : []),
    ...(g.iris ? [['iOmenIris', 'Лягушек с одной радуги', String(g.irisBest || 0), g.irisN || 0]] : []),
    ...(g.salt ? [['iOmenSalt', 'Самая большая куча-мала', String(g.pileBest || 0), g.pileN || 0]] : []),
    ...(g.comet ? [['iOmenComet', 'Взмахи хвоста кометы', String(g.cometN || 0), g.cometN || 0]] : []),
    ...((g.omens || []).includes('zodiac') ? [['iOmenZodiac', 'Урон созвездий', fmtNum(Math.round(g.zodDmg || 0)), g.zodN || 0]] : []),
    ...((g.omens || []).includes('fork') ? [['iOmenFork', 'Пройдено дорог', `${g.forkTook || 0} из ${g.forkN || 0}`, g.forkTook || 0]] : []),
    ...((g.omens || []).includes('cat') ? [['iOmenCat', 'Споткнулись о кошку', String(g.catTrips || 0), g.catTrips || 0]] : []),
    ...((g.omens || []).includes('year') && g.yearSeason >= 0 ? [['iOmenYear', 'Время года', YEAR_NAMES[g.yearSeason], 1]] : []),
    ...((g.omens || []).includes('rush') ? [['iOmenRush', 'Разбег', `+${Math.round((g.rush || 0) * CONFIG.omen.rush.step * 100)}%`, g.rush || 0]] : []),
    ...(st.luck ? [['iClover', 'Удача', Math.min(100, Math.round(st.luck * 100)) + '%', st.luck]] : []),
    ['iBook', 'Опыт', pct(st.growth - 1), st.growth - 1],
    ...(st.sage ? [['iChalice', 'Кристалл ×2', Math.round(st.sage * 100) + '%', st.sage]] : []),
    ['iCoin', 'Золото', pct(st.greed * gm - 1), st.greed * gm - 1],
    ['iAnkh', 'Воскрешение', st.revives - g.revivesUsed > 0 ? '×' + (st.revives - g.revivesUsed) : '—', st.revives - g.revivesUsed],
    ['iDice', 'Переброс', '×' + rerollsLeft(g), 0],
    ['iSeal', 'Изгнание', '×' + banishesLeft(g), 0],
  ];
  // a row whose name and value would not fit half the card (px: 6.5 and 8 a letter, 118 on a phone 390 wide) takes the whole line
  return `<ul class="hstats">${rows.map(([ic, name, v, d]) =>
    `<li${name.length * 6.5 + String(v).length * 8 > 118 ? ' class="long"' : ''}><img src="${icon(ic)}" alt=""><span>${name}</span><b class="${d > 0.004 ? 'up' : d < -0.004 ? 'down' : ''}">${v}</b></li>`).join('')}</ul>
    ${g.dusk && st.duskMight ? '<p class="hnote">В урон входит бонус сумерек</p>' : ''}`;
}
function resume() { closePanel(); mode = 'play'; last = performance.now(); sfx.pauseMusic(false); }

// ---------- Вызов дня ----------

const dayKey = (shift = 0) => { const d = new Date(); d.setDate(d.getDate() + shift);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const dayLabel = key => { const [, m, d] = key.split('-').map(Number); return d + ' ' + MONTHS[m - 1]; };
const foeWord = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'враг' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'врага' : 'врагов'; };
const dayWord = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'день' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'дня' : 'дней'; };
const dailyOpen = () => best >= CONFIG.daily.unlock || meta.daily.last !== null;
const skulls = n => [1, 2, 3].map(i => `<img class="${i <= (n || 1) ? '' : 'off'}" src="${icon('iSkull')}" alt="">`).join('');
// the streak still counts if the last daily was today or yesterday
const dailyStreak = () => meta.daily.last === dayKey() || meta.daily.last === dayKey(-1) ? meta.daily.streak : 0;

function showDaily(back) {
  const key = dayKey(), d = dailySetup(key), h = HEROES[d.hero], m = MAPS[d.map], c = CHALLENGES[d.chal], D = meta.daily;
  const fresh = D.last !== key, mul = goldMultiplier([d.chal]) * (fresh ? CONFIG.daily.bonus : 1);
  openPanel(`
    <h2>Вызов дня</h2>
    <p class="sub">${dayLabel(key)} · у всех один и тот же забег</p>
    <div class="dcard">
      <div class="drow"><img class="pt" src="${portrait(d.hero)}" alt=""><div><b>${h.name}</b><span><img src="${icon(WEAPONS[h.weapon].icon)}" alt="">${WEAPONS[h.weapon].name}</span>${heroUnlocked(meta, d.hero) ? '' : '<i>Ещё не открыт: попробуй сегодня</i>'}</div></div>
      <div class="drow"><img class="mp" src="${mapPic(d.map)}" alt=""><div><b>${m.name}</b><span class="diff">Сложность ${skulls(m.difficulty)}</span>${mapUnlocked(meta, d.map) ? '' : '<i>Ещё не открыта: попробуй сегодня</i>'}</div></div>
      <div class="drow chal"><div><b>Испытание: ${c.name}</b><span>${c.text}</span></div></div>
    </div>
    <p class="purse"><img src="${icon('iCoin')}" alt="">золото <b>×${mul.toFixed(1)}</b></p>
    <p class="dline">${fresh ? `Первый забег дня: золото ещё ×${CONFIG.daily.bonus}` : 'Награда первого забега уже получена'}</p>
    <div class="stats">
      <div><b>${D.bestDay === key ? fmt(D.best) : '--:--'}</b><span>лучшее сегодня</span></div>
      <div><b>${dailyStreak()}</b><span>серия</span></div>
      <div><b>${D.bestStreak || 0}</b><span>лучшая серия</span></div>
    </div>
    <button class="btn" id="dailyGo">${fresh ? 'В бой' : 'Ещё раз'}</button>
    <button class="btn ghost" id="dailyBack">Назад</button>
  `, 'shrine');
  $('dailyGo').onclick = startDaily;
  $('dailyBack').onclick = back;
}

function startDaily() {
  const key = dayKey(), d = dailySetup(key), D = meta.daily, first = D.last !== key;
  if (first) {   // the day's first try extends (or restarts) the streak and earns the bonus
    D.streak = D.last === dayKey(-1) ? D.streak + 1 : 1;
    D.bestStreak = Math.max(D.bestStreak || 0, D.streak);
    D.last = key; saveMeta();
  }
  startGame({ seed: d.seed, hero: d.hero, map: d.map, challenges: [d.chal], daily: key, dailyBonus: first });
}

function endRunNow() {
  if (!game || game.over) return;
  game.over = true; game.ended = true;
  input.reset();
  showGameOver();
}

// a long first run can open several maps at once: one line for all of them, not a line each
function newMapsLine(ids) {
  if (!ids.length) return '';
  const names = ids.map(id => MAPS[id].name), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' и ' + names[names.length - 1] : names[0];
  return `<p class="ptip new">${names.length > 1 ? 'Открыты новые карты' : 'Открыта новая карта'}: ${list}!</p>`;
}
function showGameOver() {
  mode = 'over';
  sfx.music(game.won && game.hero.hp > 0 ? 'dawn' : 'fallen');   // Рассвет after a win or a night ended by choice, Павший after a fall
  const night = game.endless, won = game.won && !night;   // a fresh victory, or a fall in Вечная ночь
  const rec = game.t > best;
  if (rec) { best = game.t; try { localStorage.setItem('sr_best', String(best)); } catch (_) {} }
  if (!game.banked) {
    dropSavedRun();
    game.earned = Math.round((game.gold - (game.goldBanked || 0)) * runGoldMul(game));   // a night after the win banks only its own gold
    game.goldBanked = game.gold;
    if (game.daily) {   // best time of that day's challenge
      const D = meta.daily;
      if (D.bestDay !== game.daily) { D.bestDay = game.daily; D.best = 0; }
      game.dailyRec = game.t > D.best; D.best = Math.max(D.best, game.t);
    }
    meta.gold += game.earned; if (won) meta.wins = (meta.wins || 0) + 1;
    if (night) { game.nightRec = game.t > (meta.nightBest || 0); meta.nightBest = Math.max(meta.nightBest || 0, game.t); }
    game.newMaps = mapsEarned(meta, game.t);
    checkAch(false); bankAim(game, meta);
    bankBeasts(game, meta, !game.ended && (!game.won || game.endless)); game.killsBy = {};   // a fall, as in the chronicle entry
    bankArms(game, meta);
    game.mastNew = bankMastery(game, meta);   // Мастерство оружия: new ranks, their gold paid in
    const lookBefore = lookOpen(game.heroId);
    // Рекорды: what stood before this run (kept on the run, so a night after the win still measures against it)
    if (!game.recBase) game.recBase = Object.fromEntries(REC_KEYS.map(k => [k, (runRecords(meta)[k] || {}).v || 0]));
    bankChronicle(game, meta, chronicleEntry(game, won ? 'win' : night ? 'night' : game.ended ? 'quit' : 'dead', dayKey(), game.earned));
    const fe = (meta.runs || []).find(x => x.id === game.chronId) || {};
    game.recNew = REC_KEYS.filter(k => game.recBase[k] > 0 && (fe[k] || 0) > game.recBase[k]);   // the very first run sets them all quietly
    game.newLook = !lookBefore && lookOpen(game.heroId);   // the first win with this hero opens his second look
    game.banked = true; saveMeta();
  }
  const recNew = game.recNew || [];
  openPanel(`
    ${won ? `<h2>Рубеж выстоял!</h2><p class="sub">Владыка сумерек повержен, ${MAPS[game.mapId].dawn || 'светает'}.</p>`
      : night ? `${game.ended ? '<h2>Ночь позади</h2>' : '<h2 class="dead">Ночь взяла своё</h2>'}<p class="sub">Вечная ночь: ${fmt(game.t - game.endlessFrom)} после победы${game.lordsDown ? ` · Владыка пал ещё ${game.lordsDown} ${timesWord(game.lordsDown)}` : ''}</p>`
      : game.ended ? `<h2>Забег окончен</h2><p class="sub">Золото и находки забега засчитаны</p>`
      : `<h2 class="dead">Ты пал</h2>`}
    <div class="osplit"><div>
    <div class="stats">
      <div${!won && (rec || night && game.nightRec) ? ' class="rec"' : ''}><b>${fmt(game.t)}</b><span>${won ? 'победа' : night && game.nightRec ? 'рекорд ночи' : rec ? 'новый рекорд' : 'продержался'}</span></div>
      <div${recNew.includes('lv') ? ' class="rec"' : ''}><b class="roll c">${game.level}</b><span>${recNew.includes('lv') ? 'рекорд уровня' : 'уровень'}</span></div>
      <div${recNew.includes('k') ? ' class="rec"' : ''}><b class="roll c">${game.kills}</b><span>${recNew.includes('k') ? 'рекорд врагов' : 'побеждено'}</span></div>
    </div>
    <p class="purse"><img src="${icon('iCoin')}" alt="">+<b class="roll">${game.earned}</b> золота${runGoldMul(game) !== 1 ? ` (×${runGoldMul(game).toFixed(1)})` : ''} · всего ${meta.gold}</p>
    ${game.streakBest >= CONFIG.streak.show ? `<p class="dline"><img src="${icon('iStreak')}" alt="">Лучшая серия: ${fmtNum(game.streakBest)} ${foeWord(game.streakBest)} подряд</p>` : ''}
    ${game.daily ? `<p class="dline"><img src="${icon('iDaily')}" alt="">Вызов дня: ${game.dailyRec ? 'рекорд дня' : `лучшее сегодня ${fmt(meta.daily.best)}`} · серия ${meta.daily.streak} ${dayWord(meta.daily.streak)}</p>` : ''}
    ${won ? `<p class="wins">Побед: ${meta.wins}</p>` : ''}
    ${game.newLook ? `<p class="newlook"><img src="${portrait(game.heroId, true)}" alt=""><span><b>Облик победителя</b>${HEROES[game.heroId].name} может выйти в бой в новых цветах: выбери облик в списке героев</span></p>` : ''}
    ${damageList()}
    ${hurtList(!won && !game.ended)}
    </div><div>
    ${courseChart(game)}
    ${newMapsLine(game.newMaps)}
    ${recNew.length ? `<p class="ptip new recs"><img src="${icon('iTrophy')}" alt="">${recNew.length > 1 ? 'Новые рекорды' : 'Новый рекорд'}: ${recNew.map(k => REC_INFO[k].short).join(', ')}. Все рекорды в Летописи</p>` : ''}
    ${game.questRun && game.questRun.length ? `<p class="ptip new">${game.questRun.filter(Boolean).length === 1 ? 'Выполнено поручение дня' : `Выполнено поручений дня: ${game.questRun.filter(Boolean).length}`} · +${game.questRun.reduce((n, q) => n + (q ? CONFIG.quests.gold[q.tier] : CONFIG.quests.bonus), 0)} золота${game.questRun.includes(null) ? ', все три выполнены' : ''}</p>` : ''}
    ${mastLine(game.mastNew)}
    ${game.achRun.length ? `<p class="ptip new">Достижения: ${game.achRun.map(id => ACHIEVEMENTS[id].name).join(', ')} · +${game.achRun.reduce((n, id) => n + ACHIEVEMENTS[id].gold, 0)} золота</p>` : ''}
    ${aimEnd()}
    ${meta.gold > 0 ? panelTip('shrine') : ''}
    ${won ? `<button class="btn night" id="nightBtn"><img src="${icon('iEclipse')}" alt="">Остаться в ночи</button>
    <p class="ntip">Враги не кончатся и крепнут с каждой минутой, Владыка будет возвращаться. Золото за победу уже в кошельке${meta.nightBest ? `. Рекорд ночи ${fmt(meta.nightBest)}` : ''}</p>` : ''}
    <button class="btn" id="againBtn">Ещё раз</button>
    <div class="row2">
      <button class="btn ghost" id="shrineBtn2">Святилище${shopDot()}</button>
      <button class="btn ghost" id="menuBtn">В меню</button>
    </div>
    </div></div>
  `, 'over');
  rollUp([...document.querySelectorAll('#panel .roll')]);
  $('againBtn').onclick = () => game.daily ? startDaily() : startGame();
  if (won) $('nightBtn').onclick = stayForNight;
  bindAim(showGameOver);
  $('shrineBtn2').onclick = () => showShrine(showGameOver);
  $('menuBtn').onclick = () => { demo = makeDemo(); showMenu(); };
}

// the results roll up: level, foes beaten and the run's gold count from zero with a soft tick and land with a chime
// (each box keeps its final width, so nothing shifts). Reduced motion: the numbers stand as they are
function rollUp(els, dur = 950) {
  const items = els.map(el => ({ el, to: Math.round(+el.textContent) || 0 })).filter(i => i.to > 0);
  if (!items.length || calmMotion.matches) return;
  for (const i of items) { if (!i.el.classList.contains('c')) { i.el.style.minWidth = String(i.to).length + 'ch'; i.el.style.textAlign = 'right'; } i.el.textContent = '0'; }
  const t0 = performance.now();
  let tickAt = 0;
  const step = now => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3), gone = !document.contains(items[0].el);
    if (gone) return;
    for (const i of items) i.el.textContent = k < 1 ? Math.round(i.to * e) : i.to;
    if (k < 1) { if (now - tickAt > 65) { tickAt = now; sfx.play('rolltick'); } requestAnimationFrame(step); }
    else sfx.play('rolldone');
  };
  requestAnimationFrame(step);
}

// Вечная ночь: the won run goes on; what was banked stays banked, the rest is banked when the hero falls
function stayForNight() {
  if (!enterEndless(game)) return;
  game.banked = false; game.achRun = []; game.questRun = []; game.newMaps = [];
  closePanel(); input.reset();
  $('hud').hidden = false;
  burstT = -1; acc = 0; last = performance.now();
  mode = 'play';
  persistRun();
}
const timesWord = n => (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'раза' : 'раз';

$('pauseBtn').onclick = () => { if (mode === 'play') showPause(); };
$('dashBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (mode === 'play') input.pressDash(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') showPause();
  else if (document.hidden) persistRun();
  sfx.pauseMusic(document.hidden || mode === 'pause');
  syncAmb();
});

// ---------- HUD ----------

let xpGlintAt = -1e9, xpTipShown = -1, xpNearShown = null, xpDrainShown = null;
function updateHud() {
  const g = game;
  const xpk = g.xp / g.xpNext;
  $('xpfill').style.width = (xpk * 100).toFixed(1) + '%';
  // a picked crystal lights the bar's leading edge for a moment (three steps, like the pixels); near the next level
  // a light runs along the bar
  const tip = Math.max(0, Math.ceil((1 - (performance.now() - xpGlintAt) / 260) * 3)) / 3;
  if (tip !== xpTipShown) { xpTipShown = tip; $('xptip').style.opacity = tip; }
  const near = xpk >= 0.85 && !g.pendingLevels;
  if (near !== xpNearShown) { xpNearShown = near; $('xpbox').classList.toggle('near', near); }
  const drain = g.t - g.leechAt < 0.1;   // Элита-пиявка drinks from it: the bar runs crimson
  if (drain !== xpDrainShown) { xpDrainShown = drain; $('xpbox').classList.toggle('drain', drain); }
  $('lvl').textContent = 'Ур. ' + g.level;
  $('timer').textContent = fmt(g.t);
  lordClock(g);
  // Ночь крепнет: how much tougher the foes come than at the win, under the clock
  const nk = g.nightMin > 0 ? 'Ночь ×' + nightMul(g, 'hp').toFixed(1) : '';
  if (nk !== nightShown) { nightShown = nk; $('nightk').textContent = nk; $('nightk').hidden = !nk; }
  chaseTick(g);
  $('kills').textContent = g.kills < 1e5 ? g.kills : Math.floor(g.kills / 1000) + 'к';   // a deep night's six digits shrink to «123к»
  streakHud(g);
  if (!$('aim').hidden) aimPlace($('aim'));   // Цель забега
  if (!coinsFlying.size) goldShown = g.gold;   // while coins fly the purse shows what it held before them
  $('gold').textContent = coinsFlying.size ? Math.min(goldShown, g.gold) : g.gold;
  if (g.buildVersion !== shownBuild) {   // the slots answer a pick: a new one drops in, a levelled one flashes; top level is a gold chip,
    shownBuild = g.buildVersion;          // an evolved weapon a violet one, and a weapon a chest would evolve now glows violet
    const was = slotSeen, seen = slotSeen = {}, ready = new Set(getEvolutions(g).map(e => e.from));
    const slot = (key, ic, lv, max, cls) => {
      seen[key] = lv;
      const k = cls + (lv >= max ? ' max' : '') + (was && !(key in was) ? ' new' : was && was[key] < lv ? ' up' : '');
      return `<span class="slot${k}" data-k="${key}"><img src="${icon(ic)}" alt=""><i>${lv}</i></span>`;
    };
    const off = g.belt && g.belt.w;   // «Дырявый пояс»: the slot of the weapon on the ground is empty, the rested one glows
    $('slots').innerHTML = armsOf(g).map(w => { const W = WEAPONS[w.id];
      return slot('w:' + w.id, W.icon, w.level, W.max || 99, w === off ? ' off' : (W.evolved ? ' evo' : ready.has(w.id) ? ' ready' : '') + (w.eagerT > 0 ? ' eager' : '')); }).join('') +
      Object.entries(g.passives).map(([id, lv]) => slot('p:' + id, PASSIVES[id].icon, lv, PASSIVES[id].max || 99, ' p')).join('');
  }
  const dk = Math.max(0, g.dashCd || 0) / (g.dashMax || CONFIG.dash.cd);   // Рывок: the dark sweep shrinks as the dash comes back
  // Ветер в сапогах: a gold bead on the button's rim is the second dash held in store; spent, it fills again with its own sweep
  const two = (g.stats.dashMore || 0) > 0, spare = two && g.dashSpare > 0, pk = two && !spare ? Math.max(0, g.spareCd || 0) / (g.spareMax || CONFIG.dash.cd) : 0;
  const dkey = two ? `${dk.toFixed(3)}|${spare ? 1 : pk.toFixed(3)}` : dk;
  if (dkey !== dashShown) {
    dashShown = dkey; const btn = $('dashBtn');
    btn.style.setProperty('--cd', (dk * 360).toFixed(0) + 'deg'); btn.style.setProperty('--pcd', (pk * 360).toFixed(0) + 'deg');
    btn.classList.toggle('ready', dk === 0 || spare); btn.classList.toggle('two', two); btn.classList.toggle('held', spare);
  }
  const b = g.boss, lord = b && ENEMIES[b.type].final;
  $('bossbar').hidden = !b;
  if (lord && !$('bossbar').classList.contains('lord')) {   // the Dusk Lord's bar is cut where his stages change
    const P = ENEMIES[b.type].lord.phases;
    $('bossbar').style.setProperty('--p1', P[0] * 100 + '%'); $('bossbar').style.setProperty('--p2', P[1] * 100 + '%');
  }
  $('bossbar').classList.toggle('lord', !!lord);
  $('bossbar').classList.toggle('s3', !!lord && b.stage === 3);
  if (b && !lord && !$('bossbar').classList.contains('guard')) $('bossbar').style.setProperty('--rage', CONFIG.guardRage.at * 100 + '%');
  $('bossbar').classList.toggle('guard', !!b && !lord);   // a guardian's bar is cut where its rage begins
  $('bossbar').classList.toggle('rage', !!b && !lord && !!b.rage);
  const bn = b ? ENEMIES[b.type].name + (b.rage && !lord ? ' в ярости' : '') : '';
  if (b && $('bossname').textContent !== bn) $('bossname').textContent = bn;
  if (b) $('bossfill').style.width = Math.max(0, b.hp / b.maxHp * 100).toFixed(1) + '%';
  const v = g.vow;   // Алтарь обета: kills so far / needed, and a thin gold line of the time left
  $('vowbar').hidden = !v;
  if (v) {
    const txt = `Обет ${Math.min(v.got, v.need)}/${v.need} · ${Math.ceil(v.t)} с`;
    if ($('vowtext').textContent !== txt) $('vowtext').textContent = txt;
    $('vowfill').style.width = Math.min(100, v.got / v.need * 100).toFixed(1) + '%';
    $('vowtime').style.width = Math.max(0, v.t / v.time * 100).toFixed(1) + '%';
    $('vowbar').classList.toggle('late', v.t < 6);
  }
  // a map event that runs for a while: its name and the seconds left, the line drains to its end. The banner names it
  // once; this says how long the tide or the wind lasts yet, how long the bell's double crystals hold
  const eye = stareHud(g) || spudHud(g) || vaultHud(g) || hedgeHud(g) || kntHud(g) || wrmHud(g) || pnkHud(g) || cufHud(g) || oddHud(g) || apartHud(g, false) || giantHud(g) || beltHud(g, false), ev = eye ? eye   // «Дырявый пояс» after it; «Око сумрака»: first of all, it is short
    : inMortar(g) ? ['mortar', 'Ступа', g.hero.fly.end, CONFIG.props.mortar.t]   // Летучая ступа: how long he is up yet
    : g.fern ? fernBar(g)
    : g.league ? leagueBar(g)   // Сапоги-скороходы
    : muhOn(g) ? muhBar(g)   // Мухобойка
    : g.eml && g.eml.st !== 'end' ? emlBar(g)   // Емелина печь
    : g.kos && g.kos.st !== 'snap' && g.kos.st !== 'dug' ? kosBar(g)   // Кощеев ларец
    : g.btr && g.btr.st !== 'wave' ? btrBar(g)   // Тридцать три богатыря
    : g.dvo && g.dvo.st !== 'gone' ? dvoBar(g)   // Двое из сумы
    : g.mlks.some(k => k.st !== 'dry') ? mlkBar(g)   // Крынка молока
    : g.kas.some(k => k.st === 'boil') ? kasBar(g)   // Горшочек каши
    : g.kasMight > 0 ? kasMightBar(g)
    : g.sau ? sauBar(g)   // Яблочко на блюдечке
    : g.turnip && (g.turnip.st === 'grow' || g.turnip.st === 'row') ? turnipBar(g)   // Репка
    : g.cloth ? clothBar(g)   // Скатерть-самобранка
    : g.mntT > 0 ? ['mantle', 'В мантии', g.t + g.mntT, CONFIG.elite.traits.mantle.wear]   // Элита в мантии: hers, and now his
    : g.salute ? ['salute', `Ракеты · ${g.salute.left}`, g.t + CONFIG.props.salute.t - g.salute.t, CONFIG.props.salute.t]   // Потешные огни: how many he has yet to set
    : g.salRows.length ? saluteBar(g)
    : g.sword && (g.sword.st === 'up' || g.sword.st === 'hold') ? ['sword', `Меч · ${g.sword.kills}`, g.t + CONFIG.props.sword.t - (g.sword.st === 'hold' ? g.sword.t : 0), CONFIG.props.sword.t]   // Меч-кладенец: how many it has felled, how long he holds it yet
    : g.seine ? ['seine', `Невод · ${g.seine.n}`, g.seine.st === 'drag' ? g.t - g.seine.t + CONFIG.props.seine.t : g.seine.st === 'cast' ? g.t + CONFIG.props.seine.t : g.t, CONFIG.props.seine.t]   // Невод: how many it holds, how long before it bursts
    : g.tideOn ? ['tide', 'Прилив', g.tideEnd, CONFIG.tide.dur] : g.windOn ? ['blizzard', 'Метель', g.windEnd, CONFIG.blizzard.dur]
    : g.alarmOn ? ['alarm', 'Набат', g.alarmEnd, CONFIG.alarm.dur] : g.raining ? ['rain', 'Огненный дождь', g.rainEnd, CONFIG.meteor.dur]
    : g.watch && !g.watch.end ? ['watch', 'Костёр', g.t - g.watch.t + CONFIG.watch.hold, CONFIG.watch.hold]
    : g.organ && g.organ.st !== 'fall' ? organBar(g)   // Хрустальный орган
    : g.gate && g.gate.st === 'stand' ? ['gate', g.gate.gs === 'arm' || g.gate.gs === 'drop' ? 'Жди: сейчас рухнет' : g.gate.runs ? `Ворота · ${g.gate.got}${g.gate.rich ? '' : '/' + CONFIG.gate.need}` : 'Беги сквозь ворота', g.t - g.gate.stT + CONFIG.gate.life, CONFIG.gate.life]   // Ворота заставы: foes crushed, how long it stands yet
    : g.mill ? ['mill', 'Жернов', g.t - g.mill.t + CONFIG.mill.life, CONFIG.mill.life]   // Жернов: how long before it cracks
    : g.pend && g.pend.t >= CONFIG.pendulum.warn ? ['pendulum', 'Маятник', g.t - g.pend.t + CONFIG.pendulum.warn + CONFIG.pendulum.life, CONFIG.pendulum.life]   // Маятник: how long it swings yet
    : g.geysers && g.geysers.length ? ['geyser', 'Гейзеры', g.t - g.geysers[0].t + CONFIG.geyser.life, CONFIG.geyser.life]   // Гейзеры: how long they blow yet
    : g.spring ? ['hotspring', 'Источник', g.t - g.spring.t + CONFIG.hotspring.life, CONFIG.hotspring.life]   // Горячий источник: how long it steams yet
    : g.vein && !g.vein.end ? ['vein', `Жила ${g.vein.left}/${CONFIG.vein.n}`, g.t - g.vein.t + CONFIG.vein.life, CONFIG.vein.life]   // Самоцветная жила: crystals left, how long before it sinks
    : g.shaft && !g.shaft.end ? ['shaft', `Штольня ${CONFIG.shaft.trips - g.shaft.trips}/${CONFIG.shaft.trips}`, g.t - g.shaft.t + CONFIG.shaft.life, CONFIG.shaft.life]   // Старая штольня: runs left, how long before it falls in
    : g.caravan && !g.caravan.end ? ['caravan', `Караван ${g.caravan.total - g.caravan.knocked}/${g.caravan.total}`, g.t - g.caravan.t + g.caravan.D / CONFIG.caravan.speed, g.caravan.D / CONFIG.caravan.speed]   // Призрачный караван: bundles still on, how long before it is gone
    : g.dw && g.dw.st !== 'gone' ? (g.dw.st === 'log' ? ['deadtree', 'Ствол лежит', g.t - g.dw.stT + CONFIG.deadwood.log, CONFIG.deadwood.log] : ['deadtree', g.dw.st === 'stand' ? `Сухостой ${g.dw.hits}/${CONFIG.deadwood.hits}` : 'Сухостой падает', g.t - g.dw.t + CONFIG.deadwood.life, CONFIG.deadwood.life])   // Сухостой: blows so far and how long before it sinks back; how long the trunk lies
    : g.kch && (g.kch.st !== 'gone' || g.kch.now) ? kchHud(g)   // Качели: how high it goes yet
    : g.krv && (g.krv.st !== 'gone' || g.krv.eaten) ? krvHud(g)   // Каравай: the line that is sung
    : g.trl && g.trl.st !== 'gone' ? trlHud(g)   // Вагонетки: which train, which branch
    : g.jst && (g.jst.st !== 'gone' || g.jst.won + g.jst.lost && g.jst.won < CONFIG.joust.score) ? jstHud(g)   // Призрачный турнир: whose passes
    : g.krs && (g.krs.st !== 'gone' || g.krs.laps >= CONFIG.carousel.laps) ? krsHud(g)   // Карусель на льду: which turn it is
    : g.sph && g.sph.st !== 'gone' ? sphHud(g)   // Каменный сфинкс: the riddle, how long he may think
    : g.swn && g.swn.st !== 'gone' ? swnHud(g)   // Царевна-лягушка: what to do next, how long she waits, how many the swans have struck
    : g.sundew && !g.sundew.end ? ['sundew', `Росянка ${g.sundew.ate}/${CONFIG.sundew.need}`, g.t - g.sundew.t + CONFIG.sundew.life, CONFIG.sundew.life]   // Росянка: foes it has had, how long before it withers
    : g.hut && g.hut.st !== 'go' && g.hut.st !== 'up' ? (g.hut.st === 'come' ? ['hut', 'Избушка идёт', g.t - g.hut.stT + CONFIG.hut.from / CONFIG.hut.pace, CONFIG.hut.from / CONFIG.hut.pace]
      : g.hut.st === 'stand' ? ['hut', `Избушка · пирожков ${hutPies(g.hut)}`, g.t - g.hut.stT + CONFIG.hut.stand, CONFIG.hut.stand] : ['hut', 'Пирожки готовы', g.t + (g.hut.st === 'down' ? CONFIG.hut.sit : Math.max(0, CONFIG.hut.sit - g.hut.stT)), CONFIG.hut.sit])   // Избушка на курьих ножках: how soon it is here, pies in its oven and how long it stands, how long it sits
    : g.bkh && g.bkh.st === 'up' ? ['barkhan', `Бархан · ${Math.min(g.bkh.got, CONFIG.barkhan.need)}/${CONFIG.barkhan.need}`, g.t - g.bkh.t + CONFIG.barkhan.rise + CONFIG.barkhan.life, CONFIG.barkhan.life]   // Бархан: how many foes it has buried of those it needs, how long it stands
    : g.sman && (g.sman.st === 'man' || g.sman.st === 'up' || g.sman.st === 'ball' && g.sman.run > 0 && (g.sman.q >= CONFIG.snowman.least || g.sman.idle < CONFIG.snowman.leave)) ? (g.sman.st === 'man' ? ['snowman', `Снеговик · ${g.sman.hits}`, g.t - g.sman.stT + smanK(CONFIG.snowman.dur, g.sman.q), smanK(CONFIG.snowman.dur, g.sman.q)]
      : g.sman.st === 'up' || g.sman.q >= CONFIG.snowman.least && g.sman.idle > 0.4 ? ['snowman', 'Снеговик встаёт', g.t + (g.sman.st === 'up' ? CONFIG.snowman.up - g.sman.stT : CONFIG.snowman.leave + CONFIG.snowman.up - g.sman.idle), CONFIG.snowman.leave + CONFIG.snowman.up]
      : ['snowman', `Снежный ком · ${Math.floor(g.sman.q * 100)}%`, g.t + g.sman.q, 1])   // Снеговик: foes he has hit, how long he stays; how soon the ball left alone stands up; how big it is
    : g.anv && g.anv.st !== 'gone' ? (g.anv.st === 'up' ? ['anvil', `Куй железо · ${g.anv.step}/${CONFIG.anvil.need}`, g.t - g.anv.t + CONFIG.anvil.rise + CONFIG.anvil.hot, CONFIG.anvil.hot]   // Небесная кузня: blows on the iron, how long it stays hot
      : ['anvil key', 'Ключ готов', g.t + Math.max(0, g.anv.left * CONFIG.anvil.quick - g.anv.bt), CONFIG.anvil.thanks * CONFIG.anvil.quick])
    : g.drake && g.drake.st !== 'gone' && g.drake.st !== 'lost' ? (g.drake.st === 'egg' ? ['drake', 'Драконье яйцо', g.t - g.drake.t + CONFIG.drake.life, CONFIG.drake.life]
      : g.drake.st === 'fly' ? ['drake', `Дракончик · ${g.drake.hits}`, g.t - g.drake.stT + CONFIG.drake.dur, CONFIG.drake.dur] : ['drake', g.drake.fires ? 'Яйцо греется у огня' : 'Яйцо греется', g.t + Math.max(0, CONFIG.drake.need - g.drake.heat), CONFIG.drake.need])   // Драконье яйцо: how long it lies yet; how long till it hatches in his hands alone; foes burnt, how long the dragon stays
    : g.samovar && g.samovar.st !== 'gone' ? (g.samovar.st === 'cold' ? ['samovar', `Самовар · шишек ${g.samovar.fed}/${CONFIG.samovar.cones}`, g.t - g.samovar.t + CONFIG.samovar.life, CONFIG.samovar.life]
      : g.samovar.st === 'tea' ? ['samovar', 'Чай готов', g.t - g.samovar.stT + CONFIG.samovar.tea, CONFIG.samovar.tea] : ['samovar', `Самовар кипит · ${g.samovar.hits}`, g.t - g.samovar.stT + (g.samovar.st === 'boil' ? CONFIG.samovar.boil : CONFIG.samovar.boil + CONFIG.samovar.whistle), CONFIG.samovar.boil + (g.samovar.st === 'boil' ? 0 : CONFIG.samovar.whistle)])   // Самовар: cones it has had, how long before it goes cold; foes scalded; how long the tea stays hot
    : g.rick && !g.rick.end ? (g.rick.lit ? ['rick', `Скирда горит · ${g.rick.set}`, g.t - g.rick.litT + CONFIG.rick.burn, CONFIG.rick.burn] : ['rick', 'Скирда', g.t - g.rick.t + CONFIG.rick.life, CONFIG.rick.life])   // Скирда: how long before the wind takes it; how long it burns yet, foes set alight
    : g.lshade && !g.lshade.end ? ['longshade', `Долгая тень · ${g.lshade.held}`, g.t - g.lshade.t + CONFIG.longshade.dur, CONFIG.longshade.dur]   // Долгая тень: how long the sun stays on the rim, walkers held
    : g.plough && !g.plough.end ? (g.plough.held ? ['plough', `Соха · колец ${g.plough.rings}`, g.t - g.plough.ht + CONFIG.plough.dur, CONFIG.plough.dur] : ['plough', 'Соха ждёт', g.t - g.plough.t + CONFIG.plough.wait, CONFIG.plough.wait])   // Обережная борозда: how long it waits, how long it ploughs yet
    : g.saw && g.saw.st === 'up' ? ['seesaw', `Подброшено ${Math.min(g.saw.thrown, CONFIG.seesaw.need)}/${CONFIG.seesaw.need}`, g.t - g.saw.t + CONFIG.seesaw.rise + CONFIG.seesaw.life, CONFIG.seesaw.life]   // Подкидная доска: foes thrown of those it needs, how long it holds together
    : g.sail && !g.sail.end ? (g.sail.ride ? ['sail', 'Ладья', g.t - g.sail.rt + CONFIG.sail.ride, CONFIG.sail.ride] : ['sail', 'Ладья ждёт', g.t - g.sail.t + CONFIG.sail.wait, CONFIG.sail.wait])
    : g.chalk ? ['chalk', 'Меловой круг', g.t + g.chalk.t, CONFIG.props.chalk.t]   // Обережный мел: how long the circle holds yet
    : g.cache ? ['cache', 'Тайник', g.t + g.cache.t, CONFIG.props.key.t]   // Ржавый ключ: how long the cache waits yet
    : g.sman && g.sman.st === 'ball' ? ['snowman', 'Снежный ком', g.t - g.sman.idle + CONFIG.snowman.life, CONFIG.snowman.life]   // Снеговик: a ball nobody rolls: how long it lies yet; gives way to all the rest
    : moonHud(g) || closeHud(g) || forkHud(g) || (g.chinaGlow > 0 ? chinaBar(g) : null) || (g.rub ? insideBar(g) : null) || (g.daisy ? daisyBar(g) : null) || (g.slumber ? slumberBar(g) : null) || (g.eagle ? eagleBar(g) : null) || (g.guest ? guestBar(g) : null) || (g.rooster ? dawnBar(g) : null) || (g.crane ? craneBar(g) : null) || (g.sneeze ? sneezeBar(g) : null) || (g.depart ? departBar(g) : null) || beltHud(g, true) || apartHud(g, true) || griefHud(g);   // Распутье, last of all: how long the strength or the weakness lasts, or how long the stone stands yet   // Кровавая луна: how long it shines yet   // Тесный круг: how soon the dusk closes in, how long it is closing yet   // Песчаная ладья: how long it waits, how long the ride lasts yet   // Сторожевой костёр: how long yet to hold it
  $('evbar').hidden = !ev;
  if (ev) {
    const left = Math.max(0, ev[2] - g.t), txt = ev[2] === null || ev[1].endsWith('%') ? ev[1] : `${ev[1]} · ${Math.ceil(left)} с`;
    if ($('evtext').textContent !== txt) $('evtext').textContent = txt;
    if ($('evbar').className !== ev[0]) $('evbar').className = ev[0];
    $('evfill').style.width = (ev[2] === null ? 100 : Math.min(100, left / ev[3] * 100)).toFixed(1) + '%';
  }
  // the edge arrows (boss, finds, a shot from off screen) stop below these rows and keep off the dash button
  const band = `${!!b}|${!!v}|${!!ev}|${nightShown}|${chaseShown}|${shownBuild}|${opts.dashLeft}|${innerWidth}x${innerHeight}`;
  if (band !== hudBand) {
    hudBand = band;
    let top = document.querySelector('#hud .bar').getBoundingClientRect().bottom;
    for (const id of ['bossbar', 'vowbar', 'evbar']) if (!$(id).hidden) top = Math.max(top, $(id).getBoundingClientRect().bottom);
    $('hud').style.setProperty('--band', Math.round(top - $('hud').getBoundingClientRect().top) + 'px');   // Серия stands under these rows
    const d = $('dashBtn').getBoundingClientRect();
    renderer.setOptions({ hudTop: Math.ceil(top), dashBox: { left: d.left, right: d.right, top: d.top, bottom: d.bottom } });
    parkToast();   // a boss bar shown under the banner pushes it down: a pop-up placed under the banner a moment ago steps down too
    coverMark();   // …and so do the arrows, with no pop-up up either
  }
}

// Серия: from CONFIG.streak.show foes in a row the count stands at the right edge under the HUD rows, a line draining
// to the pause that would end it; past each mark it warms a colour (gold, orange, red, violet). Ended, the last count
// fades out (shaken red after a wound)
let streakShown = 0, streakEndAt = 0;
const streakTier = n => n >= 5000 ? 4 : n >= 1000 ? 3 : n >= 500 ? 2 : n >= 100 ? 1 : 0;
function streakHud(g) {
  const K = CONFIG.streak, n = g.streak >= K.show ? g.streak : 0, el = $('streak');
  if (n) {
    if (n !== streakShown) {
      if (!streakShown) { el.classList.remove('end', 'cut'); el.hidden = false; $('streakL').textContent = 'серия'; }
      streakShown = n; $('streakN').textContent = n < 1e5 ? n : Math.floor(n / 1000) + 'к';
      const t = streakTier(n);
      for (let i = 1; i <= 4; i++) el.classList.toggle('t' + i, t === i);
    }
    $('streakFill').style.width = (Math.max(0, 1 - (g.t - g.streakAt) / K.gap) * 100).toFixed(1) + '%';
    streakPlace(el);
  } else if (streakShown) {
    streakShown = 0; streakEndAt = performance.now(); $('streakFill').style.width = '0%';
    el.classList.remove('pop'); el.classList.add(g.streakCut === 'hurt' ? 'cut' : 'end');
    if (g.streakCut === 'hurt') $('streakL').textContent = 'оборвана';
  } else if (!el.hidden && performance.now() - streakEndAt > 950) el.hidden = true;
}
// under the HUD rows, or under a banner wide enough to reach it (a phone's), back up when the banner goes
function streakPlace(el) {
  const b = $('banner'), r = b.hidden ? null : steadyRect(b);
  const top = r && r.right > innerWidth - el.offsetWidth - 16 ? Math.round(r.bottom - $('hud').getBoundingClientRect().top + 6) + 'px' : '';
  if (el.style.top !== top) el.style.top = top;
}

// ---------- first-run tips ----------

const isTouch = matchMedia('(pointer: coarse)').matches;
const TIP_ORDER = Object.keys(TIPS);
const tip = { cur: null, t: 0, wait: 0, queue: [], moved: 0, shown: true };
const tipSeen = id => meta.tipsOff || meta.tips.includes(id);
function markTip(id) { if (!meta.tips.includes(id)) { meta.tips.push(id); saveMeta(); } }
const SPH_Q = { most: 'Кого сразил больше?', least: 'Кого сразил меньше?', tough: 'Кто крепче всех?', quick: 'Кто быстрее всех?', bite: 'Кто бьёт больнее?' };
// Карусель на льду: the row under the clock: what to do, which turn it is; how many the sledge has struck
// Призрачный турнир: the row under the clock: what to do, whose passes
// Качели: the row under the clock: how high it goes yet
function kchHud(g) {
  const C = CONFIG.swing, S = g.kch;
  if (S.st === 'up' || S.st === 'wait') return ['swing', 'Взойди на качели', g.t + (S.st === 'up' ? C.life : C.life - S.t), C.life];
  if (S.st === 'ride') return S.top ? ['swing hot', 'Ещё мах!', g.t + C.most - S.rt, C.most] : ['swing', `Размах: ${S.q} из ${C.need}`, g.t + C.most - S.rt, C.most];
  return ['swing hot', S.st === 'sun' ? 'Солнышко!' : `Ударов: ${S.now}`, g.t + 1, 1];
}
// Каравай: the row under the clock: which line is sung and what to do
function krvHud(g) {
  const C = CONFIG.karavay, R = g.krv, k = R.order[R.i];
  if (R.st === 'up' || R.st === 'wait') return ['karavay', 'Подойди к караваю', g.t + (R.st === 'up' ? C.life : C.life - R.t), C.life];
  if (R.st === 'call') return ['karavay', 'Берутся за руки', g.t + C.call - R.t, C.call];
  if (R.st === 'pick') return ['karavay hot', 'Кого хочешь, выбирай!', g.t + C.pick - R.t, C.pick];
  if (R.st === 'song') return R.t < C.cue ? ['karavay hot', ['Вышины: беги!', 'Нижины: замри!', 'Ширины: беги к ним!', 'Ужины: к хлебу!'][k], g.t + C.cue - R.t, C.cue] : ['karavay', R.ok ? 'В лад!' : 'Не в лад', g.t + 1, 1];
  return ['karavay', `В лад: ${R.got} из 4`, g.t + 1, 1];
}
// Вагонетки: the row under the clock: which train, which branch, how many it has struck
function trlHud(g) {
  const C = CONFIG.trolley, M = g.trl, way = M.side < 0 ? 'левой' : 'правой';
  if (M.st === 'up') return ['trolley', 'Вагонетки!', g.t - M.stT + C.rise, C.rise];
  if (M.st === 'calm') return ['trolley', `Состав ${M.k + 1} из ${C.trains}`, g.t - M.stT + C.calm + C.warn, C.calm + C.warn];
  if (M.st === 'warn') return ['trolley hot', `Едет по ${way} ветке!`, g.t - M.stT + C.warn, C.calm + C.warn];
  if (M.st === 'go') return ['trolley hot', M.now ? `Сбито врагов: ${M.now}` : `Едет по ${way} ветке!`, g.t + 1, 1];
  return ['trolley', M.sum ? 'Руда высыпалась!' : 'Вагонетка отцепилась!', g.t + 1, 1];
}
function jstHud(g) {
  const C = CONFIG.joust, M = g.jst, n = ` ${M.won}:${M.lost}`;
  if (M.st === 'up') return ['joust', 'Призрачный турнир!', g.t - M.stT + C.rise, C.rise];
  if (M.st === 'call') return ['joust', 'Садись на коня', M.till, C.wait];
  if (M.st === 'win') return ['joust', 'Конь твой: топчи!', M.till, M.lost ? C.keep : C.clean];
  if (M.st === 'gone') return ['joust hot', M.lost >= C.score ? 'Рыцарь победил' : 'Конь ускакал', g.t + 1, 1];
  if (M.st === 'turn') return ['joust', 'К другому флагу' + n, g.t + 1, 1];
  if (M.st === 'run' && M.met) return [M.last > 0 ? 'joust' : 'joust hot', (M.last > 0 ? 'Удар!' : M.last < 0 ? 'Копьё в тебя!' : 'Мимо!') + n, g.t + 1, 1];
  return ['joust hot', 'Скачи навстречу' + n, g.t + 1, 1];
}
function krsHud(g) {
  const C = CONFIG.carousel, k = g.krs;
  if (k.st === 'up') return ['carousel', 'Карусель на льду!', g.t - k.stT + C.rise, C.rise];
  if (k.st === 'stand') return ['carousel', k.touch < 0 ? 'Беги, толкай жердь' : `Карусель: круг ${k.laps + 1}/${C.laps}`, k.till, C.life];
  if (k.st === 'loose') return ['carousel hot', 'Сани срываются!', g.t + 1, 1];
  return ['carousel', `Сани сбили ${k.got}`, g.t + 1, 1];
}
function sphHud(g) {
  const C = CONFIG.sphinx, k = g.sph;
  if (k.st === 'ask') return ['sphinx', SPH_Q[k.q], g.t - k.stT + C.think, C.think];
  if (k.st === 'yes') return ['sphinx yes', `Верно! ${k.got}/${C.riddles}`, g.t - k.stT + C.nod, C.nod];
  if (k.st === 'no') return ['sphinx no', 'Неверно! Берегись', g.t - k.stT + C.paw.warn, C.paw.warn];
  return ['sphinx', k.st === 'bow' ? 'Сфинкс доволен' : 'Сфинкс встаёт', g.t - k.stT + (k.st === 'bow' ? C.bow : C.rise), k.st === 'bow' ? C.bow : C.rise];
}
function swnHud(g) {
  const C = CONFIG.swans, k = g.swn;
  if (k.st === 'sit') return ['swans', k.has ? 'Отнеси стрелу лягушке' : k.down ? 'Подбери стрелу' : 'Летит стрела', g.t - k.t + C.rise + C.life, C.life];
  const all = C.beat * C.waves + C.bow, left = k.st === 'turn' ? all : k.st === 'dance' ? all - k.stT : C.bow - k.stT;
  return ['swans', `Лебеди сбили ${k.hits}/${C.need}`, g.t + left, all];
}
function wantTip(id, delay = 0) {
  if (tipSeen(id) || tip.cur === id || tip.queue.includes(id)) return;
  tip.queue.push(id);
  tip.wait = Math.max(tip.wait, delay);
}
function showTip(id) {
  const d = TIPS[id], el = $('tip');
  tip.cur = id; tip.t = 4.5; tip.moved = 0;
  el.innerHTML = `<span>${!isTouch && d.desk ? d.desk : d.text}</span>${id === 'move' && isTouch ? '<b class="gjoy"><i></i></b>' : ''}`;
  el.className = ''; el.hidden = true; void el.offsetWidth; el.hidden = false;  // restart the pop-in animation
  if (id !== 'move') markTip(id);  // "move" counts only once the player has actually walked
}
function hideTip() {
  tip.cur = null; tip.wait = Math.max(tip.wait, 0.9);
  $('tip').className = 'out';
}
function resetTips() { tip.cur = null; tip.queue.length = 0; tip.wait = 0; $('tip').hidden = true; }
function updateTips(dt, mv) {
  if (tip.cur && meta.tipsOff) { hideTip(); tip.queue.length = 0; }
  if (tip.cur === 'move') {
    if (mv.x || mv.y) tip.moved += dt;
    if (tip.moved > 0.9) { markTip('move'); hideTip(); wantTip('auto'); }
  } else if (tip.cur) {
    tip.t -= dt;
    if (tip.t <= 0) hideTip();
  } else if (tip.queue.length && (tip.wait -= dt) <= 0) {
    tip.queue.sort((a, b) => TIP_ORDER.indexOf(a) - TIP_ORDER.indexOf(b));
    showTip(tip.queue.shift());
  }
  if (game.hero.hp < game.hero.maxHp * TIP_LOWHP) wantTip('lowhp');
  if (game.hero.wade) wantTip('bog');
  if (!tipSeen('altar') && game.altar && !game.vow && Math.abs(game.altar.x - game.hero.x) < game.view.w * 0.42 && Math.abs(game.altar.y - game.hero.y) < game.view.h * 0.42) wantTip('altar', 0.3);
  if (!tipSeen('shot') && game.enemies.some(e => e.state === 'cast' && !e.dead && ENEMIES[e.type].ranged   // while its hand glows, on screen
    && Math.abs(e.x - game.hero.x) < game.view.w * 0.45 && Math.abs(e.y - game.hero.y) < game.view.h * 0.45)) wantTip('shot');
  if (!tipSeen('prop') && game.props.some(p => !p.dead && Math.abs(p.x - game.hero.x) < game.view.w * 0.42 && Math.abs(p.y - game.hero.y) < game.view.h * 0.42)) wantTip('prop', 0.4);
}
// tips that live inside a menu panel are shown once, then never again
function panelTip(id) {
  if (!id || tipSeen(id)) return '';
  markTip(id);
  return `<p class="ptip">${TIPS[id].text}</p>`;
}

// ---------- loop ----------

const SHAKE = { papsink: 0.12, rubcuff0: 0.1, rubcuff1: 0.1, rubcuff2: 0.1, rubshake: 0.55, rubown: 0.45, anvnail: 0.4, anvpop: 0.2, muhslap0: 0.22, muhslap1: 0.22, muhslap2: 0.22, muhbig: 0.6, muhown: 0.45, muhbreak: 0.25, hostear: 0.35, hosplop: 0.3, hossting: 0.15, kchhit2: 0.15, kchbonk: 0.3, kchland0: 0.35, kchland1: 0.7, kchfell: 0.3, pnksit0: 0.4, pnksit1: 0.5, pnkking: 0.9, pnkearly: 0.3, pnklose: 0.5, phoflash: 0.15, phoself: 0.3, rodland0: 0.12, rodland1: 0.13, rodland2: 0.14, rodland3: 0.15, rodland4: 0.16, rodland5: 0.17, rodland6: 0.18, rodland7: 0.2, divring: 0.12, divpop3: 0.1, divpop6: 0.14, divpop9: 0.18, panslap1: 0.16, pansunny: 0.7, dsyword1: 0.4, dsyhug: 0.5, dsygrab: 0.2, emltake: 0.2, emlbump: 0.35, emlend: 0.5, mumswad: 0.4, mumbare: 0.25, mumtaut: 0.2, krvhit0: 0.35, krvhit1: 0.2, krvhit2: 0.35, krvhit3: 0.15, krvfling: 0.6, wrmfind: 0.8, wrmfreeze: 0.5, gspcharge: 0.3, gspred: 0.2, seawave0: 0.12, seawave1: 0.16, seawave2: 0.22, seaall: 0.15, scpbump3: 0.08, scpbump4: 0.12, scpbump5: 0.16, scpdone: 0.15, oxoline: 0.4, oxobig: 0.7, oxox2: 0.1, oxox3: 0.12, oxox4: 0.14, slmstep0: 0.3, slmstep1: 0.3, kosland: 0.35, kossplat: 0.15, kossnap: 0.6, ermtip: 0.5, ermtrip: 0.3, ermsoak: 0.4, ermbowl: 0.15, ermshut: 0.2, trlup: 0.2, trlwarn: 0.15, trlgo: 0.3, trlouch: 0.7, trlsmash: 0.45, trlspill: 0.35, kntheave0: 0.15, kntheave1: 0.2, kntheave2: 0.25, kntheave3: 0.3, kntwave: 0.7, kntflop: 0.6, wepwail: 0.7, wepfun: 0.45, wepskid: 0.15, uzdkick: 0.35, uzdon2: 0.25, uzdfall: 0.2, lshstep1: 0.1, lshstep2: 0.22, lshup3: 0.3, lshhoot: 0.25, rshstar: 0.35, rshland: 0.15, rshown2: 0.12, rshown3: 0.18, rshown4: 0.22, eglstoop0: 0.2, eglstoop1: 0.2, eglslam: 0.45, eglclash: 0.35, btrtake: 0.45, btrring: 0.2, btrwave: 0.6, btrsurf: 0.35, rakwhistle2: 0.3, rakwhistle1: 0.2, rakwhistle0: 0.15, rakshove: 0.35, rakmine0: 0.25, rakmine1: 0.25, rakmine2: 0.35, rakhit: 0.4, jsthit0: 0.5, jsthit1: 0.8, jstouch: 0.6, jstup: 0.2, cufflick: 0.8, cufouch: 0.7, brsflat: 0.7, brsgone: 0.5, brswipe2: 0.2, zhmbump: 0.35, zhmwin: 0.25, crkdrop: 0.2, crkburst0: 0.25, crkburst1: 0.5, crkburst2: 0.8, sklon1: 0.3, sklon0: 0.12, sklcut1: 0.3, sklcut0: 0.2, gstfork: 0.4, gstspoon: 0.45, gstknife: 0.4, gstsweep: 0.2, gstbye: 0.35, dvoburst: 0.5, dvoend: 0.3, dvobeat: 0.08, lachit: 0.35, lactangle: 0.3, lacfall: 0.3, krsburst: 0.7, krsfly: 0.25, krsup: 0.25, hdgprick: 0.7, hdgouch: 0.8, hdggrow: 0.25, hdgtear: 0.15, skplash: 0.8, skpbeat0: 0.12, skpbeat1: 0.12, molburst: 0.3, molall: 0.3, kolbig: 0.3, kolclang: 0.7, kolstrike: 0.6, kolroll: 0.2, uhvland1: 0.3, uhvfling1: 0.12, uhvoven: 0.3, uhvshut: 0.15, uhvblow0: 0.4, uhvblow1: 0.5, dwnflood: 0.35, mlkbutter: 0.4, mlkdrop: 0.12, lodcast: 0.35, lodhit: 0.3, sphup: 0.25, sphslam: 0.7, sphcrumble: 0.3, stlfall: 1, stlkick: 0.45, stlstep0: 0.15, stlstep1: 0.15, pytpay: 0.3, pavhoof: 0.55, bowgold: 0.3, bowloose1: 0.15, snzboo: 0.5, snzelite: 0.25, snzboss: 0.7, kasboom0: 0.4, kasboom1: 0.7, flxreap: 0.5, flxwrath: 0.6, flxslash: 0.2, shirttear: 0.4, swnturn: 0.45, vltheap: 0.6, vltouch: 0.7, spdboom: 0.6, spdouch: 1.0, spdmiss: 0.15, thbdrop: 0.7, thbwin: 0.6, thbhit0: 0.3, thbhit1: 0.3, thbhit2: 0.3, thbmiss: 0.6, mitput: 0.25, mitward: 0.3, mitlast: 0.35, mithit0: 0.12, mithit1: 0.12, mithit2: 0.15, mitburst: 0.8, bynchain: 0.4, grdhard0: 0.45, grdhard1: 0.45, grdhard2: 0.45, grdhard3: 0.45, grdhard4: 0.45, grdstamp: 0.35, crnroad: 0.8, sauclang: 0.6, jinout: 0.3, jinclap: 0.7, jinsmite: 0.9, anvup: 0.5, anvhit0: 0.5, anvhit1: 0.7, anvclang0: 0.8, anvclang1: 0.9, anvclang2: 1, anvclang3: 1.3, anvthx: 0.6, chmfirst: 0.5, chmfall: 0.6, chmland: 0.2, mntpull: 0.6, mntfall2: 0.5, clewcatch: 0.3, clewhit0: 0.15, clewhit1: 0.15, clewhit2: 0.2, goatbutt0: 0.25, goatbutt1: 0.5, goatbig: 0.6, goatland: 0.12, goatstamp: 0.9, domring: 0.3, domboom: 0.9, domfall0: 0.12, domfall3: 0.12, domfall6: 0.14, domglass0: 0.12, domglass4: 0.14, depsit: 0.25, deppost0: 0.2, deppost1: 0.22, deppost2: 0.24, deppost3: 0.26, deppost4: 0.35, depback: 0.3, turpop: 0.35, turland: 0.9, turgrown: 0.2, vlkstab: 0.2, vlkspring: 0.2, vlkbite: 0.5, vlkpull: 0.3, vlkdown: 0.7, sawup: 0.4, sawtap: 0.2, sawthrow0: 0.45, sawthrow1: 0.7, sawthrow2: 1, sawrich: 0.5, grfspin1: 0.6, grfspin0: 0.3, grfup: 0.5, blnkick: 0.4, blnbang: 1, combgrow: 0.4, combfall: 1.1, clackman1: 0.2, clackman2: 0.5, clackbear1: 0.25, clackbear2: 0.6, kubarwake: 1.2, chinawhole: 1, chinabreak6: 0.3, chinabreak7: 0.4, lgseven: 1.8, lgstep3: 0.3, lgstep4: 0.4, lgstep5: 0.5, stoveburst: 1.7, stovebite: 1, stoveshut: 0.4, orgup: 0.6, orggold: 0.8, orgfull: 1.6, orgfall: 0.7, apthome: 0.8, aptout: 0.4, aptbite: 0.4, lapout: 1, lapback0: 0.3, lapback1: 0.5, clothshake: 1.3, clothtie: 0.3, mimebreak: 0.9, mimebump: 1.1, mimeburst: 0.7, gateslam: 1.5, gateshut: 0.8, gatestand: 0.6, gatefall: 1.6, gatebreach: 1.4, oddburn0: 0.7, oddburn1: 0.7, oddhit: 0.8, doorslam: 1.1, doorknock2: 0.2, beadsnap: 0.5, talebite: 0.4, talebonk: 0.5, pilestart: 0.5, pilekick: 0.8, pileend: 0.6, pileendbig: 1.6, fernpot: 0.8, fernbig: 1.4, castlehop: 0.25, castlerun: 0.6, castlecrush: 0.45, castlejam: 1.2, castlecrack: 2.4, castlehit: 1.4, hutstep: 0.45, hutkick: 0.5, hutsit: 2.6, giantup: 0.8, giantset: 0.6, giantlean: 1.6, giantbump: 1, giantthud: 2.6, matopen0: 0.5, matopen1: 0.4, matopen2: 0.35, mattread: 0.6, matburst: 0.35, vankahit2: 0.35, vankaspin: 0.6, vankathump: 1.1, soloend: 0.4, cometwhip: 0.8, salburst0: 0.5, salburst1: 0.5, salburst2: 0.5, salbird: 0.9, goosescare: 0.8, goosehit: 0.3, goosebite: 0.8, bkhslide0: 0.5, bkhslide1: 0.5, bkhslide2: 0.6, bkhslide3: 0.6, bkhslide4: 0.7, bkhsong: 2, bkhsing: 1.4, bkhup: 0.8, beltland: 0.8, beltgrab: 1.6, toyburst: 2, yokepour: 0.6, quiltland: 0.8, swordspin: 0.4, swordfull: 0.8, swordstick: 1.4, rugland: 0.8, rugthud: 0.6, rugend: 1.4, smanstick: 1.2, smanstand: 1.4, starehit: 2, stareturn: 1.6, swapland: 1.4, zodflare: 0.5, zodflarebig: 1.2, seineland: 0.6, seineburst: 1.2, seineburstbig: 2.8, taborfall: 1, mortarland: 3.5, dewbite: 1.5, dewbloom: 1, samboil: 1.2, drakehatch: 2, helmkick: 0.6, dwfall: 2.5, ploughringbig: 1, molebite: 1.2, rewindbreak: 0.8, pendthud: 1.5, pendhurt: 2, leopardhit: 1.5, lochit: 1.8, packbite: 1.5, packcrash: 1, shaftout: 1.2, shaftfall: 0.8, hurlland: 1, shackle: 1, shacksnap: 0.8, saphit: 1.5, saptrip: 0.5, gyrehit: 1.2, conehit: 1.2, charmbreak: 1.5, thunderbolt: 2.5, thunderhit: 1.2, cacheopen: 2, blasthit: 1.2, roped: 1, geyserblow: 0.8, geyserland: 1.2, moonrise: 1.5, millthud: 1.5, millkickbig: 0.8, millbreak: 1.2, dam: 1.2, thickfull: 1.5, numbed: 1, rambig: 1.5, ram: 0.6, sailend: 1.5, sailboard: 1, whirlhit: 2, watchheld: 2, gasboom: 2.5, gashit: 2, gasboomfar: 0.6, boulderland: 2.5, boulderhit: 2, blowhit: 1.5, wispdone: 2, ringhit: 2, ringwave: 0.6, riftcrack: 1, riftopen: 3, rifthit: 2, mucked: 2, heelhit: 1.5, avalanche: 1, avalgo: 2.5, avalhit: 4, wellburst: 1, shieldbreak: 1, songcut: 2, snared: 2, erupt: 3, snowhit: 3, hooked: 2, mimic: 2, hammer: 1.5, runeburst: 0.8, herdgo: 3, meteornear: 3, caveup: 1.5, cavein: 7, funnel: 2, caveinfar: 3, gemburst: 1.5, slam: 6, vow: 3, vowkept: 4, burst: 3, wardbreak: 2, scroll: 4, drum: 2, finale: 6, lordcome: 5, revenge: 1, enrage: 5, guardrage: 4, powder: 1, lordrise: 5, lordrush: 3, lordwave: 4, lordstep: 3, victory: 8, thiefdown: 3, lorddown: 8, lordback: 6, endless: 4, dusk: 3, revive: 6, hurt: 3, boss: 5, bossdown: 8, gameover: 6, swarm: 2, evolve: 6, elitedown: 4 };
const BANNERS = {
  snzbless2: ['Будь здоров!', 'good'],   // Чих к правде: thirty of them after one of his
  eglbig: ['Третий раз подряд: вдвое!', 'good'],   // Орёл или решка
  gstguest: ['Гость на порог!', 'good'],   // Упала вилка
  dwnflood: ['Третьи петухи! Заря!', 'good'], dwnmiss: ['Заря погасла', ''],   // Третьи петухи
  crncatch: ['Колесом дорога!', 'good'],   // Журавлиный клин
  muhtake: ['Мухобойка!', 'good'],
  emltake: ['Емелина печь!', 'good'],
  kosopen: ['Кощеев ларец!', 'good'],
  btrtake: ['Тридцать три богатыря!', 'good'],
  dvotake: ['Двое из сумы!', 'good'],
  mlktake: ['Молочная река, кисельные берега!', 'good'],   // Крынка молока
  mlkbutter: ['Сбили масло!', 'good'],
  kastake: ['Горшочек, вари!', 'good'],   // Горшочек каши
  kasripe: ['Каша поспела: беги к горшочку!', 'good'],
  kasstop: ['Горшочек, не вари!', 'good'],
  kasover: ['Каша убежала…', 'bad'],
  kaseat: ['Наелся каши: бьёт сильнее', 'good'],
  kasraw: ['Мало каши ел…', 'bad'],
  sautake: ['Катись, яблочко, по блюдечку!', 'good'],   // Яблочко на блюдечке
  sauripe: ['Яблоко налилось: бьёт сильнее, вылечит лучше', 'good'],
  forkmight: ['Дорога меча: урон +50% на 20 секунд', 'good'],   // Распутье
  forkgold: ['Дорога злата: клад твой, но враги уже идут', 'boss'],
  forkmend: ['Дорога жизни: +30 здоровья, но удары слабее', 'good'],
  swarm: ['Стая налетает!', ''],
  closewarn: ['Сумрак смыкается: зайди в новое кольцо', ''],
  moonrise: ['Восходит кровавая луна: враги злее, кристаллы крупнее', ''],
  fairyup: ['Вырос ведьмин круг: постой в нём', 'good'],
  thunderup: ['Сухая гроза: молния подожжёт траву', 'boss'],
  wispup: ['Над топью зажёгся болотный огонёк: догони его', 'good'],
  murkup: ['Болотный морок: в тумане враги теряют тебя из виду', 'good'],
  murkout: ['Туман рассеялся', ''],
  wispdone: ['Болотный газ вспыхнул по всему пути', 'good'],
  fairydone: ['Ведьмин круг проснулся и оставил сундук', 'good'],
  bossdown: ['Страж повержен! Забери сундук', 'good'],
  horn: ['Дозорный протрубил: встаёт гарнизон', 'boss'],
  hornstop: ['Дозорный не дотрубил', 'good'],
  magnet: ['Звёздный компас: весь опыт к тебе', 'good'],
  scroll: ['Громовой свиток: гром по врагам', 'good'],
  freeze: ['Ледяная печать: враги застыли', 'good'],
  drum: ['Боевой барабан: оружие в полтора раза быстрее', 'good'],
  flies: ['Банка светлячков: жалят врагов вокруг', 'good'],
  ward: ['Рябиновый оберег: отведёт три удара', 'good'],
  key: ['Ржавый ключ: где-то рядом тайник, беги по золотой стрелке', 'good'],
  cacheopen: ['Тайник открыт: сундук и монеты', 'good'],
  cachelost: ['Тайник ушёл в землю', ''],
  charmbreak: ['Камень разбит: заговор с элиты снят', 'good'],
  depback: ['Вернулся! Пути не будет', 'bad'],
  chinawhole: ['Весь сервиз вдребезги! К счастью', 'good'],
  irispass: ['Под радугой: 6 секунд урон +30%', 'good'],
  lgon: ['Сапоги-скороходы! Скачи по толпе', 'good'],
  tursow: ['Репка! Подпусти врагов, пусть тянут', 'good'], turprize: ['Вдесятером вытянули: сундук!', 'good'],
  cloth: ['Скатерть-самобранка! Беги, она стелется следом', 'good'], clothprize: ['Пир на весь мир: сундук!', 'good'],
  fern: ['Цвет папоротника! Беги и не оглядывайся', 'good'], fernout: ['Оглянулся: цвет погас', ''], fernpot: ['Клад открылся!', 'good'], fernbig: ['Клад открылся: золото и сундук!', 'good'],
  salute: ['Потешные огни! Обойди толпу', 'good'], salbird: ['Жар-птица!', 'good'],
  sword: ['Меч-кладенец! Иди на врагов', 'good'],
  seinecast: ['Невод! Тащи его через толпу', 'good'],
  mortarup: ['Летучая ступа: никто не достанет!', 'good'],
  mirage: ['Морок: враги идут к двойнику', 'good'],
  chalk: ['Обережный мел: враги не переступят черту', 'good'],
  elitedown: ['Элита повержена! Забери сундук', 'good'],
  evolve: ['Оружие переродилось!', 'good'],
  guardrage: ['Страж в ярости: бьёт чаще', 'boss'],
  revive: ['Второе дыхание!', 'good'],
  dusk: ['Сумерки сгущаются: враги сильнее', 'boss'],
  finale: ['Из тени поднимается Владыка сумерек!', 'boss'],
  lordrise: ['Владыка бросается напролом!', 'boss'],
  enrage: ['Владыка в ярости!', 'boss'],
  victory: ['Рассвет! Рубеж выстоял', 'good'],
  thief: ['Сорока-воровка с кладом! Догони', ''],
  thiefdown: ['Клад отбит!', 'good'],
  thiefgone: ['Сорока улетела с кладом', ''],
  rain: ['Огненный дождь! Уходи из тёмных кругов', 'boss'],
  rainend: ['Огненный дождь стих', ''],
  riftcrack: ['Земля трескается! Сойди с трещины', 'boss'],
  caveup: ['Обвал! Беги из-под трещин', 'boss'],
  gasup: ['Гремучий газ! Не стой в облаке, когда бьёшь', 'boss'],
  funnelup: ['Пески поют! Держись края воронки', 'boss'],
  blizzardend: ['Метель утихла', ''],
  avalanche: ['Лавина! Встань под скалой', 'boss'],
  avalend: ['Лавина сошла', ''],
  herd: ['Сумеречное стадо! Уйди с полосы', 'boss'],
  tide: ['Прилив! Трясина разливается', 'boss'],
  tideend: ['Вода спадает', ''],
  alarm: ['Набат! Враги звереют, но опыта вдвое', 'boss'],
  watchup: ['Вспыхнул сторожевой костёр: не дай его затоптать', 'good'],
  sailup: ['Ветер пригнал песчаную ладью: встань на неё', 'good'],
  millup: ['С мельницы сорвался жернов: толкни его в толпу', 'good'],
  pendup: ['С арки опускается маятник-секира: веди толпу под лезвие', 'good'],
  geyserup: ['Из трещин встали гейзеры: встань на бурлящий', 'good'],
  springup: ['Из-под снега забил горячий источник: войди в воду, она лечит', 'good'],
  veinup: ['Из пола встала самоцветная жила: бей её или копай', 'good'],
  shaftup: ['Открылись две старые штольни: нырни в одну, выйдешь из другой', 'good'],
  shaftfall: ['Штольни обвалились', ''],
  veingone: ['Жила ушла под землю', ''],
  springgone: ['Источник затянуло льдом', ''],
  sailgone: ['Ветер унёс ладью', ''],
  dwup: ['Из тумана вышел сухостой: свали его на врагов', 'good'],
  dwgone: ['Сухостой ушёл в туман', ''],
  kchup: ['На поляне качели', 'good'],
  krvup: ['Во ржи каравай', 'good'], krvfull: ['Всё в лад! Выбирай', 'good'],
  trlup: ['Из-под пола встают рельсы', 'good'],
  jstup: ['Призрачный рыцарь зовёт на турнир', 'good'],
  jstwin: ['Рыцарь выбит из седла!', 'good'],
  jstlose: ['Рыцарь победил, конь ускакал', 'bad'],
  krsup: ['Изо льда поднялась карусель: раскрути сани', 'good'],
  krsgift: ['Сани смели толпу: у столба сундук', 'good'],
  krsgone: ['Карусель ушла под лёд', ''],
  sphup: ['Из песка встал сфинкс: ответь на его загадки', 'good'],
  sphgift: ['Все загадки отгаданы: сфинкс оставил сундук', 'good'],
  sphbored: ['Сфинкс не дождался ответа и ушёл в песок', ''],
  swnup: ['На кувшинке ждёт лягушка в венце: принеси ей стрелу', 'good'],
  swnlost: ['Лягушка не дождалась стрелы и нырнула', ''],
  swnturn: ['Шкурка спала: пляшет Царевна-лягушка!', 'good'],
  swngift: ['Царевна оставила тебе сундук и зелье', 'good'],
  dewup: ['Раскрылась росянка: накорми её врагами, но не собой', 'good'],
  dewbloom: ['Росянка сыта и расцвела!', 'good'],
  dewgone: ['Росянка увяла', ''],
  orgup: ['Из пола растёт Хрустальный орган! Лови его ноты', 'good'],
  orgend: ['Орган доиграл и оставил сундук', 'good'],
  orgfull: ['Ни одной ноты мимо! Орган поёт во все трубы', 'good'],
  orgpoor: ['Орган смолк: слишком много нот разбилось', ''],
  orghush: ['Орган смолк: слушать его некому', ''],
  gateup: ['Встают ворота заставы! Пробеги сквозь них', 'good'],
  gatechest: ['С башни упал сундук гарнизона!', 'good'],
  hutup: ['Избушка на курьих ножках! Обеги её и встань перед дверью', 'good'],
  hutsit: ['Избушка села передом к тебе! Лови пирожки', 'good'],
  bkhup: ['Бархан! Пробеги по гребню: песок засыплет врагов', 'good'],
  bkhsong: ['Дюна поёт! Под песком открылся сундук', 'good'],
  bkhsing: ['Дюна поёт! Но засыпано меньше шести врагов: сундука нет', 'good'],
  smanfound: ['Снежный ком! Кати его перед собой: он растёт', 'good'],
  smanstand: ['Снеговик готов!', 'good'],
  anvup: ['Небесная кузня! Заведи молот на наковальню, пока железо горячо', 'good'],
  flxask: ['Полудница просит: «Расскажи мне про лён»', 'good'],
  flxdone: ['Сказ досказан: Полудница косит за тебя!', 'good'],
  flxwrath: ['Полудница не дослушала сказ: берегись её серпа!', 'bad'],
  jinserve: ['«Слушаю и повинуюсь!» Три желания твои', 'good'],
  anvkey: ['Ключ откован! Сундук твой', 'good'],
  anvcold: ['Железо остыло, кузня ушла', 'bad'],
  drakeup: ['Драконье яйцо в пепле! Подбери и согрей его у лавы', 'good'],
  drakehatch: ['Вылупился дракончик!', 'good'],
  drakecold: ['Яйцо занесло пеплом', ''],
  sawup: ['Подкидная доска! Дождись, пока враги рассядутся, и прыгни на верхний конец', 'good'],
  sawrich: ['Бревно раскололось, а в нём сундук!', 'good'],
  samup: ['Самовар косарей! Собери пять шишек вокруг него', 'good'],
  samboil: ['Самовар закипел!', 'good'],
  samtea: ['Чай готов: подойди и выпей', 'good'],
  samcold: ['Самовар остыл', ''],
  rickup: ['В ржи встала скирда: заведи врагов в сено и подожги', 'good'],
  ricklit: ['Скирда вспыхнула!', 'good'],
  rickgone: ['Ветер разнёс скирду', ''],
  ploughup: ['В ржи встала призрачная соха: возьмись за неё', 'good'],
  ploughgone: ['Соха растаяла в ржи', ''],
  lshadeup: ['Солнце садится: твоя долгая тень держит врагов', 'good'],
  caravanup: ['По дюнам бредёт призрачный караван: пройди сквозь верблюдов', 'good'],
  caravangone: ['Караван растаял в дюнах', ''],
  watchheld: ['Костёр устоял: сигнальный огонь!', 'good'],
  watchout: ['Мертвецы затоптали костёр', ''],
  trader: ['Пришёл торговец! Ищи стрелку', 'good'],
  captive: ['У края экрана пленный стрелок! Ищи зелёную стрелку', 'good'],
  captivefree: ['Стрелок свободен и идёт с тобой', 'good'],
  captivebye: ['Стрелок уходит и оставляет кошель', 'good'],
  captivegone: ['Пленник выпутался сам и ушёл', ''],
  starfall: ['Падает звезда! Подбери осколок, пока не погас', 'good'],
  starfade: ['Звёздный осколок погас', ''],
  alarmend: ['Набат стих', ''],
  altarup: ['Поднялся древний алтарь', ''],
  vowkept: ['Обет исполнен! Сундук твой', 'good'],
  vowbroken: ['Обет не исполнен, алтарь рассыпался', ''],
  endless: ['Вечная ночь: враги не кончатся и крепнут с каждой минутой', 'boss'],
  lordback: ['Владыка сумерек вновь встаёт из тени!', 'boss'],
  nightdeep: ['Ночь крепнет: враги сильнее с каждой минутой', 'boss'],
  lorddown: ['Владыка снова пал! +150 золота', 'good'],
};
// the newest elite's gift names the banner: «Взрывная элита несёт сундук»
function newestGift() {
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const e = game.enemies[i];
    if (e.elite && !e.illusion && e.trait && CONFIG.elite.traits[e.trait]) return e.trait;
  }
  return null;
}
function eliteName() { const tr = newestGift(); return tr ? CONFIG.elite.traits[tr].name : 'Элитный враг'; }
let bannerTimer = 0, bannerHold = 0, bannerRank = 0, bannerWait = null, bannerWaitT = 0;
const BANNER_RANK = { boss: 2, rec: 1, good: 1 };   // an alarm outranks good news, good news a plain word
// a banner stays up at least 1.5 s before a lesser one takes its place: «Пробудился Каменный страж» used to give way
// to «Звёздный осколок погас» within a second. The lesser one waits (the latest of them) and shows after
// Погоня за рекордом: the records a run is chasing, taken as it starts (kept in the save, so a reload chases the same):
// the best time on this map while it is under the Lord's hour, and the most foes and the highest level of any run.
// A first run has none and passes nothing, as on the results screen
function chaseBase(g) {
  const mr = ((meta.recs || {}).maps || {})[g.mapId], top = runRecords(meta);
  return { t: mr && mr.runs && mr.best >= CONFIG.chase.from && mr.best < CONFIG.finale.at ? mr.best : 0, k: (top.k || {}).v || 0, lv: (top.lv || {}).v || 0, done: [], at: -1 };
}
const chaseClock = t => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
let chaseShown = '';
// in the last `lead` seconds before the map's best time a gold line under the clock counts down («до рекорда 0:47»);
// past it the clock flashes gold, a banner and a fanfare, and the line says «новый рекорд!» for `hold` s. Beating the
// most foes or the highest level of any run gets a pop-up
function chaseTick(g) {
  const c = g.chase, C = CONFIG.chase;
  let txt = '', won = false;
  if (c && !g.over) {
    if (c.t && !c.done.includes('t') && !g.endless) {
      const left = c.t - g.t;
      if (left < 0) {
        c.done.push('t'); c.at = g.t;
        if (mode === 'play') {
          showBanner(`Новый рекорд карты: ${MAPS[g.mapId].name}!`, 'rec');
          sfx.play('record');
          const el = $('timer'); el.classList.remove('rec'); void el.offsetWidth; el.classList.add('rec');
        }
      } else if (left <= C.lead) txt = 'до рекорда ' + chaseClock(left);
    }
    if (c.at >= 0 && g.t - c.at < C.hold) { txt = 'новый рекорд!'; won = true; }
    for (const [k, v, pic, name, val] of [['k', g.kills, icon('iSkull'), 'врагов за забег', fmtNum], ['lv', g.level, spritePic('gemBlue'), 'уровня', x => x]]) {
      if (!c[k] || c.done.includes(k) || v <= c[k]) continue;
      c.done.push(k);
      toasts.push(`<img src="${pic}" alt=""><span><b>Новый рекорд ${name}</b><i>Прежний: ${val(c[k])}. Посмотреть в Летописи</i></span>`);
      if (!toastBusy) nextToast();
    }
  }
  if (txt !== chaseShown) {
    chaseShown = txt; const el = $('chase');
    el.textContent = txt; el.hidden = !txt;
    if (won !== el.classList.contains('won')) el.classList.toggle('won', won);
  }
}

// the last minute before the Lord: a banner as 14:00 strikes, the clock turns crimson, and in the last ten seconds it
// beats once a second. Only a clock that runs past 14:00 raises the banner (a reload after it does not)
let clockG = null, clockT = 0, clockMode = '', clockBeat = 0;
function lordClock(g) {
  const at = CONFIG.finale.at, left = at - g.t;
  if (clockG !== g) { clockG = g; clockT = g.t; }
  if (!g.finale && clockT < at - 60 && g.t >= at - 60 && mode === 'play') showBanner('Минута до Владыки сумерек', 'boss');
  clockT = g.t;
  const m = g.finale || g.over || left > 60 ? '' : left <= 10 ? 'last near' : 'near';
  const el = $('timer');
  if (m !== clockMode) { clockMode = m; el.className = m; }
  const beat = m === 'last near' ? Math.ceil(left) : 0;
  if (beat !== clockBeat) { clockBeat = beat; if (beat) { el.classList.remove('beat'); void el.offsetWidth; el.classList.add('beat'); } }
}

// Колесо года: the seasons by name, and what each gives (the banner as it turns)
const YEAR_NAMES = ['Весна', 'Лето', 'Осень', 'Зима'];
const YEAR_GIFTS = ['здоровье +1 в секунду', 'урон +25%', 'опыта +30%', 'враги на 15% медленнее'];
function showBanner(text, cls) {
  const b = $('banner'), now = performance.now(), rank = BANNER_RANK[cls] || 0;
  if (!b.hidden && now < bannerHold && rank < bannerRank) {
    bannerWait = [text, cls]; clearTimeout(bannerWaitT);
    bannerWaitT = setTimeout(() => { const w = bannerWait; bannerWait = null; if (w && !['menu', 'dying', 'over'].includes(mode)) showBanner(...w); }, bannerHold - now);
    return;
  }
  bannerHold = now + 1500; bannerRank = rank;
  b.textContent = text; b.className = cls; b.hidden = false;
  void b.offsetWidth; b.classList.add('show');
  if (!$('toast').hidden) placeToast();   // a pop-up on screen steps down below the banner
  coverMark();
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { b.hidden = true; coverMark(); }, 2600);
}

// the theme under a fight: the Lord's once he has come, the guardian's while one of the
// map's guardians is up, else the map's day or dusk theme
const guardUp = g => g.enemies.some(e => e.boss && !e.dead && e.hp > 0 && !ENEMIES[e.type].final);
const lordUp = g => g.enemies.some(e => !e.dead && e.hp > 0 && ENEMIES[e.type].final);
// Вечная ночь has a theme of its own; the Lord's comes back with him each time he rises again
const fieldMusic = g => g.endless ? (lordUp(g) ? 'finale' : 'night') : g.finale ? 'finale' : guardUp(g) ? 'guard' : mapMusic(g, g.dusk ? 'dusk' : 'run');

function handleEvents() {
  for (const ev of game.events) {
    sfx.play(ev);
    if (EV_MET[ev]) metEvent(ev);
    if (ev === 'dusk' || ((ev === 'boss' || ev === 'bossdown') && !game.over && !game.won)) sfx.music(fieldMusic(game));   // a guardian up keeps its theme past dusk
    else if (ev === 'finale') sfx.music('finale');
    else if (game.endless && (ev === 'endless' || ev === 'lordback' || ev === 'lorddown')) sfx.music(fieldMusic(game));
    if (ev === 'streakmark') { const k = $('streak'); k.classList.remove('pop'); void k.offsetWidth; k.classList.add('pop'); }
    if (ev === 'nightgrow') { const k = $('nightk'); k.classList.remove('tick'); void k.offsetWidth; k.classList.add('tick'); }
    else if (ev === 'gameover' || ev === 'victory') sfx.music(null);
    if (ev === 'coin') flyCoin();
    if (ev === 'bossdown') { fallT = 0; fallP = FALL; }
    else if (ev === 'elitedown' && (fallT < 0 || fallP === FALL_ELITE)) { fallT = 0; fallP = FALL_ELITE; }   // never cuts a guardian's fall short
    if (ev === 'hurt') sfx.buzz(35);
    else if (ev === 'gameover' || ev === 'revive') sfx.buzz(180);
    if (ev === 'gameover' && game.hero.hp <= 0) setTimeout(() => sfx.footfall(1), 320);   // the body hits the ground as he topples (see fallenHero)
    if (SHAKE[ev] && opts.shake) renderer.shake(SHAKE[ev]);
    if (BANNERS[ev]) showBanner(...BANNERS[ev]);
    else if (ev === 'elite') { showBanner(eliteName() + ' несёт сундук', ''); metGift(newestGift()); }
    else if (ev === 'boss') showBanner('Пробудился ' + ENEMIES[game.boss ? game.boss.type : MAPS[game.mapId].boss].name, 'boss');   // each map's own guardian
    else if (ev === 'herdend') showBanner(game.herdEv ? `Стадо умчалось. Растоптано врагов: ${game.herdEv}` : 'Стадо умчалось', game.herdEv ? 'good' : '');
    else if ((ev === 'cavein' || ev === 'caveinfar') && game.caveEv) showBanner(`Под завалом врагов: ${game.caveEv}`, 'good');
    else if ((ev === 'gasboom' || ev === 'gasboomfar') && game.gasEv >= CONFIG.gas.banner) showBanner(`Газ рванул: врагов ${game.gasEv}`, 'good');
    else if (ev === 'funnelshut' && game.funnelEv) showBanner(`Воронка проглотила врагов: ${game.funnelEv}`, 'good');
    else if (ev === 'lshadeend') { const v = game.lshade; showBanner(v && v.held ? `Солнце село. Тень удержала врагов: ${v.held}` : 'Солнце село', v && v.held ? 'good' : ''); }
    else if (ev === 'dwfall') { const k = game.dw; showBanner(k && k.kills ? `Сухостой рухнул и придавил врагов: ${k.kills}` : 'Сухостой рухнул', k && k.kills ? 'good' : ''); }
    else if (ev === 'rickout') { const k = game.rick; showBanner(k && k.set ? `Скирда сгорела. Огонь перекинулся на врагов: ${k.set}` : 'Скирда сгорела', k && k.set ? 'good' : ''); }
    else if (ev === 'ploughend') { const p = game.plough; showBanner(p && p.rings ? `Соха рассыпалась. Колец: ${p.rings}, сожжено врагов: ${p.kills}` : 'Соха рассыпалась', p && p.rings ? 'good' : ''); }
    else if (ev === 'sailend') { const b = game.sail; showBanner(b && b.rams ? `Ладья рассыпалась. Протаранено врагов: ${b.rams}` : 'Ладья рассыпалась', b && b.rams ? 'good' : ''); }
    else if (ev === 'blizzard') showBanner(`Метель! Ветер дует ${game.windDir > 0 ? 'вправо' : 'влево'}`, 'boss');
    else if (ev === 'vow' && game.vow) showBanner(`Обет: победи ${game.vow.need} врагов за ${CONFIG.altar.time} с`, 'boss');
    if (ev === 'kill') wantTip('gems', 0.6);
    else if (ev === 'hurt') wantTip('dash', 0.8);
    else if (ev === 'rain') wantTip('meteor', 1.2);
    else if (ev === 'caveup') wantTip('cavein', 0.1);
    else if (ev === 'gasup') wantTip('gas', 0.6);
    else if (ev === 'geyserup') wantTip('geyser', 0.6);
    else if (ev === 'springup') wantTip('hotspring', 0.6);
    else if (ev === 'veinup') wantTip('vein', 0.6);
    else if (ev === 'shaftup') wantTip('shaft', 0.6);
    else if (ev === 'orgup') wantTip('organ', 0.6);
    else if (ev === 'veinheart') showBanner('Жила выработана до сердца', 'good');
    else if (ev === 'funnelup') wantTip('funnel', 0.1);
    else if (ev === 'fairyup') wantTip('fairy', 0.4);
    else if (ev === 'thunderup') wantTip('thunder', 0.4);
    else if (ev === 'wispup') wantTip('wisps', 0.4);
    else if (ev === 'murkup') wantTip('murk', 1.5);
    else if (ev === 'seineland') wantTip('seine', 0.4);
    else if (ev === 'blnfull') wantTip('balloon', 0.1);   // Надутая элита
    else if (ev === 'phoset') wantTip('photo', 0.3);   // Элита-светописец
    else if (ev === 'gspgo') wantTip('gossip', 0.3);   // Элита-сплетница
    else if (ev === 'wepcry') wantTip('weep', 0.5);   // Элита-несмеяна
    else if (ev === 'brsgo') wantTip('brush', 0.5);   // Элита-рисовальщица
    else if (ev === 'skpcall') wantTip('rope', 0.7);   // Элита со скакалкой
    else if (ev === 'stlup') wantTip('stilt', 0.7);   // Элита на ходулях
    else if (ev === 'thbmix0') wantTip('thimble', 0.1);   // Элита-напёрсточница
    else if (ev === 'mntlie') wantTip('mantle', 0.1);   // Элита в мантии
    else if (ev === 'combgrow') wantTip('comb', 0.4);   // Гребень Яги
    else if (ev === 'mitland') wantTip('mitten', 0.2);   // Рукавичка
    else if (ev === 'rodbite') wantTip('rod', 0.05);   // Удочка
    else if (ev === 'seaopen') wantTip('sea', 0.1);   // Море в бутылке
    else if (/^uzdon/.test(ev)) wantTip('uzda', 0.1);   // Уздечка
    else if (ev === 'zhmspin') wantTip('zhmur', 0.1);   // Платок для жмурок
    else if (/^molgiggle/.test(ev)) wantTip('apple', 0.2);   // Молодильное яблоко
    else if (ev === 'pytgrab') wantTip('pyatak', 0.2);   // Неразменный пятак
    else if (ev === 'clewroll') wantTip('clew', 0.2);   // Клубок-путеводник
    else if (ev === 'bynfull0' || ev === 'bynfull1') wantTip('bayun', 0.2);   // Кот учёный
    else if (ev === 'divstick1') wantTip('divo', 0.2);   // Птичница
    else if (ev === 'scpslip1') wantTip('scamp', 0.1);   // Пострел
    else if (ev === 'lshup1') wantTip('leshy', 0.1);   // Леший
    else if (ev === 'crkmade2') wantTip('crock', 0.1);   // Горшеня
    else if (ev === 'kolnote0' || ev === 'kolnote1') wantTip('kolob', 0.1);   // Колобок
    else if (ev === 'pavroad0' || ev === 'pavroad1' || ev === 'pavroad2') wantTip('pave', 0.1);   // Китоврас
    else if (ev === 'goatset') wantTip('goat', 0.2);   // Коза-дереза: her horns are down
    else if (ev === 'clackfull') wantTip('clack', 0.2);   // Игрушечник: the bars are drawn
    else if (ev === 'papcrease0') wantTip('paper', 0.05);   // Чистый лист
    else if (ev === 'pantoss0') wantTip('pan', 0.05);   // Сковорода
    else if (ev === 'oxogo') wantTip('oxo', 0.05);   // Крестики-нолики
    else if (ev === 'rshland') wantTip('resheto', 0.05);   // Решето
    else if (ev === 'sklback') wantTip('skalka', 0.05);   // Скалка
    else if (ev === 'uhvtake0') wantTip('uhvat', 0.1);   // Ухват
    else if (ev === 'bowdraw') wantTip('bow', 0.1);   // Тугой лук
    else if (ev === 'grdset') wantTip('gorodki', 0.1);   // Городки
    else if (ev === 'domup2') wantTip('domino', 0.2);   // Каменное домино: the third slab stands behind him
    else if (ev === 'kubarslow') wantTip('kubar', 0.2);   // Кубарь: it has slowed down
    else if (ev === 'lgon') wantTip('league', 0.6);   // Сапоги-скороходы
    else if (ev === 'kastake') wantTip('kasha', 0.8);   // Горшочек каши
    else if (ev === 'muhtake') wantTip('swatter', 0.8);   // Мухобойка
    else if (ev === 'emltake') wantTip('emelya', 0.8);   // Емелина печь
    else if (ev === 'kosopen') wantTip('koschei', 0.6);   // Кощеев ларец
    else if (ev === 'btrtake') wantTip('knights', 0.8);   // Тридцать три богатыря
    else if (ev === 'dvotake') wantTip('suma', 0.8);   // Двое из сумы
    else if (ev === 'mlktake') wantTip('milk', 0.8);   // Крынка молока
    else if (ev === 'sautake') wantTip('saucer', 0.8);   // Яблочко на блюдечке
    else if (ev === 'turgrown') wantTip('turnip', 0.3);   // Репка
    else if (ev === 'snzitch') wantTip('sneeze', 0.9);   // Чих к правде
    else if (ev === 'rubturn') wantTip('inside', 0.2);   // Рубаха наизнанку
    else if (ev === 'dsygrow') wantTip('daisy', 0.2);   // Любит, не любит
    else if (ev === 'slmyawn') wantTip('slumber', 0.2);   // Летал во сне
    else if (ev === 'eglland') wantTip('eagle', 0.3);   // Орёл или решка
    else if (ev === 'gstup') wantTip('guest', 0.8);   // Упала вилка
    else if (ev === 'dwnup') wantTip('rooster', 0.8);   // Третьи петухи
    else if (ev === 'crnup') wantTip('crane', 1.6);   // Журавлиный клин
    else if (ev === 'depready') wantTip('depart', 0.3);   // Присядем на дорожку
    else if (ev === 'cloth') wantTip('cloth', 0.6);   // Скатерть-самобранка
    else if (ev === 'fern') wantTip('fern', 0.5);   // Цвет папоротника
    else if (ev === 'salute') wantTip('salute', 0.6);   // Потешные огни
    else if (ev === 'sword') wantTip('sword', 0.6);
    else if (ev === 'mortarup') wantTip('mortar', 0.8);
    else if (ev === 'mirage') wantTip('mirage', 1.2);
    else if (ev === 'chalk') wantTip('chalk', 1.2);
    else if (ev === 'gulp') wantTip('gemeater', 0.4);
    else if (ev === 'charmglance') wantTip('charm', 0.6);
    else if (ev === 'gyrechip' || ev === 'gyrehit') wantTip('gyre', 0.6);
    else if (ev === 'shackup' || ev === 'shackle') wantTip('shackle', 0.3);
    else if (ev === 'hurlup') wantTip('hurler', 0.3);
    else if (ev === 'rewindup') wantTip('rewind', 0.3);
    else if (ev === 'burrup') wantTip('burr', 0.3);
    else if (ev === 'leechon') wantTip('leech', 0.3);
    else if (ev === 'taborhush') wantTip('tabor', 0.1);
    else if (ev === 'swapup') wantTip('swap', 0.1);
    else if (ev === 'toywind' || ev === 'toygo') wantTip('toy', 0.2);
    else if (ev === 'dooropen') wantTip('door', 0.2);
    else if (ev === 'lapbat0') wantTip('lapta', 0.1);
    else if (ev === 'matopen0') wantTip('matry', 0.3);
    else if (ev === 'blizzard') wantTip('blizzard', 1.2);
    else if (ev === 'avalanche') wantTip('avalanche', 0.5);
    else if (ev === 'tide') wantTip('tide', 1.5);
    else if (ev === 'alarm') wantTip('alarm', 1.5);
    else if (ev === 'watchup') wantTip('watch', 0.6);
    else if (ev === 'sailup') wantTip('sail', 0.6);
    else if (ev === 'ploughup') wantTip('plough', 0.6);
    else if (ev === 'kchup') wantTip('swing', 0.6);
    else if (ev === 'krvup') wantTip('karavay', 0.6);
    else if (ev === 'trlup') wantTip('trolley', 0.6);
    else if (ev === 'jstup') wantTip('joust', 0.6);
    else if (ev === 'krsup') wantTip('carousel', 0.6);
    else if (ev === 'sphup') wantTip('sphinx', 0.6);
    else if (ev === 'swnup') wantTip('swans', 0.6);
    else if (ev === 'dewup') wantTip('sundew', 0.6);
    else if (ev === 'samup') wantTip('samovar', 0.6);
    else if (ev === 'sawup') wantTip('seesaw', 0.6);
    else if (ev === 'hutstand') wantTip('hut', 0.4);
    else if (ev === 'bkhup') wantTip('barkhan', 1);
    else if (ev === 'smanfound') wantTip('snowman', 0.6);
    else if (ev === 'drakeup') wantTip('drake', 0.6);
    else if (ev === 'anvup') wantTip('anvil', 0.8);
    else if (ev === 'anvnail') wantTip('anvnail', 0.05);
    else if (ev === 'rickup') wantTip('rick', 0.6);
    else if (ev === 'dwup') wantTip('deadwood', 0.6);
    else if (ev === 'lshadeup') wantTip('longshade', 0.6);
    else if (ev === 'bankshot') wantTip('banks', 0.3);
    else if (ev === 'misfire') wantTip('misfire', 0.3);
    else if (ev === 'rookpeck') wantTip('rookpeck', 0.3);
    else if (ev === 'icebreak') wantTip('thinice', 0.3);
    else if (ev === 'carrion') wantTip('carrion', 0.3);
    else if (ev === 'caravanup') wantTip('caravan', 0.6);
    else if (ev === 'caravanfull') showBanner('Караван опустел: все тюки твои', 'good');
    else if (ev === 'yearturn' && game.yearSeason >= 0) showBanner(`${YEAR_NAMES[game.yearSeason]}: ${YEAR_GIFTS[game.yearSeason]}`, 'good');   // Колесо года
    else if (ev === 'gateup') wantTip('gate', 0.6);
    else if (ev === 'millup') wantTip('mill', 0.6);
    else if (ev === 'helmfall') wantTip('helm', 0.5);
    else if (ev === 'pendup') wantTip('pendulum', 0.6);
    else if (ev === 'riftcrack') wantTip('rift', 0.3);
    else if (ev === 'raiseup') wantTip('necro', 0.6);
    else if (ev === 'wormwarn') wantTip('worm', 0.3);
    else if (ev === 'rootwarn') wantTip('rootling', 0.2);
    else if (ev === 'bristle') wantTip('hedgehog', 0.2);
    else if (ev === 'salamander') wantTip('salamander', 0.3);
    else if (ev === 'skid') wantTip('ice', 0.2);
    else if (ev === 'heelrise' || ev === 'heelnear') wantTip('heels', 0.3);
    else if (ev === 'closewarn' || ev === 'closeburn') wantTip('closing', 0.4);
    else if (ev === 'moonwarn') wantTip('moon', 0.3);
    else if (ev === 'rankup') wantTip('seasoned', 0.5);
    else if (ev === 'restless') wantTip('restless', 0.8);
    else if (ev === 'snaresee') wantTip('snares', 0.6);
    else if (ev === 'hungerlow' || ev === 'starving') wantTip('hunger', 0.3);
    else if (ev === 'pouchheavy') wantTip('pouch', 0.3);
    else if (ev === 'scar') wantTip('scars', 0.6);
    else if (ev === 'stareopen') wantTip('stare', 0.2);
    else if (ev === 'beltland') wantTip('belt', 0.1);
    else if (ev === 'giantup') wantTip('giant', 0.1);
    else if (ev === 'oddroll') wantTip('odd', 0.1);
    else if (ev === 'aptopen') wantTip('apart', 0.1);
    else if (ev === 'grfhaul') wantTip('grief', 0.1);
    else if (ev === 'chmfirst') wantTip('chasm', 0.3);
    else if (ev === 'pnkcall') wantTip('pnk', 0.5);   // «Займи пенёк»
    else if (ev === 'wrmhide') wantTip('wrm', 0.3);   // «Холодно — горячо»
    else if (ev === 'kntcall') wantTip('knt', 0.5);   // «Кто кого перетянет»
    else if (ev === 'cufshow0' || ev === 'cufshow1' || ev === 'cufshow2') wantTip('cuf', 0.2);   // «Цу-е-фа»
    else if (ev === 'hdggrow') wantTip('hedge', 0.6);   // «Живая изгородь»
    else if (ev === 'vltcall') wantTip('vault', 0.3);
    else if (ev === 'spdcatch') wantTip('spud', 0.1);
    else if (ev === 'shyrun') wantTip('shy', 0.1);
    else if (ev === 'heave') wantTip('yeti', 0.2);
    else if (ev === 'block') wantTip('shieldman', 0.2);
    else if (ev === 'hexup') wantTip('frostwitch', 0.2);
    else if (ev === 'ropenear') wantTip('trapper', 0.1);
    else if (ev === 'bannerup') wantTip('bannerman', 2);
    else if (ev === 'hookup') wantTip('angler', 0.2);
    else if (ev === 'muckup') wantTip('kikimora', 0.2);
    else if (ev === 'damup') wantTip('beaver', 0.1);
    else if (ev === 'ringtell') wantTip('ringer', 0.1);
    else if (ev === 'sapplant') wantTip('sapper', 0.1);
    else if (ev === 'stingup') wantTip('scorpion', 0.1);
    else if (ev === 'blowtell') wantTip('blower', 0.1);
    else if (ev === 'castleset') wantTip('castle', 0.1);
    else if (ev === 'stoveopen') wantTip('stove', 0.2);
    else if (ev === 'hosjet') wantTip('fireman', 0.2);
    else if (ev === 'mumtie') wantTip('mummy', 0.2);
    else if (ev === 'ermland') wantTip('ermine', 0.2);
    else if (ev === 'rakdig') wantTip('cray', 0.5);
    else if (ev === 'lacfly') wantTip('lacer', 0.3);
    else if (ev === 'lodhum') wantTip('lode', 0.2);
    else if (ev === 'mimebow') wantTip('mime', 0.2);
    else if (ev === 'whirlup') wantTip('convict', 0.1);
    else if (ev === 'siegeaim') wantTip('arbalist', 0.1);
    else if (ev === 'sunlit') wantTip('lensman', 0.1);
    else if (ev === 'jetup') wantTip('bellows', 0.1);
    else if (ev === 'mothlit') wantTip('firemoth', 0.2);
    else if (ev === 'striderin') wantTip('strider', 0.6);
    else if (ev === 'leopardcrouch') wantTip('leopard', 0.1);
    else if (ev === 'shehowl') wantTip('shewolf', 0.1);
    else if (ev === 'molerun') wantTip('mole', 0.2);
    else if (ev === 'crowhop') wantTip('scarecrow', 0.3);
    else if (ev === 'heronaim') wantTip('heron', 0.1);
    else if (ev === 'harvup') wantTip('harvester', 0.1);
    else if (ev === 'locstir') wantTip('locust', 0.1);
    else if (ev === 'goosehiss') wantTip('goose', 0.05);
    else if (ev === 'rugup') wantTip('carpet', 0.4);
    else if (ev === 'rugfall') wantTip('rug', 0.5);
    else if (ev === 'elkrage') wantTip('elk', 0.3);
    else if (ev === 'flxask') wantTip('noon', 0.2);
    else if (ev === 'jinout') wantTip('genie', 0.6);
    else if (ev === 'vlkhowl') wantTip('volkodlak', 0.4);
    else if (ev === 'toadsnap') wantTip('toadsnap', 0.3);
    else if (ev === 'lay') wantTip('brooder', 0.6);
    else if (ev === 'swellup') wantTip('bloater', 0.1);
    else if (ev === 'conethrow') wantTip('squirrel', 0.1);
    else if (ev === 'heft') wantTip('guardthrow', 0.1);
    else if (ev === 'vultureaim') wantTip('vulture', 0.1);
    else if (ev === 'sentrylit') wantTip('sentry', 0.1);
    else if (ev === 'crawlcut') wantTip('crawler', 0.1);
    else if (ev === 'faceup') wantTip('face', 0.1);
    else if (ev === 'mimic') wantTip('mimic', 0.5);
    else if (ev === 'trader') wantTip('trader', 1.2);
    else if (ev === 'captive') wantTip('captive', 1.2);
    else if (ev === 'starfall') wantTip('starfall', 1.2);
    else if (ev === 'latch') wantTip('tick', 0.3);
    else if (ev === 'herd') wantTip('herd', 0.3);
    else if (ev === 'elite') { if (tipSeen('elite')) wantTip('gifts', 2.8); else wantTip('elite', 2.8); }
    if (ev === 'gem') xpGlintAt = performance.now();
    if (ev === 'levelup') { const x = $('xpbox'); x.classList.remove('flash'); void x.offsetWidth; x.classList.add('flash'); }
  }
  game.events.length = 0;
}

let dashReq = false, dashShown = -1, nightShown = '', hudBand = '';   // a dash asked for between steps waits for the next one
// ?fps in the address: a corner readout of frames per second and the ms a frame spends simulating and drawing
const PERF = /[?&]fps\b/.test(location.search) ? { n: 0, step: 0, draw: 0, worst: 0, t0: performance.now() } : null;
function perfTick(now, a, b, c) {
  PERF.n++; PERF.step += b - a; PERF.draw += c - b; PERF.worst = Math.max(PERF.worst, c - a);
  if (now - PERF.t0 < 1000) return;
  const n = PERF.n, st = { fps: Math.round(n * 1000 / (now - PERF.t0)), step: +(PERF.step / n).toFixed(2), draw: +(PERF.draw / n).toFixed(2), worst: +PERF.worst.toFixed(1),
    foes: game ? game.enemies.length : 0, shots: game ? game.projectiles.length : 0, fx: game ? game.fx.length : 0 };
  window.__perf = st;
  if (!PERF.el) { PERF.el = document.createElement('div'); PERF.el.id = 'perf'; document.body.appendChild(PERF.el); }
  PERF.el.textContent = `${st.fps} к/с · сим ${st.step} мс · рисунок ${st.draw} мс · худший ${st.worst} мс · враги ${st.foes} · снаряды ${st.shots} · fx ${st.fx}`;
  PERF.n = PERF.step = PERF.draw = PERF.worst = 0; PERF.t0 = now;
}
// Звуки карты: the map's own air under the fight, from the first step of a run to its results (not in the menu), quiet
// while the game is paused or hidden, and off with «Погода и живность» like the weather and the critters
const AMB_ON = new Set(['play', 'choice', 'shop', 'pause', 'dying']);
function syncAmb() {
  const live = game && opts.life && AMB_ON.has(mode);
  sfx.softMusic(live && game.pnk && (game.pnk.st === 'form' || game.pnk.st === 'play' || game.pnk.st === 'rush') ? 0.15 : 1);   // «Займи пенёк»: to hear when the barrel organ stops
  sfx.ambience(live ? game.mapId || 'forest' : null, live && (game.dusk || game.challenges.some(id => CHALLENGES[id] && CHALLENGES[id].mods.dark)));
  sfx.pauseAmb(document.hidden || mode === 'pause');
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const pa = PERF && performance.now();
  let dim = 0;
  padTick(dt);
  navCheck();
  if (mode === 'play') {
    acc += dt * fallScale(dt);
    const mv = input.get();
    updateTips(dt, mv);
    if ((achT -= dt) <= 0) { achT = 0.5; checkAch(true); aimHud(); checkNewBeasts(); checkNewArms(); checkMastery(); }
    if ((saveT -= dt) <= 0) { saveT = 15; persistRun(); }
    if (input.takeDash()) dashReq = true;
    while (acc >= STEP) {
      stepGame(game, STEP, dashReq ? { ...input.get(), dash: true } : input.get());
      dashReq = false;
      acc -= STEP;
      if (game.over) { acc = 0; break; }
    }
    handleEvents();
    updateHud();
    guardSteps(dt);
    heartbeat(dt);
    if (game.over) { mode = 'dying'; dyingT = 0; input.reset(); dropSavedRun(); }
    else if (game.shop) showShop();
    else if (game.pendingLevels || game.pendingChests) {
      // let the level-up shockwave play out briefly before the cards appear
      if (burstT < 0) burstT = game.kitTurn ? 0.75 : 0.35;   // Походный мешок: the pack pops open over his head first
      if (fallT < 0) burstT -= dt;
      if (burstT <= 0) {
        burstT = -1;
        const fresh = !game.offer, i = plainOffer(game);   // only coins and bread on the cards: taken at once, no pause
        if (i >= 0) { sfx.play(game.offer[i].kind === 'heal' ? 'heal' : 'coin'); takeOffer(game, i); handleEvents(); } else showChoice(fresh);
      }
    } else if (game.omenOffer) {   // Знамения: the sky flashes, then the three omens
      if (burstT < 0) burstT = 0.6;
      burstT -= dt;
      if (burstT <= 0) { burstT = -1; showOmen(); }
    }
  } else if (mode === 'dying') {
    dyingT += dt;
    fxSystem(game, dt * 0.5);
    handleEvents();
    dim = Math.min(1, dyingT / 1.4) * (game.won && !game.endless ? 0.4 : 1);
    if (dyingT > 1.4) showGameOver();
  } else if (mode === 'menu') {
    stepGame(demo, Math.min(dt, 0.05), demoInput(demo));
    demo.events.length = 0;
  }
  if (game && mode !== 'play' && mode !== 'menu' && (game.omens || []).some(id => id === 'rush' || id === 'depart')) game.rushHoldTo = game.t + CONFIG.omen.rush.hold;   // Разбег: a card or the pause is no stop (and no rest before a journey: Присядем на дорожку)
  if ((mode === 'play') !== tip.shown) { tip.shown = mode === 'play'; $('tip').style.visibility = tip.shown ? '' : 'hidden'; }
  const shown = mode === 'menu' ? demo : game, pb = PERF && performance.now();
  renderer.draw(shown, mode === 'play' ? input.joy : null, mode === 'menu' ? 0.3 : 0.5, mode === 'over' ? (game.won && !game.endless ? 0.4 : 1) : dim);
  if (PERF) perfTick(now, pa, pb, performance.now());
  syncAmb();
  requestAnimationFrame(frame);
}

// browsers start audio only after a user gesture
const firstGesture = () => { sfx.unlock(); window.removeEventListener('pointerdown', firstGesture); window.removeEventListener('keydown', firstGesture); };
window.addEventListener('pointerdown', firstGesture);
window.addEventListener('keydown', firstGesture);

$('skull').src = icon('iSkull');
$('dashIcon').src = icon('iHaste');
$('coinIcon').src = icon('iCoin');
window.addEventListener('resize', () => renderer.resize());
window.addEventListener('pagehide', persistRun);
showMenu();
requestAnimationFrame(frame);

// debug/testing handle (harmless in production)
window.__sr = { get game() { return game; }, get meta() { return meta; }, toasts, renderer, CONFIG, MAPS, ENEMIES, PASSIVES, HEROES, BOONS, ACHIEVEMENTS, SHRINE, shrineCost, plainOffer, stepGame, lordArrival, applyUpgrade, getUpgradeChoices, spawnEnemy, crawlerSpawn, faceSpawn, currentOffer, rerollOffer, banishOffer, bogPool, snowBank, iceSheet, iceAt, bankAt, shadeLine, onShade, killEnemy, makeElite, damageEnemy, buyWare, closeShop, warePrice, titleRunning: title.running, musicTrack: () => sfx.track, renderMusic: sfx.renderTrack, sfx };
