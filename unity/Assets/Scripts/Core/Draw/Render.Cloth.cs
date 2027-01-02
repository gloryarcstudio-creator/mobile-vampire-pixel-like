// render.js: Скатерть-самобранка (C326): clothDir, clothGround, clothRoll, clothSack, feastSigns, feastFlip, clothFx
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
        static readonly string[] CLOTH_LINEN = { "#8f7f88", "#c4b4b2", "#e6dace", "#fbf4e6", "#ffffff" }, CLOTH_STITCH = { "#7a1424", "#c4283a", "#f0585a" };   // as in sprites.js
        static double clothDir(double a, double n) => ((Round(a / PI * n) % n) + n) % n;
        // on the ground: the cloth, tile over tile, its shade under it, the dishes with what is left on them
        static void clothGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.cloth; var C = CONFIG.props.cloth;
          foreach (var f in s.fx) if (f.type == "clothshake") {   // a ring of dust where it is shaken out
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), R = f.r * PPU * e;
            l.globalAlpha = 0.8 * (1 - q); l.strokeStyle = "#fbf4e6"; l.lineWidth = 2; l.beginPath(); l.ellipse(X(f.x), Y(f.y), R, R * C.squash, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "#c4283a"; l.lineWidth = 1; l.beginPath(); l.ellipse(X(f.x), Y(f.y), R * 0.86, R * 0.86 * C.squash, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
          }
          if (k == null || k.st == "tie") return;
          var P = k.pts; int i0 = k.st == "roll" ? (int)Floor(k.at / C.step) : 0;
          bool seen(double qx, double qy) { double x = X(qx), y = Y(qy); return x > -20 && y > -20 && x < W + 20 && y < H + 20; }
          l.globalAlpha = 0.4; for (int i = i0; i < P.Count; i++) if (seen(P[i].x, P[i].y)) spr("clothtile", 48 + clothDir(P[i].a, 24), X(P[i].x) + 1, Y(P[i].y) + 2);
          l.globalAlpha = 1; for (int i = i0; i < P.Count; i++) if (seen(P[i].x, P[i].y)) spr("clothtile", clothDir(P[i].a, 24) + i % 2 * 24, X(P[i].x), Y(P[i].y));
          foreach (var S in k.seats) {
            if (k.st == "roll" && S.d <= k.at) continue;
            double q = Min(1, (s.t - S.t0) / 0.22), x = X(S.tx), y = Y(S.ty) - 2 - Round((1 - q) * (1 - q) * 9), wob = S.e != 0 && S.left > 0 && S.left < 1 ? Round(Sin(s.t * 26 + S.dish)) : 0;
            if (!seen(S.tx, S.ty)) continue;
            spr("clothdish", S.left <= 0 ? 16 : S.left < 0.5 ? 8 + S.dish : S.dish, x + wob, y);
            if (S.left > 0.5 && S.dish < 3) for (int i = 0; i < 2; i++) { double u = (s.t * 0.7 + i * 0.5 + S.dish * 0.3) % 1; l.fillStyle = $"rgba(255,255,255,{(0.45 * (1 - u)).toFixed(3)})"; l.fillRect(Round(x - 1 + i * 3 + Sin(u * 7 + i) * 1.5), Round(y - 5 - u * 8), 1, 2); }   // steam off what is hot
            if (S.e == 0 && S.left > 0 && s.hero.hp < s.hero.maxHp && Sin(s.t * 5 + S.d) > 0.3) { l.fillStyle = "#ffe88a"; l.fillRect(Round(x), Round(y - 10), 1, 3); l.fillRect(Round(x) - 1, Round(y - 9), 3, 1); }   // one he could still have himself
          }
        }
        // what is still rolled up, or rolled up again, heads sticking out of it
        static void clothRoll(Game s, Cloth k, Func<double, double> X, Func<double, double> Y) {
          bool lay = k.st == "lay"; int z = lay ? (k.L < 45 ? 2 : k.L < 95 ? 1 : 0) : k.got < 6 ? 0 : k.got < 16 ? 1 : 2; double x = X(k.bx), y = Y(k.by) - 2, go = (lay ? k.L : k.at) * PPU, c = Cos(k.ba), n = Sin(k.ba);
          shadow(x, y + 5, 22);
          if (!lay) {   // heads and arms sticking out of it, round they go
            int i = 0;
            foreach (var e in s.enemies) if (e.feastT == 4 && !e.dead && i < 6) {
              double w = ((i * 5) % 6 - 2.5) * 4.6, b = go * 0.13 + i * 1.9, up = Cos(b); i++;
              if (up < -0.2) continue;
              spr(e.spr ?? ENEMIES[e.type].sprite, 0, x - n * w + c * Sin(b) * 7, y + c * w - 5 - z * 3 - up * 5 + n * Sin(b) * 5, Sin(b) < 0);
            }
          }
          spr("clothroll", clothDir(k.ba, 12) + (Floor(go / 5) % 2) * 12 + z * 24, x, y);
        }
        static void clothSack(Game s, Cloth k, Func<double, double> X, Func<double, double> Y) {   // the knot, hopping before it bursts
          var C = CONFIG.props.cloth; int z = k.got < 6 ? 0 : k.got < 16 ? 1 : 2; double q = Min(1, k.t / C.tie), hop = Abs(Sin(q * PI * 2.5)), x = X(k.bx), y = Y(k.by) + 4; bool late = q > 0.8;
          shadow(x, y - 1, 22 + z * 6 - hop * 6);
          l.globalCompositeOperation = "lighter"; glow(x, y - 14, 20 + 16 * q, "rgba(255,220,190,A)", 0.2 + 0.4 * q); l.globalCompositeOperation = "source-over";
          var S = SP["clothsack"][z * 2 + (hop > 0.5 ? 1 : 0)]; double bx = Round(x - S.w / 2.0 + (late ? Sin(s.t * 60) * 1.5 : 0)), by = Round(y - S.h + 2 - hop * (7 - z));
          l.drawImage(late && Floor(s.t * 24) % 2 != 0 ? S.wn : S.n, bx, by);
          for (int i = 0; i < Min(5, k.got); i++) {   // elbows and noses poking from within
            double b = i * 1.26 + 0.4, u = Max(0, Sin(s.t * 15 + i * 2.2)), r = 6 + z * 3.4;
            if (u > 0.3) { l.fillStyle = "#ffffff"; l.fillRect(Round(x + Cos(b) * r) - 1, Round(by + S.h - 10 - z * 3 + Sin(b) * r * 0.6) - 1, 3, 3); l.fillStyle = "#c4b4b2"; l.fillRect(Round(x + Cos(b) * r) - 1, Round(by + S.h - 8 - z * 3 + Sin(b) * r * 0.6), 3, 1); }
          }
        }
        static void feastSigns(Game s, Foe a, double x, double y, SpriteImg sz) {   // a guest: a bib tied on, crumbs while it eats, sleepy bubbles once it is full
          double by = Round(y + sz.h * 0.12), bx = Round(x);
          l.fillStyle = "#5a2a34"; l.fillRect(bx - 4, by - 1, 8, 1);
          l.fillStyle = "#ffffff"; l.fillRect(bx - 3, by, 6, 3); l.fillRect(bx - 2, by + 3, 4, 1); l.fillStyle = "#c4283a"; l.fillRect(bx - 2, by + 1, 1, 1); l.fillRect(bx + 1, by + 1, 1, 1);
          if (a.feastT == 2) for (int i = 0; i < 3; i++) { double q = (s.t * 2.6 + i / 3.0 + a.phase) % 1; int m = i % 2 != 0 ? 1 : -1; l.fillStyle = i != 0 ? "#ffc866" : "#f0585a"; l.fillRect(Round(bx + m * (2 + q * 6)), Round(by - 3 - Sin(q * PI) * 5 + q * 5), 1, 1); }
          else for (int i = 0; i < 2; i++) { double q = (s.t * 0.6 + i / 2.0 + a.phase) % 1; l.globalAlpha = 1 - q; l.fillStyle = "#cfe4ff"; double zx = Round(bx + 4 + q * 6 + Sin(q * 6) * 1.5), zy = Round(y - sz.h / 2.0 - 1 - q * 10); l.fillRect(zx, zy, 3, 1); l.fillRect(zx + 1, zy + 1, 1, 1); l.fillRect(zx, zy + 2, 3, 1); }   // z… z…
          l.globalAlpha = 1;
        }
        static bool feastFlip(Game s, Foe a) { var S = s.cloth != null && s.cloth.id == a.feastN ? s.cloth.seats[(int)a.feastI] : null; return S != null ? S.tx < a.x : s.hero.x < a.x; }
        static void clothFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y);
          if (f.type == "clothbite") {   // he picks it up: crumbs, a warm heart
            for (int i = 0; i < 6; i++) { double a = i * 1.05 + f.n, v = 4 + k * 9; l.globalAlpha = 1 - k; l.fillStyle = i % 2 != 0 ? "#ffc866" : "#fff0b0"; l.fillRect(Round(x + Cos(a) * v), Round(y - 4 + Sin(a) * v * 0.6 + k * k * 8), 1, 1); }
            double hx = Round(x), hy = Round(y - 12 - k * 12); l.fillStyle = "#ff6a7a"; l.fillRect(hx - 2, hy, 2, 2); l.fillRect(hx + 1, hy, 2, 2); l.fillRect(hx - 2, hy + 1, 5, 2); l.fillRect(hx - 1, hy + 3, 3, 1); l.fillRect(hx, hy + 4, 1, 1);
            l.globalAlpha = 1;
            return;
          }
          double up = 1 - (1 - k) * (1 - k), al = k < 0.6 ? 1 : (1 - k) / 0.4, w = 12 + 34 * Min(1, k * 2.6);   // the cloth flung open over them, waving
          if (k < 0.3) { l.globalCompositeOperation = "lighter"; glow(x, y - 8, 46, "rgba(255,230,200,A)", 0.9 * (1 - k / 0.3)); l.globalCompositeOperation = "source-over"; }
          l.globalAlpha = al;
          for (double i = -w; i < w; i += 2) {
            double v = Sin(i * 0.13 + k * 13), yy = Round(y - 12 - up * 30 + v * 4 - Abs(i) * 0.12), hh = Round(15 - 3 * v), xx = Round(x + i); int c = v > 0.25 ? 4 : v > -0.4 ? 3 : 2;
            l.fillStyle = "#2a1424"; l.fillRect(xx, yy - 1, 2, hh + 2);
            l.fillStyle = CLOTH_LINEN[c]; l.fillRect(xx, yy, 2, hh);
            l.fillStyle = CLOTH_STITCH[v > 0 ? 1 : 0]; l.fillRect(xx, yy + 1, 2, 1); l.fillRect(xx, yy + hh - 2, 2, 1); if ((int)((i - w) / 2) % 4 == 0) l.fillRect(xx, yy + ((int)hh >> 1), 2, 2);
          }
          for (int i = 0; i < 10; i++) {   // dishes and crumbs, everywhere
            double a = i * 0.63 + 0.3, v = f.r * PPU * (0.5 + 0.5 * hash(i, 71)) * up, dx = Cos(a) * v, dy = Sin(a) * v * 0.7 - Sin(k * PI) * (18 + 14 * hash(i, 73));
            if (i < 6) spr("clothdish", i % 2 != 0 ? 16 : 8 + i, x + dx, y + dy, false, null, al); else { l.globalAlpha = al; l.fillStyle = i % 2 != 0 ? "#ffc866" : "#f0585a"; l.fillRect(Round(x + dx), Round(y + dy), 2, 2); }
          }
          l.globalAlpha = 1;
          if (f.big) for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2 + k * 1.5, v = 12 + 46 * up; l.fillStyle = $"rgba(255,{(i % 2 != 0 ? 214 : 240)},110,{(1 - k).toFixed(3)})"; l.fillRect(Round(x + Cos(a) * v) - 1, Round(y - 16 + Sin(a) * v * 0.7), 3, 1); l.fillRect(Round(x + Cos(a) * v), Round(y - 17 + Sin(a) * v * 0.7), 1, 3); }
        }
    }
}
