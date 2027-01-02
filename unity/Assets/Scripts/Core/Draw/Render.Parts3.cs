// render.js lines 1146–1712: omen rings (poise, rush), ward berries, mire, the flail, mark corners, charms, ranks, frights, chains (shackle, binds), the spark thread, vines, quartz rings, sand blasts, wisps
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
        // Гранёный венец: the crown floats over the hero's head, bobbing a pixel; while shards wait in it, it glows the colour
        // of the next one to fly
        static readonly string[] SHARD_GLOW = { "rgba(147,210,255,A)", "rgba(138,240,108,A)", "rgba(255,110,94,A)" }, SHARD_DOT = { "#d4f0ff", "#d0ffc0", "#ffc8bc" };
        // a shard leaves the crown and drops to the foes' height (where it really flies) over its first CROWN.drop s
        static double shardLift(Shot p) => T(p.kid) ? 0 : Round((CROWN.lift - 2) * PPU * Max(0, 1 - (p.life0 - p.life) / CROWN.drop));   // (Княжна's splinters burst from a foe)
        static void heroCrown(Game s, double sx, double sy)
        {
          var w = s.weapons.Find(o => WEAPONS[o.id].kind == "crown");
          if (w == null) return;
          int q = w.q != null ? w.q.Count : 0; double cy = sy - Round(CROWN.lift * PPU) + 3 + Round(Sin(s.t * 2.6));
          if (q > 0) {
            l.globalCompositeOperation = "lighter";
            glow(sx, cy, 8 + Min(4, q * 0.25), SHARD_GLOW[(int)w.q[0].tier], 0.3 + Min(0.3, q * 0.03));
            l.globalCompositeOperation = "source-over";
          }
          spr("crown", w.id == "crown" ? 0 : 1, sx, cy);
        }
        // Восковая кукла: the doll hangs at the hero's back shoulder, bobbing; a pin just gone in shows in it a moment (frame
        // 1), warm light round it. Кукловод: it hangs from a small wooden cross on three strings, cross and doll swaying
        internal sealed class DollLook { public readonly double pin = 0.3; public readonly double wax = 0.35; }
        static readonly DollLook DOLL = new DollLook();
        static void heroDoll(Game s, double sx, double sy, Hero h)
        {
          var w = s.weapons.Find(o => WEAPONS[o.id].kind == "doll");
          if (w == null) return;
          bool evo = w.id != "doll"; double x = sx - h.facing * 11, y = sy - 9 + Round(Sin(s.t * 2.2) * 1.5);
          double age = double.IsNaN(w.pinAt) ? 9 : s.t - w.pinAt; bool pin = age < DOLL.pin;
          if (pin) { l.globalCompositeOperation = "lighter"; glow(x, y, 10, evo ? "rgba(210,180,255,A)" : "rgba(255,214,140,A)", 0.5 * (1 - age / DOLL.pin)); l.globalCompositeOperation = "source-over"; }
          if (evo) {
            double sw = Round(Sin(s.t * 3)), by = y - 15, cx = x + sw;
            l.fillStyle = "#e8dcff"; l.globalAlpha = 0.7;
            for (double yy = by + 1; yy <= y; yy++) { l.fillRect(cx - 5, yy, 1, 1); l.fillRect(cx + 5, yy, 1, 1); }   // to its hands
            for (double yy = by + 2; yy <= y - 7; yy++) l.fillRect(cx, yy, 1, 1);   // to its head
            l.globalAlpha = 1;
            l.fillStyle = "#28150a"; l.fillRect(cx - 6, by - 1, 13, 3); l.fillRect(cx - 1, by - 3, 3, 7);   // the cross, dark rim first
            l.fillStyle = "#b5783c"; l.fillRect(cx - 5, by, 11, 1); l.fillRect(cx, by - 2, 1, 5);
          }
          spr(evo ? "dollEvo" : "doll", pin ? 1 : 0, x, y, false);
        }
        // Помело: the sweep's dust on the ground: pale streaks drawn out behind the twigs, thinning with their age, puffs rolling
        // where the twigs have just been
        static void broomTrail(Weapon w, Hero h, Func<double, double> X, Func<double, double> Y)
        {
          var b = w.sweep; bool evo = T(w.st.clean); double cx = X(h.x), cy = Y(h.y) + 4, R = b.R * PPU, TT = PI * 2, fade = b.done ? Max(0, 1 - (b.t - w.st.dur) / BROOM.fade) : 1;
          var C = evo ? new[] { "#7fae52", "#dcf2a4", "#ffffff" } : new[] { "#8a7046", "#dcc48c", "#fff2cc" }; double tail = Min(b.a, 1.5);
          for (int i = 0; i < b.n; i++) {
            double a0 = b.a0 + b.dir * (b.a + i * TT / b.n);
            for (int j = 0; j < 9; j++) {
              double r = R * (0.52 + 0.055 * j), len = tail * (0.55 + 0.45 * hash(j, b.id % 53)), n = Ceil(len * r / 2);
              for (int k = 0; k < n; k++) {
                double q = k / n, a = a0 - b.dir * len * q;
                if (hash(k + j * 31, b.id % 41) < q * 0.75) continue;
                l.globalAlpha = 0.75 * (1 - q) * fade; l.fillStyle = C[j % 3 == 1 ? 2 : j % 2];
                l.fillRect(Round(cx + Cos(a) * r), Round(cy + Sin(a) * r), 2, 1);
              }
            }
            for (int k = 0; k < 7; k++) {   // puffs
              double q = (k + 0.5) / 7, a = a0 - b.dir * tail * q, r = R * (0.62 + 0.36 * hash(k, b.id % 37)), z = 3 + q * 5;
              l.globalAlpha = 0.34 * (1 - q) * fade; pxEllipse(l, Round(cx + Cos(a) * r), Round(cy + Sin(a) * r - q * 5), Round(z), Round(z * 0.7), evo ? "#cfe0a8" : "#c8b48c");
            }
          }
          l.globalAlpha = 1;
        }
        // Солнечный зайчик: gold by day; once it is truly dark (or all night long under «Безлунье») it is a hare of moonlight
        static readonly string[][] HARE_RIM = { new[] { "#ffd25a", "#fff6c8", "rgba(255,190,70,A)" }, new[] { "#8ab8ff", "#e8f4ff", "rgba(110,160,255,A)" } };
        static int hareMoon(Game s) => (chMod(s, "dark", 0, Max) > 0 || s.t > (CONFIG.late.from + 1.5) * 60) && !(s.won && !s.endless) ? 1 : 0;
        // on the ground: the pool of light it stands in, a dotted trail of light along its hop, and (Солнцеворот) the lit patches
        static void hareGround(Game s, Weapon w, Func<double, double> X, Func<double, double> Y)
        {
          int m = hareMoon(s); var C = HARE_RIM[m];
          if (w.suns != null) foreach (var p in w.suns) {
            double x = Round(X(p.x)), y = Round(Y(p.y)), R = p.r * PPU, left = w.st.glow - p.t, a = Min(1, left / 0.4), g = Min(1, p.t / 0.08), q = 0.5 + 0.5 * Sin(p.t * 21);
            if (x < -R || y < -R || x > W + R || y > H + R) continue;
            l.globalCompositeOperation = "lighter";
            glow(x, y, R * 1.15, C[2], (0.32 + 0.1 * q) * a * g);
            l.globalAlpha = 0.11 * a * g; pxEllipse(l, x, y, Round(R * 0.96), Round(R * 0.96), C[0]);
            l.globalCompositeOperation = "source-over";
            double n = Round(R * 1.5);
            for (int i = 0; i < n; i++) {   // the rim, broken, creeping round
              double an = i / n * PI * 2 + p.t * 0.7;
              if (i % 4 > 1) continue;
              l.globalAlpha = 0.85 * a; l.fillStyle = i % 4 != 0 ? C[0] : C[1];
              l.fillRect(Round(x + Cos(an) * R * g), Round(y + Sin(an) * R * g), 2, 1);
            }
            for (int i = 0; i < 9; i++) {   // light rises off it like heat
              double u = (p.t * (0.9 + 0.5 * hash(i, 3)) + hash(i, 7)) % 1, an = hash(i, 11) * PI * 2, d = R * Sqrt(hash(i, 13)) * 0.9;
              l.globalAlpha = a * (1 - u); l.fillStyle = i % 3 != 0 ? C[0] : "#ffffff";
              l.fillRect(Round(x + Cos(an) * d), Round(y + Sin(an) * d - u * 16), 1, i % 3 != 0 ? 2 : 3);
            }
          }
          foreach (var c in w.hares) {
            double x = X(c.x), y = Y(c.y), k = c.up ? Min(1, c.t / HARE.fly) : 0;
            l.globalCompositeOperation = "lighter";
            glow(x, y + 2, 26, C[2], c.up ? 0.4 : 0.6);
            l.globalCompositeOperation = "source-over";
            if (c.up || c.t < HARE.fly + 0.12) {   // the arc it flew, fading behind it
              double x0 = X(c.x0), y0 = Y(c.y0), x1 = X(c.x1), y1 = Y(c.y1), e = c.up ? k : 1, fade = c.up ? 1 : Max(0, 1 - (c.t - HARE.fly) / 0.12);
              for (int i = 0; i < 12; i++) {
                double u = i / 12.0 * e, z = Sin(PI * u) * hareHigh(c);
                l.globalAlpha = fade * (0.15 + 0.6 * i / 12); l.fillStyle = i % 2 != 0 ? C[0] : C[1];
                l.fillRect(Round(x0 + (x1 - x0) * u), Round(y0 + (y1 - y0) * u - z - 6), i > 6 ? 2 : 1, i > 6 ? 2 : 1);
              }
            }
          }
          l.globalAlpha = 1;
        }
        // Зеркальщица: a mirror drops into place, the hare looking out of it; it flashes when a reflection leaps out, cracks as they
        // are spent, and trembles before it falls apart
        static void drawGlass(Game s, Glass p, Func<double, double> X, Func<double, double> Y)
        {
          var G = CONFIG.hero.glass; double x = X(p.x), y = Y(p.y), k = Min(1, p.t / 0.18), left = Min(G.life - p.t, p.n > 0 ? 9 : 0), used = G.uses - p.n;
          if (x < -20 || y < -40 || x > W + 20 || y > H + 40) return;
          l.globalAlpha = 0.35 * k; pxEllipse(l, x, y + 2, 9, 3, "#0a0f18"); l.globalAlpha = 1;
          double jig = left < 1 ? Round(Sin(s.t * 50)) : 0, f = (used < 2 ? 0 : used < G.uses - 1 ? 4 : 8) + Floor(s.t * 3 + p.seed) % 4;
          spr("glassStand", f, x + jig, y - 11 - Round((1 - k) * 12), false, p.rest > G.gap - 0.08, k);
          if (p.rest > 0) { l.globalCompositeOperation = "lighter"; glow(x, y - 13, 22, HARE_RIM[1 - hareMoon(s)][2], 0.7 * p.rest / G.gap); l.globalCompositeOperation = "source-over"; }
        }
        // …the reflections: silver by day, gold by night, always the other light than the hare's own
        static void drawEcho(Game s, WeaponHare c, Func<double, double> X, Func<double, double> Y)
        {
          double m = (1 - hareMoon(s)) * 5, k = Min(1, c.t / HARE.fly), h = hareHigh(c), left = HARE.fly + 0.3 - c.t;
          if (k >= 1) { spr("hare", m, X(c.x), Y(c.y) - 7, c.flip, false, Max(0, Min(1, left / 0.2)) * 0.9); return; }
          for (int i = 2; i >= 0; i--) {
            double u = k - i * 0.16;
            if (u < 0) continue;
            spr("hare", m + (u < 0.33 ? 2 : u < 0.68 ? 3 : 4), X(c.x0 + (c.x1 - c.x0) * u), Y(c.y0 + (c.y1 - c.y0) * u) - 7 - (1 - u) * 5 - Sin(PI * u) * h, c.flip, false, i != 0 ? 0.42 / i : 1);
          }
        }
        static double hareHigh(WeaponHare c) => 7 + Min(17, Hypot(c.x1 - c.x0, c.y1 - c.y0) * 0.28);
        // the hare: it springs, flies stretched out with two fading copies behind it, comes down; then sits, and pricks its ears before the next hop
        static void drawHare(Game s, Weapon w, WeaponHare c, Func<double, double> X, Func<double, double> Y)
        {
          double m = hareMoon(s) * 5, cd = w.st.cd * s.stats.cd;
          if (!c.up) { spr("hare", m + (c.t > cd - 0.14 || (s.t * 1.3 + c.x) % 2 < 0.2 ? 1 : 0), X(c.x), Y(c.y) - 7, c.flip, false, 0.95); return; }
          double k = Min(1, c.t / HARE.fly), h = hareHigh(c);
          for (int i = 2; i >= 0; i--) {
            double u = k - i * 0.16;
            if (u < 0) continue;
            spr("hare", m + (u < 0.33 ? 2 : u < 0.68 ? 3 : 4), X(c.x0 + (c.x1 - c.x0) * u), Y(c.y0 + (c.y1 - c.y0) * u) - 7 - Sin(PI * u) * h, c.flip, false, i != 0 ? 0.42 / i : 1);
          }
        }
        // …and the besom itself: its handle from the hero's hands to the twigs at the end of its reach
        static void drawBroom(Game s, Weapon w, double i, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; var b = w.sweep; bool evo = T(w.st.clean); double a = b.a0 + b.dir * (b.a + i * PI * 2 / b.n), ux = Cos(a), uy = Sin(a), R = b.R * PPU, up = heroUp(s);
          double x0 = X(h.x) + ux * 5, y0 = Y(h.y) + 1 + uy * 4 - up, len = Max(4, R - 44), x1 = X(h.x) + ux * len, y1 = Y(h.y) + 1 + uy * len, v = b.done ? 0 : Sin(Min(1, b.t / w.st.dur) * PI);
          l.globalAlpha = b.done ? Max(0, 1 - (b.t - w.st.dur) / BROOM.fade) : Min(1, b.t / 0.06);
          double n = Ceil(Hypot(x1 - x0, y1 - y0));
          foreach (var (o, c) in new (int, string)[] { (0, "#180e06"), (1, "#6a4422"), (2, "#d8a86a") }) {   // the handle: dark under, lit on top
            l.fillStyle = c;
            for (int k = 0; k <= n; k++) l.fillRect(Round(x0 + (x1 - x0) * k / n) - (o != 0 ? 0 : 1), Round(y0 + (y1 - y0) * k / n) - (o == 2 ? 1 : o != 0 ? 0 : 2), o != 0 ? 2 : 4, o == 2 ? 1 : o != 0 ? 2 : 4);
          }
          var sp = SP[evo ? "broomEvo" : "broom"][v < 0.35 ? 0 : b.dir > 0 ? 1 : 2];
          l.save(); l.translate(Round(x1), Round(y1)); l.rotate(Round(a / (PI / 48)) * (PI / 48)); l.drawImage(sp.n, -4, -Floor((double)sp.h / 2) - 1); l.restore();
          l.globalAlpha = 1;
        }
        // Метельщица's heap of dry leaves: autumn colours heaped highest in the middle, settling as it falls; embers glow in it and
        // breathe, a thin smoke goes up; at the end it burns down to ash
        static readonly string[] LEAF_C = { "#8a2a0c", "#c84a14", "#e8872a", "#f4b844", "#a86a1c", "#6e3a14" };
        static void leafGround(Game s, Leaf p, double x, double y)
        {
          var C = CONFIG.hero.leaf; double R = C.r * s.stats.area * PPU;
          if (x < -R || y < -R - 14 || x > W + R || y > H + R) return;
          double k = Min(1, p.t / 0.3), left = C.life - p.t, a = Min(1, left / 0.9), ash = Max(0, Min(1, (2.4 - left) / 1.6)), n = Round(R * 0.9);
          x = Round(x); y = Round(y);
          l.globalAlpha = 0.3 * a; pxEllipse(l, x, y + 1, Round(R * 0.95 * (0.5 + 0.5 * k)), Round(R * C.flat * 0.8 * (0.5 + 0.5 * k)), "#1c0f08");
          for (int i = 0; i < n; i++) {   // loose leaves scattered round it, out to where it catches
            double an = hash(i, p.seed) * PI * 2, d = R * (0.7 + 0.35 * hash(i + 60, p.seed)), lx = Round(x + Cos(an) * d * k), ly = Round(y + Sin(an) * d * C.flat * k - (1 - k) * (10 + 14 * hash(i + 9, p.seed)));
            l.globalAlpha = a; l.fillStyle = "#2a1208"; l.fillRect(lx, ly + 1, 2, 1);
            l.fillStyle = hash(i + 33, p.seed) < ash ? "#7a726a" : LEAF_C[i % 6]; l.fillRect(lx - (i & 1), ly, 2 + (i & 1), 1); l.fillRect(lx, ly - 1, 1, 1);
          }
          if (k > 0.35) spr("leafHeap", ash > 0.66 ? 3 : ash > 0.2 ? 2 : (int)p.seed & 1, x, y - 3 - Round((1 - k) * 5), false, false, a * Min(1, (k - 0.35) / 0.3));
          for (int i = 0; i < 6; i++) {   // embers breathing among them
            double an = hash(i + 200, p.seed) * PI * 2, d = R * 0.6 * hash(i + 210, p.seed), g = 0.5 + 0.5 * Sin(s.t * (3 + i) + i * 2 + p.seed);
            if (g < 0.35) continue;
            l.globalAlpha = a * g * k; l.fillStyle = g > 0.75 ? "#ffe27a" : "#ff7a28"; l.fillRect(Round(x + Cos(an) * d), Round(y + Sin(an) * d * C.flat - 3), g > 0.8 ? 2 : 1, 1);
          }
          l.globalCompositeOperation = "lighter"; glow(x, y - 3, R * 0.85, "rgba(255,120,40,A)", (0.2 + 0.07 * Sin(s.t * 5 + p.seed)) * a * k); l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 4; i++) {   // smoke
            double q = (s.t * 0.45 + i / 4.0 + p.seed * 0.13) % 1;
            l.globalAlpha = 0.34 * (1 - q) * a * k; double z = 1 + Round(q * 2);
            l.fillStyle = "#d8d0c4"; l.fillRect(Round(x + Sin(q * 5 + i + p.seed) * 3 - z / 2), Round(y - 7 - q * 20), z, z);
          }
          l.globalAlpha = 1;
        }
        // …the leaves a sweep has taken along whirl before the twigs with the pile
        static void leafWhirl(Game s, Hero h, WeaponSweep b, int i, Func<double, double> X, Func<double, double> Y)
        {
          double a0 = b.a0 + b.dir * (b.a + i * PI * 2 / b.n), r0 = b.R * BROOM.mid, n = Min(40, 18 * b.leaf[i]);
          for (int j = 0; j < n; j++) {
            double an = a0 + b.dir * (0.05 + 0.5 * hash(j, 61)), r = r0 + (hash(j, 62) - 0.5) * 34, z = 3 + 9 * Abs(Sin(s.t * 9 + j * 1.7)); var c = LEAF_C[j % 6];
            l.fillStyle = c; l.fillRect(X(h.x + Cos(an) * r), Y(h.y + Sin(an) * r) - Round(z), j % 3 != 0 ? 2 : 1, j % 3 != 0 ? 1 : 2);
          }
        }
        // Свечница's candle stub in its pool of wax: an uneven spill, each side of it running out its own way
        static void waxPool(double x, double y, double rx, double ry, double seed, string col)
        {
          l.fillStyle = col;
          for (double i = -Floor(ry); i <= Floor(ry); i++) {
            double q = i / ry, w = rx * Sqrt(Max(0, 1 - q * q)), a = Round(w * (1 + 0.16 * Sin(q * 3.1 + seed * 2.1))), b = Round(w * (1 + 0.16 * Sin(q * 3.9 + seed * 1.3)));
            if (a + b > 0) l.fillRect(x - a, y + i, a + b, 1);
          }
        }
        static void stubGround(Game s, Stub p, double x, double y)
        {
          var C = CONFIG.hero.stub; double R = C.r * s.stats.area * PPU;
          if (x < -R || y < -R || x > W + R || y > H + R) return;
          double k = Min(1, p.t / 0.25), left = C.life - p.t, a = Min(1, left / 0.8), rx = Round(R * (0.35 + 0.65 * k)), ry = Round(R * C.flat * (0.35 + 0.65 * k));
          x = Round(x); y = Round(y);
          l.globalAlpha = 0.4 * a; waxPool(x, y + 1, rx, ry, p.seed, "#2e1c0c");   // its dark edge on the ground
          l.globalAlpha = 0.6 * a; waxPool(x, y, rx - 1, ry - 1, p.seed, "#c89244");
          l.globalAlpha = 0.55 * a; waxPool(x, y - 1, rx - 2, ry - 2, p.seed, "#f6dc9a");
          if (rx > 8) {   // paler where it is thick, wet light on the lit side
            l.globalAlpha = 0.6 * a; waxPool(x, y, rx * 0.5, ry * 0.5, p.seed + 1, "#fdf0c8");
            l.globalAlpha = 0.8 * a; l.fillStyle = "#fffbea"; double gy = y - Round(ry * 0.55), gx = x - Round(rx * 0.55);
            l.fillRect(gx, gy, 4, 1); l.fillRect(gx - 2, gy + 1, 2, 1); l.fillRect(x + Round(rx * 0.4), y + Round(ry * 0.5), 3, 1);
          }
          double hgt = 3 + Ceil(5 * Max(0, left - 1) / C.life);
          l.globalAlpha = a;
          l.fillStyle = "#8a5a24"; l.fillRect(x - 3, y - hgt, 1, hgt + 1); l.fillRect(x + 2, y - hgt + 1, 1, hgt); l.fillRect(x - 4, y + 1, 8, 1); l.fillRect(x - 2, y - hgt - 1, 4, 1);
          l.fillStyle = "#d9b06a"; l.fillRect(x - 2, y - hgt, 4, hgt + 1); l.fillStyle = "#fff4d4"; l.fillRect(x - 2, y - hgt, 2, hgt + 1); l.fillRect(x - 3, y, 1, 1);
          l.fillStyle = "#ffffff"; l.fillRect(x + 1, y - hgt, 1, 2);   // a run of wax down its side
          l.fillStyle = "#2a1a0c"; l.fillRect(x, y - hgt - 2, 1, 2);   // the wick
          if (left > 0.6) {
            double fl = Floor(s.t * 9 + p.seed) % 3, fx = fl == 1 ? 1 : fl == 2 ? -1 : 0;
            l.globalCompositeOperation = "lighter"; glow(x, y - hgt - 4, 10 + fl * 0.5, "rgba(255,160,60,A)", 0.4 * k); l.globalCompositeOperation = "source-over";
            l.fillStyle = "#e8641c"; l.fillRect(x - 1, y - hgt - 5, 3, 3); l.fillRect(x + fx, y - hgt - 7, 1, 2);
            l.fillStyle = "#ffc04a"; l.fillRect(x, y - hgt - 6, 1, 4); l.fillRect(x - 1, y - hgt - 4, 2, 2); l.fillStyle = "#fffbe0"; l.fillRect(x, y - hgt - 4, 1, 2);
          } else {   // out: a grey wisp rises off the wick
            l.fillStyle = "#c8c0b8";
            for (int i = 0; i < 4; i++) { l.globalAlpha = a * (0.7 - i * 0.15); l.fillRect(x + Floor(s.t * 6 + i) % 2, y - hgt - 4 - i * 2 - Round((0.6 - left) * 6), 1, 2); }
          }
          l.globalAlpha = 1;
        }
        // a pin stands in a foe of the pricked kind while it is waxen: driven in from the upper right over the first beat, the
        // bead red, fading at the end
        static void waxPin(double sx, double py, double hgt, double age)
        {
          double q = age / DOLL.wax, tx = Round(sx) + 1, ty = Round(py - hgt / 2) + 2, len = 6 - Round(Min(1, q * 4) * 2);
          l.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1;
          for (int i = 0; i < len; i++) { l.fillStyle = T(i % 2) ? "#aab4c4" : "#eef2f8"; l.fillRect(tx + i, ty - i, 1, 1); }
          l.fillStyle = "#e8344a"; l.fillRect(tx + len, ty - len - 1, 2, 2); l.fillStyle = "#ffb0b8"; l.fillRect(tx + len + 1, ty - len - 1, 1, 1);
          l.globalAlpha = 1;
        }
        static void poiseRing(Game s, double sx, double sy, bool back)
        {
          if (!((s.omens ?? new List<string>())).Contains("poise")) return;
          var P = CONFIG.omen.poise; var full = s.poise >= P.cap; var cy = sy + POISE_Y;
          if (full) {   // all lit: a gold ring joins them, breathing, with a soft glow under him
            var a = (0.45 + 0.2 * Sin(s.t * 4)).toFixed(2);
            if (T(back)) { l.globalCompositeOperation = "lighter"; glow(sx, cy, 22, "rgba(255,214,110,A)", 0.2 + 0.08 * Sin(s.t * 4)); l.globalCompositeOperation = "source-over"; }
            l.strokeStyle = ("rgba(255,220,120," + (a) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(sx, cy, POISE_RX, POISE_RY, 0, T(back) ? PI : 0, T(back) ? PI * 2 : PI); l.stroke();
          }
          for (int i = 0; i < P.cap; i++) {
            var (x, y, z) = poiseAt(i, P.cap);
            if ((z < 0) != back) continue;
            double px = Round(sx + x); double py = Round(sy + y);
            if (i < s.poise) {   // a lit spark: a small gold cross with a white heart, on a dark shadow so it shows on any ground
              l.globalAlpha = full ? 0.8 + 0.2 * Sin(s.t * 6 + i) : 1;
              l.fillStyle = "#2a1608"; l.fillRect(px - 2, py - 2, 5, 3); l.fillRect(px - 1, py - 3, 3, 5);   // its dark rim
              l.fillStyle = "#f0a828"; l.fillRect(px - 1, py - 1, 3, 1); l.fillRect(px, py - 2, 1, 3);
              l.fillStyle = "#fff6d0"; l.fillRect(px, py - 1, 1, 1);
            } else { l.globalAlpha = 0.7; l.fillStyle = "#14101f"; l.fillRect(px - 1, py - 1, 2, 2); l.fillStyle = "#5a4a3a"; l.fillRect(px - 1, py - 1, 1, 1); }   // a dark slot
          }
          l.globalAlpha = 1;
        }
        // Разбег: streaks of wind trail behind the running hero, more and longer as the steps add up, pale blue at first and
        // gold once full; full, a gold bow-wave chevron also rides ahead of his feet. Drawn behind his sprite
        static void rushWind(Game s, double sx, double sy, Hero h)
        {
          if (!(s.rush > 0) || !((s.omens ?? new List<string>())).Contains("rush")) return;
          var cap = CONFIG.omen.rush.cap; double k = Min(1, s.rush / cap); var full = s.rush >= cap;
          var dx = h.moving ? h.dirX : h.facing; var dy = h.moving ? h.dirY : 0;
          var dl = Or(Hypot(dx, dy), 1); dx /= dl; dy /= dl;
          var px = -dy; var py = dx; var cy = sy + 1; var n = 3 + Round(k * 5); var L = 5 + Round(k * 9);
          var body = full ? "#ffd060" : k > 0.5 ? "#e4f0ff" : "#c4dcff"; var head = full ? "#fff8d8" : "#ffffff";
          if (full) { l.globalCompositeOperation = "lighter"; glow(sx, cy + 6, 14, "rgba(255,210,110,A)", 0.16 + 0.06 * Sin(s.t * 9)); l.globalCompositeOperation = "source-over"; }
          for (int i = 0; i < n; i++) {
            var q = (s.t * 2.6 + i * 0.37) % 1; var o = ((i * 0.618) % 1 - 0.5) * 16; var d0 = 6 + q * 9;
            double fade = Min(1, (1 - q) * 1.6) * (0.55 + 0.45 * k);
            for (int j = 0; j < L; j++) {
              double x = Round(sx - dx * (d0 + j) + px * o); double y = Round(cy - dy * (d0 + j) * 0.8 + py * o * 0.7); var a = fade * (1 - j / L * 0.75);
              l.globalAlpha = a * 0.45; l.fillStyle = "#1a2440"; l.fillRect(x, y + 1, 1, 1);   // a dark edge under it, so it shows on pale ground too
              l.globalAlpha = a; l.fillStyle = j == 0 ? head : body; l.fillRect(x, y, 1, 1);
            }
          }
          if (full) {   // the bow wave ahead of his feet
            var ax = sx + dx * 11; var ay = cy + 6 + dy * 8; var pulse = 0.55 + 0.35 * Sin(s.t * 9);
            l.globalAlpha = pulse; l.fillStyle = "#ffe08a";
            for (int j = 1; j <= 4; j++) foreach (var sg in new double[] { -1, 1 }) l.fillRect(Round(ax - dx * j * 1.5 + px * sg * j * 1.6), Round(ay - dy * j * 1.2 + py * sg * j * 1.2), 1, 1);
            l.fillStyle = "#ffffff"; l.fillRect(Round(ax), Round(ay), 1, 1);
          }
          l.globalAlpha = 1;
        }
        // Рябиновый оберег: the berries circling the hero's waist, the ones behind him (`back`) drawn before his sprite and the
        // ones in front after it; each a glossy red bead with a leaf trailing it, blinking in the last 3 s
        static void wardBerries(Game s, Func<double, double> X, Func<double, double> Y, bool back)
        {
          if (!(s.wardN > 0 && s.wardT > 0) || (s.wardT < 3 && T(Floor(s.t * 8) % 2))) return;
          var Wd = CONFIG.props.ward; var hx = X(s.hero.x); var hy = Y(s.hero.y - 2);
          if (T(back)) {   // a faint ring of rowan light along their path
            l.fillStyle = "rgba(255,120,90,0.32)";
            for (int k = 0; k < 28; k++) { var a = (double)k / 28 * PI * 2 + s.t * 0.5; l.fillRect(Round(hx + Cos(a) * Wd.r * PPU), Round(hy + Sin(a) * Wd.r * PPU * 0.55), 1, 1); }
          }
          for (int i = 0; i < s.wardN; i++) {
            var (x, y, z) = wardPos(s, i);
            if ((z < 0) != back) continue;
            double bx = Round(X(x)); double by = Round(Y(y)); var a = s.t * Wd.spin + i / Wd.n * PI * 2;
            l.globalCompositeOperation = "lighter"; glow(bx, by, 9, "rgba(255,70,50,A)", T(back) ? 0.25 : 0.45); l.globalCompositeOperation = "source-over";
            double lx = Round(bx + Sin(a) * 4); double ly = Round(by - Cos(a) * 2) - 2;   // a leaf trails behind along the ring
            l.fillStyle = T(back) ? "#2f5e28" : "#4f8f3a"; l.fillRect(lx - 1, ly, 3, 1); l.fillRect(lx, ly - 1, 1, 1);
            l.fillStyle = T(back) ? "#5a0e18" : "#40091a"; l.fillRect(bx - 2, by - 1, 5, 3); l.fillRect(bx - 1, by - 2, 3, 5);   // dark edge
            l.fillStyle = T(back) ? "#a82830" : "#e8383a"; l.fillRect(bx - 1, by - 1, 3, 3);
            l.fillStyle = T(back) ? "#7a1420" : "#a81c28"; l.fillRect(bx, by + 1, 2, 1); l.fillRect(bx + 1, by, 1, 1);
            if (!T(back)) { l.fillStyle = "#ffd0c0"; l.fillRect(bx - 1, by - 1, 1, 1); }
          }
        }

        // Кикимора: a clump of mire, a dark brown blob with a wet top and drips (`k` 0..1 how gathered); held over her head
        static void muckBlob(double x, double y, double k, double t)
        {
          var r = 1 + Round(3 * k);
          pxEllipse(l, x, y, r + 1, r * 0.8 + 1, "#1a160c");
          pxEllipse(l, x, y, r, r * 0.8, "#4a3e22");
          if (r > 1) { l.fillStyle = "#7c6a3e"; l.fillRect(Round(x - r / 2), Round(y - r * 0.6), Max(1, r - 1), 1); l.fillStyle = "#6a9234"; l.fillRect(Round(x + r / 2), Round(y - 1), 1, 1); }
          l.fillStyle = "#3a3220";
          for (int i = 0; i < 2; i++) { var q = (t * 2 + i * 0.5) % 1; if (k > 0.3) l.fillRect(Round(x - 1 + i * 2), Round(y + r * 0.8 + q * 6), 1, 2); }
        }
        // a puddle of thrown mire: it splats out, lies dark and wet with a bubble now and then, and dries pale at the end
        static void muckPuddle(Game s, Hazard z, Func<double, double> X, Func<double, double> Y)
        {
          double cx = Round(X(z.x)); double cy = Round(Y(z.y)); var R = z.r * PPU;
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) return;
          double grow = Min(1, z.t / 0.2); var sp = 1 - (1 - grow) * (1 - grow); double dry = Max(0, Min(1, (z.life - z.t) / 1.5)); var rx = R * sp; var ry = rx * CONFIG.bog.flat;
          l.globalAlpha = 0.4 + 0.6 * dry;
          pxEllipse(l, cx, cy + 1, rx + 2, ry + 1.5, "#272414", z.seed + 1);
          pxEllipse(l, cx, cy, rx, ry, dry < 1 ? "#3a341e" : "#1c2618", z.seed + 2);
          pxEllipse(l, cx - rx * 0.12, cy - ry * 0.15, rx * 0.72, ry * 0.6, "#24321f");
          l.fillStyle = "#5a6a3a";
          for (int i = 0; i < 3; i++) l.fillRect(Round(cx - rx * 0.5 + hash(i, Floor(z.seed * 97)) * rx * 0.8), Round(cy - ry * 0.4 + i * ry * 0.3), 2 + i, 1);
          if (dry > 0.5) for (int i = 0; i < 2; i++) {   // a bubble swells and pops
            var q = (z.t * 0.8 + i * 0.5 + z.seed) % 1; double bx = Round(cx + (hash(i + 3, Floor(z.seed * 89)) - 0.5) * rx); double by = Round(cy + (hash(i + 7, Floor(z.seed * 83)) - 0.5) * ry);
            l.strokeStyle = ("rgba(150,170,110," + ((0.7 * (1 - q)).toFixed(2)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.arc(bx, by, 0.5 + q * 2, 0, PI * 2); l.stroke();
          }
          l.globalAlpha = 1;
        }
        // Цепной кистень: the chain runs from the hero's hand to the ball, link by link, sagging a little; the ball flies a few
        // pixels over its shadow, spinning, and leaves fading copies behind it when it whips round fast. Цепь возмездия's
        // chain glows red-hot and its balls burn while they rage after a wound
        static void drawFlail(Game s, Weapon w, WeaponBall b, double i, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; double hx = Round(X(h.x)) + h.facing * 3; double hy = Round(Y(h.y)) + 1 - heroUp(s); double gx = Round(X(b.x)); double gy = Round(Y(b.y));
          if (gx < -20 || gy < -20 || gx > W + 20 || gy > H + 20) return;
          var wrath = T(w.st.wrath); var rage = w.rage > 0; double lift = Round(FLAIL.lift * PPU); var bx = gx; var by = gy - lift; var name = wrath ? "flailBallW" : "flailBall";
          double fr = Floor(s.t * 14 + i) % 4; double fast = Max(0, Min(1, (b.f - 1.1) / 0.4));
          shadow(gx, gy + 3, wrath ? 6 : 5);
          var dx = bx - hx; var dy = by - hy; double d = Hypot(dx, dy); double n = Max(3, Round(d / 2.6));
          var C = rage ? new[] { "#40091a", "#cc3434", "#ffcabd" } : wrath ? new[] { "#1e0f0c", "#6e3626", "#c08a60" } : new[] { "#1c1f30", "#6a7494", "#d6deef" };
          for (int k = 1; k < n; k++) {   // the links, a dark ring with a lit top every other one, side on in between
            var t = k / n; double x = Round(hx + dx * t); double y = Round(hy + dy * t + Sin(t * PI) * 1.5);
            l.fillStyle = C[0]; l.fillRect(x - 1, y - 1, 2, 2);
            l.fillStyle = T(k % 2) ? C[2] : C[1]; l.fillRect(x - 1, y - 1, 1, 1);
          }
          if (fast > 0) foreach (var q in new double[] { 2, 1 }) spr(name, (fr + q) % 4, Round(bx - b.vx * 0.022 * q * PPU), Round(by - b.vy * 0.022 * q * PPU), false, false, (0.42 - q * 0.14) * fast);   // whipping round: fading copies
          if (rage) glow(bx, by, 12, "rgba(255,90,60,A)", 0.45 + 0.15 * Sin(s.t * 18));
          spr(name, fr, bx, by, false, false);
        }
        // Пленный стрелок: tied, he stands bound to a stake, struggling now and then, a «!» bobbing over him; the hero's cutting
        // shakes the stake. Freed, he walks at the hero's back with his bow, drawing it as he shoots; leaving, he fades away
        // Знак ловчего: four red corner brackets round the marked foe, breathing, snapping in from wide when it is marked,
        // and a small red arrowhead bobbing over its head. Drawn over the night, so the mark is never lost in the dark
        static void markCorners(double cx, double cy, double hw, double hh, double arm, double a)
        {
          l.globalAlpha = a;
          foreach (var (o, c) in new (double, string)[] { (1, "#3a0a10"), (0, "#ff5a48") }) {   // a dark shadow under the red, so it reads on snow and on ash
            l.fillStyle = c;
            foreach (var (sx, sy) in new (double, double)[] { (-1, -1), (1, -1), (-1, 1), (1, 1) }) {
              double x = Round(cx + sx * hw) + o; double y = Round(cy + sy * hh) + o;
              l.fillRect(sx < 0 ? x : x - arm + 1, y, arm, 1);
              l.fillRect(x, sy < 0 ? y : y - arm + 1, 1, arm);
            }
          }
          l.globalAlpha = 1;
        }
        // Связующая элита: a glowing chain from its middle to each foe it holds, thrown out link by link over a fifth of a
        // second; it sags when the foe is near and pulls taut (flickering red) as the foe strays toward `snap`. A blow on
        // the elite sends a bright bead down every chain to the foe that takes its share; a gold shackle rings that foe's feet
        // Заговорённая элита: a thread of jade light from the charm stone's head to its elite, wavering, with motes running
        // down it to the elite (the charm flowing in); it flickers when the stone is chipped. Over the night and the crowd
        static void drawCharms(Game s, Func<double, double> X, Func<double, double> Y)
        {
          for (var (l_c, i_c) = (s.charms, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
            if (c.dead) continue;
            var e = s.enemies.Find(o => o.id == c.charmOf && !o.dead);
            if (!T(e)) continue;
            var ax = X(c.x); var ay = Y(c.y) - 14; var bx = X(e.x); var by = Y(e.y); double len = Hypot(bx - ax, by - ay);
            if (len < 6) continue;
            if (Max(ax, bx) < -20 || Min(ax, bx) > W + 20 || Max(ay, by) < -20 || Min(ay, by) > H + 20) continue;
            var nx = -(by - ay) / len; var ny = (bx - ax) / len; double grow = Min(1, c.t / 0.35);
            double hit = Max(0, 1 - (s.t - c.restAt) / 0.25); var dim = hit > 0 && T(Floor(s.t * 30) % 2) ? 0.5 : 1;
            double n = Max(2, Round(len / 1.5)); double upto = Round(n * grow);
            (double, double) P(double i)
            {
              var u = i / n; double w = Sin(u * PI) * (1.6 + Sin(s.t * 3 + c.id) * 0.8) * Sin(u * 9 - s.t * 7);
              return (ax + (bx - ax) * u + nx * w, ay + (by - ay) * u + ny * w);
            }
            l.globalCompositeOperation = "lighter";
            for (int i = 0; i <= upto; i += 4) { var (x, y) = P(i); glow(x, y, 6, "rgba(90,230,190,A)", 0.16 * dim); }
            l.globalCompositeOperation = "source-over";
            l.globalAlpha = dim;
            l.fillStyle = "rgba(8,34,26,0.6)";   // a dark underline, so it shows on snow and sand
            for (int i = 0; i <= upto; i++) { var (x, y) = P(i); l.fillRect(Round(x), Round(y) + 1, 1, 1); }
            for (int i = 0; i <= upto; i++) {
              var (x, y) = P(i); var run = (i + Floor(s.t * 24)) % 14;
              l.fillStyle = run < 2 ? "#dcfff2" : "#7ff0c8"; l.fillRect(Round(x), Round(y), 1, 1);
            }
            l.globalAlpha = 1;
            if (grow >= 1) for (int j = 0; j < 3; j++) {   // motes running down to the elite
              var q = (s.t * 0.9 + (double)j / 3 + c.id * 0.13) % 1; var (x, y) = P(Round(q * n));
              l.fillStyle = "#dcfff2"; l.fillRect(Round(x) - 1, Round(y) - 1, 2, 2);
              l.fillStyle = "#7ff0c8"; l.fillRect(Round(x - (bx - ax) / len * 3), Round(y - (by - ay) / len * 3), 1, 1);
            }
          }
        }
        // Испытание «Матёрые»: a foe's rank in red chevrons over its head (the top rank gold-edged and glowing), over the crowd
        static readonly string[] RANK_ROWS = new[] { "..1..", ".1.1.", "1...1" };
        static void rankMark(double x, double y, string col)
        {
          l.fillStyle = "#1a0a10";   // a dark drop under each stroke, so it reads on snow and sand
          for (int j = 0; j < 3; j++) for (int i = 0; i < 5; i++) if (RANK_ROWS[j][i] == '1') l.fillRect(x + i - 2, y + j + 1, 1, 1);
          l.fillStyle = col;
          for (int j = 0; j < 3; j++) for (int i = 0; i < 5; i++) if (RANK_ROWS[j][i] == '1') l.fillRect(x + i - 2, y + j, 1, 1);
        }
        // Чёрная кошка: her trail on the ground: small paw prints, left and right by turns, along the part she has run, each
        // with a faint violet glow so it shows on ash and in the mines; the trail fades over its last second
        static void catGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var c = s.cat; var K = CONFIG.omen.cat; double fade = c.d < c.len ? 1 : Max(0, Min(1, (K.life - c.t) / 1));
          if (fade <= 0) return;
          var pts = new List<(double, double)>();
          for (double d = 2, i = 0; d < c.d; d += 4.5, i++) {
            double o = i % 2 != 0 ? 1.2 : -1.2, x = Round(X(c.x + c.ux * d + c.nx * o)), y = Round(Y(c.y + c.uy * d + c.ny * o));
            if (x > -4 && y > -4 && x < W + 4 && y < H + 4) pts.Add((x, y));
          }
          l.globalCompositeOperation = "lighter";
          foreach (var (x, y) in pts) glow(x, y, 4, "rgba(170,130,255,A)", 0.22 * fade);
          l.globalCompositeOperation = "source-over";
          l.globalAlpha = 0.85 * fade;
          foreach (var (x, y) in pts) { l.fillStyle = "#1a1226"; l.fillRect(x - 1, y, 2, 1); l.fillRect(x - 1, y - 1, 1, 1); l.fillRect(x + 1, y - 1, 1, 1); l.fillStyle = "#b496f0"; l.fillRect(x, y - 1, 1, 1); }
          l.globalAlpha = 1;
        }
        // the cat herself, over the crowd and the night: a soft violet halo, her shadow, the running cat, her yellow eyes glinting
        static void drawCat(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var c = s.cat;
          if (c.d >= c.len) return;
          double x = X(c.x + c.ux * c.d), y = Y(c.y + c.uy * c.d);
          if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return;
          double fr = Floor(s.t * 14) % 4; bool flip = c.ux < 0;
          l.globalCompositeOperation = "lighter"; glow(x, y - 3, 12, "rgba(150,110,255,A)", 0.3); l.globalCompositeOperation = "source-over";
          shadow(x, y + 2, 9);
          spr("blackcat", fr, x, Round(y - 4 - (fr % 2)), flip, false);
          double ex = Round(x + (flip ? -6 : 6)), ey = Round(y - 6 - (fr % 2));
          l.globalCompositeOperation = "lighter"; glow(ex, ey, 3, "rgba(255,224,64,A)", 0.6); l.globalCompositeOperation = "source-over";
        }
        // a jinxed foe: a small black cat's head with yellow eyes bobbing over it, rimmed in violet so it reads on any ground;
        // it blinks out over the last second
        static void drawJinx(Game s, Func<double, double> X, Func<double, double> Y)
        {
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (!(e.jinxT > 0) || e.dead || e.under) continue;
            if (e.jinxT < 1 && Floor(s.t * 10) % 2 != 0) continue;
            double sx = Round(X(e.x)), sy = Y(e.y);
            if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 40) continue;
            var d = ENEMIES[e.type]; var sp = SP[Or(e.spr, d.sprite)]; double ek = e.elite ? eliteScale(d.sprite) : 1, hh = (T(sp) ? sp[0].h : 12) * ek;
            double top = Round(sy - hh / 2 - 9 + Sin(s.t * 5 + e.id) * 1.2) - (e.fearT > 0 ? 9 : 0);
            l.fillStyle = "rgba(184,150,240,0.75)";   // the rim
            l.fillRect(sx - 4, top + 1, 9, 4); l.fillRect(sx - 3, top + 5, 7, 1); l.fillRect(sx - 3, top - 1, 2, 2); l.fillRect(sx + 2, top - 1, 2, 2);
            l.fillStyle = "#0c0812";
            l.fillRect(sx - 3, top + 1, 7, 3); l.fillRect(sx - 2, top + 4, 5, 1); l.fillRect(sx - 3, top, 1, 1); l.fillRect(sx + 3, top, 1, 1); l.fillRect(sx - 2, top, 1, 1); l.fillRect(sx + 2, top, 1, 1);
            l.fillStyle = "#ffe040"; l.fillRect(sx - 2, top + 2, 1, 1); l.fillRect(sx + 2, top + 2, 1, 1);
          }
        }
        // Страшная личина: a scared foe shakes, a pale «!!» jumps over its head and drops of cold sweat fly off it
        static void drawFrights(Game s, Func<double, double> X, Func<double, double> Y)
        {
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (!(e.fearT > 0) || e.dead) continue;
            var sx = X(e.x); var sy = Y(e.y);
            if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 40) continue;
            var d = ENEMIES[e.type]; var sp = SP[Or(e.spr, d.sprite)]; var hh = T(sp) ? sp[0].h : 12; var k = e.fearT / CONFIG.hero.dread.t;
            var top = Round(sy - (double)hh / 2 - 9 - (T(e.vet) ? e.vet * 3 + 2 : 0) - (k > 0.85 ? (1 - k) * 20 : 3) + (Floor(s.t * 12 + e.id) % 2));
            foreach (var ox in new double[] { -2, 1 }) {   // «!!»
              l.fillStyle = "#1a0a24"; l.fillRect(sx + ox, top + 1, 2, 4); l.fillRect(sx + ox, top + 6, 2, 2);
              l.fillStyle = "#efe0ff"; l.fillRect(sx + ox, top, 1, 4); l.fillRect(sx + ox, top + 5, 1, 1);
            }
            for (int i = 0; i < 2; i++) {   // sweat drops flung up and back off its head
              var q = (s.t * 2.2 + i * 0.5 + e.id * 0.17) % 1; var side = (T(i) ? 1 : -1) * (e.cdx < 0 ? -1 : 1);
              l.globalAlpha = 1 - q; l.fillStyle = "#bfe6ff";
              l.fillRect(Round(sx + side * (4 + q * 6)), Round(sy - (double)hh / 2 + 1 - Sin(q * PI) * 6 + q * 4), 1, 2);
            }
            l.globalAlpha = 1;
          }
        }
        // Колдовская свирель: a spellbound foe has two green notes going round over its head and a ring of green motes round its
        // feet; both fade as the spell runs out
        static readonly string[] NOTE_ROWS = new[] { ".11", ".1.", ".1.", "11.", "11." };
        static void pipeNote(double x, double y, string col)
        {
          l.fillStyle = "#0c2014";
          for (int j = 0; j < 5; j++) for (int i = 0; i < 3; i++) if (NOTE_ROWS[j][i] == '1') l.fillRect(x + i, y + j + 1, 1, 1);
          l.fillStyle = col;
          for (int j = 0; j < 5; j++) for (int i = 0; i < 3; i++) if (NOTE_ROWS[j][i] == '1') l.fillRect(x + i, y + j, 1, 1);
        }
        static void drawThralls(Game s, Func<double, double> X, Func<double, double> Y)
        {
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.thrall == null || e.dead) continue;
            var sx = X(e.x); var sy = Y(e.y);
            if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 40) continue;
            var d = ENEMIES[e.type]; var sp = SP[Or(e.spr, d.sprite)]; var hh = T(sp) ? sp[0].h : 12; var a = Min(1, e.thrall.t / 0.6);
            var rx = Max(5, e.r * PPU + 2); var ry = rx * 0.45; var fy = sy + (double)hh / 2 - 1;
            l.globalCompositeOperation = "lighter"; glow(sx, fy, rx + 4, "rgba(90,255,140,A)", 0.3 * a); l.globalCompositeOperation = "source-over";   // a green glow it stands in
            l.globalAlpha = a;
            for (int i = 0; i < 10; i++) {   // motes round its feet
              var an = s.t * 3 + (double)i / 10 * PI * 2;
              l.fillStyle = i % 2 != 0 ? "#7cf0a0" : "#d8ffd0";
              l.fillRect(Round(sx + Cos(an) * rx), Round(fy + Sin(an) * ry), 1, 1);
            }
            var top = sy - (double)hh / 2 - 9 - (T(e.vet) ? e.vet * 3 + 2 : 0);
            for (int i = 0; i < 2; i++) {   // notes round its head
              var an = s.t * 2.5 + i * PI + e.id;
              pipeNote(Round(sx - 1 + Cos(an) * 6), Round(top + Sin(an) * 2), i != 0 ? "#9cf7b4" : "#e4ffd8");
            }
            l.globalAlpha = 1;
          }
        }
        static void drawRanks(Game s, Func<double, double> X, Func<double, double> Y)
        {
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (!T(e.vet) || e.dead || e.under || T(e.blink) || e.quiltN > 0) continue;
            var sx = X(e.x); var sy = Y(e.y);
            if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 40) continue;
            var d = ENEMIES[e.type]; var sp = SP[Or(e.spr, d.sprite)]; var hh = T(sp) ? sp[0].h : 12; double top = Round(sy - (double)hh / 2 - 6 - (e.vet - 1) * 3);
            if (e.vet >= CONFIG.seasoned.max) { l.globalCompositeOperation = "lighter"; glow(sx, top + 4, 8, "rgba(255,70,50,A)", 0.3 + Sin(s.t * 6 + e.id) * 0.1); l.globalCompositeOperation = "source-over"; }
            for (int k = 0; k < e.vet; k++) rankMark(sx, top + k * 3, e.vet >= CONFIG.seasoned.max ? (k == 0 ? "#ffd54a" : "#ff6a3a") : "#ff4a4a");
          }
        }
        const string CHAIN_DARK = "#3a2206"; const string CHAIN_LO = "#c47a1e"; const string CHAIN_HI = "#ffe08a";
        // Кандальная элита: the iron chain from its fist to the cuff on the hero's ankle. Slack, it sags; taut, it runs straight,
        // shivers and glows red with the strain. In its last second the cuff blinks: it is about to spring open
        static readonly string[] CHAIN_IRON = new[] { "#1c2032", "#7c88a8", "#d8e0f0" };
        static void ironLinks(List<(double x, double y)> pts, bool red)
        {
          for (int i = 0; i < pts.Count; i++) { var (x, y) = pts[i];
            double px = Round(x); double py = Round(y);
            if (i % 2 == 0) {   // a link face-on
              l.fillStyle = CHAIN_IRON[0]; l.fillRect(px - 2, py - 1, 4, 3);
              l.fillStyle = T(red) ? "#ff8a6a" : CHAIN_IRON[1]; l.fillRect(px - 1, py - 1, 2, 1); l.fillRect(px - 2, py, 1, 1); l.fillRect(px + 1, py, 1, 1); l.fillRect(px - 1, py + 1, 2, 1);
              l.fillStyle = CHAIN_IRON[2]; l.fillRect(px - 1, py - 1, 1, 1);
            } else {   // edge-on
              l.fillStyle = CHAIN_IRON[0]; l.fillRect(px - 1, py - 1, 3, 2);
              l.fillStyle = T(red) ? "#ffc0a8" : CHAIN_IRON[2]; l.fillRect(px - 1, py - 1, 2, 1);
            }
          }
        }
        // Искра в склянке: a crackling pixel thread from (x0, y0) to (x1, y1), its kinks jumping every frame `fr`: a dark
        // under-line (it reads on snow and sand too), a mint fringe, a pale (or, fresh, white) core
        static void joltLine(double x0, double y0, double x1, double y1, double seed, double a, bool core, double fr)
        {
          var L = Or(Hypot(x1 - x0, y1 - y0), 1); double n = Max(2, Round(L / 6)); var nx = -(y1 - y0) / L; var ny = (x1 - x0) / L; var pts = new List<(double, double)> { (x0, y0) };
          for (int i = 1; i <= n; i++) { var k = i / n; var w = i < n ? (hash(seed * 7 + i, fr) - 0.5) * 7 : 0; pts.Add((x0 + (x1 - x0) * k + nx * w, y0 + (y1 - y0) * k + ny * w)); }
          foreach (var pass in new double[] { 0, 1, 2 }) {
            l.globalAlpha = a * (pass == 1 ? 0.6 : pass == 0 ? 0.7 : 1);
            l.fillStyle = pass == 0 ? "#0c2a30" : pass == 1 ? "#3ee0b4" : T(core) ? "#ffffff" : "#c4fff2";
            for (int i = 1; i < pts.Count; i++) {
              var (px, py) = pts[i - 1]; var (qx, qy) = pts[i]; double m = Max(1, Round(Max(Abs(qx - px), Abs(qy - py))));
              for (int j = 0; j <= m; j++) {
                double x = Round(px + (qx - px) * j / m); double y = Round(py + (qy - py) * j / m);
                if (pass == 0) l.fillRect(x, y + 1, 1, 1);
                else if (pass == 1) { l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3); }
                else l.fillRect(x, y, 1, 1);
              }
            }
          }
          l.globalAlpha = 1;
        }
        static void drawShackle(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var c = s.shackle;
          if (!T(c) || s.over) return;
          var e = s.enemies.Find(o => o.id == c.by && !o.dead);
          if (!T(e)) return;
          var h = s.hero; var hsp = SP[heroSprite(s)]; var ex = X(e.x); var ey = Y(e.y) + 2; var hx = X(h.x); var hy = Y(h.y) + Round((double)(T(hsp) ? hsp[0].h : 20) / 2) - 3;   // to his ankle
          double len = Hypot(hx - ex, hy - ey); double d = Hypot(h.x - e.x, h.y - e.y);
          if (len < 3) return;
          double grow = Min(1, c.age / 0.12); double strain = Max(0, Min(1, (d - (c.L - 6)) / 6));   // the chain flies out to him over its first frames
          double sag = Min(14, Max(0, c.L - d) * PPU * 0.5) * (1 - strain); var qx = (ex + hx) / 2; var qy = (ey + hy) / 2 + sag * 2;
          var nx = -(hy - ey) / len; var ny = (hx - ex) / len; var jit = strain > 0.5 ? (T(Floor(s.t * 30) % 2) ? 1 : -1) * 0.8 : 0;
          (double, double) P(double u)
          {
            var a = 1 - u;
            return (a * a * ex + 2 * a * u * qx + u * u * hx + nx * jit * Sin(u * PI), a * a * ey + 2 * a * u * qy + u * u * hy + ny * jit * Sin(u * PI));
          }
          double n = Max(2, Round(len / 2.5)); double upto = Round(n * grow); var pts = new List<(double x, double y)>();
          for (int i = 0; i <= upto; i++) pts.Add(P(i / n));
          if (strain > 0) {   // pulled tight: a red glow of strain along it
            l.globalCompositeOperation = "lighter";
            for (int i = 0; i < pts.Count; i += 3) glow(pts[i].x, pts[i].y, 6, "rgba(255,90,60,A)", 0.25 * strain);
            l.globalCompositeOperation = "source-over";
          }
          ironLinks(pts, strain > 0.6 && T(Floor(s.t * 10) % 2));
          l.fillStyle = CHAIN_IRON[0]; l.fillRect(Round(ex) - 2, Round(ey) - 2, 5, 5); l.fillStyle = CHAIN_IRON[1]; l.fillRect(Round(ex) - 1, Round(ey) - 1, 3, 3);   // its fist round the end
          if (grow < 1) return;
          var last = c.t < 1 && T(Floor(s.t * 12) % 2);   // the cuff
          l.strokeStyle = CHAIN_IRON[0]; l.lineWidth = 3; l.beginPath(); l.ellipse(hx, hy, 4, 2, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = last ? "#ffffff" : strain > 0.6 ? "#ff8a6a" : CHAIN_IRON[1]; l.lineWidth = 1; l.beginPath(); l.ellipse(hx, hy, 4, 2, 0, 0, PI * 2); l.stroke();
          l.fillStyle = CHAIN_IRON[2]; l.fillRect(Round(hx) - 3, Round(hy) - 2, 2, 1);
        }
        // Испытание «Око сумрака»: an eye on the ground round the hero. `stareOpen`: how far its lids are apart, 0..1: a third a
        // beat while it opens, wide as it looks. The first pass, under everything: the dark between the lids, the iris with the
        // hero in its pupil, the lids and lashes. The second, over the night and the crowd: the field outside the lids goes dim
        // while it looks, the lids and the iris once more, thin; three lights over his head count the beats
        const string STARE_LID = "#b98cff", STARE_IRIS = "#ffcf5a", STARE_RED = "#ff5a4a";
        static double stareEase(double q) { q = Max(0, Min(1, q)); return q * (2 - q); }
        static double stareOpen(Stare w)
        {
          var C = CONFIG.stare;
          if (w.st == "open") { double b = w.t / C.warn * C.beats, i = Floor(b); return Min(0.84, (i + stareEase((b - i) * 2.4)) / C.beats * 0.84); }
          return w.st == "look" ? 0.84 + 0.16 * stareEase(w.t / 0.12) : 1 - stareEase(w.t / C.shut);
        }
        static void drawStare(Game s, Func<double, double> X, Func<double, double> Y, bool over)
        {
          var w = s.stare; var C = CONFIG.stare; double R = Round(C.r * PPU), H0 = C.h * PPU, cx = Round(X(w.x)), cy = Round(Y(w.y)), o = stareOpen(w); bool look = w.st == "look";
          double born = w.st == "open" ? Min(1, w.t / 0.3) : 1, a = w.st == "shut" ? 1 - w.t / C.shut * 0.6 : born, reach = 2 * Max(2, Round(R / 2 * (w.st == "open" ? 0.3 + 0.7 * Min(1, w.t / 0.35) : 1)));   // it grows out from the middle
          double half(double dx) { double u = dx / reach; return H0 * o * (1 - u * u); }   // a lid's height at dx,
          double sag(double dx) { double u = dx / reach; return (1 - o) * H0 * 0.2 * (1 - u * u); }   // and how the shut lids hang
          bool red = w.seen && look; string lid = red ? STARE_RED : STARE_LID, hue = red ? STARE_RED : look ? STARE_IRIS : "#c9a0ff";
          if (over && look) {   // all but what lies between the lids goes dim
            double k = Min(1, w.t / 0.15) * 0.42;
            l.fillStyle = ("rgba(14,4,30," + (k.toFixed(3)) + ")");
            if (cx - R > 0) l.fillRect(0, 0, cx - R, H);
            if (cx + R < W) l.fillRect(cx + R, 0, W - cx - R, H);
            for (double dx = -R; dx < R; dx += 2) { double h = Round(half(dx + 1)); l.fillRect(cx + dx, 0, 2, Max(0, cy - h)); l.fillRect(cx + dx, cy + h, 2, Max(0, H - cy - h)); }
          }
          if (!over) {   // between the lids: a deep violet, a pale light over it while it looks
            l.fillStyle = ("rgba(24,8,46," + (((look ? 0.4 : 0.5) * a).toFixed(3)) + ")");
            for (double dx = -reach; dx < reach; dx += 2) { double h = Round(half(dx + 1)); if (h > 0) l.fillRect(cx + dx, Round(cy + sag(dx + 1)) - h, 2, h * 2); }
          }
          // the iris: round the hero's feet, held between the lids; it draws together as it looks, its rim runs out with the time left
          double hx = Round(X(s.hero.x)), hy = Round(Y(s.hero.y + CONFIG.bog.foot)), lx = Max(-R * 0.75, Min(R * 0.75, hx - cx)), ly = Max(-half(lx) * 0.5, Min(half(lx) * 0.5, hy - cy));
          double ix = cx + lx, iy = Round(cy + ly + sag(lx)), q = look ? Min(1, w.t / C.look) : 0, r = (look ? 50 - 12 * Min(1, w.t / 0.3) : 50) + (red ? Sin(s.t * 40) * 1.5 : 0), sq = 0.62;
          bool inside(double x, double y) => Abs(x - cx) < reach && Abs(y - cy - sag(x - cx)) < half(x - cx) - 1;
          if (o > 0.06) {
            if (!over) for (double dy = -Ceil(r * sq); dy < r * sq; dy += 2) {   // its body, and the pupil he stands in
              double t = dy / (r * sq), wd = r * Sqrt(Max(0, 1 - t * t)), tp = dy / (r * 0.36 * sq), wp = Abs(tp) < 1 ? r * 0.36 * Sqrt(1 - tp * tp) : 0;
              for (int j = 0; j < 2; j++) {
                double ww = j != 0 ? wp : wd;
                if (ww < 1) continue;
                double x0 = Round(ix - ww), x1 = Round(ix + ww); while (x0 < x1 && !inside(x0, iy + dy)) x0++; while (x1 > x0 && !inside(x1, iy + dy)) x1--;
                l.globalAlpha = (j != 0 ? 0.55 : 0.24) * a; l.fillStyle = j != 0 ? "#12061e" : hue; if (x1 > x0) l.fillRect(x0, iy + dy, x1 - x0, 2);
              }
            }
            if (!over) for (int i = 0; i < 40; i++) {   // the spokes of the iris
              double g = i / 40.0 * PI * 2 + s.t * (look ? 0.5 : 0.15), c = Cos(g), sn = Sin(g) * sq, r0 = r * (i % 2 != 0 ? 0.5 : 0.42), r1 = r * (i % 2 != 0 ? 0.8 : 0.94);
              l.fillStyle = hue; l.globalAlpha = (i % 2 != 0 ? 0.34 : 0.5) * a * (look ? 1.3 : 1);
              for (double d = r0; d < r1; d += 2) { double x = Round(ix + c * d), y = Round(iy + sn * d); if (inside(x, y)) l.fillRect(x, y, 2, 1); }
            }
            double n = 72, left = look ? Ceil(n * (1 - q)) : n;
            for (int i = 0; i < n; i++) {   // its rim
              double g = -PI / 2 + i / n * PI * 2, x = Round(ix + Cos(g) * r), y = Round(iy + Sin(g) * r * sq);
              if (!inside(x, y)) continue;
              bool on = i < left;
              l.globalAlpha = a * (over ? 0.5 : 1) * (on ? 1 : 0.25); l.fillStyle = "#12061e"; l.fillRect(x - 1, y, 4, 2); l.fillStyle = on ? hue : "#6a4a90"; l.fillRect(x, y, 2, 1);
            }
            if (!over) for (int i = 0; i < 28; i++) { double g = i / 28.0 * PI * 2, x = Round(ix + Cos(g) * r * 0.36), y = Round(iy + Sin(g) * r * 0.36 * sq); if (inside(x, y)) { l.globalAlpha = 0.8 * a; l.fillStyle = "#12061e"; l.fillRect(x - 1, y - 1, 3, 2); } }   // the pupil's edge
          }
          // the lids: a dark edge, the violet line, lashes fanning out of them
          void line(string c, double th, double al) {
            l.globalAlpha = al * a; l.fillStyle = c;
            for (double dx = -reach; dx < reach; dx += 2) { double h = half(dx + 1), y = sag(dx + 1); l.fillRect(cx + dx, Round(cy + y - h - th / 2), 2, th); if (o > 0.03) l.fillRect(cx + dx, Round(cy + y + h - th / 2), 2, th); }
          }
          if (over) line(lid, 1, 0.55); else { line("#12061e", 6, 0.6); line(red ? "#a01e3a" : "#7a4ac8", 4, 0.9); line(red ? "#ffb0a0" : "#dcc0ff", 1, 0.95); }
          if (!over) for (int j = 0; j < 2; j++) for (int i = -4; i <= 4; i++) {
            if (j != 0 && i % 2 != 0 || born < 1) continue;   // fewer below
            double dx = i * reach / 5, up = j != 0 ? 1 : -1, y0 = cy + sag(dx) + up * half(dx), L = (j != 0 ? 6 : 11) + 3 * Sin(s.t * 3 + i) * (look ? 0 : 0.4), bx = i * (j != 0 ? 0.8 : 1.3);
            for (int p = 0; p < 2; p++) {
              double th = p != 0 ? 2 : 3; l.globalAlpha = (p != 0 ? 0.9 : 0.5) * a; l.fillStyle = p != 0 ? lid : "#12061e";
              for (int d = 2; d < L; d++) l.fillRect(Round(cx + dx + bx * d / 3) - 1, Round(y0 + up * d), th, 1);
            }
          }
          l.globalAlpha = 1;
          if (over && w.st == "open") for (int i = 0; i < C.beats; i++) {   // the beats, over his head
            bool on = i <= w.beat; double last = i == w.beat ? Max(0, 1 - (w.t / C.warn * C.beats - i) * 3) : 0, x = Round(X(s.hero.x)) + (i - (C.beats - 1) / 2) * 9 - 2, y = Round(Y(s.hero.y)) - 38 - Round(last * 3);
            l.fillStyle = "#12061e"; l.fillRect(x - 1, y - 1, 7, 7); l.fillStyle = on ? last > 0.4 ? "#ffffff" : STARE_IRIS : "#4a3468"; l.fillRect(x, y, 5, 5); if (on) { l.fillStyle = "#fff2c0"; l.fillRect(x + 1, y + 1, 2, 1); }
          }
        }
        // Элита-подменыш: two threads between it and the hero, each bowed out to its own side, sparks running along them: his
        // (blue) to its place, its own (coral) to his. A pale outline of each already stands where he will be, a ring turning at
        // its feet; the threads pale and tremble as he nears the end of their reach. In the air each trails its thread behind it
        static readonly string[] SWAP_HUE = { "#7ee8ff", "#ff9a70" };
        static void swapDot(double x, double y, string c, double a, bool big = false)
        {
          x = Round(x); y = Round(y);
          l.globalAlpha = a * 0.6; l.fillStyle = "#0c0a18"; l.fillRect(x - 1, y - 1, big ? 5 : 4, big ? 5 : 4);
          l.globalAlpha = a; l.fillStyle = c; l.fillRect(x, y, big ? 3 : 2, big ? 3 : 2);
        }
        static void drawSwap(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var Tr = CONFIG.elite.traits["swap"]; var h = s.hero;
          if (s.over) return;
          if (s.swap != null) {
            var w = s.swap; double q = Min(1, w.t / Tr.air), x0 = X(w.x0), y0 = Y(w.y0), dx = X(w.x1) - x0, dy = Y(w.y1) - y0;
            for (int i = 0; i < 18; i++) {
              double v = q - i * 0.035; if (v < 0) break;
              double k = v * v * (3 - 2 * v), o = Sin(v * PI) * Tr.bow, up = Sin(v * PI), a = 0.9 * (1 - i / 18.0);
              swapDot(x0 + dx * k - dy * o, y0 + dy * k + dx * o - up * 30 + 6, SWAP_HUE[0], a, i < 5);
              swapDot(x0 + dx * (1 - k) + dy * o, y0 + dy * (1 - k) - dx * o - up * 24 + 6, SWAP_HUE[1], a, i < 5);
            }
            l.globalAlpha = 1;
            return;
          }
          for (int i_e = 0; i_e < s.enemies.Count; i_e++) {
            var e = s.enemies[i_e];
            if (e.dead || e.trait != "swap" || !(e.swapT > 0)) continue;
            double k = 1 - e.swapT / Tr.windup, d = Hypot(h.x - e.x, h.y - e.y), pull = Max(0, Min(1, (d / Tr.near - 0.95) / (Tr.slip - 0.95)));
            double hx = X(h.x), hy = Y(h.y), ex = X(e.x), ey = Y(e.y), dx = ex - hx, dy = ey - hy, len = Or(Hypot(dx, dy), 1), n = Max(6, Round(len / 5));
            double grow = Min(1, k * 4), a = (0.6 + 0.4 * k) * (1 - 0.55 * pull), march = s.t * (16 + 26 * k); bool last = e.swapT < 0.22 && Floor(s.t * 18) % 2 != 0;
            for (int j = 0; j < 2; j++) {
              double m = Max(1, Round(n * grow));
              (double, double) P(double i) {   // each grows out from its own end
                double u = i / n, v = j != 0 ? 1 - u : u, o = Sin(v * PI) * Tr.bow * (1 - 0.6 * pull) * (j != 0 ? -1 : 1), jit = pull > 0.4 ? Sin(s.t * 60 + i * 2) * 1.5 * pull : 0;
                return (hx + dx * v - dy * o - dy / len * jit, hy + dy * v + dx * o + dx / len * jit + 6);
              }
              for (int g = 0; g < 2; g++) {
                l.strokeStyle = g == 0 ? "#0c0a18" : last ? "#ffffff" : SWAP_HUE[j]; l.lineWidth = g == 0 ? 4 : 2; l.globalAlpha = a * (g == 0 ? 0.5 : 1); l.beginPath();
                var (px, py) = P(0); l.moveTo(px, py);
                for (int i = 1; i <= m; i++) { var (x, y) = P(i); l.lineTo(x, y); }
                l.stroke();
              }
              for (double i = ((march % 7) + 7) % 7; i < m; i += 7) { var (x, y) = P(i); swapDot(x - 1, y - 1, "#ffffff", a, true); }   // sparks running along it
            }
            l.globalAlpha = 1; l.lineWidth = 1;
            void rg(double x, double y, double r, string c) {
              l.strokeStyle = "#0c0a18"; l.globalAlpha = 0.5 * a; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y, r, r * 0.45, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = last ? "#ffffff" : c; l.globalAlpha = a; l.lineWidth = 1; l.setLineDash(new double[] { 4, 3 }); l.lineDashOffset = -march; l.beginPath(); l.ellipse(x, y, r, r * 0.45, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[] {  });
            }
            var es = SP[ENEMIES[e.type].sprite][0]; double z = (es.w > 24 ? 1.5 : 2) * Or(e.grow, 1); var hs = SP[heroSprite(s)][4]; bool el = hx > ex, hl = h.facing < 0; double eh = Round(es.h * z);
            rg(hx, hy + 12, Max(12, Round(es.w * z * 0.4)), SWAP_HUE[1]); rg(ex, ey + Round(eh / 2) - (z - 1) * 4, Max(12, Round(es.w * z * 0.5)), SWAP_HUE[0]);
            l.globalAlpha = Min(1, k * 2.5) * (0.6 + 0.3 * Sin(s.t * 14));   // who will stand where
            var eo = outlined(el ? es.f : es.n, true); var ho = outlined(hl ? hs.f : hs.n, true);
            l.drawImage(eo, Round(hx - eo.width * z / 2), Round(hy + 12 - eh - z), Round(eo.width * z), Round(eo.height * z));
            l.drawImage(ho, Round(ex - hs.w / 2.0) - 1, Round(ey + eh / 2 - (z - 1) * 4 - hs.h) - 1);
            l.globalAlpha = 1;
          }
        }
        static void drawBinds(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var Tr = CONFIG.elite.traits["bind"];
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.trait != "bind" || !T(e.links) || !T(e.links.Count)) continue;
            var ex = X(e.x); var ey = Y(e.y) + 2; double bead = Max(0, 1 - (s.t - e.bindHit) / 0.22);
            if (ex < -140 || ey < -140 || ex > W + 140 || ey > H + 140) continue;
            for (var (l_k, i_k) = (e.links, 0); i_k < l_k.Count; i_k++) { var k = l_k[i_k];
              var m = s.enemies.Find(o => o.id == k.id && !o.dead);
              if (!T(m)) continue;
              var mx = X(m.x); var my = Y(m.y) + 1; double len = Hypot(mx - ex, my - ey);
              if (len < 4) continue;
              double taut = Max(0, Min(1, (Hypot(m.x - e.x, m.y - e.y) / Tr.snap - 0.72) / 0.28));
              double sag = Min(10, len * 0.16) * (1 - taut); double grow = Min(1, (s.t - k.t) / 0.2);
              var qx = (ex + mx) / 2; var qy = (ey + my) / 2 + sag * 2;   // the control point of the sagging curve
              (double, double) P(double u)
              {
                var a = 1 - u;
                return (a * a * ex + 2 * a * u * qx + u * u * mx, a * a * ey + 2 * a * u * qy + u * u * my);
              }
              double n = Max(2, Round(len / 2.5)); double upto = Round(n * grow);
              l.globalCompositeOperation = "lighter";
              for (int i = 0; i <= upto; i += 3) { var (x, y) = P(i / n); glow(x, y, 7, "rgba(255,170,60,A)", 0.16 + 0.14 * taut); }
              l.globalCompositeOperation = "source-over";
              var red = taut > 0.4 && T(Floor(s.t * 12 + k.id) % 2);
              for (int i = 0; i <= upto; i++) {
                var (x, y) = P(i / n); double px = Round(x); double py = Round(y);
                if (i % 2 == 0) {   // a link face-on: a ring with a dark eye
                  l.fillStyle = CHAIN_DARK; l.fillRect(px - 2, py - 1, 4, 3);
                  l.fillStyle = red ? "#ff7a4a" : CHAIN_LO; l.fillRect(px - 1, py - 1, 2, 1); l.fillRect(px - 2, py, 1, 1); l.fillRect(px + 1, py, 1, 1); l.fillRect(px - 1, py + 1, 2, 1);
                  l.fillStyle = CHAIN_HI; l.fillRect(px - 1, py - 1, 1, 1);
                } else {   // and edge-on, a bright bar
                  l.fillStyle = CHAIN_DARK; l.fillRect(px - 1, py - 1, 3, 2);
                  l.fillStyle = red ? "#ffb08a" : CHAIN_HI; l.fillRect(px - 1, py - 1, 2, 1);
                }
              }
              if (grow < 1) {   // the hook at the head of a chain being thrown
                var (x, y) = P(upto / n);
                l.fillStyle = CHAIN_DARK; l.fillRect(Round(x) - 2, Round(y) - 2, 5, 5);
                l.fillStyle = CHAIN_HI; l.fillRect(Round(x) - 1, Round(y) - 1, 3, 3);
                continue;
              }
              var fy = Y(m.y) + Round(m.r * PPU * 0.75); double fr = Max(4, Round(m.r * PPU * 0.7));   // the shackle
              l.strokeStyle = CHAIN_DARK; l.lineWidth = 3; l.beginPath(); l.ellipse(mx, fy, fr, 2.5, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = red ? "#ff7a4a" : CHAIN_LO; l.lineWidth = 1; l.beginPath(); l.ellipse(mx, fy, fr, 2.5, 0, 0, PI * 2); l.stroke();
              l.fillStyle = CHAIN_HI; l.fillRect(Round(mx - fr * 0.6), fy - 2, 2, 1);
              if (bead > 0) {   // a blow's share running down to it
                var (x, y) = P(1 - bead);
                l.globalCompositeOperation = "lighter"; glow(x, y, 9, "rgba(255,210,120,A)", 0.9); l.globalCompositeOperation = "source-over";
                l.fillStyle = "#ffffff"; l.fillRect(Round(x) - 1, Round(y) - 1, 3, 3);
              }
            }
          }
        }
        // Жадная лоза: a thorny green shoot from the hero's hand to each foe it holds, swaying a little and drooping, thorns
        // along it and a leaf here and there; while it reaches out a bright bud leads it. A coil of it rings the foe's middle.
        // Each sip sends a drop of red back down it to the hero. Let go, it withers brown back to the hand. Ненасытный вьюн:
        // darker, red-thorned, and red flowers open along it as its drinking grows
        sealed class VineLook { public string dark, mid, hi, thorn, leaf, bud; }
        static readonly JsMap<VineLook> VINE_LOOK = new JsMap<VineLook> {
          ["vine"] = new VineLook { dark = "#13301a", mid = "#2f7a34", hi = "#7cd04a", thorn = "#e8dca0", leaf = "#5fb45a", bud = "#c8f58a" },
          ["gorge"] = new VineLook { dark = "#2a0f1a", mid = "#4f7a2a", hi = "#a8d860", thorn = "#ff6e5e", leaf = "#3a8a48", bud = "#ff9a8a" } };
        static void drawVines(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero;
          if (s.over) return;
          for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w];
            if (!T(w.vines) || WEAPONS[w.id].kind != "vine") continue;
            var C = VINE_LOOK[T(w.st.ramp) ? "gorge" : "vine"]; var cx = X(h.x); var cy = Y(h.y) + 4 - heroUp(s);
            for (int vi = 0; vi < w.vines.Count; vi++) { var v = w.vines[vi];
              var live = T(v.id); var k = live ? v.k : (Or(v.fk, 0)) * (v.fall / VINE.fall);
              if (k <= 0.02) continue;
              var fx = X(v.x); var fy = Y(v.y) + 2; double a = Atan2(fy - cy, fx - cx);
              var hx = cx + Cos(a) * 6; var hy = cy + Sin(a) * 4;   // it springs from the hero's side that faces its foe, not across him
              var dx = fx - hx; var dy = fy - hy; var len = Or(Hypot(dx, dy), 1); var nx = -dy / len; var ny = dx / len;
              if (Min(hx, fx) > W + 20 || Max(hx, fx) < -20 || Min(hy, fy) > H + 20 || Max(hy, fy) < -20) continue;
              var sway = vi * 1.7 + (live ? 0 : 2);
              (double, double) P(double u)
              {
                double b = Sin(u * PI); double o = Sin(u * len / 6 - s.t * 4 + sway) * 2.2 * b;
                return (hx + dx * u + nx * o, hy + dy * u + ny * o + b * Min(8, len * 0.08));
              };
              double n = Max(2, Ceil(len * k / 1.3));
              if (!live) l.globalAlpha = 0.85;
              var dark = live ? C.dark : "#2e2410"; var mid = live ? C.mid : "#6b5a2e"; var hi = live ? C.hi : "#9a8450";
              for (int i = 0; i <= n; i++) { var (x, y) = P(i / n * k); l.fillStyle = dark; l.fillRect(Round(x) - 1, Round(y) - 1, 3, 3); }
              for (int i = 0; i <= n; i++) { var (x, y) = P(i / n * k); l.fillStyle = mid; l.fillRect(Round(x) - 1, Round(y), 2, 1); l.fillStyle = hi; l.fillRect(Round(x), Round(y) - 1, 1, 1); }
              for (double d = 7, j = 0; d < len * k - 3; d += 5, j++) {   // thorns, by turns on each side, and a leaf every few
                var u = d / len; var (x, y) = P(u); var sd = T(j % 2) ? 1 : -1;
                if (j % 3 == 1) { l.fillStyle = live ? C.leaf : "#7a6634"; l.fillRect(Round(x + nx * sd * 3) - 1, Round(y + ny * sd * 3) - 1, 2, 2); }
                else { l.fillStyle = live ? C.thorn : "#8a7a58"; l.fillRect(Round(x + nx * sd * 2), Round(y + ny * sd * 2), 1, 1); }
              }
              if (T(w.st.ramp) && live && T(v.sips)) {   // Ненасытный вьюн: red flowers open along it as it drinks harder
                double fl = Min(4, Floor((Min(w.st.rampMax, 1 + w.st.ramp * v.sips) - 1) / (w.st.rampMax - 1) * 4 + 0.001));
                for (int i = 0; i < fl; i++) {
                  var (x, y) = P((double)(i + 1) / 5); double px = Round(x); double py = Round(y) - 1;
                  l.fillStyle = "#861b2c"; l.fillRect(px - 1, py - 1, 3, 3);
                  l.fillStyle = "#ff6e5e"; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
                  l.fillStyle = "#ffd36a"; l.fillRect(px, py, 1, 1);
                }
              }
              l.globalAlpha = 1;
              if (!live) continue;
              if (v.k < 1) {   // the bud at its head as it reaches out
                var (x, y) = P(k);
                l.fillStyle = C.dark; l.fillRect(Round(x) - 2, Round(y) - 2, 4, 4);
                l.fillStyle = C.bud; l.fillRect(Round(x) - 1, Round(y) - 1, 2, 2);
                continue;
              }
              var m = s.enemies.Find(o => o.id == v.id); var rr = T(m) ? Max(4, Round(m.r * PPU * 0.8)) : 5;   // the coil round its middle
              l.strokeStyle = C.dark; l.lineWidth = 3; l.beginPath(); l.ellipse(fx, fy, rr, 2.5, 0, 0.1, PI - 0.1); l.stroke();
              l.strokeStyle = C.mid; l.lineWidth = 1; l.beginPath(); l.ellipse(fx, fy, rr, 2.5, 0, 0.1, PI - 0.1); l.stroke();
              l.fillStyle = C.thorn; l.fillRect(Round(fx - rr * 0.5), fy + 3, 1, 1); l.fillRect(Round(fx + rr * 0.6), fy + 2, 1, 1);
              var q = (s.t - (Nz(v.sipT, -9))) / 0.35;
              if (q >= 0 && q < 1) {   // a sip: a drop of red runs back to the hero
                var (x, y) = P(1 - q);
                l.globalCompositeOperation = "lighter"; glow(x, y, 7, "rgba(255,60,70,A)", 0.5); l.globalCompositeOperation = "source-over";
                l.fillStyle = "#40091a"; l.fillRect(Round(x) - 1, Round(y) - 1, 3, 3);
                l.fillStyle = "#cc3434"; l.fillRect(Round(x) - 1, Round(y), 2, 1); l.fillRect(Round(x), Round(y) - 1, 1, 2);
                l.fillStyle = "#ffcabd"; l.fillRect(Round(x), Round(y) - 1, 1, 1);
              }
            }
          }
        }
        // Кварцевый звонарь: while he raises his fork, pale lanes run out from his feet where the ring will open (brighter as the
        // strike nears); then the ring of sound runs out over the floor: a bright band between dim edges, broken at the lanes,
        // with quartz glints at each opening's sides. Over the crowd and the night: where the openings are must always be seen
        static void ringLanes(double cx, double cy, double off, double n, double gw, double L, double a, double r0)
        {
          if (a <= 0.01) return;
          for (int i = 0; i < n; i++) {
            var an = off + i * PI * 2 / n; double ux = Cos(an); double uy = Sin(an);
            l.globalAlpha = a;
            var th = a > 0.5 ? 2 : 1;
            for (double d = Max(6, r0 + 6); d < L; d += 4) { l.fillStyle = "#e2f6ff"; l.fillRect(Round(cx + ux * d), Round(cy + uy * d), 2, th); }
            l.globalAlpha = a * 0.55;
            foreach (var sd in new double[] { -1, 1 }) {
              double ex = Cos(an + sd * gw / 2); double ey = Sin(an + sd * gw / 2);
              for (double d = Max(10, r0 + 6); d < L; d += 7) { l.fillStyle = "#9a86e8"; l.fillRect(Round(cx + ex * d), Round(cy + ey * d), 1, 1); }
            }
          }
          l.globalAlpha = 1;
        }
        // Ветродуй: while he fills his cheeks a pale wedge shows on the sand where he will blow (dotted edges, chevrons creeping
        // out along it, grains drawn in to his mouth); then the sand streams out along it, thinning towards its far end
        static void drawBlasts(Game s, Func<double, double> X, Func<double, double> Y)
        {
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || (e.state != "tell" && e.state != "blow") || double.IsNaN(e.blowA) || !T(ENEMIES[e.type].blow)) continue;
            var K = ENEMIES[e.type].blow; var cx = X(e.x); var cy = Y(e.y); var L = K.len * PPU; var a0 = e.blowA; var tell = e.state == "tell";
            if (cx < -L - 20 || cy < -L - 20 || cx > W + L + 20 || cy > H + L + 20) continue;
            var q = tell ? 1 - e.stateT / K.tell : e.stateT / K.blow; double ux = Cos(a0); double uy = Sin(a0);
            l.globalAlpha = tell ? 0.06 + 0.14 * q : 0.04 + 0.1 * q;
            l.fillStyle = "#fff6dc";
            l.beginPath(); l.moveTo(cx, cy); l.arc(cx, cy, L, a0 - K.arc, a0 + K.arc); l.closePath(); l.fill();
            l.globalAlpha = tell ? 0.3 + 0.55 * q : 0.6 * q;
            l.fillStyle = "#fff3d0";
            foreach (var sd in new double[] { -1, 1 }) { var ex = Cos(a0 + sd * K.arc); var ey = Sin(a0 + sd * K.arc); for (int d = 9; d < L; d += 5) l.fillRect(Round(cx + ex * d), Round(cy + ey * d), 1, 1); }
            for (double an = -K.arc; an <= K.arc; an += 4 / L) l.fillRect(Round(cx + Cos(a0 + an) * L), Round(cy + Sin(a0 + an) * L), 1, 1);
            if (tell) {
              l.strokeStyle = "#fff3d0"; l.lineWidth = 1;
              for (int k = 0; k < 3; k++) {   // chevrons creeping out the way it will blow
                var d = 12 + ((s.t * 1.2 + (double)k / 3) % 1) * (L - 18); var w = 2 + d * Tan(K.arc) * 0.25;
                l.globalAlpha = (0.25 + 0.55 * q) * Sin(PI * ((s.t * 1.2 + (double)k / 3) % 1));
                l.beginPath(); l.moveTo(cx + ux * (d - 3) - uy * w, cy + uy * (d - 3) + ux * w); l.lineTo(cx + ux * d, cy + uy * d); l.lineTo(cx + ux * (d - 3) + uy * w, cy + uy * (d - 3) - ux * w); l.stroke();
              }
              var mx = cx + (e.cdx < 0 ? -7 : 7); var my = cy - 3;   // grains sucked in to its mouth
              for (int i = 0; i < 8; i++) {
                var u = (s.t * 2.2 + (double)i / 8) % 1; var an = i * 2.4 + e.id; var r = 16 * (1 - u) + 1;
                l.globalAlpha = 0.9 * u; l.fillStyle = T(i % 2) ? "#fff0c8" : "#c89a5a";
                l.fillRect(Round(mx + Cos(an) * r), Round(my + Sin(an) * r * 0.8), 1, 1);
              }
            } else {
              l.strokeStyle = "#ffffff"; l.lineWidth = 1;
              for (int k = 0; k < 4; k++) {   // gusts: arcs of wind rushing out along the wedge
                var u = (s.t * 2.4 + (double)k / 4) % 1; var r = 8 + u * (L - 8); var sp = K.arc * (0.35 + 0.3 * hash(k, Floor(s.t * 2.4 + (double)k / 4)));
                l.globalAlpha = Min(1, q * 4) * 0.55 * (1 - u);
                l.beginPath(); l.arc(cx, cy, r, a0 - sp + (hash(k, 3) - 0.5) * K.arc * 0.6, a0 + sp + (hash(k, 3) - 0.5) * K.arc * 0.6); l.stroke();
              }
            }
            if (!tell) for (int i = 0; i < 80; i++) {   // the blast: grains flying out along the wedge
              var u = (s.t * 2.6 + hash(i, e.id % 97)) % 1; var an = a0 + (hash(i, 7) - 0.5) * 2 * K.arc * 0.95;
              var d = 7 + u * (L - 7);
              l.globalAlpha = Min(1, q * 4) * (1 - u * 0.6);
              var gx = cx + Cos(an) * d; var gy = cy + Sin(an) * d - 4 * (1 - u);
              l.fillStyle = i % 3 == 0 ? "#ffffff" : i % 3 == 1 ? "#fff2c8" : "#6a4424";
              if (i % 4 == 0) {   // a streak: a grain smeared along its flight
                l.beginPath(); l.moveTo(gx, gy); l.lineTo(gx - Cos(an) * 7, gy - Sin(an) * 7); l.strokeStyle = l.fillStyle; l.lineWidth = 1; l.stroke();
              } else l.fillRect(Round(gx), Round(gy), T(i % 2) ? 2 : 1, 1);
            }
            l.globalAlpha = 1;
          }
        }
        static void drawRings(Game s, Func<double, double> X, Func<double, double> Y)
        {
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.state != "tell" || !T(ENEMIES[e.type].ring) || double.IsNaN(e.ringOff)) continue;
            var K = ENEMIES[e.type].ring; var q = 1 - e.stateT / K.tell;
            ringLanes(X(e.x), Y(e.y + CONFIG.bog.foot), e.ringOff, K.gaps, K.gapW, K.reach * PPU, 0.2 + 0.6 * q, 0);
          }
          for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
            if (z.dead || z.kind != "ringwave") continue;
            var cx = X(z.x); var cy = Y(z.y); var R = z.R * PPU; var reach = z.life * z.speed * PPU;
            if (cx < -reach - 20 || cy < -reach - 20 || cx > W + reach + 20 || cy > H + reach + 20) continue;
            var fade = z.t > z.life ? Max(0, 1 - (z.t - z.life) / 0.25) : 1; double k = Min(1, z.t / z.life);
            ringLanes(cx, cy, z.off, z.n, z.gw, reach, 0.5 * (1 - k) * fade, R);
            if (R < 2) continue;
            var hb = z.band * PPU / 2; double step = Min(0.2, 1.6 / R); double gstep = Max(step, 11 / R);
            l.globalCompositeOperation = "lighter";
            for (double an = 0, g = 0; an < PI * 2; an += gstep, g++) if (!ringGap(z, an)) glow(cx + Cos(an) * R, cy + Sin(an) * R, 7, "rgba(160,130,255,A)", 0.3 * fade);
            l.globalCompositeOperation = "source-over";
            l.globalAlpha = fade;
            for (double an = 0; an < PI * 2; an += step) {
              if (ringGap(z, an)) continue;
              double ux = Cos(an); double uy = Sin(an);
              l.fillStyle = "#7a62d0"; l.fillRect(Round(cx + ux * (R - hb)), Round(cy + uy * (R - hb)), 1, 1); l.fillRect(Round(cx + ux * (R + hb)), Round(cy + uy * (R + hb)), 1, 1);
              l.fillStyle = "#b8a4ff"; l.fillRect(Round(cx + ux * (R - hb / 2)), Round(cy + uy * (R - hb / 2)), 1, 1);
              l.fillStyle = "#f2ecff"; l.fillRect(Round(cx + ux * R), Round(cy + uy * R), 2, 2);
            }
            for (int i = 0; i < z.n; i++) foreach (var sd in new double[] { -1, 1 }) {   // quartz glints at the sides of each opening
              var an = z.off + i * PI * 2 / z.n + sd * z.gw / 2; double px = Round(cx + Cos(an) * R); double py = Round(cy + Sin(an) * R);
              l.fillStyle = "#2a1650"; l.fillRect(px - 1, py - 2, 3, 5);
              l.fillStyle = "#c6faff"; l.fillRect(px, py - 1, 1, 3); l.fillStyle = "#ffffff"; l.fillRect(px, py - 1, 1, 1);
            }
            l.globalAlpha = 1;
          }
        }
        static void drawMark(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          var d = ENEMIES[e.type]; var list = SP[Or(e.spr, d.sprite)]; var sp = T(list) ? list[0] : new SpriteImg { w = 16, h = 16 }; var ek = e.elite ? eliteScale(d.sprite) : 1;
          var cx = X(e.x); var cy = Y(e.y); var age = s.t - (Or(e.markAt, 0)); var snap = age < 0.25 ? 1 + (1 - age / 0.25) * 1.2 : 1;
          if (cx < -40 || cy < -60 || cx > W + 40 || cy > H + 60) return;
          double breathe = Round(Sin(s.t * 6) * 0.8);
          double hw = Round((sp.w * ek / 2 + 2 + breathe) * snap); double hh = Round((sp.h * ek / 2 + 1 + breathe) * snap); var arm = sp.w * ek > 26 ? 5 : 4;
          markCorners(cx, cy, hw, hh, arm, age < 0.25 ? 0.4 + 0.6 * age / 0.25 : 1);
          double top = Round(cy - sp.h * ek / 2 - 5 + Sin(s.t * 5) * 1.5);   // the arrowhead over its head
          l.fillStyle = "#3a0a10"; l.fillRect(Round(cx) - 3, top - 1, 7, 2); l.fillRect(Round(cx) - 2, top + 1, 5, 1); l.fillRect(Round(cx) - 1, top + 2, 3, 1);
          l.fillStyle = "#ff5a48"; l.fillRect(Round(cx) - 2, top - 1, 5, 1); l.fillRect(Round(cx) - 1, top, 3, 1); l.fillRect(Round(cx), top + 1, 1, 1);
          l.fillStyle = "#ffcabd"; l.fillRect(Round(cx) - 1, top - 1, 1, 1);
        }
        // Болотные огни. wispPos: where the light is now (flitting from the last spot to the new one along a low arc)
        static (double x, double y, double lift) wispPos(Wisps w)
        {
          var p = w.pts[(int)w.k];
          if (!(w.fly > 0) || !T(w.k)) return (p.x, p.y, double.NaN);
          var q = 1 - w.fly / CONFIG.wisps.fly; var e = q * q * (3 - 2 * q); var o = w.pts[(int)w.k - 1];
          return (o.x + (p.x - o.x) * e, o.y + (p.y - o.y) * e, Sin(PI * e) * 10);
        }
        // the ground under the lights: a shimmer of gas left along the way the hero followed them (it is what will burn),
        // the cold glow of the light on the mire; then the flame running back along the path from the last light, brightest at its front
        static void wispGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var w = s.wisps; var C = CONFIG.wisps; var F = C.flare;
          if (T(w.flare)) {
            var fl = w.flare; double top = Min(fl.d, fl.len); double fr = Floor(s.t * 14);
            l.globalCompositeOperation = "lighter";
            for (double d = 0; d < top; d += 3) {
              var age = (fl.d - d) / F.speed; if (age >= F.glow) continue;
              var a = 1 - age / F.glow; var p = wispAlong(w.flare.pts, d); var x = X(p.x); var y = Y(p.y);
              if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
              glow(x, y - 3, 11, "rgba(255,120,40,A)", 0.3 * a);
            }
            if (fl.d < fl.len) { var p = wispAlong(w.flare.pts, fl.d); glow(X(p.x), Y(p.y) - 4, 22, "rgba(255,230,150,A)", 0.9); glow(X(p.x), Y(p.y) - 3, 8, "rgba(255,255,230,A)", 0.9); }
            l.globalCompositeOperation = "source-over";
            for (double d = 0, i = 0; d < top; d += 3, i++) {   // tongues of flame, tallest just behind the front
              var age = (fl.d - d) / F.speed; if (age >= F.glow) continue;
              var a = 1 - age / F.glow; var p = wispAlong(w.flare.pts, d); var bx = X(p.x); var by = Y(p.y);
              if (bx < -20 || by < -20 || bx > W + 20 || by > H + 20) continue;
              l.globalAlpha = Min(1, a * 1.6);
              for (int j = 0; j < 2; j++) {
                double x = Round(bx + (hash(i, j * 3 + 1) - 0.5) * 8); double y = Round(by + (hash(i, j * 3 + 2) - 0.5) * 4);
                var ht = Max(2, Round((4 + 9 * hash(i * 2 + j, fr)) * Pow(a, 0.7) * (age < 0.25 ? 1.25 : 1)));
                l.fillStyle = "#a02a12"; l.fillRect(x - 1, y - Round(ht * 0.55), 3, Round(ht * 0.55) + 1);
                l.fillStyle = a > 0.35 ? "#ff8a2a" : "#d8501e"; l.fillRect(x - (ht > 6 ? 1 : 0), y - Round(ht * 0.85), ht > 6 ? 2 : 1, Round(ht * 0.85));
                l.fillRect(x, y - ht, 1, 1);
                if (a > 0.45) { l.fillStyle = "#ffe680"; l.fillRect(x, y - Round(ht * 0.55), 1, Max(1, Round(ht * 0.45))); }
              }
              if (age > 0.4 && hash(i, fr + 7) < 0.35) { l.fillStyle = "#ffb060"; l.fillRect(Round(bx + (hash(i, fr) - 0.5) * 8), Round(by - 6 - age * 12), 1, 1); }   // embers
            }
            l.globalAlpha = 1;
            return;
          }
          var fade = T(w.end) ? 1 - w.endT / C.fade : 1; var cur = wispPos(w);
          var trail = new List<(double x, double y)>();
          for (int i = 0; i < w.k; i++) trail.Add((w.pts[i].x, w.pts[i].y));
          if (T(w.k)) trail.Add((cur.x, cur.y));
          for (int i = 1; i < trail.Count; i++) {   // the gas the lights left behind: dotted, faintly shimmering
            var a = trail[i - 1]; var b = trail[i]; double L = Hypot(b.x - a.x, b.y - a.y);
            for (double d = 0, j = 0; d < L; d += 4, j++) {
              double x = Round(X(a.x + (b.x - a.x) * d / L)); double y = Round(Y(a.y + (b.y - a.y) * d / L));
              if (x < -8 || y < -8 || x > W + 8 || y > H + 8) continue;
              var sh = 0.5 + 0.5 * Sin(s.t * 3 - (i * 40 + d) * 0.15);
              if (j % 3 == 0) { l.globalCompositeOperation = "lighter"; glow(x, y, 8, "rgba(120,230,200,A)", 0.3 * fade); l.globalCompositeOperation = "source-over"; }
              l.fillStyle = ("rgba(190,255,230," + (((0.5 + 0.4 * sh) * fade).toFixed(3)) + ")");
              l.fillRect(x + (T(j % 2) ? 1 : -1), y, 2, 1);
              if (hash(i * 97 + j, 11) < 0.18) {   // a bubble of gas rising off the trail
                var u = (s.t * 0.8 + hash(j, i)) % 1;
                l.fillStyle = ("rgba(200,255,235," + ((0.6 * (1 - u) * fade).toFixed(3)) + ")");
                l.fillRect(x + 2, Round(y - 2 - u * 7), 1, 1);
              }
            }
          }
          var gx = X(cur.x); var gy = Y(cur.y);
          l.globalCompositeOperation = "lighter";
          glow(gx, gy, 12, "rgba(110,220,255,A)", 0.3 * fade);
          l.globalCompositeOperation = "source-over";
        }
        // Гремучий газ. gasBlob: an oval of dithered haze, thicker to the middle, cached per size and colour (the cloud's body
        // on the ground, its drifting wisps over the crowd). gasLook: how grown and how thick a cloud is now, and its size on screen
            // Сухостой: the turn that lays the tree along the way it falls (from standing, its crown up the screen)
        static double dwTurn(Foe k) { var a = Atan2(k.uy, k.ux) + PI / 2; return a > PI ? a - 2 * PI : a; }
        // while it creaks, a band on the ground where the trunk will come down, warmer as it goes; then the trunk lies
        // there broken off its stump, crumbling to dust at the end
        static void dwGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.dw; var C = CONFIG.deadwood; var sx = X(k.x); var sy = Y(k.y);
          if (k.st == "creak" || k.st == "drop") {
            var q = k.st == "drop" ? 1 : k.stT / C.creak; var L = C.len * PPU; var w = C.wide * PPU; var n = Max(2, Round(L / 5));
            var warm = 0.35 + 0.45 * q * Abs(Sin(k.stT * 14));
            l.fillStyle = "rgba(226,74,44," + (0.12 + 0.24 * q).toFixed(3) + ")";   // the band itself, filling in as it creaks
            l.beginPath(); l.moveTo(sx + k.uy * w, sy - k.ux * w); l.lineTo(sx + k.ux * L + k.uy * w, sy + k.uy * L - k.ux * w);
            l.lineTo(sx + k.ux * L - k.uy * w, sy + k.uy * L + k.ux * w); l.lineTo(sx - k.uy * w, sy + k.ux * w); l.closePath(); l.fill();
            foreach (var side in new double[] { -1, 1 }) for (int i = 0; i <= n; i++) {
              var t = i / n * L; var x = Round(sx + k.ux * t + k.uy * w * side); var y = Round(sy + k.uy * t - k.ux * w * side);
              l.fillStyle = "rgba(30,12,10,0.35)"; l.fillRect(x - 1, y, 3, 2);
              l.fillStyle = "rgba(214,96,52," + warm.toFixed(3) + ")"; l.fillRect(x, y, 2, 1);
            }
            for (int j = -2; j <= 2; j++) {   // the far end
              var x = Round(sx + k.ux * L + k.uy * w * j / 2); var y = Round(sy + k.uy * L - k.ux * w * j / 2);
              l.fillStyle = "rgba(214,96,52," + warm.toFixed(3) + ")"; l.fillRect(x, y, 2, 2);
            }
            return;
          }
          if (k.st != "log") return;
          var al = Max(0, Min(1, (C.log - k.stT) / C.fade));
          if (al <= 0) return;
          var r = Round(dwTurn(k) / (PI / 32)) * (PI / 32);
          l.globalAlpha = al;
          l.save(); l.translate(sx, sy); l.rotate(r); l.drawImage(SP["deadtree"][4].n, -18, -64); l.restore();
          spr("deadtree", 3, sx, sy - 40, false, false, al);
          l.globalAlpha = 1;
        }
        // Сухостой among the actors: it comes up out of the mist; a blow shakes it and chips fly; felled, it creaks and leans,
        // then falls about its foot (in 64ths of a turn), breaking at the notch: the stump stays (dwGround draws the trunk lying)
        static void drawDw(Game s, Foe k, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.deadwood; var sx = X(k.x); var sy = Y(k.y);
          if (sx < -90 || sy < -20 || sx > W + 90 || sy > H + 140) return;
          var al = k.st == "gone" ? Max(0, 1 - k.stT / C.fade) : Min(1, k.t / C.rise);
          pxEllipse(l, sx, sy, 12, 4, "rgba(10,8,6," + (0.4 * al).toFixed(3) + ")");
          if (k.st == "creak" || k.st == "drop") {
            var turn = dwTurn(k); var q = k.st == "drop" ? k.stT / C.drop : 0;
            var r = k.st == "creak" ? Sign(turn != 0 ? turn : 1) * (0.02 + 0.06 * k.stT / C.creak) * (1 + 0.4 * Sin(k.stT * 40)) : turn * (0.08 + 0.92 * q * q);
            spr("deadtree", 3, sx, sy - 40);
            l.save(); l.translate(sx, sy - Round(15 * (1 - q * q))); l.rotate(Round(r / (PI / 32)) * (PI / 32)); l.drawImage(SP["deadtree"][4].n, -18, -64); l.restore();
            return;
          }
          var hit = k.st == "stand" && s.t - k.restAt < 0.15; var late = k.st == "stand" && k.t > C.life - 4 && Floor(s.t * 8) % 4 == 0;
          spr("deadtree", Min(2, k.hits), sx + (hit || late ? (Floor(s.t * 40) % 2 != 0 ? 1 : -1) : 0), sy - 40, false, false, al);
        }
        // its effects: mist curls away from its foot as it comes out; a blow springs pale chips out of the notch; it comes down,
        // dust bursting up all along the trunk and twigs jumping off it
        static void dwFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          if (f.type == "dwup") {
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y);
            for (int i = 0; i < 10; i++) {
              var b = i / 10.0 * PI * 2 + f.seed * 6; var d = 6 + k * 18 + 4 * hash(i, f.seed); var z = Round(2 + k * 4);
              l.globalAlpha = 0.45 * a; l.fillStyle = i % 2 != 0 ? "#c8ccd4" : "#9aa0ac";
              l.fillRect(Round(cx + Cos(b) * d) - z, Round(cy - 4 + Sin(b) * d * 0.45 - k * 8) - 1, z * 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "dwhit") {
            var k = f.t / f.life; var cx = X(f.x) + 3; var cy = Y(f.y) - 16;
            for (int i = 0; i < 8; i++) {
              var b = -PI * (0.1 + 0.8 * hash(i, f.seed)) + (i % 2 != 0 ? 0 : PI * 0.2); var d = (4 + 12 * hash(i + 9, f.seed)) * Min(1, k * 3);
              l.globalAlpha = Max(0, 1 - k * 1.4); l.fillStyle = i % 3 != 0 ? "#d8b680" : "#f2dcae";
              l.fillRect(Round(cx + Cos(b) * d), Round(cy + Sin(b) * d + k * k * 22), i % 3 != 0 ? 1 : 2, 1);
            }
            l.globalAlpha = 1;
          } else {
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y); var L = CONFIG.deadwood.len * PPU;
            for (int i = 0; i < 9; i++) {
              var t = (0.1 + i / 9.0) * L; var z = Round(3 + k * 7 + 2 * hash(i, f.seed)); var x = Round(cx + f.dx * t); var y = Round(cy + f.dy * t - k * (6 + 6 * hash(i + 3, f.seed)));
              l.globalAlpha = 0.5 * a; l.fillStyle = i % 2 != 0 ? "#8a7e6a" : "#a89c84"; l.fillRect(x - z, y - z + 2, z * 2, z * 2 - 2);
            }
            for (int i = 0; i < 12; i++) {
              var t = hash(i + 30, f.seed) * L; double side = i % 2 != 0 ? 1 : -1; var d = (4 + 10 * hash(i + 50, f.seed)) * Min(1, k * 2.5);
              l.globalAlpha = Max(0, 1 - k * 1.6); l.fillStyle = i % 3 != 0 ? "#4e463a" : "#9e937c";
              l.fillRect(Round(cx + f.dx * t + f.dy * side * d), Round(cy + f.dy * t - f.dx * side * d - d * 0.6 + k * k * 10), 1, 1);
            }
            l.globalAlpha = 1;
          }
        }
        // Скирда: under a rick alight the rye scorches dark out to the flames' reach, an orange rim marking it; after it falls in
        // the scorch fades with the smoke
        static readonly string[] HAY = { "#3e2c0c", "#73581c", "#a8862e", "#d2b04e", "#f0d888" };
        static void rickGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.rick; var C = CONFIG.rick; var cx = X(k.x); var cy = Y(k.y); var R = C.R * PPU;
          if (!k.lit) return;
          var fd = T(k.end) ? Max(0, 1 - k.endT / C.fade) : 1; var grow = Min(1, k.litT / 0.6);
          pxEllipse(l, cx, cy, R * grow, R * C.squash * grow, "rgba(26,14,6," + (0.42 * fd).toFixed(3) + ")");
          if (T(k.end)) return;
          l.strokeStyle = "rgba(255," + JsNum.ToString(130 + Round(40 * Sin(s.t * 9))) + ",40," + (0.5 + 0.15 * Sin(s.t * 7)).toFixed(3) + ")"; l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy, R * grow, R * C.squash * grow, 0, 0, PI * 2); l.stroke();
          for (int i = 0; i < 14; i++) {   // small flames running in the stubble along the rim
            var b = (double)i / 14 * PI * 2 + k.seed * 6; var q = (s.t * 2.4 + i * 0.41) % 1; var x = Round(cx + Cos(b) * R * grow); var y = Round(cy + Sin(b) * R * C.squash * grow);
            l.fillStyle = q < 0.5 ? "#ff7a24" : "#ffc04a"; l.fillRect(x, y - 1 - Round(q * 3), 1, 2);
          }
        }
        // the flames licking up a rick alight, lower as it burns down; sparks and smoke going up from it
        static void rickFlames(Game s, Foe k, double sx, double sy, double burnt)
        {
          double top = 31 * (1 - burnt * 0.7); int n = 13;
          l.globalCompositeOperation = "lighter";
          glow(sx, sy - top * 0.6, 30 + 6 * (1 - burnt), "rgba(255,130,40,A)", 0.32 + 0.06 * Sin(s.t * 13));
          l.globalCompositeOperation = "source-over";
          for (int i = 0; i < n; i++) {
            double dx = -17 + i * 2.85, w = dx / 18, surf = top * Sqrt(Max(0, 1 - w * w)), q = Sin(s.t * (9 + i % 3) + i * 1.7 + k.seed * 20);
            double hgt = Round((6 + 8 * (1 - Abs(dx) / 18)) * (0.75 + 0.25 * q) * (1 - burnt * 0.5)), x = Round(sx + dx + Sin(s.t * 5 + i) * 0.8), y0 = Round(sy - 2 - surf * 0.55);
            l.fillStyle = "#c83a14"; l.fillRect(x, y0 - Round(hgt * 0.4), 2, Round(hgt * 0.4) + 1);
            l.fillStyle = "#ff7a24"; l.fillRect(x, y0 - Round(hgt * 0.75), 2, Round(hgt * 0.35));
            l.fillStyle = "#ffc04a"; l.fillRect(x + (i % 2), y0 - hgt, 1, Round(hgt * 0.25) + 1);
          }
          for (int i = 0; i < 8; i++) {   // sparks
            double q = (s.t * 0.9 + (double)i / 8 + k.seed) % 1, x = Round(sx + Sin(s.t * 3 + i * 2.1) * (4 + q * 10)), y = Round(sy - top - 4 - q * 36);
            l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#ffd27a" : "#ff9a30"; l.fillRect(x, y, 1, 1);
          }
          for (int i = 0; i < 4; i++) {   // smoke
            double q = (s.t * 0.35 + (double)i / 4 + k.seed) % 1, z = Round(3 + q * 6), x = Round(sx + 3 + q * 10 + Sin(s.t + i) * 2), y = Round(sy - top - 10 - q * 40);
            l.globalAlpha = 0.35 * (1 - q) * Min(1, q * 4); l.fillStyle = "#4a4440"; l.fillRect(x - z, y - z, z * 2, z * 2 - 1);
          }
          l.globalAlpha = 1;
        }
        // the burning tufts it flings, each on its arc to where it falls
        static void drawRickEmbers(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.rick;
          foreach (var m in s.rick.embers) {
            var q = Min(1, m.t / C.fly);
            for (int j = 3; j >= 0; j--) {   // a trail behind it
              double p = Max(0, q - j * 0.06), x = Round(X(m.x + (m.tx - m.x) * p)), y = Round(Y(m.y + (m.ty - m.y) * p) - Sin(PI * p) * 22);
              l.globalAlpha = j != 0 ? 0.5 - j * 0.12 : 1; l.fillStyle = j != 0 ? "#ff7a24" : "#ffd27a"; l.fillRect(x - (j != 0 ? 0 : 1), y - (j != 0 ? 0 : 1), j != 0 ? 1 : 3, j != 0 ? 1 : 2);
              if (j == 0) { l.fillStyle = HAY[3]; l.fillRect(x - 2, y + 1, 1, 1); l.fillRect(x + 2, y, 1, 1); }
            }
          }
          l.globalAlpha = 1;
        }
        // Скирда among the actors: it stands up out of the rye; a blow shakes it and straw flies; alight, it burns down to a charred heap
        static void drawRick(Game s, Foe k, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.rick; var sx = X(k.x); var sy = Y(k.y);
          if (sx < -40 || sy < -70 || sx > W + 40 || sy > H + 30) return;
          pxEllipse(l, sx, sy, 26, 7, "rgba(20,12,4,0.4)");
          if (k.end == "out") { spr("rick", 2, sx, sy - 14, false, false, Max(0, 1 - k.endT / C.fade)); return; }
          var up = Min(1, k.t / C.rise); var hit = s.t - k.restAt < 0.15; var burnt = k.lit ? Min(1, k.litT / C.burn) : 0;
          var late = !k.lit && k.t > C.life - 4 && Floor(s.t * 8) % 4 == 0; double sh = hit || late ? (Floor(s.t * 40) % 2 != 0 ? 1 : -1) : 0;
          if (up < 1) { l.save(); l.beginPath(); l.rect(sx - 26, sy - 48, 52, 50); l.clip(); }
          spr("rick", hit ? 1 : 0, sx + sh, sy - 14 + Round((1 - up) * 30), false, false, 1 - burnt * 0.85);
          if (up < 1) l.restore();
          if (burnt > 0) spr("rick", 2, sx, sy - 14, false, false, Min(1, burnt * 1.4));
          if (k.lit) rickFlames(s, k, sx, sy, burnt);
        }
        // its effects: chaff puffs up as it stands; a blow sends straws flying off it; the wind takes it, straws streaming off one
        // way; it goes up in a flash and a ring of fire; a tuft lands in a little burst of fire; it falls in, sparks and smoke
        static void rickFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          if (f.type == "rickup" || f.type == "rickhit" || f.type == "rickgone") {
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y); var gone = f.type == "rickgone"; int n = gone ? 40 : f.type == "rickhit" ? 12 : 16;
            if (f.type == "rickup") {
              l.fillStyle = "rgba(214,190,120," + (0.45 * a).toFixed(3) + ")";
              for (int i = 0; i < 20; i++) { var b = (double)i / 20 * PI * 2; l.fillRect(Round(cx + Cos(b) * (10 + k * 18)) - 1, Round(cy + Sin(b) * (10 + k * 18) * 0.6), 2, 2); }
            }
            if (gone) spr("rick", 0, cx + k * 30, cy - 14 - k * 6, false, false, Max(0, 0.9 - k * 1.6));
            for (int i = 0; i < n; i++) {
              double b = gone ? -0.4 + hash(i, f.seed) * 0.8 : hash(i, f.seed) * PI * 2, d = (gone ? 20 + 70 * hash(i + 40, f.seed) : 8 + 18 * hash(i + 40, f.seed)) * Min(1, k * (gone ? 1 : 2));
              double x = Round(cx + (gone ? (hash(i + 60, f.seed) - 0.5) * 26 : 0) + Cos(b) * d), y = Round(cy - 4 - (gone ? hash(i + 80, f.seed) * 26 : 14) + Sin(b) * d * 0.6 + (gone ? 0 : k * k * 12));
              l.globalAlpha = a; l.fillStyle = HAY[2 + i % 3];
              if (i % 2 != 0) l.fillRect(x, y, 3, 1); else l.fillRect(x, y, 1, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "ricklit") {
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y); var R = CONFIG.rick.R * PPU * Min(1, k * 1.6);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy - 12, 40, "rgba(255,200,90,A)", 0.6 * a);
            l.globalCompositeOperation = "source-over";
            l.strokeStyle = "rgba(255,150,40," + (0.8 * a).toFixed(3) + ")"; l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy, R, R * CONFIG.rick.squash, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 18; i++) { var b = (double)i / 18 * PI * 2; l.fillStyle = i % 2 != 0 ? "#ffd27a" : "#ff7a24"; l.globalAlpha = a; l.fillRect(Round(cx + Cos(b) * R), Round(cy + Sin(b) * R * CONFIG.rick.squash) - 3, 1, 3); }
            l.globalAlpha = 1;
          } else if (f.type == "rickland") {
            var k = f.t / f.life; var a = 1 - k; var cx = Round(X(f.x)); var cy = Round(Y(f.y));
            l.globalAlpha = a;
            for (int i = 0; i < 6; i++) { var b = (double)i / 6 * PI * 2 + 0.3; var d = 2 + k * 7; l.fillStyle = i % 2 != 0 ? "#ffc04a" : "#ff7a24"; l.fillRect(Round(cx + Cos(b) * d), Round(cy - 3 + Sin(b) * d * 0.6 - k * 3), 1, 2); }
            l.fillStyle = "#fff0b0"; if (k < 0.4) l.fillRect(cx - 1, cy - 4, 2, 2);
            l.globalAlpha = 1;
          } else if (f.type == "rickout") {
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y);
            for (int i = 0; i < 16; i++) {
              double b = -PI * (0.15 + 0.7 * hash(i, f.seed)), d = (10 + 26 * hash(i + 20, f.seed)) * Min(1, k * 2.5);
              l.globalAlpha = Max(0, 1 - k * 2); l.fillStyle = i % 2 != 0 ? "#ffd27a" : "#ff7a24";
              l.fillRect(Round(cx + Cos(b) * d), Round(cy - 8 + Sin(b) * d + k * k * 30), 1, 1);
            }
            for (int i = 0; i < 6; i++) {
              double q = Min(1, k * 1.2 + i * 0.05), z = Round(3 + q * 7), x = Round(cx - 8 + i * 3.5 + q * 6), y = Round(cy - 6 - q * (20 + i * 5));
              l.globalAlpha = 0.4 * a; l.fillStyle = i % 2 != 0 ? "#3a3430" : "#5a524c"; l.fillRect(x - z, y - z, z * 2, z * 2 - 1);
            }
            l.globalAlpha = 1;
          }
        }
    }
}
