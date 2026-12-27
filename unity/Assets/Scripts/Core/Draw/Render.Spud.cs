// render.js: испытание «Горячая картошка» (C359): spudAt, spudDash, spudGround, spudOver, spudFx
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
        // «Горячая картошка» (spudSystem in Sim). `spudAt`: where on the screen it is: juggled from hand to hand, over the head of the foe that has it, in the
        // air; `spudGround`: its shadow, the spot it is thrown at, how far it will burst, its pieces steaming; `spudOver`: over the crowd, the potato itself, round it a
        // ring of beads that go out as its time runs; `spudFx`: steam where it lands in a hand, the burst, a piece eaten
        const double SPUD_RING = 12;
        static (double x, double y, double g) spudAt(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var P = s.spud; var C = CONFIG.spud; double x = X(P.x), y = Y(P.y);
          if (P.st == "hands") { double k = P.t * 2, u = k - Floor(k), d = Floor(k) % 2 != 0 ? -1 : 1; return (x + d * (1 - 2 * u) * 8, y - 6 - 4 * u * (1 - u) * 20, y + 9); }
          if (P.st == "foe") { Foe o = null; foreach (var e in s.enemies) if (e.id == P.who) { o = e; break; } double r = o != null ? o.r : 6, u = P.t * 2.4 - Floor(P.t * 2.4); return (x + Sin(s.t * 9) * 2, y - r * PPU - 12 - 4 * u * (1 - u) * 9, y + r * PPU * 0.6); }
          if (P.st == "lie") { double h = P.t < 0.35 ? Abs(Sin(P.t / 0.35 * PI)) * 10 * (1 - P.t / 0.35) : 0; return (x, y - 3 - h, y + 3); }
          double q = Min(1, P.t / (P.st == "fly" ? C.fall : P.st == "lob" ? C.air : C.toss)), up = P.st == "fly" ? 110 * (1 - q * q) : 4 * q * (1 - q) * (P.st == "lob" ? 46 : 20);
          return (x, y - 8 - up, y + 4);
        }
        static void spudDash(double x, double y, double R, double k, int n, double len)   // a dashed circle on the ground, lying flat
        {
          for (int i = 0; i < n; i++) { double a = (i + k) / n * PI * 2; l.fillRect(Round(x + Cos(a) * R) - 1, Round(y + Sin(a) * R * 0.8), len, 1); }
        }
        static void spudGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.spud; var P = s.spud;
          for (int i = 0; i < s.spudBits.Count; i++) {
            var b = s.spudBits[i]; double q = Min(1, b.t / 0.35), bx = X(b.x0 + (b.x - b.x0) * q), by = Y(b.y0 + (b.y - b.y0) * q), left = C.life - b.t; var im = SP["spudbit"][i % 3];
            if (left < 2 && Floor(left * 8) % 2 != 0) continue;
            l.fillStyle = "rgba(10,6,16,0.35)"; l.fillRect(Round(bx) - 5, Round(by) + 3, 10, 2);
            l.drawImage(im.n, Round(bx - im.w / 2.0), Round(by - im.h / 2.0 - 4 * q * (1 - q) * 22 - (q < 1 ? 0 : Abs(Sin(s.t * 3 + i)) * 2)));
            if (q >= 1) for (int j = 0; j < 2; j++) { double u = s.t * 0.9 + j * 0.5 + i * 0.3, v = u - Floor(u); l.fillStyle = $"rgba(255,255,255,{(0.5 * (1 - v)).toFixed(3)})"; l.fillRect(Round(bx - 2 + j * 4 + Sin(v * 6 + i) * 1.5), Round(by - 5 - v * 11), 1, 2); }
          }
          if (P == null) return;
          var A = spudAt(s, X, Y); double R = C.r * PPU, x = Round(A.x), g = Round(A.g);
          if (P.st != "hands") { l.fillStyle = "rgba(10,6,16,0.4)"; double w = P.st == "fly" ? 3 + Round(4 * Min(1, P.t / C.fall)) : 6; l.fillRect(x - w, g, w * 2, 2); l.fillRect(x - w + 2, g - 1, w * 2 - 4, 4); }
          if (P.st == "lob") {   // it comes down here
            double tx = X(P.x1), ty = Y(P.y1) + 6, r = C.grab * PPU;
            pxEllipse(l, Round(tx), Round(ty), r, r * 0.8, "rgba(255,120,50,0.22)");
          }
          if (P.st != "fly" && P.left < C.late) {   // how far it will reach
            double k = 1 - P.left / C.late, x0 = X(P.x), y0 = Y(P.y) + 4; bool on = Floor(P.left * (P.left < 1.2 ? 8 : 4)) % 2 != 0;
            pxEllipse(l, Round(x0), Round(y0), R, R * 0.8, $"rgba(255,70,30,{(0.07 + 0.13 * k * (on ? 1 : 0.5)).toFixed(3)})");
            l.fillStyle = on ? "#ffd25a" : "#ff5a2a"; spudDash(x0, y0, R, s.t * 0.4, 36, 3);
          }
        }
        static void spudOver(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.spud; var P = s.spud; var A = spudAt(s, X, Y); int hot = P.left < C.late ? 2 : P.left < C.fuse * 0.62 ? 1 : 0, spin = P.st == "lie" ? 0 : (int)(Floor(s.t * (P.st == "foe" ? 7 : 13)) % 8);
          double sh = hot == 2 ? Round(Sin(s.t * 70) * 1.2) : 0, x = Round(A.x) + sh, y = Round(A.y); var im = SP["spud"][hot * 8 + spin];
          if (P.st == "fly" || P.st == "toss" || P.st == "lob") {   // sparks and steam after it
            double q = Min(1, P.t / (P.st == "fly" ? C.fall : P.st == "lob" ? C.air : C.toss)), bx = X(P.x0) - X(P.x1), by = Y(P.y0) - Y(P.y1), bl = Or(Hypot(bx, by), 1);
            for (int i = 1; i < 7; i++) { l.fillStyle = $"rgba({(i % 2 != 0 ? "255,200,110" : "255,255,255")},{(0.6 - i * 0.08).toFixed(2)})"; double d = i * 5 * Min(1, q * 5); l.fillRect(Round(x + bx / bl * d) - 1, Round(y + by / bl * d - (P.st == "fly" ? i * 3 : 0) + Sin(i * 2 + s.t * 20) * 1.5), 2, 2); }
          }
          if (P.st == "lob") {   // the edge of the spot it comes down on, and a ring closing on it: over the crowd, or it is not seen
            double q = Min(1, P.t / C.air), tx = X(P.x1), ty = Y(P.y1) + 6, r = C.grab * PPU;
            l.fillStyle = "#ff7a2a"; spudDash(tx, ty, r, s.t * 2, 16, 3);
            l.fillStyle = "#fff0b0"; spudDash(tx, ty, r + 26 * (1 - q), -s.t * 2, 16, 2);
          }
          for (int i = 0; i < 3 + hot; i++) {   // steam off it
            double u = s.t * (1 + hot * 0.4) + i * 0.29, v = u - Floor(u);
            l.fillStyle = $"rgba(255,255,255,{(0.55 * (1 - v)).toFixed(3)})"; double z = 1 + Round(v * 2); l.fillRect(Round(x - 5 + i * 4 + Sin(v * 5 + i * 2) * 2), Round(y - 8 - v * 15), z, z);
          }
          l.drawImage(im.n, x - Round(im.w / 2.0), y - Round(im.h / 2.0));
          if (hot == 2 && Floor(P.left * (P.left < 1.2 ? 10 : 5)) % 2 != 0) { l.globalAlpha = 0.6; l.drawImage(im.wn, x - Round(im.w / 2.0), y - Round(im.h / 2.0)); l.globalAlpha = 1; }
          if (P.st == "fly") return;
          double n = Ceil(P.left / C.fuse * 12);   // its time, bead by bead
          for (int i = 0; i < 12; i++) {
            double a = -PI / 2 + i / 12.0 * PI * 2, bx = Round(x + Cos(a) * SPUD_RING), by = Round(y + Sin(a) * SPUD_RING);
            if (i < n) { l.fillStyle = "#2a1008"; l.fillRect(bx - 1, by - 1, 3, 3); l.fillStyle = hot == 2 ? "#ff5a3a" : hot != 0 ? "#ffa83a" : "#ffe48a"; l.fillRect(bx, by, 1, 1); l.fillRect(bx - 1, by, 2, 1); }
          }
        }
        static void spudFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - q) * (1 - q);
          if (f.type == "spdsear") {
            for (int i = 0; i < 7; i++) { double a = i / 7.0 * PI * 2; l.fillStyle = i % 2 != 0 ? $"rgba(255,140,50,{(1 - q).toFixed(3)})" : $"rgba(255,255,255,{(0.8 * (1 - q)).toFixed(3)})"; l.fillRect(Round(x + Cos(a) * (4 + e * 10)) - 1, Round(y - 6 + Sin(a) * (3 + e * 8) - q * 5) - 1, 2, 2); }
            return;
          }
          if (f.type == "spdeat") {
            for (int i = 0; i < 6; i++) { double a = i / 6.0 * PI * 2 + 0.4; l.fillStyle = $"rgba(255,{(i % 2 != 0 ? 216 : 240)},{(i % 2 != 0 ? 110 : 180)},{(1 - q).toFixed(3)})"; l.fillRect(Round(x + Cos(a) * e * 9) - 1, Round(y + Sin(a) * e * 7 - q * 8), 2, 2); }
            return;
          }
          double R = f.r * PPU;   // the burst: a flash, a ring of heat, gold and skin flying, clouds of steam
          if (q < 0.22) { double k = q / 0.22, r = R * (0.35 + 0.5 * k); pxEllipse(l, Round(x), Round(y), r, r * 0.8, $"rgba(255,{Round(244 - 60 * k)},{Round(190 - 110 * k)},{(0.75 * (1 - k * 0.6)).toFixed(3)})"); }
          l.fillStyle = $"rgba(255,{(f.k > 0 ? 90 : 170)},60,{(0.9 * (1 - q)).toFixed(3)})"; spudDash(x, y, R * (0.5 + 0.5 * e), f.n, 44, 3);
          for (int i = 0; i < 16; i++) {
            double a = i / 16.0 * PI * 2 + f.n * 0.7, d = R * (0.45 + (i * 7 % 5) * 0.13) * e, up = Sin(Min(1, q * 1.3) * PI) * (14 + i * 5 % 11), z = i % 3 != 0 ? 2 : 3;
            l.globalAlpha = Min(1, (1 - q) * 3); l.fillStyle = i % 3 == 0 ? "#8a5630" : i % 3 == 1 ? "#ffd878" : "#fff2b8"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d * 0.8 - up), z, z);
          }
          for (int i = 0; i < 9; i++) {
            double a = i / 9.0 * PI * 2 + f.n, d = R * 0.55 * e * (0.6 + (i * 5 % 4) * 0.13), z = Round(4 + 7 * e * (1 - q * 0.5) + i % 3);
            l.globalAlpha = 0.5 * (1 - q); l.fillStyle = i % 2 != 0 ? "#ffffff" : "#e8e4f0"; l.fillRect(Round(x + Cos(a) * d - z / 2), Round(y + Sin(a) * d * 0.7 - q * 22 - z / 2), z, z);
          }
          l.globalAlpha = 1;
        }
    }
}
