// render.js: Змеёвка (C329): gildy, gildSnake, gildFoe, gildReady, gildFx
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
        // Змеёвка: a foe turned to gold, its own colours sunk into the metal, lit from above, a dark rim round it (cached per image)
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> gildCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static HtmlCanvas gildy(HtmlCanvas img)
        {
          if (!gildCache.TryGetValue(img, out var c)) {
            int w = (int)img.width, h = (int)img.height; HtmlCanvas layer() { var n = new HtmlCanvas(); n.width = w; n.height = h; return n; }
            c = layer(); var b = layer(); Ctx2D g = c.getContext("2d"), q = b.getContext("2d");
            q.drawImage(img, 0, 0);
            q.globalCompositeOperation = "source-atop"; q.fillStyle = "rgba(40,14,0,0.34)"; q.fillRect(0, 0, w, h);
            q.globalCompositeOperation = "lighter"; q.fillStyle = "rgb(116,62,0)"; q.fillRect(0, 0, w, h);
            var m = img;   // what is left of it without its rim: laid over itself a pixel off each way
            foreach (var (x, y) in new[] { (1, 0), (-1, 0), (0, 1), (0, -1) }) { var k = layer(); var p = k.getContext("2d"); p.drawImage(m, 0, 0); p.globalCompositeOperation = "source-in"; p.drawImage(img, x, y); m = k; }
            var o = m.getContext("2d");
            o.globalCompositeOperation = "source-in"; o.drawImage(b, 0, 0);
            o.globalCompositeOperation = "source-atop";
            o.fillStyle = "rgba(255,206,50,0.28)"; o.fillRect(0, 0, w, h);
            o.fillStyle = "rgba(255,246,170,0.3)"; o.fillRect(0, 0, w, Ceil(h * 0.36));
            o.fillStyle = "rgba(120,50,0,0.4)"; o.fillRect(0, Ceil(h * 0.68), w, h);
            o.fillStyle = "rgba(255,255,230,0.55)"; for (int y = 0; y < h; y++) o.fillRect(Round(w * 0.66 - y * 0.4), y, 2, 1);
            g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#4a1e06"; g.fillRect(0, 0, w, h);
            g.globalCompositeOperation = "source-over"; g.drawImage(m, 0, 0);
            gildCache[img] = c;
          }
          return c;
        }

        // Змеёвка (gildSystem in core.js). `gildSnake`: the little snake, its body along her way; `gildFoe`: a foe turned to gold; `gildReady`: ready to turn,
        // three scales about her feet light up one by one as foes close in; `gildFx`: turning, gold catching, flaking off, flying to pieces
        static void gildSnake(Game s, Func<double, double> X, Func<double, double> Y) {
          var G = s.gild; var K = CONFIG.hero.gild; var W = G.way; var h = s.hero; var L = new List<(double x, double y, double r, int g)>(); double up = Min(Min(1, G.t / 0.18), (K.t - G.t) / 0.15), len = K.tail * (0.35 + 0.65 * up);
          double x = h.x, y = h.y, gone = 0; int i = W.Count - 2;
          for (double d = 0; d <= len && i >= 0; ) {   // links every 1.7 units back along the way
            double dx = W[i] - x, dy = W[i + 1] - y, m = Hypot(dx, dy);
            if (m < 1.7 - gone) { gone += m; x = W[i]; y = W[i + 1]; i -= 2; continue; }
            double q = (1.7 - gone) / m; x += dx * q; y += dy * q; gone = 0; d += 1.7;
            double side = Sin(d * 0.42 - s.t * 17) * Min(1, d / 8) * 1.7, k = d / len; L.Add((X(x) - dy / m * side, Y(y) + 6 + dx / m * side, k > 0.6 ? Max(0, Round((1 - k) * 7.5)) : 3, L.Count % 4 == 1 ? 4 : 0));
          }
          foreach (var p in L) pxEllipse(l, p.x, p.y + 3, 4, 1.4, "rgba(8,10,24,0.3)");
          foreach (var p in L) spr("zmeylink", p.r, p.x, p.y);
          for (int j = L.Count - 1; j >= 0; j--) spr("zmeylink", 4 + L[j].g + L[j].r, L[j].x, L[j].y);
          double hx = X(h.x), hy = Y(h.y) + 6, a = h.facing < 0 ? PI : 0;
          if (L.Count > 0) { var b = L[Math.Min(3, L.Count - 1)]; if (Hypot(hx - b.x, hy - b.y) > 1) a = Atan2(hy - b.y, hx - b.x); }
          double c = Cos(a), e = Sin(a);
          if (Floor(s.t * 11) % 3 != 0) for (int j = 0; j < 4; j++) { l.fillStyle = "#ff4a5e"; if (j < 2) l.fillRect(Round(hx + c * (8 + j)), Round(hy + e * (8 + j)), 1, 1); else for (int m = -1; m <= 1; m += 2) l.fillRect(Round(hx + c * (8 + j) - e * m * (j - 1)), Round(hy + e * (8 + j) + c * m * (j - 1)), 1, 1); }
          spr("zmeyhead", ((Round(a / (PI * 2) * 16) % 16) + 16) % 16, hx, hy);
          if (L.Count > 0) for (int j = 0; j < 7; j++) {   // gold dust in her wake
            double q = (s.t * 2.2 + j / 7.0) % 1; var p = L[(int)Floor(j / 7.0 * L.Count)];
            l.globalAlpha = 1 - q; l.fillStyle = j % 2 != 0 ? "#ffd65a" : "#fff6c0"; l.fillRect(Round(p.x + Sin(j * 5 + s.t * 3) * 5), Round(p.y - q * 7), 1, 1);
          }
          l.globalAlpha = 1;
        }
        static readonly double[] GLINTX = { -0.2, 0.18, 0 }, GLINTY = { -0.2, -0.05, 0.16 };
        static void gildFoe(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var (sp, k, under, _) = foeBody(e); double x = X(e.x), y = Y(e.y), foot = Round(y + under), w = Round(sp.w * k), h = Round(sp.h * k), mid = foot - h / 2;
          if (x < -30 || y < -40 || x > W + 30 || y > H + 40) return;
          bool late = e.gildT < 0.7 && Floor(s.t * 14) % 2 == 0; double on = Min(1, (e.gildD - e.gildT) / 0.16); var img = e.gildF ? sp.f : sp.n;   // the gold wears off at the end
          void put(HtmlCanvas im) => l.drawImage(im, 0, 0, sp.w, sp.h, Round(x - w / 2), foot - h, w, h);
          shadow(x, foot - 1, Max(8, Round(w * 0.7)));
          if (on < 1) { put(img); l.save(); l.beginPath(); l.rect(Round(x - w), Round(foot - h * on), w * 2, h * 2); l.clip(); }   // it runs up from the feet
          put(e.flash > 0 ? (e.gildF ? sp.wf : sp.wn) : late ? img : gildy(img));
          if (on < 1) l.restore();
          if (e.elite) spr("frogcrown", 0, x, foot - h - 3);
          double g = (s.t * 0.9 + e.phase * 0.37) % 1.6;   // a glint wanders over it
          if (g < 0.3) { double q = Sin(g / 0.3 * PI) * 2.4; int a = (int)(Floor(s.t / 1.6 + e.id) % 3); double u = Round(x + GLINTX[a] * w), v = Round(mid + GLINTY[a] * h), r = Round(q); l.fillStyle = "#ffffff"; l.fillRect(u - r, v, r * 2 + 1, 1); l.fillRect(u, v - r, 1, r * 2 + 1); }
          if (e.gildT < 0.7) for (int i = 0; i < 4; i++) { double q = (s.t * 2.4 + i / 4.0) % 1; l.globalAlpha = 1 - q; l.fillStyle = "#ffc83a"; l.fillRect(Round(x + Sin(i * 7 + e.phase) * w * 0.4), Round(mid - h * 0.2 + q * h * 0.7), 1, 1); }
          l.globalAlpha = 1;
        }
        static void gildReady(Game s, double sx, double sy, bool back) {
          double n = Min(CONFIG.hero.gild.need, Or(s.gildNear, 0));
          if (s.gildT > 0 || s.gild != null) return;
          for (int i = 0; i < 3; i++) {
            double a = s.t * 1.6 + i * PI * 2 / 3, x = Round(sx + Cos(a) * 14), y = Round(sy + 6 + Sin(a) * 4); bool lit = i < n;
            if (Sin(a) < 0 != back) continue;
            l.fillStyle = "#04161e"; l.fillRect(x - 2, y - 1, 5, 3); l.fillRect(x - 1, y - 2, 3, 5); l.fillStyle = lit ? "#ffd65a" : "#28b8cc"; l.fillRect(x - 1, y - 1, 3, 3); l.fillStyle = lit ? "#ffffff" : "#9af4ec"; l.fillRect(x - 1, y - 1, 2, 1);
            if (lit) { l.globalCompositeOperation = "lighter"; glow(x + 1, y, 5, "rgba(255,214,90,A)", 0.5); l.globalCompositeOperation = "source-over"; }
          }
        }
        static readonly string[] GILDSCALE = { "#28b8cc", "#9af4ec", "#ffd65a" };
        static void gildFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double x = X(f.x), y = Y(f.y), q = f.t / f.life;
          if (f.type == "gildslip") {   // she folds down into a curl of scales, and it blows apart
            if (q < 0.45) { double k = 1 - q / 0.45; var sp = SP[heroSprite(s)][4]; var img = f.flip ? sp.f : sp.n; double w = Max(1, Round(sp.w * (0.3 + 0.7 * k))), hh = Max(1, Round(sp.h * k)); l.globalAlpha = 0.8 * k; l.drawImage(img, 0, 0, sp.w, sp.h, Round(x - w / 2), Round(y + sp.h / 2.0 - hh), w, hh); }
            for (int i = 0; i < 16; i++) { double a = i * 2.4 + q * 3, r = 3 + q * 17 * (0.6 + 0.4 * hash(i, 5)); l.globalAlpha = 1 - q; l.fillStyle = GILDSCALE[i % 3]; l.fillRect(Round(x + Cos(a) * r), Round(y + 5 + Sin(a) * r * 0.6 - Sin(q * PI) * 6), i % 2 + 1, 1); }
          } else if (f.type == "gildup") {   // she rises in a twist of gold
            for (int i = 0; i < 20; i++) { double u = i / 20.0, a = u * 9 + q * 8, r = 9 * (1 - q * 0.5); l.globalAlpha = (1 - q) * 0.95; l.fillStyle = i % 3 != 0 ? "#ffd65a" : "#fff6c0"; l.fillRect(Round(x + Cos(a) * r), Round(y + 12 - u * 28 * Min(1, q * 2.5) + Sin(a) * 2), i % 3 != 0 ? 1 : 2, 1); }
          } else if (f.type == "gildtouch") {
            l.globalAlpha = 1 - q; l.strokeStyle = "#ffe48a"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y + f.r, 4 + q * 11, 2 + q * 4, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 6; i++) { double a = i * 1.05; l.fillStyle = i % 2 != 0 ? "#fff6c0" : "#ffc83a"; l.fillRect(Round(x + Cos(a) * (5 + q * 5)), Round(y + 8 - q * 20 + Sin(a) * 3), 1, 2); }
          } else if (f.type == "gildmend") {   // a grain of the gold flies back to her
            double e = q * q * (3 - 2 * q), hx = X(s.hero.x), hy = Y(s.hero.y) - 2;
            for (int i = 0; i < 4; i++) { double u = Max(0, e - i * 0.06), r = Sin(u * PI) * (f.k - 3) * 5; l.globalAlpha = 1 - i * 0.22; l.fillStyle = i != 0 ? "#ffc83a" : "#fff6c0"; l.fillRect(Round(x + (hx - x) * u + r), Round(y + (hy - y) * u - Sin(u * PI) * 10), i != 0 ? 1 : 2, i != 0 ? 1 : 2); }
          } else if (f.type == "gildoff") {
            for (int i = 0; i < 9; i++) { l.globalAlpha = 1 - q; l.fillStyle = i % 3 != 0 ? "#e8a42a" : "#ffe48a"; l.fillRect(Round(x + (hash(i, 1) - 0.5) * 14), Round(y - 8 + hash(i, 2) * 10 + q * q * 12), i % 2 + 1, 1); }
          } else if (f.type == "gildburst") {   // splinters of gold, each turning over as it flies, and a coin or two of light
            double e = 1 - (1 - q) * (1 - q), R = f.r * PPU;
            l.globalCompositeOperation = "lighter"; glow(x, y, 10 + R * e * 0.8, "rgba(255,206,80,A)", 0.55 * (1 - q)); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - q; l.strokeStyle = "#ffe48a"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y + 4, R * e, R * e * 0.8, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = q < 0.6 ? 1 : (1 - q) / 0.4;
            for (int i = 0; i < 18; i++) {
              double a = i * 2.39996 + f.k, r = R * e * (0.35 + 0.65 * hash(i, f.k)), u = Round(x + Cos(a) * r), v = Round(y + Sin(a) * r * 0.85 - Sin(q * PI) * 7 * hash(i, 9)), z = (Floor(q * 12) + i) % 3;
              l.fillStyle = "#6a3408"; l.fillRect(u - 1, v, z == 1 ? 4 : 3, z == 2 ? 3 : 2); l.fillStyle = z != 0 ? "#ffc83a" : "#fff2b0"; l.fillRect(u, v, z == 1 ? 2 : 1, z == 2 ? 2 : 1);
            }
          }
          l.globalAlpha = 1;
        }
    }
}
