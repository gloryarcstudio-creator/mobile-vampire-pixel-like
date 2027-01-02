// render.js: Печь-погорелица (C334): stoveFrame, stoveMouth, stoveGround, stoveOver, stoveAirDraw, stoveGulpFx, stoveBurstFx, stoveCinderFx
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
        const double STOVE_Y = 51;   // sprites.js STOVE.y: her feet in the picture
        // Печь-погорелица (ENEMIES.stove.stove). Which picture: the way her door looks, then what she is about
        static double stoveFrame(Game s, Foe a, bool ice, double fr)
        {
          double view = ((Round((a.face - PI / 4) / (PI / 8)) % 16) + 16) % 16; var st = a.state;
          return view * 6 + (st == "stovefull" ? 5 : st == "stovetell" ? 2 : st == "stovepull" || st == "stovegive" || st == "stovecoal" ? 3 + (ice ? 0 : Floor(s.t * 9) % 2) : st == "stovebake" ? (ice ? 0 : Floor(s.t * 10) % 2) : fr % 2);
        }
        static (double, double) stoveMouth(Foe a) => (Cos(a.face) * 14, 4 + Sin(a.face) * 8);   // pixels from her middle to the arch of her mouth
        // on the ash: the way the draught will run, then the draught itself (streaks of ash on their way into the fire); choking, the ring she
        // will blow to
        static void stoveGround(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          var K = ENEMIES[e.type].stove; double x = X(e.x), y = Y(e.y) + 9, L = K.len * PPU;
          if (x < -L || y < -L || x > W + L || y > H + L) return;
          if (e.state == "stovefull") {
            double R = K.boomR * PPU, k0 = 1 - e.stateT / K.choke, b = 0.5 + 0.5 * Sin(s.t * (14 + 26 * k0));
            l.fillStyle = $"rgba(255,90,30,{(0.1 + 0.14 * k0).toFixed(3)})"; l.beginPath(); l.arc(x, y, R, 0, PI * 2); l.fill();
            l.fillStyle = $"rgba(255,190,80,{(0.12 + 0.16 * k0).toFixed(3)})"; l.beginPath(); l.arc(x, y, R * k0, 0, PI * 2); l.fill();
            l.strokeStyle = "rgba(40,10,6,0.6)"; l.lineWidth = 3; l.beginPath(); l.arc(x, y, R, 0, PI * 2); l.stroke();
            l.strokeStyle = $"rgba(255,{JsNum.ToString(Round(150 + 80 * b))},90,0.95)"; l.lineWidth = 1; l.setLineDash(new double[] { 5, 3 }); l.lineDashOffset = -s.t * 20; l.beginPath(); l.arc(x, y, R, 0, PI * 2); l.stroke(); l.setLineDash(new double[] { });
            return;
          }
          bool tell = e.state == "stovetell"; if (!tell && e.state != "stovepull") return;
          double k = tell ? 1 - e.stateT / K.tell : 1, w = tell ? 0 : Max(0, Min((K.draw - e.stateT) / K.ramp, Min(1, e.stateT / 0.25))), a0 = e.face - K.half, a1 = e.face + K.half, r0 = K.mouth * PPU;
          void wedge(double r, string col) { l.fillStyle = col; l.beginPath(); l.arc(x, y, r, a0, a1); l.arc(x, y, r0, a1, a0, true); l.closePath(); l.fill(); }
          wedge(L, $"rgba(255,140,50,{(0.05 + 0.07 * k).toFixed(3)})"); wedge(r0 + (L - r0) * (tell ? k : 0.62), tell ? "rgba(255,150,60,0.08)" : "rgba(255,150,60,0.07)"); if (!tell) wedge(r0 + (L - r0) * 0.3, "rgba(255,200,100,0.12)");
          l.lineWidth = 3; l.strokeStyle = "rgba(40,16,10,0.45)";
          for (int p = 0; p < 2; p++) {
            if (p == 1) { l.lineWidth = 1; l.strokeStyle = $"rgba(255,190,110,{(0.5 + 0.35 * k).toFixed(3)})"; l.setLineDash(new double[] { 4, 4 }); l.lineDashOffset = s.t * 30; }
            l.beginPath(); l.moveTo(x + Cos(a0) * r0, y + Sin(a0) * r0); l.lineTo(x + Cos(a0) * L, y + Sin(a0) * L); l.arc(x, y, L, a0, a1); l.lineTo(x + Cos(a1) * r0, y + Sin(a1) * r0); l.stroke();
          }
          l.setLineDash(new double[] { });
          if (!(w > 0)) return;
          for (int i = 0; i < 34; i++) {   // the nearer the fire, the faster and the longer
            double p = s.t * 1.15 + hash(i, 7) * 9, n = Floor(p), q = p - n, z = 1 - q * q, a = e.face + (hash(i, n) - 0.5) * 2 * K.half * (0.3 + 0.7 * z), r = r0 + (L - r0) * z, len = 3 + 9 * q, ca = Cos(a), sa = Sin(a);
            l.globalAlpha = w * Min(1, q * 5) * (0.35 + 0.5 * q); l.fillStyle = q > 0.75 ? "#ffd27a" : i % 3 != 0 ? "#e8d8cc" : "#b8a49c";
            for (int j = 0; j < len; j++) l.fillRect(Round(x + ca * (r + j)), Round(y + sa * (r + j)) - Round(6 * q), 1, 1);
          }
          l.globalAlpha = 1;
        }
        // over her picture: how full she is (the brick aglow from the feet up), her eyes and mouth, the smoke of her chimney
        static void stoveOver(Game s, Foe a, double sx, double py, bool ice, double k)
        {
          var K = ENEMIES[a.type].stove; double fr0 = stoveFrame(s, a, true, 0); var im = SP["stove"][(int)(fr0 - fr0 % 6 + 5)]; var st = a.state;
          double full = st == "stovefull" ? 1 : Min(1, a.fed / K.need), w = im.w * k, hh = im.h * k, x0 = Round(sx - w / 2), y0 = Round(py - hh / 2); var (mx, my) = stoveMouth(a);
          if (full > 0 && full < 1) { double top = Round(STOVE_Y + 4 - full * 30), m = Min(im.h, STOVE_Y + 12) - top; l.globalAlpha = 0.72 + 0.2 * Sin(s.t * 6 + a.phase); l.drawImage(im.n, 0, top, im.w, m, x0, y0 + Round(top * k), Round(w), Round(m * k)); l.globalAlpha = 1; }
          if (ice) return;
          bool open = st == "stovepull" || st == "stovegive" || st == "stovecoal" || st == "stovefull"; double hot = open ? 1 : st == "stovetell" ? 0.6 : 0.2;
          l.globalCompositeOperation = "lighter";
          if (Sin(a.face) > -0.35) glow(sx + mx * k, py + my * k, (open ? 20 : 11) * k, "rgba(255,150,50,A)", hot * (0.42 + 0.1 * Sin(s.t * 17 + a.phase)));
          if (full > 0) glow(sx, py + 6 * k, 26 * k, "rgba(255,90,30,A)", 0.3 * full * (0.8 + 0.2 * Sin(s.t * (6 + 14 * full))));
          l.globalCompositeOperation = "source-over";
          double cx = sx + (-Sin(a.face) * 3.5 + Cos(a.face) * -5.7) * 1.27 * k, cy = py + (17 + (Cos(a.face) * 3.5 + Sin(a.face) * -5.7) * 0.69 - 39 * 1.065) * k; bool bake = st == "stovebake"; int n = bake ? 9 : open ? 7 : 4;   // the chimney's top
          for (int i = 0; i < n; i++) {
            double q = (s.t * (bake ? 1.1 : 0.6) + i / (double)n + a.phase) % 1, z = (1.4 + q * (bake ? 4.5 : 3.2)) * k;
            l.globalAlpha = (bake ? 0.75 : 0.5) * (1 - q) * Min(1, q * 6); pxEllipse(l, Round(cx + Sin(q * 5 + i * 2 + a.phase) * 3 * q + q * 6), Round(cy - q * (bake ? 30 : 20)), Round(z), Round(z * 0.9), st == "stovefull" ? (i % 2 != 0 ? "#ffb04a" : "#5a3030") : bake ? (i % 2 != 0 ? "#5c525c" : "#3e3642") : i % 2 != 0 ? "#b0a4a8" : "#8a7e86");
          }
          l.globalAlpha = 1;
          if (st == "stovefull") for (int i = 0; i < 10; i++) { double q = (s.t * 2.2 + i / 10.0) % 1, an = i * 2.4 + a.phase; l.fillStyle = q < 0.4 ? "#fff2a8" : "#ff8a1e"; l.fillRect(Round(sx + Cos(an) * (8 + q * 18) * k), Round(py + (2 + Sin(an) * 9 - q * 16) * k), 2, 2); }
        }
        static void stoveAirDraw(Game s, Func<double, double> X, Func<double, double> Y, bool low)   // what she has tossed out: under everything the marks where the coals will land, over it the loaves and the coals themselves
        {
          var C = ENEMIES["stove"].stove.coal;
          for (int i = 0; i < s.stoveAir.Count; i++) {
            var p = s.stoveAir[i]; double q = Min(1, p.t / p.life); bool coal = p.k == "coal";
            if (low) {
              if (!coal) continue; double gx = X(p.x), gy = Y(p.y) + 8, R = C.r * PPU;
              l.fillStyle = $"rgba(255,90,30,{(0.12 + 0.2 * q).toFixed(3)})"; l.beginPath(); l.ellipse(gx, gy, R, R * 0.7, 0, 0, PI * 2); l.fill();
              l.fillStyle = "rgba(60,14,6,0.4)"; l.beginPath(); l.ellipse(gx, gy, R * q, R * 0.7 * q, 0, 0, PI * 2); l.fill();
              l.strokeStyle = $"rgba(255,170,90,{(0.55 + 0.4 * q).toFixed(3)})"; l.lineWidth = 1; l.beginPath(); l.ellipse(gx, gy, R, R * 0.7, 0, 0, PI * 2); l.stroke();
              continue;
            }
            (double, double) at(double u) => (X(p.x0 + (p.x - p.x0) * u), Y(p.y0 + (p.y - p.y0) * u) + 6 * u - Sin(u * PI) * (coal ? 58 : 30));
            var (x, y) = at(q);
            shadow(x, Y(p.y0 + (p.y - p.y0) * q) + 9, coal ? 5 : 8);
            for (int j = 4; j > 0; j--) { var (tx, ty) = at(Max(0, q - j * 0.045)); l.globalAlpha = 0.6 - j * 0.12; pxEllipse(l, Round(tx), Round(ty), Max(1, 4 - j), Max(1, 3 - j * 0.6), coal ? (j < 3 ? "#ff9a2a" : "#8a2a10") : "#fff0d0"); }
            l.globalAlpha = 1; if (coal) { l.globalCompositeOperation = "lighter"; glow(x, y, 13, "rgba(255,130,40,A)", 0.55); l.globalCompositeOperation = "source-over"; }
            spr(coal ? "stovecoal" : "loaf", coal ? Floor(p.t * 12) + i : 0, x, y, !coal && i % 2 == 0);
          }
        }
        static void drawLoaf(Game s, Pickup p, double px, double py)   // a round loaf on the ash, still steaming
        {
          glow(px, py, 14, "rgba(255,190,90,A)", 0.38 + Sin(s.t * 5 + p.x) * 0.12);
          l.fillStyle = "#ffffff"; for (int i = 0; i < 3; i++) { double q = (s.t * 0.8 + i / 3.0 + p.y * 0.1) % 1; l.globalAlpha = 0.7 * (1 - q); l.fillRect(Round(px - 3 + i * 3 + Sin(q * 6 + i) * 1.4), Round(py - 6 - q * 9), 1, 2); }
          l.globalAlpha = 1; shadow(px, py + 6, 9); spr("loaf", 0, px, py);
        }
        static void stoveLights(Foe e, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)   // her eyes and her mouth, and the way the draught runs
        {
          var K = ENEMIES[e.type].stove; light(X(e.x), Y(e.y) + 4, T(e.state) ? 38 : 22, T(e.state) ? 0.8 : 0.55);
          if (e.state == "stovefull") light(X(e.x), Y(e.y) + 9, K.boomR * PPU, 0.7);
          else if (e.state == "stovepull" || e.state == "stovetell") foreach (double q in new[] { 0.3, 0.55, 0.8 }) light(X(e.x + Cos(e.face) * K.len * q), Y(e.y + Sin(e.face) * K.len * q) + 9, K.len * PPU * Tan(K.half) * q + 8, 0.6);
        }
        static void stoveGulpFx(Fx f, Func<double, double> X, Func<double, double> Y)   // a foe on its way into the fire, smaller and smaller, and the flame that licks out after it
        {
          double k = f.t / f.life, e2 = k * k, x1 = X(f.tx), y1 = Y(f.ty);
          var im = SP[f.sprite][0];
          double x = X(f.x) + (x1 - X(f.x)) * e2, y = Y(f.y) + (y1 - Y(f.y)) * e2, q = 1 - 0.78 * e2, w = Max(1, Round(im.w * q)), hh = Max(1, Round(im.h * q));
          l.drawImage(f.flip ? im.f : im.n, Round(x - w / 2), Round(y - hh / 2), w, hh); l.globalAlpha = 0.6 * k; l.drawImage(f.flip ? im.wf : im.wn, Round(x - w / 2), Round(y - hh / 2), w, hh); l.globalAlpha = 1;
          l.globalCompositeOperation = "lighter"; glow(x1, y1, 10 + 12 * k, "rgba(255,170,60,A)", 0.6 * k); l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 5; i++) { double an = hash(i, Floor(f.x)) * 6.28, r = 3 + 9 * k; l.fillStyle = i % 2 != 0 ? "#ffc84a" : "#ff8a1e"; l.fillRect(Round(x1 + Cos(an) * r), Round(y1 + Sin(an) * r * 0.7), 1, 1); }
        }
        static void stoveBurstFx(Fx f, Func<double, double> X, Func<double, double> Y)   // she goes up: a wave of heat, bricks and whitewash tumbling out, soot settling
        {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y) + 9, R = f.r * PPU, e = 1 - (1 - k) * (1 - k);
          if (k < 0.7) {
            double q = k / 0.7, o = 1 - (1 - q) * (1 - q);
            l.globalAlpha = 0.34 * (1 - q); l.fillStyle = "#ffb04a"; l.beginPath(); l.arc(x, y, R * o, 0, PI * 2); l.fill();
            l.globalAlpha = 1 - q; l.strokeStyle = "#4a140a"; l.lineWidth = 5; l.beginPath(); l.arc(x, y, R * o, 0, PI * 2); l.stroke(); l.strokeStyle = "#ffd27a"; l.lineWidth = 2; l.beginPath(); l.arc(x, y, R * o, 0, PI * 2); l.stroke();
          }
          l.globalCompositeOperation = "lighter"; glow(x, y - 12, 54 * (1 - k) + 8, "rgba(255,170,70,A)", 0.8 * (1 - k)); l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 9; i++) { double an = i * 0.7 + 0.3, q = Min(1, k * 1.3), z = 4 + 9 * q; l.globalAlpha = 0.6 * (1 - k); pxEllipse(l, Round(x + Cos(an) * 26 * e), Round(y - 12 + Sin(an) * 14 * e - 16 * k), Round(z), Round(z * 0.85), i % 2 != 0 ? "#4a3e44" : "#6c5c60"); }
          l.globalAlpha = Min(1, (1 - k) * 3);
          for (int i = 0; i < 30; i++) {
            double an = hash(i, 3) * PI * 2, d = (0.25 + 0.75 * hash(i, 5)) * R * 0.95 * e, up = Sin(Min(1, k * (1.2 + hash(i, 8))) * PI) * (16 + 22 * hash(i, 9)), bx = Round(x + Cos(an) * d), by = Round(y + Sin(an) * d * 0.75 - up); bool lime = i % 3 == 0, turn = Floor(k * 14 + i) % 2 != 0;
            l.fillStyle = "#2a1014"; l.fillRect(bx - 1, by - 1, (turn ? 6 : 5) + 1, (turn ? 4 : 5) + 1); l.fillStyle = lime ? "#cfc3b2" : "#96483a"; l.fillRect(bx, by, turn ? 5 : 4, turn ? 3 : 4); l.fillStyle = lime ? "#fff8e6" : "#dc9068"; l.fillRect(bx, by, turn ? 5 : 4, 1);
          }
          l.globalAlpha = 1;
        }
        static void stoveCinderFx(Fx f, Func<double, double> X, Func<double, double> Y)   // a coal comes down
        {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y) + 8, R = f.r * PPU * (0.5 + 0.5 * Min(1, k * 3));
          l.globalAlpha = 1 - k; l.strokeStyle = "#ffb04a"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, R, R * 0.7, 0, 0, PI * 2); l.stroke();
          l.globalCompositeOperation = "lighter"; glow(x, y, 20 * (1 - k) + 3, "rgba(255,130,40,A)", 0.8 * (1 - k)); l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 9; i++) { double an = i * 0.7 + f.x, d = R * (0.3 + 0.9 * k), up = Sin(k * PI) * (6 + i % 4 * 4); l.fillStyle = i % 3 != 0 ? "#ff8a1e" : "#fff2a8"; l.fillRect(Round(x + Cos(an) * d), Round(y + Sin(an) * d * 0.7 - up), 2, 2); }
          l.globalAlpha = 1;
        }
    }
}
