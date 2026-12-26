// render.js: Передразница (C325): glassy, mimeLineOn, mimeTwin, glassShard, mimeCutFx, mimeBurstFx
using System;
using System.Collections.Generic;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Передразница in the dance: the hero's own picture gone to rose quartz, lit from above, a glint slanting across it
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> glassCache = new Dictionary<HtmlCanvas, HtmlCanvas>(), roseCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static HtmlCanvas roseOf(HtmlCanvas img)   // its outline, all of one bright rose
        {
          if (!roseCache.TryGetValue(img, out var c)) {
            c = new HtmlCanvas(); c.width = img.width; c.height = img.height;
            var g = c.getContext("2d");
            g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#ffb4e0"; g.fillRect(0, 0, c.width, c.height);
            roseCache[img] = c;
          }
          return c;
        }
        static HtmlCanvas glassy(HtmlCanvas img)
        {
          if (!glassCache.TryGetValue(img, out var c)) {
            c = new HtmlCanvas(); c.width = img.width; c.height = img.height;
            var b = new HtmlCanvas(); b.width = img.width; b.height = img.height;
            Ctx2D g = c.getContext("2d"), q = b.getContext("2d");
            q.drawImage(img, 0, 0);
            q.globalCompositeOperation = "source-atop"; q.fillStyle = "rgba(0,0,0,0.4)"; q.fillRect(0, 0, b.width, b.height);   // his colours sink…
            q.globalCompositeOperation = "lighter"; q.fillStyle = "rgb(138,10,92)"; q.fillRect(0, 0, b.width, b.height);   // …into rose light
            g.drawImage(img, 0, 0);
            g.globalCompositeOperation = "source-in"; g.drawImage(b, 0, 0);
            g.globalCompositeOperation = "source-atop";
            g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, 0, c.width, Ceil(c.height * 0.4));
            g.fillStyle = "rgba(70,14,92,0.34)"; g.fillRect(0, Ceil(c.height * 0.7), c.width, c.height);
            g.fillStyle = "rgba(255,255,255,0.4)"; for (int y = 0; y < c.height; y++) g.fillRect(Round(c.width * 0.72 - y * 0.45), y, 2, 1);
            glassCache[img] = c;
          }
          return c;
        }
        // Передразница (ENEMIES.mime.mime). On the floor: the line she is his reflection across, brightest where he is, and a thread of
        // sparks from each of the two to it; it blushes red when he is about to step on it
        static readonly string[] MIME_HUE = { "#ffffff", "#ffd0e6", "#8ff0ff", "#ffd0e6" };
        static readonly double[][] MIME_CRACKS = { new double[] { -1, -6, 2, 3 }, new double[] { 2, -2, -2, 3 }, new double[] { -3, 1, 2, 3 }, new double[] { 1, 4, -2, 3 }, new double[] { -2, -3, -2, 4 }, new double[] { 3, -7, -1, 4 }, new double[] { 0, 0, 3, 4 }, new double[] { -3, 6, 2, 3 } };
        static void mimeLineOn(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          var K = ENEMIES[e.type].mime; var h = s.hero; bool bow = e.state == "mimebow"; double k = bow ? 1 - e.stateT / K.bow : 1;
          if (!bow && e.state != "mime") return;
          double off = (h.x - e.mx) * e.mnx + (h.y - e.my) * e.mny, cx = X(h.x - off * e.mnx), cy = Y(h.y - off * e.mny) + 10, tx = -e.mny, ty = e.mnx; int half = (int)Round(74 * Min(1, k * 1.4) * PPU / 4);
          double end = !bow && e.stateT < 1.5 && Floor(s.t * 10) % 2 != 0 ? 0.45 : 1, hot = !bow && off < 20 ? 1 - off / 20 : 0;
          for (int i = -half; i <= half; i++) {
            double u = Abs(i) / (double)(half + 1), x = Round(cx + tx * i * 4), y = Round(cy + ty * i * 4), al = (1 - u * u) * (bow ? 0.4 + 0.4 * k : 0.95) * end * (0.8 + 0.2 * Sin(s.t * 6 - Abs(i) * 0.7));
            if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
            l.globalAlpha = al * 0.7; l.fillStyle = "#5a1c5c"; l.fillRect(x - 1, y - 1, 5, 5);
            l.globalAlpha = al; l.fillStyle = hot > 0.25 && i % 2 != 0 ? "#ff5a6a" : MIME_HUE[((i % 4) + 4) % 4]; l.fillRect(x, y, 3, 3);
            if (i % 5 == 0) for (int e2 = -1; e2 <= 1; e2 += 2) {   // a pattern, the same on both sides
              double px = x + Round(e.mnx * e2 * 5), py = y + Round(e.mny * e2 * 5);
              l.fillStyle = "#ffd0e6"; l.fillRect(px, py - 1, 1, 3); l.fillRect(px - 1, py, 3, 1);
            }
          }
          if (!bow) for (int w = 0; w < 2; w++) {   // and the threads
            double x0 = X(w == 0 ? h.x : e.x), y0 = Y(w == 0 ? h.y : e.y) + 10, dx = cx - x0, dy = cy - y0, n = Floor(Hypot(dx, dy) / 6);
            l.fillStyle = "#ffd0e6";
            for (int i = 0; i < n; i++) { double q = (i + (s.t * 2) % 1) / n; l.globalAlpha = 0.6 * end * Min(1, q * 3) * (0.4 + 0.6 * q); l.fillRect(Round(x0 + dx * q), Round(y0 + dy * q), 1, 1); }
          }
          l.globalAlpha = 1;
        }
        // in the dance: his picture in crystal, cracking as she cuts; splinters whirl about her, fast when she moves; over her head as many
        // beads as it takes to break her
        static void mimeTwin(Game s, Foe a, double sx, double sy)
        {
          var K = ENEMIES[a.type].mime; var h = s.hero; var list = SP[heroSprite(s)]; int fr = (int)(h.moving ? Floor(s.t * 9) % 4 : 4 + Floor(s.t * 1.6) % 2); var sp = list[fr % list.Count];
          double turn = 1 - 2 * a.mnx * a.mnx; bool fl = Abs(turn) < 0.2 ? h.facing < 0 : h.facing * turn < 0; HtmlCanvas img = glassy(fl ? sp.f : sp.n), wh = fl ? sp.wf : sp.wn; double x = Round(sx - sp.w / 2.0), y = Round(sy - sp.h / 2.0), age = K.dur - a.stateT; bool run = a.mimeV >= K.min;
          glow(sx, sy, 22, "rgba(255,120,200,A)", 0.34 + 0.08 * Sin(s.t * 6));
          if (run) for (int i = 0; i < 2; i++) { double o = i == 0 ? 14 : 7; l.globalAlpha = i == 0 ? 0.22 : 0.4; l.drawImage(roseOf(wh), Round(x - a.cdx * o), Round(y - a.cdy * o)); }
          double R = (a.r + 3) * PPU, w = s.t * (run ? 13 : 3);
          void blade(bool front) {
            for (int i = 0; i < 4; i++) {
              double b = w + i * PI / 2, c = Cos(b), n = Sin(b); if ((n > 0) != front) continue;
              double bx = sx + c * R, by = sy + 3 + n * R * 0.55;
              for (int j = -3; j <= 3; j++) { l.globalAlpha = (run ? 1 : 0.6) * (1 - Abs(j) * 0.12); l.fillStyle = j > 1 ? "#ffffff" : j > -2 ? "#ffd0e6" : "#bb5aa8"; l.fillRect(Round(bx - n * j), Round(by + c * j * 0.55), 2, Abs(j) < 2 ? 2 : 1); }
            }
          }
          blade(false);
          var rim = roseOf(wh);
          l.globalAlpha = 0.85; l.drawImage(rim, x - 1, y); l.drawImage(rim, x + 1, y); l.drawImage(rim, x, y - 1); l.drawImage(rim, x, y + 1);
          l.globalAlpha = 1; l.drawImage(img, x, y);
          double fl2 = Max(age < 0.22 ? 1 - age / 0.22 : 0, a.flash > 0 ? 0.55 : 0);
          if (fl2 > 0) { l.globalAlpha = fl2; l.drawImage(wh, x, y); }
          l.globalAlpha = 1;
          for (int i = 0; i < Min(MIME_CRACKS.Length, a.mimeK); i++) {
            double cx = MIME_CRACKS[i][0], cy = MIME_CRACKS[i][1], d = MIME_CRACKS[i][2], n = MIME_CRACKS[i][3];
            for (int j = 0; j < n; j++) { double px = Round(sx + cx + (j % 2 != 0 ? d * 0.5 : 0) + j * Sign(d) * 0.6), py = Round(sy + cy + j); l.fillStyle = "#5a1c5c"; l.fillRect(px + 1, py, 1, 1); l.fillStyle = "#ffffff"; l.fillRect(px, py, 1, 1); }
          }
          blade(true);
          if (a.shardT < K.shard.tell) {   // a splinter coming out between her palms, towards him
            double k = 1 - a.shardT / K.shard.tell, gx = sx + a.mnx * 10, gy = sy + a.mny * 10;
            l.globalCompositeOperation = "lighter"; glow(gx, gy, 3 + 6 * k, "rgba(255,190,230,A)", 0.4 + 0.5 * k); l.globalCompositeOperation = "source-over";
            glassShard(gx, gy, a.mnx, a.mny, 3 + 5 * k);
          }
          l.globalAlpha = 1;
          for (int i = 0; i < K.need; i++) { double px = Round(sx - K.need * 1.5 + i * 3), py = y - 6; l.fillStyle = "#2a0c34"; l.fillRect(px - 1, py - 1, 4, 4); l.fillStyle = i < a.mimeK ? "#ffffff" : "#a8508e"; l.fillRect(px, py, 2, 2); }
        }
        static void glassShard(double x, double y, double ux, double uy, double len)   // a splinter of rose quartz flying point first
        {
          for (double i = -len; i <= len; i++) {
            double u = i / len, w = Round((1 - Abs(u - 0.2)) * 2.4);
            l.fillStyle = u > 0.6 ? "#ffffff" : u > -0.2 ? "#ffd0e6" : "#ee98cc"; for (double j = -w; j <= w; j += 1) l.fillRect(Round(x + ux * i * 0.8 - uy * j * 0.7), Round(y + uy * i * 0.8 + ux * j * 0.7), 1, 1);
          }
        }
        static void mimeCutFx(Fx f, Func<double, double> X, Func<double, double> Y)   // a stroke across the foe she ran through, splinters off it
        {
          double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), c = Cos(f.a + 0.5), n = Sin(f.a + 0.5), L = 5 + 9 * Min(1, k * 3);
          for (double i = -L; i <= L; i++) { l.globalAlpha = (1 - k) * (1 - Abs(i) / (L + 1)); l.fillStyle = Abs(i) < L * 0.5 ? "#ffffff" : "#ffb0dc"; l.fillRect(Round(cx + c * i), Round(cy + n * i), 2, 2); }
          for (int i = 0; i < 4; i++) { double a = hash(i, 51 + f.n) * PI * 2, v = 6 + 12 * hash(i, 53); l.globalAlpha = 1 - k; l.fillStyle = i % 2 != 0 ? "#8ff0ff" : "#ffd0e6"; l.fillRect(Round(cx + Cos(a) * v * k), Round(cy + Sin(a) * v * k + 8 * k * k), 1, 2); }
          l.globalAlpha = 1;
        }
        static void mimeBurstFx(Fx f, Func<double, double> X, Func<double, double> Y)   // she shatters: a ring runs out, splinters fly to its edge and drop
        {
          double k = f.t / f.life, e = 1 - (1 - k) * (1 - k), cx = X(f.x), cy = Y(f.y), R = f.r * PPU;
          if (k < 0.35) { l.globalCompositeOperation = "lighter"; glow(cx, cy, 34, "rgba(255,190,230,A)", 0.8 * (1 - k / 0.35)); l.globalCompositeOperation = "source-over"; }
          l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = "#ffd0e6"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy + 6, R * e, R * e * 0.7, 0, 0, PI * 2); l.stroke();
          for (int i = 0; i < 26; i++) {
            double a = i / 26.0 * PI * 2 + hash(i, 61), v = R * (0.45 + 0.55 * hash(i, 63)) * e, z = 1 + Floor(hash(i, 65) * 3), up = Sin(k * PI) * (8 + 10 * hash(i, 67));
            l.globalAlpha = Min(1, (1 - k) * 2); l.fillStyle = MIME_HUE[i % 4]; l.fillRect(Round(cx + Cos(a) * v), Round(cy + Sin(a) * v * 0.7 - up), z, (i + Floor(k * 12)) % 2 != 0 ? z : 1);
          }
          l.globalAlpha = 1;
        }
    }
}
