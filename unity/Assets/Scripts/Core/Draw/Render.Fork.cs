// render.js: Распутье (C300): forkRise, forkGlow, forkGround, forkSigns, the stone, the hero's heat, the flare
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
        // Распутье: how far the stone is out of the ground (0..1), and how bright its roads are (they blink through the last seconds)
        static string[] FORK_C(string kind) => kind == "might" ? new[] { "#ff6a4a", "255,106,74", "#ffc0a0" } : kind == "gold" ? new[] { "#ffd24a", "255,210,74", "#fff2b0" } : new[] { "#5fe07a", "95,224,122", "#d8ffd0" };
        static double forkRise(Fork k) { var F = CONFIG.omen.fork; return Max(0, Min(1, k.t / 0.5, k.got >= 0 ? 1 - (k.gt - 0.3) / (F.sink - 0.3) : (F.life - k.t) / F.sink)); }
        static double forkGlow(Fork k) { var F = CONFIG.omen.fork; double left = F.life - k.t; return k.got < 0 && left < F.warn && left > F.sink && Floor(left * 5) % 2 != 0 ? 0.5 : 1; }
        // the three roads on the ground: a strip of worn earth and flags, lights of its colour running along it to the ring at its
        // end. Until they ripen the roads only grow out from the stone; the taken one flares, the others crumble
        static void forkGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var F = CONFIG.omen.fork; var k = s.fork; double grow = Min(1, k.t / F.ripe), rise = forkRise(k), dim = forkGlow(k); bool live = k.t >= F.ripe;
          for (int i = 0; i < 3; i++) {
            var (ex, ey) = forkEnd(k, i); var C = FORK_C(k.kinds[i]); double x0 = X(k.x), y0 = Y(k.y), x1 = X(ex), y1 = Y(ey), L = Or(Hypot(x1 - x0, y1 - y0), 1), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
            bool lost = k.got >= 0 && k.got != i; double a = (lost ? Max(0, 1 - k.gt / 0.35) : 1) * rise;
            if (a <= 0) continue;
            double R = F.end * PPU, ry = R * F.flat, from = 9, to = (L - R * 0.8 - from) * grow + from;
            l.globalAlpha = 0.34 * a; l.fillStyle = "#2a1c14";
            l.beginPath(); l.moveTo(x0 + ux * from - uy * 3, y0 + uy * from + ux * 3); l.lineTo(x0 + ux * to - uy * 5, y0 + uy * to + ux * 5); l.lineTo(x0 + ux * to + uy * 5, y0 + uy * to - ux * 5); l.lineTo(x0 + ux * from + uy * 3, y0 + uy * from - ux * 3); l.closePath(); l.fill();
            for (var (d, n) = (from + 2, 0); d < to; d += 4, n++) {   // the flags, laid left and right in turn, and the light running over them
              double o = (n % 2 != 0 ? 2 : -2) + (hash(n, i) - 0.5) * 1.5, px = Round(x0 + ux * d - uy * o), py = Round(y0 + uy * d + ux * o), run = live && !lost ? Max(0, 1 - Abs(((s.t * 34 + i * 9) % 46) - (d - from)) / 9) : 0;
              l.globalAlpha = 0.75 * a; l.fillStyle = "#1c1a2a"; l.fillRect(px - 2, py, 4, 2);
              l.globalAlpha = 0.8 * a; l.fillStyle = n % 3 != 0 ? "#8a8ea6" : "#a4a8bc"; l.fillRect(px - 2, py - 1, 4, 2);
              l.globalAlpha = (0.3 + 0.7 * run) * a * dim; l.fillStyle = C[0]; l.fillRect(px - 2, py - 1, 4, 2);
              if (run > 0.6) { l.globalAlpha = a * dim; l.fillStyle = C[2]; l.fillRect(px - 1, py - 1, 2, 1); }
            }
            if (grow < 1) continue;
            double b = Min(1, (k.t - F.ripe) / 0.25), won = k.got == i ? Max(0, 1 - k.gt / 0.6) : 0, pul = 0.5 + 0.5 * Sin(s.t * 5 + i);
            l.globalAlpha = (0.16 + 0.06 * pul + 0.4 * won) * a * dim; l.fillStyle = C[0]; l.beginPath(); l.ellipse(x1, y1, R * b, ry * b, 0, 0, PI * 2); l.fill();
            l.globalAlpha = 0.5 * a; l.strokeStyle = "#120a1c"; l.lineWidth = 1; l.beginPath(); l.ellipse(x1, y1 + 1, R * b, ry * b, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 0.95 * a * dim; l.strokeStyle = C[0]; l.beginPath(); l.ellipse(x1, y1, R * b, ry * b, 0, 0, PI * 2); l.stroke();
            for (int j = 0; j < 4; j++) { double q = (s.t * 0.8 + j / 4.0 + i * 0.13) % 1, an = j * 2.1 + i; l.globalAlpha = (1 - q) * a * dim; l.fillStyle = C[2]; l.fillRect(Round(x1 + Cos(an) * R * 0.7), Round(y1 + Sin(an) * ry * 0.7 - q * 16), 1, 2); }
          }
          l.globalAlpha = 1;
        }
        // the signs hang over the ends of the roads and over the crowd, swaying; the taken one flies up and out
        static void forkSigns(Game s, Func<double, double> X, Func<double, double> Y) {
          var F = CONFIG.omen.fork; var k = s.fork; double rise = forkRise(k); bool live = k.t >= F.ripe;
          for (int i = 0; i < 3; i++) {
            var (ex, ey) = forkEnd(k, i); var C = FORK_C(k.kinds[i]); bool mine = k.got == i, lost = k.got >= 0 && !mine;
            double q = Max(0, Min(1, (k.t - 0.25 - i * 0.12) / 0.3)), a = (lost ? Max(0, 1 - k.gt / 0.3) : mine ? Max(0, 1 - k.gt / 0.7) : q * rise) * forkGlow(k);
            if (a <= 0) continue;
            double x = Round(X(ex)), y = Round(Y(ey) - 17 + (1 - q) * 8 + Sin(s.t * 2.6 + i * 2) * 1.4 - (mine ? k.gt * 34 : 0) + (lost ? k.gt * 20 : 0)); var sp = SP["forkSign"][Array.IndexOf(FORK_ROADS, k.kinds[i])];
            l.globalCompositeOperation = "lighter"; glow(x, y, 15, $"rgba({C[1]},A)", (live ? 0.6 : 0.3) * a); l.globalCompositeOperation = "source-over";
            l.globalAlpha = a; l.drawImage(sp.n, x - Floor(sp.w / 2.0), y - Floor(sp.h / 2.0));
          }
          l.globalAlpha = 1;
        }
        // the rune stone grinds up out of the ground, its runes lighting one row after another; taken or left, it sinks back
        static void forkStoneDraw(Game s, Fork k, Func<double, double> X, Func<double, double> Y)
        {
          double sx = X(k.x), sy = Y(k.y), rise = forkRise(k); bool moving = k.t < 0.5 || rise < 1; double sh = moving ? (Floor(s.t * 40) % 2 != 0 ? 1 : -1) : 0;
          if (sx < -20 || sy < -10 || sx > W + 20 || sy > H + 40) return;
          pxEllipse(l, sx, sy, Max(1, Round(13 * rise)), 4, "rgba(12,8,30,0.42)");
          l.save(); l.beginPath(); l.rect(sx - 16, sy - 40, 32, 42); l.clip();
          double top = sy + 2 - 14.5 + Round((1 - rise) * 31);
          spr("forkStone", k.t > 0.5 && rise == 1 ? 1 : 0, sx + sh, top);
          l.restore();
          if (rise == 1) { l.globalCompositeOperation = "lighter"; for (int i = 0; i < 3; i++) { if (k.t > 0.5 + i * 0.2) glow(sx - 1, sy - 17 + i * 6, 9, $"rgba({FORK_C(FORK_ROADS[i])[1]},A)", 0.2 + 0.08 * Sin(s.t * 3 + i * 2)); } l.globalCompositeOperation = "source-over"; }
          if (moving) for (int i = 0; i < 8; i++) { double q = (s.t * 2.4 + i * 0.37) % 1, an = i * 0.8; l.globalAlpha = (1 - q) * 0.8; l.fillStyle = i % 3 != 0 ? "#8a7258" : "#c0a888"; l.fillRect(Round(sx + Cos(an) * (10 + q * 9)), Round(sy + Sin(an) * 3 - Sin(q * PI) * 6), 2, 1 + (i & 1)); }
          l.globalAlpha = 1;
        }
        // about the hero: the red heat of the sword's road, or the falling green of the heart's
        static void forkHero(Game s, double sx, double sy)
        {
          if (s.forkMight > 0) {   // Распутье, the sword's road: a red heat about him, embers whirling up; it fades out in the last three seconds
            double k = Min(1, s.forkMight / 3) * (s.forkMight < 3 && Floor(s.t * 6) % 2 != 0 ? 0.5 : 1);
            l.globalCompositeOperation = "lighter"; glow(sx, sy + 2, 15, "rgba(255,90,60,A)", (0.34 + 0.07 * Sin(s.t * 7)) * k); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 5; i++) { double q = (s.t * 1.1 + i / 5.0) % 1, an = q * 5 + i * 1.26; l.globalAlpha = (1 - q) * k; l.fillStyle = i % 2 != 0 ? "#ffb060" : "#ff6a4a"; l.fillRect(Round(sx + Cos(an) * (9 - q * 4)), Round(sy + 9 - q * 24), 1, 2); }
            l.globalAlpha = 1;
          } else if (s.forkWeak > 0) {   // the heart's road: green leaves of light sink about him while his arm is weak
            double k = Min(1, s.forkWeak / 2);
            for (int i = 0; i < 4; i++) { double q = (s.t * 0.7 + i / 4.0) % 1; l.globalAlpha = Sin(q * PI) * 0.9 * k; l.fillStyle = i % 2 != 0 ? "#8af0a0" : "#4ab866"; double px = Round(sx - 8 + i * 5 + Sin(q * 6 + i) * 2), py = Round(sy - 10 + q * 20); l.fillRect(px, py, 2, 1); l.fillRect(px + (i & 1), py + 1, 1, 1); }
            l.globalAlpha = 1;
          }
        }
        static void forkFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          var C = FORK_C(f.kind); double k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), R = CONFIG.omen.fork.end * PPU * (1 + 1.9 * Sqrt(k)), hgt = Round(70 * Min(1, k * 6) * a), w = Max(1, Round(9 * a));
          l.globalCompositeOperation = "lighter"; glow(cx, cy - 6, 34, $"rgba({C[1]},A)", 0.75 * a);
          l.fillStyle = $"rgba({C[1]},{(0.35 * a).toFixed(3)})"; l.fillRect(Round(cx - w), Round(cy - hgt), w * 2, hgt);
          l.fillStyle = $"rgba(255,255,255,{(0.5 * a).toFixed(3)})"; l.fillRect(Round(cx - w / 3), Round(cy - hgt - 4), Max(1, Round(w * 0.66)), hgt + 4);
          l.globalCompositeOperation = "source-over";
          l.strokeStyle = $"rgba({C[1]},{(0.95 * a).toFixed(3)})"; l.lineWidth = k < 0.3 ? 2 : 1; l.beginPath(); l.ellipse(cx, cy, R, R * CONFIG.omen.fork.flat, 0, 0, PI * 2); l.stroke();
          for (int i = 0; i < 14; i++) { double an = i * 0.449 * 2, r = R * (0.35 + 0.5 * hash(i, 3)), up = k * (18 + 22 * hash(i, 7)); l.fillStyle = $"rgba({(i % 2 != 0 ? C[1] : "255,255,255")},{a.toFixed(3)})"; l.fillRect(Round(cx + Cos(an) * r), Round(cy + Sin(an) * r * 0.6 - up), i % 3 != 0 ? 1 : 2, 2); }
        }
    }
}
