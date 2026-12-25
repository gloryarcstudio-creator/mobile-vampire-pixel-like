// render.js: испытание «Душа нараспашку» (C332): soulful, hollow, apartFoot, apartGround, drawSoul, apartOpen, apartOver, apartLights, apartFx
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
        // «Душа нараспашку»: `soulful`, the hero's own sprite gone to blue light, melting away at the feet, a bright rim round it (the picture is
        // a pixel bigger each way); `hollow`, he himself with no soul in him, all grey
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> soulCache = new Dictionary<HtmlCanvas, HtmlCanvas>(), hollowCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static HtmlCanvas soulful(HtmlCanvas img)
        {
          if (!soulCache.TryGetValue(img, out var c)) {
            int w = (int)img.width, h = (int)img.height; HtmlCanvas layer() { var n = new HtmlCanvas(); n.width = w + 2; n.height = h + 2; return n; }
            c = layer(); var b = layer(); Ctx2D g = c.getContext("2d"), q = b.getContext("2d");
            foreach (var (x, y) in new[] { (0, 1), (2, 1), (1, 0), (1, 2) }) g.drawImage(img, x, y);
            g.globalCompositeOperation = "source-in"; g.fillStyle = "#e6fbff"; g.fillRect(0, 0, w + 2, h + 2);
            q.drawImage(img, 1, 1);
            q.globalCompositeOperation = "source-atop"; q.fillStyle = "rgba(70,180,255,0.62)"; q.fillRect(0, 0, w + 2, h + 2);
            q.globalCompositeOperation = "lighter"; q.fillStyle = "rgb(38,70,84)"; q.fillRect(0, 0, w + 2, h + 2);
            var m = layer(); var o = m.getContext("2d"); o.drawImage(img, 1, 1); o.globalCompositeOperation = "source-in"; o.drawImage(b, 0, 0);
            g.globalCompositeOperation = "source-over"; g.drawImage(m, 0, 0);
            g.globalCompositeOperation = "destination-out";
            for (int y = (int)Floor(h * 0.55); y < h + 2; y++) { g.fillStyle = $"rgba(0,0,0,{Min(0.95, (y - h * 0.55) / (h * 0.45)).toFixed(3)})"; g.fillRect(0, y, w + 2, 1); }
            soulCache[img] = c;
          }
          return c;
        }
        static HtmlCanvas hollow(HtmlCanvas img)
        {
          if (!hollowCache.TryGetValue(img, out var c)) {
            c = new HtmlCanvas(); c.width = img.width; c.height = img.height;
            var g = c.getContext("2d");
            g.drawImage(img, 0, 0);
            g.globalCompositeOperation = "source-atop";
            g.fillStyle = "rgba(120,120,142,0.62)"; g.fillRect(0, 0, c.width, c.height);
            g.fillStyle = "rgba(16,10,30,0.3)"; g.fillRect(0, Ceil(c.height * 0.5), c.width, c.height);
            hollowCache[img] = c;
          }
          return c;
        }
        // On the ground (`apartGround`) the line, light running along it, gold once all the sparks are home, and a ring
        // under each spark, with its reflection on his side: where he has to stand; the soul is an actor among the crowd (`drawSoul`); over the
        // night (`apartOver`) the sparks, the thread from breast to breast and the two halves of the heart; `apartFx` the rest
        static readonly string[] APART_RGB = { "255,122,92", "255,214,92", "110,226,255" };
        static double apartFoot() => CONFIG.bog.foot * PPU;
        static void apartGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.apart; var w = s.apart; double lx = Round(X(w.x)), hy = Y(s.hero.y) + apartFoot(), grow = Min(1, w.t / 0.45) * H, beat = 0.5 + 0.5 * Sin(s.t * 9); bool all = w.all > 0;
          double y0 = Max(0, Round(hy - grow)), y1 = Min(H, Round(hy + grow));
          l.fillStyle = all ? $"rgba(255,206,80,{(0.16 + 0.12 * beat).toFixed(3)})" : "rgba(120,226,255,0.1)"; l.fillRect(lx - 7, y0, 15, y1 - y0); l.fillRect(lx - 3, y0, 7, y1 - y0);
          for (double y = y0; y < y1; y += 2) {   // two threads of light twined round each other, as on water
            double a = y * 0.085 - s.t * 3, u = Sin(a) * 3;
            l.fillStyle = all ? "#ffe9a0" : "rgba(226,250,255,0.85)"; l.fillRect(lx + Round(u), y, 1, 2);
            l.fillStyle = all ? "#ffb030" : "rgba(150,170,255,0.8)"; l.fillRect(lx - Round(u), y, 1, 2);
          }
          for (double y = y0 + 17 - y0 % 34; y < y1; y += 34) { double k = Sin(s.t * 5 + y * 0.7); if (k > 0) lapStars(lx, y, 1, 0, "#ffffff", all ? "#fff6c8" : "#eafcff", 0); }
          if (w.t < C.@out) return;
          double R = C.get * PPU;
          for (int i = 0; i < w.marks.Count; i++) {
            var m = w.marks[i]; if (T(m.at)) continue;
            double x = Round(X(w.x + w.side * m.a)), x2 = Round(X(w.x - w.side * m.a)), y = Round(Y(w.y + m.b) + apartFoot()); string c = APART_RGB[i];
            pxEllipse(l, x, y, R, R * 0.6, $"rgba({c},{(0.2 + 0.08 * beat).toFixed(3)})"); lapRing(x, y, R, 0.6, 18, s.t * 1.2 * w.side, $"rgb({c})");
            pxEllipse(l, x2, y, R, R * 0.6, $"rgba({c},0.13)"); lapRing(x2, y, R, 0.6, 18, -s.t * 1.2 * w.side, $"rgba({c},0.7)");
          }
          if (all) foreach (int d in new[] { -1, 1 }) for (int n = 0; n < 2; n++) {   // up to the line, both of them
            double u = (s.t * 1.6 + n / 2.0) % 1; l.globalAlpha = Sin(u * PI); l.drawImage(SP["giantChev"][d > 0 ? 4 : 0].n, lx + Round(d * (28 - u * 20)) - 8, Round(hy) - 8);
          }
          l.globalAlpha = 1;
        }
        static void drawSoul(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero; var w = s.apart; double x = X(w.soul.x), y = Y(w.soul.y) - 3 + Round(Sin(s.t * 4) * 1.5), fr = h.moving ? Floor(s.t * 9) % 4 : 4 + Floor(s.t * 1.6) % 2, go = h.moving ? 1 : 0.35; bool flip = h.facing > 0;
          glow(x, y + 2, 24, "rgba(120,214,255,A)", 0.36 + 0.08 * Sin(s.t * 5));
          for (int n = 2; n >= 1; n--) spr(heroSprite(s), fr, x + h.dirX * n * 6 * go, y - h.dirY * n * 6 * go + (go < 1 ? n * 2 : 0), flip, "soul", 0.34 / n);
          spr(heroSprite(s), fr, x, y, flip, "soul", w.t < CONFIG.apart.@out ? 0.6 : 0.92);
          for (int n = 0; n < 6; n++) { double u = (s.t * 1.3 + n / 6.0) % 1, k = hash(n, 5) - 0.5; l.fillStyle = $"rgba(200,244,255,{(0.8 * (1 - u)).toFixed(3)})"; l.fillRect(Round(x + k * 14 + Sin(s.t * 6 + n) * 2), Round(y + 9 + u * 8), 2, 2); }
        }
        static void apartOpen(Game s, Func<double, double> X, Func<double, double> Y) {   // the light in his breast leans to the side it will fly to, and the heart over him trembles and comes in two
          var w = s.apart; double q = Min(1, w.t / CONFIG.apart.open), x = Round(X(s.hero.x)), y = Round(Y(s.hero.y)) - 1, lean = w.side * q * q * (5 + 2 * Sin(s.t * 26));
          glow(x + lean, y, 10 + q * 14, "rgba(120,214,255,A)", 0.3 + 0.5 * q);
          for (int i = 0; i < 9; i++) { double a = i / 9.0 * PI * 2 + s.t * 1.7, r0 = 6 + q * 3, r1 = r0 + 4 + q * 12 * (0.6 + 0.4 * Sin(s.t * 15 + i * 2)); l.fillStyle = $"rgba(214,246,255,{(0.75 * q).toFixed(3)})"; for (double r = r0; r < r1; r += 3) l.fillRect(Round(x + lean + Cos(a) * r) - 1, Round(y + Sin(a) * r) - 1, 2, 2); }
          spr(heroSprite(s), 4, x + lean * 1.8, y + 1, w.side > 0, "soul", 0.75 * q);
          double tear = Max(0, (q - 0.45) / 0.55), jig = q < 0.45 ? Round(Sin(s.t * 60) * 1.2) : 0;
          foreach (int d in new[] { -1, 1 }) spr("aptheart", d < 0 ? 0 : 1, x + jig + d * tear * 9, y - 36 + Round(tear * tear * 2), false, null, Min(1, q * 6));
        }
        static void apartOver(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.apart; var h = s.hero; var w = s.apart; var o = w.soul; double hx = X(h.x), hy = Y(h.y), ox = X(o.x), n = Floor(Abs(ox - hx) / 5); bool all = w.all > 0, cold = w.t > C.cold;
          if (w.st == "open") { apartOpen(s, X, Y); return; }
          for (int i = 1; i < n; i++) {   // the thread
            double u = i / n; bool run = (s.t * 1.8 + (u < 0.5 ? -u : u)) % 0.25 < 0.06; l.fillStyle = cold ? "rgba(170,220,255,0.55)" : run ? "#ffffff" : all ? "rgba(255,214,92,0.9)" : "rgba(255,214,130,0.5)";
            l.fillRect(Round(hx + (ox - hx) * u), Round(hy - 1 + Sin(u * PI) * 5 + Sin(u * 14 - s.t * 8) * 1.5), run ? 2 : 1, run ? 2 : 1);
          }
          if (w.t < C.@out) return;
          int j = 0;
          for (int i = 0; i < w.marks.Count; i++) {
            var m = w.marks[i];
            if (!T(m.at)) {
              double x = X(w.x + w.side * m.a), yy = Y(w.y + m.b) - 2 + Sin(s.t * 5 + i * 2) * 2;
              glow(x, yy, 13, $"rgba({APART_RGB[i]},A)", 0.5); spr("aptspark", i * 4 + Floor(s.t * 10 + i) % 4, x, yy);
              continue;
            }
            double u = Min(1, (s.t - m.at) / 0.4), a = s.t * 3.4 + j++ * PI * 2 / Max(1, w.got);   // round the soul
            spr("aptspark", i * 4 + Floor(s.t * 10 + i) % 4, ox + Cos(a) * 15 * u, hy - 4 + Sin(a) * 7 * u, false, null, Sin(a) < 0 ? 0.6 : 1);
          }
          double d = Or(Math.Sign(ox - hx), w.side), y = Round(hy - 37 + Sin(s.t * 6) * 1.5), pull = all ? Abs(Sin(s.t * 5)) * 4 : 0;   // the two halves of the heart, each over its own
          spr("aptheart", d > 0 ? 0 : 1, hx + d * pull, y); spr("aptheart", d > 0 ? 1 : 0, ox - d * pull, y);
          if (cold) for (int i = 0; i < 8; i++) { double u = (s.t * 0.9 + i / 8.0) % 1, k = hash(i, 9); l.fillStyle = $"rgba(214,240,255,{Sin(u * PI).toFixed(3)})"; l.fillRect(Round(hx + (k - 0.5) * 26 + Sin(s.t * 3 + i) * 2), Round(hy + 14 - u * 34), 2, 2); }
        }
        static void apartLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light) {
          var w = s.apart; double hy = Y(s.hero.y);
          if (w.st == "open") { light(X(s.hero.x), hy, 60, 0.5); return; }
          light(X(w.soul.x), hy, 52, 0.9);
          for (int d = -4; d <= 4; d++) light(X(w.x), hy + d * 40, 24, T(w.all) ? 0.6 : 0.4);
          foreach (var m in w.marks) if (!T(m.at)) { light(X(w.x + w.side * m.a), Y(w.y + m.b), 30, 0.85); light(X(w.x - w.side * m.a), Y(w.y + m.b) + 8, 24, 0.5); }
        }
        static void apartFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double x = X(f.x), y = Y(f.y), q = f.t / f.life, e = 1 - (1 - q) * (1 - q);
          if (f.type == "aptget") {
            l.globalAlpha = 1 - q; lapStars(x, y - 2, 7, 5 + e * 20, $"rgb({APART_RGB[(int)f.k]})", "#ffffff", 0.3); l.strokeStyle = $"rgb({APART_RGB[(int)f.k]})"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y + 6, 6 + e * 22, (6 + e * 22) * 0.6, 0, 0, PI * 2); l.stroke();
          } else if (f.type == "aptbite") {   // it cracks
            l.globalAlpha = 1 - q; glow(x, y, 20, "rgba(255,70,80,A)", 0.8 * (1 - q)); l.globalAlpha = 1 - q; lapStars(x, y, 6, 4 + e * 16, "#ff5a6a", "#ffd0d4", 0.8);
          } else if (f.k > 0) {   // home, whole
            double R = CONFIG.apart.r * PPU, u = Min(1, q / 0.55), g = 1 - (1 - u) * (1 - u);
            if (u < 1) { l.globalAlpha = 1 - u; pxEllipse(l, x, y, R * g, R * g * 0.8, "rgba(255,236,170,0.3)"); for (int k = 0; k < 3; k++) lapRing(x, y, R * g * (1 - k * 0.1), 0.8, 34, k * 0.4 + g, $"rgb({APART_RGB[k]})"); }
            for (int i = 0; i < 14; i++) { double a = i / 14.0 * PI * 2 + 0.2, r0 = 8 + g * 26, r1 = r0 + 16 * (1 - u); l.globalAlpha = 1 - u; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#ffe08a"; for (double r = r0; r < r1; r += 3) l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r * 0.8) - 1, 2, 2); }
            var im = SP["aptheart"][2]; double kk = q < 0.12 ? 3 : 2; l.globalAlpha = q < 0.6 ? 1 : (1 - q) / 0.4; l.drawImage(im.n, 0, 0, im.w, im.h, Round(x - im.w * kk / 2), Round(y - 40 - e * 10 - im.h * kk / 2), im.w * kk, im.h * kk);
          } else {   // home, but not all of it
            l.globalAlpha = 1 - q; foreach (int d in new[] { -1, 1 }) spr("aptheart", d < 0 ? 0 : 1, x + d * (2 + q * 12), y - 36 + q * q * 26, false, null, 1 - q);
            l.globalAlpha = 1 - q; for (int i = 0; i < 9; i++) { double a = i / 9.0 * PI * 2; l.fillStyle = i % 2 != 0 ? "#8a90b0" : "#c8d0e8"; l.fillRect(Round(x + Cos(a) * (5 + e * 20)), Round(y + Sin(a) * (5 + e * 20) * 0.7), 2, 2); }
          }
          l.globalAlpha = 1;
        }
    }
}
