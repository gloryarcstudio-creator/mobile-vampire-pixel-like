// core.js: Потешные огни (C308): saluteTake, saluteSet, saluteLight, saluteGaze, saluteAim, gazeHold, saluteSear, saluteRain, saluteBird, saluteSystem
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using System.Collections.Generic;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // ---------- Потешные огни: rockets set in a row as he walks, a fuse, and a crowd that stares ----------
        // s.salute: what he still holds; s.salRows: the rows on the ground (see State.cs)
        static bool saluteAway(Game s) => s.hero.fly != null || (s.shaft != null && s.shaft.ride != null);   // in the air or down the shaft: nowhere to set one
        internal static void saluteTake(Game s) {
          var h = s.hero; var C = CONFIG.props.salute; var S = s.salute;
          s.salN++;
          if (S != null) { S.left += C.n; S.t = 0; s.events.Add("salmore"); return; }
          s.salute = new Salute { left = C.n, t = 0, way = C.gap, x = h.x, y = h.y };
          s.events.Add("salute");
        }
        static void saluteSet(Game s) {   // one more in the ground, tied to the last
          var h = s.hero; var C = CONFIG.props.salute; var S = s.salute;
          var row = s.salRows.Find(r => !r.lit);
          if (row == null) s.salRows.Add(row = new SalRow { id = ++s.salSeq, pts = new List<SalRocket>(), lit = false, at = 0, seen = 0, bird = null });
          double x = h.x, y = h.y + CONFIG.bog.foot; var last = row.pts.Count > 0 ? row.pts[row.pts.Count - 1] : null;
          row.pts.Add(new SalRocket { x = x, y = y, d = last != null ? last.d + Hypot(x - last.x, y - last.y) : 0, k = row.pts.Count, t = -1, bx = x, by = y, at = s.t });
          S.way = 0; S.left--; s.salSet++;
          s.events.Add("salset");
          if (row.pts.Count >= C.n) saluteLight(s, row);
          if (S.left <= 0) s.salute = null;
        }
        static void saluteLight(Game s, SalRow row) { row.lit = true; s.events.Add("salfuse"); }
        static bool gazeFit(Foe o) => quiltFit(o) && ENEMIES[o.type].egg == null && !(o.toySt == "spin") && !(o.swapT > 0);   // who can stop and stare
        // everyone within R looks up for t s and runs to see it burst at gx, gy (sparks come down there in till s; until then no other rocket calls it away)
        static void saluteGaze(Game s, SalRow row, double x, double y, double R, double t, double gx = 0, double gy = 0, double till = 0) {
          var C = CONFIG.props.salute;
          int n = 0;
          forEnemiesNear(s, x, y, R, e => {
            if (!gazeFit(e)) return;
            if (e.gazeN != row.id) { e.gazeN = row.id; row.seen++; s.salSeen++; }
            if (till > 0 && !(s.t < e.gazeE)) { e.gazeX = gx; e.gazeY = gy; e.gazeE = s.t + till; }
            e.gazeT = Max(Or(e.gazeT, 0), t * (e.elite ? C.elite : 1)); e.state = null; n++;
          });
          s.salBest = Max(s.salBest, row.seen);
          if (n >= 4 && s.t - s.salOoh > 1.1) { s.salOoh = s.t; s.events.Add("salgasp"); }
        }
        // a rocket leans over to where its sparks will meet the most foes, no further than lean
        static void saluteAim(Game s, SalRocket p) {
          var C = CONFIG.props.salute;
          int top = 0;
          forEnemiesNear(s, p.x, p.y, C.lean, e => {
            if (e.prop || !swordFair(e)) return;
            double x = e.x, y = e.y + e.r * 0.5, sx = 0, sy = 0; int n = 0;
            forEnemiesNear(s, x, y, C.r, o => { if (o.prop || !swordFair(o) || Hypot(o.x - x, (o.y + o.r * 0.5 - y) / C.squash) >= C.r) return; n++; sx += o.x; sy += o.y + o.r * 0.5; });
            if (n > top) { top = n; p.bx = sx / n; p.by = sy / n; }
          });
        }
        static void gazeHold(Foe e, double dt) {   // it runs up to stand under the burst: no bites, no spells, though a blow still shoves it
          var C = CONFIG.props.salute; double dx = e.gazeX - e.x, dy = e.gazeY - e.y - e.r * 0.5;
          e.gazeT -= dt;
          if (Hypot(dx, dy / C.squash) > 5 + (e.phase * 7 % 1) * 15) { double l = Hypot(dx, dy), m = C.run * dt; e.x += dx / l * m; e.y += dy / l * m; }   // (each stops at its own place in the crowd)
          e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
        }
        // sparks on a foe: a blow, and it is alight. True if it was struck
        static bool saluteSear(Game s, Foe e, double dmg, double nx, double ny) {
          var C = CONFIG.props.salute; var src = s.dmgSrc; double d = dmg * enemyHpMul(s);
          s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
          damageEnemy(s, e, d, nx, ny, e.boss || e.prop ? 0 : C.kb);
          s.dmgSrc = src;
          if (e.prop) return false;
          if (e.dead) s.salKills++;
          else if (!(e.burnT > 0)) { e.burnT = C.burn; e.burnDmg = d * 0.2; e.burnSrc = null; e.burnAcc = 0; }
          return true;
        }
        static void saluteRain(Game s, SalRocket p) {   // its sparks are down
          var C = CONFIG.props.salute;
          int n = 0;
          forEnemiesNear(s, p.bx, p.by, C.r + 12, e => {
            if (!swordFair(e)) return;
            double ex = e.x - p.bx, ey = e.y + e.r * 0.5 - p.by;
            if (Hypot(ex, ey / C.squash) >= C.r + e.r * 0.5) return;
            double l = Hypot(ex, ey);
            if (saluteSear(s, e, C.dmg, l > 0.5 ? ex / l : 1, l > 0.5 ? ey / l : 0)) n++;
          });
          s.salHits += n;
          if (n > 0) s.events.Add("salhit");
        }
        static void saluteBird(Game s, SalRow row, double dt) {   // the Firebird flies back the way the row went, from the last burst to the first, and away
          var C = CONFIG.props.salute; var F = C.bird; var B = row.bird; var P = row.pts;
          B.t += dt;
          if (B.end > 0) { B.end -= dt; B.x += B.dx * F.speed * dt; B.y += B.dy * F.speed * dt; return; }
          double go = F.speed * dt;
          while (go > 0 && B.i >= 0) {
            var p = P[(int)B.i]; double dx = p.bx - B.x, dy = p.by - B.y, d = Hypot(dx, dy);
            if (d > 0.001) { B.dx = dx / d; B.dy = dy / d; }
            double m = Min(go, d);
            B.x += B.dx * m; B.y += B.dy * m; go -= m;
            if (Abs(B.dx) > 0.25) B.flip = B.dx < 0;
            if (m >= d) B.i--;
          }
          saluteGaze(s, row, B.x, B.y, F.gaze, 0.6);
          forEnemiesNear(s, B.x, B.y, F.r + 12, e => {
            if (e.birdN == row.id || !swordFair(e) || Hypot(e.x - B.x, (e.y + e.r * 0.5 - B.y) / C.squash) >= F.r + e.r * 0.5) return;
            e.birdN = row.id;
            if (saluteSear(s, e, F.dmg, B.dx, B.dy)) s.salBirdHits++;
          });
          if (B.i < 0) { B.end = F.away; s.events.Add("salaway"); }
        }
        internal static void saluteSystem(Game s, double dt) {
          var C = CONFIG.props.salute; var S = s.salute; var h = s.hero;
          if (S != null) {
            if (!saluteAway(s)) {
              S.t += dt; S.way += Min(12, Hypot(h.x - S.x, h.y - S.y));   // (a leap across the field counts as a step)
              if (S.way >= C.gap) saluteSet(s);
              else if (S.t >= C.t) {   // his time is out: what stands goes up, the rest was damp
                var row = s.salRows.Find(r => !r.lit);
                if (row != null) saluteLight(s, row);
                s.salute = null;
              }
            }
            S.x = h.x; S.y = h.y;
          }
          foreach (var row in s.salRows) {
            if (!row.lit) continue;
            row.at += C.cord * dt;
            foreach (var p in row.pts) {
              if (p.t < 0) {
                if (row.at < p.d) break;
                p.t = 0; s.events.Add("salup");
                saluteAim(s, p);
                saluteGaze(s, row, p.x, p.y, C.gaze, C.rise + C.awe, p.bx, p.by, C.rise + C.fall);
                continue;
              }
              double t0 = p.t; p.t += dt;
              if (t0 < C.rise && p.t >= C.rise) {
                s.events.Add(p.k % 3 == 1 ? "salburst1" : p.k % 3 == 2 ? "salburst2" : "salburst0");
                saluteGaze(s, row, p.bx, p.by, C.gaze, C.awe, p.bx, p.by, C.fall);
                if (p.k == C.n - 1 && row.seen >= C.need) {
                  row.bird = new SalBird { t = 0, i = p.k - 1, x = p.bx, y = p.by, dx = h.facing < 0 ? -1 : 1, dy = 0, flip = h.facing < 0, end = 0 };
                  s.salBirds++; s.events.Add("salbird");
                }
              }
              if (t0 < C.rise + C.fall && p.t >= C.rise + C.fall) saluteRain(s, p);
            }
            if (row.bird != null) saluteBird(s, row, dt);
          }
          s.salRows.RemoveAll(saluteOver);
        }
        static bool saluteOver(SalRow r) { var C = CONFIG.props.salute; return r.lit && r.pts[r.pts.Count - 1].t > C.rise + C.fall + 0.9 && (r.bird == null || (r.bird.i < 0 && r.bird.end <= 0)); }
    }
}
