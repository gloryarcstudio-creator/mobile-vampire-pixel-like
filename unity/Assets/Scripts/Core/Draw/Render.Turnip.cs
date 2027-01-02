// render.js: Репка (C344): turBob, turnipGround, turnipBody, turnipArm, turnipOver, turnipFx, a slice of it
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
        static readonly string[] TUR_SKIN = { "#8a4210", "#cc7c18", "#f4b830", "#ffde68", "#fff6c0" }, TUR_FLESH = { "#c8a050", "#ecd48a", "#fbf0c0", "#fffbe6" };   // as in sprites.js
        static readonly string[] TUR_LEAF = { "#123f24", "#1f6e34", "#3a9c40", "#74cc4c", "#c4f27a" }, TUR_EARTH = { "#24140e", "#472a1a", "#6e4629", "#966a40", "#b98d5a" };
        static readonly double[] TUR_H = { 9, 16, 22, 28, 32, 33, 40 }, TUR_LEAF_H = { 9, 14, 19 };
        static double turBob(Turnip k) => k.st == "row" ? turTug(k) : k.st == "heave" ? Min(1, k.t / CONFIG.props.turnip.heave * 2) : 0;
        static void drawTurSlice(Game s, Pickup p, double px, double py) {
          glow(px, py, 12, "rgba(255,240,170,A)", 0.34 + Sin(s.t * 5 + p.x) * 0.1); shadow(px, py + 6, 8);
          spr("turslice", 0, px, py - Round(Abs(Sin(s.t * 3 + p.x)) * 2));
        }
        // on the ground: where it will come down, the hole it has left, the place at the end of the row
        static void turnipGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.turnip; var C = CONFIG.props.turnip;
          if (k.st == "heave" || k.st == "air") {
            double x = X(k.lx), y = Y(k.ly), q = k.st == "air" ? k.t / C.air : 0, R = C.r * PPU;
            l.globalAlpha = k.st == "air" ? 0.16 + 0.2 * q : 0.16; l.fillStyle = k.own ? "#ffd860" : "#e0a070"; l.beginPath(); l.ellipse(x, y, R, R * C.squash, 0, 0, PI * 2); l.fill();
            l.globalAlpha = 0.85; l.strokeStyle = k.own ? "#fff2a8" : "#e0a070"; l.lineWidth = 1; l.setLineDash(new double[] { 6, 4 }); l.lineDashOffset = -s.t * 24; l.beginPath(); l.ellipse(x, y, R, R * C.squash, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[] { }); l.lineDashOffset = 0;
            l.globalAlpha = 1;
            if (k.st == "air") shadow(X(k.x + (k.lx - k.x) * q), Y(k.y + (k.ly - k.y) * q), 24 + 16 * Abs(q - 0.5) * 2);
          }
          if (k.st == "air" || k.st == "lie" && k.n > 0) {   // the hole it has left behind
            double a = k.st == "lie" ? Min(1, (C.lie - k.t) / 0.5) : 1, x = X(k.x), y = Y(k.y);
            l.globalAlpha = 0.9 * Max(0, a); l.fillStyle = TUR_EARTH[2]; l.beginPath(); l.ellipse(x, y, 29, 13, 0, 0, PI * 2); l.fill();
            l.fillStyle = TUR_EARTH[3]; for (int i = 0; i < 14; i++) l.fillRect(Round(x + Cos(i * 0.45) * 27) - 1, Round(y + Sin(i * 0.45) * 12) - 1, 2 + i % 2, 2);
            l.fillStyle = TUR_EARTH[0]; l.beginPath(); l.ellipse(x, y - 1, 22, 8.5, 0, 0, PI * 2); l.fill(); l.globalAlpha = 1;
          }
          if (k.st != "row" || k.row.Count == 0) return;
          {
            double D = turPlace(k, k.row.Count); bool on = k.row.Count >= C.need; double x = X(k.x + Cos(k.a) * D), y = Y(k.y + Sin(k.a) * D), R = C.reach * PPU * (on ? 0.9 + 0.12 * Sin(s.t * 8) : 0.75);
            l.globalAlpha = on ? 0.3 : 0.14; l.fillStyle = on ? "#b8f06a" : "#ffe07a"; l.beginPath(); l.ellipse(x, y, R, R * 0.6, 0, 0, PI * 2); l.fill();
            l.globalAlpha = on ? 1 : 0.55; l.strokeStyle = on ? "#e8ffc0" : "#ffe07a"; l.lineWidth = 1; if (!on) l.setLineDash(new double[] { 3, 3 }); l.beginPath(); l.ellipse(x, y, R, R * 0.6, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[] { }); l.globalAlpha = 1;
          }
        }
        // it grows, sits and creaks, flies, lies split
        static void turnipBody(Game s, Turnip k, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.turnip;
          if (k.st == "air") {
            double q = Min(1, k.t / C.air), x = X(k.x + (k.lx - k.x) * q), y = Y(k.y + (k.ly - k.y) * q) - 14 - Sin(q * PI) * 90;
            for (int i = 3; i > 0; i--) { double u = Max(0, q - i * 0.05); spr("turfly", Floor(u * 20) % 12, X(k.x + (k.lx - k.x) * u), Y(k.y + (k.ly - k.y) * u) - 14 - Sin(u * PI) * 90, k.lx < k.x, "white", 0.1 * (4 - i) / 2); }
            spr("turfly", Floor(q * 20) % 12, x, y, k.lx < k.x);
            for (int i = 0; i < 6; i++) { double u = q - i * 0.07 - 0.04; if (u > 0) { l.fillStyle = TUR_EARTH[2 + i % 3]; l.fillRect(Round(X(k.x + (k.lx - k.x) * u) + (i * 7) % 11 - 5), Round(Y(k.y + (k.ly - k.y) * u) - 6 - Sin(u * PI) * 84 + i * 3), 2, 2); } }   // earth off its roots
            return;
          }
          if (k.st == "lie") {
            double a = Min(1, (C.lie - k.t) / 0.45);
            if (k.n > 0) { shadow(X(k.lx), Y(k.ly) + 4, 60); spr("turhalf", 0, X(k.lx), Y(k.ly) - 10 - Round(Abs(Sin(Min(1, k.t / 0.3) * PI)) * 5), false, k.t < 0.06 ? "white" : null, a); return; }
            double q = Max(0, 1 - k.t / C.lie * 1.4), z = Floor(q * 5);   // nobody came: it shrinks back into the earth
            spr("turbig", z, X(k.x), Y(k.y) - 11, false, null, a); spr("turleaf", (z > 3 ? 1 : 0) * 5 + 2, X(k.x), Y(k.y) - 23 - z * 4, false, null, a);
            return;
          }
          {
            double c = Cos(k.a); bool g = k.st == "grow"; double q = g ? k.t / C.grow : 1; int z = g ? (int)Min(4, Floor(q * 5)) : k.st == "heave" ? 6 : 5; double tug = turBob(k); int n = k.row.Count;
            double pop = g ? Abs(Sin(q * 5 * PI)) * 2 : 0, x = X(k.x) + Round(c * tug * (k.st == "heave" ? 3 : 1.4) + (k.st == "heave" ? Sin(s.t * 70) * 1.2 : 0)), y = Y(k.y) - 11;
            double h = TUR_H[z]; int lz = z < 2 ? 0 : z < 4 ? 1 : 2; double lean = g || n == 0 ? 2 + Round(Sin(s.t * 1.6) * 0.8) : 2 + Round(c * (1.1 + tug));
            if (k.st == "row" && n >= C.need) { l.globalCompositeOperation = "lighter"; glow(x, y - 8, 46, "rgba(255,214,90,A)", 0.4 + 0.22 * Sin(s.t * 8)); l.globalCompositeOperation = "source-over"; }
            spr("turleaf", lz * 5 + Max(0, Min(4, lean)), x + (lean - 2) * 2, y + 11 - h - TUR_LEAF_H[lz] + Round(-pop - tug), false);
            spr("turbig", z, x, y - Round(pop * 0.5));
            if (tug > 0.2 || g) for (int i = 0; i < 6; i++) { double u = (s.t * 2.4 + i / 6.0) % 1, a = i * 1.05 + 0.4; l.fillStyle = TUR_EARTH[2 + i % 3]; l.globalAlpha = 1 - u; l.fillRect(Round(x + Cos(a) * (20 * q + u * 12)), Round(y + 14 + Sin(a) * 6 - Sin(u * PI) * 7), 2, 2); }   // the earth crumbles
            l.globalAlpha = 1;
            if (tug > 0.5 && n > 1) for (int i = 0; i < 3; i++) { l.fillStyle = "#fff6c0"; double a = -PI / 2 + (i - 1) * 0.7 - c * 0.5; l.fillRect(Round(x + Cos(a) * 30), Round(y - 8 + Sin(a) * 30), 2, 2); }
          }
        }
        static void turnipArm(Game s, Foe a, double sx, double sy, SpriteImg sz) {   // both hands on the one before, or on the leaves
          var k = s.turnip; bool on = T(a.turI); double c = Cos(k.a), n = Sin(k.a), L = on ? 9 : 12, x0 = Round(sx - c * 3), y0 = Round(sy + 1), x1 = Round(sx - c * L), y1 = Round(sy + 1 - n * L * (on ? 0.8 : 1) - (on ? 0 : 4));
          double m = Max(1, Max(Abs(x1 - x0), Abs(y1 - y0)));
          for (int i = 0; i <= m; i++) { double x = Round(x0 + (x1 - x0) * i / m), y = Round(y0 + (y1 - y0) * i / m); l.fillStyle = "#1a0f1e"; l.fillRect(x - 1, y - 1, 3, 4); }
          for (int i = 0; i <= m; i++) { double x = Round(x0 + (x1 - x0) * i / m), y = Round(y0 + (y1 - y0) * i / m); l.fillStyle = i > m - 2 ? "#ffe0b8" : "#c89a78"; l.fillRect(x, y, 1, 2); }
          if (turTug(k) > 0.4) { l.fillStyle = "#cfe8ff"; double y = Round(sy - sz.h / 2.0 - 3); l.fillRect(Round(sx + c * 5), y, 1, 2); l.fillRect(Round(sx + c * 8), y + 3, 1, 2); }   // sweat
        }
        static void turnipOver(Game s, Func<double, double> X, Func<double, double> Y) {   // how many there are, and the arrow for him to come
          var k = s.turnip; var C = CONFIG.props.turnip; int n = k.row.Count;
          if (k.st == "heave" && k.own) {   // he pulls too: lines of effort by his head
            double hx = X(s.hero.x), hy = Y(s.hero.y) - 16; l.fillStyle = "#fff6c0";
            for (int i = 0; i < 5; i++) { double a = -PI / 2 + (i - 2) * 0.55, r = 8 + (k.t * 40 + i * 3) % 7; l.fillRect(Round(hx + Cos(a) * r), Round(hy + Sin(a) * r), 2, 2); }
          }
          if (k.st != "row") return;
          double x = X(k.x), y = Y(k.y) - 82; bool on = n >= C.need, late = C.t - k.t < 4 && Floor(s.t * 6) % 2 == 0;
          double m = Max(C.need, n);
          for (int i = 0; i < m; i++) {   // a bead for each who pulls, of those it takes; the ones over that are gold
            double a = i - (m - 1) / 2, bx = Round(x + a * 6), by = Round(y + a * a * 0.4); bool lit = i < n;
            l.fillStyle = "#241408"; l.fillRect(bx - 2, by - 2, 5, 5); l.fillStyle = !lit ? "#6a5a4a" : late ? "#ff7a5a" : i >= C.need ? "#ffe07a" : on ? "#b8f06a" : "#f4b830"; l.fillRect(bx - 1, by - 1, 3, 3); if (lit) { l.fillStyle = "#ffffff"; l.fillRect(bx - 1, by - 1, 1, 1); }
          }
          if (!on || s.over) return;
          double D = turPlace(k, n), ax = Round(X(k.x + Cos(k.a) * D)), ay = Round(Y(k.y + Sin(k.a) * D) - 26 - Abs(Sin(s.t * 6)) * 6);
          for (int o = 1; o >= 0; o--) { l.fillStyle = o != 0 ? "#1c2a0c" : late ? "#ff7a5a" : "#c8ff7a"; l.fillRect(ax - 2 - o, ay - 9 - o, 5 + 2 * o, 8 + o); for (int i = 0; i < 6; i++) l.fillRect(ax - 5 + i - o, ay - 1 + i - (i != 0 ? 0 : o), 11 - 2 * i + 2 * o, 1 + o); }
          l.fillStyle = "#ffffff"; l.fillRect(ax - 1, ay - 8, 1, 7);
        }
        static void turnipFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - k) * (1 - k);
          if (f.type == "turfall") {   // flat on the back: dust to either side, a star
            l.globalAlpha = 0.8 * (1 - k); l.fillStyle = "#d8c0a0";
            for (int i = 0; i < 6; i++) { double m = i % 2 != 0 ? 1 : -1, d = (4 + i * 2.2) * (0.4 + e); l.fillRect(Round(x + m * d), Round(y - i % 3 - e * 3), 2, 2); }
            l.globalAlpha = 1 - k; l.fillStyle = "#fff2a8"; l.fillRect(Round(x + f.dir * 6) - 1, Round(y - 14 - e * 6), 3, 1); l.fillRect(Round(x + f.dir * 6), Round(y - 15 - e * 6), 1, 3); l.globalAlpha = 1;
            return;
          }
          var C = CONFIG.props.turnip; double R = f.r * PPU;   // it comes down: a ring, clods, juice and leaves
          if (k < 0.35) { l.globalCompositeOperation = "lighter"; glow(x, y - 6, 74, "rgba(255,226,130,A)", 0.9 * (1 - k / 0.35)); l.globalCompositeOperation = "source-over"; }
          l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = "#fff2a8"; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y, R * e, R * e * C.squash, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = "#d89a3a"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y, R * e * 0.84, R * e * 0.84 * C.squash, 0, 0, PI * 2); l.stroke();
          for (int i = 0; i < 26; i++) {
            double a = i * 0.7 + 0.2, v = R * (0.35 + 0.65 * hash(i, 41)) * e, up = Sin(Min(1, k * 1.25) * PI) * (14 + 26 * hash(i, 43)), px = Round(x + Cos(a) * v), py = Round(y + Sin(a) * v * C.squash - up); int z = i % 4;
            l.globalAlpha = Min(1, (1 - k) * 2.4); l.fillStyle = z == 0 ? TUR_FLESH[2] : z == 1 ? TUR_SKIN[2] : z == 2 ? TUR_LEAF[3] : TUR_EARTH[3]; l.fillRect(px, py, z == 2 ? 4 : 3, z == 2 ? 2 : 3); if (z < 2) { l.fillStyle = z != 0 ? TUR_SKIN[1] : TUR_FLESH[0]; l.fillRect(px, py + 2, 3, 1); }
          }
          l.globalAlpha = 1;
        }
    }
}
