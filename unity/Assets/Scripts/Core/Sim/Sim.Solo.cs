// core.js: Гусляр (C311): soloCall, soloHop, soloKick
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
        // Гусляр: the soloist. It wears the tune's number twice (e.jigN and e.solo) and is held as the ring is, but goes its own way (e.soloA)
        static void soloCall(Game s, JigTune N, double t)
        {
          var h = s.hero; var K = CONFIG.hero.solo;
          Foe b = null; double bd = 0;
          forEnemiesNear(s, h.x, h.y, K.call, e => {
            if (e.jigT > 0 || !jigFit(e) || !inSight(s, e)) return;
            double d = Hypot(e.x - h.x, e.y - h.y);
            if (b == null || e.maxHp > b.maxHp || (e.maxHp == b.maxHp && (d < bd || (d == bd && e.id < b.id)))) { b = e; bd = d; }
          });
          if (b == null) return;
          b.jigN = b.solo = N.id; b.jigK = 0; b.state = null; b.kbx = b.kby = 0; b.soloA = Atan2(b.y - h.y, b.x - h.x);
          s.soloN++; soloHop(s, N, b, t);
          s.events.Add("solo");
        }
        // a hop on to where the foes stand thickest, straight ahead if it is all the same
        static void soloHop(Game s, JigTune N, Foe e, double t)
        {
          var h = s.hero; var K = CONFIG.hero.solo;
          double a = double.NaN, bn = -1;
          for (int i = 0; i < 12; i++) {
            double q = e.soloA + (i % 2 != 0 ? 1 : -1) * Ceil(i / 2.0) * PI / 6, x = e.x + Cos(q) * K.step, y = e.y + Sin(q) * K.step, d = Hypot(x - h.x, y - h.y);
            if (d < K.near || d > K.call || Abs(x - h.x) > s.view.w / 2 - 12 || Abs(y - h.y) > s.view.h / 2 - 16) continue;   // it stays where he can see it
            int n = 0;
            forEnemiesNear(s, x, y, K.r, o => { if (o != e && !o.prop && swordFair(o) && !(o.jigT > 0 && o.jigN == N.id)) n++; });
            if (n > bn) { bn = n; a = q; }
          }
          if (double.IsNaN(a)) a = Hypot(e.x - h.x, e.y - h.y) < K.near ? Atan2(e.y - h.y, e.x - h.x) : Atan2(h.y - e.y, h.x - e.x);   // too near, or left behind: out, or back in
          e.soloA = a; e.jigD = t * JIG.air; e.jigX = Cos(a) * K.step / e.jigD; e.jigY = Sin(a) * K.step / e.jigD; e.jigA = 0; e.jigT = t + JIG.lag; e.jigK++;
        }
        static void soloKick(Game s, JigTune N, WNums ws, Foe e, bool last)
        {
          var K = CONFIG.hero.solo; double R = K.r * s.stats.area * (last ? K.wide : 1), blow = ws.dmg * K.dmg * (1 + ws.rise * N.k) * (last ? K.fin : 1) * (e.elite ? K.elite : 1), k0 = s.kills; var L = new List<Foe>();
          forEnemiesNear(s, e.x, e.y, R, o => { if (o != e && !o.prop && swordFair(o) && !(o.jigT > 0 && o.jigN == N.id)) L.Add(o); });
          s.soloKicks++; s.soloHit += L.Count; s.soloBest = Max(s.soloBest, L.Count);
          addFx(s, new Fx { type = "solokick", x = e.x, y = e.y + e.r * 0.6, r = R, last = last, sd = e.jigK % 2 != 0 ? 1 : -1, t = 0, life = last ? 0.45 : 0.3 });
          s.events.Add(last ? "soloend" : "solokick");
          foreach (var o in L) {
            if (o.dead) continue;
            double dx = o.x - e.x, dy = o.y - e.y, d = Or(Hypot(dx, dy), 1);
            damageEnemy(s, o, blow, dx / d, dy / d, K.kb);
          }
          if (last) {   // danced off its feet
            s.soloDone++; e.jigT = 0; e.dazeT = Max(Or(e.dazeT, 0), K.daze);
            if (!e.dead) { s.pureHit = true; damageEnemy(s, e, e.maxHp * (e.elite ? K.wornE : K.worn), 0, 0, 0); s.pureHit = false; }
          } else soloHop(s, N, e, ws.beat);
          s.soloKills += s.kills - k0;
        }
    }
}
