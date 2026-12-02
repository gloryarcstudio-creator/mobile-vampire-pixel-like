// main.js — browser glue: loop, HUD, menus. Engine-specific; the rest ports.

const $ = id => document.getElementById(id);
const canvas = $('screen');
const renderer = createRenderer(canvas);
const sfx = createAudio();
const input = createInput(canvas, { onPause: () => { if (mode === 'play') showPause(); else if (mode === 'pause') resume(); } });

const STEP = 1 / 60;
let mode = 'menu';        // menu | play | choice | pause | dying | over
let burstT = -1, dyingT = 0;
let game = null;
let demo = makeDemo();
let acc = 0, last = performance.now();
let shownBuild = -1;
let best = 0;
try { best = +localStorage.getItem('sr_best') || 0; } catch (_) {}

// meta progression lives on the device; core only sees the levels
let meta = { gold: 0, levels: {}, wins: 0, heroes: [], hero: 'wanderer' };
try {
  const m = JSON.parse(localStorage.getItem('sr_meta') || 'null');
  if (m && typeof m.gold === 'number') meta = { gold: m.gold, levels: m.levels || {}, wins: m.wins || 0, heroes: m.heroes || [], hero: HEROES[m.hero] ? m.hero : 'wanderer' };
} catch (_) {}
function saveMeta() { try { localStorage.setItem('sr_meta', JSON.stringify(meta)); } catch (_) {} }

const ICONS = {};
const icon = name => (ICONS[name] ||= renderer.iconURL(name));
const portrait = id => (ICONS['@' + id] ||= renderer.iconURL(HEROES[id].sprite, 3, 4));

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
}
function closePanel() { $('overlay').hidden = true; $('panel').innerHTML = ''; }

const soundLabel = () => 'Звук: ' + (sfx.on ? 'вкл' : 'выкл');
const musicLabel = () => 'Музыка: ' + (sfx.musicOn ? 'вкл' : 'выкл');
function bindToggles() {
  $('soundBtn').onclick = () => { sfx.unlock(); sfx.toggle(); $('soundBtn').textContent = soundLabel(); };
  $('musicBtn').onclick = () => { sfx.unlock(); sfx.toggleMusic(); $('musicBtn').textContent = musicLabel(); };
}

