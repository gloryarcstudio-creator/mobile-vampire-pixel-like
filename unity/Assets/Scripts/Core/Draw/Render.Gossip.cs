// render.js: Элита-сплетница (C403): gspWord, gspSize, gspEar, gspPath, gspAt, gspLine, gspGround, gspGear, gspAir, gspFx
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Элита-сплетница (Sim.Gossip.cs). `gspGround`: the thread's shadow and, by the thread the word is on, where to run through; `gspAir`: the thread from ear to ear, the cans, the word in its bubble, «!» and «?!» over heads, and `gspFx`;
        // `gspGear`: her kerchief, her can, her whisper, her burning cheeks
        static double gspWord(GspLine P, double k) => T(k) ? 1 + (P.id * 3 + k * 2) % 6 : 0;
        static (double w, double h, double k) gspSize(Foe e) { var name = Or(e.spr, ENEMIES[e.type].sprite); var sp = SP[name][0]; double k = e.elite ? eliteScale(name) * Or(e.grow, 1) : 1; return (sp.w * k, sp.h * k, k); }
        static (double x, double y) gspEar(Foe e, Func<double, double> X, Func<double, double> Y) { var (_, h, k) = gspSize(e); return (X(e.x), Y(e.y) - h / 2 - (k - 1) * 4 + h * 0.36); }
        static List<(double x, double y, bool on, double hum)> gspPath(Game s, GspLine P, Func<double, double> X, Func<double, double> Y) {   // the ears along the thread, from where the word is: x, y, is the can there yet, s it hums
          var K = CONFIG.elite.traits["gossip"]; double n = P.t < 0 ? Floor((P.t + P.L.Count * K.lay + K.wait) / K.lay) : 99; Foe w = T(P.i) ? null : gspFoe(s, P.of, true); var A = new List<(double, double, bool, double)>();
          if (w != null) { var (x, y) = gspEar(w, X, Y); A.Add((x, y, false, 0)); } else A.Add((X(P.sx), Y(P.sy) - 5, false, 0));
          for (int j = (int)P.i; j < P.L.Count; j++) { var o = gspFoe(s, P.L[j], true); if (o == null) break; var (x, y) = gspEar(o, X, Y); A.Add((x, y, j < n, P.hum[j])); }
          return A;
        }
        static (double x, double y) gspAt((double x, double y, bool on, double hum) a, (double x, double y, bool on, double hum) b, double q, double sag) => (a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q + Sin(q * PI) * sag);
        static void gspLine(Game s, (double x, double y, bool on, double hum) a, (double x, double y, bool on, double hum) b, double hum, bool near) {   // taut with a little sag; plucked, it swings and glows
          var K = CONFIG.elite.traits["gossip"]; double d = Hypot(b.x - a.x, b.y - a.y), n = Max(2, Ceil(d / 2)), nx = -(b.y - a.y) / Or(d, 1), ny = (b.x - a.x) / Or(d, 1), A = hum > 0 ? 7 * Min(1, hum / K.hum * 1.4) : 0; string c = hum > 0 ? "#e0b0ff" : near ? "#fff2b0" : "#f4f8ff";
          for (int pass = 0; pass < 2; pass++) for (int i = 0; i <= n; i++) {
            double q = i / n; var (x0, y0) = gspAt(a, b, q, 4); double v = T(A) ? Sin(q * PI) * Sin(q * 11 + s.t * 46) * A : 0, x = Round(x0 + nx * v), y = Round(y0 + ny * v);
            l.fillStyle = pass == 1 ? (i % 4 == 3 ? "#9ab0d0" : c) : "#1c1830"; if (pass == 1) l.fillRect(x, y, 2, hum > 0 || near ? 2 : 1); else l.fillRect(x - 1, y - 1, 4, 4);
          }
        }
        static void gspGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["gossip"];
          foreach (var P in s.gspL) {
            var A = gspPath(s, P, X, Y); int soon = -1;
            for (int j = 1; j < A.Count; j++) if (A[j].on) {
              var a = A[j - 1]; var b = A[j]; double off = 12, d = Hypot(b.x - a.x, b.y - a.y), n = Ceil(d / 5); l.fillStyle = "rgba(10,8,30,0.34)";
              for (int i = 1; i < n; i++) { var (x, y) = gspAt(a, b, i / n, 0); l.fillRect(Round(x) - 1, Round(y + off), 3, 2); }
              if (soon < 0 && !(A[j].hum > 0) && P.k < K.silly && !(j == 1 && P.g == P.L[(int)P.i])) soon = j;
            }
            if (soon > 0) {   // here he can still spoil it: a dashed path across the thread
              var a = A[soon - 1]; var b = A[soon]; var (x, y) = gspAt(a, b, 0.5, 0); double d = Or(Hypot(b.x - a.x, b.y - a.y), 1), nx = -(b.y - a.y) / d, ny = (b.x - a.x) / d, m = (X(s.hero.x) - x) * nx + (Y(s.hero.y) - y) * ny > 0 ? -1 : 1;
              for (int i = -2; i <= 2; i++) {
                double q = ((s.t * 2.2) % 1 + i) * 8 * m, px = Round(x + nx * q), py = Round(y + 12 + ny * q); l.globalAlpha = 0.95 - Abs(q) / 26;
                for (int pass = 0; pass < 2; pass++) for (int w = 0; w < 4; w++) for (int g = -1; g <= 1; g += 2) { double u = Round(px + (b.x - a.x) / d * w * 2 * g - nx * w * 1.6 * m), v = Round(py + (b.y - a.y) / d * w * 2 * g - ny * w * 1.6 * m); if (pass == 0) { l.fillStyle = "#3a2408"; l.fillRect(u - 1, v - 1, 4, 4); } else { l.fillStyle = "#ffe27a"; l.fillRect(u, v, 2, 2); } }
              }
              l.globalAlpha = 1;
            }
          }
        }
        static void gspGear(Game s, Foe a, double sx, double top, double dw, double dh, double k, bool flip, bool ice) {
          var (ox, hy) = wepHead(a, k); double dir = flip ? -1 : 1, x = Round(sx + dir * ox), y = Round(top + hy); GspLine P = null; foreach (var q in s.gspL) if (q.of == a.id) { P = q; break; }
          bool red = a.gspRed > 0;
          spr("gspshawl", !ice && (P != null || red) && Floor(s.t * 9) % 2 != 0 ? 1 : 0, x, y + 5 + (red ? 3 : 0), false);
          if (ice) return;
          if (red) {   // her cheeks burn, steam goes up
            bool w = Floor(s.t * 10) % 2 != 0; for (int m = -1; m <= 1; m += 2) { l.fillStyle = w ? "#ff5a4a" : "#ff8a6a"; l.fillRect(x + m * 6 - 2, y + 15, 5, 4); l.fillStyle = "#ffd0c0"; l.fillRect(x + m * 6 - 1, y + 15, 2, 1); }
            for (int i = 0; i < 6; i++) { double q = (s.t * 1.4 + i / 6.0) % 1, m = i % 2 != 0 ? 1 : -1; l.globalAlpha = 0.8 * (1 - q); l.fillStyle = "#fff0f0"; int r = 2 + (int)Round(q * 4); l.fillRect(Round(x + m * (13 + q * 9)) - (r >> 1), Round(y + 8 - q * 18), r, r); } l.globalAlpha = 1; return;
          }
          if (P != null && !T(P.i)) for (int i = 0; i < 3; i++) { double q = (s.t * 2.4 + i / 3.0) % 1; l.globalAlpha = 1 - q; l.fillStyle = "#ffffff"; l.fillRect(Round(x + dir * (11 + q * 12)), Round(y + 15 + (i - 1) * (3 + q * 5)), 3, 1); l.globalAlpha = 1; }
        }
        static void gspAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["gossip"];
          foreach (var P in s.gspL) {
            var A = gspPath(s, P, X, Y);
            for (int j = 1; j < A.Count; j++) if (A[j].on) gspLine(s, A[j - 1], A[j], A[j].hum, j == 1 && P.t > 0);
            for (int j = 0; j < A.Count; j++) { if (j > 0 && !A[j].on) continue; bool next = j + 1 < A.Count; if (!next && j == 0) continue; var q = next ? A[j + 1] : A[j - 1]; bool f = (q.x > A[j].x) == next; double young = j > 0 && P.t < 0 ? Max(0, 1 - (P.t + P.L.Count * K.lay + K.wait - (P.i + j) * K.lay) / 0.15) : 0; spr("gspcan", f ? 0 : 1, Round(A[j].x + (f ? 3 : -3)), Round(A[j].y - young * 8), false); }
            if (A.Count > 1 && A[1].on && P.t > 0) {   // the word itself
              double q = P.q, up = Abs(Sin(s.t * 9)) * 2; var (x, y) = gspAt(A[0], A[1], q, 4);
              for (int i = 1; i < 5; i++) { double u = q - i * 0.07; if (u < 0) break; var (tx, ty) = gspAt(A[0], A[1], u, 4); l.fillStyle = T(P.k) ? "#c080ff" : "#ff7a6a"; l.globalAlpha = 1 - i * 0.2; l.fillRect(Round(tx) - 1, Round(ty) - 1, 4, 4); } l.globalAlpha = 1; spr("gspword", gspWord(P, P.k), Round(x), Round(y - 14 - up), false);
            }
          }
          foreach (var e in s.enemies) {
            if (e.dead || T(e.under) || !T(e.gspSt)) continue;
            var (_, h, _) = gspSize(e); double x = Round(X(e.x)), y = Round(Y(e.y) - h / 2), b = Abs(Sin(s.t * 12 + e.phase)) * 3;
            if (e.gspSt == "mad") spr("gspmark", 0, x, Round(y - 8 - b), false);
            else if (e.gspSt == "back") spr("gspmark", 1, x, Round(y - 8 - b), false);
            else if (e.gspSt == "told") { l.fillStyle = "#1c1830"; l.fillRect(x - 3, y - 8, 7, 5); l.fillStyle = "#ff6a5a"; l.fillRect(x - 2, y - 7, 5, 3); }
          }
          foreach (var f in s.fx) if (f.type.StartsWith("gsp", StringComparison.Ordinal)) gspFx(s, f, X, Y);
        }
        static readonly string[] GSP_L = { "#ffd23c", "#7cffb0", "#ff8ac0", "#8ad0ff" };
        static void gspFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
          void ring(double r, double w, string c, double y0) { if (r * e < 2) return; l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y0, r * e, r * e * 0.8, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1; l.lineWidth = 1; }
          if (f.type == "gsppluck") {   // the thread springs off him both ways
            ring(20, 3, "#e0b0ff", y); for (int i = 0; i < 10; i++) { double m = i % 2 != 0 ? 1 : -1, d = (6 + (i >> 1) * 6) * e * 1.3, v = Sin(i * 2.1 + f.t * 40) * 5 * (1 - q), u = Round(x + f.ux * d * m - f.uy * v), w = Round(y - 6 + f.uy * d * m + f.ux * v); l.globalAlpha = 1 - q; l.fillStyle = "#2a1850"; l.fillRect(u - 2, w - 2, 6, 6); l.fillStyle = i % 3 != 0 ? "#ffffff" : "#d08aff"; l.fillRect(u - 1, w - 1, 4, 4); } l.globalAlpha = 1; return;
          }
          if (f.type == "gsptwist") {   // the letters fly out of order
            ring(26, 4, "#9a5ae0", y - 12); ring(17, 2, "#ffffff", y - 12);
            for (int i = 0; i < 9; i++) { double a = i / 9.0 * PI * 2 + e * 2.6, r = (8 + 20 * hash(f.seed, i)) * e, u = Round(x + Cos(a) * r), v = Round(y - 12 + Sin(a) * r * 0.85 - Sin(q * PI) * 8); int g = i % 3; l.globalAlpha = Min(1, (1 - q) * 2.5); l.fillStyle = "#1c1030"; l.fillRect(u - 3, v - 3, 7, 7); l.fillStyle = GSP_L[i % 4]; if (g == 0) { l.fillRect(u - 2, v - 2, 5, 1); l.fillRect(u, v - 2, 1, 5); } else if (g == 1) { l.fillRect(u - 2, v - 2, 1, 5); l.fillRect(u + 2, v - 2, 1, 5); l.fillRect(u - 2, v, 5, 1); } else { l.fillRect(u - 2, v - 2, 5, 1); l.fillRect(u - 2, v + 2, 5, 1); l.fillRect(u - 2, v - 2, 1, 5); } } l.globalAlpha = 1; return;
          }
          if (f.type == "gsphear") { ring(13, 2, T(f.k) ? "#c080ff" : "#ff7a6a", y - 6); return; }
          if (f.type == "gspshout") { string c = T(f.k) ? "#c080ff" : "#ff5a4a"; for (int j = 0; j < 3; j++) { double r = (16 + j * 14) * e; l.globalAlpha = 1 - q; l.strokeStyle = j % 2 != 0 ? "#ffffff" : c; l.lineWidth = 3; for (int z = 0; z < 2; z++) { double m = z * PI; l.beginPath(); l.ellipse(x, y - 6, r, r, 0, m - 0.7, m + 0.7); l.stroke(); } } l.globalAlpha = 1; l.lineWidth = 1; return; }
          if (f.type == "gspscold") {   // a jagged star, and a word in it
            double r = (10 + 3 * f.k) * (q < 0.25 ? q * 4 : 1), sh = Round(Sin(f.t * 60) * 2 * (1 - q)); l.globalAlpha = Min(1, (1 - q) * 3);
            for (int z = 0; z < 2; z++) { double o = z == 0 ? 3 : 0; l.fillStyle = z == 0 ? "#2a1030" : "#ffe27a"; l.beginPath(); for (int i = 0; i < 18; i++) { double a = i / 18.0 * PI * 2 + f.seed, d = (i % 2 != 0 ? r * 0.58 : r) + o; if (i == 0) l.moveTo(x + sh + Cos(a) * d, y - 8 + Sin(a) * d); else l.lineTo(x + sh + Cos(a) * d, y - 8 + Sin(a) * d); } l.closePath(); l.fill(); } spr("gspmark", 0, Round(x + sh), Round(y - 8), false); l.globalAlpha = 1; return;
          }
          if (f.type == "gspred") { ring(44, 5, "#ff5a4a", y - 6); ring(32, 2, "#ffd0c0", y - 6); for (int i = 0; i < 14; i++) { double a = i * 2.39996, d = 40 * e * (0.4 + 0.6 * hash(i, 5)), z = Sin(q * PI) * 24, u = Round(x + Cos(a) * d), v = Round(y + Sin(a) * d * 0.8 - z); l.globalAlpha = Min(1, (1 - q) * 3); l.fillStyle = "#7a4208"; l.fillRect(u - 3, v - 3, 6, 7); l.fillStyle = Floor(q * 14 + i) % 3 != 0 ? "#ffd23c" : "#fff6c8"; l.fillRect(u - 2, v - 2, 4, 5); } l.globalAlpha = 1; }
        }
    }
}
