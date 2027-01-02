// render.js: испытание «Пропасть за спиной» (C350): CHM_EARTH, chmWide, chmGround, chmHero, chmDip, chmSunk, chmOver, chmFx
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
        // «Пропасть за спиной». `chmGround`: the cracks running after his feet, then the chasm: all its pits drawn as one, layer by layer (a lip, three
        // bands of the wall, the dark), the crystals glinting down in it; `chmHero`: he drops in and scrabbles at the edge; `chmSunk`: a foe down in it;
        // `chmOver`: over the crowd, the edge ahead of him: a red «!», and the leap a dash would make; `chmFx`: stones, dust, crystals thrown back up
        static readonly Dictionary<string, string[]> CHM_EARTH = new Dictionary<string, string[]> {   // lip, three bands of the wall, the dark, stones
          ["forest"] = new[] { "#7fae68", "#8a6240", "#62442c", "#40291c", "#0d0a14", "#a98258" }, ["pass"] = new[] { "#f2f7ff", "#8ea6d0", "#627aa8", "#3d5080", "#0e1428", "#c6d6f0" },
          ["ash"] = new[] { "#8a7872", "#6a4a42", "#4a322e", "#30201f", "#0e0709", "#9a8078" }, ["marsh"] = new[] { "#7e8c52", "#5e5030", "#443a24", "#2c2618", "#080c0c", "#8a7c50" },
          ["ruins"] = new[] { "#9ca08a", "#72695a", "#524b41", "#383330", "#0c0b10", "#a49c88" }, ["mines"] = new[] { "#8078a8", "#544a74", "#3c3456", "#292340", "#07050e", "#9084bc" },
          ["dunes"] = new[] { "#f6e0ac", "#cf9f60", "#a27644", "#704c2c", "#1a0f0c", "#e0bc84" }, ["field"] = new[] { "#c8ac5c", "#84602f", "#604624", "#412d18", "#100a0a", "#b08c4c" } };
        static string[] chmEarth(Game s) => CHM_EARTH.TryGetValue(s.mapId ?? "forest", out var v) ? v : CHM_EARTH["forest"];
        struct ChmPit { public double x, y, k, rx, ry, n; public ChasmMark p; }
        static double chmWide(ChasmMark p)   // how wide it gapes, 0..1
        {
          var C = CONFIG.chasm; double t = p.t - C.crack;
          return !p.open ? 0 : t < C.gape ? 0.35 + 0.65 * t / C.gape : t < C.life ? 1 : Max(0, 1 - (t - C.life) / C.shut);
        }
        static readonly (double, int)[] CHM_BANDS = { (0, 1), (3, 2), (6, 3), (9, 4) };
        static void chmGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.chasm; var E = chmEarth(s); double R = C.r * PPU; var L = new List<ChmPit>(); var P = s.chmP;
          for (int i = 0; i < P.Count; i++) {
            var p = P[i]; double x = Round(X(p.x)), y = Round(Y(p.y));
            if (x < -30 || y < -30 || x > W + 30 || y > H + 30) continue;
            if (p.open) { double k = chmWide(p); if (k > 0) L.Add(new ChmPit { x = x, y = y, k = k, rx = Round(R * k), ry = Round(R * C.flat * k), n = p.n, p = p }); continue; }
            if (!p.go) continue;
            double q = Min(1, p.t / C.crack); bool late = q > 0.62; double jig = late ? Round(Sin(s.t * 50 + p.n) * 0.8) : 0; var z = i + 1 < P.Count ? P[i + 1] : null; int w = q < 0.4 ? 1 : q < 0.75 ? 2 : 3;
            if (late) pxEllipse(l, x + jig, y, R * (0.45 + q * 0.4), R * C.flat * (0.45 + q * 0.4), E[3], p.n + 1);   // the ground sags
            bool on = z != null && z.n == p.n + 1 && Hypot(z.x - p.x, z.y - p.y) < C.step * 2;
            double x0 = x - 6, y0 = y, x1 = on ? Round(X(z.x)) : x + 6, y1 = x1 == x + 6 ? y : Round(Y(z.y));
            if (x1 != x + 6) x0 = x;
            for (int o = 1; o >= 0; o--) {   // a jagged crack on to the next mark, with twigs to the sides
              l.fillStyle = o == 1 ? E[0] : E[4];
              double px = x0, py = y0;
              for (int j = 1; j <= 4; j++) {
                double u = j / 4.0, qx = Round(x0 + (x1 - x0) * u + (j < 4 ? (hash(p.n, j) - 0.5) * 7 : 0)), qy = Round(y0 + (y1 - y0) * u + (j < 4 ? (hash(p.n, j + 9) - 0.5) * 6 : 0)), m = Max(Abs(qx - px), Max(Abs(qy - py), 1));
                for (int k = 0; k <= m; k++) l.fillRect(Round(px + (qx - px) * k / m) + jig, Round(py + (qy - py) * k / m) + o, w, w);
                px = qx; py = qy;
              }
              for (int j = 0; j < 3; j++) {
                double a = hash(p.n, j + 20) * 6.28, len = Round(q * (6 + hash(p.n, j + 30) * 9));
                for (int k = 2; k < len; k++) l.fillRect(Round(x + Cos(a + Sin(k * 0.9 + j) * 0.3) * k * 1.3) + jig, Round(y + Sin(a + Sin(k * 0.9 + j) * 0.3) * k * 0.8) + o, w > 1 && k < len * 0.5 ? 2 : 1, 1);
              }
            }
          }
          if (L.Count == 0) return;
          for (int i = L.Count - 1; i > 0; i--) {   // up and down the field the pits lie too far apart to look like one: another between each two
            var a = L[i - 1]; var b = L[i]; double dy = Abs(b.y - a.y);
            if (b.n == a.n + 1 && dy > 5 && dy < 24 && a.k > 0.9 && b.k > 0.9) L.Add(new ChmPit { x = Round((a.x + b.x) / 2), y = Round((a.y + b.y) / 2), k = 1, rx = Min(a.rx, b.rx), ry = Min(a.ry, b.ry), n = a.n + 0.5, p = null });
          }
          foreach (var o in L) pxEllipse(l, o.x, o.y + 1, o.rx + 3, o.ry + 2, E[3], o.n * 0.37 + 1);
          foreach (var o in L) pxEllipse(l, o.x, o.y, o.rx + 2, o.ry + 1, E[0], o.n * 0.37 + 1);
          foreach (var o in L) if (o.k > 0.9) for (int j = 0; j < 4; j++) {   // stones on the brink
            double a = hash(o.n, j + 40) * 6.28; l.fillStyle = j % 2 != 0 ? E[5] : E[1]; l.fillRect(Round(o.x + Cos(a) * (o.rx + 2)) - 1, Round(o.y + Sin(a) * (o.ry + 1)) - 1, 3 + j % 2, 2);
          }
          foreach (var (d, c) in CHM_BANDS) foreach (var o in L) { double v = d * o.k; if (o.ry - v / 2 > 1) pxEllipse(l, o.x, o.y + v / 2, o.rx - d / 3, o.ry - v / 2, E[c]); }
          foreach (var o in L) if (o.p != null && o.k > 0.9) {
            double u = (s.t * 0.35 + hash(o.n, 50)) % 1;   // dusk drifting up out of the deep
            l.globalAlpha = 0.55 * Sin(u * PI); l.fillStyle = "#7a5cc8"; l.fillRect(Round(o.x + (hash(o.n, 51) - 0.5) * o.rx * 1.3), Round(o.y + 5 - u * 5), 2, 1); l.globalAlpha = 1;
            if (o.p.gems != null) for (int j = 0; j < Min(4, o.p.gems.Count); j++) {
              var g = o.p.gems[j]; double tw = 0.5 + 0.5 * Sin(s.t * 6 + o.n + j * 2), x = o.x + Round((hash(o.n, 60 + j) - 0.5) * o.rx * 1.2), y = o.y + 4 + Round(hash(o.n, 70 + j) * 3);
              l.fillStyle = g.v >= 10 ? "#ff6e5e" : g.v >= 3 ? "#8af06c" : "#6fb8ff"; l.fillRect(x, y, 2, 2); if (tw > 0.8) { l.fillStyle = "#ffffff"; l.fillRect(x, y, 1, 1); }
            }
          }
        }
        static void chmHero(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var F = s.chmIn; var C = CONFIG.chasm; var h = s.hero; double x = X(h.x), y = Y(h.y), gy = Round(Y(h.y + CONFIG.bog.foot)) + 5, q = Min(1, F.t / 0.16), @out = Max(0, (F.t - C.down + 0.1) / 0.1);
          double dip = q < 1 ? q * q * 25 : 25 - 6 * Abs(Sin((F.t - 0.16) * 11)) + @out * 3, jig = q >= 1 ? Round(Sin(s.t * 30)) : 0;
          l.save(); l.beginPath(); l.rect(Round(x) - 40, gy - 90, 80, 90); l.clip();
          spr(heroSprite(s), q < 1 ? 5 : Floor(s.t * 14) % 4, x + jig, y + Round(dip), h.facing < 0, F.t < 0.12);
          l.restore();
          if (q >= 1) for (int d = -1; d <= 1; d += 2) { l.fillStyle = "#1a1420"; l.fillRect(Round(x) + d * 7 - 2, gy - 4, 4, 3); l.fillStyle = "#f0c8a0"; l.fillRect(Round(x) + d * 7 - 1, gy - 4, 2, 2); }   // his hands on the edge
        }
        static double chmDip(Foe a) { var C = CONFIG.chasm; double Tm = C.hold * (a.elite ? C.elite : 1); return Max(0, Min(1, Min((Tm - a.pitT) / 0.14, a.pitT / 0.28))); }
        static void chmSunk(Game s, Foe a, double sx, double sy, double w, double h0)   // the dark up to its chest
        {
          double k = a.elite ? 1.7 : 1, hh = h0 * k, S = Round(hh * 0.42 * chmDip(a)), wl = Round(sy + hh / 2) - 1; var E = chmEarth(s);
          if (S < 2) return;
          double cy = Round(wl + S / 2 + 1), rx = Round(w * k * 0.55), ry = Round(S / 2) + 2, end = Round(sy + a.r * 1.4 * PPU + CONFIG.chasm.r * CONFIG.chasm.flat * PPU) - 2;   // no lower than the pit's own edge
          l.fillStyle = E[4]; for (double y = -ry; y <= ry && cy + y <= end; y++) { double v = Round(rx * Sqrt(1 - y / ry * (y / ry))); if (v > 0) l.fillRect(Round(sx) - v, cy + y, v * 2, 1); }
          for (int i = 0; i < 3; i++) { double u = (s.t * 2.2 + i / 3.0 + a.phase) % 1; l.fillStyle = E[i % 2 != 0 ? 5 : 1]; l.fillRect(Round(sx + (i - 1) * w * k * 0.4), Round(wl - 2 + u * 7), 2, 1); }   // earth crumbles under its claws
        }
        static void chmOver(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.chasm; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.chmIn != null && s.chmIn.t < C.down) { chmHero(s, X, Y); return; }
          if (h.fly != null || h.dashT > 0 || !h.moving || h.hp <= 0) return;
          double d0 = 0, d1 = 0;
          for (double d = 6; d <= 58; d += 3) { bool on = Sim.chmAt(s, h.x + h.dirX * d, h.y + foot + h.dirY * d, -1) != null; if (on && d0 == 0) { if (d > 34) return; d0 = d; } if (!on && d0 != 0) { d1 = d; break; } }
          if (d0 == 0) return;
          double near = 1 - (d0 - 6) / 28, x = Round(X(h.x + h.dirX * d0)), y = Round(Y(h.y + foot + h.dirY * d0)), up = Round(Abs(Sin(s.t * 9)) * 3), a = Min(1, near * 1.6 + 0.2);
          bool can = (s.dashCd <= 0 || s.dashSpare > 0) && d1 != 0 && d1 < CONFIG.dash.dist + 6;
          l.globalAlpha = a;
          if (can) {   // the leap a dash would make, a dotted arc
            double x0 = X(h.x), y0 = Y(h.y + foot), x1 = X(h.x + h.dirX * CONFIG.dash.dist), y1 = Y(h.y + foot + h.dirY * CONFIG.dash.dist), run = (s.t * 2) % 1;
            for (int i = 1; i < 9; i++) { double u = (i + run) / 9, xx = Round(x0 + (x1 - x0) * u), yy = Round(y0 + (y1 - y0) * u - Sin(u * PI) * 15); l.fillStyle = "#10203a"; l.fillRect(xx - 2, yy - 2, 5, 5); l.fillStyle = i % 2 != 0 ? "#ffffff" : "#8fe0ff"; l.fillRect(xx - 1, yy - 1, 3, 3); }
            pxEllipse(l, x1, y1, 8, 4, "#10203a"); pxEllipse(l, x1, y1, 6, 3, "#8fe0ff"); pxEllipse(l, x1, y1, 3, 1.5, "#ffffff");
          } else for (int o = 1; o >= 0; o--) { l.fillStyle = o == 1 ? "#2a0a10" : Floor(s.t * 10) % 2 != 0 ? "#ffffff" : "#ff5a4a"; l.fillRect(x - 2 - o, y - 22 - up - o, 4 + o * 2, 9 + o * 2); l.fillRect(x - 2 - o, y - 11 - up - o, 4 + o * 2, 3 + o * 2); }
          l.globalAlpha = 1;
        }
        static void chmFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          var E = chmEarth(s); double q = f.t / f.life, x = X(f.x), y = Y(f.y), R = CONFIG.chasm.r * PPU;
          if (f.type == "chmopen") {   // the crust drops away: clods go down, dust comes up
            for (int i = 0; i < 5; i++) { double a = hash(f.n, i) * 6.28, d = R * (0.3 + hash(f.n, i + 9) * 0.6); if (q < 0.6) { l.globalAlpha = 1 - q / 0.6; l.fillStyle = i % 2 != 0 ? E[0] : E[1]; l.fillRect(Round(x + Cos(a) * d * (1 - q * 0.5)) - 1, Round(y + Sin(a) * d * 0.6 + q * 12), 4, 3); } }
            l.globalAlpha = 0.5 * (1 - q); l.fillStyle = E[5]; for (int i = 0; i < 4; i++) { double a = hash(f.n, i + 20) * 6.28; l.fillRect(Round(x + Cos(a) * (R + q * 5)), Round(y + Sin(a) * R * 0.7 - q * 11), 3, 2); }
          } else if (f.type == "chmdunk" || f.type == "chmout") {
            int n = 6; bool @out = f.type == "chmout";
            for (int i = 0; i < n; i++) { double a = (double)i / n * 6.28 + f.x, d = f.r * PPU * 0.8 + q * 9; l.globalAlpha = 0.9 * (1 - q); l.fillStyle = i % 2 != 0 ? E[5] : E[0]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.5 - Sin(q * PI) * (@out ? 11 : 5)), 2, 2); }
          } else if (f.type == "chmfall" || f.type == "chmland") {
            l.globalAlpha = 1 - q; lapRing(x, y, 8 + q * 20, 0.55, 16, 0, E[5]);
            for (int i = 0; i < 12; i++) { double a = i / 12.0 * 6.28, d = 7 + q * 19; l.fillStyle = i % 3 == 0 ? "#ffffff" : i % 3 == 1 ? E[5] : E[1]; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d * 0.55 - Sin(q * PI) * 13), 3, 3); }
          } else if (f.type == "chmgems") for (int i = 0; i < 3 + f.k; i++) {   // thrown up out of the closing earth
            double a = i * 2.4, d = q * 13; l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = i % 3 == 0 ? "#ffffff" : i % 3 == 1 ? "#9fe0ff" : "#c0a0ff"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.5 - Sin(q * PI) * 17), 2, 2);
          }
          l.globalAlpha = 1;
        }
    }
}
