// core.js: Колобок (C374): kolSystem, kolBunch, kolStart, kolWay, kolRoll, kolFly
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
        // Колобок: s.kol, his song and the roll he is in (see State.cs). A foe has e.kolC: when it was closest to him, e.kolG: how close, e.kolAt: when he last got away from it, e.kolR: the roll that
        // struck it. One he has struck flies in `e.lasso`, ph 'kol' {t, air s of flight, x0, y0, x1, y1, ux, uy, dmg, hit ids of those it has knocked over, r the roll's id}
        static void kolSystem(Game s, double dt) {
          var K = CONFIG.hero.kolob; var h = s.hero; var P = s.kol ??= new Kol { n = 0, q = 0, at = -9, cut = -9, hurt = 0, dod = s.dodges, R = null, from = -99, safe = -99 }; bool wound = h.hurt > P.hurt + 1e-9;
          P.hurt = h.hurt;
          if (P.R != null) { kolRoll(s, P, dt); return; }
          double dod = s.dodges - P.dod; P.dod = s.dodges;
          if (clackBusy(s) || s.t - P.from < K.every) { P.cut = s.t; P.q = 0; return; }
          P.q += dod;
          if (wound) forEnemiesNear(s, h.x, h.y, h.r + 30, e => { if (Hypot(e.x - h.x, e.y - h.y) - e.r - h.r < 3) { e.kolAt = s.t; e.kolC = -9; } });   // whoever has bitten him: he did not get away from that one
          forEnemiesNear(s, h.x, h.y, h.r + K.near + K.slip + 34, e => {
            if (!goatFair(e) || s.t - e.kolAt < K.again) return;
            double gap = Hypot(e.x - h.x, e.y - h.y) - e.r - h.r;
            if (gap < K.near && !(e.kolC > P.cut && e.kolG <= gap)) { e.kolC = s.t; e.kolG = gap; }
            else if (e.kolC > P.cut && gap > e.kolG + K.slip) {   // «…и от тебя ушёл!»
              e.kolC = -9; e.kolAt = s.t; P.q += e.boss ? K.boss : e.elite ? K.elite : 1;
              addFx(s, new Fx { type = "kolslip", x = e.x, y = e.y - e.r, t = 0, life = 0.5 });
            }
          });
          P.q = Min(P.q, K.need - P.n);
          if (P.q > 0 && s.t - P.at >= K.beat) { P.q--; P.n++; P.at = s.t; s.kolSlips++; s.events.Add("kolnote" + (P.n - 1)); }
          if (P.n >= K.need && s.t - P.at >= K.beat) kolStart(s, P);
        }
        static double? kolBunch(Game s, double x, double y) {   // which way the crowd is
          var K = CONFIG.hero.kolob; double vx = 0, vy = 0;
          forEnemiesNear(s, x, y, K.look, e => { if (!goatFair(e)) return; double ex = e.x - x, ey = e.y - y, d = Or(Hypot(ex, ey), 1); if (d < K.look) { double w = (e.elite || e.boss ? 2 : 1) * (1 - d / K.look * 0.6) / d; vx += ex * w; vy += ey * w; } });
          return vx != 0 || vy != 0 ? Atan2(vy, vx) : (double?)null;
        }
        static void kolStart(Game s, Kol P) {
          var h = s.hero; double? a = h.moving ? Atan2(h.dirY, h.dirX) : kolBunch(s, h.x, h.y);
          P.R = new KolRoll { id = ++s.kolN, t = 0, a = a ?? Atan2(h.dirY, h.dirX), @lock = 0, hit = 0 };
          P.n = P.q = 0; h.snareT = 0; if (T(s.latchN)) shakeTicks(s, true);
          addFx(s, new Fx { type = "kolgo", x = h.x, y = h.y, t = 0, life = 0.5 });
          s.events.Add("kolroll");
        }
        static (double x, double y) kolWay(Game s, double ix, double iy, double dt) {   // in a roll the stick only turns him; let go, he looks for the crowd himself
          var K = CONFIG.hero.kolob; var R = s.kol.R; var h = s.hero;
          if (R.@lock > 0) R.@lock -= dt;
          else {
            double? to = Hypot(ix, iy) > 0.2 ? Atan2(iy, ix) : kolBunch(s, h.x + Cos(R.a) * 20, h.y + Sin(R.a) * 20);
            if (to is double g) { double d = Atan2(Sin(g - R.a), Cos(g - R.a)), m = K.turn * dt; R.a += Max(-m, Min(m, d)); }
          }
          return (Cos(R.a), Sin(R.a));
        }
        static void kolRoll(Game s, Kol P, double dt) {
          var K = CONFIG.hero.kolob; var h = s.hero; var R = P.R; var L = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills, dmg = K.dmg * (1 + K.grow * s.t / 60), ux = Cos(R.a), uy = Sin(R.a);
          R.t += dt; P.cut = s.t; P.dod = s.dodges;
          P.safe = Max(P.safe, s.t + K.guard); h.iframes = Max(h.iframes, K.guard);
          forEnemiesNear(s, h.x, h.y, h.r + K.pad + 24, e => { if (e.kolR != R.id && goatFair(e) && Hypot(e.x - h.x, e.y - h.y) < h.r + e.r + K.pad) L.Add(e); });
          s.dmgSrc = null;
          foreach (var e in L) {
            if (e.dead || e.under) continue;
            double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1), side = y * ux - x * uy >= 0 ? 1 : -1;
            e.kolR = R.id; R.hit++; s.kolHits++;
            addFx(s, new Fx { type = "kolhit", x = h.x + x / d * h.r, y = h.y + y / d * h.r, k = R.hit % 6, n = e.boss ? 2 : e.elite ? 1 : 0, t = 0, life = 0.32 });
            if (goatLight(e)) {   // off he flies
              double a = R.a + side * (0.25 + 0.75 * Min(1, Abs(y * ux - x * uy) / (h.r + e.r + K.pad))), vx = Cos(a), vy = Sin(a);
              e.lasso = new Lasso { ph = "kol", t = 0, air = K.fly / K.v, x0 = e.x, y0 = e.y, x1 = e.x + vx * K.fly, y1 = e.y + vy * K.fly, ux = vx, uy = vy, dmg = dmg, hit = new List<double>(), r = R.id };
              e.under = true; e.kbx = e.kby = 0; e.slowT = 0; e.state = null;
              s.events.Add("kolpin" + (R.hit - 1) % 6);
            } else {
              if (!e.boss) e.luchT = Max(Or(e.luchT, 0), K.daze * (e.elite ? 0.5 : 1));
              if (e.boss) { double n = -(ux * x + uy * y) / d; if (n < 0) { R.a = Atan2(uy + 2 * n * y / d, ux + 2 * n * x / d); R.@lock = K.@lock; } s.events.Add("kolclang"); }   // off a guardian he bounces
              else s.events.Add(e.elite ? "kolbig" : "kolpin" + (R.hit - 1) % 6);
              damageEnemy(s, e, dmg * (e.boss ? K.boss2 : e.elite ? K.big : 1), x / d, y / d, K.kb);
            }
          }
          s.dmgSrc = src; s.kolKills += s.kills - k0;
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - h.x, z.y - h.y) < h.r + z.r + K.pad) { z.dead = true; s.kolShots++; addFx(s, new Fx { type = "kolshot", x = z.x, y = z.y, tx = z.x - h.x, ty = z.y - h.y, t = 0, life = 0.45 }); s.events.Add("blowoff"); }
          foreach (var g in s.gems) if (!g.mag && Hypot(g.x - h.x, g.y - h.y) < K.pull) { g.mag = true; g.age = 0; }
          if (R.t < K.t && !clackBusy(s)) return;
          P.R = null; P.from = s.t; P.n = R.hit >= K.strike ? K.gift : 0; s.kolBest = Max(s.kolBest, R.hit);
          if (P.n > 0) { s.kolStrikes++; addFx(s, new Fx { type = "kolstrike", x = h.x, y = h.y, n = R.hit, t = 0, life = 0.9 }); }
          addFx(s, new Fx { type = "kolend", x = h.x, y = h.y, nx = Cos(R.a), ny = Sin(R.a), t = 0, life = 0.45 });
          s.events.Add(P.n > 0 ? "kolstrike" : "kolstop");
        }
        static void kolFly(Game s, Foe o, Lasso L) {   // a skittle in the air
          var K = CONFIG.hero.kolob; double k = Min(1, L.t / L.air), k0 = s.kills; var src = s.dmgSrc; var R = s.kol?.R;
          o.x = L.x0 + (L.x1 - L.x0) * k; o.y = L.y0 + (L.y1 - L.y0) * k;
          s.dmgSrc = null;
          forEnemiesNear(s, o.x, o.y, o.r + 28, m => {
            if (m == o || !goatFair(m) || m.kolR == L.r || L.hit.Count >= 4) return;
            double x = m.x - o.x, y = m.y - o.y;
            if (Hypot(x, y) >= o.r + m.r + 3) return;
            double side = y * L.ux - x * L.uy >= 0 ? 1 : -1;
            L.hit.Add(m.id); m.kolR = L.r; s.kolBowl++; if (R != null && R.id == L.r) R.hit++;
            if (!m.boss) m.luchT = Max(Or(m.luchT, 0), K.daze * (m.elite ? 0.5 : 1));
            addFx(s, new Fx { type = "kolhit", x = m.x - x * 0.4, y = m.y - y * 0.4, k = L.hit.Count + 2, n = 0, t = 0, life = 0.32 });
            s.events.Add("kolbowl" + (L.hit.Count - 1) % 3);
            damageEnemy(s, m, L.dmg * K.share, L.ux * 0.6 - L.uy * side * 0.8, L.uy * 0.6 + L.ux * side * 0.8, K.kb * 0.6);
          });
          if (k >= 1) {
            o.lasso = null; o.under = false; o.luchT = Max(Or(o.luchT, 0), K.daze);
            damageEnemy(s, o, L.dmg, L.ux, L.uy, 30);
            addFx(s, new Fx { type = "puff", x = o.x, y = o.y + 4, r = 5, t = 0, life = 0.35 });
          }
          s.dmgSrc = src; s.kolKills += s.kills - k0;
        }
    }
}
