// main.js — browser glue: loop, HUD, menus. Engine-specific; the rest ports.

const $ = id => document.getElementById(id);
const canvas = $('screen');
const renderer = createRenderer(canvas);
const sfx = createAudio();
const input = createInput(canvas, { onPause: () => { if (mode === 'play') showPause(); else if (mode === 'pause') resume(); } });

const STEP = 1 / 60;
let mode = 'menu';        // menu | play | choice | pause | over
let game = null;
let demo = makeDemo();
let acc = 0, last = performance.now();
let shownBuild = -1;
let best = 0;
try { best = +localStorage.getItem('sr_best') || 0; } catch (_) {}

const ICONS = {};
const icon = name => (ICONS[name] ||= renderer.iconURL(name));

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

function showMenu() {
  mode = 'menu';
  $('hud').hidden = true;
  openPanel(`
    <h1>Сумеречный<br>рубеж</h1>
    <p class="lead">Ночь, лес и всё, что в нём не спит. Оружие бьёт само, твоё дело выжить.</p>
    <button class="btn" id="startBtn">В бой</button>
    <p class="hint">Телефон: веди пальцем в любом месте экрана.<br>Компьютер: WASD или стрелки, Esc — пауза.</p>
    ${best ? `<p class="best">Рекорд: ${fmt(best)}</p>` : ''}
  `, 'menu');
  $('startBtn').onclick = startGame;
}

function startGame() {
  sfx.unlock();
  game = createGame();
  input.reset();
  acc = 0; shownBuild = -1;
  closePanel();
  $('hud').hidden = false;
  mode = 'play';
}

function showChoice() {
  const isChest = game.pendingChests > 0 && game.pendingLevels === 0;
  const choices = getUpgradeChoices(game, 3);
  mode = 'choice';
  input.reset();
  openPanel(`
    <h2>${isChest ? 'Сундук стража!' : 'Новый уровень!'}</h2>
    <p class="sub">${isChest ? 'Выбери награду' : 'Уровень ' + game.level + '. Выбери улучшение'}</p>
    <div class="cards">${choices.map((c, i) => {
      const d = describeChoice(c);
      return `<button class="card" data-i="${i}">
        <img src="${icon(d.icon)}" alt="">
        <span class="cname">${d.name}</span>
        ${d.badge ? `<span class="badge ${d.badge === 'Новое' ? 'new' : ''}">${d.badge}</span>` : ''}
        <span class="ctext">${d.text}</span>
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
  openPanel(`
    <h2>Пауза</h2>
    <p class="sub">${fmt(game.t)} · уровень ${game.level} · побеждено ${game.kills}</p>
    ${buildList()}
    <button class="btn" id="resumeBtn">Продолжить</button>
    <div class="row2">
      <button class="btn ghost" id="soundBtn">Звук: ${sfx.on ? 'вкл' : 'выкл'}</button>
      <button class="btn ghost" id="quitBtn">Заново</button>
    </div>
  `, 'pause');
  $('resumeBtn').onclick = resume;
  $('soundBtn').onclick = () => { $('soundBtn').textContent = 'Звук: ' + (sfx.toggle() ? 'вкл' : 'выкл'); };
  $('quitBtn').onclick = startGame;
}
function resume() { closePanel(); mode = 'play'; last = performance.now(); }

function showGameOver() {
  mode = 'over';
  const rec = game.t > best;
  if (rec) { best = game.t; try { localStorage.setItem('sr_best', String(best)); } catch (_) {} }
  openPanel(`
    <h2 class="dead">Ты пал</h2>
    <div class="stats">
      <div><b>${fmt(game.t)}</b><span>${rec ? 'новый рекорд' : 'продержался'}</span></div>
      <div><b>${game.level}</b><span>уровень</span></div>
      <div><b>${game.kills}</b><span>побеждено</span></div>
    </div>
    ${buildList()}
    <button class="btn" id="againBtn">Ещё раз</button>
    <button class="btn ghost" id="menuBtn">В меню</button>
  `, 'over');
  $('againBtn').onclick = startGame;
  $('menuBtn').onclick = () => { demo = makeDemo(); showMenu(); };
}

$('pauseBtn').onclick = () => { if (mode === 'play') showPause(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') showPause(); });

// ---------- HUD ----------

function updateHud() {
  const g = game;
  $('xpfill').style.width = (g.xp / g.xpNext * 100).toFixed(1) + '%';
  $('lvl').textContent = 'Ур. ' + g.level;
  $('timer').textContent = fmt(g.t);
  $('kills').textContent = g.kills;
  if (g.buildVersion !== shownBuild) {
    shownBuild = g.buildVersion;
    $('slots').innerHTML = g.weapons.map(w => `<span class="slot"><img src="${icon(WEAPONS[w.id].icon)}" alt=""><i>${w.level}</i></span>`).join('') +
      Object.entries(g.passives).map(([id, lv]) => `<span class="slot p"><img src="${icon(PASSIVES[id].icon)}" alt=""><i>${lv}</i></span>`).join('');
  }
  const b = g.boss;
  $('bossbar').hidden = !b;
  if (b) $('bossfill').style.width = Math.max(0, b.hp / b.maxHp * 100).toFixed(1) + '%';
}

// ---------- loop ----------

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (mode === 'play') {
    acc += dt;
    while (acc >= STEP) {
      stepGame(game, STEP, input.get());
      acc -= STEP;
      if (game.over || game.pendingLevels || game.pendingChests) { acc = 0; break; }
    }
    for (const ev of game.events) sfx.play(ev);
    game.events.length = 0;
    updateHud();
    if (game.over) showGameOver();
    else if (game.pendingLevels || game.pendingChests) showChoice();
  } else if (mode === 'menu') {
    stepGame(demo, Math.min(dt, 0.05), demoInput(demo));
    demo.events.length = 0;
  }
  const shown = mode === 'menu' ? demo : game;
  renderer.draw(shown, mode === 'play' ? input.joy : null, mode === 'menu' ? 0.3 : 0.5);
  requestAnimationFrame(frame);
}

$('skull').src = icon('iSkull');
window.addEventListener('resize', () => renderer.resize());
showMenu();
requestAnimationFrame(frame);

// debug/testing handle (harmless in production)
window.__sr = { get game() { return game; }, stepGame, applyUpgrade, getUpgradeChoices };
