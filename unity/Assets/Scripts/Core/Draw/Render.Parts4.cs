// render.js lines 1713–2174: gas clouds, marsh lights, the dry storm's scorch and fire, the watch fire, geysers, the crystal vein, the hot spring, lantern marks, the chalk circle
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
        static readonly Dictionary<string, HtmlCanvas> gasCache = new Dictionary<string, HtmlCanvas>();
        static HtmlCanvas gasBlob(double R, string rgb)
        {
          R = Max(3, Round(R / 2) * 2);
          var key = JsNum.ToString(R) + ":" + rgb;
          if (gasCache.TryGetValue(key, out var c)) return c;
          if (gasCache.Count > 80) gasCache.Clear();
          var rgbs = rgb.Split(',');
          double ry = Max(2, Round(R * CONFIG.gas.squash)); byte cr = byte.Parse(rgbs[0]), cg = byte.Parse(rgbs[1]), cb = byte.Parse(rgbs[2]); var w = R * 2; var hh = ry * 2;
          c = new HtmlCanvas(); c.width = w; c.height = hh;
          var g = c.getContext("2d"); var img = g.createImageData(w, hh); var D = img.data;
          for (int y = 0; y < hh; y++) for (int x = 0; x < w; x++) {
            double d = Hypot((x + 0.5 - R) / R, (y + 0.5 - ry) / ry);
            if (d >= 1) continue;
            var band = Min(3, Floor(3 * Pow(1 - d, 0.6) + BAYER[(y & 3) * 4 + (x & 3)] / 16));
            if (!T(band)) continue;
            var i = (int)((y * w + x) * 4); D[i] = cr; D[i + 1] = cg; D[i + 2] = cb; D[i + 3] = (byte)(band * 72);
          }
          g.putImageData(img, 0, 0);
          gasCache[key] = c;
          return c;
        }
        static (double a, double R, double ry, double cx, double cy, double q) gasLook(GasCloud c, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.gas; double grow = Min(1, c.t / C.rise); var a = c.lit ? 1 : Min(grow, Max(0, (c.life - c.t) / C.fade));
          var R = c.r * C.reach * PPU * (0.55 + 0.45 * grow);
          return (a, R, R * C.squash, X(c.x), Y(c.y), c.lit ? Max(0, Min(1, 1 - c.fuse / (Or(c.fuse0, C.fuse)))) : 0);
        }
        // on the ground: a sickly yellow haze where the cloud lies, a dotted rim drifting round it, bubbles winking up out of the
        // floor; once lit it glows red from the spark outward and the rim blinks orange
        static void gasGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          for (var (l_c, i_c) = (s.gas, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
            var (a, R, ry, cx, cy, q) = gasLook(c, X, Y);
            if (a <= 0 || cx < -R || cy < -ry || cx > W + R || cy > H + ry) continue;
            var b = gasBlob(R, "176,198,78");
            l.globalAlpha = a; l.drawImage(b, Round(cx - b.width / 2), Round(cy - b.height / 2));
            if (c.lit) {   // the floor under the burnt part goes red
              l.save(); l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.clip();
              l.globalCompositeOperation = "lighter";
              glow(X(c.sx), Y(c.sy), Max(6, q * R * 2.2), "rgba(255,110,30,A)", 0.55);
              l.restore();
            }
            var blink = c.lit ? 0.6 + 0.4 * Sin(s.t * 40) : 1;
            l.globalAlpha = 1;
            l.strokeStyle = c.lit ? ("rgba(255,150,60," + ((0.9 * blink).toFixed(3)) + ")") : ("rgba(222,238,128," + ((0.5 * a).toFixed(3)) + ")"); l.lineWidth = 1;
            l.setLineDash(new double[] { 2, 3 }); l.lineDashOffset = s.t * (c.lit ? 30 : 4);
            l.beginPath(); l.ellipse(Round(cx) + 0.5, Round(cy) + 0.5, R, ry, 0, 0, PI * 2); l.stroke();
            l.setLineDash(new double[] {  });
            double sd = Floor(c.seed * 1000);
            for (int i = 0; i < 8; i++) {   // bubbles of gas rising out of cracks in the floor
              var u = (s.t * 0.6 + hash(i, sd)) % 1; var an = hash(i + 10, sd) * 6.283; double d = Sqrt(hash(i + 20, sd)) * 0.8;
              l.fillStyle = ("rgba(236,248,150," + (((1 - u) * 0.8 * a).toFixed(3)) + ")");
              l.fillRect(Round(cx + Cos(an) * d * R), Round(cy + Sin(an) * d * ry - u * 9), 1, u < 0.3 ? 2 : 1);
            }
          }
          l.globalAlpha = 1;
        }
        // over the crowd: slow wisps of the cloud drift across whoever stands in it (thin, so foes stay readable); lit, a
        // front of flame tongues runs out from the spark through the cloud and leaves embers behind
        static void gasVeil(Game s, Func<double, double> X, Func<double, double> Y)
        {
          double fr = Floor(s.t * 14);
          for (var (l_c, i_c) = (s.gas, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
            var (a, R, ry, cx, cy, q) = gasLook(c, X, Y);
            if (a <= 0 || cx < -R || cy < -ry - 20 || cx > W + R || cy > H + ry) continue;
            double sd = Floor(c.seed * 1000); var pr = c.r * PPU * 0.32;
            for (int i = 0; i < 8; i++) {
              var an = hash(i, sd) * 6.283 + s.t * (0.12 + 0.1 * hash(i + 9, sd)) * (T(i % 2) ? 1 : -1); double d = Sqrt(hash(i + 30, sd)) * 0.72;
              var b = gasBlob(pr * (0.8 + 0.5 * hash(i + 40, sd)), "214,228,120");
              l.globalAlpha = (c.lit ? 0.4 * (1 - q) : 0.42) * a;
              l.drawImage(b, Round(cx + Cos(an) * d * R - b.width / 2), Round(cy + Sin(an) * d * ry - 5 - 3 * Sin(s.t * 0.7 + i) - b.height / 2));
            }
            l.globalAlpha = 1;
            if (!c.lit) continue;
            var sx = X(c.sx); var sy = Y(c.sy); double far = Hypot(Abs(sx - cx) + R, (Abs(sy - cy) + ry) / CONFIG.gas.squash); var rf = q * far;
            for (int i = 0, n = 26; i < n; i++) {   // the front: tongues of flame where it crosses the cloud
              var an = (double)i / n * 6.283 + hash(i, sd) * 0.2; var x = sx + Cos(an) * rf; var y = sy + Sin(an) * rf * CONFIG.gas.squash;
              if (Pow((x - cx) / R, 2) + Pow((y - cy) / ry, 2) >= 1) continue;
              double bx = Round(x); double by = Round(y); double ht = Max(3, Round(5 + 8 * hash(i, fr)));
              l.fillStyle = "#a02a12"; l.fillRect(bx - 1, by - Round(ht * 0.55), 3, Round(ht * 0.55) + 1);
              l.fillStyle = "#ff8a2a"; l.fillRect(bx - (ht > 7 ? 1 : 0), by - Round(ht * 0.85), ht > 7 ? 2 : 1, Round(ht * 0.85));
              l.fillRect(bx, by - ht, 1, 1);
              l.fillStyle = "#ffe680"; l.fillRect(bx, by - Round(ht * 0.5), 1, Max(1, Round(ht * 0.4)));
            }
            for (int i = 0; i < 10; i++) {   // embers in the burnt part behind it
              var an = hash(i + 70, sd) * 6.283; var d = hash(i + 80, fr) * rf; var x = sx + Cos(an) * d; var y = sy + Sin(an) * d * CONFIG.gas.squash;
              if (Pow((x - cx) / R, 2) + Pow((y - cy) / ry, 2) >= 1) continue;
              l.fillStyle = T(i % 2) ? "#ffb060" : "#ff6a20"; l.fillRect(Round(x), Round(y - 2 - hash(i, fr) * 6), 1, 1);
            }
            l.globalCompositeOperation = "lighter";
            glow(sx, sy - 3, 8 + q * 10, "rgba(255,200,90,A)", 0.7);
            l.globalCompositeOperation = "source-over";
          }
        }
        // the light itself: a cold flickering flame over the mire, bobbing, a row of pips above it (lights caught out of n);
        // it blinks in its last seconds and goes out in a wisp of smoke; flitting on, it leaves a short streak
        static void drawWisp(Game s, Wisps w, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.wisps; var p = wispPos(w); double bob = Sin(s.t * 3 + w.seed * 9) * 2;
          var sx = X(p.x); var sy = Y(p.y) - C.hover * PPU + bob - (Or(p.lift, 0)) * PPU;
          if (sx < -30 || sy < -40 || sx > W + 30 || sy > H + 30) return;
          var fade = T(w.end) ? 1 - w.endT / C.fade : 1; var late = !T(w.end) && w.t > C.wait - C.blink; var blink = late && Floor(w.t * 6) % 2 == 1;
          var al = fade * (blink ? 0.4 : 1); double fr = Floor(s.t * 9 + w.seed * 4);
          if (w.fly > 0 && T(w.k)) for (int j = 1; j <= 3; j++) {   // the streak behind a flitting light
            double q = Max(0, 1 - w.fly / C.fly - j * 0.08); var e = q * q * (3 - 2 * q); var o = w.pts[(int)w.k - 1]; var nw = w.pts[(int)w.k];
            var tx = X(o.x + (nw.x - o.x) * e); var ty = Y(o.y + (nw.y - o.y) * e) - C.hover * PPU - Sin(PI * e) * 10 * PPU + bob;
            spr("bogLight", fr + j, tx, ty, false, false, 0.3 / j);
          }
          l.globalCompositeOperation = "lighter";
          glow(sx, sy + 1, 18, "rgba(110,220,255,A)", 0.45 * al);
          glow(sx, sy + 2, 6, "rgba(230,255,255,A)", 0.6 * al);
          l.globalCompositeOperation = "source-over";
          spr("bogLight", fr, sx, T(w.end) ? sy - (1 - fade) * 6 : sy, false, false, al);
          if (T(w.end)) {   // gone out: a curl of grey smoke
            for (int i = 0; i < 5; i++) {
              l.fillStyle = ("rgba(150,160,160," + ((0.6 * fade).toFixed(3)) + ")");
              l.fillRect(Round(sx + Sin(i * 1.7 + w.endT * 6) * 2), Round(sy - 4 - i * 2 - (1 - fade) * 10), 1, 1);
            }
            return;
          }
          var n = C.n; double px0 = Round(sx - (n - 1) * 2); double py = Round(sy - 13);
          for (int i = 0; i < n; i++) {   // lights caught so far, out of n
            var x = px0 + i * 4;
            l.fillStyle = "#10262c"; l.fillRect(x - 1, py - 1, 4, 4);
            l.fillStyle = i < w.k ? "#e8ffff" : i == w.k ? (T(Floor(s.t * 4) % 2) ? "#7fd8e8" : "#3a7a88") : "#2a4a52";
            l.fillRect(x, py, 2, 2);
          }
        }

        // Сторожевой костёр. On the ground: the warm circle where the hero mends (an amber dotted ring, livelier while he is
        // in it) and a gold arc running round the hearth as far as the fire has held
        // Сухая гроза: before a bolt, a cloud's shadow darkens the spot and static crackles in it; the grass it lit burns in
        // ragged tongues over a smouldering bed, blackens under them and lies as ash, still glinting with embers for a while;
        // smoke and sparks rise. The scorch and the ash are drawn once per step of a cell's burning onto a canvas that keeps
        // them (one per bolt, in world pixels), so a frame only lays that down. A cell's rim is drawn under its own core and
        // its neighbours' (they are drawn again over it), so the burnt patches merge with no seams
        // one bolt's kept scorch: a canvas in world pixels from (ox, oy), and the step each cell is drawn up to
        sealed class ThunderPack { public double ox, oy, sz; public HtmlCanvas cv; public readonly Dictionary<string, double> stage = new Dictionary<string, double>(); }
        static double thunderKeepId = -1; static List<ThunderPack> thunderKeepPacks = new List<ThunderPack>();
        static ThunderPack thunderPack(Thunder st, double b)
        {
          if (thunderKeepId != st.id) { thunderKeepId = st.id; thunderKeepPacks = new List<ThunderPack>(); }
          int bi = (int)b;
          while (thunderKeepPacks.Count <= bi) thunderKeepPacks.Add(null);
          var P = thunderKeepPacks[bi];
          if (P == null) {
            var B = st.bolts[bi]; var C = CONFIG.thunder; var half = B.R * 1.15 + C.cell * 2; var sz = Ceil(half * 2 * PPU) + 4; var cv = new HtmlCanvas();
            cv.width = cv.height = sz;
            P = thunderKeepPacks[bi] = new ThunderPack { ox = Floor((B.x - half) * PPU), oy = Floor((B.y - half) * PPU), sz = sz, cv = cv };
          }
          return P;
        }
        static void thunderScorch(Thunder st, ThunderPack P, ThunderCell c, double stage, bool rim)
        {   // a cell's scorch at a step of its burning: the brown rim, or the dark core (flecked once it is ash)
          var C = CONFIG.thunder; var cs = C.cell * PPU; var k = stage / 4; var hj = hash(c.i * 31 + c.j * 17 + 5, 0); var x = (c.i + 0.5) * cs - P.ox; var y = (c.j + 0.5) * cs - P.oy; var q = P.cv.getContext("2d");
          if (T(rim)) { pxEllipse(q, x + (hj - 0.5) * 3, y, cs * (0.5 + 0.38 * k), cs * (0.45 + 0.35 * k), "#3d2d1f"); return; }
          pxEllipse(q, x - (hj - 0.5) * 3, y + 1, cs * (0.4 + 0.37 * k), cs * (0.36 + 0.36 * k), stage < 4 ? "#221d19" : "#1b1815");
          if (stage == 4) for (int f = 0; f < 4; f++) {   // grey flecks of burnt grass in the ash
            q.fillStyle = f == 3 ? "#151210" : "#4d4741";
            q.fillRect(Round(x + (hash(c.i * 7 + c.j * 13 + f, 0) - 0.5) * cs), Round(y + (hash(c.i * 11 + c.j * 5 + f * 3, 0) - 0.5) * cs), 1 + (f == 0 ? 1 : 0), 1);
          }
        }
        static void thunderGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var st = s.thunder; var C = CONFIG.thunder; var cs = C.cell * PPU; var fade = st.@out < 0 ? 1 : Max(0, 1 - (st.t - st.@out) / C.scar);
          var fire = new List<ThunderCell>(); var fresh = new List<ThunderCell>();
          foreach (var key in st.cells.Keys) {   // bring each kept scorch up to the cell's step: four while it burns, then ash
            var c = st.cells[key]; var age = st.t - c.at;
            if (age < 0) continue;
            var stage = age >= C.burn ? 4 : Floor(age / C.burn * 4); var P = thunderPack(st, c.b);
            if (age < C.burn) fire.Add(c); else if (age < C.burn + 3) fresh.Add(c);
            if ((P.stage.TryGetValue(key, out var was) ? was : -1) >= stage) continue;
            P.stage[key] = stage;
            thunderScorch(st, P, c, stage, true);
            for (int di = -1; di <= 1; di++) for (int dj = -1; dj <= 1; dj++) {   // its core and the neighbours' over the new rim
              var nk = JsNum.ToString((c.i + di)) + "," + JsNum.ToString((c.j + dj)); var n = st.cells[nk]; var ns = P.stage.TryGetValue(nk, out var nv) ? nv : double.NaN;
              if (T(n) && n.b == c.b && ns >= 0) thunderScorch(st, P, n, ns, false);
            }
          }
          var x0 = X(0); var y0 = Y(0);
          l.globalAlpha = 0.8 * fade;
          for (var (l_P, i_P) = (thunderKeepPacks, 0); i_P < l_P.Count; i_P++) { var P = l_P[i_P]; if (P != null && x0 + P.ox < W && y0 + P.oy < H && x0 + P.ox + P.sz > 0 && y0 + P.oy + P.sz > 0) l.drawImage(P.cv, x0 + P.ox, y0 + P.oy); }
          l.globalAlpha = 1;
          bool seen(ThunderCell c)
          {
            var x = X((c.i + 0.5) * C.cell); var y = Y((c.j + 0.5) * C.cell);
            return x > -cs && y > -cs && x < W + cs && y < H + cs;
          }
          for (var (l_c, i_c) = (fresh, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];   // embers still glinting in fresh ash
            if (!seen(c)) continue;
            var after = st.t - c.at - C.burn; var x = X((c.i + 0.5) * C.cell); var y = Y((c.j + 0.5) * C.cell);
            for (int q = 0; q < 2; q++) {
              var hq = hash(c.i * 3 + c.j * 29 + q * 7, 0);
              if (Sin(s.t * (3 + hq * 4) + hq * 20) <= 0.2 + after * 0.25) continue;
              l.fillStyle = after < 1.2 ? "#ff8a2a" : "#c2401c";
              l.fillRect(Round(x + (hq - 0.5) * cs * 0.8), Round(y + (hash(c.j * 3 + c.i * 23 + q, 0) - 0.5) * cs * 0.7), 1, 1);
            }
          }
          var burning = fire.FindAll(seen);
          if (T(burning.Count)) {   // the burning cells: a smouldering bed, one soft glow for every 2×2 of them, the tongues of flame, smoke and sparks
            l.fillStyle = "rgba(86,26,12,0.8)";
            for (var (l_c, i_c) = (burning, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
              var age = st.t - c.at; double hot = Min(1, age / 0.3) * Min(1, (C.burn - age) / 0.7);
              if (hot < 0.15) continue;
              l.beginPath(); l.ellipse(X((c.i + 0.5) * C.cell), Y((c.j + 0.5) * C.cell), cs * 0.78 * hot, cs * 0.7 * hot, 0, 0, PI * 2); l.fill();
            }
            l.fillStyle = "#d2481c";
            for (var (l_c, i_c) = (burning, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
              var age = st.t - c.at;
              if (age < 0.15 || C.burn - age < 0.4) continue;
              var x = X((c.i + 0.5) * C.cell); var y = Y((c.j + 0.5) * C.cell);
              for (int q = 0; q < 5; q++) l.fillRect(Round(x + (hash(c.i * 19 + c.j * 7 + q * 5, 0) - 0.5) * cs * 0.9), Round(y + (hash(c.j * 17 + c.i * 11 + q, 0) - 0.5) * cs * 0.8), 2, 1);
            }
            l.globalCompositeOperation = "lighter";
            for (var (l_c, i_c) = (burning, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
              if ((ToInt32(c.i) & 1) != 0 || (ToInt32(c.j) & 1) != 0) continue;
              var age = st.t - c.at; double hot = Min(1, age / 0.25) * Min(1, (C.burn - age) / 0.5);
              glow(X((c.i + 1) * C.cell), Y((c.j + 1) * C.cell) - 4, cs * 1.8, "rgba(255,100,30,A)", 0.15 * hot);
            }
            l.globalCompositeOperation = "source-over";
            StableSort(burning, (p, q) => Cmp(p.j - q.j));
            var BANDS = new (double, double, string)[] { (0, 4, "#b8321a"), (0.18, 4, "#ff7a24"), (0.3, 3, "#ff7a24"), (0.5, 3, "#ffc54a"), (0.62, 2, "#ffc54a"), (0.85, 1, "#fff0b0") };
            for (var (l_c, i_c) = (burning, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
              var age = st.t - c.at; double hot = Min(1, age / 0.3) * Min(1, (C.burn - age) / 0.6);
              var cx0 = X(c.i * C.cell); var cy0 = Y(c.j * C.cell);
              for (int q = 0; q < 3; q++) {   // a tongue in bands: wide and dark red at its root, narrow and yellow higher, a pale tip
                var hx = hash(c.i * 41 + c.j * 7 + q * 13, 0); var hy = hash(c.j * 37 + c.i * 3 + q * 19, 0);
                double bx = Round(cx0 + (0.1 + 0.8 * hx) * cs); double by = Round(cy0 + (0.2 + 0.7 * ((double)q / 3 + hy / 3)) * cs);
                double fl = Sin(s.t * (11 + hx * 7) + hy * 30) * 0.5 + 0.5; double hgt = Round((7 + 9 * hy + 5 * fl) * hot);
                if (hgt < 2) continue;
                for (int n = 0; n < BANDS.Length; n++) {
                  var (u0, wdt, col) = BANDS[n]; double r0 = Round(u0 * hgt); var r1 = n + 1 < BANDS.Length ? Round(BANDS[n + 1].Item1 * hgt) : hgt;
                  if (r1 <= r0) continue;
                  double sway = Round(Sin(s.t * 9 + hx * 12 + n * 1.3) * u0 * 2.4);
                  l.fillStyle = col; l.fillRect(bx - (ToInt32(wdt) >> 1) + sway, by - r1 + 1, wdt, r1 - r0);
                }
                if (hgt > 6) { l.fillStyle = "#ffe48a"; l.fillRect(bx - 1, by - 3, 2, 2); }   // the white-hot heart at its root
              }
              var hs = hash(c.i * 13 + c.j * 59, 0);
              if (hs < 0.35) {   // smoke curling up off some of the cells, sparks off others
                var ph = (s.t * 0.6 + hs * 9) % 1;
                l.fillStyle = ("rgba(70,62,58," + ((0.45 * (1 - ph) * hot).toFixed(3)) + ")");
                l.fillRect(Round(cx0 + cs * 0.5 + Sin(ph * 5 + hs * 20) * 3), Round(cy0 + cs * 0.2 - ph * 34), 3, 2);
              } else if (hs > 0.7) {
                var ph = (s.t * 1.3 + hs * 7) % 1;
                l.fillStyle = ("rgba(255," + JsNum.ToString((Round(150 + 80 * (1 - ph)))) + ",60," + ((hot * (1 - ph)).toFixed(3)) + ")");
                l.fillRect(Round(cx0 + cs * hs + Sin(ph * 8) * 2), Round(cy0 + cs * 0.3 - ph * 28), 1, 1);
              }
            }
          }
          for (var (l_B, i_B) = (st.bolts, 0); i_B < l_B.Count; i_B++) { var B = l_B[i_B];   // the spot a bolt is about to strike: a cloud's shadow, static crackling in it
            if (B.hit) continue;
            double k = Max(0, 1 - (B.at - st.t) / C.warn); var x = X(B.x); var y = Y(B.y); var R = C.boltR * PPU;
            pxEllipse(l, x, y, R * (0.6 + 0.4 * k), R * (0.45 + 0.3 * k), ("rgba(14,16,30," + ((0.15 + 0.35 * k).toFixed(3)) + ")"));
            pxEllipse(l, x, y, R * 0.45 * (0.6 + 0.4 * k), R * 0.32 * (0.6 + 0.4 * k), ("rgba(14,16,30," + ((0.1 + 0.3 * k).toFixed(3)) + ")"));
            var blink = 0.55 + 0.45 * Sin(s.t * (8 + 16 * k));   // a pale ring round where it will strike, blinking faster as it nears
            l.strokeStyle = ("rgba(215,228,255," + (((0.3 + 0.5 * k) * blink).toFixed(3)) + ")"); l.lineWidth = 1; l.setLineDash(new double[] { 3, 3 }); l.lineDashOffset = -s.t * 12;
            l.beginPath(); l.ellipse(Round(x) + 0.5, Round(y) + 0.5, R, R * 0.62, 0, 0, PI * 2); l.stroke();
            l.setLineDash(new double[] {  }); l.lineDashOffset = 0;
            double fr = Floor(s.t * 20);
            if (k > 0.4 && hash(fr * 7 + B.x, 0) < 0.25 + 0.5 * k) {   // a crackle of static
              l.strokeStyle = ("rgba(210,225,255," + ((0.4 + 0.5 * k).toFixed(3)) + ")"); l.lineWidth = 1;
              l.beginPath();
              var px = x + (hash(fr * 3, 0) - 0.5) * R; var py = y + (hash(fr * 5, 0) - 0.5) * R * 0.6;
              l.moveTo(Round(px), Round(py));
              for (int q = 0; q < 3; q++) { px += (hash(fr * 11 + q, 0) - 0.5) * 8; py -= 2 + hash(fr * 13 + q, 0) * 3; l.lineTo(Round(px), Round(py)); }
              l.stroke();
            }
          }
        }

        static void watchGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var f = s.watch; var C = CONFIG.watch; var cx = X(f.x); var cy = Y(f.y);
          if (cx < -80 || cy < -60 || cx > W + 80 || cy > H + 60) return;
          var fade = T(f.end) ? 1 - Min(1, f.endT / C.fade) : Min(1, f.t / 0.5); var R = C.warm * PPU; var ry = R * 0.8;
          var h = s.hero; var warm = !T(f.end) && Hypot(h.x - f.x, (h.y + CONFIG.bog.foot - f.y) / 0.8) < C.warm;
          l.globalCompositeOperation = "lighter"; glow(cx, cy, R * 0.9, "rgba(255,150,60,A)", (f.end == "out" ? 0.05 : 0.16) * fade * (0.6 + 0.4 * f.hp / C.hp)); l.globalCompositeOperation = "source-over";
          if (T(f.end)) return;
          for (int i = 0; i < 40; i++) {   // the warm circle: short amber dashes creeping round
            var a = (double)i / 40 * PI * 2 + s.t * 0.25;
            l.fillStyle = ("rgba(255," + (warm ? 206 : 170) + ",96," + (((warm ? 0.9 : 0.6) * fade).toFixed(2)) + ")");
            l.fillRect(Round(cx + Cos(a) * R) - 1, Round(cy + Sin(a) * ry), 2, 1);
          }
          double q = Min(1, f.t / C.hold);   // how long it has held, round the hearth from the top
          l.strokeStyle = "rgba(30,14,8,0.6)"; l.lineWidth = 3; l.beginPath(); l.ellipse(cx, cy + 1, 17, 7, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = "#ffd36a"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy + 1, 17, 7, 0, -PI / 2, -PI / 2 + q * PI * 2); l.stroke();
          l.lineWidth = 1;
        }
        // Песчаная ладья, beached: a gold dashed ring round where to step aboard, breathing, and the last seconds it waits
        // drawn as an arc that runs out
        // Гейзеры: each vent is a low cone of pale crust round a dark throat on a patch of wet ground as wide as its reach. A
        // dashed ring marks the reach: faint at rest, brighter and quicker as it bubbles, solid white while it blows
        static void geyserGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.geyser; var R = C.r * PPU; var ry = R * C.squash;
          for (var (l_v, i_v) = (s.geysers, 0); i_v < l_v.Count; i_v++) { var v = l_v[i_v];
            var cx = X(v.x); var cy = Y(v.y);
            if (cx < -R - 10 || cy < -60 || cx > W + R + 10 || cy > H + ry + 10) continue;
            var P = geyserPhase(v); double inA = Min(1, v.t / C.open); double @out = Max(0, Min(1, (C.life - v.t) / 1.2)); var a = inA * @out;
            var tell = T(P) && P.tell ? P.q / C.tell : 0; var blow = T(P) && P.blow;
            var jit = tell > 0.5 && T(Floor(s.t * 30) % 2) ? 1 : 0;
            l.globalAlpha = 0.42 * a; pxEllipse(l, cx, cy, R, ry, "#6a625a", v.seed);   // pale sinter crust over its reach, in rough terraces
            l.globalAlpha = 0.3 * a; pxEllipse(l, cx, cy - 1, R * 0.72, ry * 0.7, "#8c8276", v.seed + 0.3);
            l.globalAlpha = 0.5 * a; pxEllipse(l, cx + 2, cy + 1, R * 0.45, ry * 0.4, "#2a2c2e", v.seed + 0.6);   // wet where it falls back
            l.globalAlpha = a;
            pxEllipse(l, cx + jit, cy + 1, 8, 3.2, "#3e3530");   // the cone, built up in rings: dark foot to pale top, then the throat
            pxEllipse(l, cx + jit, cy - 1, 6.5, 2.7, "#6e6252");
            pxEllipse(l, cx + jit, cy - 2.5, 5, 2.2, "#a49678");
            pxEllipse(l, cx + jit, cy - 3.5, 4, 1.7, "#d4c8a4");
            pxEllipse(l, cx + jit, cy - 3.5, 2.4, 1, "#0c0a0c");
            l.fillStyle = "#d8c040"; l.fillRect(Round(cx - 6 + jit), Round(cy), 1, 1); l.fillRect(Round(cx + 5 + jit), Round(cy - 1), 1, 1); l.fillRect(Round(cx - 1 + jit), Round(cy + 3), 2, 1);   // sulfur
            if (tell > 0) {   // bubbling: the throat glows pale, droplets hop out of it, wisps rise
              glow(cx, cy - 4, 6 + tell * 6, "rgba(220,240,250,A)", 0.25 + 0.45 * tell);
              l.fillStyle = "#e8f6fc";
              for (int i = 0; i < 5; i++) {
                var q = (s.t * (2.4 + tell * 3) + (double)i / 5 + v.seed) % 1; double ox = Sin(i * 2.3 + v.seed * 9) * 3;
                l.globalAlpha = a * (1 - q); l.fillRect(Round(cx + ox), Round(cy - 4 - Sin(q * PI) * (3 + tell * 5)), 1, 1);
              }
              for (int i = 0; i < 3; i++) {
                var q = (s.t * 0.9 + (double)i / 3) % 1;
                l.globalAlpha = a * 0.35 * tell * (1 - q); pxEllipse(l, cx + Sin(s.t * 2 + i) * 2, cy - 4 - q * 18, 2 + q * 3, 1.5 + q * 2, "#e4eef2");
              }
            } else if (!blow) {   // at rest a thin wisp
              var q = (s.t * 0.5 + v.seed) % 1;
              l.globalAlpha = a * 0.25 * (1 - q); pxEllipse(l, cx + Sin(s.t + v.seed * 5) * 2, cy - 3 - q * 12, 1.5 + q * 2, 1 + q * 1.5, "#d8e4e8");
            }
            l.globalAlpha = 1;
            var ring = blow ? 0.9 : 0.4 + 0.5 * tell;
            l.strokeStyle = ("rgba(" + (blow ? "255,255,255" : "200,226,236") + "," + ((ring * a).toFixed(3)) + ")"); l.lineWidth = blow ? 2 : 1;
            if (!blow) { l.setLineDash(new double[] { 3, 3 }); l.lineDashOffset = -s.t * (6 + tell * 30); }
            l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.stroke();
            l.setLineDash(new double[] {  });
          }
        }
        // Самоцветная жила: cracks run out from where it broke the floor, a violet seam glowing in them; crystal grit lies about.
        // The cracks close up as it sinks
        static void veinGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.vein; var v = s.vein; var cx = X(v.x); var cy = Y(v.y);
          if (cx < -60 || cy < -40 || cx > W + 60 || cy > H + 40) return;
          var up = T(v.end) ? Max(0, 1 - v.endT / C.sink) : Min(1, v.t / C.rise); var full = v.left / C.n;
          for (int i = 0; i < 7; i++) {
            var a = ((double)i / 7 + v.seed) * PI * 2; var L = (14 + ((i * 37 + Floor(v.seed * 100)) % 9)) * up; var wob = ((i * 13) % 5) - 2;
            var x0 = cx + Cos(a) * 11; var y0 = cy + Sin(a) * 11 * C.squash; var x1 = cx + Cos(a) * (11 + L); var y1 = cy + Sin(a) * (11 + L) * C.squash;
            var mx = (x0 + x1) / 2 + wob; var my = (y0 + y1) / 2 - wob * 0.5;
            l.strokeStyle = "#0a0812"; l.lineWidth = 2; l.beginPath(); l.moveTo(x0, y0); l.lineTo(mx, my); l.lineTo(x1, y1); l.stroke();
            l.strokeStyle = ("rgba(170,140,255," + ((0.25 + 0.45 * full * up).toFixed(2)) + ")"); l.lineWidth = 1; l.beginPath(); l.moveTo(x0, y0); l.lineTo(mx, my); l.stroke();
          }
          l.fillStyle = "#9a72e8";
          for (int i = 0; i < 9; i++) { var a = i * 2.39 + v.seed * 6; var d = 13 + (i * 7) % 12; if (up > 0.3) l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * C.squash), 1, 1); }
        }
        // Старая штольня: the two mouths (rising out of the floor, then fallen in to rubble), a dotted glimmer under the floor
        // running from one to the other, a lamp-pip over each for every run left; underground, a furrow of thrown-up earth runs
        // behind the hero and a mound heaves where he is
        static void shaftGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.shaft; var m = s.shaft; var up = Min(1, m.t / C.rise); var ax = X(m.ax); var ay = Y(m.ay); var bx = X(m.bx); var by = Y(m.by);
          if (!m.end && m.t >= C.rise && m.ride == null) {   // the way between them: pale dots, a brighter pulse running along it
            var L = Hypot(bx - ax, by - ay); var n = Floor(L / 8);
            for (int i = 1; i < n; i++) {
              var q = i / n; var d = q * L;
              if (d < 16 || L - d < 16) continue;
              var x = Round(ax + (bx - ax) * q); var y = Round(ay + (by - ay) * q);
              if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
              var ph = ((q - s.t * 0.7) % 1 + 1) % 1; var wave = Max(0, Cos(ph * PI * 2));
              l.globalAlpha = 0.55 + 0.45 * wave * wave; l.fillStyle = "#120a1c"; l.fillRect(x - 1, y - 1, 5, 4);
              l.fillStyle = wave > 0.75 ? "#ffffff" : "#c9a6ff"; l.fillRect(x, y, 3, 2);
            }
            l.globalAlpha = 1;
          }
          var R = m.ride;
          if (R != null) {   // underground: the furrow behind him and the heaving mound
            var hx = X(s.hero.x); var hy = Y(s.hero.y + CONFIG.bog.foot); var x0 = X(R.x0); var y0 = Y(R.y0); var L = Hypot(hx - x0, hy - y0);
            for (double d = 0; d < L; d += 3) {
              var q = d / Or(L, 1); var x = Round(x0 + (hx - x0) * q); var y = Round(y0 + (hy - y0) * q); var j = Floor(d / 3);
              l.globalAlpha = 0.4 + 0.6 * q; l.fillStyle = "#14121c"; l.fillRect(x - 2, y - 1, 5, 3);
              l.fillStyle = T(j % 3) ? "#6a6480" : "#a8a0b8"; l.fillRect(x - 1 + (j % 2), y - (j % 3 == 1 ? 1 : 0), 2, 1);
              if (j % 2 == 0) { l.fillStyle = "#b89cff"; l.fillRect(x + (T(j % 4) ? 2 : -2), y + 1, 1, 1); }   // a crystal seam glints where he broke through
            }
            l.globalAlpha = 1;
            l.globalCompositeOperation = "lighter"; glow(hx, hy - 2, 16, "rgba(180,150,255,A)", 0.55); l.globalCompositeOperation = "source-over";
            l.fillStyle = "#14121c"; l.beginPath(); l.ellipse(hx, hy, 9, 4.5, 0, 0, PI * 2); l.fill();
            l.fillStyle = "#6a6480"; l.beginPath(); l.ellipse(hx, hy - 1, 7, 3.5, 0, 0, PI * 2); l.fill();
            l.fillStyle = "#a8a0b8"; l.fillRect(hx - 3, hy - 4, 5, 1); l.fillStyle = "#d4c0ff"; l.fillRect(hx + 2, hy - 3, 1, 1);
            for (int i = 0; i < 5; i++) {   // pebbles thrown up off the mound
              var q = (s.t * 4 + (double)i / 5) % 1; var an = i * 1.3 + Floor(s.t * 4 + (double)i / 5) * 0.7;
              l.fillStyle = T(i % 2) ? "#6a6480" : "#9a72e8";
              l.fillRect(Round(hx + Cos(an) * (3 + q * 7)), Round(hy - 2 - Sin(q * PI) * 7 + Sin(an) * 2), 1, 1);
            }
          }
          var left = C.trips - m.trips;
          foreach (var (cx, cy) in new[] { (ax, ay), (bx, by) }) {
            if (cx < -30 || cy < -40 || cx > W + 30 || cy > H + 30) continue;
            if (m.end) { spr("shaft", 2, cx, cy - 3, false, false, Max(0, 1 - m.endT / C.fall)); continue; }
            spr("shaft", Floor(s.t * 6 + cx * 0.1) % 2, cx, Round(cy - 4 + (1 - up) * 6), false, false, up);
            if (m.t < C.rise) continue;
            for (int i = 0; i < left; i++) {   // a lamp-pip for every run left
              var x = Round(cx - (left - 1) * 2.5 + i * 5) - 1; var y = cy - 22;
              l.fillStyle = "#120a1c"; l.fillRect(x - 1, y - 1, 4, 4); l.fillStyle = m.cd > 0 ? "#a8691a" : "#ffd27a"; l.fillRect(x, y, 2, 2);
            }
          }
        }
        // Горячий источник: the snow melts back round a pool of steaming turquoise water, dark wet stones at its lip, bubbles
        // coming up and steam drifting off; the hero wading in sends rings out from his feet. Icing over, the water pales, a
        // white crust creeps in from the rim and the steam thins away
        static void springGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.hotspring; var v = s.spring; var R = C.r * PPU; var ry = R * C.squash; var cx = X(v.x); var cy = Y(v.y);
          if (cx < -R - 12 || cy < -60 || cx > W + R + 12 || cy > H + ry + 12) return;
          double open = Min(1, v.t / C.open); var ice = v.t > C.life - C.fade ? Min(1, (v.t - (C.life - C.fade)) / C.fade) : 0;
          double @out = Max(0, Min(1, (C.life - v.t) / 0.5)); var sd = v.seed;
          l.globalAlpha = 0.5 * open * @out; pxEllipse(l, cx, cy + 1, R * 1.3, ry * 1.3, "#5c6378", sd);   // thawed ground through the snow
          l.globalAlpha = 0.7 * open * @out; pxEllipse(l, cx, cy, R * 1.1, ry * 1.1, "#343a4c", sd + 0.4);   // wet dark earth at the lip
          var wr = R * (0.25 + 0.75 * open); var wy = wr * C.squash;
          l.globalAlpha = @out;   // the water: deep teal at the rim, bright and shallow in the middle
          pxEllipse(l, cx, cy, wr, wy, "#1f6f86", sd + 0.7);
          pxEllipse(l, cx - 1, cy - 0.5, wr * 0.78, wy * 0.78, "#2f9eac", sd + 0.9);
          pxEllipse(l, cx - 2, cy - 1, wr * 0.45, wy * 0.45, "#5fd0cc");
          l.fillStyle = "#c8f6f0";   // glints on the water, slowly moving
          for (int i = 0; i < 4; i++) {
            var a = s.t * 0.4 + i * 1.7 + sd * 5; var q = 0.35 + 0.4 * hash(i, Floor(sd * 97));
            l.fillRect(Round(cx + Cos(a) * wr * q), Round(cy + Sin(a) * wy * q), T(i % 2) ? 2 : 1, 1);
          }
          if (ice > 0) {   // icing over: a pale skin, then a white crust from the rim with cracks
            l.globalAlpha = @out * Min(1, ice * 1.3) * 0.75; pxEllipse(l, cx, cy, wr, wy, "#b9d6ea", sd + 0.7);
            l.globalAlpha = @out * ice; pxEllipse(l, cx, cy, wr, wy, "#e8f2fa", sd + 0.7);
            l.globalAlpha = @out * (1 - ice * 0.6); pxEllipse(l, cx, cy, wr * (1 - ice), wy * (1 - ice), "#7fb4cc", sd);
            l.fillStyle = "#9ab8d0";
            for (int i = 0; i < 5; i++) { var a = (double)i / 5 * PI * 2 + sd * 4; for (int d = 0; d < Round(ice * wr * 0.8); d++) l.fillRect(Round(cx + Cos(a + Sin(d * 0.9) * 0.2) * (wr - d)), Round(cy + Sin(a + Sin(d * 0.9) * 0.2) * (wy - d * C.squash)), 1, 1); }
          }
          l.globalAlpha = @out * open;
          for (int i = 0; i < 9; i++) {   // stones round the lip, each with a cap of snow
            var a = (double)i / 9 * PI * 2 + sd * 6 + hash(i, 31) * 0.4; double px = Round(cx + Cos(a) * R * 1.04); double py = Round(cy + Sin(a) * ry * 1.06);
            var w = 2 + Round(hash(i, 37) * 2);
            l.fillStyle = "#262a36"; l.fillRect(px - 1, py - 1, w + 1, 3);
            l.fillStyle = "#4c5266"; l.fillRect(px - 1, py - 1, w, 2);
            l.fillStyle = "#e6eefa"; l.fillRect(px - 1, py - 2, w - 1, 1);
          }
          var warm = (1 - ice) * open * (0.35 + 0.65 * Min(1, (Nz(v.left, C.pool)) / C.pool));   // the steam thins as it gives its warmth
          if (warm > 0) {
            l.fillStyle = "#e8fffc";   // bubbles coming up and popping
            for (int i = 0; i < 6; i++) {
              var q = (s.t * (0.8 + hash(i, 41) * 0.8) + hash(i, 43)) % 1; var a = hash(i, 47) * PI * 2; var d = hash(i, 53) * 0.7;
              l.globalAlpha = @out * warm * (q < 0.85 ? 0.8 : (1 - q) * 5);
              l.fillRect(Round(cx + Cos(a) * wr * d), Round(cy + Sin(a) * wy * d), q > 0.8 ? 2 : 1, 1);
            }
            for (int i = 0; i < 5; i++) {   // steam rising off the water and drifting
              var q = (s.t * 0.35 + (double)i / 5 + sd) % 1; double ox = Sin(i * 2.1 + sd * 9) * wr * 0.6 + Sin(s.t * 0.8 + i) * 3 * q;
              l.globalAlpha = @out * warm * 0.5 * Sin(PI * q);
              pxEllipse(l, cx + ox, cy - 2 - q * 28, 3 + q * 6, 2 + q * 3.5, "#f4f8fc");
            }
            if (v.@in) {   // the hero wading: rings go out from his feet
              var h = s.hero; var hx = X(h.x); var hy = Y(h.y + CONFIG.bog.foot);
              for (int i = 0; i < 2; i++) {
                var q = (s.t * 1.2 + (double)i / 2) % 1;
                l.globalAlpha = @out * 0.7 * (1 - q); l.strokeStyle = "#bff2ee"; l.lineWidth = 1;
                l.beginPath(); l.ellipse(hx, hy, 3 + q * 9, (3 + q * 9) * C.squash, 0, 0, PI * 2); l.stroke();
              }
            }
          }
          l.globalAlpha = 1;
        }
        // Свет фонарей: a lantern (or a false one asleep: it must look the same) burns brighter, a gold ring runs out over the
        // ground from its foot again and again, and sparks rise off its flame
        static void lampMark(Game s, double sx, double sy, double seed)
        {
          var q = (s.t * 0.8 + seed) % 1;
          l.globalCompositeOperation = "lighter";
          glow(sx, sy - 13, 22, "rgba(255,196,90,A)", 0.2 + Sin(s.t * 3 + seed * 5) * 0.06);
          l.globalCompositeOperation = "source-over";
          l.lineWidth = 1;
          for (int k = 0; k < 2; k++) {   // two rings running out from the foot, half a beat apart, each with a dark under-line
            var qq = (q + k * 0.5) % 1; var rx = 6 + qq * 14; var a = 1 - qq;
            l.globalAlpha = 0.45 * a; l.strokeStyle = "#2a1808";
            l.beginPath(); l.ellipse(sx, sy + 4, rx, rx * 0.45, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 0.95 * a; l.strokeStyle = "#ffd27a";
            l.beginPath(); l.ellipse(sx, sy + 3, rx, rx * 0.45, 0, 0, PI * 2); l.stroke();
          }
          l.fillStyle = "#fff2b0";
          for (int i = 0; i < 3; i++) { var k = (s.t * 0.9 + (double)i / 3 + seed) % 1; l.globalAlpha = 1 - k; l.fillRect(Round(sx + Sin(k * 6 + i * 2 + seed * 9) * 3), Round(sy - 18 - k * 14), 1, 1); }
          l.globalAlpha = 1;
        }
        // Обережный мел: the circle on the ground. A dark under-line so it reads on snow too, the chalk line over it, drawn round
        // in its first moments; an inner thin ring with six signs between the two, four short candles on the line, a faint warm
        // light inside. Its last seconds it flickers and the line wears away in gaps
        static void chalkGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.props.chalk; var c = s.chalk; var R = C.r * PPU; var ry = R * C.squash; var cx = X(c.x); var cy = Y(c.y);
          if (cx < -R - 8 || cy < -ry - 30 || cx > W + R + 8 || cy > H + ry + 8) return;
          double drawn = Min(1, c.age / 0.35); var late = c.t < C.warn ? 1 - c.t / C.warn : 0;
          var blink = T(late) ? 0.6 + 0.4 * Cos(c.t * (8 + late * 16)) : 1; double @out = Min(1, c.t / 0.3);
          var a0 = -PI / 2; double n = Max(24, Round(PI * 2 * R / 1.6));
          l.globalAlpha = 0.11 * blink * @out * drawn; pxEllipse(l, cx, cy, R, ry, "#fff4d8");   // the warm hush inside
          for (int pass = 0; pass < 2; pass++) {   // the dark under-line, then the chalk itself
            l.fillStyle = T(pass) ? "#f6f2e4" : "rgba(30,24,40,0.5)";
            for (int j = 0; j < n * drawn; j++) {
              if (T(late) && hash(j, c.n * 7 + 3) < late * 0.7) continue;   // worn away
              var a = a0 + j / n * PI * 2; double px = Round(cx + Cos(a) * R); double py = Round(cy + Sin(a) * ry);
              var grain = hash(j, c.n + 11);
              l.globalAlpha = (T(pass) ? 0.65 + 0.35 * grain : 0.8) * blink * @out;
              if (T(pass)) l.fillRect(px, py, 2, grain > 0.3 ? 2 : 1); else l.fillRect(px - 1, py - 1, 4, 4);
            }
          }
          if (drawn >= 1) {
            l.fillStyle = "#efe9d6";   // the thin inner ring, dotted
            for (int j = 0; j < n; j += 2) {
              if (T(late) && hash(j, c.n * 5 + 1) < late) continue;
              var a = a0 + j / n * PI * 2;
              l.globalAlpha = 0.6 * blink * @out; l.fillRect(Round(cx + Cos(a) * R * 0.72), Round(cy + Sin(a) * ry * 0.72), 1, 1);
            }
            var SIGNS = new[] { new double[] { 0, 1, 2, 4, 7 }, new double[] { 1, 3, 4, 5, 7 }, new double[] { 0, 2, 4, 6, 8 }, new double[] { 1, 4, 6, 7, 8 }, new double[] { 0, 3, 4, 5, 8 }, new double[] { 2, 4, 5, 6, 7 } };   // 3×3 marks
            for (int i = 0; i < 6; i++) {   // six signs between the rings
              var a = a0 + (i + 0.5) / 6 * PI * 2; double gx = Round(cx + Cos(a) * R * 0.86) - 1; double gy = Round(cy + Sin(a) * ry * 0.86) - 1;
              l.globalAlpha = 0.85 * blink * @out;
              foreach (var b in SIGNS[(int)((i + c.n) % 6)]) { l.fillStyle = "rgba(30,24,40,0.45)"; l.fillRect(gx + b % 3, gy + Floor(b / 3) + 1, 1, 1); }
              l.fillStyle = "#fbf8ee";
              foreach (var b in SIGNS[(int)((i + c.n) % 6)]) l.fillRect(gx + b % 3, gy + Floor(b / 3), 1, 1);
            }
            for (int i = 0; i < 4; i++) {   // four short candles on the line, their flames trembling
              var a = PI / 4 + i * PI / 2; double px = Round(cx + Cos(a) * R); double py = Round(cy + Sin(a) * ry);
              l.globalAlpha = @out;
              l.fillStyle = "rgba(20,16,28,0.45)"; l.fillRect(px - 2, py, 5, 1);
              l.fillStyle = "#e9dfc4"; l.fillRect(px - 1, py - 4, 3, 4);
              l.fillStyle = "#c4b594"; l.fillRect(px + 1, py - 4, 1, 4);
              var fl = Sin(s.t * 13 + i * 2.1) > 0 ? 1 : 0;
              l.globalAlpha = @out * blink;
              l.fillStyle = "#ffb347"; l.fillRect(px, py - 6 - fl, 1, 2 + fl);
              l.fillStyle = "#fff3c2"; l.fillRect(px, py - 5, 1, 1);
            }
          }
          l.globalAlpha = 1;
        }
        // over the actors: a faint ward light along the line and motes rising off it, so the circle still reads through a crowd
        // standing on it (a thin lighter stroke, not a fill: a fill would wash out the hero and the foes)
    }
}
