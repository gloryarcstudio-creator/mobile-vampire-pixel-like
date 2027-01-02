// render.js: Чих к правде (C363): sneezeGasp, sneezeFan, sneezeGround, sneezeNose, sneezeTickle, sneezePose, sneezeHero, sneezeFoe, sneezeSign, sneezeFx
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
        // `sneezeGround`: how far his sneeze will reach, filling up as he gasps; `sneezeHero`: he draws himself up, then doubles over; `sneezeFoe`: a foe
        // that has caught it does the same, a red nose, a feather at it; `sneezeSign`: only those, over a guardian; `sneezeFx`: the gust, «Будь здоров!»
        static double sneezeGasp(double q) { double u = q * 3, i = Min(2, Floor(u)); return Min(1, (i + Sin(Min(1, (u - i) * 1.7) * PI / 2)) / 3); }   // three breaths in, each deeper
        static void sneezeFan(double x, double y, double r, double a, double w, string c, double al) { l.globalAlpha = al; l.fillStyle = c; l.beginPath(); l.moveTo(x, y); l.arc(x, y, r, a - w, a + w); l.closePath(); l.fill(); }
        static void sneezeGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.sneeze; var C = CONFIG.omen.sneeze; var h = s.hero;
          if (k.st != "itch") return;
          double q = Min(1, k.t / C.itch), g = sneezeGasp(q), a = Atan2(h.dirY, h.dirX), x = X(h.x), y = Y(h.y) + 4, r = C.cone.len * PPU, w = C.cone.half, on = Min(1, k.t / 0.2); bool last = q > 0.8 && Floor(s.t * 16) % 2 != 0;
          sneezeFan(x, y, r, a, w, "#a8e8e0", 0.16 * on); sneezeFan(x, y, r * g, a, w, last ? "#ffffff" : "#c8fff2", 0.24 * on);
          for (int i = 0; i < 2; i++) {
            l.globalAlpha = on * 0.9; l.strokeStyle = i == 0 ? "#1c4a58" : last ? "#ffffff" : "#a8f0e4"; l.lineWidth = i == 0 ? 4 : 2; l.setLineDash(new double[] { 9, 6 }); l.lineDashOffset = -s.t * 22;
            l.beginPath(); l.arc(x, y, r, a - w, a + w); l.stroke();
            l.setLineDash(new double[] { }); for (int m = -1; m <= 1; m += 2) { double b = a + m * w; l.beginPath(); l.moveTo(x + Cos(b) * 16, y + Sin(b) * 16); l.lineTo(x + Cos(b) * r * Max(0.2, g), y + Sin(b) * r * Max(0.2, g)); l.stroke(); }
          }
          l.globalAlpha = 1;
        }
        static void sneezeNose(double x, double y, double q, double z) {   // red, and redder
          double r = Round(z * (q > 0.6 ? 2 : 1)); pxEllipse(l, x, y, r + 1, r + 1, "#5a0c18"); pxEllipse(l, x, y, r, r, q > 0.6 ? "#ff4a3e" : "#e8604e"); l.fillStyle = "#ffd0c0"; l.fillRect(x - r + 1, y - r + 1, 1, 1);
        }
        static void sneezeTickle(Game s, double x, double y, int dir, double i, double al) { double u = s.t * 9 + i; spr("snzfeather", (dir > 0 ? 9 : 15) + Round(Sin(u) * 1.3) + 16, x + dir * (6 + Sin(u) * 2), y - 5 + Cos(u * 2) * 1.5, false, false, al); }
        static (double kw, double kh, double lean) sneezePose(double k) => k > 0 ? (1 - 0.1 * k, 1 + 0.2 * k, -2 * k) : (1 + 0.1 * -k, 1 - 0.22 * -k, 4 * -k);   // k 1 drawn up, −1 doubled over: how wide, how tall, how far it leans
        static void sneezeHero(Game s, double sx, double sy, double fr) {
          var k = s.sneeze; var C = CONFIG.omen.sneeze; var h = s.hero; int dir = h.facing < 0 ? -1 : 1; var sp = SP[heroSprite(s)][(int)fr]; double q = Min(1, k.t / C.itch), g = k.st == "itch" ? sneezeGasp(q) : -Max(0, 1 - k.t / C.back.t);
          var (kw, kh, lean) = sneezePose(g); double w = Round(sp.w * kw), hh = Round(sp.h * kh), foot = Round(sy + sp.h / 2.0);
          l.drawImage(h.hurt > 0 ? (dir < 0 ? sp.wf : sp.wn) : dir < 0 ? sp.f : sp.n, 0, 0, sp.w, sp.h, Round(sx - w / 2 + dir * lean), foot - hh, w, hh);
          double nx = Round(sx + dir * (4 + lean)), ny = Round(foot - hh * 0.62);
          sneezeNose(nx, ny, Max(0, g), 1);
          if (k.st == "itch") { double d = 1 - Min(1, k.t / 0.35); sneezeTickle(s, nx + dir * d * 14, ny - d * 26, dir, 0, 1); }
        }
        static void sneezeFoe(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          double x = X(e.x), y = Y(e.y); bool wt = e.flash > 0;
          if (x < -30 || y < -40 || x > W + 30 || y > H + 40) return;
          var (sp, k, under, name) = foeBody(e); var (ox, hy) = soloHead(name); double foot = Round(y + under), q = e.snzT > 0 ? 1 - e.snzT / e.snzD : 0; int dir = Cos(e.snzA) < 0 ? -1 : 1; double g = e.snzT > 0 ? sneezeGasp(q) : -Max(0, 1 - (s.t - e.snzP) / 0.24);
          var (kw, kh, lean) = sneezePose(g); double w = Round(sp.w * k * kw), h = Round(sp.h * k * kh), px = Round(x + dir * lean * k + (q > 0.75 ? Sin(s.t * 60 + e.phase) : 0));
          shadow(x, foot - 1, Max(8, Round(sp.w * k * 0.7)));
          l.drawImage(dir < 0 ? (wt ? sp.wf : sp.f) : wt ? sp.wn : sp.n, 0, 0, sp.w, sp.h, px - Floor(w / 2), foot - h, w, h);
          double top = Round(foot - h + hy * k * kh), hx = Round(px + dir * ox * k * kw), fx = Round((hx + px) / 2 + dir * 3 * k), fy = Round(top + Min(7 * k, (foot - top) * 0.4));
          if (e.elite) spr("frogcrown", 0, hx, top - 2);
          sneezeNose(fx, fy, Max(0, g), k > 1 ? 1.5 : 1);
          if (e.snzT > 0) sneezeTickle(s, fx, fy, dir, e.phase, Min(1, q * 6));
        }
        static void sneezeSign(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var e in s.enemies) if (e.boss && e.snzT > 0 && !e.dead) { var S = SP[ENEMIES[e.type].sprite][0]; int dir = Cos(e.snzA) < 0 ? -1 : 1; double x = Round(X(e.x)), y = Round(Y(e.y) - S.h / 2.0) - 9; sneezeNose(x, y, 1, 2); sneezeTickle(s, x + dir * 3, y, dir, 0, 1); }
        }
        static readonly int[] SNZ_PUFFS = { 5, 10, 22, 30 };
        static void sneezeFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, e = 1 - Pow(1 - k, 2.4), x = X(f.x), y = Y(f.y);
          if (f.type == "snzgust") {
            bool big = f.k == 3, more = f.k > 0; double r = f.r * PPU; int n = SNZ_PUFFS[(int)f.k];
            if (more) sneezeFan(x, y, r * e, f.a, f.w, "#e8fffa", 0.3 * (1 - k));
            for (int i = 0; i < 2; i++) { double lw = i == 0 ? 5 : 3; l.globalAlpha = (1 - k) * 0.9; l.strokeStyle = i == 0 ? "#1c4a58" : "#e8fffa"; l.lineWidth = more ? lw : lw - 2; l.beginPath(); l.arc(x, y, Max(2, r * e), f.a - f.w * 0.85, f.a + f.w * 0.85); l.stroke(); }
            for (int i = 0; i < n; i++) {   // puffs, those farthest out thinnest
              double b = f.a + (hash(i, 71 + f.seed) * 2 - 1) * f.w * 0.9, d = r * (0.2 + 0.8 * hash(i, 73 + f.seed)) * e, u = Min(5, Floor(k * 4 + hash(i, 77 + f.seed) * 1.8 + (more ? 0 : 1.4)));
              spr("snzpuff", u, x + Cos(b) * d, y + Sin(b) * d - 3 - 6 * k, false, false, Min(1, (1 - k) * 2.2));
            }
            for (int i = 0; i < (big ? 14 : more ? 8 : 4); i++) {   // streaks of wind
              double b = f.a + ((i + 0.5) / (big ? 7 : more ? 4 : 2) - 1) * f.w * 0.92, d = r * (0.3 + 0.6 * e), m = (big ? 22 : 11) * (1 - k); l.globalAlpha = (1 - k) * 0.9; l.strokeStyle = i % 2 != 0 ? "#a8f0e4" : "#ffffff"; l.lineWidth = i % 2 != 0 ? 1 : 2;
              l.beginPath(); l.moveTo(x + Cos(b) * (d - m), y + Sin(b) * (d - m)); l.lineTo(x + Cos(b) * d, y + Sin(b) * d); l.stroke();
            }
            if (big) for (int i = 0; i < 4; i++) { double b = f.a + (i - 1.5) * f.w * 0.45, d = r * (0.4 + 0.5 * hash(i, 79 + f.seed)) * e; spr("snzfeather", Floor(f.t * 22 + i * 5) % 16, x + Cos(b) * d, y + Sin(b) * d - 10 * Sin(k * PI), false, false, Min(1, (1 - k) * 3)); }
          } else if (f.type == "snzshot") {   // blown away
            for (int i = 0; i < 5; i++) { double b = f.a + (i - 2) * 0.3, d = 4 + 26 * e; l.globalAlpha = 1 - k; l.fillStyle = i % 2 != 0 ? "#a8f0e4" : "#ffffff"; l.fillRect(Round(x + Cos(b) * d), Round(y + Sin(b) * d), 2, 2); }
          } else {   // «Будь здоров!»: green crosses and hearts go up round him
            double r = 14 + 18 * e;
            for (int i = 0; i < 2; i++) { l.globalAlpha = (1 - k) * 0.9; l.strokeStyle = i == 0 ? "#0e4a34" : "#8affb0"; l.lineWidth = i == 0 ? 4 : 2; l.beginPath(); l.ellipse(x, y + 10, r, r * 0.6, 0, 0, PI * 2); l.stroke(); }
            void bit(string c, double u, double v, double w, double h) { l.fillStyle = c; l.fillRect(u, v, w, h); }
            for (int i = 0; i < 6 + f.n * 2; i++) {
              double b = i / (6 + f.n * 2) * PI * 2 + 0.4, u = Round(x + Cos(b) * (13 + 5 * Sin(k * 6 + i))), v = Round(y + 6 + Sin(b) * 8 - e * (26 + 10 * hash(i, 83))); l.globalAlpha = Min(1, (1 - k) * 2.5);
              if (i % 2 != 0) {
                bit("#0e4a34", u - 3, v - 2, 7, 5); bit("#0e4a34", u - 2, v - 3, 5, 7); bit("#8affb0", u - 2, v - 1, 5, 3); bit("#8affb0", u - 1, v - 2, 3, 5); bit("#ffffff", u - 1, v, 3, 1); bit("#ffffff", u, v - 1, 1, 3);
              } else {
                bit("#5a0c22", u - 3, v - 2, 7, 3); bit("#5a0c22", u - 2, v - 3, 2, 6); bit("#5a0c22", u + 1, v - 3, 2, 6); bit("#5a0c22", u - 1, v + 1, 3, 3);
                bit("#ff6a7e", u - 2, v - 1, 5, 2); bit("#ff6a7e", u - 2, v - 2, 2, 1); bit("#ff6a7e", u + 1, v - 2, 2, 1); bit("#ff6a7e", u - 1, v + 1, 3, 1); bit("#ff6a7e", u, v + 2, 1, 1); bit("#ffd8dc", u - 1, v - 1, 1, 1);
              }
            }
          }
          l.globalAlpha = 1;
        }
    }
}
