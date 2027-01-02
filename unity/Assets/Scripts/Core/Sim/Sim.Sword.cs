// core.js: Меч-кладенец (C299): swordDraw, swordAway, swordRune, swordHit, swordFair, swordSweep, swordSystem
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // ---------- Меч-кладенец: a sword that hews by itself, longer with each foe it fells ----------
        // $"s.sword": st up → hold → fly → stuck and t how long in it; a the blade"s angle, side the side it rests on (−1, 1), w how long
        // the sweep in hand has run (−1: none), a0 → a0 + da the sweep, dur, n its number (each foe is struck once a sweep: $"e.swordN"),
        // next when the next starts, len the blade, want what it grows to, kills by this one, last when the last sweep ended (for the
        // trail); x, y, dx, dy where it flies
        internal static void swordDraw(Game s) {
          var h = s.hero; var C = CONFIG.props.sword; var W = s.sword;
          s.swordN++;
          if (W != null && (W.st == "up" || W.st == "hold")) { W.st = "hold"; W.t = 0; W.told = false; s.events.Add("swordmore"); return; }   // one is in his hands: its time winds back
          double side = h.facing < 0 ? 1 : -1;
          s.sword = new Sword { st = "up", t = 0, a = -PI / 2, side = side, w = -1, a0 = 0, da = 0, dur = 1, n = ++s.swordSeq, k = 0, next = 0.05, len = C.len, want = C.len, kills = 0, last = -9, rune = 0, x = h.x, y = h.y, dx = h.dirX, dy = h.dirY, told = false, snd = -9 };
          s.events.Add("sword");
        }
        internal static bool swordAway(Game s) => s.hero.fly != null || (s.shaft != null && s.shaft.ride != null);   // on a mortar, thrown by a geyser, down the shaft: the sword waits
        internal static double swordRune(Sword W) => Floor((W.want - CONFIG.props.sword.len) / (CONFIG.props.sword.most - CONFIG.props.sword.len) * 8 + 1e-6);   // how many of its eight runes are lit
        internal static void swordHit(Game s, Sword W, Foe e, double dmg, double nx, double ny) {
          var C = CONFIG.props.sword; var src = s.dmgSrc;
          e.swordN = W.n;
          s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
          damageEnemy(s, e, dmg * enemyHpMul(s), nx, ny, e.boss || e.prop ? 0 : C.kb);
          s.dmgSrc = src;
          if (e.prop) return;
          s.swordHits++; if (W.st == "fly") s.swordThrown++;
          if (s.t - W.snd >= 0.05) { W.snd = s.t; s.events.Add("swordhit"); }
          if (!e.dead) return;
          W.kills++; s.swordFelled++; s.swordBest = Max(s.swordBest, W.kills);
          if (W.st == "fly") return;
          W.want = Min(C.most, W.want + C.grow); s.swordLong = Max(s.swordLong, W.want);
          double r = swordRune(W);
          if (r > W.rune) { W.rune = r; s.events.Add(r >= 8 ? "swordfull" : "swordgrow"); }
        }
        internal static bool swordFair(Foe e) => !(e.dead || e.under || e.blink != null || e.thrall != null || e.calm || e.sleep || e.riseT > 0);   // whom it hews: no ally, none asleep, none passing by
        // the blade went from angle $"a" by $"da": whom and what it met
        internal static void swordSweep(Game s, Sword W, double a, double da) {
          var h = s.hero; var C = CONFIG.props.sword; double dir = da < 0 ? -1 : 1, TAU = PI * 2, R = W.len;
          bool met(double x, double y, double r) {   // did the blade pass over a thing $"r" big there?
            double dx = x - h.x, dy = y - h.y, d = Hypot(dx, dy);
            if (d > R + r) return false;
            if (d < r + 4) return true;
            double half = Asin(Min(1, (r + 1.5) / d)), q = (((Atan2(dy, dx) - a) * dir) % TAU + TAU) % TAU;
            return q <= Abs(da) + half || q >= TAU - half;
          }
          forEnemiesNear(s, h.x, h.y, R, e => {
            if (e.swordN == W.n || !swordFair(e) || !met(e.x, e.y, e.r * 0.7)) return;
            double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1), nx = dx / d - dy / d * dir * 0.5, ny = dy / d + dx / d * dir * 0.5, l = Hypot(nx, ny);   // out and along with the blade
            swordHit(s, W, e, C.dmg, nx / l, ny / l);
          });
          foreach (var z in s.hazards) if (!z.dead && !T(z.kind) && (T(z.vx) || T(z.vy)) && met(z.x, z.y, z.r)) {   // a shot is cut in two
            z.dead = true; s.swordShots++;
            addFx(s, new Fx { type = "swordcut", x = z.x, y = z.y, a = Atan2(z.vy, z.vx), t = 0, life = 0.35 });
            s.events.Add("swordclang");
          }
        }
        internal static void swordSystem(Game s, double dt) {
          var W = s.sword; var C = CONFIG.props.sword; var h = s.hero;
          if (W.st == "fly") {
            W.t += dt; W.a += dt * 17 * W.side;
            W.x += W.dx * C.fly * dt; W.y += W.dy * C.fly * dt;
            forEnemiesNear(s, W.x, W.y, W.len * C.wide, e => { if (e.swordN != W.n && swordFair(e)) swordHit(s, W, e, C.dmg * C.thrown, W.dx, W.dy); });
            if (W.t >= C.far / C.fly) { W.st = "stuck"; W.t = 0; addFx(s, new Fx { type = "swordstick", x = W.x, y = W.y, t = 0, life = 0.5 }); s.events.Add("swordstick"); }
            return;
          }
          if (W.st == "stuck") { if ((W.t += dt) >= C.stuck) { s.sword = null; addFx(s, new Fx { type = "swordgone", x = W.x, y = W.y, v = W.len, t = 0, life = 0.6 }); } return; }
          if (swordAway(s)) { W.w = -1; return; }
          W.t += dt; W.x = h.x; W.y = h.y;
          if (W.st == "up") { if (W.t >= C.up) { W.st = "hold"; W.t = 0; } return; }
          W.len = Min(W.want, W.len + dt * 14);
          double way = Atan2(h.dirY, h.dirX);
          if (W.w >= 0) {   // a sweep in hand: slow at first, then it flies
            double f(double q) => q * q * (3 - 2 * q);
            double q0 = Min(1, W.w / W.dur); W.w += dt; double q1 = Min(1, W.w / W.dur), a = W.a0 + W.da * f(q0), da = W.da * (f(q1) - f(q0));
            W.a = a + da; swordSweep(s, W, a, da);
            if (q1 >= 1) { W.w = -1; W.last = s.t; W.next = W.t + C.rest; }
          } else {
            W.a += angDiff(way + W.side * C.arc, W.a) * Min(1, dt * 14);   // it rests on his shoulder and turns with him
            if (W.t >= C.t) {   // it leaves his hands
              double l = Or(Hypot(h.dirX, h.dirY), 1);
              W.st = "fly"; W.t = 0; W.n = ++s.swordSeq; W.dx = h.dirX / l; W.dy = h.dirY / l; W.side = h.facing < 0 ? -1 : 1; s.events.Add("swordfly"); return;
            }
            if (W.t >= W.next) {
              bool round = ++W.k % C.round == 0; double dir = -W.side;
              W.n = ++s.swordSeq; s.swordSwings++;
              W.a0 = W.a; W.da = angDiff(way + dir * C.arc, W.a);
              if (W.da * dir < C.arc) W.da += dir * PI * 2;   // always across the front
              if (round) W.da += dir * PI * 2;
              W.dur = round ? C.spin : C.swing; W.w = 0; W.side = dir;
              s.events.Add(round ? "swordspin" : "swordswing");
            }
          }
          if (!W.told && C.t - W.t <= C.warn) { W.told = true; s.events.Add("swordwarn"); }
        }
    }
}
