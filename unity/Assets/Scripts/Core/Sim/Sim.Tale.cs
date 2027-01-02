// core.js: Сказочница (C320): taleCall, taleAim, taleWolfAt, taleSystem, taleNear, taleBite, taleFlap, taleHop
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
        // Сказочница: s.tale {id, k wolf | owl | hare, t s it has been out, n beats done, dmg of a shadow's bite, x, y where it is (the wolf's
        // jaws, the hare's paws); the wolf: a, d which way and how far, toA, toD where to next; the hare: a, x0, y0, x1, y1 its hop}
        static readonly string[] TALE_BEASTS = { "wolf", "owl", "hare" };
        internal static void taleCall(Game s, WNums ws)
        {
          var h = s.hero; string k = TALE_BEASTS[(int)(s.taleN % 3)];
          var B = s.tale = new Tale { id = ++s.taleN, k = k, t = 0, n = 0, dmg = ws.dmg, x = h.x, y = h.y, a = 0, d = 0, toA = 0, toD = 0, x0 = h.x, y0 = h.y, x1 = h.x, y1 = h.y };
          if (k == "wolf") { taleAim(s, B, Atan2(Or(h.dirY, 0), Or(h.dirX, h.facing)), PI); B.a = B.toA; B.d = B.toD; taleWolfAt(s, B); }
          if (k == "hare") { if (h.moving) B.a = Atan2(-h.dirY, -h.dirX); else { taleAim(s, B, h.facing < 0 ? PI : 0, PI); B.a = B.toA; } }   // off behind her, or, if she stands, into the thick of them
          s.events.Add("tale" + k);
        }
        // where the wolf is to snap next: of 24 ways round and two ranges, where the most stand; the nearest to `a0` if it is all the same
        static void taleAim(Game s, Tale B, double a0, double swing)
        {
          var K = CONFIG.hero.tale.wolf; var h = s.hero; double A = s.stats.area;
          int bn = -1;
          for (int i = 0; i < 24; i++) {
            double q = (i % 2 != 0 ? 1 : -1) * Ceil(i / 2.0) * PI / 12;
            if (Abs(q) > swing) continue;
            for (int j = 0; j < 2; j++) {
              double d = j == 0 ? K.near : K.far; int n = 0;
              forEnemiesNear(s, h.x + Cos(a0 + q) * d * A, h.y + Sin(a0 + q) * d * A, K.r * A, e => { if (luchFit(e)) n += e.boss ? 3 : 1; });
              if (n > bn) { bn = n; B.toA = a0 + q; B.toD = d; }
            }
          }
        }
        static void taleWolfAt(Game s, Tale B) { double A = s.stats.area; B.x = s.hero.x + Cos(B.a) * B.d * A; B.y = s.hero.y + Sin(B.a) * B.d * A; }
        internal static void taleSystem(Game s, double dt)
        {
          var C = CONFIG.hero.tale; var B = s.tale; var h = s.hero; double A = s.stats.area;
          double beats = B.k == "wolf" ? C.wolf.beats : B.k == "owl" ? C.owl.beats : C.hare.beats, beat = B.k == "wolf" ? C.wolf.beat : B.k == "owl" ? C.owl.beat : C.hare.beat;
          B.t += dt;
          if (B.k == "wolf") {
            var K = C.wolf; double look = C.lead + beat * (B.n - 1) + K.look;
            if (B.n > 0 && B.n < beats && B.t >= look && B.t - dt < look) taleAim(s, B, B.a, K.swing);
            B.a += Max(-K.turn * dt, Min(K.turn * dt, B.toA - B.a)); B.d += Max(-K.ease * dt, Min(K.ease * dt, B.toD - B.d));
            taleWolfAt(s, B);
          } else if (B.k == "owl") { B.x = h.x; B.y = h.y; }
          else {
            double q = Min(1, Max(0, (B.t - C.lead - beat * (B.n - 1)) / beat));
            if (B.n > 0) { B.x = B.x0 + (B.x1 - B.x0) * q; B.y = B.y0 + (B.y1 - B.y0) * q; } else { B.x = h.x; B.y = h.y; }
          }
          if (B.n < beats && B.t >= C.lead + beat * B.n) {
            bool last = ++B.n >= beats; double k0 = s.kills;
            if (B.k == "wolf") taleBite(s, B, C.wolf.r * A); else if (B.k == "owl") taleFlap(s, B, C.owl.r * A, last); else taleHop(s, B, C.hare.r * A, last);
            s.taleKills += s.kills - k0;
          }
          if (B.t >= C.lead + beat * (beats - 1) + C.@out) s.tale = null;
        }
        static List<Foe> taleNear(Game s, double x, double y, double R) { var L = new List<Foe>(); forEnemiesNear(s, x, y, R, e => { if (luchFit(e)) L.Add(e); }); return L; }
        static void taleBite(Game s, Tale B, double R)
        {
          var K = CONFIG.hero.tale.wolf; var L = taleNear(s, B.x, B.y, R);
          s.taleBites++; s.taleBit += L.Count; s.taleBest = Max(s.taleBest, L.Count);
          foreach (var e in L) { if (e.dead) continue; damageEnemy(s, e, B.dmg * K.dmg, 0, 0, 0); if (!e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), K.daze); }
          addFx(s, new Fx { type = "talebite", x = B.x, y = B.y, r = R, n = L.Count, t = 0, life = 0.25 });
          s.events.Add(L.Count > 0 ? "talebite" : "talesnap");
        }
        static void taleFlap(Game s, Tale B, double R, bool last)
        {
          var K = CONFIG.hero.tale.owl; var L = taleNear(s, B.x, B.y, R);
          s.taleBlown += L.Count;
          foreach (var e in L) {
            if (e.dead) continue;
            double dx = e.x - B.x, dy = e.y - B.y, d = Or(Hypot(dx, dy), 1);
            damageEnemy(s, e, B.dmg * K.dmg, dx / d, dy / d, K.kb);
            if (last && !e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), K.daze);
          }
          addFx(s, new Fx { type = "taleflap", x = B.x, y = B.y, r = R, last = last, t = 0, life = 0.4 });
          s.events.Add("taleflap");
        }
        static void taleHop(Game s, Tale B, double R, bool last)
        {
          var K = CONFIG.hero.tale.hare;
          if (B.lured > 0) s.taleLured = Max(s.taleLured, B.lured);
          if (last) {
            var L = taleNear(s, B.x, B.y, R);
            s.taleBonk += L.Count;
            foreach (var e in L) { if (e.dead) continue; damageEnemy(s, e, B.dmg * K.dmg, 0, 0, 0); if (!e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), K.daze); }
            addFx(s, new Fx { type = "talebonk", x = B.x, y = B.y, r = R, n = L.Count, t = 0, life = 0.45 });
            s.events.Add(L.Count > 0 ? "talebonk" : "talegone");
            return;
          }
          bool go = B.n <= K.run;
          B.x0 = B.x; B.y0 = B.y; B.x1 = B.x + (go ? Cos(B.a) * K.step : 0); B.y1 = B.y + (go ? Sin(B.a) * K.step : 0);
          if (go || B.n % 2 != 0) s.events.Add("talehop");
        }
    }
}
