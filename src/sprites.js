// sprites.js — all art, built procedurally with pixelforge. Each entry: { n: frameCount, make(frame) }.
// Sprites face right; the renderer mirrors them. Swap any entry for a real sprite sheet later.

const R = {
  skin:    ['#6e3436', '#b0634f', '#e39c76', '#ffd0ad'],
  hood:    ['#121a45', '#1f3480', '#2f55b8', '#4b84e6', '#9cc8ff'],
  tunic:   ['#16204f', '#263f8f', '#3763c4', '#5a8fe8'],
  cape:    ['#1a0d33', '#2d185c', '#45298a', '#6446b8'],
  gold:    ['#5e3210', '#a8691a', '#eaa92e', '#ffe48a'],
  leather: ['#24130c', '#46281a', '#714429', '#a06842'],
  pants:   ['#1c1626', '#33283f', '#4d3d5c'],
  steel:   ['#262a40', '#4f5876', '#8d97b6', '#d6deef', '#ffffff'],
  slime:   ['#0d4527', '#1b7436', '#38ab4b', '#79de66', '#d2ffb0'],
  fur:     ['#1a0d2e', '#34195c', '#552f94', '#7d52c4', '#a985e6'],
  wing:    ['#24102f', '#3f1a52', '#5f2a75', '#7f3f94'],
  bone:    ['#463d33', '#867b69', '#c9bfa6', '#efe9d7', '#ffffff'],
  rust:    ['#3a1a12', '#6e3420', '#a85a32', '#d0844a'],
  rag:     ['#2a0e16', '#4e1a26', '#76293a'],
  ghost:   ['#122c4a', '#20547f', '#3a86ba', '#74bfe8', '#c6f1ff'],
  void:    ['#05060f', '#0b1028'],
  troll:   ['#1c2812', '#35481d', '#55702d', '#7c9645', '#a9c26a'],
  wood:    ['#28150a', '#512d18', '#824c25', '#b5783c', '#d9a060'],
  stone:   ['#1f2030', '#383a52', '#595d7c', '#868ca8', '#bcc2d8'],
  moss:    ['#183418', '#2f5e28', '#4f8f3a', '#7cbb52'],
  ember:   ['#6e180c', '#c83c18', '#ff7a24', '#ffc54a', '#fff3b8'],
  phoenix: ['#7a1236', '#d2304a', '#ff7a5a', '#ffd27a', '#ffffff'],
  starG:   ['#8a4a0a', '#e09a1a', '#ffd54a', '#fff2a8', '#ffffff'],
  arcane:  ['#2e1060', '#6a32c8', '#a979ff', '#e2ccff', '#ffffff'],
  ice:     ['#163a62', '#2b73ad', '#5dbfe9', '#b9efff', '#ffffff'],
  red:     ['#40091a', '#861b2c', '#cc3434', '#ff6e5e', '#ffcabd'],
  green:   ['#0f3d1f', '#1f7a34', '#3dbb4c', '#8af06c', '#e1ffc8'],
  blue:    ['#122a66', '#2350b8', '#3d8ef0', '#93d2ff', '#ffffff'],
  glass:   ['#2a3a55', '#58739a', '#9ec0dc', '#e6f6ff'],
  grass:   ['#1e4630', '#2c6040', '#3d7d50', '#58a05e', '#86c46a'],
  leaf:    ['#173b22', '#25603a', '#3a8a48', '#5fb45a'],
  petalY:  ['#a8641a', '#f0b232', '#ffe48a'],
  petalV:  ['#4b2780', '#8a5ad6', '#c9a6ff'],
  petalW:  ['#8f95b8', '#dfe3f5', '#ffffff'],
  bread:   ['#5a2a10', '#9a531e', '#d08838', '#f2bd66', '#ffe6a8'],
  ooze:    ['#240c40', '#45207a', '#7038b4', '#a674ea', '#e6d0ff'],
  goblin:  ['#1b2e12', '#36571d', '#5a8a2c', '#8ac046', '#c2e683'],
  boar:    ['#1a0f0a', '#352015', '#553421', '#7a4d30', '#a06a44'],
  snout:   ['#3a1a1c', '#7a3e3c', '#b0685a', '#d89a86'],
  hex:     ['#4a0820', '#a3123e', '#ff3d6e', '#ff9fb8', '#ffffff'],
  robe:    ['#3c3552', '#7a7396', '#c4c0d8', '#f1eefa'],
  plume:   ['#4a0a14', '#8e1a28', '#d23a3a', '#ff7a5e'],
  fire:    ['#4a1006', '#8e2a12', '#cc4a1c', '#f07a2a', '#ffb24a'],
  snow:    ['#3a4670', '#6b7fae', '#a6b8da', '#dde7f6', '#ffffff'],
  frost:   ['#1c2448', '#33497a', '#5679ab', '#8fb5dc', '#cfeaff'],
  wolf:    ['#15182a', '#2c3250', '#4f5878', '#7c86a8', '#c0c8de'],
  pine:    ['#0f2630', '#1a3d45', '#285a5a', '#3a7a6c'],
  straw:   ['#4e4a6a', '#8a87a6', '#c9cbe0'],
  scout:   ['#0f2a26', '#1b4c42', '#2a7461', '#45a083', '#86d4b0'],
  bark:    ['#22140c', '#40261a', '#64402a', '#8c6040', '#b88a5c'],
  sage:    ['#1a2a14', '#304a22', '#4c6e32', '#729650', '#a6c47a'],
  ochre:   ['#2e1a10', '#5a361c', '#8a5a2c', '#b8843e', '#dcb060'],
  ash:     ['#1c1518', '#30262a', '#4b3e40', '#6f605c', '#9a8a80'],
  lava:    ['#4a0a06', '#9a200c', '#e8501a', '#ffa030', '#ffe890'],
  obsid:   ['#0b0912', '#1a1628', '#2e2a44', '#4c4a6a', '#8a88b0'],
  chitin:  ['#120806', '#28120c', '#462014', '#6a3420', '#8e4a2c'],
  imp:     ['#2e060c', '#5e1018', '#9a2026', '#d24434', '#f87a56'],
  mud:     ['#1e1a10', '#3a3220', '#5a4c2e', '#7c6a3e', '#a08c54'],
  weed:    ['#16260f', '#2a441a', '#456a26', '#6a9234', '#98bc52'],
  toad:    ['#14240c', '#2c4a18', '#4c7426', '#76a236', '#aad064'],
  belly:   ['#5e5a2a', '#9c9452', '#cec684', '#f2ecb8'],
  drown:   ['#122a28', '#244a44', '#3e7466', '#66a28a', '#a2d0b6'],
  peat:    ['#17140e', '#2a2618', '#443e28', '#625c3a', '#857e52'],
  marshL:  ['#3e5a0e', '#7ea21c', '#bede40', '#eaffa8', '#ffffff'],
  water:   ['#142824', '#1e3c34', '#2c5648', '#3e7462'],
};
const INK = '#120a1c';

// ---------- characters ----------

function mkHero(f) {
  const p = PF.create(20, 27);
  const walk = f < 4, ph = f / 4 * Math.PI * 2;
  const sw = walk ? Math.sin(ph) * 2.3 : 0;
  const lift = walk ? Math.max(0, Math.cos(ph)) : 0;
  const b = walk ? (f % 2 ? -1 : 0) : (f === 5 ? 1 : 0);
  const flow = walk ? Math.abs(Math.sin(ph)) * 1.5 : (f === 5 ? 0.5 : 0);

  // cape trailing behind
  PF.poly(p, [[7, 10 + b], [12, 10 + b], [13, 20 + b], [3 - flow, 23 + b], [1.5 - flow, 17 + b]], R.cape, { rim: false });
  // legs
  PF.capsule(p, 9, 19 + b, 9 - sw, 23.5 - lift * 0.0, 1.5, 1.4, R.pants);
  PF.ellipse(p, 9.6 - sw, 24.6, 2.3, 1.4, R.leather);
  PF.capsule(p, 11.4, 19 + b, 11.4 + sw, 23.5, 1.6, 1.5, R.pants);
  PF.ellipse(p, 12 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.4, 1.5, R.leather);
  // sword hanging at the back hip
  PF.capsule(p, 6.5, 17.5 + b, 3, 22 + b, 0.7, 0.7, R.steel, { rim: false });
  PF.px(p, 7, 17 + b, R.gold[2]); PF.px(p, 6, 16 + b, R.gold[3]); PF.px(p, 8, 18 + b, R.gold[1]);
  // torso & tunic skirt
  PF.ellipse(p, 10.5, 15 + b, 4.3, 4.9, R.tunic);
  PF.poly(p, [[6.5, 17.5 + b], [14.5, 17.5 + b], [15.5, 21 + b], [5.8, 21 + b]], R.tunic, { vShade: 0.9 });
  for (let x = 7; x <= 14; x++) PF.px(p, x, 18 + b, x === 12 ? R.gold[3] : R.leather[2]);
  PF.px(p, 11, 18 + b, R.gold[2]); PF.px(p, 13, 18 + b, R.gold[1]);
  // gold trim on the chest
  PF.line(p, 9, 12 + b, 11, 16 + b, R.gold[2]);
  // front arm with sleeve and hand
  const ax = walk ? -sw * 0.45 : 0;
  PF.capsule(p, 12.6, 12.4 + b, 14.2 + ax, 16.8 + b, 1.6, 1.4, R.hood);
  PF.ellipse(p, 14.5 + ax, 17.7 + b, 1.35, 1.35, R.skin);
  // hood
  PF.ellipse(p, 10, 7.6 + b, 5.2, 5.2, R.hood);
  PF.poly(p, [[6.5, 3.5 + b], [2.6, 6 + b], [6, 9.5 + b]], R.hood);
  // face in the hood opening
  PF.ellipse(p, 12.6, 8.6 + b, 2.6, 3.0, R.skin);
  PF.px(p, 13, 8 + b, INK); PF.px(p, 13, 7 + b, R.skin[0]); PF.px(p, 15, 9 + b, R.skin[1]);
  PF.px(p, 14, 10 + b, R.skin[1]);
  // hood rim
  for (const [x, y] of [[10, 5], [10, 6], [10, 7], [10, 8], [10, 9], [11, 10], [11, 4]]) PF.px(p, x, y + b, R.gold[1]);
  PF.px(p, 11, 5 + b, R.hood[0]);
  return PF.outline(p);
}

// «Тень по пятам»: the Странник's own shadow, for the wound list and the trial's achievement: his shape gone near-black,
// darker low down, a cold lilac edge where light falls from above, two pale eyes in the hood
function mkHeelShade() {
  const src = mkHero(4), p = PF.create(src.w, src.h), D = ['#0d0918', '#141026', '#1d1734'];
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    if (!PF.get(src, x, y)) continue;
    PF.set(p, x, y, !PF.get(src, x, y - 1) ? '#9a8ee0' : D[y < 11 ? 2 : y < 19 ? 1 : 0]);
  }
  for (const [x, y] of [[2, 23], [1, 21], [3, 25], [17, 22]]) PF.set(p, x, y, '#1d1734');   // wisps of the dark off its hem
  for (const x of [12, 14]) { PF.set(p, x, 8, '#f0ecff'); PF.set(p, x, 9, '#6a5cb4'); }
  return p;
}

// shared gait for the heroes: 0-3 walk, 4-5 idle breathing
function heroGait(f) {
  const walk = f < 4, ph = f / 4 * Math.PI * 2;
  return {
    walk, sw: walk ? Math.sin(ph) * 2.3 : 0,
    b: walk ? (f % 2 ? -1 : 0) : (f === 5 ? 1 : 0),
    flow: walk ? Math.abs(Math.sin(ph)) * 1.5 : (f === 5 ? 0.5 : 0),
  };
}

// Latnitsa: plate armour, red plume, round shield on the back, hand axe at the hip
function mkKnight(f) {
  const p = PF.create(20, 27);
  const { walk, sw, b, flow } = heroGait(f);
  // auburn braid and the shield behind
  PF.capsule(p, 6.8, 9 + b, 4.6 - flow * 0.4, 15 + b, 1.2, 0.9, R.rust);
  PF.ellipse(p, 5.2, 15.5 + b, 3.7, 4.5, R.wood, { bias: 0.3 });
  PF.ellipse(p, 5.2, 15.5 + b, 1.2, 1.2, R.gold, { rim: false });
  for (const [x, y] of [[2, 13], [2, 17], [5, 11], [5, 20], [8, 13], [8, 18]]) PF.px(p, x, y + b, R.steel[2]);
  // legs in greaves
  PF.capsule(p, 9, 19 + b, 9 - sw, 23.5, 1.6, 1.4, R.steel.slice(0, 4));
  PF.ellipse(p, 9.6 - sw, 24.6, 2.4, 1.4, R.leather);
  PF.capsule(p, 11.4, 19 + b, 11.4 + sw, 23.5, 1.7, 1.5, R.steel, { bias: 0.25 });
  PF.ellipse(p, 12 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.5, 1.5, R.leather);
  // breastplate and tabard
  PF.ellipse(p, 10.5, 14.8 + b, 4.5, 5, R.steel, { bias: 0.2 });
  PF.poly(p, [[7, 17.5 + b], [14.5, 17.5 + b], [15.2, 21.5 + b], [6.3, 21.5 + b]], R.plume, { vShade: 0.9 });
  PF.line(p, 10.8, 18 + b, 10.8, 21 + b, R.gold[2]);
  for (let x = 7; x <= 14; x++) PF.px(p, x, 17.5 + b, x === 11 ? R.gold[3] : R.leather[1]);
  PF.line(p, 9, 12 + b, 12.5, 12 + b, R.steel[4]);
  // hand axe at the hip
  PF.line(p, 7, 17 + b, 5.5, 21.5 + b, R.wood[2]);
  PF.poly(p, [[4.2, 20 + b], [6.2, 20.6 + b], [5.6, 23 + b], [3.6, 22.4 + b]], R.steel);
  // pauldron and arm
  const ax = walk ? -sw * 0.45 : 0;
  PF.capsule(p, 12.6, 12.6 + b, 14.2 + ax, 16.8 + b, 1.6, 1.4, R.steel, { bias: 0.25 });
  PF.ellipse(p, 12.8, 12.2 + b, 2.4, 2, R.steel, { bias: 0.3 });
  PF.ellipse(p, 14.5 + ax, 17.8 + b, 1.35, 1.35, R.leather);
  // helmet with an open face and a red plume
  PF.poly(p, [[9, 3 + b], [4.5, 1 + b], [2, 3.8 + b], [3.6, 6.4 + b], [8, 5 + b]], R.plume);
  PF.ellipse(p, 10.4, 7.4 + b, 5, 5, R.steel, { bias: 0.22 });
  PF.ellipse(p, 12.9, 8.9 + b, 2.4, 2.8, R.skin);
  PF.line(p, 10.5, 5.5 + b, 15.4, 5.5 + b, R.steel[1]);
  PF.line(p, 10.5, 6 + b, 10.5, 11 + b, R.steel[1]);
  PF.px(p, 13, 8 + b, INK); PF.px(p, 15, 9.5 + b, R.skin[1]); PF.px(p, 14, 10.5 + b, R.skin[1]);
  PF.px(p, 8, 4 + b, R.steel[4]);
  return PF.outline(p);
}

// Ranger: pale-green hooded cloak, fur collar, an ice spear held forward
function mkRanger(f) {
  const p = PF.create(20, 27);
  const { walk, sw, b, flow } = heroGait(f);
  // cloak streaming behind
  PF.poly(p, [[7, 8 + b], [10, 9 + b], [8.5, 20 + b], [4 - flow, 22 + b], [3 - flow, 16 + b], [5, 10 + b]], R.scout, { vShade: -0.6, bias: 0.3 });
  // legs in leather boots
  PF.capsule(p, 9, 18.5 + b, 9 - sw, 23.3, 1.4, 1.2, R.pants);
  PF.ellipse(p, 9.6 - sw, 24.5, 2.2, 1.3, R.leather);
  PF.capsule(p, 11.2, 18.5 + b, 11.2 + sw, 23.3, 1.5, 1.3, R.pants);
  PF.ellipse(p, 11.8 + sw, 24.5 - (walk && sw > 1 ? 0.6 : 0), 2.3, 1.4, R.leather);
  // tunic with a belt and quiver strap
  PF.poly(p, [[7.5, 11 + b], [13.5, 11 + b], [14.5, 19.5 + b], [6.8, 19.5 + b]], R.scout, { vShade: 0.6, bias: 0.4 });
  PF.line(p, 7, 17.5 + b, 14.4, 17.5 + b, R.leather[2]); PF.px(p, 11, 17.5 + b, R.gold[3]);
  PF.line(p, 8, 11.5 + b, 13, 16.5 + b, R.leather[1]);
  // fur collar
  PF.ellipse(p, 10.5, 11 + b, 3.6, 1.6, R.wolf.slice(2), { rim: false });
  // spear held forward, tip up and out
  const ax = walk ? -sw * 0.35 : 0;
  PF.line(p, 9 + ax, 19 + b, 17.5 + ax, 6 + b, R.wood[2]);
  PF.poly(p, [[16.6 + ax, 6.6 + b], [19 + ax, 2 + b], [18.4 + ax, 7.4 + b]], R.ice);
  PF.px(p, 18.6 + ax, 3 + b, R.ice[4]);
  PF.capsule(p, 12.6, 12.6 + b, 14.2 + ax, 15.4 + b, 1.4, 1.2, R.scout);
  PF.ellipse(p, 14.6 + ax, 15.2 + b, 1.3, 1.3, R.skin);
  // hood over a face with a dark fringe
  PF.ellipse(p, 10.2, 7 + b, 4.8, 4.8, R.scout, { bias: 0.35 });
  PF.poly(p, [[6, 6 + b], [8, 1.5 + b], [11, 2.5 + b]], R.scout);
  PF.ellipse(p, 12.6, 8.8 + b, 2.5, 2.9, R.skin);
  PF.poly(p, [[10.8, 5.8 + b], [14.8, 6 + b], [14.6, 7.4 + b], [12, 7 + b]], R.leather.slice(0, 3));
  PF.px(p, 13.2, 8.4 + b, INK); PF.px(p, 15, 9.6 + b, R.skin[1]); PF.px(p, 13.8, 10.8 + b, R.skin[1]);
  return PF.outline(p);
}

// Druid: antlered hood, moss-green robe, a crooked staff that sprouts leaves
function mkDruid(f) {
  const p = PF.create(20, 27);
  const { walk, sw, b, flow } = heroGait(f);
  // staff behind, held in the far hand
  const st = walk ? sw * 0.3 : 0;
  PF.line(p, 4 + st, 25, 5.5 + st, 6 + b, R.bark[2]);
  PF.line(p, 5.5 + st, 6 + b, 4 + st, 3.5 + b, R.bark[3]);
  PF.ellipse(p, 3.4 + st, 3.4 + b, 1.6, 1.2, R.leaf); PF.ellipse(p, 6.6 + st, 4.6 + b, 1.4, 1, R.leaf);
  PF.px(p, 5 + st, 2 + b, R.red[3]);
  // feet under the hem
  PF.ellipse(p, 9 - sw * 0.6, 25, 1.8, 1.1, R.bark);
  PF.ellipse(p, 12.5 + sw * 0.6, 25, 1.9, 1.1, R.bark);
  // robe with a leafy trim
  PF.poly(p, [[7.5, 11 + b], [13.5, 11 + b], [15.2, 18], [16, 24.5], [12, 24 - flow * 0.3], [8.5, 24.5], [5, 24], [6.2, 18]], R.ochre, { vShade: 0.5, bias: 0.35 });
  for (const x of [6, 8, 10, 12, 14]) PF.px(p, x, 24 - (x % 4 ? 0 : 1), R.leaf[3]);
  PF.line(p, 7, 17 + b, 14.6, 17 + b, R.bark[2]); PF.px(p, 10.5, 17 + b, R.green[3]);
  // bark mantle
  PF.poly(p, [[7.2, 10.5 + b], [13.8, 10.5 + b], [13, 14 + b], [10.5, 15.5 + b], [7.6, 14 + b]], R.sage, { bias: 0.4 });
  // near arm, open palm with a sprout
  const ax = walk ? -sw * 0.35 : 0;
  PF.capsule(p, 12.6, 12.5 + b, 14.8 + ax, 15.6 + b, 1.5, 1.3, R.ochre);
  PF.ellipse(p, 15.5 + ax, 16.2 + b, 1.3, 1.2, R.skin);
  PF.line(p, 16 + ax, 15 + b, 16 + ax, 13 + b, R.leaf[2]); PF.px(p, 15 + ax, 13 + b, R.leaf[3]); PF.px(p, 17 + ax, 12.6 + b, R.leaf[3]);
  // hood with antlers, beard
  PF.line(p, 8, 4 + b, 6, 0.5 + b, R.bone[2]); PF.px(p, 5, 1.5 + b, R.bone[3]); PF.px(p, 7.5, 1 + b, R.bone[2]);
  PF.line(p, 11, 3.5 + b, 13, 0 + b, R.bone[3]); PF.px(p, 14, 1 + b, R.bone[3]); PF.px(p, 11.5, 0.5 + b, R.bone[2]);
  PF.ellipse(p, 10, 7 + b, 4.6, 4.6, R.sage, { bias: 0.3 });
  PF.ellipse(p, 12.4, 8.8 + b, 2.5, 2.9, R.skin);
  PF.poly(p, [[11, 10 + b], [15, 10.2 + b], [14, 13.5 + b], [12, 12.6 + b]], R.straw, { bias: 0.5 });
  PF.px(p, 13, 8.2 + b, INK); PF.line(p, 12.3, 7.2 + b, 14, 7.2 + b, R.straw[1]);
  return PF.outline(p);
}

// Рунописец: an old rune-scribe in a deep ink-blue hooded robe stitched with glowing runes, a grey beard under the hood,
// a staff topped with a rune stone in the far hand, a scroll case on a strap; the near hand traces a glyph in the air
const SCRIBE = ['#0a141e', '#13283a', '#1e3e56', '#2e5a78', '#46809e'];
function mkScribe(f) {
  const p = PF.create(20, 27);
  const { walk, sw, b, flow } = heroGait(f), fl = f % 2;
  // staff behind, a rune stone on top that glows
  const st = walk ? sw * 0.3 : 0;
  PF.line(p, 3.6 + st, 25, 5 + st, 5 + b, R.wood[2]); PF.line(p, 4.4 + st, 25, 5.6 + st, 6 + b, R.wood[1]);
  PF.line(p, 5 + st, 5 + b, 3.8 + st, 3.6 + b, R.wood[3]); PF.line(p, 5 + st, 5 + b, 6.4 + st, 3.4 + b, R.wood[3]);
  PF.ellipse(p, 5.1 + st, 2.6 + b, 1.7, 1.5, ['#2a1c5c', '#5a42b0', '#9a7cf0', '#d6c4ff'], { bias: 0.25 });
  PF.px(p, 5 + st, 2 + b, fl ? '#ffffff' : '#efe4ff');
  // feet under the hem
  PF.ellipse(p, 9 - sw * 0.6, 25, 1.8, 1.1, R.leather);
  PF.ellipse(p, 12.5 + sw * 0.6, 25, 1.9, 1.1, R.leather);
  // the long robe, runes stitched along the hem
  PF.poly(p, [[7.5, 11 + b], [13.5, 11 + b], [15.2, 18], [16, 24.5], [12, 24 - flow * 0.3], [8.5, 24.5], [5, 24], [6.2, 18]], SCRIBE, { vShade: 0.5, bias: 0.35 });
  PF.line(p, 5.4, 23.2, 15.6, 23.2, SCRIBE[1]);
  for (const [x, y] of [[6.5, 22.2], [9, 22], [11.5, 22.2], [14, 22]]) { PF.px(p, x, y, fl ? '#d6c4ff' : '#b49cff'); PF.px(p, x + 1, y + (x % 2 ? -1 : 1) * 0.5, '#8a6ce0'); }
  PF.line(p, 10.5, 12 + b, 10.8, 21.5, SCRIBE[2]);   // the robe's fold
  // a belt with a scroll case on its strap
  PF.line(p, 7, 16.5 + b, 14.6, 16.5 + b, R.leather[2]); PF.px(p, 10.5, 16.5 + b, R.gold[3]);
  PF.line(p, 8, 11.5 + b, 13.8, 16 + b, R.leather[1]);
  PF.box(p, 13.2, 15.2 + b, 2.2, 4.5, R.leather, { r: 0.8, flat: 0.5 }); PF.px(p, 14.2, 15 + b, R.gold[2]);
  // near arm raised a little, two fingers tracing a glowing glyph in the air
  const ax = walk ? -sw * 0.35 : 0;
  PF.capsule(p, 12.6, 12.5 + b, 15 + ax, 14.4 + b, 1.6, 1.4, SCRIBE);
  PF.ellipse(p, 15.8 + ax, 14 + b, 1.3, 1.2, R.skin);
  PF.px(p, 17.4 + ax, 12.6 + b, '#d6c4ff'); PF.px(p, 18.2 + ax, 11.8 + b, fl ? '#ffffff' : '#b49cff'); PF.px(p, 17.6 + ax, 11 + b, '#8a6ce0');
  // the deep hood, a lit face under it, a long grey beard
  PF.ellipse(p, 10.2, 7 + b, 4.8, 4.8, SCRIBE, { bias: 0.3 });
  PF.poly(p, [[6, 8 + b], [5.4, 12 + b], [8, 11.5 + b]], SCRIBE.slice(0, 4), { rim: false });   // the hood's fall over the shoulder
  PF.ellipse(p, 12.4, 8.6 + b, 2.4, 2.7, R.skin, { bias: 0.4 });
  PF.line(p, 10.4, 6.6 + b, 14.6, 6.4 + b, SCRIBE[0]);   // the hood's shadow on the brow
  PF.poly(p, [[10.8, 9.8 + b], [14.6, 9.8 + b], [14.4, 13 + b], [12.6, 15 + b], [11.2, 13.2 + b]], R.steel.slice(1), { bias: 0.5 });
  PF.px(p, 13.2, 8 + b, '#e8dcff');   // the eye catches the rune light
  PF.px(p, 12, 12 + b, R.steel[2]); PF.px(p, 13.4, 13.4 + b, R.steel[2]);
  return PF.outline(p);
}

// Танцовщица клинков: a lithe blade-dancer in a sleeveless slate tunic trimmed with gold, a long crimson sash at the waist whose tails
// stream behind her, silver hair in a high tail bound with a crimson band; a curved rune-blade in each hand, one held low and
// forward, the other raised behind her head, violet runes glowing along both
const DANCER = ['#0e0f1a', '#1d2032', '#30354e', '#4a516e', '#6e7896'];
const SASH = ['#3a0a16', '#741a2c', '#b02c3e', '#e2525a'];
function mkDancer(f) {
  const p = PF.create(22, 27);
  const { walk, sw, b, flow } = heroGait(f), fl = f % 2;
  const rune = fl ? '#e2ccff' : '#a979ff';
  // the far blade raised behind her head, curving back
  PF.capsule(p, 7.4, 12.4 + b, 5.6, 9 + b, 1.2, 1.1, R.skin);   // far arm
  PF.line(p, 5.4, 8.6 + b, 3, 3.4 + b, R.steel[3]); PF.line(p, 4.4, 8.8 + b, 2.2, 4.2 + b, R.steel[2]); PF.px(p, 2.4, 2.8 + b, R.steel[4]);
  PF.px(p, 3.8, 6 + b, rune); PF.px(p, 3.2, 4.8 + b, rune);
  PF.px(p, 5.8, 9.4 + b, R.gold[2]);   // its guard
  // sash tails streaming behind
  PF.poly(p, [[8, 16.5 + b], [9, 17.6 + b], [5.6 - flow, 21.6 + b], [3.2 - flow * 1.3, 22.4 + b], [4.4 - flow, 20.4 + b]], SASH, { bias: 0.4 });
  PF.poly(p, [[8.4, 17 + b], [9.2, 17.4 + b], [6.8 - flow * 0.6, 23.4 + b], [5.6 - flow * 0.8, 23.6 + b]], SASH.slice(0, 3), { bias: 0.4 });
  // legs: dark fitted trousers, soft wrapped boots
  PF.capsule(p, 9.2, 18.5 + b, 9 - sw, 23.2, 1.3, 1.1, R.pants);
  PF.ellipse(p, 9.6 - sw, 24.5, 2, 1.2, R.leather);
  PF.capsule(p, 11.4, 18.5 + b, 11.6 + sw, 23.2, 1.4, 1.2, R.pants);
  PF.ellipse(p, 12.2 + sw, 24.5 - (walk && sw > 1 ? 0.6 : 0), 2.1, 1.3, R.leather);
  PF.line(p, 8.2 - sw, 22.6, 10.4 - sw, 22.6, R.leather[3]); PF.line(p, 10.8 + sw, 22.6, 13 + sw, 22.6, R.leather[3]);   // boot wraps
  // the tunic, slit at the hip
  PF.poly(p, [[8, 11 + b], [13.4, 11 + b], [14.2, 19.6 + b], [11.2, 19 + b], [10.4, 20 + b], [7.4, 19.6 + b]], DANCER, { vShade: 0.6, bias: 0.4 });
  PF.line(p, 10.6, 11.6 + b, 10.6, 15.6 + b, DANCER[4]); PF.line(p, 8.2, 11.2 + b, 13.2, 11.2 + b, R.gold[2]); PF.line(p, 7.6, 19.4 + b, 10.2, 19.8 + b, R.gold[1]);
  // the crimson sash wound at the waist, a knot at the side
  PF.box(p, 7.6, 16 + b, 6.8, 1.8, SASH, { flat: 0.5, rim: false });
  PF.ellipse(p, 8.4, 17 + b, 1.2, 1.1, SASH.slice(1));
  // near arm thrust forward and low, the near blade curving out ahead of her
  const ax = walk ? -sw * 0.3 : 0;
  PF.capsule(p, 12.8, 12.2 + b, 15.2 + ax, 15.2 + b, 1.3, 1.2, R.skin);
  PF.ellipse(p, 15.8 + ax, 15.6 + b, 1.2, 1.1, R.skin);
  PF.px(p, 15.6 + ax, 14.6 + b, R.gold[2]); PF.px(p, 16.2 + ax, 14.4 + b, R.gold[3]);   // the guard
  PF.line(p, 16.4 + ax, 14 + b, 19.4 + ax, 11.6 + b, R.steel[3]); PF.line(p, 19.4 + ax, 11.6 + b, 20.6 + ax, 9.6 + b, R.steel[3]);
  PF.line(p, 16.6 + ax, 14.8 + b, 19.8 + ax, 12.4 + b, R.steel[2]); PF.px(p, 20.8 + ax, 9 + b, R.steel[4]);
  PF.px(p, 18 + ax, 12.8 + b, rune); PF.px(p, 19.6 + ax, 11 + b, rune);
  // shoulders bare, a leather bracer on the near forearm
  PF.line(p, 14 + ax * 0.6, 13.8 + b, 14.8 + ax * 0.8, 14.6 + b, R.leather[2]);
  // head: short silver hair, a crimson band whose ends flutter behind
  PF.ellipse(p, 11, 7 + b, 3.8, 4, R.skin, { bias: 0.4 });
  PF.poly(p, [[8.4, 4.2 + b], [5.6 - flow, 4.2 + b], [3.6 - flow * 1.3, 6.4 + b + fl * 0.6], [5 - flow, 7.4 + b], [8, 6.6 + b]], R.steel.slice(1, 4), { bias: 0.4 });   // the high tail, streaming back
  PF.poly(p, [[7.2, 7 + b], [7.6, 4 + b], [9.6, 2.4 + b], [12.4, 2.4 + b], [14.6, 4 + b], [15, 6.2 + b], [13.8, 5.4 + b], [12.6, 6.2 + b], [11.8, 5 + b], [10.6, 6 + b], [10.4, 9.6 + b], [9, 10 + b], [7.6, 9.4 + b]], R.steel.slice(1, 4), { bias: 0.45 });
  PF.px(p, 10.4, 3.2 + b, R.steel[4]); PF.px(p, 12.4, 3.4 + b, R.steel[4]);
  PF.line(p, 7.6, 4.6 + b, 14.6, 4.2 + b, SASH[2]); PF.px(p, 7.4, 4.8 + b, SASH[3]);   // the crimson band
  PF.px(p, 13.2, 7.4 + b, INK); PF.px(p, 13.6, 9.2 + b, SASH[1]);   // eye and mouth
  return PF.outline(p);
}

// Заклинатель бурь: a storm-caller in a long storm-grey coat with a yellow zigzag down the front and a cloak lined
// with gold; his pale hair stands straight up, charged; a copper rod in the far hand with a crackling orb on top,
// and a little arc of lightning jumping between the fingers of the near hand
const STORM = ['#0e121e', '#1c2438', '#2e3a56', '#46587a', '#6a80a6'];
const BOLT = ['#8a6a10', '#e0b020', '#ffe45a', '#fff8c8'];
function mkStormcaller(f) {
  const p = PF.create(21, 28);
  const { walk, sw, b, flow } = heroGait(f), fl = f % 2;
  // cloak behind, gold lining showing at its edge
  PF.poly(p, [[7, 9.5 + b], [10, 10 + b], [8.8, 21 + b], [4.4 - flow, 23 + b], [3.4 - flow, 16 + b], [5.2, 11 + b]], STORM.slice(0, 4), { vShade: -0.6, bias: 0.3 });
  PF.line(p, 3.6 - flow, 16.4 + b, 4.4 - flow, 22.6 + b, BOLT[1]);
  // the copper rod in the far hand, an orb on top crackling
  const rx = walk ? sw * 0.3 : 0;
  PF.line(p, 3.4 + rx, 26, 3.6 + rx, 7 + b, R.rust[2]); PF.line(p, 4.2 + rx, 26, 4.4 + rx, 7.4 + b, R.rust[1]);
  PF.line(p, 3.8 + rx, 6.8 + b, 2.2 + rx, 5.2 + b, R.rust[3]); PF.line(p, 3.8 + rx, 6.8 + b, 5.4 + rx, 5.2 + b, R.rust[3]);
  PF.ellipse(p, 3.8 + rx, 3.8 + b, 2.1, 2.1, BOLT, { bias: 0.3 });
  PF.px(p, 3.2 + rx, 3 + b, '#ffffff');
  const arcs = fl ? [[0.8, 2.4], [1.4, 1.4], [6.4, 2], [5.8, 1]] : [[0.8, 4.8], [1.4, 5.8], [6.4, 4.2], [6.8, 3.2]];
  for (const [x, y] of arcs) PF.px(p, x + rx, y + b, fl ? BOLT[3] : BOLT[2]);
  // legs and boots
  PF.capsule(p, 9.4, 19 + b, 9.2 - sw, 24, 1.4, 1.2, R.pants);
  PF.ellipse(p, 9.8 - sw, 25.4, 2.2, 1.3, R.leather);
  PF.capsule(p, 11.8, 19 + b, 12 + sw, 24, 1.5, 1.3, R.pants);
  PF.ellipse(p, 12.6 + sw, 25.4 - (walk && sw > 1 ? 0.6 : 0), 2.3, 1.4, R.leather);
  // the long coat, a zigzag of lightning stitched down its front, a belt with a copper buckle
  PF.poly(p, [[8, 11.5 + b], [14, 11.5 + b], [15, 18 + b], [15.4, 21.6 + b], [11.4, 21 + b], [7, 21.6 + b], [7.4, 18 + b]], STORM, { vShade: 0.5, bias: 0.4 });
  for (const [x0, y0, x1, y1] of [[12.6, 12 + b, 11.2, 14.4 + b], [11.2, 14.4 + b, 12.8, 15.4 + b], [12.8, 15.4 + b, 11.4, 18 + b], [11.4, 18 + b, 12.6, 19 + b], [12.6, 19 + b, 11.6, 21 + b]]) PF.line(p, x0, y0, x1, y1, BOLT[2]);
  PF.line(p, 7.6, 17 + b, 14.8, 17 + b, R.leather[1]); PF.px(p, 9.4, 17 + b, R.rust[3]);
  PF.poly(p, [[7.6, 11 + b], [14.4, 11 + b], [13.4, 13.4 + b], [8.4, 13.4 + b]], STORM.slice(1), { bias: 0.5 });   // a short shoulder cape
  // near arm forward, palm up, an arc jumping between the fingers
  const ax = walk ? -sw * 0.35 : 0;
  PF.capsule(p, 13, 12.6 + b, 15.4 + ax, 15 + b, 1.5, 1.3, STORM);
  PF.ellipse(p, 16.2 + ax, 15 + b, 1.3, 1.2, R.skin);
  PF.px(p, 17.4 + ax, 13.6 + b, BOLT[3]); PF.px(p, 18 + ax, 12.6 + b, fl ? '#ffffff' : BOLT[2]); PF.px(p, 17.2 + ax, 12 + b, BOLT[2]); PF.px(p, 18.4 + ax, 11.2 + b, fl ? BOLT[2] : BOLT[3]);
  // head: a lean face, eyes lit yellow, pale hair standing straight up
  PF.ellipse(p, 11.4, 7.6 + b, 3.6, 3.8, R.skin, { bias: 0.4 });
  const hair = ['#7a6a3a', '#c8b872', '#efe6b0', '#fffbe0'];
  PF.poly(p, [[7.6, 7.4 + b], [7.2, 3.8 + b], [8.4, 1.2 + b], [9.4, 3.4 + b], [10.2, 0.2 + b], [11.4, 2.8 + b], [12.6, 0.4 + b], [13.4, 3.2 + b], [14.8, 1.8 + b], [14.8, 5.6 + b], [12.6, 5 + b], [10.4, 5.6 + b], [9.4, 8.6 + b], [8, 9.2 + b]], hair, { bias: 0.4 });
  PF.px(p, 13.4, 7.8 + b, BOLT[2]); PF.px(p, 13.8, 7.8 + b, fl ? '#ffffff' : BOLT[3]);
  PF.line(p, 12.4, 10 + b, 14.2, 9.8 + b, R.skin[1]);
  return PF.outline(p);
}

// Огранщица: a gem-cutter in a long teal robe under a leather work apron with a tool belt, a short mantle studded with
// little crystals, dark plum hair in a bun with a stray lock; a brass loupe over the near eye; the near hand holds up a
// cut crystal that catches the light, the far hand a small cutting hammer
const CUTTER = ['#0c2228', '#163c44', '#235e66', '#3a8784', '#6fbcae'];
const PLUM = ['#24102a', '#40204a', '#62346a', '#8c5486'];
function mkCutter(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), fl = f % 2;
  // the far hand low behind, a little hammer
  PF.capsule(p, 8, 12.6 + b, 6.2 - flow * 0.4, 16 + b, 1.2, 1.1, CUTTER.slice(0, 4));
  PF.ellipse(p, 5.8 - flow * 0.4, 16.6 + b, 1.1, 1.1, R.skin);
  PF.line(p, 5.4 - flow * 0.4, 17.2 + b, 4.2 - flow * 0.4, 19.8 + b, R.wood[2]);
  PF.box(p, 2.8 - flow * 0.4, 19.4 + b, 3, 1.6, R.steel.slice(1), { r: 0.3, rim: false, flat: 0.5 });
  // legs: soft boots peeping out under the robe
  PF.ellipse(p, 9.4 - sw, 24.6, 2, 1.2, R.leather);
  PF.ellipse(p, 12.4 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.1, 1.3, R.leather);
  // the long robe, flaring at the hem as she walks
  PF.poly(p, [[8, 11 + b], [13.6, 11 + b], [14.6, 17 + b], [15.4 + flow * 0.5, 23.6], [11, 23.2], [6.4 - flow * 0.5, 23.6], [7, 17 + b]], CUTTER, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 6.8 - flow * 0.5, 23.4, 15 + flow * 0.5, 23.4, CUTTER[1]);
  // the leather apron over it, a pocket, a belt hung with a chisel and a file
  PF.poly(p, [[9.2, 15 + b], [13.6, 15 + b], [14.2, 22.4 + b * 0.5], [9, 22.4 + b * 0.5]], R.leather, { vShade: 0.4, bias: 0.45 });
  PF.box(p, 10.2, 18.6 + b, 2.6, 1.8, R.leather.slice(0, 3), { r: 0.3, rim: false, flat: 0.6 });
  PF.line(p, 8, 14.8 + b, 14.4, 14.8 + b, R.leather[1]); PF.px(p, 11.2, 14.8 + b, R.gold[3]);
  PF.line(p, 8.4, 15.4 + b, 8.2, 17.4 + b, R.steel[3]); PF.line(p, 13.8, 15.4 + b, 14, 17 + b, R.steel[2]);
  // a short mantle over the shoulders, little crystals sewn on
  PF.poly(p, [[7.6, 10.6 + b], [14, 10.6 + b], [14.6, 13.4 + b], [11, 14.2 + b], [7.2, 13.4 + b]], CUTTER.slice(1), { bias: 0.5 });
  for (const [x, y] of [[8.4, 12.6], [10.4, 13.2], [12.4, 13], [13.8, 12.2]]) PF.px(p, x, y + b, (x * 3 + f) % 4 < 2 ? R.ice[4] : R.ice[2]);
  // near arm raised, holding up a cut crystal that flashes
  const ax = walk ? -sw * 0.3 : 0;
  PF.capsule(p, 13, 12 + b, 15.4 + ax, 10.2 + b, 1.4, 1.2, CUTTER.slice(0, 4));
  PF.ellipse(p, 16.2 + ax, 9.6 + b, 1.2, 1.2, R.skin);
  PF.poly(p, [[16.6 + ax, 5.2 + b], [18.2 + ax, 7 + b], [16.8 + ax, 9 + b], [15.2 + ax, 7 + b]], R.ice, { sideShade: -0.8, rim: false });
  PF.px(p, 16.2 + ax, 6.4 + b, '#ffffff');
  if (fl) { PF.px(p, 18.8 + ax, 5.2 + b, R.ice[4]); PF.px(p, 19.4 + ax, 4.6 + b, '#ffffff'); PF.px(p, 14.6 + ax, 4.8 + b, R.ice[3]); }
  // head: plum hair in a bun with a stray lock, a brass loupe over the near eye
  PF.ellipse(p, 11, 7 + b, 3.7, 3.9, R.skin, { bias: 0.4 });
  PF.ellipse(p, 6.8, 3.6 + b, 1.9, 1.8, PLUM, { bias: 0.4 });   // the bun, tied with a gold cord
  PF.poly(p, [[7.2, 7.6 + b], [7.4, 4.8 + b], [9.4, 3.2 + b], [12.6, 3.2 + b], [14.6, 4.8 + b], [14.4, 5.4 + b], [12, 4.8 + b], [10.4, 5.4 + b], [9.8, 9 + b], [8.4, 10 + b]], PLUM, { bias: 0.45 });
  PF.px(p, 8.2, 4.6 + b, R.gold[2]); PF.px(p, 8.6, 4 + b, R.gold[3]);
  PF.line(p, 13.8, 5.6 + b, 14.4, 8.2 + b, PLUM[2]);   // the stray lock
  PF.px(p, 9.8, 3.2 + b, PLUM[3]); PF.px(p, 7, 3 + b, PLUM[3]);
  PF.ellipse(p, 13.2, 7.4 + b, 1.4, 1.4, R.gold, { rim: false });   // the loupe
  PF.px(p, 13.2, 7.4 + b, fl ? '#ffffff' : R.ice[3]); PF.line(p, 12, 7 + b, 10.4, 6.4 + b, R.gold[1]);
  PF.px(p, 13.4, 9.6 + b, R.skin[1]);   // mouth
  return PF.outline(p);
}

// Ваятель: an old sculptor in a sand-coloured hooded mantle powdered with stone dust, a long white beard spilling out
// of the hood; a little stone idol of his own making rides on his back and peers over his
// shoulder with ember eyes; the near hand raises a wooden mallet, the far one holds a chisel
const SCULPT = ['#24160c', '#4a301a', '#76522c', '#a67c46', '#d2aa6c'];
const WBEARD = ['#4e4a56', '#8e8a98', '#cfcbd6', '#f4f2f6'];
function mkSculptor(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), fl = f % 2, ink = '#0c0a12';
  // the idol on his back, peering over the far shoulder
  PF.box(p, 2.5, 5.5 + b, 5.5, 8.5, R.stone, { r: 0.8, flat: 0.4, bias: 0.5 });
  PF.ellipse(p, 5.2, 5.6 + b, 2.7, 1.5, R.stone, { rim: false, bias: 0.55 });
  PF.line(p, 3, 7 + b, 7.5, 7 + b, R.stone[3]);
  PF.px(p, 3.6, 8 + b, ink); PF.px(p, 6.4, 8 + b, ink);
  PF.px(p, 4.2, 8 + b, fl ? R.ember[4] : R.ember[2]); PF.px(p, 5.8, 8 + b, fl ? R.ember[4] : R.ember[2]);
  PF.line(p, 5, 8.4 + b, 5, 9.6 + b, R.stone[4]); PF.line(p, 3.8, 11 + b, 6.4, 11 + b, ink);
  // the far hand low behind, a chisel in it
  PF.capsule(p, 8, 12.6 + b, 6.6 - flow * 0.4, 16 + b, 1.2, 1.1, SCULPT.slice(0, 4));
  PF.ellipse(p, 6.2 - flow * 0.4, 16.6 + b, 1.1, 1.1, R.skin);
  PF.line(p, 5.8 - flow * 0.4, 17.4 + b, 5.2 - flow * 0.4, 20.2 + b, R.steel[3]); PF.px(p, 5.1 - flow * 0.4, 20.6 + b, R.steel[4]);
  // sandals
  PF.ellipse(p, 9.4 - sw, 24.6, 2, 1.2, R.leather);
  PF.ellipse(p, 12.4 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.1, 1.3, R.leather);
  // the long mantle, stone dust on the hem, a rope belt with a hanging end
  PF.poly(p, [[8, 11 + b], [13.6, 11 + b], [14.6, 17 + b], [15.2 + flow * 0.5, 23.6], [11, 23.2], [6.6 - flow * 0.5, 23.6], [7, 17 + b]], SCULPT, { vShade: 0.5, bias: 0.4 });
  for (const [x, y] of [[8, 22.6], [10, 22.9], [12.6, 22.5], [14, 21.8], [9, 20.6], [13, 19.8]]) PF.px(p, x, y, R.stone[3]);
  PF.line(p, 7.8, 15.6 + b, 14.3, 15.6 + b, R.rust[2]); PF.px(p, 9.2, 16.6 + b, R.rust[2]); PF.px(p, 9.4, 17.6 + b, R.rust[1]);
  PF.line(p, 8.6, 11.2 + b, 13.4, 15 + b, R.leather[2]);   // the strap the idol hangs from
  // the hood thrown back round the shoulders
  PF.poly(p, [[7.2, 9.4 + b], [14.2, 9.6 + b], [14.8, 12.6 + b], [11, 13.6 + b], [7, 12.6 + b]], SCULPT.slice(1), { bias: 0.5 });
  // near arm raised, the mallet up
  const ax = walk ? -sw * 0.3 : 0;
  PF.capsule(p, 13, 12 + b, 15.6 + ax, 10.4 + b, 1.4, 1.2, SCULPT.slice(0, 4));
  PF.ellipse(p, 16.2 + ax, 9.8 + b, 1.2, 1.2, R.skin);
  PF.line(p, 16.4 + ax, 9 + b, 17.4 + ax, 5.6 + b, R.wood[3]);
  PF.box(p, 15.6 + ax, 1.6 + b, 4.6, 3.8, R.wood.slice(0, 4), { r: 0.7, flat: 0.4 });
  PF.line(p, 16.2 + ax, 2 + b, 19.2 + ax, 2 + b, R.wood[3]);
  if (fl) { PF.px(p, 19.8 + ax, 6.2 + b, R.stone[4]); PF.px(p, 20 + ax, 4.4 + b, R.stone[3]); }   // chips fly off the last blow
  // head: the hood up, a long white beard spilling out of it down the chest, bushy white brows
  PF.ellipse(p, 10.2, 6.6 + b, 4.4, 4.5, SCULPT, { bias: 0.5 });
  PF.ellipse(p, 12.2, 7.6 + b, 2.6, 3, R.skin, { bias: 0.5, rim: false });
  PF.line(p, 9.8, 4.4 + b, 9.4, 9.8 + b, SCULPT[1]); PF.line(p, 8.2, 3 + b, 12, 2.4 + b, SCULPT[4]);   // the hood's edge, light on its top
  PF.poly(p, [[10, 8.8 + b], [14.6, 8.6 + b], [14.2, 11.6 + b], [12.6, 14.6 + b], [11.2, 12.6 + b], [10.2, 10.8 + b]], WBEARD, { bias: 0.5, rim: false });
  PF.line(p, 12.6, 9.8 + b, 12.4, 13.4 + b, WBEARD[1]);
  PF.line(p, 12.4, 6.4 + b, 14.2, 6.4 + b, WBEARD[3]); PF.px(p, 13.4, 7.2 + b, ink);   // brow and eye
  PF.px(p, 14.8, 8 + b, R.skin[2]);   // the nose
  return PF.outline(p);
}

// Звездочёт: a young star-reader in a deep-blue hooded robe sewn with silver stars, a silver crescent clasp at the throat,
// a brass spyglass raised to the eye, a satchel of star charts at the hip and a small star that circles the head
const STARROBE = ['#0e1030', '#1c2260', '#2f3a92', '#4b5cc4', '#7f92ea'];
function mkStargazer(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), fl = f % 2, ink = '#0c0a12';
  // the satchel of rolled charts behind the far hip
  PF.box(p, 4.4, 15 + b, 4, 4.4, R.leather, { r: 0.8, flat: 0.4 });
  PF.line(p, 5, 14.2 + b, 5.6, 12.6 + b, R.bone[1]); PF.line(p, 6.6, 14.2 + b, 7.4, 12.2 + b, R.bone[2]);
  // boots under the robe
  PF.ellipse(p, 9.4 - sw, 24.6, 2.1, 1.2, R.leather.slice(0, 3));
  PF.ellipse(p, 12.4 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.2, 1.3, R.leather.slice(0, 3));
  // the long robe, flaring at the hem, stars sewn on it
  PF.poly(p, [[8, 11 + b], [13.6, 11 + b], [14.6, 17 + b], [15.4 + flow * 0.5, 23.6], [11, 23.2], [6.4 - flow * 0.5, 23.6], [7, 17 + b]], STARROBE, { vShade: 0.5, bias: 0.4 });
  for (const [x, y, c] of [[9, 21.4, 3], [13.4, 20.4, 4], [11, 18.2 + b, 3], [8.4, 17.4 + b, 4], [13.2, 15.2 + b, 3], [10.4, 22.6, 4]]) PF.px(p, x, y, c === 4 ? '#e8ecff' : '#aab4e8');
  PF.line(p, 7.8, 15.8 + b, 14.3, 15.8 + b, R.gold[1]); PF.px(p, 11, 15.8 + b, R.gold[3]);   // a thin gilt cord at the waist
  // the far arm hangs, the hand at the satchel
  PF.capsule(p, 8.4, 12.4 + b, 7.4 - flow * 0.3, 16 + b, 1.2, 1.1, STARROBE.slice(1, 4));
  PF.ellipse(p, 7.2 - flow * 0.3, 16.6 + b, 1.1, 1.1, R.skin);
  // head: the hood up, a young face under it, the eye at the spyglass
  PF.ellipse(p, 10.4, 6.8 + b, 4.4, 4.5, STARROBE.slice(0, 4), { bias: 0.5 });
  PF.poly(p, [[8, 4 + b], [10.6, 0.6 + b], [12.6, 3.4 + b]], STARROBE.slice(0, 4), { bias: 0.5, rim: false });   // the hood's soft point
  PF.ellipse(p, 12.4, 7.6 + b, 2.5, 2.9, R.skin, { bias: 0.5, rim: false });
  PF.line(p, 9.8, 4.4 + b, 9.4, 10 + b, STARROBE[0]); PF.line(p, 8.4, 3 + b, 11.8, 2.2 + b, STARROBE[4]);
  PF.px(p, 14.6, 8.2 + b, R.skin[2]);   // the nose
  PF.line(p, 12.4, 10 + b, 13.6, 10 + b, R.skin[1]);   // the mouth
  // the hood falls round the shoulders, a silver crescent at the throat
  PF.poly(p, [[7.4, 9.6 + b], [14, 9.8 + b], [14.6, 12.6 + b], [11, 13.4 + b], [7.2, 12.6 + b]], STARROBE.slice(0, 4), { bias: 0.5 });
  PF.px(p, 11.2, 11.4 + b, '#e8ecff'); PF.px(p, 10.6, 11.8 + b, '#aab4e8'); PF.px(p, 11.4, 12.2 + b, '#aab4e8');
  // near arm up, the brass spyglass held to the eye and pointed at the sky ahead
  const ax = walk ? -sw * 0.2 : 0;
  PF.capsule(p, 13.2, 12.2 + b, 15.4 + ax, 9.4 + b, 1.4, 1.2, STARROBE.slice(1, 4));
  PF.ellipse(p, 15.6 + ax, 8.8 + b, 1.2, 1.2, R.skin);
  PF.capsule(p, 13.6 + ax, 7.4 + b, 19 + ax, 3.6 + b, 1.1, 1.5, R.gold);
  PF.line(p, 15.6 + ax, 6.2 + b, 16.4 + ax, 5.6 + b, R.gold[0]); PF.px(p, 19.4 + ax, 3.2 + b, '#ffffff');
  PF.px(p, 13.6, 7 + b, ink);   // the near eye shut behind the glass
  // a small star that circles the head
  const a = f / 6 * Math.PI * 2, sx = 10.4 + Math.cos(a) * 6.2, sy = 3 + b + Math.sin(a) * 1.6;
  PF.px(p, sx, sy, fl ? '#ffffff' : '#ffe48a'); PF.px(p, sx - 1, sy, '#ffe48a'); PF.px(p, sx + 1, sy, '#ffe48a'); PF.px(p, sx, sy - 1, '#ffe48a'); PF.px(p, sx, sy + 1, '#ffe48a');
  return PF.outline(p);
}

// Скиталица: a young wanderer of the night roads in a dusk-violet hooded cloak sprinkled with stars, a cream scarf
// streaming behind her; a tall staff topped with a star in the near hand, little wings on the heels of her boots,
// a lock of silver hair out of the hood. Stars twinkle off her heels as she walks
const NIGHTB = ['#1c0e2c', '#36204e', '#563474', '#7a52a0', '#a47ecc'];   // dusk violet, so she is not taken for the Звездочёт
const SCARF = ['#5a3e18', '#9c7a36', '#d8b86a', '#fff0b8'];
function mkPilgrim(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), fl = f % 2, ink = '#0c0a12';
  // the scarf streaming out behind
  PF.poly(p, [[8.4, 10 + b], [5.4, 10.6 + b + flow * 0.3], [2.2, 12.4 + flow], [1, 14 + flow], [3.2, 13.8 + flow], [6, 12.6 + b], [8.6, 12 + b]], SCARF, { bias: 0.45 });
  PF.px(p, 1.4, 14.6 + flow, SCARF[1]); PF.px(p, 2.8, 14.4 + flow, SCARF[2]);
  // the far hand low behind
  PF.capsule(p, 8, 12.6 + b, 6.6 - flow * 0.4, 16 + b, 1.2, 1.1, NIGHTB.slice(0, 4));
  PF.ellipse(p, 6.2 - flow * 0.4, 16.6 + b, 1.1, 1.1, R.skin);
  // boots, a little wing at each heel
  PF.ellipse(p, 9.4 - sw, 24.6, 2, 1.2, R.leather);
  PF.ellipse(p, 12.4 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.1, 1.3, R.leather);
  PF.px(p, 7.4 - sw, 23.8, R.ice[3]); PF.px(p, 6.8 - sw, 23.2, R.ice[4]); PF.px(p, 10.4 + sw, 23.6, R.ice[3]);
  // the long cloak, stars sewn over it that twinkle in turn
  PF.poly(p, [[8, 11 + b], [13.6, 11 + b], [14.6, 17 + b], [15.4 + flow * 0.5, 23.6], [11, 23.2], [6.4 - flow * 0.5, 23.6], [7, 17 + b]], NIGHTB, { vShade: 0.5, bias: 0.4 });
  for (const [x, y, k] of [[9, 17.4, 0], [12.6, 19, 1], [10.4, 21.4, 2], [13.6, 15.6, 3], [8.2, 20.2, 1]]) PF.px(p, x, y + (y < 20 ? b : 0), (k + f) % 4 === 0 ? '#ffffff' : R.ice[3]);
  PF.line(p, 7.8, 15.2 + b, 14.2, 15.2 + b, SCARF[2]); PF.px(p, 11, 15.2 + b, R.starG[3]);   // a cord belt with a star clasp
  // near arm forward, holding the tall star staff
  const ax = walk ? -sw * 0.3 : 0;
  PF.line(p, 17 + ax, 4 + b, 16.2 + ax, 23.6, R.wood[2]); PF.line(p, 17.6 + ax, 4.4 + b, 16.8 + ax, 23.6, R.wood[1]);
  PF.capsule(p, 13, 12 + b, 15.6 + ax, 13.2 + b, 1.4, 1.2, NIGHTB.slice(0, 4));
  PF.ellipse(p, 16.6 + ax, 13 + b, 1.2, 1.2, R.skin);
  const sx = 17.2 + ax, sy = 2.6 + b;   // the star on top, flaring every other frame
  PF.px(p, sx, sy, '#ffffff');
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) PF.px(p, sx + dx, sy + dy, R.starG[3]);
  if (fl) for (const [dx, dy] of [[2, 0], [-2, 0], [0, -2], [1, -1], [-1, 1]]) PF.px(p, sx + dx, sy + dy, R.starG[2]);
  // head: the hood up, a lock of silver hair falling out of it, a calm face
  PF.ellipse(p, 10.6, 6.8 + b, 4.4, 4.5, NIGHTB, { bias: 0.5 });
  PF.ellipse(p, 12.2, 7.6 + b, 2.6, 3, R.skin, { bias: 0.45, rim: false });
  PF.line(p, 8.2, 3 + b, 12.4, 2.4 + b, NIGHTB[4]);   // light on the hood's top
  PF.line(p, 9.4, 8.4 + b, 9, 11.6 + b, '#c8ccdc'); PF.px(p, 9.6, 8 + b, '#eef0f8'); PF.px(p, 8.8, 12.2 + b, '#a8acc0');   // the silver lock out of the hood
  PF.px(p, 13.2, 7.2 + b, ink); PF.px(p, 14.6, 8 + b, R.skin[2]); PF.px(p, 13.4, 9.6 + b, R.skin[1]);   // eye, nose, mouth
  PF.px(p, 8.6, 4.4 + b, R.starG[3]);   // a star pinned to the hood
  if (walk && fl) { PF.px(p, 6 - sw, 25.6, '#ffffff'); PF.px(p, 4.6 - sw, 24.8, R.ice[3]); }   // stars off her heels
  return PF.outline(p);
}

// Перевозчица: a ferrywoman of the dusk waters in a long hooded cloak of dark teal, its hem soaked darker and dripping,
// a fare coin on a cord at her throat; the near hand holds a tall punt pole with a little lantern hung from its top,
// a violet flame in it that swings as she walks
const FERRY = ['#081a1e', '#11313a', '#1d4d55', '#2f7270', '#5ea39a'];
function mkFerry(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), fl = f % 2, ink = '#0c0a12';
  // the far hand low behind
  PF.capsule(p, 8, 12.6 + b, 6.6 - flow * 0.4, 16 + b, 1.2, 1.1, FERRY.slice(0, 4));
  PF.ellipse(p, 6.2 - flow * 0.4, 16.6 + b, 1.1, 1.1, R.skin);
  // dark boots under the hem
  PF.ellipse(p, 9.4 - sw, 24.6, 2, 1.2, R.leather);
  PF.ellipse(p, 12.4 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.1, 1.3, R.leather);
  // the long cloak, flaring as she walks, its hem soaked dark and ragged
  PF.poly(p, [[8, 11 + b], [13.6, 11 + b], [14.6, 17 + b], [15.4 + flow * 0.5, 23.6], [11, 23.2], [6.4 - flow * 0.5, 23.6], [7, 17 + b]], FERRY, { vShade: 0.5, bias: 0.4 });
  for (let x = 7; x <= 15; x++) PF.px(p, x + (x < 11 ? -flow * 0.5 : flow * 0.5), 22.4 + (x % 2 ? 0.8 : 0), FERRY[0]);
  for (const [x, y] of [[8.4, 19.6], [12.8, 18.4], [10.6, 21]]) PF.px(p, x, y + b, FERRY[4]);   // the wet cloth catching the light
  // drops of the dark water falling off the hem in turn
  PF.px(p, 7.4 - flow * 0.5, 24 + f % 3, R.arcane[2]); PF.px(p, 15 + flow * 0.5, 24.4 + (f + 1) % 3, R.arcane[1]);
  // a rope belt, and the fare coin at her throat
  PF.line(p, 7.8, 15.6 + b, 14.2, 15.6 + b, R.wood[3]); PF.px(p, 8.6, 16.4 + b, R.wood[3]);
  PF.px(p, 11.4, 12.2 + b, R.gold[2]); PF.px(p, 12.4, 12.2 + b, R.gold[3]); PF.px(p, 11.8, 11.4 + b, R.wood[3]);
  // the near arm forward, holding the tall punt pole, a little brass lantern on its top with a violet flame flickering in it
  const ax = walk ? -sw * 0.3 : 0, lx = 17.4 + ax, ly = 2.4 + b;
  PF.line(p, 17 + ax, 4 + b, 16.2 + ax, 25, R.wood[2]); PF.line(p, 17.6 + ax, 4.4 + b, 16.8 + ax, 25, R.wood[1]);
  PF.box(p, lx - 1.5, ly - 1.6, 3, 3.4, R.gold.slice(0, 3), { r: 0, rim: false, flat: 0.55 });
  PF.px(p, lx, ly - 2.2, R.gold[1]);   // its cap
  PF.px(p, lx, ly, fl ? '#ffffff' : R.arcane[3]); PF.px(p, lx, ly + 1, R.arcane[2]); PF.px(p, lx - 0.8, ly + 0.6, fl ? R.arcane[2] : R.arcane[1]);   // the flame
  PF.capsule(p, 13, 12 + b, 15.6 + ax, 13.2 + b, 1.4, 1.2, FERRY.slice(0, 4));
  PF.ellipse(p, 16.6 + ax, 13 + b, 1.2, 1.2, R.skin);
  // head: long dark hair down to the shoulders, a pale calm face lit violet from the lantern side, under a wide flat
  // boatman's hat with a violet band
  const HAIR = ['#120a12', '#2a1a26', '#3e2638', '#5a3a50'];
  PF.capsule(p, 9.6, 6.6 + b, 8.4 - flow * 0.3, 11.8 + b, 2.2, 1.6, HAIR, { bias: 0.4 });
  PF.ellipse(p, 12.2, 7.8 + b, 2.6, 2.9, R.skin, { bias: 0.5, rim: false });
  PF.px(p, 13.2, 7.4 + b, ink); PF.px(p, 14.6, 8.2 + b, R.skin[2]); PF.px(p, 13.4, 9.8 + b, R.skin[1]);   // eye, nose, mouth
  PF.px(p, 14.4, 6.8 + b, '#e2ccff');   // the lantern's light on her cheek
  PF.ellipse(p, 10.8, 3.4 + b, 2.9, 1.9, R.leather, { bias: 0.5 });   // the hat's crown
  PF.ellipse(p, 11, 5 + b, 6.2, 1.2, R.leather, { bias: 0.55 });   // its wide brim
  PF.line(p, 8.2, 4.2 + b, 13.4, 4.2 + b, R.arcane[1]); PF.px(p, 9.4, 4.2 + b, R.arcane[2]);   // the band
  PF.line(p, 5.4, 5.6 + b, 16.4, 5.6 + b, R.leather[0]);   // the brim's shadow edge
  return PF.outline(p);
}

// Пленный стрелок: a young archer in a faded blue-grey tunic under a leather jerkin, a leather cap with a red feather, a
// quiver of arrows on his back, a short bow. `look`: 'walk' (frames as a hero's), 'shoot' (the bow up, its string drawn
// back to his cheek), 'tied' (hands bound behind him to a stake, ropes round his chest; frame 1 he strains at them)
const TUNIC = ['#1a2230', '#2e3e52', '#4a6078', '#7690a8', '#a8c0d4'];
function mkBowman(f, look) {
  const p = PF.create(21, 27);
  const tied = look === 'tied', shoot = look === 'shoot', { walk, sw, b, flow } = tied || shoot ? { walk: false, sw: 0, b: 0, flow: 0 } : heroGait(f), ink = '#0c0a12';
  const lean = tied && f === 1 ? 1 : 0;
  if (tied) {   // the stake behind him, taller than he is, its top cut to a point
    PF.box(p, 4, 2, 3, 24, R.wood.slice(0, 4), { r: 0, rim: false, flat: 0.5 });
    PF.px(p, 5, 1, R.wood[2]); PF.px(p, 5, 0, R.wood[3]);
  }
  // the quiver on his back, fletchings showing over his shoulder
  PF.capsule(p, 7.4 - flow * 0.3, 9.6 + b, 6.6 - flow * 0.3, 16 + b, 1.4, 1.2, R.leather);
  for (const [x, y, c] of [[7, 8.2, '#e8eef8'], [8, 7.6, '#d84a3a'], [6.4, 8.8, '#e8eef8']]) PF.px(p, x - flow * 0.3, y + b, c);
  // the far arm (behind him when bound)
  if (!tied && !shoot) { PF.capsule(p, 8.4, 12.2 + b, 7.4 - flow * 0.3, 15.8 + b, 1.2, 1.1, TUNIC.slice(1, 4)); PF.ellipse(p, 7.2 - flow * 0.3, 16.4 + b, 1.1, 1.1, R.skin); }
  // legs in brown trousers, short boots
  PF.capsule(p, 9.4, 18.6 + b, 9.4 - sw, 23.3, 1.2, 1.1, R.wood.slice(0, 4));
  PF.capsule(p, 11.8, 18.6 + b, 11.8 + sw, 23.3, 1.3, 1.2, R.wood.slice(0, 4));
  PF.ellipse(p, 9.6 - sw, 24.6, 1.9, 1.2, R.leather);
  PF.ellipse(p, 12.2 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2, 1.3, R.leather);
  // the tunic to mid-thigh, a leather jerkin over it, a belt
  PF.poly(p, [[8.2 + lean, 10.8 + b], [13.6 + lean, 10.8 + b], [14.2 + lean, 16 + b], [14.6 + flow * 0.4, 19.6 + b], [7.4 - flow * 0.4, 19.6 + b], [7.8 + lean, 16 + b]], TUNIC, { vShade: 0.5, bias: 0.4 });
  PF.poly(p, [[8.6 + lean, 11 + b], [13.2 + lean, 11 + b], [13.6 + lean, 15.6 + b], [8.2 + lean, 15.6 + b]], R.leather.slice(0, 4), { bias: 0.5 });
  PF.line(p, 7.8 + lean, 16.2 + b, 14.2 + lean, 16.2 + b, R.wood[1]); PF.px(p, 11 + lean, 16.2 + b, R.gold[2]);
  if (tied) {   // the ropes round his chest and the stake
    for (const y of [12.4, 14.8]) { PF.line(p, 4.4, y - 0.6, 14.2 + lean, y + 0.4, '#c8a46a'); PF.px(p, 9 + lean, y, '#8a6a3a'); PF.px(p, 12.4 + lean, y + 0.4, '#8a6a3a'); PF.px(p, 5.4, y - 0.5, '#8a6a3a'); }
  }
  // head: brown hair, a young face, a leather cap with a red feather
  const hx = lean;
  PF.ellipse(p, 10.8 + hx, 6.8 + b, 3.8, 3.9, R.wood.slice(1, 4), { bias: 0.5 });
  PF.ellipse(p, 12.2 + hx, 7.8 + b, 2.6, 2.9, R.skin, { bias: 0.45, rim: false });
  PF.px(p, 13.2 + hx, 7.4 + b, ink); PF.px(p, 14.6 + hx, 8.2 + b, R.skin[2]); PF.px(p, 13.4 + hx, 9.8 + b, tied ? R.skin[0] : R.skin[1]);
  PF.ellipse(p, 10.8 + hx, 4.4 + b, 3.6, 1.9, R.leather, { bias: 0.5 });
  PF.line(p, 7.6 + hx, 5.4 + b, 14.6 + hx, 5.4 + b, R.leather[0]);
  PF.line(p, 8.4 + hx, 3.6 + b, 6 + hx - flow * 0.5, 1.6 + b, '#d84a3a'); PF.px(p, 5.6 + hx - flow * 0.5, 1.2 + b, '#ff8a6a');   // the feather
  if (tied) return PF.outline(p);
  if (shoot) {   // both arms up: the bow held out in front, the string drawn back to the cheek, an arrow on it
    PF.line(p, 17.8, 4.4, 19, 9.6, R.wood[2]); PF.line(p, 19, 9.6, 17.8, 15, R.wood[2]); PF.px(p, 18.6, 9.6, R.wood[3]);   // the bow
    PF.line(p, 17.8, 4.4, 14.2, 9.4, '#e8e0c8'); PF.line(p, 14.2, 9.4, 17.8, 15, '#e8e0c8');   // the drawn string
    PF.line(p, 14.4, 9.4, 20, 9.4, '#d8c49a'); PF.px(p, 20, 9.4, R.steel[2]);   // the arrow
    PF.capsule(p, 13, 11.6, 18.2, 10.2, 1.3, 1.1, TUNIC.slice(1, 4)); PF.ellipse(p, 18.6, 9.8, 1.1, 1.1, R.skin);
    PF.capsule(p, 12.6, 12, 14.4, 10, 1.3, 1.1, TUNIC.slice(1, 4)); PF.ellipse(p, 14.4, 9.6, 1.1, 1.1, R.skin);
    return PF.outline(p);
  }
  // the near arm, the short bow held low by its grip
  const ax = walk ? -sw * 0.3 : 0;
  PF.capsule(p, 13.4, 12 + b, 15.6 + ax, 14.4 + b, 1.3, 1.1, TUNIC.slice(1, 4));
  PF.line(p, 16.6 + ax, 9 + b, 17.4 + ax, 14.4 + b, R.wood[2]); PF.line(p, 17.4 + ax, 14.4 + b, 16.6 + ax, 19.6 + b, R.wood[2]);
  PF.line(p, 16.4 + ax, 9.2 + b, 16.4 + ax, 19.4 + b, '#e8e0c8');
  PF.ellipse(p, 16.4 + ax, 14.6 + b, 1.1, 1.1, R.skin);
  return PF.outline(p);
}

// Кочевница: a rider of the open steppe, on foot: a tall felt cap of deep crimson with a fur brim and a tassel at its
// tip, two long black braids, a saffron quilted coat to the knee trimmed with fur and tied with a crimson sash, its ends
// flying, tall boots; the near hand holds the short grip of her flail, a few links hanging from it (the ball itself
// flies on its chain in play)
const SAFFRON = ['#2e1c06', '#5e3a0e', '#946016', '#c89028', '#ecc25a'];
const STEPFUR = ['#2a1a10', '#5a3a24', '#8a6440', '#bc9468', '#e0c49a'];
const FELT = ['#2a060c', '#5a1420', '#8e2232', '#c03a44', '#e87a70'];
function mkNomad(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // two long braids down her back, swinging as she walks, red cords at their ends
  PF.capsule(p, 8.6, 7.4 + b, 6.6 - flow * 0.7, 16.2 + b, 1.2, 0.9, BRAID.slice(0, 3));
  PF.capsule(p, 9.6, 7.8 + b, 8.4 - flow * 0.4, 15.4 + b, 1.1, 0.8, BRAID);
  PF.px(p, 6.4 - flow * 0.7, 17 + b, FELT[3]); PF.px(p, 8.2 - flow * 0.4, 16.2 + b, FELT[2]);
  // the far arm low behind, a quilted sleeve with a fur cuff
  PF.capsule(p, 8.4, 12.2 + b, 7.2 - flow * 0.3, 15.8 + b, 1.3, 1.2, SAFFRON.slice(1, 4));
  PF.px(p, 7.2 - flow * 0.3, 16 + b, STEPFUR[3]);
  PF.ellipse(p, 7 - flow * 0.3, 16.8 + b, 1.1, 1.1, R.skin);
  // dark trousers into tall riding boots
  PF.capsule(p, 9.4, 19 + b, 9.4 - sw, 23.3, 1.2, 1.1, R.peat);
  PF.capsule(p, 11.8, 19 + b, 11.8 + sw, 23.3, 1.3, 1.2, R.peat);
  PF.capsule(p, 9.4 - sw * 0.6, 21.6, 9.6 - sw, 24.2, 1.3, 1.3, R.leather);
  PF.capsule(p, 12 + sw * 0.6, 21.6, 12.4 + sw, 24 - (walk && sw > 1 ? 0.6 : 0), 1.4, 1.4, R.leather);
  // the saffron quilted coat to the knee, flaring as she walks, its stitched rows, a fur hem
  PF.poly(p, [[8, 10.8 + b], [13.8, 10.8 + b], [14.4, 16 + b], [15.2 + flow * 0.5, 20.6 + b], [6.8 - flow * 0.5, 20.6 + b], [7.4, 16 + b]], SAFFRON, { vShade: 0.5, bias: 0.4 });
  for (const y of [13, 17.6]) for (let x = 8; x <= 14; x += 2) PF.px(p, x, y + b, SAFFRON[1]);   // the quilting
  PF.line(p, 7 - flow * 0.5, 20.6 + b, 15 + flow * 0.5, 20.6 + b, STEPFUR[2]);
  for (let x = 7; x <= 15; x += 2) PF.px(p, x + (x < 11 ? -flow * 0.5 : flow * 0.5), 21.2 + b, STEPFUR[1]);
  PF.line(p, 11.6, 11.4 + b, 12.4, 20 + b, STEPFUR[3]);   // the fur edge down the front
  // the crimson sash, its ends flying behind
  PF.line(p, 7.6, 15.6 + b, 14.2, 15.6 + b, FELT[2]); PF.line(p, 7.8, 16.4 + b, 14, 16.4 + b, FELT[1]);
  PF.line(p, 7.6, 16.4 + b, 5.6 - flow * 0.8, 18.4 + b + (walk ? (f % 2) * 0.6 : 0), FELT[3]);
  // the near arm forward, holding the flail's short grip, an iron ring and a few links hanging from it
  const ax = walk ? -sw * 0.3 : 0, hx = 16.2 + ax, hy = 13.6 + b;
  PF.capsule(p, 13.4, 12 + b, hx - 0.6, hy, 1.4, 1.2, SAFFRON.slice(1, 4));
  PF.px(p, hx - 1.2, hy - 0.4, STEPFUR[3]);   // the fur cuff
  PF.line(p, hx + 0.4, hy + 0.6, hx + 2.4, hy - 2.2, R.wood[2]); PF.px(p, hx + 2.6, hy - 2.6, R.wood[3]);   // the grip
  PF.ellipse(p, hx, hy, 1.2, 1.2, R.skin);
  const sway = walk ? Math.sin(f / 4 * Math.PI * 2) * 0.8 : 0;
  for (let k = 0; k < 3; k++) PF.px(p, hx + 2.8 + sway * k * 0.5, hy - 1.6 + k * 1.2, k % 2 ? R.steel[3] : R.steel[1]);   // the links
  // head: a young face weathered by the wind, a bold dark brow, under a tall felt cap with a fur brim, its tip
  // leaning back with a little tassel
  PF.ellipse(p, 12.2, 7.8 + b, 2.6, 2.9, R.skin, { bias: 0.45, rim: false });
  PF.px(p, 13.2, 7.4 + b, ink); PF.line(p, 12.6, 6.4 + b, 13.8, 6.4 + b, BRAID[0]);   // eye and brow
  PF.px(p, 14.6, 8.2 + b, R.skin[2]); PF.px(p, 13.4, 9.8 + b, R.skin[1]); PF.px(p, 12.6, 8.8 + b, '#d0705e');   // nose, mouth, a wind-burnt cheek
  PF.poly(p, [[7.8, 5.2 + b], [8.6, 2.2 + b], [9.8, 1 + b], [12.6, 1.6 + b], [14.4, 5.2 + b]], FELT, { bias: 0.45 });
  PF.px(p, 8.8, 1.2 + b, FELT[3]); PF.px(p, 8 - flow * 0.4, 1.6 + b, R.gold[2]); PF.px(p, 7.6 - flow * 0.5, 2.4 + b, R.gold[1]);   // the tip leaning back, its tassel
  PF.capsule(p, 7.4, 5.6 + b, 14.8, 5.6 + b, 1.2, 1.2, STEPFUR.slice(0, 4), { bias: 0.5 });   // the fur brim
  for (const x of [8.4, 10.4, 12.4, 14.2]) PF.px(p, x, 5.2 + b, STEPFUR[3]);
  return PF.outline(p);
}

// Травница: a gatherer of meadow herbs under a wide straw hat with a sprig of flowers in its band, a heather-plum shawl
// tied over a long sage-green dress, an auburn braid at her shoulder, a wicker basket of herbs and red berries on her
// far hip; round her near forearm a living vine winds, its tip curling up from her hand (the shoots grow from it in play)
const STRAW = ['#3a2a0c', '#6e5418', '#a8862e', '#d4b452', '#f2dc8a'];
const HEATHER = ['#24101e', '#4a1e3a', '#743058', '#a04c7a', '#c87aa2'];
const SAGE = ['#16241a', '#2c4430', '#4a6a48', '#6e9068', '#9cb890'];
const WICKER = ['#3a220e', '#6a4420', '#9a6c34', '#c49a58'];
const AUBURN = ['#2a0e06', '#5a2210', '#8a3c1c', '#b45e2e'];
function mkHerbalist(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the far arm low behind, its hand on the basket's handle
  PF.capsule(p, 8.4, 12.2 + b, 6.6 - flow * 0.2, 15.6 + b, 1.2, 1.1, HEATHER.slice(1, 4));
  PF.ellipse(p, 6.4 - flow * 0.2, 16 + b, 1, 1, R.skin);
  // the wicker basket on her far hip: woven rows, a heap of green herbs and red berries in it, the handle arching over
  PF.line(p, 4 - flow * 0.2, 16.4 + b, 6.4 - flow * 0.2, 14.6 + b, WICKER[2]); PF.line(p, 6.4 - flow * 0.2, 14.6 + b, 8.6 - flow * 0.2, 16.4 + b, WICKER[2]);
  PF.poly(p, [[3.2, 16.6 + b], [9.6, 16.6 + b], [8.8, 20.4 + b], [4, 20.4 + b]].map(([x, y]) => [x - flow * 0.2, y]), WICKER, { vShade: 0.5, bias: 0.4 });
  for (let x = 4; x <= 8; x += 2) { PF.px(p, x - flow * 0.2, 18 + b, WICKER[1]); PF.px(p, x + 1 - flow * 0.2, 19.2 + b, WICKER[1]); }   // the weave
  for (const [x, y, c] of [[4, 16, R.leaf[2]], [5, 15.4, R.leaf[3]], [7, 15.6, R.leaf[2]], [8, 16, R.leaf[3]], [6, 16, R.red[2]], [7.2, 16.4, R.red[3]], [4.8, 16.6, R.red[3]]]) PF.px(p, x - flow * 0.2, y + b, c);
  // legs in dark stockings, low shoes, peeping out under the hem
  PF.capsule(p, 9.6, 20 + b, 9.6 - sw, 23.4, 1.1, 1, R.peat);
  PF.capsule(p, 11.8, 20 + b, 11.8 + sw, 23.4, 1.2, 1.1, R.peat);
  PF.ellipse(p, 9.6 - sw, 24.4, 1.8, 1.1, R.leather);
  PF.ellipse(p, 12.2 + sw, 24.2 - (walk && sw > 1 ? 0.6 : 0), 1.9, 1.2, R.leather);
  // the long sage dress, swaying as she walks, a darker hem
  PF.poly(p, [[8.2, 11 + b], [13.6, 11 + b], [14.6, 16 + b], [15.6 + flow * 0.5, 22 + b], [6.6 - flow * 0.5, 22 + b], [7.4, 16 + b]], SAGE, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 6.8 - flow * 0.5, 22 + b, 15.4 + flow * 0.5, 22 + b, SAGE[1]);
  for (let x = 8; x <= 14; x += 3) PF.px(p, x + (x < 11 ? -flow * 0.4 : flow * 0.4), 20.6 + b, SAGE[4]);   // little white flowers stitched on the hem
  // the heather shawl over her shoulders, its two ends knotted at her breast, a fringe below
  PF.poly(p, [[7.6, 10.4 + b], [14.2, 10.4 + b], [14.6, 13.4 + b], [11.6, 15.6 + b], [8, 14.2 + b]], HEATHER, { bias: 0.4 });
  PF.px(p, 12, 13.6 + b, HEATHER[4]); PF.px(p, 11.4, 14.4 + b, HEATHER[3]);   // the knot
  for (const x of [8.4, 9.6, 10.8]) PF.px(p, x, 14.8 + b + (x === 9.6 ? 0.6 : 0), HEATHER[1]);   // the fringe
  // the near arm forward; a vine winds round the forearm, leaves on it, its tip curling up past her fingers
  const ax = walk ? -sw * 0.3 : 0, hx = 16 + ax, hy = 14 + b;
  PF.capsule(p, 13.4, 12 + b, hx - 0.6, hy, 1.3, 1.1, HEATHER.slice(1, 4));
  PF.ellipse(p, hx, hy, 1.2, 1.2, R.skin);
  const curl = walk ? Math.sin(f / 4 * Math.PI * 2) * 0.5 : (f === 5 ? 0.4 : 0);
  for (const [x, y, c] of [[13.6, 12.6, R.leaf[1]], [14.4, 13.6, R.leaf[2]], [15.2, 12.8, R.leaf[1]], [16, 13, R.leaf[2]]]) PF.px(p, x + ax * 0.6, y + b, c);   // round the arm
  for (const [x, y, c] of [[17, 13, R.leaf[2]], [17.8, 12, R.leaf[3]], [18.2, 10.8, R.leaf[2]], [17.8, 9.8, R.leaf[3]], [17, 9.6, R.leaf[2]]]) PF.px(p, x + ax + curl, y + b, c);   // the tip curling up
  PF.px(p, 19 + ax + curl, 11.6 + b, R.green[3]); PF.px(p, 16.6 + ax + curl, 9 + b, R.bone[3]);   // a leaf and a thorn
  // head: a kind face, rosy cheek, an auburn braid over the near shoulder
  PF.ellipse(p, 12.2, 7.9 + b, 2.6, 2.9, R.skin, { bias: 0.45, rim: false });
  PF.px(p, 13.2, 7.6 + b, ink); PF.px(p, 14.6, 8.4 + b, R.skin[2]); PF.px(p, 13.4, 9.8 + b, R.skin[1]); PF.px(p, 12.6, 8.8 + b, '#e08a7a');
  PF.capsule(p, 10.2, 7 + b, 10.6, 11.6 + b, 1, 0.8, AUBURN);   // hair at the nape and the braid
  PF.px(p, 10.6, 12.4 + b, R.green[2]);   // a green tie at its end
  // the wide straw hat: a flat crown, a broad brim tilted a little, a plum band with a sprig of flowers
  PF.ellipse(p, 11.6, 3.6 + b, 3.6, 2.6, STRAW, { bias: 0.4 });
  PF.capsule(p, 5.4, 5.6 + b, 17.8, 5.2 + b, 1.1, 1.1, STRAW.slice(0, 4), { bias: 0.5 });
  PF.line(p, 8.4, 4.6 + b, 14.8, 4.4 + b, HEATHER[2]);   // the band
  for (const x of [6.4, 9, 13.4, 16.4]) PF.px(p, x, 5 + b, STRAW[4]);   // light on the weave of the brim
  PF.px(p, 8.6, 3.6 + b, '#fff2b0'); PF.px(p, 9.2, 3 + b, R.red[3]); PF.px(p, 8, 4 + b, R.leaf[3]);   // the sprig
  return PF.outline(p);
}

// Вестница: the outpost's herald. A sky-blue tunic with a gold belt, a short saffron cape flying behind, a leather
// satchel on her far hip with a sealed letter in it, a cap with a long white feather, little wings at her heels, and
// wind curling off the fingers of her near hand
const HERALD = ['#0c2232', '#173f58', '#24668a', '#3c94b8', '#74c4dc'];
const HAIRD = ['#140c0a', '#2e1c14', '#4a3020', '#6c4a30'];
function mkHerald(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the short cape flying out behind her shoulders, longer as she runs
  PF.poly(p, [[8.4, 10 + b], [11, 10 + b], [9.6, 16 + b], [5.6 - flow * 1.4, 17.4 + b], [4.4 - flow * 1.6, 15 + b], [6.2 - flow, 12 + b]], SCARF, { bias: 0.45, vShade: 0.4 });
  PF.px(p, 5 - flow * 1.6, 16.6 + b, SCARF[0]); PF.px(p, 6.6 - flow * 1.2, 17.2 + b, SCARF[1]);   // its ragged edge
  // the far arm low behind, its hand on the satchel's strap
  PF.capsule(p, 9, 12 + b, 7.6 - flow * 0.2, 15.6 + b, 1.2, 1.1, HERALD.slice(0, 4));
  PF.ellipse(p, 7.4 - flow * 0.2, 16 + b, 1, 1, R.skin);
  // the satchel on her far hip: leather flap, a brass stud, the sealed letter sticking out with its red wax
  PF.poly(p, [[5.4, 15.6 + b], [10, 15.6 + b], [10, 19.6 + b], [5.6, 19.6 + b]], R.leather, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 5.6, 16.4 + b, 9.8, 16.4 + b, R.leather[3]); PF.px(p, 7.8, 17.4 + b, R.gold[3]);
  PF.line(p, 6.2, 14.2 + b, 6.8, 15.6 + b, R.bone[3]); PF.px(p, 6, 13.8 + b, R.bone[2]); PF.px(p, 6.6, 15 + b, R.red[2]);
  // legs in pale breeches, short boots with little white wings at the heels
  PF.capsule(p, 9.8, 19 + b, 9.8 - sw, 23.2, 1.2, 1.1, R.pants);
  PF.capsule(p, 12, 19 + b, 12 + sw, 23.2, 1.2, 1.1, R.pants.slice(1).concat(['#6a5c80']));
  PF.ellipse(p, 9.8 - sw, 24.3, 1.9, 1.1, R.leather);
  PF.ellipse(p, 12.4 + sw, 24.1 - (walk && sw > 1 ? 0.6 : 0), 2, 1.2, R.leather);
  for (const [x, y] of [[8 - sw, 23.4], [10.4 + sw, 23.2 - (walk && sw > 1 ? 0.6 : 0)]]) { PF.px(p, x, y, R.petalW[2]); PF.px(p, x - 0.8, y - 0.8, R.petalW[1]); PF.px(p, x - 1.4, y - 0.2, R.petalW[0]); }
  // the tunic, belted, its skirt flaring a little as she runs
  PF.poly(p, [[8.6, 10.6 + b], [13.6, 10.6 + b], [14.2, 15 + b], [15 + flow * 0.4, 19.6 + b], [7.6 - flow * 0.4, 19.6 + b], [8.2, 15 + b]], HERALD, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 8.2, 15.6 + b, 14.2, 15.6 + b, R.leather[2]); PF.px(p, 12.4, 15.6 + b, R.gold[3]); PF.px(p, 12.4, 15 + b, R.gold[2]);   // belt and buckle
  PF.line(p, 9.4, 11 + b, 13.4, 15 + b, R.leather[1]);   // the satchel's strap across her chest
  PF.line(p, 7.8 - flow * 0.4, 19.4 + b, 14.8 + flow * 0.4, 19.4 + b, HERALD[1]);
  // the near arm forward, the hand open; the wind curls off her fingers
  const ax = walk ? -sw * 0.3 : 0, hx = 16.2 + ax, hy = 13.6 + b, gust = (f % 4) * 0.5;
  PF.capsule(p, 13.4, 11.8 + b, hx - 0.6, hy, 1.3, 1.1, HERALD.slice(1, 5));
  PF.ellipse(p, hx, hy, 1.2, 1.2, R.skin);
  for (const [x, y, c] of [[17.8, 12.4, R.ice[3]], [18.8, 11.4, R.ice[2]], [19.2, 10.2, R.ice[3]], [18.4, 9.4, R.ice[4]], [17.4, 9.8, R.ice[2]]]) PF.px(p, x + ax + (y < 10.5 ? gust * 0.4 : 0), y + b, c);
  // head: a bright face, dark hair cut short at the nape
  PF.ellipse(p, 12.2, 7.9 + b, 2.6, 2.9, R.skin, { bias: 0.45, rim: false });
  PF.px(p, 13.2, 7.6 + b, ink); PF.px(p, 14.6, 8.4 + b, R.skin[2]); PF.px(p, 13.4, 9.8 + b, R.skin[1]); PF.px(p, 12.6, 8.8 + b, '#e08a7a');
  PF.capsule(p, 10, 6.6 + b, 10.2, 10 + b, 1.1, 0.9, HAIRD);
  PF.px(p, 11, 6 + b, HAIRD[2]); PF.px(p, 10.6, 10.6 + b, HAIRD[1]);
  // the cap, sky blue with a gold band, and a long white feather sweeping back off it
  PF.ellipse(p, 11.8, 5 + b, 3.2, 2, HERALD.slice(1), { bias: 0.4 });
  PF.capsule(p, 9, 5.8 + b, 15.2, 5.8 + b, 0.7, 0.7, HERALD.slice(0, 3));
  PF.line(p, 9.4, 5.2 + b, 14.6, 5.2 + b, R.gold[2]);
  const fx = flow * 0.6;
  PF.capsule(p, 10.4, 4 + b, 4.6 - fx, 2.4 + b + fx * 0.4, 1, 0.6, R.petalW);
  PF.line(p, 10, 4 + b, 5.2 - fx, 2.8 + b + fx * 0.4, R.petalW[1]);
  return PF.outline(p);
}

// Скоморох: a wandering juggler in motley, the back half of his tunic red and the front half saffron (his hose the other
// way round), a white ruff, a soft two-pointed cap with a brass bell on each point, a painted rosy cheek, a tambourine
// at his hip; the near hand is held high with a silver disc spinning on a fingertip, turning as he walks and slowly
// as he stands
const MOTLEY_R = ['#2a0a0e', '#5e1420', '#9c2430', '#d0423e', '#f07a5e'];
const MOTLEY_Y = ['#3a2006', '#7a4a0c', '#c08818', '#eebc36', '#ffe68a'];
function mkJester(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the far arm low behind, its hand at the tambourine
  PF.capsule(p, 8.6, 12.2 + b, 7.4 - flow * 0.3, 15.6 + b, 1.2, 1.1, MOTLEY_R.slice(0, 4));
  PF.ellipse(p, 7.2 - flow * 0.3, 16.2 + b, 1.1, 1.1, R.skin);
  // legs in parti-coloured hose (the far one saffron, the near one red) and soft shoes with curled toes
  PF.capsule(p, 9.4, 19 + b, 9.4 - sw, 23.2, 1.2, 1.1, MOTLEY_Y.slice(0, 4));
  PF.capsule(p, 11.8, 19 + b, 11.8 + sw, 23.2, 1.3, 1.2, MOTLEY_R.slice(0, 4));
  PF.ellipse(p, 9.8 - sw, 24.4, 2, 1.1, R.leather); PF.px(p, 11.6 - sw, 23.4, R.leather[3]);
  const ny = 24.3 - (walk && sw > 1 ? 0.6 : 0);
  PF.ellipse(p, 12.4 + sw, ny, 2.1, 1.2, R.leather); PF.px(p, 14.4 + sw, ny - 1, R.leather[3]); PF.px(p, 14.6 + sw, ny - 1.8, R.gold[3]);
  // the tunic, red behind and saffron in front, its hem cut in points that swing as he walks
  PF.poly(p, [[8.4, 10.6 + b], [11.2, 10.6 + b], [11.2, 19.8 + b], [7.4 - flow * 0.4, 19.8 + b], [7.8, 15 + b]], MOTLEY_R, { vShade: 0.5, bias: 0.4 });
  PF.poly(p, [[11.2, 10.6 + b], [13.8, 10.6 + b], [14.4, 15 + b], [15 + flow * 0.4, 19.8 + b], [11.2, 19.8 + b]], MOTLEY_Y, { vShade: 0.5, bias: 0.4 });
  for (const [x, c] of [[8.2, MOTLEY_R[1]], [10.2, MOTLEY_R[2]], [12.2, MOTLEY_Y[2]], [14.2, MOTLEY_Y[3]]]) PF.px(p, x + (x < 11 ? -flow * 0.3 : flow * 0.3), 20.6 + b, c);   // the points of the hem
  PF.line(p, 7.8, 15.8 + b, 14.4, 15.8 + b, R.leather[1]); PF.px(p, 11.6, 15.8 + b, R.gold[3]);   // belt and buckle
  // the tambourine at his far hip: a wooden ring with brass jingles
  PF.ellipse(p, 7.4, 17.8 + b, 2, 2.2, R.wood, { bias: 0.4 }); PF.ellipse(p, 7.6, 17.8 + b, 1, 1.2, ['#e8d8b0', '#f6ecd0'], { rim: false });
  PF.px(p, 5.6, 17.2 + b, R.gold[3]); PF.px(p, 6.4, 19.6 + b, R.gold[2]); PF.px(p, 8.8, 16.2 + b, R.gold[3]);
  // the white ruff
  for (let x = 8.6; x <= 13.8; x += 1.3) PF.ellipse(p, x, 10.8 + b, 0.9, 0.8, R.petalW.slice(1), { rim: false });
  // head: a merry face with a painted rosy cheek and a grin
  PF.ellipse(p, 12.2, 7.8 + b, 2.6, 2.9, R.skin, { bias: 0.45, rim: false });
  PF.px(p, 13.2, 7.4 + b, ink); PF.px(p, 14.6, 8.2 + b, R.skin[2]); PF.px(p, 12.8, 8.8 + b, '#e05a5a'); PF.px(p, 12.6, 9 + b, '#f08080');
  PF.line(p, 13.4, 9.8 + b, 14.4, 9.4 + b, R.skin[1]);
  // the soft cap, red and saffron, its two points flopping (the back one swings as he walks), a brass bell on each
  PF.ellipse(p, 11.4, 5.2 + b, 3.4, 2.2, MOTLEY_Y.slice(1), { bias: 0.45, clip: (x) => x >= 11 });
  PF.ellipse(p, 11.4, 5.2 + b, 3.4, 2.2, MOTLEY_R.slice(1), { bias: 0.45, clip: (x) => x < 11 });
  PF.capsule(p, 8.8, 6.2 + b, 14.4, 6.2 + b, 0.7, 0.7, R.petalW.slice(1, 4));   // its pale band
  const bk = flow * 0.8;
  PF.capsule(p, 9.4, 4.4 + b, 5.6 - bk, 6.4 + b + bk * 0.4, 1.3, 0.7, MOTLEY_R.slice(1));
  PF.ellipse(p, 5.2 - bk, 7.2 + b + bk * 0.4, 0.9, 0.9, R.gold, { rim: false });
  PF.capsule(p, 11.6, 3.6 + b, 9.4 - bk * 0.5, 1 + b, 1.2, 0.6, MOTLEY_Y.slice(1));   // the other point up and back
  PF.ellipse(p, 8.8 - bk * 0.5, 0.9 + b, 0.9, 0.9, R.gold, { rim: false });
  // the near arm raised high, a silver disc spinning flat on a fingertip over his head
  const ax = walk ? -sw * 0.2 : 0, hx = 17.4 + ax, hy = 7 + b;
  PF.capsule(p, 14, 11.8 + b, hx, hy + 1.2, 1.3, 1.1, MOTLEY_Y.slice(1, 5));
  PF.ellipse(p, hx, hy, 1.1, 1.1, R.skin);
  PF.line(p, hx, hy - 1, hx, hy - 2.4, R.skin[2]);   // the finger
  const turn = walk ? [2.6, 1.7, 0.8, 1.7][f] : [2.6, 2.2][f - 4], dy = hy - 3.4;
  PF.ellipse(p, hx, dy, turn, 1.1, ['#6a7486', '#aab6c8', '#dfe8f4', '#ffffff'], { bias: 0.3 });
  PF.px(p, hx - turn * 0.5, dy - 0.4, '#ffffff'); if (turn > 2) { PF.px(p, hx + turn * 0.5, dy - 0.4, '#ffffff'); PF.px(p, hx, dy + 0.6, '#8a94a8'); }
  return PF.outline(p);
}
// Пасечница: a beekeeper in a honey-gold smock under a long cream apron, a round pale hat with a fine veil hanging from
// its brim to her shoulders (her face shows through the mesh), a wooden hive frame of comb on her far hip; the near hand
// holds out a tin smoker, its bellows behind, a puff of grey smoke curling up from the spout (a new puff each step)
const HONEY = ['#3a1e06', '#7a4410', '#b8741c', '#e4a432', '#f8d870'];
const VEIL = ['#6e6c60', '#a8a698', '#d6d4c6', '#f4f2e6'];
const COPPER = ['#3a1a0c', '#7a3a1a', '#b86a34', '#e8a46a'];
const SMOKE = ['#a8a8b0', '#d4d4da', '#f0f0f4'];
function mkBeekeeper(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) PF.px(p, x + i, y + j, c); };
  // the far arm low behind, its hand on the hive frame at her hip: a wooden frame full of honey comb
  PF.capsule(p, 8.4, 12.2 + b, 6.8 - flow * 0.2, 15.4 + b, 1.2, 1.1, HONEY.slice(1, 4));
  const fx = 3.2 - flow * 0.2, fy = 15.2 + b;
  rect(fx, fy, 5, 5, R.wood[1]); rect(fx + 1, fy + 1, 3, 3, HONEY[2]);
  for (const [x, y] of [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]]) PF.px(p, fx + x, fy + y, HONEY[4]);   // the capped cells
  PF.ellipse(p, 6.8 - flow * 0.2, 15.8 + b, 1, 1, R.skin);
  // legs in dark stockings, low shoes, under the hem
  PF.capsule(p, 9.6, 20 + b, 9.6 - sw, 23.4, 1.1, 1, R.peat);
  PF.capsule(p, 11.8, 20 + b, 11.8 + sw, 23.4, 1.2, 1.1, R.peat);
  PF.ellipse(p, 9.6 - sw, 24.4, 1.8, 1.1, R.leather);
  PF.ellipse(p, 12.2 + sw, 24.2 - (walk && sw > 1 ? 0.6 : 0), 1.9, 1.2, R.leather);
  // the honey-gold smock, swaying as she walks, a darker hem; the long cream apron down its front with a pocket
  PF.poly(p, [[8.2, 11 + b], [13.6, 11 + b], [14.6, 16 + b], [15.4 + flow * 0.5, 21.8 + b], [6.8 - flow * 0.5, 21.8 + b], [7.4, 16 + b]], HONEY, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 7 - flow * 0.5, 21.8 + b, 15.2 + flow * 0.5, 21.8 + b, HONEY[1]);
  PF.poly(p, [[11, 13.4 + b], [14.2, 13.4 + b], [14.8, 17 + b], [15 + flow * 0.4, 21 + b], [11, 21 + b]], VEIL, { vShade: 0.4, bias: 0.4 });
  PF.line(p, 11.6, 17.4 + b, 13.8, 17.4 + b, VEIL[1]); PF.px(p, 12.6, 18.2 + b, VEIL[1]);   // its pocket
  PF.line(p, 8, 13.6 + b, 14.2, 13.6 + b, VEIL[1]);   // the apron string at the waist
  // the near arm forward, holding out the smoker: a copper can with a spout, its leather bellows behind
  const ax = walk ? -sw * 0.3 : 0, hx = 16 + ax, hy = 15 + b;
  PF.capsule(p, 13.4, 12 + b, hx - 0.8, hy, 1.3, 1.1, HONEY.slice(1, 4));
  rect(hx - 3.2, hy - 0.6, 2, 3, R.leather[2]); PF.px(p, hx - 3.2, hy - 0.6, R.leather[3]);   // the bellows
  rect(hx - 0.6, hy - 2, 3, 4, COPPER[2]); PF.line(p, hx + 1.4, hy - 2, hx + 1.4, hy + 1, COPPER[1]); PF.px(p, hx - 0.6, hy - 1.6, COPPER[3]);   // the can
  PF.line(p, hx - 0.6, hy, hx + 1.4, hy, COPPER[0]);   // its band
  PF.px(p, hx + 0.4, hy - 3, COPPER[1]); PF.px(p, hx + 1.4, hy - 3, COPPER[1]); PF.px(p, hx + 1.4, hy - 4, COPPER[2]);   // the spout
  PF.ellipse(p, hx - 1, hy + 0.6, 1.1, 1.1, R.skin);
  const q = walk ? f / 4 : (f - 4) / 2;   // a puff of white smoke rising off the spout and drifting back
  PF.ellipse(p, hx + 2.4 - q * 1.2, hy - 6 - q * 2.2, 1.2 + q * 0.5, 1 + q * 0.4, SMOKE, { rim: false });
  PF.px(p, hx + 2 - q, hy - 4.6 - q, SMOKE[1]);
  // head: a calm face, rosy cheek
  PF.ellipse(p, 12.2, 7.9 + b, 2.6, 2.9, R.skin, { bias: 0.45, rim: false });
  PF.px(p, 14.6, 8.4 + b, R.skin[2]); PF.px(p, 12.6, 8.8 + b, '#e08a7a');
  // the veil: cream gauze falling from the brim to her shoulders, a window of dark mesh over the face (a dot every other
  // point), so the face and the eye show through it
  for (let y = 6; y <= 11; y++) for (let x = 8; x <= 16; x++) {
    const win = x >= 11 && x <= 15 && y <= 10;
    if (!win) PF.px(p, x, y + b, y === 11 || x === 8 ? VEIL[1] : VEIL[(x + y) % 2 ? 2 : 3]);
    else if (x % 2 === 0 && y % 2 === 0) PF.px(p, x, y + b, '#4a4650');
  }
  PF.px(p, 13.2, 7.6 + b, ink);   // the eye
  // the round pale hat: a low crown, a broad flat brim
  PF.ellipse(p, 12, 3.6 + b, 3.4, 2.4, VEIL, { bias: 0.4 });
  PF.capsule(p, 6.6, 5.4 + b, 17.4, 5.4 + b, 1, 1, VEIL.slice(0, 4), { bias: 0.5 });
  PF.line(p, 9, 4.8 + b, 15, 4.8 + b, HONEY[2]);   // a honey-coloured band
  return PF.outline(p);
}

// Грибник: an old mushroom forager in a short chanterelle-orange hooded cape (a little red-capped mushroom grows on the
// hood) over a moss-green smock, a long grey beard down his chest, a crooked staff in the far hand; the near hand holds
// out a big puffball, and a yellow-green puff of spores rises from it at each step
const CHANT = ['#3a1c08', '#6e3614', '#a85a20', '#d8863a', '#f4b468'];
const GREYB = ['#4a4850', '#86848e', '#c0bec8', '#ecebf2'];
const PUFFB = ['#4a3824', '#94784c', '#d2bb86', '#f2e8c4'];
const SPORE = ['#4e5c18', '#93a83c', '#cfdd6c', '#f4f8c4'];
function mkForager(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the crooked staff in the far hand, its top hooked over, planted by his far foot
  const st = 5.6 - flow * 0.3;
  PF.line(p, st + 0.8, 7 + b, st - 0.2, 24.4, R.wood[2]);
  PF.px(p, st + 0.8, 6 + b, R.wood[2]); PF.px(p, st + 1.8, 5.4 + b, R.wood[3]); PF.px(p, st + 2.6, 6 + b, R.wood[2]);   // the crook
  PF.px(p, st + 0.6, 10 + b, R.wood[3]); PF.px(p, st + 0.2, 17 + b, R.wood[1]);   // knots
  // the far arm reaching to the staff
  PF.capsule(p, 8.6, 12 + b, st + 1.4, 12.8 + b, 1.2, 1.1, CHANT.slice(1, 4));
  PF.ellipse(p, st + 1, 12.8 + b, 1.1, 1.1, R.skin);
  // legs in dark breeches, worn boots
  PF.capsule(p, 9.6, 19.4 + b, 9.6 - sw, 23.3, 1.2, 1.1, R.peat);
  PF.capsule(p, 11.8, 19.4 + b, 11.8 + sw, 23.3, 1.3, 1.2, R.peat);
  PF.ellipse(p, 9.8 - sw, 24.4, 2, 1.2, R.leather);
  PF.ellipse(p, 12.4 + sw, 24.2 - (walk && sw > 1 ? 0.6 : 0), 2.1, 1.3, R.leather);
  // the moss-green smock to the knee, a rope belt
  PF.poly(p, [[8.2, 11 + b], [13.8, 11 + b], [14.6, 16 + b], [15.2 + flow * 0.4, 20.4 + b], [7 - flow * 0.4, 20.4 + b], [7.6, 16 + b]], R.moss, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 7.4 - flow * 0.4, 20.2 + b, 14.8 + flow * 0.4, 20.2 + b, R.moss[0]);
  PF.line(p, 7.8, 15.6 + b, 14.4, 15.6 + b, PUFFB[2]); PF.px(p, 9, 16.6 + b, PUFFB[2]); PF.px(p, 9, 17.4 + b, PUFFB[1]);
  // the orange cape over his shoulders, ragged at its hem
  PF.poly(p, [[7.6, 9.6 + b], [14.6, 9.6 + b], [15.4, 13.4 + b], [13.6, 14.2 + b], [11.4, 13.6 + b], [9.4, 14.4 + b], [7, 13.6 + b]], CHANT, { bias: 0.45 });
  // head: an old face, a big nose, the long grey beard falling to his belt
  PF.ellipse(p, 12.4, 7.6 + b, 2.6, 2.8, R.skin, { bias: 0.5, rim: false });
  PF.px(p, 15, 7.8 + b, R.skin[3]); PF.px(p, 15, 8.6 + b, R.skin[2]);
  PF.poly(p, [[10.6, 9 + b], [15.2, 9 + b], [14.8, 12 + b], [13.6, 15.2 + b], [12.6, 15.6 + b], [11.2, 12.4 + b]], GREYB, { bias: 0.6, rim: false });
  PF.line(p, 12.4, 10.4 + b, 12.8, 14.4 + b, GREYB[1]); PF.px(p, 14.2, 10.6 + b, GREYB[1]);
  PF.px(p, 13.6, 6.4 + b, GREYB[3]); PF.px(p, 14.4, 6.4 + b, GREYB[2]);   // a bushy brow
  PF.px(p, 13.8, 7.4 + b, ink);   // the eye
  // the hood up, and the small red-capped mushroom growing on its crown
  PF.poly(p, [[7.4, 9.8 + b], [7.8, 5 + b], [10, 2.4 + b], [13.4, 2.4 + b], [15.2, 4.6 + b], [14.4, 5.4 + b], [11.2, 5.6 + b], [10.2, 9.8 + b]], CHANT, { bias: 0.36 });
  PF.line(p, 11.4, 5.6 + b, 14.4, 5.4 + b, CHANT[1]); PF.line(p, 11, 5.8 + b, 10.4, 9.4 + b, CHANT[0]);   // the hood's deep edge frames his face
  PF.line(p, 11, 1.6 + b, 11, 2.6 + b, PUFFB[3]);
  PF.ellipse(p, 11, 1 + b, 1.8, 0.9, R.red, { bias: 0.5, rim: false }); PF.px(p, 10.4, 0.6 + b, '#ffffff'); PF.px(p, 11.8, 1 + b, '#ffffff');
  // the near arm out in front, holding up a big puffball
  const ax = walk ? -sw * 0.3 : 0, hx = 16.2 + ax, hy = 14.6 + b;
  PF.capsule(p, 13.4, 11.6 + b, hx - 0.6, hy + 0.4, 1.3, 1.1, CHANT.slice(1, 4));
  PF.ellipse(p, hx + 0.6, hy - 1.8, 2.4, 2.1, PUFFB, { bias: 0.45 });
  PF.px(p, hx - 0.2, hy - 1.4, PUFFB[1]); PF.px(p, hx + 1.4, hy - 1, PUFFB[1]); PF.px(p, hx + 0.6, hy - 3.8, PUFFB[0]);   // its freckles and the hole on top
  PF.ellipse(p, hx - 0.4, hy, 1.1, 1.1, R.skin);
  // the spores: a yellow-green puff rising off the hole and drifting back (a new puff each step)
  const q = walk ? f / 4 : (f - 4) / 2;
  PF.ellipse(p, hx + 1 - q * 1.4, hy - 6 - q * 2.4, 1.2 + q * 0.6, 1 + q * 0.4, SPORE.slice(1), { rim: false, bias: 0.5 });
  PF.px(p, hx + 0.6 - q, hy - 4.6 - q, SPORE[2]); PF.px(p, hx + 2.2 - q * 2, hy - 7.6 - q * 2.6, SPORE[3]);
  return PF.outline(p);
}

// Провожатая: she sees the dead off. A long midnight-blue robe to the ground, an ash-grey shawl drawn up over her head as a
// deep hood and falling over her shoulders in long ends, a pale face in its shadow; the far hand holds a thin white birch
// staff, the near hand is held out palm up, and a soul hovers over it, bobbing and flickering
const ASHSHAWL = ['#34343e', '#5e5e6c', '#9494a4', '#c8c8d6', '#ececf4'];
const SLATE = ['#0c1430', '#16245a', '#26388a', '#3a54b4', '#6a86dc'];
const BIRCH = ['#4a463e', '#a8a294', '#dedad0', '#f6f4ee'];
function mkGuide(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the thin birch staff in the far hand, planted by her far foot, dark marks on its white bark
  const st = 5.4 - flow * 0.3;
  PF.line(p, st + 0.6, 4.6 + b, st - 0.2, 24.6, BIRCH[2]);
  for (const y of [8, 13, 18, 22]) PF.px(p, st + 0.6 - (y - 4.6) / 20 * 0.8, y + (y < 20 ? b : 0), BIRCH[0]);
  PF.px(p, st + 0.6, 3.8 + b, BIRCH[3]);
  // the far arm in its sleeve reaching to the staff
  PF.capsule(p, 8.6, 12 + b, st + 1.2, 12.6 + b, 1.2, 1.1, SLATE.slice(1, 4));
  PF.ellipse(p, st + 0.8, 12.6 + b, 1.1, 1.1, R.skin);
  // the toes of soft dark shoes under the hem
  PF.ellipse(p, 9.6 - sw * 0.6, 24.6, 1.8, 1, R.peat);
  PF.ellipse(p, 12.6 + sw * 0.6, 24.6 - (walk && sw > 1 ? 0.5 : 0), 1.9, 1.1, R.peat);
  // the long robe to the ground, swaying as she walks, a pale stitched hem
  PF.poly(p, [[8.2, 11 + b], [13.8, 11 + b], [14.6, 17 + b], [15.4 + flow * 0.5, 24], [11, 23.6], [6.6 - flow * 0.5, 24], [7.2, 17 + b]], SLATE, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 7 - flow * 0.5, 23.4, 15 + flow * 0.5, 23.4, SLATE[4]);
  PF.line(p, 11, 15 + b, 11.2, 22.6, SLATE[1]);   // a fold down the front
  // the shawl over the shoulders, its long ends hanging down the front, a fringe at their tips
  PF.poly(p, [[7.4, 9.6 + b], [14.6, 9.6 + b], [15.2, 13.8 + b], [13.4, 13.2 + b], [11.2, 14 + b], [9, 13.2 + b], [7, 13.8 + b]], ASHSHAWL, { bias: 0.45 });
  PF.capsule(p, 9.2, 12.6 + b, 8.8, 17.8 + b, 1, 0.9, ASHSHAWL.slice(1));
  for (const x of [8.2, 9.2]) PF.px(p, x, 18.8 + b, ASHSHAWL[2]);
  // head: a pale face deep in the hood, lit blue on the near side by the soul in her hand
  PF.ellipse(p, 12.6, 7.8 + b, 2.4, 2.7, R.skin, { bias: 0.55, rim: false });
  PF.px(p, 13.6, 7.4 + b, ink); PF.px(p, 14.8, 8.2 + b, R.skin[2]); PF.px(p, 13.6, 9.8 + b, R.skin[1]);   // eye, nose, mouth
  PF.px(p, 14.6, 9 + b, '#bfe6ff'); PF.px(p, 14.2, 10 + b, '#8ccaf0');   // the soul's light on her cheek and chin
  // the hood: drawn forward over the brow, its deep edge framing the face, falling behind to the shoulders
  PF.poly(p, [[7.2, 10.4 + b], [7.4, 5 + b], [9.4, 2.2 + b], [13, 1.8 + b], [15.4, 3.8 + b], [15.6, 5.6 + b], [11.6, 5.4 + b], [10.6, 10.4 + b]], ASHSHAWL, { bias: 0.36 });
  PF.line(p, 11.6, 5.6 + b, 15.4, 5.6 + b, ASHSHAWL[0]); PF.line(p, 11.2, 5.8 + b, 10.4, 10 + b, ASHSHAWL[1]);
  PF.line(p, 9.8, 2.8 + b, 13.2, 2.4 + b, ASHSHAWL[4]);   // light on its crown
  // the near arm held out, palm up, and the soul over it: a pale blue flame that bobs, a white heart, a trail of light
  const ax = walk ? -sw * 0.25 : 0, hx = 17.2 + ax, hy = 14.6 + b;
  PF.capsule(p, 13.4, 11.8 + b, hx - 0.8, hy + 0.2, 1.3, 1.1, SLATE.slice(1, 4));
  PF.line(p, hx - 1.4, hy - 0.4, hx - 1.4, hy + 0.8, ASHSHAWL[3]);   // a pale cuff
  PF.ellipse(p, hx, hy, 1.2, 0.9, R.skin);
  const bob = [0, -0.6, -1, -0.6, 0, -0.5][f], lean = [0, 1, 0, -1, 0, 1][f], sy = hy - 3.4 + bob, sx = hx + 0.2;
  PF.px(p, sx + lean * 0.6, sy - 2, SOUL_FL[1]);   // the flame's tip, leaning
  PF.px(p, sx - 1, sy - 1, SOUL_FL[1]); PF.px(p, sx, sy - 1, SOUL_FL[2]); PF.px(p, sx + 1, sy - 1, SOUL_FL[1]);
  PF.px(p, sx - 1, sy, SOUL_FL[2]); PF.px(p, sx, sy, SOUL_FL[3]); PF.px(p, sx + 1, sy, SOUL_FL[2]);
  PF.px(p, sx, sy + 1, SOUL_FL[1]); PF.px(p, sx - 1, sy + 1, SOUL_FL[0]); PF.px(p, sx + 1, sy + 1, SOUL_FL[0]);
  PF.px(p, sx + 2, sy - 3 + (f % 2), SOUL_FL[2]);   // a spark drifting off it
  return PF.outline(p);
}

// Пряха: a spinner in a deep teal sarafan over a linen blouse, a white kerchief with a red stitched edge over her hair.
// Her far hand holds a distaff with a fluffy bundle of tow on top; her near hand is held up, pulling a silver thread, and
// a drop spindle hangs from it and turns (the bright notch on its whorl goes round with the frames)
const SPINTEAL = ['#0a2426', '#14423f', '#1f6a62', '#36968a', '#66c2b2'];
const LINEN = ['#6a6250', '#aea488', '#dcd4bc', '#f4efe2', '#ffffff'];
const FLAX = ['#6e5630', '#a88a50', '#d2b878', '#efdcaa'];
function mkSpinner(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the distaff in the far hand, planted by her far foot, a bundle of golden flax tied on its top, a wisp drawn off it
  const st = 5.2 - flow * 0.3;
  PF.line(p, st + 0.5, 5 + b, st - 0.2, 24.6, R.wood[2]);
  PF.line(p, st + 0.9, 7 + b, st + 0.3, 16 + b, R.wood[3]);
  PF.ellipse(p, st + 0.5, 3.4 + b, 1.3, 3.3, FLAX, { bias: 0.4 });
  PF.px(p, st, 2.4 + b, R.red[2]); PF.px(p, st + 1, 3.4 + b, R.red[2]); PF.px(p, st, 4.4 + b, R.red[2]);   // the cord wound round it
  PF.px(p, st + 2.2, 1.6 + b, FLAX[2]);
  // the far arm in its linen sleeve, reaching to the distaff
  PF.capsule(p, 8.6, 12 + b, st + 1.3, 12.8 + b, 1.2, 1.1, LINEN.slice(1, 4));
  PF.ellipse(p, st + 0.9, 12.8 + b, 1.1, 1.1, R.skin);
  // dark shoes under the hem
  PF.ellipse(p, 9.6 - sw * 0.6, 24.6, 1.8, 1, R.peat);
  PF.ellipse(p, 12.6 + sw * 0.6, 24.6 - (walk && sw > 1 ? 0.5 : 0), 1.9, 1.1, R.peat);
  // the long teal sarafan to the ground, swaying, a band of red stitching above its hem, a row of buttons down the front
  PF.poly(p, [[8.4, 11 + b], [13.6, 11 + b], [14.6, 17 + b], [15.4 + flow * 0.5, 24], [11, 23.6], [6.6 - flow * 0.5, 24], [7.2, 17 + b]], SPINTEAL, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 7 - flow * 0.5, 22.4, 15 + flow * 0.5, 22.4, R.red[2]);
  for (let x = 7.4 - flow * 0.5; x <= 14.6 + flow * 0.5; x += 2) PF.px(p, x, 21.6, R.red[3]);
  PF.line(p, 7 - flow * 0.5, 23.4, 15 + flow * 0.5, 23.4, SPINTEAL[4]);
  for (const y of [13, 15, 17, 19]) PF.px(p, 11.4, y + (y < 19 ? b : 0), R.gold[3]);
  // the linen blouse above the sarafan's straps: shoulders and a high collar
  PF.poly(p, [[8, 10 + b], [14, 10 + b], [14.2, 12 + b], [13, 11.4 + b], [11, 12.2 + b], [9, 11.4 + b], [7.8, 12 + b]], LINEN.slice(0, 4), { bias: 0.5 });
  PF.line(p, 9, 11.2 + b, 9.4, 13.6 + b, SPINTEAL[1]); PF.line(p, 13.2, 11.2 + b, 12.8, 13.6 + b, SPINTEAL[1]);   // the straps
  // head: a young face, the kerchief over her hair and down her back, its brow edge stitched red
  PF.ellipse(p, 12.4, 7.8 + b, 2.5, 2.8, R.skin, { bias: 0.55, rim: false });
  PF.px(p, 13.6, 7.4 + b, ink); PF.px(p, 14.8, 8.2 + b, R.skin[2]); PF.px(p, 13.6, 9.8 + b, R.skin[1]);   // eye, nose, mouth
  PF.px(p, 14, 8.8 + b, '#e08a7a');   // a rosy cheek
  PF.poly(p, [[7, 10.8 + b], [7.4, 5 + b], [9.4, 2.4 + b], [12.8, 2 + b], [15, 3.6 + b], [15.2, 5.4 + b], [11.4, 5.2 + b], [10.4, 10.6 + b]], LINEN, { bias: 0.4 });
  PF.line(p, 11.4, 5.4 + b, 15, 5.4 + b, R.red[2]); PF.px(p, 13, 5.4 + b, R.red[3]);
  PF.line(p, 10.8, 5.8 + b, 10.2, 10 + b, LINEN[1]);
  PF.line(p, 9.6, 3 + b, 12.8, 2.6 + b, LINEN[4]);   // light on its crown
  // the near arm raised, fingers pinching the thread
  const ax = walk ? -sw * 0.2 : 0, hx = 17.2 + ax, hy = 10.4 + b;
  PF.capsule(p, 13.4, 11.6 + b, hx - 0.8, hy + 0.4, 1.3, 1.1, LINEN.slice(1, 4));
  PF.ellipse(p, hx, hy - 0.2, 1.3, 1.2, R.skin);
  const q = PF.outline(p);
  // after the outline, so they stay fine: the silver thread drops to the spindle, which turns as it hangs below her hand,
  // a cop of thread wound on its shaft and a clay whorl near its foot (its bright notch goes round with the frames)
  const sx = Math.round(hx + 0.4 + (walk ? sw * 0.15 : 0)), top = Math.round(hy + 5);
  PF.line(q, hx + 0.4, hy + 1.2, sx, top - 0.4, '#e6eeff');
  PF.px(q, hx + 0.4, hy - 1.4, '#ffffff');   // a glint where she pinches it
  PF.line(q, sx, top, sx, top + 7, R.wood[3]);   // the spindle's shaft
  for (let k = 1; k <= 3; k++) { PF.px(q, sx, top + k, k === 2 ? '#ffffff' : '#e6eeff'); PF.px(q, sx + 1, top + k, k === 2 ? '#c8d6f0' : '#8e9cc0'); }
  for (let dx = -1; dx <= 1; dx++) { PF.px(q, sx + dx, top + 5, dx < 0 ? '#b8683c' : '#d88a52'); PF.px(q, sx + dx, top + 6, '#6a3418'); }
  PF.px(q, sx + [-1, 0, 1, 0, -1, 1][f], top + 5, '#ffc08a');
  return q;
}

// Вещунья: a seeress who keeps ravens. A hooded cloak of raven-black with a violet sheen over a dusky plum robe, long
// ash-grey hair falling out of the hood, a string of pale bone beads; her far hand leans on a crooked staff with black
// feathers tied under a blue crystal; her near hand is held out, palm up, as if calling her raven down (a lilac mote
// glows over it and rises with the frames)
const RAVENCLOAK = ['#07060c', '#141020', '#241c38', '#3a2e58', '#5c4a8e'];   // each saturated enough (≥ 0.3) for the winner's look to turn it
const SEERPLUM = ['#1e0c1c', '#3c1a36', '#5e2c52', '#844a72'];
const SEERASH = ['#4a4652', '#76727e', '#a8a4b0', '#d6d4dc'];
function mkSeeress(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the crooked staff in the far hand, planted by her far foot: black feathers tied under a blue crystal at its head
  const st = 4.8 - flow * 0.3;
  PF.line(p, st + 0.6, 4 + b, st - 0.2, 24.6, R.wood[1]);
  PF.line(p, st + 1, 6 + b, st + 0.4, 15 + b, R.wood[2]);
  PF.line(p, st + 0.6, 4 + b, st + 1.8, 2.6 + b, R.wood[1]);   // its crook
  PF.ellipse(p, st + 1.6, 1.8 + b, 1.2, 1.4, R.blue.slice(1, 5), { bias: 0.3 });
  PF.line(p, st - 0.4, 5 + b, st - 1.6, 8.6 + b, RAVENCLOAK[2]); PF.line(p, st + 0.2, 5.4 + b, st - 0.6, 9.6 + b, RAVENCLOAK[3]);   // the feathers
  PF.px(p, st + 0.6, 5.2 + b, R.bone[3]);   // a bead tying them
  // the far arm in its cloak sleeve, reaching to the staff
  PF.capsule(p, 8.4, 12 + b, st + 1.4, 13 + b, 1.3, 1.1, RAVENCLOAK.slice(1, 4));
  PF.ellipse(p, st + 1, 13 + b, 1.1, 1.1, R.skin);
  // dark shoes under the hem
  PF.ellipse(p, 9.6 - sw * 0.6, 24.6, 1.8, 1, R.peat);
  PF.ellipse(p, 12.6 + sw * 0.6, 24.6 - (walk && sw > 1 ? 0.5 : 0), 1.9, 1.1, R.peat);
  // the plum robe to the ground, and over it the long black cloak, open down the front, its hem ragged like feathers
  PF.poly(p, [[8.6, 11 + b], [13.4, 11 + b], [14.2, 17 + b], [14.6 + flow * 0.4, 24], [7.4 - flow * 0.4, 24], [7.8, 17 + b]], SEERPLUM, { vShade: 0.5, bias: 0.4 });
  PF.poly(p, [[8, 10 + b], [11, 10.6 + b], [10.4, 17 + b], [10, 23.8], [6.2 - flow * 0.6, 24.2], [6.8, 17 + b]], RAVENCLOAK, { vShade: 0.4, bias: 0.5 });
  PF.poly(p, [[12, 10.6 + b], [14.2, 10.4 + b], [15, 17 + b], [15.8 + flow * 0.6, 24], [13.2, 23.6], [12.6, 17 + b]], RAVENCLOAK, { vShade: 0.4, bias: 0.5 });
  for (let x = 6.6 - flow * 0.6; x <= 15.6 + flow * 0.6; x += 1.6) if (x < 10.2 || x > 12.8) PF.px(p, x, 24.4 + ((x * 1.3) % 2 > 1 ? 0.6 : 0), RAVENCLOAK[1]);   // ragged hem
  PF.line(p, 7.2, 12 + b, 7, 22, RAVENCLOAK[4]); PF.line(p, 14.6, 12 + b, 15, 22, RAVENCLOAK[4]);   // violet sheen on the folds
  // a string of pale bone beads at her throat, a black feather hung from it
  for (const [x, y] of [[9.6, 11.4], [10.6, 12.2], [11.6, 12.4], [12.6, 12]]) PF.px(p, x, y + b, R.bone[3]);
  PF.line(p, 11.6, 12.8 + b, 11.6, 14.6 + b, RAVENCLOAK[3]);
  // head: an older face under the hood, ash-grey hair falling down both sides
  PF.poly(p, [[7, 11 + b], [7.2, 5 + b], [9.4, 2 + b], [13, 1.6 + b], [15.2, 3.6 + b], [15.4, 6 + b], [14.6, 10.6 + b], [13, 11 + b], [9, 11 + b]], RAVENCLOAK, { bias: 0.45 });
  PF.ellipse(p, 12.4, 7.4 + b, 2.4, 2.8, R.skin, { bias: 0.55, rim: false });
  PF.line(p, 10, 5 + b, 9.4, 10.6 + b, SEERASH[2]); PF.line(p, 10.6, 4.6 + b, 10.4, 9 + b, SEERASH[3]);   // grey hair, far side
  PF.line(p, 14.4, 6 + b, 14.6, 10.4 + b, SEERASH[2]);   // and near side
  PF.line(p, 10.8, 4.4 + b, 14.4, 4.4 + b, SEERASH[3]);   // under the hood's edge
  PF.px(p, 13.4, 7.2 + b, ink); PF.px(p, 14.6, 8 + b, R.skin[2]); PF.px(p, 13.4, 9.6 + b, R.skin[1]);   // eye, nose, mouth
  PF.line(p, 9.4, 2.4 + b, 12.8, 2 + b, RAVENCLOAK[4]);   // light on the hood's crown
  // the near arm held out, palm up
  const ax = walk ? -sw * 0.2 : 0, hx = 17.6 + ax, hy = 15 + b;
  PF.capsule(p, 13.6, 11.8 + b, hx - 0.8, hy, 1.3, 1.1, RAVENCLOAK.slice(1, 4));
  PF.ellipse(p, hx + 0.2, hy - 0.2, 1.3, 1, R.skin);
  const q = PF.outline(p, { ink });
  // after the outline, so they stay fine: a lilac mote over her palm, rising and falling with the frames, a glint on the crystal
  const my = Math.round(hy - 2.6 - [0, 1, 2, 1, 0, 1][f]);
  PF.px(q, hx + 0.2, my, '#e2ccff'); PF.px(q, hx - 0.8, my, '#6a32c8'); PF.px(q, hx + 1.2, my, '#6a32c8'); PF.px(q, hx + 0.2, my - 1, '#a979ff'); PF.px(q, hx + 0.2, my + 1, '#a979ff');
  PF.px(q, st + 1.2, 1.2 + b, '#ffffff');
  return q;
}

// Летунья: a young kite flyer. Copper hair cut short under a leather strap with brass goggles pushed up on her brow, a
// freckled face; a sky-blue jacket with brass buttons and a belt, brown breeches, tall boots; a long scarf striped red
// and yellow streams back from her neck in the wind; her near hand holds up a wooden reel wound with white string (the
// kite's string runs from it), and the far arm swings behind
const FLYJACK = ['#0c2446', '#1a4a82', '#2c78c0', '#58a8e6', '#a6d8ff'];   // saturated enough for the winner's look to turn
const FLYHAIR = ['#3e140a', '#7a2e16', '#b4522a', '#e08446'];
const FLYSCARF = ['#5a0e14', '#b0242a', '#e8483c', '#ffd24a', '#fff0a0'];
function mkFlyer(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the scarf streaming back from her neck, two tails waving, stripes across them
  const wv = [0, 0.8, 0, -0.8, 0.4, -0.4][f];
  for (const [ty, len, ph] of [[11.2, 7.4, 0], [12.2, 6, 1.3]]) {
    for (let j = 0; j <= len; j += 0.5) {
      const x = 9 - j - flow * 0.3 * (j / len), y = ty + b + Math.sin(j * 0.9 + ph + wv * 2) * (0.3 + j * 0.12) + j * 0.15;
      PF.px(p, x, y, FLYSCARF[(Math.floor(j) % 3 === 2) ? 3 : 2]); PF.px(p, x, y + 0.8, FLYSCARF[1]);
    }
  }
  // the far arm behind, swinging with the step
  PF.capsule(p, 8.4, 12.2 + b, 7.6 - flow * 0.5, 16 + b, 1.2, 1.1, FLYJACK.slice(1, 4));
  PF.ellipse(p, 7.4 - flow * 0.5, 16.6 + b, 1.1, 1.1, R.skin);
  // legs in brown breeches, tall boots
  PF.capsule(p, 9.4, 18.6 + b, 9.4 - sw, 22.6, 1.3, 1.2, R.leather.slice(1, 4));
  PF.capsule(p, 11.9, 18.6 + b, 11.9 + sw, 22.6, 1.4, 1.3, R.leather.slice(1, 4));
  PF.capsule(p, 9.5 - sw, 22, 9.6 - sw, 24.2, 1.4, 1.3, R.peat);
  PF.capsule(p, 12.1 + sw, 22 - (walk && sw > 1 ? 0.5 : 0), 12.3 + sw, 24.2 - (walk && sw > 1 ? 0.5 : 0), 1.5, 1.4, R.peat);
  PF.ellipse(p, 9.9 - sw, 24.8, 2, 1.1, R.peat);
  PF.ellipse(p, 12.8 + sw, 24.8 - (walk && sw > 1 ? 0.5 : 0), 2.1, 1.2, R.peat);
  // the sky-blue jacket to the hips, a belt with a brass buckle, brass buttons down the front
  PF.poly(p, [[8.2, 10.8 + b], [13.6, 10.8 + b], [14.2, 15 + b], [14.4 + flow * 0.2, 19 + b], [7.6 - flow * 0.2, 19 + b], [7.8, 15 + b]], FLYJACK, { vShade: 0.5, bias: 0.45 });
  PF.line(p, 7.8, 16.6 + b, 14.2, 16.6 + b, R.leather[1]); PF.px(p, 11.6, 16.6 + b, R.gold[3]);
  for (const y of [12.4, 14.2]) PF.px(p, 12, y + b, R.gold[2]);
  PF.line(p, 8.6, 11.2 + b, 13.2, 11.2 + b, FLYJACK[4]);   // the light along the collar
  // head: copper hair cut short, a freckled face, a leather strap round the head and brass goggles pushed up on her brow
  PF.ellipse(p, 10.8, 6.6 + b, 4.2, 4.2, FLYHAIR, { bias: 0.5 });
  PF.poly(p, [[7, 7 + b], [6.4, 10 + b], [8.4, 9.6 + b]], FLYHAIR.slice(0, 3), { rim: false });   // the bob behind
  PF.ellipse(p, 12.4, 7.8 + b, 2.6, 2.8, R.skin, { bias: 0.45, rim: false });
  PF.line(p, 7, 4.6 + b, 14.8, 4 + b, R.leather[1]);
  PF.ellipse(p, 11.6, 3.8 + b, 1.3, 1.1, R.gold); PF.ellipse(p, 14, 3.6 + b, 1.2, 1.1, R.gold);
  PF.px(p, 13.2, 7.4 + b, ink); PF.px(p, 14.6, 8.2 + b, R.skin[2]); PF.px(p, 13.4, 9.8 + b, R.skin[1]);
  PF.px(p, 12.2, 8.8 + b, '#d87a5e'); PF.px(p, 13.6, 8.8 + b, '#d87a5e');   // freckles
  // the near arm held up forward, the reel in her hand
  const ax = walk ? -sw * 0.15 : 0, hx = 17 + ax, hy = 10.4 + b;
  PF.capsule(p, 13.6, 12 + b, hx - 0.6, hy + 0.8, 1.3, 1.1, FLYJACK.slice(1, 4));
  PF.ellipse(p, hx, hy + 0.4, 1.1, 1.1, R.skin);
  PF.ellipse(p, hx + 1.2, hy - 1.2, 1.9, 1.9, R.wood.slice(1, 5));   // the reel
  PF.ellipse(p, hx + 1.2, hy - 1.2, 1, 1, ['#c8c0b0', '#f4ecd8']);
  const q = PF.outline(p, { ink });
  PF.px(q, hx + 1.2, hy - 1.2, '#3a2414');   // its axle
  PF.px(q, 14.4, 3.2 + b, '#ffffff');   // a glint on the goggles
  return q;
}

// Порубежник: a frontier guard who keeps the line with palisades. A tall cap of madder cloth with a brown fur band, a
// full brown beard and a weathered face; a long quilted coat of madder red to the knees, stitched in rows, a wide belt
// with a hatchet at the back; dark trousers, tall boots. His near hand holds a tall sharpened stake upright before him
// (bark down the shaft, the pale cut point up top), and the far arm swings behind
const BRDCOAT = ['#3a0c10', '#6e1a1c', '#a42e2a', '#d0523c', '#ee8a62'];   // saturated enough for the winner's look to turn
const BRDFUR = ['#24140c', '#4a2c18', '#76502e', '#a07a4c'];
const BRDBEARD = ['#2e180c', '#5a341c', '#86582e', '#b0814c'];
function mkBorderer(f) {
  const p = PF.create(23, 28);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the far arm behind, swinging with the step
  PF.capsule(p, 8.6, 13 + b, 7.6 - flow * 0.5, 17 + b, 1.3, 1.1, BRDCOAT.slice(0, 3));
  PF.ellipse(p, 7.4 - flow * 0.5, 17.6 + b, 1.1, 1.1, R.skin);
  // the hatchet at the back of his belt
  PF.line(p, 7.2, 17.2 + b, 6.2, 20.6 + b, R.wood[2]);
  PF.poly(p, [[5.4, 16.4 + b], [7.4, 16.8 + b], [7, 18.4 + b], [5, 18.2 + b]], R.steel.slice(1, 4), { rim: false });
  // legs in dark trousers, tall boots
  PF.capsule(p, 9.6, 20 + b, 9.6 - sw, 23.6, 1.4, 1.3, R.pants);
  PF.capsule(p, 12.2, 20 + b, 12.2 + sw, 23.6, 1.5, 1.4, R.pants);
  PF.capsule(p, 9.7 - sw, 23, 9.8 - sw, 25.2, 1.5, 1.4, R.peat);
  PF.capsule(p, 12.4 + sw, 23 - (walk && sw > 1 ? 0.5 : 0), 12.6 + sw, 25.2 - (walk && sw > 1 ? 0.5 : 0), 1.6, 1.5, R.peat);
  PF.ellipse(p, 10.1 - sw, 25.8, 2, 1.1, R.peat);
  PF.ellipse(p, 13.1 + sw, 25.8 - (walk && sw > 1 ? 0.5 : 0), 2.1, 1.2, R.peat);
  // the long quilted coat to the knees, a standing collar, rows of stitching, the wide belt
  PF.poly(p, [[8, 11.4 + b], [14, 11.4 + b], [14.6, 16 + b], [15.2 + flow * 0.3, 21.6 + b], [7 - flow * 0.3, 21.6 + b], [7.4, 16 + b]], BRDCOAT, { vShade: 0.5, bias: 0.45 });
  PF.line(p, 12.8, 12.2 + b, 13.2, 21.2 + b, BRDCOAT[1]);   // the coat's front edge
  for (const y of [14.4, 20]) PF.line(p, 7.8, y + b, 14.6, y + b, BRDCOAT[2]);   // rows of quilting
  PF.line(p, 7.2, 17 + b, 14.8, 17 + b, R.leather[1]); PF.line(p, 7.3, 17.8 + b, 14.8, 17.8 + b, R.leather[2]);
  PF.px(p, 12.6, 17.4 + b, R.gold[2]);
  PF.line(p, 8.4, 11.4 + b, 13.6, 11.4 + b, BRDCOAT[4]);   // the collar's edge
  // the near arm forward, the stake held upright in his fist: bark down the shaft, the pale cut point on top
  const ax = walk ? -sw * 0.12 : 0, hx = 17.6 + ax, hy = 16 + b;
  const top = 1.2 + b, foot = 24.4 + b * 0.5;
  PF.capsule(p, hx + 0.6, foot, hx + 0.9, top + 3.4, 1.3, 1.2, R.wood.slice(1, 4));
  for (let y = top + 5; y < foot - 1; y += 2.6) PF.px(p, hx + 0.4, y, R.wood[1]);   // the bark's knots
  PF.poly(p, [[hx - 0.2, top + 3.6], [hx + 0.9, top - 0.6], [hx + 2, top + 3.6]], R.wood.slice(2, 5), { rim: false });   // the cut point
  PF.px(p, hx + 0.9, top + 0.2, R.wood[4]);
  PF.capsule(p, 13.8, 12.6 + b, hx - 0.6, hy + 0.4, 1.4, 1.2, BRDCOAT.slice(1, 4));
  PF.ellipse(p, hx, hy, 1.2, 1.2, R.skin.slice(1));
  // head: a weathered face, a full beard, a tall cap of madder cloth on a brown fur band
  PF.ellipse(p, 11.2, 7.8 + b, 3.6, 3.6, BRDBEARD.slice(0, 3), { bias: 0.5 });   // his hair at the back
  PF.ellipse(p, 12.9, 8 + b, 2.5, 2.6, R.skin, { bias: 0.45, rim: false });
  PF.poly(p, [[10.6, 9.6 + b], [15.4, 9.4 + b], [15.2, 11.4 + b], [13.6, 13.4 + b], [11.6, 13.2 + b], [10.6, 11.6 + b]], BRDBEARD, { bias: 0.55 });   // the beard
  PF.poly(p, [[8.2, 4.6 + b], [9.2, 0.8 + b], [12.2, 0 + b], [14.4, 2 + b], [14.4, 4.6 + b]], BRDCOAT.slice(1, 5), { bias: 0.5 });   // the cap's crown
  PF.ellipse(p, 11.4, 4.8 + b, 4.3, 1.2, BRDFUR, { bias: 0.5 });   // the fur band
  PF.px(p, 14, 7.6 + b, ink); PF.line(p, 13.4, 6.4 + b, 14.6, 6.4 + b, BRDBEARD[1]);   // eye and brow
  PF.px(p, 15.4, 8.6 + b, R.skin[2]); PF.px(p, 14, 10.4 + b, R.skin[1]);   // the nose, the mouth in the beard
  const q = PF.outline(p, { ink });
  PF.px(q, hx + 0.9, top - 0.4, '#f4e2b8');   // the fresh-cut tip
  return q;
}

// Мыловарка: a soapmaker who blows bubbles. Chestnut hair up in a bun tied with a lavender ribbon, a rosy young face;
// a lavender dress to the knee with the sleeves rolled up, a cream apron with a pocket over it, its strings bowed at the
// back; dark stockings, little brown shoes. Her near hand holds up a bubble wand (a thin stick, a brass ring on top): a
// bubble trails off it as she walks and swells on the ring as she stands
const SOAPDRESS = ['#2a1440', '#4c2870', '#7446a0', '#a072c8', '#c8a2e6'];   // saturated enough for the winner's look to turn
const SOAPHAIR = ['#2c140a', '#5a2e14', '#8a4e24', '#b87a3e'];
function soapBubble(q, x, y, r) {   // a bubble over the sprite: a pale rim with a play of colour, a white fleck
  const n = Math.max(8, Math.round(r * 6.3));
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; PF.px(q, x + Math.cos(a) * r, y + Math.sin(a) * r, i % 3 === 0 ? '#ffc0ea' : i % 3 === 1 ? '#b8fff0' : '#e8f6ff'); }
  PF.px(q, x - r * 0.4, y - r * 0.45, '#ffffff');
}
function mkSoaper(f) {
  const p = PF.create(22, 28);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the far arm behind, its sleeve rolled to the elbow
  PF.capsule(p, 8.4, 12.4 + b, 7.6 - flow * 0.3, 14.4 + b, 1.3, 1.2, SOAPDRESS.slice(1, 4));
  PF.capsule(p, 7.6 - flow * 0.3, 14.6 + b, 7.2 - flow * 0.4, 16.4 + b, 1, 1, R.skin);
  // the apron's strings bowed at her back
  PF.px(p, 7.2, 15 + b, FLOUR[2]); PF.px(p, 6.4, 14.4 + b, FLOUR[3]); PF.px(p, 6.4, 15.6 + b, FLOUR[2]);
  // legs in dark stockings, little brown shoes
  PF.capsule(p, 9.6, 19 + b, 9.6 - sw, 23.6, 1.2, 1.1, R.peat);
  PF.capsule(p, 12, 19 + b, 12 + sw, 23.6, 1.3, 1.2, R.peat);
  PF.ellipse(p, 9.8 - sw, 24.8, 2, 1.2, R.leather);
  PF.ellipse(p, 12.6 + sw, 24.8 - (walk && sw > 1 ? 0.6 : 0), 2.1, 1.3, R.leather);
  // the lavender dress to the knee, flaring as she walks, a light hem
  PF.poly(p, [[8.2, 11 + b], [13.6, 11 + b], [14.2, 15.4 + b], [15 + flow * 0.4, 20.6 + b], [7 - flow * 0.4, 20.6 + b], [7.6, 15.4 + b]], SOAPDRESS, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 7.4 - flow * 0.4, 20.4 + b, 14.6 + flow * 0.4, 20.4 + b, SOAPDRESS[4]);
  // the cream apron from the waist, a pocket, the waistband
  PF.poly(p, [[9.6, 14.6 + b], [14.2, 14.6 + b], [14.8 + flow * 0.3, 19.6 + b], [9.4 - flow * 0.2, 19.6 + b]], FLOUR.slice(0, 4), { bias: 0.5 });
  PF.line(p, 7.8, 14.6 + b, 14.2, 14.6 + b, FLOUR[3]);
  PF.line(p, 12, 16.8 + b, 13.6, 16.8 + b, FLOUR[1]); PF.px(p, 12, 17.6 + b, FLOUR[1]); PF.px(p, 13.6, 17.6 + b, FLOUR[1]);
  // head: chestnut hair up in a bun with a lavender ribbon, a young face with a rosy cheek
  PF.ellipse(p, 10.6, 6.8 + b, 4.2, 4.2, SOAPHAIR, { bias: 0.5 });
  PF.ellipse(p, 9, 2.6 + b, 2, 1.8, SOAPHAIR, { bias: 0.5 });   // the bun
  PF.line(p, 7.8, 3.8 + b, 10.2, 4 + b, SOAPDRESS[3]); PF.px(p, 7.2, 4.4 + b, SOAPDRESS[4]); PF.px(p, 6.8, 5 + b + flow * 0.3, SOAPDRESS[3]);   // the ribbon and its tail
  PF.ellipse(p, 12.4, 7.8 + b, 2.6, 2.9, R.skin, { bias: 0.45, rim: false });
  PF.poly(p, [[9.4, 4 + b], [13.8, 3.6 + b], [14.8, 5.4 + b], [11, 5.8 + b]], SOAPHAIR.slice(1, 4), { rim: false });   // the fringe swept aside
  PF.px(p, 13.4, 7.4 + b, ink); PF.px(p, 14.8, 8.2 + b, R.skin[2]); PF.px(p, 13.6, 9.8 + b, R.skin[1]); PF.px(p, 12.4, 8.8 + b, '#e8806e');
  // the near arm forward, the wand held up in her hand: a thin stick, a brass ring on top
  const ax = walk ? -sw * 0.15 : 0, hx = 16.8 + ax, hy = 12 + b, rx = hx + 2, ry = hy - 5.2;
  PF.capsule(p, 13.6, 12.2 + b, hx - 0.4, hy + 0.4, 1.3, 1.1, SOAPDRESS.slice(1, 4));
  PF.line(p, hx + 0.2, hy + 1.4, rx - 0.3, ry + 1.4, R.wood[2]);
  PF.ellipse(p, rx, ry, 1.6, 1.6, R.gold.slice(1, 4));
  PF.ellipse(p, hx, hy, 1.1, 1.1, R.skin.slice(1));
  const q = PF.outline(p, { ink });
  PF.px(q, rx, ry, '#d8f0ff');   // the soap film in the ring
  if (walk) soapBubble(q, rx + 0.4 - f * 0.5, ry - 3.4 - (f % 2) * 0.5, f % 2 ? 1.2 : 1.5);   // one floating off the ring
  else soapBubble(q, rx, ry - (f === 5 ? 3.3 : 2.7), f === 5 ? 1.8 : 1.2);   // one swelling on the ring
  return q;
}

// Табунщик: a horse-herder of the steppe. A wide-brimmed felt hat with a red band, a weathered face with a drooping black
// moustache; a short teal kaftan with a red sash, wide dark trousers in tall boots; a coil of rope over his far shoulder.
// His near hand is up: walking, the open loop of his rope goes round over his hat; standing, it hangs at his side
const KAFTAN = ['#0c2228', '#164048', '#22646a', '#3a8c8a', '#6ab8a8'];
const HFELT = ['#1c120c', '#3a2618', '#5c3e26', '#7e5a3a'];
const HEMP = ['#3a2412', '#7a5a32', '#b8925a', '#dcbc84'];
function herderLoop(q, cx, cy, rx, ry, ph) {   // the open loop of rope over the sprite: a thin ring, its near half lighter
  const n = Math.max(12, Math.round((rx + ry) * 4));
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + ph, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    PF.px(q, x, y, Math.sin(a) > 0 ? HEMP[3] : HEMP[2]);
  }
}
function mkHerder(f) {
  const p = PF.create(22, 28);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the far arm low behind, a coil of rope hung from that shoulder
  PF.capsule(p, 8.4, 12.4 + b, 7.4 - flow * 0.3, 16.2 + b, 1.3, 1.2, KAFTAN.slice(0, 3));
  PF.ellipse(p, 7.2 - flow * 0.3, 16.8 + b, 1.1, 1.1, R.skin.slice(0, 3));
  // legs in wide dark trousers, tall boots
  PF.capsule(p, 9.6, 18.6 + b, 9.6 - sw, 22.4, 1.5, 1.3, R.pants);
  PF.capsule(p, 12, 18.6 + b, 12 + sw, 22.4, 1.6, 1.4, R.pants);
  PF.capsule(p, 9.6 - sw, 21.6, 9.8 - sw, 24.4, 1.4, 1.3, R.leather);
  PF.capsule(p, 12 + sw, 21.6 - (walk && sw > 1 ? 0.6 : 0), 12.4 + sw, 24.4 - (walk && sw > 1 ? 0.6 : 0), 1.5, 1.4, R.leather);
  PF.ellipse(p, 10.2 - sw, 25, 2.1, 1.1, R.leather.slice(0, 3));
  PF.ellipse(p, 12.9 + sw, 25 - (walk && sw > 1 ? 0.6 : 0), 2.2, 1.2, R.leather.slice(0, 3));
  // the short teal kaftan to mid-thigh, its skirt parting as he walks, a light edge down the front
  PF.poly(p, [[8, 10.8 + b], [13.8, 10.8 + b], [14.4, 15.2 + b], [15 + flow * 0.4, 19.6 + b], [7 - flow * 0.4, 19.6 + b], [7.6, 15.2 + b]], KAFTAN, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 12.6, 11.4 + b, 13.4 + flow * 0.2, 19.2 + b, KAFTAN[4]);
  // the red sash, its end hanging at the hip
  PF.line(p, 7.6, 15 + b, 14.4, 15 + b, R.red[2]); PF.line(p, 7.6, 15.8 + b, 14.4, 15.8 + b, R.red[1]);
  PF.px(p, 8, 16.8 + b + flow * 0.2, R.red[2]); PF.px(p, 7.8, 17.6 + b + flow * 0.3, R.red[3]);
  // the coil of rope across his chest from the far shoulder
  PF.line(p, 8.6, 11 + b, 12.6, 14.6 + b, HEMP[1]); PF.line(p, 8.6, 11.8 + b, 12.2, 15 + b, HEMP[2]);
  PF.ellipse(p, 8, 12.8 + b, 1.6, 2, HEMP.slice(0, 3), { rim: false });
  // head: a weathered face, a drooping black moustache, the felt hat with a wide brim and a red band
  PF.ellipse(p, 9.8, 7.4 + b, 1.8, 2.4, HFELT, { bias: 0.5 });   // dark hair at the back under the hat
  PF.ellipse(p, 12.2, 7.8 + b, 2.7, 2.9, R.skin, { bias: 0.4 });
  PF.px(p, 13.2, 7.2 + b, ink);
  PF.line(p, 12.6, 9 + b, 14.6, 9 + b, '#1a1410'); PF.px(p, 14.6, 9.8 + b, '#1a1410'); PF.px(p, 12.4, 9.8 + b, '#1a1410');   // the moustache
  PF.px(p, 14.6, 8.2 + b, R.skin[2]);
  PF.poly(p, [[8.6, 5 + b], [9.4, 1.6 + b], [13.4, 1.4 + b], [14, 5 + b]], HFELT, { bias: 0.5 });   // the crown
  PF.line(p, 8.8, 4.2 + b, 13.8, 4.2 + b, R.red[2]);   // its band
  PF.poly(p, [[5.6, 5.2 + b], [16.6, 4.8 + b], [16.8, 6 + b], [5.8, 6.4 + b]], HFELT, { bias: 0.5 });   // the wide brim
  // the near arm up, the rope from his fist
  const hx = 15.6 + (walk ? -sw * 0.15 : 0.6), hy = walk ? 9.2 + b : 14 + b;
  PF.capsule(p, 13.6, 12 + b, hx - 0.4, hy + 0.6, 1.3, 1.1, KAFTAN.slice(1, 4));
  PF.ellipse(p, hx, hy, 1.1, 1.1, R.skin.slice(1));
  const q = PF.outline(p, { ink });
  if (walk) {   // the loop goes round over his hat
    PF.line(q, hx + 0.4, hy - 1, hx + 1.6, hy - 5, HEMP[2]);
    herderLoop(q, 17.8, 2.4 + b * 0.5, 3.3, 1.4, f * Math.PI / 2);
  } else {   // it hangs at his side
    PF.line(q, hx + 0.6, hy + 1, hx + 1.4, hy + 6, HEMP[2]);
    herderLoop(q, hx + 1.6, hy + 8.4 + (f === 5 ? 0.4 : 0), 1.8, 2.4, 0);
  }
  return q;
}

// Княжна: a princess in exile who wears a crown of cut crystals over her head (Гранёный венец floats there). Long ash-gold
// hair loose down her back, a thin gold circlet with one red stone on her brow; a wine-red gown to the ground with a gold
// girdle and hem, a short ermine mantle on her shoulders. Her near hand is held out palm up, a little crystal turning
// over it (blue, green, red)
const WINE = ['#22060e', '#480c1c', '#74162c', '#a42a40', '#d05a64'];
const ASHGOLD = ['#4a3a22', '#8a744a', '#c8b47c', '#efe2b0'];
const ERMINE = ['#8f95b8', '#dfe3f5', '#ffffff'];
function mkPrincess(f) {
  const p = PF.create(22, 28);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the long hair down her back, swaying as she walks
  PF.poly(p, [[8, 5 + b], [11, 4 + b], [10.8, 12 + b], [8.6 - flow * 0.6, 17 + b], [6.4 - flow * 0.8, 16.2 + b], [6.8, 9 + b]], ASHGOLD, { bias: 0.4 });
  // the far arm behind in a long sleeve
  PF.capsule(p, 8.6, 12.4 + b, 7.8 - flow * 0.3, 16.2 + b, 1.3, 1.2, WINE.slice(1, 4));
  PF.ellipse(p, 7.6 - flow * 0.3, 16.8 + b, 1, 1, R.skin.slice(0, 3));
  // little gold slippers peeping from under the hem
  PF.ellipse(p, 9.8 - sw, 25.2, 1.8, 1, R.gold.slice(0, 3));
  PF.ellipse(p, 12.6 + sw, 25.2 - (walk && sw > 1 ? 0.5 : 0), 1.9, 1.1, R.gold.slice(0, 3));
  // the gown to the ground, its skirt swinging, folds down it and a gold hem
  PF.poly(p, [[8.4, 11 + b], [13.6, 11 + b], [14.2, 15 + b], [15.6 + flow * 0.5, 24.6], [6.4 - flow * 0.5, 24.6], [7.6, 15 + b]], WINE, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 10.2, 16.4 + b, 9.8 - sw * 0.3, 23.4, WINE[1]); PF.line(p, 12.8, 16.4 + b, 13.2 + sw * 0.3, 23.4, WINE[3]);
  PF.line(p, 6.8 - flow * 0.5, 24.2, 15.2 + flow * 0.5, 24.2, R.gold[2]);
  // the gold girdle, its end hanging in front
  PF.line(p, 7.8, 14.6 + b, 14.2, 14.6 + b, R.gold[2]); PF.px(p, 11.6, 15.6 + b, R.gold[3]); PF.px(p, 11.8 + flow * 0.2, 16.6 + b, R.gold[2]);
  // the ermine mantle on her shoulders: white, with little black tails
  PF.poly(p, [[7.6, 10.4 + b], [14.4, 10.4 + b], [15, 12.8 + b], [7, 12.8 + b]], ERMINE, { bias: 0.5 });
  PF.px(p, 8.6, 12 + b, '#14101a'); PF.px(p, 11, 11.6 + b, '#14101a'); PF.px(p, 13.6, 12 + b, '#14101a');
  // head: a pale young face framed by her hair, the circlet with its red stone
  PF.ellipse(p, 12.2, 7.6 + b, 2.6, 2.9, R.skin, { bias: 0.45, rim: false });
  PF.poly(p, [[8.2, 4.8 + b], [10.6, 3.4 + b], [14, 3.6 + b], [14.8, 5.4 + b], [11.4, 5.4 + b], [10.6, 9 + b], [8.6, 9.2 + b]], ASHGOLD.slice(1), { rim: false });
  PF.line(p, 9.4, 4.4 + b, 14.6, 4.6 + b, R.gold[2]); PF.px(p, 13.2, 4.4 + b, R.red[3]);
  PF.px(p, 13.4, 7.2 + b, ink); PF.px(p, 14.6, 8.2 + b, R.skin[2]); PF.px(p, 12.4, 8.6 + b, '#e8806e'); PF.px(p, 13.6, 9.8 + b, R.red[2]);
  // the near arm held out, palm up
  const hx = 17.4 + (walk ? -sw * 0.15 : 0), hy = 14 + b;
  PF.capsule(p, 13.6, 12 + b, hx - 0.4, hy, 1.3, 1.1, WINE.slice(1, 4));
  PF.ellipse(p, hx, hy, 1.1, 0.9, R.skin.slice(1));
  const q = PF.outline(p, { ink });
  // the little crystal turning over her palm
  const T = [R.blue, R.green, R.red][f % 3], gy = hy - 3 - (f % 2) * 0.5;
  PF.px(q, hx, gy - 1, T[3]); PF.px(q, hx - 1, gy, T[2]); PF.px(q, hx, gy, T[4]); PF.px(q, hx + 1, gy, T[1]); PF.px(q, hx, gy + 1, T[1]);
  return q;
}

// Дударь: a lanky young piper from the reed beds. Shaggy tow hair with a wreath of yellow marsh marigolds, a reed-green
// sleeveless coat open over a long linen shirt, a bast belt with a fox tail hanging at the hip, linen leg wraps crossed
// with cord and bast shoes. Both hands hold a long wooden pipe at his lips, pointing down ahead, and green notes rise off it
const REEDCOAT = ['#14240e', '#25401a', '#3a6028', '#56843a', '#82ac58'];
const TOWHAIR = ['#4a3a1c', '#86703c', '#c0a468', '#e8d49a'];
const FOXRUFF = ['#5a2408', '#a8480e', '#e07020', '#ff9a3a'];
const PIPER_NOTES = [[18.6, 5.4], [19.6, 3.6], [18.8, 1.8], [19.8, 4.4], [19, 4.8], [19.8, 3]];
function mkPiper(f) {
  const p = PF.create(22, 28);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the far arm behind, bent up to the pipe
  PF.capsule(p, 8.8, 12.2 + b, 11.6, 14.4 + b, 1.2, 1.1, LINEN.slice(0, 3));
  // legs in linen wraps crossed with cord, bast shoes
  const legs = [[9.6, 9.6 - sw, 23.2], [12, 12 + sw, 23.2 - (walk && sw > 1 ? 0.6 : 0)]];
  PF.capsule(p, 9.6, 18.6 + b, legs[0][1], legs[0][2], 1.3, 1.2, LINEN.slice(0, 4));
  PF.capsule(p, 12, 18.6 + b, legs[1][1], legs[1][2], 1.4, 1.3, LINEN.slice(0, 4));
  for (const [x0, x1, y1] of legs) for (const t of [0.35, 0.7]) PF.px(p, x0 + (x1 - x0) * t, 18.6 + b + (y1 - 18.6 - b) * t, R.wood[1]);
  PF.ellipse(p, 10.2 - sw, 24.8, 2, 1.1, TOWHAIR.slice(0, 3));
  PF.ellipse(p, 12.8 + sw, 24.8 - (walk && sw > 1 ? 0.6 : 0), 2.1, 1.2, TOWHAIR.slice(0, 3));
  // the long linen shirt to the knee, seen down the front where the coat hangs open
  PF.poly(p, [[8, 11 + b], [13.8, 11 + b], [14.4, 16 + b], [15 + flow * 0.4, 20.4 + b], [7 - flow * 0.4, 20.4 + b], [7.6, 16 + b]], LINEN.slice(0, 4), { vShade: 0.5, bias: 0.45 });
  // the reed-green sleeveless coat over it, its skirt swinging
  PF.poly(p, [[7.8, 10.6 + b], [12.6, 10.6 + b], [12.2, 15 + b], [13 + flow * 0.3, 19.8 + b], [6.6 - flow * 0.5, 19.8 + b], [7.2, 15 + b]], REEDCOAT, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 12.4, 11 + b, 12.8 + flow * 0.2, 19.4 + b, REEDCOAT[4]);
  // the bast belt, a fox tail hanging from it at the hip
  PF.line(p, 7.2, 15.2 + b, 14.4, 15.2 + b, TOWHAIR[1]);
  PF.capsule(p, 7.6, 15.8 + b, 6.6 - flow * 0.6, 19.4 + b, 1.2, 0.8, FOXRUFF);
  PF.px(p, 6.4 - flow * 0.6, 20.2 + b, '#f0eef6');
  // head: shaggy tow hair, a young face, the wreath of marigolds
  PF.ellipse(p, 10.4, 6.8 + b, 3.4, 3.6, TOWHAIR, { bias: 0.5 });
  PF.ellipse(p, 12.4, 7.9 + b, 2.5, 2.8, R.skin, { bias: 0.4, rim: false });
  PF.poly(p, [[9.6, 4.4 + b], [14.2, 4.2 + b], [14.6, 5.8 + b], [12.8, 5.4 + b], [11.2, 6.4 + b], [9.4, 7.4 + b]], TOWHAIR.slice(1), { rim: false });   // the fringe
  PF.px(p, 13.4, 7.2 + b, ink); PF.px(p, 14.4, 8.6 + b, R.skin[3]);   // an eye, the cheek puffed out
  for (const [x, y, c] of [[8.2, 4.8, R.green[2]], [9.2, 3.8, R.gold[3]], [10.6, 3.2, R.green[2]], [12, 3.2, R.gold[3]], [13.4, 3.6, R.green[2]], [14.4, 4.2, R.gold[3]]]) PF.px(p, x, y + b, c);
  // the long pipe from his lips down ahead, two finger holes
  PF.line(p, 14.6, 9.2 + b, 19.8, 12.6 + b, R.wood[3]); PF.line(p, 14.6, 10 + b, 19.4, 13.2 + b, R.wood[2]);
  PF.px(p, 16.6, 10.4 + b, R.wood[0]); PF.px(p, 18.2, 11.4 + b, R.wood[0]);
  // the near arm up to the pipe, both hands on it
  PF.capsule(p, 13.6, 12.2 + b, 17.2, 12.4 + b, 1.2, 1.1, LINEN.slice(1, 4));
  PF.ellipse(p, 17.4, 11.8 + b, 1, 0.9, R.skin.slice(1));
  PF.ellipse(p, 15.4, 10.8 + b, 0.9, 0.8, R.skin.slice(1));
  const q = PF.outline(p, { ink });
  // a note rising off the pipe, a little higher each frame
  const [nx, ny] = PIPER_NOTES[f % 6];
  for (const [i, j] of [[1, 0], [1, 1], [1, 2], [0, 2], [0, 3], [1, 3]]) PF.px(q, nx + i, ny + j + b * 0.5, '#9cf7b4');
  PF.px(q, nx + 2, ny + 0.4 + b * 0.5, '#0c2014'); PF.px(q, nx - 1, ny + 3.4 + b * 0.5, '#0c2014');
  return q;
}

// Дед Ковыль: an old man of the dry steppe. A wide straw hat with a plume of feather grass in its band, a long white beard
// blowing to one side as he walks, a dusty caftan to the shin with a red sash, soft boots; his near hand on a tall staff,
// the far hand behind him, and a small dry bush rolling at his heels
const KOVYLHAIR = ['#7c7a72', '#b8b6aa', '#e2e0d6', '#ffffff'];
const KCAFTAN = ['#2a2018', '#56422c', '#826848', '#ac8e62', '#d2b684'];
function mkKovyl(f) {
  const p = PF.create(22, 28);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the far arm low behind
  PF.capsule(p, 8.6, 12.2 + b, 7.4 - flow * 0.3, 16.2 + b, 1.2, 1.1, KCAFTAN.slice(0, 3));
  PF.ellipse(p, 7.2 - flow * 0.3, 16.8 + b, 1, 1, R.skin);
  // legs in dark trousers, soft boots
  PF.capsule(p, 9.4, 19.6 + b, 9.4 - sw, 23.3, 1.2, 1.1, R.peat);
  PF.capsule(p, 11.8, 19.6 + b, 11.8 + sw, 23.3, 1.3, 1.2, R.peat);
  PF.ellipse(p, 9.6 - sw, 24.6, 2, 1.2, R.leather);
  PF.ellipse(p, 12.4 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.1, 1.3, R.leather);
  // the long dusty caftan to the shin, flaring as he walks, a red sash with its ends hanging
  PF.poly(p, [[7.8, 10.8 + b], [13.4, 10.8 + b], [14 + flow * 0.2, 16 + b], [14.8 + flow * 0.5, 21.6 + b], [6.6 - flow * 0.5, 21.6 + b], [7.2, 16 + b]], KCAFTAN, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 10.8, 11 + b, 11.2 + flow * 0.2, 21.2 + b, KCAFTAN[0]);
  PF.line(p, 7.2, 15.4 + b, 14.2, 15.4 + b, R.red[2]); PF.line(p, 7.4, 16.2 + b, 14, 16.2 + b, R.red[1]);
  PF.line(p, 8, 16.6 + b, 7.2 - flow * 0.6, 19.4 + b, R.red[2]);
  // head: a weathered face under the hat, white brows, the long beard over his chest blowing back
  PF.ellipse(p, 11.6, 7.8 + b, 2.6, 2.8, R.skin, { bias: 0.4, rim: false });
  PF.poly(p, [[9.6, 8.4 + b], [14, 8.4 + b], [13.6, 11.4 + b], [12 - flow * 0.4, 14.4 + b], [10.4 - flow * 0.8, 13 + b]], KOVYLHAIR, { bias: 0.55, rim: false });
  PF.px(p, 12.6, 7.4 + b, ink); PF.line(p, 12, 6.6 + b, 13.4, 6.6 + b, KOVYLHAIR[3]); PF.px(p, 13.8, 8.4 + b, R.skin[3]);
  // the wide straw hat, a plume of feather grass in its band
  PF.ellipse(p, 11.2, 5.4 + b, 5.6, 1.3, STRAW, { bias: 0.5 });
  PF.ellipse(p, 11.2, 4 + b, 2.8, 1.9, STRAW, { bias: 0.45 });
  PF.line(p, 8.6, 4.8 + b, 13.8, 4.8 + b, STRAW[0]);
  PF.line(p, 9.2, 4.4 + b, 6.4 - flow * 0.6, 1.2 + b, KOVYLHAIR[2]); PF.line(p, 9.6, 4.2 + b, 7.6 - flow * 0.4, 0.6 + b, KOVYLHAIR[3]);
  // the tall staff in his near hand
  PF.line(p, 16.4, 2.4 + b * 0.5, 16.8, 25.6, R.wood[2]); PF.line(p, 17.2, 2.6 + b * 0.5, 17.6, 25.4, R.wood[1]);
  PF.capsule(p, 13, 11.6 + b, 16, 13.2 + b, 1.2, 1.1, KCAFTAN.slice(1, 4));
  PF.ellipse(p, 16.6, 13 + b, 1.1, 1, R.skin.slice(1));
  // a little dry bush rolling at his heels: a ring of twigs round a dark heart, turning frame by frame
  const bx = walk ? 4.2 - (f % 2) * 0.4 : 4, by = 24.2 - (walk && f % 2 ? 0.6 : 0);
  PF.ellipse(p, bx, by, 2.4, 2.2, TUMBLE_C.slice(0, 4), { bias: 0.35 });
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + f * 0.7; PF.line(p, bx, by, bx + Math.cos(a) * 2.2, by + Math.sin(a) * 2, i % 2 ? TUMBLE_C[0] : TUMBLE_C[3]); }
  PF.px(p, bx, by, TUMBLE_C[0]);
  return PF.outline(p, { ink });
}

// Рудознатец: an ore-seeker in a slate-grey shirt and a leather apron, a round felt cap with a turned-up brim, a short
// square rusty beard; a bulging hemp sack of ore on his back (bits of gold and blue stone at its mouth), a small auger's
// T-handle at his belt; the near hand holds a forked hazel rod out ahead, its tip dipping as he walks and twitching down
// when he stands, as if it smells ore
const RUDOBEARD = ['#3e160c', '#6e2c14', '#a04a22', '#cc7038'];
const RUDOSHIRT = ['#1e2430', '#3a4456', '#5c687e', '#8492a8'];
const RUDOCAP = ['#1a120c', '#382618', '#5a3e26', '#7e5a38'];
const RUDOSACK = ['#3a2c14', '#66502a', '#927644', '#bea068', '#e2cc96'];
function mkProspector(f) {
  const p = PF.create(22, 28);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the sack of ore on his back, a rope over the shoulder, bits of ore at its mouth
  PF.ellipse(p, 6.2, 13.4 + b, 3.6, 4.4, RUDOSACK, { bias: 0.4 });
  PF.line(p, 4.4, 9.6 + b, 8, 9.2 + b, RUDOSACK[0]);
  PF.px(p, 5, 9 + b, R.gold[2]); PF.px(p, 6.4, 8.6 + b, R.blue[3]); PF.px(p, 7.4, 9 + b, R.stone[3]);
  PF.line(p, 8.4, 10.6 + b, 10.6, 14.4 + b, RUDOSACK[1]);
  // the far arm low behind
  PF.capsule(p, 8.8, 12.2 + b, 8 - flow * 0.3, 16 + b, 1.2, 1.1, RUDOSHIRT.slice(0, 3));
  PF.ellipse(p, 7.8 - flow * 0.3, 16.6 + b, 1, 1, R.skin);
  // legs in dark trousers, heavy boots
  PF.capsule(p, 9.6, 19.4 + b, 9.6 - sw, 23.3, 1.3, 1.2, R.pants);
  PF.capsule(p, 12, 19.4 + b, 12 + sw, 23.3, 1.4, 1.3, R.pants);
  PF.ellipse(p, 9.8 - sw, 24.6, 2.2, 1.3, R.leather);
  PF.ellipse(p, 12.6 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.3, 1.4, R.leather);
  // a stocky body: the slate shirt, the leather apron over it to the knee, a belt with the auger's T-handle
  PF.poly(p, [[8.4, 10.6 + b], [14, 10.6 + b], [14.8, 15.6 + b], [14.6, 19.8 + b], [8, 19.8 + b], [7.8, 15.6 + b]], RUDOSHIRT, { vShade: 0.5, bias: 0.4 });
  PF.poly(p, [[10, 13 + b], [14.6, 13 + b], [15 + flow * 0.4, 20.8 + b], [9.6 - flow * 0.2, 20.8 + b]], R.leather, { vShade: 0.4, bias: 0.45 });
  PF.line(p, 7.8, 15.6 + b, 14.8, 15.6 + b, R.leather[0]);
  PF.line(p, 9, 14.4 + b, 9, 17.6 + b, R.steel[2]); PF.line(p, 8, 14.4 + b, 10, 14.4 + b, R.wood[3]); PF.px(p, 9, 18.2 + b, R.steel[3]);
  // head: the face, a short square rusty beard, the felt cap with its brim turned up
  PF.ellipse(p, 12, 7.8 + b, 2.6, 2.7, R.skin, { bias: 0.4, rim: false });
  PF.poly(p, [[10, 8.6 + b], [14.4, 8.6 + b], [14.4, 11 + b], [13.4, 12 + b], [10.6, 12 + b], [10 - flow * 0.2, 10.6 + b]], RUDOBEARD, { bias: 0.55, rim: false });
  PF.px(p, 13, 7.4 + b, ink); PF.line(p, 12.4, 6.6 + b, 13.8, 6.6 + b, RUDOBEARD[1]); PF.px(p, 14.4, 8.2 + b, R.skin[3]);
  PF.ellipse(p, 11.6, 4.6 + b, 3.4, 2.2, RUDOCAP, { bias: 0.45 });
  PF.line(p, 8.4, 5.8 + b, 14.8, 5.8 + b, RUDOCAP[3]); PF.line(p, 8.6, 6.4 + b, 14.6, 6.4 + b, RUDOCAP[1]);
  // the near arm forward, the forked hazel rod held out ahead: two prongs into the fist, the tip dipping
  const dip = walk ? (f % 2 ? 0.8 : 0) : (f === 5 ? 2.2 : 1);
  PF.capsule(p, 13.2, 11.6 + b, 16, 13.4 + b, 1.2, 1.1, RUDOSHIRT.slice(1, 4));
  PF.line(p, 16.2, 12.6 + b, 19.4, 15.2 + dip + b, R.wood[3]);
  PF.line(p, 16.4, 15 + b, 19.4, 15.6 + dip + b, R.wood[2]);
  PF.line(p, 19.4, 15.4 + dip + b, 20.8, 17.4 + dip * 1.3 + b, R.wood[3]);
  PF.px(p, 21, 18 + dip * 1.3 + b, R.green[2]);
  PF.ellipse(p, 16.4, 13.8 + b, 1.1, 1, R.skin.slice(1));
  return PF.outline(p, { ink });
}

// Пастушка: a highland shepherd girl in a russet dress and a fleecy sheepskin vest, a green kerchief with little yellow
// flowers over her hair, a long dark braid down her back, a horn at her belt; the near hand whirls a sling over her head,
// and the pouch goes once round as she takes a step and back and forth when she stands
const RUSSET = ['#2e100c', '#5c2416', '#8e3e20', '#bc6430', '#e0925a'];
const FLEECE = ['#5c503e', '#a49678', '#d8ccb0', '#f4ecd8', '#ffffff'];
const BRAID = ['#1e0e08', '#3e2212', '#62381c', '#8a5430'];
function mkShepherd(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the long braid behind, swinging as she walks, a green ribbon at its end
  PF.capsule(p, 8.2, 7 + b, 6.2 - flow * 0.6, 15.4 + b, 1.3, 1, BRAID);
  PF.px(p, 6 - flow * 0.6, 16.4 + b, R.green[2]); PF.px(p, 5.4 - flow * 0.6, 16.8 + b, R.green[3]);
  // the far arm low behind
  PF.capsule(p, 8.4, 12.4 + b, 7.4 - flow * 0.3, 16 + b, 1.2, 1.1, RUSSET.slice(1, 4));
  PF.ellipse(p, 7.2 - flow * 0.3, 16.6 + b, 1.1, 1.1, R.skin);
  // legs in dark stockings, short boots
  PF.capsule(p, 9.4, 19 + b, 9.4 - sw, 23.3, 1.2, 1.1, R.peat);
  PF.capsule(p, 11.8, 19 + b, 11.8 + sw, 23.3, 1.3, 1.2, R.peat);
  PF.ellipse(p, 9.6 - sw, 24.6, 2, 1.2, R.leather);
  PF.ellipse(p, 12.4 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.1, 1.3, R.leather);
  // the russet dress to the knee, flaring as she walks, a light hem
  PF.poly(p, [[8.2, 11 + b], [13.6, 11 + b], [14.2, 16 + b], [15 + flow * 0.4, 20.4 + b], [7 - flow * 0.4, 20.4 + b], [7.6, 16 + b]], RUSSET, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 7.4 - flow * 0.4, 20.2 + b, 14.6 + flow * 0.4, 20.2 + b, RUSSET[4]);
  // the fleecy vest over it: cream wool, curls at its edge, open down the front
  PF.poly(p, [[8, 10.6 + b], [13.8, 10.6 + b], [14.2, 15.6 + b], [7.6, 15.6 + b]], FLEECE.slice(0, 4), { bias: 0.5 });
  for (const [x, y] of [[8, 15.8], [9.6, 16.2], [11.2, 15.8], [12.8, 16.2], [14, 15.6], [7.8, 13], [14.2, 12.6]]) PF.px(p, x, y + b, FLEECE[3]);
  PF.line(p, 11.2, 11.2 + b, 11.2, 15.2 + b, FLEECE[1]);
  PF.capsule(p, 13.8, 15.4 + b, 14.8, 17.8 + b, 0.9, 0.5, R.bone);   // a horn at the belt
  // head: dark hair under a green kerchief knotted at the nape, a young face with a rosy cheek
  PF.ellipse(p, 10.6, 6.8 + b, 4.2, 4.3, BRAID, { bias: 0.5 });
  PF.ellipse(p, 12.2, 7.8 + b, 2.6, 2.9, R.skin, { bias: 0.45, rim: false });
  PF.poly(p, [[6.6, 6.6 + b], [8.6, 2.6 + b], [12.6, 2 + b], [14.8, 4.4 + b], [14.6, 5.4 + b], [7.6, 7.2 + b]], R.green.slice(0, 4), { bias: 0.5 });
  PF.poly(p, [[6.8, 6.4 + b], [4.6, 8.6 + b + flow * 0.3], [7, 8 + b]], R.green.slice(0, 3), { rim: false });   // the knot's tails
  for (const [x, y] of [[9.4, 3.8], [12, 3.2], [10.8, 5.2], [13.6, 4.6]]) PF.px(p, x, y + b, '#ffe48a');
  PF.px(p, 13.2, 7.4 + b, ink); PF.px(p, 14.6, 8.2 + b, R.skin[2]); PF.px(p, 13.4, 9.8 + b, R.skin[1]); PF.px(p, 12.4, 8.8 + b, '#e8806e');
  // the near arm up, whirling the sling over her head
  const ax = walk ? -sw * 0.2 : 0, hx = 16.6 + ax, hy = 6.6 + b;
  PF.capsule(p, 13.6, 12.2 + b, hx, hy + 1.4, 1.4, 1.2, RUSSET.slice(1, 4));
  PF.ellipse(p, hx, hy, 1.2, 1.2, R.skin);
  const a = walk ? f / 4 * Math.PI * 2 : (f === 4 ? -0.6 : Math.PI + 0.6), sx = hx + Math.cos(a) * 3, sy = hy - 3.4 + Math.sin(a) * 1.4;
  PF.line(p, hx, hy - 1, sx, sy, R.leather[3]);
  PF.ellipse(p, sx, sy, 1.3, 1.1, R.leather);
  PF.px(p, sx, sy - 0.6, R.stone[3]);
  return PF.outline(p);
}

// Мельник: a stocky miller in a soft brown cap white with flour, a bushy moustache, a brown waistcoat over a cream
// shirt with rolled sleeves and a flour-dusted apron; the near hand holds a tall staff with a little windmill on top, its
// four vanes (two red, two cream) spinning fast as he walks and slowly as he stands
const FLOUR = ['#6e6858', '#b4ac96', '#ddd6c0', '#f6f2e4', '#ffffff'];
function mkMiller(f) {
  const p = PF.create(21, 27);
  const { walk, sw, b, flow } = heroGait(f), ink = '#0c0a12';
  // the far arm behind, a rolled cream sleeve
  PF.capsule(p, 8.4, 12 + b, 7.2 - flow * 0.3, 15.8 + b, 1.4, 1.2, FLOUR.slice(1, 4));
  PF.ellipse(p, 7 - flow * 0.3, 16.4 + b, 1.2, 1.2, R.skin);
  // legs in dark trousers, heavy boots
  PF.capsule(p, 9.4, 19 + b, 9.4 - sw, 23.3, 1.4, 1.3, R.pants);
  PF.capsule(p, 12, 19 + b, 12 + sw, 23.3, 1.5, 1.4, R.pants);
  PF.ellipse(p, 9.6 - sw, 24.6, 2.2, 1.3, R.leather);
  PF.ellipse(p, 12.6 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.3, 1.4, R.leather);
  // a stout body: a brown waistcoat over the cream shirt, an apron in front dusted with flour
  PF.poly(p, [[7.4, 10.6 + b], [14, 10.6 + b], [15, 15 + b], [14.6, 19.6 + b], [7, 19.6 + b], [6.8, 15 + b]], R.ochre.slice(0, 4), { bias: 0.4 });
  PF.line(p, 10.6, 11 + b, 10.6, 13 + b, FLOUR[2]);   // the shirt at the open collar
  PF.poly(p, [[10.4, 13.4 + b], [14.6, 13.4 + b], [15 + flow * 0.3, 20.6 + b], [10 - flow * 0.3, 20.6 + b]], FLOUR.slice(0, 4), { vShade: 0.4, bias: 0.5 });
  PF.line(p, 7, 14.4 + b, 10.4, 14.4 + b, FLOUR[1]);   // the apron string round the waist
  for (const [x, y] of [[11.6, 17], [13.6, 15.4], [12.4, 19.4], [8.4, 12.6], [9, 17.6]]) PF.px(p, x, y + b, FLOUR[4]);
  // head: a round face, rosy cheek, a bushy dark moustache, under a soft brown cap white with flour
  PF.ellipse(p, 12.2, 8 + b, 3.3, 3.2, R.skin, { bias: 0.45 });
  PF.ellipse(p, 10.6, 5.2 + b, 4.4, 2.3, R.ochre.slice(1), { bias: 0.55 });
  PF.ellipse(p, 7.4, 6 + b + flow * 0.2, 1.9, 1.4, R.ochre.slice(1, 4), { bias: 0.5 });   // the cap's droop
  PF.line(p, 8.4, 6.8 + b, 15, 6.6 + b, R.ochre[1]);   // its band
  for (const [x, y] of [[9, 4.2], [11.6, 3.6], [13.2, 4.6], [7, 5.6]]) PF.px(p, x, y + b, FLOUR[4]);
  PF.px(p, 13.6, 7.8 + b, ink); PF.px(p, 12.2, 9 + b, '#e8806e');
  PF.px(p, 15.2, 8.6 + b, R.skin[2]);   // nose
  PF.line(p, 12.6, 10 + b, 15.4, 9.8 + b, R.leather[1]); PF.line(p, 12.4, 10.6 + b, 14.2, 10.6 + b, R.leather[1]); PF.px(p, 15.6, 10.4 + b, R.leather[1]);   // moustache
  // the tall staff in the near hand, the windmill on top
  const sx = 17.4, top = 4.6 + b * 0.5;
  PF.line(p, sx, top + 1, sx, 24, R.wood[2]); PF.line(p, sx + 1, top + 2, sx + 1, 24, R.wood[1]);
  PF.capsule(p, 13.6, 12.2 + b, 16.4, 13.6 + b, 1.4, 1.2, FLOUR.slice(1, 4));
  PF.ellipse(p, 16.9, 13.6 + b, 1.3, 1.3, R.skin);
  const rot = walk ? f * Math.PI / 4 : (f - 4) * Math.PI / 8;
  for (let k = 0; k < 4; k++) {
    const a = rot + k * Math.PI / 2, c = k % 2 ? FLOUR[3] : R.red[2];
    const x1 = sx + Math.cos(a) * 3, y1 = top + Math.sin(a) * 2.8, x2 = sx + Math.cos(a + 0.5) * 2.6, y2 = top + Math.sin(a + 0.5) * 2.4;
    PF.line(p, sx, top, x1, y1, c); PF.line(p, sx, top, x2, y2, c); PF.px(p, x1, y1, c);
  }
  PF.px(p, sx, top, R.gold[3]);   // its pin
  return PF.outline(p);
}

// Хозяйка стаи: a grey wolf pelt worn as a hood (ears up, snout over the brow), the pelt as a cloak with its tail,
// an auburn braid, a fang necklace, a little spirit flame over the open palm
function mkTamer(f) {
  const p = PF.create(20, 27);
  const { walk, sw, b, flow } = heroGait(f);
  const pelt = R.wolf, hair = R.rust, fl = f % 2;
  // pelt cloak streaming behind, the bushy tail at its hem
  PF.poly(p, [[7, 8 + b], [10, 9 + b], [8.6, 19.5 + b], [4.2 - flow, 21.5 + b], [3 - flow, 15.5 + b], [5, 10 + b]], pelt, { vShade: -0.6, bias: 0.3 });
  PF.ellipse(p, 3.6 - flow, 21.6 + b, 1.9, 1.4, pelt.slice(1), { bias: 0.4 });
  PF.px(p, 2.6 - flow, 22.2 + b, pelt[4]);
  // legs in dark leggings and wrapped boots
  PF.capsule(p, 9, 18.5 + b, 9 - sw, 23.3, 1.4, 1.2, R.peat);
  PF.ellipse(p, 9.6 - sw, 24.5, 2.2, 1.3, R.leather);
  PF.capsule(p, 11.2, 18.5 + b, 11.2 + sw, 23.3, 1.5, 1.3, R.peat);
  PF.ellipse(p, 11.8 + sw, 24.5 - (walk && sw > 1 ? 0.6 : 0), 2.3, 1.4, R.leather);
  PF.px(p, 11.2 + sw, 22.4, R.leather[3]);
  // hide tunic with a belt
  PF.poly(p, [[7.5, 11 + b], [13.5, 11 + b], [14.6, 19.6 + b], [6.6, 19.6 + b]], R.bark, { vShade: 0.6, bias: 0.4 });
  PF.line(p, 7, 17.4 + b, 14.4, 17.4 + b, R.leather[1]); PF.px(p, 10.8, 17.4 + b, R.ghost[3]);
  for (const x of [7.6, 10, 12.6]) PF.px(p, x, 19.4 + b, R.bark[4]);
  // auburn braid down the back
  PF.capsule(p, 8.2, 8 + b, 6.6 - flow * 0.4, 14.5 + b, 1.2, 0.9, hair);
  PF.px(p, 6.6 - flow * 0.4, 15.4 + b, R.bone[3]);
  // pelt mantle on the shoulders, claws hanging, a fang necklace
  PF.poly(p, [[6.8, 11 + b], [14, 11 + b], [13.4, 13.4 + b], [10.6, 14.6 + b], [7.2, 13.6 + b]], pelt.slice(1), { bias: 0.4 });
  PF.px(p, 7.6, 14.2 + b, R.bone[3]); PF.px(p, 13.2, 14 + b, R.bone[3]);
  for (const [x, y] of [[9.4, 13.6], [10.6, 14.2], [11.8, 13.6]]) PF.px(p, x, y + b, R.bone[4]);
  // near arm, open palm with a spirit flame
  const ax = walk ? -sw * 0.35 : 0;
  PF.capsule(p, 12.6, 12.4 + b, 14.8 + ax, 15.4 + b, 1.5, 1.3, R.bark);
  PF.ellipse(p, 15.5 + ax, 15.8 + b, 1.3, 1.2, R.skin);
  PF.ellipse(p, 16.1 + ax, 13.4 + b, 1.3, 1.3, R.ghost.slice(1), { rim: false });
  PF.poly(p, [[15, 13.2 + b], [17.2, 13.2 + b], [16.6 + fl * 0.4, 10.2 + b - fl * 0.6]], R.ghost.slice(2), { rim: false });
  PF.px(p, 16.1 + ax, 13.4 + b, R.ghost[4]); PF.px(p, 17 + ax, 9.4 + b - fl, R.ghost[3]);
  // face, then the wolf head worn over it: ears up, snout over the brow, a glinting glass eye
  PF.ellipse(p, 12.5, 9.4 + b, 2.6, 2.9, R.skin);
  PF.px(p, 13.3, 9.3 + b, INK); PF.px(p, 15, 10.3 + b, R.skin[1]); PF.px(p, 13.7, 11.4 + b, R.red[2]);
  PF.poly(p, [[9.2, 7.2 + b], [10.6, 7.4 + b], [10.2, 11.4 + b], [9.2, 12 + b]], hair, { bias: 0.4 });
  PF.ellipse(p, 9.8, 6 + b, 4.4, 3.4, pelt, { bias: 0.3 });
  PF.poly(p, [[6.6, 4.2 + b], [7.6, 0.4 + b], [9.4, 3.4 + b]], pelt, { bias: 0.4 });
  PF.poly(p, [[9.8, 3.2 + b], [11.4, 0.2 + b], [12.4, 3.6 + b]], pelt, { bias: 0.4 });
  PF.px(p, 7.7, 2.2 + b, R.snout[2]); PF.px(p, 11.3, 2 + b, R.snout[2]);
  PF.poly(p, [[11.2, 4.4 + b], [16.4, 5.8 + b], [16, 7.4 + b], [11.6, 7.6 + b]], pelt, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 12.4, 7.3 + b, 15.6, 7.1 + b, pelt[2]);
  PF.px(p, 16.3, 6 + b, INK); PF.px(p, 13.8, 7.9 + b, R.bone[4]); PF.px(p, 15.2, 7.7 + b, R.bone[4]);
  PF.line(p, 11.6, 4.1 + b, 13.6, 4.6 + b, pelt[0]); PF.px(p, 12.8, 5.2 + b, R.ice[3]);
  PF.px(p, 11.8, 8.1 + b, hair[2]); PF.px(p, 12.8, 8.1 + b, hair[1]);
  return PF.outline(p);
}
// Кузнец: a broad bald smith with a big copper beard, a soot-dark shirt with the sleeves rolled up, a heavy leather
// apron, a war hammer resting on the shoulder (head behind the back), an ember glowing in the free hand
const SOOT = ['#121014', '#221e26', '#36303c', '#4e4656'];
const APRON = ['#24120a', '#4a2614', '#73401f', '#9a5e30', '#c08048'];
const BEARD = ['#3a140a', '#6e2c12', '#a84c1e', '#d8762e', '#f2a458'];
function mkSmith(f) {
  const p = PF.create(20, 27);
  const { walk, sw, b, flow } = heroGait(f), fl = f % 2;
  // the hammer on the shoulder: haft from the near hand up over the shoulder, the head hanging behind the back
  PF.line(p, 13.5, 13.5 + b, 5, 6 + b, R.wood[2]); PF.line(p, 13.5, 14.5 + b, 5, 7 + b, R.wood[1]);
  PF.box(p, 1.5, 3 + b, 5, 7, R.steel, { r: 0.6, flat: 0.45 }); PF.line(p, 2, 3.5 + b, 5.5, 3.5 + b, R.steel[4]); PF.line(p, 2, 9 + b, 5.5, 9 + b, R.steel[1]);
  PF.box(p, 3.2, 9.5 + b, 2, 1.5, R.gold, { rim: false, flat: 0.7 });
  // legs in dark trousers and heavy boots
  PF.capsule(p, 8.8, 19 + b, 8.8 - sw, 23.3, 1.7, 1.5, SOOT);
  PF.ellipse(p, 9.4 - sw, 24.6, 2.5, 1.4, R.leather);
  PF.capsule(p, 11.6, 19 + b, 11.6 + sw, 23.3, 1.8, 1.6, SOOT, { bias: 0.3 });
  PF.ellipse(p, 12.3 + sw, 24.6 - (walk && sw > 1 ? 0.6 : 0), 2.6, 1.5, R.leather);
  // broad torso in a soot-dark shirt
  PF.ellipse(p, 10.4, 14.6 + b, 5.2, 4.8, SOOT, { bias: 0.3 });
  // the leather apron, a pocket with tongs, a strap round the neck
  PF.poly(p, [[7.4, 12.5 + b], [13.6, 12.5 + b], [14.6, 21.8 + b - flow * 0.2], [6.4, 21.8 + b]], APRON, { vShade: 0.7, bias: 0.35 });
  PF.line(p, 6.6, 21.6 + b, 14.4, 21.6 + b, APRON[1]);
  PF.box(p, 9, 16.5 + b, 3.5, 2.5, APRON.slice(0, 4), { rim: false, flat: 0.6 }); PF.px(p, 9.6, 16 + b, R.steel[3]); PF.px(p, 10.4, 15.6 + b, R.steel[2]);
  PF.line(p, 8, 12.5 + b, 9.5, 10.5 + b, APRON[2]); PF.line(p, 13, 12.5 + b, 11.8, 10.5 + b, APRON[2]);
  for (const [x, y] of [[8, 19], [12.5, 20], [10.5, 14]]) PF.px(p, x, y + b, APRON[4]);   // scuffs and burns
  // bare far arm on the haft, near arm down with an ember in the fist
  PF.capsule(p, 7.4, 12 + b, 8.6, 14.5 + b, 1.6, 1.4, R.skin);
  const ax = walk ? -sw * 0.4 : 0;
  PF.capsule(p, 13.6, 12.4 + b, 14.6 + ax, 16.6 + b, 1.8, 1.6, R.skin, { bias: 0.3 });
  PF.line(p, 13, 12 + b, 14.6, 12 + b, SOOT[2]);   // the rolled-up sleeve
  PF.ellipse(p, 14.8 + ax, 17.6 + b, 1.5, 1.4, R.skin);
  PF.px(p, 15.6 + ax, 17.2 + b, fl ? R.ember[3] : R.ember[2]); PF.px(p, 15.8 + ax, 16.2 + b - fl, R.ember[4]);
  // bald head with a sooty headband, bushy brows, a big copper beard over the chest
  PF.ellipse(p, 11, 7.2 + b, 4.4, 4.3, R.skin, { bias: 0.3 });
  PF.line(p, 7, 5.4 + b, 14.6, 5.4 + b, R.red[1]); PF.px(p, 6.8, 6.4 + b, R.red[1]); PF.px(p, 6.2, 7.2 + b, R.red[2]);
  PF.px(p, 10, 3.6 + b, R.skin[3]); PF.px(p, 11, 3.2 + b, R.skin[3]);   // shine on the scalp
  PF.px(p, 9.4, 8 + b, R.skin[1]); PF.px(p, 9.6, 8.8 + b, R.skin[1]);   // the ear
  PF.poly(p, [[10.4, 9.6 + b], [12.2, 10.4 + b], [15.4, 10 + b], [15.2, 12.2 + b], [13.4, 14.6 + b], [11.2, 13.8 + b], [10, 11.6 + b]], BEARD, { bias: 0.45 });
  PF.line(p, 12.6, 10 + b, 15.2, 9.8 + b, BEARD[3]);   // the moustache
  PF.line(p, 12.4, 6.4 + b, 14.4, 6.4 + b, BEARD[1]);   // the brow
  PF.px(p, 13.4, 7.5 + b, INK); PF.px(p, 15.6, 8.4 + b, R.skin[1]); PF.px(p, 14.2, 11.6 + b, BEARD[1]); PF.px(p, 12.4, 12.6 + b, BEARD[1]);
  return PF.outline(p);
}
// Pyre priestess: white robe with gold trim, fiery hair, a flame hovering over her palm
// Лунная ведьма: wide-brimmed hat, silver hair, a dark robe sewn with moons, a crescent sickle in hand
function mkWitch(f) {
  const p = PF.create(20, 27);
  const { walk, sw, b, flow } = heroGait(f);
  const robe = ['#1e1240', '#3a2878', '#5c44ac', '#8a6ede'], hair = ['#3c4466', '#6f7aa6', '#aab4d8', '#e6ebfa'];
  // silver hair streaming behind
  PF.poly(p, [[7, 6 + b], [10, 6 + b], [8.6, 12.5 + b], [5 - flow, 15.5 + b], [3.8 - flow, 11.5 + b], [5.5, 8 + b]], hair, { vShade: -0.6, bias: 0.2 });
  // pointed boots under the hem
  PF.ellipse(p, 9 - sw * 0.6, 25, 1.9, 1.1, R.obsid.slice(1));
  PF.ellipse(p, 12.6 + sw * 0.6, 25, 2, 1.1, R.obsid.slice(1));
  // robe with a ragged hem and a silver sash
  PF.poly(p, [[7.5, 11 + b], [13.5, 11 + b], [15, 18], [16.3, 24.6], [14, 23.6], [12, 24.6 - flow * 0.3], [9.5, 23.6], [7, 24.6], [4.6, 24], [6, 18]], robe, { vShade: 0.5 });
  PF.line(p, 7.2, 16.5 + b, 14.2, 16.5 + b, hair[1]); PF.px(p, 10.5, 16.5 + b, MOON[4]);
  PF.line(p, 5.4, 23.6, 15.6, 23.6, hair[2]);
  for (const [x, y] of [[8, 20], [13, 21], [10.5, 22.5]]) PF.px(p, x, y, hair[2]);
  // arm reaching forward with the sickle
  const ax = walk ? -sw * 0.35 : 0;
  PF.capsule(p, 12.5, 12.5 + b, 15 + ax, 15.2 + b, 1.5, 1.3, robe);
  PF.ellipse(p, 15.8 + ax, 15.6 + b, 1.3, 1.2, R.skin);
  crescent(p, 17 + ax, 12.6 + b, 3, MOON, 0.6);
  // face under the brim
  PF.ellipse(p, 12.2, 8.9 + b, 2.7, 3, R.skin);
  PF.px(p, 13.1, 8.7 + b, INK); PF.px(p, 14.6, 9.8 + b, R.skin[1]); PF.px(p, 13.4, 10.9 + b, R.red[2]);
  PF.poly(p, [[10.5, 6.6 + b], [14.6, 6.6 + b], [14, 7.8 + b], [11, 8.4 + b]], hair.slice(0, 3));
  // the hat: wide brim, a cone bent backwards, a moon pinned on it
  PF.ellipse(p, 10.6, 6.2 + b, 6.4, 1.5, robe.slice(0, 3), { flat: 0.4 });
  PF.line(p, 5, 7 + b, 16, 7 + b, hair[1]);
  PF.poly(p, [[7.4, 6 + b], [13.4, 6 + b], [10.4, 2 + b], [6.6, 0.3 + b], [8.8, 2.6 + b]], robe, { bias: 0.35 });
  crescent(p, 11.2, 4.2 + b, 1.4, MOON.slice(2), 0.55);
  return PF.outline(p);
}
function mkPriestess(f) {
  const p = PF.create(20, 27);
  const { walk, sw, b, flow } = heroGait(f);
  // hair streaming behind
  PF.poly(p, [[7, 5 + b], [11, 4 + b], [9.5, 12 + b], [5 - flow, 17 + b], [3.5 - flow, 13 + b], [5, 8 + b]], R.fire, { vShade: -0.6, bias: 0.25 });
  // feet peeking under the hem
  PF.ellipse(p, 9 - sw * 0.6, 25, 1.8, 1.1, R.leather);
  PF.ellipse(p, 12.5 + sw * 0.6, 25, 1.9, 1.1, R.leather);
  // long robe
  PF.poly(p, [[7.5, 11 + b], [13.5, 11 + b], [15.5, 18], [16.5, 24.5], [12, 24 - flow * 0.3], [8.5, 24.5], [4.5, 24], [6, 18]], R.robe, { vShade: 0.5 });
  PF.line(p, 10.6, 12 + b, 10.2, 24, R.gold[2]);
  PF.line(p, 5, 23.6, 16, 24, R.gold[1]);
  // ember stole over the shoulders
  PF.poly(p, [[7.5, 11 + b], [13.5, 11 + b], [12.5, 14 + b], [9.5, 16.5 + b], [7, 14 + b]], R.ember.slice(0, 3));
  PF.px(p, 10, 15 + b, R.gold[3]);
  // arm reaching forward, flame over the palm
  const ax = walk ? -sw * 0.35 : 0, fl = f % 2;
  PF.capsule(p, 12.5, 12.5 + b, 15 + ax, 15.5 + b, 1.5, 1.3, R.robe);
  PF.ellipse(p, 15.8 + ax, 16 + b, 1.3, 1.2, R.skin);
  PF.ellipse(p, 16 + ax, 12.6 + b - fl * 0.5, 1.4, 2 + fl * 0.4, R.ember.slice(1), { rim: false });
  PF.px(p, 16 + ax, 12 + b, R.ember[4]); PF.px(p, 16 + ax, 10 + b - fl, R.ember[3]);
  // hair cap, then the face in front of it
  PF.ellipse(p, 9.8, 6.2 + b, 4.4, 3.8, R.fire, { bias: 0.25 });
  PF.ellipse(p, 12.2, 8.9 + b, 2.7, 3.1, R.skin);
  PF.poly(p, [[10.5, 4 + b], [14.6, 5.2 + b], [15, 7.2 + b], [12.5, 6.6 + b], [11, 8 + b]], R.fire, { bias: 0.3 });
  PF.line(p, 8, 4.6 + b, 13.5, 5 + b, R.gold[2]); PF.px(p, 12.5, 4.8 + b, R.red[3]);
  PF.px(p, 13, 8.6 + b, INK); PF.px(p, 14.6, 9.8 + b, R.skin[1]); PF.px(p, 13.6, 10.8 + b, R.red[2]);
  return PF.outline(p);
}

function mkSlime(f) {
  const p = PF.create(20, 16);
  const s = [0, 0.1, 0.18, 0.08][f];
  const rx = 7.5 * (1 + s), ry = 6.4 * (1 - s), cy = 15 - ry, cx = 10;
  const ground = y => y <= 14;
  PF.ellipse(p, cx, cy + 0.6, rx, ry + 0.6, R.slime, { clip: (x, y) => ground(y) });
  // inner glow and bubbles
  PF.ellipse(p, cx - 1, cy + 1.5, rx * 0.55, ry * 0.5, R.slime.slice(2), { rim: false, dither: 0.8, clip: (x, y) => ground(y) });
  PF.px(p, cx - 4, cy + 2, R.slime[4]); PF.px(p, cx + 1, cy + 4, R.slime[3]); PF.px(p, cx - 2, cy + 4, R.slime[4]);
  // eyes (looking right)
  const ey = Math.round(cy - 1);
  for (const ex of [cx - 0.5, cx + 3]) {
    PF.ellipse(p, ex + 0.5, ey + 0.5, 1.4, 1.9, ['#f6f0e1', '#ffffff'], { rim: false, flat: 1 });
    PF.px(p, ex + 1, ey + 1, INK); PF.px(p, ex + 1, ey, INK);
  }
  // mouth
  PF.px(p, cx + 2, ey + 3, R.slime[0]); PF.px(p, cx + 3, ey + 3, R.slime[0]); PF.px(p, cx + 4, ey + 3, R.slime[0]);
  // specular
  PF.px(p, cx - 4, Math.round(cy - ry + 2), '#ffffff'); PF.px(p, cx - 3, Math.round(cy - ry + 1.6), '#ffffff'); PF.px(p, cx - 5, Math.round(cy - ry + 3), R.slime[4]);
  return PF.outline(p, { amount: 0.75 });
}

// Сорока-воровка, side view facing right: 0 perched (wings folded), 1-3 wingbeat. A gold coin in the beak.
function mkMagpie(f) {
  const p = PF.create(22, 16);
  const ink = ['#08070e', '#171522', '#2a2840', '#46445e'], sheen = ['#0b1820', '#1a3a48', '#2c6a78', '#58b4bc'];
  const b = f === 0 ? 1 : [0, 0, -0.5, 0.5][f];
  // long tail with a blue-green sheen
  PF.poly(p, [[8, 8 + b], [1, 6.5 + b], [0.5, 8 + b], [1.5, 9.5 + b], [8, 10 + b]], sheen, { vShade: 0.6 });
  PF.line(p, 2, 8 + b, 7, 8.6 + b, sheen[3]);
  // the far wing peeks out on the downstroke
  if (f === 3) PF.poly(p, [[10, 8 + b], [7, 13 + b], [9.5, 12.5 + b], [12, 9 + b]], ink.slice(0, 3));
  // body and white belly
  PF.ellipse(p, 11.5, 8.5 + b, 4.3, 3.2, ink);
  PF.ellipse(p, 12.6, 9.8 + b, 2.8, 1.8, R.bone.slice(1), { flat: 0.6, rim: false });
  // head, eye, beak with the stolen coin
  PF.ellipse(p, 15.6, 5.6 + b, 2.5, 2.3, ink);
  PF.px(p, 16.4, 5 + b, '#ffffff');
  PF.line(p, 17.8, 6 + b, 19.6, 6.4 + b, '#8a8aa0');
  PF.ellipse(p, 20, 7.6 + b, 1.4, 1.4, R.gold, { bias: 0.5 }); PF.px(p, 19.6, 7.1 + b, R.gold[4] || '#fff6c0');
  // near wing: folded on the perch, then up, level, down
  const wings = [
    [[9, 7], [14, 6.5], [13, 9.5], [7, 9.6]],
    [[10, 7], [6, 0.5], [9, 0.5], [13.5, 6.5]],
    [[10, 6.8], [2.5, 5], [4, 7.5], [13, 8.5]],
    [[10.5, 7.5], [8, 14], [11, 13.5], [13.5, 8.5]],
  ][f];
  PF.poly(p, wings.map(([x, y]) => [x, y + b]), ink, { vShade: 0.4 });
  const [w0, w1] = [wings[0], wings[1]];
  PF.line(p, (w0[0] + w1[0]) / 2, (w0[1] + w1[1]) / 2 + b, (w0[0] * 0.3 + w1[0] * 0.7), (w0[1] * 0.3 + w1[1] * 0.7) + b, R.bone[2]);
  // legs while perched
  if (f === 0) { PF.line(p, 11, 11.6 + b, 10.5, 13.5 + b, '#6a6070'); PF.line(p, 13, 11.6 + b, 13, 13.5 + b, '#6a6070'); }
  return PF.outline(p);
}
function mkBat(f) {
  const p = PF.create(28, 19);
  const wy = [-5, -1, 4, 0][f];   // wing tip height
  const cx = 14, cy = 9 + (f === 2 ? 1 : 0);
  const wing = sgn => {
    const X = x => cx + sgn * x;
    const pts = [[X(3), cy - 1], [X(7), cy - 2 + wy * 0.5], [X(12.5), cy - 1 + wy], [X(11), cy + 3 + wy * 0.6], [X(9), cy + 2 + wy * 0.3], [X(7.5), cy + 4 + wy * 0.2], [X(5.5), cy + 2.5], [X(3), cy + 3]];
    PF.poly(p, pts, R.wing, { vShade: 0.8 });
    PF.line(p, X(3), cy - 1, X(12.5), cy - 1 + wy, R.fur[1]);
    PF.line(p, X(7), cy - 2 + wy * 0.5, X(9), cy + 2 + wy * 0.3, R.wing[0]);
    PF.px(p, X(12.5), cy - 2 + wy, R.bone[3]);
  };
  wing(-1); wing(1);
  // ears
  PF.poly(p, [[cx - 3.5, cy - 3], [cx - 2.5, cy - 8], [cx - 0.5, cy - 3]], R.fur);
  PF.poly(p, [[cx + 0.5, cy - 3], [cx + 2.5, cy - 8], [cx + 3.5, cy - 3]], R.fur);
  PF.px(p, cx - 2, cy - 5, R.red[1]); PF.px(p, cx + 2, cy - 5, R.red[1]);
  // body
  PF.ellipse(p, cx, cy + 0.5, 4.2, 4.6, R.fur);
  PF.ellipse(p, cx + 0.5, cy + 2, 2.4, 2.4, R.fur.slice(1), { dither: 0.9 });
  // face
  PF.px(p, cx - 1, cy - 1, R.red[4]); PF.px(p, cx + 2, cy - 1, R.red[4]);
  PF.px(p, cx - 2, cy - 1, R.red[2]); PF.px(p, cx + 1, cy - 1, R.red[2]);
  PF.px(p, cx, cy + 1, R.fur[0]); PF.px(p, cx - 1, cy + 2, '#ffffff'); PF.px(p, cx + 1, cy + 2, '#ffffff');
  // feet
  PF.px(p, cx - 1, cy + 5, R.fur[0]); PF.px(p, cx + 1, cy + 5, R.fur[0]);
  return PF.outline(p);
}

function mkSkeleton(f) {
  const p = PF.create(20, 29);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 2, b = f % 2 ? -1 : 0;
  // back arm
  PF.capsule(p, 7.5, 12 + b, 5.5, 16.5 + b, 0.8, 0.8, R.bone);
  PF.capsule(p, 5.5, 16.5 + b, 6, 20 + b, 0.7, 0.7, R.bone);
  // legs
  for (const [hx, s, tone] of [[8.2, -1, R.bone.slice(0, 4)], [10.8, 1, R.bone]]) {
    const kx = hx + s * sw * 0.5, fx = hx + s * sw;
    PF.capsule(p, hx, 20 + b, kx, 23.5, 0.8, 0.8, tone);
    PF.capsule(p, kx, 23.5, fx, 26.5, 0.7, 0.7, tone);
    PF.ellipse(p, kx, 23.5, 1.1, 1.1, tone, { rim: false });
    PF.ellipse(p, fx + 0.8, 27.3, 1.6, 0.9, tone);
  }
  // pelvis and rag
  PF.ellipse(p, 9.5, 19.5 + b, 3.1, 1.6, R.bone);
  PF.poly(p, [[6, 18.5 + b], [13, 18.5 + b], [12, 22.5 + b], [10.5, 21 + b], [9, 23 + b], [6.5, 21.5 + b]], R.rag);
  // spine and ribs
  PF.line(p, 9, 10 + b, 9, 18 + b, R.bone[2]);
  for (const [y, w] of [[12, 3.4], [14, 3.2], [16, 2.6]]) {
    PF.capsule(p, 9 - w + 0.6, y + b, 9 + w, y + b, 0.6, 0.6, R.bone, { rim: false });
    PF.px(p, 9, y + 1 + b, R.bone[1]);
  }
  // skull
  PF.ellipse(p, 10.2, 5.6 + b, 4.4, 4.3, R.bone);
  PF.box(p, 8.5, 8 + b, 5.5, 2.6, R.bone, { r: 1 });
  for (const ex of [9.5, 13]) { PF.box(p, ex - 0.5, 4.5 + b, 2, 2.2, R.void, { r: 0, rim: false, flat: 0 }); PF.px(p, ex + 0.5, 5.5 + b, R.red[3]); }
  PF.px(p, 12, 7 + b, R.bone[0]);
  for (let x = 9; x <= 13; x++) PF.px(p, x, 9 + b, x % 2 ? R.bone[1] : R.bone[4]);
  PF.px(p, 7, 3 + b, R.bone[1]); PF.px(p, 8, 2 + b, R.bone[1]);   // crack
  // front arm with a rusty sword
  const ax = -sw * 0.3;
  PF.capsule(p, 11.5, 12 + b, 13 + ax, 16 + b, 0.8, 0.8, R.bone);
  PF.capsule(p, 13 + ax, 16 + b, 15 + ax, 17.5 + b, 0.7, 0.7, R.bone);
  PF.capsule(p, 15.5 + ax, 17 + b, 18.5 + ax, 7 + b, 0.9, 0.6, R.rust);
  PF.line(p, 16 + ax, 15 + b, 18 + ax, 8 + b, R.steel[2]);
  PF.line(p, 14 + ax, 18 + b, 17 + ax, 18 + b, R.leather[2]);
  return PF.outline(p);
}

function mkWraith(f) {
  const p = PF.create(24, 28);
  const w = Math.sin(f / 4 * Math.PI * 2);
  // tattered body
  PF.poly(p, [[5, 9], [15, 9], [17, 17], [15.5, 24 + w], [13, 21], [11, 26 - w], [8.5, 21.5], [6, 25 + w], [4.5, 19]], R.ghost, { vShade: -0.7 });
  // back arm
  PF.capsule(p, 6, 12, 3.5, 17 + w, 1.2, 0.8, R.ghost.slice(0, 4));
  // hood
  PF.ellipse(p, 10, 7.5, 5.6, 6, R.ghost);
  PF.poly(p, [[6, 3], [9, 0.5], [12, 2], [8, 5]], R.ghost);
  // void face
  PF.ellipse(p, 12, 8.2, 3, 3.6, R.void, { flat: 0.5, rim: false });
  PF.px(p, 11, 8, R.ice[4]); PF.px(p, 14, 8, R.ice[4]); PF.px(p, 11, 7, R.ice[2]); PF.px(p, 14, 7, R.ice[2]);
  PF.px(p, 12, 10, R.void[1]);
  // front arm reaching out with a lantern
  PF.capsule(p, 13.5, 12, 18, 14 + w * 0.5, 1.3, 0.9, R.ghost);
  PF.line(p, 19, 14 + w * 0.5, 19, 16 + w * 0.5, R.steel[1]);
  PF.box(p, 17.5, 16 + w * 0.5, 3.5, 4.5, R.steel, { r: 1 });
  PF.ellipse(p, 19.2, 18.3 + w * 0.5, 1, 1.4, R.ember.slice(2), { rim: false });
  // sash
  PF.line(p, 6, 14, 15, 16, R.ghost[0]);
  return PF.outline(p, { ink: '#08102a' });
}

function mkTroll(f) {
  const p = PF.create(32, 32);
  const T = { bias: 0.3, rimColor: R.troll[1], dither: 0.3 };
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 2.2, b = f % 2 ? 1 : 0;
  // back arm
  PF.capsule(p, 9, 14 + b, 6.5, 22 + b, 2.6, 2.2, R.troll.slice(0, 4));
  PF.ellipse(p, 6.4, 23 + b, 2.4, 2.2, R.troll.slice(0, 4));
  // legs
  PF.capsule(p, 12.5, 23, 12 - sw, 28.5, 2.6, 2.4, R.troll.slice(0, 4));
  PF.ellipse(p, 12.5 - sw, 30, 3.4, 1.7, R.troll.slice(0, 4));
  PF.capsule(p, 18, 23, 18.5 + sw, 28.5, 2.7, 2.5, R.troll);
  PF.ellipse(p, 19.5 + sw, 30, 3.5, 1.7, R.troll);
  // body and belly
  PF.ellipse(p, 15, 17 + b, 8.6, 7.8, R.troll, T);
  PF.ellipse(p, 17, 19.5 + b, 4.8, 4.2, R.troll.slice(1), { ...T, rimColor: R.troll[2] });
  for (const [x, y] of [[10, 14], [12, 12], [8, 17], [13, 16]]) PF.px(p, x, y + b, R.troll[1]);   // warts
  // loincloth
  PF.poly(p, [[9.5, 22 + b], [21, 22 + b], [20, 26.5 + b], [17, 25 + b], [14, 27 + b], [10.5, 25.5 + b]], R.leather);
  PF.line(p, 9.5, 22 + b, 21, 22 + b, R.wood[1]);
  // head, hunched forward
  PF.ellipse(p, 21, 9.5 + b, 5, 4.6, R.troll, T);
  PF.poly(p, [[17, 8 + b], [13.5, 5 + b], [17.5, 10 + b]], R.troll);
  PF.line(p, 19, 7 + b, 25, 7 + b, R.troll[0]);    // heavy brow
  PF.px(p, 21, 8 + b, R.gold[3]); PF.px(p, 24, 8 + b, R.gold[3]); PF.px(p, 22, 8 + b, R.red[2]); PF.px(p, 25, 8 + b, R.red[2]);
  PF.px(p, 24, 10 + b, R.troll[1]);   // nose
  PF.line(p, 21, 12 + b, 25, 12 + b, R.troll[0]);
  PF.px(p, 21, 11 + b, R.bone[4]); PF.px(p, 25, 11 + b, R.bone[4]); PF.px(p, 21, 10 + b, R.bone[3]);
  PF.ellipse(p, 19, 5.2 + b, 2.2, 1.3, R.moss);   // mossy hair
  // front arm with a club
  const c = Math.sin(ph) * 1.2;
  PF.capsule(p, 19, 15 + b, 23, 20.5 + b, 2.6, 2.2, R.troll, T);
  PF.ellipse(p, 24, 21.5 + b, 2.4, 2.2, R.troll, T);
  PF.capsule(p, 24.5, 22 + b, 28 + c, 10 + b, 1.1, 2.8, R.wood);
  PF.px(p, 28 + c, 12 + b, R.steel[3]); PF.px(p, 27 + c, 15 + b, R.steel[3]); PF.px(p, 29 + c, 14 + b, R.steel[2]);
  return PF.outline(p);
}

function mkGolem(f, G = { stone: R.stone, moss: R.moss, rune: R.ember, shard: R.ice }) {
  const p = PF.create(44, 46);
  const ph = f / 4 * Math.PI * 2, lift = Math.sin(ph), b = f % 2 ? 1 : 0;
  // legs
  PF.box(p, 12, 32 - Math.max(0, lift) * 1.5, 8, 11, G.stone, { r: 2 });
  PF.box(p, 24, 32 - Math.max(0, -lift) * 1.5, 8, 11, G.stone, { r: 2 });
  PF.box(p, 10.5, 41 - Math.max(0, lift) * 1.5, 11, 4, G.stone, { r: 1.5 });
  PF.box(p, 22.5, 41 - Math.max(0, -lift) * 1.5, 11, 4, G.stone, { r: 1.5 });
  // back arm
  PF.box(p, 3, 18 + b - lift, 8, 13, G.stone.slice(0, 4), { r: 2.5 });
  PF.box(p, 2, 30 + b - lift, 10, 8, G.stone.slice(0, 4), { r: 2.5 });
  // torso
  PF.box(p, 9, 14 + b, 26, 20, G.stone, { r: 4 });
  // glowing chest rune
  const rx = 22, ry = 23 + b;
  for (const [x, y] of [[0, -3], [0, -2], [0, -1], [0, 0], [0, 1], [0, 2], [-1, -1], [1, -1], [-2, 0], [2, 0], [-1, 2], [1, 2]]) PF.px(p, rx + x, ry + y, G.rune[3]);
  PF.px(p, rx, ry - 1, G.rune[4]);
  // cracks
  PF.line(p, 12, 18 + b, 15, 22 + b, G.stone[0]); PF.line(p, 15, 22 + b, 14, 26 + b, G.stone[0]);
  PF.line(p, 31, 27 + b, 28, 31 + b, G.stone[0]);
  // shoulders: boulders with moss and crystals
  PF.ellipse(p, 9.5, 16 + b, 6, 5.5, G.stone);
  PF.ellipse(p, 34, 16 + b, 6.5, 6, G.stone);
  PF.ellipse(p, 9, 12 + b, 4, 2, G.moss);
  PF.ellipse(p, 33, 11.5 + b, 4.5, 2, G.moss);
  PF.poly(p, [[35, 11 + b], [37, 3 + b], [39, 11 + b]], G.shard);
  PF.poly(p, [[38, 12 + b], [41, 6 + b], [41, 13 + b]], G.shard);
  // head
  PF.box(p, 15, 3 + b, 14, 12, G.stone, { r: 3 });
  PF.ellipse(p, 20, 3.5 + b, 5, 1.6, G.moss);
  PF.line(p, 17, 8 + b, 28, 8 + b, G.stone[0]);
  for (const ex of [22, 26]) { PF.px(p, ex, 9 + b, G.rune[4]); PF.px(p, ex + 1, 9 + b, G.rune[3]); PF.px(p, ex, 10 + b, G.rune[2]); PF.px(p, ex + 1, 10 + b, G.rune[2]); }
  PF.line(p, 21, 13 + b, 27, 13 + b, G.stone[0]);
  // front arm and fist
  PF.box(p, 32, 19 + b + lift, 8, 13, G.stone, { r: 2.5 });
  PF.box(p, 31, 30 + b + lift, 11, 9, G.stone, { r: 3 });
  PF.line(p, 33, 33 + b + lift, 40, 33 + b + lift, G.stone[1]);
  return PF.outline(p);
}

function mkOoze(f) {
  const p = PF.create(26, 20);
  const sq = [0, 0.08, 0.15, 0.06][f];
  const rx = 10 * (1 + sq), ry = 8 * (1 - sq), cy = 19 - ry, cx = 13;
  const clip = (x, y) => y <= 18;
  PF.ellipse(p, cx, cy + 0.6, rx, ry + 0.6, R.ooze, { clip, bias: 0.3 });
  // little slimes taking shape inside: it bursts into them when killed
  for (const [x, y, r] of [[-4.5, 3, 2.4], [2, 4.5, 2.2], [-1, 0.5, 1.7]]) {
    PF.ellipse(p, cx + x, cy + y, r * 1.2, r, R.slime.slice(1, 4), { rim: false, dither: 0.5, clip });
    PF.px(p, cx + x + 0.5, cy + y - 0.5, R.slime[4]);
  }
  PF.px(p, cx - 7, cy + 1, R.ooze[4]); PF.px(p, cx + 6, cy + 4, R.ooze[3]); PF.px(p, cx - 2, cy + 6, R.ooze[4]);
  // eyes looking right
  const ey = Math.round(cy - 2.5);
  for (const ex of [cx + 0.5, cx + 4.5]) {
    PF.ellipse(p, ex + 0.5, ey + 0.5, 1.6, 2.1, ['#f6f0e1', '#ffffff'], { rim: false, flat: 1 });
    PF.px(p, ex + 1, ey + 1, INK); PF.px(p, ex + 1, ey, INK);
  }
  PF.line(p, cx + 2, ey + 4, cx + 6, ey + 4, R.ooze[0]); PF.px(p, cx + 5, ey + 5, R.ooze[3]);
  // specular
  const top = Math.round(cy - ry);
  PF.px(p, cx - 6, top + 3, '#ffffff'); PF.px(p, cx - 5, top + 2, '#ffffff'); PF.px(p, cx - 4, top + 2, R.ooze[4]); PF.px(p, cx - 7, top + 4, R.ooze[4]);
  return PF.outline(p, { amount: 0.75 });
}

function mkShaman(f) {
  const p = PF.create(22, 27);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.5, b = f % 2 ? 1 : 0;
  // feet
  PF.ellipse(p, 8 - sw, 25.3, 1.8, 1.1, R.goblin.slice(0, 4));
  PF.ellipse(p, 12.5 + sw, 25.3, 1.9, 1.1, R.goblin);
  // back arm
  PF.capsule(p, 7, 13 + b, 4.5, 18 + b, 1.3, 1, R.rag);
  PF.ellipse(p, 4.5, 18.6 + b, 1.2, 1.2, R.goblin.slice(0, 4));
  // ragged robe with a belt and bone charms
  PF.poly(p, [[6, 12 + b], [14, 12 + b], [16, 23.5], [13.5, 22.5], [11, 24.5], [8.5, 22.5], [5, 24]], R.rag, { vShade: -0.5 });
  PF.line(p, 6.5, 17 + b, 14.5, 17 + b, R.leather[2]);
  PF.px(p, 10, 18 + b, R.gold[2]);
  for (let x = 7; x <= 13; x++) PF.px(p, x, 12.5 + b, x % 2 ? R.bone[3] : R.rag[0]);
  // head: big ears, long nose, yellow eyes
  PF.poly(p, [[8, 6.5 + b], [1.5, 4 + b], [3, 5.6 + b], [8.5, 9.5 + b]], R.goblin);
  PF.ellipse(p, 11, 8 + b, 4.3, 3.9, R.goblin);
  PF.ellipse(p, 15.4, 9 + b, 1.8, 1.2, R.goblin);
  PF.px(p, 13, 7 + b, '#fff2a0'); PF.px(p, 14, 7 + b, R.gold[2]); PF.px(p, 13, 8 + b, R.gold[1]);
  PF.line(p, 12, 6 + b, 14.5, 5.5 + b, R.goblin[0]);   // brow
  PF.line(p, 12, 10.8 + b, 14.5, 10.8 + b, R.goblin[0]); PF.px(p, 13, 11.6 + b, R.bone[4]);
  // feathers
  PF.line(p, 9, 4.5 + b, 7.5, 0.5 + b, R.red[2]); PF.px(p, 7.5, 0.5 + b, R.red[3]);
  PF.line(p, 10, 4.5 + b, 10.5, 1 + b, R.gold[2]); PF.px(p, 10.5, 1 + b, R.gold[3]);
  // staff topped with a hex crystal (it glows before each cast)
  PF.capsule(p, 16.8, 25, 17.4, 6, 0.6, 0.6, R.wood, { rim: false });
  PF.poly(p, [[17.5, 0.5], [20, 3.6], [17.5, 7], [15, 3.6]], R.hex);
  PF.px(p, 17, 3, '#ffffff');
  // front arm gripping the staff
  PF.capsule(p, 12.5, 13 + b, 15.5, 16 + b, 1.3, 1, R.rag);
  PF.ellipse(p, 16.8, 16 + b, 1.4, 1.3, R.goblin);
  return PF.outline(p);
}

// Ледяная ворожея (pass): a tall frost-blue hood trimmed with white fur, a pale face with ice-blue eyes, a long robe
// stitched with snowflakes, and a crooked staff of ice crowned with a crystal (her hexes spin on it: hand [6, -12])
function mkFrostwitch(f) {
  const p = PF.create(22, 28), WR = ['#0e1838', '#1c3270', '#2f58a8', '#4f86d0', '#86b8ec'];   // deep winter blue: she must stand out on the snow
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.2, b = f % 2 ? 1 : 0;
  // hem shuffling over the snow (no feet show)
  PF.ellipse(p, 8 - sw, 26.4, 2, 0.9, WR.slice(0, 3));
  PF.ellipse(p, 12.5 + sw, 26.4, 2, 0.9, WR.slice(0, 3));
  // back arm in a wide sleeve
  PF.capsule(p, 7, 13 + b, 4.5, 19 + b, 1.5, 1.2, WR.slice(0, 4));
  PF.ellipse(p, 4.6, 19.8 + b, 1.1, 1.1, R.snow.slice(1, 4));
  // the robe, flaring to the ground, fur along the hem, snowflakes stitched on it
  PF.poly(p, [[7, 11 + b], [14, 11 + b], [17, 26], [4, 26]], WR, { vShade: -0.4 });
  for (let x = 4; x <= 17; x++) PF.px(p, x, 25.6, x % 2 ? R.snow[4] : R.snow[3]);
  for (const [cx, cy] of [[8, 19], [13, 22], [11, 16]]) {
    PF.px(p, cx, cy + b * (cy < 20 ? 1 : 0), R.ice[3]); PF.px(p, cx - 1, cy + b * (cy < 20 ? 1 : 0), R.ice[2]); PF.px(p, cx + 1, cy + b * (cy < 20 ? 1 : 0), R.ice[2]);
    PF.px(p, cx, cy - 1 + b * (cy < 20 ? 1 : 0), R.ice[2]); PF.px(p, cx, cy + 1 + b * (cy < 20 ? 1 : 0), R.ice[2]);
  }
  PF.line(p, 7, 14.5 + b, 14, 14.5 + b, R.ice[1]);   // a sash of ice-blue
  // the hood: tall, its tip bent back, fur round the face
  PF.poly(p, [[6, 12 + b], [5.5, 6 + b], [8, 2 + b], [6.5, 0 + b], [11, 1.5 + b], [15, 5 + b], [15.5, 12 + b]], WR, { vShade: -0.3 });
  PF.ellipse(p, 11.6, 7.6 + b, 3.2, 3.4, R.snow.slice(2));   // fur ruff
  PF.ellipse(p, 12, 7.8 + b, 2.3, 2.5, R.skin.slice(1).map((c, i) => PF.mix(c, '#cfe4ff', 0.45 + i * 0.05)));   // a face pale with cold
  PF.px(p, 12, 7 + b, '#e8fbff'); PF.px(p, 13, 7 + b, R.ice[2]);   // ice-blue eyes
  PF.px(p, 11, 7 + b, WR[1]);
  PF.line(p, 12, 9.5 + b, 13, 9.5 + b, WR[1]);   // thin blue lips
  // the staff of ice, crooked at the top round its crystal
  PF.capsule(p, 17.2, 26, 17.6, 6, 0.6, 0.6, R.ice.slice(0, 4), { rim: false });
  PF.line(p, 17.6, 6, 16, 3.5, R.ice[2]); PF.line(p, 17.6, 6, 19.4, 3.8, R.ice[2]);
  PF.poly(p, [[17.6, 0], [19.6, 2.6], [17.6, 5.4], [15.6, 2.6]], R.ice);
  PF.px(p, 17, 2, '#ffffff');
  // front arm reaching for the staff
  PF.capsule(p, 12.5, 12.5 + b, 15.8, 16 + b, 1.5, 1.2, WR.slice(0, 4));
  PF.ellipse(p, 17, 16 + b, 1.2, 1.2, R.snow.slice(1, 4));
  return PF.outline(p);
}

function mkTrapper(f) {   // Снежный ловчий: a hunter under a wolf's pelt (its head over his brow), a dark fur coat, a face pale as frost, a coil of ice rope at his hip
  const p = PF.create(20, 25), CO = ['#16121a', '#2c2430', '#46383e', '#665252', '#8c7468'], PELT = ['#1e2028', '#3a3e4a', '#5c6270', '#8a909e', '#c4c8d2'];
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.6, b = f % 2 ? 1 : 0;
  // fur boots, striding
  PF.capsule(p, 8, 19, 8 - sw, 23.2, 1.6, 1.5, CO.slice(0, 4));
  PF.capsule(p, 12, 19, 12 + sw, 23.2, 1.6, 1.5, CO.slice(0, 4));
  // back arm
  PF.capsule(p, 6, 12 + b, 4.4, 17.5 + b, 1.5, 1.3, CO.slice(0, 4));
  // the pelt hanging down his back
  PF.poly(p, [[5, 9 + b], [15, 9 + b], [15.4, 15 + b], [4.6, 15 + b]], PELT.slice(0, 4), { vShade: -0.4 });
  // the coat, belted, its skirt to the knees with pale fur at the hem
  PF.poly(p, [[6.4, 10 + b], [13.6, 10 + b], [15.6, 20 + b], [4.4, 20 + b]], CO, { vShade: -0.35 });
  for (let x = 5; x <= 15; x++) PF.px(p, x, 19.6 + b, x % 2 ? R.snow[4] : R.snow[3]);
  PF.line(p, 5.4, 15 + b, 14.6, 15 + b, '#2a1a12'); PF.px(p, 10, 15 + b, '#c8a060');   // the belt and its buckle
  // a coil of ice rope at the hip
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; PF.px(p, Math.round(13.4 + Math.cos(a) * 2.6), Math.round(17 + b + Math.sin(a) * 1.8), i < 10 ? R.ice[2] : R.ice[3]); }
  PF.px(p, 13, 15 + b, '#ffffff');
  // the face under the pelt: pale and cold, dark hollows for eyes with a glint of ice in each, a white fur ruff under the chin
  PF.ellipse(p, 10, 10.4 + b, 3.6, 1.6, R.snow.slice(2));
  PF.ellipse(p, 10.2, 8 + b, 2.7, 2.6, ['#6e8098', '#a4b6c8', '#cfdbe6', '#eef4f8']);
  PF.px(p, 9, 7.6 + b, '#1a2436'); PF.px(p, 11.4, 7.6 + b, '#1a2436');
  PF.px(p, 9, 7.4 + b, '#9fe8ff'); PF.px(p, 11.4, 7.4 + b, '#9fe8ff');
  PF.line(p, 9.6, 9.6 + b, 10.8, 9.6 + b, '#6e8098');
  // the wolf's head over his brow: grey muzzle forward, ears up, a dark eye
  PF.poly(p, [[5.6, 7 + b], [6, 3.6 + b], [7.4, 0.8 + b], [8.6, 2.6 + b], [11.4, 2.4 + b], [12.8, 0.6 + b], [14.4, 3.6 + b], [16.6, 5 + b], [15.2, 7 + b]], PELT, { vShade: -0.3 });
  PF.px(p, 7.4, 2 + b, PELT[0]); PF.px(p, 12.8, 1.8 + b, PELT[0]);   // inner ears
  PF.px(p, 13.6, 4.4 + b, '#0c0c10'); PF.px(p, 16.4, 5.4 + b, '#0c0c10');   // its eye and nose
  for (let x = 6; x <= 15; x++) PF.px(p, x, 6.6 + b, x % 2 ? PELT[4] : PELT[3]);   // its pale jaw over his brow
  // front arm, the rope's end in his fist
  PF.capsule(p, 13.4, 11.6 + b, 16.6, 14.4 + b, 1.5, 1.3, CO.slice(0, 4));
  PF.ellipse(p, 17.4, 14.6 + b, 1.2, 1.2, PELT.slice(2));
  PF.line(p, 17.4, 15.6 + b, 18.6, 17.6 + b, R.ice[3]);
  return PF.outline(p);
}

function mkBoar(f) {
  const p = PF.create(30, 20);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.6, b = f % 2 ? 1 : 0;
  const dark = R.boar.slice(0, 4);
  // far legs
  PF.capsule(p, 9, 13, 9 + sw, 18, 1.4, 1.1, dark);
  PF.capsule(p, 19, 13, 19 - sw, 18, 1.4, 1.1, dark);
  // body with a lighter belly
  PF.ellipse(p, 14, 10 + b * 0.5, 9.6, 5.8, R.boar, { bias: 0.15 });
  PF.ellipse(p, 15, 13 + b * 0.5, 6, 2.4, R.boar.slice(2), { rim: false, dither: 0.6 });
  // bristle ridge along the back
  for (let x = 7; x <= 20; x += 2) PF.line(p, x, 5 + b * 0.5 + Math.abs(x - 13) * 0.12, x - 1, 2.8 + b * 0.5 + Math.abs(x - 13) * 0.15, R.boar[0]);
  PF.line(p, 4.5, 8, 2.5, 6.5, R.boar[1]); PF.px(p, 2, 7, R.boar[0]);   // tail
  // near legs
  PF.capsule(p, 7, 13.5, 6.5 - sw, 18.5, 1.6, 1.2, R.boar);
  PF.capsule(p, 17.5, 13.5, 18 + sw, 18.5, 1.6, 1.2, R.boar);
  for (const x of [6.5 - sw, 9 + sw, 18 + sw, 19 - sw]) PF.px(p, Math.round(x), 19, R.boar[0]);
  // head, low and forward
  PF.ellipse(p, 23, 11 + b * 0.5, 4.8, 4.2, R.boar, { bias: 0.1 });
  PF.poly(p, [[20, 7.5], [21.5, 3.5], [23, 7.5]], R.boar);
  PF.box(p, 25.5, 10.5 + b * 0.5, 3.5, 3.2, R.snout, { r: 1 });
  PF.px(p, 28, 11 + b * 0.5, R.snout[0]); PF.px(p, 28, 12.5 + b * 0.5, R.snout[0]);
  // tusks
  PF.line(p, 25.5, 14 + b * 0.5, 27, 13 + b * 0.5, R.bone[3]); PF.px(p, 27.5, 12 + b * 0.5, R.bone[4]); PF.px(p, 27.5, 11 + b * 0.5, R.bone[4]);
  PF.px(p, 24, 14 + b * 0.5, R.bone[2]); PF.px(p, 24.5, 13 + b * 0.5, R.bone[3]);
  // angry eye
  PF.px(p, 23, 9 + b * 0.5, R.red[3]); PF.px(p, 24, 9 + b * 0.5, R.red[2]); PF.line(p, 22, 8 + b * 0.5, 25, 8.5 + b * 0.5, R.boar[0]);
  return PF.outline(p);
}

function mkDuskLord(f) {
  const p = PF.create(42, 52);
  const w = Math.sin(f / 4 * Math.PI * 2), bob = f % 2 ? 1 : 0;
  // floating motes under the hem
  for (const [x, y] of [[12, 49], [20, 51], [28, 49], [16, 50], [25, 51]]) if ((x + y + f) % 3) PF.px(p, x + (f % 2), y - (f % 3), R.arcane[2]);
  // back arm, skeletal hand
  PF.capsule(p, 13, 20 + bob, 8.5, 30 + bob, 2, 1.6, R.cape.slice(0, 3));
  PF.ellipse(p, 8.3, 31.5 + bob, 1.6, 1.6, R.bone.slice(0, 3));
  // flared robe with a tattered hem
  PF.poly(p, [[13, 18 + bob], [29, 18 + bob], [32, 31], [35, 46], [31, 44 + w], [28, 48], [24.5, 45], [21, 48.5 - w], [17.5, 45], [14, 48], [11, 44 + w], [7, 46], [10, 31]], R.cape, { vShade: -0.4 });
  // void opening trimmed with gold
  PF.poly(p, [[19, 23 + bob], [23, 23 + bob], [25.5, 45], [21, 47 - w], [16.5, 45]], R.void, { flat: 1, rim: false });
  PF.line(p, 19, 23 + bob, 16.5, 45, R.gold[2]); PF.line(p, 23, 23 + bob, 25.5, 45, R.gold[1]);
  for (const [x, y] of [[20, 30], [22, 36], [19.5, 40], [21.5, 26]]) PF.px(p, x, y + bob, R.arcane[3]);   // stars inside
  // mantle
  PF.ellipse(p, 21, 19 + bob, 10, 4.2, R.cape, { bias: 0.35 });
  PF.line(p, 12, 21 + bob, 30, 21 + bob, R.gold[2]);
  // tall hood with horns and a circlet
  PF.poly(p, [[15, 9 + bob], [21, 0.5 + bob], [27, 9 + bob]], R.cape);
  PF.ellipse(p, 21, 12 + bob, 6.8, 7.2, R.cape);
  PF.poly(p, [[15.5, 7 + bob], [10, 1 + bob], [9, 4 + bob], [14.5, 10 + bob]], R.bone);
  PF.poly(p, [[26.5, 7 + bob], [32, 1 + bob], [33, 4 + bob], [27.5, 10 + bob]], R.bone);
  PF.line(p, 15, 8 + bob, 27, 8 + bob, R.gold[2]);
  for (const x of [17, 21, 25]) PF.px(p, x, 7 + bob, R.gold[3]);
  PF.px(p, 21, 6 + bob, R.gold[3]);
  // void face, burning violet eyes
  PF.ellipse(p, 22, 13 + bob, 4, 4.4, R.void, { flat: 0.5, rim: false });
  const eye = f % 2 ? R.arcane[4] : R.arcane[3];
  PF.px(p, 20, 12 + bob, eye); PF.px(p, 24, 12 + bob, eye); PF.px(p, 21, 12 + bob, R.arcane[2]); PF.px(p, 25, 12 + bob, R.arcane[2]);
  PF.px(p, 20, 13 + bob, R.arcane[1]); PF.px(p, 24, 13 + bob, R.arcane[1]);
  // staff with a dusk orb in a forked head
  const sx = 35, top = 9 + bob;
  PF.capsule(p, sx, 47, sx + 0.4, top, 0.7, 0.7, R.leather, { rim: false });
  PF.line(p, sx, top + 1, sx - 2.5, top - 3, R.gold[1]); PF.line(p, sx, top + 1, sx + 2.5, top - 3, R.gold[2]);
  PF.ellipse(p, sx, top - 4, 3.2, 3.2, R.arcane, { bias: 0.5 });
  PF.px(p, sx - 1, top - 5, '#ffffff');
  // front arm gripping the staff
  PF.capsule(p, 27, 20 + bob, 32, 27 + bob, 2, 1.6, R.cape);
  PF.ellipse(p, 34.6, 27.5 + bob, 1.7, 1.6, R.bone.slice(0, 4));
  return PF.outline(p);
}

function mkHex(f) {
  const p = PF.create(9, 9);
  PF.ellipse(p, 4.5, 4.5, 3.6, 3.6, R.hex, { bias: 0.25 });
  PF.px(p, 3 + f, 3, '#ffffff'); PF.px(p, 4, 4, R.hex[4]);
  return PF.outline(p, { ink: '#2a0412' });
}

// ---------- pickups & projectiles ----------

function mkGem(ramp, big) {
  const p = PF.create(big ? 10 : 8, big ? 13 : 11);
  const w = p.w - 1, h = p.h - 1, cx = w / 2, my = Math.round(h * 0.38);
  PF.poly(p, [[cx, 0], [0, my], [cx, my]], ramp, { flat: 0.95, rim: false });
  PF.poly(p, [[cx, 0], [w, my], [cx, my]], ramp, { flat: 0.7, rim: false });
  PF.poly(p, [[0, my], [cx, my], [cx, h]], ramp, { flat: 0.5, rim: false });
  PF.poly(p, [[w, my], [cx, my], [cx, h]], ramp, { flat: 0.2, rim: false });
  PF.px(p, Math.floor(cx) - 1, 2, '#ffffff'); PF.px(p, Math.floor(cx) - 2, my, ramp[4]);
  return PF.outline(p);
}

function mkPotion() {
  const p = PF.create(12, 15);
  PF.ellipse(p, 6, 9.5, 4.6, 4.6, R.glass);
  PF.ellipse(p, 6, 9.5, 3.8, 3.8, R.red, { clip: (x, y) => y >= 8 });
  PF.box(p, 4.5, 2.5, 3, 3.5, R.glass, { r: 1 });
  PF.box(p, 4, 0.5, 4, 2.5, R.wood, { r: 1 });
  PF.px(p, 4, 7, '#ffffff'); PF.px(p, 3, 8, R.glass[3]); PF.px(p, 7, 11, R.red[4]);
  return PF.outline(p);
}

function mkChest() {
  const p = PF.create(18, 15);
  PF.box(p, 1, 6, 16, 8, R.wood, { r: 1 });
  PF.box(p, 1, 1, 16, 6, R.wood, { r: 2.5 });
  for (const x of [3, 14]) PF.box(p, x - 1, 1, 2.2, 13, R.steel, { r: 0.5 });
  PF.line(p, 2, 10, 15, 10, R.wood[1]);
  PF.box(p, 7.5, 5, 3, 4, R.gold, { r: 0.8 });
  PF.px(p, 9, 7, R.gold[0]);
  return PF.outline(p);
}

// Лесной клещ: a fat dark-red tick seen from above: a swollen glossy body, a hard dark shield behind the small head
// with two palps, eight legs fanning out that scuttle (the four frames swap their swing)
const TICKC = ['#1e0c0a', '#3e1812', '#64281e', '#8c3a2a', '#b85a44'];
function mkTick(f) {
  const p = PF.create(19, 15), sw = [1, 0, -1, 0][f], cx = 9.5;
  for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) {   // legs fanning from front to back, alternate pairs swinging
    const k = (i % 2 ? sw : -sw) * 0.9, y0 = 6 + i * 1.6, x1 = cx + sg * (7.6 - Math.abs(i - 1.5) * 0.5), y1 = 2.6 + i * 3 + k;
    PF.line(p, cx + sg * 3.6, y0, x1, y1, TICKC[1]);
    PF.px(p, x1, y1, TICKC[0]);
  }
  PF.ellipse(p, cx, 8.6, 5.2, 4.8, TICKC.slice(0, 4), { bias: 0.5 });   // the swollen body
  PF.ellipse(p, cx, 5.8, 3.2, 2.1, ['#160806', '#2e1410', '#4a2418'], { rim: false, bias: 0.45 });   // the hard shield behind the head
  PF.px(p, cx - 2, 8, TICKC[4]); PF.px(p, cx - 2.6, 9, TICKC[3]);   // a glossy glint
  PF.line(p, cx - 3.4, 12, cx + 3.4, 12, TICKC[3]);   // the pale fold round the back
  PF.ellipse(p, cx, 3, 1.5, 1.2, ['#120606', '#2a120e'], { rim: false });   // the head
  PF.px(p, cx - 1, 1.4 + (f % 2 ? 0.4 : 0), '#120606'); PF.px(p, cx + 1, 1.4 + (f % 2 ? 0 : 0.4), '#120606');   // palps
  return PF.outline(p, { color: '#100606' });
}

// Водомерка: seen from above, facing right. A slender olive body with a pale stripe down the back, big eyes, short
// front legs held up by the head, and two pairs of long thin legs with raised knees: the middle pair are the oars (0 gliding,
// spread out to the sides; 1 reaching forward for a stroke; 2 swept back in the push), the hind pair trail behind
const STRID = ['#1c160a', '#3a2e14', '#5c4a22', '#806a34', '#b09a5c'], STRID_LEG = ['#2a200e', '#8c7a44'], STRID_KNEE = '#bca868', STRID_TIP = '#eaf6e2';
function mkStrider(f) {
  const p = PF.create(28, 21), cy = 10.5;
  PF.ellipse(p, 14.5, cy, 7.4, 2.6, STRID.slice(0, 4), { bias: 0.45 });   // the slender body
  PF.ellipse(p, 8.6, cy, 2.8, 1.6, STRID.slice(0, 3), { rim: false, bias: 0.45 });   // the tapering tail end
  PF.line(p, 9, cy - 0.5, 19, cy - 0.5, STRID[4]);   // a pale stripe down the back
  PF.ellipse(p, 22, cy, 2, 1.7, STRID.slice(0, 4), { rim: false });   // the head
  PF.outline(p, { color: '#0c0906' });
  const oar = [[13, 9.8], [20.5, 9], [4, 8.4]][f], hind = [[1.5, 6.2], [2.6, 5.2], [0.6, 7]][f];
  for (const sg of [-1, 1]) {
    const leg = (x0, y0, kx, ky, tx, ty) => {   // body to a raised knee to the tip resting on the water: a dark leg, lit along its top
      PF.line(p, x0, cy + sg * y0, kx, cy + sg * ky, STRID_LEG[1]);
      PF.line(p, kx, cy + sg * ky, tx, cy + sg * ty, STRID_LEG[1]);
      PF.px(p, kx, cy + sg * ky, STRID_KNEE);
      PF.px(p, tx, cy + sg * ty, STRID_TIP);
    };
    leg(15.5, 2.2, (15.5 + oar[0]) / 2 + 1, oar[1] * 0.6, oar[0], oar[1]);   // the oars
    leg(12, 2, 7.2, 3.8, hind[0], hind[1]);   // the hind legs
    leg(20.5, 1.4, 22.2, 3, 24.2 + (f === 1 ? 0.8 : 0), 3.6);   // the short front legs
  }
  PF.px(p, 22.8, cy - 1.4, '#e8b040'); PF.px(p, 22.8, cy + 1.4, '#e8b040');   // big amber eyes
  PF.px(p, 24.2, cy - 0.6, STRID_LEG[1]); PF.px(p, 24.2, cy + 0.6, STRID_LEG[1]);   // feelers
  PF.px(p, 25.2, cy - 1.2, STRID_LEG[1]); PF.px(p, 25.2, cy + 1.2, STRID_LEG[1]);
  return p;
}

// Цапля: a tall blue-grey heron seen from the side, facing right: a long dagger beak, a black crest trailing back from a
// white head, a pale neck with a dark streak down its front, yellow legs. 0 standing on one leg, 1 the neck drawn back
// to strike, 2 the strike (the neck straight out), 3–4 flying (neck folded, legs trailing, wings up / down), 5 swallowing
const HERON = ['#1a202c', '#323c4c', '#4e5c72', '#76869c', '#a4b2c4'], HNECK = ['#8a929e', '#c2c8d0', '#eceef2'];
const HBEAK = ['#7a4e12', '#c89028', '#f0c850'], HLEG = ['#40381a', '#887a36', '#b8a64e'], HCREST = '#0e0e14';
function heronHead(p, hx, hy, bx, by, gulp) {   // the head at hx/hy, the beak out to bx/by
  PF.ellipse(p, hx, hy, 2, 1.6, HNECK);
  PF.line(p, hx + 1, hy - 0.4, bx, by, HBEAK[2]);   // the upper bill
  PF.line(p, hx + 1, hy + 0.5, bx - (bx - hx) * 0.12, by + (gulp ? 0 : 0.6), HBEAK[1]);   // the lower, a shade darker
  PF.px(p, hx + 0.6, hy - 0.4, '#f0d040');   // the yellow eye
  PF.line(p, hx, hy - 0.6, hx - 2, hy - 0.6, HCREST);   // a black stripe back from the eye
  if (gulp) PF.line(p, hx - 2, hy - 0.4, hx - 2.6, hy + 2.4, HCREST);   // and the plume trailing from it, hanging down
  else { PF.line(p, hx - 2, hy - 0.4, hx - 5, hy + 0.4, HCREST); PF.px(p, hx - 5.6, hy + 1, HCREST); }
}
function mkHeron(f) {
  const p = PF.create(26, 32);
  if (f === 3 || f === 4) {   // flying: neck folded back into the shoulders, legs trailing behind
    PF.line(p, 7, 18, 0.5, 19.5, HLEG[1]); PF.line(p, 7, 18.8, 0.5, 20.5, HLEG[0]);
    if (f === 4) PF.poly(p, [[8, 17], [14, 17], [15, 28], [10.5, 30], [6.5, 25]], HERON.slice(0, 4), { vShade: 0.5 });   // the far wing down
    PF.ellipse(p, 12, 17, 6, 2.6, HERON);
    PF.capsule(p, 16, 16, 18, 15, 1.6, 1.4, HNECK);
    heronHead(p, 19, 14.6, 24.5, 15.4);
    if (f === 3) {
      PF.poly(p, [[8, 16], [14, 16], [16.5, 4], [11.5, 1.5], [6, 6]], HERON.slice(1), { vShade: -0.4 });   // the near wing up
      PF.line(p, 11.5, 1.5, 16.5, 4, HERON[0]); PF.line(p, 9, 3, 6, 6, HERON[0]);   // dark flight feathers along its edge
    } else {
      PF.poly(p, [[9, 17], [14.5, 17], [13.5, 25], [10, 27], [7.5, 22]], HERON.slice(1), { vShade: 0.4 });
      PF.line(p, 10, 27, 13.5, 25, HERON[0]);
    }
    return PF.outline(p, { ink: '#0a0c12' });
  }
  const lean = f === 2 ? 1.5 : f === 1 ? 0.5 : 0;
  if (f === 0 || f === 5) {   // on one leg, the other tucked up under the belly
    PF.line(p, 11, 22, 11, 31, HLEG[1]); PF.px(p, 11, 26, HLEG[2]);
    PF.line(p, 10, 22.5, 8.5, 24.5, HLEG[0]); PF.line(p, 8.5, 24.5, 10.5, 25.5, HLEG[0]);
  } else {   // both legs down, braced for the strike
    PF.line(p, 10, 22, 9, 31, HLEG[0]); PF.line(p, 12, 22, 13, 31, HLEG[1]); PF.px(p, 12.5, 26, HLEG[2]);
  }
  const b = (x, y) => [x + lean, y + (x > 9 ? lean * 0.4 : 0)];
  PF.poly(p, [b(2.5, 21), b(5.5, 15.5), b(11.5, 13.5), b(15.5, 15.5), b(14, 20.5), b(8.5, 22.5)], HERON, { vShade: 0.45 });   // the body
  PF.poly(p, [b(3.5, 20.5), b(6.5, 16.5), b(11.5, 15.8), b(11, 19.6), b(6, 21.6)], HERON.slice(0, 3), { vShade: 0.3 });   // the folded wing
  PF.line(p, ...b(2.5, 21), ...b(5, 22), '#14161c'); PF.line(p, ...b(3, 20), ...b(1, 22.5), '#14161c');   // black flight feathers at the tail
  const nx = 14 + lean, ny = 15 + lean * 0.4;
  if (f === 0) {   // the neck in an easy S, the head up
    PF.capsule(p, nx, ny, 12.8, 11, 1.5, 1.3, HNECK); PF.capsule(p, 12.8, 11, 14.6, 7.5, 1.3, 1.2, HNECK);
    PF.px(p, 13.3, 12.5, HERON[1]); PF.px(p, 13.4, 10, HERON[1]);
    heronHead(p, 15.5, 6.2, 22.5, 7);
  } else if (f === 1) {   // drawn right back into a tight S, the head low over the shoulders, the beak level
    PF.capsule(p, nx, ny, 16, 12, 1.5, 1.3, HNECK); PF.capsule(p, 16, 12, 12.6, 10.4, 1.3, 1.2, HNECK);
    PF.px(p, 15.4, 13, HERON[1]);
    heronHead(p, 12.2, 10, 18, 10.4);
  } else if (f === 2) {   // flung straight out
    PF.capsule(p, nx, ny, 20, 13.4, 1.5, 1.1, HNECK);
    PF.px(p, 17, 14.6, HERON[1]); PF.px(p, 19, 14.2, HERON[1]);
    heronHead(p, 21, 13, 25.8, 13.6);
  } else {   // swallowing: the head thrown up, a lump going down the throat
    PF.capsule(p, nx, ny, 14.6, 8, 1.5, 1.2, HNECK);
    PF.ellipse(p, 14.6, 11, 1.9, 1.4, HNECK);
    heronHead(p, 15.2, 6.4, 17.5, 0.8, true);
  }
  return PF.outline(p, { ink: '#0a0c12' });
}

// Пустынный гриф: broad dark wings with fingered tips, a pale ruff, a bald red head with a hooked beak; seen from below as
// it glides (wings rise and fall slowly), and with its wings swept up and back as it dives
const VULT = ['#1c100a', '#36200f', '#54341c', '#76502c', '#9a7044'], RUFF = ['#9c8c74', '#cfc2a6', '#f0e6d2'], BALD = ['#6a2422', '#a8443a', '#da7a66'];
function vultureHead(p, cx, cy) {
  PF.ellipse(p, cx, cy - 2, 3, 1.7, RUFF, { bias: 0.4 });   // the ruff of pale down round its neck
  PF.ellipse(p, cx, cy - 4.4, 1.7, 1.6, BALD, { rim: false, bias: 0.4 });   // the bald head
  PF.px(p, cx - 1, cy - 4.8, '#1a0a08'); PF.px(p, cx + 1, cy - 4.8, '#1a0a08');   // eyes
  PF.px(p, cx, cy - 3.2, RUFF[1]); PF.px(p, cx, cy - 2.4, VULT[1]);   // the hooked beak, dark at the tip
}
function mkRaven(f, seer) {   // Чёрный ворон: wings up, level, down, and (3) a dive with the wings swept back; faces right.
  // Вещие вороны: gold eyes and a gold glint on the wing
  const p = PF.create(18, 14);
  const ink = ['#06050c', '#13111e', '#242036', '#3a3656'], sheen = seer ? R.gold[2] : '#4a4a86';
  const dive = f === 3, b = dive ? 1 : [0, -0.5, 0.5][f];
  PF.poly(p, dive ? [[5, 7 + b], [0.5, 4.5 + b], [0.5, 7.5 + b], [5, 9 + b]] : [[6, 7 + b], [1, 6 + b], [0.5, 8.5 + b], [6, 9.5 + b]], ink, { vShade: 0.5 });   // wedge tail
  if (f === 2) PF.poly(p, [[8, 8 + b], [6, 13 + b], [8.5, 12.5 + b], [10.5, 8.5 + b]], ink.slice(0, 3));   // the far wing on the downstroke
  PF.ellipse(p, 8.6, 8 + b, 4, 2.7, ink);   // body
  PF.ellipse(p, 12.6, 6 + b + (dive ? 1.2 : 0), 2.4, 2.2, ink);   // head
  PF.line(p, 14.2, 6.2 + b + (dive ? 1.4 : 0), 16.6, 7 + b + (dive ? 2 : 0), '#5a5868');   // beak
  PF.px(p, 15, 6.2 + b + (dive ? 1.4 : 0), '#2a2834');
  const wings = [
    [[7.5, 7], [4, 0.5], [7, 0.5], [11, 6.5]],
    [[7.5, 7], [1.5, 4.5], [3, 6.8], [11, 7.6]],
    [[8, 7.5], [6.5, 13.5], [9, 13], [11, 8]],
    [[7, 7.5], [1.5, 3.8], [3.5, 5], [11, 7.4]],
  ][f];
  PF.poly(p, wings.map(([x, y]) => [x, y + b]), ink, { vShade: 0.35 });
  PF.line(p, wings[0][0] + 0.5, wings[0][1] + b, wings[1][0] * 0.6 + wings[0][0] * 0.4, wings[1][1] * 0.6 + wings[0][1] * 0.4 + b, sheen);   // the sheen on the wing's edge
  PF.outline(p, { ink: '#020106' });
  PF.px(p, 13, 5.4 + b + (dive ? 1.2 : 0), seer ? '#ffd860' : '#ffffff');   // eye
  return p;
}
// Воздушный змей: a paper diamond kite seen from below, four panels (red, gold, blue, red) on a cross of thin sticks, the
// paper bellied a little by the wind (three frames: the corners give and the tip swings). Драконий змей: a round kite
// painted as a dragon's face, red with gold horns at the top, white glaring eyes, black brows and a fanged mouth
function mkKite(f, dragon) {
  const p = PF.create(16, 17), sw = [0, 0.6, -0.6][f], cx = 8;
  const RED = ['#5a0e14', '#a8202a', '#e0423e', '#ff8a6e'], GLD = ['#6a3a0a', '#c07a14', '#f0b62e', '#ffe48a'], BLU = ['#0e1a4e', '#1f3a96', '#3a6ad8', '#8ab4ff'];
  if (!dragon) {
    const T = [cx, 0.5], Rr = [14.5, 5.5 + sw * 0.4], B = [cx + sw, 16], Lf = [1.5, 5.5 - sw * 0.4], C = [cx + sw * 0.2, 5.8];
    PF.poly(p, [T, C, Lf], RED, { vShade: 0.4 });
    PF.poly(p, [T, Rr, C], GLD, { vShade: 0.4 });
    PF.poly(p, [Lf, C, B], BLU, { vShade: 0.5 });
    PF.poly(p, [C, Rr, B], RED, { vShade: 0.5 });
    PF.line(p, T[0], T[1] + 0.5, B[0], B[1] - 0.5, '#3a2414');   // the spine stick
    PF.line(p, Lf[0] + 0.5, Lf[1], Rr[0] - 0.5, Rr[1], '#3a2414');   // the cross stick
    PF.px(p, cx - 2, 3.2, '#ffd0c0'); PF.px(p, cx + 2.5, 3.6, '#fff6c8');   // the light through the paper near the top
    return PF.outline(p, { color: '#1a0808' });
  }
  PF.ellipse(p, cx, 9, 6.6, 6.4 + sw * 0.15, RED, { bias: 0.35 });   // the face
  for (const g of [-1, 1]) {
    PF.poly(p, [[cx + g * 2.5, 4], [cx + g * (6.5 + sw * 0.3), 0.3], [cx + g * 5.5, 5.5]], GLD, { vShade: 0.3 });   // horns
    PF.line(p, cx + g * 1.6, 6.6, cx + g * 4.6, 5.6 - (g > 0 ? 0 : 0), '#1a0606');   // the brow, scowling down to the middle
    PF.ellipse(p, cx + g * 3, 8.2, 1.6, 1.3, ['#c8c0b0', '#ffffff']);   // the eye
    PF.px(p, cx + g * 3, 8.3, '#100404');
    PF.line(p, cx + g * 6.2, 10.5, cx + g * 7.8, 11.5 + sw * 0.5, GLD[2]);   // whiskers out to the sides
  }
  PF.px(p, cx - 1, 10.2, '#3a0606'); PF.px(p, cx + 1, 10.2, '#3a0606');   // nostrils
  PF.line(p, cx - 3.5, 12.6, cx + 3.5, 12.6, '#200404'); PF.line(p, cx - 2.5, 13.4, cx + 2.5, 13.4, '#5a0e14');   // the mouth
  PF.px(p, cx - 2.5, 13.2, '#ffffff'); PF.px(p, cx + 2.5, 13.2, '#ffffff');   // fangs
  PF.px(p, cx, 3.8, GLD[3]);   // a gold mark on the brow
  return PF.outline(p, { color: '#1a0404' });
}
function mkVulture(f) {
  const p = PF.create(36, 19), cx = 18, cy = 9, wy = [-3, -1.5, 1.5, -0.5][f];
  const wing = sg => {
    const X = x => cx + sg * x;
    PF.poly(p, [[X(2.5), cy - 1], [X(8), cy - 3 + wy * 0.4], [X(13.5), cy - 2.5 + wy], [X(15), cy + 0.5 + wy], [X(11), cy + 3 + wy * 0.5],
      [X(7), cy + 3.5 + wy * 0.2], [X(4), cy + 3], [X(2.5), cy + 2]], VULT, { vShade: 0.8 });
    PF.line(p, X(3), cy - 1, X(13.5), cy - 2.5 + wy, VULT[3]);   // the lighter coverts along the leading edge
    for (let i = 0; i < 4; i++) PF.line(p, X(13.5), cy - 1.5 + wy + i * 0.7, X(17), cy - 3 + wy + i * 1.6, i % 2 ? VULT[1] : VULT[2]);   // fingered tips
    for (let i = 0; i < 3; i++) PF.px(p, X(6 + i * 2.2), cy + 3 + wy * 0.3, VULT[0]);   // the ragged trailing edge
  };
  wing(-1); wing(1);
  PF.poly(p, [[cx - 2, cy + 3.5], [cx + 2, cy + 3.5], [cx + 1.6, cy + 7.5], [cx - 1.6, cy + 7.5]], VULT.slice(0, 4), { vShade: 0.6 });   // tail fan
  PF.ellipse(p, cx, cy + 1, 3, 3.8, VULT, { bias: 0.45 });   // body
  PF.px(p, cx - 1, cy + 4.6, RUFF[0]); PF.px(p, cx + 1, cy + 4.6, RUFF[0]);   // feet tucked under
  vultureHead(p, cx, cy);
  return PF.outline(p, { color: '#120804' });
}
function mkVultureDive() {
  const p = PF.create(22, 20), cx = 11, cy = 11;
  for (const sg of [-1, 1]) {   // wings swept up and back, nearly closed
    const X = x => cx + sg * x;
    PF.poly(p, [[X(2), cy - 1], [X(6), cy - 5], [X(9.5), cy - 9], [X(8.5), cy - 5], [X(6), cy - 1], [X(3), cy + 2]], VULT, { vShade: -0.6 });
    PF.line(p, X(2.5), cy - 1, X(9.5), cy - 9, VULT[3]);
    PF.px(p, X(9), cy - 8, VULT[0]); PF.px(p, X(8), cy - 6, VULT[1]);
  }
  PF.ellipse(p, cx, cy + 1.5, 2.8, 4, VULT, { bias: 0.45 });
  PF.poly(p, [[cx - 1.5, cy + 5], [cx + 1.5, cy + 5], [cx + 1, cy + 8], [cx - 1, cy + 8]], VULT.slice(0, 3));
  PF.px(p, cx - 1, cy + 6, RUFF[1]); PF.px(p, cx + 1, cy + 6, RUFF[1]);   // talons out
  vultureHead(p, cx, cy);
  return PF.outline(p, { color: '#120804' });
}
// Падаль: a vulture down on the sand at its meal, side on and facing right, hunched, the wings half spread over its back
// (mantling), the bald head down in a peck (0) or up, looking round (1); drawn on the canvas of the flying bird so its
// feet stay where the shadow is
function mkVultureFeed(f) {
  const p = PF.create(36, 19), up = f === 1;
  PF.poly(p, [[11, 11], [5, 13.5], [4.5, 15.5], [11, 14]], VULT.slice(0, 4), { vShade: 0.5 });   // the tail, low behind
  PF.poly(p, [[10, 10], [7, 4], [13, 1.5], [20, 3], [23, 8], [18, 9]], VULT.slice(0, 3), { vShade: 0.7 });   // the far wing, mantled over the meal, in shadow
  for (let i = 0; i < 4; i++) PF.line(p, 19 + i * 0.8, 3 + i * 0.6, 22 + i * 0.9, 1 + i * 1.4, i % 2 ? VULT[0] : VULT[1]);   // its fingered tips
  PF.ellipse(p, 16, 11.5, 6.5, 4.2, VULT, { bias: 0.45 });   // body
  PF.poly(p, [[11, 9.5], [9, 5.5], [14, 4], [19, 6.5], [20, 10.5], [15, 12]], VULT.slice(1), { vShade: 0.6 });   // the near wing
  for (let i = 0; i < 3; i++) PF.px(p, 10 + i * 1.6, 5 + i * 0.4 + (i % 2), VULT[0]);   // ragged feather ends
  PF.line(p, 9.5, 6, 18.5, 6.5, VULT[4]); PF.line(p, 10, 7, 17.5, 7.5, VULT[3]);   // the lighter coverts along the edge
  PF.line(p, 14, 15, 13.5, 18, RUFF[0]); PF.line(p, 17.5, 15, 18, 18, RUFF[0]);   // legs
  PF.px(p, 12.5, 18, RUFF[1]); PF.px(p, 19, 18, RUFF[1]);   // toes
  const hx = up ? 25 : 26.5, hy = up ? 6.5 : 14.5;
  PF.ellipse(p, 21.5, 9.5, 2.6, 2, RUFF, { bias: 0.4 });   // the ruff at the base of the neck
  PF.line(p, 22.5, 9.5, hx - 1, hy, BALD[1]);   // the bare neck
  PF.ellipse(p, hx, hy, 1.9, 1.6, BALD, { rim: false, bias: 0.4 });   // the bald head
  PF.px(p, hx + 0.5, hy - 0.8, '#1a0a08');   // eye
  PF.line(p, hx + 1.5, hy + (up ? 0 : 0.5), hx + 3, hy + (up ? 1 : 1.5), RUFF[1]);   // the hooked beak
  PF.px(p, hx + 3, hy + (up ? 1 : 1.5), VULT[1]);
  return PF.outline(p, { color: '#120804' });
}
// Падаль: what a troll (1, larger) or a boar or scorpion (0) leaves on the dunes: a heap of dark hide with the pale ribs
// showing through, a leg bone and a skull at one end
const HIDE = ['#22140f', '#46302a', '#6a4c40', '#8c6c5c'];
function mkCarrion(f) {
  const k = f === 1 ? 1.3 : 1, w = Math.round(24 * k), h = Math.round(12 * k), p = PF.create(w, h), cx = w / 2, cy = h * 0.6;
  PF.ellipse(p, cx, cy, 8 * k, 3.6 * k, HIDE, { bias: 0.35 });   // the hide
  for (let i = 0; i < 4; i++) {   // ribs arching out of it
    const x = cx - 4 * k + i * 2.4 * k;
    PF.line(p, x, cy - 3 * k, x - 0.6, cy + 1.5 * k, R.bone[2]);
    PF.px(p, x, cy - 3 * k, R.bone[3]);
  }
  PF.line(p, cx - 5 * k, cy - 2.6 * k, cx + 4 * k, cy - 3.2 * k, R.bone[1]);   // the spine along the top
  PF.capsule(p, cx + 5 * k, cy + 2.4 * k, cx + 10 * k, cy + 3 * k, 0.7, 0.9, R.bone);   // a leg bone lying out
  PF.ellipse(p, cx - 9 * k, cy - 0.5, 2.6 * k, 2 * k, R.bone, { bias: 0.4 });   // the skull
  PF.px(p, cx - 9.5 * k, cy - 0.8, R.bone[0]); PF.px(p, cx - 11 * k, cy + 0.6, R.bone[1]);   // its eye and jaw
  return PF.outline(p, { color: '#2a1806' });
}

// Падающая звезда: the shard it leaves, a five-pointed star of pale crystal with a white heart, cut facets catching the light
const SHARD = ['#1f3c6a', '#3f78b8', '#8cc8f0', '#d8f0ff', '#ffffff'];
function mkStarShard() {
  const p = PF.create(15, 15), pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.9 : 6.8; pts.push([7.5 + Math.cos(a) * r, 7.8 + Math.sin(a) * r]); }
  PF.poly(p, pts, SHARD, { sideShade: -0.7, vShade: 0.5 });
  PF.line(p, 7.5, 2, 7.5, 7.5, SHARD[3]); PF.line(p, 3, 6.5, 7, 8, SHARD[3]);   // facet edges in the light
  PF.px(p, 7, 7, '#ffffff'); PF.px(p, 8, 7, '#ffffff'); PF.px(p, 7, 8, SHARD[4]); PF.px(p, 6, 4, '#ffffff');
  return PF.outline(p, { color: '#0c1a36' });
}

// the same chest with its lid thrown back: dark underside of the lid, a heap of gold shining inside
function mkChestOpen() {
  const p = PF.create(18, 19);
  PF.box(p, 1.5, 1, 15, 6, R.wood.slice(0, 3), { r: 1.5 });   // the lid, seen from below
  PF.line(p, 3, 5.5, 15, 5.5, R.wood[0]);
  for (const x of [3, 14]) PF.box(p, x - 1, 1, 2.2, 6, R.steel.slice(0, 3), { r: 0.5 });
  PF.box(p, 1, 9, 16, 9, R.wood, { r: 1 });   // the body
  PF.ellipse(p, 9, 9.2, 6.6, 2.8, R.gold, { bias: 0.45 });   // gold heaped over the brim
  for (const [x, y] of [[6, 8], [10, 7], [12, 9], [8, 9], [5, 10]]) PF.px(p, x, y, R.gold[3]);
  PF.px(p, 9, 7, '#ffffff'); PF.px(p, 11, 8, R.gold[0]); PF.px(p, 7, 10, R.gold[1]);
  for (const x of [3, 14]) PF.box(p, x - 1, 9.5, 2.2, 8.5, R.steel, { r: 0.5 });
  PF.line(p, 2, 14, 15, 14, R.wood[1]);
  PF.box(p, 7.5, 11, 3, 3.4, R.gold, { r: 0.8 });
  PF.px(p, 9, 12.5, R.gold[0]);
  return PF.outline(p);
}

// Сундук стража: a broader chest of dark oak bound in iron, gold corner caps, studs on the bands, a heavy gold lock
// with a green guardian's rune glowing on it
function mkChestBig() {
  const p = PF.create(24, 18), oak = ['#1a0e08', '#3a2010', '#5c3418', '#82512a', '#a8723c'];
  PF.box(p, 1, 7, 22, 10, oak, { r: 1 });
  PF.box(p, 1, 1, 22, 7, oak, { r: 3 });
  PF.line(p, 2, 8, 22, 8, oak[0]);
  for (const x of [4, 12, 20]) { PF.box(p, x - 1.2, 1, 2.6, 16, R.steel, { r: 0.5 }); for (const y of [3, 11, 15]) PF.px(p, x, y, R.steel[4]); }
  for (const [x, y] of [[1.5, 14.5], [21.5, 14.5], [1.5, 2.5], [21.5, 2.5]]) PF.box(p, x - 1, y - 1.5, 2.5, 3, R.gold, { r: 0.6 });
  PF.line(p, 2, 12.5, 22, 12.5, oak[1]);
  PF.box(p, 9.5, 5.5, 5, 6, R.gold, { r: 1 });
  PF.px(p, 12, 8, '#7cff8a'); PF.px(p, 12, 9, '#2fbb4c'); PF.px(p, 11, 8, '#2fbb4c'); PF.px(p, 13, 8, '#2fbb4c'); PF.px(p, 12, 7, '#2fbb4c');
  PF.px(p, 10, 6, R.gold[3]);
  return PF.outline(p);
}
function mkChestBigOpen() {
  const p = PF.create(24, 22), oak = ['#1a0e08', '#3a2010', '#5c3418', '#82512a', '#a8723c'];
  PF.box(p, 1.5, 1, 21, 7, oak.slice(0, 3), { r: 2 });   // the lid, seen from below
  PF.line(p, 3, 6.5, 21, 6.5, oak[0]);
  for (const x of [4, 12, 20]) PF.box(p, x - 1.2, 1, 2.6, 7, R.steel.slice(0, 3), { r: 0.5 });
  PF.box(p, 1, 10, 22, 11, oak, { r: 1 });   // the body
  PF.ellipse(p, 12, 10.4, 9.4, 3.4, R.gold, { bias: 0.45 });   // a heap of gold over the brim
  for (const [x, y] of [[6, 9], [9, 8], [14, 8], [17, 10], [11, 10], [7, 11], [15, 11]]) PF.px(p, x, y, R.gold[3]);
  PF.px(p, 12, 7, '#ffffff'); PF.px(p, 16, 9, R.gold[0]); PF.px(p, 8, 10, R.gold[1]);
  for (const x of [4, 12, 20]) { PF.box(p, x - 1.2, 11, 2.6, 10, R.steel, { r: 0.5 }); PF.px(p, x, 18, R.steel[4]); }
  for (const x of [1.5, 21.5]) PF.box(p, x - 1, 17, 2.5, 3, R.gold, { r: 0.6 });
  PF.line(p, 2, 16, 22, 16, oak[1]);
  PF.box(p, 9.5, 13, 5, 5, R.gold, { r: 1 }); PF.px(p, 12, 15, '#2fbb4c'); PF.px(p, 12, 14.5, '#7cff8a');
  return PF.outline(p);
}

function mkCompass() {
  const p = PF.create(14, 14);
  PF.ellipse(p, 7, 7, 6.2, 6.2, R.gold);
  PF.ellipse(p, 7, 7, 4.4, 4.4, R.cape, { flat: 0.3, rim: false });
  PF.poly(p, [[7, 2.5], [8.2, 5.8], [11.5, 7], [8.2, 8.2], [7, 11.5], [5.8, 8.2], [2.5, 7], [5.8, 5.8]], R.blue, { bias: 0.6, rim: false });
  PF.px(p, 7, 7, '#ffffff'); PF.px(p, 6, 6, R.blue[4]); PF.px(p, 3, 3, R.gold[3]);
  return PF.outline(p);
}

function mkCoin(f) {
  const p = PF.create(9, 9);
  const rx = [3.8, 2.6, 1.2, 2.6][f];
  PF.ellipse(p, 4.5, 4.5, rx, 3.8, R.gold, { bias: 0.5 });
  if (rx > 2) { PF.line(p, 4, 2, 4, 6, R.gold[1]); PF.px(p, 3, 3, R.gold[3]); }
  return PF.outline(p, { ink: '#3a1a00', amount: 0.6 });
}

function mkBolt() {
  const p = PF.create(11, 11);
  PF.ellipse(p, 5.5, 5.5, 4.6, 4.6, R.arcane, { rim: false, bias: 0.55 });
  PF.ellipse(p, 5, 5, 2, 2, R.arcane.slice(3), { rim: false });
  for (const [x, y] of [[5, 0], [5, 10], [0, 5], [10, 5]]) PF.px(p, x, y, R.arcane[3]);
  return p;
}

function mkAxe() {
  const p = PF.create(15, 15);
  PF.capsule(p, 2.5, 13.5, 10, 3.5, 1, 1, R.wood);
  PF.poly(p, [[7, 3.5], [10, 0.5], [13.5, 0.5], [14.5, 5], [13.5, 10], [10.5, 8], [8.5, 6]], R.steel, { vShade: 0.9 });
  PF.line(p, 13, 1, 14, 4, R.steel[4]); PF.line(p, 14, 5, 13, 9, R.steel[3]); PF.px(p, 11, 4, R.steel[1]);
  PF.px(p, 9, 4, R.leather[3]); PF.px(p, 10, 5, R.leather[2]);
  return PF.outline(p);
}

// Боевой молот: an iron head with a brass collar on a long ash haft, grip wrapped in leather (head up, grip at the bottom)
const QUAKE_IRON = ['#141826', '#262c44', '#3a4260', '#5e6a8c', '#8c98b8'];
function mkHammer(big) {
  const W = big ? 13 : 11, H = big ? 20 : 17, p = PF.create(W, H), cx = (W - 1) / 2, hh = big ? 7 : 6;
  const head = big ? QUAKE_IRON : R.steel;
  PF.capsule(p, cx, hh, cx, H - 2, 1, 1, R.wood);   // the haft
  PF.line(p, cx + 1, hh + 2, cx + 1, H - 3, R.wood[1]);
  for (let y = H - 6; y < H - 1; y += 2) PF.line(p, cx - 1, y, cx + 1, y, R.leather[2]);   // the wrapped grip
  PF.px(p, cx, H - 1, R.gold[2]);   // pommel
  PF.box(p, 0.5, 0.5, W - 1, hh, head, { r: 0.6, flat: 0.45 });   // the head
  PF.line(p, 1, 1, W - 3, 1, head[4]);   // its lit top edge
  PF.line(p, 1, hh - 1, W - 2, hh - 1, head[1]);   // and the shadowed underside
  PF.box(p, cx - 1.5, hh - 0.5, 3, 2, R.gold, { r: 0.3, rim: false, flat: 0.7 });   // brass collar round the socket
  PF.px(p, cx, 2, R.gold[3]); PF.px(p, cx, 3, R.gold[1]);   // a rivet through the head
  if (big) {   // Раскол земли: glowing cracks run through the head
    for (const [x, y] of [[2, 2], [2, 3], [3, 4], [9, 2], [10, 3], [10, 4], [11, 5]]) PF.px(p, x, y, R.ember[3]);
    PF.px(p, 3, 3, R.ember[4]); PF.px(p, 10, 2, R.ember[2]);
  }
  return PF.outline(p);
}

function mkBlade() {
  const p = PF.create(11, 13);
  PF.poly(p, [[5.5, 0], [10, 6], [5.5, 12.5], [1, 6]], R.ice, { sideShade: -0.8, vShade: 0.6 });
  PF.line(p, 5, 3, 5, 9, R.ice[4]); PF.px(p, 4, 6, R.ice[4]); PF.px(p, 6, 6, R.ice[4]);
  return PF.outline(p, { ink: '#0b2340', amount: 0.6 });
}

function starPts(cx, cy, R, r, n = 5, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return pts;
}
function mkSpear(big) {
  const p = PF.create(big ? 23 : 17, big ? 9 : 7);
  const cy = (p.h - 1) / 2, L = p.w - 1;
  PF.capsule(p, 1, cy, L - (big ? 7 : 5), cy, big ? 1 : 0.7, big ? 1 : 0.7, R.ice, { rim: false });
  PF.poly(p, [[L - (big ? 8 : 6), cy - (big ? 3.4 : 2.4)], [L, cy], [L - (big ? 8 : 6), cy + (big ? 3.4 : 2.4)], [L - (big ? 6.5 : 5), cy]], R.ice, { bias: 0.55 });
  PF.line(p, L - (big ? 6 : 4.5), cy, L - 1, cy, '#ffffff');
  for (const x of [3, 6]) PF.px(p, x, cy - 1, R.ice[3]);
  if (big) { PF.poly(p, [[2, cy - 3.5], [5, cy], [2, cy + 3.5]], R.ice, { rim: false }); PF.px(p, 9, cy - 2, '#ffffff'); PF.px(p, 12, cy + 2, R.ice[4]); }
  return PF.outline(p, { ink: '#0c1a33' });
}

function mkThorns(f) {
  const p = PF.create(28, 18);
  const vine = ['#1c1410', '#3a2a1c', '#5a4428', '#7a6236'], grow = [0.55, 1, 0.85][f];
  const cx = 14, cy = 11;
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2 + 0.4, L = (7 + (k % 2) * 4) * grow;
    const x1 = cx + Math.cos(a) * L, y1 = cy + Math.sin(a) * L * 0.55 - (k % 3) * 1.5 * grow;
    const mx = (cx + x1) / 2 + Math.sin(a) * 2, my = (cy + y1) / 2 - 2.5 * grow;
    PF.capsule(p, cx, cy, mx, my, 1.1, 0.9, vine, { rim: false });
    PF.capsule(p, mx, my, x1, y1, 0.9, 0.6, vine, { rim: false });
    PF.px(p, mx + 1, my - 1, R.bone[3]); PF.px(p, x1, y1 - 1, R.bone[4]);
    if (k % 2 && grow > 0.8) PF.ellipse(p, mx - 1, my + 1, 1.3, 1, R.leaf, { rim: false });
  }
  if (f === 1) { PF.px(p, cx + 3, cy - 4, R.red[3]); PF.px(p, cx - 5, cy - 2, R.red[2]); }
  PF.ellipse(p, cx, cy, 2.4, 1.6, vine, { rim: false });
  return PF.outline(p, { ink: '#0c0806', amount: 0.85 });
}

// a rune traced on the ground, seen at a slant: a ring with four notches and a branching glyph inside.
// Frame 0 is still being drawn (dim); in 1–3 it glows and a bright spot runs round the ring
function mkRuneMark(f, gold) {
  const p = PF.create(23, 13), cx = 11, cy = 6, rx = 9.6, ry = 4.9;
  const C = gold ? R.starG : R.arcane, dim = f === 0;
  for (let i = 0; i < 80; i++) {
    const a = i / 80 * Math.PI * 2, hot = !dim && Math.abs(((i / 80 - (f - 1) / 3 + 1) % 1) - 0.5) > 0.42;
    PF.px(p, Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), dim ? C[1] : hot ? C[4] : C[2]);
  }
  for (const a of [0.25, 1.82, 3.39, 4.96]) {   // notches just outside the ring
    const x = Math.round(cx + Math.cos(a) * (rx + 1.4)), y = Math.round(cy + Math.sin(a) * (ry + 1));
    PF.px(p, x, y, dim ? C[0] : C[1]);
  }
  const g = dim ? C[1] : C[3], tip = dim ? C[2] : C[4];
  PF.line(p, cx, cy - 3, cx, cy + 3, g);          // the stem
  PF.line(p, cx - 1, cy - 1, cx - 3, cy - 3, g);  // a branch up and left
  PF.line(p, cx + 1, cy, cx + 4, cy - 2, g);      // a branch up and right
  PF.line(p, cx - 1, cy + 2, cx - 3, cy + 2, g);  // a foot
  PF.px(p, cx, cy - 3, tip); PF.px(p, cx + 4, cy - 2, tip); PF.px(p, cx - 3, cy - 3, tip);
  if (gold) { PF.px(p, cx + 3, cy + 2, C[3]); PF.px(p, cx - 5, cy, C[2]); PF.px(p, cx + 6, cy + 1, C[2]); }
  return p;
}

// Кристальная призма: a six-sided crystal pointed at both ends, turning slowly in the air (four frames make a sixth of a
// turn, which loops). Each face is shaded by where it faces, light from the upper left; on the rainbow one the colours
// run round the faces and down the length
const hexOf = (h, s, l) => {   // hsl (degrees, 0–1, 0–1) to #rrggbb for PF
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const c = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0');
  return '#' + c(0) + c(8) + c(4);
};
const RAINBOW = [0, 32, 55, 130, 205, 275].map(h => [0.3, 0.5, 0.66, 0.8, 0.93].map(l => hexOf(h, 0.8, l)));
// Фонарь душ: a little iron lantern with a ring to hang it by, a cap, glass panes between two posts and a pale blue soul
// flame inside that leans and stretches from frame to frame. Негасимый фонарь: brass, and the flame burns a deeper blue
const SOUL_FL = ['#2c6fb0', '#5fb4f0', '#a8e6ff', '#ffffff'], SOUL_FIRE = ['#2a3cc8', '#4f7dff', '#9cc4ff', '#f4f8ff'];
const LAMP_IRON = ['#16161f', '#34364a', '#5c6078', '#9296ae'], LAMP_BRASS = ['#2a1a0c', '#6a4a22', '#b08a3c', '#f0d27a'];
// the lantern as an icon (16x16), drawn a size up: ring, cap, glass with a cross bar, a teardrop flame, base and feet
function lampIcon(p, M, F, G) {
  const px = (x, y, c) => PF.px(p, x, y, c);
  px(8, 0, M[3]); px(9, 0, M[2]); px(7, 1, M[2]); px(10, 1, M[1]); px(8, 2, M[2]); px(9, 2, M[1]);   // the ring
  for (let x = 6; x <= 11; x++) px(x, 3, x === 7 ? M[3] : M[2]);   // the cap
  for (let x = 5; x <= 12; x++) px(x, 4, x === 6 ? M[3] : M[1]);
  for (let x = 4; x <= 13; x++) px(x, 5, x === 5 ? M[3] : M[1]);   // its brim
  for (let y = 6; y <= 12; y++) { px(4, y, M[2]); px(13, y, M[0]); for (let x = 5; x <= 12; x++) px(x, y, G); }   // posts and glass
  px(5, 6, '#5a7890'); px(5, 7, '#3e5a72');   // a gleam on the glass
  for (const [x, y, c] of [[8, 6, F[1]], [9, 7, F[1]], [8, 7, F[2]], [7, 8, F[1]], [8, 8, F[2]], [9, 8, F[2]], [10, 8, F[1]], [7, 9, F[2]], [8, 9, F[3]], [9, 9, F[3]], [10, 9, F[2]],
    [7, 10, F[1]], [8, 10, F[3]], [9, 10, F[2]], [10, 10, F[1]], [8, 11, F[1]], [9, 11, F[1]], [7, 11, F[0]], [10, 11, F[0]]]) px(x, y, c);   // the flame
  for (let x = 4; x <= 13; x++) px(x, 13, x === 5 ? M[3] : M[1]);   // the base
  for (let x = 5; x <= 12; x++) px(x, 14, M[0]);
  px(5, 15, M[0]); px(12, 15, M[0]);
}
function mkSoulLamp(f, evo) {
  const p = PF.create(9, 13), M = evo ? LAMP_BRASS : LAMP_IRON, F = evo ? SOUL_FIRE : SOUL_FL, G = evo ? '#1c1e4a' : '#163048';
  const px = (x, y, c) => PF.px(p, x, y, c);
  px(3, 0, M[2]); px(4, 0, M[3]); px(5, 0, M[2]); px(2, 1, M[1]); px(6, 1, M[1]); px(3, 2, M[1]); px(4, 2, M[2]); px(5, 2, M[1]);   // the ring
  for (let x = 2; x <= 6; x++) px(x, 3, x === 3 ? M[3] : M[2]);   // the cap
  for (let x = 1; x <= 7; x++) px(x, 4, x === 2 ? M[3] : M[1]);   // its brim
  for (let y = 5; y <= 9; y++) { px(1, y, M[1]); px(7, y, M[0]); for (let x = 2; x <= 6; x++) px(x, y, G); }   // the posts and the glass
  px(2, 5, '#5a7890');   // a gleam on the glass
  const lean = [0, 1, 0, -1][f % 4], tall = f % 4 === 2;   // the flame: a tip that leans, a body, a white heart
  if (tall) px(4, 5, F[1]);
  px(4 + lean, 6, F[1]);
  px(3, 7, F[1]); px(4, 7, F[2]); px(5, 7, F[1]);
  px(3, 8, F[2]); px(4, 8, F[3]); px(5, 8, F[2]);
  px(4, 9, F[1]); px(3, 9, F[0]); px(5, 9, F[0]);
  for (let x = 1; x <= 7; x++) px(x, 10, x === 2 ? M[3] : M[1]);   // the base
  for (let x = 2; x <= 6; x++) px(x, 11, M[0]);
  px(2, 12, M[0]); px(6, 12, M[0]);   // its feet
  return PF.outline(p, { ink: evo ? '#140a04' : '#0a0a12', amount: 0.6 });
}

// Серебряная нить: a silver peg (gold for the Поющая сеть) for the ground: a ring for a head, a collar the thread is tied
// round, a short shaft going down into the earth (drawn with its tip at the bottom row but one)
function mkPeg(evo) {
  const p = PF.create(9, 15), M = evo ? ['#3a2008', R.gold[1], R.gold[2], R.gold[3], '#fff6d0'] : R.steel, TH = evo ? '#ffe9a8' : '#eef4ff';
  const px = (x, y, c) => PF.px(p, x, y, c);
  px(3, 1, M[3]); px(4, 1, M[4]); px(5, 1, M[3]);   // the ring, lit from the upper left
  px(2, 2, M[4]); px(6, 2, M[2]); px(2, 3, M[3]); px(6, 3, M[1]); px(2, 4, M[3]); px(6, 4, M[1]);
  px(3, 5, M[2]); px(4, 5, M[1]); px(5, 5, M[1]);
  px(3, 6, TH); px(4, 6, '#ffffff'); px(5, 6, TH); px(2, 7, TH); px(1, 8, TH);   // the collar, the thread wound round it, a loose end
  px(3, 7, M[2]); px(4, 7, M[3]); px(5, 7, M[1]);
  for (let y = 8; y <= 12; y++) { px(4, y, M[y < 11 ? 3 : 2]); if (y < 11) px(5, y, M[1]); if (y < 10) px(3, y, M[2]); }   // the shaft, narrowing
  px(4, 13, M[1]);
  return PF.outline(p, { ink: evo ? '#1a0c02' : '#0c0c18', amount: 0.7 });
}

function mkPrism(f, rainbow) {
  const p = PF.create(9, 15), cx = 4.5, my = 5.5, top = 0, bot = 15, R0 = 4.3, th = f * Math.PI / 12, F = Math.PI / 3;
  for (let y = 0; y < 15; y++) for (let x = 0; x < 9; x++) {
    const yc = y + 0.5, hw = yc < my ? R0 * (yc - top) / (my - top) : R0 * (bot - yc) / (bot - my);
    const u = (x + 0.5 - cx) / Math.max(0.01, hw);
    if (hw < 0.5 || Math.abs(u) > 1.08) continue;
    const al = Math.asin(Math.max(-1, Math.min(1, u))), k = Math.round((al + th) / F), n = k * F - th;   // the face here and its normal
    const edge = Math.abs((al + th) / F - k) > 0.42;   // close to the ridge between two faces
    let b = Math.cos(n + 0.7) * 0.55 + (yc < my ? 0.45 : -0.15) + 0.35;
    if (edge && yc < my) b += 0.35;
    const i = Math.max(0, Math.min(4, Math.round(b * 2.4)));
    PF.px(p, x, y, rainbow ? RAINBOW[(((k + Math.floor(y / 2.5)) % 6) + 6) % 6][Math.max(2, i)] : R.ice[i]);
  }
  PF.px(p, 3, 2, '#ffffff'); PF.px(p, 4, 1, '#ffffff');   // a glint at the tip
  return PF.outline(p, { ink: rainbow ? '#2a1650' : '#0b2340', amount: 0.6 });
}

// Сторожевой идол: a squat grey stone pillar on a mossy slab, a heavy brow over two deep sockets with embers in them,
// a long nose and a grim carved mouth, chevrons cut down its front. Каменный круг: dark basalt, the cuts run with gold.
// `ox`, `oy`: where its 13x17 box starts (the icon reuses it); `lit`: the eyes flare as it throws
const BASALT = ['#120e1a', '#262036', '#3e3652', '#625879', '#9488ac'];
function drawIdol(p, ox, oy, evo, lit) {
  const st = evo ? BASALT : R.stone, cut = evo ? R.starG : R.ember, ink = '#0c0a12';
  PF.box(p, ox + 0.5, oy + 13.5, 12, 3.5, st, { r: 0.6, flat: 0.4 });   // the slab
  PF.poly(p, [[ox + 2.5, oy + 1.2], [ox + 10.5, oy + 1.2], [ox + 11.3, oy + 14.5], [ox + 1.7, oy + 14.5]], st, { sideShade: -0.7, vShade: 0.25, bias: 0.5 });   // the pillar, a little wider at the foot
  PF.ellipse(p, ox + 6.5, oy + 1.8, 3.6, 1.6, st, { bias: 0.55, rim: false });   // its rounded crown
  PF.line(p, ox + 3, oy + 3, ox + 10, oy + 3, st[3]);   // the heavy brow catches the light...
  for (const [ex, ix] of [[3.5, 4.5], [7.5, 7.5]]) {   // ...over two deep sockets, embers in them (towards the nose)
    PF.box(p, ox + ex, oy + 4.5, 2, 2, [ink, ink], { rim: false, flat: 1 });
    PF.px(p, ox + ix, oy + 5, lit ? cut[4] : cut[2]);
    if (lit) PF.px(p, ox + ix, oy + 6, cut[3]);
  }
  PF.line(p, ox + 6, oy + 5, ox + 6, oy + 8, st[4]); PF.line(p, ox + 7, oy + 6, ox + 7, oy + 8, st[1]);   // the long nose
  PF.line(p, ox + 4, oy + 10, ox + 9, oy + 10, ink);   // a grim straight mouth
  PF.px(p, ox + 4, oy + 9, st[1]); PF.px(p, ox + 9, oy + 9, st[1]); PF.px(p, ox + 6, oy + 11, st[3]);
  for (const y of [13, 15]) { PF.px(p, ox + 4, oy + y - 1, evo ? cut[1] : st[1]); PF.px(p, ox + 5, oy + y, evo ? cut[2] : st[1]); PF.px(p, ox + 8, oy + y, evo ? cut[2] : st[1]); PF.px(p, ox + 9, oy + y - 1, evo ? cut[1] : st[1]);
    PF.px(p, ox + 6, oy + y + 0.5, evo ? cut[3] : st[0]); PF.px(p, ox + 7, oy + y + 0.5, evo ? cut[3] : st[0]); }   // chevrons cut down its front
  if (!evo) { PF.ellipse(p, ox + 2.5, oy + 15, 2.2, 1, R.moss, { rim: false }); PF.ellipse(p, ox + 9, oy + 1.2, 1.8, 0.8, R.moss, { rim: false }); PF.px(p, ox + 10, oy + 3, R.moss[1]); PF.px(p, ox + 11, oy + 16, R.moss[2]); }
  else { for (const [x, y] of [[1, 15], [11, 14], [6, 1], [7, 1], [3, 8], [10, 8]]) PF.px(p, ox + x, oy + y, cut[x === 6 ? 3 : 2]); }
}
function mkIdol(f, evo) {
  const p = PF.create(15, 19);
  drawIdol(p, 1, 1, evo, f === 1);
  return PF.outline(p, { ink: evo ? '#0a0610' : '#141424', amount: 0.6 });
}
// a stone dart, point to the right, flying flat; the evolved one has a gold point
function mkDart(evo) {
  const p = PF.create(10, 5), st = evo ? BASALT.slice(2) : R.stone.slice(2), tip = evo ? R.starG : R.ember;
  PF.poly(p, [[0.5, 1.5], [6, 1], [9.5, 2.5], [6, 4], [0.5, 3.5]], st, { sideShade: -0.6, flat: 0.3, bias: 0.55 });
  PF.px(p, 8, 2, tip[4]); PF.px(p, 7, 2, tip[3]); PF.px(p, 6, 2, tip[2]); PF.px(p, 1, 2, st[3]);
  return PF.outline(p, { ink: '#141424', amount: 0.55 });
}

// Гранёный венец: a cut shard of crystal flying point first (it is drawn turned to where it flies): the three crystal
// colours, blue, green and red, as the crystal it came from; two facets with a bright edge between them
const SHARD_TIERS = [R.blue, R.green, R.red];
function mkShard(tier, small) {
  const C = SHARD_TIERS[tier];
  if (small) {   // Княжна's burst: a splinter of it
    const p = PF.create(7, 4);
    PF.poly(p, [[0.5, 2], [2.5, 0.5], [6.5, 2]], C.slice(1), { flat: 0.8, rim: false });
    PF.poly(p, [[0.5, 2], [2.5, 3.5], [6.5, 2]], C.slice(0, 4), { flat: 0.25, rim: false });
    PF.px(p, 5, 2, '#ffffff');
    return PF.outline(p, { ink: '#141424', amount: 0.5 });
  }
  const p = PF.create(10, 5);
  PF.poly(p, [[0.5, 2.5], [3.5, 0.5], [9.5, 2.5]], C.slice(1), { flat: 0.8, rim: false });   // the upper facet, lit
  PF.poly(p, [[0.5, 2.5], [3.5, 4.5], [9.5, 2.5]], C.slice(0, 4), { flat: 0.25, rim: false });   // the lower one, in shade
  PF.line(p, 1.5, 2.5, 8.5, 2.5, C[3]); PF.px(p, 8, 2, '#ffffff'); PF.px(p, 3, 1, C[4]);
  return PF.outline(p, { ink: '#141424', amount: 0.5 });
}
// the crown floating over the hero's head: a gold band with three crystal points, the middle one taller. Самоцветная
// диадема (`evo`): a finer band with a red stone in the middle and green and blue ones either side, beads of gold between
function mkCrown(evo) {
  const p = PF.create(15, 10), G = R.gold, C = evo ? [R.green, R.red, R.blue] : [R.ice, R.ice, R.ice];
  PF.box(p, 1, 6, 13, 3, G, { bias: 0.4 });   // the band
  for (const [x, top, k] of [[3, 2.5, 0], [7.5, 0.5, 1], [12, 2.5, 2]]) {   // three crystal points rising out of it
    const r = C[k], w = k === 1 ? 2.2 : 1.8;
    PF.poly(p, [[x - w, 6.5], [x, top], [x + w, 6.5]], r.slice(1, 4), { flat: 0.6, rim: false });
    PF.px(p, Math.round(x) - 1, Math.round(top) + 2, r[4]);
  }
  for (const x of [2, 5, 10, 13]) PF.px(p, x, 7, G[3]);   // studs
  if (evo) { PF.px(p, 7, 7, R.red[3]); PF.px(p, 8, 7, R.red[2]); for (const x of [5, 10]) PF.px(p, x, 5, G[3]); }
  return PF.outline(p, { ink: '#1a1020', amount: 0.6 });
}

// Праща's stone: a round grey pebble; Счастливый камень's is green with a gold fleck (it is drawn spinning, so round)
function mkPebble(lucky) {
  const p = PF.create(7, 7);
  PF.ellipse(p, 3.5, 3.5, 2.9, 2.6, lucky ? R.green.slice(0, 4) : R.stone.slice(1), { bias: 0.4 });
  PF.px(p, 2, 2, lucky ? R.green[4] : R.stone[4]);
  if (lucky) { PF.px(p, 4, 4, R.gold[3]); PF.px(p, 3, 4, R.gold[2]); }
  return PF.outline(p, { ink: '#141424', amount: 0.55 });
}

// Перекати-поле: a ball of dry, twisted stems seen whole, `rad` pixels across the middle (one frame for each size); `pale`
// the sun-bleached bush of Суховей. Each stem is a curve between two points near the rim that bows in toward the middle;
// the later stems lie on top and are lighter, and the top left is lit; a dark checkered heart gives it body. No outline
const TUMBLE_C = ['#3a2610', '#6e4c22', '#a27838', '#d0a458', '#f0d48c'], TUMBLE_PALE = ['#4a3c22', '#86724a', '#b8a272', '#dccaa0', '#fff0c8'];
function mkTumble(rad, pale) {
  const C = pale ? TUMBLE_PALE : TUMBLE_C, S = rad * 2 + 3, c = rad + 1.5, p = PF.create(S, S);
  const hh = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7 + rad * 74.7) * 43758.5453; return x - Math.floor(x); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++)   // the dark heart of the tangle, seen through the stems
    if ((x + y) % 2 === 0 && Math.hypot(x + 0.5 - c, y + 0.5 - c) < rad * 0.66) PF.px(p, x, y, C[0]);
  const K = 8 + rad * 3;
  for (let i = 0; i < K; i++) {
    const a0 = hh(i, 1) * Math.PI * 2, span = 1.3 + hh(i, 2) * 1.7, bow = 0.2 + hh(i, 3) * 0.5;
    const r0 = rad * (0.72 + hh(i, 4) * 0.28), r1 = rad * (0.72 + hh(i, 5) * 0.28);
    const x0 = c + Math.cos(a0) * r0, y0 = c + Math.sin(a0) * r0, x1 = c + Math.cos(a0 + span) * r1, y1 = c + Math.sin(a0 + span) * r1;
    const mx = c + Math.cos(a0 + span / 2) * rad * bow, my = c + Math.sin(a0 + span / 2) * rad * bow, N = Math.ceil(rad * 2.2);
    for (let j = 0; j <= N; j++) {
      const t = j / N, u = 1 - t, x = u * u * x0 + 2 * u * t * mx + t * t * x1, y = u * u * y0 + 2 * u * t * my + t * t * y1;
      const lit = -((x - c) + (y - c)) / (rad * 1.41), k = Math.max(0, Math.min(4, Math.round(1.2 + lit * 1.1 + i / K * 1.6)));
      PF.px(p, Math.floor(x), Math.floor(y), C[k]);
    }
  }
  return p;
}

// Гномий бурав: an iron auger seen side-on, its point to the right: a wooden T-handle at the back (end-on, a short upright
// bar), a brass collar, then the screw: a dark core with a thread winding round it, drawn as bright ridges that climb
// from the bottom edge to the top every 4 pixels; frame `f` shifts them one pixel back, so it seems to turn as it flies.
// The last 3 pixels taper to the point. Вечный бур (`ever`): pale steel gone frost-blue, a gold handle
const AUGER_IRON = ['#14161c', '#343843', '#5e6573', '#98a1b2', '#dfe6f2'];
const AUGER_EVER = ['#121a30', '#2c4a74', '#5288c0', '#9ccdf4', '#f0fbff'];
function mkAuger(f, ever) {
  const C = ever ? AUGER_EVER : AUGER_IRON, Wd = ever ? R.gold : R.wood, p = PF.create(17, 7);
  for (let y = 0; y < 7; y++) PF.px(p, 1, y, Wd[y === 0 || y === 6 ? 1 : y < 3 ? 3 : 2]);   // the handle, end-on
  for (let y = 1; y < 6; y++) PF.px(p, 0, y, Wd[1]), PF.px(p, 2, y, Wd[y < 3 ? 2 : 1]);
  PF.px(p, 3, 2, R.gold[3]); PF.px(p, 3, 3, R.gold[2]); PF.px(p, 3, 4, R.gold[1]);   // the collar
  for (let x = 4; x <= 16; x++) {
    const half = x <= 13 ? 1 : x === 14 ? 1 : x === 15 ? 0.5 : 0;   // half-height of the screw at x
    const top = x === 15 ? 3 : 3 - Math.ceil(half), bot = x === 15 ? 3 : 3 + Math.ceil(half);
    for (let y = top; y <= bot; y++) PF.px(p, x, y, C[y === 2 ? 2 : y === 3 ? 1 : 1]);
    if (x === 16) { PF.px(p, x, 3, C[3]); continue; }
    const ph = (x + f) % 4;   // the thread: a ridge that climbs from under the screw over its top
    if (x <= 14) {
      if (ph === 0) { PF.px(p, x, bot + (x <= 13 ? 1 : 0), C[1]); PF.px(p, x, bot, C[2]); }
      else if (ph === 1) PF.px(p, x, 3, C[3]);
      else if (ph === 2) { PF.px(p, x, top, C[4]); if (x <= 13) PF.px(p, x, top - 1, C[2]); }
      else PF.px(p, x, top, C[2]);
    } else PF.px(p, x, 3, ph === 1 || ph === 2 ? C[4] : C[2]);
  }
  return PF.outline(p, { ink: ever ? '#0a1222' : '#0c0d10', amount: 0.55 });
}

// Восковая кукла: a little wax doll, arms out: a round head with two button eyes and a stitched red mouth, a body bound
// with red thread at the waist (its end hanging loose), two short legs. Frame 1: a pin is in its chest, its red bead
// head up to the right. Кукловод (`evo`): the wax gone pale lilac, the thread gold. 13×16 with a pixel to spare round it
const WAX = ['#4a3018', '#9a7440', '#cfa968', '#ecd49a', '#fff0c8'];
const WAX_EVO = ['#33264a', '#6a5690', '#a692c8', '#d8cbec', '#f8f2ff'];
const DOLL_THREAD = ['#6a1414', '#c8343a', '#ff8a7a'], DOLL_GOLD = ['#8a5a10', '#e8b440', '#fff0a0'];
function mkDoll(f, evo) {
  const C = evo ? WAX_EVO : WAX, th = evo ? DOLL_GOLD : DOLL_THREAD, p = PF.create(13, 16), o = 1;
  PF.poly(p, [[o + 3.5, 6.5], [o + 7.5, 6.5], [o + 7.8, 12], [o + 3.2, 12]], C.slice(1), { bias: 0.4 });   // the body
  for (let x = 1; x <= 9; x++) { PF.px(p, o + x, 8, C[x < 3 || x > 7 ? 2 : 3]); PF.px(p, o + x, 9, C[x < 3 || x > 7 ? 1 : 2]); }   // arms out
  PF.px(p, o + 1, 8, C[3]); PF.px(p, o + 9, 8, C[3]);   // the hands catch the light
  for (const x of [4, 6]) for (let y = 12; y <= 14; y++) PF.px(p, o + x, y, C[y === 14 ? 1 : 2]);   // legs
  PF.px(p, o + 5, 12, C[1]);
  PF.ellipse(p, o + 5.5, 3.5, 3.3, 3.3, C.slice(1), { bias: 0.45 });   // the head
  PF.px(p, o + 4, 3, '#1c1018'); PF.px(p, o + 7, 3, '#1c1018');   // button eyes
  PF.px(p, o + 5, 5, th[0]); PF.px(p, o + 6, 5, th[0]);   // the stitched mouth
  for (let x = 3; x <= 7; x++) PF.px(p, o + x, 10, x === 5 ? th[2] : th[1]);   // thread at the waist, its loose end hanging
  PF.px(p, o + 8, 11, th[1]); PF.px(p, o + 8, 12, th[0]);
  if (f === 1) {   // the pin: its bead up to the right, the shaft into the chest
    PF.px(p, o + 8, 5, '#e8eef6'); PF.px(p, o + 7, 6, '#aab4c4'); PF.px(p, o + 6, 7, '#e8eef6');
    PF.px(p, o + 9, 4, '#e8344a'); PF.px(p, o + 10, 3, '#ffb0b8'); PF.px(p, o + 10, 4, '#a01828'); PF.px(p, o + 9, 3, '#ff6a78');
  }
  return PF.outline(p, { ink: evo ? '#140c22' : '#1c1008', amount: 0.55 });
}

// Помело: the besom's head, its twigs pointing right, tied at the left where the handle runs in. Frames: 0 at rest, 1 the
// twigs dragged up (the broom goes down the picture), 2 dragged down. Новая метла (`evo`): fresh green birch, leaves
// still on, bound with gold. 44×34; the handle's end at (3, 17)
const BESOM = ['#2c1a0a', '#5e3f1a', '#93692c', '#c79c48', '#f0d68c'];
const BESOM_EVO = ['#12280e', '#2c5a1e', '#549034', '#93c654', '#e0f49c'];
function needleIcon(p, N, T) {   // 16×16: the needle aslant, its point at the top right, the thread through its eye looping away below it
  for (const [x, y] of [[4, 10], [5, 11], [6, 12], [6, 13], [5, 14], [4, 14], [3, 13], [2, 12], [1, 12], [0, 13]]) { PF.px(p, x, y + 1, T[0]); PF.px(p, x, y, T[1]); }
  PF.px(p, 6, 12, T[2]); PF.px(p, 3, 13, T[2]);
  for (let i = 0; i <= 12; i++) { PF.px(p, 2 + i, 12 - i, N[i > 10 ? 3 : 2]); PF.px(p, 3 + i, 12 - i, N[i > 10 ? 2 : 1]); if (i < 10) PF.px(p, 2 + i, 13 - i, N[i < 5 ? 1 : 0]); if (i % 3 === 1 && i < 10) PF.px(p, 2 + i, 12 - i, N[3]); }
  for (const [x, y] of [[2, 11], [3, 10], [4, 11], [3, 12]]) PF.px(p, x, y, N[1]);
  PF.px(p, 3, 11, T[1]);
}
// Гусли-самогуды: a wing-shaped psaltery: narrow at the left, where the strings are tied, wide at the right, its end cut
// aslant with the pegs along it, four strings fanning over a dark soundboard with a round dark hole. Frames: 0 silent, 1 and 2
// its strings ringing by turns; 3–5 the same for Дым коромыслом (dark cherry wood, gold edging, a cockerel's head at the tail). 34×21
const GUSLI = ['#24100a', '#54290f', '#8e4d1c', '#b06a28', '#f0bc62'], GUSLI_EVO = ['#1c0510', '#470e24', '#741838', '#942648', '#f08a80'];
function gusliBody(p, C, x, y, ring, evo) {
  const top = i => i <= 19 ? 8 - i * 0.4 : 0.4 + (i - 19) * 2, low = 13, W = 25, rim = evo ? '#ffd86a' : C[4];
  for (let i = 0; i <= W; i++) for (let j = Math.max(0, Math.round(top(i))); j <= low + 1; j++) {
    const jt = Math.max(0, Math.round(top(i)));
    PF.px(p, x + i, y + j, j > low ? C[1] : j === jt || i === 0 ? rim : j === low ? (evo ? '#eaa92e' : '#c98a3a') : i < 3 ? C[1] : (i * 3 + j * 7) % 11 === 0 ? C[3] : C[2]);
  }
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 7) PF.px(p, x + 14 + i, y + 8 + j, i * i + j * j < 3 ? '#0c0406' : C[4]);   // the sound hole in its rosette
  for (let k = 0; k < 4; k++) {   // the strings, each to its own peg down the slant
    const x1 = 19 + k * 1.45, y1 = 2 + k * 2.9, y0 = 8 + k * 1.2, lit = ring && k % 2 === ring - 1;
    for (let i = 2; i < x1; i++) { const u = (i - 2) / (x1 - 2), sh = lit && i > 4 && i < x1 - 2 ? (i % 4 < 2 ? 0.5 : -0.5) : 0; PF.px(p, x + i, Math.round(y + y0 + (y1 - y0) * u + sh), lit ? '#ffffff' : evo ? '#ffe48a' : '#ffeec0'); }
    for (const [i, c] of [[0, '#fffaf0'], [1, evo ? '#ffd86a' : '#d8d2c0'], [2, C[0]]]) PF.px(p, Math.round(x + x1) + i, Math.round(y + y1), c);   // its peg, sticking out
  }
  if (evo) for (const [i, j, c] of [[-1, 9, '#eaa92e'], [-1, 8, '#ffe48a'], [-2, 8, '#eaa92e'], [-2, 7, '#ffe48a'], [-2, 6, '#ffe48a'], [-3, 7, '#eaa92e'], [-3, 6, '#1c0c10'], [-4, 7, '#ff8a3c'], [-5, 7, '#ff8a3c'], [-3, 5, '#e8384c'], [-2, 5, '#e8384c'], [-1, 5, '#e8384c'], [-2, 4, '#e8384c'], [-4, 5, '#e8384c'], [-3, 8, '#e8384c'], [-3, 9, '#e8384c']]) PF.px(p, x + i, y + j, c);
}
function mkGusli(f) {
  const p = PF.create(36, 21), evo = f >= 3;
  gusliBody(p, evo ? GUSLI_EVO : GUSLI, 7, 2, f % 3, evo);
  return PF.outline(p, { ink: evo ? '#16060e' : '#1c1008', amount: 0.8 });
}
// Лучина: a long splinter of pine, its end charred, with an ember on it or a flame of five shapes; from frame 6 on Театр
// теней's candlestick: gold, two candles of pale lilac wax, violet flames. 19×26
const LUCH_WOOD = ['#5a3413', '#a8702e', '#e6b566'], LUCH_FIRE = ['#d8431a', '#ff8a2a', '#ffd45a', '#fffbe0'], SHADOW_FIRE = ['#5a1fb0', '#9a4cf0', '#dba6ff', '#ffffff'];
function flameAt(p, C, x, y, f, big) {   // its foot at x, y; it leans now to one side, now to the other
  const H = (big ? 9 : 6) + [0, 1, -1, 1, 0][f], lean = [0, 1, 0, -1, 0.6][f];
  for (let j = 0; j < H; j++) {
    const u = j / H, w = (big ? 2.7 : 1.5) * Math.pow(Math.sin(Math.PI * Math.pow(1 - u, 1.5) * 0.92), 0.8) + 0.25, cx = x + lean * u * u * 2;
    for (let i = Math.round(cx - w); i <= Math.round(cx + w); i++) { const e = Math.abs(i - cx) / (w + 0.01); PF.px(p, i, y - j, C[u > 0.82 ? 0 : e > 0.72 ? 1 : e > 0.36 || u > 0.55 ? 2 : 3]); }
  }
}
function mkShadeface(f) {   // 21×15: two slanting eyes and a jagged maw
  const p = PF.create(21, 15), hot = f === 2, O = hot ? '#ffb02a' : '#ff4a26', L = hot ? '#fffbe0' : '#ffd45a', D = hot ? '#ff4a26' : '#b01c2a';
  for (const sd of [-1, 1]) for (const [x, y, w, c] of [[6, 1, 2, D], [5, 2, 3, O], [3, 3, 5, O], [3, 4, 4, O], [3, 5, 2, D]]) for (let i = 0; i < w; i++) PF.px(p, 10 + sd * (x + i), y, c === O && i > 0 && i < w - 1 && y === 3 || c === O && y === 4 && i === 1 ? L : c);
  const gape = [2, 4, 0][f];
  for (let x = 1; x <= 19; x++) {   // the lips, their ends turned up, teeth from above and from below
    const u = (x - 10) / 9, y = 11 - Math.round(4 * u * u * u * u), g = Math.round(gape * (1 - u * u)), z = x % 4 < 2;
    PF.px(p, x, y - g + (z && g > 0 ? 1 : 0), O); PF.px(p, x, y + (z ? 0 : 1), g > 0 ? D : L);
    for (let j = y - g + 1; j < y; j++) if (!z) PF.px(p, x, j, j === y - g + 1 ? D : '#3a0a1c');
  }
  return p;
}
// Игрушечник: a young carver from the toymakers' village: straw curls under a black cap with a poppy in the band, a red shirt with white dots, a
// leather apron with a knife in its pocket, striped trousers in boots; on his back a bast box, a painted horse's head and a top looking out of it. 30 high
const TOYHAIR = ['#8a5a18', '#c8922c', '#f0c85a', '#fff0a8'];
const TOYSHIRT = ['#5e0e1a', '#a81c28', '#dc3a38', '#ff7a5e'];
const TOYAPRON = ['#4a2a14', '#7e4c22', '#ae7234', '#d49a54'];
const TOYBAST = ['#5a3a18', '#94682c', '#c89a4c', '#ecca80'];
const TOYPANTS = ['#1a2246', '#2e3e74', '#4c62a4', '#7a92cc'];
function mkToyman(f) {
  const p = PF.create(25, 31);
  const { walk, sw, b: b0, flow } = heroGait(f), ink = '#0c0a12', b = b0 + 1.6, lo = b0 * 0.6 + 2.6;
  // the bast box on his back, its toys
  PF.poly(p, [[2.6 - flow * 0.2, 11 + b], [9, 10.4 + b], [9.4, 20.6 + b], [3.4 - flow * 0.2, 21 + b]], TOYBAST, { vShade: 0.4, bias: 0.5 });
  for (let i = 0; i < 3; i++) PF.line(p, 3 - flow * 0.2, 13 + i * 3 + b, 8.6, 12.6 + i * 3 + b, TOYBAST[i % 2 ? 0 : 1]);
  PF.line(p, 2.4 - flow * 0.2, 10.6 + b, 9, 10 + b, TOYBAST[3]);
  PF.capsule(p, 4.6, 10 + b, 3.6 - flow * 0.2, 6.6 + b, 1.2, 1, ['#8a94b0', '#d8dff0', '#ffffff']); PF.ellipse(p, 2.6 - flow * 0.2, 6.4 + b, 1.7, 1, ['#a8b2cc', '#e8edf8', '#ffffff']);   // a white horse with a red mane
  PF.px(p, 4.6 - flow * 0.2, 5 + b, '#e8384c'); PF.px(p, 5 - flow * 0.2, 6 + b, '#e8384c'); PF.px(p, 5.4, 7.2 + b, '#a81c28'); PF.px(p, 5.6, 8.4 + b, '#e8384c'); PF.px(p, 2.8 - flow * 0.2, 6 + b, ink);
  PF.line(p, 6.6, 8.6 + b, 8.4, 8.6 + b, '#3a9a3c'); PF.line(p, 6.8, 9.4 + b, 8.2, 9.4 + b, '#ffd23a');   // and a top
  // legs: striped trousers in boots
  PF.capsule(p, 11 - sw * 0.7, 20.4 + (lo - 1.6), 10.8 - sw * 0.8, 25, 1.6, 1.4, TOYPANTS.slice(0, 3)); PF.capsule(p, 14.2 + sw * 0.7, 20.4 + (lo - 1.6), 14.4 + sw * 0.8, 25, 1.6, 1.4, TOYPANTS.slice(1));
  PF.capsule(p, 10.7 - sw * 0.8, 24.6, 10.7 - sw * 0.8, 26.4, 1.5, 1.4, R.leather.slice(0, 3)); PF.ellipse(p, 11.6 - sw * 0.8, 27, 2.1, 1.1, R.leather);
  PF.capsule(p, 14.5 + sw * 0.8, 24.6, 14.5 + sw * 0.8, 26.4 - (walk && sw > 1 ? 0.6 : 0), 1.5, 1.4, R.leather.slice(0, 3)); PF.ellipse(p, 15.4 + sw * 0.8, 27 - (walk && sw > 1 ? 0.6 : 0), 2.2, 1.1, R.leather);
  // the shirt, worn loose, its dots
  PF.poly(p, [[9, 11 + b], [15, 11 + b], [16, 16 + b], [16.8 + flow * 0.4, 21 + lo - 1], [8.2 - flow * 0.4, 21 + lo - 1], [8.8, 16 + b]], TOYSHIRT, { vShade: 0.45, bias: 0.5 });
  for (const [x, y] of [[9, 13], [9, 18], [16, 19], [15, 13], [9, 21]]) PF.px(p, x, Math.round(y + b), '#ffe8d8');
  // the apron over it, a pocket, the knife's handle, a curl of shaving stuck to it
  PF.poly(p, [[11, 13 + b], [15, 13 + b], [15.8, 16.6 + b], [16.2 + flow * 0.3, 21.4 + lo - 1], [10.4, 21.4 + lo - 1], [10.4, 16.6 + b]], TOYAPRON, { vShade: 0.4, bias: 0.55 });
  PF.line(p, 9.4, 11.6 + b, 11.4, 13.4 + b, TOYAPRON[1]); PF.line(p, 9.2, 16.8 + b, 16, 16.8 + b, TOYAPRON[0]);
  PF.line(p, 12, 19 + b, 14.6, 19 + b, TOYAPRON[0]); PF.px(p, 13, 18 + b, '#e8edf8'); PF.px(p, 13, 17.4 + b, R.gold[2]); PF.px(p, 15, 20.4 + b, TOYHAIR[3]); PF.px(p, 15.6, 21.2 + b, TOYHAIR[2]);
  // the curls and the face
  PF.ellipse(p, 11.2, 6.6 + b, 3.7, 3.4, TOYHAIR, { bias: 0.5 });
  PF.ellipse(p, 13, 8 + b, 3, 3, R.skin, { bias: 0.62, rim: false });
  PF.ellipse(p, 9.6, 9.4 + b, 1.5, 1.4, TOYHAIR); PF.ellipse(p, 10.4, 7 + b, 1.4, 1.3, TOYHAIR);
  PF.px(p, 14.4, 7.8 + b, ink); PF.px(p, 14.4, 8.8 + b, ink); PF.px(p, 14.2, 6.8 + b, TOYHAIR[0]); PF.px(p, 16, 9 + b, R.skin[3]); PF.px(p, 13.4, 9.8 + b, '#e08a7a'); PF.line(p, 14, 10.4 + b, 15, 10 + b, '#a84a44');
  // the cap with its peak, the poppy
  PF.poly(p, [[7.6, 5.6 + b], [8.4, 2.8 + b], [12, 1.6 + b], [15.4, 2.6 + b], [15.8, 4.8 + b]], ['#0e1020', '#22263e', '#3c4262', '#5e6688'], { bias: 0.5 });
  PF.line(p, 7.8, 5.4 + b, 15.6, 5 + b, '#0a0c18'); PF.line(p, 14.6, 5.8 + b, 18, 6.4 + b, '#22263e'); PF.line(p, 15, 5.2 + b, 17.4, 5.6 + b, '#5e6688');
  PF.ellipse(p, 9.8, 3.8 + b, 1.5, 1.4, ['#a81c28', '#f04a3a', '#ff9a7a']); PF.px(p, 9.8, 3.8 + b, ink);
  // the near arm forward, holding the bars of his toy
  const hx = 18 + (f % 2 ? 0.5 : 0), hy = 15.6 + b;
  PF.capsule(p, 14, 12.6 + b, 15.6, 15 + b, 1.7, 1.5, TOYSHIRT.slice(1)); PF.capsule(p, 15.8, 15.2 + b, hx - 1, hy, 1.4, 1.2, TOYSHIRT.slice(1)); PF.px(p, 15, 13.6 + b, '#ffe8d8');
  PF.ellipse(p, hx, hy, 1.2, 1.1, R.skin.slice(1));
  PF.line(p, hx - 1, hy - 1.2, hx + 4, hy - 1.2, TOYHAIR[3]); PF.line(p, hx - 1, hy + 1.2, hx + 4, hy + 1.2, TOYHAIR[2]);
  return PF.outline(p);
}
// Коза-дереза of the tale: a white she-goat on her hind legs: long ridged horns bent back with a ribbon and little bells on them, a beard, a raspberry
// sarafan with golden trim over a shirt with red cuffs, black hooves. 33 high. Frames 0–5 as every hero's; 6–9 she charges, head down, horns first; 10 the
// toss, horns up
const GOATFUR = ['#7e86a0', '#c0c8da', '#eef1f8', '#ffffff'];
const GOATHORN = ['#4a3420', '#8a6a3e', '#c8a468', '#f0d8a0'];
const GOATDRESS = ['#6a1040', '#b0245e', '#e04a80', '#ff8ab0'];
const GOATSHIRT = ['#3a6a9a', '#6aa8d8', '#a4d4f4', '#dcf2ff'];
const GOATGOLD = ['#8a5210', '#d8942a', '#ffcf4e', '#fff0a8'];
function goatHead(p, x, y, tilt) {   // x, y the middle of her skull; tilt 0 looks ahead, 1 head down with the horns first, −1 thrown up
  const ink = '#0c0a12', c = Math.cos(tilt * 0.95), n = Math.sin(tilt * 0.95), T = (u, v) => [x + u * c - v * n, y + u * n + v * c];
  const cap = (a, b, r0, r1, C, o) => PF.capsule(p, ...T(...a), ...T(...b), r0, r1, C, o), dot = (u, v, k) => PF.px(p, ...T(u, v).map(Math.round), k);
  cap([-1.6, -0.4], [-4.6, 1.6], 1.1, 0.7, GOATFUR);   // the far ear, laid back
  for (const [C, ...W] of [[GOATHORN.slice(0, 3), [-1.6, -2], [-2.8, -4.6], [-5, -6.4], [-8, -6.6]], [GOATHORN.slice(1), [0.9, -2.4], [0.9, -5.6], [-0.9, -8.6], [-4.4, -10]]]) {   // the horns: up and back in a bow, ridged
    cap(W[0], W[1], 1.2, 1, C); cap(W[1], W[2], 1, 0.7, C); cap(W[2], W[3], 0.7, 0.4, C);
  }
  dot(1.4, -4, GOATHORN[0]); dot(0.8, -5.6, GOATHORN[0]); dot(0.2, -7.2, GOATHORN[0]); dot(-1.6, -8.8, GOATHORN[0]);
  PF.ellipse(p, x, y, 3.1, 2.9, GOATFUR, { bias: 0.6 });
  cap([1.4, 0.6], [4.6, 1.8], 2, 1.5, GOATFUR, { bias: 0.6 });   // the muzzle
  cap([2.6, 3], [2, 6], 0.9, 0.5, GOATFUR.slice(1));   // the beard
  cap([-0.8, 0.6], [-2.6, 3.6], 1.1, 0.8, ['#b88a94', '#e0b4bc', '#f8d8dc']);   // the near ear hangs, pink inside
  dot(1.4, -0.6, '#ffcf4e'); dot(2.2, -0.6, ink); dot(1.4, -1.6, GOATFUR[0]);   // a yellow eye with its slit
  dot(5.6, 1.4, '#d88a98'); dot(4.6, 3, '#8a4a58');
  cap([-0.2, -3], [1.8, -3], 0.6, 0.6, ['#0e6a5a', '#18a888', '#5ae0b8']);   // a green ribbon at the root of the horns
  dot(-5.4, -9, GOATGOLD[3]); dot(-5.4, -8, GOATGOLD[2]); dot(-8.6, -5.4, GOATGOLD[2]);   // little bells on the tips
}
function mkGoat(f) {
  const p = PF.create(30, 36), hoof = ['#14101c', '#2e2838', '#5a5268'];
  if (f >= 6) {   // the charge: bent forward, the skirt and the tail streaming behind; 10 the toss
    const toss = f === 10, ph = (f - 6) / 4 * Math.PI * 2, s = toss ? 1.6 : Math.sin(ph) * 4, up = toss ? -1 : f % 2 ? -1 : 0, C = GOATDRESS;
    PF.capsule(p, 6.4, 17.6 + up, 3, 15.4 + up, 1.3, 0.8, GOATFUR);   // the tail
    for (const [k, L] of [[-1, GOATFUR.slice(0, 3)], [1, GOATFUR]]) { const x = 11 + k * s, lift = !toss && k * Math.cos(ph) > 0.4 ? 1.6 : 0; PF.capsule(p, 11 + k * 0.8, 23 + up, x, 28 - lift, 1.8, 1.3, L); PF.capsule(p, x, 28 - lift, x + 0.4, 30.4 - lift, 1.2, 1.2, L); PF.ellipse(p, x + 0.9, 31.6 - lift, 1.8, 1.1, hoof); }
    PF.poly(p, [[15.6, 13 + up], [18, 16.4 + up], [14.6, 22 + up], [15.4, 26.4 + up], [5.4, 26 + up], [4, 23.6 + up], [9, 19 + up]], C, { vShade: 0.4, bias: 0.55 });
    PF.line(p, 4.4, 24 + up, 15, 24.6 + up, GOATGOLD[2]); PF.line(p, 5, 25.4 + up, 15.2, 25.8 + up, C[0]); PF.line(p, 9.4, 19.4 + up, 14.8, 21.8 + up, GOATGOLD[1]);
    PF.capsule(p, 14, 17 + up, toss ? 19.6 : 10, toss ? 14 : 20.4, 1.6, 1.2, GOATSHIRT); PF.ellipse(p, toss ? 20.4 : 9.2, toss ? 13.4 : 21, 1.2, 1.1, hoof); PF.px(p, toss ? 19 : 10.6, toss ? 15 : 20, '#e0364a');
    PF.capsule(p, 15.6, 15 + up, 18, toss ? 11 : 15.6 + up, 2.2, 2, GOATFUR); PF.px(p, 16, 17.4 + up, GOATGOLD[2]); PF.px(p, 17, 18 + up, GOATGOLD[3]);   // the neck and its bell
    goatHead(p, toss ? 18.6 : 19.4, toss ? 11 : 15.4 + up, toss ? -0.45 : 1.6);
    return PF.outline(p);
  }
  const { walk, sw, b: b0, flow } = heroGait(f), b = b0 + 4, lo = b0 * 0.6 + 4;
  PF.capsule(p, 8.6, 18 + b, 5.4 - flow * 0.6, 15.8 + b, 1.3, 0.8, GOATFUR);   // the tail
  // the hind legs, their hooves
  for (const [k, L] of [[-1, GOATFUR.slice(0, 3)], [1, GOATFUR]]) { const x = 12.6 + k * (1.7 + sw * 0.8), y = walk && k * sw > 1 ? -0.7 : 0; PF.capsule(p, x, 22 + lo - 1, x, 28 + y, 1.5, 1.3, L); PF.ellipse(p, x + 0.8, 30 + y, 2, 1.2, hoof); PF.px(p, Math.round(x + 1.4), Math.round(29.4 + y), hoof[2]); }
  // the sarafan, its golden trim, the strap
  PF.poly(p, [[10.2, 12 + b], [15.4, 12 + b], [15.8, 16 + b], [18 + flow * 0.5, 22.6 + lo - 1], [7.4 - flow * 0.6, 22.6 + lo - 1], [9.6, 16 + b]], GOATDRESS, { vShade: 0.4, bias: 0.55 });
  PF.line(p, 7.8 - flow * 0.5, 20.6 + lo - 1, 17.4 + flow * 0.4, 20.6 + lo - 1, GOATGOLD[2]); PF.line(p, 7.6 - flow * 0.6, 22 + lo - 1, 17.8 + flow * 0.5, 22 + lo - 1, GOATDRESS[0]);
  PF.line(p, 13.4, 16 + b, 13.8, 19.4 + b, GOATGOLD[1]); PF.line(p, 9.8, 15.4 + b, 15.8, 15.4 + b, GOATGOLD[2]); PF.px(p, 13, 15.4 + b, GOATGOLD[3]);
  // the far arm, the near one with its white sleeve and red cuff; hooves for hands
  PF.capsule(p, 10.6, 13.4 + b, 8.6 - sw * 0.4, 17.4 + b, 1.6, 1.3, GOATSHIRT.slice(0, 3)); PF.ellipse(p, 8.2 - sw * 0.4, 18.6 + b, 1.1, 1, hoof);
  PF.capsule(p, 14.8, 13.4 + b, 16.4 + sw * 0.3, 16.8 + b, 1.7, 1.5, GOATSHIRT.slice(1)); PF.line(p, 15.6 + sw * 0.3, 17.4 + b, 17.4 + sw * 0.3, 16.8 + b, '#e0364a'); PF.ellipse(p, 17.6 + sw * 0.3, 18 + b, 1.2, 1.1, hoof);
  PF.capsule(p, 12.8, 12 + b, 13.4, 9.4 + b, 2, 1.9, GOATFUR); PF.px(p, 14, 12.4 + b, '#e0364a'); PF.px(p, 14, 13.4 + b, GOATGOLD[2]); PF.px(p, 14.8, 13.4 + b, GOATGOLD[3]);   // the neck, a bell on a red thread
  goatHead(p, 14, 7.6 + b, 0.05 + (f === 5 ? 0.06 : 0));
  return PF.outline(p);
}
// Кот учёный of the seashore oak: a brown Siberian on his hind legs, cheeks like a brush, a ringed tail as big as himself, round spectacles with
// pale blue glass, a dark green waistcoat trimmed with gold, a golden chain across it. 33 high. Frames 0–5 as every hero's; 6–9 he sings on the walk,
// his head thrown back; 10–13 he tells a tale out of an open book, a claw raised
const CATFUR = ['#43281e', '#7c5238', '#aa7a4e', '#d0a26c'];
const CATCREAM = ['#a88a72', '#e6cfa8', '#fff4dc'];
const CATVEST = ['#08302e', '#115448', '#1f8064', '#58be92'];
const CATBOOK = ['#4a1430', '#8a2450', '#c84878'];
const CATGLASS = ['#5aa8dc', '#a8deff', '#ffffff'];
const CATINK = { d: CATFUR[0], f: CATFUR[1], h: CATFUR[2], H: CATFUR[3], a: CATCREAM[0], c: CATCREAM[1], w: CATCREAM[2], p: '#d88a88', n: '#c8505c', g: '#e8a82a', G: '#ffe27a', b: CATGLASS[0], B: CATGLASS[1], W: '#ffffff', k: '#0c0a12', r: '#8a2438', R: '#e86a7a' };
const CATHEAD = ['...dd......dd...', '..dhfd....dfhd..', '..dpffd..dfpfd..', '..dppfhdhdfppd..', '..dfhdfHdHfdhfd.', '.dfhhdfHdHfdhHd.', '.dfhhhGGGhhGGhd.', 'dffhhGWBBGhGWBg.', 'ddfhhGBkBgggkBg.',
  'dffhhgbkbghgkbg.', '.dfhhhgggnnhggf.', 'cffhhhcwwwdwwch.', '.ccfhccwwdwwdwc.', '..wcchcwwwddwwc.', '...wcc.accwwca..'];
const CATEYES = { shut: ['dffhhGBkBGhGkBg.', 'ddfhhGkBkgggBkg.', 'dffhhgbbbghgbbg.'], sing: [['.ccfhccwrrrrwwc.', '..wcchcwrRRrwwc.', '...wcc.accrrca..'], ['.ccfhccrrrrrwwc.', '..wcchcrRRRRrwc.', '...wcc.arRRRrca.', '........arrraa..']] };
function catHead(p, x, y, up, song) {   // x, y its corner; `up`: how steeply the face is lifted; song 1, 2: he sings, his eyes shut, his mouth wider and wider
  const M = CATHEAD.slice(); if (song) { CATEYES.shut.forEach((r, i) => { M[7 + i] = r; }); CATEYES.sing[song - 1].forEach((r, i) => { M[12 + i] = r; }); }
  const dot = (u, v, c) => PF.px(p, Math.round(x) + u, Math.round(y) + v - Math.round((u - 6) * up), c);
  M.forEach((r, v) => { for (let u = 0; u < r.length; u++) if (r[u] !== '.') dot(u, v, CATINK[r[u]]); });
  for (const [u, v, c] of [[16, 11, 2], [17, 10, 1], [16, 13, 2], [17, 13, 1], [-1, 12, 2], [-2, 12, 1]]) dot(u, v, CATCREAM[c]);
}
function mkBayun(f) {
  const p = PF.create(36, 38), song = f >= 6 && f < 10, tell = f >= 10, loud = f === 7 || f === 8, G = heroGait(f < 6 ? f : (f - 6) % 4), { walk, sw, flow } = G, b = G.b + 3, lo = G.b * 0.5 + 3, ink = '#0c0a12';
  const ty = song ? -2 : f % 2 ? 1 : 0;   // the tail: up behind his back, its tip curls over
  const TL = [[13, 23.5 + lo], [8, 24.6 + lo], [4.4 - flow * 0.3, 20.6 + b], [4 - flow * 0.5, 15.4 + b + ty], [6.4 - flow * 0.4, 11.2 + b + ty], [9 - flow * 0.3, 11.4 + b + ty]], TW = [1.6, 2.2, 2.6, 2.7, 2.2, 1.2];
  for (let i = 0; i < 5; i++) PF.capsule(p, ...TL[i], ...TL[i + 1], TW[i], TW[i + 1], CATFUR, { bias: 0.55 });
  for (const [x, y, w, a] of [[8.4, 24.6 + lo, 2, 1.4], [4.6 - flow * 0.3, 21 + b, 2.4, 0.35], [3.8 - flow * 0.5, 17 + b + ty, 2.5, 0], [4.6 - flow * 0.5, 13.4 + b + ty, 2.2, -0.5]]) PF.line(p, x - Math.cos(a) * w, y - Math.sin(a) * w, x + Math.cos(a) * w, y + Math.sin(a) * w, CATFUR[0]);
  PF.ellipse(p, 8.8 - flow * 0.3, 11.4 + b + ty, 1.5, 1.3, [CATFUR[0], CATFUR[0], CATFUR[1]]);
  // the hind legs, cream socks
  for (const [k, L] of [[-1, CATFUR.slice(0, 3)], [1, CATFUR]]) { const x = 17 + k * (2.3 + sw * 0.8), y = walk && k * sw > 1 ? -0.8 : 0; PF.capsule(p, 17 + k * 2, 24 + lo - 1, x, 28.4 + y, 2.5, 1.7, L); PF.px(p, Math.round(x - 1), Math.round(27 + y), CATFUR[0]); PF.ellipse(p, x + 0.9, 30.8 + y, 2.6, 1.4, CATCREAM); PF.px(p, Math.round(x + 2), Math.round(31 + y), CATCREAM[0]); }
  // the far arm
  if (song) { PF.capsule(p, 20.4, 16 + b, 25.4, 11.6 + b, 1.8, 1.4, CATFUR.slice(0, 3)); PF.ellipse(p, 26.4, 10.6 + b, 1.6, 1.5, CATCREAM); }
  else if (!tell) { PF.capsule(p, 20, 16 + b, 21.4 - sw * 0.4, 20.4 + b, 1.7, 1.4, CATFUR.slice(0, 3)); PF.ellipse(p, 21.6 - sw * 0.4, 21.4 + b, 1.4, 1.3, CATCREAM); }
  // the body, the cream shirt-front of fur, the waistcoat
  PF.ellipse(p, 17, 19.4 + (b + lo) / 2, 5.4, 6.2, CATFUR, { bias: 0.55 });
  PF.poly(p, [[12.2, 13.6 + b], [21, 13.6 + b], [22.6, 18.6 + b], [22.2 + flow * 0.3, 23.6 + lo - 0.6], [12 - flow * 0.3, 23.6 + lo - 0.6], [11.4, 18.6 + b]], CATVEST, { vShade: 0.4, bias: 0.55 });
  PF.poly(p, [[16.4, 13 + b], [22, 13 + b], [20.4, 18.4 + b]], CATCREAM, { bias: 0.62 }); PF.px(p, 20, 15 + b, CATCREAM[0]); PF.px(p, 19, 16 + b, CATCREAM[1]);
  PF.line(p, 16, 13.8 + b, 20.2, 18.8 + b, R.gold[2]); PF.line(p, 20.4, 18.8 + b, 20.8, 23 + lo - 0.6, CATVEST[0]); PF.line(p, 12.2 - flow * 0.3, 23.6 + lo - 0.6, 22 + flow * 0.3, 23.6 + lo - 0.6, R.gold[2]);
  PF.px(p, 19.6, 20.4 + b, R.gold[3]); PF.px(p, 19.8, 22.2 + b, R.gold[3]);
  for (let i = 0; i < 5; i++) PF.px(p, 14 + i, Math.round(20.2 + b + Math.sin(i / 4 * Math.PI) * 1.4), i % 2 ? R.gold[2] : R.gold[3]);   // the golden link chain across it
  // the near arm; the book
  if (tell) {
    const up = f === 11 || f === 12 ? -1 : 0;
    PF.capsule(p, 20.4, 16.8 + b, 26, 14.6 + b + up, 1.6, 1.3, CATFUR.slice(0, 3)); PF.ellipse(p, 27.4, 13.6 + b + up, 1.5, 1.4, CATCREAM); PF.px(p, 28, 11.6 + b + up, CATCREAM[2]); PF.px(p, 28, 10.6 + b + up, CATCREAM[2]);   // a claw raised
    PF.poly(p, [[14.4, 20.4 + b], [20.4, 22 + b], [27, 20.2 + b], [27, 24.4 + b], [20.4, 26.2 + b], [14.4, 24.6 + b]], CATBOOK, { vShade: 0.3 });
    PF.poly(p, [[15, 19 + b], [20.4, 20.8 + b], [26.4, 18.8 + b], [26.4, 23 + b], [20.4, 24.8 + b], [15, 23.2 + b]], ['#d8c49c', '#f2e6c8', '#fffaf0'], { vShade: 0.2, bias: 0.8 });
    PF.line(p, 20.4, 21 + b, 20.4, 24.4 + b, '#a08868');
    for (const [x0, y0, x1, y1] of [[17, 21, 19, 21.6], [22, 21.6, 25, 20.8], [22, 23.4, 24, 22.8]]) PF.line(p, x0, y0 + b, x1, y1 + b, '#9a7a8a');
    PF.capsule(p, 14, 16.4 + b, 14.2, 21.2 + b, 2, 1.6, CATFUR); PF.ellipse(p, 15.4, 23 + b, 1.7, 1.5, CATCREAM);
  } else if (song) { PF.capsule(p, 13.6, 16.4 + b, 14.4, 19.4 + b, 2, 1.7, CATFUR); PF.capsule(p, 14.4, 19.4 + b, 17.6, 18.2 + b, 1.7, 1.4, CATFUR); PF.ellipse(p, 18.6, 17.8 + b, 1.6, 1.5, CATCREAM); }
  else { PF.capsule(p, 13.8, 16.6 + b, 13 + sw * 0.5, 20.4 + b, 2, 1.6, CATFUR); PF.ellipse(p, 13.2 + sw * 0.6, 22 + b, 1.6, 1.5, CATCREAM.slice(1), { bias: 0.7 }); PF.px(p, Math.round(13 + sw * 0.3), Math.round(18.6 + b), CATFUR[0]); }
  if (song) catHead(p, 10, b + (loud ? 0 : 1), 0.24, loud ? 2 : 1); else catHead(p, 10, 1 + b + (tell ? 0.4 : 0), tell ? -0.08 : 0, 0);
  return PF.outline(p);
}
// Китоврас, the wise centaur of King Solomon's tale: a golden chestnut horse with white socks and folded swan's wings, on it a broad man in a red kaftan with golden
// frogs, a curly dark beard, a sable-trimmed cap. 40 × 46. Frames 0–5 as every hero's; 6–9 the gallop on his own road, wings open; 10 he rears up, 11 his hooves come down
const KVCOAT = ['#5a2a1c', '#a45a2c', '#da9642', '#f8cc80'];
const KVSOCK = ['#8c8296', '#d8d0e0', '#ffffff'];
const KVHAIR = ['#2c1620', '#5a3028', '#8c5236', '#bc8048'];
const KVRED = ['#4c0c24', '#94182e', '#d43c3c', '#f88858'];
const KVWING = ['#7c80a8', '#c0c8e4', '#eef2ff', '#ffffff'];
const KVHOOF = ['#1c1420', '#443444', '#77606c'];
const KVINK = { r: KVRED[0], R: KVRED[1], Q: KVRED[2], P: KVRED[3], g: '#a8691a', G: '#ffe48a', f: '#2a1a22', F: '#5e4038', L: '#8c6850', s: R.skin[1], S: R.skin[2], W: R.skin[3], k: '#0c0a12', b: KVHAIR[0], B: KVHAIR[1], H: KVHAIR[2], h: KVHAIR[3], w: '#ffffff', c: '#e08a7a' };
const KVHEAD = ['.....gG.....', '....RQQP....', '...RRQGPQ...', '..rRRQQQPQ..', '.fFLFLFLLFf.', '.fFFfFFfFFf.', '.bBsSWWWWWs.', 'bBHSSbSWbbS.', 'bBBSSkSWkwS.', '.bBHScSSWcS.', '.bBBHbBBBbB.', '..bBBHhBHhB.', '..bbBBHBBHb.', '...bbBBBBb..', '....bbbb....'];
function kvHead(p, x, y, lean) { KVHEAD.forEach((r, v) => { for (let u = 0; u < r.length; u++) if (r[u] !== '.') PF.px(p, Math.round(x + (6 - v) * lean) + u, Math.round(y) + v, KVINK[r[u]]); }); }
function kvLeg(p, L, back) {   // hip, knee, hoof
  const [a, b, c] = L, C = back ? KVCOAT.slice(0, 3) : KVCOAT;
  PF.capsule(p, ...a, ...b, 2.4, 1.6, C); PF.capsule(p, ...b, ...c, 1.5, 1.1, C);
  const mx = b[0] + (c[0] - b[0]) * 0.55, my = b[1] + (c[1] - b[1]) * 0.55; PF.capsule(p, mx, my, ...c, 1.3, 1.3, back ? KVSOCK.slice(0, 2) : KVSOCK);
  PF.ellipse(p, c[0] + 0.5, c[1] + 1.2, 1.8, 1.2, KVHOOF);
}
const KVFOLD = ['.........aWWa.', '......aWWWWWWa', '...aWWLWWLWWLl', '.aWLLaWLLaLLl.', 'aLlaWLlaWLl...', '..lLl.lLl.....'], KVFINK = { W: KVWING[3], a: KVWING[2], L: KVWING[1], l: KVWING[0] };   // his wing folded along his side
function kvWing(p, x, y, a) {   // …and spread: a fan of feathers
  for (let i = 5; i >= 0; i--) {
    const q = a + i * 0.27, l = 13 - i * 1.3;
    PF.capsule(p, x, y, x - Math.cos(q) * l, y - Math.sin(q) * l, 1.5, 0.9, i % 2 ? KVWING : KVWING.slice(0, 3), { bias: 0.6 });
  }
  PF.ellipse(p, x, y, 2.2, 1.9, KVWING, { bias: 0.65 });
}
function mkKitovras(f) {
  const p = PF.create(40, 46), run = f >= 6 && f < 10, up = f === 10, hit = f === 11, gait = heroGait(f < 6 ? f : 4), { walk, sw, flow } = gait, ph = (f - 6) / 4 * Math.PI * 2;
  const b = gait.b + (run ? (f % 2 ? -1 : 0) : hit ? 1 : 0), tilt = up ? 4.4 : hit ? -1.5 : run ? 0.5 : 0;   // tilt: how much higher his chest is than his croup
  const cy = 25.5 + b * 0.6, rx = 11, ry = cy + tilt * 0.35, fx = 24, fy = cy - tilt;   // croup and chest
  // the tail
  const tx = run || hit ? 7.5 : 3 + flow, ty = run ? -1 + Math.sin(ph) * 1.4 : hit ? -4 : up ? 8 : 8.5;
  PF.capsule(p, rx - 3, ry - 2, rx - 5 - (run || hit ? 2 : 0.5), ry + (run ? -2 : 1), 1.8, 2, KVHAIR); PF.capsule(p, rx - 5 - (run || hit ? 2 : 0.5), ry + (run ? -2 : 1), rx - 3 - tx * 0.8, ry + ty, 2, 1, KVHAIR);
  // the legs: hip, knee, hoof; the far pair first
  const G = 35.6, L = (h, o, lift, bend = 0) => [[h[0], h[1]], [h[0] + o * 0.55 + bend, h[1] + (G - h[1]) * 0.5 - lift * 0.4], [h[0] + o, G - lift]];
  const hh = [rx + 0.5, ry + 2], ff = [fx - 0.5, fy + 2], s = sw * 1.1;
  if (up) {
    kvLeg(p, [[hh[0] + 2, hh[1]], [hh[0] + 4, hh[1] + 5], [hh[0] + 2.4, G]], true); kvLeg(p, [[ff[0] + 1, ff[1] - 1], [ff[0] + 7, ff[1] - 3], [ff[0] + 8.6, ff[1] + 2.6]], true);
  } else if (run) {
    const w = Math.sin(ph), c = Math.cos(ph); kvLeg(p, L([hh[0] + 1.6, hh[1]], -w * 6, Math.max(0, c) * 3, 1), true); kvLeg(p, L([ff[0] + 1.4, ff[1]], w * 6, Math.max(0, -c) * 3, 1), true);
  } else { kvLeg(p, L([hh[0] + 3, hh[1]], walk ? s : 0.4, walk && s > 1 ? 1 : 0, -0.6), true); kvLeg(p, L([ff[0] - 2.4, ff[1]], walk ? -s : 0, walk && s < -1 ? 1 : 0, 0.4), true); }
  // the barrel: croup, belly, chest
  PF.capsule(p, rx, ry, fx - 1, fy, 5, 4.7, KVCOAT, { bias: 0.52 }); PF.ellipse(p, rx, ry, 5.2, 5, KVCOAT, { bias: 0.55 });
  if (up) {
    kvLeg(p, [[hh[0] - 1, hh[1]], [hh[0] + 1.5, hh[1] + 5], [hh[0] - 1, G]]); kvLeg(p, [[ff[0], ff[1] + 0.5], [ff[0] + 6, ff[1] + 1], [ff[0] + 6, ff[1] + 7]]);
  } else if (run) {
    const w = Math.sin(ph + 0.7), c = Math.cos(ph + 0.7); kvLeg(p, L([hh[0] - 1, hh[1]], -w * 6.5, Math.max(0, c) * 3.4, 1)); kvLeg(p, L([ff[0], ff[1]], w * 6.5, Math.max(0, -c) * 3.4, 1));
  } else if (hit) { kvLeg(p, L([hh[0] - 1, hh[1]], -2.4, 0, 1)); kvLeg(p, L([ff[0], ff[1]], 3, 0, 1.4)); }
  else { kvLeg(p, L(hh, walk ? -s : -0.6, walk && s < -1 ? 1 : 0, -0.8)); kvLeg(p, L(ff, walk ? s : 0.6, walk && s > 1 ? 1 : 0, 0.6)); }
  // the man: far arm, kaftan, skirt of it over the withers, golden frogs, sash
  const mx = fx + 0.6 + (up ? -1.5 : run ? 1.4 : hit ? 2 : 0), my = fy - 8.6 + (hit ? 1.2 : up ? 1 : 0), lean = up ? -1.4 : run ? 1.6 : hit ? 2.4 : 0;
  PF.capsule(p, mx + 2 + lean, my + 1, mx + 5.4 + lean, my + (up ? -3 : 4.6), 1.6, 1.2, KVRED.slice(0, 3)); PF.ellipse(p, mx + 6 + lean, my + (up ? -4 : 5.6), 1.2, 1.2, R.skin);
  PF.poly(p, [[mx - 4 + lean, my - 1], [mx + 3.4 + lean, my - 1], [mx + 4 + lean * 0.5, my + 4], [mx + 5.2, my + 10.4], [mx - 6.4, my + 9.4], [mx - 4.4 + lean * 0.4, my + 4]], KVRED, { vShade: 0.45, bias: 0.55 });
  PF.line(p, mx - 6, my + 9, mx + 4.6, my + 10, '#eaa92e'); PF.line(p, mx - 4 + lean * 0.4, my + 5, mx + 3.8 + lean * 0.4, my + 5, '#eaa92e'); PF.px(p, mx + 1 + lean * 0.4, my + 5, '#ffe48a');
  for (const i of [0, 2]) { PF.line(p, mx + lean, my + 1 + i, mx + 2 + lean, my + 1 + i, '#eaa92e'); PF.px(p, mx + 1 + lean, my + 1 + i, '#ffe48a'); }
  if (f > 5) kvWing(p, fx - 5, fy - 2, up ? 0.6 : hit ? 1 : 0.35 + Math.sin(ph) * 0.3);
  else KVFOLD.forEach((r, v) => { for (let u = 0; u < 14; u++) if (r[u] !== '.') PF.px(p, Math.round(fx - 16.4) + u, Math.round(fy - 6) + v - (u < 5 && flow > 1 ? 1 : 0), KVFINK[r[u]]); });
  // the near arm
  const ax = mx - 2.6 + lean, ay = my + 1.2;
  if (up) { PF.capsule(p, ax, ay, ax - 4, ay - 3.4, 1.9, 1.5, KVRED); PF.ellipse(p, ax - 5, ay - 4.6, 1.4, 1.3, R.skin); }
  else { const e = run ? 1.6 : -sw * 0.3; PF.capsule(p, ax, ay, ax + e, ay + 5, 1.9, 1.5, KVRED); PF.line(p, ax + e - 1, ay + 5.6, ax + e + 1, ay + 5.6, '#eaa92e'); PF.ellipse(p, ax + e + 0.4, ay + 7, 1.4, 1.3, R.skin); }
  kvHead(p, mx - 6 + lean, my - 14, up ? -0.06 : run || hit ? 0.1 : 0);
  return PF.outline(p);
}
// a plank of his road, 24 ways to lie (half a turn) × 3 grains; 24 pixels to each side of the middle, 9 deep, the sawn ends pale, two nails in each
function mkPavplank(f) {
  const p = PF.create(54, 54), v = Math.floor(f / 24), a = f % 24 * Math.PI / 24, c = Math.cos(a), n = Math.sin(a), W = [['#7a4a22', '#b07a3c', '#d6a45c', '#f0cc88'], ['#6e4020', '#a06a34', '#c89250', '#e6bc78'], ['#845428', '#bc8644', '#e0b068', '#f8dc9c']][v];
  for (let y = 0; y < 54; y++) for (let x = 0; x < 54; x++) {
    const X = x - 26.5, Y = y - 26.5, u = X * c + Y * n, w = Y * c - X * n; if (Math.abs(u) > 24 - (v === 1 ? 0.8 : 0) || Math.abs(w) > 4.3) continue;
    const lit = w * (0.5 * n - 0.7 * c), grain = Math.sin(u * 0.42 + v * 2 + w * 1.9) + Math.sin(u * 0.17 - w * 1.1 + v), i = (Math.abs(w) > 3.3 ? lit > 0 ? 3 : 0 : grain > 1.1 ? 1 : grain < -1.25 ? 1 : 2);
    PF.px(p, x, y, Math.abs(u) > 22.4 ? (Math.abs(w) < 1.4 ? '#c08a4c' : '#f6e0ac') : W[i]);
  }
  for (const u of [-18, 18]) for (const w of [-1.6, 1.6]) PF.px(p, Math.round(26.5 + u * c - w * n), Math.round(26.5 + u * n + w * c), '#4a3a44');
  return PF.outline(p, { ink: '#2a1410' });
}
// the golden horseshoe at the end of the road: where his hooves will fall. 0 as it lies, 1 bright
function mkPavshoe(f) {
  const p = PF.create(21, 21), C = f ? ['#ffcf4e', '#ffe48a', '#fff6c8', '#ffffff'] : ['#a8691a', '#eaa92e', '#ffcf4e', '#fff0a8'];
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    const X = x - 10, Y = (y - 9) * 0.95, d = Math.hypot(X * 1.08, Y), a = Math.atan2(Y, X); if (d > 8.4 || d < 4.6 || Math.abs(a - Math.PI / 2) < 0.62) continue;
    PF.px(p, x, y, C[d > 7.4 ? Y < 0 ? 2 : 1 : d < 5.4 ? 0 : Y < -2 ? 3 : 2]);
  }
  for (const a of [-2.9, -2.2, -0.94, -0.24, 0.5, 2.64]) PF.px(p, Math.round(10 + Math.cos(a) * 6), Math.round(9 + Math.sin(a) * 6.4), '#5e3210');
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) PF.px(p, 10 + k * (4 + i), 17, C[2 - (i === 2 ? 1 : 0)]);
  return PF.outline(p, { ink: '#3a1c0c' });
}
// a link of Кот учёный's golden chain, 8 ways: 0–7 seen flat, a ring drawn out, 8–15 edge on
function mkBynlink(f) {
  const p = PF.create(13, 13), a = f % 8 * Math.PI / 8, c = Math.cos(a), n = Math.sin(a);
  for (let y = 1; y < 12; y++) for (let x = 1; x < 12; x++) {
    const X = x - 6, Y = y - 6, u = X * c + Y * n, v = Y * c - X * n, e = Math.hypot(u / 5.1, v / 3.3);
    if (f < 8 ? e <= 1 && e > 0.5 : Math.abs(u) < 4.3 && Math.abs(v) < 1.3) { const h = (f < 8 ? -(X * 0.5 + Y) / 4 : -v * Math.sign(c || 1)) + (Math.abs(u) > 3.4 ? -0.2 : 0); PF.px(p, x, y, h > 0.5 ? '#fff6c0' : h > 0 ? '#ffd45a' : h > -0.6 ? '#e09a2a' : '#a0601a'); }
  }
  return PF.outline(p, { ink: '#3a1c0c' });
}
// a note of his song, three shapes in gold, then in coral
function mkBynnote(f) {
  const p = PF.create(11, 11), C = f < 3 ? ['#fffbe0', '#ffd45a', '#e8942a'] : ['#fff0e4', '#ff9a6a', '#e0506a'];
  [['....#...', '....##..', '....###.', '....#.#.', '....#...', '..###...', '.####...', '..##....'], ['..######', '..######', '..#....#', '..#....#', '..#....#', '.##...##', '###..###', '.#....#.'], ['....#...', '....#...', '....#...', '....#...', '.####...', '#####...', '.###....']][f % 3]
    .forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') PF.px(p, x + 1, y + 1, C[y < 2 ? 0 : y < 5 ? 1 : 2]); });
  return PF.outline(p, { ink: '#4a1428' });
}
// an old letter out of his book: А, Б, Ж, Ѣ, Ѳ
function mkBynword(f) {
  const p = PF.create(9, 9);
  [['..##...', '.#..#..', '.#..#..', '.####..', '#....#.', '##..##.'], ['#####..', '#......', '####...', '#...#..', '#...#..', '####...'], ['#..#..#', '.#.#.#.', '..###..', '.#.#.#.', '#..#..#', '#..#..#'], ['..#....', '#####..', '..#....', '..###..', '..#..#.', '..###..'], ['..###..', '.#...#.', '#######', '#.....#', '.#...#.', '..###..']][f]
    .forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') PF.px(p, x + 1, y + 1, y < 2 ? '#ffffff' : y < 4 ? '#d4ecff' : '#a4c8ff'); });
  return PF.outline(p, { ink: '#1c1c5a' });
}
// his toy: a peasant and a bear, hammers in hand, an anvil between them, on two bars that slide. `mkClack` draws it `z` times as big, the bars at `q`: 1 the peasant has
// struck and the bear's hammer is up, −1 the other way round. `clacktoy`: 5 places of the bars; `clackbig`: the same, for the blow itself
const CLACKWOOD = ['#6a3c14', '#a86a28', '#d89c48', '#f8d488'];
function mkClack(z, q) {
  const p = PF.create(Math.ceil(29 * z), Math.ceil(20 * z)), ink = '#2a1408', S = (c, x0, y0, x1, y1, r0, r1) => PF.capsule(p, x0 * z, y0 * z, x1 * z, y1 * z, r0 * z, r1 * z, c), E = (c, x, y, rx, ry) => PF.ellipse(p, x * z, y * z, rx * z, ry * z, c);
  const bar = (y, d, c) => { for (let j = 0; j < Math.max(1, Math.round(1.3 * z)); j++) PF.line(p, (2.4 + d) * z, y * z + j, (26 + d) * z, y * z + j, j ? c[1] : c[3]); };
  bar(15.6, q * 1.6, CLACKWOOD); bar(17.8, -q * 1.6, CLACKWOOD);
  PF.poly(p, [[12 * z, 11 * z], [17 * z, 11 * z], [16 * z, 12.6 * z], [15.4 * z, 15 * z], [13.4 * z, 15 * z], [13 * z, 12.6 * z]], R.steel.slice(0, 4), { bias: 0.6 });   // the anvil
  for (const [x, dir, u, bear] of [[7.6, 1, q, false], [21.4, -1, -q, true]]) {   // u: 1 he has struck, −1 his hammer is up
    const a = u * 0.24 * dir, fy = 15.4, bx = x + Math.sin(a) * 5, by = fy - Math.cos(a) * 5, tx = x + Math.sin(a) * 9.6, ty = fy - Math.cos(a) * 9.6;
    if (bear) { const C = ['#3e2010', '#6e3e1c', '#9c6230', '#c88c50']; S(C, x, fy - 1.4, bx, by + 0.4, 2.3, 2.9); E(C, tx, ty, 2.7, 2.4); E(C, tx - 1.8, ty - 2, 1, 1); E(C, tx + 1.8, ty - 2, 1, 1); E(['#d09a5c', '#f0c88c', '#ffe6bc'], tx - 1.9, ty + 0.9, 1.6, 1.2); PF.px(p, (tx - 3) * z, (ty + 0.5) * z, ink); PF.px(p, (tx - 1.2) * z, (ty - 0.7) * z, ink); if (z > 1) PF.px(p, (tx - 3) * z + 1, (ty + 0.5) * z, ink); }
    else { S(TOYPANTS, x, fy - 1, x + Math.sin(a) * 2, fy - 3, 1.9, 1.9); S(TOYSHIRT, x + Math.sin(a) * 2.6, fy - 3.4, bx, by, 2.3, 2.1); E(R.skin.slice(1), tx, ty, 2, 2); E(TOYHAIR, tx - 0.4, ty + 1.6, 1.9, 1.2); PF.poly(p, [[(tx - 2.6) * z, (ty - 0.8) * z], [(tx + 2.6) * z, (ty - 0.8) * z], [(tx + 1.4) * z, (ty - 3.4) * z], [(tx - 1.4) * z, (ty - 3.4) * z]], CLACKWOOD); PF.px(p, (tx + 1) * z, ty * z, ink); }
    const h = (u - 1) * -0.95 - 0.2, ax = Math.cos(h) * dir, ay = -Math.sin(h), sx = bx + dir * 1.4, sy = by - 1.6, ex = sx + ax * 5, ey = sy + ay * 5 + (u > 0.5 ? 2.2 : 0);   // the arm and the hammer
    PF.line(p, sx * z, sy * z, ex * z, ey * z, CLACKWOOD[2]); if (z > 1) PF.line(p, sx * z, sy * z + 1, ex * z, ey * z + 1, CLACKWOOD[1]);
    S(R.steel.slice(1), ex + ay * 1.4 * dir, ey - Math.abs(ax) * 1.2, ex - ay * 1.4 * dir, ey + Math.abs(ax) * 1.2, 1.2, 1.2);
    E(bear ? ['#6e3e1c', '#9c6230', '#c88c50'] : R.skin.slice(1), sx + ax * 1.6, sy + ay * 1.6, 0.9, 0.9);
  }
  return PF.outline(p);
}
// Кубарь (`kubar`): a turned and painted top, 8 turns × 5 leans (left to right) × 2 paints (the plain one, and Спящий кубарь: a night sky);
// `kubarlie`: fallen on its side, 4 rolls × 2 paints. KUBAR_PAINT, from the crown down: rim, belt, teeth on the belt, line, zigzag, its ground, wood: [light, body, shade]
const KUBAR_PAINT = [
  { rim: ['#ffe48a', '#e8a62c', '#9a5a10'], belt: ['#ff7a5a', '#d8302c', '#7e1220'], teeth: ['#fff6d8', '#ffe9b0', '#c8a468'], line: ['#ffffff', '#f4dfb0', '#b08850'], zig: ['#8ee06a', '#3a9a3c', '#1c5a2c'], base: ['#fff0c0', '#f0c878', '#a87838'], wood: ['#d8a062', '#a86c34', '#643a1a'] },
  { rim: ['#ffffff', '#c8d4f4', '#7484b8'], belt: ['#5a6ae0', '#2c3494', '#141a54'], teeth: ['#fff8c0', '#ffe27a', '#c89a3a'], line: ['#e8f0ff', '#a8b8f0', '#5a68b0'], zig: ['#c8a0ff', '#7a4ad0', '#40207e'], base: ['#4a58c8', '#242a7c', '#101444'], wood: ['#a8b0d8', '#6a74a8', '#343c6c'] },
];
function kubarSkin(P, v, phi) {   // what is painted at v down from the crown (0–1), at the angle phi round it
  if (v < 0.12) return P.rim;
  if (v < 0.42) return Math.abs(((phi / (Math.PI / 2)) % 1 + 1) % 1 - 0.5) * 2 < 0.62 - (v - 0.12) * 1.7 ? P.teeth : P.belt;
  if (v < 0.5) return P.line;
  if (v < 0.76) return ((phi / (Math.PI / 4)) % 1 + 1) % 1 < 0.5 === v < 0.63 ? P.zig : P.base;
  return P.wood;
}
function mkKubar(f) {
  const p = PF.create(27, 21), P = KUBAR_PAINT[f >= 40 ? 1 : 0], lean = (Math.floor(f / 8) % 5 - 2), turn = f % 8 / 8 * Math.PI / 2, tip = 18, top = 5;
  const mid = y => 13 + lean * (tip - y) * 0.13;
  for (let y = top; y <= tip - 3; y++) {
    const v = (y - top) / (tip - 3 - top), r = 7.6 * Math.pow(1 - Math.pow(v, 1.7), 0.75) + 0.9, cx = mid(y);
    for (let x = Math.ceil(cx - r); x <= cx + r; x++) {
      const u = Math.max(-1, Math.min(1, (x - cx) / r)), c = kubarSkin(P, v, Math.asin(u) + turn);
      PF.px(p, x, y, c[u < -0.35 ? 0 : u > 0.45 ? 2 : 1]);
    }
  }
  for (let y = tip - 2; y <= tip; y++) PF.px(p, Math.round(mid(y)), y, y < tip ? '#d8e0ee' : '#8a94b0');   // the nail it spins on
  const cx = mid(top);   // the crown, seen a little from above
  for (let y = -2; y <= 2; y++) for (let x = -8; x <= 8; x++) {
    const d = Math.hypot(x / 8, y / 2.4); if (d > 1) continue;
    const a = ((Math.atan2(y / 2.4, x / 8) / (Math.PI / 2) + f % 8 / 8) % 1 + 1) % 1;
    PF.px(p, Math.round(cx + x), top - 1 + y + Math.round(-lean * x * 0.06), d > 0.78 ? P.rim[y < 0 ? 0 : 1] : a < 0.5 ? P.belt[1] : P.base[1]);
  }
  const kx = Math.round(mid(1)); PF.px(p, kx, 3, P.rim[1]); PF.px(p, kx + 1, 3, P.rim[2]); PF.px(p, kx, 2, P.rim[0]); PF.px(p, kx + 1, 2, P.rim[1]);   // the knob
  return PF.outline(p);
}
function mkKubarLie(f) {
  const p = PF.create(21, 17), P = KUBAR_PAINT[f >> 2], turn = f % 4 / 4 * Math.PI / 2;
  for (let x = 3; x <= 15; x++) {
    const v = 1 - (x - 3) / 12, w = 1 - v, r = 6.6 * Math.pow(1 - Math.pow(w, 1.7), 0.75) + 0.8;
    for (let y = Math.ceil(9 - r); y <= 9 + r; y++) { const u = Math.max(-1, Math.min(1, (y - 9) / r)), c = kubarSkin(P, w, Math.asin(u) + turn); PF.px(p, 18 - x, y, c[u < -0.35 ? 0 : u > 0.45 ? 2 : 1]); }
  }
  for (let x = 16; x <= 18; x++) PF.px(p, x, 9, '#c8d2e6');
  PF.px(p, 2, 9, P.rim[0]); PF.px(p, 1, 9, P.rim[1]);
  return PF.outline(p);
}
// Золотой полоз (`snakeseg`, `snakehead`). SNAKE_SKIN: his gold, and the emerald of Змеиный царь with gold on it: [line, shade, body, light, shine, mark, mark's shade]
const SNAKE_SKIN = [['#3a1c08', '#a8641a', '#e8a42a', '#ffd65a', '#fff6c0', '#c4481e', '#7e2a12'], ['#06241c', '#0f6a4a', '#1fae6c', '#62e29a', '#d8ffe0', '#ffc83a', '#b87818']];
function mkSnakeSeg(f) {   // 0–5: the dark line round a link 2 … 7 across its half; then for each skin, plain, banded and marked links of the same sizes
  const p = PF.create(17, 17);
  if (f < 6) { const r = f + 3.2; for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) if (Math.hypot(x - 8, y - 8) < r) PF.px(p, x, y, '#1c0c10'); return p; }
  const g = f - 6, r = g % 6 + 2.2, kind = Math.floor(g / 6) % 3, C = SNAKE_SKIN[Math.floor(g / 18)];
  for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) {
    const u = (x - 8) / r, v = (y - 8) / r, d = Math.hypot(u, v); if (d >= 1) continue;
    const lit = -u * 0.35 - v * 0.75 + (1 - d) * 0.35;
    let c = lit > 0.62 ? 4 : lit > 0.3 ? 3 : lit > -0.28 ? 2 : 1;
    if (kind && Math.abs(u) + Math.abs(v) < (kind === 2 ? 0.78 : 0.42) && c < 4) c = lit > -0.1 ? 5 : 6;
    PF.px(p, x, y, C[c]);
  }
  return p;
}
function mkSnakeHead(f) {   // 16 ways round (0 to the right, on clockwise), the mouth shut and open, two skins; the second one has the golden horns
  const p = PF.create(31, 31), a = f % 16 / 16 * Math.PI * 2, open = Math.floor(f / 16) % 2, king = f >= 32, C = SNAKE_SKIN[king ? 1 : 0], ca = Math.cos(a), sa = Math.sin(a), G = ['#8a5210', '#ffc83a', '#fff2b0'];
  const W = [[-8, 4], [-6, 4.6], [-3, 6.6], [0, 6.9], [3, 5.6], [6, 4.1], [9, 3.4], [10.5, 2.2], [11, 0]];
  const half = u => { for (let i = 1; i < W.length; i++) if (u <= W[i][0]) return u < W[0][0] ? 0 : W[i - 1][1] + (W[i][1] - W[i - 1][1]) * (u - W[i - 1][0]) / (W[i][0] - W[i - 1][0]); return 0; };
  const at = (u, v) => [Math.round(15 + u * ca - v * sa), Math.round(15 + u * sa + v * ca)];
  const horns = () => { for (const s of [-1, 1]) for (let i = 0; i <= 14; i++) { const q = i / 14, [x, y] = at(-2 - q * 8, s * (4 + Math.sin(q * 2.4) * 4.4)), up = Math.round(q * 5); if (i < 10) PF.px(p, x, y - up + 1, G[0]); PF.px(p, x, y - up, G[i > 9 ? 2 : 1]); if (i < 7) PF.px(p, x + 1, y - up, G[1]); } };
  for (let y = 0; y < 31; y++) for (let x = 0; x < 31; x++) {
    const X = x - 15, Y = y - 15, u = X * ca + Y * sa, v = -X * sa + Y * ca, w = half(u);
    if (Math.abs(v) >= w) continue;
    const e = v / w, lit = e * (sa * 0.35 - ca * 0.75) + (1 - Math.abs(e)) * 0.45;   // rounded across, lit from above and the left
    let c = C[lit > 0.72 ? 3 : lit > -0.2 ? 2 : 1];
    if (u < -1 && Math.abs(v) < 1.3 + (u + 8) * 0.12) c = C[5];
    if (u > 2 && u < 7 && Math.abs(v) < 1.1) c = C[4];
    if (open && u > 4 && Math.abs(v) < (u - 4) * 0.5) c = u > 7.5 ? '#e8486a' : '#7a1230';
    PF.px(p, x, y, c);
  }
  for (const s of [-1, 1]) {
    const [x, y] = at(2.4, s * 4.1);
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) PF.px(p, x + i - 1, y + j - 1, king ? '#ff5a3c' : '#1a0a12');
    PF.px(p, x - 1, y - 1, '#ffffff'); if (king) PF.px(p, x, y, '#1a0a12');
    if (open) { const [tx, ty] = at(9.4, s * 2.6); PF.px(p, tx, ty, '#ffffff'); PF.px(p, tx, ty + 1, '#ffffff'); }
    else { const [nx, ny] = at(9, s * 1.6); PF.px(p, nx, ny, C[0]); }
  }
  PF.outline(p, { ink: C[0], amount: 0.9 });
  if (king) horns();
  return p;
}
function dominoIcon(p, glass) {
  const C = glass ? ['#2a4a9a', '#5fb8f0', '#b8f0ff', '#ffffff'] : ['#3a3448', '#8a8698', '#c6c2cc', '#ffc24a'];
  [[1.5, 0.95], [6, 0.55], [11, 0]].forEach(([x0, lean], i) => {   // foot, how far it leans
    for (let v = 0; v <= 11; v += 0.5) for (let u = 0; u < 4; u += 0.5) {
      const x = x0 + u * Math.cos(lean * 0.6) + v * Math.sin(lean) * 0.75, y = 14 - v * Math.cos(lean) - u * Math.sin(lean) * 0.3;
      PF.px(p, Math.round(x), Math.round(y), u < 1 ? C[2] : u >= 3 ? C[0] : C[1]);
    }
    for (const v of i === 1 ? [3, 8] : [3, 5.5, 8.5]) PF.px(p, Math.round(x0 + 1.5 + v * Math.sin(lean) * 0.75), Math.round(14 - v * Math.cos(lean)), C[3]);
  });
  if (glass) for (const [x, y] of [[13, 1], [12, 2], [13, 2], [14, 2], [13, 3]]) PF.px(p, x, y, '#ffffff');
}
function kubarIcon(p, night) {
  const P = KUBAR_PAINT[night];
  if (night) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 8) PF.px(p, x, y, d > 7 ? '#6a7ae8' : (x * 7 + y * 5) % 23 === 0 ? '#ffffff' : '#141a4a'); } }
  for (let y = 4; y <= 12; y++) {
    const v = (y - 4) / 8.5, r = 5.4 * Math.pow(1 - Math.pow(v, 1.7), 0.75) + 0.7, cx = 7 + (night ? 0.5 : (12 - y) * 0.16);
    for (let x = Math.ceil(cx - r); x <= cx + r; x++) { const u = Math.max(-1, Math.min(1, (x - cx) / r)); PF.px(p, x, y, kubarSkin(P, v, Math.asin(u) + 0.4)[u < -0.35 ? 0 : u > 0.45 ? 2 : 1]); }
  }
  const c = night ? 7.5 : 8.4;
  for (let y = 2; y <= 4; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot((x - c) / 5.8, (y - 3) / 1.5); if (d <= 1) PF.px(p, x, y, d > 0.72 ? P.rim[0] : P.belt[1]); }
  PF.px(p, Math.round(c), 1, P.rim[1]); PF.px(p, 7, 13, '#e8f0ff'); PF.px(p, 7, 14, '#9aa4c0');
  if (night) { for (const [x, y] of [[12, 1], [13, 1], [14, 1], [13, 2], [12, 3], [13, 3], [14, 3], [10, 5], [11, 5], [10, 6], [10, 7], [11, 7]]) PF.px(p, x, y, '#ffffff'); return; }
  [[1, 15], [2, 14], [3, 13], [2, 12], [1, 11], [1, 10], [2, 9], [3, 9], [4, 10], [6, 11], [8, 11], [10, 11], [12, 10], [13, 11], [14, 12], [14, 13]].forEach(([x, y], i) => { PF.px(p, x, y, i < 3 ? '#8a4a1e' : '#fff2c8'); });   // the whip
}
function snakeIcon(p, k) {
  const C = SNAKE_SKIN[k], ball = (x, y, r, m) => { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i, j); if (d < r) PF.px(p, x + i, y + j, m && d < 1.1 ? C[5] : j < -r * 0.4 ? C[3] : j > r * 0.45 ? C[1] : C[2]); else if (d < r + 0.9 && !PF.get(p, x + i, y + j)) PF.px(p, x + i, y + j, C[0]); } };
  for (let i = 0; i <= 26; i++) { const a = -0.6 + i / 26 * 5.9; ball(Math.round(7 + Math.cos(a) * 5), Math.round(10 + Math.sin(a) * 3.6), Math.min(2.2, 1.1 + i * 0.1), i % 5 === 2); }
  for (const [y, x0, x1] of [[4, 9, 12], [5, 8, 13], [6, 8, 13], [7, 8, 13], [8, 9, 12], [9, 10, 11]]) for (let x = x0; x <= x1; x++) PF.px(p, x, y, x === x0 || x === x1 ? C[1] : y < 6 ? C[3] : C[2]);
  for (const [x, y, c] of [[8, 4, C[0]], [13, 4, C[0]], [9, 3, C[0]], [10, 3, C[0]], [11, 3, C[0]], [12, 3, C[0]], [7, 5, C[0]], [7, 6, C[0]], [14, 5, C[0]], [14, 6, C[0]], [7, 7, C[0]], [14, 7, C[0]], [9, 6, '#1a0a12'], [12, 6, '#1a0a12'], [9, 5, '#ffffff'], [12, 5, '#ffffff'], [10, 4, C[5]], [11, 4, C[5]], [10, 10, '#e8364a'], [10, 11, '#e8364a'], [9, 12, '#e8364a'], [11, 12, '#e8364a']]) PF.px(p, x, y, c);
}
function mkLuchina(f) {
  const p = PF.create(19, 26), evo = f >= 6, k = f % 6;
  if (!evo) {
    for (let j = 0; j <= 13; j++) { const x = 8 + Math.round(j * 0.16 - 1); PF.px(p, x, 25 - j, LUCH_WOOD[j > 11 ? 0 : 2]); PF.px(p, x + 1, 25 - j, LUCH_WOOD[j > 10 ? 0 : 1]); }
    if (k) flameAt(p, LUCH_FIRE, 9.5, 12, k - 1, true); else { PF.px(p, 9, 11, '#ff7a2a'); PF.px(p, 10, 11, '#ffc060'); PF.px(p, 9, 10, '#c8401a'); }
  } else {
    const G = ['#7a4a10', '#d09a2c', '#ffe48a'];
    for (let j = 0; j <= 9; j++) { PF.px(p, 9, 24 - j, G[2]); PF.px(p, 10, 24 - j, G[0]); }
    for (let i = -4; i <= 4; i++) PF.px(p, 9 + i, 25, G[Math.abs(i) > 2 ? 0 : 1]);
    for (let i = -6; i <= 6; i++) PF.px(p, 9 + i, 15 - Math.round(i * i / 14 - 1), G[i < 0 ? 2 : 1]);
    PF.px(p, 9, 14, '#ff6a8a'); PF.px(p, 9, 13, G[2]);
    for (const x of [3, 15]) {
      for (let j = 0; j < 4; j++) { PF.px(p, x - 1, 12 - j, '#f4ecff'); PF.px(p, x, 12 - j, '#cdb8ee'); }
      for (let i = -2; i <= 1; i++) PF.px(p, x + i, 13, G[i < 0 ? 2 : 1]);
      if (k) flameAt(p, SHADOW_FIRE, x - 0.5, 8, (k - 1 + (x > 9 ? 2 : 0)) % 5, false); else PF.px(p, x, 8, '#3a2a4a');
    }
  }
  return PF.outline(p, { ink: evo ? '#14081f' : '#1c1008', amount: 0.75 });
}
function gusliIcon(p, C, evo) {   // 16×16: the same wing of wood, three strings on it
  const rim = evo ? '#ffd86a' : C[4], top = i => i <= 10 ? 10 - i * 0.5 : 5 + (i - 10) * 1.6;
  for (let i = 0; i <= 15; i++) for (let y = Math.round(top(i)); y <= 14; y++) PF.px(p, i, y, y === 14 ? C[1] : y === Math.round(top(i)) || i === 0 ? rim : y === 13 ? (evo ? '#eaa92e' : '#c98a3a') : C[2]);
  for (let i = 0; i < 16; i++) PF.px(p, i, 15, C[0]);
  for (let k = 0; k < 3; k++) { const x1 = 10 + k * 1.6; for (let i = 2; i < x1; i++) PF.px(p, i, Math.round(10.4 + k * 0.9 + (7 + k * 2.2 - 10.4 - k * 0.9) * (i - 2) / (x1 - 2)), evo ? '#ffe48a' : '#fff6d8'); PF.px(p, Math.round(x1) + 1, Math.round(7 + k * 2.2) - 1, '#fffaf0'); PF.px(p, Math.round(x1) + 2, Math.round(7 + k * 2.2) - 1, C[0]); }
  PF.px(p, 7, 11, '#0c0406'); PF.px(p, 8, 11, '#0c0406');
}
function besomIcon(p, C, tie) {   // 16×16: the handle from the top right, the twigs fanning out to the bottom left
  for (let i = 0; i <= 6; i++) { PF.px(p, 14 - i, 1 + i, R.wood[4]); PF.px(p, 15 - i, 1 + i, R.wood[3]); PF.px(p, 15 - i, 2 + i, R.wood[1]); }
  for (let j = -4; j <= 4; j++) for (let i = 0; i <= 7 - (Math.abs(j) > 3 ? 1 : 0); i++) {
    const w = j * (0.28 + i * 0.075), x = 8.5 - i * 0.78 + w * 0.72, y = 7.5 + i * 0.78 + w * 0.72;
    PF.px(p, Math.floor(x), Math.floor(y), C[Math.max(1, Math.min(4, 2 + ((j + 9) % 3 === 0 ? 1 : 0) - (j > 1 ? 1 : 0) + (i > 5 && j % 2 === 0 ? 1 : 0)))]);
  }
  for (const [x, y, c] of [[7, 6, 3], [8, 7, 2], [9, 8, 2], [10, 9, 1], [6, 7, 3], [7, 8, 2], [8, 9, 1]]) PF.px(p, x, y, tie[c]);
}
function mkBroom(f, evo) {
  const C = evo ? BESOM_EVO : BESOM, p = PF.create(44, 34), bend = f === 1 ? -1 : f === 2 ? 1 : 0, cy = 17;
  for (let j = 0; j < 33; j++) {   // twig by twig across the fan, each its own length and shade
    const u = (j - 16) / 16, len = 32 - Math.abs(u) * 6 - (j * 7 % 5), c = 1 + ((j * 5 + 2) % 7 < 3 ? 1 : 0) + (u * -1 > 0.1 ? 1 : 0);
    for (let i = 0; i <= len; i++) {
      const k = i / 32, x = 8 + i, y = cy + u * (2.6 + 10.5 * Math.pow(k, 0.8)) + bend * 5.5 * k * k;
      PF.px(p, Math.floor(x), Math.floor(y), C[Math.min(4, k > 0.85 && j % 3 === 0 ? c + 1 : c)]);
    }
  }
  for (let j = -12; j <= 12; j += 3) {   // dark gaps between the bunches
    const u = j / 12;
    for (let i = 9; i <= 27; i++) { const k = i / 32; if ((i + j + 12) % 5 !== 4) PF.px(p, 8 + i, Math.floor(cy + u * (2.6 + 9.5 * Math.pow(k, 0.8)) + bend * 5.5 * k * k), C[j % 2 ? 0 : 1]); }
  }
  if (evo) for (const [i, u, q] of [[12, -0.7, 0], [18, 0.5, 1], [23, -0.3, 1], [27, 0.8, 0], [15, 0.9, 0], [29, -0.75, 1], [21, 0.05, 0]]) {   // birch leaves
    const k = i / 32, x = 8 + i, y = Math.floor(cy + u * (2.6 + 10.5 * Math.pow(k, 0.8)) + bend * 5.5 * k * k);
    PF.px(p, x, y, C[4]); PF.px(p, x + 1, y, C[3]); PF.px(p, x, y + (q ? 1 : -1), C[3]); PF.px(p, x + 1, y + (q ? 1 : -1), C[2]); PF.px(p, x + 2, y, C[4]);
  }
  const tie = evo ? R.gold : R.red;
  for (const x of [9, 10, 14, 15]) for (let y = -4; y <= 4; y++) if (Math.abs(y) <= (x < 12 ? 3 : 4)) PF.px(p, x, cy + y, tie[y < -1 ? 3 : y < 2 ? 2 : 1]);   // two turns of cord
  for (let x = 0; x < 9; x++) { PF.px(p, x, cy - 1, R.wood[4]); PF.px(p, x, cy, R.wood[3]); PF.px(p, x, cy + 1, R.wood[1]); }   // the handle running in
  return PF.outline(p, { ink: evo ? '#0a160a' : '#180e06', amount: 0.6 });
}

// Свечница: a candle-maker in a russet dress and a linen apron spotted with wax. On the brim of her flat black hat a lit
// candle stands, its wax run down over the brim, its flame leaning with her step (she works by it); a chestnut plait
// hangs down her back. Her near hand holds out a dipping rod: two fresh candles hang from it by their wicks and swing
// as she walks. 31 high: two rows above a common hero's for the flame, two spare below, so her feet stand where theirs do
const CHANDDRESS = ['#2c0e0c', '#58211a', '#86382a', '#b0583c', '#d88a60'];
const CHANDHAIR = ['#3a1a0c', '#6a3418', '#9a5426', '#c47c40'];
const CHANDHAT = ['#0e0c14', '#1e1a28', '#34303f', '#524c60'];
function mkChandler(f) {
  const p = PF.create(23, 31);
  const { walk, sw, b: b0, flow } = heroGait(f), ink = '#0c0a12', b = b0 + 2, w = CHANDDRESS;
  // the plait down her back, tied off with a red thread
  PF.capsule(p, 8.2, 9 + b, 6.4 - flow * 0.5, 16.4 + b, 1.5, 1, CHANDHAIR, { bias: 0.35 });
  PF.px(p, 6 - flow * 0.5, 16.4 + b, R.red[2]); PF.px(p, 6 - flow * 0.6, 17.6 + b, CHANDHAIR[2]);
  // dark shoes under the hem
  PF.ellipse(p, 9.2 - sw * 0.6, 26.6, 1.8, 1, R.peat);
  PF.ellipse(p, 12.4 + sw * 0.6, 26.6 - (walk && sw > 1 ? 0.5 : 0), 1.9, 1.1, R.peat);
  // the russet dress to the ankles, full in the skirt, swaying
  PF.poly(p, [[8, 11 + b], [13.4, 11 + b], [14, 16 + b], [15.8 + flow * 0.5, 25.8], [11, 25.6], [6 - flow * 0.5, 25.8], [7.4, 16 + b]], w, { vShade: 0.5, bias: 0.4 });
  // the linen apron in front, a bow of its strings at the back, drops of wax run down it
  PF.poly(p, [[10.2, 12.6 + b], [13.6, 12.6 + b], [14, 16 + b], [15.2 + flow * 0.4, 24], [10.6, 24.2], [10.2, 16 + b]], LINEN.slice(0, 4), { vShade: 0.3, bias: 0.5 });
  PF.line(p, 7.4, 15.6 + b, 14, 15.6 + b, LINEN[1]); PF.px(p, 7, 16.4 + b, LINEN[2]); PF.px(p, 6.8, 17.4 + b, LINEN[1]);
  for (const [x, y, n] of [[11.4, 17.4, 2], [13.2, 18.6, 3], [12.2, 21, 1]]) for (let i = 0; i <= n; i++) PF.px(p, x, y + i, WAX[i === n ? 2 : 3]);
  // the far arm, sleeve rolled to the elbow, a hand on her apron
  PF.capsule(p, 8.8, 12.2 + b, 8.4 - sw * 0.2, 14.8 + b, 1.4, 1.2, w.slice(1, 4)); PF.ellipse(p, 9 - sw * 0.2, 16 + b, 1.1, 1, R.skin);
  // head: a round face with a rosy cheek, hair showing under the hat
  PF.ellipse(p, 11.6, 8 + b, 2.9, 2.9, R.skin, { bias: 0.55, rim: false });
  PF.ellipse(p, 11.8, 9 + b, 2.8, 2.6, R.skin, { bias: 0.6, rim: false });
  PF.px(p, 13, 8 + b, ink); PF.px(p, 15, 9 + b, R.skin[2]); PF.px(p, 13, 11 + b, R.skin[1]); PF.px(p, 13, 10 + b, '#e08a7a');
  PF.poly(p, [[8, 10.4 + b], [8.2, 5.6 + b], [12, 5.4 + b], [10.6, 7 + b], [9.8, 10 + b]], CHANDHAIR, { bias: 0.4 });
  PF.px(p, 11.6, 6.2 + b, CHANDHAIR[2]);
  // the flat hat: a low crown, a wide brim
  PF.poly(p, [[8.2, 5 + b], [8.8, 2.6 + b], [12.6, 2.6 + b], [13.2, 5 + b]], CHANDHAT, { bias: 0.4 });
  PF.line(p, 6.6, 5 + b, 15.8, 5 + b, CHANDHAT[2]); PF.line(p, 7.2, 6 + b, 11.4, 6 + b, CHANDHAT[1]);
  PF.line(p, 8.4, 4.2 + b, 13, 4.2 + b, w[3]);   // its russet band
  // the near arm held out, the dipping rod in her hand
  const hx = 17 + (walk ? -sw * 0.15 : 0), hy = 12.6 + b;
  PF.capsule(p, 13, 12 + b, hx - 1.6, hy + 0.4, 1.4, 1.2, w.slice(1, 4)); PF.ellipse(p, hx - 0.6, hy, 1.2, 1.1, R.skin);
  const q = PF.outline(p);
  // after the outline, so they stay fine. The candle on the brim, its wax down over the edge, the flame leaning back
  const cx = 14, cy = Math.round(4 + b), lean = walk ? -(f & 1) : f === 5 ? 1 : 0;
  for (let y = cy - 2; y <= cy; y++) { PF.px(q, cx, y, WAX[4]); PF.px(q, cx + 1, y, WAX[2]); }
  PF.px(q, cx + 1, cy + 1, WAX[3]); PF.px(q, cx + 1, cy + 2, WAX[2]); PF.px(q, cx - 1, cy, WAX[2]);
  PF.px(q, cx, cy - 3, R.ember[2]); PF.px(q, cx + 1, cy - 3, R.ember[2]); PF.px(q, cx, cy - 4, R.ember[4]); PF.px(q, cx + 1, cy - 4, R.ember[3]);
  PF.px(q, cx - 1, cy - 4, R.ember[1]); PF.px(q, cx + 2, cy - 4, R.ember[1]); PF.px(q, cx + (lean < 0 ? 0 : 1), cy - 5, R.ember[3]); PF.px(q, cx + (lean > 0 ? 2 : lean < 0 ? -1 : 0), cy - 6 + (f & 1), R.ember[2]);
  // the rod and two candles hanging from it by their wicks, the second swinging a beat after the first
  const rx = Math.round(hx), ry = Math.round(hy) - 1;
  PF.line(q, rx - 3, ry, rx + 5, ry, R.wood[3]); PF.px(q, rx + 5, ry, R.wood[4]); PF.px(q, rx - 1, ry, R.skin[3]);
  for (let k = 0; k < 2; k++) {
    const x = rx + 1 + k * 3, d = walk ? [0, 1, 0, 0][(f + k) & 3] : 0;
    PF.px(q, x, ry + 1, '#3a2a18');
    for (let y = ry + 2; y <= ry + 6 - k; y++) { const o = d && y > ry + 3 ? 1 : 0; PF.px(q, x - o, y, WAX[y === ry + 2 ? 4 : 3]); PF.px(q, x + 1 - o, y, WAX[y === ry + 6 - k ? 0 : 1]); }
  }
  return q;
}

// Метельщица: a yard sweeper out of the autumn forest: a mustard kerchief knotted under her chin, a burgundy quilted
// jacket stitched across, a slate-blue skirt, grey felt boots. Her besom rests on her far shoulder, its twigs up behind her
// head, bound with red cord; a maple leaf has caught on the kerchief, another clings to her hem. 31 high, like Свечница
const SWEEPKERCH = ['#5a3a08', '#a4701a', '#dca630', '#ffdc74'];
const SWEEPJACKET = ['#240a14', '#4c1424', '#7c2438', '#ac4250'];
const SWEEPSKIRT = ['#141a2e', '#283452', '#42537c', '#6c82aa'];
const SWEEPLEAF = ['#8a2408', '#e0601c', '#ffb03c'];
function mkSweeper(f) {
  const p = PF.create(23, 31);
  const { walk, sw, b: b0, flow } = heroGait(f), ink = '#0c0a12', b = b0 + 2, k = SWEEPKERCH, j = SWEEPJACKET;
  // the besom over her far shoulder: twigs fanned up to the left behind her head
  const tx = 6.4 - (walk ? sw * 0.15 : 0), ty = 7.4 + b;
  PF.line(p, tx, ty, 15.6, 17.6 + b, R.wood[3]); PF.line(p, tx - 0.8, ty + 0.6, 14.8, 18.2 + b, R.wood[1]);
  for (let i = -4; i <= 4; i++) for (let q = 0; q <= 7 - (i & 1); q++) {
    const u = i * (0.26 + q * 0.09), x = tx - q * 0.62 + u * 0.78, y = ty - q * 0.8 - u * 0.62;
    PF.px(p, x, y, BESOM[Math.max(1, Math.min(4, 2 + ((i + 9) % 3 === 0 ? 1 : 0) + (i < -1 ? -1 : 0) + (q > 5 && i % 2 === 0 ? 1 : 0)))]);
  }
  for (const [x, y, c] of [[-1.6, -0.6, 3], [-0.6, 0.2, 2], [0.4, 1, 1]]) PF.px(p, tx + x + 0.6, ty + y - 0.4, R.red[c]);
  // grey felt boots
  PF.capsule(p, 9.4 - sw * 0.6, 24, 9.2 - sw * 0.6, 26, 1.7, 1.8, R.stone.slice(1, 4));
  PF.capsule(p, 12.6 + sw * 0.6, 24, 12.8 + sw * 0.6, 26 - (walk && sw > 1 ? 0.6 : 0), 1.8, 1.9, R.stone.slice(1, 4));
  // the skirt to her shins, swaying; a dark line and a light hem
  PF.poly(p, [[8, 16.4 + b], [13.8, 16.4 + b], [16 + flow * 0.4, 24.2], [11, 24.4], [6.2 - flow * 0.5, 24.2]], SWEEPSKIRT, { vShade: 0.45, bias: 0.42 });
  PF.line(p, 6.8 - flow * 0.5, 22.8, 15.4 + flow * 0.4, 22.8, SWEEPSKIRT[3]);
  // the quilted jacket, belted, stitched across
  PF.poly(p, [[7.8, 11 + b], [13.6, 11 + b], [14.6, 18.2 + b], [7, 18.2 + b]], j, { vShade: 0.4, bias: 0.42 });
  PF.line(p, 8, 13 + b, 13.6, 13 + b, j[1]); PF.line(p, 8, 16.8 + b, 14, 16.8 + b, j[1]); PF.line(p, 7.6, 15 + b, 14, 15 + b, R.leather[1]); PF.px(p, 12.4, 15 + b, R.gold[3]);
  PF.px(p, 12.6, 12 + b, R.gold[2]); PF.px(p, 12.8, 14 + b, R.gold[2]);
  // the far arm behind
  PF.capsule(p, 8.6, 12.4 + b, 8.2 - sw * 0.2, 15.6 + b, 1.4, 1.2, j.slice(0, 3));
  // a round, wind-burnt face
  PF.ellipse(p, 11.9, 8.6 + b, 2.9, 2.9, R.skin, { bias: 0.58, rim: false });
  PF.px(p, 13, 8 + b, ink); PF.px(p, 14.6, 9 + b, R.skin[2]); PF.px(p, 13, 10 + b, '#e08a7a'); PF.px(p, 13.2, 10.8 + b, R.skin[1]);
  // the kerchief: over her brow and round, its tails under the chin
  PF.poly(p, [[7.6, 11 + b], [7.2, 6.4 + b], [9.2, 3.8 + b], [12.8, 3.8 + b], [14.6, 6.6 + b], [11.2, 6.6 + b], [10.2, 8.4 + b], [10.6, 11.4 + b]], k, { bias: 0.5, sideShade: 0.4 });
  PF.line(p, 9.4, 4.8 + b, 13.4, 5.2 + b, k[3]); PF.px(p, 8.6, 8 + b, k[1]); PF.px(p, 9, 10 + b, k[1]);
  PF.px(p, 11.4, 12 + b, k[2]); PF.px(p, 12.4, 12.4 + b, k[3]); PF.px(p, 10.8, 13 + b, k[1]); PF.px(p, 12.6, 13.4 + b, k[2]);
  // the near arm across her, its hand on the handle
  PF.capsule(p, 12.6, 12.6 + b, 15.2, 15.8 + b, 1.5, 1.3, j.slice(1, 4)); PF.ellipse(p, 15.6, 17 + b, 1.2, 1.1, R.skin);
  PF.px(p, 16.6, 18.4 + b, R.wood[3]); PF.px(p, 17.4, 19.2 + b, R.wood[2]);
  const q = PF.outline(p);
  // after the outline: the leaf on her kerchief, another on the hem, and one that whirls at her feet as she walks
  const lf = (x, y, c) => { x = Math.round(x); y = Math.round(y); for (const [dx, dy, t] of [[0, 0, c], [-1, 0, 1], [1, 0, 1], [0, -1, c ? 2 : 1], [0, 1, 0]]) PF.px(q, x + dx, y + dy, SWEEPLEAF[t]); };
  lf(9, 5 + b, 2); lf(8 - flow * 0.4, 22, 0);
  if (walk) lf([3, 4, 5, 4][f], [25, 23, 24, 26][f], f & 1 ? 2 : 0); else lf(3, 27, 0);
  return q;
}

// …a heap of dry leaves, humped in the middle, leaf over leaf from the far side to the near. Frames 0, 1: fresh, two
// ways of lying; 2: half burnt down; 3: ash with a few embers
const HEAP_C = [['#5a1a08', '#a83a10', '#e0641c'], ['#6a2c08', '#c86418', '#f49a34'], ['#74480c', '#d09020', '#ffd45c'], ['#3c200c', '#7c4618', '#b0702c']];
const HEAP_ASH = [['#2a2624', '#5a544e', '#8c847a'], ['#1e1a1a', '#443e3a', '#6e665e']];
function mkLeafHeap(f) {
  const p = PF.create(48, 32), cx = 24, cy = 19, ash = [0, 0, 0.5, 0.92][f], low = [1, 1, 0.75, 0.45][f];
  let q = f === 1 ? 77 : 31;
  const rnd = () => (q = (q * 1103 + 12345) % 65536) / 65536, L = [];
  PF.ellipse(p, cx, cy - 2 * low, 19, 8.5 + 2 * low, ash > 0.8 ? ['#1e1a1a', '#3a3430', '#4c4540'] : ['#2c1006', '#4e200c', '#6a2e10'], { bias: 0.4 });
  for (let i = 0; i < 170; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()); L.push([Math.sin(a) * d, cx + Math.cos(a) * d * 21, cy + Math.sin(a) * d * 10 - (1 - d * d) * 9 * low, rnd(), rnd(), rnd()]); }
  L.sort((m, n) => m[0] - n[0] || m[1] - n[1]);
  for (const [, x0, y0, c, t, z] of L) {
    const x = Math.floor(x0), y = Math.floor(y0), C = z < ash ? HEAP_ASH[c < 0.6 ? 0 : 1] : HEAP_C[Math.floor(c * 4)];
    if (t < 0.4) { PF.px(p, x - 1, y, C[1]); PF.px(p, x, y, C[1]); PF.px(p, x + 1, y, C[2]); PF.px(p, x, y - 1, C[2]); PF.px(p, x, y + 1, C[0]); PF.px(p, x + 1, y + 1, C[0]); }
    else if (t < 0.7) { PF.px(p, x, y - 1, C[2]); PF.px(p, x, y, C[1]); PF.px(p, x + 1, y, C[1]); PF.px(p, x + 1, y + 1, C[0]); PF.px(p, x, y + 1, C[0]); }
    else { PF.px(p, x, y, C[2]); PF.px(p, x + 1, y, C[1]); PF.px(p, x + 2, y, C[1]); PF.px(p, x + 1, y + 1, C[0]); }
  }
  if (f === 3) for (const [x, y] of [[18, 17], [27, 15], [32, 20], [22, 21]]) { PF.px(p, x, y, '#ff8a2c'); PF.px(p, x + 1, y, '#c83c10'); }
  return PF.outline(p, { ink: '#160a06', amount: 0.6 });
}

function mkStar() {
  const p = PF.create(13, 13);
  PF.poly(p, starPts(6.5, 7, 6.2, 2.7), R.starG, { bias: 0.38, sideShade: -0.5, rim: false });
  PF.px(p, 6, 6, '#ffffff'); PF.px(p, 5, 7, R.starG[3]);
  return PF.outline(p, { ink: '#5a2a00', amount: 0.5 });
}
function mkBladeBig() {
  const p = PF.create(13, 17);
  PF.poly(p, [[6.5, 0], [12.5, 7], [6.5, 16.5], [0.5, 7]], R.ice, { sideShade: -0.8, vShade: 0.6 });
  PF.poly(p, [[6.5, 3], [9.5, 7], [6.5, 12.5], [3.5, 7]], R.ice.slice(2), { sideShade: -0.8, rim: false });
  PF.line(p, 6, 3, 6, 12, '#ffffff');
  return PF.outline(p, { ink: '#0b2340', amount: 0.55 });
}

function mkFlame(f, ramp = R.ember) {
  const p = PF.create(7, 10);
  const s = [0, 1, 0.4][f];
  PF.ellipse(p, 3.5, 6.5, 3, 3.2, ramp, { rim: false, bias: 0.55 });
  PF.poly(p, [[0.8, 6], [3.5 + s, 0], [6.2, 6]], ramp, { rim: false, flat: 0.75 });
  PF.ellipse(p, 3.5, 7, 1.4, 1.8, ramp.slice(3), { rim: false });
  return p;
}

// Огненный дождь: a cracked obsidian stone falling down-right, a tail of fire streaming up-left
function mkMeteor(f) {
  const p = PF.create(24, 24);
  const s = f ? 1.6 : 0;
  PF.poly(p, [[15.4, 9.4], [1 - s, 1 - s], [9.6, 16.6]], R.lava, { rim: false, flat: 0.5, bias: 0.25 });
  PF.poly(p, [[14.6, 11], [5.4 - s, 4.6 - s], [11.2, 14.6]], R.lava.slice(2), { rim: false, flat: 0.7 });
  PF.ellipse(p, 16, 16, 5.6, 5.1, R.obsid, { bias: 0.3 });
  PF.line(p, 13.2, 13.6, 16.4, 16.2, R.lava[3]); PF.line(p, 16.4, 16.2, 19, 15, R.lava[2]); PF.line(p, 16.4, 16.2, 15.4, 19, R.lava[2]);
  PF.px(p, 13.4, 13, R.lava[4]); PF.px(p, 11.6 - s, 10.6 - s, R.lava[4]); PF.px(p, 18.6, 18.4, R.obsid[4]);
  return PF.outline(p, { ink: '#2a0806', amount: 0.6 });
}

// a leaf tumbling down: broad, turning edge-on, broad the other way
function mkLeaf(f, ramp) {
  const p = PF.create(8, 7);
  if (f === 0) { PF.ellipse(p, 4, 3.4, 3, 1.7, ramp, { bias: 0.4 }); PF.line(p, 1.6, 3.4, 6, 3.4, ramp[0]); PF.px(p, 0.6, 3.6, ramp[0]); }
  else if (f === 1) { PF.line(p, 1, 3.6, 6.6, 3, ramp[2]); PF.px(p, 3.6, 3.2, ramp[3]); }
  else { PF.poly(p, [[1.4, 5.6], [3.6, 1.2], [6.8, 0.8], [5, 4.4]], ramp, { bias: 0.4 }); PF.line(p, 1.6, 5.4, 6, 1.2, ramp[0]); }
  return PF.outline(p, { amount: 0.5 });
}

// ---------- ground decor ----------

function mkTuft(v) {
  const p = PF.create(11, 8);
  const blades = [[[2, 7], [0, 2]], [[4, 7], [3, 0]], [[5, 7], [6, 1]], [[7, 7], [9, 2]], [[6, 7], [8, 4]], [[3, 7], [1, 4]]];
  blades.slice(0, 4 + v).forEach(([[x0, y0], [x1, y1]], i) => PF.line(p, x0, y0, x1, y1, R.grass[3 + (i % 2)]));
  PF.line(p, 2, 7, 7, 7, R.grass[1]);
  return p;
}
function mkFlower(ramp) {
  const p = PF.create(9, 10);
  PF.line(p, 4, 4, 4, 9, R.leaf[2]); PF.px(p, 3, 7, R.leaf[3]); PF.px(p, 5, 8, R.leaf[3]); PF.px(p, 2, 6, R.leaf[2]);
  for (const [x, y] of [[4, 1], [2, 3], [6, 3], [3, 5], [5, 5]]) PF.ellipse(p, x + 0.5, y + 0.5, 1.4, 1.4, ramp, { rim: false });
  PF.px(p, 4, 3, R.gold[3]); PF.px(p, 4, 4, R.gold[1]);
  return PF.outline(p, { color: '#22402c' });
}
function mkStone(v) {
  const p = PF.create(13, 9);
  PF.ellipse(p, 6, 5, v ? 5.5 : 4.5, v ? 3.5 : 3, R.stone);
  if (v) PF.ellipse(p, 10, 6.5, 2.4, 1.8, R.stone);
  PF.ellipse(p, 4, 3.6, 2, 1, R.moss, { rim: false });
  return PF.outline(p, { color: '#1c3426' });
}
function mkMushrooms() {
  const p = PF.create(12, 10);
  for (const [x, y, r] of [[3.5, 4, 3], [8.5, 5.5, 2.3]]) {
    PF.box(p, x - 0.8, y, 1.8, 9 - y, R.bone, { r: 0.5 });
    PF.ellipse(p, x, y, r, r * 0.7, R.red, { clip: (px, py) => py <= y });
    PF.px(p, x - 1, y - 1, '#ffffff'); PF.px(p, x + 1, y - r * 0.5, R.bone[3]);
  }
  return PF.outline(p, { color: '#1c3426' });
}
// Ведьмин круг: a tuft of two pale mushrooms with spotted caps; lit (frame 0), the caps glow mint and the spots shine
const FAIRY_DIM = ['#3c3552', '#6e6690', '#aaa3c8', '#dcd6ee'];
const FAIRY_LIT = ['#2c5a48', '#5fae86', '#a8f0c4', '#eafff2'];
// Болотный огонёк: a cold flame, round at the bottom and drawn up into a tip that sways from frame to frame; a white
// core low in the round, cyan round it, a deep teal rim
function mkBogLight(f) {
  const p = PF.create(11, 15), sway = [0, 1, 1, 0, -1, -1][f % 6], tip = [1, 0, 1, 2, 1, 0][f % 6];
  const RAMP = ['#1f6a7a', '#36a2b4', '#6cd8e4', '#b4f4f8', '#f4ffff'];
  for (let y = 0; y < 15; y++) for (let x = 0; x < 11; x++) {
    let hw, cx;
    if (y >= 9) { const dy = y - 9.5; hw = Math.sqrt(Math.max(0, 3.9 * 3.9 - dy * dy * 1.6)); cx = 5; }
    else { const q = (9 - y) / (9 - tip); hw = 3.7 * (1 - q) + 0.4 * q; cx = 5 + sway * q * q * 1.6; }
    if (y < tip || hw <= 0) continue;
    const d = Math.abs(x - cx) / hw;
    if (d > 1) continue;
    const core = Math.hypot((x - 5) / 2.2, (y - 10) / 2.6), up = y < 6 ? (6 - y) / 6 : 0;
    const k = Math.max(0, Math.min(4, Math.round(4.4 - d * 2.6 - (core > 1 ? 1 : 0) - up * 1.6)));
    PF.px(p, x, y, RAMP[k]);
  }
  return PF.outline(p, { color: '#0c2a30' });
}
// Гремучий газ (the bestiary's picture): a lumpy cloud of yellow firedamp with bubbles in it and a spark catching at its edge
const FIREDAMP = ['#4a5418', '#7a8a26', '#a8ba3c', '#d0e06a', '#eef6a8'];
function mkGasPuff() {
  const p = PF.create(19, 14);
  for (const [x, y, rx, ry] of [[5, 8.4, 4.4, 3.8], [12.4, 8.6, 4.8, 3.8], [9, 5.4, 4.6, 4], [14.6, 5.6, 2.8, 2.6]]) PF.ellipse(p, x, y, rx, ry, FIREDAMP, { bias: 0.45 });
  for (const [x, y] of [[7, 9], [11, 6], [13, 10]]) { PF.px(p, x, y, FIREDAMP[4]); PF.px(p, x + 1, y + 1, FIREDAMP[1]); }   // bubbles
  PF.px(p, 17, 4, '#fff0a0'); PF.px(p, 18, 3, '#ff9a30'); PF.px(p, 16, 3, '#ff9a30'); PF.px(p, 17, 2, '#ff6a20'); PF.px(p, 18, 5, '#ff6a20');   // the spark
  return PF.outline(p, { color: '#1e220a' });
}
function mkFairyShroom(lit) {
  const p = PF.create(10, 11), cap = lit ? FAIRY_LIT : FAIRY_DIM;
  for (const [x, y, r, h] of [[3.5, 4, 3, 10], [7.6, 6.6, 2, 10]]) {
    PF.box(p, x - 0.7, y, 1.6, h - y, lit ? ['#7ab89a', '#c8f0dc', '#f4fff8'] : R.bone.slice(0, 4), { r: 0.4 });
    PF.ellipse(p, x, y, r, r * 0.75, cap, { clip: (px, py) => py <= y + 0.5, bias: 0.5 });
    PF.px(p, Math.round(x - r * 0.45), Math.round(y - r * 0.35), lit ? '#ffffff' : '#c8f0d8');
    if (r > 2.5) { PF.px(p, Math.round(x + 1), Math.round(y - 1), lit ? '#ffffff' : '#c8f0d8'); PF.px(p, Math.round(x - 2), Math.round(y), lit ? '#eaffb0' : '#9ad8b0'); }
  }
  return PF.outline(p, { color: lit ? '#16382c' : '#1c1a2c' });
}
function mkBones() {
  const p = PF.create(14, 7);
  PF.capsule(p, 2, 5, 11, 2, 0.8, 0.8, R.bone);
  for (const [x, y] of [[1.5, 4.5], [2.5, 6], [11.5, 1.5], [12, 3]]) PF.ellipse(p, x, y, 1.1, 1.1, R.bone, { rim: false });
  PF.ellipse(p, 7, 5, 2.3, 1.8, R.bone);
  PF.px(p, 7, 5, R.bone[0]);
  return PF.outline(p, { color: '#1c3426' });
}
function mkBush() {
  const p = PF.create(20, 13);
  for (const [x, y, r] of [[6, 8, 5], [13, 7.5, 5.5], [9.5, 5, 4.5], [16, 9, 3.6]]) PF.ellipse(p, x, y, r, r * 0.85, R.leaf);
  for (const [x, y] of [[7, 6], [12, 9], [15, 5], [5, 9]]) { PF.px(p, x, y, R.red[3]); PF.px(p, x + 1, y, R.red[2]); }
  return PF.outline(p, { color: '#16301f' });
}
function mkStump() {
  const p = PF.create(16, 12);
  PF.box(p, 2, 4, 12, 7, R.wood, { r: 2 });
  PF.ellipse(p, 8, 4, 6, 2.6, ['#c9925a', '#e2b07a'], { flat: 0.5 });
  PF.ellipse(p, 8, 4, 3.6, 1.4, ['#a8703e', '#a8703e'], { flat: 0.5, rim: false });
  PF.ellipse(p, 8, 4, 2, 0.8, ['#d6a06a', '#d6a06a'], { flat: 0.5, rim: false });
  PF.px(p, 8, 4, R.wood[2]);
  PF.line(p, 1, 11, 4, 9, R.wood[2]); PF.line(p, 15, 11, 12, 9, R.wood[1]);
  PF.ellipse(p, 4, 6, 1.6, 1, R.moss, { rim: false });
  return PF.outline(p, { color: '#16301f' });
}
function mkPatch(v) {
  const p = PF.create(44, 20);
  const ramp = v ? ['#356f48', '#3a774c'] : ['#2b5c3c', '#30633f'];
  const n = (x, y) => (Math.sin(x * 1.7 + y * 3.1 + v) + Math.sin(x * 0.6 - y * 1.3)) * 0.06;
  PF.ellipse(p, 22, 10, 21, 9, ramp, { rim: false, dither: 0, flat: 0,
    clip: (x, y) => Math.hypot((x - 22) / 21, (y - 10) / 9) < 0.9 + n(x, y) });
  PF.ellipse(p, 20, 9, 12, 5, ramp, { rim: false, dither: 0, flat: 1,
    clip: (x, y) => Math.hypot((x - 20) / 12, (y - 9) / 5) < 0.85 + n(y, x) });
  return p;
}

// ---------- 16x16 UI icons ----------

function mkIcon(draw) { const p = PF.create(16, 16); draw(p); return PF.outline(p); }
// Мастерство оружия: a medal on a ribbon, bronze on green, silver on blue, gold on red; the gold one has a laurel spray
const BRONZE = ['#4a2412', '#8a4a22', '#c47a3a', '#f0b070'];
function medal(p, metal, ribbon, laurel) {
  PF.poly(p, [[3, 0], [7, 0], [9.2, 7], [6.4, 8]], ribbon.slice(0, 3), { flat: 0.4 });
  PF.poly(p, [[9, 0], [13, 0], [9.6, 8], [6.8, 7]], ribbon.slice(0, 3), { flat: 0.4 });
  PF.line(p, 5, 0, 7.6, 7, ribbon[3]);   // a light stripe down each band
  PF.line(p, 11, 0, 8.4, 7, ribbon[3]);
  PF.ellipse(p, 8, 10.6, 5, 5, metal, { rim: false });
  PF.ellipse(p, 8, 10.6, 3.3, 3.3, [metal[0], metal[1]], { rim: false });   // the sunk face, dark so the star stands out
  for (const [x, y] of [[8, 8], [7, 9], [8, 9], [9, 9], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10], [7, 11], [8, 11], [9, 11], [7, 12], [9, 12]]) PF.px(p, x, y, metal[3]);   // a star
  PF.px(p, 8, 10, '#ffffff');
  for (const [x, y] of [[4, 9], [4, 10], [5, 8]]) PF.px(p, x, y, metal[3]);   // light on the rim
  if (laurel) for (const [x, y] of [[2, 11], [2, 13], [3, 14], [14, 11], [14, 13], [13, 14]]) PF.px(p, x, y, R.leaf ? R.leaf[2] : '#6abe30');
}

const PAW_PAD = ['#160a0e', '#2e1820', '#4a2a34'], BEAR_FUR = ['#24130c', '#5a331c', '#8a5530', '#b47a46', '#d9a468'];   // Медвежья лапа's pads and fur
// Зачарованные пузыри: a glassy bubble for the icons: dark teal glass, a rim that turns pink, mint and white round it,
// a white fleck at the top left
function iconBubble(p, cx, cy, r) {
  PF.ellipse(p, cx, cy, r, r, ['#16304a', '#244a6a', '#36688c', '#4a86a8'], { bias: -0.3 });
  const n = Math.max(10, Math.round(r * 7));
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r), q = (i / n + 0.15) % 1;
    PF.px(p, x, y, q < 0.33 ? '#ffb8e8' : q < 0.66 ? '#a8f8e0' : '#d8f2ff');
  }
  PF.px(p, Math.round(cx - r * 0.45), Math.round(cy - r * 0.45), '#ffffff');
  if (r > 3) PF.px(p, Math.round(cx - r * 0.45) + 1, Math.round(cy - r * 0.45), '#ffffff');
}
const ICON_MAKERS = {
  iSpirit: p => { PF.poly(p, [[2.5, 7], [3.5, 0.5], [7, 4.5]], SPIRIT.slice(0, 4)); PF.poly(p, [[9, 4.5], [12.5, 0.5], [13.5, 7]], SPIRIT.slice(0, 4));
    PF.ellipse(p, 8, 8, 6, 5, SPIRIT.slice(0, 4), { bias: 0.45 }); PF.poly(p, [[4.5, 9], [11.5, 9], [9.5, 15], [6.5, 15]], SPIRIT.slice(2), { flat: 0.5 });
    PF.box(p, 7, 13.5, 2, 1.5, [INK, INK], { rim: false }); PF.line(p, 8, 12, 8, 13, SPIRIT[1]);
    for (const x of [5, 10]) { PF.px(p, x, 7, R.gold[3]); PF.px(p, x + 1, 7, R.gold[2]); } PF.px(p, 3, 2, SPIRIT[4]); },
  iMoonpack: p => { crescent(p, 8, 8, 7.2, MOON, 0.7); PF.ellipse(p, 9.5, 9.5, 4.4, 4, MOONW, { bias: 0.45 }); PF.poly(p, [[6.5, 7.5], [7, 3.5], [9, 6.5]], MOONW); PF.poly(p, [[10.5, 6.5], [12.5, 3.5], [13, 7.5]], MOONW);
    PF.px(p, 8, 9, R.gold[3]); PF.px(p, 11, 9, R.gold[3]); PF.px(p, 9.5, 12, INK); },
  iMirror: p => {   // a gilt hand mirror; in its glass a second, ghostly arrow beside the real one
    PF.capsule(p, 5.5, 11, 2.2, 14.6, 1.3, 1.1, R.wood.slice(1)); PF.px(p, 2, 15, R.gold[2]); PF.px(p, 5, 11.5, R.gold[3]);
    PF.ellipse(p, 9.3, 6.6, 6.2, 6.2, R.gold, { bias: 0.4 });
    PF.ellipse(p, 9.3, 6.6, 4.6, 4.6, ['#0e2140', '#163a62', '#1f527e'], { bias: 0.35, rim: false });
    const arrow = (dx, dy, c, c2) => { for (const [x, y] of [[5, 8], [6, 7], [7, 6]]) PF.px(p, x + dx, y + dy, c2); for (const [x, y] of [[8, 5], [6, 5], [7, 5], [8, 6], [8, 7]]) PF.px(p, x + dx, y + dy, c); };
    arrow(0, -1, '#ffffff', R.ice[3]); arrow(4, 2, R.arcane[3], R.arcane[2]);   // the arrow and its double
    PF.px(p, 15, 2, R.gold[3]); PF.px(p, 14, 1, R.gold[2]); },
  iOwl: p => { PF.ellipse(p, 8, 8.5, 6.8, 6.5, R.ochre, { bias: 0.45 }); PF.poly(p, [[2, 4], [3, 0.5], [6, 3]], R.ochre); PF.poly(p, [[10, 3], [13, 0.5], [14, 4]], R.ochre);
    for (const x of [5, 11]) { PF.ellipse(p, x, 7.5, 2.6, 2.6, R.gold.slice(1), { rim: false }); PF.px(p, x, 7.5, INK); PF.px(p, x - 1, 6.5, '#ffffff'); }
    PF.poly(p, [[7, 10], [9, 10], [8, 12.5]], R.rust.slice(1)); for (const [x, y] of [[5, 13], [8, 14], [11, 13]]) PF.px(p, x, y, R.ochre[1]); },
  iSling: p => {   // a leather sling: two cords from the finger loop at the upper left down to the pouch, a stone in it, a whoosh behind
    PF.line(p, 2, 2, 3, 10, R.leather[3]); PF.line(p, 2, 2, 11, 7, R.leather[2]);
    PF.ellipse(p, 2, 2, 1.6, 1.6, R.leather, { rim: false }); PF.px(p, 2, 2, R.leather[0]);
    PF.ellipse(p, 7.5, 10.5, 4.6, 3, R.leather, { bias: 0.45 });
    PF.ellipse(p, 8, 8.6, 2.7, 2.5, R.stone.slice(1), { bias: 0.4 }); PF.px(p, 7, 7, R.stone[4]);
    for (const [x, y] of [[14, 3], [15, 5], [14, 13], [15, 11], [13, 15]]) PF.px(p, x, y, '#cfd6ea'); },
  iLucky: p => {   // a green stone with a clover leaf in gold, bouncing between three marks
    for (const [x, y] of [[2, 13], [5, 9], [8, 12]]) PF.px(p, x, y, R.green[4]);
    PF.line(p, 2, 13, 5, 9, R.green[2]); PF.line(p, 5, 9, 8, 12, R.green[2]); PF.line(p, 8, 12, 11, 8, R.green[2]);
    PF.ellipse(p, 11, 5.5, 4.2, 4, R.green.slice(0, 4), { bias: 0.4 });
    PF.px(p, 11, 4, R.gold[3]); PF.px(p, 10, 5, R.gold[3]); PF.px(p, 12, 5, R.gold[3]); PF.px(p, 11, 6, R.gold[2]); PF.px(p, 9, 3, R.green[4]); },
  iMedal1: p => medal(p, BRONZE, R.green),
  iMedal2: p => medal(p, R.steel.slice(0, 4), R.blue),
  iMedal3: p => medal(p, R.gold, R.red, true),
  iDisc: p => {   // Зеркальный диск: a silver disc in a brass rim, a glint across it, and a dotted path that glanced off a wall on the left
    PF.line(p, 0, 3, 0, 15, '#8d97b6');
    for (const [x, y] of [[4, 15], [2, 13], [1, 11], [2, 9], [3, 7.5]]) PF.px(p, x, y, '#dfe8f6');
    const c = 9.5, R = 6;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const dx = x + 0.5 - c, dy = y + 0.5 - 6.5, d = Math.hypot(dx, dy), lit = -(dx + dy) / (d || 1) / Math.SQRT2;
      if (d > R) continue;
      if (d > R - 1.3) PF.px(p, x, y, ['#7a4c18', '#c4903a', '#ffe08a'][lit > 0.35 ? 2 : lit > -0.35 ? 1 : 0]);
      else PF.px(p, x, y, ['#6f7b9c', '#aab6d0', '#dfe8f6'][lit * d / R > 0.25 ? 2 : lit * d / R > -0.3 ? 1 : 0]);
    }
    for (let t = -3; t <= 3; t++) PF.px(p, 9 + t, 6 - t, Math.abs(t) < 2 ? '#ffffff' : '#dfe8f6');
    PF.px(p, 9, 6, '#ffd56a'); },
  iPearlDisc: p => {   // Перламутровое зерцало: a pearly disc with a rainbow sheen, a pearl flying off it and a broken arrow it turned
    const PE = ['#ffd6ec', '#d6f4ff', '#fff1c4', '#e8dcf0'], c = 9, R = 6.4;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const dx = x + 0.5 - c, dy = y + 0.5 - 9, d = Math.hypot(dx, dy), lit = -(dx + dy) / (d || 1) / Math.SQRT2;
      if (d > R) continue;
      if (d > R - 1.3) PF.px(p, x, y, ['#7a6496', '#c8b0dc', '#fff6fc'][lit > 0.35 ? 2 : lit > -0.35 ? 1 : 0]);
      else PF.px(p, x, y, PE[Math.floor((dx * 0.6 + dy * 0.4 + d * 0.5 + 40) / 1.6) % 4]);
    }
    for (let t = -3; t <= 3; t++) PF.px(p, 9 + t, 9 - t, Math.abs(t) < 2 ? '#ffffff' : '#fff6fc');
    PF.line(p, 1, 1, 4, 4, '#8a6a3a'); PF.px(p, 1, 3, '#d8d0c0'); PF.px(p, 3, 1, '#d8d0c0');   // the arrow it turned, snapped
    PF.ellipse(p, 1.5, 7, 1.4, 1.4, ['#b8a8d0', '#e8dcf0', '#ffffff'], { rim: false }); PF.px(p, 3, 6, '#ffd6ec'); PF.px(p, 4, 5, '#d6f4ff'); },
  iSouls: p => {   // Фонарь душ: an iron lantern with a pale blue flame, and a soul flying up into it from below on the left
    const M = LAMP_IRON, F = SOUL_FL, G = '#163048';
    lampIcon(p, M, F, G);
    for (const [x, y, c] of [[0, 14, F[0]], [0, 12, F[0]], [1, 11, F[1]], [1, 9, F[1]], [2, 8, F[2]], [2, 7, F[2]], [3, 6, F[2]], [2, 6, F[3]], [3, 5, F[3]]]) PF.px(p, x, y, c);
  },
  iSoulfire: p => {   // Негасимый фонарь: a brass lantern burning deep blue, three souls circling it
    const M = LAMP_BRASS, F = SOUL_FIRE, G = '#1c1e4a';
    lampIcon(p, M, F, G);
    for (const [x, y] of [[1, 4], [14, 7], [2, 13]]) { PF.px(p, x, y, F[3]); PF.px(p, x + 1, y, F[2]); PF.px(p, x, y + 1, F[1]); PF.px(p, x + 1, y + 1, F[2]); }
    PF.px(p, 0, 7, F[1]); PF.px(p, 15, 10, F[1]); PF.px(p, 4, 15, F[1]); PF.px(p, 13, 2, F[0]);
  },
  iThread: p => {   // Серебряная нить: two silver pegs, near and far, a thread between their heads shivering in the middle as it rings
    const M = R.steel, peg = (x, y, tall) => {   // (x, y): the ring's top middle
      PF.px(p, x - 1, y, M[3]); PF.px(p, x, y, M[4]); PF.px(p, x + 1, y, M[2]);
      PF.px(p, x - 1, y + 1, M[3]); PF.px(p, x + 1, y + 1, M[1]); PF.px(p, x - 1, y + 2, M[2]); PF.px(p, x, y + 2, M[3]); PF.px(p, x + 1, y + 2, M[1]);
      for (let k = 3; k <= tall; k++) { PF.px(p, x, y + k, M[k < tall - 2 ? 3 : 2]); if (k < tall - 1) PF.px(p, x + 1, y + k, M[1]); }
      PF.px(p, x - 1, y + tall + 1, '#4a3a2a'); PF.px(p, x, y + tall + 1, '#4a3a2a'); PF.px(p, x + 1, y + tall + 1, '#4a3a2a');   // the earth it is in
    };
    peg(2, 1, 11); peg(13, 5, 8);
    for (let x = 3; x <= 12; x++) {   // the thread, and two faint echoes of it either side in the middle: it shivers
      const q = (x - 3) / 9, y = Math.round(3 + q * 4), mid = x >= 6 && x <= 9;
      PF.px(p, x, y, x === 7 || x === 8 ? '#ffffff' : '#dfe8f6');
      if (mid) { PF.px(p, x, y - 2, x === 6 || x === 9 ? '#4f5c80' : '#7f93bd'); PF.px(p, x, y + 2, x === 6 || x === 9 ? '#4f5c80' : '#7f93bd'); }
    }
    for (const [x, y] of [[7, 0], [8, 0], [6, 10], [9, 11]]) PF.px(p, x, y, '#9fb8e6'); },   // it rings
  iWeb: p => {   // Поющая сеть: four gold pegs, every one tied to every other by a pale gold thread, the middle aglow
    const P = [[2, 3], [13, 2], [14, 12], [2, 13]];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) PF.line(p, P[i][0], P[i][1], P[j][0], P[j][1], (i + j) % 2 ? '#ffe9a8' : R.gold[2]);
    for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) PF.px(p, x, y, '#ffffff');
    for (const [x, y] of P) { PF.px(p, x, y - 1, R.gold[3]); PF.px(p, x - 1, y, R.gold[3]); PF.px(p, x + 1, y, R.gold[1]); PF.px(p, x, y + 1, R.gold[1]); PF.px(p, x, y, '#3a2008'); PF.px(p, x, y + 2, R.gold[2]); } },
  iRaven: p => {   // Чёрный ворон: a raven in flight, side on, wings up, a blue crystal in its claws
    const ink = ['#100e1a', '#24203a', '#3c365c', '#5e5690'];
    PF.poly(p, [[4.5, 8], [0.5, 6.2], [0.5, 10], [4.5, 10.2]], ink, { vShade: 0.5 });   // wedge tail
    PF.ellipse(p, 7.6, 9, 4.2, 2.6, ink);   // body
    PF.ellipse(p, 12, 6.8, 2.4, 2.2, ink);   // head
    PF.line(p, 13.8, 7, 15.6, 7.8, '#8a8898'); PF.px(p, 14.4, 7.6, '#4a4858');   // beak
    PF.poly(p, [[5.5, 8], [2.5, 0.8], [5.5, 0.6], [10, 7.2]], ink, { vShade: 0.3 });   // wing up
    PF.line(p, 3.4, 1.4, 6.4, 6.8, '#9a96e0');   // the sheen on its edge
    PF.ellipse(p, 8.4, 13.2, 1.6, 1.9, ['#0a2a6a', '#2a6ad8', '#7ab8ff', '#e0f4ff'], { bias: 0.6 });   // the crystal
    PF.px(p, 12.6, 6.2, '#ffffff'); },
  iSeers: p => {   // Вещие вороны: a raven with gold eyes and gold-edged wings, two more behind it, a gold crystal in its claws
    const ink = ['#100e1a', '#24203a', '#3c365c', '#5e5690'];
    for (const [x, y] of [[2.5, 3], [11.5, 1.8]]) {   // the two behind, small
      PF.ellipse(p, x, y + 1, 1.8, 1, ink.slice(0, 3)); PF.line(p, x - 1, y + 0.5, x - 2, y - 1.5, ink[2]); PF.px(p, x + 1.5, y + 0.6, R.gold[3]);
    }
    PF.poly(p, [[4.5, 9], [0.5, 7.2], [0.5, 11], [4.5, 11.2]], ink, { vShade: 0.5 });
    PF.ellipse(p, 7.6, 10, 4.2, 2.6, ink);
    PF.ellipse(p, 12, 7.8, 2.4, 2.2, ink);
    PF.line(p, 13.8, 8, 15.6, 8.8, '#8a8898');
    PF.poly(p, [[5.5, 9], [3, 2.6], [6, 2.4], [10, 8.2]], ink, { vShade: 0.3 });
    PF.line(p, 3.8, 3.2, 6.6, 7.8, R.gold[3]);
    PF.ellipse(p, 8.4, 14, 1.5, 1.6, R.gold, { bias: 0.6 });
    PF.px(p, 12.6, 7.2, '#ffd860'); },
  iKite: p => {   // Воздушный змей: a diamond kite up in the top right, its bowed tail waving down to the left, the string to the corner
    const RED = ['#5a0e14', '#a8202a', '#e0423e', '#ff8a6e'], GLD = ['#6a3a0a', '#c07a14', '#f0b62e', '#ffe48a'], BLU = ['#0e1a4e', '#1f3a96', '#3a6ad8', '#8ab4ff'];
    const T = [10.5, 0.5], Rr = [15.5, 4.5], B = [10.5, 11], Lf = [5.5, 4.5], C = [10.5, 4.8];
    PF.poly(p, [T, C, Lf], RED); PF.poly(p, [T, Rr, C], GLD); PF.poly(p, [Lf, C, B], BLU); PF.poly(p, [C, Rr, B], RED);
    PF.line(p, 10.5, 1, 10.5, 10.5, '#3a2414'); PF.line(p, 6, 4.6, 15, 4.6, '#3a2414');
    PF.line(p, 10.5, 11, 15.5, 15.5, '#f4ecd8');   // the string
    const tail = [[10, 11.5], [8.5, 12.6], [7, 12.4], [5.5, 13.4], [4, 13.2], [2.5, 14.2], [1, 14.4]];
    tail.forEach(([x, y], i) => { PF.px(p, x, y, '#2a1a10'); if (i % 2 === 1) { PF.px(p, x, y - 1, i % 4 === 1 ? '#ff6a5a' : '#6aa0ff'); PF.px(p, x, y + 1, i % 4 === 1 ? '#ff6a5a' : '#6aa0ff'); } });   // bows
    PF.px(p, 9, 2.5, '#ffd0c0'); },
  iDragonKite: p => {   // Драконий змей: the dragon face kite, gold horns, glaring eyes, a long scaled body of a tail curling below
    const RED = ['#5a0e14', '#a8202a', '#e0423e', '#ff8a6e'], GLD = ['#6a3a0a', '#c07a14', '#f0b62e', '#ffe48a'];
    for (let i = 0; i < 7; i++) { const x = 3.5 + i * 0.9 - Math.sin(i * 0.9) * 2, y = 15 - i * 0.6 - Math.cos(i * 0.9) * 1.2; PF.ellipse(p, x, y, 1.4 - i * 0.08, 1.2, RED.slice(0, 3)); if (i % 2) PF.px(p, x, y - 0.6, GLD[3]); }   // the body
    PF.ellipse(p, 10, 6.5, 5.4, 5.2, RED, { bias: 0.35 });
    for (const g of [-1, 1]) {
      PF.poly(p, [[10 + g * 2, 2.5], [10 + g * 5.2, 0], [10 + g * 4.4, 3.8]], GLD);
      PF.ellipse(p, 10 + g * 2.4, 6, 1.3, 1.1, ['#c8c0b0', '#ffffff']); PF.px(p, 10 + g * 2.4, 6.1, '#100404');
      PF.line(p, 10 + g * 1.2, 4.6, 10 + g * 3.6, 3.9, '#1a0606');
    }
    PF.line(p, 7.5, 9.6, 12.5, 9.6, '#200404'); PF.px(p, 8.2, 10.2, '#ffffff'); PF.px(p, 11.8, 10.2, '#ffffff'); },
  iWhistle: p => {   // Свисток ласки: a carved wooden whistle (the flat mouthpiece at the left, the window cut in its top, a brass ring
    const W = ['#3a200e', '#6a3e1c', '#9c6630', '#c8924c', '#ecc488'];   // at the end on a red cord), a puff of air, a weasel's head peeking over it
    PF.capsule(p, 12.4, 4.6, 14.4, 3.6, 1.6, 1.4, ['#24120a', '#4e2c14', '#7c4a22', '#a86c34']);   // the weasel, behind
    PF.px(p, 12, 2.4, '#a86c34'); PF.px(p, 14.6, 3, '#0c0a12'); PF.px(p, 15.6, 3.8, '#3a1c14'); PF.px(p, 14.6, 4.6, '#f2e4c4');
    PF.poly(p, [[2, 7.4], [12, 6.6], [12.6, 11], [2, 10.8]], W, { vShade: 0.6, bias: 0.45 });   // the tube
    PF.poly(p, [[0.6, 8], [2.4, 7.6], [2.4, 10.6], [0.6, 10.2]], W.slice(1, 4), { rim: false });   // the mouthpiece
    PF.line(p, 5, 7.6, 7, 7.4, '#140c08'); PF.px(p, 5, 8.4, W[1]);   // the window
    PF.ellipse(p, 13.6, 9, 1.6, 1.6, ['#5a3a0c', '#a87a24', '#e8c058', '#fff0b0']);   // the brass ring
    PF.px(p, 13.6, 9, '#2a1a0a');
    PF.line(p, 14.4, 10.4, 12.6, 14.6, '#a8302a'); PF.line(p, 12.6, 14.6, 9, 15, '#d0483c');   // the cord
    for (const [x, y] of [[0, 5.6], [1.4, 4.4], [0, 12.4], [1.4, 13.6]]) PF.px(p, x, y, '#e8f4ff');   // a puff of air from the mouthpiece
  },
  iStasis: p => {   // Застывший миг: a pocket watch rimed with frost: a pale face in a steel case, the crown and ring on top, the hands
    const ST = ['#1e2a44', '#3c5478', '#6a8cb8', '#a8c8ec', '#e6f4ff'];   // stopped near twelve; frost crystals on its rim, an icicle under it
    PF.ellipse(p, 7.6, 2, 1.6, 1.4, ST.slice(0, 4));   // the ring
    PF.px(p, 7.6, 2, '#0c0a12');
    PF.poly(p, [[6.6, 3], [8.6, 3], [8.6, 4.6], [6.6, 4.6]], ST.slice(1, 4), { rim: false });   // the crown
    PF.ellipse(p, 7.6, 9.6, 6, 5.8, ST.slice(0, 4), { bias: 0.35 });   // the case
    PF.ellipse(p, 7.6, 9.6, 4.2, 4, ['#8aa4c4', '#c4d8ee', '#e6f2ff'], { bias: 0.55, rim: false });   // the face
    for (let i = 0; i < 12; i += 3) { const a = i / 12 * Math.PI * 2; PF.px(p, 7.6 + Math.sin(a) * 3.6, 9.6 - Math.cos(a) * 3.4, '#3c5478'); }   // the hours
    PF.line(p, 7.6, 9.6, 7.6, 6.6, '#1e2a44'); PF.line(p, 7.6, 9.6, 9.6, 8.6, '#1e2a44');   // the hands
    PF.px(p, 7.6, 9.6, '#a8302a');
    for (const [x, y] of [[2, 6], [1.6, 9], [13.4, 6.4], [13.8, 11], [3, 13.6], [11.8, 14.2]]) PF.px(p, x, y, '#ffffff');   // frost on the rim
    PF.line(p, 9.6, 15.2, 9.6, 15.8, '#bfe6ff');   // an icicle
  },
  iCrown: p => {   // Гранёный венец: a gold crown with three pale crystal points, a cut shard flying off it to the right
    const G = R.gold;
    PF.box(p, 1, 10, 11, 3, G, { bias: 0.4 });
    for (const [x, top, w] of [[3, 6, 1.8], [6.5, 3.5, 2.2], [10, 6, 1.8]]) { PF.poly(p, [[x - w, 10.5], [x, top], [x + w, 10.5]], R.ice.slice(1, 4), { flat: 0.6, rim: false }); PF.px(p, Math.round(x) - 1, Math.round(top) + 2, '#ffffff'); }
    for (const x of [2, 5, 8, 11]) PF.px(p, x, 11, G[3]);
    PF.poly(p, [[11, 4], [13, 2.6], [15.5, 1.5], [13.4, 3.6]], R.blue.slice(1), { flat: 0.7, rim: false });   // the shard
    for (const [x, y] of [[10, 5], [9, 6]]) PF.px(p, x, y, '#d4f0ff'); },
  iDiadem: p => {   // Самоцветная диадема: a finer crown with a red stone in the middle, green and blue either side, shards fanning out
    const G = R.gold;
    PF.box(p, 1, 10, 13, 3, G, { bias: 0.4 });
    for (const [x, top, w, r] of [[3.5, 6, 1.8, R.green], [7.5, 3, 2.4, R.red], [11.5, 6, 1.8, R.blue]]) { PF.poly(p, [[x - w, 10.5], [x, top], [x + w, 10.5]], r.slice(1, 4), { flat: 0.6, rim: false }); PF.px(p, Math.round(x) - 1, Math.round(top) + 2, '#ffffff'); }
    for (const x of [2, 5, 10, 13]) PF.px(p, x, 11, G[3]);
    PF.line(p, 1, 3, 3, 1, R.green[3]); PF.line(p, 13, 1, 15, 3, R.blue[3]); PF.px(p, 7, 0, R.red[3]); PF.px(p, 8, 0, R.red[4]); },
  iLasso: p => {   // Аркан: a coil of hemp rope, two turns, its free end running out into an open noose at the top right
    const RP = ['#3a2412', '#6e4a26', '#a8804a', '#dcbc84'];
    const ring = (cx, cy, rx, ry, a0, a1, c) => { for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      PF.px(p, x, y, c != null ? c : Math.sin(a) > 0.35 ? RP[1] : Math.sin(a) < -0.5 ? RP[3] : RP[2]); } };
    ring(5.8, 11.4, 5.2, 3.6, 0, Math.PI * 2); ring(5.8, 11.2, 2.4, 1.4, 0, Math.PI * 2);
    PF.line(p, 10.4, 9.6, 10.8, 8, RP[2]);   // the free end up to the knot
    ring(11.4, 4.2, 4, 3.4, 0, Math.PI * 2);   // the open noose
    PF.px(p, 10, 8, RP[0]); PF.px(p, 11, 8, RP[3]);   // the knot
    for (const [x, y] of [[2, 10], [4, 14], [9, 9]]) PF.px(p, x, y, RP[3]); },
  iNoose: p => {   // Ловчий аркан: the coil with its noose pulled tight round a wolf trap's iron jaw, three turns of the knot
    const RP = ['#3a2412', '#6e4a26', '#a8804a', '#dcbc84'], I = ['#2e2a30', '#524a4c', '#7e7470', '#b8aca2', '#e6ded4'];
    const ring = (cx, cy, rx, ry, c) => { for (let i = 0; i <= 40; i++) { const a = Math.PI * 2 * i / 40, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      PF.px(p, x, y, c != null ? c : Math.sin(a) > 0.35 ? RP[1] : Math.sin(a) < -0.5 ? RP[3] : RP[2]); } };
    ring(5.4, 11.6, 4.8, 3.4); ring(5.4, 11.4, 2.2, 1.3);
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i / 8 * 0.9); PF.px(p, 11.5 + Math.cos(a) * 4, 7 + Math.sin(a) * 4.4, I[2 + (i % 2)]); }   // the iron jaw
    for (const [x, y] of [[8, 5], [10, 3], [13, 3], [15, 5]]) PF.px(p, x, y, I[4]);   // its teeth
    PF.line(p, 9.6, 7.6, 15.4, 7.6, RP[2]); PF.line(p, 9.6, 8.6, 15.4, 8.6, RP[1]);   // the noose drawn tight round it
    for (const x of [11, 12.5, 14]) { PF.px(p, x, 7, RP[3]); PF.px(p, x, 9, RP[0]); }   // turns of the knot
    PF.line(p, 9.8, 9.6, 9, 11, RP[2]); },
  iPipe: p => {   // Колдовская свирель: a reed pipe of pale wood lying corner to corner, three finger holes, a bone mouthpiece
    // at the top right and a green cord round its foot; two green notes rise off it at the top left
    const W = R.wood, NG = '#9cf7b4', ND = '#0c2014';
    PF.capsule(p, 2.6, 13.4, 12.4, 3.6, 1.7, 1.4, W.slice(1, 5), { bias: 0.45 });
    PF.capsule(p, 12.2, 3.8, 13.8, 2.2, 1.5, 1.4, R.bone.slice(1, 4), { bias: 0.45 });   // the mouthpiece
    for (const q of [0.38, 0.52, 0.66]) PF.px(p, Math.round(2.6 + 9.8 * q), Math.round(13.4 - 9.8 * q), W[0]);   // finger holes
    PF.px(p, 4, 11, R.moss[3]); PF.px(p, 5, 12, R.moss[2]); PF.px(p, 3, 12, R.moss[1]);   // the cord
    for (const [x, y] of [[1, 1], [5, 4]]) {   // the notes
      for (const [i, j] of [[1, 0], [2, 0], [1, 1], [1, 2], [0, 3], [1, 3], [0, 4], [1, 4]]) PF.px(p, x + i, y + j, NG);
      PF.px(p, x + 2, y + 1, ND);
    }
  },
  iTumble: p => {   // Перекати-поле: a round tangle of dry stems rolling to the right over a line of ground, two dust puffs
    // behind it and a burr stuck on its rim
    PF.line(p, 0, 15, 15, 15, '#6a5232');
    const B = mkTumble(6, false);
    for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) { const c = PF.get(B, x, y); if (c) PF.px(p, x + 1, y - 1, c); }
    PF.px(p, 13, 6, '#2a3a14'); PF.px(p, 14, 6, '#4a6424'); PF.px(p, 13, 5, '#6a8a34');
    for (const [x, y] of [[0, 13], [1, 12], [0, 11]]) PF.px(p, x, y, '#d8c8a0');
  },
  iAuger: p => {   // Гномий бурав: the auger aslant, its point up to the right: a wooden T-handle across its foot, the
    // thread drawn as light and dark ticks across the shaft, a few wood chips flying off the point
    const C = AUGER_IRON;
    PF.capsule(p, 0.8, 11.2, 4.8, 15.2, 1.3, 1.3, R.wood.slice(1, 5), { bias: 0.4 });
    PF.px(p, 4, 11, R.gold[2]); PF.px(p, 5, 11, R.gold[3]); PF.px(p, 4, 12, R.gold[1]);
    for (let i = 0; i <= 8; i++) {
      const x = 5 + i, y = 10 - i;
      PF.px(p, x, y, C[2]); PF.px(p, x + 1, y + 1, C[1]); PF.px(p, x, y + 1, C[1]);
      if (i % 2 === 0 && i < 8) { PF.px(p, x - 1, y, C[4]); PF.px(p, x + 1, y + 2, C[0]); }
      else PF.px(p, x - 1, y, C[3]);
    }
    PF.px(p, 14, 1, C[3]); PF.px(p, 15, 0, C[4]);
    for (const [x, y, c] of [[12, 0, R.wood[4]], [15, 3, R.wood[3]], [11, 2, R.wood[3]], [14, 5, R.wood[4]]]) PF.px(p, x, y, c);
  },
  iEverauger: p => {   // Вечный бур: the same auger in frost-blue steel with a gold handle, a ring of still blue sparks round its
    // point, as if its turning froze the moment
    const C = AUGER_EVER;
    PF.capsule(p, 0.8, 11.2, 4.8, 15.2, 1.3, 1.3, R.gold, { bias: 0.4 });
    PF.px(p, 4, 11, R.gold[3]); PF.px(p, 5, 11, '#ffffff'); PF.px(p, 4, 12, R.gold[1]);
    for (let i = 0; i <= 8; i++) {
      const x = 5 + i, y = 10 - i;
      PF.px(p, x, y, C[2]); PF.px(p, x + 1, y + 1, C[1]); PF.px(p, x, y + 1, C[1]);
      if (i % 2 === 0 && i < 8) { PF.px(p, x - 1, y, C[4]); PF.px(p, x + 1, y + 2, C[0]); }
      else PF.px(p, x - 1, y, C[3]);
    }
    PF.px(p, 14, 1, C[3]); PF.px(p, 15, 0, '#ffffff');
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; PF.px(p, Math.round(13.5 + Math.cos(a) * 3.2), Math.round(2.5 + Math.sin(a) * 3.2), k % 2 ? C[3] : '#ffffff'); }
  },
  iLuchina: p => {   // Лучина: the splinter alight, and a shadow with claws and eyes reaching away from it
    for (const [x, y, w] of [[8, 15, 7], [8, 14, 8], [9, 13, 7], [9, 12, 6], [10, 11, 6], [10, 10, 5], [10, 9, 6], [10, 8, 2], [13, 8, 1], [15, 8, 1], [10, 7, 1], [15, 7, 1]]) for (let i = 0; i < w; i++) PF.px(p, x + i, y, y > 13 || i === 0 ? '#3c2274' : '#5a3aa0');
    for (const [x, y, c] of [[11, 11, '#ff5a3c'], [12, 12, '#ffd45a'], [14, 11, '#ff5a3c'], [13, 12, '#ffd45a']]) PF.px(p, x, y, c);
    for (let j = 0; j <= 8; j++) { PF.px(p, 1 + Math.round(j * 0.4), 15 - j, LUCH_WOOD[j > 6 ? 0 : 2]); PF.px(p, 2 + Math.round(j * 0.4), 15 - j, LUCH_WOOD[j > 6 ? 0 : 1]); }
    flameAt(p, LUCH_FIRE, 5, 7, 2, true);
  },
  iBow: p => { bowIcon(p, 0); },   // Тугой лук, an arrow on its string
  iTruearrow: p => { bowIcon(p, 1); },   // Верная стрела: gilded, and the way she comes back
  iGorodki: p => { grdIcon(p, 0); },   // Городки: three pins and the bat
  iCleangame: p => { grdIcon(p, 1); },   // Чистая игра: gilded, a thread on the bat
  iDomino: p => { dominoIcon(p, 0); },   // Каменное домино: three slabs falling on each other
  iCrystaldom: p => { dominoIcon(p, 1); },   // Хрустальное домино: of crystal, with a sparkle
  iKubar: p => { kubarIcon(p, 0); },   // Кубарь: a painted top, and the whip curling round it
  iSleeptop: p => { kubarIcon(p, 1); },   // Спящий кубарь: a night-blue one under the moon, asleep
  iPoloz: p => { snakeIcon(p, 0); },   // Золотой полоз: a golden snake wound in a ring, its head over its tail
  iSnaketsar: p => { snakeIcon(p, 1); for (const [x, y, c] of [[8, 4, 1], [8, 3, 1], [7, 2, 0], [7, 1, 2], [13, 4, 1], [13, 3, 1], [14, 2, 0], [14, 1, 2]]) PF.px(p, x, y, ['#b87818', '#ffc83a', '#fff2b0'][c]); },   // Змеиный царь: with his golden horns
  iShadowplay: p => {   // Театр теней: a lit screen, and on it the shadow of two hands that make a wolf's head
    for (let y = 0; y < 15; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7); if (d < 7.7) PF.px(p, x, y, d > 6.6 ? '#a860f0' : d > 5.2 ? '#e4c0ff' : '#fbf0ff'); }
    for (const [x, y, w] of [[4, 2, 1], [6, 2, 1], [4, 3, 2], [6, 3, 2], [4, 4, 5], [3, 5, 8], [3, 6, 11], [3, 7, 10], [3, 8, 6], [3, 9, 9], [3, 10, 8], [4, 11, 4], [4, 12, 4], [4, 13, 5], [4, 14, 5], [4, 15, 5]]) for (let i = 0; i < w; i++) PF.px(p, x + i, y, '#1c0c38');
    PF.px(p, 7, 5, '#ff5a3c'); PF.px(p, 8, 5, '#ffd45a'); PF.px(p, 10, 8, '#f4dcff'); PF.px(p, 12, 8, '#f4dcff');
    for (const [x, y, c] of [[13, 15, '#d09a2c'], [14, 15, '#ffe48a'], [13, 14, '#f4ecff'], [13, 13, '#f4ecff'], [13, 12, '#ffffff'], [13, 11, '#dba6ff'], [13, 10, '#9a4cf0']]) PF.px(p, x, y, c);
  },
  iBeads: p => {   // Стеклянные бусы: a string of beads, snapped, one of them rolling off
    for (const [x, y] of [[3, 0], [4, 0], [5, 1], [2, 6], [4, 11], [10, 12], [13, 8], [12, 2], [11, 1], [10, 1]]) PF.px(p, x, y, '#fff6dc');
    for (const [x, y, c] of [[0, 1, 1], [0, 6, 0], [4, 10, 3], [9, 9, 5], [11, 3, 2]]) {
      const [D, G, T, W] = BEADGLASS[c];
      ['.GGG.', 'GWTGD', 'GTGGD', 'GGGDD', '.DDD.'].forEach((r, v) => [...r].forEach((k, u) => { if (k !== '.') PF.px(p, x + u, y + v, { D, G, T, W }[k]); }));
    }
    const [D, G, T, W] = BEADGLASS[4];
    ['.GG.', 'GWTD', 'GTGD', '.DD.'].forEach((r, v) => [...r].forEach((k, u) => { if (k !== '.') PF.px(p, 6 + u, 4 + v, { D, G, T, W }[k]); }));
  },
  iYawn: p => {   // Сон-трава: a pasque flower wide open, and somebody asleep already
    const [D, B, L, W] = DREAMHERB;
    PF.line(p, 7, 15, 6, 9, '#4a7a3a'); PF.line(p, 8, 15, 7, 9, '#8ab870'); for (const [x, y] of [[4, 13], [5, 12], [10, 13], [9, 12], [3, 12], [11, 12]]) PF.px(p, x, y, '#7aa860');
    for (const [x, y, w, h, c] of [[5, 0, 3, 4, L], [1, 3, 4, 3, L], [8, 3, 4, 3, B], [2, 6, 4, 4, B], [7, 6, 4, 4, D], [4, 3, 5, 5, L]]) for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) if (!((u === 0 || u === w - 1) && (v === 0 || v === h - 1)) || w === 5) PF.px(p, x + u, y + v, c);
    for (const [x, y] of [[6, 1], [2, 4], [3, 4], [5, 3], [4, 4]]) PF.px(p, x, y, W);
    for (const [x, y, c] of [[5, 5, '#ffc83a'], [6, 4, '#fff2a0'], [7, 5, '#ffc83a'], [6, 5, '#fff2a0'], [6, 6, '#e8962a'], [5, 4, '#ffc83a'], [7, 4, '#ffc83a'], [5, 6, '#e8962a'], [7, 6, '#c8701a']]) PF.px(p, x, y, c);
    for (const [x, y] of [[12, 1], [13, 1], [14, 1], [15, 1], [14, 2], [13, 3], [12, 4], [13, 4], [14, 4], [15, 4]]) PF.px(p, x, y, '#dff0ff');
  },
  iComb: p => {   // Гребень Яги: a carved comb, two firs growing out of its teeth
    for (const [x, h] of [[4, 8], [11, 6]]) for (let y = 0; y < h; y++) { const r = Math.floor((y % 3 + Math.floor(y / 3)) * 0.8 + 0.6); PF.line(p, x - r, 8 - h + y, x + r, 8 - h + y, y % 3 === 2 ? '#125046' : '#23805c'); PF.px(p, x - r, 8 - h + y, '#4fb876'); if (!y) PF.px(p, x, 8 - h, '#b0f0a0'); }
    for (let x = 1; x <= 13; x += 2) { PF.line(p, x, 7, x, 11, x === 1 || x === 13 ? '#c88a3c' : '#ffe2a0'); PF.px(p, x, 11, '#a8642a'); }
    PF.poly(p, [[0, 11], [15, 11], [15, 13], [12, 15.4], [3, 15.4], [0, 13]], ['#5a2e10', '#a8642a', '#dc9a4a', '#ffd48a'], { bias: 0.6 });
    for (const [x, y, c] of [[4, 13, '#e0342c'], [7, 13, '#3a9a5c'], [10, 13, '#e0342c']]) PF.px(p, x, y, c);
  },
  iKitovras: p => {   // Китоврас: a golden horseshoe over the planks of his road
    for (let i = 0; i < 4; i++) { const y = 3 + i * 3; PF.line(p, 1, y, 14, y, '#d6a45c'); PF.line(p, 1, y + 1, 14, y + 1, i % 2 ? '#a06a34' : '#b07a3c'); PF.line(p, 1, y + 2, 14, y + 2, '#4a2614'); PF.px(p, 1, y, '#f6e0ac'); PF.px(p, 14, y, '#f6e0ac'); }
    ['...dddddd...', '..dGGGWWGd..', '.dGGgddgGGd.', 'dGGd....dGGd', 'dGgd....dgGd', 'dGGd....dGGd', 'dgGd....dGgd', '.dGGd..dGGd.', '.dgGd..dGgd.', 'dGGGd..dGGGd', '.ddd....ddd.'].forEach((r, y) => { for (let x = 0; x < 12; x++) if (r[x] !== '.') PF.px(p, x + 2, y + 3, { d: '#3a1c0c', g: '#a8691a', G: '#ffcf4e', W: '#fff6c8' }[r[x]]); });
  },
  iBayun: p => {   // Кот учёный: his face in round spectacles, the golden chain under it
    ['.dd..........dd.', '.dpd........dpd.', '.dppd.dddd.dppd.', '.dphhhdHHdhhhpd.', 'dhhhhhdHHdhhhhhd', 'dhhGGGhHHhGGGhhd', 'dhGWBBGhhGWBBGhd', 'dhGBkBGGGGBkBGhd', 'dhGbkbGhhGbkbGhd', '.dhGGGcnncGGGhd.', 'cchhccwwwwcchhcc',
      '.dhcwwwdwdwwchd.', '..dccwwwdwwccd..', '.gGddaccccaddGg.', '..GgGgddddgGgG..', '....gGgGgGgG....'].forEach((r, y) => { for (let x = 0; x < 16; x++) if (r[x] !== '.') PF.px(p, x, y, CATINK[r[x]]); });
  },
  iGoat: p => {   // Коза-дереза: two horns in a bow, the ribbon, a white forehead
    PF.ellipse(p, 8, 12.4, 3.6, 3, GOATFUR); PF.px(p, 6, 12, '#0c0a12'); PF.px(p, 10, 12, '#0c0a12'); PF.px(p, 8, 14, '#d88a98');
    for (const k of [-1, 1]) { PF.capsule(p, 8 + k * 1.8, 9.4, 8 + k * 4, 6.4, 1.3, 1.1, GOATHORN); PF.capsule(p, 8 + k * 4, 6.4, 8 + k * 5.4, 3, 1.1, 0.8, GOATHORN); PF.capsule(p, 8 + k * 5.4, 3, 8 + k * 3.6, 1, 0.8, 0.4, GOATHORN); PF.px(p, 8 + Math.round(k * 4), 7, GOATHORN[0]); PF.px(p, 8 + k * 5, 4, GOATHORN[0]); }
    PF.line(p, 6, 10, 10, 10, '#18a888'); PF.px(p, 8, 10, '#5ae0b8');
  },
  iMitten: p => {   // Рукавичка: fingers up, a rhomb on its back, a fluffy cuff
    const C = { d: '#8c1530', r: '#c92a40', l: '#ee5a5c', o: '#ffa08c', w: '#ffffff', c: '#c9b8c4', g: '#ffd65a' };
    ['......dddd', '.....dlllrd', '....dlolrrrd', '....dllrrrrd', '....dlrwrrrd', '.dd.dlwgwrrd', 'dlrddlrwrrrd', 'dllrdlrrrrrd', '.dlrrrrrrrrd', '..ddrrrrrrrd', '....drwrwrwd', '....dwrwrwrd', '...wwwwwwwwww', '..wcwwcwwcwwcw', '...cwcwwcwwcc'].forEach((row, y) => { for (let x = 0; x < row.length; x++) if (C[row[x]]) PF.px(p, x + 1, y, C[row[x]]); });
  },
  iPyatak: p => {   // Неразменный пятак: the coin, and the way it hops home
    pytPaint(p, 6, 6, 6, 0);
    for (const [x, y, c] of [[15, 5, '#ffe07a'], [14, 7, '#ffc83a'], [14, 9, '#ffc83a'], [13, 12, '#fff6c8'], [12, 13, '#ffc83a'], [11, 14, '#ffc83a'], [9, 13, '#ffc83a'], [7, 14, '#ffc83a'], [5, 15, '#fff6c8'], [3, 14, '#ffc83a'], [1, 15, '#ffe07a']]) { PF.px(p, x, y, c); }
    PF.px(p, 14, 12, '#ffffff'); PF.px(p, 12, 11, '#ffffff'); PF.px(p, 6, 15, '#ffffff'); PF.px(p, 4, 15, '#ffffff');
  },
  iClew: p => {   // Клубок-путеводник: a ball of red wool, its thread off to a golden spark
    clewPaint(p, 6.5, 6.5, 6, 0);
    for (const [x0, y0, x1, y1] of [[7, 13, 9, 14], [9, 14, 12, 14], [12, 14, 14, 12], [14, 12, 13, 10]]) { PF.line(p, x0, y0 + 1, x1, y1 + 1, '#7c0e28'); PF.line(p, x0, y0, x1, y1, '#f0504a'); }
    for (const [x, y, c] of [[13, 8, '#ffe07a'], [12, 8, '#ffc83a'], [14, 8, '#ffc83a'], [13, 7, '#ffc83a'], [13, 9, '#ffc83a'], [13, 6, '#fff6c8'], [15, 8, '#fff6c8'], [11, 8, '#fff6c8'], [13, 8, '#ffffff']]) PF.px(p, x, y, c);
  },
  iClack: p => {   // Игрушечник: a hammer over an anvil on two bars
    PF.line(p, 1, 12, 13, 12, '#f8d488'); PF.line(p, 1, 13, 13, 13, '#a86a28'); PF.line(p, 2, 15, 14, 15, '#d89c48'); PF.line(p, 2, 14, 14, 14, '#6a3c14');
    for (const [y, a, c, k] of [[7, 5, 12, '#c8d2e6'], [8, 4, 12, '#8a94b0'], [9, 6, 10, '#8a94b0'], [10, 6, 10, '#5a6484'], [11, 5, 11, '#5a6484']]) PF.line(p, a, y, c, y, k);
    PF.line(p, 1, 9, 7, 3, '#a86a28'); PF.line(p, 1, 8, 6, 3, '#d89c48');
    PF.poly(p, [[5, 3], [8, 0], [11, 3], [8, 6]], R.steel); PF.px(p, 13, 5, '#ffe27a'); PF.px(p, 14, 3, '#ffffff'); PF.px(p, 12, 3, '#ffe27a'); PF.px(p, 14, 7, '#ffe27a');
  },
  iGild: p => {   // Змеёвка: a little crowned snake in an S
    const L = [[4, 13], [6, 14], [8, 14], [10, 13], [11, 11], [10, 9], [8, 8], [6, 7], [5, 5], [6, 3], [8, 2], [10, 3]];
    for (let i = 1; i < L.length; i++) PF.line(p, L[i - 1][0], L[i - 1][1], L[i][0], L[i][1], ZMEYSKIN[1]);
    for (let i = 1; i < L.length; i++) PF.line(p, L[i - 1][0], L[i - 1][1] - 1, L[i][0], L[i][1] - 1, ZMEYSKIN[2]);
    for (const [x, y, c] of [[11, 3, 2], [12, 3, 2], [11, 4, 2], [12, 4, 1], [10, 4, 2], [10, 2, 3], [11, 2, 3], [12, 2, 3], [11, 3, 0], [13, 4, 1]]) PF.px(p, x, y, ZMEYSKIN[c]);
    for (const [x, y] of [[10, 1], [12, 1], [11, 0], [8, 13], [11, 10], [6, 5]]) PF.px(p, x, y, R.gold[3]);
    PF.px(p, 14, 4, '#e8364a'); PF.px(p, 15, 3, '#e8364a'); PF.px(p, 15, 5, '#e8364a');
  },
  iTale: p => {   // Сказочница: the wolf folded out of two hands, its eye the fire
    const D = '#26124a', M = '#7448c0', L = '#b98cf4';
    for (const [y, a, b] of [[1, 3, 4], [2, 3, 5], [2, 7, 7], [3, 3, 8], [4, 3, 10], [5, 2, 13], [6, 2, 14], [7, 1, 12], [8, 2, 8], [9, 1, 9], [10, 2, 11], [11, 1, 12], [12, 2, 9], [13, 1, 7], [14, 2, 6]]) for (let x = a; x <= b; x++) PF.px(p, x, y, x === a ? M : D);
    for (const [x, y] of [[3, 1], [4, 1], [5, 2], [7, 2], [8, 3], [9, 4], [10, 4], [11, 5], [12, 5], [13, 5], [14, 6]]) PF.px(p, x, y, L);
    for (const [x, y] of [[10, 8], [12, 8], [10, 9], [11, 9], [7, 12]]) PF.px(p, x, y, '#fff4ff');
    PF.px(p, 7, 5, '#ff8a2a'); PF.px(p, 7, 6, '#ffd45a'); PF.px(p, 8, 6, '#fffbe0');
  },
  iGusli: p => {   // Гусли-самогуды: the psaltery aslant, a note flying off it
    gusliIcon(p, GUSLI, false);
    for (const [x, y, c] of [[6, 0, 1], [7, 0, 1], [8, 1, 1], [8, 2, 0], [6, 1, 0], [6, 2, 0], [6, 3, 0], [5, 4, 0], [4, 4, 1], [5, 3, 1], [4, 3, 1], [12, 0, 1], [13, 0, 1], [12, 1, 0], [12, 2, 0], [11, 3, 0], [10, 3, 1], [11, 2, 1], [10, 2, 1], [3, 0, 1], [3, 1, 0], [3, 2, 0], [3, 3, 0], [2, 4, 0], [1, 4, 1], [2, 3, 1], [1, 3, 1]]) PF.px(p, x, y, c ? '#ffe48a' : '#eaa92e');
  },
  iRevel: p => {   // Дым коромыслом: the dark one, smoke arching over it like a yoke
    gusliIcon(p, GUSLI_EVO, true);
    for (const [x, y, c] of [[0, 6, 0], [0, 5, 1], [1, 4, 1], [1, 3, 2], [2, 3, 1], [2, 2, 2], [3, 2, 1], [3, 1, 2], [4, 1, 2], [5, 0, 2], [6, 0, 3], [7, 0, 3], [8, 0, 3], [9, 0, 2], [10, 1, 2], [11, 1, 2], [12, 2, 1], [13, 2, 2], [13, 3, 1], [14, 3, 2], [15, 4, 1], [15, 5, 1], [15, 6, 0], [5, 1, 1], [6, 1, 2], [7, 1, 2], [8, 1, 2], [9, 1, 1], [0, 7, 0], [15, 7, 0]]) PF.px(p, x, y, ['#5a5272', '#8c84a8', '#b8b0cc', '#e4def0'][c]);
  },
  iNeedle: p => {   // Портновская игла: a long steel needle aslant, its point up to the right, red thread through the eye and looped below, a cross-stitch
    needleIcon(p, ['#46506a', '#8c9ab8', '#c8d2e6', '#ffffff'], ['#8a1a2c', '#e8384c', '#ff9a94']);
    for (let i = -2; i <= 2; i++) { PF.px(p, 12 + i, 12 + i, '#e8384c'); PF.px(p, 12 - i, 12 + i, i ? '#ff9a94' : '#e8384c'); }
  },
  iTightsewn: p => {   // Шито-крыто: a gold needle on violet thread, and an eye sewn shut below it
    needleIcon(p, ['#7a4a10', '#c88a20', '#f0b830', '#fff2b0'], ['#5a2490', '#b05cf0', '#e8c4ff']);
    for (let x = 9; x <= 15; x++) PF.px(p, x, 12, '#e8c4ff');
    for (const x of [9, 11, 13, 15]) { PF.px(p, x, 11, '#b05cf0'); PF.px(p, x, 13, '#b05cf0'); }
  },
  iHare: p => {   // Солнечный зайчик: the head of a hare of light, both ears up, rays about it
    const C = HARE_SUN;
    for (const [x, y] of [[1, 8], [14, 8], [2, 4], [13, 4], [2, 13], [13, 13]]) PF.px(p, x, y, C[2]);
    for (const [x, y] of [[0, 8], [15, 8], [1, 3], [14, 3], [1, 14], [14, 14]]) PF.px(p, x, y, C[1]);
    PF.capsule(p, 6, 7, 5, 1.8, 1.5, 1.1, C.slice(1), { bias: 0.5 }); PF.capsule(p, 9.6, 7, 10.6, 1.8, 1.5, 1.1, C.slice(1), { bias: 0.5 });
    PF.line(p, 6, 6, 5, 2, '#ff9a5a'); PF.line(p, 9, 6, 10, 2, '#ff9a5a');
    PF.ellipse(p, 7.8, 10.4, 4.4, 4, C.slice(1), { bias: 0.6 });
    PF.ellipse(p, 7.8, 12, 2.6, 1.8, [C[3], C[4]], { bias: 0.9 });
    PF.px(p, 5, 9, '#7a3208'); PF.px(p, 5, 10, '#7a3208'); PF.px(p, 10, 9, '#7a3208'); PF.px(p, 10, 10, '#7a3208');
    PF.px(p, 7, 11, '#e0641c'); PF.px(p, 8, 11, '#e0641c');
  },
  iSolstice: p => {   // Солнцеворот: a hare of white light sits in the full disc of the sun, long rays to the four sides
    const C = HARE_SUN;
    for (const [dx, dy, n] of [[1, 0, 8], [-1, 0, 8], [0, 1, 8], [0, -1, 8], [1, 1, 6], [-1, 1, 6], [1, -1, 6], [-1, -1, 6]]) for (let k = 5; k < n; k++) PF.px(p, 7.5 + dx * k, 7.5 + dy * k, C[k < n - 1 ? 2 : 1]);
    PF.ellipse(p, 7.5, 7.5, 5.4, 5.4, ['#a84a08', '#d8780e', '#f0a020', '#ffbe34'], { bias: 0.5 });
    ['..w.w..', '..w.w..', '..www..', '..wowo.', '.wwww..', 'wwwww..', '.www.w.'].forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') PF.px(p, x + 4, y + 4, c === 'w' ? C[4] : '#a84a08'); }));
  },
  iBroom: p => {   // Помело: a besom aslant, its twigs down to the left, bound with red cord, two crystals swept before it
    besomIcon(p, BESOM, R.red);
    for (const [x, y] of [[1, 9], [5, 14]]) { PF.px(p, x, y - 1, '#d8f4ff'); PF.px(p, x - 1, y, '#8ad0f8'); PF.px(p, x, y, '#58a8e8'); PF.px(p, x + 1, y, '#3a78c0'); PF.px(p, x, y + 1, '#2a5490'); }
  },
  iNewbroom: p => {   // Новая метла: fresh green birch, bound with gold, a sparkle of cleanness either side
    besomIcon(p, BESOM_EVO, R.gold);
    for (const [x, y] of [[2, 4], [13, 11]]) { PF.px(p, x, y, '#ffffff'); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) PF.px(p, x + dx, y + dy, '#fff0a0'); PF.px(p, x, y - 2, '#ffd54a'); PF.px(p, x, y + 2, '#ffd54a'); }
  },
  iDoll: p => {   // Восковая кукла: the wax doll, arms out, a long pin through its chest from the top right, a red bead on it
    PF.poly(p, [[5, 8], [10, 8], [10.4, 13.2], [4.6, 13.2]], WAX.slice(1), { bias: 0.4 });
    for (let x = 1; x <= 13; x++) { PF.px(p, x, 9, WAX[x < 4 || x > 10 ? 2 : 3]); PF.px(p, x, 10, WAX[x < 4 || x > 10 ? 1 : 2]); }
    for (const x of [6, 8]) for (let y = 13; y <= 15; y++) PF.px(p, x, y, WAX[y === 15 ? 1 : 2]);
    PF.ellipse(p, 7.5, 4.5, 3.7, 3.7, WAX.slice(1), { bias: 0.45 });
    PF.px(p, 6, 4, '#1c1018'); PF.px(p, 9, 4, '#1c1018'); PF.px(p, 7, 6, DOLL_THREAD[0]); PF.px(p, 8, 6, DOLL_THREAD[0]);
    for (let x = 5; x <= 10; x++) PF.px(p, x, 11, x === 7 ? DOLL_THREAD[2] : DOLL_THREAD[1]);
    PF.px(p, 11, 12, DOLL_THREAD[1]); PF.px(p, 11, 13, DOLL_THREAD[0]);
    for (let i = 0; i < 5; i++) PF.px(p, 8 + i, 9 - i, i % 2 ? '#aab4c4' : '#eef2f8');   // the pin
    PF.px(p, 13, 3, '#e8344a'); PF.px(p, 14, 2, '#ffb0b8'); PF.px(p, 14, 3, '#a01828'); PF.px(p, 13, 2, '#ff6a78');
  },
  iPuppeteer: p => {   // Кукловод: the lilac doll hangs on gold strings from a wooden cross
    for (let x = 2; x <= 13; x++) PF.px(p, x, 1, R.wood[x === 2 || x === 13 ? 2 : 3]);
    for (let y = 0; y <= 3; y++) PF.px(p, 7, y, R.wood[y === 0 ? 4 : 2]), PF.px(p, 8, y, R.wood[1]);
    for (let y = 2; y <= 9; y++) { PF.px(p, 2, y, DOLL_GOLD[y % 2 ? 1 : 2]); PF.px(p, 13, y, DOLL_GOLD[y % 2 ? 2 : 1]); }
    PF.px(p, 7, 4, DOLL_GOLD[2]);
    PF.poly(p, [[5.6, 9.5], [9.6, 9.5], [9.9, 13.6], [5.3, 13.6]], WAX_EVO.slice(1), { bias: 0.4 });
    for (let x = 2; x <= 13; x++) { PF.px(p, x, 10, WAX_EVO[x < 5 || x > 10 ? 2 : 3]); PF.px(p, x, 11, WAX_EVO[x < 5 || x > 10 ? 1 : 2]); }
    for (const x of [6, 9]) for (let y = 14; y <= 15; y++) PF.px(p, x, y, WAX_EVO[2]);
    PF.ellipse(p, 7.5, 7, 2.8, 2.6, WAX_EVO.slice(1), { bias: 0.45 });
    PF.px(p, 6, 7, '#1c1018'); PF.px(p, 9, 7, '#1c1018');
    for (let x = 6; x <= 9; x++) PF.px(p, x, 12, x === 7 ? DOLL_GOLD[2] : DOLL_GOLD[1]);
  },
  iDryrush: p => {   // Суховей: a pale sun-bleached bush with streaks of hot wind behind it and a smaller one at its heels
    for (const [x0, y0, x1] of [[0, 3, 4], [0, 7, 3], [1, 11, 5]]) PF.line(p, x0, y0, x1, y0, '#ffd890');
    const B = mkTumble(5, true), Y = mkTumble(2, true);
    for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) { const c = PF.get(B, x, y); if (c) PF.px(p, x + 3, y, c); }
    for (let y = 0; y < Y.h; y++) for (let x = 0; x < Y.w; x++) { const c = PF.get(Y, x, y); if (c) PF.px(p, x + 9, y + 9, c); }
    PF.px(p, 15, 15, '#ff9a3a'); PF.px(p, 1, 15, '#ff9a3a');
  },
  iFoxpipe: p => {   // Лисья свирель: the same pipe darker and finer, gold bands at both ends, a fox-tail tassel hanging off its
    // middle on a red cord, white at the tip; the notes gone orange
    const W = R.wood, FOX = ['#5a2408', '#a8480e', '#e07020', '#ff9a3a', '#ffc078'], NG = '#ffb060', ND = '#2a1006';
    PF.capsule(p, 2.6, 12.4, 12.4, 2.6, 1.7, 1.4, W.slice(0, 4), { bias: 0.45 });
    PF.capsule(p, 12.2, 2.8, 13.8, 1.2, 1.5, 1.4, R.gold.slice(1, 4), { bias: 0.45 });
    PF.px(p, 3, 12, R.gold[2]); PF.px(p, 4, 11, R.gold[3]);
    for (const q of [0.36, 0.64]) PF.px(p, Math.round(2.6 + 9.8 * q), Math.round(12.4 - 9.8 * q), W[0]);
    PF.line(p, 7.5, 8, 8.5, 10, R.red[2]);   // the cord
    PF.ellipse(p, 9, 12.4, 1.9, 2.6, FOX.slice(1, 5), { rim: false });   // the tassel
    PF.px(p, 9, 15, '#f0eef6'); PF.px(p, 10, 14, '#ffffff'); PF.px(p, 8, 14, '#c8c6d4');
    for (const [x, y] of [[1, 1], [4, 4]]) {
      for (const [i, j] of [[1, 0], [2, 0], [1, 1], [1, 2], [0, 3], [1, 3], [0, 4], [1, 4]]) PF.px(p, x + i, y + j, NG);
      PF.px(p, x + 2, y + 1, ND);
    }
  },
  iTrap: p => {   // Волчий капкан: an iron jaw trap seen from above and a little to the side, jaws open, teeth in, the pan in
    const I = ['#141218', '#2e2a30', '#524a4c', '#7e7470', '#b8aca2', '#e6ded4'];   // the middle, springs out to the sides, a chain
    PF.ellipse(p, 8, 13, 7.4, 1.6, ['#1e1a10', '#3a3220', '#5a4c2e'], { flat: 0.4 });   // its shadow on the earth
    PF.line(p, 0, 9, 3, 9, I[3]); PF.line(p, 13, 9, 16, 9, I[3]); PF.px(p, 0, 8, I[4]); PF.px(p, 16, 8, I[4]);
    PF.fill(p, 1, 3, 15, 15, (x, y) => { const d = Math.hypot((x - 8) / 6.4, (y - 9) / 4.6); return d <= 1 && d > 0.6 ? [(x - 8) / 7, (y - 9) / 5, 0.8] : null; }, I.slice(1, 5), { bias: 0.45 });
    for (const [x, y] of [[4, 6], [6, 5], [8, 5], [10, 5], [12, 6], [4, 12], [6, 13], [8, 13], [10, 13], [12, 12], [3, 9], [13, 9]]) PF.px(p, x, y, I[5]);
    PF.ellipse(p, 8, 9, 2.2, 1.4, I.slice(2, 5), { rim: false });
    PF.px(p, 3, 11, '#7a3e1e'); PF.px(p, 12, 7, '#7a3e1e');
    for (const [x, y] of [[13, 13], [14, 14], [15, 15]]) PF.px(p, x, y, I[3]);
  },
  iStakes: p => {   // Частокол: three sharpened stakes in a row on a heap of earth, lashed together with rope, the middle one tallest
    const W = ['#5a3a1c', '#8a6034', '#c09058', '#e4c48c', '#f6e6c0'], BK = ['#22140c', '#40261a', '#64402a', '#8c6040', '#b88a5c'];
    PF.ellipse(p, 8, 14.5, 7.4, 1.6, ['#1e1a10', '#3a3220', '#5a4c2e', '#7c6a3e'], { flat: 0.45 });
    for (const [x, t] of [[3.5, 4], [8, 1], [12.5, 3]]) {
      PF.capsule(p, x, 14.5, x, t + 5, 1.7, 1.6, BK);
      PF.poly(p, [[x - 1.9, t + 5.4], [x, t], [x + 0.1, t + 5.4]], W.slice(2), { vShade: -0.5 });
      PF.poly(p, [[x + 0.1, t + 5.4], [x + 0.1, t], [x + 1.9, t + 5.4]], W.slice(0, 3), { vShade: -0.5 });
      PF.px(p, x, t + 1, W[4]);
    }
    PF.line(p, 2, 9, 14, 9, '#c8a460'); PF.line(p, 2, 10, 14, 10, '#8c6a34'); },
  iStockade: p => {   // Калёный острог: an arc of stakes round a heap of earth, their points glowing red-hot, sparks over them
    const H = ['#5a1206', '#b0300c', '#f06a1a', '#ffb040', '#fff0b0'], BK = ['#22140c', '#40261a', '#64402a', '#8c6040', '#b88a5c'];
    PF.ellipse(p, 8, 13.5, 7.6, 2.4, ['#1e1a10', '#3a3220', '#5a4c2e', '#7c6a3e'], { flat: 0.4 });
    for (const [x, b, t] of [[1.8, 14.2, 7], [5, 12.4, 3.5], [8, 12, 2.2], [11, 12.4, 3.5], [14.2, 14.2, 7]]) {
      PF.capsule(p, x, b + 1, x, t + 4.4, 1.4, 1.3, BK);
      PF.poly(p, [[x - 1.6, t + 4.6], [x, t], [x + 1.6, t + 4.6]], H.slice(1), { vShade: -0.6 });
      PF.px(p, x, t + 0.6, H[4]);
    }
    for (const [x, y] of [[3, 1], [9.5, 0], [13, 1.5]]) PF.px(p, x, y, '#ffcf60'); },
  iBubble: p => {   // Зачарованные пузыри: a big glassy bubble with a play of colour on its rim, a little one drifting up beside it
    iconBubble(p, 6.5, 9, 5.4); iconBubble(p, 13, 3.6, 2.3); PF.px(p, 13.5, 8.5, '#e8f6ff'); },
  iFroth: p => {   // Пенная гроздь: a cluster of bubbles, a big one bursting into three small ones, droplets flying
    iconBubble(p, 6, 10, 4.6); iconBubble(p, 12.4, 10.6, 2.6); iconBubble(p, 11.2, 4.4, 2.4); iconBubble(p, 4.6, 3, 1.8);
    for (const [x, y] of [[9, 1], [14.5, 6.5], [1, 7], [15, 14]]) PF.px(p, x, y, '#e8f6ff'); },
  iSpores: p => {   // Гриб-пылевик: a round puffball sitting in the grass, a cloud of spores bursting from the hole in its top
    const PB = ['#4a3824', '#94784c', '#d2bb86', '#f2e8c4'], SPO = ['#4e5c18', '#93a83c', '#cfdd6c', '#f4f8c4'];
    PF.ellipse(p, 7.5, 11, 5.6, 4.4, PB, { bias: 0.4 });
    for (const [x, y] of [[4, 10], [6, 12], [9, 10], [10, 13], [5, 13]]) PF.px(p, x, y, PB[1]);
    PF.px(p, 7, 7, PB[0]); PF.px(p, 8, 7, PB[0]);   // the hole it puffs from
    for (const [x, y, r] of [[8.5, 4.6, 1.9], [11.8, 2.8, 1.8], [5.2, 3.4, 1.4], [14, 5.2, 1.1]]) PF.ellipse(p, x, y, r, r, SPO, { bias: 0.45 });
    for (const [x, y] of [[2, 1], [9, 0.6], [15, 1.4]]) PF.px(p, x, y, SPO[2]);
    PF.line(p, 1, 15, 3, 13, R.leaf[2]); PF.line(p, 13, 15, 14.5, 12.5, R.leaf[2]); PF.line(p, 2, 15, 14, 15, R.leaf[1]); },
  iMycel: p => {   // Грибница: three puffballs on white threads of mycelium, a ring of spores round them
    const PB = ['#4a3824', '#94784c', '#d2bb86', '#f2e8c4'], SPO = ['#4e5c18', '#93a83c', '#cfdd6c', '#f4f8c4'], TH = '#e8e4d4';
    for (let i = 0; i < 14; i++) { const a = Math.PI * (1.05 + i / 13 * 0.9), x = 7.5 + Math.cos(a) * 7, y = 8.5 + Math.sin(a) * 7; PF.px(p, x, y, i % 3 ? SPO[2] : SPO[3]); }
    PF.line(p, 0.5, 14.5, 15, 14.5, TH); PF.line(p, 3, 14.5, 1.5, 12.5, TH); PF.line(p, 12, 14.5, 14.5, 12, TH); PF.line(p, 7.5, 15, 8, 13, TH);
    PF.ellipse(p, 4.3, 11.6, 3, 2.6, PB, { bias: 0.4 }); PF.ellipse(p, 11, 11, 3.8, 3.3, PB, { bias: 0.4 }); PF.ellipse(p, 7.6, 13, 2, 1.7, PB, { bias: 0.4 });
    PF.px(p, 4, 9.5, PB[0]); PF.px(p, 11, 8, PB[0]); PF.px(p, 10, 12, PB[1]); PF.px(p, 3, 12, PB[1]);
    PF.ellipse(p, 11, 5.4, 1.6, 1.4, SPO, { bias: 0.45 }); PF.ellipse(p, 4.6, 7, 1.3, 1.2, SPO, { bias: 0.45 }); },
  iBees: p => {   // Пчелиный рой: three striped bees in flight, wings up, the dotted lines of their flight behind them
    for (const [x, y] of [[1, 12], [3, 13], [5, 12], [9, 14], [11, 15], [13, 6], [14, 8]]) PF.px(p, x, y, '#e8dca0');
    const bee = (x, y, big) => {
      PF.ellipse(p, x, y, big ? 2.6 : 2.1, big ? 1.8 : 1.5, ['#b07a10', '#ffd23a', '#fff0a0'], { bias: 0.4 });   // the body
      PF.line(p, x, Math.round(y - 1.5), x, Math.round(y + 1.5), '#2a2014');   // stripes
      if (big) PF.line(p, x - 2, Math.round(y - 1), x - 2, Math.round(y + 1), '#2a2014');
      PF.px(p, Math.round(x + (big ? 3 : 2.5)), Math.round(y), '#2a2014');   // the head
      PF.px(p, Math.round(x - (big ? 3 : 2.5)), Math.round(y), '#4a3a24');   // the sting
      PF.ellipse(p, x - 0.5, y - 2.6, 1.4, 1, ['#a8c0e0', '#e8f0ff', '#ffffff'], { rim: false });   // the wing
    };
    bee(5, 9, true); bee(11, 3.5, false); bee(11.5, 11, true); },
  iHive: p => {   // Гнев улья: a straw skep with its dark doorway, and red angry bees boiling out of it
    PF.ellipse(p, 7.5, 9, 5.6, 5.4, ['#7a4c18', '#c4903a', '#ecc06a'], { bias: 0.4 });   // the dome of straw
    for (const y of [6, 9, 12]) PF.line(p, 3, y, 12, y, '#8a5a1e');   // its coils
    PF.line(p, 2, 14, 13, 14, '#5a3410');   // the board it stands on
    PF.ellipse(p, 7.5, 12.6, 1.6, 1.2, ['#1a1008', '#2a1810', '#3a2414'], { rim: false });   // the doorway
    for (const [x, y] of [[2, 2], [12, 1], [14, 5]]) {   // angry bees round it
      PF.px(p, x, y, '#ff6a3a'); PF.px(p, x + 1, y, '#2a1410'); PF.px(p, x - 1, y, '#ff6a3a'); PF.px(p, x, y - 1, '#ffffff');
    }
    PF.px(p, 4, 4, '#ff9a6a'); PF.px(p, 10, 3, '#ff9a6a'); },
  iPlantain: p => {   // Подорожник: a broad oval plantain leaf on its stalk, tilted up to the right, the ribs running its length
    // side by side and meeting at the base, a dew drop catching the light on it
    const LF = ['#123a1e', '#1f5a2c', '#2f7e3a', '#4aa44a', '#7cd06a', '#c4f0a8'];
    const bx = 3.6, by = 12.6, tx = 13.2, ty = 2.6, ax = tx - bx, ay = ty - by, L = Math.hypot(ax, ay), ux = ax / L, uy = ay / L;
    const wid = u => u <= 0 || u >= 1 ? 0 : 4.6 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.8);
    const inside = (x, y) => { const dx = x - bx, dy = y - by, u = (dx * ux + dy * uy) / L, v = -dx * uy + dy * ux; return [u, v, Math.abs(v) < wid(u)]; };
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const [u, v, inn] = inside(x + 0.5, y + 0.5);
      if (!inn) continue;
      const w = wid(u), r = v / w, edge = !inside(x + 1.5, y + 0.5)[2] || !inside(x - 0.5, y + 0.5)[2] || !inside(x + 0.5, y + 1.5)[2] || !inside(x + 0.5, y - 0.5)[2];
      let c = r < 0 ? 4 : 3;   // the upper half catches the light
      if (Math.abs(r) > 0.7) c--;
      const rib = Math.min(Math.abs(r), Math.abs(Math.abs(r) - 0.42), Math.abs(Math.abs(r) - 0.78));
      if (rib < 0.12 && u > 0.08 && u < 0.92) c = Math.abs(r) < 0.12 ? 5 : 2;
      if (edge) c = 0;
      PF.px(p, x, y, LF[Math.max(0, c)]);
    }
    for (const [x, y] of [[0, 15], [1, 15], [1, 14], [2, 14], [2, 13], [3, 13]]) PF.px(p, x, y, LF[x < 2 ? 1 : 2]);   // the stalk
    PF.px(p, 9, 8, '#e8fff4'); PF.px(p, 10, 8, '#9adcc0'); PF.px(p, 9, 9, '#9adcc0');   // a dew drop
  },
  iVeil: p => {   // Туманная вуаль: three drifting bands of pale mist, a red orb sinking into them with its trail gone faint
    const MI = ['#4a5878', '#8a9ab8', '#c4d0e4', '#eef3fb'];
    for (const [y, x0, x1, ph] of [[5, 1, 12, 0], [9, 3, 15, 1.6], [13, 0, 11, 3.1]]) {
      for (let x = x0; x <= x1; x++) {
        const w = Math.sin(x * 0.9 + ph), yy = Math.round(y + w * 0.7);
        PF.px(p, x, yy, MI[x === x0 || x === x1 ? 1 : 2]); PF.px(p, x, yy + 1, MI[x === x0 || x === x1 ? 0 : 1]);
        if ((x + Math.round(ph * 2)) % 4 === 0) PF.px(p, x, yy - 1, MI[3]);
      }
    }
    PF.px(p, 14, 1, '#7a2a40'); PF.px(p, 13, 2, '#a83a58');   // the orb's trail, fading as it slows
    PF.ellipse(p, 11.5, 4.5, 1.8, 1.8, ['#5a1628', '#c8345a', '#ff7a9a'], { bias: 0.3 });
  },
  iShell: p => {   // Перламутровая раковина: a scallop fanned out from its hinge, pearly ribs with a rainbow sheen, a pearl by it
    const PE = ['#3a2a4a', '#6e5488', '#b49ac6', '#e2cfea', '#fff6fc'], hx = 7.5, hy = 14;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const dx = x + 0.5 - hx, dy = hy - (y + 0.5), an = Math.atan2(dx, dy), d = Math.hypot(dx, dy);
      if (Math.abs(an) > 0.98 || d > 11.6 - 0.9 * Math.abs(Math.sin((an + 0.19) * 8.27))) continue;   // a bump between each pair of ribs
      PF.px(p, x, y, PE[d > 7.5 ? 3 : 2]);
    }
    for (const an of [-0.76, -0.38, 0, 0.38, 0.76]) {   // the ribs: a groove, and light along its left side
      const ux = Math.sin(an), uy = -Math.cos(an);
      PF.line(p, hx + ux * 2.5, hy + uy * 2.5, hx + ux * 10.6, hy + uy * 10.6, PE[1]);
      PF.line(p, hx + ux * 4 - 0.9, hy + uy * 4, hx + ux * 9.6 - 0.9, hy + uy * 9.6, PE[4]);
    }
    PF.box(p, 4.6, 12.2, 6, 2.8, ['#3a2a4a', '#6e5488', '#b49ac6'], { r: 0.6 });   // the hinge and its little ears
    for (const [x, y, c] of [[4, 6, '#ffd6ec'], [6, 4, '#d6f4ff'], [9, 4, '#fff1c4']]) PF.px(p, x, y, c);   // a rainbow sheen
    PF.ellipse(p, 13.2, 13.2, 1.8, 1.8, ['#8a7aa0', '#d8cce8', '#fbf4ff'], { bias: 0.3 });   // a pearl
    PF.px(p, 12.7, 12.5, '#ffffff'); },
  iRevenge: p => {   // Медальон возмездия: a bronze medallion with a red gem like an angry eye, steel spikes standing out round its rim
    for (let i = 0; i < 8; i++) {   // the spikes, between the compass points so the round face reads first
      const a = (i + 0.5) / 8 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      PF.line(p, 7.5 + c * 5, 7.5 + sn * 5, 7.5 + c * 7.4, 7.5 + sn * 7.4, i < 4 ? R.steel[2] : R.steel[3]);
    }
    PF.ellipse(p, 7.5, 7.5, 5.4, 5.4, R.gold, { rim: false });
    PF.ellipse(p, 7.5, 7.5, 3.6, 3.6, [R.gold[0], R.gold[1]], { rim: false });   // the sunk face
    PF.ellipse(p, 7.5, 7.5, 2.2, 2.2, R.red.slice(1, 4), { rim: false });   // the gem
    PF.px(p, 6, 6, R.red[4]); PF.px(p, 7, 6, '#ffffff');   // its glint
    for (const [x, y] of [[4, 3], [3, 4], [3, 5]]) PF.px(p, x, y, R.gold[3]); },   // light on the rim
  iMark: p => {   // Знак ловчего: a flint arrowhead with barbs on a red cord, a red hunting ring painted on it, a hawk's feather at its bind
    PF.line(p, 14, 0, 11, 3, R.bone[2]); PF.px(p, 15, 0, R.bone[3]); PF.px(p, 13, 0, R.bone[1]); PF.px(p, 14, 1, R.bone[1]);   // the feather
    for (const [x, y] of [[7, 0], [8, 0], [6, 1], [9, 1]]) PF.px(p, x, y, R.red[3]);   // the cord's loop
    PF.poly(p, [[2.6, 4.2], [5.6, 6.4], [10.4, 6.4], [13.4, 4.2], [12.4, 9.4], [8, 15.6], [3.6, 9.4]], R.stone.slice(1), { bias: 0.35 });
    for (const [x, y] of [[4, 9], [11, 9], [6, 13], [9, 13]]) PF.px(p, x, y, R.stone[1]);   // knapped chips along its edges
    for (let x = 6; x <= 9; x++) { PF.px(p, x, 2, x % 2 ? R.red[3] : R.red[2]); PF.px(p, x, 3, x % 2 ? R.red[2] : R.red[3]); PF.px(p, x, 4, x % 2 ? R.red[1] : R.red[2]); }   // the binding round its tang
    for (const [x, y] of [[7, 7], [8, 7], [6, 8], [9, 8], [6, 9], [9, 9], [7, 10], [8, 10]]) PF.px(p, x, y, R.red[3]);   // the painted ring
    PF.px(p, 7, 8, R.stone[4]); PF.px(p, 8, 8, R.stone[3]); PF.px(p, 7, 9, R.stone[3]); PF.px(p, 8, 9, R.stone[2]);
    PF.px(p, 3, 5, R.stone[4]); PF.px(p, 12, 5, R.stone[4]); },   // light on the barbs
  iBell: p => {   // Медный колокольчик: a bronze hand bell on a red ribbon, its clapper showing under the rim, ringing
    PF.ellipse(p, 8, 2.2, 1.7, 1.5, R.gold.slice(1), { rim: false }); PF.px(p, 8, 2, null);   // the loop
    PF.poly(p, [[5.2, 3.5], [10.8, 3.5], [11.6, 9.5], [13.8, 12.2], [2.2, 12.2], [4.4, 9.5]], R.gold, { bias: 0.35 });
    PF.line(p, 2, 12, 13, 12, R.gold[1]);   // the rim
    PF.ellipse(p, 8, 13.6, 1.6, 1.4, R.rust.slice(1), { rim: false });   // the clapper
    for (const [x, y] of [[6, 5], [6, 6], [5, 8], [5, 9]]) PF.px(p, x, y, R.gold[3]);   // the shine down its side
    for (const [x, y] of [[10, 2], [11, 1], [12, 1], [12, 2]]) PF.px(p, x, y, R.red[2]);   // the ribbon
    for (const [x, y] of [[0, 6], [1, 5], [15, 6], [14, 5], [0, 9], [15, 9]]) PF.px(p, x, y, '#fff3b8'); },   // its ring
  iGust: p => {   // Ветряной оберег: a whirl of wind round a pale eye, and a foe's red shot torn apart at its edge
    for (let i = 0; i < 46; i++) {   // a spiral running out from the middle, brighter towards its tip
      const t = i / 45, a = t * Math.PI * 3.4 + 0.6, r = 1.2 + t * 5.6;
      PF.px(p, Math.round(7.5 + Math.cos(a) * r), Math.round(8 + Math.sin(a) * r * 0.9), t > 0.75 ? '#ffffff' : t > 0.4 ? R.ice[3] : R.ice[2]);
    }
    PF.px(p, 7, 8, '#ffffff'); PF.px(p, 8, 8, R.ice[3]);
    for (const [x, y] of [[1, 3], [3, 1]]) PF.px(p, x, y, R.ice[3]);   // a gust trailing off
    for (const [x, y, c] of [[14, 2, R.red[3]], [15, 1, R.red[2]], [13, 4, R.red[2]], [15, 4, R.red[3]]]) PF.px(p, x, y, c); },   // the shot, in bits
  iFlail: p => {   // Цепной кистень: a wooden grip, an iron chain swinging up from it, and the spiked ball flying at its end
    PF.line(p, 1, 14, 4, 11, R.wood[2]); PF.px(p, 1, 14, R.wood[1]); PF.px(p, 3, 11, R.wood[3]);   // the grip
    PF.px(p, 4, 10, R.steel[3]); PF.px(p, 5, 11, R.steel[2]);   // its iron ring
    for (const [x, y, k] of [[6, 9, 2], [7, 8, 3], [8, 7, 2], [9, 7, 3]]) PF.px(p, x, y, R.steel[k]);   // the chain, link by link
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      PF.line(p, 11 + c * 3, 4.5 + sn * 3, 11 + c * 4.7, 4.5 + sn * 4.7, c - sn > 0.3 ? R.steel[3] : R.steel[1]);
    }
    PF.ellipse(p, 11, 4.5, 3, 3, R.steel.slice(0, 4), { bias: 0.35, rim: false });
    PF.px(p, 10, 3, '#ffffff');
    for (const [x, y] of [[5, 2], [4, 4], [6, 1]]) PF.px(p, x, y, R.steel[2]); },   // its swish
  iChainWrath: p => {   // Цепь возмездия: a blackened bronze ball with a red rune glowing in it, a red-hot chain whipping round
    for (let i = 0; i < 26; i++) {   // the chain, curling round the ball
      const t = i / 25, a = t * Math.PI * 1.5 + 2.4, r = 6.6 - t * 1.2;
      PF.px(p, Math.round(8 + Math.cos(a) * r), Math.round(8.5 + Math.sin(a) * r * 0.85), i % 2 ? R.red[2] : R.steel[2]);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      PF.line(p, 8 + c * 3.4, 8 + sn * 3.4, 8 + c * 5.2, 8 + sn * 5.2, c - sn > 0.3 ? '#d8c0a0' : '#7a5a48');
    }
    PF.ellipse(p, 8, 8, 3.5, 3.5, ['#1e0f0c', '#43201a', '#6e3626', '#a5603e'], { bias: 0.35, rim: false });
    for (const [x, y, k] of [[8, 7, 3], [8, 8, 4], [8, 9, 3], [7, 8, 2], [9, 8, 2]]) PF.px(p, x, y, R.red[k]);
    PF.px(p, 6, 6, '#ffd8b0'); },
  iVine: p => {   // Жадная лоза: a thorny green shoot winding up from the lower left, two leaves on it, its hooked tip in a foe's red drop
    const pt = t => [1.5 + t * 11 + Math.sin(t * Math.PI * 2) * 1.8, 14.6 - t * 11.5 + Math.sin(t * Math.PI) * 0.6];
    for (let i = 0; i <= 44; i++) { const [x, y] = pt(i / 44); PF.px(p, Math.round(x), Math.round(y), R.leaf[0]); PF.px(p, Math.round(x) + 1, Math.round(y), R.leaf[1]); }
    for (let i = 0; i <= 44; i++) { const [x, y] = pt(i / 44); PF.px(p, Math.round(x), Math.round(y) - 1, i > 30 ? R.leaf[3] : R.leaf[2]); }
    for (const [t, sd] of [[0.15, -1], [0.38, 1], [0.6, -1], [0.82, 1]]) { const [x, y] = pt(t); PF.px(p, Math.round(x) + sd * 2, Math.round(y) - 1 - (sd > 0 ? 1 : 0), R.bone[3]); }   // thorns
    for (const [t, sd] of [[0.26, 1], [0.7, -1]]) { const [x, y] = pt(t); PF.ellipse(p, x + sd * 2.6, y - 2.2, 1.8, 1.1, R.green.slice(1, 4), { rim: false }); }   // leaves
    PF.px(p, 13, 2, R.leaf[2]); PF.px(p, 14, 2, R.leaf[3]); PF.px(p, 14, 3, R.leaf[2]);   // the hook
    PF.ellipse(p, 13.6, 6.2, 1.7, 2, R.red.slice(1, 4), { rim: false }); PF.px(p, 13, 5, R.red[4]); PF.px(p, 14, 4, R.red[2]); },   // the drop it drinks
  iGorge: p => {   // Ненасытный вьюн: a dark shoot coiled round in a ring, red thorns on it, a red flower open at its heart
    for (let i = 0; i < 52; i++) {
      const t = i / 51, a = t * Math.PI * 2.1 + 0.4, r = 6.6 - t * 2.4, x = Math.round(8 + Math.cos(a) * r), y = Math.round(8.4 + Math.sin(a) * r * 0.9);
      PF.px(p, x, y, '#2a0f1a'); PF.px(p, x, y - 1, t > 0.5 ? R.green[3] : R.green[2]);
    }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.9; PF.px(p, Math.round(8 + Math.cos(a) * 7.6), Math.round(8.2 + Math.sin(a) * 6.9), R.red[3]); }   // thorns
    for (const [dx, dy] of [[0, -2], [2, 0], [0, 2], [-2, 0]]) PF.ellipse(p, 8 + dx * 0.9, 8.4 + dy * 0.9, 1.6, 1.6, R.red.slice(1, 4), { rim: false });   // petals
    PF.px(p, 8, 8, R.gold[3]); PF.px(p, 7, 7, R.gold[2]); PF.px(p, 9, 9, R.gold[2]); PF.px(p, 6, 6, R.red[4]); },
  iWell: p => {   // Сумеречный омут: a dark violet pool lying flat on the ground, arms of dusk winding into it, sparks of its burst over it
    PF.ellipse(p, 8, 10.6, 7.4, 4.3, R.cape.slice(0, 3), { flat: 0.9, rim: false });
    PF.ellipse(p, 8, 10.9, 4.9, 2.7, R.cape.slice(0, 2), { flat: 0.7, rim: false });
    PF.ellipse(p, 8, 11, 2.3, 1.2, [R.void[0], R.void[1]], { flat: 0.2, rim: false });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) {   // two arms winding in toward the middle
      const t = i / 15, a = k * Math.PI + t * Math.PI * 1.6 + 0.3, r = 6.6 - t * 5.2;
      PF.px(p, Math.round(7.6 + Math.cos(a) * r), Math.round(10.8 + Math.sin(a) * r * 0.58), t < 0.35 ? R.arcane[3] : t < 0.75 ? R.arcane[2] : R.arcane[1]);
    }
    for (let x = 4; x <= 11; x++) PF.px(p, x, 6, R.arcane[x % 3 ? 2 : 3]);   // the rim, catching the light along its far side
    for (const [x, y, c] of [[3, 3, R.arcane[2]], [8, 1, '#ffffff'], [8, 2, R.arcane[3]], [7, 2, R.arcane[2]], [9, 2, R.arcane[2]], [12, 3, R.arcane[3]]]) PF.px(p, x, y, c); },
  iAbyss: p => {   // Бездна: a black pool ringed in magenta, stars deep in it, and a crystal flying up out of it to the hero
    PF.ellipse(p, 8, 11, 7.2, 4, [R.void[0], R.void[1], '#2a0838'], { flat: 0.3, rim: false });
    for (let i = 0; i < 40; i++) {   // the magenta rim, brighter along its far side
      const a = i / 40 * Math.PI * 2, x = Math.round(8 + Math.cos(a) * 7), y = Math.round(11 + Math.sin(a) * 3.9);
      PF.px(p, x, y, Math.sin(a) < -0.3 ? '#f3a6ff' : '#b23ad6');
    }
    for (const [x, y, c] of [[5, 11, '#ffffff'], [10, 12, '#f3d2ff'], [8, 13, '#ffffff'], [11, 10, '#c88aff'], [6, 13, '#c88aff']]) PF.px(p, x, y, c);   // stars far down
    PF.poly(p, [[11.5, 0.5], [14.5, 3.2], [11.5, 6], [8.5, 3.2]], R.green.slice(1), { bias: 0.5, rim: false });   // the crystal
    PF.px(p, 10.5, 2.5, '#ffffff');
    for (const [x, y] of [[9, 7], [8, 8], [10, 8]]) PF.px(p, x, y, R.green[3]); },   // its trail out of the pool
  iStormEye: p => {   // Око бури: a dark storm swirling round a bright gold eye, a spark flung back out of it
    PF.ellipse(p, 7.5, 8, 7, 6.6, R.hood.slice(0, 3), { bias: 0.5, rim: false });
    for (let i = 0; i < 40; i++) {
      const t = i / 39, a = t * Math.PI * 3 + 2.2, r = 1.6 + t * 4.6;
      PF.px(p, Math.round(7.5 + Math.cos(a) * r), Math.round(8 + Math.sin(a) * r * 0.9), t > 0.6 ? R.ice[3] : R.hood[4]);
    }
    PF.ellipse(p, 7.5, 8, 1.8, 1.6, R.starG.slice(2), { rim: false }); PF.px(p, 7, 7, '#ffffff');
    for (const [x, y, c] of [[13, 2, R.starG[2]], [14, 1, R.starG[3]], [15, 0, '#ffffff'], [12, 3, R.ice[3]]]) PF.px(p, x, y, c); },
  iHorseshoe: p => {   // Подкова (Святилище): an iron horseshoe opening upward, six nail holes, a gold glint of luck at its heel
    PF.ellipse(p, 8, 9, 6.7, 6.2, R.steel.slice(1, 4), { bias: 0.45, contrast: 0.35, rim: false });
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if ((x + 0.5 - 8) ** 2 / 3.3 ** 2 + (y + 0.5 - 9.6) ** 2 / 3.5 ** 2 < 1) PF.px(p, x, y, null);   // the hollow (pixel centres, as PF draws)
      if (y <= 6 && x >= 6 && x <= 9) PF.px(p, x, y, null);                                   // the open top between the arms
    }
    for (const [x, y] of [[2, 7], [2, 10], [4, 13], [13, 7], [13, 10], [11, 13]]) PF.px(p, x, y, R.steel[0]);   // nail holes
    for (const [x, y] of [[3, 4], [12, 4]]) PF.px(p, x, y, R.steel[3]);   // the heels catch the light
    PF.px(p, 14, 1, R.gold[3]); PF.px(p, 13, 1, R.gold[2]); PF.px(p, 15, 1, R.gold[2]); PF.px(p, 14, 0, R.gold[2]); PF.px(p, 14, 2, R.gold[2]); },
  iClover: p => {   // a four-leaf clover: four heart leaves on the diagonals, parted by seams, the stem down between the lower two
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {   // each leaf drawn in place, so all four take the light from the same side
      const X = v => 8 + sx * v, Y = v => 8 + sy * v;
      PF.poly(p, [[X(5.8), Y(2.2)], [X(2.2), Y(5.8)], [X(1), Y(1)]], R.green, { flat: 0.6, rim: false });
      PF.ellipse(p, X(3.4), Y(5.4), 2.3, 2.3, R.green, { bias: 0.42 });
      PF.ellipse(p, X(5.4), Y(3.4), 2.3, 2.3, R.green, { bias: 0.42 });
      PF.line(p, X(4.4), Y(4.4), X(1.5), Y(1.5), R.green[1]);   // the vein
    }
    for (let k = 0; k < 16; k++) for (const v of [7, 8]) if (k < 6 || k > 9) { PF.px(p, k, v, null); PF.px(p, v, k, null); }   // the seams
    for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) PF.px(p, x, y, R.green[1]);   // the heart where the leaves meet
    for (let y = 9; y <= 14; y++) PF.px(p, y < 13 ? 8 : 9, y, R.leaf[2]);   // the stem down the lower seam
  },
  iFeather: p => {   // a storm petrel's slate feather, slanting up and right, with a gust curling past it
    const SL = ['#1c2030', '#343a52', '#5a6482', '#8e9abb', '#d8e2f4'];
    PF.poly(p, [[13.5, 0.5], [15, 3.5], [13.5, 7.5], [10.5, 10.5], [7, 12.8], [4.5, 13.5], [3, 11], [4, 7.5], [6.5, 4.5], [9.5, 2]], SL.slice(0, 4), { bias: 0.42 });
    for (const [x, y] of [[11, 5], [9, 7], [7, 9], [5, 11]]) PF.line(p, x, y, x + 2, y + 2, SL[1]);   // the barbs part along the right side
    for (const [x, y] of [[9, 3], [7, 5], [5, 7]]) PF.line(p, x, y, x - 1, y + 1, SL[1]);
    PF.line(p, 3, 14, 13, 2, SL[4]); PF.px(p, 2, 15, R.bone[3]); PF.px(p, 1, 15, R.bone[2]);   // the shaft and the quill
    for (const [x, y] of [[0, 4], [1, 3], [2, 2], [3, 2]]) PF.px(p, x, y, R.ice[3]); PF.px(p, 0, 7, R.ice[2]); PF.px(p, 1, 6, R.ice[2]); PF.px(p, 2, 6, R.ice[3]); },
  iLaurel: p => {   // a golden laurel wreath, open at the top, tied with a red ribbon
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.5 + i * 0.075); PF.px(p, 8 + side * Math.cos(a) * -5.2, 8.4 + Math.sin(a) * 5.2, R.gold[1]); }   // the stem
      for (let i = 0; i < 4; i++) {   // leaves pointing out and up along it
        const a = Math.PI * (0.62 + i * 0.2), cx = 8 + side * Math.cos(a) * -5.2, cy = 8.4 + Math.sin(a) * 5.2;
        const nx = side * Math.cos(a) * -1, ny = Math.sin(a), tx = side * Math.sin(a), ty = -Math.cos(a) * -1;
        PF.poly(p, [[cx, cy], [cx + nx * 2.6 + tx * 1.2, cy + ny * 2.6 - 1.4], [cx + tx * 2.2, cy - 2]], R.gold.slice(1), { rim: false, flat: 0.4 });
      }
    }
    PF.box(p, 6.5, 13, 3, 2, R.red, { rim: false, flat: 0.6 }); PF.px(p, 6, 15, R.red[2]); PF.px(p, 10, 15, R.red[2]); },
  iHammer: p => { PF.capsule(p, 8, 6, 8, 14.5, 1, 1, R.wood); for (const y of [11, 13]) PF.line(p, 7, y, 9, y, R.leather[2]); PF.px(p, 8, 15, R.gold[2]);
    PF.box(p, 1.5, 0.5, 13, 6, R.steel, { r: 0.6, flat: 0.45 }); PF.line(p, 2, 1, 12, 1, R.steel[4]); PF.line(p, 2, 5, 13, 5, R.steel[1]);
    PF.box(p, 6.5, 5.5, 3, 2, R.gold, { r: 0.3, rim: false, flat: 0.7 }); PF.px(p, 8, 3, R.gold[3]); },
  iQuake: p => { PF.box(p, 0.5, 11.5, 15, 4, R.stone, { r: 0.5, flat: 0.5 });
    for (const [x, y] of [[7, 12], [6, 13], [7, 14], [9, 12], [10, 13], [4, 14], [12, 14]]) PF.px(p, x, y, R.ember[3]);
    PF.px(p, 8, 12, R.ember[4]); PF.capsule(p, 8, 6, 8, 10.5, 1, 1, R.wood);
    PF.box(p, 1.5, 0.5, 13, 6, QUAKE_IRON, { r: 0.6, flat: 0.45 }); PF.box(p, 6.5, 5.5, 3, 2, R.gold, { r: 0.3, rim: false, flat: 0.7 });
    for (const [x, y] of [[3, 2], [3, 3], [4, 4], [12, 2], [12, 3], [11, 4]]) PF.px(p, x, y, R.ember[3]); PF.px(p, 1, 10, R.ember[2]); PF.px(p, 14, 9, R.ember[2]); },
  iRune: p => { PF.ellipse(p, 8, 8.5, 6.8, 6.4, R.stone.slice(0, 4), { bias: 0.35 }); const g = R.arcane;
    for (const [x, y] of [[8, 3], [8, 13], [3, 8.5], [13, 8.5]]) PF.px(p, Math.round(x), Math.round(y), g[1]);   // notches round the edge
    for (const [x0, y0, x1, y1] of [[8, 4, 8, 12], [7, 7, 4, 4], [9, 8, 12, 5], [7, 11, 4, 11]]) { PF.line(p, x0 + 1, y0, x1 + 1, y1, g[1]); PF.line(p, x0, y0, x1, y1, g[3]); }   // the glyph, with a violet shadow
    PF.px(p, 8, 4, g[4]); PF.px(p, 4, 4, g[4]); PF.px(p, 12, 5, g[4]); PF.px(p, 8, 8, g[4]); },
  iSigil: p => { const g = R.starG;
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; PF.px(p, Math.round(8 + Math.cos(a) * 6.6), Math.round(8 + Math.sin(a) * 6.6), i % 12 < 2 ? g[4] : g[2]); }
    for (const a of [0.4, 2, 3.5, 5.1]) PF.px(p, Math.round(8 + Math.cos(a) * 4.6), Math.round(8 + Math.sin(a) * 4.6), g[1]);
    PF.line(p, 8, 4, 8, 12, g[3]); PF.line(p, 7, 7, 5, 5, g[3]); PF.line(p, 9, 8, 11, 6, g[3]); PF.line(p, 7, 11, 5, 11, g[2]);
    PF.px(p, 8, 4, g[4]); PF.px(p, 5, 5, g[4]); PF.px(p, 11, 6, g[4]); },
  iStride: p => {   // a winged traveller's boot striding up and right, three stars left behind it on the ground
    PF.box(p, 7.5, 1.5, 4.5, 8, R.leather, { r: 0.8, flat: 0.45 }); PF.box(p, 5.5, 8, 9.5, 4.5, R.leather, { r: 1.2, flat: 0.5 });
    PF.line(p, 7, 2, 12, 2, R.gold[2]); PF.line(p, 5, 12, 15, 12, R.leather[0]);
    PF.poly(p, [[12.5, 3], [15.5, 1], [15, 4.5]], R.ice.slice(2), { rim: false }); PF.px(p, 14, 2, '#ffffff');   // a little wing at the heel
    const star = (x, y, c) => { PF.px(p, x, y, '#ffffff'); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) PF.px(p, x + dx, y + dy, c); };
    star(1.5, 14, R.ice[3]); star(4, 10, R.ice[2]); PF.px(p, 1, 9, R.ice[3]); PF.px(p, 3, 6, R.ice[4]); },
  iAmber: p => {   // a drop of amber, honey-gold and glassy, with a tiny star caught inside it for ever
    const AMB = ['#5a2a06', '#9a5210', '#d88a1c', '#f4b840', '#ffe08a'];
    PF.poly(p, [[8, 1], [11.5, 6.5], [13, 10.5], [8, 15], [3, 10.5], [4.5, 6.5]], AMB, { sideShade: -0.6, vShade: 0.5 });
    PF.ellipse(p, 8, 10.5, 5, 4.4, AMB, { bias: 0.4, rim: false });
    PF.px(p, 8, 10, '#ffffff'); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) PF.px(p, 8 + dx, 10 + dy, AMB[4]);   // the star inside
    PF.line(p, 5.5, 7, 6.5, 5, AMB[4]); PF.px(p, 5, 9, '#fff6d8'); PF.px(p, 11, 12, AMB[1]); },
  iMilky: p => {   // a river of stars sweeping across a night-blue disc
    PF.ellipse(p, 8, 8, 7.3, 7.3, ['#0a0d24', '#141a3e', '#20285a'], { bias: 0.35 });
    for (let i = 0; i < 26; i++) { const t = i / 25, x = 1.5 + t * 13, y = 12 - t * 8 + Math.sin(t * 6) * 1.2; PF.px(p, x, y, i % 3 ? '#9a7cff' : '#d9c8ff'); if (i % 2) PF.px(p, x, y + 1, '#5a46b8'); }
    for (const [x, y] of [[4, 9], [8, 7], [12, 4]]) { PF.px(p, x, y, '#ffffff'); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) PF.px(p, x + dx, y + dy, '#c9a2ff'); }
    PF.px(p, 3, 3, '#ffffff'); PF.px(p, 12, 12, '#d9c8ff'); },
  iIdol: p => drawIdol(p, 1.5, -0.5, false, true),
  iCircle: p => {   // a basalt idol, gold in its cuts, two more standing behind it and a ring of gold on the ground
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; PF.px(p, Math.round(8 + Math.cos(a) * 7.2), Math.round(12.5 + Math.sin(a) * 2.6), i % 8 < 2 ? R.starG[3] : R.starG[1]); }
    for (const x of [1.5, 13.5]) { PF.box(p, x - 1.5, 4.5, 3, 7, BASALT, { r: 0.6, flat: 0.5 }); PF.ellipse(p, x, 4.6, 1.5, 1.2, BASALT, { rim: false }); PF.px(p, x - 0.5, 6, R.starG[3]); }
    drawIdol(p, 1.5, -1, true, true); },
  iPrism: p => {   // the crystal at the upper left, a beam of light out to the lower right
    PF.line(p, 7, 9, 15, 13, R.ice[2]); PF.line(p, 7, 8, 15, 12, R.ice[3]); PF.line(p, 8, 9, 15, 12, '#ffffff');
    PF.poly(p, [[4.5, 0.5], [8.5, 5.5], [4.5, 13.5], [0.5, 5.5]], R.ice, { sideShade: -0.8, vShade: 0.6 });
    PF.line(p, 4, 2, 4, 11, R.ice[4]); PF.px(p, 3, 3, '#ffffff'); },
  iRainbow: p => {   // a fan of three coloured beams out of a violet crystal
    for (const [dy, c] of [[-4, RAINBOW[0]], [0, RAINBOW[3]], [4, RAINBOW[4]]]) { PF.line(p, 7, 8, 15, 8 + dy * 1.3, c[2]); PF.line(p, 8, 8, 15, 8 + dy * 1.3 + (dy < 0 ? 1 : -1), c[3]); }
    PF.poly(p, [[4.5, 0.5], [8.5, 5.5], [4.5, 13.5], [0.5, 5.5]], CRYST, { sideShade: -0.8, vShade: 0.6 });
    PF.line(p, 4, 2, 4, 11, RAINBOW[2][3]); PF.px(p, 2, 5, RAINBOW[0][3]); PF.px(p, 6, 6, RAINBOW[4][3]); PF.px(p, 3, 3, '#ffffff'); },
  iSickle: p => { crescent(p, 8, 8, 7, MOON); PF.px(p, 2, 8, '#ffffff'); PF.px(p, 3, 11, MOON[3]); for (const [x, y] of [[13, 13], [14, 11], [11, 14]]) PF.px(p, x, y, MOON[2]); },
  iEclipse: p => { crescent(p, 8, 8, 7.4, MOON); crescent(p, 7.8, 8.3, 6.1, DUSK, 0.66); PF.px(p, 1, 8, '#ffffff'); PF.px(p, 3, 3, MOON[3]);
    PF.px(p, 13, 13, '#93d2ff'); PF.px(p, 14, 10, '#8af06c'); },
  iPad: p => { PF.ellipse(p, 4, 10.5, 3.4, 4, R.steel, { bias: 0.4 }); PF.ellipse(p, 12, 10.5, 3.4, 4, R.steel, { bias: 0.4 });   // Геймпад: two grips,
    PF.box(p, 1, 4, 14, 7.5, R.steel, { r: 3, flat: 0.5 });                                                                       // a cross on the left,
    PF.line(p, 3, 7.5, 7, 7.5, R.void[1]); PF.line(p, 5, 5.5, 5, 9.5, R.void[1]);                               // four buttons on the right
    PF.px(p, 11, 5.5, R.gold[3]); PF.px(p, 13, 7.5, R.red[3]); PF.px(p, 9, 7.5, R.ice[3]); PF.px(p, 11, 9.5, '#8af06c'); PF.px(p, 3, 5, R.steel[4]); },
  iDice: p => { PF.box(p, 7, 1, 8, 8, R.bone.slice(1), { r: 1, flat: 0.5, dither: 0 });
    for (const [x, y] of [[9, 3], [11, 5], [13, 7]]) PF.px(p, x, y, R.red[0]);
    PF.box(p, 1, 6, 10, 10, R.bone, { r: 1, flat: 0.75, dither: 0 }); PF.line(p, 2, 15, 10, 15, R.bone[1]); PF.line(p, 10, 7, 10, 15, R.bone[1]);
    for (const [x, y] of [[3, 8], [8, 8], [5.5, 10.5], [3, 13], [8, 13]]) PF.px(p, x, y, R.red[1]);
    PF.px(p, 2, 7, '#ffffff'); },
  // Точильный камень from the merchant: a grey whetstone with a blade drawn along it and sparks off the edge
  iWhet: p => { PF.box(p, 1.5, 10.5, 13, 4.5, R.stone, { r: 1, flat: 0.55 });
    PF.line(p, 2.5, 11, 13.5, 11, R.stone[4]); PF.line(p, 2.5, 14.5, 13.5, 14.5, R.stone[1]);
    PF.poly(p, [[4, 10.2], [11.6, 3.6], [12.8, 4.8], [5.2, 11]], R.steel, { sideShade: -0.6, rim: false });
    PF.line(p, 4.6, 10, 11.8, 3.9, R.steel[4]);
    PF.line(p, 10.8, 3, 13.6, 5.8, R.gold[2]); PF.px(p, 10.8, 3, R.gold[3]);
    PF.line(p, 13, 3.4, 14.8, 1.6, R.leather[2]); PF.px(p, 15, 1.2, R.gold[2]);
    for (const [x, y, c] of [[2.2, 8.6, '#ffffff'], [1.2, 7.4, R.gold[3]], [3.2, 7, R.gold[2]], [0.8, 9.6, R.gold[2]]]) PF.px(p, x, y, c); },
  // Гололёд: a skate's boot over a glassy plate of ice, its blade leaving two bright scratches
  iIce: p => { PF.ellipse(p, 8, 13.5, 7.4, 2.4, R.ice.slice(1), { flat: 0.6, rim: false });
    for (const [x, y] of [[1.5, 13.5], [3, 14.5]]) PF.line(p, x, y, x + 4, y, R.ice[4]);
    PF.line(p, 9, 14.6, 11, 14, R.ice[0]); PF.line(p, 11, 14, 12.5, 14.8, R.ice[0]);
    PF.box(p, 5, 1.5, 5.5, 8, R.leather, { r: 1 }); PF.box(p, 5, 6.5, 9.5, 3.5, R.leather, { r: 1.2 });
    for (const y of [3, 5]) PF.line(p, 6, y, 9.5, y, R.bone[2]);
    PF.line(p, 5.5, 10, 14, 10, R.leather[0]);
    for (const x of [6.5, 12.5]) PF.line(p, x, 10.5, x, 11, R.steel[1]);
    PF.line(p, 4.5, 11.5, 15, 11.5, R.steel[2]); PF.line(p, 5, 12, 14.5, 12, R.steel[0]); PF.px(p, 15.2, 11, R.steel[2]);
    PF.px(p, 13.5, 2, '#ffffff'); PF.px(p, 12.5, 1, R.ice[3]); PF.px(p, 14.5, 1, R.ice[3]); PF.px(p, 12.5, 3, R.ice[3]); PF.px(p, 14.5, 3, R.ice[3]); },
  // Запертый ларец: a small iron-bound chest with a gold padlock
  iCasket: p => { PF.box(p, 1.5, 7.5, 13, 7, R.wood, { r: 1 }); PF.box(p, 1.5, 3, 13, 5, R.wood, { r: 2 });
    for (const x of [3.5, 12.5]) PF.box(p, x - 0.9, 3, 1.9, 11.5, R.steel, { r: 0.4 });
    PF.line(p, 2.5, 7.5, 13.5, 7.5, R.wood[0]);
    PF.ellipse(p, 8, 7.2, 1.9, 2, R.gold, { rim: false }); PF.ellipse(p, 8, 7.4, 0.9, 1.1, R.wood.slice(1, 2), { rim: false });
    PF.box(p, 6, 8, 4, 3.6, R.gold, { r: 0.6 }); PF.px(p, 8, 9.4, R.wood[0]); PF.px(p, 8, 10.4, R.wood[0]); PF.px(p, 6.6, 8.4, R.gold[4] || '#fff3c0'); },
  iSeal: p => { for (let a = 0; a < 8; a++) PF.ellipse(p, 8 + Math.cos(a * 0.785) * 5.6, 8.5 + Math.sin(a * 0.785) * 5.6, 1.8, 1.8, R.red, { rim: false });
    PF.ellipse(p, 8, 8.5, 6, 6, R.red, { bias: 0.4 }); PF.ellipse(p, 8, 8.5, 3.8, 3.8, R.red.slice(0, 3), { flat: 0.6, rim: false });
    PF.line(p, 5.5, 6, 10.5, 11, R.gold[2]); PF.line(p, 10.5, 6, 5.5, 11, R.gold[2]); PF.px(p, 8, 8.5, R.gold[3]); PF.px(p, 5, 4, R.red[4] || '#ffb0a0'); },
  // Цель забега: a round target with a gold dart in its middle
  iAim: p => { PF.ellipse(p, 7.5, 8.5, 6.4, 6.4, R.red); PF.ellipse(p, 7.5, 8.5, 4.5, 4.5, R.bone.slice(1), { rim: false, flat: 0.5 }); PF.ellipse(p, 7.5, 8.5, 2.6, 2.6, R.red, { rim: false });
    PF.line(p, 7.5, 8.5, 13, 3, R.gold[1]); PF.line(p, 8.5, 8.5, 13, 4, R.gold[3]); PF.px(p, 7, 9, R.gold[4] || '#fff3c0');
    for (const [x, y] of [[12, 2], [13, 1], [14, 3], [15, 2], [13, 2], [14, 2]]) PF.px(p, x, y, R.gold[3]); },
  iQuest: p => { PF.box(p, 3, 2, 10, 12, R.bone.slice(1), { r: 1, flat: 0.5 });   // a sheet between two rods, three lines and a wax seal
    PF.capsule(p, 1.5, 2.5, 14.5, 2.5, 1.6, 1.6, R.wood); PF.capsule(p, 1.5, 13.5, 14.5, 13.5, 1.6, 1.6, R.wood);
    for (const [y, x1] of [[5.5, 11], [7.5, 10], [9.5, 8]]) PF.line(p, 5, y, x1, y, R.bone[0]);
    PF.ellipse(p, 10.5, 10.5, 2.3, 2.3, R.red); PF.px(p, 10, 10, R.red[4]); },
  iDaily: p => { PF.box(p, 1.5, 2.5, 13, 12.5, R.bone.slice(1), { r: 1.2, flat: 0.5 }); PF.box(p, 1.5, 2.5, 13, 4, R.red, { r: 1 });
    for (const x of [4.5, 11.5]) PF.box(p, x - 0.8, 0.5, 1.8, 4, R.steel, { r: 0.5 });
    PF.poly(p, starPts(8, 10.5, 3.8, 1.7), R.gold, { bias: 0.4 }); },
  iBolt: p => { PF.ellipse(p, 8, 8, 5, 5, R.arcane, { bias: 0.55 }); PF.ellipse(p, 7, 7, 2, 2, R.arcane.slice(3), { rim: false });
    for (const [x, y] of [[8, 1], [8, 2], [8, 14], [8, 13], [1, 8], [2, 8], [14, 8], [13, 8]]) PF.px(p, x, y, R.arcane[3]); },
  iOrbit: p => { for (const [x, y] of [[8, 3], [3.5, 11], [12.5, 11]]) PF.poly(p, [[x, y - 3], [x + 2.5, y], [x, y + 3], [x - 2.5, y]], R.ice, { sideShade: -0.8 });
    PF.px(p, 8, 9, R.ice[4]); PF.px(p, 7, 10, R.ice[2]); PF.px(p, 9, 10, R.ice[2]); },
  iAura: p => { PF.ellipse(p, 8, 10, 5.5, 5, R.ember, { bias: 0.6, rim: false }); PF.poly(p, [[3, 10], [8, 0.5], [13, 10]], R.ember, { flat: 0.75, rim: false });
    PF.poly(p, [[10, 6], [13, 2], [13.5, 8]], R.ember, { flat: 0.6, rim: false }); PF.ellipse(p, 8, 11, 2.6, 3, R.ember.slice(3), { rim: false }); },
  iZap: p => { PF.poly(p, [[9, 0.5], [3, 9], [7.5, 9], [5.5, 15.5], [13, 6], [8.5, 6], [11.5, 0.5]], R.gold, { bias: 0.6 });
    PF.line(p, 9, 2, 6, 8, R.gold[3]); PF.line(p, 9, 8, 7, 13, '#ffffff'); },
  iAxe: p => { PF.capsule(p, 2.5, 14.5, 10.5, 3.5, 1.2, 1.2, R.wood); PF.poly(p, [[7, 3.5], [10.5, 0.5], [14.5, 0.5], [15.5, 6], [14.5, 11.5], [11, 9], [9, 6.5]], R.steel, { vShade: 0.9 });
    PF.line(p, 14, 1, 15, 5, R.steel[4]); PF.line(p, 15, 6, 14, 10, R.steel[3]); },
  iMight: p => { PF.box(p, 3, 4, 10, 9, R.steel, { r: 2.5 }); for (const x of [4.5, 7, 9.5, 12]) PF.ellipse(p, x, 4.5, 1.4, 1.5, R.steel);
    PF.box(p, 4, 12, 8, 3.5, R.gold, { r: 1 }); PF.line(p, 5, 8, 11, 8, R.steel[1]); },
  iHaste: p => { PF.poly(p, [[4, 1], [9, 1], [9, 9], [14.5, 11], [14.5, 14.5], [3, 14.5], [3, 9]], R.leather, { bias: 0.5 });
    PF.line(p, 3, 13, 14, 13, R.leather[0]); PF.poly(p, [[0.5, 3], [4, 5], [4, 8], [1, 7]], R.petalW, { flat: 0.8 }); PF.px(p, 6, 4, R.gold[3]); PF.px(p, 6, 6, R.gold[3]); },
  iDash2: p => {   // Ветер в сапогах: a winged boot with its pale twin a step behind and wind streaming past
    PF.poly(p, [[1, 1.5], [4.5, 1.5], [4.5, 8], [7.5, 9.5], [7.5, 12], [0.5, 12], [0.5, 8]], ['#1d3f66', '#3a78b0', '#7fcff0'], { bias: 0.5 });
    PF.poly(p, [[8.5, 4], [12, 4], [12, 11], [15.5, 12.5], [15.5, 15.5], [7.5, 15.5], [7.5, 11]], R.leather, { bias: 0.5 });
    PF.line(p, 7.5, 14.5, 15, 14.5, R.leather[0]); PF.px(p, 10, 7, R.gold[3]); PF.px(p, 10, 9, R.gold[3]);
    PF.poly(p, [[12, 4.5], [15.5, 2], [15.5, 6], [12, 7.5]], R.petalW, { flat: 0.8 });
    PF.poly(p, [[4.5, 2], [7.5, 0], [7.5, 3.5], [4.5, 4.5]], ['#5d8fb8', '#a9dcf5', '#dff4ff'], { flat: 0.8 });
    PF.line(p, 0, 14, 4, 14, R.ice[3]); PF.line(p, 1, 15.5, 5, 15.5, R.ice[2]); },
  iCuckoo: p => {   // Часы с кукушкой: a little carved house with a steep roof, a white dial, the bird leaning out of its door
    const W = ['#2c160a', '#6a3a1a', '#9a5e2c', '#c88a48', '#ecbc78'];
    PF.box(p, 3, 6, 10, 7, W.slice(0, 4)); PF.poly(p, [[8, 0], [16, 7], [14, 8.6], [8, 3.4], [2, 8.6], [0, 7]], ['#1c3a20', '#2e6a34', '#4c9a48', '#84cc68'], { bias: 0.5 });
    PF.ellipse(p, 8, 9.6, 3, 3, ['#c8b088', '#f4e8c8', '#fffaea']); PF.line(p, 8, 9, 8, 7.6, '#3a1a10'); PF.line(p, 8, 9, 9.4, 9.8, '#3a1a10');
    PF.line(p, 8, 13, 8, 14, W[1]); PF.ellipse(p, 8, 14.8, 1.6, 1.4, ['#a06a10', '#ffc83a', '#fff0a0']);   // the pendulum
    PF.box(p, 5, 3, 6, 4, ['#120808', '#1c0e0c', '#241210']); PF.ellipse(p, 8, 4.8, 2.4, 2.2, ['#3a5a86', '#6a9cd4', '#d4ecff'], { bias: 0.5 }); PF.px(p, 9, 4, '#101018'); PF.px(p, 10, 4, '#ffc23a'); PF.px(p, 11, 4, '#ffb030'); PF.px(p, 10, 5, '#ff8a1c'); },
  iHat: p => {   // Шапка-невидимка: a tall starry cap with a fur brim, its tip bent over, and under it nobody: a dotted outline of a face
    const F = ['#0e1238', '#1e2870', '#3446a8', '#5a78d8', '#9cc0ff'];
    PF.poly(p, [[2, 9], [4, 4.6], [6.6, 1], [10, 0], [13.4, 2], [14.4, 5.4], [12, 4.2], [11, 4.6], [12.2, 9]], F, { bias: 0.42 }); PF.line(p, 10, 4, 11, 8, F[0]); PF.line(p, 6, 2, 4, 7, F[3]);
    PF.ellipse(p, 7.2, 9.4, 6.6, 1.9, ['#54586c', '#a4aabc', '#dce2ec', '#ffffff'], { bias: 0.5 });
    PF.px(p, 7, 4, '#ffffff'); PF.px(p, 8, 7, '#ffffff'); PF.px(p, 5, 7, '#c8d8ff'); PF.px(p, 10, 2, '#c8d8ff');
    PF.ellipse(p, 14, 6.6, 1.6, 1.6, ['#c88a10', '#ffd040', '#fff6b0']);
    for (const [x, y] of [[3, 12], [4, 14], [6, 15], [8, 15], [10, 14], [11, 12]]) PF.px(p, x, y, '#bfe0ff');   // nobody there
    PF.px(p, 5, 12, '#e8f6ff'); PF.px(p, 9, 12, '#e8f6ff');
  },
  iVanka: p => {   // Ванька-встанька: the doll himself leaning to the right, two strokes of air behind him
    vankaDoll(p, 6.6, 10.2, 5, 4.3, 6.4, 0, 0.42);
    for (const [x, y] of [[1, 3], [2, 2], [3, 1], [0, 5]]) PF.px(p, x, y, '#fff2a0');
  },
  iYoke: p => {   // Коромысло: a bent yoke with two pails, dead water glowing violet in the left one and living water green gold in the right
    const Wd = ['#2a1608', '#6a3c18', '#a86a30', '#dca458'];
    for (let x = 0; x < 16; x++) { const u = (x - 7.5) / 7.5, y = Math.round(1.4 + u * u * 2.6); PF.px(p, x, y, Wd[3]); PF.px(p, x, y + 1, Wd[1]); }
    for (const [x, c] of [[1, ['#3a2c8c', '#8478dc', '#f0ecff']], [9, ['#0f7a5c', '#5cd890', '#fff6b0']]]) {
      PF.line(p, x + 1, 5, x, 7, '#d8c49a'); PF.line(p, x + 3, 5, x + 4, 7, '#d8c49a');
      PF.box(p, x, 8, 6, 7, [Wd[1], Wd[2], Wd[3]]);
      for (let i = 0; i < 6; i++) { PF.px(p, x + i, 8, c[i === 2 ? 2 : 1]); PF.px(p, x + i, 10, i === 4 ? '#ffffff' : '#8a94a8'); PF.px(p, x + i, 13, i === 4 ? '#ffffff' : '#8a94a8'); }
      PF.px(p, x + 1, 7, c[1]); PF.px(p, x + 2, 6, c[2]); PF.px(p, x + 3, 7, c[1]); PF.px(p, x + 4, 11, c[1]); PF.px(p, x + 4, 12, c[0]);
    }
  },
  iHorn: p => {   // Охотничий рог: a curved cow-horn hunting horn, from its small mouthpiece low on the left up to the wide bell on
    // the right, two brass bands round it and a leather strap slung under it; the bell's dark mouth faces right
    const HN = ['#3a2210', '#8a5a2a', '#c89452', '#ecc888', '#fff2d0'], BR = ['#4a2e08', '#a06a1a', '#e8b040', '#fff4a8'];
    const pt = u => [(1 - u) * (1 - u) * 2 + 2 * u * (1 - u) * 2.2 + u * u * 12.2, (1 - u) * (1 - u) * 14 + 2 * u * (1 - u) * 3.6 + u * u * 5];
    const wid = u => 0.9 + 2.5 * Math.pow(u, 1.3), N = 80, C = [];
    for (let i = 0; i <= N; i++) C.push(pt(i / N));
    const near = (x, y) => {   // the nearest point of the middle line: its u, how far, and which side of it (x, y) lies
      let best = 1e9, bi = 0;
      for (let i = 0; i <= N; i++) { const d = (x - C[i][0]) ** 2 + (y - C[i][1]) ** 2; if (d < best) { best = d; bi = i; } }
      const j = Math.max(1, bi), tx = C[j][0] - C[j - 1][0], ty = C[j][1] - C[j - 1][1];
      return [bi / N, Math.sqrt(best), Math.sign(tx * (y - C[bi][1]) - ty * (x - C[bi][0]))];
    };
    const inn = (x, y) => { const [u, d] = near(x, y); return d < wid(u) && (u < 1 || x < 12.2); };
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const cx = x + 0.5, cy = y + 0.5;
      if (!inn(cx, cy)) continue;
      const [u, d, sd] = near(cx, cy), r = d / wid(u) * sd;
      const edge = !inn(cx + 1, cy) || !inn(cx - 1, cy) || !inn(cx, cy + 1) || !inn(cx, cy - 1);
      const band = Math.abs(u - 0.34) < 0.04 || Math.abs(u - 0.72) < 0.035;
      const k = r < -0.3 ? 3 : r < 0.4 ? 2 : 1;   // the upper side catches the light
      let col = band ? BR[k] : HN[k + (r < -0.65 && !band ? 1 : 0)];
      if (edge) col = band ? BR[0] : HN[0];
      PF.px(p, x, y, col);
    }
    PF.ellipse(p, 13.2, 5, 2.1, 4, [HN[0], HN[2], HN[3], HN[4]], { rim: true });   // the bell's rim, seen a little from the side
    PF.ellipse(p, 13.6, 5.2, 1.1, 2.8, ['#140a04', '#2a1608'], { rim: false });   // its dark mouth
    for (const [x, y] of [[4, 10], [4, 11], [5, 12], [6, 13], [7, 13], [8, 12], [9, 11], [9, 10], [10, 9]]) PF.px(p, x, y, x % 2 ? '#5a3218' : '#7a4a24');   // the strap
    PF.px(p, 1, 14, BR[2]); PF.px(p, 1, 15, BR[1]); PF.px(p, 2, 15, BR[0]);   // the mouthpiece's brass tip
  },
  iFlint: p => {   // Огниво: a grey-tan flint, a steel striker slanting up against it, and a star of sparks where they meet
    const ST = ['#22243a', '#4c5270', '#8890b0', '#d4daee'], FL = ['#3a2e2a', '#6e5c50', '#a08a76', '#d2c0a4'];
    PF.poly(p, [[0.8, 5], [4.5, 1.8], [8.6, 3], [9.2, 8], [5.5, 10.2], [1.2, 9]], FL, { bias: 0.35, sideShade: -0.5 });   // the flint
    PF.line(p, 2, 5, 4, 3, FL[3]); PF.px(p, 6, 7, FL[1]); PF.px(p, 3, 8, FL[1]);   // its glassy edge and chips
    PF.poly(p, [[4.5, 13.2], [13.5, 8.2], [15, 10.2], [6, 15]], ST, { bias: 0.4, sideShade: -0.6 });   // the striker, slanting up
    PF.line(p, 5, 13, 13, 8.6, ST[3]);   // its bright edge
    PF.ellipse(p, 4, 14, 1.8, 1.6, ST, { rim: false }); PF.px(p, 4, 14, '#12121e');   // the curled end
    for (const [x, y, c] of [[11, 6, '#ffffff'], [10, 6, '#fff0b0'], [12, 6, '#fff0b0'], [11, 5, '#fff0b0'], [11, 7, '#fff0b0'], [9, 5, '#ffd56a'], [13, 7, '#ffd56a'],
      [12, 4, '#ffc54a'], [13, 3, '#ff9a3a'], [14, 5, '#ffc54a'], [15, 4, '#ff7a24'], [10, 3, '#ff9a3a'], [14, 1, '#ff7a24'], [8, 2, '#ff7a24']]) PF.px(p, x, y, c);
  },
  iTemper: p => {   // Калёный наконечник: a broad barbed steel arrowhead on a stub of shaft, pointing up-right, its point white-hot
    const ST = ['#1e2032', '#464c68', '#868eae', '#ccd4ec'], WD = ['#3a2414', '#6a4424', '#9a6a3a'];
    PF.capsule(p, 1.4, 14.6, 6.2, 9.8, 1.2, 1.1, WD, { rim: false });   // the shaft, cut short
    PF.line(p, 1, 13, 5, 9, WD[2]);
    PF.poly(p, [[6.4, 10.2], [2.6, 7.4], [6.8, 6], [15, 1], [10, 9.2], [8.6, 13.4]], ST, { bias: 0.4, sideShade: -0.55 });   // the head, barbs swept back
    PF.line(p, 7, 9, 13, 3, ST[3]); PF.line(p, 8, 9, 13, 4, ST[1]);   // its bright ridge and the shade beside it
    for (const [x, y, c] of [[14, 1, '#ffffff'], [14, 2, '#ffffff'], [13, 2, '#fff2c0'], [13, 3, '#ffe08a'], [12, 2, '#ffd070'], [12, 3, '#ffb050'], [11, 3, '#ff9a3a'],
      [12, 4, '#ff9a3a'], [11, 4, '#ff7a2a'], [10, 4, '#e05a24'], [11, 5, '#e05a24'], [10, 5, '#b8452a'], [9, 5, '#a04030'], [11, 6, '#a04030'],   // the glowing point, cooling down the blade
      [15, 0, '#ffd070'], [13, 0, '#ffb050'], [15, 3, '#ff9a3a'], [11, 1, '#e05a24'], [15, 5, '#e05a24']]) PF.px(p, x, y, c);   // and sparks off it
  },
  iSpill: p => {   // Искра в склянке: a round dark glass vial stoppered with a cork, a white zigzag spark crackling in a mint glow inside,
    const GL = ['#0e1620', '#1a2e3e', '#2a5262', '#6ab8b4'], CK = ['#3a2414', '#7a4a26', '#b07a44'];   // and one leaping out
    PF.ellipse(p, 8, 10.6, 5.4, 4.8, GL, { bias: 0.45 });   // the glass belly
    PF.capsule(p, 8, 4.4, 8, 6.6, 1.9, 1.9, GL, { rim: false });   // the neck
    PF.line(p, 6, 7, 10, 7, GL[0]);   // its lip
    PF.capsule(p, 8, 2.2, 8, 3.6, 1.6, 1.6, CK, { rim: false }); PF.line(p, 7, 2, 9, 2, CK[2]);   // the cork
    PF.ellipse(p, 8, 10.8, 3.6, 3.2, ['#14343a', '#1a5450', '#227064'], { rim: false, bias: 0.5 });   // a mint glow inside
    const Z = [[10, 8], [9, 8], [8, 9], [7, 10], [8, 10], [9, 10], [10, 10], [9, 11], [8, 12], [7, 13]];   // the spark, a zigzag
    for (const [x, y] of Z) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!Z.some(([u, v]) => u === x + dx && v === y + dy)) PF.px(p, x + dx, y + dy, '#3ee0b4');
    for (const [x, y] of Z) PF.px(p, x, y, '#ffffff');
    PF.px(p, 4, 9, '#cfe8f4'); PF.px(p, 4, 10, '#8ab8cc'); PF.px(p, 5, 8, '#cfe8f4');   // a shine on the glass
    for (const [x, y, c] of [[12, 5, '#ffffff'], [13, 4, '#c4fff2'], [11, 4, '#7ff5d4'], [14, 2, '#7ff5d4'], [13, 6, '#3ee0b4'], [15, 3, '#3ee0b4']]) PF.px(p, x, y, c);   // and one leaping out
  },
  iDread: p => {   // Страшная личина: a carved wooden mask: two curled horns, a long face, hollow eyes with red sparks, a fanged grin
    PF.capsule(p, 3.6, 4.6, 1.2, 0.8, 1.2, 0.7, R.bone, { rim: false }); PF.capsule(p, 12.4, 4.6, 14.8, 0.8, 1.2, 0.7, R.bone, { rim: false });   // horns
    PF.ellipse(p, 8, 8.6, 5.6, 6.8, R.wood, { bias: 0.42 });   // the face
    PF.line(p, 4, 6, 7, 6.6, R.wood[0]); PF.line(p, 12, 6, 9, 6.6, R.wood[0]);   // a frowning brow ridge
    for (const x of [5.6, 10.4]) { PF.ellipse(p, x, 8, 1.5, 1.2, ['#120a1c', '#1e1028'], { rim: false, dither: 0 }); PF.px(p, Math.round(x), 8, '#ff4a3a'); }   // hollow eyes, a red spark in each
    PF.px(p, 8, 9.6, R.wood[1]); PF.px(p, 8, 10.4, R.wood[1]);   // the ridge of the nose
    PF.line(p, 4.6, 12, 11.4, 12, '#120a1c'); PF.line(p, 5, 12.8, 11, 12.8, '#120a1c');   // the open grin
    for (const x of [5.6, 7.4, 9.2, 10.6]) PF.px(p, Math.round(x), 12, '#f0e6d0');   // teeth
    PF.px(p, 6, 13, '#f0e6d0'); PF.px(p, 10, 13, '#f0e6d0');   // fangs
    PF.line(p, 3.4, 10, 4.4, 11.6, '#a8282c'); PF.line(p, 12.6, 10, 11.6, 11.6, '#a8282c');   // red war paint down the cheeks
  },
  iFoxtail: p => {   // Лисий хвост: a bushy fox tail curled like a sickle: thin at the root, fattest at the bend, its outer curve
    // ragged with tufts, a pointed white tip curling back over the top; a red cord with a gold bead ties the root
    const FOX = ['#5a2408', '#a8480e', '#e07020', '#ff9a3a', '#ffc078'], WH = ['#8e8a9c', '#c8c6d4', '#f0eef6', '#ffffff'];
    const K = [[11.4, 15.2], [8.4, 13.6], [6, 10.6], [5.4, 7], [6.8, 3.8], [9.6, 2], [13.2, 1.8]], N = 56, S = [];
    for (let i = 0; i <= N; i++) {   // the spine, a Catmull-Rom curve through K
      const u = i / N * (K.length - 1), j = Math.min(K.length - 2, Math.floor(u)), f = u - j;
      const P0 = K[Math.max(0, j - 1)], P1 = K[j], P2 = K[j + 1], P3 = K[Math.min(K.length - 1, j + 2)];
      const cr = q => 0.5 * (2 * P1[q] + (P2[q] - P0[q]) * f + (2 * P0[q] - 5 * P1[q] + 4 * P2[q] - P3[q]) * f * f + (3 * P1[q] - P0[q] - 3 * P2[q] + P3[q]) * f * f * f);
      S.push([cr(0), cr(1), i / N]);
    }
    const rad = t => t < 0.45 ? 0.9 + 2.1 * Math.sin(Math.PI * t / 0.9) : 3 * Math.pow((1 - t) / 0.55, 0.55);
    const saw = v => { const q = v - Math.floor(v); return q < 0.7 ? q / 0.7 : (1 - q) / 0.3; };
    const at = (x, y) => {   // the nearest spine point, which side of the spine, and how far out the fur reaches there
      let bi = 0, bd = 1e9; for (let i = 0; i <= N; i++) { const d = (x - S[i][0]) ** 2 + (y - S[i][1]) ** 2; if (d < bd) { bd = d; bi = i; } }
      const a = S[Math.max(0, bi - 1)], b = S[Math.min(N, bi + 1)], t = S[bi][2];
      const outer = (b[0] - a[0]) * (y - S[bi][1]) - (b[1] - a[1]) * (x - S[bi][0]) > 0;
      const r = rad(t) * (!outer && t > 0.12 ? 1 + 0.38 * saw(t * 7) : 1);
      return { t, d: Math.sqrt(bd), r, vx: (x - S[bi][0]) / r, vy: (y - S[bi][1]) / r };
    };
    const tube = white => (x, y) => { const q = at(x, y); if (q.d > q.r) return null;
      if ((q.t > 0.66 + 0.06 * saw(q.vx * 1.5 + q.vy * 2.5)) !== white) return null;
      return [q.vx, q.vy, Math.sqrt(Math.max(0, 1 - q.d * q.d / (q.r * q.r)))]; };
    PF.fill(p, 0, 0, 15, 15, tube(false), FOX, { bias: 0.36, contrast: 0.8, rim: false });
    PF.fill(p, 0, 0, 15, 15, tube(true), WH, { bias: 0.5, contrast: 0.7, rim: false });
    const along = (t, off, len, c) => { const i = Math.round(t * N), a = S[Math.max(0, i - 1)], b = S[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, r = rad(t) * off, x = S[i][0] + ty * r, y = S[i][1] - tx * r;
      PF.line(p, x, y, x - tx * len + ty * (off > 0.9 ? 1.4 : 0), y - ty * len - tx * (off > 0.9 ? 1.4 : 0), c); };
    for (const t of [0.24, 0.4, 0.56]) along(t, 1.05, 1.4, FOX[2]);   // tufts sticking out of its outer curve
    for (const [t, o] of [[0.34, -0.2], [0.52, 0.1]]) along(t, o, 1.6, FOX[1]);   // dark locks along the fur
    PF.line(p, 10.4, 12.8, 9.2, 15, R.red[1]); PF.line(p, 11.4, 13.2, 10.2, 15.4, R.red[2]);   // the cord round its root
    PF.ellipse(p, 13.4, 13.4, 0.9, 0.9, R.gold, { rim: false }); PF.px(p, 12.2, 13.6, R.red[1]); },   // and a bead
  iChalice: p => {   // Чаша мудреца: a silver goblet, a crystal of experience rising out of it and a little twin beside it
    const SV = ['#262a40', '#4f5876', '#8d97b6', '#c4cce0'], BL = R.blue.slice(0, 4), GR = R.green.slice(0, 4);
    const gem = (x, y, r, C) => { PF.poly(p, [[x, y - r], [x + r * 0.8, y], [x, y + r], [x - r * 0.8, y]], C, { bias: 0.35 }); PF.px(p, x - 0.5, y - r * 0.4, '#ffffff'); };
    PF.ellipse(p, 8, 8.3, 5.6, 1.4, GR, { rim: false, bias: 0.2 });   // the crystals heaped inside
    gem(7.4, 4.3, 3.5, BL);   // the one rising out of it
    PF.poly(p, [[1.5, 8], [14.5, 8], [13.5, 10.5], [10.5, 12.2], [5.5, 12.2], [2.5, 10.5]], SV, { sideShade: -0.6, bias: 0.45 });   // the bowl
    PF.line(p, 2, 8, 14, 8, SV[3]); PF.line(p, 4, 10, 12, 10, R.gold[2]); PF.px(p, 8, 10, R.gold[3]);   // the lip, a gold band
    PF.box(p, 7, 11.8, 2, 2.2, SV, { flat: 0.6 });   // the stem
    PF.box(p, 4, 13.6, 8, 2, SV, { r: 0.8 });   // the foot
    gem(13, 2.2, 1.8, BL);   // its twin
    PF.px(p, 2.5, 3, R.gold[3]); PF.px(p, 2, 4, R.gold[2]); PF.px(p, 3, 4, R.gold[2]); PF.px(p, 2.5, 5, R.gold[3]); },   // a gold glint
  iPaw: p => {   // Медвежья лапа: a shaggy brown paw held up: four toes with dark pads and pale claws, a big pad under them
    for (const [x, y] of [[3.2, 6.2], [6.4, 4.4], [9.8, 4.4], [13, 6.2]]) PF.ellipse(p, x, y, 2.3, 2.3, BEAR_FUR, { bias: 0.45 });
    PF.ellipse(p, 8.1, 10.6, 6.6, 4.9, BEAR_FUR, { bias: 0.45 });
    for (const [x, y] of [[1.5, 10], [14.8, 10.5], [4, 14.8], [12, 14.8]]) PF.px(p, x, y, BEAR_FUR[1]);
    PF.ellipse(p, 8.1, 11.2, 3.5, 2.5, PAW_PAD, { rim: false, bias: 0.3 });
    for (const [x, y] of [[3.2, 6.6], [6.4, 4.8], [9.8, 4.8], [13, 6.6]]) PF.ellipse(p, x, y, 1.1, 1.1, PAW_PAD, { rim: false });
    for (const [x, y, dx] of [[2.5, 3.2, -1], [6, 1.4, 0], [10, 1.4, 0], [13.6, 3.2, 1]]) { PF.px(p, x, y, R.bone[3]); PF.px(p, x + dx * 0.5, y - 1, R.bone[4]); } },
  iPack: p => {   // Походный мешок: a leather pack, its flap down under a gold buckle, a rolled blue blanket tied on top
    const wool = ['#1c3456', '#2f6296', '#4f96cc', '#9ad0ee'], flap = [R.leather[1], R.leather[2], R.leather[3], '#c99263'];
    PF.box(p, 2.5, 5.5, 11, 9.8, R.leather, { r: 2.5, dither: 0, bias: 0.3 });
    PF.poly(p, [[2.6, 5.6], [13.4, 5.6], [13.2, 9.4], [8, 11.4], [2.8, 9.4]], flap, { dither: 0, bias: 0.7, contrast: 0.5, rim: false });
    PF.line(p, 3, 9.6, 7, 11.2, R.leather[0]); PF.line(p, 9, 11.2, 13, 9.6, R.leather[0]);
    for (const [x, y, c] of [[7, 10, 2], [8, 10, 3], [9, 10, 2], [7, 11, 1], [8, 11, 0], [9, 11, 1], [7, 12, 1], [8, 12, 2], [9, 12, 1]]) PF.px(p, x, y, R.gold[c]);   // the buckle
    PF.line(p, 4, 14.5, 12, 14.5, R.leather[0]);
    PF.capsule(p, 3, 3.4, 12.2, 3.4, 2, 2, wool, { dither: 0, bias: 0.4 });
    PF.ellipse(p, 12.8, 3.4, 1.3, 2, wool, { flat: 1, dither: 0, rim: false }); PF.px(p, 13, 3, wool[1]); PF.px(p, 12, 4, wool[1]);
    PF.line(p, 5.5, 1.3, 5.5, 5.4, R.leather[0]); PF.line(p, 10, 1.3, 10, 5.4, R.leather[0]); },
  iForge: p => {   // Кузня: a hammer comes down on a glowing bar laid across an anvil, sparks flying off it
    PF.poly(p, [[0.5, 7.5], [14.5, 7.5], [14.5, 10], [11, 10.5], [10.5, 12.5], [12.5, 13], [13.5, 15.5], [2.5, 15.5], [3.5, 13], [5.5, 12.5], [5, 10.5], [3, 10], [0.5, 8.5]], R.stone, { bias: 0.35 });
    PF.line(p, 1, 8, 14, 8, R.stone[4]); PF.line(p, 3, 15, 13, 15, R.stone[0]);
    PF.box(p, 4.5, 6, 9, 1.8, R.ember, { r: 0.6, rim: false, flat: 0.6 }); PF.line(p, 6, 6, 12, 6, R.ember[4]);
    PF.capsule(p, 15, 0.8, 10.5, 4.5, 0.7, 0.7, R.wood);
    PF.box(p, 6, 0.5, 4.5, 4.5, R.steel, { r: 0.5, flat: 0.45 }); PF.line(p, 6.5, 1, 9.5, 1, R.steel[4]); PF.line(p, 6.5, 4.5, 10, 4.5, R.steel[1]);
    for (const [x, y, c] of [[3, 4, 3], [2, 2, 4], [4, 1, 3], [1, 5, 2], [12, 4, 3], [14, 3, 2]]) PF.px(p, x, y, R.ember[c]); },
  iTome: p => { PF.box(p, 2, 0.5, 12, 2.5, R.wood, { r: 1 }); PF.box(p, 2, 13, 12, 2.5, R.wood, { r: 1 });
    PF.poly(p, [[4, 3], [12, 3], [8.6, 8], [12, 13], [4, 13], [7.4, 8]], R.glass, { flat: 0.55 });
    PF.poly(p, [[5, 4], [11, 4], [8, 7]], R.gold, { flat: 0.7, rim: false }); PF.poly(p, [[5, 12.5], [11, 12.5], [8, 10]], R.gold, { flat: 0.6, rim: false }); PF.px(p, 8, 9, R.gold[3]); },
  iHeart: p => { PF.ellipse(p, 5, 6, 3.8, 3.8, R.red); PF.ellipse(p, 11, 6, 3.8, 3.8, R.red); PF.poly(p, [[1.5, 7], [14.5, 7], [8, 14.5]], R.red, { rim: false, bias: 0.4 });
    PF.px(p, 4, 4, '#ffffff'); PF.px(p, 3, 5, R.red[4]); },
  iShy: p => {   // Испытание «Пугливые кристаллы»: a blue crystal running for its life, wide-eyed, a puff of dust behind it
    PF.line(p, 6, 10, 3.5, 13, '#1b2a5e'); PF.line(p, 9, 10, 12, 12, '#1b2a5e'); PF.box(p, 1, 13, 3, 2, R.blue, { flat: 0.5 }); PF.box(p, 11, 12, 3, 2, R.blue, { flat: 0.5 });
    PF.poly(p, [[8, 0.5], [3, 5], [8, 5]], R.blue, { flat: 0.95, rim: false }); PF.poly(p, [[8, 0.5], [13, 5], [8, 5]], R.blue, { flat: 0.7, rim: false });
    PF.poly(p, [[3, 5], [8, 5], [8, 12.5]], R.blue, { flat: 0.5, rim: false }); PF.poly(p, [[13, 5], [8, 5], [8, 12.5]], R.blue, { flat: 0.2, rim: false });
    for (const x of [5, 9]) { PF.px(p, x, 5, '#ffffff'); PF.px(p, x + 1, 5, '#ffffff'); PF.px(p, x, 6, '#120a1c'); PF.px(p, x + 1, 6, '#ffffff'); }
    PF.px(p, 7, 9, '#120a1c'); PF.px(p, 8, 9, '#120a1c'); PF.px(p, 0, 11, '#d8cdb8'); PF.px(p, 1, 10, '#efe6d2'); PF.px(p, 0, 8, '#d8cdb8'); },
  iBelt: p => {   // Испытание «Дырявый пояс»: a leather belt with a brass buckle, a frayed hole in it, a sword slipping out
    PF.poly(p, [[0, 4], [16, 4], [16, 8.5], [0, 8.5]], R.leather, { bias: 0.4 }); PF.line(p, 0, 4, 15, 4, '#120a1c'); PF.line(p, 0, 9, 15, 9, '#120a1c');
    for (const [x, y] of [[1, 3], [1, 9], [2, 3], [2, 9], [5, 3], [5, 9], [4, 3], [4, 9], [3, 3], [3, 9], [1, 4], [1, 5], [1, 6], [1, 7], [1, 8], [5, 4], [5, 5], [5, 6], [5, 7], [5, 8]]) PF.px(p, x, y, y < 6 ? R.gold[3] : R.gold[1]);
    PF.px(p, 3, 6, R.gold[3]); PF.px(p, 4, 6, R.gold[3]);
    PF.ellipse(p, 10.5, 6.5, 2.6, 1.8, ['#120a1c', '#120a1c', '#120a1c', '#120a1c'], { rim: false, dither: 0 });
    for (const [x, y] of [[8, 4], [13, 5], [8, 8], [13, 8]]) PF.px(p, x, y, R.leather[3]);
    PF.line(p, 10, 6, 10, 13, R.ice[4]); PF.line(p, 11, 6, 11, 13, R.ice[2]); PF.px(p, 10, 14, '#ffffff'); PF.px(p, 9, 13, '#120a1c'); PF.px(p, 12, 13, '#120a1c');
    for (const y of [7, 9, 11]) { PF.px(p, 9, y, '#120a1c'); PF.px(p, 12, y, '#120a1c'); }
    PF.line(p, 8, 2, 13, 2, R.gold[2]); PF.line(p, 10, 0, 10, 1, R.wood[2]); PF.line(p, 11, 0, 11, 1, R.wood[1]); },
  iGrief: p => {   // Испытание «Горе верёвочкой»: its long blue face in tears inside a ring of rope, an arrow's head on the end of it
    for (let i = 0; i < 40; i++) { const a = -0.5 + i / 40 * 5.6, x = Math.round(7.5 + Math.cos(a) * 7), y = Math.round(7.5 + Math.sin(a) * 7); PF.px(p, x, y, i % 3 ? '#e8c86a' : '#a87c30'); }
    for (const [x, y] of [[9, 0], [10, 1], [11, 2], [10, 3], [9, 4]]) PF.px(p, x, y, '#fff0a0');
    PF.ellipse(p, 7.5, 8, 4.2, 4.4, ['#3e5070', '#64809e', '#93afc8', '#c4d8e4'], { rim: false, bias: 0.45 });
    for (const x of [5, 9]) { PF.px(p, x, 7, '#ffffff'); PF.px(p, x + 1, 7, '#1a2238'); PF.px(p, x, 8, '#7ad8ff'); PF.px(p, x, 9, '#7ad8ff'); }
    PF.px(p, 5, 6, '#2c3a56'); PF.px(p, 6, 5, '#2c3a56'); PF.px(p, 9, 5, '#2c3a56'); PF.px(p, 10, 6, '#2c3a56'); PF.px(p, 7, 8, '#c4d8e4'); PF.px(p, 7, 9, '#a8c0d4'); PF.px(p, 8, 9, '#7c98b4');
    PF.px(p, 7, 11, '#2a1430'); PF.px(p, 8, 11, '#2a1430'); PF.px(p, 6, 12, '#2a1430'); PF.px(p, 9, 12, '#2a1430'); },
  iVault: p => {   // Испытание «Чехарда»: one bends double, another flies over its back
    const G = ['.....333........', '....34443.......', '....34243.......', '..33.333.33.....', '.3553555355333..', '.33.35553.35553.', '....35553..33333', '...3333333......', '..366666663.....', '.36777777763....', '.367766667763...', '.3663...36763...', '.363....36363.33', '.363....36333773', '.363....363.3727', '.333....333.3773'];
    G.forEach((r, y) => { for (let x = 0; x < 16; x++) if (r[x] !== '.') PF.px(p, x, y, { 2: '#ff5a4a', 3: '#1a1024', 4: '#f2eedf', 5: '#d85a5a', 6: '#3f9a4a', 7: '#8fe07a' }[r[x]]); }); },
  iSpud: p => {   // Испытание «Горячая картошка»: a split potato, gold inside, steam over it
    PF.ellipse(p, 8, 10, 6.8, 4.6, ['#3c2114', '#5a3420', '#7d4c2a', '#a06a38', '#c48a4a'], { rim: false, bias: 0.3 });
    const G = ['...1221...', '.12344321.', '1234554321', '.12333321.', '...1111...'], C = ['', '#c23a18', '#ff8a2c', '#ffc84c', '#ffe48a', '#fffbe0'];
    G.forEach((r, y) => { for (let x = 0; x < 10; x++) if (r[x] !== '.') PF.px(p, x + 3, y + 7, C[+r[x]]); });
    for (const [x, y] of [[2, 11], [13, 9], [12, 12], [4, 13]]) PF.px(p, x, y, '#2c160e');
    for (const [x0, k] of [[5, 0], [8, 1], [11, 0]]) for (let i = 0; i < 4 + k; i++) PF.px(p, x0 + [0, 1, 0, -1, 0][i], 5 - i - (k ? 0 : -0), i > 2 ? '#a8b0c8' : '#eef2ff'); },
  iChasm: p => {   // Испытание «Пропасть за спиной»: green ground split from edge to edge, the dark in the split, his footprints ending at it
    PF.ellipse(p, 8, 8, 7.4, 7.2, R.green, { rim: false, bias: 0.3 });
    const W = [2, 3, 3, 4, 5, 5, 4, 5, 6, 5, 4, 4, 3, 2], C = [11, 10, 10, 9, 9, 8, 8, 8, 7, 7, 6, 6, 5, 5];
    for (let i = 0; i < 14; i++) { const y = i + 1, x0 = C[i] - Math.floor(W[i] / 2); for (let x = x0 - 1; x <= x0 + W[i]; x++) PF.px(p, x, y, x === x0 - 1 ? '#c8f0a0' : x === x0 ? '#8a6240' : x === x0 + W[i] ? '#40291c' : '#0d0a14'); }
    for (const [x, y] of [[3, 4], [5, 6], [2, 8]]) { PF.px(p, x, y, '#fff2c8'); PF.px(p, x, y + 1, '#fff2c8'); }
    PF.px(p, 12, 11, '#fff2c8'); PF.px(p, 12, 12, '#fff2c8'); },
  iApart: p => {   // Испытание «Душа нараспашку»: a dark figure and, across a golden line, his reflection all of light; a heart between them
    const man = (x, A, B) => { PF.ellipse(p, x, 4.4, 2.1, 2.2, A, { rim: false, bias: 0.4 }); PF.poly(p, [[x - 2.6, 7], [x + 2.6, 7], [x + 3, 12.6], [x - 3, 12.6]], A, { rim: false, bias: 0.35 }); PF.px(p, x - 2, 13.4, B); PF.px(p, x + 1, 13.4, B); PF.px(p, x - 2, 14.4, B); PF.px(p, x + 1, 14.4, B); };
    man(3.6, R.blue, '#1a2450'); man(12.4, ['#5ab8f0', '#9ae0ff', '#d0f6ff', '#ffffff'], '#9ae0ff');
    for (let y = 0; y < 16; y++) if (y < 6 || y > 11) PF.px(p, 8, y, y % 3 === 2 ? '#fff6c8' : '#ffc83c');
    for (const [x, y, c] of [[6, 7, '#ff7a8c'], [7, 7, '#ff9aa0'], [9, 7, '#ff7a8c'], [10, 7, '#d63a6a'], [6, 8, '#ff5a78'], [7, 8, '#ff5a78'], [8, 8, '#ff5a78'], [9, 8, '#ff5a78'], [10, 8, '#d63a6a'], [7, 9, '#e8446a'], [8, 9, '#e8446a'], [9, 9, '#c02a58'], [8, 10, '#c02a58']]) PF.px(p, x, y, c); },
  iOdd: p => {   // Испытание «Чёт и нечет»: four tiles, a sun and a moon burning, a die thrown over them
    for (const [x, y, c, d] of [[0, 0, '#ffc23c', '#e06a1a'], [8, 0, '#22305e', '#141c3c'], [0, 8, '#22305e', '#141c3c'], [8, 8, '#8ab8ff', '#3a62d0']]) for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) PF.px(p, x + i, y + j, i === 0 || j === 0 || i === 7 || j === 7 ? d : c);
    PF.ellipse(p, 3.5, 3.5, 1.6, 1.6, ['#ffffff', '#ffffff'], { rim: false }); for (const [x, y] of [[12, 10], [13, 11], [13, 12], [12, 13], [11, 13], [13, 13]]) PF.px(p, x, y, '#ffffff');
    for (let j = 4; j < 13; j++) for (let i = 4; i < 13; i++) { const u = Math.min(i - 4, 12 - i), v = Math.min(j - 4, 12 - j); if (u + v > 0) PF.px(p, i, j, u === 0 || v === 0 ? '#1c0f14' : j === 11 ? '#c8a878' : j === 5 || i === 5 ? '#fffaea' : '#f4e6c6'); }
    for (const [x, y] of [[6, 6], [10, 6], [8, 8], [6, 10], [10, 10]]) PF.px(p, x, y, '#c0202c'); },
  iGiant: p => {   // Испытание «Спящий великан»: a green hill with a sleeping face, a little fir on its crown, a Z over it
    PF.ellipse(p, 7.5, 12, 7.4, 7.6, R.green, { bias: 0.35 });
    for (let x = 0; x < 16; x++) for (const y of [14, 15]) PF.px(p, x, y, y === 14 && x % 3 === 0 ? R.leaf[3] : R.leaf[1]);
    PF.poly(p, [[5, 0.5], [8.4, 4.8], [1.6, 4.8]], R.leaf, { bias: 0.5 }); PF.px(p, 5, 5, R.wood[1]);
    PF.line(p, 2, 9, 5, 9, '#12280e'); PF.px(p, 2, 8, '#12280e'); PF.px(p, 5, 8, '#12280e'); PF.line(p, 9, 9, 12, 9, '#12280e'); PF.px(p, 9, 8, '#12280e'); PF.px(p, 12, 8, '#12280e');
    PF.ellipse(p, 7.2, 10.8, 1.7, 1.6, R.green, { bias: 0.75 }); PF.px(p, 6, 13, '#12280e'); PF.px(p, 7, 13, '#12280e'); PF.px(p, 8, 13, '#12280e');
    for (const [x, y] of [[11, 0], [12, 0], [13, 0], [14, 0], [13, 1], [12, 2], [11, 3], [12, 3], [13, 3], [14, 3]]) PF.px(p, x, y, '#dff0ff'); },
  iStare: p => {   // Испытание «Око сумрака»: a wide violet eye, lashes above and below, a gold iris with a slit
    for (const [x, y, x1, y1] of [[2, 4, 1, 2], [5, 2, 4, 0], [8, 2, 8, 0], [10, 2, 11, 0], [13, 4, 14, 2], [4, 13, 3, 14], [8, 14, 8, 15], [11, 13, 12, 14]]) PF.line(p, x, y, x1, y1, '#9a5ae0');
    for (let x = 0; x < 16; x++) { const q = (x - 7.5) / 8, h = Math.round(6 * (1 - q * q)); for (let y = -h; y <= h; y++) PF.px(p, x, 8 + y, Math.abs(y) >= h ? '#c99cff' : Math.abs(y) >= h - 1 ? '#4a2478' : '#1c0c34'); }
    PF.ellipse(p, 8, 8, 4, 4, R.gold, { rim: false, dither: 0 }); PF.line(p, 8, 5, 8, 11, '#120a1c'); PF.line(p, 7, 6, 7, 10, '#120a1c'); PF.px(p, 10, 6, '#ffffff'); },
  iScar: p => {   // Испытание «Шрамы»: a heart crossed by a pale scar, stitched across
    PF.ellipse(p, 5, 6, 3.8, 3.8, R.red); PF.ellipse(p, 11, 6, 3.8, 3.8, R.red); PF.poly(p, [[1.5, 7], [14.5, 7], [8, 14.5]], R.red, { rim: false, bias: 0.4 });
    PF.line(p, 3, 4, 12, 11, '#4a1020'); PF.line(p, 3, 3, 12, 10, '#f2c4bc');
    for (const [x, y] of [[4, 4], [7, 6], [10, 8]]) { PF.px(p, x - 1, y + 1, '#fff2ea'); PF.px(p, x + 1, y - 1, '#fff2ea'); }
    PF.px(p, 13, 3, '#ffffff'); },
  iMagnet: p => { for (let a = 0; a <= 8; a++) { const t = Math.PI * (1 + a / 8); PF.px(p, 8 + Math.cos(t) * 6, 7 + Math.sin(t) * 6, a % 2 ? R.gold[2] : R.gold[1]); }
    PF.line(p, 2, 7, 5, 9, R.gold[1]); PF.line(p, 14, 7, 11, 9, R.gold[1]);
    PF.poly(p, [[8, 7], [12, 11], [8, 15.5], [4, 11]], R.gold, { bias: 0.5 }); PF.ellipse(p, 8, 11, 2, 2.2, R.blue); PF.px(p, 7, 10, '#ffffff'); },
  iRegen: p => { PF.capsule(p, 8, 15, 8, 6, 0.8, 0.8, R.leaf); PF.poly(p, [[8, 8], [1, 5], [3, 1.5], [8, 5]], R.green); PF.poly(p, [[8, 7], [15, 3], [14, 8.5], [9, 9.5]], R.green);
    PF.line(p, 7, 6, 3, 3, R.green[1]); PF.line(p, 9, 7, 13, 5, R.green[1]); PF.ellipse(p, 8, 14.5, 4, 1.2, R.wood, { rim: false }); },
  iArmor: p => { PF.poly(p, [[1.5, 1.5], [14.5, 1.5], [14.5, 8], [8, 15], [1.5, 8]], R.gold, { bias: 0.5 }); PF.poly(p, [[3.5, 3.5], [12.5, 3.5], [12.5, 8], [8, 12.5], [3.5, 8]], R.steel, { bias: 0.5 });
    PF.line(p, 8, 4, 8, 11, R.ice[3]); PF.line(p, 5, 7, 11, 7, R.ice[3]); },
  iArea: p => { PF.poly(p, [[7, 0.5], [10.5, 5], [9.5, 15], [4.5, 15], [3.5, 5]], R.ice, { sideShade: -0.8 }); PF.poly(p, [[12.5, 5], [15, 9], [14, 15], [10, 15], [10.5, 9]], R.ice, { sideShade: -0.8 });
    PF.poly(p, [[2, 8], [4, 11], [4, 15], [0.5, 15], [0.5, 11]], R.ice, { sideShade: -0.8 }); PF.line(p, 6, 3, 6, 12, R.ice[4]); },
  iClosing: p => {   // Испытание «Тесный круг»: a ring of violet dusk closing round a small gold spark (the hero)
    for (let a = 0; a < 20; a++) { const t = a / 20 * Math.PI * 2; PF.px(p, Math.round(8 + Math.cos(t) * 7.2), Math.round(8 + Math.sin(t) * 7.2), '#2e1048'); }
    for (let a = 0; a < 28; a++) { const t = a / 28 * Math.PI * 2; PF.px(p, Math.round(8 + Math.cos(t) * 6), Math.round(8 + Math.sin(t) * 6), a % 4 ? '#9a5ae0' : '#ecd6ff'); }
    for (const [x, y] of [[3, 3], [13, 2], [2, 12], [14, 13]]) PF.px(p, x, y, '#6a34a8');   // wisps of the dusk outside
    PF.ellipse(p, 8, 8.4, 1.7, 1.9, R.gold); PF.px(p, 8, 7, '#ffffff');
  },
  iRestless: p => {   // Испытание «Неупокоенные»: a mossy grey headstone, cracked across, a pale shade curling up out of the crack
    const GS = ['#22222e', '#4a4a5a', '#7a7a8c', '#aeaebe'], MS = ['#24401e', '#3e6a2c', '#5e9a3a'], GH = ['#5a8ad0', '#9ac8f6', '#d6ecff', '#ffffff'];
    PF.poly(p, [[1.4, 15.6], [1.4, 7.4], [2.8, 4.6], [5.6, 3.4], [8.4, 4.6], [9.8, 7.4], [9.8, 15.6]], GS, { bias: 0.45, sideShade: -0.5 });   // the stone
    PF.line(p, 2, 15, 2, 8, GS[3]);   // its lit edge
    PF.line(p, 4, 7, 7, 7, GS[0]); PF.line(p, 5, 5, 5, 10, GS[0]);   // a cross cut in it
    PF.line(p, 2, 12, 4, 11, '#141420'); PF.line(p, 4, 11, 6, 13, '#141420'); PF.line(p, 6, 13, 9, 11, '#141420');   // the crack
    for (const [x, y, c] of [[2, 15, MS[1]], [3, 15, MS[2]], [4, 15, MS[1]], [8, 15, MS[1]], [9, 15, MS[2]], [9, 14, MS[0]], [2, 14, MS[0]]]) PF.px(p, x, y, c);   // moss at its foot
    for (const [x, y, c] of [[7, 12, GH[0]], [8, 11, GH[1]], [9, 10, GH[1]], [10, 10, GH[2]], [10, 9, GH[1]], [11, 9, GH[2]], [11, 8, GH[2]], [12, 8, GH[1]]]) PF.px(p, x, y, c);   // its tail, out of the crack
    PF.ellipse(p, 12.4, 4.4, 3.1, 3.4, GH.slice(0, 4), { bias: 0.35, rim: false });   // its head
    for (const [x, y] of [[10, 7], [11, 7], [12, 7], [13, 7], [14, 7], [10, 8], [14, 8], [15, 6]]) PF.px(p, x, y, GH[(x + y) % 2 ? 1 : 2]);   // the ragged hem
    PF.px(p, 11, 4, '#14182a'); PF.px(p, 13, 4, '#14182a'); PF.px(p, 12, 6, '#2a3a5a');   // dark eyes, an open mouth
  },
  iRank: p => {   // Испытание «Матёрые»: three red chevrons, one over another, the top one gold, on a dark shield
    PF.poly(p, [[2, 1], [14, 1], [14, 9], [8, 15], [2, 9]], ['#1a0a10', '#2c1218', '#3e1a22', '#52222c'], { bias: 0.5 });
    for (let k = 0; k < 3; k++) for (let i = -4; i <= 4; i++) {
      const x = 8 + i, y = 4 + k * 3 + Math.abs(i) * 0.5, c = k === 0 ? R.gold : R.red;
      PF.px(p, x, Math.round(y), c[Math.abs(i) < 2 ? 3 : 2]); PF.px(p, x, Math.round(y) + 1, c[1]);
    }
  },
  iBloodMoon: p => {   // Испытание «Кровавая луна»: a full red moon with dark seas in a ring of red haze
    for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; PF.px(p, Math.round(8 + Math.cos(t) * 7), Math.round(8 + Math.sin(t) * 7), a % 2 ? '#6a1426' : '#8a1c30'); }
    PF.ellipse(p, 8, 8, 5.7, 5.7, ['#4a0814', '#86122a', '#c4243a', '#ee5a5e', '#ffb0a0'], { bias: 0.3, dither: 0 });
    for (const [x, y] of [[9, 5], [10, 5], [10, 6], [5, 8], [6, 8], [6, 9], [10, 10], [11, 10]]) PF.px(p, x, y, '#9a1a30');
    PF.px(p, 6, 4, '#ffe0d6'); PF.px(p, 5, 5, '#ffc4b8');
  },
  iBread: p => { PF.ellipse(p, 8, 9, 7, 5, R.bread); for (const x of [5, 8, 11]) PF.line(p, x - 1, 6, x + 1, 9, R.bread[1]); PF.px(p, 4, 6, R.bread[4]); },
  iStarfall: p => { PF.poly(p, starPts(9, 8.5, 6.8, 3), R.starG, { bias: 0.38, sideShade: -0.5 });
    PF.line(p, 1, 1, 4, 4, R.starG[3]); PF.line(p, 1, 5, 3, 7, R.starG[2]); PF.line(p, 5, 0, 7, 2, R.starG[2]); PF.px(p, 8, 8, '#ffffff'); },
  iMaelstrom: p => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = 8 + Math.cos(a) * 5.2, y = 8 + Math.sin(a) * 5.2;
      PF.poly(p, [[x, y - 2.3], [x + 1.8, y], [x, y + 2.3], [x - 1.8, y]], R.ice, { sideShade: -0.8 }); }
    PF.ellipse(p, 8, 8, 1.8, 1.8, R.ice.slice(2), { rim: false }); },
  iPhoenix: p => { PF.poly(p, [[8, 4], [1, 1], [3, 7], [0.5, 9], [5, 10], [8, 15.5], [11, 10], [15.5, 9], [13, 7], [15, 1]], R.phoenix, { bias: 0.3 });
    PF.ellipse(p, 8, 7.5, 2.2, 3, R.starG, { rim: false }); PF.px(p, 8, 6, '#ffffff'); },
  iWrath: p => { PF.ellipse(p, 6, 3.5, 4, 2.8, R.stone); PF.ellipse(p, 10.5, 3.5, 4.5, 3.2, R.stone);
    PF.poly(p, [[6, 5], [3, 10], [5.5, 10], [4, 15.5], [9, 8.5], [6.5, 8.5], [8, 5]], R.gold, { bias: 0.6 });
    PF.poly(p, [[11.5, 6], [9.5, 10], [11.5, 10], [10.5, 14], [14.5, 9], [12.5, 9], [13.5, 6]], R.gold, { bias: 0.6 }); },
  iSpear: p => { PF.capsule(p, 1.5, 14.5, 10, 6, 0.8, 0.8, R.ice, { rim: false }); PF.poly(p, [[8, 4], [15, 1], [12, 8]], R.ice, { bias: 0.6 });
    PF.line(p, 9, 6, 14, 2, '#ffffff'); PF.px(p, 4, 12, R.ice[3]); PF.px(p, 6, 10, R.ice[3]); },
  iThorns: p => { const v = ['#1c1410', '#3a2a1c', '#5a4428', '#7a6236'];
    PF.capsule(p, 2, 14, 7, 6, 1.1, 0.9, v); PF.capsule(p, 7, 6, 13, 2, 0.9, 0.7, v); PF.capsule(p, 7, 9, 14, 12, 0.9, 0.7, v);
    for (const [x, y] of [[4, 10], [9, 4], [11, 11], [12, 3], [5, 7]]) PF.px(p, x, y, R.bone[4]);
    PF.ellipse(p, 3.5, 4, 2, 1.4, R.leaf); },
  iGlacier: p => { for (const [ax, ay, bx, by] of [[1, 15, 12, 3], [4, 15, 15, 7], [1, 11, 9, 1]]) { PF.capsule(p, ax, ay, bx, by, 0.7, 0.7, R.ice, { rim: false }); PF.px(p, bx, by, '#ffffff'); }
    PF.ellipse(p, 12, 12, 2.6, 2.6, R.ice, { bias: 0.6 }); PF.px(p, 12, 12, '#ffffff'); },
  iBramble: p => { const v = ['#1c1410', '#3a2a1c', '#5a4428', '#7a6236'];
    PF.capsule(p, 2, 15, 8, 9, 1, 0.8, v); PF.capsule(p, 8, 9, 14, 14, 0.9, 0.7, v);
    for (const [x, y] of [[4, 12], [11, 11], [6, 10]]) PF.px(p, x, y, R.bone[4]);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; PF.ellipse(p, 8 + Math.cos(a) * 2.6, 5 + Math.sin(a) * 2.4, 2, 2, R.red, { bias: 0.5 }); }
    PF.ellipse(p, 8, 5, 1.4, 1.4, R.gold, { rim: false }); },
  iAxeWhirl: p => { for (const sg of [1, -1]) {
      PF.capsule(p, 8 - sg * 6, 14.5, 8 + sg * 4, 3.5, 1, 1, R.wood);
      const x = 8 + sg * 4;
      PF.poly(p, [[x - sg * 2, 4], [x, 0.5], [x + sg * 4, 1], [x + sg * 5, 6], [x + sg * 3, 8]], R.steel, { vShade: 0.9 }); }
    PF.ellipse(p, 8, 9, 1.4, 1.4, R.gold, { rim: false }); },
  iCoin: p => { for (const y of [13, 10.5, 8]) PF.ellipse(p, 6, y, 5, 2.2, R.gold, { bias: 0.4 });
    PF.ellipse(p, 11, 7, 3.6, 4.8, R.gold, { bias: 0.5 }); PF.line(p, 11, 4, 11, 10, R.gold[1]); PF.px(p, 10, 4, R.gold[3]); },
  iBook: p => { PF.box(p, 2, 2, 12, 12.5, R.red, { r: 1.5, bias: 0.05, dither: 0.2 }); PF.box(p, 3, 12, 11, 2.5, R.bone, { r: 0.5, flat: 0.8 });
    PF.line(p, 4, 2.5, 4, 12, R.red[0]); PF.poly(p, [[7, 5], [11, 5], [11, 9], [7, 9]], R.gold, { flat: 0.6 }); PF.px(p, 9, 7, R.gold[3]); },
  iAnkh: p => { PF.ellipse(p, 8, 4.5, 3.4, 3.6, R.gold); PF.ellipse(p, 8, 4.5, 1.5, 1.9, R.cape, { flat: 0.2, rim: false });
    PF.box(p, 6.8, 7.5, 2.6, 8, R.gold, { r: 0.8 }); PF.box(p, 2.5, 8, 11, 2.6, R.gold, { r: 0.8 }); PF.px(p, 7, 2, '#ffffff'); },
  iTrophy: p => { PF.line(p, 3, 3, 1.5, 5.5, R.gold[1]); PF.line(p, 1.5, 5.5, 4.5, 8.5, R.gold[1]);
    PF.line(p, 13, 3, 14.5, 5.5, R.gold[1]); PF.line(p, 14.5, 5.5, 11.5, 8.5, R.gold[1]);
    PF.poly(p, [[3, 2], [13, 2], [11.5, 8], [8, 10.5], [4.5, 8]], R.gold, { sideShade: -0.6, bias: 0.5 });
    PF.line(p, 3, 2, 13, 2, R.gold[3]); PF.box(p, 7, 10, 2, 2.5, R.gold); PF.box(p, 4.5, 12.5, 7, 2.5, R.gold, { r: 0.5 });
    PF.px(p, 8, 5, R.gold[4]); PF.px(p, 7, 5, R.gold[3]); PF.px(p, 9, 5, R.gold[3]); PF.px(p, 8, 4, R.gold[3]); PF.px(p, 8, 6, R.gold[3]); PF.px(p, 5, 3, '#ffffff'); },
  iChron: p => {   // Летопись: an unrolled scroll with lines of writing and a quill
    const PAPER = ['#8a6a3a', '#c8a468', '#ecd49a', '#fff2c8'];
    PF.box(p, 2.5, 2, 10, 12, PAPER, { r: 0.5, flat: 0.7 });
    PF.capsule(p, 2, 2, 13, 2, 1.4, 1.4, PAPER); PF.capsule(p, 2, 14, 13, 14, 1.4, 1.4, PAPER);
    for (const [y, w] of [[5, 7], [7, 8], [9, 6], [11, 7]]) PF.line(p, 4, y, 3 + w, y, '#6a4a2a');
    PF.line(p, 15, 0, 9, 10, '#f4f4ff'); PF.line(p, 14, 0, 10, 7, '#c0c8e8'); PF.line(p, 15, 1, 11, 7, '#c0c8e8'); PF.px(p, 9, 11, INK); },
  iStreak: p => {   // Серия: a skull flying on, three gold streaks trailing behind it
    for (const [y, x0, c] of [[4, 1, R.gold[2]], [8, 0, R.gold[3]], [12, 2, R.gold[2]]]) { PF.line(p, x0, y, x0 + 5, y, c); PF.px(p, x0 + 6, y, R.gold[4]); }
    PF.ellipse(p, 10.5, 6.5, 4.6, 4.4, R.bone); PF.box(p, 7.5, 9.5, 6, 3.5, R.bone, { r: 1 });
    PF.ellipse(p, 9, 7, 1.2, 1.4, R.void, { flat: 0, rim: false }); PF.ellipse(p, 12.4, 7, 1.2, 1.4, R.void, { flat: 0, rim: false });
    PF.px(p, 10.7, 9, R.bone[0]); for (let x = 8; x <= 13; x += 2) PF.px(p, x, 12, R.bone[1]); },
  iSkull: p => { PF.ellipse(p, 8, 6.5, 6, 5.5, R.bone); PF.box(p, 4.5, 10, 7, 4, R.bone, { r: 1 });
    PF.ellipse(p, 5.6, 7, 1.6, 1.8, R.void, { flat: 0, rim: false }); PF.ellipse(p, 10.4, 7, 1.6, 1.8, R.void, { flat: 0, rim: false });
    PF.px(p, 8, 9, R.bone[0]); for (let x = 5; x <= 11; x += 2) PF.px(p, x, 12, R.bone[1]); },
};

// ---------- Snow pass ----------

function mkFrostling(f) {
  const p = PF.create(20, 18);
  const sq = [0, 0.1, 0.18, 0.08][f];
  const rx = 7.2 * (1 + sq), ry = 6.2 * (1 - sq), cy = 17 - ry, cx = 10;
  const clip = (x, y) => y <= 16;
  // icicle crown, drawn first so the body overlaps its base
  const top = cy - ry;
  PF.poly(p, [[cx - 4.5, top + 3.5], [cx - 3.5, top - 1.5], [cx - 1.8, top + 2.5]], R.ice);
  PF.poly(p, [[cx - 1.5, top + 2.5], [cx + 0.2, top - 3.2], [cx + 2, top + 2.5]], R.ice);
  PF.poly(p, [[cx + 2.2, top + 3], [cx + 4, top - 0.8], [cx + 5.2, top + 3.8]], R.ice);
  PF.ellipse(p, cx, cy + 0.5, rx, ry + 0.5, R.snow, { clip, bias: 0.52 });
  // packed-snow lumps
  for (const [x, y] of [[-4, 3], [-1, 4], [3, 3.5], [-5, 0]]) PF.px(p, Math.round(cx + x), Math.round(cy + y), R.snow[2]);
  PF.px(p, cx - 4, Math.round(cy - ry + 2), '#ffffff'); PF.px(p, cx - 3, Math.round(cy - ry + 1.6), '#ffffff');
  // glowing eyes, looking right
  const ey = Math.round(cy - 0.5);
  for (const ex of [cx, cx + 3]) {
    PF.px(p, ex, ey, R.ice[1]); PF.px(p, ex + 1, ey, R.ice[2]);
    PF.px(p, ex, ey + 1, R.ice[2]); PF.px(p, ex + 1, ey + 1, R.ice[4]);
  }
  // jagged frown
  PF.px(p, cx + 1, ey + 3, R.frost[1]); PF.px(p, cx + 2, ey + 4, R.frost[1]); PF.px(p, cx + 3, ey + 3, R.frost[1]); PF.px(p, cx + 4, ey + 4, R.frost[1]);
  return PF.outline(p, { ink: '#141a38', amount: 0.75 });
}

function mkWolf(f, W = R.wolf, eye = R.ice, outline) {
  const p = PF.create(31, 20);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 2.6, b = Math.cos(ph) > 0.3 ? 0 : 1;
  const dark = W.slice(0, 4);
  // bushy tail streaming back
  PF.capsule(p, 7, 8.5 + b, 2.2, 6 + b - Math.sin(ph) * 1.2, 2, 1.3, W, { bias: 0.4 });
  PF.px(p, 1.5, Math.round(6 + b - Math.sin(ph) * 1.2), W[4]);
  // far legs
  PF.capsule(p, 9.5, 12 + b, 9 + sw, 18, 1.1, 0.9, dark);
  PF.capsule(p, 20, 12 + b, 21 - sw, 18, 1.1, 0.9, dark);
  // lean body with a pale belly
  PF.ellipse(p, 14.5, 10 + b, 8.4, 4.1, W, { bias: 0.36 });
  PF.ellipse(p, 17, 12.3 + b, 5, 1.7, W.slice(3), { rim: false, dither: 0.55 });
  // shaggy back line
  for (let x = 9; x <= 19; x += 2) PF.px(p, x, Math.round(6.2 + b + Math.abs(x - 14) * 0.08), W[1]);
  // neck ruff
  PF.ellipse(p, 20.5, 8.8 + b, 3.6, 4.2, W, { bias: 0.48 });
  // near legs
  PF.capsule(p, 8, 12.5 + b, 7 - sw, 18.5, 1.3, 1, W);
  PF.capsule(p, 19, 12.5 + b, 19.5 + sw, 18.5, 1.3, 1, W);
  for (const x of [7 - sw, 19.5 + sw]) PF.px(p, Math.round(x), 19, W[0]);
  // head with a long muzzle
  PF.ellipse(p, 23.5, 7.2 + b, 3.6, 3.2, W, { bias: 0.42 });
  PF.box(p, 25.5, 7 + b, 4.5, 2.6, W, { r: 1 });
  PF.px(p, 29.6, 7 + b, INK); PF.px(p, 29.6, 8 + b, W[0]);
  // ears
  PF.poly(p, [[21, 5.5 + b], [21.6, 0.8 + b], [23.6, 4.6 + b]], W);
  PF.poly(p, [[23.2, 4.6 + b], [24.4, 1.2 + b], [25.4, 5 + b]], dark);
  // icy eye and a fang
  PF.px(p, 24, 6 + b, eye[4]); PF.px(p, 25, 6 + b, eye[2]);
  PF.line(p, 26, 9.4 + b, 29, 9.4 + b, W[0]); PF.px(p, 27, 10 + b, R.bone[4]);
  return PF.outline(p, outline ? { color: outline } : undefined);
}

// Седая волчица: a head taller than her wolves, silver grey with a dark saddle down her back, a deep white ruff, one ear torn
// and amber eyes. 0–3 trotting, 4–5 sitting with her muzzle to the sky, howling
const SHEWOLF = ['#1b1e30', '#5a607c', '#979cb4', '#cdd1de', '#f6f7fb'];
const SADDLE = ['#14172a', '#2b304a', '#454b68', '#666d8c'];
function mkShewolf(f) {
  const p = PF.create(36, 27), W = SHEWOLF, dark = W.slice(0, 4), am = R.gold;
  if (f >= 4) {
    const u = f - 4;   // the jaws open wider, the head goes up a pixel
    PF.capsule(p, 8, 22.5, 2.5, 23.5, 2.3, 1.7, W, { bias: 0.4 }); PF.px(p, 1, 23, W[4]);   // the tail, laid on the snow
    PF.capsule(p, 17, 16, 16.5, 25, 1.3, 1.1, dark);   // the far foreleg
    PF.ellipse(p, 11, 19.5, 5.6, 5.4, W, { bias: 0.36 });   // the haunch
    PF.capsule(p, 11.5, 16.5, 18.5, 12, 4.8, 4.4, W, { bias: 0.36 });
    PF.capsule(p, 9, 14.5, 15.5, 8.6, 1.9, 1.7, SADDLE, { bias: 0.4, rim: false });   // the dark saddle down her back
    PF.capsule(p, 12, 22, 14.5, 25.4, 1.7, 1.3, W);   // the hind paw
    PF.capsule(p, 19.5, 15, 20.5, 25, 1.7, 1.3, W); PF.box(p, 19.6, 24.6, 3.4, 1.6, W.slice(1), { r: 0.5 });
    PF.ellipse(p, 21, 12, 4.2, 5, W.slice(1), { bias: 0.5 });   // the white ruff
    for (const [x, y] of [[23, 15], [21, 17], [24, 12], [19, 15]]) PF.px(p, x, y, W[1]);
    PF.poly(p, [[19.4, 7.6 - u], [15.6, 6.4 - u], [20, 4.8 - u]], dark);   // ears laid back
    PF.ellipse(p, 22, 7.4 - u, 3.6, 3.3, W, { bias: 0.42 });
    PF.capsule(p, 24.4, 7.6 - u * 0.4, 28.4 + u * 0.6, 5 + u * 0.8, 1.1, 0.8, dark);   // the lower jaw
    PF.capsule(p, 23.6, 5.6 - u, 26.8, 1.8 - u * 0.4, 1.8, 1.2, W, { bias: 0.45 });   // the muzzle, straight up
    PF.px(p, 27.4, 0.6, INK); PF.px(p, 28.2, 1.2, INK);
    PF.line(p, 26, 5.4 - u, 28, 3.4, '#7a2a3a');   // the open throat
    PF.line(p, 21.4, 6 - u, 23, 5.4 - u, W[0]);   // eyes shut
    return PF.outline(p);
  }
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 3, b = Math.cos(ph) > 0.3 ? 0 : 1;
  PF.capsule(p, 8, 12 + b, 2.6, 9.4 + b - Math.sin(ph) * 1.2, 2.4, 1.6, W, { bias: 0.4 }); PF.px(p, 1.4, Math.round(9 + b - Math.sin(ph) * 1.2), W[4]);
  PF.capsule(p, 11, 16 + b, 10.4 + sw, 24.4, 1.3, 1.1, dark); PF.capsule(p, 23, 16 + b, 24 - sw, 24.4, 1.3, 1.1, dark);   // far legs
  PF.ellipse(p, 16.6, 13.6 + b, 9.4, 4.8, W, { bias: 0.36 });
  PF.capsule(p, 9.5, 10.4 + b, 20, 9.6 + b, 1.7, 1.9, SADDLE, { bias: 0.4, rim: false });   // the dark saddle
  for (let x = 9; x <= 21; x += 3) PF.px(p, x, Math.round(8.4 + b), SADDLE[1]);
  PF.ellipse(p, 19, 16.4 + b, 5.4, 1.9, W.slice(3), { rim: false, dither: 0.55 });
  PF.ellipse(p, 23.8, 12.4 + b, 4.4, 5.4, W.slice(1), { bias: 0.5 });   // the white ruff
  for (const [x, y] of [[25, 16], [23, 17], [26, 14], [21, 15]]) PF.px(p, x, y + b, W[1]);
  PF.capsule(p, 9.4, 16.4 + b, 8.4 - sw, 24.8, 1.6, 1.2, W); PF.capsule(p, 22, 16.6 + b, 22.6 + sw, 24.8, 1.6, 1.2, W);   // near legs
  for (const x of [8.4 - sw, 22.6 + sw]) PF.px(p, Math.round(x) + 1, 25, W[0]);
  PF.ellipse(p, 27, 9.6 + b, 4, 3.6, W, { bias: 0.42 });
  PF.box(p, 29.2, 9.6 + b, 4.8, 2.9, W, { r: 1 });
  PF.px(p, 33.8, 9.6 + b, INK); PF.px(p, 33.8, 10.6 + b, W[0]);
  PF.poly(p, [[24, 7.6 + b], [24.4, 2.4 + b], [26.8, 6.4 + b]], W);
  PF.poly(p, [[26.6, 6.4 + b], [27.4, 3.6 + b], [28.2, 4.4 + b], [29, 7 + b]], dark);   // the torn ear
  PF.px(p, 27, 8.4 + b, am[4]); PF.px(p, 28, 8.4 + b, am[3]); PF.px(p, 26, 7.4 + b, W[1]); PF.px(p, 27, 7.4 + b, W[1]);
  PF.line(p, 29.6, 12.2 + b, 33, 12.2 + b, W[0]);
  return PF.outline(p);
}
// her wolves, waiting for the end of the howl: flat to the snow, hindquarters up, ears back, teeth bared
function mkWolfSet(f) {
  const p = PF.create(31, 20), W = R.wolf, dark = W.slice(0, 4), eye = R.ice, t = f % 2;
  PF.capsule(p, 7, 10, 2.4, 6.4 + t * 2, 2, 1.3, W, { bias: 0.4 }); PF.px(p, 1.6, 6 + t * 2, W[4]);   // the tail lashes
  PF.capsule(p, 9.5, 13, 8, 18.4, 1.2, 1, dark); PF.capsule(p, 19, 15.5, 23.5, 18.6, 1.1, 0.9, dark);
  PF.ellipse(p, 10, 12, 4.6, 4, W, { bias: 0.38 });   // hindquarters up
  PF.capsule(p, 11, 12.4, 19.5, 14.4, 3.7, 3, W, { bias: 0.36 });
  for (let x = 8; x <= 19; x += 2) PF.px(p, x, Math.round(8 + (x - 8) * 0.26), W[1]);   // hackles
  PF.capsule(p, 8, 14, 6.4, 18.6, 1.4, 1.1, W); PF.capsule(p, 18, 15.6, 22, 18.8, 1.3, 1, W); PF.px(p, 23, 19, W[0]); PF.px(p, 7, 19, W[0]);
  PF.poly(p, [[20.4, 11.4], [17.8, 9.2], [22, 9.8]], dark);   // ears laid back
  PF.ellipse(p, 22.6, 13, 3.5, 3, W, { bias: 0.42 });
  PF.box(p, 24.6, 13, 4.6, 2.7, W, { r: 1 });
  PF.px(p, 28.8, 13, INK); PF.px(p, 23.4, 12, eye[4]); PF.px(p, 24.4, 12, eye[3]);
  PF.line(p, 25.4, 15.6, 28.4, 15.6, W[0]); PF.px(p, 26, 16, R.bone[4]); PF.px(p, 28, 16, R.bone[4]);
  return PF.outline(p);
}
// and after they have run into each other: flat on its back, paws in the air, tongue out
function mkWolfDown(f) {
  const p = PF.create(31, 20), W = R.wolf, dark = W.slice(0, 4), t = f % 2;
  PF.capsule(p, 8, 17, 2.6, 17.6, 1.9, 1.3, W, { bias: 0.4 }); PF.px(p, 1.6, 17, W[4]);
  PF.capsule(p, 10.5, 13.5, 8.6 + t, 9, 1.1, 0.9, dark); PF.capsule(p, 18.5, 13.5, 20.6 - t, 9, 1.1, 0.9, dark);   // far paws
  PF.ellipse(p, 14.5, 15.4, 8, 3.5, W, { bias: 0.4 });
  PF.ellipse(p, 14.5, 13.4, 5.6, 1.6, W.slice(3), { rim: false, dither: 0.55 });   // the pale belly up
  PF.capsule(p, 9, 14, 10.6 - t, 8.6, 1.3, 1, W); PF.capsule(p, 17, 14, 16.4 + t, 8.6, 1.3, 1, W);   // near paws
  PF.ellipse(p, 23.2, 15.6, 3.4, 3, W, { bias: 0.42 });
  PF.box(p, 25.2, 14, 4.4, 2.6, W, { r: 1 }); PF.px(p, 29, 16, INK);
  PF.poly(p, [[21.4, 17.4], [20.2, 19.2], [23.4, 18.4]], dark);
  PF.px(p, 24, 14.6, W[0]); PF.px(p, 25, 15.6, W[0]); PF.px(p, 25, 13.6, W[0]);   // the eyes crossed out
  PF.line(p, 26.4, 13.4, 27.4, 12.2, '#e8788a');   // the tongue
  return PF.outline(p);
}

// ---------- Джинн ----------
// The genie, an old one, white of beard, in a turban, to the waist; below it only smoke (his tail is drawn by the renderer). `f` 0–3 floating, arms crossed; 4 arms flung
// wide, 5 brought together before him; 6 a bow, hand on heart. His lamp: 0 as it stands, 1 squashed by a hop, 2 glowing as it is
// about to open. One of the two great palms (the right one, the left is its mirror), and the small lamp for the arrow and the goals
const JINB = ['#241040', '#4a2380', '#7a48c0', '#ab82ea', '#e2ccff'], JING = ['#384058', '#7482a0', '#becbe2', '#ffffff'], JINR = ['#0a4a4c', '#128a84', '#30c8b4', '#a8f6e0'], JINW = ['#7a6a72', '#b8aca0', '#e8dfcc', '#fffbf2'];
const JINL = ['#4a2408', '#8a4c10', '#cc8422', '#f4bc4c', '#fff0b0'];
function mkGenie(f) {
  const p = PF.create(56, 50), b = f < 4 ? [0, 0, 1, 1][f] : 0, w = f < 4 ? [0, 1, 0, -1][f] : 0, bow = f === 6 ? 5 : 0, cx = 28;
  // smoke where the legs would be, thinner and thinner, off to one side
  for (const [x, y, r] of [[cx - 3 + w, 45, 3], [cx - 1 + w, 41.4, 4.4], [cx, 37.4, 6]]) PF.ellipse(p, x, y + 0.4 * b, r, r * 0.8, JINB.slice(1), { bias: 0.5, rim: false });
  PF.poly(p, [[cx - 9, 25 + b], [cx + 9, 25 + b], [cx + 6.4, 36], [cx - 6.4, 36]], JINB, { bias: 0.4, sideShade: 0.6 });   // the belly
  PF.box(p, cx - 7.6, 31 + b, 15.2, 4, JINR, { r: 1.6, bias: 0.5 });   // a turquoise sash, its end flying
  PF.poly(p, [[cx + 6, 32 + b], [cx + 13, 34 + b + w], [cx + 15, 39 + b + w], [cx + 7, 35.6 + b]], JINR, { bias: 0.45 });
  PF.box(p, cx - 2, 30.6 + b, 4, 4.8, JING, { r: 1, bias: 0.55 });
  const arm = (x0, y0, x1, y1, x2, y2) => {   // shoulder, elbow, fist; a silver cuff at the wrist
    PF.capsule(p, x0, y0, x1, y1, 4.6, 3.6, JINB, { bias: 0.42 }); PF.capsule(p, x1, y1, x2, y2, 3.6, 2.9, JINB, { bias: 0.46 });
    const l = Math.hypot(x2 - x1, y2 - y1) || 1, q = 1 - 4 / l; PF.ellipse(p, x1 + (x2 - x1) * q, y1 + (y2 - y1) * q, 3.4, 3.4, JING, { bias: 0.5 }); PF.ellipse(p, x2, y2, 3.3, 3.1, JINB.slice(1), { bias: 0.45 });
  };
  if (f === 4) { arm(cx - 11, 20, cx - 19, 17, cx - 22, 7); arm(cx + 11, 20, cx + 19, 17, cx + 22, 7); }
  PF.ellipse(p, cx, 21 + b + bow * 0.5, 13, 7.6, JINB, { bias: 0.42 });   // the chest
  PF.line(p, cx, 19 + b + bow * 0.5, cx, 26 + b, JINB[1]); PF.line(p, cx - 7, 25 + b, cx - 2, 26 + b, JINB[1]); PF.line(p, cx + 2, 26 + b, cx + 7, 25 + b, JINB[1]);
  for (const o of [-1, 1]) PF.poly(p, [[cx + o * 4, 15 + b + bow * 0.5], [cx + o * 11, 16 + b + bow * 0.5], [cx + o * 9.4, 29 + b], [cx + o * 5.4, 28 + b]], JINR, { bias: 0.42 });   // an open waistcoat
  // the head: a great ivory turban with a feather and a stone, eyes like embers, a moustache in curls, a beard down to the chest
  const hx = cx + (bow ? 1 : 0), hy = 11 + b + bow;
  for (const o of [-1, 1]) PF.ellipse(p, hx + o * 6.4, hy + 0.8, 1.7, 2.4, JINB, { bias: 0.4 });
  PF.ellipse(p, hx, hy, 6.2, 6.2, JINB, { bias: 0.46 });
  if (bow) { PF.line(p, hx - 4, hy + 2, hx - 2, hy + 3, JINB[0]); PF.line(p, hx + 1, hy + 3, hx + 3, hy + 2, JINB[0]); }
  else for (const o of [-4, 1]) { PF.px(p, hx + o, hy, '#fff6b0'); PF.px(p, hx + o + 1, hy, '#fff6b0'); PF.px(p, hx + o + (o < 0 ? 1 : 0), hy, '#ff9a2a'); PF.line(p, hx + o - (o < 0 ? 1 : 0), hy - 2 + (o < 0 ? 0 : 1), hx + o + (o < 0 ? 1 : 2), hy - 2 + (o < 0 ? 1 : 0), JINW[3]); }   // white brows, drawn together
  PF.poly(p, [[hx - 5, hy + 3], [hx + 5, hy + 3], [hx + 3.4, hy + 8], [hx + w * 0.8, hy + 14.6], [hx - 3.4, hy + 8]], JINW, { bias: 0.52 });
  PF.line(p, hx - 1, hy + 7, hx - 1, hy + 11, JINW[1]); PF.line(p, hx + 2, hy + 6, hx + 1, hy + 9, JINW[1]);
  for (const o of [-1, 1]) { PF.capsule(p, hx + o * 1.4, hy + 3, hx + o * 6.4, hy + 4.4, 1.5, 1, JINW, { bias: 0.6 }); PF.px(p, hx + o * 8 - (o < 0 ? 1 : 0), hy + 3, JINW[3]); PF.px(p, hx + o * 8 - (o < 0 ? 1 : 0), hy + 2, JINW[2]); }
  if (f === 4 || f === 5) PF.line(p, hx - 1, hy + 5, hx + 1, hy + 5, '#5a1030');   // his mouth, as he claps
  PF.ellipse(p, hx, hy - 5.4, 8.6, 4.6, JINW, { bias: 0.46 }); PF.ellipse(p, hx - 0.6, hy - 8.4, 5.8, 3.2, JINW, { bias: 0.52 });
  PF.line(p, hx - 7, hy - 4, hx + 1, hy - 8, JINW[1]); PF.line(p, hx - 3, hy - 3, hx + 6, hy - 7, JINW[1]);
  PF.capsule(p, hx + 1.4, hy - 6.6, hx + 8, hy - 8.6 - w * 0.5, 1.3, 0.8, JINR, { bias: 0.62 }); PF.ellipse(p, hx + 0.4, hy - 5, 1.9, 1.9, JINR.slice(1), { bias: 0.6 });
  if (f < 4) { arm(cx - 12, 21 + b, cx - 14, 27 + b, cx + 5, 25 + b); arm(cx + 12, 21 + b, cx + 14, 28 + b, cx - 5, 28 + b); }
  else if (f === 5) { arm(cx - 12, 20, cx - 11, 27, cx - 2, 21); arm(cx + 12, 20, cx + 11, 27, cx + 2, 21); }
  else if (f === 6) { arm(cx - 12, 23, cx - 13, 29, cx - 1, 25); arm(cx + 12, 23, cx + 18, 28, cx + 22, 33); }
  return PF.outline(p, { color: '#120820' });
}
function mkGenLamp(f) {
  const p = PF.create(34, 22), d = f === 1 ? 1.6 : 0, R = f === 2 ? ['#b86a18', '#f0b43a', '#ffe48a', '#fff8d8', '#ffffff'] : JINL, y = 13 + d;
  PF.poly(p, [[11, 21], [13, 17.4 + d * 0.5], [19, 17.4 + d * 0.5], [21, 21]], R, { bias: 0.35 });   // the foot
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; PF.px(p, 6 + Math.cos(a) * 4, y - 1.4 + Math.sin(a) * 4.4, R[i > 12 ? 3 : 2]); PF.px(p, 6 + Math.cos(a) * 3.2, y - 1.4 + Math.sin(a) * 3.6, R[1]); }   // the handle
  PF.capsule(p, 20, y + 0.6, 26, y - 2, 3.2, 2, R, { bias: 0.42 }); PF.capsule(p, 26, y - 2, 30, y - 6.4, 2, 1.7, R, { bias: 0.5 });   // the spout
  PF.ellipse(p, 16, y, 9 + d * 0.6, 5.4 - d * 0.5, R, { bias: 0.42 });
  PF.ellipse(p, 16, y - 5 + d * 0.4, 5, 2, R, { bias: 0.5 }); PF.ellipse(p, 16, y - 7.6 + d * 0.4, 1.6, 1.7, R, { bias: 0.6 });   // the lid
  for (let i = 0; i < 5; i++) PF.px(p, 10 + i * 3, y + 1 + (i % 2), i % 2 ? '#3ad0c0' : R[4]);   // a row of turquoise
  PF.line(p, 9, y - 2, 13, y - 3.4, R[4]);
  return PF.outline(p, { color: f === 2 ? '#a0480a' : '#2a1204' });
}
function mkJinPalm() {   // the right one: its fingers up, its palm to the left, smoke below the cuff
  const p = PF.create(44, 58), F = JINB;
  for (const [x, y, r] of [[34, 53, 4], [30, 50, 6], [25, 47, 7]]) PF.ellipse(p, x, y, r, r * 0.76, F.slice(1), { bias: 0.42, rim: false });
  PF.capsule(p, 21, 45, 20, 36, 6, 6.4, F, { bias: 0.42 });
  for (const [x0, y0, x1, y1, x2, y2, r] of [[28, 24, 33, 15, 33.6, 8, 3.2], [23.6, 22, 26.6, 11, 26.4, 4.4, 3.4], [18.4, 22, 19.4, 10, 18.6, 3.6, 3.4], [13.4, 24, 12.6, 14, 11.6, 8, 3.2]]) { PF.capsule(p, x0, y0, x1, y1, r + 0.5, r, F, { bias: 0.42 }); PF.capsule(p, x1, y1, x2, y2, r, r - 0.6, F, { bias: 0.48 }); }
  PF.ellipse(p, 21, 28.6, 11, 10, F, { bias: 0.46 });   // the palm
  PF.capsule(p, 14, 34, 6.4, 27, 4, 3.4, F, { bias: 0.44 }); PF.capsule(p, 6.4, 27, 4.4, 21, 3.4, 2.6, F, { bias: 0.5 });   // the thumb
  PF.line(p, 14, 25, 19, 31, F[1]); PF.line(p, 19, 31, 18, 36, F[1]); PF.line(p, 16, 22, 26, 25, F[1]);   // its lines
  PF.box(p, 13, 38, 16, 5.4, JING, { r: 2, bias: 0.5 }); PF.ellipse(p, 21, 40.6, 2, 2, JINR.slice(1), { bias: 0.5 });   // a silver cuff, a stone in it
  return PF.outline(p, { color: '#120820' });
}
function mkJinIcon() {
  const p = PF.create(20, 17), R = JINL;
  PF.poly(p, [[6, 16], [7, 13], [11, 13], [12, 16]], R); PF.capsule(p, 12, 10.6, 17, 7.4, 2, 1.2, R, { bias: 0.46 }); PF.ellipse(p, 9, 10.6, 5.6, 3.6, R, { bias: 0.44 });
  PF.ellipse(p, 9, 7, 2, 1.4, R, { bias: 0.6 }); PF.line(p, 2, 8, 2, 11, R[2]); PF.px(p, 3, 7, R[3]); PF.px(p, 3, 12, R[1]);
  for (const [x, y] of [[17, 4], [16, 2], [18, 1], [17, 5]]) PF.px(p, x, y, '#ab82ea');
  return PF.outline(p, { color: '#2a1204' });
}
// ---------- Волкодлак ----------
// a big dark wolf in what is left of a red shirt, a rope round its middle, amber eyes; and the man it was: the same red shirt, a
// shaggy black beard, a wolf's pelt over his shoulders
const VLK = ['#0e0b16', '#241f32', '#3e384e', '#625a70', '#978ea2'], VLK_HAIR = ['#0b0810', '#1a141c', '#2e2429', '#4a3a3a'], VLK_SHIRT = ['#3a0a14', '#7a1624', '#b82a30', '#e2574a'], VLK_ROPE = ['#5a4020', '#c8a060', '#ecd49a'];
function mkVlkMan(f, pose) {   // 0–3 walking; pose 'stick': 0 the knife held high, 1 coming down, 2 leaning on it; 'kneel': on one knee, spent
  const p = PF.create(28, 32), stick = pose === 'stick', kneel = pose === 'kneel', walk = !pose;
  const ph = f / 4 * Math.PI * 2, sw = walk ? Math.sin(ph) * 2.4 : 0, b = walk ? (f % 2 ? 0 : 1) : stick ? [0, 1, 3][f] : 5, lean = stick ? [-1, 1, 2.6][f] : kneel ? 1.5 : 0.6;
  const skin = R.skin, hair = VLK_HAIR, dark = R.pants;
  // the pelt down his back, its tail behind
  PF.poly(p, [[7 + lean, 10 + b], [15 + lean, 10 + b], [14, 23 + b * 0.7], [9, 26 + b * 0.3], [4.6, 24 + b * 0.5]], VLK, { bias: 0.36 });
  PF.capsule(p, 6.6, 22 + b * 0.5, 3.4 - sw * 0.4, 27.4, 1.5, 1, VLK, { bias: 0.42 });
  // legs in dark trousers, bast shoes
  if (kneel) {
    PF.capsule(p, 11, 24.6, 8, 28.6, 1.8, 1.5, dark); PF.capsule(p, 14.4, 24, 17.6, 25.4, 1.8, 1.5, dark); PF.capsule(p, 17.6, 25.4, 17.2, 28.8, 1.5, 1.3, dark);
    PF.ellipse(p, 6.4, 29.4, 2.2, 1.2, VLK_ROPE); PF.ellipse(p, 18.4, 29.6, 2.4, 1.2, VLK_ROPE);
  } else for (const [hx, k, c] of [[11.4, -1, dark.slice(0, 2)], [15, 1, dark]]) {
    const fx = hx + k * (stick ? 2.2 : sw);
    PF.capsule(p, hx, 22 + b * 0.6, fx, 28, 1.9, 1.5, c); PF.ellipse(p, fx + 1, 29.4, 2.4, 1.3, VLK_ROPE); PF.px(p, fx, 27, VLK_ROPE[0]);
  }
  // the far arm
  if (stick) PF.capsule(p, 12 + lean, 12.4 + b, [15, 19, 21.4][f], [5, 11, 19][f], 1.5, 1.2, VLK_SHIRT.slice(0, 3));
  else if (!kneel) PF.capsule(p, 10 + lean, 12.6 + b, 9.4 - sw * 0.6, 19 + b, 1.5, 1.2, VLK_SHIRT.slice(0, 3));
  // the red shirt, long, over the trousers, a rope for a belt
  PF.poly(p, [[8.6 + lean, 10 + b], [18 + lean, 10 + b], [19 + lean * 0.4, 23 + b * 0.6], [8.4 + lean * 0.4, 23 + b * 0.6]], VLK_SHIRT, { bias: 0.5, vShade: 0.5 });
  for (let x = 9; x <= 18; x++) PF.px(p, x + lean * 0.6, 18.6 + b * 0.8, VLK_ROPE[x % 2 ? 1 : 2]);
  PF.line(p, 17 + lean * 0.6, 19 + b * 0.8, 17.6 + lean * 0.6, 21.4 + b * 0.8, VLK_ROPE[1]);
  PF.line(p, 14.6 + lean, 12 + b, 14.6 + lean, 15.6 + b, VLK_SHIRT[0]);
  // the pelt over the shoulders, paws knotted on the chest
  PF.ellipse(p, 9.4 + lean, 11.4 + b, 3.4, 2.4, VLK, { bias: 0.46 }); PF.ellipse(p, 17 + lean, 11.6 + b, 2.6, 2, VLK, { bias: 0.46 });
  PF.capsule(p, 11 + lean, 12 + b, 14.6 + lean, 14 + b, 0.9, 0.8, VLK.slice(1), { bias: 0.5 });
  // the head: black hair, a broad beard, a hooked nose, one amber eye
  const hx = 14.4 + lean * 1.2, hy = 6.4 + b;
  PF.ellipse(p, hx - 1, hy - 0.6, 4.7, 4.6, hair, { bias: 0.44 });
  for (const [x, y] of [[-5.6, -2], [-4.6, -4.6], [-1.8, -5.8], [1.4, -5.6], [-6, 1.2], [-5, 3.6]]) PF.capsule(p, hx - 1, hy - 0.6, hx + x, hy + y, 1.6, 0.5, hair, { rim: false, bias: 0.4 });   // it stands on end
  PF.ellipse(p, hx + 1.8, hy + 0.2, 3.2, 3.4, skin, { bias: 0.48 });
  PF.poly(p, [[hx - 1.6, hy + 1.8], [hx + 0.8, hy + 2.6], [hx + 5, hy + 2], [hx + 4.4, hy + 6], [hx + 1.8, hy + 8.4], [hx - 1.4, hy + 5.6]], hair, { bias: 0.46 });
  PF.line(p, hx + 1.4, hy - 1.8, hx + 3.6, hy - 1.4, hair[1]); PF.px(p, hx + 5, hy + 0.6, skin[2]); PF.px(p, hx + 5, hy + 1.4, skin[1]);
  PF.px(p, hx + 2.8, hy - 0.4, '#ffd23a'); PF.px(p, hx + 2.8, hy + 0.6, '#c87a14'); PF.px(p, hx + 2.6, hy + 3.4, skin[0]); PF.px(p, hx + 3.6, hy + 3.4, skin[0]);
  // the near arm, and the knife while he has it
  if (stick) {
    const ax = [18, 22, 23][f], ay = [3.4, 12, 20.4][f];
    PF.capsule(p, 16.6 + lean, 12.6 + b, ax, ay, 1.7, 1.3, VLK_SHIRT); PF.ellipse(p, ax, ay, 1.6, 1.6, skin);
    if (f < 2) { const kx = [20.6, 24.6][f], ky = [0.6, 18.4][f]; PF.line(p, ax, ay, kx, ky, R.steel[3]); PF.line(p, ax + 1, ay, kx + 1, ky, R.steel[1]); PF.px(p, kx, ky, R.steel[4]); }
  } else if (kneel) { PF.capsule(p, 17 + lean, 13 + b, 20.4, 23.6, 1.6, 1.3, VLK_SHIRT); PF.ellipse(p, 20.4, 24.4, 1.4, 1.4, skin); }
  else {
    PF.capsule(p, 17 + lean, 12.6 + b, 18.4 + sw * 0.6, 18.6 + b, 1.6, 1.3, VLK_SHIRT); PF.ellipse(p, 18.8 + sw * 0.6, 19.6 + b, 1.4, 1.4, skin);
    PF.line(p, 19.6 + sw * 0.6, 19.4 + b, 23 + sw * 0.6, 21.4 + b, R.steel[3]); PF.line(p, 19.6 + sw * 0.6, 20.4 + b, 22.4 + sw * 0.6, 22 + b, R.steel[1]); PF.px(p, 23 + sw * 0.6, 21.4 + b, R.steel[4]);
  }
  return PF.outline(p);
}
// over the stump: a ball of a man, and at the top of it a ball of fur. Eighths of a turn; from 4 on he is a wolf
function mkVlkFlip(f) {
  const p = PF.create(26, 26), a = f / 8 * Math.PI * 2, wolf = f >= 4, c = 13;
  const P = (r, t) => [c + Math.cos(a + t) * r, c + Math.sin(a + t) * r];
  const at = (r, t) => { const [x, y] = P(r, t); return [x, y]; };
  if (wolf) { const [x0, y0] = at(7, 2.6), [x1, y1] = at(11, 3.5); PF.capsule(p, x0, y0, x1, y1, 2, 1.2, VLK, { bias: 0.42 }); }
  PF.ellipse(p, c, c, 7.6, 7.2, wolf ? VLK : VLK_SHIRT, { bias: 0.42 });
  { const [x0, y0] = at(6, 1.2), [x1, y1] = at(7.6, 2.4); PF.capsule(p, x0, y0, x1, y1, 2.6, 2, wolf ? VLK_SHIRT : VLK, { bias: 0.44 }); }   // the pelt on him, the shirt on it
  { const [x0, y0] = at(5, 0.7), [x1, y1] = at(8.6, 0.2); PF.capsule(p, x0, y0, x1, y1, 1.7, 1.4, wolf ? VLK.slice(1) : R.pants); PF.ellipse(p, x1, y1, 1.7, 1.5, wolf ? VLK.slice(0, 3) : VLK_ROPE); }   // a leg tucked in
  const [hx, hy] = at(5.6, -1);
  PF.ellipse(p, hx, hy, 4, 3.8, VLK.slice(0, 4), { bias: 0.4 });
  if (wolf) { const [mx, my] = at(10, -0.5); PF.capsule(p, hx, hy, mx, my, 1.8, 1.1, VLK, { bias: 0.46 }); PF.px(p, mx, my, INK); const [ex, ey] = at(9.4, -1.5); PF.poly(p, [[hx - 1.4, hy], [ex, ey], [hx + 1.6, hy + 0.6]], VLK.slice(1)); }
  else { const [fx, fy] = at(7.4, -0.7); PF.ellipse(p, fx, fy, 1.9, 1.8, R.skin); }
  const [gx, gy] = at(7.2, -0.9); PF.px(p, gx, gy, '#ffd23a');
  return PF.outline(p);
}
function mkVlkWolf(f, pose) {   // 0–3 at the run; 'crouch' 0–1: flat to the ground, hackles up; 'leap': stretched out in the air; 'lie' 0–1: on its side; 'up' 0–1: getting up on its forelegs
  const p = PF.create(42, 29), W = VLK, dark = W.slice(0, 3), S = VLK_SHIRT, t = f % 2;
  const head = (hx, hy, open, ears, eye = true) => {   // a heavy head, a long muzzle; the jaws `open` px apart
    if (open) PF.capsule(p, hx + 2, hy + 2, hx + 7.4, hy + 2.6 + open, 1.4, 0.9, dark);
    PF.ellipse(p, hx, hy, 4.4, 4, W, { bias: 0.42 });
    PF.box(p, hx + 2.2, hy - 0.6, 6.6, 3.2, W, { r: 1 });
    PF.px(p, hx + 8.4, hy - 0.4, INK); PF.px(p, hx + 8.4, hy + 0.6, INK);
    if (open) { PF.line(p, hx + 3.6, hy + 2.6, hx + 7.4, hy + 2.8, '#a83040'); for (const q of [4, 6, 7.6]) PF.px(p, hx + q, hy + 2.6, R.bone[4]); PF.px(p, hx + 6, hy + 1.8 + open, R.bone[3]); }
    else { PF.line(p, hx + 3.4, hy + 2.6, hx + 7.6, hy + 2.6, W[0]); PF.px(p, hx + 5, hy + 3, R.bone[4]); }
    if (ears === 'back') { PF.poly(p, [[hx - 0.6, hy - 3], [hx - 7.4, hy - 5.4], [hx - 2.6, hy + 0.4]], W.slice(0, 4), { bias: 0.3 }); PF.line(p, hx - 1.6, hy - 2.8, hx - 6.6, hy - 5, W[4]); }
    else { PF.poly(p, [[hx - 0.4, hy - 3], [hx + 0.8, hy - 7.6], [hx + 2.4, hy - 2.4]], dark); PF.poly(p, [[hx - 3.6, hy - 1.6], [hx - 3.8, hy - 8.4], [hx + 0.6, hy - 3]], W.slice(0, 4), { bias: 0.3 }); PF.line(p, hx - 3.6, hy - 7.8, hx - 3.4, hy - 3, W[4]); }
    if (eye) { for (const [x, y, c] of [[0.6, -1.4, '#c87a14'], [1.6, -1.4, '#ffd23a'], [2.6, -1.4, '#fff2a8'], [1.6, -0.4, '#c87a14'], [0.6, -2.4, W[0]], [1.6, -2.4, W[0]]]) PF.px(p, hx + x, hy + y, c); }
    else PF.line(p, hx + 0.8, hy - 1, hx + 2.6, hy - 1, W[4]);
  };
  const shirt = (x0, y0, x1, y1, r) => {   // what is left of the shirt: a torn yoke over the shoulders, rags hanging from it
    PF.capsule(p, x0, y0 - r * 0.24, x1, y1 - r * 0.2, r * 0.82, r * 0.86, S, { bias: 0.46 });
    for (const [q, n] of [[0, 3], [0.4, 5], [0.8, 3]]) { const x = x0 + (x1 - x0) * q - 0.6, y = y0 + (y1 - y0) * q + r * 0.4; PF.line(p, x, y, x - 1.4, y + n, S[1]); PF.line(p, x + 1, y, x, y + n - 1, S[2]); }
    for (let i = 0; i < 3; i++) PF.px(p, x0 - r * 0.6 + (i % 2), y0 - r * 0.8 + i * r * 0.5, W[2]);
  };
  const leg = (x, y, kx, ky, fx, fy, w, c) => { PF.capsule(p, x, y, kx, ky, w, w * 0.8, c); PF.capsule(p, kx, ky, fx, fy, w * 0.74, w * 0.62, c); PF.capsule(p, fx, fy, fx + 1.8, fy + 0.2, 0.9, 0.7, c); };
  if (pose === 'lie') {
    PF.capsule(p, 9, 24.6, 2.4, 26, 2.2, 1.4, W, { bias: 0.4 });
    PF.capsule(p, 12, 24, 14.6, 27.2, 1.4, 1.1, dark); PF.capsule(p, 24, 24, 27.4, 27.2, 1.4, 1.1, dark);
    PF.ellipse(p, 17.6, 22.6 - t * 0.5, 10, 4.6 + t * 0.4, W, { bias: 0.38 });
    shirt(22, 22 - t * 0.4, 26, 22.6, 4);
    PF.capsule(p, 14, 25, 19, 27.4, 1.5, 1.2, W); PF.capsule(p, 26, 24.6, 31, 27.6, 1.5, 1.2, W);
    head(31, 23.6, 0, 'back', false);
    PF.line(p, 37, 26.6, 38.6, 27.6, '#e8788a');
    return PF.outline(p);
  }
  if (pose === 'up') {
    PF.capsule(p, 9, 23.6 - t, 2.8, 22 - t * 2, 2.2, 1.4, W, { bias: 0.4 });
    PF.capsule(p, 24, 18, 25.4, 27, 1.5, 1.2, dark); PF.ellipse(p, 12, 23 - t, 6, 4.6, W, { bias: 0.38 });
    PF.capsule(p, 13, 21.6 - t, 23, 16.4 - t, 5, 4.6, W, { bias: 0.38 }); shirt(21, 17 - t, 25, 15.4 - t, 4.6);
    PF.capsule(p, 10, 24, 14, 27.4, 1.8, 1.4, W); PF.capsule(p, 25.6, 18, 27.4, 27.2, 1.7, 1.3, W);
    head(29, 12.4 - t * 1.6, 0, 'up'); return PF.outline(p);
  }
  if (pose === 'crouch') {
    PF.capsule(p, 8, 14, 2.6, 9.6 + t * 2.4, 2.2, 1.4, W, { bias: 0.4 }); PF.px(p, 2, 9 + t * 2.4, W[4]);
    PF.capsule(p, 12, 19, 10, 27, 1.5, 1.2, dark); PF.capsule(p, 26, 23, 31, 27.2, 1.4, 1.2, dark);
    PF.ellipse(p, 12, 17, 6, 5.2, W, { bias: 0.4 }); PF.capsule(p, 13, 17, 25, 21, 5, 4.2, W, { bias: 0.38 });
    shirt(22.4, 19.6, 26.6, 21, 4.4);
    for (let x = 9; x <= 20; x += 2) PF.px(p, x, Math.round(11.2 + (x - 9) * 0.34), W[1]);
    PF.capsule(p, 10, 19.4, 7.6, 27, 1.9, 1.4, W); PF.capsule(p, 25, 23, 29.4, 27.4, 1.6, 1.3, W);
    head(29.4, 20, 1.6, 'back'); return PF.outline(p);
  }
  if (pose === 'leap') {
    PF.capsule(p, 9, 12, 2.4, 10.4, 2.2, 1.4, W, { bias: 0.4 });
    PF.capsule(p, 11, 14, 4.4, 20, 1.6, 1.2, dark); PF.capsule(p, 26, 15, 34, 20.4, 1.5, 1.2, dark);
    PF.capsule(p, 12, 13.4, 24, 12.2, 5.2, 5, W, { bias: 0.38 }); shirt(21.4, 12.2, 26.4, 11.8, 4.8);
    PF.capsule(p, 12, 15.4, 5.4, 22.4, 1.9, 1.4, W); PF.capsule(p, 26, 14.6, 35, 18, 1.7, 1.3, W); PF.px(p, 36, 18, R.bone[4]); PF.px(p, 35.4, 19.4, R.bone[4]);
    head(29.6, 9.4, 3, 'back'); return PF.outline(p);
  }
  // the gallop: stretched out, the forelegs down, gathered under it, the hind legs driving
  const b = [1, 0, -1, 0][f], hump = [0, 0.6, 1.6, 0.8][f], ff = [[36.4, 24.6], [29.4, 27.4], [22.6, 27.2], [30.6, 25.2]][f], hf = [[4.4, 24.8], [9.4, 26.4], [18.2, 27.4], [9.6, 27.4]][f];
  PF.capsule(p, 9.4, 14 + b, 2.6, [11, 9.6, 12.4, 12][f] + b, 2.4, 1.3, W, { bias: 0.42 }); PF.px(p, 1.6, [10.4, 9, 12, 11.6][f] + b, W[4]);
  leg(26.6, 18 + b, (26.6 + ff[0]) / 2 + 2.4, 22.4 + b, ff[0] + 2, ff[1] - 1, 1.7, dark); leg(12.4, 18.6 + b, (12.4 + hf[0]) / 2 + 2.6, 21.4 + b, hf[0] + 2.6, hf[1] - 1, 1.8, dark);
  PF.ellipse(p, 12.4, 16 + b, 5.6, 4.8, W, { bias: 0.38 }); PF.capsule(p, 13.6, 14.8 + b - hump, 24.6, 13.6 + b, 4.4, 5.8, W, { bias: 0.38 });
  shirt(21.6, 12.6 + b, 25.4, 13 + b, 5.6);
  for (const [x, y] of [[10, 11.4], [12, 10.4 - hump], [14, 9.8 - hump], [16, 9 - hump * 0.8], [18, 8 - hump * 0.4]]) PF.capsule(p, x + 1.6, y + 2.6 + b, x - 0.6, y + b, 1.1, 0.5, W, { rim: false, bias: 0.6 });   // hackles
  leg(12, 18.4 + b, (12 + hf[0]) / 2 + 2, 22 + b, hf[0], hf[1], 2.2, W); leg(24.8, 18 + b, (24.8 + ff[0]) / 2 + 1.8, 22.6 + b, ff[0], ff[1], 2, W);
  PF.capsule(p, 25.6, 11.6 + b, 29, 13 + b, 4.2, 3.6, W, { bias: 0.44 });   // the mane down to the head, held low
  head(31, 13.4 + b, [2.4, 1.4, 0, 1.4][f], f === 0 ? 'back' : 'up');
  return PF.outline(p);
}
// the old stump: bark split by age, moss on one side, the rings on its face turned to the light, a tinder fungus
function mkVlkStump() {
  const p = PF.create(28, 21);
  for (const [x, y] of [[3, 18.4], [24.6, 18.6], [9, 19.8], [18.4, 19.8]]) PF.capsule(p, 14, 14, x, y, 3, 1.1, R.bark, { bias: 0.4 });   // roots
  PF.poly(p, [[5.4, 6], [22.6, 6], [23.6, 17.4], [4.6, 17.4]], R.bark, { bias: 0.42, sideShade: 0.6, vShade: 0.2 });
  for (const [x, y0, y1] of [[8, 9, 15], [11, 10, 17], [15.4, 10, 14], [19, 9, 16], [21.4, 8, 12]]) PF.line(p, x, y0, x, y1, R.bark[0]);
  PF.ellipse(p, 14, 6, 9, 4.2, ['#6e4a26', '#a87a42', '#cfa566', '#e8cc92'], { bias: 0.56 });
  for (const r of [6.4, 3.6]) for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; if (i % 5) PF.px(p, 14 + Math.cos(a) * r, 6 + Math.sin(a) * r * 0.46, '#8a5e32'); }
  PF.line(p, 14, 6, 20, 4.4, '#7a5028');   // the crack across it
  PF.ellipse(p, 6.4, 8.6, 2.8, 2, R.moss, { bias: 0.5, rim: false }); PF.ellipse(p, 5.6, 12, 1.8, 2.6, R.moss, { bias: 0.44, rim: false });
  PF.ellipse(p, 21.6, 13, 3, 1.4, ['#8a4a20', '#d08a4a', '#f4d8a8'], { bias: 0.5 });
  return PF.outline(p);
}
function mkVlkKnife() {   // in the stump: a horn handle bound with red thread, a guard, what is seen of the blade
  const p = PF.create(9, 17);
  PF.capsule(p, 4.6, 2.4, 4.4, 7.4, 1.7, 1.4, R.bone, { bias: 0.5 }); PF.line(p, 3, 5, 5.6, 5, VLK_SHIRT[2]); PF.line(p, 3, 7, 5.6, 7, VLK_SHIRT[2]);
  PF.box(p, 1.4, 8.4, 6.4, 1.6, R.gold, { r: 0.5 });
  PF.poly(p, [[2.8, 10], [6.2, 10], [5.8, 16], [3.4, 16]], R.steel, { bias: 0.56 }); PF.line(p, 3.4, 10.4, 3.8, 15.4, R.steel[4]);
  return PF.outline(p);
}
function mkVlkBlade(f) {   // on the wing, sixteen ways round: point first
  const p = PF.create(23, 23), a = f / 16 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), P = (u, v) => [11.5 + c * u - sn * v, 11.5 + sn * u + c * v];
  PF.poly(p, [P(-1, -1.9), P(6.4, -1.6), P(10.4, 0), P(6.4, 1.8), P(-1, 1.9)], R.steel, { bias: 0.62 });
  { const [x0, y0] = P(-0.6, 0), [x1, y1] = P(8, 0); PF.line(p, x0, y0, x1, y1, R.steel[4]); }
  { const [x0, y0] = P(-1.4, -3), [x1, y1] = P(-1.4, 3); PF.capsule(p, x0, y0, x1, y1, 1, 1, R.gold); }
  { const [x0, y0] = P(-3, 0), [x1, y1] = P(-8.6, 0); PF.capsule(p, x0, y0, x1, y1, 1.4, 1.7, R.bone, { bias: 0.5 }); const [qx, qy] = P(-5.4, 0); PF.px(p, qx, qy, VLK_SHIRT[2]); const [rx, ry] = P(-7, 0); PF.px(p, rx, ry, VLK_SHIRT[2]); }
  return PF.outline(p);
}
function mkVlkIcon() {   // the stump with the knife in it, for the arrow at the edge and the goals
  const p = PF.create(28, 33), put = (q, ox, oy) => { for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) { const c = PF.get(q, x, y); if (c) PF.px(p, x + ox, y + oy, c); } };
  put(mkVlkStump(), 0, 12); put(mkVlkKnife(), 10, 1);
  return p;
}

// Снежный барс: a long low snow cat, smoke-pale with dark rosettes, a thick tail as long as itself curling up at the tip,
// small round ears and pale jade eyes. 0–1 slinking, 2 crouched (hindquarters up, tail lashing), 3 in the air, stretched out
const LEOPARD = ['#23263a', '#4d536e', '#868ca6', '#b9bdcc', '#e2e2e8'];
const ROSETTE = '#33364e';
// Чёрная кошка: a small black cat in full run, tail held high with its tip hooked, ears up, one yellow eye; the ramp runs
// from ink to a cold violet so she shows on dark ground, and the outline is a violet grey, not ink
const BLACKCAT = ['#07050b', '#110d18', '#1c1626', '#2c2440', '#45395e'];
function mkBlackcat(f) {
  const p = PF.create(20, 13), C = BLACKCAT, b = f % 2, far = C.slice(0, 3);
  PF.capsule(p, 5, 6 + b, 2.6, 3.2, 1, 0.9, C, { bias: 0.4 }); PF.capsule(p, 2.6, 3.2, 3.6, 0.9, 0.9, 0.7, C, { bias: 0.4 });   // the tail, up and hooked
  if (b) { PF.capsule(p, 7.5, 8.5, 8.6, 12, 0.9, 0.8, far); PF.capsule(p, 13, 8.5, 12, 12, 0.9, 0.8, far); }   // gathered: far legs under her
  else { PF.capsule(p, 6.5, 8, 3.6, 11.4, 0.9, 0.8, far); PF.capsule(p, 14, 8, 17.2, 11.2, 0.9, 0.8, far); }   // stretched: far legs flung out
  PF.ellipse(p, 10, 7 + b, 5.6, 2.4, C, { bias: 0.34 });
  PF.ellipse(p, 15.4, 5 + b, 2.5, 2.1, C, { bias: 0.36 });
  PF.poly(p, [[13.6, 4 + b], [14, 1.4 + b], [15.2, 3.4 + b]], C); PF.poly(p, [[15.8, 3.2 + b], [16.8, 1.2 + b], [17.4, 3.6 + b]], C);
  PF.px(p, 17.6, 5.6 + b, C[2]);   // the muzzle
  if (b) { PF.capsule(p, 7, 8.5, 9, 12, 1, 0.9, C); PF.capsule(p, 13.6, 8.6, 12.8, 12, 1, 0.9, C); }
  else { PF.capsule(p, 7, 8, 3, 11.8, 1, 0.9, C); PF.capsule(p, 13.6, 8, 17.6, 11.6, 1, 0.9, C); }
  PF.outline(p, { color: '#4a3c66' });
  PF.px(p, 16.4, 4.6 + b, '#ffe040'); PF.px(p, 15.2, 4.6 + b, '#a88a20');   // the eyes
  return p;
}
function mkLeopard(f) {
  const p = PF.create(32, 20), L = LEOPARD, dark = L.slice(0, 4), eye = ['#16302a', '#3f8f78', '#a8f0d6'];
  const ros = pts => { for (const [x, y] of pts) { PF.px(p, x, y, ROSETTE); PF.px(p, x + 1, y - 1, ROSETTE); PF.px(p, x + 2, y, ROSETTE); } };   // open rosettes
  const dots = pts => { for (const [x, y] of pts) PF.px(p, x, y, ROSETTE); };
  const head = (x, y, low) => {   // round head, short muzzle, small round ears, pale jade eyes
    PF.poly(p, [[x - 2.6, y - 1.6], [x - 1.8, y - 3.8], [x - 0.6, y - 2]], L); PF.poly(p, [[x + 0.4, y - 2.2], [x + 1.4, y - 4], [x + 2.4, y - 1.8]], dark);
    PF.ellipse(p, x, y, 3.5, 3, L, { bias: 0.42 });
    PF.ellipse(p, x + 2.6, y + 1, 1.9, 1.4, L.slice(1), { bias: 0.5 });
    PF.px(p, x + 4.3, y + 0.6, INK); PF.px(p, x + 3.6, y + 2, L[0]);
    PF.px(p, x + 1, y - 0.6, eye[2]); PF.px(p, x + 2, y - 0.6, eye[1]);
    dots([[x - 1.4, y - 1.2], [x - 2, y + 0.8]]);
    if (low) PF.px(p, x + 0.4, y + 2, L[1]);
  };
  if (f === 2) {   // crouched low, ready: chest on the snow, hindquarters up, tail lashing high
    PF.capsule(p, 8, 10.5, 4.5, 6, 1.9, 1.7, L, { bias: 0.4 }); PF.capsule(p, 4.5, 6, 4, 1.8, 1.7, 1.4, L, { bias: 0.4 });
    dots([[4, 2], [5, 4], [4, 7]]); PF.px(p, 4, 1, L[0]);
    PF.capsule(p, 10, 12, 9.5, 18, 1.3, 1.1, dark); PF.capsule(p, 22, 15.5, 24, 18.5, 1.2, 1, dark);
    PF.ellipse(p, 16, 13.4, 9.4, 3.3, L, { bias: 0.36 });
    PF.ellipse(p, 10.5, 11.5, 3.8, 3.5, L, { bias: 0.4 });
    PF.ellipse(p, 18.5, 15.6, 5, 1.3, L.slice(3), { rim: false, dither: 0.55 });
    ros([[8, 11], [12, 12], [16, 12], [20, 13], [13, 15]]); dots([[10, 9], [18, 15], [23, 14]]);
    PF.capsule(p, 12, 13, 12.5, 18.5, 1.6, 1.3, L); PF.capsule(p, 21, 15, 23.5, 18.6, 1.5, 1.2, L);
    PF.box(p, 11.5, 18.4, 2.6, 1.3, L.slice(1), { r: 0.5 }); PF.box(p, 23, 18.4, 2.6, 1.3, L.slice(1), { r: 0.5 });
    head(26.4, 14.4, true);
    return PF.outline(p);
  }
  if (f === 3) {   // in mid-spring: stretched long, forepaws reaching, hind legs thrown back, tail straight out behind
    PF.capsule(p, 8, 8.5, 1.4, 6.5, 1.9, 1.5, L, { bias: 0.4 }); dots([[2, 6], [4, 7], [6, 7]]); PF.px(p, 1, 6, L[0]);
    PF.capsule(p, 10, 10.5, 4, 14.5, 1.3, 1, dark); PF.capsule(p, 22, 10.5, 27.5, 13.5, 1.2, 1, dark);
    PF.ellipse(p, 16, 9, 10, 3.1, L, { bias: 0.36 });
    PF.ellipse(p, 17.5, 11, 6, 1.3, L.slice(3), { rim: false, dither: 0.55 });
    ros([[9, 8], [13, 8], [17, 9], [21, 8], [15, 11]]); dots([[11, 10], [19, 11], [7, 9]]);
    PF.capsule(p, 11, 10.5, 4.5, 15.5, 1.6, 1.2, L); PF.capsule(p, 22, 11, 28.5, 12.6, 1.5, 1.1, L);
    PF.px(p, 4, 16, L[1]); PF.px(p, 29.5, 12.6, L[1]);
    head(26.6, 7.4);
    PF.line(p, 28.5, 9.6, 30, 9.6, L[0]); PF.px(p, 29, 10, R.bone[4]);
    return PF.outline(p);
  }
  const ph = f / 2 * Math.PI * 2, sw = Math.sin(ph) * 1.8, b = f % 2;
  // the thick tail as long as itself, held low behind, its tip curling up
  PF.capsule(p, 8, 10 + b, 3.6, 12.6 + b * 0.5, 1.7, 1.5, L, { bias: 0.4 }); PF.capsule(p, 3.6, 12.6 + b * 0.5, 1.6, 8 + b, 1.5, 1.4, L, { bias: 0.4 });
  dots([[2, 9 + b], [2, 11 + b], [4, 12], [6, 11]]); PF.px(p, 2, 7 + b, L[0]); PF.px(p, 1, 8 + b, L[0]);
  // far legs, the long low body with a pale belly and dark open rosettes
  PF.capsule(p, 11.5, 13 + b, 11 + sw, 18, 1.3, 1.1, dark); PF.capsule(p, 21.5, 13 + b, 22.5 - sw, 18, 1.2, 1, dark);
  PF.ellipse(p, 16, 11.4 + b, 9, 3.4, L, { bias: 0.36 });
  PF.ellipse(p, 17.5, 13.6 + b, 5.5, 1.3, L.slice(3), { rim: false, dither: 0.55 });
  ros([[9, 10 + b], [13, 10 + b], [17, 11 + b], [21, 10 + b], [15, 13 + b]]); dots([[11, 13 + b], [19, 13 + b], [24, 11 + b]]);
  // near legs, thick soft paws
  PF.capsule(p, 10, 13.5 + b, 9.5 - sw, 18.2, 1.6, 1.3, L); PF.capsule(p, 20.5, 13.5 + b, 21 + sw, 18.2, 1.5, 1.2, L);
  for (const x of [9.5 - sw, 21 + sw]) PF.box(p, Math.round(x) - 1, 18.2, 2.8, 1.4, L.slice(1), { r: 0.5 });
  head(25.6, 9.4 + b);
  return PF.outline(p);
}

// Сохатый: a tall dark-brown elk on long pale legs, a hump over the shoulders, a long heavy muzzle with a beard-like bell
// under the throat and broad palmate antlers. 0–1 walking, 2 antlers lowered (a forefoot pawing, the eye red), 3–4 at the
// gallop (head low, legs stretched and gathered), 5 snorting (head up)
const ELK = ['#140c08', '#2c1c12', '#4a3020', '#6a4630', '#8a6244'];
const ELKLEG = ['#24201c', '#4e463e', '#7e7466', '#aaa192'];
const ELKPALM = ['#463d33', '#6a5e4a', '#9a8e74', '#c4b89a'];
function mkElk(f) {
  const p = PF.create(36, 32), dark = ELK.slice(0, 4), T = { bias: 0.35 }, N = { bias: 0.4, rim: false };
  const angry = f >= 2 && f <= 4;
  const leg = (x0, y0, x1, y1, ramp) => {   // a long leg, dark at the top, pale below, a small dark hoof
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    PF.capsule(p, x0, y0, mx, my, 1.3, 1.0, ELK.slice(0, 3));
    PF.capsule(p, mx, my, x1, y1, 1.0, 0.8, ramp, { rim: false });
    PF.box(p, Math.round(x1) - 1, Math.round(y1), 2.2, 1.2, ['#0e0a08', '#2a2420'], { r: 0.3 });
  };
  const palm = (x, y, s, ramp) => {   // a broad flat palm of antler swept back and up off the head, tines along its top
    PF.poly(p, [[x, y], [x - 1.5 * s, y - 3.5], [x - 6 * s, y - 5.5], [x - 9 * s, y - 4.6], [x - 8 * s, y - 2.6], [x - 3 * s, y - 1.2]], ramp, { rim: false });
    for (let i = 0; i < 5; i++) { const tx = x - (2 + i * 1.6) * s, ty = y - 4.2 - (i < 3 ? i * 0.5 : (4 - i) * 0.5); PF.line(p, tx, ty, tx - 0.4 * s, ty - 1.6, ramp[ramp.length - 1]); }
    PF.line(p, x + 0.5 * s, y - 0.6, x + 2.2 * s, y - 2.4, ramp[1]);   // the brow tine, forward
  };
  const head = (hx, hy, tilt) => {   // tilt: 0 level, 1 lowered (muzzle down, palms forward), -1 raised
    const mx = hx + 5.2 - tilt * 1.4, my = hy + 2 + tilt * 3.4;
    PF.capsule(p, hx, hy, mx, my, 2.5, 1.9, ELK.slice(1), { bias: 0.42 });   // the long heavy muzzle
    PF.ellipse(p, mx + 0.6, my + 0.5, 1.8, 1.5, ELK.slice(1), { bias: 0.48, rim: false });
    PF.px(p, Math.round(mx + 1.8), Math.round(my), INK);   // nostril
    PF.capsule(p, hx + 1, hy + 2.6, hx + 1.4 - tilt * 0.6, hy + 5.6 - tilt, 0.8, 0.6, dark);   // the bell under the throat
    PF.poly(p, [[hx - 1.2, hy - 1.4], [hx - 3.4, hy - 2.8], [hx - 0.6, hy - 2.4]], dark);   // ear
    const ey = Math.round(hy - 0.4 + tilt * 0.8);
    PF.px(p, Math.round(hx + 1.6), ey, angry ? '#ff4a3a' : '#e8d8b0');
    if (angry) PF.px(p, Math.round(hx + 2.4), ey, '#a02a18');
  };
  let b = 0, sw = 0, hx = 27, hy = 9, tilt = 0, by = 15;
  if (f <= 1) { sw = f ? 1.6 : -1.6; b = f; }
  if (f === 2) { tilt = 1; hy = 13; hx = 27.5; }
  if (f === 5) { tilt = -1; hy = 6.5; hx = 26.5; }
  if (f === 3 || f === 4) { tilt = 1; hy = 12.5; hx = 28.5; by = 14 + (f - 3); }
  const pa = (sgn) => [hx - 1 + tilt * 2.2, hy - 1.6 + tilt * 1.4 + b, tilt > 0 ? -0.8 * sgn : 1 * sgn];
  // the far palm and far legs
  { const [x, y, sc] = pa(0.85); palm(x + 1.2, y - 0.6, sc, ELKPALM.slice(0, 3)); }
  if (f === 3) { leg(10, by + 2, 4, by + 11, ELKLEG.slice(0, 3)); leg(22, by + 2, 29, by + 11, ELKLEG.slice(0, 3)); }
  else if (f === 4) { leg(10, by + 2, 13, by + 12, ELKLEG.slice(0, 3)); leg(22, by + 2, 19, by + 12, ELKLEG.slice(0, 3)); }
  else { leg(10.5, by + 3, 11 + sw, 28, ELKLEG.slice(0, 3)); leg(21.5, by + 3, 22 - sw, 28, ELKLEG.slice(0, 3)); }
  // the stubby tail, the long body, the hump over the shoulders, a paler belly, the thick neck
  PF.px(p, 4, by - 2 + b, ELK[2]); PF.px(p, 4, by - 1 + b, ELK[1]);
  PF.ellipse(p, 14, by + b, 10.5, 5, ELK, T);
  PF.ellipse(p, 20.5, by - 3 + b, 5.5, 4.2, ELK.slice(1), N);
  PF.ellipse(p, 14.5, by + 3.4 + b, 7, 1.3, ELK.slice(2), { rim: false, dither: 0.5 });
  PF.capsule(p, 22, by - 2.5 + b, hx - 1, hy + 1 + b, 3.4, 2.7, ELK.slice(1), N);
  PF.line(p, 18, by - 6.6 + b, 23, by - 6 + b, ELK[3]);   // a lighter mane along the hump
  head(hx, hy + b, tilt);
  { const [x, y, sc] = pa(1); palm(x, y, sc, ELKPALM.slice(1)); }   // the near palm
  // near legs
  if (f === 2) { leg(9.5, by + 3, 9, 28, ELKLEG.slice(1)); leg(21, by + 3, 24.5, 25.5, ELKLEG.slice(1)); }   // a forefoot pawing the earth
  else if (f === 3) { leg(9.5, by + 3, 2.5, by + 10, ELKLEG.slice(1)); leg(21, by + 3, 30.5, by + 9, ELKLEG.slice(1)); }
  else if (f === 4) { leg(9.5, by + 3, 14.5, by + 11.5, ELKLEG.slice(1)); leg(21, by + 3, 17.5, by + 11.5, ELKLEG.slice(1)); }
  else { leg(9.5, by + 3, 9 - sw, 28, ELKLEG.slice(1)); leg(21, by + 3, 21 + sw, 28, ELKLEG.slice(1)); }
  return PF.outline(p);
}

// Снежный йети: a hunched shaggy giant in pale fur with a hump of a back, a slate face with icy eyes and tusks
// under a heavy brow, long arms with big slate fists. `heave`: both arms up, the snowball (drawn by the renderer) on its palms.
const YETI = ['#262e4e', '#4a5680', '#8090ba', '#c2cee6', '#eef4ff'];
const YSKIN = ['#16142a', '#2a2848', '#454270', '#6a6698'];
function mkYeti(f, heave) {
  const p = PF.create(30, 32);
  const ph = f / 4 * Math.PI * 2, sw = heave ? 0 : Math.sin(ph) * 1.5, b = heave ? (f % 2) : (f % 2 ? 1 : 0);
  const dark = YETI.slice(0, 4), T = { bias: 0.22, contrast: 0.85, rimColor: YETI[1], dither: 0.45 };
  const shag = (x, y, w, ramp, o = {}) => {   // a ragged fringe of fur hanging from a line
    for (let i = 0; i < w; i += 2) PF.poly(p, [[x + i - 1.2, y], [x + i + 1.2, y], [x + i + (o.lean || 0), y + 2.4 + (i % 4 ? 0.8 : 0)]], ramp, { rim: false, ...o });
  };
  const fist = (x, y, r) => {
    PF.ellipse(p, x, y, r, r * 0.85, YSKIN, { bias: 0.35 });
    PF.px(p, Math.round(x + r * 0.7), Math.round(y + r * 0.6), R.bone[3]); PF.px(p, Math.round(x - 0.2), Math.round(y + r * 0.8), R.bone[2]);   // claws
  };
  // the far arm: knuckles near the ground, or up over the head
  if (heave) { PF.capsule(p, 11, 13 + b, 12, 3.5 + b, 2.6, 2.2, dark, T); fist(12.2, 2.4 + b, 2.2); }
  else { PF.capsule(p, 10.5, 13 + b, 8 - sw, 21 + b, 2.6, 2.3, dark, T); shag(6.5 - sw, 19 + b, 4, dark, { lean: -0.4 }); fist(8 - sw, 23.6 + b, 2.4); }
  // short legs, broad slate feet
  PF.capsule(p, 12.5, 23, 12 - sw, 28.6, 2.8, 2.6, dark, T);
  PF.ellipse(p, 12.6 - sw, 30, 3.4, 1.5, YSKIN.slice(0, 3));
  PF.capsule(p, 17.5, 23, 18 + sw, 28.6, 2.9, 2.7, YETI, T);
  PF.ellipse(p, 19 + sw, 30, 3.6, 1.5, YSKIN);
  // the body: a heap of fur with a hump over the shoulders, ragged along the bottom
  PF.ellipse(p, 15, 18 + b, 8.6, 7.4, YETI, T);
  PF.ellipse(p, 13.5, 12 + b, 6.4, 4.8, YETI, { ...T, bias: 0.3 });
  shag(7.5, 23.6 + b, 15, dark, { lean: -0.3 });
  for (const [x, y, l] of [[9, 15, 2], [12, 18, 3], [10, 20, 2], [15, 21, 2], [17, 17, 2], [14, 14, 2]]) PF.line(p, x, y + b, x - 0.6, y + l + b, YETI[1]);   // strands
  PF.px(p, 11, 10 + b, YETI[4]); PF.px(p, 14, 9 + b, YETI[4]); PF.px(p, 9, 12 + b, YETI[4]);
  // the near arm, drawn behind the head when raised
  if (heave) { PF.capsule(p, 17.5, 14 + b, 17.6, 3.5 + b, 2.8, 2.4, YETI, T); fist(17.6, 2.4 + b, 2.4); }
  // the head, low and thrust forward: a shaggy crown, a slate face, a heavy brow
  PF.ellipse(p, 21.5, 12 + b, 5, 4.8, YETI, T);
  PF.ellipse(p, 23.6, 13.6 + b, 3.4, 3, YSKIN, { bias: 0.35 });
  PF.poly(p, [[18.5, 9 + b], [20, 5.6 + b], [21.4, 8 + b], [23, 5.4 + b], [24, 8.4 + b], [26, 7.6 + b], [26.6, 11 + b], [19, 11 + b]], YETI.slice(1), { rim: false, vShade: 0.3 });   // the crown of fur
  shag(20.6, 10.6 + b, 6, YETI.slice(2), { lean: 0.5 });
  PF.px(p, 23, 12 + b, R.ice[3]); PF.px(p, 24, 12 + b, R.ice[4]); PF.px(p, 26, 12 + b, R.ice[2]);   // icy eyes under the brow
  PF.line(p, 22.4, 15 + b, 26, 15 + b, YSKIN[0]);   // the maw
  PF.px(p, 22, 14 + b, R.bone[4]); PF.px(p, 22, 13 + b, R.bone[3]); PF.px(p, 26, 14 + b, R.bone[3]); PF.px(p, 24, 16 + b, R.bone[2]);   // tusks
  // the near arm swinging, with a big fist
  if (!heave) {
    PF.capsule(p, 18.5, 15.5 + b, 21.6 + sw, 21.5 + b, 2.9, 2.5, YETI, T);
    shag(19 + sw, 19.6 + b, 5, YETI.slice(1), { lean: -0.3 });
    fist(22.4 + sw, 24 + b, 2.7);
  }
  return PF.outline(p, { ink: '#141a38', amount: 0.85 });
}

// Ледяной щитоносец: a warrior frozen into the pass, in a dark rimed coat with a white fur collar, a pale icy face with
// glowing eyes, frost-white hair and an icicle beard, holding a tall slab of clear ice before him.
// look 0: the whole slab; 1: cracked, a corner gone; 2: the slab burst, an ice-crusted fist out in front, a longer stride
const FROZE = ['#121a30', '#222d4c', '#37476e', '#566a96', '#8698c0'];
const FFACE = ['#2a3860', '#5670a0', '#94b2d8', '#d2e6fa'];
const SLAB = ['#1c4f80', '#3584bd', '#74c2ea', '#bfeeff', '#ffffff'];
function mkShieldman(f, look) {
  const p = PF.create(26, 30);
  const bare = look === 2, ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * (bare ? 2.2 : 1.2), b = f % 2 ? -1 : 0, lean = bare ? 1 : 0;
  const T = { bias: 0.3, contrast: 0.85 };
  // the far arm hangs behind, a fist rimed white
  PF.capsule(p, 7.5 + lean, 12 + b, 6 - sw * 0.6, 18.5 + b, 1.7, 1.5, FROZE.slice(0, 4), T);
  PF.ellipse(p, 6 - sw * 0.6, 19.6 + b, 1.6, 1.4, FFACE.slice(0, 3));
  // legs in padded trousers, fur boots
  for (const [hx, s2, tone] of [[10, -1, FROZE.slice(0, 4)], [13.5, 1, FROZE]]) {
    const fx = hx + s2 * sw;
    PF.capsule(p, hx + lean * 0.5, 19.5 + b, fx, 26, 1.9, 1.7, tone, T);
    PF.ellipse(p, fx + 0.6, 27.4, 2.6, 1.5, R.wolf.slice(s2 < 0 ? 0 : 1, s2 < 0 ? 4 : 5), { bias: 0.4 });
    PF.line(p, fx - 1.5, 26.4, fx + 2.4, 26.4, R.snow[s2 < 0 ? 1 : 2]);   // the fur turn-down of the boot
  }
  // the coat: long, flaring at the hem, a belt
  PF.poly(p, [[7 + lean, 10 + b], [16 + lean, 10 + b], [17 + lean, 21.5 + b], [5.5 + lean, 21.5 + b]], FROZE, { vShade: 0.25 });
  PF.line(p, 6.5 + lean, 17 + b, 16.5 + lean, 17 + b, R.leather[1]); PF.px(p, 13 + lean, 17 + b, R.steel[2]);
  for (const [x, y] of [[8, 14], [14, 12], [10, 20], [15, 19]]) PF.px(p, x + lean, y + b, FROZE[4]);   // rime on the cloth
  PF.line(p, 11.5 + lean, 11 + b, 11.5 + lean, 16 + b, FROZE[1]);
  // the fur collar
  PF.ellipse(p, 11.5 + lean, 10.2 + b, 5.4, 2.2, R.snow, { bias: 0.5 });
  // the head: pale icy face, hair streaming back frost-white, an icicle beard, glowing eyes
  const hx = 12 + lean, hy = 6 + b;
  PF.ellipse(p, hx, hy, 3.6, 3.8, FFACE, { bias: 0.5 });
  PF.poly(p, [[hx - 3.9, hy - 0.4], [hx - 3, hy - 4.4], [hx + 1.6, hy - 4.6], [hx + 3.4, hy - 3], [hx + 0.6, hy - 2.6], [hx - 1.6, hy - 2], [hx - 2.2, hy + 1.6], [hx - 5.6, hy + 2.8], [hx - 4.8, hy + 0.8]], R.snow, { rim: false, vShade: 0.3 });   // hair, streaming back
  for (const [x, l] of [[0, 3], [1.4, 4.4], [2.8, 2.6]]) PF.poly(p, [[hx - 0.6 + x, hy + 2.2], [hx + 0.9 + x, hy + 2.2], [hx + 0.2 + x, hy + 2.2 + l]], R.ice.slice(1), { rim: false });   // the icicle beard
  for (const ex of [Math.round(hx + 0.6), Math.round(hx + 2.8)]) {   // eyes glowing under a frowning brow
    PF.px(p, ex - 1, Math.round(hy - 1), FFACE[0]); PF.px(p, ex, Math.round(hy - 1), FFACE[0]);
    PF.px(p, ex, Math.round(hy), '#ffffff'); PF.px(p, ex - 1, Math.round(hy), '#6ae6ff');
  }
  if (bare) {
    // no slab left: the near arm thrust forward, the fist crusted in ice with shards still stuck to it
    PF.capsule(p, 14 + lean, 12 + b, 19.5 + sw * 0.5, 15 + b, 2, 1.7, FROZE, T);
    PF.ellipse(p, 21 + sw * 0.5, 15.3 + b, 2.4, 2.2, SLAB.slice(1), { bias: 0.4 });
    PF.poly(p, [[20 + sw * 0.5, 13.6 + b], [21.4 + sw * 0.5, 10.4 + b], [22.4 + sw * 0.5, 13.8 + b]], SLAB, { rim: false });
    PF.poly(p, [[22.4 + sw * 0.5, 15 + b], [25 + sw * 0.5, 14 + b], [23 + sw * 0.5, 16.8 + b]], SLAB, { rim: false });
    PF.px(p, Math.round(20.4 + sw * 0.5), Math.round(14.6 + b), SLAB[4]);
    return PF.outline(p, { ink: '#141a38', amount: 0.8 });
  }
  // the slab: a tall jagged sheet of clear ice before him, his gripping hand dim through it
  const cr = look === 1;
  const top = cr ? [[16, 7], [18.5, 4.6], [20.6, 6.4], [21.8, 9.2], [24, 8.6], [25, 10.5]] : [[16, 7], [18.5, 4.6], [21, 6.2], [23.4, 3.6], [25, 7]];
  PF.poly(p, [...top.map(([x, y]) => [x, y + b]), [25, 24.6 + b], [23.2, 27.4], [18, 27.6], [16, 25.4 + b]], SLAB, { flat: 0.3, rim: false, dither: 0 });
  PF.poly(p, [[17.2, 8.6 + b], [18.8, 6.6 + b], [20.8, 8 + b], [23.6, cr ? 11.4 + b : 6.4 + b], [23.8, 23.8 + b], [22.4, 26], [18.4, 26.2], [17.2, 24.2 + b]], SLAB.slice(1, 4), { contrast: 0.5, bias: 0.55, dither: 0.12, rim: false });
  for (const [y, c] of [[14, FFACE[1]], [15, FFACE[0]], [16, FFACE[1]]]) PF.px(p, 17, y + b, c);   // the fingers round its edge
  PF.line(p, 18, 13 + b, 20.4, 9 + b, SLAB[4]); PF.line(p, 18.6, 22 + b, 23, 14.4 + b, SLAB[3]); PF.line(p, 19.6, 22.4 + b, 23.2, 16.4 + b, SLAB[4]);   // glints
  PF.px(p, 21, 18 + b, SLAB[1]); PF.px(p, 19, 17 + b, SLAB[1]); PF.px(p, 22, 21 + b, SLAB[1]);   // bubbles frozen in
  if (cr) {   // the slab cracked through, a corner knocked off
    const k = [[21.8, 9.2], [20.6, 12], [21.6, 14.4], [19.2, 18], [20.2, 21.4], [18.6, 25]];
    for (let i = 1; i < k.length; i++) PF.line(p, k[i - 1][0], k[i - 1][1] + b, k[i][0], k[i][1] + b, '#0f2c4c');
    PF.line(p, 21.6, 14.4 + b, 24.4, 16.4 + b, '#0f2c4c'); PF.line(p, 19.2, 18 + b, 17.2, 19.4 + b, '#0f2c4c');
    for (const [x, y] of [[21.4, 11.5], [22.4, 14.2], [20, 18], [21, 21]]) PF.px(p, Math.round(x), Math.round(y + b), SLAB[4]);   // a bright lip along the crack
  }
  return PF.outline(p, { ink: '#141a38', amount: 0.8 });
}

// ---------- Павшая застава (ruins) ----------
const RAT = ['#1c1618', '#3a2f30', '#5c4c48', '#857066', '#ad968a'];
const RUST = ['#22130e', '#45281b', '#6c4029', '#93613d', '#bb8858'];
const IRON = ['#1e2236', '#3a4260', '#5e6a8c', '#8c98b8', '#b4bed6'];
const SANDST = ['#2a2628', '#4a4444', '#6e6662', '#968c84', '#c2b8ac'];
const HOODG = ['#101c1a', '#1e322c', '#2e4a3e', '#456650', '#6a8a66'];
// Крыса: low and quick, a long bare tail curling behind
function mkRat(f) {
  const p = PF.create(19, 11);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.4, b = f % 2 ? 0.5 : 0;
  PF.line(p, 4, 7.5 + b, 1.5, 6 - Math.sin(ph) * 1.2, R.snout[1]); PF.line(p, 1.5, 6 - Math.sin(ph) * 1.2, 0, 3.5, R.snout[1]);
  PF.capsule(p, 6.5, 8, 6.5 + sw, 10, 0.7, 0.6, RAT.slice(0, 3));
  PF.capsule(p, 11.5, 8, 11.5 - sw, 10, 0.7, 0.6, RAT.slice(0, 3));
  PF.ellipse(p, 8.6, 6.6 + b, 4.8, 2.9, RAT, { bias: 0.3 });
  PF.ellipse(p, 13.4, 6 + b, 2.7, 2.1, RAT, { bias: 0.35 });
  PF.poly(p, [[14.8, 4.9 + b], [18, 6.6 + b], [14.8, 7.7 + b]], RAT);
  PF.px(p, 17, 6 + b, R.snout[2]); PF.px(p, 16, 7 + b, RAT[4]);
  PF.ellipse(p, 12.2, 3.6 + b, 1.3, 1.4, R.snout);
  PF.px(p, 14, 5 + b, R.red[3]);
  PF.capsule(p, 5.5, 8.5, 5 - sw, 10, 0.8, 0.6, RAT);
  PF.capsule(p, 12.5, 8.5, 13 + sw, 10, 0.8, 0.6, RAT);
  return PF.outline(p);
}
// Слепыш: a fat, nearly hairless digger, pale pink-grey, no eyes at all (a shut fold), huge round ears and great
// spade claws in front. 0–1 on the move, 2 reared up listening with its ears spread, 3–4 snout to the ground sniffing
const MOLE = ['#2a1c1e', '#5c4043', '#8f6b68', '#c29b92', '#e7c8b9'];
const MOLE_EAR = ['#5c3036', '#a65a62', '#d98c8e', '#f4b8b4'];
function mkMole(f) {
  const p = PF.create(20, 15);
  if (f === 2) {   // reared up on its haunches, head high, ears wide, claws held up before it
    PF.capsule(p, 7, 13, 6, 14.5, 1, 0.8, MOLE.slice(0, 4)); PF.capsule(p, 11, 13, 12, 14.5, 1, 0.8, MOLE.slice(0, 4));
    PF.ellipse(p, 9, 10, 4.6, 3.8, MOLE, { bias: 0.3 });
    PF.ellipse(p, 10.5, 5.6, 3.6, 3.2, MOLE, { bias: 0.35 });
    PF.ellipse(p, 6.2, 3.2, 2.4, 2.6, MOLE_EAR, { bias: 0.25 }); PF.ellipse(p, 14.6, 3, 2.4, 2.6, MOLE_EAR, { bias: 0.25 });
    PF.ellipse(p, 6.4, 3.4, 1, 1.3, ['#5c3036', '#7a3c44']); PF.ellipse(p, 14.4, 3.2, 1, 1.3, ['#5c3036', '#7a3c44']);
    PF.poly(p, [[12.6, 5], [16.2, 6.4], [12.6, 7.6]], MOLE); PF.px(p, 16, 6, MOLE_EAR[2]);
    PF.line(p, 11, 4.4, 12.4, 4.6, MOLE[1]);   // the shut fold where an eye would be
    PF.line(p, 15.4, 6.6, 18, 5.4, MOLE[4]); PF.line(p, 15.4, 7, 18, 8, MOLE[4]);   // whiskers
    for (const x of [11.5, 13]) { PF.capsule(p, x - 1.5, 9.5, x, 7.4, 0.9, 0.7, MOLE.slice(0, 4)); PF.px(p, x, 6.4, R.bone[3]); PF.px(p, x + 1, 6.6, R.bone[2]); }
    return PF.outline(p);
  }
  const sniff = f >= 3, ph = f / 2 * Math.PI * 2, sw = sniff ? 0 : Math.sin(ph) * 1.6, b = f % 2 ? 0.5 : 0;
  const hy = sniff ? 10.2 : 8.2, hx = sniff ? 13.4 : 13;
  PF.capsule(p, 1.5, 11.5 + b, 3.6, 10.6 + b, 0.6, 0.5, MOLE.slice(1, 4));   // a stub of a tail
  PF.capsule(p, 5.5, 11.5, 5.5 - sw, 14, 0.9, 0.7, MOLE.slice(0, 3));   // far legs
  PF.capsule(p, 12.5, 11.5, 13.5 + sw, 14, 0.9, 0.7, MOLE.slice(0, 3));
  PF.ellipse(p, 8, 10 + b, 5.6, 3.6, MOLE, { bias: 0.3 });   // the fat body
  PF.ellipse(p, hx, hy + b, 3.4, 2.9, MOLE, { bias: 0.35 });   // the head
  PF.ellipse(p, hx - 1.6, hy - 3.2 + b, 2.2, 2.4, MOLE_EAR, { bias: 0.25 });   // the great round ear
  PF.ellipse(p, hx - 1.4, hy - 3 + b, 0.9, 1.2, ['#5c3036', '#7a3c44']);
  const nose = sniff ? (f === 4 ? 4.8 : 4.2) : 3.8;
  PF.poly(p, [[hx + 1.6, hy - 1.2 + b], [hx + nose + 1.4, hy + 0.4 + b + (sniff ? 1 : 0)], [hx + 1.6, hy + 1.6 + b]], MOLE);
  PF.px(p, Math.round(hx + nose + 1), Math.round(hy + 0.4 + b + (sniff ? 1 : 0)), MOLE_EAR[2]);   // the pink tip of the snout
  PF.line(p, hx, hy - 1 + b, hx + 1.4, hy - 0.8 + b, MOLE[1]);   // the shut fold where an eye would be
  if (!sniff) { PF.line(p, hx + 3, hy + 0.4 + b, hx + 5.4, hy - 1 + b, MOLE[4]); PF.line(p, hx + 3, hy + 1 + b, hx + 5.4, hy + 2 + b, MOLE[4]); }
  // near legs, the front one a great spade of claws reaching out
  PF.capsule(p, 6.5, 12, 6.5 + sw, 14, 1, 0.8, MOLE.slice(0, 4));
  const cx = sniff ? 13 : 11.5 - sw * 0.6, cy = sniff ? 13.6 : 13.6;
  PF.capsule(p, 10.5, 11.5, cx, cy, 1.1, 1, MOLE.slice(0, 4));
  for (let i = 0; i < 3; i++) PF.px(p, Math.round(cx + 1 + i * 0.7), Math.round(cy - 0.6 + i * 0.5), R.bone[2 + (i % 2)]);
  return PF.outline(p);
}
// Мёртвый стрелок: a skeleton in a rotten green hood with a bow held out in front
// Пепельный червь: a thick ringed body reared up out of the ash, molten seams between the rings, a round maw
// full of teeth glowing from inside; it sways frame to frame
const WORM = ['#16100e', '#2c211c', '#4a3a30', '#6e5a48', '#9a8068'];
function mkWorm(f) {
  const p = PF.create(22, 30);
  const sw = [0, 1, 0, -1][f % 4];
  // ash heaped round the base
  PF.ellipse(p, 11, 27.5, 8.5, 2.4, R.ash);
  // the body: rings from the ground up, each a little narrower and leaning with the sway
  const rings = [[11, 24, 5.4], [11.3, 20.4, 5.1], [11.6, 16.8, 4.8], [12, 13.3, 4.5]];
  rings.forEach(([x, y, r], i) => PF.ellipse(p, x + sw * i * 0.35, y, r, 2.6, WORM, { bias: 0.2 }));
  rings.slice(0, 3).forEach(([x, y, r], i) => {   // molten seams between the rings
    const cx = x + sw * i * 0.35, cy = y - 1.8;
    PF.line(p, cx - r + 1.5, cy, cx + r - 1.5, cy, R.lava[2]);
    PF.px(p, cx - 1, cy, R.lava[3]); PF.px(p, cx + 2, cy, R.lava[4]);
  });
  // the head, tipped toward the hero, with the maw open
  const hx = 12.6 + sw * 1.4, hy = 8;
  PF.ellipse(p, hx, hy, 5.2, 4.6, WORM, { bias: 0.3 });
  PF.ellipse(p, hx + 1.4, hy + 0.4, 3, 2.6, R.lava.slice(0, 4));
  PF.ellipse(p, hx + 1.6, hy + 0.6, 1.5, 1.2, ['#fff1a0', '#fff6d0']);
  for (const [tx, ty] of [[-1.2, -2.2], [1.2, -2.6], [3.4, -1.6], [4, 1], [2.6, 2.8], [0, 2.8], [-1.6, 1.4]]) PF.px(p, hx + 1.4 + tx, hy + 0.4 + ty, R.bone[3]);
  // embers caught on its back
  PF.px(p, hx - 3, hy - 3, R.lava[3]); PF.px(p, 8 + sw, 18, R.lava[2]);
  return PF.outline(p);
}

// Костяной жрец: a long ragged robe, a skull in the hood with green sparks for eyes, one bony hand raised,
// a crooked staff topped with a little skull and a green flame
const GRAVE = ['#120c18', '#241a2e', '#3a2c46', '#56446a', '#7a6890'];
const NECRO_FIRE = ['#1f7a34', '#3dbb4c', '#8af06c', '#d8ffc0'];
function mkNecro(f) {
  const p = PF.create(24, 30);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 0.8, b = f % 2 ? 1 : 0;
  // the back arm, held up with its fingers spread
  PF.capsule(p, 7.5, 12 + b, 4, 9 + b, 1.3, 1, GRAVE.slice(0, 4));
  PF.line(p, 3, 8 + b, 2, 5.5 + b, R.bone[2]); PF.line(p, 3.6, 8 + b, 3.6, 5 + b, R.bone[3]); PF.line(p, 4.2, 8.4 + b, 5.2, 6.2 + b, R.bone[2]);
  // the robe down to the ground, ragged at the hem and swaying
  PF.poly(p, [[7, 10 + b], [14.5, 10 + b], [17 + sw, 27.5], [15.2, 26.3], [13.6, 28.6], [11.6, 26.6], [9.6, 28.6], [7.6, 26.4], [4.6 + sw, 27.6]], GRAVE, { vShade: -0.4 });
  PF.line(p, 10.8, 12 + b, 10.8 + sw * 0.5, 26, GRAVE[1]);
  PF.line(p, 7.5, 18 + b, 14, 18 + b, GRAVE[0]);
  for (let x = 8; x <= 13; x++) PF.px(p, x, 12 + b + (x === 10 || x === 11 ? 1 : 0), x % 2 ? R.bone[3] : R.bone[1]);   // a string of finger bones
  // the hood, peaked, with a skull deep inside it
  PF.ellipse(p, 11, 6.8 + b, 5.3, 5.4, GRAVE, { bias: 0.3 });
  PF.poly(p, [[7.5, 3 + b], [10, 0.2 + b], [13.5, 2.5 + b]], GRAVE);
  PF.ellipse(p, 12.2, 7.6 + b, 3, 3, R.bone.slice(0, 4));
  PF.box(p, 11.2, 9.4 + b, 3.6, 1.8, R.bone.slice(0, 4), { r: 0.7 });
  PF.px(p, 11, 7 + b, R.void[0]); PF.px(p, 14, 7 + b, R.void[0]);
  PF.px(p, 11, 7 + b, '#b6ff8a'); PF.px(p, 14, 7 + b, NECRO_FIRE[1]);
  // the front arm and the crooked staff
  PF.capsule(p, 13, 13 + b, 17, 15 + b, 1.3, 1, GRAVE);
  PF.line(p, 18.6, 28.5, 18.6, 11, R.wood[2]); PF.line(p, 18.6, 11, 19.6, 8, R.wood[3]);
  PF.ellipse(p, 18.3, 15.2 + b, 1.3, 1.3, R.bone.slice(0, 4));
  PF.ellipse(p, 19.8, 6.2, 2.3, 2.1, R.bone.slice(0, 4));
  PF.px(p, 19, 6, R.void[0]); PF.px(p, 21, 6, R.void[0]); PF.px(p, 20, 7.6, R.bone[0]);
  // the flame on the skull flickers frame to frame
  const tip = [[20, 0.6], [20.8, 1.2], [19.4, 0.8], [20.4, 0.2]][f % 4];
  PF.ellipse(p, 20, 3.2, 1.6, 1.6, NECRO_FIRE);
  PF.line(p, 20, 3, tip[0], tip[1], NECRO_FIRE[2]);
  PF.px(p, 20, 3, NECRO_FIRE[3]);
  return PF.outline(p);
}

function mkArcher(f) {
  const p = PF.create(22, 29);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.6, b = f % 2 ? -1 : 0;
  for (const [hx, s2, tone] of [[8.2, -1, R.bone.slice(0, 4)], [10.8, 1, R.bone]]) {   // legs
    const kx = hx + s2 * sw * 0.5, fx = hx + s2 * sw;
    PF.capsule(p, hx, 20 + b, kx, 23.5, 0.8, 0.8, tone);
    PF.capsule(p, kx, 23.5, fx, 26.5, 0.7, 0.7, tone);
    PF.ellipse(p, fx + 0.8, 27.3, 1.6, 0.9, tone);
  }
  // the hooded cloak, ragged at the hem
  PF.poly(p, [[5, 9 + b], [13.5, 9 + b], [14.5, 21 + b], [12.5, 19.5 + b], [11, 22 + b], [9, 20 + b], [7, 22 + b], [5.5, 20 + b], [4, 21 + b]], HOODG);
  PF.line(p, 9.5, 10 + b, 9.5, 19 + b, HOODG[1]);
  PF.ellipse(p, 9.8, 5.8 + b, 5, 5, HOODG, { bias: 0.35 });
  // the skull in the shadow of the hood
  PF.ellipse(p, 10.8, 6.6 + b, 3.2, 3.1, R.bone.slice(0, 4));
  PF.box(p, 9.6, 8.4 + b, 4.2, 2, R.bone.slice(0, 4), { r: 0.8 });
  PF.px(p, 11, 6 + b, R.void[0]); PF.px(p, 13, 6 + b, R.void[0]); PF.px(p, 13, 6 + b, R.red[3]); PF.px(p, 11, 6 + b, R.red[2]);
  // arm out front holding the bow; a quiver over the shoulder
  PF.line(p, 4.5, 8 + b, 3, 14 + b, R.leather[2]); PF.px(p, 4, 7 + b, R.red[3]); PF.px(p, 5, 7 + b, R.steel[3]);
  PF.capsule(p, 12, 12 + b, 16, 13 + b, 0.8, 0.7, R.bone);
  PF.line(p, 17, 5 + b, 18.5, 9 + b, R.wood[3]); PF.line(p, 18.5, 9 + b, 18.5, 17 + b, R.wood[3]); PF.line(p, 18.5, 17 + b, 17, 21 + b, R.wood[3]);
  PF.line(p, 17, 5 + b, 17, 21 + b, R.bone[3]);
  PF.px(p, 18, 13 + b, R.leather[1]);
  return PF.outline(p);
}
// Мёртвый дозорный: a skeleton in a kettle hat and the faded tabard of the outpost's watch, a lantern held out on a
// short pole ahead of him and a horn at his hip. `horn`: he stands, lantern lowered, and blows it
const TABARD = ['#141826', '#262e48', '#3c4a6c', '#5a6c90', '#8296b8'];
const HORN = ['#3a2a14', '#7a5c2a', '#b89452', '#e0c88a', '#fff2c8'];
function mkSentry(f, horn) {
  const p = PF.create(24, 29);
  const ph = f / 4 * Math.PI * 2, sw = horn ? 0 : Math.sin(ph) * 1.5, b = horn ? (f % 2 ? -1 : 0) : f % 2 ? -1 : 0;
  for (const [hx, s2, tone] of [[8.4, -1, R.bone.slice(0, 4)], [11, 1, R.bone]]) {   // legs
    const kx = hx + s2 * sw * 0.5, fx = hx + s2 * sw;
    PF.capsule(p, hx, 20 + b, kx, 23.5, 0.8, 0.8, tone);
    PF.capsule(p, kx, 23.5, fx, 26.5, 0.7, 0.7, tone);
    PF.ellipse(p, fx + 0.8, 27.3, 1.7, 1, R.leather);
  }
  // the horn on its strap at the back hip (raised to the mouth when he blows it)
  if (!horn) { PF.line(p, 6, 12 + b, 5, 18 + b, R.leather[1]); PF.capsule(p, 3.4, 17.6 + b, 6.4, 19.6 + b, 0.7, 1.2, HORN); }
  // ribs under the tabard, its hem torn; a rusted belt
  PF.box(p, 7, 10.5 + b, 6.5, 9, R.bone.slice(0, 4), { r: 1.5 });
  PF.poly(p, [[6.8, 10 + b], [13.8, 10 + b], [14.2, 21.5 + b], [12.6, 20 + b], [11, 22 + b], [9.2, 20.2 + b], [7.4, 21.8 + b], [6.4, 20.4 + b]], TABARD, { vShade: 0.4, bias: 0.4 });
  PF.line(p, 10.3, 10.5 + b, 10.3, 20 + b, TABARD[4]);   // the watch's pale stripe
  PF.line(p, 6.8, 15.5 + b, 14, 15.5 + b, RUST[2]); PF.px(p, 10, 15.5 + b, RUST[4]);
  // the skull under a broad iron kettle hat
  PF.ellipse(p, 10.8, 7.4 + b, 3.4, 3.2, R.bone.slice(0, 4));
  PF.box(p, 9.6, 9.2 + b, 4.4, 2, R.bone.slice(0, 4), { r: 0.8 });
  PF.px(p, 11.2, 7 + b, R.void[0]); PF.px(p, 13.2, 7 + b, R.void[0]); PF.px(p, 13.2, 7 + b, '#ffd27a');
  PF.ellipse(p, 10.6, 4.6 + b, 3.6, 2.8, IRON, { bias: 0.4, clip: (x, y) => y < 5.4 + b });
  PF.line(p, 5, 5.4 + b, 16.4, 5.4 + b, IRON[1]); PF.line(p, 5.6, 5 + b, 16, 5 + b, IRON[3]);
  if (horn) {   // the lantern hangs low at his side; the horn goes up to the jaw, its bell lifted
    PF.capsule(p, 12.5, 11.5 + b, 15, 17 + b, 0.8, 0.7, R.bone);
    PF.line(p, 15.4, 17 + b, 15.4, 19.5 + b, R.steel[1]);
    PF.box(p, 14, 19.5 + b, 3, 3.4, IRON.slice(0, 4), { r: 0.5 }); PF.px(p, 15, 20.8 + b, '#ffd27a'); PF.px(p, 15.6, 21.4 + b, '#fff3b8');
    PF.capsule(p, 9, 12 + b, 12.6, 9.6 + b, 0.8, 0.7, R.bone);
    PF.capsule(p, 13.4, 9.6 + b, 19, 5.2 + b, 0.7, 1.6, HORN);
    PF.ellipse(p, 19.8, 4.4 + b, 1.6, 2, HORN); PF.px(p, 20.4, 3.6 + b, HORN[4]);
    for (const [x, y] of [[22, 2], [22.6, 4.4], [21.8, 6.6]]) PF.px(p, x, y + b + (f % 2 ? 0 : -0.6), '#fff2c8');   // the blast
  } else {   // the near arm out ahead, the lantern swinging on its short pole
    PF.capsule(p, 12.5, 11.5 + b, 16, 13 + b, 0.8, 0.7, R.bone);
    PF.line(p, 15.6, 13 + b, 20.4, 10.6 + b, R.wood[2]);
    const sway = Math.round(Math.sin(ph) * 0.6);
    PF.line(p, 20.4, 10.6 + b, 20.4 + sway, 12.2 + b, R.steel[1]);
    PF.box(p, 19 + sway, 12.2 + b, 3.2, 3.8, IRON.slice(0, 4), { r: 0.5 });
    PF.px(p, 20 + sway, 13.4 + b, '#ffd27a'); PF.px(p, 20.6 + sway, 14 + b, '#fff3b8'); PF.px(p, 20 + sway, 14.4 + b, '#ffb44a');
    PF.ellipse(p, 16.2, 13.2 + b, 1.1, 1, R.bone);
  }
  return PF.outline(p);
}
// Каменная тура: a rook off a giant's chessboard, old ivory-coloured marble: a ringed foot on a green felt pad, a waisted
// body with moss in the joints, a collar, a crown of merlons with the dark well of the tower in it, and two arrow slits for
// eyes. 0 calm, the slits barely smouldering; 1 taking aim, they blaze; 2 sliding, she leans back; 3 stuck askew, cracked, the slits dark
const ROOKST = ['#2b2430', '#5c5058', '#8f8078', '#c2b498', '#ece2c4'];
function mkCastle(f) {
  const w = 38, h = 37, p = PF.create(w, h), c = 19, T = ROOKST;
  const row = (y, r, sq, ramp, o) => { PF.box(p, c - r, y, r * 2, sq, ramp, { r: Math.min(1.6, sq / 2), contrast: 0.9, bias: 0.4, ...o }); };
  // the body first, lathe-turned: wide at the foot, narrow at the waist, flaring under the collar
  for (let y = 12; y < 29; y++) {
    const u = (y - 12) / 16, r = 6.4 + 2.7 * u * u + 0.9 * Math.max(0, 1 - u * 4);
    for (let x = Math.floor(c - r); x < c + r; x++) {
      const n = (x + 0.5 - c) / r; if (n < -1 || n > 1) continue;
      let t = 0.62 - n * 0.55 - n * n * 0.25; if (n < -0.72) t -= 0.22;   // lit from the left, its own shadow on the right
      const j = (y - 12) % 5 === 4 || (x + (Math.floor((y - 12) / 5) % 2 ? 3 : 0)) % 6 === 0 && Math.abs(n) < 0.95;   // courses of stone
      PF.px(p, x, y, T[Math.max(0, Math.min(4, Math.round(t * 4 + ((x + y) % 2 ? 0.2 : -0.2)) - (j ? 1 : 0)))]);
    }
  }
  // the foot: two rings and the felt pad
  row(27.4, 10.4, 3, T); row(30, 12, 4, T);
  for (let x = c - 11; x < c + 11; x++) PF.px(p, x, 34, x % 5 === 0 ? '#1d4a34' : '#2e6a48');
  // the collar and the crown, the well of the tower dark inside it, the far merlons in its shade
  row(10.4, 8.4, 2.6, T);
  PF.box(p, c - 9.4, 4.4, 18.8, 6.4, T, { r: 1.4, contrast: 0.9, bias: 0.38 });
  PF.ellipse(p, c, 4.6, 8.6, 2.6, [T[0], T[0], T[1]], { flat: 0.1, rim: false });
  for (const x of [-5.4, 0.2]) PF.box(p, c + x, 1.2, 3.6, 3, T.slice(0, 4), { r: 0.4, flat: 0.3, rim: false });
  for (const [x, b] of [[-9.6, 0.5], [-2.7, 0.62], [4.4, 0.3]]) { PF.box(p, c + x, 2, 5.4, 4.8, T, { r: 0.6, contrast: 0.6, bias: b, rim: false }); PF.line(p, c + x + 0.6, 2, c + x + 4.2, 2, T[4]); }
  PF.line(p, c - 8, 7.6, c + 7, 7.6, T[2]);
  // the slits
  const eye = [['#5a2410', '#a8481c'], ['#ffb03a', '#fff0b0'], ['#ff9a2a', '#ffe08a'], ['#1a1218', '#1a1218']][f];
  for (const x of [-3.6, 2.6]) { for (let y = 14; y < 20; y++) PF.px(p, c + x, y, T[0]); for (let y = 14; y < 20; y++) PF.px(p, c + x - 1, y, T[1]); for (let y = 15; y < 19; y++) PF.px(p, c + x, y, y === 16 || y === 17 ? eye[1] : eye[0]); }
  // moss, a chipped merlon, old cracks
  for (const [x, y] of [[-10, 30], [-9, 29], [-8, 30], [-9, 31], [-7, 29], [8, 32], [9, 31], [-8, 11], [-7, 12]]) PF.px(p, c + x, y, (x + y) % 2 ? R.moss[2] : R.moss[1]);
  PF.px(p, c + 9, 2, null); PF.px(p, c + 8, 2, null); PF.px(p, c + 9, 3, null);
  for (const [x, y] of [[4, 21], [5, 22], [5, 23], [6, 24]]) PF.px(p, c + x, y, T[0]);
  if (f === 3) for (const [x, y] of [[-5, 7], [-4, 8], [-4, 9], [-3, 10], [-3, 11], [-2, 12], [-1, 13], [-1, 20], [0, 21], [0, 22], [-1, 23], [-2, 24], [-2, 25], [1, 23], [2, 24], [3, 25], [3, 26], [6, 8], [7, 9]]) PF.px(p, c + x, y, T[0]);
  const lean = [0, 0, -0.14, 0.3][f];   // leaning on her foot
  if (!lean) return PF.outline(p);
  const q = PF.create(w, h), up = f === 3 ? 0.12 : 0;   // stuck askew, the back of her foot is off the ground
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = p.px[y * w + x]; if (v) { const X = x + Math.round((34 - y) * lean), Y = y + (up ? Math.round((x - c - 8) * up) : 0); if (X >= 0 && X < w && Y >= 0 && Y < h) { q.px[Y * w + X] = v; } } }
  return PF.outline(q);
}
// Самострельщик: a skeleton of the garrison in a padded wine-red jack and an iron sallet, a heavy crossbow on his shoulder
// and its forked stand slung on his back, a bolt case at his hip. `set` (arbalistSet): the crossbow on its stand
// pointing ahead, a quarrel laid in, he crouches behind it with a hand on the long trigger (frame 1: the trigger drawn
// up, he leans in); `span` (arbalistSpan): no quarrel, the string slack, he winds the crank at the butt round
const JACK = ['#1c1014', '#38202a', '#5a3238', '#7e4c48', '#a2705e'];
function arbalistBow(p, x0, y0, x1, y1, len, loaded) {   // the prod across the front end of the stock (x1, y1), its string back to the nut
  const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux;
  const ax = x1 - ux * 1 + nx * len, ay = y1 - uy * 1 + ny * len, bx = x1 - ux * 1 - nx * len, by = y1 - uy * 1 - ny * len;
  const kx = loaded ? x1 - ux * 5.5 : x1 - ux * 2, ky = loaded ? y1 - uy * 5.5 : y1 - uy * 2;   // drawn back to the nut, or slack
  PF.line(p, ax, ay, kx, ky, '#d8d0bc'); PF.line(p, bx, by, kx, ky, '#d8d0bc');
  PF.line(p, ax - ux, ay - uy, x1, y1, R.steel[1]); PF.line(p, bx - ux, by - uy, x1, y1, R.steel[1]);
  PF.line(p, ax, ay, x1 + ux * 0.4, y1 + uy * 0.4, R.steel[2]); PF.line(p, bx, by, x1 + ux * 0.4, y1 + uy * 0.4, R.steel[2]);
  PF.px(p, ax, ay, R.steel[3]); PF.px(p, bx, by, R.steel[3]);
}
function mkArbalist(f, pose) {
  const p = PF.create(30, 29), set = pose === 'set' || pose === 'span';
  const ph = f / 4 * Math.PI * 2, sw = set ? 0 : Math.sin(ph) * 1.5, b = set ? (pose === 'set' && f ? 0.6 : 0) : f % 2 ? -1 : 0;
  const bx = set ? -3.4 : 0;   // set, he stands back behind the bow
  for (const [hx, s2, tone] of [[11.6 + bx, -1, R.bone.slice(0, 4)], [14.2 + bx, 1, R.bone]]) {   // legs (set: wide apart, braced)
    const kx = hx + s2 * (set ? 0.8 : sw * 0.5), fx = hx + s2 * (set ? 1.6 : sw);
    PF.capsule(p, hx, 20 + b, kx, 23.5, 0.8, 0.8, tone);
    PF.capsule(p, kx, 23.5, fx, 26.5, 0.7, 0.7, tone);
    PF.ellipse(p, fx + 0.8, 27.3, 1.7, 1, R.leather);
  }
  if (!set) {   // the stand slung on his back: a forked pole
    PF.line(p, 8.2, 7 + b, 10.6, 20 + b, R.wood[1]); PF.line(p, 8.2, 7 + b, 7, 5 + b, R.wood[2]); PF.line(p, 8.2, 7 + b, 9.4, 4.8 + b, R.wood[2]);
  }
  // the padded jack, quilted, its skirt ragged; a belt with the bolt case at the back hip
  PF.poly(p, [[9.8 + bx, 10 + b], [16.8 + bx, 10 + b], [17.4 + bx, 21.4 + b], [15.8 + bx, 20.2 + b], [14.2 + bx, 21.8 + b], [12.4 + bx, 20.2 + b], [10.6 + bx, 21.6 + b], [9.4 + bx, 20.4 + b]], JACK, { vShade: 0.4, bias: 0.4 });
  for (let y = 11.5; y < 20; y += 2.2) PF.line(p, 10.2 + bx, y + b, 16.6 + bx, y + b, JACK[1]);   // the quilting
  for (const x of [12, 14.4]) PF.line(p, x + bx, 10.8 + b, x + bx, 19.6 + b, JACK[1]);
  PF.line(p, 9.8 + bx, 16 + b, 17 + bx, 16 + b, R.leather[1]); PF.px(p, 13.4 + bx, 16 + b, R.gold[2]);
  PF.box(p, 8 + bx, 15 + b, 2.4, 4.6, R.leather, { r: 0.5 });
  for (const x of [8.4, 9.4, 10.2]) { PF.px(p, x + bx, 14.4 + b, '#d8483a'); PF.px(p, x + bx, 13.8 + b, '#f0e6d0'); }   // fletchings peeping out
  // the skull under an iron sallet with a short tail at the back
  const hb = set ? 0.8 : 0, hx = set ? 1 : 0;   // set, his head is bowed to the sights
  PF.ellipse(p, 14.4 + bx + hx, 7.4 + b + hb, 3.4, 3.2, R.bone.slice(0, 4));
  PF.box(p, 13.2 + bx + hx, 9.2 + b + hb, 4.4, 2, R.bone.slice(0, 4), { r: 0.8 });
  PF.px(p, 14.8 + bx + hx, 7 + b + hb, R.void[0]); PF.px(p, 16.8 + bx + hx, 7 + b + hb, R.void[0]); PF.px(p, 16.8 + bx + hx, 7 + b + hb, '#ff5a40');
  PF.ellipse(p, 14 + bx + hx, 4.8 + b + hb, 3.6, 2.4, IRON, { bias: 0.4, clip: (x, y) => y < 5.4 + b + hb });
  PF.line(p, 9.8 + bx + hx, 5.6 + b + hb, 11.4 + bx + hx, 5.2 + b + hb, IRON[1]); PF.line(p, 11 + bx + hx, 3.6 + b + hb, 17 + bx + hx, 4 + b + hb, IRON[3]);
  if (!set) {   // walking: the crossbow carried low before him in both hands, its nose ahead
    PF.capsule(p, 9.6, 15 + b, 24, 13.6 + b, 1.1, 0.8, R.wood);
    PF.line(p, 10.2, 15.8 + b, 23.4, 14.4 + b, R.wood[1]);
    arbalistBow(p, 9.6, 15 + b, 24.4, 13.6 + b, 4.4, false);
    PF.capsule(p, 15.4, 11.6 + b, 17.6, 14 + b, 0.8, 0.7, R.bone); PF.ellipse(p, 17.8, 14.2 + b, 1.1, 1, R.bone);
    PF.capsule(p, 11, 11.8 + b, 12.4, 15 + b, 0.7, 0.6, R.bone.slice(0, 4)); PF.ellipse(p, 12.6, 15.2 + b, 1, 0.9, R.bone);
    return PF.outline(p);
  }
  // set: the forked stand, two legs splayed, and the crossbow lying in its fork pointing ahead
  PF.line(p, 20, 16.4, 17.4, 27.2, R.wood[2]); PF.line(p, 20.6, 16.4, 23.6, 27.2, R.wood[1]); PF.line(p, 18.6, 22, 22.4, 22, R.wood[1]);
  PF.line(p, 19.2, 15.2, 20.2, 16.6, R.wood[3]); PF.line(p, 21.4, 15.2, 20.4, 16.6, R.wood[3]);
  PF.capsule(p, 11.4, 15.4, 26, 14.8, 1.2, 0.9, R.wood);
  PF.line(p, 12, 16.2, 25.4, 15.6, R.wood[1]);
  PF.px(p, 22, 14.2, R.steel[2]); PF.px(p, 22, 15.6, R.steel[1]);   // the nut
  if (pose === 'set') {
    arbalistBow(p, 11.4, 15.2, 26.4, 14.8, 4.6, true);
    PF.line(p, 17, 13.6, 28, 13.6, '#3a2414'); PF.px(p, 28.6, 13.6, R.steel[3]); PF.px(p, 29, 13.6, '#ffffff');   // the quarrel laid in
    PF.px(p, 17, 12.8, '#d8483a'); PF.px(p, 17.8, 12.8, '#f0e6d0');
    PF.line(p, 13.4, 16.4, 12.6 + (f ? 1.2 : 0), 19.6 - (f ? 1.4 : 0), R.steel[1]);   // the long trigger, drawn up to fire
    PF.capsule(p, 12.4 + bx, 11.6, 14.2, 15.2, 0.8, 0.7, R.bone); PF.ellipse(p, 14.4, 15.4, 1, 0.9, R.bone);   // his arm along the stock
    PF.capsule(p, 9.6 + bx + 3.4, 12, 12.6 + (f ? 1.2 : 0), 18.8 - (f ? 1.4 : 0), 0.7, 0.6, R.bone.slice(0, 4));
    return PF.outline(p);
  }
  // span: the string slack, the crank at the butt going round
  arbalistBow(p, 11.4, 15.2, 26.4, 14.8, 4.6, false);
  const ca = f / 2 * Math.PI * 2 + 0.6, cx = 10.4, cy = 15.6, hx2 = cx + Math.cos(ca) * 2.2, hy2 = cy + Math.sin(ca) * 2.2;
  PF.ellipse(p, cx, cy, 1.4, 1.4, IRON); PF.line(p, cx, cy, hx2, hy2, R.steel[2]); PF.px(p, hx2, hy2, R.wood[3]);
  PF.capsule(p, 12.6 + bx + 3.4 - 3.4, 11.8, hx2 + 0.6, hy2, 0.8, 0.7, R.bone); PF.ellipse(p, hx2 + 0.4, hy2, 1, 0.9, R.bone);
  return PF.outline(p);
}
// Каторжник: a big dead convict in a torn striped shirt, an iron collar round his neck and a shackle on his wrist; the
// chain and ball are drawn by the renderer from his hand. `spin`: both hands up over his head, the chain wound round them;
// `dizzy`: slumped, his skull lolling to one side
const CONVICT_STRIPE = ['#1c1a22', '#2e2c36', '#8a8474', '#bdb6a2', '#e0dac8'];
function mkConvict(f, pose) {
  const p = PF.create(24, 28), spin = pose === 'spin', dizzy = pose === 'dizzy', walk = !pose;
  const ph = f / 4 * Math.PI * 2, sw = walk ? Math.sin(ph) * 1.5 : 0, b = walk || spin ? (f % 2 ? -1 : 0) : 1, tx = dizzy ? 1 : 0;
  for (const [hx, s2, tone] of [[9.6, -1, R.bone.slice(0, 4)], [13.4, 1, R.bone]]) {   // bony legs, set wide when he swings
    const kx = hx + s2 * (spin ? 1.4 : sw * 0.5), fx = hx + s2 * (spin ? 2.8 : sw);
    PF.capsule(p, hx, 19.5 + b, kx, 22.6, 0.9, 0.9, tone);
    PF.capsule(p, kx, 22.6, fx, 25.6, 0.8, 0.8, tone);
    PF.ellipse(p, fx + 0.8, 26.4, 1.8, 1, R.bone.slice(0, 3));
  }
  PF.box(p, 7.6 - (spin ? 1.6 : sw * 0.6), 23.8, 3.8, 1.5, IRON.slice(0, 4), { r: 0.6 });   // a shackle on the back ankle
  // the far arm, behind him
  if (spin) PF.capsule(p, 8.4, 11.4 + b, 10.8, 3 + b, 1.1, 0.9, R.bone.slice(0, 3));
  else PF.capsule(p, 7.4 + tx, 11.4 + b, 5.6 - sw * 0.5 + tx, 18 + b, 1.1, 0.9, R.bone.slice(0, 3));
  // the striped shirt: broad at the shoulders, torn at the hem
  const top = 10 + b, bot = 19.6 + b, L = y => 6.2 + tx + (y - top) * 0.22, Rr = y => 17.4 + tx - (y - top) * 0.22;
  PF.poly(p, [[L(top), top], [Rr(top), top], [Rr(bot), bot], [Rr(bot) - 1.6, bot - 1.2], [Rr(bot) - 3.2, bot + 0.6], [Rr(bot) - 5, bot - 0.8], [L(bot) + 2.2, bot + 0.6], [L(bot), bot - 0.8]],
    CONVICT_STRIPE.slice(2, 5), { vShade: 0.35, bias: 0.45 });
  for (let y = Math.ceil(top) + 2; y < bot - 0.5; y += 3) for (const dy of [0, 1]) {   // the black stripes, two rows deep
    for (let x = Math.ceil(L(y + dy)); x <= Math.floor(Rr(y + dy)); x++) PF.px(p, x, y + dy, dy ? CONVICT_STRIPE[0] : CONVICT_STRIPE[1]);
  }
  PF.px(p, 15 + tx, 13.5 + b, R.bone[2]); PF.px(p, 14 + tx, 14.5 + b, R.bone[1]);   // ribs through a rent
  // the skull, big and low on the iron collar, lolling when he reels
  const hx0 = 12.8 + (dizzy ? 2 : 0), hy = 5.8 + b + (dizzy ? 1.6 : 0);
  PF.ellipse(p, hx0 + 0.3, hy, 4.6, 3.9, R.bone.slice(0, 4), { bias: 0.4 });
  PF.box(p, hx0 - 0.6, hy + 2.2, 4.8, 2.4, R.bone.slice(0, 4), { r: 0.8 });
  const ex0 = Math.round(hx0) - 1, ey = Math.round(hy - 1);
  for (const ex of [ex0, ex0 + 3]) for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) PF.px(p, ex + ox, ey + oy, R.void[0]);   // deep sockets
  if (!dizzy) { PF.px(p, ex0 + 1, ey, '#9ad0ff'); PF.px(p, ex0 + 4, ey, '#9ad0ff'); }   // a cold glint in each
  PF.px(p, ex0 + 2, ey + 2, R.bone[1]);   // the nose hole
  PF.line(p, hx0 + 0.6, hy + 3.4, hx0 + 3.8, hy + 3.4, R.void[0]); PF.px(p, hx0 + 1.6, hy + 4.2, R.bone[3]); PF.px(p, hx0 + 3, hy + 4.2, R.bone[3]);   // the teeth
  PF.box(p, 8 + tx, 8.6 + b, 8.6, 2, IRON.slice(0, 4), { r: 0.6 }); PF.px(p, 12 + tx, 10.4 + b, IRON[4]);   // the iron collar
  // the near arm, a shackle on the wrist: hanging with the chain, or up over his head with the other
  if (spin) {
    PF.capsule(p, 15.6, 11.4 + b, 13.6, 3 + b, 1.1, 0.9, R.bone);
    PF.box(p, 9.6, 1 + b, 6, 2.2, IRON.slice(0, 4), { r: 0.6 }); PF.px(p, 12.6, 0 + b, IRON[3]);
  } else {
    PF.capsule(p, 16 + tx, 11.4 + b, 17.6 + sw * 0.4 + tx, 17.6 + b, 1.1, 0.9, R.bone);
    PF.box(p, 16 + sw * 0.4 + tx, 17 + b, 3.6, 1.8, IRON.slice(0, 4), { r: 0.6 });
  }
  return PF.outline(p);
}
// the convict's ball: a pitted iron sphere, a glint on top, a dull ring where the chain is fixed
function mkIronBall() {
  const p = PF.create(10, 10);
  PF.ellipse(p, 5, 5, 4.4, 4.4, IRON.slice(0, 4), { bias: 0.4 });
  PF.px(p, 3.5, 3, IRON[4]); PF.px(p, 4, 2.5, '#e6ecff'); PF.px(p, 6.5, 6.5, IRON[0]); PF.px(p, 3, 6.6, IRON[1]);
  PF.px(p, 5, 0.6, R.steel[2]); PF.px(p, 5, 1.4, R.steel[1]);
  return PF.outline(p);
}
// Ржавый латник: an empty suit of rusted plate behind a dented shield; slow and hard to hurt
function mkArmored(f) {
  const p = PF.create(26, 30);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.4, b = f % 2 ? -1 : 0;
  for (const [hx, s2, tone] of [[9.5, -1, RUST.slice(0, 4)], [13.5, 1, RUST]]) {   // plated legs
    const fx = hx + s2 * sw;
    PF.capsule(p, hx, 20 + b, fx, 26.5, 1.8, 1.6, tone, { bias: 0.35 });
    PF.box(p, fx - 2, 26, 4.6, 2.6, tone, { r: 0.8 });
  }
  PF.box(p, 6.5, 17.5 + b, 11, 4, RUST.slice(0, 4), { r: 1 });   // tasset
  PF.box(p, 6, 9 + b, 12, 10, RUST, { r: 2.5 });   // breastplate
  for (const [x, y] of [[8, 15], [14, 11], [10, 17]]) PF.px(p, x, y + b, IRON[2]);   // bare iron where the rust flaked off
  PF.line(p, 12, 10 + b, 12, 17 + b, RUST[1]); PF.px(p, 9, 12 + b, RUST[4]); PF.px(p, 15, 14 + b, RUST[0]);
  PF.ellipse(p, 6.5, 10 + b, 3, 2.4, RUST, { bias: 0.4 }); PF.ellipse(p, 17.5, 10 + b, 3, 2.4, RUST, { bias: 0.4 });   // pauldrons
  // a great helm with a dark slit and a faint glow inside
  PF.box(p, 8, 1 + b, 8.5, 8.5, RUST, { r: 2 });
  PF.box(p, 8.6, 4.4 + b, 7.6, 1.6, R.void, { r: 0, rim: false, flat: 0 });
  PF.px(p, 13, 5 + b, '#ffb24a'); PF.px(p, 15, 5 + b, R.ember[2]);
  PF.line(p, 12.2, 1.5 + b, 12.2, 3.5 + b, RUST[4]);
  for (const [x, y] of [[10, 7.5], [14.5, 7.5]]) PF.px(p, x, y + b, RUST[0]);
  // the shield: dented iron rimmed with rust, held in front
  PF.box(p, 16, 10 + b, 8, 12, R.steel.slice(0, 4), { r: 3 });
  PF.box(p, 17.5, 11.5 + b, 5, 9, RUST.slice(1), { r: 2, flat: 0.3 });
  PF.line(p, 20, 12 + b, 20, 20 + b, R.steel[3]); PF.px(p, 18, 13 + b, R.steel[0]); PF.px(p, 22, 18 + b, R.steel[0]);
  return PF.outline(p);
}
// Шлем латника: the knight's great helm by itself (frame 0 the ember alive in its slit, 1 gone out), and his plates on the
// ground: the breastplate, a pauldron, the gauntlet, the dented shield
const HELMET = ['#241c1c', '#54464a', '#867a80', '#b6aeb2', '#e6e0dc'];   // worn iron, paler than the rusty plates, so it is seen in the heap
function mkHelmet(v) {
  const p = PF.create(14, 14);
  PF.box(p, 2, 2.4, 9.4, 9.2, HELMET, { r: 2 });   // a great helm: flat top, straight sides
  PF.box(p, 3, 1.2, 7.4, 2.4, HELMET.slice(1), { r: 1 });
  for (const x of [2, 11]) PF.px(p, x, 11, null);   // narrower at the neck
  PF.box(p, 2.6, 5.4, 8.2, 2, R.void, { r: 0, rim: false, flat: 0 });   // the slit
  PF.line(p, 7, 2, 7, 4, R.gold[2]); PF.line(p, 7, 8, 7, 11, R.gold[1]); PF.line(p, 2, 4, 11, 4, R.gold[1]); PF.px(p, 7, 4, R.gold[3]);   // a brass cross over the face
  if (!v) { PF.px(p, 5, 6, R.ember[2]); PF.px(p, 6, 6, R.ember[3]); PF.px(p, 7, 6, R.ember[4]); PF.px(p, 8, 6, R.ember[4]); PF.px(p, 9, 6, R.ember[3]); PF.px(p, 7, 5, R.ember[3]); PF.px(p, 8, 5, R.ember[2]); }
  for (const [x, y] of [[4, 9], [4, 10], [9, 9], [9, 10]]) PF.px(p, x, y, HELMET[0]);   // breathing holes
  for (const [x, y] of [[10, 8], [10, 9], [3, 8], [5, 11], [10, 3]]) PF.px(p, x, y, RUST[3]);   // rust running down it
  return PF.outline(p);
}
function mkPlates(k) {
  const p = PF.create(k === 3 ? 14 : 13, 10);
  if (k === 0) { PF.box(p, 1.4, 2, 10, 6, RUST, { r: 2.4 }); PF.line(p, 6.4, 2.6, 6.4, 7, RUST[1]); PF.px(p, 3, 4, RUST[4]); PF.px(p, 9, 6, IRON[2]); }
  else if (k === 1) { PF.ellipse(p, 6, 5, 4, 2.8, RUST, { bias: 0.4 }); PF.line(p, 3, 6, 9, 6, RUST[1]); PF.px(p, 5, 3, RUST[4]); }
  else if (k === 2) { PF.box(p, 2, 3.4, 5, 3.4, RUST, { r: 1 }); for (const y of [3, 5, 6]) PF.line(p, 7, y, 9, y, RUST[3]); PF.px(p, 3, 4, RUST[4]); }
  else { PF.ellipse(p, 6.6, 5, 5.6, 3.2, R.steel.slice(0, 4), { bias: 0.3 }); PF.ellipse(p, 6.6, 5, 3.6, 1.8, RUST.slice(1), { rim: false, flat: 0.3 }); PF.px(p, 6, 5, R.steel[3]); PF.px(p, 7, 5, R.steel[2]); }
  return PF.outline(p);
}
// Павший знаменосец: a skeleton of the outpost's garrison in rusted mail and a crimson tabard, an iron sallet on his skull,
// holding up the garrison's tattered crimson banner with a pale tower on it; the cloth ripples from frame to frame
const BANNER = ['#2a0810', '#5e1420', '#962430', '#c8443e', '#f07a5e'];
function mkBannerman(f) {
  const p = PF.create(28, 40);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.4, b = f % 2 ? -1 : 0, w = Math.sin(ph), w2 = Math.cos(ph);
  // the pole, its foot on the ground beside him, a gilt spike on top
  PF.line(p, 21, 2, 21, 37, R.wood[2]); PF.line(p, 22, 3, 22, 36, R.wood[1]);
  PF.px(p, 21, 0, R.gold[3]); PF.px(p, 21, 1, R.gold[2]); PF.px(p, 20, 1, R.gold[1]); PF.px(p, 22, 1, R.gold[1]);
  PF.line(p, 7, 2, 21, 2, R.wood[3]);   // the crossbar the cloth hangs from
  // the banner: flies off to the left, its torn lower edge rippling
  const pts = [[20.5, 2.5], [7.5, 2.5], [7 + w * 0.6, 11 + w], [8.8, 12.6 + w2 * 0.6], [10.4, 11.2 - w * 0.6], [12.2, 13.6 + w2 * 0.5], [14.2, 12 + w * 0.5], [16.4, 14 - w2 * 0.4], [18.4, 12.4], [20.5, 13.4]];
  PF.poly(p, pts, BANNER.slice(0, 4), { bias: 0.4 });
  for (const x of [10, 15]) { const fx = Math.round(x + w * 0.8); PF.line(p, fx, 4, fx, 10, BANNER[1]); }   // folds that wander as it ripples
  for (const [x, y] of [[13, 4], [13, 5], [12, 6], [13, 6], [14, 6], [12, 7], [13, 7], [14, 7], [12, 8], [14, 8]]) PF.px(p, x + Math.round(w * 0.6), y, x === 13 && y === 4 ? '#ffffff' : R.bone[3]);   // the pale tower
  PF.px(p, 9, 10, R.void[0]); PF.px(p, 17, 7, R.void[0]);   // holes in the cloth
  // legs
  for (const [hx, s2, tone] of [[11.2, -1, R.bone.slice(0, 4)], [13.8, 1, R.bone]]) {
    const kx = hx + s2 * sw * 0.5, fx = hx + s2 * sw;
    PF.capsule(p, hx, 30 + b, kx, 33.5, 0.8, 0.8, tone);
    PF.capsule(p, kx, 33.5, fx, 36.5, 0.7, 0.7, tone);
    PF.ellipse(p, fx + 0.8, 37.3, 1.6, 0.9, tone);
  }
  // mail to the knees, the crimson tabard over it with the tower on the chest
  PF.box(p, 7.5, 19 + b, 11, 12, RUST, { r: 2 });
  for (const [x, y] of [[8, 22], [8, 26], [17, 24], [17, 28]]) PF.px(p, x, y + b, IRON[2]);
  PF.poly(p, [[9.5, 19.5 + b], [16.5, 19.5 + b], [16.5, 30 + b], [14.6, 28.6 + b], [13, 31 + b], [11.4, 28.6 + b], [9.5, 30 + b]], BANNER.slice(0, 4));
  for (const [x, y] of [[13, 22], [12, 23], [13, 23], [14, 23], [12, 24], [14, 24]]) PF.px(p, x, y + b, R.bone[2]);
  PF.capsule(p, 17, 21 + b, 20.4, 18.6 + b, 0.9, 0.8, R.bone);   // the arm up to the pole
  PF.box(p, 19.6, 17.6 + b, 2.4, 2, R.bone.slice(1), { r: 0.6 });   // the bony hand round it
  // the skull under an iron sallet, a red glint in the sockets
  PF.ellipse(p, 13, 15.6 + b, 3.4, 3.2, R.bone.slice(0, 4));
  PF.box(p, 11.6, 17.4 + b, 4.4, 2, R.bone.slice(0, 4), { r: 0.8 });
  PF.ellipse(p, 13, 13.6 + b, 4.2, 2.6, IRON, { bias: 0.4, clip: (x, y) => y < 14.6 + b });
  PF.line(p, 8.6, 14.4 + b, 17.6, 14.4 + b, IRON[1]); PF.line(p, 15, 14 + b, 18.4, 15.2 + b, IRON[1]);   // the brim, swept back
  PF.px(p, 12, 15.6 + b, R.void[0]); PF.px(p, 14.4, 15.6 + b, R.void[0]); PF.px(p, 12, 15.6 + b, R.red[3]); PF.px(p, 14.4, 15.6 + b, R.red[2]);
  return PF.outline(p);
}
// broken column: a fluted stump with a jagged top, moss at the foot
function mkColumn() {
  const p = PF.create(14, 27);
  PF.box(p, 1, 22, 12, 4.5, SANDST, { r: 1 });
  PF.box(p, 2.5, 7, 9, 16, SANDST, { r: 1 });
  for (const x of [4.5, 7, 9.5]) PF.line(p, x, 8, x, 21, SANDST[1]);
  PF.poly(p, [[2.5, 8], [4, 3], [5.5, 6], [7.5, 1.5], [9, 5], [11.5, 4], [11.5, 8]], SANDST);
  PF.ellipse(p, 3, 23.5, 2.4, 1.4, R.moss, { rim: false }); PF.px(p, 11, 22, R.moss[3]);
  return PF.outline(p, { color: '#1a1618' });
}
function mkRubble(v) {
  const p = PF.create(20, 11);
  PF.box(p, 1, 4, 7, 6, SANDST, { r: 1 });
  PF.box(p, 7, 5.5, 8, 5, SANDST.slice(0, 4), { r: 1 });
  if (v) PF.box(p, 12, 2, 6, 5, SANDST, { r: 1 }); else PF.box(p, 4, 1, 5, 4, SANDST, { r: 1 });
  PF.px(p, 15, 9, R.moss[2]); PF.px(p, 2, 9, R.moss[3]);
  return PF.outline(p, { color: '#1a1618' });
}
// a torn war banner on a leaning pole
function mkBanner() {
  const p = PF.create(13, 28);
  PF.line(p, 3, 27, 4, 1, R.wood[2]); PF.line(p, 4, 27, 5, 1, R.wood[1]);
  PF.ellipse(p, 4.5, 1.5, 1.4, 1.4, R.gold);
  PF.poly(p, [[5, 3], [12, 3.5], [12, 14], [10.5, 12], [9.5, 15.5], [8, 13], [6.5, 16], [5, 14]], R.red, { flat: 0.3 });
  PF.ellipse(p, 8.5, 8.5, 2, 2.2, R.gold, { rim: false });
  PF.px(p, 8, 8, R.gold[0]);
  return PF.outline(p);
}
// paving slabs showing through the grass of the old courtyard (ground patch)
function mkFlagstones(v) {   // worn paving of the old outpost: grey slabs with dark seams, a few cracked or gone, moss in the gaps
  const p = PF.create(48, 22);
  const ramp = ['#50524a', '#5f6158', '#6b6d63'], rows = v ? [[2, 6], [8, 6], [14, 6]] : [[3, 6], [9, 6.5]];
  rows.forEach(([y, hgt], j) => {
    for (let x = 2 + (j % 2) * 5, i = 0; x < 42; x += 10, i++) {
      if ((i * 5 + j * 3 + (v ? 1 : 0)) % 7 === 3) continue;   // a slab is missing here
      const w = 9 - (x * 7 + j) % 3;
      PF.box(p, x, y, w, hgt - 1, ramp, { r: 0.5, rim: false, flat: 0.6, dither: 0 });
      PF.line(p, x, Math.round(y + hgt - 1), Math.round(x + w - 1), Math.round(y + hgt - 1), '#3c3e37');   // the seam below
      PF.line(p, Math.round(x + 1), Math.round(y), Math.round(x + w - 2), Math.round(y), '#75776c');   // worn top edge catches the light
      if ((i + j) % 3 === 1) {   // a jagged crack
        const cx = Math.round(x + 2 + (i % 3)), cy = Math.round(y + 1);
        PF.px(p, cx, cy, '#43453e'); PF.px(p, cx + 1, cy + 1, '#43453e'); PF.px(p, cx + 1, cy + 2, '#43453e'); PF.px(p, cx + 2, cy + 3, '#43453e');
      }
      if ((i * 3 + j) % 4 === 0) PF.px(p, Math.round(x + w), Math.round(y + hgt - 2), '#5d7048');   // moss in the gap
    }
  });
  return p;
}

// Сумеречное стадо: a pale stag of the twilight, starry hide and glowing antlers, at full gallop
const TWI = ['#1e1a44', '#363878', '#5a62a8', '#8c9ad4', '#cdd8ff'];
const ANTLER = ['#4e4290', '#ab9ef0', '#fff6c8'];
// leg poses per frame: [hip x, knee dx, knee y, foot dx, foot y]; stretch, front lands, gathered, tucked
const STAG_LEGS = [
  { nf: [21, 3, 23, 7, 27], ff: [22.5, 4, 23.5, 8, 28], nh: [10, -2, 25, -7, 29], fh: [11.5, -1, 25, -6, 30] },
  { nf: [21, 2, 25, 2, 31], ff: [22.5, 3, 25, 5, 30.5], nh: [10, -2, 25, -5, 30.5], fh: [11.5, -2, 25, -6, 29] },
  { nf: [21, 1, 25, -2, 31], ff: [22.5, 0.5, 25, -1, 30.5], nh: [10, -1.5, 24.5, 3, 31], fh: [11.5, -1, 24.5, 5, 30.5] },
  { nf: [21, 3, 24, 0, 27.5], ff: [22.5, 3.5, 24, 1, 28], nh: [10, -2, 24, 1, 28.5], fh: [11.5, -1.5, 24, 3, 28] },
];
function mkStag(f) {
  const p = PF.create(36, 34);
  const b = f === 1 || f === 2 ? 1 : 0, L = STAG_LEGS[f], dark = TWI.slice(0, 4);
  const leg = ([x, kx, ky, fx, fy], ramp, r) => {   // thigh to the knee, shin to the hoof
    PF.capsule(p, x, 20 + b, x + kx, ky + 1 + b * 0.5, r, r * 0.75, ramp);
    PF.capsule(p, x + kx, ky + 1 + b * 0.5, x + fx, fy + 1, r * 0.7, r * 0.55, ramp);
    PF.px(p, Math.round(x + fx), Math.round(fy + 1), TWI[0]);
  };
  leg(L.ff, dark, 1.2); leg(L.fh, dark, 1.3);   // far legs
  // tail patch and body
  PF.ellipse(p, 7.4, 17 + b, 2.2, 2.6, TWI.slice(2), { bias: 0.5 });
  PF.ellipse(p, 11.5, 18 + b, 5.4, 4.5, TWI, { bias: 0.22 });   // haunch
  PF.ellipse(p, 15.5, 19 + b, 7, 3.6, TWI, { bias: 0.22, rim: false });
  PF.ellipse(p, 19.5, 18.4 + b, 5.4, 5, TWI, { bias: 0.26 });   // deep chest
  PF.ellipse(p, 17, 21.6 + b, 4.6, 1.2, TWI.slice(3), { rim: false, dither: 0.55 });
  for (const [x, y] of [[11, 15], [15, 14], [19, 15], [13, 17], [17, 17], [9, 17]]) PF.px(p, x, y + b, (x + y) % 3 ? TWI[3] : TWI[4]);   // stars on the hide
  // neck and head held high
  PF.capsule(p, 22.5, 17 + b, 26, 11 + b, 3, 2, TWI, { bias: 0.3 });
  PF.ellipse(p, 27.5, 10.2 + b, 2.8, 2.4, TWI, { bias: 0.35 });
  PF.box(p, 28.4, 9.6 + b, 4.6, 2.6, TWI, { r: 0.9 });
  PF.px(p, 32, 9.6 + b, INK); PF.px(p, 31, 11.6 + b, TWI[1]);
  PF.poly(p, [[25.2, 8.8 + b], [22, 7.4 + b], [25.6, 7.4 + b]], TWI);   // ear laid back
  leg(L.nf, TWI, 1.4); leg(L.nh, TWI, 1.5);   // near legs
  // antlers swept back and up, tines kept apart so they read; the far antler is only a dark stub
  PF.line(p, 25.5, 8 + b, 23.5, 5.5 + b, ANTLER[0]); PF.line(p, 23.5, 5.5 + b, 22.5, 3 + b, ANTLER[0]);
  PF.line(p, 27, 8 + b, 25, 4 + b, ANTLER[1]); PF.line(p, 25, 4 + b, 20, 1.5 + b, ANTLER[1]);
  PF.line(p, 25.5, 5 + b, 27.5, 1 + b, ANTLER[1]); PF.line(p, 22.5, 2.8 + b, 23, 0 + b, ANTLER[1]);
  for (const [x, y] of [[27.5, 1], [23, 0], [20, 1.5], [22.5, 3]]) PF.px(p, x, y + b, ANTLER[2]);
  PF.px(p, 28, 9.2 + b, '#fff6c8');   // a bright eye
  return PF.outline(p, { color: '#140f30' });
}

// Дух-волк and the evolved Лунная стая: the snow wolf's shape in spirit colours
const SPIRIT = ['#1a3260', '#3266a8', '#5fa2e0', '#a6dcff', '#effaff'];
const MOONW = ['#2c2456', '#5a4c9a', '#9a8ad8', '#d8ccff', '#ffffff'];
function mkWisp(f) {
  const p = PF.create(19, 25);
  const w = Math.sin(f / 4 * Math.PI * 2);
  // trailing wisps
  PF.poly(p, [[5.5, 14], [13.5, 14], [11.5, 20 + w], [9.5, 23.5 - w], [7.5, 20 + w]], R.ice, { vShade: -0.6 });
  // body: a flame pointing up
  PF.ellipse(p, 9.5, 12.5, 5.6, 5.4, R.ice, { bias: 0.58 });
  PF.poly(p, [[4.4, 10.5], [9.5 + w * 0.8, 0.6], [14.6, 10.5]], R.ice, { bias: 0.58 });
  PF.poly(p, [[4.4, 11.5], [1.4 + w * 0.6, 6], [6.6, 9.4]], R.ice);
  PF.poly(p, [[14.6, 11.5], [17.6 - w * 0.6, 5.4], [12.4, 9.4]], R.ice);
  // white-hot core
  PF.ellipse(p, 9.5, 13, 3.1, 3.3, R.ice.slice(3), { rim: false });
  // eyes
  for (const ex of [8, 11]) { PF.px(p, ex, 12, R.frost[0]); PF.px(p, ex, 13, R.frost[1]); }
  PF.px(p, 9, 15, R.frost[2]); PF.px(p, 10, 15, R.frost[2]);
  return PF.outline(p, { ink: '#0a1430', amount: 0.8 });
}

function mkSnowTuft(v) {
  const p = PF.create(11, 9);
  const blades = [[[2, 8], [0, 3]], [[4, 8], [3, 1]], [[5, 8], [6, 2]], [[7, 8], [9, 3]], [[6, 8], [8, 5]], [[3, 8], [1, 5]]];
  blades.slice(0, 4 + v).forEach(([[x0, y0], [x1, y1]], i) => { PF.line(p, x0, y0, x1, y1, R.straw[1 + (i % 2)]); PF.px(p, x1, y1, '#ffffff'); });
  PF.line(p, 1, 8, 8, 8, R.snow[3]); PF.line(p, 3, 7, 6, 7, R.snow[4]);
  return p;
}
function mkIceShard() {
  const p = PF.create(13, 13);
  PF.poly(p, [[1.5, 12], [3, 5], [5.5, 12]], R.ice, { sideShade: -0.8 });
  PF.poly(p, [[4, 12], [6.5, 1], [9, 12]], R.ice, { sideShade: -0.8 });
  PF.poly(p, [[8, 12], [10.5, 6], [12, 12]], R.ice, { sideShade: -0.8 });
  PF.px(p, 6, 3, '#ffffff'); PF.px(p, 6, 4, R.ice[4]);
  PF.line(p, 1, 12, 12, 12, R.snow[3]);
  return PF.outline(p, { color: '#2a3a66' });
}
function mkSnowRock(v) {
  const p = PF.create(14, 10);
  PF.ellipse(p, 6.5, 6, v ? 5.5 : 4.6, v ? 3.5 : 3, R.stone);
  if (v) PF.ellipse(p, 11, 7.2, 2.4, 1.8, R.stone);
  PF.ellipse(p, 5.6, 3.3, v ? 3.8 : 3, 1.2, R.snow.slice(2), { rim: false });
  if (v) PF.ellipse(p, 11, 5.8, 1.8, 0.8, R.snow.slice(3), { rim: false });
  return PF.outline(p, { color: '#2a3458' });
}
// Лавина: a crag standing out of the snow, snow on its peak and shoulders and drifted round its foot; the avalanche
// parts round it. v: the second shape
function mkCrag(v) {
  const p = PF.create(20, 26);
  const body = v ? [[2, 25], [3, 15], [5.5, 9], [8.5, 3.5], [11, 6], [13, 2], [16, 8.5], [18, 16], [18.5, 25]]
                 : [[1.5, 25], [2.5, 17], [5, 10], [8.5, 4], [10.5, 1.5], [13, 5], [15.5, 8], [17.5, 15], [18.5, 25]];
  PF.poly(p, body, R.stone, { vShade: 0.5 });
  PF.poly(p, v ? [[11, 25], [11.5, 13], [13, 3], [16, 8.5], [18, 16], [18.5, 25]] : [[11, 25], [11.5, 12], [12.5, 4], [15.5, 8], [17.5, 15], [18.5, 25]],
    R.stone.slice(0, 3), { rim: false, vShade: 0.3 });   // the side away from the light
  PF.line(p, 6, 13, 8, 20, R.stone[0]); PF.line(p, 13.5, 14, 12.5, 21, R.stone[0]); PF.line(p, 5, 18, 6, 23, R.stone[1]);   // cracks
  const cap = v ? [[6.5, 7.5], [8.5, 3.5], [10.5, 6], [13, 2], [15.5, 7.5], [13.5, 8], [11, 8], [9, 9]]
                : [[6, 8], [8.5, 4], [10.5, 1.5], [13, 5], [15, 7.5], [12.5, 8.5], [10, 7.5], [8, 9]];
  PF.poly(p, cap, R.snow.slice(2), { rim: false });
  PF.ellipse(p, 4.6, 14.5, 2.4, 1, R.snow.slice(2), { rim: false });
  PF.ellipse(p, 15.6, 16.5, 2.2, 1, R.snow.slice(2), { rim: false });
  PF.ellipse(p, 10, 24.4, 9.5, 1.8, R.snow.slice(1), { rim: false });   // snow drifted round its foot
  PF.px(p, v ? 13 : 10, v ? 3 : 2, '#ffffff'); PF.px(p, 4, 14, '#ffffff');
  return PF.outline(p, { color: '#14243a' });
}
// Разлом: a slab of cinder-dark ground split by a jagged crack, lava glowing up through it (the bestiary card)
function mkRiftRock() {
  const p = PF.create(24, 15);
  PF.ellipse(p, 12, 8, 11.4, 6.2, R.stone.slice(0, 3), { bias: 0.4 });   // the ground round it, dark ash
  const crack = [[1, 10], [4, 8], [7, 9.5], [10, 6.5], [13, 8], [16, 5], [19, 6.5], [23, 4]];
  for (let i = 1; i < crack.length; i++) {   // the seam: dark lips, a red glow, a bright core
    const [ax, ay] = crack[i - 1], [bx, by] = crack[i];
    PF.line(p, ax, ay + 1.3, bx, by + 1.3, R.stone[0]); PF.line(p, ax, ay - 1.2, bx, by - 1.2, R.stone[0]);
    PF.line(p, ax, ay + 0.6, bx, by + 0.6, R.ember[1]); PF.line(p, ax, ay - 0.5, bx, by - 0.5, R.ember[2]);
    PF.line(p, ax, ay, bx, by, R.ember[3]);
  }
  for (const [x, y] of [[7, 9], [13, 7], [19, 6]]) PF.px(p, x, y, R.ember[4]);   // white-hot where it bubbles
  for (const [x, y, c] of [[9, 3, R.ember[2]], [15, 2, R.ember[3]], [5, 5, R.ember[1]], [20, 2, R.ember[2]]]) PF.px(p, x, y, c);   // embers rising
  for (const [x, y] of [[3, 12], [11, 12], [17, 11], [6, 4]]) PF.px(p, x, y, R.stone[3]);   // pale ash on the slabs
  return PF.outline(p, { color: '#140a08' });
}
function mkThunderGrass() {   // Сухая гроза: a dark thundercloud, a bolt out of it into the grass, and the grass on fire under it
  const p = PF.create(24, 27);
  const CLOUD = ['#161a28', '#242a3e', '#363e58', '#4e5878', '#6c7698'];
  PF.ellipse(p, 12, 24, 11, 2.8, ['#141110', '#231c18', '#3a2a1d'], { bias: 0.4 });   // the scorched ground
  for (const [x, h] of [[2, 4], [4, 3], [20, 4], [22, 3], [18, 3]])   // unburnt grass at the edges
    for (let y = 0; y < h; y++) PF.px(p, x + (y > 1 ? (x < 12 ? -1 : 1) : 0), 24 - y, y < 2 ? '#3f6a2a' : '#5e8f3a');
  for (const [x, top] of [[8, 15], [11, 13], [14, 14], [16, 17], [6, 18]]) {   // the tongues of fire: dark red root, orange, yellow, a pale tip
    for (let y = 24; y >= top; y--) {
      const u = (24 - y) / (24 - top), w = u < 0.4 ? 1 : 0;
      const c = u < 0.25 ? R.ember[1] : u < 0.6 ? R.ember[2] : u < 0.9 ? R.ember[3] : R.ember[4];
      for (let dx = -w; dx <= w; dx++) PF.px(p, x + dx + (u > 0.6 ? (x % 2 ? 1 : 0) : 0), y, c);
    }
  }
  for (const [x, y, r] of [[7, 5, 4.2], [12.5, 4, 5], [18, 5.4, 4], [10, 7.4, 3.6], [15.4, 7.6, 3.6]])   // the cloud
    PF.ellipse(p, x, y, r, r * 0.78, CLOUD, { bias: 0.3 });
  PF.outline(p, { color: '#0c0a10' });
  const bolt = [[13, 9], [11, 13], [13.5, 14], [10.5, 19], [12.5, 19.6], [10, 24]];   // the bolt, drawn after the outline so it stays thin
  for (let i = 1; i < bolt.length; i++) {
    const [ax, ay] = bolt[i - 1], [bx, by] = bolt[i];
    PF.line(p, ax + 1, ay, bx + 1, by, '#ffd54a'); PF.line(p, ax, ay, bx, by, '#fffbe0');
  }
  for (const [x, y] of [[4, 11], [20, 12], [17, 15]]) PF.px(p, x, y, '#ff9a3a');   // sparks
  return p;
}
function mkMurk() {   // Болотный морок: reeds over dark water, a pale bank of murk, a foe's head sunk in it looking about, a «?» over it
  const p = PF.create(24, 26);
  PF.ellipse(p, 12, 22, 11.4, 3.2, ['#0c1612', '#182a22', '#284034', '#3a5444'], { bias: 0.4 });   // the bog
  for (const [x, top, lean] of [[2, 12, 0], [4, 14, 1], [20, 11, 0], [22, 15, -1]]) {   // reeds, cattails on two of them
    for (let y = 22; y >= top; y--) PF.px(p, x + (y < top + 3 ? lean : 0), y, y > 19 ? '#2c4626' : '#4a6a34');
    if (x === 2 || x === 20) { PF.px(p, x, top, '#5a3a1e'); PF.px(p, x, top + 1, '#6e4826'); PF.px(p, x, top + 2, '#5a3a1e'); }
  }
  PF.ellipse(p, 12, 12.5, 3.6, 3.4, ['#2a3430', '#3c4a44', '#56665e'], { bias: 0.35 });   // the head of something in the murk
  PF.box(p, 9, 13, 7, 4, ['#2a3430', '#3c4a44'], { r: 0.4 });
  for (const [x, y, r] of [[5, 17.4, 4.6], [11, 16.6, 5.4], [17.6, 17.2, 4.8], [8, 19.4, 4.4], [15.6, 19.6, 4.6]])   // the bank of murk over it
    PF.ellipse(p, x, y, r, r * 0.6, ['#7e928a', '#a6b8b0', '#cad8d2', '#e8f0ec'], { bias: 0.62, rim: false });
  PF.outline(p, { color: '#0a1210' });
  PF.px(p, 10, 13, '#ff6a40'); PF.px(p, 13, 13, '#ff6a40');   // its eyes
  for (const [x, y, w] of [[15, 1, 3], [18, 2, 1], [17, 3, 1], [16, 4, 1], [16, 6, 1]]) {   // «?»
    for (let i = 0; i < w; i++) PF.px(p, x + i + 1, y + 1, '#1a2420');
  }
  for (const [x, y, w] of [[15, 1, 3], [18, 2, 1], [17, 3, 1], [16, 4, 1], [16, 6, 1]])
    for (let i = 0; i < w; i++) PF.px(p, x + i, y, '#f4fbf6');
  return p;
}
function mkGeyserVent() {   // Гейзеры: a low cone of pale mineral crust round a dark wet throat, a column of steam over it
  const p = PF.create(24, 26);
  const CRUST = ['#3a3030', '#5e5248', '#8a7c66', '#b8aa86', '#ddd2aa'];
  PF.ellipse(p, 12, 21, 11.4, 4.4, CRUST, { bias: 0.45 });   // the skirt
  PF.ellipse(p, 12, 19.6, 7.6, 3, CRUST.slice(1), { bias: 0.6 });   // the raised lip
  PF.ellipse(p, 12, 19.4, 3.6, 1.5, ['#0c0a0c', '#1c2226', '#2e3a40'], { bias: 0.3, rim: false });   // the throat
  for (const [x, y] of [[4, 21], [19, 20], [8, 23], [16, 23]]) PF.px(p, x, y, '#d8c040');   // sulfur stains
  for (const [x, y, r] of [[12, 15, 3.4], [10.6, 10.6, 3.6], [13.2, 6, 3.4], [11.4, 2.6, 2.3]])   // the steam, billowing up
    PF.ellipse(p, x, y, r, r * 0.85, ['#8aa2ae', '#bcd0da', '#e4f0f4', '#ffffff'], { bias: 0.62, rim: false });
  return PF.outline(p, { color: '#140a08' });
}
function mkHotSpring() {   // Горячий источник: a pool of turquoise water in the snow, stones with snow caps round it, steam over it
  const p = PF.create(26, 24);
  PF.ellipse(p, 13, 18.5, 12.4, 5, ['#9aa8c4', '#c2cee4', '#e4ecf8', '#ffffff'], { bias: 0.35 });   // the snowbank round it
  PF.ellipse(p, 13, 18.5, 9.4, 3.6, ['#2a3040', '#3c4456'], { bias: 0.4, rim: false });   // wet dark earth at the lip
  PF.ellipse(p, 13, 18.4, 7.8, 2.8, ['#1a5a70', '#1f6f86', '#2f9eac', '#5fd0cc'], { bias: 0.55, rim: false });   // the water
  PF.px(p, 11, 18, '#c8f6f0'); PF.px(p, 12, 18, '#c8f6f0'); PF.px(p, 15, 19, '#c8f6f0');
  for (const [x, y] of [[4, 18], [6, 21], [21, 17], [20, 21], [9, 15], [17, 15]]) {   // stones with snow on top
    PF.px(p, x, y, '#4c5266'); PF.px(p, x + 1, y, '#4c5266'); PF.px(p, x, y - 1, '#ffffff');
  }
  for (const [x, y, r] of [[13, 12.5, 3], [11.4, 8.4, 3.3], [14.2, 4.4, 3], [12, 1.6, 1.6]])   // steam curling up
    PF.ellipse(p, x, y, r, r * 0.8, ['#a8bccc', '#d0dee8', '#eef6fa', '#ffffff'], { bias: 0.62, rim: false });
  return PF.outline(p, { color: '#14243a' });
}
function mkPine() {
  const p = PF.create(17, 24);
  PF.box(p, 7, 18, 3, 5, R.wood, { r: 0.5 });
  for (const [y, w] of [[17.5, 7.5], [12.5, 6], [7.5, 4.4]]) {
    PF.poly(p, [[8.5 - w, y + 1], [8.5, y - 7], [8.5 + w, y + 1]], R.pine, { vShade: -0.5 });
    PF.poly(p, [[8.5 - w * 0.75, y - 1.2], [8.5, y - 7], [8.5 + w * 0.5, y - 2.4]], R.snow.slice(2), { rim: false });
  }
  PF.px(p, 8, 2, '#ffffff');
  PF.ellipse(p, 8.5, 22.5, 5, 1.3, R.snow.slice(2), { rim: false });
  return PF.outline(p, { color: '#14243a' });
}
function mkSnowStump() {
  const p = mkStump();
  PF.ellipse(p, 8, 3.6, 6.2, 2.4, R.snow.slice(2), { rim: false });
  PF.px(p, 5, 3, '#ffffff'); PF.px(p, 6, 3, '#ffffff');
  return p;
}
function mkDrift(v) {
  const p = PF.create(44, 20);
  const ramp = v ? ['#b3c3e0', '#bccbe6'] : ['#8e9fc2', '#95a6c8'];
  const n = (x, y) => (Math.sin(x * 1.7 + y * 3.1 + v) + Math.sin(x * 0.6 - y * 1.3)) * 0.06;
  PF.ellipse(p, 22, 10, 21, 9, ramp, { rim: false, dither: 0, flat: 0,
    clip: (x, y) => Math.hypot((x - 22) / 21, (y - 10) / 9) < 0.9 + n(x, y) });
  PF.ellipse(p, 20, 9, 12, 5, ramp, { rim: false, dither: 0, flat: 1,
    clip: (x, y) => Math.hypot((x - 20) / 12, (y - 9) / 5) < 0.85 + n(y, x) });
  return p;
}

// ---------- Ash wastes ----------

function mkCinder(f) {
  const p = PF.create(18, 19);
  const sq = [0, 0.08, 0.16, 0.06][f], fl = [0, 1, 0, -1][f];
  const rx = 6.4 * (1 + sq), ry = 5.6 * (1 - sq), cx = 9, cy = 18 - ry;
  const clip = (x, y) => y <= 17;
  // a flame licks from the top
  const top = cy - ry;
  PF.poly(p, [[cx - 3, top + 3], [cx - 0.5 + fl * 0.6, top - 4.5], [cx + 2.5, top + 3]], R.lava, { rim: false, flat: 0.7 });
  PF.poly(p, [[cx - 1.5, top + 3], [cx + 0.2 + fl * 0.4, top - 1.5], [cx + 1.5, top + 3]], R.lava.slice(3), { rim: false });
  // charred lump with a knob on the back
  PF.ellipse(p, cx, cy + 0.5, rx, ry + 0.5, R.ash.slice(0, 4), { clip, bias: 0.45 });
  PF.ellipse(p, cx - 4.2, cy + 1.8, 2.6, 2.4, R.ash.slice(0, 4), { clip });
  // glowing cracks
  for (const [x0, y0, x1, y1] of [[-5, 1, -2, 3], [-2, 3, 0, 2], [2, -3, 4, 0], [1, 4, 4, 3]]) PF.line(p, cx + x0, cy + y0, cx + x1, cy + y1, R.lava[2]);
  PF.px(p, cx - 2, cy + 3, R.lava[3]); PF.px(p, cx + 3, cy - 1, R.lava[3]);
  // ember eyes, looking right
  const ey = Math.round(cy - 1);
  for (const ex of [cx, cx + 3]) { PF.px(p, ex, ey, R.lava[3]); PF.px(p, ex + 1, ey, R.lava[4]); PF.px(p, ex, ey + 1, R.lava[2]); PF.px(p, ex + 1, ey + 1, R.lava[3]); }
  return PF.outline(p, { ink: '#0e0608', amount: 0.75 });
}

function mkBeetle(f) {
  const p = PF.create(23, 16);
  const ph = f / 4 * Math.PI * 2, b = f % 2 ? 0 : 1;
  // legs scuttle in a ripple, far side darker
  for (let i = 0; i < 3; i++) {
    const x = 6 + i * 4.5, sw = Math.sin(ph + i * 2.1) * 1.4;
    PF.line(p, x + 1, 9 + b, x + 2 - sw, 13, R.chitin[0]);
    PF.line(p, x, 10 + b, x - 1.5 + sw, 14.5, R.chitin[2]);
  }
  // shell split by a glowing seam
  PF.ellipse(p, 10, 7.5 + b, 8, 5, R.chitin, { bias: 0.5 });
  PF.line(p, 3.5, 6.5 + b, 16, 6.5 + b, R.lava[2]);
  PF.px(p, 10, 6.5 + b, R.lava[3]); PF.px(p, 14, 6.5 + b, R.lava[3]);
  for (const [x, y] of [[7, 4], [12, 4.5], [9, 9], [13, 9]]) PF.px(p, x, y + b, R.lava[2]);
  PF.px(p, 8, 3 + b, R.chitin[4]); PF.px(p, 9, 3 + b, R.chitin[4]);
  // head, ember eye, mandibles, feelers
  PF.ellipse(p, 18, 8 + b, 2.8, 2.6, R.chitin.slice(0, 4));
  PF.px(p, 19, 7 + b, R.lava[4]);
  PF.line(p, 20, 9 + b, 21.5, 10 + b, R.chitin[3]); PF.line(p, 20, 10 + b, 21, 11.5 + b, R.chitin[3]);
  PF.line(p, 19, 6 + b, 21.5, 1.5 + b, R.chitin[2]); PF.line(p, 18, 6 + b, 19, 2 + b, R.chitin[1]);
  return PF.outline(p, { ink: '#0c0606' });
}

// Огненная саламандра: a long lizard low to the ground, dark red with glowing orange blotches, a warm belly and a crest of
// small flames along its back that flicker; the tail swishes and the sprawled legs paddle in turn
const SALA = ['#1e0806', '#4a120a', '#7e2210', '#b23a16', '#d8622a'];
// Пепельная наседка: a squat, round ash-scaled creature with a glowing craw, a crest of flame-tipped feathers, a stumpy
// beaked head and a fan of smoky tail feathers; she waddles on short legs. Squatting, she sinks down, lifts her tail
// and a glowing egg shows under it
const ASHSCALE = ['#120a0e', '#261a20', '#3e2e32', '#62504c', '#9a8676'];
function mkBrooder(f, pose) {
  const p = PF.create(23, 21), squat = pose === 'squat', ph = f / 4 * Math.PI * 2;
  const b = squat ? 2 : (f % 2 ? 1 : 0), sw = squat ? 0 : Math.sin(ph) * 1.3;
  // the tail: a fan of smoky feathers behind, raised high while she lays
  for (const [dx, dy, c] of [[0, 0, 2], [-1.2, 1.6, 1], [1.2, -1.4, 3]]) PF.capsule(p, 6 + dx * 0.3, 10 + b, 2.2 + dx - (squat ? 0.6 : 0), (squat ? 2.4 : 5.4) + dy + b, 1.4, 0.8, ASHSCALE.slice(c - 1 > 0 ? c - 1 : 0, c + 2));
  if (!squat) {   // stubby legs, stepping in turn
    PF.capsule(p, 9 + sw, 16.5, 8.6 + sw, 19.4, 1.2, 1, ASHSCALE.slice(0, 3)); PF.capsule(p, 14 - sw, 16.5, 14.4 - sw, 19.4, 1.2, 1, ASHSCALE.slice(1, 4));
    PF.line(p, 7.6 + sw, 19.6, 10 + sw, 19.6, ASHSCALE[0]); PF.line(p, 13.4 - sw, 19.6, 15.8 - sw, 19.6, ASHSCALE[1]);
  } else {   // her egg glowing under the tail
    PF.ellipse(p, 6.2, 17.6, 2.2, 2.4, R.ember.slice(1, 5), { bias: 0.4 }); PF.px(p, 5.6, 16.6, R.ember[4]);
  }
  // the round body, scaled; a hot craw glowing through on the breast
  PF.ellipse(p, 11.6, 12.2 + b, 7.4, 5.6 - (squat ? 0.4 : 0), ASHSCALE, { bias: 0.5 });
  for (const [x, y] of [[8, 9.6], [10.6, 8.8], [13.4, 9.2], [6.8, 12.4], [9.4, 12], [12, 12.2], [8.4, 14.8], [11, 15]]) {   // scallops of scale
    PF.px(p, x, y + b, ASHSCALE[4]); PF.px(p, x + 1, y + 0.6 + b, ASHSCALE[3]); PF.px(p, x - 1, y + 0.6 + b, ASHSCALE[3]); PF.px(p, x, y + 1.2 + b, ASHSCALE[1]);
  }
  for (let x = 7; x <= 16; x++) PF.px(p, x, 17.2 + b - (squat ? 0.4 : 0) - Math.abs(x - 11.5) * 0.18, x % 3 ? R.ember[0] : R.ember[1]);   // her underside lit by the craw
  PF.ellipse(p, 15.4, 13.4 + b, 2.8, 3.2, R.ember.slice(0, 4), { bias: 0.35 });
  PF.px(p, 15.8, 12.6 + b, R.ember[4]); PF.px(p, 14.4, 14.6 + b, R.ember[1]);
  // a stumpy neck and head with a hooked beak and an ember eye
  PF.capsule(p, 16.4, 9.6 + b, 18, 6.6 + b, 2, 1.8, ASHSCALE.slice(1, 5));
  PF.ellipse(p, 18.4, 5.4 + b, 2.7, 2.4, ASHSCALE.slice(1, 5), { bias: 0.45 });
  PF.poly(p, [[20.4, 4.4 + b], [22.8, 5.6 + b], [21.8, 7 + b], [20.4, 6.6 + b]], R.bone.slice(0, 4), { flat: 0.6 });
  PF.px(p, 18.6, 4.6 + b, '#1a0806'); PF.px(p, 19.4, 4.6 + b, squat ? '#fff3b8' : '#ffc54a'); PF.px(p, 19.4, 5.4 + b, R.ember[1]);
  // the crest: flame-tipped feathers along the head and nape, flickering
  for (const [x, y, hgt] of [[16.4, 3.6, 2.6], [17.6, 2.6, 3.2], [18.8, 2.4, 2.8], [15.4, 5.2, 2]]) {
    const fl = (f + Math.round(x)) % 2 ? 0.6 : 0;
    PF.line(p, x, y + b, x - 0.6, y - hgt - fl + b, R.ember[1]); PF.px(p, x - 0.6, y - hgt - fl + b, R.ember[3]);
  }
  // a wisp of smoke off the crest
  PF.px(p, 15.6 - (f % 2), 0.6 + b, ASHSCALE[3]);
  return PF.outline(p, { color: '#0c0608' });
}
// Жаркое яйцо: a pale, ash-speckled shell warm from inside, the heat glowing through cracks; frames 0..2 as it nears hatching
const EGGSHELL = ['#4a2e26', '#8a5e4a', '#c89a78', '#ecd2b0', '#fff0dc'];
function mkEmberEgg(f) {
  const p = PF.create(10, 12), k = f % 3;
  PF.ellipse(p, 5, 6.8, 3.9, 4.9, EGGSHELL, { bias: 0.42 });
  for (const [x, y] of [[3.4, 7.6], [6.4, 9.2], [6.6, 5.4], [4.2, 10]]) PF.px(p, x, y, EGGSHELL[1]);   // flecks of soot
  PF.px(p, 3.6, 4.2, EGGSHELL[4]);
  const hot = k === 0 ? R.ember[1] : k === 1 ? R.ember[2] : R.ember[3];
  PF.line(p, 2.4, 7, 4.4, 8.2, hot); PF.line(p, 4.4, 8.2, 6.4, 7, hot);
  if (k >= 1) { PF.line(p, 6.4, 7, 7.8, 8, R.ember[2]); PF.line(p, 4.6, 3.2, 5.4, 5.2, R.ember[1]); PF.px(p, 5.4, 5.2, R.ember[2]); }
  if (k >= 2) {
    PF.line(p, 1.8, 6.6, 2.4, 7, R.ember[3]); PF.line(p, 5.4, 5.2, 7.2, 4.6, R.ember[3]); PF.line(p, 3.6, 9.6, 5.2, 10.2, R.ember[2]);
    PF.px(p, 4.4, 8.2, R.ember[4]); PF.px(p, 6.4, 7, R.ember[4]); PF.px(p, 5.4, 5.2, R.ember[4]);
  }
  return PF.outline(p, { color: '#1a0c08' });
}
// Жаробрюх: a round, bloated ash beast on four stubby legs, its charred hide cracked by the heat inside: embers glow
// through a web of cracks over its belly, two ember eyes and a jagged glowing maw in front, a stub of a vent smoking on
// its back. Faces right. `swell` 1..3: puffing up before it bursts, the hide stretched thin, the cracks white-hot
const BLOATHIDE = ['#0a0507', '#180c10', '#261619', '#382325', '#523632'];
function mkBloater(f, swell = 0) {
  const W = swell ? 25 : 17, H = swell ? 22 : 15, p = PF.create(W, H), k = 1 + swell * 0.16;
  const step = f % 4, b = swell ? 0 : (step % 2 ? 1 : 0), sw = swell ? 0 : Math.sin(step / 4 * Math.PI * 2) * 0.9;
  const rx = 7 * k, ry = 5.6 * k, cx = W / 2 - 0.4, cy = H - 1.8 - ry - (swell ? 0.4 : 0.6) + b * 0.5;
  // two stubby legs showing under the belly, waddling in turn (squashed away under it once swollen)
  if (swell < 2) for (const [x, ph] of [[cx - 3.4, 1], [cx + 3, -1]]) {
    PF.capsule(p, x + sw * ph * 0.5, cy + ry * 0.55, x + sw * ph, H - 1.4, 1.3, 1.1, BLOATHIDE.slice(0, 3));
    PF.line(p, x + sw * ph - 1, H - 1, x + sw * ph + 1.2, H - 1, BLOATHIDE[0]);
  }
  // the hide: charred, stretched thin over the heat (redder as it swells)
  const hide = swell ? ['#140608', swell > 1 ? '#3e140e' : '#2c1212', swell > 1 ? '#6a2414' : '#46201a', swell > 2 ? '#9a3a18' : '#683426', swell > 2 ? '#c8642a' : '#8a5038'] : BLOATHIDE;
  PF.ellipse(p, cx, cy, rx, ry, hide, { bias: 0.42 });
  // a web of cracks over the belly and flank, glowing; brighter, and more of them, as it swells
  const hot = R.ember, lvl = Math.min(4, 1 + swell), jit = (f % 2) * 0.3;
  const cracks = [[[-0.75, -0.1], [-0.5, 0.15], [-0.6, 0.45]], [[-0.25, -0.55], [-0.1, -0.2], [-0.3, 0.1], [-0.05, 0.45]],
                  [[0.2, -0.3], [0.35, 0.05], [0.15, 0.35], [0.35, 0.6]], [[-0.55, -0.45], [-0.35, -0.3]], [[0.05, 0.1], [0.3, 0.1]]];
  cracks.forEach((c, i) => {
    if (!swell && i > 2) return;
    for (let j = 1; j < c.length; j++) {
      const [x0, y0] = c[j - 1], [x1, y1] = c[j];
      PF.line(p, cx + x0 * rx, cy + y0 * ry + jit, cx + x1 * rx, cy + y1 * ry + jit, hot[Math.max(1, lvl - (j % 2))]);
    }
    const [xe, ye] = c[c.length - 1]; PF.px(p, cx + xe * rx, cy + ye * ry, hot[lvl]);
  });
  // a hot underside, lit from within
  for (let x = Math.ceil(cx - rx * 0.7); x <= cx + rx * 0.6; x++) PF.px(p, x, cy + ry - 0.6 - Math.abs(x - cx) * 0.12, x % 2 ? hot[Math.max(0, lvl - 2)] : hot[Math.max(0, lvl - 1)]);
  // the face, in front: two ember eyes, a jagged maw glowing, wider as it swells
  const fx = cx + rx * 0.62, ey = cy - ry * 0.28;
  PF.px(p, fx - 1, ey, '#1a0604'); PF.px(p, fx, ey, swell > 2 ? '#fff3b8' : '#ffc54a');
  PF.px(p, fx + 2, ey + 0.4, '#1a0604'); PF.px(p, fx + 3, ey + 0.4, swell > 2 ? '#fff3b8' : '#ffc54a');
  const my = cy + ry * 0.18, mw = 4 + swell;
  for (let i = 0; i <= mw; i++) {
    const x = fx - 2 + i * 1.05, y = my + (i % 2 ? 0.8 : 0) - i * 0.12;
    PF.px(p, x, y, '#1a0604'); PF.px(p, x, y + 1, hot[Math.min(4, lvl + (i % 2))]);
  }
  // the vent stub on its back, an ember in its throat; a curl of smoke off it
  const vx = cx - rx * 0.3, vy = cy - ry * 0.9;
  PF.ellipse(p, vx, vy, 1.8, 1.2, hide.slice(1, 4), { bias: 0.4 });
  PF.px(p, vx, vy - 0.6, hot[lvl]); PF.px(p, vx - 1, vy - 0.6, hot[Math.max(1, lvl - 1)]);
  PF.px(p, vx - 1 - (f % 2), vy - 2.4, '#5c4a48'); PF.px(p, vx - 0.4 + (f % 2), vy - 3.6, '#7a6a66');
  return PF.outline(p, { color: '#0c0608' });
}
function mkSalamander(f) {
  const p = PF.create(26, 13);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.3, tail = Math.sin(ph + 1) * 1.2;
  PF.capsule(p, 10, 8, 9 - sw, 11.5, 0.9, 0.8, SALA.slice(0, 3));    // far legs
  PF.capsule(p, 17, 8, 18 + sw, 11.5, 0.9, 0.8, SALA.slice(0, 3));
  PF.capsule(p, 1.5, 6.5 + tail, 6, 7.5 + tail * 0.4, 0.6, 1.2, SALA.slice(1, 4));   // the tail, thin at the tip
  PF.capsule(p, 5.5, 7.5 + tail * 0.4, 10, 8, 1.2, 1.9, SALA.slice(1, 4));
  PF.ellipse(p, 13.5, 7.5, 5.6, 2.6, SALA.slice(1), { bias: 0.35 });   // body
  PF.line(p, 10, 9.5, 17, 9.5, '#e08a40');   // warm belly
  PF.ellipse(p, 20.5, 7, 3.2, 2.2, SALA.slice(1), { bias: 0.3 });   // head and snout
  PF.px(p, 23, 7, SALA[3]); PF.px(p, 24, 7, SALA[2]); PF.px(p, 23, 8, SALA[2]);
  PF.px(p, 21, 6, '#ffe890'); PF.px(p, 22, 6, '#1a0604');   // a bright eye
  PF.line(p, 22, 8.5, 24, 8.5, '#140402');   // the mouth line
  for (const [x, y] of [[11, 7], [14, 8], [16, 6.5], [8, 7.5], [19, 8], [4, 7]]) PF.px(p, x, Math.round(y + (x < 7 ? tail * 0.6 : 0)), '#ff8a2a');   // glowing blotches
  const crest = [[9, 5], [11, 4.5], [13, 4.5], [15, 4.5], [17, 5], [19, 4.5]];   // flames along the back, lit in turn
  crest.forEach(([x, y], i) => {
    const hi = (i + f) % 3 === 0;
    PF.px(p, x, Math.round(y), R.lava[hi ? 4 : 3]);
    PF.px(p, x, Math.round(y) - 1, hi ? R.lava[3] : R.lava[2]);
    if (hi) PF.px(p, x, Math.round(y) - 2, R.lava[2]);
  });
  PF.capsule(p, 12, 9, 11 + sw, 12, 1, 0.9, SALA.slice(0, 4));   // near legs
  PF.capsule(p, 18.5, 9, 19.5 - sw, 12, 1, 0.9, SALA.slice(0, 4));
  return PF.outline(p, { ink: '#0c0606' });
}

function mkImp(f) {
  const p = PF.create(23, 25);
  const w = [-2, 0, 2, 0][f], bob = f === 2 ? 1 : 0;
  const cx = 10, cy = 13 + bob;
  // leathery wings
  for (const sgn of [-1, 1]) {
    const X = x => cx + sgn * x;
    PF.poly(p, [[X(2), cy - 2], [X(9), cy - 8 + w], [X(8.5), cy - 2 + w * 0.5], [X(6.5), cy - 3], [X(4.5), cy + 1]], R.wing, { vShade: 0.6 });
    PF.line(p, X(2), cy - 2, X(9), cy - 8 + w, R.imp[0]);
  }
  // tail with an arrow tip
  PF.line(p, cx - 2, cy + 5, cx - 6, cy + 8, R.imp[1]);
  PF.poly(p, [[cx - 8, cy + 7], [cx - 6.5, cy + 10], [cx - 5, cy + 7.5]], R.imp);
  // body and dangling legs
  PF.ellipse(p, cx, cy + 2, 3.6, 4.2, R.imp, { bias: 0.5 });
  PF.line(p, cx - 1.5, cy + 5.5, cx - 2.2, cy + 9, R.imp[1]); PF.line(p, cx + 1.5, cy + 5.5, cx + 2, cy + 9, R.imp[2]);
  // head with horns
  PF.ellipse(p, cx + 0.5, cy - 4, 3.8, 3.4, R.imp, { bias: 0.52 });
  PF.poly(p, [[cx - 2.5, cy - 6], [cx - 4, cy - 10.5], [cx - 1, cy - 6.8]], R.bone);
  PF.poly(p, [[cx + 2, cy - 6.8], [cx + 4.5, cy - 10.5], [cx + 3.8, cy - 5.6]], R.bone);
  // ember eyes and a toothy grin
  PF.px(p, cx + 1, cy - 4, R.lava[4]); PF.px(p, cx + 3, cy - 4, R.lava[4]);
  PF.line(p, cx + 0.5, cy - 2, cx + 3.2, cy - 2, R.imp[0]); PF.px(p, cx + 2, cy - 1.6, R.bone[4]);
  // arm holding a fireball (it flares before each throw)
  PF.line(p, cx + 2, cy + 1, cx + 5, cy - 1, R.imp[2]);
  PF.ellipse(p, cx + 6.8, cy - 2.6, 2.3, 2.3, R.lava, { rim: false, bias: 0.6 });
  PF.px(p, cx + 6, cy - 3, R.lava[4]);
  return PF.outline(p, { ink: '#14060a' });
}

function mkAshTuft(v) {
  const p = PF.create(11, 8);
  const blades = [[[2, 7], [0, 2]], [[4, 7], [3, 0]], [[5, 7], [6, 1]], [[7, 7], [9, 2]], [[6, 7], [8, 4]], [[3, 7], [1, 4]]];
  blades.slice(0, 4 + v).forEach(([[x0, y0], [x1, y1]], i) => PF.line(p, x0, y0, x1, y1, R.ash[3 + (i % 2)]));
  PF.line(p, 2, 7, 7, 7, R.ash[1]);
  if (v === 1) PF.px(p, 3, 0, R.lava[3]);   // a stray ember
  return p;
}
function mkEmberRock(v) {
  const p = PF.create(14, 10);
  PF.ellipse(p, 6.5, 6, v ? 5.5 : 4.6, v ? 3.5 : 3, R.ash);
  if (v) PF.ellipse(p, 11, 7.2, 2.4, 1.8, R.ash);
  PF.line(p, 4, 4, 6, 6, R.lava[2]); PF.line(p, 6, 6, 9, 5, R.lava[2]); PF.px(p, 6, 6, R.lava[3]);
  if (v) PF.px(p, 11, 7, R.lava[3]);
  return PF.outline(p, { color: '#140c10' });
}
function mkObsidian() {
  const p = PF.create(13, 13);
  PF.poly(p, [[1.5, 12], [3.5, 6], [6, 12]], R.obsid, { sideShade: -0.8 });
  PF.poly(p, [[4, 12], [7, 1.5], [9.5, 12]], R.obsid, { sideShade: -0.8 });
  PF.poly(p, [[8.5, 12], [10.5, 7], [12, 12]], R.obsid, { sideShade: -0.8 });
  PF.line(p, 6.5, 3, 5.5, 9, R.obsid[4]); PF.px(p, 3, 8, R.obsid[3]);
  PF.line(p, 1, 12, 12, 12, R.ash[2]);
  return PF.outline(p, { color: '#08060c' });
}
function mkCharStump() {
  const p = PF.create(16, 12);
  PF.box(p, 2, 4, 12, 7, R.ash.slice(0, 4), { r: 2 });
  PF.ellipse(p, 8, 4, 6, 2.6, ['#2a2024', '#3a2e30'], { flat: 0.5 });
  PF.ellipse(p, 8, 4, 3.4, 1.3, R.lava.slice(1, 3), { flat: 0.5, rim: false });
  PF.px(p, 8, 4, R.lava[3]);
  PF.line(p, 1, 11, 4, 9, R.ash[2]); PF.line(p, 15, 11, 12, 9, R.ash[1]);
  PF.line(p, 5, 6, 5, 9, R.ash[0]); PF.line(p, 10, 6, 11, 9, R.ash[0]);
  return PF.outline(p, { color: '#140c10' });
}
// cracked crust over magma: the patch decor of the wastes, it glows at night
function mkLavaPool(v) {
  const p = PF.create(44, 20);
  const n = (x, y) => (Math.sin(x * 1.7 + y * 3.1 + v) + Math.sin(x * 0.6 - y * 1.3)) * 0.06;
  PF.ellipse(p, 22, 10, 21, 9, ['#2a2024', '#30252a'], { rim: false, dither: 0, flat: 0,
    clip: (x, y) => Math.hypot((x - 22) / 21, (y - 10) / 9) < 0.9 + n(x, y) });
  if (v) PF.ellipse(p, 21, 10, 8, 3.6, R.lava, { rim: false, flat: 0.55, clip: (x, y) => Math.hypot((x - 21) / 8, (y - 10) / 3.6) < 0.85 + n(y, x) * 2 });
  const veins = [[6, 9, 14, 11], [14, 11, 19, 8], [25, 12, 33, 10], [33, 10, 38, 12], [18, 4, 24, 6], [10, 14, 16, 15]];
  for (const [x0, y0, x1, y1] of veins) PF.line(p, x0, y0, x1, y1, R.lava[1]);
  for (const [x, y] of [[14, 11], [33, 10], [21, 5], [12, 14]]) PF.px(p, x, y, R.lava[3]);
  return p;
}

// ---------- Хрустальные копи (mines) ----------
const CRYST = ['#2a1650', '#5a34a8', '#9a72e8', '#d4c0ff', '#ffffff'];
const CAVE = ['#14121c', '#24212f', '#363244', '#4c475e', '#6a6480'];
// a few violet crystals growing out of a point, pointing up and outwards
function crystalTuft(p, x, y, size, n = 3, seed = 0) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.5 + Math.sin(seed + i * 2.3) * 0.12, L = size * (i === (n >> 1) ? 1 : 0.62 + 0.1 * (i % 2)), w = Math.max(1.6, size * 0.24);
    const ux = Math.cos(a), uy = Math.sin(a), nx = -uy * w, ny = ux * w, sh = L * 0.62;
    PF.poly(p, [[x - nx, y - ny], [x + ux * sh - nx, y + uy * sh - ny], [x + ux * L, y + uy * L], [x + ux * sh + nx, y + uy * sh + ny], [x + nx, y + ny]], CRYST.slice(0, 4), { sideShade: -1, bias: 0.25 });
    PF.line(p, Math.round(x + ux * L * 0.15 - nx * 0.4), Math.round(y + uy * L * 0.15 - ny * 0.4), Math.round(x + ux * sh - nx * 0.4), Math.round(y + uy * sh - ny * 0.4), CRYST[3]);   // the lit face
    PF.px(p, Math.round(x + ux * (L - 1)), Math.round(y + uy * (L - 1)), CRYST[4]);   // a glint at the tip
  }
}
// Осколыш: a little stone crawler with violet crystals growing out of its back; it scuttles on six thin legs
function mkShardling(f) {
  const p = PF.create(18, 14);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.2, b = f % 2 ? 0.5 : 0;
  for (const [x, s2] of [[5, 1], [8.5, -1], [12, 1]]) PF.line(p, x, 10 + b, x - 1.5 + s2 * sw, 13, CAVE[1]);   // far legs
  PF.ellipse(p, 9, 9.6 + b, 6.2, 3.2, CAVE, { bias: 0.3 });
  crystalTuft(p, 8.4, 8.4 + b, 7.5, 3, f * 0.3);
  PF.ellipse(p, 14.2, 9.8 + b, 2.4, 2, CAVE, { bias: 0.35 });   // the head
  PF.px(p, 15.4, 9.4 + b, CRYST[3]); PF.px(p, 14.2, 9.2 + b, CRYST[2]);   // eyes catch the crystal light
  for (const [x, s2] of [[6, -1], [9.5, 1], [13, -1]]) PF.line(p, x, 11.5 + b, x + 1.5 + s2 * sw, 13.5, CAVE[3]);   // near legs
  return PF.outline(p, { color: '#08060c' });
}
// Жильный многоног: a chain of dark teal plates with cyan veins glowing in the seams and a crystal spine on each; seen from
// the side, the head (mandibles forward, feelers swept up) leads to the right, the parts carry two pairs of thin legs each
const VEIN = ['#0a1214', '#14262a', '#20403e', '#326056', '#4c8676'], VGLOW = ['#1f8a96', '#56d8e2', '#c6faff'];
function crawlerLegs(p, xs, y, f, far) {
  const sw = [1, 0.3, -1, -0.3][f];
  xs.forEach((x, i) => { const k = (i % 2 ? sw : -sw) * 1.1; PF.line(p, x, y, x - 0.8 + k, y + 3, far ? VEIN[1] : VEIN[3]); });
}
function mkCrawlerSeg(f) {
  const p = PF.create(14, 12), b = f % 2 ? 0.4 : 0;
  crawlerLegs(p, [4.5, 9.5], 8.4 + b, f, true);
  PF.ellipse(p, 7, 6.6 + b, 5.4, 3.4, VEIN, { bias: 0.35 });   // the plate
  PF.line(p, 7, 4 + b, 7, 9 + b, VEIN[2]);   // a ridge across it
  PF.line(p, 2.6, 8.6 + b, 11.4, 8.6 + b, VEIN[1]);   // its lower rim
  PF.line(p, 11.2, 5 + b, 11.8, 8 + b, VGLOW[0]); PF.px(p, 11.4, 6 + b, VGLOW[1]);   // the glowing seam to the part ahead
  PF.poly(p, [[5, 4.4 + b], [6, 0.8 + b], [7, 4.2 + b]], CRYST.slice(1, 4), { sideShade: -1 }); PF.px(p, 6, 1.6 + b, CRYST[4]);   // a crystal spine
  crawlerLegs(p, [5.5, 10.5], 9 + b, (f + 2) % 4, false);
  return PF.outline(p, { color: '#05090a' });
}
function mkCrawler(f) {
  const p = PF.create(17, 13), b = f % 2 ? 0.4 : 0, m = [0, 0.6, 1, 0.6][f];
  crawlerLegs(p, [4.5, 9], 9.4 + b, f, true);
  PF.line(p, 12.4, 6 + b, 14, 2.4 + b, VEIN[3]); PF.line(p, 14, 2.4 + b, 16, 1.4 + b, VEIN[4]);   // a feeler swept forward
  PF.ellipse(p, 7, 7.6 + b, 5.8, 3.8, VEIN, { bias: 0.35 });   // the head plate, broader than the parts
  PF.line(p, 2.4, 9.8 + b, 11, 9.8 + b, VEIN[1]);
  PF.ellipse(p, 12, 8.2 + b, 2.8, 2.6, VEIN, { bias: 0.4 });   // the snout
  PF.px(p, 12.4, 7.2 + b, VGLOW[2]); PF.px(p, 13.4, 7.6 + b, VGLOW[1]);   // eyes glow like the veins
  PF.line(p, 14, 9.6 + b, 16, 9.2 + b - m, '#d8eee6'); PF.line(p, 14, 10.6 + b, 16, 11.2 + b + m * 0.6, '#a8c8bc');   // pale mandibles open and close
  PF.poly(p, [[4.6, 4.8 + b], [5.8, 0.8 + b], [7, 4.6 + b]], CRYST.slice(1, 4), { sideShade: -1 }); PF.px(p, 5.8, 1.6 + b, CRYST[4]);
  crawlerLegs(p, [6, 10.5], 10 + b, (f + 2) % 4, false);
  return PF.outline(p, { color: '#05090a' });
}
// Мёртвый рудокоп: a skeleton miner in a dented helmet with its lamp still lit, a torn leather apron, a pick over his shoulder
// Передразница (Crystal mines): a mine-village girl gone to rose quartz: a crown of points, a braid with a ribbon over her shoulder, a
// faceted bell of a sarafan. 0–1 skipping along with her hands on her hips, 2 the curtsy, 3–4 out of breath after the dance
const MIMEQ = ['#3a1440', '#7a2f78', '#bb5aa8', '#ee98cc', '#ffd0e6', '#ffffff'];
function mkMime(f) {
  const p = PF.create(23, 27), Q = MIMEQ, bow = f === 2, puff = f > 2, b = bow ? 5 : puff ? 3 + (f - 3) : f % 2, lean = puff ? 1.6 : 0, sw = f === 1 ? 1 : f === 0 ? -1 : 0;
  const FACE = ['#a8608c', '#e4a4c4', '#fbd6e6', '#fff2f8'], x0 = 11, hem = 24.6, wd = bow ? 10 : 7.4;
  // little boots under the hem
  if (!bow) for (const e of [-1, 1]) PF.capsule(p, x0 + e * 2.4, 22, x0 + e * 2.4 + (e === sw ? e * 0.8 : 0), 25.2 - (e === sw ? 1.2 : 0), 1.2, 1.3, Q.slice(0, 3));
  // the sarafan: facets, each its own flat shade, lit from the left
  const top = 13.4 + b, n = 6, cols = [Q[4], Q[3], Q[5], Q[3], Q[2], Q[1]];
  for (let i = 0; i < n; i++) {
    const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1, a = [x0 + lean + u0 * 2.6, top], c = [x0 + lean + u1 * 2.6, top], sk = sw * 0.8, y0 = hem - Math.abs(u0) * 1.4, y1 = hem - Math.abs(u1) * 1.4;
    PF.poly(p, [a, c, [x0 + u1 * wd + sk, y1], [x0 + u0 * wd + sk, y0]], [cols[i], cols[i]], { rim: false });
  }
  for (let i = 1; i < n; i++) { const u = i / n * 2 - 1; PF.line(p, x0 + lean + u * 2.6, top + 1, x0 + u * wd + sw * 0.8, hem - Math.abs(u) * 1.4, i === 2 || i === 3 ? '#ffffff' : Q[2]); }
  for (let x = -wd; x <= wd; x += 1) PF.px(p, x0 + x + sw * 0.8, hem - Math.abs(x / wd) * 1.4, Math.round(x + 20) % 3 ? Q[4] : '#8ff0ff');   // the hem's band, aquamarine beads
  // bodice and sleeves; hands on her hips, holding the skirt out, or one on her knee
  PF.poly(p, [[x0 + lean - 2.8, top + 1.6], [x0 + lean - 2.4, top - 2.6], [x0 + lean + 2.4, top - 2.6], [x0 + lean + 2.8, top + 1.6]], Q.slice(1, 5));
  const el = bow ? [[-6, 3], [-9, 6.4]] : puff ? [[-4.4, 2.6], [-3, 7]] : [[-5.6, 1.6], [-2.8, 3.4]];
  for (const e of [-1, 1]) {
    const q = e > 0 && puff ? [[4.6, 1.8], [3, 5.6]] : el, sh = [x0 + lean + e * 2.4, top - 1.6], m = [x0 + lean + e * Math.abs(q[0][0]), top - 1.6 + q[0][1]], h = [x0 + lean + e * Math.abs(q[1][0]), top - 1.6 + q[1][1]];
    PF.capsule(p, sh[0], sh[1], m[0], m[1], 1.3, 1.1, Q.slice(2)); PF.capsule(p, m[0], m[1], h[0], h[1], 1, 0.9, FACE.slice(1));
  }
  // head: a round face, two dark eyes, a sly smile; hair parted under the crown, the braid over the near shoulder
  const hx = x0 + lean * 1.6, hy = 8.6 + b * 1.05;
  PF.ellipse(p, hx, hy - 0.2, 4.7, 4.3, Q.slice(0, 3));
  PF.ellipse(p, hx + 0.5, hy + 0.9, 3.5, 3, FACE.slice(1), { rim: false });
  for (const e of [-1, 1]) { const ex = hx + 0.7 + e * 1.6; if (puff) PF.line(p, ex - 0.5, hy + 0.9, ex + 0.5, hy + 0.9, '#7a2f78'); else { PF.px(p, ex, hy + 0.2, '#2a0c34'); PF.px(p, ex, hy + 1.2, '#2a0c34'); } }
  PF.px(p, hx + 0.6, hy + 2.8, '#b8306c'); PF.px(p, hx + 1.6, hy + 2.8, '#b8306c'); PF.px(p, hx + 2.5, hy + 2.1, '#b8306c');   // the sly smile, up at one corner
  const br = [[-3.4, 1.4], [-4.2, 3.6], [-3.6, 5.8], [-4.4, 8]];
  for (let i = 0; i < br.length; i++) PF.ellipse(p, hx + br[i][0] - sw * i * 0.25, hy + br[i][1], 1.5 - i * 0.12, 1.4, Q.slice(0, 4));
  PF.px(p, hx - 4.6 - sw * 0.8, hy + 9.4, '#8ff0ff'); PF.px(p, hx - 3.6 - sw * 0.8, hy + 9.8, '#8ff0ff'); PF.px(p, hx - 5.4 - sw * 0.8, hy + 10, '#8ff0ff');   // the ribbon
  // the crown: five points of clear crystal
  const CR = ['#1c6f96', '#46b8d8', '#a4f4ff', '#ffffff'];
  for (const [o, h] of [[-3.6, 1.6], [3.6, 1.6], [-1.9, 2.8], [1.9, 2.8], [0, 4.4]]) {
    const cx = Math.round(hx + o) + 0.5, cy = hy - 3.2 + Math.abs(o) * 0.35;
    PF.line(p, cx, cy - h, cx, cy + 0.6, CR[2]); PF.px(p, cx, cy - h, CR[3]); PF.px(p, cx + 1, cy, CR[0]); PF.px(p, cx + 1, cy - h * 0.5, CR[1]);
  }
  for (let x = -4; x <= 4; x++) PF.px(p, hx + x, hy - 2.4 + Math.abs(x) * 0.3, Math.abs(x) % 2 ? CR[1] : CR[2]);
  return PF.outline(p);
}

function mkMiner(f) {
  const p = PF.create(22, 29);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.6, b = f % 2 ? -1 : 0;
  for (const [hx, s2, tone] of [[8.4, -1, R.bone.slice(0, 4)], [11, 1, R.bone]]) {   // legs
    const kx = hx + s2 * sw * 0.5, fx = hx + s2 * sw;
    PF.capsule(p, hx, 20 + b, kx, 23.5, 0.8, 0.8, tone);
    PF.capsule(p, kx, 23.5, fx, 26.5, 0.7, 0.7, tone);
    PF.ellipse(p, fx + 0.8, 27.3, 1.7, 1, R.leather);   // old boots
  }
  // ribs under a torn leather apron
  PF.box(p, 7, 10.5 + b, 6.5, 9, R.bone.slice(0, 4), { r: 1.5 });
  for (const y of [12, 14, 16]) PF.line(p, 7.6, y + b, 12.8, y + b, R.bone[1]);
  PF.poly(p, [[7.2, 13.5 + b], [13.6, 13.5 + b], [14, 21 + b], [12.4, 19.6 + b], [10.6, 21.4 + b], [8.6, 19.8 + b], [6.8, 21 + b]], R.leather, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 7.2, 13.5 + b, 13.6, 13.5 + b, R.leather[3]);
  // the near arm carrying the pick, its head forward and down
  const pk = -sw * 0.3;
  PF.line(p, 13 + pk, 19.5 + b, 18 + pk, 9 + b, R.wood[2]); PF.line(p, 13.8 + pk, 19.8 + b, 18.8 + pk, 9.4 + b, R.wood[1]);
  PF.poly(p, [[14.4 + pk, 8.4 + b], [18.4 + pk, 7.4 + b], [21.4 + pk, 11.6 + b], [18.6 + pk, 9.2 + b]], R.steel.slice(0, 4), { bias: 0.4 });
  PF.capsule(p, 12.5, 11.5 + b, 15.2 + pk, 15.4 + b, 0.8, 0.7, R.bone);
  PF.ellipse(p, 15.6 + pk, 15.6 + b, 1.2, 1.1, R.bone);
  // the skull under the helmet, a lamp on its brim still burning
  PF.ellipse(p, 10.8, 7.2 + b, 3.4, 3.2, R.bone.slice(0, 4));
  PF.box(p, 9.6, 9 + b, 4.4, 2, R.bone.slice(0, 4), { r: 0.8 });
  PF.px(p, 11.2, 6.8 + b, R.void[0]); PF.px(p, 13.2, 6.8 + b, R.void[0]); PF.px(p, 13.2, 6.8 + b, CRYST[2]);
  const HELM = ['#2a2416', '#4e4226', '#7a6838', '#a8904e', '#d0b46a'];
  PF.ellipse(p, 10.4, 5 + b, 4.4, 3.6, HELM, { bias: 0.4, clip: (x, y) => y < 5.6 + b });
  PF.line(p, 5.4, 5.4 + b, 15.8, 5.4 + b, HELM[1]); PF.line(p, 6, 4.4 + b, 9, 2.4 + b, HELM[4]);
  PF.box(p, 13.6, 2.6 + b, 2.6, 2.6, HELM.slice(0, 3), { r: 0.6 });   // the lamp on the brim, still lit
  PF.px(p, 15.6, 3.6 + b, '#fff3b8'); PF.px(p, 16.4, 3.6 + b, '#ffd27a'); PF.px(p, 15.6, 2.8 + b, '#ffd27a');
  return PF.outline(p);
}
// Кварцевый звонарь: a stooped cave dweller in a hooded rag robe, quartz grown through the hump on his back, pale eyes
// in the hood; in his near hand a tuning fork of violet quartz on a stone haft, taller than he is. Frames 0-3 shuffle
// along, the fork upright; `tell` (ringerTell) has it raised over his head in both hands, its prongs ringing white
function mkRinger(f, tell) {
  const p = PF.create(22, 32);
  const ROBE = ['#241a16', '#43302a', '#674a38', '#8c6a4c', '#b08c62'], SK = ['#1e2230', '#3a4258', '#5c6882', '#8a98b4'];
  const ph = f / 4 * Math.PI * 2, sw = tell ? 0 : Math.sin(ph) * 1.3, b = tell ? 0 : (f % 2 ? 1 : 0);
  const fork = (cx, top, h, hot) => {   // two quartz prongs joined at a base, on a stone haft below
    PF.box(p, cx - 2.6, top, 1.8, h, CRYST.slice(hot ? 1 : 0, hot ? 5 : 4), { r: 0.6 });
    PF.box(p, cx + 0.8, top, 1.8, h, CRYST.slice(hot ? 1 : 0, hot ? 5 : 4), { r: 0.6 });
    PF.box(p, cx - 2.6, top + h - 1.4, 5.2, 2, CRYST.slice(0, 4), { r: 0.8 });
    PF.px(p, cx - 2, top, hot ? '#ffffff' : CRYST[3]); PF.px(p, cx + 1.4, top, hot ? '#ffffff' : CRYST[3]);
  };
  // the back arm
  if (tell) PF.capsule(p, 9.5, 15, 11, 8.5, 1.1, 1, SK.slice(0, 3));
  else PF.capsule(p, 9, 16 + b, 8 - sw * 0.4, 22 + b, 1.1, 1, SK.slice(0, 3));
  // bare grey feet under the hem
  PF.ellipse(p, 9.5 + sw, 30.4, 2, 1, SK.slice(0, 3)); PF.ellipse(p, 13.5 - sw, 30.4, 2.2, 1, SK);
  // the robe: hunched, hooded, its hem in rags
  PF.poly(p, [[7, 14 + b], [13.5, 12.5 + b], [16, 20 + b], [16.5, 28.5], [15, 30], [13.5, 28.6], [12, 30.2], [10.5, 28.6], [9, 30], [7.4, 28.4], [6, 20 + b]], ROBE.slice(0, 4), { vShade: 0.6 });
  PF.line(p, 8, 21 + b, 15, 21 + b, ROBE[0]);   // a rope belt
  crystalTuft(p, 8.6, 15 + b, 5.5, 3, f * 0.4);   // quartz grown through the hump
  // the hood thrust forward, a grey face deep in it, two pale eyes
  PF.ellipse(p, 13.4, 12.6 + b, 4.4, 4, ROBE, { bias: 0.45 });
  PF.ellipse(p, 15.6, 13.8 + b, 2.3, 2.3, ['#0c080c', '#160f14', '#21181c'], { rim: false });   // the dark of the hood
  PF.px(p, 16.6, 13.4 + b, '#d8fcff'); PF.px(p, 15.2, 13.4 + b, '#56d8e2');   // two pale eyes
  PF.px(p, 16, 15.2 + b, SK[2]); PF.px(p, 17, 15.4 + b, SK[1]);   // a grey chin
  if (tell) {   // raised overhead in both hands, ringing
    PF.line(p, 11.6, 9, 11.6, 3.5, R.stone[3]); PF.line(p, 12.4, 9, 12.4, 3.5, R.stone[1]);
    fork(12, 0, 4.5, true);
    PF.capsule(p, 12.6, 16.5, 12.4, 8.8, 1.2, 1, SK);
    PF.ellipse(p, 12, 8.4, 1.4, 1.1, SK);
  } else {   // held upright in his near hand, swinging a little as he shuffles
    const k = -sw * 0.35;
    PF.line(p, 17.6 + k, 26 + b, 18.2 + k, 10 + b, R.stone[3]); PF.line(p, 18.4 + k, 26 + b, 19 + k, 10 + b, R.stone[1]);
    fork(18.6 + k, 2 + b, 9, false);
    PF.capsule(p, 15, 17 + b, 17.6 + k, 19.5 + b, 1.2, 1, SK);
    PF.ellipse(p, 18.2 + k, 19.6 + b, 1.3, 1.1, SK);
  }
  return PF.outline(p, { color: '#07060c' });
}
// Ветродуй: a squat pot-bellied spirit of packed red clay in the rags of a faded sash, amber slit eyes, round cheeks. Walking it
// waddles on stubby legs; `tell` braces its feet, arms flung back, cheeks blown up huge and lips pursed; `blow` empties them
// through a round mouth, sand pouring out of it
const BLOWER_SAND = ['#2a140c', '#542816', '#84402a', '#b0623e', '#dc9468'];   // red desert clay, darker than the dunes it walks
function mkBlower(f, pose) {
  const p = PF.create(24, 25), S = BLOWER_SAND, SASH = ['#14303a', '#1e5a66', '#2f8c92', '#5ac4bc'];
  const tell = pose === 'tell', blow = pose === 'blow', walk = !pose;
  const ph = f / 4 * Math.PI * 2, sw = walk ? Math.sin(ph) * 1.4 : 0, b = walk ? (f % 2 ? 1 : 0) : 0;
  const puff = tell ? 1.5 : blow ? 0.35 : 0;
  // stubby legs, braced wide when it blows
  const lx = tell || blow ? 6.5 : 8.5 + sw, rx = tell || blow ? 15 : 13.5 - sw;
  PF.ellipse(p, lx, 22.6, 2.4, 1.7, S.slice(0, 3)); PF.ellipse(p, rx, 22.6, 2.5, 1.7, S.slice(0, 4));
  // the back arm
  if (walk) PF.capsule(p, 6, 14 + b, 4.5 - sw * 0.5, 18 + b, 1.3, 1.1, S.slice(0, 3));
  else PF.capsule(p, 6, 13, 2.6, 15.5, 1.3, 1.1, S.slice(0, 3));
  // the pot belly, a little rounder when filled with air; cracks in the packed sand
  PF.ellipse(p, 11, 15.8 + b, 7 + puff * 0.6, 6.2 + puff * 0.4, S.slice(0, 4), { bias: 0.55 });
  PF.line(p, 8, 18 + b, 9.5, 19.5 + b, S[0]); PF.px(p, 13, 17.5 + b, S[1]); PF.px(p, 12, 20.4 + b, S[1]);
  // a faded sash, its ends fluttering behind
  PF.poly(p, [[4.4, 13.4 + b], [17.8, 12.6 + b], [17.9, 14.8 + b], [4.3, 15.8 + b]], SASH, { vShade: 0.5 });
  PF.poly(p, [[5, 14.4 + b], [1.6 - sw * 0.4, 17.6 + b], [3.2, 18.4 + b], [6, 15.6 + b]], SASH.slice(0, 3));
  // the head, sunk into the shoulders, and a swirl of sand streaming off its crown
  PF.ellipse(p, 11.4, 7.4 + b, 5.4, 4.9, S.slice(0, 5), { bias: 0.5 });
  for (const [x, y, c] of [[7, 3.2, 3], [5.6, 3.6, 2], [4.6, 4.6, 2], [4.4, 5.8, 1], [5.6, 2.4, 3], [4, 2.8, 2], [2.8, 3.6, 1]]) PF.px(p, x - (f % 2) * 0.6, y + b, S[c]);
  // a dark brow over sunken eyes
  PF.line(p, 11.6, 5 + b, 16.6, 5.2 + b, S[1]);
  if (tell || blow) { PF.line(p, 12.2, 6.4, 13.6, 6.8, '#1e1206'); PF.line(p, 14.8, 6.8, 16.2, 6.4, '#1e1206'); }   // squeezed shut
  else {
    PF.px(p, 12.4, 6.4 + b, '#1e1206'); PF.px(p, 13.4, 6.4 + b, '#ffcf4a'); PF.px(p, 15.2, 6.4 + b, '#1e1206'); PF.px(p, 16.2, 6.4 + b, '#ffcf4a');
  }
  // the cheeks: round, and blown up huge before it blows
  const cr = 1.6 + puff * 1.7;
  if (tell) PF.ellipse(p, 9, 9.6, cr * 0.75, cr * 0.75, S.slice(1, 5), { bias: 0.3 });
  PF.ellipse(p, 15 + puff * 0.9, 9.4 + b, cr, cr * 0.9, S.slice(1, 5), { bias: 0.3 });
  PF.px(p, 14.4 + puff * 0.4, 8.6 + b - puff, S[4]);
  if (tell) { PF.px(p, 15.6, 8, S[4]); PF.line(p, 14, 12.6, 17.4, 12.4, S[0]); }   // stretched tight, a shadow under it
  // the mouth: a little slit, pursed lips, or a round hole pouring sand
  if (walk) PF.line(p, 15.6, 11 + b, 17, 10.6 + b, S[0]);
  else if (tell) { PF.ellipse(p, 18.6, 9.8, 1.1, 1, ['#5a2a1a', '#8a4a30'], { rim: false }); PF.px(p, 18.8, 9.8, '#1e1206'); }
  else {
    PF.ellipse(p, 17.4, 10, 1.9, 1.9, S.slice(0, 3), { rim: false }); PF.ellipse(p, 17.7, 10, 1.1, 1.2, ['#120a04', '#1e1206'], { rim: false });
    for (const [x, y, c] of [[20, 9.6, 3], [21.2, 10.4, 4], [22.4, 9.4, 3], [23.2, 10.8, 2], [21, 8.8, 2]]) PF.px(p, x, y, S[c]);   // sand pouring out
  }
  // the near arm: swinging as it waddles, flung back when it blows
  if (walk) PF.capsule(p, 15, 14.4 + b, 17 + sw * 0.5, 18 + b, 1.3, 1.1, S.slice(1, 4));
  else PF.capsule(p, 14, 14.4, 10.5, 17.6, 1.3, 1.1, S.slice(1, 4));
  // grains trickling off it
  for (const [x, y] of [[5, 21], [18, 20.5], [9, 24]]) PF.px(p, x + (f % 2), y, S[2]);
  return PF.outline(p, { color: '#140a04' });
}
// Солнцелов: a dried-up desert hermit in a faded indigo robe with ochre bands and a hood of sun-bleached linen, a red wrap over
// his mouth, two amber points for eyes in the shade of the hood, a long staff topped with a great round lens in a brass
// ring. Walking, he carries the staff leaning forward, the lens over his head; `set` (lensmanSet): the staff planted
// upright before him, both hands up on it, the lens lifted high and blazing (frame 1: the glint moves)
const LENS_LINEN = ['#3a2a1c', '#6a5034', '#9c7e54', '#cdb282', '#efe0b8'];
const LENS_ROBE = ['#121628', '#222a4c', '#36426e', '#52628e', '#7a8cb2'];   // faded indigo, dark against the gold sand
const LENS_BAND = ['#5a3a1c', '#9c6a32', '#d0a056'];
const LENS_WRAP = ['#3a1010', '#6e2218', '#9a3a26'];
const LENS_HAND = ['#2a160c', '#5a3420', '#8a5634'];
const LENS_AT = [17, 4], LENS_WALK = [16, 5];   // where the middle of the lens is in his sprite (24 wide), facing right: set, walking
function mkLensman(f, pose) {
  const p = PF.create(24, 30), set = pose === 'set';
  const ph = f / 4 * Math.PI * 2, sw = set ? 0 : Math.sin(ph) * 1.2, b = set ? 0 : f % 2 ? 1 : 0;
  // feet peeping out under the hem
  PF.ellipse(p, 8 + sw, 28, 1.8, 1, LENS_HAND); PF.ellipse(p, 12.4 - sw, 28, 1.8, 1, LENS_HAND);
  // the back arm (walking it swings; set, it is up on the staff)
  if (!set) PF.capsule(p, 6.5, 13 + b, 5 - sw * 0.6, 19 + b, 1.4, 1.2, LENS_LINEN.slice(0, 3));
  // the robe, flaring to the ground, two faded bands across it
  PF.poly(p, [[6.5, 10 + b], [13.5, 10 + b], [16, 28], [4, 28]], LENS_ROBE, { vShade: 0.45, sideShade: 0.5 });
  PF.poly(p, [[5.3, 20 + b * 0.5], [14.6, 20 + b * 0.5], [14.9, 21.6 + b * 0.5], [5, 21.6 + b * 0.5]], LENS_BAND);
  PF.poly(p, [[4.6, 24.6], [15.4, 24.6], [15.7, 25.8], [4.4, 25.8]], LENS_BAND);
  PF.line(p, 10, 12 + b, 9.4, 27, LENS_ROBE[1]);   // a fold down the front
  // the hood: peaked, its rim casting the face into shadow; amber eyes, a dark wrap over the mouth
  PF.poly(p, [[5.4, 11 + b], [7, 3.6 + b], [9.6, 1.8 + b], [13.4, 4.4 + b], [14.6, 11 + b]], LENS_LINEN, { vShade: 0.3, sideShade: 0.6 });
  PF.ellipse(p, 11.2, 7.4 + b, 2.6, 2.6, ['#140c08', '#24160e', '#36241a'], { rim: false });
  PF.poly(p, [[8.6, 8.6 + b], [14, 8.2 + b], [13.8, 10.6 + b], [9, 11 + b]], LENS_WRAP);
  PF.px(p, 10.6, 6.8 + b, '#ffb43a'); PF.px(p, 12.6, 6.8 + b, '#ffb43a'); PF.px(p, 12.6, 6.2 + b, '#ffe59a');
  // the staff and its lens
  const [lx, ly] = set ? LENS_AT : [LENS_WALK[0] + 0.4, LENS_WALK[1] + 0.4 + b], foot = set ? [17, 28.5] : [11 - sw * 0.3, 28];
  PF.line(p, foot[0], foot[1], lx, ly + 3.4, R.wood[1]); PF.line(p, foot[0] + 0.8, foot[1], lx + 0.8, ly + 3.4, R.wood[3]);
  PF.ellipse(p, lx + 0.4, ly, 3.6, 3.6, R.gold.slice(0, 4), { rim: false });   // the brass ring
  PF.ellipse(p, lx + 0.4, ly, 2.5, 2.5, set ? ['#c8a050', '#ffe28a', '#fff6cc', '#ffffff'] : R.glass, { rim: false, bias: 0.6 });
  if (set) { PF.px(p, lx + (f ? 1.4 : -0.6), ly - (f ? 0.6 : 1.4), '#ffffff'); PF.px(p, lx + 0.4, ly, '#ffffff'); }
  else { PF.px(p, lx - 0.4, ly - 1, R.glass[3]); PF.px(p, lx + 1.2, ly + 1.2, R.glass[1]); }
  // the near arm and hand on the staff
  if (set) {
    PF.capsule(p, 7, 12, 15.6, 12.6, 1.3, 1.1, LENS_LINEN.slice(1, 4));
    PF.capsule(p, 12.6, 11.6, 16.2, 9.6, 1.3, 1.1, LENS_LINEN.slice(1, 5));
    PF.ellipse(p, 16.6, 12.6, 1.2, 1.1, LENS_HAND); PF.ellipse(p, 16.8, 9.6, 1.2, 1.1, LENS_HAND);
  } else {
    const hx = foot[0] + (lx - foot[0]) * 0.55, hy = foot[1] + (ly + 3.4 - foot[1]) * 0.55;
    PF.capsule(p, 12, 12.4 + b, hx - 0.6, hy, 1.3, 1.1, LENS_LINEN.slice(1, 5));
    PF.ellipse(p, hx, hy, 1.2, 1.1, LENS_HAND);
  }
  return PF.outline(p, { color: '#120a06' });
}
// Горнодув: a stocky smith of the ash, sooty leather apron over a rust shirt, a leather cap and brass goggles, great forge
// bellows on his back with a hose over his shoulder to an iron nozzle held in both hands, its mouth aglow. Walking right;
// set (two frames, pumping): his feet planted wide, the nozzle level, the bellows squeezed (0) or drawn open (1)
const BELLOWS_SOOT = ['#120d0c', '#241c1a', '#3a2e2a', '#56443c'];
const BELLOWS_SHIRT = ['#3e1610', '#6e2a1a', '#9a4228', '#c25e36'];
const BELLOWS_SKIN = ['#3e2a22', '#6a4a3a', '#94705a', '#b89076'];
const BELLOWS_IRON = ['#1a1c22', '#33363f', '#555b68', '#8a93a4'];
const BELLOWS_TIP = [24, 15.5];   // the nozzle's mouth in his set sprite (26 wide), facing right
function mkBellows(f, pose) {
  const p = PF.create(26, 26), set = pose === 'set';
  const ph = f / 4 * Math.PI * 2, sw = set ? 0 : Math.sin(ph) * 1.4, b = set ? 0 : f % 2 ? 1 : 0, lean = set ? 1 : 0;
  const open = set ? f === 1 : true;
  // the bellows on his back, nose down at his shoulder, wide end up behind his head: the leather of its sides shows
  // below the board when it is drawn open; two handles stick up off the wide end
  const bx = 4.6, by = 5.4 + b;
  if (open) { PF.ellipse(p, bx + 0.4, by + 2.2, 3.8, 4.4, R.leather, { bias: 0.4 }); PF.poly(p, [[bx - 3, by + 3], [bx + 3.4, by + 4], [9.4, 12.4 + b], [8, 13 + b]], R.leather); }
  PF.poly(p, [[bx - 3.2, by + 1], [bx + 2.6, by - 1.2], [9.6, 10.6 + b], [8.6, 11.8 + b]], R.wood.slice(1), { vShade: 0.3 });
  PF.ellipse(p, bx, by, 3.4, 3.6, R.wood.slice(1), { bias: 0.65 });
  PF.line(p, bx - 1.6, by - 1, bx + 1.6, by + 1.6, R.wood[2]); PF.line(p, bx + 2, by + 2.6, 8.4, 10 + b, R.wood[2]);   // the grain
  PF.px(p, bx + 0.4, by + 0.2, R.gold[2]); PF.px(p, 7, 8.6 + b, R.gold[2]);   // brass studs
  PF.line(p, bx - 2.4, by - 2.2, bx - 3.8, by - 3.8, R.wood[3]); PF.px(p, bx - 4, by - 4.2, R.wood[4]);   // the handle
  PF.ellipse(p, 9.4, 12 + b, 1.1, 1.1, R.gold.slice(0, 3), { rim: false });   // its brass nose
  // boots and short legs: walking they swing; set they are planted wide
  const fx0 = set ? 7.4 : 9 + sw, fx1 = set ? 16.4 : 14.4 - sw;
  PF.capsule(p, 10, 18, fx0 + 0.4, 23, 1.7, 1.4, BELLOWS_SOOT.slice(0, 3)); PF.capsule(p, 13.6, 18, fx1 - 0.4, 23, 1.7, 1.4, BELLOWS_SOOT.slice(1, 4));
  PF.ellipse(p, fx0 + 0.6, 24.2, 2.4, 1.3, BELLOWS_IRON); PF.ellipse(p, fx1 + 0.4, 24.2, 2.4, 1.3, BELLOWS_IRON);
  // the barrel of his body, rust shirt, the sooty apron down the front with its strap
  PF.poly(p, [[8 + lean, 9.4 + b], [16 + lean, 9.4 + b], [17.4, 19.6], [7.6, 19.6]], BELLOWS_SHIRT, { vShade: 0.4, sideShade: 0.5 });
  PF.poly(p, [[11.6 + lean, 11.4 + b], [16.8 + lean, 11 + b], [17.8, 20.6], [11.8, 20.6]], BELLOWS_SOOT, { vShade: 0.35, sideShade: 0.5 });
  PF.line(p, 11.6 + lean, 11.4 + b, 15 + lean, 9.4 + b, BELLOWS_SOOT[3]);
  PF.px(p, 14.4, 15.6, '#6a5a50'); PF.px(p, 16, 18.2, '#6a5a50');   // scorch marks on the apron
  // the head: ashen face, a short black beard, a leather cap; brass goggles over the eyes, the near glass glowing orange
  PF.ellipse(p, 14.2 + lean, 6.6 + b, 3.4, 3.3, BELLOWS_SKIN, { bias: 0.6 });
  PF.poly(p, [[11.8 + lean, 8.2 + b], [17.6 + lean, 7.8 + b], [16.8 + lean, 10.8 + b], [13 + lean, 11 + b]], BELLOWS_SOOT.slice(0, 3));   // the beard
  PF.poly(p, [[10.8 + lean, 5.6 + b], [11.8 + lean, 3 + b], [14.4 + lean, 2.4 + b], [16.8 + lean, 3.4 + b], [17 + lean, 4.6 + b], [11 + lean, 5.6 + b]], R.leather, { vShade: 0.3 });
  PF.line(p, 11 + lean, 6 + b, 17.6 + lean, 6 + b, BELLOWS_SOOT[1]);   // the goggles' strap
  PF.ellipse(p, 16.2 + lean, 6.2 + b, 1.5, 1.4, R.gold.slice(0, 3), { rim: false });
  PF.px(p, 16.2 + lean, 6.2 + b, '#ff9a2a'); PF.px(p, 16.6 + lean, 5.8 + b, '#ffe08a');
  PF.px(p, 17.8 + lean, 7.4 + b, BELLOWS_SKIN[2]);   // the nose
  // the hose from the bellows' nose over his shoulder down to the nozzle
  PF.line(p, 8.6, 9.6 + b, 10.4 + lean, 8.4 + b, BELLOWS_IRON[1]); PF.line(p, 10.4 + lean, 8.4 + b, 12.6 + lean, 13.4 + b, BELLOWS_IRON[1]);
  // the iron nozzle in both hands: walking it hangs low; set it is level, aimed ahead, its mouth white-hot
  const [tx, ty] = set ? BELLOWS_TIP : [23, 18.4 + b], nx = set ? 13.4 : 13, ny = set ? 15.4 : 15.2 + b;
  PF.line(p, nx, ny, tx - 1, ty, BELLOWS_IRON[2]); PF.line(p, nx, ny + 1, tx - 1, ty + 1, BELLOWS_IRON[0]);
  PF.ellipse(p, tx - 0.4, ty + 0.4, 1.4, 1.4, BELLOWS_IRON.slice(1), { rim: false });
  PF.px(p, tx, ty, set ? '#fff2b0' : '#ff8a2a'); if (set) PF.px(p, tx, ty + 1, '#ffb43a');
  // the arms: the back one on the nozzle (set: back on the bellows' handle, pumping), the near one forward on the pipe
  if (set) PF.capsule(p, 10.4 + lean, 10.6, open ? 3.4 : 5.6, open ? 4 : 7.4, 1.4, 1.2, BELLOWS_SHIRT.slice(0, 3));
  else PF.capsule(p, 10.6, 10.8 + b, 15.8, 15.6 + b, 1.4, 1.2, BELLOWS_SHIRT.slice(0, 3));
  PF.capsule(p, 14.4 + lean, 10.6 + b, set ? 18.8 : 18.4, set ? 15.4 : 16.2 + b, 1.5, 1.2, BELLOWS_SHIRT.slice(1));
  PF.ellipse(p, set ? 19 : 18.6, set ? 15.4 : 16.4 + b, 1.3, 1.2, BELLOWS_SKIN);
  return PF.outline(p, { color: '#0c0606' });
}
// Призрачный караван: a ghost camel, one hump, walking right; pale sea-green and half see-through in the game. Its
// bundles are drawn on it by the renderer (camelPack), so it can shed them one by one. Feet at the bottom row
const CAMEL_GHOST = ['#173a44', '#2e6470', '#5a9aa2', '#97d0cc', '#d6f6ec'];
const CAMEL_CLOTH = ['#3a1a2c', '#6a2c44', '#9a4a5a'];
function mkCamel(f) {
  const p = PF.create(46, 38), ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 2.6, b = Math.abs(Math.sin(ph)) > 0.7 ? 0 : 1;
  // long thin legs, knobbly at the knee, wide pads for feet; the far pair first, a shade darker
  const leg = (x, swing, pal) => {
    const kx = x + swing * 0.45;
    PF.capsule(p, x, 18 + b, kx, 27.4, 1.5, 1.1, pal); PF.capsule(p, kx, 27.4, x + swing, 35.6, 1.05, 0.9, pal);
    PF.ellipse(p, kx, 27.4, 1.3, 1.2, pal); PF.ellipse(p, x + swing + 0.7, 36.2, 1.9, 0.9, pal);
  };
  leg(14, -sw, CAMEL_GHOST.slice(0, 3)); leg(27.6, sw, CAMEL_GHOST.slice(0, 3));
  // the barrel of the body and its one hump; a striped blanket over the hump
  PF.ellipse(p, 20.4, 15 + b, 12.6, 5.8, CAMEL_GHOST, { bias: 0.55 });
  PF.ellipse(p, 18.4, 9.2 + b, 6.8, 5.2, CAMEL_GHOST, { bias: 0.62 });
  PF.poly(p, [[13.8, 8.6 + b], [23, 8.6 + b], [25.2, 17.6 + b], [11.8, 17.6 + b]], CAMEL_CLOTH, { vShade: 0.35 });
  PF.line(p, 12.4, 15.8 + b, 24.6, 15.8 + b, '#c99a4a'); PF.line(p, 13.2, 11.8 + b, 23.8, 11.8 + b, '#c99a4a');
  for (let x = 12.4; x < 25; x += 3) PF.px(p, x, 18.4 + b, '#c99a4a');   // the fringe
  // the tail
  PF.line(p, 7.8, 13 + b, 6.8, 19.6 + b, CAMEL_GHOST[2]); PF.px(p, 6.6, 20.4 + b, CAMEL_GHOST[1]); PF.px(p, 7.4, 20.4 + b, CAMEL_GHOST[1]);
  // the long neck, low and forward, then up to the head; a hollow eye with a cold spark; a bell under the jaw
  PF.capsule(p, 29.4, 14 + b, 34.6, 12.4 + b, 3.4, 2.5, CAMEL_GHOST, { bias: 0.6 });
  PF.capsule(p, 34.2, 12.8 + b, 37, 6 + b, 2.5, 2, CAMEL_GHOST, { bias: 0.62 });
  PF.ellipse(p, 38.6, 4.8 + b, 3.3, 2.4, CAMEL_GHOST, { bias: 0.65 });
  PF.capsule(p, 39.4, 5.4 + b, 43.4, 6.2 + b, 1.9, 1.5, CAMEL_GHOST, { bias: 0.6 });
  PF.px(p, 37.2, 2 + b, CAMEL_GHOST[3]); PF.px(p, 37.6, 1.6 + b, CAMEL_GHOST[2]); PF.px(p, 44, 6.8 + b, CAMEL_GHOST[1]);
  PF.px(p, 39, 4 + b, '#0a1c22'); PF.px(p, 39.4, 3.8 + b, '#9ff7ff'); PF.px(p, 39.4, 4.2 + b, '#0a1c22');
  PF.line(p, 36.6, 7.6 + b, 36.6, 9.8 + b, R.leather[1]); PF.ellipse(p, 36.6, 11.2 + b, 1.5, 1.5, R.gold.slice(1), { rim: false });
  leg(17, sw, CAMEL_GHOST.slice(1)); leg(30.6, -sw, CAMEL_GHOST.slice(1));
  return PF.outline(p, { color: '#08161a' });
}
function mkCaravanPack(f) {   // a bundle tied with rope: red, ochre or indigo
  const pal = [['#3c0e12', '#7a2424', '#b8463a', '#e2745a'], ['#3e2608', '#7a5016', '#b88a2e', '#e8c05a'], ['#141238', '#2c2a6a', '#4a4aa0', '#7e7ed2']][f];
  const p = PF.create(7, 7);
  PF.poly(p, [[1.2, 1.6], [5.8, 1.6], [6.2, 5.8], [0.8, 5.8]], pal, { vShade: 0.4, sideShade: 0.5 });
  PF.line(p, 0.8, 3.4, 6.2, 3.4, '#d8b878'); PF.px(p, 3.4, 0.6, '#d8b878'); PF.px(p, 3.4, 1.4, '#d8b878');
  return PF.outline(p, { color: '#120a06' });
}
function mkCrystal(v) {   // a cluster of violet crystals breaking out of a rock
  const p = PF.create(v ? 18 : 13, v ? 20 : 14);
  const cx = v ? 9 : 6.5, cy = v ? 17 : 11.5;
  PF.ellipse(p, cx, cy, v ? 7.5 : 5.2, v ? 2.6 : 2, CAVE.slice(0, 4), { bias: 0.35 });
  crystalTuft(p, cx - (v ? 3 : 2), cy - 0.5, v ? 8 : 5, 2, 1.7);
  crystalTuft(p, cx + (v ? 1 : 0.5), cy, v ? 14 : 9, 3, 0.4);
  if (v) crystalTuft(p, cx + 5, cy - 0.5, 6, 2, 2.9);
  return PF.outline(p, { color: '#08060c' });
}
function mkRails(v) {   // a length of the old mine track: two rails on wooden sleepers; one piece is buckled with a sleeper gone
  const p = PF.create(34, 10);
  for (let x = 2, i = 0; x < 32; x += 6, i++) {
    if (v && i === 3) continue;
    PF.box(p, x, 1, 3, 8, R.wood.slice(0, 4), { r: 0.5, flat: 0.5 });
  }
  for (const y of [2.5, 6.5]) {
    const bend = (x) => v && y > 5 ? Math.max(0, 1.6 - Math.abs(x - 21) * 0.35) : 0;
    for (let x = 0; x < 34; x++) { PF.px(p, x, Math.round(y - bend(x)), R.steel[2]); PF.px(p, x, Math.round(y + 1 - bend(x)), R.steel[1]); }
  }
  PF.px(p, 8, 2, R.steel[3]); PF.px(p, 20, 6, R.steel[3]);
  return p;
}
function mkCart() {   // an abandoned ore cart, half full of rock and a few crystals
  const p = PF.create(22, 17);
  PF.ellipse(p, 6, 14.5, 2.4, 2.4, R.steel.slice(0, 3)); PF.ellipse(p, 16, 14.5, 2.4, 2.4, R.steel.slice(0, 3));
  PF.poly(p, [[1.5, 5], [20.5, 5], [18.5, 13], [3.5, 13]], RUST, { vShade: 0.6, bias: 0.4 });
  PF.line(p, 1.5, 5, 20.5, 5, RUST[4]); PF.line(p, 3, 9, 19, 9, RUST[1]);
  for (const [x, y] of [[4, 4], [8, 3], [12, 3.5], [16, 4]]) PF.ellipse(p, x, y, 2.4, 1.6, CAVE.slice(1), { bias: 0.4 });
  crystalTuft(p, 11, 4, 4.5, 2, 0.8);
  PF.px(p, 6, 3, R.gold[3]);
  return PF.outline(p, { color: '#08060c' });
}
function mkBeam() {   // a timber frame shoring up the gallery: two posts and a lintel
  const p = PF.create(20, 25);
  PF.box(p, 2, 3, 3.5, 21, R.wood.slice(0, 4), { r: 0.6 });
  PF.box(p, 14.5, 3, 3.5, 21, R.wood.slice(0, 4), { r: 0.6 });
  PF.box(p, 0.5, 1, 19, 3.6, R.wood, { r: 0.6 });
  PF.line(p, 5.5, 4.5, 8.5, 7.5, R.wood[1]); PF.line(p, 14.5, 4.5, 11.5, 7.5, R.wood[1]);   // the braces
  PF.px(p, 3, 2, R.steel[3]); PF.px(p, 16, 2, R.steel[3]);
  return PF.outline(p, { color: '#120a06' });
}
function mkOreRock(v) {   // a rock seamed with gold or copper ore
  const p = PF.create(16, 11);
  PF.ellipse(p, 8, 6.5, 7, 4.2, CAVE.slice(1), { bias: 0.35 });
  if (v) PF.ellipse(p, 12.5, 8, 3, 2.2, CAVE.slice(1), { bias: 0.35 });
  const vein = v ? R.rust.slice(2) : R.gold.slice(1);
  for (const [x0, y0, x1, y1] of [[4, 5, 7, 7], [7, 7, 10, 5], [9, 8, 12, 7]]) PF.line(p, x0, y0, x1, y1, vein[0]);
  for (const [x, y] of [[5, 5], [10, 5], [11, 7]]) PF.px(p, x, y, vein[vein.length - 1]);
  return PF.outline(p, { color: '#08060c' });
}
function mkPick() {   // a pick left driven into the rock
  const p = PF.create(13, 15);
  PF.ellipse(p, 6, 12.5, 5, 2, CAVE.slice(1, 4), { bias: 0.4 });
  PF.line(p, 4, 12, 9, 2, R.wood[2]); PF.line(p, 4.8, 12, 9.8, 2.4, R.wood[1]);
  PF.poly(p, [[5, 3.5], [9.4, 1.4], [12.5, 4], [9.6, 2.8]], R.steel.slice(0, 4), { bias: 0.4 });
  return PF.outline(p, { color: '#08060c' });
}
// the floor of the mines: dark rock with crystal shards poking through (ground patch); it glows at night
// Рудоед: a squat stone glutton with a sac of clouded crystal on its back, glowing with the gems it swallowed. It grows
// with its meal: `k` scales the whole body, `n` gems show through the sac.
const SAC = ['#160f30', '#261c52', '#3c2f78', '#6a5aae', '#a898e4'];
function mkGemeater(f, k, n) {
  const W = Math.round(20 * k), H = Math.round(16 * k), p = PF.create(W, H);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.1 * k, b = f % 2 ? 0.5 : 0, cx = W * 0.44, base = H - 1.6;
  for (const [x, s2] of [[0.26, 1], [0.6, -1]]) PF.capsule(p, W * x, base - 2.6 * k + b, W * x - 0.8 + s2 * sw, base, 0.9 * k, 0.8 * k, CAVE.slice(0, 3));   // far legs
  PF.ellipse(p, cx, base - 3.4 * k + b, 7.8 * k, 4 * k, CAVE.slice(1), { bias: 0.3 });   // a rocky lump of a body
  const sx = cx - 0.8 * k, sy = base - 7.6 * k + b, rx = 5.8 * k, ry = 4.7 * k;
  PF.ellipse(p, sx, sy, rx, ry, SAC, { bias: 0.02, contrast: 0.6 });   // the sac, dark glass so the gems glow through it
  const GEM = [['#2a6fd0', '#93d2ff', '#eaf6ff'], ['#2e9a3a', '#8af06c', '#e8ffd8'], ['#b0302a', '#ff6e5e', '#ffd8d0']];
  for (let i = 0; i < n; i++) {   // the swallowed gems, packed in from the bottom of the sac
    const a = i * 2.39996 + 0.6, d = Math.sqrt((i + 0.5) / Math.max(n, 6)) * 0.72;
    const gx = Math.round(sx + Math.cos(a) * rx * d), gy = Math.round(sy + 0.6 * k + Math.abs(Math.sin(a)) * ry * d * 0.8 - (i % 2) * ry * 0.25), c = GEM[i % 5 === 4 ? 2 : i % 3 === 2 ? 1 : 0];
    PF.px(p, gx, gy - 1, c[1]); PF.px(p, gx - 1, gy, c[0]); PF.px(p, gx + 1, gy, c[1]); PF.px(p, gx, gy + 1, c[0]); PF.px(p, gx, gy, c[2]);
  }
  PF.line(p, Math.round(sx - rx * 0.55), Math.round(sy - ry * 0.35), Math.round(sx - rx * 0.15), Math.round(sy - ry * 0.75), SAC[4]);   // the glassy shine
  PF.px(p, Math.round(sx - rx * 0.6), Math.round(sy - ry * 0.1), '#ffffff');
  const hx = cx + 6.4 * k, hy = base - 3.4 * k + b;
  PF.ellipse(p, hx, hy, 3.6 * k, 3 * k, CAVE.slice(1), { bias: 0.35 });   // the head, all jaw
  PF.line(p, Math.round(hx - 0.4 * k), Math.round(hy + 0.9 * k), Math.round(hx + 3 * k), Math.round(hy + 0.6 * k), '#0c0912');   // the mouth
  PF.px(p, Math.round(hx + 0.6 * k), Math.round(hy + 0.4 * k), R.bone[3]); PF.px(p, Math.round(hx + 1.8 * k), Math.round(hy + 0.4 * k), R.bone[3]);   // teeth
  PF.px(p, Math.round(hx + 1.2 * k), Math.round(hy - 1 * k), '#ffd27a');   // a greedy little eye
  for (const [x, s2] of [[0.36, -1], [0.7, 1]]) PF.capsule(p, W * x, base - 2 * k + b, W * x + 0.8 + s2 * sw, base + 0.4, 1 * k, 0.9 * k, CAVE.slice(1, 4));   // near legs
  return PF.outline(p, { color: '#08060c' });
}
// Обвал: the heap a cave-in leaves behind: broken rock piled high, a snapped prop across it and crystals shaken out of
// the roof. Its foot is an oval 52 px across centred 30 px down (the heap's footprint in the world, see CONFIG.cavein).
// (Not `mkRubble`: that is the ruins' scatter of stones, and a second function of the same name replaced it.)
function mkCaveHeap(v) {
  const p = PF.create(58, 46), X = x => v ? 58 - x : x;
  const rock = (x, y, rx, ry, seam) => {
    PF.ellipse(p, X(x), y, rx, ry, CAVE.slice(1), { bias: 0.35 });
    PF.line(p, X(x - rx * 0.4), y - ry * 0.1, X(x + rx * 0.1), y + ry * 0.35, CAVE[0]);   // a crack across the face
    if (seam) { PF.line(p, X(x - rx * 0.3), y + ry * 0.1, X(x + rx * 0.4), y - ry * 0.2, R.gold[2]); PF.px(p, X(x + rx * 0.4), y - ry * 0.2, R.gold[4]); }
  };
  rock(17, 22, 9, 7); rock(31, 17, 11, 9, true); rock(44, 22, 9, 7);   // the back of the heap, piled highest
  rock(11, 30, 8, 6); rock(25, 28, 10, 7); rock(40, 29, 9, 6, true); rock(51, 32, 6, 4);
  PF.capsule(p, X(7), 24, X(29), 14, 1.7, 1.5, R.wood.slice(1));   // the snapped prop, its broken end splintered
  for (const [x, y] of [[29, 12], [31, 13], [30, 15]]) PF.px(p, X(x), y, R.wood[3]);
  crystalTuft(p, X(37), 15, 12, 3, v * 3 + 1);   // crystals shaken out of the roof
  crystalTuft(p, X(47), 27, 8, 2, v * 2 + 4);
  rock(9, 36, 5, 3.5); rock(20, 36, 7, 5); rock(33, 36, 8, 5); rock(46, 37, 6, 4);   // the front, small stuff that rolled down
  crystalTuft(p, X(16), 33, 6, 2, v + 2);
  for (const [x, y] of [[4, 39], [14, 41], [26, 42], [38, 42], [52, 40], [56, 37]]) { PF.px(p, X(x), y, CAVE[3]); PF.px(p, X(x + 1), y, CAVE[2]); }
  return PF.outline(p, { color: '#08060c' });
}
function mkCrystalBed(v) {
  const p = PF.create(44, 22);
  const n = (x, y) => (Math.sin(x * 1.3 + y * 2.7 + v) + Math.sin(x * 0.5 - y * 1.1)) * 0.06;
  PF.ellipse(p, 22, 13, 20, 8, ['#1e1b28', '#232030'], { rim: false, dither: 0, flat: 0, clip: (x, y) => Math.hypot((x - 22) / 20, (y - 13) / 8) < 0.9 + n(x, y) });
  const tufts = v ? [[12, 15, 7], [22, 13, 10], [32, 16, 6], [17, 19, 5]] : [[15, 14, 6], [27, 15, 8], [21, 19, 5]];
  for (const [x, y, sz] of tufts) crystalTuft(p, x, y, sz, sz > 4 ? 3 : 2, x * 0.3);
  return p;
}

// ---------- Поющие пески (dunes) ----------
const DUNE = ['#4a3018', '#7a5430', '#a87e48', '#d0a868', '#f0d49a'];
const GRIT = ['#22140a', '#462c16', '#70502a', '#9c7442', '#e8cc90'];
const SCORP = ['#140806', '#30140c', '#562818', '#844226', '#b46438'];
const VENOM = ['#3e5a08', '#7aae18', '#c0f040', '#f0ffb8'];
const TERRA = ['#2e140c', '#5a2a16', '#8c4626', '#b86a3c', '#de9a64'];
const BRASS = ['#3a2408', '#6e4a14', '#a87a24', '#d8ac44', '#fbe08a'];
const TURQ = ['#0a3438', '#16706c', '#34b4a0', '#94ecd4', '#ffffff'];
// Пыльник: a little whirl of grit spinning on its tip, a dark hollow in the top of the funnel and two ember eyes in it
function mkSandling(f) {
  const p = PF.create(17, 20);
  const ph = f / 4 * Math.PI * 2;
  for (let i = 5; i >= 0; i--) {   // the funnel, from the tip up: each ring swings a little off the one below
    const y = 5 + i * 2.3, rx = Math.max(1.3, 7 - i * 1.08), sway = Math.sin(ph + i * 0.9) * (0.3 + i * 0.22);
    PF.ellipse(p, 8.5 + sway, y, rx, i ? 1.9 : 2.6, GRIT, { bias: 0.3 });
  }
  PF.ellipse(p, 8.5, 4.6, 4.6, 1.5, ['#1a0e06', '#2c1a0c'], { rim: false, flat: 1 });   // the hollow eye of the whirl
  for (let i = 1; i < 6; i++) {   // streaks of pale grit wound round it, turning with the frames
    const a = ph * 1.5 + i * 2.1, y = 5 + i * 2.3, rx = Math.max(1.2, 6.6 - i * 1.05) * 0.85, sway = Math.sin(ph + i * 0.9) * (0.3 + i * 0.22);
    if (Math.sin(a) < 0) continue;
    const x = 8.5 + sway + Math.cos(a) * rx, d = Math.cos(a) > 0 ? -1 : 1;
    PF.px(p, x, y + 0.7, GRIT[4]); PF.px(p, x + d, y + 0.7, GRIT[4]); PF.px(p, x + 2 * d, y + 0.7, GRIT[3]);
  }
  for (const x of [6.5, 10.5]) { PF.px(p, x, 4.6, '#ffb43a'); PF.px(p, x, 3.6, '#ffe38a'); }
  PF.outline(p, { color: '#1c0e06' });
  for (const [x, y] of [[2, 17], [14, 18], [4, 19], [13, 15]]) if ((x + f) % 3) PF.px(p, x + (f % 2), y, GRIT[3]);   // grains flung off the tip
  return p;
}
// Барханный скорпион: a dark rust-brown scorpion, claws forward, the tail curled over its back with a venom-green sting;
// `up` rears the tail high and the sting glows (the windup of its strike)
function mkScorpion(f, up = 0) {
  const p = PF.create(30, up ? 24 : 19), oy = up ? 5 : 0;
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.2;
  for (let i = 0; i < 4; i++) {   // far legs
    const x = 9 + i * 3, k = (i % 2 ? 1 : -1) * sw;
    PF.line(p, x, 12 + oy, x - 1.5 + k, 17 + oy, SCORP[1]);
  }
  // the tail: a chain of segments up and over the back, ending in the sting
  const tail = up ? [[8, 16], [6, 12.5], [6, 8.5], [8, 5], [11.5, 2.8], [15.5, 2.4], [19, 4]] : [[8, 11.5], [5.5, 9.5], [4.8, 6.6], [6.2, 4], [9.2, 3.2], [12, 4.4]];
  tail.forEach(([x, y], i) => { if (i) PF.ellipse(p, x, y, 2.1 - i * 0.14, 1.9 - i * 0.12, SCORP, { bias: 0.35 }); });
  const [tx, sy] = tail[tail.length - 1];
  if (up) PF.poly(p, [[tx - 1, sy - 0.6], [tx + 2.6, sy + 1.2], [tx + 1.4, sy + 4.4], [tx - 0.6, sy + 1.6]], VENOM, { flat: 0.4 });   // the sting, swung forward and down
  else PF.poly(p, [[tx + 0.5, sy - 1.3], [tx + 3.4, sy + 0.6], [tx + 0.8, sy + 1.4]], VENOM.slice(0, 3), { flat: 0.5 });
  // body: a flat plated oval with three back ridges, the head end towards +x
  PF.ellipse(p, 14, 12 + oy, 7.6, 3.6, SCORP, { bias: 0.25 });
  for (const x of [11, 14, 17]) PF.line(p, x, 9.2 + oy, x - 0.6, 14.4 + oy, SCORP[1]);
  PF.ellipse(p, 21.5, 12.2 + oy, 3.2, 2.6, SCORP, { bias: 0.25 });
  PF.px(p, 22.4, 11 + oy, '#ff5a2e'); PF.px(p, 23.4, 11.2 + oy, '#ffa040');   // small red eyes
  // the claws: an arm forward each side, the pincers opening and closing with the walk
  const op = f % 2 ? 1 : 0;
  for (const [ay, tone] of [[10.5, SCORP.slice(0, 4)], [14, SCORP]]) {
    PF.capsule(p, 22, ay + oy, 25.5, ay + (ay < 12 ? -1.5 : 1.2) + oy, 1, 0.9, tone);
    const cx = 27, cy = ay + (ay < 12 ? -1.6 : 1.4) + oy;
    PF.ellipse(p, cx, cy, 2, 1.5, tone, { bias: 0.3 });
    PF.line(p, cx + 1.4, cy - 0.6 - op * 0.6, cx + 2.6, cy - 1.2 - op, tone[2]); PF.line(p, cx + 1.4, cy + 0.6 + op * 0.6, cx + 2.6, cy + 1 + op, tone[2]);
  }
  for (let i = 0; i < 4; i++) {   // near legs
    const x = 10 + i * 3, k = (i % 2 ? -1 : 1) * sw;
    PF.line(p, x, 14 + oy, x + 1.2 + k, 18 + oy, SCORP[2]); PF.px(p, Math.round(x + 1.2 + k), Math.round(18 + oy), SCORP[0]);
  }
  PF.line(p, 9, 10 + oy, 19, 10 + oy, SCORP[4]);   // the sun on its back plates
  PF.outline(p, { color: '#120604' });
  if (up) { PF.px(p, Math.round(tx + 1), Math.round(sy + 1), '#ffffff'); PF.px(p, Math.round(tx + 1.4), Math.round(sy + 5) + f % 2, VENOM[3]); }   // a drop of venom glistens on the sting
  return p;
}
// ripples the wind combs into the sand: a few long wavy strokes, darker in the troughs and lit on the crests
function mkRipple(v) {
  const p = PF.create(30, 9);
  for (let k = 0; k < (v ? 4 : 3); k++) {
    const y0 = 1.5 + k * 2.2, x0 = k % 2 ? 3 : 0, len = v ? 26 - k * 3 : 22 - k * 4;
    for (let x = 0; x < len; x++) {
      const y = y0 + Math.sin((x + k * 5) * 0.35) * 0.8;
      PF.px(p, x0 + x, y, DUNE[1]); if (x % 3) PF.px(p, x0 + x, y - 1, DUNE[4]);
    }
  }
  return p;
}
function mkSandRock(v) {   // a wind-worn lump of ochre stone, sand drifted up its foot
  const p = PF.create(17, 12);
  PF.ellipse(p, 8, 6.5, v ? 6.6 : 5.4, v ? 4.6 : 4, R.ochre, { bias: 0.3 });
  if (v) PF.ellipse(p, 13, 8, 3, 2.4, R.ochre, { bias: 0.3 });
  PF.line(p, 4, 5, 9, 4, R.ochre[1]); PF.line(p, 6, 7.5, 11, 7, R.ochre[1]);   // the bands the wind cut
  PF.ellipse(p, 8, 10.4, v ? 8 : 6.6, 1.6, DUNE.slice(1, 4), { rim: false, flat: 0.6 });
  return PF.outline(p, { color: '#2a1608' });
}
// the stone head of a fallen colossus, sunk to the chin in a dune: calm eyes, a cracked brow, a chipped nose
function mkStatue(v) {
  const p = PF.create(24, 22);
  PF.ellipse(p, 12, 11, 8, 9, R.ochre, { bias: 0.25, clip: (x, y) => y < 18.5 });
  PF.box(p, 4.5, 3, 15, 4.5, R.ochre.slice(0, 4), { r: 1.4 });   // a plain headband
  PF.line(p, 5, 7.6, 19, 7.6, R.ochre[1]);
  for (const x of [8.5, 15.5]) { PF.line(p, x - 2, 9.6, x + 1.5, 9.6, R.ochre[1]); PF.line(p, x - 1.5, 10.6, x + 1.5, 10.6, R.ochre[0]); }   // brows over half-shut eyes
  PF.poly(p, [[11.6, 10], [13, 10], [13.8, 14.4], [11.4, 14.4]], R.ochre.slice(1, 5), { flat: 0.5 }); PF.line(p, 11.2, 14.6, 13.8, 14.6, R.ochre[0]);   // the nose, its tip chipped
  PF.line(p, 9.6, 16.4, 15, 16.4, R.ochre[0]); PF.line(p, 10.6, 17.2, 14, 17.2, R.ochre[3]);   // closed lips
  if (v) { PF.line(p, 14, 3, 17, 8, R.ochre[0]); PF.line(p, 17, 8, 16, 11, R.ochre[0]); }   // a long crack down the brow
  else PF.poly(p, [[16, 3], [20, 3], [19.5, 7]], DUNE.slice(1, 4), { flat: 0.6 });   // sand heaped in a broken corner
  PF.ellipse(p, 12, 19, 11.5, 3, DUNE.slice(1, 4), { flat: 0.5, bias: 0.4 });   // the dune it sinks into
  return PF.outline(p, { color: '#2a1608' });
}
// Поющий лик: a statue head like the others in the dunes, but with a golden sign on its brow; awake, its eyes kindle and it
// opens its mouth to sing (frames 1–2: the mouth opens and closes with the song)
function mkFace(f) {
  const p = PF.create(24, 22), G = ['#7a4a08', '#c88a18', '#ffd24a', '#fff2a0'];
  PF.ellipse(p, 12, 11, 8, 9, R.ochre, { bias: 0.25, clip: (x, y) => y < 18.5 });
  PF.box(p, 4.5, 3, 15, 4.5, R.ochre.slice(0, 4), { r: 1.4 });   // the headband
  PF.line(p, 5, 7.6, 19, 7.6, R.ochre[1]);
  PF.poly(p, [[12, 2.4], [14.6, 5.2], [12, 8], [9.4, 5.2]], G, { bias: 0.4 }); PF.px(p, 12, 4, G[3]); PF.px(p, 11.4, 4.8, G[3]);   // the golden sign on its brow
  for (const x of [8.5, 15.5]) {
    PF.line(p, x - 2, 9.6, x + 1.5, 9.6, R.ochre[1]);
    if (f) { PF.line(p, x - 1.5, 10.6, x + 1.5, 10.6, '#2a1608'); PF.line(p, x - 1, 11.4, x + 1, 11.4, '#2a1608'); PF.px(p, x, 11, G[3]); PF.px(p, x - 0.6, 10.8, G[2]); }   // eyes open and kindled
    else PF.line(p, x - 1.5, 10.6, x + 1.5, 10.6, R.ochre[0]);   // half-shut
  }
  PF.poly(p, [[11.6, 10], [13, 10], [13.8, 14.4], [11.4, 14.4]], R.ochre.slice(1, 5), { flat: 0.5 }); PF.line(p, 11.2, 14.6, 13.8, 14.6, R.ochre[0]);
  if (!f) { PF.line(p, 9.6, 16.4, 15, 16.4, R.ochre[0]); PF.line(p, 10.6, 17.2, 14, 17.2, R.ochre[3]); }
  PF.poly(p, [[16, 3], [20, 3], [19.5, 7]], DUNE.slice(1, 4), { flat: 0.6 });
  PF.ellipse(p, 12, 19, 11.5, 3, DUNE.slice(1, 4), { flat: 0.5, bias: 0.4 });
  if (f) {
    PF.ellipse(p, 12.4, 16, f === 2 ? 2.4 : 1.8, f === 2 ? 1.8 : 1.2, ['#1a0c04', '#2a1608', '#3a2410'], { rim: false });   // the singing mouth, just over the sand
    for (let i = 0; i < 3; i++) PF.px(p, 5 + i * 6 + f, 19.6 - (i % 2), DUNE[4]);   // sand trickling as it hums
  }
  return PF.outline(p, { color: '#2a1608' });
}
function mkPillar() {   // a broken pillar of ochre stone, its fluting worn smooth on the windward side
  const p = PF.create(14, 26);
  PF.box(p, 1, 21, 12, 4, R.ochre, { r: 1 });
  PF.box(p, 2.5, 7, 9, 15, R.ochre, { r: 1 });
  for (const x of [5, 7.5, 10]) PF.line(p, x, 8, x, 20, R.ochre[1]);
  PF.poly(p, [[2.5, 8], [4, 2.5], [6, 5.5], [8, 1.5], [9.5, 5], [11.5, 3.5], [11.5, 8]], R.ochre);
  PF.ellipse(p, 9.5, 23.5, 5, 2, DUNE.slice(1, 4), { flat: 0.6, rim: false });
  return PF.outline(p, { color: '#2a1608' });
}
function mkHornSkull() {   // the bleached skull of a horned beast, half in the sand
  const p = PF.create(20, 11);
  PF.ellipse(p, 10, 6.5, 4.2, 3.4, R.bone);
  PF.box(p, 8, 7.5, 4, 3.2, R.bone.slice(0, 4), { r: 1 });
  PF.capsule(p, 6.6, 5, 2.4, 2.2, 1.2, 0.6, R.bone); PF.px(p, 1.6, 3, R.bone[2]);
  PF.capsule(p, 13.4, 5, 17.6, 2.2, 1.2, 0.6, R.bone); PF.px(p, 18.4, 3, R.bone[2]);
  PF.px(p, 8.5, 6, R.bone[0]); PF.px(p, 11.5, 6, R.bone[0]); PF.px(p, 9.5, 9.5, R.bone[1]); PF.px(p, 10.5, 9.5, R.bone[1]);
  PF.ellipse(p, 13, 9.6, 4, 1.2, DUNE.slice(1, 4), { flat: 0.6, rim: false });
  return PF.outline(p, { color: '#2a1608' });
}
function mkDryBush(v) {   // a tangle of grey-brown thorny twigs
  const p = PF.create(17, 12);
  const tw = ['#3a2a1c', '#6a5038', '#9a8060'];
  const rays = v ? [[-2.4, 6], [-1.9, 7], [-1.4, 8], [-1, 6.5], [-0.6, 7.5], [-0.2, 5]] : [[-2.6, 5.5], [-2, 7], [-1.5, 6], [-1, 7.5], [-0.5, 6]];
  for (const [a, L] of rays) {
    const x1 = 8.5 + Math.cos(a) * L, y1 = 10.5 + Math.sin(a) * L;
    PF.line(p, 8.5, 10.5, x1, y1, tw[1]);
    PF.line(p, (8.5 + x1) / 2, (10.5 + y1) / 2, (8.5 + x1) / 2 + Math.cos(a + 0.7) * 2.4, (10.5 + y1) / 2 + Math.sin(a + 0.7) * 2.4, tw[2]);
  }
  PF.ellipse(p, 8.5, 10.8, 3, 1, tw, { rim: false });
  return PF.outline(p, { color: '#22140a' });
}
function mkUrn() {   // a big clay jar, cracked open, the shards beside it
  const p = PF.create(16, 15);
  PF.ellipse(p, 6.5, 8.5, 4.8, 5.4, TERRA, { bias: 0.3 });
  PF.box(p, 4, 2, 5, 2.4, TERRA.slice(0, 4), { r: 0.8 });
  PF.line(p, 2.5, 7.5, 10.5, 7.5, TERRA[4]); PF.line(p, 2.5, 9, 10.5, 9, TERRA[1]);   // a painted band
  PF.poly(p, [[8, 5.5], [11.5, 7], [11, 12], [8.5, 10]], ['#1a0a06', '#2e140c'], { rim: false, flat: 1 });   // the dark hole of the break
  for (const [x, y, r] of [[13, 12.5, 1.8], [10.5, 13.4, 1.2]]) PF.ellipse(p, x, y, r, r * 0.6, TERRA.slice(1), { bias: 0.3 });
  return PF.outline(p, { color: '#22100a' });
}
// a dune's shadowed lee: a darker crescent of sand with the wind's ripples on it (ground patch)
function mkDuneShade(v) {
  const p = PF.create(50, 20);
  const n = (x, y) => (Math.sin(x * 0.9 + y * 2.1 + v) + Math.sin(x * 0.37 - y * 1.3)) * 0.05;
  PF.ellipse(p, 25, 11, 23, 7.5, ['#9e7646', '#a47c4a'], { rim: false, dither: 0, flat: 0, clip: (x, y) => Math.hypot((x - 25) / 23, (y - 11) / 7.5) < 0.92 + n(x, y) && Math.hypot((x - 25 - 4) / 21, (y - 6.5) / 6.5) > 0.9 });
  for (let k = 0; k < 4; k++) for (let x = 6 + k * 3; x < 44 - k * 4; x++) {
    const y = 10 + k * 2 + Math.sin(x * 0.4 + k * 2 + v) * 0.7;
    if (p.px[Math.floor(y) * 50 + x]) PF.px(p, x, y, x % 4 ? '#8e683c' : '#b48a54');
  }
  return p;
}
// Поющие пески: Бархан, seen from above, its middle in the middle of the picture. A gentle slope rippled by the wind rises to
// a sharp pale crest, behind it the steep side falls away in shadow, the horns run out to nothing. Three ways its hollow may
// open (down, down right, right; the other two are these turned over), each whole (even frames) and with all its sand slid
// down in tongues (odd): the renderer cuts the pieces out of the one or the other
const BARKHAN = { w: 180, out: 27, in: 21, ramp: ['#54361c', '#6e4a28', '#8c6638', '#a88250', '#c09a62', '#d6b47a', '#ecd29c', '#fdf0c8'] };
function mkBarkhan(f) {
  const B = BARKHAN, C = CONFIG.barkhan, p = PF.create(B.w, B.w), c = B.w / 2, R = C.r * 1.7, back = [1.5, 1.25, 1][f >> 1] * Math.PI, slid = f % 2 === 1;
  const n = (x, y) => Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, rnd = (x, y) => n(x, y) - Math.floor(n(x, y));
  const put = (x, y, T) => { const v = Math.floor(T + 0.5 + PF.dither(x, y) * 0.7); PF.px(p, x, y, B.ramp[Math.max(0, Math.min(7, v))]); };
  for (let y = 0; y < B.w; y++) for (let x = 0; x < B.w; x++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, d = Math.hypot(dx, dy);
    let a = Math.atan2(dy, dx) - back; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    const q = a / (C.span / 2 + 0.06); if (Math.abs(q) >= 1 || d < 12) continue;
    const w = Math.pow(1 - Math.pow(Math.abs(q), 2.6), 0.75), wo = B.out * w * (1 + 0.06 * Math.sin(a * 5 + f)), wi = B.in * w, u = (d - R) / Math.max(1, wo), v = (R - d) / Math.max(1, wi), dit = PF.dither(x, y) + 0.5;
    const seg = (a / C.span + 0.5) * C.n, streak = rnd(Math.floor(a * 26), f >> 1) - 0.5, top = 0.34 + 0.1 * Math.sin(a * 17) + 0.06 * Math.sin(a * 41);
    if (u >= (slid ? top : 0) && u < 1) {   // the windward slope, ripples along it
      const rip = (d + 2.2 * Math.sin(a * 9 + d * 0.05) + 1.2 * Math.sin(a * 23)) / 6.5, r = rip - Math.floor(rip);
      if (u > 0.82 && dit > (1 - u) / 0.18) continue;   // it runs out into the plain
      put(x, y, 5.9 - u * 2.3 + (r < 0.2 ? -1 : r < 0.42 ? 0.7 : 0) - (slid && u < top + 0.08 ? 2.2 : 0));   // (slid: a broken scarp at the top)
    } else if (!slid && d >= R - wi * 1.35 && d <= R) {   // the steep side, darkest under the crest, streaks down it; its shadow on the floor
      if (v > 1) { if (dit < 0.55 * (1.35 - v) / 0.35 + 0.1) put(x, y, 2.2); continue; }
      put(x, y, 0.5 + v * 1.5 + streak * 1.1);
    } else if (slid && u < top) {   // tongues of slid sand, each with a pale lip and a line of shadow under it
      const lobe = 1.35 + 0.42 * Math.sqrt(Math.abs(Math.sin(seg * Math.PI))) + 0.1 * Math.sin(a * 7 + 1), e = (lobe - v) * wi, fine = rnd(Math.floor(x / 2), y) - 0.5;
      if (e < -2 || w < 0.2) continue;
      put(x, y, e < 0 ? 1.8 : e < 1.6 ? 6 : 4.9 - Math.max(0, Math.min(1, v / lobe)) * 1.1 + streak * 0.8 + fine * 0.9 + (e < 5 ? 0.6 : 0));
    }
    if (!slid && w > 0.12 && Math.abs(d - R) < 1.1) put(x, y, 7);   // the crest
  }
  return p;
}
// …its picture for the lists: the same dune, small
// Сумеречный лес: Избушка на курьих ножках, without the legs (render.js draws those). Rays are cast at a log cabin made of a few
// convex blocks, `u` to the right of its door, `v` out of the door, `z` up, so it can look any way: `f` % 24 twenty-fourths of a
// turn from the right, the door shut, then open. HUT.x, HUT.y: where the middle of its floor lies in the picture
const HUT = { w: 70, h: 72, x: 35, y: 52 };
const HUT_WOOD = ['#2e1a16', '#54301f', '#7d4d2a', '#a8713a', '#cf9c55', '#efc987'], HUT_ROOF = ['#3a1420', '#5e2028', '#8a3330', '#b64f38', '#dc7c48', '#f4ac6a'], HUT_TRIM = ['#7a6a8a', '#b8a8b0', '#efe0c0', '#fff6dc'];
const HUT_BLUE = ['#1c2c5c', '#2a4c90', '#3f7cc4', '#6ab0ea'], HUT_BRICK = ['#4a2428', '#7c3a34', '#a85544', '#cc7a5c'];
const HUT_BLOCKS = (() => {   // each a list of planes [nu, nv, nz, c, side]: inside is where nu·u + nv·v + nz·z <= c
  const box = (id, u0, u1, v0, v1, z0, z1) => ({ id, p: [[1, 0, 0, u1], [-1, 0, 0, -u0], [0, 1, 0, v1], [0, -1, 0, -v0], [0, 0, 1, z1], [0, 0, -1, -z0]] }), q = 1 / Math.hypot(0.9, 1);
  return [
    { id: 'body', p: [[1, 0, 0, 16], [-1, 0, 0, 16], [0, 1, 0, 14], [0, -1, 0, 14], [0, 0, -1, 0], [0.9 * q, 0, q, 35 * q], [-0.9 * q, 0, q, 35 * q]] },
    { id: 'roof', p: [[-1, 0, 0, 0], [1, 0, 0, 22], [0, 1, 0, 19], [0, -1, 0, 19], [0.9 * q, 0, q, 39 * q], [-0.9 * q, 0, -q, -35 * q]] },
    { id: 'roof', p: [[1, 0, 0, 0], [-1, 0, 0, 22], [0, 1, 0, 19], [0, -1, 0, 19], [-0.9 * q, 0, q, 39 * q], [0.9 * q, 0, -q, -35 * q]] },
    box('beam', -18, 18, -16, 16, -3, 1), box('sill', -7, 7, 14, 19, -1, 1.5), box('flue', 6, 12, -9, -3, 26, 45), box('horse', -1.6, 1.6, 17, 23, 36, 43),
  ];
})();
function hutPaint(id, n, u, v, z, open) {   // the ramp and the lightness (added) of a spot of a block, `n` which way its face looks
  const log = (o, len) => { const r = ((z + 40) % 4) / 4, end = len - Math.abs(o); return end < 2.6 && end > -1 ? [HUT_WOOD, r < 0.25 ? -0.5 : 0.32] : [HUT_WOOD, r < 0.25 ? -0.42 : r > 0.75 ? 0.2 : 0.04]; };
  const pane = (a, b, w, h) => Math.abs(a) < 0.6 || Math.abs(b) < 0.6 ? [HUT_TRIM, 0.2] : [['#ffb43a', '#ffd45a', '#fff0a0'], (b / h) * 0.3 - a / w * 0.15 + 0.25];
  if (id === 'roof') {
    if (n[2] < -0.1) return [HUT_ROOF, -0.7];
    if (Math.abs(n[1]) > 0.5 || Math.abs(n[0]) > 0.95) { const t = (Math.abs(u) + 40) % 4; return [HUT_TRIM, t < 1.2 ? -0.45 : 0.1]; }   // the carved edge
    const a = Math.abs(u), row = Math.floor(a / 3.4), g = (a / 3.4) % 1, t = ((v + (row % 2) * 2.2 + 50) / 4.4) % 1;   // shingles, a little moss
    if (a < 1.4) return [HUT_ROOF, 0.32];
    const m = Math.sin(row * 7.1 + Math.floor((v + (row % 2) * 2.2 + 50) / 4.4) * 3.7); if (m > 0.8 && g > 0.3) return [['#3a4a24', '#5c7432', '#8aa046'], 0.05];
    return [HUT_ROOF, (g > 0.72 ? -0.36 : t < 0.2 ? -0.22 : m * 0.1 + 0.05)];
  }
  if (id === 'flue') return n[2] > 0.5 ? [['#1a0e14'], 0] : z > 42.5 ? [HUT_TRIM, 0] : [HUT_BRICK, (z % 3) < 0.7 || (((n[0] ? v : u) + Math.floor(z / 3) * 2 + 40) % 4) < 0.7 ? -0.35 : 0.08];
  if (id === 'horse') return [HUT_TRIM, z > 41 ? 0.1 : -0.1];
  if (id === 'sill') return [HUT_WOOD, 0.2];
  if (id === 'beam') return [HUT_WOOD, z < -1.6 ? -0.35 : -0.12];
  if (n[1] > 0.5) {   // the front: a door in a carved frame, a window either side, a round one under the ridge
    if (Math.abs(u) < 5 && z < 14.5 && (z < 11 || Math.hypot(u, z - 10) < 5)) {
      if (open) return [['#ff8a2a', '#ffb84a', '#ffe08a', '#fff6cc'], 0.45 - z * 0.05 - Math.abs(u) * 0.05];
      if (Math.hypot(u - 3, z - 6.5) < 1) return [['#ffe28a'], 0];
      return [HUT_BLUE, ((u + 20) % 3.4) < 0.7 ? -0.35 : 0.2];
    }
    if (Math.abs(u) < 7 && z < 17 && (z < 11 || Math.hypot(u, z - 10) < 7)) return [HUT_TRIM, 0.2];
    if (Math.hypot(u, z - 24) < 2.6) return [['#ffb43a', '#ffd45a', '#fff0a0'], 0.3]; if (Math.hypot(u, z - 24) < 3.8) return [HUT_TRIM, 0.1];
    if (Math.abs(Math.abs(u) - 11) < 2.4 && Math.abs(z - 9) < 3.4) return pane(Math.abs(u) - 11, z - 9, 2.4, 3.4);
    if (Math.abs(Math.abs(u) - 11) < 3.4 && Math.abs(z - 9) < 4.4) return [HUT_BLUE, 0.3];
    return log(u, 16);
  }
  if (n[1] < -0.5) {   // the back: bare logs, a little window boarded up
    if (Math.abs(u) < 4 && Math.abs(z - 11) < 4) return Math.abs(u - (z - 11)) < 1.3 || Math.abs(u + (z - 11)) < 1.3 ? [HUT_WOOD, 0.35] : [['#1c1018', '#2c1a22'], 0];
    return log(u, 16);
  }
  if (Math.abs(n[0]) > 0.5) {   // the sides: a window with shutters
    if (Math.abs(v) < 3.4 && Math.abs(z - 9.5) < 4) return pane(v, z - 9.5, 3.4, 4);
    if (Math.abs(v) < 7.4 && Math.abs(z - 9.5) < 4.6) return Math.abs(v) < 4.4 ? [HUT_TRIM, 0.1] : [HUT_BLUE, ((z + 20) % 2) < 0.6 ? -0.15 : 0.25];
    return log(v, 14);
  }
  return [HUT_WOOD, 0];
}
function mkHut(f) { return castBlocks(HUT, HUT_BLOCKS, f % 24 * Math.PI / 12, (id, n, u, v, z) => hutPaint(id, n, u, v, z, f >= 24)); }
// a picture `S` {w, h, x, y: where the middle of the floor lies, k: pixels a unit (1), grain: of the dither (1)} of a few convex blocks turned so that their front looks at angle
// `a`, by casting a ray through each pixel; `paint` gives the ramp and the lightness of the spot it meets
function castBlocks(S, blocks, a, paint) {
  const p = PF.create(S.w, S.h), k = S.k || 1, grain = (S.grain || 1) * 0.09, EL = (S.el || 33) * Math.PI / 180, ce = Math.cos(EL), se = Math.sin(EL), fx = Math.cos(a), fy = Math.sin(a), L = [-0.5, 0.5, 0.707];
  const V = [ce * fx, ce * fy, se];   // towards us, seen from the house: across the door, out of it, up
  for (let j = 1; j < S.h - 1; j++) for (let i = 1; i < S.w - 1; i++) {
    const X = (i + 0.5 - S.x) / k, Y = (j + 0.5 - S.y) / k, by = Y * se, b = [X * -fy + by * fx, X * fx + by * fy, -Y * ce];
    let D = -1e9, hit = null, face = null;
    for (const B of blocks) {
      let hi = 1e9, lo = -1e9, F = null;
      for (const q of B.p) {
        const nv = q[0] * V[0] + q[1] * V[1] + q[2] * V[2], r = q[3] - (q[0] * b[0] + q[1] * b[1] + q[2] * b[2]);
        if (nv > 1e-9) { const d = r / nv; if (d < hi) { hi = d; F = q; } } else if (nv < -1e-9) { const d = r / nv; if (d > lo) lo = d; } else if (r < 0) { hi = -1e9; break; }
      }
      if (hi >= lo && hi > D && hi > -1e8) { D = hi; hit = B.id; face = F; }
    }
    if (!hit) continue;
    const u = b[0] + D * V[0], v = b[1] + D * V[1], z = b[2] + D * V[2], wx = face[0] * -fy + face[1] * fx, wy = face[0] * fx + face[1] * fy;
    const [ramp, add] = paint(hit, face, u, v, z), t = Math.max(0, Math.min(0.999, 0.42 + 0.42 * (wx * L[0] + wy * L[1] + face[2] * L[2]) + add + PF.dither(i, j) * grain));
    PF.px(p, i, j, ramp[Math.floor(t * ramp.length)]);
  }
  return PF.outline(p, { ink: '#1a0a14', amount: 0.75 });
}
// Каменное домино: a tall slab with pips cut in both its faces, seen from higher up than the houses (so that a fallen one is as long as it is on the
// ground). Two kinds (of stone, of crystal) × 9 ways it falls (from straight up the screen round by the right to straight down) × 5 tilts, from upright to flat
const DOMINO_CUT = [{ w: 58, h: 77, x: 12, y: 42, k: 1, el: 50, grain: 0.7, W: 9, T: 3.2, H: 36 }, { w: 66, h: 91, x: 13, y: 50, k: 1, el: 50, grain: 0.3, W: 10.5, T: 3, H: 43 }];
const DOMINO_RAMP = [['#2c2838', '#4a4658', '#6c687a', '#918d9c', '#b6b2bc', '#d8d5da'], ['#142c70', '#2450a4', '#3c80d4', '#64b0f0', '#a0deff', '#ecfaff']];
const DOMINO_TILT = [0, 26, 52, 76, 90], DOMINO_PIPS = [[-4.4, 6.5], [4.4, 14], [-4.4, 23], [0, 27.5], [4.4, 32], [0, 10.2]];
// Тугой лук and Верная стрела. `bow`: 16 ways round × 4 (0 the string slack … 3 drawn to the full, from 1 on with an arrow) × 2 skins (wood bound with birch bark, gilded);
// `bowarrow`: an arrow, 16 ways × 3 (plain, shot at the golden gleam, the faithful one); `bowstuck`: a faithful one in the ground, 6 pictures of its swaying
const BOW_WOOD = [['#2c1712', '#5e3420', '#93582e', '#c98a48', '#f2cd8c', '#efe6d4', '#b9a58c'], ['#4a1c10', '#a05410', '#e0921c', '#ffcc4c', '#fff6c8', '#d8344a', '#ff7a80']];   // ink, four shades, the binding light and dark
const BOW_ARROW = [['#241a24', '#a87848', '#e2bc80', '#9aa8c0', '#f4f8ff', '#c22e34', '#f4f0e8'], ['#4a1c08', '#d88a18', '#ffe07a', '#ffd040', '#ffffff', '#ff8a2a', '#fff2b0'], ['#231c40', '#b8c4e0', '#ffffff', '#ffd45a', '#fff8d8', '#ff5a3c', '#ffc23c']];   // ink, shaft dark and light, head dark and light, feathers
const bowU = (v, d) => { const q = Math.abs(v) / 14; return 6 - q * q * (5 + 4.4 * d) + (q > 0.82 ? (q - 0.82) * 14 : 0); };   // its limb: how far ahead of the hand, at `v` to the side, drawn by `d`
function bowShaft(p, m, C, ca, sa, u0, u1) {   // an arrow along the way (ca, sa), its nock at u0, its point at u1, seen in a picture whose middle is m
  const dot = (u, v, c) => PF.px(p, Math.round(m + u * ca - v * sa), Math.round(m + u * sa + v * ca), c);
  for (let u = u0; u <= u1 - 4; u += 0.5) { dot(u, 0, C[2]); dot(u, 0.8, C[1]); }
  for (let u = u1 - 5; u <= u1; u += 0.4) { const w = (u1 - u) / 5 * 2.6; for (let v = -w; v <= w; v += 0.5) dot(u, v, v < 0 ? C[4] : C[3]); }
  for (let u = u0; u <= u0 + 5; u += 0.5) for (const n of [-1, 1]) for (let k = 1; k <= 2.6; k += 0.6) dot(u - k * 0.7, n * k, Math.floor(u - u0) % 3 === 1 ? C[6] : C[5]);
}
function mkBow(f) {
  const p = PF.create(41, 41), skin = f >= 64 ? 1 : 0, C = BOW_WOOD[skin], a = (f >> 2) % 16 / 16 * Math.PI * 2, d = f % 4 / 3, ca = Math.cos(a), sa = Math.sin(a), m = 20;
  const dot = (u, v, c) => PF.px(p, Math.round(m + u * ca - v * sa), Math.round(m + u * sa + v * ca), c);
  for (let v = -14; v <= 14; v += 0.25) {   // the limbs, thick at the hand
    const u = bowU(v, d), w = 1.7 - Math.abs(v) * 0.05, bark = Math.abs(v) < 2.4 || Math.abs(Math.abs(v) - 7.5) < 1;
    for (let k = -w; k <= w; k += 0.4) { const lit = -(k * (ca * 0.4 + sa * 0.85)) / w; dot(u + k, v, bark ? C[lit > -0.1 ? 5 : 6] : C[lit > 0.55 ? 4 : lit > 0 ? 3 : lit > -0.55 ? 2 : 1]); }
  }
  const out = PF.outline(p, { ink: C[0], amount: 1 }), t = bowU(14, d) - 0.4, n = t - 9 * d, line = (u0, v0, u1, v1) => { const k = Math.ceil(Math.hypot(u1 - u0, v1 - v0) * 2); for (let i = 0; i <= k; i++) { const u = u0 + (u1 - u0) * i / k, v = v0 + (v1 - v0) * i / k; PF.px(out, Math.round(m + u * ca - v * sa), Math.round(m + u * sa + v * ca), skin ? '#fff6d0' : '#e8ecf8'); } };
  line(t, 13.6, n, 0); line(t, -13.6, n, 0);
  if (d > 0) { const q = PF.create(41, 41); bowShaft(q, m, BOW_ARROW[skin ? 2 : 0], ca, sa, n, Math.min(19, n + 21)); PF.outline(q, { ink: BOW_ARROW[skin ? 2 : 0][0], amount: 1 }); q.px.forEach((c, i) => { if (c) out.px[i] = c; }); }
  return out;
}
function mkBowArrow(f) {
  const p = PF.create(33, 33), a = f % 16 / 16 * Math.PI * 2, C = BOW_ARROW[f >> 4];
  bowShaft(p, 16, C, Math.cos(a), Math.sin(a), -11, 13);
  return PF.outline(p, { ink: C[0], amount: 1 });
}
function mkBowStuck(f) {
  const p = PF.create(17, 25), C = BOW_ARROW[2], a = -Math.PI / 2 + 0.32 + [0, 0.12, 0.05, -0.1, -0.05, 0.03][f], ca = Math.cos(a), sa = Math.sin(a);
  for (let u = 0; u <= 17; u += 0.5) { PF.px(p, Math.round(5 + u * ca), Math.round(22 + u * sa), C[2]); PF.px(p, Math.round(6 + u * ca), Math.round(22 + u * sa), C[1]); }
  for (let u = 12; u <= 17; u += 0.5) for (const n of [-1, 1]) for (let k = 1; k <= 2.6; k += 0.6) PF.px(p, Math.round(5.4 + (u + k * 0.7) * ca - n * k * sa), Math.round(22 + (u + k * 0.7) * sa + n * k * ca), Math.floor(u) % 3 === 1 ? C[6] : C[5]);
  for (const [x, y] of [[4, 23], [5, 23], [6, 23], [7, 23], [3, 24], [5, 24], [8, 24]]) PF.px(p, x, y, '#6a4a34');   // the earth it has thrown up
  return PF.outline(p, { ink: C[0], amount: 1 });
}
function bowIcon(p, gold) {   // the bow, bent, its arrow to the upper right
  const C = BOW_WOOD[gold], A = BOW_ARROW[gold ? 2 : 0], c = Math.SQRT1_2, at = (u, v) => [Math.round(7.5 + (u + v) * c), Math.round(8.5 + (v - u) * c)];
  for (let v = -8.6; v <= 8.6; v += 0.3) { const q = Math.abs(v) / 8.6, u = 3.4 - q * q * 5; for (const [k, o] of [[-1.3, 1], [1.4, 0], [-0.5, gold ? 2 : 2], [0.5, 3]]) { const [x, y] = at(u + k, v); PF.px(p, x, y, o === 0 ? C[0] : Math.abs(v) < 1.4 ? C[5] : C[o + (k > 0 && gold ? 1 : 0)]); } }
  for (const m of [-1, 1]) for (let i = 0; i <= 18; i++) { const q = i / 18, [x, y] = at(-1.6 - q * 4.6, m * 8.4 * (1 - q)); PF.px(p, x, y, gold ? '#fff6d0' : '#dfe6f6'); }
  for (let u = -8; u <= 7; u += 0.5) { const [x, y] = at(u, 0); PF.px(p, x, y, A[2]); PF.px(p, x, y + 1, A[1]); }
  for (const [u, v, k] of [[9, 0, 4], [8, 0, 4], [7, 1, 3], [7, -1, 4], [6, 1.6, 3], [6, -1.6, 4], [-7, 1.4, 5], [-7, -1.4, 5], [-8.4, 1.4, 6], [-8.4, -1.4, 6]]) { const [x, y] = at(u, v); PF.px(p, x, y, A[k]); }
  if (gold) for (const [x, y] of [[13, 12], [12, 13], [11, 14], [10, 14], [13, 11], [13, 10]]) PF.px(p, x, y, '#ff7a5a');
}
// Городки and Чистая игра. `grdpin`: a turned wooden pin with painted ends, 9 pictures × 2 skins (plain, gilded): 0 it stands, 1 … 8 it lies, each an eighth of
// half a turn farther with the clock (1 along the x axis); `grdbat`: the bat, 16 ways round × 2 skins, its thick end where the way points
const GRD_WOOD = [['#4a2a1a', '#8a5a34', '#c8924e', '#ecc684', '#fff0c4', '#d23c34', '#ff8468'], ['#6a3408', '#b06a10', '#f0a81e', '#ffd860', '#fffbd0', '#2c5cc8', '#8ac4ff']];
const GRD_BAT = [['#33201a', '#6a4028', '#9a6236', '#c88c50', '#e8b878', '#3a3e50', '#aab4cc'], ['#5a2c08', '#a05c10', '#e09a1c', '#ffcf4c', '#fff4b0', '#8c2430', '#ff7a6a']];
function mkGrdPin(f) {
  const p = PF.create(21, 21), C = GRD_WOOD[f >= 9 ? 1 : 0], k = f % 9;
  if (!k) {   // it stands: its round top, and the side below
    for (let y = 3; y <= 17; y++) for (let x = 6; x <= 14; x++) {
      const u = (x - 10) / 4, top = Math.hypot(u, (y - 5) / 2.2) <= 1, low = y >= 5 && y <= 15 && Math.abs(u) <= 1 || Math.hypot(u, (y - 15) / 2.2) <= 1;
      if (!top && !low) continue;
      const lit = -u * 0.7 + 0.15, v = y - Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 2);
      PF.px(p, x, y, top ? Math.hypot(u, (y - 5) / 2.2) < 0.45 ? C[3] : C[4] : v === 5 || v === 6 || v === 11 || v === 12 ? C[lit > 0.3 ? 6 : 5] : C[lit > 0.5 ? 4 : lit > 0 ? 3 : lit > -0.4 ? 2 : 1]);
    }
    return PF.outline(p, { ink: C[0], amount: 1 });
  }
  const a = (k - 1) / 8 * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    const X = x - 10, Y = y - 10, u = X * ca + Y * sa, v = -X * sa + Y * ca;
    if (Math.abs(u) > 7.6 || Math.abs(v) > 3.4 - (Math.abs(u) > 6.8 ? 0.8 : 0)) continue;
    const e = v / 3.4, lit = e * (sa * 0.4 - ca * 0.8) + (1 - Math.abs(e)) * 0.35, m = Math.abs(u);
    PF.px(p, x, y, m > 6.6 ? C[4] : m > 3.4 && m < 5.4 ? C[lit > 0.2 ? 6 : 5] : C[lit > 0.62 ? 4 : lit > 0.05 ? 3 : lit > -0.45 ? 2 : 1]);
  }
  return PF.outline(p, { ink: C[0], amount: 1 });
}
function mkGrdBat(f) {
  const p = PF.create(45, 45), C = GRD_BAT[f >= 16 ? 1 : 0], a = f % 16 / 16 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
  for (let y = 0; y < 45; y++) for (let x = 0; x < 45; x++) {
    const X = x - 22, Y = y - 22, u = X * ca + Y * sa, v = -X * sa + Y * ca, w = u < -14 ? 2.3 : 1.5 + Math.max(0, u + 8) * 0.105;
    if (u < -18 || u > 18 || Math.abs(v) > w) continue;
    const e = v / w, lit = e * (sa * 0.4 - ca * 0.8) + (1 - Math.abs(e)) * 0.3, ring = u > 2 && u < 4 || u > 8 && u < 10 || u > 14 && u < 16.5;
    PF.px(p, x, y, ring ? C[lit > 0.1 ? 6 : 5] : u < -6 && u > -14 ? C[Math.floor(u / 1.5) % 2 ? 5 : 1] : C[lit > 0.6 ? 4 : lit > 0.05 ? 3 : lit > -0.45 ? 2 : 1]);
  }
  return PF.outline(p, { ink: C[0], amount: 1 });
}
function grdIcon(p, gold) {   // three pins, and the bat across them
  const C = GRD_WOOD[gold], B = GRD_BAT[gold];
  for (const [x0, y0] of [[2, 6], [10, 6], [6, 2]]) for (let y = 0; y < 9; y++) for (let x = 0; x < 4; x++) PF.px(p, x0 + x, y0 + y, y === 0 ? C[4] : y === 2 || y === 6 ? C[x < 2 ? 6 : 5] : C[x === 0 ? 4 : x === 3 ? 1 : x === 1 ? 3 : 2]);
  for (let i = 0; i <= 26; i++) {   // from the lower left, thicker to the upper right
    const q = i / 26, x = 0.5 + q * 14, y = 15 - q * 12.5, w = q < 0.3 ? 1 : q < 0.6 ? 2 : 3;
    for (let j = 0; j < w; j++) { PF.px(p, Math.round(x), Math.round(y) + j, q > 0.55 && i % 7 < 2 ? B[6] : B[j ? 2 : 4]); if (j === w - 1) PF.px(p, Math.round(x), Math.round(y) + w, B[0]); }
  }
  if (gold) { for (const [x, y] of [[13, 13], [12, 12], [14, 12], [13, 11], [13, 12]]) PF.px(p, x, y, x === 13 && y === 12 ? '#ffffff' : '#fff2a8'); for (const [x, y] of [[1, 13], [2, 12], [1, 11], [2, 10]]) PF.px(p, x, y, '#ff5a4a'); }
}
function mkDomino(f) {
  const king = f >= 45 ? 1 : 0, S = DOMINO_CUT[king], way = Math.floor(f % 45 / 5), a = way === 4 ? 0.24 : (way / 8 - 0.5) * Math.PI /* never quite edge on */, th = DOMINO_TILT[f % 5] * Math.PI / 180, c = Math.cos(th), n = Math.sin(th), R = DOMINO_RAMP[king], m = S.H / 36, piv = S.T;
  const at = (v0, z0) => [piv + (v0 - piv) * c + z0 * n, -(v0 - piv) * n + z0 * c], side = (ny, nz, v0, z0) => { const [v, z] = at(v0, z0), v1 = ny * c + nz * n, z1 = -ny * n + nz * c; return [0, v1, z1, v1 * v + z1 * z]; };   // it turns about the foot of the face it falls on
  const B = [{ id: 'slab', p: [[1, 0, 0, S.W], [-1, 0, 0, S.W], side(1, 0, S.T, 0), side(-1, 0, -S.T, 0), side(0, 1, 0, S.H), side(0, -1, 0, 0)] }];
  return castBlocks(S, B, a, (id, face, u, v, z) => {
    const h = (v - piv) * n + z * c, broad = face[0] === 0 && Math.abs(face[1] * c - face[2] * n) > 0.5, edge = Math.abs(u) > S.W - 1.3 || h > S.H - 1.6 || h < 1.2;
    if (face[0] !== 0 && Math.abs(h - S.H * 0.5) < 0.9) return [R, -0.4];   // the groove runs round its side
    if (!broad) return [R, (h > S.H - 0.5 ? 0.12 : 0) + (king ? (Math.floor((v * 1.6 + h + 40) / 5) % 4 === 0 ? 0.1 : -0.16) : stoveNoise(Math.floor(h / 2.5), Math.floor((u + v) / 2)) * 0.3 - 0.2)];
    if (edge) return [R, 0.2];
    if (Math.abs(h - S.H * 0.5) < 0.9) return [R, -0.42];
    for (const [x, y] of DOMINO_PIPS) { const d = Math.hypot(u - x * S.W / 9, h - y * m); if (d < 1.9) return king ? [d < 1.2 ? ['#fff6b0'] : ['#ffb84a'], 0] : d < 1.2 ? [['#ffb030', '#ffe08a'], 0.1] : [['#5a2c18'], 0]; }
    if (!king && h < 7 + stoveNoise(Math.floor(u / 2), 7) * 5 && stoveNoise(Math.floor(u), Math.floor(h)) > 0.45) return [['#2c4030', '#44603a', '#64804a'], 0];   // moss
    return [R, king ? (Math.floor((u * 0.8 + h + 40) / 5) % 4 === 0 ? 0.12 : -0.22) : -0.04 + stoveNoise(Math.floor(u / 2), Math.floor(h / 2)) * 0.1];
  });
}
// Печь-погорелица: an old whitewashed stove, sooty and flaking down to the brick, on four stubby brick feet: the arch of its mouth
// in front with an iron door, two little niches over it that glow like eyes, a stub of chimney, a border of painted flowers.
// Six pictures for each sixteenth of a turn, the first way down to the right: 0 and 1 on the walk, 2 the door ajar, 3 and 4 wide open,
// 5 cracked and aglow
const STOVE = { w: 54, h: 68, x: 27, y: 51, k: 1.27, grain: 0.35 };
const STOVE_LIME = ['#4c4048', '#7a6a6c', '#a89a92', '#cfc3b2', '#ece2cc', '#fff8e6'], STOVE_BRICK = ['#3c1c1e', '#6a302a', '#96483a', '#bc6a4c', '#dc9068'], STOVE_IRON = ['#14121a', '#262430', '#403e4c', '#646272', '#9896a4'];
const STOVE_FIRE = ['#8a1e08', '#d8480e', '#ff8a1e', '#ffc84a', '#fff2a8'], STOVE_PAINT = { r: ['#7c2030', '#c23a40', '#e86a58'], b: ['#24406c', '#3a6ea6', '#74a8d4'], g: ['#2c5030', '#4a8048', '#80b468'] };
function stoveBlocks(step) {
  const box = (id, u0, u1, v0, v1, z0, z1) => ({ id, p: [[1, 0, 0, u1], [-1, 0, 0, -u0], [0, 1, 0, v1], [0, -1, 0, -v0], [0, 0, 1, z1], [0, 0, -1, -z0]] });
  const up = i => step < 0 ? 0 : (i + step) % 2 ? 2.2 : 0;   // the feet lift crosswise
  return [box('body', -11.5, 11.5, -10, 10, 4, 22), box('shelf', -9, 9, 10, 13, 7, 9), box('chest', -8.5, 8.5, -10, 2, 22, 28), box('ledge', -12.3, 12.3, -10.8, 10.8, 21, 22.6), box('flue', 0.5, 6.5, -8.5, -3, 28, 39),
    box('foot', -10.5, -5, 4, 9, up(0), 5), box('foot', 5, 10.5, 4, 9, up(1), 5), box('foot', -10.5, -5, -9, -4, up(1), 5), box('foot', 5, 10.5, -9, -4, up(0), 5)];
}
const stoveNoise = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };
function stoveBrick(o, z, wet) { const row = Math.floor(z / 2.6), k = (o + (row % 2) * 2.6 + 60) % 5.2; return [STOVE_BRICK, z % 2.6 < 0.6 || k < 0.7 ? -0.34 : stoveNoise(Math.floor((o + (row % 2) * 2.6 + 60) / 5.2), row) * 0.3 - 0.08 + wet]; }
function stovePaint(id, n, u, v, z, pose) {
  const o = Math.abs(n[0]) > 0.5 ? v : u, open = pose === 3 || pose === 4, cracked = pose === 5;
  const crack = cracked && n[2] < 0.5 && Math.abs(((o * 0.9 + Math.sin(z * 0.9 + o * 0.5) * 2.4 + 60) % 8.6) - 4.3) < 0.75;   // the fire shows between the bricks
  if (crack && id !== 'foot') return [STOVE_FIRE, 0.25 + (1 - z / 30) * 0.3];
  if (id === 'foot') return n[2] > 0.5 ? [STOVE_BRICK, 0] : stoveBrick(o, z + 0.4, cracked ? 0.2 : -0.05);
  if (id === 'flue') { if (n[2] > 0.5) return Math.abs(u - 3.5) < 1.9 && Math.abs(v + 5.7) < 1.7 ? cracked || open ? [STOVE_FIRE, 0] : [['#120c12'], 0] : [STOVE_BRICK, 0.2]; return z > 35 && stoveNoise(Math.floor(o / 2.6), Math.floor(z / 1.6)) > 0.7 ? [STOVE_IRON, -0.2] : stoveBrick(o, z, z > 34 ? -0.2 : 0); }
  if (id === 'shelf') return n[2] > 0.5 ? open || cracked ? [STOVE_FIRE, 0.05 - Math.abs(u) * 0.05] : [STOVE_IRON, 0.1] : [STOVE_BRICK, 0];
  if (id === 'ledge') return [STOVE_LIME, stoveNoise(Math.floor(o / 2), 3) > 0.82 ? -0.5 : 0.1];
  if (n[2] > 0.5) return [STOVE_LIME, id === 'body' ? -0.25 : -0.1 - stoveNoise(Math.floor(u / 2), Math.floor(v / 2)) * 0.2];   // the sleeping shelf, ash on it
  if (id === 'body' && n[1] > 0.5) {   // the front
    const arch = (w, h) => Math.abs(u) < w && z > 8.6 && (z < h - w ? true : Math.hypot(u, z - (h - w)) < w), eye = Math.hypot(Math.abs(u) - 8, z - 17.4);
    if (arch(5.6, 17.6)) {
      if (open) return [STOVE_FIRE, 0.62 - Math.hypot(u, (z - 11) * 0.8) * 0.13 + (pose === 4 ? Math.sin(u * 2.1 + z) * 0.1 : Math.sin(u * 1.7 - z * 1.3) * 0.1)];
      if (cracked) return [STOVE_FIRE, 0.7 - Math.hypot(u, z - 11) * 0.06];
      if (pose === 2 && u > 2.6 - (z - 8) * 0.1) return [STOVE_FIRE, 0.35];
      if (Math.abs(u - (pose === 2 ? -3.2 : 2.6)) < 0.9 && Math.abs(z - 12.5) < 1.7) return [['#d8a84a', '#ffe08a'], 0.2];   // the handle
      return [STOVE_IRON, Math.abs(z - 10.4) < 0.5 || Math.abs(z - 14.8) < 0.5 ? 0.3 : 0.06];
    }
    if (arch(7, 19)) return stoveBrick(u * 1.2, z, -0.06);
    if (eye < 1.9) return [STOVE_FIRE, (open || cracked ? 0.6 : pose === 2 ? 0.45 : 0.22) - eye * 0.12]; if (eye < 2.8) return [STOVE_BRICK, -0.2];
    if (open && u < -6.6 && u > -11.2 && z > 8.6 && z < 15) return [STOVE_IRON, 0.12];   // the door swung aside
    const soot = Math.max(0, 1 - Math.hypot(u * 0.7, z - 20.5) / 6);
    if (stoveNoise(Math.floor((u + 40) / 2.4), Math.floor(z / 2.2)) > 0.86) return stoveBrick(u, z, 0);
    return [STOVE_LIME, 0.02 - soot * 0.6];
  }
  const zz = z - (id === 'chest' ? 22 : 4), W = id === 'chest' ? 6 : Math.abs(n[0]) > 0.5 ? 10 : 11.5;   // the sides and the back
  if (id === 'body') {
    const q = ((o + 60) % 7) - 3.5, r = Math.hypot(q, z - 12.5);   // painted flowers
    if (r < 0.9) return [['#ffd05a'], 0]; if (r < 2.4 && Math.cos(Math.atan2(z - 12.5, q) * 5) > -0.2) return [Math.floor((o + 60) / 7) % 2 ? STOVE_PAINT.r : STOVE_PAINT.b, 0.1];
    if (Math.abs(z - 8.2 - Math.sin(o * 0.9) * 0.7) < 0.55) return [STOVE_PAINT.g, 0];
    if (Math.abs(z - 17.2) < 0.5) return [STOVE_PAINT.r, -0.05];
  }
  if (stoveNoise(Math.floor((o + 40) / 2.6), Math.floor(z / 2.4) + (id === 'chest' ? 9 : 0)) > 0.84 || Math.abs(o) > W - 1.2 && stoveNoise(5, Math.floor(z / 2.6)) > 0.5) return stoveBrick(o, z, -0.04);
  return [STOVE_LIME, -0.02 - Math.max(0, 1 - zz / 5) * 0.2];
}
function mkStove(f) { const pose = f % 6; return castBlocks(STOVE, stoveBlocks(pose < 2 ? pose : -1), Math.floor(f / 6) * Math.PI / 8 + Math.PI / 4, (id, n, u, v, z) => stovePaint(id, n, u, v, z, pose)); }
function mkLoaf(f) {   // a round loaf from her oven, a cross cut in its crust
  const p = PF.create(17, 13);
  PF.ellipse(p, 8.5, 7, 7, 4.6, ['#5e2a14', '#8e4a1c', '#c07a2c', '#e4a648', '#ffd888'], { bias: 0.5 });
  for (let i = -4; i <= 4; i++) { const y = 6 + Math.round(i * 0.25); PF.px(p, 8 + i, y, '#7c3a16'); PF.px(p, 8 + i, y - 1, '#fff0c4'); }
  for (let i = -2; i <= 3; i++) { const x = 8 - Math.round(i * 0.6); PF.px(p, x, 6 + i, '#7c3a16'); PF.px(p, x + 1, 6 + i, '#fff0c4'); }
  return PF.outline(p, { ink: '#2a1010', amount: 0.8 });
}
function mkStoveCoal(f) {   // a coal on the fly, flaring and dimming
  const p = PF.create(11, 11);
  PF.ellipse(p, 5.5, 5.5, 3.6 + (f % 2) * 0.3, 3.4, [['#3a1410', '#7c220e', '#d8480e', '#ff9a2a', '#fff0a0'], ['#4c1a10', '#a8300e', '#f0641a', '#ffc04a', '#ffffd0']][f % 2], { bias: 0.45 });
  PF.px(p, 3 + f % 3, 7, '#2a1014'); PF.px(p, 7, 4 + f % 2, '#2a1014');
  return PF.outline(p, { ink: '#1a0808', amount: 0.8 });
}
function mkPie(f) {   // a baked pie from its oven, golden, pinched along the top
  const p = PF.create(15, 12);
  PF.ellipse(p, 7.5, 6.5, 6, 3.8, ['#6e3418', '#a85a22', '#d88a34', '#f6bc5c', '#ffe09a'], { bias: 0.5 });
  for (let i = 0; i < 5; i++) { PF.px(p, 3 + i * 2, 4 + (i === 0 || i === 4 ? 1 : 0), '#8a4418'); PF.px(p, 4 + i * 2, 3 + (i === 4 ? 1 : 0), '#fff0c0'); }
  return PF.outline(p, { ink: '#2a1010', amount: 0.8 });
}
function mkHutIcon() {   // for the bestiary and the achievement: the hut on its legs, its door to us
  const p = PF.create(70, 88), h = mkHut(7), Y = ['#a85a14', '#e09a2c', '#ffd05a'];
  for (const sd of [-1, 1]) { const x = 35 + sd * 9; PF.line(p, x, 54, x + sd * 4, 64, Y[1]); PF.line(p, x + 1, 54, x + 1 + sd * 4, 64, Y[2]); PF.line(p, x + sd * 4, 64, x + sd, 78, Y[1]); PF.line(p, x + 1 + sd * 4, 64, x + 1 + sd, 78, Y[2]);
    for (const [a, b] of [[-6, 3], [0, 5], [6, 3], [0, -3]]) { PF.line(p, x + sd, 78, x + sd + a, 78 + b, Y[1]); PF.line(p, x + sd, 77, x + sd + a, 77 + b, Y[2]); } }
  const o = PF.outline(p, { ink: '#1a0a14', amount: 0.8 });
  for (let j = 0; j < 72; j++) for (let i = 0; i < 70; i++) { const c = PF.get(h, i, j); if (c) PF.px(o, i, j + 2, c); }
  return o;
}
function mkBarkhanIcon() {
  const p = PF.create(26, 22), D = BARKHAN.ramp;
  for (let y = 0; y < 22; y++) for (let x = 0; x < 26; x++) {
    const dx = (x + 0.5 - 13) / 1.12, dy = y + 0.5 - 13, d = Math.hypot(dx, dy); let a = Math.atan2(dy, dx) + Math.PI / 2; if (a > Math.PI) a -= Math.PI * 2;
    const q = Math.abs(a) / 1.95; if (q >= 1) continue;
    const w = Math.pow(1 - Math.pow(q, 2.4), 0.7), R = 7.6;
    if (Math.abs(d - R) < 0.65) PF.px(p, x, y, D[7]);
    else if (d > R && d < R + 4.6 * w) PF.px(p, x, y, D[d > R + 3.2 * w ? 4 : (Math.floor(d) + (x & 1)) % 2 ? 5 : 6]);
    else if (d < R && d > R - 4 * w) PF.px(p, x, y, D[d > R - 2 ? 0 : 1]);
  }
  PF.outline(p, { color: '#2e1c0c' });
  for (const [x, y] of [[13, 13], [11, 15], [15, 16], [13, 18]]) PF.px(p, x, y, D[6]);   // sand on its way down
  return p;
}
// Поющие пески: a brass censer on three legs, a flame in its bowl and a thread of incense curling up
function mkCenser(f) {
  const p = PF.create(15, 24);
  PF.line(p, 3, 23, 5, 15, BRASS[1]); PF.line(p, 12, 23, 10, 15, BRASS[1]); PF.line(p, 7.5, 23, 7.5, 16, BRASS[0]);
  for (const x of [3, 12]) PF.px(p, x, 23, BRASS[3]);
  PF.ellipse(p, 7.5, 14.5, 5.6, 3.2, BRASS.slice(0, 4), { clip: (x, y) => y >= 13 });
  PF.ellipse(p, 7.5, 13, 4.6, 1.4, ['#3a1408', '#6e2a10', '#c8501c', '#ffb040'], { rim: false, flat: 0.6 });
  PF.box(p, 1.5, 12.5, 12, 1.6, BRASS.slice(1), { r: 0.5 });
  for (const x of [4, 7.5, 11]) PF.px(p, x, 15.5, TURQ[2]);   // turquoise studs round the bowl
  flick(p, 7.5, 11.5, f, R.ember, 1.15);
  const curl = [[7.5, 5.5], [8.5, 4], [7.5, 2.5], [6.5, 1]];   // incense smoke
  curl.forEach(([x, y], i) => { if ((i + f) % 4 !== 3) PF.px(p, x + Math.sin((f + i) * 1.4) * 0.8, y, i % 2 ? '#d8d0c8' : '#b8b0a8'); });
  return PF.outline(p, { color: '#22140a' });
}

// ---------- lanterns (break them for a find) ----------

const WARM = ['#a8691a', '#eaa92e', '#ffd27a', '#fff3b8'];
function flick(p, cx, cy, f, ramp, big = 1) {      // a small flame that sways over four frames
  const sway = [0, 0.6, 0.2, -0.5][f], tall = [0, 1, 0.4, 0.8][f];
  PF.ellipse(p, cx, cy, 1.9 * big, 2 * big, ramp, { rim: false, bias: 0.6 });
  PF.poly(p, [[cx - 1.8 * big, cy], [cx + sway, cy - (3.6 + tall) * big], [cx + 1.8 * big, cy]], ramp, { rim: false, flat: 0.8 });
  PF.px(p, Math.round(cx), Math.round(cy), ramp[ramp.length - 1]);
}
// Фонарь-обманка: the map's own lantern, lifted on six spindly jointed legs, a jagged maw split across it and two eyes
// lit inside. MIMIC_FACE says where on each lantern the maw [x0, x1, y], the eyes and the legs [x, y] go.
const MIMIC_FACE = {
  lantern: { m: [2.5, 10.5, 9], eyes: [[4.5, 6], [8.5, 6]], legs: [6.5, 15] },
  icelamp: { m: [2.5, 10.5, 13], eyes: [[5, 9.5], [8, 9.5]], legs: [6.5, 16] },
  brazier: { m: [1.5, 12.5, 13], eyes: [[5, 10.5], [9, 10.5]], legs: [7, 14] },
  bogLamp: { m: [8, 14, 11.5], eyes: [[9.5, 9], [12.5, 9]], legs: [5, 17] },
  censer:  { m: [2.5, 12.5, 15], eyes: [[5.5, 13.5], [9.5, 13.5]], legs: [7.5, 17] },
};
const MIMIC_LEG = ['#5a4a44', '#8a7466', '#b8a290'];
function mkMimic(make, face, f) {
  const base = make(f % 4), lift = 5, ox = 9, W = base.w + 18, H = base.h + lift, p = PF.create(W, H);
  const F = MIMIC_FACE[face], [lx, ly] = F.legs, gy = H - 1;
  for (let y = 0; y < base.h; y++) for (let x = 0; x < base.w; x++) { const c = base.px[y * base.w + x]; if (c) PF.px(p, ox + x, y, c); }
  // the maw: a dark gash with needle teeth, gaping wider on alternate frames
  const [m0, m1, my] = F.m, open = f % 2;
  for (let x = Math.round(m0); x <= Math.round(m1); x++) {
    PF.px(p, ox + x, my, '#1a0608'); PF.px(p, ox + x, my + 1 + open, '#1a0608');
    if (open) PF.px(p, ox + x, my + 1, '#4a0c10');
    if (x % 2 === 0) PF.px(p, ox + x, my - 1, R.bone[4]);
    else PF.px(p, ox + x, my + 2 + open, R.bone[3]);
  }
  for (const [ex, ey] of F.eyes) {   // eyes in dark sockets
    const x = ox + Math.round(ex), y = Math.round(ey);
    PF.px(p, x - 1, y, '#1a0608'); PF.px(p, x + 1, y, '#1a0608'); PF.px(p, x, y, '#fff6d0');
  }
  PF.outline(p, { ink: '#140a10', amount: 0.8 });
  // legs, drawn thin over the outline: two a side, scuttling in turn, a pale joint at each knee
  for (let i = 0; i < 2; i++) for (const sd of [-1, 1]) {
    const step = Math.sin((f + i * 2 + (sd > 0 ? 1 : 0)) * Math.PI / 2) * 1.6;
    const ax = ox + lx + sd * (1.5 + i), ay = ly + i * 2;
    const kx = ox + lx + sd * (7 + i * 1.5), ky = ly - 3 + i * 2.5 - Math.abs(step) * 0.7;
    const fx = ox + lx + sd * (6 + i * 2.5) + step, c = i ? MIMIC_LEG[1] : MIMIC_LEG[0];
    PF.line(p, ax, ay, kx, ky, c); PF.line(p, kx, ky, fx, gy, c);
    PF.px(p, Math.round(kx), Math.round(ky), MIMIC_LEG[2]); PF.px(p, Math.round(fx), gy, MIMIC_LEG[2]);
  }
  return p;
}

// forest: an iron lantern on a wooden post
function mkLantern(f) {
  const p = PF.create(13, 24);
  PF.box(p, 2.5, 20.5, 8, 3, R.stone, { r: 1.2 });
  PF.box(p, 5, 11, 3, 10.5, R.wood, { r: 0.6 });
  PF.px(p, 5, 14, R.wood[0]); PF.px(p, 7, 17, R.wood[1]);
  PF.box(p, 2, 4, 9, 8, R.steel.slice(0, 3), { r: 0.6 });
  PF.box(p, 3, 5, 7, 6, ['#6e3a10', '#a8691a', '#eaa92e', '#ffd27a'], { rim: false, flat: 0.3, dither: 0.8 });
  flick(p, 6.5, 9, f, R.ember.slice(1), 1.25);
  PF.poly(p, [[1, 4.5], [6.5, 0.5], [12, 4.5]], R.steel.slice(0, 4), { flat: 0.4 });
  PF.px(p, 6, 0, R.steel[2]); PF.px(p, 5, 2, R.steel[3]);
  PF.box(p, 2.5, 11, 8, 1.5, R.steel.slice(0, 3), { r: 0.3 });
  return PF.outline(p, { color: '#16301f' });
}
// pass: a cold blue flame in a niche of an ice block on a stone base
function mkIceLamp(f) {
  const p = PF.create(13, 23);
  PF.box(p, 1.5, 17, 10, 5.5, R.stone, { r: 1.5 });
  PF.ellipse(p, 6.5, 17.3, 5, 1.5, R.snow.slice(1), { flat: 0.6 });
  PF.poly(p, [[2.5, 17], [2.5, 6], [6.5, 2.5], [10.5, 6], [10.5, 17]], R.ice.slice(0, 4), { dither: 0.5 });
  PF.box(p, 4, 8, 5, 7.5, ['#0e1c3a', '#163a62', '#1f4f80'], { rim: false, r: 1.5, flat: 0.5 });
  flick(p, 6.5, 13, f, ['#2b73ad', '#5dbfe9', '#b9efff', '#ffffff'], 1.2);
  PF.ellipse(p, 6.5, 4, 3.4, 1.6, R.snow.slice(2), { flat: 0.6 });
  PF.px(p, 3, 8, '#ffffff'); PF.px(p, 3, 9, R.ice[3]); PF.px(p, 9, 16, R.ice[3]);
  return PF.outline(p, { color: '#1c2448' });
}
// wastes: an iron brazier on three legs, full of coals
function mkBrazier(f) {
  const p = PF.create(15, 22);
  PF.line(p, 3, 21, 5, 13, R.obsid[2]); PF.line(p, 11, 21, 9, 13, R.obsid[2]); PF.line(p, 7, 21, 7, 14, R.obsid[1]);
  PF.ellipse(p, 7, 12.5, 6.4, 3.4, R.obsid.slice(0, 4), { clip: (x, y) => y >= 11 });
  PF.ellipse(p, 7, 11, 5.4, 1.6, R.lava.slice(0, 4), { rim: false, flat: 0.6 });
  for (const [x, y] of [[4, 11], [7, 10], [10, 11]]) PF.px(p, x, y, R.lava[4]);
  flick(p, 5.5, 9.5, (f + 1) % 4, R.ember, 1);
  flick(p, 8.5, 9.5, f, R.ember, 1.3);
  PF.box(p, 0.5, 11, 14, 1.5, R.obsid.slice(1, 5), { r: 0.5 });
  return PF.outline(p, { color: '#140c10' });
}

// Сторожевой костёр: the outpost's old watch fire. The hearth is a ring of grey wall stones round crossed logs charred at
// the ends and a bed of coals; the flame over it comes in three sizes (as the dead trample it down) of four frames each
function mkWatchHearth() {
  const p = PF.create(26, 13);
  PF.ellipse(p, 13, 7.5, 10, 4, ['#2a1408', '#4a2210', '#6e3414'], { rim: false, bias: 0.6 });   // the scorched earth inside
  PF.ellipse(p, 13, 7.6, 5.6, 2.2, R.ember.slice(0, 4), { rim: false, bias: 0.55 });   // coals
  for (const [x, y] of [[10, 7], [13, 8], [16, 7], [12, 6]]) PF.px(p, x, y, R.ember[4]);
  PF.capsule(p, 6.5, 9.2, 19.5, 5.8, 1.3, 1.1, R.wood.slice(0, 4)); PF.capsule(p, 6.5, 5.8, 19.5, 9.2, 1.3, 1.1, R.wood.slice(1, 5));   // crossed logs
  for (const [x, y] of [[6.5, 9.2], [19.5, 5.8], [6.5, 5.8], [19.5, 9.2]]) PF.ellipse(p, x, y, 1.2, 1.2, ['#1a0c06', '#3a1a0c'], { rim: false });   // charred ends
  for (let i = 0; i < 11; i++) {   // the ring of stones, the front ones a little bigger
    const a = i / 11 * Math.PI * 2 + 0.2, x = 13 + Math.cos(a) * 11, y = 7 + Math.sin(a) * 4.4, big = Math.sin(a) > 0 ? 1.7 : 1.3;
    PF.ellipse(p, x, y, big + 0.3, big * 0.8, R.stone.slice(1, 5), { bias: 0.35 });
  }
  return PF.outline(p, { color: '#140c10' });
}
function mkWatchFlame(f) {
  const k = Math.floor(f / 4), fr = f % 4, big = [1, 0.68, 0.4][k], p = PF.create(18, 28), cx = 9, by = 26;
  const sway = [0, 0.8, 0.3, -0.7][fr], tall = [0, 1.5, 0.6, 1.1][fr];
  const tongue = (ox, h, w, ramp, sw) => PF.poly(p, [[cx + ox - w, by], [cx + ox - w * 0.7, by - h * 0.45], [cx + ox + sw, by - h], [cx + ox + w * 0.7, by - h * 0.5], [cx + ox + w, by]], ramp, { rim: false, flat: 0.75 });
  tongue(-3.2 * big, (13 + tall) * big, 3.2 * big, R.ember.slice(0, 3), sway - 1);
  tongue(3 * big, (12 - tall * 0.5) * big, 3 * big, R.ember.slice(0, 3), sway + 1);
  tongue(0, (22 + tall * 1.6) * big, 5.4 * big, R.ember.slice(1, 4), sway * 1.4);
  tongue(0, (14 + tall) * big, 3.4 * big, R.ember.slice(2, 5), sway);
  tongue(0, (7 + tall * 0.5) * big, 1.8 * big, [R.ember[4], '#ffffff'], sway * 0.5);
  if (big > 0.5) for (const [x, y] of [[cx - 4 + sway, by - 24 * big], [cx + 3 + sway * 1.5, by - 20 * big - fr]]) PF.px(p, x, y, R.ember[3]);   // sparks lifting off
  return p;
}

// the watch fire whole, burning in its hearth: for the bestiary and the achievement badge
function mkWatchFire() {
  const p = PF.create(26, 32), hearth = mkWatchHearth(), flame = mkWatchFlame(4);
  const put = (q, ox, oy) => { for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) { const c = PF.get(q, x, y); if (c) PF.px(p, x + ox, y + oy, c); } };
  put(hearth, 0, 19); put(flame, 4, 0);
  return p;
}

// Песчаная ладья: a sand yacht, facing right. A boat-shaped wooden hull on two runners curled up at the front, a mast
// two-thirds of the way forward and a striped lateen sail behind it on a boom. Frame 0: beached, the sail furled along the
// boom (as it sinks into the sand); frames 1–2: the sail up, its trailing edge bellied out and the pennant streaming back.
// The rider stands at the bow
const SAIL_CLOTH = ['#6e4f32', '#b89a72', '#e4cfa6', '#fbf0d6'], SAIL_STRIPE = ['#5e1e14', '#9a3424', '#c4543a'];
function mkSailBoat(f) {
  const p = PF.create(42, 38), wood = R.wood, up = f > 0, bel = f === 2 ? 2.2 : 1.2;
  PF.line(p, 8, 34, 36, 34, wood[2]); PF.line(p, 36, 34, 38, 32, wood[2]);   // the far runner
  for (const x of [11, 30]) { PF.line(p, x, 31, x, 36, wood[0]); PF.line(p, x + 3, 31, x + 3, 34, wood[0]); }   // struts
  PF.line(p, 4, 37, 37, 37, wood[3]); PF.line(p, 37, 37, 39, 36, wood[3]); PF.px(p, 40, 35, wood[4]); PF.px(p, 40, 34, wood[3]);   // the near one, its tip curled
  PF.poly(p, [[5, 26], [35, 26], [40, 28], [35, 31], [8, 31], [4, 28.5]], wood.slice(1, 5), { vShade: 0.9, sideShade: 0.2 });   // hull
  PF.line(p, 6, 26, 35, 26, wood[4]); PF.line(p, 7, 28.5, 36, 28.5, wood[1]);   // deck edge, a plank seam
  for (const x of [12, 20, 28]) PF.px(p, x, 30, wood[1]);   // pegs
  PF.box(p, 23, 2, 2, 25, wood.slice(0, 3), { r: 0 });   // mast
  PF.line(p, 8, 22, 24, 22, wood[1]);   // boom
  if (up) {   // under sail: the trailing edge bellies back, two rust stripes across
    const sailPts = [[24, 3.5], [24, 21], [8.5, 21], [13 - bel, 13], [19 - bel * 0.6, 7]];
    PF.poly(p, sailPts, SAIL_CLOTH.slice(1), { vShade: 0.5, sideShade: -0.5 });
    for (const [y, w] of [[9, 0.32], [15, 0.62]]) for (let x = 24 - 1; x > 24 - 16 * w - bel; x--) if (PF.get(p, x, y)) PF.px(p, x, y, SAIL_STRIPE[1]), PF.get(p, x, y + 1) && PF.px(p, x, y + 1, SAIL_STRIPE[2]);
    PF.line(p, 22, 6, 22, 20, SAIL_CLOTH[3]);   // light down the luff
  } else {   // beached: the sail furled on the boom, tied in three places
    PF.capsule(p, 9, 20.5, 23, 20, 1.6, 1.3, SAIL_CLOTH.slice(1));
    for (const x of [12, 16, 20]) PF.line(p, x, 18.6, x, 22, SAIL_STRIPE[0]);
  }
  const fl = f === 2 ? 1 : 0;   // the pennant at the masthead, streaming back
  PF.poly(p, [[23, 1], [23, 4], [17 - fl, 3 + fl], [19, 2]], SAIL_STRIPE, { vShade: 0.3 });
  return PF.outline(p, { color: '#1a0f08' });
}

// Обережная борозда: a ghost plough (a соха), pulled to the right. Two shafts reach forward to the puller, the forked
// body slants down from the cross-handle at the back to two shares biting the ground in front, and those shine gold. Its
// wood is pale and moonlit, a ghost of a plough. Frame 0: standing in the rye, waiting; frame 1: ploughing, a clod of
// earth curling off the shares
const GHOST_WOOD = ['#2c3048', '#4e5878', '#7a88a8', '#aebad4', '#e2eaf8'], SHARE_GOLD = ['#5a4418', '#a8842e', '#e0bc58', '#fff0b0'];
function mkPlough(f) {
  const p = PF.create(30, 22), w = GHOST_WOOD;
  PF.line(p, 11, 12, 29, 9, w[1]); PF.line(p, 11, 13, 29, 10, w[2]);   // the far shaft
  PF.capsule(p, 8.5, 4, 12.5, 17.5, 1.5, 2, w.slice(1));   // the body (рассоха), leaning forward
  PF.box(p, 3, 2, 11, 2, w.slice(1, 4), { r: 0 });   // the cross-handle (рогаль) at the top
  PF.px(p, 2, 2, w[2]); PF.px(p, 2, 3, w[1]); PF.px(p, 14, 2, w[2]); PF.px(p, 14, 3, w[1]);   // its knobs
  PF.line(p, 10, 15, 29, 12, w[2]); PF.line(p, 10, 16, 29, 13, w[3]); PF.px(p, 29, 12, w[4]);   // the near shaft
  PF.poly(p, [[10, 17], [15, 18], [20, 21], [13, 21], [9, 19.5]], SHARE_GOLD, { vShade: 0.4 });   // the two shares
  PF.line(p, 12, 18, 18, 20.5, SHARE_GOLD[3]); PF.line(p, 10, 20, 14, 21, SHARE_GOLD[1]);
  for (const [x, y] of [[9, 6], [10, 10], [11, 14], [6, 2]]) PF.px(p, x, y, w[4]);   // moonlight down the body and on the handle
  if (f === 1) for (const [x, y, c] of [[21, 19, '#5a3a1c'], [22, 18, '#7a5430'], [23, 19, '#4a2e14'], [21, 17, '#7a5430'], [24, 20, '#5a3a1c']]) PF.px(p, x, y, c);   // the clod
  return PF.outline(p, { color: '#141626' });
}

// Сухостой: a tall dead tree, bark grey and peeling, its crown snapped off jagged, a few bare crooked boughs, a hollow
// halfway up, grey moss hanging from a bough, roots gripping the ground. Its foot is at the bottom middle (the drawing turns
// round it as it falls). Frames 0–2: the axe-notch near its foot, none, a small pale wedge, a deep one. Felled, it breaks at
// the notch: frame 3 is the stump left standing (pale splinters on top), frame 4 the trunk that lies (no roots, a splintered
// foot at the bottom)
const DWBARK = ['#16130f', '#302a22', '#4e463a', '#746a58', '#9e937c'];
const DWWOOD = ['#6e5230', '#a8844e', '#d8b680', '#f2dcae'];
function mkDeadTree(f) {
  const p = PF.create(36, 80), ink = '#0e0c0a';
  // roots spreading over the ground
  PF.capsule(p, 17, 72, 9, 78, 2, 1, DWBARK.slice(0, 4)); PF.capsule(p, 19, 72, 27, 78, 2, 1, DWBARK.slice(0, 4));
  PF.capsule(p, 18, 74, 18.5, 79, 1.6, 1, DWBARK.slice(0, 3));
  // the bare boughs: a long crooked one to the left, two to the right, a broken stub
  PF.capsule(p, 16, 36, 7, 24, 1.6, 0.8, DWBARK.slice(1)); PF.capsule(p, 7, 24, 4, 14, 0.8, 0.5, DWBARK.slice(1));
  PF.line(p, 9, 27, 12, 21, DWBARK[2]);
  PF.capsule(p, 19, 26, 28, 16, 1.4, 0.7, DWBARK.slice(1)); PF.capsule(p, 28, 16, 31, 8, 0.7, 0.5, DWBARK.slice(1));
  PF.capsule(p, 19, 46, 26, 42, 1.2, 0.9, DWBARK.slice(1)); PF.px(p, 27, 42, DWBARK[4]);
  // the trunk, thick at the foot, snapped off jagged at the top
  PF.capsule(p, 18, 74, 17, 12, 4, 2.4, DWBARK, { bias: 0.4 });
  PF.poly(p, [[14.6, 13], [15.6, 6], [17, 10], [18.2, 4], [19.4, 12]], DWBARK.slice(1, 4));
  PF.px(p, 18, 5, DWWOOD[2]); PF.px(p, 16, 8, DWWOOD[1]);
  // bark cracks running up it, a peeled patch, the dark hollow
  PF.line(p, 16, 70, 15.6, 52, DWBARK[1]); PF.line(p, 19.6, 66, 19, 40, DWBARK[1]); PF.line(p, 17, 34, 16.6, 18, DWBARK[1]);
  PF.line(p, 18.6, 30, 18.6, 24, DWBARK[4]);
  PF.ellipse(p, 17.4, 50, 1.4, 2.4, ['#050404', '#14100c']); PF.px(p, 17, 47.6, DWBARK[4]);
  // grey moss hanging off the long bough
  [[10, 28, 5], [12, 31, 3], [8, 25, 4]].forEach(([x, y, n]) => { PF.line(p, x, y, x + 0.4, y + n, '#6e7a60'); PF.px(p, x + 0.4, y + n, '#a2ae8e'); });
  // the notch the blows cut near its foot: pale wood showing
  if (f === 1) { PF.poly(p, [[19, 60.6], [23, 63.4], [19, 66.2]], DWWOOD); PF.line(p, 19.6, 63.4, 21.6, 63.4, DWWOOD[0]); PF.px(p, 20, 61.6, DWWOOD[3]); }
  if (f === 2) { PF.poly(p, [[16.4, 59.4], [23, 63.4], [16.4, 67.4]], DWWOOD); PF.line(p, 17, 63.4, 21.8, 63.4, DWWOOD[0]); PF.line(p, 17.2, 60.6, 17.2, 66.2, DWWOOD[3]); PF.px(p, 23.6, 60.4, DWWOOD[2]); PF.px(p, 24.4, 66.6, DWWOOD[1]); }
  if (f >= 3) {   // broken at the notch: keep the stump (frame 3) or the trunk (frame 4), splinters along the break
    for (let y = 0; y < 80; y++) for (let x = 0; x < 36; x++) if (f === 3 ? y < 63 : y > 64) p.px[y * 36 + x] = null;
    for (let x = 14; x <= 22; x++) {
      const j = (x * 7) % 3;
      if (f === 3) { for (let y = 63 - j; y < 65; y++) PF.px(p, x, y, DWWOOD[(x + y) % 3 + 1]); }
      else { for (let y = 62; y <= 64 + j; y++) PF.px(p, x, y, DWWOOD[(x + y) % 3 + 1]); }
    }
  }
  return PF.outline(p, { ink });
}

// Скирда: a hay rick, a tall rounded stack with a pole through its top and two ropes thrown over it, weighted with stones,
// loose hay round its foot. Frame 1 leans and sheds (a blow in it); frame 2 is the charred heap it falls into
const HAY = ['#3e2c0c', '#73581c', '#a8862e', '#d2b04e', '#f0d888'];
function mkRick(f) {
  const p = PF.create(46, 44), rope = '#4a3418', S = 1.3, x = v => 23 + (v - 18) * S, y = v => 36 + (v - 30) * S;   // drawn on a 36-px plan, 1.3× up
  if (f === 2) {   // burnt out: a low black heap, embers glowing in it, the pole snapped
    PF.ellipse(p, x(18), y(29), 14 * S, 5 * S, ['#140e0c', '#2a1e18', '#3e2e24', '#584232'], { bias: 0.4 });
    PF.ellipse(p, x(18), y(26), 9 * S, 5 * S, ['#100a08', '#241a14', '#382a20'], { bias: 0.4 });
    PF.line(p, x(16), y(19), x(18), y(27), '#2a1a10'); PF.line(p, x(17), y(19), x(19), y(27), '#3a2616');
    for (const [a, b, c] of [[12, 28, '#ff7a24'], [20, 25, '#ffb040'], [24, 29, '#e8501a'], [15, 25, '#ff9a30'], [22, 30, '#c83a14'], [9, 30, '#e8501a'], [18, 27, '#ff7a24']]) PF.px(p, x(a), y(b), c);
    return PF.outline(p, { color: '#0c0a12' });
  }
  const L = f === 1 ? 1 : 0;   // a blow makes it lean
  PF.line(p, x(18 + L * 2), y(0), x(18 + L), y(8), R.wood[2]); PF.line(p, x(19 + L * 2), y(0), x(19 + L), y(8), R.wood[1]);   // the pole through its top
  PF.ellipse(p, x(18), y(30), 15 * S, 4.5 * S, HAY.slice(0, 4), { bias: 0.5 });   // loose hay round its foot
  PF.poly(p, [[6, 30], [5.5, 22], [7.5 + L, 13], [12 + L, 7.5], [18 + L * 1.5, 5.5], [24 + L, 7.5], [28.5 + L, 13], [30.5, 22], [30, 30]].map(([a, b]) => [x(a), y(b)]), HAY, { vShade: 0.45, bias: 0.4 });
  for (let i = 0; i < 12; i++) {   // strands of hay down its sides
    const a = 8 + i * 1.85, b = 10 + Math.abs(i - 5.5) * 1.3;
    PF.line(p, x(a + L), y(b), x(a - 1 + (i % 3) * 0.7), y(b + 5 + (i % 2) * 3), i % 2 ? HAY[4] : HAY[1]);
  }
  PF.line(p, x(8 + L), y(15), x(28 + L), y(12), rope); PF.line(p, x(7), y(22), x(29), y(19), rope);   // two ropes over it
  PF.line(p, x(7.5 + L), y(15), x(6), y(24), rope); PF.line(p, x(28.5 + L), y(12), x(30.5), y(20), rope);
  PF.ellipse(p, x(5.8), y(25.5), 2.2, 1.9, R.stone.slice(1, 4)); PF.ellipse(p, x(30.6), y(21.5), 2.2, 1.9, R.stone.slice(1, 4));   // the stones on them
  for (const [a, b] of [[3, 31], [33, 30], [10, 33], [26, 33], [4, 28]]) PF.line(p, x(a), y(b), x(a + (a < 18 ? -1 : 1)), y(b - 2), HAY[3]);   // stray wisps on the ground
  if (f === 1) for (const [a, b] of [[4, 12], [32, 10], [8, 6], [29, 4]]) PF.line(p, x(a), y(b), x(a + 1), y(b + 2), HAY[4]);   // shed straws in the air
  return PF.outline(p, { color: '#141626' });
}

// Часы с кукушкой over the hero's head. Frames 0 and 1: shut, the pendulum left and right; 2 and 3: the doors open and the
// cuckoo out on its perch, beak shut and open
const CKWOOD = ['#2c160a', '#5e3216', '#8e5426', '#bc7e40', '#e6b46e'], CKROOF = ['#183420', '#2a5e34', '#469048', '#7cc464'], CKBIRD = ['#2c4468', '#4a74a8', '#7eaad8', '#d0e8fa'], CKCONE = ['#3a1e0c', '#74421e', '#a8693a', '#d69a5c'];
function mkCuckoo(f) {
  const p = PF.create(38, 48), cx = 19, sw = f === 0 ? -3 : f === 1 ? 3 : 0;
  // the pendulum, and two pine cones for weights on their chains
  PF.line(p, cx, 32, cx + sw, 40, CKWOOD[1]); PF.ellipse(p, cx + sw, 41.6, 2.8, 2.8, ['#8a5a10', '#e0a020', '#ffe07a'], { bias: 0.4 });
  for (const d of [-1, 1]) { const x = cx + d * 7.5, y = d < 0 ? 37 : 40; for (let v = 32; v < y; v += 2) PF.px(p, Math.floor(x), v, '#d8b060'); PF.ellipse(p, x, y + 2.6, 2, 3.4, CKCONE, { bias: 0.4 }); PF.px(p, Math.floor(x) - 1, y + 2, CKCONE[0]); PF.px(p, Math.floor(x), y + 4, CKCONE[0]); }
  // the house: walls, a dial with its hands, a carved leaf at each side, the steep green roof
  PF.box(p, cx - 9, 14, 18, 18, CKWOOD.slice(0, 4)); PF.box(p, cx - 11, 31, 22, 2, CKWOOD.slice(1)); PF.line(p, cx - 8, 15, cx - 8, 30, CKWOOD[4]);
  PF.ellipse(p, cx, 25, 6, 6, ['#b89868', '#f0e0b8', '#fffaea'], { bias: 0.6 });
  for (let i = 0; i < 12; i += 3) { const a = i / 12 * Math.PI * 2; PF.px(p, Math.floor(cx + Math.sin(a) * 4.6), Math.floor(25 - Math.cos(a) * 4.6), '#8a3a20'); }
  PF.line(p, cx, 25, cx, 21, '#2a1210'); PF.line(p, cx, 25, cx + 2, 26, '#2a1210'); PF.px(p, cx, 25, '#d8a030');
  for (const d of [-1, 1]) { PF.ellipse(p, cx + d * 10, 23, 2, 3.6, CKROOF.slice(1)); PF.px(p, Math.floor(cx + d * 10), 22, CKROOF[3]); PF.px(p, Math.floor(cx + d * 10), 28, '#e04a3a'); }
  PF.poly(p, [[cx, 0], [cx + 16, 15], [cx + 13, 18], [cx, 6], [cx - 13, 18], [cx - 16, 15]], CKROOF, { bias: 0.5 });
  PF.poly(p, [[cx, 5], [cx + 9, 14.4], [cx - 9, 14.4]], CKWOOD.slice(0, 4), { bias: 0.5 });
  PF.ellipse(p, cx, 1.8, 1.8, 1.8, ['#8a2a1a', '#e04a3a', '#ff9a7a']);
  if (f < 2) { PF.box(p, cx - 3, 10, 6, 7, CKWOOD.slice(1)); PF.line(p, cx, 10, cx, 16, CKWOOD[0]); PF.px(p, cx - 1, 13, '#ffd860'); PF.px(p, cx + 1, 13, '#ffd860'); }
  else {   // open: the dark doorway, a leaf of the door to each side, the bird leaning out
    PF.box(p, cx - 4, 9, 8, 8, ['#0c0608', '#180c0c', '#201010', '#281412']); PF.box(p, cx - 7, 9, 3, 8, CKWOOD.slice(1)); PF.box(p, cx + 4, 9, 3, 8, CKWOOD.slice(1));
    PF.line(p, cx - 4, 17, cx + 7, 17, CKWOOD[4]);
    PF.poly(p, [[cx - 6, 16], [cx - 1, 11.6], [cx + 1, 15.6]], CKBIRD.slice(0, 3));   // its tail behind
    PF.ellipse(p, cx + 1.4, 13.6, 4, 3.6, CKBIRD, { bias: 0.4 }); PF.ellipse(p, cx + 2.4, 15, 2.6, 2, ['#c8c0b0', '#f4eee0', '#ffffff']);
    PF.px(p, cx + 1, 15, CKBIRD[1]); PF.px(p, cx + 3, 16, CKBIRD[1]);
    PF.ellipse(p, cx + 4.4, 9.8, 3, 2.8, CKBIRD, { bias: 0.45 }); PF.px(p, cx + 5, 9, '#0c0a12'); PF.px(p, cx + 5, 8, '#ffffff');
    if (f === 3) { for (const [x, y, c] of [[7, 9, 0], [8, 8, 0], [9, 8, 0], [10, 7, 0], [7, 11, 1], [8, 11, 1], [9, 12, 1]]) PF.px(p, cx + x, y, c ? '#e8801c' : '#ffb030'); PF.px(p, cx + 7, 10, '#c03a3a'); PF.px(p, cx + 8, 10, '#c03a3a'); }
    else { PF.line(p, cx + 7, 10, cx + 10, 10, '#ffb030'); PF.px(p, cx + 7, 11, '#e8801c'); }
  }
  return PF.outline(p, { color: '#141018' });
}

// Шапка-невидимка: a tall felt cap of midnight blue sewn with silver stars, a grey fur brim, its tip bent over with a gold star
// on the end. Four frames: the tip swings, the stars twinkle in turn
const HATFELT = ['#0e1238', '#1e2870', '#3446a8', '#5a78d8', '#9cc0ff'], HATFUR = ['#54586c', '#8c92a8', '#c4cad8', '#f4f8ff'], HATSTAR = ['#c88a10', '#ffd040', '#fff6b0'];
function mkHat(f) {
  const p = PF.create(22, 19), sw = [0, 1, 0, -1][f];
  PF.poly(p, [[4, 14], [6, 8], [9.4, 2.6], [13, 1.2], [17 + sw, 4], [18.4 + sw, 8], [16 + sw * 0.5, 6.4], [14.4, 6.4], [15.8, 14]], HATFELT, { bias: 0.42 });
  PF.line(p, 13, 6, 14, 12, HATFELT[0]); PF.line(p, 9, 4, 7, 10, HATFELT[3]);   // a fold, and the light down the near side
  PF.ellipse(p, 10, 14.6, 8, 2.7, HATFUR, { bias: 0.5 });
  for (const [x, y, c] of [[4, 14, 1], [7, 15, 1], [10, 14, 3], [13, 15, 1], [16, 14, 1], [6, 13, 3], [12, 13, 3], [9, 16, 0], [14, 16, 0]]) PF.px(p, x, y, HATFUR[c]);
  const st = [[8, 11], [11, 8], [12, 11], [10, 5]];
  st.forEach(([x, y], i) => { PF.px(p, x, y, i === f ? '#ffffff' : '#a8b8f0'); if (i === f) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) PF.px(p, x + u, y + v, '#c8d8ff'); });
  const tx = 18 + sw, ty = 10;   // the gold star on the tip
  PF.ellipse(p, tx + 0.5, ty + 0.5, 1.6, 1.6, HATSTAR); for (const [u, v] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) PF.px(p, tx + u, ty + v, HATSTAR[1]);
  return PF.outline(p, { color: '#0a0a1c' });
}

// Самовар: the mowers' samovar on a sawn stump, a white cloth with a red woven hem over it. A pot-bellied brass body with
// two handles and a tap, a crown on top and the pipe through the middle; the firebox shows through four vents at its foot.
// Frame 0 cold, 1 with a fire in it, 2 at the boil (red-hot, its lid up), 3 the tea ready: a painted teapot on its crown, a
// cup and bagels on the cloth
const SBRASS = ['#4c220a', '#8a4a12', '#c47e1e', '#ecb23a', '#ffeca0'], SHOT = ['#5a1c08', '#a8480e', '#e2861e', '#ffc048', '#fff6bc'];
const SCLOTH = ['#8a8296', '#c2bccc', '#ece8f0', '#ffffff'], SPOT = ['#4a1030', '#96204a', '#d84266', '#ff8a96'];
function mkSamovar(f) {
  const p = PF.create(46, 58), B = f === 2 ? SHOT : SBRASS, cx = 23;
  // the stump and the cloth over it
  PF.box(p, 9, 47, 28, 8, R.wood.slice(0, 4)); PF.ellipse(p, cx, 55, 14, 2.6, R.wood.slice(0, 3));
  for (const x of [13, 19, 27, 33]) PF.line(p, x, 50, x + (x & 1), 55, R.wood[0]);
  PF.ellipse(p, cx, 47, 16, 4.6, SCLOTH, { bias: 0.5 });
  PF.poly(p, [[7, 47], [39, 47], [38, 51], [33, 53.4], [28, 51.4], [23, 54], [18, 51.4], [13, 53.4], [8, 51]], SCLOTH.slice(0, 3));
  for (let i = 0; i < 15; i++) { const x = 9 + i * 2, y = 50 + ((i + 1) % 5 < 2 ? 1 : 0); PF.px(p, x, y, '#d8344a'); PF.px(p, x, y - 1, i % 2 ? '#d8344a' : SCLOTH[2]); }
  // foot, firebox, body, neck, crown, pipe
  PF.box(p, cx - 9, 44, 18, 3, B.slice(0, 4)); PF.box(p, cx - 7, 41, 14, 3, B.slice(1));
  PF.box(p, cx - 6, 37, 12, 5, B.slice(0, 4));
  for (const x of [cx - 5, cx - 2, cx + 1, cx + 4]) { PF.px(p, x, 39, f === 0 || f === 3 ? '#1a0a06' : '#ffb040'); PF.px(p, x, 40, f === 0 || f === 3 ? '#2a1008' : '#ff6a1c'); }
  PF.poly(p, [[cx - 6, 38], [cx - 9.6, 33], [cx - 11, 26], [cx - 10, 20], [cx - 7, 16.4], [cx + 7, 16.4], [cx + 10, 20], [cx + 11, 26], [cx + 9.6, 33], [cx + 6, 38]], B, { bias: 0.35 });
  PF.ellipse(p, cx, 26, 10.6, 10, B, { bias: 0.4 });
  PF.line(p, cx - 9.4, 20.4, cx + 9.4, 20.4, B[1]); PF.line(p, cx - 9, 21.4, cx + 8, 21.4, B[4]);   // a chased band round its shoulders
  for (let i = -8; i <= 8; i += 4) PF.px(p, cx + i, 23, B[1]);
  PF.line(p, cx - 6.4, 18.6, cx - 8, 28, B[4]); PF.line(p, cx - 5.4, 19, cx - 6.6, 26, B[4]);   // the light down its side
  PF.box(p, cx - 6, 14, 12, 3, B.slice(1)); PF.ellipse(p, cx, 13, 8, 2.4, B, { bias: 0.5 });
  if (f === 3) {   // the teapot on the crown
    PF.ellipse(p, cx, 7.6, 6.4, 4.8, SPOT, { bias: 0.4 }); PF.capsule(p, cx + 5, 8, cx + 10, 4.4, 1.5, 0.9, SPOT); PF.line(p, cx - 6, 5, cx - 9, 6, SPOT[1]); PF.line(p, cx - 9, 6, cx - 8, 9.6, SPOT[1]); PF.line(p, cx - 8, 9.6, cx - 6, 10, SPOT[1]);
    PF.ellipse(p, cx, 3.4, 2.6, 1.2, SPOT.slice(1)); PF.px(p, cx, 1.6, '#ffd86a'); PF.px(p, cx - 1, 1.6, '#ffd86a');
    for (const [x, y] of [[cx - 2, 7], [cx + 2, 8], [cx, 9], [cx - 3, 9]]) PF.px(p, x, y, '#fff4e0'); PF.px(p, cx, 7, '#ffd86a');
  } else {   // the pipe, and round it the lid
    PF.box(p, cx - 3, 4 - (f === 2 ? 1 : 0), 6, 9, B.slice(0, 4)); PF.box(p, cx - 4, 2 - (f === 2 ? 1 : 0), 8, 2, B.slice(1)); PF.line(p, cx - 2, 5, cx - 2, 11, B[4]);
    PF.line(p, cx - 2, 2 - (f === 2 ? 1 : 0), cx + 2, 2 - (f === 2 ? 1 : 0), f === 0 ? '#1a0a06' : '#ff9a30');
  }
  // two handles, and the tap with its key
  for (const d of [-1, 1]) { const x = v => cx + d * v; PF.line(p, x(10), 21, x(13.6), 19, B[2]); PF.line(p, x(13.6), 19, x(15), 23, B[3]); PF.line(p, x(15), 23, x(13), 28, B[2]); PF.line(p, x(13), 28, x(10.6), 28.6, B[1]); PF.px(p, x(14.6), 20, B[4]); PF.box(p, x(14) - 1, 21, 3, 4, R.wood.slice(1, 4)); }
  PF.capsule(p, cx, 33, cx, 38, 1.8, 1.3, B.slice(1)); PF.box(p, cx - 1, 36.6, 2, 4, B.slice(0, 3)); PF.line(p, cx - 3, 32, cx + 2, 32, B[4]); PF.px(p, cx - 3, 31, B[3]); PF.px(p, cx + 2, 31, B[3]);
  if (f === 3) {   // a cup in its saucer, a string of bagels
    PF.ellipse(p, 34, 48.6, 4.4, 1.5, SCLOTH); PF.box(p, 32, 44, 5, 4, ['#3a5a9a', '#7a9ed8', '#e8f2ff']); PF.line(p, 32, 44, 36, 44, '#8a3a10'); PF.px(p, 37, 45, '#e8f2ff'); PF.px(p, 37, 46, '#7a9ed8');
    for (const [x, y] of [[10, 48], [13, 46.6], [15, 49]]) { PF.ellipse(p, x, y, 2.2, 1.7, ['#6a3a10', '#b8742a', '#e8b058']); PF.px(p, x, y, '#5a3010'); }
  }
  return PF.outline(p, { color: '#141018' });
}

// Небесная кузня: the anvil on its block of black glass; the iron on it, `f` = its shape (0 a lump … 4 a key) × 4 + how cold it is
// (0 white-hot … 3 dark); the finished key; the hammer in a fist of storm cloud and embers, `f` × 8° swung back, its face at rest
// at ANVFACE; and the sign for the bestiary
const ANVI = ['#12141c', '#262c3a', '#434d62', '#6d7c98', '#a6b6cf', '#e6f0fb'], ANVG = ['#6e430c', '#b87a1c', '#eeb23a', '#ffe48a'];
const ANVHOT = [['#ff9a2a', '#ffd45a', '#fff6c0', '#ffffff'], ['#c8420c', '#ff7a1c', '#ffb648', '#ffeaa0'], ['#6a1408', '#b02c0c', '#e8581c', '#ff9040'], ['#2a1618', '#52282a', '#744038', '#946052']];
const ANVFACE = [40, 100];
function mkAnvAnvil() {
  const p = PF.create(54, 50);
  PF.poly(p, [[14, 33], [40, 33], [44, 47], [39, 49], [15, 49], [10, 47]], ['#0e0a14', '#1e1826', '#352b42', '#54465f'], { bias: 0.35 });   // the block
  for (const [x, y, x1, y1] of [[17, 36, 14, 46], [27, 38, 25, 48], [37, 36, 40, 46]]) PF.line(p, x, y, x1, y1, '#6a5a78');
  for (const [x, y] of [[20, 44], [21, 43], [31, 46], [32, 45], [33, 44], [35, 39]]) PF.px(p, x, y, '#ff7a24');   // embers in its cracks
  PF.poly(p, [[15, 32], [18, 27], [38, 27], [41, 32], [42, 36], [14, 36]], ANVI.slice(0, 5), { bias: 0.3 });   // the foot
  PF.poly(p, [[21, 20], [36, 20], [34, 24], [36, 29], [20, 29], [22, 24]], ANVI.slice(0, 5), { bias: 0.22 });   // the waist
  PF.poly(p, [[1, 12.4], [8, 11], [17, 9.6], [17, 20], [11, 17.6]], ANVI.slice(0, 5), { bias: 0.34 });   // the horn
  PF.box(p, 16, 9, 32, 12, ANVI.slice(0, 5), { r: 1, bias: 0.2 });   // the body
  PF.poly(p, [[17, 9], [21, 5], [52, 5], [48, 9.6]], ANVI.slice(1), { flat: 0.4, rim: false });   // its face, lit from above
  PF.poly(p, [[48, 9.4], [52, 5], [52, 15], [48, 20]], ANVI.slice(0, 3), { flat: 0.4, rim: false });
  PF.line(p, 17, 9, 47, 9, ANVI[4]); PF.line(p, 21, 5, 51, 5, ANVI[3]); PF.line(p, 3, 12, 16, 9.6, ANVI[4]);
  for (const [x, y] of [[23, 13], [24, 12], [25, 13], [24, 14], [24, 15], [24, 16], [31, 12], [32, 13], [33, 14], [32, 15], [31, 16], [33, 12], [31, 14], [39, 16], [39, 15], [39, 14], [39, 13], [40, 12], [41, 13], [40, 14]]) PF.px(p, x, y, ANVG[2]);   // three runes
  return PF.outline(p, { color: '#08060c' });
}
function mkAnvBar(f) {
  const st = f >> 2, H = ANVHOT[f & 3], p = PF.create(34, 16), y = 8;
  if (st === 0) PF.box(p, 10, y - 4, 13, 8, H, { r: 3, bias: 0.5 });
  else if (st === 1) PF.box(p, 6, y - 3, 21, 6, H, { r: 2, bias: 0.5 });
  else if (st === 2) { PF.box(p, 9, y - 2, 20, 4, H, { r: 1, bias: 0.5 }); PF.ellipse(p, 8, y, 4.6, 4.4, H, { bias: 0.5 }); }
  else {
    PF.box(p, 11, y - 1.5, 20, 3, H, { r: 1, bias: 0.55 });
    PF.ellipse(p, 7.5, y, 6, 5.6, H, { bias: 0.5 });
    if (st === 3) { PF.box(p, 24, y + 1, 5, 4, H, { r: 0, bias: 0.4 }); PF.px(p, 7, y, H[0]); PF.px(p, 8, y, H[0]); PF.px(p, 7, y - 1, H[0]); PF.px(p, 8, y - 1, H[0]); }
    else { anvHole(p, 7.5, y); for (const x of [22, 27]) PF.box(p, x, y + 1, 3, 5, H, { r: 0, bias: 0.4 }); PF.line(p, 14, y - 3, 14, y + 2, H[3]); }
  }
  for (let x = 0; x < 34; x++) for (let j = 0; j < 16; j++) if (((x * 7 + j * 13) % 19) === 0 && PF.get(p, x, j)) PF.px(p, x, j, H[3]);   // scale flakes off it
  return PF.outline(p, { ink: '#1a0604', amount: (f & 3) === 3 ? 0.8 : 0.5 });
}
function anvHole(p, x, y) { for (let j = -2; j <= 1; j++) for (let i = -2; i <= 1; i++) if (!((i === -2 || i === 1) && (j === -2 || j === 1))) p.px[(Math.round(y) + j) * p.w + Math.round(x) + i] = null; }
function mkAnvKey() {
  const p = PF.create(34, 16), y = 8;
  PF.box(p, 11, y - 1.5, 20, 3, ANVG, { r: 1, bias: 0.6 }); PF.ellipse(p, 7.5, y, 6, 5.6, ANVG, { bias: 0.5 }); anvHole(p, 7.5, y);
  for (const x of [22, 27]) PF.box(p, x, y + 1, 3, 5, ANVG, { r: 0, bias: 0.45 });
  PF.line(p, 14, y - 3, 14, y + 2, '#fff8d8'); PF.line(p, 5, y - 4, 8, y - 5, '#ffffff'); PF.line(p, 16, y - 1, 28, y - 1, '#fff8d8');
  return PF.outline(p, { color: '#3a1c04' });
}
function mkAnvHammer(f) {
  const p = PF.create(136, 112), P = [104, 78], a = f * 8 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), T = (x, y) => [P[0] + x * c - y * s, P[1] + x * s + y * c], Q = (x0, y0, x1, y1) => [T(x0, y0), T(x1, y0), T(x1, y1), T(x0, y1)];
  // the arm of cloud behind the fist, up and out of sight
  const C = ['#1c1622', '#322838', '#4e4052', '#756276', '#a38ea0'];
  for (const [x, y, r] of [[126, 34, 9], [120, 44, 10], [129, 52, 8], [116, 56, 11], [125, 64, 10], [112, 68, 11]]) PF.ellipse(p, x, y, r, r * 0.86, C, { bias: 0.34, rim: false });
  for (const [x, y] of [[118, 47], [119, 48], [124, 58], [125, 57], [114, 62], [115, 63], [127, 40], [109, 72], [121, 67]]) { PF.px(p, x, y, '#ff7a24'); PF.px(p, x + 1, y, '#ffb648'); }
  // the haft
  PF.poly(p, Q(-60, -3.4, 12, 3.4), ['#24120a', '#4c2a14', '#7c4a22', '#b47a3c', '#dca860'], { bias: 0.42 });
  for (let i = -30; i < 8; i += 5) { const [x0, y0] = T(i, -3), [x1, y1] = T(i + 3, 3); PF.line(p, x0, y0, x1, y1, '#2e180c'); }
  // the head: a block of steel, a face below and one above, gold round both
  PF.poly(p, Q(-79, -21, -49, 22), ANVI.slice(1), { bias: 0.34 });
  PF.poly(p, Q(-79, -21, -72, 22), ANVI.slice(2), { flat: 0.78, rim: false }); PF.poly(p, Q(-54, -21, -49, 22), ANVI.slice(0, 3), { flat: 0.35, rim: false });
  PF.poly(p, Q(-81, 14, -47, 22), ANVI.slice(2), { bias: 0.5 }); PF.poly(p, Q(-81, -22, -47, -15), ANVI.slice(2), { bias: 0.5 });
  PF.poly(p, Q(-80, 9.5, -48, 14), ANVG, { bias: 0.5 }); PF.poly(p, Q(-80, -15, -48, -10.5), ANVG, { bias: 0.5 });
  for (const [x, y, x1, y1] of [[-69, -6, -69, 6], [-69, -6, -64, -1], [-64, -1, -69, 2], [-59, -6, -59, 6], [-59, 0, -55, -5], [-59, 0, -55, 5]]) { const A = T(x, y), B = T(x1, y1); PF.line(p, A[0], A[1], B[0], B[1], '#ffb040'); PF.line(p, A[0] + 1, A[1], B[0] + 1, B[1], '#ff7a1c'); }   // runes that glow
  { const A = T(-78, 12), B = T(-78, -13); PF.px(p, A[0] + 1, A[1], '#fffbe0'); PF.px(p, B[0] + 1, B[1], '#fffbe0'); const D = T(-79, 21), E = T(-49, 21); PF.line(p, D[0], D[1], E[0], E[1], '#f4fbff'); }
  // the fist round the haft
  PF.ellipse(p, P[0], P[1], 12, 11, C, { bias: 0.36 });
  for (let i = 0; i < 4; i++) { const [x, y] = T(-9 + i * 5.4, 5.6); PF.ellipse(p, x, y, 3.7, 5.2, C.slice(1), { bias: 0.46 }); }
  { const [x, y] = T(-7, -6.4); PF.ellipse(p, x, y, 6.4, 3.6, C.slice(1), { bias: 0.5 }); }   // its thumb
  for (const [x, y] of [[-5, 1], [1, 2], [6, 1], [9, -5]]) { const [X, Y] = T(x, y); PF.px(p, X, Y, '#ffb648'); PF.px(p, X + 1, Y, '#ff7a24'); }
  return PF.outline(p, { color: '#0c0810' });
}
function mkAnvIcon() {
  const p = PF.create(30, 30);
  PF.poly(p, [[7, 27], [9, 23], [22, 23], [24, 27], [24, 29], [7, 29]], ANVI.slice(0, 4)); PF.box(p, 12, 19, 8, 5, ANVI.slice(0, 4), { r: 0 });
  PF.poly(p, [[1, 16.6], [8, 15], [8, 21], [5, 20]], ANVI.slice(1)); PF.box(p, 8, 15, 19, 5, ANVI.slice(1), { r: 1, bias: 0.4 }); PF.line(p, 8, 15, 26, 15, ANVI[5]);
  PF.box(p, 11, 12.4, 11, 2.6, ANVHOT[1], { r: 1, bias: 0.6 });
  PF.poly(p, [[17, 4.6], [29, 1.4], [29, 4], [18, 7]], ['#4c2a14', '#7c4a22', '#b47a3c', '#dca860']);
  PF.poly(p, [[9.4, 1], [19, 1], [19, 10.6], [9.4, 10.6]], ANVI.slice(1), { bias: 0.42 }); PF.line(p, 10, 3, 18, 3, ANVG[2]); PF.line(p, 10, 8, 18, 8, ANVG[2]); PF.line(p, 14, 4, 14, 7, '#ff8a2a');
  for (const [x, y] of [[5, 11], [3, 8], [25, 12], [27, 9], [7, 13]]) PF.px(p, x, y, '#ffd45a');
  return PF.outline(p, { color: '#0c0810' });
}
// Подкидная доска: the plank (drawn by the renderer in columns, each as high as its tilt puts it), three boards wide, its ends
// painted red with a white zigzag, two battens over the log; the log it lies on, seen end-on; the golden arrow over its high
// end; and the sign for the bestiary: two skulls on their way up
const SAWW = ['#4a2812', '#7c4a20', '#b07636', '#d8a256', '#f4d08e'], SAWR = ['#5c1016', '#9c2024', '#d8402e', '#ff8a5a'];
function mkSawPlank() {
  const p = PF.create(102, 22);
  for (let x = 1; x < 101; x++) {
    const end = Math.min(x, 101 - x), red = end <= 13;
    for (let y = 1; y <= 17; y++) {
      const seam = y === 6 || y === 12, g = (x * 7 + y * 31 + (x >> 3) * 5) % 13;
      let c = seam ? SAWW[1] : y === 1 || y === 7 || y === 13 ? SAWW[4] : g < 2 ? SAWW[2] : SAWW[3];
      if (red) {
        c = seam ? SAWR[0] : y === 1 || y === 7 || y === 13 ? SAWR[3] : SAWR[2];
        const z = 6 + Math.abs((y - 1) % 8 - 4); if (end === z || end === z + 1) c = '#fff0dc';
      }
      PF.px(p, x, y, c);
    }
    for (let y = 18; y <= 20; y++) PF.px(p, x, y, red ? SAWR[y === 18 ? 1 : 0] : y === 20 ? SAWW[0] : (x * 5) % 17 < 3 ? SAWW[0] : SAWW[1]);
  }
  for (const x of [41, 57]) { PF.box(p, x, 1, 4, 20, SAWW.slice(0, 3)); for (const y of [3, 9, 15]) { PF.px(p, x + 1, y, '#e8e0d0'); PF.px(p, x + 2, y + 1, '#2a1a10'); } }
  for (const x of [22, 34, 68, 80]) for (const y of [4, 10, 15]) PF.px(p, x, y, SAWW[1]);   // knots
  return PF.outline(p, { color: '#1c0f0a' });
}
function mkSawLog() {
  const p = PF.create(26, 42), B = ['#24140c', '#442a16', '#6a4626', '#94683a'], cx = 13;
  PF.poly(p, [[3, 30], [3.6, 6], [8, 1.6], [18, 1.6], [22.4, 6], [23, 30]], B, { bias: 0.35 });
  for (const [x, y, n] of [[6, 5, 9], [10, 3, 6], [16, 4, 10], [20, 8, 8], [8, 17, 7], [18, 18, 7]]) PF.line(p, x, y, x, y + n, B[0]);
  PF.ellipse(p, cx, 31, 10.6, 9.6, B.slice(0, 3)); PF.ellipse(p, cx, 31, 8.8, 7.8, ['#a8743a', '#d8a860', '#f2d49a'], { bias: 0.5 });
  for (const [rx, ry] of [[6.6, 5.8], [4, 3.5], [1.5, 1.3]]) for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; PF.px(p, cx + Math.cos(a) * rx, 31 + Math.sin(a) * ry, '#9a6430'); }
  PF.line(p, cx, 31, cx + 6, 35, '#7a4a20');
  for (const [x, y] of [[2, 40], [5, 41], [20, 41], [24, 39]]) PF.line(p, x, y, x + (x < cx ? -1 : 1), y - 5, '#e0b050');   // ears of rye bent under it
  return PF.outline(p, { color: '#1c0f0a' });
}
function mkSawArrow() {
  const p = PF.create(17, 17), G = ['#a85a10', '#e89a20', '#ffd050', '#fff4b8'];
  PF.poly(p, [[6, 1], [11, 1], [11, 7], [15.6, 7], [8.5, 15.6], [1.4, 7], [6, 7]], G, { bias: 0.55 });
  PF.line(p, 7, 2, 7, 8, G[3]);
  return PF.outline(p, { color: '#2a1404' });
}
function mkSawIcon() {
  const p = PF.create(30, 26);
  PF.ellipse(p, 14, 20.5, 4.6, 4.4, ['#442a16', '#94683a', '#e8c080']); PF.px(p, 14, 20, '#7a4a20'); PF.px(p, 13, 21, '#7a4a20');
  for (let x = 2; x < 28; x++) { const y = Math.round(20.5 - (x - 2) * 0.32), r = x < 6 || x > 23; PF.px(p, x, y, r ? SAWR[3] : SAWW[4]); PF.px(p, x, y + 1, r ? SAWR[2] : SAWW[3]); PF.px(p, x, y + 2, r ? SAWR[0] : SAWW[1]); }
  for (const [x, y] of [[16, 2], [23, 4]]) {   // two skulls on their way up
    PF.box(p, x, y, 5, 4, ['#b8b0a0', '#e8e2d4', '#fffaf0']); PF.box(p, x + 1, y + 4, 3, 1, ['#b8b0a0', '#d8d0c0', '#e8e2d4']);
    PF.px(p, x + 1, y + 2, '#1a1008'); PF.px(p, x + 3, y + 2, '#1a1008'); PF.px(p, x + 2, y + 7, '#f0c878'); PF.px(p, x + 2, y + 8, '#c89a50');
  }
  PF.poly(p, [[3, 5], [7, 5], [7, 10], [9.4, 10], [5, 15], [0.8, 10], [3, 10]], ['#e89a20', '#ffd050', '#fff4b8']);   // jump here
  return PF.outline(p, { color: '#1c0f0a' });
}

// Драконье яйцо: a dragon's egg, sea-green in rows of scales with gold flecks; frames 1–3 crack, and light comes through.
// The nest: shards of obsidian and old bones round a bed of ash, the back half (0) and the rim before the egg (1)
const DREGG = ['#0a2c3c', '#14586c', '#2690a0', '#5cd0c4', '#c6fff0'];
function mkDregg(f) {
  const p = PF.create(18, 22), cx = 9;
  PF.ellipse(p, cx, 12.4, 6.9, 8, DREGG, { bias: 0.4 }); PF.ellipse(p, cx, 9, 5.2, 7.6, DREGG, { bias: 0.46, rim: false });
  for (let r = 0; r < 6; r++) for (let i = -3; i <= 3; i++) {   // the scales: small arcs, each row set off by half
    const y = 4.5 + r * 2.7, x = cx + i * 3 + (r % 2 ? 1.5 : 0), w = 6.6 * Math.sqrt(Math.max(0, 1 - ((y - 11.6) / 8.4) ** 2));
    if (Math.abs(x - cx) > w - 1.2) continue;
    PF.px(p, x, y + 1, DREGG[1]); PF.px(p, x - 1, y, DREGG[2]); PF.px(p, x + 1, y, DREGG[2]);
  }
  for (const [x, y] of [[6, 8], [11, 6], [12, 12], [5, 14], [9, 17], [9, 10]]) PF.px(p, x, y, '#ffd86a');
  const crack = [[], [[6, 5], [8, 7], [7, 9], [9, 10]], [[9, 10], [11, 9], [12, 11], [14, 12]], [[9, 10], [8, 13], [10, 15], [8, 18]]];
  for (let c = 1; c <= f; c++) for (let i = 1; i < crack[c].length; i++) { const [a, b] = crack[c][i - 1], [x, y] = crack[c][i]; for (const d of [-1, 1]) PF.line(p, a, b + d, x, y + d, '#0a2c3c'); }
  for (let c = 1; c <= f; c++) for (let i = 1; i < crack[c].length; i++) PF.line(p, crack[c][i - 1][0], crack[c][i - 1][1], crack[c][i][0], crack[c][i][1], f === 3 ? '#fffbe0' : '#ffd86a');
  return PF.outline(p, { color: '#061420' });
}
function mkDreggNest(f) {
  const p = PF.create(38, 18), cx = 19, OB = ['#0c0a12', '#1e1a2a', '#38324a', '#6a6288'], BN = ['#5a4a42', '#a08c78', '#d8c8ae', '#f6ecd8'];
  if (!f) {
    PF.ellipse(p, cx, 10.5, 15, 6, ['#1a1418', '#2c2428', '#40363a', '#584c4c'], { bias: 0.3 });
    PF.ellipse(p, cx, 10.5, 9, 3.4, ['#120c10', '#1c1418', '#281e22'], { bias: 0.2 });
    for (const [x, y, dx] of [[7, 7, -3], [12, 4.6, -1.6], [19, 3.6, 0], [26, 4.6, 1.8], [31, 7, 3]]) PF.poly(p, [[x - 2, y + 3], [x + dx, y - 3.4], [x + 2, y + 3]], OB, { vShade: 0.6 });
    for (const [x, y] of [[10, 10], [27, 10], [16, 8]]) PF.px(p, x, y, '#ff7a24');
  } else {
    for (const [x, y, dx] of [[5, 11, -3.4], [10, 13.6, -2], [28, 13.6, 2.2], [33, 11, 3.4]]) PF.poly(p, [[x - 2.4, y + 3], [x + dx, y - 3.4], [x + 2.4, y + 3]], OB, { vShade: 0.6 });
    PF.capsule(p, 13, 14.4, 24, 15.2, 1.3, 1.1, BN); PF.ellipse(p, 12.6, 13.6, 1.6, 1.3, BN); PF.ellipse(p, 12.8, 15.6, 1.5, 1.2, BN); PF.ellipse(p, 24.6, 14.4, 1.5, 1.2, BN); PF.ellipse(p, 24.4, 16, 1.4, 1.1, BN);
    PF.px(p, 8, 15, '#ff9a30'); PF.px(p, 30, 15, '#ff7a24');
  }
  return PF.outline(p, { color: '#08060c' });
}
// …the little dragon: sea-green with a cream belly, gold horns and coral wings, facing right. Frames 0–3 beat its wings,
// 4 draws in its breath with its cheeks full, 5 breathes out, jaws wide
const DRAKE_BELLY = ['#a87a4a', '#e0bc80', '#fbe8b8', '#fffbe6'], DRAKE_WING = ['#5a1424', '#a8323c', '#e8604e', '#ffa078'], DRAKE_GOLD = ['#7a4408', '#d08c1c', '#ffd050', '#fff2b0'];
function mkDrakeling(f) {
  const p = PF.create(44, 38), up = [-11, -3, 6, -2, -9, -7][f], b = [1, 0, -1, 0, 0, 0][f], lean = f === 4 ? -1.6 : f === 5 ? 1.8 : 0, bx = 19, by = 23 + b, hx = 28.5 + lean, hy = 13.5 + b + (f === 4 ? -0.8 : f === 5 ? 1 : 0);
  const wing = (x, y, k, ramp) => {   // an arm, then three folds of skin between its fingers
    if (f === 2) {   // the downstroke: the wing sweeps down past its side
      PF.poly(p, [[x + 1.5, y], [x - 7 * k, y + 1], [x - 12 * k, y + 6], [x - 13 * k, y + 13 * k], [x - 9.4 * k, y + 10 * k], [x - 7 * k, y + 14.6 * k], [x - 4.4 * k, y + 10 * k], [x - 1 * k, y + 12 * k], [x + 1, y + 5]], ramp, { vShade: 0.5 });
      PF.line(p, x + 1, y, x - 7 * k, y + 1, DREGG[3]); PF.line(p, x - 7 * k, y + 1, x - 12 * k, y + 6, DREGG[3]); PF.line(p, x - 6 * k, y + 2, x - 9 * k, y + 9 * k, ramp[0]); PF.line(p, x - 4 * k, y + 2, x - 4.4 * k, y + 9 * k, ramp[0]);
      PF.px(p, x - 7 * k, y, DRAKE_GOLD[2]);
      return;
    }
    const tx = x - 9 * k, ty = y + up;
    PF.poly(p, [[x + 1.5, y], [tx + 3 * k, ty - 1], [tx - 4 * k, ty + 1.5], [tx - 5.5 * k, ty + 6 - up * 0.25], [tx - 1.5 * k, ty + 5.6 - up * 0.35], [tx + 0.6 * k, ty + 9 - up * 0.45], [x - 3.4 * k, y + 2.6 - up * 0.08], [x - 1, y + 4]], ramp, { vShade: 0.55 });
    PF.line(p, x + 1, y, tx + 3 * k, ty - 1, DREGG[3]); PF.line(p, tx + 3 * k, ty - 1, tx - 4 * k, ty + 1.5, DREGG[2]);
    PF.line(p, tx + 2 * k, ty, tx - 1.5 * k, ty + 5 - up * 0.35, ramp[0]); PF.line(p, tx + 3 * k, ty, tx + 0.8 * k, ty + 8 - up * 0.45, ramp[0]);
    PF.px(p, tx + 3 * k, ty - 2, DRAKE_GOLD[2]);
  };
  wing(bx + 3, by - 3, 0.8, DRAKE_WING.slice(0, 3));   // the far wing
  PF.capsule(p, bx - 3, by + 2, bx - 10, by + 5 - b, 2.6, 1.5, DREGG.slice(0, 4)); PF.capsule(p, bx - 10, by + 5 - b, bx - 15, by + 1 - b * 2, 1.5, 0.8, DREGG.slice(0, 4));   // tail
  PF.poly(p, [[bx - 14, by + 2.6 - b * 2], [bx - 18.4, by - 0.4 - b * 2], [bx - 14.8, by - 3.4 - b * 2], [bx - 13.4, by - 0.6 - b * 2]], DRAKE_GOLD);
  PF.capsule(p, bx - 1, by + 5, bx - 2.4, by + 9, 1.8, 1.3, DREGG.slice(0, 4)); PF.capsule(p, bx + 4, by + 5, bx + 4, by + 9, 1.8, 1.3, DREGG.slice(0, 4));   // legs tucked under
  for (const x of [bx - 3.6, bx - 2, bx + 3, bx + 4.8]) PF.px(p, x, by + 10, DRAKE_GOLD[3]);
  PF.ellipse(p, bx + 0.5, by + 1, 7.4, 6.2, DREGG, { bias: 0.42 });   // body, belly, neck
  PF.ellipse(p, bx + 3, by + 3, 4.8, 4, DRAKE_BELLY, { bias: 0.5, rim: false }); for (let i = 0; i < 3; i++) PF.line(p, bx + 1 + i * 0.6, by + 1.6 + i * 1.7, bx + 6 - i * 0.4, by + 1.6 + i * 1.7, DRAKE_BELLY[1]);
  PF.capsule(p, bx + 4.6, by - 3, hx - 2, hy + 2.6, 3.4, 3, DREGG);
  for (const [x, y] of [[bx - 5, by - 5.6], [bx - 1.4, by - 6.6]]) PF.poly(p, [[x - 1.4, y + 2], [x - 0.6, y - 1.4], [x + 1.6, y + 1.6]], DRAKE_GOLD);   // the crest down its back
  PF.poly(p, [[hx - 3.6, hy - 3.4], [hx - 8.4, hy - 7.6], [hx - 1.2, hy - 5.4]], DRAKE_GOLD); PF.poly(p, [[hx - 0.6, hy - 4.6], [hx - 3, hy - 9.6], [hx + 2, hy - 4.8]], DRAKE_GOLD);   // horns
  PF.ellipse(p, hx, hy, 6, 5.4, DREGG, { bias: 0.46 });   // the head, its snout, and the jaw
  if (f === 5) { PF.ellipse(p, hx + 5, hy + 0.2, 4.2, 2.4, DREGG, { bias: 0.5 }); PF.capsule(p, hx + 2.6, hy + 5, hx + 6.6, hy + 6.2, 1.6, 1, DRAKE_BELLY); PF.poly(p, [[hx + 2.6, hy + 2.6], [hx + 9, hy + 2.2], [hx + 7.4, hy + 5.4], [hx + 3, hy + 4.4]], ['#5a0c1c', '#a8243c']); PF.px(p, hx + 8, hy + 3, '#ffffff'); PF.px(p, hx + 5, hy + 3, '#ffffff'); }
  else { PF.ellipse(p, hx + 4.8, hy + 1.8, 4, 2.9, DREGG, { bias: 0.5 }); PF.line(p, hx + 2.6, hy + 3.6, hx + 7.6, hy + 3.4, DREGG[0]); if (f === 4) PF.ellipse(p, hx + 2.4, hy + 3, 3, 2.5, DREGG.slice(2), { bias: 0.5 }); else PF.px(p, hx + 2, hy + 3, DREGG[0]); }
  PF.px(p, hx + 7.4, hy + (f === 5 ? -0.6 : 0.6), DREGG[0]);
  PF.ellipse(p, hx + 0.8, hy - 0.8, 2.5, 2.9, ['#ffffff', '#ffffff']); PF.box(p, hx + 0.6, hy - 2.2, 2, 4, ['#1a1030', '#1a1030', '#1a1030']); PF.px(p, hx + 1, hy - 2, '#ffffff');   // a big eye
  PF.px(p, hx - 2.6, hy + 2.2, '#ff9a8a'); PF.px(p, hx - 1.6, hy + 2.6, '#ff9a8a');
  wing(bx - 0.5, by - 3.4, 1, DRAKE_WING);   // the near wing over all
  return PF.outline(p, { color: '#07141c' });
}

// Снеговик: three balls of snow one on another with a bucket on his head, in the three sizes he may be rolled to: SMAN holds
// for each the sprite's size, the radii of the balls (base, middle, head) and how high above the ground their centres are
// (the renderer builds him up from the same balls). The bigger two wear a scarf, the biggest holds a lantern. Frames: he
// stands, screws up his eyes, swings his arm back with a snowball in it, has thrown it
const SMAN = [{ w: 34, h: 38, r: [8, 6, 5], up: [8, 18, 26] }, { w: 44, h: 52, r: [11, 8.4, 6.6], up: [11, 25, 36] }, { w: 58, h: 68, r: [15, 11, 8.6], up: [15, 34, 49] }];
const SMAN_SNOW = ['#5c70a6', '#93a7d2', '#c8d6ee', '#eef4fc', '#ffffff'], SMAN_PAIL = ['#1c222c', '#3a4454', '#66748a', '#9cacc0'], SMAN_SCARF = ['#5c1024', '#a01c34', '#d8384a', '#f47068'], SMAN_NOSE = ['#a83c10', '#f07a1c', '#ffb04a'], SMAN_TWIG = '#5a3620', SMAN_COAL = '#141020';
function mkSnowman(size) {
  return f => {
    const G = SMAN[size], p = PF.create(G.w, G.h), cx = G.w / 2 - 1, gy = G.h - 2, [rb, rm, rh] = G.r, [yb, ym, yh] = G.up.map(u => gy - u), lean = f === 2 ? -1 : f === 3 ? 1.5 : 0, k = rb / 15, mx = cx + lean * 0.5, hx = cx + lean, tw = size > 1 ? 1.3 : 1;
    const twig = (x0, y0, x1, y1, a) => {   // an arm: a twig with two sprigs for fingers
      PF.capsule(p, x0, y0, x1, y1, tw, tw * 0.7, ['#3a2214', SMAN_TWIG, '#8a5a34']);
      for (const d of [-0.7, 0.7]) PF.line(p, x1, y1, x1 + Math.cos(a + d) * 3.4, y1 + Math.sin(a + d) * 3.4, SMAN_TWIG);
    };
    twig(mx - rm + 2, ym - 1, mx - rm - 6 * k - 3, ym - 5 * k - 1, Math.PI * 1.2);   // the far arm, up and out
    if (size === 2) {   // his lantern hangs on it
      const lx = mx - rm - 10, ly = ym - 1;
      PF.line(p, lx, ly - 5, lx, ly - 2, '#2a2430'); PF.box(p, lx - 3, ly - 2, 6, 2, SMAN_PAIL, { r: 1 }); PF.box(p, lx - 2.6, ly, 5.2, 6, ['#e08a20', '#ffc850', '#fff2b0', '#ffffff'], { r: 1 }); PF.line(p, lx - 3, ly + 6, lx + 2, ly + 6, '#2a2430'); PF.px(p, lx, ly + 2, '#ffffff'); PF.px(p, lx, ly + 3, '#ffffff');
    }
    PF.ellipse(p, cx, yb, rb, rb, SMAN_SNOW, { bias: 0.44 });
    for (const [x, y] of [[-0.6, 0.3], [0.2, 0.66], [0.66, 0.1], [-0.2, -0.3]]) PF.line(p, cx + x * rb, yb + y * rb, cx + x * rb + 2, yb + y * rb, SMAN_SNOW[1]);   // packed snow
    PF.ellipse(p, mx, ym, rm, rm * 0.96, SMAN_SNOW, { bias: 0.46 });
    PF.ellipse(p, hx, yh, rh, rh * 0.96, SMAN_SNOW, { bias: 0.5 });
    for (let i = 0; i < (size ? 3 : 2); i++) { const y = ym - rm * 0.3 + i * rm * 0.52; PF.box(p, mx + rm * 0.28 - (size ? 0.6 : 0), y, size ? 1.6 : 1, size ? 1.6 : 1, [SMAN_COAL, SMAN_COAL], { r: 0 }); }   // coal buttons
    const ex = hx - rh * 0.12, ey = yh - rh * 0.2, eg = rh * 0.7, big = size > 0;   // eyes, cheeks, a grin of coals
    for (const x of [ex, ex + eg]) if (f === 1 || f === 3) { PF.line(p, x - 1, ey + 0.5, x + 1, ey + 0.5, SMAN_COAL); if (f === 1) PF.px(p, x, ey - 0.6, SMAN_COAL); } else { const X0 = Math.round(x), Y0 = Math.round(ey) - 1; for (let j = 0; j < (big ? 3 : 2); j++) for (let i = 0; i < (big ? 2 : 1); i++) PF.px(p, X0 + i, Y0 + j, SMAN_COAL); if (big) PF.px(p, X0, Y0, '#8ea0c8'); }
    const my = Math.round(yh + rh * 0.56), gx = Math.round(ex - (big ? 1 : 0)); for (let i = 0; i < (big ? 4 : 3); i++) PF.px(p, gx + i * (size > 1 ? 2 : 1), my + (i === 0 || i === (big ? 3 : 2) ? -1 : 0), SMAN_COAL);
    PF.capsule(p, ex + eg * 0.9, yh + rh * 0.2, ex + eg * 0.9 + rh * 0.95, yh + rh * 0.2 + 1, big ? 1.4 : 1, 0.5, SMAN_NOSE);   // the carrot
    if (size) {   // the scarf, an end of it blown back
      const y = (ym - rm * 0.96 + yh + rh * 0.96) / 2 + 1.4;
      PF.capsule(p, hx - rh * 0.72, y - 0.6, hx + rh * 0.74, y, 1.9 + k * 0.6, 1.9 + k * 0.6, SMAN_SCARF);
      PF.poly(p, [[hx - rh * 0.4, y], [hx - rh * 0.4 - 4 * k - 2, y + 9 * k + 2], [hx - rh * 0.4 - 1, y + 10 * k + 2], [hx - rh * 0.05, y + 1]], SMAN_SCARF); PF.line(p, hx - rh * 0.4 - 4 * k - 1, y + 8 * k + 1, hx - rh * 0.4 - 2, y + 9 * k + 1, SMAN_SCARF[3]);
    }
    const by = yh - rh * 0.7, bw = rh * 0.92, bh = rh * 1.05;   // the bucket, a little askew, its handle hanging behind
    PF.poly(p, [[hx - bw - 0.5, by + 0.6], [hx + bw - 0.5, by - 0.8], [hx + bw * 0.66 - 1, by - bh - 0.6], [hx - bw * 0.66 - 1, by - bh + 0.6]], SMAN_PAIL, { sideShade: 0.7 });
    PF.line(p, hx - bw - 1, by + 0.6, hx + bw - 0.5, by - 1, SMAN_PAIL[3]); PF.line(p, hx - bw * 0.7 - 1, by - bh * 0.55, hx + bw * 0.7 - 1, by - bh * 0.55 - 1, SMAN_PAIL[0]); PF.line(p, hx - bw * 0.66 - 1, by - bh, hx + bw * 0.66 - 1, by - bh - 1, SMAN_PAIL[3]);
    if (f === 2) { const x = mx + rm + 3 * k + 1, y = ym - 11 * k - 5; twig(mx + rm - 2, ym - 1, x, y, -1.2); PF.ellipse(p, x + 0.5, y - 3 * k - 1, 2.6 * k + 1.4, 2.6 * k + 1.4, SMAN_SNOW, { bias: 0.5 }); }   // the near arm: swung up with a snowball, flung forward, or held out
    else if (f === 3) twig(mx + rm - 2, ym, mx + rm + 9 * k + 3, ym + 2, 0.2);
    else twig(mx + rm - 2, ym - 1, mx + rm + 7 * k + 3, ym - 5 * k - 2, -0.7);
    return PF.outline(p, { color: '#1c2448' });
  };
}

// Царевна-лягушка. `swnmaid`: the tsarevna, a gold kokoshnik with pearls, a long braid, a green sarafan edged with gold, white blouse with sleeves that
// hang to the ground: 0–3 she sways, 4 lifts the left sleeve, 5 waves it (blue water runs along it), 6, 7 the right one (white feathers), 8, 9 bows, 10, 11 whirls round.
// `swnfrog`: the big frog in a crown, 0 sits, 1 her throat blown out, 2 blinks, 3 leaps. `swnpad`: her lily pad with a lotus (0 shut, 1 open). `swnarrow`:
// 0 stuck in the ground, 1 on the wing (down to the right), 2 in his hands. `swnwant`: the bubble with an arrow in it. `swnsign`: 0 a drop, 1 a swan, each dim and
// lit. `swan`: which way it flies (sixteen) × 4 beats of its wings; `swanshade` its shadow (sixteen × 2)
const SWN_G = ['#0c2e22', '#14533a', '#1f8055', '#36b176', '#7fe0a4'], SWN_W = ['#8a96c0', '#c4cde8', '#eef2ff', '#ffffff'], SWN_Y = ['#6a4210', '#b87a1e', '#f2b93a', '#ffe58a', '#fffbd8'];
const SWN_FROG = ['#123c1a', '#1f6a2a', '#38993a', '#66c850', '#b6f08a'];
function swnSleeve(p, pts, w0, w1, ramp) {   // a long sleeve: narrow at the shoulder, wide and loose at the end
  const n = pts.length - 1;
  for (let i = 1; i <= n; i++) PF.capsule(p, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w0 + (w1 - w0) * (i - 1) / n, w0 + (w1 - w0) * i / n, ramp, { bias: 0.5, rim: i === 1 });
}
function mkSwnMaid(f) {
  const p = PF.create(70, 50), sway = f < 4 ? [0, 1.6, 0, -1.6][f] : f < 6 ? -1.6 : f < 8 ? 1.6 : 0, bow = f === 8 ? 3 : f === 9 ? 6 : 0, turn = f > 9, cx = 35, b = f < 4 ? [0, -1, 0, -1][f] : f === 5 || f === 7 ? -1 : 0;
  const hx = cx + sway * 0.9 + bow * 0.6, hy = 16 + b + bow, sy = 23 + b + bow * 0.6, ink = '#0c0a12', up = f === 4 || f === 6, wave = f === 5 || f === 7;
  // a sleeve, `s` −1 the left one: hanging, lifted over her head, thrown wide
  const sleeve = (s, on) => on && up ? [[cx + s * 3.6, sy], [cx + s * 9, sy - 4], [cx + s * 13, sy - 10], [cx + s * 19, sy - 12], [cx + s * 24, sy - 8]]
    : on && wave ? [[cx + s * 3.6, sy], [cx + s * 10, sy - 4], [cx + s * 17, sy - 3], [cx + s * 24, sy + 2], [cx + s * 31, sy + 4]]
    : bow ? [[cx + s * 3.6 + bow * 0.4, sy], [cx + s * 9, sy + 5], [cx + s * 12, sy + 11], [cx + s * 13, sy + 17]]
    : turn ? [[cx + s * 3, sy], [cx + s * 11, sy - 1], [cx + s * 19, sy + 1 + (s < 0 ? f - 10 : 11 - f) * 4], [cx + s * 27, sy + 6 - (s < 0 ? f - 10 : 11 - f) * 7]]
    : [[cx + s * 3.6, sy], [cx + s * 7.4 - sway * 0.6, sy + 5], [cx + s * 8.4 - sway * 1.6, sy + 11], [cx + s * 8 - sway * 2.6, sy + 18]];
  const L = sleeve(-1, f === 4 || f === 5), M = sleeve(1, f === 6 || f === 7);
  if (!turn) swnSleeve(p, [[hx + 3, hy + 3], [cx + 5.6 - sway, sy + 6], [cx + 6 - sway * 2, sy + 13]], 1.4, 1, SWN_Y.slice(0, 4));   // her braid, over the shoulder
  const fl = turn ? 3 : Math.abs(sway) * 0.7;   // the sarafan, flaring to the ground
  PF.poly(p, [[cx - 3.4 + bow * 0.3, sy - 1], [cx + 3.4 + bow * 0.3, sy - 1], [cx + 4.2, sy + 5], [cx + 9 + fl - sway, 47], [cx - 9 - fl - sway, 47], [cx - 4.2, sy + 5]], SWN_G, { vShade: 0.45, bias: 0.45 });
  for (const q of [-0.5, 0, 0.5]) PF.line(p, cx + q * 5, sy + 7, cx + q * 15 - sway, 44, q ? SWN_G[1] : SWN_Y[2]);
  PF.line(p, cx - 8.4 - fl - sway, 44.6, cx + 8.2 + fl - sway, 44.6, SWN_Y[3]); PF.line(p, cx - 9 - fl - sway, 46.4, cx + 8.8 + fl - sway, 46.4, SWN_Y[1]);
  PF.line(p, cx - 3.8, sy + 5, cx + 3.6, sy + 5, SWN_Y[3]);   // the girdle
  if (!turn) for (const q of [1, 3]) PF.px(p, cx + bow * 0.2, sy + q, SWN_Y[4 - q]);
  const wide = q => q ? 3.4 : 2.2;
  swnSleeve(p, L, 1.6, wide(f === 4 || f === 5), SWN_W); swnSleeve(p, M, 1.6, wide(f === 6 || f === 7), SWN_W);
  for (const [P, on, c] of [[L, f === 4 || f === 5, ['#2f86e8', '#7cc8ff', '#eaf8ff']], [M, f === 6 || f === 7, ['#f2b93a', '#ffe58a', '#fffbd8']]]) {   // its hem: gold, or awash with blue, or alight with feathers
    const e = P[P.length - 1], d = P[P.length - 2], dx = e[0] - d[0], dy = e[1] - d[1], q = Math.hypot(dx, dy), nx = -dy / q, ny = dx / q, r = on ? 3.4 : 2.2;
    PF.line(p, e[0] + nx * r, e[1] + ny * r, e[0] - nx * r, e[1] - ny * r, on ? c[0] : SWN_Y[2]);
    if (on) for (const o of [-2, 0, 2]) PF.line(p, e[0] + nx * o + dx / q, e[1] + ny * o + dy / q, e[0] + nx * o * 1.7 + dx / q * (3 + (o ? 0 : 1)), e[1] + ny * o * 1.7 + dy / q * (3 + (o ? 0 : 1)), c[o ? 1 : 2]);
  }
  // the kokoshnik: a tall gold crescent with an emerald in it, pearls along its edge
  if (turn) PF.ellipse(p, hx, hy + 0.6, 4, 4.4, SWN_Y.slice(0, 3));
  PF.poly(p, [[hx - 8, hy + 0.6], [hx - 7.4, hy - 4.6], [hx - 4, hy - 8.4], [hx, hy - 12.6], [hx + 4, hy - 8.4], [hx + 7.4, hy - 4.6], [hx + 8, hy + 0.6], [hx + 4.4, hy - 2], [hx, hy - 3.4], [hx - 4.4, hy - 2]], SWN_Y.slice(0, 4), { bias: 0.42, vShade: 0.15 });
  for (const [x, y] of [[-7.4, -3], [-6, -6], [-3.6, -8], [-1.4, -10.4], [0.6, -10.4], [2.8, -8], [5.2, -6], [6.6, -3]]) PF.px(p, hx + x, hy + y, '#ffffff');
  if (!turn) for (const [x, y, c] of [[0, -7.4, '#7fe0a4'], [-1, -6.4, '#36b176'], [0, -6.4, '#1f8055'], [1, -6.4, '#1f8055'], [0, -5.4, '#14533a'], [-4, -4.6, '#e8364a'], [4, -4.6, '#c02038']]) PF.px(p, hx + x, hy + y, c);
  if (turn) PF.capsule(p, hx, hy + 2, hx + (f - 10.5) * 3, sy + 12, 1.6, 1.2, SWN_Y.slice(0, 4));
  else {
    PF.ellipse(p, hx, hy + 1, 3.9, 4.1, R.skin.slice(1), { bias: 0.55 });
    PF.line(p, hx - 3, hy - 2, hx + 2.6, hy - 2, '#9a5e1e'); for (const s of [-4, 3]) { PF.px(p, hx + s, hy - 1, '#9a5e1e'); PF.px(p, hx + s, hy, '#9a5e1e'); }
    if (f === 9) for (const s of [-2, 1]) PF.line(p, hx + s, hy + 1, hx + s + 0.9, hy + 1, ink); else for (const s of [-2, 1]) { PF.px(p, hx + s, hy, ink); PF.px(p, hx + s, hy + 1, ink); }
    PF.px(p, hx - 3, hy + 2, '#f0907a'); PF.px(p, hx + 2, hy + 2, '#f0907a'); PF.px(p, hx - 0.5, hy + 3, '#c8303a');
  }
  return PF.outline(p);
}
function swnCrown(p, x, y) { for (let i = -4; i <= 4; i++) { const h = [2, 4, 2, 3, 5, 3, 2, 4, 2][i + 4]; for (let j = 0; j < h; j++) PF.px(p, x + i, y - j, j === 0 ? SWN_Y[1] : i < 0 ? SWN_Y[3] : SWN_Y[2]); } PF.px(p, x, y - 1, '#e8364a'); PF.px(p, x - 3, y - 1, '#4a6cec'); PF.px(p, x + 3, y - 1, '#4a6cec'); }
function mkSwnFrog(f) {
  const p = PF.create(36, 32), leap = f === 3, y = leap ? 15 : 21, cx = 18;
  if (leap) {
    for (const s of [-1, 1]) { PF.capsule(p, cx + s * 6, y + 3, cx + s * 9, y + 9, 2.6, 1.6, SWN_FROG); PF.capsule(p, cx + s * 9, y + 9, cx + s * 6, y + 14, 1.5, 1, SWN_FROG); PF.capsule(p, cx + s * 5, y - 1, cx + s * 12, y - 6, 1.6, 1.2, SWN_FROG); }
  } else for (const s of [-1, 1]) { PF.ellipse(p, cx + s * 9, y + 3, 5, 5, SWN_FROG, { bias: 0.25 }); PF.capsule(p, cx + s * 7, y + 8, cx + s * 14, y + 8, 1.2, 1.1, SWN_FROG); }
  PF.ellipse(p, cx, y, 9.4, 8, SWN_FROG, { bias: 0.38 });
  PF.ellipse(p, cx, y + (f === 1 ? 3 : 4), f === 1 ? 8 : 6.4, f === 1 ? 5.4 : 3.6, ['#a8a45a', '#d8d890', '#f4f4c0', '#fffff0'], { bias: 0.4, rim: false });
  for (const [x, d] of [[-5, -3], [5, -2], [-7, 1], [7, 2], [2, -5]]) PF.px(p, cx + x, y + d, SWN_FROG[1]);
  for (const s of [-1, 1]) {
    if (!leap) { PF.capsule(p, cx + s * 4.4, y + 4, cx + s * 5.4, y + 8.4, 1.5, 1.2, SWN_FROG); PF.line(p, cx + s * 4, y + 9, cx + s * 7, y + 9, SWN_FROG[3]); }
    PF.ellipse(p, cx + s * 5.4, y - 7.4, 3.2, 3.2, SWN_FROG, { bias: 0.45 });
    if (f === 2) PF.line(p, cx + s * 5.4 - 2, y - 7, cx + s * 5.4 + 1, y - 7, SWN_FROG[0]);
    else { PF.ellipse(p, cx + s * 5.4, y - 7.6, 2, 2, ['#e8b428', '#ffe27a', '#fff6c0'], { rim: false, bias: 0.6 }); for (const [i, j] of [[-1, -8], [0, -8], [-1, -7], [0, -7]]) PF.px(p, cx + s * 5.4 + i, y + j, '#0c0818'); PF.px(p, cx + s * 5.4 - 1, y - 9, '#ffffff'); }
  }
  PF.line(p, cx - 6, y - 1, cx - 3, y + 0.6, SWN_FROG[0]); PF.line(p, cx - 3, y + 0.6, cx + 3, y + 0.6, SWN_FROG[0]); PF.line(p, cx + 3, y + 0.6, cx + 6, y - 1, SWN_FROG[0]);
  swnCrown(p, cx, y - 9);
  return PF.outline(p);
}
function mkSwnPad(f) {
  const p = PF.create(60, 34), g = R.weed;
  PF.ellipse(p, 28, 18.5, 25, 12, ['#0e2418', '#16382a'], { flat: 0.4 });
  PF.ellipse(p, 28, 16.5, 25, 12, SWN_FROG.slice(0, 4), { flat: 0.55, clip: (x, y) => !(x > 28 && Math.abs(y - 19) < (x - 28) * 0.16) });
  for (let i = 0; i < 11; i++) { const a = 0.35 + i * 0.52; PF.line(p, 28 + Math.cos(a) * 4, 16.5 + Math.sin(a) * 2, 28 + Math.cos(a) * 21, 16.5 + Math.sin(a) * 9.8, SWN_FROG[1]); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; if (Math.abs(a - 0.2) > 0.16) PF.px(p, 28 + Math.cos(a) * 24, 16.5 + Math.sin(a) * 11, SWN_FROG[4]); }
  const petal = (x, y, dx, dy, c) => PF.capsule(p, x, y, x + dx, y + dy, 1.9, 0.7, c), P = ['#a84a80', '#e88ab8', '#ffc4de', '#ffffff'];   // the lotus on her pad's edge
  for (const [dx, dy] of f ? [[-7, -3], [7, -3], [-5, -6], [5, -6], [0, -8], [-3, -2], [3, -2]] : [[-2, -6], [2, -6], [0, -7]]) petal(50, 24, dx, dy, P);
  if (f) PF.ellipse(p, 50, 21.6, 1.8, 1.4, SWN_Y.slice(1), { rim: false });
  return PF.outline(p);
}
function mkSwnArrow(f) {
  const wood = ['#5a3416', '#a8703a', '#e0b070'], fl = ['#a01c2c', '#e8404a', '#ff9a90'];
  if (f === 1) {
    const p = PF.create(28, 32);
    PF.line(p, 5, 4, 22, 26, wood[1]); PF.line(p, 6, 4, 23, 26, wood[2]);
    for (let i = 0; i < 5; i++) { PF.line(p, 5 + i * 1.6, 4 + i * 2, 9 + i * 1.6, 2 + i * 2, fl[i % 3]); PF.line(p, 5 + i * 1.6, 4 + i * 2, 2 + i * 1.6, 7 + i * 2, fl[(i + 1) % 3]); }
    PF.poly(p, [[25, 30], [19.5, 25.5], [24.5, 22]], ['#8a96b4', '#dfe6f8', '#ffffff'], { bias: 0.5 });
    return PF.outline(p);
  }
  if (f === 2) {
    const p = PF.create(30, 11);
    PF.line(p, 4, 5, 24, 5, wood[2]); PF.line(p, 4, 6, 24, 6, wood[0]);
    for (let i = 0; i < 6; i++) { PF.line(p, 3 + i, 4, 1 + i, 1, fl[i % 3]); PF.line(p, 3 + i, 7, 1 + i, 9, fl[(i + 1) % 3]); }
    PF.poly(p, [[29, 5.5], [23, 2], [23, 9]], ['#8a96b4', '#dfe6f8', '#ffffff'], { bias: 0.5 });
    return PF.outline(p);
  }
  const p = PF.create(20, 30);
  PF.line(p, 5, 3, 13, 27, wood[1]); PF.line(p, 6, 3, 14, 27, wood[2]);
  for (let i = 0; i < 5; i++) { PF.line(p, 5 + i * 0.7, 3 + i * 2, 9 + i * 0.7, 1 + i * 2, fl[i % 3]); PF.line(p, 5 + i * 0.7, 3 + i * 2, 2 + i * 0.7, 5 + i * 2, fl[(i + 1) % 3]); }
  PF.ellipse(p, 13.5, 27.4, 4.4, 1.6, R.mud, { flat: 0.6 });
  return PF.outline(p);
}
function mkSwnWant() {
  const p = PF.create(30, 24), W = ['#c4cde8', '#eef2ff', '#ffffff'];
  PF.ellipse(p, 15, 10, 13, 8.4, W, { flat: 0.9 }); PF.ellipse(p, 9, 19, 2.2, 1.8, W, { flat: 0.9 }); PF.ellipse(p, 6, 22, 1.2, 1, W, { flat: 0.9 });
  PF.line(p, 7, 14, 21, 7, '#a8703a'); PF.line(p, 7, 15, 21, 8, '#5a3416'); PF.poly(p, [[24, 5.6], [19, 5.8], [21.6, 10]], ['#5a6a8c', '#8a96b4'], { rim: false });
  for (const i of [0, 2, 4]) { PF.line(p, 6 + i, 14 - i / 2, 5 + i, 11 - i / 2, '#e8404a'); PF.line(p, 7 + i, 15 - i / 2, 9 + i, 17 - i / 2, '#a01c2c'); }
  return PF.outline(p, { color: '#2a3152' });
}
function mkSwnSign(f) {
  const p = PF.create(23, 23), lit = f % 2, kind = f >> 1, D = lit ? ['#1448a0', '#2f86e8', '#7cc8ff', '#eaf8ff'] : ['#1c2c50', '#2c4a7a', '#44689c'], S = lit ? SWN_W.concat() : ['#3c4468', '#5c668c', '#7a86ac'];
  PF.ellipse(p, 11.5, 11.5, 10, 10, lit ? (kind ? ['#5a3c0c', '#8a6220'] : ['#0a2a5c', '#12407e']) : ['#14182c', '#1c2240'], { flat: 0.5 });
  if (!kind) { PF.poly(p, [[11.5, 3], [16.4, 11.6], [6.6, 11.6]], D, { bias: 0.5 }); PF.ellipse(p, 11.5, 13.4, 5, 5, D, { bias: 0.5, rim: false }); if (lit) { PF.px(p, 9, 12, '#ffffff'); PF.px(p, 9, 13, '#ffffff'); PF.px(p, 10, 11, '#ffffff'); } }
  else {   // a swan on the water
    PF.ellipse(p, 11, 15, 6, 3, S, { bias: 0.5 }); PF.poly(p, [[6, 15], [10, 10.4], [14, 13.6], [12, 16]], S, { bias: 0.6 });
    PF.line(p, 15, 14, 16, 11, S[S.length - 1]); PF.line(p, 16, 11, 14, 8, S[S.length - 1]); PF.line(p, 16, 14, 17, 11, S[S.length - 2]); PF.line(p, 14, 8, 15, 6, S[S.length - 1]); PF.line(p, 15, 5, 17, 6, S[S.length - 1]); PF.px(p, 18, 6, lit ? '#ff9a3a' : '#7a5a3a'); PF.px(p, 18, 7, lit ? '#ff9a3a' : '#7a5a3a');
  }
  return PF.outline(p, { color: lit ? '#fff2c0' : '#0a0c18' });
}
function mkSwnIcon() {   // the frog on her pad, for the codex and the achievement
  const p = PF.create(26, 24), y = 14, cx = 13;
  PF.ellipse(p, cx, 19, 11.6, 4, SWN_FROG.slice(0, 3), { flat: 0.5 });
  for (const s of [-1, 1]) PF.ellipse(p, cx + s * 5.6, y + 3, 3, 2.8, SWN_FROG, { bias: 0.3 });
  PF.ellipse(p, cx, y + 1, 6, 4.8, SWN_FROG, { bias: 0.4 }); PF.ellipse(p, cx, y + 3.4, 4, 2.2, ['#d8d890', '#f4f4c0', '#fffff0'], { rim: false, bias: 0.5 });
  for (const s of [-1, 1]) { PF.ellipse(p, cx + s * 3.6, y - 3.6, 2.2, 2.2, SWN_FROG, { bias: 0.5 }); PF.px(p, cx + s * 3.6, y - 4, '#0c0818'); PF.px(p, cx + s * 3.6 - 1, y - 5, '#ffffff'); }
  PF.line(p, cx - 3, y, cx + 3, y, SWN_FROG[0]);
  for (let i = -3; i <= 3; i++) for (let j = 0; j < [4, 2, 3, 5, 3, 2, 4][i + 3]; j++) PF.px(p, cx + i, y - 5 - j, j ? SWN_Y[3] : SWN_Y[1]);
  return PF.outline(p);
}
function swanBones(a, w) {
  const ux = Math.cos(a), uy = Math.sin(a), at = (l, m, z) => [23 + l * ux - m * uy, 23 + (l * uy + m * ux) * 0.8 - z * 0.75], q = w / 4 * Math.PI * 2, p1 = 0.1 + 0.62 * Math.cos(q), p2 = 0.05 + 0.8 * Math.cos(q - 1);
  return { at, wing: m => { const y1 = 1.4 + 7 * Math.cos(p1), z1 = 7 * Math.sin(p1), y2 = y1 + 8 * Math.cos(p2), z2 = z1 + 8 * Math.sin(p2); return { sh: at(3.6, m * 1.4, 0), wr: at(4.6, m * y1, z1), tip: at(0, m * y2, z2), wb: at(-3, m * y1, z1 - 0.4), bb: at(-4.4, m * 1.4, 0), up: p1 }; } };
}
function mkSwan(f) {
  const p = PF.create(47, 47), a = (f >> 2) / 16 * Math.PI * 2, { at, wing } = swanBones(a, f % 4), L = (q, r, c) => PF.line(p, q[0], q[1], r[0], r[1], c), far = Math.cos(a) >= 0 ? -1 : 1;
  const side = m => {
    const W = wing(m), under = (W.up > 0) === (m === far * -1);
    PF.poly(p, [W.sh, W.wr, W.tip, W.wb, W.bb], under ? SWN_W.slice(0, 3) : SWN_W.slice(1), { bias: 0.42, sideShade: 0.2, vShade: 0.25 });
    L(W.sh, W.wr, '#ffffff'); L(W.wr, W.tip, under ? SWN_W[1] : '#ffffff');
    for (const q of [0.35, 0.7]) L([W.wr[0] + (W.tip[0] - W.wr[0]) * q, W.wr[1] + (W.tip[1] - W.wr[1]) * q], [W.wb[0] + (W.tip[0] - W.wb[0]) * q, W.wb[1] + (W.tip[1] - W.wb[1]) * q], SWN_W[0]);
  };
  const c = (q, r, r0, r1, o) => PF.capsule(p, q[0], q[1], r[0], r[1], r0, r1, SWN_W, o);
  side(far);
  c(at(-7, 0, 0.4), at(-4, 0, 0.4), 0.9, 2, { bias: 0.4 });
  c(at(-3.4, 0, 0), at(3.6, 0, 0), 2.7, 2.4, { bias: 0.45 });
  c(at(4, 0, 0.4), at(13, 0, 1.6), 1.4, 1, { bias: 0.6 });   // the long neck
  c(at(13.4, 0, 2), at(15, 0, 2), 1.6, 1.3, { bias: 0.6 });
  L(at(16.4, 0, 1.8), at(18.6, 0, 1.4), '#ff8a2a'); const k = at(16, 0, 2.6); PF.px(p, Math.round(k[0]), Math.round(k[1]), '#14121c');
  side(-far);
  return PF.outline(p, { color: '#3a4470' });
}
function mkSwanShade(f) {
  const p = PF.create(47, 47), a = (f >> 1) / 16 * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a), k = f % 2 ? 0.7 : 1, C = ['#0a0c1e', '#0a0c1e'], at = (l, m) => [23 + l * ux - m * uy, 23 + (l * uy + m * ux) * 0.72];
  for (const m of [-1, 1]) PF.poly(p, [at(3.6, m), at(4.6, m * 8 * k), at(0, m * 15.5 * k), at(-3, m * 8 * k), at(-4.4, m)], C);
  for (const [x, y, r, q] of [[-6, 4, 1.6, 2.2], [4, 14, 1.3, 1.1]]) { const b = at(x, 0), e = at(y, 0); PF.capsule(p, b[0], b[1], e[0], e[1], r, q, C); }
  return p;
}
// Полудница. `noon`: a tall maid afloat, in white linen with a red woven hem that frays into chaff, long loose hair, a wreath of rye ears and
// cornflowers: 0–3 she sways, the sickle low; 4, 5 she listens, a hand at her ear; 6 the sickle lifted; 7, 8 she whirls round with it; 9 she holds the
// shirt out; 10, 11 in a rage, her hair on end like flames; 12 the sickle up; 13 it comes down; 14 out of breath. `flxsign`: the seven signs of her tale (a
// seed, a shoot, the flower, a sheaf, a spindle, a bolt of linen, a shirt). `flxbush`: the flax, 0 a shoot, 1 a bud, 2, 3 in flower
const NOON_L = ['#a07c52', '#dcc094', '#faefd2', '#ffffff'], NOON_H = ['#94601a', '#d09428', '#f6c444', '#ffe88c'], NOON_F = ['#b83a12', '#f0701c', '#ffb03a', '#fff0a0'];
const NOON_LR = ['#7c3a34', '#c87c5c', '#f6cfa0', '#fff2d8'], NOON_S = ['#b87848', '#e8b07c', '#ffdcae', '#fff2d8'], NOON_B = ['#2448b0', '#4c7cf0', '#a8c8ff'];
function noonSickle(p, x, y, a, r) {   // the grip at x, y, the blade a hook of radius r out along a
  const ux = Math.cos(a), uy = Math.sin(a), cx = x + ux * (r + 3), cy = y + uy * (r + 3);
  PF.capsule(p, x - ux * 2, y - uy * 2, x + ux * 3, y + uy * 3, 1.1, 1, ['#5a3416', '#a8703a', '#e0b070']);
  for (let i = 0; i <= 22; i++) { const t = a + Math.PI + 0.1 + i / 22 * 3.9, w = i < 15 ? 1.9 : 1.9 * (1 - (i - 15) / 8); for (let j = 0; j <= w; j++) PF.px(p, Math.round(cx + Math.cos(t) * (r - j)), Math.round(cy + Math.sin(t) * (r - j)), j === 0 ? '#8a96b4' : j < 1.5 ? '#ffffff' : '#dfe6f8'); }
}
function mkNoon(f) {
  const p = PF.create(64, 70), rage = f >= 10, calm = f < 4, spin = f === 7 || f === 8, k = calm ? f : rage && f < 12 ? (f - 10) * 2 : 1, sway = [0, 1.4, 0, -1.4][k % 4], b = k % 2 ? 1 : 0;
  const L = rage ? NOON_LR : NOON_L, H = rage ? NOON_F : NOON_H, lean = f === 13 ? 4 : f === 12 ? -2 : f === 14 ? 3 : f === 9 ? 1.4 : rage ? 1.6 : 0, cx = 31, hx = cx + lean + (f === 4 || f === 5 ? -1 : 0), hy = 26 + b + (f === 14 ? 4 : f === 13 ? 2 : 0), sy = hy + 7, ink = rage ? '#ffffff' : '#2a4a9a', wy = sy + 9;
  // her hair behind her: loose to the waist, or standing up like fire
  if (rage && f !== 14) for (let i = -4; i <= 4; i++) { const w = (i * 7 + f * 5) % 3; PF.capsule(p, hx + i * 1.3, hy - 1, hx + i * 2.9 - lean * 0.6 + (w - 1), hy - 12 + Math.abs(i) * 1.7 - w * 1.4, 2, 0.7, H, { bias: 0.55 }); }
  else for (const s of [-1, 1]) { const w = s < 0 ? 3 : 1; PF.capsule(p, hx + s * 2.8, hy + 1, cx + s * (6 + w * 0.5) - sway, sy + 7, 2.4, 2.6, H, { bias: 0.4 }); PF.capsule(p, cx + s * (6 + w * 0.5) - sway, sy + 7, cx + s * (6.6 + w) - sway * 2.4, sy + 17, 2.5, 0.9, H, { bias: 0.4 }); }
  if (spin) for (const s of [-1, 1]) PF.capsule(p, hx, hy + 1, hx + s * 13, hy + 5 + (f === 7 ? s : -s) * 2, 2.4, 0.9, H, { bias: 0.45 });
  // the gown: narrow at the waist, falling long, its hem frayed into chaff
  const fl = spin ? 5 : f === 9 ? 1 : 0, hem = 58;
  PF.poly(p, [[cx - 4.4 + lean * 0.8, sy - 1], [cx + 4.4 + lean * 0.8, sy - 1], [cx + 3.6 + lean * 0.4, wy], [cx + 9 + fl - sway, hem], [cx - 9 - fl - sway, hem], [cx - 3.6 + lean * 0.4, wy]], L, { vShade: 0.3, bias: 0.5 });
  for (let i = -9; i <= 9; i++) { const d = (i * i * 5 + f * 3 + 40) % 7, x = cx + i * (1 + fl / 9) - sway * 1.15; for (let j = 0; j < 3 + d; j++) if (j < 3 || (j + i) % 2 === 0) PF.px(p, x - sway * j * 0.12, hem + j, j < 2 ? L[2] : j < 4 ? L[1] : H[2]); }
  for (const q of [-0.55, 0, 0.55]) PF.line(p, cx + q * 5 + lean * 0.3, wy + 4, cx + q * 13 - sway, hem - 5, L[1]);
  for (let x = -8 - fl; x <= 8 + fl; x++) { PF.px(p, cx + x - sway, hem - 3, (x + 40) % 3 ? '#d8402c' : '#ffb09a'); PF.px(p, cx + x - sway, hem - 1, (x + 40) % 4 < 2 ? '#d8402c' : L[2]); }
  PF.line(p, cx - 3.6 + lean * 0.4, wy, cx + 3 + lean * 0.4, wy, '#d8402c'); PF.line(p, cx - 3.6 + lean * 0.4, wy + 1, cx + 3 + lean * 0.4, wy + 1, '#9a1c1c');
  PF.line(p, cx - 2 + lean * 0.4, wy + 2, cx - 3 - sway, wy + 9, '#d8402c');
  // her arms in wide sleeves
  const arm = (s, ex, ey, x, y) => { const x0 = cx + s * 4 + lean * 0.8, y0 = sy + 0.6; PF.capsule(p, x0, y0, ex, ey, 1.9, 2, L, { bias: 0.55 }); PF.capsule(p, ex, ey, x, y, 2, 1.5, L, { bias: 0.55 }); PF.px(p, x, y, '#d8402c'); const l = Math.hypot(x - ex, y - ey) || 1; PF.ellipse(p, x + (x - ex) / l * 1.8, y + (y - ey) / l * 1.8, 1.4, 1.4, NOON_S); };
  if (calm) { arm(-1, cx - 7, sy + 6, cx - 5 - sway * 0.4, sy + 11); arm(1, cx + 7, sy + 6, cx + 9 - sway * 0.4, sy + 11); noonSickle(p, cx + 10 - sway * 0.4, sy + 13, -0.5, 4.4); }
  else if (f === 4 || f === 5) { arm(1, cx + 8, sy + 3, hx + 5.4, hy + 3); arm(-1, cx - 7, sy + 6, cx - 7, sy + 12); noonSickle(p, cx - 8, sy + 14, Math.PI + 0.5, 4.4); }
  else if (f === 6 || f === 12) { arm(-1, cx - 8 + lean, sy + 4, cx - 11 + lean, sy + 1); arm(1, cx + 8 + lean, sy - 4, cx + 9 + lean, sy - 12); noonSickle(p, cx + 10 + lean, sy - 15, -1.2, 5.4); }
  else if (spin) { const q = f === 7 ? 1 : -1; arm(-q, cx - q * 8, sy + 1, cx - q * 13, sy + 2); arm(q, cx + q * 8, sy + 1, cx + q * 14, sy); noonSickle(p, cx + q * 16.4, sy, q > 0 ? -0.2 : Math.PI + 0.2, 5.4); }
  else if (f === 9) { arm(-1, cx - 4, sy + 7, cx + 3, sy + 8); arm(1, cx + 8, sy + 6, cx + 9, sy + 8); PF.poly(p, [[cx + 1, sy + 7], [cx + 15, sy + 7], [cx + 16, sy + 12], [cx + 2, sy + 12]], ['#c4cde8', '#eef2ff', '#ffffff'], { bias: 0.5 }); PF.line(p, cx + 2, sy + 9, cx + 15, sy + 9, '#d8402c'); PF.line(p, cx + 8, sy + 7, cx + 8, sy + 12, '#c4cde8'); }
  else if (f === 13) { arm(-1, cx - 5, sy + 6, cx - 9, sy + 8); arm(1, cx + 11, sy + 4, cx + 16, sy + 9); noonSickle(p, cx + 18, sy + 11, 0.5, 5.4); }
  else if (f === 14) { arm(-1, cx - 6, sy + 7, cx - 5, sy + 13); arm(1, cx + 8, sy + 8, cx + 9, sy + 14); noonSickle(p, cx + 10, sy + 16, 0.9, 4.4); }
  else { arm(-1, cx - 8 + b, sy + 2, cx - 13 + b, sy + 5 - b * 2); arm(1, cx + 9 - b, sy + 3, cx + 13, sy + 7 - b * 2); noonSickle(p, cx + 15, sy + 8 - b * 2, -0.4, 5.4); }
  for (const q of [0, 2, 4]) PF.px(p, cx + lean * 0.7, sy + 1 + q, '#d8402c'); for (const q of [-1, 1]) PF.px(p, cx + lean * 0.7 + q, sy + 2, '#d8402c');
  // her face, tanned and shining; the wreath on it
  PF.capsule(p, hx, hy + 4, hx - lean * 0.2, sy, 1.5, 1.6, NOON_S);
  PF.ellipse(p, hx, hy + 1, 4.2, 4.7, NOON_S, { bias: 0.6 });
  if (!spin || f === 7) {
    const e = f === 9 || f === 4 ? 0 : 1;
    PF.line(p, hx - 4, hy - 1, hx - 3, hy - 3, H[2]); PF.line(p, hx + 3, hy - 3, hx + 4, hy - 1, H[1]); PF.line(p, hx - 3, hy - 3, hx + 3, hy - 3, H[3]);
    for (const s of [-2, 1]) { if (e) { PF.px(p, hx + s, hy, rage ? '#7c1010' : ink); PF.px(p, hx + s, hy + 1, rage ? '#ff3a1a' : ink); PF.px(p, hx + s + 1, hy, rage ? '#ffe08a' : '#ffffff'); } else PF.line(p, hx + s, hy + 1, hx + s + 1, hy + 1, '#7a4a2a'); }
    if (rage) { PF.line(p, hx - 3, hy - 2, hx - 1, hy - 1, '#7c1010'); PF.line(p, hx + 1, hy - 1, hx + 3, hy - 2, '#7c1010'); PF.line(p, hx - 1, hy + 4, hx + 1, hy + 4, '#7c1010'); PF.px(p, hx, hy + 3, '#7c1010'); }
    else { PF.px(p, hx - 3, hy + 2, '#f0907a'); PF.px(p, hx + 2, hy + 2, '#f0907a'); PF.line(p, hx - 1, hy + 4, hx, hy + 4, '#c8404a'); }
  } else PF.ellipse(p, hx, hy + 1, 4.2, 4.6, H, { bias: 0.45 });
  if (!rage || f === 14) for (let i = -4; i <= 4; i++) { const x = hx + i * 1.15, y = hy - 3.4 - (4 - Math.abs(i)) * 0.35; PF.line(p, x, y, x + i * 0.75, y - 4.6 + Math.abs(i) * 0.6, i % 2 ? H[2] : H[3]); PF.px(p, x + i * 0.75, y - 5.4 + Math.abs(i) * 0.6, H[3]); }   // ears of rye, like a sun's rays
  for (const [i, c] of [[-3.6, 1], [-1.2, 2], [1.2, 1], [3.4, 2]]) { const x = hx + i, y = hy - 3 - (i * i < 4 ? 1 : 0); PF.px(p, x, y, NOON_B[c]); PF.px(p, x - 1, y, NOON_B[0]); PF.px(p, x, y - 1, NOON_B[1]); PF.px(p, x + 1, y, NOON_B[1]); }
  return PF.outline(p, { ink: rage ? '#3a0c0c' : '#2c1c10' });
}
function flxShirt(p, x, y) { PF.poly(p, [[x - 4, y - 5], [x + 4, y - 5], [x + 8, y - 1], [x + 5.6, y + 1.4], [x + 4, y], [x + 4, y + 7], [x - 4, y + 7], [x - 4, y], [x - 5.6, y + 1.4], [x - 8, y - 1]], ['#b4bcdc', '#eef2ff', '#ffffff'], { bias: 0.6 }); for (const q of [-4, -2, 0, 2]) PF.px(p, x, y + q, '#d8402c'); PF.line(p, x - 2, y - 5, x + 2, y - 5, '#d8402c'); PF.line(p, x - 4, y + 6, x + 3, y + 6, '#d8402c'); }
function mkFlxSign(f) {
  const p = PF.create(25, 25), c = 12, g = ['#1c5a2a', '#38993a', '#8ee07a'];
  PF.ellipse(p, 12.5, 12.5, 11.4, 11.4, ['#c89a3a', '#ffe08a'], { flat: 0.6 }); PF.ellipse(p, 12.5, 12.5, 10, 10, ['#0e3a6a', '#15508a', '#1c64a4'], { flat: 0.5, rim: false });
  if (f === 0) for (const [x, y] of [[8, 14], [13, 9], [16, 15]]) { PF.ellipse(p, x, y, 2, 3, ['#6a3a14', '#c07a30', '#ffcf8a'], { bias: 0.6 }); }
  else if (f === 1) { PF.line(p, c, 19, c, 11, g[2]); PF.capsule(p, c, 12, c - 5, 7, 1.2, 2.2, g); PF.capsule(p, c, 12, c + 5, 7, 1.2, 2.2, g); PF.line(p, 7, 19, 17, 19, '#a8703a'); }
  else if (f === 2) { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI * 2; PF.ellipse(p, 12.5 + Math.cos(a) * 4.6, 12.5 + Math.sin(a) * 4.6, 3.1, 3.1, ['#4a7cf4', '#8ab4ff', '#dcebff'], { bias: 0.6 }); } PF.ellipse(p, 12.5, 12.5, 2, 2, ['#f2b93a', '#fff6c0'], { rim: false }); }
  else if (f === 3) { for (let i = -3; i <= 3; i++) { PF.line(p, c + i * 0.6, 12, c + i * 1.7, 4, i % 2 ? '#f6c444' : '#ffe88c'); PF.line(p, c + i * 0.6, 12, c + i * 1.5, 20, i % 2 ? '#d09428' : '#f6c444'); } PF.line(p, c - 3, 12, c + 3, 12, '#e84a3a'); PF.line(p, c - 3, 13, c + 3, 13, '#a81c1c'); }
  else if (f === 4) { PF.line(p, 12, 3, 12, 21, '#e0b070'); PF.line(p, 13, 3, 13, 21, '#8a5424'); PF.ellipse(p, 12.5, 11, 4.4, 5.4, ['#c4cde8', '#eef2ff', '#ffffff'], { bias: 0.55 }); for (const y of [8, 11, 14]) PF.line(p, 9, y + 1, 16, y - 1, '#a4b0d8'); PF.ellipse(p, 12.5, 18.4, 3.2, 1.2, ['#8a5424', '#c88a4a']); }
  else if (f === 5) { PF.poly(p, [[6, 8], [16, 6], [19, 9], [9, 11]], ['#c4cde8', '#ffffff'], { bias: 0.6 }); PF.poly(p, [[9, 11], [19, 9], [19, 17], [9, 19]], ['#b4bcdc', '#eef2ff', '#ffffff'], { bias: 0.5 }); PF.ellipse(p, 7.6, 10.5, 2.4, 3, ['#8a96c0', '#ffffff'], { bias: 0.4 }); PF.line(p, 9, 16, 19, 14, '#d8402c'); PF.line(p, 9, 18, 19, 16, '#d8402c'); }
  else flxShirt(p, 12, 11);
  return PF.outline(p, { ink: '#0c1020' });
}
function mkFlxBush(f) {
  const p = PF.create(17, 22), h = [6, 11, 15, 15][f], G = ['#2a6a3a', '#4c9a50', '#8ed07a'];
  for (const [i, k] of [[-2, 0.8], [0, 1], [2, 0.9], [-1, 0.62], [1, 0.7]]) {
    const x0 = 8 + i * 0.7, x1 = 8 + i * 2 + (f === 3 ? 0.8 : 0), y1 = 20 - h * k;
    PF.line(p, x0, 20, x1, y1, G[(i + 4) % 3]); if (f) for (const q of [0.35, 0.65]) PF.px(p, x0 + (x1 - x0) * q + (i % 2 ? 1 : -1), 20 - h * k * q, G[2]);
    if (f === 1) PF.px(p, x1, y1, '#6a94f0'); if (f > 1) { for (const [a, b2] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) PF.px(p, x1 + a, y1 + b2, a + b2 < 0 ? '#a8c8ff' : '#4c7cf0'); PF.px(p, x1, y1, '#fff6c0'); }
  }
  return PF.outline(p, { ink: '#10281c', amount: 0.8 });
}
// Росянка: a giant sundew. Its leaves lie in a rosette on the ground, spoon-shaped, red with sticky hairs, a drop of dew on
// each; its head sits on a long neck (drawn by the renderer, so it can lean and dart), swelling and reddening as it is fed
const SUNDEW_LEAF = ['#1c3a22', '#2e5c32', '#4a8440', '#74ac52'], SUNDEW_PAD = ['#4a1226', '#86223a', '#c03c4c', '#ea7466'], SUNDEW_DRY = ['#241812', '#443020', '#6a4c30', '#8e6e48'];
const SUNDEW_HEAD = [['#46202c', '#7a3a3a', '#b45e4a', '#de9068', '#f6c49a'], ['#4e1428', '#8e2238', '#c83c4a', '#f07064', '#ffb8a0'], ['#560c2e', '#a01440', '#e02c54', '#ff6274', '#ffc0c4']];
function sundewLeaves(p, cx, cy, dry) {
  const leaf = dry ? SUNDEW_DRY : SUNDEW_LEAF, pad = dry ? SUNDEW_DRY : SUNDEW_PAD;
  for (const [dx, dy, r] of [[-9, -4, 3.6], [9, -4, 3.6], [-16, 0, 4.6], [16, 0, 4.6], [-9, 5, 4.4], [9, 5, 4.4]]) {
    PF.capsule(p, cx, cy, cx + dx * 0.8, cy + dy * 0.8, 1.6, 1.1, leaf);
    PF.ellipse(p, cx + dx, cy + dy, r, r * 0.62, pad, { bias: 0.4 });
    for (let i = 0; i < 5; i++) {   // hairs standing up off the spoon, a drop on each
      const x = Math.round(cx + dx + (i - 2) * r * 0.45), y = Math.round(cy + dy - r * 0.5 - (i % 2));
      PF.line(p, x, y, x + (i < 2 ? -1 : i > 2 ? 1 : 0), y - 2, dry ? '#5a4028' : '#ff6a7a');
      if (!dry) PF.px(p, x + (i < 2 ? -1 : i > 2 ? 1 : 0), y - 3, i % 2 ? '#ffffff' : '#ffd6e6');
    }
  }
  PF.ellipse(p, cx, cy, 4, 2.8, leaf);
}
function mkSundewBase(f) {
  const p = PF.create(46, 24);
  sundewLeaves(p, 23, 14, f === 1);
  return PF.outline(p, { color: '#101a18' });
}
// the head: frames 0–2 by how much it has eaten, 3–5 the same with the maw open, 6 in bloom, 7 withered
function sundewHead(p, cx, cy, f) {
  if (f === 6) {
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; PF.ellipse(p, cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 5, 5, ['#a8446e', '#e07aa0', '#ffb4cc', '#ffe2ec'], { bias: 0.5 }); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; PF.ellipse(p, cx + Math.cos(a) * 5, cy + Math.sin(a) * 5, 3.6, 3.6, ['#d06a92', '#ffc4d8', '#ffeef4', '#ffffff'], { bias: 0.5 }); }
    PF.ellipse(p, cx, cy, 3.6, 3.4, ['#a85a14', '#e8a020', '#ffd84a', '#fff6b0']);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5; PF.px(p, cx + Math.cos(a) * 5.4, cy + Math.sin(a) * 5.4, '#ffd84a'); }
    return;
  }
  if (f === 7) {
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; PF.line(p, cx + Math.cos(a) * 5, cy + Math.sin(a) * 4, cx + Math.cos(a) * 7.5, cy + Math.sin(a) * 5 + 2.5, '#5a4028'); }
    PF.ellipse(p, cx, cy, 6, 5, SUNDEW_DRY, { bias: 0.3 });
    PF.line(p, cx - 3, cy + 1, cx + 3, cy + 2, '#1a100a');
    return;
  }
  // a fat bud in a green cup, wide at the lip; sticky hairs curl up and out from the lip like a crown, a bead of dew on each
  const g = f % 3, open = f > 2, r = 6.6 + g * 1.5, ramp = SUNDEW_HEAD[g], lip = cy - r * 0.15;
  const hair = (u, L, c) => {   // u: −1 … 1 along the lip
    const x0 = cx + u * r, y0 = lip - (open ? 1.5 : r * 0.55) * (1 - u * u * 0.6), x1 = x0 + u * L * 0.75, y1 = y0 - L * (1 - Math.abs(u) * 0.45), x2 = x1 + (u < 0 ? -1 : 1) * (1 + Math.abs(u) * 2), y2 = y1 + (Math.abs(u) > 0.5 ? 1 : -1);
    PF.line(p, x0, y0, x1, y1, c); PF.line(p, x1, y1, x2, y2, c);
    PF.px(p, x2, y2, '#ffffff'); PF.px(p, x2, y2 + 1, '#bfe6ff'); if (g) PF.px(p, x2 + (u < 0 ? -1 : 1), y2, '#ffe0ec');
  };
  for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) hair(u, 7.5 + g * 0.6, '#b8304c');   // the far row
  PF.ellipse(p, cx, cy + r * 0.12, r, r * 1.05, ramp, { bias: 0.35 });
  for (let i = -1; i <= 1; i++) PF.line(p, cx + i * r * 0.45, cy - r * 0.2, cx + i * r * 0.22, cy + r * 0.95, ramp[1]);   // seams down its sides
  if (open) {
    PF.ellipse(p, cx, lip, r * 1.02, r * 0.5, [ramp[4], ramp[4], ramp[4]], { rim: false });
    PF.ellipse(p, cx, lip, r * 0.84, r * 0.36, ['#1c0410', '#2c0616', '#4a0a20'], { rim: false });
  } else {
    PF.line(p, cx - r * 0.8, lip, cx, lip + 1.5, '#3a0a1c'); PF.line(p, cx, lip + 1.5, cx + r * 0.8, lip, '#3a0a1c');
  }
  for (const s of [-1, 0, 1]) PF.poly(p, [[cx + s * r * 0.62 - 2.4, cy + r * 1.25], [cx + s * r * 0.95, cy + r * 0.25], [cx + s * r * 0.62 + 2.4, cy + r * 1.25]], SUNDEW_LEAF, { bias: 0.3 });   // the cup's three green leaves
  PF.ellipse(p, cx, cy + r * 1.15, r * 0.7, r * 0.32, SUNDEW_LEAF);
  for (const u of [-1, -0.55, 0.55, 1]) hair(u, 5.5 + g * 0.6, '#ff6a80');   // the near row
}
function mkSundewHead(f) {
  const p = PF.create(36, 36);
  sundewHead(p, 18, 18, f);
  return PF.outline(p, { color: f === 7 ? '#120c08' : '#2a0a18' });
}
function mkSundew() {   // the whole plant, for the codex
  const p = PF.create(44, 46);
  sundewLeaves(p, 22, 37, false);
  PF.capsule(p, 22, 37, 24, 20, 1.8, 1.6, SUNDEW_LEAF);
  sundewHead(p, 23, 17, 4);
  return PF.outline(p, { color: '#141626' });
}

// Долгая тень (the codex card): the low sun half down behind the rim of the rye, its rays fanning up
function mkLowSun(f) {
  const p = PF.create(30, 20), SUN = ['#c2452a', '#ff7a2c', '#ffa63c', '#ffd25e', '#fff0b0'];
  for (const a of [-2.7, -2.15, -1.57, -0.99, -0.44]) {
    const x0 = 15 + Math.cos(a) * 10, y0 = 13 + Math.sin(a) * 10, l = f ? 5 : 4;
    PF.line(p, x0, y0, x0 + Math.cos(a) * l, y0 + Math.sin(a) * l, f ? SUN[3] : SUN[2]);
  }
  PF.ellipse(p, 15, 13, 8, 8, SUN.slice(1), { clip: (x, y) => y <= 13 });
  PF.line(p, 0, 14, 29, 14, '#5a2a30'); PF.line(p, 0, 15, 29, 15, '#3a1a26');
  for (let x = 1; x < 30; x += 2) PF.line(p, x, 19, x + (x % 4 ? 0 : 1), 13 + (x * 7) % 3, x % 3 ? '#c8913a' : '#e0b04a');   // the rye in front
  return PF.outline(p, { color: '#141626' });
}

// ---------- misty marsh ----------

// Тинник: a heap of mud with weed hanging off it and a reed stuck in its top
function mkMudling(f) {
  const p = PF.create(19, 17);
  const sq = [0, 0.09, 0.16, 0.07][f];
  const rx = 6.8 * (1 + sq), ry = 6 * (1 - sq), cx = 9.5, cy = 16 - ry;
  const clip = (x, y) => y <= 15;
  PF.line(p, cx - 2, cy - ry + 1, cx - 3.5 - sq * 6, cy - ry - 5, R.weed[2]);   // the reed
  PF.px(p, Math.round(cx - 3.5 - sq * 6), Math.round(cy - ry - 6), R.mud[3]);
  PF.ellipse(p, cx, cy + 0.5, rx, ry + 0.5, R.mud, { clip, bias: 0.45 });
  PF.ellipse(p, cx - 1.5, cy - ry * 0.45, rx * 0.75, ry * 0.4, R.weed.slice(1), { clip, rim: false, dither: 0.8 });
  for (const [x, l] of [[-4, 4], [-1, 5], [2, 3], [5, 4]]) PF.line(p, cx + x, cy - ry * 0.4, cx + x - 0.5, cy - ry * 0.4 + l, R.weed[1 + (x & 1)]);
  PF.px(p, cx - 3, cy + 3, R.mud[4]); PF.px(p, cx + 4, cy + 2, R.mud[1]);
  const ey = Math.round(cy - 0.5);
  for (const ex of [cx + 0.5, cx + 3.5]) { PF.px(p, ex, ey, '#e8e2a8'); PF.px(p, ex + 1, ey, '#f8f4d0'); PF.px(p, ex + 1, ey + 1, INK); PF.px(p, ex, ey + 1, R.mud[1]); }
  PF.line(p, cx + 2, ey + 3, cx + 4, ey + 3, R.mud[0]);
  return PF.outline(p, { amount: 0.75 });
}

// Гнус: a small cloud of midges, every frame they swap places
function mkGnat(f) {
  const p = PF.create(16, 14);
  const rng = makeRng(31 + f * 7);
  for (let i = 0; i < 10; i++) {
    const x = 2 + Math.floor(rng() * 12), y = 3 + Math.floor(rng() * 9);
    PF.px(p, x, y, '#16160c');
    PF.px(p, x + ((i + f) % 2 ? 1 : -1), y - 1, (i + f) % 3 ? '#d8dcc0' : '#ffffff');   // wings catch the light
  }
  PF.px(p, 7, 7, '#ff6a3a'); PF.px(p, 10, 9, '#ff6a3a');   // a couple of red eyes
  return p;
}

// Огнёвка: a grey ash moth seen from above, a furry body, feathered feelers, ember eyes, the wings beating: 0 raised,
// 1 spread, 2 lowered. Alight: the same moth, its wings aflame (edges burning yellow), the body a glowing coal, flames
// licking up off the wing tips
const MOTH = ['#2a2224', '#5e504c', '#938478', '#c2b6a6', '#e8dece'];
const MOTH_BODY = ['#1a1214', '#3a2e2e', '#62544e', '#8e7e72'];
const MOTH_LIT = ['#5a1408', '#b83a14', '#f07a2a', '#ffc54a', '#fff3b8'];
function mkFiremoth(f, lit) {
  const p = PF.create(19, 16), cx = 9.5, W = lit ? MOTH_LIT : MOTH;
  const up = f === 0 ? -2.4 : f === 2 ? 1.8 : 0, span = f === 1 ? 8.4 : 6.8;
  for (const sx of [-1, 1]) {   // the hind wings, smaller and lower, then the fore wings over them
    PF.poly(p, [[cx + sx * 0.6, 9], [cx + sx * (span - 1.6), 9.8 + up * 0.4], [cx + sx * (span - 2.8), 12.8 + up * 0.2], [cx + sx * 1.2, 12]], W, { vShade: 0.7, sideShade: 0 });
    PF.poly(p, [[cx + sx * 0.6, 7], [cx + sx * span, 4.4 + up], [cx + sx * (span + 0.5), 7.6 + up * 0.6], [cx + sx * (span - 2), 10 + up * 0.3], [cx + sx * 0.8, 9.6]], W, { vShade: 0.55, sideShade: 0 });
    PF.line(p, cx + sx * 2, 7.6 + up * 0.3, cx + sx * (span - 0.8), 6 + up * 0.8, W[1]);   // a dark band across the fore wing
    PF.px(p, cx + sx * (span - 2.4), 7.4 + up * 0.7, lit ? W[4] : W[0]);   // and its eye spot
    PF.px(p, cx + sx * (span - 0.4), 4.8 + up, W[4]);   // the tip catching the light
  }
  PF.capsule(p, cx, 6, cx, 12.4, 1.5, 1.1, lit ? MOTH_LIT.slice(0, 4) : MOTH_BODY);   // the furry body
  for (let y = 7; y < 12; y += 2) PF.px(p, cx, y, lit ? MOTH_LIT[4] : MOTH_BODY[3]);   // its rings
  PF.ellipse(p, cx, 5, 1.5, 1.2, lit ? MOTH_LIT.slice(0, 4) : MOTH_BODY);   // the head
  PF.px(p, cx - 1, 5, '#ff7a24'); PF.px(p, cx + 1, 5, '#ff7a24');   // ember eyes
  for (const sx of [-1, 1]) {   // feathered feelers
    PF.line(p, cx + sx * 0.6, 4, cx + sx * 3, 1.2, W[1]);
    PF.px(p, cx + sx * 2, 1.6, W[2]); PF.px(p, cx + sx * 3.4, 1.8, W[2]);
  }
  if (lit) for (const sx of [-1, 1]) {   // flames licking up off the wing tips and the edges
    const tx = cx + sx * span, ty = 4.4 + up;
    PF.px(p, tx, ty - 1, '#ffc54a'); PF.px(p, tx, ty - 2, '#fff3b8'); PF.px(p, tx - sx, ty - 1, '#f07a2a');
    PF.px(p, cx + sx * (span - 2.8), 12.8 + up * 0.2 + 1, '#f07a2a');
  }
  return PF.outline(p, { color: lit ? '#3a0c04' : '#120c0e' });
}

// Жаба-прыгунья: 0 sits, 1 crouches to leap, 2 in the air, 3 lands
function mkToad(f) {
  const p = PF.create(22, 18);
  const crouch = f === 1, air = f === 2, land = f === 3;
  const cx = 10, cy = air ? 9 : crouch ? 12.5 : 11.5, ry = air ? 4.2 : crouch ? 4 : 5, rx = air ? 7.6 : 7;
  // back leg: folded, stretched out behind in the air
  if (air) { PF.capsule(p, cx - 4, cy + 2, cx - 9, cy + 5, 1.8, 1.1, R.toad.slice(0, 4)); PF.ellipse(p, cx - 9.5, cy + 5.6, 2, 0.9, R.toad.slice(0, 4)); }
  else { PF.ellipse(p, cx - 4.2, cy + 2.6, 3.6, 2.8, R.toad.slice(0, 4)); PF.ellipse(p, cx - 2.5, 16.4, 2.8, 1, R.toad.slice(0, 4)); }
  PF.ellipse(p, cx, cy, rx, ry, R.toad, { bias: 0.5 });
  PF.ellipse(p, cx + 2, cy + ry * 0.45, rx * 0.6, ry * 0.5, R.belly, { rim: false, clip: (x, y) => y > cy });
  for (const [x, y] of [[-3, -2], [0, -3], [-5, 0], [2, -1]]) PF.px(p, cx + x, Math.round(cy + y), R.toad[1]);   // warts
  PF.px(p, cx - 1, Math.round(cy - 3), R.toad[4]);
  // bulging eye and wide mouth
  const ex = cx + 4, ey = Math.round(cy - ry + 0.5);
  PF.ellipse(p, ex, ey, 2, 1.8, R.toad.slice(1));
  PF.px(p, ex, ey, '#f0d040'); PF.px(p, ex + 1, ey, INK); PF.px(p, ex, ey - 1, '#fff6b0');
  PF.line(p, cx + 3, Math.round(cy + 1), cx + rx - 0.5, Math.round(cy + 0.5), R.toad[0]);
  // front leg: tucked, reaching forward in the air
  if (air) PF.capsule(p, cx + 4, cy + 2, cx + 8.5, cy + 4.5, 1.1, 0.8, R.toad);
  else { PF.capsule(p, cx + 4, cy + 2, cx + 5 + (land ? 1 : 0), 16, 1.1, 0.9, R.toad); PF.ellipse(p, cx + 6 + (land ? 1 : 0), 16.4, 1.8, 0.8, R.toad); }
  return PF.outline(p, { ink: '#0c1408' });
}

// Болотный удильщик: a squat mire fish on stubby legs, a huge underslung maw full of needle teeth, weed on its back,
// a whip of a stalk arching over its head (the glowing lure on its tip is drawn by the renderer)
const ANGLER = ['#0c1a18', '#1a322e', '#2c5046', '#467260', '#709a80'];
function mkAngler(f) {
  const p = PF.create(28, 24);
  const ph = f / 4 * Math.PI * 2, b = f % 2 ? 1 : 0, tw = Math.sin(ph) * 1.4, gape = f === 1 || f === 2 ? 1 : 0;
  const dark = ANGLER.slice(0, 4);
  // tail fin, flicking
  PF.poly(p, [[6, 12 + b], [1, 7 + b + tw], [2.5, 13 + b], [1, 18 + b - tw], [6, 15 + b]], dark, { vShade: 0.4 });
  // back leg and front fin-leg
  PF.capsule(p, 9, 18 + b, 8 - tw * 0.5, 22, 1.6, 1.3, dark);
  PF.ellipse(p, 8.5 - tw * 0.5, 22.6, 2.2, 0.9, dark);
  // the body, fat and low, with a pale belly
  PF.ellipse(p, 13, 14 + b, 8.4, 6.4, ANGLER, { bias: 0.34, rimColor: ANGLER[1] });
  PF.ellipse(p, 15, 17.6 + b, 6.2, 2.4, R.belly.slice(0, 3), { rim: false, dither: 0.6, bias: 0.3 });
  for (const [x, y] of [[9, 11], [12, 9], [15, 10], [8, 14], [11, 13]]) PF.px(p, x, y + b, ANGLER[1]);   // dark spots
  PF.px(p, 13, 10 + b, ANGLER[4]); PF.px(p, 10, 12 + b, ANGLER[4]);
  // weed trailing over the back
  PF.line(p, 7, 9 + b, 10, 8 + b, R.weed[2]); PF.line(p, 10, 8 + b, 13, 8.6 + b, R.weed[3]); PF.line(p, 7, 9 + b, 6, 12 + b, R.weed[1]);
  // the head and the great underslung maw
  PF.ellipse(p, 20, 12 + b, 5.6, 5, ANGLER, { bias: 0.38, rimColor: ANGLER[1] });
  PF.poly(p, [[16, 14 + b], [26.5, 12.5 + b - gape], [26.5, 14 + b], [17, 16 + b]], ['#1a0c10', '#2e1216'], { rim: false });   // the gullet
  PF.poly(p, [[16, 16 + b], [26.5, 14 + b + gape], [26, 18 + b + gape], [17.5, 19 + b]], ANGLER.slice(1), { vShade: 0.5 });   // the jutting jaw
  for (let x = 18; x <= 26; x += 2) { PF.px(p, x, Math.round(13.6 + b - gape * (x - 16) / 10), R.bone[4]); PF.px(p, x + 1, Math.round(14.8 + b + gape * (x - 16) / 10), R.bone[3]); }   // needle teeth
  // a small mean eye high on the head
  PF.px(p, 20, 9 + b, '#f0d040'); PF.px(p, 21, 9 + b, INK); PF.px(p, 20, 8 + b, '#fff6b0');
  // front fin-leg
  PF.capsule(p, 17, 18 + b, 19 + tw * 0.5, 22, 1.5, 1.2, ANGLER);
  PF.ellipse(p, 20 + tw * 0.5, 22.6, 2.2, 0.9, ANGLER);
  // the stalk, swaying a little
  const sx = 22.5 + tw * 0.4;
  PF.line(p, 18, 7.5 + b, 18.6, 3.5 + b, ANGLER[2]); PF.line(p, 18.6, 3.5 + b, 20.5, 1.6 + b, ANGLER[3]); PF.line(p, 20.5, 1.6 + b, sx, 2 + b, ANGLER[3]);
  PF.px(p, Math.round(sx), 3 + b, ANGLER[2]);
  return PF.outline(p, { ink: '#0a120c' });
}

// Корнехват: an old stump walking on its roots, moss on its crown and two amber knot-eyes; `cast` — it stands with
// its twig arms and roots driven deep into the soil
// Колючий ёж: a low dome of quills (dark roots, pale tips) over a tan face with a pointed snout, four short legs;
// curled (`hedgehogCurl`), a round ball bristling all over, the quills standing longer on the second frame
const QUILL = ['#22160f', '#3e2b1d', '#5e4530', '#8a6c4c', '#cdb894'], URCHIN = ['#5a3c26', '#9a714a', '#cfa57a', '#ecd2b0'];
function quillTufts(p, cx, cy, rx, ry, from, to, len, step) {
  for (let a = from; a <= to + 1e-6; a += step) {
    const c = Math.cos(a), sn = Math.sin(a), x0 = cx + c * rx * 0.75, y0 = cy + sn * ry * 0.75, x1 = cx + c * (rx + len), y1 = cy + sn * (ry + len);
    PF.line(p, x0, y0, x1, y1, QUILL[1]); PF.px(p, Math.round(x1), Math.round(y1), QUILL[4]);
  }
}
function mkHedgehog(f) {
  const p = PF.create(24, 16);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.2, b = f % 2 ? 0.5 : 0;
  PF.capsule(p, 7, 11, 7 + sw, 14.5, 1, 0.9, URCHIN.slice(0, 3));    // far legs
  PF.capsule(p, 14, 11, 14 - sw, 14.5, 1, 0.9, URCHIN.slice(0, 3));
  PF.ellipse(p, 11.5, 11.5 + b, 6, 2.6, URCHIN.slice(1), { rim: false });   // belly
  PF.ellipse(p, 10, 8.5 + b, 8.2, 5.4, QUILL.slice(0, 4), { bias: 0.25 });   // the dome of quills
  quillTufts(p, 10, 8.5 + b, 7.4, 4.8, Math.PI * 0.95, Math.PI * 2.05, 1.6, 0.34);
  for (const [x, y] of [[6, 6], [9, 5], [12, 6], [8, 8], [11, 8], [14, 8]]) PF.px(p, x, Math.round(y + b), QUILL[4]);
  PF.poly(p, [[15, 7.5 + b], [22.5, 10.8 + b], [15.5, 13 + b]], URCHIN, { flat: 0.55, rim: false });   // face and snout
  PF.ellipse(p, 16.5, 10 + b, 2.4, 2.6, URCHIN, { bias: 0.3, rim: false });
  PF.px(p, 22, 10 + Math.round(b), '#120a08'); PF.px(p, 23, 11 + Math.round(b), '#120a08');   // nose
  PF.px(p, 18, 9 + Math.round(b), '#120a08'); PF.px(p, 17, 8 + Math.round(b), URCHIN[3]);     // eye, brow
  PF.px(p, 16, 7 + Math.round(b), URCHIN[0]);   // ear
  PF.capsule(p, 9, 12, 8.5 - sw, 15, 1.1, 1, URCHIN.slice(0, 3));   // near legs
  PF.capsule(p, 15.5, 12, 16 + sw, 15, 1.1, 1, URCHIN.slice(0, 3));
  return PF.outline(p);
}
function mkHedgehogCurl(f) {
  const p = PF.create(20, 18), len = f ? 2.8 : 1.6;
  PF.ellipse(p, 10, 10, 6.4, 5.8, QUILL.slice(0, 4), { bias: 0.3 });
  quillTufts(p, 10, 10, 5.6, 5, 0, Math.PI * 2 - 0.3, len, Math.PI / 8);
  for (const [x, y] of [[7, 7], [10, 6], [13, 8], [8, 11], [12, 12], [10, 9]]) PF.px(p, x, y, QUILL[4]);
  PF.px(p, 14, 12, '#120a08');   // the tip of a nose tucked in
  return PF.outline(p);
}

// Белка-шишкомёт: a red squirrel with an ear-tufted head, a cream belly, a mean red glint in her eye and a bushy tail
// bigger than herself. Frames 0-3 bound along (up on the odd ones, the tail swaying); `aim` (squirrelAim) sits up on
// her haunches, tail raised behind, both forepaws over her head holding a pine cone. A cone alone (cone, 4 turns)
const SQUIR = ['#2e140a', '#5e2a12', '#94461c', '#c86a2a', '#eb9c4e'], SQBELLY = ['#a07850', '#d8b888', '#f4e2bc'];
const CONE = ['#26140a', '#4e2c14', '#7c4e24', '#a8783e', '#cfa262'];
// Гоблин-подрывник: a goblin in a leather cap with brass goggles pushed up on it, a jerkin crossed by a bandolier of
// black charges, a satchel on his back. Frames 0-3 walk (one charge in his fist at the hip); `carry` (sapperCarry) runs
// hugging a big charge to his chest, its fuse lit (frame by frame the spark flickers); `plant` (sapperPlant) crouches
// and sets it on the ground. All on one canvas so the feet stay put
const SAPBOMB = ['#120c18', '#2a2230', '#4a4258', '#8a82a0'];
function sapperBomb(p, x, y, r, f) {
  PF.ellipse(p, x, y, r, r, SAPBOMB, { bias: 0.35 });
  PF.px(p, Math.round(x - r * 0.4), Math.round(y - r * 0.45), SAPBOMB[3]);   // its shine
  PF.line(p, x + r * 0.3, y - r, x + r * 0.7, y - r - 2, '#8a6a4a');   // the fuse
  PF.px(p, Math.round(x + r * 0.7 + (f % 2)), Math.round(y - r - 2.5 - (f % 2)), f % 2 ? '#ffffff' : '#ffd36a');   // its spark
}
function mkSapper(f, pose) {
  const p = PF.create(22, 24);
  const run = pose === 'carry', low = pose === 'plant';
  const ph = f / 4 * Math.PI * 2, sw = low ? 0 : Math.sin(ph) * (run ? 2.2 : 1.5), b = (low ? 3 : 0) + (f % 2 && !low ? 1 : 0);
  // feet and short legs (bent under him when he crouches)
  PF.ellipse(p, 8 - sw, 22.3, 1.9, 1.1, R.leather);
  PF.ellipse(p, 12.8 + sw, 22.3, 2, 1.1, R.leather);
  if (low) { PF.capsule(p, 8.5, 19, 7, 21.5, 1.4, 1.2, R.leather); PF.capsule(p, 12, 19, 13.5, 21.5, 1.4, 1.2, R.leather); }
  else { PF.capsule(p, 9, 18, 8 - sw, 21.5, 1.3, 1.1, R.leather); PF.capsule(p, 12, 18, 12.8 + sw, 21.5, 1.3, 1.1, R.leather); }
  // the satchel on his back and the back arm
  PF.ellipse(p, 5.6, 15.5 + b, 2.3, 2.7, R.rag);
  PF.line(p, 5, 13.5 + b, 6.5, 13 + b, R.leather[3]);
  if (!run && !low) { PF.capsule(p, 7, 13 + b, 5, 17 + b, 1.2, 1, R.goblin.slice(0, 4)); PF.ellipse(p, 4.8, 17.6 + b, 1.1, 1.1, R.goblin.slice(0, 4)); }
  // the jerkin with a bandolier of small black charges
  PF.poly(p, [[6.6, 12 + b], [14.2, 12 + b], [15, 19.2], [6, 19.2]], R.leather, { vShade: -0.4 });
  PF.line(p, 7, 12.5 + b, 14, 18.5, R.leather[0]);
  for (const [x, y] of [[8.5, 14 + b], [10.6, 15.6 + b * 0.6], [12.6, 17.2 + b * 0.3]]) { PF.px(p, Math.round(x), Math.round(y), SAPBOMB[1]); PF.px(p, Math.round(x), Math.round(y) - 1, SAPBOMB[3]); }
  PF.line(p, 6.5, 18.6, 14.8, 18.6, R.leather[0]); PF.px(p, 10, 18.6, R.gold[2]);   // belt and buckle
  // head: big ears, long nose, yellow eyes; a leather cap with brass goggles pushed up on it
  PF.poly(p, [[8, 6.5 + b], [1.5, 4.5 + b], [3, 6 + b], [8.5, 9.5 + b]], R.goblin);
  PF.ellipse(p, 11, 8 + b, 4.3, 3.9, R.goblin);
  PF.ellipse(p, 15.4, 9 + b, 1.8, 1.2, R.goblin);
  PF.px(p, 13, 8 + b, '#fff2a0'); PF.px(p, 14, 8 + b, R.gold[2]);
  PF.line(p, 12, 10.9 + b, 14.5, 10.9 + b, R.goblin[0]); PF.px(p, 13, 11.6 + b, R.bone[4]);
  PF.poly(p, [[6.8, 6.4 + b], [8, 3.6 + b], [11, 2.6 + b], [14, 3.4 + b], [15.2, 5.6 + b], [7, 6.8 + b]], R.leather, { bias: 0.4 });   // the cap
  for (const x of [10.6, 13.4]) { PF.ellipse(p, x, 5 + b, 1.3, 1.2, R.gold.slice(0, 3), { rim: false }); PF.px(p, Math.round(x), Math.round(5 + b), '#9ad0ff'); }   // goggles
  PF.line(p, 9.3, 5 + b, 7.4, 5.6 + b, R.leather[0]);   // their strap
  // the charge he carries
  if (run) {   // hugged to his chest, both arms round it, the fuse lit
    PF.capsule(p, 8, 13 + b, 13, 15.4 + b, 1.2, 1, R.goblin.slice(0, 4));
    sapperBomb(p, 16, 14.2 + b, 3.3, f);
    PF.ellipse(p, 13.2, 15.2 + b, 1.2, 1.2, R.goblin.slice(0, 4)); PF.ellipse(p, 18.6, 15.6 + b, 1.2, 1.2, R.goblin);   // his hands on its sides
  } else if (low) {   // set down before him, his hands still on it
    sapperBomb(p, 16.4, 20.4, 2.6, f);
    PF.capsule(p, 12.5, 13 + b, 15.6, 18.2, 1.2, 1, R.goblin);
  } else {   // one in his fist at the hip
    PF.capsule(p, 12.5, 13 + b, 15.4, 16.2 + b, 1.3, 1, R.goblin);
    PF.ellipse(p, 16.6, 17 + b, 1.7, 1.7, SAPBOMB, { bias: 0.35 }); PF.px(p, 16, 16 + b, SAPBOMB[3]);
    PF.ellipse(p, 15.6, 16.4 + b, 1.2, 1.1, R.goblin);
  }
  return PF.outline(p);
}
// the cone drawn upright (tip up) by hand, scales in light and dark rows; turned by `a` with nearest-pixel sampling
const CONE_MAP = ['...2...', '..343..', '.31413.', '.34343.', '3141413', '3434343', '.41414.', '.23432.', '..222..'];
function coneAt(p, cx, cy, a) {
  const c = Math.cos(a), sn = Math.sin(a);
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
    const u = x * c + y * sn, v = -x * sn + y * c, i = Math.round(u + 3), j = Math.round(v + 4);   // back into the upright map
    const ch = j >= 0 && j < 9 && i >= 0 && i < 7 ? CONE_MAP[j][i] : '.';
    if (ch !== '.') PF.px(p, Math.round(cx + x), Math.round(cy + y), CONE[+ch]);
  }
}
function mkCone(f) {
  const p = PF.create(9, 9);
  coneAt(p, 4.5, 4.5, f * Math.PI / 4);
  return PF.outline(p, { ink: '#140a04' });
}
function mkSquirrel(f, aim) {
  const p = PF.create(20, 20), R0 = SQUIR;
  if (aim) {
    // the tail: a plume rising behind her back and curling over at the top
    PF.capsule(p, 8.5, 17, 4.5, 9, 2, 3, R0.slice(1, 5));
    PF.ellipse(p, 4.6, 6.5, 3.2, 3.6, R0.slice(1, 5), { bias: 0.35 });
    PF.ellipse(p, 7, 3.8, 2.4, 1.8, R0.slice(2, 5), { rim: false });
    for (const [x, y] of [[3, 5], [5, 8], [3, 10], [6, 13]]) PF.px(p, x, y, R0[4]);   // the fur of it, light tips
    PF.ellipse(p, 11.5, 16.2, 3.6, 2.6, R0.slice(0, 4), { bias: 0.4 });   // haunch, the hind foot out in front
    PF.capsule(p, 12, 18.3, 15, 18.6, 1, 0.9, R0.slice(0, 3));
    PF.ellipse(p, 12.4, 12, 3.2, 4.4, R0.slice(1, 5), { bias: 0.4 });   // sitting up
    PF.ellipse(p, 13.6, 12.8, 1.7, 3.2, SQBELLY, { bias: 0.5, rim: false });
    PF.ellipse(p, 13.6, 7.4, 3, 2.7, R0.slice(1, 5), { bias: 0.45 });   // head
    PF.ellipse(p, 16.2, 8.2, 1.5, 1.2, R0.slice(2, 5), { rim: false });
    PF.poly(p, [[12, 5.4], [12.6, 2.6], [14, 5]], R0.slice(1, 4), { rim: false });   // the tufted ear
    PF.px(p, 12, 2, R0[0]); PF.px(p, 13, 1, R0[0]);
    PF.px(p, 17, 8, '#160a06'); PF.px(p, 15, 7, '#160a06'); PF.px(p, 15, 6, '#ff5a3a');   // nose; a mean eye
    PF.px(p, 16, 9, '#f4f0e0');   // a front tooth
    PF.capsule(p, 14, 10, 16, 4.6, 0.9, 0.8, R0.slice(1, 4));   // both forepaws up
    const q = lowered(p);
    coneAt(q, 16.6, 3.8, 0.5);
    return PF.outline(q, { ink: '#140804' });
  }
  const ph = f / 4 * Math.PI * 2, b = f % 2 ? -1.5 : 0, sw = Math.sin(ph) * 1.4, tw = Math.sin(ph + 1) * 0.9;
  // the tail: an S-shaped plume up behind her, swaying as she bounds
  PF.capsule(p, 7, 13.5 + b, 3.5 + tw * 0.5, 8 + b, 2, 3, R0.slice(1, 5));
  PF.ellipse(p, 4 + tw, 5.6 + b, 3.2, 3.4, R0.slice(1, 5), { bias: 0.35 });
  PF.ellipse(p, 6.4 + tw, 3.4 + b, 2.2, 1.6, R0.slice(2, 5), { rim: false });
  for (const [x, y] of [[3, 5], [5, 7], [3, 9]]) PF.px(p, Math.round(x + tw), Math.round(y + b), R0[4]);
  PF.ellipse(p, 8.6, 15.4 + b, 3.2, 2.6, R0.slice(0, 4), { bias: 0.4 });   // the hind haunch, foot reaching
  PF.capsule(p, 9, 17 + b, 11 - sw, 18.6, 1, 0.9, R0.slice(0, 3));
  PF.ellipse(p, 11.6, 13.4 + b, 5, 3.4, R0.slice(1, 5), { bias: 0.42 });   // body
  PF.ellipse(p, 12.8, 15.2 + b, 3, 1.3, SQBELLY, { rim: false });
  PF.ellipse(p, 15.8, 10.4 + b, 3, 2.7, R0.slice(1, 5), { bias: 0.45 });   // head
  PF.ellipse(p, 18.2, 11.4 + b, 1.4, 1.1, R0.slice(2, 5), { rim: false });
  PF.poly(p, [[14.2, 8.4 + b], [14.8, 5.6 + b], [16.2, 8 + b]], R0.slice(1, 4), { rim: false });   // the tufted ear
  PF.px(p, 14, Math.round(5 + b), R0[0]); PF.px(p, 15, Math.round(4 + b), R0[0]);
  PF.px(p, 19, Math.round(11 + b), '#160a06'); PF.px(p, 17, Math.round(10 + b), '#160a06'); PF.px(p, 17, Math.round(9 + b), '#ff5a3a');
  PF.px(p, 18, Math.round(12.6 + b), '#f4f0e0');
  PF.capsule(p, 15.4, 13.4 + b, 16.6 + sw, 18.4, 0.9, 0.8, R0.slice(0, 3));   // forepaw
  return PF.outline(lowered(p), { ink: '#140804' });
}
// two rows of headroom on top (both poses alike, so her feet stay put), for the cone held up over her head
function lowered(p0) {
  const p = PF.create(p0.w, p0.h + 2);
  for (let i = 0; i < p0.px.length; i++) if (p0.px[i]) p.px[i + 2 * p0.w] = p0.px[i];
  return p;
}

function mkRootling(f, cast) {
  const p = PF.create(24, 26);
  const ph = f / 4 * Math.PI * 2, b = cast ? 1 : f % 2 ? 1 : 0, sw = cast ? 0 : Math.sin(ph) * 1.6;
  const back = R.bark.slice(0, 4);
  // roots it walks on: three a side, the near and far ones lifting in turn
  for (let i = 0; i < 3; i++) {
    const lift = cast ? 0 : Math.max(0, Math.sin(ph + i * 2.1)) * 1.6, spread = cast ? 1.5 : 1;
    for (const sg of [-1, 1]) {
      const x0 = 12 + sg * (2 + i * 1.6), x1 = 12 + sg * (4 + i * 3) * spread, y1 = 24 - (sg > 0 ? lift : Math.max(0, Math.sin(ph + i * 2.1 + Math.PI)) * 1.6 * (cast ? 0 : 1));
      PF.line(p, x0, 19 + b, (x0 + x1) / 2, 21.5 + b * 0.5, i === 1 ? R.bark[2] : R.bark[1]);
      PF.line(p, (x0 + x1) / 2, 21.5 + b * 0.5, x1, y1, i === 1 ? R.bark[1] : R.bark[0]);
    }
  }
  if (cast) for (const [x, y] of [[3, 24], [6, 25], [18, 25], [21, 24], [12, 25]]) PF.px(p, x, y, '#5a4630');   // soil thrown up
  // far twig arm
  if (cast) { PF.line(p, 7, 12 + b, 4, 17, back[2]); PF.line(p, 4, 17, 3, 23, back[1]); }
  else { PF.line(p, 7, 12 + b, 3, 10 + b - sw * 0.6, back[2]); PF.line(p, 3, 10 + b - sw * 0.6, 1.5, 7.5 + b - sw, back[1]); PF.px(p, 2, 11 + b, R.leaf[2]); }
  // the trunk: a stout stump, bark ridges running down it
  PF.box(p, 6, 7 + b, 12, 13, R.bark, { r: 3 });
  for (const x of [8, 11, 14]) PF.line(p, x, 9 + b, x + (x % 2 ? 0.5 : -0.5), 18 + b, R.bark[1]);
  PF.line(p, 16, 9 + b, 16, 17 + b, R.bark[3]);
  // the cut crown with its rings, a cap of moss and a sprig
  PF.ellipse(p, 12, 7.5 + b, 6, 2.4, ['#9a6a3e', '#c9925a', '#e2b07a'], { flat: 0.5 });
  PF.ellipse(p, 12, 7.5 + b, 3.4, 1.2, ['#a8703e', '#a8703e'], { flat: 0.5, rim: false });
  PF.ellipse(p, 9, 6.6 + b, 3.4, 1.6, R.moss, { rim: false, dither: 0.5 });
  PF.line(p, 15, 6 + b, 16.5, 2 + b, R.wood[2]); PF.ellipse(p, 17.5, 2 + b, 1.8, 1.1, R.leaf, { rim: false }); PF.ellipse(p, 15.5, 3 + b, 1.4, 0.9, R.leaf.slice(1), { rim: false });
  // the face: two hollow knots with amber light in them, a split for a mouth
  const eye = cast && f % 2 ? '#fff0a0' : '#ffc040';
  for (const x of [10, 14]) { PF.ellipse(p, x, 11.5 + b, 1.6, 1.4, ['#140a06', '#24120a'], { rim: false }); PF.px(p, x, 11 + b, eye); PF.px(p, x + (x < 12 ? 0 : 0), 12 + b, cast ? '#ffc040' : '#b8701c'); }
  PF.line(p, 10, 15 + b, 14, 15.5 + b, '#1a0c06'); PF.px(p, 11, 16 + b, '#1a0c06'); PF.px(p, 13, 16 + b, R.bark[0]);
  // near twig arm
  if (cast) { PF.line(p, 17, 12 + b, 20, 17, R.bark[3]); PF.line(p, 20, 17, 21, 23, R.bark[2]); }
  else { PF.line(p, 17, 12 + b, 21, 10 + b + sw * 0.6, R.bark[3]); PF.line(p, 21, 10 + b + sw * 0.6, 22.5, 7 + b + sw, R.bark[2]); PF.px(p, 22, 6 + b + sw, R.leaf[3]); }
  return PF.outline(p, { color: '#1a1008' });
}

// Утопленник: a bloated, hunched corpse in rags and weed, arms reaching forward
function mkDrowned(f) {
  const p = PF.create(22, 28);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.8, b = f % 2 ? 1 : 0;
  // back arm, limp
  PF.capsule(p, 9, 11 + b, 13 + sw * 0.3, 16 + b, 1.4, 1.2, R.drown.slice(0, 4));
  // legs, shuffling
  for (const [hx, sg, tone] of [[8.5, -1, R.drown.slice(0, 4)], [11, 1, R.drown]]) {
    PF.capsule(p, hx, 19 + b, hx + sg * sw, 25, 1.5, 1.3, tone);
    PF.ellipse(p, hx + sg * sw + 1, 26, 2, 1, tone);
  }
  // body: swollen, wrapped in a torn tunic
  PF.ellipse(p, 10, 15 + b, 5.2, 6, R.drown, { bias: 0.4 });
  PF.poly(p, [[5, 12 + b], [14.5, 11 + b], [15, 19 + b], [13, 21.5 + b], [11, 20 + b], [9, 22 + b], [6, 20 + b]], ['#1a1c22', '#2c3038', '#424854', '#5c6270'], { vShade: 0.8 });
  PF.line(p, 6, 16 + b, 14, 15 + b, '#1a1c22');
  // head bent forward, hair like weed
  PF.ellipse(p, 13, 7.5 + b, 4, 4, R.drown, { bias: 0.45 });
  PF.poly(p, [[8.5, 6 + b], [11, 2.5 + b], [15.5, 3.5 + b], [16, 6 + b], [13, 5 + b], [11, 8 + b], [9.5, 12 + b]], R.weed, { vShade: 0.5 });
  PF.line(p, 9.5, 8 + b, 8, 13 + b, R.weed[1]); PF.line(p, 11, 8 + b, 10.5, 12 + b, R.weed[2]);
  PF.px(p, 14, 7 + b, '#e8ffe0'); PF.px(p, 15.5, 7 + b, '#e8ffe0'); PF.px(p, 14, 8 + b, R.drown[1]);   // pale empty eyes
  PF.line(p, 14, 10 + b, 16, 10 + b, R.drown[0]);
  // front arm stretched out, fingers dripping
  PF.capsule(p, 12, 12 + b, 18 + sw * 0.4, 14 + b, 1.4, 1.1, R.drown);
  PF.px(p, 19 + sw * 0.4, 14 + b, R.drown[3]); PF.px(p, 19 + sw * 0.4, 15 + b, R.drown[2]);
  PF.px(p, 18, 16 + b + (f % 3), '#9fd8e8');   // a drip
  return PF.outline(p, { ink: '#08140f' });
}

// Кикимора: a hunched marsh hag under a mane of weed that trails to the ground, a ragged peat-brown shawl, grey-green
// skin, a long hooked nose, small glowing marsh-light eyes, a lily pad on her head, long thin arms with claws.
// Frames 0-3 shuffle along; `heave` (kikimoraHeave) has both arms up over her head, ready to fling a clump of mire
function mkKikimora(f, heave) {
  const p = PF.create(24, 30), SK = ['#1c2a22', '#34483a', '#567060', '#7e9a84', '#b0c8b0'];
  const ph = f / 4 * Math.PI * 2, sw = heave ? 0 : Math.sin(ph) * 1.6, b = heave ? 0 : (f % 2 ? 1 : 0), up = heave ? -1 : 0;
  // weed hair falling from her crown down her back to the ground, in dark wet strands
  PF.poly(p, [[9, 5 + b + up], [13, 4 + b + up], [11, 13 + b], [8.5, 21 + b], [7, 28], [3.5, 28], [4.5, 20 + b], [6, 11 + b]], R.weed.slice(0, 3), { vShade: 0.6 });
  for (const [x0, x1, c] of [[6, 4.5, 2], [8, 6.5, 3], [10, 8, 2], [7, 5, 1]]) PF.line(p, x0, 9 + b, x1, 27, R.weed[c]);
  // back arm
  if (heave) PF.capsule(p, 11, 12, 10.5, 3, 1.2, 1, SK.slice(0, 4));
  else PF.capsule(p, 11, 13 + b, 10 - sw * 0.4, 19 + b, 1.2, 1, SK.slice(0, 4));
  // feet: webbed, peeking under the hem
  PF.ellipse(p, 11.5 + sw, 27.6, 2, 1, SK.slice(0, 3)); PF.ellipse(p, 15.5 - sw, 27.6, 2.2, 1, SK);
  // ragged peat-brown skirt with a torn hem, a muddy shawl over the hunched back
  PF.poly(p, [[9, 12 + b], [16, 11 + b], [17.5, 18 + b], [18, 25], [16.5, 27], [15, 25.5], [13.5, 27.5], [12, 25.5], [10.5, 27.5], [9.5, 25], [8.5, 18 + b]], R.peat.slice(0, 4), { vShade: 0.7 });
  PF.poly(p, [[8.5, 11 + b], [16.5, 10 + b], [17.5, 14.5 + b], [13, 16.5 + b], [8.5, 15.5 + b]], R.mud.slice(0, 4), { vShade: 0.5 });
  for (const [x, y] of [[11, 19], [14, 21], [16, 23], [12, 23]]) PF.px(p, x, y + b, R.weed[3]);   // duckweed stuck to it
  // head thrust forward: a long hooked nose, a toothy grin, a marsh-light eye
  PF.ellipse(p, 14.5, 8 + b + up, 4, 3.8, SK, { bias: 0.45 });
  PF.poly(p, [[17, 6.5 + b + up], [21.5, 10 + b + up], [20.5, 11 + b + up], [17.5, 10 + b + up]], SK.slice(1, 4), { rim: false });
  PF.line(p, 18, 10.5 + b + up, 20.5, 11.2 + b + up, SK[0]);
  PF.line(p, 15, 11 + b + up, 17.5, 11 + b + up, '#120a0a'); PF.px(p, 16, 11 + b + up, '#e8e0b0'); PF.px(p, 17, 11.6 + b + up, SK[1]);
  PF.px(p, 16, 6.5 + b + up, '#3a2a10'); PF.px(p, 17, 6.5 + b + up, '#3a2a10'); PF.px(p, 16, 7.3 + b + up, '#ffe860'); PF.px(p, 17, 7.3 + b + up, '#fff8c0');
  // hair over her brow, a lily pad with a pink bud on top
  PF.poly(p, [[10.5, 5 + b + up], [14.5, 3.6 + b + up], [17, 5 + b + up], [13.5, 6.2 + b + up], [11.5, 9 + b + up]], R.weed.slice(1, 4), { rim: false });
  PF.ellipse(p, 13.5, 3.4 + b + up, 3.6, 1.1, R.toad.slice(1), { rim: false }); PF.px(p, 14.5, 2.8 + b + up, R.toad[0]);
  PF.px(p, 12, 2 + b + up, '#f6b8e0'); PF.px(p, 12, 1 + b + up, '#ffd8f0');
  // front arm: hanging forward with long pale claws, or both raised over her head
  if (heave) {
    PF.capsule(p, 17, 12, 18.5, 3, 1.3, 1.1, SK);
    for (const x of [16.5, 18.5, 20.5]) PF.px(p, x, 1.5, '#d8e8c8');
  } else {
    PF.capsule(p, 16, 12.5 + b, 19 + sw * 0.5, 17 + b, 1.3, 1.1, SK);
    for (const [dx, dy] of [[1, 1], [2, 0], [0, 2]]) PF.px(p, 19.5 + sw * 0.5 + dx, 17.5 + b + dy, '#d8e8c8');
  }
  return PF.outline(p, { ink: '#0a120a' });
}

// Бобр-запрудник: an old beaver, hunched and heavy, dark-brown fur with grey frost on the nape, a pale belly, orange
// front teeth, big webbed hind feet and a flat scaly tail. Frames 0-3 waddle along with the tail dragging; `slap`
// (beaverSlap) rears up on the hind feet with the tail flung up high behind, about to come down on the water
const BEAVER = ['#24140c', '#422616', '#663c22', '#8c5a34', '#b0804e'], BTAIL = ['#1a1618', '#302a2e', '#4a4246', '#665c60'];
function mkBeaver(f, slap) {
  const p = PF.create(26, 24);
  const ph = f / 4 * Math.PI * 2, sw = slap ? 0 : Math.sin(ph) * 1.3, b = slap ? -1 : (f % 2 ? 1 : 0);
  // the flat tail: dragged on the ground behind, or flung up over the back
  if (slap) {
    PF.capsule(p, 8, 15, 6, 9, 1.6, 1.4, BTAIL);
    PF.ellipse(p, 4.6, 5.5, 2.6, 5, BTAIL, { bias: 0.3 });
    for (const [x, y] of [[4, 3], [5, 5], [4, 7], [5, 9], [3, 5]]) PF.px(p, x, y, BTAIL[0]);   // the scales
    PF.line(p, 1, 2, 1, 9, '#d8e8f0'); PF.px(p, 0, 4, '#d8e8f0');   // a swish behind it
  } else {
    PF.ellipse(p, 4.6, 19.8, 4.6, 2.2, BTAIL, { bias: 0.2 });
    for (const [x, y] of [[2, 19], [4, 19], [6, 19], [3, 20], [5, 20], [7, 20], [4, 21]]) PF.px(p, x, y, (x + y) % 2 ? BTAIL[0] : BTAIL[3]);   // the scales
  }
  // far hind foot and far front paw
  PF.ellipse(p, 11 - sw, 22, 2.4, 1, BEAVER.slice(0, 3));
  PF.capsule(p, 18, 17 + b, 18.5 + sw, 21, 1, 0.9, BEAVER.slice(0, 3));
  // the heavy hunched body and a paler belly
  PF.ellipse(p, 12, 15 + b, 7.6, 6.2, BEAVER, { bias: 0.25 });
  PF.ellipse(p, 13.5, 18.5 + b, 5, 2.4, BEAVER.slice(2), { rim: false, dither: 0.5 });
  for (const [x, y] of [[8, 11], [11, 10], [14, 10], [9, 14], [12, 13]]) PF.px(p, x, y + b, BEAVER[3]);   // wet fur in tufts
  // head: round, set off from the body by a dark jowl, a blunt pale muzzle, a small ear, a beady eye with a glint,
  // and grey frost in the fur of the nape
  for (const [x, y] of [[13, 10], [15, 10], [14, 11], [16, 9], [12, 11]]) PF.px(p, x, y + b, '#9c8c78');
  PF.ellipse(p, 19.5, 11.5 + b, 4.6, 4, BEAVER, { bias: 0.35 });
  PF.line(p, 16, 15 + b, 19, 15.5 + b, BEAVER[0]);   // the jowl over the chest
  PF.ellipse(p, 22.5, 13 + b, 2.6, 2, BEAVER.slice(2), { rim: false });
  PF.px(p, 24, 12 + b, '#100808'); PF.px(p, 25, 12 + b, '#100808'); PF.px(p, 24, 11 + b, '#4a3028');   // nose
  PF.px(p, 17, 7 + b, BEAVER[0]); PF.px(p, 18, 7 + b, BEAVER[1]); PF.px(p, 17, 8 + b, BEAVER[2]);   // ear
  PF.px(p, 20, 10 + b, '#0c0606'); PF.px(p, 21, 10 + b, '#0c0606'); PF.px(p, 20, 9 + b, '#f0e0d0');  // eye and its glint
  PF.box(p, 21.5, 15 + b, 2, 2.4, ['#a85a10', '#e8902a', '#ffc860'], { r: 0 });   // the front teeth
  PF.px(p, 22, 15 + b, '#fff0c0'); PF.line(p, 22.5, 15 + b, 22.5, 17 + b, '#7a3a08');
  PF.px(p, 25, 14 + b, '#d8d0c0'); PF.px(p, 24, 14 + b, '#a89880');   // whiskers
  // near hind foot, webbed and big, and the near front paw held to the chest
  PF.ellipse(p, 10 + sw, 22.4, 3, 1.2, BTAIL.slice(1));
  PF.px(p, 8 + sw, 22, BTAIL[0]); PF.px(p, 12 + sw, 22, BTAIL[0]);
  if (slap) PF.capsule(p, 17, 16 + b, 19.5, 14 + b, 1.1, 1, BEAVER.slice(0, 4));
  else PF.capsule(p, 16.5, 17 + b, 17 - sw, 21, 1.1, 1, BEAVER.slice(0, 4));
  return PF.outline(p, { ink: '#100804' });
}
// one stake of a beaver's dam: a short log stood up in the mire, gnawed to a point on top with pale chewed wood under
// the bark, twigs and mud packed round its foot (two kinds, so a dam is not a row of the same stake)
function mkDamLog(v) {
  const p = PF.create(14, 15);
  const lean = v ? 0.6 : -0.4;
  PF.ellipse(p, 7, 13, 6, 1.8, R.mud.slice(0, 4), { flat: 0.4 });   // packed mud
  PF.capsule(p, 7, 13, 7 + lean, 6, 3.4, 3.1, R.bark);
  PF.poly(p, [[4 + lean, 6.5], [7 + lean, 1.5 + v], [10 + lean, 6.5]], ['#6a4a26', '#a8804a', '#d8b47a', '#f0d8a4'], { vShade: 0.6 });   // gnawed point
  PF.line(p, 4.5 + lean, 6.5, 9.5 + lean, 6.5, '#5a3a1c');
  for (const [x, y] of [[6, 4], [8, 5], [7, 3]]) PF.px(p, Math.round(x + lean), y + v, '#f8e8c0');   // tooth marks
  PF.line(p, 5.5, 8, 5.5, 12, R.bark[0]); PF.line(p, 8.5 + lean * 0.5, 9, 8.5, 12, R.bark[1]);   // bark furrows
  // twigs and a leafy sprig stuck in at the foot
  PF.line(p, 0, 12, 4, 10, R.bark[2]); PF.line(p, 13, 11, 9, 10 - v, R.bark[2]); PF.line(p, 1, 10, 3, 13, R.bark[1]);
  PF.px(p, 0, 11, R.leaf[2]); PF.px(p, 12, 10 - v, R.leaf[3]);
  PF.px(p, 5, 13, R.weed[3]); PF.px(p, 10, 13, R.weed[2]);   // duckweed
  return PF.outline(p, { ink: '#140c06' });
}

// Частокол (C222): a stake hewn from a young trunk, bark on the shaft, a long point cut in two pale facets (lit from the
// left), a band of rope lashing a third of the way down, fresh earth heaped round its foot. Frame `v`: wear (0 whole,
// 1 cracked down from the point, 2 split, the point snapped off short) + 3 × lean (0 upright, 1 leaning right: the
// renderer flips it for the left). `hot` (Калёный острог): the point and the cracks glow from the fire
const STAKE_WOOD = ['#5a3a1c', '#8a6034', '#c09058', '#e4c48c', '#f6e6c0'];
const STAKE_HOTW = ['#5a1206', '#b0300c', '#f06a1a', '#ffb040', '#fff0b0'];
const STAKE_ROPE = ['#4a3418', '#8c6a34', '#c8a460'];
function mkStake(v, hot) {
  const wear = v % 3, lean = v >= 3 ? 1 : 0, p = PF.create(11, 23);
  const AX = y => 5 + lean * (20 - y) * 0.1;   // the axis: leaning, the top sits further right
  const top = wear === 2 ? 4 : 0.5;            // split: the point snapped off
  PF.ellipse(p, 5, 20.5, 4.6, 1.7, R.mud.slice(0, 4), { flat: 0.45 });   // heaped earth
  PF.capsule(p, AX(20), 20, AX(8), 8, 2.2, 2, R.bark, { contrast: 0.8 });   // the shaft
  const ramp = hot ? STAKE_HOTW : STAKE_WOOD, tx = AX(top), cx = AX(8);
  if (wear < 2) {
    PF.poly(p, [[cx - 2.4, 8.6], [tx, top], [cx + 0.2, 8.6]], ramp.slice(2), { vShade: -0.5, sideShade: 0.1 });   // the lit facet
    PF.poly(p, [[cx + 0.2, 8.6], [tx + 0.1, top], [cx + 2.4, 8.6]], ramp.slice(0, 3), { vShade: -0.5, sideShade: 0.1 });   // the shaded facet
    PF.px(p, Math.round(tx), Math.round(top) + 1, ramp[4]);   // a glint at the point
  } else {   // a jagged stump of splinters
    PF.poly(p, [[cx - 2.4, 9], [cx - 1.6, 4.4], [cx - 0.6, 6], [cx + 0.4, 3.6], [cx + 1.2, 5.6], [cx + 2.4, 4.8], [cx + 2.4, 9]], ramp.slice(1), { vShade: -0.4 });
    PF.px(p, Math.round(cx + 0.4), 4, ramp[4]);
  }
  PF.line(p, cx - 2, 8.6, cx + 2, 8.6, ramp[1]);   // the cut edge of the bark
  for (let i = 0; i < 2; i++) PF.line(p, AX(12 + i) - 2.2, 12 + i, AX(12 + i) + 2.2, 12 + i, STAKE_ROPE[2 - i]);   // the rope lashing
  PF.px(p, Math.round(AX(12) - 1), 12, STAKE_ROPE[0]); PF.px(p, Math.round(AX(13) + 1), 13, STAKE_ROPE[0]);
  PF.line(p, AX(15) - 1, 15, AX(19) - 1, 19, R.bark[1]); PF.line(p, AX(16) + 1, 16, AX(19) + 1, 19, R.bark[3]);   // bark furrows
  if (wear >= 1) {   // a crack down from the point (glowing on a hot stake)
    const c = hot ? '#ff8a2a' : '#2a1608';
    PF.line(p, AX(3) + 0.3, Math.max(3, top + 1), AX(7), 7, c); PF.line(p, AX(7), 7, AX(10) - 0.6, 10, c);
    if (wear === 2) PF.line(p, AX(10) - 0.6, 10, AX(15) + 0.4, 15, c);
  }
  PF.px(p, 1, 20, R.mud[4]); PF.px(p, 8, 21, R.mud[3]); PF.px(p, 2, 21, R.mud[1]);   // clods
  return PF.outline(p, { ink: '#140c06' });
}

// Волчий капкан: an iron jaw trap lying on the ground. Frame 0, set: its two toothed jaws open flat in a ring, the round
// pan in the middle, a flat spring out to each side, a few links of chain and the peg it is staked down with. Frame 1,
// sprung: the jaws stand up shut, their teeth locked in a zigzag along the seam, the springs pressed in.
// Frames 2–3: the same, old and rusted through («Забытые капканы»), the teeth dull, flakes of rust brighter on them
const TRAPIRON = ['#141218', '#2e2a30', '#524a4c', '#7e7470', '#b8aca2', '#e6ded4'];
const TRAPOLD = ['#16100e', '#30251f', '#4e3f36', '#6e5a4c', '#9a8676', '#dcd0bc'];
const TRAPRUST = '#7a3e1e';
// Свисток ласки: the weasel, side on, facing right. Frames 0–3 its bounding run (stretched out, the back arching up,
// bunched, stretching again), 4–5 sitting up on its haunches, nose up, sniffing (the nose dips in 5)
const WEASEL = ['#24120a', '#4e2c14', '#7c4a22', '#a86c34', '#cc9452'];
// Коромысло: the bent beam as it lies on his shoulders, a hook at each end; the pail, upright and tipped to the left
const YOKEWOOD = ['#2a1608', '#6a3c18', '#a86a30', '#dca458'];
function mkYokeBeam() {
  const p = PF.create(35, 6);
  for (let x = 0; x < 35; x++) { const u = (x - 17) / 17, y = Math.round(1 + u * u * 2.4); PF.px(p, x, y, YOKEWOOD[Math.abs(u) < 0.25 ? 3 : 2]); PF.px(p, x, y + 1, YOKEWOOD[1]); }
  return PF.outline(p);
}
function mkPail(f) {
  const p = PF.create(10, 9), c = [YOKEWOOD[1], YOKEWOOD[2], YOKEWOOD[3], YOKEWOOD[2], YOKEWOOD[1]];
  if (f === 0) {
    for (let y = 0; y < 8; y++) { const w = y < 3 ? 4 : 3; for (let x = 5 - w; x < 5 + w; x++) PF.px(p, x, y, y === 0 ? '#1c0e06' : c[Math.min(4, Math.floor((x - 5 + w) / (2 * w) * 5))]); }
    for (const y of [2, 6]) for (let x = 5 - (y < 3 ? 4 : 3); x < 5 + (y < 3 ? 4 : 3); x++) PF.px(p, x, y, x === 6 ? R.steel[4] : R.steel[2]);
  } else {
    for (let x = 1; x < 9; x++) { const w = x < 4 ? 4 : 3; for (let y = 5 - w; y < 5 + w; y++) PF.px(p, x, y, x === 1 ? '#1c0e06' : c[Math.min(4, Math.floor((y - 5 + w) / (2 * w) * 5))]); }
    for (const x of [3, 7]) for (let y = 5 - (x < 4 ? 4 : 3); y < 5 + (x < 4 ? 4 : 3); y++) PF.px(p, x, y, y === 3 ? R.steel[4] : R.steel[2]);
  }
  return PF.outline(p);
}
// Лоскутница: a young seamstress. A needle as tall as she is in her near hand, its point down like a staff's, red thread
// from its eye; copper hair in a bun stuck with pins; a white blouse, a dark plum bodice, a skirt all of patches. 31 high
const QUILTHAIR = ['#4a1c0c', '#86360f', '#bc5a20', '#ec9448'];
const QUILTVEST = ['#1e1030', '#3c2258', '#5e3c84', '#8a68b0'];
const QUILTBLOUSE = ['#7c7284', '#b8aeb8', '#e6dede', '#ffffff'];
const QUILTPATCH = [['#8c1e30', '#cc4048', '#f08070'], ['#9a6a14', '#dca830', '#ffdc78'], ['#125a62', '#2a9092', '#70ccc0'], ['#a4946c', '#e2d6ae', '#fff8e4'], ['#325f1e', '#5a9636', '#9ccc64']];
function mkQuilter(f) {
  const p = PF.create(23, 31);
  const { walk, sw, b: b0, flow } = heroGait(f), ink = '#0c0a12', b = b0 + 2;
  // laced boots
  PF.capsule(p, 8.8 - sw * 0.6, 24, 8.6 - sw * 0.6, 26.2, 1.5, 1.7, R.leather.slice(0, 3));
  PF.capsule(p, 12 + sw * 0.6, 24, 12.2 + sw * 0.6, 26.2 - (walk && sw > 1 ? 0.6 : 0), 1.6, 1.8, R.leather.slice(0, 3));
  // the skirt of patches: four across, three down, a dark seam between
  const y0 = 16 + b, x0 = u => 8 - u * (2.2 + flow * 0.4), x1 = u => 13.2 + u * (2.4 + flow * 0.4);
  for (let y = Math.floor(y0); y <= 24; y++) {
    const u = (y - y0) / (24.4 - y0), l = x0(Math.max(0, u)), r = x1(Math.max(0, u));
    for (let x = Math.round(l); x <= Math.round(r); x++) {
      const c = (x - l) / (r - l + 0.01) * 4, i = Math.max(0, Math.min(3, Math.floor(c))), j = Math.min(2, Math.floor(Math.max(0, u) * 3)), P = QUILTPATCH[(i * 2 + j * 3 + (i & j)) % 5];
      PF.px(p, x, y, c - i < 0.2 && x > Math.round(l) ? P[0] : P[i === 0 ? 1 : i === 3 ? 0 : (x + y) % 3 === 0 ? 2 : 1]);
    }
  }
  // the far sleeve; the blouse; the bodice laced over it
  PF.capsule(p, 8.4, 12.2 + b, 7.8 - sw * 0.2, 15.4 + b, 1.5, 1.2, QUILTBLOUSE.slice(0, 3));
  PF.poly(p, [[8.2, 10.8 + b], [13.2, 10.8 + b], [13.6, 17 + b], [7.8, 17 + b]], QUILTBLOUSE, { vShade: 0.3, bias: 0.55 });
  PF.poly(p, [[8, 12.8 + b], [13.4, 12.8 + b], [13.7, 17.2 + b], [7.6, 17.2 + b]], QUILTVEST, { vShade: 0.4, bias: 0.45 });
  PF.px(p, 11.6, 14 + b, R.red[3]); PF.px(p, 12.4, 15 + b, R.red[3]); PF.px(p, 11.6, 16 + b, R.red[3]);
  // the face, the copper hair, the bun high behind
  PF.ellipse(p, 11.6, 8.4 + b, 3.1, 3, R.skin, { bias: 0.68, rim: false });
  PF.px(p, 12.9, 8 + b, ink); PF.px(p, 14.4, 9 + b, R.skin[2]); PF.px(p, 12.7, 10 + b, '#e08a7a'); PF.px(p, 13.1, 10.8 + b, R.skin[1]);
  PF.poly(p, [[7.6, 11 + b], [7.6, 6 + b], [9.6, 3.6 + b], [12.8, 3.6 + b], [14.4, 6.2 + b], [11.4, 6 + b], [9.8, 8 + b], [9.4, 11 + b]], QUILTHAIR, { bias: 0.42 });
  PF.ellipse(p, 7, 3.8 + b, 2.7, 2.5, QUILTHAIR, { bias: 0.5 });
  // the near arm out to the needle
  const nx = 16.7 + (walk ? -sw * 0.15 : 0), ny = 14.4 + b;
  PF.capsule(p, 12.4, 12.4 + b, 14, 14.2 + b, 1.7, 1.5, QUILTBLOUSE.slice(1)); PF.capsule(p, 14.4, 14.4 + b, nx - 0.6, ny, 1, 0.9, R.skin.slice(1));
  // the needle: a long eye at the top, the point on the ground
  const X = Math.round(nx), t = Math.round(b);
  for (let y = 2; y <= 27; y++) { PF.px(p, X, y + (y > 6 ? 0 : t), y > 24 ? '#ffffff' : R.steel[3]); if (y < 16) PF.px(p, X + 1, y + (y > 6 ? 0 : t), R.steel[y % 6 === 1 ? 4 : 2]); }
  PF.px(p, X, 1 + t, R.steel[3]); PF.px(p, X + 1, 1 + t, R.steel[2]);
  const q = PF.outline(p);
  // after the outline: the eye, the thread through it down to her hand and away behind, the pins in her bun
  const T = Math.round(t), th = (x, y, c) => PF.px(q, Math.round(x) + 1, Math.round(y) + 1, c ? R.red[3] : '#e8384c');
  for (let y = 3; y <= 5; y++) PF.px(q, X + 1, y + T + 1, '#1a0c18');
  const way = walk ? sw * 0.3 : f === 5 ? 0.6 : 0;
  for (let i = 0; i <= 10; i++) { const u = i / 10; th(X + 1 + Math.sin(u * Math.PI) * (2.4 + way), 4 + T + u * (ny - 5 - T), i % 3 === 0); }
  for (const [x, y, c] of [[4, 2, '#ffd54a'], [5, 0, '#74d0c4'], [8, 0, '#ff6a6a']]) { PF.px(q, x + 1, Math.round(y + b) + 1, c); PF.px(q, x + (x < 6 ? 2 : 0), Math.round(y + b) + 2, R.steel[4]); }
  return q;
}
// Гусляр: an old teller of tales. Long iron-grey hair under a thin gold band, a grey beard down to his belt; a
// linen shirt to the knee, its hem worked in red, a pine-green cloak pinned at the shoulder; bast shoes over wound leg cloths. One hand
// lies on his beard, the other plucks at strings that aren't there: the psaltery plays by itself. 30 high
const GUSLHAIR = ['#363a4e', '#646a82', '#98a0b6', '#d0d6e4'];
const GUSLSHIRT = ['#74654e', '#b4a27e', '#e6d8b4', '#fff6dc'];
const GUSLCLOAK = ['#07262c', '#0f4a4c', '#1f7670', '#48ac98'];
const GUSLBAST = ['#5a3c18', '#94692e', '#c89c50', '#ecc87c'];
function mkGusliar(f) {
  const p = PF.create(23, 30);
  const { walk, sw, b: b0, flow } = heroGait(f), ink = '#0c0a12', b = b0 + 0.6, lo = b0 * 0.6 + 1.6;
  // the cloak behind him, blown back as he walks
  PF.poly(p, [[8, 10.4 + b], [12, 10 + b], [12.6, 20 + b], [10.4, 24 + (lo - 0.4)], [4 - flow * 1.1, 24.6 + (lo - 0.4)], [5 - flow * 0.6, 17 + b]], GUSLCLOAK, { vShade: 0.5, bias: 0.4 });
  PF.line(p, 7.4 - flow * 0.3, 14 + b, 6.2 - flow * 0.8, 23.6 + (lo - 0.4), GUSLCLOAK[0]);
  // legs in wound cloths, bast shoes
  PF.capsule(p, 9.4 - sw * 0.7, 21 + (lo - 0.4), 9.2 - sw * 0.8, 25, 1.3, 1.2, GUSLSHIRT.slice(0, 3)); PF.capsule(p, 12.4 + sw * 0.7, 21 + (lo - 0.4), 12.6 + sw * 0.8, 25, 1.3, 1.2, GUSLSHIRT.slice(0, 3));
  PF.line(p, 8.4 - sw * 0.8, 23.4, 10.4 - sw * 0.8, 24.2, GUSLBAST[1]); PF.line(p, 11.6 + sw * 0.8, 23.4, 13.6 + sw * 0.8, 24.2, GUSLBAST[1]);
  PF.ellipse(p, 9.6 - sw * 0.8, 26.2, 2.1, 1.2, GUSLBAST); PF.ellipse(p, 13.2 + sw * 0.8, 26.2 - (walk && sw > 1 ? 0.6 : 0), 2.2, 1.3, GUSLBAST);
  // the long shirt, a red sash, the worked hem
  PF.poly(p, [[8, 11 + b], [13.8, 11 + b], [14.4 + flow * 0.2, 17 + b], [15.2 + flow * 0.4, 22.6 + lo], [7.2 - flow * 0.3, 22.6 + lo], [7.6, 17 + b]], GUSLSHIRT, { vShade: 0.45, bias: 0.5 });
  for (let x = 7; x <= 15; x++) PF.px(p, x, Math.round(21.6 + lo), x % 2 ? R.red[2] : R.red[1]);
  PF.line(p, 7.6, 16.4 + b, 14.4, 16.4 + b, R.red[2]); PF.line(p, 8.6, 17 + b, 8 - flow * 0.3, 19.4 + b, R.red[2]);
  // the hair over his shoulders and behind the face
  PF.poly(p, [[6.8, 15 + b], [6 - flow * 0.4, 11.4 + b], [7, 6 + b], [9, 2.8 + b], [12.8, 2.6 + b], [14.6, 5 + b], [10.8, 6.4 + b], [10, 11 + b], [9.2, 15 + b]], GUSLHAIR, { bias: 0.42 });
  PF.ellipse(p, 12.2, 7.8 + b, 2.9, 2.9, R.skin, { bias: 0.62, rim: false });
  // the near arm out, its fingers on the strings that aren't there
  const hx = 17.6 + (f % 2 ? 0.7 : 0), hy = 14.4 + b + (f % 2 ? -0.8 : 0);
  PF.capsule(p, 12.6, 12.6 + b, 14, 15.6 + b, 1.7, 1.5, GUSLSHIRT.slice(1)); PF.capsule(p, 14.4, 15.6 + b, hx - 1.2, hy + 0.4, 1.4, 1.3, GUSLSHIRT.slice(1));
  PF.line(p, hx - 1.6, hy - 0.8, hx - 1, hy + 1.6, R.red[2]);
  PF.ellipse(p, hx, hy, 1.1, 1, R.skin.slice(1)); PF.px(p, hx + 1.4, hy - 1, R.skin[3]); PF.px(p, hx + 1.6, hy + 0.4, R.skin[3]);
  // the beard to his belt, a moustache, a bushy brow
  PF.poly(p, [[10, 9.6 + b], [15, 9.8 + b], [14.8, 12.4 + b], [13.8 - flow * 0.2, 16 + b], [12.4 - flow * 0.4, 18.8 + b], [10.6 - flow * 0.3, 15 + b]], GUSLHAIR, { bias: 0.6 });
  PF.line(p, 12.2, 11.6 + b, 12.6 - flow * 0.2, 15.8 + b, GUSLHAIR[1]); PF.line(p, 13, 9.6 + b, 15, 10 + b, GUSLHAIR[3]);
  PF.px(p, 13.4, 8.4 + b0, ink); PF.px(p, 13.4, 7.4 + b0, GUSLHAIR[3]); PF.px(p, 14.4, 7.4 + b0, GUSLHAIR[2]); PF.px(p, 12.4, 7.4 + b0, GUSLHAIR[2]); PF.px(p, 15, 8.4 + b, R.skin[3]); PF.px(p, 11.6, 9 + b, R.skin[1]);
  // the thin gold band round his brow
  PF.line(p, 7.2, 5.6 + b, 14.4, 5 + b, R.gold[2]); PF.px(p, 13, 5 + b, R.red[3]); PF.px(p, 9, 5.4 + b, R.gold[3]);
  // the pin of the cloak
  PF.line(p, 7.8, 11.4 + b, 10, 13 + b, GUSLCLOAK[2]); PF.px(p, 10, 13 + b, R.gold[3]);
  return PF.outline(p);
}
// Стеклянные бусы: a glass bead, dark rim, a lighter twist inside it that turns as it rolls, a glint: [rim, glass, twist, glint] by colour
const BEADGLASS = [['#5a0a24', '#d0203c', '#ff9a8a', '#ffe8e0'], ['#6a3204', '#e8901a', '#ffe08a', '#fffbe0'], ['#0a4028', '#1ea85a', '#a6f4a0', '#f0ffe8'],
  ['#0a3c52', '#1c9cc4', '#a0f0f4', '#f0ffff'], ['#18206a', '#3458dc', '#a4c4ff', '#f0f6ff'], ['#3a1060', '#9038d4', '#e4acff', '#fbf0ff']];
function beadPaint(p, cx, cy, r, c, turn) {
  const [D, G, T, W] = BEADGLASS[c];
  for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) {
    const d = Math.hypot(x, y); if (d > r + 0.25) continue;
    const q = ((x + y * 0.6 + turn * r * 0.6) % (r * 2.4) + r * 2.4) % (r * 2.4);
    PF.px(p, cx + x, cy + y, d > r - 0.75 ? D : x + y < -r * 0.8 && x + y > -r * 1.6 && Math.abs(x - y) < 1.5 ? W : q < r * 0.6 ? T : G);
  }
}
function mkBead(f) { const p = PF.create(9, 9); beadPaint(p, 4, 4, 3.3, Math.floor(f / 4), f % 4); return p; }
// Змеёвка: the Great Snake's daughter: pale, green-eyed, a golden diadem with a snake reared over her brow, a sea-green dress all scales with a
// golden hem, barefoot; her golden plait goes down to her heels, sways as she walks, and ends in a snake's head. 31 high
const ZMEYHAIR = ['#7a3c0c', '#c47c18', '#f4bc36', '#fff0a4'];
const ZMEYDRESS = ['#052c34', '#0a5a5c', '#148c80', '#54d8b0'];
const ZMEYSLEEVE = ['#8aa8b0', '#c6dcdc', '#f2fbf6'];
function mkZmeyka(f) {
  const p = PF.create(24, 31);
  const { walk, sw, b: b0, flow } = heroGait(f), ink = '#0c0a12', b = b0 + 2, k = Math.round(b);
  // bare feet on tiptoe
  PF.capsule(p, 11 - sw * 0.7, 24.4, 11.2 - sw * 0.7, 26.6, 1, 0.9, R.skin.slice(0, 3)); PF.px(p, 12.4 - sw * 0.7, 27, R.skin[2]);
  PF.capsule(p, 14 + sw * 0.7, 24.4, 14.4 + sw * 0.7, 26.8 - (walk && sw > 1 ? 0.7 : 0), 1, 0.9, R.skin.slice(1)); PF.px(p, 15.6 + sw * 0.7, 27.2 - (walk && sw > 1 ? 0.7 : 0), R.skin[3]);
  // the dress, narrow at the waist, wide at the hem; scales in rows
  const x0 = y => { const u = (y - 11 - b) / (24.6 - 11 - b); return u < 0.36 ? 9.8 + u * 1.6 : 10.4 - (u - 0.36) * (5.4 + flow * 0.8); }, x1 = y => { const u = (y - 11 - b) / (24.6 - 11 - b); return u < 0.36 ? 15.2 - u * 1.8 : 14.6 + (u - 0.36) * (4.8 + flow * 0.4); };
  for (let y = Math.round(11 + b); y <= 25; y++) {
    const l = Math.round(x0(y)), r = Math.round(x1(y));
    for (let x = l; x <= r; x++) {
      const q = (x - l) / Math.max(1, r - l), j = y - k, st = (x + (Math.floor(j / 2) % 2) * 2) % 4;
      let c = q < 0.18 ? 0 : q > 0.88 ? 1 : q > 0.42 ? 2 : 1;
      if (j % 2 === 0 && st === 1 && q > 0.12) c = Math.min(3, c + 1); else if (j % 2 === 1 && st === 3) c = Math.max(0, c - 1);
      PF.px(p, x, y, y >= 24 ? (x % 3 === 0 ? R.gold[1] : R.gold[y === 24 ? 3 : 2]) : ZMEYDRESS[c]);
    }
  }
  // a belt of gold, a green stone in its clasp
  for (let x = Math.round(x0(16 + k)); x <= Math.round(x1(16 + k)); x++) PF.px(p, x, 16 + k, R.gold[x > 13 ? 3 : 2]); PF.px(p, 13, 16 + k, '#8affd0'); PF.px(p, 13, 17 + k, R.gold[1]);
  // the far arm, the neck
  PF.capsule(p, 14.6, 12.4 + b, 16.6 + sw * 0.2, 15 + b, 1.2, 1, ZMEYSLEEVE.slice(0, 2)); PF.px(p, 17.4 + sw * 0.2, 16.4 + b, R.skin[2]);
  PF.px(p, 12, 11 + b, R.skin[1]); PF.px(p, 13, 11 + b, R.skin[2]);
  // the face
  PF.ellipse(p, 12.9, 7.6 + b, 3.2, 3.3, R.skin, { bias: 0.72, rim: false });
  // the hair, parted, drawn back into the plait
  PF.poly(p, [[8.6, 10.4 + b], [8.4, 5.4 + b], [10.4, 2.8 + b], [14.2, 2.8 + b], [16, 5.2 + b], [13, 5 + b], [11.2, 6.8 + b], [10.8, 10.6 + b]], ZMEYHAIR, { bias: 0.5 });
  PF.px(p, 14, 7 + k, '#18b070'); PF.px(p, 14, 8 + k, '#083a28'); PF.px(p, 13, 7 + k, ink); PF.px(p, 15, 7 + k, R.skin[3]); PF.px(p, 15, 8 + k, R.skin[3]); PF.px(p, 16, 8 + k, R.skin[2]); PF.px(p, 15, 9 + k, R.skin[2]); PF.px(p, 14, 10 + k, '#d8606a'); PF.px(p, 12, 9 + k, '#f4a894');
  // the near sleeve, the hand held out a little, a golden bracelet wound twice
  const hx = 9 - sw * 0.35, hy = 17 + b;
  PF.capsule(p, 10.6, 12.6 + b, hx + 0.6, 15.4 + b, 1.7, 1.4, ZMEYSLEEVE); PF.px(p, hx, hy - 0.4, R.gold[3]); PF.px(p, hx + 1, hy - 0.4, R.gold[2]); PF.px(p, hx, hy + 0.6, R.skin[3]); PF.px(p, hx + 1, hy + 0.6, R.skin[2]);
  const q = PF.outline(p), px = (x, y, c) => PF.px(q, Math.round(x) + 1, Math.round(y) + 1, c);
  // the diadem: a band and a snake reared over the brow
  for (let x = 9; x <= 16; x++) px(x, 5 + k, x % 3 === 0 ? '#8affd0' : R.gold[x > 12 ? 3 : 2]);
  px(15, 4 + k, R.gold[2]); px(15, 3 + k, R.gold[3]); px(15, 2 + k, R.gold[3]); px(16, 1 + k, R.gold[3]); px(17, 1 + k, R.gold[2]); px(16, 2 + k, ink); px(17, 2 + k, ink); px(16, 0 + k, ink); px(17, 0 + k, ink); px(15, 1 + k, ink); px(14, 2 + k, ink); px(18, 1 + k, '#e8364a');
  // the plait: strands crossing, from the nape to the heels
  const P = [], sway = walk ? [0, 1.4, 0, -1.4][f] : f === 5 ? 0.7 : 0, top = 9 + k, end = 24;
  for (let y = top; y <= end; y++) { const u = (y - top) / (end - top); P.push([Math.round(7.4 - Math.sin(u * 2.4) * 2.4 - u * flow * 1.4 + Math.sin(u * 5) * 0.9 + u * sway), y]); }
  P.forEach(([x, y]) => { for (let u = -2; u <= 2; u++) px(x + u, y, '#3a1608'); });
  P.forEach(([x, y], i) => { const s2 = Math.floor(i / 2) % 2, wide = i % 2 ? 1 : 0; for (let u = -1; u <= 1; u++) { if (!wide && u === (s2 ? -1 : 1)) continue; px(x + u, y, ZMEYHAIR[wide ? u === (s2 ? -1 : 1) ? 1 : 2 : u === 0 ? 3 : 2]); } });
  // …the snake's head it ends in
  const [ex, ey] = P[P.length - 1]; for (const [x, y, c] of [[-1, 1, 2], [0, 1, 3], [1, 1, 2], [-2, 2, 2], [-1, 2, 3], [0, 2, 3], [1, 2, 2], [-1, 3, 2], [0, 3, 2], [-2, 3, 1]]) px(ex + x, ey + y, R.gold[c]);
  px(ex - 1, ey + 2, '#c4242e'); px(ex + 1, ey + 2, '#c4242e');
  return q;
}
// …the little snake she turns into, sea-blue with a golden stripe: `zmeylink` 0–3 the dark line round a link, 4–7 links of the same sizes, 8–11 with
// gold on the back; `zmeyhead`: 16 ways round, 0 to the right, clockwise, the diadem on it
const ZMEYSKIN = ['#052c34', '#0f6a86', '#28b8cc', '#9af4ec', '#ffffff'];
function mkZmeylink(f) {
  const p = PF.create(11, 11), r = [1.7, 2.3, 2.9, 3.5][f % 4] + (f < 4 ? 1 : 0), gold = f >= 8;
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
    const u = (x - 5) / r, v = (y - 5) / r, d = Math.hypot(u, v); if (d > 1) continue;
    const lit = -u * 0.3 - v * 0.8 + (1 - d) * 0.3;
    PF.px(p, x, y, f < 4 ? '#04161e' : gold && Math.abs(u) + Math.abs(v + 0.15) < 0.75 ? R.gold[lit > 0.35 ? 3 : 2] : ZMEYSKIN[lit > 0.6 ? 3 : lit > -0.25 ? 2 : 1]);
  }
  return p;
}
function mkZmeyhead(f) {
  const p = PF.create(19, 19), a = f / 16 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), W = [[-5, 2.4], [-3, 3.2], [-0.5, 4], [2, 3.6], [4.5, 2.4], [6, 0]];
  const half = u => { for (let i = 1; i < W.length; i++) if (u <= W[i][0]) return u < W[0][0] ? 0 : W[i - 1][1] + (W[i][1] - W[i - 1][1]) * (u - W[i - 1][0]) / (W[i][0] - W[i - 1][0]); return 0; };
  for (let y = 0; y < 19; y++) for (let x = 0; x < 19; x++) {
    const dx = x - 9, dy = y - 9, u = dx * ca + dy * sa, v = -dx * sa + dy * ca, h = half(u); if (u > 6 || Math.abs(v) > h) continue;
    PF.px(p, x, y, ZMEYSKIN[Math.abs(v) < 0.8 && u < 3 ? 3 : dy < -1 ? 3 : dy > 1.6 ? 1 : 2]);
  }
  const q = PF.outline(p), at = (u, v, c) => PF.px(q, Math.round(9 + u * ca - v * sa) + 1, Math.round(9 + u * sa + v * ca) + 1, c);
  for (let v = -3; v <= 3; v++) at(-1.6, v, R.gold[Math.abs(v) < 2 ? 3 : 2]);   // the band
  at(-0.6, 0, '#8affd0'); at(1.8, 2.2, '#0a1a14'); at(1.8, -2.2, '#0a1a14'); at(2.6, 2, '#ffe48a'); at(2.6, -2, '#ffe48a');
  return q;
}
// Сказочница: a small bent grandmother in a red flowered kerchief tied under the chin, round spectacles on her nose, a downy
// shawl crossed over her breast, an embroidered apron on a dark skirt, felt boots; both hands up before her, folded into the
// two-eared beast whose shadow comes to life. 30 high
const TELLKERCH = ['#5a0e24', '#9a1c34', '#d43a44', '#f47a66'];
const TELLSHAWL = ['#5c5a78', '#8f8cae', '#c4c0da', '#f0ecfa'];
const TELLSKIRT = ['#141a3a', '#22305e', '#36508a', '#5a7cb8'];
const TELLAPRON = ['#a8987e', '#dccfae', '#fbf4dc'];
const TELLBOOT = ['#2c2630', '#4c4452', '#746a7a'];
function mkTeller(f) {
  const p = PF.create(23, 30);
  const { walk, sw, b: b0, flow } = heroGait(f), ink = '#0c0a12', b = b0 + 1.4;
  // felt boots, short steps
  PF.capsule(p, 9 - sw * 0.5, 23.4, 8.8 - sw * 0.5, 26, 1.7, 1.9, TELLBOOT); PF.capsule(p, 12.8 + sw * 0.5, 23.4, 13 + sw * 0.5, 26 - (walk && sw > 1 ? 0.6 : 0), 1.7, 1.9, TELLBOOT);
  // the wide dark skirt, a red band at the hem
  PF.poly(p, [[7.6, 15 + b], [13.6, 15 + b], [16.2 + flow * 0.3, 24.2], [11, 24.8], [5 - flow * 0.5, 24.2]], TELLSKIRT, { vShade: 0.45, bias: 0.42 });
  for (let x = 5; x <= 16; x++) if (p.px[23 * p.w + x]) PF.px(p, x, 23, x % 3 ? R.red[1] : R.gold[2]);
  // the apron, worked in red at the bottom
  PF.poly(p, [[10.6, 16 + b], [14, 16 + b], [15.6 + flow * 0.2, 22], [11, 22.4]], TELLAPRON, { vShade: 0.3, bias: 0.62 });
  for (let x = 11; x <= 15; x += 2) { PF.px(p, x, 20, R.red[2]); PF.px(p, x + 1, 21, R.red[1]); }
  // the bent back under the shawl, its corner hanging behind, tassels along it
  PF.poly(p, [[7, 9.6 + b], [12.4, 9.4 + b], [14.6, 12.6 + b], [14, 16.4 + b], [9, 17 + b], [4.4 - flow * 0.4, 20 + b], [4.6, 13.4 + b]], TELLSHAWL, { vShade: 0.45, bias: 0.46 });
  PF.line(p, 11.8, 10.6 + b, 8.6, 16.2 + b, TELLSHAWL[0]); PF.line(p, 7, 11.4 + b, 5.6, 17 + b, TELLSHAWL[1]);
  for (const [x, y] of [[4.4, 20.6], [6.2, 19.6], [8, 18.6], [9.8, 17.8]]) PF.px(p, x - flow * 0.4, y + b, TELLSHAWL[3]);
  for (const [x, y] of [[6.6, 13], [8.6, 12], [7.6, 15], [10, 14]]) PF.px(p, x, y + b, TELLSHAWL[3]);   // knitted holes
  // the head: the kerchief, its ends under the chin, a lock of grey, the face
  PF.ellipse(p, 10.2, 6.4 + b, 4.6, 4.9, TELLKERCH, { bias: 0.5 });
  PF.poly(p, [[6, 7 + b], [10, 10.6 + b], [7.6, 12.6 + b], [4 - flow * 0.6, 11.8 + b]], TELLKERCH, { bias: 0.4 });
  PF.ellipse(p, 12.2, 7.6 + b, 2.8, 2.9, R.skin, { bias: 0.6, rim: false });
  PF.line(p, 10.6, 4.8 + b, 13.8, 4.6 + b, TELLSHAWL[2]); PF.px(p, 10, 5.6 + b, TELLSHAWL[1]);
  for (const [x, y, c] of [[7, 5, R.gold[3]], [9, 3, R.petalW ? R.petalW[2] : '#ffffff'], [6.4, 8, R.petalW ? R.petalW[2] : '#ffffff'], [10.4, 2.4, R.gold[3]]]) PF.px(p, x, y + b, c);
  PF.px(p, 11.4, 11 + b, TELLKERCH[3]); PF.px(p, 12.4, 11.6 + b, TELLKERCH[2]); PF.px(p, 10.6, 11.8 + b, TELLKERCH[2]);
  // round spectacles, a kind mouth, rosy cheek
  PF.px(p, 13, 7 + b, f === 4 ? '#ffd45a' : '#d8f2ff'); PF.px(p, 12, 7 + b, R.gold[2]); PF.px(p, 13, 6 + b, R.gold[2]); PF.px(p, 13, 8 + b, R.gold[2]); PF.px(p, 14, 7 + b, ink); PF.px(p, 15, 7 + b, R.gold[2]); PF.px(p, 11, 6.6 + b, R.gold[1]);
  PF.px(p, 15.2, 8.4 + b, R.skin[3]); PF.px(p, 13.6, 9.6 + b, '#8a3038'); PF.px(p, 12, 9 + b, '#e88a80');
  // both sleeves up before her, the hands folded: two fingers for ears, the rest a muzzle that opens and shuts
  const hx = 17.4, hy = 12.2 + b + (f % 2 ? -0.5 : 0), op = f === 1 || f === 3 || f === 5;
  PF.capsule(p, 12, 13 + b, 15.4, 13.6 + b, 1.7, 1.4, TELLSHAWL.slice(0, 3)); PF.px(p, 15.6, 12.6 + b, R.red[2]); PF.px(p, 15.6, 13.6 + b, R.red[2]); PF.px(p, 15.6, 14.6 + b, R.red[1]);
  PF.ellipse(p, hx, hy + 0.8, 1.6, 1.4, R.skin.slice(1)); PF.px(p, hx - 0.4, hy - 1.4, R.skin[3]); PF.px(p, hx - 0.4, hy - 2.4, R.skin[2]); PF.px(p, hx + 1, hy - 1.2, R.skin[3]);
  PF.px(p, hx + 2, hy + (op ? -0.2 : 0.4), R.skin[3]); PF.px(p, hx + 2.8, hy + (op ? -0.2 : 0.4), R.skin[2]); PF.px(p, hx + 2, hy + (op ? 1.8 : 1.2), R.skin[2]);
  return PF.outline(p);
}
// …the beasts her hands throw: flat dark violet, a pale edge towards the light, the lines between the fingers, the eye a hole the
// fire shines through
const TALEINK = ['#170a30', '#26124a', '#40237a', '#7448c0', '#b98cf4'], TALEFIRE = ['#ff8a2a', '#ffd45a', '#fffbe0'];
function talePoly(p, L) { PF.poly(p, L, [TALEINK[0], TALEINK[0]], { rim: false }); }
function taleRim(p, up) {   // `up`: how many rows from the top the light catches
  const q = p.px.slice(), at = (x, y) => x >= 0 && y >= 0 && x < p.w && y < p.h && q[y * p.w + x];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (!at(x, y)) continue;
    const e = !at(x, y - 1) || !at(x - 1, y) || !at(x + 1, y), low = !at(x, y + 1), in2 = !at(x, y - 2) || !at(x - 2, y) || !at(x + 2, y);
    p.px[y * p.w + x] = TALEINK[e ? (y < up ? 4 : 3) : low ? 2 : in2 ? 1 : (x + y) % 2 && y < up ? 1 : 0];
  }
  return p;
}
function taleLine(p, L, c = 2) { for (let i = 1; i < L.length; i++) PF.line(p, L[i - 1][0], L[i - 1][1], L[i][0], L[i][1], TALEINK[c]); }
function mkTalewolf(f) {   // 72×58, looking right: 0 the jaws wide, 1 half way, 2 snapped shut
  const p = PF.create(72, 58), up = [-9, -4, 0][f], dn = [11, 5, 0][f];
  // the mane, three tufts down the neck
  talePoly(p, [[22, 14], [12, 18], [16, 22], [5, 28], [13, 31], [4, 40], [15, 41], [12, 52], [30, 48], [40, 34], [36, 16]]);
  // two ears: a thumb and a bent finger
  talePoly(p, [[17, 19], [15, 1], [28, 14]]); talePoly(p, [[27, 16], [30, 2], [38, 17]]);
  PF.ellipse(p, 29, 25, 13, 12, [TALEINK[0], TALEINK[0]], { rim: false });
  // the muzzle, four fingers held out; the lower jaw, the little finger and the palm
  talePoly(p, [[32, 14], [48, 19 + up * 0.5], [66, 20 + up], [70, 24 + up], [68, 29 + up], [36, 33]]);
  talePoly(p, [[28, 30], [40, 32 + dn * 0.2], [64, 32 + dn], [65, 36 + dn], [58, 39 + dn], [36, 42 + dn * 0.4], [24, 38]]);
  taleRim(p, 30);
  taleLine(p, [[38, 24], [50, 24 + up * 0.55], [64, 25 + up]]); taleLine(p, [[34, 37], [46, 37 + dn * 0.4], [60, 36 + dn]]); taleLine(p, [[21, 17], [18, 6]]); taleLine(p, [[16, 34], [24, 38], [22, 45]], 1);
  // fangs, each out of the gum above or below it
  const gum = (x, y, d) => { while (y > 0 && y < p.h && !p.px[y * p.w + x]) y -= d; return y + d; }, fang = (x, h, d) => { const y = gum(x + 1, 32 + Math.round((up + dn) / 2 * (x - 34) / 32), d); for (let j = 0; j < h; j++) for (let i = 0; i < (j < h / 2 ? 3 : 1); i++) PF.px(p, x + i + (j < h / 2 ? 0 : 1), y + d * j - d, j < 1 ? TALEINK[4] : '#fff4ff'); };
  if (f < 2) { for (const [x, h] of [[46, 4], [52, 5], [58, 5], [64, 7]]) fang(x, h - f, 1); for (const [x, h] of [[49, 4], [55, 5], [61, 6]]) fang(x, h - f, -1); }
  else for (const x of [44, 49, 54, 59, 64]) for (let j = 0; j < 4; j++) for (let i = 0; i < (j < 2 ? 3 : 1); i++) PF.px(p, x + i + (j < 2 ? 0 : 1), 29 + j, '#fff4ff');
  // the eye, narrow and burning, and the nostril
  for (const [x, y, c] of [[33, 19, 0], [34, 19, 0], [35, 20, 0], [36, 20, 0], [33, 20, 1], [34, 20, 1], [35, 21, 1], [36, 21, 2], [37, 21, 1], [38, 21, 0], [34, 21, 2], [35, 22, 1], [36, 22, 1], [37, 22, 0]]) PF.px(p, x, y, TALEFIRE[c]);
  PF.px(p, 67, 23 + up, TALEFIRE[0]);
  return p;
}
function mkTaleowl(f) {   // 176×84, facing you: the wings 0 high, 1 out, 2 beaten down; every feather a finger
  const p = PF.create(176, 84), cx = 88, dip = [-26, 0, 20][f], reach = [58, 82, 66][f];
  for (const sd of [-1, 1]) {
    const X = x => cx + sd * x, sh = 40;
    talePoly(p, [[X(4), sh - 8], [X(reach * 0.45), sh - 10 + dip * 0.5], [X(reach * 0.8), sh - 6 + dip], [X(reach * 0.7), sh + 8 + dip * 0.9], [X(reach * 0.35), sh + 16 + dip * 0.4], [X(4), sh + 22]]);
    for (let i = 0; i < 5; i++) {   // five fingers, fanned
      const q = i / 4, bx = reach * (0.82 - q * 0.52), by = sh + dip * (0.95 - q * 0.6) + q * 6, an = (f === 0 ? -0.7 : f === 1 ? 0.12 : 0.95) + q * (f === 0 ? 1.75 : 1.2), ln = 23 - Math.abs(i - 1.4) * 2.2;
      PF.capsule(p, X(bx - 5), by, X(bx + Math.cos(an) * ln), by + Math.sin(an) * ln, 5, 2.6, [TALEINK[0], TALEINK[0]], { rim: false });
    }
  }
  // the body, the round head, two tufts
  PF.ellipse(p, cx, 46, 14, 22, [TALEINK[0], TALEINK[0]], { rim: false }); PF.ellipse(p, cx, 24, 16, 14, [TALEINK[0], TALEINK[0]], { rim: false });
  talePoly(p, [[74, 20], [71, 3], [84, 11]]); talePoly(p, [[102, 20], [105, 3], [92, 11]]);
  taleRim(p, 84);
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const q = i / 4 + 0.12, x = reach * (0.8 - q * 0.5), y = 40 + dip * (0.95 - q * 0.6) + q * 6; taleLine(p, [[cx + sd * x, y], [cx + sd * (x - 12), y - 3 - dip * 0.12]]); }
  for (let r = 0; r < 3; r++) for (let i = -1; i <= 1; i++) taleLine(p, [[cx + i * 7 - 2 + (r % 2) * 3, 44 + r * 6], [cx + i * 7 + (r % 2) * 3, 46 + r * 6], [cx + i * 7 + 2 + (r % 2) * 3, 44 + r * 6]]);
  for (const sd of [-1, 1]) for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {   // eyes like two lamps
    const d = Math.hypot(x, y); if (d > 5.2 || f === 2 && y < -1) continue;
    PF.px(p, cx + sd * 7 + x - (sd > 0 ? 1 : 0), 23 + y, d < 1.9 ? TALEINK[0] : d < 3.4 ? TALEFIRE[2] : d < 4.5 ? TALEFIRE[1] : TALEFIRE[0]);
  }
  for (const [x, y, c] of [[87, 29, 1], [88, 29, 1], [86, 28, 0], [89, 28, 0], [87, 30, 1], [88, 30, 1], [87, 31, 0], [88, 32, 0]]) PF.px(p, x, y, TALEFIRE[c]);
  return p;
}
function mkTalehare(f) {   // 46×52, looking right: 0 sits up, 1 gathers itself, 2 in the leap, 3 teases, its ears crossed
  const p = PF.create(46, 52), k = [TALEINK[0], TALEINK[0]], o = { rim: false }, H = [[27, 22], [28, 27], [31, 20], [27, 21]][f], ears = [[[-3, -19], [5, -18]], [[-14, -13], [-8, -17]], [[-19, -7], [-17, -12]], [[-7, -17], [9, -14]]][f];
  for (const [i, [ex, ey]] of ears.entries()) { PF.capsule(p, H[0] - 2 + i * 3, H[1] - 4, H[0] - 2 + i * 3 + ex, H[1] + ey, 2.8, 3, k, o); }
  if (f === 2) { PF.capsule(p, 12, 30, 28, 25, 8.5, 7, k, o); PF.capsule(p, 9, 33, 1.5, 41, 4, 2, k, o); PF.capsule(p, 31, 28, 42, 34, 3, 2, k, o); PF.capsule(p, 28, 30, 37, 38, 3, 2, k, o); PF.ellipse(p, 5, 26, 4, 3.6, k, o); }
  else { const y = f === 1 ? 3 : 0; PF.ellipse(p, 17, 38 + y * 0.6, 11.5, 11 - y, k, o); PF.capsule(p, 18, 34 + y, 26, 27 + y * 0.4, 8, 7, k, o); PF.capsule(p, 11, 47, 23, 48, 4, 2.6, k, o); PF.capsule(p, 27, 34 + y, 30 + (f === 3 ? 6 : 0), f === 3 ? 30 : 47, 3, 2.4, k, o); PF.ellipse(p, 5, 41, 4, 4, k, o); }
  PF.ellipse(p, H[0], H[1], 8.6, 7.4, k, o); PF.ellipse(p, H[0] + 6, H[1] + 2.4, 4.6, 4, k, o);
  taleRim(p, 52);
  for (const [i, [ex, ey]] of ears.entries()) taleLine(p, [[H[0] - 2 + i * 3 + ex * 0.35, H[1] - 4 + (ey + 4) * 0.35], [H[0] - 2 + i * 3 + ex * 0.85, H[1] - 4 + (ey + 4) * 0.85]]);
  for (const [x, y, c] of [[2, -2, 1], [3, -2, 1], [1, -1, 0], [2, -1, 2], [3, -1, 2], [4, -1, 1], [2, 0, 1], [3, 0, 1], [2, -3, 0], [3, -3, 0]]) PF.px(p, H[0] + x, H[1] + y, TALEFIRE[c]);
  PF.px(p, H[0] + 10, H[1] + 1, TALEFIRE[0]); PF.px(p, H[0] + 8, H[1] + 6, '#fff4ff'); PF.px(p, H[0] + 9, H[1] + 6, '#fff4ff'); PF.px(p, H[0] + 8, H[1] + 7, '#fff4ff');
  return p;
}
// …the scraps folded over her arm: a little stack of cloth, a fold taller each time
function mkQuiltPile(f) {
  const p = PF.create(9, 10);
  for (let i = 0; i <= f; i++) { const P = QUILTPATCH[(i * 2 + 1) % 5], y = 8 - i * 2, d = i % 2; for (let x = d; x < 8 - (i > 2 ? 1 : 0); x++) { PF.px(p, x, y, P[x > 5 ? 0 : 1]); PF.px(p, x, y - 1, P[x > 5 ? 1 : 2]); } }
  return PF.outline(p);
}
// Зеркальщица: a maker of mirrors who carries her best one on her back: a tall oval of silvered glass in a carved gold
// frame that stands up behind her head and flashes as she walks. A teal jacket sewn with round bits of mirror, a plum
// skirt, a crimson band round black hair; in her near hand a small looking glass held up to the sun. 31 high, like Метельщица
const GLASSJACKET = ['#0a2a30', '#125058', '#1e8084', '#4cbcb0'];
const GLASSSKIRT = ['#22122e', '#42245a', '#643c84', '#9068b0'];
const GLASSHAIR = ['#0c0a14', '#1c1828', '#322c44', '#544c6c'];
const GLASSPANE = ['#3c5a86', '#6c98c8', '#a4d0ee', '#d8f2ff', '#ffffff'];
function mirrorOval(p, cx, cy, rx, ry, glint, dim) {   // a gold frame, the glass in it, a slanting glint `glint` along it
  PF.ellipse(p, cx, cy, rx + 1.5, ry + 1.5, R.gold, { bias: 0.5 });
  PF.fill(p, Math.floor(cx - rx), Math.floor(cy - ry), Math.ceil(cx + rx), Math.ceil(cy + ry), (x, y) => {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    return u * u + v * v <= 1 ? [0, 0, 1] : null;
  }, [GLASSPANE[1], GLASSPANE[1]], { bias: 0.5 });
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    if (u * u + v * v > 1) continue;
    const q = x - cx + (y - cy) * 0.8 + glint, d = Math.abs(q);
    PF.px(p, x, y, GLASSPANE[d < 0.9 ? (dim ? 3 : 4) : d < 2 ? 3 : Math.abs(q - 4) < 0.8 ? 3 : u * u + v * v > 0.7 && u + v > 0 ? 0 : v < -0.1 ? 2 : 1]);
  }
}
function mkGlazier(f) {
  const p = PF.create(23, 31);
  const { walk, sw, b: b0, flow } = heroGait(f), ink = '#0c0a12', b = b0 + 2, j = GLASSJACKET, h = GLASSHAIR;
  // the great mirror strapped to her back, its top above her head
  mirrorOval(p, 6.5, 11 + b, 4.4, 7.4, walk ? [-3, -1, 1, 3][f] : f === 5 ? 1 : -1);
  PF.px(p, 6, 1 + b, R.gold[4]); PF.px(p, 7, 1 + b, R.gold[2]);
  // laced boots
  PF.capsule(p, 9.6 - sw * 0.6, 24, 9.4 - sw * 0.6, 26.2, 1.5, 1.7, R.leather.slice(0, 3));
  PF.capsule(p, 12.8 + sw * 0.6, 24, 13 + sw * 0.6, 26.2 - (walk && sw > 1 ? 0.6 : 0), 1.6, 1.8, R.leather.slice(0, 3));
  // the plum skirt, a silver border
  PF.poly(p, [[8.8, 16.4 + b], [14, 16.4 + b], [16 + flow * 0.4, 24.2], [11.4, 24.6], [7.2 - flow * 0.5, 24.2]], GLASSSKIRT, { vShade: 0.45, bias: 0.42 });
  for (let x = 8; x <= 15; x++) PF.px(p, x, 22.8, x % 2 ? GLASSPANE[3] : GLASSSKIRT[1]);
  // the teal jacket, belted, bits of mirror sewn on it
  PF.poly(p, [[8.8, 11 + b], [14, 11 + b], [14.8, 18.2 + b], [8, 18.2 + b]], j, { vShade: 0.4, bias: 0.42 });
  PF.line(p, 8.4, 15.6 + b, 14.4, 15.6 + b, R.red[1]); PF.px(p, 13, 15.6 + b, R.gold[3]);
  PF.capsule(p, 9.4, 12.4 + b, 9 - sw * 0.2, 15.4 + b, 1.3, 1.1, j.slice(0, 3));   // the far arm behind
  // the strap that holds the mirror
  PF.line(p, 9.4, 11.6 + b, 13, 15 + b, R.leather[2]);
  // the face; black hair in a plait looped at her nape, the crimson band
  PF.capsule(p, 8.8, 8 + b, 8.4, 11.6 + b, 1.7, 1.3, h, { bias: 0.35 });
  PF.ellipse(p, 12.3, 8.4 + b, 3.1, 3, R.skin, { bias: 0.68, rim: false });
  PF.px(p, 13.6, 8 + b, ink); PF.px(p, 15.2, 9 + b, R.skin[2]); PF.px(p, 13.4, 10 + b, '#e08a7a'); PF.px(p, 13.8, 10.8 + b, R.skin[1]);
  PF.poly(p, [[8.4, 9 + b], [8.6, 5.6 + b], [10.4, 3.6 + b], [13.4, 3.6 + b], [15, 6 + b], [11.4, 6.2 + b], [9.8, 8.8 + b]], h, { bias: 0.4 });
  PF.line(p, 9, 5.8 + b, 14.8, 5.8 + b, R.red[2]); PF.px(p, 10, 5.8 + b, R.red[3]);
  // the near arm raised, the little looking glass in her hand
  const hx = 17.6 + (walk ? -sw * 0.12 : 0), hy = 12 + b;
  PF.capsule(p, 13.6, 12.6 + b, hx - 1.4, hy + 1.6, 1.4, 1.2, j.slice(1, 4)); PF.ellipse(p, hx - 0.4, hy + 1.2, 1.1, 1, R.skin);
  const q = PF.outline(p);
  const X = Math.round(hx - 0.6), Y = Math.round(hy - 6.4), lit = f === 1 || f === 3 || f === 5;   // the looking glass: a round pane in a gold rim, a short handle
  ['.ooo.', 'oWwwo', 'owwbo', 'owbbo', '.ooo.', '..o..'].forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') PF.px(q, X + x, Y + y, c === 'o' ? R.gold[y < 2 ? 3 : 2] : c === 'W' ? '#ffffff' : GLASSPANE[(c === 'w' ? 3 : 2) + (lit ? 1 : 0)]); }));
  PF.px(q, 14, Math.round(5.8 + b), GLASSPANE[4]);   // a round of mirror on the band…
  for (const [x, y] of [[10, 13], [12, 12], [13, 17], [10, 17]]) PF.px(q, x, Math.round(y + b), GLASSPANE[x % 2 ? 3 : 4]);   // …and on the jacket
  if (lit) { const x = X + 4, y = Y; PF.px(q, x, y, '#ffffff'); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) PF.px(q, x + dx, y + dy, '#fff2a8'); }   // the sun caught in it
  return q;
}
// …a mirror she has set down: the oval glass in its gold frame on two carved feet, a silver hare looking out of it. Frames
// 0–3 whole, the glint going over it; 4–7 cracked; 8–11 cracked through, ready to fall apart
function mkGlassStand(f) {
  const p = PF.create(20, 30), g = f % 4, k = f >> 2, cx = 9.5, cy = 12.5;
  for (const d of [-1, 1]) { PF.capsule(p, cx + d * 3, 22, cx + d * 7, 26.4, 1.3, 1.2, R.gold); PF.px(p, cx + d * 8, 25.4, R.gold[3]); }
  PF.line(p, cx - 4, 23.4, cx + 4, 23.4, R.gold[1]); PF.line(p, cx - 4, 22.6, cx + 4, 22.6, R.gold[3]);
  mirrorOval(p, cx, cy, 5.6, 8.8, [-6, -2, 2, 6][g], k === 2);
  PF.ellipse(p, cx, 2, 1.6, 1.4, R.gold, { bias: 0.6 }); PF.px(p, cx, 1.4, R.red[3]);   // a red stone at its crown
  const q = PF.outline(p, { ink: '#1c1006', amount: 0.7 });
  // the hare in the glass: ears, head, two eyes
  ['.w..w.', '.w..w.', '.w..w.', '.wwww.', 'wwwwww', 'wowwow', 'wwwwww', '.wwww.'].forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') PF.px(q, x + 7, y + 10, c === 'w' ? (y < 3 ? GLASSPANE[3] : GLASSPANE[4]) : GLASSPANE[0]); }));
  const crack = L => { for (const [x, y] of L) PF.px(q, x, y, '#22304e'); };
  if (k > 0) crack([[13, 7], [12, 8], [12, 9], [11, 10], [11, 11], [10, 11], [13, 9], [14, 10]]);
  if (k > 1) crack([[9, 12], [8, 13], [8, 14], [7, 15], [6, 16], [9, 14], [10, 15], [11, 16], [11, 17], [12, 18], [7, 13], [6, 12], [5, 12], [10, 5], [10, 6], [11, 7]]);
  return q;
}
// Портновская игла: a bow of thread, two loops and two loose ends; odd frames white-hot as it is tied
function mkSewKnot(f) {
  const p = PF.create(19, 14), C = f > 1 ? ['#3c1464', '#b05cf0', '#e8c4ff', '#ffe08a'] : ['#6a1020', '#e8384c', '#ff9a94', '#ffe0d8'];
  ['..aa.......aa..', '.abca.....abca.', 'abaaca...acaaba', 'aba..ca.ac..aba', 'abca.addda.acba', '.abbbaddabbbba.', '..aaaabbaaaaa..', '....aba.aba....', '...aba...aba...', '..aca.....aca..'].forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch !== '.') PF.px(p, x + 2, y + 2, f % 2 ? (ch === 'a' ? C[2] : '#ffffff') : C[{ a: 0, b: 1, c: 2, d: 3 }[ch]]);
  }));
  return p;
}
// Солнечный зайчик: a hare made of light, a white heart and a gold rim (0 sits, 1 pricks up its ears, 2 springs, 3 flies
// stretched out, 4 comes down paws first; +5: made of moonlight, by night)
const HARE_SUN = ['#c06c10', '#f0a020', '#ffcf48', '#ffec98', '#ffffff'], HARE_MOON = ['#3c5cb4', '#6f9cea', '#a8ccff', '#dcecff', '#ffffff'];
function mkHare(f) {
  const p = PF.create(24, 20), C = f >= 5 ? HARE_MOON : HARE_SUN, k = f % 5;
  const ear = (x0, y0, x1, y1) => { PF.capsule(p, x0, y0, x1, y1, 1.3, 0.8, C.slice(1), { bias: 0.5 }); PF.line(p, x0, y0, x0 + (x1 - x0) * 0.7, y0 + (y1 - y0) * 0.7, C[4]); };
  if (k < 2) {
    const u = k === 1;
    if (u) { ear(14.4, 8, 13.2, 1.6); ear(16.4, 7.8, 17, 1.4); } else { ear(14.2, 9, 9.4, 4.4); ear(15.6, 8.4, 12.2, 3); }
    PF.ellipse(p, 8.6, 14.2, 5.2, 4.2, C.slice(1), { bias: 0.5 });   // the haunch
    PF.ellipse(p, 12.6, 14, 3.4, 3.4, C.slice(1), { bias: 0.5 });
    PF.ellipse(p, 16.4, 10.6, 3.3, 2.9, C.slice(1), { bias: 0.55 });   // the head
    PF.ellipse(p, 3.4, 13.4, 1.7, 1.7, C.slice(3), { bias: 0.7 });   // the scut
    PF.line(p, 6, 18, 11, 18, C[3]); PF.line(p, 14, 15, 15, 18, C[3]);
    PF.ellipse(p, 9, 13.6, 2.8, 2, [C[3], C[4]], { bias: 0.9 });
  } else {
    const a = [-0.5, 0, 0.5][k - 2], ca = Math.cos(a), sa = Math.sin(a), at = (x, y) => [12 + x * ca - y * sa, 10 + x * sa + y * ca];
    const E = (x, y, rx, ry, R, o) => { const q = at(x, y); PF.ellipse(p, q[0], q[1], rx, ry, R, o); };
    const leg = (x0, y0, x1, y1) => { const q = at(x0, y0), r = at(x1, y1); PF.capsule(p, q[0], q[1], r[0], r[1], 1.2, 0.8, C.slice(1), { bias: 0.5 }); };
    const q0 = at(5.6, -2.4), q1 = at(0, -5.6), q2 = at(4.8, -2.8), q3 = at(-1.6, -3.8);
    ear(q2[0], q2[1], q3[0], q3[1]); ear(q0[0], q0[1], q1[0], q1[1]);
    leg(-5, 1.4, -10.4, k === 4 ? -0.6 : 2.8); leg(-4, 2, -9, k === 4 ? 1.4 : 4.6);   // the hind legs thrown back
    leg(4.6, 1.6, 9.2, 3.6); leg(3.6, 2.2, 7.4, 5);   // the fore paws reach out
    E(-3.4, 0.2, 4.2, 3.2, C.slice(1), { bias: 0.5 }); E(1, 0.4, 4.6, 2.7, C.slice(1), { bias: 0.5 });
    E(6.6, -1.2, 3, 2.6, C.slice(1), { bias: 0.55 });
    E(-7.6, -1.8, 1.5, 1.5, C.slice(3), { bias: 0.7 });
    E(-0.6, -0.4, 3.6, 1.4, [C[3], C[4]], { bias: 0.9 });
  }
  const o = PF.outline(p, { color: C[0] }), e = k < 2 ? [17, 10] : [[17, 6], [19, 8], [20, 12]][k - 2];
  PF.px(o, e[0], e[1], C[0]); PF.px(o, e[0], e[1] + 1, C[0]);
  return o;
}
function mkWeasel(f) {
  const p = PF.create(18, 10), ink = '#0c0a12', belly = '#f2e4c4';
  if (f < 4) {
    const a = [0.2, 1.2, 2, 0.8][f], bob = [0, -0.6, -1, -0.4][f], sw = [1.2, 0, -1.2, 0.4][f];
    PF.line(p, 3.2, 5.8 + bob * 0.5, 0.8, 3.8 + bob, WEASEL[2]); PF.px(p, 0.4, 3.4 + bob, WEASEL[0]);   // the thin tail, its dark tip
    PF.poly(p, [[3, 6.6], [4, 4.8 - a * 0.4 + bob], [8, 4.4 - a + bob], [12, 4.8 - a * 0.4 + bob], [13.6, 5.8 + bob * 0.5], [12.6, 7.4], [4, 7.4]], WEASEL, { vShade: 0.6, bias: 0.45 });
    PF.line(p, 5, 7.2, 12, 7.2, belly);   // the cream belly
    PF.ellipse(p, 14.6, 5.4 + bob * 0.5, 2.1, 1.6, WEASEL.slice(1), { bias: 0.4 });   // the head
    PF.px(p, 13.8, 3.6 + bob * 0.5, WEASEL[3]);   // a round ear
    PF.px(p, 15.6, 6.4 + bob * 0.5, belly);   // the white chin
    for (const [lx, d] of [[4.6, -sw], [12, sw]]) PF.line(p, lx, 7.6, lx + d, 9, WEASEL[1]);   // a hind leg, a fore leg
    const q = PF.outline(p, { ink });
    PF.px(q, 15.2, 4.8 + bob * 0.5, ink); PF.px(q, 16.8, 5.6 + bob * 0.5, '#3a1c14');   // eye, nose
    return q;
  }
  const n = f === 5 ? 0.6 : 0;
  PF.line(p, 6.4, 8.8, 3, 8.8, WEASEL[2]); PF.px(p, 2.4, 8, WEASEL[0]);   // the tail curled on the ground
  PF.ellipse(p, 8, 6.2, 2.4, 3, WEASEL, { bias: 0.45 });   // sitting up
  PF.line(p, 10, 4.4, 10.2, 7.6, belly);
  PF.px(p, 9.8, 9, WEASEL[1]); PF.px(p, 7.2, 9.2, WEASEL[1]);   // its paws
  PF.ellipse(p, 9.4, 2.6 + n, 2, 1.5, WEASEL.slice(1), { bias: 0.4 });
  PF.px(p, 8.4, 1 + n, WEASEL[3]);
  PF.px(p, 10.4, 3.6 + n, belly);
  const q = PF.outline(p, { ink });
  PF.px(q, 10, 2.2 + n, ink); PF.px(q, 11.6, 2.8 + n, '#3a1c14');
  return q;
}
function mkTrap(f) {
  const p = PF.create(17, 10), old = f >= 2, I = old ? TRAPOLD : TRAPIRON, v = f % 2, RUST = old ? '#b4561e' : TRAPRUST;
  if (!v) {
    PF.line(p, 1, 5, 4, 5, I[2]); PF.line(p, 12, 5, 15, 5, I[2]);   // the springs
    PF.px(p, 0, 5, I[3]); PF.px(p, 1, 4, I[3]); PF.px(p, 16, 5, I[3]); PF.px(p, 15, 4, I[3]);   // their bent ends
    PF.fill(p, 3, 1, 14, 9, (x, y) => { const d = Math.hypot((x - 8.5) / 5.2, (y - 5) / 3.4); return d <= 1 && d > 0.62 ? [(x - 8.5) / 6, (y - 5) / 4, 0.8] : null; }, I.slice(1, 4), { bias: 0.45, rim: false });   // the open jaws
    for (const [x, y] of [[5, 3], [7, 2], [10, 2], [12, 3], [5, 7], [7, 8], [10, 8], [12, 7], [4, 5], [13, 5]]) PF.px(p, x, y, I[5]);   // teeth, pointing in
    PF.ellipse(p, 8.5, 5, 1.6, 1, I.slice(2, 5), { rim: false });   // the pan
    PF.px(p, 3, 7, RUST); PF.px(p, 13, 3, RUST);
    if (old) { PF.px(p, 6, 8, RUST); PF.px(p, 11, 2, RUST); PF.px(p, 2, 5, RUST); PF.px(p, 4, 6, '#8a3c14'); PF.px(p, 12, 4, '#8a3c14'); PF.px(p, 9, 8, RUST); }
    for (const [x, y] of [[14, 7], [15, 8]]) PF.px(p, x, y, I[3]);   // the chain to its peg
    PF.px(p, 16, 9, I[1]);
  } else {
    PF.ellipse(p, 8.5, 7.4, 5, 1.6, I.slice(0, 3), { flat: 0.3 });   // the base ring, pressed flat
    PF.line(p, 2, 7, 4, 7, I[2]); PF.line(p, 13, 7, 15, 7, I[2]);   // the springs, pressed in
    PF.fill(p, 2, 0, 15, 8, (x, y) => { const d = Math.hypot((x - 8.5) / 5.6, (y - 7.4) / 6.4); return d <= 1 && d > 0.66 && y <= 7.6 ? [(x - 8.5) / 6, (y - 7.4) / 7, 0.7] : null; }, I.slice(1, 5), { bias: 0.5 });   // the jaws, shut, standing up in an arch
    for (const [x, y] of [[5, 5], [6, 4], [7, 3], [8, 4], [9, 3], [10, 4], [11, 5], [5, 6], [12, 6]]) PF.px(p, x, y, I[5]);   // the teeth locked in a zigzag under it
    PF.px(p, 4, 4, RUST); PF.px(p, 12, 2, RUST);
    if (old) { PF.px(p, 9, 1, RUST); PF.px(p, 6, 6, RUST); }
    for (const [x, y] of [[14, 8], [15, 9]]) PF.px(p, x, y, I[3]);
  }
  return PF.outline(p, { ink: '#0a080c' });
}

// Жернов (Павшая застава): an old millstone on its edge, its face to the viewer, the tread showing past it. Its dressing
// is 8 furrows 45° apart, so 4 frames 11.25° apart turn it smoothly; the eye in the middle is round for the same reason
const GRANITE = ['#29231f', '#463d35', '#695e50', '#8f836f', '#b9ab92', '#d6caae'];
// Маятник: a heavy double-bitted blade hung by an iron eye: rusted iron, a bright honed edge on both crescents (frame 1:
// the edge catching the light as it swings)
function mkPendBlade(v) {
  const W = 34, H = 28, p = PF.create(W, H), cx = 17;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ax = Math.abs(x + 0.5 - cx), dy = y + 0.5 - 16;
    if (ax < 2.1) { if (y >= 4 && y <= H - 1) PF.px(p, x, y, x < cx - 1 ? R.steel[1] : x < cx ? R.steel[2] : R.steel[0]); continue; }   // the haft through the middle
    const half = 3.2 + (ax - 2.1) * 0.86, out = 15.5 - (dy / 12) ** 2 * 3.8;   // a bit flaring away from the haft; its edge a curve
    if (Math.abs(dy) > half || ax > out) continue;
    const edge = out - ax, lit = dy < -4 ? 3 : dy < 4 ? 2 : 1;
    PF.px(p, x, y, edge < 1.4 ? (v && dy < 2 ? '#ffffff' : R.steel[3]) : edge < 3 ? R.steel[2] : edge < 3.8 ? R.steel[1] : R.rust[Math.min(3, lit + (x < cx ? 0 : -1))]);
  }
  for (const [x, y, c] of [[16, 0, R.steel[2]], [17, 0, R.steel[2]], [15, 1, R.steel[1]], [18, 1, R.steel[1]], [14, 2, R.steel[1]], [19, 2, R.steel[1]], [15, 3, R.steel[1]], [18, 3, R.steel[1]], [16, 4, R.steel[2]], [17, 4, R.steel[2]]]) PF.px(p, x, y, c);   // the eye
  for (const [x, y] of [[9, 12], [24, 20], [8, 20], [25, 13]]) PF.px(p, x, y, R.rust[0]);   // pits of rust
  return PF.outline(p, { ink: '#120c0e' });
}

// Ворота заставы (maps with `gate`): a stretch of the fortress wall with its gate tower, seen from the south, its foot on
// the lower edge. The gateway is see-through. Frame 1: cracked through, soon to crumble. GATE: where things are in it, px
const GATE = { w: 206, h: 78, cx: 103, wall: 98, open: 25, arch: 38, tower: 41, face: 27, walk: 11, top: 58 };
const GATEST = ['#211c29', '#453f4b', '#6e6770', '#9a9190', '#c4b9a8', '#e6dcc2'];
function mkGateWall(v) {
  const G = GATE, T = GATEST, p = PF.create(G.w, G.h), base = G.h - 2, rnd = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
  // a face of coursed stone: x from a to b, y from t down to u; `own` picks the stones' jitter
  const face = (a, b, t, u, own, hide) => {
    for (let y = t; y < u; y++) {
      const c = Math.floor((base - y) / 6), yy = (base - y) % 6, off = Math.floor(rnd(c, own) * 9);
      for (let x = a; x < b; x++) {
        if (hide && hide(x, y)) continue;
        const k = Math.floor((x + off + 400) / 11), xx = (x + off + 400) % 11, j = rnd(k, c + own * 7);
        let s = 2.6 + j * 1.1 + (yy === 5 ? 0.9 : 0) + (xx === 0 ? 0.4 : 0) - (y - t) / (u - t) * 0.5;   // each stone its own shade, lit along its upper edge
        if (yy === 0 || xx === 10) s = 1.1;   // mortar
        else if (j > 0.9 && (x + y) % 3 === 0) s -= 1;   // a pitted one
        if (y > u - 6) s -= (y - u + 6) * 0.16;
        PF.px(p, x, y, T[Math.max(0, Math.min(5, Math.round(s + ((x + y) % 2 ? 0.18 : -0.18))))]);
      }
    }
  };
  const slab = (a, b, t, u, lit) => { for (let y = t; y < u; y++) for (let x = a; x < b; x++) PF.px(p, x, y, T[Math.max(0, Math.min(5, Math.round(lit - (y === u - 1 ? 1.4 : 0) + (rnd(x >> 2, y >> 1) - 0.5) * 0.8)))]); };
  const merlon = (x, y, w, h) => { slab(x, x + w, y, y + 3, 4.8); for (let j = y + 3; j < y + h; j++) for (let i = x; i < x + w; i++) PF.px(p, i, j, T[i === x ? 4 : i === x + w - 1 ? 1 : 3 - (j === y + h - 1 ? 1 : 0)]); };
  // the wings: broken off in steps at their outer ends
  for (const sd of [-1, 1]) {
    const x0 = sd < 0 ? G.cx - G.wall : G.cx + G.tower, x1 = sd < 0 ? G.cx - G.tower : G.cx + G.wall, far = x => sd < 0 ? x - x0 : x1 - 1 - x;
    const step = x => far(x) < 5 ? 15 : far(x) < 11 ? 9 : far(x) < 18 ? 4 : 0, top = base - G.face - G.walk;
    for (let x = x0; x < x1; x++) for (let y = top + step(x); y < base - G.face + step(x); y++) {   // the walk along its top
      const e = y - top - step(x);
      PF.px(p, x, y, T[e === 0 ? 2 : (x + 200 + (e >> 2) * 5) % 13 === 0 || e % 4 === 3 ? 2 : 4 - (rnd(x >> 3, (e >> 2) + 3) > 0.6 ? 1 : 0)]);
    }
    face(x0, x1, base - G.face, base, sd + 2, (x, y) => y < base - G.face + step(x));
    for (let i = 0; i < 4; i++) { const x = sd < 0 ? x0 + 19 + i * 10 : x1 - 26 - i * 10; if (!(sd > 0 && i === 2)) merlon(x, base - G.face - 5, 7, 8); }   // the near battlements, one missing
  }
  // the gate tower
  const a = G.cx - G.tower, b = G.cx + G.tower, tt = base - G.top, spring = base - G.arch + 14, ow = G.open + 0.5;
  const hole = (x, y) => { const dx = Math.abs(x + 0.5 - G.cx), up = spring - y; return dx < ow && (up <= 0 || (dx / ow) ** 2 + (up / 14.5) ** 2 < 1); };
  for (let y = tt - 9; y < tt; y++) for (let x = a - 2; x < b + 2; x++) PF.px(p, x, y, T[y === tt - 9 ? 2 : x < a || x > b ? 2 : 1 + (rnd(x >> 2, y) > 0.7 ? 1 : 0)]);   // its roof, in the shade of the battlements
  for (let i = 0; i < 7; i++) slab(a + 1 + i * 12, a + 8 + i * 12, tt - 13, tt - 8, 3);
  face(a, b, tt, base, 9, hole);
  slab(a - 2, b + 2, tt - 1, tt + 3, 4.6);   // the string course
  for (let i = 0; i < 7; i++) merlon(a - 2 + i * 13, tt - 9, 8, 9);
  // voussoirs round the arch, a keystone with the tower of the banner on it
  for (let y = base - G.arch - 6; y < base; y++) for (let x = G.cx - 32; x < G.cx + 32; x++) {
    if (hole(x, y)) continue;
    const dx = x + 0.5 - G.cx, up = spring - y, r = up <= 0 ? Math.abs(dx) / ow : Math.hypot(dx / ow, up / 14.5);
    if (r >= 1 + 5 / 20 || (up <= 0 && Math.abs(dx) > ow + 4.5)) continue;
    const k = up <= 0 ? Math.floor(-up / 7) + 20 : Math.floor((Math.atan2(up / 14.5, dx / ow) + 0.12) / 0.29), e = up <= 0 ? (-up % 7 < 1) : ((Math.atan2(up / 14.5, dx / ow) + 0.12) / 0.29) % 1 < 0.12;
    PF.px(p, x, y, T[e ? 1 : r < 1.06 ? 2 : 4 + (k % 2 ? 1 : 0) - (dx > 8 ? 1 : 0)]);
  }
  for (let y = 0; y < 11; y++) for (let x = -4 + (y > 5 ? 1 : 0); x <= 4 - (y > 5 ? 1 : 0); x++) PF.px(p, G.cx + x, base - G.arch - 8 + y, T[y === 0 || x < -2 ? 5 : x > 2 ? 2 : 4]);
  for (const [x, y] of [[-2, 2], [0, 2], [2, 2], [-2, 3], [-1, 3], [0, 3], [1, 3], [2, 3], [-1, 4], [0, 4], [1, 4], [-1, 5], [1, 5], [0, 5], [-1, 6], [0, 6], [1, 6], [-2, 7], [-1, 7], [0, 7], [1, 7], [2, 7]]) PF.px(p, G.cx + x, base - G.arch - 8 + y, '#8a2a2c');
  // two torn banners of the garrison, an iron ring for a torch over each
  for (const sd of [-1, 1]) {
    const x0 = G.cx + sd * 34 - 5, y0 = base - 41, C = ['#3e1018', '#6e1a22', '#9c2a2c', '#c84a3c'];
    PF.line(p, x0 - 1, y0 - 1, x0 + 11, y0 - 1, '#2a1a14');
    for (let x = 0; x < 11; x++) { const len = [19, 22, 21, 24, 23, 17, 22, 25, 23, 24, 20][(x + (sd > 0 ? 4 : 0)) % 11]; for (let y = 0; y < len; y++) PF.px(p, x0 + x, y0 + y, C[Math.max(0, Math.min(3, (x === 0 ? 3 : x > 8 ? 1 : 2) - (y > len - 3 ? 1 : 0) + ((x + (y >> 2)) % 5 === 0 ? -1 : 0)))]); }
    for (const [x, y] of [[3, 6], [5, 6], [7, 6], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7], [4, 8], [5, 8], [6, 8], [4, 9], [5, 9], [6, 9], [4, 10], [6, 10], [4, 11], [5, 11], [6, 11], [3, 12], [4, 12], [5, 12], [6, 12], [7, 12]]) PF.px(p, x0 + x, y0 + y, '#e8dcc0');
  }
  // arrow slits in the wings, moss at the foot
  for (const x of [-72, -56, 56, 72]) for (let y = 0; y < 11; y++) { PF.px(p, G.cx + x, base - 20 + y, T[0]); PF.px(p, G.cx + x + 1, base - 20 + y, '#15111c'); if (y === 5) { PF.px(p, G.cx + x - 1, base - 15, T[0]); PF.px(p, G.cx + x + 2, base - 15, T[0]); } PF.px(p, G.cx + x + 2, base - 20 + y, y === 5 ? T[0] : T[4]); }
  for (let x = G.cx - G.wall; x < G.cx + G.wall; x++) { const n = Math.floor(rnd(x >> 2, 77) * 5) - 1; for (let y = 0; y < n; y++) if (PF.get(p, x, base - 1 - y)) PF.px(p, x, base - 1 - y, (x + y) % 3 === 0 ? '#5d7a3c' : y === n - 1 ? '#7f9a4e' : '#46602f'); }
  if (v) for (const [x, y, n, w] of [[-80, 24, 22, 1], [-50, 30, 26, -1], [-33, 54, 40, 1], [33, 50, 44, -1], [54, 30, 26, 1], [84, 20, 18, -1], [0, 56, 12, 1]]) {   // cracks
    let q = G.cx + x; for (let i = 0; i < n; i++) { if (i % 3 !== 2) q += (rnd(i, x + 90) > 0.45 ? 1 : -1) * w; for (const [c, o] of [[T[0], 0], ['#0f0c14', 1]]) if (PF.get(p, q + o, base - y + i)) PF.px(p, q + o, base - y + i, c); }
  }
  return PF.outline(p, { ink: '#140e1c' });
}
// the portcullis: oak and iron, spikes below; its lower edge is where the spikes end
function mkGrate() {
  const w = 54, h = 40, p = PF.create(w, h), I = ['#17131c', '#3a3440', '#6a6470', '#a8a4ae'];
  for (let i = 0; i < 6; i++) { const x = 2 + i * 9; for (let y = 0; y < h - 7; y++) for (let j = 0; j < 4; j++) PF.px(p, x + j, y, I[j === 0 ? 2 : j === 3 ? 0 : 1 + (j === 1 && y % 8 < 2 ? 2 : 0)]); for (let y = 0; y < 6; y++) for (let j = Math.floor(y / 3); j < 4 - Math.floor((y + 1) / 3); j++) PF.px(p, x + j, h - 7 + y, y > 3 ? '#e8e8f0' : I[3 - (j > 1 ? 1 : 0)]); }
  for (const y of [4, 14, 24]) for (let x = 1; x < w - 2; x++) for (let j = 0; j < 4; j++) PF.px(p, x, y + j, (x - 2) % 9 === 1 && (j === 1 || j === 2) ? (j === 1 ? '#f0e0b0' : '#a07838') : ['#8a5a34', '#6a4228', '#4c2e1e', '#2c1a14'][j]);
  return PF.outline(p, { ink: '#0c0810' });
}
function mkGateFire(f) {   // a torch on the tower
  const p = PF.create(13, 22), s = [0, 1, 0, -1][f], u = [0, 1, 2, 1][f];
  PF.line(p, 5, 14, 5, 21, '#4a2c1a'); PF.line(p, 6, 14, 6, 21, '#7a4c2a'); PF.line(p, 3, 14, 8, 14, '#2c2630'); PF.line(p, 4, 15, 7, 15, '#5a5460');
  PF.ellipse(p, 6 + s * 0.3, 9 - u * 0.4, 4.2, 5 + u * 0.4, ['#c83a14', '#f0761e', '#ffb03a'], { rim: false }); PF.line(p, 6 + s, 1 + (2 - u), 6, 6, '#f0761e'); PF.line(p, 5 + s, 3 + (2 - u), 5, 7, '#ffb03a');
  PF.ellipse(p, 6 + s * 0.2, 11, 2.4, 3, ['#ffc84a', '#ffe88a', '#fffbe0'], { rim: false });
  return p;
}
function mkGateShield(f) {   // the garrison's shield: its banner's red, the pale tower; frame 1 catches the light
  const p = PF.create(13, 15), C = ['#4a1218', '#7c2024', '#a83430', '#d05a48'];
  for (let y = 0; y < 13; y++) { const w = y < 7 ? 5 : 5 - (y - 6) * 0.8; for (let x = -5; x <= 5; x++) if (Math.abs(x) <= w) { const rim = Math.abs(x) > w - 1 || y === 0; PF.px(p, 6 + x, 1 + y, rim ? (x < 0 || y === 0 ? '#d8d4dc' : '#77727e') : f && Math.abs(x + 4 - y * 0.8) < 1.2 ? '#ffe8d8' : C[x < -1 ? 3 : x < 2 ? 2 : 1]); } }
  for (const [x, y] of [[-2, 3], [0, 3], [2, 3], [-2, 4], [-1, 4], [0, 4], [1, 4], [2, 4], [-1, 5], [0, 5], [1, 5], [-1, 6], [0, 6], [1, 6], [-1, 7], [0, 7], [1, 7], [-2, 8], [-1, 8], [0, 8], [1, 8], [2, 8]]) PF.px(p, 6 + x, 1 + y, '#f0e6cc');
  return PF.outline(p, { ink: '#140a10' });
}
function mkGateIcon() {   // for the bestiary and the achievement: the tower and its gateway, the portcullis half down
  const p = PF.create(90, 74), g = mkGateWall(0), r = mkGrate();
  for (let y = 0; y < 26; y++) for (let x = 0; x < r.w; x++) { const c = PF.get(r, x, y + 14); if (c) PF.px(p, x + 18, 34 + y, c); }
  for (let y = 0; y < 74; y++) for (let x = 0; x < 90; x++) { const c = PF.get(g, x + GATE.cx - 45, y + 4); if (c) PF.px(p, x, y, c); }
  return p;
}

// Хрустальный орган: a pipe of crystal, six-sided and pointed, an organ pipe's mouth cut into its foot over a copper hoop,
// growing out of a knuckle of rock. Its foot on the lower edge. Frames: pipe × 2 + (1: it sings). Pipe 0 is the deepest
const ORGAN_HUE = [
  ['#141a5a', '#2c44b4', '#5c84ff', '#b0caff', '#ffffff'], ['#0c3a54', '#1c80a4', '#4acce8', '#baf6ff', '#ffffff'], ['#0e4632', '#219264', '#5ae09c', '#ccffe0', '#ffffff'],
  ['#561450', '#ac3898', '#ff78d0', '#ffccf0', '#ffffff'], ['#562a0a', '#b86c18', '#ffb44a', '#ffe8a8', '#ffffff'], ['#6a3c06', '#d08c14', '#ffd23a', '#fff4a8', '#ffffff'],
];   // the last one is the golden note's
const ORGAN = { w: 32, h: 74, cx: 14, tall: [70, 61, 52, 45, 39], half: [7.5, 7, 6.5, 6, 5.6] };
function mkOrgPipe(f) {
  const k = f >> 1, lit = f % 2, G = ORGAN, C = ORGAN_HUE[k], p = PF.create(G.w, G.h), cx = G.cx, base = G.h - 1, w = G.half[k];
  // a six-sided crystal: its foot at `x0`, `hw` to each side, `tall`, leaning by `lean`, cut slantwise at the top (`side`: where its point is)
  const column = (x0, hw, tall, lean, side, dim) => {
    const top = base - tall, cut = hw * 1.5, hue = (n, x, y) => PF.px(p, x, y, C[Math.max(0, Math.min(4, Math.round(n + PF.dither(x, y) * 0.5)))]);
    const face = (x, y) => {   // 0 the lit side, 1 the middle, 2 the shaded one, 3 and 4 the two cuts of its top
      const dx = (x + 0.5 - x0 - (base - y) / tall * lean) / hw; if (Math.abs(dx) > 1) return -1;
      const edge = dx < side ? (side - dx) / (1 + side) * cut * 0.8 : (dx - side) / (1 - side) * cut * 1.5;
      if (y < top + edge) return -1;
      return y < top + edge * 0.55 + cut * 0.85 ? (dx < side + (y - top) * 0.012 ? 3 : 4) : dx < -0.4 ? 0 : dx < 0.45 ? 1 : 2;
    };
    for (let y = Math.floor(top); y < base - 3; y++) for (let x = 0; x < G.w; x++) {
      const a = face(x, y); if (a < 0) continue;
      const l = face(x - 1, y);
      hue([2.6, 1.8, 0.9, 3.4, 1.5][a] - (a < 3 ? (y - top) / tall * 0.6 : 0) + lit * 0.9 - dim + (l !== a && l >= 0 ? 1 : 0) + Math.sin(x * 0.7 + y * 0.45 + k * 2) * 0.3, x, y);
    }
    for (let y = Math.floor(top + cut * 1.6); y < base - 20; y++) PF.px(p, Math.round(x0 - hw * 0.66 + (base - y) / tall * lean), y, C[lit ? 4 : 3]);   // a long gleam
  };
  column(cx + w + 4.5, 3.6, G.tall[k] * 0.46, 3, 0.35, 0.7);   // smaller ones grown to it
  column(cx - w - 2.6, 2.7, G.tall[k] * 0.28, -2.6, -0.3, 0.4);
  column(cx, w, G.tall[k], 0, -0.25, 0);
  const my = base - 15;   // the mouth: a dark slit under an arched lip
  for (let y = my - 5; y <= my; y++) for (let x = 0; x < G.w; x++) {
    const dx = Math.abs(x + 0.5 - cx), up = (my - y) / 5.5, hw = w * 0.6 * Math.sqrt(Math.max(0, 1 - up * up));
    if (dx < hw) PF.px(p, x, y, lit ? C[y > my - 3 ? 4 : 3] : y === my ? C[1] : '#0a0714');
    else if (dx < hw + 1.2) PF.px(p, x, y, C[lit ? 4 : 3]);
  }
  for (let x = Math.ceil(cx - w - 0.6); x < cx + w + 0.6; x++) for (let y = 0; y < 3; y++) PF.px(p, x, base - 11 + y, R.gold[y === 0 ? 3 : y === 1 ? (x > cx + w * 0.4 ? 1 : 2) : 0]);   // the hoop
  PF.poly(p, [[1, base], [3, base - 4.6], [7, base - 7], [14, base - 6], [21, base - 7.4], [27, base - 5], [30, base]], CAVE.slice(1), { bias: 0.42, sideShade: 0.5 });   // the rock it grows from
  for (const [x, y] of [[6, 3], [12, 2], [18, 4], [24, 2]]) { PF.px(p, x, base - y, CAVE[0]); PF.px(p, x + 2, base - y - 2, CAVE[4]); }
  return PF.outline(p, { color: '#08060c' });
}
function mkOrgNote(k) {   // a note: a cut gem for its head, a stem and a flag. 0–4 the pipes' colours, 5 the golden one (bigger)
  const g = k === 5, C = ORGAN_HUE[k], p = PF.create(g ? 19 : 15, g ? 23 : 19), cx = g ? 6.5 : 5, cy = g ? 17 : 14, a = g ? 5.6 : 4.4, b = g ? 4.6 : 3.7;
  const sx = Math.round(cx + a - 1.4), top = g ? 2 : 2;
  for (let y = top; y < cy; y++) { PF.px(p, sx, y, C[3]); PF.px(p, sx + 1, y, C[2]); }
  for (let i = 0; i < (g ? 6 : 5); i++) for (let j = 0; j < 3; j++) PF.px(p, sx + 2 + i, top + Math.round(i * 0.9 + i * i * 0.12) + j, C[j === 0 ? 4 : j === 1 ? 3 : 2]);   // the flag
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const dx = (x + 0.5 - cx) / a, dy = (y + 0.5 - cy) / b; if (Math.abs(dx) + Math.abs(dy) > 1.12 || Math.abs(dx) > 0.95) continue;
    PF.px(p, x, y, C[Math.abs(dx) + Math.abs(dy) < 0.36 ? 4 : dy < 0 ? (dx < 0 ? 4 : 3) : dx < 0 ? 3 : 2]);   // four facets and a bright heart
  }
  return PF.outline(p, { color: '#0a0616' });
}
function mkOrgIcon() {   // for the bestiary and the achievement: the five pipes close together, a golden note over the small ones
  const p = PF.create(96, 76), put = (s, x0, y0) => { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = PF.get(s, x, y); if (c) PF.px(p, x0 + x, y0 + y, c); } };
  for (const k of [4, 3, 2, 1, 0]) put(mkOrgPipe(k * 2 + (k === 1 || k === 3 ? 1 : 0)), k * 15, 1 + (k % 2));
  put(mkOrgNote(5), 70, 5);
  return p;
}

function mkMillstone(v) {
  const p = PF.create(36, 35), cx = 17, cy = 16.5, Rr = 15;
  PF.fill(p, cx - Rr, cy - Rr, cx + Rr + 3, cy + Rr + 3, (x, y) => Math.hypot(x - cx - 1.8, y - cy - 1.5) <= Rr ? [0.5, 0.6, 0.5] : null, GRANITE.slice(0, 3), { rim: false });   // the tread
  PF.fill(p, cx - Rr - 1, cy - Rr - 1, cx + Rr + 1, cy + Rr + 1, (x, y) => {   // the face: flat, its edge bevelled
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
    if (d > Rr - 0.4) return null;
    const e = Math.max(0, d - (Rr - 3)) / 3;
    return [dx / (d || 1) * e * 0.9 - 0.06, dy / (d || 1) * e * 0.9 - 0.1, 1 - e * 0.5];
  }, GRANITE, { contrast: 0.85, bias: 0.46, rim: false });
  for (let k = 0; k < 8; k++) {   // the furrows: a dark groove with a pale lip, bending a little toward the rim
    const a = (k * 45 + v * 11.25) * Math.PI / 180;
    for (let r = 5.5; r <= 12.5; r += 0.5) {
      const b = a + (r - 5.5) * 0.035, x = cx + Math.cos(b) * r, y = cy + Math.sin(b) * r;
      PF.px(p, x, y, GRANITE[1]);
      PF.px(p, x + Math.cos(b + Math.PI / 2) * 1.1, y + Math.sin(b + Math.PI / 2) * 1.1, GRANITE[4]);
    }
  }
  PF.fill(p, cx - 5, cy - 5, cx + 5, cy + 5, (x, y) => { const d = Math.hypot(x - cx, y - cy); return d <= 3.8 && d > 2.2 ? [(x - cx) / 3.8, (y - cy) / 3.8, 0.6] : null; }, ['#2a2e38', '#4a5060', '#7a8292', '#a8b0c0'], { rim: false });   // an iron rind round the eye
  PF.fill(p, cx - 3, cy - 3, cx + 3, cy + 3, (x, y) => Math.hypot(x - cx, y - cy) <= 2.2 ? [0, 0, 1] : null, ['#0e0a08'], { rim: false, flat: 0 });   // the eye
  return PF.outline(p, { ink: '#140e0a' });
}

function mkReed(v) {
  const p = PF.create(10, 15);
  const stems = [[2, 14, 1, 3], [4, 14, 5, 1], [6, 14, 8, 4], [5, 14, 3, 6], [7, 14, 9, 8]];
  stems.slice(0, 3 + v).forEach(([x0, y0, x1, y1], i) => PF.line(p, x0, y0, x1, y1, R.weed[2 + (i % 3)]));
  if (v !== 1) PF.line(p, 4, 14, 0, 9, R.weed[1]);
  PF.line(p, 1, 14, 8, 14, R.mud[1]);
  return p;
}
function mkBogTuft(v) {
  const p = PF.create(11, 8);
  const blades = [[[2, 7], [0, 3]], [[4, 7], [3, 0]], [[5, 7], [7, 1]], [[7, 7], [10, 3]], [[6, 7], [8, 4]], [[3, 7], [1, 5]]];
  blades.slice(0, 4 + v).forEach(([[x0, y0], [x1, y1]], i) => PF.line(p, x0, y0, x1, y1, R.weed[2 + (i % 2)]));
  if (v === 2) { PF.px(p, 3, 0, '#d8c86a'); PF.px(p, 7, 1, '#d8c86a'); }   // seed heads
  PF.line(p, 2, 7, 7, 7, R.mud[2]);
  return p;
}
function mkCattail() {
  const p = PF.create(11, 22);
  for (const [x0, x1, top] of [[3, 2, 4], [6, 7, 2], [8, 9.5, 8]]) {
    PF.line(p, x0, 21, x1, top + 4, R.weed[2]);
    PF.box(p, x1 - 1, top, 2.2, 4.5, R.wood.slice(0, 4), { r: 1 });
    PF.px(p, Math.round(x1), top - 1, R.weed[3]);
  }
  PF.line(p, 4, 21, 1, 13, R.weed[3]); PF.line(p, 7, 21, 10, 15, R.weed[1]);
  PF.line(p, 1, 21, 9, 21, R.mud[1]);
  return PF.outline(p, { color: '#14200c' });
}
function mkMossRock(v) {
  const p = PF.create(14, 10);
  PF.ellipse(p, 6.5, 6, v ? 5.5 : 4.6, v ? 3.5 : 3, R.stone.slice(0, 4));
  if (v) PF.ellipse(p, 11, 7.2, 2.4, 1.8, R.stone.slice(0, 4));
  PF.ellipse(p, 5.5, 4, v ? 4.4 : 3.6, 2, R.moss, { clip: (x, y) => y < 5 + (x % 3 === 0 ? 1 : 0) });
  PF.px(p, 3, 5, R.moss[3]); PF.px(p, 8, 4, R.moss[3]);
  return PF.outline(p, { color: '#121a10' });
}
// a drowned dead tree: a split trunk with two bare branches
function mkSnag() {
  const p = PF.create(20, 26);
  PF.capsule(p, 9, 25, 10, 9, 2.8, 1.8, R.bark);
  PF.capsule(p, 10, 12, 16, 4, 1.2, 0.6, R.bark); PF.capsule(p, 9.5, 15, 3, 8, 1.2, 0.6, R.bark);
  PF.line(p, 14, 6, 17, 6, R.bark[2]); PF.line(p, 5, 9.5, 3, 12, R.bark[2]);
  PF.poly(p, [[8.5, 9], [10, 4], [11.5, 9]], R.bark);   // split top
  PF.line(p, 10, 14, 10, 22, R.bark[0]);
  PF.ellipse(p, 9.5, 25, 5, 1.3, R.moss, { flat: 0.4 });
  for (const [x, y] of [[8, 18], [11, 13]]) PF.px(p, x, y, R.moss[2]);
  PF.line(p, 15, 5, 15, 8, R.weed[2]); PF.line(p, 4, 10, 4, 13, R.weed[2]);   // weed hanging off the branches
  return PF.outline(p, { color: '#14100a' });
}
// a wet patch: dark mud with a puddle, the patch decor of the marsh
function mkMire(v) {
  const p = PF.create(40, 18);
  const n = (x, y) => (Math.sin(x * 1.3 + y * 2.7 + v) + Math.sin(x * 0.5 - y * 1.1)) * 0.07;
  PF.ellipse(p, 20, 9, 19, 8, ['#2a2a1c', '#302e1e'], { rim: false, dither: 0, flat: 0,
    clip: (x, y) => Math.hypot((x - 20) / 19, (y - 9) / 8) < 0.88 + n(x, y) });
  PF.ellipse(p, v ? 17 : 23, 9, v ? 9 : 7, 3.6, R.water, { rim: false, flat: 0.45, clip: (x, y) => Math.hypot((x - (v ? 17 : 23)) / (v ? 8 : 6), (y - 9) / 3) < 0.85 + n(y, x) * 2 });
  PF.px(p, v ? 14 : 21, 8, '#5a8a7a'); PF.px(p, v ? 15 : 22, 8, '#3e6a5c');
  for (const [x, y] of [[6, 9], [31, 11], [27, 5], [10, 13]]) PF.px(p, x, y, R.mud[2]);
  return p;
}
// a lily pad with a notch, now and then a white flower
function mkLily(v) {
  const p = PF.create(9, 6);
  PF.ellipse(p, 4.5, 3, 4, 2.4, R.weed.slice(1), { clip: (x, y) => !(x > 4 && Math.abs(y - 3) < (x - 4) * 0.5) });
  PF.px(p, 3, 2, R.weed[4]);
  if (v) { PF.px(p, 3, 1, '#ffffff'); PF.px(p, 4, 1, '#ffe0ee'); PF.px(p, 3, 0, '#ffffff'); PF.px(p, 2, 1, '#f0c8d8'); PF.px(p, 3, 2, '#f0d040'); }
  return PF.outline(p, { color: '#0c1a12' });
}
// marsh: a lantern of greenish marsh-fire hung from a crooked pole
function mkBogLamp(f) {
  const p = PF.create(16, 26);
  PF.capsule(p, 4, 25, 5, 4, 1.3, 1, R.bark);
  PF.capsule(p, 5, 4, 11, 3, 0.9, 0.8, R.bark);
  PF.ellipse(p, 4.5, 25, 3, 1, R.moss, { flat: 0.4 });
  PF.line(p, 11, 4, 11, 7, R.steel[1]);   // the chain, swaying a little
  const sw = [0, 0.5, 0, -0.5][f];
  PF.box(p, 8 + sw, 7, 6, 8, R.steel.slice(0, 3), { r: 0.6 });
  PF.box(p, 9 + sw, 8, 4, 6, ['#30500e', '#5a8a18', '#9ac430', '#d8f080'], { rim: false, flat: 0.3, dither: 0.8 });
  flick(p, 11 + sw, 12.5, f, R.marshL.slice(1), 1);
  PF.poly(p, [[7.5 + sw, 7.5], [11 + sw, 5], [14.5 + sw, 7.5]], R.steel.slice(0, 4), { flat: 0.4 });
  PF.box(p, 8 + sw, 14.5, 6, 1.4, R.steel.slice(0, 3), { r: 0.3 });
  return PF.outline(p, { color: '#121c10' });
}

// Алтарь обета: a raised round dais with runes in its rim, a standing stone behind it, a floating crystal
function mkAltarDais(f) {
  const p = PF.create(44, 24);
  PF.ellipse(p, 22, 13.5, 20.5, 9, R.stone.slice(0, 3), { flat: 0.6 });   // the side of the slab
  PF.ellipse(p, 22, 11, 20.5, 9, R.stone.slice(1, 5), { flat: 0.45 });     // the top
  PF.ellipse(p, 22, 10.6, 15, 6, R.stone.slice(0, 4), { flat: 0.7 });      // the worn floor, a step lower
  for (const [x, y] of [[9, 12], [33, 9], [17, 16], [29, 15], [14, 7]]) PF.px(p, x, y, R.stone[1]);   // cracks
  PF.line(p, 30, 14, 33, 15, R.stone[1]); PF.line(p, 11, 8, 13, 7, R.stone[1]);
  const lit = f === 1, rc = lit ? R.arcane : R.stone;
  for (let i = 0; i < 10; i++) {   // ten runes around the rim
    const a = i / 10 * Math.PI * 2 + 0.3, x = Math.round(22 + Math.cos(a) * 18), y = Math.round(11 + Math.sin(a) * 7.8);
    PF.px(p, x, y, rc[lit ? 3 : 0]); PF.px(p, x + (i % 2 ? 1 : -1), y, rc[lit ? 2 : 1]);
    if (i % 3 === 0) PF.px(p, x, y - 1, rc[lit ? 2 : 1]);
  }
  // a sun sign carved into the floor
  for (const [x, y] of [[0, -2], [0, 2], [-3, 0], [3, 0], [-2, -1], [2, -1], [-2, 1], [2, 1]]) PF.px(p, 22 + x, 10.5 + y, lit ? R.arcane[2] : R.stone[1]);
  PF.px(p, 22, 10.5, lit ? R.arcane[4] : R.stone[0]);
  return PF.outline(p, { color: '#14121e' });
}
function mkAltarStone(f) {
  const p = PF.create(16, 26);
  PF.poly(p, [[2.5, 25], [1.5, 15], [2.5, 8], [5.5, 2.5], [9.5, 1.5], [12.5, 5], [14, 13], [13.5, 25]], R.stone.slice(1, 5), { flat: 0.25 });
  PF.line(p, 3, 9, 5, 6, R.stone[1]); PF.px(p, 12, 18, R.stone[1]); PF.px(p, 13, 19, R.stone[1]);
  PF.ellipse(p, 8, 24.5, 6, 1.6, R.moss, { flat: 0.4 });
  PF.ellipse(p, 3.5, 22, 1.6, 2.4, R.moss, { flat: 0.4 });
  const rc = f === 1 ? R.arcane : R.stone;   // a carved eye-and-ray glyph
  for (const [x, y] of [[8, 8], [7, 9], [9, 9], [6, 10], [10, 10], [7, 11], [9, 11], [8, 12], [8, 14], [8, 15], [6, 16], [10, 16], [8, 17], [8, 18]]) PF.px(p, x, y, rc[f === 1 ? 3 : 1]);
  PF.px(p, 8, 10, rc[f === 1 ? 4 : 0]);
  PF.line(p, 4, 20, 6, 21, R.stone[1]); PF.line(p, 11, 5, 12, 7, R.stone[3]);
  return PF.outline(p, { color: '#14121e' });
}
// Странствующий торговец: an old peddler under a wide-brimmed hat, grey beard, patched travelling cloak, a tall pack
// heaped with a rolled rug, a pot and bundles, a staff with a lantern hanging from it (frame 1: the flame flickers)
const PEDDLER = ['#1e140e', '#3a2616', '#5c3c22', '#80583a', '#a87e58'];
const PATCH = ['#1a2a3a', '#2a4460', '#3e6488', '#5a88b0'];
function mkTrader(f) {
  const p = PF.create(26, 30);
  // the tall pack behind: a frame of poles, a rolled rug across the top, a copper pot, bundles
  PF.line(p, 4, 6, 4, 25, R.wood[1]); PF.line(p, 11, 6, 11, 23, R.wood[1]);
  PF.box(p, 3.5, 9.5, 9, 13, R.leather, { r: 1, flat: 0.4 });
  for (const y of [12, 16, 20]) PF.line(p, 4, y, 11.5, y, R.leather[1]);
  PF.capsule(p, 2, 8.5, 10.5, 8.5, 2.1, 2.1, R.red.slice(0, 4), { bias: 0.4 }); PF.line(p, 3, 7.5, 10, 7.5, R.red[2]);
  for (const x of [4, 7, 10]) PF.px(p, x, 9.5, R.gold[2]);
  PF.ellipse(p, 2, 8.5, 1.2, 2, R.red.slice(1, 4), { rim: false }); PF.px(p, 2, 8.5, R.red[0]);   // the rolled end
  PF.ellipse(p, 5, 13.5, 2.4, 2.2, R.rust, { bias: 0.4 }); PF.px(p, 4.2, 12.6, R.rust[3]);   // the copper pot
  PF.box(p, 7.5, 17.5, 4.5, 3.5, PATCH, { r: 0.6, flat: 0.5 });   // a blue bundle
  // staff with a lantern on a hook, held out in front
  PF.line(p, 21.5, 28, 21.5, 4, R.wood[2]); PF.line(p, 21.5, 4, 24, 4, R.wood[2]);
  PF.line(p, 24, 4, 24, 6, R.steel[1]);
  PF.box(p, 22.5, 6.5, 3, 4, R.steel.slice(0, 3), { r: 0.5, rim: false, flat: 0.6 });
  PF.px(p, 24, 8, f === 1 ? R.ember[3] : R.ember[4]); PF.px(p, 24, 9, R.ember[2]);
  // boots and a long cloak
  PF.ellipse(p, 11.5, 28.4, 2.3, 1.2, R.leather); PF.ellipse(p, 16, 28.4, 2.3, 1.2, R.leather);
  PF.poly(p, [[10, 13], [18, 13], [19.6, 27.6], [8.4, 27.6]], PEDDLER, { vShade: 0.6, bias: 0.35 });
  PF.box(p, 15.5, 21.5, 3, 3, PATCH, { rim: false, flat: 0.6 }); PF.px(p, 16, 22, PATCH[3]);   // a patch
  PF.line(p, 10, 19, 18.6, 19, R.leather[1]); PF.ellipse(p, 12, 21, 1.5, 1.6, R.gold, { rim: false });   // belt and coin purse
  // arm out to the staff
  PF.capsule(p, 17, 14.5, 20.6, 17, 1.6, 1.4, PEDDLER, { bias: 0.3 }); PF.ellipse(p, 21.3, 17, 1.3, 1.3, R.skin);
  // face, a long grey beard, the wide hat with a feather
  PF.ellipse(p, 15.3, 10.2, 2.8, 3, R.skin);
  PF.poly(p, [[12.6, 11.4], [18.2, 11.2], [17.4, 16.6], [15.2, 18.4], [13.2, 15.6]], R.bone.slice(0, 4), { bias: 0.4 });
  PF.line(p, 14.6, 11.6, 17.8, 11.4, R.bone[3]);
  PF.px(p, 16.2, 9.8, INK); PF.px(p, 18.2, 10.8, R.skin[1]);
  PF.ellipse(p, 14.5, 7, 7.5, 1.7, PEDDLER, { bias: 0.4 });   // brim
  PF.poly(p, [[11.5, 7], [12.5, 2.5], [16.5, 2], [17.5, 7]], PEDDLER, { bias: 0.35 });   // crown
  PF.line(p, 11.8, 6, 17.2, 6, R.red[2]);   // hatband
  PF.line(p, 12, 5, 9.5, 1, R.gold[3]); PF.px(p, 10, 2, R.gold[2]);   // feather
  return PF.outline(p);
}

function mkAltarGem(f) {
  const p = PF.create(9, 13), rc = f === 1 ? R.arcane : ['#2a2240', '#4a3c70', '#7a68a8', '#b0a0d8', '#e0d8f4'];
  PF.poly(p, [[4.5, 0.5], [8, 6], [4.5, 12.5], [1, 6]], rc.slice(0, 4), { flat: 0.2 });
  PF.line(p, 4, 2, 4, 9, rc[4]); PF.px(p, 3, 4, rc[3]);
  return PF.outline(p, { color: '#120a24' });
}

// Лунный серп: a crescent blade; the eclipse one is dark with a silver rim
const MOON = ['#3a3f66', '#7c86b8', '#c4cdf0', '#f2f5ff', '#ffffff'];
const DUSK = ['#120a26', '#2c1a5a', '#4c3394', '#7a62c8', '#b7a6f2'];
function crescent(p, cx, cy, r, ramp, cut = 0.62) {
  const ox = cx + r * 0.42, oy = cy - r * 0.32, rr = r * cut + 0.6;
  PF.ellipse(p, cx, cy, r, r, ramp, { bias: 0.45, clip: (x, y) => Math.hypot(x + 0.5 - ox, y + 0.5 - oy) > rr });
}
function mkSickle() {
  const p = PF.create(13, 13);
  crescent(p, 6.5, 6.5, 5.6, MOON);
  PF.px(p, 2, 6, '#ffffff'); PF.px(p, 3, 9, MOON[3]);
  return PF.outline(p, { color: '#1c2448' });
}
function mkSickleBig() {
  const p = PF.create(19, 19);
  crescent(p, 9.5, 9.5, 8.4, MOON);
  crescent(p, 9.2, 9.8, 7, DUSK, 0.66);
  PF.px(p, 2, 9, '#ffffff'); PF.px(p, 3, 13, MOON[4]); PF.px(p, 4, 4, MOON[3]);
  return PF.outline(p, { color: '#120a26' });
}

// Зеркальный диск: a polished silver disc in a brass rim with a little brass boss, lit from the upper left; the glint across
// its face turns an eighth each frame (it is drawn by its spin, not rotated, so the pixels stay square). `kind`: 'disc',
// 'discBig' (крупнее, the last level) or 'discPearl' (Перламутровое зерцало: a pearly rim, a face washed with rainbow sheen)
const DISC_LOOK = {
  disc:      { n: 11, rim: ['#7a4c18', '#c4903a', '#ffe08a'], face: ['#6f7b9c', '#aab6d0', '#dfe8f6'], boss: '#ffd56a', line: '#1c2448' },
  discBig:   { n: 13, rim: ['#7a4c18', '#c4903a', '#ffe08a'], face: ['#6f7b9c', '#aab6d0', '#dfe8f6'], boss: '#ffd56a', line: '#1c2448' },
  discPearl: { n: 15, rim: ['#7a6496', '#c8b0dc', '#fff6fc'], face: ['#ffd6ec', '#d6f4ff', '#fff1c4', '#e8dcf0'], boss: '#ffffff', line: '#3a2a4a', sheen: true },
};
function mkDisc(kind, f) {
  const L = DISC_LOOK[kind], N = L.n, c = N / 2, R = N / 2 - 0.6, p = PF.create(N, N), ga = f * Math.PI / 4;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, d = Math.hypot(dx, dy);
    if (d > R) continue;
    const lit = -(dx + dy) / (d || 1) / Math.SQRT2;   // 1 toward the upper left
    if (d > R - 1.3) { PF.px(p, x, y, L.rim[lit > 0.35 ? 2 : lit > -0.35 ? 1 : 0]); continue; }
    if (L.sheen) { PF.px(p, x, y, L.face[Math.floor((dx * 0.6 + dy * 0.4 + d * 0.5 + 40) / 1.6) % 4]); continue; }
    const k = lit * d / R + ((x + y) % 2 ? 0.08 : -0.08);   // a soft dither between the three shades
    PF.px(p, x, y, L.face[k > 0.25 ? 2 : k > -0.3 ? 1 : 0]);
  }
  const gx = Math.cos(ga), gy = Math.sin(ga), G = R - 2;   // the glint across the face through the boss
  for (let t = -G; t <= G; t += 0.5) PF.px(p, Math.floor(c + gx * t), Math.floor(c + gy * t), Math.abs(t) < G * 0.55 ? '#ffffff' : (L.sheen ? '#fff6fc' : L.face[2]));
  PF.px(p, Math.floor(c), Math.floor(c), L.boss);
  if (N > 11) for (const [x, y] of [[-1, 0], [0, -1]]) PF.px(p, Math.floor(c) + x, Math.floor(c) + y, L.boss);
  return PF.outline(p, { color: L.line });
}

// Громовой свиток: a sealed scroll with a lightning rune
function mkScroll() {
  const p = PF.create(15, 12);
  PF.box(p, 3, 2, 9, 8, ['#8a6a3a', '#cfae78', '#efd9a8', '#fff3d6'], { r: 0.5, flat: 0.5 });
  PF.capsule(p, 2, 1.5, 2, 10.5, 1.8, 1.8, ['#6e4a20', '#b08848', '#dcc08a'], {});
  PF.capsule(p, 12.5, 1.5, 12.5, 10.5, 1.8, 1.8, ['#6e4a20', '#b08848', '#dcc08a'], {});
  PF.line(p, 8, 2, 6, 5, R.blue[1]); PF.line(p, 6, 5, 9, 5, R.blue[1]); PF.line(p, 9, 5, 6, 9, R.blue[1]);
  PF.px(p, 9, 2, R.blue[2]); PF.px(p, 7, 5, R.blue[3]); PF.px(p, 5, 9, R.blue[2]);
  PF.box(p, 6, 9.5, 3, 2.2, R.red, { r: 0.8 });
  return PF.outline(p);
}
// Боевой барабан: a little red war drum, gold hoops, a zigzag cord, two sticks crossed over its head
function mkDrum() {
  const p = PF.create(15, 15);
  PF.box(p, 2, 6, 11, 7, ['#40091a', '#6e1424', '#a52a30', '#cc3434'], { r: 0.6 });
  PF.ellipse(p, 7.5, 12.4, 5.4, 1.4, R.gold, { rim: false });
  PF.ellipse(p, 7.5, 6, 5.5, 2, R.gold, { rim: false });
  PF.ellipse(p, 7.5, 5.8, 4.4, 1.3, ['#8a7556', '#d9c79e', '#f6ecd2'], { flat: 0.5, rim: false });
  for (let x = 3; x <= 12; x++) PF.px(p, x, 8 + [0, 1, 2, 2, 1, 0][(x - 3) % 6] , x % 3 ? R.gold[2] : R.gold[3]);   // the cord, laced hoop to hoop
  PF.line(p, 2, 1, 6, 5, R.wood[3]); PF.line(p, 13, 1, 9, 5, R.wood[3]);
  PF.px(p, 2, 1, R.wood[4]); PF.px(p, 13, 1, R.wood[4]); PF.px(p, 3, 10, R.red[3]);
  return PF.outline(p);
}
// Банка светлячков: a stoppered glass jar, dark inside, with fireflies glowing yellow-green that move between the two frames
function mkFlies(f) {
  const p = PF.create(13, 16);
  PF.box(p, 1.5, 5, 10, 10.5, ['#122418', '#1c3a24', '#26502e'], { r: 2.2, rim: false });
  PF.box(p, 2.5, 3.6, 8, 2, R.glass, { r: 0.5, rim: false });   // the neck
  PF.box(p, 3, 0.8, 7, 3.2, R.wood, { r: 0.8 });                  // the cork
  PF.line(p, 2.5, 7, 2.5, 13, R.glass[2]); PF.px(p, 2.5, 6.4, R.glass[3]); PF.px(p, 3.5, 14.4, R.glass[1]);   // light on the glass
  PF.line(p, 10.5, 7, 10.5, 12, R.glass[1]);
  for (const [x, y] of f ? [[5, 8], [8, 11], [6, 13], [8.5, 7.5]] : [[7, 8.5], [5, 11.5], [8.5, 13], [5.5, 7]]) {
    PF.px(p, x - 1, y, '#6f9a3a'); PF.px(p, x + 1, y, '#6f9a3a'); PF.px(p, x, y - 1, '#6f9a3a'); PF.px(p, x, y + 1, '#6f9a3a');
    PF.px(p, x, y, '#f4ffa8');
  }
  return PF.outline(p);
}
// Ржавый ключ: an old iron key gone rusty: a round bow with a hole at the top left, the shank slanting down to the right,
// two teeth on its bit, a twist of faded red cord through the bow
const KEY_IRON = ['#2a1810', '#5a3222', '#8e5a36', '#c08850', '#e8c08a'];
function mkKey() {
  const p = PF.create(13, 14);
  PF.fill(p, 0, 0, 8, 8, (x, y) => { const d = Math.hypot(x - 4, y - 4); return d <= 3.6 && d >= 1.4 ? [(x - 4) / 3.6, (y - 4) / 3.6, 0.6] : null; }, KEY_IRON.slice(1), { bias: 0.5 });   // the bow
  for (let i = 0; i <= 6; i++) { PF.px(p, 6 + i, 6 + i, i % 3 === 1 ? KEY_IRON[4] : KEY_IRON[3]); PF.px(p, 7 + i, 6 + i, KEY_IRON[2]); PF.px(p, 6 + i, 7 + i, KEY_IRON[1]); }   // the shank
  for (const [i, L] of [[3, 2], [5, 3]]) for (let k = 1; k <= L; k++) { PF.px(p, 6 + i - k, 6 + i + k, KEY_IRON[k === L ? 1 : 2]); PF.px(p, 7 + i - k, 6 + i + k, KEY_IRON[1]); }   // the bit's two teeth
  PF.px(p, 2, 2, KEY_IRON[4]); PF.px(p, 3, 1, KEY_IRON[3]);   // a glint on the bow
  for (const [x, y] of [[5, 6], [3, 7], [10, 9]]) PF.px(p, x, y, '#3e6a5a');   // verdigris spots
  PF.px(p, 1, 6, R.red[2]); PF.px(p, 0, 7, R.red[1]); PF.px(p, 1, 8, R.red[2]);   // the cord
  return PF.outline(p);
}
// Летучая ступа: a witch's mortar, a tub of dark old staves narrow at the waist and flared at the foot, two iron hoops, a
// carved eye on its belly that glows green. `mortarTub` part 0: the whole of it, dark inside (drawn behind him who stands in
// it); part 1: its front from the rim's near edge down (drawn over his legs). `mortarBroom`: her besom, f = where it is in its sweep.
// `mortar`: the small one lying in wait by a broken lantern, its broom stuck in it
// Невод: a cast net dropped by a broken lantern: gathered in a knot with a loop of rope at the top, its mesh spreads in a
// bell to a hem with red floats. f 1: a glint runs over it
const NET_TWINE = ['#2c1f16', '#6b4f30', '#a5824f', '#dcc488', '#fbf1cc'], NET_CORK = ['#5a1a16', '#a8342a', '#e0604a', '#ffb49a'];
function mkSeine(f) {
  const p = PF.create(20, 17), cx = 9.5;
  for (let y = 5; y <= 14; y++) {
    const q = (y - 5) / 9, half = 1.6 + 7.6 * Math.pow(q, 0.75);
    for (let x = 0; x < 20; x++) {
      const u = (x - cx) / half; if (Math.abs(u) > 1) continue;
      if (y === 14 && Math.abs(u) > 0.86) continue;
      const w = q * 2.1, a = (((u * 1.9 + w) % 1) + 1) % 1, b = (((u * 1.9 - w) % 1) + 1) % 1, t = 1.9 / half * 0.62;   // two sets of strands cross in diamonds
      PF.px(p, x, y, a < t || b < t || Math.abs(u) > 1 - 1 / half ? NET_TWINE[u < -0.35 ? 4 : u < 0.45 ? 3 : 2] : NET_TWINE[u < 0.2 ? 1 : 0]);
    }
  }
  for (const [x, y, c] of [[8, 1, 3], [9, 0, 4], [10, 0, 4], [11, 1, 3], [12, 2, 2], [11, 3, 2], [8, 2, 3], [9, 3, 3], [10, 3, 2]]) PF.px(p, x, y, NET_TWINE[c]);   // the loop of its rope
  for (let x = 8; x <= 11; x++) { PF.px(p, x, 4, NET_CORK[x < 9 ? 3 : x < 11 ? 2 : 1]); }   // bound with a red cord
  for (const [x, y] of [[0, 12], [4, 14], [8, 14], [12, 14], [17, 12]]) {   // the floats
    PF.px(p, x, y, NET_CORK[3]); PF.px(p, x + 1, y, NET_CORK[2]); PF.px(p, x + 2, y, NET_CORK[1]); PF.px(p, x, y + 1, NET_CORK[2]); PF.px(p, x + 1, y + 1, NET_CORK[1]); PF.px(p, x + 2, y + 1, NET_CORK[0]);
  }
  if (f) for (const [x, y] of [[6, 8], [5, 9], [4, 10], [11, 7]]) PF.px(p, x, y, '#ffffff');
  return PF.outline(p);
}
// Сапоги-скороходы. One boot, painted in its own space (ankle at 0,0, toe to the right, 13 high) and turned by `ang`, `k` × as big:
// red morocco, a gold cuff, sole and heel, the toe curled up, a star on the shaft. `league`: the pair by a broken lantern (f 1: one heel up);
// `lgboot`: one boot, turned from −60° to 60° in eleven steps; `lgfoot`: the same small, on his feet
const BOOT_RED = ['#5a0c1c', '#9a1a2a', '#d4303a', '#ff6a54', '#ffb49a'], BOOT_GOLD = ['#8a5a14', '#e0a030', '#ffe08a'];
function bootAt(p, cx, cy, ang, k, star = true) {
  const c = Math.cos(ang), n = Math.sin(ang);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const dx = (x - cx) / k, dy = (y - cy) / k, u = dx * c + dy * n, v = dy * c - dx * n, w = 2.5 + Math.max(0, -v) * 0.09;
    let q = null;
    if (v >= -8.4 && v < 1 && Math.abs(u) <= w) q = v < -6.2 ? BOOT_GOLD[u < -0.8 ? 2 : u < 1.4 ? 1 : 0] : BOOT_RED[u < -1.3 ? 3 : u < 1.2 ? 2 : 1];
    else if (v >= 0 && v < 4.4 && u > -3 && u < 7.4 && v > (u - 2) * 0.42) q = v > 3.4 ? BOOT_GOLD[0] : BOOT_RED[v < 1 + (u - 2) * 0.42 && u > 1 ? 3 : u > 5 ? 1 : 2];
    else if (Math.hypot(u - 7.2, v - 1.6) < 1.7 && !(Math.hypot(u - 6.4, v - 0.6) < 0.8)) q = BOOT_RED[u > 7.6 ? 1 : 3];   // the curl of the toe
    else if (v >= 4.4 && v < 5.8 && u > -3 && u < -0.6) q = BOOT_GOLD[0];
    if (q && star && Math.abs(u - 0.1) + Math.abs(v + 3) < 1.3) q = BOOT_GOLD[2];
    if (q) PF.px(p, x, y, q);
  }
}
function mkLeague(f) {
  const p = PF.create(25, 21);
  bootAt(p, 8, 10 - (f ? 2 : 0), f ? 0.42 : 0, 1);
  bootAt(p, 14, 12, 0, 1);
  PF.outline(p);
  for (const [x, y, c] of f ? [[3, 17, '#ffe08a'], [1, 15, '#ffffff'], [5, 19, '#ffb04a']] : [[22, 3, '#ffe08a'], [22, 2, '#fff6d8'], [21, 3, '#fff6d8'], [23, 3, '#fff6d8'], [22, 4, '#fff6d8']]) PF.px(p, x, y, c);
  return p;
}
function mkLgBoot(f) { const p = PF.create(25, 25); bootAt(p, 11, 13, (f - 5) * Math.PI / 15, 1); return PF.outline(p); }
function mkLgFoot(f) { const p = PF.create(15, 15); bootAt(p, 6, 8, (f - 5) * Math.PI / 15, 0.58, false); return PF.outline(p); }

// Скатерть-самобранка. `clothtile`: a strip of the cloth lying across its way, turned by a 24th of half a circle (f 0…23, 24…47 the
// pattern half a step on, 48…71 only its shade); the tiles overlap like scales, so the cloth bends smoothly. `clothroll`: what is still
// rolled up, by the way it rolls (12 to half a circle, two frames of the roll, three thicknesses). `clothdish`: eight dishes, whole
// (f 0…7) and half eaten (8…15), and an empty plate (16). `clothsack`: the knot with the guests in it, three sizes, f % 2 stretched.
// `cloth`: folded up, as it lies by a broken lantern
const CLOTH_LINEN = ['#8f7f88', '#c4b4b2', '#e6dace', '#fbf4e6', '#ffffff'], CLOTH_STITCH = ['#7a1424', '#c4283a', '#f0585a'];
function linenAt(u, v) {   // the pattern: u along the way, v across it (both in pixels): a stitched band down each side, diamonds and dots in it
  const w = Math.abs(v), m = ((u % 13.6) + 13.6) % 13.6 - 6.8;
  if (w > 14.4) return null;
  if (w > 12.4) return Math.abs(m) % 3.4 < 1.7 ? CLOTH_LINEN[3] : null;   // the fringe
  if (w > 11.2) return CLOTH_STITCH[1];
  if (w > 10.2) return CLOTH_LINEN[2];
  if (Math.abs(m) + Math.abs(w - 7.4) * 1.1 <= 2.7) return Math.abs(m) + Math.abs(w - 7.4) * 1.1 <= 0.9 ? CLOTH_LINEN[4] : CLOTH_STITCH[1];
  if (Math.abs(Math.abs(m) - 6.8) + Math.abs(w - 7.4) <= 1.3) return CLOTH_STITCH[2];
  if (w > 3.4 && w < 4.5) return Math.abs(m) % 3.4 < 1.7 ? CLOTH_STITCH[2] : CLOTH_LINEN[3];
  return w < 1 && Math.abs(m) < 1 ? CLOTH_LINEN[2] : (Math.floor(u / 2) + Math.floor(v / 2)) % 2 ? CLOTH_LINEN[3] : CLOTH_LINEN[4];
}
function mkClothTile(f) {
  const p = PF.create(33, 33), a = (f % 24) * Math.PI / 24, c = Math.cos(a), n = Math.sin(a), k = Math.floor(f / 24);
  for (let y = 0; y < 33; y++) for (let x = 0; x < 33; x++) {
    const dx = x - 16, dy = y - 16, u = dx * c + dy * n, v = dy * c - dx * n;
    if (u < -4.4 || u > 5.2) continue;
    const q = linenAt(u + (k === 1 ? 6.8 : 0), v);
    if (q) PF.px(p, x, y, k === 2 ? '#0c0614' : q);
  }
  return p;
}
function mkClothRoll(f) {
  const R = [4, 6, 8][Math.floor(f / 24)], ph = Math.floor(f / 12) % 2, a = (f % 12) * Math.PI / 12, c = Math.cos(a), n = Math.sin(a), p = PF.create(45, 45);
  for (let y = 0; y < 45; y++) for (let x = 0; x < 45; x++) {
    const dx = x - 22, dy = y - 22 + R * 0.4, u = dx * c + dy * n, v = dy * c - dx * n;
    if (Math.abs(u) > R + 0.3 || Math.abs(v) > 14.5) continue;
    const lit = (-dy * 0.8 - dx * 0.35) / R, w = Math.abs(v), t = Math.asin(Math.max(-1, Math.min(1, u / R))) * 2.2 + ph * 1.1;
    let q = CLOTH_LINEN[Math.max(0, Math.min(4, Math.round(2.6 + lit * 1.9)))];
    if (w > 11 && w < 12.8) q = CLOTH_STITCH[lit > 0.2 ? 2 : lit > -0.5 ? 1 : 0];
    else if (w > 5.5 && w < 9.5 && Math.abs(((t % 2.2) + 2.2) % 2.2 - 1.1) + Math.abs(w - 7.4) * 0.35 < 0.8) q = CLOTH_STITCH[lit > -0.3 ? 1 : 0];
    if (w > 13.4) q = Math.hypot(u, 0) % 2.4 < 1.1 ? CLOTH_LINEN[1] : CLOTH_LINEN[3];   // its rolled edge
    PF.px(p, x, y, q);
  }
  return PF.outline(p);
}
function mkClothDish(f) {
  const p = PF.create(15, 13), k = f % 8, half = f > 7;
  PF.ellipse(p, 7, 8.4, 6, 3.4, ['#5a6a8a', '#94a8c8', '#dce8f6', '#ffffff'], { bias: 0.3 });   // the plate
  if (f === 16) { for (const [x, y] of [[5, 8], [8, 9], [9, 7], [6, 7]]) PF.px(p, x, y, '#c8863a'); return PF.outline(p); }
  const F = PF.create(15, 13), W = ['#5a2410', '#a4521c', '#dc8c34', '#ffc866', '#fff0b0'];
  if (k === 0) { PF.ellipse(F, 7, 6.6, 4.8, 3, W); for (const x of [4, 7, 10]) PF.line(F, x, 5, x - 1, 8, W[1]); PF.line(F, 3, 7, 11, 6, W[1]); }   // a pie with a lattice on it
  else if (k === 1) { PF.ellipse(F, 6.2, 6.2, 4.4, 3, ['#4a1a0c', '#8e3a16', '#c8642a', '#f0a050', '#ffdc9a']); PF.line(F, 10, 6, 12.4, 3.6, '#fff4dc'); PF.px(F, 12, 3, '#ffffff'); PF.px(F, 13, 4, '#ffffff'); }   // a roast goose
  else if (k === 2) { for (let i = 0; i < 4; i++) PF.ellipse(F, 7, 8 - i * 1.5, 4.4, 1.5, W.slice(1)); PF.px(F, 7, 3, '#fff7c0'); PF.px(F, 8, 3, '#ffe25a'); PF.px(F, 7, 2, '#ffffff'); }   // pancakes, butter on top
  else if (k === 3) { PF.ellipse(F, 6.6, 6.2, 3.1, 3.6, ['#2a1c5a', '#4a44a4', '#7a86e0', '#c4d4ff']); for (let y = 0; y < 3; y++) PF.line(F, 5, y + 1, 8, y + 1, y ? '#7a86e0' : '#ffe9a0'); PF.line(F, 10, 4, 10, 7, '#4a44a4'); }   // a jug of kvass
  else if (k === 4) { for (const [x, y] of [[4.4, 6.6], [9.4, 6.6], [7, 4.2]]) { PF.ellipse(F, x, y, 2.3, 2.2, ['#6a0c1c', '#c2202c', '#f2503c', '#ffb088']); PF.px(F, x, y - 2.4, '#3a7a2a'); } }   // apples
  else if (k === 5) { PF.ellipse(F, 6, 7, 4.6, 2, ['#2a4a5a', '#5a8ea0', '#a4d4dc', '#f0ffff']); PF.poly(F, [[10, 7], [13.4, 4.6], [13.4, 9.4]], ['#5a8ea0', '#a4d4dc', '#f0ffff']); PF.px(F, 3, 6, '#10202a'); PF.px(F, 7, 8, '#ffd84a'); }   // a fish
  else if (k === 6) { PF.ellipse(F, 7, 6.6, 3.4, 3.4, W); for (let x = 4; x <= 10; x++) for (let y = 1; y < 4 + (x % 2); y++) if (Math.hypot(x - 7, (y - 4) * 0.9) < 3.7) PF.px(F, x, y, y < 3 ? '#ffffff' : '#f2e6f0'); PF.px(F, 6, 2, '#f0585a'); PF.px(F, 8, 3, '#6cc858'); }   // an iced loaf
  else { PF.ellipse(F, 7, 7, 4.8, 2.6, ['#2c4a8a', '#5a86cc', '#b4d4ff']); PF.ellipse(F, 7, 5.6, 3.8, 1.7, ['#8a1208', '#e0401c', '#ff8a4a', '#ffd0a0']); PF.line(F, 10, 4, 12, 1, '#d8a04a'); }   // red caviar, a wooden spoon in it
  for (let y = 0; y < 13; y++) for (let x = 0; x < 15; x++) { const c = PF.get(F, x, y); if (c && !(half && (x + y * 0.5 > 9.5 + (y % 2) || y < 4))) PF.px(p, x, y, c); }
  if (half) for (const [x, y] of [[10, 9], [11, 7], [9, 10]]) PF.px(p, x, y, '#c8863a');
  return PF.outline(p);
}
function mkClothSack(f) {
  const z = Math.floor(f / 2), s = f % 2, R = [9, 12, 15][z], p = PF.create(41, 41), ry = R * (s ? 1.02 : 0.84), rx = R * (s ? 0.92 : 1.08), cy = 39 - ry, top = cy - ry;
  for (const m of [-1, 1]) { PF.poly(p, [[20, top + 3], [20 + m * R * 0.5, top - 5.5], [20 + m * R * 0.88, top - 3], [20 + m * R * 0.4, top + 3]], CLOTH_LINEN); PF.line(p, 20 + m * R * 0.52, top - 5, 20 + m * R * 0.86, top - 2.4, CLOTH_STITCH[1]); }   // the ears of the knot
  PF.ellipse(p, 20, cy, rx, ry, CLOTH_LINEN, { bias: 0.2 });
  for (let x = Math.ceil(20 - rx); x <= 20 + rx; x++) {   // the stitched border, sagging round it
    const q = (x - 20) / rx, y = cy + ry * 0.36 + Math.sqrt(Math.max(0, 1 - q * q)) * ry * 0.34;
    if (PF.get(p, x, Math.round(y))) { PF.px(p, x, y, CLOTH_STITCH[q > 0.5 ? 0 : 1]); if (x % 4 === 0) { PF.px(p, x, y - 2, CLOTH_STITCH[1]); PF.px(p, x - 1, y - 3, CLOTH_STITCH[2]); PF.px(p, x + 1, y - 3, CLOTH_STITCH[2]); PF.px(p, x, y - 4, CLOTH_STITCH[1]); } }
  }
  for (const [m, l] of [[-0.5, 0.6], [0.1, 0.75], [0.55, 0.55]]) PF.line(p, 20 + m * 3, top + 3, 20 + m * rx, top + 3 + ry * l, CLOTH_LINEN[1]);   // folds running from the knot
  PF.ellipse(p, 20, top + 2, 3.4, 2.6, CLOTH_LINEN.slice(1));
  return PF.outline(p);
}
function mkCloth(f) {
  const p = PF.create(21, 18);
  for (let i = 0; i < 4; i++) for (let y = 0; y < 3; y++) for (let x = 0; x < 17; x++) {   // four folds, one on another
    const X = 2 + x + (i === 3 ? 0 : i % 2), Y = 14 - i * 3 + y;
    PF.px(p, X, Y, y === 2 ? CLOTH_LINEN[1] : x < 2 ? CLOTH_LINEN[4] : x > 14 ? CLOTH_LINEN[2] : CLOTH_LINEN[y ? 3 : 4]);
    if (x === 4 || x === 12) PF.px(p, X, Y, CLOTH_STITCH[y === 2 ? 0 : 1]);
    if (y === 1 && (x === 8 || x === 7 || x === 9)) PF.px(p, X, Y, CLOTH_STITCH[x === 8 ? 2 : 1]);
  }
  for (let x = 2; x < 19; x += 2) PF.px(p, x, 17, CLOTH_STITCH[1]);   // the fringe
  PF.ellipse(p, 10, 3.6, 4.6, 2.4, ['#5a2410', '#a4521c', '#dc8c34', '#ffc866', '#fff0b0']); PF.line(p, 7, 3, 12, 5, '#a4521c'); PF.line(p, 8, 5, 13, 3, '#a4521c');   // and a pie, for a start
  PF.outline(p);
  if (f) for (const [x, y] of [[16, 3], [16, 2], [16, 4], [15, 3], [17, 3]]) PF.px(p, x, y, '#ffffff');
  return p;
}
// Репка. `turbig`: the giant turnip in the ground with the earth heaped round it, f 0…5 how it grows, 6 half out of it as they lean back.
// `turleaf`: its leaves, three sizes of five leans (0 left … 4 right), rooted at the bottom middle. `turfly`: the whole of it, tumbling, a
// twelfth of a turn a frame. `turhalf`: split in two where it fell. `turslice`: a slice to eat. `turnip`: a small one, by a broken lantern
const TUR_SKIN = ['#8a4210', '#cc7c18', '#f4b830', '#ffde68', '#fff6c0'], TUR_FLESH = ['#c8a050', '#ecd48a', '#fbf0c0', '#fffbe6'];
const TUR_LEAF = ['#123f24', '#1f6e34', '#3a9c40', '#74cc4c', '#c4f27a'], TUR_EARTH = ['#24140e', '#472a1a', '#6e4629', '#966a40', '#b98d5a'];
function turLeaf(p, x0, y0, L, a, curl, w) {   // one leaf L long: it sets out along `a`, bends by `curl`, w at its widest
  let x = x0, y = y0;
  for (let i = 0; i <= L * 2; i++) {
    const q = i / (L * 2), b = a + curl * q * q, W = q < 0.18 ? 0.5 : w * Math.sin(Math.PI * Math.pow((q - 0.18) / 0.82, 0.75)) * (i % 7 < 2 ? 0.78 : 1) + 0.4;
    for (let r = -W; r <= W; r += 0.6) {
      const X = Math.round(x - Math.sin(b) * r), Y = Math.round(y + Math.cos(b) * r), up = -Math.cos(b) * r;   // (its upper side takes the light)
      PF.px(p, X, Y, TUR_LEAF[Math.max(0, Math.min(4, (up > 0 ? 3 : 2) - (Math.abs(r) > W - 0.8 ? 1 : 0) + (q > 0.8 && up > 0 ? 1 : 0)))]);
    }
    x += Math.cos(b) * 0.5; y += Math.sin(b) * 0.5;
  }
  x = x0; y = y0;
  for (let i = 0; i <= L * 1.7; i++) { const q = i / (L * 2), b = a + curl * q * q; PF.px(p, Math.round(x), Math.round(y), TUR_LEAF[q < 0.4 ? 4 : 3]); x += Math.cos(b) * 0.5; y += Math.sin(b) * 0.5; }   // the pale rib
}
function mkTurLeaf(f) {
  const z = Math.floor(f / 5), lean = f % 5 - 2, k = [0.4, 0.7, 1][z], p = PF.create(65, 45);
  for (const [d, l, w] of [[-1.15, 21, 3.6], [1.15, 21, 3.6], [-0.62, 26, 4.2], [0.62, 26, 4.2], [-0.2, 30, 4.4], [0.26, 28, 4.2]])
    turLeaf(p, 32 + d * 3 * k, 42, l * k, -Math.PI / 2 + d * 0.72 + lean * 0.24, d * 0.7 + lean * 0.42, w * (0.45 + 0.55 * k));
  return PF.outline(p);
}
function mkTurBig(f) {
  const k = [0.22, 0.4, 0.58, 0.76, 0.9, 1, 1][f], p = PF.create(69, 47), rx = 24 * k, ry = 20 * k, g = 34, cy = g - 7 * k - (f === 6 ? 7 : 0), E = 27 * k + 3;
  PF.ellipse(p, 34, g + 1, E + 2, 7.5 * k + 1.5, TUR_EARTH.slice(0, 3), { bias: -0.2 });   // the hole it sits in, and the earth it has pushed up
  PF.ellipse(p, 34, cy, rx, ry, TUR_SKIN, { bias: 0.12 });
  for (const [h, c] of [[0.12, 1], [-0.32, 2]]) for (let x = Math.ceil(34 - rx); x <= 34 + rx; x++) {   // rings round it
    const q = (x - 34) / rx, y = cy + ry * h + Math.sqrt(Math.max(0, 1 - q * q)) * ry * 0.2;
    if (Math.abs(q) < 0.9 && (x * 7 + c * 3) % 5 > 1) PF.px(p, x, Math.round(y), TUR_SKIN[q < -0.2 ? c + 1 : c]);
  }
  for (let y = Math.floor(cy - ry); y < cy - ry * 0.62; y++) for (let x = Math.ceil(34 - rx); x <= 34 + rx; x++) if (PF.get(p, x, y) && (y < cy - ry * 0.78 || (x + y) % 2)) PF.px(p, x, y, x < 33 ? '#c2d85a' : '#8fae3a');   // green about the crown
  for (let x = Math.floor(34 - E - 2); x <= 34 + E + 2; x++) {   // the front edge of the hole covers its foot
    const q = (x - 34) / (E + 2.5); if (Math.abs(q) >= 1) continue;
    const y0 = Math.round(g + 0.5 + Math.sqrt(1 - q * q) * (6 * k + 0.5)) - ((x * 13) % 5 === 0 ? 1 : 0);
    for (let y = y0; y < 47; y++) PF.px(p, x, y, null);
    const h = Math.round((2.4 + 2.6 * k) * Math.sqrt(1 - q * q)) + 1;
    for (let j = 0; j < h; j++) PF.px(p, x, y0 + j, TUR_EARTH[j === 0 ? ((x * 5) % 7 < 2 ? 4 : 3) : j < h - 1 ? ((x * 3 + j * 5) % 7 === 0 ? 3 : 2) : 1]);
  }
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + 0.5, r = E + 3 + i % 3 * 2; if (k > 0.3) PF.ellipse(p, 34 + Math.cos(a) * r * 0.96, g + 2 + Math.sin(a) * 7.4 * k, 1.6, 1.3, TUR_EARTH.slice(1)); }   // clods
  return PF.outline(p);
}
function turWhole(p, cx, cy, a, r, leaf) {   // the whole turnip, its crown towards `a`
  const ux = Math.cos(a), uy = Math.sin(a);
  for (const d of [-0.8, 0.8, -0.35, 0.35, 0]) turLeaf(p, cx + ux * r * 0.86 - uy * d * r * 0.2, cy + uy * r * 0.86 + ux * d * r * 0.2, leaf * (1 - Math.abs(d) * 0.25), a + d * 0.75, d * 0.6 + 0.35, leaf * 0.15);
  for (let i = 0; i < r * 1.5; i++) { const q = i / (r * 1.5), b = a + Math.PI + Math.sin(q * 5) * 0.25, w = (1 - q) * r * 0.16; for (let j = -w; j <= w; j += 0.6) PF.px(p, Math.round(cx + Math.cos(b) * (r * 0.85 + i * 0.62) - Math.sin(b) * j), Math.round(cy + Math.sin(b) * (r * 0.85 + i * 0.62) + Math.cos(b) * j), TUR_SKIN[q > 0.6 ? 1 : j < 0 ? 3 : 2]); }   // its tail
  PF.ellipse(p, cx, cy, r, r * 0.96, TUR_SKIN, { bias: 0.1 });
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    if (Math.hypot(x - cx, y - cy) > r - 0.3) continue;
    const on = ((x - cx) * ux + (y - cy) * uy) / r, off = ((y - cy) * ux - (x - cx) * uy) / r;
    if (on > 0.8 || (on > 0.64 && (x + y) % 2 === 0)) PF.px(p, x, y, x + y < cx + cy ? '#c2d85a' : '#8fae3a');
    else for (const h of [0.3, -0.12, -0.5]) if (Math.abs(on - h - off * off * 0.16) < 0.5 / r && Math.abs(off) < 0.8 && (x * 3 + y * 5) % 4) PF.px(p, x, y, TUR_SKIN[x + y < cx + cy - r * 0.4 ? 2 : 1]);
  }
}
function mkTurFly(f) { const p = PF.create(91, 91); turWhole(p, 45, 45, -Math.PI / 2 + f * Math.PI / 6, 21, 22); return PF.outline(p); }
function mkTurHalf() {
  const p = PF.create(75, 37);
  for (const m of [-1, 1]) {
    const cx = 37 + m * 17, C = (x, y, rx, ry, R, o) => PF.ellipse(p, x, y, rx, ry, R, o);
    for (const d of [0, 0.5]) turLeaf(p, cx + m * 9, 12, 12, -Math.PI / 2 + m * (0.9 + d), m * 0.8, 2.4);
    C(cx + m * 3, 21, 14, 13, TUR_SKIN);   // the rind behind, the cut face to us
    C(cx - m * 1.5, 22, 11.5, 12, TUR_FLESH, { bias: 0.35 });
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; if (i % 3) PF.px(p, Math.round(cx - m * 1.5 + Math.cos(a) * 7.6), Math.round(22 + Math.sin(a) * 8.2), TUR_FLESH[0]); }
    C(cx - m * 2, 23, 2, 3.2, TUR_FLESH.slice(0, 3));
  }
  return PF.outline(p);
}
function mkTurSlice() {
  const p = PF.create(17, 15);
  PF.poly(p, [[2, 5], [14, 2], [15, 7], [9, 13], [4, 11]], TUR_FLESH, { bias: 0.3 });
  PF.line(p, 2, 6, 4, 11, TUR_SKIN[2]); PF.line(p, 4, 12, 9, 13, TUR_SKIN[1]); PF.line(p, 9, 13, 15, 8, TUR_SKIN[2]); PF.line(p, 3, 6, 5, 10, TUR_SKIN[3]);
  PF.px(p, 8, 6, TUR_FLESH[0]); PF.px(p, 10, 8, TUR_FLESH[0]); PF.px(p, 7, 9, TUR_FLESH[0]);
  return PF.outline(p);
}
function mkTurnip(f) {
  const p = PF.create(21, 25);
  for (const [d, l] of [[-0.9, 8], [0.9, 8], [-0.35, 10], [0.3, 10]]) turLeaf(p, 10 + d, 11, l, -Math.PI / 2 + d * 0.8, d * 0.8, 1.6);
  PF.line(p, 10, 20, 10, 23, TUR_SKIN[2]); PF.px(p, 11, 23, TUR_SKIN[1]); PF.line(p, 11, 20, 11, 21, TUR_SKIN[1]);
  PF.ellipse(p, 10, 15.5, 6.6, 5.4, TUR_SKIN, { bias: 0.15 });
  for (const x of [8, 9, 10, 11, 12]) PF.px(p, x, 11, x < 11 ? '#c2d85a' : '#8fae3a');
  PF.line(p, 7, 17, 12, 18, TUR_SKIN[1]);
  PF.outline(p);
  if (f) for (const [x, y] of [[7, 13], [7, 12], [7, 14], [6, 13], [8, 13]]) PF.px(p, x, y, '#ffffff');
  return p;
}
// Журавлиный клин. `crane`: a grey crane on the wing, f = which way it looks (sixteen, 0 to the right, on round with the sun) × 6 + the beat of its
// wings (0 up … 3 down, then up again); `craneshade`: its shadow, sixteen ways × 3 (wings wide, half in, in)
const CRANE_BODY = ['#56607e', '#8a96b4', '#bcc8de', '#e6edf8', '#ffffff'];
const CRANE_TIP = ['#12121e', '#1e2032', '#343a54'];
function craneBones(a, w) {   // where its joints are on the picture: `at` along it, across, up
  const ux = Math.cos(a), uy = Math.sin(a), at = (l, m, z) => [28 + l * ux - m * uy, 28 + (l * uy + m * ux) * 0.8 - z * 0.75];
  const p1 = 0.12 + 0.62 * Math.cos(w / 6 * Math.PI * 2), p2 = 0.1 + 0.8 * Math.cos((w - 1) / 6 * Math.PI * 2);
  const wing = m => {
    const y1 = 1.5 + 9 * Math.cos(p1), z1 = 9 * Math.sin(p1), y2 = y1 + 11.5 * Math.cos(p2), z2 = z1 + 11.5 * Math.sin(p2);
    return { sh: at(4, m * 1.5, 0), wr: at(6, m * y1, z1), tip: at(1.5, m * y2, z2), tb: at(-3, m * (y2 - 1.5), z2 - 0.5), wb: at(-4.5, m * y1, z1 - 0.5), bb: at(-5.5, m * 1.5, 0), up: p1 };
  };
  return { at, wing };
}
function mkCrane(f) {
  const p = PF.create(57, 57), a = Math.floor(f / 6) / 16 * Math.PI * 2, { at, wing } = craneBones(a, f % 6), L = (q, r, c) => PF.line(p, q[0], q[1], r[0], r[1], c), far = Math.cos(a) >= 0 ? -1 : 1;   // which wing is behind
  const side = m => {
    const W = wing(m), under = (W.up > 0) === (m === far * -1);   // raised on this side, or lowered on that: its underside
    PF.poly(p, [W.sh, W.wr, W.wb, W.bb], under ? CRANE_BODY.slice(0, 3) : CRANE_BODY.slice(1), { bias: 0.35, sideShade: 0.2, vShade: 0.3 });
    PF.poly(p, [W.wr, W.tip, W.tb, W.wb], CRANE_TIP, { bias: 0.3, sideShade: 0.3, vShade: 0.3 });
    L(W.sh, W.wr, under ? CRANE_BODY[1] : CRANE_BODY[4]);
    for (const q of [0.35, 0.7]) L([W.wr[0] + (W.tip[0] - W.wr[0]) * q, W.wr[1] + (W.tip[1] - W.wr[1]) * q], [W.wb[0] + (W.tb[0] - W.wb[0]) * q, W.wb[1] + (W.tb[1] - W.wb[1]) * q], CRANE_TIP[2]);   // fingers
  };
  side(far);
  L(at(-6, 0.9, -0.5), at(-15, 0.9, -1), '#2a2430'); L(at(-6, -0.9, -0.5), at(-15, -0.9, -1), '#3c3442');   // legs, stretched out behind
  const c = (q, r, r0, r1, R, o) => PF.capsule(p, q[0], q[1], r[0], r[1], r0, r1, R, o);
  c(at(-7, 0, 0.5), at(-4, 0, 0.5), 1.6, 2.4, CRANE_TIP, {});   // its dark tail
  c(at(-3.5, 0, 0), at(4.5, 0, 0), 3, 2.5, CRANE_BODY, { bias: 0.35 });
  c(at(5, 0, 0.5), at(13, 0, 2), 1.5, 1.1, CRANE_BODY.slice(1), { bias: 0.4 });
  L(at(8, 0, 0), at(13, 0, 1.2), CRANE_TIP[1]);   // the dark front of its neck
  c(at(14, 0, 2.2), at(15, 0, 2.2), 1.6, 1.4, CRANE_BODY.slice(1), { bias: 0.4 });
  L(at(16.5, 0, 2), at(19.5, 0, 1.4), '#c8a45a');
  const r = at(14.6, 0, 3.6); PF.px(p, Math.round(r[0]), Math.round(r[1]), '#e0342e'); PF.px(p, Math.round(r[0]) - (Math.cos(a) >= 0 ? 1 : -1), Math.round(r[1]), '#b01e28');
  side(-far);
  return PF.outline(p);
}
function mkCraneShade(f) {
  const p = PF.create(57, 57), a = Math.floor(f / 3) / 16 * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a), k = [1, 0.8, 0.6][f % 3], C = ['#0c0a22', '#0c0a22', '#0c0a22'], at = (l, m) => [28 + l * ux - m * uy, 28 + (l * uy + m * ux) * 0.8];
  for (const m of [-1, 1]) PF.poly(p, [at(4, m), at(6, m * 10 * k), at(1.5, m * 21.5 * k), at(-3, m * 20 * k), at(-4.5, m * 10 * k), at(-5.5, m)], C);
  for (const [x, y, r, q] of [[-4, 4, 3, 2.5], [4, 15, 1.6, 1.3], [-14, -5, 0.8, 1]]) { const b = at(x, 0), e = at(y, 0); PF.capsule(p, b[0], b[1], e[0], e[1], r, q, C); }
  return p;
}
// Чих к правде. `snzfeather`: the feather that tickles, a white one with a minty shade, f = which way its tip points (sixteen, on round with the sun);
// `snzpuff`: a puff of what is sneezed out, f 0 big … 5 all but gone
const SNZ = ['#2f6a78', '#7fc4c8', '#c4f0e6', '#f2fffb', '#ffffff'];
function mkSneezeFeather(f) {
  const p = PF.create(19, 19), a = f / 16 * Math.PI * 2, at = (u, v) => [9 + u * Math.cos(a) - v * Math.sin(a), 9 + u * Math.sin(a) + v * Math.cos(a)], bow = u => 1.3 * Math.sin((u + 7) / 14 * Math.PI);
  const top = [], low = [];
  for (let i = 0; i <= 8; i++) { const u = -3 + i * 1.3, w = [0.5, 1.9, 2.7, 3, 2.9, 2.6, 2.1, 1.4, 0.3][i]; top.push(at(u, bow(u) - w)); low.unshift(at(u - 0.7, bow(u) + w * 0.85)); }
  PF.poly(p, [...top, ...low], SNZ.slice(2), { bias: 0.6, rim: false });
  for (let i = 0; i < 3; i++) { const u = [-1, 2, 5][i], q = at(u, bow(u) + 0.6), r = at(u - 1.4, bow(u) + 2.4); PF.line(p, Math.round(q[0]), Math.round(q[1]), Math.round(r[0]), Math.round(r[1]), SNZ[1]); }
  for (let u = -7; u <= 6; u += 0.5) { const q = at(u, bow(u)); PF.px(p, Math.round(q[0]), Math.round(q[1]), u < -3 ? SNZ[3] : SNZ[1]); }
  return PF.outline(p);
}
function mkSneezePuff(f) {
  const p = PF.create(21, 21), r = [7.5, 7, 6, 4.6, 3, 1.6][f];
  for (const [x, y, k] of [[-0.5, 0.35, 0.62], [0.5, 0.3, 0.6], [0, -0.35, 0.72], [-0.1, 0.2, 0.7]]) PF.ellipse(p, 10 + x * r, 10 + y * r, r * k, r * k, SNZ.slice(1, f > 3 ? 4 : 5), { bias: 0.62, rim: false });
  if (f > 1) for (const [x, y] of [[-0.55, -0.3], [0.45, 0.5], [0.1, 0]].slice(0, f - 1)) PF.ellipse(p, 10 + x * r, 10 + y * r, r * 0.22, r * 0.22, ['#c4f0e6', '#c4f0e6', '#c4f0e6'], { rim: false });
  return PF.outline(p);
}
// Горшочек каши. `kasha`: the little pot by a broken lantern (f 1: it glints). `kaspot`: the pot at work, glazed clay with a belt of white slip:
// f 0–2 it boils, the lid riding on the foam; 3, 4 the lid hops, about to boil over; 5 told to stop: the lid off, the porridge runs down inside; 6 shut, full to
// bursting; 7 empty; 8 boiled over, all but buried. `kaslid`: the lid in flight, a quarter of a turn a frame. `kasbowl`: his wooden bowl, 0 full, 1 half, 2 empty.
// `kasspoon`
const KAS_CLAY = ['#4a1c12', '#7c3418', '#ae5222', '#d47a34', '#f0a85a'];
const KAS_SLIP = ['#b09068', '#e4cfa0', '#fff3d2'];
const KAS_MASH = ['#a8702a', '#d8a24a', '#f0ca78', '#fbe6ac', '#fffbe4'];
const KAS_WOOD = ['#4a2a14', '#7c4a20', '#b0733a', '#d8a05a'];
function kasLidAt(p, x, y, r, tilt) {   // the lid, its near edge at x, y
  const d = tilt * r * 0.4;
  PF.poly(p, [[x - r, y - d], [x - r * 0.62, y - r * 0.42 - d * 0.6], [x, y - r * 0.56], [x + r * 0.62, y - r * 0.42 + d * 0.6], [x + r, y + d], [x + r * 0.6, y + r * 0.2 + d * 0.6], [x, y + r * 0.27], [x - r * 0.6, y + r * 0.2 - d * 0.6]], KAS_CLAY, { bias: 0.42 });
  for (let i = -3; i <= 3; i++) { const u = i / 3.6; PF.px(p, Math.round(x + u * r), Math.round(y - r * 0.2 * (1 - u * u) + d * u - 0.6), KAS_SLIP[i % 2 ? 1 : 2]); }
  PF.ellipse(p, x + tilt * r * 0.08, y - r * 0.68, r * 0.17 + 0.6, r * 0.14 + 0.6, KAS_CLAY.slice(1), { bias: 0.5 });   // its knob
}
function kasFoam(p, list) { for (const [x, y, rx, ry] of list) PF.ellipse(p, x, y, rx, ry, KAS_MASH.slice(1), { bias: 0.46 }); }
function kasBody(p, cx, y0, w, h) {   // the belly: y0 the rim, w its half-width at the widest
  PF.poly(p, [[cx - w * 0.72, y0], [cx - w * 0.78, y0 + h * 0.1], [cx - w, y0 + h * 0.36], [cx - w * 0.97, y0 + h * 0.6], [cx - w * 0.72, y0 + h * 0.88], [cx - w * 0.5, y0 + h], [cx + w * 0.5, y0 + h], [cx + w * 0.72, y0 + h * 0.88], [cx + w * 0.97, y0 + h * 0.6], [cx + w, y0 + h * 0.36], [cx + w * 0.78, y0 + h * 0.1], [cx + w * 0.72, y0]], KAS_CLAY, { bias: 0.34 });
  PF.ellipse(p, cx, y0 + h * 0.48, w * 0.98, h * 0.44, KAS_CLAY, { bias: 0.36 });
}
function mkKasha(f) {
  const p = PF.create(25, 24), cx = 12;
  for (const d of [-1, 1]) { PF.line(p, cx + d * 8, 10, cx + d * 10, 11, KAS_CLAY[2]); PF.line(p, cx + d * 10, 11, cx + d * 9, 14, KAS_CLAY[1]); }
  kasBody(p, cx, 8, 9, 14);
  for (let x = -8; x <= 8; x++) { const v = Math.abs(x) > 6 ? 0 : 1; PF.px(p, cx + x, 14 + v, KAS_SLIP[1]); if (x % 4 === 0) PF.px(p, cx + x, 13 + v, KAS_SLIP[2]); if ((x + 40) % 4 === 2) PF.px(p, cx + x, 15 + v, KAS_SLIP[2]); }
  kasFoam(p, [[cx, 8, 7, 2.6], [cx - 6, 9.6, 2.2, 2.4], [cx + 5, 10, 2, 3]]);
  kasLidAt(p, cx + 0.5, 6.6, 6.6, 0.4);
  PF.px(p, cx - 5, 13, KAS_CLAY[4]); PF.px(p, cx - 6, 14, KAS_CLAY[4]);
  if (f) { for (const [x, y] of [[-6, 13], [-5, 12], [-7, 13], [-6, 12], [-6, 11], [-6, 14], [-5, 13], [-8, 13], [-4, 13]]) PF.px(p, cx + x, y, '#ffffff'); }
  return PF.outline(p, { color: '#2a0e08' });
}
const KASPOT_W = 53, KASPOT_H = 56;
function mkKasPot(f) {
  const p = PF.create(KASPOT_W, KASPOT_H), cx = 26, y0 = 24, w = f === 6 ? 19 : 17.4, h = 27;
  for (const d of [-1, 1]) { PF.capsule(p, cx + d * (w - 3), y0 + 5, cx + d * (w + 3), y0 + 7, 1.5, 1.6, KAS_CLAY); PF.capsule(p, cx + d * (w + 3), y0 + 7, cx + d * (w + 1), y0 + 13, 1.6, 1.4, KAS_CLAY); }   // two ears
  kasBody(p, cx, y0, w, h);
  for (let i = -Math.floor(w) + 1; i < w; i++) {   // a belt of slip: a wave between two lines, a dot in each bend
    const u = i / w, c = Math.sqrt(1 - u * u), y = y0 + 10 + c * 2.4, x = cx + i, a = i * 0.72;
    PF.px(p, x, Math.round(y - 3), KAS_SLIP[u < 0.45 ? 1 : 0]); PF.px(p, x, Math.round(y + 5), KAS_SLIP[u < 0.45 ? 1 : 0]);
    PF.px(p, x, Math.round(y + 1 + Math.sin(a) * 2), KAS_SLIP[u < 0.3 ? 2 : u < 0.7 ? 1 : 0]);
    if (Math.abs(Math.sin(a)) > 0.93) PF.px(p, x, Math.round(y + 1 - Math.sin(a) * 1.6), '#d8344a');
  }
  PF.line(p, cx - w * 0.7, y0 + 7, cx - w * 0.84, y0 + 14, KAS_CLAY[4]); PF.line(p, cx - w * 0.62, y0 + 5, cx - w * 0.7, y0 + 8, '#ffd8a0'); PF.px(p, cx - w * 0.84, y0 + 16, '#ffd8a0');   // the glaze shines
  const rim = () => { PF.ellipse(p, cx, y0 + 0.5, 13.6, 3.8, KAS_CLAY.slice(1), { bias: 0.5 }); PF.ellipse(p, cx, y0, 11.4, 2.7, ['#2a0c08', '#3c140c', '#4a1c12']); };
  if (f <= 4) {   // the foam under the lid, tongues of it down the sides
    const b = [0, 1, 0.4, 2.4, 3][f], q = [0, 1.4, 2.6, 1, 2][f];
    rim();
    kasFoam(p, [[cx, y0 - 1 - b * 0.7, 13, 4.6 + b], [cx - 11, y0 + 2 + q, 4, 4 + q * 0.8], [cx + 10, y0 + 3 + (3 - q), 4.2, 5 + (2.6 - q) * 0.8], [cx - 3, y0 + 3 + q * 0.5, 4.4, 4.2], [cx + 4, y0 + 2, 4, 3]]);
    kasFoam(p, [[cx - 8 + q, y0 - 3 - b, 3, 2.6], [cx + 8 - q, y0 - 3 - b, 2.6, 2.4]]);
    for (const [x, y] of [[-12, 2], [-4, 3], [9, 3], [5, 0]]) PF.px(p, cx + x, Math.round(y0 + y + q * 0.5), KAS_MASH[4]);
    kasLidAt(p, cx + [0, 1, -1, -2, 2.4][f], y0 - 5 - [0, 1.6, 0.8, 6, 7.6][f], 11.4, [0.3, -0.35, 0.1, 1.1, -1.2][f]);
  } else if (f === 5) {   // the way down
    rim(); PF.ellipse(p, cx, y0 + 0.4, 10, 2.2, KAS_MASH.slice(0, 4), { bias: 0.3 });
    for (const [a, b] of [[-13, -6], [12, 5], [-5, -2], [6, 3]]) PF.capsule(p, cx + a, y0 + 3, cx + b, y0 - 0.6, 2.4, 1.2, KAS_MASH.slice(1));
    PF.ellipse(p, cx, y0 + 0.2, 3.4, 1, ['#5a2c10', '#8a5020', '#a8702a']);
  } else if (f === 6) {   // shut, and swollen
    PF.ellipse(p, cx, y0 + 0.5, 13.6, 3.8, KAS_CLAY.slice(1), { bias: 0.5 });
    kasFoam(p, [[cx - 9, y0, 3, 2], [cx + 8, y0 + 0.4, 3, 2.2], [cx, y0 + 1.6, 3, 1.8]]);
    kasLidAt(p, cx, y0 - 1.4, 13, 0);
  } else if (f === 7) {   // scraped clean, nearly
    rim(); PF.ellipse(p, cx + 1, y0 + 1.4, 7, 1.2, KAS_MASH.slice(0, 3)); kasFoam(p, [[cx + 11, y0 + 2.6, 2.4, 3.2], [cx - 12, y0 + 1.4, 1.8, 1.8]]);
  } else {   // buried
    kasFoam(p, [[cx, y0 + 2, 17, 10], [cx - 13, y0 + 14, 9, 11], [cx + 13, y0 + 15, 9.4, 11], [cx, y0 + 20, 13, 9], [cx - 6, y0 - 4, 8, 6], [cx + 8, y0 - 3, 7, 5]]);
    kasLidAt(p, cx + 3, y0 - 8, 10, 0.9);
  }
  return PF.outline(p, { color: '#2a0e08' });
}
function mkKasLid(f) {
  const p = PF.create(29, 29), a = f * Math.PI / 2, q = Math.abs(Math.cos(a)), up = Math.cos(a) >= 0;
  if (f % 2 === 0) { kasLidAt(p, 14, up ? 16 : 13, 11, 0); if (!up) { PF.ellipse(p, 14, 15, 9, 3, ['#5a2412', '#7c3418', '#8c4420']); kasFoam(p, [[11, 15.4, 4, 1.4]]); } }
  else { const d = f === 1 ? 1 : -1; PF.ellipse(p, 14, 14, 3.4, 11, KAS_CLAY, { bias: 0.4 }); PF.ellipse(p, 14 + d * 5, 14, 2.2, 2.2, KAS_CLAY.slice(1), { bias: 0.5 }); for (let i = -3; i <= 3; i++) PF.px(p, 14 + d, 14 + i * 3, KAS_SLIP[2]); }
  return PF.outline(p, { color: '#2a0e08' });
}
function mkKasBowl(f) {
  const p = PF.create(27, 21);
  PF.poly(p, [[3, 9], [23, 9], [21, 15], [17, 18], [9, 18], [5, 15]], KAS_WOOD, { bias: 0.36 });
  for (let x = 6; x <= 20; x += 2) PF.px(p, x, 13 + (x % 4 ? 1 : 0), x % 4 ? '#d8344a' : '#ffd86a');
  PF.ellipse(p, 13, 9, 10.4, 2.8, KAS_WOOD.slice(1), { bias: 0.5 }); PF.ellipse(p, 13, 9, 8.8, 2, ['#3a1e0c', '#4a2a14', '#5c3618']);
  if (f < 2) { PF.ellipse(p, 13, f ? 9.6 : 7.4, f ? 7.6 : 8.8, f ? 1.4 : 3.4, KAS_MASH.slice(1), { bias: 0.46 }); if (!f) { PF.box(p, 11, 4, 4, 3, ['#e8a81c', '#ffd23c', '#fff0a0']); PF.px(p, 16, 7, '#ffd23c'); PF.px(p, 17, 8, '#ffd23c'); PF.px(p, 10, 7, '#ffe27a'); } }
  return PF.outline(p, { color: '#2a1408' });
}
function mkKasSpoon() {
  const p = PF.create(17, 17); PF.capsule(p, 7, 9, 14, 2, 0.9, 1.2, KAS_WOOD.slice(1)); PF.ellipse(p, 4.6, 11.6, 3.4, 2.9, KAS_WOOD.slice(1), { bias: 0.4 }); PF.ellipse(p, 4.4, 10.6, 2.4, 1.7, KAS_MASH.slice(1), { bias: 0.5 }); PF.px(p, 14, 2, '#d8344a'); PF.px(p, 13, 3, '#ffd86a');
  return PF.outline(p, { color: '#2a1408' });
}
// Яблочко на блюдечке. `saucer`: the little one by a broken lantern (f 1: it glints). `sauplate`: the big one, painted in blue, a silver rim, seen
// from a little above. `sauapple`: the apple, f = ripeness (0 green … 2 ruby, freckled with gold) × 8 + turn (an eighth each); `saubite`: in
// his hand, f 0 whole, 1 bitten, 2 the core
const SAU_CHINA = ['#8796c2', '#aebbdc', '#ccd7ec', '#e4ebf7', '#f7faff'];
const SAU_BLUE = ['#1a2a72', '#2c4cae', '#4f7cdc', '#94b6f0'];
const SAU_SILVER = ['#5e6a8c', '#8e9cc0', '#c0cce4', '#f2f7ff'];
const SAU_SKIN = [['#5a7a1c', '#86a82c', '#aecb42', '#cfe267', '#eef5a4'], ['#a8501a', '#d8842a', '#f0b23e', '#f8d468', '#fff0ac'], ['#6e0f26', '#a81a30', '#dc3436', '#f8644a', '#ffb184']];
function sauPaint(u, v) {   // what is painted at u, v (−1 … 1 across the saucer): the shade of blue, −1 for bare china
  const r = Math.hypot(u, v), a = Math.atan2(v, u), T = Math.PI * 2;
  if (r > 0.86) return Math.abs(r - 0.905) < 0.024 ? ((a / T * 48 % 1) + 1) % 1 < 0.62 ? 1 : 2 : Math.abs(r - 0.872) < 0.007 ? 0 : -1;   // the border
  if (Math.abs(r - 0.76) < 0.008) return 2;
  if (r < 0.055) return r < 0.03 ? 3 : 0;
  const p8 = Math.abs(Math.cos(a * 4)), q = p8 < 0.16 ? 0.1 : 0.1 + (Math.cos(a * 4) > 0 ? 0.2 : 0.14) * Math.sqrt(p8);   // the rose in the middle: eight petals, dark at the heart and along one side
  if (r < q) { const s = Math.sin(a * 4) * (Math.cos(a * 4) > 0 ? 0.5 : -0.5) + 0.5; return r < 0.12 ? 0 : Math.min(3, Math.floor((r - 0.1) * 9 + s * 1.7)); }
  const n = 6, w = (((a / T * n) % 1) + 1) % 1 - 0.5, x = r * Math.cos(w * T / n), y = r * Math.sin(w * T / n);   // six sprigs around it
  if (x > 0.36 && x < 0.7 && Math.abs(y - 0.03 * Math.sin(x * 14)) < 0.009) return 1;
  for (const [cx, cy, L, W, t] of [[0.47, 0.085, 0.085, 0.032, 0.8], [0.47, -0.085, 0.085, 0.032, -0.8], [0.6, 0.1, 0.075, 0.028, 0.6], [0.6, -0.1, 0.075, 0.028, -0.6]]) {   // leaves
    const c = Math.cos(t), s = Math.sin(t), lx = (x - cx) * c + (y - cy) * s, ly = (y - cy) * c - (x - cx) * s;
    if (Math.abs(ly) < W * (1 - (lx / L) * (lx / L))) return ly * t > 0 ? 1 : ly * t > -W * 0.45 ? 2 : 3;
  }
  const b = Math.hypot(x - 0.69, y); if (b < 0.038) return b < 0.016 ? 3 : 1;   // a bud at the tip
  const w2 = (((a / T * n + 0.5) % 1) + 1) % 1 - 0.5, x2 = r * Math.cos(w2 * T / n), y2 = r * Math.sin(w2 * T / n), c2 = Math.hypot(x2 - 0.55, y2);   // and a curl between two
  if (Math.abs(c2 - 0.055 - Math.atan2(y2, x2 - 0.55) * 0.008) < 0.009) return 2;
  return Math.hypot(x2 - 0.44, y2) < 0.013 || Math.hypot(x2 - 0.66, y2) < 0.013 ? 1 : -1;
}
function mkSauPlate() {
  const p = PF.create(223, 185), R = 109, Q = 87.2, cx = 111, cy = 88;
  for (let y = 0; y < 185; y++) for (let x = 0; x < 223; x++) {
    const u = (x - cx) / R, v = (y - cy) / Q, r = Math.hypot(u, v), lit = -(u * 0.55 + v * 0.8);   // the light comes from above, on the left
    if (r > 0.999) { const w = Math.hypot(u, (y - 6 - cy) / Q); if (y > cy && w <= 1) PF.px(p, x, y, SAU_SILVER[(x + y) % 7 === 0 ? 1 : 0]); continue; }   // how thick it is
    if (r > 0.962) { const g = lit / r + Math.sin(Math.atan2(v, u) * 36) * 0.22; PF.px(p, x, y, SAU_SILVER[r > 0.988 ? 1 : g > 0.45 ? 3 : g > -0.35 ? 2 : 1]); continue; }
    const wall = r > 0.86 ? -lit * 0.7 : r > 0.7 ? -lit * 1.5 * (r - 0.7) / 0.16 : 0, k = 2.75 + wall * 1.6 + (((x * 3 + y * 5) % 8) / 8 - 0.5) * 0.7;   // hollow: the near wall catches the light
    const b = sauPaint(u, v);
    PF.px(p, x, y, b >= 0 ? SAU_BLUE[b] : SAU_CHINA[Math.max(0, Math.min(4, Math.round(k)))]);
  }
  return p;
}
function sauFruit(p, cx, cy, R, a, ripe, bite) {   // the crown towards `a`
  const ux = Math.cos(a), uy = Math.sin(a), K = SAU_SKIN[ripe], B = SAU_SKIN[Math.min(2, ripe + 1)];
  for (let y = Math.floor(cy - R - 1); y <= cy + R + 1; y++) for (let x = Math.floor(cx - R - 1); x <= cx + R + 1; x++) {
    const dx = x - cx, dy = y - cy, on = (dx * ux + dy * uy) / R, off = (dy * ux - dx * uy) / R, r = Math.hypot(on, off);
    const t = Math.abs(Math.atan2(off, on)), e = 1 - 0.24 * Math.exp(-(t / 0.34) * (t / 0.34)) - 0.12 * Math.exp(-((Math.PI - t) / 0.3) * ((Math.PI - t) / 0.3)) - 0.05 * (1 - Math.cos(t)) * 0.5;
    if (r > e || (bite && Math.hypot(off - 0.95, on + 0.1) < 0.62)) continue;
    const q = r / e, z = Math.sqrt(1 - q * q), g = (-dx * 0.5 - dy * 0.62) / R + z * 0.62 + (((x * 3 + y * 5) % 8) / 8 - 0.5) * 0.16;
    const blush = off * 0.9 + on * 0.25 + (((x * 5 + y * 3) % 7) / 7 - 0.5) * 0.5 > 0.28;
    PF.px(p, x, y, (blush ? B : K)[g < 0.02 ? 0 : g < 0.32 ? 1 : g < 0.68 ? 2 : g < 0.98 ? 3 : 4]);
  }
  const at = (n, f) => [Math.round(cx + (ux * n - uy * f) * R), Math.round(cy + (uy * n + ux * f) * R)];
  if (bite) for (let i = -3; i <= 3; i++) for (let j = 0; j < 3; j++) { const b = i / 3 * 0.9, [x, y] = at(-0.1 + Math.sin(b) * (0.62 + j * 0.09), 0.95 - Math.cos(b) * (0.62 + j * 0.09)); PF.px(p, x, y, j ? '#fff3cf' : '#f3d9a0'); }
  if (ripe === 2 && !bite) for (const [n, f] of [[0.42, -0.5], [0.3, 0.12], [0.06, -0.3], [-0.1, 0.36], [-0.34, -0.08], [-0.5, 0.3], [0.5, 0.42], [-0.28, -0.52]]) PF.px(p, ...at(n, f), '#ffc27a');   // freckles of gold
  const [x0, y0] = at(0.72, 0), [x1, y1] = at(1.2, 0.12); PF.line(p, x0, y0, x1, y1, '#6a3f1e'); PF.px(p, x1, y1, '#9a6632');
  const [lx, ly] = at(1.12, -0.36); PF.capsule(p, x1, y1, lx, ly, 0.9, R * 0.13 + 0.5, ['#1f5a2a', '#3a9a3e', '#7cd05a']);
  PF.px(p, Math.round(cx - R * 0.42), Math.round(cy - R * 0.46), '#ffffff'); PF.px(p, Math.round(cx - R * 0.42) + 1, Math.round(cy - R * 0.46), '#ffffff'); PF.px(p, Math.round(cx - R * 0.42), Math.round(cy - R * 0.46) + 1, '#ffffff');
}
function mkSauApple(f) { const p = PF.create(45, 45), z = Math.floor(f / 8); sauFruit(p, 22, 22, [11.5, 13.5, 15.5][z], -Math.PI / 2 + f % 8 * Math.PI / 4, z, false); return PF.outline(p); }
function mkSauBite(f) {
  const p = PF.create(17, 19);
  if (f < 2) sauFruit(p, 8, 11, 6, -Math.PI / 2, 2, f === 1);
  else {
    PF.poly(p, [[4, 5], [12, 5], [9, 9], [9, 12], [13, 16], [4, 16], [7, 12], [7, 9]], ['#d9b878', '#f3dca0', '#fff3cf']);
    for (let x = 4; x < 13; x++) { PF.px(p, x, 5, '#dc3436'); if (x > 4 && x < 12) PF.px(p, x, 16, '#a81a30'); }
    PF.px(p, 8, 10, '#4a2414'); PF.px(p, 8, 12, '#4a2414'); PF.line(p, 8, 4, 9, 2, '#6a3f1e');
  }
  return PF.outline(p);
}
function mkSaucer(f) {
  const p = PF.create(27, 23);
  for (let y = 0; y < 23; y++) for (let x = 0; x < 27; x++) {
    const u = (x - 13) / 12, v = (y - 15) / 5.6, r = Math.hypot(u, v);
    if (r > 1) { if (y > 15 && Math.hypot(u, (y - 1.6 - 15) / 5.6) <= 1) PF.px(p, x, y, SAU_SILVER[0]); continue; }
    PF.px(p, x, y, r > 0.86 ? SAU_SILVER[u + v < -0.3 ? 3 : 2] : r > 0.66 ? (Math.floor(Math.atan2(v, u) * 5 + 20) % 2 ? SAU_BLUE[1] : SAU_CHINA[4]) : SAU_CHINA[v > 0.1 ? 4 : 3]);
  }
  sauFruit(p, 13, 9.5, 6.2, -Math.PI / 2 + 0.3, 2, false);
  PF.outline(p);
  if (f) for (const [x, y] of [[4, 13], [4, 12], [4, 14], [3, 13], [5, 13]]) PF.px(p, x, y, '#ffffff');
  return p;
}
// Цвет папоротника. `fern`: the plant by a broken lantern, its flower alight. `fernflower`: the flower in his hand, f flickers.
// `fernfrond`: a leaf uncurling out of the ground, f 0 a tight fiddlehead … 5 spread; it leans right. `fernbloom`: the flower of
// fire on a foe, f 0 a bud … 5 wide open. `fernpot`: the pot of gold that comes out of the earth (f 1: it glints)
const FERN_LEAF = ['#0f3a26', '#1f6a3a', '#38964a', '#6cc858', '#baf27e'];
const FERN_FIRE = ['#8a1236', '#d42a2e', '#ff6a2a', '#ffb23a', '#ffe88a', '#fffbe4'];
function fernFrond(p, x0, y0, L, lean, u) {   // L long, bending over by `lean`, u of it uncurled (0…1)
  const put = (x, y, c) => PF.px(p, Math.round(x), Math.round(y), c), side = lean < 0 ? -1 : 1, pts = [];
  let x = x0, y = y0, a = -Math.PI / 2 + lean * 0.12;
  for (let q = 0; q <= L * u; q += 0.5) { pts.push([x, y, a, q / L]); a += lean * 1.15 / L * (0.3 + q / L); x += Math.cos(a) * 0.5; y += Math.sin(a) * 0.5; }
  for (const [i, [px, py, pa, q]] of pts.entries()) if (i % 6 === 3 && q > 0.14) {   // the leaflets, in pairs, longest a third of the way up
    const w = L * 0.27 * Math.sin(Math.PI * Math.pow(1 - q, 0.8)) * Math.min(1, (u - q) * 5) + 0.6;
    for (const m of [-1, 1]) for (let r = 1; r <= w; r += 0.7) {
      const b = pa + m * (1.05 - r * 0.04);
      put(px + Math.cos(b) * r, py + Math.sin(b) * r, FERN_LEAF[Math.min(4, (m * side < 0 ? 3 : 2) + (r > w - 1.2 ? 1 : 0))]);
    }
  }
  for (const [px, py, , q] of pts) put(px, py, FERN_LEAF[q < 0.25 ? 1 : 2]);
  if (u < 1) {   // the rest still rolled up in a knob
    const R = 1.5 + (1 - u) * 1.8, cx = x + side * R * 0.7, cy = y - R * 0.4;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.hypot(dx, dy); if (d <= R + 0.3) put(cx + dx, cy + dy, FERN_LEAF[d < 0.7 ? 1 : R > 2 && d > 1 && d < 2 && dx * side < 1 ? 1 : dx * side + dy < 0 ? 4 : dx * side + dy < 2 ? 3 : 2]); }
  }
}
// petals of flame round cx, cy: each [angle, length], `w` how wide, `sq` flattened from above; hot in the middle, crimson at the tips
function fernPetals(p, cx, cy, petals, w, sq, core) {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const dx = x - cx, dy = (y - cy) / sq, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    let k = d <= core ? d / core * 0.3 : 9;
    for (const [b, L] of petals) {
      let v = Math.abs(a - b) % (Math.PI * 2); if (v > Math.PI) v = Math.PI * 2 - v;
      if (v > 1.3) continue;
      const f = d * Math.cos(v), g = d * Math.sin(v), half = w * Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, f / L)), 0.7));
      if (f <= L && g <= half + 0.35) k = Math.min(k, f / L * 0.85 + g / (half + 0.8) * 0.25);
    }
    if (k < 2) PF.px(p, x, y, FERN_FIRE[Math.max(0, 5 - Math.floor(k * 6))]);
  }
}
function mkFernFrond(f) {
  const p = PF.create(29, 25);
  fernFrond(p, 6, 23, 25, 1.5, [0.12, 0.3, 0.5, 0.7, 0.87, 1][f]);
  return PF.outline(p);
}
function mkFernFlower(f) {
  const p = PF.create(17, 21), up = -Math.PI / 2, j = [0, 0.7, -0.4, 0.4][f], q = [0, 0.09, 0, -0.09][f];
  for (let y = 11; y < 20; y++) PF.px(p, 8 + (y > 16 ? -1 : 0), y, FERN_LEAF[y % 3 ? 2 : 3]);
  for (const [x, y, c] of [[6, 16, 3], [5, 15, 4], [4, 15, 3], [9, 14, 2], [10, 13, 3], [11, 13, 2], [7, 16, 2]]) PF.px(p, x, y, FERN_LEAF[c]);
  PF.outline(p);
  fernPetals(p, 8, 9, [[up + q, 8 + j], [up - 0.85 + q, 7 - j * 0.6], [up + 0.85 + q, 7 + j * 0.5], [up - 1.7, 5.6 + j * 0.5], [up + 1.7, 5.6 - j * 0.5]], 2.1, 1, 2.2);
  return p;
}
function mkFernBloom(f) {
  const p = PF.create(29, 25), k = [0.3, 0.5, 0.72, 0.9, 1, 1.06][f], up = -Math.PI / 2, L = [];
  const n = 7, open = Math.min(1, f / 3);
  for (let i = 0; i < n; i++) { const b = (i - (n - 1) / 2) / n * Math.PI * 2 * (0.25 + 0.75 * open); L.push([up + b, 13 * k * (1 - (1 - open) * Math.abs(b) * 0.25)]); }
  fernPetals(p, 14, 12 + (1 - open) * 4, L, 1.4 + 1.7 * k, 0.86, 2.4 + 1.4 * k);
  return PF.outline(p);
}
function mkFern(f) {
  const p = PF.create(33, 24);
  fernFrond(p, 17, 22, 19, 1.7, 1); fernFrond(p, 15, 22, 19, -1.7, 1);
  fernFrond(p, 17, 22, 12, 2.6, 1); fernFrond(p, 15, 22, 12, -2.6, 1);
  for (let y = 10; y < 22; y++) PF.px(p, 16, y, FERN_LEAF[y % 3 ? 2 : 3]);
  PF.outline(p);
  const up = -Math.PI / 2, j = f ? 0.8 : 0;
  fernPetals(p, 16, 9, [[up, 8 + j], [up - 0.85, 6.6 - j * 0.6], [up + 0.85, 6.6 + j * 0.4], [up - 1.7, 5], [up + 1.7, 5]], 2, 1, 2.1);
  return p;
}
const FERN_CLAY = ['#3a1a12', '#6e3420', '#a2552f', '#cf8448', '#f0b878'];
function mkFernPot(f) {
  const p = PF.create(25, 23), G = ['#8a5a10', '#d89a20', '#ffd24a', '#fff2a8'];
  PF.ellipse(p, 12, 15.5, 8.6, 6.4, FERN_CLAY, { bias: 0.2 });
  for (let x = 6; x <= 18; x++) { PF.px(p, x, 9, FERN_CLAY[x < 11 ? 4 : x < 15 ? 3 : 2]); PF.px(p, x, 10, FERN_CLAY[x < 11 ? 3 : x < 15 ? 2 : 1]); }
  for (let x = 5; x <= 19; x++) if (x % 3) PF.px(p, x, 15, x < 13 ? '#ffe0a0' : '#c89a5a');   // a painted band
  PF.outline(p);
  for (const [x, y] of [[8, 7], [12, 6], [16, 7], [10, 5], [14, 4], [12, 3]]) for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) * 1.4 <= 2.4) PF.px(p, x + dx, y + dy, G[dy < 0 ? 3 : dx < 0 ? 2 : dy > 0 ? 0 : 1]);
  if (f) for (const [x, y] of [[12, 1], [12, 0], [12, 2], [11, 1], [13, 1]]) PF.px(p, x, y, '#ffffff');
  return p;
}
// Потешные огни. `salute`: the bundle as it lies by a broken lantern, three rockets tied with a ribbon (f 1: a spark on a fuse).
// `rocket`: one stuck in the ground on its stick, f its colour. `firebird`: Жар-птица in flight, facing right, f the beat of her wings
const SAL_PAINT = [['#6a161c', '#c42c34', '#ff6a55', '#ffd0a0'], ['#1a2c74', '#345fd2', '#74b8ff', '#e2f4ff'], ['#74460e', '#cc8a1c', '#ffcf46', '#fff4b8'], ['#12523a', '#269a58', '#84ea86', '#ecffd0'], ['#46197a', '#8640cc', '#cc92ff', '#f6e4ff'], ['#74124c', '#d03a84', '#ff92c0', '#ffe4f0'], ['#742008', '#e25a16', '#ffa836', '#fff2b8']];
function salRocket(p, cx, y0, k, H = 8) {   // a paper tube with a cone on it, two pale bands
  const c = SAL_PAINT[k];
  for (let i = 0; i < 3; i++) for (let x = -i; x <= i; x++) PF.px(p, cx + x, y0 + i, x < 0 ? c[3] : x ? c[1] : c[2]);
  for (let y = 0; y < H; y++) for (let x = -1; x <= 1; x++) PF.px(p, cx + x, y0 + 3 + y, y === 2 || y === H - 2 ? ['#fff6de', '#e8d8b0', '#b09a70'][x + 1] : [c[2], c[1], c[0]][x + 1]);
}
function mkRocket(k) {
  const p = PF.create(9, 22), cx = 4;
  for (let y = 11; y < 21; y++) { PF.px(p, cx, y, y % 4 ? '#a87c48' : '#7c5830'); }
  salRocket(p, cx, 1, k);
  PF.px(p, cx + 2, 12, '#e8d8b0'); PF.px(p, cx + 2, 13, '#b89a6a');   // its fuse
  return PF.outline(p);
}
function mkSalute(f) {
  const p = PF.create(19, 20);
  for (const [x, y0, k] of [[4, 3, 1], [14, 3, 2]]) { salRocket(p, x, y0, k, 9); for (let y = 15; y < 18; y++) PF.px(p, x, y, '#a87c48'); }
  salRocket(p, 9, 1, 0, 11); for (let y = 15; y < 19; y++) PF.px(p, 9, y, '#c0925a');
  for (let x = 2; x <= 16; x++) { PF.px(p, x, 10, '#ffe08a'); PF.px(p, x, 11, x % 3 ? '#e0a838' : '#b87c1e'); }   // the ribbon round them, and its bow
  for (const [x, y] of [[6, 9], [7, 9], [11, 9], [12, 9], [6, 12], [12, 12], [5, 8], [13, 8], [7, 13], [11, 13]]) PF.px(p, x, y, '#ffe9a8');
  PF.px(p, 9, 10, '#fffbe0'); PF.px(p, 9, 11, '#ffe08a');
  PF.outline(p);
  if (f) for (const [x, y, c] of [[16, 1, '#ffffff'], [15, 1, '#ffe08a'], [17, 1, '#ffe08a'], [16, 0, '#ffe08a'], [16, 2, '#ffe08a'], [18, 3, '#ff9a4a'], [14, 0, '#ff9a4a']]) PF.px(p, x, y, c);
  return p;
}
const BIRD_FIRE = ['#8a1c10', '#d8381a', '#ff7a24', '#ffb83a', '#ffe88a', '#fffbe0'];
function mkFirebird(f) {
  const W = 74, H = 60, p = PF.create(W, H), bx = 46, by = 32, up = [-1, -0.35, 0.55, -0.1][f];
  const put = (x, y, c) => PF.px(p, Math.round(x), Math.round(y), c);
  // the tail: five long plumes streaming behind, each ending in an eye of turquoise set in gold
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.2 + up * 0.06, L = 34 - Math.abs(i - 2) * 4;
    for (let q = 0; q <= L; q++) {
      const u = q / L, bend = Math.sin(u * 2.6 + i * 0.5 + f * 0.7) * 2.2 * u, x = bx - 9 - Math.cos(a) * q, y = by + 2 + Math.sin(a) * q * 1.1 + bend, w = u < 0.72 ? 1 : 0;
      put(x, y, BIRD_FIRE[u < 0.35 ? 3 : 2]); if (w && q % 2) { put(x, y - 1, BIRD_FIRE[3]); put(x - 1, y + 1, BIRD_FIRE[1]); }
      if (q === L) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const d = Math.hypot(dx, dy * 1.15); if (d <= 3.2) put(x + dx, y + dy, d < 1 ? '#0f3a5a' : d < 1.9 ? '#3fe0d0' : d < 2.7 ? BIRD_FIRE[4] : BIRD_FIRE[2]); }
    }
  }
  const wing = (dir, dark) => {   // a fan of seven feathers from the shoulder, long ones at the tip
    const sx = bx + 1 + (dir > 0 ? 0 : 3), sy = by - 2;
    for (let i = 0; i < 8; i++) {
      const q = i / 7, a = -Math.PI / 2 + (dir > 0 ? -0.15 : 0.5) - q * 1.25 + (dir > 0 ? -1 : 1) * 0.1, L = 25 - q * 11, k = up < 0 ? -up : -up * 0.95;
      const ux = Math.cos(a) * (0.75 + 0.25 * Math.abs(up)) - (1 - Math.abs(k)) * 0.35, uy = Math.sin(a) * k;
      const n = Math.hypot(ux, uy) || 1;
      for (let r = 2; r <= L; r += 0.5) {
        const u = r / L, x = sx + ux / Math.max(0.6, n) * r - q * 5, y = sy + uy / Math.max(0.6, n) * r + (1 - Math.abs(k)) * u * u * -3;
        const c = BIRD_FIRE[Math.max(0, Math.min(5, (u < 0.3 ? 1 : u < 0.6 ? 2 : u < 0.85 ? 3 : 4) - (dark ? 1 : 0)))];
        put(x, y, c); put(x + 1, y, c); if (u < 0.8) put(x, y + 1, BIRD_FIRE[Math.max(0, (u < 0.3 ? 0 : u < 0.6 ? 1 : 2) - (dark ? 1 : 0))]);
      }
    }
  };
  wing(-1, true);
  PF.ellipse(p, bx, by, 11, 5.6, BIRD_FIRE.slice(1), { bias: 0.35, rim: false });   // the body
  for (let q = 0; q <= 10; q++) { const u = q / 10, x = bx + 8 + u * 7, y = by - 2 - Math.sin(u * 1.5) * 9; for (let d = -2; d <= 1; d++) put(x + d, y, BIRD_FIRE[d < -1 ? 2 : d < 1 ? 3 : 4]); put(x, y + 1, BIRD_FIRE[2]); }   // the neck
  PF.ellipse(p, bx + 16.5, by - 12, 3.6, 3.2, BIRD_FIRE.slice(2), { bias: 0.4, rim: false });   // the head
  for (const [x, y, c] of [[20, -12, '#fff0b0'], [21, -12, '#ffd060'], [22, -11, '#d88a20'], [20, -11, '#ffb030'], [21, -11, '#c07018'], [17, -13, '#2a0c10'], [18, -13, '#ffffff']]) put(bx + x, by + y, c);
  for (const [x, y] of [[13, -18], [16, -20], [19, -19]]) { PF.line(p, bx + 16, by - 14, bx + x, by + y, BIRD_FIRE[3]); put(bx + x, by + y, '#3fe0d0'); put(bx + x, by + y - 1, '#e6fffa'); }   // three plumes on her crown
  wing(1, false);
  for (const [x, y] of [[-6, 0], [-3, 2], [0, 1], [3, 3], [-1, 4], [5, 1]]) put(bx + x, by + y, BIRD_FIRE[5]);
  return PF.outline(p, { c: '#5a1008' });
}
// Меч-кладенец. As a find: stuck in a mossy stone, the hilt up, runes glimmering (f 1: a glint runs up the blade). In his
// hands: lying along x, the hand at x 8, frame f the blade 38 + 5.75 f long with f of its eight runes alight
const KLAD_STEEL = ['#161c2e', '#4a5a78', '#8496b4', '#c6d4e6', '#ffffff'], KLAD_GOLD = ['#3a220c', '#8a5a20', '#d8a040', '#ffe08a'], KLAD_RUNE = ['#5a6a88', '#2fd8c4', '#c8fff4'], KLAD_STONE = ['#22242c', '#3e424e', '#626878', '#8a92a2'];
const KLAD_GLYPH = [[[0, -2], [0, -1], [0, 0], [0, 1], [0, 2], [1, -1], [2, -2]], [[0, -2], [1, -1], [2, 0], [1, 1], [0, 2], [0, 0]], [[0, -1], [0, 0], [0, 1], [1, -2], [1, 2], [2, -1], [2, 1]], [[0, -2], [0, -1], [0, 0], [0, 1], [0, 2], [2, -2], [2, -1], [1, 0]]];
function mkKladenets(f) {
  const L = Math.round((38 + 5.75 * f) * 1.7), w = 9 + L, p = PF.create(w, 15), cy = 7, x0 = 14, x1 = w - 2;
  for (let x = x0; x <= x1; x++) {
    const left = x1 - x, half = left < 9 ? Math.max(0, Math.round(left * 0.42)) : x < x0 + 4 ? 4 : 3 + (left > L * 0.5 ? 1 : 0) * ((x - x0) % 2 < 2 ? 1 : 0);
    for (let y = -half; y <= half; y++) PF.px(p, x, cy + y, y === -half ? KLAD_STEEL[4] : y < 0 ? KLAD_STEEL[3] : y === 0 ? KLAD_STEEL[2] : y === half ? KLAD_STEEL[1] : KLAD_STEEL[2]);
    if (left > 12 && x > x0 + 2) PF.px(p, x, cy, KLAD_STEEL[1]);   // the fuller
  }
  const step = (x1 - 14 - (x0 + 5)) / 8, gx = i => Math.round(x0 + 5 + step * (i + 0.25));
  if (f) for (let x = x0 + 3; x < gx(f - 1); x++) PF.px(p, x, cy, KLAD_RUNE[1]);   // the light runs down the fuller to the last rune lit
  for (let i = 0; i < 8; i++) for (const [dx, dy] of KLAD_GLYPH[i % 4]) PF.px(p, gx(i) + dx, cy + dy, i < f ? KLAD_RUNE[dy < 0 ? 2 : 1] : KLAD_RUNE[0]);
  for (let y = -6; y <= 6; y++) { const e = Math.abs(y) > 4 ? 1 : 0; PF.px(p, 12 - e, cy + y, KLAD_GOLD[y < 0 ? 3 : 2]); PF.px(p, 13 - e, cy + y, KLAD_GOLD[y < 0 ? 2 : 1]); }   // the guard, its ends bent back
  PF.px(p, 12, cy, '#46e0cc'); PF.px(p, 13, cy, '#1f8f86');
  for (let x = 4; x <= 11; x++) for (let y = -1; y <= 1; y++) PF.px(p, x, cy + y, x % 3 === 0 ? '#2a1512' : y < 0 ? '#8a3a30' : y ? '#4a1c18' : '#6a2a24');   // the grip, bound in red leather
  for (const [x, y, c] of [[1, -1, 2], [1, 0, 2], [1, 1, 1], [2, -2, 3], [2, -1, 3], [2, 0, 2], [2, 1, 1], [2, 2, 0], [3, -1, 2], [3, 0, 2], [3, 1, 1]]) PF.px(p, x, cy + y, KLAD_GOLD[c]);
  return PF.outline(p);
}
function mkSword(f) {
  const p = PF.create(17, 25), cx = 8;
  for (let y = 8; y <= 19; y++) for (let x = -2; x <= 2; x++) PF.px(p, cx + x, y, x === 0 ? KLAD_STEEL[y < 17 ? 1 : 2] : KLAD_STEEL[x === -2 ? 4 : x === -1 ? 3 : x === 1 ? 2 : 1]);
  for (const [y, c] of [[10, 1], [11, 2], [13, 2], [14, 1], [16, 1]]) PF.px(p, cx, y, KLAD_RUNE[c]);
  for (let x = -5; x <= 5; x++) { const e = Math.abs(x) > 3 ? 1 : 0; PF.px(p, cx + x, 6 - e, KLAD_GOLD[x < 1 ? 3 : 2]); PF.px(p, cx + x, 7 - e, KLAD_GOLD[x < 1 ? 2 : 1]); }
  PF.px(p, cx, 6, '#46e0cc'); PF.px(p, cx, 7, '#1f8f86');
  for (let y = 2; y <= 5; y++) for (let x = -1; x <= 1; x++) PF.px(p, cx + x, y, y === 3 ? '#2a1512' : x < 0 ? '#8a3a30' : x ? '#4a1c18' : '#6a2a24');
  for (const [x, y, c] of [[-1, 0, 2], [0, 0, 3], [1, 0, 2], [-1, 1, 3], [0, 1, 2], [1, 1, 1]]) PF.px(p, cx + x, y, KLAD_GOLD[c]);
  PF.ellipse(p, cx + 0.5, 21, 7.2, 3.6, KLAD_STONE, { bias: 0.5 });   // the stone it stands in
  for (const [x, y] of [[3, 19], [4, 18], [5, 18], [11, 18], [12, 19], [2, 20]]) PF.px(p, x, y, x < 8 ? '#6f9a4a' : '#4c7436');
  for (const [x, y] of [[8, 18], [7, 18], [9, 18], [6, 19], [10, 19]]) PF.px(p, x, y, KLAD_STONE[0]);
  if (f) for (const [x, y] of [[6, 15], [6, 14], [7, 13], [7, 12], [8, 11], [9, 10]]) PF.px(p, x, y, '#ffffff');
  return PF.outline(p);
}
const MORTAR_WOOD = ['#1c110c', '#3a2417', '#5c3a22', '#815433', '#a8754a'], WITCH_FIRE = ['#0f3a24', '#1f7a44', '#4fc96a', '#9ff58c', '#ecffd0'];
function mortarBody(p, cx, y0, H, R0, front) {
  const half = q => R0 * (q < 0.72 ? 1 - 0.34 * Math.sin(q / 0.72 * Math.PI / 2) : 0.66 + 0.22 * (q - 0.72) / 0.28), rim = R0 * 0.3;
  if (!front) { PF.ellipse(p, cx, y0, R0, rim, MORTAR_WOOD, { bias: 0.6, rim: false }); PF.ellipse(p, cx, y0 + 0.4, R0 - 1.6, rim - 0.9, MORTAR_WOOD, { flat: 0, rim: false }); }
  PF.fill(p, cx - R0 - 1, y0 - 1, cx + R0 + 1, y0 + H + rim, (x, y) => {
    const u = (x - cx) / R0, top = y0 + rim * Math.sqrt(Math.max(0, 1 - u * u)), q = (y - y0) / H;
    if (y < top || q < 0) return null;
    const w = half(Math.min(1, q)), v = (x - cx) / w;
    if (Math.abs(v) > 1 || y > y0 + H + rim * 0.6 * Math.sqrt(Math.max(0, 1 - v * v))) return null;
    return [v * 0.9, -0.1, Math.sqrt(Math.max(0, 1 - v * v * 0.8))];
  }, MORTAR_WOOD, { bias: 0.4, rim: false });
  for (let y = Math.floor(y0); y <= y0 + H + rim; y++) for (const a of [-0.78, -0.42, 0, 0.42, 0.78]) {   // the seams between the staves
    const q = (y - y0) / H; if (q < 0.16) continue;
    const x = Math.floor(cx + half(Math.min(1, q)) * a); if (PF.get(p, x, y)) PF.px(p, x, y, MORTAR_WOOD[1]);
  }
  for (const q of [0.24, 0.8]) {   // the hoops
    const w = half(q);
    for (let x = Math.ceil(cx - w); x < cx + w; x++) { const u = (x + 0.5 - cx) / w, y = Math.floor(y0 + q * H + rim * 0.8 * Math.sqrt(Math.max(0, 1 - u * u))); if (PF.get(p, x, y)) PF.px(p, x, y, R.steel[u < -0.35 && u > -0.75 ? 3 : u > 0.6 ? 0 : 1]); }
  }
}
function mkMortarTub(f) {
  const p = PF.create(27, 25);
  mortarBody(p, 13.5, 5, 15, 11.5, f === 1);
  const g = WITCH_FIRE;   // the carved eye
  for (const [x, y, c] of [[10, 14, 2], [11, 13, 3], [12, 12, 3], [13, 12, 3], [14, 12, 3], [15, 13, 3], [16, 14, 2], [11, 15, 2], [12, 16, 2], [13, 16, 2], [14, 16, 2], [15, 15, 2], [13, 13, 4], [13, 14, 4], [13, 15, 3]]) PF.px(p, x, y, g[c]);
  return PF.outline(p);
}
function mkMortarBroom(f) {   // the handle up in her hand at (15, 3), the twigs swinging behind: f 0 far back, 1 down, 2 forward
  const p = PF.create(26, 30), [ex, ey] = [[5, 21], [10, 25], [16, 26]][f], hx = 19, hy = 3;
  PF.line(p, hx, hy, ex, ey, MORTAR_WOOD[4]); PF.line(p, hx + 1, hy, ex + 1, ey, MORTAR_WOOD[2]);
  const dx = ex - hx, dy = ey - hy, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, straw = ['#5a4018', '#8a6526', '#c09a40', '#e8cc78'];
  for (let i = -3; i <= 3; i++) for (let j = 0; j < 8; j++) {
    const s = i * (0.35 + j * 0.13), x = ex - ux * 3 + ux * j - uy * s, y = ey - uy * 3 + uy * j + ux * s;
    if (j === 7 && i % 2) continue;
    PF.px(p, x, y, straw[(i + 3 + j) % 3 + (i < 0 ? 1 : 0)]);
  }
  for (let i = -1; i <= 1; i++) PF.px(p, ex - ux * 2 - uy * i, ey - uy * 2 + ux * i, R.red[2]);   // the binding
  return PF.outline(p);
}
function mkMortar(f) {
  const p = PF.create(17, 20);
  PF.line(p, 9, 8, 14, 1, MORTAR_WOOD[4]); PF.line(p, 10, 8, 15, 1, MORTAR_WOOD[2]);   // the broom's handle
  mortarBody(p, 7.5, 8, 8, 6.5, false);
  PF.line(p, 9, 8, 11, 5, MORTAR_WOOD[4]);
  const g = WITCH_FIRE;
  for (const [x, y, c] of [[5, 13, 2], [6, 12, 3], [7, 12, 3], [8, 12, 3], [9, 13, 2], [6, 14, 2], [7, 14, 2], [8, 14, 2], [7, 13, 4]]) PF.px(p, x, y, g[Math.min(4, c + (f ? 1 : 0))]);
  return PF.outline(p);
}
// Обережный мел: a thick stick of white chalk lying aslant, its writing end worn round, tied about the middle with a red
// thread whose ends hang loose; a ward sign scratched near its end, crumbs of chalk dust by it
const CHALK = ['#6d6656', '#b4ab94', '#e4dece', '#f7f4ea', '#ffffff'];
function mkChalk() {
  const p = PF.create(14, 11);
  PF.poly(p, [[1, 6.2], [9.6, 1], [12.8, 4.6], [3.8, 10]], CHALK, { bias: 0.6, contrast: 0.5, sideShade: 0.5 });
  PF.px(p, 1, 6, CHALK[3]); PF.px(p, 2, 8, CHALK[2]);   // the worn end
  PF.line(p, 5.6, 4, 7.4, 7.6, R.red[2]); PF.line(p, 6.4, 3.4, 8.2, 7, R.red[1]);   // the thread round its middle
  PF.px(p, 8, 8, R.red[3]); PF.px(p, 8, 9, R.red[2]); PF.px(p, 9, 9, R.red[1]);   // its loose ends
  for (const [x, y] of [[10, 3], [11, 4], [10, 5]]) PF.px(p, x, y, CHALK[1]);   // a ward sign scratched in
  PF.px(p, 4, 4, CHALK[4]); PF.px(p, 8, 2, CHALK[4]);   // bright along the top
  PF.px(p, 0, 9, CHALK[2]); PF.px(p, 12, 8, CHALK[2]); PF.px(p, 13, 7, CHALK[1]);   // crumbs
  return PF.outline(p);
}
// Созвездие: a star hung over the spot where a foe fell: a white heart and four blue-white points; it twinkles as `f` runs,
// the upright points longest on 1, the level ones on 3
const STARLIGHT = ['#2c4a9a', '#5f8fe8', '#a9cdff', '#e6f3ff', '#ffffff'];
function mkZodStar(f) {
  const p = PF.create(17, 17), c = 8, up = [6, 8, 7, 6][f], side = [6, 6, 7, 8][f];
  for (const [n, vx, vy] of [[up, 0, 1], [side, 1, 0]]) for (let i = n; i >= 1; i--) for (const d of [-1, 1]) {
    const x = c + vx * d * i, y = c + vy * d * i, tone = STARLIGHT[i > 6 ? 1 : i > 4 ? 2 : i > 2 ? 3 : 4];
    PF.px(p, x, y, tone);
    if (i <= 3) { PF.px(p, x + vy, y + vx, STARLIGHT[i > 2 ? 1 : 2]); PF.px(p, x - vy, y - vx, STARLIGHT[i > 2 ? 1 : 2]); }   // the points are broad at the root
  }
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { PF.px(p, c + x, c + y, STARLIGHT[3]); if (f === 2) PF.px(p, c + x * 3, c + y * 3, STARLIGHT[2]); }
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (!x || !y) PF.px(p, c + x, c + y, STARLIGHT[4]);
  return p;
}
// Хвостатая звезда: the comet's head over the hero, a five-pointed star with a warm heart in an icy rim, breathing
const COMET = ['#1a2a78', '#3f74e6', '#8cc8ff', '#f2fbff'];
function mkCometStar(f) {
  const p = PF.create(21, 21), R0 = [9.6, 9, 8.4, 9][f], tw = [0, 0.07, 0, -0.07][f] - Math.PI / 2;
  PF.poly(p, starPts(10.5, 10.5, R0 + 0.9, (R0 + 0.9) * 0.52, 5, tw), ['#0e1650']);   // a dark rim, so she reads on light ground and in her own glow
  PF.poly(p, starPts(10.5, 10.5, R0, R0 * 0.48, 5, tw), COMET, { bias: 0.6, rim: false });
  PF.ellipse(p, 10.5, 10.8, 3, 2.9, ['#f0a830', '#ffd86a', '#fff6c8'], { bias: 0.6, rim: false });
  PF.px(p, 9, 9, '#ffffff'); PF.px(p, 10, 9, '#ffffff'); PF.px(p, 9, 10, '#ffffff');
  return p;
}
// Просыпанная соль. Dust of the free-for-all: three sizes, two shapes of each; then (6 on) the dark rim to lay under each, so that
// many together make one cloud
const BRAWL = ['#a88c68', '#ccb48c', '#e8d8b4', '#fbf5e2'];
function mkPilePuff(f) {
  const rim = f > 5, i = f % 6, r = [9, 7, 5][i >> 1] + (rim ? 1.1 : 0), p = PF.create(25, 23), m = i % 2 ? -1 : 1, x = 12.5, y = 11.5, col = rim ? ['#4a3830'] : BRAWL;
  const lump = (dx, dy, k, bias) => PF.ellipse(p, x + m * dx * r, y + dy * r, r * k + (rim ? 0.4 : 0), r * k * 0.94 + (rim ? 0.4 : 0), col, { rim: false, bias, contrast: 0.55 });
  lump(0.52, 0.3, 0.52, 0.42); lump(-0.5, 0.34, 0.5, 0.42); lump(0, 0, 0.74, 0.56); lump(0.3, -0.42, 0.4, 0.7);
  return p;
}
// what sticks out of it, pointing up: a green fist, a bony hand, a boot, a club, a tail, a star; and a red vein that stands out over an angry head
function mkPileBit(f) {
  const p = PF.create(15, 15), G = ['#2c4a22', '#4f7a34', '#86b054', '#c2dc86'], N = ['#6a6050', '#b8ab90', '#e8dfc6', '#ffffff'], W = ['#3a2416', '#6a4426', '#96683a', '#c89a5e'];
  if (f === 0) { PF.capsule(p, 7.5, 14, 7.5, 7, 1.7, 1.9, G); PF.ellipse(p, 7.5, 5, 3.6, 3.2, G, { bias: 0.5 }); for (const x of [5, 7, 9]) PF.px(p, x, 3, G[0]); PF.px(p, 10, 6, G[0]); }
  else if (f === 1) { PF.capsule(p, 7.5, 14, 7.5, 8, 1.1, 1.1, N); PF.ellipse(p, 7.5, 6.6, 2.4, 1.8, N); for (const [x, y] of [[5, 2], [7, 1], [9, 2]]) PF.line(p, x, y, x, 5, N[2]); PF.px(p, 11, 5, N[2]); PF.px(p, 10, 6, N[2]); }
  else if (f === 2) { PF.capsule(p, 7, 14, 7, 6, 1.8, 2, ['#3c3660', '#5a528c', '#8078b8']); PF.capsule(p, 6.6, 4.2, 11, 3.4, 2.3, 1.7, W); PF.line(p, 5, 1, 11, 1, W[0]); }
  else if (f === 3) { PF.capsule(p, 7, 14, 8, 4.4, 1, 2.8, W); PF.px(p, 7, 3, W[3]); PF.px(p, 10, 5, N[1]); PF.px(p, 6, 6, N[1]); }
  else if (f === 4) { for (const [x, y] of [[7, 14], [6, 12], [6, 10], [7, 8], [8, 6], [8, 4]]) PF.ellipse(p, x + 0.5, y, 1.3, 1.5, ['#5a2a3a', '#9a4a5a', '#d88a8a']); PF.poly(p, [[8.5, 0], [11, 4.4], [6, 4.4]], ['#9a4a5a', '#d88a8a']); }
  else if (f === 5) PF.poly(p, starPts(7.5, 7.5, 6, 2.6, 5, -Math.PI / 2), ['#c88a1a', '#ffd84a', '#fff6b8'], { bias: 0.55, rim: false });
  else for (const [i, j] of [[3, 0], [3, 1], [3, 2], [2, 3], [1, 3], [0, 3]]) for (const mx of [0, 1]) for (const my of [0, 1]) { const x = 3 + (mx ? 8 - i : i), y = 3 + (my ? 8 - j : j); PF.px(p, x, y, '#ff4a3a'); }   // the vein of a temper lost
  return PF.outline(p, { color: '#1e1420' });
}
function mkPileBam(f) {   // a blow told: a burst with a white heart, large at once and gone
  const p = PF.create(27, 27), r = [12.5, 11, 8.5][f], c = 13.5;
  PF.poly(p, starPts(c, c, r, r * 0.5, 9, f * 0.35), ['#b03018']);
  PF.poly(p, starPts(c, c, r * 0.82, r * 0.42, 9, f * 0.35), ['#ffb42a']);
  if (f < 2) PF.poly(p, starPts(c, c, r * 0.58, r * 0.32, 9, f * 0.35), ['#fffbe0']);
  return p;
}
// Радуга (OMENS). `frog`: a foe that has been over the rainbow, in its seven colours, 4 frames each: sitting, the throat blown out, off the ground,
// at full stretch. `frogcrown`: an elite one wears it. IRIS: the seven colours, the outer one first (dark, body, light)
const IRIS = [['#7a1024', '#e8364a', '#ff9a90'], ['#7e3408', '#f27a24', '#ffc078'], ['#7a5a08', '#f2c42c', '#fff0a0'], ['#125a24', '#3cc04c', '#b0f59a'], ['#0c5a6a', '#34b8d8', '#b4f4ff'], ['#1c2a7e', '#4a6cec', '#b0c8ff'], ['#4a1a72', '#a452dc', '#e6b8ff']];
function mkFrog(f) {
  const p = PF.create(19, 16), [d, m, h] = IRIS[f >> 2], k = f % 4, R = [d, m, m, h, '#ffffff'];
  if (k < 2) {
    for (const s of [-1, 1]) { PF.ellipse(p, 9 + s * 5.4, 11, 3, 3, R, { bias: -0.1 }); PF.line(p, 9 + s * 4, 14, 9 + s * 8, 14, m); }   // the folded hind legs
    PF.ellipse(p, 9, 9.6, 5.6, 4.6, R, { bias: 0.2 });
    if (k === 1) PF.ellipse(p, 9, 12, 4, 2.8, ['#e8e0b0', '#fff8d8', '#ffffff'], { bias: 0.4 }); else PF.ellipse(p, 9, 12, 3, 1.6, [h, '#fff8d8'], { bias: 0.4 });
    for (const s of [-1, 1]) { PF.line(p, 9 + s * 3, 12, 9 + s * 4, 14, d); PF.ellipse(p, 9 + s * 3.6, 5, 2, 2, R, { bias: 0.4 }); PF.px(p, 9 + s * 4 - (s > 0 ? 1 : 0), 5, '#0c0818'); PF.px(p, 9 + s * 3 - (s > 0 ? 1 : 0), 4, '#ffffff'); }
    PF.line(p, 7, 9, 11, 9, d);
  } else {   // in the air, facing right
    const y = k === 2 ? 8 : 7;
    PF.line(p, 5, y + 2, 2, y + 5, m); PF.line(p, 2, y + 5, k === 2 ? 4 : 0, y + 7, m); PF.line(p, 6, y + 3, 4, y + 6, d);
    PF.ellipse(p, 9, y, 5.6, 3.4, R, { bias: 0.2, tilt: -0.35 });
    PF.line(p, 12, y + 2, 15, y + (k === 2 ? 5 : 3), m); PF.line(p, 11, y + 3, 13, y + 5, d);
    PF.ellipse(p, 13.4, y - 3.4, 2.2, 2.2, R, { bias: 0.4 }); PF.px(p, 14, y - 4, '#0c0818'); PF.px(p, 13, y - 5, '#ffffff');
    PF.line(p, 13, y, 15, y - 1, d);
  }
  return PF.outline(p);
}
// Рукавичка: `mitPaint`, a knitted mitten on its side, its fingers to the right, the thumb up, a fluffy cuff with a dark mouth to the left: S half its length, k 0..1 how stuffed
// it is, `ph` where the elbows of those inside stick out, `rot` which way the fingers point. `mitten`: six sizes as it fills by four beats of the shoving inside; `mithand`: the one on his hand,
// sixteen ways, small and then warm and big
const MITRED = ['#4a0a1e', '#8c1530', '#c92a40', '#ee5a5c', '#ffa08c'], MITFUR = ['#8d7c92', '#c9b8c4', '#f1e8e4', '#ffffff'], MITS = [10, 14, 17, 20, 23, 26];
function mitPaint(p, cx, cy, S, k, ph, rot) {
  const c = Math.cos(rot), n = Math.sin(rot), R = Math.ceil(S * 1.35), ry = 0.47 + 0.27 * k, oy = 0.1;
  for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
    const dx = (x - cx) / S, dy = (y - cy) / S, u = dx * c + dy * n, v = -dx * n + dy * c;
    const lit = (a, b, m) => { const X = a * c - b * n, Y = a * n + b * c; return -X * 0.4 - Y * 0.62 + Math.sqrt(Math.max(0, 1 - a * a - b * b)) * 0.6 + m; };
    let col = null;
    const hu = (u - 0.17) / 0.8, hv = (v - oy) / ry, ha = Math.atan2(hv, hu), hr = Math.hypot(hu, hv) / (1 + k * (0.075 * Math.sin(4 * ha + ph) + 0.05 * Math.sin(7 * ha - ph)));
    if (hr < 1) {
      const w = hv * 7.5, g = Math.floor(u * S), q = Math.floor(v * S), st = (q + (((g % 4) + 4) % 4 < 2 ? ((g % 2) + 2) % 2 : 1 - ((g % 2) + 2) % 2)) % 3 === 0;
      const zu = (u - 0.24) * 9, zv = ((w + 28) % 7) - 3.5, z = Math.abs(zu) + Math.abs(zv), b = lit(hu, hv, 0);
      const i = Math.max(0, Math.min(4, Math.floor(b * 2.5 + 1.25 - (st && S > 9 ? 0.55 : 0))));
      col = MITRED[i];
      if (S > 6 && (z < 3 && z > 1.7 || Math.abs(u + 0.3 - 0.05 * Math.abs(zv - Math.round(zv / 3.5) * 3.5)) < 0.035 || Math.abs(u - 0.72) < 0.035)) col = MITFUR[Math.max(0, Math.min(3, i))];
      else if (S > 9 && z < 0.8) col = i > 1 ? '#ffd65a' : '#c88a2a';
    }
    const tx = u - 0.03, ty = v + 0.34 + 0.24 * k, ta = 0.42, tu = (tx * Math.cos(ta) + ty * Math.sin(ta)) / 0.21, tv = (-tx * Math.sin(ta) + ty * Math.cos(ta)) / 0.4;
    if (tu * tu + tv * tv < 1 && !(hr < 0.9)) col = MITRED[Math.max(0, Math.min(4, Math.floor(lit(tu, tv, 0) * 2.5 + 1.3)))];
    const fu = (u + 0.7) / 0.24, fv = (v - oy) / (0.5 + 0.17 * k), fa = Math.atan2(fv, fu), fr = Math.hypot(fu, fv) / (1 + 0.1 * Math.sin(9 * fa + 1));
    if (fr < 1) col = MITFUR[Math.max(0, Math.min(3, Math.floor(lit(fu, fv, 0) * 2 + 1.5)))];
    const mu = (u + 0.8) / 0.15, mv = (v - oy) / (0.31 + 0.17 * k);
    if (mu * mu + mv * mv < 1 && S > 9) col = mu > 0.35 ? '#5e1a22' : '#22081a';
    if (col) PF.px(p, x, y, col);
  }
}
function mkMitten(f) {
  const i = Math.floor(f / 4), S = MITS[i], p = PF.create(Math.ceil(S * 2.3) + 2, Math.ceil(S * (1.35 + 0.5 * i / 5)) + 6);
  mitPaint(p, p.w / 2 - 0.5, p.h / 2 + S * 0.08, S, i / 5, f % 4 * Math.PI / 2, 0);
  return PF.outline(p);
}
function mkMithand(f) {
  const S = f < 16 ? 7 : 12, p = PF.create(S * 2 + 7, S * 2 + 7);
  mitPaint(p, S + 3, S + 3, S, f < 16 ? 0 : 0.25, 0, f % 16 * Math.PI / 8);
  return PF.outline(p);
}
// Неразменный пятак: a big copper five-kopeck piece turning about its upright axis. Frames 0–7 half a turn of the big one, 8–15 of the small one for his palm; a raised rim with beads, a five in relief
const PYTCU = ['#3a1408', '#7a3014', '#b8541e', '#e88a3a', '#ffc070', '#fff0c8'], PYTFIVE = ['11111', '10000', '11110', '00001', '00001', '10001', '01110'], PYTFIVES = ['111', '100', '110', '001', '110'];
function pytPaint(p, cx, cy, r, a) {
  const c = Math.cos(a), w = Math.max(0.12, Math.abs(c)), T = Math.sin(a) * r * 0.24, G = r > 6 ? PYTFIVE : PYTFIVES, gw = G[0].length, gh = G.length, gl = Math.max(0, Math.cos(2 * (a - 0.5)));
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r - 3); x <= cx + r + 3; x++) {
    const v = (y - cy) / r, edge = (x - cx + T) / (r * w), face = (x - cx - T) / (r * w), side = v * v < 1 && Math.abs(x - cx) < Math.abs(T) + r * w * Math.sqrt(1 - v * v);
    if (face * face + v * v < 1) {
      const d = Math.hypot(face, v), lit = -face * 0.45 - v * 0.75, gx = Math.floor(face * r + gw / 2 + 0.01), gy = Math.floor(y - cy + gh / 2 + 0.01);
      let i = d > (r > 6 ? 0.8 : 0.72) ? (lit > 0.15 ? 4 : lit > -0.45 ? 3 : 2) : lit < -0.3 ? 3 : 2;
      if (r > 6 && d > 0.8 && Math.floor(Math.atan2(v, face) * 5.1 + 20) % 2) i--;
      if (d < 0.8 && w > 0.5) { if (G[gy] && G[gy][gx] === '1') i = 5; else if (G[gy - 1] && G[gy - 1][gx - 1] === '1') i = 1; }
      if (gl > 0.75 && Math.abs(face + v * 0.8) < 0.24) i = Math.min(5, i + 1);
      PF.px(p, x, y, PYTCU[i]);
    } else if (side || edge * edge + v * v < 1) PF.px(p, x, y, (y & 1) ? PYTCU[1] : PYTCU[3]);
  }
}
function mkPyt(f) {
  const r = f < 8 ? 7.5 : 4.5, p = PF.create(Math.ceil(r * 2) + 6, Math.ceil(r * 2) + 2);
  pytPaint(p, p.w / 2 - 0.5, p.h / 2 - 0.5, r, f % 8 * Math.PI / 8);
  return PF.outline(p, { ink: '#2a0c04' });
}
// Элита-напёрсточница: `thimble`, a tailor's thimble big enough for a troll, seen a little from above, in four turns: dimples in rows round it, a waffled crown, a red enamel
// band with gold lozenges, a rolled rim; `thbfist`: a fist in a red boxing glove, sixteen ways round
const THBSILVER = ['#1e2230', '#454c66', '#7a84a2', '#b4c0da', '#e6eefc', '#ffffff'], THBRED = ['#4a0a1e', '#8e1632', '#cc2a48', '#f2706a'], THBGOLD = ['#7a4a10', '#d8962a', '#ffe078'];
// Испытание «Горячая картошка»: a baked potato. Frames 0–7 it turns over, whole; 8–15 the skin cracks and glows; 16–23 it is about to burst
const SPUDSKIN = ['#3c2114', '#5a3420', '#7d4c2a', '#a06a38', '#c48a4a', '#e2b26a'], SPUDHOT = ['#c23a18', '#ff7a24', '#ffd25a', '#fff4c0'];
function mkSpud(f) {
  const p = PF.create(20, 18), hot = Math.floor(f / 8), a = f % 8 * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a), fat = hot === 2 ? 1.1 : 1;
  for (let y = 0; y < 18; y++) for (let x = 0; x < 20; x++) {
    const dx = (x - 9.5) / fat, dy = (y - 8.5) / fat, u = dx * ca + dy * sa, v = -dx * sa + dy * ca, th = Math.atan2(v / 5.4, u / 7.4), R = 1 + 0.06 * Math.sin(th * 3 + 0.7) + 0.05 * Math.sin(th * 2 - 1), q = Math.hypot(u / 7.4, v / 5.4) / R;
    if (q > 1) continue;
    const lit = Math.sqrt(1 - q * q) * 0.75 - dx * 0.055 - dy * 0.085;
    let c = SPUDSKIN[Math.max(0, Math.min(5, Math.round(lit * 4.2 + 1.1)))];
    for (const [su, sv, r] of [[-3.4, -1.4, 1.5], [2.6, 1.9, 1.7], [4.4, -1.6, 1.1], [-1, 3, 1.1]]) if (Math.hypot(u - su, v - sv) < r) c = Math.hypot(u - su, v - sv) < r * 0.55 ? SPUDSKIN[0] : SPUDSKIN[1];   // charred eyes
    if (hot) {   // it splits along its back, and across
      const w = hot === 2 ? 1.5 : 0.8, z = Math.sin(u * 1.5) * 0.9, k = Math.abs(v - z) - w * (1 - Math.abs(u) / 8), k2 = Math.abs(u - 1.5 - v * 0.4) - (hot === 2 ? 0.8 : 0.3);
      if (Math.abs(u) < 6 && k < 0) c = SPUDHOT[k < -w * 0.45 ? 3 : 2];
      else if (Math.abs(u) < 6.4 && k < 0.9) c = SPUDHOT[hot === 2 ? 1 : 0];
      else if (Math.abs(v) < 4 && k2 < 0.4) c = SPUDHOT[hot === 2 ? 2 : 1];
    }
    PF.px(p, x, y, c);
  }
  return PF.outline(p, { color: '#1c0e0a' });
}
function mkSpudbit(f) {   // a piece of it: a curl of skin, gold inside
  const p = PF.create(12, 10), m = f % 3;
  const M = [['..3443....', '.34554432.', '2455544332', '1234433321', '1122222211', '.11111111.'], ['....343...', '..345543..', '.24555432.', '1234443321', '1122222111', '..111111..'], ['...3433...', '.34454543.', '2345554432', '1223443221', '.112222111', '..11111...']][m];
  M.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') PF.px(p, x + 1, y + 2, ['', '#6a3c20', '#a86c34', '#e8b850', '#ffd878', '#fff6cc'][+r[x]]); });
  return PF.outline(p, { color: '#1c0e0a' });
}
function mkThimble(f) {
  const p = PF.create(42, 48), cx = 20.5, top = 3, H = 37, ph = f / 4;
  const half = v => v < 0.24 ? 13.2 * Math.sqrt(Math.max(0, 1 - Math.pow(1 - v / 0.24, 2))) : 13.2 + (v - 0.24) / 0.76 * 5.2;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    let col = null;
    for (let k = 0; k < 2 && !col; k++) {   // the wall, bent round towards the eye; then its rolled rim
      const u0 = (x - cx) / (k ? 19.6 : 18.4); if (Math.abs(u0) > 1) continue;
      let v = (y - top) / H, w = 1, u = 0;
      for (let i = 0; i < 3; i++) { w = Math.max(0.1, half(Math.max(0, Math.min(1, v)))); u = (x - cx) / (k ? 19.6 : w); if (Math.abs(u) > 1) break; v = (y - top - 5 * Math.max(0, v) * Math.sqrt(1 - u * u)) / H; }
      if (Math.abs(u) > 1) continue;
      const a = Math.asin(u), z = Math.sqrt(1 - u * u), lit = z * 0.62 - u * 0.62 + (v < 0.24 ? (0.24 - v) * 2.2 : 0);
      if (k) { if (v > 0.93 && v < 1.03) col = THBSILVER[Math.max(1, Math.min(5, Math.round(lit * 3.4 + 1.5 - (v > 1 ? 1.4 : 0))))]; continue; }
      if (v < 0 || v > 0.95) continue;
      const g = a / Math.PI * 16 + ph * 2;
      if (v > 0.7 && v < 0.9) {   // the band
        const s = Math.floor(lit * 2.6 + 0.9), t = (v - 0.8) / 0.075, m = Math.abs(((g / 2 % 1) + 1) % 1 - 0.5) * 2;
        col = v < 0.725 || v > 0.875 ? THBGOLD[Math.max(0, Math.min(2, s))] : m + Math.abs(t) * 0.75 < 0.72 ? THBGOLD[Math.max(0, Math.min(2, s + (m + Math.abs(t) < 0.35 ? 1 : 0)))] : THBRED[Math.max(0, Math.min(3, s))];
        continue;
      }
      let i = Math.round(lit * 3.2 + 1.35);
      if (v > 0.12) {   // dimples, every other row half a step aside: dark towards the light, a glint at the far lip
        const r = (v - 0.12) * 8.4, row = Math.floor(r), du = ((a / Math.PI * 11 + ph * 2 + (row % 2 ? 0.5 : 0)) % 1 + 1) % 1 - 0.5, dv = r - row - 0.5;
        if (v < 0.68 && du * du + dv * dv < 0.13) i += du + dv < 0.05 ? -2 : 1;
      } else if ((Math.floor(x / 2) + Math.floor(y / 2)) % 2) i--;   // the waffled crown
      col = THBSILVER[Math.max(0, Math.min(5, i))];
    }
    if (col) PF.px(p, x, y, col);
  }
  return PF.outline(p);
}
function mkThbfist(f) {
  const p = PF.create(26, 26), a = f / 16 * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), up = c < 0 ? -1 : 1;
  for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) {
    const dx = x - 12.5, dy = y - 12.5, u = dx * c + dy * n, v = (-dx * n + dy * c) * up; let col = null;
    const sh = (cx, cy, rx, ry, r) => { const e = (u - cx) / rx, q = (v - cy) / ry, d = e * e + q * q; if (d > 1) return null; const X = e * c - q * up * n, Y = e * n + q * up * c, l = -X * 0.45 - Y * 0.65 + Math.sqrt(1 - d) * 0.6; return r[Math.max(0, Math.min(r.length - 1, Math.floor(l * 2.4 + 1.3)))]; };
    col = sh(3, 0, 7.6, 7.4, THBRED) || col;
    if (col && (Math.abs(v - 1.6) < 0.5 || Math.abs(v + 2.2) < 0.5) && u > 6.5) col = THBRED[0];   // between the fingers
    col = sh(1, -5.6, 4.6, 2.8, THBRED) || col;   // the thumb
    if (u < -3.4 && u > -8.4 && Math.abs(v) < 5) col = u < -7.2 || Math.abs(u + 4) < 0.6 ? THBGOLD[1] : v < -2 ? '#ffffff' : v > 2.4 ? '#a8a0b8' : '#e8e0ea';   // the cuff
    if (col) PF.px(p, x, y, col);
  }
  return PF.outline(p);
}
// Клубок-путеводник: `clew`, the ball of wool in five sizes (radius 5, 8, 12, 16, 20 px) by eight turns as it rolls to the right: three
// windings, one across another, each strand with its groove
const CLEWRED = ['#3a0616', '#7c0e28', '#c41e36', '#f0504a', '#ffb09a'], CLEWR = [5, 8, 12, 16, 20];
function clewPaint(p, cx, cy, R, turn) {
  const c = Math.cos(turn), n = Math.sin(turn), w = R < 7 ? 2.6 : R < 10 ? 2.9 : 3.3;
  for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
    const u = (x - cx) / R, v = (y - cy) / R, q = 1 - u * u - v * v;
    if (q < 0) continue;
    const z = Math.sqrt(q), u1 = u * 0.88 - v * 0.47, Y = u * 0.47 + v * 0.88, X = u1 * c + z * n, Z = -u1 * n + z * c, a = Math.abs(X), b = Math.abs(Y), d = Math.abs(Z);
    const s = a > b && a > d ? Y * 0.8 + Z * 0.6 : b > d ? X * 0.6 - Z * 0.8 : X * 0.92 + Y * 0.4, k = s * R / w, g = k - Math.floor(k);
    PF.px(p, x, y, CLEWRED[Math.max(0, Math.min(4, Math.floor((-u * 0.42 - v * 0.6 + z * 0.68) * 2 + 1.72 + (g < 0.34 ? -1.1 : g > 0.7 ? 0.35 : 0))))]);
  }
}
function mkClew(f) {
  const R = CLEWR[Math.floor(f / 8)], S = R * 2 + 3, p = PF.create(S, S);
  clewPaint(p, S / 2 - 0.5, S / 2 - 0.5, R, f % 8 / 8 * Math.PI * 2);
  return PF.outline(p);
}
// Гребень Яги: `combtree`, the wood that springs up from it: a fir, a birch, a hollow old tree that looks at you, each sprouting (0, 1), overshooting (2) and
// grown (3), its foot 3 px above the bottom edge; `combfly`: the comb itself, turning in eighths
const COMBFIR = ['#081c30', '#0f4458', '#1c8080', '#46cca4', '#d0ffdc'], COMBGOLD = ['#5a3a08', '#a8740e', '#e8b428', '#ffe678', '#fffbd0'], COMBBARK = ['#1c0e14', '#3e2420', '#6a4030', '#9a6444'];
function mkCombtree(f) {
  const k = Math.floor(f / 4), g = [0.34, 0.7, 1.1, 1][f % 4], w = [1.25, 1.12, 0.94, 1][f % 4], p = PF.create(34, 48), bx = 17, by = 45, at = (x, y) => [bx + x * w, by - y * g];
  const poly = (pts, c, o) => PF.poly(p, pts.map(([x, y]) => at(x, y)), c, o), dot = (x, y, c) => PF.px(p, Math.round(bx + x * w), Math.round(by - y * g), c), cap = (x0, y0, x1, y1, r0, r1, c) => { const [a, b] = at(x0, y0), [u, v] = at(x1, y1); PF.capsule(p, a, b, u, v, r0, r1, c); };
  if (k === 0) {
    cap(0, 1, 0, 9, 2.2, 1.8, COMBBARK);
    for (const [y0, y1, r] of [[5, 18, 12], [13, 26, 10], [21, 33, 7.6], [28, 41, 5]]) {   // four skirts of boughs, their tips light
      poly([[-r, y0], [-r * 0.55, y0 + 1.6], [-r * 0.3, y0 - 0.6], [0, y0 + 1.2], [r * 0.3, y0 - 0.6], [r * 0.55, y0 + 1.6], [r, y0], [r * 0.3, y0 + (y1 - y0) * 0.62], [0, y1], [-r * 0.3, y0 + (y1 - y0) * 0.62]], COMBFIR.slice(0, 4), { bias: 0.46 });
      if (f % 4 > 1) for (const x of [-r, -r * 0.3, r * 0.3, r]) dot(x, y0 + (Math.abs(x) === r ? 0.4 : 0), COMBFIR[4]);
    }
  } else if (k === 1) {
    cap(0, 1, 0.6, 26, 2, 1.4, ['#6a7088', '#c8cede', '#ffffff']); for (const [x, y] of [[-1, 5], [0, 5], [1, 9], [0, 13], [-1, 13], [1, 18], [0, 22]]) dot(x, y, '#1c1a2a');
    for (const [x, y, rx, ry] of [[-5, 24, 6.4, 6], [6, 25, 6, 6], [0, 32, 7.4, 7.4], [-4, 18, 4, 3.4], [6, 18.6, 3.6, 3]]) { const [a, b] = at(x, y); PF.ellipse(p, a, b, rx * w, ry * g, COMBGOLD.slice(0, 4), { bias: 0.5 }); }
    if (f % 4 > 1) for (const [x, y] of [[-6, 27], [-2, 36], [4, 34], [7, 28], [0, 30], [-8, 23], [2, 38], [9, 24]]) dot(x, y, COMBGOLD[4]);
  } else {
    cap(0, 1, 0, 17, 5.4, 4.4, COMBBARK); cap(-4, 1, -8, 0, 1.8, 0.9, COMBBARK.slice(0, 3)); cap(4, 1, 8, 0, 1.8, 0.9, COMBBARK.slice(1));
    cap(-2, 16, -10, 27, 1.8, 0.8, COMBBARK); cap(2, 16, 9, 29, 1.9, 0.8, COMBBARK); cap(-7, 23, -13, 24, 0.9, 0.6, COMBBARK.slice(1)); cap(6, 24, 13, 25, 0.9, 0.6, COMBBARK.slice(1)); cap(0, 17, -1, 33, 1.7, 0.7, COMBBARK);
    for (const [x, y, r] of [[-11, 28, 4], [10, 30, 4.2], [-1, 34, 4.4], [-13, 24, 2.6], [13, 25, 2.6]]) { const [a, b] = at(x, y); PF.ellipse(p, a, b, r * w, r * 0.8 * g, COMBFIR.slice(0, 4), { bias: 0.5 }); }
    if (f % 4 > 1) { for (const x of [-3, 2]) { dot(x, 13, '#ffd23a'); dot(x + 1, 13, '#fff6b0'); dot(x, 12, '#ff9a2a'); dot(x + 1, 12, '#ffd23a'); } for (const [x, y] of [[-2, 8], [-1, 7], [0, 7], [1, 7], [2, 8], [-1, 8], [0, 8], [1, 8]]) dot(x, y, '#0c0610'); dot(-1, 9, '#ffb040'); dot(1, 9, '#ffb040'); }
  }
  return PF.outline(p);
}
// `combberry`: a strawberry bush among them, 0 green, 1 and 2 ripe, the berries swaying
function mkCombberry(f) {
  const p = PF.create(17, 15), d = f === 2 ? 1 : 0, leaf = (x, y, c, e) => { for (const [a, b, q] of [[0, 0, c], [1, 0, c], [-1, 1, c], [0, 1, e], [1, 1, c], [2, 1, c], [0, 2, c], [1, 2, c]]) PF.px(p, x + a, y + b, q); };
  for (const [x0, y0, x1, y1] of [[8, 13, 3, 6], [8, 13, 13, 6], [8, 13, 8, 3]]) PF.line(p, x0, y0, x1, y1, '#1c7a3c');
  leaf(2, 4, '#3cb84c', '#a8f07c'); leaf(12, 4, '#3cb84c', '#a8f07c'); leaf(7, 1, '#58d45c', '#d8ffa0'); leaf(4, 10, '#2a9444', '#6cdc60'); leaf(10, 10, '#2a9444', '#6cdc60');
  if (f) for (const [x, y] of [[3, 7 + d], [8, 5 + d], [12, 8 - d]]) { for (const [a, b, c] of [[0, 0, '#ff8a6a'], [1, 0, '#ff3a3a'], [2, 0, '#e0202c'], [0, 1, '#ff3a3a'], [1, 1, '#ffe07a'], [2, 1, '#c0142a'], [0, 2, '#e0202c'], [1, 2, '#ff3a3a'], [2, 2, '#a00c28'], [1, 3, '#c0142a']]) PF.px(p, x + a, y + b, c); PF.px(p, x + 1, y - 1, '#d8ffa0'); }
  else for (const [x, y] of [[4, 8], [9, 6], [13, 8]]) PF.px(p, x, y, '#ffffff');
  return PF.outline(p);
}
function mkCombfly(f) {
  const p = PF.create(17, 17), a = f / 8 * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), at = (x, y) => [8 + x * c - y * n, 8 + x * n + y * c], line = (x0, y0, x1, y1, q) => { const [i, j] = at(x0, y0), [u, v] = at(x1, y1); PF.line(p, i, j, u, v, q); };
  for (let x = -6; x <= 6; x += 2) line(x, 0, x * 0.94, 5, x === -6 || x === 6 ? '#c88a3c' : '#ffe2a0');
  PF.poly(p, [at(-7, -1), at(-6, -4), at(-2, -5.4), at(2, -5.4), at(6, -4), at(7, -1), at(7, 1), at(-7, 1)], ['#5a2e10', '#a8642a', '#dc9a4a', '#ffd48a'], { bias: 0.55 });
  for (const [x, y, q] of [[-3, -2, '#e0342c'], [3, -2, '#e0342c'], [0, -3, '#e0342c'], [0, -1, '#3a9a5c']]) PF.px(p, Math.round(at(x, y)[0]), Math.round(at(x, y)[1]), q);
  return PF.outline(p);
}
// Сон-трава: `nightcap` for a sleeping foe (three colours, two sways each), and `dreamherb`, the two pasque flowers at the
// hero's shoulder (0 shut and drooping, 1, 2 open and nodding)
const NIGHTCAPS = [['#1c2466', '#3a50b4', '#6a8cf0', '#fff2a0'], ['#5a1230', '#b02a4c', '#f0627c', '#ffe0e8'], ['#0e4034', '#1e8060', '#56c890', '#e0ffe8']];
function mkNightcap(f) {
  const p = PF.create(14, 11), [D, B, L, S] = NIGHTCAPS[f >> 1], sway = f & 1;
  ['....BBBB....', '..BLLBSBBB..', '.BLSBBBDBBD.', '.BLBBSBD.BBD', 'BLBSBBBD..BD'].forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') PF.px(p, x + 1, y + 1, { D, B, L, S }[k]); }));
  for (let x = 1; x < 10; x++) { PF.px(p, x, 6, x < 3 ? '#ffffff' : x > 7 ? '#b8bcd8' : '#eef0fc'); PF.px(p, x, 7, x < 2 ? '#d8dcf0' : '#a8accc'); }
  const v = sway ? 6 : 7;   // the pompon
  for (const [a, b, c] of [[0, 0, '#ffffff'], [1, 0, '#d8dcf0'], [0, 1, '#d8dcf0'], [1, 1, '#a8accc']]) PF.px(p, 11 + a, v + b, c);
  return PF.outline(p);
}
const DREAMHERB = ['#3a1a5e', '#6a3aa4', '#a06ae0', '#d8b4ff'];
function mkDreamherb(f) {
  const p = PF.create(15, 15), [D, B, L, W] = DREAMHERB, nod = f === 2 ? 1 : 0;
  const stem = (x0, y0, x1, y1) => { PF.line(p, x0, y0, x1, y1, '#5a8a4a'); PF.px(p, Math.round((x0 + x1) / 2) + 1, Math.round((y0 + y1) / 2), '#b8d8a0'); };
  if (!f) {   // shut: two silvery buds hanging their heads
    stem(7, 13, 4, 7); stem(8, 13, 11, 6); PF.line(p, 4, 7, 2, 8, '#5a8a4a'); PF.line(p, 11, 6, 13, 7, '#5a8a4a');
    for (const [x, y] of [[1, 9], [12, 8]]) for (const [a, b, c] of [[0, 0, L], [1, 0, B], [0, 1, B], [1, 1, D], [0, 2, B], [1, 2, D], [0, 3, D]]) PF.px(p, x + a, y + b, c);
  } else {
    stem(7, 13, 4, 6 + nod); stem(8, 13, 11, 8 - nod);
    for (const [x, y, r] of [[4, 4 + nod, 0], [11, 7 - nod, 1]]) {
      for (const [a, b, c] of [[0, -3, L], [-1, -2, W], [1, -2, L], [-3, -1, L], [-2, -1, W], [2, -1, B], [3, -1, B], [-3, 0, L], [-2, 0, L], [2, 0, B], [-2, 1, B], [-1, 1, L], [1, 1, B], [2, 1, D], [-1, 2, B], [0, 2, D], [1, 2, D], [0, -2, L], [-1, 0, L], [1, 0, L], [-1, -1, '#ffc83a'], [0, -1, '#fff2a0'], [1, -1, '#ffc83a'], [0, 0, '#ffc83a'], [0, 1, B]]) if (!r || Math.abs(a) < 3) PF.px(p, x + a, y + b, c);
    }
  }
  return PF.outline(p);
}
function mkFrogCrown() {
  const p = PF.create(11, 8);
  for (let x = 1; x < 10; x++) for (let y = 7 - [2, 5, 3, 2, 6, 2, 3, 5, 2][x - 1]; y < 7; y++) PF.px(p, x, y, y > 5 ? '#c8862a' : x < 5 ? '#fff0a0' : '#ffc83a');
  PF.px(p, 5, 5, '#e8364a'); PF.px(p, 3, 6, '#4a6cec'); PF.px(p, 7, 6, '#3cc04c');
  return PF.outline(p);
}
// Посуда к счастью: `dish`, blue and white crockery seen from the side (0, 1 plates, 2 a bowl, 3 a cup, 4 a teapot, 5 a jug, 6 a tureen with a gilt rim,
// 7 a saucer), DISH_H how high each stands; `chinabit` its shards (six); `clover`, four leaves, still and turned
const DISH_C = { W: '#ffffff', l: '#dbe5f6', s: '#9fb2dc', B: '#2348b8', b: '#6f95f2', G: '#ffce4a', g: '#b87a1e' };
const DISH_H = [3, 3, 5, 5, 10, 12, 10, 2];
const DISHES = [
  ['.WWWWWWWWWWWWW.', '..lBlBlBlBlBl..', '....ssssssss...'],
  ['.bBbBbBbBbBbBb.', '..WWWWWWWWWWl..', '....ssssssss...'],
  ['WWWWWWWWWWWWW', '.lWBWWBWWBWs.', '.lWWbWWbWWls.', '..llWWWWlls..', '....ssss.....'],
  ['WWWWWWWW..', 'lWBWWBWsBB', 'lWWBBWWs.B', '.lWWWWls.B', '..ssssBBB.'],
  ['.......BB.......', '......bWWb......', '....WWWWWWWW....', 'B..lWWWWWWWWl.BB', 'BBlWWBBWWBBWWB.B', '.BWWBGBWBGBWWB.B', '..lWWBBWWBBWlB..', '..llWWWWWWWls...', '...lllWWWlss....', '....ssssssss....'],
  ['..WWWWWW..', '..lBBBBs..', '...lWWs.BB', '...lWWs..B', '..lWWWls.B', '.lWWBWWlsB', 'lWWBbBWWls', 'lWBbGbBWls', 'lWWBbBWWls', '.lWWBWWls.', '.llWWWlss.', '..ssssss..'],
  ['........GG.........', '.....WWWWWWWWW.....', '...lWBbWWBbWWBbl...', 'GGGGGGGGGGGGGGGGGGG', 'G.lWWWBBWWWBBWWWs.G', 'GGlWWBbbBWBbbBWWsGG', '...lWWBBWWWBBWWs...', '....llWWWWWWWls....', '......ssssss.......', '.....gGGGGGGg......'],
  ['WWWWWWWWWWW', '..sBsBsBs..'],
];
function mkDish(f) {
  const R = DISHES[f], p = PF.create(R[0].length + 2, R.length + 2);
  R.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') PF.px(p, x + 1, y + 1, DISH_C[k]); }));
  return PF.outline(p);
}
function mkChinabit(f) {
  const p = PF.create(7, 7);
  [['WWWB', '.WBl', '..Ws', '...s'], ['..W..', '.WBl.', 'WWbls', '.sss.'], ['WWWWl', '.BbBs', '..ss.'], ['B..', 'WW.', 'WbW', 'Wls', 's..'], ['WBbW', 'lWs.', '.s..'], ['GGW.', '.WWl', '..ls']][f].forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') PF.px(p, x + 1, y + 1, DISH_C[k]); }));
  return PF.outline(p);
}
function mkClover(f) {
  const p = PF.create(9, 9);
  (f ? ['..LG.GL.', '..GG.GG.', '...GSG..', '..GGSGG.', '..LG.GL.', '....S...', '...S....'] : ['...LG...', '...GG...', '.LG.S.LG', '.GG.S.GG', '...GG...', '...LG.S.', '.....S..']).forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') PF.px(p, x, y + 1, { L: '#c8ffa0', G: '#3cc84c', S: '#1e7a34' }[k]); }));
  return PF.outline(p);
}
// Присядем на дорожку: `depsack`, the bundle he sits down on, red with white peas, its two ears tied in front; `bindle`, the same on a stick
// over his shoulder; `verst`, a striped milestone with its number on a board (five), `verstfall` it falls over to the right (its foot stays
// at 5, 33); `depbub`, a word left unsaid: three dots in a bubble, the first so many of them dark
const KNAP = ['#5a0f1c', '#a81f2c', '#e04038', '#ff8a6a'], VERST_NUM = ['.#.##..#..#.###', '##...#.#.#..###', '##...#.#...###.', '#.##.####..#..#', '####..##...###.'];
function mkDepsack() {
  const p = PF.create(24, 15);
  PF.ellipse(p, 11.5, 8.4, 10, 5.4, KNAP, { bias: 0.5 });
  for (const [x, y] of [[3, 7], [6, 5], [5, 10], [17, 5], [18, 10], [20, 7]]) { PF.px(p, x, y, '#fff2dc'); PF.px(p, x + 1, y, '#ffd8c0'); }
  for (const [x0, y0, x1, y1, c] of [[11, 6, 7, 9, 0], [12, 6, 16, 9, 0], [11, 5, 7, 8, 3], [12, 5, 16, 8, 3], [10, 5, 8, 6, 2], [13, 5, 15, 6, 2]]) PF.line(p, x0, y0, x1, y1, KNAP[c]);   // the knot, its two ears hanging down in front
  for (const [x, y, c] of [[11, 5, 1], [12, 5, 1], [11, 6, 0], [12, 6, 0], [11, 4, 3], [12, 4, 3], [9, 12, 0], [11, 11, 0], [14, 12, 0]]) PF.px(p, x, y, KNAP[c]);
  return PF.outline(p);
}
function mkBindle() {
  const p = PF.create(18, 18);
  PF.line(p, 5, 6, 16, 16, R.wood[1]); PF.line(p, 5, 5, 16, 15, R.wood[3]);
  PF.ellipse(p, 5.6, 9.4, 4.6, 4.2, KNAP, { bias: 0.55 });
  for (const [x, y] of [[4, 8], [7, 10], [4, 12]]) PF.px(p, x, y, '#fff2dc');
  PF.line(p, 4, 5, 2, 3, KNAP[2]); PF.line(p, 6, 5, 7, 2, KNAP[2]); PF.px(p, 5, 5, KNAP[0]); PF.px(p, 5, 4, KNAP[3]);
  return PF.outline(p);
}
function verstPole(p, x0, y0, a, len) {   // the pole, its foot at x0, y0, leaning `a` from upright
  const ux = Math.sin(a), uy = -Math.cos(a);
  for (let t = 0; t <= len * 2; t++) for (let w = -4; w <= 4; w++) {
    const q = t / 2, v = w / 2, x = Math.round(x0 + ux * q - uy * v), y = Math.round(y0 + uy * q + ux * v), top = q > len - 2;
    if (top && Math.abs(v) > (len - q) + 0.5) continue;
    const dark = Math.floor((q + v * 1.4 + 40) / 4) % 2 === 0;
    PF.px(p, x, y, top ? '#c8322c' : dark ? (v < 0 ? '#3a3650' : '#201c30') : v < 0 ? '#ffffff' : v > 1.2 ? '#a8b0cc' : '#dfe6f6');
  }
}
function mkVerst(f) {
  const p = PF.create(15, 35);
  verstPole(p, 7, 33, 0, 31);
  PF.box(p, 1, 7, 13, 9, ['#5a3a1c', '#b8863c', '#ffe6a0', '#fff8dc'], { r: 1 });
  const N = VERST_NUM[f];
  for (let i = 0; i < 15; i++) if (N[i] === '#') PF.px(p, 6 + i % 3, 9 + Math.floor(i / 3), '#3a1c14');
  return PF.outline(p);
}
function mkVerstFall(f) {
  const p = PF.create(42, 38), a = [0.45, 1, 1.5][f];
  verstPole(p, 5, 34, a, 31);
  const cx = 5 + Math.sin(a) * 22, cy = 34 - Math.cos(a) * 22;
  PF.poly(p, [[-6, -4], [6, -4], [6, 4], [-6, 4]].map(([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]), ['#5a3a1c', '#b8863c', '#ffe6a0', '#fff8dc'], { bias: 0.6 });
  return PF.outline(p);
}
function mkDepbub(f) {
  const p = PF.create(19, 15);
  PF.box(p, 1, 1, 17, 9, ['#b8c4e4', '#ffffff', '#ffffff', '#ffffff'], { r: 3 });
  for (const [x, y] of [[8, 10], [9, 10], [10, 10], [8, 11], [9, 11], [8, 12]]) PF.px(p, x, y, '#ffffff');
  for (let i = 0; i < 3; i++) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) PF.px(p, 4 + i * 4 + x + (i > 1 ? 1 : 0), 5 + y, i < f ? '#2a1c3c' : '#c4cde6');
  return PF.outline(p);
}
function mkSaltPinch() {   // a pinch of salt in the air
  const p = PF.create(9, 8);
  PF.ellipse(p, 4.5, 4.2, 3, 2.4, ['#8fa0c8', '#d6e2f6', '#ffffff'], { bias: 0.6 });
  for (const [x, y] of [[1, 1], [7, 1], [4, 0], [1, 6], [8, 5]]) PF.px(p, x, y, '#ffffff');
  return p;
}
// Отсрочка: the bill for a wound, a strip of parchment curled at the top with four lines of ink and a red wax seal; `f` lines
// are struck off already (none left at 4: the seal has turned green)
const BILL = ['#7a5a34', '#c9a870', '#ecd9a8', '#fff4d2'];
function mkBill(f) {
  const p = PF.create(12, 13), done = f >= 4;
  for (let y = 2; y <= 11; y++) for (let x = 1; x <= 10; x++) PF.px(p, x, y, x === 10 || y === 11 ? BILL[1] : BILL[2]);
  for (let x = 1; x <= 10; x++) { PF.px(p, x, 1, BILL[3]); PF.px(p, x, 2, BILL[1]); }   // the curl
  PF.px(p, 0, 1, BILL[1]); PF.px(p, 11, 1, BILL[0]);
  PF.px(p, 3, 11, null); PF.px(p, 1, 11, BILL[1]); PF.px(p, 6, 11, null);   // a ragged foot
  for (let i = 0; i < 4; i++) if (i < 4 - f) for (let x = 2; x <= (i === 3 ? 5 : i === 1 ? 8 : 9); x++) PF.px(p, x, 4 + i * 2, x % 4 === 1 ? '#6a4a3a' : '#3a2030');
  const S = done ? ['#1b7436', '#38ab4b', '#b8f0a0'] : ['#7a1420', '#d02a34', '#ff9a8a'];   // the wax
  for (const [x, y, c] of [[7, 8, 1], [8, 8, 1], [6, 9, 1], [7, 9, 2], [8, 9, 1], [9, 9, 0], [6, 10, 1], [7, 10, 1], [8, 10, 0], [9, 10, 0], [7, 11, 0], [8, 11, 0]]) PF.px(p, x, y, S[c]);
  return PF.outline(p);
}
// Тайник: a fresh mound of dark earth, the iron-banded corner of a buried chest poking out of it, a few clods round it
const CACHE_SOIL = ['#1e130c', '#3a2616', '#5a3c22', '#7c5634'];
function mkCache() {
  const p = PF.create(17, 11);
  PF.ellipse(p, 8.5, 7.4, 8, 3.4, CACHE_SOIL, { bias: 0.35 });
  PF.poly(p, [[4, 6.6], [6.2, 2.6], [13, 3.4], [12.6, 6.6]], R.wood.slice(0, 4), { bias: 0.5 });   // the lid's corner
  PF.line(p, 7.4, 2.8, 6.8, 6.4, R.steel[1]); PF.line(p, 11, 3.2, 10.8, 6.4, R.steel[1]); PF.line(p, 6.2, 2.6, 13, 3.4, R.steel[2]);   // iron bands
  PF.px(p, 9, 4.6, R.gold[2]); PF.px(p, 9, 5.4, R.gold[1]);   // its lock
  for (const [x, y] of [[1.5, 8.5], [15, 9], [3, 4.8], [14.6, 5.8]]) PF.px(p, x, y, CACHE_SOIL[2]);   // clods
  return PF.outline(p);
}
// Заговорённая элита: the charm stone, a squat standing stone with a jade rune cut in its face (a stem with two pairs of
// boughs over a ring at the root); frame f = blows it has taken: cracks spread over it, a chip goes off its head, the rune dims
const CHARM_JADE = ['#0f3a30', '#1f7a5e', '#3fc49a', '#7ff0c8', '#dcfff2'];
// Распутье: the rune stone at the parting of the ways, a tall leaning slab, moss at its root and on its shoulder, three
// short lines of runes, one for each road (red, gold, green). Frames: 0 the runes dull, 1 lit
const FORK_RUNES = [['#5a2a2a', '#ff7a5a'], ['#5a4a22', '#ffd860'], ['#2a4a32', '#86f08a']];
function mkForkStone(f) {
  const p = PF.create(22, 29);
  PF.poly(p, [[2.6, 28.6], [2, 17], [3.4, 7], [7.6, 1.6], [13, 0.8], [17.6, 4.6], [19.6, 13], [19.8, 28.6]], R.stone.slice(0, 4), { bias: 0.46, sideShade: 0.55 });
  PF.line(p, 14, 2, 13, 5, R.stone[0]); PF.line(p, 13, 5, 15, 7, R.stone[0]); PF.px(p, 18, 20, R.stone[0]); PF.line(p, 17, 21, 18, 25, R.stone[0]);   // cracks
  for (const [x, y, c] of [[3, 27, 1], [4, 26, 2], [3, 25, 1], [5, 27, 2], [6, 28, 1], [16, 28, 1], [17, 27, 2], [18, 27, 1], [18, 26, 2], [19, 28, 1], [8, 28, 0], [13, 28, 0], [5, 6, 1], [6, 5, 2], [7, 4, 2], [8, 3, 1], [6, 6, 1], [7, 5, 1]]) PF.px(p, x, y, R.moss[c]);
  // three rows of runes, cut deep: a dark edge under each stroke
  const rows = [[[5, 9, 5, 12], [5, 9, 7, 10], [9, 9, 9, 12], [9, 11, 11, 9], [13, 9, 13, 12], [15, 9, 15, 12], [13, 10, 15, 11]],
    [[5, 15, 5, 18], [5, 16, 7, 15], [9, 15, 11, 18], [11, 15, 9, 18], [13, 15, 13, 18], [13, 17, 16, 15]],
    [[5, 21, 7, 21], [6, 21, 6, 24], [9, 21, 9, 24], [9, 22, 11, 24], [13, 24, 14, 21], [14, 21, 15, 24]]];
  rows.forEach((r, i) => { for (const [x0, y0, x1, y1] of r) PF.line(p, x0 + 1, y0 + 1, x1 + 1, y1 + 1, R.stone[0]); for (const [x0, y0, x1, y1] of r) PF.line(p, x0, y0, x1, y1, FORK_RUNES[i][f]); });
  return PF.outline(p);
}
// the sign over the end of a road: what it gives, and small at its lower right the price. Frames: 0 the sword and a drop of
// blood, 1 the coins and a skull, 2 the heart and a broken blade
function mkForkSign(f) {
  const p = PF.create(17, 15);
  if (f === 0) {
    PF.line(p, 4, 9, 11, 2, '#8fa8c8'); PF.line(p, 5, 9, 12, 2, '#dcebff'); PF.line(p, 5, 10, 12, 3, '#ffffff'); PF.px(p, 13, 1, '#ffffff'); PF.px(p, 12, 1, '#dcebff');
    PF.line(p, 2, 7, 6, 12, '#e0a030'); PF.line(p, 3, 7, 7, 12, '#ffd860'); PF.line(p, 1, 12, 3, 10, '#a8582a'); PF.px(p, 1, 13, '#e0a030'); PF.px(p, 2, 12, '#c87840');
    for (const [x, y, c] of [[13, 8, 1], [12, 10, 1], [13, 9, 2], [14, 10, 1], [12, 11, 2], [13, 10, 2], [13, 11, 1], [14, 11, 1], [12, 12, 1], [13, 12, 1], [14, 12, 0], [13, 13, 0], [15, 11, 0], [11, 11, 0]]) PF.px(p, x, y, ['#8a1420', '#e02a38', '#ff9a90'][c]);
  } else if (f === 1) {
    const D = R.gold[0], M = R.gold[2], L = R.gold[3];   // three coins, a dark rim round each
    for (const [cx, cy] of [[7, 3], [3, 7], [7, 10]]) ['.DDDD.', 'DLLMMD', 'DLWDMD', 'DLMDMD', 'DMMMMD', '.DDDD.'].forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') PF.px(p, cx + x - 3, cy + y - 3, { D, M, L, W: '#fffbe0' }[c]); }));
    PF.ellipse(p, 12.6, 9.6, 2.7, 2.4, ['#a8a090', '#e4dccc', '#fff8ea'], { bias: 0.5, rim: false });   // the skull
    for (const [x, y] of [[11, 10], [14, 10]]) { PF.px(p, x, y, '#2a1420'); } PF.px(p, 11, 9, '#2a1420'); PF.px(p, 14, 9, '#2a1420');
    for (const x of [11, 12, 13, 14]) { PF.px(p, x, 12, x % 2 ? '#e4dccc' : '#6a5a5a'); } PF.px(p, 12, 13, '#c8bca8'); PF.px(p, 13, 13, '#c8bca8');
  } else {
    ['.LLM...MMD.', 'LWWMM.MMMMD', 'LWLMMMMMMMD', 'LLMMMMMMMMD', 'LMMMMMMMMDD', '.MMMMMMMDD.', '..MMMMMDD..', '...MMMDD...', '....MDD....', '.....D.....'].forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') PF.px(p, x + 1, y + 1, { D: '#1f7a3a', M: '#46c85e', L: '#a0f59a', W: '#eaffe0' }[c]); }));
    PF.line(p, 15, 7, 14, 8, '#dcebff'); PF.line(p, 14, 7, 13, 8, '#8fa8c8');   // the blade, snapped: its tip above, its stump and hilt below
    PF.line(p, 12, 11, 13, 10, '#dcebff'); PF.line(p, 11, 11, 12, 10, '#8fa8c8'); PF.px(p, 10, 11, '#e0a030'); PF.px(p, 11, 12, '#ffd860'); PF.px(p, 12, 13, '#e0a030'); PF.px(p, 10, 13, '#a8582a'); PF.px(p, 9, 14, '#a8582a');
  }
  return PF.outline(p);
}
function mkCharmStone(f) {
  const p = PF.create(13, 20);
  PF.poly(p, [[2, 19.6], [1.4, 10], [2.6, 4], [5.6, 0.8], [8.8, 1.2], [11, 6], [11.4, 13], [10.8, 19.6]], R.stone.slice(0, 4), { bias: 0.48, sideShade: 0.55 });
  for (const [x, y, c] of [[1, 19, 1], [2, 18, 2], [3, 19, 1], [10, 19, 2], [11, 18, 1], [11, 17, 2]]) PF.px(p, x, y, R.moss[c]);   // moss at the root
  const g = f >= 3 ? CHARM_JADE[2] : CHARM_JADE[3], hi = f >= 2 ? CHARM_JADE[3] : CHARM_JADE[4], cut = CHARM_JADE[0];
  for (const [x0, y0, x1, y1] of [[6, 4, 6, 14], [6, 7, 4, 5], [6, 7, 8, 5], [6, 11, 4, 9], [6, 11, 8, 9]]) { PF.line(p, x0 + 1, y0 + 1, x1 + 1, y1 + 1, cut); }   // the cut's shadow
  for (const [x0, y0, x1, y1] of [[6, 4, 6, 14], [6, 7, 4, 5], [6, 7, 8, 5], [6, 11, 4, 9], [6, 11, 8, 9]]) PF.line(p, x0, y0, x1, y1, g);
  for (const [x, y] of [[5, 15], [7, 15], [6, 16], [5, 16.9], [7, 16.9]]) PF.px(p, x, y, g);   // the ring at the root
  PF.px(p, 6, 4, hi); PF.px(p, 6, 8, hi); PF.px(p, 6, 12, hi);
  const crack = R.stone[0];
  if (f >= 1) { PF.line(p, 9, 2, 8, 5, crack); PF.px(p, 9, 6, crack); }
  if (f >= 2) { PF.line(p, 2, 11, 4, 13, crack); PF.line(p, 10, 9, 9, 12, crack); }
  if (f >= 3) { PF.line(p, 4, 13, 3, 17, crack); PF.line(p, 9, 12, 7, 13, crack); for (const [x, y] of [[8, 1], [9, 1], [9, 2], [10, 3], [10, 4]]) p.px[y * p.w + x] = null; }   // a chip off its head
  return PF.outline(p);
}
// Самоцветная жила: a knuckle of dark rock pushed up out of the floor, crystals growing out of it: four thin ones round a
// big violet heart. Frames by crystals knocked out: 0 all five, 1–4 the outer ones going one by one (the heart last), 5 bare
const VEIN_ICE = ['#123a5e', '#2a78b0', '#5fc4f0', '#c4f2ff', '#ffffff'];
function mkVein(f) {
  const p = PF.create(26, 22);
  const spikes = [   // [points, ramp]: knocked out in this order, the heart last
    [[[1.6, 17], [2.4, 11.6], [5.2, 8.2], [6.2, 15]], VEIN_ICE],
    [[[19.4, 15], [20.6, 7.4], [23.6, 10.6], [23.4, 17]], CRYST],
    [[[5.4, 14], [6.4, 6.2], [8.4, 2.8], [10, 13]], CRYST],
    [[[15.4, 13], [16.6, 4.2], [18.8, 2.4], [19.6, 13]], VEIN_ICE],
    [[[9.2, 13], [11, 3], [13, 0.4], [15, 3.2], [16.6, 13]], CRYST],   // the heart
  ];
  spikes.forEach(([pts, ramp], i) => {
    if (i < f) return;
    PF.poly(p, pts, ramp.slice(0, 4), { bias: 0.3, sideShade: 0.6 });
  });
  PF.poly(p, [[0.6, 21.4], [1.4, 16.6], [4.4, 13.4], [9, 12.2], [14, 11.6], [19, 12.4], [23, 14.4], [25.2, 18], [25, 21.4]], CAVE.slice(1), { bias: 0.4, sideShade: 0.5 });   // the rock it grows from
  for (const [x, y] of [[6, 15], [13, 14], [20, 16], [9, 18], [17, 19]]) PF.px(p, x, y, CAVE[0]);   // pits in the rock
  for (const [x, y] of [[8, 14], [15, 13], [22, 16]]) PF.px(p, x, y, CAVE[4]);
  const shine = [[3, 12], [21, 10], [7, 6], [17, 5], [12, 3]];   // a glint on each crystal still there
  shine.forEach(([x, y], i) => { if (i >= f) { PF.px(p, x, y, '#ffffff'); PF.px(p, x, y + 1, i % 2 ? CRYST[3] : VEIN_ICE[3]); } });
  if (f >= 5) for (const [x, y] of [[12, 11], [13, 10], [11, 12], [16, 12], [7, 13]]) PF.px(p, x, y, CRYST[1]);   // stumps where they broke off
  return PF.outline(p, { color: '#08060c' });
}
// Старая штольня: an old shaft mouth seen from above and in front: a dark pit in a rim of broken rock, a ladder's top
// sticking out of it, two timber posts at its back with a crossbeam and a miner's lantern hanging from it, a few violet
// crystals on the rim. Frames 0–1: the lantern's flame flickers; 2: fallen in, a heap of stones and a broken beam
function mkShaft(f) {
  const p = PF.create(30, 24), W = R.wood;
  if (f === 2) {
    PF.ellipse(p, 15, 17, 13, 6, CAVE.slice(1), { bias: 0.35 });
    for (const [x, y, r] of [[7, 15, 3.2], [13, 13.5, 3.6], [20, 14.5, 3.4], [10, 18.5, 3], [18, 19, 3.2], [24, 17.6, 2.6]]) PF.ellipse(p, x, y, r, r * 0.8, R.stone.slice(0, 5), { bias: 0.45 });
    PF.capsule(p, 4, 9, 22, 13, 1.1, 1.1, W.slice(0, 4), { bias: 0.5 });   // the crossbeam fallen across
    PF.line(p, 22, 13, 25, 11, W[1]); PF.line(p, 21, 14, 24, 12, W[2]);   // splintered end
    for (const [x, y] of [[26, 15], [27, 16], [25, 16]]) PF.px(p, x, y, CRYST[2]);
    PF.px(p, 26, 14, CRYST[3]);
    return PF.outline(p, { color: '#08060c' });
  }
  PF.capsule(p, 5, 3, 5, 13, 1.2, 1.3, W.slice(0, 4), { bias: 0.45 });   // the posts
  PF.capsule(p, 25, 3, 25, 13, 1.2, 1.3, W.slice(0, 4), { bias: 0.45 });
  PF.box(p, 2, 1, 26, 3, W.slice(1, 5), { r: 1, bias: 0.5 });   // the crossbeam
  PF.line(p, 4, 2, 26, 2, W[4]);
  for (const x of [3, 9, 17, 23]) PF.px(p, x, 3, W[0]);   // its grain
  PF.ellipse(p, 15, 16, 13, 6.6, CAVE.slice(1, 5), { bias: 0.5 });   // the rock rim
  PF.ellipse(p, 15, 16.4, 10.4, 4.6, ['#05040a', '#0c0a14', '#14121c'], { bias: 0.1, rim: false });   // the pit
  PF.ellipse(p, 15, 17.4, 7, 2.6, ['#020205', '#05040a'], { flat: 0, rim: false });
  PF.line(p, 12, 8, 12, 15, W[2]); PF.line(p, 17, 8, 17, 15, W[2]);   // the ladder's top, going down into the dark
  PF.line(p, 13, 9, 13, 15, W[1]); PF.line(p, 18, 9, 18, 15, W[1]);
  for (const y of [9.5, 12]) PF.line(p, 13, y, 16, y, W[3]);
  PF.line(p, 13, 14.5, 16, 14.5, W[1]);
  for (const [x, y] of [[12, 7], [17, 7]]) PF.px(p, x, y, W[4]);
  PF.line(p, 3, 20, 9, 22, W[2]); PF.line(p, 3, 21, 9, 23, W[1]);   // a broken plank on the front lip
  PF.line(p, 21, 22, 26, 20, W[3]); PF.line(p, 21, 23, 26, 21, W[1]);
  PF.poly(p, [[25, 18], [26, 12.6], [27.6, 11.4], [28.2, 17.4]], CRYST.slice(0, 4), { bias: 0.35, sideShade: 0.6 });   // crystals on the rim
  PF.poly(p, [[22.6, 18.6], [23.4, 14.6], [25, 14], [25.4, 18.6]], CRYST.slice(0, 4), { bias: 0.35, sideShade: 0.6 });
  PF.px(p, 27, 13, '#ffffff'); PF.px(p, 24, 15, CRYST[4]);
  PF.line(p, 15, 4, 15, 6, R.steel[1]);   // the lantern on its chain
  PF.box(p, 13, 6, 4, 4, R.gold.slice(0, 3), { r: 1, bias: 0.4 });
  const fl = f ? ['#ffe48a', '#ffffff'] : ['#ffc54a', '#fff3b8'];
  PF.px(p, 14, 7, fl[0]); PF.px(p, 15, 7, fl[1]); PF.px(p, 14, 8, fl[0]); PF.px(p, 15, 8, fl[0]);
  return PF.outline(p, { color: '#08060c' });
}
// Элита в каменном вихре: a rough fist-sized stone torn up out of the ground, a clod of earth and a tuft of grass still on
// its underside; frames by blows taken (0 whole, 1 cracked, 2 split), each in two turns (even/odd), so it tumbles as it whirls
const GYRE_EARTH = ['#2a1a10', '#4a3020', '#6e4a30'];
function mkGyreStone(f) {
  const p = PF.create(11, 10), dmg = f >> 1, turn = f & 1;
  const pts = turn ? [[1, 6], [2, 2.4], [5, 0.8], [8.6, 1.6], [10, 5], [8.8, 8.6], [4.6, 9.2], [1.6, 8.2]] : [[0.8, 4.6], [3, 1.2], [6.8, 0.8], [9.6, 3], [9.8, 7], [7, 9.2], [3, 9], [1, 7.4]];
  PF.poly(p, pts, R.stone.slice(0, 5), { bias: 0.42, sideShade: 0.5 });
  for (const [x, y, c] of turn ? [[3, 8, 1], [4, 9, 0], [5, 9, 1], [6, 9, 2]] : [[2, 8, 1], [3, 9, 0], [4, 9, 1]]) PF.px(p, x, y, GYRE_EARTH[c]);   // a clod of earth
  PF.px(p, turn ? 5 : 3, 9, R.moss[2]); PF.px(p, turn ? 6 : 4, 8, R.moss[3]);   // and a blade of grass
  PF.px(p, turn ? 6 : 4, 2, R.stone[4]); PF.px(p, turn ? 7 : 5, 2, R.stone[4]);   // light on its top
  const crack = R.stone[0];
  if (dmg >= 1) { PF.line(p, turn ? 7 : 6, 1.4, turn ? 6 : 5, 4.6, crack); PF.px(p, turn ? 5 : 4, 5, crack); }
  if (dmg >= 2) { PF.line(p, turn ? 2 : 1.6, 5, turn ? 5 : 4.6, 6.4, crack); PF.line(p, turn ? 8.6 : 8.8, 4, turn ? 7 : 7.2, 7.6, crack); p.px[1 * p.w + (turn ? 8 : 9)] = null; p.px[2 * p.w + (turn ? 9 : 9)] = null; }
  return PF.outline(p);
}
// Рябиновый оберег: a sprig of rowan tied with a red thread loop: two leaves of little leaflets and a bunch of five glossy berries
function mkWard() {
  const p = PF.create(15, 15);
  PF.line(p, 7, 1, 7, 8, R.wood[2]); PF.px(p, 6, 1, R.wood[3]);   // the stem
  for (const [x, y, dx] of [[6, 4, -1], [8, 4, 1], [6, 6.5, -1], [8, 6.5, 1]]) {   // leaflets in pairs down the stem
    for (let k = 0; k < (y < 5 ? 3 : 2); k++) { PF.px(p, x + dx * k * 2, y - k * 0.7, R.leaf[3 - (k % 2)]); PF.px(p, x + dx * (k * 2 + 1), y - k * 0.7, R.leaf[1 + (k % 2)]); PF.px(p, x + dx * k * 2, y + 1 - k * 0.7, R.leaf[1]); }
  }
  for (const [x, y] of [[5.5, 9.5], [9, 9.5], [3.8, 12.3], [7.2, 12.5], [10.7, 12.3]]) PF.ellipse(p, x, y, 1.75, 1.75, R.red.slice(0, 4), { dither: 0, bias: 0.5 });
  for (const [x, y] of [[5, 9], [8.5, 9], [3.3, 11.8], [6.7, 12], [10.2, 11.8]]) PF.px(p, x, y, R.red[4]);
  PF.px(p, 6, 8, R.red[3]); PF.px(p, 7, 8, R.red[2]); PF.px(p, 8, 8, R.red[3]); PF.px(p, 9, 7, R.red[2]);   // a red thread tied round the stem
  return PF.outline(p);
}
// Морок: a round-bellied flask of lilac haze under a wax seal; the haze curls round inside, turning between the two frames
const MIRAGE_HAZE = ['#2a1842', '#53307c', '#8a5cc0', '#c79cf4', '#f1dcff'];
function mkMirage(f) {
  const p = PF.create(13, 16);
  PF.ellipse(p, 6.5, 10.6, 5.2, 4.7, MIRAGE_HAZE.slice(0, 4), { dither: 0, bias: 0.35 });   // the belly full of haze
  PF.box(p, 4.6, 3.6, 3.8, 3.2, R.glass, { r: 0.6, rim: false });   // the neck
  PF.box(p, 3.8, 0.8, 5.4, 3, ['#3c1226', '#6e2440', '#9c3c5c', '#cc6a86'], { r: 0.9 });   // the wax seal
  PF.px(p, 5, 1, '#e89ab0');
  const curl = f ? [[4, 11], [4, 10], [5, 9], [6, 8.6], [7.5, 9], [8, 10], [7.5, 11], [6.5, 11.6], [5.8, 11]]
                 : [[9, 10], [9, 11], [8, 12], [7, 12.4], [5.5, 12], [5, 11], [5.5, 10], [6.5, 9.4], [7.2, 10]];
  curl.forEach(([x, y], i) => PF.px(p, x, y, i < 4 ? MIRAGE_HAZE[4] : i < 6 ? MIRAGE_HAZE[3] : MIRAGE_HAZE[1]));
  PF.px(p, 2.6, 9, R.glass[3]); PF.px(p, 2.6, 10, R.glass[2]); PF.px(p, 3.4, 7.6, R.glass[3]);   // light on the glass
  PF.px(p, 10.4, 12, R.glass[1]);
  return PF.outline(p);
}
const WRATH_IRON = ['#1e0f0c', '#43201a', '#6e3626', '#a5603e'];   // Цепь возмездия: bronze blackened in fire
// Цепной кистень: the spiked iron ball, its eight spikes turned a sixteenth of a turn a frame so it spins as it flies;
// `wrath`: Цепь возмездия's ball, blackened bronze with a red ember of a rune glowing in it
function mkFlailBall(f, wrath) {
  const S = wrath ? 17 : 15, c = (S - 1) / 2, p = PF.create(S, S), body = wrath ? WRATH_IRON : R.steel.slice(0, 4), rr = wrath ? 4.4 : 3.9;
  for (let i = 0; i < 8; i++) {   // the spikes, darker on the shaded side
    const a = (i + f / 4) / 8 * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), lit = cs - sn > 0.3;
    PF.line(p, Math.round(c + cs * (rr + 0.3)), Math.round(c + sn * (rr + 0.3)), Math.round(c + cs * (rr + 2.4)), Math.round(c + sn * (rr + 2.4)), wrath ? (lit ? '#d8c0a0' : '#7a5a48') : (lit ? R.steel[3] : R.steel[1]));
  }
  PF.ellipse(p, c, c, rr, rr, body, { bias: 0.35, rim: false });
  if (wrath) {   // a rune glowing red through the bronze
    for (const [x, y, k] of [[0, -1, 3], [0, 0, 4], [0, 1, 3], [-1, 0, 2], [1, 0, 2]]) PF.px(p, c + x, c + y, R.red[k]);
  }
  PF.px(p, Math.round(c - 1.4), Math.round(c - 1.6), wrath ? '#ffd8b0' : '#ffffff');   // the glint
  return PF.outline(p);
}
// Ледяная печать: a frozen seal with a snowflake
function mkFreeze() {
  const p = PF.create(14, 14);
  PF.ellipse(p, 7, 7, 6.2, 6.2, R.ice);
  PF.ellipse(p, 7, 7, 4.4, 4.4, R.frost.slice(0, 3), { flat: 0.5, rim: false });
  for (const [dx, dy] of [[0, 1], [0.87, 0.5], [0.87, -0.5]]) PF.line(p, Math.round(7 - dx * 3.6), Math.round(7 - dy * 3.6), Math.round(7 + dx * 3.6), Math.round(7 + dy * 3.6), '#dff4ff');
  PF.px(p, 7, 7, '#ffffff'); PF.px(p, 4, 2, '#ffffff');
  return PF.outline(p);
}

// ---------- Закатная нива (field, C243) ----------
// Полёвка: a round little field vole, warm chestnut back and a buff belly, a blunt nose, small round ears half in its
// fur, a black bead of an eye and a short tail; 0–3 scurrying (the body bobs, the feet patter)
const VOLE = ['#24160e', '#4e3220', '#7a5434', '#a47a4e', '#c8a070'];
const VOLE_BELLY = ['#7a6a50', '#b8a684', '#e2d6b8'];
// Шальной ковёр: a rug 40 × 13 seen from above and a little to the front, crimson with a gold border, a teal medallion and a
// diamond on either side, fringed at both ends. 0–5 a wave runs along it as it flies, 6 lies flat on the sand
const RUG_RED = ['#4a0c1e', '#7c1730', '#b02a3c', '#d8504c'], RUG_GOLD = ['#6e4412', '#b47a26', '#e4b448', '#ffe694'], RUG_TEAL = ['#103a44', '#1d6a70', '#36a89e', '#9cf0d8'];
function mkCarpet(f) {
  const p = PF.create(50, 24), flat = f === 6, x0 = 5, n = 40, m = 13, y0 = 5;
  const wave = x => flat ? 0 : Math.sin(x / n * 7.2 - f / 6 * Math.PI * 2) * 2.3, off = x => Math.round(wave(x)) + (flat ? 2 : 0);
  for (let i = -4; i < n + 4; i++) {
    const o = off(Math.max(0, Math.min(n - 1, i)));
    if (i < 0 || i >= n) {   // the fringe, thread by thread, swaying
      const far = i < 0 ? -i : i - n + 1, sw = flat || far < 3 ? 0 : f % 3 - 1;
      for (let v = 1; v < m; v += 2) if (far < 4 || v % 4 === 1) PF.px(p, x0 + i, y0 + v + o + (far > 2 ? sw : 0), far > 2 ? '#c89a5a' : '#f8e8bc');
      continue;
    }
    const tilt = flat ? 0 : wave(i + 1) - wave(i - 1), lit = tilt > 0.35 ? -1 : tilt < -0.35 ? 1 : 0;   // the slopes turned to the light and from it
    for (let v = 0; v < m; v++) {
      const mx = (i - 19.5) / 8.5, my = (v - 6) / 4.2, q = Math.abs(mx) + Math.abs(my), dia = Math.min(Math.abs(i - 7.5), Math.abs(i - 31.5)) + Math.abs(v - 6) * 1.1;
      let R = RUG_RED, k = 2;
      if (i < 2 || i >= n - 2 || v < 1 || v >= m - 1) { R = RUG_GOLD; k = 2; }
      else if (i === 2 || i === n - 3 || v === 1 || v === m - 2) { R = RUG_RED; k = 0; }
      else if (i === 3 || i === n - 4) { R = v % 2 ? RUG_GOLD : RUG_RED; k = 1; }
      else if (q < 0.4) { R = RUG_GOLD; k = 3; }
      else if (q < 0.95) { R = RUG_TEAL; k = 2; }
      else if (q < 1.25) { R = RUG_GOLD; k = 2; }
      else if (dia < 1.6) { R = RUG_TEAL; k = 3; }
      else if (dia < 3.4) { R = RUG_GOLD; k = 1; }
      else if ((i + v * 3) % 7 === 0) k = 1;
      PF.px(p, x0 + i, y0 + v + o, R[Math.max(0, Math.min(3, k + lit))]);
    }
    PF.px(p, x0 + i, y0 + m + o, RUG_GOLD[0]);   // its edge, and its dark underside where it lifts
    if (!flat) PF.px(p, x0 + i, y0 + m + 1 + o, '#2a0814');
  }
  return PF.outline(p);
}
// Гуси (C307): a white goose and the grey gander, a fifth bigger, with a knob on his beak. goose/gander 0–3: waddling, the body
// rolling over the foot on the ground; gooseRush/ganderRush 0–1: at the run, the neck stretched low, the beak open, the wings half
// spread; gooseFlap/ganderFlap 0–1: in flight from the hero, neck up, wings beating, the feet off the ground; gooseRest/ganderRest
// 0–1: ruffled, shaking its tail
const GOOSE = ['#5e6a80', '#9aa6b8', '#d2dae2', '#f4f4ee', '#ffffff'], GANDER = ['#2c2a34', '#4e4c5a', '#7a7884', '#a8a6ae', '#d6d4d2'], GOOSE_BEAK = ['#8e3c0c', '#e06a18', '#ffa638'];
function mkGoose(pose, f, G) {
  const k = G ? 1.2 : 1, p = PF.create(Math.round(28 * k), Math.round(26 * k)), W = GOOSE, B = G ? GANDER : GOOSE, foot = GOOSE_BEAK;
  const L = (x0, y0, x1, y1, c) => PF.line(p, x0 * k, (y0 + 2) * k, x1 * k, (y1 + 2) * k, c), P = (pts, ramp, o) => PF.poly(p, pts.map(([x, y]) => [x * k, (y + 2) * k]), ramp, o);
  const E = (x, y, rx, ry, ramp, o) => PF.ellipse(p, x * k, (y + 2) * k, rx * k, ry * k, ramp, o), C = (x0, y0, x1, y1, r0, r1, ramp) => PF.capsule(p, x0 * k, (y0 + 2) * k, x1 * k, (y1 + 2) * k, r0 * k, r1 * k, ramp);
  const head = (x, y, open, down) => {   // the head, its beak (open: honking), a black bead of an eye
    E(x, y, 2.2, 1.9, W, { bias: 0.35 });
    const by = y + 0.6 + (down || 0);
    if (open) { L(x + 1.6, by - 0.6, x + 4.8, by - 1.6, foot[2]); L(x + 1.6, by, x + 4.2, by - 0.8, foot[1]); L(x + 1.6, by + 0.9, x + 4.2, by + 1.9, foot[1]); PF.px(p, (x + 2.4) * k, (by + 2.5) * k, '#c02a3a'); }
    else { L(x + 1.7, by - 0.4, x + 4.6, by + 0.3, foot[2]); L(x + 1.7, by + 0.5, x + 4, by + 0.9, foot[1]); }
    if (G) { PF.px(p, (x + 1.7) * k, (y + 1) * k, foot[2]); PF.px(p, (x + 2.3) * k, (y + 1) * k, foot[1]); }
    PF.px(p, (x + 0.6) * k, (y + 1.6) * k, '#14121c');
  };
  const leg = (x, y, gy, fw, near) => { L(x, y, x + fw * 0.4, gy, foot[near ? 1 : 0]); L(x + fw * 0.4, gy, x + fw * 0.4 + 2, gy, foot[near ? 2 : 1]); };
  if (pose === 'walk') {
    const b = f % 2 ? -0.6 : 0, s = [1.6, 0.2, -1.6, -0.2][f], n = f % 2 ? 0.5 : 0;
    leg(10, 17.4, 22 - (f === 3 ? 1.4 : 0), -s, false); leg(12.2, 17.4, 22 - (f === 1 ? 1.4 : 0), s, true);
    P([[6, 11.6 + b], [1.2, 9.4 + b], [2.6, 13.8 + b], [6, 16 + b]], B, { vShade: 0.4 });   // the tail, cocked
    C(14.8, 13 + b, 16.8, 8.4 + b, 2.2, 1.5, W); C(16.8, 8.4 + b, 16.6 + n, 3 + b, 1.5, 1.3, W);   // the neck
    E(10.8, 14.2 + b, 6.4, 4.2, W, { bias: 0.25 });
    P([[4.4, 13.4 + b], [9.6, 10.8 + b], [14.2, 12.6 + b], [12, 15.8 + b], [6, 16 + b]], B, { vShade: 0.35 });   // the folded wing
    L(5, 15.6 + b, 11.6, 15.4 + b, B[1]); L(6.4, 13.8 + b, 11.4, 13.4 + b, B[2]);
    head(17.8 + n, 2 + b, false);
  } else if (pose === 'rush') {
    const s = f ? 2.6 : -2.6, w = f ? -1.6 : 0;
    leg(9.4, 18, 22, -s, false); leg(11.6, 18, 22, s, true);
    P([[9, 13], [13.4, 13], [10, 3.4 + w], [5, 1.6 + w], [3.6, 5.6 + w]], B.slice(0, 4), { vShade: 0.3 });   // the far wing up
    P([[5, 13.4], [0.8, 12], [2, 16], [5.4, 17]], B, { vShade: 0.4 });
    E(10, 15.2, 6.2, 3.7, W, { bias: 0.25 });
    C(14.4, 14.4, 20, 13.8 + (f ? 0.5 : 0), 1.9, 1.3, W);   // the neck stretched out, close to the ground
    P([[7, 14.6], [13, 14], [8.6, 5 + w], [2.6, 5.4 + w], [1.4, 9 + w]], B, { vShade: -0.3 });   // the near wing, half open
    L(2.6, 5.4 + w, 1.4, 9 + w, B[0]); L(5.4, 5 + w, 4.6, 10.6 + w, B[1]); L(8, 5.4 + w, 7.8, 11.6 + w, B[1]);
    head(21.8, 13.2 + (f ? 0.5 : 0), true);
  } else if (pose === 'flap') {
    leg(8.2, 16.4, 20.4, -2.4, false); leg(10.4, 16.6, 20.8, -1.6, true);
    if (!f) P([[9, 11], [13, 11], [13.6, 1.4], [9, 0.8], [5.4, 3]], B.slice(0, 4), { vShade: 0.3 });
    P([[5.4, 11.4], [1, 11.4], [2, 14.8], [5.6, 15]], B, { vShade: 0.4 });
    C(14.4, 11.6, 17.6, 6.6, 2, 1.5, W); C(17.6, 6.6, 19.6, 3.6, 1.5, 1.3, W);
    E(10.2, 13.2, 6.2, 3.6, W, { bias: 0.25 });
    if (!f) { P([[6.4, 12], [12.4, 11.6], [9.8, 1.6], [4.6, 0.8], [1.4, 4]], B, { vShade: -0.3 }); L(4.6, 0.8, 1.4, 4, B[0]); L(7, 1.4, 6, 8, B[1]); }
    else { P([[6.6, 12.4], [12.6, 12], [11, 20], [6.6, 22], [3.4, 18.4]], B, { vShade: 0.4 }); L(6.6, 22, 3.4, 18.4, B[0]); L(8.6, 21, 7.6, 15, B[1]); }
    head(20.6, 2.8, true);
  } else {
    const t = f ? 0.8 : -0.8;
    leg(9.8, 18, 22, -0.6, false); leg(12.4, 18, 22, 0.6, true);
    P([[6, 12], [1.4, 9 + t], [2.2, 13.6 + t], [6, 16]], B, { vShade: 0.4 });
    E(10.8, 14.4, 6.8, 4.6, W, { bias: 0.25 });
    for (const [x, y] of [[6, 9.8], [9, 9.2], [12, 9.4], [15.6, 11.4]]) L(x, y + 1, x - 0.8 * t, y - 0.6, W[3]);   // feathers on end
    P([[4, 13.6], [9.6, 10.8], [14.4, 12.6], [12.4, 16.6], [6.4, 17.4 + t]], B, { vShade: 0.35 });
    L(5, 15.8, 11.6, 15.8, B[1]);
    C(14.8, 13, 17.4, 10.6, 2.1, 1.5, W); C(17.4, 10.6, 18, 7.6, 1.5, 1.3, W);
    head(19, 6.8 + (f ? 0.4 : 0), false, 0.3);
  }
  return PF.outline(p, { ink: '#141824' });
}
// Ванька-встанька: a turned wooden roly-poly, a straw-haired lad in a red shirt with white dots, belted in gold, blue below
// with gilt flowers. Two balls one on the other seen from half above, so that he can lean any way at all: frame 0 upright, then
// for each of eight ways (0 right, 2 towards us, 4 left, 6 away) four leans, 19° to 76° (the round bottom rolls along a little).
// He stands on (36, 41) of the 72 × 50 frame
const VANKA_LEAN = [19, 38, 58, 76];
const VANKA_RED = ['#5a1020', '#a82430', '#e0463c', '#ff8a66'], VANKA_BLUE = ['#16224e', '#2a4690', '#4676cc', '#86b8f0'], VANKA_GOLD = ['#7a4a10', '#c88a22', '#f4c84a', '#fff2a0'];
const VANKA_SKIN = ['#a05c3a', '#e09a68', '#fac898', '#ffe8c8'], VANKA_HAIR = ['#7a4a14', '#c88c2c', '#f0c050', '#fff0a0'], VANKA_DOT = ['#b08a8a', '#e4d4cc', '#fff6ea', '#ffffff'];
function mkVanka(f) { return vankaDoll(PF.create(72, 50), 36, 29, 12, 9.4, 15.6, f ? Math.floor((f - 1) / 4) * Math.PI / 4 : 0, f ? VANKA_LEAN[(f - 1) % 4] * Math.PI / 180 : 0); }
function vankaDoll(p, CX, CY, R0, R1, UP, way, th) {   // the middle of the lower ball, the two radii, how far the upper ball sits above it, which way he leans and how far
  const W = p.w, H = p.h, EL = 21 * Math.PI / 180, ce = Math.cos(EL), se = Math.sin(EL), ct = Math.cos(th), st = Math.sin(th), dx = Math.cos(way), dy = Math.sin(way);
  const rl = R0 * th * 0.35, L = [-0.505, -0.661, 0.555];   // (y towards us, z up)
  const local = (x, y, z) => { const a = (x * dx + y * dy) * ct - z * st, u = (x * dx + y * dy) * st + z * ct, q = -x * dy + y * dx; return [a * dx - q * dy, a * dy + q * dx, u]; };   // from the world back to the doll's own axes
  const balls = [[dx * rl, dy * rl, 0, R0, 0], [dx * (rl + UP * st), dy * (rl + UP * st), UP * ct, R1, 1]].map(([x, y, z, r, head]) => ({ x: CX + x, y: CY - (z * ce - y * se), d: y * ce + z * se, r, head }));
  const spot = (x, z, a, b, r) => (x - a) * (x - a) + (z - b) * (z - b) < r * r;
  const face = (x, y, z) => {   // the painted head
    const side = Math.abs(x);
    if (y < 0.05 ? z > -0.5 : z > (side > 0.78 ? -0.1 : side > 0.6 ? 0.36 : 0.5)) return VANKA_HAIR;
    if (y > 0) {
      if (side > 0.2 && side < 0.42 && z > 0.08 && z < 0.34) return ['#1c1220'];
      if (spot(side, z, 0.58, -0.12, 0.17)) return ['#c85a48', '#f08868', '#ff9c7c'];
      if (side < 0.3 && Math.abs(z + 0.36 - side * side * 1.6) < 0.09) return ['#a8283a'];
    }
    return VANKA_SKIN;
  };
  const coat = (x, y, z) => {
    const side = Math.abs(x), lon = Math.atan2(x, y);
    if (z > -0.02) {
      if (y > 0 && side < 0.1) return VANKA_GOLD;
      if (y > 0.2 && spot(side, z, 0.52, 0.12, 0.17)) return VANKA_SKIN;   // his hands on his belly
      const row = Math.floor(z * 2.7), u = (lon / Math.PI * 4 + row * 0.5 + 100) % 1, w = (z * 2.7) % 1;
      return Math.abs(u - 0.5) < 0.17 && Math.abs(w - 0.5) < 0.2 ? VANKA_DOT : VANKA_RED;
    }
    if (z > -0.2) return VANKA_GOLD;
    const u = (lon / Math.PI * 4 + 100.5) % 1 - 0.5, w = (z + 0.52) * 2.2, d = Math.hypot(u * 1.1, w);
    return d < 0.12 ? VANKA_RED : d < 0.34 ? VANKA_GOLD : VANKA_BLUE;
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let best = null;
    for (const b of balls) {
      const a = (i + 0.5 - b.x) / b.r, u = -(j + 0.5 - b.y) / b.r, q = 1 - a * a - u * u;
      if (q <= 0) continue;
      const c = Math.sqrt(q), d = b.d + b.r * c;
      if (!best || d > best.d) best = { d, a, u, c, b };
    }
    if (!best) continue;
    const { a, u, c, b } = best, n = local(a, c * ce - u * se, c * se + u * ce), ramp = b.head ? face(...n) : coat(...n);
    let t = (a * L[0] - u * L[1] + c * L[2]) * 0.62 + 0.4;
    const o = balls[1 - b.head], gap = Math.hypot((i + 0.5 - o.x) / o.r, (j + 0.5 - o.y) / o.r);
    if (gap < 1.16 && gap > 1 && o.d > b.d) t -= 0.3;   // the shade of one ball on the other
    PF.px(p, i, j, ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(t * ramp.length)))]);
  }
  return PF.outline(p, { ink: '#1a0e1c', amount: 0.78 });
}
// Элита-матрёшка: three nesting dolls turned from wood and lacquered, 0 the biggest. A round head in a kerchief flows into a
// wide body; the outline is a surface of revolution, so the paint is looked up by how far round the doll a point lies. The
// deeper the doll, the darker its colours and the worse its temper: the first smiles with her eyes shut, the second leers,
// the third bares her teeth. MATRY_SEAM is the row the shell parts at
const MATRY_SIZE = [[38, 56], [32, 46], [26, 37]], MATRY_SEAM = [27, 22, 18];
const MATRY_SKIN = ['#b06a48', '#dc9a6c', '#f8cc9c', '#ffe6c4', '#fff6e0'];
const MATRY_COL = [
  { shawl: ['#8a4a0c', '#c8800e', '#f0b020', '#ffd95a', '#fff2b0'], dot: '#c8242e', dress: ['#5a0c1c', '#96141f', '#ce2430', '#f0504a', '#ff9a86'], bloom: ['#ffe9a8', '#ff8aa0', '#b81838'], leaf: '#2f8a4a', hair: '#7a3a14' },
  { shawl: ['#0c4634', '#14704a', '#24a062', '#6cd48a', '#c8f8c4'], dot: '#ffd84a', dress: ['#141c56', '#223290', '#3658c8', '#6a92f0', '#b0d0ff'], bloom: ['#c8501a', '#ffd84a', '#fff4b8'], leaf: '#4cc070', hair: '#3a2018' },
  { shawl: ['#2a0e44', '#4c1a72', '#7c34a8', '#b06ad8', '#e4b8ff'], dot: '#ff8a3a', dress: ['#14101e', '#2a2038', '#443454', '#6a5478', '#a08cb0'], bloom: ['#ffc83a', '#ff5a2a', '#8a1420'], leaf: '#9ab83a', hair: '#1a1018' },
];
function matryHalf(v) {   // half the doll's width (in heights) at `v` of her height from the top
  const q = (c, r, w) => { const d = (v - c) / r; return d > -1 && d < 1 ? w * Math.sqrt(1 - d * d) : 0; }, a = q(0.235, 0.232, 0.222), b = q(0.72, 0.36, 0.322);
  return v > 0.985 ? 0 : v < 0.235 ? a : Math.pow(Math.pow(a, 5) + Math.pow(b, 5), 0.2);
}
function mkMatry(f) {
  const [W, H] = MATRY_SIZE[f], p = PF.create(W, H), C = MATRY_COL[f], cx = W / 2, S = MATRY_SEAM[f];
  const ramp = (r, t) => r[Math.max(0, Math.min(r.length - 1, Math.floor(t * r.length)))];
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    const v = (j + 0.5) / H, w = matryHalf(v) * H, x = i + 0.5 - cx;
    if (!(w > 0) || Math.abs(x) > w) continue;
    const n = x / w, lon = Math.asin(n), dv = (matryHalf(Math.min(0.98, v + 0.02)) - matryHalf(Math.max(0, v - 0.02))) / 0.04;   // round the doll, and how far she leans out here
    const tilt = Math.max(-0.5, Math.min(0.5, dv * 0.35));
    let t = 0.56 - n * 0.36 - Math.abs(n) * n * n * 0.2 - tilt * 0.55 - (n > 0.75 ? 0.12 : 0);
    const X = x / H, Y = v - 0.255, face = (X / 0.142) * (X / 0.142) + (Y / 0.142) * (Y / 0.142);
    let r = C.shawl;
    if (v < 0.47) {
      if (face < 1) {   // the face, two wings of hair over the brow
        r = MATRY_SKIN; t = 0.78 - n * 0.22 - face * 0.12;
        if (Y < (f === 2 ? -0.078 : -0.052) - 0.05 * Math.cos(X * 24) + Math.abs(X) * 0.35) { r = [C.hair]; }
      } else if (face < 1.32) r = [C.shawl[1]];
      else {   // dots on the kerchief
        const a = (lon / 0.62 + (Math.floor(v * 11) % 2) * 0.5 + 20) % 1, b = (v * 11) % 1;
        if (Math.abs(a - 0.5) < 0.2 && Math.abs(b - 0.5) < 0.24) r = [C.dot];
      }
    } else {
      r = C.dress;
      const kx = X, ky = v - 0.5;   // the ends of the kerchief, tied under the chin
      if (ky < 0.09 && Math.abs(kx) < 0.03 + ky * 1.1 && Math.abs(kx) > ky * 0.35 - 0.008) r = C.shawl;
      const flower = (fx, fy, q) => {   // a rose: a heart, petals round it
        const a = lon - fx, b = (v - fy) * 3.1, d = Math.hypot(a, b), g = Math.atan2(b, a);
        return d < q * 0.32 ? 0 : d < q * (0.82 + 0.18 * Math.cos(g * 5)) ? (d < q * 0.62 ? 1 : 2) : -1;
      };
      for (const [fx, fy, q] of [[0, 0.735, 0.44], [-0.98, 0.66, 0.26], [0.98, 0.66, 0.26], [-0.8, 0.88, 0.2], [0.8, 0.88, 0.2]]) { const z = flower(fx, fy, q); if (z >= 0) { r = [C.bloom[z]]; break; } if (Math.abs(Math.hypot((lon - fx) * 0.8, (v - fy) * 3.1) - q * 1.12) < 0.07 && Math.abs(Math.sin(Math.atan2((v - fy) * 3.1, lon - fx) * 2 + 0.6)) > 0.72) { r = [C.leaf]; break; } }
      if (v > 0.945) r = [C.shawl[t > 0.5 ? 2 : 1]];
    }
    PF.px(p, i, j, ramp(r, t));
    if (n > -0.62 && n < -0.44 && ((v > 0.1 && v < 0.2 && face > 1.3) || (v > 0.56 && v < 0.78))) PF.px(p, i, j, r === C.dress ? C.dress[4] : r === C.shawl ? C.shawl[4] : '#ffffff');   // the lacquer shines
  }
  const mid = Math.floor(cx), ey = Math.round(H * 0.262), px = (x, y, c) => { PF.px(p, mid - 1 - x, y, c); PF.px(p, mid + x, y, c); }, ink = '#2a1218';   // the face (the doll is even, so two pixels make her middle)
  if (f === 0) {   // asleep, or so it seems: lashes, rosy cheeks, a sweet mouth
    px(2, ey, ink); px(3, ey + 1, ink); px(4, ey + 1, ink); px(5, ey, ink); px(3, ey + 2, ink); px(5, ey + 1, ink); px(3, ey - 3, C.hair); px(4, ey - 3, C.hair); px(5, ey - 2, C.hair);
    for (const [x, y] of [[4, 3], [5, 3], [4, 4], [5, 4], [6, 3]]) px(x, ey + y, '#f47a70');
    px(0, ey + 5, '#c8242e'); px(1, ey + 5, '#c8242e'); px(2, ey + 4, '#c8242e'); px(0, ey + 6, '#ff6a64'); px(0, ey + 2, '#dc9a6c');
  } else if (f === 1) {   // she leers sideways
    for (const x of [mid - 5, mid + 2]) { for (let i = 0; i < 4; i++) { PF.px(p, x + i, ey - 1, ink); PF.px(p, x + i, ey, '#ffffff'); PF.px(p, x + i, ey + 1, i > 0 && i < 3 ? '#ffffff' : null || MATRY_SKIN[3]); } PF.px(p, x + 2, ey, ink); PF.px(p, x + 3, ey, ink); PF.px(p, x + 2, ey + 1, ink); }
    px(4, ey + 3, '#f0706a'); px(5, ey + 3, '#f0706a'); PF.px(p, mid - 2, ey + 4, '#a81828'); PF.px(p, mid - 1, ey + 4, '#a81828'); PF.px(p, mid, ey + 4, '#a81828'); PF.px(p, mid + 1, ey + 3, '#a81828'); PF.px(p, mid + 2, ey + 2, '#a81828');
  } else {   // she bares her teeth
    px(1, ey - 1, ink); px(2, ey - 2, ink); px(3, ey - 3, ink); px(1, ey, '#ffe03a'); px(2, ey, '#ff5a1a'); px(2, ey - 1, '#ffe03a'); px(3, ey - 1, ink); px(3, ey, ink);
    for (let x = 0; x < 3; x++) { px(x, ey + 2, ink); px(x, ey + 3, x % 2 ? '#ffffff' : '#e8d8c0'); px(x, ey + 4, ink); } px(3, ey + 2, ink);
  }
  for (let i = 0; i < W; i++) if (PF.get(p, i, S)) { PF.px(p, i, S - 1, C.shawl[1]); PF.px(p, i, S, '#1c0c14'); }   // where the halves meet
  return PF.outline(p, { ink: '#1a0a14', amount: 0.8 });
}
// Элита с лаптой: the bat itself, a flat painted board on a bound grip, at sixteen angles (frame f points f sixteenths of a turn from
// the right, clockwise); it is held in the middle of its picture. lapball: a felt ball sewn of red and yellow halves, spinning
function mkLapBat(f) {
  const S = 45, C = 22, p = PF.create(S, S), a = f / 16 * Math.PI * 2, c = Math.cos(a), n = Math.sin(a);
  const WOOD = ['#8a5420', '#b87a34', '#e0a850', '#ffd88a'], RED = ['#8a1420', '#c02430', '#e84a48', '#ff8a78'], TEAL = ['#0c5a60', '#14868a', '#36b8b0', '#8af0dc'];
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = i + 0.5 - C - 0.5, y = j + 0.5 - C - 0.5, u = x * c + y * n, v = -x * n + y * c;
    const half = u < -4 || u > 20.4 ? 0 : u < 6 ? 1.5 : u < 8 ? 1.5 + (u - 6) * 1.1 : u > 18 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - 18) / 2.6, 2))) * 3.7 : 3.7;
    if (Math.abs(v) > half) continue;
    const lit = n * 0 - v * (c >= 0 ? 1 : -1) / Math.max(1, half), k = lit > 0.45 ? 3 : lit > -0.1 ? 2 : lit > -0.6 ? 1 : 0;
    const band = u < 3 ? (Math.floor(u + 40) % 3 === 0 ? TEAL : RED) : (u > 9 && u < 10.6) || (u > 15.6 && u < 17) ? RED : u > 11.6 && u < 14.6 && Math.hypot(u - 13.1, v) < 1.9 ? TEAL : WOOD;
    PF.px(p, i, j, band[k]);
  }
  return PF.outline(p, { ink: '#1c0c08', amount: 0.85 });
}
function mkLapBall(f) {
  const S = 13, C = 6, p = PF.create(S, S), a = f / 8 * Math.PI * 2;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = i - C, y = j - C, r = Math.hypot(x, y); if (r > 4.6) continue;
    const v = -x * Math.sin(a) + y * Math.cos(a), k = (x + y) / 9, seam = Math.abs(v - Math.sin((x * Math.cos(a) + y * Math.sin(a)) * 0.6)) < 0.7;
    const col = seam ? '#fff6dc' : v > 0 ? (k < -0.35 ? '#ff8a6a' : k < 0.35 ? '#e8362e' : '#a81a24') : (k < -0.35 ? '#fff4a0' : k < 0.35 ? '#ffd02e' : '#d88a14');
    PF.px(p, i, j, col);
  }
  PF.px(p, C - 2, C - 2, '#ffffff');
  return PF.outline(p, { ink: '#2a0a10', amount: 0.9 });
}
// Испытание «Горе верёвочкой»: Горе, a grey-blue misery in sackcloth girt with bast, bald, long-nosed, in tears. 0–3 hauling itself along the rope hand over
// hand; 4, 5 flat on its back, seeing stars; 6, 7 whirled, all four limbs out; 8–11 on his neck, sobbing, its hands over his ears
function mkGrief(f) {
  const W = 22, H = 20, p = PF.create(W, H), SKIN = ['#3e5070', '#64809e', '#93afc8', '#c4d8e4'], SACK = ['#3c2c28', '#64503e', '#8c765a', '#b09a78'], BAST = '#e8c86a', TEAR = '#7ad8ff';
  const face = (x, y, d, wail) => {   // the head: a dome, a droopy nose, brows up in the middle, a mouth turned down
    PF.ellipse(p, x, y, 5, 4.6, SKIN, { rim: false, bias: 0.45 });
    PF.px(p, x - 2, y - 5, '#dfe6ea'); PF.px(p, x, y - 6, '#dfe6ea'); PF.px(p, x + 1, y - 5, '#dfe6ea');   // three hairs
    for (const [u, v, c] of [[-1, -1, '#ffffff'], [0, -1, '#ffffff'], [-1, 0, '#ffffff'], [0, 0, '#141a30'], [3, -1, '#ffffff'], [3, 0, '#141a30'], [-2, -2, '#22304c'], [-1, -3, '#22304c'], [0, -3, '#22304c'], [3, -3, '#22304c'], [4, -2, '#22304c'],
      [1, 0, '#e89aa4'], [2, 0, '#e89aa4'], [1, 1, '#d8707e'], [2, 1, '#f0b4b8'], [3, 1, '#d8707e'], [2, 2, '#b04e60']]) PF.px(p, x + d * u, y + v, c);   // red-rimmed: it has wept long
    if (wail) for (const [u, v] of [[0, 3], [1, 3], [0, 4], [1, 4]]) PF.px(p, x + u, y + v, v > 3 ? '#7a3050' : '#2a1430'); else for (const [u, v] of [[0, 3], [1, 3], [-1, 4], [2, 4]]) PF.px(p, x + u, y + v, '#2a1430');
    PF.px(p, x - d, y + 1, TEAR); PF.px(p, x - d, y + 2, TEAR); PF.px(p, x - d * 2, y + 3, '#c8f4ff');
  };
  if (f < 4) {   // facing right, leaning back on its heels
    const g = [0, 2, 3, 1][f];
    PF.ellipse(p, 7, 14, 4.6, 4, SACK, { rim: false, bias: 0.4 }); for (let x = 3; x <= 11; x++) PF.px(p, x, 14, x % 3 ? BAST : '#b08c3c');
    PF.line(p, 4, 18, 6, 18, BAST); PF.line(p, 10, 18, 13, 18, BAST);
    face(8, 7, 1, false);
    PF.line(p, 10, 12, 14 + g, 13, SKIN[2]); PF.line(p, 9, 13, 18 - g, 15, SKIN[1]); PF.px(p, 15 + g, 13, SKIN[3]); PF.px(p, 19 - g, 15, SKIN[3]);
  } else if (f < 6) {   // flat out
    PF.ellipse(p, 7, 15, 5.4, 3, SACK, { rim: false, bias: 0.4 }); for (let y = 12; y <= 17; y++) PF.px(p, 7, y, y % 2 ? BAST : '#b08c3c');
    PF.line(p, 1, 14 - (f - 4), 2, 16, BAST); PF.line(p, 1, 17, 3, 18, BAST);
    PF.ellipse(p, 15, 13, 4.6, 4.4, SKIN, { rim: false, bias: 0.45 });
    for (const x of [13, 17]) { PF.px(p, x - 1, 11, '#1a2238'); PF.px(p, x + 1, 11, '#1a2238'); PF.px(p, x, 12, '#1a2238'); PF.px(p, x - 1, 13, '#1a2238'); PF.px(p, x + 1, 13, '#1a2238'); }
    PF.px(p, 15, 13, '#c4d8e4'); PF.px(p, 15, 14, '#a8c0d4'); PF.line(p, 14, 16, 16, 16, '#2a1430'); PF.px(p, 15, 15, '#2a1430');
    PF.line(p, 8, 17, 12, 18, SKIN[2]);
  } else if (f < 8) {   // whirled: belly to the rope, arms and legs flung out
    const g = f - 6;
    PF.line(p, 5, 9, 1, 4 + g, SKIN[2]); PF.line(p, 6, 13, 1, 17 - g, SKIN[1]); PF.line(p, 12, 9, 14, 3 + g, SKIN[2]); PF.line(p, 12, 13, 15, 18 - g, SKIN[1]);
    PF.ellipse(p, 8, 11, 5, 3.6, SACK, { rim: false, bias: 0.4 }); for (let y = 8; y <= 14; y++) PF.px(p, 8, y, y % 2 ? BAST : '#b08c3c');
    face(15, 10, 1, true);
  } else {   // on his neck: legs down his chest, its hands clasped, sobbing up and down
    const g = [0, 1, 1, 0][f - 8];
    PF.line(p, 7, 16, 6, 19, SKIN[1]); PF.line(p, 14, 16, 15, 19, SKIN[1]); PF.px(p, 5, 19, BAST); PF.px(p, 6, 19, BAST); PF.px(p, 15, 19, BAST); PF.px(p, 16, 19, BAST);
    PF.ellipse(p, 10.5, 14, 4.8, 3.4, SACK, { rim: false, bias: 0.4 }); for (let x = 6; x <= 15; x++) PF.px(p, x, 15, x % 3 ? BAST : '#b08c3c');
    face(10, 6 + g, 1, f % 2 === 1);
    PF.line(p, 6, 12, 5, 16, SKIN[2]); PF.line(p, 15, 12, 16, 16, SKIN[2]); PF.px(p, 5, 17, SKIN[3]); PF.px(p, 16, 17, SKIN[3]);
  }
  return PF.outline(p, { ink: '#141a2c', amount: 0.9 });
}
// Испытание «Душа нараспашку»: aptheart 0 and 1, the two halves of a heart torn down the middle, 2 the whole one; aptspark, the three
// sparks of a soul, coral, gold and blue (four pictures each): a little tongue of flame round a white star
function mkAptHeart(f) {
  const W = 19, H = 17, p = PF.create(W, H), COL = ['#8a1c4c', '#d63a6a', '#ff7a8c', '#ffc4b8'], tear = y => 9 + [0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 0, 0, 0, 0, 0, 0][y];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x - 9) / 6.6, v = (8.6 - y) / 6.6, q = Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v;
    if (q > 0 || (f === 0 && x >= tear(y)) || (f === 1 && x < tear(y))) continue;
    const k = u * 0.5 - v * 0.8 + (q > -0.12 ? 0.35 : 0);
    PF.px(p, x, y, COL[k < -0.55 ? 3 : k < 0 ? 2 : k < 0.55 ? 1 : 0]);
  }
  if (f !== 1) { PF.px(p, 6, 5, '#ffffff'); PF.px(p, 5, 6, '#ffffff'); }
  return PF.outline(p, { ink: '#2a0818', amount: 0.9 });
}
function mkAptSpark(f) {
  const W = 13, H = 17, p = PF.create(W, H), C = [['#a02838', '#f0604a', '#ffa07a', '#ffe0c8'], ['#a86a10', '#f0b020', '#ffdc5a', '#fff8d0'], ['#1a5aa8', '#2ea4e8', '#7ae0ff', '#e0fbff']][Math.floor(f / 4)], a = f % 4 * Math.PI / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const up = (11 - y) / 9.5, sway = Math.sin(a + up * 2.6) * 1.5 * Math.max(0, up), half = up < 0 ? Math.sqrt(Math.max(0, 1 - Math.pow((y - 11) / 4, 2))) * 4.4 : 4.4 * Math.pow(Math.max(0, 1 - up), 0.8), d = Math.abs(x - 6 - sway);
    if (d > half || half < 0.45) continue;
    PF.px(p, x, y, C[d < half * 0.34 ? 3 : d < half * 0.62 ? 2 : d < half * 0.85 ? 1 : 0]);
  }
  for (const [x, y] of [[6, 11], [5, 11], [7, 11], [6, 10], [6, 12]]) PF.px(p, x, y, '#ffffff');
  return PF.outline(p, { ink: C[0], amount: 0.7 });
}
// Элита-привратница: a painted door in an arched frame with a sun carved over it, frames 0–3 from shut to wide open, blue where
// the crowd goes in (0–3), red where it comes out (4–7). doorvoid is what stands in the doorway: a night sky, or an evening one
const DOOR_W = 30, DOOR_H = 46;
const DOOR_COL = [
  { frame: ['#0e2448', '#1c4684', '#3672c4', '#6aa6ee', '#b4d8ff'], leaf: ['#0c3a4a', '#146478', '#2494a4', '#5cc8cc', '#b4f0ea'], sun: ['#c88a14', '#ffd23c', '#fff4b0'], bloom: ['#f0f8ff', '#ff8ab0'], sky: ['#0a0a2a', '#14184a', '#28307c', '#4a4cb0'], star: '#e4f0ff' },
  { frame: ['#4a0c14', '#8a1a20', '#c8342c', '#f0705a', '#ffb89a'], leaf: ['#5a240c', '#94400e', '#d06a1a', '#f0a03c', '#ffdc8a'], sun: ['#a81c2a', '#ff5a4a', '#ffd0b0'], bloom: ['#fff4d0', '#c8242e'], sky: ['#3a0c1c', '#7a1c20', '#c8501c', '#ffa83a'], star: '#fff2b0' },
];
const doorArch = (x, y, w, top, r) => y >= top + r ? Math.abs(x) <= w : y >= top && Math.abs(x) <= w * Math.sqrt(1 - Math.pow((top + r - y) / r, 2));   // inside an arch `w` half wide
const doorway = (i, j) => j < 42 && doorArch(i + 0.5 - DOOR_W / 2, j + 0.5, 9, 13, 7);
function mkDoorVoid(f) {
  const p = PF.create(DOOR_W, DOOR_H), C = DOOR_COL[f >> 2], t = f % 4;
  for (let j = 12; j < 42; j++) for (let i = 5; i < 25; i++) {
    if (!doorway(i, j)) continue;
    const x = i - 14.5, y = j - 28, g = Math.atan2(y, x) + Math.hypot(x, y) * 0.34 - t * Math.PI / 6, v = f < 4 ? 0.36 + 0.3 * Math.sin(g * 3) : (j - 12) / 30 + 0.16 * Math.sin(g * 3);   // a slow swirl; the evening one brighter at the sill
    PF.px(p, i, j, C.sky[Math.max(0, Math.min(3, Math.floor(v * 4)))]);
  }
  for (const [i, j, q] of [[9, 20, 0], [19, 18, 1], [14, 25, 2], [21, 29, 3], [8, 31, 1], [16, 35, 0], [12, 16, 3], [18, 38, 2]]) {
    PF.px(p, i, j, C.star);
    if (q === t) { PF.px(p, i - 1, j, C.star); PF.px(p, i + 1, j, C.star); PF.px(p, i, j - 1, C.star); PF.px(p, i, j + 1, C.star); }
  }
  return p;
}
function mkDoor(f) {
  const p = PF.create(DOOR_W, DOOR_H), C = DOOR_COL[f >> 2], o = f % 4, cx = DOOR_W / 2;
  for (let j = 1; j < 43; j++) for (let i = 1; i < DOOR_W - 1; i++) {   // the frame
    const x = i + 0.5 - cx, y = j + 0.5, peak = Math.abs(x) < (y - 1) * 0.95 && y < 12;
    if (!(doorArch(x, y, 12.6, 6, 9) || peak) || doorway(i, j)) continue;
    const edge = !doorArch(x, y, 11.4, 7.2, 8.5) && !peak, inn = doorArch(x, y, 10.2, 11.8, 7.4);
    PF.px(p, i, j, C.frame[inn ? 0 : edge ? (x < 0 || y < 9 ? 4 : 1) : x < 0 ? 3 : 2]);
  }
  for (let j = 18; j < 42; j += 5) for (const i of [3, 25]) { PF.px(p, i, j, C.bloom[0]); PF.px(p, i + 1, j, C.bloom[0]); PF.px(p, i, j + 1, C.bloom[1]); PF.px(p, i + 1, j + 1, C.bloom[1]); }   // dabs of paint up the jambs
  for (let a = 0; a < 7; a++) { const g = Math.PI * (1 + a / 6); PF.px(p, Math.round(14.5 + Math.cos(g) * 5.4), Math.round(10 + Math.sin(g) * 5.4), C.sun[1]); }   // the sun over the lintel
  PF.ellipse(p, 15, 9.6, 3.2, 3.2, [C.sun[0], C.sun[1], C.sun[1], C.sun[2]], { bias: 0.5 });
  for (let i = 1; i < 29; i++) { PF.px(p, i, 42, '#c8b69a'); PF.px(p, i, 43, '#8e7c68'); }   // the sill
  const leaf = (u, j) => {   // the leaf's paint: planks, a flower, a sprig under it
    const x = u * 18, y = j - 13, d = Math.hypot(x - 9, y - 12), g = Math.atan2(y - 12, x - 9);
    if (d < 1.7) return C.sun[1];
    if (d < 4 + 1.6 * Math.cos(g * 6)) return d < 3 ? C.bloom[1] : C.bloom[0];
    if (y > 18 && y < 27 && (Math.abs(x - 9) < 0.7 || (y < 22 && Math.abs(Math.abs(x - 9) - 2) < 0.7) || (y === 24 && Math.abs(x - 9) < 3))) return C.sun[1];
    if ((y === 4 || y === 26) && x < 5) return '#2a2230';   // hinges
    if (x > 14.5 && x < 17.5 && y > 13 && y < 18 && !(x > 15.4 && x < 16.6 && y === 15)) return '#ffe28a';   // the ring
    const s = x % 6;
    return C.leaf[s < 1 ? 1 : s < 2.2 ? 3 : 2];
  };
  const w = [18, 12, 6, -6][o], skew = [0, 1, 2, 3][o];
  for (let q = 0; q < Math.abs(w); q++) {
    const u = (q + 0.5) / Math.abs(w), i = w > 0 ? 6 + q : 6 - q, lo = Math.round(u * skew);
    for (let j = 12 - lo; j < 42 + lo; j++) {
      const v = 13 + (j - 12 + lo) / (30 + 2 * lo) * 29, m = w > 0 && o < 1 ? i : 6 + Math.floor(u * 18);
      if (!doorway(Math.min(23, m), Math.round(v - 0.5))) continue;
      PF.px(p, i, j, o && q === Math.abs(w) - 1 ? C.leaf[4] : leaf(u, Math.floor(v)));
    }
  }
  return PF.outline(p, { ink: '#140a18', amount: 0.85 });
}
// Испытание «Чёт и нечет». oddtile: a tile of the board, 85 × 68, as if inlaid in the ground: a sun with a sleepy face or a moon with
// a nose and three stars inside a double border with scrolled corners (0–1 at rest, 2–3 glowing hot); 4–5 the glow that fills a lit
// tile, brighter toward the rim; 6–7 the soot a fire leaves. oddfire: a tongue of fire, golden (0–5) or blue (6–11). odddie: a bone
// die, 0–11 tumbling over and over, 12–17 lying still, one to six
const ODD_W = 85, ODD_H = 68, BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);   // ordered dither, 0..1
const ODD_INK = [['#7a4a10', '#d89a34', '#ffe9a8'], ['#243a78', '#7ea2e8', '#e8f2ff'], ['#c8500e', '#ffd04a', '#ffffff'], ['#2a5ad8', '#a8d4ff', '#ffffff']];
function mkOddTile(f) {
  const p = PF.create(ODD_W, ODD_H), C = ODD_INK[f % 4], moon = f % 2, cx = 42, cy = 33.5;
  if (f >= 4) {
    for (let j = 1; j < ODD_H - 1; j++) for (let i = 1; i < ODD_W - 1; i++) {
      const x = (i - cx) / 42, y = (j - cy) / 34, d = Math.max(Math.abs(x), Math.abs(y)), b = BAYER4[(j & 3) * 4 + (i & 3)];
      if (f < 6) { const v = 0.25 + 0.75 * d * d + (b - 0.5) * 0.35; PF.px(p, i, j, (moon ? ['#2a4ab8', '#4a78e8', '#8ab8ff', '#d8ecff'] : ['#c84a10', '#f08020', '#ffb83c', '#ffeaa0'])[Math.max(0, Math.min(3, Math.floor(v * 4)))]); }
      else { const n = Math.sin(i * 0.31 + moon * 2) * Math.cos(j * 0.37) + Math.sin((i + j) * 0.17), v = 0.62 - Math.hypot(x, y) * 0.62 + n * 0.12; if (v > b) PF.px(p, i, j, v > b + 0.25 ? '#120c14' : moon ? '#1e2438' : '#33201a'); }
    }
    return p;
  }
  const at = (x, y) => {   // 0 nothing, 1 dark, 2 the metal, 3 its light; x, y from the middle, in the tile's own plane
    const d = Math.hypot(x, y), a = Math.atan2(y, x);
    if (moon) {
      const inn = Math.hypot(x - 7, y + 1.5);
      if (d < 15.5 && inn > 12) return d > 14.2 ? 1 : (Math.abs(x + 9.5) < 1.1 && Math.abs(y + 4) < 1.1) || (Math.abs(y - 5) < 0.8 && x > -9 && x < -4) ? 1 : inn < 13.4 ? 3 : 2;
      if (x > -5.5 && x < -2 && Math.abs(y - 0.5) < 1.6 + (x + 2) * 0.5) return 2;   // the nose
      for (const [sx, sy, r] of [[7, -5, 5], [12, 5, 3.6], [3, 7, 2.8]]) { const u = Math.abs(x - sx), v = Math.abs(y - sy); if (u + v < r && Math.min(u, v) < 0.9) return u + v < 1.2 ? 3 : 2; }
      const t = a / (Math.PI / 12); return d > 18.2 && d < 19.8 && Math.abs(t - Math.round(t)) < 0.24 ? 2 : 0;
    }
    if (d < 9) return d > 7.9 ? 1 : (Math.abs(Math.abs(x) - 3.2) < 1.5 && Math.abs(y + 1.4) < 0.7) || (Math.abs(x) < 2.6 && Math.abs(y - 3.6 + x * x * 0.16) < 0.75) ? 1 : x + y < -4 ? 3 : 2;
    const n = Math.round(a / (Math.PI / 8)), da = (a - n * Math.PI / 8) * d, long = n % 2 === 0, tip = long ? 20 : 15.5;
    const w = (long ? 2.7 : 1.9) * (tip - d) / (tip - 10), bend = long ? 0 : Math.sin(d * 0.9) * 0.9;
    return d > 10.4 && d < tip && Math.abs(da - bend) < w ? (da - bend < -w * 0.2 ? 3 : 2) : 0;
  };
  for (let j = 0; j < ODD_H; j++) for (let i = 0; i < ODD_W; i++) {
    const u = Math.min(i, ODD_W - 1 - i), v = Math.min(j, ODD_H - 1 - j), q = Math.hypot(u - 3, v - 3);
    let c = at(i - cx, (j - cy) / 0.82);
    if (u + v > 9 && (u === 3 || v === 3) && u >= 3 && v >= 3) c = 2;   // the outer line, cut at the corners
    else if (u + v > 17 && (u === 6 || v === 6) && u >= 6 && v >= 6 && (i + j) % 4 < 2) c = 1;   // the inner, dotted
    else if (q > 5.4 && q < 7 && u >= 3 && v >= 3) c = 3;   // a scroll in each corner, a bead in it
    else if (Math.abs(u - 5) < 1 && Math.abs(v - 5) < 1) c = 2;
    else if ((Math.abs(i - 42) + Math.abs(v - 3) < 4) || (Math.abs(j - 33.5) + Math.abs(u - 3) < 4)) c = 3;   // a lozenge in the middle of each side
    if (c) PF.px(p, i, j, C[c - 1]);
  }
  return p;
}
function mkOddFire(f) {
  const p = PF.create(17, 30), t = f % 6 / 6 * Math.PI * 2, C = f < 6 ? ['#8a1c10', '#e0481a', '#ff9a24', '#ffe066', '#fffbe0'] : ['#1c2a86', '#2c5ce0', '#58a8ff', '#b4e4ff', '#ffffff'];
  for (let j = 0; j < 30; j++) for (let i = 0; i < 17; i++) {
    const v = (29 - j) / 29, sway = Math.sin(v * 5 - t) * 2.6 * v, fork = Math.sin(v * 9 - t * 2) * 1.1, x = i - 8 - sway, w = 7.2 * Math.pow(1 - v, 0.75) * (0.75 + 0.5 * Math.sin(Math.min(1, v * 2.2) * Math.PI / 2)) + fork * v;
    if (Math.abs(x) >= w) continue;
    const k = (1 - Math.abs(x) / w) * (1.25 - v * 0.95) + (BAYER4[(j & 3) * 4 + (i & 3)] - 0.5) * 0.16;
    PF.px(p, i, j, C[Math.max(0, Math.min(4, Math.floor(k * 4.6)))]);
  }
  for (const [n, x] of [[0, 3], [1, 13], [2, 8]]) { const v = (f % 6 / 6 + n / 3) % 1; PF.px(p, x + Math.round(Math.sin(v * 7) * 1.4), 13 - Math.round(v * 12), C[3]); }   // sparks
  return p;
}
const ODD_PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
function mkOddDie(f) {
  const p = PF.create(17, 17), B = ['#6a4e3c', '#a88a68', '#d8c09a', '#f4e6c6', '#fffaea'], pip = n => n === 1 || n === 4 ? '#c0202c' : '#2a1420';
  if (f >= 12) {   // seen from above, the side toward us below it
    for (let j = 1; j < 16; j++) for (let i = 1; i < 16; i++) {
      const u = Math.min(i - 1, 15 - i), top = j < 13;
      if ((u < 1 && (j < 2 || j > 14 || (j === 12 && !top))) || (u === 0 && j === 1)) continue;
      PF.px(p, i, j, top ? (j === 1 || u === 0 ? B[4] : j === 12 ? B[2] : B[3]) : j > 14 ? B[0] : B[1]);
    }
    for (const [x, y] of ODD_PIPS[f - 11]) for (const [a, b] of f === 12 ? [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] : [[0, 0], [1, 0], [0, 1], [1, 1]]) PF.px(p, (f === 12 ? 8 : 7.5) + x * 4 + a, (f === 12 ? 7 : 6.5) + y * 3.6 + b, pip(f - 11));
    return PF.outline(p, { ink: '#1c0f14', amount: 0.9 });
  }
  const a = f / 12 * Math.PI * 2, b = a + 0.7, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), S = 5.2;
  const M = [[cb, sa * sb, ca * sb], [0, ca, -sa], [-sb, sa * cb, ca * cb]], N = [[3, 4], [2, 5], [1, 6]];   // the cube's axes on the screen
  for (let j = 0; j < 17; j++) for (let i = 0; i < 17; i++) {
    let best = -1e9, col = null;
    for (let k = 0; k < 3; k++) for (const sg of [-1, 1]) {   // each face: where the line of sight meets it
      const n = [M[0][k] * sg, M[1][k] * sg, M[2][k] * sg]; if (n[2] < 0.02) continue;
      const x = i - 8, y = j - 8, z = (S - n[0] * x - n[1] * y) / n[2], q = [0, 1, 2].filter(m => m !== k), u = M[0][q[0]] * x + M[1][q[0]] * y + M[2][q[0]] * z, v = M[0][q[1]] * x + M[1][q[1]] * y + M[2][q[1]] * z;
      if (Math.abs(u) > S || Math.abs(v) > S || z < best) continue;
      best = z; const lit = Math.max(0, -0.5 * n[0] - 0.65 * n[1] + 0.57 * n[2]), num = N[k][sg > 0 ? 1 : 0];
      col = ODD_PIPS[num].some(([g, h]) => Math.hypot(u - g * 3, v - h * 3) < (num === 1 ? 1.6 : 1.15)) ? pip(num) : B[Math.min(4, 1 + Math.floor(lit * 3.6))];
    }
    if (col) PF.px(p, i, j, col);
  }
  return PF.outline(p, { ink: '#1c0f14', amount: 0.9 });
}
// Саранча: a grasshopper with a long green body, a blunt head and a big folded hind leg, its knee above its back. 0–1
// sitting (the feelers move), 2 in the leap, legs flung back. Gathered in a heap it turns near black with orange bands and red
// eyes, its wings half open and trembling (locustDark 0–1); on the wing its legs trail and four amber wings beat (locustFly 0–3)
const LOC_GREEN = ['#1c3a14', '#3a6e22', '#66a030', '#a0d048', '#e2f49a'], LOC_DARK = ['#0c070e', '#22131a', '#3c1f20', '#63301f', '#a65424'];
const LOC_WING = ['#6a4418', '#b8802c', '#e8bc5c', '#fff0b8'];
function mkLocust(f, L = LOC_GREEN, dark = false) {
  const p = PF.create(23, 16), hop = f === 2, b = hop ? -1.5 : 0, t = f === 1 ? 1 : 0;
  PF.px(p, 18, 3 + b, L[1]); PF.px(p, 19, 2 + b + t, L[1]); PF.px(p, 20, 1 + b + t, L[1]); PF.px(p, 21, 1 + b + t * 2, L[1]);   // the feeler
  const legs = hop ? [[12, 9.5 + b, 16, 12], [15.4, 8.8 + b, 19, 11]] : [[11.4, 10, 11, 14.4], [15, 9.4, 15.4, 14.4]];
  for (const [x0, y0, x1, y1] of legs) PF.line(p, x0, y0, x1, y1, L[1]);
  PF.capsule(p, 2.6, 11 + b * 0.4, 8.4, 9.4 + b, 1.2, 1.9, L, { bias: 0.36 });   // the long body, tail end low
  PF.capsule(p, 8.4, 9.2 + b, 14, 7.6 + b, 2, 2.5, L, { bias: 0.4 });
  if (dark) for (const x of [4, 6, 8]) PF.line(p, x, 9.4 + b, x + 0.4, 11.4 + b, '#ffae2e');   // orange rings
  PF.ellipse(p, 17, 7 + b, 2.2, 2.7, L, { bias: 0.46 });   // the blunt head
  PF.line(p, 14.8, 5.2 + b, 14.8, 9.6 + b, L[1]);   // the edge of the collar
  PF.px(p, 17, 6 + b, dark ? '#ff3a2a' : INK); PF.px(p, 18, 6 + b, dark ? '#ff3a2a' : INK); PF.px(p, 17, 5 + b, dark ? '#ffc0a0' : '#ffffff');
  if (dark) PF.poly(p, [[13, 6], [6, 1.4 + t * 1.8], [2, 3.4 + t * 1.8], [9.6, 8]], LOC_WING, { vShade: 0.5 });   // wings half open, trembling
  else PF.line(p, 4, 9 + b * 0.6, 12.6, 6 + b, L[4]);   // the light along the folded wings
  if (hop) { PF.capsule(p, 9.4, 10 + b, 5, 12.4, 1.7, 1, L.slice(0, 2)); PF.line(p, 9.4, 9.6 + b, 5, 12, L[3]); PF.line(p, 5, 12.6, 0.6, 14.4, L[1]); }   // the great leg flung back
  else {
    const kx = 6.4, ky = 3.4 + t * 0.6;   // the great leg: thigh up to the knee, shin down to the ground
    PF.capsule(p, 10.6, 10, kx, ky, 1.9, 1.1, L.slice(0, 2)); PF.line(p, 10.4, 9.6, kx, ky, L[3]); PF.line(p, 9.6, 9.6, kx - 0.2, ky + 1, L[2]);
    PF.line(p, kx - 1, ky + 1, 3, 14.4, L[1]); PF.px(p, kx, ky - 1, L[4]);
  }
  return PF.outline(p);
}
function mkLocustFly(f) {
  const p = PF.create(23, 19), L = LOC_DARK, up = [1, 0.35, -0.7, 0.2][f], y = 10;
  const wing = (x, len, back, col) => PF.poly(p, [[x, y - 1.6], [x - back, y - 1.6 - up * len], [x - back - 4.6, y - 1.2 - up * len * 0.86], [x - 5, y - 0.6]], col, { vShade: 0.5 });
  wing(13.4, 7.4, 2, LOC_WING.slice(0, 3)); wing(10.4, 6.8, 3, LOC_WING.slice(0, 3));   // the far pair
  PF.line(p, 9, y + 1, 3, y + 3.6, L[1]); PF.line(p, 3, y + 3.6, 0.6, y + 2.8, L[1]);   // legs trailing
  PF.capsule(p, 3.4, y + 0.6, 13, y - 0.2, 1.4, 2, L, { bias: 0.4 });
  for (const x of [4, 7]) PF.line(p, x, y - 0.4, x, y + 1.6, '#e8922a');
  PF.ellipse(p, 14, y - 0.4, 2.3, 2.3, L, { bias: 0.4 }); PF.ellipse(p, 16.6, y - 0.4, 1.9, 2.1, L, { bias: 0.45 });
  PF.px(p, 17, y - 1, '#ff3a2a'); PF.px(p, 18, y - 1, '#ff3a2a'); PF.px(p, 17, y - 2, '#ffc0a0');
  PF.line(p, 17.4, y - 2.4, 21, y - 4, L[2]); PF.line(p, 13, y + 1.6, 11.4, y + 3.6, L[1]); PF.line(p, 15, y + 1.6, 14, y + 3.4, L[1]);
  wing(14.4, 8.4, 3, LOC_WING); wing(11, 7.6, 4, LOC_WING);   // the near pair
  return PF.outline(p);
}
function mkVole(f) {
  const p = PF.create(16, 11);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph) * 1.2, b = f % 2 ? 0.5 : 0;
  PF.line(p, 3, 7.5 + b, 0.5, 7 + b, VOLE[1]);   // short tail
  PF.capsule(p, 5.5, 8.4, 5.5 + sw, 10, 0.7, 0.6, VOLE.slice(0, 3));   // far feet
  PF.capsule(p, 10, 8.4, 10 - sw, 10, 0.7, 0.6, VOLE.slice(0, 3));
  PF.ellipse(p, 7.6, 6.8 + b, 5, 3.4, VOLE, { bias: 0.3 });
  PF.ellipse(p, 8.4, 8.6 + b, 3.4, 1.3, VOLE_BELLY, { rim: false, clip: (x, y) => y > 7.4 + b });
  PF.ellipse(p, 12, 6.6 + b, 2.6, 2.3, VOLE, { bias: 0.35 });   // head, sunk into the body
  PF.px(p, 14.6, 7 + b, '#3a2018'); PF.px(p, 14, 7.6 + b, VOLE_BELLY[1]);   // blunt nose
  PF.ellipse(p, 10.6, 4.4 + b, 1.2, 1.1, ['#4e3220', '#8a5e40', '#c89a7a']);   // ear
  PF.px(p, 12.6, 5.8 + b, INK); PF.px(p, 12.6, 5.4 + b, '#ffffff');
  for (const [x, y] of [[5, 5], [7, 4.4], [9, 4.8], [4, 6.4]]) PF.px(p, x, y + b, VOLE[4]);   // the light on its fur
  PF.capsule(p, 4.6, 8.6, 4.2 - sw, 10, 0.8, 0.6, VOLE);   // near feet
  PF.capsule(p, 11, 8.6, 11.4 + sw, 10, 0.8, 0.6, VOLE);
  return PF.outline(p);
}
// Грач: a black rook with a blue-violet sheen and the bare, pale, warty face round the base of its long beak; 0–3 a
// wingbeat (wings up, level, down, level)
const ROOK = ['#07060c', '#15131e', '#25223a', '#3a3858', '#5a5a86'];
const ROOK_FACE = ['#6a625c', '#a8a098', '#dcd4ca'];
function mkRook(f) {
  const p = PF.create(20, 16);
  const b = [0, 0.5, 1, 0.5][f];
  const far = [[[9, 7], [7, 1], [10, 1.5], [12, 6.5]], [[9.5, 7.5], [5, 5.5], [7, 7.5], [12, 8.5]], [[10, 8], [7, 13], [10, 12.5], [12.5, 9]], [[9.5, 7.5], [5, 5.5], [7, 7.5], [12, 8.5]]][f];
  PF.poly(p, far.map(([x, y]) => [x + 1.5, y + b - 0.5]), ROOK.slice(0, 3));   // far wing
  PF.poly(p, [[6, 8 + b], [1, 7 + b], [0.5, 9 + b], [1.5, 10.2 + b], [6.5, 10 + b]], ROOK, { vShade: 0.6 });   // fanned tail
  PF.ellipse(p, 9.5, 8.8 + b, 4.6, 3, ROOK, { bias: 0.4 });
  PF.ellipse(p, 13.8, 6.4 + b, 2.6, 2.4, ROOK, { bias: 0.45 });
  PF.poly(p, [[14.6, 5.6 + b], [19.4, 7 + b], [14.6, 7.8 + b]], ROOK_FACE);   // long pale beak
  PF.line(p, 15, 6.8 + b, 18.6, 7 + b, ROOK_FACE[0]);
  PF.px(p, 14.4, 7.4 + b, ROOK_FACE[2]); PF.px(p, 14.2, 6 + b, ROOK_FACE[1]);   // bare face at its root
  PF.px(p, 13.6, 5.6 + b, '#d8d0ff'); PF.px(p, 13.6, 6.2 + b, INK);
  for (const [x, y] of [[8, 7.4], [10, 7], [12, 6]]) PF.px(p, x, y + b, ROOK[4]);   // the sheen
  const near = [[[8, 7], [5, 0.5], [8, 0], [12, 6.5]], [[8.5, 7.5], [1.5, 6], [3, 8.5], [12, 9]], [[9, 8.5], [5.5, 14.5], [8.5, 14], [12, 9.5]], [[8.5, 7.5], [1.5, 6], [3, 8.5], [12, 9]]][f];
  PF.poly(p, near.map(([x, y]) => [x, y + b]), ROOK, { vShade: 0.4 });
  PF.line(p, near[0][0], near[0][1] + b, (near[1][0] + near[2][0]) / 2, (near[1][1] + near[2][1]) / 2 + b, ROOK[3]);
  return PF.outline(p, { ink: '#000000' });
}
// a bundle of rye: stalks gathered under a twisted straw band, the ears fanned out on top, the cut ends flared below
function sheafBody(p, cx, top, band, foot, sway, eyes) {
  const up = [[cx - 6 + sway, top + 3], [cx - 3 + sway, top], [cx + 3 + sway, top], [cx + 6 + sway, top + 3], [cx + 2.6, band], [cx + 5, foot], [cx - 5, foot], [cx - 2.6, band]];
  PF.poly(p, up, STRAW.slice(0, 4), { vShade: 0.3 });
  for (let k = -5; k <= 5; k++) {   // stalks: from the cut ends up to the ears, bunched at the band
    const xb = cx + k * 0.45, xt = cx + k * 1.1 + sway, xf = cx + k * 0.9;
    PF.line(p, xf, foot, xb, band, STRAW[k & 1 ? 2 : 3]);
    PF.line(p, xb, band, xt, top + 3, STRAW[k & 1 ? 3 : 2]);
  }
  for (let k = -5; k <= 5; k += 2) {   // ears of grain fanned over the top
    const x = cx + k * 1.15 + sway, y = top + 1.6 - Math.abs(k) * 0.2;
    PF.ellipse(p, x, y, 0.9, 1.7, STRAW.slice(2), { rim: false });
    PF.px(p, Math.round(x), Math.round(y - 2), STRAW[4]);
  }
  if (eyes) for (const ex of [cx - 1.6 + sway * 0.6, cx + 1.8 + sway * 0.6]) {   // two embers smouldering under the ears
    PF.px(p, Math.round(ex), Math.round(top + 6), '#ff9a30'); PF.px(p, Math.round(ex), Math.round(top + 7), '#c83a10');
  }
  PF.box(p, cx - 3.2, band - 1, 6.4, 2.4, STRAW.slice(0, 3), { r: 0.8 });   // the band, with its twist
  for (let x = Math.ceil(cx - 3); x < cx + 3; x += 2) PF.px(p, x, band - 1, STRAW[3]);
  for (const x of [cx - 4.6, cx - 1.6, cx + 1.4, cx + 4.4]) PF.px(p, Math.round(x), foot, STRAW[0]);   // the cut ends
}
// Снопник: a sheaf of rye walking off the field on two twisted straw legs, two straw arms swinging, two embers for eyes
// under the ears; 0–3 a walk (the ears sway, the legs and arms swing)
function mkSheafman(f) {
  const p = PF.create(20, 27);
  const ph = f / 4 * Math.PI * 2, sw = Math.sin(ph), cx = 10, b = f % 2 ? 0.5 : 0;
  PF.capsule(p, cx - 2, 20, cx - 2 - sw * 1.8, 25.5, 1.1, 0.9, STRAW.slice(0, 4));   // legs
  PF.capsule(p, cx + 2, 20, cx + 2 + sw * 1.8, 25.5, 1.1, 0.9, STRAW.slice(0, 4));
  PF.capsule(p, cx - 3, 12.5 + b, cx - 7 + sw * 1.5, 17 + b, 0.9, 0.7, STRAW.slice(0, 4));   // far arm
  sheafBody(p, cx, 1 + b, 12.5 + b, 21, -sw * 0.8, true);
  PF.capsule(p, cx + 3, 12.5 + b, cx + 7 - sw * 1.5, 17 + b, 0.9, 0.7, STRAW.slice(0, 4));   // near arm
  PF.px(p, Math.round(cx + 7.4 - sw * 1.5), Math.round(17.6 + b), STRAW[4]);
  return PF.outline(p, { ink: '#140c04' });
}
// Пугало: a sackcloth head under a wide hat, a faded kaftan hung on a crossbar, one pole for a leg. Frame 0 stands
// stock-still, button eyes dark; 1–3 a hop (it crouches on its pole, flies with its sleeves flung up, lands) with the
// eyes lit like embers
const COAT = ['#121628', '#222c52', '#38487a', '#5a6ea4'], SACK = ['#2e2014', '#5e4630', '#927450', '#c2a272'];
const HAT = ['#140e08', '#30241a', '#4e3c2a', '#6e5638'];
function mkScarecrow(f) {
  const p = PF.create(22, 30), cx = 11, lit = f > 0;
  const dip = f === 1 || f === 3 ? 1 : 0, arm = [0, 1, -2, 2][f];   // how far the sleeves droop (+) or fly up (−)
  PF.capsule(p, cx, 18, cx, 29.4, 0.9, 0.8, R.bark.slice(0, 4));   // the pole
  PF.line(p, cx - 1, 29, cx + 1, 29, R.bark[0]);
  const ay = 12 + dip;
  PF.capsule(p, cx - 3, ay, 1.6, ay + arm, 1.6, 1.3, COAT);   // sleeves on the crossbar
  PF.capsule(p, cx + 3, ay, 20.4, ay + arm, 1.6, 1.3, COAT);
  for (const [x, sg] of [[1, -1], [21, 1]]) for (let k = 0; k < 3; k++)   // straw out of the cuffs
    PF.line(p, x, ay + arm - 1 + k, x + sg * (1 + (k & 1)), ay + arm + k + 1, STRAW[2 + (k & 1)]);
  PF.poly(p, [[cx - 4, ay - 1], [cx + 4, ay - 1], [cx + 5.5, 21.5 + dip], [cx - 5.5, 21.5 + dip]], COAT, { vShade: 0.35 });   // the kaftan
  for (let x = cx - 5; x <= cx + 5; x++) if ((x + f) % 3 === 0) PF.px(p, x, 22 + dip, COAT[1]);   // ragged hem
  PF.box(p, cx + 1, 16 + dip, 3, 3, POPPY.slice(0, 3), { r: 0 });   // a patch
  PF.px(p, cx + 1, 16 + dip, '#e8d8b0'); PF.px(p, cx + 3, 18 + dip, '#e8d8b0');
  for (let y = ay; y < 21 + dip; y += 2) PF.px(p, cx, y, COAT[0]);   // the front
  for (let k = -2; k <= 2; k++) PF.line(p, cx + k, 22 + dip, cx + k * 1.4, 24 + dip, STRAW[k & 1 ? 2 : 3]);   // straw under the hem
  for (let k = -2; k <= 2; k++) PF.px(p, cx + k, ay - 1, STRAW[3 + (k & 1)]);   // and at the neck
  const hy = 6.5 + dip;
  PF.ellipse(p, cx, hy, 4.2, 4.3, SACK);   // the sack head, tied at the neck
  PF.line(p, cx - 2, hy + 4, cx + 2, hy + 4, SACK[0]);
  for (const ex of [cx - 2, cx + 2]) {   // button eyes, or embers
    PF.px(p, ex, hy, lit ? '#ffb040' : '#140c04'); PF.px(p, ex, hy + 1, lit ? '#e0501a' : '#2a1e12');
    if (!lit) PF.px(p, ex - 1, hy, SACK[3]);
  }
  PF.line(p, cx - 2, hy + 2.5, cx + 2, hy + 2.5, SACK[0]);   // the stitched mouth
  for (const x of [cx - 2, cx, cx + 2]) { PF.px(p, x, Math.round(hy + 1.5), SACK[0]); PF.px(p, x, Math.round(hy + 3.5), SACK[0]); }
  PF.box(p, cx - 7, hy - 3.2, 14, 1.8, HAT, { r: 0.8 });   // the hat: a wide floppy brim, a dented crown
  PF.poly(p, [[cx - 3.5, hy - 3], [cx - 2.5, hy - 6.4], [cx + 0.5, hy - 5.6], [cx + 3, hy - 6.4], [cx + 3.5, hy - 3]], HAT, { vShade: 0.3 });
  PF.line(p, cx - 3, hy - 3.6, cx + 3, hy - 3.6, POPPY[1]);   // its band
  PF.px(p, cx + 6, hy - 1, STRAW[3]); PF.px(p, cx - 6, hy - 1, STRAW[2]);   // straw poking out under it
  return PF.outline(p, { ink: '#0e0a06' });
}
// Жница: a reaping sickle (an iron hook on a short wooden grip). serpDraw draws it round the centre of its hook (ox, oy),
// the grip pointing along `rot` (radians) out of the hook's open side; `R` is the hook's radius
const SERP_IRON = ['#24262e', '#585c68', '#9aa0ac', '#e6eaf2'], SERP_WOOD = ['#2a180a', '#5c381c', '#8c5c30'];
function serpDraw(p, ox, oy, rot, R) {
  const cx = Math.cos(rot), cy = Math.sin(rot), gx = ox + cy * R, gy = oy - cx * R;   // the grip's end, where the hook starts
  PF.capsule(p, gx - cx * R * 1.1, gy - cy * R * 1.1, gx, gy, 0.8, 0.8, SERP_WOOD, { rim: false });   // the grip
  let lx = gx, ly = gy;
  const a0 = rot + Math.PI / 2;
  for (let i = 1; i <= 9; i++) {   // the hook curls on from the grip round its centre, thinning to a point
    const a = a0 - i / 9 * Math.PI * 1.1, x = ox + Math.cos(a) * R, y = oy + Math.sin(a) * R;
    PF.capsule(p, lx, ly, x, y, Math.max(0.3, 0.8 - i * 0.06), Math.max(0.3, 0.74 - i * 0.06), SERP_IRON, { rim: false });
    lx = x; ly = y;
  }
  const ga = a0 - Math.PI * 0.45;   // a glint on the outer edge
  PF.px(p, Math.round(ox + Math.cos(ga) * (R + 0.4)), Math.round(oy + Math.sin(ga) * (R + 0.4)), '#ffffff');
}
// the sickle flying its loop: a quarter turn a frame
function mkSerp(f) {
  const p = PF.create(15, 15);
  serpDraw(p, 7.5, 7.5, f * Math.PI / 2 + 0.6, 5);
  return PF.outline(p, { ink: '#0c0a10' });
}
// Жница: a woman of the field in a white linen shirt, a long dark-red skirt with a woven band at the hem, a red sash and
// a red kerchief knotted under her chin; a pale face with ember eyes. Frames 0–3 walk with the sickle low at her hip,
// 4 has it raised back over her shoulder (the throw), 5–8 walk with her hand empty, reaching (it is in the air)
const HLINEN = ['#5e5a54', '#9c9688', '#cec8b6', '#f2eee0'], KERCH = ['#420a0c', '#801816', '#be3224', '#ec6646'], SKIRT = ['#1a0c10', '#36181c', '#562824', '#743a30'];
function mkHarvester(f) {
  const p = PF.create(22, 28), wind = f === 4, empty = f >= 5, k = wind ? 0 : (f % 4), ph = k / 4 * Math.PI * 2, sw = wind ? 0 : Math.sin(ph) * 1.4, b = !wind && k % 2 ? 1 : 0;
  // bast shoes peeping out under the hem
  PF.ellipse(p, 8 - sw, 26.6, 1.8, 0.9, ['#2a1c0c', '#5a4220', '#8a6a3a']);
  PF.ellipse(p, 13 + sw, 26.6, 1.8, 0.9, ['#2a1c0c', '#5a4220', '#8a6a3a']);
  // the back arm in its wide sleeve, hanging
  PF.capsule(p, 7.4, 11.6 + b, 5.4, 17.4 + b, 1.6, 1.3, HLINEN.slice(0, 3));
  PF.ellipse(p, 5.2, 18.4 + b, 1, 1, R.skin.slice(0, 3));
  // the skirt, falling to the ground, swaying a little as she walks; a woven red band near the hem
  PF.poly(p, [[7, 13.4 + b], [14.6, 13.4 + b], [17 + sw * 0.4, 26.2], [4.4 + sw * 0.4, 26.2]], SKIRT, { vShade: -0.4 });
  for (let x = 5; x <= 16; x++) { PF.px(p, x + Math.round(sw * 0.4), 23.6, (x + f) % 3 ? KERCH[2] : KERCH[3]); PF.px(p, x + Math.round(sw * 0.4), 24.4, KERCH[1]); }
  // the shirt
  PF.poly(p, [[7, 8.4 + b], [14.4, 8.4 + b], [15.2, 14 + b], [6.4, 14 + b]], HLINEN, { vShade: -0.3 });
  for (let x = 8; x <= 13; x += 2) PF.px(p, x, 9.2 + b, KERCH[2]);   // red stitching at the collar
  // the sash, its ends hanging at her side
  PF.line(p, 6.6, 13.6 + b, 15, 13.6 + b, KERCH[2]); PF.line(p, 6.6, 14.2 + b, 15, 14.2 + b, KERCH[1]);
  PF.line(p, 7, 14.4 + b, 6.4 - sw * 0.3, 18 + b, KERCH[2]); PF.line(p, 8, 14.4 + b, 7.8 - sw * 0.3, 17.4 + b, KERCH[1]);
  // the face: pale in the dusk, ember eyes
  const hy = 5 + b;
  PF.ellipse(p, 11.6, hy + 0.6, 2.6, 2.7, R.skin.slice(1).map((c, i) => PF.mix(c, '#c8c0d8', 0.35 + i * 0.05)));
  PF.px(p, 12.4, hy, '#ffb040'); PF.px(p, 10.4, hy, '#e0601a');
  PF.line(p, 11, hy + 2.2, 12.2, hy + 2.2, '#8a4a4a');
  // the kerchief over her head and down her back, knotted under the chin
  PF.poly(p, [[8, hy + 3], [7.6, hy - 1.4], [9.6, hy - 3.6], [13, hy - 3.8], [14.8, hy - 1.6], [14.6, hy - 0.4], [10.2, hy - 1.6], [9.4, hy + 1.6], [9.6, hy + 4]], KERCH, { vShade: -0.35 });
  PF.poly(p, [[7.6, hy + 0.6], [5.6, hy + 5.4], [8.6, hy + 4.4]], KERCH.slice(0, 3));   // its tail over the shoulders
  PF.px(p, 11.8, hy + 3.4, KERCH[2]); PF.px(p, 12.6, hy + 3.6, KERCH[3]);   // the knot
  for (const [x, y] of [[10, hy - 2.4], [12.4, hy - 3], [13.6, hy - 1.6]]) PF.px(p, x, y, '#f4d8a0');   // little printed flowers
  // the front arm
  if (wind) {   // raised back over her shoulder, the sickle high behind her head
    PF.capsule(p, 13.4, 9.6, 10.6, 3.4, 1.6, 1.3, HLINEN.slice(0, 4));
    PF.ellipse(p, 9.8, 2.6, 1.1, 1.1, R.skin.slice(1));
    serpDraw(p, 5.2, 3.6, Math.PI * 0.15, 3.2);
  } else if (empty) {   // reaching forward, the hand open: the sickle is flying
    PF.capsule(p, 13.6, 9.8 + b, 18.2, 12.2 + b, 1.6, 1.3, HLINEN.slice(0, 4));
    PF.ellipse(p, 19.2, 12.6 + b, 1.1, 1, R.skin.slice(1));
    PF.px(p, 20.2, 11.8 + b, R.skin[2]);
  } else {   // low at her hip, the sickle's hook forward
    PF.capsule(p, 13.6, 9.8 + b, 15.8, 15.4 + b, 1.6, 1.3, HLINEN.slice(0, 4));
    PF.ellipse(p, 16, 16.4 + b, 1.1, 1.1, R.skin.slice(1));
    serpDraw(p, 18.4, 17.6 + b, Math.PI * 0.75, 2.8);
  }
  return PF.outline(p, { ink: '#0e0a06' });
}
// a sheaf left standing in the stubble (decor)
function mkSheaf() {
  const p = PF.create(15, 19);
  sheafBody(p, 7.5, 1, 10.5, 17.5, 0, false);
  PF.line(p, 2, 18, 13, 18, '#3e3016');
  return PF.outline(p, { ink: '#1e1406', amount: 0.8 });
}
// Соломенный страж: the guardian's stone frame lashed over with straw, a poppy-red sign on its chest; straw strands
// run down its body and a twisted band girds its waist
const POPPY = ['#3a0806', '#7a1410', '#b8241a', '#e84a2a', '#ff9a6a'];
function mkStrawGolem(f) {
  const p = mkGolem(f, { stone: STRAW, moss: STRAW.slice(2), rune: POPPY, shard: R.bark });
  const b = f % 2 ? 1 : 0;
  for (let x = 4; x < 42; x += 3) for (let y = 2; y < 44; y++) {   // strands of straw down every block of it
    const c = PF.get(p, x, y);
    const edge = !PF.get(p, x - 1, y) || !PF.get(p, x + 1, y) || !PF.get(p, x, y - 1) || !PF.get(p, x, y + 1);
    if (c && !edge && c !== STRAW[0] && c !== POPPY[3] && c !== POPPY[4] && (x * 7 + y) % 5 !== 0) PF.px(p, x, y, (x + y) % 2 ? STRAW[1] : STRAW[2]);
  }
  const inside = (x, y) => PF.get(p, x, y) && PF.get(p, x - 1, y) && PF.get(p, x + 1, y);
  for (let x = 10; x < 35; x++) if (inside(x, 30 + b)) PF.px(p, x, 30 + b, x % 2 ? STRAW[0] : STRAW[1]);   // the band
  for (let x = 10; x < 35; x++) if (inside(x, 31 + b)) PF.px(p, x, 31 + b, x % 3 ? STRAW[1] : STRAW[2]);
  return p;
}
// tall rye: stalks bent by the wind, each with an ear of grain at its head; v 0–2 four, five or six stalks
function mkRyeTuft(v) {
  const p = PF.create(12, 18);
  const st = [[3, 17, 1, 4], [5, 17, 5.5, 2], [7, 17, 9, 3.5], [4, 17, 2.5, 7], [8, 17, 11, 6], [6, 17, 7, 5]];
  st.slice(0, 4 + v).forEach(([x0, y0, x1, y1], i) => {
    PF.line(p, x0, y0, x1, y1 + 2, STRAW[1 + (i % 2)]);
    PF.ellipse(p, x1 + 0.3, y1, 0.8, 1.8, STRAW.slice(2), { rim: false });
    PF.px(p, Math.round(x1 + 0.5), Math.round(y1 - 2.4), STRAW[4]);
  });
  PF.line(p, 2, 17, 9, 17, '#3e3016');
  return p;
}
// a red field poppy on a bent stem, its black heart showing
function mkPoppy() {
  const p = PF.create(9, 11);
  PF.line(p, 4, 5, 3.5, 10, '#4a6a26'); PF.px(p, 2, 8, '#6a9234'); PF.px(p, 5, 9, '#6a9234');
  for (const [x, y] of [[2.6, 2.6], [5.4, 2.4], [2.8, 4.6], [5.6, 4.4]]) PF.ellipse(p, x, y, 1.7, 1.5, POPPY.slice(1, 4), { rim: false });
  PF.px(p, 4, 3, '#100406'); PF.px(p, 4, 4, '#2a0a0a'); PF.px(p, 3, 2, POPPY[4]);
  return PF.outline(p, { color: '#2a1a0c' });
}
// a short stretch of wattle fence along the balk: three stakes and willow wands woven between them
function mkFence() {
  const p = PF.create(22, 14);
  for (const x of [2, 11, 20]) PF.box(p, x - 1, 1 + (x % 3), 2, 13 - (x % 3), R.bark.slice(0, 4), { r: 0.5 });
  for (const [y, k] of [[5, 0], [7.5, 1], [10, 0]]) for (let x = 1; x < 21; x++) {
    const wv = Math.sin((x + k * 4.5) * 0.7) * 0.8;
    PF.px(p, x, y + wv, (x + k) % 4 ? R.bark[2] : R.bark[3]);
  }
  return PF.outline(p, { color: '#1a1008', amount: 0.8 });
}
// a mown strip of the field: darker stubble, cut low, in rows
function mkFurrow(v) {
  const p = PF.create(52, 20);
  const n = (x, y) => (Math.sin(x * 0.8 + y * 2.3 + v) + Math.sin(x * 0.33 - y * 1.1)) * 0.05;
  PF.ellipse(p, 26, 10, 24, 8, ['#5a4a22', '#5e4e24'], { rim: false, dither: 0, flat: 0, clip: (x, y) => Math.hypot((x - 26) / 24, (y - 10) / 8) < 0.9 + n(x, y) });
  for (let k = 0; k < 5; k++) for (let x = 5 + k; x < 47 - k; x += 2) {
    const y = 4 + k * 3 + Math.sin(x * 0.25 + k + v) * 0.5;
    if (p.px[Math.floor(y) * 52 + x]) { PF.px(p, x, y, '#4a3c1a'); PF.px(p, x, y - 1, (x + k) % 3 ? '#7a6a36' : '#8e7c40'); }
  }
  return p;
}

// Испытание «Спящий великан»: an arrowhead on the ground, eight ways round (`f` % 8 eighths of a turn from the right), gold, then hot
function mkGiantChev(f) {
  const p = PF.create(17, 17), a = f % 8 * Math.PI / 4, ux = Math.cos(a), uy = Math.sin(a), C = f < 8 ? ['#ffe08a', '#d89a2e'] : ['#ffb45a', '#e0522a'];
  for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) {
    const dx = x - 8, dy = y - 8, al = dx * ux + dy * uy, la = Math.abs(dx * -uy + dy * ux), q = al + la;   // two arms, back from the tip
    if (la > 6.4 || q > 5.2 || q < 0.4) continue;
    PF.px(p, x, y, q > 2.8 ? C[0] : C[1]);
  }
  for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) {   // rimmed in the dark, to be seen on any ground
    if (p.px[y * 17 + x]) continue;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = x + i >= 0 && x + i < 17 && y + j >= 0 && y + j < 17 ? p.px[(y + j) * 17 + x + i] : null; if (c && c !== '#1c0c10') { PF.px(p, x, y, '#1c0c10'); break; } }
  }
  return p;
}
const SPRITES = {
  giantChev: { n: 16, make: mkGiantChev }, oddtile: { n: 8, make: mkOddTile }, oddfire: { n: 12, make: mkOddFire }, odddie: { n: 18, make: mkOddDie },
  hero:     { n: 6, make: mkHero },          // 0-3 walk, 4-5 idle
  knight:   { n: 6, make: mkKnight },
  priestess:{ n: 6, make: mkPriestess },
  ranger:   { n: 6, make: mkRanger },
  druid:    { n: 6, make: mkDruid },
  witch:    { n: 6, make: mkWitch },
  tamer:    { n: 6, make: mkTamer },
  smith:    { n: 6, make: mkSmith },
  scribe:   { n: 6, make: mkScribe },
  dancer:   { n: 6, make: mkDancer },
  storm:    { n: 6, make: mkStormcaller },
  cutter:   { n: 6, make: mkCutter },
  sculptor: { n: 6, make: mkSculptor },
  pilgrim:  { n: 6, make: mkPilgrim },
  shepherd: { n: 6, make: mkShepherd },
  miller: { n: 6, make: mkMiller },
  ferry:  { n: 6, make: mkFerry },
  nomad:  { n: 6, make: mkNomad },
  herbalist: { n: 6, make: mkHerbalist },
  herald: { n: 6, make: mkHerald },
  jester: { n: 6, make: mkJester },
  beekeeper: { n: 6, make: mkBeekeeper },
  forager: { n: 6, make: mkForager },
  guide: { n: 6, make: mkGuide },
  spinner: { n: 6, make: mkSpinner },
  seeress: { n: 6, make: mkSeeress },
  flyer: { n: 6, make: mkFlyer },
  borderer: { n: 6, make: mkBorderer },
  soaper: { n: 6, make: mkSoaper },
  herder: { n: 6, make: mkHerder },
  princess: { n: 6, make: mkPrincess },
  piper: { n: 6, make: mkPiper },
  kovyl: { n: 6, make: mkKovyl },
  prospector: { n: 6, make: mkProspector },
  chandler: { n: 6, make: mkChandler },
  sweeper:  { n: 6, make: mkSweeper },
  bowman:      { n: 6, make: f => mkBowman(f, 'walk') },
  bowmanShoot: { n: 1, make: () => mkBowman(0, 'shoot') },
  captiveTied: { n: 2, make: f => mkBowman(f, 'tied') },
  stargazer: { n: 6, make: mkStargazer },
  slime:    { n: 4, make: mkSlime },
  bat:      { n: 4, make: mkBat },
  magpie:   { n: 4, make: mkMagpie },
  raven:    { n: 4, make: f => mkRaven(f, false) },
  seer:     { n: 4, make: f => mkRaven(f, true) },
  kite:     { n: 3, make: f => mkKite(f, false) },
  dragonKite: { n: 3, make: f => mkKite(f, true) },
  skeleton: { n: 4, make: mkSkeleton },
  wraith:   { n: 4, make: mkWraith },
  troll:    { n: 4, make: mkTroll },
  golem:    { n: 4, make: mkGolem },
  ooze:     { n: 4, make: mkOoze },
  shaman:   { n: 4, make: mkShaman },
  boar:     { n: 4, make: mkBoar },
  stag:     { n: 4, make: mkStag },
  rat:      { n: 4, make: mkRat },
  archer:   { n: 4, make: mkArcher },
  necro:    { n: 4, make: mkNecro },
  sentry:   { n: 4, make: f => mkSentry(f) },
  bannerman: { n: 4, make: mkBannerman },
  convict: { n: 4, make: f => mkConvict(f) },
  castle: { n: 4, make: f => mkCastle(f) },
  arbalist: { n: 4, make: f => mkArbalist(f) },
  arbalistSet: { n: 2, make: f => mkArbalist(f, 'set') },
  arbalistSpan: { n: 2, make: f => mkArbalist(f, 'span') },
  convictSpin: { n: 2, make: f => mkConvict(f, 'spin') },
  convictDizzy: { n: 1, make: () => mkConvict(0, 'dizzy') },
  ironBall: { n: 1, make: mkIronBall },
  sentryHorn: { n: 2, make: f => mkSentry(f, true) },
  worm:     { n: 4, make: mkWorm },
  armored:  { n: 4, make: mkArmored },
  helmet:   { n: 2, make: mkHelmet },   // Шлем латника
  plates:   { n: 4, make: mkPlates },
  irongolem:{ n: 4, make: f => mkGolem(f, { stone: IRON, moss: RUST.slice(1), rune: R.ember, shard: R.stone }) },
  column:   { n: 1, make: mkColumn },
  rubble:   { n: 2, make: mkRubble },
  banner:   { n: 1, make: mkBanner },
  flagstones: { n: 2, make: mkFlagstones },
  shardling: { n: 4, make: mkShardling },
  crawler:   { n: 4, make: mkCrawler },
  crawlerSeg:{ n: 4, make: mkCrawlerSeg },
  miner:     { n: 4, make: mkMiner },
  crystal:   { n: 2, make: mkCrystal },
  rails:     { n: 2, make: mkRails },
  cart:      { n: 1, make: mkCart },
  beam:      { n: 1, make: mkBeam },
  oreRock:   { n: 2, make: mkOreRock },
  pick:      { n: 1, make: mkPick },
  crystalBed:{ n: 2, make: mkCrystalBed },
  caveheap:  { n: 2, make: mkCaveHeap },
  gemeater:  { n: 4, make: f => mkGemeater(f, 1, 2) },
  gemeater2: { n: 4, make: f => mkGemeater(f, 1.3, 5) },
  gemeater3: { n: 4, make: f => mkGemeater(f, 1.65, 9) },
  crystalgolem: { n: 4, make: f => mkGolem(f, { stone: CAVE, moss: CRYST.slice(1), rune: CRYST, shard: CRYST }) },
  hex:      { n: 2, make: mkHex },
  dusklord: { n: 4, make: mkDuskLord },
  frostling:{ n: 4, make: mkFrostling },
  noon:      { n: 15, make: mkNoon }, flxsign: { n: 7, make: mkFlxSign }, flxbush: { n: 4, make: mkFlxBush }, flxicon: { n: 1, make: () => mkFlxSign(2) },   // Полудница
  genie:     { n: 7, make: mkGenie },   // Джинн
  genlamp:   { n: 3, make: mkGenLamp },
  jinpalm:   { n: 1, make: mkJinPalm },
  jinIcon:   { n: 1, make: mkJinIcon },
  volkodlak: { n: 4, make: f => mkVlkMan(f) },   // Волкодлак
  vlkstick:  { n: 3, make: f => mkVlkMan(f, 'stick') },
  vlkkneel:  { n: 1, make: f => mkVlkMan(f, 'kneel') },
  vlkflip:   { n: 8, make: mkVlkFlip },
  vlkwolf:   { n: 4, make: f => mkVlkWolf(f) },
  vlkcrouch: { n: 2, make: f => mkVlkWolf(f, 'crouch') },
  vlkleap:   { n: 1, make: f => mkVlkWolf(f, 'leap') },
  vlklie:    { n: 2, make: f => mkVlkWolf(f, 'lie') },
  vlkup:     { n: 2, make: f => mkVlkWolf(f, 'up') },
  vlkstump:  { n: 1, make: mkVlkStump },
  vlkknife:  { n: 1, make: mkVlkKnife },
  vlkblade:  { n: 16, make: mkVlkBlade },
  vlkIcon:   { n: 1, make: mkVlkIcon },
  wolf:     { n: 4, make: mkWolf },
  spiritWolf: { n: 4, make: f => mkWolf(f, SPIRIT, R.gold.concat(['#fff6c8']), '#0c1a3a') },
  moonWolf:   { n: 4, make: f => mkWolf(f, MOONW, R.gold.concat(['#fff6c8']), '#160f30') },
  wisp:     { n: 4, make: mkWisp },
  angler:   { n: 4, make: mkAngler },
  rootling: { n: 4, make: f => mkRootling(f, false) },
  hedgehog: { n: 4, make: mkHedgehog },
  salamander: { n: 4, make: mkSalamander },
  brooder: { n: 4, make: f => mkBrooder(f) },
  brooderSquat: { n: 1, make: () => mkBrooder(0, 'squat') },
  emberEgg: { n: 3, make: mkEmberEgg },
  bloater: { n: 4, make: f => mkBloater(f) },
  bloaterSwell: { n: 3, make: f => mkBloater(f, f + 1) },
  hedgehogCurl: { n: 2, make: mkHedgehogCurl },
  squirrel: { n: 4, make: f => mkSquirrel(f) },
  squirrelAim: { n: 1, make: () => mkSquirrel(0, true) },
  sapper: { n: 4, make: f => mkSapper(f) },
  mime: { n: 5, make: mkMime },          // Передразница: 0–1 on the move, 2 her curtsy, 3–4 out of breath
  mole: { n: 5, make: mkMole },          // Слепыш: 0–1 on the move, 2 listening, 3–4 sniffing
  sapperCarry: { n: 4, make: f => mkSapper(f, 'carry') },
  sapperPlant: { n: 2, make: f => mkSapper(f, 'plant') },
  cone: { n: 4, make: mkCone },
  tick:     { n: 4, make: mkTick },
  shewolf:  { n: 6, make: mkShewolf },
  wolfSet:  { n: 2, make: mkWolfSet },
  wolfDown: { n: 2, make: mkWolfDown },
  leopard:  { n: 4, make: mkLeopard },
  blackcat: { n: 4, make: mkBlackcat },
  elk:      { n: 6, make: mkElk },              // Сохатый: 0–1 walking, 2 antlers lowered, 3–4 at the gallop, 5 snorting          // Снежный барс: 0–1 slinking, 2 crouched, 3 in the air
  strider:  { n: 3, make: mkStrider },          // Водомерка: 0 glide, 1 reach, 2 push
  vulture:  { n: 4, make: mkVulture },
  vultureDive: { n: 1, make: mkVultureDive },
  vultureFeed: { n: 2, make: mkVultureFeed },   // Падаль
  carrion:  { n: 2, make: mkCarrion },
  rootlingCast: { n: 2, make: f => mkRootling(f, true) },
  yeti:     { n: 4, make: f => mkYeti(f, false) },
  shieldman: { n: 4, make: f => mkShieldman(f, 0) },
  frostwitch: { n: 4, make: mkFrostwitch },
  trapper: { n: 4, make: mkTrapper },
  shieldmanCracked: { n: 4, make: f => mkShieldman(f, 1) },
  shieldmanBare: { n: 4, make: f => mkShieldman(f, 2) },
  yetiHeave:{ n: 2, make: f => mkYeti(f, true) },
  icegolem: { n: 4, make: f => mkGolem(f, { stone: R.frost, moss: R.snow.slice(1), rune: R.ice, shard: R.ice }) },
  spear:    { n: 1, make: () => mkSpear(false) },
  spearBig: { n: 1, make: () => mkSpear(true) },
  thorns:   { n: 3, make: mkThorns },
  runeMark: { n: 4, make: f => mkRuneMark(f, false) },
  sigilMark: { n: 4, make: f => mkRuneMark(f, true) },
  soulLamp: { n: 4, make: f => mkSoulLamp(f, false) },
  soulLampFire: { n: 4, make: f => mkSoulLamp(f, true) },
  peg: { n: 1, make: () => mkPeg(false) },
  pegGold: { n: 1, make: () => mkPeg(true) },
  prism: { n: 4, make: f => mkPrism(f, false) },
  prismRainbow: { n: 4, make: f => mkPrism(f, true) },
  idol:     { n: 2, make: f => mkIdol(f, false) },
  idolGold: { n: 2, make: f => mkIdol(f, true) },
  pebble:   { n: 1, make: () => mkPebble(false) },
  pebbleLucky: { n: 1, make: () => mkPebble(true) },
  tumble:   { n: 9, make: f => mkTumble(5 + f * 3, false) },   // Перекати-поле: by size, 5 to 29 pixels across the middle
  tumblePale: { n: 9, make: f => mkTumble(5 + f * 3, true) },   // Суховей's
  auger:    { n: 4, make: f => mkAuger(f, false) },   // Гномий бурав: four turns of its thread
  augerEver: { n: 4, make: f => mkAuger(f, true) },   // Вечный бур
  leafHeap: { n: 4, make: mkLeafHeap },   // Метельщица: her heap of leaves, fresh (two), half burnt, ash
  broom:    { n: 3, make: f => mkBroom(f, false) },   // Помело: its head at rest, its twigs dragged up, down
  broomEvo: { n: 3, make: f => mkBroom(f, true) },   // Новая метла
  doll:     { n: 2, make: f => mkDoll(f, false) },   // Восковая кукла: at rest, a pin in it
  dollEvo:  { n: 2, make: f => mkDoll(f, true) },   // Кукловод
  dart:     { n: 1, make: () => mkDart(false) },
  shard:    { n: 6, make: f => mkShard(f % 3, f >= 3) },   // 3–5: Княжна's splinters
  crown:    { n: 2, make: f => mkCrown(f === 1) },
  dartGold: { n: 1, make: () => mkDart(true) },
  gemBlue:  { n: 1, make: () => mkGem(R.blue) },
  gemGreen: { n: 1, make: () => mkGem(R.green) },
  gemRed:   { n: 1, make: () => mkGem(R.red, true) },
  potion:   { n: 1, make: mkPotion },
  starshard:{ n: 1, make: mkStarShard },
  chest:    { n: 1, make: mkChest },
  chestOpen:{ n: 1, make: mkChestOpen },
  chestBig: { n: 1, make: mkChestBig },
  chestBigOpen: { n: 1, make: mkChestBigOpen },
  magnet:   { n: 1, make: mkCompass },
  coin:     { n: 4, make: mkCoin },
  bolt:     { n: 1, make: mkBolt },
  axe:      { n: 1, make: mkAxe },
  hammer:   { n: 1, make: () => mkHammer(false) },
  hammerBig: { n: 1, make: () => mkHammer(true) },
  blade:    { n: 1, make: mkBlade },
  flame:    { n: 3, make: mkFlame },
  meteor:   { n: 2, make: mkMeteor },
  leafG:    { n: 3, make: f => mkLeaf(f, R.green.slice(0, 4)) },
  leafO:    { n: 3, make: f => mkLeaf(f, R.gold) },
  flameP:   { n: 3, make: f => mkFlame(f, R.phoenix.slice(0, 4)) },
  star:     { n: 1, make: mkStar },
  bladeBig: { n: 1, make: mkBladeBig },
  tuft:     { n: 3, make: mkTuft },
  flowerY:  { n: 1, make: () => mkFlower(R.petalY) },
  flowerP:  { n: 1, make: () => mkFlower(R.petalV) },
  flowerW:  { n: 1, make: () => mkFlower(R.petalW) },
  stone:    { n: 2, make: mkStone },
  mushroom: { n: 1, make: mkMushrooms },
  fairyShroom: { n: 2, make: f => mkFairyShroom(f === 0) },
  bogLight:  { n: 6, make: mkBogLight },
  gasPuff:   { n: 1, make: mkGasPuff },
  trophyFang: { n: 1, make: mkTrophyFang },
  bones:    { n: 1, make: mkBones },
  bush:     { n: 1, make: mkBush },
  stump:    { n: 1, make: mkStump },
  patch:    { n: 2, make: mkPatch },
  snowTuft: { n: 3, make: mkSnowTuft },
  iceShard: { n: 1, make: mkIceShard },
  snowRock: { n: 2, make: mkSnowRock },
  pine:     { n: 1, make: mkPine },
  crag:     { n: 2, make: f => mkCrag(f % 2) },
  riftRock: { n: 1, make: mkRiftRock },
  geyserVent: { n: 1, make: mkGeyserVent },
  hotSpring: { n: 1, make: mkHotSpring },
  thunderGrass: { n: 1, make: mkThunderGrass },
  murkBank: { n: 1, make: mkMurk },
  heelShade: { n: 1, make: () => mkHeelShade() },
  ward:     { n: 1, make: () => mkWard() },
  key:      { n: 1, make: () => mkKey() },
  chalk:    { n: 1, make: () => mkChalk() },
  zodStar:  { n: 4, make: mkZodStar },
  cometStar: { n: 4, make: mkCometStar },
  dish: { n: 8, make: mkDish }, chinabit: { n: 6, make: mkChinabit }, clover: { n: 2, make: mkClover },
  depsack: { n: 1, make: mkDepsack }, bindle: { n: 1, make: mkBindle }, verst: { n: 5, make: mkVerst }, verstfall: { n: 3, make: mkVerstFall }, depbub: { n: 4, make: mkDepbub },
  frog: { n: 28, make: mkFrog }, frogcrown: { n: 1, make: mkFrogCrown },
  pilepuff: { n: 12, make: mkPilePuff }, pilebit: { n: 7, make: mkPileBit }, pilebam: { n: 3, make: mkPileBam }, saltpinch: { n: 1, make: mkSaltPinch },
  debtBill: { n: 5, make: mkBill },
  sword:    { n: 2, make: mkSword },
  league:    { n: 2, make: mkLeague },
  lgboot:    { n: 11, make: mkLgBoot },
  lgfoot:    { n: 11, make: mkLgFoot },
  snzfeather: { n: 16, make: mkSneezeFeather },
  snzpuff:   { n: 6, make: mkSneezePuff },
  crane:     { n: 96, make: mkCrane },
  craneshade: { n: 48, make: mkCraneShade },
  kasha:     { n: 2, make: mkKasha },
  kaspot:    { n: 9, make: mkKasPot },
  kaslid:    { n: 4, make: mkKasLid },
  kasbowl:   { n: 3, make: mkKasBowl },
  kasspoon:  { n: 1, make: mkKasSpoon },
  saucer:    { n: 2, make: mkSaucer },
  sauplate:  { n: 1, make: mkSauPlate },
  sauapple:  { n: 24, make: mkSauApple },
  saubite:   { n: 3, make: mkSauBite },
  turnip:    { n: 2, make: mkTurnip },
  turbig:    { n: 7, make: mkTurBig },
  turleaf:   { n: 15, make: mkTurLeaf },
  turfly:    { n: 12, make: mkTurFly },
  turhalf:   { n: 1, make: mkTurHalf },
  turslice:  { n: 1, make: mkTurSlice },
  cloth:     { n: 2, make: mkCloth },
  clothtile: { n: 72, make: mkClothTile },
  clothroll: { n: 72, make: mkClothRoll },
  clothdish: { n: 17, make: mkClothDish },
  clothsack: { n: 6, make: mkClothSack },
  fern:      { n: 2, make: mkFern },
  fernflower: { n: 4, make: mkFernFlower },
  fernfrond: { n: 6, make: mkFernFrond },
  fernbloom: { n: 6, make: mkFernBloom },
  fernpot:   { n: 2, make: mkFernPot },
  salute:    { n: 2, make: mkSalute },
  rocket:    { n: 7, make: mkRocket },
  firebird:  { n: 4, make: mkFirebird },
  kladenets: { n: 9, make: mkKladenets },
  seine:    { n: 2, make: mkSeine },
  mortar:   { n: 2, make: mkMortar },
  mortarTub: { n: 2, make: mkMortarTub },
  mortarBroom: { n: 3, make: mkMortarBroom },
  cache:    { n: 1, make: () => mkCache() },
  charmStone: { n: 4, make: f => mkCharmStone(f) },
  forkStone: { n: 2, make: f => mkForkStone(f) },
  forkSign:  { n: 3, make: f => mkForkSign(f) },
  vein:      { n: 6, make: f => mkVein(f) },
  shaft:     { n: 3, make: f => mkShaft(f) },
  gyreStone: { n: 6, make: f => mkGyreStone(f) },
  mirage:   { n: 2, make: mkMirage },
  flailBall:  { n: 4, make: f => mkFlailBall(f, false) },
  flailBallW: { n: 4, make: f => mkFlailBall(f, true) },
  snowStump:{ n: 1, make: mkSnowStump },
  drift:    { n: 2, make: mkDrift },
  cinder:   { n: 4, make: mkCinder },
  beetle:   { n: 4, make: mkBeetle },
  imp:      { n: 4, make: mkImp },
  ashgolem: { n: 4, make: f => mkGolem(f, { stone: R.ash, moss: R.lava.slice(1), rune: R.lava, shard: R.obsid }) },
  ashTuft:  { n: 3, make: mkAshTuft },
  emberRock:{ n: 2, make: mkEmberRock },
  obsidian: { n: 1, make: mkObsidian },
  charStump:{ n: 1, make: mkCharStump },
  lavaPool: { n: 2, make: mkLavaPool },
  lantern:  { n: 4, make: mkLantern },
  icelamp:  { n: 4, make: mkIceLamp },
  brazier:  { n: 4, make: mkBrazier },
  watchHearth: { n: 1, make: mkWatchHearth },
  watchFlame: { n: 12, make: mkWatchFlame },
  watchFire: { n: 1, make: mkWatchFire },
  sailBoat: { n: 3, make: mkSailBoat },
  sailIcon: { n: 1, make: () => mkSailBoat(1) },   // under sail: for the bestiary and the achievement badge
  plough:   { n: 2, make: mkPlough },
  lowSun:   { n: 2, make: mkLowSun },
  mudling:  { n: 4, make: mkMudling },
  gnat:     { n: 4, make: mkGnat },
  firemoth: { n: 3, make: f => mkFiremoth(f) },   // Огнёвка
  firemothLit: { n: 3, make: f => mkFiremoth(f, true) },
  kikimora: { n: 4, make: f => mkKikimora(f, false) },
  kikimoraHeave: { n: 1, make: () => mkKikimora(0, true) },
  beaver: { n: 4, make: f => mkBeaver(f, false) },
  beaverSlap: { n: 1, make: () => mkBeaver(0, true) },
  damLog: { n: 2, make: v => mkDamLog(v) },
  stake: { n: 6, make: v => mkStake(v, false) },   // Частокол
  stakeHot: { n: 6, make: v => mkStake(v, true) },   // Калёный острог
  yokeBeam: { n: 1, make: mkYokeBeam },
  pail:     { n: 2, make: mkPail },
  quilter:  { n: 6, make: mkQuilter },
  gusliar:  { n: 6, make: mkGusliar },
  bead: { n: 24, make: mkBead },   // Стеклянные бусы: six colours by four turns
  spud:    { n: 24, make: mkSpud },   // «Горячая картошка»
  spudbit: { n: 3, make: mkSpudbit },
  thimble: { n: 4, make: mkThimble },   // Элита-напёрсточница
  thbfist: { n: 16, make: mkThbfist },
  mitten: { n: 24, make: mkMitten },   // Рукавичка
  mithand: { n: 32, make: mkMithand },
  pyt: { n: 16, make: mkPyt },   // Неразменный пятак
  clew: { n: 40, make: mkClew },   // Клубок-путеводник
  combtree: { n: 12, make: mkCombtree }, combfly: { n: 8, make: mkCombfly }, combberry: { n: 3, make: mkCombberry },   // Гребень Яги
  nightcap: { n: 6, make: mkNightcap }, dreamherb: { n: 3, make: mkDreamherb },   // Сон-трава
  zmeyka: { n: 6, make: mkZmeyka }, zmeylink: { n: 12, make: mkZmeylink }, zmeyhead: { n: 16, make: mkZmeyhead },   // Змеёвка, and the little snake she turns into
  teller: { n: 6, make: mkTeller },   // Сказочница
  talewolf: { n: 3, make: mkTalewolf }, taleowl: { n: 3, make: mkTaleowl }, talehare: { n: 4, make: mkTalehare },   // …the beasts her hands throw
  quiltPile: { n: 5, make: mkQuiltPile },
  glazier:  { n: 6, make: mkGlazier },
  glassStand: { n: 12, make: mkGlassStand },   // Зеркальщица: a mirror she has set down, whole, cracked, cracked through
  goat: { n: 11, make: mkGoat },   // Коза-дереза
  bayun: { n: 14, make: mkBayun },   // Кот учёный
  kitovras: { n: 12, make: mkKitovras }, pavplank: { n: 72, make: mkPavplank }, pavshoe: { n: 2, make: mkPavshoe },   // Китоврас
  bynlink: { n: 16, make: mkBynlink },
  bynnote: { n: 6, make: mkBynnote },
  bynword: { n: 5, make: mkBynword },
  toyman: { n: 6, make: mkToyman }, clacktoy: { n: 5, make: f => mkClack(1, (f - 2) / 2) }, clackbig: { n: 5, make: f => mkClack(1.8, (f - 2) / 2) },   // Игрушечник and his hammering toy
  bow: { n: 128, make: mkBow }, bowarrow: { n: 48, make: mkBowArrow }, bowstuck: { n: 6, make: mkBowStuck },   // Тугой лук and Верная стрела
  grdpin: { n: 18, make: mkGrdPin }, grdbat: { n: 32, make: mkGrdBat },   // Городки and Чистая игра
  domino: { n: 90, make: mkDomino },   // Каменное домино and Хрустальное домино
  kubar: { n: 80, make: mkKubar }, kubarlie: { n: 8, make: mkKubarLie },   // Кубарь and Спящий кубарь
  snakeseg: { n: 42, make: mkSnakeSeg }, snakehead: { n: 64, make: mkSnakeHead },   // Золотой полоз and Змеиный царь
  luchina: { n: 12, make: mkLuchina },   // Лучина (0 the ember, 1–5 alight) and Театр теней's candlestick (6 snuffed, 7–11 alight)
  shadeface: { n: 3, make: mkShadeface },   // …the face burning in a living shadow: grinning, gaping, as it bites
  gusli: { n: 6, make: mkGusli },   // Гусли-самогуды (0–2) and Дым коромыслом (3–5): silent, and the strings ringing by turns
  sewKnot: { n: 4, make: mkSewKnot },   // Портновская игла: the knot tied over the heap (0–1 red, 2–3 Шито-крыто's; the even ones as they burst)
  hare: { n: 10, make: mkHare },   // Солнечный зайчик
  weasel: { n: 6, make: mkWeasel },   // Свисток ласки
  trap: { n: 4, make: mkTrap },   // Волчий капкан; frames 2–3 old ones («Забытые капканы»)
  millstone: { n: 4, make: v => mkMillstone(v) },
  pendBlade: { n: 2, make: v => mkPendBlade(v) },
  orgpipe:   { n: 10, make: mkOrgPipe },   // Хрустальный орган: a pipe silent and singing, five of them; its notes and the golden one; its picture
  orgnote:   { n: 6, make: mkOrgNote },
  orgIcon:   { n: 1, make: mkOrgIcon },
  gatewall:  { n: 2, make: mkGateWall },   // Ворота заставы: the wall and its tower, cracked; the portcullis; a torch; its picture
  grate:     { n: 1, make: mkGrate },
  gatefire:  { n: 4, make: mkGateFire },
  gateshield: { n: 2, make: mkGateShield },
  gateIcon:  { n: 1, make: mkGateIcon },
  ringer: { n: 4, make: f => mkRinger(f, false) },
  ringerTell: { n: 1, make: () => mkRinger(0, true) },
  blower: { n: 4, make: f => mkBlower(f) },
  blowerTell: { n: 1, make: () => mkBlower(0, 'tell') },
  blowerBlow: { n: 1, make: () => mkBlower(0, 'blow') },
  lensman: { n: 4, make: f => mkLensman(f) },
  lensmanSet: { n: 2, make: f => mkLensman(f, 'set') },
  camel: { n: 4, make: f => mkCamel(f) },   // Призрачный караван
  bellows: { n: 4, make: f => mkBellows(f) },   // Горнодув
  bellowsSet: { n: 2, make: f => mkBellows(f, 'set') },
  camelPack: { n: 3, make: f => mkCaravanPack(f) },
  toad:     { n: 4, make: mkToad },             // 0 sit, 1 crouch, 2 leap, 3 land
  drowned:  { n: 4, make: mkDrowned },
  boggolem: { n: 4, make: f => mkGolem(f, { stone: R.peat, moss: R.weed.slice(1), rune: R.marshL, shard: R.bark }) },
  reed:     { n: 3, make: mkReed },
  bogTuft:  { n: 3, make: mkBogTuft },
  cattail:  { n: 1, make: mkCattail },
  mossRock: { n: 2, make: mkMossRock },
  snag:     { n: 1, make: mkSnag },
  mire:     { n: 2, make: mkMire },
  lily:     { n: 2, make: mkLily },
  bogLamp:  { n: 4, make: mkBogLamp },
  mimic:    { n: 4, make: f => mkMimic(mkLantern, 'lantern', f) },
  mimic_lantern: { n: 4, make: f => mkMimic(mkLantern, 'lantern', f) },
  mimic_icelamp: { n: 4, make: f => mkMimic(mkIceLamp, 'icelamp', f) },
  mimic_brazier: { n: 4, make: f => mkMimic(mkBrazier, 'brazier', f) },
  mimic_bogLamp: { n: 4, make: f => mkMimic(mkBogLamp, 'bogLamp', f) },
  mimic_censer: { n: 4, make: f => mkMimic(mkCenser, 'censer', f) },
  censer:    { n: 4, make: mkCenser },
  sandling:  { n: 4, make: mkSandling },
  scorpion:  { n: 4, make: mkScorpion },
  scorpionSting: { n: 2, make: f => mkScorpion(f, 1) },
  sandgolem: { n: 4, make: f => mkGolem(f, { stone: R.ochre, moss: DUNE.slice(1), rune: TURQ, shard: R.ochre }) },
  vole:      { n: 4, make: mkVole },
  carpet:    { n: 7, make: mkCarpet },
  locust:    { n: 3, make: f => mkLocust(f) },
  locustDark: { n: 2, make: f => mkLocust(f, LOC_DARK, true) },
  locustFly: { n: 4, make: mkLocustFly },
  vanka: { n: 33, make: mkVanka },
  matry: { n: 3, make: mkMatry },
  lapbat: { n: 16, make: mkLapBat }, lapball: { n: 8, make: mkLapBall },
  grief: { n: 12, make: mkGrief },
  aptheart: { n: 3, make: mkAptHeart }, aptspark: { n: 12, make: mkAptSpark },
  folkdoor: { n: 8, make: mkDoor }, doorvoid: { n: 8, make: mkDoorVoid },
  goose: { n: 4, make: f => mkGoose('walk', f, false) },
  gooseRush: { n: 2, make: f => mkGoose('rush', f, false) },
  gooseFlap: { n: 2, make: f => mkGoose('flap', f, false) },
  gooseRest: { n: 2, make: f => mkGoose('rest', f, false) },
  gander: { n: 4, make: f => mkGoose('walk', f, true) },
  ganderRush: { n: 2, make: f => mkGoose('rush', f, true) },
  ganderFlap: { n: 2, make: f => mkGoose('flap', f, true) },
  ganderRest: { n: 2, make: f => mkGoose('rest', f, true) },
  rook:      { n: 4, make: mkRook },
  sheafman:  { n: 4, make: mkSheafman },
  scarecrow: { n: 4, make: mkScarecrow },
  harvester: { n: 9, make: mkHarvester },
  serp:      { n: 4, make: mkSerp },
  heron: { n: 6, make: mkHeron },
  strawgolem: { n: 4, make: mkStrawGolem },
  ryeTuft:   { n: 3, make: mkRyeTuft },
  cornflower: { n: 1, make: () => mkFlower(['#1a2a7a', '#3a5ad6', '#8ab0ff']) },
  poppy:     { n: 1, make: mkPoppy },
  sheaf:     { n: 1, make: mkSheaf },
  rick:      { n: 3, make: mkRick },
  samovar:   { n: 4, make: mkSamovar },
  anvAnvil:  { n: 1, make: mkAnvAnvil },
  anvBar:    { n: 20, make: mkAnvBar },
  anvKey:    { n: 1, make: mkAnvKey },
  anvHammer: { n: 7, make: mkAnvHammer },
  anvIcon:   { n: 1, make: mkAnvIcon },
  sawPlank:  { n: 1, make: mkSawPlank },
  sawLog:    { n: 1, make: mkSawLog },
  sawArrow:  { n: 1, make: mkSawArrow },
  sawIcon:   { n: 1, make: mkSawIcon },
  dregg:     { n: 4, make: mkDregg },
  dreggNest: { n: 2, make: mkDreggNest },
  drakeling: { n: 6, make: mkDrakeling },
  snowmanS:  { n: 4, make: mkSnowman(0) },
  snowmanM:  { n: 4, make: mkSnowman(1) },
  snowmanL:  { n: 4, make: mkSnowman(2) },
  cuckoo:    { n: 4, make: mkCuckoo },
  hat:       { n: 4, make: mkHat },
  swnmaid:   { n: 12, make: mkSwnMaid }, swnfrog: { n: 4, make: mkSwnFrog }, swnpad: { n: 2, make: mkSwnPad }, swnarrow: { n: 3, make: mkSwnArrow },   // Царевна-лягушка
  swnwant:   { n: 1, make: mkSwnWant }, swnsign: { n: 4, make: mkSwnSign }, swnicon: { n: 1, make: mkSwnIcon }, swan: { n: 64, make: mkSwan }, swanshade: { n: 32, make: mkSwanShade },
  sundew:    { n: 1, make: mkSundew },
  sundewBase: { n: 2, make: mkSundewBase },
  sundewHead: { n: 8, make: mkSundewHead },
  deadtree:  { n: 5, make: mkDeadTree },
  fence:     { n: 1, make: mkFence },
  furrow:    { n: 2, make: mkFurrow },
  ripple:    { n: 2, make: mkRipple },
  sandRock:  { n: 2, make: mkSandRock },
  statue:    { n: 2, make: mkStatue },
  face:      { n: 3, make: mkFace },
  pillar:    { n: 1, make: mkPillar },
  hornSkull: { n: 1, make: mkHornSkull },
  dryBush:   { n: 2, make: mkDryBush },
  urn:       { n: 1, make: mkUrn },
  duneShade: { n: 2, make: mkDuneShade },
  barkhan:   { n: 6, make: mkBarkhan },
  barkhanIcon: { n: 1, make: mkBarkhanIcon },
  stove:     { n: 96, make: mkStove },   // Печь-погорелица
  loaf:      { n: 1, make: mkLoaf },
  stovecoal: { n: 4, make: mkStoveCoal },
  hut:       { n: 48, make: mkHut },
  hutIcon:   { n: 1, make: mkHutIcon },
  pie:       { n: 1, make: mkPie },
  altarDais:  { n: 2, make: mkAltarDais },
  altarStone: { n: 2, make: mkAltarStone },
  trader:   { n: 2, make: mkTrader },
  altarGem:   { n: 2, make: mkAltarGem },
  scroll:   { n: 1, make: mkScroll },
  sickle:   { n: 1, make: mkSickle },
  sickleBig:{ n: 1, make: mkSickleBig },
  disc:     { n: 4, make: f => mkDisc('disc', f) },
  discBig:  { n: 4, make: f => mkDisc('discBig', f) },
  discPearl:{ n: 4, make: f => mkDisc('discPearl', f) },
  freeze:   { n: 1, make: mkFreeze },
  drum:     { n: 1, make: mkDrum },
  flies:    { n: 2, make: mkFlies },
};
// Знамения: each omen is a round piece of night sky in a thin gold rim, with its sign on it
const OMEN_SKY = ['#120c2c', '#1f1648', '#2e2266', '#43338c'];
// Охотничий азарт's trophy: a curved fang on a red cord, flying from a felled elite to the hero
function mkTrophyFang() {
  const p = PF.create(9, 12);
  for (let y = 3; y <= 11; y++) {
    const q = (y - 3) / 8, x = 3 + Math.round(2.6 * q * q), w = Math.max(0, Math.round(1.6 * (1 - q)));
    for (let dx = -w; dx <= w; dx++) PF.px(p, x + dx, y, dx === -w ? R.bone[2] : dx === w ? R.bone[4] : R.bone[3]);
  }
  for (const [x, y] of [[1, 2], [2, 1], [3, 1], [4, 1], [5, 2]]) PF.px(p, x, y, R.red[3]);   // the cord's loop
  PF.px(p, 3, 2, R.red[1]);
  return PF.outline(p, { color: '#241410' });
}
function omenSky(p) {
  PF.ellipse(p, 8, 8, 7.4, 7.4, R.gold.slice(0, 3), { rim: false, bias: 0.5 });
  PF.ellipse(p, 8, 8, 6.4, 6.4, OMEN_SKY, { bias: 0.6, rim: false });
  for (const [x, y] of [[4, 5], [11, 3], [12, 10], [3, 10]]) PF.px(p, x, y, '#8d7fd0');
}
Object.assign(ICON_MAKERS, {
  iOmenReap: p => { omenSky(p);   // a burst: eight rays round a pale heart
    PF.poly(p, starPts(8, 8, 5.2, 1.8, 8, -Math.PI / 2), R.arcane.slice(1), { bias: 0.35, rim: false });
    PF.ellipse(p, 8, 8, 1.6, 1.6, R.arcane.slice(3), { rim: false }); },
  iOmenDew: p => { omenSky(p);   // a drop of dew
    PF.ellipse(p, 8, 9.5, 3.2, 3.2, R.ice, { bias: 0.4 }); PF.poly(p, [[5.2, 8.6], [8, 3], [10.8, 8.6]], R.ice, { flat: 0.6, rim: false });
    PF.px(p, 7, 9, R.ice[4]); PF.px(p, 7, 8, R.ice[3]); },
  iOmenStorm: p => { omenSky(p);   // a bolt from a small cloud
    PF.ellipse(p, 6.5, 4.6, 2.6, 1.5, R.robe.slice(1), { bias: 0.4, rim: false }); PF.ellipse(p, 9.2, 4.3, 2, 1.4, R.robe.slice(1), { bias: 0.4, rim: false });
    PF.poly(p, [[8.2, 5.2], [5, 9.8], [7.6, 9.8], [5.8, 13.6], [11.4, 8], [8.8, 8], [10.6, 5.2]], ['#a8691a', '#eaa92e', '#ffe48a', '#fff6c8'], { bias: 0.7 });
    PF.line(p, 9.5, 6, 7.5, 9, '#ffffff'); },
  iOmenCoin: p => { omenSky(p);   // one heavy coin
    PF.ellipse(p, 8, 8, 4, 4, R.gold, { bias: 0.4 }); PF.ellipse(p, 8, 8, 2.4, 2.4, R.gold.slice(1, 3), { rim: false, flat: 0.6 });
    PF.line(p, 8, 6.5, 8, 9.5, R.gold[3]); },
  iOmenSteel: p => { omenSky(p);   // a steel plate shield
    PF.poly(p, [[4.5, 4.5], [11.5, 4.5], [11.5, 8.5], [8, 12.5], [4.5, 8.5]], R.steel, { vShade: 0.8 });
    PF.line(p, 8, 5, 8, 11.5, R.steel[1]); PF.px(p, 6, 6, R.steel[4]); },
  iOmenDusk: p => { omenSky(p);   // the sun half under the edge of the world
    PF.ellipse(p, 8, 10, 4.2, 4.2, R.fire.slice(1), { bias: 0.35, rim: false, clip: (x, y) => y < 10 });
    PF.line(p, 2.5, 10, 13.5, 10, R.fire[4]); PF.line(p, 4, 11.5, 12, 11.5, R.fire[2]); },
  iOmenWrath: p => { omenSky(p);   // a red flame
    PF.ellipse(p, 8, 10, 3.6, 3.2, R.red.slice(1), { bias: 0.5, rim: false });
    PF.poly(p, [[4.5, 9.5], [6.5, 6], [8.2, 2.6], [9.2, 6], [11.5, 9.5]], R.red.slice(1), { flat: 0.6, rim: false });
    PF.ellipse(p, 8, 10.6, 1.9, 2.1, R.red.slice(3), { rim: false }); PF.px(p, 8, 8, R.red[3]); },
  iOmenMoons: p => { omenSky(p);   // two crescent moons, a pale one and a violet one
    crescent(p, 6.6, 7, 4.4, MOON, 0.62); crescent(p, 10.6, 10.2, 2.9, R.arcane.slice(2), 0.6); },
  iOmenGleam: p => { omenSky(p);   // Зарница: a cloud bank lit from within over dark hills, a small gold «level up» chevron above
    const inSky = (x, y) => (x - 8) ** 2 + (y - 8) ** 2 < 6.2 ** 2;
    PF.ellipse(p, 8, 9.4, 5.8, 2.9, R.ice.slice(1), { bias: 0.3, rim: false, clip: inSky });
    PF.ellipse(p, 8, 9.2, 3.4, 1.5, ['#d8f0ff', '#ffffff'], { rim: false });
    PF.line(p, 4.6, 9.6, 6.4, 8.6, '#ffffff'); PF.line(p, 9.6, 8.6, 11.6, 9.8, '#ffffff');
    PF.poly(p, [[1.5, 12.4], [4.5, 10.8], [7, 12], [10, 10.6], [14.5, 12.2], [14.5, 15], [1.5, 15]], OMEN_SKY.slice(0, 2), { rim: false, clip: inSky });
    PF.line(p, 5.6, 5.6, 8, 3.2, R.gold[3]); PF.line(p, 8, 3.2, 10.4, 5.6, R.gold[3]); PF.px(p, 8, 3, R.gold[4] || '#fff6c8'); },
  iOmenLull: p => { omenSky(p);   // Затишье: a crescent over still water, its reflection lying unbroken below
    const inSky = (x, y) => (x - 8) ** 2 + (y - 8) ** 2 < 6.2 ** 2;
    crescent(p, 8.4, 5.4, 2.8, MOON, 0.62);
    PF.ellipse(p, 8, 12.4, 7, 3.4, ['#1a2452', '#243672', '#30488e'], { rim: false, clip: (x, y) => inSky(x, y) && y >= 9.5 });
    PF.line(p, 2.6, 9.6, 13.4, 9.6, '#a8c8ff');
    for (const [x, y] of [[7, 10.8], [8, 10.8], [9, 11], [7.4, 12.2], [8.6, 12.2], [8, 13.4]]) PF.px(p, x, y, '#d8e6ff'); },
  iOmenBeast: p => { omenSky(p);   // Загнанный зверь: three claw marks torn down the night sky, the middle one longest
    for (const [x0, from, to] of [[7, 4, 9], [11, 3, 12], [15, 6, 12]])
      for (let y = from; y <= to; y++) {
        const x = x0 - Math.floor(y / 2), mid = Math.abs(y - (from + to) / 2) / ((to - from) / 2);   // 0 in the middle, 1 at the ends
        PF.px(p, x + 1, y, R.red[mid < 0.9 ? 1 : 0]);   // the dark depth of the tear
        PF.px(p, x, y, mid < 0.35 ? R.red[4] : mid < 0.8 ? R.red[3] : R.red[2]);
      } },
  iOmenHunt: p => { omenSky(p);   // Охотничий азарт: an elite's gold crown on the night sky, shot through by a hunter's arrow
    for (let x = 4; x <= 12; x++) for (let y = 8; y <= 10; y++) PF.px(p, x, y, y === 8 ? R.gold[4] : y === 9 ? R.gold[3] : R.gold[2]);   // the band
    for (const cx of [4, 8, 12]) for (let k = 0; k < 4; k++) { PF.px(p, cx, 7 - k, k < 3 ? R.gold[3] : R.gold[4]); if (k < 2) { PF.px(p, cx - 1, 7 - k, R.gold[2]); PF.px(p, cx + 1, 7 - k, R.gold[3]); } }   // three points
    PF.px(p, 8, 9, R.red[3]); PF.px(p, 6, 9, '#7fd8e8'); PF.px(p, 10, 9, '#7fd8e8');   // its gems
    for (let i = 0; i <= 10; i++) { const x = 2 + i, y = 13 - i; if (i < 3) { PF.px(p, x, y, R.red[3]); PF.px(p, x, y - 1, R.red[2]); PF.px(p, x + 1, y, R.red[2]); } else if (i < 9) PF.px(p, x, y, R.wood ? R.wood[3] : '#a07040'); }   // the arrow: fletching, shaft
    PF.px(p, 11, 4, '#e8eef4'); PF.px(p, 12, 3, '#ffffff'); PF.px(p, 11, 3, '#b8c4d0'); PF.px(p, 12, 4, '#b8c4d0'); },   // and its head
  iOmenPoise: p => { omenSky(p);   // Без царапины: a clean upright blade in a ring of sparks, most of them lit gold, the last few still dark
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + i / 8 * Math.PI * 2, x = Math.round(8 + Math.cos(a) * 4.8), y = Math.round(8 + Math.sin(a) * 4.8);
      PF.px(p, x, y, i < 5 ? '#ffe070' : '#5c5294');
    }
    for (let y = 4; y <= 8; y++) { PF.px(p, 8, y, '#ffffff'); if (y > 4) PF.px(p, 9, y, R.steel[2]); }   // the blade
    PF.line(p, 6, 9, 11, 9, R.gold[3]); PF.px(p, 6, 9, R.gold[2]); PF.px(p, 11, 9, R.gold[2]);   // the guard
    PF.px(p, 8, 10, '#8a5a32'); PF.px(p, 9, 10, '#5a3820');   // the grip
    PF.px(p, 8, 11, R.gold[3]); PF.px(p, 9, 11, R.gold[2]); },   // and its pommel
  iOmenThick: p => { omenSky(p);   // В гуще: a crowd's red eyes closing in on a bright ember, an orange gauge arc lit over half of it
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i / 10 * Math.PI * 2, x = Math.round(8 + Math.cos(a) * 5.4), y = Math.round(8 + Math.sin(a) * 5.4);
      PF.px(p, x, y, i < 6 ? '#ff9a3c' : '#4a3a80');   // the gauge
    }
    for (const [x, y] of [[5, 6], [11, 6], [5, 10], [11, 10], [8, 4], [8, 12]]) { PF.px(p, x, y, '#ff4a3a'); }   // the eyes pressing in
    PF.poly(p, starPts(8, 8, 2.6, 1, 4, 0), R.gold.slice(1), { bias: 0.35, rim: false });
    PF.px(p, 8, 8, '#ffffff'); },
  iOmenRush: p => { omenSky(p);   // Разбег: a gold double chevron racing to the right, three streaks of wind trailing behind it, dust kicked up below
    for (const [x0, x1, y, c] of [[2, 6, 6, '#5c6cae'], [3, 7, 8, '#a8c8ff'], [2, 6, 10, '#5c6cae']]) for (let x = x0; x <= x1; x++) PF.px(p, x, y, x === x1 ? '#e4f0ff' : c);
    for (const [ox, hi, lo] of [[7, R.gold[3], R.gold[2]], [10, '#fff2b0', R.gold[3]]])
      for (let k = 0; k <= 3; k++) { PF.px(p, ox + k, 5 + k, hi); PF.px(p, ox + k, 11 - k, lo); }
    PF.px(p, 13, 8, '#ffffff');
    for (const [x, y] of [[3, 12], [5, 13], [4, 12]]) PF.px(p, x, y, '#8a7a9e'); },
  iOmenLamps: p => { omenSky(p);   // Свет фонарей: a gold lantern, its flame white-hot, light running out from it in dots
    for (const [x, y] of [[2, 8], [14, 8], [4, 4], [12, 4], [4, 12], [12, 12]]) PF.px(p, x, y, x === 2 || x === 14 ? '#fff2b0' : '#e0b860');
    PF.px(p, 8, 2, R.gold[2]); PF.px(p, 7, 3, R.gold[1]); PF.px(p, 9, 3, R.gold[1]);   // the ring it hangs by
    for (let x = 6; x <= 10; x++) PF.px(p, x, 4, R.gold[1]);
    for (let x = 5; x <= 11; x++) { PF.px(p, x, 5, R.gold[2]); PF.px(p, x, 11, R.gold[2]); }   // the cap and the foot
    for (let x = 6; x <= 10; x++) PF.px(p, x, 12, R.gold[1]);
    for (let y = 6; y <= 10; y++) { PF.px(p, 6, y, R.gold[1]); PF.px(p, 10, y, R.gold[1]); for (let x = 7; x <= 9; x++) PF.px(p, x, y, y < 8 ? '#ffd27a' : '#ffb347'); }
    PF.px(p, 8, 7, '#fff2b0'); PF.px(p, 8, 8, '#ffffff'); PF.px(p, 8, 9, '#ffe48a'); },
  iOmenUmbra: p => { omenSky(p);   // Тень по пятам: a gold figure striding right, its black shade (one pale eye) a step behind on the same way
    const FIG = [[1, 0], [2, 0], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3], [1, 4], [2, 4],
      [0, 5], [3, 5], [0, 6], [3, 6], [0, 7], [4, 7]];   // head, shoulders and arms, body, legs, the front foot forward
    const fig = (ox, oy, c, lit) => { for (const [x, y] of FIG) PF.px(p, ox + x, oy + y, x >= 2 && lit ? lit : c); };
    for (const [x, c] of [[3, '#4a3a80'], [5, '#5c4c96'], [7, '#7a64b8']]) PF.px(p, x, 12, c);   // the way they walk
    fig(3, 5, '#0c0616'); PF.px(p, 5, 5, '#d8c0ff');   // the shade, its eye a pale spark
    fig(8, 3, R.gold[2], R.gold[3]); PF.px(p, 10, 3, '#fff2b0'); },
  iOmenPlace: p => { omenSky(p);   // Место силы: a golden ring lying flat on the ground, a shaft of light coming down into it, motes rising
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; PF.px(p, Math.round(8 + Math.cos(a) * 4.6), Math.round(11 + Math.sin(a) * 2), Math.sin(a) > 0 ? R.gold[3] : R.gold[2]); }
    for (let y = 3; y <= 10; y++) for (let x = 7; x <= 9; x++) PF.px(p, x, y, x === 8 ? (y < 6 ? '#ffffff' : '#fff2b0') : y < 7 ? '#ffe9a0' : '#e0b860');
    for (const [x, y] of [[5, 8], [11, 7], [6, 5], [10, 4]]) PF.px(p, x, y, '#fff6c8');
    PF.px(p, 4, 11, '#ffffff'); PF.px(p, 12, 11, '#ffffff'); },
  iOmenRime: p => { omenSky(p);   // Иней: a six-armed snowflake on the night sky in a pale ring of frost
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; PF.px(p, Math.round(8 + Math.cos(a) * 5.6), Math.round(8 + Math.sin(a) * 5.6), i % 2 ? '#9fd4f8' : '#e4f6ff'); }
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + i / 6 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      for (let d = 1; d <= 4; d++) PF.px(p, Math.round(8 + c * d), Math.round(8 + sn * d), d < 4 ? '#ffffff' : '#bfe6ff');
      const bx = 8 + c * 2.6, by = 8 + sn * 2.6;   // a pair of barbs on each arm
      PF.px(p, Math.round(bx + Math.cos(a + 1.2) * 1.2), Math.round(by + Math.sin(a + 1.2) * 1.2), '#9fd4f8');
      PF.px(p, Math.round(bx + Math.cos(a - 1.2) * 1.2), Math.round(by + Math.sin(a - 1.2) * 1.2), '#9fd4f8');
    }
    PF.px(p, 8, 8, '#ffffff'); },
  iOmenStrew: p => { omenSky(p);   // Россыпь: crystals scattered low on the ground, the middle one flaring in a white four-point burst
    const gem = (x, y, c) => { PF.px(p, x, y - 1, c[2]); PF.px(p, x - 1, y, c[1]); PF.px(p, x, y, c[2]); PF.px(p, x + 1, y, c[0]); PF.px(p, x, y + 1, c[0]); };
    gem(4, 11, ['#2a6fd0', '#93d2ff', '#eaf6ff']); gem(12, 11, ['#2e9a3a', '#8af06c', '#e8ffd8']);
    for (let d = 1; d <= 4; d++) { const c = d < 3 ? '#ffffff' : '#fff2b0'; PF.px(p, 8, 8 - d, c); PF.px(p, 8 - d, 8, c); PF.px(p, 8 + d, 8, c); if (d < 3) PF.px(p, 8, 8 + d, c); }
    for (const [x, y] of [[6, 6], [10, 6], [6, 10], [10, 10]]) PF.px(p, x, y, '#ffd8d0');
    PF.px(p, 8, 8, '#ffffff'); PF.px(p, 8, 10, '#ff6e5e'); PF.px(p, 7, 11, '#b0302a'); PF.px(p, 8, 11, '#ff6e5e'); PF.px(p, 9, 11, '#b0302a'); PF.px(p, 8, 12, '#b0302a'); },
  iOmenZodiac: p => { omenSky(p);   // Созвездие: five stars joined by a thread of light
    const P = [[3, 9], [6, 4], [11, 5], [12, 10], [8, 12]];
    P.forEach(([x, y], i) => { const [x2, y2] = P[(i + 1) % 5]; PF.line(p, x, y, x2, y2, i === 4 ? '#4a66b8' : '#7fa4ee'); });
    for (const [x, y] of P) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) PF.px(p, x + dx, y + dy, '#a9cdff'); PF.px(p, x, y, '#ffffff'); } },
  iOmenComet: p => { omenSky(p);   // Хвостатая звезда: a star flying up to the left, her tail streaming down behind her in three ribbons
    for (const [x0, y0, x1, y1, c] of [[7, 8, 13, 10, '#4a78e0'], [6, 9, 9, 14, '#4a78e0'], [7, 9, 12, 13, '#8fc4ff'], [7, 8, 12, 12, '#d8f0ff'], [6, 8, 11, 13, '#5a8cf0']]) PF.line(p, x0, y0, x1, y1, c);
    PF.poly(p, starPts(5.6, 6, 3.9, 1.7, 5, -Math.PI / 2), ['#5a8cf0', '#a8d8ff', '#ffffff'], { bias: 0.6, rim: false });
    for (const [x, y] of [[5, 5], [5, 6], [6, 6]]) PF.px(p, x, y, '#ffe08a');
    PF.px(p, 13, 12, '#ffffff'); PF.px(p, 10, 14, '#ffffff'); },
  iOmenFork: p => { omenSky(p);   // Распутье: a rune stone, three roads running up and out from it: red, gold, green
    for (const [x0, y0, x1, y1, c, d] of [[7, 10, 3, 5, '#e84a3a', '#8a2020'], [8, 9, 8, 3, '#ffd24a', '#96681a'], [9, 10, 13, 5, '#5ad86a', '#1f6a34']]) { PF.line(p, x0 - 1, y0, x1 - 1, y1, d); PF.line(p, x0, y0, x1, y1, c); PF.px(p, x1, y1 - 1, '#ffffff'); }
    PF.poly(p, [[4.6, 14.4], [4.8, 10], [6.8, 7], [9.8, 7.2], [11.4, 10.4], [11.6, 14.4]], R.stone.slice(2, 5), { bias: 0.4, sideShade: 0.5 });
    for (const [x, y, c] of [[7, 9, 0], [9, 9, 0], [7, 11, 1], [8, 11, 1], [9, 11, 1], [7, 13, 2], [9, 13, 2]]) PF.px(p, x, y, ['#c02a20', '#a86a10', '#1f7a3a'][c]); },
  iOmenSneeze: p => { omenSky(p);   // Чих к правде: a white feather over a red nose, puffs of a sneeze flying from it
    const M = ['.......kkk.', '.....kkWWk.', '....kWWWgk.', '...kWWgWk..', '..kWWgWk...', '..kWgWk....', '..kgkk.....', '.kgk.......', '.kk........'], C = { W: '#ffffff', g: '#7fc4c8', k: '#140e28' };
    M.forEach((L, y) => [...L].forEach((c, x) => { if (C[c]) PF.px(p, x + 3, y + 2, C[c]); }));
    PF.ellipse(p, 5, 11.4, 2.3, 2.1, ['#8a1c24', '#e0413a', '#ff8a70'], { bias: 0.6, rim: false }); PF.px(p, 4, 10, '#ffd8c8');
    for (const [x, y, c] of [[9, 11, '#ffffff'], [10, 11, '#c4f0e6'], [9, 12, '#c4f0e6'], [12, 10, '#ffffff'], [12, 12, '#ffffff'], [10, 14, '#ffffff'], [13, 11, '#7fc4c8'], [11, 13, '#7fc4c8']]) PF.px(p, x, y, c); },
  iOmenCrane: p => { omenSky(p);   // Журавлиный клин: a white crane with raised wings flies past a gold moon
    PF.ellipse(p, 10.5, 5.5, 2.8, 2.8, R.gold.slice(2, 5), { bias: 0.6, rim: false });
    const C = { W: '#ffffff', g: '#b4c2e2', k: '#4a4e70', r: '#ff4a3e', y: '#ffd45a' }, M = ['...kk.......', '...kkk......', '...gWk......', '....WWg..r..', '....gWWWWWy.', '.kkgWWWg....', '....gWW.....', '....kk......'];
    const at = f => M.forEach((L, y) => [...L].forEach((c, x) => { if (C[c]) f(x + 2, y + 4, C[c]); }));
    at((x, y) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + a > 2 && x + a < 13) PF.px(p, x + a, y + b, '#140e28'); }); at((x, y, c) => PF.px(p, x, y, c)); },
  iOmenDepart: p => { omenSky(p);   // Присядем на дорожку: a striped milestone in the night, a red bundle at its foot
    for (let y = 3; y <= 14; y++) for (let x = 9; x <= 11; x++) PF.px(p, x, y, Math.floor((y + x) / 2) % 2 ? (x > 10 ? '#b8c0dc' : '#ffffff') : '#1c1828');
    PF.px(p, 10, 2, '#e04038'); PF.px(p, 9, 3, '#e04038'); PF.px(p, 10, 3, '#ff8a6a'); PF.px(p, 11, 3, '#a81f2c');
    PF.ellipse(p, 5.6, 11.6, 3.4, 2.8, KNAP, { bias: 0.55 }); PF.px(p, 4, 8, KNAP[3]); PF.px(p, 7, 8, KNAP[3]); PF.px(p, 5, 9, KNAP[2]); PF.px(p, 6, 9, KNAP[2]);
    for (const [x, y] of [[4, 11], [7, 12], [5, 13]]) PF.px(p, x, y, '#fff2dc'); },
  iOmenChina: p => { omenSky(p);   // Посуда к счастью: a blue and white plate in two halves, a zigzag of night between them, a clover below
    const cut = [0, 1, 0, -1, 0, 1, 1, 0, -1, 0, 0];
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
      const r = Math.hypot(x, y), right = x > cut[y + 5];
      if (r > 5.3 || x === cut[y + 5]) continue;
      PF.px(p, 7 + x + (right ? 1 : 0), 7 + y - (right ? 1 : 0), r > 4.5 ? '#9fb2dc' : r > 3.4 ? '#ffffff' : r > 2.5 ? '#2348b8' : r > 1.2 ? '#ffffff' : '#6f95f2');
    }
    for (const [x, y, c] of [[11, 11, '#3cc84c'], [13, 11, '#3cc84c'], [11, 13, '#3cc84c'], [13, 13, '#3cc84c'], [12, 11, '#c8ffa0'], [11, 12, '#c8ffa0'], [13, 12, '#c8ffa0'], [12, 13, '#c8ffa0'], [12, 12, '#1e7a34'], [12, 14, '#1e7a34'], [11, 15, '#1e7a34']]) PF.px(p, x, y, c); },
  iOmenIris: p => { omenSky(p);   // Радуга: a rainbow over the night, a green frog sitting under it
    for (let i = 0; i < 5; i++) { const c = IRIS[[0, 2, 3, 5, 6][i]][1], R = 6.9 - i; for (let a = 0; a <= 40; a++) PF.px(p, Math.round(7.5 - Math.cos(a / 40 * Math.PI) * R), Math.round(9.4 - Math.sin(a / 40 * Math.PI) * R), c); }
    PF.ellipse(p, 7.5, 12, 3, 1.9, IRIS[3], { bias: 0.4 }); for (const x of [5, 9]) { PF.px(p, x, 9, '#ffffff'); PF.px(p, x + 1, 9, '#0c0818'); PF.px(p, x, 10, IRIS[3][2]); PF.px(p, x + 1, 10, IRIS[3][2]); }
    PF.line(p, 4, 14, 5, 13, IRIS[3][1]); PF.line(p, 11, 14, 10, 13, IRIS[3][1]); PF.px(p, 7, 12, IRIS[3][0]); PF.px(p, 8, 12, IRIS[3][0]); },
  iOmenSalt: p => { omenSky(p);   // Просыпанная соль: a salt cellar lying on its side, the salt run out of it, two sparks of a quarrel over it
    PF.box(p, 8, 7, 6, 6, ['#3a2416', '#7a4a24', '#b87a3c', '#e8b468'], { r: 2 });
    for (let y = 8; y <= 12; y++) PF.px(p, 8, y, y % 2 ? '#e8b468' : '#7a4a24');
    for (const [y, a, b] of [[9, 6, 7], [10, 5, 7], [11, 3, 7], [12, 2, 8], [13, 2, 9]]) for (let x = a; x <= b; x++) PF.px(p, x, y, y === 13 || x === b ? '#b8c8ea' : '#ffffff');
    PF.px(p, 1, 11, '#ffffff'); PF.px(p, 3, 9, '#d6e2f6'); PF.px(p, 1, 13, '#d6e2f6');
    for (const [x, y] of [[4, 4], [10, 3]]) { for (const [i, j] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) PF.px(p, x + i, y + j, '#ff5a3a'); PF.px(p, x, y, '#ffe08a'); } },
  iOmenCat: p => { omenSky(p);   // Чёрная кошка: a black cat sitting against a full moon, yellow eyes, her tail curled round her paws
    PF.ellipse(p, 8.4, 7, 4.4, 4.4, ['#b8a878', '#e0d4a4', '#fff4cc'], { bias: 0.6, rim: false });
    const K = '#08060c';
    PF.ellipse(p, 8, 11.4, 3.2, 2.6, [K, K, '#1c1626'], { rim: false }); PF.ellipse(p, 8, 7, 2.3, 2, [K, K, '#1c1626'], { rim: false });
    PF.poly(p, [[5.8, 6.4], [6.2, 3.6], [7.6, 5.4]], [K]); PF.poly(p, [[8.4, 5.4], [9.8, 3.6], [10.2, 6.4]], [K]);
    for (const [x, y] of [[11, 13], [12, 12], [12, 11], [11, 10]]) PF.px(p, x, y, K);
    PF.px(p, 7, 7, '#ffe040'); PF.px(p, 9, 7, '#ffe040'); },
  iOmenDebt: p => { omenSky(p);   // Отсрочка: a bill of parchment with a red wax seal, its corner smouldering away
    for (let y = 3; y <= 12; y++) for (let x = 5; x <= 11; x++) if (x + y > 9) PF.px(p, x, y, x === 11 || y === 12 ? '#c9a870' : '#ecd9a8');
    for (const [x, y] of [[5, 5], [6, 4], [7, 3], [5, 6], [6, 5]]) PF.px(p, x, y, (x + y) % 2 ? '#ff8a2a' : '#ffe08a');   // the burning edge
    for (const [x, y] of [[4, 4], [5, 3], [3, 3]]) PF.px(p, x, y, '#c04a18');
    for (const [y, a, b] of [[5, 8, 10], [7, 6, 10], [9, 6, 7]]) for (let x = a; x <= b; x++) PF.px(p, x, y, '#3a2030');
    for (const [x, y, c] of [[9, 9, 1], [10, 9, 1], [8, 10, 1], [9, 10, 2], [10, 10, 1], [11, 10, 0], [8, 11, 1], [9, 11, 1], [10, 11, 0], [11, 11, 0], [9, 12, 0], [10, 12, 0]]) PF.px(p, x, y, ['#7a1420', '#d02a34', '#ff9a8a'][c]); },
  iOmenYear: p => { omenSky(p);   // Колесо года: a wheel in four quarters (spring green, summer gold, autumn rust, winter frost), spokes and a pale hub
    const Q = [['#5ec85a', '#9ae878'], ['#f0c040', '#ffe880'], ['#d8702a', '#f4a050'], ['#a8d8f8', '#f0faff']];
    for (let y = 2; y <= 14; y++) for (let x = 2; x <= 14; x++) {
      const dx = x - 8, dy = y - 8, d = Math.hypot(dx, dy); if (d > 5.3 || d < 1.4) continue;
      const q = Math.floor(((Math.atan2(dy, dx) + Math.PI * 2.5) % (Math.PI * 2)) / (Math.PI / 2));   // from the top, clockwise
      PF.px(p, x, y, d > 4.4 ? '#3a2a18' : Q[q][d < 3 ? 1 : 0]);
    }
    for (let d = 2; d <= 4; d++) { PF.px(p, 8, 8 - d, '#3a2a18'); PF.px(p, 8 + d, 8, '#3a2a18'); PF.px(p, 8, 8 + d, '#3a2a18'); PF.px(p, 8 - d, 8, '#3a2a18'); }
    PF.ellipse(p, 8, 8, 1.4, 1.4, ['#c8b080', '#fff4cc'], { rim: false }); },
  iOmenStar: p => { omenSky(p);   // the Stargazer's row in the pause: one bright gold star on the night sky
    PF.poly(p, starPts(8, 8, 3.6, 1.4, 4, Math.PI / 4), R.gold.slice(0, 3), { bias: 0.35, rim: false });
    PF.poly(p, starPts(8, 8, 6.2, 1.5, 4, 0), R.gold.slice(1), { bias: 0.35, rim: false });
    PF.ellipse(p, 8, 8, 1.5, 1.5, [R.gold[3], '#ffffff'], { rim: false }); },
});

// Сверх предела: a boon wears the icon of the item it grows, with a small gold four-point star in the upper right corner
for (const [k, base] of [['iBoonMight', 'iMight'], ['iBoonHaste', 'iHaste'], ['iBoonTome', 'iTome'], ['iBoonHeart', 'iHeart'], ['iBoonArea', 'iArea'], ['iBoonRegen', 'iRegen'], ['iBoonOwl', 'iOwl'], ['iBoonCoin', 'iCoin']])
  ICON_MAKERS[k] = p => {
    ICON_MAKERS[base](p);
    const star = PF.create(16, 16);
    PF.poly(star, starPts(12.5, 3.5, 3.8, 1.5, 4, 0), R.arcane, { bias: 0.3, rim: false });
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {   // a one-pixel gap round the star, so the outline sets it apart
      const near = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => PF.get(star, x + dx, y + dy));
      if (near) PF.px(p, x, y, PF.get(star, x, y));
    }
    PF.px(p, 12, 3, '#ffffff');
  };
for (const k in ICON_MAKERS) SPRITES[k] = { n: 1, make: () => mkIcon(ICON_MAKERS[k]) };

// Облик победителя: a hero's second look is his own sprite with the clothes in other colours: every coloured pixel's hue
// is turned `rot` degrees; skin and greyish colours stay as they are, so faces, steel, stone and bone do not change
function hueTurn(p, rot, keep = []) {
  const skin = new Set([...R.skin, ...keep]), memo = new Map(), q = { w: p.w, h: p.h, px: p.px.slice() };
  const turn = c => {
    const n = parseInt(c.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = (mx + mn) / 2, d = mx - mn;
    if (d === 0) return c;
    const S = L > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (S < 0.3) return c;   // steel, stone and other greyish colours keep their tint
    let H = (mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
    H = (H + rot) % 360;
    const a = S * Math.min(L, 1 - L), f = k => { const t = (k + H / 30) % 12; return Math.round((L - a * Math.max(-1, Math.min(t - 3, 9 - t, 1))) * 255); };
    return '#' + ((1 << 24) | (f(0) << 16) | (f(8) << 8) | f(4)).toString(16).slice(1);
  };
  for (let i = 0; i < q.px.length; i++) {
    const c = q.px[i];
    if (!c || skin.has(c)) continue;
    if (!memo.has(c)) memo.set(c, turn(c));
    q.px[i] = memo.get(c);
  }
  return q;
}
// colours a hero's second look keeps: the Stargazer's brass spyglass, gilt cord, little star and leather stay as they are
const ALT_KEEP = { kitovras: [...KVCOAT, ...KVSOCK, ...KVHAIR, ...KVWING, ...KVHOOF, ...R.skin, '#0c0a12', '#a8691a', '#eaa92e', '#ffe48a', '#2a1a22', '#5e4038', '#8c6850', '#e08a7a'],
  bayun: [...Object.values(CATINK), ...CATCREAM, ...CATGLASS, ...R.gold, '#0c0a12', '#d8c49c', '#f2e6c8', '#fffaf0', '#a08868', '#9a7a8a'],
  goat: [...GOATFUR, ...GOATHORN, ...GOATGOLD, ...GOATSHIRT, '#0c0a12', '#b88a94', '#e0b4bc', '#f8d8dc', '#d88a98', '#8a4a58', '#e0364a', '#14101c', '#2e2838', '#5a5268'],
  toyman: [...R.skin, ...TOYHAIR, ...TOYBAST, ...R.leather, ...R.gold, '#0c0a12', '#8a94b0', '#d8dff0', '#ffffff', '#a8b2cc', '#e8edf8', '#0e1020', '#22263e', '#3c4262', '#5e6688', '#0a0c18', '#e08a7a', '#a84a44', '#ffe8d8'],
  zmeyka: [...R.skin, ...ZMEYHAIR, ...ZMEYSLEEVE, ...R.gold, '#0c0a12', '#3a1608', '#18b070', '#083a28', '#d8606a', '#f4a894', '#8affd0', '#e8364a', '#c4242e'],
  teller: [...R.skin, ...TELLSHAWL, ...TELLAPRON, ...TELLBOOT, ...R.gold, '#0c0a12', '#d8f2ff', '#ffd45a', '#8a3038', '#e88a80'],
  gusliar: [...R.skin, ...GUSLHAIR, ...GUSLSHIRT, ...GUSLBAST, ...R.gold, '#0c0a12'],
  quilter: [...R.skin, ...R.steel, ...R.leather, ...R.red, ...QUILTHAIR, ...QUILTBLOUSE, ...QUILTPATCH.flat(), '#0c0a12', '#e08a7a', '#e8384c', '#1a0c18', '#ffd54a', '#74d0c4', '#ff6a6a'], glazier: [...R.skin, ...R.gold, ...R.leather, ...GLASSPANE, ...GLASSHAIR, ...R.red, '#0c0a12', '#e08a7a', '#fff2a8'], sweeper: [...R.skin, ...R.wood, ...BESOM, ...R.red, ...R.stone, ...R.gold, ...R.leather, ...SWEEPLEAF, ...SWEEPSKIRT, '#0c0a12', '#e08a7a'], chandler: [...R.skin, ...R.wood, ...LINEN, ...WAX, ...CHANDHAIR, ...R.peat, ...R.ember, '#0c0a12', '#e08a7a'], prospector: [...R.skin, ...R.wood, ...RUDOBEARD, ...R.leather, ...R.steel, ...R.gold, ...R.blue, ...R.stone, ...R.green, ...R.pants, ...RUDOSACK, '#0c0a12'], kovyl: [...R.skin, ...R.wood, ...STRAW, ...KOVYLHAIR, ...R.leather, ...R.peat, ...TUMBLE_C], piper: [...R.skin, ...R.wood, ...TOWHAIR, ...FOXRUFF, ...R.gold, R.green[2], '#f0eef6', '#9cf7b4', '#0c2014'], princess: [...R.skin, ...R.gold, ...ASHGOLD, ...ERMINE, ...R.red, ...R.blue, ...R.green, '#14101a', '#e8806e'], herder: [...R.wood, ...R.skin, ...R.pants, ...R.leather, ...R.red, ...HFELT, ...HEMP, '#1a1410'], soaper: [...R.wood, ...R.skin, ...R.peat, ...R.leather, ...R.gold, ...FLOUR, ...SOAPHAIR, '#d8f0ff', '#ffc0ea', '#b8fff0', '#e8f6ff', '#e8806e', '#ffffff'], borderer: [...R.wood, ...R.skin, ...R.peat, ...R.leather, ...R.gold, ...R.steel, ...R.pants, ...BRDFUR, ...BRDBEARD, '#f4e2b8'], flyer: [...R.wood, ...R.skin, ...R.peat, ...R.leather, ...R.gold, ...FLYHAIR, '#c8c0b0', '#f4ecd8', '#d87a5e', '#3a2414', '#ffffff'], seeress: [...R.wood, ...R.skin, ...R.peat, ...R.bone, ...R.blue, ...SEERASH, '#e2ccff', '#a979ff', '#6a32c8', '#ffffff'], spinner: [...R.wood, ...R.skin, ...R.peat, ...LINEN, ...FLAX, ...R.red, ...R.gold, '#e6eeff', '#c8d6f0', '#8e9cc0', '#ffffff', '#b8683c', '#d88a52', '#6a3418', '#ffc08a', '#e08a7a'], stargazer: [...R.gold, ...R.leather], ferry: [...R.gold, ...R.wood, ...R.arcane, ...R.leather], nomad: [...R.wood, ...R.steel, ...R.leather, ...R.peat, ...STEPFUR, ...BRAID, '#d0705e'],
  herbalist: [...R.leaf, ...R.red, ...R.peat, ...R.leather, ...WICKER, ...AUBURN, '#e08a7a', R.bone[3], R.green[2], R.green[3]],
  herald: [...R.leather, ...R.gold, ...R.petalW, ...R.ice, ...R.bone, ...R.red, ...HAIRD, '#e08a7a'],
  jester: [...R.leather, ...R.gold, ...R.wood, ...R.petalW, '#e8d8b0', '#f6ecd0', '#e05a5a', '#f08080', '#6a7486', '#aab6c8', '#dfe8f4', '#8a94a8'],
  beekeeper: [...R.leather, ...R.wood, ...R.peat, ...VEIL, ...COPPER, ...SMOKE, '#e08a7a', '#4a4650'],
  forager: [...R.leather, ...R.wood, ...R.peat, ...R.red, ...GREYB, ...PUFFB, ...SPORE],
  guide: [...R.peat, ...BIRCH, ...SOUL_FL, '#bfe6ff', '#8ccaf0'] };
for (const id in HEROES) {
  const h = HEROES[id], base = SPRITES[h.sprite];
  if (h.alt !== undefined && base) SPRITES[h.sprite + 'Alt'] = { n: base.n, make: f => hueTurn(base.make(f), h.alt, ALT_KEEP[h.sprite]) };
}

// 3x5 pixel digits for damage numbers
const DIGITS = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111',
];
const GLYPH_SIGNS = { '+': '000010111010000', '%': '101001010100101', '×': '000101010101000', '-': '000000111000000' };   // for «+12%» and «×100» over the hero
