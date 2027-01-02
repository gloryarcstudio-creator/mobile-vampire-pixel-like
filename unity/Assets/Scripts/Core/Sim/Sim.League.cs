// core.js: Сапоги-скороходы (C335): inStride, leagueTake, leagueBig, leagueStride, leagueStomp, leagueLand, leagueOff, leagueAim, leagueSolo, leagueSystem
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // ---------- Сапоги-скороходы: seven-league boots ----------
        // s.league: the pair he wears, or that runs on by itself (see State.cs). In a stride h.fly is { league, big, v, t0, air }, like the flight off a geyser
        internal static bool inStride(Game s) => s.hero.fly != null && s.hero.fly.league;
        internal static void leagueTake(Game s) {
          var h = s.hero; var C = CONFIG.props.league; var L = s.league;
          s.leagueN++;
          if (L != null && L.st == "worn") { L.left = C.t; L.told = false; s.events.Add("lgmore"); return; }
          if (L != null) addFx(s, new Fx { type = "lgpoof", x = L.x, y = L.y, t = 0, life = 0.6 });   // the old pair, still running, is gone
          s.league = new League { st = "worn", left = C.t, row = 0, best = 0, rest = C.first, foot = 1, told = false, x = h.x, y = h.y, up = false, q = 0, k = 0, x0 = 0, y0 = 0, x1 = 0, y1 = 0 };
          addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 40, c = "#ffd45a", t = 0, life = 0.5 });
          s.events.Add("lgon");
        }
        static bool leagueBig(League L) => L.row % CONFIG.props.league.seven == CONFIG.props.league.seven - 1;   // is the next one of seven leagues?
        static void leagueStride(Game s, League L) {
          var h = s.hero; var C = CONFIG.props.league; bool big = leagueBig(L); double air = big ? C.big.air : C.air, l = Or(Hypot(h.dirX, h.dirY), 1);
          h.dashX = h.dirX / l; h.dashY = h.dirY / l; h.dashT = air; h.fly = new HeroFly { league = true, big = big, v = (big ? C.big.len : C.len) / air, t0 = s.t, air = air };
          h.iframes = Max(h.iframes, air + 0.02); h.snareT = 0; h.pullT = 0; s.ropeT = 0;   // no root, line or rope holds them
          L.foot = -L.foot; s.leagueSteps++;
          addFx(s, new Fx { type = "lgup", x = h.x, y = h.y + CONFIG.bog.foot, k = big ? 1 : 0, t = 0, life = 0.35 });
          s.events.Add(big ? "lgleap" : "lgjump");
        }
        // a boot comes down: every foe in the ring is struck, thrown out and dazed; how many it was
        static double leagueStomp(Game s, double x, double y, double r, double dmg, double kb, double daze) {
          var C = CONFIG.props.league; var src = s.dmgSrc; double d = dmg * enemyHpMul(s), n = 0;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, x, y, r + 12, e => {
            if (e.dead || e.under || T(e.blink) || e.riseT > 0) return;
            double ex = e.x - x, ey = e.y + e.r * 0.5 - y, q = Hypot(ex, ey / C.squash);
            if (q >= r + e.r * 0.5) return;
            double l = Hypot(ex, ey), nx = l > 0.5 ? ex / l : 1, ny = l > 0.5 ? ey / l : 0;
            damageEnemy(s, e, d, nx, ny, e.boss || e.prop ? 0 : kb);
            if (e.prop) return;
            n++;
            if (e.dead) s.leagueKills++;
            else if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), daze);
          });
          s.dmgSrc = src;
          return n;
        }
        static void leagueLand(Game s, League L) {
          var h = s.hero; var C = CONFIG.props.league; bool big = h.fly.big; double k = Min(L.row, C.seven - 1), y = h.y + CONFIG.bog.foot, r = big ? C.big.r : C.r + C.grow * k;
          h.fly = null; h.dashT = 0; h.iframes = Max(h.iframes, C.grace); L.rest = C.rest;
          double n = leagueStomp(s, h.x, y, r, C.dmg * (1 + C.per * k) * (big ? C.big.dmg : 1), big ? C.big.kb : C.kb, big ? C.big.daze : C.daze);
          if (n > 0) {
            L.row++; L.best = Max(L.best, L.row); s.leagueFull++; s.leagueHits += n; s.leagueBest = Max(s.leagueBest, L.row);
            if (big) {
              double a = C.big.gold[0], b = C.big.gold[1];
              s.leagueSevens++;
              s.pickups.Add(new Pickup { kind = "coin", x = h.x + h.dashX * 14, y = h.y + h.dashY * 14, v = a + Floor(bogHash(s.bogSeed, 6300, s.leagueSevens) * (b - a + 1)) });
            }
            s.events.Add(big ? "lgseven" : "lgstep" + (int)((L.row - 1) % C.seven));
          } else {
            if (L.row > 0) s.leagueBroke++;
            L.row = 0; s.events.Add("lgmiss");
          }
          addFx(s, new Fx { type = "lgland", x = h.x, y = y, r = r, k = big ? 1 : 0, n = L.row, t = 0, life = big ? 0.8 : 0.5 });
          addFx(s, new Fx { type = "lgprint", x = h.x - h.dashY * 3 * L.foot, y = y + h.dashX * 2 * L.foot, dir = Atan2(h.dashY, h.dashX), k = n > 0 ? 1 : 0, t = 0, life = 2.4 });
        }
        static void leagueOff(Game s, League L) {   // their time is out: off his feet, and on by themselves
          var h = s.hero; var C = CONFIG.props.league; var S = C.solo;
          h.iframes = Max(h.iframes, C.after);   // and time to get out of the thick of it
          L.st = "solo"; L.x = h.x; L.y = h.y; L.up = false; L.q = S.wait; L.k = Min(S.most, S.n + Floor(L.best / S.per));
          s.events.Add("lgoff");
        }
        static double leagueAim(Game s, League L) {   // the boots' own step: of twelve ways the one that comes down on most; nobody there: toward the nearest foe, or his way
          var S = CONFIG.props.league.solo; var h = s.hero; double foot = CONFIG.bog.foot, best = 0, a = -1;
          for (int i = 0; i < 12; i++) {
            double w = (i + 0.5) / 6 * PI, x = L.x + Cos(w) * S.len, y = L.y + Sin(w) * S.len + foot, n = 0;
            if (Abs(x - h.x) > s.view.w / 2 || Abs(y - h.y) > s.view.h / 2) continue;
            forEnemiesNear(s, x, y, S.r + 12, e => { if (!e.dead && !e.prop && !e.under && !(e.riseT > 0) && Hypot(e.x - x, e.y - y) < S.r + e.r * 0.5) n += T(e.elite) || e.boss ? 3 : 1; });
            if (n > best) { best = n; a = w; }
          }
          if (a >= 0) return a;
          double d0 = S.look;
          a = Atan2(h.dirY, h.dirX);
          foreach (var e in s.enemies) { if (e.dead || e.prop || e.under || e.riseT > 0) continue; double d = Hypot(e.x - L.x, e.y - L.y); if (d < d0) { d0 = d; a = Atan2(e.y - L.y, e.x - L.x); } }
          return a;
        }
        static void leagueSolo(Game s, League L, double dt) {
          var C = CONFIG.props.league; var S = C.solo;
          L.q -= dt;
          if (L.up) {
            double k = 1 - Max(0, L.q) / S.air;
            L.x = L.x0 + (L.x1 - L.x0) * k; L.y = L.y0 + (L.y1 - L.y0) * k;
            if (L.q > 0) return;
            L.up = false; L.q = S.rest;
            s.leagueSoloHits += leagueStomp(s, L.x, L.y + CONFIG.bog.foot, S.r, C.dmg * S.dmg, C.kb, C.daze);
            s.events.Add("lgsolo");
            addFx(s, new Fx { type = "lgland", x = L.x, y = L.y + CONFIG.bog.foot, r = S.r, k = 0, n = 0, t = 0, life = 0.5 });
            return;
          }
          if (L.q > 0) return;
          if (L.k <= 0) { addFx(s, new Fx { type = "lgpoof", x = L.x, y = L.y, t = 0, life = 0.6 }); s.events.Add("lgend"); s.league = null; return; }
          double a = leagueAim(s, L);
          L.k--; s.leagueSolo++; L.foot = -L.foot;
          L.x0 = L.x; L.y0 = L.y; L.x1 = L.x + Cos(a) * S.len; L.y1 = L.y + Sin(a) * S.len; L.up = true; L.q = S.air;
        }
        internal static void leagueSystem(Game s, double dt) {
          var h = s.hero; var C = CONFIG.props.league; var L = s.league;
          if (L.st == "solo") { leagueSolo(s, L, dt); return; }
          if (inStride(s)) { L.left -= dt; if (!(h.dashT > 0)) leagueLand(s, L); return; }
          if (h.hp <= 0 || h.fly != null || s.swap != null || s.gild != null || !mortarFree(s)) return;   // something else carries him: the boots wait, and so does their time
          L.left -= dt; L.rest -= dt;
          if (!L.told && L.left <= C.warn) { L.told = true; s.events.Add("lgwarn"); }
          if (L.left <= 0) { leagueOff(s, L); return; }
          if (L.rest <= 0 && h.moving && !(h.dashT > 0) && !(h.tumT > 0)) leagueStride(s, L);
        }
    }
}
