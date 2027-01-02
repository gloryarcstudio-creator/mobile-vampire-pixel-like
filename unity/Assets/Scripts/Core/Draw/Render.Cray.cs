// render.js: Рак-свистун (C388): rakRise, rakLift, rakFrame, rakMound, rakGround, rakNote, rakRing, rakArrow, rakAir
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // `rakRise`: how far he is up, 0..1; `rakMound`: his hill, u of it out of the ground (cut off at the ground line); `rakGround`: a ring round the foot of a hill he can be shoved off, hills sinking;
        // `rakRing`: a whistle on its way, three dashed rings with notes on the first; `rakAir`: the whistles, streaks behind whoever is carried off, an arrow over the hill, the clay whistle over the hero
        const double RAK_UP = 15;
        static readonly string[] RAK_HIS = { "#fff0c0", "#ffb050", "#f06a30" }, RAK_OWN = { "#fffbe0", "#8fe8ff", "#4aa8e8" };
        static double rakRise(Foe a) { var K = ENEMIES["cray"].whistle; double u = a.state == "rakdig" ? 1 - a.stateT / K.dig : a.state == "rakoff" ? a.stateT / K.off : a.state == "rakpuff" || a.state == "rakblow" ? 1 : 0; return u * u * (3 - 2 * u); }
        static double rakLift(Foe a) => Round((a.state == "rakback" ? 8 : T(a.state) ? 13 : 10) + (a.elite ? 8 : 0) + rakRise(a) * RAK_UP);
        static double rakFrame(Game s, Foe a, bool ice, double fr)
        {
          if (!T(a.state)) return fr % 4;
          if (a.state == "rakback") return 24 + (ice ? 0 : Floor(s.t * 7) % 2);
          var K = ENEMIES["cray"].whistle; double sh = ice ? 0 : Floor(s.t * 18) % 2;
          if (a.state == "rakpuff") return 4 + 5 * Min(3, a.rakN + (a.stateT < K.tell * 0.5 ? 1 : 0)) + 1 + (a.stateT < K.tell * 0.6 ? sh : 0);
          if (a.state == "rakblow") return 4 + 5 * Min(3, a.rakN) + (a.stateT > K.gap * 0.35 ? 3 + sh : 0);
          return 4 + (a.state == "rakoff" ? 15 : 0);
        }
        static void rakMound(double x, double y, double u, double t)
        {
          double sh = Round((1 - u) * 26), wob = u > 0 && u < 1 ? Floor(t * 28) % 2 : 0;
          if (u <= 0) return;
          pxEllipse(l, x, y - 1, 32 * u, 9 * u, "rgba(14,12,10,0.4)");
          l.save(); l.beginPath(); l.rect(x - 40, y - 40, 80, 43); l.clip(); l.drawImage(SP["rakhill"][0].n, x - 30 + wob, y - 26 + sh); l.restore();
          if (u < 1) for (int i = 0; i < 10; i++) { double p = (t * 1.7 + hash(i, 71)) % 1, a = i * 2.4; l.fillStyle = i % 3 != 0 ? "#625c38" : "#2c2c1a"; l.fillRect(Round(x + Cos(a) * (22 + p * 14)) - 1, Round(y - 2 + Sin(a) * 6 - Sin(p * PI) * 11), 3, 3); }
        }
        static void rakGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          foreach (var p in s.rakH) {
            double x = Round(X(p.x)), y = Round(Y(p.y));
            if (p.st == "gone") { var e = s.enemies.Find(q => q.id == p.id && !q.dead); if (e == null || e.state != "rakoff") rakMound(x, y, 1 - p.t / Sim.RAK_FADE, s.t); } else if (p.t > 0.5 && !s.over) jstMark(x, y - 2, 34, s.t);
          }
        }
        static void rakNote(double x, double y, string c) { x = Round(x); y = Round(y); l.fillStyle = "rgba(20,12,24,0.7)"; l.fillRect(x - 3, y - 1, 6, 5); l.fillRect(x + 1, y - 7, 5, 8); l.fillStyle = c; l.fillRect(x - 2, y, 4, 3); l.fillRect(x + 1, y - 6, 1, 7); l.fillRect(x + 2, y - 6, 2, 2); l.fillRect(x + 4, y - 5, 1, 2); }
        static void rakRing(RakWhistle w, Func<double, double> X, Func<double, double> Y, double t)
        {
          var K = ENEMIES["cray"].whistle; double x = X(w.x), y = Y(w.y), end = Max(0, Min(1, (w.R + K.run * 0.2 - w.r) / (K.run * 0.2))), turn = w.own != 0 ? 1 : -1; var C = w.own != 0 ? RAK_OWN : RAK_HIS;
          for (int k = 2; k >= 0; k--) {
            double q = (Min(w.r, w.R) - k * 5) * PPU; if (q < 3) continue;
            double n = Max(8, Round(q * 1.7)), z = k != 0 ? 2 : 3; l.globalAlpha = end * (1 - k * 0.25); l.fillStyle = C[k];
            for (int i = 0; i < n; i++) if ((i + k * 3) % 12 < 10 - k * 2) { double a = i / n * PI * 2 + turn * t * 1.2; l.fillRect(Round(x + Cos(a) * q) - 1, Round(y + Sin(a) * q) - 1, z, z); }
          }
          double r = Min(w.r, w.R) * PPU; l.globalAlpha = end;
          if (r > 14) for (int i = 0; i < 8; i++) { double a = i * PI / 4 + w.id + turn * t * 0.8; rakNote(x + Cos(a) * (r + 5), y + Sin(a) * (r + 5) + Sin(t * 9 + i) * 2, i % 2 != 0 ? "#ffffff" : C[1]); }
          l.globalAlpha = 1;
        }
        static void rakArrow(double x, double y, double t) { double ay = y + Round(Sin(t * 6) * 3); for (int p = 0; p < 2; p++) { l.fillStyle = p != 0 ? "#ffd84a" : "#1c0c14"; double o = p != 0 ? 0 : 1; l.fillRect(x - 2 - o, ay - 9 - o, 5 + o * 2, 9 + o); for (int i = 0; i < 6; i++) l.fillRect(x - 6 + i - o, ay + i - (p != 0 ? 0 : 1), 13 - i * 2 + o * 2, p != 0 ? 1 : 3); } }
        static void rakAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var K = ENEMIES["cray"].whistle; var h = s.hero; var P = s.rakP;
          if (s.t < s.rakTill) foreach (var e in s.enemies) if (e.rakT > 0 && !e.dead) {   // streaks behind it
            double x = X(e.x), y = Y(e.y), q = e.rakT / e.rakL; bool own = e.rakO != 0;
            for (int j = -1; j <= 1; j++) for (int i = 0; i < 6; i++) { double d = e.r * PPU * 0.7 + 3 + i * 4 * q + Abs(j) * 3; l.globalAlpha = (1 - i / 6.0) * 0.85 * q; l.fillStyle = own ? (i % 2 != 0 ? "#8fe8ff" : "#ffffff") : i % 2 != 0 ? (e.rakF ? "#ff3a30" : "#ffb050") : e.rakF ? "#ffb0a0" : "#fff0c0"; l.fillRect(Round(x - e.rakX * d - e.rakY * j * 6) - 1, Round(y - e.rakY * d + e.rakX * j * 6) - 1, 3, 2); }
            l.globalAlpha = 1;
          }
          foreach (var w in s.rakW) rakRing(w, X, Y, s.t);
          foreach (var p in s.rakH) if (p.st == "up" && p.t > 0.5 && !s.over) rakArrow(Round(X(p.x)), Round(Y(p.y)) - 66, s.t);
          if (P != null && !s.over && h.hp > 0) {
            bool up = P.i != 0 && P.n != 0 ? P.t > K.each - 0.3 : P.t > 0.4 && P.i != 0; int hop = up ? 1 : 0; double x = Round(X(h.x)), y = Round(Y(h.y)) - 31 - heroUp(s) - hop * 3;
            l.drawImage(SP["rakpipe"][hop].n, x - 8, y - 7);
            for (int i = 0; i < P.n; i++) { double px = x - P.n * 3 + i * 6; l.fillStyle = "#1c0c14"; l.fillRect(px, y - 14, 5, 5); l.fillStyle = i == P.n - 1 && P.t < 0.5 && Floor(s.t * 12) % 2 != 0 ? "#ffffff" : "#ffd84a"; l.fillRect(px + 1, y - 13, 3, 3); }
            if (up) for (int i = 0; i < 3; i++) { double q = (s.t * 3 + i / 3.0) % 1; l.globalAlpha = 1 - q; rakNote(x + 8 + i * 5 + q * 6, y - 6 - q * 16, i % 2 != 0 ? "#8fe8ff" : "#fff0c0"); }
            l.globalAlpha = 1;
          }
        }
    }
}
