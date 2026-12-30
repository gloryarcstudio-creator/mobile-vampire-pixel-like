// render.js: Скалка (C382): sklTurn, sklHop, sklLane, sklGround, sklPin, sklFlatFoe, sklWheel, sklFx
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
        // `sklTurn`: the frame it is drawn in: x along the pin, y the way it rolls (or against it: `m` −1), so that the light stays above; `sklGround`: the trodden lane behind it, the sheet it unrolls,
        // chevrons home; `sklPin`: the pin or the roll, with those wound on it going round; `sklFlatFoe`: one flat on the ground, up again with a wobble; `sklWheel`: a slice; `sklFx`: a flop, knives, crumbs
        static readonly double[] SKL_R = { 6, 8, 10, 12, 14, 17 };
        static (double t, double m) sklTurn(double a) {
          double t = (a - PI / 2) % (PI * 2), m = 1;
          if (t > PI) t -= PI * 2; else if (t < -PI) t += PI * 2;
          if (t > PI / 2 + 0.02) { t -= PI; m = -1; } else if (t < -PI / 2 + 0.02) { t += PI; m = -1; }
          return (Round(t / PI * 48) * PI / 48, m);
        }
        static double sklHop(Game s) { double k = (s.t - s.sklHop) / 0.34; return k >= 0 && k < 1 ? Round(Sin(k * PI) * 13) : 0; }   // he hops over it
        static void sklLane(Game s, double x0, double y0, double x1, double y1, double half, bool sheet, double al, double seed) {   // from behind it (x0, y0) up to it
          double L = Hypot(x1 - x0, y1 - y0); if (L < 3) return;
          var (t, m) = sklTurn(Atan2(y1 - y0, x1 - x0)); double H = Round(half * PPU);
          l.save(); l.translate(Round(x1), Round(y1)); l.rotate(t); l.scale(1, m);
          if (sheet) {
            l.globalAlpha = al; l.fillStyle = "#a8824e"; l.fillRect(-H - 1, -L, H * 2 + 2, L); l.fillStyle = "#f3dfae"; l.fillRect(-H, -L + 1, H * 2, L - 1);
            l.fillStyle = "#dcc088"; for (double d = 6; d < L - 2; d += 9) for (int i = 0; i * 8 < H * 2 - 8; i++) l.fillRect(-H + 4 + i * 8 + (Floor(d / 9) % 2) * 4, -d, 2, 2);
            l.fillStyle = "#fffbec"; for (int i = 0; i < L / 5; i++) l.fillRect(Round((hash(i, seed) - 0.5) * (H * 2 - 6)), -Round(hash(i, seed + 7) * (L - 4)) - 2, 1, 1);
          } else {
            l.globalAlpha = al * 0.32; l.fillStyle = "#1a1206"; l.fillRect(-H, -L, H * 2, L); l.globalAlpha = al * 0.3; l.fillStyle = "#fff2c8"; l.fillRect(-H, -L, 2, L); l.fillRect(H - 2, -L, 2, L);
            for (double d = 4; d < L; d += 8) l.fillRect(-H + 5, -d, H * 2 - 10, 1);
          }
          l.restore(); l.globalAlpha = 1;
        }
        static void sklGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero; double F = CONFIG.bog.foot * PPU;
          foreach (var f in s.fx) if (f.type == "skllane") { double k = f.t / f.life; sklLane(s, X(f.x), Y(f.y) + F, X(f.x1), Y(f.y1) + F, f.w, T(f.n), k < 0.4 ? 1 : (1 - k) / 0.6, f.seed); }
          foreach (var w in s.weapons) if (w.skl != null) foreach (var P in w.skl) {
            double x = X(P.x), y = Y(P.y) + F, c = Cos(P.a), q = Sin(P.a);
            if (P.st == "out" || P.st == "on") { double d = (P.d - (P.st == "out" ? SKL.start : 0)) * PPU; sklLane(s, x - c * d, y - q * d, x, y, P.half, P.st == "on", 1, P.id); }
            if (P.st == "back" || P.st == "turn") {   // this way it comes home
              double d = 0, at = 8 + (s.t * 46) % 16;
              sklWay(P, h.x, h.y, w.st.speed, (wx, wy, a) => {
                d += w.st.speed * 0.06 * PPU; if (d < at || Hypot(wx - h.x, wy - h.y) < SKL.hop) return; at += 16;
                double px = Round(X(wx)), py = Round(Y(wy) + F), ux = Cos(a), uy = Sin(a);
                l.globalAlpha = 0.8; l.lineWidth = 2; for (int o = 1; o >= 0; o--) { l.strokeStyle = o != 0 ? "#3a1c10" : T(P.full) ? "#ffd040" : "#fff0c4"; l.beginPath(); l.moveTo(px - ux * 4 - uy * 5, py + o - uy * 4 + ux * 5); l.lineTo(px, py + o); l.lineTo(px - ux * 4 + uy * 5, py + o - uy * 4 - ux * 5); l.stroke(); }
              });
              l.globalAlpha = 1;
            }
          }
        }
        static void sklPin(Game s, Weapon w, SklPin P, Func<double, double> X, Func<double, double> Y) {
          int gold = T(w.st.slice) ? 1 : 0, th = 0; double n = P.n, r = T(n) ? sklR(P) * PPU : SKL_R[0]; if (T(n)) { th = 1; for (int i = 2; i < SKL_R.Length; i++) if (Abs(SKL_R[i] - r) < Abs(SKL_R[th] - r)) th = i; }
          var (t, m) = sklTurn(P.a); double R = SKL_R[th], B = Min(58, Round(P.half * PPU)), up = Round(R * 0.7), x = Round(X(P.x)), y = Round(Y(P.y) + CONFIG.bog.foot * PPU), wob = P.st == "turn" ? Round(Sin(P.t * 40) * 1.5) : 0;
          if (x < -80 || y < -80 || x > W + 80 || y > H + 80) return;
          int ph = (int)(((Floor(P.roll * m / (PI / 6)) % 4) + 4) % 4); var im = SP["sklroll"][gold * 24 + th * 4 + ph]; var gr = SP["sklgrip"][gold];
          l.save(); l.translate(x, y + 2); l.rotate(t); l.globalAlpha = 0.42; l.fillStyle = "#0c0614"; l.fillRect(-B - 9, -R + 1, B * 2 + 18, R * 2 - 1); l.restore();
          l.globalAlpha = 1; l.save(); l.translate(x, y - up - Abs(wob)); l.rotate(t);
          l.drawImage(gr.n, B - 5, -7); l.drawImage(gr.f, -B - 15, -7);
          l.drawImage(im.n, 0, 0, B + 4, im.h, -B - 4, -R - 3, B + 4, im.h); l.drawImage(im.n, im.w - B - 6, 0, B + 6, im.h, -2, -R - 3, B + 6, im.h);
          if (T(n)) foreach (var e in sklOn(s, P)) {   // round and round they go, flat on it
            double v = (P.roll - e.lasso.w) % (PI * 2) - PI * 0.5, k = Cos(v); if (k < 0.12) continue;
            var list = SP[e.spr ?? ENEMIES[e.type].sprite]; var fs = list[(int)(e.id % Math.Min(2, list.Count))]; double hh = Max(3, Round(Min(fs.h, R * 1.5) * k)), ww = Round(fs.w * 0.95), yy = Round(Sin(v) * R * m); var img = e.lasso.t < 0.1 ? fs.wn : fs.n;
            l.drawImage(img, 0, 0, fs.w, fs.h, Round(e.lasso.u * PPU * m) - Floor(ww / 2), yy - Floor(hh / 2), ww, hh);
          }
          l.restore();
          if (T(P.full) && Floor(s.t * 10) % 2 == 0) for (int i = 0; i < 3; i++) { double o = (hash(i, Floor(s.t * 5) + P.id) - 0.5) * B * 1.8, c0 = Cos(t), u0 = Sin(t), px = Round(x + c0 * o), py = Round(y - up + u0 * o - 4); l.fillStyle = "#ffd040"; l.fillRect(px - 2, py, 5, 1); l.fillRect(px, py - 2, 1, 5); l.fillStyle = "#ffffff"; l.fillRect(px, py, 1, 1); }
          double c = Cos(P.a), u = Sin(P.a);
          if (P.st != "turn") for (int i = 0; i < 7; i++) {   // earth and flour thrown up before it
            double q = (s.t * 4 + i / 7.0) % 1, o = (hash(i, P.id + Floor(s.t * 4 + i / 7.0)) - 0.5) * B * 2, d = R + 2 + q * 7; l.globalAlpha = 0.85 * (1 - q); l.fillStyle = i % 3 == 0 ? "#fff6dc" : i % 2 != 0 ? "#c8ac7c" : "#7a5c3c"; double z = q < 0.5 ? 3 : 2;
            l.fillRect(Round(x + c * d - u * o), Round(y + u * d + c * o - Sin(q * PI) * 7), z, z);
          }
          l.globalAlpha = 1;
        }
        static void sklFlatFoe(Game s, Foe a, double sx, double sy, double szh, double fr, bool ice, bool flip) {
          var list = SP[a.spr ?? ENEMIES[a.type].sprite]; var fs = list[(int)(((fr % list.Count) + list.Count) % Math.Min(2, list.Count))]; double el = s.t - a.sklA, left = a.sklF - s.t, q = Min(1, el / 0.09), u = Max(0, 1 - left / 0.3);
          double flat = 0.36 - 0.05 * Max(0, Sin(Min(1, el / 0.3) * PI)), ky = u > 0 ? flat + (1 - flat) * Min(1, u * 1.5) * (1 + 0.22 * Sin(u * PI * 2.4)) : 1 - (1 - flat) * q, kx = 1 + 0.42 * (1 - ky) / (1 - 0.36), w = Round(fs.w * kx), hh = Max(3, Round(fs.h * ky)), foot = Round(sy + szh / 2) + 1;
          bool wt = a.flash > 0; var img = wt ? flip ? fs.wf : fs.wn : ice ? icy(flip ? fs.f : fs.n) : flip ? fs.f : fs.n;
          pxEllipse(l, sx, foot - Round(hh * 0.4), Round(w * 0.5) + 2, Max(2, Round(hh * 0.45) + 1), "rgba(14,8,22,0.5)");
          l.drawImage(img, 0, 0, fs.w, fs.h, Round(sx - w / 2), foot - hh, w, hh);
          if (el < 0.22) { double k = el / 0.22; l.globalAlpha = 1 - k; l.fillStyle = "#fff6dc"; for (int i = 0; i < 8; i++) { double an = i / 8.0 * PI * 2, d = w * 0.45 + 8 * k; l.fillRect(Round(sx + Cos(an) * d) - 1, Round(foot - hh / 2 + Sin(an) * d * 0.45) - 1, 3, 2); } l.globalAlpha = 1; }
        }
        static void sklWheel(Game s, SklCut C, Func<double, double> X, Func<double, double> Y) {
          double x = Round(X(C.x)), y = Round(Y(C.y) + CONFIG.bog.foot * PPU), hop = Round(Abs(Sin(C.d * 0.09)) * 5), f = ((Round(C.a / PI * 8) % 8) + 8) % 8, c = Cos(C.a), u = Sin(C.a); bool back = ((Round(C.a / PI * 8) % 16) + 16) % 16 >= 8;
          if (x < -30 || y < -30 || x > W + 30 || y > H + 40) return;
          pxEllipse(l, x, y, 10, 4, "rgba(12,6,20,0.45)");
          for (int i = 0; i < 4; i++) { double q = (s.t * 5 + i / 4.0) % 1; l.globalAlpha = 0.7 * (1 - q); l.fillStyle = i % 2 != 0 ? "#fff0b4" : "#e09a3c"; l.fillRect(Round(x - c * (8 + q * 16)), Round(y - u * (8 + q * 16) - 3 - q * 4), 2, 2); }
          l.globalAlpha = 1;
          double sp = Floor(C.roll / (PI / 3)) % 6; spr("sklslice", f * 6 + (back ? sp : (6 - sp) % 6), x, y - 11 - hop);
        }
        static void sklFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, e = 1 - (1 - k) * (1 - k), x = X(f.x), y = Y(f.y);
          if (f.type == "sklhit") {   // splat: a flat ring and flour
            double r = Max(5, f.r * PPU); l.globalAlpha = (1 - k) * 0.9; l.strokeStyle = "#ffffff"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, r * (0.8 + 1.1 * e), r * (0.35 + 0.45 * e), 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 6; i++) { double a = i * 1.05 + f.seed, d = r * (0.6 + 1.5 * e); l.fillStyle = i % 2 != 0 ? "#fff6dc" : "#ffd890"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.5 - Sin(k * PI) * (4 + 5 * hash(i, f.seed))), 2, 2); }
          } else if (f.type == "sklend") {   // the last turn: the pin skips and is gone in a puff
            double c = -Sin(f.a), u = Cos(f.a), H = f.w * PPU;
            for (int i = 0; i < 12; i++) { double o = (i / 11.0 - 0.5) * 2 * H, d = 10 * e * (0.5 + hash(i, 3)); l.globalAlpha = (1 - k) * 0.9; l.fillStyle = i % 3 != 0 ? "#fff6dc" : "#d8c49a"; double z = Max(1, Round(5 * (1 - k))); l.fillRect(Round(x + c * o + u * d) - 2, Round(y + 4 + u * o - c * d - 8 * e), z, z); }
          } else if (f.type == "sklcut") {   // knives down across it, one after another
            double c = -Sin(f.a), u = Cos(f.a), H = f.w * PPU;
            for (int i = 0; i < f.n; i++) { double v = Max(0, Min(1, k * 2.2 - i / f.n)); if (v <= 0 || v >= 1) continue; double o = ((i + 0.5) / f.n - 0.5) * 2 * H, px = x + c * o, py = y + 2 + u * o; for (int j = 0; j < 2; j++) { l.globalAlpha = 1 - v; l.strokeStyle = j == 0 ? "#8a94b8" : "#ffffff"; l.lineWidth = j == 0 ? 4 : 2; l.beginPath(); l.moveTo(px + 9 - 4 * v, py - 34 + 18 * v); l.lineTo(px - 7, py + 6); l.stroke(); } }
          } else if (f.type == "sklcrumb") {   // a slice falls apart
            for (int i = 0; i < 10; i++) { double a = f.a + (hash(i, f.seed) - 0.5) * 3, d = 4 + 16 * e * (0.4 + hash(i, f.seed + 4)), z = i % 3 != 0 ? 2 : 3; l.globalAlpha = 1 - k; l.fillStyle = (i % 4) switch { 0 => "#e09a3c", 1 => "#fff4d2", 2 => "#c23c20", _ => "#e8f08a" }; l.fillRect(Round(x + Cos(a) * d), Round(y - 2 + Sin(a) * d * 0.7 - Sin(k * PI) * 9), z, z); }
          } else {   // a slice for him
            var im = SP["sklslice"][(int)(Floor(k * 9) % 6)]; var h = s.hero; double px = Round(X(h.x)), py = Round(Y(h.y) - 20 - Sin(k * PI) * 14), z = k > 0.7 ? 1 - (k - 0.7) / 0.35 : 1, w = Round(im.w * 0.75 * z), hh = Round(im.h * 0.75 * z);
            if (w > 1) l.drawImage(im.n, 0, 0, im.w, im.h, px - Floor(w / 2), py - Floor(hh / 2), w, hh);
            l.fillStyle = "#7cf08a"; for (int i = 0; i < 4; i++) { double q = (k * 1.6 + i / 4.0) % 1; l.globalAlpha = (1 - q) * (1 - k); l.fillRect(px - 12 + i * 8, Round(py + 14 - q * 14), 1, 3); l.fillRect(px - 13 + i * 8, Round(py + 15 - q * 14), 3, 1); }
          }
          l.globalAlpha = 1;
        }
    }
}
