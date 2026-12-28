// render.js: событие «Каменный сфинкс» (C369): sandy, sphUp, sphDash, sphGround, drawSph, sphReach, sphPic, sphAir, sphFx, its lights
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
        // Каменный сфинкс: a foe turned to sandstone: its own shading kept, its colours gone (cached per image)
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> sandCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static readonly double[][] SAND_P = { new double[] { 52, 30, 24 }, new double[] { 124, 78, 48 }, new double[] { 186, 136, 82 }, new double[] { 226, 184, 122 }, new double[] { 248, 226, 176 } };
        static HtmlCanvas sandy(HtmlCanvas img)
        {
          if (sandCache.TryGetValue(img, out var c)) return c;
          c = new HtmlCanvas(img.Width, img.Height); var g = c.getContext("2d"); var d = g.createImageData(img.Width, img.Height); var q = d.data;
          for (int i = 0; i < img.px.Length; i++) {
            uint p = img.px[i]; double al = p >> 24; if (al == 0) continue;
            double r = (p & 255) * 255 / al, gr = (p >> 8 & 255) * 255 / al, b = (p >> 16 & 255) * 255 / al;
            double v = Min(0.999, Pow((r * 0.34 + gr * 0.5 + b * 0.16) / 255, 0.7) * 1.08) * 4, t = Round((v - Floor(v)) * 3) / 3; int a = (int)Floor(v);
            for (int j = 0; j < 3; j++) q[i * 4 + j] = (byte)Round(SAND_P[a][j] + (SAND_P[a + 1][j] - SAND_P[a][j]) * t);
            q[i * 4 + 3] = (byte)al;
          }
          g.putImageData(d, 0, 0);
          return sandCache[img] = c;
        }

        // Каменный сфинкс: the sand it came out of, the ring in which nobody hurries, its slabs
        const double SPH_Y = 37;   // its picture's middle over its base
        static readonly JsMap<double> SPH_PIC = new JsMap<double> { ["most"] = 0, ["least"] = 1, ["tough"] = 2, ["quick"] = 3, ["bite"] = 4 };   // the bubble's picture for each question
        static double sphUp(Sphinx k) { var C = CONFIG.sphinx; double q = k.st == "gone" ? Max(0, 1 - k.stT / C.gone) : Min(1, k.t / C.rise); return q * (2 - q); }
        static void sphDash(double x, double y, double R, double k, int n) { for (int i = 0; i < n; i++) { double a = (i + k) / n * PI * 2; l.fillRect(Round(x + Cos(a) * R) - 1, Round(y + Sin(a) * R * CONFIG.sphinx.squash), 3, 1); } }
        static void sphGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.sph; var C = CONFIG.sphinx; double q = sphUp(k), x = Round(X(k.x)), y = Round(Y(k.y)), cy = Y(k.y + C.back * 0.6), sd = k.seed * 6; bool move = k.st == "up" || k.st == "gone";
          l.globalAlpha = 0.42 * q; l.fillStyle = "#ffe9b8"; sphDash(x, cy, C.ring * PPU, s.t * 0.25, 72);
          l.globalAlpha = 0.55 * q; pxEllipse(l, x, y - 2, 52 * q, 22 * q, "#4a2a1c", sd);
          l.globalAlpha = 0.85 * q; pxEllipse(l, x, y + 1, 47 * q, 17 * q, "#b07c48", sd + 1); pxEllipse(l, x, y + 1, 42 * q, 14 * q, "#c89658", sd + 2);
          l.globalAlpha = 1;
          if (move) for (int i = 0; i < 26; i++) {   // sand pours off it, or closes over it
            double p = (s.t * 1.6 + hash(i, 83)) % 1, a = i * 2.4 + sd, d = 20 + p * 32;
            l.fillStyle = i % 3 != 0 ? "#e8c890" : "#fff2d0"; l.globalAlpha = 1 - p; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.42 - Sin(p * PI) * 9), 2, 2);
          }
          l.globalAlpha = 1;
          for (int i = 0; i < 3; i++) {
            var p = sphSlab(k, i); double u = k.st == "up" ? Max(0, Min(1, (k.t - 0.35 - i * 0.2) / 0.5)) : q; bool told = k.st == "yes" || k.st == "no"; if (u <= 0) continue;
            int f = told && i == k.right ? 1 : told && i == k.pick ? 2 : 0; double sx = X(p.x), sy = Y(p.y);
            if (u < 1) { l.globalAlpha = 0.5 * Sin(u * PI); pxEllipse(l, Round(sx), Round(sy), 27, 18, "#e8c890", sd + i); l.globalAlpha = 1; }
            spr("sphslab", f, sx, sy + 1.5 + Round((1 - u) * 5), false, false, Min(1, u * 1.4));
            if (k.st == "ask" && k.off != i && !s.over) {   // step here
              l.globalAlpha = (k.on == i ? 0.95 : 0.5) + 0.2 * Sin(s.t * 5 + i); l.fillStyle = "#fff2b0"; sphDash(sx, sy, 25 + (k.on == i ? 0 : 1.5 * Sin(s.t * 5 + i)), s.t, 22); l.globalAlpha = 1;
            }
          }
          if (k.st == "no" && !k.struck) {   // where its paw comes down
            double u = Min(1, k.stT / C.paw.warn), R = C.paw.r * PPU, px = Round(X(k.px)), py = Round(Y(k.py));
            l.globalAlpha = 0.2 + 0.25 * u; pxEllipse(l, px, py, R, R * C.squash, "#c01a10"); l.globalAlpha = 0.35 + 0.3 * u; pxEllipse(l, px, py, R * u, R * u * C.squash, "#3a0808");
            l.globalAlpha = 0.95; l.fillStyle = Floor(s.t * 14) % 2 != 0 ? "#ffd0a0" : "#ff4a2a"; sphDash(px, py, R, 0, 40); l.globalAlpha = 1;
          }
        }
        static void drawSph(Game s, Sphinx k, Func<double, double> X, Func<double, double> Y)
        {   // it itself, coming up out of the sand or sinking into it
          var C = CONFIG.sphinx; double q = sphUp(k), x = Round(X(k.x)), y = Round(Y(k.y)); bool move = k.st == "up" || k.st == "gone"; double wob = move ? Floor(s.t * 30) % 2 : 0;
          int f = k.st == "up" ? (k.t > C.rise * 0.8 ? 1 : 0) : k.st == "ask" ? (k.stT < 0.9 && Floor(k.stT * 9) % 2 == 0 ? 2 : (s.t + k.seed * 3) % 3.1 < 0.14 ? 0 : 1) : k.st == "yes" ? (k.stT >= C.look && k.stT < C.look + 0.8 ? 3 : 1)
            : k.st == "no" ? (sphReach(k) > 0 ? 5 : 4) : k.st == "bow" || k.got == C.riddles ? 6 : 0;
          l.save(); l.beginPath(); l.rect(x - 60, y - 110, 120, 113); l.clip();
          spr("sphinx", f, x + wob, y - SPH_Y + Round((1 - q) * 84));
          for (int i = 0; i < C.riddles; i++) { l.fillStyle = i < k.got ? "#6ff0e0" : "#5a3420"; double my = y - 15 + i * 5 + Round((1 - q) * 84); l.fillRect(x + wob - 3, my, 5, 3); if (i < k.got) { l.fillStyle = "#ffffff"; l.fillRect(x + wob - 2, my, 2, 1); } }   // the riddles solved, alight on the stele
          l.restore();
        }
        static double sphReach(Sphinx k)
        {   // how far its paw has come down: 0 raised, 1 on the ground
          var P = CONFIG.sphinx.paw; double a = 0.15, t = k.stT - P.warn;
          return t < -a ? 0 : t < 0 ? Pow((t + a) / a, 2) : t < P.stay * 0.55 ? 1 : Max(0, 1 - (t - P.stay * 0.55) / (P.stay * 0.4));
        }
        // …over the crowd: the tablets with the foes on them, what it asks, how long he has stood on a slab, the paw
        static void sphPic(string type, double x, double y, double dim)
        {   // a foe's portrait on its tablet: the top of it, if it is too big
          var im = SP[ENEMIES[type].sprite][0]; double w = Min(im.w, 33), h = Min(im.h, 34);
          l.globalAlpha = dim; l.drawImage(im.n, Floor((im.w - w) / 2), 0, w, h, Round(x - w / 2), Round(y + 17 - h - Floor((34 - h) / 2)), w, h); l.globalAlpha = 1;
        }
        static readonly (double d, string c, double o)[] SPH_LEG = { (9, "#3a1e18", 0), (7.6, "#b07c48", 0), (5, "#d6a866", -1.6), (2.2, "#f0d49a", -3) };
        static void sphAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.sph; var C = CONFIG.sphinx; double x = Round(X(k.x)), y = Round(Y(k.y));
          if (k.st == "no") {   // a foreleg of stone, stretched out to where he stood
            double r = sphReach(k);
            if (r > 0) {
              double x0 = x + 15, y0 = y - 27, x1 = X(k.px), y1 = Y(k.py) - 6, px = x + 25 + (x1 - x - 25) * r, py = y - 40 + (y1 - y + 40) * r - Sin(r * PI) * 14; int n = 16;
              foreach (var (d, c, o) in SPH_LEG) for (int i = 0; i <= n; i++) pxEllipse(l, Round(x0 + (px - x0) * i / n + o), Round(y0 + (py - 18 - y0) * i / n), d, d, c);
              spr("sphpaw", 0, px, py - 10);
            }
          }
          if (s.over) return;
          if (k.st == "ask" || k.st == "yes" || k.st == "no") {
            bool ask = k.st == "ask"; double pop = ask ? Min(1, k.stT / 0.22) : 1, bye = ask ? 1 : k.st == "yes" ? Max(0, Min(1, (C.nod - k.stT) / 0.2)) : Max(0, Min(1, (C.paw.warn + C.paw.stay - k.stT) / 0.2));
            for (int i = 0; i < 3; i++) {
              var p = sphSlab(k, i); bool on = ask && k.on == i, right = !ask && i == k.right, bad = !ask && i == k.pick && !right; double a = pop * bye * (ask || right ? 1 : bad ? 0.9 : 0.35);
              double cx = Round(X(p.x)), cy = Round(Y(p.y) - 50 - (on ? 5 : right ? 7 : 0) + Sin(s.t * 2.6 + i * 1.3) * 1.4 + (1 - pop) * 14);
              l.globalAlpha = 1; spr("sphcard", right ? 2 : bad ? 3 : on ? 1 : 0, cx, cy + 1, false, right && k.stT < 0.08, a);
              sphPic(k.opts[i], cx, cy - 1, a * (bad ? 0.5 : 1));
              if (right || bad) {   // a tick, or a cross
                l.globalAlpha = a; l.fillStyle = right ? "#ffffff" : "#ff6a4a";
                for (int j = -5; j <= 5; j++) { double yy = right ? (j < -2 ? j + 4 : -j) : j; l.fillRect(cx + 13 + j, cy + 13 + yy, 2, 3); if (bad) l.fillRect(cx + 13 + j, cy + 13 - yy, 2, 3); }
                l.globalAlpha = 1;
              }
              if (on) {   // the ring fills while he stands
                double u = Min(1, k.fill / C.hold), sx = X(p.x), sy = Y(p.y); int n = 44;
                for (int j = 0; j < n; j++) { double an = -PI / 2 + (double)j / n * PI * 2; bool lit = (double)j / n <= u; l.fillStyle = lit ? "#ffd84a" : "rgba(40,20,24,0.7)"; l.fillRect(Round(sx + Cos(an) * 24) - 1, Round(sy + Sin(an) * 24 * C.squash) - 1, lit ? 3 : 2, lit ? 3 : 2); }
              }
            }
            if (ask) spr("sphask", (int)SPH_PIC[k.q], x + 33, y - 70 + Round(Sin(s.t * 3) * 1.4 + (1 - pop) * 6), false, k.stT < 0.06, pop);
          }
        }
        static void sphLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)   // its eyes, the slabs, the answer
        {
          var k = s.sph; double q = sphUp(k); bool hot = k.st == "yes" && k.stT >= CONFIG.sphinx.look && k.stT < CONFIG.sphinx.look + 0.9;
          light(X(k.x), Y(k.y) - 34, hot ? 110 : 62, (hot ? 0.95 : 0.7) * q);
          for (int i = 0; i < 3; i++) { var p = sphSlab(k, i); light(X(p.x), Y(p.y) - 8, 34, 0.6 * q); }
        }
        static void sphFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - q) * (1 - q), R = f.r * PPU;
          if (f.type == "sphsand") {   // it runs out into a heap of sand, and the wind takes the heap
            double h = Max(8, R * 1.7), w = Max(5, R * 0.9), u = Min(1, q * 2.2);
            l.globalAlpha = Min(1, (1 - q) * 3); pxEllipse(l, Round(x), Round(y), w * (0.6 + 0.7 * u), 2 + 2.4 * u, "#b07c48", f.seed * 6); pxEllipse(l, Round(x), Round(y) - 1, w * (0.4 + 0.5 * u), 1 + 2 * u, "#f0d49a", f.seed * 6);
            for (int i = 0; i < 34; i++) {
              double a = hash(i, 87 + Floor(f.seed * 50)), b = hash(i, 91), t0 = b * 0.35, p = (q - t0) / 0.45; if (p < 0 || p > 1) { if (p < 0) { l.fillStyle = i % 2 != 0 ? "#d6a866" : "#f0d49a"; l.fillRect(Round(x + (a - 0.5) * 2 * w), Round(y - b * h), 3, 3); } continue; }
              l.fillStyle = i % 3 == 0 ? "#fff2d0" : i % 3 == 1 ? "#d6a866" : "#b07c48"; l.fillRect(Round(x + (a - 0.5) * 2 * w * (1 + p * 0.5)), Round(y - b * h * (1 - p * p)), 2, 2);
            }
            for (int i = 0; i < 6; i++) { double p = q * 1.3 - 0.3 - i * 0.03; if (p > 0 && p < 1) { l.globalAlpha = 0.7 * (1 - p); l.fillStyle = "#f0d49a"; l.fillRect(Round(x + p * 26 + i * 3), Round(y - 3 - Sin(p * 4 + i) * 4), 4, 1); } }
            l.globalAlpha = 1; return;
          }
          if (f.type == "sphgaze") {   // two beams out of its eyes sweep round, a ring of light runs out over the sand
            double cy = Y(f.y + CONFIG.sphinx.back * 0.6), ex = Round(x), ey = Round(y - 50);
            l.globalCompositeOperation = "lighter";
            if (q < 0.75) for (int sg = -1; sg <= 1; sg += 2) {
              double a = PI / 2 + sg * (0.15 + q * 2.1), L = R * Min(1, q * 5), x1 = ex + Cos(a) * L, y1 = ey + 40 * Min(1, q * 5) + Sin(a) * L * 0.72, w = 13;
              l.fillStyle = $"rgba(90,230,210,{(0.34 * (1 - q / 0.75)).toFixed(3)})"; l.beginPath(); l.moveTo(ex + sg * 5 - 1, ey); l.lineTo(ex + sg * 5 + 1, ey); l.lineTo(x1 + Sin(a) * w, y1 - Cos(a) * w); l.lineTo(x1 - Sin(a) * w, y1 + Cos(a) * w); l.fill();
            }
            l.globalCompositeOperation = "source-over";
            l.fillStyle = $"rgba(190,255,240,{(0.95 * (1 - q)).toFixed(3)})"; for (int i = 0; i < 90; i++) { double a = i / 90.0 * PI * 2; l.fillRect(Round(x + Cos(a) * R * e) - 1, Round(cy + Sin(a) * R * e), 3, 2); }
            l.fillStyle = $"rgba(255,232,170,{(0.7 * (1 - q)).toFixed(3)})"; for (int i = 0; i < 60; i++) { double a = (i + 0.5) / 60 * PI * 2, d = R * Max(0, e - 0.09); l.fillRect(Round(x + Cos(a) * d) - 1, Round(cy + Sin(a) * d), 3, 1); }
            return;
          }
          l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = "#2a1410";   // its paw has struck: cracks run out, sand flies
          for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2 + f.seed * 6, L = R * (0.7 + 0.5 * hash(i, 95)); double px = x, py = y; for (int j = 1; j <= 6; j++) { double nx = x + Cos(a + Sin(j * 2.1 + i) * 0.2) * L * j / 6, ny = y + Sin(a + Sin(j * 2.1 + i) * 0.2) * L * j / 6 * 0.72; l.fillRect(Round((px + nx) / 2) - 1, Round((py + ny) / 2), 4, 1); l.fillRect(Round(nx), Round(ny), 2, 2); px = nx; py = ny; } }
          for (int i = 0; i < 30; i++) { double a = i / 30.0 * PI * 2, d = R * (0.8 + e * (0.5 + 0.4 * hash(i, 97))); l.globalAlpha = 1 - q; l.fillStyle = i % 3 != 0 ? "#e8c890" : "#fff2d0"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.72 - Sin(q * PI) * (10 + 16 * hash(i, 99))), 3, 2); }
          l.globalAlpha = 1;
        }
    }
}
