// render.js lines 634–1145: pixel ellipses, bog pools, mist and murk, kites, ravens, weather and night life, roots, shadows, the convict's ball, boulders, the Lord rising, crags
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
        static void pxEllipse(Ctx2D c, double cx, double cy, double rx, double ry, string col, double wob = 0)
        {
          c.fillStyle = col;
          for (double y = -Floor(ry); y <= Floor(ry); y++) {
            var hw = Round(rx * Sqrt(Max(0, 1 - Pow(y / ry, 2))) + (T(wob) ? Sin(y * 1.9 + wob * 7) * 0.8 : 0));
            if (hw > 0) c.fillRect(Round(cx) - hw, Round(cy) + y, hw * 2, 1);
          }
        }
        // Туманная топь: one pool of mire, drawn once per size and look: muddy rim, dark water, lilies, reeds behind
        static readonly Dictionary<string, HtmlCanvas> bogCache = new Dictionary<string, HtmlCanvas>();
        static HtmlCanvas bogImage(double rx, double seed)
        {
          double ry = Round(rx * CONFIG.bog.flat); var key = JsNum.ToString(rx) + "|" + JsNum.ToString(Floor(seed * 6));
          if (bogCache.TryGetValue(key, out var c)) return c;
          c = new HtmlCanvas(); c.width = rx * 2 + 10; c.height = ry * 2 + 22;
          var x = c.getContext("2d"); var cx = rx + 5; var cy = ry + 16; var rng = makeRng(Floor(seed * 1e6) + rx);
          void put(string name, double fr, double px, double py)
          {
            var sp = SP[name][(int)fr];
            x.drawImage(sp.n, Round(px - (double)sp.w / 2), Round(py - sp.h));
          }
          pxEllipse(x, cx, cy + 1, rx + 3, ry + 2, "#272515", seed + 1);
          pxEllipse(x, cx, cy, rx + 1, ry + 0.5, "#33301c", seed + 2);
          pxEllipse(x, cx, cy, rx, ry, "#132822");
          pxEllipse(x, cx - rx * 0.1, cy - ry * 0.12, rx * 0.8, ry * 0.68, "#1b382f");
          x.fillStyle = "#3f6e5e";
          for (int i = 0; i < 3; i++) x.fillRect(Round(cx - rx * 0.5 + rng() * rx * 0.6), Round(cy - ry * 0.45 + i * ry * 0.3), 3 + Floor(rng() * 4), 1);
          for (int i = 0, n = 1 + (int)Floor(seed * 3); i < n; i++) {   // lily pads
            var a = seed * 6.283 + i * 2.3; var d = 0.35 + rng() * 0.3; var sp = SP["lily"][0];
            x.drawImage(SP["lily"][i == 0 && seed > 0.5 ? 1 : 0].n, Round(cx + Cos(a) * rx * d - (double)sp.w / 2), Round(cy + Sin(a) * ry * d - (double)sp.h / 2));
          }
          for (int i = 0; i < 2 + Floor(seed * 2); i++) {   // reeds along the far bank
            var a = PI * (1.15 + rng() * 0.7);
            put("reed", i % 3, cx + Cos(a) * rx * 0.95, cy + Sin(a) * ry * 0.9 + 3);
          }
          bogCache[key] = c;
          return c;
        }
        // Сугробы: one bank of snow, drawn once per size and look: its shadow, a dark rim, the shaded foot, the lit crest, wind ridges
        static readonly Dictionary<string, HtmlCanvas> bankCache = new Dictionary<string, HtmlCanvas>();
        static HtmlCanvas bankImage(double rx, double seed)
        {
          double ry = Round(rx * CONFIG.snowbank.flat); var w = Floor(seed * 6); var key = JsNum.ToString(rx) + "|" + JsNum.ToString(w);
          if (bankCache.TryGetValue(key, out var c)) return c;
          c = new HtmlCanvas(); c.width = rx * 2 + 12; c.height = ry * 2 + 16;
          var x = c.getContext("2d"); var cx = rx + 5; var cy = ry + 9;
          pxEllipse(x, cx + 2, cy + 3, rx + 4, ry + 2, "#5d6a94", w + 1);   // its shadow on the snow
          pxEllipse(x, cx, cy, rx + 2, ry + 1, "#3f4a72", w + 2);   // a dark rim, so the bank reads against the snowy ground
          pxEllipse(x, cx, cy - 1, rx + 1, ry, "#93a3cc", w + 2);   // the shaded foot of the bank
          pxEllipse(x, cx - 1, cy - 3, rx, ry, "#ccd7ef", w + 3);
          pxEllipse(x, cx - rx * 0.12 - 1, cy - 3 - ry * 0.28, rx * 0.8, ry * 0.62, "#e6edfa", w + 4);
          pxEllipse(x, cx - rx * 0.25 - 1, cy - 3 - ry * 0.5, rx * 0.45, ry * 0.3, "#fbfdff");   // the crest
          x.fillStyle = "#a7b6da";   // wind ridges across its face
          for (int i = 0; i < 3; i++) {
            var yy = Round(cy - 2 + (i - 1) * ry * 0.38 + ry * 0.2); var hw = Round(rx * (0.62 - Abs(i - 1) * 0.16)); var ox = Round(cx + 2 + (i - 1) * rx * 0.1 + (w - 2.5));
            x.fillRect(ox - hw, yy, hw * 2 - 3, 1);
            x.fillRect(ox + hw - 3, yy - 1, 3, 1);
          }
          bankCache[key] = c;
          return c;
        }
        // Тонкий лёд: a sheet of thin ice (glassy, a dark rim so it reads on the snow), and the hole it leaves (black water,
        // a jagged white edge, floes), each drawn once per size and look
        static readonly Dictionary<string, HtmlCanvas> sheetCache = new Dictionary<string, HtmlCanvas>();
        static HtmlCanvas sheetImage(double rx, double seed, bool hole)
        {
          double ry = Round(rx * CONFIG.thinice.flat); var w = Floor(seed * 6); var key = JsNum.ToString(rx) + "|" + JsNum.ToString(w) + (hole ? "h" : "i");
          if (sheetCache.TryGetValue(key, out var c)) return c;
          c = new HtmlCanvas(); c.width = rx * 2 + 8; c.height = ry * 2 + 8;
          var x = c.getContext("2d"); var cx = rx + 4; var cy = ry + 4;
          pxEllipse(x, cx, cy + 1, rx + 2, ry + 1, "#4a5c8c", w + 1);   // the dark rim
          if (!hole) {
            pxEllipse(x, cx, cy, rx + 1, ry, "#9fc8e6", w + 2);
            pxEllipse(x, cx - 1, cy - 1, rx - 1, ry - 1, "#c4e2f6", w + 3);
            x.fillStyle = "#eef9ff";   // glints across the glass
            for (int i = 0; i < 3; i++) { var gx = Round(cx - rx * 0.5 + i * rx * 0.38 + (w - 2.5)); var gy = Round(cy - ry * 0.35 + (i % 2) * ry * 0.4); x.fillRect(gx, gy, 4, 1); x.fillRect(gx + 3, gy - 1, 2, 1); }
            x.fillStyle = "#86b0d4";   // old hairline cracks
            for (int i = 0; i < 2; i++) { var gx = Round(cx + (i != 0 ? -1 : 1) * rx * 0.35); var gy = Round(cy + (i != 0 ? -1 : 1) * ry * 0.2); x.fillRect(gx, gy, 3, 1); x.fillRect(gx + (i != 0 ? -2 : 3), gy + 1, 2, 1); }
          } else {
            pxEllipse(x, cx, cy, rx + 1, ry, "#e6f4ff", w + 2);   // the broken edge
            pxEllipse(x, cx, cy + 1, rx - 2, ry - 2, "#21425f", w + 4);
            pxEllipse(x, cx + 1, cy + 2, rx * 0.6, ry * 0.5, "#183249", w + 5);
            x.fillStyle = "#e6f4ff";   // floes
            for (int i = 0; i < 4; i++) {
              var a = seed * 20 + i * 1.7; var fx = Round(cx + Cos(a) * rx * 0.55); var fy = Round(cy + 1 + Sin(a) * ry * 0.45);
              x.fillRect(fx - 2, fy, 4 + (i % 2), 2); x.fillRect(fx - 1, fy - 1, 2, 1);
            }
            x.fillStyle = "#5d86ad"; x.fillRect(Round(cx - rx * 0.3), Round(cy + ry * 0.25), Round(rx * 0.5), 1);   // a ripple
          }
          sheetCache[key] = c;
          return c;
        }
        // drifting banks of mist (Туманная топь), above the actors and under the night
        static HtmlCanvas mistPuff;
        static void drawMist(double t, double camX, double camY)
        {
          if (mistPuff == null) {
            mistPuff = new HtmlCanvas(); mistPuff.width = 128; mistPuff.height = 64;
            var x = mistPuff.getContext("2d"); var g = x.createRadialGradient(64, 32, 4, 64, 32, 62);
            g.addColorStop(0, "rgba(206,232,222,1)"); g.addColorStop(0.5, "rgba(198,226,216,0.4)"); g.addColorStop(1, "rgba(190,220,210,0)");
            x.setTransform(1, 0, 0, 0.5, 0, 16); x.fillStyle = g; x.fillRect(0, -32, 128, 192);
          }
          double P = 150; var dx = t * 7; double oy = Sin(t * 0.2) * 6;
          for (double cx = Floor((camX - dx) / P) - 1; cx <= Floor((camX - dx + W) / P) + 1; cx++)
            for (double cy = Floor(camY / P) - 1; cy <= Floor((camY + H) / P) + 1; cy++) {
              var r = hash(cx * 5 + 11, cy * 3 + 4);
              if (r > 0.45) continue;   // patchy, so the field stays readable
              var sc = 1.4 + r * 2.2; var w = 128 * sc; var hh = 64 * sc;
              var px = cx * P + hash(cx, cy + 21) * P + dx - camX; var py = cy * P + hash(cx + 13, cy) * P + oy - camY;
              l.globalAlpha = 0.05 + r * 0.14;
              l.drawImage(mistPuff, Round(px - w / 2), Round(py - hh / 2), Round(w), Round(hh));
            }
          l.globalAlpha = 1;
        }

        // Чёрный ворон: its shadow on the ground (fainter the higher it flies), the bird flapping over the hero or diving with
        // its wings swept back and a dark streak behind
        // Воздушный змей: the kite's shadow on the ground, the string from the hero's hand (a dark under-line so it reads on snow
        // and sand, sagging a little when the hero stands), the tail streaming away downwind (bows on a cord; the dragon's a
        // scaled body tapering off), then the kite fluttering
        // Зачарованные пузыри: a bubble in the air (fading in and out, weaving, a faint shadow under it), and a foe caught in
        // one, hanging up in a big bubble that shivers as it squeezes and flickers just before it bursts
        static void bubbleBall(double cx, double cy, double rr, double a, double seed)   // a soft fill, a pale rim with a play of colour round it, a fleck at the top left
        {
          l.globalAlpha = 0.16 * a; l.fillStyle = "#c8ecff";
          l.beginPath(); l.arc(cx, cy, rr, 0, PI * 2); l.fill();
          double n = Max(12, Round(rr * 6.3));
          for (int i = 0; i < n; i++)
          {
            double q = i / n, ang = q * PI * 2, hue = (q + seed * 0.07) % 1;
            l.globalAlpha = (0.45 + 0.35 * Sin(ang - 2.2)) * a;
            l.fillStyle = hue < 0.33 ? "#ffc0ea" : hue < 0.66 ? "#b8fff0" : "#e8f6ff";
            l.fillRect(Round(cx + Cos(ang) * rr), Round(cy + Sin(ang) * rr), 1, 1);
          }
          l.globalAlpha = 0.9 * a; l.fillStyle = "#ffffff";
          l.fillRect(Round(cx - rr * 0.45), Round(cy - rr * 0.5), rr > 4 ? 2 : 1, 1);
          if (rr > 5) l.fillRect(Round(cx - rr * 0.55), Round(cy - rr * 0.3), 1, 1);
          l.globalAlpha = 1;
        }
        // how high a caught foe hangs: it floats up in the first quarter second and bobs there
        static double bubLift(Foe a)
        {
          var B = a.bub; double k = Min(1, B.ht / 0.25);
          return Round(k * 9 + Sin(B.ht * 4 + B.seed) * 1.5 * k);
        }
        static void drawBubbles(Game s, Func<double, double> X, Func<double, double> Y)
        {
          foreach (var b in s.bubbles)
          {
            if (b.dead) continue;
            double a = Min(1, b.t / 0.12) * Min(1, (b.life - b.t) / 0.3), rr = Max(2, Round(b.r * PPU * 0.8 * (0.6 + 0.4 * Min(1, b.t / 0.12))));
            double cx = X(b.x) + Round(Sin(b.t * 5 + b.seed) * 2), cy = Y(b.y) - 7 + Round(Sin(b.t * 3.3 + b.seed) * 1.5);
            l.globalAlpha = 0.35 * a; shadow(X(b.x), Y(b.y) + 2, rr * 1.4); l.globalAlpha = 1;
            bubbleBall(cx, cy, rr, a, b.seed);
          }
          foreach (var e in s.enemies)
          {
            if (e.dead || e.bub == null) continue;
            var B = e.bub; var sz = SP[ENEMIES[e.type].sprite][0]; bool late = B.hold - B.ht < 0.3 && Floor(s.t * 20) % 2 == 0;
            double rr = Round(Max(sz.w, sz.h) / 2.0 + 2) - (B.tick - B.tk < 0.08 ? 1 : 0);
            bubbleBall(X(e.x), Y(e.y) - bubLift(e), rr, late ? 0.55 : 1, B.seed);
          }
        }
        // Аркан: a roped foe stands caught while the rope flies out, then goes up over the crowd tumbling (`LASSO_PEAK` at the top)
        const double GOAT_PEAK = 13, LASSO_PEAK = 30, SPIN_LIFT = 8;
        static readonly string[] ROPE = { "#3a2412", "#b8925a", "#dcbc84" };
        static double lassoLift(Foe a)
        {
          var L = a.lasso;
          if (L.ph == "knt") return L.k == 1 ? Round(Abs(Sin(L.t * 16 + a.phase)) * 3) : 0;   // «Кто кого перетянет»: running to the rope
          if (L.ph == "kch") return Round(L.h * PPU);   // Качели: a hop on to the plank
          if (L.ph == "pnk") return L.k == 2 ? 10 + (L.t < 0.15 ? Round((0.15 - L.t) * 60) : Round(Abs(Sin(L.t * 12 + a.phase)) * 2)) : Round(Abs(Sin(L.t * 11 + L.i)) * 5);   // «Займи пенёк»: on the stump, laughing; else hopping round
          if (L.ph == "krv") return L.k == 1 ? Round(Abs(Sin(L.t * 16 + a.phase)) * 3) : 0;   // Каравай: running to take hands
          if (L.ph == "vlt") return L.k == 1 && L.t < L.air ? Round(Abs(Sin(L.t * 16 + a.phase)) * 3) : 0;   // «Чехарда»: running into the row
          if (L.ph == "lac") return lacLift(L);   // Кружевница: jerked up on her thread, then in the leap
          if (L.ph == "krs") return 7 + Round(Abs(Sin(L.t * 11 + L.i * 2)) * 3);   // Карусель на льду: up on the boards, hopping with glee or fright
          if (L.ph == "skp") { double go = L.t / CONFIG.elite.traits["rope"].call; return Round(go < 1 ? Abs(Sin(go * PI * 3)) * 9 : Abs(Sin(L.t * 5)) * 2); }   // Элита со скакалкой: hopping to its place, then turning the rope
          if (L.ph == "dvo" || L.ph == "dvofly") return dvoLift(L);   // Двое из сумы
          if (L.ph == "gst") return 6 + Round(Sin(L.t * 16 + a.phase) * 1.5);   // Упала вилка: on the fork, kicking
          if (L.ph == "gstc") return Round(Abs(Sin(L.t * 15 + a.phase)) * 5);   // …hustled along by the guest's hand
          if (L.ph == "mlk") return Round(Sin(L.t * 9 + a.phase) * 1.5);   // Крынка молока: bobbing
          if (L.ph == "uhv") return 5 + Round(Sin(L.t * 17 + a.phase) * 1.5);   // Ухват: between its horns, kicking
          if (L.ph == "rshfly") { double z = Min(1, L.t / L.air); return Round(15 * (1 - z) + 26 * 4 * z * (1 - z)); }   // Решето: tossed out of it
          if (L.ph == "uhvfly") { double b = Min(1, L.t / L.air); return Round(5 * (1 - b) + (T(L.m) ? 14 : 18) * 4 * b * (1 - b)); }
          if (L.ph == "butt" || L.ph == "kol" || L.ph == "mitfly" || L.ph == "mlkfly") { double b = Min(1, L.t / L.air); return Round(GOAT_PEAK * 4 * b * (1 - b)); }   // tossed by Коза-дереза
          if (L.ph == "rod") { double rk = T(L.air) ? Min(1, L.t / L.air) : 0; return T(L.air) ? Round(50 * 4 * rk * (1 - rk)) : Round(Sin(L.t * 22) * 2) - 1; }   // Удочка: thrashing on the hook; over his head it goes
          if (L.ph == "div") return Round(Abs(Sin(L.t * 10 + L.i * 0.7)) * 3);   // Птичница: trotting after her goose
          if (L.ph == "scp") return 2;   // Пострел: off at him
          if (L.ph == "scr") { double b = Min(1, L.t / CONFIG.hero.scamp.hop); return Round(b < 1 ? 20 * 4 * b * (1 - b) : Abs(Sin(L.t * 7 + L.i * 0.9)) * 2); }   // …one hop into the row, then marking time
          if (L.ph == "pull") return Round(Sin(L.t * 50) * (L.t > L.pull * 0.6 ? 1 : 0));
          if (L.ph == "spin") return SPIN_LIFT + Round(Sin(L.t * 30));   // Табунщик swings it round at head height
          double k = Min(1, L.t / L.air);
          return Round(LASSO_PEAK * 4 * k * (1 - k));
        }
        // a hemp rope along a sagging curve, a dark line under a pale one; `loop`: an open noose at its end
        static void ropeCurve(double x0, double y0, double cx, double cy, double x1, double y1, double[] loop)
        {
          double n = Max(2, Math.Ceiling(Hypot(x1 - x0, y1 - y0) * 1.2));
          for (int pass = 0; pass < 2; pass++)
          {
            l.fillStyle = pass != 0 ? ROPE[1] : ROPE[0];
            for (int i = 0; i <= n; i++)
            {
              double k = i / n, q = 1 - k, x = q * q * x0 + 2 * q * k * cx + k * k * x1, y = q * q * y0 + 2 * q * k * cy + k * k * y1;
              l.fillRect(Round(x), Round(y) + (pass != 0 ? 0 : 1), 1, 1);
            }
          }
          if (loop != null)
          {
            double rx = loop[0], ry = loop[1];
            for (int pass = 0; pass < 2; pass++)
            {
              for (int i = 0; i < 24; i++)
              {
                double a = i / 24.0 * PI * 2, x = Round(x1 + Cos(a) * rx), y = Round(y1 + ry + Sin(a) * ry);
                l.fillStyle = pass != 0 ? (Sin(a) < 0 ? ROPE[2] : ROPE[1]) : ROPE[0];
                l.fillRect(x, y + (pass != 0 ? 0 : 1), 1, 1);
              }
            }
          }
        }
        // the rope from his hand: flying out to the foe with the noose open, then taut as he swings it up, let go a third of
        // the way through the throw
        static void drawLassos(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; double hx = X(h.x) + Or(h.facing, 1) * 5, hy = Y(h.y) + 1 - heroUp(s);
          foreach (var e in s.enemies)
          {
            var L = e.lasso;
            if (L == null || e.dead || L.ph == "kch" || L.ph == "pnk" || L.ph == "krv" || L.ph == "rod" || L.ph == "div" || L.ph == "scp" || L.ph == "scr" || L.ph == "zhm" || L.ph == "uzd" || L.ph == "gst" || L.ph == "gstc" || L.ph == "dvo" || L.ph == "dvofly" || L.ph == "butt" || L.ph == "kol" || L.ph == "mol" || L.ph == "skp" || L.ph == "krs" || L.ph == "lac" || L.ph == "mit" || L.ph == "mitfly" || L.ph == "thb" || L.ph == "vlt" || L.ph == "knt" || L.ph == "mlk" || L.ph == "mlkfly" || L.ph == "uhv" || L.ph == "uhvfly" || L.ph == "uhvin" || L.ph == "skl" || L.ph == "rsh" || L.ph == "rshfly") continue;
            var es = SP[ENEMIES[e.type].sprite][0]; double ex = X(e.x), ey = Y(e.y) - lassoLift(e) - Round(es.h * 0.2);
            if (L.ph == "pull")
            {
              double k = Min(1, L.t / L.pull), tx = hx + (ex - hx) * k, ty = hy + (ey - 3 - hy) * k;
              ropeCurve(hx, hy, (hx + tx) / 2, (hy + ty) / 2 + 5 * (1 - k), tx, ty, new double[] { 4, 2 });
            }
            else if (L.ph == "spin")   // Табунщик: round him on a taut rope from his raised hand, a ring of dust behind it
            {
              double k = Min(1, L.t / L.spin), rr = Hypot(e.x - h.x, e.y - h.y);
              l.fillStyle = "#f4ead2";
              for (int j = 1; j <= 8; j++)
              {
                double q = k - j * 0.035;
                if (q <= 0) break;
                double a = L.a + L.dir * q * PI * 2, px = Round(X(h.x + Cos(a) * rr)), py = Round(Y(h.y + Sin(a) * rr) - SPIN_LIFT);
                l.globalAlpha = 0.75 - j * 0.08; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
              }
              l.globalAlpha = 1;
              ropeCurve(hx, hy - 4, (hx + ex) / 2, (hy - 4 + ey) / 2 - 2, ex, ey - 2, null);
              spr(ENEMIES[e.type].sprite, 0, ex, Y(e.y) - lassoLift(e), Floor(L.t * 12) % 2 == 0, e.flash > 0);
            }
            else   // over the crowd: a streak of dust along its arc behind it, and the foe itself drawn on top, tumbling
            {
              double k = Min(1, L.t / L.air);
              l.fillStyle = "#efe4c8";
              for (int j = 1; j <= 3; j++)
              {
                double q = k - j * 0.08;
                if (q <= 0) break;
                double px = Round(X(L.x0 + (L.x1 - L.x0) * q)), py = Round(Y(L.y0 + (L.y1 - L.y0) * q) - LASSO_PEAK * 4 * q * (1 - q));
                l.globalAlpha = 0.55 - j * 0.14; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
              }
              l.globalAlpha = 1;
              spr(ENEMIES[e.type].sprite, 0, ex, Y(e.y) - lassoLift(e), Floor(L.t * 12) % 2 == 0, e.flash > 0);
              if (k > 0.35) continue;
              l.globalAlpha = k < 0.2 ? 1 : 1 - (k - 0.2) / 0.15;
              ropeCurve(hx, hy, (hx + ex) / 2, (hy + ey) / 2 - 3, ex, ey - 2, new double[] { 3, 1.5 });
              l.globalAlpha = 1;
            }
          }
        }
        // Застывший миг: while the foes' time stands all but still, a cold veil thickens toward the screen's edges, and over the
        // hero's head a ring of 16 beads shows how much of it is left
        static void drawStasis(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.hero.stasis; double k = Max(0, Min(1, Min((s.t - s.stasisAt) / C.fade, s.stasisT / C.fade)));
          if (k <= 0) return;
          l.fillStyle = "#b8d6f8";
          l.globalAlpha = 0.08 * k; l.fillRect(0, 0, W, H);
          for (int i = 0; i < 5; i++)
          {
            double t = Round((5 - i) * Min(W, H) * 0.035);
            l.globalAlpha = 0.06 * k;
            l.fillRect(0, 0, W, t); l.fillRect(0, H - t, W, t); l.fillRect(0, t, t, H - 2 * t); l.fillRect(W - t, t, t, H - 2 * t);
          }
          var h = s.hero; double cx = X(h.x), cy = Y(h.y) - 34 - heroUp(s), n = 16, lit = Math.Ceiling(n * s.stasisT / Or(s.stasisDur, 1));
          for (int i = 0; i < n; i++)
          {
            double a = -PI / 2 + i / n * PI * 2;
            l.globalAlpha = k; l.fillStyle = i < lit ? "#e6f4ff" : "#4a6a90";
            l.fillRect(Round(cx + Cos(a) * 7), Round(cy + Sin(a) * 7), 1, 1);
          }
          l.fillStyle = "#e6f4ff"; l.fillRect(Round(cx), Round(cy) - 4, 1, 4);   // a clock hand standing at noon
          l.globalAlpha = 1;
        }
        // Ловчий аркан: a foe lying bound where it fell: turns of rope round its middle, the knot on top
        static void boundCoils(double cx, double cy, double w, double hh)
        {
          double x0 = Round(cx - w * 0.42), x1 = Round(cx + w * 0.42);
          for (int i = 0; i < 3; i++)
          {
            double y = Round(cy - hh * 0.15 + i * 3);
            l.fillStyle = ROPE[0]; l.fillRect(x0, y + 1, x1 - x0 + 1, 1);
            l.fillStyle = ROPE[1]; l.fillRect(x0, y, x1 - x0 + 1, 1);
            l.fillStyle = ROPE[2]; l.fillRect(x0 + 1 + i, y, 2, 1);
          }
          l.fillStyle = ROPE[0]; l.fillRect(Round(cx) - 1, Round(cy - hh * 0.15) - 2, 3, 2);
          l.fillStyle = ROPE[2]; l.fillRect(Round(cx), Round(cy - hh * 0.15) - 2, 1, 1);
        }
        static void drawKites(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; var reel = HEROES[s.heroId]?.sprite == "flyer"; var hx = X(h.x) + (h.facing < 0 ? -1 : 1) * (reel ? 8 : 4); var hy = Y(h.y) - (reel ? 4 : 1) - heroUp(s);   // Летунья holds it from her reel
          for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w];
            if (!T(w.kites) || WEAPONS[w.id].kind != "kite") continue;
            var dragon = T(WEAPONS[w.id].evolved); double lift = 6;
            for (int i = 0; i < w.kites.Count; i++) { var k = w.kites[i];
              var kx = X(k.x); var gy = Y(k.y); var ky = gy - lift;
              var ux = kx - hx; var uy = ky - hy; var ud = Or(Hypot(ux, uy), 1); ux /= ud; uy /= ud;
              l.globalAlpha = 0.6; shadow(kx, gy + 6, 8); l.globalAlpha = 1;
              var sag = h.moving ? 1 : 3; double n = Max(2, Round(ud));
              for (int pass = 0; pass < 2; pass++) {   // the string, pixel by pixel
                l.fillStyle = T(pass) ? (dragon ? "#ffd27a" : "#f4ecd8") : "rgba(20,12,24,0.5)";
                l.globalAlpha = T(pass) ? 0.9 : 1;
                for (int j = 1; j < n; j++) {
                  var q = j / n; var x = hx + (kx - hx) * q; var y = hy + (ky - hy) * q + Sin(q * PI) * sag;
                  l.fillRect(Round(x), Round(y) + (T(pass) ? 0 : 1), 1, 1);
                }
              }
              l.globalAlpha = 1;
              var px = -uy; var py = ux; var seg = dragon ? 11 : 9;   // the tail, from the kite's foot on downwind
              for (int j = 0; j < seg; j++) {
                var d = 6 + j * (dragon ? 2.6 : 2.4); double wig = Sin(s.t * 9 - j * 0.9 + i * 2) * (0.5 + j * 0.25);
                double x = Round(kx + ux * d + px * wig); double y = Round(ky + 3 + uy * d + py * wig);
                if (dragon) {
                  var r = j < 3 ? 2 : j < 7 ? 1.5 : 1;
                  l.fillStyle = "#5a0e14"; l.fillRect(x - Ceil(r), y - Ceil(r) + 1, Ceil(r) * 2, Ceil(r) * 2);
                  l.fillStyle = T(j % 2) ? "#e0423e" : "#a8202a"; l.fillRect(x - Floor(r), y - Floor(r), Max(1, Floor(r) * 2), Max(1, Floor(r) * 2));
                  if (j % 2 == 0) { l.fillStyle = "#ffe48a"; l.fillRect(x, y - 1, 1, 1); }
                } else {
                  l.fillStyle = "#2a1a10"; l.fillRect(x, y, 1, 1);
                  if (j % 2 == 1) {   // a bow: two little wings of cloth either side of the knot
                    l.fillStyle = j % 4 == 1 ? "#ff5a4a" : "#5a8eff";
                    foreach (var g in new double[] { -1, 1 }) l.fillRect(Round(x + px * g * 1.6) - (px * g < 0 ? 1 : 0), Round(y + py * g * 1.6) - (py * g < 0 ? 1 : 0), 2, 2);
                    l.fillStyle = "#1a0e08"; l.fillRect(x, y, 1, 1);
                  }
                }
              }
              spr(dragon ? "dragonKite" : "kite", Floor(s.t * 7 + i * 1.3) % 3, kx, ky);
            }
          }
        }
        static void drawRavens(Game s, Func<double, double> X, Func<double, double> Y)
        {
          for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w];
            if (!T(w.ravens) || WEAPONS[w.id].kind != "raven") continue;
            var name = w.id == "seers" ? "seer" : "raven";
            for (int i = 0; i < w.ravens.Count; i++) { var r = w.ravens[i];
              var sx = X(r.x); var gy = Y(r.y); double sy = Round(gy - r.z * PPU * 0.6);
              if (sx < -20 || sy < -30 || sx > W + 20 || gy > H + 20) continue;
              l.globalAlpha = Max(0.35, 1 - r.z / 30); shadow(sx, gy + 5, 8); l.globalAlpha = 1;
              var dive = r.mode == "dive";
              if (dive && !double.IsNaN(r.ux)) for (int k = 1; k <= 3; k++) {   // the streak of the dive
                l.globalAlpha = 0.4 - k * 0.1; l.fillStyle = "#1a1626";
                l.fillRect(Round(sx - r.ux * k * 4) - 1, Round(sy - r.uy * k * 4), 3, 1);
              }
              l.globalAlpha = 1;
              spr(name, dive ? 3 : Floor(s.t * 11 + i * 1.3) % 3, sx, sy, r.face < 0);
            }
          }
        }
        // Болотный морок: a pale murk over the field with a clear ring round the hero as wide as the foes' sight there (it
        // closes in as the murk thickens), and slow banks of it rolling through; under the night
        static void drawMurk(Game s, Func<double, double> X, Func<double, double> Y, double camX, double camY)
        {
          var M = s.murk; var k = M.k;
          if (k <= 0.01) return;
          var hx = X(s.hero.x); var hy = Y(s.hero.y) - 4; double R = Min(M.sight * PPU, (W + H) * 2); var A = 0.66 * k;
          var g = l.createRadialGradient(hx, hy, R * 0.62, hx, hy, R * 1.18);
          g.addColorStop(0, "rgba(214,228,220,0)"); g.addColorStop(0.45, ("rgba(208,224,216," + ((A * 0.45).toFixed(3)) + ")")); g.addColorStop(1, ("rgba(200,218,210," + (A.toFixed(3)) + ")"));
          l.fillStyle = g; l.fillRect(0, 0, W, H);
          if (mistPuff == null) return;   // (drawMist makes it: the murk lies only over maps with mist)
          double P = 110; var dx = s.t * 16; double oy = Sin(s.t * 0.3) * 8;
          for (double cx = Floor((camX - dx) / P) - 1; cx <= Floor((camX - dx + W) / P) + 1; cx++)
            for (double cy = Floor(camY / P) - 1; cy <= Floor((camY + H) / P) + 1; cy++) {
              var r = hash(cx * 7 + 3, cy * 5 + 17);
              if (r > 0.7) continue;
              var sc = 1.2 + r * 1.8; var w = 128 * sc; var hh = 64 * sc;
              var px = cx * P + hash(cx + 4, cy + 9) * P + dx - camX; var py = cy * P + hash(cx + 2, cy + 31) * P + oy - camY;
              double far = Max(0, Min(1, (Hypot(px - hx, py - hy) - R * 0.5) / (R * 0.6)));   // the banks keep off the clear ring
              if (far <= 0) continue;
              l.globalAlpha = (0.12 + r * 0.22) * k * far;
              l.drawImage(mistPuff, Round(px - w / 2), Round(py - hh / 2), Round(w), Round(hh));
            }
          l.globalAlpha = 1;
        }
        // Болотный морок: a «?» rises over a foe that has just lost the hero, a red «!» jumps over one that finds him again
        // (bold glyphs with a dark rim, made once, so they read on the pale murk and in the night)
        static readonly JsMap<string[]> MURK_GLYPH = new JsMap<string[]> { ["q"] = new[] { ".####.", "##..##", "...##.", "..##..", "......", "..##.." }, ["x"] = new[] { "##", "##", "##", "##", "..", "##" } };
        static readonly Dictionary<string, HtmlCanvas> murkGlyphs = new Dictionary<string, HtmlCanvas>();
        static HtmlCanvas murkGlyph(string k, string color)
        {
          if (murkGlyphs.TryGetValue(k, out var made)) return made;
          var rows = MURK_GLYPH[k]; var w = rows[0].Length + 2; var h = rows.Length + 2; var c = new HtmlCanvas(); c.width = w; c.height = h;
          var x = c.getContext("2d");
          x.fillStyle = "#16201c";
          for (int j = 0; j < rows.Length; j++) for (int i = 0; i < rows[j].Length; i++) if (rows[j][i] == '#') x.fillRect(i, j, 3, 3);
          x.fillStyle = color;
          for (int j = 0; j < rows.Length; j++) for (int i = 0; i < rows[j].Length; i++) if (rows[j][i] == '#') x.fillRect(i + 1, j + 1, 1, 1);
          return (murkGlyphs[k] = c);
        }
        static void drawMurkMarks(Game s, Func<double, double> X, Func<double, double> Y)
        {
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead) continue;
            var lost = T(e.lost) && s.t - e.lostAt < 1.6; var found = !T(e.lost) && !double.IsNaN(e.foundAt) && s.t - e.foundAt < 0.8;
            if (!lost && !found) continue;
            var sx = X(e.x); var sy = Y(e.y);
            if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 40) continue;
            var d = ENEMIES[e.type]; var sp = SP[Or(e.spr, d.sprite)]; var hh = T(sp) ? sp[0].h : 12; var top0 = sy - (double)hh / 2 - 11 - (T(e.vet) ? e.vet * 3 + 2 : 0);
            if (lost) {
              var q = (s.t - e.lostAt) / 1.6; var g = murkGlyph("q", "#f2faf4");
              l.globalAlpha = q < 0.15 ? q / 0.15 : Min(1, (1 - q) * 2.5);
              l.drawImage(g, Round(sx - g.width / 2), Round(top0 - q * 5));
            } else {
              var q = (s.t - e.foundAt) / 0.8; var g = murkGlyph("x", "#ff5a3a");
              l.globalAlpha = Min(1, (1 - q) * 3);
              l.drawImage(g, Round(sx - g.width / 2), Round(top0 - Sin(Min(1, q * 3) * PI) * 4));
            }
            l.globalAlpha = 1;
          }
        }

        // Погода и живность (look.ambient / look.glowLife): small life over the field. `drawAmbient` runs over the actors
        // and under the night, so the dark covers it like everything else; `drawGlowLife` runs after the night and glows.
        static double wrap(double a, double m) => ((a % m) + m) % m;
        static double windAcc = 0;   // how far the blizzard has carried the falling snow, in pixels
        // rising embers of the ash wastes, shared by the day pass and the glowing night pass
        static (double x, double y, double a) emberAt(double i, double t, double camX, double camY)
        {
          var sp = 10 + (i % 4) * 4; var x = wrap(hash(i, 41) * 1531 + Sin(t * 1.3 + i) * 5 - camX, W + 10) - 5;
          return (x, wrap(hash(i, 43) * 1297 - t * sp - camY, H + 20) - 10, 0.4 + 0.6 * Max(0, Sin(t * 5 + i * 1.7)));
        }
        static void drawAmbient(string kind, double t, double camX, double camY)
        {
          if (kind == "snow") {   // two layers of flakes, the near one bigger and faster, both swaying
            for (int i = 0; i < 72; i++) {
              var near = i % 3 == 0; var par = near ? 1.2 : 0.75;
              var x = wrap(hash(i, 3) * 977 + t * (near ? 9 : 5) + windAcc * (near ? 1.3 : 0.8) + Sin(t * 0.9 + i) * 3 - camX * par, W + 8) - 4;
              var y = wrap(hash(i, 7) * 911 + t * (near ? 26 : 14) - camY * par, H + 8) - 4;
              l.fillStyle = near ? "rgba(255,255,255,0.85)" : "rgba(228,238,255,0.55)";
              l.fillRect(Round(x), Round(y), near ? 2 : 1, near ? 2 : 1);
            }
          } else if (kind == "leaves") {   // a few leaves tumbling down across the forest
            for (int i = 0; i < 16; i++) {
              double x = Round(wrap(hash(i, 11) * 1409 + t * 11 + Sin(t * 1.6 + i * 2) * 7 - camX, W + 40) - 20);
              double y = Round(wrap(hash(i, 13) * 1213 + t * 16 - camY, H + 40) - 20);
              double ph = Sin(t * 3.2 + i * 3);   // the leaf turns as it falls: broad, edge-on, broad the other way
              l.fillStyle = "rgba(14,30,16,0.28)"; l.fillRect(x, y + 12, 4, 1);   // its shadow on the grass below
              spr(T(i % 3) ? "leafG" : "leafO", ph > 0.35 ? 0 : ph > -0.35 ? 1 : 2, x, y, Sin(t * 0.7 + i) > 0);
            }
          } else if (kind == "embers") {   // sparks rising off the ash, and grey flakes settling
            for (int i = 0; i < 36; i++) {
              var (x, y, a) = emberAt(i, t, camX, camY);
              l.fillStyle = T(i % 3) ? ("rgba(255,150,50," + ((0.85 * a).toFixed(3)) + ")") : ("rgba(255,232,150," + (a.toFixed(3)) + ")");
              l.fillRect(Round(x), Round(y), 1 + (i % 5 == 0 ? 1 : 0), 1 + (i % 5 == 0 ? 1 : 0));
            }
            for (int i = 0; i < 16; i++) {
              var x = wrap(hash(i, 17) * 997 + t * 4 + Sin(t * 0.7 + i) * 4 - camX * 0.9, W + 8) - 4;
              var y = wrap(hash(i, 19) * 887 + t * 9 - camY * 0.9, H + 8) - 4;
              l.fillStyle = "rgba(160,145,140,0.6)"; l.fillRect(Round(x), Round(y), 1 + (i % 2), 1);
            }
          } else if (kind == "dust") {   // rock dust sifting down from the roof of the mines, drifting slowly
            for (int i = 0; i < 30; i++) {
              var x = wrap(hash(i, 47) * 1153 + Sin(t * 0.5 + i) * 6 + t * 2 - camX, W + 10) - 5;
              var y = wrap(hash(i, 53) * 1061 + t * (4 + (i % 3) * 2) - camY, H + 10) - 5;
              l.fillStyle = T(i % 5) ? "rgba(190,180,210,0.45)" : "rgba(225,215,245,0.7)";
              l.fillRect(Round(x), Round(y), 1, 1 + (i % 5 == 0 ? 1 : 0));
            }
          } else if (kind == "sand") {   // grains of sand skimming low along the ground on the wind, now and then a long streak
            for (int i = 0; i < 40; i++) {
              var sp = 30 + (i % 4) * 12; var x = wrap(hash(i, 61) * 1297 + t * sp - camX, W + 30) - 15;
              var y = wrap(hash(i, 67) * 1129 + Sin(t * 2 + i) * 2 - camY, H + 10) - 5;
              l.fillStyle = T(i % 3) ? "rgba(240,214,160,0.55)" : "rgba(255,240,200,0.8)";
              l.fillRect(Round(x), Round(y), i % 7 == 0 ? 6 : 1 + (i % 2), 1);
            }
          } else if (kind == "chaff") {   // the field: chaff and husks blown along on the wind in gusts, now and then a loose ear tumbling past
            var gust = 1 + 0.6 * Max(0, Sin(t * 0.45));
            for (int i = 0; i < 34; i++) {
              var x = wrap(hash(i, 81) * 1373 + t * (18 + (i % 4) * 7) * gust + Sin(t * 1.7 + i) * 4 - camX, W + 20) - 10;
              var y = wrap(hash(i, 83) * 1187 + Sin(t * 2.3 + i * 1.3) * 4 + t * 3 - camY, H + 10) - 5;
              l.fillStyle = T(i % 3) ? "rgba(232,200,120,0.6)" : "rgba(255,236,170,0.85)";
              l.fillRect(Round(x), Round(y), i % 4 == 0 ? 2 : 1, 1);
            }
            for (int i = 0; i < 4; i++) {   // the ear turns end over end as it goes
              double x = Round(wrap(hash(i, 87) * 1511 + t * 24 * gust - camX, W + 40) - 20); double y = Round(wrap(hash(i, 89) * 1301 + Sin(t * 2 + i) * 6 + t * 2 - camY, H + 40) - 20);
              l.fillStyle = "rgba(214,176,84,0.9)";
              if (T(Floor(t * 6 + i * 2) % 2)) l.fillRect(x - 2, y, 5, 1); else l.fillRect(x, y - 2, 1, 5);
              l.fillStyle = "rgba(150,110,46,0.9)"; l.fillRect(x, y, 1, 1);
            }
          } else if (kind == "thistle") {   // the fallen outpost: thistle down drifting over the ruins, now and then a crow's feather spinning down
            for (int i = 0; i < 28; i++) {
              double x = Round(wrap(hash(i, 71) * 1291 + t * (7 + (i % 3) * 3) + Sin(t * 0.7 + i * 1.9) * 10 - camX, W + 12) - 6);
              double y = Round(wrap(hash(i, 73) * 1171 + Sin(t * 1.1 + i) * 5 + t * 1.5 - camY, H + 12) - 6);
              var big = i % 3 == 0;
              l.fillStyle = "rgba(30,28,24,0.22)"; l.fillRect(x - 1, y + 9, 3, 1);   // a faint shadow on the ground below
              l.fillStyle = "rgba(96,82,64,0.85)"; l.fillRect(x, y + 2, 1, big ? 2 : 1);   // the seed hanging under its tuft
              l.fillStyle = "rgba(250,246,232,0.7)";
              l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);
              if (big) {   // a full head of down: a soft round tuft
                l.fillStyle = "rgba(250,246,232,0.38)";
                l.fillRect(x - 2, y - 1, 5, 1); l.fillRect(x - 2, y + 1, 5, 1); l.fillRect(x - 1, y - 2, 3, 1); l.fillRect(x - 3, y, 1, 1); l.fillRect(x + 3, y, 1, 1);
              }
              l.fillStyle = "rgba(255,255,250,0.95)"; l.fillRect(x, y, 1, 1);
            }
            for (int i = 0; i < 5; i++) {   // a feather sways from side to side as it falls, tipping one way then the other
              double sw = Sin(t * 1.4 + i * 2.3); double x = Round(wrap(hash(i, 79) * 1433 + t * 3 + sw * 14 - camX, W + 40) - 20);
              double y = Round(wrap(hash(i, 83) * 1259 + t * (9 + i % 2 * 3) - Abs(sw) * 3 - camY, H + 40) - 20);
              var a = 0.35 + sw * 0.9; double dx = Cos(a); double dy = Sin(a);
              l.fillStyle = "rgba(20,18,26,0.25)"; l.fillRect(x - 2, y + 14, 5, 1);   // its shadow on the flagstones below
              for (int j = -4; j <= 4; j++) {
                l.fillStyle = j == 4 ? "#8a8498" : j > 1 ? "#3e3a4a" : "#1e1b26";   // dark vane, a paler quill end
                l.fillRect(Round(x + dx * j), Round(y + dy * j), 1, 1);
                if (j > -4 && j < 3) { l.fillStyle = j < 0 ? "#2a2634" : "#34303f"; l.fillRect(Round(x + dx * j - dy), Round(y + dy * j + dx), 1, 1); }
                if (j == -1) { l.fillStyle = "#5a5468"; l.fillRect(Round(x + dx * j + dy), Round(y + dy * j - dx), 1, 1); }   // a sheen on the vane
              }
            }
          } else if (kind == "spores") {   // pale spores drifting low over the marsh
            for (int i = 0; i < 34; i++) {
              var x = wrap(hash(i, 23) * 1187 + t * 6 + Sin(t * 0.6 + i) * 9 - camX, W + 10) - 5;
              var y = wrap(hash(i, 29) * 1033 + Sin(t * 0.8 + i * 1.3) * 6 - t * 2 - camY, H + 10) - 5;
              l.fillStyle = T(i % 4) ? "rgba(232,240,190,0.55)" : "rgba(250,255,220,0.8)";
              l.fillRect(Round(x), Round(y), 1 + (i % 4 == 0 ? 1 : 0), 1 + (i % 4 == 0 ? 1 : 0));
            }
          }
        }
        // fireflies in the forest, will-o'-the-wisps over the marsh, embers in the ash: they glow as dusk deepens (k)
        static void moth(double x, double y, double t, double i, double a)
        {   // a pale moth: wings open and shut quickly, a soft glow where the light catches it
          glow(x, y, 6, "rgba(255,236,190,A)", 0.35 * a);
          double rx = Round(x); double ry = Round(y); var open = Floor(t * 20 + i * 3) % 2 == 0;
          l.fillStyle = ("rgba(255,246,220," + (a.toFixed(3)) + ")");
          if (open) { l.fillRect(rx - 2, ry, 2, 1); l.fillRect(rx + 1, ry, 2, 1); l.fillRect(rx - 1, ry - 1, 1, 1); l.fillRect(rx + 1, ry - 1, 1, 1); }
          else { l.fillRect(rx - 1, ry - 1, 1, 2); l.fillRect(rx + 1, ry - 1, 1, 2); }
          l.fillStyle = ("rgba(150,130,110," + (a.toFixed(3)) + ")"); l.fillRect(rx, ry - 1, 1, 2);   // the body
        }
        static void drawGlowLife(string kind, double t, double camX, double camY, double k, List<Foe> props)
        {
          l.globalCompositeOperation = "lighter";
          if (kind == "moths") {   // the fallen outpost at night: moths swarm round every burning brazier, a few flit between the columns
            for (var (l_p, i_p) = ((props ?? new List<Foe>()), 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
              if (p.dead) continue;
              var fx = p.x * PPU - camX; var fy = p.y * PPU - camY - 13;
              if (fx < -30 || fy < -30 || fx > W + 30 || fy > H + 30) continue;
              for (int i = 0; i < 4; i++) {   // erratic loops round the flame, now close, now wide
                var ph = Or(p.seed, 0) * 20 + i * 1.7; var a = t * (2.1 + i * 0.37) + Sin(t * 4.3 + ph) * 0.9 + ph;
                var r = 9 + 5 * Sin(t * 2.9 + ph * 2) + (i % 2) * 3;
                moth(fx + Cos(a) * r, fy + Sin(a) * r * 0.7 + Sin(t * 7 + ph) * 1.5, t, i + ph, k);
              }
            }
            double P = 130;
            for (double cx = Floor(camX / P) - 1; cx <= Floor((camX + W) / P) + 1; cx++)
              for (double cy = Floor(camY / P) - 1; cy <= Floor((camY + H) / P) + 1; cy++) {
                var r = hash(cx * 11 + 7, cy * 13 + 3);
                if (r > 0.45) continue;
                var ph = r * 60; var x = cx * P + hash(cx, cy + 59) * P + Sin(t * 0.9 + ph) * 16 + Sin(t * 2.7 + ph * 2) * 4 - camX;
                var y = cy * P + hash(cx + 61, cy) * P + Sin(t * 1.8 + ph) * 7 + Cos(t * 3.3 + ph) * 3 - camY;
                if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
                moth(x, y, t, ph, 0.7 * k);
              }
          } else if (kind == "embers") {
            for (int i = 0; i < 36; i++) { var (x, y, a) = emberAt(i, t, camX, camY); glow(x, y, 5, "rgba(255,140,40,A)", 0.7 * a * k); }
          } else if (kind == "scarabs") {   // glow-beetles crawling over the cooling sand in straight slow lines, turning now and then
            double P = 110;
            for (double cx = Floor(camX / P) - 1; cx <= Floor((camX + W) / P) + 1; cx++)
              for (double cy = Floor(camY / P) - 1; cy <= Floor((camY + H) / P) + 1; cy++) {
                var r = hash(cx * 3 + 5, cy * 7 + 2);
                if (r > 0.55) continue;
                double leg = Floor(t / 6 + r * 9); var q = (t / 6 + r * 9) % 1; var a0 = hash(cx + leg, cy) * 6.28; var a1 = hash(cx + leg + 1, cy) * 6.28;
                var bx = cx * P + hash(cx, cy + 41) * P; var by = cy * P + hash(cx + 43, cy) * P;   // they wander round a home spot
                var x = bx + Cos(a0) * 14 * (1 - q) + Cos(a1) * 14 * q - camX; var y = by + Sin(a0) * 8 * (1 - q) + Sin(a1) * 8 * q - camY;
                if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
                var a = (0.55 + 0.45 * Sin(t * 1.3 + r * 30)) * k;
                glow(x, y, 7, "rgba(90,255,210,A)", 0.5 * a);
                l.fillStyle = ("rgba(200,255,240," + (a.toFixed(3)) + ")"); l.fillRect(Round(x), Round(y), 2, 1);
              }
          } else if (kind == "ryegleam") {   // the field at night: ears of rye catch the moon, and the wind runs a slow wave of shimmer through them
            double P = 46;
            for (double cx = Floor(camX / P) - 1; cx <= Floor((camX + W) / P) + 1; cx++)
              for (double cy = Floor(camY / P) - 1; cy <= Floor((camY + H) / P) + 1; cy++) {
                var r = hash(cx * 9 + 4, cy * 11 + 6);
                if (r > 0.7) continue;
                var x = cx * P + hash(cx, cy + 71) * P - camX; var y = cy * P + hash(cx + 73, cy) * P - camY;
                if (x < -8 || y < -8 || x > W + 8 || y > H + 8) continue;
                double b = Max(0, Sin(t * 1.2 - (cx + cy * 0.4) * P * 0.02 + r * 2)); var a = b * b * k;
                if (a < 0.03) continue;
                glow(x, y, 6, "rgba(255,230,150,A)", 0.45 * a);
                l.fillStyle = ("rgba(255,246,210," + ((0.9 * a).toFixed(3)) + ")"); l.fillRect(Round(x), Round(y) - 1, 1, 2);
              }
          } else if (kind == "glints") {   // the crystals in the walls catch the dark: violet glints that flare and fade
            double P = 70;
            for (double cx = Floor(camX / P) - 1; cx <= Floor((camX + W) / P) + 1; cx++)
              for (double cy = Floor(camY / P) - 1; cy <= Floor((camY + H) / P) + 1; cy++) {
                var r = hash(cx * 5 + 1, cy * 3 + 7);
                if (r > 0.6) continue;
                var x = cx * P + hash(cx, cy + 13) * P - camX; var y = cy * P + hash(cx + 29, cy) * P - camY;
                if (x < -8 || y < -8 || x > W + 8 || y > H + 8) continue;
                double b = Max(0, Sin(t * (0.9 + r) + r * 50)); var a = b * b * b * k;
                if (a < 0.02) continue;
                glow(x, y, 10, "rgba(170,120,255,A)", 0.9 * a);
                double rx = Round(x); double ry = Round(y); var arm = a > 0.5 ? 2 : 1;   // a bright glint throws a longer star
                l.fillStyle = ("rgba(240,230,255," + (a.toFixed(3)) + ")"); l.fillRect(rx, ry - arm, 1, arm * 2 + 1); l.fillRect(rx - arm, ry, arm * 2 + 1, 1);
              }
          } else {
            var wisp = kind == "marshlights"; double P = wisp ? 170 : 95;
            for (double cx = Floor(camX / P) - 1; cx <= Floor((camX + W) / P) + 1; cx++)
              for (double cy = Floor(camY / P) - 1; cy <= Floor((camY + H) / P) + 1; cy++) {
                var r = hash(cx * 7 + 3, cy * 5 + 9);
                if (r > (wisp ? 0.5 : 0.85)) continue;
                var ph = r * 40; var sx = wisp ? 0.35 : 0.9;
                var x = cx * P + hash(cx, cy + 31) * P + Sin(t * sx + ph) * (wisp ? 18 : 12) - camX;
                var y = cy * P + hash(cx + 17, cy) * P + Cos(t * sx * 1.3 + ph) * (wisp ? 6 : 9) - camY;
                if (x < -12 || y < -12 || x > W + 12 || y > H + 12) continue;
                var b = 0.5 + 0.5 * Sin(t * (wisp ? 0.8 : 1.9) + ph * 3); var a = (0.2 + 0.8 * b * b) * k;   // a slow pulse
                if (wisp) { glow(x, y, 14, "rgba(140,255,190,A)", 0.5 * a); glow(x, y, 4, "rgba(220,255,230,A)", a); }
                else { glow(x, y, 9, "rgba(200,255,110,A)", 0.55 * a); l.fillStyle = ("rgba(250,255,200," + (a.toFixed(3)) + ")"); l.fillRect(Round(x), Round(y), 2, 1); }
              }
          }
          l.globalCompositeOperation = "source-over";
        }

        // Корнехват's sprung roots: thick gnarled roots arch from the ring up over its middle and sink back (up 0..1);
        // `near` draws the ones on the near side of the ring, the rest are drawn before the actors
        static void rootArches(Hazard z, double cx, double cy, double R, double up, bool near)
        {
          var hgt = 24 * Sin(PI * Min(1, up * 1.6));
          for (int i = 0; i < 8; i++) {
            var a = (double)i / 8 * 6.283 + z.seed * 3;
            if ((Sin(a) >= 0) != near) continue;
            var bx = cx + Cos(a) * R; var by = cy + Sin(a) * R * 0.6;
            foreach (var (ink, grow) in new (string, double)[] { ("#1a1008", 1), (null, 0) }) {
              for (int j = 0; j <= 9; j++) {
                var q = (double)j / 9; var x = bx + (cx - bx) * q * 0.75; var y = by + (cy - by) * q * 0.75 - Sin(PI * q * 0.85) * hgt;
                var w = (j < 3 ? 3 : j < 7 ? 2 : 1) + grow;
                l.fillStyle = Or(ink, (j < 3 ? "#40261a" : j < 7 ? "#64402a" : "#8c6040"));
                l.fillRect(Round(x) - (T(grow) ? 1 : 0), Round(y) - (T(grow) ? 1 : 0), w, 2 + grow);
              }
            }
            if (i % 3 == 0) { l.fillStyle = "#3a8a48"; l.fillRect(Round(bx + (cx - bx) * 0.4) + 2, Round(by + (cy - by) * 0.4 - Sin(PI * 0.4) * hgt) - 1, 2, 1); }   // a leaf on a root
          }
        }
        // Пустынный гриф: how high it flies, in render pixels: up in the sky and hanging over its lane, down along its dive
        // (it reaches the sand a third of the way and skims it), climbing back as it rises
        // Элита-метательница: how high its foe is: lifted over its head (`HURL_PEAK` higher at the top of the throw), coming down
        const double HURL_PEAK = 26;
        static double hurlLift(Foe a, SpriteImg sz)
        {
          var Tr = CONFIG.elite.traits["hurler"]; var Q = a.hurl; var es = SP[ENEMIES[Q.type].sprite][0]; double hold = Round(es.h * (es.w > 24 ? 1.5 : 2) * 0.5 + 4 + sz.h * 0.45);
          if (Q.ph == "lift") return Round(hold * Min(1, Q.t / 0.15) + Sin(Q.t * 40) * (Q.t > 0.15 ? 1 : 0));
          double k = Min(1, Q.t / Tr.air);
          return Round(hold * (1 - k) + HURL_PEAK * 4 * k * (1 - k));
        }
        // Пугало (ENEMIES.*.gaze): how high it is in its hop (a.hopP 0..1 through a hop and the rest after it), and its
        // frame: 0 standing still, 1 crouched on its pole, 2 in the air, 3 landing
        static double swimDip(Foe a) { var C = CONFIG.thinice; return Max(0, Min(1, Min((C.swim - a.swimT) / 0.25, a.swimT / 0.4))); }   // Тонкий лёд: how far under, going down and coming out
        static double crowLift(Foe a, EnemyDefGaze G) { double air = G.hop / (G.hop + G.rest); return a.hopP < air ? Round(Sin(PI * a.hopP / air) * 6) : 0; }
        // Седая волчица: 0–3 trotting, 4–5 howling; her wolves run faster in the spring, and fidget crouched or stunned
        static double packFrame(Foe a, EnemyDef d, bool ice, double t, double fr)
        {
          if (T(d.howl)) return a.state == "howl" && !ice ? 4 + (a.stateT > d.howl.tell - 0.2 ? 0 : Floor(t * 7) % 2) : fr % 4;
          return !T(a.state) ? fr : ice ? 0 : Floor(t * (a.state == "ringrush" ? 16 : 5) + a.phase);
        }
        // Саранча (ENEMIES.*.plague): how high it is (in a hop on its own, in the hops of the heap going after him, in the air with
        // the swarm), and what it looks like: green 0–1 sitting, 2 in a hop; dark in the heap, each turning in its own time; winged
        static double locustLift(Foe a, EnemyDefPlague K, Plague P, double t)
        {
          if (a.state == "swarm") return 13 + Round(Sin(t * 11 + a.phase * 5) * 2.5);
          if (a.state == "stir" && P != null) { double q = (K.stir - P.t) / K.step % 1; return P.t > K.@lock && q < 0.7 ? Round(Sin(PI * q / 0.7) * 6) : 0; }
          return a.hopT > 0 ? Round(Sin(PI * (1 - a.hopT / K.hop)) * 7) : 0;
        }
        static bool locustDark(Foe a, EnemyDefPlague K, Plague P) => a.state == "stir" && P != null && K.stir - P.t > a.phase * 0.05 % 0.45;
        static string locustPose(Foe a, EnemyDefPlague K, Plague P) => a.state == "swarm" ? "locustFly" : locustDark(a, K, P) ? "locustDark" : "locust";
        static double locustFrame(Foe a, EnemyDefPlague K, Plague P, double t, bool ice) => ice ? 0 : a.state == "swarm" ? Floor(t * 22 + a.phase) : a.state == "stir" ? Floor(t * 24 + a.phase) % 2 : a.hopT > 0 ? 2 : Floor(t * 2.2 + a.phase) % 5 == 0 ? 1 : 0;
        static double crowFrame(Foe a, EnemyDefGaze G, bool ice)
        {
          if (ice || a.state != "hop") return 0;
          double q = a.hopP / (G.hop / (G.hop + G.rest));
          return q < 0.15 ? 1 : q < 0.8 ? 2 : 3;
        }
        // Цапля (ENEMIES.*.jab): her frame (0 standing on one leg, 1 neck drawn back, 2 the strike, 3–4 wingbeats, 5
        // swallowing) and how high she flies: up off the ground over the first steps of a flight and down again over the last
        static double heronFrame(Foe a, bool ice, double t)
        {
          if (ice) return a.state == "fly" ? 3 : a.state == "aim" ? 1 : 0;
          return a.state == "fly" ? 3 + Floor(t * 7 + a.phase) % 2 : a.state == "aim" ? 1 : a.state == "jab" ? 2 : a.state == "gulp" ? 5 : 0;
        }
        // Жница (ENEMIES.*.toss): 0–3 walking with the sickle, 4 raised to throw, 5–8 walking with her hand empty (it is flying)
        static double harvFrame(Foe a, double fr) { return a.state == "wind" ? 4 : a.state == "toss" ? 5 + fr % 4 : fr % 4; }
        // Сохатый (ENEMIES.*.elk): 0–1 walking, 2 antlers lowered, 3–4 at the gallop, 5 snorting
        static double elkFrame(Foe a, bool ice, double t, double fr)
        {
          if (ice) return a.state == "tell" || a.state == "charge" ? 2 : 0;
          return a.state == "tell" ? 2 : a.state == "charge" ? 3 + Floor(t * 10 + a.phase) % 2 : a.state == "snort" ? 5 : ((fr % 2) + 2) % 2;
        }
        static double heronLift(Foe a, EnemyDefJab J) { return Round(J.lift * Max(0, Min(1, Min((a.flyD0 - a.flyD) / 20, a.flyD / 20)))); }
        static double flyLift(Foe a, EnemyDefDive V)
        {
          if (a.state == "feed") return 0;   // Падаль: down on the sand
          if (a.state == "glide") return Round(V.height * Min(1, a.glideD / 40));   // coming down to it
          if (a.state == "dive") return Round(V.height * Max(0, 1 - (1 - a.stateT / a.diveT0) * 3));
          if (a.state == "rise") return Round(V.height * (1 - a.stateT / V.rise));
          return V.height + Round(Sin(a.phase + lastNow * 2) * 1.5);
        }
        static void shadow(double x, double y, double w)
        {
          double hw = Round(w / 2);
          l.fillStyle = "rgba(12,8,30,0.32)";
          l.fillRect(Round(x) - hw, Round(y) - 1, hw * 2, 3);
          l.fillRect(Round(x) - hw + 2, Round(y) - 2, hw * 2 - 4, 5);
        }

        // Каторжник: his iron ball on its chain. Walking (or reeling), it drags along the ground behind him; winding up, it
        // lifts off the flagstones and climbs to head height; while it whirls it flies round him over his head, its shadow
        // running along the red ring below. The chain runs from his hand; the ball is drawn behind him when it is further
        // up the screen than he is and in front of him otherwise (`front` picks which half this call draws).
        static class CONVICT_HAND { public static readonly double[] walk = { 5.6, 3.6 }, spin = { 0.6, -13 }; }
        static void convictBall(Foe a, Func<double, double> X, Func<double, double> Y, double sx, double cy, double half, bool flip, bool front, double k = 1)
        {   // cy, half: his sprite's middle and half height on screen
          var K = ENEMIES[a.type].chainBall;
          if (double.IsNaN(a.bx) || (Y(a.by) >= Y(a.y)) != front) return;
          var spin = a.state == "wind" || a.state == "whirl"; double G = Round(cy + half - Y(a.y)) - 1;   // G: from his middle to his feet
          double up = 0;   // 0 the ball rests on the ground, 1 it flies at head height
          if (a.state == "whirl") up = 1;
          else if (a.state == "wind") up = Min(1, (1 - a.stateT / K.wind) * 1.8);
          else if (a.state == "dizzy") up = Max(0, 1 - (K.dizzy - a.stateT) / 0.18);   // it thuds down as the whirl ends
          var bx = X(a.bx); var gy = Y(a.by) + G; double by = Round(gy - 4 - up * (G + 6));
          var hd = spin ? CONVICT_HAND.spin : CONVICT_HAND.walk; var hx = Round(sx + (flip ? -hd[0] : hd[0]) * k); double hy = Round(cy + hd[1] * k);
          if (up > 0.05) shadow(bx, gy, 7);
          if (a.state == "whirl") {   // a blur of the ball behind it along its path
            foreach (var (o, al) in new (double, double)[] { (0.34, 0.35), (0.68, 0.16) }) {
              var A = a.whirlA - a.whirlDir * o;
              spr("ironBall", 0, X(a.x + Cos(A) * K.R), Round(Y(a.y + Sin(A) * K.R * K.sq) + G - 4 - (G + 6)), false, false, al);
            }
          }
          double n = Max(3, Round(Hypot(bx - hx, by - hy) / 3)); var sag = spin ? 1 : 4;   // the chain: a link every 3 px from
          for (int i = 1; i < n; i++) {                                                               // the hand to the ball, sagging between
            var q = i / n; double x = Round(hx + (bx - hx) * q); double y = Round(hy + (by - hy) * q + Sin(q * PI) * sag);
            l.fillStyle = "#26282f"; l.fillRect(x - 1, y - 1, 3, 3);
            l.fillStyle = T(i % 2) ? "#c3c9d4" : "#8a909c"; l.fillRect(x, y, T(i % 2) ? 2 : 1, T(i % 2) ? 1 : 2);
          }
          spr("ironBall", 0, bx, by, false, false);
        }

        // Глыба стража: a boulder of the guardian's own land (moss, rime, ember cracks, mud, rust, crystal, red bands): dark,
        // mid, lit side and its marks; drawn once per guardian and turn (it tumbles a quarter turn at a time through the air)
        static readonly JsMap<string[]> BOULDER_TINT = new JsMap<string[]> { ["golem"] = new[] { "#4e4a44", "#7c776c", "#aca596", "#62a040" }, ["icegolem"] = new[] { "#4a6078", "#7f9fba", "#cfe8fa", "#ffffff" }, ["ashgolem"] = new[] { "#2e2624", "#4e423a", "#76665a", "#ff7a30" }, ["boggolem"] = new[] { "#3e3e28", "#605e3c", "#8e8a58", "#8ab840" }, ["irongolem"] = new[] { "#44464f", "#6c707e", "#9ea4b2", "#b0602e" }, ["crystalgolem"] = new[] { "#3e3458", "#6a5a90", "#a890d8", "#f0e6ff" }, ["sandgolem"] = new[] { "#7a5a34", "#a8825a", "#d8b884", "#b04a30" }, ["strawgolem"] = new[] { "#5a4a2a", "#8a7442", "#c8aa62", "#d8402a" } };
        static readonly Dictionary<string, HtmlCanvas> boulderCache = new Dictionary<string, HtmlCanvas>();
        static readonly string[] CONE_BITS = { "#7c4e24", "#a8783e", "#4e2c14" };   // Белка-шишкомёт: scales knocked off a cone
        static HtmlCanvas boulderImg(string type, double fr)
        {
          var key = type + JsNum.ToString(fr);
          if (boulderCache.TryGetValue(key, out var c)) return c;
          var Tr = BOULDER_TINT[type] ?? BOULDER_TINT["golem"]; double cw = 21; double ch = 18; double cx = 10; double cy = 8.5; var turn = fr * PI / 2;
          c = new HtmlCanvas(); c.width = cw; c.height = ch;
          var g = c.getContext("2d");
          bool inside(double i, double j)
          {   // a lumpy oval: its outline dips in at eleven spots round it, turning with it
            var dx = (i - cx) / 9.4; var dy = (j - cy) / 7.9; double b = Floor(((Atan2(dy, dx) - turn) / (PI * 2) + 2) * 11) % 11;
            return dx * dx + dy * dy < Pow(1 - 0.15 * hash(b, 77), 2);
          };
          for (int j = 0; j < ch; j++) for (int i = 0; i < cw; i++) {
            if (!inside(i, j)) {
              if (inside(i - 1, j) || inside(i + 1, j) || inside(i, j - 1) || inside(i, j + 1)) { g.fillStyle = "#1c1820"; g.fillRect(i, j, 1, 1); }
              continue;
            }
            var sh = (i - cx) * 0.5 + (j - cy) * 0.8 + (hash(i * 3 + fr, j * 5) - 0.5) * 1.2;   // lit from the upper left, grainy
            g.fillStyle = sh < -3.6 ? Tr[2] : sh > 2.6 ? Tr[0] : Tr[1];
            g.fillRect(i, j, 1, 1);
          }
          g.fillStyle = Tr[0];   // two cracks across it
          foreach (var (a0, o) in new (double, double)[] { (2.5, 0), (0.9, 2.5) }) for (int q = -4; q <= 4; q++) {
            var a = turn + a0; var x = Round(cx + Cos(a) * q + Cos(a + 1.57) * o + (q % 3 == 0 ? 1 : 0)); double y = Round(cy + Sin(a) * q * 0.8 + Sin(a + 1.57) * o);
            if (Abs(q) < (T(o) ? 3 : 5) && inside(x, y) && inside(x + 1, y) && inside(x - 1, y) && inside(x, y - 1)) g.fillRect(x, y, 1, 1);
          }
          g.fillStyle = Tr[3];   // and the marks of its land
          for (int k = 0; k < 6; k++) {
            var a = turn + k * 1.13 + 0.4; var r = 2.5 + (k % 3) * 1.9; double x = Round(cx + Cos(a) * r); double y = Round(cy + Sin(a) * r * 0.8);
            if (inside(x, y) && inside(x + 1, y)) g.fillRect(x, y, T(k % 2) ? 1 : 2, 1);
          }
          boulderCache[key] = c;
          return c;
        }
        static void drawBoulder(double x, double y, string type, double fr)
        {
          l.drawImage(boulderImg(type, ((fr % 4) + 4) % 4), Round(x) - 10, Round(y) - 9);
        }
        static readonly Dictionary<string, string> RING_RGB = new Dictionary<string, string>();
        static string ringRGB(string type)
        {   // a guardian's slam colour as 'r,g,b'
          if (RING_RGB.TryGetValue(type, out var made)) return made;
          var c = Or(ENEMIES[type]?.slam?.ring, "#ffd27a");
          return (RING_RGB[type] = Convert.ToInt32(c.Substring(1, 2), 16) + "," + Convert.ToInt32(c.Substring(3, 2), 16) + "," + Convert.ToInt32(c.Substring(5, 2), 16));
        }

        // Явление Владыки: a pool of shadow opens on the ground (violet lip, glow, motes drawn in), then he rises out of it,
        // clipped at the ground line and fading in, the pool's front lip over his hem; it shrinks shut as he stands
        static void lordRise(Game s, Foe a, EnemyDef d, double sx, double sy, SpriteImg sz)
        {
          var Tr = d.lord.arrive.time; double k = Max(0, Min(1, 1 - a.stateT / Tr)); var gy = sy + Round((double)sz.h / 2) - 4;
          double open = Min(1, k / 0.25); var close = k > 0.9 ? 1 - (k - 0.9) / 0.1 * 0.35 : 1;   // ends at 17 px across: lordpool takes it from there
          double rx = Round((5 + open * 21) * close); double ry = Max(2, Round(rx * 0.34)); var t = s.t;
          l.globalCompositeOperation = "lighter";
          glow(sx, gy - 4, rx + 20, "rgba(165,90,255,A)", 0.22 + open * 0.3 + Sin(t * 9) * 0.05);
          l.globalCompositeOperation = "source-over";
          pxEllipse(l, sx, gy, rx + 3, ry + 1.5, "#4a2678", k * 7);   // a ragged violet lip
          pxEllipse(l, sx, gy, rx + 1, ry + 0.5, "#24123a", k * 7 + 1);
          pxEllipse(l, sx, gy, rx - 1, ry - 0.5, "#0c0614");
          for (int i = 0; i < 12; i++) {   // motes drawn into the dark from all round
            var q = (t * 0.8 + (double)i / 12 + (i % 3) * 0.13) % 1; var an = (double)i / 12 * PI * 2 + i * 0.9; var dd = rx + 4 + (1 - q) * 30;
            l.globalAlpha = Min(1, q * 2) * (0.35 + open * 0.65);
            l.fillStyle = T(i % 3) ? "#c58cff" : "#f4e8ff";
            var m = T(i % 2) ? 2 : 1;
            l.fillRect(Round(sx + Cos(an) * dd), Round(gy - 3 + Sin(an) * dd * 0.42), m, m);
          }
          l.globalAlpha = 1;
          double r = Max(0, Min(1, (k - 0.22) / 0.7)); var e = r * r * (3 - 2 * r);
          if (r <= 0) return;
          l.save(); l.beginPath(); l.rect(sx - 60, gy - 140, 120, 140); l.clip();   // only what has come up above the ground
          spr(d.sprite, Floor(t * 5), sx, sy + Round((1 - e) * (sz.h - 6)), s.hero.x < a.x, false, 0.3 + 0.7 * e);
          l.restore();
          l.save(); l.beginPath(); l.rect(sx - rx - 4, gy, rx * 2 + 8, ry + 4); l.clip();   // the front half of the lip over his hem
          pxEllipse(l, sx, gy, rx + 3, ry + 1.5, "#4a2678", k * 7);
          pxEllipse(l, sx, gy, rx + 1, ry + 0.5, "#24123a", k * 7 + 1);
          l.restore();
          l.fillStyle = "#2a1640";   // wisps of the dark rising off him
          for (int i = 0; i < 6; i++) { var q = (t * 1.5 + (double)i / 6) % 1; l.fillRect(Round(sx - 12 + ((i * 9) % 24)), Round(gy - 2 - q * 30 * e), 2, 3); }
        }

        // Лавина: a crag pushes up out of the snow (its foot at c.y), throwing snow off; `t` since the slope began to rumble
        static void drawCrag(Game s, AvalCrag c, double i, double t, Func<double, double> X, Func<double, double> Y)
        {
          var sp = SP["crag"][(int)(i % 2)]; double cx = Round(X(c.x)); double gy = Round(Y(c.y)) + 3;
          if (cx < -20 || cx > W + 20 || gy < -4 || gy > H + 40) return;
          double r = Min(1, t / 0.45); var e = 1 - (1 - r) * (1 - r);
          pxEllipse(l, cx, gy - 1, 11, 3, "rgba(40,56,100,0.35)");
          l.save(); l.beginPath(); l.rect(cx - 14, gy - 40, 28, 40); l.clip();
          l.drawImage(sp.n, cx - Round((double)sp.w / 2), gy - sp.h + Round((1 - e) * sp.h));
          l.restore();
          if (r < 1) {   // snow thrown off as it comes up
            l.fillStyle = "#ffffff";
            for (int k = 0; k < 8; k++) { var a = (double)k / 8 * PI + PI; var d = 4 + r * 12; l.globalAlpha = 1 - r; l.fillRect(Round(cx + Cos(a) * d * 1.3), Round(gy - 3 + Sin(a) * d * 0.5 - r * 4), 2, 2); }
            l.globalAlpha = 1;
          }
        }
        // Без царапины: a ring of `cap` sparks round the hero's feet, one lit for each step grown since the last wound, from the
        // front round to his left; the half behind him is drawn before him (`back`). All lit, the ring itself shines gold
        // (wide enough that the health bar under his feet sits inside it and the sparks show round its ends)
        static class FORGE_FX { public const double t0 = 0.3, hit = 0.36, hold = 0.5, spark = 0.7; }   // Кузня's opening: first blow, gap between blows, the pause before it rises, sparks' life
        const double POISE_RX = 17, POISE_RY = 6.5, POISE_Y = 13.5;
        static (double x, double y, double z) poiseAt(double i, double n)
        {
          var a = PI / 2 + i / n * PI * 2;
          return (Cos(a) * POISE_RX, POISE_Y + Sin(a) * POISE_RY, Sin(a));
        }
    }
}
