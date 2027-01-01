// core.js: событие «Каравай» (C405): krvOwn, krvFit, krvIn, krvR, krvTune, krvPlace, krvGang, krvCall, krvWall, krvSystem, krvBlow, krvHit, krvPick, krvFly, krvEnd
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // Каравай (maps with `karavay`): a great loaf stands in the rye; he comes up to it, and the foes about take hands round him and it; four lines are sung, and he does as they say. The fields of `s.krv`: see State.cs. Placed by a hash of the run's seed (no s.rng)
        static bool krvOwn(Game s, Foe e) => s.krv != null && e.lasso != null && e.lasso.ph == "krv";   // one in the round: no weapon picks them out
        static bool krvFit(Foe e) => lassoable(e, 99) && !ENEMIES[e.type].@float && !(e.pitT > 0) && !(e.dazeT > 0) && !(e.fearT > 0) && !T(e.lost) && e.thrall == null && !e.calm;
        internal static bool krvIn(Game s) { var R = s.krv; return R != null && (R.st == "call" || R.st == "song" || R.st == "pick"); }
        internal static double krvR(KrvRound R)   // how far from the loaf they stand now
        {
          var C = CONFIG.karavay; double q = (R.t - C.cue) / C.act, k = R.order[(int)R.i];
          return C.R + (R.st == "song" && R.ok && q > 0 ? (k == 2 ? C.swell : k == 3 ? -C.draw : 0) * Sin(PI * Min(1, q)) : 0);
        }
        internal static bool krvTune(Game s, KrvRound R, double d)   // does he do as the line says?
        {
          var C = CONFIG.karavay; double k = R.order[(int)R.i];
          return k == 0 ? s.hero.moving : k == 1 ? !s.hero.moving : k == 2 ? d >= C.edge : d <= C.hub;
        }
        static KrvRound krvPlace(Game s, CfgKaravay C, double n)
        {
          var h = s.hero; double u(double j) => bogHash(s.bogSeed, 9700 + n, j); double a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.2 : u(1) * PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]), x = h.x + Cos(a) * d, y = h.y + Sin(a) * d * 0.9;
          bool by(double ox, double oy) => Hypot(ox - x, oy - y) < 100;
          if (s.plough != null && by(s.plough.x, s.plough.y) || s.rick != null && by(s.rick.x, s.rick.y) || s.samovar != null && by(s.samovar.x, s.samovar.y) || s.saw != null && by(s.saw.x, s.saw.y)) return null;
          var order = new List<double> { 0, 1, 2, 3 }; for (int i = 3; i > 0; i--) { int j = (int)Floor(u(10 + i) * (i + 1)); double v = order[i]; order[i] = order[j]; order[j] = v; }
          return new KrvRound { n = n, x = x, y = y, st = "up", t = 0, L = new List<double>(), m = 0, a = 0, order = order, i = 0, ok = false, got = 0, hit = false, now = 0, tune = new List<double>(), eaten = false, seed = u(0) };
        }
        static List<Foe> krvGang(Game s, KrvRound R)   // those of them still alive, in their order
        {
          var by = new Dictionary<double, Foe>();
          foreach (var e in s.enemies) if (!e.dead && e.lasso != null && e.lasso.ph == "krv" && e.lasso.m == R.n) by[e.id] = e;
          R.L = R.L.FindAll(id => by.ContainsKey(id));
          return R.L.ConvertAll(id => by[id]);
        }
        static void krvCall(Game s, KrvRound R)
        {
          var C = CONFIG.karavay; var all = new List<Foe>(); foreach (var e in s.enemies) if (krvFit(e) && Hypot(e.x - R.x, e.y - R.y) < C.look && inSight(s, e)) all.Add(e);
          if (all.Count < C.least) return;
          double far(Foe e) => Hypot(e.x - R.x, e.y - R.y); double at(Foe e) => Atan2(e.y - R.y, e.x - R.x);
          all.Sort((p, q) => { int v = far(p).CompareTo(far(q)); return v != 0 ? v : p.id.CompareTo(q.id); }); if (all.Count > C.most) all.RemoveRange((int)C.most, all.Count - (int)C.most);
          all.Sort((p, q) => { int v = at(p).CompareTo(at(q)); return v != 0 ? v : p.id.CompareTo(q.id); });
          R.st = "call"; R.t = 0; R.a = at(all[0]); R.L = all.ConvertAll(e => (double)e.id); R.m = all.Count; s.krvSongs++;
          for (int i = 0; i < all.Count; i++) { var e = all[i]; e.lasso = new Lasso { ph = "krv", m = R.n, k = 1, t = 0, air = C.call, x0 = e.x, y0 = e.y, x1 = 0, y1 = 0, i = i, hit = new List<double>() }; e.kbx = e.kby = 0; e.slowT = 0; }
          s.events.Add("krvcall");
        }
        static void krvWall(Game s, KrvRound R, double r, double dt)   // no strangers in the round, and no shots
        {
          var C = CONFIG.karavay;
          foreach (var e in s.enemies) {
            if (e.dead || e.boss || e.prop || e.under || e.lasso != null || e.riseT > 0 || !(Abs(e.x - R.x) < r + C.wall) || !(Abs(e.y - R.y) < r + C.wall)) continue;
            double x = e.x - R.x, y = e.y - R.y, d = Or(Hypot(x, y), 1), v = r + C.wall - d; if (v <= 0) continue;
            double m = Min(v, C.push * dt); e.x += x / d * m; e.y += y / d * m;
          }
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - R.x, z.y - R.y) < r) { z.dead = true; s.krvShots++; addFx(s, new Fx { type = "krvcrumb", x = z.x, y = z.y, n = 3, seed = s.krvShots % 97, t = 0, life = 0.4 }); s.events.Add("krvbowl"); }   // the garland catches them
        }
        static void krvSystem(Game s, double dt)
        {
          var C = CONFIG.karavay; var h = s.hero;
          if (s.krv == null) {
            if (s.t < s.krvT) return;
            s.krvT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var P0 = krvPlace(s, C, s.krvN + 1);
            if (P0 == null) { s.krvT = s.t + C.again; return; }
            s.krv = P0; s.krvN++; s.events.Add("krvup");
            return;
          }
          var R = s.krv; R.t += dt;
          if (R.st == "gone") { if (R.t >= C.gone) s.krv = null; return; }
          if (R.st == "up") { if (R.t >= C.rise) { R.st = "wait"; R.t = 0; } return; }
          if (R.st == "fly") { krvFly(s, R, dt); return; }
          double dx = h.x - R.x, dy = h.y - R.y, d = Or(Hypot(dx, dy), 1); bool busy = crkBusy(s) || uzdOn(s) || !mortarFree(s) || s.knt != null || s.hdg != null;
          if (R.st == "wait") {
            if (R.t >= C.life) { R.st = "gone"; R.t = 0; s.krvCold++; s.events.Add("krvcold"); }
            else if (d < C.near && !busy && !kntAwe(s, C.awe)) krvCall(s, R);
            return;
          }
          s.ploughT = Max(s.ploughT, s.t + 4); s.lshadeT = Max(s.lshadeT, s.t + 4); s.rickT = Max(s.rickT, s.t + 4); s.samT = Max(s.samT, s.t + 4); s.sawT = Max(s.sawT, s.t + 4);   // the field's other events wait for the end of the song
          var L = krvGang(s, R); double r = krvR(R);
          if (L.Count < 3 || busy || R.st != "call" && d > r + C.@out || kntAwe(s, C.scare)) { s.krvOff++; krvEnd(s, R, L, "krvoff"); return; }
          int k = (int)R.order[(int)R.i]; double q = R.t - C.cue;
          R.a += dt * (R.i % 2 != 0 ? -C.turn : C.turn) * (R.st == "song" && R.ok && q > 0 && k == 1 ? C.whirl : R.st == "pick" ? 0 : 1);
          for (int i = 0; i < L.Count; i++) {
            var e = L[i]; var P = e.lasso; double b = R.a + (double)i / L.Count * PI * 2, x = R.x + Cos(b) * r, y = R.y + Sin(b) * r; P.i = i; P.t += dt;
            if (P.k == 1) { double u = Min(1, P.t / P.air); e.x = P.x0 + (x - P.x0) * u; e.y = P.y0 + (y - P.y0) * u; if (u >= 1) { P.k = 0; P.t = 0; } }
            else { double u = Min(1, dt * 14); e.x += (x - e.x) * u; e.y += (y - e.y) * u; }
          }
          krvWall(s, R, r, dt);
          if (R.st == "call") { if (R.t >= C.call) { R.st = "song"; R.t = 0; s.events.Add("krvline" + (int)R.order[0]); } return; }
          if (R.st == "pick") {
            var e = R.t > 0.3 ? L.Find(o => Hypot(o.x - h.x, o.y - h.y) < o.r + h.r + C.touch) : null;
            if (e != null) krvPick(s, R, L, e); else if (R.t >= C.pick) { s.krvShy++; krvEnd(s, R, L, "krvshy"); }
            return;
          }
          if (!(h.dashT > 0) && d > r - C.keep) { h.x = R.x + dx / d * (r - C.keep); h.y = R.y + dy / d * (r - C.keep); }
          if (q < 0) { if (q >= -C.win && !R.ok && krvTune(s, R, d)) R.ok = true; return; }
          if (R.tune.Count == R.i) {   // on the beat
            R.tune.Add(R.ok ? 1 : 0);
            if (R.ok) { s.krvLines++; s.events.Add("krvok" + (int)R.got); R.got++; } else { s.krvSour++; s.events.Add("krvsour"); }
          }
          if (R.ok && !R.hit && q >= C.at[k]) { R.hit = true; krvHit(s, R, r, k); }
          if (q < C.act) return;
          R.i++; R.t = 0; R.ok = false; R.hit = false;
          if (R.i < 4) { s.events.Add("krvline" + (int)R.order[(int)R.i]); return; }
          R.i = 3; R.st = "pick"; if (R.got == 4) s.krvFull++;
          s.events.Add(R.got == 4 ? "krvfull" : "krvpick");
        }
        static void krvBlow(Game s, KrvRound R, Foe e, double hit, double kb, double x, double y)
        {
          var C = CONFIG.karavay; double l = Or(Hypot(x, y), 1);
          s.krvHits++; R.now++; s.pureHit = true;
          damageEnemy(s, e, Max(C.dmg * enemyHpMul(s), e.maxHp * hit) * (e.boss ? C.big : T(e.elite) ? C.tough : 1), x / l, y / l, e.boss ? 0 : kb * (T(e.elite) ? 0.4 : 1));
        }
        static void krvHit(Game s, KrvRound R, double r, int k)   // the whole round leaps, kicks, steps out or in, and those outside feel it
        {
          var C = CONFIG.karavay; var N = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills, v = k == 2 ? C.R + C.swell : k == 3 ? C.R : r, w = v + C.reach[k];
          forEnemiesNear(s, R.x, R.y, w + 14, e => { if (!e.dead && !e.prop && !e.sleep && !e.under && e.lasso == null && Hypot(e.x - R.x, e.y - R.y) < w + e.r) N.Add(e); });
          s.dmgSrc = null;
          foreach (var e in N) { krvBlow(s, R, e, C.hit[k], C.kb[k], e.x - R.x, e.y - R.y); if (k == 1 && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze * (T(e.elite) ? 0.5 : 1)); }
          s.dmgSrc = src; s.krvKills += s.kills - k0;
          if (k == 3) foreach (var g in s.gems) if (!g.mag && Hypot(g.x - R.x, g.y - R.y) < C.sweep) { g.mag = true; g.age = 0; }
          addFx(s, new Fx { type = "krvhit", x = R.x, y = R.y, r = v, n = k, seed = R.seed, t = 0, life = 0.55 }); s.events.Add("krvhit" + k);
        }
        static void krvPick(Game s, KrvRound R, List<Foe> L, Foe e)   // «кого хочешь, выбирай!»
        {
          var C = CONFIG.karavay; var h = s.hero; var src = s.dmgSrc; double k0 = s.kills, n = R.got, two = n == 4 ? 2 : 1;
          R.st = "fly"; R.t = 0; R.eaten = true; s.krvFlung += L.Count - 1;
          foreach (var o in L) {
            if (o == e) continue;
            double x = o.x - R.x, y = o.y - R.y, l = Or(Hypot(x, y), 1); var P = o.lasso; P.k = 3; P.t = 0; P.air = C.air; P.x0 = o.x; P.y0 = o.y; P.x1 = o.x + x / l * C.far; P.y1 = o.y + y / l * C.far; P.hit = new List<double>();
          }
          double p = 0.5 + 0.125 * n;
          forEnemiesNear(s, R.x, R.y, C.gust + 14, o => {   // and the crowd reels back: he can get out
            if (o.dead || o.boss || o.prop || o.sleep || o.under || o.lasso != null || !(Hypot(o.x - R.x, o.y - R.y) < C.gust + o.r)) return;
            double x = o.x - R.x, y = o.y - R.y, l = Or(Hypot(x, y), 1), m = C.blow * p * (T(o.elite) ? 0.5 : 1); o.kbx += x / l * m; o.kby += y / l * m; o.dazeT = Max(Or(o.dazeT, 0), C.reel * p * (T(o.elite) ? 0.5 : 1));
          });
          e.lasso = null; s.dmgSrc = null; s.pureHit = true; damageEnemy(s, e, e.maxHp * 1.2, 0, 0, 0); s.dmgSrc = src; s.krvKills += s.kills - k0;
          double v = h.hp > 0 ? Max(0, Min(h.maxHp - h.hp, C.mend * n)) : 0; h.hp += v; s.krvMend += v;
          double xp = Max(1, Round(CONFIG.xpForLevel(s.level) * C.xp)), g = C.gems * n * two; for (int i = 0; i < g; i++) { double a = i * 2.4 + R.seed * 6, d = 6 + Sqrt(i + 0.5) * 5; dropGem(s, R.x + Cos(a) * d, R.y + Sin(a) * d * 0.8, xp); }
          s.krvGems += g; if (T(n)) addGold(s, C.gold * n * two);
          addFx(s, new Fx { type = "krvcrumb", x = e.x, y = e.y, n = 9, seed = e.id % 97, t = 0, life = 0.7 }); addFx(s, new Fx { type = "krvburst", x = R.x, y = R.y, n = n, seed = R.seed, t = 0, life = 0.9 }); s.events.Add("krvfling");
        }
        static void krvFly(Game s, KrvRound R, double dt)   // the others fly out into the crowd
        {
          var C = CONFIG.karavay; var L = krvGang(s, R); var src = s.dmgSrc; double k0 = s.kills, p = 0.5 + 0.125 * R.got;
          s.dmgSrc = null;
          foreach (var e in L) {
            var P = e.lasso; if (e.dead || P == null || P.k != 3) continue;
            P.t += dt; double q = Min(1, P.t / P.air); e.x = P.x0 + (P.x1 - P.x0) * q; e.y = P.y0 + (P.y1 - P.y0) * q;
            var N = new List<Foe>(); forEnemiesNear(s, e.x, e.y, C.body + 14, o => { if (!o.dead && !o.prop && !o.sleep && !o.under && o.lasso == null && !P.hit.Contains(o.id) && Hypot(o.x - e.x, o.y - e.y) < C.body + o.r) N.Add(o); });
            foreach (var o in N) { P.hit.Add(o.id); krvBlow(s, R, o, C.bowl * p, 130, o.x - e.x + (P.x1 - P.x0) / C.far * 6, o.y - e.y + (P.y1 - P.y0) / C.far * 6); addFx(s, new Fx { type = "krvcrumb", x = o.x, y = o.y, n = 4, seed = o.id % 97, t = 0, life = 0.45 }); if (R.now % 3 == 1) s.events.Add("krvbowl"); }
            if (q < 1) continue;
            e.lasso = null; e.dazeT = Max(Or(e.dazeT, 0), C.stun); s.pureHit = true; damageEnemy(s, e, e.maxHp * C.fall * p, 0, 0, 0); addFx(s, new Fx { type = "krvdust", x = e.x, y = e.y, seed = e.id % 97, t = 0, life = 0.4 });
          }
          s.dmgSrc = src; s.krvKills += s.kills - k0;
          foreach (var e in L) if (!e.dead && e.lasso != null) return;
          s.krvBest = Max(s.krvBest, R.now); R.st = "gone"; R.t = 0;
        }
        static void krvEnd(Game s, KrvRound R, List<Foe> L, string ev)   // they let go of each other's hands
        {
          foreach (var e in L) { e.lasso = null; e.dazeT = Max(Or(e.dazeT, 0), 0.5); }
          s.krvBest = Max(s.krvBest, R.now); R.st = "gone"; R.t = 0; s.events.Add(ev);
        }
    }
}
