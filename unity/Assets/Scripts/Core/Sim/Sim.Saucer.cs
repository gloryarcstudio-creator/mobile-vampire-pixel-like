// core.js: Яблочко на блюдечке (C353): sauJuice, sauSize, sauTake, sauForce, sauStrike, sauClang, sauEat, sauSystem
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
        // ---------- Яблочко на блюдечке: a painted saucer under his feet, an apple that rolls on it ----------
        // `s.sau`: st 'lay' (it spreads out) | 'roll' | 'bite' (in his hand), t how long in it, left s to go, x, y the apple's place on the saucer from its middle,
        // which is under his feet (across the ground y is × `squash`), vx, vy its way, tx, ty the tilt, n foes struck, ripe told, run how far it has rolled,
        // rot how it is turned, row foes struck without a break, rowAt the last, at, ax, ay the last ring of the rim. On a foe: `e.sauAt` till when it won't strike it again
        internal static double sauJuice(Saucer k) => Min(1, k.n / CONFIG.props.saucer.need);
        internal static double sauSize(Saucer k) { var z = CONFIG.props.saucer.size; return z[0] + (z[1] - z[0]) * sauJuice(k); }
        internal static void sauTake(Game s) {
          var h = s.hero; var C = CONFIG.props.saucer; var k = s.sau;
          s.sauN++;
          if (k != null && k.st != "bite") { k.left = C.t; s.events.Add("saumore"); return; }   // a second one: the time begins again, the apple stays
          double l = Or(Hypot(h.dirX, h.dirY), 1);
          s.sau = new Saucer { st = "lay", t = 0, left = C.t, x = -h.dirX / l * C.start, y = -h.dirY / l * C.start, vx = 0, vy = 0, tx = 0, ty = 0, n = 0, ripe = false, run = 0, rot = 0, row = 0, rowAt = -9, at = -9, ax = 0, ay = 0 };
          s.events.Add("sautake");
        }
        static double sauForce(Foe e) { var C = CONFIG.props.saucer; return e.boss ? C.boss : e.elite ? C.elite : 1; }
        static void sauStrike(Game s, Saucer k, CfgPropsSaucer C) {   // whoever it rolls into
          var h = s.hero; double x = h.x + k.x, y = h.y + CONFIG.bog.foot + k.y * C.squash, v = Hypot(k.vx, k.vy), r = sauSize(k); var near = new List<Foe>(); var src = s.dmgSrc;
          if (v < C.least) return;
          double ux = k.vx / v, uy = k.vy / v;
          forEnemiesNear(s, x, y, r + 16, e => { if (swordFair(e) && !(e.sauAt > s.t) && Hypot(e.x - x, (e.y + e.r * 0.8 - y) / C.squash) < r + e.r * 0.7) near.Add(e); });
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var e in near) {
            if (e.dead) continue;
            double sd = (e.x - x) * -uy + (e.y - y) * ux >= 0 ? 1 : -1, nx = ux * 0.8 - uy * sd * 0.6, ny = uy * 0.8 + ux * sd * 0.6, K0 = s.kills;   // on its way, and aside
            e.sauAt = s.t + C.again; if (!e.prop) { k.n++; s.sauHits++; s.sauBest = Max(s.sauBest, k.n); }
            if (s.t - k.rowAt > 0.9) k.row = 0;
            k.row++; k.rowAt = s.t;
            damageEnemy(s, e, (C.dmg + C.fast * v) * (1 + C.ripe * sauJuice(k)) * enemyHpMul(s) * sauForce(e), nx, ny, e.boss || e.prop ? 0 : C.kb);
            if (!e.dead && !e.boss && !e.prop) e.dazeT = Max(Or(e.dazeT, 0), C.daze * (e.elite ? 0.5 : 1));
            s.sauKills += s.kills - K0;
            addFx(s, new Fx { type = "sauhit", x = e.x, y = e.y, a = Atan2(uy, ux), n = k.row, t = 0, life = 0.35 });
            if (inSight(s, e)) s.events.Add("sauhit" + (int)Min(5, k.row - 1));   // each a note higher
          }
          s.dmgSrc = src;
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - x, (z.y - y + 6) / C.squash) < r + z.r + 2) {   // a shot in its way
            z.dead = true; s.sauShots++;
            addFx(s, new Fx { type = "goatshot", x = z.x, y = z.y, tx = ux, ty = uy, t = 0, life = 0.4 }); s.events.Add("saushot");
          }
          if (!k.ripe && k.n >= C.need) { k.ripe = true; s.sauRipe++; addFx(s, new Fx { type = "sauripe", x = x, y = y, t = 0, life = 0.8 }); s.events.Add("sauripe"); }
        }
        static void sauClang(Game s, Saucer k, CfgPropsSaucer C, double nx, double ny) {   // hard against the rim
          var h = s.hero; var Q = C.clang; double x = h.x + nx * C.r, y = h.y + CONFIG.bog.foot + ny * C.r * C.squash; var near = new List<Foe>(); var src = s.dmgSrc;
          k.at = s.t; k.ax = nx; k.ay = ny; s.sauClangs++;
          forEnemiesNear(s, x, y, Q.r + 14, e => { if (swordFair(e) && !e.prop && Hypot(e.x - x, (e.y + e.r * 0.8 - y) / C.squash) < Q.r + e.r * 0.5) near.Add(e); });
          s.dmgSrc = null;
          foreach (var e in near) {
            if (e.dead) continue;
            double K0 = s.kills; s.sauRang++;
            damageEnemy(s, e, Q.dmg * enemyHpMul(s) * sauForce(e), nx, ny, e.boss ? 0 : Q.push);
            if (!e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), Q.daze * (e.elite ? 0.5 : 1));
            s.sauKills += s.kills - K0;
          }
          s.dmgSrc = src;
          addFx(s, new Fx { type = "sauclang", x = x, y = y, a = Atan2(ny, nx), r = Q.r, n = near.Count, t = 0, life = 0.5 });
          s.events.Add("sauclang");
        }
        static void sauEat(Game s, Saucer k, CfgPropsSaucer C) {   // a bite, and nothing is left but the pips
          var h = s.hero; double q = sauJuice(k);
          if (chMod(s, "potions", 1, (a, v) => a * v) > 0) { double was = h.hp; h.hp = Min(h.maxHp, h.hp + C.heal[0] + (C.heal[1] - C.heal[0]) * q); s.sauAte += h.hp - was; }   // «Без зелий» holds here too
          if (hungerOn(s)) feedHero(s, CONFIG.hut.food);
          if (k.ripe) for (int i = 0; i < C.seeds; i++) { double a = i / C.seeds * PI * 2; dropGem(s, h.x + Cos(a) * 24, h.y + Sin(a) * 18, C.gem); s.sauSeeds++; }
          addFx(s, new Fx { type = "saueat", x = h.x, y = h.y, n = k.ripe ? 1 : 0, t = 0, life = 0.8 });
          s.events.Add("saueat");
        }
        internal static void sauSystem(Game s, double dt) {
          var C = CONFIG.props.saucer; var h = s.hero; var k = s.sau;
          k.t += dt;
          if (k.st == "lay") { if (k.t >= C.lay) { k.st = "roll"; k.t = 0; } return; }
          if (k.st == "bite") { if (k.t >= C.bite) { if (h.hp > 0) sauEat(s, k, C); s.sau = null; } return; }
          double l = Or(Hypot(h.dirX, h.dirY), 1), on = h.moving && h.fly == null && h.hp > 0 ? (h.dashT > 0 ? C.dash : 1) : 0, m = Min(1, C.lean * dt);
          k.tx += (h.dirX / l * on - k.tx) * m; k.ty += (h.dirY / l * on - k.ty) * m;   // down the way he runs
          k.vx += (k.tx * C.tilt - k.x * C.bowl - k.vx * C.drag) * dt; k.vy += (k.ty * C.tilt - k.y * C.bowl - k.vy * C.drag) * dt;
          k.x += k.vx * dt; k.y += k.vy * dt;
          double d = Hypot(k.x, k.y), R = C.r - sauSize(k);
          if (d > R) {   // against the rim
            double nx = k.x / d, ny = k.y / d, vn = k.vx * nx + k.vy * ny;
            k.x = nx * R; k.y = ny * R;
            if (vn > 0) { k.vx -= nx * vn * (1 + C.bounce); k.vy -= ny * vn * (1 + C.bounce); if (vn > C.clang.hard && s.t - k.at > C.clang.rest) sauClang(s, k, C, nx, ny); }
          }
          double v = Hypot(k.vx, k.vy), r0 = Floor(k.run / C.rumble);
          k.rot += (k.vx + k.vy * 0.35) / sauSize(k) * dt; k.run += v * dt; if (Floor(k.run / C.rumble) != r0 && v > 60) s.events.Add("sauroll" + (int)((r0 + 1) % 3));
          sauStrike(s, k, C);
          if ((k.left -= dt) <= 0) { k.st = "bite"; k.t = 0; s.events.Add("saulast"); }
        }
    }
}
