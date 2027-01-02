// render.js: Сапоги-скороходы (C335): leaguePrint, leagueRing, leagueGround, bootTurn, leagueFeet, leaguePips, leagueSolo, leagueFx
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        static readonly string[] LG_DUST = { "#fff6d8", "#ffd45a", "#ff8a4a" };
        static readonly (double, double)[] LG_SOLE = { (2.2, 2.6), (-3.4, 1.7) };
        static readonly (double, string, double)[] LG_RINGS = { (1, "#7a2a10", 5), (1, "#ffd45a", 2), (0.72, "#ffffff", 1) };
        // on the ground: the golden prints of the steps gone by, the ring where he (or the pair without him) will come down, and,
        // while he is in the air, a fainter one where the stick would take him next; a seven-league one is a big ring with seven sparks running round it
        static void leaguePrint(double x, double y, double a, double al, string col, string dark) {   // a boot's print: the sole and the heel, along the way it went
          double c = Cos(a), n = Sin(a);
          foreach (var (d, r) in LG_SOLE) {
            double px = x + c * d, py = y + n * d * 0.8;
            l.globalAlpha = al; pxEllipse(l, Round(px), Round(py) + 1, r + 1, r * 0.8 + 1, dark); pxEllipse(l, Round(px), Round(py), r, r * 0.8, col);
          }
          l.globalAlpha = 1;
        }
        static void leagueRing(Game s, double x, double y, double r, bool big, double al) {
          var C = CONFIG.props.league; double R = r * PPU;
          l.globalAlpha = al * 0.16; l.fillStyle = big ? "#ff9a3a" : "#ffd45a"; l.beginPath(); l.ellipse(x, y, R, R * C.squash, 0, 0, PI * 2); l.fill();
          l.globalAlpha = al * 0.6; l.strokeStyle = "#3a1420"; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y, R, R * C.squash, 0, 0, PI * 2); l.stroke();
          l.globalAlpha = al; l.strokeStyle = big ? "#ffb04a" : "#ffe08a"; l.lineWidth = 1; l.setLineDash(new double[] { 4, 3 }); l.lineDashOffset = -s.t * 26; l.beginPath(); l.ellipse(x, y, R, R * C.squash, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[0]);
          if (big) for (int i = 0; i < C.seven; i++) { double a = i / C.seven * PI * 2 + s.t * 2.4, px = Round(x + Cos(a) * R), py = Round(y + Sin(a) * R * C.squash); l.fillStyle = "#3a1420"; l.fillRect(px - 2, py - 2, 5, 5); l.fillStyle = "#fff2b0"; l.fillRect(px - 1, py - 1, 3, 3); }
          l.globalAlpha = 1;
        }
        static void leagueGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.league; var h = s.hero; var L = s.league; double foot = CONFIG.bog.foot;
          foreach (var f in s.fx) if (f.type == "lgprint") { double q = f.t / f.life; leaguePrint(X(f.x), Y(f.y), f.dir, 0.85 * Min(1, (1 - q) * 2.2), T(f.k) ? "#ffd45a" : "#b8a090", "#3a1420"); }
          if (L == null || s.over) return;
          if (L.st == "solo") { if (L.up) leagueRing(s, X(L.x1), Y(L.y1 + foot), C.solo.r, false, 0.7); return; }
          double wide(bool b) => b ? C.big.r : C.r + C.grow * Min(L.row, C.seven - 1);
          bool walk = h.moving, st = inStride(s); double x = h.x, y = h.y + foot;
          if (st) {   // where this one ends
            x += h.dashX * h.fly.v * h.dashT; y += h.dashY * h.fly.v * h.dashT;
            leagueRing(s, X(x), Y(y), wide(h.fly.big), h.fly.big, 0.95); leaguePrint(X(x), Y(y), Atan2(h.dashY, h.dashX), 0.9, "#fff2b0", "#3a1420");
          }
          if (!walk || h.fly != null && !st) return;
          bool big = (L.row + (st ? 1 : 0)) % C.seven == C.seven - 1; double len = big ? C.big.len : C.len, d = Or(Hypot(h.dirX, h.dirY), 1);
          if (L.left < (st ? h.dashT : 0)) return;   // no next one
          if (st) {
            l.globalAlpha = 0.5; l.fillStyle = "#ffe08a"; for (int i = 1; i < 6; i++) l.fillRect(Round(X(x + h.dirX / d * len * i / 6)), Round(Y(y + h.dirY / d * len * i / 6)), 1, 1);
            l.globalAlpha = 1; leaguePrint(X(x + h.dirX / d * len), Y(y + h.dirY / d * len), Atan2(h.dirY, h.dirX), 0.45, "#ffe08a", "#3a1420");
          } else leagueRing(s, X(x + h.dirX / d * len), Y(y + h.dirY / d * len), wide(big), big, 0.6);
        }
        static double bootTurn(double q) => Max(0, Min(10, Round(5 + q * 5)));   // −1 toe up … 1 toe down → the frame
        // on his feet: standing side by side, in a stride one far ahead and one behind; a golden arc trails after them
        static void leagueFeet(Game s, double sx, double sy) {
          var h = s.hero; var C = CONFIG.props.league; var L = s.league; bool st = inStride(s), fl = st ? h.dashX < 0 : h.facing < 0, late = L.left < C.warn && Floor(s.t * 8) % 2 == 0; double m = fl ? -1 : 1;
          if (st) {
            double q = Min(1, (s.t - h.fly.t0) / h.fly.air), go = Sin(q * PI), side = Abs(h.dashX), up = h.fly.big ? C.big.lift : C.lift, a = L.foot > 0 ? 1 : -1;
            for (int i = 1; i < 9; i++) {   // the arc
              double u = q - i * 0.055; if (u < 0) break;
              double back = (q - u) * h.fly.air * h.fly.v * PPU, x = sx - h.dashX * back, y = sy - h.dashY * back + Round(go * up) - Sin(u * PI) * up + 11;
              l.globalAlpha = 0.95 - i * 0.09; l.fillStyle = i < 3 ? "#fff2b0" : i < 6 ? "#ffc84a" : "#ff8a3a"; double z = i < 3 ? 4 : i < 6 ? 3 : 2; l.fillRect(Round(x + a * h.dashY * 2 - z / 2), Round(y), z, z);
            }
            l.globalAlpha = 1;
            double reach = (2 + 5 * go) * (0.35 + 0.65 * side);
            spr("lgfoot", bootTurn(0.9 * go), sx - m * reach, sy + 9 - go, fl, false, late ? 0.4 : 1); spr("lgfoot", bootTurn(-0.7 * go), sx + m * reach, sy + 9 - 2 * go, fl, false, late ? 0.4 : 1);
          } else {
            double tap = !h.moving && Floor(s.t * 7) % 3 == 0 ? -0.5 : 0;   // standing, he taps a toe: off, off!
            spr("lgfoot", 5, sx - 3, sy + 10, fl, false, late ? 0.4 : 1); spr("lgfoot", bootTurn(tap), sx + 3, sy + 10, fl, false, late ? 0.4 : 1);
          }
        }
        static void leaguePips(Game s, double sx, double sy) {   // over his head: seven beads, one lit for each step of the row
          var C = CONFIG.props.league; var L = s.league; double n = L.row % C.seven; bool hot = n == C.seven - 1;
          for (int i = 0; i < C.seven; i++) {
            double a = i - (C.seven - 1) / 2, x = Round(sx + a * 4), y = Round(sy - 22 + a * a * 0.35); bool on = i < n, last = i == C.seven - 1;
            l.fillStyle = "#2a0c18"; l.fillRect(x - 2, y - 2, last ? 5 : 4, last ? 5 : 4);
            l.fillStyle = on ? hot && Floor(s.t * 12) % 2 != 0 ? "#ffffff" : "#ffd45a" : last && hot ? (Floor(s.t * 12) % 2 != 0 ? "#ffb04a" : "#ff6a3a") : "#7a4a50"; l.fillRect(x - 1, y - 1, last ? 3 : 2, last ? 3 : 2);
          }
        }
        static void leagueSolo(Game s, League L, Func<double, double> X, Func<double, double> Y) {   // the pair without its master: one boot after the other, over the crowd
          var S = CONFIG.props.league.solo; double q = L.up ? 1 - Max(0, L.q) / S.air : 0, go = Sin(q * PI), dx = L.x1 - L.x0, m = L.up && dx < 0 ? -1 : 1, x = X(L.x), y = Y(L.y) + 8, z = go * S.lift;
          shadow(x, y + 5, Round(13 - go * 5));
          if (L.up) for (int i = 1; i < 8; i++) { double u = q - i * 0.06; if (u < 0) break; l.globalAlpha = 0.75 - i * 0.09; l.fillStyle = i < 3 ? "#fff2b0" : "#ff9a3a"; l.fillRect(Round(X(L.x0 + dx * u)), Round(Y(L.y0 + (L.y1 - L.y0) * u) + 8 - Sin(u * PI) * S.lift), 2, 2); }
          l.globalAlpha = 1;
          double tap = !L.up && Floor(s.t * 12) % 2 != 0 ? 0.45 : 0;
          spr("lgboot", bootTurn(L.up ? 0.9 * go : tap), x - m * (4 + 4 * go), y - 3 - z * 0.85, m < 0); spr("lgboot", bootTurn(-0.6 * go), x + m * (4 + 4 * go), y - 2 - z, m < 0);
        }
        static void leagueFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y);
          if (f.type == "lgup") {   // off the ground: a kick of dust
            l.globalAlpha = 0.6 * (1 - k); for (int i = 0; i < 7; i++) { double a = i / 7.0 * PI * 2, r = 3 + (T(f.k) ? 16 : 10) * k; pxEllipse(l, Round(x + Cos(a) * r), Round(y + Sin(a) * r * 0.6), 2 + 2 * k, 1.6 + 1.4 * k, i % 2 != 0 ? "#e8d8c0" : "#b8a48e"); }
            l.globalAlpha = 1; return;
          }
          if (f.type == "lgpoof") {   // the boots are gone: gold dust
            for (int i = 0; i < 18; i++) { double a = i * 2.4, r = (6 + i % 5 * 4) * Sqrt(k); l.globalAlpha = 1 - k; l.fillStyle = LG_DUST[i % 3]; double z = i % 4 != 0 ? 1 : 2; l.fillRect(Round(x + Cos(a) * r), Round(y + 4 + Sin(a) * r * 0.8 - 14 * k), z, z); }
            l.globalAlpha = 1; return;
          }
          var C = CONFIG.props.league; double R = f.r * PPU, e = 1 - (1 - k) * (1 - k); bool hit = f.n > 0 || f.r == C.solo.r, big = T(f.k);   // a landing: rings, clods, and for a seven-league one cracks and rays
          if (big) {
            l.globalCompositeOperation = "lighter"; glow(x, y - 4, 60 * (1 - k) + 10, "rgba(255,180,80,A)", 0.8 * (1 - k)); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 0.85 * (1 - k); for (int i = 0; i < 9; i++) { double a = i * 0.698 + 0.2, px = x, py = y; l.fillStyle = "#2a0c18"; for (int j = 0; j < 12 * e; j++) { a += (hash(i, j) - 0.5) * 0.9; px += Cos(a) * R / 12; py += Sin(a) * R / 12 * C.squash; l.fillRect(Round(px), Round(py), j < 5 ? 3 : 2, 2); } }
            l.globalAlpha = 1 - k; foreach (var (q, c, w) in LG_RINGS) { l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, R * e * q, R * e * q * C.squash, 0, 0, PI * 2); l.stroke(); }
          } else {
            l.globalAlpha = (hit ? 0.9 : 0.45) * (1 - k); l.strokeStyle = "#4a2418"; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y, R * e, R * e * C.squash, 0, 0, PI * 2); l.stroke(); l.strokeStyle = hit ? "#ffe08a" : "#c8b8a4"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y, R * e, R * e * C.squash, 0, 0, PI * 2); l.stroke();
          }
          int n = big ? 22 : hit ? 11 : 6;
          for (int i = 0; i < n; i++) { double a = hash(i, 5) * PI * 2, d = R * (0.35 + 0.65 * hash(i, 9)) * e, up = Sin(k * PI) * (big ? 20 : 10) * (0.4 + hash(i, 2)); l.globalAlpha = Min(1, (1 - k) * 2); l.fillStyle = i % 3 != 0 ? "#8a6a50" : "#d8c0a0"; double z = i % 4 != 0 ? 2 : 3; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * C.squash - up), z, z); }
          l.globalAlpha = 1;
        }
    }
}
