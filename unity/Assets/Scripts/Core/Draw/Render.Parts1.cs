// render.js lines 26–633: renderer state, sprites, deaths, quakes, marks, ground tiles, snow, ice/haze/frost looks, slowed specks, sprite drawing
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
        // The visible canvas IS the low-res buffer; CSS upscales it by an exact integer with
        // image-rendering: pixelated, so there is no full-screen blit at device resolution.
        public static void shake(double amp)
        {
          if (amp >= shakeAmp * (shakeT / 0.3)) { shakeAmp = amp; shakeT = 0.3; };
        }
        public static void thump()
        {   // a guardian's footfall off screen: its edge arrow jumps
          thumpAt = Now();
        }
        // Подорожник: while the wound mends, small green leaves rise round the hero and fade, a soft green glow at his chest
        static void leafRise(Game s, double sx, double sy)
        {
          l.globalCompositeOperation = "lighter";
          glow(sx, sy - 2, 15, "rgba(120,230,110,A)", 0.22 + 0.05 * Sin(s.t * 8));
          l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 5; i++) {   // each leaf: a dark underside, a green blade, a pale tip, turning over as it rises
            double q = (s.t * 0.8 + (double)i / 5) % 1, x = Round(sx + Sin(i * 2.3 + q * 5) * (5 + i % 2 * 3)), y = Round(sy + 4 - q * 18), f = (i + Floor(q * 4)) % 2;
            l.globalAlpha = Min(1, (1 - q) * 1.6);
            l.fillStyle = "#1f4a26"; l.fillRect(x + (f != 0 ? 2 : 0), y + 1, 1, 1);
            l.fillStyle = "#8ee07a"; l.fillRect(x + 1, y, 1, 2);
            l.fillStyle = "#eaffd8"; l.fillRect(x + (f != 0 ? 0 : 2), y, 1, 1);
          }
          for (int i = 0; i < 2; i++) {   // a pale twinkle at his chest now and then
            var q = (s.t * 1.3 + i * 0.5) % 1;
            if (q > 0.35) continue;
            double x = Round(sx + (i != 0 ? 5 : -6)), y = Round(sy - 4 - i * 5);
            l.globalAlpha = 1 - q / 0.35; l.fillStyle = "#eaffd8"; l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);
          }
          l.globalAlpha = 1;
        }
        // Репейная элита: a burdock burr, a dark-rimmed brown ball with hooked spines and a lilac tuft on top; `lg` the bigger
        // one (in flight, on the ground), else the small one (on the hero, on its elite's hide); `a` turns the spines, `big` 1
        // bristles them out (its elite winding up), `dead` greys it (withered)
        static readonly string[] BURR_C = { "#1a0e08", "#6a4424", "#a87848", "#d8b070", "#fff0c8", "#c050c8", "#f0a0f0" };
        static readonly string[] BURR_DEAD = { "#1a1614", "#5a5048", "#7e7468", "#9a9080", "#c8c0b0", "#7a6a78", "#a898a6" };
        static void burrPx(double x, double y, double a, double big, bool dead, bool lg = false)
        {
          var C = dead ? BURR_DEAD : BURR_C; double cx = Round(x), cy = Round(y); int n = lg ? 8 : 4; double R = lg ? 4 : 3;
          l.fillStyle = C[3];
          for (int i = 0; i < n; i++) { var b = a + i * PI * 2 / n; l.fillRect(Round(cx + Cos(b) * R), Round(cy + Sin(b) * R), 1, 1); }
          if (big != 0) { l.fillStyle = C[4]; for (int i = 0; i < n; i++) { var b = a + i * PI * 2 / n; l.fillRect(Round(cx + Cos(b) * (R + 1)), Round(cy + Sin(b) * (R + 1)), 1, 1); } }
          l.fillStyle = C[0];
          if (lg) { l.fillRect(cx - 3, cy - 2, 7, 5); l.fillRect(cx - 2, cy - 3, 5, 7); } else { l.fillRect(cx - 2, cy - 1, 5, 3); l.fillRect(cx - 1, cy - 2, 3, 5); }
          l.fillStyle = C[1];
          if (lg) { l.fillRect(cx - 2, cy - 1, 5, 3); l.fillRect(cx - 1, cy - 2, 3, 5); } else l.fillRect(cx - 1, cy - 1, 3, 3);
          l.fillStyle = C[2]; l.fillRect(cx - 1, cy - 1, lg ? 2 : 1, 1); if (lg) l.fillRect(cx - 1, cy, 1, 1);
          l.fillStyle = C[5]; l.fillRect(cx - 1, cy - (lg ? 4 : 3), 3, 1);
          l.fillStyle = C[6]; l.fillRect(cx, cy - (lg ? 5 : 3), 1, 1);
        }
        // where the burrs sit on the hero (a new one takes the next spot), and a pip for each by his health bar; one about to
        // fall off blinks
        static readonly double[][] BURR_SPOTS = { new double[] { -4, -3 }, new double[] { 3, 0 }, new double[] { -2, 4 }, new double[] { 4, -6 }, new double[] { 0, -1 }, new double[] { -5, 2 }, new double[] { 2, 5 }, new double[] { -1, -7 } };
        static void heroBurrs(Game s, double sx, double sy, bool flip)
        {
          foreach (var b in s.burrs) {
            if (b.t < 1 && Floor(s.t * 10) % 2 != 0) continue;
            var sp = BURR_SPOTS[(int)b.spot];
            burrPx(sx + (flip ? -sp[0] : sp[0]), sy + sp[1], b.spot * 0.9, 0, false);
          }
          for (int i = 0; i < s.burrs.Count; i++) {
            double px = sx + 12 + i * 3, py = sy + 15;
            l.fillStyle = "#120a1c"; l.fillRect(px - 1, py - 1, 4, 4);
            l.fillStyle = "#8a5a2e"; l.fillRect(px, py, 2, 2);
            l.fillStyle = "#e080e0"; l.fillRect(px, py, 1, 1);
          }
        }
        // «Пугливые кристаллы»: a crystal on two thin legs with wide eyes that watch the hero: it stands, runs from him with little
        // hops, or sits out of breath with its eyes shut, a drop of sweat flying off it
        static readonly Dictionary<string, string[]> SHY_LEG = new Dictionary<string, string[]> { ["gemBlue"] = new[] { "#1b2a5e", "#5aa8ff" }, ["gemGreen"] = new[] { "#17451f", "#8af06c" }, ["gemRed"] = new[] { "#5e1420", "#ff8a7a" } };
        static void shyGem(Game s, Gem g, string name, double gx, double gy, double x0, double y0)
        {
          bool pant = g.pant > 0, run = g.run && !pant; double gait = Or(g.gait, 0), big = name == "gemRed" ? 1 : 0, grow = Min(1, (s.t - g.born - CONFIG.shy.wake) / 0.25);
          double w = s.t * 17 + gait * 9, st = Sin(w), hop = run ? Round(Abs(Cos(w)) * 2) : 0, up = pant ? 0 : Round(3 * grow) + hop;
          string dark = SHY_LEG[name][0], lit = SHY_LEG[name][1]; double hx = x0 >= gx ? 1 : -1, hy = y0 >= gy ? 1 : 0, foot = gy + 6 + big, cy = gy - up + (pant ? 2 + (Floor(s.t * 5 + gait * 5) % 2) : 0);
          foreach (double sg in new double[] { -1, 1 }) {   // the legs: out from under its lower edges to two feet that go back and forth
            double fx = pant ? gx + sg * 4 : Round(gx + sg * 2 + (run ? st * sg * 2.4 : 0)), fy = pant ? foot : foot - (run && st * sg > 0.3 ? 2 : 0), ty = cy + 2 + big;
            l.fillStyle = dark; for (double y = ty; y < fy; y++) l.fillRect(Round(gx + sg * 2 + (fx - gx - sg * 2) * (y - ty) / Max(1, fy - ty)), y, 1, 1);
            l.fillStyle = "#120a1c"; l.fillRect(fx - 1, fy, 3, 2); l.fillStyle = lit; l.fillRect(fx - 1, fy, 2, 1);
          }
          spr(name, 0, gx, cy);
          if (grow < 1) return;
          l.fillStyle = dark; l.fillRect(gx - 3, cy - 3, 6, 1); l.fillRect(gx - 4, cy - 2, 8, pant ? 2 : 3);
          foreach (double ex in new double[] { gx - 3, gx + 1 }) {   // the eyes
            if (pant) { l.fillStyle = lit; l.fillRect(ex, cy - 2, 2, 1); continue; }
            l.fillStyle = "#ffffff"; l.fillRect(ex, cy - 2, 2, 2); l.fillStyle = "#120a1c"; l.fillRect(hx > 0 ? ex + 1 : ex, cy - 2 + hy, 1, 1);
          }
          if (pant || run) {   // out of breath, or running flat out: sweat
            double q = (s.t * 1.7 + gait) % 1, side = pant ? 1 : hx;
            l.fillStyle = "rgba(214,240,255," + (1 - q).toFixed(3) + ")"; l.fillRect(Round(gx + side * (3 + q * 4)), Round(cy - 5 - Sin(q * PI) * 3), 1, 2);
          }
          if (run) for (int i = 0; i < 2; i++) {   // dust kicked up behind it
            double q = (s.t * 3 + i / 2.0 + gait) % 1;
            l.fillStyle = "rgba(214,200,170," + (0.7 * (1 - q)).toFixed(3) + ")"; l.fillRect(Round(gx + hx * (3 + q * 5)), Round(foot + 1 - q * 3), q < 0.5 ? 2 : 1, 1);
          }
        }
        // Элита с бубном: the tambourine in its raised hand: it shivers, higher and higher, before the beat, and is struck flat on it
        static void tabDrum(Game s, Foe a, double sx, double top, double dw, bool flip, bool ice)
        {
          var Tr = CONFIG.elite.traits["tabor"]; double q = ice || a.tabCd > Tr.hush ? 0 : 1 - a.tabCd / Tr.hush, hit = ice ? 0 : Max(0, 1 - (Tr.every - a.tabCd) / 0.2);
          double x = Round(sx + (flip ? -1 : 1) * (dw * 0.5 + 2)) + (q > 0 ? Floor(s.t * 24) % 2 : 0), y = Round(top + 6 - q * 6 + hit * 2), rx = 7 + Round(hit * 2), ry = 7 - Round(hit * 3);
          if (q > 0 || hit > 0) { l.globalCompositeOperation = "lighter"; glow(x, y, 12 + Round(hit * 8), "rgba(255,214,90,A)", 0.2 + q * 0.3 + hit * 0.4); l.globalCompositeOperation = "source-over"; }
          pxEllipse(l, x, y, rx + 1, ry + 1, "#1c0e06");
          pxEllipse(l, x, y, rx, ry, "#a4501e");
          pxEllipse(l, x, y, rx - 2, ry - 2, "#f6e6c0");
          l.fillStyle = "#c23a28"; l.fillRect(x - 1, y - 1, 2, 2);
          double tw = q > 0 ? s.t * 9 : a.phase;
          for (int i = 0; i < 5; i++) {   // the jingles in its rim
            double an = i / 5.0 * PI * 2 + 0.5; bool b = Sin(tw * 3 + i * 2) > 0;
            l.fillStyle = b ? "#fff6c8" : "#ffc83c"; l.fillRect(Round(x + Cos(an) * rx) - 1, Round(y + Sin(an) * ry) - 1, 2, 2);
          }
        }
        // a foe that lost its footing (thrown, knocked off the beat): three little stars wheel over its head
        static void dazeStars(double x0, double y0, double t, double z = 1)   // `z`: twice the size over an elite
        {
          for (int i = 0; i < 3; i++) {
            double an = t + i / 3.0 * PI * 2, x = Round(x0 + Cos(an) * 6 * z), y = Round(y0 + Sin(an) * 2 * z);
            l.fillStyle = "#5a4210"; l.fillRect(x - z, y + z, 3 * z, z);
            if (z > 1) { l.fillRect(x - z - 1, y - 1, 3 * z + 2, z + 2); l.fillRect(x - 1, y - z - 1, z + 2, 3 * z + 2); }   // rimmed, or it is lost on a pale skull
            l.fillStyle = Sin(an) > 0 ? "#fff0a0" : "#e0b040";
            l.fillRect(x - z, y, 3 * z, z); l.fillRect(x, y - z, z, 3 * z);
          }
        }

        // Элита-пиявка: the light it has drunk, a blue bubble in its belly that swells with it (a level's worth fills it) and
        // throbs with each sip while it drinks
        static void leechBelly(Game s, Foe a, double sx, double top, double dw, double dh)
        {
          double k = Min(1, a.sipXp / s.xpNext), beat = a.sipIn ? Max(0, a.sipBeat / CONFIG.elite.traits["leech"].beat) : 0;
          double cx = Round(sx), cy = Round(top + dh * 0.6), R = 2 + Round(4 * k + (beat > 0.7 ? 1 : 0));
          l.globalCompositeOperation = "lighter"; glow(cx, cy, 8 + R * 2, "rgba(147,210,255,A)", 0.25 + 0.3 * k + (a.sipIn ? 0.15 : 0)); l.globalCompositeOperation = "source-over";
          pxEllipse(l, cx, cy, R + 1, R, "#120a1c");
          pxEllipse(l, cx, cy, R, R - 1, "#3d6fd1");
          if (R > 2) pxEllipse(l, cx, cy - 1, R - 1, Max(1, R - 2), "#93d2ff");
          l.fillStyle = "#f0f8ff"; l.fillRect(cx - Ceil(R / 2), cy - Ceil(R / 2), 1, 1);
        }
        // …and while it drinks, his light runs to it: blue motes on a sagging arc from him to its mouth, fading in off him
        static void leechStream(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; double x0 = X(h.x), y0 = Y(h.y) - 4, x1 = X(e.x), y1 = Y(e.y) - 2, dx = x1 - x0, dy = y1 - y0, L = Or(Hypot(dx, dy), 1), px = -dy / L, py = dx / L;
          for (int i = 0; i < 8; i++) {
            double q = (s.t * 1.4 + (double)i / 8 + e.phase) % 1, bow = Sin(PI * q) * Min(10, L * 0.15) + Sin(q * 14 + i) * 1.5;
            double mx = Round(x0 + dx * q + px * bow), my = Round(y0 + dy * q + py * bow);
            double al = Min(1, q * 6) * (0.6 + 0.4 * (1 - q)); bool big = i % 3 == 0;
            l.globalCompositeOperation = "lighter"; glow(mx, my, big ? 7 : 5, "rgba(110,180,255,A)", 0.45 * al); l.globalCompositeOperation = "source-over";
            l.globalAlpha = al;
            l.fillStyle = "#10204a"; l.fillRect(mx - 1, my - 1, big ? 4 : 3, big ? 4 : 3);
            l.fillStyle = "#5aa8ff"; l.fillRect(mx, my, big ? 2 : 1, big ? 2 : 1);
            if (big) { l.fillStyle = "#f0f8ff"; l.fillRect(mx, my, 1, 1); }
          }
          l.globalAlpha = 1;
        }
        // its hide: burrs stuck all over it; winding up they bristle and shake, and three dotted lines show where the fan will fly
        static readonly double[][] BURR_HIDE = { new[] { -0.28, 0.3 }, new[] { 0.22, 0.36 }, new[] { -0.06, 0.5 }, new[] { 0.3, 0.6 }, new[] { -0.3, 0.68 }, new[] { 0.08, 0.78 }, new[] { -0.12, 0.22 } };   // where on it (of its width and height)
        static void burrHide(Game s, Foe a, double sx, double top, double dw, double dh, bool ice)
        {
          var Tr = CONFIG.elite.traits["burr"]; bool up = a.burrT > 0 && !ice; double k = up ? 1 - a.burrT / Tr.windup : 0;
          for (int i = 0; i < BURR_HIDE.Length; i++) {
            double u = BURR_HIDE[i][0], v = BURR_HIDE[i][1], j = up ? ((Floor(s.t * 24) + i) % 2 != 0 ? 1 : -1) : 0;
            burrPx(sx + u * dw + j, top + dh * v, i * 0.7 + (up ? s.t * 3 : 0), up ? 1 : 0, false);
          }
          if (!up) return;
          var h = s.hero; double a0 = Atan2(h.y - a.y, h.x - a.x), cy = top + dh / 2, L = 18 + 22 * k;
          l.fillStyle = "rgba(230,150,230," + (0.25 + 0.5 * k).toFixed(3) + ")";
          for (int i = 0; i < Tr.n; i++) {
            double b = a0 + (i - (Tr.n - 1) / 2) * Tr.fan, c = Cos(b), sn = Sin(b);
            for (var d = dw * 0.4; d < dw * 0.4 + L; d += 4) l.fillRect(Round(sx + c * d), Round(cy + sn * d), 1, 1);
          }
        }
        // a burr in flight (spinning, in a low arc over its shadow) or lying where it fell (a glint now and then; it fades at the end)
        static void drawBurr(Game s, Hazard z, Func<double, double> X, Func<double, double> Y)
        {
          double cx = X(z.x), cy = Y(z.y);
          if (cx < -10 || cy < -10 || cx > W + 10 || cy > H + 10) return;
          if (z.lay) {
            l.globalAlpha = Min(1, (z.life - z.t) / 0.6);
            pxEllipse(l, cx, cy + 2, 3, 1, "rgba(10,6,14,0.4)");
            burrPx(cx, cy, z.seed * 6, 0, false, true);
            if ((z.t + z.seed * 1.5) % 1.5 < 0.12) { l.fillStyle = "#fff4d8"; l.fillRect(Round(cx) + 1, Round(cy) - 1, 1, 1); }
            l.globalAlpha = 1;
            return;
          }
          double q = Min(1, z.t / z.fly), lift = Round(Sin(PI * q) * 5) + Round(4 * (1 - q));
          pxEllipse(l, cx, cy + 3, 2, 1, "rgba(10,6,14,0.35)");
          for (int k = 1; k <= 2; k++) {   // a short streak of fluff behind it
            l.fillStyle = "rgba(240,200,150," + (0.5 - k * 0.15).toFixed(2) + ")"; l.fillRect(Round(X(z.x - z.vx * 0.035 * k)), Round(Y(z.y - z.vy * 0.035 * k)) - lift, 2, 2);
          }
          burrPx(cx, cy - lift, z.t * 14 + z.seed * 6, 0, false, true);
        }
        // Колесо года: the season drifts round the hero: spring petals and autumn leaves fall swaying, summer sparks rise, winter
        // snow falls straight; each mote fades in and out at the ends of its way
        static readonly string[][] YEAR_C = { new[] { "#ffb0cc", "#ffe4ee", "#c0607e" }, new[] { "#ffd860", "#fff4b8", "#c08a20" }, new[] { "#e0702c", "#f4a848", "#8a3a14" }, new[] { "#ffffff", "#c8e4ff", "#6a8ab0" } };
        static void yearMotes(Game s, double sx, double sy)
        {
          int n = (int)s.yearSeason; var C = YEAR_C[n]; bool up = n == 1;
          for (int i = 0; i < 8; i++) {
            double q = (s.t * (up ? 0.5 : 0.34) + i / 8.0) % 1, sway = n == 3 ? 0 : Sin(s.t * 2.2 + i * 1.9) * (n == 1 ? 1 : 3);
            double x = Round(sx + (i * 5 % 8) * 4.6 - 16 + sway), y = Round(up ? sy + 10 - q * 32 : sy - 22 + q * 34);
            l.globalAlpha = Min(1, Sin(q * PI) * 1.8);
            if (n == 0) { l.fillStyle = C[2]; l.fillRect(x, y + 1, 2, 1); l.fillStyle = C[0]; l.fillRect(x, y, 2, 1); l.fillStyle = C[1]; l.fillRect(x, y, 1, 1); }   // a petal
            else if (n == 1) { l.fillStyle = C[0]; l.fillRect(x, y, 2, 2); l.fillStyle = C[1]; l.fillRect(x, y, 1, 1); }   // a spark
            else if (n == 2) { l.fillStyle = C[2]; l.fillRect(x + 1, y + 1, 2, 1); l.fillStyle = i % 2 != 0 ? C[0] : C[1]; l.fillRect(x, y, 3, 1); l.fillRect(x + 1, y - 1, 1, 1); }   // a leaf
            else { l.fillStyle = C[i % 2]; l.fillRect(x, y - 1, 1, 3); l.fillRect(x - 1, y, 3, 1); }   // a snowflake
          }
          l.globalAlpha = 1;
        }
        // …and the wheel itself turns at his feet: four arcs of the seasons' colours, the season now bright, the rest dim; it
        // makes one turn in a year
        static void yearWheel(Game s, double sx, double sy)
        {
          var Y = CONFIG.omen.year; double rot = -(s.yearT / (Y.span * 4)) * PI * 2, cy = sy + 8;
          for (int i = 0; i < 28; i++) {
            int q = i / 7; double a = (i + 0.5) / 28 * PI * 2 + rot; bool on = q == s.yearSeason;
            l.globalAlpha = on ? 0.95 : 0.3; l.fillStyle = YEAR_C[q][on ? 1 : 0];
            l.fillRect(Round(sx + Cos(a) * 13), Round(cy + Sin(a) * 5), on ? 2 : 1, 1);
          }
          l.globalAlpha = 1;
        }
        // «Тяжёлая сума»: a burlap pouch on the hero's back, on a strap over his shoulder, swelling as the experience bar fills;
        // crystals peep out of its neck, more of them the fuller it is, and it bobs with his step
        static void heroPouch(Game s, double sx, double sy, bool flip, double fr)
        {
          double k = pouchLoad(s), f = flip ? -1 : 1, bob = s.hero.moving ? fr % 2 : 0;
          double rx = 3.5 + 2.5 * k, ry = 4 + 3 * k, cx = Round(sx - f * (7 + 2 * k)), cy = Round(sy - 1 - 2 * k + bob);
          l.fillStyle = "#4a3420"; for (int i = 1; i <= 4; i++) l.fillRect(Round(cx + f * i * 1.5), Round(cy - ry + i * 1.2), 1, 1);   // the strap across to his shoulder
          pxEllipse(l, cx, cy, rx + 1, ry + 1, "#2a1c10");
          pxEllipse(l, cx, cy, rx, ry, "#8a6a42");
          pxEllipse(l, cx - f, cy - 1, Max(1, rx - 1.5), Max(1, ry - 2), "#b08c5a");
          l.fillStyle = "#5a4228"; l.fillRect(cx - 2, Round(cy - ry) + 1, 5, 1);   // its tied neck
          l.fillStyle = "#d8c08a"; l.fillRect(cx - 1, Round(cy - ry) + 1, 3, 1);
          double n = 1 + Round(k * 3);   // crystals heaped in its mouth: one in an empty pouch, four in a full one
          for (int i = 0; i < n; i++) {
            bool tw = Floor(s.t * 4 + i * 1.7) % 4 == 0; double x = cx - 2 + i * 1.4, y = Round(cy - ry) - (i % 2);
            l.fillStyle = "#1e5a8a"; l.fillRect(Round(x), y - 1, 2, 2);
            l.fillStyle = tw ? "#ffffff" : "#7ad4ff"; l.fillRect(Round(x), y - 1, 1, 1);
          }
        }
        // Отсрочка: the bill floats at his front shoulder, smouldering away from left to right as its time runs out; the lines of ink
        // go one by one as foes are felled, then the seal turns green. In the last second it shakes
        static readonly double[] BILL_AT = { 14, -10 };
        static void drawBill(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var b = s.debt; var B = CONFIG.omen.debt; var h = s.hero; double floor = b.d * (1 - B.share), q = Min(1, (s.t - b.t0) / B.t), left = B.t * (1 - q);
          double fr = b.left - floor < 1e-6 ? 4 : Min(3, Floor(4 * (b.d - b.left) / (b.d - floor))); var sp = SP["debtBill"][(int)fr];
          double pop = Min(1, (s.t - b.t0) / 0.18), jit = left < 1 ? (Floor(s.t * 20) % 2 != 0 ? 1 : 0) : 0;
          double cx = Round(X(h.x)) + (h.facing < 0 ? -1 : 1) * BILL_AT[0] + jit, cy = Round(Y(h.y) - heroUp(s)) + BILL_AT[1] - Round((1 - pop) * -8) + Round(Sin(s.t * 3) * 1.2);
          double x0 = cx - Floor((double)sp.w / 2), y0 = cy - Floor((double)sp.h / 2), cut = Min(sp.w - 2, Round(q * (sp.w - 3)));
          l.globalCompositeOperation = "lighter"; glow(x0 + cut + 1, cy, 9, fr == 4 ? "rgba(130,240,120,A)" : "rgba(255,140,50,A)", 0.35 + (left < 1 ? 0.3 : 0)); l.globalCompositeOperation = "source-over";
          l.drawImage(sp.n, cut, 0, sp.w - cut, sp.h, x0 + cut, y0, sp.w - cut, sp.h);
          if (cut > 0) for (double y = 1; y < sp.h - 1; y++) {   // the smouldering edge, ragged, and a wisp of ash off it
            double k = (y * 5 + Floor(s.t * 9)) % 3;
            l.fillStyle = k == 0 ? "#ffe08a" : k == 1 ? "#ff8a2a" : "#c03a14"; l.fillRect(x0 + cut + (k == 2 ? 1 : 0), y0 + y, 1, 1);
          }
          if (cut > 0) for (var i = 0; i < 2; i++) { double a = (s.t * 1.4 + i * 0.5) % 1; l.globalAlpha = 0.7 * (1 - a); l.fillStyle = i != 0 ? "#ffb060" : "#8a7a78"; l.fillRect(x0 + cut - Round(a * 4), y0 + 2 - Round(a * 8) + i * 4, 1, 1); }
          l.globalAlpha = 1;
        }
        static void heroBar(Hero h, double sx, double sy, Game s)
        {   // the hero's health under his feet (and, in «Голодный край», his fullness under it)
          double full = s != null && s.scar > 0 ? s.stats.maxHp : h.maxHp;   // «Шрамы»: the bar stands for his whole health, the scars at its end
          double bw = 20; double frac = Max(0, h.hp / full); var bx = sx - bw / 2; var by = sy + (s != null && Sim.inMortar(s) ? 28 : 16) + (s != null ? uzdLift(s) : 0) + (s != null && Sim.emlOn(s) ? emlLift(s) + 8 : 0);   // under the mortar's foot while he flies
          l.fillStyle = "#120a1c"; l.fillRect(bx - 1, by - 1, bw + 2, 4);
          l.fillStyle = "#5a1020"; l.fillRect(bx, by, bw, 2);
          if (full != h.maxHp) {   // the scarred end: a dark welt with pale stitches across it, which nothing heals
            double x0 = Min(bw - 1, Round(bw * h.maxHp / full));
            l.fillStyle = "#463444"; l.fillRect(bx + x0, by, bw - x0, 2);
            l.fillStyle = "#120a1c"; l.fillRect(bx + x0, by, 1, 2);
            l.fillStyle = "#e8c0c8"; for (var x = x0 + 2; x < bw; x += 2) l.fillRect(bx + x, by, 1, 2);
          }
          var throb = danger > 0.2 && opt.flash && heartPulse() > 0.5;   // low health: the bar flares at each heartbeat
          l.fillStyle = throb ? "#ff6a5a" : "#e0433f"; l.fillRect(bx, by, Round(bw * frac), 2);
          l.fillStyle = throb ? "#ffd0c4" : "#ff8a7a"; l.fillRect(bx, by, Round(bw * frac), 1);
          if (s != null && s.stats.horn > 0 && s.hornN > 0) {   // Охотничий рог: how far this streak has got toward the next call, a brass line over the bar
            var w = Min(bw, Round(bw * s.hornN / hornNeed(s)));
            l.fillStyle = "#120a1c"; l.fillRect(bx - 1, by - 3, bw + 2, 2);
            l.fillStyle = "#4a3414"; l.fillRect(bx, by - 2, bw, 1);
            l.fillStyle = "#ffd060"; l.fillRect(bx, by - 2, w, 1);
          }
          if (s != null && s.shirt > 0) {   // Полудница's linen shirt: a white strip with red stitches over the bar, as long as it still holds
            double w = Max(1, Round(bw * Min(1, s.shirt / ENEMIES["noon"].flax.shirt)));
            l.fillStyle = "#120a1c"; l.fillRect(bx - 1, by - 4, bw + 2, 3); l.fillStyle = "#eef2ff"; l.fillRect(bx, by - 3, w, 2); l.fillStyle = "#e04a3a"; for (double x = 1; x < w; x += 3) l.fillRect(bx + x, by - 3, 1, 1);
          }
          if (s != null && s.leafPool > 0.5) {   // Подорожник: the part of the wound that will mend, green after the red; blinking bright as it mends
            double x0 = Round(bw * frac), x1 = Min(bw, Round(bw * (h.hp + s.leafPool) / full)); var on = s.leafOn && Floor(s.t * 6) % 2 == 0;
            if (x1 > x0) { l.fillStyle = on ? "#8ee07a" : "#4e8a46"; l.fillRect(bx + x0, by, x1 - x0, 2); l.fillStyle = on ? "#d8ffc8" : "#7cb86a"; l.fillRect(bx + x0, by, x1 - x0, 1); }
          }
          if (s != null && s.debt != null && h.hp > 0) {   // Отсрочка: the health already owed, at the end of what he has, amber with a light running along it
            double x1 = Round(bw * frac), x0 = Min(Max(0, x1 - 1), Round(bw * Max(0, h.hp - s.debt.left) / full)), run = Floor(s.t * 5);
            for (var x = x0; x < x1; x++) { var on = (x + run) % 3 == 0; l.fillStyle = on ? "#fff0b8" : "#ffa24a"; l.fillRect(bx + x, by, 1, 1); l.fillStyle = on ? "#ffb45a" : "#b0521c"; l.fillRect(bx + x, by + 1, 1, 1); }
          }
          if (throb) { l.fillStyle = "rgba(255,90,80,0.45)"; l.fillRect(bx - 2, by - 2, bw + 4, 1); l.fillRect(bx - 2, by + 3, bw + 4, 1); l.fillRect(bx - 2, by - 1, 1, 4); l.fillRect(bx + bw + 1, by - 1, 1, 4); }
          if (T(s) && hungerOn(s) && !s.over) {   // «Голодный край»: fullness, an amber bar just under the health; low, it flickers red; empty, its trough throbs
            var C = CONFIG.hunger; double f = Max(0, Min(1, s.full / C.max)); var y2 = by + 3; var blink = Floor(s.t * 8) % 2 == 0;
            l.fillStyle = "#120a1c"; l.fillRect(bx - 1, y2 - 1, bw + 2, 4);
            l.fillStyle = f <= 0 && blink ? "#8a1a10" : "#3a2a12"; l.fillRect(bx, y2, bw, 2);
            var low = s.full < C.warn && blink; var w2 = Max(f > 0 ? 1 : 0, Round(bw * f));
            l.fillStyle = low ? "#ff5a3a" : "#e8a23a"; l.fillRect(bx, y2, w2, 2);
            l.fillStyle = low ? "#ffb09a" : "#ffd98a"; l.fillRect(bx, y2, w2, 1);
          }
        }
        // the fallen hero, turned onto his side about his feet; `k` 0..1 how far over he has toppled (it speeds up as he goes)
        static void fallenHero(Game s, double sx, double sy, double k)
        {
          var h = s.hero; var hs = SP[heroSprite(s)][4]; var ang = k * k * PI / 2;
          l.save(); l.translate(sx, sy + 8); l.rotate(-h.facing * ang);
          l.drawImage(h.facing < 0 ? hs.f : hs.n, -Floor((double)hs.w / 2), -hs.h + 4); l.restore();
        }
        public static void beat()
        {   // low health: main beats the heart, the dark red at the edges throbs with it
          beatAt = Now();
        }
        static double heartPulse()
        {   // lub-dub: a strong throb, a softer one 0.17 s later
          var t = (Now() - beatAt) / 1000;
          return Min(1, Exp(-t / 0.12) + (t > 0.17 ? 0.6 * Exp(-(t - 0.17) / 0.12) : 0));
        }

        // the hero as he is dressed this run: Облик победителя if it was picked (and there is one)
        static string heroSprite(Game s)
        {
          var b = HEROES[s.heroId].sprite;
          return s.look == "alt" && T(SP[b + "Alt"]) ? b + "Alt" : b;
        }

        // ---------- deaths (drawn only, the simulation never sees them) ----------
        // A beaten foe bursts into chunks of its own sprite: they fly out, bounce and settle, then fade. Each kind leaves
        // a mark on the ground for a few seconds: bones, a splat, a scorch, frost or a small stain. Spirits rise and thin
        // away instead of breaking. Lanterns and altar stones break into chunks and leave nothing.
        static readonly JsMap<string> DEATH_KIND = new JsMap<string> { ["vlkwolf"] = "stain", ["skeleton"] = "bones", ["slime"] = "splat", ["ooze"] = "splat", ["mudling"] = "splat", ["toad"] = "splat", ["kikimora"] = "splat", ["wraith"] = "spirit", ["wisp"] = "spirit", ["dusklord"] = "spirit", ["cinder"] = "scorch", ["beetle"] = "scorch", ["brooder"] = "scorch", ["emberEgg"] = "scorch", ["bloater"] = "scorch", ["imp"] = "scorch", ["ashgolem"] = "scorch", ["frostling"] = "frost", ["icegolem"] = "frost", ["archer"] = "bones", ["bannerman"] = "bones", ["convict"] = "bones", ["armored"] = "rust", ["irongolem"] = "rust", ["necro"] = "bones", ["worm"] = "scorch", ["yeti"] = "frost", ["miner"] = "bones", ["shardling"] = "frost", ["gemeater"] = "frost", ["gemeater2"] = "frost", ["gemeater3"] = "frost", ["crystalgolem"] = "frost", ["ringer"] = "frost", ["mime"] = "frost", ["shieldman"] = "frost", ["frostwitch"] = "frost", ["shieldmanCracked"] = "frost", ["shieldmanBare"] = "frost", ["castle"] = "rubble", ["stove"] = "rubble", ["sandling"] = "sand", ["blower"] = "sand", ["sandgolem"] = "sand" };
        static Chunks chunksOf(string name)
        {   // the sprite cut into small blocks that have something in them
          if (chunkCache.TryGetValue(name, out var cached)) return cached;
          var p = SP[name][0]; int B = p.w > 32 ? 4 : 3; var list = new List<double[]>();
          for (int by = 0; by < p.h; by += B) for (int bx = 0; bx < p.w; bx += B) {
            double n = 0;
            for (int y = by; y < Min(p.h, by + B); y++) for (int x = bx; x < Min(p.w, bx + B); x++) if (p.Solid(y * p.w + x)) n++;
            if (n >= B) list.Add(new double[] { bx, by, Min(B, p.w - bx), Min(B, p.h - by) });
          }
          return (chunkCache[name] = new Chunks { w = p.w, h = p.h, list = list });
        }
        static void drawArrow(double x, double y, double vx, double vy)
        {   // a dead archer's arrow: iron head, wooden shaft, pale fletching
          var v = Or(Hypot(vx, vy), 1); var dx = vx / v; var dy = vy / v;
          for (int i = 0; i <= 9; i++) {
            l.fillStyle = i < 2 ? "#e8ecf4" : i < 8 ? "#a8784a" : "#efe6d4";
            l.fillRect(Round(x - dx * i), Round(y - dy * i), 1, 1);
            if (i == 1) { l.fillStyle = "#9aa2b8"; l.fillRect(Round(x - dx + dy), Round(y - dy - dx), 1, 1); l.fillRect(Round(x - dx - dy), Round(y - dy + dx), 1, 1); }
            if (i >= 8) { l.fillStyle = "#d8cfbe"; l.fillRect(Round(x - dx * i + dy * 1.4), Round(y - dy * i - dx * 1.4), 1, 1); l.fillRect(Round(x - dx * i - dy * 1.4), Round(y - dy * i + dx * 1.4), 1, 1); }
          }
        }
        // Солнцелов: where the middle of his lens is on the screen, for his sprite drawn at (x, y) (LENS_AT, sprites.js)
        // (an elite is drawn bigger, always in his walking sprite, where the lens is a little lower: LENS_WALK)
        static (double, double) lensAt(Foe e, double x, double y, bool flip)
        {
          if (e.elite) {
            var sp = SP[ENEMIES[e.type].sprite][0]; var k = (sp.w > 24 ? 1.5 : 2) * (Or(e.grow, 1)); var dw = Round(sp.w * k); var dh = Round(sp.h * k);
            return (Round(x - dw / 2) + ((flip ? sp.w - 1 - LENS_WALK[0] : LENS_WALK[0]) + 0.5) * k, Round(y - dh / 2 - (k - 1) * 4) + (LENS_WALK[1] + 0.5) * k);
          }
          var sq = SP[Or(e.spr, ENEMIES[e.type].sprite)][0];
          return (Round(x - sq.w / 2.0) + (flip ? sq.w - 1 - LENS_AT[0] : LENS_AT[0]) + 0.5, Round(y - sq.h / 2.0) + LENS_AT[1] + 0.5);
        }
        // the light from the lens down to the spot on the sand: a pale shaft, a brighter thread in it, motes running down it
        static void drawSunBeam(Game s, Hazard z, Func<double, double> X, Func<double, double> Y)
        {
          var o = s.enemies.Find(e => e.id == z.from);
          if (o == null || o.dead) return;
          var fade = z.@out >= 0 ? Max(0, 1 - (z.t - z.@out) / 0.35) : Min(1, z.t / 0.15);
          var (x0, y0) = lensAt(o, X(o.x), Y(o.y), o.cdx < 0); var x1 = X(z.x); var y1 = Y(z.y); var len = Hypot(x1 - x0, y1 - y0);
          if (len < 2 || fade <= 0) return;
          l.globalCompositeOperation = "lighter";
          l.strokeStyle = "rgba(255,200,100," + (0.12 * fade).toFixed(3) + ")"; l.lineWidth = 4;
          l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
          l.strokeStyle = "rgba(255,240,190," + (0.28 * fade).toFixed(3) + ")"; l.lineWidth = 1;
          l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
          l.fillStyle = "rgba(255,250,225," + (0.8 * fade).toFixed(3) + ")";
          for (int i = 0; i < 3; i++) {
            var q = (s.t * 1.8 + (double)i / 3) % 1;
            l.fillRect(Round(x0 + (x1 - x0) * q), Round(y0 + (y1 - y0) * q), 1, 1);
          }
          l.globalCompositeOperation = "source-over";
        }
        // Горнодув's jet of flame: a tongue of fire out from his nozzle along the sweep's angle, widest at its middle, a hot
        // yellow core, ragged red edges flickering; embers left hanging behind it in the swept fan
        static readonly string[] JET_COLS = { "#a8240f", "#f0641c", "#ffb43a", "#fff4c4" };
        static void drawJet(Game s, Hazard z, Func<double, double> X, Func<double, double> Y)
        {
          var J = ENEMIES[z.by].jet; var cx = X(z.x); var cy = Y(z.y); var L = J.len * PPU; var S0 = J.start * PPU; var ux = Cos(z.a); var uy = Sin(z.a);
          if (cx < -L || cy < -L || cx > W + L || cy > H + L) return;
          var fl = Floor(s.t * 30); var on = Min(1, z.t / 0.08);
          l.globalCompositeOperation = "lighter";
          for (int i = 1; i <= 3; i++) glow(cx + ux * L * i / 3.6, cy + uy * L * i / 3.6, 9 + i * 2, "rgba(255,140,50,A)", 0.32 * on);
          l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 9; i++) {   // embers hanging in the fan behind the jet
            var q = (i * 0.618 + z.seed + fl * 0.031) % 1; var ang = z.a - z.dir * (0.04 + i * 0.03); var rr = S0 + (L - S0) * q;
            l.globalAlpha = 1 - i / 9.0; l.fillStyle = T(i % 2) ? "#ffb43a" : "#e2461e";
            l.fillRect(Round(cx + Cos(ang) * rr), Round(cy + Sin(ang) * rr - i * 0.6), 1, 1);
          }
          l.globalAlpha = 1;
          var reach = S0 + (L - S0) * on;
          for (int pass = 0; pass < 4; pass++) {   // the flame in four layers, dark edge first, white-hot core last
            l.fillStyle = JET_COLS[pass];
            for (double d = S0; d <= reach; d += 1.5) {
              var q = (d - S0) / (L - S0); var w = 0.8 + q * 2.8 - pass * (0.7 + q * 0.5);
              if (w < 0 || (pass == 3 && q > 0.55) || (pass == 2 && q > 0.85)) continue;
              if (q > 0.78 && (fl + Round(d * 0.7)) % 3 == 0) continue;   // the ragged tip
              var j = Sin(d * 0.9 + fl * 2.3) * q * 1.8; var px = Round(cx + ux * d - uy * j); var py = Round(cy + uy * d + ux * j); var r = Round(w);
              l.fillRect(px - r, py - r, r * 2 + 1, r * 2 + 1);
            }
          }
          for (int i = 0; i < 3; i++) {   // smoke rolling off the tip
            var q = (s.t * 2.2 + i / 3.0) % 1; var tx = cx + ux * (L + q * 6); var ty = cy + uy * (L + q * 6) - q * 8;
            l.globalAlpha = (1 - q) * 0.6 * on; l.fillStyle = "#5a4e48";
            l.fillRect(Round(tx + (i - 1) * 2), Round(ty), 2, 2);
          }
          l.globalAlpha = 1;
        }
        // Саранча: the band on the ground under the lane of a heap about to rise (and what is left of it while the swarm flies)
        static void plagueLane(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var P = s.plague; var K = ENEMIES["locust"].plague; bool stir = P.st == "stir"; double k = stir ? 1 - P.t / K.stir : 1, len = (stir ? P.len : P.t * K.fly) * PPU, hw = (K.wide + 3) * PPU;
          double cx = X(P.x), cy = Y(P.y) + 5, ux = P.ux, uy = P.uy;
          if (len < 4) return;
          l.fillStyle = "rgba(150,40,16," + (stir ? 0.1 + 0.16 * k : 0.12).toFixed(3) + ")";
          l.beginPath(); l.moveTo(cx - uy * hw, cy + ux * hw); l.lineTo(cx + ux * len - uy * hw, cy + uy * len + ux * hw); l.lineTo(cx + ux * len + uy * hw, cy + uy * len - ux * hw); l.lineTo(cx + uy * hw, cy - ux * hw); l.closePath(); l.fill();
          if (!stir) return;
          double run = s.t * (P.t <= K.@lock ? 90 : 34) % 22;
          for (double r = 14 + run; r < len; r += 22) {   // chevrons, pointing the way it will go
            double q = Min(1, Min((r - 10) / 20, (len - r) / 24)) * (0.3 + 0.5 * k); string c = P.t <= K.@lock ? "255,214,130" : "255,140,70";
            foreach (var (o, col) in new[] { (1, "rgba(40,14,10," + (q * 0.7).toFixed(3) + ")"), (0, "rgba(" + c + "," + q.toFixed(3) + ")") }) {
              l.fillStyle = col;
              for (int i = -7; i <= 7; i++) { double b = r - Abs(i) * 0.8; l.fillRect(Round(cx + ux * b - uy * i) - 1, Round(cy + uy * b + ux * i) - 1 + o, 2, 2); }
            }
          }
        }
        // ...and the haze of small fry round the big ones: a cloud of dark specks that gathers over the heap and flies with it
        static void plagueCloud(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var P = s.plague; var K = ENEMIES["locust"].plague; bool fly = P.st == "fly", ice = s.freezeT > 0; double k = fly ? 1 : Max(0, 1 - P.t / (K.stir * 0.7)), n = Round(k * (10 + P.n * 3)), t = ice ? 0 : s.t;
          for (int i = 0; i < n; i++) {
            double a = t * (2.2 + hash(i, 3) * 2.6) * (i % 2 != 0 ? 1 : -1) + hash(i, 5) * 6.28, R = (5 + hash(i, 7) * (K.wide + 7)) * PPU, back = fly ? hash(i, 11) * 26 : 0;
            double x = Round(X(P.x) + Cos(a) * R - P.ux * back), y = Round(Y(P.y) - (fly ? 13 : 4 + k * 9) + Sin(a) * R * 0.6 - P.uy * back + Sin(t * 13 + i) * 2);
            l.fillStyle = "#1a0c12"; l.fillRect(x - 1, y, 3, 1); l.fillStyle = Floor(t * 20 + i) % 2 != 0 ? "#e8b85a" : "#7a3e1c"; l.fillRect(x - 1 + i % 2, y - 1, 2, 1);
          }
        }
        // Жница's sickle flying its loop: a faint streak along the way it came, its shadow on the ground, the sickle spinning
        static void drawSerp(Game s, Hazard z, Func<double, double> X, Func<double, double> Y)
        {
          double cx = X(z.x), cy = Y(z.y);
          if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) return;
          var Tt = ENEMIES[z.by].toss; double u = Min(1, z.t / z.life);
          for (int i = 1; i <= 8; i++) {   // the air it cut through
            var (px, py) = serpAt(z.ox, z.oy, z.ax, z.ay, z.side, Tt.wide, z.ex, z.ey, Max(0, u - i * 0.014));
            l.fillStyle = ("rgba(236,240,255," + ((0.5 - i * 0.055).toFixed(3)) + ")"); l.fillRect(Round(X(px)) - 1, Round(Y(py)) - 1, 2, 2);
          }
          pxEllipse(l, cx, cy + 7, 3, 1, "rgba(10,6,14,0.35)");
          double q = Floor(s.t * 20) % 4, a0 = s.t * 20 * z.side;
          l.strokeStyle = "rgba(230,236,255,0.4)"; l.lineWidth = 1;   // the blur of its whirl
          l.beginPath(); l.arc(cx, cy, 8, a0, a0 + PI * 1.2); l.stroke();
          spr("serp", z.side > 0 ? q : 3 - q, cx, cy, false, false);
        }
        // Самострельщик's quarrel: a pale rush of air behind, a thick dark shaft, red fletching, an iron head with a bright tip
        static void drawQuarrel(Game s, Hazard z, Func<double, double> X, Func<double, double> Y)
        {
          var x = X(z.x); var y = Y(z.y); var v = Or(Hypot(z.vx, z.vy), 1); var dx = z.vx / v; var dy = z.vy / v; double back = Min(30, Hypot(z.x - z.ox, z.y - z.oy) * PPU);
          if (x < -40 || y < -40 || x > W + 40 || y > H + 40) return;
          for (int i = 18; i < back + 12; i++) {   // the air it tore through
            var a = 0.5 * (1 - (double)(i - 18) / 24);
            if (a <= 0) break;
            l.fillStyle = ("rgba(255,244,220," + (a.toFixed(3)) + ")");
            l.fillRect(Round(x - dx * i), Round(y - dy * i), 1, 1); l.fillRect(Round(x - dx * i - dy), Round(y - dy * i + dx), 1, 1);
          }
          for (int i = 0; i <= 18; i++) {
            double px = Round(x - dx * i); double py = Round(y - dy * i);
            if (i < 4) {   // the iron head, broad at its back
              l.fillStyle = i == 0 ? "#ffffff" : "#d6deef"; l.fillRect(px, py, 1, 1); l.fillStyle = "#8c98b8"; l.fillRect(Round(px - dy), Round(py + dx), 1, 1);
              if (i == 3) { l.fillStyle = "#5e6a8c"; l.fillRect(Round(px + dy), Round(py - dx), 1, 1); l.fillRect(Round(px - dy * 2), Round(py + dx * 2), 1, 1); }
              continue;
            }
            l.fillStyle = i < 14 ? "#2e1c10" : "#c83a2e"; l.fillRect(px, py, 1, 1);
            l.fillStyle = i < 14 ? "#8a5a30" : "#ff7a5a"; l.fillRect(Round(px - dy), Round(py + dx), 1, 1);   // two pixels thick
            if (i >= 14) { l.fillStyle = "#f0e6d0"; l.fillRect(Round(px + dy * 1.6), Round(py - dx * 1.6), 1, 1); l.fillRect(Round(px - dy * 2.6), Round(py + dx * 2.6), 1, 1); }
          }
        }
        static void drawQuill(double x, double y, double vx, double vy)
        {   // a hedgehog's quill: a bright point and a dark shaft two pixels thick, a faint streak behind
          var v = Or(Hypot(vx, vy), 1); var dx = vx / v; var dy = vy / v;
          for (int i = 0; i <= 8; i++) {
            var w = i < 6 ? 2 : 1;
            l.fillStyle = i < 2 ? "#fff4dc" : i < 3 ? "#cdb894" : i < 6 ? "#3e2b1d" : "rgba(255,236,200,0.3)";
            l.fillRect(Round(x - dx * i) - (w > 1 ? 1 : 0), Round(y - dy * i) - (w > 1 ? 1 : 0), w, w);
          }
        }
        static void onDeath(Fx f)
        {
          var kind = Or(f.how, Or(DEATH_KIND[f.sprite], ENEMIES.Has(f.sprite) ? "stain" : "debris"));
          if (kind == "sink" || kind == "fade") return;   // these keep the old squash
          var sp = SP[f.sprite][0]; var ek = f.elite ? eliteScale(f.sprite) : 1; var big = sp.w > 32 || ek > 1; var feet = f.y + sp.h * ek / 2 / PPU - 1; double seed = ToInt32(Floor(f.x * 13)) ^ ToInt32(Floor(f.y * 7));
          if (kind == "spirit") { bits.Add(new DeathBit { ghost = true, name = f.sprite, flip = f.flip, zs = ek, x = f.x, y = f.y, t = 0, life = big ? 1.1 : 0.7 }); return; }
          if (bits.Count < 460) {
            var C = chunksOf(f.sprite); var step = bits.Count > 280 ? 2 : 1; var pow = big ? 1.5 : 1;   // a crowded screen gets half the chunks
            // an elite is drawn bigger (crowned), so it breaks into bigger chunks over its whole size, not a small foe's
            for (int i = 0; i < C.list.Count; i++) { var c = C.list[i];
              if (T(i % step)) continue;
              var r1 = hash(i * 7 + 1, seed); var r2 = hash(i * 11 + 3, seed + 1); var r3 = hash(i + 5, seed + 2);
              var ox = (c[0] + c[2] / 2 - C.w / 2) * (f.flip ? -1 : 1) * ek; var oy = (c[1] + c[3] / 2 - C.h / 2) * ek;   // art pixels from the centre
              bits.Add(new DeathBit { name = f.sprite, flip = f.flip, c = c, zs = ek, x = f.x + ox / PPU, y = f.y + oy / PPU, vx = (ox * 1.1 + (r1 - 0.5) * 22) * pow, vy = (oy * 0.7 - 28 - r2 * 34) * pow, z = feet + (r3 - 0.5) * 4, t = 0, life = (big ? 1.6 : 0.85) + r3 * 0.4 });
            }
          }
          if (kind == "debris" || f.apart) return;   // (a knight whose helmet rolled aside: helmLie draws his plates)
          marks.Add(new DeathMark { kind = kind, x = f.x, y = feet, t = 0, life = kind == "bones" || kind == "rust" || kind == "rubble" ? 4.5 : 3, col = ENEMY_BLOOD.TryGetValue(f.sprite, out var bc) ? bc : "#c8c0b0", seed = hash(seed, 9), big = big });
          if (marks.Count > 80) marks.RemoveAt(0);
        }
        // a spinning blade (axe, sickle) in eighth turns, with two faint ghosts a turn-step behind it: the whirl reads as a blur
        // of motion rather than a picture jumping between angles. The ghosts trail back along its flight a little too
        static void whirled(double x, double y, Shot p, HtmlCanvas img, double w, double h)
        {   // x, y: where it is on screen
          var st = PI / 4; double a = Round(p.rot / st) * st; var dir = p.spin < 0 ? -1 : 1;
          for (int k = 2; k >= 1; k--) {
            l.globalAlpha = k == 1 ? 0.4 : 0.17;
            l.save(); l.translate(Round(x - p.vx * 0.006 * k * PPU), Round(y - p.vy * 0.006 * k * PPU)); l.rotate(a - dir * st * k);
            l.drawImage(img, -Floor(w / 2), -Floor(h / 2)); l.restore();
          }
          l.globalAlpha = 1;
          l.save(); l.translate(x, y); l.rotate(a); l.drawImage(img, -Floor(w / 2), -Floor(h / 2)); l.restore();
        }
        static void stepDeaths(Game s, double fdt)
        {
          if (deathGame != s) { deathGame = s; bits = new List<DeathBit>(); marks = new List<DeathMark>(); deathT = s.t; }
          for (var (l_f, i_f) = (s.fx, 0); i_f < l_f.Count; i_f++) { var f = l_f[i_f]; if (f.type == "die" && !f.seen) { f.seen = true; onDeath(f); } }
          var dt = s.over ? fdt * 0.5 : Max(0, Min(0.1, s.t - deathT));   // freezes with the game; slow during the last fall
          deathT = s.t;
          if (!T(dt)) return;
          for (var (l_b, i_b) = (bits, 0); i_b < l_b.Count; i_b++) { var b = l_b[i_b];
            b.t += dt;
            if (b.ghost || b.rest) continue;
            b.vy += 230 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
            if (b.y >= b.z && b.vy > 0) {   // hits the ground: bounces lower each time, then lies still
              b.y = b.z; b.vy *= -0.32; b.vx *= 0.5;
              if (Abs(b.vy) < 14) b.rest = true;
            }
          }
          bits = bits.FindAll(b => b.t < b.life);
          for (var (l_m, i_m) = (marks, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m]; m.t += dt; }
          marks = marks.FindAll(m => m.t < m.life);
        }
        static List<List<double[]>> quakeLines(Fx f)
        {   // the cracks one hammer blow leaves: five jagged lines out from the middle
          double seed = ToInt32(Floor(f.x * 7)) ^ ToInt32(Floor(f.y * 13)); var @out = new List<List<double[]>>();
          for (int i = 0; i < 5; i++) {
            var a = f.a + ((double)i / 5) * PI * 2 + (hash(i, seed) - 0.5) * 0.8; var len = f.r * PPU * (0.55 + hash(i + 9, seed) * 0.45); var pts = new List<double[]> { new double[] { 0, 0 } };
            for (int k = 1; k <= 4; k++) { var q = (double)k / 4; var j = (hash(i * 5 + k, seed + 3) - 0.5) * 4; pts.Add(new double[] { Cos(a) * len * q - Sin(a) * j, (Sin(a) * len * q + Cos(a) * j) * 0.7 }); }
            @out.Add(pts);
          }
          return @out;
        }
        static void drawQuakes(Func<double, double> X, Func<double, double> Y, Game s)
        {   // Боевой молот: the ground cracks where it lands, then the cracks fade
          for (var (l_f, i_f) = (s.fx, 0); i_f < l_f.Count; i_f++) { var f = l_f[i_f];
            if (f.type != "quake") continue;
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 4;
            if (f.lines == null) f.lines = quakeLines(f);
            l.globalAlpha = Min(1, (1 - k) * 2);
            foreach (var (col, wdt) in f.big ? new (string, double)[] { ("#140c0a", 3), (k < 0.6 ? "#ff7a24" : "#6e2a14", 1) } : new (string, double)[] { ("#1a1614", 2) }) {
              l.strokeStyle = col; l.lineWidth = wdt; l.beginPath();
              for (var (l_pts, i_pts) = (f.lines, 0); i_pts < l_pts.Count; i_pts++) { var pts = l_pts[i_pts]; for (int i = 0; i < pts.Count; i++) { double x = pts[i][0], y = pts[i][1]; if (i > 0) l.lineTo(Round(cx + x) + 0.5, Round(cy + y) + 0.5); else l.moveTo(cx + 0.5, cy + 0.5); } }
              l.stroke();
            }
            l.globalAlpha = 1;
          }
        }
        static void drawHammer(Func<double, double> X, Func<double, double> Y, Game s, Hero h, double sx, double sy)
        {   // the hammer raised over the hero's head, then down on the ground
          for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w];
            var sw = w.hswing;
            if (sw == null || WEAPONS[w.id].kind != "hammer") continue;
            var sp = SP[w.id == "quake" ? "hammerBig" : "hammer"][0]; var side = Cos(sw.a) >= 0 ? 1 : -1; double wu = 0.22;
            double strike = Atan2(Sin(sw.a) * 0.8, Cos(sw.a)) + PI / 2;
            double th = double.NaN; double a = 1;
            if (sw.t < wu) th = -side * (0.25 + 1.0 * sw.t / wu);   // tipping back over the shoulder
            else { th = strike; a = Min(1, (0.42 - sw.t) / 0.1); }
            th = Round(th / (PI / 8)) * (PI / 8);
            var px = sx + side * 4; var py = sy + 2;
            if (sw.t >= wu && sw.t < wu + 0.07) {   // the swing's white trail
              l.globalAlpha = 0.5; l.strokeStyle = "#ffffff"; l.lineWidth = 2; l.beginPath();
              var r0 = sp.h - 3; var a0 = -PI / 2 - side * 1.25; var a1 = strike - PI / 2;
              l.arc(px, py, r0, Min(a0, a1), Max(a0, a1)); l.stroke(); l.globalAlpha = 1;
            }
            l.globalAlpha = Max(0, a);
            l.save(); l.translate(px, py); l.rotate(th); l.drawImage(side < 0 ? sp.f : sp.n, -Floor((double)sp.w / 2), -sp.h + 2); l.restore();
            l.globalAlpha = 1;
          }
        }
        static void drawMarks(Func<double, double> X, Func<double, double> Y, Game s)
        {   // what the dead leave on the ground
          for (var (l_m, i_m) = (marks, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m];
            var sx = X(m.x); var sy = Y(m.y); double a = Min(1, (m.life - m.t) / 1, m.t / 0.12); var sc = m.big ? 2 : 1;
            if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) continue;
            l.globalAlpha = a;
            if (m.kind == "bones") spr("bones", 0, sx, sy - 1, m.seed > 0.5);
            else if (m.kind == "splat") {
              pxEllipse(l, sx, sy, (6 + m.seed * 3) * sc, 2.4 * sc, m.col, m.seed);
              l.fillStyle = m.col;
              for (int i = 0; i < 4; i++) { var q = hash(i, Floor(m.seed * 999)); l.fillRect(Round(sx + (q - 0.5) * 22 * sc), Round(sy + (hash(i, 7) - 0.5) * 8), 1 + (i % 2), 1); }
            } else if (m.kind == "scorch") {
              pxEllipse(l, sx, sy, 7 * sc, 2.6 * sc, "rgba(24,14,12,0.55)", m.seed);
              if (m.t < 1.6) for (int i = 0; i < 3; i++) {
                l.fillStyle = T((Floor(s.t * 8) + i) % 3) ? "#ff7a24" : "#ffe890";
                l.fillRect(Round(sx + (hash(i, Floor(m.seed * 999)) - 0.5) * 10 * sc), Round(sy + (hash(i, 3) - 0.5) * 3), 1, 1);
              }
            } else if (m.kind == "frost") {
              pxEllipse(l, sx, sy, 6 * sc, 2.2 * sc, "rgba(190,230,255,0.55)", m.seed);
              l.fillStyle = "#ffffff";
              for (int i = 0; i < 3; i++) l.fillRect(Round(sx + (hash(i, Floor(m.seed * 999)) - 0.5) * 12 * sc), Round(sy - 1 + (hash(i, 5) - 0.5) * 3), 1, 2);
            } else if (m.kind == "sand") {   // a whirl dropping its grit: a low heap of sand and a few grains round it
              pxEllipse(l, sx, sy, 5 * sc, 1.8 * sc, "rgba(150,110,62,0.6)", m.seed);
              pxEllipse(l, sx - sc, sy - 1, 3 * sc, 1.2 * sc, "rgba(226,196,138,0.75)", m.seed);
              l.fillStyle = "#d8b878";
              for (int i = 0; i < 5; i++) l.fillRect(Round(sx + (hash(i, Floor(m.seed * 999)) - 0.5) * 16 * sc), Round(sy + (hash(i, 13) - 0.5) * 5), 1, 1);
            } else if (m.kind == "rust") {   // empty plate falls apart: rust flakes and a dented helm
              pxEllipse(l, sx, sy, 7 * sc, 2.4 * sc, "rgba(60,34,22,0.5)", m.seed);
              for (int i = 0; i < 6; i++) {
                var q = hash(i, Floor(m.seed * 999));
                l.fillStyle = T(i % 3) ? "#6c4029" : "#93613d";
                l.fillRect(Round(sx + (q - 0.5) * 16 * sc), Round(sy + (hash(i, 11) - 0.5) * 4 * sc), 1 + (i % 2), 1);
              }
              if (!m.big) {
                double hx = Round(sx + (m.seed - 0.5) * 6);
                pxEllipse(l, hx, sy - 1, 3, 2, "#6c4029"); l.fillStyle = "#93613d"; l.fillRect(hx - 2, sy - 3, 3, 1);
                l.fillStyle = "#22130e"; l.fillRect(hx - 1, sy - 1, 3, 1);   // the visor slit
              }
            } else if (m.kind == "rubble") { castleHeap(m, sx, sy, sc);   // Каменная тура
            } else {   // a small stain in the foe's colour
              l.globalAlpha = a * 0.55;
              pxEllipse(l, sx, sy, (3 + m.seed * 2) * sc, 1.4 * sc, m.col, m.seed);
              l.fillStyle = m.col; l.fillRect(Round(sx + 5 * sc), Round(sy), 1, 1); l.fillRect(Round(sx - 6 * sc), Round(sy + 1), 1, 1);
            }
          }
          l.globalAlpha = 1;
        }
        static void drawBits(Func<double, double> X, Func<double, double> Y)
        {   // flying chunks and rising spirits
          for (var (l_b, i_b) = (bits, 0); i_b < l_b.Count; i_b++) { var b = l_b[i_b];
            double a = Min(1, (b.life - b.t) / 0.35);
            if (b.ghost) {
              var gp = SP[b.name][0]; var k = b.t / b.life; var z = Or(b.zs, 1); double dw = Max(1, Round(gp.w * z * (1 - k * 0.55))); double dh = Round(gp.h * z * (1 + k * 0.9));
              var gx = X(b.x); var gy = Y(b.y) - Round(k * 14);
              l.globalCompositeOperation = "lighter";
              glow(gx, gy, gp.w * 0.7, "rgba(160,220,255,A)", 0.35 * (1 - k));
              l.globalCompositeOperation = "source-over";
              l.globalAlpha = 0.85 * (1 - k);
              l.drawImage(b.flip ? gp.f : gp.n, gx - Floor(dw / 2), gy + Floor((double)gp.h / 2) - dh, dw, dh);
              continue;
            }
            var sp = SP[b.name][0]; var c = b.c; var sx = X(b.x); var sy = Y(b.y);
            if (sx < -10 || sy < -10 || sx > W + 10 || sy > H + 10) continue;
            l.globalAlpha = a;
            var cw = Round(c[2] * (Or(b.zs, 1))); var ch = Round(c[3] * (Or(b.zs, 1)));   // an elite's chunks are as big as it was drawn
            l.drawImage(b.flip ? sp.f : sp.n, b.flip ? sp.w - c[0] - c[2] : c[0], c[1], c[2], c[3], sx - (ToInt32(cw) >> 1), sy - (ToInt32(ch) >> 1), cw, ch);
          }
          l.globalAlpha = 1;
        }

        // ground tile per map (MAPS[id].look): a base colour with layered blades/flakes and a few specks
        static HtmlCanvas groundTile(/*?*/ MapDefLook look)
        {
          var tile = new HtmlCanvas(); tile.width = tile.height = 96;
          var t = tile.getContext("2d"); var rng = makeRng(7);
          t.fillStyle = look.ground; t.fillRect(0, 0, 96, 96);
          foreach (var (col, n) in look.blades) {
            t.fillStyle = col;
            for (int i = 0; i < n; i++) {
              double x = Floor(rng() * 96); double y = Floor(rng() * 96); var hgt = 1 + Floor(rng() * 3);
              if (look.grain == "ripple") {   // sand: short flat strokes, the odd one bent, like ripples the wind combed
                t.fillRect(x, y, hgt + 1, 1);
                if (rng() < 0.3) t.fillRect(x + hgt + 1, y - 1, 2, 1);
                continue;
              }
              t.fillRect(x, y, 1, hgt);
              if (rng() < 0.3) t.fillRect(x + 1, y + 1, 1, hgt);
            }
          }
          t.fillStyle = look.specks;
          for (int i = 0; i < 8; i++) t.fillRect(Floor(rng() * 96), Floor(rng() * 96), 1, 1);
          return tile;
        }
        static Ground ground(string id)
        {
          if (!GROUNDS.TryGetValue(id, out var g)) { var look = MAPS[id].look; var tile = groundTile(look); GROUNDS[id] = g = new Ground { tile = tile, pat = l.createPattern(tile, "repeat"), look = look }; }
          return g;
        }

        static double hash(double x, double y)
        {
          double h = (double)Imul(x, 374761393) + Imul(y, 668265263);
          int g = Imul(ToInt32(h) ^ (int)(ToUint32(h) >> 13), 1274126177);
          return (double)unchecked((uint)(g ^ (int)((uint)g >> 16))) / 4294967296;
        }
        // Испытание «Тесный круг»: the dusk outside the ring (a violet murk with a hole where the ring is), its edge (a dark
        // band, a creeping dashed rim, mist curling off it outward), the next ring while it is shown or closing (a pale pulsing
        // dashed line), and for a hero outside: violet edges throbbing and chevrons at his feet pointing back in
        static void closingRing(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var cx = X(s.closeX); var cy = Y(s.closeY); var R = s.closeR * PPU; var t = s.t; var N = closeRing(s.t).next;
          l.fillStyle = "rgba(26,8,44,0.42)";
          l.beginPath(); l.rect(0, 0, W, H); l.arc(cx, cy, R, 0, PI * 2, true); l.fill();
          l.strokeStyle = "rgba(40,10,60,0.45)"; l.lineWidth = 7;
          l.beginPath(); l.arc(cx, cy, R + 3, 0, PI * 2); l.stroke();
          l.setLineDash(new double[] { 7, 5 }); l.lineDashOffset = -t * 9; l.lineWidth = 2;
          l.strokeStyle = ("rgba(200,140,255," + ((0.65 + 0.2 * Sin(t * 3)).toFixed(3)) + ")");
          l.beginPath(); l.arc(cx, cy, R, 0, PI * 2); l.stroke();
          l.setLineDash(new double[] {  });
          double n = Min(240, Ceil(R * PI * 2 / 16));
          for (int i = 0; i < n; i++) {   // mist curling off the rim, outward, only where it is on screen
            var a = i / n * PI * 2 + t * 0.03; double ca = Cos(a); double sa = Sin(a);
            var ex = cx + ca * R; var ey = cy + sa * R;
            if (ex < -20 || ey < -20 || ex > W + 20 || ey > H + 20) continue;
            var q = (t * 0.45 + hash(i, 77)) % 1; var d = R + 2 + q * 16;
            l.fillStyle = ("rgba(165,105,225," + ((0.5 * (1 - q)).toFixed(3)) + ")");
            l.fillRect(Round(cx + ca * d + Sin(t * 2 + i) * 1.5), Round(cy + sa * d), T(i % 3) ? 2 : 3, T(i % 3) ? 1 : 2);
          }
          if (T(N) && N.r * PPU < R - 1) {   // where the dusk will stand: shown first, then the rim closes onto it
            var pa = 0.55 + 0.3 * Sin(t * (N.warn ? 7 : 4));
            l.setLineDash(new double[] { 4, 5 }); l.lineDashOffset = t * 6;
            foreach (var (c, lw, k) in new (string, double, double)[] { ("40,10,60", 3, 0.6), ("255,236,255", 1, 1) }) {   // a dark under-stroke, else lost on pale ground
              l.strokeStyle = ("rgba(" + (c) + "," + ((pa * k).toFixed(3)) + ")"); l.lineWidth = lw;
              l.beginPath(); l.arc(cx, cy, N.r * PPU, 0, PI * 2); l.stroke();
            }
            l.setLineDash(new double[] {  }); l.lineWidth = 1;
          }
          if (s.closeOut) {   // outside: the screen's edges throb violet, chevrons at his feet point back into the ring
            var q = 0.5 + 0.5 * Sin(t * 9);
            l.fillStyle = ("rgba(170,70,230," + ((0.18 + 0.22 * q).toFixed(3)) + ")");
            l.fillRect(0, 0, W, 4); l.fillRect(0, H - 4, W, 4); l.fillRect(0, 0, 4, H); l.fillRect(W - 4, 0, 4, H);
            var hx = X(s.hero.x); var hy = Y(s.hero.y); var dx = cx - hx; var dy = cy - hy; var dl = Or(Hypot(dx, dy), 1); var ux = dx / dl; var uy = dy / dl;
            l.lineWidth = 2;
            for (int j = 0; j < 3; j++) {
              var o = 14 + j * 6 + ((t * 18) % 6); var px = hx + ux * o; var py = hy + 4 + uy * o; var al = 0.9 - j * 0.25;
              foreach (var (c, lw) in new (string, double)[] { ("30,8,50", 4), ("225,180,255", 2) }) {
                l.strokeStyle = ("rgba(" + (c) + "," + (al.toFixed(2)) + ")"); l.lineWidth = lw;
                l.beginPath(); l.moveTo(px - ux * 3 - uy * 4, py - uy * 3 + ux * 4); l.lineTo(px, py); l.lineTo(px - ux * 3 + uy * 4, py - uy * 3 - ux * 4); l.stroke();
              }
            }
            l.lineWidth = 1;
          }
        }
        // Ледяная ворожея's hex: a six-spoked snowflake of radius r turned by a, side ticks once it is big enough
        static void snowflake(double cx, double cy, double r, double a, double alpha = 1)
        {
          foreach (var (c, lw) in new (string, double)[] { ("30,60,110", 3), ("232,251,255", 1) }) { snowSpokes(cx, cy, r, a, ("rgba(" + (c) + "," + ((alpha * (lw > 1 ? 0.55 : 1)).toFixed(3)) + ")"), lw); }
        }
        static void snowSpokes(double cx, double cy, double r, double a, string col, double lw)
        {
          l.strokeStyle = col; l.lineWidth = lw;
          l.beginPath();
          for (int i = 0; i < 6; i++) {
            double c = Cos(a + i * PI / 3); double sn = Sin(a + i * PI / 3);
            l.moveTo(cx + 0.5, cy + 0.5); l.lineTo(cx + 0.5 + c * r, cy + 0.5 + sn * r);
            if (r >= 3.5) {
              var mx = cx + 0.5 + c * r * 0.6; var my = cy + 0.5 + sn * r * 0.6; var t = r * 0.3;
              l.moveTo(mx, my); l.lineTo(mx + Cos(a + i * PI / 3 + 0.8) * t, my + Sin(a + i * PI / 3 + 0.8) * t);
              l.moveTo(mx, my); l.lineTo(mx + Cos(a + i * PI / 3 - 0.8) * t, my + Sin(a + i * PI / 3 - 0.8) * t);
            }
          }
          l.stroke();
        }


        static readonly JsMap<string> PROP_GLOW = new JsMap<string> { ["lantern"] = "255,180,90", ["icelamp"] = "140,210,255", ["brazier"] = "255,130,50", ["bogLamp"] = "170,240,110", ["censer"] = "255,170,70" };   // warm or cold flame of each lantern
        static readonly double[] CRIMSON = { 64, 4, 26 };   // night colour of Вечная ночь

        // frozen enemies (Ледяная печать) are drawn through an icy tint, made once per frame image
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> iceCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static HtmlCanvas icy(HtmlCanvas img)
        {
          if (!iceCache.TryGetValue(img, out var c)) {
            c = new HtmlCanvas(); c.width = img.width; c.height = img.height;
            var g = c.getContext("2d");
            g.drawImage(img, 0, 0);
            g.globalCompositeOperation = "source-atop";
            g.fillStyle = "rgba(150,215,255,0.6)"; g.fillRect(0, 0, c.width, c.height);
            g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(0, 0, c.width, Ceil(c.height * 0.3));
            iceCache[img] = c;
          }
          return c;
        }

        // Восковая кукла: a foe of the pricked kind goes waxen a moment (cached per image)
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> waxCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static HtmlCanvas waxy(HtmlCanvas img)
        {
          if (!waxCache.TryGetValue(img, out var c)) {
            c = new HtmlCanvas(); c.width = img.width; c.height = img.height;
            var g = c.getContext("2d");
            g.drawImage(img, 0, 0);
            g.globalCompositeOperation = "source-atop";
            g.fillStyle = "rgba(255,212,130,0.6)"; g.fillRect(0, 0, c.width, c.height);
            g.fillStyle = "rgba(255,248,222,0.45)"; g.fillRect(0, 0, c.width, Ceil(c.height * 0.35));
            waxCache[img] = c;
          }
          return c;
        }

        // Морок: the hero's double, his sprite washed lilac (cached per image)
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> hazeCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static HtmlCanvas hazy(HtmlCanvas img)
        {
          if (!hazeCache.TryGetValue(img, out var c)) {
            c = new HtmlCanvas(); c.width = img.width; c.height = img.height;
            var g = c.getContext("2d");
            g.drawImage(img, 0, 0);
            g.globalCompositeOperation = "source-atop";
            g.fillStyle = "rgba(196,140,255,0.55)"; g.fillRect(0, 0, c.width, c.height);
            g.fillStyle = "rgba(255,230,255,0.35)"; g.fillRect(0, 0, c.width, Ceil(c.height * 0.25));
            hazeCache[img] = c;
          }
          return c;
        }
        // drawn two rows at a time, each pair swaying a pixel as air over a fire; `spread` tears the rows apart sideways (it bursts)
        static void hazeDraw(HtmlCanvas img, double x, double y, double t, double amp, double spread, double alpha)
        {
          double x0 = Round(x - (double)img.width / 2); double y0 = Round(y - (double)img.height / 2);
          l.globalAlpha = alpha;
          for (int r = 0; r < img.height; r += 2) {
            var tear = T(spread) ? (T((r >> 1) % 2) ? 1 : -1) * spread * (0.5 + 0.5 * hash(r, 3)) : 0;
            l.drawImage(img, 0, r, img.width, 2, x0 + Round(Sin(t * 7 + r * 0.6) * amp + tear), y0 + r, img.width, 2);
          }
          l.globalAlpha = 1;
        }
        // Тень-спутница: the hero's own sprite gone dark violet-black, a shade of him
        // Созвездие: a thread of light, dotted pixels creeping from (x0, y0) to (x1, y1); `q` of it is drawn
        static void starThread(double x0, double y0, double x1, double y1, double q, double t, bool bright)
        {
          double n = Max(1, Round(Max(Abs(x1 - x0), Abs(y1 - y0)))), m = Round(n * q), run = Floor(t * 14);
          for (int i = 0; i <= m; i++) {
            var k = (((i - run) % 7) + 7) % 7;
            l.fillStyle = k == 0 ? "#ffffff" : k < 3 || bright ? "#a9cdff" : "#4a78d8";
            l.fillRect(Round(x0 + (x1 - x0) * i / n), Round(y0 + (y1 - y0) * i / n), 1, 1);
          }
        }
        // the threads on the ground from star to star, a pool of light under each; the full figure's outline runs round before it flares
        static void zodiacGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var Z = CONFIG.omen.zodiac; var z = s.zodiac; var S = z.stars; int n = S.Count;
          if (n == 0) return;
          l.globalCompositeOperation = "lighter";
          foreach (var p in S) glow(X(p.x), Y(p.y), 16, "rgba(90,140,255,A)", 0.5 * zodiacFade(s, p));
          l.globalCompositeOperation = "source-over";
          for (int i = 1; i < n; i++) {
            l.globalAlpha = 0.8 * zodiacFade(s, S[i - 1]);
            starThread(X(S[i - 1].x), Y(S[i - 1].y), X(S[i].x), Y(S[i].y), Min(1, (s.t - S[i].t) / 0.3), s.t, false);
          }
          if (T(z.shut)) {
            var H = zodiacHull(S); var k = Max(0, Min(1, 1 - (z.shut - s.t) / Z.close));
            l.globalAlpha = 0.16 * k; l.fillStyle = "#7fa4ff"; l.beginPath(); for (int i = 0; i < H.Count; i++) if (i > 0) l.lineTo(X(H[i].x), Y(H[i].y)); else l.moveTo(X(H[i].x), Y(H[i].y)); l.closePath(); l.fill();
            l.globalAlpha = 1;
            for (int i = 0; i < H.Count; i++) { var p = H[i]; var q = H[(i + 1) % H.Count]; starThread(X(p.x), Y(p.y), X(q.x), Y(q.y), k, s.t, true); }
          }
          l.globalAlpha = 1;
        }
        // a star blinks through its last three seconds
        static double zodiacFade(Game s, ZodStar p)
        {
          var left = CONFIG.omen.zodiac.life - (s.t - p.t);
          return T(s.zodiac.shut) || left > 3 ? 1 : T(Floor(left * 5) % 2) ? 0.35 : 0.9;
        }
        // the stars themselves hang over the crowd, dropping in from above
        static void zodiacStars(Game s, Func<double, double> X, Func<double, double> Y)
        {
          foreach (var p in s.zodiac.stars) {
            double a = s.t - p.t, x = Round(X(p.x)), y = Round(Y(p.y) - 14 - Max(0, 1 - a / 0.25) * 26 + Sin(s.t * 2.5 + p.x) * 1.2), f = zodiacFade(s, p);
            l.globalCompositeOperation = "lighter"; glow(x, y, 15, "rgba(120,170,255,A)", 0.8 * f); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 0.45 * f; l.fillStyle = "#a9cdff"; for (var j = y + 7; j < Y(p.y); j += 2) l.fillRect(x, j, 1, 1);
            l.globalAlpha = f; var sp = SP["zodStar"][(int)(Floor(s.t * 6 + p.t * 3) % 4)]; l.drawImage(sp.n, x - 8, y - 8);
          }
          l.globalAlpha = 1;
        }
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> umbraCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static HtmlCanvas umbral(HtmlCanvas img)
        {
          if (!umbraCache.TryGetValue(img, out var c)) {
            c = new HtmlCanvas(); c.width = img.width; c.height = img.height;
            var g = c.getContext("2d");
            g.drawImage(img, 0, 0);
            g.globalCompositeOperation = "source-atop";
            g.fillStyle = "#160a28"; g.fillRect(0, 0, c.width, c.height);
            g.fillStyle = "rgba(120,80,200,0.35)"; g.fillRect(0, 0, c.width, Ceil(c.height * 0.3));   // a dull violet sheen up top
            umbraCache[img] = c;
            var r = new HtmlCanvas(); r.width = img.width; r.height = img.height;   // and its rim: the same shape all violet
            var q = r.getContext("2d"); q.drawImage(img, 0, 0); q.globalCompositeOperation = "source-atop"; q.fillStyle = "#9a6cf0"; q.fillRect(0, 0, r.width, r.height);
            umbraCache[c] = r;
          }
          return c;
        }
        // Долгая тень: the hero's own sprite as a flat shadow on the rye, cool violet-black
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> shadeSilCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static HtmlCanvas shadeSil(HtmlCanvas img)
        {
          if (!shadeSilCache.TryGetValue(img, out var c)) {
            c = new HtmlCanvas(); c.width = img.width; c.height = img.height;
            var g = c.getContext("2d");
            g.drawImage(img, 0, 0);
            g.globalCompositeOperation = "source-atop";
            g.fillStyle = "#1a0e26"; g.fillRect(0, 0, c.width, c.height);
            shadeSilCache[img] = c;
          }
          return c;
        }
        // the hero's long shadow stretched away over the rye from his feet: the band it holds walkers in, faint, and his own
        // figure drawn long and flat along it; a dark pool with violet tendrils at the feet of each walker it holds
        static void longShade(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var S = shadeLine(s); var h = s.hero;
          if (S == null || S.L < 1 || h.fly != null || (s.shaft != null && s.shaft.ride != null)) return;
          double fx = X(h.x), fy = Y(h.y) + 12, len = S.L * PPU, ux = S.ux, uy = S.uy, px = -uy, py = ux;
          double w0 = S.w0 * PPU / 2, w1 = S.w1 * PPU / 2;
          l.fillStyle = "rgba(26,14,38," + (0.2 * S.k).toFixed(3) + ")";
          l.beginPath();
          l.moveTo(fx + px * w0, fy + py * w0); l.lineTo(fx + ux * len + px * w1, fy + uy * len + py * w1);
          l.lineTo(fx + ux * len - px * w1, fy + uy * len - py * w1); l.lineTo(fx - px * w0, fy - py * w0);
          l.closePath(); l.fill();
          var list = SP[heroSprite(s)]; var fr = h.moving ? Floor(s.t * 9) % 4 : 4 + Floor(s.t * 1.6) % 2; var sp = list[(int)(fr % list.Count)];
          l.save(); l.translate(fx, fy); l.rotate(Atan2(uy, ux) + PI / 2); l.scale(1.3, len / sp.h);
          l.globalAlpha = 0.55 * S.k; l.drawImage(shadeSil(h.facing < 0 ? sp.f : sp.n), -Floor((double)sp.w / 2), -sp.h);
          l.restore(); l.globalAlpha = 1;
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || !(e.lshadeT > 0)) continue;
            double ex = X(e.x), ey = Y(e.y + e.r * 0.6) + 2, k = Min(1, e.lshadeT / CONFIG.longshade.hold);
            if (ex < -20 || ey < -20 || ex > W + 20 || ey > H + 20) continue;
            double rx = Round(e.r * PPU * 0.8) + 3;
            pxEllipse(l, ex, ey, rx, 3, "rgba(20,10,32," + (0.6 * k).toFixed(3) + ")");
            l.strokeStyle = "rgba(160,110,240," + (0.75 * k).toFixed(3) + ")"; l.lineWidth = 1;   // a violet rim round the pool, out past its feet
            l.beginPath(); l.ellipse(ex, ey, rx + 1, 3.5, 0, 0, PI * 2); l.stroke();
            l.fillStyle = "rgba(150,100,230," + (0.8 * k).toFixed(3) + ")";
            for (int i = 0; i < 4; i++) {   // tendrils of the shadow curling up at the rim
              var q = (s.t * 1.6 + (double)i / 4 + e.phase) % 1; double x = Round(ex + (i < 2 ? -1 : 1) * (rx - (i % 2) * 2)); double hgt = 2 + Round(3 * Sin(q * PI));
              l.fillRect(x, ey - hgt, 1, hgt);
            }
          }
        }
        // the low sun's warm light coming in from the west while the shadows are long
        static CanvasGradient shadeGrad; static double shadeGradW = double.NaN;
        static void longshadeLight(Game s)
        {
          var S = shadeLine(s);
          if (S == null || S.k <= 0) return;
          if (shadeGrad == null || shadeGradW != W) {
            shadeGrad = l.createLinearGradient(0, 0, W, 0); shadeGradW = W;
            shadeGrad.addColorStop(0, "rgba(255,120,40,0.3)"); shadeGrad.addColorStop(0.6, "rgba(255,150,70,0.08)"); shadeGrad.addColorStop(1, "rgba(255,170,90,0)");
          }
          l.globalAlpha = S.k; l.fillStyle = shadeGrad; l.fillRect(0, 0, W, H); l.globalAlpha = 1;
        }
        // the shade walks the hero's way a second behind him: a dark pool at its feet, the figure itself half see-through, two
        // pale eyes, and wisps of dusk coming off it
        static void umbraShade(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var sh = umbraAt(s);
          if (!T(sh)) return;
          var sx = X(sh.x); var sy = Y(sh.y); var list = SP[heroSprite(s)];
          if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) return;
          var fr = sh.moving ? Floor((s.t - CONFIG.omen.umbra.lag) * 9) % 4 : 4 + Floor(s.t * 1.6) % 2; var sp = list[(int)(fr % list.Count)];
          pxEllipse(l, sx, sy + Round((double)sp.h / 2) - 1, 7, 2, "rgba(14,6,26,0.4)");
          l.globalCompositeOperation = "lighter";
          glow(sx, sy + 4, 13, "rgba(110,60,190,A)", 0.22 + 0.05 * Sin(s.t * 4));
          l.globalCompositeOperation = "source-over";
          var img = umbral(sh.flip ? sp.f : sp.n); double x0 = Round(sx - (double)sp.w / 2); double y0 = Round(sy - (double)sp.h / 2);
          l.globalAlpha = 0.4 + 0.1 * Sin(s.t * 5);   // a violet rim one pixel round it, so it shows on any ground
          foreach (var (dx, dy) in new (double, double)[] { (-1, 0), (1, 0), (0, -1), (0, 1) }) l.drawImage(umbraCache[img], x0 + dx, y0 + dy);
          l.globalAlpha = 0.78;
          l.drawImage(img, x0, y0);
          l.globalAlpha = 1;
          for (int i = 0; i < 4; i++) {   // wisps rising off it
            var q = (s.t * 0.8 + (double)i / 4) % 1; double x = Round(sx - 5 + i * 3.3 + Sin(s.t * 3 + i * 2) * 1.5); double y = Round(sy - (double)sp.h / 2 + 6 - q * 12);
            l.fillStyle = ("rgba(150,105,235," + ((0.55 * (1 - q)).toFixed(3)) + ")"); l.fillRect(x, y, 1, 2);
          }
        }
        static HtmlCanvas mirageImg(Game s, bool flip, double fr)
        {
          var list = SP[heroSprite(s)]; var sp = list[(int)(fr % list.Count)];
          return hazy(flip ? sp.f : sp.n);
        }
        // Летучая ступа: how many pixels up he is now: up with a bounce, bobbing on the air, down like a stone
        static double heroUp(Game s)
        {
          if (!Sim.inMortar(s)) return jstLift(s) + uzdLift(s) + emlLift(s);   // Призрачный турнир: in the saddle
          var M = CONFIG.props.mortar; var f = s.hero.fly; double a = Min(1, (s.t - f.t0) / M.up), b = Max(0, Min(1, (f.end - s.t) / M.down));
          double rise = a < 1 ? 1 - (1 - a) * (1 - a) + 0.18 * Sin(a * PI) : 1, k = rise * (1 - (1 - b) * (1 - b));
          return Round((M.lift * PPU + Sin(s.t * 3.1) * 2) * k);
        }
        // …on the ground beneath: his small shadow, and for the last `warn` s the green ring where it will come down, a second ring
        // closing in on it as the time runs out (`over`: once more, thin, over the crowd's heads)
        static void mortarRing(Game s, Func<double, double> X, Func<double, double> Y, bool over)
        {
          var M = CONFIG.props.mortar; var h = s.hero; double left = h.fly.end - s.t, cx = X(h.x), cy = Y(h.y) + 12;
          if (!over) shadow(cx, cy, Round(12 - 4 * Min(1, heroUp(s) / (M.lift * PPU))));
          if (left > M.warn) return;
          double k = 1 - Max(0, left) / M.warn, R = M.r * PPU, S = M.squash, fade = Min(1, (M.warn - left) / 0.25), beat = 0.5 + 0.5 * Sin(s.t * (8 + 10 * k));
          if (!over) {
            pxEllipse(l, cx, cy, R, R * S, $"rgba(90,230,110,{(fade * (0.08 + 0.12 * k)).toFixed(3)})");
            l.lineWidth = 3; l.strokeStyle = $"rgba(10,40,20,{(0.5 * fade).toFixed(3)})";
            l.beginPath(); l.ellipse(cx, cy, R, R * S, 0, 0, PI * 2); l.stroke();
          }
          l.lineWidth = 1; l.strokeStyle = $"rgba(170,255,150,{(fade * (over ? 0.35 : 0.65 + 0.35 * beat)).toFixed(3)})";
          l.beginPath(); l.ellipse(cx, cy, R, R * S, 0, 0, PI * 2); l.stroke();
          if (k < 1) {
            var q = R * (1 - k);
            l.strokeStyle = $"rgba(236,255,208,{(fade * (over ? 0.5 : 0.8)).toFixed(3)})";
            l.beginPath(); l.ellipse(cx, cy, q, q * S, 0, 0, PI * 2); l.stroke();
          }
          l.fillStyle = $"rgba(236,255,208,{(fade * (over ? 0.5 : 0.9)).toFixed(3)})";
          for (int i = 0; i < 12; i++) { var a = (double)i / 12 * PI * 2 + s.t * 0.8; l.fillRect(Round(cx + Cos(a) * R) - 1, Round(cy + Sin(a) * R * S) - 1, 2, 2); }
        }
        // the tub under him: green witch-fire streams from its foot, the besom sweeps behind (front = the near wall, over his legs)
        static void mortarTub(Game s, double sx, double sy, bool front)
        {
          var h = s.hero; var fl = h.facing < 0; double bx = sx, by = sy + 12;
          if (front) { spr("mortarTub", 1, bx, by, fl); return; }
          var down = h.fly.end - s.t < CONFIG.props.mortar.down;
          l.globalCompositeOperation = "lighter"; glow(bx, by + 12, 18, "rgba(110,255,130,A)", 0.4 + 0.1 * Sin(s.t * 17)); l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 14; i++) {
            double q = (s.t * 2.4 + (double)i / 14 * 3.7) % 1, side = Sin(i * 2.4) * (6 - 3 * q), dir = down ? -1 : 1;
            double x = bx + side - (h.moving ? h.dirX * q * 13 : 0), y = by + 11 + dir * q * 15 - (h.moving ? h.dirY * q * 6 : 0), r = q < 0.35 ? 3 : q < 0.7 ? 2 : 1;
            l.globalAlpha = 1 - q * q; l.fillStyle = q < 0.2 ? "#ecffd0" : q < 0.45 ? "#9ff58c" : q < 0.75 ? "#4fc96a" : "#1f7a44";
            l.fillRect(Round(x - r / 2), Round(y - r / 2), r, r);
          }
          l.globalAlpha = 1;
          double sw = Sin(s.t * 7), bf = sw < -0.4 ? 0 : sw < 0.4 ? 1 : 2, back = fl ? 1 : -1;
          spr("mortarBroom", bf, bx + back * 11, by - 2, fl);
          spr("mortarTub", 0, bx, by, fl);
        }
        // Невод: how hot the strands glow, by what they have stored against the health of foes now
        static double seineHeat(Game s, Seine S) => 1 - Exp(-S.pool / (55 * enemyHpMul(s)));
        static readonly double[][] SEINE_COLD = { new double[] { 92, 66, 40 }, new double[] { 196, 164, 106 }, new double[] { 240, 222, 170 } }, SEINE_HOT = { new double[] { 150, 74, 20 }, new double[] { 255, 190, 60 }, new double[] { 255, 246, 200 } };
        static string seineCol(int i, double k)
        {
          var c = new double[3];
          for (int j = 0; j < 3; j++) c[j] = Round(SEINE_COLD[i][j] + (SEINE_HOT[i][j] - SEINE_COLD[i][j]) * k);
          return "rgb(" + JsNum.Join(c) + ")";
        }
        // the height of the heap in the bag, and how high one of those in it lies (they jerk about)
        static double seineHeap(Seine S) => Min(13, S.n * 0.5) * (S.st == "haul" ? 1 + 0.5 * Min(1, S.t / CONFIG.props.seine.haul) : 1);
        static double seineLift(Seine S, Foe a, double t)
        {
          var q = Min(1, Hypot(a.x - S.x, (a.y - S.y) / CONFIG.props.seine.squash) / Max(1, S.r));
          return Round(seineHeap(S) * (1 - q * q) + Max(0, Sin(t * 9 + a.phase * 6)) * 2);
        }
        // the net's edge: a dark line with a pale one on it, a red cork every so often; a0–a1: which part of the ring
        static void seineRim(double cx, double cy, double R, double Q, double a0, double a1, double k, double t)
        {
          double n = Max(6, Ceil(R * (a1 - a0) / 1.4)), corks = Max(6, Round(R * 0.42)); string dark = seineCol(0, k), pale = seineCol(2, k);
          for (int pass = 0; pass < 2; pass++) {
            l.fillStyle = pass != 0 ? pale : dark;
            for (int i = 0; i <= n; i++) {
              double a = a0 + (a1 - a0) * i / n, w = 1 + 0.03 * Sin(a * 7 + t * 3);
              l.fillRect(Round(cx + Cos(a) * R * w) - 1, Round(cy + Sin(a) * R * w * Q) + (pass != 0 ? 0 : 1), 2, 1);
            }
          }
          for (int i = 0; i < corks; i++) {
            double a = (i + 0.5) / corks * PI * 2;
            if (a < a0 || a > a1) continue;
            double w = 1 + 0.03 * Sin(a * 7 + t * 3), x = Round(cx + Cos(a) * R * w), y = Round(cy + Sin(a) * R * w * Q + Sin(t * 5 + i * 1.7) * 0.7);
            l.fillStyle = "#4a1512"; l.fillRect(x - 2, y - 2, 4, 4);
            l.fillStyle = "#d8503c"; l.fillRect(x - 1, y - 2, 3, 3);
            l.fillStyle = "#ffc2a8"; l.fillRect(x - 1, y - 2, 1, 1);
          }
        }
        // the mesh: two sets of strands crossing, bulging over the heap (H px high in the middle)
        static void seineMesh(double cx, double cy, double R, double Q, double H, double k, double t, double hum)
        {
          int m = (int)Max(2, Round(R / 9)); double c = Sqrt(0.5); string dark = seineCol(0, k), mid = seineCol(1, k), pale = seineCol(2, k);
          for (int pass = 0; pass < 2; pass++) for (int f = -1; f <= 1; f += 2) for (int i = -m + 1; i < m; i++) {
            double o = (double)i / m, half = Sqrt(1 - o * o), n = Max(2, Round(half * R * 0.72));
            for (int j = 0; j <= n; j++) {
              double e = half * (2 * j / n - 1), u = c * (o + e), v = c * f * (e - o), z = H * (1 - u * u - v * v) + hum * Sin(e * 9 + t * 60 + i);
              l.fillStyle = pass != 0 ? (u + v * 1.3 < -0.15 ? pale : mid) : dark;
              l.fillRect(Round(cx + u * R), Round(cy + v * R * Q - z) + (pass != 0 ? 0 : 1), 2, 1);
            }
          }
        }
        static void seineGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var S = s.seine; double Q = CONFIG.props.seine.squash, cx = X(S.x), cy = Y(S.y) + 6, R = S.r * PPU, k = seineHeat(s, S);
          if (S.st == "cast") { pxEllipse(l, cx, cy, R * 0.8, R * Q * 0.8, "rgba(14,8,20,0.28)"); return; }
          pxEllipse(l, cx, cy + 2, R + 1, R * Q + 1, "rgba(14,8,20,0.34)");
          if (k > 0.02) { l.globalCompositeOperation = "lighter"; glow(cx, cy, R * 1.25, "rgba(255,180,60,A)", 0.4 * k); l.globalCompositeOperation = "source-over"; }
          double v = Hypot(S.vx, S.vy);
          if (S.st == "drag" && v > 12) for (int i = 0; i < 7; i++) {   // dust and torn grass behind it
            double q = (s.t * 1.9 + (double)i / 7) % 1, a = Atan2(-S.vy, -S.vx) + (hash(i, 31) - 0.5) * 2.2;
            l.globalAlpha = 0.5 * (1 - q); pxEllipse(l, cx + Cos(a) * (R + q * 12), cy + Sin(a) * (R + q * 12) * Q - q * 4, 2 + q * 3, 1.5 + q * 2, i % 2 != 0 ? "#b8ab8a" : "#8a7c5c");
          }
          l.globalAlpha = 1;
          seineRim(cx, cy, R, Q, PI, PI * 2, k, s.t);
        }
        static void drawSeine(Game s, Seine S, Func<double, double> X, Func<double, double> Y)
        {
          var N = CONFIG.props.seine; var h = s.hero; double Q = N.squash, R = S.r * PPU, k = seineHeat(s, S), hx = X(h.x) + Or(h.facing, 1) * 5, hy = Y(h.y) + 2 - heroUp(s);
          double cx = X(S.x), cy = Y(S.y) + 6;
          if (S.st == "cast") {   // in the air: a bundle opening into a disc, the rope paying out behind it
            double q = S.t / N.fly, z = Sin(PI * Min(1, q)) * 26;
            cy -= z;
            ropeCurve(hx, hy, (hx + cx) / 2, (hy + cy) / 2 + 8 * (1 - q), cx, cy, null);
            seineMesh(cx, cy, R, Q, 5 + 6 * (1 - q), 0, s.t, 0);
            seineRim(cx, cy, R, Q, 0, PI * 2, 0, s.t);
            return;
          }
          double haul = S.st == "haul" ? Min(1, S.t / N.haul) : 0, H = 3 + seineHeap(S), hum = Max(0, 1 - (s.t - S.hum) / 0.18) * 1.3;
          if (haul != 0) cx += Round(Sin(s.t * 70) * 1.5 * haul);
          seineMesh(cx, cy, R, Q, H, Max(k, haul * 0.6), s.t, hum + haul);
          seineRim(cx, cy, R, Q, 0, PI, Max(k, haul * 0.6), s.t);
          // the strands run together towards him into a knot, and the rope from it to his hand
          double dx = hx - cx, dy = hy - cy, d = Or(Hypot(dx, dy), 1), a = Atan2(dy / Q, dx), kx = cx + dx / d * (R * (Abs(dx) / d * (1 - Q) + Q) + 9), ky = cy + dy / d * (R * (Abs(dx) / d * (1 - Q) + Q) + 9);
          if (d > R + 6) {
            for (int i = -2; i <= 2; i++) { var b = a + i * 0.34; ropeCurve(cx + Cos(b) * R, cy + Sin(b) * R * Q, cx + Cos(b) * R * 0.5 + kx * 0.5 - cx * 0.5, cy + Sin(b) * R * Q * 0.5 + ky * 0.5 - cy * 0.5, kx, ky, null); }
            double slack = S.taut || haul != 0 ? 0 : Min(9, 3 + (S.len - Hypot(h.x - S.x, h.y - S.y)) * 0.35), shake = haul != 0 || (S.told && Sin(s.t * 13) > 0.2) ? Sin(s.t * 60) * 1.6 : 0;
            ropeCurve(kx, ky, (kx + hx) / 2, (ky + hy) / 2 + Max(0, slack) + shake, hx, hy, null);
            l.fillStyle = "#3a2717"; l.fillRect(Round(kx) - 2, Round(ky) - 1, 4, 4); l.fillStyle = seineCol(2, k); l.fillRect(Round(kx) - 1, Round(ky) - 1, 2, 2);
          }
          if (k > 0.25) for (int i = 0; i < Round(k * 10); i++) {   // sparks rise off the hot strands
            double q = (s.t * (0.9 + hash(i, 12) * 0.6) + hash(i, 5)) % 1, b = hash(i, 9) * PI * 2, r = R * Sqrt(hash(i, 3));
            l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#fff3b8" : "#ffbe4a";
            l.fillRect(Round(cx + Cos(b) * r), Round(cy + Sin(b) * r * Q - H * 0.6 - q * 16), 1, i % 3 != 0 ? 1 : 2);
          }
          l.globalAlpha = 1;
        }
        // the ground round the double: a lilac glow at its feet and waves of haze closing in on it from as far as it beckons
        static void mirageGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var m = s.mirage; var M = CONFIG.props.mirage; var sx = X(m.x); var sy = Y(m.y) + 12; var age = M.t - m.t; double inK = Min(1, age / 0.35);
          var R = M.r * PPU;
          l.strokeStyle = "#d9a6ff"; l.lineWidth = 1;
          for (int k = 0; k < 2; k++) {
            var q = (age / M.wave + (double)k / 2) % 1; var r = (R - 10) * (1 - q) + 10;
            l.globalAlpha = 0.3 * Sin(PI * q) * inK * (m.t < M.warn ? m.t / M.warn : 1);
            l.beginPath(); l.ellipse(sx, sy, r, r * 0.55, 0, 0, PI * 2); l.stroke();
          }
          l.globalAlpha = 1;
          l.globalCompositeOperation = "lighter";
          glow(sx, sy - 6, 22, "rgba(160,100,255,A)", 0.32 * inK);
          l.globalCompositeOperation = "source-over";
        }
        // the double itself: the hero standing at rest, lilac and see-through, swaying; it flickers ever faster before it bursts;
        // motes of haze rise off it
        static void drawMirage(Game s, Mirage m, Func<double, double> X, Func<double, double> Y)
        {
          var M = CONFIG.props.mirage; var sx = X(m.x); var sy = Y(m.y); var age = M.t - m.t; double inK = Min(1, age / 0.35);
          if (sx < -40 || sy < -50 || sx > W + 40 || sy > H + 50) return;
          var flick = m.t < M.warn ? 0.5 + 0.5 * Abs(Cos((M.warn - m.t) * (5 + (M.warn - m.t) * 9))) : 1;
          hazeDraw(mirageImg(s, m.flip, 4 + Floor(s.t * 1.6) % 2), sx, sy, s.t, 1, 0, 0.8 * inK * flick);
          for (int i = 0; i < 6; i++) {
            var q = (s.t * 0.55 + (double)i / 6) % 1;
            l.fillStyle = T(i % 2) ? "#f3d8ff" : "#b98cff"; l.globalAlpha = 0.75 * (1 - q) * inK;
            l.fillRect(Round(sx + Sin(i * 2.3 + s.t * 1.7) * 7), Round(sy + 10 - q * 30), 1, T(i % 3) ? 1 : 2);
          }
          l.globalAlpha = 1;
        }

        // slowed by ice (Ледяное копьё, Копьё зимы, Ледяной вихрь): a lighter rime than the frozen look, frost on the top rows
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> frostCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static HtmlCanvas frosty(HtmlCanvas img)
        {
          if (!frostCache.TryGetValue(img, out var c)) {
            c = new HtmlCanvas(); c.width = img.width; c.height = img.height;
            var g = c.getContext("2d");
            g.drawImage(img, 0, 0);
            g.globalCompositeOperation = "source-atop";
            g.fillStyle = "rgba(165,225,255,0.32)"; g.fillRect(0, 0, c.width, c.height);
            g.fillStyle = "rgba(235,250,255,0.55)"; g.fillRect(0, 0, c.width, 2);
            frostCache[img] = c;
          }
          return c;
        }
        // «Тень по пятам»: the hero's own shadow, his sprite gone near-black with a cold lilac edge along its top rows
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> shadyCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static HtmlCanvas shady(HtmlCanvas img)
        {
          if (!shadyCache.TryGetValue(img, out var c)) {
            c = new HtmlCanvas(); c.width = img.width; c.height = img.height;
            var g = c.getContext("2d"); var d = new HtmlCanvas(); d.width = img.width; d.height = img.height;
            var dg = d.getContext("2d");
            dg.drawImage(img, 0, 0); dg.globalCompositeOperation = "source-in"; dg.fillStyle = "#0d0918"; dg.fillRect(0, 0, d.width, d.height);
            g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#9a8ee0"; g.fillRect(0, 0, c.width, c.height);
            g.globalCompositeOperation = "source-atop"; g.drawImage(d, 0, 1); g.drawImage(d, -1, 1);   // dark all through but the rows lit from above
            shadyCache[img] = c;
          }
          return c;
        }
        // what a slowed foe sheds, by what slowed it (`slowBy`): ice flakes drift down, the star trail's dust twinkles at
        // its feet, the rainbow beam leaves coloured motes, the rune's glyph sparks rise
        static readonly JsMap<string[]> SLOW_SPECKS = new JsMap<string[]> { ["sand"] = new[] { "#f0d49a", "#b07c48" }, ["pave"] = new[] { "#ffe48a", "#d6a45c" }, ["lake"] = new[] { "#eaf8ff", "#7cc4f0" }, ["bayun"] = new[] { "#d4ecff", "#8ab4ff" }, ["goat"] = new[] { "#ffe27a", "#ff9ab8" }, ["coil"] = new[] { "#ffe48a", "#d09a2c" }, ["dazzle"] = new[] { "#fff2c0", "#ffc860" }, ["shade"] = new[] { "#6a3cb0", "#2a1450" }, ["yoke"] = new[] { "#dcd8ff", "#8a80e0" }, ["ice"] = new[] { "#eaf8ff", "#a6dcff" }, ["star"] = new[] { "#ffe9a0", "#fff6d8" }, ["prism"] = new[] { "#ff8a8a", "#ffd36a", "#8af06c", "#7fd2ff", "#c69cff" }, ["rune"] = new[] { "#9fb8ff", "#d2b0ff" }, ["dusk"] = new[] { "#b48cff", "#e2ccff" }, ["mirage"] = new[] { "#e0a8ff", "#fbe4ff" }, ["thread"] = new[] { "#eef4ff", "#b8c8e6" }, ["steam"] = new[] { "#f4f8fc", "#bff2ee" }, ["chalk"] = new[] { "#fffbea", "#f2eedf" }, ["kite"] = new[] { "#ffffff", "#fff2cc", "#ffd27a" }, ["wax"] = new[] { "#ffe9b4", "#e0b060" } };
        static readonly JsMap<string> SLOW_RING = new JsMap<string> { ["sand"] = "rgba(240,212,154,0.4)", ["pave"] = "rgba(240,190,110,0.36)", ["lake"] = "rgba(200,236,255,0.6)", ["bayun"] = "rgba(140,180,255,0.4)", ["goat"] = "rgba(255,170,190,0.36)", ["dazzle"] = "rgba(255,214,120,0.3)", ["shade"] = "rgba(58,24,110,0.5)", ["yoke"] = "rgba(110,98,210,0.42)", ["ice"] = "rgba(200,238,255,0.4)", ["star"] = "rgba(255,224,130,0.35)", ["prism"] = "rgba(255,205,240,0.3)", ["rune"] = "rgba(170,150,255,0.38)", ["dusk"] = "rgba(120,70,220,0.42)", ["mirage"] = "rgba(215,150,255,0.34)", ["thread"] = "rgba(225,235,255,0.34)", ["steam"] = "rgba(95,208,204,0.45)", ["chalk"] = "rgba(250,244,220,0.4)", ["kite"] = "rgba(255,236,200,0.4)", ["doll"] = "rgba(220,200,255,0.4)", ["wax"] = "rgba(240,200,120,0.5)" };
        static void slowSpecks(Foe a, double sx, double sy, double w, double hgt, double t)
        {
          if (a.slowBy == "doll") {   // Кукловод: the foe hangs on two pale strings running up out of sight
            double x0 = Round(sx), y0 = Round(sy - hgt / 2);
            foreach (var ox in new double[] { -2, 2 }) for (int i = 0; i < 14; i++) {
              l.globalAlpha = 0.75 * (1 - i / 14.0); l.fillStyle = T(i % 3) ? "#e4dafa" : "#ffe9a8"; l.fillRect(x0 + ox, y0 - i, 1, 1);
            }
            l.globalAlpha = 1;
            return;
          }
          var pal = SLOW_SPECKS[a.slowBy];
          if (!T(pal)) return;
          for (int i = 0; i < 4; i++) {
            var q = (t * (a.slowBy == "star" ? 0.9 : 0.7) + (double)i / 4 + a.phase * 0.37) % 1; double ox = Round((hash(i, Floor(a.phase * 97)) - 0.5) * w);
            var x = sx + ox; double y = double.NaN;
            if (a.slowBy == "ice" || a.slowBy == "dusk" || a.slowBy == "wax" || a.slowBy == "yoke") y = sy - hgt / 2 + q * hgt;   // flakes fall past it (the dark water drips off it)
            else if (a.slowBy == "rune" || a.slowBy == "mirage" || a.slowBy == "steam") y = sy + hgt / 2 - q * hgt;   // sparks rise off it (the haze clings and rises)
            else if (a.slowBy == "kite") { x = sx + (q - 0.5) * w * 1.5; y = sy - hgt * 0.3 + i * hgt * 0.2; }   // gusts off the kite blow past it
            else { y = sy + hgt / 2 - 1 - Round(Abs(Sin(q * PI)) * 3); x += Round(Sin(q * 6.28 + i) * 2); }   // dust at its feet
            if (a.slowBy == "star" && (q * 7 + i) % 1 > 0.6) continue;   // a twinkle, not a steady glow
            l.fillStyle = pal[(int)((i + Floor(t * 4)) % pal.Length)];
            x = Round(x); y = Round(y);
            if (a.slowBy == "star" || a.slowBy == "prism" && T(i % 2)) { l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3); }   // a little cross of light
            else if (a.slowBy == "kite") l.fillRect(x, y, 3 + (i & 1), 1);
            else l.fillRect(x, y, 1, a.slowBy == "ice" ? 1 : 2);
          }
        }

        static SpriteImg spr(string name, double frame, double x, double y, bool flip, bool white, double alpha = double.NaN) => spr(name, frame, x, y, flip, white ? "white" : null, alpha);
        // white: null as drawn, "white" the flash of a hit, "ice" frozen, "frost" slowed by ice
        static SpriteImg spr(string name, double frame, double x, double y, bool flip = false, string white = null, double alpha = double.NaN)
        {
          var list = SP[name]; var s = list[(int)(((frame % list.Count) + list.Count) % list.Count)];
          var img = white == "ice" ? icy(flip ? s.f : s.n) : white == "frost" ? frosty(flip ? s.f : s.n) : white == "wax" ? waxy(flip ? s.f : s.n) : white == "gild" ? gildy(flip ? s.f : s.n) : white == "sand" ? sandy(flip ? s.f : s.n) : white == "sepia" ? sepia(flip ? s.f : s.n) : white == "soul" ? soulful(flip ? s.f : s.n) : white == "hollow" ? hollow(flip ? s.f : s.n) : T(white) ? (flip ? s.wf : s.wn) : (flip ? s.f : s.n);
          if (!double.IsNaN(alpha)) l.globalAlpha = alpha;
          l.drawImage(img, Round(x - (double)s.w / 2), Round(y - (double)s.h / 2));
          if (!double.IsNaN(alpha)) l.globalAlpha = 1;
          return s;
        }

        // the hero's outline, for when a crowd closes over him: a 1-px warm ring round the sprite, nothing inside
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> lineCache = new Dictionary<HtmlCanvas, HtmlCanvas>(), veilCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static HtmlCanvas outlined(HtmlCanvas img, bool pale = false)   // `pale`: the blue-white line of a hero under Шапка-невидимка
        {
          var cache = pale ? veilCache : lineCache;
          if (!cache.TryGetValue(img, out var c)) {
            c = new HtmlCanvas(); c.width = img.width + 2; c.height = img.height + 2;
            var g = c.getContext("2d");
            foreach (var (dx, dy) in new (double, double)[] { (0, 1), (2, 1), (1, 0), (1, 2) }) g.drawImage(img, dx, dy);
            g.globalCompositeOperation = "source-in"; g.fillStyle = pale ? "#cfe8ff" : "#fff0b0"; g.fillRect(0, 0, c.width, c.height);
            g.globalCompositeOperation = "destination-out"; g.drawImage(img, 1, 1);
            cache[img] = c;
          }
          return c;
        }

        // a crisp pixel ellipse, filled row by row
    }
}
