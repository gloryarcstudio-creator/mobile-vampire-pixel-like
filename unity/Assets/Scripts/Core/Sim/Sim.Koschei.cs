// core.js: Кощеев ларец (C398): kosFit, kosTake, kosOpen, kosTo, kosMark, kosKeep, kosHop, kosHare, kosDuck, kosEgg, kosLie, kosBreak, kosRip, kosSystem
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
        // ---------- Кощеев ларец: a hare out of the casket, a duck out of the hare, an egg out of the duck, a needle in the egg ----------
        // `s.kos` (see KosHunt in State.cs); e.kosM: on which needle his death is
        static bool kosFit(Foe e, KosHunt D) => mitFair(e) && e.lasso == null && e.kosM != D.id;
        static void kosTake(Game s) {
          var D = s.kos; s.kosN++;
          if (D != null && D.st == "hare") { D.t = 0; D.n = 0; s.events.Add("kostake"); return; }
          if (D != null) { D.more++; s.events.Add("kostake"); return; }
          kosOpen(s, 0);
        }
        static void kosOpen(Game s, double more) {
          var h = s.hero; var C = CONFIG.props.koschei; double d = h.dirX < 0 ? -1 : 1;
          s.kos = new KosHunt { id = s.kosN - more, st = "chest", t = 0, x = h.x + d * C.side, y = h.y - 2, z = 0, z0 = 0, a = 0, dir = d, n = 0, L = new List<KosDeath>(), more = more, ux = d, uy = 0, x0 = 0, y0 = 0, x1 = 0, y1 = 0, u = 0, up = false, cx = h.x + d * C.side, cy = h.y - 2, r = 0, Q = new List<KosTurn>(), hit = 0 };
          s.events.Add("kostake");
        }
        static void kosTo(Game s, KosHunt D, string st, string ev) { D.st = st; D.t = 0; s.events.Add(ev); }
        static bool kosMark(Game s, KosHunt D, Foe e, CfgPropsKoschei C) {   // his death is on the needle now
          if (D.L.Count >= C.most) return false;
          e.kosM = D.id; D.L.Add(new KosDeath { id = e.id, x = e.x, y = e.y }); s.kosMarks++;
          if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.hare.fright * (e.elite ? 0.4 : 1));
          addFx(s, new Fx { type = "kosmark", x = e.x, y = e.y, k = e.id % 7, t = 0, life = 0.5 }); return true;
        }
        static void kosKeep(Game s, KosHunt D, CfgPropsKoschei C) {   // where they are; the place of one who has fallen goes to the nearest foe
          if (D.L.Count == 0) return;
          var at = new Dictionary<double, Foe>(); foreach (var e in s.enemies) if (e.kosM == D.id && !e.dead) at[e.id] = e;
          foreach (var m in D.L.ToArray()) {
            if (at.TryGetValue(m.id, out var e)) { m.x = e.x; m.y = e.y; continue; }
            D.L.Remove(m);
            for (int k = 0; k < 2; k++) {
              Foe b = null; double bd = C.pass; forEnemiesNear(s, m.x, m.y, C.pass, o => { if (!kosFit(o, D) || o.boss) return; double d = Hypot(o.x - m.x, o.y - m.y); if (d < bd || (d == bd && b != null && o.id < b.id)) { bd = d; b = o; } });
              if (b == null) break;
              b.kosM = D.id; D.L.Add(new KosDeath { id = b.id, x = b.x, y = b.y }); addFx(s, new Fx { type = "koswisp", x = m.x, y = m.y, x1 = b.x, y1 = b.y, t = 0, life = 0.35 });
              if (k > 0) { s.kosMore++; break; } if (++s.kosPassed % C.third != 0 || D.L.Count >= C.most) break;   // every third takes hold of one more
            }
          }
        }
        static void kosHop(Game s, KosHunt D, CfgPropsKoscheiHare H) {   // where the hare leaps: over the most heads, not to the hero, not out of sight
          var h = s.hero; var F = new List<Foe>(); double b = 0, bv = -1e9;
          forEnemiesNear(s, D.x, D.y, H.len + H.r + 12, e => { if (kosFit(e, D)) F.Add(e); });
          for (int i = 0; i < 16; i++) {
            double a = i / 16.0 * PI * 2, x = D.x + Cos(a) * H.len, y = D.y + Sin(a) * H.len, d = Hypot(x - h.x, y - h.y), m = Hypot((x + D.x) / 2 - h.x, (y + D.y) / 2 - h.y); int n = 0;
            foreach (var e in F) if (Hypot(e.x - x, e.y - y) < H.r + e.r * 0.5) n++;
            double v = Min(6, n) * 0.4 + (Cos(a) * D.ux + Sin(a) * D.uy) * 0.5 - (d < H.shy ? (1 - d / H.shy) * 5 : 0) - (m < 22 ? 2 : 0) - (d > H.ring ? (d - H.ring) * 0.12 : 0);
            if (v > bv + 1e-9) { bv = v; b = a; }
          }
          D.ux = Cos(b); D.uy = Sin(b); D.x0 = D.x; D.y0 = D.y; D.x1 = D.x + D.ux * H.len; D.y1 = D.y + D.uy * H.len; D.u = 0; D.up = true; D.n++; s.kosHops++;
          if (Abs(D.ux) > 0.2) D.dir = D.ux < 0 ? -1 : 1;
          s.events.Add("koshop" + (int)(D.n % 3));
        }
        static int kosTouch(Game s, KosHunt D, CfgPropsKoschei C, double r) {   // everyone within r of the hare, or of the duck's shadow
          int n = 0; var near = new List<Foe>();
          forEnemiesNear(s, D.x, D.y, r + 20, e => { if (kosFit(e, D) && Hypot(e.x - D.x, e.y - D.y) < r + e.r * 0.5) near.Add(e); });
          foreach (var e in near) if (kosMark(s, D, e, C)) n++;
          return n;
        }
        static void kosHare(Game s, KosHunt D, CfgPropsKoschei C, double dt) {
          var H = C.hare; var h = s.hero; D.u += dt;
          if (D.up) {
            double k = Min(1, D.u / H.air); D.x = D.x0 + (D.x1 - D.x0) * k; D.y = D.y0 + (D.y1 - D.y0) * k; D.z = Sin(k * PI) * H.lift;
            if (k >= 1) { D.up = false; D.u = 0; D.z = 0; if (kosTouch(s, D, C, H.r) > 0) s.events.Add("kosmark"); }
          } else if (D.t < H.t && D.u >= H.rest[0] + (H.rest[1] - H.rest[0]) * Min(1, D.n / H.tire)) kosHop(s, D, H);
          if (D.t >= H.first && h.hp > 0 && Hypot(h.x - D.x, h.y - D.y) < H.grab) {   // got it
            s.kosHares++; addFx(s, new Fx { type = "kosfur", x = D.x, y = D.y, t = 0, life = 0.6 });
            D.cx = h.x; D.cy = h.y; D.a = Atan2(D.y - h.y, D.x - h.x); D.r = 8; D.dir = h.dirX * -Sin(D.a) + h.dirY * Cos(D.a) < 0 ? -1 : 1; D.z = 8; kosTo(s, D, "duck", "kosduck"); return;
          }
          if (D.t >= H.t && !D.up) { s.kosLost++; kosTo(s, D, "dug", "kosdug"); D.L = new List<KosDeath>(); }
        }
        static void kosDuck(Game s, KosHunt D, CfgPropsKoschei C, double dt) {
          var E = C.duck; var h = s.hero; double dx = h.x - D.cx, dy = h.y - D.cy, d = Hypot(dx, dy), v = Min(d, E.lag * dt);
          if (d > 0) { D.cx += dx / d * v; D.cy += dy / d * v; }
          D.r = Min(E.ring, D.r + 130 * dt); D.z = Min(E.high, D.z + 60 * dt); D.a += E.spin * D.dir * dt; double x0 = D.x;
          D.x = D.cx + Cos(D.a) * D.r; D.y = D.cy + Sin(D.a) * D.r * E.squash; if (Abs(D.x - x0) > 0.2) D.ux = D.x < x0 ? -1 : 1;
          if (kosTouch(s, D, C, E.r) > 0) s.events.Add("kosmark");
          if (D.t < E.first || (D.t < E.t && Hypot(h.x - D.x, h.y - D.y) >= E.scare)) return;
          D.x0 = D.x; D.y0 = D.y; D.z0 = D.z; kosTo(s, D, "egg", "kosegg");
        }
        static void kosEgg(Game s, KosHunt D, CfgPropsKoschei C) {
          var E = C.egg; var h = s.hero; double k = Min(1, D.t / E.fall), d = Hypot(h.x - D.x, h.y - D.y); D.z = D.z0 * (1 - k * k);
          if (D.z < 11 && d < E.@catch && h.hp > 0) { s.kosEggs++; kosTo(s, D, "bend", "koscatch"); return; }
          if (k >= 1) { s.kosSplats++; D.u = 0; addFx(s, new Fx { type = "kossplat", x = D.x, y = D.y, t = 0, life = 0.6 }); kosTo(s, D, "lie", "kossplat"); }
        }
        static void kosLie(Game s, KosHunt D, CfgPropsKoschei C, double dt) {
          var E = C.egg; var h = s.hero; D.u += dt;
          while (D.u >= E.leak && D.L.Count > 0) { D.u -= E.leak; var m = D.L[0]; D.L.RemoveAt(0); var e = s.enemies.Find(o => o.id == m.id); if (e != null) e.kosM = 0; addFx(s, new Fx { type = "kosfree", x = m.x, y = m.y, t = 0, life = 0.5 }); }
          if (Hypot(h.x - D.x, h.y - D.y) < E.grab && h.hp > 0 && D.t > 0.15) { kosTo(s, D, "bend", "koscatch"); return; }
          if (D.t >= E.lie || D.L.Count == 0) { s.kosLost++; kosTo(s, D, "dug", "kosfade"); D.L = new List<KosDeath>(); }
        }
        static void kosBreak(Game s, KosHunt D, CfgPropsKoschei C) {   // the needle is broken: each in his turn, the nearest first
          var h = s.hero; D.n = D.L.Count; s.kosSnaps++; s.kosBest = Max(s.kosBest, D.n);
          D.Q = new List<KosTurn>(); foreach (var m in D.L) D.Q.Add(new KosTurn { id = m.id, at = Hypot(m.x - h.x, m.y - h.y) * C.rip });
          D.Q.Sort((a, b) => a.at != b.at ? a.at.CompareTo(b.at) : a.id.CompareTo(b.id)); D.L = new List<KosDeath>(); kosTo(s, D, "snap", "kossnap");
          if (D.n == 0) return;
          int n = (int)Min(C.coins, Ceil(D.n / C.per)); var G = C.gold;
          for (int i = 0; i < n; i++) {
            double a = (i + 0.5) / n * PI * 2 + D.id, v = G[0] + Floor(bogHash(s.bogSeed, 9720 + D.id, i) * (G[1] - G[0] + 1));
            s.pickups.Add(new Pickup { kind = "coin", x = h.x + Cos(a) * 18, y = h.y + Sin(a) * 13, v = v }); s.kosGold += v;
          }
        }
        static void kosRip(Game s, KosHunt D, CfgPropsKoschei C) {
          while (D.Q.Count > 0 && D.Q[0].at <= D.t) {
            var q = D.Q[0]; D.Q.RemoveAt(0); var e = s.enemies.Find(o => o.id == q.id); if (e == null || e.dead) continue;
            var src = s.dmgSrc; var h = s.hero; double k0 = s.kills, dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1);
            s.kosStruck++; addFx(s, new Fx { type = "kosrip", x = e.x, y = e.y, k = e.id % 7, r = e.r, t = 0, life = 0.5 }); s.events.Add("kosrip" + (int)(D.hit++ % 3));
            s.dmgSrc = null; s.softHit = true; s.pureHit = true;   // not a weapon, and no armour helps
            damageEnemy(s, e, e.boss ? e.maxHp * C.boss : e.elite ? e.maxHp * C.elite : Max(e.hp, e.maxHp) + 50, dx / d, dy / d, e.boss || e.elite ? 0 : 30);
            s.dmgSrc = src; s.softHit = false; s.pureHit = false; s.kosKills += s.kills - k0;
          }
        }
        static void kosSystem(Game s, double dt) {
          var C = CONFIG.props.koschei; var D = s.kos; var h = s.hero; D.t += dt;
          if (D.st != "snap" && D.st != "dug") kosKeep(s, D, C);
          if (D.st == "chest") { if (D.t >= C.land && D.t - dt < C.land) s.events.Add("kosland"); if (D.t >= C.up) { D.u = 0; D.up = false; kosTo(s, D, "hare", "kosopen"); kosHop(s, D, C.hare); } }
          else if (D.st == "hare") kosHare(s, D, C, dt);
          else if (D.st == "duck") kosDuck(s, D, C, dt);
          else if (D.st == "egg") kosEgg(s, D, C);
          else if (D.st == "lie") kosLie(s, D, C, dt);
          else if (D.st == "bend") {
            D.x = h.x; D.y = h.y; foreach (var e in s.enemies) if (e.kosM == D.id && !e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), 0.15);
            if (D.t >= C.bend) kosBreak(s, D, C);
          } else {
            if (D.st == "snap") kosRip(s, D, C);
            if (D.t >= C.gone && D.Q.Count == 0) { double more = D.more; s.kos = null; if (more > 0 && h.hp > 0 && !s.over) kosOpen(s, more - 1); }
          }
        }
    }
}
