// Smoke test of the built game in a headless phone-sized browser: node tools/smoke.js [page.html]
// Needs Playwright (npm i -D playwright, then npx playwright install chromium). Run ./build.sh first.
// Each check prints «ок» or «ОШИБКА»; the exit code is the number of failed checks.
const path = require('path');
const { chromium, devices } = require('playwright');

const PAGE = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'dist', 'standalone.html'));
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ок     ' : 'ОШИБКА '} ${name}${!ok && detail ? ' — ' + detail : ''}`);
};

// every field sr_meta can hold; the loader in main.js must keep each of them across a reload
const TODAY = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
const META = {
  gold: 5000, levels: { might: 1 }, wins: 2, heroes: ['warden'], hero: 'warden', maps: ['pass', 'ash'], map: 'pass',
  tips: ['move', 'auto', 'gems', 'lowhp', 'elite', 'choice', 'chest', 'shrine', 'prop'], tipsOff: true,
  ach: ['survive5', 'win'], aim: { id: 'winAsh', best: 0 }, chal: ['horde'], beasts: { slime: 12, bat: 3 }, wounds: { slime: 30.4, bat: 2, meteor: 12 }, felled: { slime: 2 }, evs: { rain: 3 }, gifts: { ward: 2 },
  daily: { last: '2026-01-01', streak: 1, bestStreak: 3, bestDay: '2026-01-01', best: 321 },
  nightBest: 1234, arms: { bolt: 4, starfall: 1 }, armKills: { bolt: 1200, axe: 4990 }, looks: { witch: true },
  runs: [{ id: 3, day: '2026-01-01', r: 'win', h: 'warden', m: 'pass', t: 900, lv: 31, k: 2100, g: 140, w: ['axe', 'bolt'], top: 'axe', c: [], dy: 0, n: 0, lords: 0 }],
  recs: { n: 3, time: 1500, kills: 3000, maps: { pass: { runs: 3, wins: 1, best: 900 } } },
  quests: { day: TODAY, bonus: false, list: [   // today's Поручения дня: an easy one the run will reach, two it will not
    { k: 'kills', goal: 3, tier: 0, text: 'Победи 3 врагов за забег', best: 0, done: false },
    { k: 'level', goal: 999, tier: 1, text: 'Дойди до 999 уровня', best: 0, done: false },
    { k: 'gold', goal: 1e6, tier: 2, text: 'Собери миллион золота', best: 0, done: false }] },
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const wait = ms => p.waitForTimeout(ms);
  const game = (fn, arg) => p.evaluate(fn, arg);
  // Лисий хвост in the live run: a card the run took at random would let a quarter of the blows the checks count slip by;
  // its own check builds its own states, so here the luck is kept at zero (the item still shows in the build)
  await p.addInitScript(() => { setInterval(() => { const S = window.__sr, g = S && S.game; if (g && g.stats && g.stats.evade > 0) g.stats.evade = 0; if (g && g.stats && g.stats.dread > 0) g.stats.dread = 0; }, 25); });   // no fox tail or scaring mask takes a blow away

  await p.goto(PAGE);
  await game(meta => { localStorage.clear(); localStorage.setItem('sr_best', '700'); localStorage.setItem('sr_meta', JSON.stringify(meta)); }, META);
  await p.reload(); await wait(400);
  // no Тонкий лёд under the live run on the pass: a troll some check sets down on a sheet cracks it, falls in and loses a third of its health (its own check turns it on)
  const noOmens = () => game(() => { window.__sr.CONFIG.omen.at = []; window.__sr.MAPS.pass.thinice = false; });   // Знамения only in their own check: many checks jump the clock past 5:00
  await noOmens();

  // 1. the menu, and sr_meta surviving a load and a save
  check('меню открылось', await game(() => !!document.getElementById('startBtn')));
  // the title scene: the last picked hero on the wall, moving while the menu is open; the app icon is set
  const titleScene = () => game(() => {
    const c = document.getElementById('titleArt'); if (!c) return null;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, cols = new Set();
    let h = 0;
    for (let i = 0; i < d.length; i += 4) { cols.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); h = (h * 31 + d[i] + 3 * d[i + 1] + 7 * d[i + 2]) | 0; }
    return { cols: cols.size, h, run: window.__sr.titleRunning() };
  });
  const sc1 = await titleScene(); await wait(300); const sc2 = await titleScene();
  check('заставка в меню рисуется и движется', sc1 && sc2 && sc1.cols > 30 && sc1.h !== sc2.h && sc2.run, JSON.stringify([sc1, sc2]));
  // every map's day and dusk themes play without errors and sit level with the forest's (rendered offline)
  const loud = await game(async () => {
    const out = {}, maps = ['pass', 'ash', 'marsh', 'ruins', 'mines', 'dunes'];
    for (const n of ['run', 'dusk', 'guard', 'night', 'dawn', 'fallen', ...maps.flatMap(m => ['run_' + m, 'dusk_' + m])]) out[n] = await window.__sr.renderMusic(n, 6);
    return out;
  });
  const base = loud.run && loud.run.rms, off = Object.entries(loud).filter(([, r]) => !r || r.rms < base * 0.6 || r.rms > base * 1.6 || r.peak > 0.6);
  check('у каждой карты свои темы, громкость ровная (и у тем итогов «Рассвет» и «Павший»)', Object.keys(loud).length === 18 && base > 0.005 && !off.length, JSON.stringify(off.length ? off : loud));
  // Звуки карты: each map's air, by day and at dusk, is heard but stays well under the music (rendered offline)
  const air = await game(async () => {
    const out = {};
    for (const m of ['forest', 'pass', 'ash', 'marsh', 'ruins', 'mines', 'dunes']) for (const d of [false, true]) out[m + (d ? '/dusk' : '')] = await window.__sr.sfx.renderAmb(m, d, 8);
    return out;
  });
  const airOff = Object.entries(air).filter(([, r]) => !r || r.rms < base * 0.12 || r.rms > base * 0.4 || r.peak > 0.04);
  check('у каждой карты свой тихий фон: слышен, но заметно тише музыки', Object.keys(air).length === 14 && !airOff.length,
    JSON.stringify(airOff.length ? airOff : Object.fromEntries(Object.entries(air).map(([k, r]) => [k, +r.rms.toFixed(4)]))));
  check('у игры свой значок', await game(() => /^data:image\/png/.test((document.querySelector('link[rel="apple-touch-icon"]') || {}).href || '')));
  await p.tap('#shrineBtn'); await wait(200);
  await p.tap('.panel button[data-id="vigor"]'); await wait(200);   // any purchase saves the meta
  const saved = await game(() => JSON.parse(localStorage.getItem('sr_meta')));
  const lost = Object.keys(META).filter(k => k !== 'gold' && k !== 'levels' && JSON.stringify(saved[k]) !== JSON.stringify(META[k]));
  check('sr_meta сохраняет все поля после перезагрузки', !lost.length, 'потеряны: ' + lost.join(', '));
  check('покупка в Святилище', saved.levels.vigor === 1 && saved.gold < META.gold);
  check('в Святилище есть размер атак, перезарядка, длительность, подкова, второй рывок, кузня и походный мешок', await game(() => ['reach', 'tempo', 'resin', 'horseshoe', 'boots', 'forge', 'kit'].every(id => document.querySelector(`.buy[data-id="${id}"]`)) && document.querySelectorAll('.srow').length === 19));
  // Подкова: each level of it is +10% to the chance of a fourth card on a level-up (own states: a roll of 0.25 is under 30%, not under 0%)
  const shoe = await game(() => {
    const S = window.__sr, n = (lv, r) => { const g = createGame(4, { meta: lv ? { horseshoe: lv } : {} }); g.pendingLevels = 1; g.rng = () => r; return { luck: +g.stats.luck.toFixed(2), cards: S.currentOffer(g).length }; };
    return { none: n(0, 0.25), three: n(3, 0.25), miss: n(3, 0.35) };
  });
  check('Подкова в Святилище: +10% за уровень к шансу четвёртой карточки', shoe.none.luck === 0 && shoe.none.cards === 3 && shoe.three.luck === 0.3 && shoe.three.cards === 4 && shoe.miss.cards === 3, JSON.stringify(shoe));
  // a purchase low in the list: the list stays where it was scrolled, the row flashes, its new pip pops, the purse jumps
  const metaRaw = await game(() => localStorage.getItem('sr_meta'));   // put back afterwards: the extra purchase must not change later checks
  const buyLow = await game(async () => {
    const list = () => document.querySelector('.slist'); list().scrollTop = 1e4; const before = list().scrollTop;
    const btn = [...document.querySelectorAll('.srow .buy')].reverse().find(b => !b.disabled);
    if (!btn) return { before, none: true };
    const id = btn.dataset.id; btn.click(); await new Promise(r => setTimeout(r, 50));
    const row = document.querySelector(`.buy[data-id="${id}"]`).closest('.srow');
    return { before, after: list().scrollTop, id, flash: row.classList.contains('bought'), pip: !!row.querySelector('.pips i.on.new'), purse: document.querySelector('.purse b').classList.contains('pop') };
  });
  check('покупка внизу списка Святилища: список не прыгает наверх, строка вспыхивает, новое деление и кошель подпрыгивают',
    buyLow.before > 50 && buyLow.after === buyLow.before && buyLow.flash && buyLow.pip && buyLow.purse, JSON.stringify(buyLow));
  await game(raw => localStorage.setItem('sr_meta', raw), metaRaw); await p.reload(); await wait(400); await noOmens();   // back in the menu, as «Готово» would leave it
  // Поручения дня: the menu shows how many are done, the panel lists the three with their progress
  const qbtn = await game(() => (document.getElementById('questBtn') || {}).textContent || '');
  await p.tap('#questBtn'); await wait(200);
  check('поручения дня: кнопка в меню и панель', /0 из 3/.test(qbtn) && await game(() => document.querySelectorAll('.qrow').length === 3 && document.querySelectorAll('.qrow .afar').length === 3), qbtn);
  await p.tap('#questBack'); await wait(200);
  // three newer kinds: lanterns broken, shots dodged (near misses), elite gifts beaten; each day still has three different kinds
  const qn = await game(() => {
    const seen = {}; let bad = 0;
    for (let i = 0; i < 500; i++) { const plan = questPlan('2027-day-' + i, window.__sr.meta), ks = plan.list.map(q => q.k);
      ks.forEach(k => { seen[k] = (seen[k] || 0) + 1; }); if (new Set(ks).size !== 3 || plan.list.some((q, j) => q.tier !== j)) bad++; }
    const s = { propsBroken: 11, dodges: 27, eliteKinds: ['frost', 'ward', 'swift'] }, v = k => questValue({ k }, s);
    return { bad, seen: ['lantern', 'dodge', 'gifts'].map(k => seen[k] || 0), v: ['lantern', 'dodge', 'gifts'].map(v).join(),
      none: ['lantern', 'dodge', 'gifts'].map(k => questValue({ k }, {})).join(), icons: ['lantern', 'hex', 'chestOpen'].every(n => /^data:image/.test(window.__sr.renderer.iconURL(n))) };
  });
  check('поручения дня: фонари, выстрелы мимо и дары элиты; в каждом дне три разных вида',
    qn.bad === 0 && qn.seen.every(n => n > 10) && qn.v === '11,27,3' && qn.none === '0,0,0' && qn.icons, JSON.stringify(qn));
  // Достижения: in four groups, each goal with a picture of its own (a map chip, a foe, a find, an item), done ones lit
  const achTotal = await game(() => +document.querySelector('#achBtn small').textContent.split('/')[1]);
  await p.tap('#achBtn'); await wait(300);
  const achScr = await game(() => { const rows = [...document.querySelectorAll('.arow')], imgs = rows.map(r => r.querySelector('img'));
    return { rows: rows.length, secs: [...document.querySelectorAll('.asec span')].map(e => +e.textContent.split(' из ')[1]), pics: new Set(imgs.map(i => i.src)).size,
      loaded: imgs.every(i => i.complete && i.naturalWidth > 0), chips: document.querySelectorAll('.arow img.mp').length,
      done: rows.filter(r => r.classList.contains('done')).map(r => r.dataset.id).join(), sub: document.querySelector('.panel .sub').textContent }; });
  check('достижения: четыре раздела, у каждой цели своя картинка, полученные отмечены',
    achScr.rows === achTotal && achScr.secs.length === 4 && achScr.secs.reduce((a, b) => a + b, 0) === achTotal && achScr.pics >= 30 && achScr.loaded
      && achScr.chips === 7 && achScr.done === 'survive5,win' && new RegExp('Получено 2 из ' + achTotal).test(achScr.sub), JSON.stringify({ achTotal, ...achScr }));
  // «Очевидец» adds up the bestiary's map events and elite gifts (META knows one of each); «Сапёр» comes with a win in Пороховая ночь
  const achNew = await game(() => {
    const row = document.querySelector('.arow[data-id="witness"]'), far = row ? row.querySelector('.afar u').textContent : '', pic = row ? row.querySelector('img').naturalWidth : 0;
    const won = ch => { const g = createGame(1, { challenges: ch }); g.won = true; return checkAchievements(g, { ach: [], gold: 0 }); };
    const evs = { sundew: 1, samovar: 1, drake: 1, snowman: 1, barkhan: 1, herd: 1, thunder: 1, blizzard: 1, hotspring: 1, rain: 1, tide: 1, wisps: 1, murk: 1, alarm: 1, watch: 1, mill: 1, cavein: 1, gas: 1, funnel: 1, sail: 1, fairy: 1, avalanche: 1, rift: 1, geyser: 1, vein: 1, shaft: 1, caravan: 1, pendulum: 1, plough: 1, longshade: 1, rick: 1, deadwood: 1 }, gifts = Object.fromEntries(Object.keys(window.__sr.CONFIG.elite.traits).map(k => [k, 1]));
    const seen = gf => checkAchievements(createGame(1, {}), { ach: [], gold: 0, evs, gifts: gf }).includes('witness');
    return { far, pic, powder: won(['powder']).includes('wonPowder'), plain: won([]).includes('wonPowder'), all: seen(gifts), most: seen({ ...gifts, frost: 0 }) };
  });
  check('достижения «Сапёр» и «Очевидец»: победа в «Пороховой ночи»; все события карт и все дары элиты', achNew.far === '2 из 53' && achNew.pic > 0 && achNew.powder && !achNew.plain && achNew.all && !achNew.most, JSON.stringify(achNew));
  // «Ни крошки» with a win in Тающие кристаллы; «Штиль» at 400 shots blown away by the Ветряной оберег; «Ежовые рукавицы»: 10 minutes
  // in the forest with no hedgehog wound (a hedgehog's prick or another map spoils it)
  const ach105 = await game(() => {
    const got = (g, id) => checkAchievements(g, { ach: [], gold: 0 }).includes(id);
    const mk = (o, f) => { const g = createGame(1, o); f(g); return g; };
    const pics = ['wonMelt', 'calm', 'unpricked', 'wonIce', 'wonHeels', 'wonHunger', 'wonFate', 'wonClosing', 'wonMoon', 'wonSeasoned'].map(id => { const r = document.querySelector(`.arow[data-id="${id}"]`); return r ? r.querySelector('img').naturalWidth : 0; });
    return { pics: pics.join(),
      melt: got(mk({ challenges: ['melt'] }, g => { g.won = true; }), 'wonMelt'), meltNo: got(mk({ challenges: ['melt'] }, () => {}), 'wonMelt'),
      ice: got(mk({ challenges: ['ice'] }, g => { g.won = true; }), 'wonIce'), iceNo: got(mk({ challenges: ['melt'] }, g => { g.won = true; }), 'wonIce'),
      heels: got(mk({ challenges: ['heels'] }, g => { g.won = true; }), 'wonHeels'), heelsNo: got(mk({ challenges: ['ice'] }, g => { g.won = true; }), 'wonHeels'),
      hunger: got(mk({ challenges: ['hunger'] }, g => { g.won = true; }), 'wonHunger'), hungerNo: got(mk({ challenges: ['heels'] }, g => { g.won = true; }), 'wonHunger'),
      fate: got(mk({ challenges: ['fate'] }, g => { g.won = true; }), 'wonFate'), fateNo: got(mk({ challenges: ['fate'] }, () => {}), 'wonFate'),
      closing: got(mk({ challenges: ['closing'] }, g => { g.won = true; }), 'wonClosing'), closingNo: got(mk({ challenges: ['heels'] }, g => { g.won = true; }), 'wonClosing'),
      moon: got(mk({ challenges: ['moon'] }, g => { g.won = true; }), 'wonMoon'), moonNo: got(mk({ challenges: ['moon'] }, () => {}), 'wonMoon'),
      calm: got(mk({}, g => { g.blown = 400; }), 'calm'), calmNo: got(mk({}, g => { g.blown = 399; }), 'calm'),
      prick: got(mk({ map: 'forest' }, g => { g.t = 600; }), 'unpricked'), pricked: got(mk({ map: 'forest' }, g => { g.t = 600; g.hurtBy.hedgehog = 6; }), 'unpricked'),
      other: got(mk({ map: 'pass' }, g => { g.t = 600; }), 'unpricked') };
  });
  check('достижения «Ни крошки», «Штиль», «Ежовые рукавицы», «Конькобежец», «Быстрее тени», «Пир победителя», «Баловень судьбы», «Хозяин круга» и «Под кровавой луной»', !/(^|,)0(,|$)/.test(ach105.pics) && ach105.closing && !ach105.closingNo && ach105.moon && !ach105.moonNo && ach105.melt && !ach105.meltNo && ach105.ice && !ach105.iceNo && ach105.heels && !ach105.heelsNo && ach105.hunger && !ach105.hungerNo && ach105.fate && !ach105.fateNo && ach105.calm && !ach105.calmNo
    && ach105.prick && !ach105.pricked && !ach105.other, JSON.stringify(ach105));
  await p.tap('#achBack'); await wait(200);
  // the bestiary scrolled down, a beast opened and closed: the list is where it was, not back at the top
  const beastScroll = await game(async () => {
    const pause = ms => new Promise(r => setTimeout(r, ms));
    document.getElementById('beastBtn').click(); await pause(150);
    const grid = () => document.querySelector('.bgrid'); grid().scrollTop = 300; const before = grid().scrollTop;
    document.querySelector('.bcard:not(.unknown)').click(); await pause(150);
    const page = !!document.getElementById('beastPageBack');
    document.getElementById('beastPageBack').click(); await pause(150);
    const after = grid().scrollTop; document.getElementById('beastBack').click(); await pause(150);
    return { before, page, after };
  });
  check('бестиарий: открыл зверя и вернулся, список на том же месте', beastScroll.before > 100 && beastScroll.page && Math.abs(beastScroll.after - beastScroll.before) < 30, JSON.stringify(beastScroll));
  // the bestiary remembers who hurt the hero over all runs: the health taken and the falls, the worst named on top;
  // a foe with a way round it has the advice on its page
  const beastHurt = await game(async () => {
    const pause = ms => new Promise(r => setTimeout(r, ms));
    document.getElementById('beastBtn').click(); await pause(150);
    const sub = document.querySelector('#panel .sub').textContent;
    document.querySelector('.bcard[data-id="slime"]').click(); await pause(150);
    const slime = [...document.querySelectorAll('.btraits dt')].map(e => e.textContent + ':' + e.nextElementSibling.textContent).slice(-3), slimeTip = !!document.querySelector('#panel .htip');
    showBeast('shaman', showMenu); await pause(150);
    const shaman = (document.querySelector('#panel .htip') || {}).textContent || '', shamanRows = document.querySelectorAll('.btraits dt').length;
    const rows = id => { showBeast(id, showMenu); return [...document.querySelectorAll('.btraits dt')].map(e => e.textContent + ':' + e.nextElementSibling.textContent); };
    const ballRows = { sandling: rows('sandling').filter(r => /^Ядро/.test(r)).join(), convict: rows('convict').filter(r => /^Ядро/.test(r)).join() };
    document.getElementById('beastPageBack').click(); await pause(150);
    // and banking a run: only foes count (not map events), a night after the win banks just the new part, a fall names who struck
    const m = {}, s = { killsBy: {}, hurtBy: { troll: 10, meteor: 5 }, lastHurt: 'troll' };
    bankBeasts(s, m, false); s.hurtBy.troll = 14.25; bankBeasts(s, m, true);
    return { sub, slime, slimeTip, shaman, shamanRows, ballRows, bank: JSON.stringify({ w: m.wounds, f: m.felled }), menu: !!document.getElementById('startBtn') };
  });
  // the map events have their own cards in the bestiary, dark until met: met ones open a page (what happens, times met,
  // the health they took, advice); a map event starting in a run counts it, the first ever with a pop-up
  const evCodex = await game(async () => {
    const pause = ms => new Promise(r => setTimeout(r, ms));
    document.getElementById('beastBtn').click(); await pause(150);
    const sec = [...document.querySelectorAll('.bgrid .bsec')].map(e => e.textContent).join(), cards = document.querySelectorAll('.bcard.ev').length,
      known = [...document.querySelectorAll('.bcard.ev:not(.unknown)')].map(b => b.dataset.ev + ':' + b.querySelector('b').textContent + ':' + b.querySelector('span').textContent).join(),
      dark = document.querySelector('.bcard.ev.unknown span').textContent;
    document.querySelector('.bcard.ev[data-ev="rain"]').click(); await pause(150);
    const page = { h: document.querySelector('#panel h2').textContent, rows: [...document.querySelectorAll('.btraits dt')].map(e => e.textContent + ':' + e.nextElementSibling.textContent).join(),
      tip: (document.querySelector('#panel .htip') || {}).textContent || '', lore: !!document.querySelector('#panel .lore').textContent };
    document.getElementById('beastPageBack').click(); await pause(150);
    document.getElementById('beastBack').click(); await pause(150);
    const S = window.__sr, Q = S.toasts, before = Q.length; metEvent('caveup'); metEvent('caveup'); metEvent('kill');
    const met = { cave: JSON.parse(JSON.stringify(S.meta.evs)), toast: Q.slice(before).join('').includes('Обвал') || document.getElementById('toast').innerHTML.includes('Обвал') };
    delete S.meta.evs.cavein; saveMeta();
    return { sec, cards, known, dark, page, met, menu: !!document.getElementById('startBtn') };
  });
  check('бестиарий: события карт, тёмные до встречи; страница события; встреча считается, первая со всплывашкой',
    evCodex.sec === 'События карт · 1 из 32,Дары элиты · 1 из 21' && evCodex.cards === 32 && evCodex.known === 'rain:Огненный дождь:×3' && evCodex.dark === 'Сумеречный лес'
      && evCodex.page.h === 'Огненный дождь' && evCodex.page.rows === 'Где:Пепельная пустошь,Встречено:3 раза,Ранило тебя:12 здоровья' && /^Совет.*тёмные круги/.test(evCodex.page.tip)
      && evCodex.page.lore && evCodex.met.cave.cavein === 2 && evCodex.met.toast && evCodex.menu, JSON.stringify(evCodex));
  // Дары элиты: a card per gift under the map events, dark until met; a met one opens its page (sign, times met, advice);
  // an elite coming counts its gift, the first ever with a pop-up
  const gifts = await game(async () => {
    const pause = ms => new Promise(r => setTimeout(r, ms));
    document.getElementById('beastBtn').click(); await pause(150);
    const cards = document.querySelectorAll('.bcard.gift').length, dark = document.querySelectorAll('.bcard.gift.unknown').length,
      known = [...document.querySelectorAll('.bcard.gift:not(.unknown)')].map(b => b.dataset.gift + ':' + b.querySelector('b').textContent + ':' + b.querySelector('span').textContent).join();
    document.querySelector('.bcard.gift[data-gift="ward"]').click(); await pause(150);
    const page = { h: document.querySelector('#panel h2').textContent, rows: [...document.querySelectorAll('.btraits dt')].map(e => e.textContent + ':' + e.nextElementSibling.textContent).join(),
      tip: (document.querySelector('#panel .htip') || {}).textContent || '', pic: (document.querySelector('.bhero img') || {}).naturalWidth };
    document.getElementById('beastPageBack').click(); await pause(150);
    document.getElementById('beastBack').click(); await pause(150);
    const S = window.__sr, Q = S.toasts, before = Q.length; metGift('frost'); metGift('frost'); metGift('nope');
    const met = { frost: S.meta.gifts.frost, toasts: Q.length - before, named: Q.slice(before).join('').includes('Стужевая элита') || document.getElementById('toast').innerHTML.includes('Стужевая элита') };
    delete S.meta.gifts.frost; saveMeta();
    return { cards, dark, known, page, met, menu: !!document.getElementById('startBtn') };
  });
  check('бестиарий: дары элиты, тёмные до встречи; страница дара со знаком и советом; встреча считается, первая со всплывашкой',
    gifts.cards === 21 && gifts.dark === 20 && gifts.known === 'ward:Элита под оберегом:×2' && gifts.page.h === 'Элита под оберегом' && gifts.page.rows === 'Знак:синий щит,Встречено:2 раза'
      && /^Совет.*оберег/.test(gifts.page.tip) && gifts.page.pic === 88 && gifts.met.frost === 2 && gifts.met.toasts <= 1 && gifts.met.named && gifts.menu, JSON.stringify(gifts));
  check('бестиарий помнит, кто ранил: здоровье за все забеги, сколько раз сразил, совет; банк считает только новое',
    /больше всех ранил: Болотный слизень/.test(beastHurt.sub) && beastHurt.slime.join() === 'Где:Сумеречный лес,Побеждено:12,Ранил тебя:30 здоровья, сразил 2 раза' && !beastHurt.slimeTip
      && /^Совет.*шагни в сторону/.test(beastHurt.shaman) && beastHurt.shamanRows === 6 && beastHurt.bank === '{"w":{"troll":14.3,"meteor":5},"f":{"troll":1}}' && beastHurt.menu,
    JSON.stringify(beastHurt));
  // settings: a screen option is kept in sr_opts
  await p.tap('#setBtn'); await wait(200);
  await p.tap('.opt[data-opt="shake"]'); await wait(200);
  check('настройки сохраняются', await game(() => JSON.parse(localStorage.getItem('sr_opts') || '{}').shake === false));
  await p.tap('.opt[data-opt="shake"]'); await wait(200);
  await p.tap('.opt[data-opt="life"]'); await wait(200);
  const lifeKinds = await game(() => { const M = window.__sr.MAPS, ids = Object.keys(M);
    const day = ids.map(id => M[id].look.ambient).filter(Boolean), night = ids.map(id => M[id].look.glowLife).filter(Boolean);
    return { day: day.join(), night: night.join(), dayUniq: new Set(day).size === day.length, nightUniq: new Set(night).size === night.length, ruins: M.ruins.look.ambient + '/' + M.ruins.look.glowLife }; });
  check('у каждой карты своя живность: днём и ночью нет двух одинаковых (у заставы пух с перьями и мотыльки у жаровен)',
    lifeKinds.dayUniq && lifeKinds.nightUniq && lifeKinds.ruins === 'thistle/moths', JSON.stringify(lifeKinds));
  check('погоду и живность можно выключить', await game(() => JSON.parse(localStorage.getItem('sr_opts') || '{}').life === false));
  await p.tap('.opt[data-opt="life"]'); await wait(200);
  await p.tap('.opt[data-opt="dashLeft"]'); await wait(200);
  check('кнопку рывка можно перенести влево', await game(() => JSON.parse(localStorage.getItem('sr_opts') || '{}').dashLeft === true && document.getElementById('dashBtn').classList.contains('left')));
  await p.tap('.opt[data-opt="dashLeft"]'); await wait(200);
  // Громкость: two steps down make the music quieter (kept in sr_music_lvl, three pips lit); with the sounds switched off
  // their pips go grey, and + turns them back on
  await p.tap('.vb[data-opt="music-"]'); await wait(120); await p.tap('.vb[data-opt="music-"]'); await wait(350);
  const vol = await game(() => { const a = window.__sr.sfx; return { lvl: a.musLvl, kept: localStorage.getItem('sr_music_lvl'),
    pips: document.querySelectorAll('.vol[data-ch="music"] .vp i.on').length, gain: a.musicGain, sfx: a.sfxLvl, busGain: a.busGain }; });
  await p.tap('#soundBtn'); await wait(150);
  vol.greyed = await game(() => document.querySelector('.vol[data-ch="sfx"]').classList.contains('mute') && !window.__sr.sfx.on);
  await p.tap('.vb[data-opt="sfx+"]'); await wait(150);
  vol.back = await game(() => ({ on: window.__sr.sfx.on, lvl: window.__sr.sfx.sfxLvl, mute: document.querySelector('.vol[data-ch="sfx"]').classList.contains('mute'), label: document.getElementById('soundBtn').textContent }));
  await p.tap('.vb[data-opt="music+"]'); await wait(120); await p.tap('.vb[data-opt="music+"]'); await wait(150);
  vol.restored = await game(() => window.__sr.sfx.musLvl);
  check('громкость музыки и звуков: шаги тише и громче, выбор сохраняется, «+» включает выключенный звук',
    vol.lvl === 3 && vol.kept === '3' && vol.pips === 3 && vol.sfx === 5 && vol.busGain === 1 && (vol.gain === null || vol.gain < 0.7 * 0.5) &&
    vol.greyed && vol.back.on && vol.back.lvl === 5 && !vol.back.mute && /вкл/.test(vol.back.label) && vol.restored === 5, JSON.stringify(vol));
  // Масштаб поля: a step bigger draws the field with bigger pixels (a smaller canvas, less world in view), kept in sr_opts;
  // two more taps (мельче: never below one screen pixel a pixel, then обычный) bring it back
  const cw0 = await game(() => document.querySelector('canvas').width);
  await p.tap('.opt[data-opt="zoom"]'); await wait(200);
  const zoom = await game(() => ({ z: JSON.parse(localStorage.getItem('sr_opts') || '{}').zoom, cw: document.querySelector('canvas').width,
    label: document.querySelector('.opt[data-opt="zoom"]').textContent }));
  await p.tap('.opt[data-opt="zoom"]'); await wait(200);
  zoom.small = await game(() => document.querySelector('canvas').width);
  await p.tap('.opt[data-opt="zoom"]'); await wait(200);
  zoom.back = await game(() => ({ z: JSON.parse(localStorage.getItem('sr_opts') || '{}').zoom, cw: document.querySelector('canvas').width }));
  check('масштаб поля: крупнее и мельче меняют размер пикселя, выбор сохраняется',
    zoom.z === 1 && zoom.cw < cw0 && /крупнее/.test(zoom.label) && zoom.small >= cw0 && zoom.back.z === 0 && zoom.back.cw === cw0, JSON.stringify({ cw0, ...zoom }));
  await p.tap('#setBack'); await wait(200);

  // 2. a run: level-up cards, reroll, banish, taking a card
  await p.tap('#startBtn'); await wait(250);
  // the run setup is taller than a phone: «Назад» and «Играть» (the last hero, the picked map) stay at the bottom of the screen
  const goBar = await game(() => { const b = document.getElementById('goBtn'), r = b.getBoundingClientRect(), o = document.getElementById('overlay');
    return { text: b.innerText.replace(/\s+/g, ' '), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, scrolls: o.scrollHeight > o.clientHeight + 50 }; });
  check('выбор забега: «Играть» с героем и картой всегда внизу экрана телефона',
    goBar.scrolls && goBar.bottom <= goBar.vh && goBar.top > goBar.vh * 0.75 && /Латница/.test(goBar.text) && /Снежный перевал/.test(goBar.text), JSON.stringify(goBar));
  // map records on the picker: a laurel where the Lord fell (the saved chronicle has one win on the pass), the picked map's own record line
  const mrec = await game(() => ({ won: [...document.querySelectorAll('.mcard')].filter(c => c.querySelector('img.won')).map(c => c.dataset.id).join(),
    line: (document.querySelector('.mdesc .mrec') || {}).textContent || '' }));
  check('выбор карты: лавр там, где пал Владыка, и рекорд выбранной карты', mrec.won === 'pass' && mrec.line === 'Лучшее 15:00 · побед 1 из 3', JSON.stringify(mrec));
  const pickTheme = await game(() => window.__sr.musicTrack());
  // Облик победителя: only a hero who has beaten the Lord (the warden, in the saved chronicle) has a second look to pick
  const look0 = await game(() => ({ btns: [...document.querySelectorAll('.look')].map(b => b.dataset.id), src: document.querySelector('.hrow.sel .pt').src }));
  await p.tap('.look[data-id="warden"]'); await wait(250);
  const look1 = await game(() => ({ on: JSON.parse(localStorage.getItem('sr_meta')).looks.warden === true, src: document.querySelector('.hrow.sel .pt').src, sel: document.querySelector('.hrow.sel .pick').dataset.id }));
  await p.tap('.hrow.sel .pick'); await wait(400);
  check('облик победителя: только у героя с победой, меняет портрет и героя в забеге',
    look0.btns.join() === 'warden' && look1.on && look1.sel === 'warden' && look1.src !== look0.src && await game(() => window.__sr.game.look === 'alt'),
    JSON.stringify({ btns: look0.btns, on: look1.on, sel: look1.sel, same: look1.src === look0.src }));
  check('заставка останавливается, когда меню закрыто', await game(() => !window.__sr.titleRunning() && !document.getElementById('titleArt')));
  check('забег начался', await game(() => !!window.__sr.game && window.__sr.game.heroId === 'warden'));
  check('у карты своя музыка, слышна уже при выборе', pickTheme === 'run_pass' && await game(() => window.__sr.musicTrack() === 'run_pass'), pickTheme + ' / ' + await game(() => window.__sr.musicTrack()));
  // Рывок: the button throws the hero a short way and starts the cooldown sweep
  const dx0 = await game(() => ({ x: window.__sr.game.hero.x, y: window.__sr.game.hero.y }));
  await p.tap('#dashBtn'); await wait(300);
  const dash = await game(p0 => { const g = window.__sr.game; return { d: Math.round(Math.hypot(g.hero.x - p0.x, g.hero.y - p0.y)), cd: g.dashCd, sweep: document.getElementById('dashBtn').style.getPropertyValue('--cd') }; }, dx0);
  check('рывок: бросок героя и перезарядка на кнопке', dash.d >= 35 && dash.cd > 0 && parseInt(dash.sweep) > 0, JSON.stringify(dash));
  // Ветер в сапогах (Святилище): two dashes back to back, the second comes back on its own; without it the second waits.
  // On the button a gold bead stands for the stored dash; spent, it fills again with its own sweep
  const boots = await game(() => {
    const S = window.__sr, run = meta => {
      const g = createGame(5, { map: 'forest', god: true, meta }), ev = [];
      g.spawnAcc = -1e9;
      const step = (n, inp) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); for (const v of g.events) if (/^dash/.test(v)) ev.push(v); } };
      step(1, { x: 1, y: 0, dash: true }); step(20); step(1, { x: 1, y: 0, dash: true }); step(20); step(1, { x: 1, y: 0, dash: true }); step(60 * 7);
      return ev.join() + '/' + g.dashSpare;
    };
    const g = S.game, btn = document.getElementById('dashBtn'), keep = [g.stats.dashMore, g.dashSpare, g.spareCd, g.spareMax, g.dashCd, g.dashMax];
    const look = () => [btn.classList.contains('two'), btn.classList.contains('held'), btn.classList.contains('ready'), btn.style.getPropertyValue('--pcd'), getComputedStyle(document.getElementById('dashPip')).display].join();
    g.stats.dashMore = 1; g.dashSpare = 1; g.dashCd = 3; g.dashMax = 6; updateHud(); const held = look();
    g.dashSpare = 0; g.spareCd = 3; g.spareMax = 6; updateHud(); const spent = look();
    [g.stats.dashMore, g.dashSpare, g.spareCd, g.spareMax, g.dashCd, g.dashMax] = keep; updateHud(); const plain = look();
    return { plain: run({}), boots: run({ boots: 1 }), held, spent, back: plain, cost: S.shrineCost('boots', 1), name: S.SHRINE.boots.name };
  });
  check('Ветер в сапогах: два рывка подряд, второй копится сам; золотая бусина на кнопке',
    boots.plain === 'dash/0' && boots.boots === 'dash,dash2,dashback/1' && boots.held === 'true,true,true,0deg,block' && boots.spent === 'true,false,false,180deg,block'
      && /^false,false,(true|false),0deg,none$/.test(boots.back) && boots.cost === 120, JSON.stringify(boots));
  // Кузня (Святилище): the hero's own weapon starts the run a level or two up (never past its last), with a blow per level
  // over his head as it opens; the rest of the run deals the same (rng untouched); the intro names the weapon, the hero tab the upgrade
  const forge = await game(() => {
    const S = window.__sr, run = (meta, hero) => {
      const g = createGame(5, { map: 'forest', meta, hero: hero || 'wanderer' }), w = g.weapons[0];
      return [w.id + '@' + w.level, w.st.count + ':' + w.st.dmg, g.events.join(), g.fx.filter(f => f.type === 'forge').map(f => f.n + '>' + f.lv).join(), g.rng().toFixed(5)].join('/');
    };
    const g = S.game, w = g.weapons[0], keep = [g.stats.forge, w.level];
    g.stats.forge = 2; w.level = 3; showIntro(g); const intro = document.querySelector('#intro em') ? document.querySelector('#intro em').textContent : '';
    const row = /Кузня/.test(heroStats()) && /\+2 ур\./.test(heroStats());
    [g.stats.forge, w.level] = keep; showIntro(g); const plainIntro = !document.querySelector('#intro em'); hideIntro();
    return { none: run({}), one: run({ forge: 1 }), two: run({ forge: 2 }), over: run({ forge: 9 }), jester: run({ forge: 2 }, 'jester'),
      intro, row, plainIntro, cost: [S.shrineCost('forge', 1), S.shrineCost('forge', 2)].join() };
  });
  check('Кузня: оружие героя начинает забег на 1–2 уровня выше, удары молота над ним, жребий тот же; заставка называет оружие',
    forge.none === 'bolt@1/1:10///0.23801' && forge.one === 'bolt@2/2:10/forge/1>2/0.23801' && forge.two === 'bolt@3/2:15/forge2/2>3/0.23801'
      && forge.over === forge.two && /^disc@3\/2:15\/forge2\/2>3\//.test(forge.jester) && /^[А-ЯЁ][а-яё -]+ · ур\. 3$/.test(forge.intro) && forge.row && forge.plainIntro
      && forge.cost === '100,303', JSON.stringify(forge));
  // Походный мешок in the page: the pack pops open over the hero's head, then the cards «Походный мешок» of new items
  // only; a card taken closes the turn (the item is taken off again so the run below goes as before)
  await game(() => { const g = window.__sr.game; g.god = true; g.kitLeft = 1; window.__kitHad = Object.keys(g.passives); });
  for (let i = 0; i < 24 && !await game(() => window.__sr.game.kitTurn && !document.getElementById('overlay').hidden && document.querySelectorAll('.card').length > 0); i++) await wait(250);   // the run may not be 3 s old yet
  await wait(300);
  const kitP = await game(() => {
    const g = window.__sr.game, h2 = document.querySelector('#overlay h2'), sub = document.getElementById('choiceSub');
    return { h2: h2 ? h2.textContent : '', sub: sub ? sub.textContent : '', cards: document.querySelectorAll('.card').length, turn: g.kitTurn, left: g.kitLeft,
      kinds: (g.offer || []).map(c => c.kind + ':' + c.level + (window.__kitHad.includes(c.id) ? '!' : '')).join() };
  });
  await p.tap('.card[data-i="0"]'); await wait(400);
  const kitDone = await game(() => {
    const g = window.__sr.game, added = Object.keys(g.passives).filter(id => !window.__kitHad.includes(id));
    for (const id of added) delete g.passives[id]; recalcStats(g);
    return { added: added.length, turn: g.kitTurn, pend: g.pendingLevels, shut: document.getElementById('overlay').hidden };
  });
  check('Походный мешок: в начале забега карточки «Походный мешок» — только новые предметы; взятая закрывает выбор',
    kitP.h2 === 'Походный мешок' && kitP.sub === 'Выбери, что взять в дорогу' && kitP.cards === 3 && kitP.kinds === 'passive:1,passive:1,passive:1' && kitP.turn && kitP.left === 0
      && kitDone.added === 1 && !kitDone.turn && kitDone.pend === 0 && kitDone.shut, JSON.stringify({ kitP, kitDone }));
  await game(() => { const g = window.__sr.game; g.god = true; g.propT = 1e9; g.xp = g.xpNext - 0.01; g.gems.push({ x: g.hero.x, y: g.hero.y, v: 1 }); });
  await wait(1300);
  check('карточки нового уровня', await game(() => document.querySelectorAll('.card').length === 3));
  const before = await game(() => window.__sr.game.offer.map(c => c.id).join());
  await p.tap('#rerollBtn'); await wait(300);
  check('переброс сдаёт другие карточки', await game(() => window.__sr.game.offer.map(c => c.id).join()) !== before);
  await p.tap('#banishBtn'); await wait(200); await p.tap('.card[data-i="0"]'); await wait(300);
  check('изгнание', await game(() => window.__sr.game.banned.length === 1));
  const slid = await game(() => document.getElementById('cards').classList.contains('reveal'));   // the cards after a banish slide in anew
  await p.tap('.card[data-i="1"]');
  const lit = await game(() => ({ chosen: [...document.querySelectorAll('.card')].findIndex(b => b.classList.contains('chosen')), passed: document.querySelectorAll('.card.passed').length, open: !document.getElementById('overlay').hidden }));
  await wait(300);
  check('карточка взята', await game(() => !window.__sr.game.offer && window.__sr.game.pendingLevels === 0));
  check('взятая карточка вспыхивает, остальные отступают, потом поле', slid && lit.chosen === 1 && lit.passed === 2 && lit.open
    && await game(() => document.getElementById('overlay').hidden), JSON.stringify({ slid, ...lit }));
  // Четырёхлистник: at its third level every choice deals four cards, and the hero tab shows the chance
  const cloverGate = await game(() => {   // offered only after a reroll or a banish
    const S = window.__sr, g = S.game, ru = g.rerollsUsed, bu = g.banishesUsed, seen = () => { let n = 0; for (let i = 0; i < 300; i++) n += S.getUpgradeChoices(g, 4).some(c => c.id === 'clover'); return n; };
    const owned = g.passives.clover; delete g.passives.clover;   // the gate is for a clover not yet owned: the card taken above may have been it
    const ban = g.banned.slice(); g.banned = ban.filter(id => id !== 'clover');   // ...and the card banished above may have been it too
    g.rerollsUsed = g.banishesUsed = 0; const before = seen();
    g.rerollsUsed = 1; const after = seen();
    g.rerollsUsed = ru; g.banishesUsed = bu; g.banned = ban; if (owned) g.passives.clover = owned;
    return { before, after, banned: ban.includes('clover') };
  });
  check('Четырёхлистник выпадает только после переброса или изгнания', cloverGate.before === 0 && cloverGate.after > 0, JSON.stringify(cloverGate));
  await game(() => {
    const S = window.__sr, g = S.game;
    for (let l = 1; l <= 3; l++) S.applyUpgrade(g, { kind: 'passive', id: 'clover', level: l });
    g.rerollsUsed = 0;
    g.xp = g.xpNext - 0.01; g.gems.push({ x: g.hero.x, y: g.hero.y, v: 1 });
  });
  await wait(1300);
  const four = await game(() => ({ cards: document.querySelectorAll('.card').length, offer: window.__sr.game.offer.length, luck: window.__sr.game.stats.luck }));
  await p.tap('#rerollBtn'); await wait(300);
  const four2 = await game(() => document.querySelectorAll('.card').length);
  await p.tap('.card[data-i="3"]'); await wait(300);
  check('Четырёхлистник: четыре карточки на выборе, и после переброса тоже', four.cards === 4 && four.offer === 4 && four2 === 4 && await game(() => !window.__sr.game.offer),
    JSON.stringify({ four, four2 }));
  // item cards: this hero's number now → after (the sim's own recalcStats on a copy, the live stats untouched); an item whose text
  // only restates the number shows just the line from its second level, a new one keeps its text, a weapon has no line
  const sl = await game(() => {
    const g = window.__sr.game, lv = id => (g.passives[id] || 0) + 1, before = JSON.stringify(g.stats), hp = g.hero.maxHp;
    const pc = v => Math.abs(v) < 0.005 ? '0%' : (v > 0 ? '+' : '−') + Math.round(Math.abs(v) * 100) + '%', sp = g.stats.speed - 1;
    const r = { haste: statLine({ kind: 'passive', id: 'haste', level: lv('haste') }, 'T'), hasteLv: lv('haste'), want: `Скорость ${pc(sp)} → <b>${pc(sp + 0.1)}</b>`,
      heart: statLine({ kind: 'passive', id: 'heart', level: lv('heart') }, 'T'), hp, axe: statLine({ kind: 'weapon', id: 'axe', level: 2 }, 'T') };
    r.kept = JSON.stringify(g.stats) === before && g.hero.maxHp === hp;
    return r;
  });
  check('карточка предмета: «было → станет» для этого героя (у оружия свои числа, не эти)',
    sl.haste.includes(sl.want) && sl.haste.includes('>T<') === (sl.hasteLv === 1) && sl.heart.includes(`Здоровье ${sl.hp} → <b>${sl.hp + 20}</b>`) && sl.heart.includes('>T<')
    && sl.axe === '<span class="ctext">T</span>' && sl.kept, JSON.stringify(sl));
  // weapon cards: the next level in the weapon's own numbers. Where they say all the level does they stand in place of
  // its text; the holy flame's tongue and the prism's sweep keep the text over the numbers; the hammer's blow behind
  // keeps only its text, the flail's faster turn shows only its damage under the text, and the vine's longer reach only
  // its range. 102 levels of 20 weapons: 97 lines alone, 4 under the text. Counts include the mirror
  const wl = await game(() => {
    const g = window.__sr.game, W = (id, level) => weaponLine({ kind: 'weapon', id, level }), txt = w => w && w.html.replace(/<[^>]+>/g, '');
    let swap = 0, under = 0, none = [], bad = [];
    for (const id of ['bolt', 'orbit', 'aura', 'lightning', 'axe', 'spear', 'thorns', 'sickle', 'hammer', 'spirit', 'rune', 'prism', 'idol', 'stride', 'sling', 'gust', 'well', 'flail', 'vine', 'disc'])
      for (let L = 2; L <= 9; L++) { const w = W(id, L); if (w) { w.swap ? swap++ : under++; if (/undefined|NaN|null/.test(w.html)) bad.push(id + L); } else if (L <= 6) none.push(id + L); }
    const amt = g.stats.amount; g.stats.amount = 1; const mirror = txt(W('bolt', 2)); g.stats.amount = amt;
    return { swap, under, none, bad, bolt4: txt(W('bolt', 4)), aura4: txt(W('aura', 4)), aura6: W('aura', 6), mirror, first: W('bolt', 1), evo: weaponLine({ kind: 'evolve', id: 'bolt', level: 1 }) };
  });
  check('карточка оружия: «Перезарядка 1 → 0,8 с», «Жжёт раз в 0,5 → 0,4 с»; где числа говорят всё, они вместо текста',
    wl.swap === 97 && wl.under === 4 && wl.none.join() === 'hammer5' && !wl.bad.length && wl.bolt4 === 'Перезарядка 1 → 0,8 с' && wl.aura4 === 'Жжёт раз в 0,5 → 0,4 с'
      && wl.aura6 && !wl.aura6.swap && wl.mirror === 'Стрелы 2 → 3' && wl.first === null && wl.evo === null, JSON.stringify(wl));
  // and on the card itself: the line in place of the text, in the text's own style; a heal card closes the cards unchanged
  await game(() => { const g = window.__sr.game; g.offer = [{ kind: 'weapon', id: 'axe', level: 4 }, { kind: 'heal' }, { kind: 'weapon', id: 'aura', level: 6 }]; g.pendingLevels = 1; });
  let wCard = null;
  for (let i = 0; i < 20 && !wCard; i++) { await wait(150); wCard = await game(() => { const c = document.querySelectorAll('.card'); if (c.length !== 3) return null;
    return { axe: [...c[0].querySelectorAll('.ctext')].map(e => e.className + ':' + e.textContent), aura: [...c[2].querySelectorAll('.ctext,.cnow')].map(e => e.className) }; }); }
  if (wCard) { await wait(500); await p.tap('.card[data-i="1"]'); await wait(300); }
  check('карточка оружия на экране: «Перезарядка 1,7 → 1,4 с» вместо «Перезарядка быстрее»', wCard && wCard.axe.join() === 'ctext cnow wnum:Перезарядка 1,7 → 1,4 с'
    && wCard.aura.join() === 'ctext,cnow wnum' && await game(() => !window.__sr.game.offer && !document.querySelector('.card')), JSON.stringify(wCard));
  // Сверх предела: with every weapon and item at its top the cards turn to boons, the bread keeps the last place
  await game(() => {
    const S = window.__sr, g = S.game, real = c => c.kind === 'weapon' || c.kind === 'passive';
    for (let i = 0; i < 120; i++) { const c = S.getUpgradeChoices(g, 3).find(real); if (!c) break; S.applyUpgrade(g, c); }
    g.xp = g.xpNext - 0.01; g.gems.push({ x: g.hero.x, y: g.hero.y, v: 1 });
  });
  await wait(1300);
  const beyond = await game(() => ({ kinds: window.__sr.game.offer.map(c => c.kind).join(), badges: document.querySelectorAll('.card .badge.boon').length,
    sub: document.getElementById('choiceSub').textContent, might: window.__sr.game.stats.might, gold: window.__sr.game.gold }));
  await p.tap('.card[data-i="0"]'); await wait(300);
  const took = await game(() => ({ boons: { ...window.__sr.game.boons }, might: window.__sr.game.stats.might, gold: window.__sr.game.gold }));
  const tookN = Object.values(took.boons).reduce((a, b) => a + b, 0);
  check('сверх предела: дары вместо пустых карт (с четырёхлистником их три), хлеб последним, дар берётся',
    beyond.kinds === 'boon,boon,boon,heal' && beyond.badges === 3 && /на пределе/.test(beyond.sub) && tookN === 1 && (took.might > beyond.might || took.gold > beyond.gold || !took.boons.fury && !took.boons.purse),
    JSON.stringify({ beyond, took }));
  // …and once every boon but the coins is full, a level brings the coins (or the bread, to a hurt hero) at once: no cards, no pause
  const plain = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, keep = { ...g.boons }, sleep = ms => new Promise(r => setTimeout(r, ms));
    const over = () => !document.getElementById('overlay').hidden || document.querySelectorAll('.card').length > 0;
    for (const id in S.BOONS) if (S.BOONS[id].max) g.boons[id] = S.BOONS[id].max;
    g.offer = null; h.hp = h.maxHp;
    const gold0 = g.gold; let seen = false;
    g.pendingLevels = 1;
    for (let i = 0; i < 30 && g.pendingLevels; i++) { await sleep(50); seen = seen || over(); }
    const coins = { gold: g.gold - gold0, left: g.pendingLevels, seen };
    h.hp = h.maxHp - 50; const hp0 = h.hp; seen = false;
    g.pendingLevels = 1;
    for (let i = 0; i < 30 && g.pendingLevels; i++) { await sleep(50); seen = seen || over(); }
    const bread = { hp: Math.round(h.hp - hp0), left: g.pendingLevels, seen };
    g.boons = keep; h.hp = h.maxHp;
    return { coins, bread };
  });
  check('сверх предела: когда остались только монеты и хлеб, они берутся сами, без паузы (раненому хлеб)',
    plain.coins.gold >= 20 && !plain.coins.left && !plain.coins.seen && plain.bread.hp >= 35 && plain.bread.hp <= 50 && !plain.bread.left && !plain.bread.seen,
    JSON.stringify(plain));

  // Знамения: at 5:00 the sky gives a sign; of three omens the one taken stays to the end of the run
  await game(() => { const S = window.__sr, g = S.game; S.CONFIG.omen.at = [300, 600]; g.omenN = 0; g.omenOffer = null; g.t = 299.9; });
  await wait(1500);
  const om = await game(() => ({ cards: document.querySelectorAll('.panel.omen .card').length, offer: (window.__sr.game.omenOffer || []).slice() }));
  await p.tap('.panel.omen .card[data-i="0"]'); await wait(300);
  const om2 = await game(() => { const S = window.__sr, g = S.game; S.CONFIG.omen.at = []; return { omens: g.omens.slice(), offer: g.omenOffer, open: !document.getElementById('overlay').hidden }; });
  check('знамение: на 5:00 небо даёт три знака, взятый остаётся до конца забега',
    om.cards === 3 && om.offer.length === 3 && om2.omens.length === 1 && om2.omens[0] === om.offer[0] && !om2.offer && !om2.open, JSON.stringify({ om, om2 }));

  // 3. pause with both tabs, then a reload in the middle of the run
  await wait(400);
  await p.tap('#pauseBtn'); await wait(300);
  check('пауза: урон по оружию', await game(() => !!document.querySelector('.panel .dmg, .panel .build')));
  check('пауза: знамение названо и видно в сборке', await game(() => /Знамения: /.test(document.getElementById('panel').textContent) && (!!document.querySelector('.panel .pas .omen') || [...document.querySelectorAll('.panel .build li')].length > 0)));
  check('пауза: взятый дар виден в сборке', await game(() => !!document.querySelector('.panel .pas .boon') || [...document.querySelectorAll('.panel .build li')].some(li => /×1/.test(li.textContent))));
  await p.tap('.seg button[data-tab="hero"]'); await wait(200);
  check('пауза: характеристики героя', await game(() => document.querySelectorAll('.hstats li').length >= 10));
  check('пауза: шанс четвёртой карточки в характеристиках', await game(() => [...document.querySelectorAll('.hstats li')].some(li => /Удача/.test(li.textContent) && /100%/.test(li.textContent))));
  // Эволюции: a row for each weapon in hand under the slots taken; a weapon at its top level with its item says it is ready,
  // one without them says what it lacks (the run itself is put back as it was)
  await p.tap('.seg button[data-tab="evo"]'); await wait(200);
  const evo = await game(() => {
    const g = window.__sr.game, out = { rows: document.querySelectorAll('#pauseTab .evo li').length === g.weapons.length,
      slots: /Оружие \d из \d · предметы \d из \d/.test((document.querySelector('#pauseTab .lbl') || {}).textContent || '') };
    const ws = g.weapons.slice(), ps = { ...g.passives };
    g.weapons.length = 0; g.weapons.push({ id: 'bolt', level: 7, cd: 0 }); g.passives = { tome: 1 };
    out.ready = /Готово/.test(evoList());
    g.weapons[0].level = 3; g.passives = {}; const t = evoList();
    out.lacks = /уровень 3 из 7/.test(t) && /нужен «Песочные часы»/.test(t) && /class="off"/.test(t);
    g.weapons.length = 0; g.weapons.push(...ws); g.passives = ps;
    return out;
  });
  check('пауза: вкладка эволюций (строка на оружие, слоты, «готово» и чего не хватает)', evo.rows && evo.slots && evo.ready && evo.lacks, JSON.stringify(evo));
  await p.tap('.seg button[data-tab="dmg"]'); await wait(150);
  await p.reload(); await wait(500); await noOmens();
  check('сохранённый забег в меню', await game(() => !!document.getElementById('contBtn')));
  await p.tap('#contBtn'); await wait(400); await p.tap('#resumeBtn'); await wait(400);
  check('забег продолжился', await game(() => window.__sr.game && window.__sr.game.banned.length === 1 && !window.__sr.game.over && Object.keys(window.__sr.game.boons).length === 1 && window.__sr.game.omens.length === 1));
  // «Заново» in the pause starts over with the same hero and map (the left-behind run goes to the chronicle as abandoned)
  await game(() => { window.__sr.game.t = 30; });
  await p.tap('#pauseBtn'); await wait(300); await p.tap('#quitBtn'); await wait(400);
  check('«Заново» с тем же героем и картой', await game(() => window.__sr.game.heroId === 'warden' && window.__sr.game.mapId === 'pass' && window.__sr.game.t < 1),
    await game(() => window.__sr.game.heroId + ' ' + window.__sr.game.mapId));

  // Алтарь обета: stand on the altar, swear the vow, keep it, take the chest
  await game(() => { const g = window.__sr.game; g.god = true; g.altarT = 0.02; });
  await wait(200);
  await game(() => { const g = window.__sr.game, a = g.altar; g.hero.x = a.x; g.hero.y = a.y - 5; });
  await wait(1500);
  check('алтарь: обет дан, полоса обета на экране', await game(() => !!window.__sr.game.vow && !document.getElementById('vowbar').hidden));
  await game(() => { const v = window.__sr.game.vow; v.k0 -= v.need; });
  // the chest opens with a short scene first (Открытие сундука), then the cards come
  const scene = await p.waitForSelector('#chestFx', { timeout: 3000 }).then(() => true, () => false);
  const early = await game(() => document.querySelectorAll('.card').length);
  await p.waitForSelector('.card', { timeout: 4000 }).catch(() => {});
  check('алтарь: обет исполнен, сундук открылся сценой, потом карточки', await game(() => window.__sr.game.vowsKept === 1 && !window.__sr.game.vow && document.querySelectorAll('.card').length > 0) && scene && !early,
    JSON.stringify({ scene, early }));
  await p.tap('.card[data-i="0"]'); await wait(300);
  // Сундук стража: a guardian leaves the big chest (an elite the plain one); it holds two rewards: the scene plays once,
  // then the cards, and right after the first pick the second set with no scene
  const bigSim = await game(() => {
    const S = window.__sr, g = createGame(4, {}), h = g.hero; g.spawnAcc = -1e9; g.propT = g.starT = 1e9; g.xpNext = 1e9;
    const b = S.spawnEnemy(g, 'golem', h.x + 10, h.y); b.dead = true; S.killEnemy(g, b);
    const big = g.pickups.find(c => c.kind === 'chest'), gold0 = g.gold, ev = [];
    const coins = g.pickups.filter(c => c.kind === 'coin').reduce((n, c) => n + c.v, 0);
    for (let i = 0; i < 90; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(e => /chest/.test(e))); g.events.length = 0; }
    const out = { big: !!(big && big.big), pend: g.pendingChests, q: g.chestQ.join(), ev: ev.join(), chestGold: g.gold - gold0 - coins };
    const e = S.spawnEnemy(g, 'troll', h.x - 10, h.y); e.elite = true; e.dead = true; S.killEnemy(g, e);
    out.elite = g.pickups.filter(c => c.kind === 'chest').map(c => !!c.big).join();
    return out;
  });
  await game(() => { const g = window.__sr.game, h = g.hero; g.pickups.push({ kind: 'chest', big: true, x: h.x, y: h.y }); });
  const bigScene = await p.waitForSelector('#chestFx', { timeout: 3000 }).then(() => true, () => false);
  await p.waitForSelector('.card', { timeout: 4000 }).catch(() => {});
  const big1 = await game(() => ({ h2: document.querySelector('#panel h2').textContent, sub: document.getElementById('choiceSub').textContent, cards: document.querySelectorAll('.card').length, pend: window.__sr.game.pendingChests }));
  await p.tap('.card[data-i="0"]'); await wait(700);
  const big2 = await game(() => ({ sub: (document.getElementById('choiceSub') || {}).textContent || '', scene: !!document.getElementById('chestFx'), cards: document.querySelectorAll('.card').length, pend: window.__sr.game.pendingChests }));
  if (big2.cards) { await p.tap('.card[data-i="0"]'); await wait(300); }
  const big3 = await game(() => ({ pend: window.__sr.game.pendingChests, open: !!document.querySelector('.card') }));
  check('сундук стража: большой, две награды подряд, сцена одна, золота больше; у элиты обычный',
    bigSim.big && bigSim.pend === 2 && bigSim.q === 'big,more' && bigSim.ev === 'chest,bigchest' && bigSim.chestGold >= 30 && bigSim.chestGold <= 50 && bigSim.elite === 'false'
      && bigScene && big1.h2 === 'Сундук стража!' && /две награды/.test(big1.sub) && big1.cards >= 3 && big1.pend === 2
      && /Вторая награда/.test(big2.sub) && !big2.scene && big2.cards >= 3 && big2.pend === 1 && big3.pend === 0 && !big3.open, JSON.stringify({ bigSim, bigScene, big1, big2, big3 }));

  // an elite comes with a gift, and the banner names it
  const giftsBefore = await game(() => { const g = window.__sr.game; g.nextElite = g.t; return JSON.stringify(window.__sr.meta.gifts); });
  await wait(300);
  check('элита с даром и баннером', await game(() => { const e = window.__sr.game.enemies.find(x => x.elite);
    return !!e && !!e.trait && /элит/i.test(document.getElementById('banner').textContent); }), await game(() => document.getElementById('banner').textContent));
  const giftSeen = await game(b => { const S = window.__sr, e = S.game.enemies.filter(x => x.elite).pop(), was = JSON.parse(b);
    return { trait: e && e.trait, was: e && (was[e.trait] || 0), now: e && S.meta.gifts[e.trait] }; }, giftsBefore);
  check('пришедшая элита записывает свой дар в бестиарий', giftSeen.trait && giftSeen.now === giftSeen.was + 1, JSON.stringify(giftSeen));
  // Целящая элита: gathers light, then heals the hurt around it — not itself, not a guardian, not those out of reach
  const mend = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc, bossKeep = g.boss;
    for (const e of g.enemies) e.dead = true;
    const herdKeep = [g.herdT, g.herd]; g.spawnAcc = -1e9; g.weapons.length = 0; g.projectiles.length = 0; g.herdT = 1e9; g.herd = null;   // nothing else may touch the pack
    const put = (type, dx, dy) => { const e = S.spawnEnemy(g, type, h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; return e; };
    const el = S.makeElite(g, put('troll', 60, 0));
    el.trait = 'mend'; el.mendCd = 0.05; el.mendT = 0; el.hp = el.maxHp * 0.5;
    const near = put('skeleton', 75, 12), guard = put('golem', 40, -30), far = put('skeleton', 60, 120);
    for (const e of [near, guard, far]) e.hp = e.maxHp * 0.3;
    const seen = { up: false, mend: false };
    for (let i = 0; i < 70; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); seen.up ||= g.events.includes('mendup'); seen.mend ||= g.events.includes('mend'); g.events.length = 0; }
    const f = e => Math.round(e.hp / e.maxHp * 100);
    const out = { ...seen, near: f(near), guard: f(guard), far: f(far), self: f(el), fx: g.fx.some(x => x.type === 'mend') };
    for (const e of [el, near, guard, far]) e.dead = true;
    g.boss = bossKeep; [g.herdT, g.herd] = herdKeep; g.weapons.push(...keep); g.spawnAcc = acc;
    return out;
  });
  check('Целящая элита лечит раненых рядом, но не себя, не стража и не дальних', mend.up && mend.mend && mend.near === 60 && mend.guard === 30 && mend.far === 30 && mend.self === 50 && mend.fx, JSON.stringify(mend));
  // Стужевая элита: inside the frost round it the hero walks slower (the ellipse drawn on the ground: above it, as far
  // as its side reaches, is already outside); stepping in is heard once
  const chill = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc, bossKeep = g.boss;
    for (const e of g.enemies) e.dead = true;
    const herdKeep = [g.herdT, g.herd]; g.spawnAcc = -1e9; g.weapons.length = 0; g.projectiles.length = 0; g.herdT = 1e9; g.herd = null;
    const el = S.makeElite(g, S.spawnEnemy(g, 'troll', h.x + 200, h.y)); el.trait = 'frost'; el.speed = 0; el.dmg = 0;
    h.chillT = 0;
    let ins = 0;
    const walk = (n, mx) => { const x0 = h.x; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: mx, y: 0 }); if (g.events.includes('frostin')) ins++; g.events.length = 0; } return Math.abs(h.x - x0); };
    walk(3, 0); const before = ins;
    el.x = h.x + 20; el.y = h.y; walk(1, 0); const slow = walk(10, -1);   // (the cold takes hold on the first step)
    el.x = h.x + 200; walk(25, 0); const free = walk(10, -1);
    el.x = h.x; el.y = h.y + 30; walk(3, 0); const above = h.chillT > 0;   // 30 straight up: inside a circle of 40, outside the ellipse
    el.dead = true; g.boss = bossKeep; [g.herdT, g.herd] = herdKeep; g.weapons.push(...keep); g.spawnAcc = acc;
    return { before, ins, ratio: Math.round(slow / free * 100) / 100, above, slowAt: S.CONFIG.elite.traits.frost.slow };
  });
  check('Стужевая элита: в её стуже герой идёт медленнее, вход слышен один раз, над краем инея уже свободно',
    chill.before === 0 && chill.ins === 1 && Math.abs(chill.ratio - chill.slowAt) < 0.03 && !chill.above, JSON.stringify(chill));
  // Теневая элита: goes down into its shadow (out of reach), comes up 45 ahead of a walking hero (a still one: on its side
  // of him) 1.1 s later, stands while it rises, then walks again; never given to burrowers (own states)
  const shadeT = await game(() => {
    const S = window.__sr, run = walk => {
      const g = createGame(7, {}), h = g.hero, inp = walk ? { x: 1, y: 0 } : { x: 0, y: 0 };
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1;
      const el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x - 100, h.y), 'shade'); el.shadeCd = 0;
      const hp = h.hp;
      S.stepGame(g, 1 / 60, inp);
      const out = { down: g.events.includes('shadedown'), under: el.under, to: el.blink ? [Math.round(el.blink.tx - h.x), Math.round(el.blink.ty - h.y)] : null };
      const hp0 = el.hp; S.damageEnemy(g, el, 50, 1, 0, 0); out.safe = el.hp === hp0;
      g.events.length = 0;
      const t0 = g.t; let x1 = null;
      for (let i = 0; i < 100; i++) {
        S.stepGame(g, 1 / 60, inp);
        if (g.events.includes('shadeup') && out.up === undefined) out.up = +(g.t - t0).toFixed(2);
        if (!el.blink && out.done === undefined) { out.done = +(g.t - t0).toFixed(2); x1 = el.x; }
        g.events.length = 0;
      }
      out.hurt = Math.round(hp - h.hp); out.walks = x1 !== null && Math.abs(el.x - x1) > 3;
      const hp1 = el.hp; S.damageEnemy(g, el, 50, 1, 0, 0); out.hitAfter = el.hp < hp1;
      return out;
    };
    const kinds = type => { const g = createGame(8, { map: 'ash' }), n = {}; for (let i = 0; i < 280; i++) { const t = makeElite(g, S.spawnEnemy(g, type, 0, 0)).trait; n[t] = (n[t] || 0) + 1; } return n; };
    return { walk: run(true), still: run(false), worm: kinds('worm').shade || 0, skel: kinds('skeleton').shade || 0,
      sign: /^data:image/.test(S.renderer.giftIconURL('shade', 2)) };
  });
  check('Теневая элита: уходит в тень, где её не ранить, и через 1,1 с встаёт в 45 шагах на пути героя; поднявшись, снова идёт; червю этот дар не достаётся',
    [shadeT.walk, shadeT.still].every(o => o.down && o.under && o.safe && o.up >= 1.05 && o.up <= 1.15 && o.done >= 1.4 && o.done <= 1.5 && o.hurt === 0 && o.walks && o.hitAfter)
      && shadeT.walk.to[0] >= 44 && shadeT.walk.to[0] <= 46 && shadeT.walk.to[1] === 0 && shadeT.still.to[0] === -45 && shadeT.still.to[1] === 0
      && shadeT.worm === 0 && shadeT.skel >= 5 && shadeT.sign, JSON.stringify(shadeT));
  // Связующая элита: three chains go out 0.3 s apart to the nearest free foes within 60 (not to one 90 off); a blow on it
  // leaves it a quarter and gives each chained foe a quarter (amber numbers); a chained foe that falls snaps its chain,
  // and 4 s later a chain goes to the next free foe; when it falls every chain goes slack. Never given to burrowers
  const bindT = await game(() => {
    const S = window.__sr, g = createGame(6, {}), h = g.hero;
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1;
    const el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + 80, h.y), 'bind'), offs = [[20, 0], [-20, 10], [0, -25], [30, 30], [0, 90]];
    const foes = offs.map(([dx, dy]) => { const m = S.spawnEnemy(g, 'skeleton', el.x + dx, el.y + dy); m.hp = m.maxHp = 500; return m; });
    const pin = () => { el.x = h.x + 80; el.y = h.y; foes.forEach((m, i) => { if (!m.dead) { m.x = el.x + offs[i][0]; m.y = el.y + offs[i][1]; } }); };
    const ev = [], run = (sec, t0) => { for (let i = 0; i < Math.round(sec * 60); i++) { pin(); g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const v of g.events) if (/^bind/.test(v)) ev.push(v + '@' + (g.t - t0).toFixed(1)); } };
    const held = () => el.links.map(k => foes.findIndex(m => m.id === k.id)).join();
    let t0 = g.t; run(2.2, t0);
    const out = { links: held(), ev: ev.join(' ') }, hp0 = el.hp, fh = foes.map(m => m.hp);
    g.fx.length = 0; S.damageEnemy(g, el, 100, 0, 0, 0);
    out.kept = Math.round(hp0 - el.hp); out.loss = foes.map((m, i) => Math.round(fh[i] - m.hp)); out.nums = g.fx.filter(f => f.type === 'num' && f.bound).length;
    ev.length = 0; S.damageEnemy(g, foes[0], 9999, 0, 0, 0); t0 = g.t; run(4.5, t0);
    out.after = held(); out.ev2 = ev.join(' ');
    S.damageEnemy(g, el, 1e6, 0, 0, 0); out.free = el.dead && foes.every(m => !m.boundBy);
    const kinds = type => { const k = createGame(8, { map: 'ash' }); let n = 0; for (let i = 0; i < 280; i++) if (makeElite(k, S.spawnEnemy(k, type, 0, 0)).trait === 'bind') n++; return n; };
    return { ...out, worm: kinds('worm'), skel: kinds('skeleton'), sign: /^data:image/.test(S.renderer.giftIconURL('bind', 2)) };
  });
  check('Связующая элита: три цепи к ближним врагам; удар по ней делится по четверти на неё и каждого на цепи; павший рвёт цепь, через 4 с новая; падёт она — цепи спадают',
    bindT.links === '0,1,2' && bindT.ev === 'bindlink@1.2 bindlink@1.5 bindlink@1.8' && bindT.kept >= 22 && bindT.kept <= 28
      && bindT.loss.slice(0, 3).every(v => Math.abs(v - bindT.kept) <= 1) && bindT.loss[3] === 0 && bindT.loss[4] === 0 && bindT.nums === 4
      && bindT.after === '1,2,3' && bindT.ev2 === 'bindsnap@0.0 bindlink@4.0' && bindT.free && bindT.worm === 0 && bindT.skel >= 5 && bindT.sign, JSON.stringify(bindT));
  // Вязкая элита: a shot that flies into its circle (r 44) crawls at a third of its pace and ages a third as fast; one
  // loosed inside flies as usual; its first catch rings once; one under the ground slows nothing; a thicket is no shot
  const lagT = await game(() => {
    const S = window.__sr, g = createGame(6, {}), h = g.hero;
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1;
    const el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + 100, h.y), 'viscous'); el.hp = el.maxHp = 1e6;
    let ex = el.x, ey = el.y; const ev = [];
    const shot = (x, y) => { const p = { kind: 'bolt', x, y, vx: 120, vy: 0, dmg: 0, pierce: 1e9, r: 3, life: 5, hit: new Set(), kb: 0 }; g.projectiles.push(p); return p; };
    const step = n => { for (let i = 0; i < n; i++) { el.x = ex; el.y = ey; el.vx = el.vy = 0; g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => v === 'lagfirst')); } };
    const r2 = v => Math.round(v * 100) / 100, out = {};
    const A = shot(ex - 100, ey + 25); let x0 = A.x; step(1); out.out = r2((A.x - x0) * 60); out.outAge = r2((5 - A.life) * 60);
    for (let i = 0; i < 90 && !A.lag; i++) step(1);
    x0 = A.x; const l0 = A.life; step(6); out.in = r2((A.x - x0) * 10); out.inAge = r2((l0 - A.life) * 10); out.caught = g.lagShots;
    const B = shot(ex - 10, ey + 25); x0 = B.x; step(6); out.born = r2((B.x - x0) * 10); out.bornFree = !!B.lagFree && !B.lag; out.caught2 = g.lagShots;
    const C = shot(ex - 100, ey - 25); for (let i = 0; i < 90 && !C.lag; i++) step(1); out.second = !!C.lag; out.caught3 = g.lagShots; out.rings = ev.join();
    el.under = true; const D = shot(ex - 100, ey + 20); x0 = D.x; step(60); out.under = r2(D.x - x0); out.underLag = !!D.lag; el.under = false;
    const T = { kind: 'thorn', x: ex - 100, y: ey + 30, vx: 0, vy: 0, dmg: 0, pierce: 1e9, r: 4, life: 5, maxLife: 5, hitT: new Map(), kb: 0, seed: 0.5 };
    g.projectiles.push(T); step(1); ex = T.x + 20; ey = T.y - 10; const t0 = T.life; step(6); out.thorn = r2((t0 - T.life) * 10); out.thornLag = !!T.lag;
    const kinds = type => { const k = createGame(8, { map: 'ash' }); let n = 0; for (let i = 0; i < 280; i++) if (makeElite(k, S.spawnEnemy(k, type, 0, 0)).trait === 'viscous') n++; return n; };
    return { ...out, skel: kinds('skeleton'), sign: /^data:image/.test(S.renderer.giftIconURL('viscous', 2)) };
  });
  check('Вязкая элита: снаряд, влетевший в её круг, ползёт и стареет втрое медленнее; пущенный изнутри летит как обычно; первый пойманный звенит раз; под землёй она ничего не держит; заросль не снаряд',
    lagT.out === 120 && lagT.outAge === 1 && Math.abs(lagT.in - 40) < 0.5 && Math.abs(lagT.inAge - 1 / 3) < 0.02 && lagT.caught === 1
      && lagT.born === 120 && lagT.bornFree && lagT.caught2 === 1 && lagT.second && lagT.caught3 === 2 && lagT.rings === 'lagfirst'
      && lagT.under === 120 && !lagT.underLag && Math.abs(lagT.thorn - 1) < 0.02 && !lagT.thornLag && lagT.skel >= 5 && lagT.sign, JSON.stringify(lagT));
  // Двоящаяся элита: half a second after it comes, two hollow doubles stand by it in a line across its way to the hero;
  // they look like it (its health bar too) but bite nobody and carry nothing; a blow bursts one (no kill, no crystal, the
  // elite untouched) and it grows back 4 s later; every 6 s the real one takes another place in the same line; when it
  // falls its doubles go with it; a worm or a magpie never gets this gift
  const twinT = await game(() => {
    const S = window.__sr, g = createGame(6, {}), h = g.hero;
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1;
    const el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + 100, h.y), 'twins'); el.hp = el.maxHp = 1e6; el.speed = 0;
    const ev = [], out = {};
    const step = n => { for (let i = 0; i < n; i++) { h.x = 0; h.y = 0; g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^twin/.test(v)).map(v => v + '@' + g.t.toFixed(1))); } };
    const twins = () => g.enemies.filter(m => m.illusion === el.id && !m.dead);
    const ys = () => [el, ...twins()].map(m => m.y).sort((a, b) => a - b);   // the line turns a little after a swap: it stays across the way to the hero
    step(20); out.early = twins().length;
    step(20); const tw = twins(); out.n = tw.length;
    out.line = tw.map(m => Math.round(m.x - el.x) + ':' + Math.round(m.y - el.y)).sort().join();
    out.look = tw.every(m => m.hp === el.hp && m.maxHp === el.maxHp && m.dmg === 0 && m.xp === 0 && m.elite && m.trait === 'twins');
    const kills = g.kills, gems = g.gems.length, hp0 = el.hp;
    S.damageEnemy(g, tw[0], 50, 1, 0, 10);
    out.pop = tw[0].dead && g.twinPops === 1 && g.kills === kills && g.gems.length === gems && el.hp === hp0 && g.events.includes('twinpop');
    step(1); out.one = twins().length;
    while (g.t < 5.9) step(1);
    out.back = twins().length; const line0 = ys(), y0 = el.y, slot0 = el.twinSlot;
    step(18); out.swaps = g.twinSwaps; out.moved = Math.round(Math.abs(el.y - y0)); out.slot = el.twinSlot !== slot0; out.same = ys().every((y, i) => Math.abs(y - line0[i]) < 2);
    S.damageEnemy(g, el, 1e9, 1, 0, 0); step(1);
    out.fell = twins().length === 0 && g.kills === kills + 1 && g.twinPops === 1;
    out.ev = ev.join(' ');
    const kinds = type => { const k = createGame(8, { map: 'ash' }); let n = 0; for (let i = 0; i < 280; i++) if (makeElite(k, S.spawnEnemy(k, type, 0, 0)).trait === 'twins') n++; return n; };
    return { ...out, skel: kinds('skeleton'), worm: kinds('worm'), magpie: kinds('magpie'), sign: /^data:image/.test(S.renderer.giftIconURL('twins', 2)) };
  });
  check('Двоящаяся элита: двое пустых двойников в ряд поперёк её пути; не кусают, ничего не несут; от удара лопаются и через 4 с встают вновь; раз в 6 с настоящая меняет место в ряду; падёт она, уйдут и они',
    twinT.early === 0 && twinT.n === 2 && twinT.line === '0:-27,0:27' && twinT.look && twinT.pop && twinT.one === 1 && twinT.back === 2
      && twinT.swaps === 1 && twinT.moved === 27 && twinT.slot && twinT.same && twinT.fell
      && twinT.ev === 'twinup@0.5 twinup@0.5 twinup@4.7 twinswap@6.0' && twinT.skel >= 5 && twinT.worm === 0 && twinT.magpie === 0 && twinT.sign, JSON.stringify(twinT));
  // Ненасытная элита: from 2 s every 2.5 s it swallows the nearest plain foe touching it (no kill, no crystal), growing 7%,
  // +15% of its HP and +5% bite a meal; a foe too far off, another elite, a guardian are left; falling, it spills
  // crystals worth twice all it swallowed in a ring (six, and its own crystal); not given to a worm under the ash or a magpie
  const glutT = await game(() => {
    const S = window.__sr, g = createGame(6, {}), h = g.hero;
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.god = true;
    const el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + 100, h.y), 'glutton'); el.speed = 0;
    const hp0 = el.maxHp, r0 = el.r, d0 = el.dmg, kills = g.kills, t0 = g.t, ev = []; let fx = false;
    const put = (type, dx, dy) => { const e = S.spawnEnemy(g, type, el.x + dx, el.y + dy); e.speed = 0; e.dmg = 0; return e; };
    const near = [put('skeleton', el.r + 6, 0), put('skeleton', -el.r - 6, 0), put('slime', 0, el.r + 6)], far = put('skeleton', 0, -60);
    const other = makeElite(g, put('skeleton', 0, -el.r - 9), 'swift'); other.speed = 0; other.dmg = 0;
    const boss = put('golem', el.r + 12, el.r + 12);
    for (let i = 0; i < 60 * 10; i++) { h.x = 0; h.y = 0; g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => v === 'gulpfoe' || v === 'glutspill').map(v => v + '@' + (g.t - t0).toFixed(1))); if (g.events.includes('gulpfoe')) fx = fx || g.fx.some(f => f.type === 'gulp'); }
    const out = { ev: ev.join(' '), meals: el.meals, eaten: near.every(e => e.dead), left: !far.dead && !other.dead && !boss.dead, kills: g.kills - kills,
      grow: +(el.r / r0).toFixed(2), hp: +(el.maxHp / hp0).toFixed(2), dmg: +(el.dmg / d0).toFixed(2), xp: el.mealXp, own: el.xp, fx };
    const gems0 = g.gems.length, sum0 = g.gems.reduce((a, x) => a + x.v, 0);
    S.damageEnemy(g, el, 1e9, 0, 0, 0);
    out.spill = (g.gems.length - gems0) + '/' + +(g.gems.reduce((a, x) => a + x.v, 0) - sum0).toFixed(2); out.spills = g.gluttonSpills; out.meals2 = g.gluttonMeals;
    const kinds = type => { const k = createGame(8, { map: 'ash' }); let n = 0; for (let i = 0; i < 280; i++) if (makeElite(k, S.spawnEnemy(k, type, 0, 0)).trait === 'glutton') n++; return n; };
    out.skel = kinds('skeleton'); out.worm = kinds('worm'); out.magpie = kinds('magpie');
    out.sign = /^data:image/.test(S.renderer.giftIconURL('glutton', 2));
    return out;
  });
  check('Ненасытная элита: с 2-й секунды раз в 2,5 секунды глотает врага рядом (без победы и кристалла), растёт, крепнет и бьёт больнее; дальних, элиту и стража не трогает; погибнув, высыпает кристаллы вдвое за всех',
    glutT.ev === 'gulpfoe@2.0 gulpfoe@4.5 gulpfoe@7.0' && glutT.meals === 3 && glutT.eaten && glutT.left && glutT.kills === 0 && glutT.grow === 1.21 && glutT.hp === 1.45
      && glutT.dmg === 1.15 && glutT.fx && glutT.spill === `7/${2 * glutT.xp + glutT.own}` && glutT.spills === 1 && glutT.meals2 === 3 && glutT.skel >= 5 && glutT.worm === 0 && glutT.magpie === 0 && glutT.sign, JSON.stringify(glutT));
  // Заговорённая элита: as it comes a charm stone rises 60–90 behind the hero (away from the elite); while it stands a blow
  // on the elite does a fifth (jade number); a weapon chips the stone, one blow in 0.25 s, the 4th breaks it; the hero's
  // touch breaks it at once; with its elite fallen the stone crumbles; never in a mire pool
  const charmT = await game(() => {
    const S = window.__sr, g = createGame(6, {}), h = g.hero;
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.god = true; g.events.length = 0;
    const ev = [], step = n => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^charm(up|chip|break|fade)$/.test(v))); g.events.length = 0; } };   // events pushed between steps are read with the next one
    const el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + 100, h.y), 'charm'); el.speed = 0; el.dmg = 0;
    const c = g.charms[0], d = Math.hypot(c.x - h.x, c.y - h.y), behind = c.x < h.x && Math.abs(Math.atan2(c.y - h.y, h.x - c.x)) <= 0.56;
    step(30);
    const hp0 = el.hp; S.damageEnemy(g, el, 100, 1, 0, 0); const cut = +((hp0 - el.hp) / 100).toFixed(2);
    const jade = g.fx.some(f => f.type === 'num' && f.charm) && g.fx.some(f => f.type === 'charmglance');
    const hits = []; for (let i = 0; i < 5; i++) { S.damageEnemy(g, c, 10, 0, 0, 0); hits.push(c.hits); step(i === 2 ? 3 : 18); }   // blows 0.3 s apart, but the 4th only 0.05 s after the 3rd: it does nothing
    const chipped = c.dead && el.charm === 0 && g.charmsChipped === 1;
    const hp1 = el.hp; S.damageEnemy(g, el, 100, 1, 0, 0); const full = +((hp1 - el.hp) / 100).toFixed(2);
    const el2 = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x - 100, h.y), 'charm'); el2.speed = 0; el2.dmg = 0;
    const c2 = g.charms.find(o => !o.dead); step(1);
    const keep = !c2.dead; h.x = c2.x; h.y = c2.y - S.CONFIG.bog.foot; step(1);
    const touched = c2.dead && el2.charm === 0 && g.charmsTouched === 1;
    const el3 = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x, h.y - 100), 'charm'); el3.speed = 0; el3.dmg = 0;
    const c3 = g.charms.find(o => !o.dead); el3.hp = 1; S.damageEnemy(g, el3, 50, 0, 1, 0); step(1);
    const faded = c3.dead && g.charmsFaded === 1 && g.charms.length === 0;
    const m = createGame(3, { map: 'marsh' }); let wet = 0;
    for (let i = 0; i < 60; i++) { m.hero.x = i * 37; m.hero.y = i * 53; makeElite(m, S.spawnEnemy(m, 'skeleton', m.hero.x + 100, m.hero.y), 'charm'); const q = m.charms[m.charms.length - 1]; if (S.bogAt ? S.bogAt(m, q.x, q.y) : bogAt(m, q.x, q.y)) wet++; }
    return { d: Math.round(d), behind, cut, jade, hits: hits.join(), chipped, full, keep, touched, faded, ev: ev.join(' '), up: g.charmsUp, wet,
      sign: /^data:image/.test(S.renderer.giftIconURL('charm', 2)) };
  });
  check('Заговорённая элита: позади героя встаёт камень, удары по элите режет до пятой части; оружие скалывает камень за 4 удара (не чаще раза в 0,25 с), касание разбивает сразу, без элиты камень рассыпается',
    charmT.d >= 60 && charmT.d <= 90 && charmT.behind && charmT.cut >= 0.17 && charmT.cut <= 0.23 && charmT.jade && charmT.hits === '3,2,1,1,0' && charmT.chipped && charmT.full >= 0.9
      && charmT.keep && charmT.touched && charmT.faded && charmT.ev === 'charmup charmchip charmchip charmchip charmbreak charmup charmbreak charmup charmfade' && charmT.up === 3 && charmT.wet === 0 && charmT.sign, JSON.stringify(charmT));
  // Элита в каменном вихре: three stones whirl round it, 9 beyond its edge; a bolt that meets one is spent on it (a lone
  // bolt hurts it about half as much as it does a swift elite); a blow chips a stone, the 2nd (no sooner than 0.2 s) breaks
  // it, and 8 s later it grows back; a stone sweeping into the hero strikes him for 0.6 of the elite's bite, a dash carries
  // him through; with the elite fallen the stones drop (own states)
  const gyreT = await game(() => {
    const S = window.__sr, mk = () => { const g = createGame(5, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9; return g; };
    const ev = [], step = (g, n) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^gyre/.test(v))); g.events.length = 0; } };   // events pushed between steps are read with the next one
    const took = tr => { const g = mk(), h = g.hero; S.applyUpgrade(g, { kind: 'weapon', id: 'bolt', level: 1 });
      const el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + 70, h.y), tr); el.speed = 0; el.dmg = 0; el.hp = el.maxHp = 1e6;
      step(g, 600); return { took: 1e6 - el.hp, g, el }; };
    const G = took('gyre'), W = took('swift');
    const g = mk(), el = makeElite(g, S.spawnEnemy(g, 'skeleton', g.hero.x + 100, g.hero.y), 'gyre'); el.speed = 0; el.dmg = 0;
    const ring = g.gyres.map(c => Math.round(Math.hypot(c.x - el.x, (c.y - el.y) / 0.8) - el.r)).join();
    ev.length = 0;
    const c = g.gyres[0]; step(g, 30);
    const hits = []; for (let i = 0; i < 3; i++) { S.damageEnemy(g, c, 10, 0, 0, 0); hits.push(c.hits + (c.dead ? 'x' : '')); step(g, i === 0 ? 3 : 15); }   // the 2nd blow lands 0.05 s after the 1st: nothing
    const broke = c.dead; step(g, 60 * 8); const back = !c.dead && c.hits === 2;
    el.hp = 1; S.damageEnemy(g, el, 50, 0, 1, 0); step(g, 2); const fell = g.gyres.length === 0;
    const H = mk(), hh = H.hero; H.god = false; hh.hp = hh.maxHp = 1000;
    const e2 = makeElite(H, S.spawnEnemy(H, 'skeleton', hh.x + 18, hh.y), 'gyre'); e2.speed = 0;
    for (let i = 0; i < 120 && !H.gyreHits; i++) step(H, 1);
    const blow = 1000 - hh.hp, want = e2.dmg * 0.6;
    const D = mk(), dh = D.hero; D.god = false; dh.hp = dh.maxHp = 1000;
    const e3 = makeElite(D, S.spawnEnemy(D, 'skeleton', dh.x + 18, dh.y), 'gyre'); e3.speed = 0;
    for (let i = 0; i < 60; i++) { dh.dashT = 0.2; const x = dh.x, y = dh.y; step(D, 1); dh.x = x; dh.y = y; }   // dashing on the spot
    return { ring, k: +(G.took / W.took).toFixed(2), hits: hits.join(), broke, back, fell, hit: H.gyreHits >= 1, blow: Math.round(blow), want: Math.round(want), dashed: D.gyreHits,
      ev: [...new Set(ev)].sort().join(' '), sign: /^data:image/.test(S.renderer.giftIconURL('gyre', 2)), spr: S.renderer.sprite('gyreStone', 5).width };
  });
  check('Элита в каменном вихре: вокруг неё кружат три камня; одиночная стрела доходит до неё примерно вдвое реже; камень раскалывается со второго удара (не чаще раза в 0,2 с) и через 8 с отрастает; камень бьёт героя, рывок проносит; с павшей элитой камни падают',
    gyreT.ring === '9,9,9' && gyreT.k >= 0.3 && gyreT.k <= 0.8 && gyreT.hits === '1,1,0x' && gyreT.broke && gyreT.back && gyreT.fell && gyreT.hit && gyreT.blow >= gyreT.want - 2 && gyreT.blow <= gyreT.want + 2
      && gyreT.dashed === 0 && gyreT.ev === 'gyrebreak gyrechip gyrehit gyreregrow gyreup' && gyreT.sign && gyreT.spr > 8, JSON.stringify(gyreT));
  // Кандальная элита: it whirls its chain 0.7 s, then claps a shackle on the hero within reach: chained, running off past the
  // chain he keeps half his way and drags the elite (a still one) after him; after 5 s it springs open. A dash snaps it, the
  // elite's fall drops it, a hero out of reach when the swing ends is missed; one chain at a time; never on a burrower,
  // a diver, a tick or other foes that cannot hold it (own states)
  const shackT = await game(() => {
    const S = window.__sr, mk = () => { const g = createGame(5, { map: 'forest', god: true });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9; return g; };
    const ev = [], step = (g, n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); ev.push(...g.events.filter(v => /^shack/.test(v))); g.events.length = 0; } };
    const chained = (dx = 50) => { const g = mk(), h = g.hero, el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + dx, h.y), 'shackle'); el.speed = 0; el.dmg = 0; el.hp = el.maxHp = 1e6;
      let up = -1, on = -1; for (let i = 0; i < 400 && !g.shackle; i++) { step(g, 1); if (up < 0 && el.shackT > 0) up = i; } on = g.shackle ? g.t : -1; return { g, h, el, up, on }; };
    const A = chained(), L = A.g.shackle ? Math.round(A.g.shackle.L) : 0, wind = A.el.shackCd;
    const x0 = A.h.x; step(A.g, 30, { x: -1, y: 0 }); const ex0 = A.el.x, hx0 = A.h.x;
    step(A.g, 60, { x: -1, y: 0 }); const pace = +((hx0 - A.h.x) / 1).toFixed(1), dragged = +((ex0 - A.el.x) / 1).toFixed(1), taut = A.g.shackle && A.g.shackle.taut;
    step(A.g, 60 * 4, { x: 0, y: 0 }); const open = !A.g.shackle && A.g.shackOpen === 1, held = +A.g.shackHeld.toFixed(1);
    const fp = mk(); const f0 = fp.hero.x; step(fp, 60, { x: -1, y: 0 }); const free = +(f0 - fp.hero.x).toFixed(1);
    const B = chained(); step(B.g, 20); step(B.g, 1, { x: 0, y: 1, dash: true }); step(B.g, 2); const snapped = !B.g.shackle && B.g.shackSnaps === 1;
    const C = chained(); C.el.hp = 1; S.damageEnemy(C.g, C.el, 50, 0, 1, 0); step(C.g, 2); const fell = !C.g.shackle && C.g.shackFall === 1;
    const D = mk(), dh = D.hero, de = makeElite(D, S.spawnEnemy(D, 'skeleton', dh.x + 50, dh.y), 'shackle'); de.speed = 0; de.dmg = 0;
    for (let i = 0; i < 400 && !(de.shackT > 0); i++) step(D, 1);
    dh.x -= 150; step(D, 60); const missed = !D.shackle && D.shackMiss === 1 && D.shackles === 0;
    const E = chained(); const e2 = makeElite(E.g, S.spawnEnemy(E.g, 'skeleton', E.h.x, E.h.y + 50), 'shackle'); e2.speed = 0; e2.dmg = 0; e2.shackCd = 0;
    step(E.g, 120); const one = E.g.shackles === 1 && E.g.shackle.by === E.el.id && !(e2.shackT > 0);
    const cnt = {}; for (const ty of ['worm', 'vulture', 'tick', 'skeleton']) { cnt[ty] = 0; const g = mk(); for (let i = 0; i < 300; i++) { if (makeElite(g, S.spawnEnemy(g, ty, g.hero.x + 300, g.hero.y)).trait === 'shackle') cnt[ty]++; g.enemies.length = 0; } }
    return { up: A.up, on: +A.on.toFixed(2), L, wind, pace, dragged, taut, open, held, free, snapped, fell, missed, one, cnt: Object.values(cnt).join(),
      ev: [...new Set(ev)].sort().join(' '), sign: /^data:image/.test(S.renderer.giftIconURL('shackle', 2)) };
  });
  check('Кандальная элита: раскручивает цепь 0,7 с и приковывает героя; оттаскивая её, он бежит вдвое медленнее и тащит элиту за собой; через 5 с кандал спадает; рывок рвёт цепь, падение элиты сбрасывает, далёкого героя не достаёт; одна цепь за раз',
    shackT.L === 58 && shackT.wind === 8 && shackT.pace >= 27 && shackT.pace <= 31 && shackT.dragged >= 27 && shackT.dragged <= 31 && shackT.taut && shackT.free >= 56 && shackT.open && shackT.held >= 4.9 && shackT.held <= 5.1
      && shackT.snapped && shackT.fell && shackT.missed && shackT.one && /^0,0,0,\d+$/.test(shackT.cnt) && +shackT.cnt.split(',')[3] >= 8
      && shackT.ev === 'shackfree shackle shackmiss shacksnap shacktaut shackup' && shackT.sign, JSON.stringify(shackT));
  // Элита-метательница: the hero 40–160 off and in sight, it grabs the plain foe at its side, heaves it up 0.5 s (standing
  // still), then throws it where the hero will be (a runner: 0.8 of his run in the time left, a standing hero: his feet;
  // the mark follows him while it heaves and stays put once the foe is thrown); the landing strikes him for 1.5 × its bite and every plain foe in the ring (the thrown one too) for 30% of its health, and the
  // thrown one lies dazed 0.8 s. A hero who turns aside is missed; its fall while it heaves drops the foe; never on a
  // burrower, diver, tick, bat or wraith; not with the hero too near or too far
  const hurlT = await game(() => {
    const S = window.__sr, mk = () => { const g = createGame(5, { map: 'forest' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9; g.hero.maxHp = g.hero.hp = 1000; return g; };
    const ev = [], step = (g, n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); ev.push(...g.events.filter(v => /^hurl/.test(v))); g.events.length = 0; } };
    const rig = (dx = 80) => { const g = mk(), h = g.hero, el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + dx, h.y), 'hurler'); el.speed = 0; el.dmg = 10; el.hp = el.maxHp = 1e6;
      const sk = S.spawnEnemy(g, 'skeleton', el.x - el.r - 4, el.y); sk.speed = 0; sk.dmg = 0; return { g, h, el, sk }; };
    const A = rig(), by = S.spawnEnemy(A.g, 'skeleton', A.h.x + 6, A.h.y + 6); by.speed = 0; by.dmg = 0;
    let up = -1; for (let i = 0; i < 200 && up < 0; i++) { step(A.g, 1); if (A.sk.hurl) up = +A.g.t.toFixed(2); }
    A.el.speed = 20; const ex0 = A.el.x; step(A.g, 20); const still = Math.abs(A.el.x - ex0) < 0.01 && A.sk.under && A.sk.hurl.ph === 'lift';
    const land = [Math.round(A.sk.hurl.x1 - A.h.x), Math.round(A.sk.hurl.y1 - A.h.y)].join();
    A.el.speed = 0; const hp0 = A.h.hp; step(A.g, 60);
    const hit = Math.round(hp0 - A.h.hp), skLeft = +(A.sk.hp / A.sk.maxHp).toFixed(2), byLeft = +(by.hp / by.maxHp).toFixed(2), daze = A.sk.dazeT > 0.3 && !A.sk.under && !A.sk.hurl;
    const sx0 = A.sk.x, sy0 = A.sk.y; A.sk.speed = 30; step(A.g, 10); const lay = Math.hypot(A.sk.x - sx0, A.sk.y - sy0) < 0.01; A.h.x += 120; step(A.g, 50); const up2 = Math.hypot(A.sk.x - sx0, A.sk.y - sy0) > 2;
    const B = rig(); let lead = null; for (let i = 0; i < 300; i++) { step(B.g, 1, { x: 0, y: 1 }); if (!lead && B.sk.hurl) lead = Math.round(B.sk.hurl.y1 - B.h.y - 5); if (B.g.hurlHits || (lead && !B.sk.hurl)) break; }
    const run = [lead, B.g.hurlHits].join();
    const C = rig(); for (let i = 0; i < 300 && !C.sk.hurl; i++) step(C.g, 1, { x: 0, y: 1 });
    step(C.g, 12, { x: 1, y: 0 }); const fl = C.sk.hurl, follow = fl.ph === 'lift' && fl.x1 - C.h.x > 20 && Math.abs(fl.y1 - C.h.y - 5) < 3;
    for (let i = 0; i < 60 && C.sk.hurl.ph === 'lift'; i++) step(C.g, 1, { x: 1, y: 0 });
    const mx = C.sk.hurl.x1, my = C.sk.hurl.y1; step(C.g, 10, { x: 0, y: 1 }); const locked = !!C.sk.hurl && C.sk.hurl.x1 === mx && C.sk.hurl.y1 === my;
    step(C.g, 110, { x: 0, y: 1 });
    const turned = [C.g.hurls, C.g.hurlHits, follow, locked].join();
    const D = rig(); for (let i = 0; i < 300 && !D.sk.hurl; i++) step(D.g, 1); D.el.hp = 1; S.damageEnemy(D.g, D.el, 50, 0, 1, 0); step(D.g, 2);
    const dropped = D.g.hurlDrops === 1 && !D.sk.hurl && !D.sk.under && D.g.hurls === 0;
    const E = rig(30); step(E.g, 240); const F = rig(200); step(F.g, 240); const range = [E.g.hurlGrabs, F.g.hurlGrabs].join();
    const cnt = {}; for (const ty of ['worm', 'vulture', 'tick', 'bat', 'wraith', 'skeleton']) { cnt[ty] = 0; const g = mk(); for (let i = 0; i < 300; i++) { if (makeElite(g, S.spawnEnemy(g, ty, g.hero.x + 300, g.hero.y)).trait === 'hurler') cnt[ty]++; g.enemies.length = 0; } }
    return { up, still, land, hit, skLeft, byLeft, daze, lay, up2, run, turned, dropped, range, cnt: Object.values(cnt).join(),
      ev: [...new Set(ev)].sort().join(' '), sign: /^data:image/.test(S.renderer.giftIconURL('hurler', 2)) };
  });
  check('Элита-метательница: хватает врага рядом, 0,5 с держит над головой (стоит), круг идёт за героем и замирает при броске; удар 1,5 укуса, враги в круге теряют 30%, брошенный лежит 0,8 с; свернувший цел, павшая роняет',
    hurlT.up >= 2 && hurlT.up <= 2.1 && hurlT.still && hurlT.land === '0,5' && hurlT.hit === 15 && hurlT.skLeft >= 0.65 && hurlT.skLeft <= 0.75 && hurlT.byLeft >= 0.65 && hurlT.byLeft <= 0.75
      && hurlT.daze && hurlT.lay && hurlT.up2 && /^5[5-9],1$/.test(hurlT.run) && hurlT.turned === '1,0,true,true' && hurlT.dropped && hurlT.range === '0,0'
      && /^0,0,0,0,0,\d+$/.test(hurlT.cnt) && +hurlT.cnt.split(',')[5] >= 8 && hurlT.ev === 'hurlgo hurlland hurlup' && hurlT.sign, JSON.stringify(hurlT));
  // Возвратная элита: its echo is where it was 2.5 s ago (and as hurt as it was then); hurt by 4%+ since, it turns its
  // glass (0.6 s; first 4 s after it comes, then every 6 s) and steps back into the echo with that health. Unhurt, it
  // waits; the hero's touch breaks the echo; an echo left 120+ off is let go. Not a worm or a magpie
  const rwT = await game(() => {
    const S = window.__sr, mk = () => { const g = createGame(5, { map: 'forest' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9; g.hero.maxHp = g.hero.hp = 1000; return g; };
    const ev = [], step = (g, n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); ev.push(...g.events.filter(v => /^rewind/.test(v))); g.events.length = 0; } };
    const rig = () => { const g = mk(), h = g.hero, el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + 80, h.y), 'rewind'); el.speed = 0; el.dmg = 0; return { g, h, el }; };
    const A = rig(), ax = A.el.x; step(A.g, 150); A.el.x += 30; step(A.g, 30); S.damageEnemy(A.g, A.el, A.el.maxHp * 0.3, 0, 0, 0);
    let up = -1, back = -1; for (let i = 0; i < 150 && back < 0; i++) { step(A.g, 1); if (up < 0 && A.el.backT > 0) up = +A.g.t.toFixed(2); if (A.g.rewindN) back = +A.g.t.toFixed(2); }
    const at = Math.round(A.el.x - ax), full = A.el.hp === A.el.maxHp, heal = Math.round(A.g.rewindHeal / A.el.maxHp * 100), next = +A.el.backCd.toFixed(2);
    const B = rig(); step(B.g, 420); const calm = [B.g.rewindN, B.el.backT].join();
    const C = rig(), cx = C.el.x, cy = C.el.y; step(C.g, 120); C.el.x += 40; step(C.g, 30); C.h.x = cx; C.h.y = cy; step(C.g, 1);
    const broke = [C.g.rewindBroken, C.el.past.length, C.el.past[0].x === C.el.x].join();
    const D = rig(); step(D.g, 60); D.el.y += 150; step(D.g, 1); const far = [D.el.past.length, D.el.past[0].y === D.el.y, D.g.rewindN, D.g.rewindBroken].join();
    const cnt = {}; for (const ty of ['worm', 'magpie', 'skeleton']) { cnt[ty] = 0; const g = mk(); for (let i = 0; i < 300; i++) { const e = makeElite(g, S.spawnEnemy(g, ty, g.hero.x + 300, g.hero.y)); if (e.trait === 'rewind') cnt[ty]++; e.dead = true; } }
    return { up, back, at, full, heal, next, calm, broke, far, cnt: Object.values(cnt).join(), ev: [...new Set(ev)].sort().join(' '), sign: /^data:image/.test(S.renderer.giftIconURL('rewind', 2)) };
  });
  check('Возвратная элита: отголосок там, где она была 2,5 с назад; раненая на 4% и больше, через 4 с поворачивает часы (0,6 с) и шагает в отголосок со здоровьем тех пор, потом раз в 6 с; целая ждёт; касание героя разбивает отголосок, брошенный далеко отпускается; не червь и не сорока',
    rwT.up >= 3.95 && rwT.up <= 4.05 && rwT.back >= 4.55 && rwT.back <= 4.65 && rwT.at === 0 && rwT.full && rwT.heal >= 26 && rwT.heal <= 34 && rwT.next === 6
      && rwT.calm === '0,0' && rwT.broke === '1,1,true' && rwT.far === '1,true,0,0' && /^0,0,\d+$/.test(rwT.cnt) && +rwT.cnt.split(',')[2] >= 8
      && rwT.ev === 'rewind rewindbreak rewindup' && rwT.sign, JSON.stringify(rwT));
  // Репейная элита: with the hero within 150 and in sight it bristles (0.55 s; first 2 s after it comes, then every 4.5 s)
  // and flings 3 burrs in a fan at him; one that meets him sticks (not mid-dash): every burr on him makes each wound 15%
  // heavier, 4 at most (a fifth pushes the oldest off); each falls off 6 s after it stuck. Missed ones lie 5 s and stick
  // to the hero who steps within 9 of them. Its fall sheds all of its burrs. Not a worm or a magpie
  const burrCk = await game(() => {
    const S = window.__sr, mk = () => { const g = createGame(5, { map: 'forest' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9; g.hero.maxHp = g.hero.hp = 1000; return g; };
    const ev = [], step = (g, n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); ev.push(...g.events.filter(v => /^burr/.test(v))); g.events.length = 0; } };
    const rig = (dx = 80) => { const g = mk(), h = g.hero, el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + dx, h.y), 'burr'); el.speed = 0; el.dmg = 0; return { g, h, el }; };
    const burr = (g, x, y, o = {}) => { const z = { kind: 'burr', by: 'skeleton', src: -1, x, y, vx: 0, vy: 0, r: 3, dmg: 0, t: 0, fly: 1, life: 6, lay: false, seed: 0, dead: false, ...o }; g.hazards.push(z); return z; };
    const live = g => g.hazards.filter(z => z.kind === 'burr' && !z.dead);
    const A = rig(); let up = -1, out = -1, stick = -1;
    for (let i = 0; i < 300 && stick < 0; i++) { step(A.g, 1); if (up < 0 && A.el.burrT > 0) up = +A.g.t.toFixed(2); if (out < 0 && A.g.burrThrown) out = +A.g.t.toFixed(2); if (A.g.burrStuck) stick = +A.g.t.toFixed(2); }
    const flying = live(A.g).length, hp0 = A.h.hp; hurtHero(A.g, 20, 'skeleton');
    const hit = +(hp0 - A.h.hp).toFixed(2), extra = +A.g.burrExtra.toFixed(2);
    step(A.g, 120); const lying = live(A.g).filter(z => z.lay).length;
    let two = -1, off = -1; for (let i = 0; i < 600 && off < 0; i++) { step(A.g, 1); if (two < 0 && A.g.burrs.length === 2) two = +A.g.t.toFixed(2); if (two > 0 && A.g.burrs.length < 2) off = +A.g.t.toFixed(2); }
    S.damageEnemy(A.g, A.el, 1e9, 0, 0, 0); step(A.g, 1);
    const shed = [A.g.burrs.length, A.g.burrShed, live(A.g).length].join();
    const B = rig(300); for (let i = 0; i < 5; i++) burr(B.g, B.h.x, B.h.y);
    step(B.g, 1); const max = [B.g.burrs.length, B.g.burrStuck, B.g.burrPeak].join(), hp1 = B.h.hp; hurtHero(B.g, 20, 'skeleton'); const hit4 = +(hp1 - B.h.hp).toFixed(2);
    const C = rig(300); C.h.dashT = 0.2; burr(C.g, C.h.x, C.h.y); step(C.g, 1); const dashed = [C.g.burrs.length, live(C.g).length].join();
    const D = rig(300), z = burr(D.g, D.h.x + 30, D.h.y, { fly: 0, life: 5 }); step(D.g, 1); const laid = z.lay && !z.vx;
    D.h.x += 20; step(D.g, 1); const miss = D.g.burrs.length; D.h.x += 2; step(D.g, 1); const picked = D.g.burrs.length;
    const E = rig(300), z2 = burr(E.g, E.h.x + 40, E.h.y, { fly: 0, life: 5 }); step(E.g, 299); const kept = !z2.dead; step(E.g, 2); const gone = z2.dead;
    const F = rig(200); step(F.g, 300); const calm = [F.g.burrThrown, F.el.burrT].join();
    const cnt = {}; for (const ty of ['worm', 'magpie', 'skeleton']) { cnt[ty] = 0; const g = mk(); for (let i = 0; i < 300; i++) { const e = makeElite(g, S.spawnEnemy(g, ty, g.hero.x + 300, g.hero.y)); if (e.trait === 'burr') cnt[ty]++; e.dead = true; } }
    return { up, out, stick, flying, hit, extra, lying, two, off, shed, max, hit4, dashed, laid, miss, picked, kept, gone, calm, cnt: Object.values(cnt).join(), ev: [...new Set(ev)].sort().join(' '), sign: /^data:image/.test(S.renderer.giftIconURL('burr', 2)) };
  });
  check('Репейная элита: через 2 с топорщит репьи (0,55 с) и швыряет веер из 3; прилипший делает рану на 15% сильнее, до 4 (пятый сбивает старый), отпадает через 6 с; рывок проносит сквозь, лежащий липнет в 9 шагах, лежит 5 с; её смерть стряхивает все; не червь и не сорока',
    burrCk.up >= 1.95 && burrCk.up <= 2.05 && burrCk.out >= 2.5 && burrCk.out <= 2.6 && burrCk.stick > burrCk.out && burrCk.stick < burrCk.out + 1 && burrCk.flying === 2
      && burrCk.hit === 23 && burrCk.extra === 3 && burrCk.lying === 2 && Math.abs(burrCk.off - burrCk.stick - 6) < 0.05 && burrCk.two > burrCk.stick + 4 && burrCk.shed === '0,1,0'
      && burrCk.max === '4,5,4' && burrCk.hit4 === 32 && burrCk.dashed === '0,1' && burrCk.laid && burrCk.miss === 0 && burrCk.picked === 1 && burrCk.kept && burrCk.gone
      && burrCk.calm === '0,0' && /^0,0,\d+$/.test(burrCk.cnt) && +burrCk.cnt.split(',')[2] >= 8 && burrCk.ev === 'burrshed burrstick burrthrow burrup' && burrCk.sign, JSON.stringify(burrCk));
  // Элита с бубном: beats a tambourine every 2.8 s (the first 1.6 s after it comes) while the hero is within 170. For 0.9 s before
  // a beat the plain foes in its circle (78 across, 0.75 as tall) walk at a tenth of their pace; the beat runs out at 230 a second
  // and each foe it reaches bounds for 0.5 s at 2.6 × its pace, no faster than 1.9 × the hero. Its fall dazes them for 1.6 s
  const taborCk = await game(() => {
    const S = window.__sr, ev = [];
    const mk = () => { const g = createGame(5, { map: 'forest' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.hero.maxHp = g.hero.hp = 1e6; return g; };
    const step = (g, n) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^tabor/.test(v))); g.events.length = 0; } };
    const foe = (g, x, y, speed = 20) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.speed = speed; e.dmg = 0; e.hp = e.maxHp = 1e6; e.riseT = 0; return e; };
    const rig = (dx = 60) => { const g = mk(), h = g.hero, el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + dx, h.y), 'tabor'); el.speed = 0; el.dmg = 0; el.hp = el.maxHp = 1e6; return { g, h, el }; };
    const gone = (g, o, n) => { const x = o.x, y = o.y; step(g, n); return Math.hypot(o.x - x, o.y - y); };
    const A = rig(), a1 = foe(A.g, A.el.x + 25, A.h.y), a2 = foe(A.g, A.el.x + 60, A.h.y, 0), a3 = foe(A.g, A.el.x + 92, A.h.y, 0), a4 = foe(A.g, A.el.x, A.h.y + 57, 0), a5 = foe(A.g, A.el.x, A.h.y - 68, 0), fast = foe(A.g, A.el.x + 40, A.h.y + 20, 60);
    const mate = makeElite(A.g, S.spawnEnemy(A.g, 'skeleton', A.el.x + 40, A.h.y - 24), 'ward'); mate.dmg = 0;
    step(A.g, 30); const walk = +gone(A.g, a1, 6).toFixed(1); step(A.g, 10);   // 0.77 s in: the hush has begun
    const hush = [+gone(A.g, a1, 45).toFixed(1), a2.hushT > 0, a3.hushT > 0, a4.hushT > 0, a5.hushT > 0, mate.hushT > 0, fast.hushT > 0].join();
    let n = 0; while (!A.g.tabBeats && n < 30) { step(A.g, 1); n++; }
    const at = +A.g.t.toFixed(2), t0 = A.g.t, reach = {}; let bound = 0, x1 = a1.x;
    for (let i = 0; i < 40; i++) { step(A.g, 1); for (const [k, o] of [['a1', a1], ['a2', a2], ['a4', a4]]) if (o.surgeT > 0 && !(k in reach)) reach[k] = +(A.g.t - t0).toFixed(2); if (a1.surgeT > 0 || i < 8) bound = x1 - a1.x; }
    const beat = [reach.a1 <= 0.12, reach.a2 >= 0.24 && reach.a2 <= 0.29, reach.a4 >= 0.31 && reach.a4 <= 0.36, +a1.surge.toFixed(2), +fast.surge.toFixed(2), 'surge' in a3, 'surge' in a5, 'surge' in mate, A.g.tabSurged].join();
    const far = Math.round(bound); step(A.g, 170); const again = A.g.tabBeats;
    const near = [a1, a2, a4, fast].filter(o => Math.hypot(o.x - A.el.x, (o.y - A.el.y) / 0.75) < 78).length;
    S.damageEnemy(A.g, A.el, 1e9, 0, 0, 0); const dz = [A.g.tabFalls, A.g.tabDazed >= near && near > 0, a1.dazeT, a3.dazeT > 0 || a5.dazeT > 0, mate.dazeT > 0].join();
    const stood = +gone(A.g, a1, 60).toFixed(1);
    const B = rig(200); const b1 = foe(B.g, B.el.x + 25, B.h.y); step(B.g, 240); const off = [B.g.tabBeats, B.el.tabCd >= 1.2 || B.el.tabCd === 1.6, b1.hushT > 0].join();
    const C = rig(); step(C.g, 60); const c0 = C.el.tabCd < 0.7; C.el.fearT = 0.2; step(C.g, 6); const scared = [c0, C.el.tabCd >= 1.19].join();
    const cnt = {}; for (const ty of ['worm', 'magpie', 'skeleton']) { cnt[ty] = 0; const g = mk(); for (let i = 0; i < 300; i++) { const e = makeElite(g, S.spawnEnemy(g, ty, g.hero.x + 300, g.hero.y)); if (e.trait === 'tabor') cnt[ty]++; e.dead = true; } }
    return { walk, hush, at, beat, far, again, dz, stood, off, scared, cnt: Object.values(cnt).join(), ev: [...new Set(ev)].sort().join(' '), sign: /^data:image/.test(S.renderer.giftIconURL('tabor', 2)) };
  });
  check('Элита с бубном: 0,9 с до удара толпа в её круге почти стоит, удар волной бежит от неё, и каждый, до кого он дошёл, прыгает к герою; когда она падает, толпа стоит оглушённая',
    taborCk.walk === 2 && taborCk.hush === '1.5,true,false,true,false,false,true' && taborCk.at === 1.62 && taborCk.beat === 'true,true,true,2.6,1.84,false,false,false,4' && taborCk.far >= 25 && taborCk.far <= 28
      && taborCk.again === 2 && taborCk.dz === '1,true,1.6,false,false' && taborCk.stood === 0 && taborCk.off === '0,true,false' && taborCk.scared === 'true,true'
      && /^0,0,\d+$/.test(taborCk.cnt) && +taborCk.cnt.split(',')[2] >= 6 && taborCk.ev === 'taborbeat taborfall taborhush' && taborCk.sign, JSON.stringify(taborCk));
  // Заводная элита: stands 0.8 s, then 3 s of the spring (from twice her pace down to half), 1.1 s to wind up, and so on. The hero
  // running three quarters round her within 85 (either way; back undoes it, staying off lets it down) breaks the spring; till then her
  // case takes half of every blow. Then three runs of a
  // whirl through the thickest of the crowd (half of a foe's health each, elites and he himself unharmed), 1.6 s dazed; from the
  // break till then blows on her count double; after that she walks as any other
  const toyCk = await game(() => {
    const S = window.__sr, ev = [], T = S.CONFIG.elite.traits.toy;
    const mk = () => { const g = createGame(5, { map: 'forest' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.hero.maxHp = g.hero.hp = 1e6; g.stats.crit = -1; g.view = { w: 260, h: 460 }; return g; };
    const step = (g, n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); ev.push(...g.events.filter(v => /^toy/.test(v)).map(v => v + '@' + g.t.toFixed(1))); g.events.length = 0; } };
    const rig = (dx = 45, dy = 0, type = 'skeleton') => { const g = mk(), h = g.hero, el = makeElite(g, S.spawnEnemy(g, type, h.x + dx, h.y + dy), 'toy'); el.hp = el.maxHp = 1e6; el.dmg = 0; return { g, h, el }; };
    const put = (g, x, y, type = 'slime') => { const o = S.spawnEnemy(g, type, x, y); o.speed = 0; o.dmg = 0; o.hp = o.maxHp = 1000; return o; };
    // the hero set down `da` further round her, `r` off
    const round = ({ g, h, el }, da, r = 45, n = 1) => { for (let i = 0; i < n; i++) { const b = Math.atan2(h.y - el.y, h.x - el.x) + da; h.x = el.x + Math.cos(b) * r; h.y = el.y + Math.sin(b) * r; step(g, 1); } };
    const out = {};
    { const A = rig(110), v = [], sp = A.el.speed; ev.length = 0; for (let i = 0; i < 300; i++) { const x = A.el.x; step(A.g, 1); v.push(Math.abs(A.el.x - x) * 60 / sp); A.h.x = A.el.x - 110; }
      out.pace = [v[20], v[50], v[220], v[250]].map(q => q.toFixed(1)).join(); out.beat = ev.join(' '); }
    { const B = rig(); B.el.speed = 0; step(B.g, 1); ev.length = 0; round(B, 0.05, 45, 40); const a40 = B.el.toyA; round(B, -0.05, 45, 20); const back = B.el.toyA; round(B, 0.05, 90, 10); const off = B.el.toyA; round(B, 0.05, 11, 10); const close = B.el.toyA;
      out.turn = [a40, back, off, close].map(q => q.toFixed(2)).join(); round(B, 0.05, 45, 1); while (B.el.toySt !== 'spin' && ev.length < 40) round(B, 0.05, 45, 1); out.clicks = ev.filter(q => !/go|wind/.test(q)).map(q => q.split('@')[0]).join(' '); out.end = B.el.toyA.toFixed(1); }
    { const D = rig(), g = D.g; D.el.speed = 0; D.el.x = D.h.x + 45; step(g, 1); const foes = []; for (let i = 0; i < 6; i++) foes.push(put(g, D.el.x + 34 + i * 4, D.el.y - 9 + i % 3 * 9)); const lone = put(g, D.el.x - 14, D.el.y - 44), two = makeElite(g, put(g, D.el.x + 40, D.el.y + 4), 'ward'), hp2 = two.hp; two.speed = 0;
      D.el.toyA = -6.2; D.el.toyOn = true; D.el.toyB = Math.PI; const hx = D.h.hp; ev.length = 0; round(D, -0.1, 45, 1); const x0 = D.el.x, t0 = g.t, spin = D.el.toySt; step(g, 32); const ran = D.el.x - x0 > 45 && Math.abs(D.el.y - D.h.y) < 25, hits1 = g.toyHits; const hp1 = Math.min(...foes.map(o => o.hp));
      const h0 = D.el.hp; damageEnemy(g, D.el, 100, 0, 0, 0); const dbl = h0 - D.el.hp; step(g, 72); out.spin = [spin, ran, hits1 >= 6, hp1 >= 400 && hp1 <= 560, g.toyRuns, D.el.toySt, D.el.dazeT > 1.4, two.hp === hp2, D.h.hp === hx].join();
      out.dbl = dbl >= 180 && dbl <= 220; step(g, 110); const h1 = D.el.hp; damageEnemy(g, D.el, 100, 0, 0, 0); const one = h1 - D.el.hp; out.one = one >= 90 && one <= 110; out.after = toyPace(D.el); out.kept = D.el.trait + D.el.toyLeg; }
    { const E = rig(); E.el.speed = 0; for (let i = 0; i < 4; i++) put(E.g, E.el.x + 30, E.el.y + i * 6); step(E.g, 1); E.el.toyA = 6.25; E.el.toyOn = true; E.el.toyB = Math.PI; round(E, 0.1); step(E.g, 10); const L = loadRun(saveRun(E.g)); const e = L && L.enemies.find(o => o.trait === 'toy'); const st = e && e.toySt; if (L) { L.view = { w: 260, h: 460 }; step(L, 110); } out.save = [st, e && e.toySt, L && L.toyRuns].join(); }
    { const F = rig(); F.el.speed = 0; step(F.g, 60); F.el.trapT = 5; const t = F.el.toyT; step(F.g, 30); out.held = F.el.toyT === t; F.el.trapT = 0; const h0 = F.el.hp; damageEnemy(F.g, F.el, 100, 0, 0, 0); const cut = h0 - F.el.hp; out.cased = cut >= 45 && cut <= 55 && F.g.events.includes('clank'); }
    const cnt = {}; for (const ty of ['worm', 'boar', 'archer', 'skeleton']) { cnt[ty] = 0; const g = mk(); for (let i = 0; i < 400; i++) { const e = makeElite(g, S.spawnEnemy(g, ty, g.hero.x + 300, g.hero.y)); if (e.trait === 'toy') cnt[ty]++; e.dead = true; } }
    out.cnt = Object.values(cnt).join(); out.sign = /^data:image/.test(S.renderer.giftIconURL('toy', 2)); S.renderer.draw(createGame(5, { map: 'forest' }), null, 0.5, 0);
    return out;
  });
  check('Заводная элита: пружина гонит её вдвое быстрее, потом всё тише, и она встаёт завестись; корпус гасит половину удара; три четверти круга вокруг неё ломают пружину: три пролёта волчком сквозь самую гущу, враги теряют по половине здоровья, она оглушена и ранится вдвое',
    toyCk.pace === '0.0,2.0,0.6,0.0' && toyCk.beat === 'toygo@0.8 toywind@3.8 toygo@4.9' && toyCk.turn === '2.00,1.00,0.92,0.83' && toyCk.clicks === 'toyk1 toyk1 toyk2 toyk3 toyburst toyspin' && toyCk.end === '4.7'
      && toyCk.spin === 'spin,true,true,true,3,done,true,true,true' && toyCk.dbl && toyCk.one && toyCk.after === 1 && toyCk.cased && toyCk.kept === 'toy3' && toyCk.save === 'spin,done,3' && toyCk.held
      && /^0,0,0,\d+$/.test(toyCk.cnt) && +toyCk.cnt.split(',')[3] >= 7 && toyCk.sign, JSON.stringify(toyCk));
  // Элита-подменыш: with the hero 34 to 125 off, on screen and free it stands still 0.9 s, two threads between them (the first
  // time 2.2 s after it comes, then every 7 s), and they fly to each other's places in 0.42 s: he is out of reach till 0.6 s after,
  // it lies dazed 0.8 s. A dash, or getting further than 150 off, breaks the threads and it is dazed 1.5 s
  const swapCk = await game(() => {
    const S = window.__sr, ev = [];
    const mk = () => { const g = createGame(5, { map: 'forest' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.hero.maxHp = g.hero.hp = 1e6; g.view = { w: 260, h: 460 }; return g; };
    const step = (g, n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); ev.push(...g.events.filter(v => /^swap/.test(v))); g.events.length = 0; } };
    const rig = (dx = 60, dy = 0) => { const g = mk(), h = g.hero, el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy), 'swap'); el.hp = el.maxHp = 1e6; if (dx !== 90) el.speed = 0; return { g, h, el }; };
    const until = (g, f, n = 400) => { let i = 0; while (!f() && i++ < n) step(g, 1); return +g.t.toFixed(2); };
    const A = rig(90), at = until(A.g, () => A.el.swapT > 0), ex = A.el.x, ey = A.el.y, hx = A.h.x, hy = A.h.y;
    step(A.g, 30); const still = +Math.hypot(A.el.x - ex, A.el.y - ey).toFixed(2);
    const go = until(A.g, () => A.g.swap); const up = [A.el.under, !!A.h.fly, A.el.swapFly].join();
    const biter = S.spawnEnemy(A.g, 'skeleton', ex, ey); biter.speed = 0; biter.riseT = 0; biter.hp = biter.maxHp = 1e6;
    step(A.g, 12); S.stepGame(A.g, 1 / 60, { x: 0, y: 1, dash: true }); const mid = [Math.abs(A.h.y - hy) > 6, Math.sign(A.h.y - hy) !== Math.sign(A.el.y - ey), A.g.dashes || 0].join();   // each swings out to a side of its own; no dash up there
    const down = until(A.g, () => !A.g.swap), t0 = A.g.t, dist = [Math.hypot(A.h.x - ex, A.h.y - ey), Math.hypot(A.el.x - hx, A.el.y - hy)].map(v => v < 0.5).join(), daze = +A.el.dazeT.toFixed(1), free = [A.el.under, A.h.fly, A.g.swapCrowd].join();
    const hp0 = A.h.hp; const bit = +(until(A.g, () => A.h.hp < hp0, 120) - t0).toFixed(2), hurts = A.g.swapHurts, N = rig(); until(N.g, () => N.g.swap); const g0 = N.g.t; until(N.g, () => !N.g.swap); const next = +(until(N.g, () => N.g.swap, 600) - g0).toFixed(1);
    const B = rig(); until(B.g, () => B.el.swapT > 0); step(B.g, 20); step(B.g, 1, { x: -1, y: 0, dash: true }); step(B.g, 1); const snap = [B.g.swapSnaps, B.g.swaps, B.el.dazeT > 1.4, B.el.swapT, +B.el.swapCd.toFixed(1) >= 6.9].join();
    const C = rig(0, 118); until(C.g, () => C.el.swapT > 0); step(C.g, 50, { x: 0, y: -1 }); const ran = [C.g.swapSnaps, C.g.swaps].join();
    const D = rig(20); D.el.dmg = 0; step(D.g, 200); const close = D.el.swapT > 0 || D.g.swaps; D.h.x -= 180; step(D.g, 60); const off = D.el.swapT > 0 || D.g.swaps;
    const E = rig(); until(E.g, () => E.el.swapT > 0); E.el.fearT = 0.5; step(E.g, 1); const scared = [E.el.swapT, E.el.swapCd, E.g.swapSnaps].join();
    const F = rig(); until(F.g, () => F.g.swap); step(F.g, 8); const L = loadRun(saveRun(F.g)); const kept = L ? [!!L.swap, !!L.hero.fly, L.enemies.some(e => e.swapFly && e.under)].join() : 'none'; if (L) step(L, 40); const landed = L && !L.swap && !L.hero.fly && !L.enemies.some(e => e.under);
    const cnt = {}; for (const ty of ['worm', 'magpie', 'skeleton']) { cnt[ty] = 0; const g = mk(); for (let i = 0; i < 400; i++) { const e = makeElite(g, S.spawnEnemy(g, ty, g.hero.x + 300, g.hero.y)); if (e.trait === 'swap') cnt[ty]++; e.dead = true; } }
    return { at, still, go: +(go - at).toFixed(2), up, mid, air: +(down - go).toFixed(2), dist, daze, free, bit, hurts, next, snap, ran, close, off, scared, kept, landed, cnt: Object.values(cnt).join(), ev: [...new Set(ev)].sort().join(' '), sign: /^data:image/.test(S.renderer.giftIconURL('swap', 2)) };
  });
  check('Элита-подменыш: замирает и тянет к герою две нити, через 0,9 с они летят на места друг друга; герой неуязвим в полёте и ещё чуть-чуть, она оглушена; рывок или бег прочь рвут нити',
    swapCk.at === 2.22 && swapCk.still === 0 && swapCk.go === 0.9 && swapCk.up === 'true,true,true' && swapCk.mid === 'true,true,0' && swapCk.air === 0.43 && swapCk.dist === 'true,true' && swapCk.daze === 0.8
      && swapCk.free === 'false,,1' && swapCk.bit >= 0.58 && swapCk.bit <= 0.65 && swapCk.hurts === 1 && swapCk.next === 8.3 && swapCk.snap === '1,0,true,0,true' && swapCk.ran === '1,0' && !swapCk.close && !swapCk.off
      && swapCk.scared === '0,3.5,0' && swapCk.kept === 'true,true,true' && swapCk.landed && /^0,0,\d+$/.test(swapCk.cnt) && +swapCk.cnt.split(',')[2] >= 7 && swapCk.ev === 'swapgo swapland swapsnap swapup' && swapCk.sign, JSON.stringify(swapCk));
  // Элита-пиявка: while the hero is in its ring (58 across, squashed to 0.62 up and down) and it is in the open, it drinks
  // 6% of his next level a second from the crystals he has gathered toward it, never below none (no level is lost; a sip
  // sounds every 0.5 s); its fall spills all it drank and half as much again, in crystals round it. Not a magpie or an egg
  const leechCk = await game(() => {
    const S = window.__sr, mk = () => { const g = createGame(5, { map: 'forest' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.magnet = 0; g.xpNext = 100; g.xp = 50; g.hero.maxHp = g.hero.hp = 1000; return g; };
    const ev = [], step = (g, n) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^leech/.test(v))); g.events.length = 0; } };
    const rig = (dx, dy = 0) => { const g = mk(), h = g.hero, el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy), 'leech'); el.speed = 0; el.dmg = 0; return { g, h, el }; };
    const A = rig(30); step(A.g, 60);
    const sip = [+A.g.xp.toFixed(2), +A.el.sipXp.toFixed(2), +A.g.leechT.toFixed(2), A.el.sipIn, ev.filter(v => v === 'leechon').length, ev.filter(v => v === 'leechsip').length, A.g.t - A.g.leechAt < 0.02].join();
    step(A.g, 600); const dry = [+A.g.xp.toFixed(2), A.g.level, A.g.pendingLevels, +A.el.sipXp.toFixed(2), A.el.sipIn].join();
    const own = A.el.xp; S.damageEnemy(A.g, A.el, 1e9, 0, 0, 0); step(A.g, 1);
    const spilt = A.g.gems.filter(x => Math.abs(x.v - 75 / 8) < 1e-6);
    const spill = [A.g.leechSpills, +A.g.leechBack.toFixed(2), spilt.length, +Math.max(...spilt.map(x => Math.hypot(x.x - A.el.x, x.y - A.el.y))).toFixed(0) > 0, A.g.gems.some(x => Math.abs(x.v - own) < 1e-6)].join();
    const B = rig(70); step(B.g, 60); const far = [+B.g.xp.toFixed(2), B.el.sipXp, B.el.sipIn].join();
    const C = rig(0, 34); step(C.g, 30); const D = rig(0, 38); step(D.g, 30); const flat = [C.el.sipXp > 0, D.el.sipXp].join();
    const E = rig(30); E.el.fearT = 5; step(E.g, 30); const scared = E.el.sipXp;
    const F = rig(30); F.g.xp = 0; const n0 = ev.length; step(F.g, 60); const empty = [F.el.sipXp, F.el.sipIn, ev.length - n0].join();
    S.damageEnemy(F.g, F.el, 1e9, 0, 0, 0); step(F.g, 1); const none = F.g.leechSpills;
    const G = rig(30); G.g.xp = 0.1; step(G.g, 60); const tiny = [+G.g.xp.toFixed(4), +G.el.sipXp.toFixed(4)].join();
    const H = rig(30); H.g.xp = 99; step(H.g, 30); gainXp(H.g, 4); const lvl = [H.g.level, +H.g.xp.toFixed(2)].join();
    const cnt = {}; for (const ty of ['magpie', 'skeleton']) { cnt[ty] = 0; const g = mk(); for (let i = 0; i < 300; i++) { const e = makeElite(g, S.spawnEnemy(g, ty, g.hero.x + 300, g.hero.y)); if (e.trait === 'leech') cnt[ty]++; e.dead = true; } }
    return { sip, dry, spill, far, flat, scared, empty, none, tiny, lvl, cnt: Object.values(cnt).join(), ev: [...new Set(ev)].sort().join(' '), sign: /^data:image/.test(S.renderer.giftIconURL('leech', 2)) };
  });
  check('Элита-пиявка: в её круге пьёт 6% уровня в секунду из набранного к нему опыта, не ниже нуля и без потери уровня; падая, рассыпает выпитое и ещё половину',
    leechCk.sip === '44,6,1,true,1,2,true' && leechCk.dry === '0,1,0,50,false' && leechCk.spill === '1,75,8,true,true' && leechCk.far === '50,0,false' && leechCk.flat === 'true,0'
      && leechCk.scared === 0 && leechCk.empty === '0,false,0' && leechCk.none === 0 && leechCk.tiny === '0,0.1' && leechCk.lvl === '2,0' && /^0,\d+$/.test(leechCk.cnt) && +leechCk.cnt.split(',')[1] >= 8
      && leechCk.ev === 'leechon leechsip leechspill' && leechCk.sign, JSON.stringify(leechCk));
  // Жернов (ruins): a millstone comes to rest near the hero; walking into it pushes it off at 135, the way from him to it;
  // it rolls, slowing, and crushes the walkers in its way while fast (a bat flies over it); at rest walkers go round it;
  // a dash pushes it harder; a guardian stops it dead; after 30 s it cracks apart
  const millT = await game(() => {
    const S = window.__sr, g = createGame(7, { map: 'ruins', god: true }), h = g.hero, out = {}, ev = [];
    g.spawnAcc = -1e9; g.propT = g.starT = g.thiefT = g.traderT = g.altarT = g.alarmT = g.watchT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0;
    const step = (n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, inp); ev.push(...g.events.filter(v => /^mill/.test(v))); } };
    h.x = 0; h.y = 0; g.millT = g.t; step(1);
    const m = g.mill; out.up = !!m && ev.includes('millup');
    out.near = m ? Math.round(Math.hypot(m.x - h.x, (m.y - h.y - 5) / 0.8)) : -1;
    m.x = 30; m.y = 5;
    const sk = [0, 1, 2, 3].map(i => { const e = S.spawnEnemy(g, 'skeleton', 58 + i * 12, 2); e.speed = 0; return e; });
    const bat = S.spawnEnemy(g, 'bat', 50, -2); bat.speed = 0;
    for (let i = 0; i < 60 && !m.pushes; i++) step(1, { x: 1, y: 0 });
    out.kick = Math.round(Math.hypot(m.vx, m.vy)); out.dir = Math.round(Math.atan2(m.vy, m.vx) * 100) / 100; out.stood = Math.round(h.x);
    step(150);
    out.crushed = sk.filter(e => e.dead).length; out.kills = g.millKills; out.bat = !bat.dead; out.rest = Math.hypot(m.vx, m.vy) === 0; out.went = Math.round(m.x);
    const w = S.spawnEnemy(g, 'skeleton', m.x - 22, m.y - 3); w.speed = 20; let minD = 99;
    for (let i = 0; i < 150; i++) { h.x = m.x + 70; h.y = m.y - 5; step(1); minD = Math.min(minD, Math.hypot(w.x - m.x, w.y + w.r * 0.5 - m.y)); }
    out.round = Math.round(minD * 10) / 10; out.still = Math.hypot(m.vx, m.vy) === 0;
    h.x = m.x - 30; h.y = m.y - 5; w.dead = true; g.dashCd = 0; const p0 = m.pushes;
    step(1, { x: 1, y: 0, dash: true }); for (let i = 0; i < 30 && m.pushes === p0; i++) step(1, { x: 1, y: 0 });
    out.dash = Math.round(Math.hypot(m.vx, m.vy));
    const b = S.spawnEnemy(g, 'irongolem', m.x + 35, m.y - 5); b.speed = 0; step(60);
    out.boss = g.millHits; out.bossStop = Math.hypot(m.vx, m.vy) === 0; out.bossHp = Math.round(b.hp / b.maxHp * 100);
    b.dead = true; while (g.mill && g.t < 60) step(30);
    out.broke = !g.mill && ev.includes('millbreak'); out.t = Math.round(g.t); out.evs = [...new Set(ev)].join();
    return out;
  });
  check('Жернов: встаёт рядом; толчок шлёт его на 135 прочь от героя; катясь, давит врагов на пути, мышь пролетает; в покое враги обходят; рывок толкает сильнее; страж его останавливает; через 30 с трескается',
    millT.up && millT.near >= 40 && millT.near <= 62 && millT.kick >= 125 && millT.kick <= 136 && Math.abs(millT.dir) < 0.05 && millT.stood <= 16
      && millT.crushed >= 3 && millT.kills === millT.crushed && millT.bat && millT.rest && millT.went > 95 && millT.round >= 12.5 && millT.still
      && millT.dash > 180 && millT.boss >= 1 && millT.bossStop && millT.bossHp < 100 && millT.broke && millT.t >= 30 && millT.t <= 33, JSON.stringify(millT));
  // Походный мешок (Святилище): 3 s into the run the pack opens as a card turn of new items only (no weapon, nothing he
  // already holds, no boons); a second level opens a second turn right after the first; without it nothing opens
  const kitT = await game(() => {
    const S = window.__sr, out = {};
    const run = (meta, held) => {
      const g = createGame(5, { map: 'forest', god: true, meta }), ev = [], offers = [];
      g.spawnAcc = -1e9; g.propT = 1e9;
      if (held) S.applyUpgrade(g, { kind: 'passive', id: held, level: 1 });
      for (let i = 0; i < 60 * 6; i++) {
        g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        ev.push(...g.events.filter(v => v === 'kitopen').map(v => v + '@' + g.t.toFixed(1)));
        if (g.pendingLevels && g.kitTurn) {
          const o = S.currentOffer(g); offers.push(o.map(c => c.kind + ':' + c.level + (c.id === held ? '!' : '')).join());
          if (g.pendingLevels !== 1 || !g.fx.some(f => f.type === 'kit')) offers.push('bad');
          takeOffer(g, 0); if (g.kitTurn) offers.push('stuck');
        }
      }
      return [ev.join(' '), offers.join('/'), Object.keys(g.passives).length, g.kitLeft, g.kitsOpened, g.stats.kit].join('|');
    };
    out.none = run({}); out.one = run({ kit: 1 }); out.two = run({ kit: 2 }); out.held = run({ kit: 1 }, 'shell');
    const deals = Array.from({ length: 200 }, (_, i) => { const g = createGame(i, { meta: { kit: 1 } }); g.kitTurn = true; g.pendingLevels = 1; return S.currentOffer(g); });
    out.only = deals.every(o => o.length === 3 && o.every(c => c.kind === 'passive' && c.level === 1));
    out.kinds = new Set(deals.flat().map(c => c.id)).size;
    out.cost = [S.shrineCost('kit', 1), S.shrineCost('kit', 2)].join(); out.name = S.SHRINE.kit.name;
    return out;
  });
  check('Походный мешок: на 3-й секунде выбор из трёх новых предметов (без оружия и уже взятых), второй уровень — второй выбор; без него ничего',
    kitT.none === '||0|0|0|0' && kitT.one === 'kitopen@3.0|passive:1,passive:1,passive:1|1|0|1|1' && kitT.two === 'kitopen@3.0 kitopen@3.0|passive:1,passive:1,passive:1/passive:1,passive:1,passive:1|2|0|2|2'
      && /^kitopen@3\.0\|passive:1,passive:1,passive:1\|2\|0\|1\|1$/.test(kitT.held) && kitT.only && kitT.kinds >= 12 && kitT.name === 'Походный мешок' && kitT.cost === '120,364', JSON.stringify(kitT));
  // Ледяная ворожея (pass): winds up a hex on her staff (0.9 s), lets it fly at the hero; it numbs him for 4 s: every
  // weapon's clock runs at 0.55, then the hands thaw. A rowan ward takes the hex whole (no numb); while he blinks it flies by
  const witchT = await game(() => {
    const S = window.__sr, g = createGame(6, { map: 'pass' }), h = g.hero, R = S.ENEMIES.frostwitch.ranged;
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.stats.regen = 0; h.hp = h.maxHp = 500;
    for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'numbT') g[k] = 1e9;
    const w = S.spawnEnemy(g, 'frostwitch', h.x + 60, h.y), bolt = g.weapons[0], ev = [], hx = h.x, hy = h.y;
    const step = n => { for (let i = 0; i < n; i++) { w.x = hx + 60; w.y = hy; h.x = hx; h.y = hy; bolt.cd = Math.max(bolt.cd, 5); g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const v of g.events) if (/^hex|^numb/.test(v)) ev.push(v + '@' + (g.t - t0).toFixed(1)); } };
    const cast = () => { w.actCd = 0; w.state = null; };
    let t0 = g.t; cast(); step(1); w.actCd = 99;
    for (let i = 0; i < 300 && !g.numbs; i++) step(1);
    const out = { ev: ev.join(' '), numbT: +g.numbT.toFixed(2), rate: g.numbRate, hurt: Math.round(500 - h.hp) > 0 };
    bolt.cd = 10; let c0 = bolt.cd; for (let i = 0; i < 60; i++) { w.x = hx + 60; w.y = hy; g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const v of g.events) if (/^numb/.test(v)) ev.push(v + '@' + (g.t - t0).toFixed(1)); }
    out.slow = +(c0 - bolt.cd).toFixed(2);
    step(200); out.thaw = ev.filter(v => /^numbend/.test(v)).length; out.time = +g.numbTime.toFixed(2);
    bolt.cd = 10; c0 = bolt.cd; for (let i = 0; i < 60; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); } out.fast = +(c0 - bolt.cd).toFixed(2);
    g.wardN = 1; g.wardT = 30; ev.length = 0; t0 = g.t; cast(); step(1); w.actCd = 99; for (let i = 0; i < 300 && g.wardN; i++) step(1);
    out.ward = { left: g.wardN, numbs: g.numbs, numbT: g.numbT };
    step(90); h.iframes = 0; ev.length = 0; t0 = g.t; cast(); step(1); w.actCd = 99;
    let flew = 0; for (let i = 0; i < 200; i++) { h.iframes = 1; step(1); if (g.hazards.some(z => z.numb && !z.dead && z.x < hx - 5)) { flew = 1; break; } }
    out.blink = { flew, numbs: g.numbs };
    return { ...out, roster: S.MAPS.pass.roster.includes('frostwitch'), from: S.ENEMIES.frostwitch.from, pics: [0, 1, 2, 3].map(f => S.renderer.sprite('frostwitch', f).width).join() };
  });
  check('Ледяная ворожея: вихрь на посохе 0,9 с, летит в героя; обморожение 4 с, всё оружие бьёт в 0,55 силы, потом руки оттаивают; оберег принимает вихрь целиком, мигающего героя вихрь минует',
    /^hexup@0\.0 hex@0\.9 numbed@1\.[789]$/.test(witchT.ev) && witchT.numbT > 3.9 && witchT.rate === 0.55 && witchT.hurt && Math.abs(witchT.slow - 0.55) < 0.02
      && witchT.thaw === 1 && Math.abs(witchT.time - 4) < 0.05 && Math.abs(witchT.fast - 1) < 0.02 && witchT.ward.left === 0 && witchT.ward.numbs === 1 && witchT.ward.numbT === 0
      && witchT.blink.flew === 1 && witchT.blink.numbs === 1 && witchT.roster && witchT.from === 300 && /^(2[2-6],){3}2[2-6]$/.test(witchT.pics), JSON.stringify(witchT));
  // Снежные ловчие (pass): one comes, the second steps out of the snow at its side, and the pair walks at the hero from
  // either flank with a rope of ice between them; the rope catches a hero standing between them (a blow, feet tangled
  // 1.4 s at half speed), then they run on past; a dash goes through it; past 92 apart it is slack; one fallen, it drops
  const trapT = await game(() => {
    const S = window.__sr, K = S.ENEMIES.trapper.rope, ev = [];
    const mk = god => {
      const g = createGame(6, { map: 'pass', god });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'ropeT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.regen = 0;
      return g;
    };
    const g = mk(false), h = g.hero, hx = h.x, hy = h.y;
    const step = (n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); for (const v of g.events) if (/^rope/.test(v)) ev.push(v + '@' + g.t.toFixed(1)); g.events.length = 0; } };
    const a = S.spawnEnemy(g, 'trapper', hx, hy - 80); a.dmg = 10;
    step(1);
    const b = g.enemies.find(o => o.id === a.mate);
    const pair = { pairs: g.ropePairs, linked: !!b && b.mate === a.id, sides: (a.side || 0) + ',' + (b ? b.side : 0), apart: b ? Math.round(Math.hypot(b.x - a.x, b.y - a.y)) : 0 };
    if (b) b.dmg = 10;
    let caught = -1, hp0 = h.hp, hurt = 0;
    for (let i = 0; i < 60 * 8 && caught < 0; i++) { h.x = hx; h.y = hy; h.hp = hp0 = 1000; h.maxHp = 1000; step(1); if (g.ropeHits) { caught = +g.t.toFixed(1); hurt = Math.round(hp0 - h.hp); } }
    const flank = Math.round(((a.x - hx) * (b.x - hx) + (a.y - hy) * (b.y - hy)) < 0 ? 1 : 0);   // on either side of him when it caught
    const tangle = { ropeT: +g.ropeT.toFixed(2), pass: a.passT > 0 && b.passT > 0 };
    // tangled he walks at half speed; free, at full
    let x0 = h.x; for (let i = 0; i < 30; i++) { a.x = b.x = hx + 300; step(1, { x: 1, y: 0 }); } const slowGo = h.x - x0;
    step(90, { x: 0, y: 0 }); x0 = h.x; for (let i = 0; i < 30; i++) { a.x = hx + 300; b.x = hx + 300; step(1, { x: 1, y: 0 }); } const freeGo = h.x - x0;
    // a dash goes through a rope; slack past `max` it holds no one
    const g2 = mk(true), h2 = g2.hero, p = S.spawnEnemy(g2, 'trapper', h2.x - 30, h2.y + 0.5); S.stepGame(g2, 1 / 60, { x: 0, y: 0 });
    const q = g2.enemies.find(o => o.id === p.mate);
    let dashHits = 0, slackHits = 0;
    for (let i = 0; i < 20; i++) { p.x = h2.x - 30; p.y = h2.y; q.x = h2.x + 30; q.y = h2.y; p.ropeAt = q.ropeAt = -1e9; h2.dashT = 0.1; h2.iframes = 0; S.stepGame(g2, 1 / 60, { x: 0, y: 0 }); dashHits = g2.ropeHits; }
    h2.dashT = 0; g2.ropeHits = 0;
    for (let i = 0; i < 20; i++) { p.x = h2.x - 50; p.y = h2.y; q.x = h2.x + 50; q.y = h2.y; p.ropeAt = q.ropeAt = -1e9; h2.iframes = 0; S.stepGame(g2, 1 / 60, { x: 0, y: 0 }); slackHits = g2.ropeHits; }
    // one fallen: the rope drops, the other walks on alone
    S.damageEnemy(g, b, 1e6, 0, 0, 0); step(2);
    return { pair, caught, hurt, flank, tangle, slow: +(slowGo / freeGo).toFixed(2), dashHits, slackHits, drop: { drops: g.ropeDrops, mate: a.mate, alone: !a.dead },
      ev: ev.map(v => v.split('@')[0]).filter((v, i, l) => l.indexOf(v) === i).join(), roster: S.MAPS.pass.roster.includes('trapper'),
      pics: [0, 1, 2, 3].map(f => S.renderer.sprite('trapper', f).width).join() };
  });
  check('Снежные ловчие: второй выходит из снега рядом; пара заходит с двух сторон, верёвка ловит героя между ними (удар, ноги путаются на 1,4 с, шаг вдвое короче), потом они пробегают дальше; рывок проходит сквозь верёвку, натянутая дальше 92 она не держит; один пал, верёвка падает',
    trapT.pair.pairs === 1 && trapT.pair.linked && trapT.pair.sides === '1,-1' && trapT.pair.apart >= 40 && trapT.caught > 0 && trapT.hurt >= 7 && trapT.hurt <= 10 && trapT.flank === 1
      && trapT.tangle.ropeT > 1.35 && trapT.tangle.pass && trapT.slow >= 0.45 && trapT.slow <= 0.55 && trapT.dashHits === 0 && trapT.slackHits === 0
      && trapT.drop.drops === 1 && trapT.drop.mate === null && trapT.drop.alone && trapT.ev.startsWith('ropenear,roped') && trapT.ev.includes('ropedrop') && trapT.roster
      && /^(2[0-2],){3}2[0-2]$/.test(trapT.pics), JSON.stringify(trapT));
  // Разлом (Пепельная пустошь): a jagged crack across the screen near the hero; for 2.2 s it runs and glows, then lava
  // wells up in it: a hero standing on it is burnt as it opens (a dash goes over), foes walking on it burn, fliers and
  // foes beside it are untouched; it cools and is gone (own states)
  const riftT = await game(() => {
    const S = window.__sr, C = S.CONFIG.rift, foot = S.CONFIG.bog.foot, run = dash => {
      const g = createGame(5, { map: 'ash' }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextElite = g.nextBoss = g.nextSwarm = g.rainT = g.captiveT = g.traderT = g.altarT = 1e9; g.weapons.length = 0;
      g.riftT = g.t; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const r = g.rift, pts = r.pts, out = { ev: g.events.slice(), near: Math.round(riftDist(pts, h.x, h.y + foot)), span: Math.round(Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1])), log: [] };
      g.events.length = 0;
      const [mx, my] = pts[6], on = S.spawnEnemy(g, 'skeleton', pts[4][0], pts[4][1] - 3), fly = S.spawnEnemy(g, 'gnat', pts[8][0], pts[8][1] - 3);
      const a = Math.atan2(pts[7][1] - pts[5][1], pts[7][0] - pts[5][0]), off = S.spawnEnemy(g, 'skeleton', pts[4][0] + Math.sin(a) * 30, pts[4][1] - Math.cos(a) * 30);
      for (const e of [on, fly, off]) { e.speed = 0; e.dmg = 0; e.hp = 500; }
      h.x = mx; h.y = my - foot; const hp0 = h.hp;
      let warnHp = null;
      for (let i = 0; i < 60 * 11 && g.rift; i++) {
        if (dash && g.rift.t > C.warn - 0.1 && g.rift.t < C.warn + 0.2) h.dashT = 0.1;
        if (g.rift.t > C.warn + 0.2 && !out.left) { out.left = true; h.x -= Math.sin(a) * 40; h.y += Math.cos(a) * 40; }   // he steps off after the opening
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        if (warnHp === null && g.rift && g.rift.t > C.warn - 0.05) warnHp = h.hp;
        for (const e of g.events) if (/^rift/.test(e)) out.log.push(e);
        g.events.length = 0;
      }
      out.warnLost = Math.round(hp0 - warnHp); out.lost = Math.round(hp0 - h.hp); out.on = Math.round(500 - on.hp); out.fly = Math.round(500 - fly.hp); out.off = Math.round(500 - off.hp);
      out.gone = g.rift === null; out.rifts = g.rifts; out.hits = g.riftHits; out.dry = g.riftDry; out.next = Math.round(g.riftT - g.t);
      return out;
    };
    return { open: run(false), dash: run(true), pic: S.renderer.spriteSize('riftRock').w };
  });
  check('Разлом: трещина через всё поле рядом с героем, через 2,2 с лава обжигает стоящего на ней и жжёт врагов в разломе, летучих и стоящих рядом не трогает; рывок проносит',
    riftT.open.ev.includes('riftcrack') && riftT.open.near >= 12 && riftT.open.near <= 40 && riftT.open.span > 300 && riftT.open.warnLost === 0 && riftT.open.lost === 14
      && riftT.open.log.join() === 'riftopen,rifthit,riftcool' && riftT.open.on > 100 && riftT.open.fly === 0 && riftT.open.off === 0 && riftT.open.gone && riftT.open.rifts === 1 && riftT.open.hits === 1
      && riftT.dash.lost === 0 && riftT.dash.dry === 1 && riftT.dash.log.join() === 'riftopen,riftcool' && riftT.pic === 24, JSON.stringify(riftT));
  // Лавина (Снежный перевал): crags stand out of the snow round the hero, 2.4 s later a wall of snow rolls down the
  // screen. Out in the open the hero is hurt once and carried down, walkers are buried, spirits and fliers pass over,
  // crystals ride down with it; in the lee below a crag nothing touches him; three dry ones make «Под скалой» (own states)
  const aval = await game(() => {
    const S = window.__sr, run = lee => {
      const g = createGame(5, { map: 'pass' }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.windT = 1e9; g.weapons.length = 0;
      g.avalT = 0;
      const foes = [['skeleton', -40], ['wolf', -20], ['wraith', 20], ['wisp', 40]].map(([type, dx]) => { const e = S.spawnEnemy(g, type, h.x + dx, h.y + 40); e.speed = 0; e.dmg = 0; return e; });   // clear of the crags' lee
      S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.events.length = 0;
      const v = g.aval, c = v.crags[0], out = { crags: v.crags.length, near: Math.round(Math.abs(c.x - h.x)), ev: [] };
      if (lee) { h.x = c.x; h.y = c.y + 16; } else { h.x = c.x + 40; h.y = c.y + 16; }
      const gem = { x: h.x + 8, y: h.y - 70, v: 1 }; g.gems.push(gem);
      const hp = h.hp, gy = gem.y, t0 = g.t; let y0 = null;
      for (let i = 0; i < 60 * 9 && g.aval; i++) {
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        for (const e of g.events) if (/^aval/.test(e)) out.ev.push(e + '@' + (g.t - t0).toFixed(1));
        if (g.events.includes('avalhit')) y0 = h.y;
        g.events.length = 0;
      }
      out.lost = Math.round(hp - h.hp); out.carried = y0 === null ? 0 : Math.round(h.y - y0); out.gem = Math.round(gem.y - gy);
      out.dead = foes.filter(e => e.dead).map(e => e.type).join(); out.dry = g.avalDry; out.buried = g.buried; out.sink = g.fx.filter(f => f.type === 'cragsink').length;
      return out;
    };
    const g3 = createGame(1, { map: 'pass' }); g3.avalDry = 3;
    return { open: run(false), lee: run(true), ach: checkAchievements(g3, { ach: [], gold: 0 }).includes('avalDry'), pic: S.renderer.spriteSize('crag').h };
  });
  check('Лавина: скалы встают у героя, через 2,4 с катится снег; на открытом месте ранит и тащит вниз, хоронит пеших, духи и огоньки целы, кристаллы едут вниз; под скалой не трогает',
    aval.open.crags === 3 && aval.open.near <= 30 && aval.open.ev[0] === 'avalgo@2.4' && aval.open.ev.some(e => /^avalhit/.test(e)) && aval.open.lost === 16 && aval.open.carried >= 15
      && aval.open.dead === 'skeleton,wolf' && aval.open.buried === 2 && aval.open.gem > 40 && aval.open.dry === 0 && aval.open.sink === 3 && aval.open.ev[aval.open.ev.length - 1].startsWith('avalend')
      && aval.lee.lost === 0 && aval.lee.carried === 0 && aval.lee.dry === 1 && aval.lee.ev.every(e => !/hit/.test(e)) && aval.ach && aval.pic === 26, JSON.stringify(aval));

  // the spirit wolf hunts on its own; the owl's eye is offered only while a wolf is held
  const wolf = await game(() => {
    const S = window.__sr, g = S.game, owl = () => S.getUpgradeChoices(g, 99).some(c => c.id === 'crit');
    const keep = { w: g.weapons.slice(), p: g.passives, b: g.banned };   // put the run back afterwards
    const restore = () => { g.weapons.length = 0; g.weapons.push(...keep.w); g.passives = keep.p; g.banned = keep.b; };
    g.passives = {}; g.banned = [];
    const others = keep.w.filter(x => x.id !== 'spirit' && x.id !== 'moonpack').slice(0, 3);   // the run itself may have picked the wolf
    g.weapons.length = 0; g.weapons.push(...others);
    const before = owl();
    S.applyUpgrade(g, { kind: 'weapon', id: 'spirit', level: 1 });
    S.stepGame(g, 1 / 60, { x: 0, y: 0 });
    const w = g.weapons.find(x => x.id === 'spirit'), out = { before, after: owl(), pets: w ? (w.pets || []).length : -1, want: 1 + (g.stats.amount || 0), ids: g.weapons.map(x => x.id).join() };
    restore();
    return out;
  });
  check('Дух-волк охотится, Совиный глаз только рядом с ним', !wolf.before && wolf.after && wolf.pets === wolf.want, JSON.stringify(wolf));   // a Зеркало-двойник picked earlier adds a wolf
  // Янтарная слеза is offered only beside a weapon that leaves something behind: thorns, runes, idols, the starry trail
  // (or their evolutions)
  const amber = await game(() => {
    const S = window.__sr, g = S.game, has = () => S.getUpgradeChoices(g, 99).some(c => c.id === 'amber');
    const keep = { w: g.weapons.slice(), p: g.passives, b: g.banned };
    g.passives = {}; g.banned = [];
    g.weapons.length = 0; g.weapons.push({ id: 'bolt', level: 1, cd: 0 }, { id: 'axe', level: 1, cd: 0 });
    const out = { without: has() };
    g.weapons.push({ id: 'rune', level: 1, cd: 0 }); out.rune = has();
    g.weapons.length = 1; g.weapons.push({ id: 'circle', level: 1, cd: 0 }); out.circle = has();
    g.weapons.length = 0; g.weapons.push(...keep.w); g.passives = keep.p; g.banned = keep.b;
    return out;
  });
  check('Янтарная слеза выпадает только рядом с терниями, рунами, идолами или тропой', !amber.without && amber.rune && amber.circle, JSON.stringify(amber));

  // Боевой молот: raised when a foe comes near, brought down on it, the foe takes heavy damage and is thrown back;
  // evolved, the blow sends fiery cracks along the ground
  const hammer = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice();
    const run = (id, lvl) => {
      g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id, level: lvl });
      const w = g.weapons[0]; w.cd = 0;
      const e = S.spawnEnemy(g, 'troll', h.x + 22, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4;
      const x0 = e.x; let up = false, cracks = 0;
      for (let i = 0; i < 40; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); up = up || !!w.swing; cracks = Math.max(cracks, g.projectiles.filter(p => p.kind === 'crack').length); }
      const out = { up, hurt: 1e4 - e.hp, pushed: Math.round((e.x - x0) * 10) / 10, cracks };
      e.dead = true; return out;
    };
    const a = run('hammer', 1), b = run('quake', 1);
    g.weapons.length = 0; g.weapons.push(...keep);
    return { a, b };
  });
  // Чародейская стрела aims at a foe the player can see: one just past the narrow side of the screen is nearer, but the bolt goes for the one in sight
  const aim = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9; g.weapons.length = 0; g.projectiles.length = 0;
    S.applyUpgrade(g, { kind: 'weapon', id: 'bolt', level: 1 }); g.weapons[0].cd = 0;
    const ax = g.view.w < g.view.h ? 'x' : 'y', nh = Math.min(g.view.w, g.view.h) / 2, lh = Math.max(g.view.w, g.view.h) / 2;
    const at = (axis, d) => axis === 'x' ? [h.x + d, h.y] : [h.x, h.y + d];
    const hid = S.spawnEnemy(g, 'troll', ...at(ax, nh + 30)), seen = S.spawnEnemy(g, 'troll', ...at(ax === 'x' ? 'y' : 'x', nh + 50));
    for (const e of [hid, seen]) { e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; }
    let shot = null;
    for (let i = 0; i < 10 && !shot; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); shot = g.projectiles.find(p => p.kind === 'bolt'); }
    const out = { ax, nh: Math.round(nh), lh: Math.round(lh), shot: !!shot, v: shot ? [Math.round(shot.vx), Math.round(shot.vy)] : null };
    out.toSeen = !!shot && (ax === 'x' ? Math.abs(shot.vy) > Math.abs(shot.vx) * 3 : Math.abs(shot.vx) > Math.abs(shot.vy) * 3);
    hid.dead = seen.dead = true; g.projectiles.length = 0; g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc;
    return out;
  });
  check('стрела летит во врага на экране, а не в того, кто ближе, но за краем', aim.lh > aim.nh + 60 && aim.toSeen, JSON.stringify(aim));
  // Руна-ловушка: drawn at the hero's feet (one only while he stands still), it bursts under a foe;
  // evolved, a seal goes off three times and slows whoever it catches
  const rune = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9;
    const run = id => {
      g.weapons.length = 0; g.projectiles.length = 0; S.applyUpgrade(g, { kind: 'weapon', id, level: 1 });
      g.weapons[0].cd = 0;
      for (let i = 0; i < 150; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const still = g.projectiles.filter(p => p.kind === 'rune').length, r = g.projectiles.find(p => p.kind === 'rune');
      h.x += 60;   // step away, and a troll walks onto the rune
      const e = S.spawnEnemy(g, 'troll', r.x, r.y - 1); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4;
      let bursts = 0, slowed = false;
      for (let i = 0; i < 150; i++) {   // the blast throws it back; it keeps coming onto the rune
        e.x = r.x; e.y = r.y - 1; e.kbx = e.kby = 0;
        S.stepGame(g, 1 / 60, { x: 0, y: 0 }); bursts += g.events.filter(v => v === 'runeburst').length; g.events.length = 0; slowed = slowed || e.slowT > 0;
      }
      const out = { still, bursts, hurt: 1e4 - e.hp, slowed, gone: !g.projectiles.includes(r) };
      e.dead = true; g.projectiles.length = 0; h.x -= 60; return out;
    };
    const a = run('rune'), b = run('sigil');
    g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc;
    return { a, b };
  });
  check('Руна-ловушка ложится под ноги и взрывается под врагом, «Рунная печать» трижды и замедляет',
    rune.a.still === 1 && rune.a.bursts === 1 && rune.a.hurt >= 20 && !rune.a.slowed && rune.a.gone && rune.b.still === 1 && rune.b.bursts === 3 && rune.b.slowed && rune.b.gone,
    JSON.stringify(rune));
  // Сторожевой идол: nothing goes down while no foe is near; then an idol rises by the hero, throws darts at the foe
  // and crumbles when its time is up. Каменный круг: three idols at once, each throwing a fan of three
  const idol = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9;
    const run = id => {
      g.weapons.length = 0; g.projectiles.length = 0; S.applyUpgrade(g, { kind: 'weapon', id, level: 1 });
      g.weapons[0].cd = 0;
      const idols = () => g.projectiles.filter(p => p.kind === 'idol');
      for (let i = 0; i < 30; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const quiet = idols().length;
      const e = S.spawnEnemy(g, 'troll', h.x + 50, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4;
      let shots = 0, fan = 0;
      for (let i = 0; i < 90; i++) {
        e.x = h.x + 50; e.y = h.y; e.kbx = e.kby = 0;
        S.stepGame(g, 1 / 60, { x: 0, y: 0 }); shots += g.events.filter(v => v === 'idolshot').length; g.events.length = 0;
        fan = Math.max(fan, g.projectiles.filter(p => p.kind === 'dart').length);
      }
      const up = idols().length, life = up ? idols()[0].maxLife : 0;
      e.dead = true;
      let falls = 0;
      for (let i = 0; i < (life + 0.5) * 60; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); falls += g.events.filter(v => v === 'idolfall').length; g.events.length = 0; }
      const out = { quiet, up, shots, fan, hurt: 1e4 - e.hp, falls, left: idols().length };
      g.projectiles.length = 0; return out;
    };
    const a = run('idol'), b = run('circle');
    g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc;
    return { a, b };
  });
  const extra = await game(() => window.__sr.game.stats.amount || 0);   // a Зеркало-двойник picked earlier adds an idol
  check('Сторожевой идол встаёт, только когда враг рядом, мечет в него дротики и рассыпается; «Каменный круг» ставит трёх и мечет веером',
    idol.a.quiet === 0 && idol.a.up === 1 + extra && idol.a.shots >= 2 && idol.a.hurt >= 15 && idol.a.falls === idol.a.up && idol.a.left === 0
      && idol.b.quiet === 0 && idol.b.up === 3 + extra && idol.b.fan >= 9 && idol.b.hurt > idol.a.hurt && idol.b.falls === idol.b.up && idol.b.left === 0,
    JSON.stringify({ idol, extra }));
  // Звёздная поступь: standing still lays no stars; walking lays one every few steps behind the hero, and a foe on the
  // trail is stung once a tick (not once per star). Млечный путь: a wider, longer trail that also slows the foe
  const stride = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc, crit = g.stats.crit;
    const nums = Object.fromEntries(Object.entries(g).filter(([, v]) => typeof v === 'number')), hx = h.x, hy = h.y;   // the clock goes back after
    const gems = g.gems.splice(0), finds = g.pickups.splice(0);   // nothing to pick up on the walk: no level-up or chest waits after the check
    for (const e of g.enemies) e.dead = true;
    const herd = g.herd; g.herd = null; g.herdLeft = 0; g.herdT = 1e9;   // a passing Сумеречное стадо would trample the pinned troll (thousands of damage)
    g.spawnAcc = -1e9; g.stats.crit = -1;
    const run = id => {
      g.weapons.length = 0; g.projectiles.length = 0; S.applyUpgrade(g, { kind: 'weapon', id, level: 1 });
      const stars = () => g.projectiles.filter(p => p.kind === 'star' && p.life > 0);
      for (let i = 0; i < 30; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const still = stars().length, x0 = h.x;
      for (let i = 0; i < 60; i++) S.stepGame(g, 1 / 60, { x: 1, y: 0 });
      const walked = stars().length, back = stars().every(p => p.x <= h.x + 0.01 && p.x >= x0 - 1);
      const ys = [...new Set(stars().map(p => Math.round(p.y - h.y)))].sort((m, n) => m - n);   // the rows, across the way
      const p0 = stars()[0], e = S.spawnEnemy(g, 'troll', p0.x, p0.y - 4); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4;
      let hits = 0, slowed = false;
      for (let i = 0; i < 30; i++) {
        e.x = p0.x; e.y = p0.y - 4; e.kbx = e.kby = 0;
        const hp = e.hp; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (e.hp < hp) hits++; slowed ||= e.slowT > 0;
      }
      e.dead = true;
      const out = { still, walked, back, hits, hurt: 1e4 - e.hp, slowed, life: p0.maxLife, R: p0.R, ys };
      g.projectiles.length = 0; return out;
    };
    const am = g.stats.amount, dur = g.stats.dur; g.stats.amount = 0; g.stats.dur = 1;   // a Зеркало-двойник picked earlier would lay a second row, a Янтарная слеза burn them longer
    const a = run('stride'), b = run('milky');
    const tl = g.stats.trailLife; g.stats.trailLife = 1; const c = run('stride'); g.stats.trailLife = tl;   // Скиталица: her stars burn twice as long
    g.stats.amount = 1; const d = run('stride'); g.stats.amount = am;   // the mirror: two rows side by side
    g.stats.dur = 1.3; const e2 = run('stride'); g.stats.dur = dur;   // Янтарная слеза at 2: the trail burns 30% longer
    g.weapons.length = 0; g.weapons.push(...keep); g.stats.crit = crit;
    Object.assign(g, nums); g.spawnAcc = acc; h.x = hx; h.y = hy; g.events.length = 0; g.herd = herd;
    g.gems.length = 0; g.gems.push(...gems); g.pickups.length = 0; g.pickups.push(...finds);
    return { a, b, c: c.life, d: { walked: d.walked, ys: d.ys }, amber: e2.life };
  });
  check('Звёздная поступь: стоишь, звёзд нет; идёшь, позади тропа; враг на ней жалится раз в такт, а не от каждой звезды; «Млечный путь» шире, дольше и вязнет; у Скиталицы звёзды горят вдвое дольше; Зеркало-двойник кладёт второй ряд',
    stride.a.still === 0 && stride.a.walked >= 6 && stride.a.back && stride.a.hits >= 1 && stride.a.hits <= 2 && stride.a.hurt >= 7 && !stride.a.slowed
      && stride.b.still === 0 && stride.b.hits >= 1 && stride.b.hits <= 2 && stride.b.hurt > stride.a.hurt && stride.b.slowed && stride.b.R > stride.a.R && stride.b.life > stride.a.life
      && Math.abs(stride.c - stride.a.life * 2) < 0.01 && Math.abs(stride.amber - stride.a.life * 1.3) < 0.01 && stride.a.ys.length === 1
      && stride.d.walked === stride.a.walked * 2 && stride.d.ys.length === 2 && Math.abs(stride.d.ys[1] - stride.d.ys[0] - stride.a.R * 1.5) <= 1,
    JSON.stringify(stride));
  // A pop-up (achievement, new foe) keeps below the boss bar and a banner instead of covering them (a phone's HUD is
  // two rows tall, so the boss's banner came out right where the pop-up sits)
  // (measured once both have slid in: placed mid-slide, the pop-up came to rest touching the banner)
  await game(() => {
    const bar = document.getElementById('bossbar'); bar.hidden = false;   // a pop-up already up steps down too
    showBanner('Пробудился Каменный страж', 'boss'); achToast('starfall'); });
  await wait(400);
  const pop = await game(() => {
    const r = id => document.getElementById(id).getBoundingClientRect(), t = r('toast'), b = r('banner'), bb = r('bossbar');
    return { shown: !document.getElementById('toast').hidden, toast: Math.round(t.top), banner: Math.round(b.bottom), bar: Math.round(bb.bottom) };
  });
  check('всплывашка не закрывает баннер и полосу стража, между ними зазор', pop.shown && pop.toast >= pop.banner + 6 && pop.toast >= pop.bar, JSON.stringify(pop));
  // and with a panel open it steps out of the panel's way without climbing over the HUD (or waits for the panel)
  await p.waitForTimeout(3200);   // the pop-up above has gone
  await game(() => document.getElementById('pauseBtn').click()); await wait(300);
  const pop2 = await game(() => {
    achToast('starfall');
    const r = q => document.querySelector(q).getBoundingClientRect(), t = r('#toast'), pn = r('#panel'), bar = r('#hud .bar');
    const shown = !document.getElementById('toast').hidden, apart = (a, b) => a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right;
    return { shown, ok: !shown || apart(t, pn) && apart(t, bar), toast: Math.round(t.top), panel: [Math.round(pn.top), Math.round(pn.bottom)], bar: Math.round(bar.bottom) };
  });
  await game(() => document.getElementById('resumeBtn').click()); await wait(300);
  check('всплывашка при открытом окне не лезет ни на окно, ни на HUD', pop2.ok, JSON.stringify(pop2));
  // the new foes' lessons pay: 8 ticks shaken off by a dash in a run is «Отряхнулся»
  // (checked on the spot: no real time passes, so no gem or level-up lands in the checks after it)
  const shookAch = await game(() => { const g = window.__sr.game, keep = [g.chainsClean, g.songsMissed];
    g.ticksShook = 8; g.chainsClean = 30; g.songsMissed = 10; checkAch(false); g.ticksShook = 0; [g.chainsClean, g.songsMissed] = keep;
    const ach = JSON.parse(localStorage.getItem('sr_meta')).ach || []; return ['shookTicks', 'headFirst', 'offKey'].filter(id => ach.includes(id)).join(); });
  check('достижения за уроки врагов: «Отряхнулся» (8 клещей), «С головы» (30 многоногов целиком), «Мимо нот» (10 песен мимо)', shookAch === 'shookTicks,headFirst,offKey', shookAch);
  // the maps' own events count for their achievements (in states of their own, off screen): foes beaten while the bell
  // tolls, a tide kept out of the mire (not one waded through), crystals picked up in a blizzard (counted live)
  const evStats = await game(() => {
    const S = window.__sr, step = s => S.stepGame(s, 1 / 60, { x: 0, y: 0 }), out = {};
    const r = createGame(11, { map: 'ruins', god: true }); r.spawnAcc = -1e9; r.alarmT = r.t; step(r); out.alarmOn = r.alarmOn;
    for (let i = 0; i < 5; i++) S.killEnemy(r, S.spawnEnemy(r, 'skeleton', r.hero.x + 60, r.hero.y + i * 12));
    S.killEnemy(r, S.spawnEnemy(r, 'skeleton', r.hero.x + 60, r.hero.y - 20)); r.alarmEnd = r.t; step(r);
    S.killEnemy(r, S.spawnEnemy(r, 'skeleton', r.hero.x + 60, r.hero.y - 40));   // after the bell: not counted
    out.alarm = [r.alarms, r.alarmBest];
    const m = createGame(12, { map: 'marsh', god: true }); m.spawnAcc = -1e9; m.tideT = m.t; step(m); step(m); m.tideEnd = m.t; step(m);
    let pool = null; for (let i = -3; i <= 3 && !pool; i++) for (let j = -3; j <= 3 && !pool; j++) pool = S.bogPool(m, i, j);
    m.tideT = m.t; step(m); m.hero.x = pool.x; m.hero.y = pool.y - S.CONFIG.bog.foot; step(m); step(m); out.wade = m.hero.wade; m.tideEnd = m.t; step(m);
    out.tide = [m.tides, m.tidesDry];
    const w = createGame(13, { map: 'pass', god: true }); w.spawnAcc = -1e9; w.windT = w.t; step(w);
    for (let i = 0; i < 3; i++) w.gems.push({ x: w.hero.x, y: w.hero.y, v: 1, vx: 0, vy: 0, mag: true }); step(w);
    out.windLive = runStats(w, {}).windBest; w.windEnd = w.t; step(w); out.wind = [w.winds, w.windBest];
    const g = S.game, keep = [g.alarmBest, g.tidesDry, g.windBest];
    g.alarmBest = 250; g.tidesDry = 3; g.windBest = 300; checkAch(false); [g.alarmBest, g.tidesDry, g.windBest] = keep;
    const ach = JSON.parse(localStorage.getItem('sr_meta')).ach || []; out.ach = ['alarmReap', 'tideDry', 'windGems'].filter(id => ach.includes(id)).join();
    return out;
  });
  check('события карт считаются для достижений: враги за набат, прилив без трясины, кристаллы за метель; «Под набат», «Сухие ноги», «По ветру»',
    evStats.alarmOn && evStats.alarm.join() === '1,6' && evStats.wade && evStats.tide.join() === '2,1' && evStats.windLive === 3 && evStats.wind.join() === '1,3'
      && evStats.ach === 'alarmReap,tideDry,windGems', JSON.stringify(evStats));
  // the XP bar: a picked crystal lights its leading edge for a moment; near the next level a light runs along it
  const xpBar = await game(() => {
    const g = window.__sr.game, xp = g.xp, ev = g.events.splice(0), tip = () => +getComputedStyle(document.getElementById('xptip')).opacity;
    const box = document.getElementById('xpbox'), out = {};
    g.xp = g.xpNext * 0.5; updateHud(); out.idle = tip(); out.farNear = box.classList.contains('near');
    g.events.push('gem'); handleEvents(); g.events.length = 0; updateHud(); out.lit = tip();
    g.xp = g.xpNext * 0.9; updateHud(); out.near = box.classList.contains('near');
    g.xp = xp; g.events.push(...ev); updateHud();
    return out;
  });
  check('полоса опыта: подобранный кристалл зажигает её край, у самого уровня по ней бежит свет',
    xpBar.lit === 1 && !xpBar.farNear && xpBar.near, JSON.stringify(xpBar));
  // the top row late in a run: five-digit kills and four-digit gold stack left of the pause button, clear of the clock
  const hudRow = await game(() => {
    const g = window.__sr.game, keep = [g.kills, g.gold], box = id => document.getElementById(id).getBoundingClientRect();
    g.kills = 12345; g.gold = 1234; updateHud();
    const k = box('kills'), gd = box('gold'), p = box('pauseBtn'), t = box('timer'), sk = box('skull'), co = box('coinIcon');
    const apart = (a, b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
    const out = { kills: document.getElementById('kills').textContent, ok: [k, gd, sk, co].every(r => apart(r, p) && apart(r, t) && r.right <= innerWidth) && apart(k, gd) && apart(sk, co) };
    g.kills = 123456; updateHud(); out.big = document.getElementById('kills').textContent;
    [g.kills, g.gold] = keep; updateHud();
    return out;
  });
  check('верхняя строка: пять цифр побед и четыре цифры золота не налезают ни друг на друга, ни на часы, ни на паузу; шесть цифр сжимаются',
    hudRow.ok && hudRow.kills === '12345' && hudRow.big === '123к', JSON.stringify(hudRow));
  // the slots answer a pick: a new one drops in, a levelled one flashes; top level wears a gold chip, an evolved weapon a violet one,
  // and a weapon a chest would evolve now glows (checked on the spot with stand-in weapons: no real time passes)
  const slots = await game(() => {
    const g = window.__sr.game, keep = { w: g.weapons, p: g.passives }, cls = () => Object.fromEntries([...document.querySelectorAll('#slots .slot')]
      .map(e => [e.dataset.k, ['new', 'up', 'max', 'ready', 'evo'].filter(c => e.classList.contains(c)).join('+') || '-']));
    const draw = (w, p) => { g.weapons = w; g.passives = p; g.buildVersion++; updateHud(); return cls(); };
    draw([{ id: 'bolt', level: 2 }], {});
    const out = { same: draw([{ id: 'bolt', level: 2 }], {}) };
    out.pick = draw([{ id: 'bolt', level: 3 }, { id: 'orbit', level: 1 }], {});
    out.top = draw([{ id: 'bolt', level: 7 }, { id: 'orbit', level: 1 }], { tome: 1 });
    out.reborn = draw([{ id: 'starfall', level: 1 }, { id: 'orbit', level: 1 }], { tome: 1 });
    draw(keep.w, keep.p);
    return out;
  });
  check('слоты отзываются на выбор: новый влетает, прокачанный вспыхивает, максимум на золотой плашке, готовое к эволюции мерцает, эволюция фиолетовая',
    slots.same['w:bolt'] === '-' && slots.pick['w:bolt'] === 'up' && slots.pick['w:orbit'] === 'new' && slots.top['w:bolt'] === 'up+max+ready'
    && slots.top['p:tome'] === 'new' && slots.reborn['w:starfall'] === 'new+max+evo' && slots.reborn['p:tome'] === '-', JSON.stringify(slots));
  // a picked coin flies up into the purse; the gold count waits for it, then jumps
  const purse = await game(async () => {
    const g = window.__sr.game, keep = g.gold, ev = g.events.splice(0), txt = () => document.getElementById('gold').textContent;
    updateHud(); g.gold = keep + 7; g.events.push('coin'); handleEvents(); updateHud();
    const out = { keep, fly: document.querySelectorAll('.flycoin').length, held: txt() };
    await new Promise(r => setTimeout(r, 1100));
    updateHud(); out.left = document.querySelectorAll('.flycoin').length; out.after = txt();
    g.gold = keep; g.events.push(...ev); updateHud();
    return out;
  });
  check('подобранная монета летит в кошель, число золота ждёт её и прыгает', purse.fly === 1 && purse.held === String(purse.keep)
    && purse.left === 0 && purse.after === String(purse.keep + 7), JSON.stringify(purse));
  // each map's guardian is named in its own banner (it used to say «Каменный страж» on every map)
  const bossCall = await game(() => { const g = window.__sr.game, keep = g.boss, ev = g.events.splice(0);
    g.boss = { type: 'crystalgolem' }; g.events.push('boss'); handleEvents(); const text = document.getElementById('banner').textContent;
    g.boss = keep; g.events.length = 0; g.events.push(...ev); return text; });
  check('баннер стража называет стража этой карты', bossCall === 'Пробудился Хрустальный страж', bossCall);
  // Падающая звезда: it strikes past the edge of the view, hurts the foes there and leaves a shard; the shard taken is a
  // whole level (and a little healing); one left alone burns out. Everything goes back afterwards, the owed level too
  const fall = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, F = S.CONFIG.starfall;
    const nums = Object.fromEntries(Object.entries(g).filter(([, v]) => typeof v === 'number')), hx = h.x, hy = h.y, hp = h.hp;
    const gems = g.gems.splice(0), finds = g.pickups.splice(0), keep = g.weapons.splice(0);
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9; g.starT = g.t; g.star = null;
    const ev = []; const step = (n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); ev.push(...g.events); g.events.length = 0; } };
    step(1);
    const sky = g.star && { dx: g.star.x - h.x, dy: g.star.y - h.y }, off = !!sky && (Math.abs(sky.dx) > g.view.w / 2 || Math.abs(sky.dy) > g.view.h / 2);
    const foe = S.spawnEnemy(g, 'troll', g.star.x + 6, g.star.y); foe.speed = 0; foe.dmg = 0; foe.hp = foe.maxHp = 1e9; const crit = g.stats.crit; g.stats.crit = -1;   // it lives (half its health is no killing blow): no gem of its own to add a level
    const foeHp = foe.hp;
    step(Math.ceil(F.fall * 60) + 2);
    const shard = g.pickups.find(p => p.kind === 'starshard');
    const out = { off, fell: ev.includes('starfall'), landed: ev.includes('starland'), hurt: foeHp - foe.hp, shard: !!shard, next: Math.round(g.starT - g.t) };
    foe.dead = true; g.stats.crit = crit;
    const lv = g.pendingLevels, god = g.god, regen = g.stats.regen; g.god = false; g.stats.regen = 0; h.hp = Math.max(1, h.maxHp - 30);
    const hp0 = h.hp; h.x = shard.x; h.y = shard.y; step(2); g.god = god; g.stats.regen = regen;
    out.level = g.pendingLevels - lv; out.healed = Math.round(h.hp - hp0); out.taken = ev.includes('starshard') && !g.pickups.some(p => p.kind === 'starshard');
    out.counted = g.shards - nums.shards;   // for «Звездопад» and the day's shard goal
    g.pickups.push({ kind: 'starshard', x: h.x + 300, y: h.y, life: 0.05, maxLife: F.life }); step(6);
    out.faded = ev.includes('starfade') && !g.pickups.some(p => p.kind === 'starshard');
    Object.assign(g, nums); h.x = hx; h.y = hy; h.hp = hp; g.offer = null; g.star = null; g.events.length = 0;
    g.gems.length = 0; g.gems.push(...gems); g.pickups.length = 0; g.pickups.push(...finds); g.weapons.push(...keep);
    return out;
  });
  check('Падающая звезда: падает за краем, ранит врагов, осколок даёт уровень, лечит и засчитывается, брошенный гаснет',
    fall.off && fall.fell && fall.landed && fall.hurt > 30 && fall.shard && fall.next > 200 && fall.level === 1 && fall.counted === 1 && fall.healed === 15 && fall.taken && fall.faded,
    JSON.stringify(fall));
  // Лесной клещ: hidden in the grass it is out of reach and springs out when the hero comes near; ticks cling on (no more
  // than `max`), drain and slow the hero as they ride on him; a dash flings them all off, dazed for a moment; a frozen
  // tick lets go. Everything goes back afterwards
  const tick = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero;
    const nums = Object.fromEntries(Object.entries(g).filter(([, v]) => typeof v === 'number')), hx = h.x, hy = h.y, hp = h.hp;
    const gems = g.gems.splice(0), finds = g.pickups.splice(0), keep = g.weapons.splice(0), god = g.god, regen = g.stats.regen;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9; g.god = false; g.stats.regen = 0; g.dashCd = 0; h.dashT = 0; h.hp = h.maxHp; g.freezeT = 0; g.starT = 1e9;
    const ev = []; const step = (n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); ev.push(...g.events); g.events.length = 0; } };
    // in the grass: no blow reaches it; the hero near, it springs out at him; one left waiting too long goes away, uncounted
    const hide = (dx, t) => { const e = S.spawnEnemy(g, 'tick', h.x + dx, h.y); e.under = true; e.state = 'hide'; e.stateT = t; return e; };
    const lurk = hide(60, 25), late = hide(-60, 0.05), kills = g.kills;
    S.damageEnemy(g, lurk, 500, 1, 0, 0); step(8);
    const out = { hid: lurk.state === 'hide' && !lurk.dead && lurk.hp === lurk.maxHp, gone: late.dead && g.kills === kills };
    h.x += 20; step(1); out.sprang = ev.includes('tickout') && lurk.state !== 'hide' && !lurk.under;
    step(30); out.leapt = ev.includes('tickleap') && lurk.state === 'latch';
    lurk.dead = true; h.x -= 20; ev.length = 0;
    const ticks = []; for (let i = 0; i < 6; i++) ticks.push(S.spawnEnemy(g, 'tick', h.x + 1 + i * 0.5, h.y + (i % 2 ? 1 : -1)));
    for (const t of ticks) { t.hp = t.maxHp = 1e9; }
    step(3);
    Object.assign(out, { n: ticks.filter(t => t.state === 'latch').length, ev: ev.includes('latch') });
    const hp0 = h.hp, x0 = h.x; step(60, { x: 1, y: 0 });
    out.drain = Math.round(hp0 - h.hp); out.slow = Math.round(g.latchSlow * 100) / 100; out.rode = ticks.filter(t => t.state === 'latch').every(t => Math.abs(t.x - h.x - t.ox) < 0.01);
    out.walked = Math.round(h.x - x0);
    step(1, { x: 1, y: 0, dash: true });
    out.shook = ticks.filter(t => t.state === 'shook').length; out.shake = ev.includes('shake'); out.left = g.latchN;
    step(20);   // dashing and dazed: none climb back on yet
    out.after = ticks.filter(t => t.state === 'latch').length;
    for (const t of ticks) { t.x = h.x + 1; t.y = h.y; t.state = null; t.kbx = t.kby = 0; } h.dashT = 0; h.iframes = 0; step(3);
    const back = ticks.filter(t => t.state === 'latch').length; g.freezeT = 1; step(1);
    out.back = back; out.thaw = ticks.filter(t => t.state === 'latch').length;
    for (const t of ticks) t.dead = true;
    Object.assign(g, nums); h.x = hx; h.y = hy; h.hp = hp; h.dashT = 0; g.god = god; g.stats.regen = regen; g.events.length = 0;
    g.gems.length = 0; g.gems.push(...gems); g.pickups.length = 0; g.pickups.push(...finds); g.weapons.push(...keep);
    return out;
  });
  const TK = { max: 4, drain: 2.5, slow: 0.1 };
  check('Лесной клещ: в траве неуязвим, выпрыгивает и цепляется, не больше четырёх, тянут здоровье и замедляют, рывок стряхивает, заморозка отцепляет',
    tick.hid && tick.gone && tick.sprang && tick.leapt && tick.n === TK.max && tick.ev && tick.drain >= TK.max * TK.drain && tick.drain <= TK.max * TK.drain * 1.25 && tick.slow === TK.max * TK.slow && tick.rode && tick.walked > 0
      && tick.shook === TK.max && tick.shake && tick.left === 0 && tick.after === 0 && tick.back === TK.max && tick.thaw === 0,
    JSON.stringify(tick));
  // Пустынный гриф: high up nothing reaches it; on screen it hangs over a lane through the hero and dives along it, low
  // enough to bite and be hit, then climbs back. A hero who steps off the lane is not touched. Everything goes back after
  const vult = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero;
    const nums = Object.fromEntries(Object.entries(g).filter(([, v]) => typeof v === 'number')), hx = h.x, hy = h.y, hp = h.hp;
    const gems = g.gems.splice(0), finds = g.pickups.splice(0), keep = g.weapons.splice(0), god = g.god, regen = g.stats.regen, crit = g.stats.crit, armor = g.stats.armor;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9; g.god = false; g.stats.regen = 0; g.stats.crit = -1; g.stats.armor = 0; h.iframes = 0; h.dashT = 0; h.hp = h.maxHp; g.freezeT = 0; g.starT = 1e9;
    const ev = []; const step = (n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); ev.push(...g.events); g.events.length = 0; } };
    const v = S.spawnEnemy(g, 'vulture', h.x + 40, h.y - 10); v.hp = v.maxHp = 1e6; v.diveCd = 0.2;
    S.damageEnemy(g, v, 50, 1, 0, 0); step(2);
    const out = { sky: v.state === 'sky' && v.under && v.hp === v.maxHp };
    for (let i = 0; i < 60 && v.state === 'sky'; i++) step(1);
    const px = h.x - v.x, py = h.y - v.y;
    out.aim = v.state === 'aim' && ev.includes('vultureaim') && Math.abs(py * v.cdx - px * v.cdy) < 1 && v.diveLen > Math.hypot(px, py);
    for (let i = 0; i < 90 && v.state === 'aim'; i++) step(1);
    out.low = v.state === 'dive' && !v.under; const vh = v.hp; S.damageEnemy(g, v, 50, 1, 0, 0); out.hit = v.hp < vh;
    const hp0 = h.hp; for (let i = 0; i < 90 && v.state === 'dive'; i++) step(1);
    out.bit = h.hp < hp0 && g.diveHits === (nums.diveHits || 0) + 1;
    for (let i = 0; i < 90 && v.state === 'rise'; i++) step(1);
    out.back = v.state === 'sky' && v.under;
    // again, and this time the hero steps off the lane as soon as it shows
    h.iframes = 0; v.diveCd = 0; for (let i = 0; i < 300 && v.state !== 'aim'; i++) step(1);
    // (counted by the vulture's own bites: late in the run something else left over on the field can hurt him meanwhile)
    h.x += -v.cdy * 24; h.y += v.cdx * 24; const hp1 = h.hp, bites = g.diveHits, by1 = g.hurtBy.vulture || 0; g.lastHurt = null;
    for (let i = 0; i < 200 && v.state !== 'sky'; i++) step(1);
    out.missed = g.diveHits === bites && (g.hurtBy.vulture || 0) === by1; out.other = h.hp === hp1 ? '' : g.lastHurt + ' ' + (h.hp - hp1).toFixed(1);
    v.dead = true;
    Object.assign(g, nums); h.x = hx; h.y = hy; h.hp = hp; h.iframes = 0; g.god = god; Object.assign(g.stats, { regen, crit, armor }); g.events.length = 0;
    g.gems.length = 0; g.gems.push(...gems); g.pickups.length = 0; g.pickups.push(...finds); g.weapons.push(...keep);
    return out;
  });
  check('Пустынный гриф: в небе неуязвим, полоса через героя, пикирует низко и кусает, взлетает обратно, сошедшего с полосы не трогает',
    vult.sky && vult.aim && vult.low && vult.hit && vult.bit && vult.back && vult.missed, JSON.stringify(vult));
  // Мёртвый дозорный: the hero standing in his lantern light fills his eye; full, he blows his horn and the garrison
  // climbs out round him (worth 1 each), then his lantern is shuttered; one standing beside the light is not seen; one
  // cut down while he blows calls nobody
  const sentry = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero;
    const nums = Object.fromEntries(Object.entries(g).filter(([, v]) => typeof v === 'number')), hx = h.x, hy = h.y, hp = h.hp;
    const gems = g.gems.splice(0), finds = g.pickups.splice(0), keep = g.weapons.splice(0), god = g.god, crit = g.stats.crit;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9; g.god = true; g.stats.crit = -1; g.freezeT = 0; g.starT = 1e9;
    const ev = []; const step = (n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); ev.push(...g.events); g.events.length = 0; } };
    const put = (ox, oy) => { const e = S.spawnEnemy(g, 'sentry', h.x + ox, h.y + oy); Object.assign(e, { state: 'walk', wx: 1, wy: 0, cdx: 1, cdy: 0, legLeft: 400, legs: 0, speed: 0 }); e.hp = e.maxHp = 1e6; return e; };
    const live = () => g.enemies.filter(e => !e.dead && e.called);
    const a = put(-50, 0), out = {};
    for (let i = 0; i < 120 && a.state !== 'horn'; i++) step(1);
    out.seen = a.state === 'horn' && ev.includes('sentrylit') && ev.includes('hornup');
    for (let i = 0; i < 120 && a.state === 'horn'; i++) step(1);
    const c = live(); out.called = c.length; out.kinds = [...new Set(c.map(e => e.type))].sort().join(','); out.rise = c.every(e => e.riseT > 0 && e.xp === 1);
    out.shut = a.restT > 0 && ev.includes('horn'); step(60); out.blind = !(a.eye > 0) && a.state === 'walk';
    for (const e of g.enemies) e.dead = true;
    const b = put(-40, 30); step(90); out.beside = !(b.eye > 0) && b.state === 'walk'; b.dead = true;
    const d = put(-45, 0); for (let i = 0; i < 120 && d.state !== 'horn'; i++) step(1);
    d.hp = 1; S.damageEnemy(g, d, 50, 1, 0, 0); step(90);
    out.stopped = d.dead && ev.includes('hornstop') && live().length === 0;
    for (const e of g.enemies) e.dead = true;
    Object.assign(g, nums); h.x = hx; h.y = hy; h.hp = hp; h.iframes = 0; g.god = god; g.stats.crit = crit; g.events.length = 0;
    g.gems.length = 0; g.gems.push(...gems); g.pickups.length = 0; g.pickups.push(...finds); g.weapons.push(...keep);
    return out;
  });
  check('Мёртвый дозорный: заметил в свете фонаря, трубит, встаёт гарнизон, фонарь гаснет; стоящего сбоку не видит; сражённый не дотрубил',
    sentry.seen && sentry.called === 7 && sentry.kinds === 'armored,skeleton' && sentry.rise && sentry.shut && sentry.blind && sentry.beside && sentry.stopped, JSON.stringify(sentry));
  // Поющий лик: a statue head stands still; the hero near, it wakes (the arc shows), then its song sweeps through where the
  // hero stood and cuts him; one who stepped out of the circle is not touched; left far behind, it sinks away, no kill
  const face = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero;
    const nums = Object.fromEntries(Object.entries(g).filter(([, v]) => typeof v === 'number')), hx = h.x, hy = h.y, hp = h.hp;
    const gems = g.gems.splice(0), finds = g.pickups.splice(0), keep = g.weapons.splice(0), god = g.god, crit = g.stats.crit, armor = g.stats.armor;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9; g.god = true; g.stats.crit = -1; g.stats.armor = 0; g.freezeT = 0; g.starT = 1e9; h.iframes = 0;
    const ev = []; const step = n => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } };
    const put = (ox, oy) => { const f = S.faceSpawn(g, 'face'); f.x = f.hx = h.x + ox; f.y = f.hy = h.y + oy; return f; };
    const out = {};
    const a = put(50, 0), rock = S.spawnEnemy(g, 'skeleton', a.x + 2, a.y); rock.speed = 0;
    for (let i = 0; i < 30 && a.state !== 'wake'; i++) step(1);
    out.woke = a.state === 'wake' && ev.includes('faceup');
    const hits0 = g.songHits || 0; for (let i = 0; i < 400 && a.state !== 'idle' || i < 2; i++) step(1);
    out.sang = ev.includes('sing') && ev.includes('singend'); out.hit = (g.songHits || 0) - hits0; out.rest = a.restT > 0;
    out.still = Math.round(Math.hypot(a.x - a.hx, a.y - a.hy) * 10) / 10; rock.dead = true; a.dead = true;
    const b = put(50, 0); for (let i = 0; i < 30 && b.state !== 'wake'; i++) step(1);
    const sm = g.songsMissed, sc = g.songsCut;
    h.x -= 60; const hits1 = g.songHits || 0; for (let i = 0; i < 400 && b.state !== 'idle'; i++) step(1);
    out.missed = (g.songHits || 0) === hits1 && b.state === 'idle' && (g.songsMissed || 0) - (sm || 0) === 1;
    h.x -= 400; step(2); out.sank = b.dead && !(g.killsBy && g.killsBy.face);
    // broken mid-song: counted for «Оборванная песня», and the chord is choked (no other head sings)
    const c = put(50, 0); for (let i = 0; i < 200 && c.state !== 'sing'; i++) step(1);
    ev.length = 0; S.killEnemy(g, c); ev.push(...g.events); g.events.length = 0;
    out.broke = c.state === 'sing' && (g.songsCut || 0) - (sc || 0) === 1 && ev.includes('songcut') && ev.includes('songhush');
    g.songsMissed = sm; g.songsCut = sc;
    for (const e of g.enemies) e.dead = true;
    Object.assign(g, nums); h.x = hx; h.y = hy; h.hp = hp; h.iframes = 0; g.god = god; Object.assign(g.stats, { crit, armor }); g.events.length = 0;
    g.gems.length = 0; g.gems.push(...gems); g.pickups.length = 0; g.pickups.push(...finds); g.weapons.push(...keep);
    return out;
  });
  check('Поющий лик: стоит на месте, рядом просыпается и поёт, песня проходит через героя и ранит; ушедшего из круга не трогает (песня мимо засчитана); оставшийся позади уходит в песок; разбитый посреди песни замолкает',
    face.woke && face.sang && face.hit >= 1 && face.rest && face.still === 0 && face.missed && face.sank && face.broke, JSON.stringify(face));
  // Жильный многоног: a head and seven parts come in a line; the parts keep close behind the one ahead as the head weaves in;
  // cut in the middle, the rear half grows a head that bites full and hunts on its own
  const crawl = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero;
    const nums = Object.fromEntries(Object.entries(g).filter(([, v]) => typeof v === 'number')), hx = h.x, hy = h.y, hp = h.hp;
    const gems = g.gems.splice(0), finds = g.pickups.splice(0), keep = g.weapons.splice(0), god = g.god, crit = g.stats.crit;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9; g.god = true; g.stats.crit = -1; g.freezeT = 0; g.starT = 1e9;
    const ev = []; const step = n => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } };
    const head = S.crawlerSpawn(g, 'crawler'), parts = () => g.enemies.filter(e => !e.dead && e.chain === head.id);
    const out = { n: parts().length, heads: parts().filter(e => e.head).length, headHp: Math.round(head.maxHp / parts()[1].maxHp * 10) / 10 };
    const d0 = Math.hypot(head.x - h.x, head.y - h.y); step(90);
    const p = parts(); out.closer = Math.round(d0 - Math.hypot(head.x - h.x, head.y - h.y));
    out.gaps = p.slice(1).map((e, i) => Math.round(Math.hypot(e.x - p[i].x, e.y - p[i].y)));
    const body = p[4].dmg, cutAt = p[4]; S.damageEnemy(g, cutAt, 1e6, 0, 0, 0); step(3);
    const q = parts(), nh = q.find(e => e.head && e !== head);
    out.cut = { heads: q.filter(e => e.head).length, ev: ev.includes('crawlcut'), bite: nh ? Math.round(nh.dmg / body * 10) / 10 : 0, rear: nh ? q.indexOf(nh) : -1, marked: q.every(e => e.split) };
    for (const e of g.enemies) e.dead = true;
    // cut down from the head, ring by ring, it never splits: one «whole» for «С головы»
    const cc = g.chainsClean, cs = g.crawlSplit, two = S.crawlerSpawn(g, 'crawler'), line = () => g.enemies.filter(e => !e.dead && e.chain === two.id);
    for (let i = 0; i < 9 && line().length; i++) { const hd = line().find(e => e.head); if (hd) S.damageEnemy(g, hd, 1e6, 0, 0, 0); step(1); }
    out.whole = (g.chainsClean || 0) - (cc || 0); out.split = g.crawlSplit;
    for (const e of g.enemies) e.dead = true; g.chainsClean = cc; g.crawlSplit = cs;
    Object.assign(g, nums); h.x = hx; h.y = hy; h.hp = hp; h.iframes = 0; g.god = god; g.stats.crit = crit; g.events.length = 0;
    g.gems.length = 0; g.gems.push(...gems); g.pickups.length = 0; g.pickups.push(...finds); g.weapons.push(...keep);
    return out;
  });
  check('Жильный многоног: голова и семь колец цепью ползут к герою; разрубленный посередине, он отращивает вторую голову, и та кусает в полную силу; срубленный с головы засчитан целым',
    crawl.n === 8 && crawl.heads === 1 && crawl.headHp === 2 && crawl.closer > 20 && crawl.gaps.every(x => x >= 4 && x <= 10)
    && crawl.cut.heads === 2 && crawl.cut.ev && crawl.cut.bite > 1.5 && crawl.cut.rear === 4 && crawl.cut.marked && crawl.whole === 1 && crawl.split === 2, JSON.stringify(crawl));
  // Кристальная призма: the beam sweeps the side where the foes stand in a row and hits each of them once, not the one
  // behind the hero nor the one out of reach; Радужная призма sweeps the whole circle and slows whoever it hits
  const prism = await game(() => {   // in a game of its own: in the live run a passing herd or the like has trampled the row
    const S = window.__sr, g = createGame(8, { map: 'forest' }), h = g.hero;
    for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
    g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.xpNext = 1e9; g.stats.amount = 0;
    const run = id => {
      g.weapons.length = 0; g.projectiles.length = 0; S.applyUpgrade(g, { kind: 'weapon', id, level: 1 });
      const w = g.weapons[0]; w.cd = 0;
      const foe = (dx, dy) => { const e = S.spawnEnemy(g, 'troll', h.x + dx, h.y - 12 + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; return e; };
      const row = [30, 50, 70, 90].map(dx => foe(dx, 0)), back = foe(-40, 0), far = foe(200, 0);
      let shots = 0, hits = 0;
      const slow = new Set();   // whoever was slowed at any moment: a slow taken early in the sweep may wear off before its end
      for (let i = 0; i < 50; i++) {
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        shots += g.events.filter(v => v === 'prism' || v === 'rainbow').length; g.events.length = 0;
        hits = Math.max(hits, (w.beams || []).reduce((a, b) => a + b.hits, 0));
        for (const e of row) if (e.slowT > 0) slow.add(e);
      }
      const out = { shots, hits, row: row.map(e => 1e4 - e.hp), back: 1e4 - back.hp, far: 1e4 - far.hp, slowed: row.every(e => slow.has(e)), by: [...new Set([...slow].map(e => e.slowBy))].join() };
      for (const e of g.enemies) e.dead = true;
      return out;
    };
    return { a: run('prism'), b: run('rainbow') };
  });
  check('Кристальная призма бьёт лучом по ряду врагов по разу, «Радужная призма» обходит весь круг и замедляет',
    prism.a.shots === 1 && prism.a.hits === 4 && prism.a.row.every(v => v > 0 && v < 100) && prism.a.back === 0 && prism.a.far === 0 && !prism.a.slowed
      && prism.b.shots === 1 && prism.b.hits >= 5 && prism.b.row.every(v => v > 0 && v < 150) && prism.b.back > 0 && prism.b.far === 0 && prism.b.slowed,
    JSON.stringify(prism));
  // a slowed foe shows it: ice-slowed it frosts over (bluer), and so on by what slowed it (`slowBy`, for the look only)
  const frost = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, cv = document.getElementById('screen'), cx = cv.getContext('2d'), PPU = S.CONFIG.pixelsPerUnit;
    const keep = g.enemies.splice(0), fx = g.fx.splice(0), shots = g.projectiles.splice(0), e = S.spawnEnemy(g, 'slime', h.x + 40, h.y); e.speed = 0;
    // how much bluer than red the box round the slime is (wide enough that a shake left from an earlier check moves
    // the slime inside it, not out of it)
    const X = Math.round(cv.width / 2 + 40 * PPU), Y = Math.round(cv.height / 2);
    const tint = () => { S.renderer.draw(g, null, 0.5, 0); const d = cx.getImageData(X - 24, Y - 22, 48, 44).data; let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += d[i + 2] - d[i]; return sum; };
    const a = tint(); e.slowT = 5; e.slowBy = 'ice'; const b = tint();
    g.enemies.length = 0; g.enemies.push(...keep); g.fx.push(...fx); g.projectiles.push(...shots);
    return { bluer: b - a };
  });
  check('замедленный льдом враг покрывается инеем, радужный луч помечает замедление как своё',
    frost.bluer > 1500 && prism.b.by === 'prism', JSON.stringify({ frost, by: prism.b.by }));
  // Манящая руна: a foe walking past an armed rune turns off its way onto it (its straight way to the hero misses the rune)
  const lure = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9;
    g.weapons.length = 0; g.projectiles.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'rune', level: 1 });
    g.weapons[0].cd = 0;
    for (let i = 0; i < 60; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
    const r = g.projectiles.find(p => p.kind === 'rune');
    g.weapons.length = 0;   // no more runes from here on
    h.x += 100;
    const e = S.spawnEnemy(g, 'skeleton', r.x, r.y - 35); e.dmg = 0; e.hp = e.maxHp = 1e4;
    let burst = false, lured = 0, closest = 1e9;
    for (let i = 0; i < 240 && !burst; i++) {
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      burst = g.events.includes('runeburst'); g.events.length = 0;
      lured = Math.max(lured, r.lured || 0); closest = Math.min(closest, Math.hypot(e.x - r.x, e.y - r.y));
    }
    const out = { burst, lured, closest: Math.round(closest), hurt: Math.round(1e4 - e.hp) };
    e.dead = true; g.projectiles.length = 0; h.x -= 100; g.weapons.push(...keep); g.spawnAcc = acc;
    return out;
  });
  check('Руна манит прохожего врага и взрывается под ним', lure.burst && lure.lured > 0 && lure.closest <= 10 && lure.hurt > 0, JSON.stringify(lure));
  // Рунописец: his runes beckon from twice as far — a foe 80 off the rune is drawn in only with his gift
  const scribe = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc, lureKeep = g.stats.runeLure;
    const run = gift => {
      for (const e of g.enemies) e.dead = true;
      g.spawnAcc = -1e9; g.stats.runeLure = gift;
      g.weapons.length = 0; g.projectiles.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'rune', level: 1 });
      g.weapons[0].cd = 0;
      for (let i = 0; i < 60; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const r = g.projectiles.find(p => p.kind === 'rune');
      g.weapons.length = 0; h.x += 140;
      const e = S.spawnEnemy(g, 'skeleton', r.x, r.y - 80); e.dmg = 0; e.hp = e.maxHp = 1e4;
      let burst = false;
      for (let i = 0; i < 300 && !burst; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); burst = g.events.includes('runeburst'); g.events.length = 0; }
      e.dead = true; g.projectiles.length = 0; h.x -= 140;
      return burst;
    };
    const out = { plain: run(0), gift: run(1) };
    g.stats.runeLure = lureKeep; g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc;
    return out;
  });
  check('Рунописец: руны манят вдвое дальше', !scribe.plain && scribe.gift, JSON.stringify(scribe));
  // Танцовщица клинков: one more rune blade, and the blades fling out twice as often
  const dancer = await game(() => {
    const S = window.__sr, g = S.game, keep = g.weapons.slice(), acc = g.spawnAcc, st = { ...g.stats };
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9; g.stats.amount = 0;
    const run = gift => {
      g.stats.bladeCount = gift; g.stats.bladeSwing = gift;
      g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'orbit', level: 1 });
      const w = g.weapons[0]; let swings = 0, was = false;
      for (let i = 0; i < 60 * 9.45; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); const on = w.swing != null; if (on && !was) swings++; was = on; }
      return { blades: w.st.count, swings };
    };
    const out = { plain: run(0), gift: run(1) };
    g.stats = st; g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc;
    return out;
  });
  check('Танцовщица клинков: +1 клинок, взмах вдвое чаще', dancer.gift.blades === dancer.plain.blades + 1 && dancer.gift.swings === dancer.plain.swings * 2, JSON.stringify(dancer));
  // Заклинатель бурь: his bolt jumps on to two more foes, and the jumps strike as hard as the bolt
  const storm = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc, st = { ...g.stats };
    const run = gift => {
      for (const e of g.enemies) e.dead = true;
      g.spawnAcc = -1e9; g.projectiles.length = 0; g.stats.zapChain = gift ? 2 : 0; g.stats.zapArc = gift ? 0.3 : 0; g.stats.crit = -1; g.stats.might = 1; g.stats.area = 1; g.stats.amount = 0;   // no crit (the base chance included), no second bolt from a Mirror
      g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'lightning', level: 1 });
      const w = g.weapons[0]; w.st.count = 1; w.cd = 0;
      const foes = [0, 1, 2].map(i => { const a = i / 3 * Math.PI * 2, e = S.spawnEnemy(g, 'skeleton', h.x + 60 + Math.cos(a) * 15, h.y - 20 + Math.sin(a) * 15);   // a tight knot, 26 apart: out of the splash, in jumping reach
         e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; return e; });
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const lost = foes.map(e => Math.round(1e4 - e.hp)).sort((a, b) => b - a);
      for (const e of foes) e.dead = true;
      return { hurt: lost.filter(x => x > 0).length, ratio: lost[2] ? +(lost[2] / lost[0]).toFixed(2) : 0 };   // weakest hit to strongest
    };
    const out = { plain: run(false), gift: run(true) };
    g.stats = st; g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc;
    return out;
  });
  check('Заклинатель бурь: молния перескакивает на двоих в полную силу', storm.plain.hurt === 1 && storm.gift.hurt === 3 && storm.gift.ratio >= 0.8, JSON.stringify(storm));   // hits vary ±10%; a plain jump is 70%
  // Языки пламени: the holy flame at its last level lashes a tongue past the circle; the mirror adds a tongue
  const tongue = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc, st = { ...g.stats };
    const run = extra => {
      for (const e of g.enemies) e.dead = true;
      g.spawnAcc = -1e9; g.projectiles.length = 0; g.stats.amount = extra; g.stats.area = 1; g.stats.cd = 1;
      g.weapons.length = 0; for (let L = 1; L <= 6; L++) S.applyUpgrade(g, { kind: 'weapon', id: 'aura', level: L });
      const w = g.weapons[0];
      const foes = [0, 1, 2].map(i => { const a = i / 3 * Math.PI * 2 + 0.3, e = S.spawnEnemy(g, 'skeleton', h.x + Math.cos(a) * 62, h.y + Math.sin(a) * 62); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; return e; });
      let lashes = 0;
      for (let i = 0; i < 60 * 0.75; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); lashes += g.events.filter(x => x === 'flare').length; g.events.length = 0; }
      const out = { flares: w.st.flares, lashes, hurt: foes.filter(e => e.hp < e.maxHp).length, lit: foes.filter(e => e.burnT > 0).length, fx: g.fx.some(f => f.type === 'tongue') };
      for (const e of foes) e.dead = true;
      return out;
    };
    const out = { plain: run(0), mirror: run(1) };
    g.stats = st; g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc;
    return out;
  });
  check('Святое пламя: язык хлещет за круг и поджигает, зеркало даёт второй', tongue.plain.flares === 1 && tongue.plain.lashes === 1 && tongue.plain.hurt === 1 && tongue.plain.lit === 1 && tongue.plain.fx
    && tongue.mirror.flares === 2 && tongue.mirror.hurt === 2, JSON.stringify(tongue));
  // Огранщица: her beams reach a quarter further, and half way out each splits in three, so a sweep reaches wider:
  // a knot below the crystal draws the beam; of a fan of foes round it 108 off (still in a plain beam's reach), she hits more
  const cutter = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc, st = { ...g.stats };
    const nx = [g.nextSwarm, g.nextElite, g.nextBoss]; g.nextSwarm = g.nextElite = g.nextBoss = 1e9;
    const run = gift => {
      for (const e of g.enemies) e.dead = true;
      g.spawnAcc = -1e9; g.stats.beamLen = gift ? 0.25 : 0; g.stats.beamFork = gift ? 1 : 0; g.stats.area = 1; g.stats.amount = 0;
      g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'prism', level: 1 });
      const w = g.weapons[0]; w.cd = 1;
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const foe = (a, d) => { const e = S.spawnEnemy(g, 'skeleton', w.px + Math.cos(a) * d, w.py + Math.sin(a) * d); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; return e; };
      const down = Math.PI / 2;
      [30, 45, 60].forEach(d => foe(down, d));
      const fan = []; for (let k = -10; k <= 10; k++) fan.push(foe(down + k * 0.09, 108));
      w.cd = 0;
      let forked = 0;
      for (let i = 0; i < 40; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); forked = Math.max(forked, (w.beams || []).reduce((a, b) => a + (b.forked || 0), 0)); }
      const out = { L: Math.round(w.L), fan: fan.filter(e => e.hp < 1e4).length, forked };
      for (const e of g.enemies) e.dead = true;
      return out;
    };
    const out = { plain: run(false), gift: run(true) };
    g.stats = st; g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc; [g.nextSwarm, g.nextElite, g.nextBoss] = nx;
    return out;
  });
  check('Огранщица: луч на четверть длиннее и на полпути раскалывается на три', cutter.plain.L === 110 && cutter.gift.L === 138 && cutter.plain.fan >= 4 && cutter.plain.forked === 0
    && cutter.gift.forked >= 2 && cutter.gift.fan >= cutter.plain.fan + 2,
    JSON.stringify(cutter));
  // Ваятель: his idols stand 30% longer and beckon a passing walker, who comes to stand at the idol and chips at it
  // (a plain idol it walks past, 18 off at its nearest). The idol is kept from throwing, so no dart knocks the foe away
  const sculptor = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc, st = { ...g.stats };
    const nx = [g.nextSwarm, g.nextElite, g.nextBoss]; g.nextSwarm = g.nextElite = g.nextBoss = 1e9;
    const run = gift => {
      for (const e of g.enemies) e.dead = true;
      g.projectiles.length = 0; g.spawnAcc = -1e9;
      Object.assign(g.stats, { idolLure: gift ? 1 : 0, idolLife: gift ? 0.3 : 0, area: 1, amount: 0, cd: 1, dur: 1 });   // no Янтарная слеза picked earlier
      g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'idol', level: 1 });
      const w = g.weapons[0]; w.cd = 0;
      const bait = S.spawnEnemy(g, 'troll', h.x + 60, h.y); bait.speed = 0; bait.dmg = 0;
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      bait.dead = true; w.cd = 1e9;
      const idol = g.projectiles.find(p => p.kind === 'idol');
      idol.x = h.x - 40; idol.y = h.y - 40; idol.age = 1; idol.shot = 1e9;
      const e = S.spawnEnemy(g, 'skeleton', h.x - 40, h.y - 80); e.speed = 26; e.dmg = 0; e.hp = e.maxHp = 1e4;
      const life0 = idol.life;
      let near = 1e9;
      for (let i = 0; i < 150; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); near = Math.min(near, Math.hypot(e.x - idol.x, e.y - idol.y)); }
      const out = { max: Math.round(idol.maxLife * 10) / 10, near: Math.round(near), worn: Math.round((life0 - idol.life) * 100) / 100 };
      for (const x of g.enemies) x.dead = true;
      g.projectiles.length = 0;
      return out;
    };
    const out = { plain: run(false), gift: run(true) };
    g.stats = st; g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc; [g.nextSwarm, g.nextElite, g.nextBoss] = nx;
    return out;
  });
  check('Ваятель: идолы стоят дольше, манят прохожего врага, и тот, стоя у идола, крошит его',
    sculptor.plain.max === 6 && sculptor.gift.max === 7.8 && sculptor.plain.near >= 14 && sculptor.gift.near <= 6
      && Math.abs(sculptor.plain.worn - 2.5) < 0.05 && sculptor.gift.worn > 2.8,
    JSON.stringify(sculptor));
  // Звездочёт: the first omen comes at 1:30 already, and of four; a hero without the gift waits for 5:00 and three
  const star = await game(() => {
    const S = window.__sr, g = S.game, st = { ...g.stats }, t0 = g.t, n0 = g.omenN, om = g.omens.slice();
    S.CONFIG.omen.at = [300, 600];
    const run = gift => {
      Object.assign(g.stats, { omenEarly: gift ? 1 : 0, omenPick: gift ? 1 : 0 });
      g.omenN = 0; g.omenOffer = null; g.omens = []; g.t = 89.9;
      for (let i = 0; i < 20 && !g.omenOffer; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const out = { at: g.omenOffer ? Math.round(g.t) : null, n: g.omenOffer ? g.omenOffer.length : 0 };
      g.omenOffer = null;
      return out;
    };
    const out = { plain: run(false), gift: run(true) };
    S.CONFIG.omen.at = []; g.stats = st; g.t = t0; g.omenN = n0; g.omens = om; g.events.length = 0;
    g.fx = g.fx.filter(f => f.type !== 'flash');   // the sky's flash would light the next check's dark field
    return out;
  });
  check('Звездочёт: первое знамение уже на 1:30 и на выбор из четырёх', star.plain.at === null && star.gift.at === 90 && star.gift.n === 4, JSON.stringify(star));
  // Безлунье: night over the field from the first minute; Аскет: no second weapon on the cards, and a fifth item slot
  const trials = await game(async () => {
    const S = window.__sr, g = S.game, c = document.getElementById('screen');
    const keep = { ch: g.challenges.slice(), w: g.weapons.slice(), p: { ...g.passives }, t: g.t, god: g.god };
    const lum = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let v = 0, n = 0; for (let i = 0; i < d.length; i += 64) { v += d[i] + d[i + 1] + d[i + 2]; n++; } return Math.round(v / n); };
    const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    // a minute in, before dusk; every clock and counter goes back afterwards, so nothing timed from minute one fires late
    const nums = Object.fromEntries(Object.entries(g).filter(([, v]) => typeof v === 'number'));
    g.god = true; g.t = 60;
    g.challenges = []; await frames(); const day = lum();
    g.challenges = ['dark']; await frames(); const dark = lum();
    Object.assign(g, nums);
    const setPas = o => { for (const k of Object.keys(g.passives)) delete g.passives[k]; Object.assign(g.passives, o); };
    const offers = (ch, nw, np) => {
      g.challenges = ch; g.weapons.length = 0; g.weapons.push(...keep.w.slice(0, nw)); setPas({});
      for (const id of ['might', 'haste', 'tome', 'heart'].slice(0, np)) g.passives[id] = 1;
      let newW = 0, newP = 0;
      for (let i = 0; i < 40; i++) for (const o of S.getUpgradeChoices(g, 3)) {
        if (o.kind === 'weapon' && o.level === 1) newW++;
        if (o.kind === 'passive' && o.level === 1 && !S.PASSIVES[o.id].free) newP++;   // a free item (the paw) needs no slot
      }
      return { newW, newP };
    };
    const plain = offers([], 1, 4), lone = offers(['lone'], 1, 4);
    g.challenges = keep.ch; g.weapons.length = 0; g.weapons.push(...keep.w); setPas(keep.p); g.god = keep.god;
    return { day, dark, plain, lone };
  });
  check('Безлунье: ночь с первой минуты; Аскет: второго оружия нет, есть пятый предмет', trials.dark < trials.day * 0.75
    && trials.plain.newW > 0 && trials.plain.newP === 0 && trials.lone.newW === 0 && trials.lone.newP > 0, JSON.stringify(trials));
  // a chest left off screen: a gold arrow at the edge points to it, and it goes once the chest is taken
  const chestArrow = await game(async () => {
    const g = window.__sr.game, c = document.getElementById('screen');
    const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    const gold = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 207 && d[i + 2] === 90) n++; return n; };
    const badge = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 36 && d[i + 1] === 21 && d[i + 2] === 56) n++; return n; };
    const keep = g.pickups.slice(); g.pickups.length = 0;
    await frames(); const none = gold(), plate0 = badge();
    g.pickups.push({ kind: 'chest', x: g.hero.x, y: g.hero.y + 900 }); await frames(); const one = gold(), plate = badge() - plate0;   // the chest sits on a dark badge
    // a magnet just off screen gets its blue arrow; one far away (past two screens) does not
    const blue = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 124 && d[i + 1] === 196 && d[i + 2] === 255) n++; return n; };
    g.pickups.length = 0; g.pickups.push({ kind: 'magnet', x: g.hero.x, y: g.hero.y - 600 }); await frames(); const magNear = blue();
    g.pickups[0].y = g.hero.y - 20000; await frames(); const magFar = blue();
    g.pickups.length = 0; g.pickups.push(...keep);
    return { none, one, plate, magNear, magFar };
  });
  check('стрелки к сундуку и к магниту рядом за краем экрана (картинка на тёмном значке), к далёкому магниту нет', chestArrow.none === 0 && chestArrow.one > 10 && chestArrow.plate > 40
    && chestArrow.magNear > 10 && chestArrow.magFar === 0, JSON.stringify(chestArrow));
  // the edge arrows keep below the HUD rows (clock, kills, boss bar) and off the dash button
  const arrowRoom = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, c = document.getElementById('screen'), PPU = S.CONFIG.pixelsPerUnit;
    const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    const golds = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, pts = [];
      for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 207 && d[i + 2] === 90) pts.push([(i / 4) % c.width, Math.floor(i / 4 / c.width)]); return pts; };
    const k = c.width / c.getBoundingClientRect().width, keep = g.pickups.slice(); g.pickups.length = 0;
    g.pickups.push({ kind: 'chest', x: h.x, y: h.y - 900 }); await frames(); const up = golds();
    const top = Math.ceil(document.querySelector('#hud .bar').getBoundingClientRect().bottom * k);
    const d = document.getElementById('dashBtn').getBoundingClientRect(), mx = (d.left + d.right) / 2 * k - c.width / 2, my = (d.top + d.bottom) / 2 * k - c.height / 2;
    g.pickups[0] = { kind: 'chest', x: h.x + mx / PPU * 6, y: h.y + my / PPU * 6 }; await frames(); const dash = golds();
    const under = dash.filter(([x, y]) => x >= d.left * k && x <= d.right * k && y >= d.top * k && y <= d.bottom * k).length;
    g.pickups.length = 0; g.pickups.push(...keep);
    return { up: up.length, upTop: Math.min(...up.map(p => p[1])), top, dash: dash.length, under };
  });
  check('стрелки у края не прячутся под часами, полосой босса и кнопкой рывка', arrowRoom.up > 10 && arrowRoom.upTop >= arrowRoom.top
    && arrowRoom.dash > 10 && arrowRoom.under === 0, JSON.stringify(arrowRoom));
  // a shot from off screen: the hit remembers where it was fired from, and that edge glows red for a moment
  const shotFrom = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, c = document.getElementById('screen');
    const keep = { hp: h.hp, god: g.god, haz: g.hazards.slice(), w: g.weapons.slice() };
    const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    const red = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 96 && d[i + 2] === 80) n++; return n; };
    g.god = false; h.iframes = 0; g.weapons.length = 0; g.hazards.length = 0;
    g.hazards.push({ x: h.x + 4, y: h.y, vx: -100, vy: 0, r: 3, dmg: 1, t: 4, life: 9, dead: false });
    S.stepGame(g, 1 / 60, { x: 0, y: 0 });
    const from = g.hurtFrom && { dx: Math.round(g.hurtFrom.x - h.x), dy: Math.round(g.hurtFrom.y - h.y) };
    await frames(); const glow = red();
    g.hurtFrom = null; await frames(); const after = red();
    h.hp = keep.hp; g.god = keep.god; g.hazards.length = 0; g.hazards.push(...keep.haz); g.weapons.push(...keep.w); h.iframes = 0;
    return { from, glow, after };
  });
  check('выстрел из-за края: видно, с какой стороны стреляли', shotFrom.from && shotFrom.from.dx > 380 && Math.abs(shotFrom.from.dy) < 5
    && shotFrom.glow > 5 && shotFrom.after === 0, JSON.stringify(shotFrom));
  // Зеркало-двойник: one more arrow in a volley (and one more wolf) per level; the weapons already held get it too
  const twin = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc, pas = { ...g.passives }, st = { ...g.stats };
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9; delete g.passives.twin; g.stats.amount = 0;
    g.weapons.length = 0; g.projectiles.length = 0;
    S.applyUpgrade(g, { kind: 'weapon', id: 'bolt', level: 1 }); S.applyUpgrade(g, { kind: 'weapon', id: 'spirit', level: 1 });
    const foe = S.spawnEnemy(g, 'skeleton', h.x + 40, h.y); foe.dmg = 0; foe.hp = foe.maxHp = 1e4;
    const volley = () => { g.projectiles.length = 0; g.weapons[0].cd = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); return g.projectiles.filter(p => p.kind === 'bolt').length; };
    const out = { bolts: [volley()], wolves: [] };
    out.wolves.push((g.weapons[1].pets || []).length);
    for (const L of [1, 2]) {
      S.applyUpgrade(g, { kind: 'passive', id: 'twin', level: L });
      out.bolts.push(volley()); S.stepGame(g, 1 / 60, { x: 0, y: 0 }); out.wolves.push(g.weapons[1].pets.length);
    }
    out.card = S.getUpgradeChoices(g, 40).some(c => c.id === 'twin');   // maxed: no more cards for it
    foe.dead = true; g.projectiles.length = 0;
    g.passives = pas; g.stats = st; g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc;
    return out;
  });
  check('Зеркало-двойник: +1 стрела и +1 волк за уровень', twin.bolts.join() === '1,2,3' && twin.wolves.join() === '1,2,3' && !twin.card, JSON.stringify(twin));
  // Святое пламя sets foes alight (they burn on outside the circle) and a burning foe's death sets its neighbours alight;
  // the war hammer's wave hits beyond the blow's circle, lighter
  const fire = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9;
    const mk = (dx, dy, hp) => { const e = S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = hp; return e; };
    g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'aura', level: 1 }); g.weapons[0].tick = 0;
    const a = mk(12, 0, 1e4);
    S.stepGame(g, 1 / 60, { x: 0, y: 0 });
    const out = { lit: a.burnT > 0 };
    const hp0 = a.hp;
    for (let i = 0; i < 60; i++) { a.x = h.x + 150; a.y = h.y; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); }   // carried out of the circle
    out.smoulder = hp0 - a.hp;
    const b = mk(-150, 0, 1e4), c = mk(-142, 4, 1e4), far = mk(-110, 0, 1e4);
    S.stepGame(g, 1 / 60, { x: 0, y: 0 });
    b.burnT = 1; b.burnDmg = 4; b.burnSrc = 'aura'; S.killEnemy(g, b);
    out.spread = c.burnT > 0; out.farUntouched = !(far.burnT > 0);
    for (const e of [a, c, far]) e.dead = true;
    const crit = g.stats.crit; g.stats.crit = -1;   // a crit on the wave alone (base chance 8%) would make it outhit the blow
    g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'hammer', level: 1 }); g.weapons[0].cd = 0;
    const near = mk(20, 0, 1e4), wave = mk(50, 0, 1e4);
    for (let i = 0; i < 30; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
    out.blow = 1e4 - near.hp; out.wave = 1e4 - wave.hp;
    near.dead = wave.dead = true; g.stats.crit = crit;
    g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc;
    return out;
  });
  check('Святое пламя поджигает, огонь перекидывается на соседей; волна молота бьёт дальше круга',
    fire.lit && fire.smoulder > 0 && fire.spread && fire.farUntouched && fire.blow >= 30 && fire.wave > 5 && fire.wave < fire.blow, JSON.stringify(fire));
  // Рунные клинки: every couple of seconds the blades fling out to a wide ring and come back
  const blades = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9;
    g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'orbit', level: 1 });
    const w = g.weapons[0];
    const ring = [];   // a ring of foes beyond the blades' circle, wherever the flung blade passes
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, e = S.spawnEnemy(g, 'skeleton', h.x + Math.cos(a) * 46, h.y + Math.sin(a) * 46); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; e.home = a; ring.push(e); }
    const hurt = () => ring.reduce((n, e) => n + 1e4 - e.hp, 0);
    let swung = false, maxR = 0, hurtBefore = 0;
    for (let i = 0; i < 240; i++) {
      for (const e of ring) { e.x = h.x + Math.cos(e.home) * 46; e.y = h.y + Math.sin(e.home) * 46; e.kbx = e.kby = 0; }
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      if (g.events.includes('bladeswing')) swung = true;
      if (!swung) hurtBefore = hurt();
      g.events.length = 0;
      maxR = Math.max(maxR, ...w.blades.map(b => Math.hypot(b.x - h.x, b.y - h.y)));
    }
    const out = { swung, hurtBefore, hurt: hurt(), maxR: Math.round(maxR) };
    for (const e of ring) e.dead = true; g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc;
    return out;
  });
  check('Рунные клинки разлетаются взмахом и режут дальше своего круга', blades.swung && blades.hurtBefore === 0 && blades.hurt > 0 && blades.maxR >= 45, JSON.stringify(blades));
  // Дух-волк: a wolf springs onto prey a good way off, and the landing hits the one beside it too
  const leap = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc;
    for (const e of g.enemies) e.dead = true;
    g.spawnAcc = -1e9;
    g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'spirit', level: 1 });
    const w = g.weapons[0];
    const pair = [[50, 0], [50, 8]].map(([dx, dy]) => { const e = S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; return e; });
    let leapt = -1, landed = -1, hop = 0;
    for (let i = 0; i < 90; i++) {
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      if (leapt < 0 && g.events.includes('leap')) leapt = i;
      if (landed < 0 && g.events.includes('pounce')) landed = i;
      g.events.length = 0;
      hop = Math.max(hop, ...(w.pets || []).map(p => p.hop || 0));
    }
    const out = { leapt, landed, hop: Math.round(hop), hurt: pair.map(e => Math.round(1e4 - e.hp)) };
    for (const e of pair) e.dead = true; g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc;
    return out;
  });
  check('Дух-волк прыгает на добычу, приземление бьёт и соседа', leap.leapt >= 0 && leap.landed > leap.leapt && leap.landed - leap.leapt <= 20 && leap.hop >= 5 && leap.hurt.every(d => d > 0), JSON.stringify(leap));
  // Кузнец: his blows land 30% harder on elites and guardians
  const smith = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, st = g.stats, keep = { big: st.bigMight, crit: st.crit };
    st.bigMight = 0.3; st.crit = -1;
    const hit = elite => { const e = S.spawnEnemy(g, 'troll', h.x + 200, h.y); e.hp = e.maxHp = 1e4; if (elite) e.elite = true; /* no trait, so no ward soaks the blow */ const hp = e.hp; S.damageEnemy(g, e, 100, 0, 0, 0); const d = hp - e.hp; e.dead = true; return d; };
    const out = { plain: hit(false), elite: hit(true), might: Math.round(st.might * 100) / 100 };
    st.bigMight = keep.big; st.crit = keep.crit; return out;
  });
  check('Кузнец бьёт элиту сильнее', smith.elite >= Math.ceil(90 * smith.might * 1.3) && smith.plain <= Math.floor(110 * smith.might) + 1, JSON.stringify(smith));
  check('Боевой молот бьёт и отбрасывает, «Раскол земли» пускает трещины', hammer.a.up && hammer.a.hurt >= 30 && hammer.a.pushed > 1 && hammer.b.cracks >= 3, JSON.stringify(hammer));

  // Огненный дождь: a shower begins on cue, marks fall around the hero, the banner names it, stones land
  // (no elites from here on: an elite falling mid-check would put its own banner over the one checked)
  // and no level-up or chest pauses the field through the four events: gems the magnet draws in, a chest underfoot,
  // or a level the real-time checks before have earned (its cards would hold the field still while the event is due)
  await game(() => { const g = window.__sr.game; g.nextElite = 1e9; for (const e of g.enemies) if (e.elite) e.dead = true;
    window.__evKeep = { xpNext: g.xpNext, finds: g.pickups.splice(0) }; g.xpNext = 1e9; g.pendingLevels = 0; g.pendingChests = 0; g.offer = null; g.sman = null; g.smanT = 1e9;   // (the run is on the pass: its ball of snow would keep the event row)
    if (!document.getElementById('overlay').hidden) resume();
    g.rainT = g.t; });
  await wait(700);
  const rain = await game(() => { const g = window.__sr.game;
    return { on: g.raining, marks: g.hazards.filter(z => z.kind === 'meteor').length, banner: document.getElementById('banner').textContent, bar: document.getElementById('evbar').hidden ? '' : document.getElementById('evtext').textContent }; });
  await wait(1200);
  const landed = await game(() => window.__sr.game.hazards.some(z => z.kind === 'ember'));
  await game(() => { const g = window.__sr.game; g.raining = false; g.rainT = 1e9; g.hazards.length = 0; });
  check('огненный дождь: метки, камни, баннер', rain.on && rain.marks > 0 && landed && /дождь/i.test(rain.banner), JSON.stringify({ ...rain, landed }));

  // Метель: the wind rises on cue, the banner says which way it blows
  await game(() => { const g = window.__sr.game; g.windT = g.t; });
  await wait(1900);
  const gust = await game(() => { const g = window.__sr.game; return { on: g.windOn, wind: g.wind, banner: document.getElementById('banner').textContent, bar: document.getElementById('evbar').hidden ? '' : document.getElementById('evtext').textContent }; });
  await game(() => { const g = window.__sr.game; g.windOn = false; g.wind = 0; g.windT = 1e9; });
  check('метель: ветер поднялся, баннер с направлением', gust.on && Math.abs(gust.wind) > 0.5 && /Метель.*(вправо|влево)/.test(gust.banner), JSON.stringify(gust));

  // Прилив: the mire swells (bogAt reaches further) and the banner names it
  await game(() => { const g = window.__sr.game; g.tideT = g.t; });
  await wait(1600);
  const tide = await game(() => { const g = window.__sr.game, f = document.getElementById('evfill').getBoundingClientRect();
    return { on: g.tideOn, tide: g.tide, banner: document.getElementById('banner').textContent, bar: document.getElementById('evbar').hidden ? '' : document.getElementById('evtext').textContent,
      fill: [Math.round(f.width), Math.round(f.height)] }; });
  await game(() => { const g = window.__sr.game; g.tideOn = false; g.tide = 0; g.tideT = 1e9; });
  check('прилив: трясина поднимается, баннер', tide.on && tide.tide > 0.2 && /Прилив/.test(tide.banner), JSON.stringify(tide));
  // while a map event runs, a thin line under the HUD names it with the seconds left and drains; it goes once the event ends
  await wait(150);
  const evGone = await game(() => document.getElementById('evbar').hidden);
  check('полоска события: название и сколько секунд осталось, после конца скрыта',
    /^Огненный дождь · \d+ с$/.test(rain.bar) && /^Метель · \d+ с$/.test(gust.bar) && /^Прилив · \d+ с$/.test(tide.bar) && tide.fill[0] > 20 && tide.fill[1] >= 2 && evGone,
    JSON.stringify({ rain: rain.bar, gust: gust.bar, tide: tide.bar, fill: tide.fill, evGone }));

  // a guardian falls: light of its colour breaks out of it, and the world stops for a blink, runs slow, then catches up
  const guardFall = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, wait = ms => new Promise(r => setTimeout(r, ms));
    const keep = { kills: g.kills, bk: g.bossKills, by: { ...g.killsBy }, pk: g.pickups.length, gems: g.gems.length, fx: g.fx.length, boss: g.boss };
    const b = S.spawnEnemy(g, 'icegolem', h.x + 2000, h.y); S.killEnemy(g, b);
    const f = g.fx.find(x => x.type === 'fall'), ev = g.events.splice(0).filter(e => e === 'bossdown').length;
    g.kills = keep.kills; g.bossKills = keep.bk; g.killsBy = keep.by; g.pickups.length = keep.pk; g.gems.length = keep.gems; g.fx.length = keep.fx; g.boss = keep.boss;
    g.pendingLevels = 0; g.pendingChests = 0; g.offer = null;   // levels and chests stay held since the fire rain (see there)
    const pace = async ms => { const t0 = g.t; await wait(ms); return +(g.t - t0).toFixed(3); };
    const before = await pace(400);
    g.events.push('bossdown'); handleEvents();
    const slow = await pace(400); await wait(1000); const after = await pace(400);
    document.getElementById('banner').hidden = true;
    return { c: f && f.c, ev, before, slow, after };
  });
  check('падение стража: свет его цвета, миг тишины и замедление, потом прежний ход', guardFall.c === '#b9efff' && guardFall.ev === 1
    && guardFall.before > 0.3 && guardFall.slow < guardFall.before * 0.5 && guardFall.after > 0.3, JSON.stringify(guardFall));
  // a guardian on its way: footfalls (its edge arrow jumps) while it is out of view, a growl and a shake as it comes in;
  // its banner is not pushed off by a lesser one in its first 1.5 s
  const guardWalk = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, r = S.renderer, wait = ms => new Promise(res => setTimeout(res, ms)), keep = g.boss;
    const th = r.thump, sh = r.shake, log = { steps: 0, shakes: [] };
    r.thump = () => { log.steps++; th(); }; r.shake = a => { log.shakes.push(a); sh(a); };
    const b = S.spawnEnemy(g, 'golem', h.x + g.view.w * 0.8, h.y); b.speed = 0; b.hp = b.maxHp = 1e6; g.boss = b;
    g.pendingLevels = 0; g.pendingChests = 0; g.offer = null;
    await wait(1500); const stepsOut = log.steps, quakeOut = log.shakes.filter(a => a >= 3).length;
    b.x = h.x + g.view.w * 0.3; await wait(300); const growl = log.shakes.filter(a => a >= 3).length - quakeOut;
    await wait(900); const stepsIn = log.steps - stepsOut;
    b.dead = true; g.boss = keep; r.thump = th; r.shake = sh;
    // no real banner may take the waiting slot meanwhile: no find to pick up, and no kills (a kill can drop a compass right by him;
    // a shot already in flight once did)
    const ban = () => document.getElementById('banner').textContent, finds = g.pickups.splice(0), arms = g.weapons.splice(0);
    g.projectiles.length = 0;
    showBanner('Пробудился Каменный страж', 'boss'); showBanner('Звёздный осколок погас', '');
    const held = ban(); await wait(1700); const later = ban();
    document.getElementById('banner').hidden = true; g.pickups.push(...finds); g.weapons.push(...arms);
    return { stepsOut, quakeOut, growl, stepsIn, held, later };
  });
  // an elite falls at its own size (chunks as big as it was drawn) and its crown pops off in its gift's colour
  const eliteFall = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero;
    const keep = { kills: g.kills, by: { ...g.killsBy }, pk: g.pickups.length, gems: g.gems.length, fx: g.fx.length, kinds: g.eliteKinds.slice() };
    const e = S.spawnEnemy(g, 'troll', h.x + 2000, h.y); S.makeElite(g, e); e.trait = 'leader'; S.killEnemy(g, e);
    const die = g.fx.find(f => f.type === 'die' && f.x === e.x), crown = g.fx.find(f => f.type === 'crown');
    const ev = g.events.splice(0).filter(x => x === 'elitedown').length;
    g.kills = keep.kills; g.killsBy = keep.by; g.pickups.length = keep.pk; g.gems.length = keep.gems; g.fx.length = keep.fx; g.eliteKinds = keep.kinds;
    return { elite: !!(die && die.elite), crown: crown && crown.trait, ev };
  });
  check('элита падает в свой рост, корона слетает в цвете её дара', eliteFall.elite && eliteFall.crown === 'leader' && eliteFall.ev === 1, JSON.stringify(eliteFall));
  check('страж на подходе: шаги слышны из-за края, у края рычит; его баннер не сбивает мелкий', guardWalk.stepsOut >= 1
    && guardWalk.growl >= 1 && guardWalk.stepsIn <= 1 && /Пробудился/.test(guardWalk.held) && /осколок/.test(guardWalk.later), JSON.stringify(guardWalk));

  // Праща: a stone flies at the nearest foe and hops on to the nearest one it has not struck, `bounces` times;
  // Счастливый камень: two stones, eight hops each, every strike 15% harder than the one before (own states, off screen)
  const sling = await game(() => {
    const S = window.__sr, run = evo => {
      const g = createGame(4, {}), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.weapons.length = 0;
      for (let l = 1; l <= (evo ? 6 : 1); l++) S.applyUpgrade(g, { kind: 'weapon', id: 'sling', level: l });
      if (evo) S.applyUpgrade(g, { kind: 'evolve', id: 'lucky', from: 'sling' });
      g.stats.crit = -1; g.stats.might = 1;
      const foes = [];
      for (let i = 0; i < 10; i++) { const e = S.spawnEnemy(g, 'troll', h.x + 30 + i * 14, h.y + (i % 2) * 10); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; foes.push(e); }
      let throws = 0, hops = 0;
      for (let i = 0; i < 50; i++) {   // under 0.9 s: one throw each
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        throws += g.events.filter(v => v === 'sling').length; hops += g.events.filter(v => v === 'ricochet').length; g.events.length = 0;
      }
      return { id: g.weapons[0].id, throws, hops, struck: foes.filter(e => e.hp < e.maxHp).length, dmg: Math.round(foes.reduce((n, e) => n + e.maxHp - e.hp, 0)) };
    };
    // Пастушка starts with the sling, and her stones hop twice more (4 hops on the first level instead of 2)
    const sh = createGame(4, { hero: 'shepherd' }), hh = sh.hero;
    sh.spawnAcc = -1e9; sh.propT = 1e9; sh.starT = 1e9; sh.stats.crit = -1;
    for (let i = 0; i < 10; i++) { const e = S.spawnEnemy(sh, 'troll', hh.x + 30 + i * 14, hh.y + (i % 2) * 10); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; }
    let shHops = 0;
    for (let i = 0; i < 50; i++) { S.stepGame(sh, 1 / 60, { x: 0, y: 0 }); shHops += sh.events.filter(v => v === 'ricochet').length; sh.events.length = 0; }
    const shep = { weapon: sh.weapons.map(w => w.id).join(), hops: shHops, frames: window.__sr.renderer.sprite('shepherd', 5).width, alt: window.__sr.renderer.sprite('shepherdAlt', 0).width };
    return { a: run(false), b: run(true), shep, icon: window.__sr.renderer.iconURL('iSling').length + window.__sr.renderer.iconURL('iLucky').length };
  });
  check('Праща: камень отскакивает к следующему врагу; «Счастливый камень»: два камня по восемь отскоков, удар крепнет; Пастушка с пращой, у неё на 2 отскока больше',
    sling.a.id === 'sling' && sling.a.throws === 1 && sling.a.hops === 2 && sling.a.struck === 3 && sling.a.dmg === 42
      && sling.b.id === 'lucky' && sling.b.throws === 1 && sling.b.hops === 16 && sling.b.struck >= 9 && sling.b.dmg > 900 && sling.b.dmg < 1100 && sling.icon > 400
      && sling.shep.weapon === 'sling' && sling.shep.hops === 4 && sling.shep.frames > 15 && sling.shep.alt > 15,
    JSON.stringify(sling));
  // Медный колокольчик: after a wound the hero can't be hurt 0.15 s longer a level, and it rings (own states)
  const bellT = await game(() => {
    const S = window.__sr, hurt = lv => { const g = createGame(4, {}); for (let l = 1; l <= lv; l++) S.applyUpgrade(g, { kind: 'passive', id: 'bell', level: l });
      g.events.length = 0; hurtHero(g, 5, 'slime'); return { i: +g.hero.iframes.toFixed(2), chime: g.events.includes('chime') }; };
    return { none: hurt(0), one: hurt(1), three: hurt(3), icon: window.__sr.renderer.iconURL('iBell').length };
  });
  check('Медный колокольчик: после раны неуязвим дольше (0,4 → 0,6 → 1 с) и звенит',
    bellT.none.i === 0.4 && !bellT.none.chime && bellT.one.i === 0.6 && bellT.one.chime && bellT.three.i === 1 && bellT.icon > 200, JSON.stringify(bellT));
  // Ход забега: the lowest health of each 5-s stretch is kept, a dip below a quarter and back over half counts as
  // «на волоске», a guardian waking and falling and an evolution are marked, a long night halves the detail; the
  // results draw it: a band per fight, a picture per turning point, minute ticks and the run's own time (own states)
  const course = await game(() => {
    const S = window.__sr, g = createGame(4, {}), h = g.hero;
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.thiefT = 1e9; g.weapons.length = 0; g.stats.regen = 0;
    const run = sec => { for (let i = 0; i < Math.round(sec * 60); i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.events.length = 0; } };
    run(3); h.hp = h.maxHp * 0.2; run(1); h.hp = h.maxHp * 0.8; run(6.5);
    const early = JSON.stringify(g.trace), brinks = g.brinks;
    g.nextBoss = g.t; run(0.05); const woke = g.boss && g.boss.type; if (g.boss) S.killEnemy(g, g.boss); run(0.05);
    S.applyUpgrade(g, { kind: 'weapon', id: 'gust', level: 1 }); S.applyUpgrade(g, { kind: 'evolve', id: 'stormeye', from: 'gust' });
    const marks = g.marks.map(m => m[1] + (m[2] ? ':' + m[2] : '')).join(' ');
    const n = createGame(5, {}); n.trace = Array.from({ length: 239 }, (_, i) => [5 * (i + 1), i % 2 ? 90 : 40]); n.t = 1200; n.traceT = 1200; traceRun(n);
    const box = html => { const d = document.createElement('div'); d.innerHTML = html; return d; };
    const d = box(courseChart({ t: 610, trace: Array.from({ length: 121 }, (_, i) => [5 * (i + 1), i === 60 ? 15 : 80]), traceLow: 0.3,
      marks: [[180, 'boss', 'golem'], [240, 'down'], [241, 'evo', 'stormeye'], [500, 'revive']], brinks: 2 }));
    return { early, brinks, woke, marks, night: { n: n.trace.length, first: n.trace[0], every: n.traceEvery, next: n.traceT },
      lbl: (d.querySelector('.lbl') || {}).textContent, pics: d.querySelectorAll('.cpics img').length, guard: d.querySelectorAll('rect.guard').length,
      ticks: [...d.querySelectorAll('.cticks span')].map(x => x.textContent).join(' '), line: !!d.querySelector('path.hpl'),
      short: courseChart({ t: 20, trace: [[5, 100], [10, 100], [15, 100]], marks: [], brinks: 0 }) };
  });
  check('Ход забега: худшее здоровье каждых 5 секунд, «на волоске», стражи и эволюции отмечены, график в итогах',
    course.early === '[[5,20],[10,80]]' && course.brinks === 1 && course.woke === 'golem' && course.marks === 'boss:golem down evo:stormeye'
    && course.night.n === 120 && course.night.first.join() === '10,40' && course.night.every === 10 && course.night.next === 1210
    && course.lbl === 'Ход забега · на волоске 2 раза' && course.pics === 3 && course.guard === 1 && course.ticks === '0 3:00 6:00 10:10' && course.line && course.short === '',
    JSON.stringify(course));
  // Ветряной оберег: a ring of wind blows away a foe's shot in flight (a ground patch stays), strikes and pushes each foe
  // in reach once; Око бури: the shot it blows away flies back and strikes a foe (own states, off screen)
  const windWard = await game(() => {
    const S = window.__sr, run = evo => {
      const g = createGame(4, {}), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.weapons.length = 0;
      for (let l = 1; l <= (evo ? 7 : 1); l++) S.applyUpgrade(g, { kind: 'weapon', id: 'gust', level: l });
      if (evo) S.applyUpgrade(g, { kind: 'evolve', id: 'stormeye', from: 'gust' });
      g.stats.crit = -1; g.stats.might = 1;
      const foe = (dx, dy) => { const e = S.spawnEnemy(g, 'troll', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; return e; };
      const near = foe(20, 0), far = foe(-100, 0), x0 = near.x;
      g.hazards.push({ x: h.x, y: h.y - 30, vx: 0, vy: 30, r: 3, dmg: 5, t: 0, life: 4, dead: false, by: 'shaman' });   // a shot coming at him
      g.hazards.push({ kind: 'frost', x: h.x + 10, y: h.y + 10, vx: 0, vy: 0, r: 10, dmg: 0, t: 0, life: 4, dead: false, slow: 0.5 });   // an ice slick
      let gusts = 0;
      for (let i = 0; i < 90; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); gusts += g.events.filter(v => v === 'gust').length; g.events.length = 0; }
      return { id: g.weapons[0].id, gusts, blown: g.blown, hurt: Math.round(h.maxHp - h.hp), near: Math.round(near.maxHp - near.hp), pushed: Math.round(near.x - x0),
        far: Math.round(far.maxHp - far.hp), patch: g.hazards.some(z => z.kind === 'frost' && !z.dead) };
    };
    return { a: run(false), b: run(true), icon: window.__sr.renderer.iconURL('iGust').length + window.__sr.renderer.iconURL('iStormEye').length };
  });
  check('Ветряной оберег: кольцо ветра сдувает выстрел, ранит и отталкивает врага рядом; «Око бури» отбрасывает выстрел во врага',
    windWard.a.id === 'gust' && windWard.a.gusts === 1 && windWard.a.blown === 1 && windWard.a.hurt === 0 && windWard.a.near >= 15 && windWard.a.near <= 21 && windWard.a.pushed > 0 && windWard.a.far === 0 && windWard.a.patch
      && windWard.b.id === 'stormeye' && windWard.b.gusts === 1 && windWard.b.blown === 1 && windWard.b.near >= 80 && windWard.b.far === 0 && windWard.icon > 400,
    JSON.stringify(windWard));
  // Сумеречный омут: the pool opens on the thick of the crowd (not on a lone foe nearer the hero), draws the foes in it
  // together (a guardian stands fast), stings them and bursts as it closes; the Бездна opens two, and the crystals lying
  // in one fly to the hero as it closes (own states)
  const duskWell = await game(() => {
    const S = window.__sr, run = evo => {
      const g = createGame(4, {}), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.weapons.length = 0;
      for (let l = 1; l <= (evo ? 6 : 1); l++) S.applyUpgrade(g, { kind: 'weapon', id: 'well', level: l });
      if (evo) S.applyUpgrade(g, { kind: 'evolve', id: 'abyss', from: 'well' });
      g.stats.crit = -1; g.stats.might = 1;
      const foe = (type, dx, dy) => { const e = S.spawnEnemy(g, type, h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; return e; };
      const clump = [[56, 0], [68, 4], [60, 12], [64, -12], [74, -6], [52, 10]].map(([x, y]) => foe('skeleton', x, y));
      const lone = foe('skeleton', -30, 0), guard = foe('golem', 62, -2), gx = guard.x;
      const other = evo ? [[-60, 50], [-50, 60], [-66, 62]].map(([x, y]) => foe('skeleton', x, y)) : [];
      const spread = () => { const cx = clump.reduce((a, e) => a + e.x, 0) / clump.length, cy = clump.reduce((a, e) => a + e.y, 0) / clump.length;
        return Math.round(clump.reduce((a, e) => a + Math.hypot(e.x - cx, e.y - cy), 0) / clump.length); };
      g.gems.push({ x: h.x + 60, y: h.y + 20, v: 1 });
      const s0 = spread(), w = g.weapons[0];
      w.cd = 0;
      S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.events.length = 0;
      const at = w.wells.map(p => [Math.round(p.x - h.x), Math.round(p.y - h.y)]), n = w.wells.length;
      let opens = 0, bursts = 0, s1 = null;
      for (let i = 0; i < 186; i++) {   // 3.1 s: past the burst (2.6 s, the Бездна's 3 s), before the next pool (3.4 s)
        if (i === 60 * 2) s1 = spread();
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        opens += g.events.filter(v => v === 'wellopen').length; bursts += g.events.filter(v => v === 'wellburst').length; g.events.length = 0;
      }
      const lost = e => Math.round(e.maxHp - e.hp);
      return { id: w.id, n, at, opens, bursts, s0, s1, clump: clump.map(lost), lone: lost(lone), guard: lost(guard), moved: Math.round(Math.abs(guard.x - gx)),
        other: other.map(lost), gem: !!g.gems[0].mag, sent: g.abyssGems, opened: g.wellsOpened };
    };
    const st = window.__sr.game.stats, am = st.amount; st.amount = 0;   // the card adds the live hero's extra count (a Колчан taken in the run)
    const card = weaponLine({ kind: 'weapon', id: 'well', level: 5 }); st.amount = am;
    return { a: run(false), b: run(true), card: card && card.html.replace(/<[^>]+>/g, ''),
      icon: window.__sr.renderer.iconURL('iWell').length + window.__sr.renderer.iconURL('iAbyss').length };
  });
  check('Сумеречный омут: открывается в гуще врагов, стягивает их, жалит и взрывается; страж стоит; «Бездна»: два омута, кристаллы летят к герою',
    duskWell.a.id === 'well' && duskWell.a.n === 1 && duskWell.a.at[0][0] > 45 && duskWell.a.opens === 0 && duskWell.a.bursts === 1 && duskWell.a.s1 < duskWell.a.s0 - 3
      && duskWell.a.clump.every(v => v >= 45 && v <= 80) && duskWell.a.lone === 0 && duskWell.a.guard >= 25 && duskWell.a.moved === 0 && !duskWell.a.gem && duskWell.a.opened === 1
      && duskWell.b.id === 'abyss' && duskWell.b.n === 2 && duskWell.b.bursts === 2 && duskWell.b.clump.every(v => v >= 120) && duskWell.b.other.every(v => v >= 120) && duskWell.b.gem && duskWell.b.sent >= 1
      && duskWell.card === 'Омуты 1 → 2' && duskWell.icon > 400,
    JSON.stringify(duskWell));
  // Цепной кистень: the ball runs round a still hero on its chain and strikes each foe in its sweep, none beyond it; on the
  // run it flies faster over the ground on one side than on the other, and strikes by that; three balls share the circle;
  // «Цепь возмездия»: a wound sets its balls raging for 3 s on a longer chain, then they settle back (own states)
  const flailT = await game(() => {
    const S = window.__sr, setup = (lv, evo) => {
      const g = createGame(4, { god: true }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.weapons.length = 0;
      for (let l = 1; l <= lv; l++) S.applyUpgrade(g, { kind: 'weapon', id: 'flail', level: l });
      if (evo) S.applyUpgrade(g, { kind: 'evolve', id: 'chainwrath', from: 'flail' });
      g.stats.crit = -1;
      return g;
    };
    const foe = (g, dx, dy) => { const h = g.hero, e = S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; return e; };
    const lost = e => Math.round(e.maxHp - e.hp), dist = (g, b) => Math.round(Math.hypot(b.x - g.hero.x, b.y - g.hero.y));
    // a still hero: six foes on the ball's circle, one far out
    const a = setup(1), ring = [0, 1, 2, 3, 4, 5].map(i => foe(a, Math.cos(i * 1.047) * 32, Math.sin(i * 1.047) * 32)), far = foe(a, 70, 0);
    let swish = 0, fs = [];
    for (let i = 0; i < 120; i++) { S.stepGame(a, 1 / 60, { x: 0, y: 0 }); swish += a.events.filter(v => v === 'flailswish').length; a.events.length = 0; fs.push(a.weapons[0].balls[0].f); }
    const still = { ring: ring.map(lost), far: lost(far), hits: a.flailHits, len: dist(a, a.weapons[0].balls[0]), swish, f: [Math.min(...fs), Math.max(...fs)].map(v => +v.toFixed(2)) };
    // on the run: the ball's speed over the ground swings between its slow side and its fast side
    const b = setup(1); fs = [];
    for (let i = 0; i < 240; i++) { S.stepGame(b, 1 / 60, { x: 1, y: 0 }); if (i >= 60) fs.push(b.weapons[0].balls[0].f); }
    const run = { lo: +Math.min(...fs).toFixed(2), hi: +Math.max(...fs).toFixed(2), len: Math.max(...[dist(b, b.weapons[0].balls[0])]) };
    // three balls at level 6 share the circle
    const c = setup(6);
    for (let i = 0; i < 180; i++) S.stepGame(c, 1 / 60, { x: 0, y: 0 });
    const ang = c.weapons[0].balls.map(q => Math.atan2(q.y - c.hero.y, q.x - c.hero.x)).sort((x, y) => x - y);
    const gaps = ang.map((v, i) => Math.round(((i ? v - ang[i - 1] : v - ang[ang.length - 1] + Math.PI * 2)) * 180 / Math.PI));
    // Цепь возмездия: hurt once, it rages, the chain lengthens, then settles
    const d = setup(6, true), w = d.weapons[0];
    for (let i = 0; i < 60; i++) S.stepGame(d, 1 / 60, { x: 0, y: 0 });
    const calm = dist(d, w.balls[0]); d.events.length = 0;
    hurtHero(d, 10, 'skeleton');
    let rages = 0, mid = 0;
    for (let i = 0; i < 60; i++) { S.stepGame(d, 1 / 60, { x: 0, y: 0 }); rages += d.events.filter(v => v === 'flailrage').length; d.events.length = 0; }
    mid = dist(d, w.balls[0]); const rage1 = +w.rage.toFixed(1);
    for (let i = 0; i < 180; i++) S.stepGame(d, 1 / 60, { x: 0, y: 0 });
    const evo = { id: w.id, n: w.balls.length, calm, mid, rage1, rages, after: dist(d, w.balls[0]), rage2: w.rage };
    const st = S.game.stats, am = st.amount; st.amount = 0;   // the card adds the live hero's extra count
    const card = [3, 4].map(L => weaponLine({ kind: 'weapon', id: 'flail', level: L }).html.replace(/<[^>]+>/g, '')); st.amount = am;
    return { still, run, gaps, evo, card, icon: S.renderer.iconURL('iFlail').length + S.renderer.iconURL('iChainWrath').length };
  });
  check('Цепной кистень: шар на цепи кружит и сшибает всех на круге, дальнего не задевает; на бегу бьёт сильнее с одной стороны; три шара делят круг; «Цепь возмездия» после раны 3 секунды в ярости на длинной цепи',
    flailT.still.ring.every(v => v >= 20 && v <= 60) && flailT.still.far === 0 && flailT.still.len === 32 && flailT.still.swish === 1 && flailT.still.f[0] > 0.9 && flailT.still.f[1] < 1.1
      && flailT.run.lo <= 0.75 && flailT.run.hi >= 1.25 && flailT.run.len <= 32
      && flailT.gaps.every(v => v >= 105 && v <= 135)
      && flailT.evo.id === 'chainwrath' && flailT.evo.n === 3 && flailT.evo.calm === 46 && flailT.evo.rages === 1 && flailT.evo.rage1 === 2 && flailT.evo.mid >= 54 && flailT.evo.mid <= 59 && flailT.evo.after === 46 && flailT.evo.rage2 === 0
      && flailT.card[0] === 'Цепь 32 → 38' && flailT.card[1] === 'Шары 1 → 2' && flailT.icon > 400,
    JSON.stringify(flailT));
  // Жадная лоза: a shoot grows out to the near foe (not the far one), holds it (slowed) and drinks: each sip wounds it and
  // heals the hero; torn farther than `snap` it lets go and grows again only after its rest; the hunter's quarry is
  // taken first; three shoots drink harder but heal no faster than the cup; «Ненасытный вьюн»: five shoots, their sips
  // grow, and from a fallen foe they leap straight on (own states)
  const vineT = await game(() => {
    const S = window.__sr, setup = (lv, evo) => {
      const g = createGame(4, {})   // no god: it would fill the hero's health every step;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.weapons.length = 0;
      for (let l = 1; l <= lv; l++) S.applyUpgrade(g, { kind: 'weapon', id: 'vine', level: l });
      if (evo) S.applyUpgrade(g, { kind: 'evolve', id: 'gorge', from: 'vine' });
      g.stats.crit = -1; g.stats.regen = 0;
      return g;
    };
    const foe = (g, dx, dy, hp = 1e5) => { const h = g.hero, e = S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = hp; return e; };
    const lost = e => Math.round(e.maxHp - e.hp), run = (g, sec, fn) => { for (let i = 0; i < sec * 60; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (fn) fn(g.events); g.events.length = 0; } };
    // one shoot, a near foe and a far one, the hero at half health
    const a = setup(1), near = foe(a, 40, 0), far = foe(a, 0, 100);
    a.hero.hp = 50; let latch = 0, snapE = 0;
    run(a, 3, ev => { latch += ev.filter(v => v === 'vinelatch').length; });
    const w = a.weapons[0], v = w.vines[0];
    const hold = { on: v.id === near.id, near: lost(near), far: lost(far), sips: a.vineSips, healed: +a.vineHealed.toFixed(2), hp: +a.hero.hp.toFixed(2), slow: near.slowT > 0 && near.slowBy, latch };
    // it tears free: carried off past its reach it lets go, and grows back to a new foe only after its rest
    near.x = a.hero.x + 120;
    run(a, 0.05, ev => { snapE += ev.filter(q => q === 'vinesnap').length; });
    const torn = { free: v.id === 0, snapE, fall: v.fall > 0 };
    const next = foe(a, -30, 0);
    let t0 = a.t, got = -1;
    for (let i = 0; i < 120 && got < 0; i++) { S.stepGame(a, 1 / 60, { x: 0, y: 0 }); a.events.length = 0; if (v.id === next.id && v.k >= 1) got = +(a.t - t0).toFixed(2); }
    torn.regrow = got;
    // Знак ловчего's quarry is taken first, though another foe stands nearer
    const b = setup(1), n1 = foe(b, 20, 0), q = foe(b, -55, 0); q.marked = true;
    run(b, 0.5);
    const quarry = b.weapons[0].vines[0].id === q.id && n1.id !== q.id;
    // three shoots on three foes at level 6 drink at 2.25 health a second between them; the cup lets out 1.5
    const c = setup(6); [[30, 0], [-30, 0], [0, 30]].forEach(([x, y]) => foe(c, x, y));
    c.hero.hp = 20; run(c, 10);
    const cup = { n: c.weapons[0].vines.filter(x => x.id).length, healed: +c.vineHealed.toFixed(2), sips: c.vineSips };
    // Ненасытный вьюн: five shoots all on the one foe there is; the later sips run harder; it falls and they leap on
    const d = setup(6, true), big = foe(d, 35, 0);
    run(d, 1); const d1 = d.dmgBy.gorge || 0; run(d, 3); const d2 = d.dmgBy.gorge || 0; run(d, 1); const d3 = d.dmgBy.gorge || 0;
    const gw = d.weapons[0], on = gw.vines.filter(x => x.id === big.id).length, other = foe(d, -40, 10);
    big.hp = 1; let leap = -1; t0 = d.t;
    for (let i = 0; i < 60 && leap < 0; i++) { S.stepGame(d, 1 / 60, { x: 0, y: 0 }); d.events.length = 0; if (big.dead && gw.vines.every(x => x.id === other.id && x.k >= 1)) leap = +(d.t - t0).toFixed(2); }
    const gorge = { id: gw.id, n: gw.vines.length, on, early: Math.round(d1), late: Math.round(d3 - d2), leap };
    const st = S.game.stats, am = st.amount; st.amount = 0;   // the card adds the live hero's extra count
    const card = [2, 3, 4, 6].map(L => weaponLine({ kind: 'weapon', id: 'vine', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')); st.amount = am;
    return { hold, torn, quarry, cup, gorge, card, icon: S.renderer.iconURL('iVine').length + S.renderer.iconURL('iGorge').length };
  });
  check('Жадная лоза: побег держит ближнего врага и пьёт его, леча героя; дальний цел; оторванный отрастает после отдыха; метка ловчего первой; лечение не быстрее чаши; «Ненасытный вьюн» пьёт всё сильнее и перескакивает с павшего',
    vineT.hold.on && vineT.hold.sips === 6 && vineT.hold.near >= 35 && vineT.hold.near <= 50 && vineT.hold.far === 0 && vineT.hold.healed === 1.2 && vineT.hold.hp === 51.2
      && vineT.hold.slow === 'vine' && vineT.hold.latch === 1
      && vineT.torn.free && vineT.torn.snapE === 1 && vineT.torn.fall && vineT.torn.regrow >= 0.75 && vineT.torn.regrow <= 0.9
      && vineT.quarry && vineT.cup.n === 3 && vineT.cup.healed >= 14 && vineT.cup.healed <= 16.6
      && vineT.gorge.id === 'gorge' && vineT.gorge.n === 5 && vineT.gorge.on === 5 && vineT.gorge.late >= vineT.gorge.early * 1.6 && vineT.gorge.leap > 0 && vineT.gorge.leap <= 0.2
      && vineT.card.join('|') === 'Побеги 1 → 2|Урон 7 → 10 · Лечит за глоток 0,2 → 0,3|+Дальность 70 → 90|Урон 10 → 15 · Пьёт раз в 0,5 → 0,4 с' && vineT.icon > 400,
    JSON.stringify(vineT));
  // Зеркальный диск: flung at the foe, it cuts it on the way out and again on every pass back; it glances off the frame
  // inside the view (deeper under the bar at the top), each glance faster by an eighth of its first speed, and fades
  // after its life; three discs fan out at the last level; «Перламутровое зерцало»: four discs, and a foe's shot one
  // flies through goes back as a pearl (the plain disc lets it by) (own states)
  const discT = await game(() => {
    const S = window.__sr, setup = (lv, evo) => {
      const g = createGame(4, {});
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.weapons.length = 0; g.view = { w: 220, h: 400 };
      for (let l = 1; l <= lv; l++) S.applyUpgrade(g, { kind: 'weapon', id: 'disc', level: l });
      if (evo) S.applyUpgrade(g, { kind: 'evolve', id: 'pearlmirror', from: 'disc' });
      g.stats.crit = -1;
      return g;
    };
    const foe = (g, dx, dy) => { const h = g.hero, e = S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; e.px = e.x; e.py = e.y; return e; };
    const run = (g, sec, fn) => { for (let i = 0; i < sec * 60; i++) { for (const e of g.enemies) if (e.px !== undefined) { e.x = e.px; e.y = e.py; e.kbx = e.kby = 0; }
      S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (fn) fn(g); g.events.length = 0; } };
    // one disc at a foe to the right: out, back and out again
    const a = setup(1), h = a.hero, e = foe(a, 60, 0), gl = [], hits = [];
    let hp = e.hp, born = null, gone = null, disc = null;
    run(a, 6, g => {
      const d = g.projectiles.find(p => p.kind === 'disc');
      if (d && born === null) { born = g.t; disc = d; g.weapons[0].cd = 99; }   // just the one
      if (!d && born !== null && gone === null) gone = +(g.t - born).toFixed(2);
      if (e.hp < hp) { hits.push(+(g.t - born).toFixed(2)); hp = e.hp; }
      if (g.events.includes('discglance')) gl.push({ at: +(g.t - born).toFixed(2), x: Math.round(disc.x - h.x), sp: Math.round(Math.hypot(disc.vx, disc.vy)) });
    });
    const fx = a.fx.some(f => f.type === 'discglint') || a.discGlances > 0;
    // straight up and straight down: the frame is deeper at the top
    const edge = dy => { const b = setup(1), f = foe(b, 0, dy); let y = null; run(b, 2, g => { const d = g.projectiles.find(p => p.kind === 'disc'); if (y === null && d && g.events.includes('discglance')) y = Math.round(d.y - g.hero.y); }); return y; };
    // the last level: three discs fanned, bigger, longer
    const c = setup(6); foe(c, 60, 0); run(c, 0.4);
    const ds = c.projectiles.filter(p => p.kind === 'disc');
    const fan = { n: ds.length, r: +ds[0].r.toFixed(2), life: +ds[0].maxLife.toFixed(2), dmg: ds[0].dmg, spread: +(Math.atan2(ds[2].vy, ds[2].vx) - Math.atan2(ds[0].vy, ds[0].vx)).toFixed(2) };
    // a foe's arrow in the disc's way: the evolution turns it back as a pearl, the plain disc lets it by
    const shot = evo => {
      const g = setup(evo ? 6 : 1, evo); foe(g, 90, 0); run(g, 0.4);
      const d = g.projectiles.find(p => p.kind === 'disc');
      g.hazards.push({ x: d.x + 20, y: d.y, vx: -60, vy: 0, r: 2.5, dmg: 5, t: 0.5, life: 3, dead: false, arrow: true, by: 'archer' });
      let glance = 0, pearl = null; run(g, 0.3, q => { glance += q.events.filter(v => v === 'glance').length; pearl = pearl || q.projectiles.find(p => p.kind === 'gale' && p.pearl); });
      return { n: g.projectiles.filter(p => p.kind === 'disc').length, pearls: g.discPearls, glance, src: pearl ? pearl.src : null, dmg: pearl ? pearl.dmg : 0, left: g.hazards.filter(z => !z.dead && z.arrow).length };
    };
    const st = window.__sr.game.stats, am = st.amount; st.amount = 0;   // the card adds the live hero's extra count (it read the test game's, and failed when the run had taken a mirror)
    const card = [2, 3, 4, 6].map(L => weaponLine({ kind: 'weapon', id: 'disc', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')); st.amount = am;
    return { gl, hits, gone, fx, up: edge(-150), down: edge(150), fan, plain: shot(false), evo: shot(true), card,
      icon: S.renderer.iconURL('iDisc').length + S.renderer.iconURL('iPearlDisc').length };
  });
  check('Зеркальный диск: отскакивает от краёв экрана, с каждым отскоком быстрее, режет врага на каждом пролёте; Перламутровое зерцало отбивает выстрелы',
    discT.gl.length === 3 && discT.gl[0].x >= 102 && discT.gl[0].x <= 106 && discT.gl[1].x <= -102 && discT.gl[1].x >= -106
      && discT.gl.map(q => q.sp).join() === '168,186,204' && discT.hits.length === 4 && discT.gone === 4 && discT.fx
      && discT.up <= -178 && discT.up >= -183 && discT.down >= 192 && discT.down <= 197
      && discT.fan.n === 3 && discT.fan.r === 7.8 && discT.fan.life === 5.5 && discT.fan.dmg === 22 && discT.fan.spread === 1
      && discT.plain.n === 1 && discT.plain.pearls === 0 && discT.plain.glance === 0 && discT.plain.left === 1
      && discT.evo.n === 4 && discT.evo.pearls === 1 && discT.evo.glance === 1 && discT.evo.src === 'pearlmirror' && discT.evo.dmg === 30 && discT.evo.left === 0
      && discT.card.join('|') === 'Диски 1 → 2|Урон 10 → 15|Летает 4 → 5,5 с|Урон 15 → 22 · Размер ×1 → ×1,3' && discT.icon > 400,
    JSON.stringify(discT));
  // Пчелиный рой: three bees; one darts at a foe 40 out, stings it for 12 and flies back, the next goes when the foe is
  // free (two never on one); with a second foe beside the first, one flight stings both; a foe past the range is let be;
  // the last level: five bees, 24 a sting, 95 out; «Гнев улья»: seven, a sting leaps on to two more foes beside, and a
  // wound sends every bee on the ring out at once
  const beeT = await game(() => {
    const S = window.__sr, setup = (lv, evo) => {
      const g = createGame(4, {});
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.weapons.length = 0; g.rng = () => 0.5;
      for (let l = 1; l <= lv; l++) S.applyUpgrade(g, { kind: 'weapon', id: 'bees', level: l });
      if (evo) S.applyUpgrade(g, { kind: 'evolve', id: 'hiverage', from: 'bees' });
      g.stats.crit = -1; g.hero.hp = g.hero.maxHp = 1e4;
      return g;
    };
    const foe = (g, dx, dy) => { const h = g.hero, e = S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; e.px = e.x; e.py = e.y; return e; };
    const run = (g, sec, fn) => { for (let i = 0; i < sec * 60; i++) { for (const e of g.enemies) if (e.px !== undefined) { e.x = e.px; e.y = e.py; e.kbx = e.kby = 0; }
      S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (fn) fn(g); g.events.length = 0; } };
    const a = setup(1), e = foe(a, 40, 0), ev = [], dm = []; let hp = e.hp, most = 0;
    run(a, 3, g => {
      for (const k of g.events) if (k === 'beego' || k === 'bsting') ev.push(k);
      if (e.hp < hp) { dm.push(+(hp - e.hp).toFixed(1)); hp = e.hp; }
      most = Math.max(most, g.weapons[0].motes.filter(m => m.st === 'go').length);
    });
    const two = setup(1); foe(two, 40, 0); foe(two, 56, 6); let first = null; run(two, 1, g => { if (first === null && g.weapons[0].motes[0].st === 'back') first = g.beeStings; });
    const far = setup(1); foe(far, 75, 0); run(far, 3);
    const c = setup(6); foe(c, 90, 0); run(c, 2);
    const d = setup(6, true); foe(d, 40, 0); foe(d, 52, 6); foe(d, 60, -8); run(d, 0.6);
    const z = setup(6, true); for (let i = 0; i < 6; i++) foe(z, 150 + i * 10, 0); run(z, 1);
    for (const f of z.enemies) { f.px = z.hero.x + 30 + (f.px - z.hero.x - 150); }   // all six come within reach
    for (const m of z.weapons[0].motes) m.cd = 5;
    hurtHero(z, 5, 'skeleton', z.hero.x + 5, z.hero.y);
    const hive = z.events.includes('hiveup'); z.events.length = 0;
    let goes = 0; run(z, 0.05, g => { goes = Math.max(goes, g.weapons[0].motes.filter(m => m.st === 'go').length); });
    const st = window.__sr.game.stats, am = st.amount; st.amount = 0;
    const card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'bees', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')); st.amount = am;
    return { flits: ev.filter(k => k === 'beego').length, stings: a.beeStings, first, twoHops: two.beeHops, dm: [...new Set(dm)].join(), most, motes: a.weapons[0].motes.length, far: far.beeStings,
      lv6: { n: c.weapons[0].motes.length, dmg: c.weapons[0].st.dmg, stings: c.beeStings },
      evo: { n: d.weapons[0].motes.length, stings: d.beeStings, hops: d.beeHops }, hive, goes, card,
      icon: S.renderer.iconURL('iBees').length + S.renderer.iconURL('iHive').length };
  });
  check('Пчелиный рой: пчела жалит врага рядом и соседа и возвращается, дальнего не трогают; Гнев улья жалит троих и от раны бросается весь',
    beeT.motes === 3 && beeT.stings >= 7 && beeT.flits >= 7 && beeT.dm === '12' && beeT.most === 1 && beeT.far === 0 && beeT.first === 2 && beeT.twoHops >= 1
      && beeT.lv6.n === 5 && beeT.lv6.dmg === 24 && beeT.lv6.stings >= 2
      && beeT.evo.n === 7 && beeT.evo.stings >= 3 && beeT.evo.hops >= 2 && beeT.hive && beeT.goes === 6
      && beeT.card.join('|') === 'Пчёлы 3 → 4|Урон 12 → 17|Бросается раз в 0,6 → 0,4 с|Пчёлы 4 → 5|Урон 17 → 24 · Летает на 70 → 95' && beeT.icon > 400,
    JSON.stringify(beeT));
  // Серия: foes beaten less than 2 s apart are one streak; a pause ends it, and so does a wound; each mark flares once
  // (an event and «×100» over the hero) and counts again in the next streak; from 10 the HUD shows the count with a
  // line draining to the pause, warmer past each mark, and fades it out when it ends (red after a wound); the best of
  // the run goes to the chronicle entry for the records
  const strT = await game(() => {
    const S = window.__sr, K = S.CONFIG.streak, g = createGame(9, {}), h = g.hero, ev = [];
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.nextElite = 1e9; g.weapons.length = 0; h.hp = h.maxHp = 1e4;
    const grab = () => { for (const v of g.events) if (/^streak/.test(v)) ev.push(v + '@' + g.streak); g.events.length = 0; };
    const step = sec => { for (let i = 0; i < Math.round(sec * 60); i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); grab(); } };
    const kill = n => { for (let i = 0; i < n; i++) { S.killEnemy(g, S.spawnEnemy(g, 'skeleton', h.x + 90, h.y)); grab(); } };
    const out = {};
    kill(9); step(1); kill(1); out.ten = g.streak; step(K.gap + 0.1); out.gap = [g.streak, g.streaks, g.streakCut].join();
    kill(5); step(K.gap + 0.1); out.short = [g.streak, g.streaks].join();
    kill(250); out.marks = [g.streakMarks, g.streakBest, g.fx.filter(f => f.type === 'streak').map(f => f.n + ':' + f.tier).join(' ')].join('/');
    hurtHero(g, 5, 'skeleton'); grab(); out.cut = [g.streak, g.streaks, g.streakCut].join();
    kill(100); out.again = [g.streakMarks, g.streakBest].join();
    out.ev = ev.join(); out.rec = chronicleEntry(g, 'dead', 'd1', 0).st;
    // the HUD, on the live run
    const L = S.game, el = document.getElementById('streak'), keep = [L.streak, L.streakAt, L.streakCut];
    streakShown = 0; el.hidden = true; el.className = '';   // whatever the smoke run's own streak left there
    const look = () => [el.hidden ? 'hidden' : 'shown', document.getElementById('streakN').textContent, el.className || '-', Math.round(parseFloat(document.getElementById('streakFill').style.width) || 0)].join('/');
    L.streak = 9; L.streakAt = L.t; updateHud(); out.hud9 = look();
    L.streak = 37; L.streakAt = L.t - K.gap / 2; updateHud(); out.hud37 = look();
    L.streak = 120; L.streakAt = L.t; updateHud(); out.hud120 = look();
    L.streak = 0; L.streakCut = 'hurt'; updateHud(); out.hudCut = look();
    [L.streak, L.streakAt, L.streakCut] = keep;
    out.icon = S.renderer.iconURL('iStreak').length;
    return out;
  });
  check('Серия: победы без паузы в 2 с идут одной серией, пауза и рана её обрывают; вехи 100 и 250 вспыхивают; на экране счёт с 10, за вехой золотой, оборванная раной краснеет',
    strT.ten === 10 && strT.gap === '0,1,gap' && strT.short === '0,1' && strT.marks === '2/250/100:1 250:2' && strT.cut === '0,2,hurt'
      && strT.again === '3,250' && strT.ev === 'streakend@0,streakmark@100,streakmark@250,streakcut@0,streakmark@100' && strT.rec === 250
      && strT.hud9.startsWith('hidden/') && strT.hud37 === 'shown/37/-/50' && strT.hud120 === 'shown/120/t1/100' && strT.hudCut.startsWith('shown/120/t1 cut') && strT.icon > 300,
    JSON.stringify(strT));
  // Мельник: starts with the wind ward; its ring carries the crystals it passes over to him (one beyond it stays), and
  // the shot it blows away flies back at a foe. The same ward in the Странник's hands does neither (own states)
  const millerT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.stats.crit = -1; g.stats.magnet = 0.05;
      if (hero !== 'miller') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'gust', level: 1 }); }
      for (const dx of [20, 100]) { const e = S.spawnEnemy(g, 'troll', h.x + dx, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; }
      dropGem(g, h.x - 30, h.y, 1); dropGem(g, h.x - 90, h.y + 50, 1);
      g.hazards.push({ x: h.x, y: h.y - 30, vx: 0, vy: 30, r: 3, dmg: 5, t: 0, life: 4, dead: false, by: 'shaman' });
      let gales = 0;
      for (let i = 0; i < 40; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); gales = Math.max(gales, g.projectiles.filter(p => p.kind === 'gale').length); g.events.length = 0; }
      return { weapon: g.weapons.map(w => w.id).join(), gathered: g.gathered, mags: g.gems.map(gm => !!gm.mag).join(), left: g.gems.length, blown: g.blown, gales, hp: h.maxHp };
    };
    return { m: run('miller'), w: run('wanderer'), frames: S.renderer.sprite('miller', 5).width, alt: S.renderer.sprite('millerAlt', 0).width };
  });
  check('Мельник: с Ветряным оберегом, его ветер несёт к нему кристаллы, сдутый выстрел летит обратно во врага; у Странника того же нет',
    millerT.m.weapon === 'gust' && millerT.m.gathered === 1 && millerT.m.blown === 1 && millerT.m.gales === 1 && millerT.m.hp === 90
      && millerT.w.gathered === 0 && millerT.w.blown === 1 && millerT.w.gales === 0 && millerT.frames > 15 && millerT.alt > 15, JSON.stringify(millerT));
  // Перевозчица: starts with the Сумеречный омут; as it closes, she mends 0,5 for each foe it caught (3 at most) and the
  // foes it caught wade slowly; in the Странник's hands the same pool does neither (own states)
  const ferryT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.stats.crit = -1;
      if (hero !== 'ferry') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'well', level: 1 }); }
      const foes = (n, x0) => Array.from({ length: n }, (_, i) => { const e = S.spawnEnemy(g, 'skeleton', h.x + x0 + (i % 2) * 8, h.y + (i >> 1) * 8 - 8); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; return e; });
      const two = foes(2, 50);
      h.hp = 40;
      const w = g.weapons[0]; w.cd = 0;
      for (let i = 0; i < 160; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.events.length = 0; }   // 2.67 s: just past the burst
      const r = { weapon: g.weapons.map(x => x.id).join(), maxHp: h.maxHp, healed: +g.wellHealed.toFixed(2), slow: two.map(e => e.slowBy === 'dusk' ? +e.slowT.toFixed(1) : 0) };
      const six = foes(6, -60); w.cd = 0; w.wells.length = 0;
      for (let i = 0; i < 160; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.events.length = 0; }
      r.healed6 = +(g.wellHealed - r.healed).toFixed(2);
      return r;
    };
    return { f: run('ferry'), w: run('wanderer'), frames: S.renderer.sprite('ferry', 5).width, alt: S.renderer.sprite('ferryAlt', 0).width };
  });
  check('Перевозчица: с Сумеречным омутом, его взрыв лечит её (0,5 за врага, до 3), задетые враги вязнут; у Странника того же нет',
    ferryT.f.weapon === 'well' && ferryT.f.maxHp === 80 && ferryT.f.healed === 1 && ferryT.f.slow.every(v => v > 0.6 && v <= 0.8) && ferryT.f.healed6 === 3
      && ferryT.w.healed === 0 && ferryT.w.slow.every(v => v === 0) && ferryT.w.healed6 === 0 && ferryT.frames > 15 && ferryT.alt > 15, JSON.stringify(ferryT));
  // Кочевница: starts with the Цепной кистень on a chain 6 longer; on the run what speed adds to its blow counts twice
  // (the slow side no softer); the Странник's flail swings as before (own states)
  const nomadT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero, god: true }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.stats.crit = -1;
      if (hero !== 'nomad') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'flail', level: 1 }); }
      const fs = [];
      for (let i = 0; i < 240; i++) { S.stepGame(g, 1 / 60, { x: 1, y: 0 }); if (i >= 60) fs.push(g.weapons[0].balls[0].f); }
      for (let i = 0; i < 120; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const b = g.weapons[0].balls[0];
      return { weapon: g.weapons.map(x => x.id).join(), maxHp: h.maxHp, len: Math.round(Math.hypot(b.x - h.x, b.y - h.y)), lo: +Math.min(...fs).toFixed(2), hi: +Math.max(...fs).toFixed(2) };
    };
    return { n: run('nomad'), w: run('wanderer'), frames: S.renderer.sprite('nomad', 5).width, alt: S.renderer.sprite('nomadAlt', 0).width, card: S.HEROES.nomad.perks.length };
  });
  check('Кочевница: с Цепным кистенем на цепи длиннее на 6, на бегу прибавка к удару вдвое; у Странника кистень как был',
    nomadT.n.weapon === 'flail' && nomadT.n.maxHp === 85 && nomadT.n.len === 38 && nomadT.n.hi >= 1.5 && nomadT.n.lo >= 0.6 && nomadT.n.lo < 0.9
      && nomadT.w.weapon === 'flail' && nomadT.w.len === 32 && nomadT.w.hi < 1.5 && nomadT.frames > 15 && nomadT.alt > 15 && nomadT.card === 3, JSON.stringify(nomadT));
  // Травница: starts with Жадная лоза; her sips heal half as much again (6 sips in 3 s: 1.8, the wanderer's 1.2), and from
  // a fallen foe her shoot leaps straight on to the next (the wanderer's rests 0.6 s first) (own states)
  const herbT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero }), h = g.hero;   // no god: it would refill the health every step
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.stats.crit = -1; g.stats.regen = 0;
      if (hero !== 'herbalist') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'vine', level: 1 }); }
      const foe = (dx, hp) => { const e = S.spawnEnemy(g, 'skeleton', h.x + dx, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = hp; return e; };
      const a = foe(40, 1e5); h.hp = 50;
      for (let i = 0; i < 180; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const healed = +(h.hp - 50).toFixed(2), v = g.weapons[0].vines[0], held = v.id === a.id;
      const next = foe(-30, 1e5); a.hp = 1;
      let leap = -1, t0 = -1;   // from the sip that fells it
      for (let i = 0; i < 120 && leap < 0; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (a.dead && t0 < 0) t0 = g.t; if (t0 >= 0 && v.id === next.id && v.k >= 1) leap = +(g.t - t0).toFixed(2); }
      return { weapon: g.weapons.map(x => x.id).join(), maxHp: h.maxHp, healed, held, leap };
    };
    return { h: run('herbalist'), w: run('wanderer'), frames: S.renderer.sprite('herbalist', 5).width, alt: S.renderer.sprite('herbalistAlt', 0).width, card: S.HEROES.herbalist.perks.length };
  });
  check('Травница: с Жадной лозой, глоток лечит в полтора раза сильнее, с павшего побег сразу перекидывается; у Странника лоза как была',
    herbT.h.weapon === 'vine' && herbT.h.maxHp === 85 && herbT.h.held && herbT.h.healed === 1.8 && herbT.h.leap > 0 && herbT.h.leap <= 0.25
      && herbT.w.weapon === 'vine' && herbT.w.held && herbT.w.healed === 1.2 && herbT.w.leap >= 0.75 && herbT.w.leap <= 0.95 && herbT.frames > 15 && herbT.alt > 15 && herbT.card === 3, JSON.stringify(herbT));
  // Вестница: starts with Ветряной оберег and 15 less health; two dashes back to back (the wanderer's second waits), the
  // dash cuts a foe on its way (18 before its hide); with Ветер в сапогах she holds three, the two in store come back one by one (own states)
  const heraldT = await game(() => {
    const S = window.__sr, run = (hero, meta) => {
      const g = createGame(4, { hero, meta: meta || {} }), h = g.hero, ev = [];
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.stats.crit = -1; g.weapons.length = 0;
      const e = S.spawnEnemy(g, 'skeleton', h.x + 22, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5;
      const step = (n, inp) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^dash/.test(v))); } };
      step(1, { x: 1, y: 0, dash: true }); step(20); const cut = Math.round(1e5 - e.hp);
      for (let k = 0; k < 3; k++) { step(1, { x: 0, y: 1, dash: true }); step(20); }
      step(60 * 13);
      return { maxHp: h.maxHp, cut, ev: ev.join(), spare: g.dashSpare };
    };
    const g0 = createGame(4, { hero: 'herald' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp + '/' + g0.dashSpare, h: run('herald'), w: run('wanderer'), hb: run('herald', { boots: 1 }),
      frames: S.renderer.sprite('herald', 5).width, alt: S.renderer.sprite('heraldAlt', 0).width, card: S.HEROES.herald.perks.length };
  });
  check('Вестница: с Ветряным оберегом, два рывка подряд, рывок рассекает врага; у Странника второй ждёт; с Ветром в сапогах три, запасные копятся по одному',
    heraldT.start === 'gust/85/1' && heraldT.h.cut >= 15 && heraldT.h.cut <= 18 && heraldT.h.ev === 'dash,dash2,dashback' && heraldT.h.spare === 1
      && heraldT.w.cut === 0 && heraldT.w.ev === 'dash' && heraldT.hb.ev === 'dash,dash2,dash2,dashback,dashback' && heraldT.hb.spare === 2
      && heraldT.frames > 15 && heraldT.alt > 15 && heraldT.card === 3, JSON.stringify(heraldT));
  // Скоморох: starts with Зеркальный диск and 15 less health; his disc flies a second longer and each glance off an edge
  // adds 15% of its damage (10 → 11.5 → 13 → …); the wanderer's disc with the same throw keeps 10 (own states)
  const jesterT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.stats.crit = -1;
      if (hero !== 'jester') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'disc', level: 1 }); }
      const e = S.spawnEnemy(g, 'skeleton', h.x + 70, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5;
      let d = null; const dmg = [];
      for (let i = 0; i < 60 * 7 && !(d && d.life <= 0); i++) {
        g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        if (!d) { d = g.projectiles.find(p => p.kind === 'disc') || null; if (d) { g.weapons[0].cd = 99; dmg.push(d.dmg); } }
        if (d && g.events.includes('discglance')) dmg.push(+d.dmg.toFixed(2));
      }
      return { life: d && d.maxLife, dmg: dmg.slice(0, 4).join(), glances: d && d.glances };
    };
    const g0 = createGame(4, { hero: 'jester' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, j: run('jester'), w: run('wanderer'),
      frames: S.renderer.sprite('jester', 5).width, alt: S.renderer.sprite('jesterAlt', 0).width, card: S.HEROES.jester.perks.length };
  });
  check('Скоморох: с Зеркальным диском, диск летает на секунду дольше, каждый отскок +15% к его урону; у Странника диск как был',
    jesterT.start === 'disc/85' && jesterT.j.life === 5 && jesterT.j.dmg === '10,11.5,13,14.5' && jesterT.j.glances >= 4
      && jesterT.w.life === 4 && jesterT.w.dmg === '10,10,10,10' && jesterT.frames > 15 && jesterT.alt > 15 && jesterT.card === 3, JSON.stringify(jesterT));
  // Пасечница: starts with Рой пчёл and 15 less health; her swarm has a bee more and each bee, having stung, flies on to
  // sting one foe more than the wanderer's bees do with the same weapon level (own states)
  const beeHeroT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.stats.crit = -1;
      if (hero !== 'beekeeper') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'bees', level: 1 }); }
      for (let i = 0; i < 8; i++) { const e = S.spawnEnemy(g, 'skeleton', h.x + 30 + (i % 4) * 9, h.y - 14 + Math.floor(i / 4) * 12); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e6; }
      let hop = 0;
      for (let i = 0; i < 60 * 6; i++) {
        g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        for (const m of g.weapons[0].motes || []) if (m.st === 'go') hop = Math.max(hop, m.hops || 0);
      }
      return { bees: (g.weapons[0].motes || []).length, hop, stings: g.beeStings, hops: g.beeHops };
    };
    const g0 = createGame(4, { hero: 'beekeeper' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, b: run('beekeeper'), w: run('wanderer'),
      frames: S.renderer.sprite('beekeeper', 5).width, alt: S.renderer.sprite('beekeeperAlt', 0).width, card: S.HEROES.beekeeper.perks.length };
  });
  check('Пасечница: с Роем пчёл, в рое на пчелу больше, ужалив, пчела летит жалить ещё одного врага; у Странника рой как был',
    beeHeroT.start === 'bees/85' && beeHeroT.b.bees === beeHeroT.w.bees + 1 && beeHeroT.b.hop === beeHeroT.w.hop + 1
      && beeHeroT.b.stings > beeHeroT.w.stings && beeHeroT.b.hops > beeHeroT.w.hops
      && beeHeroT.frames > 15 && beeHeroT.alt > 15 && beeHeroT.card === 3, JSON.stringify(beeHeroT));
  // Грибник: starts with Гриб-пылевик and 15 less health; his clouds reach 20% further (a foe at 100 is poisoned, out of
  // the wanderer's reach at 90) and the poison on a foe builds two layers deeper (5, not 3) with the same weapon level (own states)
  const foragerT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.stats.crit = -1;
      if (hero !== 'forager') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'spores', level: 1 }); }
      const pin = (x, y) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e6; return e; };
      const foes = [0, 1, 2].map(i => pin(h.x + 30, h.y - 10 + i * 10)), far = pin(h.x + 100, h.y);
      let r = 0, deep = 0;
      for (let i = 0; i < 60 * 8; i++) {
        g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        for (const f of g.fx) if (f.type === 'spores') r = Math.max(r, f.r);
        deep = Math.max(deep, ...foes.map(e => e.psn || 0));
      }
      return { r: Math.round(r), deep, far: far.psn || 0, area: g.stats.area };
    };
    const g0 = createGame(4, { hero: 'forager' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, f: run('forager'), w: run('wanderer'),
      frames: S.renderer.sprite('forager', 5).width, alt: S.renderer.sprite('foragerAlt', 0).width, card: S.HEROES.forager.perks.length };
  });
  check('Грибник: с Грибом-пылевиком, облако спор на 20% дальше, яд копится на 2 слоя глубже; у Странника гриб как был',
    foragerT.start === 'spores/85' && foragerT.f.r === 108 && foragerT.w.r === 90 && foragerT.f.deep === 5 && foragerT.w.deep === 3
      && foragerT.f.far > 0 && foragerT.w.far === 0 && foragerT.frames > 15 && foragerT.alt > 15 && foragerT.card === 3, JSON.stringify(foragerT));
  // Провожатая: starts with Фонарь душ and 15 less health; her lantern holds two souls more (6 at the first level, not 4)
  // and each flame goes through one foe more (2, not 1); the wanderer with the same lantern as it was (own states)
  const guideT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.stats.crit = -1;
      if (hero !== 'guide') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'souls', level: 1 }); }
      const w = g.weapons[0]; w.cd = 99; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      for (let i = 0; i < 9; i++) { const e = S.spawnEnemy(g, 'skeleton', h.x - 30, h.y - 40 + i * 10); e.hp = 10; S.damageEnemy(g, e, 20, 0, 0, 0); }
      const held = w.souls;
      S.spawnEnemy(g, 'troll', h.x + 40, h.y).speed = 0;
      w.cd = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const fl = g.projectiles.filter(p => p.kind === 'soul');
      return { held, flames: fl.length, pierce: fl.length ? fl[0].pierce : 0 };
    };
    const g0 = createGame(4, { hero: 'guide' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, g: run('guide'), w: run('wanderer'),
      frames: S.renderer.sprite('guide', 5).width, alt: S.renderer.sprite('guideAlt', 0).width, card: S.HEROES.guide.perks.length };
  });
  check('Провожатая: с Фонарём душ, фонарь держит на 2 души больше, огоньки прошивают ещё одного врага; у Странника фонарь как был',
    guideT.start === 'souls/85' && guideT.g.held === 6 && guideT.w.held === 4 && guideT.g.flames === 7 && guideT.w.flames === 5
      && guideT.g.pierce === 2 && guideT.w.pierce === 1 && guideT.frames > 15 && guideT.alt > 15 && guideT.card === 3, JSON.stringify(guideT));
  // Пряха: she starts with Серебряная нить and 85 health; she keeps four pegs where the wanderer keeps three, and her
  // thread catches a foe 13 off it (skeleton r 5: within 5 + 10) that the wanderer's (5 + 5) does not (own states)
  const spinT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.stats.crit = -1;
      if (hero !== 'spinner') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'thread', level: 1 }); }
      const w = g.weapons[0], peg = (n, dx, dy) => ({ n, x: h.x + dx, y: h.y + dy, x0: h.x, y0: h.y, age: 1, life: 5 });
      w.pegs = [1, 2, 3, 4, 5].map(n => peg(n, -60 + n * 4, 70)); w.tw = {}; w.n = 5; w.cd = 0;
      const far = S.spawnEnemy(g, 'skeleton', h.x - 120, h.y); far.speed = 0; far.dmg = 0; far.hp = far.maxHp = 1e5;
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const kept = w.pegs.length;
      w.pegs = [peg(1, 40, -30), peg(2, 40, 30)]; w.tw = {}; w.n = 2; w.cd = 99;
      const near = S.spawnEnemy(g, 'skeleton', h.x + 53, h.y); near.speed = 0; near.dmg = 0; near.hp = near.maxHp = 1e5;
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      return { kept, hit: Math.round(1e5 - near.hp) > 0 };
    };
    const g0 = createGame(4, { hero: 'spinner' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, s: run('spinner'), w: run('wanderer'),
      frames: S.renderer.sprite('spinner', 5).width, alt: S.renderer.sprite('spinnerAlt', 0).width, card: S.HEROES.spinner.perks.length };
  });
  check('Пряха: с Серебряной нитью, держит на колышек больше, её нить задевает врагов вдвое шире; у Странника нить как была',
    spinT.start === 'thread/85' && spinT.s.kept === 4 && spinT.w.kept === 3 && spinT.s.hit && !spinT.w.hit
      && spinT.frames > 15 && spinT.alt > 15 && spinT.card === 3, JSON.stringify(spinT));
  // Вещунья: she starts with Чёрный ворон and 85 health; her raven finishes a troll its peck leaves at 13–19 of 80 (30%
  // with her 15 more) where the wanderer's (15%) does not, and having finished it is ready again at once (own states)
  const seerT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.xpNext = 1e9;
      if (hero !== 'seeress') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'raven', level: 1 }); }
      const w = g.weapons[0], troll = S.spawnEnemy(g, 'troll', h.x - 50, h.y); troll.speed = 0; troll.dmg = 0; troll.hp = troll.maxHp * 0.6;
      let cd = null;
      for (let i = 0; i < 180 && !g.ravenPecks; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (g.ravenPecks) cd = +w.ravens[0].cd.toFixed(2); }
      return { exec: g.ravenExec, dead: troll.dead, cd, chains: g.ravenChains, fx: g.fx.some(f => f.type === 'ravenchain') };
    };
    const g0 = createGame(4, { hero: 'seeress' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, s: run('seeress'), w: run('wanderer'),
      frames: S.renderer.sprite('seeress', 5).width, alt: S.renderer.sprite('seeressAlt', 0).width, card: S.HEROES.seeress.perks.length };
  });
  check('Вещунья: с Чёрным вороном, её вороны добивают раненых с 30%, а добив, сразу бросаются на следующего; у Странника ворон как был',
    seerT.start === 'raven/85' && seerT.s.exec === 1 && seerT.s.dead && seerT.s.cd === 0 && seerT.s.chains === 1 && seerT.s.fx
      && seerT.w.exec === 0 && !seerT.w.dead && seerT.w.cd > 0.6 && seerT.w.chains === 0 && !seerT.w.fx
      && seerT.frames > 15 && seerT.alt > 15 && seerT.card === 3, JSON.stringify(seerT));
  // Летунья: she starts with Воздушный змей and 90 health; her kite trails a running hero a quarter further out (about 90
  // of 100 vs 76 of 80), and a foe it cuts is slowed 0.6 s by the kite (slowBy 'kite'), so it walks on slower; the
  // wanderer's kite slows nobody (own states)
  const flyT = await game(() => {
    const S = window.__sr, mk = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.xpNext = 1e9;
      if (hero !== 'flyer') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'kite', level: 1 }); }
      return { g, h, w: g.weapons[0] };
    }, run = hero => {
      const r = {};
      { const { g, h, w } = mk(hero);
        for (let i = 0; i < 120; i++) S.stepGame(g, 1 / 60, { x: 1, y: 0 });
        const k = w.kites[0]; r.trail = +Math.hypot(k.x - h.x, k.y - h.y).toFixed(1); }
      { const { g, h } = mk(hero);
        const e = S.spawnEnemy(g, 'skeleton', h.x + 70, h.y); e.hp = e.maxHp = 1e4; e.dmg = 0;
        for (let i = 0; i < 240 && !g.kiteCuts; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        r.slowBy = e.slowBy || '-'; r.slowT = +(e.slowT || 0).toFixed(2); r.slowed = g.kiteSlowed;
        const x0 = e.x, y0 = e.y; for (let j = 0; j < 12; j++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        r.pace = +(Math.hypot(e.x - x0, e.y - y0) / 0.2).toFixed(1); }
      return r;
    };
    const g0 = createGame(4, { hero: 'flyer' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, s: run('flyer'), w: run('wanderer'),
      frames: S.renderer.sprite('flyer', 5).width, alt: S.renderer.sprite('flyerAlt', 0).width, card: S.HEROES.flyer.perks.length };
  });
  check('Летунья: с Воздушным змеем, нитка её змея на четверть длиннее, задетый змеем враг замедлен 0,6 с; у Странника змей не замедляет',
    flyT.start === 'kite/90' && flyT.s.trail > flyT.w.trail + 10 && flyT.s.trail <= 100.01 && flyT.w.trail <= 80.01
      && flyT.s.slowBy === 'kite' && flyT.s.slowT > 0.5 && flyT.s.slowed >= 1 && flyT.w.slowBy === '-' && flyT.w.slowed === 0
      && flyT.s.pace < flyT.w.pace * 0.7 && flyT.frames > 15 && flyT.alt > 15 && flyT.card === 3, JSON.stringify(flyT));
  // Порубежник: he starts with Частокол and 85 health; his rows are 7 stakes (5 + 2), and each time they come up a
  // second row comes up under the nearest walker the first doesn't reach (one foe 50 to the left, one 50 to the right:
  // two rows, each through its own foe's feet). A foe standing by the first one gets no row of its own. The wanderer's
  // stakes come up in one row of 5 (own states)
  const bordT = await game(() => {
    const S = window.__sr, F = S.CONFIG.bog.foot, mk = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.xpNext = 1e9;
      if (hero !== 'borderer') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'stakes', level: 1 }); }
      return { g, h, w: g.weapons[0] };
    }, foe = (g, x, y) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; e.y = y - e.r * 0.6; return e; };
    const run = (hero, dy) => {
      const { g, h, w } = mk(hero), a = foe(g, h.x - 50, h.y + F), b = foe(g, h.x + 50, h.y + F + dy);
      if (dy) b.x = a.x + 4;
      for (let i = 0; i < 30; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      w.cd = 1e9;
      const rows = [...new Set(g.stakes.map(k => k.row))], at = r => g.stakes.filter(k => k.row === r);
      return { rows: rows.length, n: rows.map(r => at(r).length).join('+'), twins: g.stakeTwins, hitA: 1e4 - a.hp > 0, hitB: 1e4 - b.hp > 0,
        sides: rows.map(r => Math.sign(at(r)[0].x - h.x)).sort().join() };
    };
    const g0 = createGame(4, { hero: 'borderer' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, two: run('borderer', 0), near: run('borderer', 8), w: run('wanderer', 0),
      frames: S.renderer.sprite('borderer', 5).width, alt: S.renderer.sprite('bordererAlt', 0).width, card: S.HEROES.borderer.perks.length };
  });
  check('Порубежник: с Частоколом, ряд из 7 кольев, и колья встают сразу вторым рядом под другим врагом; у Странника один ряд из 5',
    bordT.start === 'stakes/85' && bordT.two.rows === 2 && bordT.two.n === '7+7' && bordT.two.twins === 1 && bordT.two.hitA && bordT.two.hitB && bordT.two.sides === '-1,1'
      && bordT.near.rows === 1 && bordT.near.twins === 0 && bordT.w.rows === 1 && bordT.w.n === '5' && bordT.w.twins === 0 && bordT.w.hitA !== bordT.w.hitB
      && bordT.frames > 15 && bordT.alt > 15 && bordT.card === 3, JSON.stringify(bordT));
  // Мыловарка: she starts with Зачарованные пузыри (3 bubbles, not 2) and 85 health; a skeleton 40 to her right caught in
  // one of her bubbles floats away from her, 24 a second (right, level); the wanderer's captive hangs where it was caught
  const soapT = await game(() => {
    const S = window.__sr, mk = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.xpNext = 1e9;
      if (hero !== 'soaper') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'bubble', level: 1 }); }
      return { g, h, w: g.weapons[0] };
    };
    const run = hero => {
      const { g, h, w } = mk(hero), e = S.spawnEnemy(g, 'skeleton', h.x + 40, h.y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0;
      for (let i = 0; i < 150 && !e.bub; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      w.cd = 1e9; const x0 = e.x, y0 = e.y;
      for (let i = 0; i < 60; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      return { count: w.st.count, caught: !!e.bub, dx: +(e.x - x0).toFixed(1), dy: +(e.y - y0).toFixed(1) };
    };
    const g0 = createGame(4, { hero: 'soaper' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, s: run('soaper'), w: run('wanderer'),
      frames: S.renderer.sprite('soaper', 5).width, alt: S.renderer.sprite('soaperAlt', 0).width, card: S.HEROES.soaper.perks.length };
  });
  check('Мыловарка: с Зачарованными пузырями, пузырей 3 вместо 2, пойманный враг уплывает от неё 24 в секунду; у Странника висит на месте',
    soapT.start === 'bubble/85' && soapT.s.count === 3 && soapT.s.caught && soapT.s.dx >= 22 && soapT.s.dx <= 26 && Math.abs(soapT.s.dy) < 2
      && soapT.w.count === 2 && soapT.w.caught && soapT.w.dx === 0 && soapT.w.dy === 0 && soapT.frames > 15 && soapT.alt > 15 && soapT.card === 3, JSON.stringify(soapT));
  // Табунщик: he starts with Аркан (2 nooses, not 1) and 85 health. A skeleton 60 to his right, roped, is swung once round
  // him at 26 before he throws it: on the way it strikes an elite skeleton standing 26 over him (0.6 of the blow, knocked
  // away from him), and it is let go along the way it was going, 50 beyond the circle. The wanderer's goes straight out
  const herderT = await game(() => {
    const S = window.__sr, mk = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.xpNext = 1e9;
      if (hero !== 'herder') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'lasso', level: 1 }); g.stats.crit = -1; }
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, x, y) => { const e = S.spawnEnemy(g, type, x, y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const run = hero => {
      const { g, h, w } = mk(hero), e = foe(g, 'skeleton', h.x + 60, h.y), big = S.makeElite(g, foe(g, 'skeleton', h.x, h.y - 26), 'ward'), by0 = big.y, ph = [];
      big.ward = big.wardMax = 0; big.hp = big.maxHp = 1e4;
      let mid = -1, land = -1;
      for (let i = 0; i < 150 && land < 0; i++) {
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        if (e.lasso) { w.cd = 1e9; if (ph[ph.length - 1] !== e.lasso.ph) ph.push(e.lasso.ph); }
        if (e.lasso && e.lasso.ph === 'spin' && e.lasso.t > 0.2 && mid < 0) mid = Math.round(Math.hypot(e.x - h.x, e.y - h.y));
        if (!e.lasso && ph.length) land = Math.round(Math.hypot(e.x - h.x, e.y - h.y));
      }
      return { count: w.st.count, ph: ph.join('>'), mid, hit: Math.round(1e4 - big.hp), pushed: big.y < by0 - 1, land, spins: g.lassoSpins, swept: g.lassoSwept };
    };
    const g0 = createGame(4, { hero: 'herder' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, h: run('herder'), w: run('wanderer'),
      frames: S.renderer.sprite('herder', 5).width, alt: S.renderer.sprite('herderAlt', 0).width, card: S.HEROES.herder.perks.length };
  });
  check('Табунщик: с Арканом, арканов 2 вместо 1, пойманного раскручивает вокруг себя на 26 и сбивает им элиту (24 урона), потом бросает на 50 за круг; у Странника бросок сразу',
    herderT.start === 'lasso/85' && herderT.h.count === 2 && herderT.h.ph === 'pull>spin>air' && herderT.h.mid === 26 && herderT.h.hit >= 21 && herderT.h.hit <= 27 && herderT.h.pushed
      && herderT.h.land === 76 && herderT.h.spins === 1 && herderT.h.swept === 1
      && herderT.w.count === 1 && herderT.w.ph === 'pull>air' && herderT.w.hit === 0 && herderT.w.spins === 0 && herderT.frames > 15 && herderT.alt > 15 && herderT.card === 3, JSON.stringify(herderT));
  // Дударь: he starts with Колдовская свирель (2 foes a tune, not 1) and 85 health. Of two skeletons 30 and 40 off, his tune
  // takes both, the wanderer's only the nearer; that one bites a frail skeleton 60 off to death, and his stays under the
  // spell a second longer (as long as it has been under it, up to the full 4 s); the wanderer's does not
  const piperT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9;
      if (hero !== 'piper') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'pipe', level: 1 }); }
      g.stats.crit = -1; const w = g.weapons[0]; w.cd = 0;
      const foe = (x, y, hp, still) => { const e = S.spawnEnemy(g, 'skeleton', h.x + x, h.y + y); e.hp = e.maxHp = hp; e.dmg = 0; if (still) e.speed = 0; e.riseT = 0; return e; };
      const a = foe(30, 0, 1e4), b = foe(-40, 0, 1e4), c = foe(60, 0, 20, true); foe(75, 4, 1e4, true);
      S.stepGame(g, 1 / 60, { x: 0, y: 0 }); const t0 = g.t, took = [!!a.thrall, !!b.thrall].join();
      let gain = '-', el = 0;
      for (let i = 0; i < 120 && !c.dead; i++) { const t1 = a.thrall ? a.thrall.t : 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (c.dead && a.thrall) { el = g.t - t0; gain = +(a.thrall.t - (t1 - 1 / 60)).toFixed(2); } }
      return { count: w.st.count, took, dead: c.dead, gain, el: +el.toFixed(2), fed: g.pipeFed };
    };
    const g0 = createGame(4, { hero: 'piper' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, p: run('piper'), w: run('wanderer'),
      frames: S.renderer.sprite('piper', 5).width, alt: S.renderer.sprite('piperAlt', 0).width, card: S.HEROES.piper.perks.length };
  });
  check('Дударь: с Колдовской свирелью, зачаровывает двоих вместо одного; загрызший врага остаётся под чарами на секунду дольше; у Странника один и без продления',
    piperT.start === 'pipe/85' && piperT.p.count === 2 && piperT.p.took === 'true,true' && piperT.p.dead && piperT.p.gain > 0.3 && Math.abs(piperT.p.gain - Math.min(1, piperT.p.el)) < 0.03 && piperT.p.fed === 1
      && piperT.w.count === 1 && piperT.w.took === 'true,false' && piperT.w.dead && piperT.w.gain === 0 && piperT.w.el > 0.3 && piperT.w.fed === 0 && piperT.frames > 15 && piperT.alt > 15 && piperT.card === 3, JSON.stringify(piperT));
  // Дед Ковыль: starts with Перекати-поле and 85 hp; he rolls two bushes at a time, each set off as if it had already
  // felled two (n 2, wider by 2 × grow, the first blow 14 + 2 × 2, ±10%); Странник with the same weapon rolls one, from nothing
  const kovylT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9;
      if (hero !== 'kovyl') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'tumble', level: 1 }); }
      g.stats.crit = -1; const w = g.weapons[0]; w.cd = 0;
      const e = S.spawnEnemy(g, 'skeleton', h.x + 40, h.y + 2); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0;
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const bs = g.projectiles.filter(p => p.kind === 'tumble'), n = bs.map(p => p.n).join(), grown = +(bs[0].r - bs[0].r0).toFixed(2);
      let first = 0; for (let i = 0; i < 120 && !first; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); first = Math.round(1e4 - e.hp); }
      return { count: bs.length, n, grown, grow: bs[0].grow, first, might: g.stats.might };
    };
    const g0 = createGame(4, { hero: 'kovyl' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, k: run('kovyl'), w: run('wanderer'),
      frames: S.renderer.sprite('kovyl', 5).width, alt: S.renderer.sprite('kovylAlt', 0).width, card: S.HEROES.kovyl.perks.length };
  });
  check('Дед Ковыль: с Перекати-полем, выкатывает два куста, и каждый уже подрос, будто сбил двоих: шире и бьёт сильнее; у Странника один куст с нуля',
    kovylT.start === 'tumble/85' && kovylT.k.count === 2 && kovylT.k.n === '2,2' && Math.abs(kovylT.k.grown - 2 * kovylT.k.grow) < 0.01 && kovylT.k.first >= 16 && kovylT.k.first <= 20 && kovylT.k.might === 1
      && kovylT.w.count === 1 && kovylT.w.n === '0' && kovylT.w.grown === 0 && kovylT.w.first >= 12 && kovylT.w.first <= 15 && kovylT.frames > 15 && kovylT.alt > 15 && kovylT.card === 3, JSON.stringify(kovylT));
  // Рудознатец: starts with Гномий бурав, sends two augers at once (one each at two tough foes laid along y), and each sets
  // off already spun as if it had bored a second, so its first bite is about twice the Странник's; he walks 6% slower
  const prospT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9;
      if (hero !== 'prospector') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'auger', level: 1 }); }
      g.stats.crit = -1; const w = g.weapons[0]; w.cd = 0;
      const foes = [60, 100].map(dy => { const e = S.spawnEnemy(g, 'skeleton', h.x, h.y + dy); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; });
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const as = g.projectiles.filter(p => p.kind === 'auger'), spun = as.map(p => +p.spun.toFixed(2)).join(), tids = new Set(as.map(p => p.tid)).size;
      let first = 0; for (let i = 0; i < 180 && !first; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); first = Math.round(Math.max(...foes.map(e => 1e4 - e.hp))); }
      return { count: as.length, tids, spun, first, speed: +g.stats.speed.toFixed(2) };
    };
    const g0 = createGame(4, { hero: 'prospector' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, p: run('prospector'), w: run('wanderer'),
      frames: S.renderer.sprite('prospector', 5).width, alt: S.renderer.sprite('prospectorAlt', 0).width, card: S.HEROES.prospector.perks.length };
  });
  check('Рудознатец: с Гномьим буравом, пускает два бурава в двух разных врагов, и каждый вылетает уже раскрученным: первый укус вдвое сильнее, чем у Странника; ходит на 6% медленнее',
    prospT.start === 'auger/100' && prospT.p.count === 2 && prospT.p.tids === 2 && /^1(\.02)?,1(\.02)?$/.test(prospT.p.spun) && prospT.p.first >= 10 && prospT.p.first <= 13 && prospT.p.speed === 0.94
      && prospT.w.count === 1 && /^0(\.02)?$/.test(prospT.w.spun) && prospT.w.first >= 5 && prospT.w.first <= 7 && prospT.w.speed === 1 && prospT.frames > 15 && prospT.alt > 15 && prospT.card === 3, JSON.stringify(prospT));
  // Свечница: starts with Восковая кукла and 85 health. Her pin fells two slimes and each lies as a pool of wax with a stub:
  // a skeleton standing in one gets waxed and slowed, one standing off is not, a bat flies over it clean. The next pin goes
  // for the bats (three of them), and the waxed skeleton is pricked with them though it is of another kind; the dry one is
  // not. A pool lies 6 s. The Странник with the same doll leaves none
  const chandT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero, C = S.CONFIG.hero.stub;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9;
      if (hero !== 'chandler') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'doll', level: 1 }); }
      g.stats.crit = -1; g.weapons[0].cd = 0;
      const put = (t, x, y, hp) => { const e = S.spawnEnemy(g, t, h.x + x, h.y + y); e.hp = e.maxHp = hp; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
      const step = n => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (g.events.includes('stub')) evs++; g.events.length = 0; } };
      let evs = 0;
      put('slime', 0, 60, 3); put('slime', 30, 60, 3); put('slime', -60, 40, 1e4);
      const wet = put('skeleton', 0, 66, 1e4), dry = put('skeleton', 60, -60, 1e4);
      step(3);
      const first = { stubs: g.stubs.length, by: wet.slowBy || '', slow: +(wet.slowT || 0).toFixed(2), wax: wet.waxTill > g.t, dryWax: dry.waxTill > g.t, hurt: 1e4 - wet.hp };
      for (const x of [-40, 0, 40]) put('bat', x, -40, 1e4);
      const over = put('bat', 30, 62, 1e4);
      step(160);
      const second = { wet: Math.round(1e4 - wet.hp), dry: Math.round(1e4 - dry.hp), bat: over.waxTill > g.t, pricked: g.stubPricked };
      const lay = g.stubs.length; step(Math.round(C.life * 60) - 163 + 4);
      return { ...first, ...second, lay, gone: g.stubs.filter(p => p.t > C.life).length + g.stubs.length, evs, n: g.stubN };
    };
    const g0 = createGame(4, { hero: 'chandler' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, c: run('chandler'), w: run('wanderer'),
      frames: S.renderer.sprite('chandler', 5).width, alt: S.renderer.sprite('chandlerAlt', 0).width, card: S.HEROES.chandler.perks.length };
  });
  check('Свечница: с Восковой куклой и 85 здоровья; сражённые булавкой оплывают лужицами воска с огарком, в них вязнут пешие, но не летучие, и увязшего колют вместе с чужим видом; лужица остывает за 6 с, у Странника их нет',
    chandT.start === 'doll/85' && chandT.c.stubs === 2 && chandT.c.by === 'wax' && chandT.c.slow > 0.3 && chandT.c.wax && !chandT.c.dryWax && chandT.c.hurt === 0 && chandT.c.wet >= 8 && chandT.c.wet <= 10 && chandT.c.dry === 0
      && !chandT.c.bat && chandT.c.pricked === 1 && chandT.c.lay === 2 && chandT.c.gone === 0 && chandT.c.evs === 1 && chandT.c.n === 2
      && chandT.w.stubs === 0 && chandT.w.n === 0 && !chandT.w.by && chandT.w.wet === 0 && chandT.w.evs === 0 && chandT.frames > 15 && chandT.alt > 15 && chandT.card === 3, JSON.stringify(chandT));
  // Метельщица: starts with Помело and 85 health. A pile of four slimes 40 ahead leaves one heap of leaves where it was
  // struck, and the four standing in it catch fire; two slimes leave none. A skeleton put in the heap catches fire (the bat over it does not) and burns. The next
  // sweep passes over the heap and takes it along: the pile of four counts as seven (12 + 3 × 6 = 30 a blow, ×0.9–1.1),
  // every one of it is set ablaze and a new heap is left. A heap smoulders 7 s. The Странник with the same broom leaves none
  const sweepT = await game(() => {
    const S = window.__sr, mk = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9; g.props.length = 0;
      if (hero !== 'sweeper') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'broom', level: 1 }); }
      g.stats.crit = -1; g.weapons[0].cd = 0;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, x, y) => { const h = g.hero, e = S.spawnEnemy(g, type, h.x + x, h.y + y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const step = (g, n) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } return ev.filter(e => /^leaf(heap|up|blaze)$/.test(e)).join('+'); };
    const lost = e => Math.round(e.maxHp - e.hp), four = g => [0, -0.5, 0.4, 0.8].map(a => foe(g, 'slime', Math.cos(a) * 42, Math.sin(a) * 42));
    const run = hero => {
      const { g, h, w } = mk(hero), a = four(g), ev = step(g, 40), p = g.leaves[0], r = { first: [g.leaves.length, g.leafN, ev, a.filter(e => e.burnT > 0).length].join('/') };
      if (!p) return r;
      r.on = a.some(e => Math.hypot(e.x - p.x, e.y - p.y) < 45);
      for (const e of a) e.dead = true;
      g.enemies.length = 0; w.cd = 1e9; p.x = h.x + 40; p.y = h.y;
      const walk = foe(g, 'skeleton', 40, -3), bat = foe(g, 'bat', 44, -3), out = foe(g, 'skeleton', 40, 40); step(g, 45);
      r.lit = [walk.burnT > 0, lost(walk) > 0, bat.burnT > 0, out.burnT > 0, g.leafLit].join('/');
      g.enemies.length = 0; const b = four(g); for (const e of b) e.x += 8; p.x = h.x + 30; p.y = h.y + 50; w.dir = 1; w.cd = 0; const ev2 = step(g, 32);
      r.again = [g.leafSwept, g.leafBlazed, b.every(e => e.burnT > 0), b.every(e => lost(e) >= 26 && lost(e) <= 40), g.leaves.length, g.leaves[0] !== p, ev2, g.broomBest].join('/');
      g.enemies.length = 0; w.cd = 1e9; step(g, 60 * 6); const on = g.leaves.length; step(g, 70); r.life = on + '/' + g.leaves.length;
      return r;
    };
    const g0 = createGame(4, { hero: 'sweeper' }), few = mk('sweeper'); foe(few.g, 'slime', 42, 0); foe(few.g, 'slime', 40, 10); step(few.g, 40);
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, c: run('sweeper'), w: run('wanderer'), few: few.g.leaves.length + '/' + few.g.broomBest,
      frames: [S.renderer.sprite('sweeper', 5).width, S.renderer.sprite('sweeperAlt', 0).width, S.renderer.sprite('leafHeap', 3).width].join(), card: S.HEROES.sweeper.perks.length };
  });
  check('Метельщица: с Помелом и 85 здоровья; на месте кучи из трёх и больше тлеют 7 с листья, пеший в них загорается, летучий нет; листья под новым взмахом идут в счёт за троих, вся куча вспыхивает и остаётся новая; у Странника листьев нет',
    sweepT.start === 'broom/85' && sweepT.c.first === '1/1/leafheap/4' && sweepT.c.on && sweepT.c.lit === 'true/true/false/false/5' && sweepT.c.again === '1/4/true/true/1/true/leafup+leafheap+leafblaze/4' && sweepT.c.life === '1/0'
      && sweepT.w.first === '0/0//0' && sweepT.few === '0/2' && sweepT.frames.split(',').every(v => v > 15) && sweepT.card === 3, JSON.stringify(sweepT));
  // Свисток ласки: no weasel without the whistle. With it (first level) the weasel trots at the hero's heels; a gem 30 off
  // (inside the magnet's reach) is no errand, a red gem 150 off and a blue one 12 from it are: after 6 s it runs off, both
  // fly to him; a gem 300 off (beyond its reach) stays. At the fifth level it goes every 3.6 s and scoops 48 wide
  const weaselT = await game(() => {
    const S = window.__sr, mk = lv => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9;
      for (let L = 1; L <= lv; L++) S.applyUpgrade(g, { kind: 'passive', id: 'weasel', level: L });
      return { g, h };
    };
    const step = (g, n) => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); };
    const r = {};
    { const { g } = mk(0); step(g, 60); r.none = [g.weasel === null || g.weasel === undefined, g.weaselRuns].join(); }
    { const { g, h } = mk(1); step(g, 30);
      const near = { x: h.x + 30, y: h.y, v: 1, born: g.t }, red = { x: h.x - 150, y: h.y, v: 10, born: g.t }, blue = { x: h.x - 150, y: h.y + 12, v: 1, born: g.t }, far = { x: h.x + 300, y: h.y, v: 10, born: g.t };
      g.gems.push(near, red, blue, far);
      const heel = +Math.hypot(g.weasel.x - h.x, g.weasel.y - h.y).toFixed(1);
      let off = -1; for (let i = 0; i < 600 && off < 0; i++) { step(g, 1); if (g.weasel.st === 'run') off = +g.t.toFixed(2); }
      const xp0 = g.xp; step(g, 150);
      r.trip = [heel <= 10, off, g.weaselRuns, g.weaselGems, g.weaselXp, g.gems.includes(red), g.gems.includes(blue), g.gems.includes(far), g.xp - xp0 >= 11, g.weasel.st].join(); }
    { const { g, h } = mk(5); step(g, 30);
      g.gems.push({ x: h.x - 100, y: h.y, v: 3, born: g.t }, { x: h.x - 100, y: h.y + 44, v: 1, born: g.t });
      let off = -1; for (let i = 0; i < 600 && off < 0; i++) { step(g, 1); if (g.weasel.st === 'run') off = +g.t.toFixed(2); }
      step(g, 120); r.five = [off, g.weaselGems, g.gems.length].join(); }
    { const live = (S.game || {}).stats; r.card = live ? weaselText({ ...live, weasel: 1 }) + '|' + weaselText({ ...live, weasel: 5 }) : '-'; }
    r.art = [S.renderer.sprite('weasel', 0).width, S.renderer.sprite('weasel', 4).width, !!S.renderer.iconURL('iWhistle', 3)].join();
    return r;
  });
  check('Свисток ласки: ласка бежит за дальними кристаллами раз в 6 с (на пятом уровне раз в 3,6 с и шире), кристаллы рядом с ними летят к герою, ближние и слишком дальние не трогает',
    weaselT.none === 'true,0' && /^true,(6|6\.0[12]),1,2,11,false,false,true,true,home$/.test(weaselT.trip) && /^3\.6[12]?,2,0$/.test(weaselT.five)
      && weaselT.card === 'раз в 6 с|раз в 3,6 с' && weaselT.art === '18,18,true', JSON.stringify(weaselT));
  // Застывший миг: with half his health nothing happens; at 30% the foes' time stops for 2.5 s: a skeleton walking at him
  // covers 0.3 of its way and a shot flying past 0.3 of its; then it starts again (and he walks on at his full pace all
  // along), and the item rests 60 s. At the fifth level 3.5 s every 36 s. Without the item nothing at 30% either
  // Туманная вуаль: a foe's plain shot flies slower in the mist round the hero (32% at level 1, 60% at 5; the ring 29
  // and 41, plus the shot's own radius); a thrown clump (a hazard with a kind) flies on as before; counted, one hush
  const veilCk = await game(() => {
    const S = window.__sr, ev = {}, mk = lv => {
      const g = createGame(4, { map: 'forest' }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.stats.regen = 0; g.stats.armor = 0; g.stats.evade = 0;
      for (let L = 1; L <= lv; L++) S.applyUpgrade(g, { kind: 'passive', id: 'veil', level: L });
      return { g, h };
    };
    // a shot from 90 off the hero's right, flying at him at 60: where it first slows (its distance), how fast inside
    const run = (lv, kind) => {
      const { g, h } = mk(lv), z = { x: h.x + 90, y: h.y, vx: -60, vy: 0, r: 3, dmg: 6, t: 0, life: 9, dead: false, by: 'shaman' };
      if (kind) { z.kind = kind; z.life = 9; }
      g.hazards.push(z); const hp0 = h.hp;
      let at = null, inside = null, out = null;
      for (let i = 0; i < 240 && !z.dead; i++) {
        const x0 = z.x; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.iframes = 0;
        for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0;
        const v = (x0 - z.x) * 60, d = z.x - h.x;
        if (v < 59.9 && at === null) at = Math.round(d + v / 60);
        if (d > 50 && out === null) out = +v.toFixed(1);
        if (d < 20 && d > 8 && inside === null) inside = +v.toFixed(1);
        if (kind && i > 30) break;
      }
      return { at, out, inside, shots: g.veilShots, hits: g.veilHits, lost: Math.round(hp0 - h.hp) };
    };
    const r = { none: run(0), one: run(1), five: run(5), clump: run(5, 'muckball') };
    r.ev = ev.veil || 0;
    { const live = (S.game || {}).stats; r.card = live ? veilText({ ...live, veil: 1 }) + '|' + veilText({ ...live, veil: 5 }) : '-'; }
    r.icon = !!S.renderer.iconURL('iVeil', 3);
    return r;
  });
  check('Туманная вуаль: выстрел врага в тумане вокруг героя летит медленнее (на 32% с первым уровнем, на 60% с пятым; туман 29 и 41 шаг), брошенный ком не вязнет; считается, шорох один раз',
    veilCk.none.at === null && veilCk.none.inside === 60 && veilCk.none.shots === 0 && veilCk.one.out === 60 && veilCk.one.at >= 31 && veilCk.one.at <= 33 && veilCk.one.inside === 40.8
      && veilCk.one.shots === 1 && veilCk.one.hits === 1 && veilCk.one.lost === 6 && veilCk.five.at >= 43 && veilCk.five.at <= 45 && veilCk.five.inside === 24 && veilCk.five.shots === 1
      && veilCk.clump.shots === 0 && veilCk.clump.out === 60 && veilCk.ev === 2 && veilCk.card === '−32%|−60%' && veilCk.icon, JSON.stringify(veilCk));
  // Подорожник: a quarter of a wound (53% at level 5) waits in a pool; a second unhurt, it mends back at 8 a second; a new
  // wound starts the wait again; the pool holds at most 30% of his health and never more than he is missing; one chime
  const leafCk = await game(() => {
    const S = window.__sr, ev = {}, mk = lv => {
      const g = createGame(4, { map: 'forest' }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9;
      for (let L = 1; L <= lv; L++) S.applyUpgrade(g, { kind: 'passive', id: 'plantain', level: L });
      g.stats.regen = 0; g.stats.armor = 0; g.stats.evade = 0;
      return { g, h };
    };
    const step = (g, n) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; } };
    const r = {};
    { const { g, h } = mk(0); hurtHero(g, 20, 'skeleton'); step(g, 120); r.none = [Math.round(h.hp), g.leafPool]; }
    { const { g, h } = mk(1); hurtHero(g, 20, 'skeleton'); g.events.length = 0; r.pool = +g.leafPool.toFixed(2); step(g, 30); r.wait = [Math.round(h.hp), +g.leafPool.toFixed(2), g.leafOn];
      step(g, 40); r.mending = [g.leafOn, h.hp > 80 && h.hp < 85]; step(g, 60); r.one = [+h.hp.toFixed(2), g.leafPool, +g.leafMended.toFixed(2), g.leafMends]; }
    { const { g, h } = mk(1); hurtHero(g, 20, 'skeleton'); step(g, 50); hurtHero(g, 20, 'skeleton'); step(g, 50); r.again = [Math.round(h.hp), +g.leafPool.toFixed(2)]; step(g, 90); r.againEnd = [+h.hp.toFixed(2), +g.leafMended.toFixed(2)]; }
    { const { g, h } = mk(5); hurtHero(g, 80, 'skeleton'); r.capped = +g.leafPool.toFixed(2); step(g, 300); r.five = +h.hp.toFixed(2); }
    { const { g, h } = mk(5); hurtHero(g, 30, 'skeleton'); r.pool5 = +g.leafPool.toFixed(2); h.hp = 95; step(g, 120); r.potion = [+h.hp.toFixed(2), +g.leafMended.toFixed(2)]; }
    r.ev = ev.leafmend || 0;
    { const live = (S.game || {}).stats; r.card = live ? leafText({ ...live, plantain: 1 }) + '|' + leafText({ ...live, plantain: 5 }) : '-'; }
    r.icon = !!S.renderer.iconURL('iPlantain', 3);
    return r;
  });
  check('Подорожник: четверть раны (53% на пятом уровне) затягивается, если секунду героя не ранят, по 8 в секунду; новая рана откладывает; не больше 30% здоровья и не больше недостающего; звенит раз на каждое заживление',
    leafCk.none[0] === 80 && leafCk.none[1] === 0 && leafCk.pool === 5 && leafCk.wait[0] === 80 && leafCk.wait[1] === 5 && leafCk.wait[2] === false && leafCk.mending[0] && leafCk.mending[1]
      && leafCk.one[0] === 85 && leafCk.one[1] === 0 && leafCk.one[2] === 5 && leafCk.one[3] === 1 && leafCk.again[0] === 60 && leafCk.again[1] === 10 && leafCk.againEnd[0] === 70 && leafCk.againEnd[1] === 10
      && leafCk.capped === 30 && leafCk.five === 50 && leafCk.pool5 === 15.9 && leafCk.potion[0] === 100 && leafCk.potion[1] === 5 && leafCk.ev === 4 && leafCk.card === '25%|53%' && leafCk.icon, JSON.stringify(leafCk));
  // Шапка-невидимка: once rested (2 s after it is found, then 24 s) a foe's blow finds nobody: no wound, the hero is hidden 2 s.
  // Meanwhile plain foes run to where he was and bite nobody, even with him among them, a shaman casts nothing; an elite isn't
  // fooled, nor does it save from what is no foe's blow. At level 5: 4 s hidden, 16 s of rest. Without the item nothing runs
  const hatCk = await game(() => {
    const S = window.__sr, C = S.CONFIG.hero.hat, mk = lv => {
      const g = createGame(4, { map: 'forest' }), h = g.hero, ev = {};
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9; g.props.length = 0; g.weapons.length = 0;
      for (let L = 1; L <= lv; L++) S.applyUpgrade(g, { kind: 'passive', id: 'hat', level: L });
      h.hp = h.maxHp = 1000;
      const put = (t, x, y, el) => { const e = S.spawnEnemy(g, t, h.x + x, h.y + y); e.hp = e.maxHp = 1e9; e.riseT = 0; if (el) e.elite = true; return e; };
      const step = (n, x = 0, y = 0) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x, y }); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; } };
      return { g, h, ev, put, step };
    };
    const r = {};
    { const { g, h, ev, put, step } = mk(1); const e = put('skeleton', 4, 0); step(30); r.early = [g.hatN, h.hp < 1000]; step(90); const hp = h.hp; h.iframes = 0; step(1);
      r.on = [g.hatN, h.hp === hp, +g.hatT.toFixed(1), h.iframes > 0.35, !!e.lost, ev.haton, ev.hatready, g.fx.some(f => f.type === 'hat')];
      put('slime', -5, 2); put('skeleton', 0, 6); step(110); r.among = [h.hp === hp, g.enemies.every(o => !!o.lost)];
      step(12); r.off = [g.hatT, ev.hatoff, !e.lost, g.t - e.foundAt < 0.3, g.hatBest, +g.hatCd.toFixed(1)]; h.iframes = 0; step(20); r.bit = [h.hp < hp, g.hatN]; }
    { const { g, h, put, step } = mk(1); g.hatCd = 0; put('skeleton', 4, 0); const e = put('skeleton', -70, 0); step(1); const x0 = g.hatX; step(100, 1, 0); r.gone = [g.hatN, Math.round(h.x - x0) > 80, Math.hypot(e.x - x0, e.y - g.hatY) < 40]; }
    { const { g, h, put, step } = mk(1); g.hatCd = 0; put('skeleton', 4, 0); const e = put('skeleton', 0, 5, true); step(1); const hp = h.hp; h.iframes = 0; step(30); r.elite = [g.hatN, h.hp < hp, !!e.lost]; }
    { const cast = n => { const { g, h, put, step } = mk(5); g.hatCd = n ? 0 : 1e9; put('skeleton', 4, 0); for (let i = 0; i < 6; i++) put('shaman', 60 + i * 6, i * 8 - 20).actCd = 0.5; step(200); return g.hazards.length + (g.hero.hp < 990 ? 100 : 0); }; r.cast = [cast(1), cast(0) > 0]; }
    { const { g, h, step } = mk(5); g.hatCd = 0; const a = hurtHero(g, 10, 'meteor'), hp = h.hp; h.iframes = 0; const b = hurtHero(g, 10, 'skeleton'); r.five = [a !== false, hp < 1000, b, h.hp === hp, g.hatT]; step(245); r.rest = [g.hatT, Math.round(g.hatCd)]; }
    { const { g, h, put, step } = mk(0); g.hatCd = 0; put('skeleton', 4, 0); step(60); r.none = [g.hatN, h.hp < 1000]; }
    { const live = (S.game || {}).stats; r.card = live ? [0, 1, 2, 5].map(n => hatText({ ...live, hat: n })).join('|') : '-'; }
    r.icon = !!S.renderer.iconURL('iHat', 3); r.pic = S.renderer.sprite('hat', 0).width + 'x' + S.renderer.sprite('hat', 0).height;
    return r;
  });
  check('Шапка-невидимка: удар врага приходится по пустому месту, героя 2 с не видно (на пятом уровне 4), враги бегут туда, где он был, и не кусают, даже когда он среди них, шаман не колдует; элиту не обманет и от чужого огня не спасёт; потом отдых 24 с (16); без предмета ничего не идёт',
    hatCk.early.join() === '0,true' && hatCk.on.join() === '1,true,2,true,false,1,1,true' && hatCk.among.join() === 'true,true' && hatCk.off.slice(0, 5).join() === '0,1,true,true,3' && hatCk.off[5] >= 23.7 && hatCk.off[5] <= 24
      && hatCk.bit.join() === 'true,1' && hatCk.gone.join() === '1,true,true' && hatCk.elite.join() === '1,true,false' && hatCk.cast.join() === '0,true' && hatCk.five.join() === 'true,true,false,true,4' && hatCk.rest.join() === '0,16'
      && hatCk.none.join() === '0,true' && hatCk.card === '0|2 с раз в 24 с|2,5 с раз в 22 с|4 с раз в 16 с' && hatCk.icon && hatCk.pic === '22x19', JSON.stringify(hatCk));
  // Часы с кукушкой: 5 s after they are found, then every 15 s, the clock ticks four times in 1.2 s and the cuckoo calls once
  // a level, 0.7 s apart; for 0.3 s after each call the weapons work five times as fast (1.2 s more of their work a call). With no foe within 130 the hands wait. Without the item nothing runs
  const cuckT = await game(() => {
    const S = window.__sr, C = S.CONFIG.hero.cuckoo, mk = (lv, foe) => {
      const g = createGame(4, { map: 'forest' }), h = g.hero, ev = {}, at = []; let pin = null;
      for (const k of Object.keys(g)) if (/T$/.test(k) && k !== 'cuckT' && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9; g.props.length = 0;
      for (let L = 1; L <= lv; L++) S.applyUpgrade(g, { kind: 'passive', id: 'cuckoo', level: L });
      if (foe) { const e = S.spawnEnemy(g, 'skeleton', h.x + foe, h.y); e.hp = e.maxHp = 1e9; e.speed = 0; e.dmg = 0; e.riseT = 0; pin = e; }
      const step = n => { for (let i = 0; i < n; i++) { if (pin) { pin.x = h.x + foe; pin.y = h.y; } S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const v of g.events) { ev[v] = (ev[v] || 0) + 1; if (v === 'cuckoo') at.push(+(g.t).toFixed(2)); } g.events.length = 0; } };
      return { g, h, ev, at, step };
    };
    const r = {};
    { const { g, ev, at, step } = mk(1, 60); step(60 * 5 - 74); r.early = [g.cuckN, ev.cucktick || 0]; step(76); r.first = [g.cuckN, g.cuckCalls, ev.cucktick, ev.cucktock, g.cuckRush > 0]; r.fx = g.fx.some(f => f.type === 'cuckoo'); step(24); r.rush = g.cuckRush; step(60 * 15); r.next = [g.cuckN, g.cuckCalls, +(at[1] - at[0]).toFixed(1)]; }
    { const { g, at, step } = mk(3, 60); step(60 * 8); r.three = [g.cuckN, g.cuckCalls, +(at[1] - at[0]).toFixed(1), +(at[2] - at[1]).toFixed(1), g.cuckLeft]; }
    { const { g, h, step } = mk(2, 0); step(60 * 9); r.wait = [g.cuckN, +g.cuckT.toFixed(1)]; const e = S.spawnEnemy(g, 'skeleton', h.x + 90, h.y); e.hp = e.maxHp = 1e9; e.speed = 0; e.dmg = 0; e.riseT = 0; step(76); r.woke = g.cuckN; }
    { const shots = lv => { const { g, ev, step } = mk(lv, 60); step(60 * 21); return ev.shoot || 0; }; r.shots = [shots(0), shots(5)]; }
    { const { g, step } = mk(0, 60); step(60 * 8); r.none = [g.cuckN, g.cuckCalls, g.cuckT]; }
    { const live = (S.game || {}).stats; r.card = live ? [0, 1, 3, 5].map(n => cuckText({ ...live, cuckoo: n })).join('|') : '-'; }
    r.icon = !!S.renderer.iconURL('iCuckoo', 3); r.pic = [0, 1, 2, 3].map(f => S.renderer.sprite('cuckoo', f).width + 'x' + S.renderer.sprite('cuckoo', f).height).join();
    return r;
  });
  check('Часы с кукушкой: раз в 15 с тикают 1,2 с и кукуют по разу за уровень через 0,7 с, на каждое «ку-ку» оружие 0,3 с бьёт впятеро быстрее; без врагов рядом стрелки ждут, без предмета ничего не идёт',
    cuckT.early.join() === '0,0' && cuckT.first.join() === '1,1,2,2,true' && cuckT.rush === 0 && cuckT.next.join() === '2,2,15' && cuckT.three.join() === '1,3,0.7,0.7,0' && cuckT.fx
      && cuckT.wait.join() === '0,1.2' && cuckT.woke === 1 && cuckT.shots[1] >= cuckT.shots[0] * 1.25 && cuckT.none[0] === 0 && cuckT.none[1] === 0 && cuckT.card === '0|1 раз за 15 с|3 раза за 15 с|5 раз за 15 с'
      && cuckT.icon && cuckT.pic === '38x48,38x48,38x48,38x48', JSON.stringify(cuckT));
  // Охотничий рог: every 30 foes of one streak (14 at level 5) the horn sounds: plain foes in reach are thrown back (less
  // the farther they stood) and run off scared 4 s, an elite is pushed a third as far and not scared, a far foe is left be;
  // a wound or a pause over 2 s starts the count again; after a call it rests 6 s (4 at level 5), the count running on;
  // without the horn nothing is counted
  const hornCk = await game(() => {
    const S = window.__sr, ev = {}, mk = lv => {
      const g = createGame(4, { map: 'forest' }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9;
      for (let L = 1; L <= lv; L++) S.applyUpgrade(g, { kind: 'passive', id: 'horn', level: L });
      g.stats.armor = 0; g.stats.evade = 0; g.stats.area = 1;
      return { g, h };
    };
    const kill = (g, n) => { for (let i = 0; i < n; i++) { const e = S.spawnEnemy(g, 'skeleton', g.hero.x + 400, g.hero.y + 400); S.killEnemy(g, e); } for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; };
    const step = (g, n) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; } };
    const r = {};
    { const { g } = mk(0); kill(g, 40); r.none = [g.hornN, g.hornBlows, g.streak]; }
    { const { g, h } = mk(1);
      kill(g, 29); r.before = [g.hornN, g.hornBlows];
      const near = S.spawnEnemy(g, 'skeleton', h.x + 20, h.y), mid = S.spawnEnemy(g, 'skeleton', h.x, h.y - 45), el = S.spawnEnemy(g, 'troll', h.x - 30, h.y), far = S.spawnEnemy(g, 'skeleton', h.x + 200, h.y);
      el.elite = true; buildGrid(g);
      kill(g, 1);
      r.blow = [g.hornN, g.hornBlows, g.hornFoes, g.hornFrights, g.hornBest];
      r.near = [Math.round(near.kbx), Math.round(near.kby), near.fearT]; r.mid = [Math.round(mid.kbx), Math.round(mid.kby), mid.fearT];
      r.elite = [Math.round(el.kbx), el.fearT || 0]; r.far = [far.kbx, far.kby, far.fearT || 0];
      r.fx = g.fx.filter(f => f.type === 'hornblow').map(f => Math.round(f.r) + ':' + f.n).join(',');
      kill(g, 10); hurtHero(g, 5, 'skeleton'); r.cut = [g.hornN, g.streak];
      kill(g, 10); step(g, 130); r.gap = [g.hornN, g.streak];
      kill(g, 31); r.rest = [g.hornN, g.hornBlows]; g.hornAt -= 3.7; kill(g, 1); r.rest.push(g.hornN, g.hornBlows); g.hornAt -= 0.2; kill(g, 1); r.again = [g.hornN, g.hornBlows]; }
    { const { g } = mk(5); kill(g, 13); r.five = [g.hornN, g.hornBlows]; kill(g, 1); r.five.push(g.hornBlows, g.fx.filter(f => f.type === 'hornblow').map(f => Math.round(f.r)).join(), S.CONFIG.hero.horn.rest + S.CONFIG.hero.horn.restPer * (g.stats.horn - 1)); }
    r.ev = ev.hornblow || 0;
    { const live = (S.game || {}).stats; r.card = live ? hornText({ ...live, horn: 1 }) + '|' + hornText({ ...live, horn: 5 }) : '-'; }
    r.icon = !!S.renderer.iconURL('iHorn', 3);
    return r;
  });
  check('Охотничий рог: каждые 30 врагов одной серии (14 на пятом уровне) трубит, не чаще раза в 6 с (4 с): ближние враги отлетают и 4 с разбегаются, элита отлетает слабее и не пугается, дальний не тронут; рана или передышка обнуляют счёт',
    hornCk.none.join() === '0,0,40' && hornCk.before.join() === '29,0' && hornCk.blow.join() === '0,1,3,2,3' && hornCk.near.join() === '125,0,4' && hornCk.mid[0] === 0 && hornCk.mid[1] < -75 && hornCk.mid[1] > -110 && hornCk.mid[2] === 4
      && hornCk.elite.join() === '-34,0' && hornCk.far.join() === '0,0,0' && hornCk.fx === '60:3' && hornCk.cut.join() === '0,0' && hornCk.gap.join() === '0,0' && hornCk.rest.join() === '31,1,32,1' && hornCk.again.join() === '0,2'
      && hornCk.five.join() === '13,0,1,84,4' && hornCk.ev === 3 && hornCk.card === 'за 30 подряд|за 14 подряд' && hornCk.icon, JSON.stringify(hornCk));
  const stasisCk = await game(() => {
    const S = window.__sr, mk = lv => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.stats.regen = 0;
      for (let L = 1; L <= lv; L++) S.applyUpgrade(g, { kind: 'passive', id: 'stasis', level: L });
      return { g, h };
    };
    const ev = {}, step = (g, n, inp) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; } };
    const run = lv => {
      const { g, h } = mk(lv), e = S.spawnEnemy(g, 'skeleton', h.x + 120, h.y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.riseT = 0;
      h.hp = h.maxHp * 0.5; step(g, 6); const half = g.stasisT;
      const shot = { kind: 'bolt', x: h.x - 100, y: h.y - 60, vx: 60, vy: 0, r: 2, dmg: 0, t: 0, life: 9 }; g.hazards.push(shot);
      const ex0 = e.x, sx0 = shot.x; step(g, 30); const free = [ex0 - e.x, shot.x - sx0];
      h.hp = h.maxHp * 0.3; step(g, 1); const on = +g.stasisT.toFixed(2), cd = +g.stasisCd.toFixed(1);
      const ex1 = e.x, sx1 = shot.x, hy1 = h.y; step(g, 30, { x: 0, y: -1 }); const held = [ex1 - e.x, shot.x - sx1], walked = Math.round(hy1 - h.y);
      step(g, 150); const after = [g.stasisT, g.stasisN];
      return { half, on, cd, k: [+(held[0] / free[0]).toFixed(1), +(held[1] / free[1]).toFixed(1)], after: after.join(), walked };
    };
    const r = { none: run(0), one: run(1), ev: [ev.stasisin, ev.stasisout].join() };
    const five = mk(5); five.h.hp = five.h.maxHp * 0.2; step(five.g, 1); r.five = [+five.g.stasisT.toFixed(2), +five.g.stasisCd.toFixed(1)].join();
    { const live = (S.game || {}).stats; r.card = live ? stasisText({ ...live, stasis: 1 }) + '|' + stasisText({ ...live, stasis: 5 }) : '-'; }
    r.icon = !!S.renderer.iconURL('iStasis', 3);
    return r;
  });
  check('Застывший миг: при половине здоровья ничего, при 30% время врагов на 2,5 с почти встаёт (скелет и выстрел движутся в 0,3 скорости), потом идёт снова и предмет ждёт минуту; на пятом уровне 3,5 с раз в 36 с; без предмета ничего',
    stasisCk.none.half === 0 && stasisCk.none.on === 0 && stasisCk.none.k.join() === '1,1' && stasisCk.one.half === 0 && /^2\.(5|4[89])$/.test(String(stasisCk.one.on)) && stasisCk.one.cd === 60 && stasisCk.one.walked === stasisCk.none.walked && stasisCk.one.walked > 20
      && stasisCk.one.k.join() === '0.3,0.3' && stasisCk.one.after === '0,1' && stasisCk.ev === '1,1' && /^3\.(5|4[89]),36$/.test(stasisCk.five)
      && stasisCk.card === '2,5 с раз в 60 с|3,5 с раз в 36 с' && stasisCk.icon, JSON.stringify(stasisCk));
  // Волчий капкан: running right for 10 s with the trap at the first level, a trap is set every 2.5 s, 6 behind the
  // hero's feet (5 behind where he set off, as he has stepped on by then): 4 traps; at the fifth level, every 1.3 s and
  // no more than 8 armed. A skeleton walking onto a trap springs it:
  // 16 damage (±10%), held still 1.2 s (it doesn't step; a blow on it meanwhile strikes half as hard again), then walks on;
  // the trap opens and is set once more (3 bites in all). A guardian is only
  // wounded, a bat flies over, an armed trap nobody stepped on rusts away after 16 s. Without the item no traps (own states)
  const wolfT = await game(() => {
    const S = window.__sr, F = S.CONFIG.bog.foot, mk = lv => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9;
      for (let L = 1; L <= lv; L++) S.applyUpgrade(g, { kind: 'passive', id: 'trap', level: L });
      g.stats.crit = -1;
      return { g, h };
    }, step = (g, n, inp) => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); };
    const foe = (g, type, x, y, sp) => { const e = S.spawnEnemy(g, type, x, y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = sp; e.y = y - e.r * 0.6; return e; };   // feet at y
    const r = {};
    { const { g, h } = mk(1), x0 = h.x, y0 = h.y; step(g, 600, { x: 1, y: 0 });
      r.set = [g.trapsSet, g.traps.filter(k => k.armed).length, Math.round(g.traps[0].x - x0), Math.round(g.traps[0].y - y0 - F), Math.round(g.traps[1].x - g.traps[0].x)].join(); }
    { const { g } = mk(5); let most = 0; for (let i = 0; i < 40 * 4; i++) { step(g, 15, { x: Math.cos(i * 0.05), y: Math.sin(i * 0.05) }); most = Math.max(most, g.traps.filter(k => k.armed).length); }
      r.five = [g.trapsSet > 14, most, g.traps.filter(k => k.armed).length].join(); }
    { const { g, h } = mk(1); step(g, 3, { x: 1, y: 0 }); step(g, 30); const k = g.traps[0];
      const e = foe(g, 'skeleton', k.x - 1, k.y, 30); step(g, 1);
      r.snap = [g.trapsSprung, g.trapsHeld, Math.round(1e4 - e.hp) >= 14 && Math.round(1e4 - e.hp) <= 18, k.armed].join();
      const x0 = e.x, y0 = e.y; step(g, 60); r.held = [Math.hypot(e.x - x0, e.y - y0) < 0.5, e.trapT > 0, !k.open].join();
      const hp1 = e.hp; S.damageEnemy(g, e, 100, 0, 0, 0); r.frail = Math.round(hp1 - e.hp);
      step(g, 18); const x1 = e.x; step(g, 30); r.free = Math.abs(e.x - x1) > 5;
      step(g, 30); r.again = [g.traps.length, g.traps[0].armed, g.traps[0].bites].join(); }
    { const { g } = mk(1); step(g, 3, { x: 1, y: 0 }); step(g, 30); const k = g.traps[0];
      const b = foe(g, 'golem', k.x, k.y, 20); b.boss = true; step(g, 1); r.boss = [g.trapsSprung, g.trapsHeld, 1e4 - b.hp > 10, !(b.trapT > 0)].join(); }
    { const { g } = mk(1); step(g, 3, { x: 1, y: 0 }); step(g, 30); const k = g.traps[0];
      const bat = foe(g, 'bat', k.x - 30, k.y, 60); let near = 1e9; for (let i = 0; i < 90; i++) { step(g, 1); near = Math.min(near, Math.abs(bat.x - k.x)); }
      r.bat = [g.trapsSprung, near < 3].join(); bat.dead = true; step(g, 60 * 16); r.rust = [g.trapsRusted, g.traps.length].join(); }
    { const { g } = mk(0); step(g, 600, { x: 1, y: 0 }); r.none = g.trapsSet + g.traps.length; }
    r.look = [S.renderer.sprite('trap', 0).width, S.renderer.sprite('trap', 1).width, S.renderer.sprite('iTrap', 0).width, S.PASSIVES.trap.max].join();
    return r;
  });
  check('Волчий капкан: пока бежишь, за тобой капкан раз в 2,5 с; наступивший скелет ранен и стоит 1,2 с, удары по нему на 50% сильнее, капкан снова взводится; страж только ранен, мышь пролетает, капкан ржавеет за 16 с',
    wolfT.set === '4,4,-5,0,146' && wolfT.five === 'true,8,8' && wolfT.snap === '1,1,true,false' && wolfT.held === 'true,true,true' && wolfT.free === true
      && wolfT.again === '1,true,1' && wolfT.frail >= 135 && wolfT.frail <= 165 && wolfT.boss === '1,0,true,true' && wolfT.bat === '0,true' && wolfT.rust === '1,0' && wolfT.none === 0 && /^(17|15),(17|15),1[5-9],5$/.test(wolfT.look), JSON.stringify(wolfT));
  // Чаша мудреца: with the cup at the fifth level about 40% of the crystals count twice (600 crystals of 1 in a row: the
  // xp is 600 plus one for each double, 204–276 doubles), and the gold twin with its chime comes at most once in 0.12 s;
  // without the cup every crystal counts once (own states)
  const sageT = await game(() => {
    const S = window.__sr, run = lv => {
      const g = createGame(7, { map: 'forest', god: true }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.weapons.length = 0;
      for (let i = 1; i <= lv; i++) S.applyUpgrade(g, { kind: 'passive', id: 'chalice', level: i });
      g.xpNext = 1e9;
      let ev = 0, gap = 1e9, last = -1e9;
      for (let i = 0; i < 600; i++) {
        g.gems.push({ x: h.x + 1, y: h.y, v: 1, born: g.t }); g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        if (g.events.includes('sagedouble')) { ev++; gap = Math.min(gap, g.t - last); last = g.t; }
      }
      return { xp: Math.round(g.xp), doubles: g.sageDoubles, ev, gap: +gap.toFixed(3), sage: g.stats.sage, fx: g.fx.filter(f => f.type === 'sage').length };
    };
    return { off: run(0), on: run(5), icon: !!S.renderer.iconURL('iChalice', 3), max: S.PASSIVES.chalice.max };
  });
  check('Чаша мудреца: на пятом уровне около 40% кристаллов засчитываются дважды, «×2» и звон не чаще раза в 0,12 с; без чаши каждый один раз',
    sageT.off.xp === 600 && sageT.off.doubles === 0 && sageT.off.ev === 0 && sageT.on.sage === 0.4 && sageT.on.xp === 600 + sageT.on.doubles
      && sageT.on.doubles >= 204 && sageT.on.doubles <= 276 && sageT.on.ev > 20 && sageT.on.ev <= 76 && sageT.on.gap >= 0.119
      && sageT.icon && sageT.max === 5, JSON.stringify(sageT));
  // Огниво: at the fifth level a fifth of the blows set the foe alight; a lit foe burns 3 s at 0.3 of the blow every 0.5 s,
  // for the weapon that struck (the rng pinned at 0: a blow of 100 lands as 90, its burn 27 a tick, landing as 24); a scorch never strikes a
  // spark, a stronger fire is kept, one that dies alight sets its neighbours alight; with no item no extra rng is drawn
  const flintT = await game(() => {
    const S = window.__sr, mk = lv => {
      const g = createGame(7, { map: 'forest', god: true }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.weapons.length = 0; g.stats.crit = -1;
      for (let i = 1; i <= lv; i++) S.applyUpgrade(g, { kind: 'passive', id: 'flint', level: i });
      g.stats.crit = -1;
      const foe = (type, dx, dy, hp) => { const e = S.spawnEnemy(g, type, h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; if (hp) e.hp = e.maxHp = hp; return e; };
      return { g, h, foe };
    };
    const r = {};
    { const { g, foe } = mk(5), list = [foe('troll', 80, 0, 1e6), foe('troll', -80, 0, 1e6), foe('troll', 0, 80, 1e6)];
      g.dmgSrc = 'bolt'; for (let i = 0; i < 300; i++) { const e = list[i % 3]; e.burnT = 0; S.damageEnemy(g, e, 20, 0, 0, 0); } g.dmgSrc = null;
      r.lit = g.flintLit; r.ignite = +g.stats.ignite.toFixed(2); }
    { const { g, foe } = mk(1), e = foe('troll', 80, 0, 1e6); g.rng = () => 0;
      g.dmgSrc = 'bolt'; S.damageEnemy(g, e, 100, 0, 0, 0); g.dmgSrc = null;
      r.burn = [+e.burnT.toFixed(2), +e.burnDmg.toFixed(1), e.burnSrc].join();
      for (let i = 0; i < 60 * 3.2; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      r.bolt = Math.round(g.dmgBy.bolt); r.out = !(e.burnT > 0);
      const f = foe('troll', -80, 0, 1e6); g.softHit = true; S.damageEnemy(g, f, 100, 0, 0, 0); g.softHit = false; r.scorch = !(f.burnT > 0);
      const k = foe('troll', 0, 80, 1e6); k.burnT = 3; k.burnDmg = 500; S.damageEnemy(g, k, 100, 0, 0, 0); r.kept = k.burnDmg;
      const a = foe('skeleton', 60, -60, 30), b = foe('skeleton', 70, -60, 1e6), c = foe('skeleton', 60, -50, 1e6);
      S.stepGame(g, 1 / 60, { x: 0, y: 0 }); S.damageEnemy(g, a, 100, 0, 0, 0); r.spread = [a.dead, b.burnT > 0, c.burnT > 0].join(); r.fx = g.fx.some(x => x.type === 'flint'); }
    { const draws = lv => { const { g, foe } = mk(lv), e = foe('troll', 80, 0, 1e6), rng = g.rng; let n = 0; g.rng = () => (n++, rng()); S.damageEnemy(g, e, 20, 0, 0, 0); return n; };
      r.draws = draws(0) + '/' + draws(1); }
    r.icon = !!S.renderer.iconURL('iFlint', 3); r.max = S.PASSIVES.flint.max;
    return r;
  });
  check('Огниво: на пятом уровне удар поджигает в пятой части случаев; враг горит 3 секунды по 0,3 удара за тик для того оружия, что ударило; ожог не высекает искру, сильный огонь не гаснет, сгоревший поджигает соседей',
    flintT.ignite === 0.2 && flintT.lit >= 35 && flintT.lit <= 85 && flintT.burn === '3,27,bolt' && flintT.bolt === 90 + 24 * 6 && flintT.out && flintT.scorch
      && flintT.kept === 500 && flintT.spread === 'true,true,true' && flintT.fx && flintT.draws === '2/3' && flintT.icon && flintT.max === 5, JSON.stringify(flintT));
  // Лисий хвост: at the fifth level a quarter of the foes' blows miss (400 bites of 10: about 100 miss, the rest land in
  // full); a blow that is not a foe's (a falling star) always lands; a dodge leaves the hero out of reach 0.4 s, sends him
  // off a quarter faster for 0.8 s and shows a whisk of the tail; without the item no luck is drawn (own states)
  const foxT = await game(() => {
    const S = window.__sr, mk = lv => {
      const g = createGame(4, { map: 'forest' }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9;
      if (lv) S.applyUpgrade(g, { kind: 'passive', id: 'foxtail', level: lv });
      h.maxHp = h.hp = 1e6; return { g, h };
    };
    const r = {};
    { const { g, h } = mk(5); r.evade = g.stats.evade;
      const hp0 = h.hp; let missed = 0;
      for (let i = 0; i < 400; i++) { h.iframes = 0; if (!hurtHero(g, 10, 'skeleton', h.x + 10, h.y)) missed++; }
      r.missed = missed; r.lost = Math.round(hp0 - h.hp); r.dodges = g.foxDodges;
      const hp1 = h.hp; let starMiss = 0;
      for (let i = 0; i < 100; i++) { h.iframes = 0; if (!hurtHero(g, 10, 'meteor')) starMiss++; }
      r.star = [starMiss, Math.round(hp1 - h.hp)].join();
      h.iframes = 0; g.foxT = 0; let n = 0; while (hurtHero(g, 10, 'skeleton', h.x + 10, h.y) && n++ < 200) h.iframes = 0;
      r.after = [+h.iframes.toFixed(2), +g.foxT.toFixed(2), g.foxSide].join(); r.fx = g.fx.some(f => f.type === 'foxdodge'); r.ev = g.events.includes('foxdodge');
      const x0 = h.x; for (let i = 0; i < 18; i++) S.stepGame(g, 1 / 60, { x: 1, y: 0 }); const fast = h.x - x0;
      g.foxT = 0; const x1 = h.x; for (let i = 0; i < 18; i++) S.stepGame(g, 1 / 60, { x: 1, y: 0 }); const plain = h.x - x1;
      r.speed = +(fast / plain).toFixed(2); }
    { const draws = lv => { const { g, h } = mk(lv), rng = g.rng; let n = 0; g.rng = () => (n++, rng()); h.iframes = 0; hurtHero(g, 10, 'skeleton'); return n; };
      r.draws = draws(0) + '/' + draws(1); }
    r.icon = !!S.renderer.iconURL('iFoxtail', 3); r.max = S.PASSIVES.foxtail.max;
    return r;
  });
  check('Лисий хвост: на пятом уровне четверть ударов врагов проходит мимо, остальные бьют в полную силу; чужой удар (звезда) бьёт всегда; после уворота герой недосягаем 0,4 с и бежит на четверть быстрее',
    foxT.evade === 0.25 && foxT.missed >= 70 && foxT.missed <= 130 && foxT.dodges === foxT.missed && foxT.lost === (400 - foxT.missed) * 10
      && foxT.star === '0,1000' && foxT.after === '0.4,0.8,-1' && foxT.fx && foxT.ev && foxT.speed >= 1.2 && foxT.speed <= 1.3
      && foxT.draws === '0/1' && foxT.icon && foxT.max === 5, JSON.stringify(foxT));
  // Страшная личина: at the fifth level a foe right up close takes fright three times in ten (one try every 0.5 s); scared,
  // it runs from the hero 1.3 times its pace and bites no one for 1.6 s, then cannot be scared for 4 s more; a guardian,
  // an elite or a boar winding up never takes fright; without the item no luck is drawn
  const dreadT = await game(() => {
    const S = window.__sr, mk = lv => {
      const g = createGame(4, { map: 'forest' }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.regen = 0;
      if (lv) S.applyUpgrade(g, { kind: 'passive', id: 'dread', level: lv });
      return { g, h };
    };
    const r = {};
    { const { g, h } = mk(5); r.dread = g.stats.dread; let n = 0;
      for (let i = 0; i < 300; i++) { const e = S.spawnEnemy(g, 'skeleton', h.x + 10, h.y); dreadSystem(g); if (e.fearT > 0) n++; e.dead = true; g.enemies.length = 0; }
      r.scared = n; r.count = g.frights; r.fx = g.fx.some(f => f.type === 'fright'); r.ev = g.events.includes('fright'); }
    { const { g, h } = mk(5), rng = g.rng; let force = true; g.rng = () => force ? 0 : rng();
      const e = S.spawnEnemy(g, 'skeleton', h.x + 10, h.y); dreadSystem(g); force = false;
      const d0 = Math.hypot(e.x - h.x, e.y - h.y); for (let i = 0; i < 30; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = 0; h.y = 0; }
      const run = Math.hypot(e.x - h.x, e.y - h.y) - d0;
      e.fearT = 0; e.dreadAt = 1e9; e.x = h.x + 60; e.y = h.y; const d1 = 60; for (let i = 0; i < 30; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = 0; h.y = 0; }
      r.pace = +(run / (d1 - Math.hypot(e.x - h.x, e.y - h.y))).toFixed(2);
      // no bite while scared, even right on top of him; a bite once it is over
      e.speed = 0; e.x = h.x + 2; e.y = h.y; e.fearT = 1; h.iframes = 0; const hp0 = h.hp;
      for (let i = 0; i < 50; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = 0; h.y = 0; e.x = 2; e.y = 0; }
      r.bit = [Math.round(hp0 - h.hp) > 0, e.fearT > 0].join();
      const hp1 = h.hp; for (let i = 0; i < 20; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = 0; h.y = 0; e.x = 2; e.y = 0; }
      r.bitAfter = h.hp < hp1;
      // rest: a scared foe is not scared again for 1.6 + 4 s
      const f = S.spawnEnemy(g, 'skeleton', h.x - 10, h.y); f.dmg = 0; f.speed = 0; force = true; dreadSystem(g); const t0 = g.t; f.fearT = 0;
      let again = -1; for (let i = 0; i < 7 * 60 && again < 0; i++) { dreadSystem(g); if (f.fearT > 0) again = +(g.t - t0).toFixed(1); g.t += 1 / 60; }
      r.rest = again; force = false;
      // never a guardian, an elite or a boar winding up
      const boss = S.spawnEnemy(g, 'golem', h.x, h.y + 10), el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x, h.y - 10), 'swift'), boar = S.spawnEnemy(g, 'boar', h.x + 8, h.y + 8);
      boar.state = 'windup'; force = true; dreadSystem(g); force = false;
      r.never = [boss.fearT || 0, el.fearT || 0, boar.fearT || 0].join(); }
    { const draws = lv => { const { g, h } = mk(lv), rng = g.rng; S.spawnEnemy(g, 'skeleton', h.x + 10, h.y); let n = 0; g.rng = () => (n++, rng()); S.stepGame(g, 1 / 60, { x: 0, y: 0 }); return n; };
      r.draws = draws(1) - draws(0); }
    r.icon = !!S.renderer.iconURL('iDread', 3); r.max = S.PASSIVES.dread.max;
    return r;
  });
  check('Страшная личина: на пятом уровне враг вплотную пугается в трёх случаях из десяти; испуганный бежит прочь в 1,3 раза быстрее и не кусает 1,6 секунды, потом 4 секунды не пугается; страж, элита и вепрь на замахе не пугаются; без предмета удача не тянется',
    dreadT.dread === 0.3 && dreadT.scared >= 65 && dreadT.scared <= 115 && dreadT.count === dreadT.scared && dreadT.fx && dreadT.ev && dreadT.pace >= 1.2 && dreadT.pace <= 1.4
      && dreadT.bit === 'false,true' && dreadT.bitAfter && dreadT.rest === 5.6 && dreadT.never === '0,0,0' && dreadT.draws === 1 && dreadT.icon && dreadT.max === 5, JSON.stringify(dreadT));
  // Калёный наконечник: at the fifth level a magic-bow arrow that would stop in a foe flies on through it half the time,
  // a quarter of its first damage harder each time, three more foes at most (a row of six: one hit about half the time, four about one in eight, never five); a captive
  // archer's arrow never does; the item draws luck only when a shot would stop (one with pierce to spare draws none)
  const temperT = await game(() => {
    const S = window.__sr, mk = lv => {
      const g = createGame(6, { map: 'forest' }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1;
      if (lv) S.applyUpgrade(g, { kind: 'passive', id: 'temper', level: lv });
      return { g, h };
    };
    const shoot = (g, h, extra) => {
      g.enemies.length = 0; g.projectiles.length = 0; const row = [];
      for (let i = 0; i < 6; i++) { const e = S.spawnEnemy(g, 'skeleton', h.x + 30 + i * 14, h.y); e.hp = e.maxHp = 1e6; e.speed = 0; e.dmg = 0; row.push(e); }
      g.projectiles.push({ kind: 'bolt', x: h.x + 10, y: h.y, vx: 200, vy: 0, dmg: 1, pierce: 1, r: 3, life: 2, hit: new Set(), kb: 0, ...extra });
      for (let i = 0; i < 80 && g.projectiles.length; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = 0; h.y = 0; }
      return row.filter(e => e.hp < 1e6).length;
    };
    const r = {};
    { const { g, h } = mk(5); r.temper = g.stats.temper; const hist = [0, 0, 0, 0, 0, 0, 0]; let fx = false, ev = false;
      for (let i = 0; i < 400; i++) { hist[shoot(g, h)]++; fx = fx || g.fx.some(f => f.type === 'temper'); }
      r.hist = hist.join(); r.one = hist[1]; r.four = hist[4]; r.more = hist[5] + hist[6] + hist[0]; r.count = g.tempers; r.best = g.temperBest; r.fx = fx;
      const rng = g.rng; g.rng = () => 0;
      ev = (() => { g.enemies.length = 0; g.projectiles.length = 0; const e = S.spawnEnemy(g, 'skeleton', h.x + 30, h.y); e.hp = e.maxHp = 1e6; e.speed = 0; e.dmg = 0;
        g.projectiles.push({ kind: 'bolt', x: h.x + 10, y: h.y, vx: 200, vy: 0, dmg: 1, pierce: 1, r: 3, life: 2, hit: new Set(), kb: 0 }); g.temperFxAt = -1e9;
        for (let i = 0; i < 30; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = 0; h.y = 0; if (g.events.includes('temper')) return true; } return false; })();
      r.ev = ev;
      r.ally = shoot(g, h, { ally: true });   // a captive archer's arrow: stops in the first even with the luck pinned
      r.pinned = shoot(g, h, { dmg: 100 });   // and a bow's arrow with the luck pinned goes through three more, a quarter harder each time
      const lost = g.enemies.slice(0, 4).map(e => 1e6 - e.hp); r.heat = lost.map(x => +(x / lost[0]).toFixed(2)).join();
      g.rng = rng; }
    { const draws = lv => { const { g, h } = mk(lv), rng = g.rng; const e = S.spawnEnemy(g, 'skeleton', h.x + 30, h.y); e.hp = e.maxHp = 1e6; e.speed = 0; e.dmg = 0;
        g.projectiles.push({ kind: 'bolt', x: h.x + 10, y: h.y, vx: 200, vy: 0, dmg: 1, pierce: 2, r: 3, life: 2, hit: new Set(), kb: 0 });
        let n = 0; g.rng = () => (n++, rng()); for (let i = 0; i < 20; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); return n; };
      r.draws = [draws(1) - draws(0)].join(); }   // a shot with pierce to spare draws no luck
    r.icon = !!S.renderer.iconURL('iTemper', 3); r.max = S.PASSIVES.temper.max;
    return r;
  });
  check('Калёный наконечник: на пятом уровне стрела, что застряла бы во враге, в половине случаев летит дальше и бьёт на четверть сильнее за каждый пробой, не больше трёх врагов сверху; стрела пленного стрелка не летит дальше; без запаса пробоя удача не тянется',
    temperT.temper === 0.5 && temperT.one >= 160 && temperT.one <= 240 && temperT.four >= 25 && temperT.four <= 80 && temperT.more === 0 && temperT.best === 3
      && temperT.count > 300 && temperT.fx && temperT.ev && temperT.ally === 1 && temperT.pinned === 4 && temperT.heat === '1,1.25,1.5,1.75' && temperT.draws === '0' && temperT.icon && temperT.max === 5, JSON.stringify(temperT));
  // Искра в склянке: a blow that fells a foe with damage to spare throws a share of what is left (25% a level) at the
  // nearest other foe within 46 as a spark: it strikes 0.07 s later as it is (might not counted twice, no crit), for the
  // weapon that struck; a spark that fells its foe throws one on, three in a chain at most; none past reach, none below 1;
  // a spark whose foe fell first turns once to another foe close by
  const spillT = await game(() => {
    const S = window.__sr, mk = lv => {
      const g = createGame(6, { map: 'forest' }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9;
      if (lv) S.applyUpgrade(g, { kind: 'passive', id: 'spill', level: lv });
      g.rng = () => 0.5;   // ±10% lands on ×1
      return { g, h };
    };
    const foe = (g, x, y, hp) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.hp = e.maxHp = hp; e.speed = 0; e.dmg = 0; return e; };
    const step = (g, h, n) => { const ev = []; for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = 0; h.y = 0; ev.push(...g.events); } return ev; };
    const hit = (g, e, d) => { g.dmgSrc = 'bolt'; g.softHit = false; S.damageEnemy(g, e, d, 1, 0, 0); g.dmgSrc = null; };
    const r = {};
    { const { g, h } = mk(5); const v = foe(g, 40, 0, 10), b = foe(g, 60, 0, 1e6), c = foe(g, 120, 0, 1e6); step(g, h, 1);
      g.events.length = 0; hit(g, v, 40); r.thrown = g.joltN; r.flying = g.jolts.length; r.ev = g.events.includes('jolt'); step(g, h, 6);
      r.b = 1e6 - b.hp; r.c = 1e6 - c.hp; r.arc = g.fx.some(f => f.type === 'joltarc'); r.num = g.fx.some(f => f.type === 'num' && f.jolt && f.v === 38);
      r.dealt = g.joltDmg; r.bolt = Math.round(g.dmgBy.bolt); r.stat = g.stats.spill; }
    { const { g, h } = mk(5); g.stats.might = 2; const v = foe(g, 40, 0, 10), b = foe(g, 60, 0, 1e6); step(g, h, 1); hit(g, v, 40); step(g, h, 6); r.might2 = 1e6 - b.hp; }
    { const { g, h } = mk(5); const row = [foe(g, 40, 0, 10), foe(g, 60, 0, 20), foe(g, 80, 0, 20), foe(g, 100, 0, 20), foe(g, 120, 0, 1e6)]; step(g, h, 1);
      hit(g, row[0], 100); step(g, h, 30); r.chain = row.map(e => e.dead ? 'x' : Math.round(e.maxHp - e.hp)).join(); r.best = g.joltBest; r.kills = g.joltKills; r.n = g.joltN; }
    { const { g, h } = mk(1); const v = foe(g, 40, 0, 10), b = foe(g, 60, 0, 1e6); step(g, h, 1); hit(g, v, 50); step(g, h, 6); r.lv1 = 1e6 - b.hp;
      const v2 = foe(g, 40, 30, 10), b2 = foe(g, 60, 30, 1e6); step(g, h, 1); const n0 = g.joltN; hit(g, v2, 11); step(g, h, 6); r.small = g.joltN - n0 + ',' + (1e6 - b2.hp); }
    { const { g, h } = mk(5); const v = foe(g, 40, 0, 10), c = foe(g, 100, 0, 1e6); step(g, h, 1); hit(g, v, 40); step(g, h, 6); r.far = g.joltN + ',' + (1e6 - c.hp); }
    { const { g, h } = mk(0); const v = foe(g, 40, 0, 10), b = foe(g, 60, 0, 1e6); step(g, h, 1); hit(g, v, 40); step(g, h, 6); r.none = g.joltN + ',' + (1e6 - b.hp); }
    { const { g, h } = mk(5); const v = foe(g, 40, 0, 10), b = foe(g, 60, 0, 30), b2 = foe(g, 72, 10, 1e6); step(g, h, 1);
      hit(g, v, 40); b.dead = true; step(g, h, 12); r.turned = 1e6 - b2.hp; r.lost = g.joltLost; }
    r.icon = !!S.renderer.iconURL('iSpill', 3); r.max = S.PASSIVES.spill.max;
    return r;
  });
  check('Искра в склянке: остаток добивающего удара перескакивает искрой на ближнего соседа (25% за уровень), бьёт как есть, без второго множителя силы, и идёт в урон того же оружия; цепь не длиннее трёх, дальше 46 не прыгает',
    spillT.thrown === 1 && spillT.flying === 1 && spillT.b === 38 && spillT.c === 0 && spillT.ev && spillT.arc && spillT.num && spillT.dealt === 38 && spillT.bolt === 48 && spillT.stat === 1.25
      && spillT.might2 === 88 && spillT.chain === 'x,x,x,x,0' && spillT.best === 3 && spillT.kills === 3 && spillT.n === 3 && spillT.lv1 === 10 && spillT.small === '0,0' && spillT.far === '0,0'
      && spillT.none === '0,0' && spillT.turned === 38 && spillT.lost === 0 && spillT.icon && spillT.max === 5, JSON.stringify(spillT));
  // Гриб-пылевик: a cloud of spores at the nearest foe poisons the foes in its cone (one layer a cloud, three at most at the
  // first level), not the one behind the hero nor the one out of reach; three layers eat 10 × 3 a second (ticks of 15);
  // with no new cloud the poison wears off after 3.5 s. Грибница puffs all round, and a poisoned foe takes 2% more a layer
  // from every blow (own states; the rng pinned at 0.5 so a blow of 100 lands as 100)
  const sporeT = await game(() => {
    const S = window.__sr, mk = id => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.weapons.length = 0; g.stats.crit = -1;
      S.applyUpgrade(g, { kind: 'weapon', id, level: 1 });
      const pins = [], foe = (dx, dy) => { const e = S.spawnEnemy(g, 'troll', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; pins.push([e, e.x, e.y]); return e; };
      return { g, h, pins, cone: [foe(26, 0), foe(38, 7), foe(50, -9)], back: foe(-40, 0), far: foe(150, 0) };
    };
    const step = (A, n, watch) => { const drops = []; for (let i = 0; i < n; i++) {   // the foes held in place: the puffs push them
      const hp = watch && watch.hp; A.g.events.length = 0; S.stepGame(A.g, 1 / 60, { x: 0, y: 0 });
      for (const [e, x, y] of A.pins) { e.x = x; e.y = y; e.kbx = e.kby = 0; }
      if (watch && watch.hp < hp) drops.push(Math.round(hp - watch.hp)); } return drops; };
    const A = mk('spores'), g = A.g;
    let n = 0; while (!g.sporePuffs && n++ < 200) step(A, 1);
    const one = { cone: A.cone.map(e => e.psn || 0).join(), back: A.back.psn || 0, far: A.far.psn || 0, hit: A.cone.map(e => Math.round(1e5 - e.hp)).join(), fx: g.fx.filter(f => f.type === 'spores').length };
    step(A, Math.round(60 * 1.8 * 3.2));
    const three = { cone: A.cone.map(e => e.psn || 0).join(), puffs: g.sporePuffs };
    g.weapons[0].cd = 99; const ticks = step(A, 60, A.cone[0]);
    step(A, Math.round(60 * 3.2)); const hp1 = A.cone[0].hp; step(A, 60); const off = { left: +A.cone[0].psnT.toFixed(2), lost: Math.round(hp1 - A.cone[0].hp) };
    const B = mk('mycel'), gb = B.g; let m = 0; while (!gb.sporePuffs && m++ < 200) step(B, 1);
    step(B, 60 * 6);
    const r0 = gb.rng; gb.rng = () => 0.5;
    const plain = S.spawnEnemy(gb, 'troll', B.h.x + 200, B.h.y); plain.speed = 0; plain.hp = plain.maxHp = 1e5;
    const hpA = B.back.hp, hpB = plain.hp; S.damageEnemy(gb, B.back, 100, 0, 0, 0); S.damageEnemy(gb, plain, 100, 0, 0, 0);
    gb.rng = r0;
    const ring = { back: B.back.psn, far: B.far.psn || 0, frail: Math.round(hpA - B.back.hp), plainHit: Math.round(hpB - plain.hp) };
    return { one, three, ticks: ticks.join(), off, ring, icons: !!S.renderer.iconURL('iSpores', 3) && !!S.renderer.iconURL('iMycel', 3) };
  });
  check('Гриб-пылевик травит врагов в облаке слоями (три на первом уровне), не задевает того, кто позади и далеко; яд тикает и выветривается; Грибница травит кругом и ослабляет',
    sporeT.one.cone === '1,1,1' && sporeT.one.back === 0 && sporeT.one.far === 0 && sporeT.one.hit.split(',').every(v => +v >= 9 && +v <= 11) && sporeT.one.fx === 1
      && sporeT.three.cone === '3,3,3' && sporeT.three.puffs >= 4 && /^1[3-7],1[3-7]$/.test(sporeT.ticks) && sporeT.off.left <= 0 && sporeT.off.lost === 0
      && sporeT.ring.back >= 4 && sporeT.ring.far === 0 && sporeT.ring.plainHit === 100 && sporeT.ring.frail === Math.round(100 * (1 + 0.02 * sporeT.ring.back)) && sporeT.icons,
    JSON.stringify(sporeT));
  // Фонарь душ: a foe that falls near the hero gives the lantern a soul (up to four at the first level), one far off does not;
  // a volley lets out one flame and every soul, and they home on the foe; the lantern then holds none. Негасимый фонарь
  // lets out three and the souls, its flames set the foe alight for that weapon, and a foe its flames fell gives a soul back.
  // The lantern swings across to the other shoulder when the hero turns (own states)
  const soulT = await game(() => {
    const S = window.__sr, mk = id => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.weapons.length = 0; g.stats.crit = -1;
      S.applyUpgrade(g, { kind: 'weapon', id, level: 1 });
      const foe = (dx, dy, hp) => { const e = S.spawnEnemy(g, 'troll', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = hp; return e; };
      const fell = e => S.damageEnemy(g, e, e.hp * 1.2 + 2, 0, 0, 0);
      return { g, h, w: g.weapons[0], foe, fell };
    };
    const r = {};
    { const A = mk('souls'), g = A.g, w = A.w;
      w.cd = 99; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const target = A.foe(40, 0, 1e5);
      A.fell(A.foe(30, 20, 50)); r.one = w.souls;
      A.fell(A.foe(150, 0, 50)); r.far = w.souls;
      for (let i = 0; i < 5; i++) A.fell(A.foe(-30, 10 + i * 9, 50));
      r.cap = w.souls; r.caught = g.soulsCaught; r.fxIn = g.fx.some(f => f.type === 'soulin');
      w.cd = 0; g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      r.flames = g.projectiles.filter(p => p.kind === 'soul').length; r.left = w.souls; r.ev = g.events.includes('soulvolley'); r.burst = g.fx.some(f => f.type === 'soulburst');
      w.cd = 99; const hp0 = target.hp; let n = 0;
      while (g.projectiles.some(p => p.kind === 'soul') && n++ < 240) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); target.x = A.h.x + 40; target.y = A.h.y; }
      r.hit = Math.round(hp0 - target.hp); r.burn = target.burnT > 0; r.hitFx = g.fx.some(f => f.type === 'soulhit');
      A.h.facing = 1; for (let i = 0; i < 60; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const x1 = w.lx - A.h.x; A.h.facing = -1; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const x2 = w.lx - A.h.x; for (let i = 0; i < 60; i++) { A.h.facing = -1; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); }
      r.swing = [x1, x2, w.lx - A.h.x].map(v => Math.round(v)).join();
      const st = (S.game || g).stats, am = st.amount; st.amount = 0;   // weaponLine counts the live run's mirror, not this state's
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'souls', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); st.amount = am; }
    { const A = mk('soulfire'), g = A.g, w = A.w;
      w.cd = 99; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const target = A.foe(40, 0, 1e5);
      A.fell(A.foe(30, 20, 50)); A.fell(A.foe(-30, 20, 50));
      w.cd = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      r.evoFlames = g.projectiles.filter(p => p.kind === 'soul').length;
      w.cd = 99; let n = 0;
      while (g.projectiles.some(p => p.kind === 'soul') && n++ < 240) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); target.x = A.h.x + 40; target.y = A.h.y; }
      r.evoBurn = [target.burnT > 0, target.burnSrc].join();
      target.hp = 1e5; const weak = A.foe(30, -10, 5); weak.hp = 5;
      w.souls = 0; w.cd = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); w.cd = 99; n = 0;
      while (!weak.dead && n++ < 240) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      r.back = [weak.dead, w.souls].join(); }
    r.icons = !!S.renderer.iconURL('iSouls', 3) && !!S.renderer.iconURL('iSoulfire', 3) && !!S.renderer.iconURL('soulLamp', 3) && !!S.renderer.iconURL('soulLampFire', 3);
    return r;
  });
  check('Фонарь душ: павший рядом враг даёт душу (до четырёх), дальний нет; залп выпускает огонёк и все души, и те находят врага; Негасимый фонарь поджигает и получает душу от своих жертв; фонарь переходит на другое плечо',
    soulT.one === 1 && soulT.far === 1 && soulT.cap === 4 && soulT.caught === 4 && soulT.fxIn && soulT.flames === 5 && soulT.left === 0 && soulT.ev && soulT.burst
      && soulT.hit >= 54 && soulT.hit <= 66 && !soulT.burn && soulT.hitFx && soulT.swing === '-8,-4,8'
      && soulT.card === 'Душ в залпе 4 → 6|Огонёк 12 → 17|Залп раз в 1,5 → 1,2 с|Огоньки 1 → 2|Огонёк 17 → 24 · Душ в залпе 6 → 8'
      && soulT.evoFlames === 5 && soulT.evoBurn === 'true,soulfire' && soulT.back === 'true,1' && soulT.icons, JSON.stringify(soulT));
  // Серебряная нить: a peg is thrown 34–62 out, 0.55–1.05 rad off the nearest foe's bearing, the next one to the other
  // side; two pegs hold one thread, three a closed triangle; a thread longer than 110 is none. A foe touching a thread makes
  // it ring: every foe on it is struck (22) and slowed, one beside it is not; the thread rests 0.45 s, then rings again. The
  // fourth peg pulls the oldest; a peg whose time is out goes. Поющая сеть ties every pair and throws the foes off the
  // thread, each to its own side; it comes from the thread at its peak with the bear paw (own states)
  const threadT = await game(() => {
    const S = window.__sr, mk = id => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.weapons.length = 0; g.stats.crit = -1;
      S.applyUpgrade(g, { kind: 'weapon', id, level: 1 });
      const pins = [], foe = (dx, dy) => { const e = S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; pins.push([e, e.x, e.y]); return e; };
      const peg = (n, dx, dy) => ({ n, x: h.x + dx, y: h.y + dy, x0: h.x, y0: h.y, age: 1, life: 5 });
      return { g, h, w: g.weapons[0], foe, peg, pins };
    };
    const st0 = (A, n, pin) => { for (let i = 0; i < n; i++) {   // `pin`: the foes held where they stand (the ring throws them)
      A.g.events.length = 0; S.stepGame(A.g, 1 / 60, { x: 0, y: 0 });
      if (pin) for (const [e, x, y] of A.pins) { e.x = x; e.y = y; e.kbx = e.kby = 0; } } };
    const r = {};
    { const A = mk('thread'), g = A.g, h = A.h, w = A.w, t = A.foe(90, 0);
      w.cd = 0; st0(A, 1);
      const off = q => { const d = Math.hypot(q.x - h.x, q.y - h.y), a = Math.atan2(q.y - h.y, q.x - h.x) - Math.atan2(t.y - h.y, t.x - h.x); return [d, a]; };
      const [d1, a1] = off(w.pegs[0]); r.first = [w.pegs.length, g.events.includes('pegthrow'), d1 >= 34 && d1 <= 62, Math.abs(a1) >= 0.55 && Math.abs(a1) <= 1.05].join();
      w.cd = 0; st0(A, 1); const [, a2] = off(w.pegs[1]); r.sides = Math.sign(a1) !== Math.sign(a2);
      t.dead = true; }
    { const A = mk('thread'), g = A.g, w = A.w;
      w.cd = 99; w.pegs = [A.peg(1, 40, -30), A.peg(2, 40, 30)]; w.tw = {}; w.n = 2;
      const on1 = A.foe(40, 0), on2 = A.foe(41, 18), beside = A.foe(58, 0);
      st0(A, 1, true); r.links = threadLinks(w, w.st, g.stats.area).length;
      r.ring = [g.threadTwangs, g.events.includes('twang'), g.fx.some(f => f.type === 'twang')].join();
      r.hit = [on1, on2, beside].map(e => Math.round(1e5 - e.hp)).join(); r.slow = [+on1.slowT.toFixed(2) >= 0.75, on1.slowBy, beside.slowT > 0].join();
      st0(A, 20, true); r.rest = g.threadTwangs; st0(A, 22, true); r.again = g.threadTwangs;
      w.pegs.push(A.peg(3, 80, 0)); w.n = 3; r.tri = threadLinks(w, w.st, g.stats.area).length;
      w.pegs[2].x += 200; r.far = threadLinks(w, w.st, g.stats.area).length; w.pegs[2].x -= 200;
      w.pegs[0].life = 0.01; st0(A, 1, true); r.gone = [w.pegs.map(q => q.n).join('/'), g.fx.some(f => f.type === 'pegout')].join();
      w.pegs.unshift(A.peg(4, -40, 0)); w.pegs.push(A.peg(5, 0, 40)); w.pegs.push(A.peg(6, 0, -40)); w.n = 6;
      w.cd = 0; st0(A, 1, true); r.count = [w.pegs.length, w.pegs.map(q => q.n).join('/')].join(':');
      const live = (S.game || g).stats, am = live.amount; live.amount = 0;   // weaponLine counts the live run's mirror
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'thread', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); live.amount = am; }
    { const A = mk('web'), g = A.g, w = A.w;
      w.cd = 99; w.pegs = [A.peg(1, 40, -30), A.peg(2, 40, 30), A.peg(3, 90, -30), A.peg(4, 90, 30)]; w.tw = {}; w.n = 4;
      r.web = threadLinks(w, w.st, g.stats.area).length;
      w.pegs = [A.peg(1, 40, -30), A.peg(2, 40, 30)];
      const left = A.foe(38, -8), right = A.foe(42, 8);
      st0(A, 1); r.throw = [left.kbx < 0, right.kbx > 0, Math.round(1e5 - left.hp) >= 34].join(); }
    { const g = createGame(4, { map: 'forest', god: true });
      g.weapons.length = 0; for (let L = 1; L <= 6; L++) S.applyUpgrade(g, { kind: 'weapon', id: 'thread', level: L });
      const before = getEvolutions(g).map(e => e.id).join(); S.applyUpgrade(g, { kind: 'passive', id: 'paw', level: 1 });
      r.evo = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    r.icons = !!S.renderer.iconURL('iThread', 3) && !!S.renderer.iconURL('iWeb', 3) && !!S.renderer.iconURL('peg', 3) && !!S.renderer.iconURL('pegGold', 3);
    return r;
  });
  check('Серебряная нить: колышки ложатся по обе стороны от врага, нить звенит от касания и ранит всех на ней, отдыхает и звенит снова; Поющая сеть связывает каждый с каждым и отбрасывает',
    threadT.first === '1,true,true,true' && threadT.sides && threadT.links === 1 && threadT.ring === '1,true,true'
      && /^(2[0-4]),(2[0-4]),0$/.test(threadT.hit) && threadT.slow === 'true,thread,false' && threadT.rest === 1 && threadT.again === 2
      && threadT.tri === 3 && threadT.far === 1 && threadT.gone === '2/3,true' && threadT.count === '3:5/6/7'
      && threadT.card === 'Колышки 3 → 4|Урон 22 → 29|Звенит раз в 0,45 → 0,35 с|Колышки 4 → 5 · Нить длиной 110 → 140|Урон 29 → 38'
      && threadT.web === 6 && threadT.throw === 'true,true,true' && threadT.evo === '-/web' && threadT.icons, JSON.stringify(threadT));
  // Чёрный ворон: the raven dives on the most wounded foe in reach (not a nearer untouched one, not one out of reach), pecks
  // it for 32 and finishes a plain foe left at 15% or less; the crystal it knocks out flies to the hero; an elite it pecks
  // but never finishes; a second raven at level 2; card numbers; Вещие вороны: with Чаша мудреца at max, and the crystal
  // they knock out counts twice
  const ravenT = await game(() => {
    const S = window.__sr, mk = id => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9;
      S.applyUpgrade(g, { kind: 'weapon', id, level: 1 }); g.stats.magnet = 0.01;
      const foe = (type, dx, dy, k) => { const e = S.spawnEnemy(g, type, h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp * k; return e; };
      return { g, h, w: g.weapons[0], foe };
    };
    const ev = {}, st0 = (g, n) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.stats.magnet = 0.01; for (const v of g.events) ev[v] = (ev[v] || 0) + 1; } };
    const r = {};
    { const A = mk('raven'), g = A.g, w = A.w;
      const troll = A.foe('troll', -60, 10, 0.6), near = A.foe('skeleton', 25, 0, 1), far = A.foe('skeleton', 0, 190, 0.1);
      for (let i = 0; i < 180 && !g.ravenPecks; i++) st0(g, 1);
      r.first = [g.ravenDives, g.ravenPecks, troll.maxHp * 0.6 - troll.hp, troll.dead, g.ravenExec, near.hp === near.maxHp, far.hp < far.maxHp * 0.11].map(v => typeof v === 'number' ? Math.round(v) : v).join();
      troll.hp = troll.maxHp * 0.5; w.ravens[0].cd = 0; g.ravenPecks = 0;   // 40: the peck (29–35) leaves 5–11, no more than 12
      let flew = false;
      for (let i = 0; i < 180 && !g.ravenPecks; i++) { st0(g, 1); if (g.gems.some(q => q.raven && q.mag)) flew = true; }
      r.exec = [troll.dead, g.ravenExec, ev.ravenexec || 0, g.fx.some(f => f.type === 'ravenexec')].join();
      for (let i = 0; i < 240 && g.gems.length; i++) st0(g, 1);
      r.gem = [flew, g.ravenGems, g.gems.length, g.xp > 0].join(); }
    { const A = mk('raven'), g = A.g; const el = A.foe('troll', 40, 0, 1); el.elite = true; el.hp = el.maxHp = 1000; el.hp = 100;
      for (let i = 0; i < 180 && !g.ravenPecks; i++) st0(g, 1);
      r.elite = [g.ravenPecks, g.ravenExec, el.dead].join(); }
    { const A = mk('raven'), g = A.g, w = A.w; S.applyUpgrade(g, { kind: 'weapon', id: 'raven', level: 2 }); st0(g, 1); r.two = w.ravens.length; }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'raven', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    { const g = createGame(4, { map: 'forest', god: true });
      g.weapons.length = 0; for (let L = 1; L <= 6; L++) S.applyUpgrade(g, { kind: 'weapon', id: 'raven', level: L });
      const before = getEvolutions(g).map(e => e.id).join(); for (let L = 1; L <= 5; L++) S.applyUpgrade(g, { kind: 'passive', id: 'chalice', level: L });
      r.evo = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const A = mk('seers'), g = A.g, w = A.w; A.foe('skeleton', 50, 0, 0.5);
      let got = null; for (let i = 0; i < 300 && !got; i++) { st0(g, 1); got = g.gems.find(q => q.raven) || null; }
      r.seers = [w.ravens.length, g.ravenGems, !!got && g.ravenSage > 0 && got.v === g.ravenSage * 2].join(); }
    r.icons = !!S.renderer.iconURL('iRaven', 3) && !!S.renderer.iconURL('iSeers', 3) && S.renderer.sprite('raven', 3).width > 10 && S.renderer.sprite('seer', 0).width > 10;
    return r;
  });
  check('Чёрный ворон: бросается на самого израненного врага рядом, клюёт на 32 и добивает простого, если осталось 15% и меньше; кристалл летит к герою; элиту не добивает; второй ворон; числа на карточках; Вещие вороны из ворона и Чаши мудреца, их кристалл вдвое',
    /^1,1,(2[89]|3[0-5]),false,0,true,true$/.test(ravenT.first) && ravenT.exec === 'true,1,1,true' && ravenT.gem === 'true,1,0,true'
      && ravenT.elite === '1,0,false' && ravenT.two === 2
      && ravenT.card === 'Вороны 1 → 2|Урон 32 → 40|Бросается раз в 0,8 → 0,6 с|Добивает раненых до 15 → 22%|Вороны 2 → 3 · Урон 40 → 48'
      && ravenT.evo === '-/seers' && ravenT.seers === '4,1,true' && ravenT.icons, JSON.stringify(ravenT));
  // Воздушный змей: with no foe near, running, the kite trails behind on its string; standing, the wind takes it round him;
  // a foe 60 off draws it out over that foe; a foe kept on the string is cut for 20 every 0.5 s (four times in 2 s), one at
  // the hero's own hand is not, one on the kite is; level 4 gives a second kite; card numbers; Драконий змей from the kite
  // and Страшная личина: its cut scares a plain foe off, not an elite; icons and sprites
  const kiteT = await game(() => {
    const S = window.__sr, mk = id => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9;
      S.applyUpgrade(g, { kind: 'weapon', id, level: 1 });
      return { g, h, w: g.weapons[0] };
    };
    const r = {}, ang = (k, h) => Math.atan2(k.y - h.y, k.x - h.x);
    { const A = mk('kite'), g = A.g, h = A.h, w = A.w, L = w.st.len;
      for (let i = 0; i < 120; i++) S.stepGame(g, 1 / 60, { x: 1, y: 0 });
      const k = w.kites[0], rx = k.x - h.x, d = Math.hypot(k.x - h.x, k.y - h.y);
      r.trail = rx <= -0.45 * L && d >= 0.7 * L && d <= L + 0.01;
      let turn = 0, a = ang(w.kites[0], h);
      for (let i = 0; i < 180; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); const b = ang(w.kites[0], h); turn += Math.atan2(Math.sin(b - a), Math.cos(b - a)); a = b; }
      r.still = turn >= 1; }
    { const A = mk('kite'), g = A.g, h = A.h, w = A.w;
      const e = S.spawnEnemy(g, 'skeleton', h.x + 60, h.y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0;
      for (let i = 0; i < 150; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const k = w.kites[0], d = Math.hypot(k.x - h.x, k.y - h.y), off = Math.abs(ang(k, h));
      r.over = [d >= 60 && d <= 80, off <= 1.1, g.kiteCuts > 0].join(); }
    const keep = (id, at, elite) => {   // a foe held at `at` of the way from the hero to the kite, every step, for 2 s
      const A = mk(id), g = A.g, h = A.h, w = A.w;
      for (let i = 0; i < 60; i++) S.stepGame(g, 1 / 60, { x: 1, y: 0 });
      const e = S.spawnEnemy(g, 'skeleton', h.x, h.y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; if (elite) e.elite = true;
      const out = { cuts: 0, first: 0, fear: false };
      for (let i = 0; i < 120; i++) {
        const k = w.kites[0]; e.x = h.x + (k.x - h.x) * at; e.y = h.y + (k.y - h.y) * at;
        const c0 = g.kiteCuts; g.events.length = 0; S.stepGame(g, 1 / 60, { x: 1, y: 0 });
        if (g.kiteCuts > c0) { out.cuts++; if (!out.first) out.first = 1e4 - e.hp; }
        if (g.kiteFrights) out.fear = true;
      }
      return out;
    };
    { const a = keep('kite', 0.6), b = keep('kite', 0.08), c = keep('kite', 1);
      r.cut = [a.cuts, a.first >= 18 && a.first <= 22, b.cuts, c.cuts].join(); }
    { const A = mk('kite'), g = A.g, w = A.w; for (let L = 2; L <= 4; L++) S.applyUpgrade(g, { kind: 'weapon', id: 'kite', level: L }); S.stepGame(g, 1 / 60, { x: 0, y: 0 }); r.two = w.kites.length; }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'kite', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    { const g = createGame(4, { map: 'forest', god: true });
      g.weapons.length = 0; for (let L = 1; L <= 6; L++) S.applyUpgrade(g, { kind: 'weapon', id: 'kite', level: L });
      const before = getEvolutions(g).map(e => e.id).join(); for (let L = 1; L <= 5; L++) S.applyUpgrade(g, { kind: 'passive', id: 'dread', level: L });
      r.evo = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const a = keep('dragonkite', 0.6), b = keep('dragonkite', 0.6, true); r.dragon = [a.cuts >= 5, a.fear, b.cuts >= 5, b.fear].join(); }
    r.icons = !!S.renderer.iconURL('iKite', 3) && !!S.renderer.iconURL('iDragonKite', 3) && S.renderer.sprite('kite', 1).height === 17 && S.renderer.sprite('dragonKite', 2).height === 17;
    return r;
  });
  check('Воздушный змей: без врагов на бегу змей летит позади, у стоящего ветер несёт его по кругу; к врагу в 60 шагах вылетает над ним; нитка режет врага на 20 раз в 0,5 с, у руки героя не режет, сам змей режет; второй змей; числа на карточках; Драконий змей из змея и Страшной личины пугает простого врага, но не элиту',
    kiteT.trail && kiteT.still && kiteT.over === 'true,true,true' && kiteT.cut === '4,true,0,4' && kiteT.two === 2
      && kiteT.card === 'Урон 20 → 26|Нитка длиной 80 → 94|Змеи 1 → 2|Режет врага раз в 0,5 → 0,38 с · Урон 26 → 32|Змеи 2 → 3 · Урон 32 → 40' && kiteT.evo === '-/dragonkite' && kiteT.dragon === 'true,true,true,false' && kiteT.icons, JSON.stringify(kiteT));
  // Частокол: a row of 5 stakes bursts up square across the way of the nearest walker, through its feet: it is run through
  // (twice the damage) and thrown out on the far side; pressing on the middle it is wounded every 0.5 s and held there,
  // and after 6 wounds the stake breaks and it walks through the gap. The hero walks through his own stakes, a bat flies
  // over, a guardian tramples them. Running alone, the row comes up 30 behind him; standing alone, none. After 5 s the
  // row is gone. Card numbers; Калёный острог from the stakes and Калёный наконечник: an arc round the hero, and a stake
  // that breaks bursts into splinters (own states)
  const stakesT = await game(() => {
    const S = window.__sr, F = S.CONFIG.bog.foot, mk = (id, lv) => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9;
      for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, x, y, sp) => { const e = S.spawnEnemy(g, type, x, y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = sp; e.y = y - e.r * 0.6; return e; };   // feet at y
    const step = (g, n, inp) => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); };
    const r = {};
    { const A = mk('stakes'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x - 60, h.y + F, 0), fx = e.x;
      step(g, 30); w.cd = 1e9;
      const k = g.stakes, xs = k.map(q => q.x), ys = k.map(q => q.y);
      r.row = [k.length, Math.max(...xs) - Math.min(...xs) < 0.01, Math.abs(Math.min(...xs) - fx) < 0.5, Math.round(Math.max(...ys) - Math.min(...ys))].join();
      r.risen = [g.stakeRisen, 1e4 - e.hp, e.x + e.r * 0.6 < Math.min(...xs) - 2.5].join();
      e.speed = 30; const hp0 = e.hp; let held = true, mid = k[2], firstHits = 0;
      for (let i = 0; i < 60 * 2.6; i++) { step(g, 1); if (e.x > mid.x - 2.5 - e.r * 0.6 + 0.01) held = false; if (i === 119) firstHits = g.stakeHits; }
      r.press = [held, firstHits, Math.round(hp0 - e.hp), mid.hp, g.stakeBroken].join();
      step(g, 60 * 1.2);
      r.broke = [g.stakeBroken, mid.dead, e.x > mid.x].join();
      step(g, 60 * 2); r.gone = g.stakes.length; }
    { const A = mk('stakes'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x - 60, h.y + F, 0);
      step(g, 30); w.cd = 1e9; e.x = h.x - 200; const rx = g.stakes[0].x; for (const k of g.stakes) k.life = 1e9;
      step(g, 120, { x: -1, y: 0 }); r.heroThrough = h.x < rx - 10;
      step(g, 120, { x: 1, y: 0 }); const b = foe(g, 'bat', rx - 20, g.stakes[2].y, 60); let bx = -1e9; for (let i = 0; i < 120; i++) { step(g, 1); bx = Math.max(bx, b.x); } r.batOver = bx > rx + 3;
      const gd = foe(g, 'golem', rx - 30, g.stakes[2].y - 12, 40); gd.boss = true; gd.x = rx - 30; step(g, 90); r.trod = [g.stakeTrod >= 1, gd.x > rx].join(); }
    { const A = mk('stakes'), g = A.g, h = A.h; let hx = 0;
      for (let i = 0; i < 40 && !g.stakeRows; i++) { hx = h.x; step(g, 1, { x: 1, y: 0 }); }
      const k = g.stakes; r.alone = [k.length, Math.round(k[2].x - hx), k.every(q => Math.abs(q.x - k[0].x) < 0.01)].join(); }
    { const A = mk('stakes'), g = A.g; step(g, 60); r.still = g.stakeRows; }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'stakes', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    { const A = mk('stakes', 6), g = A.g;
      const before = getEvolutions(g).map(e => e.id).join(); for (let L = 1; L <= 5; L++) S.applyUpgrade(g, { kind: 'passive', id: 'temper', level: L });
      r.evo = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const A = mk('stockade'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x - 50, h.y, 0), hx = h.x, hy = h.y + F;
      step(g, 40); w.cd = 1e9;
      const k = g.stakes, ds = k.map(q => Math.hypot(q.x - hx, q.y - hy)), as = k.map(q => Math.atan2(q.y - hy, q.x - hx));
      const span = Math.max(...as.map(a => Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI)))));
      r.arc = [k.length, Math.max(...ds) - Math.min(...ds) < 0.01, Math.round(ds[0]), span <= 1.751, k.every(q => q.hot)].join();
      const n = foe(g, 'skeleton', k[5].x + 4, k[5].y - 10, 0), hp0 = n.hp; k[5].hp = 1; e.x = k[5].x - 5; e.y = k[5].y - e.r * 0.6; e.speed = 30;
      step(g, 40); r.splinter = [k[5].dead, g.stakeSplint >= 1, n.hp < hp0].join(); }
    r.icons = !!S.renderer.iconURL('iStakes', 3) && !!S.renderer.iconURL('iStockade', 3) && S.renderer.sprite('stake', 4).height === 23 && S.renderer.sprite('stakeHot', 2).height === 23;
    return r;
  });
  check('Частокол: колья встают поперёк пути ближайшего врага и протыкают его, держат и ранят раз в 0,5 с, ломаются, герой проходит, летучие и страж нет; без врагов позади бегущего; числа на карточках; Калёный острог',
    stakesT.row === '5,true,true,32' && /^1,(2[5-9]|3[01]),true$/.test(stakesT.risen) && /^true,4,[67][0-9],1,0$/.test(stakesT.press) && stakesT.broke === '1,true,true'
      && stakesT.gone === 0 && stakesT.heroThrough && stakesT.batOver && stakesT.trod === 'true,true' && /^5,-(29|30|31),true$/.test(stakesT.alone) && stakesT.still === 0
      && stakesT.card === 'Урон 14 → 19|Колья 5 → 7|Встаёт раз в 2,5 → 2 с · Выдерживает ударов 6 → 9|+Урон 19 → 24|Колья 7 → 9 · Урон 24 → 29'
      && stakesT.evo === '-/stockade' && stakesT.arc === '11,true,50,true,true' && stakesT.splinter === 'true,true,true' && stakesT.icons, JSON.stringify(stakesT));
  // Зачарованные пузыри: a bubble floats out after the nearest foe and catches it: it hangs out of the fight (no steps),
  // squeezed every 0.4 s for a quarter of the blow, and after 1.6 s it bursts: the blow, a daze, and 60% of it splashing
  // a foe beside it. A guardian-sized or elite foe bursts it at once; a bubble that meets no one fades after 3.2 s.
  // Пенная гроздь (with Искра в склянке) bursts into three small bubbles that catch foes of their own
  const bubbleT = await game(() => {
    const S = window.__sr, mk = (id, lv) => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9;
      for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      g.stats.crit = -1;
      if (id === 'bubble' && !lv) g.weapons[0].st.count = 1;   // one bubble at a time, so each check watches one
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, x, y, sp) => { const e = S.spawnEnemy(g, type, x, y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = sp; return e; };
    const step = (g, n, inp) => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); };
    const r = {};
    { const A = mk('bubble'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x + 40, h.y, 0), by = foe(g, 'skeleton', h.x + 52, h.y + 4, 0);
      let blown = -1; for (let i = 0; i < 60 && blown < 0; i++) { step(g, 1); if (g.bubbleN) blown = +g.t.toFixed(2); }
      w.cd = 1e9; const b = g.bubbles[0], toward = b && b.vx > 0 && Math.abs(b.vy) < b.vx;
      let caught = -1; for (let i = 0; i < 120 && caught < 0; i++) { step(g, 1); if (e.bub) caught = +g.t.toFixed(2); }
      const hp0 = e.hp, hb0 = by.hp; e.speed = 40; const ex = e.x; step(g, 30);
      r.hang = [blown >= 0 && blown < 0.4, toward, caught > 0, !e.under, Math.abs(e.x - ex) < 0.01, g.bubbleSqueeze].join();
      for (let i = 0; i < 120 && e.bub; i++) step(g, 1);
      r.pop = [g.bubbleSqueeze, Math.round(hp0 - e.hp), !e.bub && !e.under, e.dazeT > 0.3, Math.round(hb0 - by.hp), g.bubblePops].join(); }
    { const A = mk('bubble'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x + 40, h.y, 0);
      for (let i = 0; i < 120 && !e.bub; i++) step(g, 1); w.cd = 1e9; step(g, 6); const hp0 = e.hp;
      S.damageEnemy(g, e, 5, 0, 0, 0); const still = !!e.bub; step(g, 1);
      r.hit = [still, !e.bub, g.bubblePops, Math.round(hp0 - e.hp)].join(); }
    { const A = mk('bubble'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x + 40, h.y, 0);
      for (let i = 0; i < 120 && !e.bub; i++) step(g, 1); w.cd = 1e9; e.hp = 2; step(g, 40);
      r.fell = [e.dead, !e.bub, g.bubblePops].join(); }
    { const A = mk('bubble'), g = A.g, h = A.h, w = A.w, el = S.makeElite(g, foe(g, 'skeleton', h.x + 40, h.y, 0), 'ward');
      el.hp = el.maxHp = 1e4; el.ward = el.wardMax = 0; const hp0 = el.hp; step(g, 60); w.cd = 1e9;
      r.big = [g.bubbleBurst, !el.bub, Math.round(hp0 - el.hp), g.bubbleCaught].join(); }
    { const A = mk('bubble'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x + 90, h.y, 0);
      for (let i = 0; i < 60 && !g.bubbleN; i++) step(g, 1); w.cd = 1e9; e.dead = true; g.enemies.length = 0;
      step(g, 60 * 3.4); r.fade = [g.bubbleFaded, g.bubbles.length, g.bubbleCaught].join(); }
    { const A = mk('froth'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x + 40, h.y, 0);
      for (const [dx, dy] of [[70, -30], [75, 35], [100, 0]]) foe(g, 'skeleton', h.x + dx, h.y + dy, 0);
      for (let i = 0; i < 40 && !g.bubbleN; i++) step(g, 1); w.cd = 1e9; while (g.bubbles.length > 1) g.bubbles.pop();
      step(g, 60 * 4.5); r.kids = [g.bubbleKids, g.bubbleCaught >= 3].join(); }
    { const A = mk('bubble', 6), g = A.g;
      const before = getEvolutions(g).map(e => e.id).join(); for (let L = 1; L <= 5; L++) S.applyUpgrade(g, { kind: 'passive', id: 'spill', level: L });
      r.evo = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'bubble', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    r.icons = !!S.renderer.iconURL('iBubble', 3) && !!S.renderer.iconURL('iFroth', 3);
    return r;
  });
  check('Зачарованные пузыри: пузырь летит к ближайшему врагу и ловит его, пойманный висит и не ходит, пузырь сжимает его и лопается через 1,6 с или от любого удара, брызги ранят соседа; крупного или элиту пузырь бьёт сразу; пустой тает; Пенная гроздь разлетается тремя пузырьками',
    /^true,true,true,true,true,1$/.test(bubbleT.hang) && /^3,(3[89]|4[0-6]),true,true,1[3-6],1$/.test(bubbleT.pop) && /^1,true,2[1-7],0$/.test(bubbleT.big)
      && /^true,true,1,(2[6-9]|3[0-2])$/.test(bubbleT.hit) && bubbleT.fell === 'true,true,1' && bubbleT.fade === '1,0,0' && bubbleT.kids === '3,true' && bubbleT.evo === '-/froth' && bubbleT.icons
      && bubbleT.card === 'Пузыри 2 → 3|Урон 24 → 30|Держит 1,6 → 2 с · Брызги шириной 20 → 24|Пузыри 3 → 4 · Урон 30 → 34|Пузыри раз в 2 → 1,5 с · Урон 34 → 40', JSON.stringify(bubbleT));
  // Аркан: the noose catches the nearest plain foe within reach (stands caught, out of reach), then it flies 50 further out
  // and lands for 40 (±10%); a foe in the ring there takes 80% and is dazed, one outside it is untouched. A throw that would
  // land off the screen lands 14 inside its edge. No elite, no big foe, no ghost is caught. Ловчий аркан (with the wolf
  // trap): the thrown foe lies bound 1,6 s (own states)
  const lassoT = await game(() => {
    const S = window.__sr, mk = (id, lv) => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9;
      for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      g.stats.crit = -1;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, x, y, sp) => { const e = S.spawnEnemy(g, type, x, y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = sp; e.riseT = 0; return e; };
    const step = (g, n, inp) => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); };
    const r = {};
    { const A = mk('lasso'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x + 40, h.y, 0), by = foe(g, 'skeleton', h.x + 92, h.y + 4, 0), far = foe(g, 'skeleton', h.x + 92, h.y + 30, 0);
      let caught = -1; for (let i = 0; i < 60 && caught < 0; i++) { step(g, 1); if (e.lasso) caught = +g.t.toFixed(2); }
      w.cd = 1e9; const held = [e.under, e.lasso && e.lasso.ph, Math.round(e.x - h.x)].join(':');
      const hp0 = e.hp, hb0 = by.hp, hf0 = far.hp;
      let landed = -1; for (let i = 0; i < 90 && landed < 0; i++) { step(g, 1); if (!e.lasso) landed = +(g.t - caught).toFixed(2); }
      r.throw = [caught >= 0 && caught < 0.4, held, landed, Math.round(e.x - h.x), !e.under, Math.round(hp0 - e.hp), Math.round(hb0 - by.hp), by.dazeT > 0.3, e.dazeT > 0.3, Math.round(hf0 - far.hp), g.lassoHits, g.lassoSplash].join(); }
    { const A = mk('lasso'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x + 40, h.y, 0), by = [0, 1, 2].map(i => foe(g, 'skeleton', h.x + 86 + i * 6, h.y - 4 + i * 4, 0));
      for (const o of [e, ...by]) o.hp = o.maxHp = 10;
      for (let i = 0; i < 60 && !e.lasso; i++) step(g, 1); w.cd = 1e9; step(g, 50);
      const n = g.gems.length, flying = g.gems.filter(x => x.mag).length; step(g, 120);
      r.gems = [g.lassoKills, n > 0 && flying === n, g.lassoGems === n, g.gems.length].join(); }
    { const A = mk('lasso'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x + 100, h.y, 0);
      for (let i = 0; i < 60 && !e.lasso; i++) step(g, 1); w.cd = 1e9; step(g, 60);
      r.edge = [Math.round(e.x - h.x), Math.round(g.view.w / 2 - 14)].join(); }
    { const A = mk('lasso'), g = A.g, h = A.h, el = S.makeElite(g, foe(g, 'skeleton', h.x + 30, h.y, 0), 'ward'), big = foe(g, 'golem', h.x - 40, h.y, 0), ghost = foe(g, 'wraith', h.x, h.y + 40, 0);
      el.ward = el.wardMax = 0; step(g, 90);
      r.skip = [g.lassoCaught, !el.lasso, !big.lasso, !ghost.lasso].join(); }
    { const A = mk('lasso', 6), g = A.g;
      const before = getEvolutions(g).map(e => e.id).join(); for (let L = 1; L <= 5; L++) S.applyUpgrade(g, { kind: 'passive', id: 'trap', level: L });
      r.evo = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const A = mk('noose'), g = A.g, h = A.h, w = A.w, e = foe(g, 'skeleton', h.x + 40, h.y, 0);
      for (let i = 0; i < 60 && !e.lasso; i++) step(g, 1); w.cd = 1e9;
      for (let i = 0; i < 90 && e.lasso; i++) step(g, 1);
      const bound = +e.trapT.toFixed(1); e.speed = 40; e.dazeT = 0; const ex = e.x; step(g, 30);
      r.bind = [bound, Math.abs(e.x - ex) < 0.01, g.lassoBound].join(); }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'lasso', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    r.icons = !!S.renderer.iconURL('iLasso', 3) && !!S.renderer.iconURL('iNoose', 3);
    return r;
  });
  check('Аркан: петля ловит ближнего врага, он висит недосягаемый и летит на 50 дальше; падая, ранен на 40, соседа в кругу ранит на 32 и оглушает, дальнего не трогает; кристаллы убитых падением летят к герою; за край экрана не бросает; элиту, крупного и призрака не ловит; Ловчий аркан связывает упавшего на 1,6 с',
    /^true,true:pull:40,0\.(6[7-9]|7),90,true,(3[6-9]|4[0-4]),(29|3[0-5]),true,true,0,1,1$/.test(lassoT.throw) && lassoT.gems === '4,true,true,0' && /^(\d+),\1$/.test(lassoT.edge) && lassoT.skip === '0,true,true,true'
      && lassoT.evo === '-/noose' && /^1\.6,true,1$/.test(lassoT.bind) && lassoT.icons
      && lassoT.card === 'Урон 40 → 50|Бросает на 50 → 62 · Круг 24 → 28|Арканы 1 → 2|Урон 50 → 62 · Бросок раз в 1,6 → 1,3 с|Арканы 2 → 3 · Урон 62 → 72', JSON.stringify(lassoT));
  // Гранёный венец: a crystal the hero picks up comes out of the crown as a shard, straight out the way it came in, and
  // strikes the first `pierce` foes on its way for 12 (±10%); a green one gives two shards, a red one three; they leave
  // one every 0.05 s, at most 24 wait, the rest are lost. Самоцветная диадема (with the weasel whistle): a foe a shard
  // fells sends its crystal home, and it comes out again as new shards (own states)
  const crownT = await game(() => {
    const S = window.__sr, mk = (id, lv) => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9;
      for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      g.stats.crit = -1; g.weapons[0].cd = 0;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, x, y, hp) => { const e = S.spawnEnemy(g, type, x, y); e.hp = e.maxHp = hp || 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const gem = (g, x, y, v) => g.gems.push({ x, y, v, vx: 0, vy: 0, mag: true, age: 0, born: g.t });
    const step = (g, n) => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); };
    const r = {};
    { const A = mk('crown'), g = A.g, h = A.h, a = foe(g, 'skeleton', h.x + 50, h.y), b = foe(g, 'skeleton', h.x + 64, h.y), c = foe(g, 'skeleton', h.x + 78, h.y), d = foe(g, 'skeleton', h.x - 50, h.y);
      gem(g, h.x + 16, h.y, 1);
      let n = 0; for (let i = 0; i < 30 && !g.crownShards; i++) { step(g, 1); n++; }
      const p = g.projectiles.find(o => o.kind === 'shard'), dir = p ? [Math.round(p.vx), Math.round(p.vy)].join(':') : '-';
      step(g, 40);
      r.one = [n <= 12, dir, g.crownShards, Math.round(1e4 - a.hp), Math.round(1e4 - b.hp), Math.round(1e4 - c.hp), Math.round(1e4 - d.hp), g.crownHits].join(); }
    r.cone = [0.4, 1].map(t => { const A = mk('crown'), g = A.g, h = A.h; foe(g, 'skeleton', h.x + Math.cos(t) * 60, h.y + 2 + Math.sin(t) * 60);
      gem(g, h.x + 16, h.y, 1); for (let i = 0; i < 30 && !g.crownShards; i++) step(g, 1);
      const p = g.projectiles.find(o => o.kind === 'shard'); return p ? +Math.atan2(p.vy, p.vx).toFixed(1) : '-'; }).join();
    { const A = mk('crown'), g = A.g, h = A.h;
      gem(g, h.x - 16, h.y, 5); gem(g, h.x - 18, h.y + 1, 12);
      step(g, 20); const q = g.weapons[0].q.length, out = g.crownShards, left = g.projectiles.filter(o => o.kind === 'shard').every(o => o.vx < 0);
      step(g, 30); r.tiers = [g.crownGems, out + q, g.crownShards, left].join(); }
    { const A = mk('crown'), g = A.g, h = A.h, w = A.w;
      for (let i = 0; i < 4; i++) gem(g, h.x + 3 + i * 0.1, h.y, 1);
      const at = []; let most = 0;
      for (let i = 1; i <= 16; i++) { const n0 = g.crownShards; step(g, 1); const d = g.crownShards - n0; most = Math.max(most, d); for (let k = 0; k < d; k++) at.push(i); }
      r.gap = [at.join(':'), most].join(); }
    { const A = mk('crown'), g = A.g, h = A.h, w = A.w;
      for (let i = 0; i < 30; i++) gem(g, h.x + 3, h.y + (i % 3) * 0.2, 1);
      step(g, 1); r.queue = [w.q.length + g.crownShards, g.crownLost].join(); }
    { const A = mk('crown', 6), g = A.g;
      const before = getEvolutions(g).map(e => e.id).join(); for (let L = 1; L <= 5; L++) S.applyUpgrade(g, { kind: 'passive', id: 'weasel', level: L });
      r.evo = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const A = mk('diadem'), g = A.g, h = A.h, e = foe(g, 'skeleton', h.x + 50, h.y, 10);
      gem(g, h.x + 16, h.y, 1);
      let k = 0; for (let i = 0; i < 60 && !g.crownKills; i++) step(g, 1);
      const home = g.crownHome, mag = g.gems.length > 0 && g.gems.every(o => o.mag);
      for (let i = 0; i < 90 && g.crownGems < 2; i++) step(g, 1); step(g, 10);
      r.home = [g.crownKills, home, mag, g.crownGems, g.crownShards].join(); }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'crown', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    r.icons = !!S.renderer.iconURL('iCrown', 3) && !!S.renderer.iconURL('iDiadem', 3) && S.renderer.sprite('crown', 0).width >= 15 && S.renderer.sprite('shard', 2).width >= 10;
    return r;
  });
  check('Гранёный венец: подобранный кристалл вылетает осколком туда, откуда прилетел (довернув к врагу, если тот не дальше 0,6 рад в сторону), и прошивает двоих по 12; зелёный даёт два осколка, красный три; осколки по одному раз в 0,05 с, ждут не больше 24; с «Свистком ласки» становится диадемой, и кристалл сражённого ею врага летит обратно в неё',
    /^true,240:0,1,(1[0-4]),(1[0-4]),0,0,2$/.test(crownT.one) && crownT.cone === '0.4,0' && crownT.tiers === '2,5,5,true' && /^2:[45]:[78]:(10|11),1$/.test(crownT.gap) && crownT.queue === '24,6'
      && crownT.evo === '-/diadem' && /^1,1,true,2,[4-9]$/.test(crownT.home) && crownT.icons
      && crownT.card === 'Урон 12 → 17|Пробивает 2 → 3 · Летит на 140 → 160|Урон 17 → 23|Осколков с кристалла 1 → 2|Урон 23 → 31 · Пробивает 3 → 4', JSON.stringify(crownT));
  // Колдовская свирель: the tune takes the nearest plain foe in reach (a troll too, never an elite); spellbound, it goes
  // for the nearest foe of its own, bites it every 0.4 s for 24 and never bites the hero; after 4 s the spell breaks and it
  // stands dazed. Лисья свирель: a foe a spellbound one bites to death passes its spell on to the nearest plain foe by it
  const pipeT = await game(() => {
    const S = window.__sr, mk = (id, lv, god) => {
      const g = createGame(4, { map: 'forest', god: god !== false }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9;
      if (id) for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      g.stats.crit = -1; if (id) g.weapons[0].cd = 0;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, x, y, hp, still) => { const e = S.spawnEnemy(g, type, x, y); e.hp = e.maxHp = hp || 1e4; e.dmg = 0; if (still) e.speed = 0; e.riseT = 0; return e; };
    const step = (g, n) => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); };
    const r = {};
    { const A = mk('pipe'), g = A.g, h = A.h, a = foe(g, 'skeleton', h.x + 40, h.y), b = foe(g, 'skeleton', h.x + 75, h.y, 1e4, true), c = foe(g, 'skeleton', h.x - 90, h.y, 1e4, true);
      step(g, 1);
      const took = [!!a.thrall, !!b.thrall, !!c.thrall, g.pipeN, g.fx.filter(f => f.type === 'pipenote').length, g.events.includes('pipe')].join();
      step(g, 150); const bit = [g.thrallBites, Math.round(1e4 - b.hp), Math.round(1e4 - c.hp), Math.round(a.x - h.x), !!a.thrall];
      step(g, 100); r.one = [took, bit.join(), !!a.thrall, a.dazeT > 0, g.thralls].join('/'); }
    { const A = mk('pipe', 1, false), g = A.g, h = A.h, a = foe(g, 'skeleton', h.x + 6, h.y, 1e4, true);
      step(g, 1); a.dmg = 10; step(g, 60); const spelled = [!!a.thrall, Math.round(h.maxHp - h.hp)].join();
      const B = mk(null, 1, false), e = foe(B.g, 'skeleton', B.h.x + 6, B.h.y, 1e4, true); step(B.g, 1); e.dmg = 10; step(B.g, 60);
      r.safe = [spelled, Math.round(B.h.maxHp - B.h.hp) > 0].join(); }
    { const A = mk('pipe'), g = A.g, h = A.h, a = foe(g, 'skeleton', h.x + 30, h.y), b = foe(g, 'troll', h.x + 40, h.y - 20), c = foe(g, 'skeleton', h.x + 50, h.y + 10);
      a.elite = true; step(g, 1); r.which = [!!a.thrall, !!b.thrall, !!c.thrall].join(); }
    { const A = mk('pipe'), g = A.g, h = A.h, a = foe(g, 'skeleton', h.x + 40, h.y), b = foe(g, 'skeleton', h.x + 70, h.y, 20, true);
      step(g, 120); r.kill = [b.dead, g.thrallKills, Math.round(g.dmgBy.pipe || 0)].join(); }
    { const A = mk('foxpipe'), g = A.g, h = A.h; A.w.st.count = 1;
      const a = foe(g, 'skeleton', h.x + 40, h.y), b = foe(g, 'skeleton', h.x + 70, h.y, 20, true), c = foe(g, 'skeleton', h.x + 90, h.y + 10, 1e4, true);
      step(g, 1); const one = [!!a.thrall, !!b.thrall, !!c.thrall].join();
      step(g, 100); r.fox = [one, b.dead, g.thrallKills, g.thrallPassed, !!c.thrall, c.thrall ? c.thrall.t >= 1 : '-'].join('/'); }
    { const A = mk('pipe', 6), g = A.g;
      const before = getEvolutions(g).map(e => e.id).join(); for (let L = 1; L <= 5; L++) S.applyUpgrade(g, { kind: 'passive', id: 'foxtail', level: L });
      r.evo = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'pipe', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    r.icons = !!S.renderer.iconURL('iPipe', 3) && !!S.renderer.iconURL('iFoxpipe', 3);
    return r;
  });
  check('Колдовская свирель: свирель зачаровывает ближнего простого врага (и тролля, но не элиту), тот идёт на своих, кусает раз в 0,4 с на 24 и не трогает героя; через 4 с чары спадают и он стоит оглушённый; у «Лисьей свирели» чары переходят с загрызенного на соседа',
    /^true,false,false,1,1,true\/[45],(9[6-9]|1[0-4]\d),0,(7[0-9]|80),true\/false\/true\/2$/.test(pipeT.one) && pipeT.safe === 'true,0,true' && pipeT.which === 'false,true,false'
      && pipeT.kill === 'true,1,20' && pipeT.fox === 'true,false,false/true/1/1/true/true' && pipeT.evo === '-/foxpipe' && pipeT.icons
      && pipeT.card === 'Зачарует 1 → 2|Урон 24 → 29|Чары держатся 4 → 5 с|Зачарует 2 → 3 · Играет раз в 3 → 2,5 с|Урон 29 → 35 · Зачарует 3 → 4', JSON.stringify(pipeT));
  // Перекати-поле: a bush rolls out at the nearest foe and strikes each foe it rolls over once, 14 and then 2 harder for
  // each it took before, growing 0.45 wider with each; it slows 2.5% a foe; its 2.6 s out (or 6 inside the edge of the
  // screen) it falls apart into thorns: 10 + 2 a foe it took on everyone within its size × 2.2. Суховей (with Сапоги странника): falling apart after 3 foes,
  // it lets go of two young bushes 0.7 its first size, 0.9 rad to either side of its way
  const tumbleT = await game(() => {
    const S = window.__sr, mk = (id, lv) => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9;
      if (id) for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      g.stats.crit = -1; if (id) g.weapons[0].cd = 0;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, x, y, hp) => { const e = S.spawnEnemy(g, type, x, y); e.hp = e.maxHp = hp || 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const step = (g, n) => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); };
    const bush = g => g.projectiles.find(p => p.kind === 'tumble');
    const r = {};
    { const A = mk('tumble'), g = A.g, h = A.h, a = foe(g, 'skeleton', h.x + 40, h.y), b = foe(g, 'skeleton', h.x + 62, h.y + 3);
      step(g, 1); A.w.cd = 1e9; const p = bush(g), start = [g.tumbleN, !!p, g.events.includes('tumble'), p ? Math.round(Math.atan2(p.vy, p.vx) * 100) : '-'].join();
      step(g, 70); r.one = [start, Math.round(1e4 - a.hp), Math.round(1e4 - b.hp), p.n, +p.r.toFixed(2), Math.round(Math.hypot(p.vx, p.vy) * 10) / 10, g.tumbleHits].join('/');
      let lx = 0, fx = false; for (let i = 0; i < 100 && bush(g); i++) { lx = bush(g).x - h.x; step(g, 1); fx = fx || g.fx.some(f => f.type === 'tumbleburst'); }
      r.end = [g.tumbleBursts, !bush(g), fx, Math.round(1e4 - a.hp), Math.round(1e4 - b.hp), Math.round(lx - g.view.w / 2)].join(); }
    { const A = mk('tumble'), g = A.g, h = A.h, a = foe(g, 'skeleton', h.x + 40, h.y), c = foe(g, 'skeleton', h.x + 52, h.y + 6);
      step(g, 1); bush(g).life = 0.55; step(g, 40); r.burst = [g.tumbleBursts, Math.round(1e4 - a.hp), Math.round(1e4 - c.hp)].join(); }
    { const A = mk('tumble'), g = A.g, h = A.h, a = foe(g, 'skeleton', h.x + 100, h.y);
      step(g, 1); const p = bush(g); p.n = 14; step(g, 1); r.drag = Math.round(Math.hypot(p.vx, p.vy) * 10) / 10; }
    { const A = mk('dryrush'), g = A.g, h = A.h; A.w.st.count = 1;
      for (const x of [30, 40, 50, 60]) foe(g, 'skeleton', h.x + x, h.y);
      step(g, 1); const p = bush(g); step(g, 30); p.life = 0.01; step(g, 1);
      const young = g.projectiles.filter(q => q.kind === 'tumble');
      r.dry = [p.n, g.tumbleYoung, young.length, young.map(q => [q.young, +q.r.toFixed(2), +q.life.toFixed(2), q.split].join(':')).join(' ')].join('/'); }
    { const A = mk('tumble', 6), g = A.g;
      const before = getEvolutions(g).map(e => e.id).join(); for (let L = 1; L <= 5; L++) S.applyUpgrade(g, { kind: 'passive', id: 'haste', level: L });
      r.evo = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'tumble', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    r.icons = !!S.renderer.iconURL('iTumble', 3) && !!S.renderer.iconURL('iDryrush', 3) && S.renderer.sprite('tumble', 8).width === 61 && S.renderer.sprite('tumblePale', 0).width === 13;
    r.ok = /^1,true,true,-[1-5]\/1[3-5]\/1[5-7]\/2\/5\.9\/60\.8\/2$/.test(r.one) && /^1,true,true,1[3-5],1[5-7],-[67]$/.test(r.end) && /^1,2[5-8],1[1-3]$/.test(r.burst)
      && r.drag === 41.6 && /^4\/2\/2\/true:[\d.]+:1\.58:0 true:[\d.]+:1\.58:0$/.test(r.dry) && r.evo === '-/dryrush' && r.icons
      && r.card === 'Кусты 1 → 2|Урон 14 → 20|Катится 2,6 → 3,4 с|+За каждого сбитого 2 → 3|Кусты 2 → 3 · Урон 20 → 28';
    return r;
  });
  check('Перекати-поле: куст катится к ближнему врагу, бьёт каждого, кого переедет, один раз (14, затем на 2 сильнее за каждого сбитого прежде), растёт на 0,45 за каждого и вязнет на 2,5%; через 2,6 с или у края экрана рассыпается колючками: 10 + 2 за сбитого всем в его размере × 2,2; «Суховей» (с Сапогами странника), набрав троих, отпускает два молодых куста в 0,7 размера',
    tumbleT.ok, JSON.stringify(tumbleT));
  // Гномий бурав: the auger flies at the toughest foe in sight within 140 (not the nearest), bores in and strikes every 0.2 s
  // for 5 × its spin (±10%, as every blow; a scorch: the foe washes pale, not white) (1 + 1 a second bored, at most 4); after 3 s in a foe that won't fall it pulls out and flies home. A
  // felled foe it bursts out through, 60 on along its way, striking whoever is on that line (5 × spin), and with 0.6 of its
  // spin bores into the toughest within 70. Two augers go at two foes; a calm elk is let be. Вечный бур (with Застывший
  // миг) never pulls out and keeps all its spin
  const augerT = await game(() => {
    const S = window.__sr, mk = (id, lv) => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9;
      if (id) for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      g.stats.crit = -1; if (id) g.weapons[0].cd = 0;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, x, y, hp) => { const e = S.spawnEnemy(g, type, x, y); e.hp = e.maxHp = hp || 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const step = (g, n) => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); };
    const aug = g => g.projectiles.filter(p => p.kind === 'auger');
    const r = {};
    { const A = mk('auger'), g = A.g, h = A.h, near = foe(g, 'skeleton', h.x + 30, h.y, 300), tough = foe(g, 'skeleton', h.x - 40, h.y + 50, 900);
      step(g, 1); const p = aug(g)[0]; r.start = [g.augerN, !!p, g.events.includes('auger'), p && p.tid === tough.id].join();
      let n = 0; while (p.st === 'fly' && n++ < 120) step(g, 1);
      const bites = []; let last = tough.hp;
      for (let i = 0; i < 70; i++) { step(g, 1); if (tough.hp < last) { bites.push(Math.round((last - tough.hp) * 10) / 10); last = tough.hp; } }
      r.bore = [p.st, g.augerBores, bites.slice(0, 5).join(':'), Math.round(near.maxHp - near.hp), !!tough.soft].join('/');
      for (let i = 0; i < 200 && p.st === 'bore'; i++) step(g, 1);
      const held = +p.held.toFixed(2), st = p.st; for (let i = 0; i < 120 && p.life > 0; i++) step(g, 1);
      r.pull = [st, held, g.augerPulls, tough.dead, p.life, Math.round(tough.maxHp - tough.hp)].join('/'); }
    { const A = mk('auger'), g = A.g, h = A.h, frail = foe(g, 'skeleton', h.x, h.y + 100, 20), back = foe(g, 'skeleton', h.x, h.y + 150);
      step(g, 1); const p = aug(g)[0], tid = p.tid; let fx = false, hit = 0, ev = false;
      for (let i = 0; i < 120 && !frail.dead; i++) step(g, 1);
      for (let i = 0; i < 60 && p.st !== 'bore'; i++) { step(g, 1); fx = fx || g.fx.some(f => f.type === 'augerburst'); ev = ev || g.events.includes('augerburst'); if (!hit && back.hp < back.maxHp) hit = Math.round((back.maxHp - back.hp) * 10) / 10; }
      r.thru = [tid === frail.id, frail.dead, g.augerKills, fx, ev, hit, g.augerLine, p.tid === back.id, p.st, g.augerBores, +p.spun.toFixed(2)].join('/'); }
    { const A = mk('auger', 4), g = A.g, h = A.h, a = foe(g, 'skeleton', h.x + 30, h.y + 20, 500), b = foe(g, 'skeleton', h.x - 30, h.y + 30, 400), c = foe(g, 'skeleton', h.x, h.y - 40, 50);
      const elk = foe(g, 'elk', h.x + 10, h.y - 30, 1e5);
      step(g, 1); r.two = [aug(g).length, aug(g).map(p => [a, b, c, elk].findIndex(e => e.id === p.tid)).join(), elk.calm].join('/'); }
    { const A = mk('auger', 6), g = A.g;
      const before = getEvolutions(g).map(e => e.id).join(); for (let L = 1; L <= 5; L++) S.applyUpgrade(g, { kind: 'passive', id: 'stasis', level: L });
      r.evo = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const A = mk('everauger'), g = A.g, h = A.h; A.w.st.count = 1; const t = foe(g, 'skeleton', h.x + 40, h.y, 1e5);
      step(g, 1); const p = aug(g)[0]; step(g, 60 * 5); r.ever = [p.st, p.held > 4, p.gold, Math.min(p.top, 1 + p.ramp * p.spun), p.carry].join('/'); }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'auger', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    r.icons = [!!S.renderer.iconURL('iAuger', 3), !!S.renderer.iconURL('iEverauger', 3), S.renderer.sprite('auger', 0).width, S.renderer.sprite('augerEver', 3).height].join();
    r.ok = r.start === '1,true,true,true' && /^bore\/1\/[5-7]:[6-8]:[7-9]:([89]|10):(9|1[01])\/0\/true$/.test(r.bore) && /^home\/3(\.0\d)?\/1\/false\/0\/(1[5-9]\d|2[0-2]\d)$/.test(r.pull)
      && /^true\/true\/1\/true\/true\/[7-9]\/1\/true\/bore\/2\/0\.3[67]$/.test(r.thru) && r.two === '2/0,1/true' && r.evo === '-/everauger'
      && /^bore\/true\/true\/6\/1$/.test(r.ever) && r.icons === 'true,true,17,7'
      && r.card === 'Урон 5 → 8|Раскрутка за секунду 1 → 1,5 · Раскрутка до 4 → 5|Буравы 1 → 2|Летает 6 → 8 с · Прошивает на 60 → 90|Буравы 2 → 3 · Урон 8 → 11';
    return r;
  });
  check('Гномий бурав: летит в самого крепкого врага на виде (не в ближнего), вгрызается и бьёт раз в 0,2 с на 5 × раскрутку (6, 7, 8, 9, 10…), через 3 с выходит из непадающего и летит домой; сквозь сваленного прошивает на 60 и с 0,6 раскрутки вгрызается в следующего; два бурава летят в двух разных, спокойного лося не трогают; «Вечный бур» (с Застывшим мигом) не выходит и не остывает',
    augerT.ok, JSON.stringify(augerT));
  // Восковая кукла: the pin strikes every foe of the kind there are most of in sight within 150 (five slimes, not the two
  // nearer skeletons), each goes waxen; a tie goes to the kind with one nearer; slimes past 150 don't count (two bats
  // near win over three far slimes); level 4 pricks two kinds (not the bat); level 6 puts a second pin in 0.45 s later,
  // then waits 2 s; sleeping mimics are let be; with Туманная вуаль it grows into Кукловод, whose three kinds hang
  // on its strings (slowed 1.2 s)
  const dollT = await game(() => {
    const S = window.__sr, mk = (id, lv) => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9;
      if (id) for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      g.stats.crit = -1; if (id) g.weapons[0].cd = 0;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, x, y, hp) => { const e = S.spawnEnemy(g, type, x, y); e.hp = e.maxHp = hp || 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const step = (g, n) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } return ev; };
    const hurt = es => es.filter(e => e.hp < e.maxHp).length, wax = es => es.filter(e => e.waxAt !== undefined).length;
    const r = {};
    { const A = mk('doll'), g = A.g, h = A.h, sl = [0, 1, 2, 3, 4].map(i => foe(g, 'slime', h.x - 40 + i * 20, h.y + 60)), sk = [foe(g, 'skeleton', h.x + 15, h.y), foe(g, 'skeleton', h.x - 15, h.y)];
      const ev = step(g, 1); r.one = [g.dollPins, g.dollHits, hurt(sl), wax(sl), hurt(sk), wax(sk), ev.filter(e => e === 'dollpin').length, +A.w.cd.toFixed(2), sl.map(e => e.maxHp - e.hp).every(d => d >= 8 && d <= 10)].join('/'); }
    { const A = mk('doll'), g = A.g, h = A.h, sl = [foe(g, 'slime', h.x + 60, h.y), foe(g, 'slime', h.x - 60, h.y)], sk = [foe(g, 'skeleton', h.x, h.y + 25), foe(g, 'skeleton', h.x, h.y - 90)];
      step(g, 1); r.tie = [hurt(sl), hurt(sk)].join('/'); }
    { const A = mk('doll'), g = A.g, h = A.h, far = [foe(g, 'slime', h.x - 10, h.y + 165), foe(g, 'slime', h.x, h.y + 170), foe(g, 'slime', h.x + 10, h.y + 175)], bats = [foe(g, 'bat', h.x, h.y - 40), foe(g, 'bat', h.x + 20, h.y - 40)];
      step(g, 1); r.far = [hurt(far), hurt(bats), g.dollHits].join('/'); }
    { const A = mk('doll', 4), g = A.g, h = A.h, sl = [0, 1, 2].map(i => foe(g, 'slime', h.x - 30 + i * 30, h.y + 50)), sk = [foe(g, 'skeleton', h.x + 30, h.y - 40), foe(g, 'skeleton', h.x - 30, h.y - 40)], bat = foe(g, 'bat', h.x, h.y - 20);
      step(g, 1); r.two = [hurt(sl), hurt(sk), hurt([bat]), g.dollKinds, g.dollHits].join('/'); }
    { const A = mk('doll', 6), g = A.g, h = A.h; [0, 1, 2].forEach(i => foe(g, 'slime', h.x - 30 + i * 30, h.y + 50));
      step(g, 1); const one = [g.dollPins, A.w.left, +A.w.cd.toFixed(2)].join(':'); step(g, 28); const two = [g.dollPins, A.w.left, +A.w.cd.toFixed(2)].join(':'); step(g, 60);
      r.twice = [one, two, g.dollPins].join('/'); }
    { const A = mk('doll'), g = A.g, h = A.h, mims = [0, 1, 2].map(i => foe(g, 'mimic', h.x - 30 + i * 30, h.y + 40)), sl = foe(g, 'slime', h.x, h.y - 60);
      for (const e of mims) e.sleep = true; const asleep = mims.filter(e => e.sleep).length; step(g, 1); r.mimic = [asleep, mims.filter(e => e.sleep).length, hurt(mims), hurt([sl])].join('/'); }
    { const A = mk('doll', 6), g = A.g;
      const before = getEvolutions(g).map(e => e.id).join(); for (let L = 1; L <= 5; L++) S.applyUpgrade(g, { kind: 'passive', id: 'veil', level: L });
      r.evo = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const A = mk('puppeteer'), g = A.g, h = A.h, all = [];
      for (const [t, y] of [['slime', 50], ['skeleton', -50], ['bat', 80]]) for (const x of [-20, 20]) all.push(foe(g, t, h.x + x, h.y + y));
      const lone = foe(g, 'troll', h.x + 60, h.y);
      step(g, 1); r.pup = [hurt(all), all.filter(e => e.slowBy === 'doll' && Math.abs(e.slowT - 1.2) < 0.02).length, hurt([lone]), g.dollKinds, A.w.left, +A.w.cd.toFixed(2)].join('/'); }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'doll', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    r.icons = [/^data:image/.test(S.renderer.iconURL('iDoll', 3)), /^data:image/.test(S.renderer.iconURL('iPuppeteer', 3)), S.renderer.sprite('doll', 1).width, S.renderer.sprite('dollEvo', 0).height].join();
    r.ok = /^1\/5\/5\/5\/0\/0\/1\/2\.4\/true$/.test(r.one) && r.tie === '0/2' && r.far === '0/2/2' && r.two === '3/2/0/2/5' && r.twice === '1:1:0.45/2:0:2/2'
      && r.mimic === '3/3/0/1' && r.evo === '-/puppeteer' && /^6\/6\/0\/3\/2\/0\.4$/.test(r.pup) && r.icons === 'true,true,13,16'
      && r.card === 'Урон 9 → 13|Перезарядка 2,4 → 2 с|Видов за раз 1 → 2|Урон 13 → 17 · Дальность 150 → 180|Булавок вслед 0 → 1';
    return r;
  });
  check('Восковая кукла: булавка ранит всех врагов того вида, которых рядом больше всего (пять слизней, а не двух скелетов ближе), они становятся восковыми; при равенстве — вид, чей ближе; дальше 150 не считается; на 4 уровне два вида; на 6 вторая булавка через 0,45 с, потом 2 с; спящие обманки не тронуты; с Туманной вуалью — Кукловод: три вида повисают на нитях',
    dollT.ok, JSON.stringify(dollT));
  // Зеркальщица: starts with Солнечный зайчик and 85 health. After 1 s a mirror stands 14 behind her. The hare lands among three
  // slimes on one side of a mirror (15 each), its reflection leaps out to the two skeletons as far off on the other side
  // (0.7 of it) and the mirror has four left in it; with nobody there it keeps all five. Its last one spent, it shatters: the
  // splinters strike a slime beside it (18), not one 60 off. Left alone it falls apart after 14 s. A fourth mirror breaks the
  // oldest; none is set within 40 of another. The Странник with the same hare sets none
  const glazeT = await game(() => {
    const S = window.__sr, mk = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && k !== 'glassT' && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9; g.props.length = 0;
      if (hero !== 'glazier') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'hare', level: 1 }); }
      g.stats.crit = -1;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, x, y) => { const h = g.hero, e = S.spawnEnemy(g, type, h.x + x, h.y + y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const step = (g, n) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } return ev.filter(e => /^glass/.test(e)).join('+'); };
    const lost = e => Math.round(e.maxHp - e.hp), r = {}, stand = (g, h, x, y, n) => { const p = { x: h.x + x, y: h.y + y, t: 1, n, rest: 0, seed: 1 }; g.glasses.push(p); g.glassT = 1e9; return p; };
    { const g0 = createGame(4, { hero: 'glazier' }); r.start = g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp; }
    { const { g, h } = mk('glazier'), ev = step(g, 58), n0 = g.glasses.length, ev2 = step(g, 4), p = g.glasses[0]; r.set = [ev, n0, ev2, g.glasses.length, Math.round(Math.hypot(p.x - h.x, p.y - h.y)), p.n].join('/'); }
    { const { g, h, w } = mk('glazier'), a = [foe(g, 'slime', 30, 0), foe(g, 'slime', 33, 7), foe(g, 'slime', 32, -7)], b = [foe(g, 'skeleton', 90, 0), foe(g, 'skeleton', 92, 6)], p = stand(g, h, 60, 0, 5); step(g, 8); const ev = step(g, 36); w.hares[0].t = -9;
      r.echo = [g.hareHits, g.glassEchoes, g.glassHits, p.n, a.every(e => lost(e) >= 13 && lost(e) <= 17), b.every(e => lost(e) >= 9 && lost(e) <= 12), ev].join('/'); }
    { const { g, h, w } = mk('glazier'); foe(g, 'slime', 30, 0); const p = stand(g, h, 60, 0, 5); step(g, 44); r.none = [g.hareHits, g.glassEchoes, p.n].join('/'); }
    { const { g, h, w } = mk('glazier'); foe(g, 'slime', 30, 0); foe(g, 'slime', 32, 6); foe(g, 'slime', 90, 0); const by = foe(g, 'slime', 60, 20), off = foe(g, 'slime', 60, 60); stand(g, h, 60, 0, 1); step(g, 30); w.hares[0].t = -9; const ev = step(g, 40);
      r.shatter = [g.glasses.length, g.glassBroke, g.glassEchoes, lost(by) >= 16 && lost(by) <= 20, lost(off), ev].join('/'); }
    { const { g, h } = mk('glazier'), p = stand(g, h, 60, 0, 5); p.t = 13.5; step(g, 27); const on = g.glasses.length; step(g, 5); r.life = [on, g.glasses.length, g.glassBroke].join('/'); }
    { const { g, h } = mk('glazier'), at = []; for (let i = 0; i < 4; i++) { g.glassT = 0; h.x += 60; step(g, 1); at.push(g.glasses.length); } g.glassT = 0; h.x += 20; step(g, 1); r.max = [at.join(), g.glassN, g.glassBroke].join('/'); }
    { const { g } = mk('wanderer'); foe(g, 'slime', 30, 0); step(g, 300); r.other = [g.glassN, g.hareN > 4].join('/'); }
    r.frames = [S.renderer.sprite('glazier', 5).width, S.renderer.sprite('glazierAlt', 0).width, S.renderer.sprite('glassStand', 11).height].join(); r.card = S.HEROES.glazier.perks.length;
    return r;
  });
  check('Зеркальщица: с Солнечным зайчиком и 85 здоровья; за ней через секунду встаёт зеркало; зайчик приземлился по одну сторону, отражение прыгает на двоих по другую (0,7 урона), в пустоту не прыгает; отдав последнее, зеркало бьётся и ранит рядом стоящего, само падает через 14 с; четвёртое разбивает самое старое, ближе 40 шагов не ставит; у Странника с тем же зайчиком зеркал нет',
    glazeT.start === 'hare/85' && glazeT.set === '/0/glassset/1/14/5' && glazeT.echo === '3/1/2/4/true/true/glassjump+glasshit' && glazeT.none === '1/0/5' && glazeT.shatter === '0/1/1/true/0/glassbreak+glasshit' && glazeT.life === '1/0/1' && glazeT.max === '1,2,3,3/4/1' && glazeT.other === '0/true'
      && glazeT.frames.split(',').every(v => v > 15) && glazeT.card === 3, JSON.stringify(glazeT));
  // Ванька-встанька: with four foes about, the doll hops to the one with the most others round it (three are too few), and is back
  // in 14 s (10 at the fifth level). Walkers near him leave the hero and go for him, a guardian does not. Those who stand at him
  // shove him: he leans further with every swing, his reach and his blow grow with the lean (5 at first, 8 at the full, 20 at the
  // fifth level), and only the side he leans to is struck. The hero running into him gives him a full lean at once, dashing into him
  // sets him whirling, and then everyone round is struck. At the end he hops up and thumps down (12, dazed), and is gone; also
  // when the hero has run far off. A run loaded with him out there goes on with him
  const vankaT = await game(() => {
    const S = window.__sr, C = S.CONFIG.hero.vanka, mk = lv => {
      const g = createGame(4, { map: 'forest', god: true });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9; g.herd = null; g.props.length = 0; g.weapons.length = 0;
      for (let L = 1; L <= lv; L++) S.applyUpgrade(g, { kind: 'passive', id: 'vanka', level: L });
      g.stats.crit = -1; g.vankaCd = 0;
      return { g, h: g.hero };
    };
    const foe = (g, x, y, sp) => { const h = g.hero, e = S.spawnEnemy(g, 'slime', h.x + x, h.y + y); e.hp = e.maxHp = 1e4; e.dmg = 0; if (!sp) e.speed = 0; e.riseT = 0; return e; };
    const step = (g, n, inp) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } return ev.filter(e => /^vanka/.test(e)).join('+'); };
    const lost = e => Math.round(e.maxHp - e.hp), r = {};
    // a doll already standing 60 to the right of the hero, upright, about to lean to the right by `a`
    const doll = (g, a) => { const h = g.hero; g.vanka = { id: ++g.vankaN, x: h.x + 60, y: h.y, x0: h.x, y0: h.y, t: 0, st: 'sway', ux: 1, uy: 0, a, ph: 0, hit: false, n: 0, felled: 0, spin: 0, gone: true, rest: 0 }; g.vankaCd = 1e9; return g.vanka; };
    { const { g, h } = mk(1); foe(g, -50, 0); foe(g, 60, 0); foe(g, 66, 8); const e0 = step(g, 30); foe(g, 54, -8); const e1 = step(g, 30), none = g.vankaN; foe(g, 62, -10); const e2 = step(g, 16), v = g.vanka, at = Math.round(v.x - h.x), cd = Math.round(g.vankaCd), e3 = step(g, 28); r.out = [e0 + e1, none, e2, at > 50 && at < 70, v.st, cd, e3].join('/'); const o = mk(5); for (let i = 0; i < 4; i++) foe(o.g, 50, i * 6 - 9); step(o.g, 2); r.cd5 = Math.round(o.g.vankaCd); }
    { const { g, h } = mk(1), v = doll(g, 0.35), a = foe(g, 100, 0, true), b = foe(g, 62, 50, true), bo = foe(g, 60, -50, true); bo.boss = true; const d = e => Math.hypot(e.x - v.x, e.y - v.y), da = d(a), db = d(b), hb = Math.hypot(bo.x - h.x, bo.y - h.y); step(g, 60); r.lure = [da - d(a) > 12, db - d(b) > 12, hb - Math.hypot(bo.x - h.x, bo.y - h.y) > 5, v.lured].join('/'); }
    { const { g } = mk(1), v = doll(g, 0.35), R = foe(g, 80, 0), L = foe(g, 40, 0), up = foe(g, 60, -22), far = foe(g, 100, 0); const ev = step(g, 16); r.slap = [ev, lost(R) >= 4 && lost(R) <= 6, lost(L), lost(up), lost(far)].join('/'); }
    { const { g } = mk(1), v = doll(g, 0.35), as = []; for (const y of [-6, 0, 6]) foe(g, 72, y); for (let i = 0; i < 5; i++) { step(g, 29); as.push(v.a.toFixed(2)); } r.push = as.join(); }
    const full = lv => { const { g } = mk(lv), v = doll(g, 1), e = foe(g, 90, 0); step(g, 16); return lost(e); };
    { const a = full(1), b = full(5); r.full = [a >= 7 && a <= 9, b >= 17 && b <= 23].join(); }
    { const { g, h } = mk(1), v = doll(g, 0.1); h.x += 44; const ev = step(g, 12, { x: 1, y: 0 }); r.shove = [ev, v.a, v.spin, v.ux > 0.9].join('/'); }
    { const { g, h } = mk(1), v = doll(g, 0.1), a = foe(g, 90, 0), b = foe(g, 60, 30), c = foe(g, 60, -30); h.x += 30; g.dashCd = 0; const ev = step(g, 24, { x: 1, y: 0, dash: true }); r.spin = [ev, v.a, lost(a) > 0, lost(b) > 0, lost(c) > 0].join('/'); step(g, 120); r.spinEnd = v.spin; }
    { const { g } = mk(1), v = doll(g, 0.35), e = foe(g, 90, 0); v.t = 4.6; const ev = step(g, 60).replace(/vankatock\+|vankahit\+/g, ''), w0 = !!g.vanka; const ev2 = step(g, 24), dz = e.dazeT > 0; step(g, 30); r.end = [ev, ev2, lost(e) >= 14 && lost(e) <= 20, dz, g.vanka === null].join('/'); }
    { const { g, h } = mk(1); doll(g, 0.35); h.x -= 230; step(g, 1); r.far = g.vanka === null; }
    { const { g } = mk(1), v = doll(g, 0.35); foe(g, 80, 0); step(g, 5); const o = loadRun(JSON.parse(JSON.stringify(saveRun(g)))); const n0 = o.vankaHits; step(o, 12); r.save = [o.vanka.st, n0, o.vankaHits].join('/'); }
    r.frames = [S.renderer.sprite('vanka', 0).width, S.renderer.sprite('vanka', 32).width, !!S.renderer.iconURL('iVanka')].join();
    return r;
  });
  check('Ванька-встанька: прыгает к врагу, вокруг которого гуще (троих мало), и снова через 14 с (на пятом уровне 10); простые враги идут к нему, а страж к герою; бьёт только ту сторону, куда клонится; чем сильнее толкают, тем шире качается и больнее бьёт; герой толкнул — полный размах, с рывка кружится и бьёт всех вокруг; под конец подпрыгивает и глушит; ушли далеко — пропадает; переживает сохранение',
    vankaT.out === '/0/vankaout/true/sway/14/vankaland' && vankaT.cd5 === 10 && vankaT.lure === 'true/true/true/2' && vankaT.slap === 'vankahit/true/0/0/0' && vankaT.push === '0.77,1.00,0.92,0.85,0.78' && vankaT.full === 'true,true'
      && vankaT.shove === 'vankashove/1/0/true' && vankaT.spin === 'vankaspin+vankahit2/1/true/true/true' && vankaT.spinEnd === 0 && vankaT.end === 'vankabow+vankathump//true/true/true' && vankaT.far === true && vankaT.save === 'sway/0/1' && vankaT.frames === '72,72,true', JSON.stringify(vankaT));
  // Коромысло: crystals go into the two pails by turns, 16 to each at the first level (8 at the fifth). The dead water goes over
  // the thickest of the crowd: foes in the wave are struck once (16, at the fifth level 48), thrown on and wet; one behind the
  // hero, one aside and a guardian's place stay as they were (the guardian is struck but not slowed). Two foes are too few, and
  // so is a pail not yet full. 4 s to the next wave. The living water waits till he is short of 4 health, then heals them, and
  // no sooner than 9 s after the last. A run loaded with a wave running goes on with it
  const yokeT = await game(() => {
    const S = window.__sr, mk = lv => {
      const g = createGame(4, { map: 'forest' }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && k !== 'yokeDrinkT' && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9; g.props.length = 0; g.weapons.length = 0;
      for (let L = 1; L <= lv; L++) S.applyUpgrade(g, { kind: 'passive', id: 'yoke', level: L });
      g.stats.crit = -1; h.maxHp = 100; h.hp = 100;
      return { g, h };
    };
    const foe = (g, type, x, y) => { const h = g.hero, e = S.spawnEnemy(g, type, h.x + x, h.y + y); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const step = (g, n) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } return ev.filter(e => /^yoke/.test(e)).join('+'); };
    const gem = (g, n) => { for (let i = 0; i < n; i++) g.gems.push({ x: g.hero.x, y: g.hero.y, v: 1, age: 1, mag: true, born: g.t }); }, lost = e => Math.round(e.maxHp - e.hp), r = {};
    { const { g } = mk(1); gem(g, 5); step(g, 2); const a = [g.yokeA, g.yokeB].join(); gem(g, 40); const ev = step(g, 2); r.fill = [a, g.yokeA, g.yokeB, ev].join('/'); const o = mk(5); gem(o.g, 40); step(o.g, 2); r.fill5 = [o.g.yokeA, o.g.yokeB].join(); }
    { const { g, h } = mk(1), a = [foe(g, 'slime', 40, 0), foe(g, 'slime', 60, 8), foe(g, 'slime', 80, -10), foe(g, 'slime', 95, 0)], back = foe(g, 'slime', -40, 0), side = foe(g, 'slime', 40, 45), bo = foe(g, 'troll', 70, 0), x0 = a.map(e => e.x); bo.boss = true; g.yokeA = 15; const e0 = step(g, 5); g.yokeA = 16; g.yokeCd = 0; const ev = step(g, 1), ev2 = step(g, 50);
      r.wave = [e0, ev, ev2.split('+').every(v => v === 'yokehit'), a.every(e => lost(e) >= 14 && lost(e) <= 18), a.every((e, i) => e.x - x0[i] > 8), a.every(e => e.slowT > 0 && e.slowBy === 'yoke'), lost(back), lost(side), lost(bo) > 13, bo.slowT > 0, g.yokeA, g.yokeN, g.yokeHits, g.yokeBest].join('/');
      g.yokeA = 16; step(g, 170); const n = g.yokeN; step(g, 40); r.rest = n + '/' + g.yokeN + '/' + g.waves.length; }
    { const { g } = mk(5), a = [foe(g, 'slime', 0, 40), foe(g, 'slime', 6, 60), foe(g, 'slime', -8, 80)]; g.yokeA = 8; step(g, 50); r.lv5 = a.every(e => lost(e) >= 43 && lost(e) <= 53); }
    { const { g } = mk(1); foe(g, 'slime', 40, 0); foe(g, 'slime', 60, 0); g.yokeA = 16; step(g, 60); r.few = g.yokeN + '/' + g.yokeA; }
    { const { g, h } = mk(1); g.stats.regen = 0; g.yokeB = 16; h.hp = 98; const e0 = step(g, 10); h.hp = 90; const ev = step(g, 1), hp = Math.round(h.hp); g.yokeB = 16; step(g, 300); const hp2 = Math.round(h.hp); step(g, 260); r.heal = [e0, ev, hp, hp2, Math.round(h.hp), g.yokeDrinks, Math.round(g.yokeHeal)].join('/'); }
    { const { g } = mk(1); for (const x of [70, 80, 90]) foe(g, 'slime', x, 0); g.yokeA = 16; step(g, 6); const o = loadRun(JSON.parse(JSON.stringify(saveRun(g)))), n0 = o.yokeHits; step(o, 50); r.save = [o.yokeN, n0, o.yokeHits].join('/'); }
    r.icon = [S.renderer.sprite('yokeBeam', 0).width > 30, S.renderer.sprite('pail', 1).width > 8, !!S.renderer.iconURL('iYoke')].join();
    return r;
  });
  check('Коромысло: кристаллы по очереди наполняют два ведра (по 16, на пятом уровне по 8); мёртвая вода катится волной туда, где гуще: каждый в ней ранен один раз, отброшен и вымок, стоящий сзади и сбоку сух, стража не замедлить; следующая волна через 4 секунды, для двоих вода не льётся; живая ждёт, пока он потеряет 4 здоровья, и лечит не чаще раза в 9 секунд; сохранение помнит волну',
    yokeT.fill === '3,2/16/16/yokefull+yokefull' && yokeT.fill5 === '8,8' && yokeT.wave === '/yokepour/true/true/true/true/0/0/true/false/0/1/5/5' && yokeT.rest === '1/2/1' && yokeT.lv5 === true && yokeT.few === '0/16'
      && yokeT.heal === '/yokeheal/94/94/98/2/8' && yokeT.save === '1/0/3' && yokeT.icon === 'true,true,true', JSON.stringify(yokeT));
  // Лоскутница starts with Портновская игла and 85 health. A foe on her thread leaves a scrap when it falls, whoever fells it;
  // one never sewn leaves none. With 20 scraps and four foes together she throws a quilt: they walk on while it flies (0.45 s),
  // then for 3 s they neither step nor bite, an elite for half of that, a guardian not at all; one dragged out from under it
  // is free. A foe felled under the quilt leaves a scrap, and blows wound it twice as hard there. Three foes are too few, nor is one thrown short of 20. The Странник
  // with the same needle gets none. A run loaded with a quilt lying goes on with it
  const quiltT = await game(() => {
    const S = window.__sr, mk = (hero, n) => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && k !== 'quiltT' && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9; g.props.length = 0;
      g.weapons.length = 0; g.stats.crit = -1; g.scraps = n || 0;
      return { g, h };
    };
    const foe = (g, type, x, y, sp) => { const h = g.hero, e = S.spawnEnemy(g, type, h.x + x, h.y + y); e.hp = e.maxHp = 1e4; e.dmg = 0; if (!sp) e.speed = 0; e.riseT = 0; return e; };
    const step = (g, n) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } return ev.filter(e => /^(quilt|scrap)/.test(e)).join('+'); };
    const fell = (g, e) => { e.hp = 1; S.damageEnemy(g, e, 50, 0, 0, 0); }, four = (g, x) => [[0, 0], [16, 6], [-14, 8], [6, -12]].map(p => foe(g, 'slime', x + p[0], p[1], true)), r = {};
    { const g0 = createGame(4, { hero: 'quilter' }); r.start = g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp; }
    { const { g } = mk('quilter'), a = foe(g, 'slime', 40, 0), b = foe(g, 'slime', 50, 0), c = foe(g, 'slime', 60, 0); a.sewK = 3; a.sewJ = 1; b.sewK = 3; b.sewJ = -1; fell(g, a); fell(g, b); fell(g, c); r.scrap = g.scraps + '/' + step(g, 1); }
    { const { g } = mk('quilter', 20), a = four(g, 60), x0 = a.map(e => e.x), ev = step(g, 26), walked = a.every((e, i) => x0[i] - e.x > 2), on0 = a.filter(e => e.quiltN).length; const ev2 = step(g, 4), x1 = a.map(e => e.x), on = a.filter(e => e.quiltN).length; step(g, 100); const still = a.every((e, i) => Math.abs(e.x - x1[i]) < 0.1); fell(g, a[0]); const ev3 = step(g, 1), n = g.scraps; const ev4 = step(g, 90); step(g, 20);
      r.quilt = [ev, walked, on0, ev2, on, still, ev3, n, g.quiltFelled, ev4, a.slice(1).every((e, i) => !e.quiltN && x1[i + 1] - e.x > 2), g.quiltN, g.quiltCovered].join('/'); step(g, 40); r.gone = g.quilts.length; }
    { const { g } = mk('quilter', 20), a = four(g, 60), el = foe(g, 'slime', 62, 4, true), bo = foe(g, 'slime', 58, -4, true); el.elite = true; bo.boss = true; step(g, 32); const q = [el.quiltN, bo.quiltN || 0].join(); step(g, 95); a[1].x += 60; step(g, 1); r.elite = [q, el.quiltN, a[0].quiltN, a[1].quiltN].join('/'); }
    { const { g } = mk('quilter', 20); four(g, 60)[0].dead = true; step(g, 60); const few = g.quiltN; const o = mk('quilter', 19); four(o.g, 60); step(o.g, 60); r.few = few + '/' + o.g.quiltN + '/' + g.scraps; }
    { const { g } = mk('quilter', 20), a = four(g, 60), b = foe(g, 'slime', -60, 0); step(g, 40); const hit = e => { const h0 = e.hp; S.damageEnemy(g, e, 100, 0, 0, 0); return h0 - e.hp; }, u = hit(a[0]), v = hit(b); r.frail = (u >= 178 && u <= 222) + '/' + (v >= 89 && v <= 111); }
    { const { g } = mk('wanderer', 0), a = foe(g, 'slime', 40, 0); a.sewK = 1; a.sewJ = 0; fell(g, a); step(g, 60); r.other = g.scraps + '/' + g.quiltScraps; }
    { const { g } = mk('quilter', 20); four(g, 60); step(g, 60); const o = loadRun(JSON.parse(JSON.stringify(saveRun(g)))), e = o.enemies.filter(e => e.quiltN); o.events.length = 0; step(o, 20); r.save = [o.quilts.length, e.length, e.every(x => x.quiltN === 1)].join('/'); }
    r.frames = [S.renderer.sprite('quilter', 5).width, S.renderer.sprite('quilterAlt', 0).width, S.renderer.sprite('quiltPile', 4).height].join(); r.card = S.HEROES.quilter.perks.length;
    return r;
  });
  check('Лоскутница: с Портновской иглой и 85 здоровья; прошитый враг, пав, оставляет лоскут, непрошитый нет; из 20 лоскутов она бросает одеяло на четверых: пока летит, они идут, под ним стоят 3 с (элита вдвое меньше, страж не под ним), вытащенный свободен; павший под одеялом оставляет лоскут, а удары там вдвое больнее; троих мало, 19 лоскутов тоже; Страннику лоскутов нет; сохранение помнит одеяло',
    quiltT.start === 'needle/85' && quiltT.scrap === '1/scrap' && quiltT.quilt === 'quilt/true/0/quiltland/4/true/scrap/1/1/quiltoff/true/1/4' && quiltT.gone === 0 && quiltT.elite === '1,0/0/1/0' && quiltT.few === '0/0/20' && quiltT.other === '0/0' && quiltT.frail === 'true/true' && quiltT.save === '1/4/true'
      && quiltT.frames.split(',').every(v => v > 8) && quiltT.card === 3, JSON.stringify(quiltT));
  // Гусли-самогуды: with six slimes about, the three nearest fall to dancing: they bite no one, are struck on each beat, harder
  // every time, and go round him one way at a distance (the next tune the other way); whoever stands by a dancer takes half
  // and is in the ring from the next beat; the one out of earshot is let be. After the last beat (twice as strong) they lie
  // dazed and dance no more. No more than `most` at once. A guardian does not dance but each beat strikes him; an elite hops
  // half as far; a sleeping mimic is let be. The ring thins out: others are called in. A run loaded in mid-dance goes on, the
  // dancers come to. With Коромысло it grows into Дым коромыслом, whose smoke chokes and slows whoever is in it (the plain
  // one leaves none)
  const gusliT = await game(() => {
    const S = window.__sr, B = weaponStats('gusli', 1, 0), mk = (id, lv) => {
      const g = createGame(4, { map: 'forest' }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9; g.props.length = 0;
      for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      g.stats.crit = -1; g.weapons[0].cd = 0;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, dx, dy) => { const h = g.hero, e = S.spawnEnemy(g, type, h.x + dx, h.y + dy); e.hp = e.maxHp = 1e4; e.speed = 0; e.riseT = 0; return e; };
    const ev = [], step = (g, n) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } };
    const beats = (g, n) => { for (let i = 0, to = g.gusStamps + n; i < 600 && g.gusStamps < to; i++) step(g, 1); };
    const lost = e => Math.round(e.maxHp - e.hp), about = (e, d) => Math.abs(lost(e) - d) <= d * 0.1 + 1.5, r = {}, turn = (h, e) => Math.atan2(e.y - h.y, e.x - h.x);
    { const { g, h, w } = mk('gusli'), at = [[40, 0], [-6, 44], [-46, -8], [0, -66], [66, 40], [120, 0]], L = at.map(([x, y]) => foe(g, 'slime', x, y));
      step(g, 2); r.start = [L.map(e => +(e.jigT > 0)).join(''), !!w.tune, g.gusDanced].join('/');
      const a0 = turn(h, L[0]); beats(g, 1); r.first = L.map(e => about(e, B.dmg) ? 1 : lost(e)).join(',');
      beats(g, 1); const a1 = turn(h, L[0]); r.second = [L.slice(0, 3).every(e => about(e, B.dmg * (2 + B.rise))), a1 > a0 + 0.2, L.slice(0, 3).every(e => { const d = Math.hypot(e.x - h.x, e.y - h.y); return d > 30 && d < 64; })].join('/');
      beats(g, B.beats - 2); let all = 0; for (let k = 0; k < B.beats; k++) all += B.dmg * (1 + B.rise * k) * (k === B.beats - 1 ? B.fin : 1);
      r.end = [L.slice(0, 3).every(e => Math.abs(lost(e) - all) < all * 0.08), L.slice(0, 3).every(e => !(e.jigT > 0) && e.dazeT > 0.5), w.tune === null, w.cd > B.cd * 0.9, lost(L[5]), g.gusN, g.gusStamps, h.hp === h.maxHp].join('/');
      r.ev = ev.filter(e => /^(gusli|jig)/.test(e)).join('+');
      w.cd = 0; step(g, 40); const b0 = turn(h, L[0]); beats(g, 1); step(g, 20); r.back = Math.sin(turn(h, L[0]) - b0) < -0.1; }
    { const { g } = mk('gusli'), L = [foe(g, 'slime', 40, 0), foe(g, 'slime', 52, 8)], o = foe(g, 'slime', 90, 30); g.weapons[0].st.count = 1; beats(g, 1); const a = [about(L[0], B.dmg), about(L[1], B.dmg * B.spl), lost(o)].join(); beats(g, 1); r.join = [a, about(L[1], B.dmg * (B.spl + 1 + B.rise)), g.gusBest, g.gusDanced].join('/'); }
    { const { g } = mk('gusli'), L = []; for (let i = 0; i < 30; i++) L.push(foe(g, 'slime', Math.cos(i * 0.21) * (38 + i % 3 * 9), Math.sin(i * 0.21) * (38 + i % 3 * 9))); beats(g, 4); r.most = g.gusBest === B.most; }
    { const { g } = mk('gusli'), b = foe(g, 'golem', 50, -10), x = b.x; g.hero.iframes = 1e9; beats(g, 1); r.boss = [!!b.boss, b.jigT > 0, about(b, B.dmg), Math.abs(b.x - x) < 0.01].join('/'); }
    { const { g, h } = mk('gusli'), a = foe(g, 'slime', 50, 0), b = foe(g, 'slime', -50, 0); a.elite = true; const go = e => { const x = e.x, y = e.y; return () => Math.hypot(e.x - x, e.y - y); }; step(g, 1); const p = go(a), q = go(b); step(g, 17); r.elite = [Math.round(q() / p() * 10) / 10, Math.abs(q() - B.hop) < 1.5].join('/'); }
    { const { g } = mk('gusli'), m = foe(g, 'mimic', 40, 0); m.sleep = true; step(g, 60); r.sleep = [m.sleep, lost(m), g.gusN].join('/'); }
    { const { g } = mk('gusli'), L = [foe(g, 'slime', 40, 0), foe(g, 'slime', -40, 0), foe(g, 'slime', 0, 40), foe(g, 'slime', 0, -70)]; beats(g, 1); const w0 = L[3].jigT > 0; L[0].hp = 1; beats(g, 1); r.thin = [w0, L[0].dead, L[3].jigT > 0].join('/'); }
    { const { g } = mk('gusli'); foe(g, 'slime', 40, 0); beats(g, 2); const n = g.enemies[0].jigT > 0, q = loadRun(saveRun(g)); step(q, 40); r.load = [n, q.gusN, q.gusStamps, q.enemies[0].jigT > 0, (q.weapons[0].cd = 0, step(q, 60), q.gusN)].join('/'); }
    { const run = id => { const { g, w } = mk(id), a = foe(g, 'slime', 40, 0), E = weaponStats(id, 1, 0), n0 = ev.length; beats(g, E.beats); step(g, 1); const c = w.smokes && w.smokes[0], x0 = lost(a); step(g, 5); const slow = a.slowT > 0 && a.slowBy === 'reek'; w.cd = 1e9; step(g, 200); return [c ? Math.round(c.r) : 0, slow, g.gusReek, Math.round((lost(a) - x0) / (E.choke || 1)), w.smokes ? w.smokes.length : '-', ev.slice(n0).includes('jigsmoke')].join('/'); };
      r.evo = [run('revel'), run('gusli')].join(' '); }
    { const { g } = mk('gusli', 6), before = getEvolutions(g).map(e => e.id).join(); S.applyUpgrade(g, { kind: 'passive', id: 'yoke', level: 1 }); r.grow = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'gusli', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    r.icons = [/^data:image/.test(S.renderer.iconURL('iGusli', 3)), /^data:image/.test(S.renderer.iconURL('iRevel', 3)), S.renderer.sprite('gusli', 5).width].join();
    return r;
  });
  check('Гусли-самогуды: трое ближних пускаются в пляс, никого не кусают, с каждым тактом им больнее, и ходят вокруг героя по кругу, в следующий раз в другую сторону; кто стоял рядом с плясуном, получает половину и встаёт в хоровод; дальний не слышит; после последнего такта падают; больше положенного не пляшут; страж не пляшет, но каждый такт бьёт и его; элита прыгает вполовину; спящую обманку не будят; павшего сменяет другой; забег грузится посреди пляски; с Коромыслом растут в Дым коромыслом: дым душит и держит; цифры на карточках',
    JSON.stringify(gusliT) === '{"start":"111000/true/3","first":"1,1,1,0,0,0","second":"true/true/true","end":"true/true/true/true/0/1/6/true","ev":"gusli+jig0+jig1+jig2+jig3+jig4+jigend","back":true,"join":"true,true,0/true/2/2","most":true,"boss":"true/false/true/true","elite":"2/true","sleep":"true/0/0","thin":"false/true/true","load":"true/1/2/false/2","evo":"66/true/6/5/0/true 0/false/0/0/-/false","grow":"-/revel","card":"Урон 5 → 8|Тактов 6 → 8|Хоровод до 10 → 14|Играют раз в 2,5 → 1,8 с|Урон 8 → 12 · Пляшут сразу 3 → 5","icons":"true,true,36"}', JSON.stringify(gusliT));
  // Гусляр starts with Гусли-самогуды and 85 health. With each tune the hardiest foe about, not the nearest, comes out of the
  // crowd to dance squatting; the ring makes do with the others. It goes where they stand thickest and on every beat kicks out:
  // whoever is within reach but for the ring takes 0.9 of the tune's blow and flies off; it stays in sight and off his toes.
  // The last kick is harder; then it drops, half its health gone (an elite's tenth), dazed. Felled in mid-dance, another
  // takes its place. A guardian won't dance. The Странник with the same psaltery calls nobody. A run loaded in mid-dance goes on
  const soloT = await game(() => {
    const S = window.__sr, K = S.CONFIG.hero.solo, B = weaponStats('gusli', 1, 0), mk = hero => {
      const g = createGame(4, { map: 'forest', hero }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9; g.props.length = 0;
      if (!g.weapons.some(w => w.id === 'gusli')) { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'gusli', level: 1 }); }
      g.stats.crit = -1; g.weapons[0].cd = 0;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, dx, dy, hp) => { const h = g.hero, e = S.spawnEnemy(g, type, h.x + dx, h.y + dy); e.hp = e.maxHp = hp || 1e4; e.speed = 0; e.riseT = 0; return e; };
    const ev = [], step = (g, n, f) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; if (f) f(); } };
    const beats = (g, n, f) => { for (let i = 0, to = g.gusStamps + n; i < 600 && g.gusStamps < to; i++) step(g, 1, f); };
    const lost = e => Math.round(e.maxHp - e.hp), about = (e, d) => Math.abs(lost(e) - d) <= d * 0.1 + 1.5, solo = e => e.jigT > 0 && e.solo === e.jigN, r = {};
    { const { g, h } = mk('gusliar'); r.start = [g.weapons.map(w => w.id).join(), h.maxHp, S.HEROES.gusliar.perks.length].join('/'); }
    { const { g, h, w } = mk('gusliar'), ring = [foe(g, 'slime', -40, 0), foe(g, 'slime', -20, 40), foe(g, 'slime', -20, -40)], a = foe(g, 'slime', 56, 0, 2e4), near = [foe(g, 'slime', 66, 24), foe(g, 'slime', 56, 28), foe(g, 'slime', 74, 20)];
      step(g, 2); r.call = [solo(a), ring.every(e => e.jigT > 0 && !solo(e)), near.some(e => e.jigT > 0), g.soloN].join('/');
      beats(g, 1); const ax = a.x, ay = a.y, y1 = ay - h.y, off = e => Math.hypot(e.x - ax, e.y - ay), q = near.map(off);
      r.kick = [near.every(e => about(e, B.dmg * K.dmg)), y1 > 12, ring.every(e => about(e, B.dmg)), lost(a), g.soloHit].join('/'); step(g, 12); r.thrown = near.every((e, i) => off(e) > q[i] + 4);
      let lo = 1e9, hi = 0; beats(g, B.beats - 2, () => { const d = Math.hypot(a.x - h.x, a.y - h.y); lo = Math.min(lo, d); hi = Math.max(hi, Math.abs(a.x - h.x)); });
      const on = solo(a), x0 = lost(a); beats(g, 1); r.end = [on, x0, Math.abs(lost(a) / a.maxHp - K.worn) < 0.01, solo(a), a.dazeT > 1, lo > K.near - 8, hi < g.view.w / 2, g.soloDone, g.soloKicks, w.tune === null].join('/');
      r.ev = ev.filter(e => /^solo/.test(e)).join('+'); }
    { const { g } = mk('gusliar'), a = foe(g, 'slime', 60, 0, 2e4), b = foe(g, 'slime', 68, 20); a.elite = true; const o = [foe(g, 'slime', -40, 0), foe(g, 'slime', -20, 40), foe(g, 'slime', -20, -40)]; beats(g, 1); const k1 = about(b, B.dmg * K.dmg * K.elite); beats(g, B.beats - 1); r.elite = [k1, Math.abs(lost(a) / a.maxHp - K.wornE) < 0.01, o.length].join('/'); }
    { const { g } = mk('gusliar'), a = foe(g, 'slime', 60, 0, 2e4), b = foe(g, 'slime', 60, 40, 15e3); for (const [x, y] of [[-40, 0], [-20, 40], [-20, -40]]) foe(g, 'slime', x, y); beats(g, 1); const was = solo(a) && !solo(b); S.killEnemy(g, a); beats(g, 1); r.next = [was, solo(b), g.soloN].join('/'); }
    { const { g } = mk('gusliar'); foe(g, 'golem', 50, -10); g.hero.iframes = 1e9; beats(g, 2); const o = mk('wanderer'); for (let i = 0; i < 5; i++) foe(o.g, 'slime', 40 + i * 5, i * 9); beats(o.g, 3); r.none = [g.soloN, g.gusN, o.g.soloN, o.g.soloHit].join('/'); }
    { const { g } = mk('gusliar'); for (let i = 0; i < 6; i++) foe(g, 'slime', 40 + i * 5, i * 9 - 20, 1e4 + i); beats(g, 2); const q = loadRun(JSON.parse(JSON.stringify(saveRun(g)))); step(q, 40); const off = q.enemies.every(e => !solo(e)); q.weapons[0].cd = 0; step(q, 60); r.load = [g.soloN, off, q.soloN, q.enemies.filter(solo).length].join('/'); }
    r.frames = [S.renderer.sprite('gusliar', 5).width, S.renderer.sprite('gusliarAlt', 0).width].join();
    return r;
  });
  check('Гусляр: на наигрыш самый крепкий враг, а не ближний, идёт вприсядку туда, где гуще, хоровод обходится остальными; каждый такт он пинает всех вокруг и раскидывает их, хоровод не трогает; из виду не уходит; под конец падает: полздоровья, у элиты десятая доля; павшего сменяет другой; страж не пляшет; у Странника с теми же гуслями плясуна нет; забег грузится посреди пляски',
    JSON.stringify(soloT) === '{"start":"gusli/85/3","call":"true/true/false/1","kick":"true/true/true/0/3","thrown":true,"end":"true/0/true/false/true/true/true/1/6/true","ev":"solo+solokick+solokick+solokick+solokick+solokick+soloend","elite":"true/true/3","next":"true/true/2","none":"0/1/0/0","load":"1/true/2/1","frames":"23,23"}', JSON.stringify(soloT));
  // Портновская игла: a needle runs through five slimes one after another, each the nearest to the last (8 each), leaves the
  // sixth, and the thread drags the five into one heap, where each takes 4 × 5 more. With a gap wider than its reach it stops
  // at two (4 × 2). A guardian on the thread stays where he stands and the others come to him; an elite goes half the way. A
  // sleeping mimic is let be; a slab turned to it stops it, and it goes on to the next. The sewn round the hero are not
  // heaped on top of him. A run loaded in mid-flight goes on without it. With Шапка-невидимка it grows into Шито-крыто: two
  // needles, and the heaped lose sight of him for 2 s (not after the plain one)
  const needleT = await game(() => {
    const S = window.__sr, mk = (id, lv) => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9; g.props.length = 0;
      for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      g.stats.crit = -1; g.weapons[0].cd = 0;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, dx, dy) => { const h = g.hero, e = S.spawnEnemy(g, type, h.x + dx, h.y + dy); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const ev = [], step = (g, n) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } };
    const pull = (g, more) => { for (let i = 0; i < 200 && !g.needlePulls; i++) step(g, 1); if (more) step(g, more); };
    const lost = e => Math.round(e.maxHp - e.hp), about = (e, d) => Math.abs(lost(e) - d) <= d * 0.1 + 1, r = {};
    { const { g, w } = mk('needle'), L = [[0, -36], [24, -62], [-6, -88], [-42, -84], [-64, -52]].map(([x, y]) => foe(g, 'slime', x, y)), six = foe(g, 'slime', -76, -10);
      step(g, 25); const mid = [L.map(e => e.sewJ).join(''), L.filter(e => lost(e) >= 7 && lost(e) <= 9).length].join(); pull(g);
      const cx = L.reduce((q, e) => q + e.x, 0) / 5, cy = L.reduce((q, e) => q + e.y, 0) / 5;
      r.sew = [mid, g.needleN, g.needleStitch, g.needlePulled, g.needleBest, L.filter(e => about(e, 28)).length, L.filter(e => Math.hypot(e.x - cx, e.y - cy) < 14).length, lost(six), w.needles.length, ev.filter(e => /^needle/.test(e)).join('+')].join('/'); }
    { const { g } = mk('needle'), L = [foe(g, 'slime', 40, 0), foe(g, 'slime', 60, 20), foe(g, 'slime', -50, 0)]; pull(g); r.gap = [g.needleStitch, L.map(e => about(e, 16)).join(), g.needleBest].join('/'); }
    { const { g } = mk('needle'), b = foe(g, 'golem', 50, -10), x = b.x, y = b.y, L = [foe(g, 'slime', 30, 26), foe(g, 'slime', 70, 34)]; pull(g); r.big = [!!b.boss, Math.hypot(b.x - x, b.y - y) < 0.01, L.every(e => Math.hypot(e.x - x, e.y - y) < 12), g.needleStitch].join('/'); }
    { const { g } = mk('needle'), a = foe(g, 'slime', 40, 0), b = foe(g, 'slime', 40, -40); a.elite = true; const y = a.y; pull(g); r.elite = [Math.round(y - a.y), Math.round(b.y - y)].join('/'); }
    { const { g } = mk('needle'), m = foe(g, 'mimic', 40, 0); m.sleep = true; step(g, 60); r.sleep = [m.sleep, lost(m), g.needleN].join('/'); }
    { const { g } = mk('needle'), a = foe(g, 'shieldman', 40, 0), b = foe(g, 'slime', 74, 0), n0 = a.shield; pull(g); r.slab = [n0 - a.shield, lost(a), about(b, 12), g.needleStitch].join('/'); }
    { const { g, h } = mk('needle'), L = [[30, 0], [0, 30], [-30, 0], [0, -30]].map(([x, y]) => foe(g, 'slime', x, y)); let near = 1e9; for (let i = 0; i < 90 && !g.needlePulls; i++) { step(g, 1); near = Math.min(near, ...L.map(e => Math.hypot(e.x - h.x, e.y - h.y) - e.r - h.r)); }
      r.round = [near >= 1, Math.round(Math.hypot(L.reduce((q, e) => q + e.x, 0) / 4 - h.x, L.reduce((q, e) => q + e.y, 0) / 4 - h.y)) > 20].join('/'); }
    { const { g } = mk('needle'); foe(g, 'slime', 40, 0); foe(g, 'slime', 80, 0); step(g, 9); const n = g.weapons[0].needles.length, q = loadRun(saveRun(g)); r.load = [n, q.weapons[0].needles, q.needleN, (step(q, 200), q.needlePulls > 0)].join('/'); }
    { const run = id => { const { g } = mk(id), L = [[30, -40], [50, -60], [70, -40], [-30, 40], [-50, 60], [-70, 40]].map(([x, y]) => foe(g, 'slime', x, y)); pull(g, 6); const n = g.needleN, hid = L.filter(e => e.lost).length; g.weapons.length = 0; step(g, 130); return [n, hid, g.needleHid, L.filter(e => e.lost).length].join('/'); };
      r.evo = [run('tightsewn'), run('needle')].join(' '); }
    { const { g } = mk('needle', 6), before = getEvolutions(g).map(e => e.id).join(); S.applyUpgrade(g, { kind: 'passive', id: 'hat', level: 1 }); r.grow = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'needle', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    r.icons = [/^data:image/.test(S.renderer.iconURL('iNeedle', 3)), /^data:image/.test(S.renderer.iconURL('iTightsewn', 3)), S.renderer.sprite('sewKnot', 3).width].join();
    return r;
  });
  check('Портновская игла: прошивает пятерых подряд, каждый раз ближайшего (по 8), шестого не трогает, нитка стаскивает их в кучу (ещё по 4 × 5); дальше своего шага не достаёт (двое, 4 × 2); страж стоит, остальные едут к нему, элита едет полпути; спящую обманку не шьёт, щит её отводит, и она идёт к следующему; на героя кучу не наваливает; переживает загрузку забега; с Шапкой-невидимкой растёт в Шито-крыто: две иглы, и стянутые две секунды тебя не видят; цифры на карточках',
    needleT.sew === '012,3/1/5/5/5/5/5/0/0/needle+needlein+needlein+needlein+needlein+needlein+needletight+needleheap' && needleT.gap === '2/true,true,false/2' && needleT.big === 'true/true/true/3' && needleT.elite === '5/-7' && needleT.sleep === 'true/0/0'
      && needleT.slab === '1/0/true/1' && needleT.round === 'true/true' && needleT.load === '1//1/true' && needleT.evo === '2/6/6/0 1/0/0/0' && needleT.grow === '-/tightsewn' && needleT.icons === 'true,true,19'
      && needleT.card === 'Урон 8 → 12|Врагов на нитку 5 → 7|Шьёт раз в 1,8 → 1,5 с|За каждого на нитке 4 → 5|Врагов на нитку 7 → 9 · Урон 12 → 17', JSON.stringify(needleT));
  // Солнечный зайчик: the hero runs left with a slime ahead and three behind him: the hare lands among the three (15 each),
  // the one ahead is not touched; with nobody about it hops to the spot 52 across from his way. He stands: it goes to the
  // knot of three, not to the nearer single slime. Two hares never aim at one knot. A sleeping mimic is not woken. With the
  // cuckoo clock it grows into Солнцеворот: four hares, one on each side, and the ground goes on burning (Зайчик's doesn't)
  const hareT = await game(() => {
    const S = window.__sr, mk = (id, lv) => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9; g.props.length = 0;
      for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      g.stats.crit = -1;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, dx, dy) => { const h = g.hero, e = S.spawnEnemy(g, type, h.x + dx, h.y + dy); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const ev = [], step = (g, n, x, y) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: x || 0, y: y || 0 }); ev.push(...g.events); g.events.length = 0; } };
    const lost = e => Math.round(e.maxHp - e.hp), hit = L => L.filter(e => lost(e) > 0).length, r = {};
    { const A = mk('hare'), g = A.g, three = [foe(g, 'slime', 50, 0), foe(g, 'slime', 58, 6), foe(g, 'slime', 57, -7)], one = foe(g, 'slime', -60, 0);
      step(g, 9, -1, 0); const up = A.w.hares[0].up; step(g, 20, -1, 0);
      r.run = [up, g.hareN, g.hareHits, g.hareBest, three.every(e => lost(e) >= 13 && lost(e) <= 17), lost(one), A.w.hares[0].flip, ev.filter(e => /^hare/.test(e)).join('+')].join('/'); }
    { const A = mk('hare'), g = A.g, h = A.h; step(g, 29, 0, -1); const c = A.w.hares[0]; r.empty = [g.hareN, g.hareHits, Math.round(c.x - h.x), Math.round(c.y1 - h.y) >= 52 && Math.round(c.y1 - h.y) < 80].join('/'); }
    { const A = mk('hare'), g = A.g, single = foe(g, 'slime', 0, 34), knot = [foe(g, 'slime', -70, 0), foe(g, 'slime', -78, 5), foe(g, 'slime', -77, -6)]; step(g, 29); r.stand = [hit(knot), hit([single])].join('/'); }
    { const A = mk('hare', 5), g = A.g, k1 = [foe(g, 'slime', -70, 0), foe(g, 'slime', -78, 5), foe(g, 'slime', -77, -6)], k2 = [foe(g, 'slime', 66, 0), foe(g, 'slime', 74, 5)]; step(g, 50); r.two = [A.w.hares.length, hit(k1), hit(k2)].join('/'); }
    { const A = mk('hare'), g = A.g, m = foe(g, 'mimic', 40, 0); m.sleep = true; step(g, 120); r.sleep = [m.sleep, lost(m), g.hareHits].join('/'); }
    { const burn = id => { const A = mk(id), g = A.g, L = [[60, 0], [-60, 0], [0, 60], [0, -60]].map(([x, y]) => foe(g, 'slime', x, y)); step(g, 49, 1, 0); const n = hit(L), a = L.reduce((q, e) => q + lost(e), 0), hits = g.hareHits; for (const c of A.w.hares) c.t = -9; step(g, 60, 1, 0);
        return [A.w.hares.length, n, hits, L.reduce((q, e) => q + lost(e), 0) - a > 0, (A.w.suns || []).length].join('/'); };
      r.evo = [burn('solstice'), burn('hare')].join(' '); }
    { const A = mk('hare', 6), g = A.g, before = getEvolutions(g).map(e => e.id).join(); S.applyUpgrade(g, { kind: 'passive', id: 'cuckoo', level: 1 }); r.grow = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'hare', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    r.icons = [/^data:image/.test(S.renderer.iconURL('iHare', 3)), /^data:image/.test(S.renderer.iconURL('iSolstice', 3)), S.renderer.sprite('hare', 3).width, S.renderer.sprite('hare', 8).height].join();
    return r;
  });
  check('Солнечный зайчик: ты бежишь влево, а он приземляется справа, среди троих преследователей (по 15), того, кто впереди, не трогает; без врагов скачет в 52 напротив; стоишь на месте, выбирает троих, а не одного поближе; два зайчика не целят в одну кучку; спящего мимика не будит; с кукушкой растёт в «Солнцеворот»: четыре зайчика, и земля после них ещё пылает',
    hareT.run === 'true/1/3/3/true/0/false/harehit' && hareT.empty === '1/0/0/true' && hareT.stand === '3/0' && hareT.two === '2/3/2' && hareT.sleep === 'true/0/0' && hareT.evo === '4/4/4/true/2 1/1/1/false/0' && hareT.grow === '-/solstice' && hareT.icons === 'true,true,24,20'
      && hareT.card === 'Урон 15 → 21|Пятно 14 → 18|Скачет раз в 0,7 → 0,58 с|Зайчики 1 → 2|Урон 21 → 30 · Пятно 18 → 21', JSON.stringify(hareT));
  // Помело: a sweep of 2.4 rad, its middle at the nearest foe, takes the five slimes in it along (not one behind the hero, not
  // one 110 off) into a pile at its end, where each takes 12 + 3 × 4 and flies on; the next sweep goes the other way. A
  // guardian in its way stands fast and is only struck in passing (12). A crystal and a coin it passes over fly to the
  // hero, a crystal behind him stays. At level 6 two brooms sweep opposite sides; a sleeping mimic is let be. With Подорожник
  // it grows into Новая метла: a full circle, a foe's shot in the way is swept off (plain Помело lets it be), a pile of
  // ten gives 1 health back (one of three gives none)
  const broomT = await game(() => {
    const S = window.__sr, mk = (id, lv) => {
      const g = createGame(4, { map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.herd = null; g.herdT = 1e9; g.props.length = 0;
      for (let L = 1; L <= (lv || 1); L++) S.applyUpgrade(g, { kind: 'weapon', id, level: L });
      g.stats.crit = -1; g.weapons[0].cd = 0;
      return { g, h, w: g.weapons[0] };
    };
    const foe = (g, type, a, d) => { const h = g.hero, e = S.spawnEnemy(g, type, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const step = (g, n) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } return ev; };
    const lost = e => Math.round(e.maxHp - e.hp), ang = (g, e) => Math.atan2(e.y - g.hero.y, e.x - g.hero.x), far = (g, e) => Math.hypot(e.x - g.hero.x, e.y - g.hero.y);
    const r = {};
    { const A = mk('broom'), g = A.g, sl = [0, -1, -0.6, 0.5, 1].map((a, i) => foe(g, 'slime', a, i ? 44 : 34)), back = foe(g, 'slime', 2.6, 44), off = foe(g, 'slime', 0, 110);
      const ev = step(g, 26), mid = [g.broomCarried, sl.filter(e => lost(e) === 0).length].join(); r.pile = sl.every(e => ang(g, e) > 0.9 && ang(g, e) < 2) && Math.max(...sl.map(e => Math.hypot(e.x - sl[0].x, e.y - sl[0].y))) < 45;
      const d0 = sl.map(e => far(g, e)); ev.push(...step(g, 12));
      r.one = [mid, g.broomHits, g.broomBest, sl.every(e => lost(e) >= 21 && lost(e) <= 27), lost(back), lost(off), sl.filter((e, i) => far(g, e) > d0[i] + 4).length, ev.filter(e => /^broom/.test(e)).join('+'), A.w.dir].join('/');
      step(g, 149); r.next = [g.broomN, A.w.dir].join('/'); }
    { const A = mk('broom'), g = A.g, t = foe(g, 'golem', -0.4, 44), x = t.x, y = t.y; step(g, 40); r.big = [!!t.boss, g.broomCarried, g.broomHits, lost(t) >= 10 && lost(t) <= 14, Math.hypot(t.x - x, t.y - y) < 16].join('/'); }
    { const A = mk('broom'), g = A.g, h = A.h; foe(g, 'slime', 0, 40); const gem = (a, d) => { const o = { x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, v: 1, age: 1, mag: false }; g.gems.push(o); return o; };
      const near = gem(0.4, 62), back = gem(3, 62), coin = { kind: 'coin', x: h.x + 56, y: h.y - 20, v: 1 }; g.pickups.push(coin); step(g, 30); r.gems = [near.mag, !!back.mag, !!coin.mag, g.broomGems].join('/'); }
    { const A = mk('broom', 6), g = A.g, two = [foe(g, 'slime', 0, 36), foe(g, 'slime', 3, 44)], m = foe(g, 'mimic', 0.6, 44); m.sleep = true; step(g, 36); r.two = [g.broomCarried, two.filter(e => lost(e) > 0).length, m.sleep, lost(m)].join('/'); }
    { const shot = g => { const z = { x: g.hero.x + 60, y: g.hero.y + 20, vx: 1, vy: 0, r: 3, dmg: 0, t: 0, life: 9 }; g.hazards.push(z); return z; };
      const run = (id, n) => { const A = mk(id), g = A.g, h = A.h; g.god = false; h.hp = 50; g.stats.regen = 0; for (let i = 0; i < n; i++) foe(g, 'slime', -0.7 + i * 1.4 / n, i ? 40 + i % 3 * 8 : 32); const z = shot(g); step(g, 38); return [!!z.dead, g.blown, g.broomMend, +(h.hp - 50).toFixed(2), g.broomBest].join('/'); };
      r.evo = [run('newbroom', 10), run('newbroom', 3), run('broom', 10)].join(' '); }
    { const A = mk('broom', 6), g = A.g, before = getEvolutions(g).map(e => e.id).join(); for (let L = 1; L <= 5; L++) S.applyUpgrade(g, { kind: 'passive', id: 'plantain', level: L }); r.grow = [before || '-', getEvolutions(g).map(e => e.id).join()].join('/'); }
    { const live = (S.game || {}).stats, am = live && live.amount; if (live) live.amount = 0;
      r.card = [2, 3, 4, 5, 6].map(L => weaponLine({ kind: 'weapon', id: 'broom', level: L })).map(x => (x.swap ? '' : '+') + x.html.replace(/<[^>]+>/g, '')).join('|'); if (live) live.amount = am; }
    r.icons = [/^data:image/.test(S.renderer.iconURL('iBroom', 3)), /^data:image/.test(S.renderer.iconURL('iNewbroom', 3)), S.renderer.sprite('broom', 1).width, S.renderer.sprite('broomEvo', 2).height].join();
    return r;
  });
  check('Помело: дуга в 2,4 радиана сгребает пятерых слизней в кучу (того, что за спиной, и дальнего не трогает), в конце каждому 12 + 3 за каждого соседа и толчок дальше; следующий взмах в другую сторону; страж стоит на месте и получает 12; кристалл и монета летят к герою; на 6 уровне два помела; спящий сундук не тронут; Новая метла (с Подорожником) сметает и снаряд, а куча из десяти лечит на 1',
    broomT.pile && broomT.one === '5,5/5/5/true/0/0/5/broom+broomheapbig/1' && broomT.next === '2/-1' && broomT.big === 'true/0/1/true/true' && broomT.gems === 'true/false/true/1' && broomT.two === '2/2/true/0'
      && broomT.evo === 'true/1/1/1/10 true/1/0/0/3 false/0/0/0/10' && broomT.grow === '-/newbroom' && broomT.icons === 'true,true,44,34'
      && broomT.card === 'Урон 12 → 17|+Метёт на 72 → 84|За каждого в куче 3 → 5|Метёт раз в 2,8 → 2,2 с|Помела 1 → 2', JSON.stringify(broomT));
  // Княжна: she starts with Гранёный венец and 85 health. A crystal at her feet sends a shard out: it fells a frail
  // skeleton 40 ahead, and there it bursts into two splinters, 0.45 rad either side of its way, that fly half as far and
  // strike the two skeletons 30 on and 14 to each side for 0.6 of its blow (~7). The wanderer's shard fells the frail one
  // and nothing bursts. With no crystal, her empty crown sends a shard by itself after 1 s at a skeleton 60 off, then
  // every second; with none in reach (200 off) it waits; the wanderer's crown sends none
  const princessT = await game(() => {
    const S = window.__sr, run = hero => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9;
      if (hero !== 'princess') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'crown', level: 1 }); }
      g.stats.crit = -1; const w = g.weapons[0]; w.cd = 0;
      const foe = (x, y, hp) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.hp = e.maxHp = hp; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
      const a = foe(h.x + 40, h.y, 5), b = foe(h.x + 70, h.y - 14.5, 1e4), c = foe(h.x + 70, h.y + 14.5, 1e4);
      g.gems.push({ x: h.x + 3, y: h.y, v: 1, vx: 0, vy: 0, mag: true, age: 0, born: g.t });
      let kids = [], burst = 0, ev = 0;
      for (let i = 0; i < 40; i++) {   // (before her empty crown sends one by itself)
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        for (const p of g.projectiles) if (p.kind === 'shard' && p.kid && !kids.includes(p)) kids.push(p);
        if (g.fx.some(f => f.type === 'shardburst')) burst++;
      }
      ev = g.events.filter(v => v === 'crownsplit').length;   // (nothing clears them here)
      const hit = [b, c].map(e => Math.round(1e4 - e.hp)).sort((x, y) => x - y);
      return { count: w.st.count, shards: g.crownShards, dead: a.dead, splits: g.crownSplits, kids: kids.map(p => +Math.atan2(p.vy, p.vx).toFixed(2)).join(':'),
        life: kids.length ? +kids[0].life0.toFixed(2) : 0, hit, burst: burst > 0, ev };
    };
    const self = (hero, far) => {
      const g = createGame(4, { hero, map: 'forest', god: true }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9;
      if (hero !== 'princess') { g.weapons.length = 0; S.applyUpgrade(g, { kind: 'weapon', id: 'crown', level: 1 }); }
      g.stats.crit = -1; g.weapons[0].cd = 0;
      const e = S.spawnEnemy(g, 'skeleton', h.x, h.y + (far ? 200 : 60)); e.hp = e.maxHp = 1e4; e.dmg = 0; e.speed = 0; e.riseT = 0;
      const at = [];
      for (let i = 1; i <= 130; i++) { const n0 = g.crownShards; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (g.crownShards > n0) at.push(i); }
      const p = g.projectiles.find(o => o.kind === 'shard');
      return [at.join(':') || '-', p ? +Math.atan2(p.vy, p.vx).toFixed(2) : '-', g.crownSelfN].join();
    };
    const g0 = createGame(4, { hero: 'princess' });
    return { start: g0.weapons.map(w => w.id).join() + '/' + g0.hero.maxHp, p: run('princess'), w: run('wanderer'),
      self: self('princess'), far: self('princess', true), wself: self('wanderer'),
      frames: S.renderer.sprite('princess', 5).width, alt: S.renderer.sprite('princessAlt', 0).width, small: S.renderer.sprite('shard', 5).width,
      card: S.HEROES.princess.perks.length };
  });
  check('Княжна: с Гранёным венцом; осколок, сразивший врага, раскалывается на два, они летят в стороны вдвое ближе и ранят двоих дальше на 0,6 удара; пустой венец сам выпускает осколок раз в секунду в ближнего врага; у Странника ни того, ни другого',
    princessT.start === 'crown/85' && princessT.p.count === 1 && princessT.p.shards === 1 && princessT.p.dead && princessT.p.splits === 2
      && princessT.p.kids === '-0.45:0.45' && princessT.p.life === 0.29 && princessT.p.hit[0] >= 6 && princessT.p.hit[1] <= 8
      && princessT.p.burst && princessT.p.ev === 1
      && princessT.w.count === 1 && princessT.w.shards === 1 && princessT.w.dead && princessT.w.splits === 0 && princessT.w.kids === '' && princessT.w.hit.join() === '0,0'
      && /^6[01]:12[01]$/.test(princessT.self.split(',')[0]) && princessT.self.endsWith(',1.57,2') && princessT.far === '-,-,0' && princessT.wself === '-,-,0'
      && princessT.frames > 15 && princessT.alt > 15 && princessT.small === 7 && princessT.card === 3, JSON.stringify(princessT));
  // Гремучий газ: from 3:20 on the mines three clouds seep up round the hero; a blow on a foe standing in one lights it, the
  // flame runs 0.6 s, then it bursts: the foes in it are hurt and thrown out, the hero in it is hurt, the cloud touching it
  // catches and bursts too; a foe outside and a far cloud are untouched; the far one thins away. A hero outside is safe (own states)
  const gasT = await game(() => {
    const S = window.__sr, C = S.CONFIG.gas, F = S.CONFIG.bog.foot, ev = {};
    const mk = () => {
      const g = createGame(6, { map: 'mines' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && k !== 'gasT' && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0;
      return g;
    };
    const step = (g, n) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; } };
    const setup = (g, heroIn) => {
      const h = g.hero;
      g.gasT = g.t; step(g, 1);
      const spawn = { n: g.gas.length, d: g.gas.map(c => Math.round(Math.hypot(c.x - h.x, (c.y - h.y - F) / C.squash))) };
      const [A, B, D] = g.gas;
      A.x = h.x + (heroIn ? 0 : 60); A.y = h.y + F; B.x = A.x + 40; B.y = A.y; D.x = h.x - 200; D.y = A.y;
      for (const c of g.gas) c.vx = c.vy = 0;
      step(g, 60);   // grown in
      const foe = (x, y) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1000; return e; };
      return { spawn, A, B, D, inA: foe(A.x - 10, A.y), out: foe(A.x + 10, A.y + 40), inB: foe(B.x + 8, B.y) };
    };
    const g = mk(), h = g.hero, first = g.gasT, o = setup(g, true), hp0 = h.hp, x0 = o.inA.x;
    S.damageEnemy(g, o.inA, 1, 0, 0, 0);   // a blow: A catches
    const lit = { A: o.A.lit, B: o.B.lit, fuse: +o.A.fuse.toFixed(2) };
    let t = 0;
    for (; g.gas.includes(o.A) && t < 120; t++) step(g, 1);
    const boom = { t: +(t / 60).toFixed(2), hitA: Math.round(1000 - o.inA.hp - 1), out: o.out.hp, hurt: hp0 - h.hp, bLit: o.B.lit };
    step(g, 30);
    boom.pushed = Math.round(x0 - o.inA.x);   // out, away from the middle of A (B burst on the far side)
    const chain = { b: !g.gas.includes(o.B), hitB: Math.round(1000 - o.inB.hp), d: g.gas.includes(o.D) && !o.D.lit, booms: g.gasBooms, hits: g.gasHits };
    step(g, 60 * 31);
    const after = { left: g.gas.length, booms: g.gasBooms };
    const g2 = mk(), o2 = setup(g2, false), hp2 = g2.hero.hp;
    S.damageEnemy(g2, o2.inA, 1, 0, 0, 0); step(g2, 60);
    return { first, spawn: o.spawn, lit, boom, chain, after, safe: { gone: !g2.gas.includes(o2.A), hurt: hp2 - g2.hero.hp }, ev: ['gasup', 'gaslit', 'gashit'].map(k => ev[k] || 0).join() + '/' + ((ev.gasboom || 0) + (ev.gasboomfar || 0)),
      spr: S.renderer.sprite('gasPuff', 0).width };
  });
  check('Гремучий газ в копях: облака вокруг героя; удар по врагу в облаке поджигает его, через 0,6 с взрыв ранит и раскидывает врагов в нём и героя, соседнее облако рвёт следом, дальнее тает',
    gasT.first === 200 && gasT.spawn.n === 3 && gasT.spawn.d.every(d => d >= 44 && d <= 96) && gasT.lit.A && !gasT.lit.B && gasT.lit.fuse === 0.6
      && gasT.boom.t >= 0.58 && gasT.boom.t <= 0.64 && gasT.boom.hitA >= 60 && gasT.boom.hitA <= 80 && gasT.boom.pushed > 3 && gasT.boom.out === 1000 && gasT.boom.hurt === 14 && gasT.boom.bLit
      && gasT.chain.b && gasT.chain.hitB >= 60 && gasT.chain.d && gasT.chain.booms === 2 && gasT.chain.hits === 1 && gasT.after.left === 0 && gasT.after.booms === 2
      && gasT.safe.gone && gasT.safe.hurt === 0 && gasT.ev === '2,2,1/4' && gasT.spr > 10, JSON.stringify(gasT));
  // Самоцветная жила: from 2:30 on the mines a crystal vein rises 42–72 from the hero. It is solid: the hero walking into it
  // stops at its edge, a skeleton goes round it. Standing against it he digs a crystal out every 0.4 s; a weapon's blow knocks
  // one out (no sooner than 0.12 s after the last); a crystal is worth 3.5% of the level's need, the last, its heart, four
  // times that, and then it crumbles. One left alone sinks after 32 s with all 18 in it (own states)
  const veinT = await game(() => {
    const S = window.__sr, C = S.CONFIG.vein, F = S.CONFIG.bog.foot, ev = {};
    const mk = () => { const g = createGame(6, { map: 'mines', god: true });
      for (const k of Object.keys(g)) if (/T$/.test(k) && k !== 'veinT' && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; return g; };
    const step = (g, n, inp = { x: 0, y: 0 }) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; } };
    const g = mk(), h = g.hero, first = g.veinT; g.veinT = g.t; g.level = 10; step(g, 1);
    const v = g.vein, d = Math.round(Math.hypot(v.x - h.x, (v.y - h.y - F) / C.squash)), up = !!v && v.left === 18;
    step(g, 60);
    const to = () => { const dx = v.x - h.x, dy = v.y - (h.y + F), dl = Math.hypot(dx, dy) || 1; return { x: dx / dl, y: dy / dl }; };
    for (let i = 0; i < 240 && !v.digging; i++) step(g, 1, to());
    let n = 0; for (; n < 60 && v.chips === 0; n++) step(g, 1, to());
    const dig = { steps: n, xp: g.veinXp, dug: g.veinDug };
    step(g, 10, to()); const edge = +Math.hypot(h.x - v.x, (h.y + F - v.y) / C.squash).toFixed(1);
    step(g, 30, { x: -to().x, y: -to().y }); step(g, 2);   // off it: no more digging
    const c1 = v.chips, still = (step(g, 60), v.chips === c1 && !v.digging);
    const hits = []; S.damageEnemy(g, v, 5, 0, 0, 0); hits.push(v.chips - c1); step(g, 3); S.damageEnemy(g, v, 5, 0, 0, 0); hits.push(v.chips - c1); step(g, 6); S.damageEnemy(g, v, 5, 0, 0, 0); hits.push(v.chips - c1);
    const xp0 = g.veinXp; v.left = 1; step(g, 8); S.damageEnemy(g, v, 5, 0, 0, 0);
    const heart = { xp: g.veinXp - xp0, done: g.veinDone, end: v.end, solid: (() => { const x = h.x, y = h.y; h.x = v.x; h.y = v.y - F; step(g, 1); const moved = h.x !== v.x || h.y !== v.y - F; h.x = x; h.y = y; return moved; })() };
    step(g, 90); const gone1 = g.vein === null;
    // a skeleton walking at the hero on the far side goes round it
    const G = mk(), H = G.hero; G.veinT = G.t; step(G, 61); const w = G.vein; H.x = w.x - 60; H.y = w.y - F;
    const sk = S.spawnEnemy(G, 'skeleton', w.x + 40, w.y - 7); sk.dmg = 0;
    let inside = 1e9; for (let i = 0; i < 180; i++) { step(G, 1); H.x = w.x - 60; H.y = w.y - F; inside = Math.min(inside, Math.hypot(sk.x - w.x, (sk.y + sk.r * 0.6 - w.y) / C.squash) - (C.r + sk.r * 0.6)); }
    const passed = sk.x < w.x - 5;
    // one left alone sinks with all its crystals
    const L = mk(); L.veinT = L.t; step(L, 1); const lv = L.vein; step(L, 60 * 32); const sank = { lost: L.veinLost, end: lv.end, ev: ev.veingone }; step(L, 80); sank.gone = L.vein === null;
    return { first, d, up, dig, edge, still, hits: hits.join(), heart, gone1, inside: +inside.toFixed(1), passed, sank,
      ev: ['veinup', 'veinchip', 'veinheart', 'veingone'].map(k => ev[k] || 0).join(), spr: S.renderer.sprite('vein', 0).width };
  });
  check('Самоцветная жила в копях: встаёт в 42–72 от героя; сквозь неё не пройти, скелет обходит; вплотную герой выкапывает кристалл раз в 0,4 с, удар оружия выбивает кристалл (не чаще раза в 0,12 с); последний, сердце, стоит четырёх; брошенная через 32 с уходит со всеми 18',
    veinT.first === 150 && veinT.d >= 42 && veinT.d <= 72 && veinT.up && veinT.dig.steps >= 23 && veinT.dig.steps <= 26 && veinT.dig.xp === 2 && veinT.dig.dug === 1 && veinT.edge >= 13.5 && veinT.edge <= 14.5
      && veinT.still && veinT.hits === '1,1,2' && veinT.heart.xp === 8 && veinT.heart.done === 1 && veinT.heart.end === 'done' && veinT.gone1 && veinT.inside >= -0.6 && veinT.passed
      && veinT.sank.lost === 18 && veinT.sank.end === 'sink' && veinT.sank.gone && veinT.spr >= 24, JSON.stringify(veinT));
  // Маятник: from 4:00 on the ruins a blade on a chain comes down 28–40 ahead of the walking hero, its line square to his way;
  // coming down (2 s) it cuts nothing; then it slays a plain foe on its line, takes a quarter from an elite each pass
  // (there and back: two), leaves one a step off the line whole, and cuts the hero for 14 once a pass (a dash goes
  // through); it swings 22 s, rises 1 s and is gone; the next comes 170 s after the first
  const pendT = await game(() => {
    const S = window.__sr, C = S.CONFIG.pendulum, F = S.CONFIG.bog.foot, ev = {};
    const mk = god => {
      const g = createGame(7, { map: 'ruins', god });
      for (const k of Object.keys(g)) if (/T$/.test(k) && k !== 'pendT' && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.stats.crit = -1; g.stats.regen = 0;
      return g;
    };
    const step = (g, n, inp) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; } };
    const g = mk(true), h = g.hero, first = g.pendT, out = {};
    g.pendT = g.t; step(g, 1, { x: 1, y: 0 });
    const p = g.pend, t0 = g.t;
    out.ahead = +(p.x - h.x).toFixed(1); out.side = Math.abs(p.y - h.y - F) < 2; out.square = Math.abs(p.ux) <= Math.sin(C.turn) + 1e-9;
    const foe = (x, y, elite) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.hp = e.maxHp = elite ? 1000 : 1e4; e.dmg = 0; e.riseT = 0; e.speed = 0; if (elite) e.elite = true; return e; };
    h.x -= 60;   // out of the way
    const A = foe(p.x, p.y - 2.5), B = foe(p.x + p.ux * 12, p.y + p.uy * 12 - 2.5, true), E = foe(p.x - p.uy * 16, p.y + p.ux * 16 - 2.5);
    step(g, Math.round(60 * (C.warn - 0.1)));
    out.warn = [A.dead, Math.round(B.hp)].join();
    step(g, Math.round(60 * C.period));
    out.swing = [A.dead, Math.round(B.hp), Math.round(E.hp), g.pendKills, g.pendHits].join();
    while (g.pend && g.t - t0 < 40) step(g, 1);
    out.life = +(g.t - t0).toFixed(1); out.next = Math.round(g.pendT - t0);
    const G = mk(false), H = G.hero; G.pendT = G.t; step(G, 1, { x: 1, y: 0 });
    const q = G.pend; H.x = q.x; H.y = q.y - F; step(G, Math.round(60 * C.warn));
    const hp0 = H.hp; step(G, Math.round(60 * C.period / 2)); out.hurt = Math.round(hp0 - H.hp);
    step(G, Math.round(60 * C.period / 2)); out.hurt2 = Math.round(hp0 - H.hp);
    const hp1 = H.hp; for (let i = 0; i < 60 * C.period; i++) { H.dashT = 0.2; H.x = q.x; H.y = q.y - F; step(G, 1); } out.dash = Math.round(hp1 - H.hp);
    out.ev = ['pendup', 'pendswing', 'pendcut', 'pendthud', 'pendhurt'].map(k => ev[k] || 0).join();
    out.spr = S.renderer.sprite('pendBlade', 0).width;
    return { first, ...out };
  });
  check('Маятник: с 4:00 на руинах секира опускается в 28–40 впереди идущего героя поперёк его пути; 2 с не режет, потом рубит простого врага, у элиты снимает четверть за проход, шаг в сторону от черты цел, героя ранит на 14 раз за проход, рывок проносит; качается 22 с и уходит, следующая через 170 с',
    pendT.first === 240 && pendT.ahead >= 28 && pendT.ahead <= 40 && pendT.side && pendT.square && pendT.warn === 'false,1000'
      && /^true,(4[5-9]\d|5[0-5]\d),10000,1,2$/.test(pendT.swing) && pendT.life >= 24.9 && pendT.life <= 25.1 && pendT.next === 170
      && pendT.hurt === 14 && pendT.hurt2 === 28 && pendT.dash === 0 && /^2,\d+,1,\d+,2$/.test(pendT.ev) && +pendT.ev.split(',')[3] >= 2 && pendT.spr >= 20, JSON.stringify(pendT));
  // Старая штольня: from 2:55 on the mines two shaft mouths open, one 34–46 from the hero, the other 120–140 beyond it on
  // the far side from the crowd. Walking into one, the hero runs underground to the other (the stick does nothing, no blow
  // reaches him), climbs out 12 beyond it, and rock bursts out: a foe beside the far mouth takes 30 (±10%) and is thrown
  // off. A mouth takes him again 0.8 s later; after four runs both fall in, and a pair nobody used falls in after 30 s
  const shaftT = await game(() => {
    const S = window.__sr, C = S.CONFIG.shaft, F = S.CONFIG.bog.foot, ev = {};
    const mk = () => {
      const g = createGame(5, { map: 'mines' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && k !== 'shaftT' && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.stats.crit = -1;
      return g;
    };
    const step = (g, n, inp) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, typeof inp === 'function' ? inp() : inp || { x: 0, y: 0 }); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; } };
    const g = mk(), h = g.hero, first = g.shaftT;
    for (let i = 0; i < 6; i++) { const e = S.spawnEnemy(g, 'skeleton', h.x - 60, h.y + (i - 2.5) * 8); e.hp = e.maxHp = 1e4; e.dmg = 0; e.riseT = 0; e.speed = 0; }
    g.shaftT = g.t; step(g, 1);
    const m = g.shaft, near = Math.round(Math.hypot(m.ax - h.x, (m.ay - h.y - F) / C.squash)), far = Math.round(Math.hypot(m.bx - m.ax, m.by - m.ay)), away = m.bx > m.ax;
    step(g, 40);
    const go = (tx, ty) => () => { const dx = tx - h.x, dy = ty - h.y - F, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; };
    const into = (x, y) => { let n = 0; while (g.shaft && !g.shaft.ride && n < 600) { step(g, 1, go(x, y)); n++; } return n; };
    const ride = () => { let n = 0; while (g.shaft && g.shaft.ride && n < 120) { step(g, 1, { x: 0, y: 1 }); n++; } return n; };
    into(m.ax, m.ay);
    const hp0 = h.hp, safe = hurtHero(g, 20, 'skeleton') === false && h.hp === hp0;
    const foe = S.spawnEnemy(g, 'skeleton', m.bx + 6, m.by - F); foe.hp = foe.maxHp = 1e4; foe.dmg = 0; foe.riseT = 0; foe.speed = 0;
    const fx0 = foe.x, steps = ride();
    const out = { steps, dist: Math.round(Math.hypot(h.x - m.bx, h.y + F - m.by)), hit: 1e4 - foe.hp, trips: m.trips, cd: +m.cd.toFixed(2) };
    step(g, 20); out.thrown = Math.round(foe.x - fx0);
    out.back = into(m.bx, m.by); ride();
    into(m.ax, m.ay); ride(); into(m.bx, m.by); ride();
    out.fall = [m.trips, m.end, g.shaftTrips].join(); step(g, 61); out.gone = g.shaft === null;
    const G = mk(); G.shaftT = G.t; step(G, 1); const t0 = G.t; step(G, 60 * 30 + 1);
    const idle = { unused: G.shaftUnused, end: !!(G.shaft && G.shaft.end), next: Math.round(G.shaftT - t0) }; step(G, 61); idle.gone = G.shaft === null;
    return { first, near, far, away, safe, out, idle, ev: ['shaftup', 'shaftin', 'shaftout', 'shaftfall'].map(k => ev[k] || 0).join(), spr: S.renderer.sprite('shaft', 0).width };
  });
  check('Старая штольня: две ямы (рядом и в 120–140 шагах по ту сторону от толпы); под землёй герой неуязвим и бежит к другой, выходит в 12 шагах за ней, камни бьют врага у выхода на 30 и отбрасывают; через 0,8 с можно обратно; после четырёх ходов или 30 с штольни обваливаются',
    shaftT.first === 175 && shaftT.near >= 34 && shaftT.near <= 46 && shaftT.far >= 120 && shaftT.far <= 140 && shaftT.away && shaftT.safe
      && shaftT.out.steps >= 22 && shaftT.out.steps <= 28 && shaftT.out.dist === 12 && shaftT.out.hit >= 27 && shaftT.out.hit <= 33 && shaftT.out.thrown > 5 && shaftT.out.trips === 1 && shaftT.out.cd === 0.8
      && shaftT.out.back >= 26 && shaftT.out.back <= 32 && shaftT.out.fall === '4,true,4' && shaftT.out.gone
      && shaftT.idle.unused === 1 && shaftT.idle.end && shaftT.idle.next === 105 && shaftT.idle.gone && shaftT.ev === '2,4,4,2' && shaftT.spr >= 28, JSON.stringify(shaftT));
  // Гейзеры: from 2:45 on the ash three vents crack open round the hero and blow in turn, each every 6 s (it bubbles 1.2 s,
  // then steams 0.6 s); a foe on a blowing vent is scalded (60) and flung up and out; a foe off it is left; the hero on one
  // is thrown 100 the way he walks, untouchable on the way, and landing knocks the foes round him back (20); after 26 s
  // the vents close, twelve blows in all (own states)
  const geyT = await game(() => {
    const S = window.__sr, C = S.CONFIG.geyser, F = S.CONFIG.bog.foot, ev = [];
    const g = createGame(6, { map: 'ash', god: true }), h = g.hero, first = g.geyserT;
    for (const k of Object.keys(g)) if (/T$/.test(k) && k !== 'geyserT' && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
    g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0;
    let t0 = g.t;
    const step = (n, inp = { x: 0, y: 0 }, hold) => { for (let i = 0; i < n; i++) { if (hold) hold(); S.stepGame(g, 1 / 60, inp); for (const v of g.events) if (/^geyser/.test(v)) ev.push(v + '@' + (g.t - t0).toFixed(1)); g.events.length = 0; } };
    g.geyserT = g.t; step(1);
    const [A] = g.geysers;
    const spawn = { n: g.geysers.length, d: g.geysers.map(v => Math.round(Math.hypot(v.x - h.x, (v.y - h.y - F) / C.squash))), starts: g.geysers.map(v => v.start.toFixed(1)).join() };
    const foe = (x, y) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1000; return e; };
    const on = foe(A.x + 2, A.y - 4), off = foe(A.x - 40, A.y + 30), ox = on.x, oy = on.y;
    const land = [[-14, 0], [14, 0], [0, 12]].map(([dx, dy]) => foe(A.x + 100 + dx, A.y - 2 + dy)), lx = land.map(e => e.x);
    step(1);
    let x0 = 0, flyAt = -1, ifr = 0, landAt = -1, dx = 0, dy = 0;
    for (let i = 0; i < 60 * 4 && landAt < 0; i++) {
      step(1, { x: 1, y: 0 }, () => { if (flyAt < 0) { h.x = A.x; h.y = A.y - F; x0 = h.x; } });
      if (h.fly && flyAt < 0) { flyAt = +(g.t - t0).toFixed(2); ifr = +h.iframes.toFixed(2); }
      if (flyAt >= 0 && !h.fly) { landAt = +(g.t - t0).toFixed(2); dx = Math.round(h.x - x0); dy = Math.round(h.y - (A.y - F)); }
    }
    const scald = { on: 1000 - Math.round(on.hp), flung: Math.round(Math.hypot(on.x - ox, on.y - oy)), toss: on.tossAt != null, off: off.hp };
    const thud = { hit: land.map(e => 1000 - Math.round(e.hp)).join(), pushed: land.every((e, i) => Math.abs(e.x - lx[i]) > 2 || i === 2) };
    step(60 * 26);
    return { first, spawn, flyAt, ifr, landAt, dx, dy, scald, thud, left: g.geysers.length, blows: g.geyserBlows, flights: g.geyserFlights, scalds: g.geyserScalds, lands: g.geyserLandHits,
      ev: ['geyserup', 'geyserfly', 'geyserland'].map(k => ev.filter(v => v.startsWith(k + '@')).length).join() + '/' + ev.filter(v => /^geyser(blow|far)@/.test(v)).length,
      evs: ev.filter(v => /^geyser(up|fly|land)@/.test(v)).join(' '), spr: S.renderer.sprite('geyserVent', 0).width };
  });
  check('Гейзеры на пепелище: три гейзера вокруг героя бьют по очереди; врага на гейзере ошпаривает и отбрасывает, врага в стороне нет; героя перебрасывает на 100 вперёд, его не задеть, а приземление отбрасывает врагов рядом; через 26 с гейзеры закрываются',
    geyT.first === 165 && geyT.spawn.n === 3 && geyT.spawn.d.every(d => d >= 38 && d <= 80) && geyT.spawn.starts === '1.2,3.2,5.2' && geyT.flyAt === 2.42 && geyT.ifr >= 0.6
      && geyT.landAt === 3.02 && geyT.dx >= 98 && geyT.dx <= 102 && Math.abs(geyT.dy) <= 1 && geyT.scald.on >= 50 && geyT.scald.on <= 70 && geyT.scald.flung > 10 && geyT.scald.toss && geyT.scald.off === 1000
      && geyT.thud.hit.split(',').every(n => +n >= 17 && +n <= 23) && geyT.thud.pushed && geyT.left === 0 && geyT.blows === 12 && geyT.flights === 1 && geyT.lands === 3
      && geyT.ev === '1,1,1/12' && geyT.spr > 10, JSON.stringify(geyT));
  // Сухая гроза: from 3:10 in the forest a dry storm passes over: three bolts 3.5 s apart, each marked 1.2 s ahead 50–80
  // from the hero; a bolt hurts the foes by it (40) and lights the grass; the fire runs from cell to cell, each burns 1.8 s
  // and leaves ash that never burns again, no further than 1.15 × its bolt's reach; the hero in flames is burnt after
  // 0.3 s and then every 0.7 s, not while dashing, not on ash; walkers in it burn, fliers pass over; the ash fades 18 s
  // after the fire is out (own states)
  const thunderT = await game(() => {
    const S = window.__sr, C = S.CONFIG.thunder, F = S.CONFIG.bog.foot, ev = [];
    const g = createGame(6, { map: 'forest', god: true }), h = g.hero, first = g.thunderT;
    for (const k of Object.keys(g)) if (/T$/.test(k) && k !== 'thunderT' && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
    g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0;
    let t0 = g.t, hits = 0;
    const step = (n, hold) => {
      for (let i = 0; i < n; i++) {
        if (hold) hold();
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        for (const v of g.events) { if (/^thunder/.test(v)) ev.push(v + '@' + (g.t - t0).toFixed(1)); if (v === 'thunderhit') hits++; }
        g.events.length = 0;
      }
    };
    g.thunderT = g.t; step(1);
    const st = g.thunder, B = st.bolts[0];
    const mark = { n: st.bolts.length, d: Math.round(Math.hypot(B.x - h.x, B.y - h.y - F)), at: +(B.at - st.t).toFixed(2) };
    const foe = (type, x, y) => { const e = S.spawnEnemy(g, type, x, y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1000; return e; };
    const struck = foe('skeleton', B.x, B.y - 3), walker = foe('skeleton', B.x + 24, B.y - 3), flier = foe('wisp', B.x - 24, B.y - 3), far = foe('skeleton', B.x + 300, B.y);
    step(Math.round(C.warn * 60) + 1);
    const bolt = { struck: 1000 - Math.round(struck.hp), far: 1000 - Math.round(far.hp), under: thunderCellAt(g, B.x, B.y), cells: Object.keys(st.cells).length };
    const inFire = () => { h.x = B.x; h.y = B.y - F; };
    hits = 0; step(30, () => { inFire(); h.dashT = 0.5; }); const dashed = hits;
    h.dashT = 0; hits = 0; step(72, inFire); const burnt = hits;
    step(18, inFire); hits = 0; step(60, inFire); const onAsh = { hits, under: thunderCellAt(g, B.x, B.y) };
    const foes = { walker: 1000 - Math.round(walker.hp), lit: walker.burnT > 0 || walker.hp < 1000 - 2 * C.dmg, flier: 1000 - Math.round(flier.hp) };
    h.x = B.x + 400; h.y = B.y;   // out of the way while the rest burns
    step(60 * 10);
    let maxR = 0; const cells = Object.values(g.thunder ? g.thunder.cells : {});
    for (const c of cells) { const b = g.thunder.bolts[c.b]; maxR = Math.max(maxR, Math.hypot((c.i + 0.5) * C.cell - b.x, (c.j + 0.5) * C.cell - b.y) / b.R); }
    const end = { out: g.thunder ? g.thunder.out >= 0 : false, n: cells.length, ash: cells.every(c => thunderCellAt(g, (c.i + 0.5) * C.cell, (c.j + 0.5) * C.cell) === 2), maxR: +maxR.toFixed(2), storms: g.thunders, bolts: g.thunderBolts, hits: g.thunderHits, dry: g.thunderDry };
    step(60 * (C.scar + 1));
    return { first, flag: !!S.MAPS.forest.thunder && !S.MAPS.pass.thunder, mark, bolt, dashed, burnt, onAsh, foes, end, gone: g.thunder === null,
      ev: ['thunderup', 'thunderwarn', 'thunderbolt', 'thunderout'].map(k => ev.filter(v => v.startsWith(k + '@')).length).join(),
      evs: ev.filter(v => !/^thunderhit/.test(v)).join(' '), spr: S.renderer.sprite('thunderGrass', 0).width };
  });
  check('Сухая гроза в лесу: молния метит место и бьёт врагов рядом; огонь бежит по траве и оставляет золу; героя жжёт в пламени, но не в рывке и не на золе; горят ходячие, не летучие',
    thunderT.first === 190 && thunderT.flag && thunderT.mark.n === 1 && thunderT.mark.d >= 49 && thunderT.mark.d <= 81 && thunderT.mark.at === 1.2
      && thunderT.bolt.struck >= 40 && thunderT.bolt.far === 0 && thunderT.bolt.under === 1 && thunderT.bolt.cells >= 9
      && thunderT.dashed === 0 && thunderT.burnt === 2 && thunderT.onAsh.hits === 0 && thunderT.onAsh.under === 2
      && thunderT.foes.walker >= 14 && thunderT.foes.lit && thunderT.foes.flier === 0
      && thunderT.end.out && thunderT.end.n >= 60 && thunderT.end.ash && thunderT.end.maxR <= 1.16 && thunderT.end.storms === 1 && thunderT.end.bolts === 3
      && thunderT.end.hits === 1 && thunderT.end.dry === 0 && thunderT.gone && thunderT.ev === '1,2,3,1' && thunderT.spr > 10, JSON.stringify(thunderT));
  // Пепельная наседка: squats 0.8 s and lays an egg 8 behind her (on the side away from the hero); the egg lies still and
  // doesn't bite, hatches 6 s later into three cinders worth 1 each, climbing out round it; one broken first hatches
  // nothing; she keeps no more than three eggs about; the egg's bestiary page says where (own states)
  const broodT = await game(() => {
    const S = window.__sr, ev = [];
    const mk = () => {
      const g = createGame(8, { map: 'ash' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0;
      return g;
    };
    const step = (g, n) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const v of g.events) if (['squat', 'lay', 'hatch'].includes(v)) ev.push(v + '@' + g.t.toFixed(2)); g.events.length = 0; } };
    const g = mk(), h = g.hero, hx = h.x, hy = h.y, t0 = g.t;
    const hen = S.spawnEnemy(g, 'brooder', h.x + 40, h.y); hen.layCd = 0; hen.speed = 0; hen.dmg = 0;
    step(g, 1);
    const squat = hen.state + '/' + hen.spr;
    step(g, 50);
    const eggs = () => g.enemies.filter(e => e.type === 'emberEgg' && !e.dead), egg = eggs()[0];
    const laid = egg ? { dx: Math.round(egg.x - hen.x), dy: Math.round(egg.y - hen.y), mine: egg.mother === hen.id, n: eggs().length } : null;
    const hp0 = h.hp; h.x = egg.x; h.y = egg.y; step(g, 60);
    const bite = hp0 - h.hp; h.x = hx; h.y = hy;
    let k = 0; while (!egg.dead && k++ < 600) step(g, 1);
    const kids = g.enemies.filter(e => e.hatched && !e.dead);
    const hatch = { kids: kids.length, type: kids.map(e => e.type).join(), xp: kids.map(e => e.xp).join(), rising: kids.every(e => e.riseT > 0),
      ring: kids.map(e => Math.round(Math.hypot(e.x - egg.x, (e.y - egg.y) / 0.7))).join(), xpGems: g.gems.length };
    k = 0; while (!eggs().length && k++ < 600) step(g, 1);
    const egg2 = eggs()[0]; S.damageEnemy(g, egg2, 1e4, 0, 0, 0);
    step(g, 60 * 7);
    const broke = { dead: egg2.dead, kids: g.enemies.filter(e => e.hatched).length };
    const g2 = mk(), hen2 = S.spawnEnemy(g2, 'brooder', g2.hero.x + 40, g2.hero.y); hen2.speed = 0; hen2.dmg = 0; hen2.layCd = 0;
    let lays = 0;
    for (let i = 0; i < 360; i++) {
      S.stepGame(g2, 1 / 60, { x: 0, y: 0 }); lays += g2.events.filter(v => v === 'lay').length; g2.events.length = 0;
      if (hen2.layCd > 0.6) hen2.layCd = 0;
      for (const e of g2.enemies) if (e.type === 'emberEgg') e.hatchT = 1e9;
    }
    return { squat, laid, bite, hatch, broke, max: { lays, eggs: g2.enemies.filter(e => e.type === 'emberEgg' && !e.dead).length, state: hen2.state },
      ev: ev.slice(0, 4).map(v => v.split('@')[0] + '@' + (+v.split('@')[1] - t0).toFixed(1)).join(), where: beastMaps('emberEgg').join(),
      spr: [S.renderer.spriteSize('brooder').w, S.renderer.spriteSize('brooderSquat').w, S.renderer.spriteSize('emberEgg').w].join() };
  });
  check('Пепельная наседка: присаживается и кладёт яйцо позади; яйцо не кусается, через 6 с из него три уголька по 1 опыта; разбитое не вылупляется; яиц не больше трёх',
    broodT.squat === 'squat/brooderSquat' && broodT.laid && broodT.laid.dx >= 8 && broodT.laid.dx <= 10 && Math.abs(broodT.laid.dy) <= 2 && broodT.laid.mine && broodT.bite === 0
      && broodT.hatch.kids === 3 && broodT.hatch.type === 'cinder,cinder,cinder' && broodT.hatch.xp === '1,1,1' && broodT.hatch.rising && broodT.hatch.ring === '8,8,8'
      && broodT.broke.dead && broodT.broke.kids === 3 && broodT.max.lays === 3 && broodT.max.eggs === 3 && broodT.max.state === null
      && broodT.ev === 'squat@0.0,lay@0.8,hatch@6.8,squat@7.8' && broodT.where === 'ash' && broodT.spr === '23,23,10', JSON.stringify(broodT));
  // Жаробрюх: walks up, stops and swells for 1.1 s with its ring on the ground, then bursts: the hero within it takes 18,
  // the foes round it the fire too; a hero who walks off in time is untouched; felled first, it bursts on the foes only;
  // an elite one never swells (own states)
  const bloatT = await game(() => {
    const S = window.__sr;
    const mk = () => {
      const g = createGame(8, { map: 'ash' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.xpNext = 1e9;
      return g;
    };
    const run = (g, n, inp, stop) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, typeof inp === 'function' ? inp(ev) : inp); for (const v of g.events) if (/swellup|blast/.test(v)) ev.push(v + '@' + g.t.toFixed(2)); g.events.length = 0; if (stop && stop(ev)) break; } return ev; };
    const at = (ev, name) => { const v = ev.find(x => x.split('@')[0] === name); return v ? +v.split('@')[1] : null; };
    // it walks up and bursts on the hero; a skeleton beside it takes the fire as well
    let g = mk(), h = g.hero;
    const b = S.spawnEnemy(g, 'bloater', h.x + 70, h.y), sk = S.spawnEnemy(g, 'skeleton', h.x + 30, h.y + 22); sk.speed = 0; sk.dmg = 0; sk.hp = sk.maxHp = 1000;
    let gap = null, hp0 = h.hp;
    const ev1 = run(g, 600, { x: 0, y: 0 }, ev => { if (gap === null && ev.length) gap = Math.round(Math.hypot(b.x - h.x, b.y - h.y)); return ev.some(v => v.startsWith('blast@')); });
    const walk = { gap, fuse: +(at(ev1, 'blast') - at(ev1, 'swellup')).toFixed(2), hit: at(ev1, 'blasthit') !== null, lost: Math.round(hp0 - h.hp), sk: Math.round(1000 - sk.hp),
      dead: b.dead, blasts: g.blasts, hits: g.blastHits, kills: g.kills, gems: g.gems.length };
    // a hero who walks off when it swells is untouched
    g = mk(); h = g.hero; const b2 = S.spawnEnemy(g, 'bloater', h.x + 60, h.y); hp0 = h.hp;
    const ev2 = run(g, 600, ev => (ev.length ? { x: -1, y: 0 } : { x: 0, y: 0 }), ev => ev.some(v => v.startsWith('blast@')));
    const dodge = { blast: at(ev2, 'blast') !== null, lost: Math.round(hp0 - h.hp), hits: g.blastHits };
    // felled next to the hero: it bursts a moment later, on the cinder by it and not on him
    g = mk(); h = g.hero; const b3 = S.spawnEnemy(g, 'bloater', h.x + 12, h.y), cin = S.spawnEnemy(g, 'cinder', h.x + 22, h.y + 8); cin.speed = 0; cin.dmg = 0; b3.speed = 0;
    run(g, 1, { x: 0, y: 0 }); hp0 = h.hp; h.iframes = 0; const t3 = g.t;
    S.damageEnemy(g, b3, 1e4, 1, 0, 0);
    const ev3 = run(g, 30, { x: 0, y: 0 });
    const felled = { late: +(at(ev3, 'blast') - t3).toFixed(2), lost: Math.round(hp0 - h.hp), cinder: cin.dead, felled: g.blastsFelled, fire: g.blastKills, self: g.blasts };
    // an elite one never swells
    g = mk(); h = g.hero; const b4 = S.spawnEnemy(g, 'bloater', h.x + 40, h.y); b4.elite = true; b4.dmg = 0;
    const ev4 = run(g, 180, { x: 0, y: 0 });
    return { walk, dodge, felled, elite: ev4.length + '/' + b4.state, where: beastMaps('bloater').join(),
      spr: [S.renderer.spriteSize('bloater').w, S.renderer.spriteSize('bloaterSwell').w].join() };
  });
  check('Жаробрюх: подходит, раздувается 1,1 с и лопается огнём: герою 18, враги рядом тоже горят; ушёл вовремя — цел; убитый раньше лопается только на врагов; элитный не раздувается',
    bloatT.walk.gap <= 24 && bloatT.walk.gap >= 20 && bloatT.walk.fuse >= 1.08 && bloatT.walk.fuse <= 1.12 && bloatT.walk.hit && bloatT.walk.lost === 18 && bloatT.walk.sk >= 30 && bloatT.walk.sk <= 50
      && bloatT.walk.dead && bloatT.walk.blasts === 1 && bloatT.walk.hits === 1 && bloatT.walk.kills === 0 && bloatT.walk.gems === 0
      && bloatT.dodge.blast && bloatT.dodge.lost === 0 && bloatT.dodge.hits === 0
      && bloatT.felled.late >= 0.1 && bloatT.felled.late <= 0.15 && bloatT.felled.lost === 0 && bloatT.felled.cinder && bloatT.felled.felled === 1 && bloatT.felled.fire === 1 && bloatT.felled.self === 0
      && bloatT.elite === '0/null' && bloatT.where === 'ash' && bloatT.spr === '17,25', JSON.stringify(bloatT));
  // Белка-шишкомёт: keeps off the hero, sits up for 0.55 s, lobs a cone that lands 0.9 s later: a hero standing there
  // takes 7; a hero who steps aside is missed by the landing and the bounce; one who backs off along the throw is
  // caught by the bounce (he runs the way it flew); two squirrels never throw within 0.9 s of each other; one spawned close backs away first
  const sqT = await game(() => {
    const S = window.__sr;
    const mk = () => {
      const g = createGame(8, { map: 'forest' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.xpNext = 1e9;
      return g;
    };
    const run = (g, n, inp, stop) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, typeof inp === 'function' ? inp(ev) : inp); for (const v of g.events) if (/cone/.test(v)) ev.push(v + '@' + g.t.toFixed(2)); g.events.length = 0; if (stop && stop(ev)) break; } return ev; };
    const at = (ev, name) => { const v = ev.find(x => x.split('@')[0] === name); return v ? +v.split('@')[1] : null; };
    const done = ev => ev.some(v => /^(conehit|conerest)@/.test(v));
    // the hero stands still: sit up, throw, struck
    let g = mk(), h = g.hero, q = S.spawnEnemy(g, 'squirrel', h.x + 80, h.y), hp0 = h.hp;
    const ev1 = run(g, 600, { x: 0, y: 0 }, done);
    const still = { up: at(ev1, 'coneup'), windup: +(at(ev1, 'conethrow') - at(ev1, 'coneup')).toFixed(2), fly: +(at(ev1, 'conehit') - at(ev1, 'conethrow')).toFixed(2),
      lost: Math.round(hp0 - h.hp), cones: g.cones, hits: g.coneHits, hops: g.coneHops, pose: q.spr, left: g.hazards.filter(z => z.kind === 'cone' && !z.dead).length };
    // steps aside once it is thrown: missed, the cone bounces on and lies still
    g = mk(); h = g.hero; S.spawnEnemy(g, 'squirrel', h.x + 80, h.y); hp0 = h.hp;
    const ev2 = run(g, 600, ev => (ev.some(v => v.startsWith('conethrow@')) ? { x: 0, y: 1 } : { x: 0, y: 0 }), done);
    const aside = { lost: Math.round(hp0 - h.hp), hits: g.coneHits, hops: g.coneHops, bounce: at(ev2, 'conebounce') !== null, rest: +(at(ev2, 'conerest') - at(ev2, 'conebounce')).toFixed(2) };
    // backs off along the throw 0.3 s after it: clear of the landing, caught by the bounce
    g = mk(); h = g.hero; S.spawnEnemy(g, 'squirrel', h.x + 80, h.y); hp0 = h.hp;
    let dir = null;
    const ev3 = run(g, 600, ev => { const t = at(ev, 'conethrow'); if (t !== null && !dir) { const z = g.hazards.find(o => o.kind === 'cone'); dir = { x: z.ux, y: z.uy }; } return t !== null && g.t - t > 0.3 ? dir : { x: 0, y: 0 }; }, done);
    const back = { lost: Math.round(hp0 - h.hp), hits: g.coneHits, hopHits: g.coneHopHits, bounce: at(ev3, 'conebounce') !== null };
    // two squirrels: their throws at least 0.5 s apart; a squirrel spawned close backs away
    g = mk(); h = g.hero; const a = S.spawnEnemy(g, 'squirrel', h.x + 80, h.y), c = S.spawnEnemy(g, 'squirrel', h.x - 80, h.y + 10), n = S.spawnEnemy(g, 'squirrel', h.x, h.y - 24);
    a.coneCd = c.coneCd = 1; n.coneCd = 99;
    const ev4 = run(g, 150, { x: 0, y: 0 }), ups = ev4.filter(v => v.startsWith('coneup@')).map(v => +v.split('@')[1]);
    return { still, aside, back, gap: ups.length >= 2 ? +(ups[1] - ups[0]).toFixed(2) : null, away: Math.round(Math.hypot(n.x - h.x, n.y - h.y)),
      where: beastMaps('squirrel').join(), spr: [S.renderer.spriteSize('squirrel').h, S.renderer.spriteSize('squirrelAim').h, S.renderer.spriteSize('cone').w].join() };
  });
  check('Белка-шишкомёт: садится на 0,55 с и бросает шишку, через 0,9 с она падает: стоящему 7; шагнувший вбок цел, шишка отскакивает и замирает; отступивший назад ловит отскок; две белки не бросают разом; близкая отбегает',
    sqT.still.windup >= 0.53 && sqT.still.windup <= 0.57 && sqT.still.fly >= 0.88 && sqT.still.fly <= 0.92 && sqT.still.lost === 7 && sqT.still.cones === 1 && sqT.still.hits === 1
      && sqT.still.hops === 0 && sqT.still.pose === null && sqT.still.left === 0
      && sqT.aside.lost === 0 && sqT.aside.hits === 0 && sqT.aside.hops === 1 && sqT.aside.bounce && sqT.aside.rest >= 0.38 && sqT.aside.rest <= 0.42
      && sqT.back.lost === 7 && sqT.back.hits === 1 && sqT.back.hopHits === 1 && sqT.back.bounce
      && sqT.gap >= 0.89 && sqT.away > 40 && sqT.where === 'forest' && sqT.spr === '22,22,9', JSON.stringify(sqT));
  // Гоблин-подрывник (mines): ready, he lights a fuse (0.45 s), runs in to where the hero is going, crouches 0.35 s and
  // sets a charge. It smoulders: from 0.6 s on, the hero within 15 makes it flare, and it bursts 0.45 s later: the hero
  // in its ring takes the charge's blow, every foe in it 26, a cloud of gas it touches catches. A dash does not set it off;
  // left alone 10 s it catches by itself and burns 1.5 s. No more than two about at once; on no other map
  const sapT = await game(() => {
    const S = window.__sr;
    const mk = () => {
      const g = createGame(8, { map: 'mines' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      return g;
    };
    const P = S.ENEMIES.sapper.sap, r = {};
    { // a hero standing: the charge lands at his feet and flares once it is armed
      const g = mk(), h = g.hero, hx = h.x, hy = h.y;
      const e = S.spawnEnemy(g, 'sapper', hx + 80, hy), foe = S.spawnEnemy(g, 'skeleton', hx + 14, hy + 12);
      foe.speed = 0; foe.dmg = 0; foe.hp = foe.maxHp = 500;
      const seen = []; let last = null, plantAt = -1, tripAt = -1, burstAt = -1, hp0 = 0;
      for (let i = 0; i < 9 * 60; i++) {
        g.events.length = 0; h.iframes = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = hx; h.y = hy; foe.x = hx + 14; foe.y = hy + 12;
        if ((e.state || '-') !== last) { last = e.state || '-'; seen.push(last + '@' + g.t.toFixed(2)); }
        if (g.events.includes('sapplant')) { plantAt = g.t; const z = g.hazards.find(z => z.sap); r.near = Math.round(Math.hypot(z.x - hx, z.y - hy)); r.dormant = !z.lit; r.fx = g.fx.some(f => f.type === 'sapplant'); }
        if (g.events.includes('saptrip') && tripAt < 0) { tripAt = g.t; hp0 = h.hp; r.flare = g.fx.some(f => f.type === 'sapflare'); }
        if (g.events.includes('powder') && burstAt < 0) { burstAt = g.t; r.lost = Math.round(hp0 - h.hp); r.foe = Math.round(500 - foe.hp); r.away = Math.round(Math.hypot(e.x - hx, e.y - hy)); r.hitEv = g.events.includes('saphit'); }
      }
      r.states = seen.slice(0, 6).map(x => x.split('@')[0]).join(' ');
      const t = seen.map(x => +x.split('@')[1]); r.light = +(t[2] - t[1]).toFixed(2); r.plant = +(t[4] - t[3]).toFixed(2);
      r.arm = +(tripAt - plantAt).toFixed(2); r.fuse = +(burstAt - tripAt).toFixed(2); r.dmg = +e.shotDmg.toFixed(1); r.cnt = [g.sapPlanted, g.sapTrips, g.sapBursts, g.sapHits].join();
    }
    { // a hero walking at him: he runs to where the hero is going and sets it on the way; walking on, the hero sets it off
      const g = mk(), h = g.hero; const e = S.spawnEnemy(g, 'sapper', h.x + 120, h.y + 6); e.sapCd = 0;
      for (let i = 0; i < 4 * 60; i++) {
        g.events.length = 0; h.iframes = 0; S.stepGame(g, 1 / 60, { x: 1, y: 0 });
        if (g.events.includes('sapplant')) { const z = g.hazards.find(z => z.sap); r.ahead = Math.round(z.x - h.x); }
      }
      r.walk = [g.sapTrips, g.sapHits].join();
    }
    { // a dash over an armed charge does not set it off
      const g = mk(), h = g.hero;
      const z = { kind: 'powder', sap: true, lit: false, x: h.x + 4, y: h.y, vx: 0, vy: 0, r: P.r, trip: P.trip, dmg: 10, foeDmg: P.foeDmg, by: 'sapper', t: 1, life: P.wait };
      g.hazards.push(z); h.dashT = 0.1; h.dashX = 1; h.dashY = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); r.dash = !z.lit && g.sapTrips === 0;
      h.dashT = 0; h.x = z.x - 4; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); r.nodash = z.lit && g.sapTrips === 1;   // the same without a dash does
    }
    { // left alone it catches by itself, burns 1.5 s and bursts, the hero far off
      const g = mk(), h = g.hero;
      const z = { kind: 'powder', sap: true, lit: false, x: h.x + 90, y: h.y, vx: 0, vy: 0, r: P.r, trip: P.trip, dmg: 10, foeDmg: P.foeDmg, by: 'sapper', t: P.wait - 0.05, life: P.wait };
      g.hazards.push(z); let litAt = -1, burstAt = -1;
      for (let i = 0; i < 3 * 60; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (z.lit && litAt < 0) litAt = g.t; if (g.events.includes('powder')) burstAt = g.t; }
      r.self = +(burstAt - litAt).toFixed(2); r.selfTrips = g.sapTrips;
    }
    { // a cloud of gas the charge touches catches
      const g2 = mk(), h2 = g2.hero, C = S.CONFIG.gas; g2.gas.push({ id: 1, x: h2.x + 200, y: h2.y, r: C.r, t: C.rise, life: 99, vx: 0, vy: 0, lit: false, fuse: 0, sx: 0, sy: 0, seed: 0.3 });
      g2.hazards.push({ kind: 'powder', sap: true, lit: true, x: h2.x + 200 + C.r * 0.5, y: h2.y, vx: 0, vy: 0, r: 18, trip: 15, dmg: 10, foeDmg: 26, by: 'sapper', t: 0, life: 0.1 });
      for (let i = 0; i < 12; i++) S.stepGame(g2, 1 / 60, { x: 0, y: 0 });
      r.gas = g2.sapGas === 1 && (g2.gas.length === 0 || g2.gas[0].lit); }
    { // no more than two about at once
      const g3 = mk(); g3.t = 600; g3.spawnAcc = 0; const D = S.ENEMIES.sapper; const w = D.weight; D.weight = 1e6;
      for (let i = 0; i < 40; i++) { g3.spawnAcc += 1; S.stepGame(g3, 1 / 60, { x: 0, y: 0 }); }
      D.weight = w; r.cap = g3.enemies.filter(o => !o.dead && o.type === 'sapper').length; }
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('sapper')).map(([id]) => id).join();
    r.spr = ['sapper', 'sapperCarry', 'sapperPlant'].map(n => S.renderer.sprite(n, 0).height).join();
    return r;
  });
  check('Гоблин-подрывник: поджигает фитиль, ставит заряд у ног героя или у него на пути; заряд тлеет и вспыхивает, если подойти, через 0,45 с бьёт героя и врагов в круге, поджигает газ; рывок мимо; сам по себе горит 1,5 с; не больше двух, только в копях',
    sapT.states === '- light run plant flee -' && sapT.light >= 0.43 && sapT.light <= 0.48 && sapT.plant >= 0.33 && sapT.plant <= 0.38 && sapT.near <= 15 && sapT.dormant && sapT.fx
      && sapT.arm >= 0.55 && sapT.arm <= 0.63 && sapT.flare && sapT.fuse >= 0.43 && sapT.fuse <= 0.48 && sapT.lost === Math.round(sapT.dmg) && sapT.hitEv
      && sapT.foe >= 23 && sapT.foe <= 29 && sapT.away > 30 && sapT.cnt === '1,1,1,1' && sapT.ahead >= 25 && sapT.walk === '1,1'
      && sapT.dash && sapT.nodash && sapT.self >= 1.48 && sapT.self <= 1.53 && sapT.selfTrips === 0
      && sapT.gas && sapT.cap === 2 && sapT.where === 'mines' && sapT.spr === '24,24,24', JSON.stringify(sapT));
  // Самострельщик (ruins): ready and near, he sets the crossbow on its stand (0.6 s) and aims 1.3 s, the line following
  // the hero no faster than 2.2 rad/s and still for the last 0.45 s; the quarrel flies through everyone on its line: the
  // hero standing on it takes its blow, a foe between them 30. Two shots from one stand, then he packs up. A hero who
  // keeps walking across the line is not hit; a dash goes through; no more than two about; on no other map (own states)
  const arbT = await game(() => {
    const S = window.__sr;
    const mk = () => {
      const g = createGame(8, { map: 'ruins' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      return g;
    };
    const P = S.ENEMIES.arbalist.siege, r = {};
    { // a hero standing on the line: both quarrels strike him, and the skeleton between them
      const g = mk(), h = g.hero, hx = h.x, hy = h.y;
      const e = S.spawnEnemy(g, 'arbalist', hx + 70, hy), foe = S.spawnEnemy(g, 'skeleton', hx + 35, hy + 1);
      e.siegeCd = 0; foe.speed = 0; foe.dmg = 0; foe.hp = foe.maxHp = 500;
      const seen = []; let last = null, lockAt = -1, shotAt = -1, hp0 = h.hp, a0 = null;
      for (let i = 0; i < 8 * 60; i++) {
        g.events.length = 0; h.iframes = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = hx; h.y = hy; foe.x = hx + 35; foe.y = hy + 1; e.x = hx + 70; e.y = hy;
        if ((e.state || '-') !== last) { last = e.state || '-'; seen.push(last + '@' + g.t.toFixed(2)); }
        if (g.events.includes('siegelock') && lockAt < 0) { lockAt = g.t; a0 = e.aimA; }
        if (g.events.includes('quarrel') && shotAt < 0) { shotAt = g.t; r.loose = g.fx.some(f => f.type === 'quarrelloose'); }
        if (shotAt > 0 && r.lost === undefined && g.quarrelHits) { r.lost = Math.round(hp0 - h.hp); r.foe = Math.round(500 - foe.hp); r.hitFx = g.fx.some(f => f.type === 'quarrelhit'); }
      }
      r.states = seen.slice(0, 7).map(x => x.split('@')[0]).join(' ');
      const t = seen.map(x => +x.split('@')[1]); r.set = +(t[1] - t[0]).toFixed(2); r.aim = +(t[2] - t[1]).toFixed(2); r.lock = +(shotAt - lockAt).toFixed(2);
      r.dmg = +e.shotDmg.toFixed(1); r.cnt = [g.quarrelShots, g.quarrelHits, g.quarrelFoes].join(); r.stuck = g.fx.some(f => f.type === 'quarrelstuck') || g.quarrelShots === 2;
    }
    { // the line swings after a hero who leapt round to the far side no faster than the bow turns, and holds still for
      // the last 0.45 s whatever he does
      const g = mk(), h = g.hero, hx = h.x, hy = h.y; const e = S.spawnEnemy(g, 'arbalist', hx + 80, hy); e.siegeCd = 0; e.speed = 0;
      let maxTurn = 0, prev = null, held = true, locked = false;
      for (let i = 0; i < 3 * 60 && !g.quarrelShots; i++) {
        g.events.length = 0; h.iframes = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); e.x = hx + 80; e.y = hy;
        if (e.state === 'sight') { h.x = hx + 80; h.y = hy + (e.aimLock ? -80 : 80); }   // round to below him, then (aim held) above
        else { h.x = hx; h.y = hy; }
        if (e.state === 'sight' && prev !== null) { const da = Math.abs(Math.atan2(Math.sin(e.aimA - prev), Math.cos(e.aimA - prev))); if (!e.aimLock) maxTurn = Math.max(maxTurn, da); else if (locked && da > 1e-9) held = false; }
        if (e.aimLock) locked = true;
        prev = e.state === 'sight' ? e.aimA : null;
      }
      r.turn = +(maxTurn * 60).toFixed(2); r.held = held && locked;
    }
    { // a hero who keeps walking round him is never struck
      const g = mk(), h = g.hero; const e = S.spawnEnemy(g, 'arbalist', h.x + 80, h.y); e.siegeCd = 0; e.speed = 0;
      for (let i = 0; i < 8 * 60; i++) { h.iframes = 0; const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1; S.stepGame(g, 1 / 60, { x: -dy / d, y: dx / d }); }
      r.walk = [g.quarrelShots, g.quarrelHits].join();
    }
    { // a dash through a quarrel's line: no blow; the same step without a dash: struck
      const g = mk(), h = g.hero;
      const q = (y) => ({ kind: 'quarrel', x: h.x - 30, y, ox: h.x - 40, oy: y, vx: 500, vy: 0, r: P.w, dmg: 10, foeDmg: P.foe, kb: P.kb, by: 'arbalist', from: -1, hit: [], t: 0, life: 0.6, dead: false });
      h.dashT = 0.3; h.dashX = 0; h.dashY = 1; g.hazards.push(q(h.y));
      for (let i = 0; i < 10; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      r.dash = g.quarrelHits; h.dashT = 0; h.iframes = 0; g.hazards.push(q(h.y));
      for (let i = 0; i < 10; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      r.nodash = g.quarrelHits; }
    { // no more than two about at once
      const g3 = mk(); g3.t = 600; g3.spawnAcc = 0; const D = S.ENEMIES.arbalist; const w = D.weight; D.weight = 1e6;
      for (let i = 0; i < 40; i++) { g3.spawnAcc += 1; S.stepGame(g3, 1 / 60, { x: 0, y: 0 }); }
      D.weight = w; r.cap = g3.enemies.filter(o => !o.dead && o.type === 'arbalist').length; }
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('arbalist')).map(([id]) => id).join();
    r.spr = ['arbalist', 'arbalistSet', 'arbalistSpan'].map(n => S.renderer.sprite(n, 0).height).join();
    return r;
  });
  check('Самострельщик: ставит самострел на рогатину (0,6 с), целится 1,3 с, линия идёт за героем не быстрее 2,2 рад/с и за 0,45 с до выстрела замирает; болт бьёт стоящего на линии и пробивает скелета между ними; два выстрела, потом уходит; идущего вбок не задевает, рывок сквозь; не больше двух, только на заставе',
    arbT.states === 'brace sight span sight stow -' && arbT.set >= 0.58 && arbT.set <= 0.63 && arbT.aim >= 1.28 && arbT.aim <= 1.33 && arbT.lock >= 0.43 && arbT.lock <= 0.47
      && arbT.loose && arbT.lost === Math.round(arbT.dmg) && arbT.foe >= 27 && arbT.foe <= 33 && arbT.hitFx && arbT.cnt === '2,2,2' && arbT.stuck
      && arbT.turn >= 2.15 && arbT.turn <= 2.25 && arbT.held && arbT.walk === '2,0' && arbT.dash === 0 && arbT.nodash === 1
      && arbT.cap === 2 && arbT.where === 'ruins' && arbT.spr === '29,29,29', JSON.stringify(arbT));
  // Солнцелов (96 from the hero, inside the default 220-wide view): lifts the lens (0.8 s), the spot lights up short of a standing hero's feet, creeps onto them, burns after
  // 0.35 s inside, then every 0.5 s; a skeleton in it is singed; lowered (or its bearer felled) the light goes out; a hero
  // walking round him is never burnt; a dash goes through; no farther than `reach` from him; two at most, dunes only
  const lensT = await game(() => {
    const S = window.__sr;
    const mk = () => {
      const g = createGame(8, { map: 'dunes' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      return g;
    };
    const L = S.ENEMIES.lensman.lens, foot = S.CONFIG.bog.foot, r = {};
    { // a hero standing still: the light comes on, creeps onto his feet and burns him; a skeleton beside him is singed
      const g = mk(), h = g.hero, hx = h.x, hy = h.y;
      const e = S.spawnEnemy(g, 'lensman', hx + 96, hy), foe = S.spawnEnemy(g, 'skeleton', hx + 4, hy + 6);
      e.lensCd = 0; foe.speed = 0; foe.dmg = 0; foe.hp = foe.maxHp = 500;
      const seen = []; let last = null, litAt = -1, burnAt = -1, hp0 = h.hp, burns = [], gone = -1;
      for (let i = 0; i < 9 * 60; i++) {
        g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = hx; h.y = hy; foe.x = hx + 4; foe.y = hy + 6; e.x = hx + 96; e.y = hy;
        if ((e.state || '-') !== last) { last = e.state || '-'; seen.push(last + '@' + g.t.toFixed(2)); }
        const z = g.hazards.find(q => q.kind === 'sun' && !q.dead);
        if (g.events.includes('sunlit')) { litAt = g.t; r.start = +Math.hypot(z.x - hx, z.y - hy - foot).toFixed(1); r.r0 = z.r; }
        if (z && litAt > 0 && g.t - litAt > 0.6 && g.t - litAt < 0.62) r.creep = +Math.hypot(z.vx, z.vy).toFixed(1);
        if (g.events.includes('sunburn')) { if (burnAt < 0) { burnAt = g.t; r.lost = Math.round(hp0 - h.hp); r.inT = +z.inT.toFixed(2); } burns.push(g.t); }
        if (litAt > 0 && !z && gone < 0) gone = g.t;
        if (!r.scorch && g.fx.some(f => f.type === 'sunscorch')) r.scorch = true;   // the trail fades in 2.4 s: look while it is there
      }
      r.states = seen.slice(0, 4).map(x => x.split('@')[0]).join(' ');
      const t = seen.map(x => +x.split('@')[1]); r.set = +(t[1] - t[0]).toFixed(2); r.hold = +(t[2] - t[1]).toFixed(2);
      r.gap = burns.length > 1 ? +(burns[1] - burns[0]).toFixed(2) : 0; r.burns = burns.length; r.dmg = +e.shotDmg.toFixed(1);
      r.foe = Math.round(500 - foe.hp); r.out = gone > 0 ? +(gone - t[2]).toFixed(2) : -1; r.scorch = !!r.scorch; r.sear = g.fx.some(f => f.type === 'sunsear') || g.lensBurns > 0;
      r.cnt = [g.lensSpots, g.lensBurns].join(); r.singed = g.lensFoes > 0;
    }
    { // a hero walking round him is never burnt
      const g = mk(), h = g.hero; const e = S.spawnEnemy(g, 'lensman', h.x + 110, h.y); e.lensCd = 0; e.speed = 0;
      for (let i = 0; i < 9 * 60; i++) { h.iframes = 0; const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1; S.stepGame(g, 1 / 60, { x: -dy / d, y: dx / d }); }
      r.walk = [g.lensSpots, g.lensBurns].join();
    }
    { // a dash through the spot: no burn; felling the bearer puts the light out; the light stays within reach of him
      const g = mk(), h = g.hero; const e = S.spawnEnemy(g, 'lensman', h.x + 60, h.y); e.lensCd = 0; e.speed = 0; const ex = e.x, ey = e.y;
      while (e.state !== 'focus' && g.t < 5) { h.iframes = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); e.x = ex; e.y = ey; }
      const z = g.hazards.find(q => q.kind === 'sun');
      for (let i = 0; i < 60; i++) { h.x = z.x; h.y = z.y - foot; h.dashT = 0.3; h.dashX = 0; h.dashY = 0; h.iframes = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); e.x = ex; e.y = ey; }
      r.dash = g.lensBurns; h.dashT = 0;
      // the hero 250 off (no farther: foes left far behind wrap round to the front) with the light thrown onto his feet:
      // it is pulled back to the reach
      for (let i = 0; i < 30; i++) {
        h.x = ex - 180; h.y = ey + 170; h.iframes = 0; if (i === 0) { z.x = h.x; z.y = h.y + foot; }
        S.stepGame(g, 1 / 60, { x: 0, y: 0 }); e.x = ex; e.y = ey;
      }
      r.reach = Math.round(Math.hypot(z.x - ex, z.y - ey));
      e.dead = true;
      for (let i = 0; i < 3; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      r.fell = z.out >= 0 && !z.dead; for (let i = 0; i < 30; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); r.fellGone = z.dead;
    }
    { // no more than two about at once
      const g3 = mk(); g3.t = 600; g3.spawnAcc = 0; const D = S.ENEMIES.lensman; const w = D.weight; D.weight = 1e6;
      for (let i = 0; i < 40; i++) { g3.spawnAcc += 1; S.stepGame(g3, 1 / 60, { x: 0, y: 0 }); }
      D.weight = w; r.cap = g3.enemies.filter(o => !o.dead && o.type === 'lensman').length; }
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('lensman')).map(([id]) => id).join();
    r.spr = ['lensman', 'lensmanSet'].map(n => S.renderer.sprite(n, 0).height).join();
    return r;
  });
  check('Солнцелов: поднимает линзу (0,8 с) и держит 5 с; пятно вспыхивает в 46 шагах от ног стоящего героя, ползёт к ним не быстрее 30, жжёт через 0,35 с внутри, потом раз в 0,5 с; скелета рядом опаляет; опущенная линза (или сражённый Солнцелов) гасит свет; идущего кругом не жжёт, рывок сквозь; дальше 190 от него не уходит; не больше двух, только в песках',
    lensT.states === 'lift focus cool -' && lensT.set >= 0.78 && lensT.set <= 0.83 && lensT.hold >= 4.98 && lensT.hold <= 5.03 && lensT.start >= 45 && lensT.start <= 47 && lensT.r0 >= 3 && lensT.r0 < 3.3
      && lensT.creep > 25 && lensT.creep <= 30 && lensT.lost === Math.round(lensT.dmg) && lensT.inT >= 0.35 && lensT.inT <= 0.4 && lensT.gap >= 0.49 && lensT.gap <= 0.52 && lensT.burns >= 7
      && lensT.foe >= 12 * 5 && lensT.out >= 0.3 && lensT.out <= 0.4 && lensT.scorch && lensT.sear && lensT.singed && lensT.walk.endsWith(',0') && +lensT.walk.split(',')[0] >= 1
      && lensT.dash === 0 && lensT.reach >= 185 && lensT.reach <= 191 && lensT.fell && lensT.fellGone && lensT.cap === 2 && lensT.where === 'dunes' && lensT.spr === '30,30', JSON.stringify(lensT));
  // Горнодув: near the hero he pumps the bellows (0,9 s), the fan pointed where the hero stood, then sweeps a jet of flame
  // through it in 1,2 s: it burns a hero standing in the fan once, a skeleton in it once; a hero who steps out of the fan
  // (back past its length or off its side), or dashes, is not burnt; felling the smith puts the jet out; two at most
  const bellowsT = await game(() => {
    const S = window.__sr, J = S.ENEMIES.bellows.jet, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'ash' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      return g;
    };
    // one sweep at a hero who stands, or does `move(g, h, e)` once the smith starts pumping (each step after)
    const run = (move, foeAt) => {
      const g = mk(), h = g.hero, hx = h.x, hy = h.y, e = S.spawnEnemy(g, 'bellows', hx + 50, hy), ex = e.x, ey = e.y;
      e.jetCd = 0; e.speed = 0;
      const foe = foeAt ? S.spawnEnemy(g, 'skeleton', hx + foeAt[0], hy + foeAt[1]) : null;
      if (foe) { foe.speed = 0; foe.dmg = 0; foe.hp = foe.maxHp = 500; }
      const seen = [], ev = new Set(); let last = null, hp0 = h.hp, pumped = false;
      for (let i = 0; i < 4 * 60; i++) {
        g.events.length = 0; h.iframes = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); e.x = ex; e.y = ey;
        if (foe) { foe.x = hx + foeAt[0]; foe.y = hy + foeAt[1]; }
        if (e.state === 'pump') pumped = true;
        if (pumped && move) move(g, h, e); else { h.x = hx; h.y = hy; }
        if ((e.state || '-') !== last) { last = e.state || '-'; seen.push(last + '@' + g.t.toFixed(2)); }
        for (const k of g.events) ev.add(k);
      }
      return { g, e, seen, ev, lost: Math.round(hp0 - h.hp), foe: foe ? Math.round(500 - foe.hp) : 0 };
    };
    { const o = run(null, [25, 4]), t = o.seen.map(x => +x.split('@')[1]);
      r.states = o.seen.slice(0, 4).map(x => x.split('@')[0]).join(' '); r.set = +(t[1] - t[0]).toFixed(2); r.sweep = +(t[2] - t[1]).toFixed(2);
      r.aim = +Math.abs(o.e.jetA).toFixed(2); r.dmg = +o.e.shotDmg.toFixed(1); r.lost = o.lost; r.foe = o.foe;
      r.cnt = [o.g.jetSweeps, o.g.jetBurns, o.g.jetFoes].join(); r.ev = ['jetup', 'jetfire', 'jetburn', 'jetfoe'].filter(k => o.ev.has(k)).join(); }
    r.back = run((g, h, e) => { h.x = e.x - J.len - 12; h.y = e.y; }).lost;   // stepped back past the jet's length
    r.side = run((g, h, e) => { const a = e.jetA + J.arc / 2 + 0.35; h.x = e.x + Math.cos(a) * 45; h.y = e.y + Math.sin(a) * 45; }).lost;   // off the fan's side
    r.dash = run((g, h, e) => { h.x = e.x - 50; h.y = e.y; h.dashT = 0.3; h.dashX = 0; h.dashY = 0; }).lost;
    { const g = mk(), h = g.hero, e = S.spawnEnemy(g, 'bellows', h.x + 50, h.y); e.jetCd = 0; e.speed = 0;
      while (e.state !== 'blow' && g.t < 3) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const z = g.hazards.find(q => q.kind === 'jet' && !q.dead); r.jet = !!z;
      e.dead = true; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); r.out = !!z && z.dead; }
    { const g3 = mk(); g3.t = 600; g3.spawnAcc = 0; const D = S.ENEMIES.bellows; const w = D.weight; D.weight = 1e6;
      for (let i = 0; i < 40; i++) { g3.spawnAcc += 1; S.stepGame(g3, 1 / 60, { x: 0, y: 0 }); }
      D.weight = w; r.cap = g3.enemies.filter(o => !o.dead && o.type === 'bellows').length; }
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('bellows')).map(([id]) => id).join();
    r.spr = ['bellows', 'bellowsSet'].map(n => S.renderer.sprite(n, 0).width + 'x' + S.renderer.sprite(n, 0).height).join();
    return r;
  });
  check('Горнодув: качает мехи 0,9 с, веер туда, где стоял герой; струя проходит веер за 1,2 с и обжигает стоящего героя один раз, скелета в веере один раз; кто отошёл дальше струи, вбок из веера или в рывке, цел; павший кузнец гасит струю; не больше двух сразу', 
    bellowsT.states === 'pump blow cool -' && bellowsT.set >= 0.88 && bellowsT.set <= 0.93 && bellowsT.sweep >= 1.18 && bellowsT.sweep <= 1.23 && Math.abs(bellowsT.aim - Math.PI) < 0.01
      && bellowsT.lost === Math.round(bellowsT.dmg) && bellowsT.foe >= 16 && bellowsT.foe <= 20 && bellowsT.cnt === '1,1,1' && bellowsT.ev === 'jetup,jetfire,jetburn,jetfoe'
      && bellowsT.back === 0 && bellowsT.side === 0 && bellowsT.dash === 0 && bellowsT.jet && bellowsT.out && bellowsT.cap === 2 && bellowsT.where === 'ash' && bellowsT.spr === '26x26,26x26', JSON.stringify(bellowsT));
  // Водомерка: skates in straight runs (a push up to `speed`, a glide down to `min` of it), faster on the mire; past the
  // edge of the view it turns round on a line through the hero; it bites him and bounces off; once past him, a stroke
  // flings drops back at him (none while he is ahead of it); so many at once; only in the marsh
  const striderT = await game(() => {
    const S = window.__sr, K = S.ENEMIES.strider.skate, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'marsh' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      return g;
    };
    // a strider at (ox, oy) from a hero who stands still, heading (sx, sy); `n` steps; reports its track
    const run = (ox, oy, sx, sy, n, dry, blink) => {
      const chance = S.CONFIG.bog.chance; if (dry) S.CONFIG.bog.chance = 0;   // no pools of mire on the way
      const g = mk(), h = g.hero, hx = h.x, hy = h.y, e = S.spawnEnemy(g, 'strider', hx + ox, hy + oy);
      e.sdx = sx; e.sdy = sy; e.skT = 0;
      const hp0 = h.hp, track = [], ev = new Set();
      for (let i = 0; i < n; i++) {
        const x0 = e.x, y0 = e.y, sd = [e.sdx, e.sdy];
        g.events.length = 0; if (!blink) h.iframes = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = hx; h.y = hy;
        track.push({ v: Math.hypot(e.x - x0, e.y - y0) * 60, dy: e.y - y0, sd, after: [e.sdx, e.sdy], x: e.x, y: e.y });
        for (const k of g.events) ev.add(k);
      }
      S.CONFIG.bog.chance = chance;
      return { g, e, h, hx, hy, track, ev, lost: Math.round(hp0 - h.hp) };
    };
    { // a straight run far below the hero: no swerve, a push to `speed` and a glide down to `min`
      const o = run(-90, 110, 1, 0, 84, true), v = o.track.slice(1).map(t => t.v);
      r.swerve = +Math.max(...o.track.map(t => Math.abs(t.dy))).toFixed(3); r.top = Math.round(Math.max(...v)); r.low = Math.round(Math.min(...v));
      r.sprays0 = o.g.skateSprays; }
    { // on the mire it skates faster: the same stroke in the middle of a pool
      const g = mk(), B = S.CONFIG.bog, h = g.hero; let pool = null;
      for (let i = -4; i <= 4 && !pool; i++) for (let j = -4; j <= 4 && !pool; j++) { const q = S.bogPool(g, Math.floor(h.x / B.cell) + i, Math.floor(h.y / B.cell) + j); if (q && q.r > 18 && Math.hypot(q.x - h.x, q.y - h.y) > 70 && Math.hypot(q.x - h.x, q.y - h.y) < 100) pool = q; }
      const e = S.spawnEnemy(g, 'strider', pool.x - 6, pool.y); e.sdx = 1; e.sdy = 0; e.skT = K.push - 1 / 60;
      const hx = h.x, hy = h.y, x0 = e.x; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = hx; h.y = hy;
      r.wet = +((e.x - x0) * 60 / K.speed).toFixed(2); }
    { // past the right edge of the view it turns round, on a line through the hero
      const o = run(60, 30, 1, 0, 120, true), i = o.track.findIndex(t => t.after[0] !== t.sd[0]);
      const t = o.track[i], ux = o.hx - t.x, uy = o.hy - t.y, ul = Math.hypot(ux, uy);
      r.turnAt = i >= 0 ? Math.round(t.x - o.hx - o.g.view.w / 2) : null; r.turnAim = i >= 0 ? +((t.after[0] * ux + t.after[1] * uy) / ul).toFixed(3) : 0; r.turns = o.g.skateTurns; }
    { // straight at the hero: one bite, and off it goes back the way it came
      const o = run(-40, 0, 1, 0, 40, true, true);   // (he blinks after a blow, as in a run)
      r.bite = o.lost; r.bites = o.g.skateBites; r.back = o.e.sdx < 0; r.dmg = +o.e.dmg.toFixed(1); }
    { // past him 14 off his feet: the next stroke flings drops back at him
      const o = run(-30, 14, 1, 0, 70, true), drops = [];
      r.sprays = o.g.skateSprays; r.wetHits = o.g.skateWet; r.sprayLost = o.lost;
      r.ev = ['striderin', 'skate', 'skatespray'].filter(k => o.ev.has(k)).join(); r.shot = +o.e.shotDmg.toFixed(1); }
    { // ahead of it and off its line: no spray
      const o = run(-60, 30, 1, 0, 20, true); r.ahead = o.g.skateSprays; }
    { const g3 = mk(); g3.t = 600; g3.spawnAcc = 0; const D = S.ENEMIES.strider; const w = D.weight; D.weight = 1e6;
      for (let i = 0; i < 40; i++) { g3.spawnAcc += 1; S.stepGame(g3, 1 / 60, { x: 0, y: 0 }); }
      D.weight = w; r.cap = g3.enemies.filter(o => !o.dead && o.type === 'strider').length; }
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('strider')).map(([id]) => id).join();
    r.spr = [0, 1, 2].map(f => S.renderer.sprite('strider', f).width + 'x' + S.renderer.sprite('strider', f).height).join();
    return r;
  });
  check('Водомерка: скользит по прямой, гребок до 140 и скольжение до 40% от этого, по трясине в 1,4 раза быстрее; за краем экрана разворачивается на героя; укусив, отскакивает назад; проскочив мимо, брызжет каплями в героя, а впереди себя нет; не больше трёх; только в топи',
    striderT.swerve === 0 && striderT.top >= 136 && striderT.top <= 141 && striderT.low >= 54 && striderT.low <= 60 && striderT.sprays0 === 0 && striderT.wet >= 1.36 && striderT.wet <= 1.42
      && striderT.turnAt >= 6 && striderT.turnAt <= 12 && striderT.turnAim > 0.999 && striderT.turns === 1 && striderT.bite === Math.round(striderT.dmg) && striderT.bites === 1 && striderT.back
      && striderT.sprays >= 1 && striderT.wetHits >= 1 && striderT.sprayLost >= Math.round(striderT.shot) && striderT.ev === 'striderin,skate,skatespray' && striderT.ahead === 0
      && striderT.cap === 3 && striderT.where === 'marsh' && striderT.spr === '28x21,28x21,28x21', JSON.stringify(striderT));
  // Седая волчица: her wolves circle the hero, evenly spread, and don't bite; at her howl they crouch, their eyes on the
  // spot where he will be, and spring at once. Walking on he is bitten; turning off once the spot stands still he sends
  // them into each other; when she falls they run
  const shewolfT = await game(() => {
    const S = window.__sr, K = S.ENEMIES.shewolf.howl, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'pass' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      return g;
    };
    // she stands off above him with six wolves; `walk(L, h)` gives the stick; steps until `stop(g, L)` or n steps
    const run = (n, walk, stop) => {
      const g = mk(), h = g.hero, L = S.spawnEnemy(g, 'shewolf', h.x, h.y - 84), pk = [], ev = [];
      for (let i = 0; i < 6; i++) { const a = -2 + i * 0.3; pk.push(S.spawnEnemy(g, 'wolf', h.x + Math.cos(a) * 70, h.y + Math.sin(a) * 70)); }
      const hp1 = pk[0].hp; let i = 0; const hp0 = h.hp;
      for (; i < n; i++) {
        g.events.length = 0; S.stepGame(g, 1 / 60, walk ? walk(L, h) : { x: 0, y: 0 });
        for (const k of g.events) if (/^(shehowl|pack)/.test(k)) ev.push(k);
        if (stop && stop(g, L)) break;
      }
      return { g, h, L, pk, ev: ev.join(), i, hp1, lost: Math.round(hp0 - h.hp) };
    };
    { const o = run(140, null, null), as = o.pk.map(e => Math.atan2(e.y - o.h.y, e.x - o.h.x)).sort((a, b) => a - b);   // 2.33 s: before the howl
      const ds = o.pk.map(e => Math.hypot(e.x - o.h.x, e.y - o.h.y)), gaps = as.map((a, i) => i ? a - as[i - 1] : a + Math.PI * 2 - as[5]);
      r.ring = [Math.round(Math.min(...ds)), Math.round(Math.max(...ds)), +Math.max(...gaps).toFixed(1), o.lost, o.pk.filter(e => e.den === o.L.id).length, Math.round(o.pk[0].hp / o.hp1), o.ev].join('/'); }
    { let spot = null;   // he walks on to the right: they meet on him
      const o = run(400, L => ({ x: L.state === 'howl' || L.rushT > 0 ? 1 : 0, y: 0 }), (g, L) => { if (L.howlSet && L.stateT > K.fix) spot = [L.howlX - g.hero.x, L.howlY - g.hero.y]; return L.rushT <= 0; });
      r.bit = [o.ev, o.lost, o.g.packBites, o.g.packCrashes, Math.round(spot[0] / (S.CONFIG.hero.speed * o.g.stats.speed * K.lead) * 100), Math.round(spot[1])].join('/'); r.by = Object.keys(o.g.wounds || o.g.hurtBy || {}).join(); }
    { const o = run(400, L => L.howlSet && L.stateT <= K.fix || L.rushT > 0 ? { x: -0.3, y: 1 } : { x: L.state === 'howl' ? 1 : 0, y: 0 }, (g, L) => L.rushT <= 0);   // he turns down once the spot stands still
      r.turn = [o.g.packBites, o.g.packCrashes, o.g.packDowned, o.pk.filter(e => e.state === 'ringdown').length, Math.round(o.pk[0].hp / o.pk[0].maxHp * 100)].join('/');
      for (let i = 0; i < K.daze * 60 + 5; i++) S.stepGame(o.g, 1 / 60, { x: 0, y: 0 });
      r.up = o.pk.filter(e => !e.state && e.den === o.L.id).length;
      o.g.events.length = 0; S.killEnemy(o.g, o.L);
      r.fall = [o.pk.filter(e => !e.den && e.fearT === K.scare).length, o.g.packFelled, o.g.packScared, o.g.events.includes('packlost')].join('/'); }
    { const o = run(400, null, (g, L) => L.howlSet); o.L.fearT = 1; S.stepGame(o.g, 1 / 60, { x: 0, y: 0 }); r.off = [o.L.state, o.pk.filter(e => e.state).length, o.g.packRushes].join('/'); }   // scared mid-howl: nobody springs
    { const g = mk(); g.t = 600; g.spawnAcc = 0; const D = S.ENEMIES.shewolf, w = D.weight; D.weight = 1e6;   // one pack at a time
      for (let i = 0; i < 30; i++) { g.spawnAcc += 1; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); }
      D.weight = w; r.cap = [g.enemies.filter(o => o.type === 'shewolf').length, g.enemies.filter(o => o.type === 'wolf').length].join('/'); }
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('shewolf')).map(([id]) => id).join();
    r.spr = [['shewolf', 0], ['shewolf', 5], ['wolfSet', 0], ['wolfDown', 1], ['wolf', 0]].map(([n, f]) => S.renderer.sprite(n, f).width + 'x' + S.renderer.sprite(n, f).height).join();
    return r;
  });
  check('Седая волчица: шесть волков встают ровным кольцом, вчетверо крепче, и не кусают; завыла — припадают и разом бросаются туда, куда идёт герой; пошёл дальше — укусят, свернул — столкнутся и лежат оглушённые; без неё стая бежит; испуганная, вой обрывает; одна за раз, с пятью волками; только на перевале',
    /^4[2-9]\/(4[6-9]|5[0-4])\/1\.[0-6]\/0\/6\/4\/$/.test(shewolfT.ring) && shewolfT.bit === 'shehowl,packset,packrush,packbite/9/1/0/100/0' && shewolfT.turn === '0/1/6/6/50' && shewolfT.up === 6
      && shewolfT.fall === '6/1/6/true' && shewolfT.off === '/0/0' && shewolfT.cap === '1/5' && shewolfT.where === 'pass' && shewolfT.spr === '36x27,36x27,31x20,31x20,31x20', JSON.stringify(shewolfT));
  // Саранча: fewer than `need` never swarm and bite nobody; eight in a heap darken, the lane follows him till the lock, then
  // they fly down it and strike him once, by their number; aside he goes free; thinned below `least` they lose heart; a rook
  // swallows one; they come in lots, `max` at most, on the field only
  const gooseT = await game(() => {
    const S = window.__sr, K = S.ENEMIES.goose.gaggle, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'field' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      g.view = { w: 172, h: 372 };
      return g;
    };
    // a gaggle whose gander stands at (x, y) from the hero, the rest behind him
    const put = (g, x, y) => { gaggleSpawn(g, 'goose'); const own = g.enemies.filter(e => e.gan === g.gaggleN), l = Math.hypot(x, y); own.forEach((e, i) => { e.x = g.hero.x + x + x / l * K.step * i; e.y = g.hero.y + y + y / l * K.step * i; e.dmg = 5; }); return own; };
    const run = (g, n, x, y, stop, dash) => {
      const ev = [];
      let i = 0;
      for (; i < n && !(stop && stop(g)); i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x, y, dash: !!dash && i === 0 }); for (const k of g.events) if (/^goose/.test(k) && !ev.includes(k)) ev.push(k); }
      return { i, ev: ev.join() };
    };
    const st = g => g.gaggles[0].st;
    { const g = mk(), own = put(g, -70, 0), o = run(g, 400, 0, 0, g => g.gooseBites); const gaps = own.slice(1).map((e, i) => Math.hypot(e.x - own[i].x, e.y - own[i].y)); r.file = [o.ev, own.length, own[0].spr, Math.round(own[0].maxHp / own[1].maxHp * 10) / 10, gaps.every(d => d > 7 && d < 14), Math.round(g.hero.hp)].join('/'); }
    { const g = mk(); put(g, -60, 0); let o = run(g, 90, 1, 0, g => st(g) === 'chase'); r.hiss = [o.i, o.ev].join('/'); o = run(g, 200, 1, 0, g => g.gooseBites); r.caught = [o.i > 60, g.gooseBites, Math.round(g.hero.hp)].join('/'); o = run(g, 400, 1, 0, g => st(g) === 'puff'); r.puff = st(g); }
    { const g = mk(); put(g, 0, -60); const o = run(g, 40, 1, 0); r.side = [o.ev, st(g)].join('/'); }
    { const g = mk(), own = put(g, -50, 0), S1 = (t, x, y, f) => { const e = S.spawnEnemy(g, t, g.hero.x + x, g.hero.y + y); e.hp = e.maxHp = 100; e.dmg = 0; e.speed = 0; if (f) f(e); return e; };
      const a = [S1('skeleton', -104, 0), S1('skeleton', -110, 9), S1('troll', -116, -8)], el = S1('skeleton', -125, 2, e => { e.elite = true; }), bo = S1('strawgolem', -150, 0), far = S1('skeleton', -110, 90);
      let o = run(g, 60, -1, 0, g => st(g) === 'flee'); r.scare = [o.i, o.ev, Math.round(g.gaggles[0].ux * 100) / 100].join('/');
      o = run(g, 200, 0, 0, g => st(g) !== 'flee'); r.bowl = [a.map(e => Math.round(e.hp)).join(), Math.round(el.hp), Math.round(bo.hp), far.hp, g.gooseHits, g.gooseBest, g.gooseBites, a.every(e => e.dazeT > 0 || e.hp < 100), o.ev].join('/');
      const dx = own.map(e => Math.round(e.y - g.hero.y)); r.fan = Math.max(...dx) - Math.min(...dx) > 60; o = run(g, 200, 0, 0, g => st(g) === 'file'); r.rest = Math.abs(o.i - K.rest * 60) < 3; }
    { const g = mk(); put(g, -55, 0); const o = run(g, 3, -1, 0, null, true); r.dash = [st(g), o.ev].join('/'); }
    { const g = mk(), own = put(g, -60, 0); S.damageEnemy(g, own[0], 1e5, 0, 0, 0); run(g, 2, 0, 0); r.lead = [own[1].ganI, own[4].ganI, g.gaggles[0].n].join(); own.forEach(e => { if (!e.dead) S.damageEnemy(g, e, 1e5, 0, 0, 0); }); run(g, 2, 0, 0); r.gone = g.gaggles.length; }
    { const g = mk(), own = put(g, -160, 20); run(g, 1, 0, 0); r.round = [Math.round(own[0].x - g.hero.x), own.every((e, i) => !i || e.x > own[i - 1].x)].join('/'); }
    { const g = mk(), D = S.ENEMIES.goose, w = D.weight; D.weight = 1e6; g.t = 600;
      const n = () => g.enemies.filter(o => !o.dead && o.type === 'goose').length;
      g.spawnAcc = 5; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); r.lot = n(); g.spawnAcc = 5; g.t = g.gooseNext - 0.1; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); r.lot += '/' + n();
      for (let i = 0; i < 4; i++) { g.gooseNext = 0; g.spawnAcc = 3; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); } r.lot += '/' + n(); D.weight = w; }
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('goose')).map(([id]) => id).join();
    r.spr = ['goose', 'gooseRush', 'gander', 'ganderFlap'].map(k => S.renderer.sprite(k, 0).width + 'x' + S.renderer.sprite(k, 0).height).join();
    return r;
  });
  check('Гуси: идут гуськом за гусаком и щиплют; побежал от них, шипят, догоняют и выдыхаются; вбок не дразнит; пошёл на них, струсили и мчатся туда же веером, сшибая каждого по разу (40%, элита 10%, страж цел) и никого не кусая; рывок пугает сразу; гусака убили, ведёт следующий; отстали — весь выводок заходит спереди; приходят впятером, не больше двух выводков, только на ниве',
    JSON.stringify(gooseT) === '{"file":"goosebite/5/gander/2.5/true/95","hiss":"25/goosehiss","caught":"true/1/95","puff":"puff","side":"/file","scare":"13/goosescare/-1","bowl":"60,63,63/91/100/100/4/4/0/true/goosehit,gooserest","fan":true,"rest":true,"dash":"flee/goosescare","lead":"0,3,4","gone":0,"round":"144/true","lot":"5/5/10","where":"field","spr":"28x26,28x26,34x31,34x31"}', JSON.stringify(gooseT));
  const locT = await game(() => {
    const S = window.__sr, K = S.ENEMIES.locust.plague, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'field' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      g.view = { w: 115, h: 248 };
      return g;
    };
    const heap = (g, n) => { for (let i = 0; i < n; i++) { const e = S.spawnEnemy(g, 'locust', g.hero.x + (i % 4) * 7 - 10, g.hero.y - 66 - Math.floor(i / 4) * 7); e.dmg = 3; e.hp = e.maxHp = 50; } };
    // steps till `stop(g)` or n steps, `walk(g)` gives the stick
    const run = (g, n, walk, stop) => {
      const ev = new Set();
      let i = 0;
      for (; i < n && !(stop && stop(g)); i++) { g.events.length = 0; S.stepGame(g, 1 / 60, walk ? walk(g) : { x: 0, y: 0 }); for (const k of g.events) if (/^loc/.test(k)) ev.add(k); }
      return { i, ev: [...ev].join() };
    };
    { const g = mk(); heap(g, K.need - 1); const o = run(g, 400); r.few = [g.locStirs, Math.round(g.hero.hp), o.ev].join('/'); }
    { const g = mk(); heap(g, 8); let o = run(g, 60, null, g => g.plague); r.stir = [o.i <= 20, g.plague.st, g.plague.n, g.enemies.every(e => e.state === 'stir' && e.plg === 1)].join('/');
      const u0 = g.plague.ux; run(g, 300, g => ({ x: 1, y: 0 }), g => g.plague.t <= K.lock); const u1 = g.plague.ux, d = g.plague.len;
      o = run(g, 60, g => ({ x: 0, y: 1 }), g => g.plague.st === 'fly'); r.aim = [Math.abs(u0) < 0.2, u1 > 0.4, g.plague.ux === u1, d <= K.long + K.past].join('/');
      r.up = g.enemies.every(e => e.state === 'swarm' && Math.abs(e.slS) <= K.wide); }
    { const g = mk(); heap(g, 8); const o = run(g, 400, null, g => g.locFlights && !g.plague); r.hit = [o.ev, g.locHits, Math.round((100 - g.hero.hp) * 10) / 10, g.locBest].join('/');
      r.down = [g.enemies.every(e => !e.state && !e.plg && e.calmT >= K.calm[0] - 0.1), Math.min(...g.enemies.map(e => e.y - g.hero.y)) > 0].join('/'); const n = run(g, 60, null, g => g.plague).i; r.calm = n; }
    { const g = mk(); heap(g, 8); const o = run(g, 400, g => g.plague && (g.plague.st === 'fly' || g.plague.t <= K.lock) ? { x: 1, y: 0 } : { x: 0, y: 0 }, g => g.locFlights && !g.plague); r.aside = [g.locFlights, g.locHits, Math.round(g.hero.hp)].join('/'); }
    { const g = mk(); heap(g, 8); run(g, 60, null, g => g.plague); g.enemies.slice(0, 4).forEach(e => S.damageEnemy(g, e, 1e4, 0, 0, 0)); const o = run(g, 200); r.thin = [o.ev, g.locBreaks, g.locFlights, g.enemies.filter(e => !e.dead && !e.state).length, Math.round(g.hero.hp)].join('/'); }
    { const g = mk(); heap(g, 1); const k = S.spawnEnemy(g, 'rook', g.hero.x + 14, g.hero.y - 74); k.hp = 1e4; k.dmg = 0; const g0 = g.gems.length; const o = run(g, 60, null, g => g.locPecked); r.rook = [g.locHunts, g.locPecked, g.enemies.filter(e => e.type === 'locust' && !e.dead).length, g.gems.length - g0, Math.round(k.peckCd * 10) / 10, k.state, o.ev].join('/'); }
    { const g = mk(), D = S.ENEMIES.locust, w = D.weight; D.weight = 1e6; g.t = 600; g.plagueT = 1e9; g.locNext = 0;
      const n = () => g.enemies.filter(o => !o.dead && o.type === 'locust').length;
      g.spawnAcc = 5; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); r.lot = n(); g.spawnAcc = 5; g.t = g.locNext - 0.1; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); r.lot += '/' + n();
      for (let i = 0; i < 6; i++) { g.locNext = 0; g.spawnAcc = 3; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); } r.lot += '/' + n(); D.weight = w; }
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('locust')).map(([id]) => id).join();
    r.spr = ['locust', 'locustDark', 'locustFly'].map(k => S.renderer.sprite(k, 0).width + 'x' + S.renderer.sprite(k, 0).height).join();
    return r;
  });
  check('Саранча: меньше семи не сбиваются в рой и не кусают; восемь темнеют, полоса идёт за героем и замирает, рой летит по ней и жалит раз, по числу; сошёл вбок — цел; осталось меньше пяти — разбегаются; грач склёвывает одну; приходят по восемь, не больше 32; только на ниве',
    locT.few === '0/100/' && locT.stir === 'true/stir/8/true' && locT.aim === 'true/true/true/true' && locT.up && locT.hit === 'locstir,locfly,lochit,locland/1/10.2/8' && locT.down === 'true/true' && locT.calm === 60
      && locT.aside === '1/0/100' && locT.thin === 'locbreak/1/0/4/100' && locT.rook === '1/1/0/1/5//locpeck' && locT.lot === '8/8/32' && locT.where === 'field' && locT.spr === '23x16,23x16,23x19', JSON.stringify(locT));
  // Шальной ковёр: it never bites; two skeletons or more behind the hero it slides under, takes three at most (a troll alone,
  // a boar with one more; no shaman, no elite), out of reach aboard, and sets them down on the spot marked, ahead of him; one alone
  // is not worth it; shot down in the air it drops them (half their health, dazed) and lies tame: it carries him over the
  // crowd, untouchable, turning after the stick, and throws back those where he lands; shot down while they board, it just lets go
  const carpetT = await game(() => {
    const S = window.__sr, K = S.ENEMIES.carpet.rides, R = K.rug, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'dunes' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      g.view = { w: 172, h: 372 };
      return g;
    };
    const put = (g, t, x, y) => { const e = S.spawnEnemy(g, t, g.hero.x + x, g.hero.y + y); e.hp = e.maxHp = 40; e.speed = t === 'carpet' ? 40 : 0.001; return e; };
    const crowd = (g, ts) => ts.map((t, i) => put(g, t, (i - (ts.length - 1) / 2) * 7, 90));
    const up = { x: 0, y: -1 }, stay = { x: 0, y: 0 };
    const run = (g, n, inp, stop) => { const ev = []; let i = 0; for (; i < n && !(stop && stop(g)); i++) { g.events.length = 0; S.stepGame(g, 1 / 60, typeof inp === 'function' ? inp(g) : inp); for (const k of g.events) if (/^rug/.test(k)) ev.push(k); } return { i, ev: ev.join() }; };
    const aboard = g => g.enemies.filter(e => e.ride && !e.dead);
    { const g = mk(), own = crowd(g, ['skeleton', 'skeleton', 'skeleton', 'skeleton', 'skeleton']), c = put(g, 'carpet', 40, 40); c.rideCd = 0;
      let o = run(g, 300, up, () => c.state === 'load'), ev = o.ev; r.load = [aboard(g).length, aboard(g).every(e => e.under && e.rideP === 'up'), own.filter(e => !e.ride).length].join('/');
      o = run(g, 300, up, () => c.state === 'land'); ev += '|' + o.ev; const ly = c.landY, lx = c.landX, from = aboard(g).map(e => e.y); r.ahead = Math.round(g.hero.y - ly);
      const h0 = own.filter(e => e.ride)[0]; S.damageEnemy(g, h0, 5, 0, 0, 0); let near = 0; S.CONFIG && (near = aboard(g).every(e => e.rideP === 'on' && Math.abs(e.y - c.y) < 1));
      o = run(g, 300, up, () => c.state === 'off'); ev += '|' + o.ev; r.set = [near, c.landX === lx && c.landY === ly, Math.round(Math.hypot(c.x - lx, c.y - ly)) <= 1, from.length].join('/');
      o = run(g, 60, stay, () => !c.state); r.off = [aboard(g).length, own.every(e => !e.under), g.rugDrops, g.rugBrought, Math.round(g.hero.hp), own.filter(e => Math.hypot(e.x - lx, e.y - ly) < 30).length, c.rideCd > K.every * 0.8].join('/'); r.ev = ev; }
    const takes = ts => { const g = mk(); crowd(g, ts); const c = put(g, 'carpet', 40, 40); c.rideCd = 0; run(g, 240, up, () => c.state === 'load'); return aboard(g).map(e => e.type[0] + e.type[1]).sort().join('') || '-'; };
    r.takes = [takes(['troll', 'skeleton']), takes(['boar', 'sandling', 'boar']), takes(['skeleton']), takes(['shaman', 'shaman', 'bat']), takes(['sandling', 'scorpion', 'shaman'])].join('/');
    const flying = (ts = ['skeleton', 'skeleton', 'skeleton']) => { const g = mk(), own = crowd(g, ts), c = put(g, 'carpet', 40, 40); c.rideCd = 0; run(g, 300, up, () => c.state === 'fly'); run(g, 40, up); return { g, own, c }; };
    { const { g, own, c } = flying(); S.damageEnemy(g, c, 1e4, 0, 0, 0); const die = g.fx.some(f => f.type === 'die'), o = run(g, 60, stay, () => !aboard(g).length);
      r.shot = [o.ev, own.every(e => e.hp > 15 && e.hp < 25), own.every(e => e.dazeT > K.daze - 0.1 && !e.under), g.rugs.length, die, g.rugShot, Math.round(o.i / 60 * 100) / 100].join('/');
      const q = run(g, 60 * 12, stay, () => !g.rugs.length).i; r.life = Math.round(q / 60 * 10) / 10; }
    { const { g, c } = flying(); S.damageEnemy(g, c, 1e4, 0, 0, 0); run(g, 40, stay); const h = g.hero, k = g.rugs[0]; for (const e of g.enemies) e.x += 300; for (let i = 0; i < 6; i++) put(g, 'skeleton', k.x - h.x - 60 + i * 5, k.y - h.y - 5);
      h.x = k.x; h.y = k.y - S.CONFIG.bog.foot; const x0 = h.x, y0 = h.y; let o = run(g, 1, { x: -1, y: 0 }); r.on = [o.ev, !!(h.fly && h.fly.rug), g.rugs.length, h.iframes > R.air].join('/');
      let len = 0, px = h.x, py = h.y; o = run(g, 200, g => { len += Math.hypot(h.x - px, h.y - py); px = h.x; py = h.y; return { x: 0, y: -1 }; }, () => !h.fly);
      r.ride = [Math.abs(len / (R.v * R.air) - 1) < 0.03, h.x < x0 - 20, h.y < y0 - 100, h.dashY < -0.99, Math.round(h.hp), o.ev, Math.abs(o.i / 60 - R.air) < 0.05].join('/'); }
    { const { g } = flying(); const h = g.hero, e = put(g, 'skeleton', 0, -30); h.dashT = 0.01; h.dashX = 0; h.dashY = -1; h.fly = { rug: true, v: 1, t0: g.t, air: 0.01 }; run(g, 3, stay); r.land = [h.fly, e.hp].join('/'); const f = put(g, 'skeleton', 12, 0); h.dashT = 0.01; h.iframes = 9; h.fly = { rug: true, v: 1, t0: g.t, air: 0.01 }; run(g, 3, stay); r.land += '/' + [f.hp < 32 && f.hp > 22, f.kbx > 40].join('/'); }
    { const g = mk(), own = crowd(g, ['skeleton', 'skeleton', 'skeleton']), c = put(g, 'carpet', 40, 40); c.rideCd = 0; run(g, 300, up, () => c.state === 'load'); run(g, 12, up); S.damageEnemy(g, c, 1e4, 0, 0, 0); run(g, 2, up); r.early = [own.every(e => e.hp === 40 && !e.under && !e.ride), g.rugs.length, g.rugShot].join('/'); }
    { const { g, own, c } = flying(); c.fearT = 1; run(g, 2, up); r.fear = [own.every(e => !e.ride && !e.under), c.state, g.rugs.length].join('/'); }
    { const { g, c } = flying(); g.freezeT = 1; const y = c.y; run(g, 20, up); r.ice = [c.y === y, aboard(g).length, aboard(g).every(e => Math.abs(e.y - y) < 1)].join('/'); }
    { const { g } = flying(); const s2 = loadRun(JSON.parse(JSON.stringify(saveRun(g)))), go = x => { run(x, 240, up); return [Math.round(x.hero.x * 1e4), x.rugDrops, x.enemies.map(e => Math.round(e.x * 1e4) + ',' + Math.round(e.y * 1e4)).join()].join(); }; r.save = go(g) === go(s2); }
    { const g = mk(), D = S.ENEMIES.carpet, w = D.weight; D.weight = 1e6; g.t = 600; const n = () => g.enemies.filter(o => !o.dead && o.type === 'carpet').length, sp = () => { g.spawnAcc = 5; S.stepGame(g, 1 / 60, stay); return n(); };
      r.cap = [sp(), sp()]; g.rugNext = 0; r.cap.push(sp()); g.rugNext = 0; r.cap.push(sp()); r.cap = r.cap.join('/'); g.enemies.length = 0; g.nextElite = g.t; D.weight = 5; g.spawnAcc = -1e9; S.stepGame(g, 1 / 60, stay); r.elite = g.enemies.some(e => e.elite && e.type !== 'carpet'); D.weight = w; }
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('carpet')).map(([id]) => id).join();
    const ga = mk(); ga.rugRides = 3; r.ach = checkAchievements(ga, { ach: [], gold: 0 }).includes('rugRide'); r.spr = S.renderer.sprite('carpet', 6).width + 'x' + S.renderer.sprite('carpet', 6).height;
    return r;
  });
  check('Шальной ковёр: берёт до трёх пеших, тролля одного, вепря с кем-то; на борту их не достать; высаживает на отмеченном месте впереди; сбитый роняет седоков (половина здоровья, оглушены) и лежит смирно; несёт героя над толпой, слушаясь стика',
    carpetT.load === '3/true/2' && carpetT.ahead === 74 && carpetT.set === 'true/true/true/3' && carpetT.off === '0/true/1/3/92/3/true' && carpetT.ev === 'rugload|rugup,ruglock|rugland' && carpetT.takes === 'tr/bosa/-/-/sasc'
      && carpetT.shot === 'rugthud,rugthud,rugthud/true/true/1/false/1/0.37' && carpetT.life === 8.6 && carpetT.on === 'rugride/true/0/true' && carpetT.ride === 'true/true/true/true/100/rugend/true' && carpetT.land === '/40/true/true'
      && carpetT.early === 'true/0/0' && carpetT.fear === 'true//0' && carpetT.ice === 'true/3/true' && carpetT.save && carpetT.cap === '1/1/2/2' && carpetT.elite && carpetT.where === 'dunes' && carpetT.ach && carpetT.spr === '50x24', JSON.stringify(carpetT));
  // Снежный барс: near the hero it keeps `ring` off him and slinks round to his back; there it crouches (the lane locked,
  // aimed where he will be), springs down it, bites `bite` × harder and stops on him; a step aside lets it fly by
  const leopardT = await game(() => {
    const S = window.__sr, K = S.ENEMIES.leopard.prowl, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'pass' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      return g;
    };
    // a leopard at (ox, oy) from a hero facing right; `walk(i, h)` gives the stick; steps until `stop(e)` or n steps
    const run = (ox, oy, n, walk, stop, prep) => {
      const g = mk(), h = g.hero, e = S.spawnEnemy(g, 'leopard', h.x + ox, h.y + oy), hp0 = h.hp, ev = new Set();
      h.dirX = 1; h.dirY = 0; e.actCd = 0; if (prep) prep(g, e, h);
      let i = 0, minD = 1e9, maxD = 0, crouchAt = null;
      for (; i < n; i++) {
        g.events.length = 0; h.iframes = 0; const hx = h.x, hy = h.y, inp = walk ? walk(i, h) : { x: 0, y: 0 };
        S.stepGame(g, 1 / 60, inp); if (!walk) { h.x = hx; h.y = hy; }
        for (const k of g.events) ev.add(k);
        const d = Math.hypot(e.x - h.x, e.y - h.y);
        if (i > 30 && !e.state) { minD = Math.min(minD, d); maxD = Math.max(maxD, d); }
        if (e.state === 'crouch' && !crouchAt) crouchAt = { i, a: Math.atan2(e.y - h.y, e.x - h.x), d, L: e.leapL, cd: [e.cdx, e.cdy] };
        if (stop && stop(e, g)) break;
      }
      return { g, e, h, i, ev, minD, maxD, crouchAt, lost: Math.round(hp0 - h.hp) };
    };
    { // in front of a still hero: it slinks round (within its band) to his back, crouches there, springs and bites
      const o = run(80, 0, 900, null, (e, g) => g.leopardHits > 0 || (e.state === 'rest' && g.leopardLeaps));
      const c = o.crouchAt || {};
      r.band = [Math.round(o.minD), Math.round(o.maxD)]; r.backA = c.a !== undefined ? +Math.abs(Math.abs(c.a) - Math.PI).toFixed(2) : null;
      r.lane = c.L !== undefined ? +(c.L - c.d).toFixed(1) : null; r.bite = o.lost; r.dmg = Math.round(o.e.dmg * K.bite);
      r.hits = o.g.leopardHits; r.back = o.g.leopardBack; r.after = o.e.state; r.paws = o.g.fx.filter(f => f.type === 'leopardpaw').length > 0;
      r.ev = ['leopardcrouch', 'leopardleap', 'leopardhit'].filter(k => o.ev.has(k)).join(); }
    { // the same, but once it crouches the hero walks down (across its lane): it flies by
      let go = false;
      const o = run(80, 0, 900, () => ({ x: 0, y: go ? 1 : 0 }), e => { if (e.state === 'crouch') go = true; return e.state === 'rest'; });
      r.dodge = [o.g.leopardLeaps, o.g.leopardHits, o.lost]; }
    { // behind a hero who walks on to the right: the spring is aimed where he will be
      const o = run(-70, 0, 60, () => ({ x: 1, y: 0 }), e => e.state === 'crouch'), sp = S.CONFIG.hero.speed * o.g.stats.speed;
      r.leadDir = +o.e.cdx.toFixed(2); r.leadL = +(o.e.leapL - (70 + sp * (K.crouch + K.lead) + K.over)).toFixed(0); }
    { // tired of waiting it springs from where it is, in front of him (not counted as from behind)
      const o = run(70, 0, 200, null, (e, g) => e.state === 'rest' || g.leopardHits > 0, (g, e) => { e.prowlT = K.wait; });
      r.front = [o.g.leopardLeaps, o.g.leopardBack, o.crouchAt ? +Math.abs(o.crouchAt.a).toFixed(2) : null]; }
    { // far off it walks straight in at its own speed
      const g = mk(), h = g.hero, e = S.spawnEnemy(g, 'leopard', h.x - 150, h.y), x0 = e.x;
      S.stepGame(g, 1 / 60, { x: 0, y: 0 }); r.walk = +((e.x - x0) * 60).toFixed(1); }
    { const g3 = mk(); g3.t = 600; g3.spawnAcc = 0; const D = S.ENEMIES.leopard; const w = D.weight; D.weight = 1e6;
      for (let i = 0; i < 40; i++) { g3.spawnAcc += 1; S.stepGame(g3, 1 / 60, { x: 0, y: 0 }); }
      D.weight = w; r.cap = g3.enemies.filter(o => !o.dead && o.type === 'leopard').length; }
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('leopard')).map(([id]) => id).join();
    r.spr = [0, 1, 2, 3].map(f => S.renderer.sprite('leopard', f).width + 'x' + S.renderer.sprite('leopard', f).height).join();
    return r;
  });
  check('Снежный барс: держится в кольце вокруг героя и заходит ему за спину; там припадает, прыгает и кусает в полтора раза сильнее; шаг вбок — пролетает мимо; прыжок с упреждением; заждавшись, прыгает и спереди; не больше двух; только на перевале',
    leopardT.band[0] >= 52 && leopardT.band[1] <= 88 && leopardT.backA !== null && leopardT.backA < 0.6 && leopardT.lane === 18 && leopardT.bite === leopardT.dmg && leopardT.hits === 1 && leopardT.back === 1
      && leopardT.after === 'rest' && leopardT.paws && leopardT.ev === 'leopardcrouch,leopardleap,leopardhit' && leopardT.dodge[0] === 1 && leopardT.dodge[1] === 0 && leopardT.dodge[2] === 0
      && leopardT.leadDir > 0.99 && Math.abs(leopardT.leadL) <= 4 && leopardT.front[0] === 1 && leopardT.front[1] === 0 && leopardT.front[2] < 0.3 && leopardT.walk >= 30 && leopardT.walk <= 40
      && leopardT.cap === 2 && leopardT.where === 'pass' && leopardT.spr === '32x20,32x20,32x20,32x20', JSON.stringify(leopardT));
  // Слепыш: blind, it hunts by ear. A still hero it walks up to at its own pace; a hero on the move within 120 it hears and
  // runs for at 70 (his steps ring on the ground); stood still 0.3 s, he is lost: it listens 1.4 s, then sniffs round
  // where it heard him; a creeping hero (stick a fifth out) is heard only within 30, a dashing one from 180; its bite at
  // the run is 1.3 × its own; no more than 3 about; only in the mines
  const moleT = await game(() => {
    const S = window.__sr, H = S.ENEMIES.mole.hear, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'mines' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      return g;
    };
    const go = (g, n, inp, ev) => { for (let i = 0; i < n; i++) { g.events.length = 0; g.hero.iframes = 1; S.stepGame(g, 1 / 60, inp); if (ev) for (const k of g.events) ev.add(k); } };
    const ev = new Set();
    { // a still hero: it walks up at its own pace, not heard
      const g = mk(), h = g.hero, e = S.spawnEnemy(g, 'mole', h.x + H.r * 0.75, h.y), x0 = e.x;
      go(g, 1, { x: 0, y: 0 }); r.walk = [e.state, +((x0 - e.x) * 60).toFixed(1), +e.speed.toFixed(1)];
      // he walks up: heard, it runs for him at its run speed and his steps ring
      go(g, 12, { x: 0, y: -1 }, ev); const x1 = e.x, y1 = e.y; go(g, 1, { x: 0, y: -1 }, ev);
      r.run = [e.state, +(Math.hypot(e.x - x1, e.y - y1) * 60).toFixed(1), g.moleRuns, g.fx.filter(f => f.type === 'molestep').length > 0];
      // he stops: 0.2 s on it still runs, past 0.3 s it has lost him and listens, 1.4 s later it sniffs round the spot
      go(g, 12, { x: 0, y: 0 }); r.stop = [e.state];
      go(g, 8, { x: 0, y: 0 }); r.stop.push(e.state, g.moleLost);
      go(g, Math.round(H.listen * 60) - 6, { x: 0, y: 0 }); r.stop.push(e.state);
      go(g, 8, { x: 0, y: 0 }); r.stop.push(e.state, Math.hypot(e.sniffX - e.earX, e.sniffY - e.earY) <= H.wander, Math.round(Math.hypot(e.earX - h.x, e.earY - h.y)));
      // he walks again: off at a run once more
      go(g, 1, { x: 1, y: 0 }); r.again = [e.state, g.moleRuns];
      // a scare: it forgets what it heard
      e.fearT = 1; go(g, 1, { x: 1, y: 0 }); r.fear = e.state;
    }
    { // creeping: a fifth of the stick is heard within a quarter of its range (no nearer), half within half
      const hear = (off, inp, dash) => { const g = mk(), h = g.hero, e = S.spawnEnemy(g, 'mole', h.x + off, h.y); if (dash) h.dashT = 0.2; go(g, 1, inp); return e.state || 'none'; };
      r.creep = [hear(H.r / 3, { x: 0, y: 0.2 }), hear(H.r * 0.22, { x: 0, y: 0.2 }), hear(H.r * 0.46, { x: 0, y: 0.5 }), hear(H.r * 0.58, { x: 0, y: 0.5 }), hear(H.r * 1.25, { x: 0, y: 1 }), hear(H.r * 1.25, { x: 0, y: 1 }, true)].join();
    }
    { // bites: at the run 1.3 × its own, walking in on a still hero its own
      const bite = run => { const g = mk(), h = g.hero, e = S.spawnEnemy(g, 'mole', h.x + 20, h.y); e.hp = e.maxHp = 1e9; const hp0 = h.hp;
        for (let i = 0; i < 200 && h.hp === hp0; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, run ? { x: 0.3, y: 0 } : { x: 0, y: 0 }); for (const k of g.events) ev.add(k); }
        return [+(hp0 - h.hp).toFixed(2), +(e.dmg * (run ? H.bite : 1)).toFixed(2)]; };
      r.bite = [bite(true), bite(false)]; }
    { const g3 = mk(); g3.t = 600; g3.spawnAcc = 0; const D = S.ENEMIES.mole; const w = D.weight; D.weight = 1e6;
      for (let i = 0; i < 40; i++) { g3.spawnAcc += 1; S.stepGame(g3, 1 / 60, { x: 0, y: 0 }); }
      D.weight = w; r.cap = g3.enemies.filter(o => !o.dead && o.type === 'mole').length; }
    r.H = [H.run, H.max];
    r.ev = ['molerun', 'molebite'].filter(k => ev.has(k)).join();
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('mole')).map(([id]) => id).join();
    r.spr = [0, 1, 2, 3, 4].map(f => S.renderer.sprite('mole', f).width + 'x' + S.renderer.sprite('mole', f).height).join();
    return r;
  });
  check('Слепыш: к стоящему герою идёт шагом; шаги в 90 слышит и бежит на 70, шаги звенят; замер на 0,3 с — потерял, слушает, потом рыщет вокруг; крадущегося слышит лишь вблизи, рывок издалека; на бегу кусает в 1,3 раза сильнее; не больше трёх, только в копях',
    moleT.walk[0] === null && Math.abs(moleT.walk[1] - moleT.walk[2]) < 0.5 && moleT.run[0] === 'run' && Math.abs(moleT.run[1] - moleT.H[0]) < 1 && moleT.run[2] === 1 && moleT.run[3]
      && moleT.stop.join() === 'run,listen,1,listen,sniff,true,0' && moleT.again.join() === 'run,2' && moleT.fear === null
      && moleT.creep === 'none,run,run,none,none,run' && moleT.bite[0][0] === moleT.bite[0][1] && moleT.bite[1][0] === moleT.bite[1][1]
      && moleT.cap === moleT.H[1] && moleT.ev === 'molerun,molebite' && moleT.where === 'mines' && /^(\d+x\d+,){4}\d+x\d+$/.test(moleT.spr), JSON.stringify(moleT));
  // Закатная нива (C243): the eighth map. Its roster and guardian have pictures, its own day and night life and its own
  // music; a sheafman set alight burns `straw.burn` × as hard as a skeleton beside it; the straw guardian raises voles
  const fieldT = await game(() => {
    const S = window.__sr, M = S.MAPS.field, r = {};
    const all = [...M.roster, ...M.swarm, M.boss];
    r.spr = all.every(id => S.ENEMIES[id] && S.renderer.sprite(S.ENEMIES[id].sprite, 0).width > 0);
    r.decor = M.look.decor.every(([n, f]) => S.renderer.sprite(n, f).width > 0) && S.renderer.sprite(M.look.patch, 1).width > 0;
    const others = Object.entries(S.MAPS).filter(([id]) => id !== 'field').map(([, m]) => m.look);
    r.life = [M.look.ambient, M.look.glowLife, others.every(o => o.ambient !== M.look.ambient && o.glowLife !== M.look.glowLife)];
    r.raise = S.ENEMIES[M.boss].slam.raise.type;
    const g = createGame(8, { map: 'field' });
    for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
    g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.xpNext = 1e9;
    const h = g.hero, sh = S.spawnEnemy(g, 'sheafman', h.x + 60, h.y), sk = S.spawnEnemy(g, 'skeleton', h.x - 60, h.y);
    for (const e of [sh, sk]) { e.hp = e.maxHp = 1e6; e.speed = 0; e.burnT = 3; e.burnDmg = 5; e.burnAcc = 0; e.burnSrc = 'aura'; }
    for (let i = 0; i < 150; i++) { g.events.length = 0; h.iframes = 1; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); }
    r.burn = [+(1e6 - sh.hp).toFixed(1), +(1e6 - sk.hp).toFixed(1), g.strawBurn];
    r.map = [g.mapId, M.boss, S.ENEMIES.sheafman.straw.burn];
    return r;
  });
  check('Закатная нива: у всех её врагов и стража есть рисунки, у убранства тоже; своя живность днём и ночью; страж поднимает полёвок; подожжённый снопник горит вдвое сильнее скелета',
    fieldT.spr && fieldT.decor && fieldT.life.join() === 'chaff,ryegleam,true' && fieldT.raise === 'vole' && fieldT.burn[1] > 0
      && Math.abs(fieldT.burn[0] / fieldT.burn[1] - fieldT.map[2]) < 0.25 && fieldT.burn[2] > 0 && fieldT.map.join() === 'field,strawgolem,2', JSON.stringify(fieldT));
  // Пугало (C244): it stands while the hero looks its way (ahead of him, or beside him) and hops after him while it is
  // at his back, `run` on average; a turn freezes it mid-hop; no more than `max` about; it burns like straw
  const crowT = await game(() => {
    const S = window.__sr, G = S.ENEMIES.scarecrow.gaze, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'field' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      return g;
    };
    const go = (g, n, inp, ev) => { for (let i = 0; i < n; i++) { g.events.length = 0; g.hero.iframes = 1; S.stepGame(g, 1 / 60, inp); if (ev) for (const k of g.events) ev.add(k); } };
    const ev = new Set();
    { // the hero looks right (he last walked right): one ahead, one beside him, one a little behind his shoulder stand; one behind hops
      const g = mk(), h = g.hero; h.dirX = 1; h.dirY = 0;
      const put = (dx, dy) => { const e = S.spawnEnemy(g, 'scarecrow', h.x + dx, h.y + dy); e.hp = e.maxHp = 1e9; return [e, e.x, e.y]; };
      const L = [put(50, 0), put(0, 50), put(-8, 48), put(-50, 0), put(-30, -30)];
      go(g, 30, { x: 0, y: 0 }, ev);
      r.look = L.map(([e, x, y]) => e.state + ':' + (Math.hypot(e.x - x, e.y - y) > 1 ? 'moved' : 'stood')).join();
      // he turns round to face it: it freezes at once, where it is (a hop broken off)
      const [b] = L[3]; h.dirX = -1; const x1 = b.x; go(g, 1, { x: 0, y: 0 }, ev); r.turn = [b.state, +(b.x - x1).toFixed(2), b.hopP];
      r.count = [g.crowHops > 0, g.crowFreezes];
      // far off it is not seen even ahead
      const g2 = mk(), h2 = g2.hero; h2.dirX = 1; h2.dirY = 0; const f = S.spawnEnemy(g2, 'scarecrow', h2.x + G.far + 6, h2.y); go(g2, 1, { x: 0, y: 0 }); r.far = f.state;
      // its pace while unseen: `run` on average (a hop in the air, a rest on the ground), from well behind him
      const g4 = mk(), h4 = g4.hero; h4.dirX = 1; h4.dirY = 0; const c = S.spawnEnemy(g4, 'scarecrow', h4.x - 150, h4.y), x0 = c.x;
      go(g4, 93, { x: 0, y: 0 }); r.pace = [+((c.x - x0) / (93 / 60)).toFixed(1), G.run];
      // a scare: it runs off like any scared foe
      L[0][0].fearT = 1; go(g, 1, { x: 0, y: 0 }); r.fear = L[0][0].state;
    }
    { // bites: walking into one that stands bites like any foe
      const g = mk(), h = g.hero; h.dirX = 1; h.dirY = 0; const e = S.spawnEnemy(g, 'scarecrow', h.x + 12, h.y); e.hp = e.maxHp = 1e9; const hp0 = h.hp;
      for (let i = 0; i < 60 && h.hp === hp0; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 1, y: 0 }); }
      r.bite = [+(hp0 - h.hp).toFixed(2), e.dmg, g.crowBites]; }
    { const g3 = mk(); g3.t = 600; g3.spawnAcc = 0; const D = S.ENEMIES.scarecrow; const w = D.weight; D.weight = 1e6;
      for (let i = 0; i < 40; i++) { g3.spawnAcc += 1; S.stepGame(g3, 1 / 60, { x: 0, y: 0 }); }
      D.weight = w; r.cap = [g3.enemies.filter(o => !o.dead && o.type === 'scarecrow').length, G.max]; }
    r.ev = ['crowhop', 'crowfreeze'].filter(k => ev.has(k)).join();
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('scarecrow')).map(([id]) => id).join();
    r.straw = !!S.ENEMIES.scarecrow.straw;
    r.spr = [0, 1, 2, 3].map(f => S.renderer.sprite('scarecrow', f).width + 'x' + S.renderer.sprite('scarecrow', f).height).join();
    return r;
  });
  check('Пугало: стоит, пока герой смотрит в его сторону (впереди, сбоку, чуть за плечом), за спиной скачет к нему в среднем со своей скоростью; повернулся — замирает сразу; издалека не видно; кусает как обычный враг; не больше своего числа; горит как солома',
    crowT.look === 'still:stood,still:stood,still:stood,hop:moved,hop:moved' && Math.abs(crowT.pace[0] - crowT.pace[1]) < 6 && crowT.turn.join() === 'still,0,0'
      && crowT.count[0] && crowT.count[1] >= 1 && crowT.far === 'hop' && crowT.fear === null && crowT.bite[0] === crowT.bite[1] && crowT.bite[2] === 1
      && crowT.cap[0] === crowT.cap[1] && crowT.ev === 'crowhop,crowfreeze' && crowT.where === 'field' && crowT.straw && /^(\d+x\d+,){3}\d+x\d+$/.test(crowT.spr), JSON.stringify(crowT));
  // Жница (C267): near the hero she stops and raises her sickle, its loop marked (the tip where he will be, following him
  // till the lock); then it flies the loop out and back into her hand: it cuts the hero once a throw where the loop
  // crosses him (not inside it), every other foe once (not bosses); she walks slowly meanwhile; her fall drops it
  const harvT = await game(() => {
    const S = window.__sr, T = S.ENEMIES.harvester.toss, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'field' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      return g;
    };
    const ev = new Set();
    const go = (g, n, inp, hold) => { for (let i = 0; i < n; i++) { g.events.length = 0; if (!hold) g.hero.iframes = 0; S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); for (const k of g.events) ev.add(k); } };
    const put = (g, dx, dy) => { const e = S.spawnEnemy(g, 'harvester', g.hero.x + dx, g.hero.y + dy); e.hp = e.maxHp = 1e9; e.dmg = 0; e.actCd = 0; return e; };
    const serp = g => g.hazards.find(z => !z.dead && z.kind === 'serp');
    { // standing still: the loop's tip on him; it flies out and back and cuts him once
      const g = mk(), h = g.hero, e = put(g, 80, 0); const hp0 = h.hp;
      go(g, 1); r.up = [e.state, +Math.hypot(e.aimX - h.x, e.aimY - h.y).toFixed(2), g.harvUps];
      go(g, Math.ceil(T.windup * 60)); const z = serp(g);
      r.thrown = [e.state, !!z, g.harvThrows, z ? +z.dmg.toFixed(2) : 0];
      const x0 = e.x; go(g, 30); r.slow = [+(Math.abs(e.x - x0) / 0.5).toFixed(1), +(e.speed * T.slow).toFixed(1)];
      go(g, Math.ceil(T.fly * 60) + 4);
      r.hit = [+(hp0 - h.hp).toFixed(2), g.harvHits, !!serp(g), e.state, +e.actCd.toFixed(2)];
      // the loop: from her hand out by one side, through the tip, back into her hand; the side turns the next throw
      const [ax, ay] = serpAt(0, 0, 100, 0, 1, T.wide, 0, 0, 0.5), [bx, by] = serpAt(0, 0, 100, 0, 1, T.wide, 0, 0, 0.25), [cx, cy] = serpAt(0, 0, 100, 0, 1, T.wide, 0, 0, 0.75), [dx, dy] = serpAt(0, 0, 100, 0, 1, T.wide, 40, 0, 1);
      r.loop = [ax, ay, +bx.toFixed(1), +by.toFixed(1), +cx.toFixed(1), +cy.toFixed(1), dx, dy].map(v => Math.round(v)).join();
      const s1 = e.side; e.actCd = 0; go(g, 1); r.turn = [s1, e.side];
    }
    { // moving: the tip goes `ahead` along his way and follows him till the lock, then holds
      const g = mk(), h = g.hero, e = put(g, 90, 0);
      go(g, 1, { x: 0, y: 1 }); const a1 = [e.aimX, e.aimY];
      go(g, 10, { x: 0, y: 1 }); const a2 = [e.aimX, e.aimY];
      const L = Math.hypot(a2[0] - e.x, a2[1] - (e.y - 4)), want = Math.hypot(h.x - e.x, h.y + T.ahead - (e.y - 4));
      r.reach = [Math.round(L), Math.round(Math.max(T.min, Math.min(T.reach, want)))];
      go(g, Math.round((T.windup - T.lock) * 60) - 9, { x: 0, y: 1 }); const a3 = [e.aimX, e.aimY];
      go(g, 6, { x: 0, y: 1 }); const a4 = [e.aimX, e.aimY];
      r.follow = [a2[1] > a1[1], a3[1] > a2[1], a4[0] === a3[0] && a4[1] === a3[1], e.state];
    }
    { // inside the loop he is safe: he stands halfway to the tip as it flies
      const g = mk(), h = g.hero, e = put(g, 100, 0); const hp0 = h.hp, hx = h.x;
      go(g, 1 + Math.ceil(T.windup * 60)); const z = serp(g);
      h.x = (z.ox + z.ax) / 2; h.y = (z.oy + z.ay) / 2;
      go(g, Math.ceil(T.fly * 60) + 4);
      r.inside = [+(hp0 - h.hp).toFixed(2), g.harvHits, Math.round(h.x - hx)];
    }
    { // foes on the loop: a vole at the tip is cut once (with the hero off the loop), a boss is not
      const g = mk(), h = g.hero, e = put(g, 80, 0);
      go(g, 1 + Math.ceil(T.windup * 60)); const z = serp(g);
      h.x = z.ox; h.y = z.oy + 60;   // well off the loop, below her
      const v = S.spawnEnemy(g, 'vole', z.ax, z.ay); v.hp = v.maxHp = 1000; v.speed = 0; v.dmg = 0;
      const B = S.spawnEnemy(g, 'skeleton', z.ax, z.ay - 3); B.boss = true; B.hp = B.maxHp = 1000; B.speed = 0; B.dmg = 0;
      go(g, Math.ceil(T.fly * 60) + 4);
      r.cut = [1000 - v.hp, T.cut, g.harvCuts, 1000 - B.hp, g.harvHits];
    }
    { // she falls with it in the air: it drops where it is
      const g = mk(), e = put(g, 80, 0);
      go(g, 1 + Math.ceil(T.windup * 60) + 20); const z = serp(g), zx = z.x;
      e.hp = 1; S.damageEnemy ? S.damageEnemy(g, e, 50, 1, 0, 0) : damageEnemy(g, e, 50, 1, 0, 0);
      r.drop = [z.dead, g.harvDrops, g.fx.some(f => f.type === 'serpfall' && Math.abs(f.x - zx) < 6)];
    }
    { // a scare lowers the sickle
      const g = mk(), e = put(g, 80, 0); go(g, 3); e.fearT = 1; go(g, 1); r.fear = [e.state, !!serp(g)];
    }
    { const g3 = mk(); g3.t = 600; g3.spawnAcc = 0; const D = S.ENEMIES.harvester; const w = D.weight; D.weight = 1e6;
      for (let i = 0; i < 40; i++) { g3.spawnAcc += 1; S.stepGame(g3, 1 / 60, { x: 0, y: 0 }); }
      D.weight = w; r.cap = [g3.enemies.filter(o => !o.dead && o.type === 'harvester').length, T.max]; }
    r.ev = ['harvup', 'harvthrow', 'harvhit', 'harvcut'].filter(k => ev.has(k)).join();
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('harvester')).map(([id]) => id).join();
    r.spr = [S.renderer.sprite('harvester', 0), S.renderer.sprite('harvester', 4), S.renderer.sprite('harvester', 8)].map(c => c.width + 'x' + c.height).join() + ';' + S.renderer.sprite('serp', 3).width;
    r.tip = !!S.ENEMIES.harvester.toss && S.MAPS.field.desc.includes('жницы');
    return r;
  });
  check('Жница: подняла серп — петля легла концом на героя; бросок, пока серп летит, идёт медленно; серп режет героя один раз и возвращается в руку; петля идёт одной стороной, через конец, назад другой, в следующий раз наоборот; конец петли следует за идущим героем до замка; внутри петли безопасно; врага на петле режет, стража нет; падёт — серп падает; испуг опускает серп; не больше двух сразу; только на ниве',
    harvT.up[0] === 'wind' && harvT.up[1] < 0.01 && harvT.up[2] === 1 && harvT.thrown[0] === 'toss' && harvT.thrown[1] && harvT.thrown[2] === 1 && harvT.thrown[3] > 0
      && Math.abs(harvT.slow[0] - harvT.slow[1]) < 2 && harvT.hit[0] === harvT.thrown[3] && harvT.hit[1] === 1 && !harvT.hit[2] && harvT.hit[3] === null && harvT.hit[4] > 0
      && harvT.loop === '100,0,71,28,71,-28,40,0' && harvT.turn.join() === '1,-1'
      && harvT.follow.join() === 'true,true,true,wind' && harvT.reach[0] === harvT.reach[1]
      && harvT.inside[0] === 0 && harvT.inside[1] === 0
      && harvT.cut[0] === harvT.cut[1] && harvT.cut[2] === 1 && harvT.cut[3] === 0 && harvT.cut[4] === 0
      && harvT.drop.join() === 'true,1,true' && harvT.fear.join() === ',false' && harvT.cap[0] === harvT.cap[1]
      && harvT.ev === 'harvup,harvthrow,harvhit,harvcut' && harvT.where === 'field' && harvT.tip && /^\d+x\d+,\d+x\d+,\d+x\d+;\d+$/.test(harvT.spr), JSON.stringify(harvT));
  // Цапля (C256): she flies to a pool ahead of the hero and stands in it, pinned; within reach she draws her neck back
  // and strikes along the line locked then: a hero who stays is hit, one who steps off it is not, a foe on the line before
  // him takes the blow; a frog in reach is her prey (speared and swallowed); once he is far she flies on
  const heronT = await game(() => {
    const S = window.__sr, J = S.ENEMIES.heron.jab, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'marsh' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      g.stats.shell = 0; g.stats.veil = 0; g.tide = 0;
      return g;
    };
    const ev = new Set();
    const go = (g, n, safe, until) => { for (let i = 0; i < n; i++) { g.events.length = 0; if (safe) g.hero.iframes = 1; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const k of g.events) ev.add(k); if (until && until()) return i + 1; } return n; };
    const land = () => {   // a heron behind the hero, who looks right: she flies to a pool ahead of him and lands
      const g = mk(), h = g.hero; h.dirX = 1; h.dirY = 0;
      const e = S.spawnEnemy(g, 'heron', h.x - 60, h.y); e.riseT = 0; e.hp = e.maxHp = 1e9; e.dmg = 0;
      const n = go(g, 600, true, () => e.state === 'stand');
      return [g, h, e, n];
    };
    { const [g, h, e, n] = land();
      const p = S.bogPool(g, Math.floor(e.x / S.CONFIG.bog.cell), Math.floor(e.y / S.CONFIG.bog.cell));
      r.land = [e.state, !!p && p.x === e.x && p.y === e.y, Math.hypot(e.x - h.x, e.y - h.y) >= J.near, e.x > h.x, g.heronFlights, n < 600];
      e.kbx = 300; go(g, 3, true); r.pinned = !!p && e.x === p.x && e.y === p.y;   // knocked: she stays put
    }
    const strike = (side, shield) => {   // the hero stands in reach; `side`: he steps off the line once she aims; `shield`: a foe between
      const [g, h, e] = land(); go(g, 40, true);
      h.x = e.x + 32; h.y = e.y; h.iframes = 0; const hp0 = h.hp;
      let m = null;
      if (shield) { m = S.spawnEnemy(g, 'skeleton', e.x + 16, e.y); m.riseT = 0; m.speed = 0; m.dmg = 0; m.hp = m.maxHp = 1e6; }
      const n = go(g, 60, false, () => e.state === 'aim');
      const aim = [e.state, +e.cdx.toFixed(2)];
      if (side) h.y = e.y + 24;
      go(g, Math.ceil(J.tell * 60) + 2, false);
      return [+(hp0 - h.hp).toFixed(2), g.heronJabs, g.heronHits, g.heronFoes, m ? +(1e6 - m.hp).toFixed(1) : null, aim.join(':'), n < 60];
    };
    r.hit = strike(false, false); r.side = strike(true, false); r.shield = strike(false, true);
    { // a frog in reach, the hero out of it: she spears it and swallows it
      const [g, h, e] = land(); go(g, 40, true);
      h.x = e.x + 100; h.y = e.y;
      const f = S.spawnEnemy(g, 'mudling', e.x + 20, e.y + 4); f.riseT = 0; f.speed = 0; f.dmg = 0;
      go(g, 90, true);
      r.prey = [f.dead, g.heronKills, g.heronGulps, g.heronHits];
      // he goes far: she flies on
      h.x = e.x + J.leave + 60; const fl = g.heronFlights; go(g, 90, true, () => e.state === 'fly');
      r.leave = [e.state, g.heronFlights - fl];
    }
    { const g3 = mk(); g3.t = 600; g3.spawnAcc = 0; const D = S.ENEMIES.heron; const w = D.weight; D.weight = 1e6;
      for (let i = 0; i < 40; i++) { g3.spawnAcc += 1; g3.hero.iframes = 1; S.stepGame(g3, 1 / 60, { x: 0, y: 0 }); }
      D.weight = w; r.cap = [g3.enemies.filter(o => !o.dead && o.type === 'heron').length, J.max]; }
    r.ev = ['heronup', 'heronaim', 'heronjab'].filter(k => ev.has(k)).join();
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('heron')).map(([id]) => id).join();
    r.spr = [0, 1, 2, 3, 4, 5].map(f => S.renderer.sprite('heron', f).width + 'x' + S.renderer.sprite('heron', f).height).join();
    return r;
  });
  check('Цапля: летит в лужу впереди героя и стоит в ней, удар её не сдвигает; в досягаемости втягивает шею и бьёт по прямой туда, куда он шёл: стоящего ранит, шагнувшего вбок нет, враг на линии принимает удар; лягушку в досягаемости бьёт и глотает; герой ушёл далеко — летит дальше; не больше своего числа, только на болоте',
    heronT.land.join() === 'stand,true,true,true,1,true' && heronT.pinned
      && heronT.hit.join() === [13, 1, 1, 0, null, 'aim:1', true].join() && heronT.side.join() === [0, 1, 0, 0, null, 'aim:1', true].join()
      && heronT.shield[0] === 0 && heronT.shield[2] === 0 && heronT.shield[3] === 1 && heronT.shield[4] >= 30 && heronT.shield[4] < 40
      && heronT.prey.join() === 'true,1,1,0' && heronT.leave.join() === 'fly,1'
      && heronT.cap[0] === heronT.cap[1] && heronT.ev === 'heronup,heronaim,heronjab' && heronT.where === 'marsh' && /^(\d+x\d+,){5}\d+x\d+$/.test(heronT.spr), JSON.stringify(heronT));
  // Жабий язык (C257): a toad sitting between leaps snaps up a spell flying by its mouth (the hero behind it is spared),
  // then cools down; a toad in mid-leap, an arrow, a toad cooling down let it by
  const toadT = await game(() => {
    const S = window.__sr, T = S.ENEMIES.toad.tongue, r = {}, ev = new Set();
    const mk = () => {
      const g = createGame(8, { map: 'marsh' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      g.stats.shell = 0; g.stats.veil = 0; g.tide = 0;
      return g;
    };
    const toad = (g, dx, dy) => { const h = g.hero, e = S.spawnEnemy(g, 'toad', h.x + dx, h.y + dy); e.riseT = 0; e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e6; e.actCd = 1e9; return e; };
    const orb = (g, dx, dy, ex) => { const h = g.hero, ox = h.x + dx, oy = h.y + dy, ax = h.x - ox, ay = h.y - oy, al = Math.hypot(ax, ay); const z = { x: ox, y: oy, vx: ax / al * 58, vy: ay / al * 58, r: 3, dmg: 7, t: 0, life: 4, dead: false, arrow: false, by: 'shaman', ...(ex || {}) }; g.hazards.push(z); return z; };
    const run = (g, n) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const k of g.events) ev.add(k); } };
    { // a spell from the right, a toad sitting on its way: snapped up, the hero unhurt; the toad cools down, its belly lit
      const g = mk(), h = g.hero, e = toad(g, 30, 0), hp0 = h.hp, z = orb(g, 90, 0);
      run(g, 70);
      r.snap = [z.dead, g.toadSnaps, +(hp0 - h.hp).toFixed(2), e.tongueCd > 0 && e.tongueCd < T.cd, e.bellyT > 0, e.state === null];
      // a second spell at once: the toad still digests the first, so it flies by and hits him
      h.iframes = 0; const hp1 = h.hp; orb(g, 90, 0); run(g, 120);
      r.cool = [g.toadSnaps, +(hp1 - h.hp).toFixed(2) > 0];
    }
    { // a toad in mid-leap lets it by; so does a ready toad an arrow
      const g = mk(), h = g.hero, e = toad(g, 30, 0); e.state = 'dash'; e.stateT = 1e9; e.cdx = 0; e.cdy = 0;
      const hp0 = h.hp; orb(g, 90, 0); run(g, 120);
      r.leap = [g.toadSnaps, +(hp0 - h.hp).toFixed(2) > 0];
      const g2 = mk(), h2 = g2.hero; toad(g2, 30, 0); const a = orb(g2, 90, 0, { arrow: true }); run(g2, 10);
      r.arrow = [g2.toadSnaps, a.dead];
    }
    r.ev = ev.has('toadsnap');
    r.who = Object.entries(S.ENEMIES).filter(([, d]) => d.tongue).map(([id]) => id).join();
    return r;
  });
  check('Жабий язык: жаба между прыжками ловит колдовской сгусток у рта, и герой за ней цел; потом переваривает, и следующий пролетает; в прыжке и стрелу не ловит',
    toadT.snap.join() === 'true,1,0,true,true,true' && toadT.cool.join() === '1,true' && toadT.leap.join() === '0,true' && toadT.arrow.join() === '0,false' && toadT.ev && toadT.who === 'toad',
    JSON.stringify(toadT));
  // Сохатый (C258): a calm elk walks past the hero, bites no one and aimed bolts leave it be; struck, it lowers its
  // antlers at the hero and charges, goring the foes on its lane and throwing them aside, three times, then calms down;
  // a calm one far off walking away is gone, no kill
  const elkT = await game(() => {
    const S = window.__sr, K = S.ENEMIES.elk.elk, r = {}, ev = new Set();
    const mk = () => {
      const g = createGame(8, { map: 'forest' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      g.herdT = 1e9; g.herd = null; g.stats.shell = 0; g.stats.veil = 0;
      return g;
    };
    const run = (g, n) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const k of g.events) ev.add(k); } };
    const foe = (g, dx, dy, hp) => { const h = g.hero, e = S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = hp; return e; };
    { // calm: right on top of the hero it does not bite; a bolt in hand shoots the skeleton across from it, not the elk
      const g = mk(), h = g.hero, e = S.spawnEnemy(g, 'elk', h.x + 4, h.y), hp0 = h.hp;
      run(g, 60);
      const g2 = mk(), h2 = g2.hero, e2 = S.spawnEnemy(g2, 'elk', h2.x + 40, h2.y + 30), sk = foe(g2, -40, 0, 1e6);
      g2.weapons.push({ id: 'bolt', level: 1, cd: 0 }); S.applyUpgrade(g2, { kind: 'weapon', id: 'bolt', level: 1 });
      run(g2, 150);
      r.calm = [e.calm, +(hp0 - h.hp).toFixed(2), e2.calm, e2.hp === e2.maxHp, sk.hp < sk.maxHp, Math.abs(e2.cdy) > 0.1 || Math.abs(e2.cdx) < 0.99, g.elkRages + g2.elkRages];
    }
    { // struck: antlers down at the hero, then three charges along the lane; the skeletons on it gored and thrown aside
      const g = mk(), h = g.hero, e = S.spawnEnemy(g, 'elk', h.x + 70, h.y), a = foe(g, 40, 3, 60), b = foe(g, 25, -3, 1e6), hp0 = h.hp;
      e.speed = 0; e.hp = e.maxHp = 1e6;
      S.damageEnemy(g, e, 1, 0, 0, 0); for (const k of g.events) ev.add(k);
      r.anger = [e.calm, e.state, e.fury, +(e.cdx).toFixed(2), +(e.cdy).toFixed(2)];
      run(g, Math.round(K.tell * 60) + 30);
      r.gore = [a.dead, b.hp < b.maxHp, Math.sign(b.y - h.y), g.elkGored, g.elkKills, +(hp0 - h.hp).toFixed(2) === +e.dmg.toFixed(2), g.elkHits];
      run(g, Math.round(((K.tell + K.run + K.snort) * 3) * 60));
      r.done = [g.elkCharges, e.calm, e.state, g.elkCalmed, g.kills];   // the big skeleton too, by the second charge
    }
    { // calm, far off, walking away: gone back into the wood, not killed
      const g = mk(), h = g.hero, e = S.spawnEnemy(g, 'elk', h.x + K.leave + 10, h.y);
      e.walk = true; e.cdx = 1; e.cdy = 0;
      run(g, 2);
      r.leave = [e.dead, g.elkLeft, g.kills, g.enemies.includes(e)];
    }
    r.ev = ['elkrage', 'elkcharge', 'elkgore'].filter(k => ev.has(k)).join();
    r.roster = S.MAPS.forest.roster.includes('elk');
    return r;
  });
  check('Сохатый: мирный не кусает и не попадает под прицельный выстрел; задетый опускает рога на героя, трижды бросается по прямой, раскидывая врагов на пути, и успокаивается; ушедший далеко исчезает без добычи',
    elkT.calm.join() === 'true,0,true,true,true,true,0' && elkT.anger.join() === 'false,tell,3,-1,0' && elkT.gore.join() === 'true,true,-1,2,1,true,1'
      && elkT.done[0] === 3 && elkT.done[1] === true && elkT.done[2] === null && elkT.done[3] === 1 && elkT.done[4] === 2
      && elkT.leave.join() === 'true,1,0,false' && elkT.ev === 'elkrage,elkcharge,elkgore' && elkT.roster, JSON.stringify(elkT));
  // Мёртвый стрелок (C245): his arrow sticks in the first foe on its line and wounds it `stick.mul` × as hard; the hero
  // behind is spared. A ghost on the line lets it through; with nobody between, it hits the hero
  const arrowT = await game(() => {
    const S = window.__sr, R = S.ENEMIES.archer.ranged, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'ruins' });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      g.stats.shell = 0; g.stats.veil = 0;
      return g;
    };
    const shoot = between => {
      const g = mk(), h = g.hero, ev = new Set();
      const a = S.spawnEnemy(g, 'archer', h.x - 70, h.y); a.riseT = 0; a.speed = 0; a.state = 'cast'; a.stateT = 0.001;
      const m = between ? S.spawnEnemy(g, between, h.x - 35, h.y) : null;
      if (m) { m.riseT = 0; m.speed = 0; m.hp = m.maxHp = 1e6; m.dmg = 0; }
      const hp0 = h.hp, mhp0 = m ? m.hp : 0;
      for (let i = 0; i < 90; i++) { g.events.length = 0; h.iframes = 0; a.actCd = 99; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const k of g.events) ev.add(k); }
      return { hero: +(hp0 - h.hp).toFixed(2), foe: m ? +(mhp0 - m.hp).toFixed(2) : null, shot: +a.shotDmg.toFixed(2), stuck: g.arrowStuck, ev: ev.has('arrowfoe'), fx: g.fx.some(f => f.type === 'arrowfoe') || ev.has('arrowfoe') };
    };
    r.crowd = shoot('skeleton'); r.ghost = shoot('wraith'); r.clear = shoot(null);
    r.mul = R.stick.mul;
    return r;
  });
  check('Мёртвый стрелок: стрела застревает в первом враге на пути и ранит его вдвое, герой за ним цел; дух пропускает стрелу, без никого между ними стрела бьёт героя',
    arrowT.crowd.hero === 0 && Math.abs(arrowT.crowd.foe - arrowT.crowd.shot * arrowT.mul) < 0.01 && arrowT.crowd.stuck === 1 && arrowT.crowd.ev
      && arrowT.ghost.hero > 0 && arrowT.ghost.foe === 0 && arrowT.ghost.stuck === 0 && arrowT.clear.hero > 0 && arrowT.clear.stuck === 0, JSON.stringify(arrowT));
  // Обережная борозда (Закатная нива): from 3:20 a ghost plough stands 50–70 from the hero (squashed to 0.8 up and down); walking onto it he takes it and
  // walks 0.9 as fast, dragging it 9 behind; a straight furrow closes nothing; walking round, where the share crosses its own
  // furrow the ring it closed burns the foes inside (50 + 10 a minute, ±10% like any blow; an elite half), not one outside;
  // after 12 s it falls to dust, he walks at his own pace and the furrow fades; left alone 20 s it melts into the rye; none
  // in the finale or the forest
  const ploughT = await game(() => {
    const S = window.__sr, foot = S.CONFIG.bog.foot;
    const mk = map => { const g = createGame(5, { map }); g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.weapons.length = 0; g.god = true; g.stats.crit = -1; return g; };
    const step = (g, n, mv, ev) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, typeof mv === 'function' ? mv() : mv || { x: 0, y: 0 }); if (ev) ev.push(...g.events); } };
    const g = mk('field'), h = g.hero, ev = [], first = g.ploughT;
    g.ploughT = g.t; step(g, 1, null, ev); const p = g.plough, dist = Math.round(Math.hypot(p.x - h.x, p.y - h.y - foot));
    h.x = p.x - 20; h.y = p.y - foot; step(g, 30, { x: 1, y: 0 }, ev);   // walks onto it from the left
    const take = { held: p.held, taken: g.ploughTaken, ev: ev.includes('ploughtake') };
    const x0 = h.x; step(g, 60, { x: 1, y: 0 }); const pace = Math.round(h.x - x0), back = Math.round(Math.hypot(h.x - p.x, h.y + foot - p.y)), straight = g.ploughRings;
    const cx = h.x, cy = h.y - 30, foe = (x, y) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; return e; };
    const inn = foe(cx, cy), eli = foe(cx + 8, cy + 4), out = foe(cx, cy - 75); eli.elite = true;
    const round = () => { const dx = h.x - cx, dy = h.y - cy, d = Math.hypot(dx, dy) || 1, k = (30 - d) / 30; return { x: dy / d + dx / d * k * 2, y: -dx / d + dy / d * k * 2 }; };
    let ring = null;
    for (let i = 0; i < 60 * 6 && !ring; i++) { step(g, 1, round, ev); if (g.ploughRings) ring = { t: +p.ht.toFixed(1), inn: Math.round(1e4 - inn.hp), eli: Math.round(1e4 - eli.hp), out: Math.round(1e4 - out.hp), hits: g.ploughHits, ev: ev.includes('ploughring'), fx: g.fx.some(f => f.type === 'furrowring') }; }
    for (let i = 0; i < 60 * 12 && !p.end; i++) step(g, 1, round, ev);
    const dust = { end: p.end, ht: +p.ht.toFixed(1), ev: ev.includes('ploughend'), rings: p.rings };
    const x1 = h.x; step(g, 30, { x: 1, y: 0 }); dust.walk = Math.round(h.x - x1);
    step(g, 60 * 1.5 + 2); dust.gone = g.plough === null;
    const g2 = mk('field'), ev2 = []; g2.ploughT = g2.t; step(g2, 1, null, ev2); g2.hero.x = g2.plough.x - 120;
    step(g2, 60 * 20 + 5, null, ev2); const left = { end: g2.plough && g2.plough.end, gone: g2.ploughGone, ev: ev2.includes('ploughgone'), taken: g2.ploughTaken };
    const g3 = mk('field'); g3.finale = true; g3.ploughT = g3.t; step(g3, 2);
    return { first, dist, up: ev.includes('ploughup'), take, pace, back, straight, ring, dust, left, finale: g3.plough, forest: mk('forest').ploughT, pic: S.renderer.sprite('plough', 1).width };
  });
  check('Обережная борозда: призрачная соха ждёт у героя; взял её, идёт чуть медленнее и тащит её за собой; кольцо борозды жжёт врагов внутри (элиту вполовину), не снаружи; через 12 с соха рассыпается, брошенная тает',
    ploughT.first === 200 && ploughT.dist >= 40 && ploughT.dist <= 70 && ploughT.up && ploughT.take.held && ploughT.take.taken === 1 && ploughT.take.ev
      && ploughT.pace >= 50 && ploughT.pace <= 54 && ploughT.back === 9 && ploughT.straight === 0
      && ploughT.ring && ploughT.ring.inn >= 45 && ploughT.ring.inn <= 57 && ploughT.ring.eli >= 22 && ploughT.ring.eli <= 29 && ploughT.ring.out === 0 && ploughT.ring.hits === 2 && ploughT.ring.ev && ploughT.ring.fx
      && ploughT.dust.end === 'dust' && ploughT.dust.ht === 12 && ploughT.dust.ev && ploughT.dust.rings >= 2 && ploughT.dust.walk >= 28 && ploughT.dust.gone
      && ploughT.left.end === 'gone' && ploughT.left.gone === 1 && ploughT.left.ev && ploughT.left.taken === 0
      && ploughT.finale === null && ploughT.forest === 1e9 && ploughT.pic > 20, JSON.stringify(ploughT));
  // Сугробы (Снежный перевал, C247): banks of snow lie on the pass, hash-placed, none at the start; a foe's plain shot
  // (an orb, a hex, an arrow) that flies into one is buried in it with a puff, so the hero standing behind a bank or in it
  // is spared; a shot past the bank still hits; no banks in the forest
  const bankT = await game(() => {
    const S = window.__sr, foot = S.CONFIG.bog.foot, r = {};
    const mk = map => {
      const g = createGame(4, { map });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.stats.crit = -1; g.weapons.length = 0; g.stats.regen = 0; g.stats.evade = 0; g.stats.armor = 0; g.xpNext = 1e9;
      g.stats.shell = 0; g.stats.veil = 0;
      return g;
    };
    const g0 = mk('pass');
    let B = null, n = 0;
    for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) { const q = S.snowBank(g0, i, j); if (!q) continue; n++; if (q.rx >= 22 && (!B || Math.hypot(q.x, q.y) < Math.hypot(B.x, B.y))) B = q; }
    r.count = n; r.start = S.bankAt(g0, 0, 0);
    const fire = (hx, hy, sx, sy, kind) => {
      const g = mk('pass'), h = g.hero, ev = new Set();
      h.x = hx; h.y = hy - foot;
      const ax = hx - sx, ay = hy - sy, al = Math.hypot(ax, ay), z = { x: sx, y: sy - foot, vx: ax / al * 60, vy: ay / al * 60, r: 3, dmg: 10, t: 0, life: 4, dead: false, by: 'shaman' };
      if (kind) Object.assign(z, { kind, r: 4, seed: 0.5 });
      g.hazards.push(z);
      const hp0 = h.hp;
      for (let i = 0; i < 150; i++) { g.events.length = 0; h.iframes = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const k of g.events) ev.add(k); }
      return { hero: +(hp0 - h.hp).toFixed(2), buried: g.bankShots, ev: ev.has('bankshot'), fx: g.fx.some(f => f.type === 'bankpuff') || ev.has('bankshot') };
    };
    r.behind = fire(B.x, B.y + B.ry + 8, B.x, B.y - B.ry - 30);   // the bank between him and the shaman
    r.inside = fire(B.x, B.y, B.x + B.rx + 40, B.y);   // standing in the bank, shot from the side
    r.past = fire(B.x + B.rx + 30, B.y + B.ry + 8, B.x + B.rx + 30, B.y - B.ry - 30);   // beside the bank: nothing between
    r.forest = (() => { const g = mk('forest'); return S.bankAt(g, B.x, B.y); })();
    r.desc = S.MAPS.pass.desc.length;
    return r;
  });
  check('Сугробы: на перевале лежат сугробы (у старта нет); выстрел врага увязает в сугробе, герой за ним или в нём цел; мимо сугроба выстрел бьёт; в лесу сугробов нет',
    bankT.count >= 30 && bankT.count <= 80 && bankT.start === null
      && bankT.behind.hero === 0 && bankT.behind.buried === 1 && bankT.behind.ev && bankT.behind.fx
      && bankT.inside.hero === 0 && bankT.inside.buried === 1
      && bankT.past.hero > 0 && bankT.past.buried === 0 && bankT.forest === null && bankT.desc <= 240, JSON.stringify(bankT));
  // Долгая тень (Закатная нива, C248): from 4:35 the sun sits on the rim of the field 16 s; the hero's shadow stretches away
  // east from his feet, longer as the sun goes down; a skeleton walking onto it is held fast there (and lets go half a second
  // after it is off it), a bat flies over it, a skeleton out of it walks on; a guardian only wades; none in the finale or the forest
  const lshT = await game(() => {
    const S = window.__sr, C = S.CONFIG.longshade, r = {};
    const mk = map => { const g = createGame(6, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'lshadeT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; g.stats.crit = -1; g.xpNext = 1e9; return g; };
    const step = (g, n, ev) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (ev) ev.push(...g.events); } };
    const g = mk('field'), h = g.hero, ev = [];
    r.first = g.lshadeT;
    const t0 = g.t; g.lshadeT = g.t; step(g, 1, ev); r.up = ev.includes('lshadeup');
    step(g, 60 * 2, ev);
    const L0 = S.shadeLine(g); r.len0 = Math.round(L0.L); r.east = L0.ux > 0.85;
    const foe = (t, along, side) => { const e = S.spawnEnemy(g, t, L0.x + L0.ux * along - L0.uy * side, L0.y + L0.uy * along + L0.ux * side - S.ENEMIES[t].r * 0.6); e.riseT = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; return e; };
    const on = foe('skeleton', 40, 0), bat = foe('bat', 50, 0), off = foe('skeleton', 40, 30);
    const p0 = [on.x, on.y], b0 = [bat.x, bat.y], o0 = [off.x, off.y];
    step(g, 60, ev);
    r.held = Math.round(Math.hypot(on.x - p0[0], on.y - p0[1])); r.bat = Math.round(Math.hypot(bat.x - b0[0], bat.y - b0[1])); r.off = Math.round(Math.hypot(off.x - o0[0], off.y - o0[1]));
    r.heldN = g.lshade.held; r.hold = ev.includes('lshadehold');
    on.x = h.x - 60; on.y = h.y; step(g, 1);   // carried off the shadow: it lets go half a second later
    const q0 = [on.x, on.y]; step(g, 20); r.still = Math.round(Math.hypot(on.x - q0[0], on.y - q0[1])); step(g, 40); r.free = Math.round(Math.hypot(on.x - q0[0], on.y - q0[1]));
    const boss = S.spawnEnemy(g, 'strawgolem', L0.x + L0.ux * 50, L0.y + L0.uy * 50 - 8); boss.riseT = 0; boss.dmg = 0; boss.hp = boss.maxHp = 1e6; boss.state = null; boss.actCd = 99;
    const bz = [boss.x, boss.y]; step(g, 30); r.boss = Math.round(Math.hypot(boss.x - bz[0], boss.y - bz[1])); r.bossSlow = boss.lshadeT > 0 ? 'held' : boss.slowT > 0 ? 'slow' : 'free';
    r.grow = Math.round(S.shadeLine(g).L);
    step(g, 60 * C.dur, ev);
    r.end = ev.includes('lshadeend'); step(g, 60 * C.fade + 2); r.gone = g.lshade === null; r.next = Math.round(g.lshadeT - t0);
    const g3 = mk('field'); g3.finale = true; g3.lshadeT = g3.t; step(g3, 2); r.finale = g3.lshade;
    r.forest = mk('forest').lshadeT; r.pic = S.renderer.sprite('lowSun', 0).width;
    return r;
  });
  check('Долгая тень: на закате тень героя тянется на восток; пеший враг на ней стоит, отпускает через полсекунды после; летучего и врага в стороне не держит; стража только замедляет; в финале и в лесу её нет',
    lshT.first === 275 && lshT.up && lshT.east && lshT.len0 >= 55 && lshT.len0 <= 75 && lshT.grow > lshT.len0 && lshT.held <= 1 && lshT.bat > 5 && lshT.off > 5 && lshT.heldN === 1 && lshT.hold
      && lshT.still === 0 && lshT.free > 5 && lshT.boss > 0 && lshT.bossSlow === 'slow' && lshT.end && lshT.gone && lshT.next === 150
      && lshT.finale === null && lshT.forest === 1e9 && lshT.pic > 20, JSON.stringify(lshT));
  // Снеговик (Снежный перевал, C297): from 1:15 a ball of snow lies 34–50 from the hero. Walked into it rolls before him and
  // grows by the way, twice as fast over a snowbank; he turns, it swings round to stay ahead; walking off he leaves it. A
  // skeleton in its way is shoved aside and chilled, a shaman's orb flying at the ball is buried, a yeti's ball sticks to it.
  // Left alone it stands up after 2.5 s (small: 14 s, a throw each 1.2 s), at full size at once. The snowman throws at the
  // shaman who casts first, though a skeleton is nearer the hero, and puts him off his spell; a guardian takes 0.3 of it. In
  // the hot spring he melts four times as fast; at the end 12 gold. Not rolled, the ball is gone after 40 s; too small it
  // does not stand up. None in the finale nor in the forest; a saved run keeps it
  const smanCk = await game(() => {
    const S = window.__sr, C = S.CONFIG.snowman, foot = S.CONFIG.bog.foot, r = {}, near = (a, b, e) => Math.abs(a - b) < e;
    const mk = map => { const g = createGame(6, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'smanT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.stats.regen = 0; g.xpNext = 1e9; g.props.length = 0; g.hero.hp = g.hero.maxHp = 1e4; return g; };
    const step = (g, n, ev, x = 0, y = 0) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x, y }); if (ev) ev.push(...g.events); } };
    const foe = (g, t, x, y) => { const e = S.spawnEnemy(g, t, x, y); e.riseT = 0; e.dmg = 0; e.speed = 0; e.hp = e.maxHp = 1e4; e.wob = 0; return e; }, lost = e => Math.round(1e4 - e.hp);
    const shot = (g, x, y, vx) => { const z = { x, y, vx, vy: 0, r: 3, dmg: 9, t: 0, life: 5 }; g.hazards.push(z); return z; };
    const up = q => { const g = mk('pass'); g.smanT = g.t; step(g, 40); const k = g.sman; k.x = 0; k.y = 0; g.hero.x = -40; g.hero.y = 60; k.q = q; k.idle = C.leave; step(g, 1); return g; };   // near the start: no banks there
    const g = mk('pass'), h = g.hero, ev = [];
    r.first = g.smanT; g.smanT = g.t; step(g, 1, ev);
    const k = g.sman, d0 = Math.hypot(k.x - h.x, (k.y - h.y - foot) / 0.8);
    r.up = [ev.includes('smanfound'), d0 >= C.dist[0] - 0.5 && d0 <= C.dist[1] + 0.5, k.st, k.q].join(':');
    step(g, 40); k.x = 0; k.y = 0; h.x = -22; h.y = -foot; ev.length = 0; step(g, 60, ev, 1);
    r.roll = [k.push, k.x > h.x + 9, near(k.y, 0, 0.1), near(k.run, 42, 9), near(k.q, k.run / C.full, 0.001), ev.includes('smanroll')].join(':');
    step(g, 30, ev, 0, 1); r.turn = [k.push, Math.abs(k.x - h.x) < 5, k.y > h.y + 12].join(':');
    const q0 = k.q; step(g, 20, ev, 0, -1); r.off = [k.push, k.q === q0].join(':');
    let bk = null; for (let x = 1; !bk; x++) bk = snowBank(g, x, 2);   // straight over a bank
    k.x = bk.x - bk.rx + 2; k.y = bk.y; h.x = k.x - 13; h.y = k.y - foot; k.q = 0.5; k.run = 0; step(g, 12, ev, 1); r.bank = near((k.q - 0.5) * C.full / k.run, C.bank, 0.05);
    k.x = 0; k.y = 0; h.x = -14; h.y = -foot; k.q = 0.5; k.tr.length = 0; ev.length = 0; const w1 = foe(g, 'skeleton', 20, 3), wy = w1.y; step(g, 40, ev, 1);
    r.shove = [lost(w1) > 0 && lost(w1) < 30, Math.abs(w1.y - wy) > 3, w1.slowT > 0, ev.includes('smanbump'), g.smanNudge > 0].join(':'); w1.dead = true;
    ev.length = 0; const z1 = shot(g, k.x + 40, k.y - foot, -90), hp0 = h.hp; step(g, 40, ev); r.shot = [z1.dead, g.smanShots, g.bankShots, h.hp === hp0, ev.includes('smanbury')].join(':');
    const q1 = k.q, z2 = { kind: 'snowball', by: 'yeti', from: 0, x: k.x + 30, y: k.y - foot, vx: -80, vy: 0, r: 6, dmg: 20, crush: 10, t: 0, life: 4, hit: [] }; g.hazards.push(z2); step(g, 30, ev); r.yeti = [z2.dead, near(k.q - q1, C.yeti, 1e-9), h.hp === hp0].join(':');
    k.q = 0.999; k.x = h.x + 12; k.y = h.y + foot; ev.length = 0; step(g, 3, ev, 1); r.full = [k.st, g.smanBig, ev.includes('smanup')].join(':'); step(g, Math.round(C.up * 60) + 1, ev); r.man = [k.st, ev.includes('smanstand')].join(':');
    const g2 = up(0.3), k2 = g2.sman, e2 = []; r.small = [k2.st, g2.smanBig, g2.smanUp].join(':'); step(g2, 55);
    const sk = foe(g2, 'skeleton', -20, 40), sh = foe(g2, 'shaman', 50, 0), hp = sh.hp; sh.state = 'cast'; sh.stateT = 2; step(g2, 70, e2);
    r.aim = [e2.includes('smanthrow'), e2.includes('smanhit'), lost(sh) > 0, lost(sk), g2.smanSpoilt, k2.face].join(':'); sh.dead = true; g2.hazards.length = 0;
    const s0 = g2.smanThrows; k2.stT = 1; step(g2, 300); r.pace = g2.smanThrows - s0; r.near = lost(sk) > 0;
    sk.boss = true; sk.hp = 1e4; k2.cd = 9; k2.wind = 0; g2.smanBalls.length = 0; smanStrike(g2, sk, 100, 1, 0, 0); r.boss = near(lost(sk) / (100 * enemyHpMul(g2)), C.boss, 0.1); sk.dead = true;
    k2.stT = C.dur[0] + (C.dur[1] - C.dur[0]) * 0.3 - 0.01; e2.length = 0; step(g2, 2, e2); r.bye = [k2.st, e2.includes('smanbye'), g2.pickups.length && g2.pickups[g2.pickups.length - 1].v].join(':'); step(g2, 60); r.gone = g2.sman === null;
    const g3 = up(1), k3 = g3.sman; step(g3, 60); g3.spring = { n: 1, x: k3.x, y: k3.y, t: 5, seed: 0.5, meltAt: 0, in: false, healAt: 0, left: 45 }; const t0 = k3.stT; step(g3, 60); r.thaw = near(k3.stT - t0, C.thaw, 0.1);
    const g4 = up(0.1), e4 = []; r.tiny = g4.sman.st; g4.sman.idle = C.life; step(g4, 1, e4); r.lost = [g4.sman.st, e4.includes('smanlost'), g4.smanLost].join(':'); step(g4, 60); r.lost2 = g4.sman === null;
    const g5 = mk('pass'); g5.finale = true; g5.smanT = g5.t; step(g5, 2); r.finale = g5.sman; r.forest = mk('forest').smanT;
    const g6 = up(1); step(g6, 120); const L = loadRun(saveRun(g6)); r.save = L ? [L.sman.st, L.sman.q, L.smanBig].join(':') : 'none';
    const sz = (n, f) => S.renderer.sprite(n, f).width + 'x' + S.renderer.sprite(n, f).height; r.pic = [sz('snowmanS', 0), sz('snowmanM', 2), sz('snowmanL', 3)].join();
    return r;
  });
  check('Снеговик: ком катится перед героем, растёт, гасит выстрелы и липнет к кому йети; оставленный встаёт снеговиком, и тот кидает снежки сперва в колдунов',
    JSON.stringify(smanCk) === '{"first":75,"up":"true:true:ball:0","roll":"true:true:true:true:true:true","turn":"true:true:true","off":"false:true","bank":true,"shove":"true:true:true:true:true","shot":"true:1:0:true:true","yeti":"true:true:true","full":"up:1:true","man":"man:true","small":"up:0:1","aim":"true:true:true:0:1:1","pace":5,"near":true,"boss":true,"bye":"gone:true:6","gone":true,"thaw":true,"tiny":"ball","lost":"lost:true:1","lost2":true,"finale":null,"forest":1000000000,"save":"man:1:1","pic":"34x38,44x52,58x68"}', JSON.stringify(smanCk));
  // Бархан (Поющие пески, C306): from 1:15 a crescent dune heaves up, its middle 50–64 from the hero, never together with a
  // funnel. The hero on its crest brings a piece down: the sand strikes the walker in its lane (and the one behind the crest),
  // sweeps him to the middle and buries him for 1 s (an elite half as long, a guardian not at all and for 0.3 of it); not the
  // one aside, nor a bat; a crystal rides along. In the hollow walkers wade at 0.35. The whole crest down, the dune sings:
  // with six foes buried a chest, else a coin; whoever is within 80 stands for 1.8 s. In the air nothing gives way. After
  // 36 s it is blown away. None in the finale nor in the forest; a saved run keeps it
  const bkhCk = await game(() => {
    const S = window.__sr, C = S.CONFIG.barkhan, foot = S.CONFIG.bog.foot, r = {}, near = (a, b, e) => Math.abs(a - b) < e;
    const mk = map => { const g = createGame(6, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'bkhT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.stats.regen = 0; g.stats.magnet = 0; g.xpNext = 1e9; g.props.length = 0; g.hero.hp = g.hero.maxHp = 1e4; return g; };
    const step = (g, n, ev, x = 0, y = 0) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x, y }); if (ev) ev.push(...g.events); } };
    const foe = (g, t, x, y, still = true) => { const e = S.spawnEnemy(g, t, x, y); e.riseT = 0; e.dmg = 0; if (still) e.speed = 0; e.hp = e.maxHp = 1e4; e.wob = 0; e.y = y - e.r * 0.6; return e; }, lost = e => Math.round(1e4 - e.hp);
    const up = () => { const g = mk('dunes'); g.bkhT = g.t; step(g, 1); const k = g.bkh; k.o = 0; k.a = Math.PI / 2; k.x = 0; k.y = 0; g.hero.x = 0; g.hero.y = -90; step(g, Math.ceil(C.rise * 60) + 1); return g; };
    const at = (g, i) => { const a = bkhAng(g.bkh, i); g.hero.x = g.bkh.x + Math.cos(a) * C.r; g.hero.y = g.bkh.y + Math.sin(a) * C.r - foot; };
    const g0 = mk('dunes'), e0 = []; r.first = g0.bkhT; g0.bkhT = g0.t; g0.funnelT = g0.t + 0.5; step(g0, 1, e0); const d0 = Math.hypot(g0.bkh.x - g0.hero.x, g0.bkh.y - g0.hero.y - foot);
    step(g0, 60); r.up = [e0.includes('bkhup'), d0 >= C.dist[0] - 0.1 && d0 <= C.dist[1] + 0.1, g0.bkh.st, g0.funnel === null].join(':');
    const g1 = mk('dunes'); g1.funnelT = g1.t; step(g1, 1); g1.bkhT = g1.t; step(g1, 30); r.wait = [!!g1.funnel, g1.bkh === null].join(':');
    const g = up(), h = g.hero, k = g.bkh, ev = [];
    r.seg = [[0, -36], [0, -20], [0, 36], [-36, 0], [36, 0]].map(([x, y]) => bkhSeg(k, x, y)).join();
    const a = foe(g, 'skeleton', 0, -20), side = foe(g, 'skeleton', 26, 4), bat = foe(g, 'bat', 0, -18), back = foe(g, 'skeleton', 3, -46), gem = { x: 0, y: -25, v: 1, t: 0 }; g.gems.push(gem);
    h.x = 0; h.y = -36 - foot; step(g, 1, ev); r.slide = [k.down.length, ev.includes('bkhslide0'), k.pour.length].join(':');
    h.y = -90; step(g, 30, ev); const M = enemyHpMul(g);
    r.hit = [near(lost(a), C.dmg * M, 2), near(lost(back), C.dmg * M, 2), lost(side), lost(bat), Math.round(a.y + a.r * 0.6 + 20), a.dazeT > 0.5 && a.dazeT <= C.bury, a.bkhT > g.t, ev.includes('bkhhit'), k.got, g.bkhGot].join(':');
    step(g, 20); r.gem = Math.round(Math.hypot(gem.x, gem.y)); r.done = k.pour.length;
    for (const e of [a, side, bat, back]) e.dead = true; step(g, 1);
    const w1 = foe(g, 'skeleton', 0, 10, false), w2 = foe(g, 'skeleton', 0, 60, false); w1.speed = w2.speed = 20; const y1 = w1.y, y2 = w2.y; step(g, 30); r.wade = near((w1.y - y1) / (w2.y - y2), C.slow, 0.06); w1.dead = w2.dead = true;
    const el = foe(g, 'skeleton', -30, -10), bs = foe(g, 'skeleton', 28, -14); el.elite = true; bs.boss = true;
    for (const e of [el, bs]) { const q = Math.atan2(e.y + e.r * 0.6, e.x); for (let i = 0; i < C.n; i++) { let d = Math.abs(bkhAng(k, i) - q) % (Math.PI * 2); d = Math.min(d, Math.PI * 2 - d); if (d < 0.19 && !k.down.includes(i)) { at(g, i); step(g, 1); h.x = 0; h.y = -90; } } }
    step(g, 12); r.big = [el.dazeT > 0 && el.dazeT <= C.bury / 2, near(lost(bs), C.dmg * C.boss * M, 2), !(bs.dazeT > 0)].join(':'); el.dead = bs.dead = true;
    const far1 = foe(g, 'skeleton', 0, 70), far2 = foe(g, 'skeleton', 0, 95), e2 = []; k.got = 0; for (let i = 0; i < C.n; i++) { at(g, i); step(g, 1, e2); } h.x = 0; h.y = -90; step(g, 60, e2); const dz = far1.dazeT; r.wait2 = g.pickups.length + ':' + g.bkh.prize; step(g, 48);
    r.sing = [k.st, e2.includes('bkhsing'), e2.includes('bkhsong'), g.pickups.map(p => p.kind + p.v).join(), near(lost(far1), C.boom * M, 2), dz > 1, lost(far2), g.bkhWhole, g.bkhRich].join(':');
    step(g, 60); r.gone = g.bkh === null;
    const g2 = up(), e3 = []; g2.bkh.got = C.need; for (let i = 0; i < C.n; i++) { at(g2, i); step(g2, 1, e3); } g2.hero.x = 0; g2.hero.y = -90; step(g2, 110, e3); r.song = [e3.includes('bkhsong'), g2.pickups.map(p => p.kind).join(), g2.bkhRich, e3.filter(v => /^bkhslide/.test(v)).join('').replace(/bkhslide/g, '')].join(':');
    const g3 = up(), e4 = []; g3.hero.fly = { v: 0, mortar: true, t: 0, end: g3.t + 9 }; const s3 = bkhSeg(g3.bkh, 0, -36); g3.hero.x = 0; g3.hero.y = -36 - foot; r.air = s3 >= 0; try { bkhSystem(g3, 1 / 60); } catch (e) { r.air = e.message; } r.air = [r.air, g3.bkh.down.length].join(':'); g3.hero.fly = null; g3.hero.y = -90;
    g3.bkh.t = C.rise + C.life - 0.01; step(g3, 2, e4); r.blown = [g3.bkh.st, e4.includes('bkhgone'), g3.bkhLost, g3.pickups.length].join(':');
    const g5 = mk('dunes'); g5.finale = true; g5.bkhT = g5.t; step(g5, 2); r.finale = g5.bkh; r.forest = mk('forest').bkhT;
    const g6 = up(); at(g6, 3); step(g6, 5); const L = loadRun(saveRun(g6)); r.save = L ? [L.bkh.st, L.bkh.down.join(), L.bkh.pour.length, L.bkhCuts].join(':') : 'none';
    const sz = (n, f) => S.renderer.sprite(n, f).width + 'x' + S.renderer.sprite(n, f).height; r.pic = [sz('barkhan', 0), sz('barkhan', 5), sz('barkhanIcon', 0)].join();
    return r;
  });
  check('Бархан: герой бежит по гребню, песок сползает, бьёт и засыпает пеших врагов; весь гребень внизу — дюна поёт, за шестерых засыпанных сундук',
    JSON.stringify(bkhCk) === '{"first":75,"up":"true:true:up:true","wait":"true:true","seg":"5,-1,-1,0,9","slide":"1:true:1","hit":"true:true:0:0:12:true:true:true:2:2","gem":6,"done":0,"wade":true,"big":"true:true:true","wait2":"0:coin","sing":"gone:true:false:coin4:true:true:0:1:0","gone":true,"song":"true:chest:1:0011223344","air":"true:0","blown":"gone:true:1:0","finale":null,"forest":1000000000,"save":"up:3:1:1","pic":"180x180,180x180,26x22"}', JSON.stringify(bkhCk));
  // Драконье яйцо (Пепельная пустошь, C288): from 0:45 an egg lies in its nest 42–60 from the hero. He steps on it and carries
  // it: it warms by 1 a second, by 5 with a fire near or an open pool of lava, by 9 with three (two count), and a burn at his feet is half as hard and
  // gives it 6. Each quarter it cracks; at 60 it leaps out and 0.9 s later bursts: a foe 30 off is thrown back, one 70 off is
  // not touched. The little dragon breathes where most foes stand (two east of it, not the one west), a guardian takes a
  // quarter, and drinks up a fire at the hero's feet; after 40 s it is off and drops 12 gold. An egg left lying is gone after
  // 40 s. None in the finale nor in the forest
  const drkT = await game(() => {
    const S = window.__sr, C = S.CONFIG.drake, foot = S.CONFIG.bog.foot, r = {}, near = (a, b, e) => Math.abs(a - b) < e;
    const mk = map => { const g = createGame(6, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'drakeT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.stats.regen = 0; g.xpNext = 1e9; g.props.length = 0; return g; };
    const step = (g, n, ev) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (ev) ev.push(...g.events); } };
    const foe = (g, t, x, y) => { const e = S.spawnEnemy(g, t, x, y); e.riseT = 0; e.dmg = 0; e.speed = 0; e.hp = e.maxHp = 1e4; e.wob = 0; return e; }, lost = e => 1e4 - e.hp;
    const fire = (g, dx, dy, dmg) => { const z = { kind: 'ember', x: g.hero.x + dx, y: g.hero.y + dy, vx: 0, vy: 0, r: 8, dmg: dmg || 0, t: 1, life: 1e9, seed: 0.4 }; g.hazards.push(z); return z; };
    const g = mk('ash'), h = g.hero, ev = [];
    r.first = g.drakeT; g.drakeT = g.t; step(g, 1, ev);
    const k = g.drake, d0 = Math.hypot(k.x - h.x, (k.y - h.y - foot) / 0.8);
    r.up = [ev.includes('drakeup'), d0 >= C.dist[0] - 0.5 && d0 <= C.dist[1] + 0.5, k.st].join(':');
    step(g, 60); r.lies = k.st; while (lavaPools(g, k.x, k.y, 100).length) k.x += 40; h.x = k.x; h.y = k.y - foot; step(g, 1, ev); r.held = [k.st, ev.includes('draketake'), g.drakeTaken].join(':');
    let lv = null; for (let d = 100; !lv; d += 60) { const L = lavaPools(g, k.x + d, k.y, 60); if (L.length === 1 && lavaPools(g, L[0][0] + 14, L[0][1], 90).length === 1) lv = L[0]; }
    const warm = () => { const a = k.heat; step(g, 60, ev); return +(k.heat - a).toFixed(2); };
    r.alone = warm(); h.x = lv[0] + 14; h.y = lv[1] - foot; r.lava = warm(); h.x = k.x; h.y = k.y - foot; fire(g, 60, 0); r.far = warm(); fire(g, 28, 0); r.one = warm(); fire(g, -28, 0); fire(g, 0, 28); r.three = warm(); r.crack = [k.part, ev.includes('drakecrack')].join(':');
    g.hazards.length = 0; h.hp = 50; h.iframes = 0; const h0 = k.heat; fire(g, 0, 0, 6); step(g, 2); r.burn = [+(50 - h.hp).toFixed(2), near(k.heat - h0, 6 + 2 * 5 / 60, 0.1), g.drakeGulps].join(':'); g.hazards.length = 0;
    k.heat = C.need - 0.01; step(g, 1, ev); r.wake = [k.st, ev.includes('drakewake')].join(':');
    const n1 = foe(g, 'skeleton', k.x + 30, k.y - 6), f1 = foe(g, 'skeleton', k.x - 70, k.y - 6), x1 = n1.x; step(g, Math.round(C.hatch * 60) + 1, ev);
    r.burst = [near(lost(n1), 24, 4), lost(f1), n1.x > x1, ev.includes('drakehatch'), g.drakeHatched, k.st].join(':'); step(g, 6); r.burnt = n1.burnT > 0;
    n1.dead = f1.dead = true; const e1 = foe(g, 'skeleton', h.x + 60, h.y), e2 = foe(g, 'skeleton', h.x + 64, h.y + 14), w1 = foe(g, 'skeleton', h.x - 60, h.y), bo = foe(g, 'troll', h.x + 66, h.y - 10); bo.boss = true;
    ev.length = 0; k.cd = 0; k.blow = 0; const fz = fire(g, 10, 0); step(g, 60, ev); r.fire = [ev.includes('drakefire'), lost(e1) >= 20, lost(e2) >= 20, lost(w1), lost(bo) > 0 && lost(bo) < lost(e1) * 0.6, k.face].join(':'); r.sip = [!!fz.dead, g.drakeSips, ev.includes('drakesip')].join(':');
    for (const e of g.enemies) e.dead = true; ev.length = 0; k.blow = 0; k.stT = C.dur; step(g, 1, ev); r.bye = [k.st, ev.includes('drakebye')].join(':'); step(g, Math.round(C.fade * 60) + 1); r.gold = g.gold; r.gone = g.drake === null;
    const g2 = mk('ash'), e2v = []; g2.drakeT = g2.t; step(g2, 1); g2.hero.x += 300; g2.drake.t = C.life - 0.05; step(g2, 5, e2v); r.cold = [g2.drake.st, e2v.includes('drakecold'), g2.drakeLost].join(':'); step(g2, Math.round(C.fade * 60) + 1); r.cold2 = g2.drake === null;
    const g3 = mk('ash'); g3.finale = true; g3.drakeT = g3.t; step(g3, 2); r.finale = g3.drake; r.forest = mk('forest').drakeT;
    const sz = (n, f) => S.renderer.sprite(n, f).width + 'x' + S.renderer.sprite(n, f).height; r.pic = [sz('dregg', 0), sz('dregg', 3), sz('dreggNest', 1), sz('drakeling', 5)].join();
    return r;
  });
  check('Драконье яйцо: греется у огня и берёт на себя половину ожога; вылупившийся дракончик дышит туда, где врагов больше, и пьёт огонь с земли',
    JSON.stringify(drkT) === '{"first":45,"up":"true:true:egg","lies":"egg","held":"held:true:1","alone":1,"lava":5,"far":1,"one":5,"three":9,"crack":"1:true","burn":"3:true:1","wake":"hatch:true","burst":"true:0:true:true:1:fly","burnt":true,"fire":"true:true:true:0:true:1","sip":"true:1:true","bye":"gone:true","gold":12,"gone":true,"cold":"lost:true:1","cold2":true,"finale":null,"forest":1000000000,"pic":"18x22,18x22,38x18,44x38"}', JSON.stringify(drkT));
  // Самовар (Закатная нива, C284): from 1:50 the mowers' samovar stands in the rye 34–48 from the hero, five pine cones 24–46
  // round it. He runs over one: it flies by itself half a second into the pipe; the fifth sets it whistling for 0.9 s, then
  // four jets of steam go round it for 8 s, 76 long: a skeleton 40 off is scalded and pushed out, one 90 off is not, a
  // guardian takes a fifth of the blow, the hero standing in it nothing; a shot in a jet is blown away, one between two is not. Then the tea: he comes up, mends 35 and runs a
  // fifth faster for 8 s; a cup nobody drank is gone after 12 s. Not fed for 45 s it goes cold. None in the finale nor in the forest
  const samT = await game(() => {
    const S = window.__sr, C = S.CONFIG.samovar, foot = S.CONFIG.bog.foot, r = {};
    const mk = map => { const g = createGame(6, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'samT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.stats.regen = 0; g.xpNext = 1e9; g.props.length = 0; return g; };
    const step = (g, n, ev, v) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, v || { x: 0, y: 0 }); if (ev) ev.push(...g.events); } };
    const foe = (g, t, x, y) => { const e = S.spawnEnemy(g, t, x, y - S.ENEMIES[t].r * 0.6); e.riseT = 0; e.dmg = 0; e.speed = 0; e.hp = e.maxHp = 1e4; e.wob = 0; return e; };
    const g = mk('field'), h = g.hero, ev = [];
    r.first = g.samT; g.samT = g.t; step(g, 1, ev);
    const k = g.samovar, d0 = Math.hypot(k.x - h.x, (k.y - h.y - foot) / 0.8), rd = k.cones.map(c => Math.hypot(c.x - k.x, (c.y - k.y) / C.squash));
    r.up = [ev.includes('samup'), d0 >= C.dist[0] - 0.5 && d0 <= C.dist[1] + 0.5, k.cones.length, rd.every(d => d >= C.ring[0] - 0.5 && d <= C.ring[1] + 0.5)].join(':');
    h.x = k.x + 200; h.y = k.y; step(g, 40); r.idle = k.fed;
    const walk = c => { h.x = c.x; h.y = c.y - foot; step(g, 1, ev); h.x = k.x + 200; };
    ev.length = 0; walk(k.cones[0]); r.air = [k.cones[0].ft >= 0, k.fed, ev.includes('samcone')].join(':'); step(g, 32, ev); r.fed = [k.fed, ev.includes('samfuel'), k.st].join(':');
    for (const c of k.cones.slice(1)) walk(c); step(g, 32, ev); r.whistle = [k.fed, k.st, ev.includes('samwhistle')].join(':');
    const near = foe(g, 'skeleton', k.x + 40, k.y), far = foe(g, 'skeleton', k.x - 90, k.y), bo = foe(g, 'troll', k.x - 36, k.y); bo.boss = true;
    step(g, Math.round(C.whistle * 60), ev); r.boil = k.st + ':' + ev.includes('samboil');
    const shot = b => { const z = { x: k.x + Math.cos(k.a + b) * 50, y: k.y + Math.sin(k.a + b) * 50 * C.squash - foot, vx: 0.01, vy: 0, r: 3, dmg: 5, life: 3, t: 0 }; g.hazards.push(z); return z; }, z1 = shot(0), z2 = shot(Math.PI / 4); step(g, 1, ev); r.shot = [!!z1.dead, !z2.dead, g.samShots, ev.includes('blowoff')].join(':'); z2.dead = true; h.x = k.x + 20; h.y = k.y - foot; h.hp = 40; h.iframes = 0;
    const lost = e => 1e4 - e.hp, x0 = near.x, m = [0, 0]; step(g, 120, ev); m[0] = lost(near); m[1] = lost(bo);
    r.hit = [m[0] >= 18, near.x > x0 + 4, lost(far), m[1] > 0 && m[1] < m[0] * 0.6, h.hp, g.samHits].join(':');
    for (const e of g.enemies) e.dead = true; h.x = k.x + 100; step(g, Math.round(C.boil * 60) - 118, ev); r.tea = [k.st, ev.includes('samtea'), g.samBoils].join(':');
    const run = () => { const a = h.x; step(g, 30, null, { x: 1, y: 0 }); return h.x - a; }; const slow = run();
    ev.length = 0; h.x = k.x; h.y = k.y - foot; step(g, 1, ev); r.cup = [Math.round(h.hp), k.st, ev.includes('samcup'), g.samTeas, g.briskT > 7.9].join(':'); r.fast = +(run() / slow).toFixed(2);
    step(g, 60 * 8); r.after = +(run() / slow).toFixed(2); r.gone = g.samovar === null;
    const g2 = mk('field'), e2 = []; g2.samT = g2.t; step(g2, 1); g2.hero.x += 300; g2.samovar.t = C.life - 0.05; step(g2, 5, e2); r.cold = [g2.samovar.st, e2.includes('samcold'), g2.samCold].join(':'); step(g2, 62); r.coldGone = g2.samovar === null;
    const g4 = mk('field'); g4.samT = g4.t; step(g4, 1); g4.hero.x += 300; Object.assign(g4.samovar, { st: 'tea', stT: C.tea - 0.05 }); e2.length = 0; step(g4, 5, e2); r.cool = g4.samovar.st + ':' + e2.includes('samcool') + ':' + g4.samTeas;
    const g3 = mk('field'); g3.finale = true; g3.samT = g3.t; step(g3, 2); r.finale = g3.samovar; r.forest = mk('forest').samT;
    r.pic = [0, 1, 2, 3].map(f => S.renderer.sprite('samovar', f).width + 'x' + S.renderer.sprite('samovar', f).height).join();
    return r;
  });
  check('Самовар: пять шишек вокруг него сами летят в трубу, с пятой он свистит и 8 с хлещет паром по кругу (скелета за 40 ошпарит и оттолкнёт, за 90 нет, стражу впятеро меньше, герою ничего), сбивает выстрелы; чай лечит на 35 и на 8 с ускоряет шаг; остывает через 45 с',
    samT.first === 110 && samT.up === 'true:true:5:true' && samT.idle === 0 && samT.air === 'true:0:true' && samT.fed === '1:true:cold' && samT.whistle === '5:whistle:true' && samT.boil === 'boil:true'
      && samT.hit === 'true:true:0:true:40:2' && samT.tea === 'tea:true:1' && samT.shot === 'true:true:1:true' && samT.cup === '75:gone:true:1:true' && samT.fast === 1.2 && samT.after === 1 && samT.gone && samT.cold === 'gone:true:1' && samT.coldGone
      && samT.cool === 'gone:true:0' && samT.finale === null && samT.forest === 1e9 && samT.pic === '46x58,46x58,46x58,46x58', JSON.stringify(samT));
  // Росянка (Туманная топь, C278): from 2:20 a sundew unfolds on firm ground near the hero, and each 0.9 s takes the nearest
  // within reach: first the skeleton beside it, then the gnat further out (each counts as felled, no crystal falls); a wraith
  // and a guardian it leaves; an elite loses an eighth of its health; the hero, nearest, is ringed for 0.45 s and stung, but
  // with a slime nearer it takes the slime. The twelfth makes it bloom: 12 crystals worth twice what it ate fly to the hero,
  // and he mends 25. Unfed it withers. None in the finale nor in the forest
  const dewT = await game(() => {
    const S = window.__sr, C = S.CONFIG.sundew, r = {};
    const mk = map => { const g = createGame(6, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'sundewT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9; return g; };
    const step = (g, n, ev) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (ev) ev.push(...g.events); } };
    const foe = (g, t, x, y) => { const e = S.spawnEnemy(g, t, x, y - S.ENEMIES[t].r * 0.6); e.riseT = 0; e.dmg = 0; e.speed = 0; e.hp = e.maxHp = 1000; e.wob = 0; return e; };
    const g = mk('marsh'), h = g.hero, ev = [], t0 = g.t;
    r.first = g.sundewT; g.sundewT = g.t; step(g, 1, ev); r.up = ev.includes('dewup');
    const k = g.sundew, d0 = Math.hypot(k.x - h.x, (k.y - h.y - S.CONFIG.bog.foot) / 0.9); r.dist = d0 >= C.dist[0] - 0.5 && d0 <= C.dist[1] + 0.5;
    k.x = h.x + 90; k.y = h.y;
    const sk = foe(g, 'skeleton', k.x + 8, k.y), gn = foe(g, 'gnat', k.x, k.y - 14), gh = foe(g, 'wraith', k.x - 4, k.y), bo = foe(g, 'troll', k.x + 4, k.y); bo.boss = true;
    const at = [[sk, 8, 0], [gn, 0, -14], [gh, -4, 0], [bo, 4, 0]], hold = n => { for (let i = 0; i < n; i++) { for (const [e, x, y] of at) if (!e.dead) { e.x = k.x + x; e.y = k.y + y - e.r * 0.6; } step(g, 1, ev); } };
    const k0 = g.kills; hold(Math.round((C.rise + C.gap) * 60) + 3);
    r.one = [sk.dead, gn.dead, g.kills - k0, k.ate, g.gems.length].join(':');
    hold(Math.round(C.gap * 60) + 2); r.two = [gn.dead, k.ate, g.dewEaten].join(':');
    hold(60); r.left = !gh.dead && gh.hp === 1000 && !bo.dead && bo.hp === 1000 && k.ate === 2;
    const el = foe(g, 'skeleton', k.x + 9, k.y); makeElite(g, el, 'swift'); el.speed = 0; const e0 = el.hp = el.maxHp; at.push([el, 9, 0]);
    hold(24); r.bite = +((e0 - el.hp) / e0).toFixed(2); r.ate = k.ate; el.dead = true;
    k.cd = C.gap; k.x = h.x + 20; k.y = h.y; h.hp = 100; h.maxHp = Math.max(h.maxHp, 150); h.iframes = 0; for (const [e] of at) e.dead = true;
    const near = foe(g, 'mudling', k.x + 6, k.y); step(g, 60, ev); r.shield = near.dead && h.hp === 100 && k.ate === 4;
    ev.length = 0; k.cd = C.wind; step(g, 20, ev); r.lean = k.prey + ':' + h.hp; step(g, 12, ev); r.stung = h.hp < 100 && h.hp >= 100 - C.hurt && g.dewHits === 1 && ev.includes('dewbite') && k.ate === 4 && g.hurtBy.sundew > 0;
    k.x = h.x + 90; k.y = h.y; k.ate = C.need - 1; k.xp = 30; k.cd = C.wind; h.hp = 50; g.gems.length = 0; const xp0 = g.xp;
    foe(g, 'mudling', k.x + 6, k.y); step(g, 32, ev); r.fed = k.end + ':' + ev.includes('dewfed') + ':' + g.gems.length;
    step(g, Math.round(C.swell * 60) + 1, ev); r.gems = g.gems.length + ':' + g.gems.every(q => q.mag); r.worth = +(g.gems.reduce((a, q) => a + q.v, 0) / k.xp).toFixed(2); r.ev = ev.includes('dewbloom') && g.dewBlooms === 1; r.heal = Math.round(h.hp - 50);
    step(g, Math.round(C.bloom * 60), ev); r.gone = g.sundew === null; r.home = g.xp > xp0 && g.gems.length === 0; r.next = Math.round(g.sundewT - t0);
    const g2 = mk('marsh'), e2 = []; g2.sundewT = g2.t; step(g2, 1); g2.sundew.x += 200; g2.sundew.t = C.life - 0.1; step(g2, 9, e2); r.dry = g2.sundew.end + ':' + e2.includes('dewgone') + ':' + g2.dewWithers + ':' + g2.gems.length; step(g2, Math.round(C.wither * 60) + 2); r.dryGone = g2.sundew === null;
    const g3 = mk('marsh'); g3.finale = true; g3.sundewT = g3.t; step(g3, 2); r.finale = g3.sundew;
    r.forest = mk('forest').sundewT; r.pic = ['sundew', 'sundewBase', 'sundewHead'].map(n => S.renderer.sprite(n, 0).width).join();
    return r;
  });
  check('Росянка: раскрывается у героя, глотает ближайшего (и мошку), духа и стража не трогает, элиту кусает, героя жалит, если он ближе всех; сытая цветёт и отдаёт вдвое, голодная вянет',
    dewT.first === 140 && dewT.up && dewT.dist && dewT.one === 'true:false:1:1:0' && dewT.two === 'true:2:2' && dewT.left && dewT.bite >= 0.1 && dewT.bite <= 0.14 && dewT.ate === 3 && dewT.shield
      && dewT.lean === '-1:100' && dewT.stung && dewT.fed === 'bloom:true:0' && dewT.gems === '12:true' && dewT.worth === 2 && dewT.ev && dewT.heal === 25 && dewT.gone && dewT.home && dewT.next === 150
      && dewT.dry === 'wither:true:1:0' && dewT.dryGone && dewT.finale === null && dewT.forest === 1e9 && dewT.pic === '44,46,36', JSON.stringify(dewT));

  // Скирда (Закатная нива, C262): from 2:35 a hay rick stands up near the hero; a skeleton wading through its hay goes at
  // 0.4 of its pace, one beside it and a bat over it at full; the first blow only shakes it and a second within 0.2 s is not
  // counted, the next sets it alight; every foe round it catches fire (a sheafman burns double); a burning tuft flies to a
  // still skeleton further off and sets it alight; after 8 s it falls in. Unlit, the wind takes it after 40 s; a burning foe
  // wading in lights it; none in the finale or the forest
  const rickT = await game(() => {
    const S = window.__sr, C = S.CONFIG.rick, r = {};
    const mk = map => { const g = createGame(6, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'rickT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; g.stats.crit = -1; g.xpNext = 1e9; return g; };
    const step = (g, n, ev) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (ev) ev.push(...g.events); } };
    const foe = (g, t, x, y, hp) => { const e = S.spawnEnemy(g, t, x, y - S.ENEMIES[t].r * 0.6); e.riseT = 0; e.dmg = 0; e.hp = e.maxHp = hp || 1e5; return e; };
    const g = mk('field'), h = g.hero, ev = [];
    r.first = g.rickT;
    const t0 = g.t; g.rickT = g.t; step(g, 1, ev); r.up = ev.includes('rickup');
    const k = g.rick; k.x = h.x + 70; k.y = h.y; step(g, 40);
    const inn = foe(g, 'skeleton', k.x + 4, k.y), out = foe(g, 'skeleton', k.x + 4, k.y - 40), bat = foe(g, 'bat', k.x + 4, k.y + 2), bat2 = foe(g, 'bat', k.x + 4, k.y + 40);
    const p = [inn.x, out.x, bat.x, bat2.x]; step(g, 30);
    r.slow = +((p[0] - inn.x) / (p[1] - out.x)).toFixed(2); r.bat = +((p[2] - bat.x) / (p[3] - bat2.x)).toFixed(2);
    for (const e of [out, bat, bat2]) { e.x = h.x - 300; e.speed = 0; }
    inn.x = k.x + 2; inn.y = k.y - inn.r * 0.6; inn.speed = 0;
    const sh = foe(g, 'sheafman', k.x - 3, k.y + 2), far = foe(g, 'skeleton', k.x + 50, k.y - 20, 30); sh.speed = 0; far.speed = 0;
    S.damageEnemy(g, k, 5, 0, 0, 0); r.hit1 = k.hits + ':' + k.lit; S.damageEnemy(g, k, 5, 0, 0, 0); r.rest = k.hits;
    step(g, 15); g.events.length = 0; S.damageEnemy(g, k, 5, 0, 0, 0); r.lit = k.lit + ':' + g.rickLit; r.litEv = g.events.includes('ricklit');
    const hp0 = [inn.hp, sh.hp]; step(g, 1, ev); r.caught = [inn.burnT.toFixed(1), sh.burnT.toFixed(1), far.burnT > 0].join();
    step(g, 59, ev); r.burnt = +((hp0[1] - sh.hp) / (hp0[0] - inn.hp)).toFixed(2); r.far = far.burnT > 0 || far.dead; r.flung = g.rickEmbers > 0; r.set = k.set;
    step(g, 60 * C.burn, ev); r.out = ev.includes('rickout') && k.end === 'out'; r.kills = g.rickKills;
    step(g, 60 * C.fade + 2); r.gone = g.rick === null; r.next = Math.round(g.rickT - t0);
    const g2 = mk('field'); g2.rickT = g2.t; const ev2 = []; step(g2, 60 * (C.life + 0.2), ev2); r.wind = ev2.includes('rickgone') && g2.rickGone === 1 && g2.rickLit === 0;
    const g4 = mk('field'); g4.rickT = g4.t; step(g4, 40); const k4 = g4.rick, fire = foe(g4, 'skeleton', k4.x, k4.y); fire.speed = 0; fire.burnT = 2; fire.burnDmg = 1; fire.burnAcc = 0;
    step(g4, 2); r.byFoe = k4.lit + ':' + g4.rickByFoe;
    const g3 = mk('field'); g3.finale = true; g3.rickT = g3.t; step(g3, 2); r.finale = g3.rick;
    r.forest = mk('forest').rickT; r.pic = S.renderer.sprite('rick', 0).width;
    return r;
  });
  check('Скирда: встаёт у героя; в её сене пеший враг идёт медленнее, летучий и враг рядом нет; второй удар поджигает; огонь берёт всех вокруг, снопника вдвое, пучок летит к дальнему; через 8 с оседает; без огня её уносит ветер; горящий враг поджигает её; в финале и в лесу её нет',
    rickT.first === 155 && rickT.up && rickT.slow >= 0.3 && rickT.slow <= 0.5 && rickT.bat > 0.8 && rickT.hit1 === '1:false' && rickT.rest === 1 && rickT.lit === 'true:1' && rickT.litEv
      && rickT.caught === '3.0,3.0,false' && rickT.burnt >= 1.5 && rickT.burnt <= 2.6 && rickT.far && rickT.flung && rickT.set >= 3 && rickT.out && rickT.kills >= 1 && rickT.gone && rickT.next === 150
      && rickT.wind && rickT.byFoe === 'true:1' && rickT.finale === null && rickT.forest === 1e9 && rickT.pic > 30, JSON.stringify(rickT));

  // Сухостой: a dead tree comes out of the mist near the hero in the forest; two blows notch it, the third fells it the way
  // with the most foes under the trunk (never onto the hero): it creaks, falls, strikes those under it (70, they die) and
  // leaves a foe off the line alone; the trunk lies as logs a walker is pushed out of and the hero steps over, then it
  // crumbles. Not felled in time it sinks back into the mist; none in the finale or on the field
  const dwT = await game(() => {
    const S = window.__sr, C = S.CONFIG.deadwood, r = {};
    const mk = map => { const g = createGame(6, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'dwT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; g.stats.crit = -1; g.xpNext = 1e9; return g; };
    const step = (g, n, ev) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (ev) ev.push(...g.events); } };
    const foe = (g, t, x, y, hp) => { const e = S.spawnEnemy(g, t, x, y - S.ENEMIES[t].r * 0.6); e.riseT = 0; e.dmg = 0; e.speed = 0; e.hp = e.maxHp = hp || 1e5; return e; };
    const g = mk('forest'), h = g.hero, ev = [];
    r.first = g.dwT;
    const t0 = g.t; g.dwT = g.t; step(g, 1, ev); r.up = ev.includes('dwup');
    const k = g.dw; k.x = h.x; k.y = h.y + 5 + 30; step(g, 60);
    const line = [12, 22, 32].map(d => foe(g, 'skeleton', k.x + 1, k.y + d, 50)), side = foe(g, 'skeleton', k.x + 30, k.y + 20, 50);
    const near = foe(g, 'skeleton', k.x - 2, k.y - 14, 50);   // between the tree and the hero: the way to it is barred (the hero is there)
    S.damageEnemy(g, k, 5, 0, -1, 0); r.hit1 = k.hits + ':' + k.st; S.damageEnemy(g, k, 5, 0, -1, 0); r.rest = k.hits;
    step(g, 16); S.damageEnemy(g, k, 5, 0, -1, 0); step(g, 16); g.events.length = 0; S.damageEnemy(g, k, 5, 0, -1, 0);
    r.creak = k.st + ':' + g.events.includes('dwcreak') + ':' + g.dwFelled; r.way = Math.round(k.ux * 100) / 100 + ',' + Math.round(k.uy * 100) / 100;
    const hp = h.hp; step(g, Math.ceil(60 * (C.creak + C.drop)) + 3, ev);
    r.fell = k.st + ':' + ev.includes('dwfall') + ':' + line.map(e => e.dead).join() + ':' + side.dead + ':' + Math.round(side.hp) + ':' + near.dead + ':' + g.dwKills + ':' + g.dwBest + ':' + (h.hp === hp);
    const logs = g.mounds.filter(m => m.trunk === k.n); r.logs = logs.length;
    const m = logs[1], w = foe(g, 'skeleton', m.x, m.y, 50); step(g, 1); r.pushed = Math.hypot(w.x - m.x, w.y + w.r * 0.6 - m.y) >= C.lr - 0.01;
    h.x = m.x; h.y = m.y - 5; step(g, 1); r.over = Math.hypot(h.x - m.x, h.y + 5 - m.y) < 0.5;
    step(g, 60 * C.log + 2); r.gone = g.dw === null && !g.mounds.some(q => q.trunk); r.next = Math.round(g.dwT - t0);
    const g2 = mk('forest'); g2.dwT = g2.t; const ev2 = []; step(g2, 60 * (C.life + 0.2), ev2); r.sank = ev2.includes('dwgone') && g2.dwGone === 1 && g2.dwFelled === 0;
    step(g2, 60 * C.fade + 2); r.sankGone = g2.dw === null;
    const g3 = mk('forest'); g3.finale = true; g3.dwT = g3.t; step(g3, 2); r.finale = g3.dw;
    r.field = mk('field').dwT; r.pic = [0, 1, 2, 3, 4].map(f => S.renderer.sprite('deadtree', f).height).join();
    return r;
  });
  check('Сухостой: выходит из тумана у героя; три удара валят его туда, где под стволом больше врагов (не на героя), ствол давит их и не трогает врага в стороне; бревно не пускает врага, а герой перешагивает; потом рассыпается; несрубленное уходит в туман',
    dwT.first === 100 && dwT.up && dwT.hit1 === '1:stand' && dwT.rest === 1 && dwT.creak === 'creak:true:1' && dwT.way === '0,1'
      && dwT.fell === 'log:true:true,true,true:false:50:false:3:3:true' && dwT.logs >= 4 && dwT.pushed && dwT.over && dwT.gone && dwT.next === 100
      && dwT.sank && dwT.sankGone && dwT.finale === null && dwT.field === 1e9 && /^80,80,80,80,80$/.test(dwT.pic), JSON.stringify(dwT));

  // Осечка: a shaman struck while the spell glows in his hand loses it: it bursts at his hand, every foe by it (he too)
  // takes 70% of his full health, and he casts again only after his full `every`; a caster by the burst that is glowing
  // too goes off the next step. One struck before the glow, and an archer drawing his bow, go on as before
  const misfT = await game(() => {
    const S = window.__sr, M = S.CONFIG.misfire, r = {};
    const g = createGame(6, { map: 'forest' }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
    g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; g.stats.crit = -1; g.xpNext = 1e9;
    const h = g.hero, ev = [];
    const step = n => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); } };
    const foe = (t, x, y, hp) => { const e = S.spawnEnemy(g, t, h.x + x, h.y + y); e.riseT = 0; e.dmg = 0; e.hp = e.maxHp = hp; return e; };
    const sh = foe('shaman', 60, 0, 100), sh2 = foe('shaman', 56, 30, 100), idle = foe('shaman', -60, 0, 100), arch = foe('archer', 0, 60, 100);
    const near = foe('skeleton', 40, 0, 1000), far = foe('skeleton', 60, -60, 1000);
    sh.actCd = 0; step(1); r.cast = sh.state;
    sh.x = h.x + 60; sh.y = h.y; near.x = sh.x - 14; near.y = sh.y; sh2.x = sh.x - 5; sh2.y = sh.y + 12; sh2.state = 'cast'; sh2.stateT = 0.5; sh2.actCd = 0;
    idle.state = null; idle.actCd = 5; arch.state = 'cast'; arch.stateT = 0.5;
    const hp = o => Math.round(o.hp), n0 = hp(near), f0 = hp(far), s0 = hp(sh);
    S.damageEnemy(g, sh, 4, 1, 0, 0); r.after = sh.state; r.cd = sh.actCd; r.q = g.mfQ.length; r.n = g.mfN;
    S.damageEnemy(g, idle, 4, 1, 0, 0); S.damageEnemy(g, arch, 4, 1, 0, 0); r.idle = g.mfN; r.arch = arch.state;
    step(1);
    r.near = n0 - hp(near); r.far = f0 - hp(far); r.self = s0 - hp(sh); r.fx = g.fx.some(f => f.type === 'misfire'); r.snd = ev.includes('misfire');
    r.chain = sh2.state; r.q2 = g.mfQ.length; step(1); r.n2 = g.mfN; r.hits = g.mfHits;
    return r;
  });
  check('Осечка: удар по шаману с огоньком в руке взрывает заклятье — ему и соседям по 70% его здоровья, следующий бросок через полный срок; рядом горящий шаман рвётся следом; без огонька и лучник — как прежде',
    misfT.cast === 'cast' && misfT.after === null && misfT.cd === 3.2 && misfT.q === 1 && misfT.n === 1 && misfT.idle === 1 && misfT.arch === 'cast'
      && misfT.near >= 60 && misfT.near <= 80 && misfT.far === 0 && misfT.self >= 64 && misfT.self <= 84 && misfT.fx && misfT.snd
      && misfT.chain === null && misfT.q2 === 1 && misfT.n2 === 2 && misfT.hits >= 3, JSON.stringify(misfT));

  // Грач на огонёк: a rook within 40 of a spell glowing in a shaman's hand flies at it and pecks it: the spell bursts
  // (Осечка). One farther off keeps to the hero; a rook whose glow left the hand first turns back, and rests 1.5 s
  const peckT = await game(() => {
    const S = window.__sr, P = S.ENEMIES.rook.peck, r = {};
    const g = createGame(6, { map: 'field' }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
    g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; g.stats.crit = -1; g.xpNext = 1e9;
    const h = g.hero, ev = [];
    const step = n => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); } };
    const foe = (t, x, y, hp) => { const e = S.spawnEnemy(g, t, h.x + x, h.y + y); e.riseT = 0; e.dmg = 0; e.hp = e.maxHp = hp; return e; };
    const sh = foe('shaman', 60, 0, 100), rook = foe('rook', 40, -24, 1000), far = foe('rook', -70, 40, 1000);
    sh.state = 'cast'; sh.stateT = 0.5; sh.actCd = 9;
    step(1); r.dive = rook.state; r.far = far.state; r.dives = g.rookDives; r.caw = ev.includes('rookdive');
    const s0 = Math.round(sh.hp), k0 = Math.round(rook.hp);
    let n = 0; while (g.rookPecks === 0 && n < 30) { step(1); n++; }
    r.steps = n; r.pecks = g.rookPecks; r.shaman = sh.state; r.mf = g.mfN; r.peckEv = ev.includes('rookpeck'); r.fx = g.fx.some(f => f.type === 'rookpeck');
    step(1); r.shHurt = s0 - Math.round(sh.hp); r.rookHurt = k0 - Math.round(rook.hp); r.back = rook.state; r.rest = Math.round(rook.peckCd * 10) / 10;
    sh.state = 'cast'; sh.stateT = 0.5; rook.x = sh.x - 20; rook.y = sh.y; step(1); r.resting = rook.state;
    rook.peckCd = 0; step(1); r.again = rook.state; sh.state = null; sh.actCd = 9; step(1); r.gaveUp = rook.state; r.pecks2 = g.rookPecks;
    return r;
  });
  check('Грач на огонёк: грач в 40 шагах от огонька в руке шамана кидается на него, клюёт, и заклятье рвётся; дальний летит к герою; огонёк погас раньше — отворачивает; отдыхает 1,5 с',
    peckT.dive === 'peck' && peckT.far === null && peckT.dives === 1 && peckT.caw && peckT.steps > 0 && peckT.steps < 20 && peckT.pecks === 1 && peckT.shaman === null
      && peckT.mf === 1 && peckT.peckEv && peckT.fx && peckT.shHurt >= 64 && peckT.rookHurt > 0 && peckT.back === null && peckT.rest === 1.5
      && peckT.resting === null && peckT.again === 'peck' && peckT.gaveUp === null && peckT.pecks2 === 1, JSON.stringify(peckT));

  // Тонкий лёд: sheets of ice on the pass, never in a bank's cell; the hero and a wolf walk over one, a troll cracks it and
  // it breaks 0.45 s later; every walker in the hole falls in once (held while it swims, 35% of its health gone); the hero
  // wades through open water; a guardian never cracks it; after 9 s it freezes over
  const thinT = await game(() => {
    const S = window.__sr, C = S.CONFIG.thinice, foot = S.CONFIG.bog.foot, r = {};
    S.MAPS.pass.thinice = true;
    const g = createGame(6, { map: 'pass' }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
    g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; g.stats.crit = -1; g.xpNext = 1e9;
    const h = g.hero, ev = [];
    const step = n => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); } };
    let b = null, banks = 0, sheets = 0;
    for (let cx = -6; cx <= 6; cx++) for (let cy = -6; cy <= 6; cy++) {
      const q = S.iceSheet(g, cx, cy); if (!q) continue; sheets++;
      if (S.snowBank(g, cx, cy)) banks++;
      if (!b || Math.hypot(q.x, q.y) < Math.hypot(b.x, b.y)) b = q;
    }
    r.sheets = sheets; r.banks = banks;
    h.x = b.x - b.rx * 0.5; h.y = b.y - foot;
    const foe = (t, x, y, hp) => { const e = S.spawnEnemy(g, t, x, y - S.ENEMIES[t].r * 0.6); e.riseT = 0; e.dmg = 0; e.hp = e.maxHp = hp; e.speed = 0; return e; };
    const wolf = foe('wolf', b.x, b.y + b.ry * 0.3, 100);
    step(10); r.light = g.ice.length; r.wadeOn = h.wade;
    const golem = foe('icegolem', b.x + b.rx * 0.1, b.y - b.ry * 0.2, 1e6); golem.state = null; golem.actCd = 99;
    step(5); r.golem = g.ice.length; golem.dead = true; step(1);
    const troll = foe('troll', b.x + b.rx * 0.3, b.y, 100);
    step(1); r.crack = g.ice.length === 1 && !g.ice[0].open; r.crackEv = ev.includes('icecrack');
    step(Math.ceil(C.crack * 60) + 1); r.open = g.ice[0].open; r.breakEv = ev.includes('icebreak'); r.breaks = g.iceBreaks;
    r.dunks = g.iceDunks; r.swim = Math.round(troll.swimT * 10) / 10; r.lost = 100 - Math.round(troll.hp); r.wolfSwim = wolf.swimT > 0;
    r.fx = g.fx.some(f => f.type === 'icedunk'); r.splash = ev.includes('icedunk');
    troll.speed = 40; const p0 = [troll.x, troll.y]; step(60); r.held = Math.round(Math.hypot(troll.x - p0[0], troll.y - p0[1]));
    step(90); r.again = g.iceDunks; r.wade = h.wade; troll.dead = wolf.dead = true;
    step(Math.ceil(C.open * 60)); r.frozen = g.ice.length; r.wadeAfter = h.wade;
    const f = createGame(6, { map: 'forest' }); r.forest = S.iceAt(f, b.x, b.y); S.MAPS.pass.thinice = false;
    return r;
  });
  check('Тонкий лёд: пятна льда на перевале, не в клетках сугробов; герой и волк проходят, тролль трескает лёд, через 0,45 с он ломается; кто в полынье — проваливается один раз, держится в воде и теряет 35% здоровья; герой бредёт по воде; страж лёд не ломает; через 9 с замерзает',
    thinT.sheets > 10 && thinT.banks === 0 && thinT.light === 0 && !thinT.wadeOn && thinT.golem === 0 && thinT.crack && thinT.crackEv && thinT.open && thinT.breakEv && thinT.breaks === 1
      && thinT.dunks === 2 && thinT.swim === 2.2 && thinT.lost >= 31 && thinT.lost <= 39 && thinT.wolfSwim && thinT.fx && thinT.splash && thinT.held === 0
      && thinT.again === 2 && thinT.wade && thinT.frozen === 0 && !thinT.wadeAfter && thinT.forest === null, JSON.stringify(thinT));
  // Падаль (Поющие пески): a felled troll leaves its carcass (a skeleton nothing); vultures up in the sky near it glide down,
  // two at most (the third keeps to the sky), still out of reach; on the sand one pecks, can be struck and bites nobody,
  // then flies off sated; one felled at its meal is counted; the carcass is gone after 12 s; none in the forest
  const carrT = await game(() => {
    const S = window.__sr, C = S.CONFIG.carrion, r = {};
    const mk = map => { const g = createGame(7, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; g.stats.crit = -1; g.stats.regen = 0; g.xpNext = 1e9; return g; };
    const g = mk('dunes'), h = g.hero, ev = [];
    const step = n => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); } };
    S.killEnemy(g, S.spawnEnemy(g, 'skeleton', h.x - 30, h.y)); r.skel = g.carrion.length;
    S.killEnemy(g, S.spawnEnemy(g, 'troll', h.x + 50, h.y + 20)); r.left = g.carrion.length;
    const c = g.carrion[0], t0 = g.t;
    const young = S.spawnEnemy(g, 'vulture', h.x + 20, h.y - 60); young.hp = young.maxHp = 1e6; young.diveCd = 1e9;   // not yet dived: it hunts the hero
    const vs = [0, 1, 2].map(i => { const v = S.spawnEnemy(g, 'vulture', h.x - 40 + i * 30, h.y - 40); v.hp = v.maxHp = 1e6; v.diveCd = 1e9; v.dives = C.hunt; return v; });
    step(2); r.young = young.state;
    r.glide = vs.filter(v => v.state === 'glide').length; r.sky = vs.filter(v => v.state === 'sky').length; r.cry = ev.includes('carrion');
    r.high = vs.filter(v => v.state === 'glide').every(v => v.under);
    for (let i = 0; i < 240 && !vs.some(v => v.state === 'feed'); i++) step(1);
    const f = vs.find(v => v.state === 'feed');
    r.land = ev.includes('carrionland'); r.near = f ? Math.round(Math.hypot(f.x - c.x, f.y - c.y)) : -1;
    const hp0 = f.hp; S.damageEnemy(g, f, 50, 1, 0, 0); r.hit = f.hp < hp0;
    g.god = false; h.iframes = 0; const hh = h.hp; h.x = f.x; h.y = f.y; step(1); r.bite = +(hh - h.hp).toFixed(2); g.god = true; h.x = 0; h.y = 0;
    for (let i = 0; i < 60 && vs.filter(v => v.state === 'feed').length < 2; i++) step(1);
    r.feed = vs.filter(v => v.state === 'feed').length;
    const f2 = vs.find(v => v !== f && v.state === 'feed'); S.killEnemy(g, f2); r.felled = g.carrionFelled;
    for (let i = 0; i < 400 && f.state === 'feed'; i++) step(1);
    r.ate = +(g.t - t0).toFixed(1); r.rise = f.state === 'rise' && !f.under;
    for (let i = 0; i < 120 && f.state === 'rise'; i++) step(1);
    r.leave = f.state === 'leave' && f.under;
    for (let i = 0; i < 900 && g.carrion.length; i++) step(1);
    r.gone = +(g.t - t0).toFixed(1); r.glides = g.carrionGlides; r.feeds = g.carrionFeeds;
    const g2 = mk('forest'); S.killEnemy(g2, S.spawnEnemy(g2, 'troll', 30, 0)); r.forest = g2.carrion.length;
    return r;
  });
  check('Падаль: убитый тролль остаётся на песке (скелет нет); к нему спускаются два грифа после первого броска (не бросавшийся не спускается), третий в небе; на песке гриф клюёт, его бьёт оружие, он не кусает, потом улетает сытым; падаль исчезает через 12 с; в лесу нет',
    carrT.skel === 0 && carrT.left === 1 && carrT.young === 'sky' && carrT.glide === 2 && carrT.sky === 1 && carrT.cry && carrT.high && carrT.land && carrT.near <= 8
      && carrT.hit && carrT.bite === 0 && carrT.feed === 2 && carrT.felled === 1 && carrT.rise && carrT.leave
      && carrT.gone >= 11.9 && carrT.gone <= 12.2 && carrT.glides >= 2 && carrT.feeds >= 2 && carrT.forest === 0, JSON.stringify(carrT));

  // Огнёвки (Пепельная пустошь): a moth flies at a smouldering patch it sees within 70 (one farther off it leaves: it goes at
  // the hero) and catches fire touching it; alight, it rushes at the hero, setting alight a skeleton on its way and catching
  // another moth, and bursts on him (its bite × hurt; a skeleton by him struck and set alight; no gem); one left alone burns
  // out in 4 s and bursts where it is; one felled alight by the hero bursts and burns him; so many at once; only on the ash
  const mothT = await game(() => {
    const S = window.__sr, M = S.ENEMIES.firemoth.moth, r = {};
    const mk = () => { const g = createGame(7, { map: 'ash' }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; g.stats.crit = -1; g.stats.regen = 0; g.xpNext = 1e9; return g; };
    const ember = (g, x, y) => g.hazards.push({ kind: 'ember', x, y, vx: 0, vy: 0, r: 10, dmg: 0, t: 0, life: 30, seed: 0.5, by: 'beetle' });
    const ev = [];
    const step = (g, n) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); } };
    { // a patch seen: it flies at it and catches; one too far: it comes at the hero
      const g = mk(), h = g.hero;
      ember(g, h.x + 80, h.y - 50);
      const m = S.spawnEnemy(g, 'firemoth', h.x + 80, h.y); m.hp = m.maxHp = 1e5;
      step(g, 20); r.toFire = m.y < h.y - 5 && Math.abs(m.x - (h.x + 80)) < 12;
      for (let i = 0; i < 180 && !(m.litT > 0); i++) step(g, 1);
      r.lit = m.litT > 0 && g.mothLit === 1;
      const g2 = mk(), h2 = g2.hero;
      ember(g2, h2.x + 80, h2.y - 100);
      const m2 = S.spawnEnemy(g2, 'firemoth', h2.x + 80, h2.y); m2.hp = m2.maxHp = 1e5;
      step(g2, 40); r.ignored = m2.x < h2.x + 72 && !(m2.litT > 0) && !(m2.fireR > 0);
    }
    { // alight: through a skeleton and another moth to the hero, and it bursts on him
      const g = mk(), h = g.hero; g.god = false; h.hp = h.maxHp = 1000; h.iframes = 0;
      const a = S.spawnEnemy(g, 'firemoth', h.x + 60, h.y); a.hp = a.maxHp = 1e5; a.litT = M.lit;
      const sk = S.spawnEnemy(g, 'skeleton', h.x + 42, h.y); sk.hp = sk.maxHp = 1e5; sk.speed = 0;
      const b = S.spawnEnemy(g, 'firemoth', h.x + 34, h.y + 1); b.hp = b.maxHp = 1e5; b.speed = 0;
      const sk2 = S.spawnEnemy(g, 'skeleton', h.x - 16, h.y); sk2.hp = sk2.maxHp = 1e5; sk2.speed = 0; sk.dmg = sk2.dmg = 0;
      const gems = g.gems.length, hp0 = h.hp; let bLit = -1;
      for (let i = 0; i < 300 && !a.dead; i++) { step(g, 1); if (bLit < 0 && b.litT > 0) bLit = g.t; }
      step(g, 2);
      r.burst = a.dead && a.burst; r.caught = g.mothCaught; r.chain = bLit > 0;
      r.hurt = +(hp0 - h.hp).toFixed(2); r.want = +(a.dmg * M.hurt).toFixed(2); r.hit = g.mothHits;
      r.struck = sk2.hp < sk2.maxHp; r.alight = sk2.burnT > 0; r.gem = g.gems.length - gems;
      sk.x = sk2.x = h.x + 150; sk.y = sk2.y = h.y + 150; h.x -= 60;   // out of the way of b's fire
      for (let i = 0; i < 400 && !b.dead; i++) step(g, 1);
      r.fuse = +(g.t - bLit).toFixed(2); r.bursts = g.mothBursts;
    }
    { // felled alight next to the hero: it bursts and burns him
      const g = mk(), h = g.hero; g.god = false; h.hp = h.maxHp = 1000; h.iframes = 0;
      const c = S.spawnEnemy(g, 'firemoth', h.x + 14, h.y); c.litT = M.lit; c.speed = 0;
      S.killEnemy(g, c); step(g, 2);
      r.felled = +(1000 - h.hp).toFixed(2);
    }
    { const g3 = mk(); g3.t = 600; g3.spawnAcc = 0; const D = S.ENEMIES.firemoth; const w = D.weight; D.weight = 1e6;
      for (let i = 0; i < 600; i++) S.stepGame(g3, 1 / 60, { x: 0, y: 0 });
      D.weight = w; r.cap = g3.enemies.filter(o => !o.dead && o.type === 'firemoth').length; }
    r.ev = ['mothlit', 'mothfire', 'mothhit'].filter(k => ev.includes(k)).join();
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.roster.includes('firemoth')).map(([id]) => id).join();
    r.spr = ['firemoth', 'firemothLit'].map(n => S.renderer.sprite(n, 0).width + 'x' + S.renderer.sprite(n, 0).height).join();
    return r;
  });
  check('Огнёвки: летит на тлеющее пятно в 70 шагах (дальнее не видит) и загорается; горящая мчится к герою, поджигает скелета и вторую огнёвку по пути и вспыхивает на нём (укус × 3,5; скелет рядом обожжён, без кристалла); оставшись одна, сгорает за 4 с; сбитая рядом обжигает; не больше 12; только в пустоши',
    mothT.toFire && mothT.lit && mothT.ignored && mothT.burst && mothT.caught >= 1 && mothT.chain && Math.abs(mothT.hurt - mothT.want) < 0.05 && mothT.want > 9
      && mothT.hit === 1 && mothT.struck && mothT.alight && mothT.gem === 0 && mothT.fuse >= 3.95 && mothT.fuse <= 4.1 && mothT.bursts === 2 && mothT.felled > 9
      && mothT.cap >= 12 && mothT.cap <= 15 && mothT.ev === 'mothlit,mothfire,mothhit' && mothT.where === 'ash' && mothT.spr === '19x16,19x16', JSON.stringify(mothT));

  // Призрачный караван: comes at 4:30, then every 2:30, on a level lane 30–46 from the hero's feet, from beyond one edge
  // of the view; walks at 15; lets the hero through but holds a skeleton beyond the lane; the hero walking into a camel
  // knocks a bundle off every 0.45 s (a gem, a coin or a potion); weapons don't; past the far edge it fades with the rest
  const caravanT = await game(() => {
    const S = window.__sr, C = S.CONFIG.caravan, foot = S.CONFIG.bog.foot, r = {};
    const mk = () => {
      const g = createGame(8, { map: 'dunes' });
      r.first = g.caravanT;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9; g.hero.maxHp = g.hero.hp = 1e6;
      g.caravanT = g.t;
      return g;
    };
    { // it comes, walks, holds the crowd, lets the hero through
      const g = mk(), h = g.hero, hx = h.x, hy = h.y;
      S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = hx; h.y = hy;
      const v = g.caravan;
      r.came = !!v && v.camels.length === C.n && v.camels.every(c => c.packs === C.packs) && v.total === C.n * C.packs;
      r.lane = +Math.abs(v.y - (hy + foot)).toFixed(1); r.edge = Math.round(Math.abs(v.camels[0].x - hx) - (g.view.w / 2 + C.out));
      r.from = Math.sign(v.camels[0].x - hx) === -v.dir; r.gap = Math.round(Math.abs(v.camels[1].x - v.camels[0].x));
      const x0 = v.camels[0].x;
      for (let i = 0; i < 120; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = hx; h.y = hy; }
      r.walk = +(Math.abs(v.camels[0].x - x0) / 2).toFixed(1);
      // a skeleton beyond the lane, the hero this side: it cannot cross while the camels pass
      while (Math.abs(v.camels[1].x - hx) > 6) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = hx; h.y = hy; }
      const side = Math.sign(v.y - (hy + foot)), sk = S.spawnEnemy(g, 'skeleton', hx, v.y + side * 22 - foot); sk.hp = sk.maxHp = 1e5;
      let crossed = false, minD = 1e9;
      for (let i = 0; i < 90; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = hx; h.y = hy; const d = (sk.y + foot - v.y) * side; minD = Math.min(minD, d); if (d < 0) crossed = true; }
      r.held = !crossed && g.caravanHeld >= 1; r.heldAt = +minD.toFixed(1);
      // the hero walks onto the lane among the camels: nothing pushes him
      const c = v.camels[2]; h.x = c.x; h.y = v.y - foot; const px = h.x, py = h.y;
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      r.through = Math.abs(h.x - px) < 0.01 && Math.abs(h.y - py) < 0.01;
    }
    { // walking into a camel knocks its bundles off; weapons don't
      const g = mk(), h = g.hero; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const v = g.caravan, c = v.camels[1], ev = {}, gems0 = g.gems.length, pick0 = g.pickups.length; let t0 = -1;
      h.x = c.x; h.y = v.y - foot;
      for (let i = 0; i < 140; i++) {
        h.x = c.x; h.y = v.y - foot; g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        for (const e of g.events) ev[e] = (ev[e] || 0) + 1;
        if (ev.caravanpack && t0 < 0) t0 = g.t;
      }
      r.knocked = c.packs; r.packs = ev.caravanpack || 0; r.firstAt = t0 > 0 ? +(t0 - (g.t - 140 / 60)).toFixed(2) : -1;
      r.loot = g.caravanXp > 0 || g.caravanGold > 0 || g.caravanPotions > 0; r.fx = g.fx.some(f => f.type === 'packdrop');
      r.gemVal = Math.max(1, Math.round(S.CONFIG.xpForLevel(g.level) * C.gem));
      const st = c.packs, sk = S.spawnEnemy(g, 'skeleton', c.x, v.y + 16 - foot); sk.hp = sk.maxHp = 1e5; let shots = 0;   // the hero just off the lane, his weapon at a skeleton beyond the camel: nothing falls
      for (let i = 0; i < 90; i++) { h.x = c.x; h.y = v.y - foot - 16; g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); shots += g.events.filter(e => e === 'hit' || e === 'shoot').length; }
      r.weapons = c.packs === st && shots > 0;
      // all of them off: emptied
      for (const o of v.camels) for (let i = 0; i < 400 && o.packs > 0; i++) { h.x = o.x; h.y = v.y - foot; g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (g.events.includes('caravanfull')) r.fullEv = true; }
      r.full = g.caravanFull;
    }
    { // past the far edge it fades with what it still carries
      const g = mk(), h = g.hero; let gone = -1, nulled = -1;
      for (let i = 0; i < 60 * 40; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (g.events.includes('caravangone')) gone = g.t; if (gone > 0 && !g.caravan && nulled < 0) nulled = g.t; }
      r.dur = +gone.toFixed(1); r.fade = +(nulled - gone).toFixed(2); r.lost = g.caravanLost;
      r.durOk = Math.abs(gone - (g.view.w + 2 * C.out + (C.n - 1) * C.gap) / C.speed) < 0.1;
    }
    r.where = Object.entries(S.MAPS).filter(([, m]) => m.caravan).map(([id]) => id).join();
    r.spr = ['camel', 'camelPack'].map(n => S.renderer.sprite(n, 0).height).join();
    return r;
  });
  check('Призрачный караван: приходит в 4:30, по ровной полосе в 30–46 от ног героя, из-за края экрана; идёт 15 в секунду; героя пропускает, а скелета по ту сторону держит; кто идёт сквозь верблюда, сбивает тюк раз в 0,45 с, оружие нет; за дальним краем тает с остатком; только в песках',
    caravanT.first === 270 && caravanT.came && caravanT.lane >= 30 && caravanT.lane <= 46 && caravanT.edge === 0 && caravanT.from && caravanT.gap === 30 && caravanT.walk >= 14.8 && caravanT.walk <= 15.2
      && caravanT.held && caravanT.through && caravanT.knocked === 0 && caravanT.packs === 5 && caravanT.firstAt >= 0.44 && caravanT.firstAt <= 0.48 && caravanT.loot && caravanT.fx && caravanT.weapons
      && caravanT.fullEv && caravanT.full === 1 && caravanT.durOk && caravanT.fade >= 1.15 && caravanT.fade <= 1.25 && caravanT.lost === 20 && caravanT.where === 'dunes' && caravanT.spr === '38,7', JSON.stringify(caravanT));
  // Пленный стрелок: tied at the edge of the screen; standing at his stake for 2 s cuts him free, then he follows at the
  // hero's back and shoots the foes; when his time is up he leaves a purse and goes; left alone he slips away (own states)
  const captT = await game(() => {
    const S = window.__sr, C = S.CONFIG.captive, ev = {};
    const mk = () => {
      const g = createGame(4, { god: true });
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.traderT = g.altarT = 1e9; g.weapons.length = 0; g.captiveT = 0;
      return g;
    };
    const step = (g, n, inp) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; } };
    const g = mk(), h = g.hero;
    step(g, 1);
    const c = g.captive, placed = { state: c.state, dx: Math.abs(c.x - h.x), dy: Math.abs(c.y - h.y) };
    let walk = 0;
    for (; walk < 900 && g.captive.state === 'tied'; walk++) {
      const dx = c.x - h.x, dy = c.y - (h.y + S.CONFIG.bog.foot), d = Math.hypot(dx, dy);
      step(g, 1, d < 3 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d });
    }
    const freeAt = { state: g.captive.state, freed: g.captivesFreed, cutEv: ev.captivecut || 0, freeEv: ev.captivefree || 0 };
    for (let i = 0; i < 6; i++) { const e = S.spawnEnemy(g, 'skeleton', h.x + 60 + i * 9, h.y - 24 + i * 9); e.speed = 0; e.dmg = 0; }
    step(g, 300);
    const fight = { shots: g.allyShots, kills: g.allyKills, dist: Math.round(Math.hypot(g.captive.x - h.x, g.captive.y - h.y)) };
    const gold0 = g.gold;
    step(g, Math.ceil((C.serve - g.captive.t) * 60) + 2);
    const bye = { state: g.captive && g.captive.state, ev: ev.captivebye || 0 };
    step(g, 30);
    bye.gold = g.gold - gold0;
    step(g, 60);
    bye.after = g.captive; bye.next = Math.round(g.captiveT - g.t);
    const g2 = mk();
    step(g2, 1);
    g2.captive.t = C.life - 0.05;
    step(g2, 10);
    const alone = { captive: g2.captive, gone: ev.captivegone || 0, freed: g2.captivesFreed };
    const spr = ['bowman', 'bowmanShoot', 'captiveTied'].map(k => S.renderer.sprite(k, 0).width);
    return { placed, walk, freeAt, fight, bye, alone, spr };
  });
  check('Пленный стрелок: у края экрана, постоять 2 с у столба освобождает, стреляет по врагам рядом с героем, уходит с кошелём; без героя уходит сам',
    captT.placed.state === 'tied' && (captT.placed.dx > 80 || captT.placed.dy > 180) && captT.walk > 100 && captT.walk < 700
      && captT.freeAt.state === 'free' && captT.freeAt.freed === 1 && captT.freeAt.cutEv === 1 && captT.freeAt.freeEv === 1
      && captT.fight.shots >= 4 && captT.fight.kills >= 1 && captT.fight.dist < 25
      && captT.bye.state === 'leave' && captT.bye.gold >= 15 && captT.bye.ev === 1 && captT.bye.after === null && captT.bye.next > 200
      && captT.alone.captive === null && captT.alone.gone === 1 && captT.alone.freed === 0 && captT.spr.every(w => w > 10), JSON.stringify(captT));

  // Болотные огни: a light kindles 55–80 off; caught, it leaves a coin and flits on (5 times); the sixth sets the path
  // alight from its end back: foes standing on it burn, one away from it is untouched; a chest is left. A light left alone goes out;
  // none in the finale; the same seed puts the first light on the same spot (own states)
  const wispT = await game(() => {
    const S = window.__sr, C = S.CONFIG.wisps, F = S.CONFIG.bog.foot, ev = {};
    const mk = seed => {
      const g = createGame(seed, { map: 'marsh', god: true });
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.traderT = g.altarT = g.captiveT = g.tideT = 1e9; g.weapons.length = 0; g.wispT = 0;
      return g;
    };
    const step = (g, n, inp) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; } };
    const g = mk(5), h = g.hero;
    step(g, 1);
    const w = g.wisps, first = { up: ev.wispup || 0, d: Math.round(Math.hypot(w.pts[0].x - h.x, (w.pts[0].y - h.y - F) / 0.8)) };
    const gold0 = g.gold, foes = [];
    let walk = 0;
    for (; walk < 4000 && g.wisps && !g.wisps.flare; walk++) {
      if (w.k === 5 && !foes.length) {   // foes waiting on the path between the 4th and 5th lights, and one well off it
        const a = w.pts[3], b = w.pts[4];
        for (let i = 0; i < 3; i++) { const q = 0.3 + i * 0.2, e = S.spawnEnemy(g, 'skeleton', a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q - 3); foes.push(e); }
        foes.push(S.spawnEnemy(g, 'skeleton', (a.x + b.x) / 2 + 90, (a.y + b.y) / 2 + 90));
        for (const e of foes) { e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 5000; }
      }
      const p = w.pts[w.k], dx = p.x - h.x, dy = p.y - (h.y + F), d = Math.hypot(dx, dy);
      step(g, 1, d < 2 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d });
    }
    const legs = w.pts.slice(1).map((p, i) => Math.round(Math.hypot(p.x - w.pts[i].x, p.y - w.pts[i].y)));
    const caught = { k: w.k, caught: g.wispCaught, chains: g.wispChains, catchEv: ev.wispcatch || 0, doneEv: ev.wispdone || 0, flare: !!w.flare, bog: w.pts.filter(p => bogAt(g, p.x, p.y)).length };
    step(g, 240);
    const burn = { hurt: foes.slice(0, 3).map(e => e.maxHp - e.hp), lit: foes.slice(0, 3).filter(e => e.burnT > 0 || e.hp < e.maxHp - 40).length, far: foes[3].maxHp - foes[3].hp,
      burnt: g.wispBurnt, gold: g.gold - gold0, coins: ev.coin || 0, chest: ev.chest || 0, after: g.wisps, next: Math.round(g.wispT - g.t) };
    const g2 = mk(5);
    step(g2, 1);
    const same = g2.wisps.pts[0].x === w.pts[0].x && g2.wisps.pts[0].y === w.pts[0].y;
    step(g2, Math.ceil(C.wait * 60) + 2);
    const alone = { end: g2.wisps && g2.wisps.end, out: g2.wispOut, gone: ev.wispgone || 0, caught: g2.wispCaught };
    step(g2, 60);
    alone.after = g2.wisps;
    const g3 = mk(5); g3.finale = true; step(g3, 2);
    return { first, walk, legs, caught, burn, same, alone, finale: g3.wisps, spr: S.renderer.sprite('bogLight', 0).width };
  });
  check('Болотные огни: огонёк в 55–80 от героя, пойманный даёт монету и перелетает дальше, шестой поджигает весь путь (враги на нём горят, дальний цел) и оставляет сундук; непойманный гаснет; в финале нет',
    wispT.first.up === 1 && wispT.first.d >= 50 && wispT.first.d <= 82 && wispT.walk > 300 && wispT.walk < 2000
      && wispT.legs.length === 5 && wispT.legs.every(d => d >= 43 && d <= 81)
      && wispT.caught.k === 5 && wispT.caught.caught === 6 && wispT.caught.chains === 1 && wispT.caught.catchEv === 5 && wispT.caught.doneEv === 1 && wispT.caught.flare
      && wispT.burn.hurt.every(v => v >= 30) && wispT.burn.lit === 3 && wispT.burn.far === 0 && wispT.burn.burnt >= 3
      && wispT.burn.coins >= 6 && wispT.burn.gold >= 27 && wispT.burn.chest === 1 && wispT.burn.after === null && wispT.burn.next > 100
      && wispT.same && wispT.alone.end === 'gone' && wispT.alone.out === 1 && wispT.alone.gone === 1 && wispT.alone.caught === 0 && wispT.alone.after === null
      && wispT.finale === null && wispT.spr > 6, JSON.stringify(wispT));

  // Болотный морок (Туманная топь): the murk comes at its time and thickens (the sight closes from far off to 55); a foe
  // far off loses the hero, goes where it last saw him and does not cast (a shaman); a foe by him keeps him; an elite
  // never loses him; standing, the lost come back by guesses and find him again; it thins and is gone with all found;
  // other maps never; not in the finale
  const murkT = await game(() => {
    const S = window.__sr, C = S.CONFIG.murk, ev = {};
    const mk = map => { const g = createGame(4, { map, god: true }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'murkT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; return g; };
    const step = (g, sec, inp) => { for (let i = 0; i < Math.round(sec * 60); i++) { g.events.length = 0; S.stepGame(g, 1 / 60, inp); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; } };
    const g = mk('marsh'), h = g.hero, first = g.murkT;
    const dummy = (type, dx, dy) => { const e = S.spawnEnemy(g, type, h.x + dx, h.y + dy); e.hp = e.maxHp = 1e5; e.dmg = 0; e.shotDmg = 0; return e; };
    g.murkT = g.t + 0.5;
    const near = dummy('skeleton', 25, 0), far = dummy('skeleton', 0, 200), sham = dummy('shaman', -120, 0), el = dummy('skeleton', 0, -200);
    el.elite = true; far.speed = el.speed = 20;
    step(g, 0.6, { x: 0, y: 0 });
    const r = { first, up: ev.murkup || 0, k0: +g.murk.k.toFixed(2) };
    step(g, C.ramp, { x: 0, y: 0 });
    const h0 = { x: h.x, y: h.y }, d0 = Math.hypot(far.x - h0.x, far.y - h0.y);
    r.ramp = { k: g.murk.k, sight: Math.round(g.murk.sight), far: !!far.lost, sham: !!sham.lost, near: !!near.lost, elite: !!el.lost, lostN: g.murkLost };
    const cast0 = ev.castup || 0;
    step(g, 2, { x: 0, y: -1 });   // away from the far one, towards the elite
    r.walk = { spot: far.lost ? Math.round(Math.hypot(far.lost.x - h0.x, far.lost.y - h0.y)) : -1, closer: Math.round(d0 - Math.hypot(far.x - h0.x, far.y - h0.y)),
      off: Math.round(Math.abs(far.x - h0.x)), moved: Math.round(h0.y - h.y), casts: (ev.castup || 0) - cast0, elite: !!el.lost };
    step(g, 10, { x: 0, y: 0 });
    r.stand = { found: g.murkFound, ev: ev.murkfound || 0, lostNow: [far, sham].filter(e => e.lost).length };
    for (let i = 0; i < 20 && g.murk; i++) step(g, 0.5, { x: 0, y: 0 });
    r.end = { murk: g.murk, murks: g.murks, thin: ev.murkthin || 0, out: ev.murkout || 0, anyLost: g.enemies.some(e => e.lost), next: Math.round(g.murkT - g.t), best: g.murkBest };
    const g2 = mk('forest'); step(g2, 1, { x: 0, y: 0 }); r.forest = [g2.murkT, g2.murk];
    const g3 = mk('marsh'); g3.finale = true; g3.murkT = g3.t + 0.1; step(g3, 1, { x: 0, y: 0 }); r.finale = [g3.murk, g3.murkT > g3.t + 100];
    r.spr = S.renderer.sprite('murkBank', 0).width;
    return r;
  });
  check('Болотный морок: приходит в 3:20 и густеет; дальние враги теряют героя и идут, где видели его, шаман в тумане не колдует; ближний и элита не теряют; стоящего находят снова; рассеивается, все находят; на других картах и в финале нет',
    murkT.first === 200 && murkT.up === 1 && murkT.k0 < 0.1 && murkT.ramp.k === 1 && murkT.ramp.sight === 55 && murkT.ramp.far && murkT.ramp.sham && !murkT.ramp.near && !murkT.ramp.elite
      && murkT.walk.spot <= 2 && murkT.walk.closer >= 15 && murkT.walk.off <= 3 && murkT.walk.moved > 60 && murkT.walk.casts === 0 && !murkT.walk.elite
      && murkT.stand.found >= 1 && murkT.stand.ev >= 1
      && murkT.end.murk === null && murkT.end.murks === 1 && murkT.end.thin === 1 && murkT.end.out === 1 && !murkT.end.anyLost && murkT.end.next > 120 && murkT.end.best >= 2
      && murkT.forest[0] === 1e9 && murkT.forest[1] === null && murkT.finale[0] === null && murkT.finale[1] && murkT.spr > 10, JSON.stringify(murkT));
  // Горячий источник (pass): at 3:10 a hot spring breaks out 45–85 from the hero; open 1.4 s, then the hero in it heals
  // 8 a second (none outside, none while it opens) until it has given 45, then it ices over and is gone 4 s later; frozen
  // hands thaw four times as fast; a frostling in it melts, a skeleton wades slowed; the next comes 150 s on. Not on the forest
  const springT = await game(() => {
    const S = window.__sr, C = S.CONFIG.hotspring, foot = S.CONFIG.bog.foot, ev = {};
    const mk = map => { const g = createGame(4, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'springT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.stats.regen = 0; g.stats.crit = -1; return g; };
    const step = (g, sec, f) => { for (let i = 0; i < Math.round(sec * 60); i++) { g.events.length = 0; g.hero.iframes = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (f) f(); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; } };
    const g = mk('pass'), h = g.hero, r = { first: g.springT };
    g.springT = g.t + 0.05; step(g, 0.1);
    const v = g.spring; r.up = ev.springup || 0; r.d = Math.round(Math.hypot(v.x - h.x, v.y - h.y - foot));
    const put = () => { h.x = v.x; h.y = v.y - foot; };
    put(); h.hp = 40; step(g, 1, put); r.opening = +(h.hp - 40).toFixed(2);   // still opening: no warmth yet
    h.hp = h.maxHp; step(g, 0.5, put); h.hp = 40; step(g, 2, put); r.heal = +(h.hp - 40).toFixed(2); r.left = Math.round(v.left); r.in = ev.springin || 0;
    const aside = () => { h.x = v.x + C.r + 8; h.y = v.y - foot; }; aside(); h.hp = 40; step(g, 1, aside); r.out = +(h.hp - 40).toFixed(2);
    put(); h.hp = h.maxHp; g.numbT = 4; step(g, 0.5, put); r.numb = +g.numbT.toFixed(2);
    const fr = S.spawnEnemy(g, 'frostling', v.x, v.y - 3), sk = S.spawnEnemy(g, 'skeleton', v.x + 4, v.y - 3);
    for (const e of [fr, sk]) { e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 200; }
    step(g, 2, () => { put(); h.hp = h.maxHp; fr.x = v.x; fr.y = v.y - 3; sk.x = v.x + 4; sk.y = v.y - 3; });
    r.fr = Math.round(200 - fr.hp); r.sk = Math.round(200 - sk.hp); r.skSlow = sk.slowT > 0 && sk.slowBy === 'steam';
    h.hp = 10; const t0 = g.t; step(g, 6, put); r.drained = Math.round(h.hp - 10); r.spent = ev.springspent || 0;
    h.hp = 40; step(g, 1, put); r.after = +(h.hp - 40).toFixed(2);
    step(g, 4, put); r.gone = g.spring === null; r.goneEv = ev.springgone || 0; r.next = Math.round(g.springT - g.t); r.n = g.springN; r.healed = Math.round(g.springHeal);
    const g2 = mk('forest'); r.forest = g2.springT; step(g2, 0.5); r.forestSpring = g2.spring;
    r.spr = S.renderer.sprite('hotSpring', 0).width;
    return r;
  });
  check('Горячий источник: на перевале в 3:10 бьёт рядом с героем; открывается 1,4 с, потом лечит стоящего в нём по 8 в секунду, всего 45, и затягивается льдом; вчетверо быстрее отогревает руки; ледяной комок в нём тает, скелет вязнет; в лесу его нет',
    springT.first === 190 && springT.up === 1 && springT.d >= 44 && springT.d <= 86 && springT.opening === 0 && springT.heal >= 15.8 && springT.heal <= 16.2 && springT.left === 29 && springT.in === 1
      && springT.out === 0 && springT.numb >= 1.9 && springT.numb <= 2.1 && springT.fr >= 24 && springT.sk === 0 && springT.skSlow
      && springT.drained === 29 && springT.spent === 1 && springT.after === 0 && springT.gone && springT.goneEv === 1 && springT.next > 100 && springT.n === 1 && springT.healed === 45
      && springT.forest === 1e9 && springT.forestSpring === null && springT.spr > 10, JSON.stringify(springT));

  // Знак ловчего: the toughest foe on the screen is marked and struck 30% harder; struck down it heals and leaves twice the
  // crystals, and the next mark comes 1.2 s later; a mark that slips off the screen is dropped (own states)
  const markT = await game(() => {
    const S = window.__sr, M = S.CONFIG.hero.mark, ev = {};
    const g = createGame(4, { god: true }), h = g.hero;
    g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.traderT = g.altarT = g.captiveT = 1e9; g.weapons.length = 0;
    const step = n => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const v of g.events) ev[v] = (ev[v] || 0) + 1; g.events.length = 0; } };
    S.applyUpgrade(g, { kind: 'passive', id: 'mark', level: 1 }); g.stats.crit = -1;
    const sk = S.spawnEnemy(g, 'skeleton', h.x + 40, h.y), tr = S.spawnEnemy(g, 'troll', h.x - 40, h.y), far = S.spawnEnemy(g, 'troll', h.x + 400, h.y);
    for (const e of [sk, tr, far]) { e.speed = 0; e.dmg = 0; }
    far.hp = 1e5;
    step(2);
    const first = g.enemies.filter(e => e.marked).map(e => e.type).join();
    let a = 0, b = 0;
    for (let i = 0; i < 400; i++) { sk.hp = tr.hp = 1e4; S.damageEnemy(g, sk, 20, 0, 0, 0); S.damageEnemy(g, tr, 20, 0, 0, 0); a += 1e4 - sk.hp; b += 1e4 - tr.hp; }
    const ratio = +(b / a).toFixed(2);
    sk.hp = 1e4; tr.hp = 5; g.god = false; h.hp = 50; const gems0 = g.gems.length;
    S.damageEnemy(g, tr, 50, 0, 0, 0);
    const fell = { hp: h.hp, gem: g.gems.slice(gems0).reduce((n, x) => n + x.v, 0), xp: tr.xp, down: g.huntDown, ev: g.events.includes('markdown') };
    g.god = true; g.events.length = 0;
    step(66); const soon = g.markId;
    step(12); const later = g.enemies.filter(e => e.marked).map(e => e.type).join();
    sk.x = h.x + g.view.w / 2 + 30; step(2);
    const off = { id: g.markId, flag: sk.marked };
    S.applyUpgrade(g, { kind: 'passive', id: 'mark', level: 2 }); S.applyUpgrade(g, { kind: 'passive', id: 'mark', level: 3 }); S.applyUpgrade(g, { kind: 'passive', id: 'mark', level: 4 }); S.applyUpgrade(g, { kind: 'passive', id: 'mark', level: 5 });
    return { first, ratio, fell, soon, later, off, marks: g.huntMarks, on: ev.markon || 0, text: [markText({ mark: 1 }), markText(g.stats)], pic: S.renderer.sprite('iMark', 0).width };
  });
  check('Знак ловчего: метит самого крепкого врага на экране, урон по нему +30%, сражённый лечит и даёт вдвое опыта, новая метка через 1,2 с',
    markT.first === 'troll' && markT.ratio >= 1.25 && markT.ratio <= 1.35 && markT.fell.hp === 54 && markT.fell.gem === 2 * markT.fell.xp && markT.fell.down === 1 && markT.fell.ev
      && markT.soon === null && markT.later === 'skeleton' && markT.off.id === null && markT.off.flag === false && markT.marks === 2 && markT.on === 2
      && markT.text[0] === '+30%' && markT.text[1] === '+70%' && markT.pic >= 16, JSON.stringify(markT));

  // Боевой барабан, a find in the lanterns: for 8 s every weapon's clock runs one and a half times as fast; a second drum
  // starts the count again rather than adding to it (own states, off screen)
  const drum = await game(() => {
    const S = window.__sr, run = on => {
      const g = createGame(7, {}), h = g.hero, step = n => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); };
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9;
      if (on) g.pickups.push({ kind: 'drum', x: h.x, y: h.y });
      step(1); const got = g.events.includes('drum'), t0 = g.drumT; g.events.length = 0;
      const w = g.weapons[0]; w.cd = 5; step(60); const cd = w.cd;
      if (on) { g.pickups.push({ kind: 'drum', x: h.x, y: h.y }); step(1); }
      const again = g.drumT; let end = 0;
      for (let i = 0; i < 60 * 9 && !end; i++) { step(1); if (g.events.includes('drumend')) end = g.t; g.events.length = 0; }
      return { got, t0: +t0.toFixed(2), cd: +cd.toFixed(2), again: +again.toFixed(2), end: +end.toFixed(1) };
    };
    const g = createGame(3, {}), h = g.hero; g.rng = () => 0.9; propFind(g, h.x + 90, h.y);
    return { on: run(true), off: run(false), lantern: g.pickups.map(p => p.kind).join(), sprite: window.__sr.renderer.sprite('drum', 0).width };
  });
  check('Боевой барабан из фонаря: 8 секунд оружие в полтора раза быстрее, новый барабан не копится, а начинает счёт заново',
    drum.on.got && drum.on.t0 > 7.9 && Math.abs(drum.on.cd - 3.5) < 0.03 && Math.abs(drum.off.cd - 4) < 0.03 && drum.on.again > 7.9 && drum.on.again <= 8
      && drum.on.end > 8.9 && drum.on.end < 9.2 && !drum.off.got && !drum.off.end && drum.lantern === 'drum' && drum.sprite > 10, JSON.stringify(drum));
  // Банка светлячков, a find in the lanterns: for 15 s eight fireflies circle the hero and sting the foes they pass (a troll
  // 24 away is stung again and again, one 90 away never); the end is heard (own state, weapons off)
  const flies = await game(() => {
    const S = window.__sr, g = createGame(4, {}), h = g.hero;
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.weapons.length = 0; g.stats.crit = -1;
    const mk = dx => { const e = S.spawnEnemy(g, 'troll', h.x + dx, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e6; return e; }, near = mk(24), far = mk(90);
    g.pickups.push({ kind: 'flies', x: h.x, y: h.y });
    let got = 0, end = 0;
    for (let i = 0; i < 60 * 17; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (g.events.includes('flies')) got++; if (!end && g.events.includes('fliesend')) end = g.t; g.events.length = 0; }
    const lg = createGame(3, {}); lg.rng = () => 0.97; propFind(lg, lg.hero.x + 90, lg.hero.y);
    return { got, end: +end.toFixed(1), stings: g.flyStings, near: Math.round(1e6 - near.hp), far: Math.round(1e6 - far.hp), lantern: lg.pickups.map(p => p.kind).join(), sprite: S.renderer.sprite('flies', 1).width };
  });
  check('Банка светлячков из фонаря: 15 секунд светлячки кружат и жалят врагов рядом, дальних не трогают',
    flies.got === 1 && flies.end >= 14.9 && flies.end <= 15.2 && flies.stings > 50 && flies.near > 500 && flies.far === 0 && flies.lantern === 'flies' && flies.sprite > 10, JSON.stringify(flies));
  // Ржавый ключ, a find in the lanterns: a cache shows 180–260 away; walking to it bursts it open (a chest to take and 4–7
  // coins round it); left alone it sinks after 30 s, and a second key while it waits winds its time back to full; the row
  // under the HUD counts its seconds (own states; the live game only lends the HUD a cache for a moment)
  const keyT = await game(() => {
    const S = window.__sr;
    const run = (go, again) => {
      const g = createGame(9, { god: true }), h = g.hero, ev = [];
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.nextElite = g.nextSwarm = g.herdT = g.fairyT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0;
      g.pickups.push({ kind: 'key', x: h.x, y: h.y });
      S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^(key|cache)/.test(v)));
      const c = g.cache, dist = c ? Math.round(Math.hypot(c.x - h.x, c.y - h.y)) : -1, cx = c && c.x, cy = c && c.y;
      let coins = 0, chest = false;
      for (let i = 0; i < 60 * 60 && (g.cache || !ev.some(v => /cache/.test(v))); i++) {
        if (again && Math.abs(g.t - 20) < 0.01) g.pickups.push({ kind: 'key', x: h.x, y: h.y });
        let inp = { x: 0, y: 0 };
        if (go && g.cache) { const dx = g.cache.x - h.x, dy = g.cache.y - (h.y + S.CONFIG.bog.foot), d = Math.hypot(dx, dy) || 1; inp = { x: dx / d, y: dy / d }; }
        g.events.length = 0; S.stepGame(g, 1 / 60, inp); ev.push(...g.events.filter(v => /^(key|cache)/.test(v)).map(v => v === 'key' ? v : v + '@' + Math.round(g.t)));
        if (g.events.includes('cacheopen')) { coins = g.pickups.filter(p => p.kind === 'coin' && Math.hypot(p.x - cx, p.y - cy) < 20).length; chest = g.pickups.some(p => p.kind === 'chest' && Math.hypot(p.x - cx, p.y - cy) < 10); }
      }
      return { dist, ev: ev.join(' ').replace(/@\d+/g, go ? '' : '$&'), coins, chest, open: g.cachesOpened, lost: g.cachesLost, keys: g.keys };
    };
    const lg = S.game, keep = lg.cache; lg.cache = { x: lg.hero.x + 300, y: lg.hero.y, t: 12.2, at: lg.t }; updateHud();
    const hud = document.getElementById('evbar').hidden ? '' : document.getElementById('evtext').textContent; lg.cache = keep; updateHud();
    const pg = createGame(3, {}); pg.rng = () => 0.85; propFind(pg, pg.hero.x + 90, pg.hero.y);
    return { go: run(true), wait: run(false), again: run(false, true), hud, lantern: pg.pickups.map(p => p.kind).join(), sprites: [S.renderer.sprite('key', 0).width, S.renderer.sprite('cache', 0).width].join() };
  });
  check('Ржавый ключ из фонаря: тайник в 180–260 шагах; дошёл — сундук и монеты, не успел за 30 с — уходит в землю, второй ключ заводит время заново; полоса «Тайник · N с»',
    keyT.go.dist >= 180 && keyT.go.dist <= 260 && keyT.go.ev === 'key cacheopen' && keyT.go.chest && keyT.go.coins >= 4 && keyT.go.coins <= 7 && keyT.go.open === 1
      && keyT.wait.ev === 'key cachelost@30' && keyT.wait.lost === 1 && keyT.again.ev === 'key key cachelost@50' && keyT.again.keys === 2 && keyT.again.lost === 1
      && keyT.hud === 'Тайник · 13 с' && keyT.lantern === 'key' && keyT.sprites === '13,17', JSON.stringify(keyT));
  // Потешные огни, a find in the lanterns (C308): the first rocket stands at his feet at once, another every 24 steps he walks; the
  // seventh lights the cord. A crowd of fourteen by the row runs up under the bursts, stares and is struck where the rockets lean to (an elite stares
  // half as long, a guardian not at all), and as a dozen watch, the Firebird flies back over them. Three foes are too few for her.
  // Standing still, his time runs out: the one rocket goes up, the rest are gone. In a mortar he sets none and his time waits. A
  // second bundle adds its rockets. A saved run goes on as it was
  const saluteT = await game(() => {
    const S = window.__sr, C = S.CONFIG.props.salute, r = { err: '' };
    const mk = () => { const g = createGame(4, { map: 'forest' }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.stats.might = 1; g.xpNext = 1e9; return g; };
    const step = (g, n, ev, x = 0, y = 0) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x, y }); g.hero.hp = g.hero.maxHp; if (ev) ev.push(...g.events.filter(e => /^sal/.test(e))); } };
    const see = g => { try { S.renderer.draw(g, null, 0.5, 0); } catch (x) { r.err += x.message; } };
    const put = (g, type, x, y, hp = 5000) => { const e = S.spawnEnemy(g, type, g.hero.x + x, g.hero.y + y); e.hp = e.maxHp = hp; e.riseT = 0; return e; };
    const take = g => g.pickups.push({ kind: 'salute', x: g.hero.x, y: g.hero.y });
    const g = mk(), ev = [], dmg = Math.round(C.dmg * enemyHpMul(g)), x0 = g.hero.x;
    const mob = []; for (let i = 0; i < 14; i++) mob.push(put(g, 'skeleton', 60 + (i % 5) * 9, 44 + Math.floor(i / 5) * 9));
    const boss = put(g, 'golem', 80, 74), elite = put(g, 'skeleton', 86, 40); elite.elite = true;
    take(g); step(g, 2, ev, 1); r.first = [g.salute.left, g.salRows[0].pts.length, Math.round(g.salRows[0].pts[0].x - x0)].join(); see(g);
    step(g, 60, ev, 1); const load = loadRun(saveRun(g)); step(load, 200, null, 1); r.save = [load.salSet, load.salRows.length > 0 || load.salHits > 0, load.salute === null].join();
    let k = 0; while (g.salute && k++ < 400) step(g, 1, ev, 1); see(g);
    r.row = [g.salRows[0].pts.length, g.salRows[0].lit, Math.round(g.salRows[0].pts[6].d / C.gap)].join(); r.set = ev.join().replace(/(salset,?)+/g, m => 'salset*' + m.match(/salset/g).length + ',');
    while (g.salRows[0].pts[2].t < C.rise * 0.9 && k++ < 600) { step(g, 1, ev); if (k % 6 === 0) see(g); }
    const at = mob.map(e => e.x + e.y), b0 = boss.x + boss.y, p = g.salRows[0].pts[2], far = () => mob.reduce((n, e) => n + Math.hypot(e.x - e.gazeX, e.y - e.gazeY), 0) / mob.length; r.still = [mob.every(e => e.gazeT > 0), elite.gazeT > 0, boss.gazeT > 0, far() < 20].join(); step(g, 20, ev); r.still += ',' + (Math.abs(boss.x + boss.y - b0) > 0.5); r.lean = Math.hypot(p.bx - p.x, p.by - p.y) > 6;
    ev.length = 0; while (g.salRows.length && k++ < 1600) { step(g, 1, ev); if (k % 5 === 0) see(g); if (g.salRows[0] && g.salRows[0].bird && !r.flip) r.flip = typeof g.salRows[0].bird.flip; }
    r.seen = [g.salBest, g.salBirds, g.salBirdHits >= 6, mob.filter(e => e.maxHp - e.hp >= dmg * 0.9).length, elite.hp < elite.maxHp, boss.hp < boss.maxHp, g.salRows.length].join(); r.end = ev.filter(e => /bird|away/.test(e)).join();
    step(g, 90); r.free = mob.some((e, i) => Math.abs(e.x + e.y - at[i]) > 2);
    const f = mk(); for (let i = 0; i < 3; i++) put(f, 'skeleton', 60 + i * 9, 40); const fe = []; take(f); step(f, 200, fe, 1); step(f, 300, fe); r.few = [f.salBest, f.salBirds, f.salSet, f.salRows.length, fe.includes('salbird')].join();
    const w = mk(), we = []; take(w); step(w, 60, we); const t0 = w.salute.t; w.hero.fly = { t0: w.t, end: w.t + 1, mortar: true }; step(w, 40, we, 1); r.wait = [w.salute.t === t0, w.salSet].join(); w.hero.fly = null;
    take(w); step(w, 2, we); r.more = [w.salute.left, w.salute.t < 0.05, we.includes('salmore'), w.salN].join(); step(w, Math.ceil(C.t * 60) + 200, we); r.still2 = [w.salute, w.salSet, w.salRows.length].join();
    const lg = createGame(3, {}); lg.rng = () => 0.08; propFind(lg, lg.hero.x + 90, lg.hero.y); r.lantern = lg.pickups.map(q => q.kind).join(); see(lg);
    r.pic = ['salute', 'rocket', 'firebird'].map(q => S.renderer.sprite(q, 0).width + 'x' + S.renderer.sprite(q, 0).height).join();
    return r;
  });
  check('Потешные огни: семь ракет встают за героем через каждые 24 шага, шнур догорает, толпа сбегается под вспышки, искры падают на неё, дюжина зрителей зовёт Жар-птицу, трёх мало; стоит на месте — уходит одна; в ступе ждут; вторая связка добавляет ракет',
    JSON.stringify(saluteT) === '{"err":"","first":"6,1,2","save":"7,true,true","row":"7,true,6","set":"salute,salset*7,salfuse,salup,salgasp","still":"true,true,false,true,true","lean":true,"flip":"boolean","seen":"15,1,true,14,true,true,0","end":"salbird,salaway","free":true,"few":"3,0,7,0,false","wait":"true,1","more":"13,true,true,2","still2":",1,0","lantern":"salute","pic":"19x20,9x22,74x60"}', JSON.stringify(saluteT));
  // Меч-кладенец, a find in the lanterns (C299): drawn in 0.5 s it strikes where he goes. Walking right, the first sweep takes the
  // two skeletons before him and not the one behind, throws them back and cuts a shot; the third goes right round and takes him
  // too; a dozing Фонарь-обманка, an elk and an ally are let be. Each foe felled makes the blade longer, 84 at most, runes light up.
  // In a mortar it waits. A saved run holds it still; a second one winds its time back and keeps the length. At the end it
  // leaves his hands along his way, strikes who stands there, stands in the ground and is gone. The panel counts the felled
  const swordT = await game(() => {
    const S = window.__sr, C = S.CONFIG.props.sword, r = { err: '' };
    const mk = () => { const g = createGame(4, { map: 'forest' }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.stats.might = 1; g.xpNext = 1e9; return g; };
    const step = (g, n, ev, x = 0, y = 0) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x, y }); if (ev) ev.push(...g.events); } };
    const see = g => { try { S.renderer.draw(g, null, 0.5, 0); } catch (x) { r.err += x.message; } };
    const put = (g, type, x, y, hp = 500) => { const e = S.spawnEnemy(g, type, g.hero.x + x, g.hero.y + y); e.hp = e.maxHp = hp; e.speed = 0; e.riseT = 0; return e; };
    const take = g => g.pickups.push({ kind: 'sword', x: g.hero.x, y: g.hero.y });
    const g = mk(), h = g.hero, ev = [], lost = e => Math.round(e.maxHp - e.hp), dmg = Math.round(C.dmg * enemyHpMul(g));
    take(g); step(g, 1, ev, 0.001); see(g); r.up = g.sword && g.sword.st; h.dirX = 1; h.dirY = 0; step(g, 31, ev); see(g);
    const a = put(g, 'skeleton', 30, -8), b = put(g, 'skeleton', 26, 12), back = put(g, 'skeleton', -28, 0), pal = put(g, 'skeleton', 20, 0); pal.thrall = true;
    g.hazards.push({ x: h.x + 24, y: h.y - 18, vx: -0.001, vy: 0, r: 3, dmg: 1, t: 0, life: 9 });
    let k = 0; while (g.swordSwings < 1 && k++ < 60) step(g, 1, ev); for (let i = 0; i < 6; i++) { step(g, 2, ev); see(g); }
    r.first = [a, b, back, pal].map(e => +(lost(e) > 0 && Math.abs(lost(e) - dmg) <= dmg * 0.15 + 1)).join('') + '/' + [a, b].every(e => e.kbx > 0 || e.x > h.x + 26) + '/' + g.swordShots;
    k = 0; while (g.swordSwings < 3 && k++ < 200) step(g, 1, ev); step(g, 27, ev); r.round = +(lost(back) > 0) + '' + +(lost(pal) > 0); r.seq = ev.filter(e => /^sword(?!hit)/.test(e)).join(); see(g);
    const load = loadRun(saveRun(g)); step(load, 10, null, 1); r.save = load.sword && [load.sword.st, load.swordSwings >= 3].join();
    const len0 = g.sword.len; for (const e of g.enemies) e.dead = true;
    for (let j = 0; j < 45; j++) put(g, 'slime', 18 + (j % 9) * 2, -16 + Math.floor(j / 9) * 8, 1); const t0 = g.sword.t; step(g, 60, ev); see(g);
    r.grow = [len0, g.sword.want, g.sword.kills >= 37, ev.includes('swordgrow'), ev.includes('swordfull'), g.swordBest === g.sword.kills].join(); r.hud = (() => { const o = S.game; return !!o; })();
    h.fly = { t0: g.t, end: g.t + 1, mortar: true }; const t1 = g.sword.t, sw = g.swordSwings; step(g, 40, ev); see(g); r.wait = +(g.sword.t === t1) + '' + (g.swordSwings - sw); h.fly = null;
    take(g); step(g, 1, ev); r.more = [ev.includes('swordmore'), g.sword.t < 0.05, g.sword.want, g.swordN].join();
    for (const e of g.enemies) e.dead = true; ev.length = 0; k = 0; let far = null, off = null;
    while (g.sword && k++ < 900) { step(g, 1, ev, 0, -1); if (g.sword && g.sword.st === 'fly' && !far) { far = put(g, 'skeleton', 0, -90); off = put(g, 'skeleton', 90, 0); } if (k % 30 === 0 || (g.sword && g.sword.st !== 'hold' && k % 4 === 0)) see(g); }
    step(g, 6, ev); see(g); r.end = ev.filter(e => /^sword(?!hit|swing|spin)/.test(e)).join() + '/' + +(lost(far) > dmg * 1.2) + +(lost(off) > 0) + '/' + g.swordThrown + '/' + (Math.abs(k / 60 - (C.t + C.far / C.fly + C.stuck)) < 0.5) + '/' + (g.sword === null);
    const lg = createGame(3, {}); lg.rng = () => 0.14; propFind(lg, lg.hero.x + 90, lg.hero.y); r.lantern = lg.pickups.map(p => p.kind).join(); see(lg); r.sum = S.CONFIG.props.drops.reduce((n, d) => n + d[1], 0);
    r.pic = [S.renderer.sprite('sword', 1).height, S.renderer.sprite('kladenets', 0).width, S.renderer.sprite('kladenets', 8).width].join();
    delete r.hud; return r;
  });
  check('Меч-кладенец: рубит туда, куда идёт герой, третий взмах кругом, рассекает выстрел, растёт с каждым врагом, ждёт в полёте и сам улетает вперёд',
    swordT.up === 'up' && swordT.first === '1100/true/1' && swordT.round === '10' && swordT.seq === 'sword,swordswing,swordclang,swordswing,swordspin' && swordT.save === 'hold,true' && swordT.grow === '38,84,true,true,true,true'
      && swordT.wait === '10' && swordT.more === 'true,true,84,2' && swordT.end === 'swordwarn,swordfly,swordstick/10/1/true/true' && swordT.lantern === 'sword' && swordT.sum === 100 && swordT.pic === '25,74,152' && !swordT.err, JSON.stringify(swordT));
  // Невод, a find in the lanterns (C290): he casts a net at the thickest knot of foes, 80 to the right: four skeletons, a
  // slime and a troll are tangled, a spirit and an elite slip through. The tangled neither step nor bite nor lose
  // health: a blow of 100 leaves 40 in the strands. He walks left 5 s: the net comes after him on its rope, catches a
  // skeleton in its way and sweeps up a crystal and a coin. The rope creaks 2 s before the end; then it is pulled tight and
  // bursts: every one in it, and an elite standing just outside, takes 20 + 1 each and the store, and lies dazed. A second net winds the time back, a saved run
  // drags it on, 40 at most fit in it, and the panel under the clock counts them. All of it draws (own state)
  const seineT = await game(() => {
    const S = window.__sr, N = S.CONFIG.props.seine, r = { err: '' };
    const mk = (map = 'forest') => { const g = createGame(4, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.stats.might = 1; g.xpNext = 1e9; return g; };
    const step = (g, n, ev, x = 0, y = 0) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x, y }); if (ev) ev.push(...g.events); } };
    const see = g => { try { S.renderer.draw(g, null, 0.5, 0); } catch (x) { r.err += x.message; } };
    const put = (g, type, x, y, hp = 500) => { const e = S.spawnEnemy(g, type, g.hero.x + x, g.hero.y + y); e.hp = e.maxHp = hp; e.speed = 0; return e; };
    const cast = g => g.pickups.push({ kind: 'seine', x: g.hero.x, y: g.hero.y });
    const g = mk(), h = g.hero, ev = [], own = [put(g, 'skeleton', 80, 0), put(g, 'skeleton', 90, 8), put(g, 'skeleton', 72, 6), put(g, 'skeleton', 84, -9), put(g, 'slime', 78, 12)];
    const ghost = put(g, 'wraith', 82, 3), troll = put(g, 'troll', 88, -4), big = put(g, 'skeleton', 76, -6); big.elite = true;
    const way = put(g, 'skeleton', 10, 14);
    cast(g); step(g, 1, ev); see(g); step(g, 12, ev); see(g); step(g, 20, ev); h.y += 40;
    r.up = [...new Set(ev)].filter(e => /^seine/.test(e)).join();
    r.net = own.map(e => +!!e.net).join('') + '/' + [ghost, troll, big, way].map(e => +!!e.net).join(''); see(g);
    const hp0 = own[0].hp, p0 = g.seine.pool; g.rng = (R => () => { R(); return 0.5; })(g.rng); damageEnemy(g, own[0], 100, 1, 0, 200); r.store = own[0].hp - hp0 + '/' + Math.round(g.seine.pool - p0) + '/' + own[0].kbx;
    g.gems.push({ x: h.x + 30, y: h.y - 40, v: 1, born: g.t }); g.pickups.push({ kind: 'coin', x: h.x + 34, y: h.y - 38, v: 3 }); h.iframes = 0; g.gold = 0; const xp0 = g.xp;
    step(g, 300, ev, -1);   // past them, the net goes over where they lie
    const S1 = g.seine; r.rope = Math.hypot(S1.x - h.x, S1.y - h.y) <= S1.len + 0.5 && S1.x > h.x && S1.len < N.rope + S1.r + 1; r.way = +!!way.net; r.n = S1.n; r.hold = own.every(e => Math.hypot(e.x - S1.x, (e.y - S1.y) / N.squash) < S1.r);
    r.swept = g.seineGems + '/' + g.gems.length + '/' + (g.xp > xp0) + '/' + g.gold; see(g);
    const load = loadRun(saveRun(g)); step(load, 30, null, -1); r.save = load.seine && [load.seine.n, load.seine.st, load.enemies.filter(e => e.net).length].join();
    const pool = S1.pool; let by = null; for (let i = 0; i < 700 && g.seine; i++) { step(g, 1, ev, -1); if (S1.st === 'haul' && !by) { by = put(g, 'skeleton', S1.x - h.x, S1.y - h.y + S1.r1 * N.squash + 8); by.elite = true; } if (i % 40 === 0) see(g); }
    see(g); step(g, 6, ev); see(g);
    const mul = enemyHpMul(g), want = (N.dmg + N.each * 7) * mul + pool;
    r.burst = own.concat(troll, way, by).map(e => +(Math.abs(500 - e.hp - want) <= want * 0.12 + 1)).join(''); r.free = own.every(e => !e.net) && own.every(e => e.dazeT > 0.8); r.seq = ev.filter(e => /^seine(?!grab|hum)/.test(e)).join(); r.hp = h.maxHp - h.hp;
    r.cnt = [g.seineN, g.seineCaught, g.seineBest, g.seineHauls, g.seine === null].join();
    const at = (n, more) => { const g2 = mk(), e2 = []; cast(g2); step(g2, n, e2); if (more) { cast(g2); step(g2, 1, e2); } return [g2, e2]; };
    const life = Math.round((N.fly + N.t + N.haul) * 60), [g3, e3] = at(life - 6), t3 = !!g3.seine; step(g3, 12, e3); r.time = t3 + '/' + (g3.seine === null);
    const [g4, e4] = at(400, true); step(g4, life - 60, e4); r.more = [e4.includes('seinemore'), !!g4.seine, g4.seineN].join();
    const g5 = mk(); for (let i = 0; i < 60; i++) put(g5, 'slime', 70 + (i % 8) * 4, -14 + Math.floor(i / 8) * 4); cast(g5); step(g5, 80); r.max = g5.seine.n; see(g5);
    const lg = createGame(3, {}); lg.rng = () => 0.2; propFind(lg, lg.hero.x + 90, lg.hero.y); r.lantern = lg.pickups.map(p => p.kind).join(); r.sum = S.CONFIG.props.drops.reduce((n, d) => n + d[1], 0);
    r.pic = S.renderer.sprite('seine', 0).width + ',' + S.renderer.sprite('seine', 1).height;
    return r;
  });
  check('Невод: накрывает кучу врагов, тащится за героем, копит удары и лопается: каждому своё и всё накопленное; духи и элита проходят',
    seineT.up === 'seinecast,seineland,seinegrab' && seineT.net === '11111/0100' && seineT.store === '0/40/0' && seineT.rope && seineT.way === 1 && seineT.n === 7 && seineT.hold && seineT.swept === '1/0/true/3'
      && seineT.save === '7,drag,7' && seineT.burst === '11111111' && seineT.free && seineT.seq === 'seinecast,seineland,seinewarn,seinehaul,seineburst' && seineT.cnt === '1,7,7,1,true' && seineT.time === 'true/true'
      && seineT.more === 'true,true,2' && seineT.max === 40 && seineT.lantern === 'seine' && seineT.sum === 100 && seineT.pic === '20,17' && !seineT.err, JSON.stringify(seineT));
  // Летучая ступа, a find in the lanterns (C280): he climbs in and for 6 s flies over the crowd: skeletons under him and a
  // shot through him do no harm, he goes 1.35 times as fast, a mire doesn't slow him, a crystal 60 away comes to him, his weapons
  // run at 0.3 of their pace. 2 s before the end the ring shows; then it comes down: the two in the ring are struck and dazed,
  // the lantern there breaks, one further off is untouched, and he is safe 0.8 s more. A second one in the air winds the
  // time back; aboard the sand yacht it stays lying; a saved run goes on flying. All of it draws (own state)
  const mortarT = await game(() => {
    const S = window.__sr, M = S.CONFIG.props.mortar, r = { err: '' };
    const mk = (map = 'forest') => { const g = createGame(4, { map }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9; return g; };
    const step = (g, n, ev, x = 0, y = 0) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x, y }); if (ev) ev.push(...g.events); } };
    const see = g => { try { S.renderer.draw(g, null, 0.5, 0); } catch (x) { r.err += x.message; } };
    const g = mk(), h = g.hero, ev = [], foe = (x, y) => { const e = S.spawnEnemy(g, 'skeleton', h.x + x, h.y + y); e.hp = e.maxHp = 500; e.speed = 0; return e; };
    const a = foe(4, 2), b = foe(-20, 10), far = foe(0, -75), hp0 = h.hp; h.iframes = 0.02;
    const lamp = { prop: true, type: 'slime', x: h.x + 25, y: h.y + 4, r: 5, hp: 1, maxHp: 1, seed: 0, kbx: 0, kby: 0 }; g.props.push(lamp);
    g.gems.push({ x: h.x + 60, y: h.y, v: 1, born: g.t });
    g.pickups.push({ kind: 'mortar', x: h.x, y: h.y }); step(g, 1, ev); r.up = ev.join(); see(g);
    g.hazards.push({ x: h.x - 20, y: h.y, vx: 60, vy: 0, r: 3, dmg: 9, t: 0, life: 3, by: 'shaman' });
    step(g, 60, ev); r.hurt = hp0 - h.hp; r.shot = g.hazards.length; r.hit = hurtHero(g, 50, 'troll'); see(g);
    const x0 = h.x; step(g, 30, ev, 1); r.go = +((h.x - x0) / (S.CONFIG.hero.speed * g.stats.speed * 0.5)).toFixed(2); step(g, 30, ev, -1);
    r.gem = g.gems.length + '/' + +(g.xp > 0);
    for (let i = 0; i < 400 && !g.mortarLands; i++) step(g, 1, ev);
    see(g);
    r.seq = ev.filter(e => /^mortar/.test(e)).join(); r.struck = [a, b, far].map(e => +(e.hp < 500)).join(''); r.dazed = [a, b, far].map(e => +(e.dazeT > 0)).join(''); r.lamp = !!lamp.dead;
    r.n = [g.mortarN, g.mortarLands, g.mortarHits, g.mortarBest, h.fly === null].join(); r.hp = hp0 - h.hp;
    const at = (n, more) => { const g2 = mk(), e2 = []; g2.pickups.push({ kind: 'mortar', x: g2.hero.x, y: g2.hero.y }); step(g2, n, e2); if (more) { g2.pickups.push({ kind: 'mortar', x: g2.hero.x, y: g2.hero.y }); step(g2, 1, e2); } return [g2, e2]; };
    const [g3, e3] = at(359), t3 = e3.includes('mortarland'); step(g3, 3, e3); r.time = +t3 + '' + +e3.includes('mortarland') + '/' + (g3.hero.iframes > 0.7);
    const [g4, e4] = at(300, true); step(g4, 340, e4); r.more = [e4.includes('mortarmore'), e4.includes('mortarland')].join(); step(g4, 30, e4); r.more += ',' + e4.includes('mortarland');
    const [g5] = at(100), g6 = loadRun(saveRun(g5)); r.save = inMortar(g6) + '/' + (g6.hero.fly.end === g5.hero.fly.end);
    const g7 = mk('dunes'); g7.sail = { ride: true, x: g7.hero.x, y: g7.hero.y }; r.sail = mortarFree(g7); g7.sail = null; r.free = mortarFree(g7);
    const g8 = mk(); S.applyUpgrade(g8, { kind: 'weapon', id: 'bolt' }); const w8 = g8.weapons[0]; w8.cd = 5; step(g8, 60); const slow = 5 - w8.cd; g8.pickups.push({ kind: 'mortar', x: g8.hero.x, y: g8.hero.y }); step(g8, 1); w8.cd = 5; step(g8, 60); r.arms = +((5 - w8.cd) / slow).toFixed(2);
    const lg = createGame(3, {}); lg.rng = () => 0.26; propFind(lg, lg.hero.x + 90, lg.hero.y); r.lantern = lg.pickups.map(p => p.kind).join();
    r.pic = ['mortar', 'mortarTub', 'mortarBroom'].map(n => S.renderer.sprite(n, 1).width).join();
    return r;
  });
  check('Летучая ступа: 6 секунд над толпой невредим, метла тянет кристаллы, оружие втрое реже; рухнув, бьёт и глушит всех в круге',
    mortarT.up === 'mortarup' && mortarT.hurt === 0 && mortarT.hit === false && mortarT.go === 1.35 && mortarT.gem === '0/1' && mortarT.seq === 'mortarup,mortarwarn,mortarland' && mortarT.struck === '110' && mortarT.dazed === '110' && mortarT.lamp
      && mortarT.n === '1,1,2,2,true' && mortarT.hp === 0 && mortarT.time === '01/true' && mortarT.more === 'true,false,true' && mortarT.save === 'true/true' && mortarT.sail === false && mortarT.free === true && mortarT.arms === 0.3
      && mortarT.lantern === 'mortar' && mortarT.pic === '17,27,26' && !mortarT.err, JSON.stringify(mortarT));
  // Морок, a find in the lanterns: the hero's double stands where he drank it for 7 s; walkers within 120 of it go for it
  // and stand at it (though he is nearer them), one further off still comes for him; then it bursts and slows the ones about it 2.5 s (own state)
  const mirageT = await game(() => {
    const S = window.__sr, g = createGame(4, {}), h = g.hero;
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextElite = 1e9; g.nextSwarm = 1e9; g.weapons.length = 0;
    g.pickups.push({ kind: 'mirage', x: h.x, y: h.y });
    let got = 0, burst = 0, err = '';
    S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (g.events.includes('mirage')) got++; g.events.length = 0;
    const m = g.mirage, mx = m && m.x, my = m && m.y;
    h.x -= 160;   // he walks off; the double stays
    const mk = (x, y) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.dmg = 0; e.hp = e.maxHp = 1e6; return e; };
    const a = mk(mx - 50, my), b = mk(mx - 40, my + 30), far = mk(h.x - 100, my);
    const dist = (e, x, y) => Math.round(Math.hypot(e.x - x, e.y - y));
    const at = {};
    for (let i = 0; i < 60 * 8; i++) {
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      if (i === 60 * 3) {
        at.a = dist(a, mx, my); at.b = dist(b, mx, my); at.far = dist(far, h.x, h.y); at.lured = g.mirage && g.mirage.lured;
        try { S.renderer.draw(g, null, 0.5, 0); } catch (x) { err += x.message; }
      }
      if (!burst && g.events.includes('mirageburst')) {
        burst = +g.t.toFixed(2); at.slowA = +a.slowT.toFixed(1); at.by = a.slowBy; at.slowFar = far.slowT || 0; at.slowed = g.mirageSlowed;
        try { S.renderer.draw(g, null, 0.5, 0); } catch (x) { err += x.message; }
      }
      g.events.length = 0;
    }
    // a second flask while one stands: the old double bursts at once, the new one stands where he is now
    g.pickups.push({ kind: 'mirage', x: h.x, y: h.y }); S.stepGame(g, 1 / 60, { x: 0, y: 0 });
    g.pickups.push({ kind: 'mirage', x: h.x, y: h.y }); g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
    const again = g.events.filter(e => e === 'mirage' || e === 'mirageburst').join();
    const lg = createGame(3, {}); lg.rng = () => 0.3200001; propFind(lg, lg.hero.x + 90, lg.hero.y);
    return { got, burst, at, again, n: g.mirages, most: g.mirageMost, err, lantern: lg.pickups.map(p => p.kind).join(), sprite: S.renderer.sprite('mirage', 1).width };
  });
  check('Морок из фонаря: двойник 7 секунд манит врагов рядом к себе, дальний идёт к герою, лопнув, двойник замедляет',
    mirageT.got === 1 && mirageT.at.a <= 12 && mirageT.at.b <= 12 && mirageT.at.far < 40 && mirageT.at.lured === 2 && mirageT.burst >= 7 && mirageT.burst <= 7.1
      && mirageT.at.slowA >= 2.4 && mirageT.at.by === 'mirage' && mirageT.at.slowFar === 0 && mirageT.again === 'mirageburst,mirage' && mirageT.n === 3
      && mirageT.most === 2 && mirageT.at.slowed === 2 && !mirageT.err && mirageT.lantern === 'mirage' && mirageT.sprite > 10, JSON.stringify(mirageT));
  // Рябиновый оберег, a find in the lanterns: three berries, each turns one blow aside (no health lost, a short safe spell),
  // the fourth blow hurts; a fresh one refills them; after 45 s the berries left fade (own state, weapons off)
  const ward = await game(() => {
    const S = window.__sr, g = createGame(4, {}), h = g.hero;
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.weapons.length = 0;
    const ev = () => { const v = g.events.slice(); g.events.length = 0; return v; };
    g.pickups.push({ kind: 'ward', x: h.x, y: h.y }); S.stepGame(g, 1 / 60, { x: 0, y: 0 });
    const r = { got: ev().filter(v => v === 'ward').length, n: g.wardN, blows: [] };
    for (let k = 0; k < 4; k++) { h.iframes = 0; const hp = h.hp; hurtHero(g, 10, 'skeleton'); r.blows.push([Math.round(hp - h.hp), g.wardN, ev().filter(v => /^ward|^hurt$/.test(v)).join('+'), +h.iframes.toFixed(2)]); }
    r.pops = g.fx.filter(f => f.type === 'wardpop').length; r.turned = g.wardBlocks; r.hurtBy = Math.round(g.hurtBy.skeleton || 0);
    g.pickups.push({ kind: 'ward', x: h.x, y: h.y }); S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev();
    let end = 0; for (let i = 0; i < 60 * 46; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (!end && g.events.includes('wardend')) end = g.t; g.events.length = 0; }
    r.end = +(end - 0).toFixed(1); r.after = g.wardN; h.iframes = 0; const hp = h.hp; hurtHero(g, 10, 'skeleton'); r.late = Math.round(hp - h.hp);
    const lg = createGame(3, {}); lg.rng = () => 0.38; propFind(lg, lg.hero.x + 90, lg.hero.y);
    r.lantern = lg.pickups.map(p => p.kind).join(); r.sprite = S.renderer.sprite('ward', 0).width;
    return r;
  });
  check('Рябиновый оберег из фонаря: три ягоды отводят три удара, четвёртый ранит, через 45 секунд оберег гаснет',
    ward.got === 1 && ward.n === 3 && JSON.stringify(ward.blows.map(b => b.slice(0, 3))) === JSON.stringify([[0, 2, 'wardblock'], [0, 1, 'wardblock'], [0, 0, 'wardgone'], [10, 0, 'hurt']])
      && ward.blows[0][3] >= 0.5 && ward.pops === 3 && ward.turned === 3 && ward.hurtBy === 10 && ward.end >= 44.9 && ward.end <= 45.2 && ward.after === 0 && ward.late === 10
      && ward.lantern === 'ward' && ward.sprite > 10, JSON.stringify(ward));
  // Обережный мел, a find in the lanterns: a chalk circle round the hero's feet for 8 s. A skeleton inside is thrown out,
  // the ones walking up stop on the line and none bites him; the line sears them (a plain skeleton dies of it); a foe's
  // shot and a pine cone thrown into it crumble on it; a guardian walks in over it; worn out at 8 s, it flares and throws them back, slowed, and then
  // they come in; a fresh piece draws a new circle where he stands; the row under the HUD counts its seconds (own state;
  // the live game only lends the HUD a circle for a moment)
  const chalkT = await game(() => {
    const S = window.__sr, C = S.CONFIG.props.chalk, g = createGame(4, { god: true }), h = g.hero;
    g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0;
    const step = n => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); };
    const mk = (type, dx, dy) => { const e = S.spawnEnemy(g, type, h.x + dx, h.y + dy); e.hp = e.maxHp = 1e6; return e; };
    const inner = mk('skeleton', 8, 0), foes = [mk('skeleton', -60, 0), mk('skeleton', 0, -60), mk('skeleton', 4, 55), mk('skeleton', 50, 30)];
    const weak = S.spawnEnemy(g, 'skeleton', h.x - 45, h.y + 30); weak.dmg = 0;
    step(1);
    g.pickups.push({ kind: 'chalk', x: h.x, y: h.y }); g.events.length = 0; step(1);
    const c = g.chalk, t0 = g.t, fresh = c.t, got = g.events.filter(v => v === 'chalk').length, bit0 = g.hurtBy.skeleton || 0;
    const ell = e => +Math.hypot(e.x - c.x, (e.y + e.r * 0.6 - c.y) / C.squash).toFixed(1);
    step(60 * 4);
    const r = { got, at: [Math.round(c.x - h.x), Math.round(c.y - h.y), fresh > 7.9], inner: ell(inner), held: foes.map(ell), bites: Math.round((g.hurtBy.skeleton || 0) - bit0), foes: g.chalkFoes,
      sear: [foes.concat(inner).every(e => e.hp < 1e6), g.chalkSear >= 25, weak.dead, g.chalkKills] };
    g.hazards.push({ x: h.x - 80, y: h.y, vx: 130, vy: 0, r: 2, dmg: 8, t: 0, life: 3, by: 'skeleton' });
    g.hazards.push({ kind: 'cone', x: h.x, y: h.y + 5, x0: h.x + 70, y0: h.y + 4, h0: 9, ux: -1, uy: 0, vx: 0, vy: 0, r: 4, dmg: 7, t: 0, life: 1.1, hop: 0, by: 'squirrel', seed: 0.3 });
    const gd = mk('golem', 45, 0); gd.dmg = 0;
    let shotEv = 0, err = '';
    for (let i = 0; i < 150; i++) { step(1); if (g.events.includes('chalkshot')) shotEv++; g.events.length = 0; }
    r.shots = [g.chalkShots, shotEv, g.hazards.filter(z => !z.kind || z.kind === 'cone').length, g.coneHits || 0]; r.guard = ell(gd) < C.r;
    try { S.renderer.draw(g, null, 0.5, 0); } catch (x) { err += x.message; }
    gd.dead = true;
    let end = 0;
    for (let i = 0; i < 60 * 3 && !end; i++) { step(1); if (g.events.includes('chalkend')) end = +g.t.toFixed(2); g.events.length = 0; }
    r.end = +(end - t0).toFixed(2); r.left = !!g.chalk; r.flung = g.chalkFlung; r.slow = foes.every(e => e.slowBy === 'chalk' && e.slowT > 1.8);
    try { S.renderer.draw(g, null, 0.5, 0); } catch (x) { err += x.message; }
    step(24); r.flare = +Math.min(...foes.map(ell)).toFixed(1);
    step(60 * 4); r.after = Math.min(...foes.map(e => Math.round(Math.hypot(e.x - h.x, e.y - h.y)))); r.bitAfter = (g.hurtBy.skeleton || 0) - bit0 > 0;
    g.pickups.push({ kind: 'chalk', x: h.x, y: h.y }); step(1);
    h.x += 40; g.pickups.push({ kind: 'chalk', x: h.x, y: h.y }); g.events.length = 0; step(1);
    r.again = [g.chalks, Math.round(g.chalk.x - h.x), +g.chalk.t.toFixed(2), g.fx.some(f => f.type === 'chalkgone'), g.events.filter(v => v === 'chalk').length];
    const lg = S.game, keep = lg.chalk; lg.chalk = { x: lg.hero.x, y: lg.hero.y + 5, t: 5.3, age: 2, n: 1, fxAt: 0 }; updateHud();
    r.hud = document.getElementById('evbar').hidden ? '' : document.getElementById('evtext').textContent; lg.chalk = keep; updateHud();
    const pg = createGame(3, {}); pg.rng = () => 0.62; propFind(pg, pg.hero.x + 90, pg.hero.y);
    r.lantern = pg.pickups.map(p => p.kind).join(); r.sprite = S.renderer.sprite('chalk', 0).width; r.err = err;
    return r;
  });
  check('Обережный мел из фонаря: 8 секунд враги не заходят в круг и не кусают, черта их жжёт, выстрел и шишка рассыпаются о черту, страж проходит; в конце черта вспыхивает и отбрасывает толпу',
    chalkT.got === 1 && chalkT.at[0] === 0 && chalkT.at[1] === 5 && chalkT.at[2] && chalkT.inner >= 26 && chalkT.held.every(d => d >= 26 && d < 32) && chalkT.bites === 0 && chalkT.foes === 6
      && JSON.stringify(chalkT.sear) === '[true,true,true,1]' && chalkT.flung === 5 && chalkT.slow
      && JSON.stringify(chalkT.shots) === '[2,2,0,0]' && chalkT.guard && chalkT.end >= 7.95 && chalkT.end <= 8.05 && !chalkT.left && chalkT.flare > 40
      && chalkT.after < 15 && chalkT.bitAfter && JSON.stringify(chalkT.again) === '[3,0,8,true,1]' && chalkT.hud === 'Меловой круг · 6 с'
      && chalkT.lantern === 'chalk' && chalkT.sprite === 14 && !chalkT.err, JSON.stringify(chalkT));

  // Зарница, the ninth omen: each new level strikes every foe round the hero, bolts run to the nearest, and the hero heals 5
  const gl = await game(() => {
    const S = window.__sr, run = on => {
      const g = createGame(5, {}), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.stats.might = 1; g.stats.crit = -1;
      if (on) g.omens.push('gleam');
      const put = dx => { const e = S.spawnEnemy(g, 'troll', h.x + dx, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; return e; };
      const near = put(30), far = put(150);
      S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.events.length = 0; g.fx.length = 0;
      h.hp = 50; const lv = g.level;
      gainXp(g, g.xpNext - g.xp);
      return { lv: g.level - lv, near: Math.round(1e4 - near.hp), far: Math.round(1e4 - far.hp), hp: h.hp, ev: g.events.includes('gleam'),
        bolts: g.fx.filter(f => f.type === 'zap' && f.fromX !== undefined).length };
    };
    return { on: run(true), off: run(false), icon: /^data:image/.test(S.renderer.iconURL('iOmenGleam', 2)) };
  });
  check('Зарница: новый уровень ранит врагов вокруг героя, молнии бьют ближних, лечит 5 здоровья',
    gl.on.lv === 1 && gl.on.near >= 35 && gl.on.near <= 45 && gl.on.far === 0 && gl.on.hp === 55 && gl.on.ev && gl.on.bolts === 1
      && gl.off.lv === 1 && gl.off.near === 0 && gl.off.hp === 50 && !gl.off.ev && gl.icon, JSON.stringify(gl));
  // Затишье, the tenth omen: once the hero has stood still 0.4 s his weapons quicken by 30% (13 bolts in 10 s instead of
  // 10), with a soft note; on the move nothing changes (own states)
  const lullT = await game(() => {
    const S = window.__sr, run = (on, move) => {
      const g = createGame(4, {}), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.stats.crit = -1;
      if (on) g.omens.push('lull');
      const e = S.spawnEnemy(g, 'troll', h.x + 30, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e6;
      let shots = 0, notes = 0, onAt = null;
      for (let i = 0; i < 600; i++) {
        S.stepGame(g, 1 / 60, move ? { x: Math.cos(i / 30), y: Math.sin(i / 30) } : { x: 0, y: 0 });
        shots += g.events.filter(v => v === 'shoot').length; notes += g.events.filter(v => v === 'lull').length;
        if (g.lullOn && onAt === null) onAt = +g.t.toFixed(2);
        g.events.length = 0;
      }
      return { shots, notes, onAt };
    };
    return { off: run(false, false), still: run(true, false), moving: run(true, true), icon: /^data:image/.test(S.renderer.iconURL('iOmenLull', 2)) };
  });
  check('Затишье: стоишь на месте 0,4 секунды, и оружие бьёт на 30% чаще, звучит тихая нота; на бегу как обычно',
    lullT.off.shots === 10 && lullT.still.shots === 13 && lullT.still.notes === 1 && lullT.still.onAt >= 0.4 && lullT.still.onAt <= 0.45
      && lullT.moving.shots === 10 && lullT.moving.notes === 0 && lullT.moving.onAt === null && lullT.icon, JSON.stringify(lullT));
  // Загнанный зверь, the eleventh omen: under half health the hero hits 30% harder and runs 10% faster, with a growl when
  // it wakes (not again within 4 s while health hovers at the line); above half, or without the omen, nothing changes
  const beastT = await game(() => {
    const S = window.__sr, run = (on, frac) => {
      const g = createGame(6, {}), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.stats.crit = -1; g.weapons.length = 0;
      if (on) g.omens.push('beast');
      const e = S.spawnEnemy(g, 'troll', h.x + 200, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e6;
      h.hp = h.maxHp * frac;
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const growls = g.events.filter(v => v === 'beast').length; g.events.length = 0;
      let dmg = 0; for (let i = 0; i < 400; i++) { const hp0 = e.hp; S.damageEnemy(g, e, 20, 1, 0, 0); dmg += hp0 - e.hp; }
      const x0 = h.x; for (let i = 0; i < 60; i++) S.stepGame(g, 1 / 60, { x: 1, y: 0 });
      const out = { growls, on: g.beastOn, dmg: Math.round(dmg / 400 * 10) / 10, dx: +(h.x - x0).toFixed(2) };
      if (on && frac < 0.5) {   // up over half: off; down again at once: no second growl; 5 s later: it growls again
        g.events.length = 0; h.hp = h.maxHp * 0.6; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); out.up = g.beastOn;
        h.hp = h.maxHp * 0.4; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); out.again = g.events.filter(v => v === 'beast').length;
        h.hp = h.maxHp * 0.6; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.t += 5;
        h.hp = h.maxHp * 0.4; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); out.later = g.events.filter(v => v === 'beast').length;
      }
      return out;
    };
    return { off: run(false, 0.4), high: run(true, 0.6), low: run(true, 0.4), icon: /^data:image/.test(S.renderer.iconURL('iOmenBeast', 2)) };
  });
  check('Загнанный зверь: меньше половины здоровья, и урон +30%, бег +10%, рык один раз; выше половины как обычно',
    beastT.off.growls === 0 && !beastT.off.on && beastT.high.growls === 0 && !beastT.high.on && Math.abs(beastT.high.dmg - beastT.off.dmg) < 0.01 && beastT.high.dx === beastT.off.dx
      && beastT.low.growls === 1 && beastT.low.on && beastT.low.dmg / beastT.off.dmg > 1.27 && beastT.low.dmg / beastT.off.dmg < 1.33
      && Math.abs(beastT.low.dx / beastT.off.dx - 1.1) < 0.005 && beastT.low.up === false && beastT.low.again === 0 && beastT.low.later === 1 && beastT.icon, JSON.stringify(beastT));
  // Охотничий азарт, the twelfth omen: taken, it brings the next elite sooner and elites come every 70 s, not 100; each
  // elite felled is a trophy, +6% damage, 6 of them count; a trophy flies to the hero; without it nothing changes
  const huntT = await game(() => {
    const S = window.__sr, C = S.CONFIG;
    const run = on => {
      const g = createGame(6, { god: true }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = 1e9; g.stats.crit = -1; g.weapons.length = 0;
      g.t = 200; g.nextElite = 300;
      if (on) { g.omenOffer = ['hunt']; takeOmen(g, 0); }
      const soon = Math.round(g.nextElite - g.t), m0 = g.stats.might, ev = [], fx = [];
      const kills = [];
      for (let i = 0; i < 8; i++) {
        const e = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x + 60, h.y)) || g.enemies[g.enemies.length - 1];
        g.events.length = 0; g.fx.length = 0;
        S.killEnemy(g, e);
        ev.push(g.events.filter(v => v === 'trophy' || v === 'trophyfull').join('/') || '-');
        fx.push(g.fx.filter(f => f.type === 'trophy').length);
        kills.push(+(g.stats.might - m0).toFixed(3));
      }
      g.t = g.nextElite + 0.01; const before = g.nextElite; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      return { soon, kills, ev: ev.join(','), fx: fx.join(''), trophies: g.trophies, gap: Math.round(g.nextElite - before) };
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenHunt', 2)), fang: S.renderer.sprite('trophyFang', 0).width };
  });
  check('Охотничий азарт: следующая элита ближе, дальше раз в 70 с; каждая сражённая элита +6% урона, считаются шесть, трофей летит к герою; без знамения как прежде',
    huntT.off.soon === 100 && huntT.off.gap === 100 && huntT.off.trophies === 0 && huntT.off.kills.every(v => v === 0) && huntT.off.fx === '00000000'
      && huntT.on.soon === 70 && huntT.on.gap === 70 && huntT.on.trophies === 8 && huntT.on.kills.join() === '0.06,0.12,0.18,0.24,0.3,0.36,0.36,0.36'
      && huntT.on.ev === 'trophy,trophy,trophy,trophy,trophy,trophy,trophyfull,trophyfull' && huntT.on.fx === '11111111' && huntT.icon && huntT.fang > 4, JSON.stringify(huntT));
  // Без царапины, the thirteenth omen: unhurt, damage grows +4% every 5 s up to +40% (ten sparks); a wound puts it back
  // to nothing and the count starts over; a blow the rowan ward turns aside is no wound; without the omen nothing grows
  const poiseT = await game(() => {
    const S = window.__sr;
    const run = on => {
      const g = createGame(6, { god: false }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.nextElite = 1e9; g.weapons.length = 0; g.stats.regen = 0;
      if (on) { g.omenOffer = ['poise']; takeOmen(g, 0); }
      const m0 = g.stats.might, ev = [], step = sec => { for (let i = 0; i < Math.round(sec * 60); i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^poise/.test(v))); } };
      step(26); const at26 = [g.poise, +(g.stats.might / m0).toFixed(3)];
      step(34); const at60 = [g.poise, +(g.stats.might / m0).toFixed(3)], ev60 = ev.join(); ev.length = 0;
      g.wardN = 1; g.wardT = 10; hurtHero(g, 5, 'skeleton'); const warded = [g.poise, g.wardN];
      h.iframes = 0; g.events.length = 0; hurtHero(g, 5, 'skeleton'); g.events.forEach(v => /^poise/.test(v) && ev.push(v));
      const hurt = [g.poise, +(g.stats.might / m0).toFixed(3), g.poiseBreaks, g.poiseBest, g.fx.filter(f => f.type === 'poisebreak').length];
      ev.length = 0; step(5.1); const again = [g.poise, ev.join()];
      return { at26, at60, ev60, warded, hurt, again };
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenPoise', 2)) };
  });
  check('Без царапины: без ран урон растёт +4% раз в 5 с, до +40%; рана сбрасывает всё и счёт начинается заново; оберег — не рана; без знамения как прежде',
    poiseT.off.at26.join() === '0,1' && poiseT.off.at60.join() === '0,1' && poiseT.off.ev60 === '' && poiseT.off.hurt.join() === '0,1,0,0,0'
      && poiseT.on.at26.join() === '5,1.2' && poiseT.on.at60.join() === '10,1.4'
      && poiseT.on.ev60 === 'poiseup,poiseup,poiseup,poiseup,poiseup,poiseup,poiseup,poiseup,poiseup,poisefull'
      && poiseT.on.warded.join() === '10,0' && poiseT.on.hurt.join() === '0,1,1,10,1' && poiseT.on.again.join() === '1,poiseup' && poiseT.icon, JSON.stringify(poiseT));
  // В гуще, the fourteenth omen: +3% damage for each foe within 70 of the hero, counted 4 times a second, up to +36% (12);
  // a false lantern still asleep doesn't count; packed in all round: one roar, not again within 8 s; without the omen nothing
  const thickT = await game(() => {
    const S = window.__sr;
    const run = on => {
      const g = createGame(6, { god: true }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.nextElite = g.nextSwarm = g.herdT = g.fairyT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0;
      if (on) { g.omenOffer = ['thick']; takeOmen(g, 0); }
      const m0 = g.stats.might, ev = [], foes = [];
      const step = n => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^thick/.test(v))); } };
      const add = (k, d, type = 'skeleton') => { for (let i = 0; i < k; i++) { const a = foes.length * 0.9; const e = S.spawnEnemy(g, type, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d); e.speed = 0; e.dmg = 0; foes.push(e); } };
      add(4, 24); add(3, 110); step(20);
      const four = [g.thick, +(g.stats.might / m0).toFixed(2)];
      const lamp = S.spawnEnemy(g, 'mimic', h.x - 30, h.y - 4); lamp.sleep = true; lamp.state = 'sleep'; step(20); const hidden = [g.thick, lamp.sleep];
      lamp.dead = true; add(11, 30); step(20); const full = [g.thick, +(g.stats.might / m0).toFixed(2), ev.join()];
      for (const e of foes.splice(-6)) e.dead = true; step(20); const fell = g.thick;
      add(6, 30); step(20); const back = [g.thick, ev.join(), g.thickFulls, g.thickBest];
      return { four, hidden, full, fell, back, fx: g.fx.filter(f => f.type === 'thickfull').length };
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenThick', 2)) };
  });
  check('В гуще: +3% урона за каждого врага в круге у героя, до +36%; спящий фонарь-обманка не в счёт; полный круг гудит раз в 8 с; без знамения как прежде',
    thickT.off.four.join() === '0,1' && thickT.off.full.join() === '0,1,' && thickT.off.back.join() === '0,,0,0'
      && thickT.on.four.join() === '4,1.12' && thickT.on.hidden.join() === '4,true' && thickT.on.full.join() === '12,1.36,thickfull' && thickT.on.fell === 9
      && thickT.on.back.join() === '12,thickfull,1,12' && thickT.icon, JSON.stringify(thickT));
  // Иней, the fifteenth omen: 2 s after it is taken and then every 8 s frost runs out from the hero's feet: foes within 75
  // are slowed 3 s (a guardian only 1 s); one at 100 is not, nor a false lantern asleep; without the omen nothing
  const rimeT = await game(() => {
    const S = window.__sr;
    const run = on => {
      const g = createGame(6, { god: true }), h = g.hero, ev = [];
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.nextElite = g.nextSwarm = g.herdT = g.fairyT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0;
      if (on) { g.omenOffer = ['rime']; takeOmen(g, 0); }
      const pin = (type, x, y) => { const e = S.spawnEnemy(g, type, h.x + x, h.y + y); e.speed = 0; e.dmg = 0; return e; };
      const foes = [pin('skeleton', 40, 0), pin('skeleton', -60, 30), pin('skeleton', 100, 0), pin('irongolem', 0, -50), pin('mimic', -30, -4)];
      foes[4].sleep = true; foes[4].state = 'sleep';
      const step = n => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => v === 'rime').map(v => v + '@' + g.t.toFixed(1))); } };
      for (let i = 0; i < 180 && !ev.length; i++) step(1);
      const first = foes.map(e => +(e.slowT || 0).toFixed(1)).join(), by = foes[0].slowBy || '', fx = g.fx.filter(f => f.type === 'rime').length;
      step(60 * 9);
      return { first, by, fx, ev: ev.join(' '), n: g.rimes, slowed: g.rimeSlowed };
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenRime', 2)) };
  });
  check('Иней: через 2 с и потом каждые 8 с от героя расходится иней, враги в 75 замедлены на 3 с, страж на 1 с; дальний и спящий фонарь нет; без знамения ничего',
    rimeT.off.ev === '' && rimeT.off.n === 0 && rimeT.off.first === '0,0,0,0,0'
      && rimeT.on.first === '3,3,0,1,0' && rimeT.on.by === 'ice' && rimeT.on.fx === 1 && rimeT.on.ev === 'rime@2.0 rime@10.0' && rimeT.on.n === 2 && rimeT.on.slowed === 6
      && rimeT.icon, JSON.stringify(rimeT));
  // Место силы, the nineteenth omen: 4 s after it is taken a golden circle lights up 40–70 from the hero (ahead of him
  // while he runs); his feet in it: damage +40%, which stays 5 s after he steps out; it stands 14 s and the next comes 24 s after
  const placeT = await game(() => {
    const S = window.__sr, P = S.CONFIG.omen.place, F = S.CONFIG.bog.foot;
    const run = (on, inp) => {
      const g = createGame(6, { god: true }), h = g.hero, ev = [], r = {};
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.nextElite = g.nextSwarm = g.herdT = g.fairyT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0; g.stats.crit = -1;
      if (on) { g.omenOffer = ['place']; takeOmen(g, 0); }
      const step = (n, i) => { for (let k = 0; k < n; k++) { g.events.length = 0; S.stepGame(g, 1 / 60, i || { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^place/.test(v)).map(v => v + '@' + g.t.toFixed(1))); } };
      for (let k = 0; k < 360 && !g.place; k++) step(1, inp);
      r.n = g.placeN; if (!g.place) { step(60 * 30); r.ev = ev.join(' '); r.might = g.stats.might; return r; }
      const p = g.place, dx = p.x - h.x, dy = (p.y - h.y - F) / P.flat;
      r.d = Math.hypot(dx, dy) >= 40 - 0.01 && Math.hypot(dx, dy) <= 70 + 0.01; r.a = +Math.abs(Math.atan2(dy, dx)).toFixed(2);
      const e = S.spawnEnemy(g, 'skeleton', h.x + 300, h.y); e.hp = e.maxHp = 1e4; e.speed = 0; e.dmg = 0;
      const hit = () => { const a = e.hp; S.damageEnemy(g, e, 10, 0, 0, 0); return Math.round(a - e.hp); };
      r.out = [g.stats.might, hit()].join();
      h.x = p.x; h.y = p.y - F; step(1);
      r.in = [g.placeIn, +g.stats.might.toFixed(2), hit(), g.fx.some(f => f.type === 'placein')].join();
      h.x += 200; step(1); r.left = [g.placeIn, +g.stats.might.toFixed(2)].join();
      step(60 * 5); r.gone = [g.placeLeft, g.stats.might].join();
      for (let k = 0; k < 60 * 30 && g.place; k++) step(1); r.life = +(g.t - 4).toFixed(1);
      step(60 * 12); r.ev = ev.join(' '); r.n2 = g.placeN;
      return r;
    };
    return { off: run(false), on: run(true), run: run(true, { x: 1, y: 0 }), icon: /^data:image/.test(S.renderer.iconURL('iOmenPlace', 2)) };
  });
  check('Место силы: через 4 с в 40–70 шагах загорается золотой круг (у бегущего впереди), в нём урон +40% и ещё 5 с после выхода, потом как было; круг стоит 14 с, следующий через 24 с; без знамения ничего',
    placeT.off.n === 0 && placeT.off.ev === '' && placeT.off.might === 1
      && placeT.on.n === 1 && placeT.on.d && placeT.on.out.split(',')[0] === '1' && +placeT.on.out.split(',')[1] >= 9 && +placeT.on.out.split(',')[1] <= 11
      && /^true,1\.4,1[3-5],true$/.test(placeT.on.in) && placeT.on.left === 'false,1.4' && placeT.on.gone === '0,1' && placeT.on.life >= 13.9 && placeT.on.life <= 14.1
      && placeT.on.ev === 'placeup@4.0 placein@4.0 placeout@9.1 placeup@28.0' && placeT.on.n2 === 2
      && placeT.run.d && placeT.run.a <= 0.81 && placeT.icon, JSON.stringify(placeT));
  // Россыпь, the twentieth omen: a crystal lying 5 s glints; the first foe on it sets off a flash that strikes the foes within
  // 18 for 20 (± the usual spread) and throws them back; the crystal stays, spent, and never flares again; one flying to the
  // hero (magnet) never flares; a crystal grown by a merge ripens anew; without the omen nothing
  const strewT = await game(() => {
    const S = window.__sr;
    const run = on => {
      const g = createGame(9, { god: true }), h = g.hero, ev = [], r = {};
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.nextElite = g.nextSwarm = g.herdT = g.fairyT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0; g.stats.crit = -1;
      if (on) { g.omenOffer = ['strew']; takeOmen(g, 0); }
      g.stats.crit = -1;   // (takeOmen recounts the stats)
      const gem = (dx, dy) => { const o = { x: h.x + dx, y: h.y + dy, v: 1, vx: 0, vy: 0, mag: false, born: g.t }; g.gems.push(o); return o; };
      const foe = (x, y) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.hp = e.maxHp = 1e4; e.speed = 0; e.dmg = 0; e.riseT = 0; return e; };
      const A = gem(90, 0), B = gem(-90, 40), C = gem(0, -95);
      const on1 = foe(A.x, A.y), near = foe(A.x + 12, A.y), far = foe(A.x + 32, A.y);   // one on the crystal, one inside the flash, one outside
      const sideB = foe(B.x + 40, B.y);   // nobody on B: it ripens and waits
      C.mag = true;   // already flying to the hero
      const step = n => { for (let k = 0; k < n; k++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => v === 'strew').map(v => v + '@' + g.t.toFixed(1))); } };
      const hp = e => Math.round(1e4 - e.hp);
      step(60 * 4.9); r.before = [g.strewN, hp(on1), hp(near)].join();
      step(12); r.flare = [g.strewN, hp(on1), hp(near), hp(far), !!A.spent, g.gems.includes(A), g.fx.some(f => f.type === 'strew')].join();
      r.kb = +Math.hypot(near.x - (A.x + 12), near.y - A.y).toFixed(1) > 0;
      step(60 * 3); r.again = [g.strewN, hp(on1)].join();
      sideB.x = B.x; sideB.y = B.y; step(2); r.late = [g.strewN, !!B.spent, hp(sideB) > 0].join();
      A.v = 3; A.born = g.t; A.spent = false; on1.x = A.x + 40; step(1); r.merged = g.strewN;   // as a merge leaves it: ripening anew
      on1.x = A.x; on1.y = A.y; step(60 * 5.2); r.merged2 = g.strewN;
      r.c = !!C.spent; r.ev = ev.join(' ');
      return r;
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenStrew', 2)) };
  });
  check('Россыпь: кристалл, пролежавший 5 с, вспыхивает под первым врагом и ранит врагов в 18 шагах на 18–22 с отбросом, дальний цел; кристалл остаётся, второй раз не вспыхнет; летящий к герою не вспыхивает; выросший при слиянии зреет заново; без знамения ничего',
    strewT.off.ev === '' && strewT.off.flare === '0,0,0,0,false,true,false' && strewT.off.late === '0,false,false'
      && strewT.on.before === '0,0,0' && /^1,(1[89]|2[0-2]),(1[89]|2[0-2]),0,true,true,true$/.test(strewT.on.flare) && strewT.on.kb
      && strewT.on.again.split(',')[0] === '1' && strewT.on.late === '2,true,true' && strewT.on.merged === 2 && strewT.on.merged2 === 3
      && !strewT.on.c && strewT.on.ev.split(' ').length === 3 && /^strew@5\.0/.test(strewT.on.ev) && strewT.icon, JSON.stringify(strewT));
  // Созвездие, the twenty-fourth omen: from 1 s after it is taken a foe felled near the hero leaves a star, at most one in 1.5 s
  // and never within 26 of another or past 95 from him; the fifth closes the figure, and 0.4 s later every foe inside it (and
  // 8 round it) takes 40 × the night's toll, the crystals in it fly to him; an old star goes out after 16 s; a saved run keeps them
  const zodT = await game(() => {
    const S = window.__sr;
    const run = on => {
      const g = createGame(11, {}), h = g.hero, r = { err: '' }, ev = [];
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.omenN = 9; g.stats.crit = -1; g.xpNext = 1e9;
      if (on) { g.omenOffer = ['zodiac']; takeOmen(g, 0); }
      const step = n => { for (let k = 0; k < n; k++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^zod/.test(v))); } };
      const put = (x, y, hp = 1000) => { const e = S.spawnEnemy(g, 'skeleton', h.x + x, h.y + y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = hp; return e; };
      const kill = (x, y) => { const e = put(x, y, 1); g.events.length = 0; damageEnemy(g, e, 1e4, 1, 0, 0); ev.push(...g.events.filter(v => /^zod/.test(v))); }, n = () => g.zodiac ? g.zodiac.stars.length : -1;
      const see = () => { try { S.renderer.draw(g, null, 0.5, 0); } catch (x) { r.err += x.message; } };
      step(30); kill(70, 0); r.early = n(); step(36); kill(70, 0); r.first = n(); kill(0, 70); r.soon = n();
      step(92); kill(60, 10); r.near = n(); kill(110, 0); r.far = n(); kill(10, 70); r.two = n(); see();
      const old = loadRun(saveRun(g)); r.saved = old.zodiac ? old.zodiac.stars.length : -1;
      step(92); kill(-70, 20); step(92); kill(-50, -60); r.four = n(); see();
      const foes = [put(20, 20), put(-30, -20), put(78, 0), put(84, 40), put(-20, 85)], elite = put(10, 45); elite.elite = true;
      g.gems.length = 0; g.gems.push({ x: h.x - 48, y: h.y + 6, v: 1, born: g.t }, { x: h.x + 80, y: h.y - 60, v: 1, born: g.t });
      step(92); kill(40, -60); r.five = n(); r.shut = !!(on && g.zodiac.shut); see(); step(22); r.wait = foes[0].hp; step(4);
      const D = 40 * enemyHpMul(g), hurt = e => +(e.hp < 1000 && Math.abs(1000 - e.hp - D) <= D * 0.12 + 1);
      r.hit = foes.concat(elite).map(hurt).join(''); r.rest = foes.concat(elite).filter(e => e.hp === 1000).length; r.gems = [g.zodGems, g.gems.filter(q => q.mag).length].join('/'); r.fx = g.fx.some(f => f.type === 'zodiac'); see();
      r.n = [n(), g.zodN, g.zodStars, g.zodHits].join(); step(20); see();
      step(92); kill(70, 0); r.next = n(); step(60 * 15); see(); r.lives = n(); step(75); r.gone = n();
      r.ev = ev.join(' ');
      return r;
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenZodiac', 2)), star: S.renderer.sprite('zodStar', 2).width };
  });
  check('Созвездие: сражённые враги оставляют звёзды (не чаще 1,5 с, не ближе 26 друг к другу и не дальше 95 от героя), пятая замыкает фигуру; через 0,4 с она ранит всех внутри и отдаёт кристаллы',
    zodT.off.ev === '' && zodT.off.hit === '000000' && !zodT.off.err && zodT.on.early === 0 && zodT.on.first === 1 && zodT.on.soon === 1 && zodT.on.near === 1 && zodT.on.far === 1 && zodT.on.two === 2 && zodT.on.saved === 2
      && zodT.on.four === 4 && zodT.on.five === 5 && zodT.on.shut && zodT.on.wait === 1000 && zodT.on.hit === '111001' && zodT.on.rest === 2 && zodT.on.gems === '2/2' && zodT.on.fx && zodT.on.n === '0,1,5,4' && zodT.on.next === 1
      && zodT.on.lives === 1 && zodT.on.gone === 0 && zodT.on.ev === 'zodstar1 zodstar2 zodstar3 zodstar4 zodshut zodflare zodstar1' && zodT.icon && zodT.star === 17 && !zodT.on.err, JSON.stringify(zodT));
  // Хвостатая звезда, the twenty-sixth omen: her tail starts behind the hero and turns a quarter in 10 s; a blow on a foe in its
  // light is half as strong again (a guardian a quarter), one beside it is not. Fifty foes felled there (one felled outside does
  // not count), and 0.45 s later the tail goes right round in 1.1 s: eight foes all about him are struck once each and thrown
  // off, one out of its reach is not. Then it turns the other way, and for 4 s no foe counts. A saved run keeps the count
  const cometT = await game(() => {
    const S = window.__sr;
    const run = on => {
      const g = createGame(11, {}), h = g.hero, r = { err: '' }, ev = [];
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.omenN = 9; g.xpNext = 1e9; h.dirX = 1; h.dirY = 0;
      if (on) { g.omenOffer = ['comet']; takeOmen(g, 0); } g.stats.crit = -1; ev.push(...g.events.filter(v => /^comet/.test(v)));
      const step = n => { for (let k = 0; k < n; k++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.stats.crit = -1; ev.push(...g.events.filter(v => /^comet(?!mote|hit)/.test(v))); } };
      const put = (x, y, hp = 1000, type = 'skeleton') => { const e = S.spawnEnemy(g, type, h.x + x, h.y + y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = hp; return e; };
      const blow = e => { const hp = e.hp; damageEnemy(g, e, 100, 1, 0, 0); return Math.round((hp - e.hp) / 25) / 4; }, see = () => { try { S.renderer.draw(g, null, 0.5, 0); } catch (x) { r.err += x.message; } };
      step(2); see(); const L = put(-50, 0), R = put(50, 0), B = put(-60, 10, 1000, 'golem'), many = e => { let n = 0; for (let i = 0; i < 40; i++) { e.hp = 1000; n += blow(e); } return Math.round(n / 40 * 20) / 20; }; B.boss = true;
      r.blow = [many(L), many(R), many(B)].join(); for (const e of [L, R, B]) e.dead = true; const a0 = on ? g.comet.a : 0; step(600); r.turn = on ? Math.round((g.comet.a - a0) * 100) : 0; see();
      const kill = side => { const k = g.comet || { ux: -1, uy: 0 }, e = put(k.ux * 50 * side, k.uy * 50 * side, 1); g.events.length = 0; damageEnemy(g, e, 1e4, 1, 0, 0); ev.push(...g.events.filter(v => /^cometfull/.test(v))); }, n = () => g.comet ? g.comet.n : -1;
      kill(1); kill(-1); r.one = n(); r.saved = (o => o.comet ? o.comet.n : -1)(loadRun(saveRun(g))); see();
      for (let i = 0; i < 49; i++) kill(1); r.full = [n(), !!(on && g.comet.full > 0)].join(); see();
      for (const e of g.enemies) e.dead = true; const ring = [0, 1, 2, 3, 4, 5, 6, 7].map(i => put(Math.cos(i * 0.785) * 60, Math.sin(i * 0.785) * 60)), off = put(215, 0);
      step(20); see(); r.wait = ring.every(e => e.hp === 1000); let k = 0; while (k++ < 80) { step(1); if (k % 8 === 0) see(); }
      const D = 18 * 1.5 * enemyHpMul(g); r.lash = ring.map(e => +(Math.abs(1000 - e.hp - D) <= D * 0.12 + 1)).join('') + '/' + (off.hp === 1000) + '/' + ring.every(e => Math.hypot(e.x - h.x, e.y - h.y) > 66);
      r.after = on ? [g.comet.n, g.comet.dir, g.comet.whip, g.cometN, g.cometHits, g.cometFelled].join() : ''; kill(1); r.rest = n(); step(250); kill(1); r.next = n(); step(30); see(); r.ev = ev.join(' ');
      return r;
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenComet', 2)), star: S.renderer.sprite('cometStar', 2).width };
  });
  check('Хвостатая звезда: в свете хвоста удар в полтора раза сильнее (по стражу на четверть), хвост поворачивается за 40 с; пятьдесят сражённых в нём, и он хлещет кругом каждого по разу и отбрасывает; потом метёт в другую сторону; без знамения ничего',
    JSON.stringify(cometT) === '{"off":{"err":"","blow":"1,1,1","turn":0,"one":-1,"saved":-1,"full":"-1,false","wait":true,"lash":"00000000/true/false","after":"","rest":-1,"next":-1,"ev":""},"on":{"err":"","blow":"1.5,1,1.25","turn":157,"one":1,"saved":1,"full":"50,true","wait":true,"lash":"11111111/true/true","after":"0,-1,-1,1,8,50","rest":0,"next":1,"ev":"cometup cometfull cometwhip"},"icon":true,"star":21}', JSON.stringify(cometT));
  // Распутье, the twenty-fifth omen: 3 s after it is taken a rune stone rises 50 ahead of the hero with three roads; for 1.2 s
  // the signs only show, then the first end his feet reach is his: the sword (12% of his health for +50% damage, 20 s), the
  // coins (6 of them, and 12 foes come) or the heart (+30 health, damage × 0.8 for 10 s); left alone it sinks at 18 s and
  // the next one comes 45 s after the first; a saved run keeps it
  const forkT = await game(() => {
    const S = window.__sr, F = S.CONFIG.omen.fork, foot = S.CONFIG.bog.foot;
    const run = (on, want) => {
      const g = createGame(11, {}), h = g.hero, r = { err: '' }, ev = [];
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.omenN = 9; g.stats.crit = -1; g.xpNext = 1e9; h.hp = 60;
      if (on) { g.omenOffer = ['fork']; takeOmen(g, 0); }
      const step = (n, i) => { for (let k = 0; k < n; k++) { g.events.length = 0; S.stepGame(g, 1 / 60, i || { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^fork/.test(v)).map(v => v + '@' + g.t.toFixed(1))); } };
      const see = () => { try { S.renderer.draw(g, null, 0.5, 0); } catch (x) { r.err += x.message; } };
      const hit = () => Math.round(g.stats.might * 100);
      r.hit0 = hit(); step(178, { x: 1, y: 0 }); see(); r.early = !!g.fork; step(4, { x: 1, y: 0 });
      const k = g.fork; if (!k) { step(60 * 60); r.ev = ev.join(' '); r.hit = hit(); return r; }
      r.at = [Math.round(k.x - h.x), Math.round(k.y - h.y - foot), k.kinds.slice().sort().join('+')].join(); see();
      const old = loadRun(saveRun(g)); r.saved = old.fork ? old.fork.kinds.join() === k.kinds.join() : false;
      const i = Math.max(0, k.kinds.indexOf(want)), [x, y] = forkEnd(k, i), n0 = g.enemies.length;
      h.x = x; h.y = y - foot; step(6); r.raw = k.got;   // too soon: the signs only show yet
      if (!want) h.x += 300;
      step(80); see(); r.got = k.got === i; r.hp = +h.hp.toFixed(1); r.hit = hit(); r.foes = g.enemies.length - n0; r.coins = g.forkCoins >= 18 && g.forkCoins <= 30;
      r.row = forkHud(g) ? forkHud(g)[0] : ''; r.left = [+g.forkMight.toFixed(0), +g.forkWeak.toFixed(0)].join(); see(); step(60); r.gone = !g.fork; see();
      g.enemies.length = 0; step(60 * 21); r.after = hit(); r.gone2 = !g.fork; step(60 * 22); r.n = [g.forkN, g.forkTook].join(); r.ev = ev.join(' ');
      return r;
    };
    return { off: run(false), might: run(true, 'might'), gold: run(true, 'gold'), mend: run(true, 'mend'), left: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenFork', 2)), sign: S.renderer.sprite('forkSign', 1).width };
  });
  check('Распутье: через 3 с в 50 шагах впереди встаёт камень с тремя дорогами; дорога меча даёт +50% урона на 20 с за 12% здоровья, дорога злата 6 монет и 12 врагов, дорога жизни +30 здоровья и слабые удары на 10 с; нетронутый камень уходит, следующий через 45 с',
    forkT.off.ev === '' && forkT.off.hit === forkT.off.hit0 && !forkT.off.err && ['might', 'gold', 'mend', 'left'].every(k => { const r = forkT[k]; return !r.err && !r.early && /^(49|50),0,gold.mend.might$/.test(r.at) && r.saved && r.raw === -1 && r.hit0 === 100 && r.after === 100 && r.gone2 && /^forkup@3\.0 forkripe@4\.2 /.test(r.ev) && / forkup@48\.0$/.test(r.ev); })
      && forkT.might.got && forkT.might.hp === 48 && forkT.might.hit === 150 && forkT.might.foes === 0 && forkT.might.row === 'fork might' && /^(19|20),0$/.test(forkT.might.left) && forkT.might.gone && forkT.might.n === '2,1' && / forkmight@4\.2 forkend@24\.2 /.test(forkT.might.ev)
      && forkT.gold.got && forkT.gold.hp === 60 && forkT.gold.hit === 100 && forkT.gold.foes === 12 && forkT.gold.coins && !forkT.might.coins && forkT.gold.n === '2,1' && / forkgold@4\.2 /.test(forkT.gold.ev)
      && forkT.mend.got && forkT.mend.hp === 90 && forkT.mend.hit === 80 && forkT.mend.row === 'fork mend' && forkT.mend.n === '2,1' && / forkmend@4\.2 forkfree@14\.2 /.test(forkT.mend.ev)
      && !forkT.left.got && forkT.left.hp === 60 && forkT.left.hit === 100 && forkT.left.row === 'fork' && forkT.left.n === '2,0' && / forkgone@20\.2 /.test(forkT.left.ev) && forkT.icon && forkT.sign === 17, JSON.stringify(forkT));
  // Отсрочка, the twenty-third omen: a wound is written down as a debt and falls due in 5 s; each foe felled meanwhile strikes
  // 2% off it, 20% at most; a new wound calls the old debt in at once; the debt can fell him and is kept in a saved run
  const debtT = await game(() => {
    const S = window.__sr;
    const run = on => {
      const g = createGame(11, {}), h = g.hero, r = {}, ev = [];
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.nextElite = g.nextSwarm = g.herdT = g.fairyT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0; g.omenN = 9;
      if (on) { g.omenOffer = ['debt']; takeOmen(g, 0); }
      const step = n => { for (let k = 0; k < n; k++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => /^debt/.test(v))); } };
      const hit = d => { h.iframes = 0; return hurtHero(g, d, 'skeleton'); };
      const kill = n => { for (let k = 0; k < n; k++) { const e = S.spawnEnemy(g, 'slime', h.x + 90, h.y); e.speed = 0; damageEnemy(g, e, 1e4, 1, 0, 0); } };
      const left = () => g.debt ? +g.debt.left.toFixed(2) : null;
      step(2); r.hit = [hit(20), h.hp, left(), g.hurtBy.skeleton || 0].join();
      step(60 * 4 + 54); r.wait = h.hp; step(10); r.due = [h.hp, left(), g.hurtBy.skeleton || 0, g.fx.some(f => f.type === 'debtpay' && f.n === 20)].join();
      hit(20); kill(5); r.five = [h.hp, left()].join(); kill(15); r.most = left(); kill(5); r.more = [left(), g.debtHalves].join();
      const c = loadRun(saveRun(g)); r.saved = c && c.debt ? +c.debt.left.toFixed(2) : null;
      hit(10); r.called = [h.hp, left(), g.debtCalled].join();
      h.hp = 4; step(60 * 6); r.over = [g.over, g.lastHurt].join();
      r.ev = ev.join(' ');
      return r;
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenDebt', 2)) };
  });
  check('Отсрочка: рана отнимает здоровье через 5 с, каждый сражённый враг списывает с неё 2%, не больше 20%; новая рана взыскивает прежнюю сразу; долг может добить и переживает сохранение; без знамения рана бьёт сразу',
    debtT.off.hit === 'true,80,,20' && debtT.off.ev === '' && debtT.on.hit === 'true,100,20,0' && debtT.on.wait === 100 && debtT.on.due === '80,,20,true'
      && debtT.on.five === '80,18' && debtT.on.most === 16 && debtT.on.more === '16,1' && debtT.on.saved === 16 && debtT.on.called === '64,10,1'
      && debtT.on.over === 'true,skeleton' && debtT.on.ev === 'debtpay debtpay' && debtT.icon, JSON.stringify(debtT));
  // Чёрная кошка, the twenty-first omen: 2 s after it is taken (then every 15 s) a black cat runs across the whole screen
  // along a line 30 from the hero toward the nearest foe; a foe on the part she has run (not ahead of her) stumbles and is
  // jinxed for 6 s: every blow on it lands double; once a cat; a guardian is let be; the trail lies 4 s after she is gone
  const catT = await game(() => {
    const S = window.__sr;
    const run = on => {
      const g = createGame(11, { god: true }), h = g.hero, ev = [], r = {};
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.nextElite = g.nextSwarm = g.herdT = g.fairyT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0;
      if (on) { g.omenOffer = ['cat']; takeOmen(g, 0); }
      g.stats.crit = -1;   // (takeOmen recounts the stats)
      const foe = (x, y) => { const e = S.spawnEnemy(g, 'skeleton', h.x + x, h.y + y); e.hp = e.maxHp = 1e4; e.speed = 0; e.dmg = 0; e.riseT = 0; return e; };
      const A = foe(60, 0), B = foe(-70, 40), C = foe(70, 30);
      const step = n => { for (let k = 0; k < n; k++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events.filter(v => v === 'cat' || v === 'cattrip').map(v => v + '@' + g.t.toFixed(1))); } };
      const hit = e => { const h0 = e.hp; damageEnemy(g, e, 10, 1, 0, 0); return Math.round(h0 - e.hp); };
      step(60 * 1.9); r.early = g.catRuns;
      step(12); const c = g.cat; r.up = [g.catRuns, !!c].join();
      if (!c) return r;
      r.line = [+((c.x - h.x) * c.nx + (c.y - h.y) * c.ny).toFixed(1), +c.nx.toFixed(2), Math.abs(c.uy) > 0.99, Math.round(c.len - g.view.h - 20)].join();
      A.x = h.x + 30; A.y = h.y; step(1); r.ahead = [A.jinxT > 0, g.catTrips].join();   // on her line, but she isn't there yet
      A.x = h.x + 60;
      const along = (A.y - c.y) * c.uy + (h.x + 30 - c.x) * c.ux;
      let n = 0; while (g.cat && g.cat.d < along + 5 && n++ < 600) step(1);
      A.x = h.x + 30; step(1);
      r.trip = [A.jinxT > 5.9, A.dazeT > 0.4, g.catTrips, A.catN === g.catRuns, g.fx.some(f => f.type === 'cattrip')].join();
      C.boss = true; C.x = h.x + 30; C.y = h.y + 30; step(1); r.boss = [C.jinxT > 0, g.catTrips].join(); C.boss = false; C.x = h.x + 70;
      A.x = h.x + 60; step(2); A.x = h.x + 30; step(1); r.once = g.catTrips;
      r.dmg = [hit(B), hit(A), g.catCrits].join();
      n = 0; while (g.cat && g.cat.d < g.cat.len && n++ < 600) step(1); const done = g.t;
      while (g.cat && n++ < 1200) step(1); r.trail = +(g.t - done).toFixed(1);
      step(60 * 3); r.after = [A.jinxT > 0, hit(A)].join();
      n = 0; while (g.catRuns < 2 && n++ < 1200) step(1); r.next = +g.t.toFixed(1);
      r.ev = ev.join(' ');
      return r;
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenCat', 2)) };
  });
  check('Чёрная кошка: через 2 с после знамения кошка бежит через весь экран в 30 шагах от героя к ближнему врагу; кто переступит пройденный ею след, спотыкается, и 6 с каждый удар по нему двойной; второй раз за кошку нет, стража не трогает, впереди неё ничего; след лежит 4 с; следующая через 15 с; без знамения кошки нет',
    catT.off.early === 0 && catT.off.up === '0,false' && catT.on.early === 0 && catT.on.up === '1,true'
      && /^30,1,true,0$/.test(catT.on.line) && catT.on.ahead === 'false,0' && catT.on.trip === 'true,true,1,true,true' && catT.on.boss === 'false,1' && catT.on.once === 1
      && /^(9|10|11),(1[89]|2[0-2]),1$/.test(catT.on.dmg) && catT.on.trail === 4 && /^false,(9|10|11)$/.test(catT.on.after) && catT.on.next === 17
      && /^cat@2\.0 cattrip@\d+\.\d cat@17\.0$/.test(catT.on.ev) && catT.icon, JSON.stringify(catT));
  // Колесо года: taken, it is spring (health +1 a second), and every 40 s the season turns: summer damage +25%, autumn
  // experience +30%, winter the foes (not a guardian) at 0.85 pace, then spring again; each turn a burst round the hero and
  // its event; without it nothing turns and nothing changes
  const yearT = await game(() => {
    const S = window.__sr, Y = S.CONFIG.omen.year, r = {};
    const mk = () => { const g = createGame(4, { map: 'forest' }); g.spawnAcc = -1e9; g.propT = g.starT = g.fairyT = g.herdT = g.thiefT = g.traderT = g.altarT = g.thunderT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; S.CONFIG.omen.at = []; return g; };
    const g = mk(), h = g.hero, ev = [], step = n => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const e of g.events) if (e === 'yearturn') ev.push(g.yearSeason + '@' + Math.round(g.yearT)); } };
    const base = [g.stats.regen, g.stats.might, g.stats.growth];
    g.omenOffer = ['year']; g.events.length = 0; takeOmen(g, 0); if (g.events.includes('yearturn')) ev.push('0@0');
    const at = () => [g.yearSeason, +(g.stats.regen - base[0]).toFixed(2), +(g.stats.might - base[1]).toFixed(2), +(g.stats.growth - base[2]).toFixed(2)].join();
    r.spring = at(); r.burst = g.fx.some(f => f.type === 'yearturn' && f.n === 0);
    h.hp = h.maxHp - 30; g.god = false; const hp0 = h.hp, want = Math.round(g.stats.regen * 10); step(60 * 10); r.heal = Math.round(h.hp - hp0) - want; g.god = true;
    step(60 * 30 + 1); r.summer = at();
    step(60 * 40); r.autumn = at();
    const pace = boss => { const e = S.spawnEnemy(g, 'skeleton', h.x + 70, h.y); e.dmg = 0; e.speed = 30; e.boss = boss; const x0 = e.x; step(30); const d = x0 - e.x; e.dead = true; return d; };
    const fa = pace(false), ba = pace(true);
    step(60 * 40 - 60); r.winter = at(); const fw = pace(false), bw = pace(true);
    r.chill = [+(fw / fa).toFixed(2), +(bw / ba).toFixed(2)].join();
    step(60 * 40 - 60); r.again = at(); r.turns = g.yearTurns; r.ev = ev.join(' ');
    const n = mk(); for (let i = 0; i < 60 * 45; i++) S.stepGame(n, 1 / 60, { x: 0, y: 0 }); r.none = [n.yearSeason, n.yearTurns].join();
    r.icon = /^data:image/.test(S.renderer.iconURL('iOmenYear', 2));
    return r;
  });
  check('Колесо года: взято, и стоит весна (здоровье +1 в секунду); каждые 40 с время года сменяется: лето урон +25%, осень опыта +30%, зима враги (не страж) на 15% медленнее, потом снова весна; без знамения ничего не меняется',
    yearT.spring === '0,1,0,0' && yearT.burst && yearT.heal === 0 && yearT.summer === '1,0,0.25,0' && yearT.autumn === '2,0,0,0.3' && yearT.winter === '3,0,0,0'
      && /^0\.8[4-6],1$/.test(yearT.chill) && yearT.again === '0,1,0,0' && yearT.turns === 5 && yearT.ev === '0@0 1@40 2@80 3@120 0@160' && yearT.none === '-1,0' && yearT.icon, JSON.stringify(yearT));
  // Разбег, the sixteenth omen: every second run without a stop is +2% damage, up to +30% at 15 s; a pause shorter than 0.4 s
  // keeps it (and adds nothing), a longer stand loses it all with a scuff of dust; held by roots he keeps it; a dash counts
  // as running; full, it whooshes once; without the omen nothing
  const rushT = await game(() => {
    const S = window.__sr;
    const run = on => {
      const g = createGame(8, { god: true }), h = g.hero, ev = [];
      g.spawnAcc = -1e9; g.propT = g.starT = g.nextBoss = g.nextElite = g.nextSwarm = g.herdT = g.fairyT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0;
      if (on) { g.omenOffer = ['rush']; takeOmen(g, 0); }
      const m0 = g.stats.might, mt = () => Math.round((g.stats.might - m0) * 100);
      const step = (sec, inp) => { for (let i = 0; i < Math.round(sec * 60); i++) { g.events.length = 0; S.stepGame(g, 1 / 60, inp); ev.push(...g.events.filter(v => /^rush/.test(v) && v !== 'rushup')); if (g.events.includes('rushfull')) r.fullFx = g.fx.some(f => f.type === 'rushfull'); } };
      const r = { fullFx: false };
      step(5.05, { x: 1, y: 0 }); r.five = [g.rush, mt()].join();
      step(0.3, { x: 0, y: 0 }); r.breath = [g.rush, mt()].join();
      step(1, { x: 1, y: 0 }); r.six = g.rush;
      h.snareT = 2; step(1.5, { x: 1, y: 0 }); r.rooted = g.rush; h.snareT = 0;
      step(0.05, { x: 0, y: 1 }); step(0.05, { x: 0, y: 1, dash: true }); step(0.3, { x: 0, y: 0 }); r.dash = g.rush;   // a dash and its glide count as running
      step(10, { x: -1, y: 0.4 }); r.full = [g.rush, mt(), g.rushFulls, r.fullFx].join();
      g.rushHoldTo = g.t + 1.5; step(1.2, { x: 0, y: 0 }); r.held = g.rush;   // after a card or the pause (main.js sets the hold) the thumb has 1.5 s
      step(0.5, { x: 0, y: 0 }); r.lost = [g.rush, mt(), g.rushDrops, g.fx.some(f => f.type === 'rushdrop')].join();
      r.ev = ev.join(); return r;
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenRush', 2)) };
  });
  check('Разбег: каждая секунда бега без остановки +2% урона, до +30% за 15 с; короткая передышка и окно карточек не сбивают, долгая стоянка гасит всё; корни держат; рывок считается бегом; без знамения ничего',
    rushT.off.five === '0,0' && rushT.off.full.startsWith('0,0,0') && rushT.off.ev === ''
      && rushT.on.five === '5,10' && rushT.on.breath === '5,10' && rushT.on.six === 6 && rushT.on.rooted === 6 && rushT.on.dash >= 6 && rushT.on.dash <= 7
      && rushT.on.full === '15,30,1,true' && rushT.on.held === 15 && rushT.on.lost === '0,0,1,true' && rushT.on.ev === 'rushfull,rushdrop' && rushT.icon, JSON.stringify(rushT));
  // Тень-спутница: the hero walks past a foe; 0.7 s behind him his shade walks over it and claws it once (18 × the foes'
  // health toll, ~1.0 this early, ± 10%; it reaches the foe's edge a little before the hero's spot, so ~0.5 s after him);
  // a foe off his way is untouched; standing still, the shade comes to his feet and claws a foe touching him once in
  // 0.5 s; a guardian takes half; without the omen nothing
  const umbraT = await game(() => {
    const S = window.__sr;
    const run = on => {
      const g = createGame(8, { god: true }), h = g.hero, hits = [];
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.stats.crit = -1; g.xpNext = 1e9;
      if (on) { g.omenOffer = ['umbra']; takeOmen(g, 0); }
      const dummy = (x, y, type = 'skeleton') => { const e = S.spawnEnemy(g, type, x, y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; return e; };
      const step = (sec, inp, each) => { for (let i = 0; i < Math.round(sec * 60); i++) { g.events.length = 0; S.stepGame(g, 1 / 60, inp); if (g.events.includes('umbrahit')) hits.push(+g.t.toFixed(2)); if (each) each(); } };
      const way = dummy(h.x + 30, h.y - 9), aside = dummy(h.x + 30, h.y + 30);
      let passed = null;
      step(1.4, { x: 1, y: 0 }, () => { if (passed === null && h.x >= way.x) passed = g.t; });
      step(2, { x: 0, y: 0 });
      const r = { lag: hits.length ? +(hits[0] - passed).toFixed(2) : null, way: Math.round(1e4 - way.hp), aside: Math.round(1e4 - aside.hp), walkHits: hits.length };
      way.dead = aside.dead = true; hits.length = 0;
      const near = dummy(h.x + 8, h.y); step(1.6, { x: 0, y: 0 }); r.still = hits.length; r.near = Math.round(1e4 - near.hp); near.dead = true;
      const boss = dummy(h.x - 9, h.y, 'golem'); boss.slamCd = boss.throwCd = 1e9; step(0.25, { x: 0, y: 0 }); r.boss = Math.round(1e4 - boss.hp);
      r.count = [g.umbraHits, g.umbraKills].join(); r.path = g.umbraPath.length;
      return r;
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenUmbra', 2)) };
  });
  check('Тень-спутница (знамение): тень идёт путём героя чуть позади и ранит врага на пути один раз на 18; врага в стороне не трогает; у стоящего героя тень у ног и ранит соседа раз в 0,5 с; стражу вполовину; без знамения ничего',
    umbraT.off.way === 0 && umbraT.off.aside === 0 && umbraT.off.still === 0 && umbraT.off.near === 0 && umbraT.off.boss === 0 && umbraT.off.path === 0
      && umbraT.on.lag >= 0.4 && umbraT.on.lag <= 0.65 && umbraT.on.way >= 16 && umbraT.on.way <= 22 && umbraT.on.aside === 0 && umbraT.on.walkHits === 1
      && umbraT.on.still >= 3 && umbraT.on.still <= 4 && umbraT.on.near >= 48 && umbraT.on.near <= 88 && umbraT.on.boss >= 8 && umbraT.on.boss <= 11
      && umbraT.on.path > 35 && umbraT.on.path < 55 && umbraT.icon, JSON.stringify(umbraT));
  // Свет фонарей (знамение): taking it lights a lantern within 2 s; lanterns come about twice as often and up to three
  // stand at once (two without it); every lantern holds a find, never gold or a crystal, and each is counted; a lantern
  // lit chimes; the icon is drawn; without the omen as before (a low roll gives gold)
  const lampsT = await game(() => {
    const S = window.__sr;
    const run = on => {
      const g = createGame(8, { god: true }), h = g.hero, r = {};
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'propT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9;
      if (on) { g.omenOffer = ['lamps']; takeOmen(g, 0); }
      r.first = +g.propT.toFixed(2);
      let chimes = 0, lit = 0;
      const lamps = () => g.props.length + g.enemies.filter(e => e.sleep && !e.dead).length;
      const step = (sec, clear) => { for (let i = 0; i < Math.round(sec * 60); i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); chimes += g.events.filter(v => v === 'lampup').length; if (clear) { lit += lamps(); g.props.length = 0; g.enemies = g.enemies.filter(e => !e.sleep); } } };
      step(2.05); r.early = lamps();
      g.props.length = 0; step(240, true); r.lit = lit;   // taken away as they come: the cap never binds
      step(90); r.cap = g.props.length;   // a false lantern is a foe, not one of the props
      g.props.length = 0; g.enemies.length = 0; g.pickups.length = 0;
      const gems0 = g.gems.length, kinds = [];
      for (const roll of [0.01, 0.05, 0.12, 0.2, 0.3, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8, 0.9, 0.99]) {
        const pr = { id: g.nextId++, prop: true, x: h.x + 60, y: h.y, r: 5, dead: false, seed: 0.5 }; g.props.push(pr);
        const rng = g.rng; let n = 0; g.rng = () => (n++ === 0 ? roll : rng()); S.damageEnemy(g, pr, 1, 0, 0, 0); g.rng = rng;
        kinds.push(g.pickups.length ? g.pickups[g.pickups.length - 1].kind : g.gems.length > gems0 ? 'gem' : '-'); g.pickups.length = 0; g.gems.length = gems0;
      }
      r.kinds = kinds.join(); r.finds = g.lampFinds; r.chimes = chimes;
      return r;
    };
    return { off: run(false), on: run(true), icon: /^data:image/.test(S.renderer.iconURL('iOmenLamps', 2)) };
  });
  check('Свет фонарей (знамение): первый фонарь через 2 с, фонари вдвое чаще, до трёх сразу; в каждом находка без золота и кристалла, находки считаются; без знамения как раньше',
    lampsT.off.first > 2 && lampsT.off.early === 0 && lampsT.off.cap === 2 && lampsT.off.finds === 0 && lampsT.off.chimes === 0 && lampsT.off.kinds.startsWith('coin')
      && lampsT.on.first <= 2 && lampsT.on.early === 1 && lampsT.on.cap === 3 && lampsT.on.lit >= lampsT.off.lit * 1.6 && lampsT.on.lit <= lampsT.off.lit * 2.6
      && !/coin|gem|-/.test(lampsT.on.kinds) && new Set(lampsT.on.kinds.split(',')).size >= 6 && lampsT.on.finds === 13 && lampsT.on.chimes >= lampsT.on.lit && lampsT.icon, JSON.stringify(lampsT));
  // Ветродуй (Поющие пески): ready, he fills his cheeks 0.9 s with the wedge aimed at the hero, then blows 1.1 s: a hero
  // standing in it is pushed away (out past its end) and stung once; one who stepped aside out of the wedge is neither;
  // a second blower waits out the first one's pause; the poses have sprites (own states)
  const blowT = await game(() => {
    const S = window.__sr, run = mode => {
      const g = createGame(5, { map: 'dunes' }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; h.hp = h.maxHp = 1e4;
      const e = S.spawnEnemy(g, 'blower', h.x + 60, h.y); e.blowCd = 0; e.speed = 0;
      const two = mode === 'two' ? S.spawnEnemy(g, 'blower', h.x - 60, h.y) : null; if (two) { two.blowCd = 0; two.speed = 0; }
      const ev = [], x0 = h.x, y0 = h.y; let ang = null, look = [];
      for (let i = 0; i < 60 * 4.3; i++) {
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        for (const k of g.events) if (/^blow/.test(k)) ev.push(k + '@' + (g.t - 1 / 60).toFixed(2));
        if (g.events.includes('blowtell') && ang === null) { ang = +e.blowA.toFixed(2); look.push(e.spr); }
        if (g.events.includes('blow')) { look.push(e.spr); if (mode === 'aside') h.y += 45; }
        g.events.length = 0;
      }
      return { ev: ev.join(), ang, look: look.join(), pushed: Math.round(x0 - h.x), dy: Math.round(h.y - y0), lost: +(1e4 - h.hp).toFixed(1), hits: g.blowHits, blows: g.blows, by: Math.round(g.blownBy) };
    };
    return { plain: run('plain'), aside: run('aside'), two: run('two'),
      sprites: [S.renderer.spriteSize('blower').h, S.renderer.spriteSize('blowerTell').h, S.renderer.spriteSize('blowerBlow').h].join() };
  });
  check('Ветродуй: надувает щёки, дует по клину и относит героя прочь, жалит раз; ушедшего вбок не трогает; второй ждёт паузу',
    blowT.plain.ev === 'blowtell@0.00,blow@0.90,blowhit@0.92' && Math.abs(blowT.plain.ang - 3.14) < 0.05 && blowT.plain.look === 'blowerTell,blowerBlow'
      && blowT.plain.pushed >= 28 && blowT.plain.pushed <= 45 && blowT.plain.dy === 0 && blowT.plain.hits === 1 && blowT.plain.lost >= 3 && blowT.plain.lost <= 4.5
      && blowT.aside.pushed === 0 && blowT.aside.hits === 0 && blowT.aside.lost === 0 && blowT.aside.blows === 1
      && /^blowtell@0\.00,blow@0\.90,blowhit@0\.92,blowtell@3\.0\d,blow@3\.9\d,blowhit@3\.9\d$/.test(blowT.two.ev) && blowT.sprites === '25,25,25', JSON.stringify(blowT));
  // Каторжник (ruins): close to the hero he winds his ball up 0.9 s (his own look), then whirls it 2.2 s round himself on
  // a ring 30 out: a hero standing on the ring is struck twice (13 a blow), one hugging him or standing past the ring is
  // not; the ball strikes each of his own kin it passes once a whirl; then he reels 1.5 s, taking half again the damage;
  // a second convict waits 4 s from the first one's start, past his whirl; the poses have sprites
  const convT = await game(() => {
    const S = window.__sr, run = mode => {
      const g = createGame(5, { map: 'ruins' }), h = g.hero;
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; h.hp = h.maxHp = 1e4; g.rng = () => 0.5;
      const at = { ring: 30, hug: 12, out: 46, kin: 46, two: 30 }[mode];
      const e = S.spawnEnemy(g, 'convict', h.x + at, h.y); e.whirlCd = 0; e.speed = 0;
      const two = mode === 'two' ? S.spawnEnemy(g, 'convict', h.x - 40, h.y) : null; if (two) { two.whirlCd = 0; two.speed = 0; }
      const kin = mode === 'kin' ? S.spawnEnemy(g, 'skeleton', h.x + at + 30, h.y) : null; if (kin) { kin.speed = 0; kin.hp = kin.maxHp = 500; }
      const ev = [], look = []; let hit0 = null, frail = null;
      for (let i = 0; i < 60 * 6; i++) {
        if (kin) { kin.x = h.x + at + 30; kin.y = h.y; }
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        for (const k of g.events) if (/^whirl(up|hit|foe)?$|^dizzy$/.test(k)) ev.push(k + '@' + (g.t - 1 / 60).toFixed(2));
        if (g.events.includes('whirlup') || g.events.includes('dizzy')) look.push(e.spr);
        if (g.events.includes('whirlhit') && hit0 === null) hit0 = +(1e4 - h.hp).toFixed(1);
        if (e.state === 'dizzy' && frail === null) { const hp = e.hp; S.damageEnemy(g, e, 10, 0, 0, 0); frail = +(hp - e.hp).toFixed(1); }
        g.events.length = 0;
      }
      return { ev: ev.join(), look: look.join(), hits: g.whirlHits, hit0, lost: +(1e4 - h.hp).toFixed(1), foes: g.whirlFoes, kin: kin ? 500 - kin.hp : null, frail, whirls: g.whirls };
    };
    return { ring: run('ring'), hug: run('hug'), out: run('out'), kin: run('kin'), two: run('two'),
      sprites: ['convict', 'convictSpin', 'convictDizzy', 'ironBall'].map(n => S.renderer.spriteSize(n).h).join() };
  });
  check('Каторжник: раскручивает ядро, бьёт героя на кольце, но не того, кто прижался или ушёл за кольцо; задевает своих; потом шатается и получает больше; второй ждёт',
    /^whirlup@0\.00,whirl@0\.90,whirlhit@1\.\d\d,whirlhit@2\.\d\d,dizzy@3\.1\d$/.test(convT.ring.ev) && convT.ring.look === 'convictSpin,convictDizzy' && convT.ring.hit0 === 13 && convT.ring.lost === 26
      && convT.hug.hits === 0 && convT.hug.lost === 0 && convT.out.hits === 0 && convT.out.lost === 0 && convT.out.whirls === 1
      && convT.kin.foes === 1 && convT.kin.kin === 35 && convT.ring.frail === 15
      && /^whirlup@0\.00,whirl@0\.90,.*dizzy@3\.1\d,whirlup@4\.0\d,whirl@4\.9\d/.test(convT.two.ev) && convT.two.whirls === 2 && convT.sprites === '28,28,28,10', JSON.stringify(convT));
  // Пыльник (dunes) zigzags as it comes, like a bat, but stays on the sand (`whirl`, a funnel takes it); the convict's ball
  // has a name of its own (`chainBall`): sharing `whirl` once made sandlings walk straight at the hero and gave their page
  // a blank «Ядро» row
  const sandT = await game(() => {
    const S = window.__sr, g = createGame(5, { map: 'dunes' }), h = g.hero;
    for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
    g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; h.hp = h.maxHp = 1e4;
    const e = S.spawnEnemy(g, 'sandling', h.x + 70, h.y), y0 = e.y; let dev = 0;
    for (let i = 0; i < 60; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.events.length = 0; dev = Math.max(dev, Math.abs(e.y - y0)); }
    return { dev: +dev.toFixed(1), closer: +(70 - (e.x - h.x)).toFixed(1), ball: e.bx === undefined && !S.ENEMIES.sandling.chainBall, flag: S.ENEMIES.sandling.whirl === true && !S.ENEMIES.convict.whirl && !!S.ENEMIES.convict.chainBall };
  });
  check('Пыльник петляет на подходе и не носит ядра Каторжника; в бестиарии строка «Ядро» только у Каторжника',
    sandT.dev > 2 && sandT.closer > 10 && sandT.ball && sandT.flag && beastHurt.ballRows.sandling === '' && /^Ядро:кружит на 30 шагов, бьёт на 13/.test(beastHurt.ballRows.convict),
    JSON.stringify({ ...sandT, rows: beastHurt.ballRows }));
  // Кварцевый звонарь (mines): he raises his fork (his own look) for 0.9 s, strikes it, and a ring runs out from his feet;
  // a hero 50 off who stands outside its openings is struck once for 7; one who steps onto a lane lets it by; a dash
  // carries him through; a second ringer near him waits out the first one's pause before he rings
  const ringT = await game(() => {
    const S = window.__sr, run = mode => {
      const g = createGame(5, { map: 'mines' }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.caveT = 1e9; g.weapons.length = 0;
      const e = S.spawnEnemy(g, 'ringer', h.x + 50, h.y); e.ringCd = 0;
      const two = mode === 'two' ? S.spawnEnemy(g, 'ringer', h.x - 50, h.y) : null; if (two) two.ringCd = 0;
      const ev = [], t0 = g.t, hp0 = h.hp; let z = null, look = null;
      for (let i = 0; i < 60 * 3; i++) {
        e.x = h.x + 50; e.y = h.y; if (two) { two.x = h.x - 50; two.y = h.y; }
        if (e.state === 'tell' && !look) look = e.spr;
        if (z && mode === 'lane' && !z.moved) {   // step onto the lane nearest to where he stands, 50 from the ringer
          const cur = Math.PI; let best = 0, bd = 9;
          for (let k = 0; k < z.n; k++) { const a = z.off + k * Math.PI * 2 / z.n, dd = Math.abs(((a - cur) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); if (dd < bd) { bd = dd; best = a; } }
          h.x = z.x + Math.cos(best) * 50; h.y = z.y + Math.sin(best) * 50 - S.CONFIG.bog.foot; z.moved = true;
        }
        if (z && mode === 'dash' && Math.abs(z.R - 50) < 10) h.dashT = 0.05;
        g.events.length = 0;
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        if (mode !== 'lane') { h.x = e.x - 50; h.y = e.y; }
        for (const v of g.events) if (/^ring/.test(v)) ev.push(v + '@' + (g.t - t0).toFixed(2));
        z = z || g.hazards.find(q => q.kind === 'ringwave') || null;
      }
      const at = n => { const x = ev.find(v => v.startsWith(n + '@')); return x ? +x.split('@')[1] : -1; };
      return { ev: ev.join(' '), tell: at('ringtell'), wave: +(at('ringwave') - at('ringtell')).toFixed(2), hit: +(at('ringhit') - at('ringwave')).toFixed(2), lost: Math.round(hp0 - h.hp), hits: g.ringHits, by: g.ringGaps, rings: g.rings, look };
    };
    const gz = { off: 0, n: 3, gw: 0.62 };
    return { plain: run('plain'), lane: run('lane'), dash: run('dash'), two: run('two'), gapFn: [ringGap(gz, 0), ringGap(gz, 0.3), ringGap(gz, 0.32), ringGap(gz, Math.PI * 2 / 3 + 0.2), ringGap(gz, Math.PI / 3)].join(),
      sprites: [S.renderer.spriteSize('ringer').h, S.renderer.spriteSize('ringerTell').h].join() };
  });
  check('Кварцевый звонарь: поднял камертон на 0,9 с, ударил, кольцо бьёт стоящего вне просвета на 7 один раз; в просвете и рывком мимо; второй ждёт паузу',
    ringT.plain.ev.split(' ').map(v => v.split('@')[0]).join() === 'ringtell,ringwave,ringhit' && ringT.plain.tell < 0.05 && ringT.plain.wave >= 0.88 && ringT.plain.wave <= 0.94
      && ringT.plain.hit >= 0.68 && ringT.plain.hit <= 0.8 && ringT.plain.lost === 7 && ringT.plain.hits === 1 && ringT.plain.look === 'ringerTell'
      && ringT.lane.lost === 0 && ringT.lane.by === 1 && /ringslip/.test(ringT.lane.ev) && ringT.dash.lost === 0 && ringT.dash.hits === 0
      && ringT.two.rings === 1 && ringT.gapFn === 'true,true,false,true,false' && ringT.sprites === '32,32', JSON.stringify(ringT));
  // Кикимора (marsh): she gathers a clump over her head (her arms-up look), flings it at the feet of a hero who stands; it
  // strikes him and leaves a puddle he wades in (slower), which dries up after 8 s; a hero who walks off while it flies is spared
  const kikiT = await game(() => {
    const S = window.__sr, g = createGame(5, { map: 'marsh', god: true }), h = g.hero;
    g.spawnAcc = -1e9; g.propT = g.starT = g.tideT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0;
    const k = S.spawnEnemy(g, 'kikimora', h.x + 60, h.y - 10); k.muckCd = 0.1; k.dmg = 0;
    const log = [], step = (n, inp) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); for (const v of g.events) if (/^muck/.test(v)) log.push([v, +g.t.toFixed(2)]); } };
    let look = null; for (let i = 0; i < 40 && !look; i++) { step(1); if (k.state === 'gather') look = k.spr; }
    step(60); const ball = g.hazards.find(z => z.kind === 'muckball');
    const r = { look, aim: ball ? +Math.hypot(ball.x - h.x, ball.y - h.y - 5).toFixed(1) : -1 };
    step(60); r.hits = g.muckHits; r.hurt = Math.round(g.hurtBy.kikimora || 0); r.puddle = g.hazards.some(z => z.kind === 'muck'); r.wade = h.wade;
    const x0 = h.x; step(10, { x: 1, y: 0 }); r.mud = +(h.x - x0).toFixed(2); step(60, { x: 0, y: -1 }); r.out = h.wade;
    const x1 = h.x; step(10, { x: 1, y: 0 }); r.dry = +(h.x - x1).toFixed(2);
    const t = (a, b) => { const i = log.findIndex(v => v[0] === a), j = log.findIndex(v => v[0] === b); return i < 0 || j < 0 ? -1 : +(log[j][1] - log[i][1]).toFixed(2); };
    r.gather = t('muckup', 'muckthrow'); r.fly = t('muckthrow', 'muckland');
    k.muckCd = 99; step(60 * 9); r.gone = !g.hazards.some(z => z.kind === 'muck') && !h.wade;   // dried up
    // the next clump: he stands till it is thrown, then walks off up the screen while it flies
    k.muckCd = 0; g.lastMuck = -9; const hits = g.muckHits; let thrown = false;
    for (let i = 0; i < 300 && !thrown; i++) { step(1); thrown = log.some(v => v[0] === 'muckthrow' && v[1] > g.t - 0.02); }
    step(70, { x: 0, y: -1 }); r.dodged = g.muckHits === hits && log.filter(v => v[0] === 'muckland').length === 2;
    r.sprites = S.renderer.sprite('kikimora', 0).width > 10 && S.renderer.sprite('kikimoraHeave', 0).width > 10;
    return r;
  });
  check('Кикимора: набирает ком над головой и швыряет к ногам стоящего, ком бьёт, лужа держит и сохнет, отошедшего не задевает',
    kikiT.look === 'kikimoraHeave' && kikiT.aim < 1 && kikiT.hits === 1 && kikiT.hurt >= 8 && kikiT.puddle && kikiT.wade && !kikiT.out
      && kikiT.mud > 0 && kikiT.mud / kikiT.dry > 0.55 && kikiT.mud / kikiT.dry < 0.65 && Math.abs(kikiT.gather - 0.75) < 0.05 && Math.abs(kikiT.fly - 0.85) < 0.05
      && kikiT.gone && kikiT.dodged && kikiT.sprites, JSON.stringify(kikiT));
  // Бобр-запрудник (marsh): he stops and slaps his tail (his tail-up look); the dam-to-be lies across the hero's way, as far
  // ahead as he will walk in the windup and 26 more; 0.9 s on five logs rise there. The hero walking on leans on it, a
  // mudling coming the other way is held beyond it, a gnat flies over; a dash jumps it; it sinks after 11 s; a fourth
  // dam sends the oldest one under
  const damT = await game(() => {
    const S = window.__sr, g = createGame(5, { map: 'marsh', god: true }), h = g.hero, K = S.ENEMIES.beaver.dam;
    g.spawnAcc = -1e9; g.propT = g.starT = g.tideT = g.wispT = g.thiefT = g.traderT = g.altarT = g.captiveT = 1e9; g.weapons.length = 0;
    const b = S.spawnEnemy(g, 'beaver', h.x - 40, h.y + 10); b.damCd = 0.1; b.dmg = 0;
    const log = [], step = (n, inp) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, inp || { x: 1, y: 0 }); for (const v of g.events) if (/^dam/.test(v)) log.push([v, +g.t.toFixed(2)]); } };
    let look = null, D = null, hx = 0; for (let i = 0; i < 40 && !look; i++) { step(1); if (b.state === 'slap') { look = b.spr; D = b.dam; hx = h.x; } }
    const r = { look, ahead: D ? +(D.x - hx - S.CONFIG.hero.speed * g.stats.speed * K.windup - K.ahead).toFixed(1) : -1, across: D ? +Math.abs(D.ay).toFixed(2) : -1 };
    step(110); const logs = g.mounds.filter(m => m.dam); r.logs = logs.length;
    const t = (a, c) => { const i = log.findIndex(v => v[0] === a), j = log.findIndex(v => v[0] === c); return i < 0 || j < 0 ? -1 : +(log[j][1] - log[i][1]).toFixed(2); };
    r.windup = t('damup', 'dam');
    const dx = logs.length ? logs[0].x : 0;
    r.lean = +(dx - h.x).toFixed(1); r.bump = +g.damBumpT.toFixed(2);
    const mud = S.spawnEnemy(g, 'mudling', dx + 26, h.y), gnat = S.spawnEnemy(g, 'gnat', dx + 26, h.y - 6); mud.dmg = gnat.dmg = 0;
    step(150, { x: 0, y: 0 }); r.held = +(mud.x - dx).toFixed(1); r.over = gnat.x < dx - 4; r.foeT = g.damFoeT > 0.5;
    mud.dead = gnat.dead = true; g.dashCd = 0;
    step(1, { x: 1, y: 0, dash: true }); step(20); r.dash = +(h.x - dx).toFixed(1);
    b.damCd = 99; step(60 * K.life); r.gone = !g.mounds.some(m => m.dam);
    const raise = i => raiseDam(g, { id: 100 + i, ax: 0, ay: 1, logs: [{ x: h.x + 40 + i * 30, y: h.y }] }, K);
    for (let i = 0; i < 4; i++) { raise(i); step(6, { x: 0, y: 0 }); }
    const live = id => g.mounds.some(m => m.dam === id && m.t < m.life - K.sink);
    r.max = [100, 101, 102, 103].map(live).join(',');
    r.sprites = ['beaver', 'beaverSlap', 'damLog'].map(n => S.renderer.sprite(n, 0).width).join(',') + ',' + S.renderer.sprite('damLog', 1).width;
    g.mounds.length = 0;
    return r;
  });
  check('Бобр-запрудник: шлёпает хвостом, запруда встаёт поперёк пути впереди героя, держит его и врагов, гнус пролетает, рывок перескакивает, тонет',
    damT.look === 'beaverSlap' && Math.abs(damT.ahead) < 1 && damT.across > 0.99 && damT.logs === 5 && Math.abs(damT.windup - 0.9) < 0.05
      && damT.lean > 9 && damT.lean < 11 && damT.bump > 0.5 && damT.held > 3 && damT.over && damT.foeT && damT.dash > 10 && damT.gone
      && damT.max === 'false,true,true,true' && damT.sprites === '26,26,14,14', JSON.stringify(damT));
  // Глыба стража: a guardian held 100 off tears a boulder out of the ground 5 s after it comes (0.8 s), hurls it at the
  // feet of a hero who stands (0.95 s in the air), it strikes him once for 60% of the guardian's touch; the next comes
  // 7.65 s later and misses a hero who walks off while it flies; a guardian close by slams instead and never throws
  const boulT = await game(() => {
    const S = window.__sr, G = S.CONFIG.guardThrow;
    const mk = () => { const g = createGame(5, { map: 'forest', god: true }); g.spawnAcc = -1e9; g.nextBoss = g.nextSwarm = g.nextElite = 1e9; g.propT = g.starT = g.fairyT = g.herdT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0; return g; };
    const g = mk(), h = g.hero, e = S.spawnEnemy(g, 'golem', h.x + 100, h.y); e.slamCd = 99;
    const log = [], step = (n, inp, pin = true) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); if (pin) { e.x = h.x + 100; e.y = h.y; } for (const v of g.events) if (/^(heft|hurl|boulder)/.test(v)) log.push([v, +g.t.toFixed(2)]); } };
    let aim = -1;
    for (let i = 0; i < 60 * 7 && !g.boulders; i++) step(1);
    const z = g.hazards.find(z => z.kind === 'boulder');
    if (z) aim = +Math.hypot(z.x - h.x, z.y - h.y - S.CONFIG.bog.foot).toFixed(1);
    step(70);
    const at = v => (log.find(x => x[0] === v) || [0, -1])[1];
    const r = { first: at('heft'), heft: +(at('hurl') - at('heft')).toFixed(2), fly: +(at('boulderland') - at('hurl')).toFixed(2), aim, hits: g.boulderHits,
      hurt: +(g.hurtBy.golem || 0).toFixed(1), want: +(e.dmg * G.mul).toFixed(1), fx: g.fx.some(f => f.type === 'boulderland') || log.some(x => x[0] === 'boulderland') };
    // the second one: he waits till it is hurled, then walks off up the screen while it flies
    let thrown = false;
    for (let i = 0; i < 60 * 9 && !thrown; i++) { step(1); thrown = log.filter(x => x[0] === 'hurl').length === 2; }
    r.gap = +(log.filter(x => x[0] === 'hurl')[1] ? log.filter(x => x[0] === 'hurl')[1][1] - at('hurl') : -1).toFixed(2);
    step(70, { x: 0, y: -1 }); r.dodged = g.boulderHits === 1 && log.filter(x => x[0] === 'boulderland').length === 2;
    // close by it slams, it does not throw
    const g2 = mk(), h2 = g2.hero, e2 = S.spawnEnemy(g2, 'golem', h2.x + 30, h2.y), ev2 = [];
    for (let i = 0; i < 60 * 9; i++) { g2.events.length = 0; S.stepGame(g2, 1 / 60, { x: 0, y: 0 }); e2.x = h2.x + 30; e2.y = h2.y; ev2.push(...g2.events); }
    r.near = [ev2.includes('slamup'), g2.boulders].join();
    return r;
  });
  check('Глыба стража: издали страж вырывает глыбу (0,8 с) и швыряет к ногам стоящего, она бьёт раз на 60% касания; отошедшего не задевает; вблизи страж бьёт по кругу, а не швыряет',
    Math.abs(boulT.first - 5) < 0.1 && Math.abs(boulT.heft - 0.8) < 0.04 && Math.abs(boulT.fly - 0.95) < 0.04 && boulT.aim >= 0 && boulT.aim < 1 && boulT.hits >= 1
      && Math.abs(boulT.hurt - boulT.want) < 0.2 && boulT.fx && Math.abs(boulT.gap - 7.65) < 0.1 && boulT.dodged && boulT.near === 'true,0', JSON.stringify(boulT));
  // Тень по пятам: the shadow walks the hero's path 3 s behind; it rises 3 s into the run; standing still brings it to
  // him (the warning a second before, then a blow); walking back the way he came meets it; a dash goes through; no trial, no shadow
  const heelT = await game(() => {
    const S = window.__sr, mk = ch => { const g = createGame(4, { challenges: ch, map: 'forest' }); g.spawnAcc = -1e9; g.propT = g.starT = g.fairyT = g.herdT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0; return g; };
    const walk = (g, n, x, y) => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, { x, y }); };
    const ev = (g, n, x, y) => { const out = []; for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x, y }); out.push(...g.events.map(v => v + '@' + Math.round(g.t * 100) / 100)); } return out; };
    const a = mk(['heels']), h = a.hero, x0 = h.x;
    walk(a, 150, 1, 0); const early = a.heel;
    walk(a, 90, 1, 0); const lagX = +(h.x - a.heel.x).toFixed(1), riseAge = +a.heel.age.toFixed(2);
    const t0 = a.t, stand = ev(a, 200, 0, 0), near = stand.find(v => v.startsWith('heelnear')), hit = stand.find(v => v.startsWith('heelhit'));
    const r = { early, lagX, riseAge, near: near && +(+near.split('@')[1] - t0).toFixed(2), hit: hit && +(+hit.split('@')[1] - t0).toFixed(2), hp: Math.round(h.hp), hurt: Math.round(a.hurtBy.heels || 0), hits: a.heelHits };
    const b = mk(['heels']); b.god = true; walk(b, 300, 1, 0); b.events.length = 0; const backT = b.t;
    const back = ev(b, 150, -1, 0).find(v => v.startsWith('heelhit')); r.back = back && +(+back.split('@')[1] - backT).toFixed(2);
    const c = mk(['heels']); c.god = true; walk(c, 300, 1, 0);
    let dashHits = 0; for (let i = 0; i < 120; i++) { c.events.length = 0; S.stepGame(c, 1 / 60, { x: -1, y: 0, dash: i === 80 }); if (c.events.includes('heelhit')) dashHits++; }
    r.dashHits = dashHits; r.passed = +(c.hero.x - c.heel.x).toFixed(1);
    const d = mk([]); walk(d, 300, 1, 0); walk(d, 240, 0, 0); r.none = d.heel === null && d.heelHits === 0 && d.trail.length === 0;
    return r;
  });
  check('Тень по пятам: тень идёт следом в 3 секундах, стоишь на месте — сперва кольцо, потом удар; назад той же тропой — встреча, рывок проносит сквозь неё; без испытания тени нет',
    heelT.early === null && Math.abs(heelT.lagX - 174) < 3 && heelT.riseAge > 0.9 && heelT.riseAge < 1.1 && heelT.near > 1.7 && heelT.near < 1.9 && heelT.hit > 2.75 && heelT.hit < 3.05
      && heelT.hurt >= 10 && heelT.hits >= 1 && heelT.back > 1.3 && heelT.back < 1.6 && heelT.dashHits === 0 && heelT.passed < -20 && heelT.none, JSON.stringify(heelT));
  // Голодный край: the bar holds 30 s and stays full for the first 15; then it melts a second a second; a foe feeds 1 s
  // early and a tenth of that at 5:30, an elite 8; under 10 the growl, empty the bites (2 health each half second, in
  // «Раны» as hunger, past a ward); a kill off empty ends them; no trial, no hunger (own states)
  const hungerT = await game(() => {
    const S = window.__sr, C = S.CONFIG.hunger, mk = ch => { const g = createGame(4, { challenges: ch, map: 'forest' }); g.spawnAcc = -1e9; g.propT = g.starT = g.fairyT = g.herdT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0; g.stats.regen = 0; return g; };
    const run = (g, sec) => { const ev = []; for (let i = 0; i < Math.round(sec * 60); i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); } return ev; };
    const foe = (g, elite) => { const e = S.spawnEnemy(g, 'skeleton', g.hero.x + 60, g.hero.y); e.speed = 0; e.dmg = 0; if (elite) S.makeElite(g, e); return e; };
    const a = mk(['hunger']), r = {};
    run(a, 14); r.at14 = +a.full.toFixed(2);
    run(a, 11); r.at25 = +a.full.toFixed(1);
    const f0 = a.full; killEnemy(a, foe(a)); r.early = +(a.full - f0).toFixed(2);
    const t0 = a.t; a.t = 330; const f1 = a.full; killEnemy(a, foe(a)); r.late = +(a.full - f1).toFixed(2); a.t = t0;
    const f2 = a.full; killEnemy(a, foe(a, true)); r.elite = +(a.full - f2).toFixed(1);
    a.full = 11; let ev = run(a, 1.5); r.low = ev.filter(v => v === 'hungerlow').length;
    a.full = 0.5; a.wardN = 3; a.wardT = 30; const hp0 = a.hero.hp; ev = run(a, 2.6);
    r.starving = ev.filter(v => v === 'starving').length; r.bites = ev.filter(v => v === 'starve').length; r.lost = +(hp0 - a.hero.hp).toFixed(1);
    r.inWounds = +(a.hurtBy.hunger || 0).toFixed(1); r.last = a.lastHurt; r.ward = a.wardN; r.starved = a.starved;
    killEnemy(a, foe(a)); ev = run(a, 0.3); r.sated = a.full > 0; r.biteAfter = ev.filter(v => v === 'starve').length;
    const b = mk([]); run(b, 40); r.none = b.full === C.max && b.starved === 0;
    return r;
  });
  check('Голодный край: сытость 15 секунд полна, потом тает; враг кормит, позже меньше, элита сытнее; на пустой полоске голод кусает мимо оберега и попадает в «Раны»; победа кончает голод; без испытания голода нет',
    hungerT.at14 === 30 && Math.abs(hungerT.at25 - 20) < 0.2 && hungerT.early === 1 && hungerT.late === 0.1 && hungerT.elite === 8 && hungerT.low === 1
      && hungerT.starving === 1 && hungerT.bites === 5 && hungerT.lost === 10 && hungerT.inWounds === 10 && hungerT.last === 'hunger' && hungerT.ward === 3 && hungerT.starved === 2.5
      && hungerT.sated && hungerT.biteAfter === 0 && hungerT.none, JSON.stringify(hungerT));
  // Тесный круг: the ring closes 380 → 300 → 230 → 175 → 135 round the start; each step warns 10 s, then closes over 20;
  // outside it the dusk burns (in «Раны» as the trial) from 0.75 s out, every 0.6 s; a shorter graze costs nothing; inside
  // nothing; the evbar counts down; no trial, no ring
  const closeT = await game(() => {
    const S = window.__sr, mk = ch => { const g = createGame(4, { challenges: ch, map: 'forest' }); g.spawnAcc = -1e9; g.propT = g.starT = g.fairyT = g.herdT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0; g.stats.regen = 0; return g; };
    const r = { radii: [0, 165, 180, 190, 400, 760].map(t => Math.round(closeRing(t).r)).join() };
    const a = mk(['closing']); a.god = true; a.t = 155; const evs = [];
    for (let i = 0; i < 40 * 60; i++) { a.events.length = 0; S.stepGame(a, 1 / 60, { x: 0, y: 0 }); evs.push(...a.events.filter(v => /^close/.test(v)).map(v => v + '@' + Math.round(a.t))); if (i === 5 * 60) r.hudWarn = (closeHud(a) || [])[1]; if (i === 20 * 60) r.hudShrink = (closeHud(a) || [])[1]; }
    r.ev = evs.join(' '); r.r = Math.round(a.closeR); r.hudDone = closeHud(a); r.burnsIn = a.closeBurns;
    const b = mk(['closing']), h = b.hero; h.x = b.closeX + 390; h.y = b.closeY; const hp0 = h.hp;
    let first = null; for (let i = 0; i < 120; i++) { S.stepGame(b, 1 / 60, { x: 0, y: 0 }); if (first === null && b.closeBurns) first = +b.t.toFixed(2); }
    Object.assign(r, { first, out: b.closeOut, outT: +b.closeOutT.toFixed(2), burns: b.closeBurns, lost: Math.round(hp0 - h.hp), wound: Math.round(b.hurtBy.closing || 0), last: b.lastHurt });
    const e = mk(['closing']); for (const dx of [390, 370, 390, 370]) { e.hero.x = e.closeX + dx; for (let i = 0; i < 40; i++) S.stepGame(e, 1 / 60, { x: 0, y: 0 }); }
    r.graze = e.closeBurns + '/' + +e.closeOutT.toFixed(2);
    const c = mk(['closing']); c.hero.x = c.closeX + 370; c.hero.y = c.closeY; const hp1 = c.hero.hp;
    for (let i = 0; i < 60; i++) S.stepGame(c, 1 / 60, { x: 0, y: 0 });
    r.inside = c.closeBurns === 0 && !c.closeOut && c.hero.hp === hp1;
    const d = mk([]); d.hero.x = d.closeX + 500; for (let i = 0; i < 60; i++) S.stepGame(d, 1 / 60, { x: 0, y: 0 });
    r.none = d.closeR === 0 && d.closeBurns === 0 && closeHud(d) === null && !(d.hurtBy.closing > 0);
    return r;
  });
  check('Тесный круг: кольцо сжимается 380 → 300 → 230 → 175 → 135, перед каждым шагом 10 секунд предупреждения; за кольцом жжёт (задеть край на миг можно), внутри нет; без испытания кольца нет',
    closeT.radii === '380,380,340,300,230,135' && closeT.ev === 'closewarn@160 closeshrink@170 closed@190' && closeT.r === 300 && closeT.hudWarn === 'Сумрак сомкнётся'
      && closeT.hudShrink === 'Сумрак смыкается' && closeT.hudDone === null && closeT.burnsIn === 0 && closeT.out && closeT.outT > 1.95 && closeT.first > 0.7 && closeT.first < 0.8 && closeT.burns === 3
      && closeT.lost === closeT.wound && closeT.wound >= 17 && closeT.graze === '0/1.33' && closeT.last === 'closing' && closeT.inside && closeT.none, JSON.stringify(closeT));

  // Кровавая луна: the moon rises at 60 s and every 75 s after for 15 s, warned 4 s ahead; under it foes (not guardians)
  // move ×1.4, a foe's blow hurts double (the trial's own harm, as the dusk's, does not) and fallen crystals are worth ×1.5;
  // the evbar counts it; no trial, no moon
  const moonT = await game(() => {
    const S = window.__sr, mk = (ch, t) => { const g = createGame(4, { challenges: ch, map: 'forest' }); g.spawnAcc = -1e9; g.propT = g.starT = g.fairyT = g.herdT = g.thiefT = g.traderT = g.altarT = 1e9; g.weapons.length = 0; g.god = true; g.t = t; return g; };
    const a = mk(['moon'], 50), evs = [], r = {};
    for (let i = 0; i < 86 * 60; i++) { a.events.length = 0; S.stepGame(a, 1 / 60, { x: 0, y: 0 }); evs.push(...a.events.filter(v => /^moon/.test(v)).map(v => v + '@' + Math.round(a.t)));
      if (i === 7 * 60) r.hudWarn = (moonHud(a) || [])[1]; if (i === 15 * 60) r.hudUp = (moonHud(a) || [])[1]; if (i === 40 * 60) r.hudOff = moonHud(a); }
    Object.assign(r, { ev: evs.join(' '), moons: a.moons, up: a.moonUp });
    const run = (t, type) => { const g = mk(['moon'], t); S.stepGame(g, 1 / 60, { x: 0, y: 0 }); const h = g.hero, e = S.spawnEnemy(g, type, h.x + 120, h.y); e.dmg = 0; const x0 = e.x;
      for (let i = 0; i < 30; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); return x0 - e.x; };
    r.fast = +(run(65, 'skeleton') / run(50, 'skeleton')).toFixed(2);
    r.boss = +(run(65, 'golem') / run(50, 'golem')).toFixed(2);
    const gem = t => { const g = mk(['moon'], t); S.stepGame(g, 1 / 60, { x: 0, y: 0 }); dropGem(g, g.hero.x + 60, g.hero.y, 5); return g.gems[g.gems.length - 1].v + '/' + g.moonXp; };
    r.gem = gem(65) + ' ' + gem(50);
    const bite = (t, by) => { const g = mk(['moon'], t); S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.stats.armor = 0; g.wardN = 0; const hp = g.hero.hp; hurtHero(g, 10, by); return Math.round(hp - g.hero.hp); };
    r.bite = [bite(65, 'skeleton'), bite(50, 'skeleton'), bite(65, 'closing')].join();
    const d = mk([], 65); S.stepGame(d, 1 / 60, { x: 0, y: 0 }); dropGem(d, d.hero.x + 60, d.hero.y, 5);
    r.none = !d.moonUp && d.moons === 0 && moonHud(d) === null && d.gems[d.gems.length - 1].v === 5;
    return r;
  });
  check('Кровавая луна: восходит на 60-й секунде и потом раз в 75 секунд на 15 секунд, за 4 секунды предупреждает; под ней враги быстрее в 1,4 раза (стражи нет) и бьют вдвое, кристаллы в полтора раза крупнее; без испытания луны нет',
    moonT.ev === 'moonwarn@56 moonrise@60 moonset@75 moonwarn@131 moonrise@135' && moonT.moons === 2 && moonT.up && moonT.hudWarn === 'Луна восходит' && moonT.hudUp === 'Кровавая луна'
      && moonT.hudOff === null && moonT.fast === 1.4 && moonT.boss === 1 && moonT.gem === '7.5/2.5 5/0' && moonT.bite === '20,10,10' && moonT.none, JSON.stringify(moonT));

  // Матёрые: every 20 s a plain foe stays alive it takes a rank (3 at most): +50% of the health it came with (its wound
  // kept), +10% pace, +50% bite, +20% crystal; a guardian, an elite and a lantern never do; with no trial nothing ages
  const vetT = await game(() => {
    const S = window.__sr, mk = ch => { const g = createGame(4, { challenges: ch, map: 'forest' }); g.spawnAcc = -1e9; g.propT = g.starT = g.fairyT = g.herdT = g.thiefT = g.traderT = g.altarT = g.thunderT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; return g; };
    const g = mk(['seasoned']), h = g.hero, e = S.spawnEnemy(g, 'skeleton', h.x + 150, h.y), b = { hp: e.maxHp, sp: e.speed, dmg: e.dmg, xp: e.xp };
    const boss = S.spawnEnemy(g, 'golem', h.x - 150, h.y), el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x, h.y + 150), 'swift');
    e.hp -= 5; const ev = [];
    for (let i = 0; i < 61 * 60; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); h.x = 0; h.y = 0; for (const o of [e, boss, el]) { o.x = o === e ? 150 : o === boss ? -150 : 0; o.y = o === el ? 150 : 0; }
      if (g.events.includes('rankup')) ev.push(Math.round(g.t) + ':' + e.vet); g.events.length = 0; }
    const r = { ev: ev.join(' '), hp: Math.round(e.hp) + '/' + Math.round(e.maxHp) + '/' + b.hp, sp: +(e.speed / b.sp).toFixed(2), dmg: +(e.dmg / b.dmg).toFixed(2), xp: +(e.xp / b.xp).toFixed(2),
      boss: boss.vet || 0, elite: el.vet || 0, ranks: g.seasonRanks, top: g.seasonTop, fx: g.fx.some(f => f.type === 'rankup') || ev.length === 3 };
    S.damageEnemy(g, e, 1e9, 0, 0, 0); r.felled = g.seasonFelled;
    r.won = checkAchievements(Object.assign(createGame(1, { challenges: ['seasoned'] }), { won: true }), { ach: [], gold: 0 }).includes('wonSeasoned');
    const n = mk([]), e2 = S.spawnEnemy(n, 'skeleton', n.hero.x + 150, n.hero.y); for (let i = 0; i < 25 * 60; i++) { S.stepGame(n, 1 / 60, { x: 0, y: 0 }); e2.x = n.hero.x + 150; e2.y = n.hero.y; }
    r.none = !e2.vet && !e2.age && n.seasonRanks === 0;
    return r;
  });
  check('Матёрые: каждые 20 секунд жизни враг получает ранг (не больше трёх): здоровье +50% (рана остаётся), скорость +10%, укус +50%, опыт +20%; стражи и элита не матереют; без испытания никто',
    vetT.ev === '20:1 40:2 60:3' && vetT.hp === '45/50/20' && vetT.sp === 1.3 && vetT.dmg === 2.5 && vetT.xp === 1.6 && vetT.boss === 0 && vetT.elite === 0 && vetT.ranks === 3 && vetT.top === 1
      && vetT.felled === 1 && vetT.won && vetT.none, JSON.stringify(vetT));
  // Неупокоенные: three in ten of the fallen climb out of the ground half a second later, pale shades at full health and
  // 1.15 times the pace; a shade laid low leaves no crystal and stays down; a guardian or an elite never rises; with no
  // trial nothing does
  const restT = await game(() => {
    const S = window.__sr, mk = ch => { const g = createGame(4, { challenges: ch, map: 'forest' }); g.spawnAcc = -1e9; g.propT = g.starT = g.fairyT = g.herdT = g.thiefT = g.traderT = g.altarT = g.thunderT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; return g; };
    const g = mk(['restless']), h = g.hero, r = {};
    const ref = S.spawnEnemy(g, 'skeleton', h.x + 300, h.y), base = { hp: ref.maxHp }; ref.dead = true;
    for (let i = 0; i < 400; i++) { const e = S.spawnEnemy(g, 'skeleton', h.x + 80, h.y); e.speed = 40; S.damageEnemy(g, e, 1e6, 1, 0, 0); }
    r.due = g.restlessDue; r.mark = g.fx.some(f => f.type === 'restlessmark');
    let ev = false, upAt = -1; const t0 = g.t;
    for (let i = 0; i < 45; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (g.events.includes('restless')) { ev = true; if (upAt < 0) upAt = +(g.t - t0).toFixed(2); } }
    const sh = g.enemies.filter(e => !e.dead && e.restless);
    r.up = g.restlessUp; r.alive = sh.length; r.ev = ev; r.upAt = upAt; r.fx = g.fx.some(f => f.type === 'restless');
    r.rising = sh.every(e => e.riseT > 0); r.hp = +(sh[0].maxHp / base.hp).toFixed(2); r.full = sh.every(e => e.hp === e.maxHp); r.sp = [...new Set(sh.map(e => +(e.speed / 40).toFixed(2)))].join();
    for (const e of sh) e.speed = 0;
    const gv = () => g.gems.reduce((a, x) => a + x.v, 0), gems0 = gv(); for (const e of sh) S.damageEnemy(g, e, 1e6, 1, 0, 0); r.gems = +(gv() - gems0).toFixed(3);
    r.down = g.restlessDown; r.again = g.restlessDue - r.due;
    { const rng = g.rng; g.rng = () => 0;   // even with the luck pinned: not a guardian, not an elite
      const boss = S.spawnEnemy(g, 'golem', h.x - 80, h.y), el = makeElite(g, S.spawnEnemy(g, 'skeleton', h.x, h.y + 80), 'swift');
      const d0 = g.restlessDue; S.damageEnemy(g, boss, 1e9, 1, 0, 0); S.damageEnemy(g, el, 1e9, 1, 0, 0); r.never = g.restlessDue - d0; g.rng = rng; }
    const n = mk([]); for (let i = 0; i < 100; i++) { const e = S.spawnEnemy(n, 'skeleton', n.hero.x + 80, n.hero.y); S.damageEnemy(n, e, 1e6, 1, 0, 0); }
    r.none = n.restlessDue === 0 && n.risers.length === 0;
    r.won = checkAchievements(Object.assign(createGame(1, { challenges: ['restless'] }), { won: true }), { ach: [], gold: 0 }).includes('wonRestless');
    r.icon = !!S.renderer.iconURL('iRestless', 3);
    return r;
  });
  check('Неупокоенные: трое из десяти павших через полсекунды встают из земли бледной тенью с полным здоровьем, в 1,15 раза быстрее; добитая тень не оставляет кристалла и не встаёт; страж и элита не встают никогда; без испытания не встаёт никто',
    restT.due >= 90 && restT.due <= 150 && restT.mark && restT.up === restT.due && restT.alive === restT.due && restT.ev && restT.upAt >= 0.49 && restT.upAt <= 0.53 && restT.fx
      && restT.rising && restT.hp === 1 && restT.full && restT.sp === '1.15' && restT.gems === 0 && restT.down === restT.due && restT.again === 0 && restT.never === 0 && restT.none && restT.won && restT.icon, JSON.stringify(restT));
  // Забытые капканы: old traps are laid out of sight (beyond the corner of the view, within the ring, apart from one
  // another) till 40 lie round about; the hero's feet on one: held 1.5 s and hurt 15, then it opens and is gone; a dash
  // tears free and passes over one; a walker on one is wounded, not held (a guardian too, a bat never);
  // left far behind they go and new ones are laid round where he is; with no trial there are none
  const oldTrapT = await game(() => {
    const S = window.__sr, C = S.CONFIG.snares, F = S.CONFIG.bog.foot;
    const mk = ch => { const g = createGame(4, { challenges: ch, map: 'forest' }); g.spawnAcc = -1e9; g.propT = g.starT = g.fairyT = g.herdT = g.thiefT = g.traderT = g.altarT = g.thunderT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; g.stats.crit = -1; return g; };
    const g = mk(['snares']), h = g.hero, r = {}, step = (n, inp) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); } };
    const wild = () => g.traps.filter(k => k.wild && !k.dead);
    step(300);
    const R0 = Math.hypot(g.view.w, g.view.h) / 2 + C.edge, R1 = R0 + C.ring, fy = () => h.y + F, w = wild();
    r.laid = w.length; r.armed = w.every(k => k.armed);
    r.ring = w.every(k => { const d = Math.hypot(k.x - h.x, k.y - fy()); return d >= R0 - 0.01 && d <= R1 + 0.01; });
    let gap = 1e9; for (const a of w) for (const b of w) if (a !== b) gap = Math.min(gap, Math.hypot(a.x - b.x, a.y - b.y)); r.gap = gap >= C.gap;
    g.traps.length = 0; C.n = 0;   // no more of them while staged
    const put = (x, y) => { const k = { x, y, t: 1, armed: true, wild: true, foe: null, shut: 0, open: 0, bites: 0, dmg: C.foeDmg, hold: C.hold, seed: 0.3 }; k.hold = C.foeHold; g.traps.push(k); return k; };
    let seen = false; put(h.x + 30, fy()); g.snareSeen = false; g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); seen = g.events.includes('snaresee'); r.seen = seen; g.traps.length = 0;
    h.iframes = 0; const hurt0 = (g.hurtBy.snares || 0), k1 = put(h.x, fy());
    g.events.length = 0; S.stepGame(g, 1 / 60, { x: 1, y: 0 });
    r.caught = [g.snaresHero, k1.hero === true, !k1.armed, g.events.includes('snarehero'), +h.snareT.toFixed(2), Math.round((g.hurtBy.snares || 0) - hurt0)].join();
    const x0 = h.x; step(60, { x: 1, y: 0 }); r.held = +(h.x - x0).toFixed(2);
    step(40, { x: 1, y: 0 }); r.free = [h.snareT > 0, k1.open > 0, h.x - x0 > 2].join();
    step(70); r.gone = !g.traps.includes(k1);
    g.dashCd = 0; h.iframes = 0; const k2 = put(h.x, fy()); step(1, { x: 1, y: 0 }); const held2 = h.snareT > 0;
    g.events.length = 0; S.stepGame(g, 1 / 60, { x: 1, y: 0, dash: true }); r.dash = [held2, h.snareT > 0, g.events.includes('unroot')].join(); step(2, { x: 1, y: 0 }); r.dashOpen = k2.open > 0;
    g.traps.length = 0; g.dashCd = 0; S.stepGame(g, 1 / 60, { x: 1, y: 0, dash: true }); const k3 = put(h.x, fy()); step(1, { x: 1, y: 0 }); r.over = k3.armed && g.snaresHero === 2;
    step(70); g.traps.length = 0;
    const e = S.spawnEnemy(g, 'skeleton', h.x + 60, h.y); e.hp = e.maxHp = 1000; const hp0 = e.hp; e.speed = 0; e.dmg = 0; step(1);
    const k4 = put(e.x, e.y + e.r * 0.6); step(1);
    r.foe = [g.snaresFoes, k4.foe === e.id, !(e.trapT > 0), Math.round(hp0 - e.hp) >= 10 && Math.round(hp0 - e.hp) <= 14].join();
    step(1); r.foeOpen = k4.open > 0; step(70); r.foeGone = !g.traps.includes(k4); S.damageEnemy(g, e, 1e6, 1, 0, 0);
    const boss = S.spawnEnemy(g, 'golem', h.x - 90, h.y); boss.speed = 0; boss.dmg = 0; boss.hp = boss.maxHp = 1e5; step(1);
    const k5 = put(boss.x, boss.y + boss.r * 0.6); step(1); r.boss = [k5.armed, boss.hp < 1e5, !(boss.trapT > 0)].join();
    const bat = S.spawnEnemy(g, 'bat', h.x, h.y - 90); bat.speed = 0; bat.dmg = 0; step(1);
    const k6 = put(bat.x, bat.y + bat.r * 0.6); step(1); r.bat = k6.armed;
    C.n = 40; step(300); const near = wild().length;
    h.x += 2000; step(1); r.far = wild().filter(k => Math.hypot(k.x - h.x, k.y - fy()) > R1 + C.drop + 1).length; step(300);
    r.again = [near, wild().length, wild().every(k => Math.hypot(k.x - h.x, k.y - fy()) <= R1 + 0.01)].join();
    const n = mk([]); for (let i = 0; i < 120; i++) S.stepGame(n, 1 / 60, { x: 0, y: 0 }); r.none = n.traps.length;
    r.won = checkAchievements(Object.assign(createGame(1, { challenges: ['snares'] }), { won: true }), { ach: [], gold: 0 }).includes('wonSnares');
    return r;
  });
  check('Забытые капканы: 40 старых капканов лежат за краем вида, в кольце, не теснее 34; герой в капкане стоит 1,5 секунды и ранен на 15, потом капкан раскрывается и пропадает; рывок вырывает и проносит над капканом; пеший враг и страж только ранены, летучую мышь капкан не трогает; далеко позади капканы пропадают и ложатся новые; без испытания капканов нет',
    oldTrapT.laid === 40 && oldTrapT.armed && oldTrapT.ring && oldTrapT.gap && oldTrapT.seen && oldTrapT.caught === '1,true,true,true,1.5,15' && oldTrapT.held < 0.5
      && oldTrapT.free === 'false,true,true' && oldTrapT.gone && oldTrapT.dash === 'true,false,true' && oldTrapT.dashOpen && oldTrapT.over && oldTrapT.foe === '1,true,true,true' && oldTrapT.foeOpen && oldTrapT.foeGone
      && oldTrapT.boss === 'false,true,true' && oldTrapT.bat && oldTrapT.far === 0 && /^40,40,true$/.test(oldTrapT.again) && oldTrapT.none === 0 && oldTrapT.won, JSON.stringify(oldTrapT));

  // Тяжёлая сума: the hero's pace falls with the part of the experience bar filled (× (1 − slow · part)); at `warn` of
  // the bar the tip's event comes, once a pouch; a level-up empties it (pace back, the fx of crystals flying out, counted),
  // and it may warn again; with no trial nothing slows him
  const pouchT = await game(() => {
    const S = window.__sr, C = S.CONFIG.pouch, r = {};
    const mk = ch => { const g = createGame(4, { challenges: ch, map: 'forest' }); g.spawnAcc = -1e9; g.propT = g.starT = g.fairyT = g.herdT = g.thiefT = g.traderT = g.altarT = g.thunderT = 1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true; return g; };
    const run = (ch, part) => { const g = mk(ch), h = g.hero; g.xp = g.xpNext * part; const x0 = h.x; let ev = 0;
      for (let i = 0; i < 60; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 1, y: 0 }); ev += g.events.filter(e => e === 'pouchheavy').length; } return { d: h.x - x0, ev, g }; };
    const base = run(['pouch'], 0), half = run(['pouch'], 0.5), full = run(['pouch'], 0.99), none = run([], 0.99);
    r.pace = [half.d / base.d, full.d / base.d, none.d / base.d].map(v => +v.toFixed(3)).join();
    r.ev = [base.ev, half.ev, full.ev, none.ev].join(); r.slow = +full.g.pouchSlow.toFixed(3); r.noneSlow = none.g.pouchSlow;
    const g = full.g, h = g.hero, lv = g.level; g.events.length = 0; gainXp(g, g.xpNext - g.xp);
    r.drop = [g.level - lv, g.pouchDrops, g.fx.some(f => f.type === 'pouchlight'), +(g.xp / g.xpNext).toFixed(3) < 0.05].join();
    const x0 = h.x; for (let i = 0; i < 60; i++) S.stepGame(g, 1 / 60, { x: 1, y: 0 }); r.after = +((h.x - x0) / base.d).toFixed(3);
    g.xp = g.xpNext * 0.7; g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); r.again = g.events.includes('pouchheavy');
    const n = none.g, lv2 = n.level; gainXp(n, n.xpNext - n.xp + 1); r.noneDrop = [n.level - lv2, n.pouchDrops, n.fx.some(f => f.type === 'pouchlight')].join();
    r.won = checkAchievements(Object.assign(createGame(1, { challenges: ['pouch'] }), { won: true }), { ach: [], gold: 0 }).includes('wonPouch');
    r.slowCfg = C.slow;
    return r;
  });
  const pouchPace = (1 - pouchT.slowCfg * 0.5).toFixed(3) + ',' + (1 - pouchT.slowCfg * 0.99).toFixed(3) + ',1';
  check('Тяжёлая сума: шаг героя × (1 − 0,35 × доля полоски опыта); на 60% подсказка, раз за суму; новый уровень опустошает суму (шаг прежний, кристаллы вылетают), и она может отяжелеть снова; без испытания шаг не тяжелеет',
    pouchT.pace === pouchPace && pouchT.ev === '0,0,1,0' && Math.abs(pouchT.slow - pouchT.slowCfg * 0.99) < 0.01 && pouchT.noneSlow === 0 && pouchT.drop === '1,1,true,true'
      && pouchT.after > 0.97 && pouchT.again && pouchT.noneDrop === '1,0,false' && pouchT.won, JSON.stringify(pouchT));

  // «Око сумрака»: at 22 s and then every 25 s an eye opens round the hero for 2.6 s in three beats, then looks for 1.6 s: a hero
  // who stands is not found and the foes between the lids are struck (14) and dazed; one who walks is struck (15 + a minute's 1)
  // every 0.8 s; a dash is seen too but its own iframes guard him; under the cap, or let go within the first 0.25 s, he is
  // not seen; carried off (in the mortar) neither he nor the foes are; without the trial no eye
  const stareCk = await game(() => {
    const S = window.__sr, C = S.CONFIG.stare, r = {};
    const mk = ch => { const g = createGame(4, { challenges: ch, map: 'forest' }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'stareT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.stats.crit = -1; g.events.length = 0; g.hero.hp = g.hero.maxHp = 500; return g; };
    const step = (g, n, x = 0, dash = false) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x, y: 0, dash: dash && i === 0 }); for (const v of g.events) if (/^stare|^hurt$/.test(v)) ev.push(v); g.events.length = 0; } return ev.join(); };
    const open = g => { let n = 0; while (!g.stare && n < 3000) { step(g, 1); n++; } while (g.stare.st === 'open' && n < 3600) { step(g, 1, 0.5); n++; } return +g.t.toFixed(1); };
    const foe = (g, dx, dy) => { const e = S.spawnEnemy(g, 'skeleton', g.hero.x + dx, g.hero.y + dy); e.hp = e.maxHp = 500; e.speed = 0; e.riseT = 0; return e; };
    const g = mk(['stare']), h = g.hero;
    r.early = [step(g, 1300), g.stare === null].join(); let ev = ''; while (!g.stare) ev += step(g, 1); r.first = [+g.t.toFixed(1), ev].join();
    r.beats = step(g, 155); r.open = g.stare.st; r.look = [step(g, 2), g.stare.st, Math.abs(g.stare.x - h.x) < 1].join();
    const near = foe(g, 40, 0), far = foe(g, 100, 0), up = foe(g, 0, -60), rim = foe(g, 60, 30);
    r.held = step(g, 97); const hit = e => [e.hp, e.dazeT > 0.9].join(); r.foes = [hit(near), hit(far), hit(up), hit(rim)].join(' '); r.n = [g.stares, g.stareSeen, g.stareHits, g.stareTurns, g.stareFoes].join();
    r.hp = h.hp; step(g, 30); r.shut = g.stare === null; r.next = +(g.stareT - g.t).toFixed(0);
    const g2 = mk(['stare']); open(g2); const w = g2.stare; r.walk = step(g2, 97, 1); r.lost = +(500 - g2.hero.hp).toFixed(1); r.by = +(g2.hurtBy.stare || 0).toFixed(1); r.n2 = [g2.stareSeen, g2.stareHits, g2.stareTurns, w.seen].join(); r.dmg = +(C.dmg + C.perMin * 26 / 60).toFixed(1);
    const g3 = mk(['stare']); open(g3); r.late = [step(g3, 14, 1), g3.stare.seen, step(g3, 82), g3.stareTurns].join();
    const g4 = mk(['stare']); open(g4); step(g4, 20); r.dash = [step(g4, 1, 1, true), g4.stare.seen, step(g4, 80), g4.hero.hp].join();
    const g5 = mk(['stare']); open(g5); g5.hatT = 5; g5.stats.hat = 1; r.cap = [step(g5, 60, 1), g5.stare.seen].join();
    const g6 = mk(['stare']); open(g6); foe(g6, 40, 0); g6.hero.fly = { mortar: true, t0: g6.t, end: g6.t + 9, told: false }; r.air = [step(g6, 97, 1), g6.stare.lost, g6.stareTurns].join();
    const g7 = mk([]); step(g7, 1500); r.none = [g7.stare, g7.stares].join();
    const L = loadRun(saveRun(g2)); r.save = L ? [L.stareHits, L.stareT === g2.stareT].join() : 'no';
    r.won = checkAchievements(Object.assign(createGame(1, { challenges: ['stare'] }), { won: true }), { ach: [], gold: 0 }).includes('wonStare');
    r.icon = /^data:image/.test(S.renderer.iconURL('iStare', 3));
    return r;
  });
  check('Око сумрака: раскрывается за три удара и смотрит 1,6 с; кто стоит, того не видит и обжигает врагов меж век; кто идёт, того бьёт; рывок оно видит, но не ранит; под шапкой и в ступе не находит',
    stareCk.early === ',true' && stareCk.first === '22,stareopen' && stareCk.beats === 'starebeat,starebeat' && stareCk.open === 'open' && stareCk.look === 'starelook,look,true' && stareCk.held === 'stareturn,stareshut'
      && stareCk.foes === '484,true 500,false 500,false 500,false' && stareCk.n === '1,0,0,1,1' && stareCk.hp === 500 && stareCk.shut && stareCk.next === 20
      && stareCk.walk === 'stareseen,hurt,starehit,hurt,starehit,stareshut' && Math.abs(stareCk.lost - 2 * stareCk.dmg) < 0.3 && stareCk.lost === stareCk.by && stareCk.n2 === '1,2,0,true' && stareCk.late === ',false,,0'
      && stareCk.dash === 'stareseen,true,stareshut,500' && stareCk.cap === ',false' && stareCk.air === 'stareshut,true,0' && stareCk.none === ',0' && stareCk.save === '2,true' && stareCk.won && stareCk.icon, JSON.stringify(stareCk));
  // «Дырявый пояс»: at 40 s one of his weapons dangles for 1.6 s, then flies 85 behind him (0.7 s in the air) and lies there: it
  // is out of his hands (a fallen axe throws nothing), yet its slot is kept (upgrades and cards still know it). Walkers within
  // 45 stop 17 short of it, an archer goes on after the hero. Within 17 of it he takes it back: 12 to all within
  // 46, a daze, and it works 1.3 times as fast for 5 s; left for 15 s (7, if it is his only one) it flies home without that
  const beltCk = await game(() => {
    const S = window.__sr, C = S.CONFIG.belt, r = {};
    const mk = (ch, ids = ['axe', 'bolt']) => { const g = createGame(4, { challenges: ch, map: 'forest' }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t && k !== 'beltT') g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; for (const id of ids) S.applyUpgrade(g, { kind: 'weapon', id, level: 1 }); g.xpNext = 1e9; g.stats.crit = -1; g.events.length = 0; g.hero.hp = g.hero.maxHp = 500; return g; };
    const step = (g, n, x = 0, y = 0) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x, y }); for (const v of g.events) if (/^belt/.test(v)) ev.push(v); g.events.length = 0; } return ev.join(); };
    const foe = (g, type, dx, dy) => { const e = S.spawnEnemy(g, type, g.hero.x + dx, g.hero.y + dy); e.hp = e.maxHp = 5000; e.riseT = 0; e.dmg = 0; return e; };
    const lie = (g, k = 0) => { g.t = C.first; step(g, 1); g.belt.i = k; let n = 0; while (g.belt.st !== 'lie' && n < 400) { step(g, 1); n++; } return n; };
    const g = mk(['belt']), h = g.hero;
    r.early = [step(g, 2390), g.belt === null].join(); let ev = ''; while (!g.belt) ev += step(g, 1); r.first = [+g.t.toFixed(1), ev, g.belt.st, g.weapons.length].join(); g.belt.i = 0;
    r.slip = step(g, 95); const x0 = h.x; r.fall = [step(g, 4), g.belt.st, g.belt.w.id, x0 - g.belt.x, g.weapons.map(w => w.id).join('+'), armsOf(g).map(w => w.id).join('+')].join();
    r.land = [step(g, 43), g.belt.st].join();
    S.applyUpgrade(g, { kind: 'weapon', id: 'axe', level: 2 }); r.up = [g.belt.w.level, g.weapons.length].join(); let again = 0; for (let i = 0; i < 40; i++) again += getUpgradeChoices(g, 4).filter(c => c.id === 'axe' && c.level < 3).length; r.deck = again;
    const w1 = foe(g, 'skeleton', -127, 0), w2 = foe(g, 'skeleton', -85, 42), far = foe(g, 'skeleton', 90, 0), w4 = foe(g, 'slime', -72, -22), w5 = foe(g, 'slime', -110, -25), arch = foe(g, 'archer', -60, 20); step(g, 5); h.iframes = 1e9;
    r.gape = step(g, 200); const off = e => Math.round(Math.hypot(e.x - g.belt.x, e.y - g.belt.y)); r.stop = [off(w1), off(w2), g.belt.lured, g.beltMost, off(arch) > 20].join(); r.axes = g.projectiles.filter(p => p.kind === 'axe').length;
    const b = g.belt; g.weapons[0].cd = 1e9; g.projectiles.length = 0; const hp = [w1.hp, w2.hp, far.hp]; let n = 0, got = ''; while (g.belt && n < 200) { got += step(g, 1, -1); n++; }
    r.grab = [got, g.belt === null, Math.hypot(h.x - b.x, h.y - b.y) < C.reach, g.weapons.map(w => w.id).join('+'), g.beltGrabs, g.beltHits >= 2, w1.dazeT > 0.8, w2.dazeT > 0.8].join();
    r.hit = [hp[0] - w1.hp, hp[1] - w2.hp].join(); r.dmg = +(C.dmg * enemyHpMul(g)).toFixed(1); r.eager = [g.weapons[0].eagerT, g.weapons[1].eagerT || 0, +(g.beltT - g.t).toFixed(1)].join();
    const ax = g.weapons[0]; ax.cd = 100; step(g, 60); r.rate = +(100 - ax.cd).toFixed(2); r.end = step(g, 241); ax.cd = 100; step(g, 60); r.slow = +(100 - ax.cd).toFixed(2);
    const g2 = mk(['belt']); r.t2 = lie(g2, 1); g2.hero.x += 200; r.home = [step(g2, 899), g2.belt.st, step(g2, 40), g2.belt === null, g2.weapons.map(w => w.id).join('+'), g2.weapons[1].eagerT || 0, g2.beltHome, g2.beltGrabs].join(); r.off = +g2.beltOff.toFixed(1);
    const g3 = mk(['belt'], ['axe']); lie(g3); g3.hero.x += 200; r.alone = [g3.weapons.length, step(g3, 419), step(g3, 40), g3.weapons.length].join();
    const g4 = mk(['belt']); lie(g4); const L = loadRun(saveRun(g4)); r.save = L ? [L.belt.st, L.belt.w.id, L.belt.w.st.dmg > 0, L.weapons.length, armsOf(L).length].join() : 'no';
    const g5 = mk([]); step(g5, 2600); r.none = [g5.belt, g5.belts].join();
    r.won = checkAchievements(Object.assign(createGame(1, { challenges: ['belt'] }), { won: true }), { ach: [], gold: 0 }).includes('wonBelt');
    r.icon = /^data:image/.test(S.renderer.iconURL('iBelt', 3));
    return r;
  });
  check('Дырявый пояс: на 40-й секунде оружие выпадает за спину и не бьёт, гнездо за ним остаётся; враги встают вокруг поглазеть; подобрал: взмах, зеваки оглушены, 5 секунд бьёт в 1,3 раза чаще; не подобрал: вернётся само',
    beltCk.early === ',true' && beltCk.first === '40,beltslip,slip,2' && beltCk.slip === '' && beltCk.fall === 'beltfall,fall,axe,85,bolt,axe+bolt' && beltCk.land === 'beltland,lie' && beltCk.up === '2,1' && beltCk.deck === 0
      && beltCk.gape === 'beltgape' && beltCk.stop === '17,17,4,4,true' && beltCk.axes === 0 && beltCk.grab === 'beltgrab,true,true,axe+bolt,1,true,true,true' && beltCk.hit.split(',').every(v => Math.abs(v - beltCk.dmg) < beltCk.dmg * 0.13 + 1)
      && beltCk.eager === '5,0,14' && beltCk.rate === 1.3 && beltCk.end === 'beltend' && beltCk.slow === 1 && beltCk.home === ',lie,beltback,beltin,true,axe+bolt,0,1,0' && Math.abs(beltCk.off - 16.3) < 0.11
      && beltCk.alone === '0,,beltback,beltin,1' && beltCk.save === 'lie,axe,true,1,2' && beltCk.none === ',0' && beltCk.won && beltCk.icon, JSON.stringify(beltCk));
  // «Пугливые кристаллы»: a second after it falls a crystal grows legs; with the hero closer than his magnet's reach + 30 it
  // runs from him at 36 ± 15% a second (slower than he walks), and goes on till he is 14 further off; after 2.4 s it sits
  // panting for 2.5 s; his magnet takes it as any other; without the trial it lies still
  const shyCk = await game(() => {
    const S = window.__sr, r = {}, ev = [];
    const mk = ch => { const g = createGame(4, { challenges: ch, map: 'forest' }); for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; g.xpNext = 1e9; g.events.length = 0; return g; };
    const step = (g, n, x = 0) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x, y: 0 }); ev.push(...g.events.filter(v => v === 'shyrun')); g.events.length = 0; } };
    const gem = (g, dx) => { const m = dropGem(g, g.hero.x + dx, g.hero.y, 1); m.x = g.hero.x + dx; m.y = g.hero.y; return m; };
    const g = mk(['shy']), h = g.hero, a = gem(g, 60), b = gem(g, 100);
    step(g, 55); r.still = [a.x - h.x, a.run || false, g.shyRuns].join();
    step(g, 20); const x1 = a.x; step(g, 30); r.pace = +((a.x - x1) * 2).toFixed(0); r.run = [a.run, b.run, g.shyRuns, ev.length].join();
    let n = 0; while (a.run && n < 300) { step(g, 1); n++; } const d = Math.hypot(a.x - h.x, a.y - h.y); r.safe = [d > 81 && d < 84, a.pant, b.x - h.x].join();
    // chased by a hero as slow as it is, it runs out of breath and sits
    const g2 = mk(['shy']), c = gem(g2, 60); step(g2, 61); let k = 0; while (!(c.pant > 0) && k < 400) { g2.hero.x = c.x - 60; g2.hero.y = c.y; step(g2, 1); k++; }
    const cx = c.x; step(g2, 60); r.tired = [k > 135 && k < 150, g2.shyTired, c.x === cx, c.run].join(); step(g2, 100); r.up = [c.pant <= 0, c.run].join();
    const g3 = mk(['shy']), e = gem(g3, 62); step(g3, 63); let m = 0; while (g3.gems.length && m < 300) { step(g3, 1, 1); m++; } r.caught = [g3.gems.length, g3.shyCaught, m < 200, g3.xp > 0].join();
    const g4 = mk([]), f = gem(g4, 60); step(g4, 120); r.none = [f.x - g4.hero.x, g4.shyRuns, 'gait' in f].join();
    r.won = checkAchievements(Object.assign(createGame(1, { challenges: ['shy'] }), { won: true }), { ach: [], gold: 0 }).includes('wonShy');
    r.icon = /^data:image/.test(S.renderer.iconURL('iShy', 3));
    return r;
  });
  check('Пугливые кристаллы: через секунду кристалл бежит от подошедшего героя медленнее, чем тот идёт, выдыхается и садится; герой его догоняет; без испытания кристаллы лежат',
    shyCk.still === '60,false,0' && shyCk.pace >= 22 && shyCk.pace <= 42 && shyCk.run === 'true,false,1,1' && shyCk.safe === 'true,0,100' && shyCk.tired === 'true,1,true,false' && shyCk.up === 'true,true'
      && shyCk.caught === '0,1,true,true' && shyCk.none === '60,0,false' && shyCk.won && shyCk.icon, JSON.stringify(shyCk));
  // «Шрамы»: 35% of every wound comes off the greatest health as well (the scars never more than half of it); the health
  // is held under the scarred top, a stat recount keeps the scars, healing fills only up to it; the next level heals them
  // all (the top comes back, the health does not), with its light on the bar; without the trial no scars
  const scarCk = await game(() => {
    const S = window.__sr, r = {};
    const mk = ch => { const g = createGame(4, { challenges: ch, map: 'forest' }); g.spawnAcc = -1e9; g.nextElite = g.nextBoss = g.nextSwarm = 1e9; g.weapons.length = 0; return g; };
    const hit = (g, d) => { g.hero.iframes = 0; hurtHero(g, d, 'skeleton'); };
    const g = mk(['scars']), h = g.hero; g.events.length = 0;
    r.base = [h.maxHp, g.stats.maxHp, g.scar].join();
    hit(g, 20); r.one = [h.hp, +h.maxHp.toFixed(2), +g.scar.toFixed(2)].join();
    hit(g, 20); r.two = [h.hp, +h.maxHp.toFixed(2), +g.scar.toFixed(2), g.events.filter(e => e === 'scar').length].join();
    recalcStats(g); r.recount = [+h.maxHp.toFixed(2), h.hp].join();
    h.hp = 1e3; recalcStats(g); r.clamp = +h.hp.toFixed(2);
    for (let i = 0; i < 12; i++) { hit(g, 30); h.hp = h.maxHp; }
    r.cap = [+g.scar.toFixed(2), +h.maxHp.toFixed(2), +g.scarPeak.toFixed(2), +g.scarSum.toFixed(2)].join();
    h.hp = 40; g.events.length = 0; g.fx.length = 0; const lv = g.level; gainXp(g, g.xpNext - g.xp);
    r.heal = [g.level - lv, g.scar, h.maxHp, h.hp, g.scarHeals, g.events.includes('scarheal'), g.fx.some(f => f.type === 'scarheal')].join();
    gainXp(g, g.xpNext - g.xp); r.again = g.scarHeals;
    const n = mk([]), nh = n.hero; n.hero.iframes = 0; hurtHero(n, 20, 'skeleton'); r.none = [nh.hp, nh.maxHp, n.scar].join();
    const d = mk(['scars']); d.hero.hp = 10; hit(d, 30); r.dead = [d.scar, d.hero.maxHp].join();
    r.won = checkAchievements(Object.assign(createGame(1, { challenges: ['scars'] }), { won: true }), { ach: [], gold: 0 }).includes('wonScars');
    r.icon = /^data:image/.test(S.renderer.iconURL('iScar', 3));
    return r;
  });
  check('Шрамы: 35% раны уходят и из наибольшего здоровья (шрамы не больше половины); пересчёт их хранит, лечение упирается в них; новый уровень сводит все, а здоровье не трогает; без испытания шрамов нет',
    scarCk.base === '100,100,0' && scarCk.one === '80,93,7' && scarCk.two === '60,86,14,2' && scarCk.recount === '86,60' && scarCk.clamp === 86 && scarCk.cap === '50,50,50,50'
      && scarCk.heal === '1,0,100,40,1,true,true' && scarCk.again === 1 && scarCk.none === '80,100,0' && scarCk.dead === '0,100' && scarCk.won && scarCk.icon, JSON.stringify(scarCk));

  // Сумеречное стадо: a lane is marked through the hero, the stags gallop along it and trample foes in the way
  await game(() => { const S = window.__sr, g = S.game, h = g.hero; g.herdT = g.t;
    window.__herdArms = g.weapons.splice(0);   // no blow knocks the slimes off the lane before the stags come
    g.pendingLevels = 0; g.pendingChests = 0; g.offer = null;   // levels and chests stay held since the fire rain (see there)
    for (let i = 0; i < 4; i++) { const e = S.spawnEnemy(g, 'slime', h.x - 30 + i * 20, h.y); e.speed = 0; e.hp = e.maxHp = 1e4; } });
  await wait(600);
  const lane = await game(() => { const g = window.__sr.game; return { marked: !!g.herd && !g.herd.deer, banner: document.getElementById('banner').textContent }; });
  let trampled = 0;
  for (let i = 0; i < 40 && !trampled; i++) { await wait(200); trampled = await game(() => window.__sr.game.trampled); }
  const herdWhy = trampled ? null : await game(() => { const g = window.__sr.game, h = g.hero;   // what held the stags up, if they missed
    return { t: g.t, herd: g.herd && { y: Math.round(g.herd.y - h.y), go: g.herd.go, deer: g.herd.deer && g.herd.deer.length }, left: g.herdLeft, next: g.herdNext,
      offer: !!g.offer, over: g.over, panel: !!document.querySelector('.panel:not(.hidden)'), slimes: g.enemies.filter(e => !e.dead && e.type === 'slime').map(e => [Math.round(e.x - h.x), Math.round(e.y - h.y)]),
      freeze: g.freezeT, proj: g.projectiles.length }; });
  await game(() => { const g = window.__sr.game; g.herd = null; g.herdLeft = 0; g.herdT = 1e9; g.weapons.push(...window.__herdArms);
    g.xpNext = window.__evKeep.xpNext; g.pickups.push(...window.__evKeep.finds); });
  check('сумеречное стадо: полоса, бег, враги под копытами, баннер', lane.marked && trampled > 0 && /стадо/.test(lane.banner), JSON.stringify({ ...lane, trampled, herdWhy }));

  // Владыка сумерек: below 70% of his health he roars and starts to rush along a lane he marks first,
  // below 40% he is enraged and spins a spiral of orbs
  const lord = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero;
    const L = S.spawnEnemy(g, 'dusklord', h.x + 60, h.y); L.dmg = 0; L.summonCd = 1e9; L.actCd = 0; L.maxHp = 1e6; L.hp = 6e5;
    const states = new Set(), ev = new Set();
    for (let i = 0; i < 60 * 12; i++) {
      if (i === 60 * 6) L.hp = 3.5e5;
      S.stepGame(g, 1 / 60, { x: 0, y: 0 }); states.add(L.state); g.events.forEach(e => ev.add(e));
    }
    const out = { stage: L.stage, states: [...states].filter(Boolean), ev: [...ev].filter(e => /^lord|enrage/.test(e)) };
    L.dead = true; g.hazards.length = 0;
    return out;
  });
  // his arrival melts the small fry away (elites stay); left far behind, he steps through the shadows to the hero
  const step = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero;
    for (let i = 0; i < 5; i++) S.spawnEnemy(g, 'slime', h.x + 30 + i * 6, h.y - 20);
    const el = S.spawnEnemy(g, 'skeleton', h.x - 30, h.y); S.makeElite(g, el);
    S.lordArrival(g);
    const wave = { left: g.enemies.filter(e => !e.dead && e.type === 'slime').length, elite: !el.dead, ev: g.events.includes('lordwave') };
    el.dead = true;
    const L = S.spawnEnemy(g, 'dusklord', h.x + 200, h.y); L.dmg = 0; L.summonCd = 1e9; L.actCd = 1e9; L.speed = 0; L.maxHp = L.hp = 1e6;
    const states = new Set(), ev = new Set();
    for (let i = 0; i < 60 * 4; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); states.add(L.state); g.events.forEach(e => ev.add(e)); }
    const out = { wave, states: [...states].filter(Boolean), ev: [...ev].filter(e => /^lord/.test(e)), d: Math.round(Math.hypot(L.x - h.x, L.y - h.y)) };
    L.dead = true; g.hazards.length = 0;
    return out;
  });
  check('Владыка: явление разгоняет мелочь, шаг тени к герою', step.wave.left === 0 && step.wave.elite && step.wave.ev &&
    step.states.includes('fade') && step.states.includes('emerge') && step.ev.includes('lordstep') && step.d < 80, JSON.stringify(step));
  check('Владыка: три стадии, рывок по полосе, спираль', lord.stage === 3 && ['roar', 'aim', 'rush', 'spin'].every(x => lord.states.includes(x)) &&
    ['lordrise', 'lordaim', 'lordrush', 'enrage', 'lordspin'].every(x => lord.ev.includes(x)), JSON.stringify(lord));

  // Странствующий торговец: he comes, the hero stands by him, the wares open over a paused run, a potion is bought
  // with run gold, leaving sends him off. Level-up cards would pause the run first, so take any that are open
  // and stop new levels for the rest of these checks
  const clearCards = async () => {
    for (let i = 0; i < 4 && await game(() => !!document.querySelector('.card[data-i="0"]')); i++) { await p.tap('.card[data-i="0"]'); await wait(300); }
    await game(() => { const g = window.__sr.game; g.pendingLevels = 0; g.pendingChests = 0; g.xp = 0; g.xpNext = 1e9; });
  };
  await clearCards();
  await game(() => { const g = window.__sr.game; g.gold = 200; g.hero.hp = Math.min(g.hero.hp, 30); g.traderT = g.t; });
  await wait(400);
  await game(() => { const g = window.__sr.game, tr = g.trader, h = g.hero; if (tr) { h.x = tr.x; h.y = tr.y - 3; } });
  let shopOpen = false;
  for (let i = 0; i < 20 && !shopOpen; i++) { await wait(150); shopOpen = await game(() => !!document.querySelector('.ware')); }
  const t0 = await game(() => window.__sr.game.t);
  await wait(300);
  const paused = await game(t0 => window.__sr.game.t === t0, t0);
  // the four wares and «Уйти» fit an iPhone SE unscrolled, the whetstone shows what it makes of the damage
  let seFit = null;
  if (shopOpen) {
    await game(() => { window.__sr.game.shop.wares = ['potion', 'tome', 'whet', 'casket']; showShop(); });
    await p.setViewportSize({ width: 320, height: 568 }); await wait(250);
    seFit = await game(() => { const pn = document.querySelector('.panel').getBoundingClientRect(), lb = document.getElementById('leaveBtn').getBoundingClientRect(), ov = document.getElementById('overlay');
      const names = [...document.querySelectorAll('.ware .cname')].map(n => Math.round(n.getBoundingClientRect().height));
      return { bottom: Math.round(pn.bottom), leave: Math.round(lb.bottom), vh: innerHeight, scroll: ov.scrollHeight - ov.clientHeight, names, line: (document.querySelector('.ware[data-id="whet"] .cnow') || {}).textContent || '' }; });
    await p.setViewportSize({ width: 390, height: 664 }); await wait(400);
  }
  check('лавка торговца на iPhone SE видна целиком, у точильного камня строка «Урон было → станет»', seFit && seFit.bottom <= seFit.vh && seFit.leave <= seFit.vh && seFit.scroll <= 0
    && /^Урон .+ → .+%$/.test(seFit.line), JSON.stringify(seFit));
  const price = await game(() => window.__sr.warePrice(window.__sr.game, 'potion')), gold0 = await game(() => window.__sr.game.gold);   // coins picked up on the way count too
  if (shopOpen) { await p.tap('.ware[data-id="potion"]'); await wait(250); }
  const bought = await game(() => { const g = window.__sr.game; return { gold: g.gold, sold: g.shop ? g.shop.sold.join() : '', buys: g.traderBuys }; });
  if (shopOpen) { await p.tap('#leaveBtn'); await wait(300); }
  const gone = await game(() => { const g = window.__sr.game; return !g.shop && !g.trader && !document.querySelector('.ware'); });
  await game(() => { window.__sr.game.traderT = 1e9; });
  await clearCards();   // a bought Свиток знаний leaves level-up cards behind
  check('торговец: лавка на паузе, покупка за золото забега, уходит', shopOpen && paused && bought.gold === gold0 - price && bought.sold === 'potion' && gone,
    JSON.stringify({ shopOpen, paused, price, gold0, ...bought, gone }));

  // the merchant's wares: the potion and three of the other five, a different set each visit; Точильный камень adds 6% damage
  // to the end of the run, one a visit, and stacks over visits; Запертый ларец sets a chest at his feet, opened once he leaves
  const wareT = await game(() => {
    const S = window.__sr, g = createGame(9, {}), h = g.hero, sets = [], seen = new Set();
    for (let n = 1; n <= 8; n++) { const w = traderWares(g.bogSeed, n); sets.push(w.join()); w.forEach(x => seen.add(x)); }
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.gold = 1000; g.trader = { x: h.x + 30, y: h.y, age: 0, charge: 0, n: 1 };
    const m0 = g.stats.might;
    g.shop = { wares: ['potion', 'whet', 'casket', 'tome'], sold: [] };
    const p1 = S.warePrice(g, 'whet'), b1 = S.buyWare(g, 'whet'), b2 = S.buyWare(g, 'whet'), m1 = g.stats.might, spent = 1000 - g.gold;
    g.shop = { wares: ['potion', 'whet', 'casket', 'tome'], sold: [] };
    S.buyWare(g, 'whet'); const m2 = g.stats.might;
    S.buyWare(g, 'casket'); S.closeShop(g);
    let chest = 0;
    for (let i = 0; i < 20; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); chest += g.events.filter(v => v === 'chest').length; g.events.length = 0; }
    return { four: sets.every(w => w.split(',').length === 4 && w.startsWith('potion,')), seen: seen.size, kinds: new Set(sets).size,
      b1, b2, spent, p1, m: [m0, +m1.toFixed(2), +m2.toFixed(2)], whets: g.whets, chest, pending: g.pendingChests,
      icons: ['iWhet', 'iCasket'].every(n => /^data:image/.test(S.renderer.iconURL(n, 2))) };
  });
  check('торговец: каждый визит отвар и три из пяти товаров; точильный камень +6% урона до конца забега, ларец даёт сундук',
    wareT.four && wareT.seen === 6 && wareT.kinds >= 4 && wareT.b1 && !wareT.b2 && wareT.spent === wareT.p1 && wareT.m[0] === 1 && wareT.m[1] === 1.06 && wareT.m[2] === 1.12
      && wareT.whets === 2 && wareT.chest === 1 && wareT.pending === 1 && wareT.icons, JSON.stringify(wareT));

  // Шлем латника: a felled knight falls apart, his helmet rolls aside. Left alone, after `gather` s he stands again with
  // half his health and does so only once; a plain skeleton leaves no helmet. Kicked (the hero runs into it) it flies on,
  // strikes the walkers in its way but not the bat over it, sends on another helmet lying there, and both knights stay
  // down; standing still beside it does nothing. An elite knight leaves none
  const helmT = await game(() => {
    const S = window.__sr, C = S.CONFIG.helm, mk = () => {
      const g = createGame(5, { map: 'ruins', god: true });
      for (const k of Object.keys(g)) if (/T$/.test(k) && typeof g[k] === 'number' && g[k] > g.t) g[k] = 1e9;
      g.spawnAcc = -1e9; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9; g.weapons.length = 0; g.stats.crit = -1; return g;
    };
    const was = C.chance; C.chance = 1;
    const put = (g, t, x, y, hp) => { const e = S.spawnEnemy(g, t, g.hero.x + x, g.hero.y + y); if (hp) e.hp = e.maxHp = hp; e.dmg = 0; e.speed = 0; e.riseT = 0; return e; };
    const run = (g, n, inp) => { const ev = []; for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } return ev; };
    const kill = (g, e) => S.damageEnemy(g, e, 1e6, 0, 0, 0);
    // left alone
    let g = mk(); const k1 = put(g, 'armored', 60, 0), hp = k1.maxHp; kill(g, k1); kill(g, put(g, 'skeleton', -60, 0));
    const a = { helms: g.helms.length, fell: g.events.includes('helmfall') }; run(g, 30);
    a.rolled = Math.hypot(g.helms[0].x - g.helms[0].px, g.helms[0].y - g.helms[0].py) > 5;
    const evA = run(g, Math.round(C.gather * 60) - 28), up = g.enemies.find(e => e.type === 'armored' && !e.dead);
    a.up = !!up && evA.includes('helmrise') && up.helmed && Math.abs(up.hp / hp - C.back) < 0.02 && up.riseT > 0 && g.helms.length === 0;
    run(g, 70); if (up) { up.speed = 0; kill(g, up); } run(g, 2); a.once = g.helms.length === 0 && g.helmN === 1;
    const el = put(g, 'armored', 40, 0); makeElite(g, el, 'ward'); el.trait = null; for (let i = 0; i < 9 && !el.dead; i++) kill(g, el); a.elite = el.dead && g.helms.length === 0;
    // kicked
    g = mk(); const h = g.hero, foot = S.CONFIG.bog.foot;
    const lay = (x, y) => { kill(g, put(g, 'armored', x, y)); const m = g.helms[g.helms.length - 1]; m.vx = m.vy = 0; m.x = m.px = h.x + x; m.y = m.py = h.y + foot + y; return m; };
    const m1 = lay(11, 0), m2 = lay(70, 0); run(g, 40);
    const b = { still: m1.st + m2.st }, sk = [put(g, 'skeleton', 40, 4), put(g, 'rat', 52, 5)], bat = put(g, 'bat', 46, 6, 500), k2 = put(g, 'convict', 100, 4, 1e4);
    const worth = () => g.xp + g.gems.reduce((v, q) => v + q.v, 0), had = worth(), evB = run(g, 6, { x: 1, y: 0 }); b.st = m1.st; b.dir = m1.vx > 100 && Math.abs(m1.vy) < m1.vx * 0.4; b.gem = worth() - had;
    evB.push(...run(g, 150)); Object.assign(b, { felled: sk.every(e => e.dead), bat: bat.hp === 500, hurt: k2.hp < 1e4, kicks: g.helmKicks, chains: g.helmChains, best: g.helmBest, hits: g.helmHits,
      ev: evB.includes('helmkick') && evB.includes('helmhit') });
    run(g, Math.round(C.gather * 60)); b.down = !g.enemies.some(e => e.type === 'armored' && !e.dead) && g.helmRises === 0 && g.helms.length === 0;
    C.chance = was;
    return { a, b, spr: S.renderer.sprite('helmet', 1).width };
  });
  check('Ржавый латник: рассыпается, и если шлем не тронуть, через 4,5 с встаёт с половиной здоровья, но только раз; пнутый на бегу шлем летит, валит пеших, а не летучих, толкает другой шлем, и оба латника больше не встают; элита шлема не роняет',
    helmT.a.helms === 1 && helmT.a.fell && helmT.a.rolled && helmT.a.up && helmT.a.once && helmT.a.elite && helmT.b.still === 'lielie' && helmT.b.st === 'fly' && helmT.b.dir && helmT.b.gem >= 3 && helmT.b.felled && helmT.b.bat
      && helmT.b.hurt && helmT.b.kicks === 2 && helmT.b.chains === 1 && helmT.b.best >= 2 && helmT.b.ev && helmT.b.down && helmT.spr > 10, JSON.stringify(helmT));
  // Набат: the bell tolls, foes rush, an armored knight's plate soaks small hits, a kill drops double experience
  await game(() => { const S = window.__sr, g = S.game, h = g.hero; g.alarmT = g.t;
    const b = document.getElementById('banner'); window.__banners = [];   // every banner shown: a pickup's own banner may take its place
    new MutationObserver(() => window.__banners.push(b.textContent)).observe(b, { childList: true, characterData: true, subtree: true });
    const e = S.spawnEnemy(g, 'armored', h.x + 200, h.y); e.speed = 0; e.hp = e.maxHp = 1e4; g.smokeKnight = e; });
  await wait(1200);
  const bell = await game(() => { const S = window.__sr, g = S.game, k = g.smokeKnight, hp = k.hp;
    const c = g.stats.crit; g.stats.crit = -1; S.damageEnemy(g, k, 3, 0, 0, 0); g.stats.crit = c; const soaked = hp - k.hp;   // without plate it would be 3 or more
    const n = g.gems.length, r = S.spawnEnemy(g, 'rat', g.hero.x + 220, g.hero.y); S.killEnemy(g, r);
    const gem = g.gems.length > n ? g.gems[g.gems.length - 1].v : -1;
    k.dead = true; return { on: g.alarmOn, alarm: g.alarm, soaked, gem, banner: window.__banners.find(t => /Набат/.test(t)) || document.getElementById('banner').textContent }; });
  await game(() => { const g = window.__sr.game; g.alarmOn = false; g.alarm = 0; g.alarmT = 1e9; });
  check('набат: враги звереют, опыт вдвое, латы гасят слабый удар', bell.on && bell.alarm > 0.5 && bell.soaked >= 1 && bell.soaked < 3 && bell.gem === 2 && /Набат/.test(bell.banner), JSON.stringify(bell));

  // Костяной жрец: runes on the ground, then three of the dead climb out of them; when he falls they crumble
  await game(() => { const S = window.__sr, g = S.game, h = g.hero;
    const n = S.spawnEnemy(g, 'necro', h.x + 70, h.y); n.speed = 0; n.hp = n.maxHp = 1e4; n.raiseCd = 0; g.smokePriest = n;
    g.smokeMight = g.stats.might; g.stats.might = 0; });   // the hero's weapons do no harm meanwhile, so none of the risen falls before it is counted
  let runes = 0;
  for (let i = 0; i < 40; i++) {   // the risen are made tough at once, so the hero's weapons cannot thin them out
    const st = await game(() => { const g = window.__sr.game, n = g.smokePriest, r = g.enemies.filter(e => e.master === n.id && !e.dead);
      r.forEach(e => { e.hp = e.maxHp = 1e4; }); return { runes: n.state === 'raise' && n.runes ? n.runes.length : 0, raised: r.length }; });
    runes = Math.max(runes, st.runes);
    if (st.raised >= 3) break;
    await wait(100);
  }
  const priest = await game(() => { const S = window.__sr, g = S.game, n = g.smokePriest;
    const raised = g.enemies.filter(e => e.master === n.id && !e.dead);
    g.stats.might = g.smokeMight;
    S.killEnemy(g, n);
    return { raised: raised.length, types: raised.map(e => e.type).join(), xp: raised.map(e => e.xp).join(), left: g.enemies.filter(e => e.master === n.id && !e.dead).length }; });
  check('Костяной жрец поднимает мёртвых, с ним они и рассыпаются', runes === 3 && priest.raised === 3 && priest.types === 'skeleton,skeleton,skeleton' && priest.xp === '1,1,1' && priest.left === 0,
    JSON.stringify({ runes, ...priest }));

  // Хрустальный страж: the slam knocks three shardlings out of the floor; a dead miner's helmet turns one point of every hit
  await game(() => { const S = window.__sr, g = S.game, h = g.hero;
    const e = S.spawnEnemy(g, 'crystalgolem', h.x + 24, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5; e.slamCd = 0; g.smokeGolem = e;
    g.smokeShards0 = g.killsBy.shardling || 0; });
  let shards = 0;
  for (let i = 0; i < 40; i++) {   // the risen are made tough at once; one the weapons got first still counts (no other shardlings here)
    shards = await game(() => { const g = window.__sr.game, e = g.smokeGolem;
      const r = g.enemies.filter(x => x.risen && x.type === 'shardling' && !x.dead && Math.hypot(x.x - e.x, x.y - e.y) < 60);
      r.forEach(x => { x.hp = x.maxHp = 1e4; }); return r.length + (g.killsBy.shardling || 0) - g.smokeShards0; });
    if (shards >= 3) break;
    await wait(100);
  }
  const helm = await game(() => { const S = window.__sr, g = S.game, h = g.hero;
    g.smokeGolem.dead = true; for (const x of g.enemies) if (x.risen && x.type === 'shardling') x.dead = true;
    const m = S.spawnEnemy(g, 'miner', h.x + 200, h.y); m.speed = 0; m.hp = m.maxHp = 1e4;
    const c = g.stats.crit, mi = g.stats.might; g.stats.crit = -1; g.stats.might = 1;
    let hp = m.hp; S.damageEnemy(g, m, 2, 0, 0, 0); const two = hp - m.hp;   // without the helmet a 2 stays a 2
    hp = m.hp; S.damageEnemy(g, m, 1, 0, 0, 0); const one = hp - m.hp;     // the lightest blow still gets through
    g.stats.crit = c; g.stats.might = mi; m.dead = true; return { two, one }; });
  check('Хрустальный страж выбивает трёх осколышей, каска рудокопа гасит единицу урона', shards === 3 && helm.two === 1 && helm.one === 1, JSON.stringify({ shards, ...helm }));
  // Каменный страж: his slam sends three cracks out, one straight at the hero; the roots burst along them `warn` s
  // behind the front and catch a hero who stayed on the crack (hurt 8, held 0.9 s), not one who stepped off it
  const rootT = await game(() => {
    const S = window.__sr, run = move => {
      const g = createGame(5, {}), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.weapons.length = 0; g.nextBoss = g.nextElite = g.nextSwarm = 1e9;
      const e = S.spawnEnemy(g, 'golem', h.x + 40, h.y); e.speed = 0;
      let slamAt = null, caught = null, crack = 0, lines = 0, held = 0; const hp0 = h.hp;
      for (let i = 0; i < 600; i++) {
        S.stepGame(g, 1 / 60, move && slamAt !== null ? { x: 0, y: 1 } : { x: 0, y: 0 });
        for (const v of g.events) { if (v === 'slam' && slamAt === null) slamAt = g.t; if (v === 'snared' && caught === null) caught = +(g.t - slamAt).toFixed(2); if (v === 'rootcrack') crack++; }
        lines = Math.max(lines, g.hazards.filter(z => z.kind === 'rootline' && !z.dead).length); held = Math.max(held, h.snareT || 0);
        g.events.length = 0;
        if (slamAt !== null && g.t > slamAt + 1.6) break;
      }
      return { crack, lines, caught, lost: Math.round(hp0 - h.hp), held: +held.toFixed(2) };
    };
    return { still: run(false), off: run(true) };
  });
  check('Каменный страж: от удара бегут три трещины, корни хватают того, кто остался на трещине, и не трогают сошедшего',
    rootT.still.crack === 1 && rootT.still.lines === 3 && rootT.still.caught > 0.7 && rootT.still.caught < 1 && rootT.still.lost === 8 && rootT.still.held === 0.9
      && rootT.off.crack === 1 && rootT.off.caught === null && rootT.off.lost === 0, JSON.stringify(rootT));
  // Барханный скорпион: close up he rears his tail and marks the sand where the hero will be if he keeps going (under
  // him if he stands); the sting falls there after the windup and hurts harder than his bite. A hero who stepped off
  // the mark is not touched; one who walks on into it is.
  const sting = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, keep = g.weapons.slice(), acc = g.spawnAcc, xn = g.xpNext, god = g.god;
    for (const e of g.enemies) e.dead = true;
    g.weapons.length = 0; g.spawnAcc = -1e9; g.xpNext = 1e9; g.hazards.length = 0; g.god = false;
    const run = (stepOff, walk) => {
      h.iframes = 0; h.dashT = 0; h.hp = h.maxHp; h.moving = false; g.wardN = 0; g.stats.evade = 0; h.fly = null;   // no rowan berry or fox tail turns the sting aside, and he is not up in a mortar he found
      const e = S.spawnEnemy(g, 'scorpion', h.x + 14, h.y); e.speed = 0; e.hp = e.maxHp = 1e4; e.stingCd = 0;
      const ex = e.x, ey = e.y, out = { up: false, mark: -1, ahead: 0, hit: false, lost: 0, sting: false };
      for (let i = 0; i < 90; i++) {
        const hp = h.hp; S.stepGame(g, 1 / 60, { x: 0, y: walk ? 1 : 0 }); e.x = ex; e.y = ey;   // he holds his ground; no bite while we look
        const ev = g.events.slice(); g.events.length = 0;
        if (ev.includes('stingup')) { out.up = true; out.mark = Math.round(Math.hypot(e.stx - h.x, e.sty - h.y)); out.ahead = Math.round(e.sty - h.y); if (stepOff) h.x -= 20; h.iframes = 0; }
        if (ev.includes('stung')) { out.hit = true; out.lost = Math.round(hp - h.hp); }
        if (ev.includes('sting')) { out.sting = true; break; }
        if (!out.up) h.iframes = 1;   // the bite before he rears does not count
      }
      e.dead = true; return out;
    };
    const out = { stay: run(false), step: run(true), walk: run(false, true) };
    g.weapons.push(...keep); g.spawnAcc = acc; g.xpNext = xn; g.god = god; h.hp = h.maxHp; h.iframes = 1;
    return out;
  });
  check('Барханный скорпион бьёт жалом на упреждение: стоящего и идущего прямо задевает, отошедшего нет', sting.stay.up && sting.stay.mark <= 2 && sting.stay.hit && sting.stay.lost >= 12
    && sting.step.up && sting.step.sting && !sting.step.hit && sting.walk.up && sting.walk.ahead >= 15 && sting.walk.hit, JSON.stringify(sting));

  // Воронка: the sand sings, then the funnel drags the hero and walkers to its middle. A common foe there goes under whole,
  // a bat flies on untouched; a hero who walks away gets out, one standing in the middle burns; filled in, it counts its catch
  const funnel = await game(() => {
    const S = window.__sr, g = S.game, h = g.hero, C = S.CONFIG.funnel, foot = S.CONFIG.bog.foot;
    const keep = g.weapons.slice(), acc = g.spawnAcc, xn = g.xpNext, god = g.god, fin = g.finale, k0 = g.kills;
    for (const e of g.enemies) e.dead = true;
    g.weapons.length = 0; g.spawnAcc = -1e9; g.xpNext = 1e9; g.hazards.length = 0; g.finale = false; g.god = true;
    // (the live run may send a stray into it: those are swept away each step, or they would count as its catch; seen in C301)
    const own = new Set(), seen = new Set(), step = (n, inp) => { for (let i = 0; i < n; i++) { for (const e of g.enemies) if (!own.has(e)) e.dead = true; S.stepGame(g, 1 / 60, inp || { x: 0, y: 0 }); for (const ev of g.events) seen.add(ev); g.events.length = 0; } };
    g.funnelT = g.t; step(1);
    const f = g.funnel, out = { up: seen.has('funnelup') && !!f };
    if (!f) return out;
    f.x = h.x - 36; f.y = h.y + foot;   // its middle 36 to the left of the hero's feet
    const dist = () => Math.round(Math.hypot(f.x - h.x, f.y - h.y - foot));
    const sk = S.spawnEnemy(g, 'skeleton', f.x, f.y - 28); sk.speed = 0; sk.dmg = 0; sk.hp = sk.maxHp = 1e4; own.add(sk);
    const bat = S.spawnEnemy(g, 'bat', f.x + 4, f.y + 26); bat.speed = 0; bat.dmg = 0; bat.hp = bat.maxHp = 1e4; own.add(bat);
    const bx = bat.x, by = bat.y;
    step(Math.ceil(C.warn * 60) + 2);
    out.open = seen.has('funnel'); out.d0 = dist();
    step(90); out.d1 = dist();                       // standing still: dragged in
    out.sk = sk.dead; out.bat = !bat.dead && Math.round(Math.hypot(bat.x - bx, bat.y - by)) < 4;
    step(90, { x: 1, y: 0 }); out.d2 = dist();       // walking away: out again
    // armor would soften the burn: the run may have picked up a shield card or Сталь by now, so it is off while we look
    // and a rowan ward from a lantern would turn the first tick aside (burnt 0 once, C168), so its berries are off too
    const arm = g.stats.armor, ward = [g.wardN, g.wardT]; g.stats.armor = 0; g.wardN = 0; g.wardT = 0;
    g.god = false; h.iframes = 0; h.dashT = 0; h.x = f.x; h.y = f.y - foot; h.hp = h.maxHp;
    step(12); out.burnt = Math.round(h.maxHp - h.hp); out.burn = seen.has('funnelburn');
    g.stats.armor = arm; [g.wardN, g.wardT] = ward; g.god = true; h.x = f.x + 80; bat.dead = true;
    step(Math.ceil(C.dur * 60));
    out.shut = seen.has('funnelshut') && !g.funnel; out.ev = g.funnelEv; out.kills = g.kills - k0;
    g.weapons.push(...keep); g.spawnAcc = acc; g.xpNext = xn; g.god = god; g.finale = fin; g.funnelT = 1e9; h.hp = h.maxHp; h.iframes = 1;
    return out;
  });
  check('Воронка тянет героя и пеших врагов к середине и глотает их, мышь не трогает, ушедшего отпускает, в середине жжёт', funnel.up && funnel.open
    && funnel.d0 >= 34 && funnel.d0 - funnel.d1 >= 10 && funnel.d2 > funnel.d1 + 20 && funnel.sk && funnel.bat && funnel.burn && funnel.burnt >= 5
    && funnel.shut && funnel.ev === 1 && funnel.kills >= 1, JSON.stringify(funnel));

  // Перо буревестника: offered only after three dashes; with three of it the dash is back 45% sooner and cuts each foe on
  // its way once, throwing it aside. A foe off its line is not touched, and without the feather the dash cuts no one
  const feather = await game(() => {
    // its own game: in the live run something (a passing herd?) once hit all three pinned skeletons for ~5000 (C257)
    const S = window.__sr, g = createGame(8, { map: 'forest' }), h = g.hero, D = S.CONFIG.dash;
    g.weapons.length = 0; g.spawnAcc = -1e9; g.god = true; g.herdT = 1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9;
    const run = () => {
      g.dashCd = 0; h.dashT = 0; g.stats.crit = -1;
      const foe = (dx, dy) => { const e = S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy); e.hp = e.maxHp = 1e4; e.speed = 0; e.dmg = 0; return e; };
      const on = foe(20, 0), on2 = foe(34, 3), off = foe(22, 30), y0 = on.y;
      S.stepGame(g, 1 / 60, { x: 1, y: 0, dash: true });
      for (let i = 0; i < 20; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      const out = { cd: Math.round(g.dashMax * 100) / 100, on: 1e4 - on.hp, on2: 1e4 - on2.hp, off: 1e4 - off.hp, aside: Math.round(Math.abs(on.y - y0)) };
      on.dead = on2.dead = off.dead = true; g.events.length = 0; return out;
    };
    const plain = run();
    const pas = g.passives, d0 = g.dashes, offered = n => { g.dashes = n; return S.getUpgradeChoices(g, 99).some(c => c.id === 'feather'); };
    g.passives = {}; const early = offered(2), later = offered(3);   // only for one who dashes
    g.passives = { might: 1, haste: 1, tome: 1, heart: 1 }; const full = offered(3);   // and it takes no item slot:
    g.passives = { feather: 1, might: 1, haste: 1, tome: 1 }; const room = S.getUpgradeChoices(g, 99).some(c => c.id === 'heart');   // four others fit beside it
    g.passives = pas; g.dashes = d0;
    S.applyUpgrade(g, { kind: 'passive', id: 'feather', level: 3 });
    const three = run();
    S.applyUpgrade(g, { kind: 'passive', id: 'feather', level: 0 }); delete g.passives.feather;
    return { plain, three, early, later, full, room, gone: !g.passives.feather };
  });
  check('Перо буревестника выпадает после трёх рывков и не занимает места, рывок с ним быстрее перезаряжается и рассекает врагов на пути, кроме стоящих в стороне', !feather.early && feather.later && feather.full && feather.room && feather.plain.cd === 6 && feather.plain.on === 0
    && feather.three.cd === 3.3 && feather.three.on >= 40 && feather.three.on2 >= 40 && feather.three.off === 0 && feather.three.aside >= 3 && feather.gone, JSON.stringify(feather));

  // Рудоед: goes for a gem lying about rather than the hero, swallows it, gets tougher and bigger; killed, he gives back
  // half as much again, and no other glutton touches those gems
  await game(() => { const S = window.__sr, g = S.game, h = g.hero;
    g.gems.length = 0;   // nothing else lying about for him to go for first
    const e = S.spawnEnemy(g, 'gemeater', h.x + 95, h.y - 10); e.hp = e.maxHp = 1e4; e.dmg = 0; g.smokeEater = e;
    g.gems.push({ x: h.x + 118, y: h.y - 10, v: 10, vx: 0, vy: 0, mag: false }); g.smokeGem = g.gems[g.gems.length - 1]; });
  for (let i = 0; i < 30; i++) { if (await game(() => !!window.__sr.game.smokeEater.belly)) break; await wait(100); }
  const eater = await game(() => { const S = window.__sr, g = S.game, e = g.smokeEater, h = g.hero;
    const out = { belly: e.belly, hp: e.maxHp - 1e4, spr: e.spr, gone: !g.gems.includes(g.smokeGem) };
    S.killEnemy(g, e);
    const spat = g.gems.filter(x => x.spat);
    out.back = Math.round(spat.reduce((a, x) => a + x.v, 0) * 1000) / 1000; out.n = spat.length;
    const e2 = S.spawnEnemy(g, 'gemeater', e.x + 4, e.y); e2.hp = e2.maxHp = 1e4; e2.dmg = 0; e2.speed = 0; g.smokeEater2 = e2; g.smokeSpat = spat;
    return out; });
  await wait(500);
  const left = await game(() => { const g = window.__sr.game, e2 = g.smokeEater2, n = g.smokeSpat.filter(x => g.gems.includes(x)).length;
    e2.dead = true; g.gems = g.gems.filter(x => !x.spat); return { belly2: e2.belly || 0, spatLeft: n }; });
  check('Рудоед глотает кристалл, растёт и крепнет, а убитый отдаёт в полтора раза больше', eater.gone && eater.belly === 10 && eater.hp === 30 && eater.spr === 'gemeater2'
    && Math.abs(eater.back - 15) < 0.01 && eater.n >= 2 && left.spatLeft === eater.n, JSON.stringify({ ...eater, ...left }));

  // Обвал: the roof cracks over the hero; a foe left under it is crushed, the hero who ran out is not hurt; the heap
  // it leaves pushes the hero and walkers out of its oval while a bat flies over it
  const cv0 = await game(() => { const g = window.__sr.game; g.caveT = g.t; g.veinT = 1e9; g.vein = null; return g.caveHits; });   // a crystal vein near the heap would push the walker back in
  let crack = null;
  for (let i = 0; i < 20 && !crack; i++) {
    await wait(50);
    crack = await game(() => { const S = window.__sr, g = S.game, c = g.cave, h = g.hero; if (!c) return null;
      const e = S.spawnEnemy(g, 'skeleton', c.x + 6, c.y - 4); e.speed = 0; e.hp = e.maxHp = 50; e.dmg = 0; g.smokeCrushed = e;
      h.x = c.x + c.r + 30;   // ran out in time
      return { r: c.r, warn: c.life }; });
  }
  await game(() => { const g = window.__sr.game, e = g.smokeCrushed, x = e.x, y = e.y; let left = 600;   // a weapon of the live run (a broom, say) could sweep it out from under the crack: it stays put, frame by frame
    const hold = () => { if (!g.cave || e.dead || left-- <= 0) return; e.x = x; e.y = y; e.kbx = e.kby = 0; e.hp = e.maxHp; requestAnimationFrame(hold); }; hold(); });
  for (let i = 0; i < 40; i++) { if (await game(() => !window.__sr.game.cave)) break; await wait(100); }
  await game(() => { const S = window.__sr, g = S.game, m = g.mounds[g.mounds.length - 1], h = g.hero;
    g.smokeCrush = { dead: g.smokeCrushed.dead, hits: g.caveHits, mounds: g.mounds.length };
    const w = S.spawnEnemy(g, 'skeleton', m.x, m.y); w.speed = 0; w.dmg = 0; w.hp = w.maxHp = 1e4;
    const b = S.spawnEnemy(g, 'bat', m.x, m.y); b.speed = 0; b.dmg = 0; b.hp = b.maxHp = 1e4;
    g.smokeHeap = { w, b }; h.x = m.x + 1; h.y = m.y - window.__sr.CONFIG.bog.foot; });
  await wait(60);   // a few frames: walkers are pushed out at once, while the bat has no time to drift off
  const cave = await game(() => { const CONFIG = window.__sr.CONFIG, g = window.__sr.game, m = g.mounds[g.mounds.length - 1], h = g.hero, { w, b } = g.smokeHeap, q = CONFIG.cavein.squash;
    const d = (x, y) => Math.round(Math.hypot(x - m.x, (y - m.y) / q));
    const out = { ...g.smokeCrush, hero: d(h.x, h.y + CONFIG.bog.foot), walker: d(w.x, w.y + w.r * 0.6), bat: d(b.x, b.y), mr: m.r };
    w.dead = true; b.dead = true; g.mounds.length = 0; g.caveT = 1e9; return out; });
  check('обвал давит врагов под собой, не трогает убежавшего героя, а завал обходят', crack && cave.dead && cave.hits === cv0 && cave.mounds >= 1
    && cave.hero >= cave.mr && cave.walker >= cave.mr && cave.bat < cave.mr, JSON.stringify({ crack, ...cave }));

  // Пепельный червь: under the ash nothing reaches it; it marks the hero's spot, bursts out there and can be beaten while up
  await game(() => { const S = window.__sr, g = S.game, h = g.hero;   // alone with it: other foes would draw the weapons away while it is up
    for (const e of g.enemies) e.dead = true;
    g.smokeAcc = g.spawnAcc; g.spawnAcc = -1e9;
    const w = S.spawnEnemy(g, 'worm', h.x + 30, h.y); w.hp = w.maxHp = 1e4; g.smokeWorm = w; });
  const wormSeen = { under: 0, hitUnder: false, warn: false, up: false, hitUp: false };
  for (let i = 0; i < 80 && !wormSeen.hitUp; i++) {
    const st = await game(() => { const g = window.__sr.game, w = g.smokeWorm;
      return { state: w.state, under: !!w.under, hp: w.hp, max: w.maxHp }; });
    if (st.under) { wormSeen.under++; if (st.hp < st.max) wormSeen.hitUnder = true; }
    if (st.state === 'warn') wormSeen.warn = true;
    if (st.state === 'up') { wormSeen.up = true; if (st.hp < st.max) wormSeen.hitUp = true; }
    await wait(100);
  }
  await game(() => { const g = window.__sr.game; g.smokeWorm.dead = true; g.spawnAcc = g.smokeAcc; });
  check('Пепельный червь: под пеплом неуязвим, выныривает по метке, наверху его бьют', wormSeen.under > 3 && !wormSeen.hitUnder && wormSeen.warn && wormSeen.up && wormSeen.hitUp,
    JSON.stringify(wormSeen));

  // Снежный йети: shows the lane, heaves, the ball grows as it rolls, flattens a foe in the way (not him) and bursts on the hero
  const yeti = await game(() => { const S = window.__sr, g = S.game, h = g.hero;
    for (const e of g.enemies) e.dead = true;
    g.hazards.length = 0; h.iframes = 0;
    const y = S.spawnEnemy(g, 'yeti', h.x + 60, h.y); y.speed = 0; y.hp = y.maxHp = 1e4; y.rollCd = 0;
    const t = S.spawnEnemy(g, 'troll', h.x + 30, h.y); t.speed = 0; t.hp = t.maxHp = 1e4;
    const seen = { heave: false, aimLeft: false, roll: false, r0: 0, r1: 0, crushed: false, self: false, hit: false };
    for (let i = 0; i < 400 && !seen.hit; i++) {
      S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      if (y.state === 'heave') { seen.heave = true; seen.aimLeft = y.cdx < -0.9; }
      const z = g.hazards.find(z => z.kind === 'snowball' && !z.dead);
      if (z) { seen.roll = true; seen.r0 = seen.r0 || z.r; seen.r1 = z.r; seen.crushed = z.hit.includes(t.id); seen.self = z.hit.includes(y.id); }
      if (g.events.includes('snowhit')) seen.hit = true;
      g.events.length = 0; t.x = h.x + 30; t.y = h.y;   // the troll stays put in the lane
    }
    y.dead = true; t.dead = true;
    return seen; });
  check('Снежный йети катит ком: тот растёт, давит врагов на пути и сбивает героя', yeti.heave && yeti.aimLeft && yeti.roll && yeti.r1 > yeti.r0 + 1 && yeti.crushed && !yeti.self && yeti.hit,
    JSON.stringify(yeti));

  // Болотный удильщик: shows the line, casts, the hook drags the hero to his maw; a dash tears free
  const angler = await game(() => { const S = window.__sr, g = S.game, h = g.hero;
    for (const e of g.enemies) e.dead = true;
    g.hazards.length = 0; h.iframes = 0; h.pullT = 0; g.dashCd = 0;
    const acc = g.spawnAcc, xn = g.xpNext; g.spawnAcc = -1e9;   // no newcomer's bite (and its iframes) to let the hook pass through
    const arms = g.weapons.slice(); g.weapons.length = 0;   // nor a blow knocking him off his line mid-cast, so the hook flies wide
    const nx = [g.nextSwarm, g.nextElite, g.nextBoss]; g.nextSwarm = g.nextElite = g.nextBoss = 1e9;   // nor a ring, an elite or a guardian turning up
    g.xpNext = 1e9; g.gems.length = 0;   // and no level-up, whose wave would clear the hook away
    const a = S.spawnEnemy(g, 'angler', h.x + 60, h.y); a.speed = 0; a.hp = a.maxHp = 1e4; a.hookCd = 0;
    const seen = { lure: false, hooked: false, landed: -1, freed: false, after: -1 };
    const ax = a.x, ay = a.y;   // pinned: a nudge from a neighbour or a heap mid-windup would send the hook wide of a still hero
    const run = (n, inp, stop) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp(i)); a.x = ax; a.y = ay; const ev = g.events.slice(); g.events.length = 0; if (a.state === 'lure') seen.lure = true; if (stop(ev)) return true; } return false; };
    const still = () => ({ x: 0, y: 0 });
    run(300, still, ev => { if (ev.includes('hooked')) seen.hooked = true; return seen.hooked && !(h.pullT > 0); });
    seen.landed = Math.round(Math.hypot(a.x - h.x, a.y - h.y));
    h.x -= 50; a.state = null; a.hookCd = 0; g.lastHook = -1e9; g.hazards.length = 0; h.iframes = 0; g.dashCd = 0;   // step back and let him cast again
    let caught = false;
    run(300, i => ({ x: 0, y: 0, dash: caught }), ev => { if (ev.includes('hooked')) { caught = true; return false; } if (ev.includes('unhook')) { seen.freed = true; return true; } return false; });
    seen.after = Math.round(Math.hypot(a.x - h.x, a.y - h.y));
    a.dead = true; g.hazards.length = 0; h.pullT = 0; g.spawnAcc = acc; g.xpNext = xn; [g.nextSwarm, g.nextElite, g.nextBoss] = nx; g.weapons.push(...arms);
    return seen; });
  check('Болотный удильщик подтягивает крючком, рывок срывает с крючка', angler.lure && angler.hooked && angler.landed <= 20 && angler.freed && angler.after > 30,
    JSON.stringify(angler));
  // Корнехват: a ring of root tips under the hero; standing in it, the roots hold him fast until a dash tears him free;
  // stepping out of the ring before they shoot up, nothing happens
  const roots = await game(() => { const S = window.__sr, g = S.game, h = g.hero;
    for (const e of g.enemies) e.dead = true;
    g.hazards.length = 0; h.iframes = 0; h.snareT = 0; g.dashCd = 0; g.lastRoot = -99;
    const acc = g.spawnAcc, xn = g.xpNext, keep = g.weapons.slice(); g.spawnAcc = -1e9; g.xpNext = 1e9; g.gems.length = 0; g.weapons.length = 0;
    const finds = g.pickups.splice(0); g.freezeT = 0;   // an ice seal picked up on the dash would hold the rootling still past the second ring
    const r = S.spawnEnemy(g, 'rootling', h.x + 40, h.y); r.speed = 0; r.dmg = 7; r.hp = r.maxHp = 1e4; r.rootCd = 0;
    const seen = { up: false, ring: false, snared: false, hurt: 0, held: -1, freed: false, moved: 0, missed: false, snared2: false };
    const run = (n, inp, stop) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp(i)); const ev = g.events.slice(); g.events.length = 0;
      if (r.state === 'root') seen.up = true; if (g.hazards.some(z => z.kind === 'roots' && !z.sprung)) seen.ring = true; if (stop(ev)) return true; } return false; };
    run(240, () => ({ x: 0, y: 0 }), ev => { if (ev.includes('hurt')) seen.hurt++; if (ev.includes('snared')) { seen.snared = true; return true; } return false; });   // a god-mode hero only shows the blow by its event
    const x0 = h.x; run(20, () => ({ x: 1, y: 0 }), () => false); seen.held = Math.round((h.x - x0) * 10) / 10;   // straining against the roots
    const x1 = h.x; run(30, i => ({ x: 1, y: 0, dash: i === 0 }), ev => { if (ev.includes('unroot')) seen.freed = true; return false; }); seen.moved = Math.round(h.x - x1);
    g.hazards.length = 0; r.state = null; r.rootCd = 0; g.lastRoot = -99; h.snareT = 0; h.x = r.x - 40;
    let warned = false;   // next ring: walk off it as soon as the tips break the soil
    run(240, () => ({ x: warned ? -1 : 0, y: 0 }), ev => { if (ev.includes('rootwarn')) warned = true; if (ev.includes('snared')) seen.snared2 = true; if (ev.includes('rootmiss')) { seen.missed = true; return true; } return false; });
    r.dead = true; g.hazards.length = 0; h.snareT = 0; g.spawnAcc = acc; g.xpNext = xn; g.weapons.push(...keep); g.pickups.push(...finds);
    return seen; });
  check('Корнехват опутывает корнями, рывок вырывает, а сошедшего с круга не хватает', roots.up && roots.ring && roots.snared && roots.hurt > 0 && roots.held === 0 && roots.freed && roots.moved > 20 && roots.missed && !roots.snared2,
    JSON.stringify(roots));

  // Колючий ёж (forest): a blow curls it up; after its tell it fires its quills all round, and one flying at a hero close by
  // pricks him; struck again while it reloads, it stays as it is (own state, weapons off)
  const hog = await game(() => {
    const S = window.__sr, g = createGame(9, {}), h = g.hero, step = n => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); };
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.weapons.length = 0; g.stats.might = 1;
    const e = S.spawnEnemy(g, 'hedgehog', h.x + 20, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; e.phase = 0;
    step(1); g.events.length = 0;
    damageEnemy(g, e, 5, 0, 0, 0);
    const curl = e.state === 'curl' && g.events.includes('bristle');
    const quills = () => g.hazards.filter(z => z.quill && !z.dead).length;
    step(20); const early = quills();
    step(10); const fired = quills(), sound = g.events.includes('quills'), hp0 = h.hp;
    step(45); const hurt = Math.round(hp0 - h.hp), by = Math.round((g.hurtBy || {}).hedgehog || 0), left = quills();
    damageEnemy(g, e, 5, 0, 0, 0); const again = e.state;
    return { curl, early, fired, sound, hurt, by, left, again, cd: +e.quillCd.toFixed(1), pics: ['hedgehog', 'hedgehogCurl'].map(n => S.renderer.sprite(n, 1).width) };
  });
  check('Колючий ёж: от удара сворачивается, через миг стреляет иглами во все стороны, ближнего героя колет, перезаряжаясь, не сворачивается',
    hog.curl && hog.early === 0 && hog.fired === 8 && hog.sound && hog.hurt > 0 && hog.by > 0 && hog.left === 0 && hog.again === null && hog.cd > 1
      && hog.pics.every(w => w > 12), JSON.stringify(hog));
  // Огненная саламандра (ash): near the hero it swings round him on a ring, dropping small flames that catch after
  // 0.3 s; a hero standing in one is burnt (counted for the salamander); after its arc it comes in to bite (own state)
  const sala = await game(() => {
    const S = window.__sr, g = createGame(9, { map: 'ash' }), h = g.hero, step = n => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); };
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.weapons.length = 0; g.stats.regen = 0; g.rainT = 1e9;
    const e = S.spawnEnemy(g, 'salamander', h.x + 60, h.y); e.actCd = 0; e.dmg = 0;
    step(1); const arc = e.state === 'arc' && g.events.includes('salamander');
    let maxR = 0, minR = 1e9; const dist = () => Math.hypot(e.x - h.x, (e.y - h.y) / 0.8);
    for (let i = 0; i < 120; i++) { step(1); const r = dist(); if (i > 40) { maxR = Math.max(maxR, r); minR = Math.min(minR, r); } }
    const flames = g.hazards.filter(z => z.trail && !z.dead), lit = flames.filter(z => z.t >= 0.3).length;
    const z = flames[0]; h.x = z.x; h.y = z.y; const hp0 = h.hp; h.iframes = 0;
    step(2); const burnt = Math.round(hp0 - h.hp), by = Math.round((g.hurtBy || {}).salamander || 0);
    step(60);
    return { arc, maxR: +maxR.toFixed(1), minR: +minR.toFixed(1), flames: flames.length, lit, burnt, by, after: e.state, cd: +e.actCd.toFixed(1),
      roster: window.__sr.MAPS.ash.roster.includes('salamander'), pics: [0, 1, 2, 3].map(f => S.renderer.sprite('salamander', f).width) };
  });
  check('Огненная саламандра: забегает вокруг героя по кругу, позади загораются огоньки, на огоньке жжёт, потом идёт кусать',
    sala.arc && sala.minR > 40 && sala.maxR < 52 && sala.flames >= 14 && sala.lit >= 12 && sala.burnt === 4 && sala.by === 4 && sala.after === null
      && sala.cd > 1 && sala.cd < 2.4 && sala.roster && sala.pics.every(w => w >= 26 && w <= 28), JSON.stringify(sala));
  // Ведьмин круг (forest): a ring of mushrooms grows near the hero; standing in it 4 s in all (a step out doesn't reset
  // it) lights its 12 mushrooms and wakes it: foes round it are thrown back and stung, the hero mends, a chest is left;
  // a ring nobody stands in withers after 16 s; none in the finale nor on other maps (own states)
  const fairyT = await game(() => {
    const S = window.__sr, C = S.CONFIG.fairy, foot = S.CONFIG.bog.foot;
    const mk = map => { const g = createGame(3, { map }); g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.herdT = 1e9; g.weapons.length = 0; g.stats.regen = 0; return g; };
    const step = (g, n, ev) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const v of g.events) ev.push(v); g.events.length = 0; } };
    const g = mk('forest'), h = g.hero, ev = [], first = g.fairyT;
    g.fairyT = g.t; step(g, 1, ev); const f = g.fairy, dist = Math.round(Math.hypot(f.x - h.x, f.y - h.y - foot));
    const foe = S.spawnEnemy(g, 'skeleton', f.x + 30, f.y - foot); foe.speed = 0; foe.dmg = 0; foe.hp = foe.maxHp = 1e4;
    const put = inside => { h.x = f.x + (inside ? 0 : 60); h.y = f.y - foot; };
    h.hp = 50; put(true); step(g, 120, ev); const half = f.lit;
    put(false); step(g, 60, ev); const kept = +f.charge.toFixed(2);
    put(true); step(g, 132, ev);
    const woke = { end: f.end, done: g.fairyDone, lit: ev.filter(v => v === 'fairylit').length, stung: Math.round(1e4 - foe.hp), pushed: Math.round(foe.x - f.x),
      hp: Math.round(h.hp), chest: g.pickups.some(p => p.kind === 'chest') || g.pendingChests > 0, burst: ev.includes('fairydone') };
    step(g, 90, ev); const gone1 = g.fairy === null;
    const g2 = mk('forest'), ev2 = []; g2.fairyT = g2.t; step(g2, 1, ev2);
    step(g2, Math.ceil(C.life * 60) + 2, ev2); const wither = { end: g2.fairy && g2.fairy.end, gone: ev2.includes('fairygone') };
    step(g2, 80, ev2); wither.cleared = g2.fairy === null; wither.done = g2.fairyDone; wither.chest = g2.pickups.some(p => p.kind === 'chest');
    const g3 = mk('forest'); g3.finale = true; g3.fairyT = g3.t; step(g3, 2, []);
    return { first, dist, up: ev.includes('fairyup'), half, kept, woke, gone1, wither, finale: g3.fairy, ash: mk('ash').fairyT,
      pics: [0, 1].map(fr => S.renderer.sprite('fairyShroom', fr).width) };
  });
  check('Ведьмин круг: грибы растут у героя, четыре секунды в круге (можно урывками) зажигают все 12, круг отбрасывает врагов, лечит и оставляет сундук; нетронутый увядает',
    fairyT.first === 300 && fairyT.dist >= 56 && fairyT.dist <= 100 && fairyT.up && fairyT.half >= 5 && fairyT.half <= 6 && fairyT.kept >= 2 && fairyT.kept < 2.1
      && fairyT.woke.end === 'done' && fairyT.woke.done === 1 && fairyT.woke.lit === 12 && fairyT.woke.stung >= 25 && fairyT.woke.stung <= 30 && fairyT.woke.pushed > 30 && fairyT.woke.hp === 65
      && fairyT.woke.chest && fairyT.woke.burst && fairyT.gone1 && fairyT.wither.end === 'gone' && fairyT.wither.gone && fairyT.wither.cleared && fairyT.wither.done === 0
      && !fairyT.wither.chest && fairyT.finale === null && fairyT.ash === 1e9 && fairyT.pics.every(w => w === 10), JSON.stringify(fairyT));
  // Сторожевой костёр (Павшая застава): from 4:30 the watch fire flares up near the hero; by it the hurt hero mends 1.5 a
  // second; a skeleton drawn off the hero goes to the fire and tramples it; kept 20 s it flares (the foe 50 off burnt for
  // about 60 and thrown back) and leaves a chest; six at it stamp it out in about 4 s, no chest; none in the finale or the forest
  const watchT = await game(() => {
    const S = window.__sr, foot = S.CONFIG.bog.foot;
    const mk = map => { const g = createGame(3, { map }); g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.alarmT = 1e9; g.weapons.length = 0; g.stats.regen = 0; g.stats.crit = -1; return g; };
    const step = (g, n, ev) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); } };
    const g = mk('ruins'), h = g.hero, ev = [], first = g.watchT;
    g.watchT = g.t; step(g, 1, ev); const f = g.watch, dist = Math.round(Math.hypot(f.x - h.x, f.y - h.y - foot));
    h.x = f.x + 10; h.y = f.y - foot; h.hp = 50; step(g, 120, ev); const warm = +(h.hp - 50).toFixed(1);
    h.x = f.x - 100; h.y = f.y - foot;
    const e = S.spawnEnemy(g, 'skeleton', f.x + 60, f.y); e.dmg = 0; e.hp = e.maxHp = 1e4;
    step(g, 300, ev); const lured = { d: Math.round(Math.hypot(e.x - f.x, e.y - f.y)), hp: Math.round(f.hp), bites: ev.filter(v => v === 'watchbite').length };
    e.x = f.x + 50; e.y = f.y; e.speed = 0; const hp0 = f.hp;
    for (let i = 0; i < 60 * 14 && !f.end; i++) step(g, 1, ev);
    const held = { end: f.end, held: g.watchHeld, ev: ev.includes('watchheld'), burnt: Math.round(1e4 - e.hp), kept: Math.round(f.hp) === Math.round(hp0),
      chest: g.pickups.some(p => p.kind === 'chest') || g.pendingChests > 0 };
    step(g, 60, ev); held.pushed = Math.round(e.x - f.x - 50);
    step(g, 60, ev); held.gone = g.watch === null;
    const g2 = mk('ruins'), ev2 = []; g2.watchT = g2.t; step(g2, 1, ev2); const f2 = g2.watch;
    g2.hero.x = f2.x - 150;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, m = S.spawnEnemy(g2, 'skeleton', f2.x + Math.cos(a) * 9, f2.y + Math.sin(a) * 6); m.speed = 0; m.dmg = 0; }
    step(g2, 60 * 5, ev2);
    const out = { end: f2.end, lost: g2.watchLost, ev: ev2.includes('watchout'), at: +(f2.t).toFixed(1), chest: g2.pickups.some(p => p.kind === 'chest') };
    const g3 = mk('ruins'); g3.finale = true; g3.watchT = g3.t; step(g3, 2, []);
    const ga = createGame(1, { map: 'ruins' }); ga.watchHeld = 3;
    return { first, dist, up: ev.includes('watchup'), warm, lured, held, out, finale: g3.watch, forest: mk('forest').watchT,
      ach: checkAchievements(ga, { ach: [], gold: 0 }).includes('watchHeld'), pics: [S.renderer.sprite('watchHearth', 0).width, S.renderer.sprite('watchFlame', 11).width] };
  });
  check('Сторожевой костёр: вспыхивает у героя, греет его, мертвецы идут к огню и топчут его; 20 секунд — вспышка обжигает и отбрасывает, сундук; шестеро затаптывают за 4 секунды',
    watchT.first === 270 && watchT.dist >= 48 && watchT.dist <= 72 && watchT.up && watchT.warm === 3 && watchT.lured.d < 20 && watchT.lured.hp < 95 && watchT.lured.bites > 2
      && watchT.held.end === 'held' && watchT.held.held === 1 && watchT.held.ev && watchT.held.burnt >= 60 && watchT.held.burnt <= 64 && watchT.held.pushed > 10 && watchT.held.kept && watchT.held.chest && watchT.held.gone
      && watchT.out.end === 'out' && watchT.out.lost === 1 && watchT.out.ev && watchT.out.at > 3.9 && watchT.out.at < 4.4 && !watchT.out.chest
      && watchT.finale === null && watchT.forest === 1e9 && watchT.ach && watchT.pics[0] > 20 && watchT.pics[1] > 10, JSON.stringify(watchT));
  // Песчаная ладья (Поющие пески): from 3:30 the wind beaches a sand yacht 55–75 from the hero; walking onto it he is aboard
  // and it sets off the way he walked, fills its sail over half a second (about 95 in the first second), then turns toward
  // the stick (2.6 rad a second) and the dash waits; its bow rams a foe ahead for 30 (+6 a minute, ±10% like any blow) and throws it aside, a foe
  // off its course is left be; after 12 s the sail tears and he walks again; left alone 25 s the wind takes it; none in the
  // finale or the forest
  const sailT = await game(() => {
    const S = window.__sr, foot = S.CONFIG.bog.foot;
    const mk = map => { const g = createGame(5, { map }); g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = g.nextElite = 1e9; g.funnelT = 1e9; g.weapons.length = 0; g.god = true; g.stats.crit = -1; return g; };
    const step = (g, n, mv, ev) => { for (let i = 0; i < n; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, mv || { x: 0, y: 0 }); if (ev) ev.push(...g.events); } };
    const g = mk('dunes'), h = g.hero, ev = [], first = g.sailT;
    g.sailT = g.t; step(g, 1, null, ev); const b = g.sail, dist = Math.round(Math.hypot(b.x - h.x, b.y - h.y - foot));
    h.x = b.x - 30; h.y = b.y - foot; step(g, 30, { x: 1, y: 0 }, ev);   // walks onto it from the left
    const board = { ride: b.ride, rides: g.sailRides, a: +b.a.toFixed(2), ev: ev.includes('sailboard') };
    const x0 = h.x; b.rt = 0; step(g, 60, { x: 1, y: 0 }); const run1 = Math.round(h.x - x0);
    const y0 = h.y; step(g, 30, { x: 0, y: -1 }); const turn = { a: +b.a.toFixed(2), up: Math.round(y0 - h.y) };
    g.dashCd = 0; step(g, 1, { x: 0, y: -1, dash: true }); const dash = h.dashT > 0;
    b.a = 0; const e = S.spawnEnemy(g, 'skeleton', h.x + 30, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4;
    const off = S.spawnEnemy(g, 'skeleton', h.x + 30, h.y + 60); off.speed = 0; off.dmg = 0; off.hp = off.maxHp = 1e4;
    let ram = null;
    for (let i = 0; i < 40 && !ram; i++) { step(g, 1, { x: 0, y: 0 }, ev); if (e.hp < 1e4) ram = { dmg: Math.round(1e4 - e.hp), kb: Math.round(e.kbx) > 0 && Math.round(e.kby) > 0, rams: g.sailRams }; }
    step(g, 30, { x: 0, y: 0 }, ev); ram.once = Math.round(1e4 - e.hp) === ram.dmg; ram.off = off.hp === 1e4;
    for (let i = 0; i < 60 * 12 && !b.end; i++) step(g, 1, { x: 0, y: 0 }, ev);
    const wreck = { end: b.end, rt: +b.rt.toFixed(1), ev: ev.includes('sailend'), best: g.sailBest };
    const x1 = h.x; step(g, 30, { x: -1, y: 0 }); wreck.walk = Math.round(x1 - h.x);
    step(g, 60); wreck.gone = g.sail === null;
    const g2 = mk('dunes'), ev2 = []; g2.sailT = g2.t; step(g2, 1, null, ev2); g2.hero.x -= 200;
    step(g2, 60 * 25 + 5, null, ev2); const left = { end: g2.sail && g2.sail.end, gone: g2.sailGone, ev: ev2.includes('sailgone'), rides: g2.sailRides };
    const g3 = mk('dunes'); g3.finale = true; g3.sailT = g3.t; step(g3, 2);
    const ga = createGame(1, { map: 'dunes' }); ga.sailBest = 30;
    return { first, dist, up: ev.includes('sailup'), board, run1, turn, dash, ram, wreck, left, finale: g3.sail, forest: mk('forest').sailT,
      ach: checkAchievements(ga, { ach: [], gold: 0 }).includes('sailRam'), pic: S.renderer.sprite('sailBoat', 1).width };
  });
  check('Песчаная ладья: ветер пригоняет её к герою; на борту мчит вдвое быстрее, рулит джойстиком, рывок ждёт; нос таранит врага впереди и отбрасывает, через 12 с рассыпается; брошенную уносит ветер',
    sailT.first === 210 && sailT.dist >= 50 && sailT.dist <= 75 && sailT.up && sailT.board.ride && sailT.board.rides === 1 && sailT.board.a === 0 && sailT.board.ev
      && sailT.run1 >= 85 && sailT.run1 <= 100 && sailT.turn.a === -1.3 && sailT.turn.up > 15 && !sailT.dash
      && sailT.ram && sailT.ram.dmg >= 27 && sailT.ram.dmg <= 33 && sailT.ram.kb && sailT.ram.once && sailT.ram.off
      && sailT.wreck.end === 'wreck' && sailT.wreck.rt === 12 && sailT.wreck.ev && sailT.wreck.best >= 1 && sailT.wreck.walk > 25 && sailT.wreck.gone
      && sailT.left.end === 'gone' && sailT.left.gone === 1 && sailT.left.ev && sailT.left.rides === 0
      && sailT.finale === null && sailT.forest === 1e9 && sailT.ach && sailT.pic > 30, JSON.stringify(sailT));
  // Явление Владыки: at 15:00 he no longer walks in from past the edge: a pool of shadow opens 60 ahead of the hero
  // (where he walks, or where he faces when he stands) and the Lord rises out of it, out of reach, for 2.4 s; then
  // 'lordcome' and he can be hurt. In Вечная ночь he comes back the same way (own states)
  const riseT = await game(() => {
    const S = window.__sr;
    const mk = () => { const g = createGame(4, { map: 'forest' }); g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.herdT = 1e9; g.fairyT = 1e9; g.weapons.length = 0; g.god = true; return g; };
    const run = (g, n, mv, ev) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, mv); for (const v of g.events) ev.push([v, g.t]); g.events.length = 0; } };
    const g = mk(), h = g.hero, ev = []; g.t = S.CONFIG.finale.at - 0.01;
    run(g, 2, { x: 1, y: 0 }, ev);
    const L = g.enemies.find(e => e.type === 'dusklord'), at = { dx: Math.round(L.x - h.x), dy: Math.round(L.y - h.y), state: L.state, under: L.under };
    const hp0 = L.hp; S.damageEnemy(g, L, 200, 1, 0, 80); const hitUnder = hp0 - L.hp;
    run(g, 60 * 2.3, { x: 0, y: 0 }, ev); const mid = { state: L.state, moved: Math.round(Math.hypot(L.x - h.x - at.dx, L.y - h.y - at.dy)) };
    run(g, 12, { x: 0, y: 0 }, ev);
    const come = ev.find(e => e[0] === 'lordcome'), fin = ev.find(e => e[0] === 'finale'), hp1 = L.hp; S.damageEnemy(g, L, 200, 1, 0, 0);
    const after = { state: L.state, under: L.under, hit: Math.round(hp1 - L.hp), come: come && fin ? +(come[1] - fin[1]).toFixed(2) : null };
    const g2 = mk(); g2.hero.facing = -1; g2.t = S.CONFIG.finale.at - 0.01; run(g2, 2, { x: 0, y: 0 }, []);
    const L2 = g2.enemies.find(e => e.type === 'dusklord'), still = Math.round(L2.x - g2.hero.x);
    const g3 = mk(), ev3 = []; g3.finale = true; g3.endless = true; g3.endlessFrom = g3.t; g3.nextLord = g3.t; g3.boss = null;
    run(g3, 2, { x: 0, y: -1 }, ev3);
    const L3 = g3.enemies.find(e => e.type === 'dusklord'), night = { back: ev3.some(e => e[0] === 'lordback'), state: L3 && L3.state, dy: L3 && Math.round(L3.y - g3.hero.y) };
    return { at, hitUnder, mid, after, still, night, ev: [...new Set(ev.map(e => e[0]).filter(e => /^lord|finale/.test(e)))] };
  });
  check('Явление Владыки: в 15:00 поднимается из лужи тени в 60 шагах перед героем, 2,4 с неуязвим, потом бой; в Вечной ночи так же',
    riseT.at.dx >= 57 && riseT.at.dx <= 60 && riseT.at.dy === 0 && riseT.at.state === 'arrive' && riseT.at.under && riseT.hitUnder === 0 && riseT.mid.state === 'arrive' && riseT.mid.moved <= 1
      && riseT.after.state !== 'arrive' && !riseT.after.under && riseT.after.hit > 150 && riseT.after.come >= 2.35 && riseT.after.come <= 2.45 && riseT.still === -60
      && riseT.night.back && riseT.night.state === 'arrive' && riseT.night.dy < -35 && riseT.night.dy > -50
      && ['finale', 'lordwave', 'lordcome'].every(e => riseT.ev.includes(e)), JSON.stringify(riseT));
  // Павший знаменосец (ruins): he holds back about 72 from the hero; a foe within his banner's reach marches 1,35 times as
  // fast as one out of it, a guardian is not sped up; with him gone the rally fades at once (own state)
  const bannerT = await game(() => {
    const S = window.__sr, g = createGame(8, { map: 'ruins' }), h = g.hero, ev = [];
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.nextElite = 1e9; g.nextSwarm = 1e9; g.weapons.length = 0; g.god = true;
    const step = n => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); ev.push(...g.events); g.events.length = 0; } };
    const b = S.spawnEnemy(g, 'bannerman', h.x + 130, h.y); b.speed = 0; ev.push(...g.events); g.events.length = 0;
    const mk = (x, y) => { const e = S.spawnEnemy(g, 'skeleton', x, y); e.dmg = 0; e.hp = e.maxHp = 1e4; return e; };
    const near = mk(b.x - 8, b.y + 6), far = mk(h.x - 130, h.y - 6), gd = S.spawnEnemy(g, 'irongolem', b.x + 6, b.y - 20);
    const p0 = [near.x, far.x, gd.x];
    step(30);
    const moved = [Math.abs(near.x - p0[0]), Math.abs(far.x - p0[1])], ratio = +(moved[0] / moved[1]).toFixed(2);
    const out = { up: ev.includes('bannerup'), ratio, guard: gd.rallyT > 0, rallied: g.rallied };
    b.dead = true; step(20); out.after = near.rallyT > 0;
    const g2 = createGame(9, { map: 'ruins' }), h2 = g2.hero; g2.spawnAcc = -1e9; g2.nextBoss = 1e9; g2.nextElite = 1e9; g2.propT = 1e9; g2.weapons.length = 0; g2.god = true;
    const b1 = S.spawnEnemy(g2, 'bannerman', h2.x + 140, h2.y), b2 = S.spawnEnemy(g2, 'bannerman', h2.x - 30, h2.y);
    for (let i = 0; i < 60 * 5; i++) S.stepGame(g2, 1 / 60, { x: 0, y: 0 });
    out.keep = [Math.round(Math.hypot(b1.x - h2.x, b1.y - h2.y)), Math.round(Math.hypot(b2.x - h2.x, b2.y - h2.y))];
    out.pic = S.renderer.sprite('bannerman', 0).width; out.roster = S.MAPS.ruins.roster.includes('bannerman');
    return out;
  });
  check('Павший знаменосец: держится позади, у его знамени враги идут быстрее, страж нет; пал, и ускорение гаснет',
    bannerT.up && bannerT.ratio >= 1.25 && bannerT.ratio <= 1.5 && !bannerT.guard && bannerT.rallied >= 1 && !bannerT.after
      && bannerT.keep.every(d => d >= 50 && d <= 95) && bannerT.pic === 28 && bannerT.roster, JSON.stringify(bannerT));
  // Медальон возмездия: each wound strikes back, a ring round the hero (40 + 4 a level) hurts every foe in it by 16 a
  // level and throws it back; a foe out of the ring is not touched, and without the medallion a wound strikes nothing (own states)
  const revT = await game(() => {
    const S = window.__sr;
    const mk = () => { const g = createGame(6, { map: 'forest' }); g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.herdT = 1e9; g.fairyT = 1e9; g.weapons.length = 0; return g; };
    const foes = g => { const h = g.hero; return [[25, 0], [-20, 15], [0, -30], [120, 0]].map(([dx, dy]) => { const e = S.spawnEnemy(g, 'skeleton', h.x + dx, h.y + dy); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; return e; }); };
    const g = mk(); S.applyUpgrade(g, { kind: 'passive', id: 'revenge', level: 1 }); S.applyUpgrade(g, { kind: 'passive', id: 'revenge', level: 2 });
    const f = foes(g); S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.events.length = 0;
    const x0 = f.map(e => e.x); hurtHero(g, 10, 'skeleton');
    S.stepGame(g, 1 / 60, { x: 0, y: 0 });
    const lost = f.map(e => Math.round(1e4 - e.hp)), pushed = f.map((e, i) => Math.round((e.x - x0[i]) * Math.sign(x0[i] - g.hero.x || 1)));
    const fx = g.fx.find(x => x.type === 'revenge');
    const out = { lv: g.stats.revenge, lost, pushed: pushed[0], rings: g.revenges, dealt: Math.round(g.revengeDmg), ev: g.events.includes('revenge'), r: fx && Math.round(fx.r), text: revengeText(g.stats) };
    const g2 = mk(), f2 = foes(g2); S.stepGame(g2, 1 / 60, { x: 0, y: 0 }); hurtHero(g2, 10, 'skeleton');
    out.plain = f2.map(e => Math.round(1e4 - e.hp)).reduce((a, b) => a + b, 0) + g2.revenges;
    out.pic = S.renderer.sprite('iRevenge', 0).width; out.offered = S.getUpgradeChoices(mk(), 99).some(c => c.id === 'revenge');
    return out;
  });
  check('Медальон возмездия: рана бьёт в ответ волной вокруг героя, ранит и отбрасывает ближних, дальнего не трогает; без медальона ничего',
    revT.lv === 2 && revT.lost.slice(0, 3).every(v => v >= 28 && v <= 71) && revT.lost[3] === 0 && revT.pushed > 1 && revT.rings === 1 && revT.ev && revT.dealt === revT.lost.reduce((a, b) => a + b, 0)
      && revT.r === 48 && revT.text === '32' && revT.plain === 0 && revT.pic === 16 && revT.offered, JSON.stringify(revT));
  // Перламутровая раковина: at the fifth level a foe's shot that would wound the hero glances off with a 60% chance (no
  // wound), and flies straight back at the foe that shot it for 14 + 6 a level; when the roll fails it wounds; without the shell it
  // always wounds (own states; the roll is pinned)
  const shellT = await game(() => {
    const S = window.__sr;
    const run = (lv, roll) => {
      const g = createGame(6, { map: 'forest' }), h = g.hero;
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.nextElite = 1e9; g.nextSwarm = 1e9; g.herdT = 1e9; g.fairyT = 1e9; g.weapons.length = 0; g.stats.crit = -1;
      for (let i = 1; i <= lv; i++) S.applyUpgrade(g, { kind: 'passive', id: 'shell', level: i });
      g.stats.crit = -1;
      const foe = S.spawnEnemy(g, 'skeleton', h.x + 80, h.y); foe.speed = 0; foe.dmg = 0; foe.hp = foe.maxHp = 1e4;
      g.rng = () => roll;
      g.hazards.push({ x: h.x + 74, y: h.y, vx: -150, vy: 0, r: 2, dmg: 9, t: 0, life: 2, dead: false, by: 'shaman' });   // shot by the foe
      const hp0 = h.hp; let ev = false, pearl = null;
      for (let i = 0; i < 60; i++) {
        S.stepGame(g, 1 / 60, { x: 0, y: 0 });
        if (g.events.includes('glance')) ev = true;
        const pr = g.projectiles.find(p => p.pearl); if (pr && !pearl) pearl = { vx: Math.round(pr.vx), dmg: Math.round(pr.dmg) };
        g.events.length = 0;
      }
      return { lost: Math.round(hp0 - h.hp), turned: g.shellTurned, ev, pearl, foe: Math.round(1e4 - foe.hp), fx: g.fx.some(f => f.type === 'glance') || ev, text: shellText(g.stats) };
    };
    const offered = (() => { const g = createGame(6, { map: 'forest' }); return S.getUpgradeChoices(g, 99).some(c => c.id === 'shell'); })();
    return { glance: run(5, 0.5), miss: run(5, 0.7), plain: run(0, 0.5), offered, pic: S.renderer.sprite('iShell', 0).width };
  });
  check('Перламутровая раковина: выстрел отскакивает от героя и бьёт врага, неудачный бросок ранит, без раковины ранит всегда',
    shellT.glance.lost === 0 && shellT.glance.turned === 1 && shellT.glance.ev && shellT.glance.pearl && shellT.glance.pearl.vx > 150 && shellT.glance.pearl.dmg === 44
      && shellT.glance.foe === 44 && shellT.glance.text === '60%' && shellT.miss.lost === 9 && shellT.miss.turned === 0 && shellT.miss.foe === 0
      && shellT.plain.lost === 9 && shellT.plain.turned === 0 && shellT.plain.text === '0' && shellT.offered && shellT.pic === 16, JSON.stringify(shellT));
  // Медвежья лапа: blows throw foes a third harder a level; a thrown foe crashes into the one ahead and knocks it on, and
  // that one the next, like skittles; what they deal counts for the weapon that threw the first. Without the paw nobody
  // bowls. Since C168: three levels, and it takes no item slot (still offered with four items held)
  const pawT = await game(() => {
    const S = window.__sr;
    const run = lv => {
      const g = createGame(6, { map: 'forest', god: true }), h = g.hero, ev = [];
      g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.nextElite = 1e9; g.nextSwarm = 1e9; g.herdT = 1e9; g.fairyT = 1e9; g.weapons.length = 0;
      for (let i = 1; i <= lv; i++) S.applyUpgrade(g, { kind: 'passive', id: 'paw', level: i });
      g.rng = () => 0.5;   // no double blows, no spread in the numbers
      const [A, B, C] = [30, 43, 56].map(x => { const e = S.spawnEnemy(g, 'skeleton', h.x + x, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 500; return e; });
      g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 });
      g.dmgSrc = 'bolt'; S.damageEnemy(g, A, 10, 1, 0, 100); g.dmgSrc = null; const kb = Math.round(A.kbx);
      let fx = false;
      for (let i = 0; i < 40; i++) { g.events.length = 0; S.stepGame(g, 1 / 60, { x: 0, y: 0 }); for (const v of g.events) if (/^bump/.test(v)) ev.push(v); if (g.fx.some(f => f.type === 'bump')) fx = true; }
      return { kb, hit: [A, B, C].map(e => 500 - e.hp).join(), bumps: g.bumps, dmg: Math.round(g.bumpDmg), best: g.bowlBest, bolt: g.dmgBy.bolt, ev: ev.join(), fx, kbB: Math.round(B.x - h.x) };
    };
    const offered = (() => { const g = createGame(6, { map: 'forest' }); return S.getUpgradeChoices(g, 99).some(c => c.id === 'paw'); })();
    const full = (() => { const g = createGame(6, { map: 'forest' }); for (const id of ['might', 'haste', 'tome', 'heart']) S.applyUpgrade(g, { kind: 'passive', id, level: 1 });
      const ids = S.getUpgradeChoices(g, 99).map(c => c.id); return ids.includes('paw') + ',' + ids.includes('armor'); })();
    return { plain: run(0), one: run(1), top: run(3), offered, full, pic: S.renderer.sprite('iPaw', 0).width };
  });
  check('Медвежья лапа: удар отбрасывает сильнее, отброшенный враг сшибает соседей цепочкой, урон за оружием; без лапы никого не сшибает; лапа не занимает место под предмет',
    pawT.plain.kb === 100 && pawT.plain.hit === '10,0,0' && pawT.plain.bumps === 0 && pawT.plain.ev === '' && !pawT.plain.fx
      && pawT.one.kb === 133 && pawT.one.bumps === 1 && /^10,[1-9]\d*,0$/.test(pawT.one.hit) && pawT.one.ev === 'bump' && pawT.one.fx
      && pawT.top.kb === 200 && pawT.top.bumps === 2 && pawT.top.best === 2 && /^10,[1-9]\d+,[1-9]\d*$/.test(pawT.top.hit) && pawT.top.bolt === 10 + pawT.top.dmg
      && pawT.top.kbB > pawT.plain.kbB && pawT.offered && pawT.full === 'true,false' && pawT.pic === 16, JSON.stringify(pawT));
  // Ледяной щитоносец (pass): shots flying into his face shatter on his slab (no damage) six times, then it bursts and
  // he runs half as fast again; a shot from the side and the holy flame round the hero get through at once (own state)
  const shieldT = await game(() => {
    const S = window.__sr, g = createGame(5, { map: 'pass' }), h = g.hero, step = n => { for (let i = 0; i < n; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 }); };
    g.spawnAcc = -1e9; g.propT = 1e9; g.starT = 1e9; g.nextBoss = 1e9; g.nextSwarm = 1e9; g.nextElite = 1e9; g.stats.crit = -1; g.stats.regen = 0;
    const e = S.spawnEnemy(g, 'shieldman', h.x + 50, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e5;
    const look = [e.spr || 'shieldman'], events = new Set();
    let blockedHp = 1e5, t = 0;
    while (e.shield > 0 && t < 1200) { step(1); t++; for (const v of g.events) events.add(v); g.events.length = 0; if (e.shield > 0) blockedHp = e.hp; if (e.shield === 3 && !look[1]) look.push(e.spr); }
    look.push(e.spr);
    const hp0 = e.hp, blocked = g.blocked; step(240); const hurtAfter = Math.round(hp0 - e.hp);
    const side = S.spawnEnemy(g, 'shieldman', h.x, h.y + 200), sideHit = !shieldBlocks(g, side, 300, 0) && side.shield === 6, front = shieldBlocks(g, side, 0, 300) && side.shield === 5;
    // the holy flame round the hero burns him through his slab
    const g2 = createGame(5, { map: 'pass' }), h2 = g2.hero; g2.spawnAcc = -1e9; g2.propT = 1e9; g2.starT = 1e9; g2.nextBoss = 1e9; g2.weapons.length = 0;
    S.applyUpgrade(g2, { kind: 'weapon', id: 'aura', level: 1 });
    const a = S.spawnEnemy(g2, 'shieldman', h2.x + 14, h2.y); a.speed = 0; a.dmg = 0; a.hp = a.maxHp = 1e5;
    for (let i = 0; i < 120; i++) S.stepGame(g2, 1 / 60, { x: 0, y: 0 });
    const aura = { hurt: Math.round(1e5 - a.hp), shield: a.shield };
    // speed: the same foe walks half as fast again once bare
    const g3 = createGame(5, { map: 'pass' }), h3 = g3.hero; g3.spawnAcc = -1e9; g3.propT = 1e9; g3.starT = 1e9; g3.nextBoss = 1e9; g3.weapons.length = 0;
    const m = S.spawnEnemy(g3, 'shieldman', h3.x + 120, h3.y); m.dmg = 0;
    const walk = () => { const x0 = m.x; for (let i = 0; i < 30; i++) S.stepGame(g3, 1 / 60, { x: 0, y: 0 }); return x0 - m.x; };
    const slow = walk(); m.shield = 0; const fast = walk();
    return { t, blocked, blockedHp: Math.round(1e5 - blockedHp), look, block: events.has('block'), broke: events.has('shieldbreak'), hurtAfter,
      sideHit, front, aura, ratio: +(fast / slow).toFixed(2), roster: S.MAPS.pass.roster.includes('shieldman'),
      pics: ['shieldman', 'shieldmanCracked', 'shieldmanBare'].map(n => [0, 1, 2, 3].map(f => S.renderer.sprite(n, f).width).join()) };
  });
  check('Ледяной щитоносец: выстрелы в лицо разбиваются о щит без урона, после шести щит рассыпается и он бежит в полтора раза быстрее; сбоку и кругом пламени бьют сразу',
    shieldT.blocked === 6 && shieldT.blockedHp === 0 && shieldT.look.join() === 'shieldman,shieldmanCracked,shieldmanBare' && shieldT.block && shieldT.broke
      && shieldT.hurtAfter > 0 && shieldT.sideHit && shieldT.front && shieldT.aura.hurt > 0 && shieldT.aura.shield === 6
      && shieldT.ratio > 1.4 && shieldT.ratio < 1.6 && shieldT.roster && shieldT.pics.every(p => p === '26,26,26,26'), JSON.stringify(shieldT));

  // Фонарь-обманка: asleep no weapon seeks it out; it wakes when the hero comes close or a hit lands; it spills gold
  const mimic = await game(() => { const S = window.__sr, g = S.game, h = g.hero;
    for (const e of g.enemies) e.dead = true;
    g.hazards.length = 0; g.projectiles.length = 0;
    const m = S.spawnEnemy(g, 'mimic', h.x + 70, h.y - 45); m.sleep = true; m.state = 'sleep'; m.hp = m.maxHp = 1e4;
    const seen = { asleep: false, woke: false, hitWakes: false, coins: 0 };
    let targeted = false;
    for (let i = 0; i < 90; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.events.length = 0; if (g.projectiles.some(p => p.tgt === m.id)) targeted = true; }
    seen.asleep = !targeted && (m.sleep ? m.hp === m.maxHp : m.hp < m.maxHp);   // nothing seeks it out; only a stray blow that lands (an axe, thorns) wakes it
    if (!seen.asleep) seen.why = { targeted, sleep: m.sleep, hp: m.hp, weapons: g.weapons.map(w => w.id).join() };
    const m3 = S.spawnEnemy(g, 'mimic', h.x - 50, h.y + 60); m3.sleep = true; m3.state = 'sleep'; m3.hp = m3.maxHp = 1e4;
    h.x = m3.x - 12; h.y = m3.y;   // walk right up to a fresh one
    S.stepGame(g, 1 / 60, { x: 0, y: 0 }); seen.woke = !m3.sleep && m3.state === 'wake' && g.events.includes('mimic');
    m3.dead = true; g.events.length = 0;
    const m2 = S.spawnEnemy(g, 'mimic', h.x - 60, h.y + 40); m2.sleep = true; m2.state = 'sleep';
    S.damageEnemy(g, m2, 1, 0, 0, 0); seen.hitWakes = !m2.sleep;
    const before = g.pickups.filter(p => p.kind === 'coin').length;
    S.killEnemy(g, m); seen.coins = g.pickups.filter(p => p.kind === 'coin').length - before;
    m2.dead = true; g.events.length = 0;
    return seen; });
  check('Фонарь-обманка спит, пока не подойдёшь или не ударишь, и рассыпает золото', mimic.asleep && mimic.woke && mimic.hitWakes && mimic.coins >= 6,
    JSON.stringify(mimic));

  // 4. the end of the run banks gold, the bestiary and the armory
  // (a level-up card left open would pause the run, so take it and keep new ones from coming)
  if (await game(() => !!document.querySelector('.card[data-i="0"]'))) { await p.tap('.card[data-i="0"]'); await wait(300); }
  await game(() => { const g = window.__sr.game; g.pendingLevels = 0; g.pendingChests = 0; g.gems.length = 0; g.pickups.length = 0; });
  // low health (here, at the run's end: these seconds of play would shift the timed checks above): below 30% the heart beats, quicker as health falls, and dark red throbs in from the edges; healed, it stops and drains away
  const heart = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, r = S.renderer, wait = ms => new Promise(res => setTimeout(res, ms));
    const keep = { god: g.god, regen: g.stats.regen, iframes: h.iframes, hp: h.hp }, log = [], peaks = [], bt = r.beat;
    const cv = document.getElementById('screen'), corners = () => {   // how much redder than green the four corners of the field are
      const c = cv.getContext('2d'), w = cv.width, hh = cv.height; let sum = 0, n = 0;
      for (const [x, y] of [[0, 0], [w - 8, 0], [0, hh - 8], [w - 8, hh - 8]]) {
        const d = c.getImageData(x, y, 8, 8).data;
        for (let i = 0; i < d.length; i += 4) { sum += d[i] - d[i + 1]; n++; }
      }
      return Math.round(sum / n);
    };
    const most = async () => { let m = -999; for (let i = 0; i < 4; i++) { m = Math.max(m, corners()); await wait(90); } return m; };
    r.beat = () => { log.push(performance.now()); bt(); setTimeout(() => peaks.push(corners()), 60); };   // just after the throb
    const xn = g.xpNext; g.xpNext = 1e9;   // no level-up opens cards (they would stop the heart: it beats only in play)
    h.iframes = 1e9; await wait(300);   // no blow lands, so no hurt tint reddens the screen
    const calm = await most();
    g.god = false; g.stats.regen = 0; h.hp = h.maxHp * 0.25;
    await wait(2100); const slow = log.length, red = Math.max(...peaks.slice(1), -999);
    h.hp = h.maxHp * 0.05; await wait(2100); const fast = log.length - slow;
    h.hp = h.maxHp; await wait(1300); const after = log.length - slow - fast, healed = await most();
    r.beat = bt; g.god = keep.god; g.stats.regen = keep.regen; h.iframes = keep.iframes; h.hp = keep.hp; g.xpNext = xn;
    const gap = (a, b) => Math.round(log[b] - log[a]);
    return { slow, fast, after, slowGap: slow > 1 ? gap(0, 1) : 0, fastGap: fast > 1 ? gap(slow + fast - 2, slow + fast - 1) : 0, calm, red, healed, peaks };
  });
  check('мало здоровья: бьётся сердце, чаще ближе к смерти, края наливаются красным; вылечился, и всё стихло', heart.slow >= 2 && heart.fast >= 2
    && heart.fastGap < heart.slowGap * 0.8 && heart.after === 0 && heart.red > heart.calm + 15 && heart.healed < heart.red - 15, JSON.stringify(heart));

  // the canvas checks below need a live field: no level or chest earned in between may open its cards (a stale canvas reads blank)
  await game(() => { const g = window.__sr.game; g.xpNext = 1e9; g.pendingLevels = 0; g.pendingChests = 0; g.offer = null; g.gems.length = 0; g.pickups.length = 0;
    if (!document.getElementById('overlay').hidden) resume(); });
  // a guardian's slam ring lies on the ground; with a crowd standing on it, its rim is drawn again over the foes
  const rims = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, c = document.getElementById('screen'), sleep = ms => new Promise(r => setTimeout(r, ms));
    const red = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] < 150 && d[i + 2] < 120 && d[i] - d[i + 1] > 80) n++; return n; };
    const acc = g.spawnAcc, keep = g.weapons.slice(), xn = g.xpNext; g.spawnAcc = -1e9; g.weapons.length = 0; g.xpNext = 1e9; for (const e of g.enemies) e.dead = true;
    const R = 34, gx = h.x + 30, gy = h.y - 50, golem = S.spawnEnemy(g, 'golem', gx, gy); golem.speed = 0; golem.dmg = 0; golem.hp = golem.maxHp = 1e7;
    const crowd = [], at = [];
    for (let i = 0; i < 26; i++) { const a = Math.PI * (0.25 + 1.5 * i / 25); at.push([gx + Math.cos(a) * R, gy + 4 + Math.sin(a) * R * 0.7]); }
    for (const [x, y] of at) { const e = S.spawnEnemy(g, 'troll', x, y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e7; crowd.push(e); }
    let slam = false;
    const pin = setInterval(() => { crowd.forEach((e, i) => { [e.x, e.y] = at[i]; e.kbx = e.kby = 0; }); golem.x = gx; golem.y = gy;
      if (slam) { golem.state = 'slam'; golem.stateT = 0.5; } else { golem.state = null; golem.slamCd = 99; } }, 15);
    await sleep(400); const calm = red();
    slam = true; await sleep(400); const winding = red();
    clearInterval(pin); golem.dead = true; for (const e of crowd) e.dead = true;
    g.spawnAcc = acc; g.weapons.push(...keep); g.xpNext = xn;
    return { calm, winding };
  });
  check("кольцо удара стража видно и поверх толпы, стоящей на нём", rims.winding - rims.calm > 120, JSON.stringify(rims));
  // a boar winding up its rush: the edges of its lane are drawn again over a crowd standing in it
  const lanes = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, c = document.getElementById('screen'), sleep = ms => new Promise(r => setTimeout(r, ms));
    const red = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] < 150 && d[i + 2] < 120 && d[i] - d[i + 1] > 80) n++; return n; };
    const acc = g.spawnAcc, keep = g.weapons.slice(), xn = g.xpNext; g.spawnAcc = -1e9; g.weapons.length = 0; g.xpNext = 1e9; for (const e of g.enemies) e.dead = true;
    const bx = h.x + 50, by = h.y - 45, boar = S.spawnEnemy(g, 'boar', bx, by); boar.dmg = 0; boar.hp = boar.maxHp = 1e7;
    const crowd = [], at = [];
    for (let i = 0; i < 16; i++) at.push([bx - 8 - i * 5.5, by + 3 + (i % 2) * 4]);
    for (const [x, y] of at) { const e = S.spawnEnemy(g, 'troll', x, y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e7; crowd.push(e); }
    let wind = false, run = true;
    const pin = () => { if (!run) return; crowd.forEach((e, i) => { [e.x, e.y] = at[i]; e.kbx = e.kby = 0; });
      boar.x = bx; boar.y = by; boar.kbx = boar.kby = 0; boar.cdx = -1; boar.cdy = 0;
      if (wind) { boar.state = 'windup'; boar.stateT = 0.12; } else { boar.state = null; boar.actCd = 99; } requestAnimationFrame(pin); };
    pin();
    await sleep(400); const calm = red();
    wind = true; await sleep(400); const winding = red();
    run = false; boar.dead = true; for (const e of crowd) e.dead = true;
    g.spawnAcc = acc; g.weapons.push(...keep); g.xpNext = xn;
    return { calm, winding };
  });
  check('полоса рывка вепря видна и поверх толпы, стоящей на ней', lanes.winding - lanes.calm > 100, JSON.stringify(lanes));
  // a singing face waking: the line where its song will start is drawn again over a crowd standing on it
  const song = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, c = document.getElementById('screen'), sleep = ms => new Promise(r => setTimeout(r, ms));
    const cream = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 180 && d[i + 2] > 100 && d[i + 2] < 190 && d[i] - d[i + 2] > 50) n++; return n; };
    const acc = g.spawnAcc, keep = g.weapons.slice(), xn = g.xpNext; g.spawnAcc = -1e9; g.weapons.length = 0; g.xpNext = 1e9; for (const e of g.enemies) e.dead = true;
    const fx = h.x - 30, fy = h.y - 70, face = S.spawnEnemy(g, 'face', fx, fy); face.hp = face.maxHp = 1e7; face.dmg = 0;
    const crowd = [], at = [];
    for (let i = 0; i < 16; i++) at.push([fx + 10 + i * 4.5, fy + 2 + (i % 2) * 3]);
    for (const [x, y] of at) { const e = S.spawnEnemy(g, 'troll', x, y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e7; crowd.push(e); }
    let wake = false, run = true;
    const pin = () => { if (!run) return; crowd.forEach((e, i) => { [e.x, e.y] = at[i]; e.kbx = e.kby = 0; });
      face.x = fx; face.y = fy; face.spin = 1;   // the song line points away from the hero: he is never in it
      if (wake) { face.state = 'wake'; face.stateT = 0.1; face.ang = face.ang0 = 0; } else { face.state = 'idle'; face.restT = 99; }
      requestAnimationFrame(pin); };
    pin();
    await sleep(400); const calm = cream();
    wake = true; await sleep(400); const waking = cream();
    run = false; face.dead = true; for (const e of crowd) e.dead = true;
    g.spawnAcc = acc; g.weapons.push(...keep); g.xpNext = xn;
    return { calm, waking };
  });
  check('поющий лик просыпается: линия, откуда пойдёт песня, видна и поверх толпы', song.waking - song.calm > 120, JSON.stringify(song));
  // Тяжёлая сума: a burlap pouch is drawn on the hero's back while the trial is on (fuller bar, bigger pouch); none without it
  const pouchPic = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, c = document.getElementById('screen'), sleep = ms => new Promise(r => setTimeout(r, ms));
    const sack = () => { const w = 120, x0 = Math.round(c.width / 2 - w / 2), y0 = Math.round(c.height / 2 - w / 2), d = c.getContext('2d').getImageData(x0, y0, w, w).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if ((Math.abs(d[i] - 138) < 8 && Math.abs(d[i + 1] - 106) < 8 && Math.abs(d[i + 2] - 66) < 8) || (Math.abs(d[i] - 176) < 8 && Math.abs(d[i + 1] - 140) < 8 && Math.abs(d[i + 2] - 90) < 8)) n++; return n; };
    const acc = g.spawnAcc, keep = g.weapons.slice(), xn = g.xpNext, xp = g.xp, ch = g.challenges; g.spawnAcc = -1e9; g.weapons.length = 0; for (const e of g.enemies) e.dead = true;
    g.xpNext = 1e9; g.xp = 0; h.iframes = 0;
    await sleep(300); const off = sack();
    g.challenges = (ch || []).concat('pouch'); g.xp = 0.1e9; await sleep(300); const light = sack();
    g.xp = 0.95e9; await sleep(300); const heavy = sack();
    g.challenges = ch; g.spawnAcc = acc; g.weapons.push(...keep); g.xpNext = xn; g.xp = xp; g.pouchWarned = false;
    return { off, light, heavy };
  });
  check('Тяжёлая сума видна на спине героя и растёт с полоской опыта; без испытания её нет', pouchPic.light - pouchPic.off > 8 && pouchPic.heavy > pouchPic.light + 20, JSON.stringify(pouchPic));
  // Колесо года: the season's motes drift round the hero (spring petals), and none without the omen
  const yearPic = await game(async () => {
    const S = window.__sr, g = S.game, c = document.getElementById('screen'), sleep = ms => new Promise(r => setTimeout(r, ms));
    const pink = () => { const w = 120, x0 = Math.round(c.width / 2 - w / 2), y0 = Math.round(c.height / 2 - w / 2), d = c.getContext('2d').getImageData(x0, y0, w, w).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 255) < 10 && Math.abs(d[i + 1] - 176) < 14 && Math.abs(d[i + 2] - 204) < 14 || Math.abs(d[i] - 255) < 6 && Math.abs(d[i + 1] - 228) < 8 && Math.abs(d[i + 2] - 238) < 8) n++; return n; };
    const om = g.omens.slice(), was = g.yearSeason;
    await sleep(250); const off = pink();
    g.omens.push('year'); g.yearSeason = 0; let on = 0; for (let i = 0; i < 4; i++) { await sleep(120); on = Math.max(on, pink()); }
    g.omens = om; g.yearSeason = was;
    return { off, on };
  });
  check('Колесо года: весной вокруг героя летят лепестки; без знамения их нет', yearPic.on - yearPic.off >= 6, JSON.stringify(yearPic));
  // a crowd standing in the holy flame: its ticks and burns wash the foes pale instead of flashing them white, so the
  // ring round the hero doesn't pulse into a white cloud (before: about half the box went white every quarter second)
  const flame = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, c = document.getElementById('screen'), sleep = ms => new Promise(r => setTimeout(r, ms));
    const white = () => { const d = c.getContext('2d').getImageData(Math.round(c.width / 2 - 45), Math.round(c.height / 2 - 45), 90, 90).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 245 && d[i + 1] > 245 && d[i + 2] > 245) n++; return n; };
    const acc = g.spawnAcc, keep = g.weapons.slice(), xn = g.xpNext, ifr = h.iframes; g.spawnAcc = -1e9; g.xpNext = 1e9; h.iframes = 1e9; for (const e of g.enemies) e.dead = true; g.hazards = g.hazards.filter(z => z.kind !== 'snowball');   // a yeti's snowball still rolling would flatten the crowd (white, crits)
    g.weapons.length = 0; g.projectiles.length = 0; addWeapon(g, 'aura'); const w = g.weapons[0]; w.level = 5; w.st = weaponStats('aura', 5, 0);
    const hx = h.x, hy = h.y, crowd = [], at = [];
    for (let i = 0; i < 22; i++) { const a = i * 2.399, r = 13 + (i % 4) * 6; at.push([hx + Math.cos(a) * r, hy + Math.sin(a) * r * 0.8]); }
    at.forEach(([x, y], i) => { const e = S.spawnEnemy(g, i % 3 ? 'skeleton' : 'troll', x, y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e7; crowd.push(e); });
    // only this crowd on the field: a swarm or an elite turning up (a yeti and its snowball) would strike it white,
    // and so would runes or blades the run's own weapons left out (cleared above)
    let run = true; const mine = new Set(crowd), pin = () => { if (!run) return; h.x = hx; h.y = hy; crowd.forEach((e, i) => { [e.x, e.y] = at[i]; e.kbx = e.kby = 0; });
      for (const e of g.enemies) if (!mine.has(e)) e.dead = true; for (const z of g.hazards) if (z.kind === 'snowball') z.dead = true; requestAnimationFrame(pin); }; pin();
    await sleep(900);
    const ws = []; let soft = 0, hard = 0, most = 0, crits = 0;
    const ids = new Set(crowd.map(e => e.id));
    for (let i = 0; i < 25; i++) {
      ws.push(white()); for (const e of crowd) if (e.flash > 0) e.soft ? soft++ : hard++;
      const per = {}; for (const f of g.fx) if (f.type === 'num' && ids.has(f.foe)) per[f.foe] = (per[f.foe] || 0) + 1;
      most = Math.max(most, ...Object.values(per), 0); crits += g.fx.filter(f => f.type === 'num' && f.crit && crowd.some(e => Math.abs(f.x - e.x) < 1.5 && f.y < e.y - e.r - 1.5 && f.y > e.y - e.r - 17)).length;   // over a foe of the crowd, drifting up (a stray foe nearby may take a crit)
      await sleep(40);
    }
    const total = Math.max(0, ...g.fx.filter(f => f.tick && ids.has(f.foe)).map(f => f.v));
    run = false; for (const e of crowd) e.dead = true;
    g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc; g.xpNext = xn; h.iframes = ifr;
    return { min: Math.min(...ws), max: Math.max(...ws), soft, hard, most, crits, total };
  });
  check('толпа в святом пламени бледнеет от тиков, а не вспыхивает белым облаком', flame.soft > 20 && flame.hard === 0 && flame.max - flame.min < 1200, JSON.stringify(flame));
  check('тики пламени копятся в одно число над врагом: не больше одного числа на врага, без больших чисел двойного удара', flame.most === 1 && flame.crits === 0 && flame.total > 60, JSON.stringify(flame));
  // the same for a thicket of thorns: a crowd standing in it is pricked twice a second, pale and with one number each
  const thicket = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, sleep = ms => new Promise(r => setTimeout(r, ms));
    const acc = g.spawnAcc, keep = g.weapons.slice(), xn = g.xpNext, ifr = h.iframes; g.spawnAcc = -1e9; g.xpNext = 1e9; h.iframes = 1e9; for (const e of g.enemies) e.dead = true; g.hazards = g.hazards.filter(z => z.kind !== 'snowball');   // a yeti's snowball still rolling would flatten the crowd (white, crits)
    g.weapons.length = 0; g.projectiles.length = 0; addWeapon(g, 'thorns'); const w = g.weapons[0]; w.level = 5; w.st = weaponStats('thorns', 5, 0);
    const hx = h.x, hy = h.y, crowd = [], at = [];
    for (let i = 0; i < 22; i++) { const a = i * 2.399, r = 13 + (i % 4) * 8; at.push([hx + Math.cos(a) * r, hy + Math.sin(a) * r * 0.8]); }
    at.forEach(([x, y], i) => { const e = S.spawnEnemy(g, i % 3 ? 'skeleton' : 'troll', x, y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e7; crowd.push(e); });
    // only this crowd on the field: a swarm or an elite turning up (a yeti and its snowball) would strike it white
    let run = true; const mine = new Set(crowd), pin = () => { if (!run) return; h.x = hx; h.y = hy; crowd.forEach((e, i) => { [e.x, e.y] = at[i]; e.kbx = e.kby = 0; });
      for (const e of g.enemies) if (!mine.has(e)) e.dead = true; for (const z of g.hazards) if (z.kind === 'snowball') z.dead = true; requestAnimationFrame(pin); }; pin();
    await sleep(2000);
    const ids = new Set(crowd.map(e => e.id)); let soft = 0, hard = 0, most = 0;
    for (let i = 0; i < 20; i++) {
      for (const e of crowd) if (e.flash > 0) e.soft ? soft++ : hard++;
      const per = {}; for (const f of g.fx) if (f.type === 'num' && ids.has(f.foe)) per[f.foe] = (per[f.foe] || 0) + 1;
      most = Math.max(most, ...Object.values(per), 0); await sleep(50);
    }
    run = false; for (const e of crowd) e.dead = true; g.projectiles = g.projectiles.filter(q => q.kind !== 'thorn');
    g.weapons.length = 0; g.weapons.push(...keep); g.spawnAcc = acc; g.xpNext = xn; h.iframes = ifr;
    return { soft, hard, most };
  });
  check('тернии колют толпу бледно и одним числом на врага', thicket.soft > 10 && thicket.hard === 0 && thicket.most === 1, JSON.stringify(thicket));
  // a crowd in front of the hero hides him: then he shows through it with a warm ring round him (and his health bar on top); alone again, it fades
  const xray = await game(async () => {
    const S = window.__sr, g = S.game, h = g.hero, c = document.getElementById('screen'), sleep = ms => new Promise(r => setTimeout(r, ms));
    const ring = () => { const x0 = Math.round(c.width * 0.4), d = c.getContext('2d').getImageData(x0, 0, Math.round(c.width * 0.2), c.height).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 255) < 14 && Math.abs(d[i + 1] - 240) < 14 && Math.abs(d[i + 2] - 176) < 14) n++; return n; };
    const acc = g.spawnAcc, keep = g.weapons.slice(), xn = g.xpNext; g.spawnAcc = -1e9; g.weapons.length = 0; g.xpNext = 1e9; for (const e of g.enemies) e.dead = true;   // no blow knocks the crowd off him, no level opens cards
    await sleep(500); const clear = ring();
    // three skeletons at his feet, just far enough apart that they don't shove one another (a packed crowd jostles
    // between the pin and the frame, more where it shares a grid cell: the check then failed only in some spots)
    const hx = h.x, hy = h.y, crowd = [], offs = [[-5, 3], [5, 3], [0, 12]], spot = i => [hx + offs[i][0], hy + offs[i][1]];
    for (let i = 0; i < 3; i++) { const e = S.spawnEnemy(g, 'skeleton', ...spot(i)); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e6; crowd.push(e); }
    // they stay packed at his feet, and he stays put: every frame, or the crowd shoves him clear of it between pins
    let pinning = true; const pinF = () => { if (!pinning) return; h.x = hx; h.y = hy; crowd.forEach((e, i) => { [e.x, e.y] = spot(i); e.kbx = e.kby = 0; }); requestAnimationFrame(pinF); }; pinF();
    const pin = { stop: () => { pinning = false; } };
    let hid = 0; for (let i = 0; i < 16 && hid < clear + 40; i++) { await sleep(100); hid = Math.max(hid, ring()); }   // eased in: give it a moment (a hitch can hold the first frames)
    pin.stop(); for (const e of crowd) e.dead = true;
    await sleep(600); const after = ring();
    g.spawnAcc = acc; g.weapons.push(...keep); g.xpNext = xn;
    return { clear, hid, after, panel: !document.getElementById('overlay').hidden };
  });
  check('герой в толпе просвечивает сквозь неё с тёплым контуром, без толпы контур гаснет', xray.hid > xray.clear + 25 && xray.after < xray.clear + 8, JSON.stringify(xray));
  // a banner and a pop-up hang over the top edge: an arrow there (and its picture) steps down below them while they show, and back after
  const covered = await game(async () => {
    const g = window.__sr.game, c = document.getElementById('screen'), sleep = ms => new Promise(r => setTimeout(r, ms));
    const goldRows = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, ys = []; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 207 && d[i + 2] === 90) ys.push(Math.floor(i / 4 / c.width)); return ys; };
    const keep = g.pickups.slice(); g.pickups.length = 0;
    const toast = document.getElementById('toast'); for (let i = 0; i < 40 && !toast.hidden; i++) nextToast();   // whatever pop-ups and banner are up go first
    document.getElementById('banner').hidden = true; coverMark();
    g.pickups.push({ kind: 'chest', x: g.hero.x, y: g.hero.y - 900 }); await sleep(350);
    const rows = () => ['bossbar', 'vowbar', 'evbar'].map(id => document.getElementById(id).hidden).join(), top0 = Math.min(...goldRows()), rows0 = rows();   // a row of the live run's own (a map event) coming or going moves the arrow too
    showBanner('Метель! Ветер дует вправо', ''); achToast('survive5'); await sleep(450);
    const k = c.height / c.getBoundingClientRect().height, t = document.getElementById('toast').getBoundingClientRect(), b = document.getElementById('banner').getBoundingClientRect();
    const under = goldRows(), low = Math.max(t.bottom, b.bottom) * k;
    nextToast(); document.getElementById('banner').hidden = true; coverMark(); await sleep(450);
    const top1 = Math.min(...goldRows()), same = rows() === rows0;
    g.pickups.length = 0; g.pickups.push(...keep);
    return { top0, low: Math.round(low), min: Math.min(...under), n: under.length, top1, same, shown: t.height > 0 && b.height > 0 };
  });
  check('стрелка у верхнего края уходит из-под надписи и всплывашки, пока они видны, и потом возвращается', covered.shown && covered.top0 < covered.low
    && covered.n > 10 && covered.min > covered.low && (covered.same ? Math.abs(covered.top1 - covered.top0) <= 3 : covered.top1 < covered.low), JSON.stringify(covered));
  // the mix: hits, kills and crystals crowding in share a falling level; a sound that matters (a level) hushes them for a moment; alone again, they play full
  const mixed = await game(async () => {
    const sfx = window.__sr.sfx, sleep = ms => new Promise(r => setTimeout(r, ms));
    if (!sfx.on) return { off: true };
    showPause(); await sleep(1600);   // paused, the field makes no sound; what it played before has left the count
    sfx.play('hit'); const lone = sfx.mix;
    for (let i = 0; i < 60; i++) { sfx.play('hit'); sfx.play('kill'); sfx.play('gem'); await sleep(16); }
    const crowd = sfx.mix;
    sfx.play('levelup'); await sleep(60); sfx.play('kill'); const hushed = sfx.mix;
    await sleep(1800); sfx.play('hit'); const after = sfx.mix;
    resume();
    return { lone, crowd, hushed, after };
  });
  check('звук: мелкие удары в густой битве тише вместе, важный звук на миг их приглушает, потом снова полная громкость', !mixed.off && mixed.lone.level === 1 && !mixed.lone.hushed
    && mixed.crowd.level < 0.65 && mixed.hushed.hushed && mixed.hushed.level < mixed.crowd.level * 0.5 && mixed.after.level === 1 && !mixed.after.hushed, JSON.stringify(mixed));

  // how bright the field is where the hero stands and in its corners (to see the dark close in on all but him when he falls)
  const lightAt = () => game(() => { const cv = document.getElementById('screen'), c = cv.getContext('2d'), w = cv.width, h = cv.height;
    const lum = (x, y, bw, bh) => { const d = c.getImageData(x, y, bw, bh).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3; };
    return { mid: lum(Math.round(w / 2) - 16, Math.round(h / 2) - 14, 32, 28), rim: [[0, 0], [w - 16, 0], [0, h - 16], [w - 16, h - 16]].reduce((a, [x, y]) => a + lum(x, y, 16, 16), 0) / 4 }; });
  const lits = []; for (let i = 0; i < 5; i++) { lits.push(await lightAt()); await wait(120); }   // the middle one of five: a flash of the live run over the hero in one frame passed for his usual light
  const lit0 = lits.sort((a, b) => a.mid - b.mid)[2];
  await game(() => { const g = window.__sr.game; g.god = false; g.revivesUsed = 9; g.gold = 25; g.killsBy = { slime: 2 }; g.hurtBy = { skeleton: 40, meteor: 12.4, slime: 3 }; g.lastHurt = 'slime'; g.dodges = 0; g.stats.regen = 0; g.hero.hp = 0; g.hero.iframes = 1; });   // iframes: a foe touching him in the last frame took the last blow («Раны» flaked); regen 0 and the vine's
  // guard: a heal before the next step's death check lifted him off 0 and a wraith struck the last blow 1 s later
  // the death plays out in game time (frames are capped at 0.1 s), so a slow headless frame rate stretches it: poll
  for (let i = 0; i < 40 && !(await game(() => !!document.getElementById('againBtn'))); i++) await wait(250);
  const lit1 = await lightAt(), fallLight = { mid: +(lit1.mid / lit0.mid).toFixed(2), rim: +(lit1.rim / lit0.rim).toFixed(2) };
  check('герой падает: опрокидывается поверх врагов, тьма сгущается вокруг, а над ним светлее', fallLight.mid > 0.65 && fallLight.rim < 0.45 && fallLight.mid > fallLight.rim * 1.8,
    JSON.stringify({ fallLight, lit0, lit1 }));
  check('экран итогов', await game(() => !!document.getElementById('againBtn')),
    await game(() => JSON.stringify({ over: window.__sr.game && window.__sr.game.over, hp: window.__sr.game && window.__sr.game.hero.hp, cards: document.querySelectorAll('.card').length })));
  const fallenMus = await game(() => window.__sr.musicTrack());
  check('итоги после падения играют свою тему «Павший», не меню', fallenMus === 'fallen', fallenMus);
  // «Раны»: who took the health, most first, with a map event among them; the last blow is ringed and named
  const hurtRows = await game(() => ({ lbl: [...document.querySelectorAll('#panel .lbl')].map(e => e.textContent).find(t => /^Раны/.test(t)),
    rows: [...document.querySelectorAll('.dmg.hurt li')].map(li => li.querySelector('span').textContent + '|' + li.querySelector('b').textContent + (li.classList.contains('kill') ? '|kill' : '')) }));
  check('итоги: «Раны» — кто сколько здоровья отнял, последний удар отмечен',
    hurtRows.lbl === 'Раны · 55 здоровья' && hurtRows.rows.join() === 'Костяной воин|40,Огненный дождь|12,Болотный слизеньпоследний удар|3|kill', JSON.stringify(hurtRows));
  // and a word of advice under it when one foe or event with a way round it took 30% or more: shooters (the dead archer his
  // own since C245: his arrows stick in the crowd), guardians, map events; none for a plain biter on top (the skeleton above) or a share under 30%
  const advice = await game(() => { const g = window.__sr.game, keep = g.hurtBy, last = g.lastHurt, tipOf = by => { g.hurtBy = by;
      const d = document.createElement('div'); d.innerHTML = hurtList(false); const t = d.querySelector('.htip'); return t ? t.textContent : ''; };
    const out = { shown: !!document.querySelector('#panel .htip'), shaman: tipOf({ shaman: 30, skeleton: 20 }), archer: tipOf({ archer: 9, rat: 1 }),
      golem: tipOf({ crystalgolem: 50 }), herd: tipOf({ herd: 20, troll: 10 }), low: tipOf({ boar: 10, skeleton: 31 }), boar: tipOf({ boar: 10, skeleton: 9, troll: 9 }) };
    g.hurtBy = keep; g.lastHurt = last; return out; });
  check('итоги: под «Ранами» совет, как уйти от того, кто ранил больше всех (30% и больше)', !advice.shown && /^Совет.*огонёк в руке, шагни в сторону/.test(advice.shaman)
    && /^Совет.*шагни в сторону.*держи толпу между собой и стрелком/.test(advice.archer) && /^Совет.*загорелся круг, выйди/.test(advice.golem) && /^Совет.*пыльной полосе/.test(advice.herd) && advice.low === ''
    && /^Совет.*Вепрь/.test(advice.boar), JSON.stringify(advice));
  // a foe's shot that flies just past the hero (or through a dash) is a near miss: counted, a whistle and wind streaks;
  // one further off is not, nor one that hits. The results count them beside the wounds
  const graze = await game(() => {
    const S = window.__sr, s = createGame(7, { map: 'forest', god: true }), h = s.hero; s.spawnAcc = -1e9; s.enemies.length = 0;
    const rr = 3 + h.r, shot = (side, extra = {}) => s.hazards.push({ x: h.x - 60, y: h.y + side, vx: 60, vy: 0, r: 3, dmg: 6, t: 0, life: 3, dead: false, by: 'shaman', ...extra });
    const run = () => { const ev = [], fx = []; for (let i = 0; i < 150; i++) { S.stepGame(s, 1 / 60, { x: 0, y: 0 }); ev.push(...s.events.splice(0)); fx.push(...s.fx.filter(f => f.type === 'graze')); } return { n: s.dodges, ev: ev.filter(e => e === 'graze').length, fx: fx.length > 0 }; };
    shot(rr + 4); const near = run();
    shot(rr + S.CONFIG.graze + 6); const far = run();
    shot(0); const hit = run(), hurt = Math.round(s.hurtBy.shaman || 0);
    const g = S.game, keep = [g.hurtBy, g.dodges]; g.hurtBy = { shaman: 30 }; g.dodges = 21; const d = document.createElement('div'); d.innerHTML = hurtList(false);
    const lbl = d.querySelector('.lbl').textContent; [g.hurtBy, g.dodges] = keep;
    s.dodges = 149; const ach149 = checkAchievements(s, {}).includes('windEars'); s.dodges = 150; const ach150 = checkAchievements(s, {}).includes('windEars');
    return { near, far, hit, hurt, lbl, ach149, ach150 };
  });
  check('выстрел впритирку мимо героя: свист, следы ветра, счёт «ушёл от N выстрелов»; дальний и попавший не в счёт; 150 за забег — «Ветер в ушах»',
    graze.near.n === 1 && graze.near.ev === 1 && graze.near.fx && graze.far.n === 1 && graze.hit.n === 1 && graze.hurt > 0 && graze.lbl === 'Раны · 30 здоровья · ушёл от 21 выстрела' && !graze.ach149 && graze.ach150,
    JSON.stringify(graze));
  // a ranged foe's windup is heard: a hex gathers (castup) before it flies (cast), a bowstring is drawn (draw) before the arrow leaves it (loose)
  const windup = await game(() => {
    const S = window.__sr, out = {}, keep = ['castup', 'draw', 'cast', 'loose'];
    for (const [map, type] of [['forest', 'shaman'], ['ruins', 'archer']]) {
      const s = createGame(9, { map, god: true }), h = s.hero; s.spawnAcc = -1e9; s.enemies.length = 0;
      const e = spawnEnemy(s, type, h.x + 70, h.y); e.actCd = 0;
      const ev = [];
      for (let i = 0; i < 150 && !ev.includes('cast') && !ev.includes('loose'); i++) { S.stepGame(s, 1 / 60, { x: 0, y: 0 }); ev.push(...s.events.splice(0).filter(x => keep.includes(x))); }
      out[type] = ev.join();
    }
    return out;
  });
  // Двойной удар has its own sound: a crit blow sends 'crithit' instead of 'hit'; a crit scorch (flame tick) stays a plain 'hit'
  const crits = await game(() => {
    const S = window.__sr, s = createGame(11, { map: 'forest', god: true }), h = s.hero; s.spawnAcc = -1e9; s.enemies.length = 0;
    const hitOnce = (crit, soft) => { const e = spawnEnemy(s, 'troll', h.x + 40, h.y); s.stats.crit = crit; s.softHit = soft; s.events.length = 0;
      damageEnemy(s, e, 1, 1, 0, 0); s.softHit = false; return s.events.filter(x => x === 'hit' || x === 'crithit').join(); };
    return { crit: hitOnce(5, false), plain: hitOnce(-1, false), scorch: hitOnce(5, true) };
  });
  check('двойной удар звучит по-своему, обычный и тик пламени как раньше', crits.crit === 'crithit' && crits.plain === 'hit' && crits.scorch === 'hit', JSON.stringify(crits));
  check('замах стрелка слышен: шаман собирает заклятье перед броском, лучник натягивает тетиву перед выстрелом', windup.shaman === 'castup,cast' && windup.archer === 'draw,loose', JSON.stringify(windup));
  // the results roll up from zero and land on the run's numbers (level, foes beaten, gold)
  const roll = await game(async () => {
    const g = window.__sr.game, nums = () => [...document.querySelectorAll('#panel .roll')].map(b => +b.textContent);
    const early = nums(); await new Promise(r => setTimeout(r, 1400));
    return { early, late: nums(), want: [g.level, g.kills, g.earned] };
  });
  check('итоги забега считаются от нуля и встают на свои числа', roll.early.length === 3 && roll.early.some((v, i) => v < roll.want[i])
    && roll.late.join() === roll.want.join(), JSON.stringify(roll));
  const end = await game(() => JSON.parse(localStorage.getItem('sr_meta')));
  check('золото, бестиарий и оружейная пополнены', end.gold >= saved.gold + 25 && end.beasts.slime === 14 && end.arms.axe === 2,   // the abandoned run and the new one both held the axe
    JSON.stringify({ gold: end.gold, slime: end.beasts.slime, axe: end.arms.axe }));
  check('поручение дня выполнено, прогресс других записан', end.quests.list[0].done && !end.quests.list[1].done && end.quests.list[1].best > 1,
    JSON.stringify(end.quests.list.map(q => [q.best, q.done])));
  check('сохранённый забег удалён', await game(() => !localStorage.getItem('sr_run')));
  check('забег записан в Летопись', end.runs.length === 3 && end.runs[0].r === 'dead' && end.runs[1].r === 'quit' && end.runs[0].h === 'warden' && end.recs.n === 5 && end.recs.maps.pass.runs === 5,
    JSON.stringify({ runs: end.runs.length, first: end.runs[0], n: end.recs.n }));
  // Рекорды: the results mark a beaten level or foe count on its tile and name every new record in one line
  const recUi = await game(() => {
    const g = window.__sr.game, keep = g.recNew, sb = g.streakBest; g.recNew = ['k', 'g', 'td', 'st']; g.streakBest = 137; showGameOver();
    const out = { recTiles: [...document.querySelectorAll('.stats div.rec span')].map(x => x.textContent), line: (document.querySelector('.ptip.recs') || {}).textContent || '',
      streak: [...document.querySelectorAll('.dline')].map(x => x.textContent).join('|') };
    g.streakBest = sb;
    g.recNew = keep; showGameOver(); out.after = !!document.querySelector('.ptip.recs') === !!(keep && keep.length);
    return out;
  });
  check('итоги: побитый рекорд врагов подсвечен, новые рекорды названы строкой, лучшая серия забега своей строкой', recUi.recTiles.includes('рекорд врагов') && !recUi.recTiles.includes('рекорд уровня')
    && /Новые рекорды: враги за забег, золото за забег, урон одного оружия, серия/.test(recUi.line) && recUi.streak.includes('Лучшая серия: 137 врагов подряд') && recUi.after, JSON.stringify(recUi));
  // Мастерство оружия: each weapon's kills (its evolution's too) add up over the runs; 1 000, 5 000 and 20 000 give bronze,
  // silver and gold with 50, 100 and 200 gold; a night after the win banks only what is new; the run just banked its kills
  // (META started at bolt 1200, axe 4990); the results name new ranks, the armory shows the medal and the way to the next
  const mast = await game(() => {
    const S = window.__sr, s = createGame(12, { map: 'forest' }), m = { gold: 0, armKills: { axe: 4990 } };
    s.killsW = { axe: 20, bolt: 900, starfall: 200 };
    const run = masteryOfRun(s, m), first = bankMastery(s, m), gold1 = m.gold;
    s.killsW.starfall += 4000; const again = bankMastery(s, m), none = bankMastery(s, m);
    const e = S.spawnEnemy(s, 'slime', s.hero.x + 30, s.hero.y); e.hp = 1; s.dmgSrc = 'axe'; S.damageEnemy(s, e, 50, 1, 0, 0);
    const e2 = S.spawnEnemy(s, 'slime', s.hero.x + 30, s.hero.y); e2.hp = 1; s.dmgSrc = null; S.damageEnemy(s, e2, 50, 1, 0, 0);
    const K = JSON.parse(localStorage.getItem('sr_meta')).armKills || {};
    const g = window.__sr.game, keep = g.mastNew; g.mastNew = [{ id: 'axe', rank: 2, gold: 100 }, { id: 'bolt', rank: 1, gold: 50 }, { id: 'bolt', rank: 2, gold: 100 }]; showGameOver();
    const line = (document.querySelector('.ptip.mast') || {}).textContent || '';
    g.mastNew = keep;
    showArmory(showGameOver);
    const medals = [...document.querySelectorAll('.bcard.arm')].filter(b => b.querySelector('img.mast')).map(b => b.dataset.id + ':' + b.querySelector('img.mast').alt);
    showArm('axe', showGameOver);
    const row = [...document.querySelectorAll('.btraits dt')].map(d => d.textContent + ':' + d.nextElementSibling.textContent).filter(t => /Сражено|Мастерство/.test(t));
    showGameOver();
    const want = Object.keys(K).filter(id => K[id] >= 1000).map(id => id + ':' + S.CONFIG.mastery.names[masteryRank(K[id]) - 1]).sort();
    const axeRow = masteryRank(K.axe) >= 3 ? 'золото' : 'до ' + S.CONFIG.mastery.of[masteryRank(K.axe)] + ' ещё';
    return { want, axeRow, run, first, gold1, again, none: none.length, w: s.killsW.axe || 0, plain: Object.values(s.killsW).reduce((a, b) => a + b, 0), K, line, medals, row };
  });
  check('Мастерство оружия: победы оружия копятся через забеги, бронза, серебро и золото с наградой; итоги называют новый ранг, в Оружейной медаль',
    mast.run.axe === 5010 && mast.run.bolt === 1100 && JSON.stringify(mast.first) === '[{"id":"axe","rank":2,"gold":100},{"id":"bolt","rank":1,"gold":50}]' && mast.gold1 === 150
      && JSON.stringify(mast.again) === '[{"id":"bolt","rank":2,"gold":100}]' && mast.none === 0 && mast.w === 21 && mast.plain === 5121
      && mast.K.bolt >= 1200 && mast.K.axe > 4990 && /Мастерство оружия: «Метательный топор» — серебро, «Чародейская стрела» — серебро · \+250 золота/.test(mast.line)
      && mast.medals.sort().join() === mast.want.join() && mast.want.length >= 2
      && mast.row.some(r => r.startsWith('Мастерство:') && r.includes(mast.axeRow)) && mast.row.some(r => r.startsWith('Сражено:')), JSON.stringify(mast));
  await p.tap('#menuBtn'); await wait(300); await p.tap('#chronBtn'); await wait(300);
  check('Летопись открывается', await game(() => document.querySelectorAll('.crow').length === 3 && document.querySelectorAll('.crec').length >= 4));
  check('Летопись: у павшего героя записано, кто его сразил', end.runs[0].by === 'slime' && await game(() => /сразил: Болотный слизень/.test(document.querySelector('.crow .ctag').textContent)),
    JSON.stringify({ by: end.runs[0].by, tag: await game(() => (document.querySelector('.crow .ctag') || {}).textContent) }));
  // Рекорды in the Летопись: rebuilt from the kept runs for an old save, then each run raises what it beats, with who,
  // where and when; five rows, the strongest weapon's picture and name on its own
  const recs = await game(() => {
    const top = JSON.parse(localStorage.getItem('sr_meta')).recs.top || {}, runs = JSON.parse(localStorage.getItem('sr_meta')).runs;
    const max = k => Math.max(...runs.map(e => e[k] || 0));
    const m = { runs: [{ id: 1, r: 'dead', h: 'wanderer', m: 'forest', day: 'd1', t: 300, k: 100, lv: 10, g: 20, td: 500, top: 'bolt', n: 0 }], recs: { n: 1, maps: {} } };
    const t0 = JSON.stringify(runRecords(m)), s = createGame(1, {}); s.kills = 150; s.level = 8; s.dmgBy = { axe: 900, bolt: 40 };
    bankChronicle(s, m, chronicleEntry(s, 'dead', 'd2', 10));
    const T = m.recs.top;
    return { rows: document.querySelectorAll('.rtop').length, firstRow: (document.querySelector('.rtop') || {}).textContent || '',
      saved: [top.k && top.k.v === max('k'), top.lv && top.lv.v === max('lv'), top.g && top.g.v === max('g')].join(), maxK: max('k'),
      derived: t0.includes('"k":{"v":100'), k: T.k.v + T.k.day, lv: T.lv.v + T.lv.day, g: T.g.v + T.g.day, td: T.td.v + T.td.w + T.td.day };
  });
  check('Летопись: рекорды за все забеги (враги, уровень, золото, урон оружия, ночь, серия) с героем, картой и днём',
    recs.rows === 6 && recs.saved === 'true,true,true' && recs.firstRow.replace(/\s/g, '').includes(String(recs.maxK)) && recs.derived
      && recs.k === '150d2' && recs.lv === '10d1' && recs.g === '20d1' && recs.td === '900axed2', JSON.stringify(recs));
  const hw = end.recs.heroes && end.recs.heroes.warden;   // the old save had no hero records: they are rebuilt from the kept runs
  check('у героя свой счёт забегов и побед', hw && hw.runs === 3 && hw.wins === 1 && hw.best === 900 &&
    await game(() => document.querySelectorAll('.crec.hero').length >= 8 && /победили Владыку 1 из \d/.test(document.body.textContent) && document.querySelectorAll('.crec.hero.won').length === 1),
    JSON.stringify({ hw, cards: await game(() => document.querySelectorAll('.crec.hero').length) }));

  // Завершить ночь: after the win the night goes on; from the pause the player ends it on a second tap (the first only
  // asks again), and it is banked like a fall: the results screen, the night's gold, the chronicle
  await p.reload(); await wait(500); await noOmens();
  await p.tap('#startBtn'); await wait(250); await p.tap('.hrow.sel .pick'); await wait(400);
  // Клавиатура: on a computer R rerolls the cards and 1–4 take one
  await game(() => { const g = window.__sr.game; g.god = true; g.xp = g.xpNext - 0.01; g.gems.push({ x: g.hero.x, y: g.hero.y, v: 1 }); });
  for (let i = 0; i < 30 && !(await game(() => document.querySelectorAll('.card').length > 0)); i++) await wait(100);
  await wait(450);   // the cards are guarded for a moment, keys too
  const kb0 = await game(() => window.__sr.game.offer.map(c => c.id).join());
  await p.keyboard.press('KeyR'); await wait(450);
  const kb1 = await game(() => ({ ids: window.__sr.game.offer.map(c => c.id).join(), used: window.__sr.game.rerollsUsed, pick: window.__sr.game.offer[1] }));
  await p.keyboard.press('Digit2'); await wait(300);
  const kb2 = await game(pick => { const g = window.__sr.game;
    return { offer: !!g.offer, pend: g.pendingLevels, open: !document.getElementById('overlay').hidden,
      got: pick.kind === 'weapon' ? g.weapons.some(w => w.id === pick.id && w.level === pick.level) : pick.kind === 'passive' ? g.passives[pick.id] === pick.level : true }; }, kb1.pick);
  check('клавиатура: R перебрасывает карточки, 2 берёт вторую', kb1.used === 1 && kb1.ids !== kb0 && !kb2.offer && kb2.pend === 0 && !kb2.open && kb2.got, JSON.stringify({ kb0, kb1, kb2 }));
  await game(() => { const g = window.__sr.game; g.god = true; g.xpNext = 1e9; g.pendingLevels = 0; g.t = 900; g.won = true; });
  for (let i = 0; i < 40 && !(await game(() => !!document.getElementById('nightBtn'))); i++) await wait(250);
  await game(() => { for (const e of window.__sr.game.enemies) if (e.type === 'dusklord') e.dead = true; });   // as after a real win: the Lord has fallen
  const dawnMus = [await game(() => window.__sr.musicTrack())];   // the results of a win play Рассвет
  await p.tap('#nightBtn'); await wait(300);
  // Вечная ночь plays a theme of its own; the Lord brings his back each time he rises again, and the night's returns when he falls
  const track = () => game(() => window.__sr.musicTrack());
  const nightMus = [await track()];
  await game(() => { const g = window.__sr.game; g.nextLord = g.t - 1; g.boss = null; });
  for (let i = 0; i < 20 && (await track()) !== 'finale'; i++) await wait(100);
  nightMus.push(await track());
  await game(() => { const S = window.__sr, g = S.game, L = g.enemies.find(e => e.type === 'dusklord' && !e.dead); if (L) S.killEnemy(g, L); g.nextLord = g.t + 1e6; });
  for (let i = 0; i < 20 && (await track()) !== 'night'; i++) await wait(100);
  nightMus.push(await track());
  check('Вечная ночь: своя музыка, с возвращением Владыки его тема, а когда он пал, снова ночная', nightMus.join() === 'night,finale,night', nightMus.join());
  // Ночь крепнет: three minutes into the night the foes start to grow; five minutes after that a foe comes about
  // two and a half times as tough (×1.2 a minute) as at the win, a toll sounds at each full minute, and the HUD shows the factor
  const grow = await game(async () => {
    const S = window.__sr, g = S.game, T = g.t, from = g.endlessFrom, A = S.CONFIG.endless.grow.after;
    const hpAt = back => { g.endlessFrom = T - back; const e = S.spawnEnemy(g, 'slime', g.hero.x + 150, g.hero.y); const hp = e.maxHp; e.dead = true; return hp; };
    const k = hpAt(A + 300) / hpAt(A);
    g.endlessFrom = T - A - 299.99; g.events.length = 0;
    for (let i = 0; i < 3; i++) S.stepGame(g, 1 / 60, { x: 0, y: 0 });
    const toll = g.events.includes('nightgrow');
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const hud = document.getElementById('nightk'), out = { k: +k.toFixed(3), toll, shown: !hud.hidden, txt: hud.textContent };
    g.endlessFrom = from; g.nightMin = 0; g.events.length = 0;
    return out;
  });
  check('Ночь крепнет: с 3-й минуты ночи враги крепнут, через 5 минут после этого в 2,5 раза, каждую минуту бьёт колокол, множитель виден под часами',
    Math.abs(grow.k - Math.pow(1.2, 5)) < 0.01 && grow.toll && grow.shown && grow.txt === 'Ночь ×2.5', JSON.stringify(grow));
  const nightGold = await game(() => { const g = window.__sr.game; g.t += 120; g.gold = g.goldBanked + 40; return JSON.parse(localStorage.getItem('sr_meta')).gold; });
  await p.tap('#pauseBtn'); await wait(300);
  const endLabel = await game(() => document.getElementById('endBtn').textContent);
  await p.tap('#endBtn'); await wait(200);
  const endAsk = await game(() => ({ over: window.__sr.game.over, txt: document.getElementById('endBtn').textContent }));
  await p.tap('#endBtn'); await wait(400);
  dawnMus.push(await game(() => window.__sr.musicTrack()));   // and so do those of a night ended by choice
  check('итоги победы и ночи, завершённой по своей воле, играют «Рассвет»', dawnMus.join() === 'dawn,dawn', dawnMus.join());
  const ended = await game(() => ({ h2: (document.querySelector('#panel h2') || {}).textContent, again: !!document.getElementById('againBtn'), run: !!localStorage.getItem('sr_run'), meta: JSON.parse(localStorage.getItem('sr_meta')) }));
  check('«Завершить ночь»: второе нажатие кончает ночь экраном итогов, золото ночи и Летопись засчитаны',
    endLabel === 'Завершить ночь' && !endAsk.over && /Точно/.test(endAsk.txt) && ended.h2 === 'Ночь позади' && ended.again && !ended.run && ended.meta.gold >= nightGold + 40 && ended.meta.runs[0].r === 'night',
    JSON.stringify({ endLabel, endAsk, h2: ended.h2, again: ended.again, run: ended.run, nightGold, gold: ended.meta.gold, r: ended.meta.runs[0] && ended.meta.runs[0].r }));
  await p.keyboard.press('Enter'); await wait(500);
  check('клавиатура: Enter на итогах начинает новый забег', await game(() => !!window.__sr.game && !window.__sr.game.over && window.__sr.game.t < 2 && document.getElementById('overlay').hidden));

  // Геймпад: a stand-in pad (standard layout). The stick walks, A dashes, Start pauses and the frame sits on «Продолжить»,
  // B resumes; on a level-up the frame starts on the first card, the D-pad moves it down and A takes the second card
  await game(() => {
    const btn = () => ({ pressed: false, value: 0, touched: false });
    window.__pad = { connected: true, index: 0, id: 'Smoke pad', mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0,
      vibrationActuator: { playEffect: () => { window.__rumble = (window.__rumble || 0) + 1; return Promise.resolve('complete'); } } };
    Object.defineProperty(Navigator.prototype, 'getGamepads', { value: () => [window.__pad], configurable: true });
    const g = window.__sr.game; g.god = true; g.xpNext = 1e9;
  });
  const padTap = async i => { await game(i => { window.__pad.buttons[i].pressed = true; }, i); await wait(90); await game(i => { window.__pad.buttons[i].pressed = false; }, i); await wait(90); };
  const framed = () => game(() => { const e = document.querySelector('#panel .navf'); return e ? e.id || e.className.split(' ')[0] + (e.dataset.i || '') : null; });
  const px0 = await game(() => window.__sr.game.hero.x);
  await game(() => { window.__pad.axes[0] = 1; }); await wait(450); await game(() => { window.__pad.axes[0] = 0.12; }); await wait(250);   // a resting stick drifts a little
  const px1 = await game(() => window.__sr.game.hero.x); await wait(250); const px2 = await game(() => window.__sr.game.hero.x);
  await game(() => { window.__pad.axes[0] = 0; });
  const pd0 = await game(() => window.__sr.game.dashes || 0);
  await padTap(0); await wait(100);
  const pd1 = await game(() => window.__sr.game.dashes || 0);
  check('геймпад: стик ведёт героя, лёгкий увод стика не двигает, A делает рывок', px1 - px0 > 10 && Math.abs(px2 - px1) < 0.01 && pd1 === pd0 + 1, JSON.stringify({ px0, px1, px2, pd0, pd1 }));
  await padTap(9);
  const pp = { h2: await game(() => (document.querySelector('#panel h2') || {}).textContent), f: await framed() };
  await padTap(13); pp.down = await framed();
  await padTap(1); pp.back = await game(() => document.getElementById('overlay').hidden);
  check('геймпад: Start ставит паузу с рамкой на «Продолжить», крестовина ведёт рамку, B возвращает в бой', pp.h2 === 'Пауза' && pp.f === 'resumeBtn' && pp.down && pp.down !== 'resumeBtn' && pp.back, JSON.stringify(pp));
  await game(() => { window.__sr.game.pendingLevels = 1; });
  for (let i = 0; i < 30 && !(await game(() => document.querySelectorAll('.card').length > 0)); i++) await wait(100);
  await wait(450);
  const pc = { first: await framed(), pick: await game(() => window.__sr.game.offer[1]) };
  await padTap(13); pc.down = await framed();
  await padTap(0); await wait(150);
  pc.after = await game(pick => { const g = window.__sr.game;
    return { offer: !!g.offer, open: !document.getElementById('overlay').hidden,
      got: pick.kind === 'weapon' ? g.weapons.some(w => w.id === pick.id && w.level === pick.level) : pick.kind === 'passive' ? g.passives[pick.id] === pick.level : true }; }, pc.pick);
  check('геймпад: на новом уровне рамка на первой карточке, вниз и A берут вторую', pc.first === 'card0' && pc.down === 'card1' && !pc.after.offer && !pc.after.open && pc.after.got, JSON.stringify(pc));
  // the arrows and Enter on the results and in the menu; Esc goes back
  // (no regeneration either: a card picked above may have brought some, and it would lift the hero off 0 before the step checks for a fall)
  await game(() => { const g = window.__sr.game; g.god = false; g.stats.regen = 0; g.hero.hp = 0; window.__pad.connected = false; });
  for (let i = 0; i < 40 && !(await game(() => !!document.getElementById('againBtn'))); i++) await wait(150);
  const why = await game(() => { const g = window.__sr.game; return { again: !!document.getElementById('againBtn'), over: !!g.over, hp: Math.round(g.hero.hp), revives: g.stats.revives - g.revivesUsed, h2: (document.querySelector('#panel h2') || {}).textContent }; });   // said only when it misses
  await p.mouse.click(5, 5);   // a click hides the frame: the first arrow only shows it again
  const ka = { hid: await framed() };
  await p.keyboard.press('ArrowDown'); ka.first = await framed();
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight'); ka.down = await framed();
  await p.keyboard.press('Enter'); await wait(300);
  ka.menu = await game(() => !!document.getElementById('startBtn'));
  ka.start = await framed();   // the frame moves on to the menu by itself, onto «В бой»
  await p.keyboard.press('Enter'); await wait(300);
  ka.heroes = await game(() => ({ h2: (document.querySelector('#panel h2') || {}).textContent, id: (document.querySelector('#panel .navf') || {}).id }));
  await p.keyboard.press('Escape'); await wait(300);
  ka.back = await game(() => !!document.getElementById('startBtn'));
  await p.mouse.click(5, 5); ka.off = await framed();
  check('стрелки водят рамку: на итогах с «Ещё раз» на «В меню», в меню на «В бой», в выборе забега на «Играть», Enter жмёт, Esc назад, касание прячет рамку',
    ka.hid === null && ka.first === 'againBtn' && ka.down === 'menuBtn' && ka.menu && ka.start === 'startBtn' && ka.heroes.h2 === 'В бой' && ka.heroes.id === 'goBtn' && ka.back && ka.off === null, JSON.stringify({ ...ka, why }));

  // «Жребий»: the chip sits beside «Голодный край»; on a level-up the cards are dealt, nothing to reroll, and a gold frame
  // hops over them 2n + k times, slowing, and stops on the card the run drew (k): it is taken and the run goes on; a tap
  // in the middle lands it at once on that same card, not the tapped one; a chest with an evolution gives the evolution;
  // without the trial nothing is drawn
  {
    const fctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }), fp = await fctx.newPage();
    fp.on('pageerror', e => errors.push(e.message));
    await fp.goto(PAGE);
    await fp.evaluate(meta => { localStorage.clear(); localStorage.setItem('sr_meta', JSON.stringify({ ...meta, map: 'forest', chal: ['fate'], tipsOff: true })); }, META);
    await fp.reload(); await fp.waitForTimeout(400);
    await fp.click('#startBtn'); await fp.waitForTimeout(250);
    const chip = await fp.evaluate(() => { const c = document.querySelector('.chip[data-id="fate"]'), d = document.querySelector('.chip[data-id="hunger"]'); if (!c || !d) return null;
      const r = c.getBoundingClientRect(), q = d.getBoundingClientRect(); return { on: c.classList.contains('on'), text: c.innerText.replace(/\s+/g, ' '), pair: Math.abs(r.top - q.top) < 2 && q.left < r.left }; });
    await fp.evaluate(() => document.querySelector('.pick').click()); await fp.waitForTimeout(500);
    const level = tap => fp.evaluate(async tap => {
      const g = window.__sr.game; g.god = true; g.spawnAcc = -1e9; g.nextBoss = g.nextElite = 1e9; g.offer = null; g.pendingLevels = 1;
      const r = { seen: [] };
      let t0 = performance.now(), tapped = null;
      while (performance.now() - t0 < 5000) {
        await new Promise(q => setTimeout(q, 12));
        const cards = [...document.querySelectorAll('#cards .card')];
        if (!cards.length) { if (r.seen.length || r.fated !== undefined) break; continue; }
        if (r.pick === undefined) { r.pick = g.fatePick; r.offer = g.offer.map(c => c.id); r.sub = document.getElementById('choiceSub').textContent; r.tweak = document.getElementById('tweak').hidden; r.fate = cards.filter(b => b.classList.contains('fate')).length; }
        const lit = cards.findIndex(b => b.classList.contains('lit'));
        if (lit >= 0 && r.seen[r.seen.length - 1] !== lit) r.seen.push(lit);
        if (tap && tapped === null && r.seen.length >= 2) { tapped = (r.pick + 1) % cards.length; cards[tapped].click(); r.tapAt = r.seen.length; }
        const f = cards.findIndex(b => b.classList.contains('fated'));
        if (f >= 0 && r.fated === undefined) { r.fated = f; r.landSub = document.getElementById('choiceSub').textContent; }
      }
      await new Promise(q => setTimeout(q, 300));
      const id = r.offer[r.pick];
      r.got = g.weapons.some(w => w.id === id) || !!g.passives[id] || !!(g.boons || {})[id]; r.fated = [r.fated, g.fated]; r.closed = document.getElementById('overlay').hidden; r.left = g.pendingLevels;
      return r;
    }, tap);
    const spin = await level(false), hurry = await level(true);
    const core = await fp.evaluate(() => {
      const a = createGame(3, { challenges: ['fate'] }); a.pendingLevels = 1; const o = currentOffer(a); a.stats.rerolls = 2;
      const b = createGame(3, {}); b.pendingLevels = 1; currentOffer(b); b.stats.rerolls = 2;
      const c = createGame(3, { challenges: ['fate'] }); c.weapons.length = 0;
      for (let l = 1; l <= 6; l++) applyUpgrade(c, { kind: 'weapon', id: 'disc', level: l });
      applyUpgrade(c, { kind: 'passive', id: 'shell', level: 1 }); c.pendingChests = 1; const co = currentOffer(c);
      const pick = a.fatePick, plain = b.fatePick;   // (a reroll is the one way in: refused under the trial)
      return { n: o.length, pick, tweak: rerollOffer(a), plain, plainTweak: rerollOffer(b), evo: co[c.fatePick] && co[c.fatePick].id };
    });
    check('Жребий: рамка бежит по карточкам 2n + k раз и останавливается на выпавшей, её и дают; касание торопит, но не выбирает; эволюция из сундука выпадает всегда',
      chip && chip.on && /Жребий.*Карточку выбирает жребий/.test(chip.text) && chip.pair
      && spin.sub === 'Жребий выбирает…' && spin.tweak && spin.fate === spin.offer.length && spin.seen.length === 2 * spin.offer.length + spin.pick + 1
      && spin.seen.every((v, i) => v === i % spin.offer.length) && spin.fated[0] === spin.pick && spin.fated[1] === 1 && spin.landSub === 'Жребий брошен' && spin.got && spin.closed && spin.left === 0
      && hurry.tapAt === 2 && hurry.seen.length <= 3 && hurry.fated[0] === hurry.pick && hurry.fated[1] === 2 && hurry.got && hurry.closed
      && core.n === 3 && core.pick >= 0 && core.pick < 3 && !core.tweak && core.plain === null && core.plainTweak && core.evo === 'pearlmirror',
      JSON.stringify({ chip, spin, hurry, core }));
    await fctx.close();
  }
  // a computer screen (1480×720, a mouse): the run setup puts maps and heroes side by side and fits the screen, the
  // shrine shows in three columns, and the touch joystick's settings are not offered
  {
    const wctx = await browser.newContext({ viewport: { width: 1480, height: 720 } }), wp = await wctx.newPage();
    wp.on('pageerror', e => errors.push(e.message));
    await wp.goto(PAGE); await wp.evaluate(meta => { localStorage.clear(); localStorage.setItem('sr_meta', JSON.stringify({ ...meta, tipsOff: true })); }, META);
    await wp.reload(); await wp.waitForTimeout(400);
    const cols = sel => wp.evaluate(q => { const e = document.querySelector(q); return e ? getComputedStyle(e).gridTemplateColumns.split(' ').length : 0; }, sel);
    await wp.click('#startBtn'); await wp.waitForTimeout(250);
    const setup = { split: await cols('.split'), maps: await cols('.split .maps'), h: await wp.evaluate(() => document.getElementById('panel').offsetHeight) };
    await wp.setViewportSize({ width: 1280, height: 720 }); await wp.waitForTimeout(150);   // a smaller laptop: the thirteen trial chips still fit
    setup.h1280 = await wp.evaluate(() => document.getElementById('panel').offsetHeight);
    await wp.setViewportSize({ width: 1480, height: 720 }); await wp.waitForTimeout(150);
    await wp.keyboard.press('Escape'); await wp.waitForTimeout(200);
    await wp.click('#shrineBtn'); await wp.waitForTimeout(250); setup.shrine = await cols('.slist');
    setup.shrineFit = await wp.evaluate(() => { const l = document.querySelector('.slist'); return l.scrollHeight <= l.clientHeight + 1 && document.getElementById('panel').getBoundingClientRect().bottom <= innerHeight; });
    await wp.keyboard.press('Escape'); await wp.waitForTimeout(200);
    await wp.click('#setBtn'); await wp.waitForTimeout(250);
    setup.joy = await wp.evaluate(() => !!document.querySelector('[data-opt="joy"]')); setup.dash = await wp.evaluate(() => !!document.querySelector('[data-opt="dashLeft"]'));
    check('на экране компьютера: «В бой» в две колонки и помещается (и на 1280×720), Святилище в четыре без прокрутки, без настроек джойстика',
      setup.split === 2 && setup.maps === 4 && setup.h <= 720 && setup.h1280 <= 720 && setup.shrine === 4 && setup.shrineFit && !setup.joy && setup.dash, JSON.stringify(setup));
    // and the results of a run sit in two columns, «Ещё раз» on screen without scrolling
    await wp.keyboard.press('Escape'); await wp.waitForTimeout(200);
    await wp.click('#startBtn'); await wp.waitForTimeout(250);
    const go = await wp.$('.pick'); if (go) { await go.click(); await wp.waitForTimeout(400); }
    await wp.evaluate(() => { const g = window.__sr.game; g.god = false; g.stats.regen = 0; g.stats.revives = 0; g.hero.hp = 0;
      g.t = 600; g.nextBoss = g.nextElite = 1e9; g.trace = Array.from({ length: 119 }, (_, i) => [5 * (i + 1), 60 + (i * 37) % 40]); g.marks = [[180, 'boss', 'golem'], [230, 'down'], [360, 'boss', 'golem'], [420, 'down']]; });   // with «Ход забега»
    for (let i = 0; i < 40 && !(await wp.$('#againBtn')); i++) await wp.waitForTimeout(150);
    const over = await wp.evaluate(() => { const a = document.getElementById('againBtn'), pn = document.getElementById('panel'), q = document.querySelector('.osplit');
      return { again: !!a, cols: q ? getComputedStyle(q).gridTemplateColumns.split(' ').length : 0, h: pn.offsetHeight, btn: a ? Math.round(a.getBoundingClientRect().bottom) : null, course: document.querySelectorAll('.course .cpics img').length }; });
    check('на экране компьютера итоги забега в две колонки, «Ход забега» с отметками, «Ещё раз» видно без прокрутки', over.again && over.cols === 2 && over.h <= 720 && over.btn <= 720 && over.course === 2, JSON.stringify(over));
    // a long first run opens several maps at once: one line names them all; and each map has its own dawn after the win
    const lines = await wp.evaluate(() => ({ one: newMapsLine(['pass']), two: newMapsLine(['pass', 'ash', 'dunes']), none: newMapsLine([]),
      dawn: Object.entries(window.__sr.MAPS).filter(([, m]) => !m.dawn).map(([id]) => id) }));
    check('новые карты одной строкой, у каждой карты свой рассвет', /Открыта новая карта: Снежный перевал!/.test(lines.one)
      && /Открыты новые карты: Снежный перевал, Пепельная пустошь и Поющие пески!/.test(lines.two) && lines.none === '' && !lines.dawn.length, JSON.stringify(lines));
    await wctx.close();
  }
  // a foe that shoots: the first time one winds up a throw on screen, a tip says the shot flies to where the hero
  // stands, so a step aside makes it miss; once only
  {
    const TIP_IDS = new Function(require('fs').readFileSync(path.join(__dirname, '..', 'src', 'config.js'), 'utf8') + '\nreturn Object.keys(TIPS);')();
    const tctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }), tp = await tctx.newPage();
    tp.on('pageerror', e => errors.push(e.message));
    await tp.goto(PAGE);
    await tp.evaluate(meta => { localStorage.clear(); localStorage.setItem('sr_meta', JSON.stringify(meta)); }, { ...META, tipsOff: false, tips: TIP_IDS.filter(id => id !== 'shot') });
    await tp.reload(); await tp.waitForTimeout(400);
    await tp.click('#startBtn'); await tp.waitForTimeout(250);
    const go = await tp.$('.pick'); if (go) { await go.click(); await tp.waitForTimeout(500); }
    const before = await tp.evaluate(() => { const t = document.getElementById('tip'); return t.hidden ? '' : t.textContent; });
    await tp.evaluate(() => { const S = window.__sr, g = S.game, h = g.hero; g.god = true;
      const e = S.spawnEnemy(g, 'shaman', h.x + 40, h.y); e.speed = 0; e.dmg = 0; e.hp = e.maxHp = 1e4; e.state = 'cast'; e.stateT = 30; });
    await tp.waitForTimeout(400);
    const shot = await tp.evaluate(() => { const t = document.getElementById('tip');
      return { text: t.hidden ? '' : t.textContent, seen: JSON.parse(localStorage.getItem('sr_meta')).tips.includes('shot') }; });
    check('шаман замахнулся на экране: подсказка «шагни в сторону» один раз', !/шагни в сторону/.test(before) && /огонёк у него в руке.*шагни в сторону/.test(shot.text) && shot.seen,
      JSON.stringify({ before, ...shot }));
    await tctx.close();
  }
  // Цель забега: a tap on a goal not reached pins it (another tap unpins), «В бой» marks its map, the count stands under the
  // HUD, on the pause and in the results; lost it says so and goes, reached it is let go; with none pinned the results
  // offer the nearest one
  {
    const actx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }), ap = await actx.newPage();
    ap.on('pageerror', e => errors.push(e.message));
    const ev = (f, a) => ap.evaluate(f, a), tap = async (sel, ms = 200) => { await ap.click(sel); await ap.waitForTimeout(ms); }, R = {};
    const until = async f => { for (let i = 0; i < 40; i++) { if (await ev(f)) return true; await ap.waitForTimeout(100); } return false; };
    const saved = () => ev(() => { const a = JSON.parse(localStorage.getItem('sr_meta')).aim; return a ? a.id + ':' + a.best : 'none'; });
    const row = () => ev(() => { const r = document.getElementById('aimRow'); return r ? r.innerText.replace(/\s*\n\s*/g, ' | ') : ''; });
    const calm = () => ev(() => { const S = window.__sr, g = S.game; S.CONFIG.omen.at = []; g.god = true; g.xpNext = 1e9; g.spawnAcc = -1e9; for (const e of g.enemies) e.dead = true; });
    const end = async () => { await tap('#pauseBtn'); await tap('#endBtn', 100); await tap('#endBtn', 300); };
    await ap.goto(PAGE);
    await ev(meta => { localStorage.clear(); localStorage.setItem('sr_meta', JSON.stringify(meta)); }, { ...META, aim: null, chal: [], maps: ['pass', 'ash', 'ruins'], map: 'ruins' });
    await ap.reload(); await ap.waitForTimeout(400);
    R.core = await ev(() => {
      const g = createGame(1, { map: 'ruins' }), m = { ach: [], gold: 0, aim: { id: 'helmBowl', best: 4 } }, st = id => { const a = aimState(g, m, id); return [a.v, a.need || '-', +a.lost, +a.live].join(); };
      g.helmBest = 6; g.kills = 700; const o = { helm: st('helmBowl'), map: st('unpricked'), chal: st('wonDark'), two: st('trial'), near: aimNear(g, m) };
      bankAim(g, m); o.best = m.aim.best; g.helmBest = 2; bankAim(g, m); o.keep = m.aim.best; m.ach.push('helmBowl'); bankAim(g, m); o.off = m.aim;
      g.t = 50; g.firstHurt = 40; g.horns = 1; o.hurt = st('nohit'); o.horn = st('quiet'); g.kills = 10; g.helmBest = 0; g.t = 1; o.none = aimNear(g, m); return o;
    });
    await tap('#achBtn'); R.tags = await ev(() => document.querySelector('.arow[data-id="win"]').tagName + document.querySelector('.arow[data-id="helmBowl"]').tagName);
    await tap('.arow[data-id="helmBowl"]'); R.pin = await saved(); await tap('.arow[data-id="helmBowl"]'); R.unpin = await saved(); await tap('.arow[data-id="helmBowl"]');
    await tap('#achBack'); await tap('#startBtn'); R.marks = await ev(() => [...document.querySelectorAll('.mcard .aimm')].map(i => i.closest('.mcard').dataset.id).join());
    await tap('#goBtn', 500); await calm(); await ev(() => { window.__sr.game.helmBest = 3; });
    R.hud = await until(() => !document.getElementById('aim').hidden && document.getElementById('aimN').textContent === '3/10');
    await ev(() => { window.__sr.game.helmBest = 9; }); R.near = await until(() => document.getElementById('aimN').textContent === '9/10' && document.getElementById('aim').className.includes('near'));
    await tap('#pauseBtn'); R.pause = await row(); await tap('#aimRow'); R.open = await ev(() => { const r = document.querySelector('.arow.aimed').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; });
    await tap('#achBack'); await tap('#endBtn', 100); await tap('#endBtn', 300); R.over = await row(); R.banked = await saved();
    await tap('#againBtn', 500); await calm(); await ev(() => { window.__sr.game.helmBest = 11; }); R.hit = await until(() => document.getElementById('aim').className.includes('hit'));
    R.toast = await until(() => /Цель достигнута/.test(document.getElementById('toast').textContent)); R.free = await saved(); await end(); R.done = await row();
    await tap('#aimRow'); await tap('.arow[data-id="quiet"]'); await tap('#achBack'); await tap('#againBtn', 500); await calm();
    await ev(() => { window.__sr.game.t = 100; }); R.time = await until(() => /^01:4\d\/10:00$/.test(document.getElementById('aimN').textContent));
    await ev(() => { window.__sr.game.horns = 1; }); R.lost = await until(() => document.getElementById('aim').className.includes('lost')); R.gone = await until(() => document.getElementById('aim').hidden);
    await tap('#pauseBtn'); R.pauseLost = await row(); await tap('#aimRow'); await tap('.arow.aimed'); await tap('#achBack');
    await ev(() => { window.__sr.game.kills = 800; }); await tap('#endBtn', 100); await tap('#endBtn', 300); R.offer = await row(); await tap('#aimRow'); R.took = await saved(); R.after = await row();
    await actx.close();
    check('цель забега: закрепить достижение, ход в бою, на паузе и в итогах, срыв, успех и ближайшая цель',
      R.core.helm === '6,-,0,1' && /^0,map/.test(R.core.map) && R.core.chal === '0,chal,0,0' && R.core.two === '0,chal,0,0' && R.core.near === 'kills1000' && R.core.best === 6 && R.core.keep === 6 && R.core.off === null
        && R.core.hurt === '40,-,1,1' && R.core.horn === '0,-,1,1' && R.core.none === null && R.tags === 'DIVBUTTON' && R.pin === 'helmBowl:0' && R.unpin === 'none' && R.marks === 'ruins' && R.hud && R.near
        && /Цель: Кегли.*9 из 10/i.test(R.pause) && R.open && /9 из 10.*Не хватило 1/i.test(R.over) && R.banked === 'helmBowl:9' && R.hit && R.toast && R.free === 'none' && /Цель достигнута: Кегли/i.test(R.done)
        && R.time && R.lost && R.gone && /уже не выйдет/.test(R.pauseLost) && /Было близко: Тысяча.*800 из/i.test(R.offer) && R.took === 'kills1000:800' && /Не хватило 200/.test(R.after), JSON.stringify(R));
  }
  // the last minute before the Lord: as the clock runs past 14:00 a banner says so and the clock turns crimson; in the
  // last ten seconds it beats each second; once the Lord has come it is plain again. A run reloaded after 14:00 gets no banner
  {
    const cctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }), cp = await cctx.newPage();
    cp.on('pageerror', e => errors.push(e.message));
    await cp.goto(PAGE);
    await cp.evaluate(meta => { localStorage.clear(); localStorage.setItem('sr_meta', JSON.stringify(meta)); }, META);
    await cp.reload(); await cp.waitForTimeout(400);
    await cp.click('#startBtn'); await cp.waitForTimeout(250);
    const go = await cp.$('.pick'); if (go) { await go.click(); await cp.waitForTimeout(500); }
    const clk = await cp.evaluate(() => { const S = window.__sr, g = S.game; S.CONFIG.omen.at = []; g.god = true; g.xpNext = 1e9; g.t = 839.6; return document.getElementById('timer').className; });
    await cp.waitForTimeout(900);
    const at14 = await cp.evaluate(() => ({ cls: document.getElementById('timer').className, banner: document.getElementById('banner').hidden ? '' : document.getElementById('banner').textContent }));
    await cp.evaluate(() => { window.__sr.game.t = 894.8; });
    await cp.waitForTimeout(400);
    const last = await cp.evaluate(() => document.getElementById('timer').className);
    await cp.evaluate(() => { window.__sr.game.t = 899.7; });
    await cp.waitForTimeout(800);
    const lord = await cp.evaluate(() => ({ fin: window.__sr.game.finale, cls: document.getElementById('timer').className }));
    check('последняя минута до Владыки: баннер в 14:00, часы красные, последние 10 секунд бьются, с Владыкой часы обычные',
      clk === '' && at14.cls === 'near' && at14.banner === 'Минута до Владыки сумерек' && /last near beat/.test(last) && lord.fin && lord.cls === '',
      JSON.stringify({ clk, at14, last, lord }));
    await cctx.close();
  }
  // Погоня за рекордом: a minute before this map's best time a gold line under the clock counts down; past it the clock
  // flashes gold, a banner says so and the line reads «новый рекорд!» for 5 s; beating the most foes of any run pops up.
  // A map with no runs chases no time
  {
    const rctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }), rp = await rctx.newPage();
    rp.on('pageerror', e => errors.push(e.message));
    await rp.goto(PAGE);
    await rp.evaluate(meta => { localStorage.clear(); localStorage.setItem('sr_meta', JSON.stringify({ ...meta, recs: { ...meta.recs, maps: { pass: { runs: 3, wins: 0, best: 200 } } } })); }, META);
    await rp.reload(); await rp.waitForTimeout(400);
    await rp.click('#startBtn'); await rp.waitForTimeout(250);
    const go = await rp.$('.pick'); if (go) { await go.click(); await rp.waitForTimeout(500); }
    const line = () => rp.evaluate(() => { const c = document.getElementById('chase'); return c.hidden ? '' : c.textContent; });
    const base = await rp.evaluate(() => { const S = window.__sr, g = S.game; S.CONFIG.omen.at = []; g.god = true; g.xpNext = 1e9; g.spawnAcc = -1e9; g.nextBoss = 1e9; g.springT = 1e9; g.t = 130;
      return { ...g.chase, forest: chaseBase({ mapId: 'forest' }).t }; });
    await rp.waitForTimeout(300); const early = await line();
    await rp.evaluate(() => { window.__sr.game.t = 150.2; }); await rp.waitForTimeout(300); const near = await line();
    await rp.evaluate(() => { const g = window.__sr.game; g.enemies.length = 0; g.t = 200.5; }); await rp.waitForTimeout(400);
    const past = await rp.evaluate(() => ({ banner: document.getElementById('banner').hidden ? '' : document.getElementById('banner').textContent, cls: document.getElementById('timer').className,
      line: document.getElementById('chase').textContent, won: document.getElementById('chase').classList.contains('won'), done: window.__sr.game.chase.done.join() }));
    await rp.evaluate(() => { window.__sr.game.t = 206; }); await rp.waitForTimeout(300); const after = await line();
    await rp.evaluate(() => { window.__sr.game.kills = 2101; }); await rp.waitForTimeout(800);
    const pop = await rp.evaluate(() => (document.getElementById('toast').hidden ? '' : document.getElementById('toast').textContent) + ' | ' + window.__sr.toasts.join(' ').replace(/<[^>]+>/g, ' '));   // an achievement may show first
    check('погоня за рекордом: за минуту до рекорда карты «до рекорда 0:50», потом золотые часы, баннер и «новый рекорд!», всплывашка о рекорде врагов',
      base.t === 200 && base.k === 2100 && base.lv === 31 && base.forest === 0 && early === '' && near === 'до рекорда 0:50'
        && past.banner === 'Новый рекорд карты: Снежный перевал!' && /rec/.test(past.cls) && past.line === 'новый рекорд!' && past.won && past.done === 't'
        && after === '' && /Новый рекорд врагов за забег/.test(pop) && /Прежний: 2.100/.test(pop),
      JSON.stringify({ base, early, near, past, after, pop }));
    await rctx.close();
  }
  // a new screen opens at its top: on an iPhone SE the map list is scrolled down to «Играть», yet the first level-up
  // shows its title; a level-up scrolled down to its last card does not hand that on to the next one. A map picked on the
  // same screen (drawn again in place) keeps the list where it was
  {
    const sctx = await browser.newContext({ ...devices['iPhone SE'], deviceScaleFactor: 1 }), sp = await sctx.newPage();
    sp.on('pageerror', e => errors.push(e.message));
    await sp.goto(PAGE);
    await sp.evaluate(meta => { localStorage.clear(); localStorage.setItem('sr_meta', JSON.stringify(meta)); }, META);
    await sp.reload(); await sp.waitForTimeout(400);
    await sp.click('#startBtn'); await sp.waitForTimeout(250);
    const keep = await sp.evaluate(async () => { const o = document.getElementById('overlay'); o.scrollTop = 1e4; const low = o.scrollTop;
      const m = [...document.querySelectorAll('.mcard')].reverse().find(b => !b.classList.contains('locked') && !b.classList.contains('sel'));
      if (m) m.click(); await new Promise(r => setTimeout(r, 150)); return { low, after: o.scrollTop, max: o.scrollHeight - o.clientHeight, map: !!m }; });   // (a shorter map text can leave less room below)
    await sp.evaluate(() => document.querySelector('.pick').click()); await sp.waitForTimeout(500);
    const lvl = () => sp.evaluate(async () => { const S = window.__sr, g = S.game; S.CONFIG.omen.at = []; g.god = true; gainXp(g, g.xpNext - g.xp);
      const o = document.getElementById('overlay'), wait = ms => new Promise(r => setTimeout(r, ms));
      for (let i = 0; i < 40 && (o.hidden || !o.querySelector('.card')); i++) await wait(50);
      await wait(450);   // the cards wake after a short guard
      const h = o.querySelector('h2');
      const c = o.querySelector('.card'), im = c.querySelector('img').getBoundingClientRect(), tx = c.querySelector('.ctext').getBoundingClientRect();
      return { st: o.scrollTop, room: o.scrollHeight - o.clientHeight, title: h ? Math.round(h.getBoundingClientRect().top) : null,
        under: Math.round(tx.left - im.left), below: Math.round(tx.top - im.bottom), textW: Math.round(tx.width) }; });
    const first = await lvl();
    await sp.evaluate(() => { document.getElementById('overlay').scrollTop = 1e4; const c = document.querySelectorAll('#overlay .card'); c[c.length - 1].click(); });
    await sp.waitForTimeout(500);
    const next = await lvl();
    check('новое окно открывается сверху: первый уровень после прокрученного списка карт и следующий после прокрученного, а выбор карты держит место',
      keep.map && keep.low > 100 && Math.abs(keep.after - Math.min(keep.low, keep.max)) <= 2 && first.room > 0 && first.st === 0 && first.title >= 0 && next.st === 0 && next.title >= 0,
      JSON.stringify({ keep, first, next }));
    // a phone held upright: the card's picture sits beside the name only, the text runs under it across the whole card
    check('карточка уровня на телефоне: картинка рядом с названием, текст под ней во всю ширину',
      Math.abs(first.under) <= 1 && first.below >= 0 && first.textW >= 220, JSON.stringify(first));
    // narrow phones: in the pause no weapon name, tab or hero stat is cut short (long names wrap, on the hero tab each
    // value stands under its name); from 380 px up the hero tab keeps value and name on one line. Застывший миг and
    // Свисток ласки give the longest values («2,5 с раз в 60 с» was cut when a level-up happened to take it),
    // Охотничий рог and Волчий капкан the widest rows (cut at 390 until C298)
    await sp.evaluate(() => { const S = window.__sr, g = S.game; g.offer = null; g.pendingLevels = 0; closePanel(); resume();
      for (const id of ['axe', 'spear', 'sling', 'gust']) S.applyUpgrade(g, { kind: 'weapon', id, level: 1 });
      for (const [id, n] of [['tome', 2], ['bell', 2], ['regen', 2], ['stasis', 1], ['weasel', 1], ['horn', 1], ['trap', 1]]) for (let l = 1; l <= n; l++) S.applyUpgrade(g, { kind: 'passive', id, level: l });
      g.dmgBy = { bolt: 12000, axe: 8000, spear: 7000, sling: 3000, gust: 900 }; showPause(); });
    const narrow = {};
    for (const [w, h] of [[320, 568], [360, 740], [375, 667], [390, 844]]) {
      await sp.setViewportSize({ width: w, height: h }); await sp.waitForTimeout(150);
      const r = { cut: [] };
      for (const tab of ['dmg', 'evo', 'hero']) {
        await sp.click(`[data-tab="${tab}"]`); await sp.waitForTimeout(120);
        r.cut.push(...await sp.evaluate(() => [...document.querySelectorAll('#panel span, #panel b, #panel button')].filter(el => el.offsetParent && el.textContent.trim() && !el.closest('.pas')   // (an item's level badge sits off its corner on purpose)
          && el.scrollWidth > el.clientWidth + 1 && el.children.length < 3).map(el => el.textContent.trim().slice(0, 20))));
      }
      r.under = await sp.evaluate(() => { const li = document.querySelector('.hstats li'), a = li.querySelector('span').getBoundingClientRect(), b = li.querySelector('b').getBoundingClientRect(); return b.top >= a.bottom - 1; });
      narrow[w] = r;
    }
    await sp.setViewportSize({ width: 320, height: 568 });
    check('узкий телефон (320, 360, 375): в паузе названия оружия, вкладки и строки героя не обрезаны; с 390 строки героя в одну линию',
      [320, 360, 375].every(w => !narrow[w].cut.length && narrow[w].under) && !narrow[390].cut.length && !narrow[390].under, JSON.stringify(narrow));
    await sctx.close();
  }
  // Страж пробудился: the guardian's theme plays while one is up, past dusk too, and the map's theme comes back when it
  // falls; a run saved with a guardian up comes back to its theme
  {
    const gctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }), gp = await gctx.newPage();
    gp.on('pageerror', e => errors.push(e.message));
    await gp.goto(PAGE);
    await gp.evaluate(meta => { localStorage.clear(); localStorage.setItem('sr_meta', JSON.stringify({ ...meta, map: 'forest' })); }, META);
    await gp.reload(); await gp.waitForTimeout(400);
    await gp.click('#startBtn'); await gp.waitForTimeout(250);
    await gp.evaluate(() => document.querySelector('.pick').click()); await gp.waitForTimeout(500);
    const tr = () => gp.evaluate(() => window.__sr.musicTrack());
    const seen = { start: await tr() };
    const air = () => gp.evaluate(() => JSON.stringify(window.__sr.sfx.amb)), am = { start: await air() };   // Звуки карты, read along the way
    const intro = () => gp.evaluate(() => { const e = document.getElementById('intro'); const g = window.__sr.game; return { on: !e.hidden && +getComputedStyle(e).opacity > 0, text: e.textContent, hero: g && e.textContent.includes(window.__sr.HEROES[g.heroId].name) }; });
    const ttl = { start: await intro() };   // the map's name over the field as the run begins
    await gp.evaluate(() => { const g = window.__sr.game; g.god = true; window.__sr.CONFIG.omen.at = []; g.nextBoss = g.t; });
    await gp.waitForFunction(() => window.__sr.game.enemies.some(e => e.boss)); await gp.waitForTimeout(150);
    seen.up = await tr();
    // Страж в ярости: wounded below a third, the guardian walks faster and slams more often; the bar says so
    const rage = await gp.evaluate(async () => { const S = window.__sr, g = S.game, e = g.enemies.find(e => e.boss), sp = e.speed, wait = ms => new Promise(r => setTimeout(r, ms));
      const calm = { rage: !!e.rage, cls: document.getElementById('bossbar').className };
      e.hp = e.maxHp * 0.3; await wait(300);
      const out = { calm, rage: !!e.rage, speed: +(e.speed / sp).toFixed(2), name: document.getElementById('bossname').textContent, cls: document.getElementById('bossbar').className,
        banner: document.getElementById('banner').textContent };
      e.x = g.hero.x + 6; e.y = g.hero.y; let was = false;   // close by: it winds up and slams; how long until the next one
      for (let i = 0; i < 600 && out.next === undefined; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); g.events.length = 0; if (e.state === 'slam') was = true; else if (was) out.next = +e.slamCd.toFixed(2); }
      return out; });
    check('страж в ярости: ранен до трети, ходит быстрее и бьёт чаще, полоса и надпись говорят об этом',
      !rage.calm.rage && /\bguard\b/.test(rage.calm.cls) && !/rage/.test(rage.calm.cls) && rage.rage && rage.speed === 1.3 && /в ярости$/.test(rage.name) && /\brage\b/.test(rage.cls)
      && /ярости/.test(rage.banner) && Math.abs(rage.next - 5 * 0.65) < 0.05, JSON.stringify(rage));
    await gp.evaluate(() => { const g = window.__sr.game; g.t = Math.max(g.t, window.__sr.CONFIG.late.from * 60 - 0.05); g.nextBoss = 1e9; g.nextElite = 1e9; });
    await gp.waitForFunction(() => window.__sr.game.dusk); await gp.waitForTimeout(150);
    seen.dusk = await tr(); am.dusk = await air();
    await gp.evaluate(() => { const g = window.__sr.game, e = g.enemies.find(e => e.boss); e.hp = 0; e.dead = true; window.__sr.killEnemy(g, e); });
    await gp.waitForTimeout(400);
    seen.down = await tr();
    await gp.evaluate(() => { window.__sr.game.nextBoss = window.__sr.game.t; });
    await gp.waitForFunction(() => window.__sr.game.enemies.some(e => e.boss && !e.dead)); await gp.waitForTimeout(150);
    await gp.evaluate(() => document.getElementById('pauseBtn').click()); await gp.waitForTimeout(200);   // the pause saves the run
    am.pause = await air();
    await gp.reload(); await gp.waitForTimeout(500);
    am.menu = await air();
    await gp.click('#contBtn'); await gp.waitForTimeout(300);
    seen.back = await tr(); am.back = await air(); ttl.back = await intro();
    check('страж пробудился: своя музыка, пока он на поле, и после сумерек; пал, и вернулась тема карты; сохранённый забег тоже',
      seen.start === 'run' && seen.up === 'guard' && seen.dusk === 'guard' && seen.down === 'dusk' && seen.back === 'guard', JSON.stringify(seen));
    // Звуки карты: the forest's air from the first step, its dusk calls after dusk, quiet in the pause, none in the menu;
    // the sounds' switch stops its bed; the results end it; with «Погода и живность» off there is none
    await gp.click('#resumeBtn'); await gp.waitForTimeout(200); am.resumed = await air();
    await gp.evaluate(() => document.getElementById('pauseBtn').click()); await gp.waitForTimeout(200);
    await gp.click('#soundBtn'); await gp.waitForTimeout(150); am.mute = await air();
    await gp.click('#soundBtn'); await gp.waitForTimeout(150); am.unmute = await air();
    await gp.click('#resumeBtn'); await gp.waitForTimeout(150);
    await gp.evaluate(() => { const g = window.__sr.game;   // a level or a chest earned just now would hold the run in a card panel, and the fall would never come
      g.xpNext = 1e9; g.pendingLevels = 0; g.pendingChests = 0; g.offer = null; g.gems = []; g.pickups = []; closePanel(); resume();
      g.god = false; g.stats.regen = 0; g.stats.revives = 0; g.hero.hp = 0; });
    await gp.waitForSelector('#againBtn', { timeout: 8000 }).catch(() => {}); am.over = await air();
    await gp.evaluate(() => { localStorage.setItem('sr_opts', JSON.stringify({ ...JSON.parse(localStorage.getItem('sr_opts') || '{}'), life: false })); });
    await gp.reload(); await gp.waitForTimeout(400);
    await gp.click('#startBtn'); await gp.waitForTimeout(250);
    await gp.evaluate(() => document.querySelector('.pick').click()); await gp.waitForTimeout(400); am.lifeOff = await air();
    ttl.again = await intro(); await gp.waitForTimeout(3000); ttl.later = await intro();
    const A = k => JSON.parse(am[k] || 'null') || {};
    check('звуки карты: лес звучит с первого шага, в сумерках свои голоса, в паузе тихо, в меню и на итогах нет; выключается со звуком и с «Погодой и живностью»',
      A('start').map === 'forest' && !A('start').dusk && !A('start').paused && A('start').bed && A('dusk').dusk && A('pause').paused && am.menu === 'null'
      && A('back').map === 'forest' && A('back').paused && !A('resumed').paused && !A('mute').bed && A('unmute').bed && am.over === 'null' && am.lifeOff === 'null', JSON.stringify(am));
    check('новый забег открывается названием карты (сложность, герой), оно гаснет само; «Продолжить» его не показывает',
      ttl.start.on && /^Сложность.*Сумеречный лес/.test(ttl.start.text) && ttl.start.hero && ttl.again.on && !ttl.later.on && !ttl.back.on, JSON.stringify(ttl));
    await gctx.close();
  }
  // Пороховая ночь (a trial): a fallen foe leaves a charge that bursts a moment later, hurting the hero standing in
  // its ring and every foe in it
  {
    const pctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }), pp = await pctx.newPage();
    pp.on('pageerror', e => errors.push(e.message));
    await pp.goto(PAGE);
    await pp.evaluate(meta => { localStorage.clear(); localStorage.setItem('sr_meta', JSON.stringify({ ...meta, map: 'forest', chal: ['powder'] })); }, META);
    await pp.reload(); await pp.waitForTimeout(400);
    await pp.click('#startBtn'); await pp.waitForTimeout(250);
    const chip = await pp.evaluate(() => { const c = document.querySelector('.chip[data-id="powder"]'); return c ? { on: c.classList.contains('on'), text: c.innerText.replace(/\s+/g, ' ') } : null; });
    const meltChip = await pp.evaluate(() => { const c = document.querySelector('.chip[data-id="melt"]'); return c ? c.innerText.replace(/\s+/g, ' ') : null; });
    // twelve trials: «Тень по пятам» still sits beside «Гололёд» in the fifth row of two, «Жребий» beside «Голодный край» in the sixth
    const iceChip = await pp.evaluate(() => { const c = document.querySelector('.chip[data-id="ice"]'), d = document.querySelector('.chip[data-id="heels"]'); if (!c || !d) return null;
      const r = c.getBoundingClientRect(), q = d.getBoundingClientRect(), pw = c.parentElement.getBoundingClientRect().width;
      return { text: c.innerText.replace(/\s+/g, ' '), heels: d.innerText.replace(/\s+/g, ' '), pair: Math.abs(r.top - q.top) < 2 && r.width < pw * 0.6 && q.width < pw * 0.6 }; });
    await pp.evaluate(() => document.querySelector('.pick').click()); await pp.waitForTimeout(500);
    const boom = await pp.evaluate(async () => {
      const S = window.__sr, g = S.game, h = g.hero, wait = ms => new Promise(r => setTimeout(r, ms));
      S.CONFIG.omen.at = []; g.nextBoss = g.nextElite = g.nextSwarm = 1e9; g.xpNext = 1e9;
      g.weapons.length = 0;   // only the burst may hurt the troll
      for (const e of g.enemies) e.dead = true;
      const foe = S.spawnEnemy(g, 'slime', h.x + 4, h.y), near = S.spawnEnemy(g, 'troll', h.x + 30, h.y);
      const rng = g.rng; g.rng = () => 0;   // this foe surely leaves one
      foe.hp = 0; foe.dead = true; S.killEnemy(g, foe);
      g.rng = rng;
      const charge = g.hazards.filter(z => z.kind === 'powder' && !z.dead).length;
      h.iframes = 0; near.x = h.x + 18; near.y = h.y + 2; near.speed = 0; near.dmg = 0; const nh = near.hp;   // in the ring, not biting
      await wait(1000);
      return { trial: g.challenges.join(), charge, left: g.hazards.filter(z => z.kind === 'powder' && !z.dead).length, hurt: Math.round((g.hurtBy || {}).powder || 0), troll: Math.round(nh - near.hp) };
    });
    check('Пороховая ночь: павший враг оставляет заряд, он взрывается и ранит героя и врагов рядом',
      chip && chip.on && /взрывается/.test(chip.text) && boom.trial === 'powder' && boom.charge === 1 && boom.left === 0 && boom.hurt > 0 && boom.troll > 0,
      JSON.stringify({ chip, boom }));
    // Тающие кристаллы (a trial): a crystal left on the ground melts away after 10 s; without the trial it stays
    const melt = await pp.evaluate(() => {
      const S = window.__sr;
      const run = ch => { const g = createGame(9, { challenges: ch }); g.god = true; g.xpNext = 1e9; const h = g.hero, gem = dropGem(g, h.x + 120, h.y, 1), seen = [];
        let puddle = false;
        for (let i = 1; i <= 60 * 12; i++) { S.stepGame(g, 1 / 60, { x: 0, y: 0 }); if (i === 590 || i === 610 || i === 720) seen.push(g.gems.includes(gem) ? 1 : 0); if (i === 610) puddle = g.fx.some(f => f.type === 'melt'); }
        return { seen: seen.join(''), melted: g.melted, puddle }; };
      return { on: run(['melt']), off: run([]) };
    });
    melt.chip = meltChip;
    check('Тающие кристаллы: кристалл на земле тает через 10 секунд (без испытания лежит)',
      /Тающие кристаллы.*тают через 10 секунд/.test(melt.chip) && melt.on.seen === '100' && melt.on.melted >= 1 && melt.on.puddle && melt.off.seen === '111' && melt.off.melted === 0, JSON.stringify(melt));
    // Гололёд (a trial): the hero gathers speed a little slower, slides on when let go and when turned about, a dash
    // ends in a skid, roots still hold him fast; a skid sounds. Without the trial he starts and stops at once
    const ice = await pp.evaluate(() => {
      const S = window.__sr;
      const run = ch => {
        const g = createGame(4, { challenges: ch }), h = g.hero; g.god = true; g.xpNext = 1e9; g.spawnAcc = -1e9; g.propT = g.starT = 1e9; g.weapons.length = 0;
        let skid = 0; const st = (n, inp) => { for (let i = 0; i < n; i++) { S.stepGame(g, 1 / 60, inp); skid += g.events.filter(e => e === 'skid').length; g.events.length = 0; } };
        const x0 = h.x; st(15, { x: 1, y: 0 }); const start = h.x - x0; st(45, { x: 1, y: 0 });
        const x1 = h.x; st(120, { x: 0, y: 0 }); const slide = h.x - x1;
        st(90, { x: 1, y: 0 }); const xm = h.x; let over = 0; for (let i = 0; i < 60; i++) { st(1, { x: -1, y: 0 }); over = Math.max(over, h.x - xm); }
        st(120, { x: 0, y: 0 }); g.dashCd = 0; st(1, { x: 0, y: 1, dash: true }); st(9, { x: 0, y: 0 }); const y1 = h.y; st(120, { x: 0, y: 0 }); const dash = h.y - y1;
        st(60, { x: 1, y: 0 }); h.snareT = 0.5; const x3 = h.x; st(20, { x: 0, y: 0 }); const held = h.x - x3;
        const r = v => Math.round(v * 10) / 10;
        return { start: r(start), slide: r(slide), over: r(over), dash: r(dash), held: r(held), skid };
      };
      return { on: run(['ice']), off: run([]) };
    });
    ice.chip = iceChip;
    check('Гололёд: героя заносит при остановке, развороте и после рывка, корни держат, без испытания стоп сразу',
      ice.chip && /Гололёд.*заносит/.test(ice.chip.text) && /Тень по пятам.*не стой на месте.*\+35% золота/.test(ice.chip.heels) && ice.chip.pair && ice.on.start >= ice.off.start * 0.4 && ice.on.start < ice.off.start * 0.7
        && ice.on.slide > 15 && ice.on.over > 4 && ice.on.dash > 10 && ice.on.held === 0 && ice.on.skid >= 2
        && ice.off.slide === 0 && ice.off.over === 0 && ice.off.dash === 0 && ice.off.skid === 0, JSON.stringify(ice));
    await pctx.close();
  }
  // a phone turned sideways: the level-up cards stand in one row, and every one of them is in sight without scrolling
  {
    const lctx = await browser.newContext({ ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 }), lp = await lctx.newPage();
    lp.on('pageerror', e => errors.push(e.message));
    await lp.goto(PAGE);
    await lp.evaluate(meta => { localStorage.clear(); localStorage.setItem('sr_meta', JSON.stringify(meta)); }, META);
    await lp.reload(); await lp.waitForTimeout(400);
    await lp.click('#startBtn'); await lp.waitForTimeout(250);
    await lp.evaluate(() => document.querySelector('.pick').click()); await lp.waitForTimeout(500);
    const row = await lp.evaluate(async () => { const S = window.__sr, g = S.game; S.CONFIG.omen.at = []; g.god = true; gainXp(g, g.xpNext - g.xp);
      const o = document.getElementById('overlay'), wait = ms => new Promise(r => setTimeout(r, ms));
      for (let i = 0; i < 40 && (o.hidden || !o.querySelector('.card')); i++) await wait(50);
      await wait(450);   // the cards slide in, then wake after a short guard
      const r = [...o.querySelectorAll('.card')].map(c => c.getBoundingClientRect());
      return { n: r.length, rows: new Set(r.map(b => Math.round(b.top))).size, right: Math.round(Math.max(...r.map(b => b.right))), bottom: Math.round(Math.max(...r.map(b => b.bottom))),
        w: innerWidth, h: innerHeight, st: o.scrollTop }; });
    check('телефон боком: карточки уровня в один ряд, все на экране без прокрутки',
      row.n >= 3 && row.rows === 1 && row.right <= row.w && row.bottom <= row.h && row.st === 0, JSON.stringify(row));
    // the pause and the main menu on the same screen: two halves side by side (tabs | buttons, picture | buttons), the
    // whole panel in sight, no button whose words spill out of it, a long tab scrolling inside itself
    const fit = (a, b) => lp.evaluate(([a, b]) => { const o = document.getElementById('overlay'), q = s => document.querySelector(s).getBoundingClientRect();
      const over = [...document.querySelectorAll('#panel .btn, #panel .seg button')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.id || e.textContent.trim());
      const A = q(a), B = q(b), P = q('#panel');
      return { spill: o.scrollHeight - o.clientHeight, over, side: Math.round(A.right) <= Math.round(B.left), top: Math.round(P.top), bottom: Math.round(P.bottom), h: innerHeight }; }, [a, b]);
    await lp.evaluate(() => document.querySelector('#overlay .card').click()); await lp.waitForTimeout(400);
    await lp.evaluate(() => { const S = window.__sr, g = S.game;
      for (let i = 0; i < 12; i++) { const c = getUpgradeChoices(g, 3); if (c.length) S.applyUpgrade(g, c[0]); } });   // a full kit: long tabs
    await lp.evaluate(() => document.getElementById('pauseBtn').click()); await lp.waitForTimeout(300);
    const tabs = [];
    for (const t of ['dmg', 'evo', 'hero']) {
      await lp.evaluate(t => document.querySelector(`[data-tab="${t}"]`).click(), t); await lp.waitForTimeout(120);
      tabs.push(await fit('.seg', '#resumeBtn'));
    }
    check('телефон боком: пауза в две половины, вся на экране на каждой вкладке',
      tabs.every(f => f.spill <= 0 && f.side && !f.over.length && f.top >= 0 && f.bottom <= f.h), JSON.stringify(tabs));
    await lp.reload(); await lp.waitForTimeout(500);   // the run was saved on pause: the menu offers «Продолжить»
    const menu = await fit('.titleArt', '#contBtn');
    Object.assign(menu, await lp.evaluate(() => { const S = document.getElementById('shrineBtn'), a = document.getElementById('startBtn').getBoundingClientRect(), b = S.getBoundingClientRect();
      const tops = new Set(), w = document.createTreeWalker(S, NodeFilter.SHOW_TEXT);   // «Святилище · 450» on one line, not «450» under it
      for (let n; (n = w.nextNode());) if (n.textContent.trim()) { const r = document.createRange(); r.selectNodeContents(n); for (const x of r.getClientRects()) tops.add(Math.round(x.top)); }
      return { pair: Math.round(a.top) === Math.round(b.top) && a.right <= b.left, shrineLines: tops.size }; }));
    check('телефон боком: главное меню в две половины, все кнопки на экране без прокрутки',
      menu.spill <= 0 && menu.side && menu.pair && menu.shrineLines === 1 && !menu.over.length && menu.top >= 0 && menu.bottom <= menu.h, JSON.stringify(menu));
    await lctx.close();
  }
  check('нет ошибок в консоли', !errors.length, errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `\nНе прошло проверок: ${failed}` : '\nВсе проверки прошли');
  process.exit(failed);
})().catch(e => { console.error(e); process.exit(99); });
