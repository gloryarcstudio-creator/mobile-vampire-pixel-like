// core.js: Кубарь (C337): kubarFair, kubarPow, kubarWide, kubarAim, kubarOff, kubarAct, kubarStep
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
        // Кубарь: w.tops, those about now (see State.cs); a foe it has struck carries the number of the dash (e.kubN). `slow`: under this speed it spins on the
        // spot; `drag`, `curl`, `coil`: how it loses speed and turns, the more the slower; `rest`: s before it can be lashed again; `lane` × `see`: the way before it
        // that is looked at for foes, of the `look` nearest; `dizzy` s they stand; `far`: a sleeper left so far behind dashes after him; `near`: it rolls no nearer than
        // this; `warn`: s before it falls it begins to reel; past `leash` from him it curls back, `home` rad a s; off one foe it glances at the next within `hop`
        // ahead, `lose`: speed left after a blow; `stick`: and after a guardian, against whom it comes to rest and grinds with `hard` of a blow
        internal sealed class KubarK { public readonly double slow = 70, drag = 1.3, curl = 0.9, coil = 2.6, rest = 0.6, lane = 12, see = 95, dizzy = 0.45, down = 0.7, warn = 1.2, whip = 14, far = 105, near = 24, leash = 74, home = 5, hop = 60, lose = 0.985, stick = 0.3, hard = 0.55; public readonly int look = 16; }
        internal static readonly KubarK KUBAR = new KubarK();
        static bool kubarFair(Foe o) => swordFair(o) && o.state != "hide" && o.state != "sky";
        static double kubarPow(WNums ws, KubarTop T) => 1 + ws.grow * Min(ws.most, T.row);
        static double kubarWide(Game s, WNums ws, KubarTop T) => (ws.r + 0.35 * Min(ws.most, T.row)) * s.stats.area;
        static (double x, double y)? kubarAim(Game s, double x, double y) {   // down the lane with the most foes in it, sooner the way he runs
          var h = s.hero; var near = new List<(double d, Foe e)>(); double hl = Or(Hypot(h.dirX, h.dirY), 1);
          forEnemiesNear(s, x, y, KUBAR.see, e => { if (kubarFair(e) && !e.prop && inSight(s, e)) near.Add((Hypot(e.x - x, e.y - y), e)); });
          var all = near.OrderBy(p => p.d).ThenBy(p => p.e.id).ToList();
          double best = 0, bx = 0, by = 0;
          foreach (var (d, c) in all.Take(KUBAR.look)) {
            if (d < 1) continue;
            double ux = (c.x - x) / d, uy = (c.y - y) / d, n = 0;
            foreach (var (_, o) in all) { double ax = o.x - x, ay = o.y - y; if (ax * ux + ay * uy > 0 && Abs(ax * uy - ay * ux) < KUBAR.lane + o.r) n += o.boss ? 3 : 1; }
            if (h.moving && (ux * h.dirX + uy * h.dirY) / hl > 0.8) n *= 1.4;
            if (n > best) { best = n; bx = ux; by = uy; }
          }
          return best > 0 ? (bx, by) : null;
        }
        static void kubarOff(Game s, WNums ws, KubarTop K, double ax, double ay) {   // away with it
          K.vx = ax * ws.speed; K.vy = ay * ws.speed; K.sp = ws.spin * s.stats.dur; K.lt = 0; K.n = ++s.kubarSeq; K.dir = -K.dir; K.beat = ws.beat; K.zz = 0; K.tap = 0;
        }
        internal static void kubarAct(Game s, Weapon w, WNums ws, double dt) {
          var h = s.hero; var L = w.tops ??= new List<KubarTop>();
          foreach (var K in L) kubarStep(s, ws, K, dt);
          if (L.Exists(K => K.st == "gone")) w.tops = L.FindAll(K => K.st != "gone");
          if (w.tops.FindAll(K => K.st == "spin").Count >= ws.count) return;   // none to wind up
          if ((w.cd -= dt) > 0) return;
          var a = kubarAim(s, h.x, h.y);
          if (a == null) { w.cd = 0.2; return; }
          var (ax, ay) = a.Value; s.kubarN++;
          var N = new KubarTop { id = s.kubarN, x = h.x + ax * 6, y = h.y + ay * 6, vx = 0, vy = 0, dir = s.kubarN % 2 != 0 ? 1 : -1, sp = 0, row = 0, n = 0, lt = 0, beat = 0, st = "spin", t = 0, zz = 0, tap = 0 };
          kubarOff(s, ws, N, ax, ay); w.tops.Add(N);
          w.cd = ws.cd * s.stats.cd;
          s.events.Add("kubarthrow");
        }
        static void kubarStep(Game s, WNums ws, KubarTop K, double dt) {
          var h = s.hero; double k0 = s.kills;
          K.t += dt;
          if (K.st == "down") { if (K.t >= KUBAR.down) K.st = "gone"; return; }
          K.lt += dt; K.sp -= dt;
          if (K.sp < KUBAR.warn && K.sp + dt >= KUBAR.warn) s.events.Add("kubarwob");
          double v = Hypot(K.vx, K.vy), dx = h.x - K.x, dy = h.y - K.y, d = Or(Hypot(dx, dy), 1), R = kubarWide(s, ws, K), dmg = ws.dmg * kubarPow(ws, K); bool fast = v > KUBAR.slow;
          if (K.sp <= 0) {   // nobody came to it
            K.st = "down"; K.t = 0; K.vx = K.vy = 0; s.kubarFell++; s.events.Add("kubarfall");
            return;
          }
          if (!fast && K.lt > KUBAR.rest && (T(K.tap) || d < ws.reach * s.stats.area) && h.hp > 0 && h.fly == null && !(s.shaft != null && T(s.shaft.ride))) {   // the whip
            double hl = Or(Hypot(h.dirX, h.dirY), 1); var (ax, ay) = kubarAim(s, K.x, K.y) ?? (h.dirX / hl, h.dirY / hl);
            K.row++; s.kubarLash++; s.kubarBest = Max(s.kubarBest, K.row);
            var hit = new List<Foe>();
            forEnemiesNear(s, (h.x + K.x) / 2, (h.y + K.y) / 2, d / 2 + KUBAR.whip + 6, e => {   // those between them
              if (!kubarFair(e)) return;
              double ex = e.x - h.x, ey = e.y - h.y, q = Max(0, Min(1, -(ex * dx + ey * dy) / (d * d)));
              if (Hypot(ex + dx * q, ey + dy * q) < KUBAR.whip + e.r) hit.Add(e);
            });
            foreach (var e in hit) { double l = Or(Hypot(e.x - h.x, e.y - h.y), 1); damageEnemy(s, e, ws.dmg * ws.crack, (e.x - h.x) / l, (e.y - h.y) / l, ws.kb); }
            addFx(s, new Fx { type = "kubarlash", x = h.x, y = h.y, tx = K.x, ty = K.y, n = K.row, dir = K.dir, t = 0, life = 0.3 });
            s.events.Add("kubarlash" + (int)(Min(8, K.row) - 1));
            if (T(ws.wake) && K.zz > 0) {   // Спящий кубарь: rudely woken
              double wide = ws.wake * s.stats.area; var all = new List<Foe>();
              forEnemiesNear(s, K.x, K.y, wide, e => { if (kubarFair(e) && Hypot(e.x - K.x, e.y - K.y) < wide + e.r) all.Add(e); });
              foreach (var e in all) { double ex = e.x - K.x, ey = e.y - K.y, l = Or(Hypot(ex, ey), 1); damageEnemy(s, e, dmg, ex / l, ey / l, ws.kb * 1.6); }
              s.kubarWakes++; addFx(s, new Fx { type = "kubarwake", x = K.x, y = K.y, r = wide, t = 0, life = 0.5 }); s.events.Add("kubarwake");
            }
            kubarOff(s, ws, K, ax, ay);
            s.kubarKills += s.kills - k0;
            return;
          }
          if (fast) {
            if (d > KUBAR.leash && K.vx * dx + K.vy * dy < 0) K.dir = K.vx * dy - K.vy * dx < 0 ? -1 : 1;
            double turn = K.dir * (d > KUBAR.leash && K.vx * dx + K.vy * dy < 0 ? KUBAR.home : KUBAR.curl + KUBAR.coil * Max(0, 1 - v / ws.speed)) * dt, c = Cos(turn), n = Sin(turn), m = 1 - KUBAR.drag * dt, x0 = K.x, y0 = K.y;
            (K.vx, K.vy) = ((K.vx * c - K.vy * n) * m, (K.vx * n + K.vy * c) * m);
            K.x += K.vx * dt; K.y += K.vy * dt;
            if ((K.beat -= dt) <= 0) { K.beat = 0.07; addFx(s, new Fx { type = "kubartrack", x = x0, y = y0, tx = K.vx / v, ty = K.vy / v, t = 0, life = 1.1 }); }
            var hit = new List<Foe>();
            forEnemiesNear(s, K.x, K.y, R + 4, e => { if (kubarFair(e) && e.kubN != K.n && Hypot(e.x - K.x, e.y - K.y) < R + e.r) hit.Add(e); });
            foreach (var e in hit) {   // aside with it, on the side it stands
              double side = (e.x - K.x) * -K.vy + (e.y - K.y) * K.vx < 0 ? -1 : 1, nx = (-K.vy * side + K.vx * 0.5) / v, ny = (K.vx * side + K.vy * 0.5) / v;
              e.kubN = K.n; s.kubarHits++;
              if (!e.boss && !e.prop) e.luchT = Max(Or(e.luchT, 0), KUBAR.dizzy);
              damageEnemy(s, e, dmg, nx, ny, ws.kb);
              if (s.t - s.kubarSnd > 0.07) { s.kubarSnd = s.t; s.events.Add("kubarhit" + (int)(K.n % 3)); }
            }
            if (hit.Exists(e => e.boss)) { K.vx *= KUBAR.stick; K.vy *= KUBAR.stick; }
            else if (hit.Count > 0 && d < KUBAR.leash) {   // glances off at the next one
              Foe b = null; double bd = KUBAR.hop;
              forEnemiesNear(s, K.x, K.y, KUBAR.hop, e => {
                if (e.kubN == K.n || e.prop || !kubarFair(e)) return;
                double ex = e.x - K.x, ey = e.y - K.y, l = Hypot(ex, ey);
                if (l < bd && ex * K.vx + ey * K.vy > -0.3 * l * v) { bd = l; b = e; }
              });
              double m2 = Hypot(K.vx, K.vy) * KUBAR.lose;
              if (b != null) { double l = Or(bd, 1); K.vx = (b.x - K.x) / l * m2; K.vy = (b.y - K.y) / l * m2; } else { K.vx *= KUBAR.lose; K.vy *= KUBAR.lose; }
            }
            s.kubarKills += s.kills - k0;
            return;
          }
          // on the spot
          double tx = 0, ty = 0;
          if (K.zz == 0) s.events.Add(T(ws.lull) ? "kubarsleep" : "kubarslow");
          K.zz += dt;
          if (T(ws.lull)) {
            if (d > KUBAR.far && K.lt > KUBAR.rest) { kubarOff(s, ws, K, dx / d, dy / d); return; }   // left behind: after him
            forEnemiesNear(s, K.x, K.y, ws.lull * s.stats.area, e => {
              if (!kubarFair(e) || e.boss || e.prop) return;
              double ex = K.x - e.x, ey = K.y - e.y, l = Hypot(ex, ey);
              if (l < R + e.r) { e.luchT = Max(Or(e.luchT, 0), 0.1); return; }
              if (l > ws.lull * s.stats.area) return;
              double m = Min(l - R, ws.pull * (T(e.elite) ? 0.5 : 1) * dt) / l; e.x += ex * m; e.y += ey * m;
            });
          } else if (d > KUBAR.near) { tx = dx / d * ws.drift; ty = dy / d * ws.drift; }
          double u = Min(1, dt * 3);
          K.vx += (tx - K.vx) * u; K.vy += (ty - K.vy) * u; K.x += K.vx * dt; K.y += K.vy * dt;
          if ((K.beat -= dt) > 0) return;
          K.beat += ws.beat;
          var ground = new List<Foe>();
          forEnemiesNear(s, K.x, K.y, R + 4, e => { if (kubarFair(e) && Hypot(e.x - K.x, e.y - K.y) < R + e.r) ground.Add(e); });
          foreach (var e in ground) { s.kubarGrinds++; damageEnemy(s, e, dmg * (e.boss ? KUBAR.hard : ws.grind), 0, 0, 0); }
          if (ground.Count > 0 && s.t - s.kubarSnd > 0.12) { s.kubarSnd = s.t; s.events.Add("kubargrind"); }
          s.kubarKills += s.kills - k0;
        }
    }
}
