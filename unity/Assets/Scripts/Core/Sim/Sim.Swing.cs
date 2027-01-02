// core.js: событие «Качели» (C414): kchOn, kchShare, kchFit, kchPlace, kchBlow, kchNear, kchSweep, kchRide, kchLeap, kchLand, kchRider, kchBoard, kchFling, kchSystem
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
        // Качели (maps with `swing`): a village swing in a glade; a foe swings there by itself until he steps on; he leans the way he flies and it goes higher, over the top in the end. The fields of `s.kch`: see State.cs. Placed by a hash of the run's seed (no s.rng)
        internal static bool kchOn(Game s) { var S = s.kch; return S != null && (S.st == "ride" || S.st == "sun" || S.st == "fly"); }
        static double kchShare(KchSwing S) { var C = CONFIG.swing; return Max(0, Min(1, (S.A - C.amp) / (C.up * C.need))); }   // 0 it hardly moves, 1 as high as it goes
        static bool kchFit(Foe e) => lassoable(e, 99) && !ENEMIES[e.type].@float && !(e.pitT > 0) && !(e.dazeT > 0) && !(e.fearT > 0) && !T(e.lost) && e.thrall == null && !e.calm;
        static Foe kchWho(Game s, KchSwing S) { if (!T(S.rid)) return null; foreach (var o in s.enemies) if (o.id == S.rid && !o.dead && o.lasso != null && o.lasso.ph == "kch") return o; return null; }
        internal static KchSwing kchPlace(Game s, double n)
        {
          var C = CONFIG.swing; var h = s.hero; double u(double j) => bogHash(s.bogSeed, 9800 + n, j); double a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.2 : u(1) * PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]), x = h.x + Cos(a) * d, y = h.y + CONFIG.bog.foot + Sin(a) * d * 0.8;
          bool by(double ox, double oy) => Hypot(ox - x, oy - y) < 80;
          if (s.hut != null && by(s.hut.x, s.hut.y) || s.dw != null && by(s.dw.x, s.dw.y) || s.organ != null && by(s.organ.x, s.organ.y) || s.gate != null && by(s.gate.x, s.gate.y)) return null;
          if (closingOn(s) && Hypot(x - s.closeX, y - s.closeY) > closeRing(s.t + 30).r - C.far[2]) return null;
          return new KchSwing { n = n, x = x, y = y, st = "up", t = 0, rt = 0, sg = u(3) < 0.5 ? -1 : 1, a = 0, A = 0, ph = 0, w = 0, half = 0, on = 0, off = 0, q = 0, miss = 0, top = false, dir = 1, hit = new List<double>(), now = 0, rid = 0, rw = 0.6, x0 = 0, y0 = 0, z0 = 0, x1 = 0, y1 = 0, p = 0, sun = false, z = 0, eye = 0, k = 0, kt = 9, seed = u(0) };
        }
        static void kchBlow(Game s, List<Foe> L, double x, double y, double share, double kb, double ux)   // each of them struck once: `share` of its health; thrown away from x, y (or along ux)
        {
          var C = CONFIG.swing; var src = s.dmgSrc; double k0 = s.kills; s.dmgSrc = null;
          foreach (var e in L) {
            double X = e.x - x, Y = e.y - y, l = Or(Hypot(X, Y), 1), vx = X / l, vy = Y / l; if (T(ux)) { vx = ux; vy = Y > 0 ? 0.45 : -0.45; double m = Hypot(vx, vy); vx /= m; vy /= m; }
            s.pureHit = true; damageEnemy(s, e, Max(C.dmg * enemyHpMul(s), e.maxHp * share) * (e.boss ? C.big : T(e.elite) ? C.tough : 1), vx, vy, e.boss ? 0 : kb * (T(e.elite) ? 0.4 : 1));
          }
          s.dmgSrc = src; s.kchKills += s.kills - k0; s.kchHits += L.Count;
        }
        static List<Foe> kchNear(Game s, double x, double y, double r) { var L = new List<Foe>(); forEnemiesNear(s, x, y, r + 14, e => { if (!e.dead && !e.prop && !e.sleep && !e.under && !(e.lasso != null && e.lasso.ph == "kch") && Hypot(e.x - x, e.y - y) < r + e.r) L.Add(e); }); return L; }
        static void kchSweep(Game s, KchSwing S)   // the plank flies low: whom does it meet?
        {
          var C = CONFIG.swing; var h = s.hero; double k = S.st == "sun" ? 1 : kchShare(S), y = S.y - CONFIG.bog.foot; var L = kchNear(s, h.x, y, C.wide).FindAll(e => !S.hit.Contains(e.id)); if (L.Count == 0) return;
          foreach (var e in L) S.hit.Add(e.id);
          kchBlow(s, L, h.x, y, C.hit[0] + (C.hit[1] - C.hit[0]) * k, C.kb[0] + (C.kb[1] - C.kb[0]) * k, S.dir); S.now += L.Count; s.kchBest = Max(s.kchBest, S.now);
          if (L.Exists(e => e.boss) && S.st == "ride") { S.q = Max(0, S.q - 1); S.top = false; s.events.Add("kchbonk"); } else s.events.Add(k < 0.34 ? "kchhit0" : k < 0.75 ? "kchhit1" : "kchhit2");
        }
        static void kchRide(Game s, Hero h, double ix, double iy, bool dash, double dt)   // on the plank: the stick only leans him, and a dash is a leap off
        {
          var C = CONFIG.swing; var S = s.kch; double y = S.y - CONFIG.bog.foot; S.t += dt; S.kt += dt;
          if (S.st == "ride") {
            double k = kchShare(S); S.rt += dt; S.half += dt; S.A += (C.amp + C.up * S.q - S.A) * Min(1, dt * 3);
            S.ph += PI / (C.beat[0] + (C.beat[1] - C.beat[0]) * k) * dt;
            double w = Floor(S.ph / PI + 0.5), a0 = S.a; S.dir = (w % 2 != 0 ? -1 : 1) * S.sg; S.a = S.sg * S.A * Sin(S.ph);
            if (w != S.w) {   // at the top of it: was that in time?
              if (S.w > 0) {
                bool good = S.on >= C.good * S.half, bad = !good && S.off >= C.bad * S.half; S.k = good ? 1 : bad ? 3 : 2; S.kt = 0;
                if (good) { S.q = Min(C.need, S.q + 1); S.miss = 0; s.kchGood++; s.events.Add("kchgood" + (int)(S.q - 1)); } else { S.q = Max(0, S.q - (bad ? 2 : 1)); S.miss++; if (bad) s.kchBad++; else s.kchMiss++; s.events.Add("kchmiss"); }
                if (S.q >= C.need && !S.top) { s.kchTop++; s.events.Add("kchtop"); } S.top = S.q >= C.need;
                if (S.miss >= C.lose || S.rt >= C.most) { s.kchFell++; s.kchReel = s.t + C.reel; h.iframes = Max(h.iframes, C.safe); foreach (var e in kchNear(s, h.x, y, 30)) if (!e.boss) { double X = e.x - h.x, Y = e.y - y, l = Or(Hypot(X, Y), 1); e.kbx = X / l * C.kb[0]; e.kby = Y / l * C.kb[0]; } h.x = S.x + C.len * Sin(S.a) * 0.6; h.y = y; S.st = "gone"; S.t = 0; S.z = 0; addFx(s, new Fx { type = "kchland", x = h.x, y = S.y, r = 14, k = 0, t = 0, life = 0.5 }); s.events.Add("kchfell"); return; }
              } else s.events.Add("kchcreak");
              S.w = w; S.half = S.on = S.off = 0; S.hit = new List<double>();
            }
            if (ix * S.dir > C.lean) S.on += dt; else if (ix * S.dir < -C.lean) S.off += dt;
            if (dash && S.w > 0) { kchLeap(s, h, iy, false); return; }
            if (S.top && a0 * S.dir < 0 && S.a * S.dir >= 0 && ix * S.dir > C.lean) { S.st = "sun"; S.t = 0; S.hit = new List<double>(); s.events.Add("kchover"); }
          } else if (S.st == "sun") {
            double u = Min(1, S.t / C.loop), full = PI * 2 + 0.9, b0 = S.a; S.a = S.dir * full * (u + 0.08 * Sin(PI * 2 * u));
            if (Abs(b0) < PI && Abs(S.a) >= PI) { S.hit = new List<double>(); s.events.Add("kchsun"); addFx(s, new Fx { type = "kchleaves", x = S.x, y = S.y, seed = S.seed, t = 0, life = 1.4 }); }
            if (u >= 1) { S.a -= S.dir * PI * 2; s.kchSuns++; kchLeap(s, h, iy, true); return; }
          } else {
            double u = Min(1, S.t / C.air); h.x = S.x0 + (S.x1 - S.x0) * u; h.y = S.y0 + (S.y1 - S.y0) * u; S.z = S.z0 * (1 - u) + 56 * u * (1 - u); S.a *= 1 - Min(1, dt * 1.5);
            if (u >= 1) kchLand(s, h);
            return;
          }
          h.x = S.x + C.len * Sin(S.a); h.y = y; S.z = C.len * (1 - Cos(S.a));
        }
        static void kchLeap(Game s, Hero h, double iy, bool sun)
        {
          var C = CONFIG.swing; var S = s.kch; S.p = sun ? 1 : kchShare(S); S.sun = sun; S.st = "fly"; S.t = 0; S.x0 = h.x; S.y0 = h.y; S.z0 = S.z; S.x1 = S.x + S.dir * (sun ? C.far[2] : C.far[0] + (C.far[1] - C.far[0]) * S.p); S.y1 = h.y + iy * C.aside;
          if (!sun) s.kchLeaps++; s.events.Add("kchleap");
        }
        static void kchLand(Game s, Hero h)
        {
          var C = CONFIG.swing; var S = s.kch; double mix(double[] V) => S.sun ? V[2] : V[0] + (V[1] - V[0]) * S.p; double r = mix(C.land); var L = kchNear(s, h.x, h.y, r);
          S.st = "gone"; S.t = 0; S.z = 0; h.iframes = Max(h.iframes, C.safe); kchBlow(s, L, h.x, h.y, mix(C.crush), mix(C.push), 0); S.now += L.Count; s.kchBest = Max(s.kchBest, S.now);
          addFx(s, new Fx { type = "kchland", x = h.x, y = h.y + CONFIG.bog.foot, r = r, k = S.sun ? 2 : 1, t = 0, life = 0.6 }); s.events.Add(S.sun ? "kchland1" : "kchland0");
          if (!S.sun) return;
          foreach (var e in L) if (!e.dead && !e.boss && !T(e.elite)) e.dazeT = Max(Or(e.dazeT, 0), C.daze);
          h.hp = Min(h.maxHp, h.hp + C.mend); addGold(s, C.gold);
          foreach (var g in s.gems) if (Hypot(g.x - h.x, g.y - h.y) < C.sweep) g.mag = true;
        }
        static void kchRider(Game s, KchSwing S, double dt)   // a foe would like to swing too
        {
          var C = CONFIG.swing; double y = S.y - CONFIG.bog.foot; var e = kchWho(s, S);
          if (T(S.rid) && e == null) { S.rid = 0; S.rw = C.next; }
          if (e == null) {
            S.a *= 1 - Min(1, dt * 2); if ((S.rw -= dt) > 0) return;
            double m = C.lure; foreach (var o in s.enemies) { double d = Hypot(o.x - S.x, o.y - y); if (d < m && kchFit(o)) { m = d; e = o; } }
            if (e == null) { S.rw = 0.5; return; }
            e.lasso = new Lasso { ph = "kch", m = S.n, k = 0, t = 0, x0 = e.x, y0 = e.y, x1 = 0, y1 = 0, h = 0, hit = new List<double>() }; e.kbx = e.kby = 0; e.slowT = 0; S.rid = e.id; return;
          }
          var P = e.lasso; P.t += dt;
          if (P.k == 0) { double u = Min(1, P.t / C.hop), x = S.x + C.len * Sin(S.a); e.x = P.x0 + (x - P.x0) * u; e.y = P.y0 + (y - P.y0) * u; P.h = 9 * Sin(PI * u); if (u >= 1) { P.k = 1; P.t = 0; S.ph = 0; S.a = 0; s.events.Add("kchhee"); } return; }
          double p0 = S.ph; S.ph += PI / C.idle * dt; S.a = S.sg * C.sway * Min(1, 0.4 + P.t * 0.25) * Sin(S.ph); e.x = S.x + C.len * Sin(S.a); e.y = y; P.h = C.len * (1 - Cos(S.a)); e.face = Cos(S.ph) * S.sg < 0 ? -1 : 1;
          if (Floor(p0 / PI + 0.5) != Floor(S.ph / PI + 0.5)) s.events.Add("kchcreak");
        }
        static void kchBoard(Game s, Hero h, KchSwing S)
        {
          var C = CONFIG.swing; var e = kchWho(s, S);
          S.sg = h.facing < 0 ? -1 : 1; S.rid = 0;
          if (e != null) { var P = e.lasso; P.k = 2; P.t = 0; P.x0 = e.x; P.y0 = e.y; P.x1 = S.x + S.sg * C.@throw; P.y1 = e.y + (bogHash(s.bogSeed, 9800 + S.n, 7) - 0.5) * 30; s.kchFlung++; s.events.Add("kchshoo"); }
          S.st = "ride"; S.t = 0; S.ph = 0; S.a = 0; S.A = C.amp; S.w = 0; S.half = S.on = S.off = 0; S.hit = new List<double>(); S.kt = 9; h.x = S.x; h.y = S.y - CONFIG.bog.foot; h.dashT = 0; h.snareT = 0; h.vx = h.vy = 0; s.kchRides++; s.events.Add("kchon");
        }
        static void kchFling(Game s, KchSwing S, double dt)   // the one he threw off flies into the crowd
        {
          var C = CONFIG.swing;
          foreach (var e in s.enemies) {
            var P = e.lasso; if (e.dead || P == null || P.ph != "kch" || P.k != 2) continue;
            P.t += dt; double u = Min(1, P.t / C.toss); e.x = P.x0 + (P.x1 - P.x0) * u; e.y = P.y0 + (P.y1 - P.y0) * u; P.h = 60 * u * (1 - u); if (u < 1) continue;
            e.lasso = null; kchBlow(s, new List<Foe> { e }, e.x, e.y, C.fall, 0, 0); if (!e.dead) e.dazeT = Max(Or(e.dazeT, 0), 1); kchBlow(s, kchNear(s, e.x, e.y, C.body).FindAll(o => o != e), e.x, e.y, C.bowl, 140, 0);
            addFx(s, new Fx { type = "kchland", x = e.x, y = e.y + 5, r = C.body, k = 0, t = 0, life = 0.45 }); s.events.Add("kchthud"); return;
          }
        }
        static void kchSystem(Game s, double dt)
        {
          var C = CONFIG.swing; var h = s.hero;
          if (s.kch == null) {
            if (s.finale && !s.endless) { s.kchT = s.t + C.every; return; }
            var P = kchPlace(s, s.kchN + 1); if (P == null) { s.kchT = s.t + C.again; return; }
            s.kchT = s.t + C.every; s.kchN++; s.kch = P; s.events.Add("kchup");
          }
          var S = s.kch; bool on = kchOn(s); S.eye = Max(0, Min(1, S.eye + (on ? dt / C.look[0] : -dt / C.look[1]))); kchFling(s, S, dt);
          if (on) { if (h.hp <= 0) { S.st = "gone"; S.t = 0; S.z = 0; } else if (S.st != "fly" && Cos(S.a) > Cos(C.low) && (S.st == "sun" || Abs(Cos(S.ph)) > 0.5)) kchSweep(s, S); return; }   // (not as it hangs at the turn)
          S.t += dt;
          if (S.st == "up") { if (S.t >= C.rise) { S.st = "wait"; S.t = 0; } return; }
          if (S.st == "gone") { S.a *= 1 - Min(1, dt * 3); if (S.t >= C.gone) s.kch = null; return; }
          if (h.hp > 0 && !s.over && !(h.pullT > 0) && !(h.tumT > 0) && !crkBusy(s) && !jstOn(s) && !uzdOn(s) && mortarFree(s) && !(s.knt != null || s.hdg != null) && Hypot(h.x - S.x, (h.y + CONFIG.bog.foot - S.y) / 0.8) < C.near) { kchBoard(s, h, S); return; }
          kchRider(s, S, dt);
          if (S.t >= C.life) { var e = s.enemies.Find(o => o.id == S.rid); if (e != null && e.lasso != null && e.lasso.ph == "kch") e.lasso = null; S.rid = 0; S.st = "gone"; S.t = 0; s.kchIdle++; s.events.Add("kchgone"); }
        }
    }
}
