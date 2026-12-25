// core.js: Золотой полоз (C328): snakeFair, snakeWide, snakeWay, polozAct, snakePick, snakeStep, snakeHold, snakeGraze, snakeOff
using System;
using System.Collections.Generic;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // Золотой полоз: w.snakes, those out now (see State.cs); w.fat how many meals it carries, w.ate how many this time. A foe a snake has grazed carries
        // its number (e.snakeG); one held or charmed stands dazzled (e.luchT). `half`: how thick the body is; `turn`: the head comes in so many rad before
        // the side towards the hero; `look`: so many of the nearest are tried as the middle; `tight`: how wide the last coil is, `room` for each caught
        internal sealed class SnakeK { public readonly double half = 4, turn = 0.9, tight = 8, room = 1.6, dive = 0.45, bite = 9; public readonly int look = 20; }
        internal static readonly SnakeK SNAKE = new SnakeK();
        static bool snakeFair(Foe o) => swordFair(o) && !o.prop && o.state != "hide" && o.state != "sky";
        static double snakeWide(Game s, Weapon w, WNums ws) => (ws.r + Min(ws.cap, Or(w.fat, 0) * ws.grow)) * s.stats.area;
        internal static (double x, double y) snakeWay(Snake S, double d) {   // where on its way it is after `d`
          if (d < S.len) {
            double q = Max(0, d / S.len), p = 1 - q, ex = S.cx + Cos(S.a0) * S.R, ey = S.cy + Sin(S.a0) * S.R, k = S.R * 1.25, mx = ex + Sin(S.a0) * S.dir * k, my = ey - Cos(S.a0) * S.dir * k;
            return (p * p * S.hx + 2 * p * q * mx + q * q * ex, p * p * S.hy + 2 * p * q * my + q * q * ey);
          }
          double a = S.a0 + S.dir * (d - S.len) / S.R;
          return (S.cx + Cos(a) * S.R, S.cy + Sin(a) * S.R);
        }
        internal static void polozAct(Game s, Weapon w, WNums ws, double dt) {
          if (w.snakes != null) {
            foreach (var S in w.snakes) snakeStep(s, w, ws, S, dt);
            w.snakes = w.snakes.FindAll(S => S.st != "gone");
            if (w.snakes.Count == 0) { w.snakes = null; w.cd = ws.cd * s.stats.cd; }
            return;
          }
          if ((w.cd -= dt) > 0) return;
          var L = snakePick(s, w, ws); var h = s.hero;
          if (L.Count == 0) { w.cd = 0.15; return; }
          w.snakes = new List<Snake>();
          foreach (var (cx, cy) in L) {
            double id = ++s.snakeSeq, dir = id % 2 != 0 ? 1 : -1, R = snakeWide(s, w, ws), a0 = Atan2(h.y - cy, h.x - cx) - dir * SNAKE.turn;
            var S = new Snake { id = id, st = "go", t = 0, hx = h.x, hy = h.y, cx = cx, cy = cy, R = R, a0 = a0, dir = dir, len = 1, d = 0, rr = R, k = 0, n = 0 };
            double x = h.x, y = h.y, sum = 0;
            for (int q = 1; q <= 8; q++) { S.len = 1; var (X, Y) = snakeWay(S, q / 8.0 - 1e-9); sum += Hypot(X - x, Y - y); x = X; y = Y; }
            S.len = Max(10, sum); s.snakeN++;
            w.snakes.Add(S);
          }
          s.events.Add("snakeout");
        }
        // the middle of the ring: where it would hold the most (a guardian counts for three), and of two alike the nearer
        static List<(double x, double y)> snakePick(Game s, Weapon w, WNums ws) {
          var h = s.hero; double R = snakeWide(s, w, ws); var near = new List<(double d, Foe e)>(); var all = new List<Foe>(); var L = new List<(double x, double y)>();
          forEnemiesNear(s, h.x, h.y, ws.reach * s.stats.area + R, e => { if (!snakeFair(e)) return; all.Add(e); double d = Hypot(e.x - h.x, e.y - h.y); if (d < ws.reach * s.stats.area && inSight(s, e)) near.Add((d, e)); });
          var N = near.OrderBy(p => p.d).ThenBy(p => p.e.id).Take(SNAKE.look).ToList();
          while (L.Count < ws.count) {
            double best = -1e9, bx = 0, by = 0;
            foreach (var (d0, c) in N) {
              double n = 0, x = 0, y = 0;
              foreach (var o in all) if (Hypot(o.x - c.x, o.y - c.y) < R * 0.9 && !L.Exists(p => Hypot(o.x - p.x, o.y - p.y) < R)) { n++; x += o.x; y += o.y; }
              if (n == 0 || L.Exists(p => Hypot(c.x - p.x, c.y - p.y) < R * 1.6)) continue;
              double v = n + (c.boss ? 3 : 0) - d0 * 0.02;
              if (v > best) { best = v; bx = x / n; by = y / n; }
            }
            if (best == -1e9) break;
            double dx = h.x - bx, dy = h.y - by, d = Or(Hypot(dx, dy), 1), m = Min(10, d * 0.2);   // a little ahead of them: they are after him
            L.Add((bx + dx / d * m, by + dy / d * m));
          }
          return L;
        }
        static void snakeStep(Game s, Weapon w, WNums ws, Snake S, double dt) {
          S.t += dt;
          if (S.st == "go" || S.st == "ring") {
            S.d += ws.speed * dt;
            double round = Min(PI * 2, (S.d - S.len) / S.R); var (x, y) = snakeWay(S, Min(S.d, S.len + PI * 2 * S.R));
            if (S.st == "go" && round > 0) { S.st = "ring"; S.t = 0; s.events.Add("snakering"); }
            forEnemiesNear(s, x, y, SNAKE.bite + 12, e => { if (snakeFair(e) && Hypot(e.x - x, e.y - y) < SNAKE.bite + e.r) snakeGraze(s, ws, S, e); });
            if (S.st == "go") return;
            S.n = 0;
            forEnemiesNear(s, S.cx, S.cy, S.R + 26, e => {
              if (!snakeFair(e)) return;
              double ex = e.x - S.cx, ey = e.y - S.cy, d = Or(Hypot(ex, ey), 1); bool in_ = d < S.R;
              if (in_) { S.n++; snakeHold(e, T(ws.charm)); }
              double a = ((Atan2(ey, ex) - S.a0) * S.dir % (PI * 2) + PI * 4) % (PI * 2);
              if (a > round) return;   // not laid there yet
              double lim = in_ ? S.R - e.r * 0.7 - SNAKE.half : S.R + e.r * 0.7 + SNAKE.half;
              if (in_ ? d <= lim : d >= lim) return;
              if (!e.boss) { double m = Max(1, lim) / d; e.x = S.cx + ex * m; e.y = S.cy + ey * m; }
              snakeGraze(s, ws, S, e);
            });
            if (round < PI * 2) return;
            S.t = 0; s.snakeRings++; s.snakeIn += S.n; s.snakeBest = Max(s.snakeBest, S.n);
            if (S.n > 0) { S.st = "squeeze"; s.events.Add("snakebite"); } else snakeOff(s, w, ws, S);   // they have all slipped out: it goes hungry
            return;
          }
          if (S.st == "squeeze") {
            double j = Min(ws.squeeze, S.t / ws.beat), q = Min(1, (j - Floor(j)) * 2.2), u = (Min(ws.squeeze, Floor(j)) + q * q * (3 - 2 * q)) / ws.squeeze;   // it tightens by jerks
            double end = Min(S.R * 0.7, SNAKE.tight + SNAKE.room * Sqrt(S.n) * 2); var L = new List<Foe>();
            S.rr = S.R + (end - S.R) * Min(1, u);
            forEnemiesNear(s, S.cx, S.cy, S.R + 10, e => {
              if (!snakeFair(e)) return;
              double ex = e.x - S.cx, ey = e.y - S.cy, d = Or(Hypot(ex, ey), 1), lim = Max(1, S.rr - e.r * 0.5);
              if (d > S.R + (e.boss ? e.r : 0)) return;
              L.Add(e);
              if (e.boss) return;
              snakeHold(e, true);
              if (d > lim) { e.x = S.cx + ex / d * lim; e.y = S.cy + ey / d * lim; }
            });
            S.n = L.Count;
            if (S.t < ws.beat * (S.k + 1)) return;
            S.k++;
            double k0 = s.kills, dmg = ws.dmg * (1 + ws.each * Min(ws.crowd, Max(0, L.Count - 1))); var gold = L.FindAll(e => e.gildT > 0);
            foreach (var e in L) damageEnemy(s, e, dmg, 0, 0, 0);
            double got = s.kills - k0;
            int rich = gold.FindAll(e => e.dead).Count;   // Змеёвка: a golden one is two meals
            s.snakeKills += got; w.ate = Or(w.ate, 0) + got + rich; s.gildFed += rich;
            addFx(s, new Fx { type = "snakesqueeze", x = S.cx, y = S.cy, r = S.rr, n = S.k, t = 0, life = 0.3 });
            s.events.Add("snakecrunch" + (int)((S.k - 1) % 3));
            if (S.k >= ws.squeeze || L.Count == got) snakeOff(s, w, ws, S);
            return;
          }
          if (S.t >= SNAKE.dive) S.st = "gone";
        }
        static void snakeHold(Foe e, bool still) {   // `still`: it stands and bites nobody; while the ring is being laid those inside only wade
          if (e.boss) return;
          if (still) e.luchT = 0.1;
          e.slowT = Max(Or(e.slowT, 0), 0.1); e.slowBy = "coil";
        }
        static void snakeGraze(Game s, WNums ws, Snake S, Foe e) {   // once by each snake
          if (e.snakeG == S.id) return;
          e.snakeG = S.id; s.snakeGrazed++;
          damageEnemy(s, e, ws.dmg * ws.graze, 0, 0, 0);
          if (s.t - s.snakeSnd > 0.09) { s.snakeSnd = s.t; s.events.Add("snakegraze"); }
        }
        static void snakeOff(Game s, Weapon w, WNums ws, Snake S) {   // back into the ground, fed or not
          double ate = Or(w.ate, 0), top = Ceil(ws.cap / ws.grow), fat = Or(w.fat, 0);
          S.st = "dive"; S.t = 0; w.ate = 0;
          w.fat = ate > 0 ? Min(top, fat + ate) : Max(0, fat - ws.thin);
          s.events.Add(w.fat > fat ? "snakefed" : "snakedive");
          if (!T(ws.burst)) return;
          double k0 = s.kills, B = ws.burst * s.stats.area;
          forEnemiesNear(s, S.cx, S.cy, B + 10, e => { if (snakeFair(e) && Hypot(e.x - S.cx, e.y - S.cy) < B + e.r) { double x = e.x - S.cx, y = e.y - S.cy, d = Or(Hypot(x, y), 1); s.snakeFlew++; damageEnemy(s, e, ws.dmg * ws.scale, x / d, y / d, 60); } });
          s.snakeKills += s.kills - k0;
          addFx(s, new Fx { type = "snakescales", x = S.cx, y = S.cy, r = B, t = 0, life = 0.5 });
          s.events.Add("snakeburst");
        }
    }
}
