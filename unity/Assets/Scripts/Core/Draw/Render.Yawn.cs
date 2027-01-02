// render.js: Сон-трава (C330): zee, foeBody, yawnFoe, dreamHerb, dreamCloud, yawnFx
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
        // Сон-трава (yawnSystem in core.js). `yawnFoe`: one yawning (it stretches, its mouth wide open, a ring of drowsiness runs out),
        // then asleep on its feet in a nightcap, breathing, a bubble at its nose; `dreamHerb`: the flowers at the hero's shoulder, open
        // once they are ready; `yawnFx`: pollen drifting to the first one, a cap flying off, waking by itself
        static void zee(double x, double y, string c) { l.fillStyle = c; l.fillRect(x, y, 4, 1); l.fillRect(x + 2, y + 1, 1, 1); l.fillRect(x + 1, y + 2, 1, 1); l.fillRect(x, y + 3, 4, 1); }
        static (SpriteImg sp, double k, double foot, string name) foeBody(Foe e) {   // the picture of a foe held by some spell, how much larger than drawn (an elite), and how far under e.y its feet are
          string name = T(e.spr) ? e.spr : ENEMIES[e.type].sprite; var list = SP[name]; var sp = list[(int)(Floor(e.phase) % list.Count)]; double k = e.elite ? (sp.w > 24 ? 1.5 : 2) * Or(e.grow, 1) : 1, foot = sp.h * k / 2 - (k - 1) * 4;
          return e.elite && e.matN > 0 ? (SP["matry"][CONFIG.elite.traits["matry"].n - e.matN], 1, foot, "matry") : (sp, k, foot, name);
        }
        static void yawnFoe(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          double x = X(e.x), y = Y(e.y); bool wt = e.flash > 0;
          if (x < -30 || y < -40 || x > W + 30 || y > H + 40) return;
          var (sp, k, under, name) = foeBody(e); var (ox, hy) = soloHead(name); double foot = Round(y + under), dir = e.napF ? -1 : 1;
          var K = CONFIG.hero.yawn; bool yawning = e.yawnT > 0; double q = yawning ? 1 - e.yawnT / K.yawn : 0, wide = yawning ? Sin(Min(1, q * 1.35) * PI) : 0;
          double breath = Sin(s.t * 2.6 + e.phase), sink = yawning ? Max(0, (q - 0.7) / 0.3) : Min(1, e.napT / 0.15);
          double kh = k * (1 + 0.16 * wide - sink * (0.1 - 0.035 * breath)), kw = k * (1 - 0.07 * wide + sink * (0.05 - 0.02 * breath)), w = Round(sp.w * kw), h = Round(sp.h * kh);
          shadow(x, foot - 1, Max(8, Round(sp.w * k * 0.7)));
          l.drawImage(e.napF ? (wt ? sp.wf : sp.f) : wt ? sp.wn : sp.n, 0, 0, sp.w, sp.h, Round(x - w / 2), foot - h, w, h);
          double top = Round(foot - h + hy * kh), hx = Round(x + dir * ox * kw), fx = Round((hx + x) / 2 + dir * 2 * k), fy = Round(top + Min(8 * k, (foot - top) * 0.36));   // the top of its head, its face
          if (e.elite) spr("frogcrown", 0, hx, top - 2);
          if (yawning) {
            if (wide > 0.25) {   // the mouth
              double a = Max(1, Round(Min(5, sp.w * 0.15) * (k > 1 ? k * 0.7 : 1) * wide)), b = Max(1, Round(a * 1.35));
              pxEllipse(l, fx, fy, a + 1, b + 1, "#1c0814"); pxEllipse(l, fx, fy, a, b, "#7a1c34"); l.fillStyle = "#f08a96"; l.fillRect(fx - Max(0, a - 2), fy + b - 1, Max(1, a * 2 - 3), 1);
            }
            double r = (q - 0.2) / 0.8; if (r > 0) { l.globalAlpha = (1 - r) * 0.8; l.strokeStyle = "#d8b4ff"; l.lineWidth = 1; l.beginPath(); l.ellipse(fx, fy, 3 + r * 15, 3 + r * 12, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1; }
            return;
          }
          double on = Min(1, (e.napD - e.napT) / 0.2);   // the cap drops onto its head
          spr("nightcap", (e.id % 3) * 2 + (breath > 0 ? 1 : 0), hx - dir, top - 1 - (1 - on) * (1 - on) * 14, e.napF == (e.id % 2 == 0));
          double br = 1.2 + 1.8 * (0.5 + 0.5 * breath), bx = Round(fx + dir * (2 * k + br)), by = fy + 1;   // the bubble
          pxEllipse(l, bx, by, br + 1, br + 1, "#3a5a9a"); pxEllipse(l, bx, by, br, br, "#c8ecff"); l.fillStyle = "#ffffff"; l.fillRect(bx - 1, by - 1, 1, 1);
          double z = (s.t * 0.55 + e.phase * 0.29 + e.id * 0.13) % 1; if (z < 0.75) { double u = z / 0.75, zx = Round(hx + dir * (6 + u * 7) + Sin(u * 7) * 2), zy = Round(top - 5 - u * 13); l.globalAlpha = Min(Min(1, u * 5), (1 - u) * 3); zee(zx + 1, zy + 1, "#1a1a4a"); zee(zx, zy, "#e0ecff"); l.globalAlpha = 1; }
        }
        static void dreamHerb(Game s, double sx, double sy) {
          double dir = s.hero.facing < 0 ? -1 : 1; bool ready = !(s.yawnT > 0), near = !ready && s.yawnT < 1; double x = sx - dir * 11, y = sy - 4 + (near ? Round(Sin(s.t * 40)) * 0.5 : 0);
          spr("dreamherb", ready ? 1 + Floor(s.t * 2.4) % 2 : 0, x, y, dir < 0);
          if (ready) for (int i = 0; i < 3; i++) { double q = (s.t * 0.7 + i / 3.0) % 1; l.globalAlpha = Min(Min(1, q * 4), (1 - q) * 2); l.fillStyle = i % 2 != 0 ? "#ffd65a" : "#d8b4ff"; l.fillRect(Round(x + Sin(i * 9 + s.t * 1.7) * 6), Round(y - 4 - q * 11), 1, 1); }
          l.globalAlpha = 1;
        }
        static void dreamCloud(Game s, double sx, double sy) {   // a prophetic dream hangs over his head, an eye in it
          double u = Min(1, (s.t - s.dreamAt) / 0.35), z = u < 1 ? u * (2.2 - 1.2 * u) : 1, dir = s.hero.facing < 0 ? -1 : 1, x = Round(sx + dir * 13), y = Round(sy - 17 + Sin(s.t * 2.2));
          for (int o = 1; o >= 0; o--) { string c = o == 1 ? "#4a3a8a" : "#e8dcff"; foreach (var R in DREAMC) pxEllipse(l, x + Round(R[0] * z), y + Round(R[1] * z), R[2] * z + o, R[3] * z + o, c); pxEllipse(l, x - dir * 7, y + 7, 1 + o, 1 + o, c); }
          if (u < 1) return;
          bool shut = s.t % 2.6 > 2.45; l.fillStyle = "#4a3a8a"; l.fillRect(x - 3, y, 7, 1);
          if (!shut) { l.fillRect(x - 2, y - 1, 5, 3); l.fillStyle = "#ffffff"; l.fillRect(x - 2, y, 5, 1); l.fillStyle = "#7a3ae0"; l.fillRect(x - 1 + Round(Sin(s.t * 1.3)), y - 1, 2, 3); }
        }
        static readonly double[][] DREAMC = { new double[] { -4, 1, 4, 3 }, new double[] { 4, 1, 4, 3 }, new double[] { 0, -1, 5, 4 } };
        static readonly string[] POLLEN = { "#ffd65a", "#d8b4ff", "#a06ae0", "#fff2a0" };
        static void yawnFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double x = X(f.x), y = Y(f.y), q = f.t / f.life;
          if (f.type == "yawnpuff") {   // the pollen drifts over in an arc
            double tx = f.ux * PPU, ty = f.uy * PPU;
            for (int i = 0; i < 30; i++) {
              double u = Min(1, Max(0, q * 1.5 - (i % 10) * 0.05)); if (u <= 0 || u >= 1) continue;
              double a = i * 2.4, r = 3 + 7 * Sin(u * PI) * hash(i, 3); l.globalAlpha = Min(Min(1, (1 - u) * 3), u * 6); l.fillStyle = POLLEN[i % 4];
              l.fillRect(Round(x + tx * u + Cos(a) * r), Round(y - 5 + (ty + 5) * u - Sin(u * PI) * 12 + Sin(a) * r), i % 3 != 0 ? 1 : 2, i % 3 != 0 ? 1 : 2);
            }
            l.globalAlpha = 1 - q; l.strokeStyle = "#d8b4ff"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y + 4, 6 + q * 20, 3 + q * 10, 0, 0, PI * 2); l.stroke();
          } else if (f.type == "napwake") {   // struck: the cap flies off, the bubble bursts, an exclamation mark
            double dir = f.flip ? -1 : 1, cx = Round(x - dir * q * 16), cy = Round(y - f.r * PPU - 6 - Sin(q * PI * 0.9) * 16 + q * 12);
            l.globalAlpha = q < 0.7 ? 1 : (1 - q) / 0.3; l.save(); l.translate(cx, cy); l.rotate(Round(-dir * q * 14) * PI / 8); var c = SP["nightcap"][f.k * 2]; l.drawImage(f.flip ? c.f : c.n, -7, -5); l.restore();
            if (q < 0.35) { double r = 2 + q * 14; l.fillStyle = "#c8ecff"; for (int i = 0; i < 6; i++) l.fillRect(Round(x + dir * f.r * 1.3 + Cos(i * 1.05) * r), Round(y - 3 + Sin(i * 1.05) * r), 1, 1); }
            if (q < 0.6) { double u = Round(x + dir * 5), v = Round(y - f.r * PPU - 12 - Min(1, q * 8) * 3); l.fillStyle = "#1c0814"; l.fillRect(u - 1, v - 1, 4, 9); l.fillStyle = "#ffe066"; l.fillRect(u, v, 2, 4); l.fillRect(u, v + 5, 2, 2); }
          } else if (f.type == "dreamed") {   // the blow was a dream: the hero who took it ripples away, rings and stars about him
            var sp = SP[heroSprite(s)][4]; var img = icy(f.flip ? sp.f : sp.n); double x0 = Round(x - sp.w / 2.0), y0 = Round(y - sp.h / 2.0 - q * 9);
            l.globalAlpha = (1 - q) * 0.75; for (int r = 0; r < sp.h; r++) l.drawImage(img, 0, r, sp.w, 1, x0 + Round(Sin(r * 0.55 + f.t * 16) * q * 9), y0 + r, sp.w, 1);
            l.lineWidth = 1; for (int i = 0; i < 2; i++) { double u = q * 1.3 - i * 0.22; if (u <= 0 || u >= 1) continue; l.globalAlpha = 1 - u; l.strokeStyle = i != 0 ? "#fff2a0" : "#d8b4ff"; l.beginPath(); l.ellipse(x, y, 8 + u * 26, 6 + u * 20, 0, 0, PI * 2); l.stroke(); }
            for (int i = 0; i < 8; i++) { double a = i * PI / 4 + q * 1.4, r = 9 + (1 - (1 - q) * (1 - q)) * 22, u = Round(x + Cos(a) * r), v = Round(y + Sin(a) * r * 0.8); l.globalAlpha = 1 - q * q; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#ffe066"; l.fillRect(u - 1, v, 3, 1); l.fillRect(u, v - 1, 1, 3); }
          } else if (f.type == "napoff") {   // slept its fill: the cap melts away
            l.globalAlpha = 1 - q; spr("nightcap", f.k * 2, x, y - f.r * PPU - 6 - q * 9, false, null, 1 - q);
          }
          l.globalAlpha = 1;
        }
    }
}