function showMenu() {
  mode = 'menu';
  sfx.music('menu'); sfx.pauseMusic(false);
  $('hud').hidden = true;
  openPanel(`
    <h1>Сумеречный<br>рубеж</h1>
    <p class="lead">Ночь, лес и всё, что в нём не спит. Оружие бьёт само, твоё дело продержаться 15 минут и встретить Владыку сумерек.</p>
    <button class="btn" id="startBtn">В бой</button>
    <button class="btn ghost" id="shrineBtn"><img src="${icon('iCoin')}" alt="">Святилище · ${meta.gold}</button>
    <div class="row2">
      <button class="btn ghost" id="soundBtn">${soundLabel()}</button>
      <button class="btn ghost" id="musicBtn">${musicLabel()}</button>
    </div>
    <p class="hint">Телефон: веди пальцем в любом месте экрана.<br>Компьютер: WASD или стрелки, Esc — пауза.</p>
    ${best ? `<p class="best">Рекорд: ${fmt(best)}</p>` : ''}
    ${meta.wins ? `<p class="wins">Побед: ${meta.wins}</p>` : ''}
  `, 'menu');
  $('startBtn').onclick = showHeroes;
  $('shrineBtn').onclick = () => showShrine(showMenu);
  bindToggles();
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
    <div class="slist">${rows}</div>
    <button class="btn" id="shrineBack">Готово</button>
  `, 'shrine');
  document.querySelectorAll('.buy').forEach(b => b.onclick = () => {
    if (shrineBuy(meta, b.dataset.id)) { saveMeta(); sfx.unlock(); sfx.play('levelup'); showShrine(back); }
  });
  $('shrineBack').onclick = back;
}

function showHeroes() {
  sfx.unlock();
  mode = 'menu';
  const rows = Object.entries(HEROES).map(([id, h]) => {
    const open = heroUnlocked(meta, id), w = WEAPONS[h.weapon];
    const perks = h.perks.map(([sign, t]) => `<span class="${sign === '-' ? 'minus' : 'plus'}">${t}</span>`).join('');
    return `<div class="hrow${id === meta.hero ? ' sel' : ''}${open ? '' : ' locked'}">
      <img class="pt" src="${portrait(id)}" alt="">
      <div class="hinfo"><b>${h.name}</b><span class="hw"><img src="${icon(w.icon)}" alt="">${w.name}</span>${perks}</div>
      ${open ? `<button class="pick" data-id="${id}">Играть</button>`
             : `<button class="buy" data-id="${id}" ${meta.gold < h.cost ? 'disabled' : ''}><img src="${icon('iCoin')}" alt="">${h.cost}</button>`}
    </div>`;
  }).join('');
  openPanel(`
    <h2>Выбери героя</h2>
    <p class="purse"><img src="${icon('iCoin')}" alt=""><b>${meta.gold}</b> золота</p>
    <div class="slist hlist">${rows}</div>
    <button class="btn ghost" id="heroBack">Назад</button>
  `, 'shrine');
  document.querySelectorAll('.pick').forEach(b => b.onclick = () => { meta.hero = b.dataset.id; saveMeta(); startGame(); });
  document.querySelectorAll('.hrow .buy').forEach(b => b.onclick = () => {
    if (heroBuy(meta, b.dataset.id)) { meta.hero = b.dataset.id; saveMeta(); sfx.play('levelup'); showHeroes(); }
  });
  $('heroBack').onclick = showMenu;
}

function startGame() {
  sfx.unlock();
  game = createGame(undefined, { meta: meta.levels, hero: meta.hero });
  sfx.music('run'); sfx.pauseMusic(false);
  input.reset();
  acc = 0; shownBuild = -1; burstT = -1;
  $('banner').hidden = true;
  closePanel();
  $('hud').hidden = false;
  mode = 'play';
}

function showChoice() {
  const isChest = game.pendingChests > 0 && game.pendingLevels === 0;
  const choices = isChest ? getChestChoices(game) : getUpgradeChoices(game, 3);
  const isEvo = choices[0] && choices[0].kind === 'evolve';
  mode = 'choice';
  input.reset();
  openPanel(`
    <h2>${isEvo ? 'Эволюция!' : isChest ? 'Сундук!' : 'Новый уровень!'}</h2>
    <p class="sub">${isEvo ? 'Оружие готово переродиться' : isChest ? 'Выбери награду' : 'Уровень ' + game.level + '. Выбери улучшение'}</p>
    <div class="cards">${choices.map((c, i) => {
      const d = describeChoice(c, game);
      return `<button class="card" data-i="${i}">
        <img src="${icon(d.icon)}" alt="">
        <span class="cname">${d.name}</span>
        ${d.badge ? `<span class="badge ${d.badge === 'Новое' ? 'new' : d.badge === 'Эволюция' ? 'evo' : ''}">${d.badge}</span>` : ''}
        <span class="ctext">${d.text}</span>
        ${d.hint ? `<span class="chint">${d.hint}</span>` : ''}
      </button>`;
    }).join('')}</div>
  `, 'choice');
  // short guard so a finger that was steering does not tap a card by accident
  const cards = [...document.querySelectorAll('.card')];
  cards.forEach(b => b.disabled = true);
  setTimeout(() => cards.forEach(b => b.disabled = false), 350);
  cards.forEach(b => b.onclick = () => {
    applyUpgrade(game, choices[+b.dataset.i]);
    if (game.pendingLevels > 0) game.pendingLevels--; else game.pendingChests--;
    closePanel();
    mode = 'play';
    last = performance.now();
  });
}

function buildList() {
  const items = game.weapons.map(w => [WEAPONS[w.id], w.level])
    .concat(Object.entries(game.passives).map(([id, lv]) => [PASSIVES[id], lv]));
  return `<ul class="build">${items.map(([d, lv]) =>
    `<li><img src="${icon(d.icon)}" alt=""><span>${d.name}</span><b>${lv}</b></li>`).join('')}</ul>`;
}

function showPause() {
  mode = 'pause';
  input.reset();
  sfx.pauseMusic(true);
  openPanel(`
    <h2>Пауза</h2>
    <p class="sub">${fmt(game.t)} · уровень ${game.level} · побеждено ${game.kills}</p>
    ${buildList()}
    <button class="btn" id="resumeBtn">Продолжить</button>
    <div class="row2">
      <button class="btn ghost" id="soundBtn">${soundLabel()}</button>
      <button class="btn ghost" id="musicBtn">${musicLabel()}</button>
    </div>
    <button class="btn ghost" id="quitBtn">Заново</button>
  `, 'pause');
  $('resumeBtn').onclick = resume;
  bindToggles();
  $('quitBtn').onclick = startGame;
}
function resume() { closePanel(); mode = 'play'; last = performance.now(); sfx.pauseMusic(false); }

function showGameOver() {
  mode = 'over';
  sfx.music('menu');
  const won = game.won;
  const rec = game.t > best;
  if (rec) { best = game.t; try { localStorage.setItem('sr_best', String(best)); } catch (_) {} }
  if (!game.banked) { meta.gold += game.gold; if (won) meta.wins = (meta.wins || 0) + 1; game.banked = true; saveMeta(); }
  openPanel(`
    ${won ? `<h2>Рубеж выстоял!</h2><p class="sub">Владыка сумерек повержен, над лесом светает.</p>` : `<h2 class="dead">Ты пал</h2>`}
    <div class="stats">
      <div><b>${fmt(game.t)}</b><span>${won ? 'победа' : rec ? 'новый рекорд' : 'продержался'}</span></div>
      <div><b>${game.level}</b><span>уровень</span></div>
      <div><b>${game.kills}</b><span>побеждено</span></div>
    </div>
    <p class="purse"><img src="${icon('iCoin')}" alt="">+<b>${game.gold}</b> золота · всего ${meta.gold}</p>
    ${won ? `<p class="wins">Побед: ${meta.wins}</p>` : ''}
    ${buildList()}
    <button class="btn" id="againBtn">Ещё раз</button>
    <div class="row2">
      <button class="btn ghost" id="shrineBtn2">Святилище</button>
      <button class="btn ghost" id="menuBtn">В меню</button>
    </div>
  `, 'over');
  $('againBtn').onclick = startGame;
  $('shrineBtn2').onclick = () => showShrine(showGameOver);
  $('menuBtn').onclick = () => { demo = makeDemo(); showMenu(); };
}

$('pauseBtn').onclick = () => { if (mode === 'play') showPause(); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') showPause();
  sfx.pauseMusic(document.hidden || mode === 'pause');
});

// ---------- HUD ----------

function updateHud() {
  const g = game;
  $('xpfill').style.width = (g.xp / g.xpNext * 100).toFixed(1) + '%';
  $('lvl').textContent = 'Ур. ' + g.level;
  $('timer').textContent = fmt(g.t);
  $('kills').textContent = g.kills;
  $('gold').textContent = g.gold;
  if (g.buildVersion !== shownBuild) {
    shownBuild = g.buildVersion;
    $('slots').innerHTML = g.weapons.map(w => `<span class="slot"><img src="${icon(WEAPONS[w.id].icon)}" alt=""><i>${w.level}</i></span>`).join('') +
      Object.entries(g.passives).map(([id, lv]) => `<span class="slot p"><img src="${icon(PASSIVES[id].icon)}" alt=""><i>${lv}</i></span>`).join('');
  }
  const b = g.boss;
  $('bossbar').hidden = !b;
  if (b && $('bossname').textContent !== ENEMIES[b.type].name) $('bossname').textContent = ENEMIES[b.type].name;
  if (b) $('bossfill').style.width = Math.max(0, b.hp / b.maxHp * 100).toFixed(1) + '%';
}

// ---------- loop ----------

const SHAKE = { finale: 6, enrage: 5, victory: 8, dusk: 3, revive: 6, hurt: 3, boss: 5, bossdown: 8, gameover: 6, swarm: 2, evolve: 6, elitedown: 4 };
const BANNERS = {
  swarm: ['Стая налетает!', ''],
  boss: ['Пробудился Каменный страж', 'boss'],
  bossdown: ['Страж повержен! Забери сундук', 'good'],
  magnet: ['Звёздный компас: весь опыт к тебе', 'good'],
  elite: ['Элитный враг несёт сундук', ''],
  elitedown: ['Элита повержена! Забери сундук', 'good'],
  evolve: ['Оружие переродилось!', 'good'],
  revive: ['Второе дыхание!', 'good'],
  dusk: ['Сумерки сгущаются: враги сильнее', 'boss'],
  finale: ['Явился Владыка сумерек!', 'boss'],
  enrage: ['Владыка в ярости!', 'boss'],
  victory: ['Рассвет! Рубеж выстоял', 'good'],
};
let bannerTimer = 0;
function showBanner(text, cls) {
  const b = $('banner');
  b.textContent = text; b.className = cls; b.hidden = false;
  void b.offsetWidth; b.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { b.hidden = true; }, 2600);
}

function handleEvents() {
  for (const ev of game.events) {
    sfx.play(ev);
    if (ev === 'dusk' || ev === 'finale') sfx.music(ev);
    else if (ev === 'gameover' || ev === 'victory') sfx.music(null);
    if (ev === 'hurt') sfx.buzz(35);
    else if (ev === 'gameover' || ev === 'revive') sfx.buzz(180);
    if (SHAKE[ev]) renderer.shake(SHAKE[ev]);
    if (BANNERS[ev]) showBanner(...BANNERS[ev]);
    if (ev === 'levelup') { const x = $('xpbox'); x.classList.remove('flash'); void x.offsetWidth; x.classList.add('flash'); }
  }
  game.events.length = 0;
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  let dim = 0;
  if (mode === 'play') {
    acc += dt;
    while (acc >= STEP) {
      stepGame(game, STEP, input.get());
      acc -= STEP;
      if (game.over) { acc = 0; break; }
    }
    handleEvents();
    updateHud();
    if (game.over) { mode = 'dying'; dyingT = 0; input.reset(); }
    else if (game.pendingLevels || game.pendingChests) {
      // let the level-up shockwave play out briefly before the cards appear
      if (burstT < 0) burstT = 0.35;
      burstT -= dt;
      if (burstT <= 0) { burstT = -1; showChoice(); }
    }
  } else if (mode === 'dying') {
    dyingT += dt;
    fxSystem(game, dt * 0.5);
    handleEvents();
    dim = Math.min(1, dyingT / 1.4) * (game.won ? 0.4 : 1);
    if (dyingT > 1.4) showGameOver();
  } else if (mode === 'menu') {
    stepGame(demo, Math.min(dt, 0.05), demoInput(demo));
    demo.events.length = 0;
  }
  const shown = mode === 'menu' ? demo : game;
  renderer.draw(shown, mode === 'play' ? input.joy : null, mode === 'menu' ? 0.3 : 0.5, mode === 'over' ? (game.won ? 0.4 : 1) : dim);
  requestAnimationFrame(frame);
}

// browsers start audio only after a user gesture
const firstGesture = () => { sfx.unlock(); window.removeEventListener('pointerdown', firstGesture); window.removeEventListener('keydown', firstGesture); };
window.addEventListener('pointerdown', firstGesture);
window.addEventListener('keydown', firstGesture);

$('skull').src = icon('iSkull');
$('coinIcon').src = icon('iCoin');
window.addEventListener('resize', () => renderer.resize());
showMenu();
requestAnimationFrame(frame);

// debug/testing handle (harmless in production)
window.__sr = { get game() { return game; }, stepGame, applyUpgrade, getUpgradeChoices, spawnEnemy };
