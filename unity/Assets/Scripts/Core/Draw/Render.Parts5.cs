// render.js lines 2175–2521: the chalk veil, trappers' ropes, beaver dams, the sail, thick ground, the millstone, the boat, the watch fire, the captive, the hero's shade, the avalanche, shade elites, snowballs, lures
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
        static void chalkVeil(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.props.chalk; var c = s.chalk; var R = C.r * PPU; var ry = R * C.squash; var cx = X(c.x); var cy = Y(c.y);
          if (cx < -R - 8 || cy < -ry - 30 || cx > W + R + 8 || cy > H + ry + 8) return;
          var late = c.t < C.warn ? 1 - c.t / C.warn : 0; var blink = T(late) ? 0.6 + 0.4 * Cos(c.t * (8 + late * 16)) : 1;
          var k = blink * Min(1, c.t / 0.3) * Min(1, c.age / 0.35);
          l.globalCompositeOperation = "lighter";
          l.globalAlpha = 0.2 * k; l.strokeStyle = "#fff2c8"; l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.stroke();
          l.fillStyle = "#fff6d8";
          for (int i = 0; i < 16; i++) {   // motes rising off the line
            var q = (s.t * 0.6 + hash(i, c.n + 5)) % 1; var a = (double)i / 16 * PI * 2 + c.n;
            l.globalAlpha = k * 0.75 * Sin(PI * q);
            l.fillRect(Round(cx + Cos(a) * R), Round(cy + Sin(a) * ry - q * 16), 1, q < 0.5 ? 2 : 1);
          }
          l.globalCompositeOperation = "source-over"; l.globalAlpha = 1;
        }
        // Снежные ловчие: the rope hangs between the pair's hands, sagging the more the closer they are; taut it glints, a glint
        // running along it; past the most it holds it hangs slack and dim (it catches no one); the moment it catches, it flashes
        static void trapperRopes(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var K = ENEMIES["trapper"].rope;
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.side != 1 || double.IsNaN(e.mate) || !T(ENEMIES[e.type].rope)) continue;
            var m = trapperMate(s, e);
            if (!T(m)) continue;
            double md = Hypot(m.x - e.x, m.y - e.y); var slack = md > K.max;
            var ax = X(e.x) + (m.x > e.x ? 5 : -5); var ay = Y(e.y) + 1; var bx = X(m.x) + (e.x > m.x ? 5 : -5); var by = Y(m.y) + 1;
            if (Max(ax, bx) < -10 || Min(ax, bx) > W + 10 || Max(ay, by) < -10 || Min(ay, by) > H + 30) continue;
            var sag = slack ? 10 : 2 + Max(0, K.span - md) * PPU * 0.18; var cx = (ax + bx) / 2; var cy = (ay + by) / 2 + sag * 2;
            var hit = s.t - (Nz(e.ropeAt, -1e9)) < 0.25;
            l.globalAlpha = slack ? 0.45 : 1;
            l.strokeStyle = "rgba(16,30,52,0.75)"; l.lineWidth = hit ? 4 : 3;
            l.beginPath(); l.moveTo(ax, ay + 1); l.quadraticCurveTo(cx, cy + 1, bx, by + 1); l.stroke();
            l.strokeStyle = hit ? "#ffffff" : "#bfe6ff"; l.lineWidth = hit ? 2 : 1;
            l.beginPath(); l.moveTo(ax, ay); l.quadraticCurveTo(cx, cy, bx, by); l.stroke();
            if (!slack) {   // frost glints running along it
              l.fillStyle = "#ffffff";
              for (int i = 0; i < 2; i++) {
                var q = (s.t * 0.7 + i * 0.5 + e.phase) % 1; var x = (1 - q) * (1 - q) * ax + 2 * q * (1 - q) * cx + q * q * bx; var y = (1 - q) * (1 - q) * ay + 2 * q * (1 - q) * cy + q * q * by;
                l.fillRect(Round(x), Round(y) - 1, 1, 1); l.fillRect(Round(x) - 1, Round(y), 3, 1);
              }
            }
            l.globalAlpha = 1;
          }
        }
        static void damGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var by = new SortedDictionary<double, List<Mound>>();   // a JS object keyed by dam id: walked in rising order
          for (var (l_m, i_m) = (s.mounds, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m]; if (T(m.dam)) { if (!by.TryGetValue(m.dam, out var ml)) by[m.dam] = ml = new List<Mound>(); ml.Add(m); } }
          foreach (var id in by.Keys) {
            var L = by[id]; StableSort(L, (a, b) => Cmp(a.i - b.i)); var m0 = L[0]; double up = Min(1, m0.t / 0.2);
            double sink = Max(0, Min(1, (m0.life - m0.t) / ENEMIES["beaver"].dam.sink));
            l.globalAlpha = up * sink;
            for (int i = 1; i < L.Count; i++) {
              var a = L[i - 1]; var b = L[i]; var ax = X(a.x); var ay = Y(a.y); var bx = X(b.x); var bly = Y(b.y);
              if (Max(ax, bx) < -20 || Min(ax, bx) > W + 20 || Max(ay, bly) < -20 || Min(ay, bly) > H + 20) continue;
              l.strokeStyle = "#2a1c10"; l.lineWidth = 9; l.lineCap = "round"; l.beginPath(); l.moveTo(ax, ay); l.lineTo(bx, bly); l.stroke();
              l.strokeStyle = "#4a3420"; l.lineWidth = 5; l.beginPath(); l.moveTo(ax, ay - 1); l.lineTo(bx, bly - 1); l.stroke(); l.lineCap = "butt";
              var mx = (ax + bx) / 2; var my = (ay + bly) / 2; var nx = (bly - ay); var ny = -(bx - ax); var nl = Or(Hypot(nx, ny), 1);
              l.strokeStyle = "#7a5a34"; l.lineWidth = 1;   // a stick laid across the gap
              l.beginPath(); l.moveTo(mx - (bx - ax) * 0.35 + nx / nl * 2, my - (bly - ay) * 0.35 + ny / nl * 2); l.lineTo(mx + (bx - ax) * 0.3 - nx / nl, my + (bly - ay) * 0.3 - ny / nl); l.stroke();
            }
            l.globalAlpha = 1;
          }
        }
        static void damShadow(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          var D = e.dam; var K = ENEMIES[e.type].dam; var k = 1 - Max(0, e.stateT) / K.windup; var R = K.log * PPU;
          var blink = k > 0.7 ? (T(Floor(s.t * 14) % 2) ? 1 : 0.6) : 1; var a = (0.55 + 0.45 * k) * blink;
          var p0 = D.logs[0]; var p1 = D.logs[D.logs.Count - 1];
          l.strokeStyle = ("rgba(20,12,6," + ((a * 0.8).toFixed(3)) + ")"); l.lineWidth = 4;   // a dark under-stroke, or it is lost on the green mire
          l.beginPath(); l.moveTo(X(p0.x), Y(p0.y)); l.lineTo(X(p1.x), Y(p1.y)); l.stroke();
          l.strokeStyle = ("rgba(240,214,160," + (a.toFixed(3)) + ")"); l.lineWidth = 1; l.setLineDash(new double[] { 3, 3 }); l.lineDashOffset = -s.t * 20;
          l.beginPath(); l.moveTo(X(p0.x), Y(p0.y)); l.lineTo(X(p1.x), Y(p1.y)); l.stroke(); l.setLineDash(new double[] {  });
          for (var (l_g, i_g) = (D.logs, 0); i_g < l_g.Count; i_g++) { var g = l_g[i_g];
            var cx = X(g.x); var cy = Y(g.y); var r = R * (0.55 + 0.45 * k);
            pxEllipse(l, cx, cy, r, r * CONFIG.cavein.squash, ("rgba(30,20,10," + ((0.35 + 0.3 * k).toFixed(3)) + ")"));
            l.strokeStyle = ("rgba(20,12,6," + ((a * 0.7).toFixed(3)) + ")"); l.lineWidth = 3;
            l.beginPath(); l.ellipse(cx, cy, r, r * CONFIG.cavein.squash, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = ("rgba(250,224,168," + (a.toFixed(3)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, r, r * CONFIG.cavein.squash, 0, 0, PI * 2); l.stroke();
            double sh = Round(3 + 9 * k);   // the stake's ghost growing up out of its ring
            l.fillStyle = ("rgba(250,224,168," + ((a * 0.45).toFixed(3)) + ")"); l.fillRect(Round(cx) - 1, Round(cy) - sh, 3, sh);
            var q = (s.t * 1.6 + g.x * 0.01) % 1;   // a ripple going out from each spot
            l.strokeStyle = ("rgba(200,220,200," + ((0.35 * (1 - q) * k).toFixed(3)) + ")");
            l.beginPath(); l.ellipse(cx, cy, r + q * 8, (r + q * 8) * CONFIG.cavein.squash, 0, 0, PI * 2); l.stroke();
          }
        }
        static void sailGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var b = s.sail; var C = CONFIG.sail;
          if (b.ride || T(b.end)) return;
          var cx = X(b.x); var cy = Y(b.y); var R = (C.board + 3) * PPU * (1 + 0.06 * Sin(s.t * 5)); var ry = R * 0.8;
          if (cx < -80 || cy < -60 || cx > W + 80 || cy > H + 60) return;
          double fade = Min(1, b.t / 0.4);
          for (int i = 0; i < 28; i++) {
            var a = (double)i / 28 * PI * 2 - s.t * 0.6;
            l.fillStyle = ("rgba(255,226,140," + ((0.85 * fade).toFixed(2)) + ")");
            l.fillRect(Round(cx + Cos(a) * R) - 1, Round(cy + Sin(a) * ry), 2, 1);
          }
          double q = Max(0, 1 - b.t / C.wait);
          l.strokeStyle = "rgba(40,24,10,0.55)"; l.lineWidth = 3; l.beginPath(); l.ellipse(cx, cy + 2, R + 4, ry + 3, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = q < 0.25 ? "#ff9a5a" : "#ffd36a"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy + 2, R + 4, ry + 3, 0, -PI / 2, -PI / 2 + q * PI * 2); l.stroke();
          l.lineWidth = 1;
        }
        // Обережная борозда: the furrow the plough has cut, dark turned earth with a gold glow breathing down it (it fades once
        // the plough falls to dust); while the plough waits, a ring of pale dots round it and the time it has left
        static void ploughGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var p = s.plough; var C = CONFIG.plough;
          if (p.pts.Count > 0) {
            double a = p.end != null ? Max(0, 1 - p.endT / C.fade) : 1;
            if (a > 0) {
              l.lineCap = "round"; l.lineJoin = "round";
              l.beginPath(); l.moveTo(X(p.pts[0].x), Y(p.pts[0].y));
              for (int i = 1; i < p.pts.Count; i++) l.lineTo(X(p.pts[i].x), Y(p.pts[i].y));
              if (p.end == null) l.lineTo(X(p.x), Y(p.y));
              l.strokeStyle = "rgba(24,14,6," + (0.8 * a).toFixed(3) + ")"; l.lineWidth = 7; l.stroke();
              l.strokeStyle = "rgba(96,60,28," + (0.95 * a).toFixed(3) + ")"; l.lineWidth = 4; l.stroke();
              l.globalCompositeOperation = "lighter";   // the charm in it: a gold glow breathing down the furrow
              l.strokeStyle = "rgba(255,196,90," + ((0.6 + 0.25 * Sin(s.t * 6)) * a).toFixed(3) + ")"; l.lineWidth = 2; l.stroke();
              l.globalCompositeOperation = "source-over";
              l.lineCap = "butt"; l.lineJoin = "miter"; l.lineWidth = 1;
            }
          }
          if (p.held || p.end != null) return;
          var cx = X(p.x); var cy = Y(p.y); var R = (C.take + 3) * PPU * (1 + 0.06 * Sin(s.t * 5)); var ry = R * 0.8;
          if (cx < -80 || cy < -60 || cx > W + 80 || cy > H + 60) return;
          double fade = Min(1, p.t / 0.4);
          for (int i = 0; i < 24; i++) {
            var an = (double)i / 24 * PI * 2 + s.t * 0.6;
            l.fillStyle = "rgba(206,222,255," + (0.8 * fade).toFixed(2) + ")";
            l.fillRect(Round(cx + Cos(an) * R) - 1, Round(cy + Sin(an) * ry), 2, 1);
          }
          double q = Max(0, 1 - p.t / C.wait);
          l.strokeStyle = "rgba(20,14,30,0.55)"; l.lineWidth = 3; l.beginPath(); l.ellipse(cx, cy + 2, R + 4, ry + 3, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = q < 0.25 ? "#ff9a5a" : "#ffd36a"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy + 2, R + 4, ry + 3, 0, -PI / 2, -PI / 2 + q * PI * 2); l.stroke();
          l.lineWidth = 1;
        }
        // the ghost plough among the actors: waiting, it stands in a pale glow with a gold chevron bobbing over it; dragged, it
        // leans after the hero with a clod curling off its shares; left alone, it fades into the rye
        static void drawPlough(Game s, Plough p, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.plough; var cx = X(p.x); var cy = Y(p.y); var flip = Cos(p.a) < 0;
          if (p.end == "gone") { spr("plough", 0, cx, cy - 10, flip, false, 0.85 * (1 - Min(1, p.endT / C.fade))); return; }
          if (p.end != null) return;
          shadow(cx, cy + 1, 22);
          l.globalCompositeOperation = "lighter";
          glow(cx, cy - 10, 18, "rgba(150,180,255,A)", 0.16 + 0.06 * Sin(s.t * 4));
          l.globalCompositeOperation = "source-over";
          spr("plough", p.held ? 1 : 0, cx, cy - 10, flip, false, 0.88);
          if (p.held) return;
          double bob = Round(Sin(s.t * 6) * 2); var ay = cy - 34 + bob;   // take its handles here
          l.fillStyle = "#2a1608"; for (int i = 0; i < 4; i++) l.fillRect(cx - 4 + i, ay + i - 1, 9 - 2 * i, 3);
          l.fillStyle = "#ffd36a"; for (int i = 0; i < 4; i++) l.fillRect(cx - 3 + i, ay + i, 7 - 2 * i, 1);
        }
        // В гуще: the circle round the hero where foes count, as a gauge of `cap` arcs lit from the top clockwise, one for each foe
        // inside it now; all lit, the gauge turns gold and breathes, with a faint warm glow inside. Unlit arcs are only a dim trace
        static void thickGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var Tr = CONFIG.omen.thick; var h = s.hero; var cx = X(h.x); var cy = Y(h.y); var R = Tr.r * PPU; var n = Or(s.thick, 0); var full = n >= Tr.cap;
          var seg = PI * 2 / Tr.cap; var span = seg * 0.72; var b = 0.5 + 0.5 * Sin(s.t * 5);
          if (full) { l.globalCompositeOperation = "lighter"; glow(cx, cy, R * 0.95, "rgba(255,150,60,A)", 0.07 + 0.04 * b); l.globalCompositeOperation = "source-over"; }
          for (int i = 0; i < Tr.cap; i++) {
            var a0 = -PI / 2 + i * seg + (seg - span) / 2; var a1 = a0 + span; var lit = i < n;
            if (lit) {
              l.strokeStyle = "rgba(40,10,4,0.5)"; l.lineWidth = 4; l.beginPath(); l.arc(cx, cy, R, a0, a1); l.stroke();   // a dark bed, so it shows on snow and sand
              l.strokeStyle = full ? ("rgba(255," + JsNum.ToString((210 + Round(30 * b))) + ",110," + ((0.75 + 0.2 * b).toFixed(3)) + ")") : "rgba(255,128,56,0.8)"; l.lineWidth = 2;
            } else { l.strokeStyle = "rgba(255,170,120,0.22)"; l.lineWidth = 1; }
            l.beginPath(); l.arc(cx, cy, R, a0, a1); l.stroke();
          }
          l.lineWidth = 1;
        }
        // Маятник: where the blade is now on its swing (ground point), how high it hangs over the ground (px) and how fast it
        // goes (0–1, signed along the line). Coming down it hangs at the far end; rising away it keeps swinging as it goes up
        sealed class PendQ { internal double x, y, lift, v, down, up; }
        static PendQ pendPose(Game s, Pendulum p)
        {
          var C = CONFIG.pendulum; var sw = Max(0, p.t - C.warn); var th = 2 * PI * sw / C.period; var c = Cos(th);
          var down = p.t < C.warn ? 1 - p.t / C.warn : 0; var up = p.t > C.warn + C.life ? (p.t - C.warn - C.life) / C.rise : 0;
          return new PendQ { x = p.x + p.ux * C.amp * c, y = p.y + p.uy * C.amp * c, lift = 5 + 12 * c * c + 150 * (down * down + up * up), v = -Sin(th), down = down, up = up };
        }
        // the swing line: a dotted rust-red line from end to end, two notches at its ends; the blade's shadow on it, darker as it comes down
        static void pendGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.pendulum; var p = s.pend; var q = pendPose(s, p); var fade = Min(Min(1, p.t / 0.5), (C.warn + C.life + C.rise - p.t) / C.rise);
          var ax = X(p.x - p.ux * C.amp); var ay = Y(p.y - p.uy * C.amp); var bx = X(p.x + p.ux * C.amp); var by = Y(p.y + p.uy * C.amp); var n = Max(2, Round(Hypot(bx - ax, by - ay) / 5));
          var warm = p.t < C.warn ? 0.35 + 0.35 * Abs(Sin(p.t * 9)) : 0.35;
          for (int i = 0; i <= n; i++) {
            var k = i / n; var x = Round(ax + (bx - ax) * k); var y = Round(ay + (by - ay) * k);
            l.fillStyle = "rgba(30,12,10," + (0.4 * fade).toFixed(3) + ")"; l.fillRect(x - 1, y, 3, 2);
            l.fillStyle = "rgba(196,74,52," + (warm * fade).toFixed(3) + ")"; l.fillRect(x, y, 2, 1);
          }
          foreach (var (ex, ey) in new (double, double)[] { (ax, ay), (bx, by) }) {
            l.fillStyle = "rgba(196,74,52," + (0.6 * fade).toFixed(3) + ")";
            l.fillRect(Round(ex - p.uy * 4) - 1, Round(ey + p.ux * 4) - 1, 2, 2); l.fillRect(Round(ex + p.uy * 4) - 1, Round(ey - p.ux * 4) - 1, 2, 2);
          }
          var sh = Max(0, 1 - q.lift / 160);   // the blade's shadow under it
          l.fillStyle = "rgba(12,8,30," + (0.38 * sh * fade).toFixed(3) + ")";
          l.beginPath(); l.ellipse(X(q.x), Y(q.y), 14 - 6 * (1 - sh), 3, 0, 0, PI * 2); l.fill();
        }
        // the chain from high above the middle of the swing down to the blade, and the blade with a blur behind it while fast
        static void drawPend(Game s, Pendulum p, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.pendulum; var q = pendPose(s, p); var cx = X(q.x); var cy = Y(q.y) - q.lift; var px = X(p.x); var py = Y(p.y) - 230;
          var n = Max(4, Round(Hypot(cx - px, cy - 20 - py) / 4));
          for (int pass = 0; pass < 2; pass++) for (int i = 0; i < n; i++) {   // links, dark and lit in turn, over a dark outline
            var k = i / n; var x = Round(px + (cx - px) * k); var y = Round(py + (cy - 20 - py) * k);
            if (pass != 0) { l.fillStyle = i % 2 != 0 ? "#5a4c52" : "#a8989a"; l.fillRect(x - 1, y - 1, 2, 3); } else { l.fillStyle = "#1a1216"; l.fillRect(x - 2, y - 2, 4, 5); }
          }
          var fast = Abs(q.v) >= C.fast && q.down == 0 && q.up == 0;
          if (fast) for (int k = 3; k >= 1; k--) {   // a blur of the blade behind it
            var bx = X(q.x - p.ux * Sign(q.v) * k * 5); var by = Y(q.y - p.uy * Sign(q.v) * k * 5) - q.lift;
            spr("pendBlade", 0, bx, by - 9, false, false, 0.16 * (4 - k) * Abs(q.v));
          }
          spr("pendBlade", fast ? 1 : 0, cx, cy - 9);
        }
        // the yacht itself, beached among the actors: the sail up and flapping, a gold chevron bobbing over it; left to the wind,
        // it sinks into the sand, the sail furled; under the hero (drawn with him, see the hero) under full sail
        // Жернов: the stone on its edge, turning as it rolls; at rest with the hero near, pale chevrons on the ground show which
        // way a push sends it; cracks run over its face in its last seconds
        // Шлем латника: the plates of a felled knight in a heap, his helmet rolled aside with the ember in its slit. Twelve sparks
        // round the helmet light one by one: when the ring is full he stands. In the last second and a half the plates rattle and
        // creep to it
        static readonly double[][] PLATE_AT = { new double[] { -7, 0 }, new double[] { 5, 2 }, new double[] { -1, -3 }, new double[] { 10, -1 } }, PLATE_TO = { new double[] { -2, 1 }, new double[] { -7, 1 }, new double[] { 6, 2 }, new double[] { 8, -2 } };
        static void helmTurned(Helm m, double x, double y, bool dark, double a) {   // the helmet turned by its roll, in eighths; stopped, it lies on a side
          var sp = SP["helmet"][dark ? 1 : 0]; double st = m.vx != 0 || m.vy != 0 ? PI / 4 : PI / 2;
          l.globalAlpha = a; l.save(); l.translate(Round(x), Round(y)); l.rotate(Round(m.rot / st) * st); l.drawImage(sp.n, -Floor((double)sp.w / 2), -Floor((double)sp.h / 2)); l.restore(); l.globalAlpha = 1;
        }
        static void helmLie(Game s, Helm m, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.helm; double cx = Round(X(m.x)), cy = Round(Y(m.y)), ax = X(m.px), ay = Y(m.py);
          if (cx < -60 || cy < -60 || cx > W + 60 || cy > H + 60) return;
          double q = Max(0, m.t - C.gather + 1.5) / 1.5, g = q * q, drop = m.t < 0.22 ? (1 - m.t / 0.22) * 12 : 0;
          for (int i = 0; i < 4; i++) {
            double r = q > 0 ? Round(Sin(s.t * 46 + i * 2 + m.seed) * 0.8) : 0;
            double x = ax + PLATE_AT[i][0] + (cx + PLATE_TO[i][0] - ax - PLATE_AT[i][0]) * g + r, y = ay + PLATE_AT[i][1] + (cy + PLATE_TO[i][1] - ay - PLATE_AT[i][1]) * g - drop * (1 + i * 0.3);
            l.globalAlpha = 0.35; l.fillStyle = "#0c0808"; l.fillRect(Round(x) - 4, Round(y) + 3, 8, 2); l.globalAlpha = 1;
            spr("plates", i, x, y, i == 1);
          }
          double lit = m.t / C.gather * 12;
          for (int i = 0; i < 12; i++) {
            double b = -PI / 2 + i * PI / 6; bool on = i < lit;
            l.fillStyle = on ? (q > 0 && Floor(s.t * 10) % 2 != 0 ? "#fff0b0" : "#ffb04a") : "rgba(255,190,110,0.28)";
            l.fillRect(Round(cx + Cos(b) * 12), Round(cy + Sin(b) * 6) + 1, on ? 2 : 1, 1);
          }
          pxEllipse(l, cx, cy + 3, 6, 2, "rgba(8,4,4,0.45)");
          double beat = 0.7 + 0.3 * Sin(s.t * (4 + 10 * q) + m.seed);
          l.globalCompositeOperation = "lighter"; glow(cx, cy - 2, 11 + 5 * q, "rgba(255,140,50,A)", (0.3 + 0.3 * q) * beat); l.globalCompositeOperation = "source-over";
          helmTurned(m, cx, cy - 2 - drop - (q > 0 ? Floor(s.t * 14) % 2 : 0), false, 1);
        }
        static void helmFly(Game s, Helm m, double cx, double cy) {   // kicked, it goes in low hops, spinning, embers streaming off it; at rest it lies dark and fades
          if (cx < -40 || cy < -40 || cx > W + 40 || cy > H + 40) return;
          bool fly = m.st == "fly"; double v = Hypot(m.vx, m.vy), z = fly ? Abs(Sin(m.run / 17)) * Min(7, v / 24) : 0, a = fly ? 1 : Max(0, 1 - m.t / CONFIG.helm.fade);
          l.globalAlpha = a; pxEllipse(l, Round(cx), Round(cy) + 3, 6 - z * 0.3, 2, "rgba(8,4,4,0.45)"); l.globalAlpha = 1;
          if (fly && v > 0) {
            double ux = m.vx / v, uy = m.vy / v;
            for (int k = 3; k >= 1; k--) helmTurned(m, cx - ux * k * 7, cy - 3 - z - uy * k * 7, false, 0.3 - k * 0.07);   // its ghosts behind it
            for (int i = 0; i < 5; i++) { double q = (s.t * 5 + i / 5.0) % 1; l.fillStyle = i % 2 != 0 ? "#ffb04a" : "#ff7a24"; l.fillRect(Round(cx - ux * (8 + q * 20) + Sin(i * 2.4) * 3), Round(cy - 4 - z - uy * (8 + q * 20) + Cos(i * 3.1) * 3 - q * 4), 1, 1); }
          }
          helmTurned(m, cx, cy - 3 - z, !fly, a);
        }
        static void drawMill(Game s, Mill m, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.mill; var h = s.hero; var cx = X(m.x); var gy = Y(m.y); double v = Hypot(m.vx, m.vy);
          var drop = m.t < 0.22 ? Round(Pow(1 - m.t / 0.22, 2) * 34) : 0;
          shadow(cx, gy, 30 - Min(14, drop * 0.4));
          var hx = h.x; var hy = h.y + CONFIG.bog.foot; var dx = m.x - hx; var dy = m.y - hy; double d = Hypot(dx, dy);
          if (v < C.crush && d < 80 && d > 0.1 && !T(drop)) {   // which way it would go
            var ux = dx / d; var uy = dy / d * 0.8; var a0 = 0.5 + 0.45 * Max(0, 1 - (d - 20) / 60);
            for (int i = 0; i < 3; i++) {   // three chevrons drifting outward
              var q = (s.t * 1.4 + (double)i / 3) % 1; var o = 24 + (i + q) * 11; var px = cx + ux * o; var py = gy + uy * o; var sx = -uy; var sy = ux; var al = a0 * Sin(PI * (i + q) / 3);
              var pts = new (double, double)[] { (0, 0), (-2, -2.5), (-4, -5), (-2, 2.5), (-4, 5) };
              foreach (var (col, ody, aa) in new (string, double, double)[] { ("20,14,10", 1, 0.6), ("236,226,200", 0, 1) }) {
                l.fillStyle = ("rgba(" + (col) + "," + ((al * aa).toFixed(2)) + ")");
                foreach (var (a, b) in pts) l.fillRect(Round(px + ux * a + sx * b), Round(py + uy * a + sy * b) + ody, 2, 2);
              }
            }
          }
          var turn = ((Floor(m.rot / (PI / 16)) % 4) + 4) % 4; var top = gy - 16 - drop;
          spr("millstone", turn, cx, top);
          var left = C.life - m.t;
          if (left < C.crack) {   // cracks run out from the eye, turning with it
            var k = 1 - left / C.crack;
            for (int i = 0; i < 4; i++) {
              if (k < i * 0.2) continue;
              var a = m.rot + i * 1.7 + m.seed * 6; double len = Min(13, 3 + (k - i * 0.2) * 22);
              foreach (var (col, o) in new (string, double)[] { ("#e8dcc0", 1), ("#120c08", 0) }) {   // a dark split with a pale lip
                l.strokeStyle = col; l.lineWidth = T(o) ? 1 : 2;
                l.beginPath(); l.moveTo(Round(cx + Cos(a) * 3) + o, Round(top + Sin(a) * 3) + o);
                for (int j = 1; j <= 3; j++) { var r = 3 + len * j / 3; var b = a + (T(j % 2) ? 0.2 : -0.14); l.lineTo(Round(cx + Cos(b) * r) + o, Round(top + Sin(b) * r) + o); }
                l.stroke();
              }
            }
          }
          if (v >= C.crush) {   // fast enough to crush: grit flies off its tread
            l.fillStyle = "#b9ab92";
            for (int i = 0; i < 3; i++) { var q = (s.t * 9 + (double)i / 3) % 1; l.fillRect(Round(cx - m.vx / v * (14 + q * 10) + (i - 1) * 4), Round(gy - 3 - q * 8), 1, 1); }
          }
        }
        static void drawSailBoat(Game s, Sail b, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.sail; var cx = X(b.x); var cy = Y(b.y); var flip = Cos(b.a) < 0;
          if (b.end == "gone") {
            double k = Min(1, b.endT / C.fade);
            shadow(cx, cy + 5, 30 * (1 - k));
            l.save(); l.beginPath(); l.rect(cx - 30, cy - 60, 60, 60 + 6); l.clip();   // sinks below the sand line
            spr("sailBoat", 0, cx, cy - 12 + Round(k * 26), flip, false, 1 - k * 0.6); l.restore();
            return;
          }
          if (T(b.end) || b.ride) return;
          shadow(cx, cy + 5, 34);
          spr("sailBoat", 1 + Floor(s.t * 2.5) % 2, cx, cy - 12, flip);   // the sail up, flapping slowly in the wind
          double bob = Round(Sin(s.t * 6) * 2); var ay = cy - 42 + bob;   // step aboard here
          l.fillStyle = "#2a1608"; for (int i = 0; i < 4; i++) l.fillRect(cx - 4 + i, ay + i - 1, 9 - 2 * i, 3);
          l.fillStyle = "#ffd36a"; for (int i = 0; i < 4; i++) l.fillRect(cx - 3 + i, ay + i, 7 - 2 * i, 1);
        }
        // the fire itself, among the actors: the hearth, the flame as big as it is strong (it gutters and smokes when low and
        // throws sparks while the dead stamp on it), a strength bar over it; trampled out, a heap of smoke; held, a tall flame
        static void drawWatch(Game s, Watch f, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.watch; double cx = Round(X(f.x)); double cy = Round(Y(f.y));
          if (cx < -40 || cy < -60 || cx > W + 40 || cy > H + 30) return;
          var fade = T(f.end) ? 1 - Min(1, f.endT / C.fade) : 1; var k = f.hp / C.hp; var rise = T(f.end) ? 1 : Min(1, f.t / 0.4);
          spr("watchHearth", 0, cx, cy - 2, false, false, T(f.end) ? fade : 1);
          if (f.end == "out") {   // smoke rising off the dead coals
            for (int i = 0; i < 12; i++) {
              var u = (f.endT * 0.8 + (double)i / 12) % 1; var r = 1.5 + u * 4;
              l.fillStyle = ("rgba(" + (T(i % 3) ? "120,118,126" : "170,166,160") + "," + ((0.7 * (1 - u) * fade).toFixed(2)) + ")");
              l.beginPath(); l.arc(Round(cx + Sin(i * 2.1 + f.endT * 3) * (2 + u * 6)), Round(cy - 6 - u * 30), r, 0, PI * 2); l.fill();
            }
            foreach (var (x, y) in new (double, double)[] { (-4, -3), (2, -2), (5, -4), (-1, -5) }) { l.fillStyle = T(Floor(s.t * 3 + x) % 2) ? "#c83c18" : "#6e180c"; l.fillRect(cx + x, cy + y, 1, 1); }   // a last few embers
            return;
          }
          var size = f.end == "held" ? 0 : k > 0.6 ? 0 : k > 0.3 ? 1 : 2; double fr = Floor(s.t * 10 + f.seed * 7) % 4;
          var low = !T(f.end) && k <= 0.3 && Floor(s.t * 8) % 3 == 0;
          l.globalCompositeOperation = "lighter"; glow(cx, cy - 10, f.end == "held" ? 30 : 12 + 10 * k, "rgba(255,150,50,A)", (T(f.end) ? 0.8 : 0.35 + 0.3 * k) * fade); l.globalCompositeOperation = "source-over";
          var sp = SP["watchFlame"][size * 4 + fr]; var tall = f.end == "held" ? 1 + 0.6 * Sin(Min(1, f.endT / 0.3) * PI / 2) : rise;
          l.globalAlpha = fade * (low ? 0.6 : 1);
          l.drawImage(sp.n, cx - Round((double)sp.w / 2), Round(cy - 3 - sp.h * tall), sp.w, Round(sp.h * tall));
          l.globalAlpha = 1;
          if (f.n > 0 && !T(f.end)) for (int i = 0; i < 4; i++) {   // sparks kicked up by the stamping feet
            var u = (s.t * 2.6 + (double)i / 4) % 1; var a = f.seed * 7 + i * 1.9 + Floor(s.t * 2.6 + (double)i / 4) * 2.3;
            l.fillStyle = T(i % 2) ? "#ffc54a" : "#ff7a24"; l.globalAlpha = 1 - u;
            l.fillRect(Round(cx + Cos(a) * (4 + u * 12)), Round(cy - 4 - u * 14 + u * u * 8), 1, 1);
            l.globalAlpha = 1;
          }
          if (!T(f.end)) {   // its strength, over the flame
            double bw = 22; var bx = cx - bw / 2; var by = cy - 34;
            l.fillStyle = "#120a1c"; l.fillRect(bx - 1, by - 1, bw + 2, 4);
            l.fillStyle = "#4a1a0a"; l.fillRect(bx, by, bw, 2);
            l.fillStyle = k > 0.3 || T(Floor(s.t * 6) % 2) ? "#ff9a3a" : "#ff4a2a"; l.fillRect(bx, by, Round(bw * k), 2);
            l.fillStyle = "#ffd890"; l.fillRect(bx, by, Round(bw * k), 1);
          }
        }

        static void drawCaptive(Game s, Captive c, Func<double, double> X, Func<double, double> Y)
        {
          double sx = Round(X(c.x)); double sy = Round(Y(c.y)) - 11;
          if (sx < -30 || sy < -40 || sx > W + 30 || sy > H + 30) return;
          shadow(sx, sy + 11, 9);
          if (c.state == "tied") {
            var shake = c.cut > 0 ? Round(Sin(s.t * 40)) : 0; var tug = Floor(s.t * 1.3 + c.n) % 4 == 0 ? Floor(s.t * 8) % 2 : 0;
            spr("captiveTied", tug, sx + shake, sy, c.face < 0);
            double bob = Round(Sin(s.t * 4) * 1.5);
            if (!(c.cut > 0)) { l.fillStyle = "#1a1020"; l.fillRect(sx - 1, sy - 22 + bob, 3, 7); l.fillStyle = "#9fe07a"; l.fillRect(sx, sy - 21 + bob, 1, 4); l.fillRect(sx, sy - 16 + bob, 1, 1); }
            return;
          }
          var fade = c.state == "leave" ? Max(0, 1 - c.t / 1.2) : 1;
          var fr = c.aim > 0 ? 0 : c.moving ? Floor(s.t * 9) % 4 : 4 + Floor(s.t * 1.6) % 2;
          spr(c.aim > 0 ? "bowmanShoot" : "bowman", fr, sx, sy, c.face < 0, false, fade);
        }
        // «Тень по пятам»: the hero's shadow walking his path. It rises out of the ground when it sets out, a dark pool at
        // its feet and dark smoke curling off it; when it is about to reach a hero who stands still it flares cold lilac
        static void drawHeel(Game s, Heel e, Func<double, double> X, Func<double, double> Y)
        {
          double sx = Round(X(e.x)); double sy = Round(Y(e.y));
          if (sx < -30 || sy < -40 || sx > W + 30 || sy > H + 40) return;
          var C = CONFIG.heels; double up = Min(1, e.age / C.rise); var lag = heelLag(s); var tt = s.t - lag;
          var list = SP[heroSprite(s)]; var sp = list[(e.moving ? Floor(tt * 9) % 4 : 4 + Floor(tt * 1.6) % 2) % list.Count];
          var img = shady(e.face < 0 ? sp.f : sp.n); var gy = sy + Round((double)sp.h / 2); double hgt = Max(1, Round(sp.h * (1 - (1 - up) * (1 - up))));
          var flare = s.heelWarn ? 0.5 + 0.5 * Sin(s.t * 14) : 0;
          pxEllipse(l, sx, gy - 1, 7 + 4 * up, 2.2 + up, "rgba(6,3,14,0.6)");
          glow(sx, sy, 16, "rgba(140,120,255,A)", up < 1 ? 0.12 + 0.3 * (1 - up) : 0.12 + 0.22 * flare);
          l.globalAlpha = 0.86;
          l.drawImage(img, 0, 0, sp.w, hgt, sx - Round((double)sp.w / 2), gy - hgt, sp.w, hgt);   // the head comes up first
          l.globalAlpha = 1;
          l.fillStyle = "#1c1530";   // dark smoke curling up off it
          for (int i = 0; i < 5; i++) {
            var q = (s.t * 0.9 + (double)i / 5) % 1; var x = sx - 6 + ((i * 7) % 13) + Round(Sin(q * 6 + i) * 2);
            l.globalAlpha = 0.7 * (1 - q) * up; l.fillRect(x, Round(gy - 6 - q * (sp.h + 4)), 2, 2);
          }
          l.globalAlpha = 1;
          if (up < 1) {   // rising: the ground gives way round it
            l.fillStyle = "#8f84d8";
            for (int i = 0; i < 6; i++) { var a = (double)i / 6 * PI * 2; l.globalAlpha = 1 - up; l.fillRect(Round(sx + Cos(a) * (6 + up * 8)), Round(gy - 1 + Sin(a) * (2 + up * 3)), 1, 1); }
            l.globalAlpha = 1;
          }
        }
        // Лавина: the wall of snow rolling down the screen, column by column: haze off its back, a packed body, a rolling
        // white front of lumps with a shadow under it, spray thrown ahead. In a crag's lee it stops at the rock
        static void avalWall(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var v = s.aval; var A = CONFIG.avalanche; var t = s.t;
          var yb = Y(v.wy); var yt = Y(v.wy - A.depth); double xa = Max(0, Floor(X(v.x0))); double xb = Min(W, Ceil(X(v.x1)));
          if (yb < -14 || yt > H + 14) return;
          var lees = v.crags.ConvertAll(c => (a: X(c.x - A.lee / 2), b: X(c.x + A.lee / 2), cy: Y(c.y) + 2));
          for (double x = xa; x < xb; x += 2) {
            double n = Sin(x * 0.23 + t * 8) * 2.5 + Sin(x * 0.071 - t * 3.1) * 3.5;
            double front = Round(yb + n); double back = Round(yt + n * 0.4);
            var ci = lees.FindIndex(c => x + 1 >= c.a && x <= c.b && c.cy < front);
            if (ci >= 0) { var cut = lees[ci]; if (cut.cy <= back) continue; front = Round(cut.cy); }   // the snow piles against the rock and goes round it
            l.fillStyle = "rgba(235,243,255,0.5)"; l.fillRect(x, back - 8, 2, 10);   // haze off its back
            l.fillStyle = "#d2ddf2"; l.fillRect(x, back, 2, Max(0, front - back - 8));
            l.fillStyle = "#aebfe0";   // lumps rolling in the body
            for (double y = back + ((Floor(t * 30) + (ToInt32(x) >> 1) * 3) % 7); y < front - 12; y += 7) l.fillRect(x, y, 2, 1);
            l.fillStyle = "#f0f5ff"; l.fillRect(x, front - 11, 2, 8);
            l.fillStyle = (x + Floor(t * 20)) % 6 < 2 ? "#ffffff" : "#f8fbff"; l.fillRect(x, front - 11, 2, 2);
            l.fillStyle = "#7d90bb"; l.fillRect(x, front - 3, 2, 3);   // the underside of the rolling front
            l.fillStyle = "rgba(30,45,95,0.35)"; l.fillRect(x, front, 2, 4);   // its shadow on the snow ahead
          }
          l.fillStyle = "#ffffff";
          for (int i = 0; i < 46; i++) {   // spray thrown ahead and up
            var x = xa + hash(i, 91) * (xb - xa); var q = (t * 2.2 + hash(i, 93)) % 1;
            if (lees.Exists(c => x >= c.a && x <= c.b && c.cy < yb)) continue;
            l.globalAlpha = 1 - q; l.fillRect(Round(x + Sin(i + t * 5) * 3), Round(yb - 6 + q * 10 - q * q * 22), T(i % 3) ? 1 : 2, T(i % 3) ? 1 : 2);
          }
          l.globalAlpha = 1;
        }

        // Теневая элита (a.blink): going down into a pool of shadow, gone (a dark mark where it will come up, its eyes opening
        // in the mark near the end), coming up out of the mark. Drawn at the elite's size, only what is above the ground
        static void shadeBlink(Game s, Foe a, EnemyDef d, double sx, double sy)
        {
          var Tr = CONFIG.elite.traits["shade"]; var B = a.blink; var t = s.t; var k = eliteScale(d.sprite); var list = SP[d.sprite]; var im = list[(int)(Floor(t * 5 + a.phase) % list.Count)];
          double dw = Round(im.w * k); double dh = Round(im.h * k); double gy = Round(sy + dh / 2 - (k - 1) * 4) - 2;
          var q = Min(1, B.t / (B.phase == "sink" ? Tr.sink : B.phase == "hide" ? Tr.warn : Tr.rise));
          double full = Round(dw * 0.42) + 4; var rx = Round(B.phase == "sink" ? 5 + Min(1, q / 0.35) * (full - 5) : B.phase == "hide" ? 3 + q * (full - 3) : full);
          double ry = Max(2, Round(rx * 0.36)); var hot = B.phase == "hide" ? q : 1;
          l.globalCompositeOperation = "lighter";
          glow(sx, gy - 2, rx + 12, "rgba(165,100,255,A)", 0.12 + hot * 0.25 + (B.phase == "hide" ? Sin(t * 14) * 0.06 * q : 0));
          l.globalCompositeOperation = "source-over";
          void lip()
          {
            pxEllipse(l, sx, gy, rx + 2, ry + 1, B.phase == "hide" && q > 0.5 && Sin(t * 16) > 0 ? "#8a5ad0" : "#4a2678");
            pxEllipse(l, sx, gy, rx, ry, "#0c0614");
          }
          lip();
          if (B.phase == "hide" && q > 0.5 && (t * 3 + a.phase) % 1 > 0.12) {   // two eyes look up out of the dark (a blink now and then)
            l.fillStyle = "#ff7ad8"; l.fillRect(Round(sx - 4), gy - 1, 2, 1); l.fillRect(Round(sx + 2), gy - 1, 2, 1);
            l.fillStyle = "#ffe0f6"; l.fillRect(Round(sx - 4), gy - 1, 1, 1); l.fillRect(Round(sx + 2), gy - 1, 1, 1);
          }
          if (B.phase != "hide") {
            var r = B.phase == "sink" ? 1 - q : q; var e = r * r * (3 - 2 * r); var flip = s.hero.x < a.x; double top = Round(gy + 2 - dh + (1 - e) * (dh - 3));
            l.save(); l.beginPath(); l.rect(sx - dw, gy - dh * 2, dw * 2, dh * 2); l.clip();   // only what is above the ground
            l.globalAlpha = 0.35 + 0.65 * e; l.drawImage(flip ? im.f : im.n, Round(sx - dw / 2), top, dw, dh); l.globalAlpha = 1;
            l.restore();
            l.save(); l.beginPath(); l.rect(sx - rx - 3, gy, rx * 2 + 6, ry + 3); l.clip(); lip(); l.restore();   // the near half of the pool over it
          }
          l.fillStyle = "#2a1640";   // wisps of the dark rising off the pool
          for (int i = 0; i < 5; i++) { var w = (t * 1.6 + (double)i / 5) % 1; l.globalAlpha = 1 - w; l.fillRect(Round(sx - rx + 2 + ((i * 7) % (rx * 2 - 2))), Round(gy - 2 - w * 18 * hot), 2, 3); }
          l.globalAlpha = 1;
        }

        // a snowball: an outlined ball shaded from the upper left; flecks of packed snow roll round it as it goes (phase)
        static void snowball(double cx, double cy, double r, double phase = double.NaN, double ux = double.NaN, double uy = double.NaN)
        {
          cx = Round(cx); cy = Round(cy);
          pxEllipse(l, cx, cy, r + 1, r + 1, "#1c2448");
          pxEllipse(l, cx, cy, r, r, "#6b7fae");
          pxEllipse(l, cx - r * 0.12, cy - r * 0.14, r * 0.86, r * 0.86, "#a6b8da");
          pxEllipse(l, cx - r * 0.28, cy - r * 0.3, r * 0.6, r * 0.6, "#dde7f6");
          if (r >= 4) pxEllipse(l, cx - r * 0.42, cy - r * 0.44, r * 0.24, r * 0.2, "#ffffff");
          if (double.IsNaN(phase) || r < 4) return;
          for (int i = 0; i < 6; i++) {   // flecks on the rolling surface, only on the near side
            var a = phase + i * 1.047; var side = (double)((i * 5) % 7) / 7 - 0.45;
            if (Cos(a) < 0.15) continue;
            double along = Sin(a) * r * 0.78; var across = side * r * 1.2;
            l.fillStyle = T(i % 2) ? "#7c90bc" : "#ffffff";
            l.fillRect(Round(cx + ux * along - uy * across), Round(cy + uy * along + ux * across), T(i % 3) ? 1 : 2, 1);
          }
        }

        // an angler's lure: a glowing bead that pulses (ph), and blazes up (k 0..1) while he winds up a cast
        static void lureBulb(double x, double y, double k, double ph)
        {
          x = Round(x); y = Round(y);
          l.globalCompositeOperation = "lighter";
          glow(x, y, 5 + k * 9, "rgba(210,255,110,A)", 0.35 + Sin(ph) * 0.08 + k * 0.5);
          l.globalCompositeOperation = "source-over";
          l.fillStyle = "#bede40"; l.fillRect(x - 1, y - 1, 3, 3);
          l.fillStyle = "#fbffd8"; l.fillRect(x - 1, y - 1, 2, 2);
        }

        // the snowball a yeti holds over its head while it heaves, swelling to the size it will roll at
        static void heldSnowball(Foe a, EnemyDef d, double sx, double top, double k)
        {
          var Rl = d.roll; var q = 1 - a.stateT / Rl.windup; double r = Max(2, Round((2 + (Rl.r[0] * PPU - 2) * Min(1, q * 1.4)) * k));
          snowball(sx + Round(k), top - r + Round(3 * k), r);
        }

        // Росянка: where its head is, in screen pixels: swaying over the leaves, leaning to its prey, darting out to it and back
        const double DEW_NECK = 26, DEW_OUT = 0.1, DEW_BACK = 0.28, DEW_BULGE = 0.4;
        struct DewHead { public double x, y, bx, by, since, up; }
        static DewHead dewHead(Game s, Sundew k, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.sundew; double bx = X(k.x), by = Y(k.y), q = Min(1, k.t / C.rise), up = q * q * (3 - 2 * q), since = s.t - k.snapAt;
          double x = bx + Sin(s.t * 1.7 + k.seed * 6) * 2.5, y = by - 8 - (DEW_NECK + 5 * k.ate / C.need) * up + Sin(s.t * 2.3) * 1.2;
          if (since < DEW_OUT + DEW_BACK) {   // it darts out and comes back with what it caught
            double u = since < DEW_OUT ? since / DEW_OUT : 1 - (since - DEW_OUT) / DEW_BACK, w = u * u * (3 - 2 * u);
            x += (X(k.tx) - x) * w; y += (Y(k.ty) - 4 - y) * w;
          } else if (T(k.prey) && !T(k.end)) {
            Body o = k.prey < 0 ? s.hero : s.enemies.Find(e => e.id == k.prey);
            if (o != null) { double dx = X(o.x) - x, dy = Y(o.y) - y, d = Or(Hypot(dx, dy), 1), w = Max(0, Min(1, 1 - k.cd / C.wind)); x += dx / d * 12 * w; y += dy / d * 9 * w; }
          }
          if (k.end == "wither") { double w = Min(1, k.endT / (C.wither * 0.55)); x += (k.seed < 0.5 ? -15 : 15) * w; y += 27 * w * w; }
          return new DewHead { x = x, y = y, bx = bx, by = by - 7, since = since, up = up };
        }
        // the ground under it: how far it reaches, a bead for each foe it wants, red ones for those it has had; whoever it leans
        // to is ringed, the hero in red
        static void dewGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.sundew; var C = CONFIG.sundew; double cx = X(k.x), cy = Y(k.y), fd = T(k.end) ? Max(0, 1 - k.endT / 0.6) : Min(1, k.t / C.rise);
          pxEllipse(l, cx, cy, 24 * fd, 9 * fd, "rgba(16,8,14,0.4)");
          if (fd <= 0) return;
          double R = C.reach * PPU * (k.end == "bloom" ? 1 + k.endT : 1) * (0.6 + 0.4 * fd), S = R * C.squash; bool me = k.prey < 0, late = !T(k.end) && k.t > C.life - 5 && Floor(s.t * 6) % 2 == 0;
          l.fillStyle = me ? "rgba(255,70,80,0.9)" : "rgba(255,150,176,0.75)";
          l.globalAlpha = fd * (late ? 0.45 : 1);
          for (int i = 0; i < 60; i++) { double a = i / 60.0 * PI * 2 + s.t * 0.12; l.fillRect(Round(cx + Cos(a) * R), Round(cy + Sin(a) * S), i % 2 != 0 ? 1 : 2, 1); }
          for (int i = 0; i < C.need; i++) {
            double a = i / C.need * PI * 2 - PI / 2, x = Round(cx + Cos(a) * R), y = Round(cy + Sin(a) * S); bool on = i < k.ate, new1 = i == k.ate - 1 && s.t - k.snapAt < 0.5;
            l.fillStyle = "#1a0a14"; l.fillRect(x - 2, y - 3, 5, 6);
            l.fillStyle = on ? (new1 ? "#ffffff" : "#ff4a68") : "#5a4a58"; l.fillRect(x - 1, y - 2, 3, 4);
            if (on) { l.fillStyle = "#ffd0d8"; l.fillRect(x - 1, y - 2, 1, 1); }
          }
          var foe = !me && T(k.prey) ? s.enemies.Find(e => e.id == k.prey) : null;
          if ((me || foe != null) && !T(k.end)) {
            double w = Max(0, Min(1, 1 - k.cd / C.wind)), ox = X(me ? s.hero.x : foe.x), oy = Y(me ? s.hero.y + CONFIG.bog.foot : foe.y + foe.r * 0.6), r = (me ? 11 : foe.r * PPU + 3) + (1 - w) * 10;
            l.strokeStyle = me ? "#ff3a4a" : "#ff9ab4"; l.lineWidth = me ? 2 : 1; l.globalAlpha = 0.35 + 0.65 * w;
            l.beginPath(); l.ellipse(ox, oy, r, r * 0.55, 0, 0, PI * 2); l.stroke();
            if (me) { l.fillStyle = "rgba(255,58,74,0.25)"; l.beginPath(); l.ellipse(ox, oy, r, r * 0.55, 0, 0, PI * 2); l.fill(); }
          }
          l.lineWidth = 1; l.globalAlpha = 1;
        }
        // its leaves unfold flat on the ground
        static void drawDewLeaves(Sundew k, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.sundew; double q = Min(1, k.t / C.rise), sx = X(k.x), sy = Y(k.y), al = T(k.end) ? Max(0, Min(1, ((k.end == "bloom" ? C.bloom : C.wither) - k.endT) / 0.5)) : 1;
          if (q < 1) { l.save(); l.beginPath(); l.rect(sx - 24 * q, sy - 24, 48 * q, 36); l.clip(); }
          spr("sundewBase", k.end == "wither" && k.endT > 0.3 ? 1 : 0, sx, sy - 2, false, false, al);
          if (q < 1) l.restore();
        }
        // its neck and head, over the crowd: the caught foe in its maw on the way back, a lump going down the neck after it
        static void drawDewHead(Game s, Sundew k, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.sundew; var H = dewHead(s, k, X, Y); bool B = k.end == "bloom", dry = k.end == "wither"; double al = T(k.end) ? Max(0, Min(1, ((B ? C.bloom : C.wither) - k.endT) / 0.5)) : 1;
          double g = Min(2, Floor(k.ate / C.need * 3)), hx = Round(H.x), hy = Round(H.y);
          double mx = (H.bx * 2 + H.x) / 3, my = Min(H.y, H.by) - (dry ? 14 : 4), n = Max(10, Ceil(Hypot(H.x - H.bx, H.y - H.by) / 2));
          double lump = H.since > DEW_OUT + DEW_BACK && H.since < DEW_OUT + DEW_BACK + DEW_BULGE && T(k.ate) ? 1 - (H.since - DEW_OUT - DEW_BACK) / DEW_BULGE : -1;
          l.globalAlpha = al;
          foreach (var (w, c) in new (double, string)[] { (5, dry ? "#120c08" : "#0e1c14"), (3, dry ? "#6a4c30" : "#3e7a3a"), (1, dry ? "#8e6e48" : "#86c45c") }) {
            l.fillStyle = c;
            for (int i = 0; i <= n; i++) {
              double u = i / n, v = 1 - u, x = v * v * H.bx + 2 * v * u * mx + u * u * H.x, y = v * v * H.by + 2 * v * u * my + u * u * H.y, f = lump >= 0 && Abs(u - lump) < 0.12 && w > 1 ? 4 : 0;
              l.fillRect(Round(x - (w + f) / 2), Round(y - (w + f) / 2), w + f, w + f);
            }
          }
          if (T(k.meal) && H.since < DEW_OUT + DEW_BACK) {   // whom it caught: there till it bites, then in its maw, drawn in as it comes back
            var im = SP[k.meal][0]; bool @out = H.since < DEW_OUT; double q = @out ? 1 : 1 - 0.65 * (H.since - DEW_OUT) / DEW_BACK;
            double w = Max(1, Round(im.w * q)), h = Max(1, Round(im.h * q)); l.drawImage(k.flip ? im.f : im.n, Round((@out ? X(k.tx) : H.x) - w / 2), Round((@out ? Y(k.ty) : H.y + 3) - h / 2), w, h);
          }
          bool shut = H.since >= DEW_OUT && H.since < DEW_OUT + DEW_BACK + 0.1, open = !T(k.end) && !shut && (H.since < DEW_OUT || k.prey != 0);
          if (B) {   // fed: it trembles, swells, and bursts into flower, petals and dew flying
            double q = k.endT - C.swell;
            if (q < 0) spr("sundewHead", 2, hx + (Floor(s.t * 40) % 2 != 0 ? 1 : -1), hy, false, q > -0.1, al);
            else {
              l.globalCompositeOperation = "lighter"; glow(hx, hy, 26 + 10 * Sin(Min(1, q) * PI), "rgba(255,170,200,A)", 0.45 * al); l.globalCompositeOperation = "source-over";
              if (q < 0.5) { l.strokeStyle = "rgba(255,214,228," + (0.8 * (1 - q / 0.5)).toFixed(3) + ")"; l.beginPath(); l.ellipse(H.bx, H.by + 7, 14 + q * 110, (14 + q * 110) * C.squash, 0, 0, PI * 2); l.stroke(); }   // a ring runs out over the ground
              for (int i = 0; i < 26; i++) {
                double a = i / 26.0 * PI * 2 + k.seed * 9, v = 26 + 52 * hash(i, k.seed), d = v * Min(1, q * 1.3) * (1.2 - 0.2 * q), x = Round(hx + Cos(a) * d + Sin(s.t * 3 + i) * 2), y = Round(hy + Sin(a) * d * 0.7 + q * q * 9);
                l.globalAlpha = al * Max(0, 1 - q / 1.9);
                bool flat = (i + Floor(q * 5 + hash(i, 3) * 2)) % 2 != 0;   // each petal turns as it falls
                l.fillStyle = "#7a2a4a"; l.fillRect(x - 1, y - 1, flat ? 5 : 4, flat ? 4 : 5); l.fillStyle = i % 4 == 0 ? "#d8f4ff" : i % 2 != 0 ? "#ffb4cc" : "#ffeef4"; l.fillRect(x, y, flat ? 3 : 2, flat ? 2 : 3);
              }
              spr("sundewHead", 6, hx, hy, false, q < 0.06, al);
            }
          } else spr("sundewHead", dry ? 7 : g + (open ? 3 : 0), hx, hy, false, false, al);
          l.globalAlpha = 1;
        }
        // Шапка-невидимка: how far the hero is out of sight (0..1): he fades as the cap comes down over him and comes back as it flies off
        static double hatVeil(Game s)
        {
          if (!(s.hatN > 0) || s.hero.hp <= 0 || s.over) return 0;
          return s.hatT > 0 ? Min(1, (s.t - s.hatAt) / 0.22) : Max(0, 1 - (s.t - s.hatOff) / 0.3);
        }
        // he shows as a pale outline with the cap afloat on it, over the crowd and the night, so he is never lost; under his health a
        // blue bar runs out with the time he has left
        static void drawHat(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.hero.hat; var h = s.hero; double k = hatVeil(s); bool on = s.hatT > 0;
          if (!(k > 0)) return;
          double sx = X(h.x), sy = Y(h.y) - heroUp(s); bool fl = h.facing < 0; int fr = (int)(h.moving ? Floor(s.t * 9) % 4 : 4 + Floor(s.t * 1.6) % 2);
          var list = SP[heroSprite(s)]; var sp = list[fr % list.Count]; var img = fl ? sp.f : sp.n;
          l.globalAlpha = k * (0.7 + 0.2 * Sin(s.t * 7)); l.drawImage(outlined(img, true), Round(sx - sp.w / 2.0) - 1, Round(sy - sp.h / 2.0) - 1);
          if (on) {
            double by = sy + (hungerOn(s) ? 21 : 18), w = Ceil(20 * s.hatT / (C.dur + C.durPer * (s.stats.hat - 1)));
            l.globalAlpha = k; l.fillStyle = "#0e1430"; l.fillRect(sx - 11, by, 22, 3); l.fillStyle = "#8ab8ff"; l.fillRect(sx - 10, by + 1, w, 1);
          }
          l.globalAlpha = 1;
          double e = 1 - k, lift = on ? e * e * 26 : (1 - (1 - e) * (1 - e)) * 26;
          spr("hat", (int)(Floor(s.t * 6) % 4), sx + (fl ? -1 : 1), Round(sy - sp.h / 2.0 + 2 - lift + (h.moving ? Floor(s.t * 9) % 2 : 0)), fl, false, on ? Min(1, k * 2) : k);
          for (int i = 0; i < 5; i++) {   // star dust sifts off the cap
            double q = (s.t * 0.9 + i / 5.0) % 1, x = Round(sx - 8 + ((i * 7) % 17) + Sin(q * 6 + i) * 2), y = Round(sy - sp.h / 2.0 + 6 + q * 22);
            l.globalAlpha = k * (1 - q); l.fillStyle = i % 2 != 0 ? "#ffffff" : "#9cc0ff"; l.fillRect(x, y, 1, 1);
          }
          l.globalAlpha = 1;
        }
        // where the foes think he still is: a pale likeness of him that shakes as they snatch at it
        static void drawHatGhost(Game s, Func<double, double> X, Func<double, double> Y)
        {
          double x = X(s.hatX), y = Y(s.hatY), k = Min(1, Min((s.t - s.hatAt) / 0.15, s.hatT / 0.25)), jig = Floor(s.t * 14) % 3 - 1;
          shadow(x, y + 12, 10);
          l.strokeStyle = "#9cc0ff"; l.lineWidth = 1;
          for (int i = 0; i < 2; i++) { double q = (s.t * 0.8 + i / 2.0) % 1; l.globalAlpha = 0.6 * (1 - q) * k; l.beginPath(); l.ellipse(x, y + 12, 26 - q * 18, (26 - q * 18) * 0.45, 0, 0, PI * 2); l.stroke(); }
          l.globalAlpha = 1;
          spr(heroSprite(s), 4, x + jig, y, s.hatFace < 0, "ice", k * (0.62 + 0.14 * Sin(s.t * 11)));
        }
        static void hatFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
          if (f.type == "hat") {   // a ring closes in on him and he is gone in a whirl of stars
            double R = 30 * (1 - k) + 4;
            l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = "#9cc0ff"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy + 4, R, R * 0.6, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 12; i++) {
              double a = i / 12.0 * PI * 2 + k * 5, r = 6 + (1 - (1 - k) * (1 - k)) * 20, x = Round(cx + Cos(a) * r), y = Round(cy - 2 + Sin(a) * r * 0.75 - k * 6);
              l.globalAlpha = 1 - k; l.fillStyle = i % 3 != 0 ? "#cfe8ff" : "#ffd860"; l.fillRect(x, y, 1, 1);
              if (i % 2 == 0) { l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3); }
            }
          } else {   // …and when it wears off his likeness comes apart like smoke
            l.globalCompositeOperation = "lighter"; glow(cx, cy, 14 + k * 12, "rgba(150,190,255,A)", 0.4 * (1 - k)); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 20; i++) {
              double a = i * 2.4, r = (3 + (i % 5) * 2) + k * (10 + (i % 4) * 5), z = i % 3 != 0 ? 2 : 3;
              l.globalAlpha = 0.9 * (1 - k); l.fillStyle = i % 3 == 0 ? "#cfe8ff" : i % 3 == 1 ? "#9cc0ff" : "#5a78d8"; l.fillRect(Round(cx + Cos(a) * r), Round(cy - 2 + Sin(a) * r * 0.9 - k * 10), z, z);
            }
          }
          l.globalAlpha = 1;
        }
        // Часы с кукушкой: the clock comes down over the hero's head a moment before the hour, its pendulum going; at each call the
        // doors stand open and the bird sings out, the hero aglow while his weapons hurry; then it is gone
        static void drawCuckoo(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.hero.cuckoo; var h = s.hero; double since = s.t - s.cuckAt; bool call = s.cuckLeft > 0 && since < C.beat * 1.5 || since < C.beat;
          if (h.hp <= 0 || s.over) return;
          double a = call ? 1 : s.cuckT <= C.warn ? Min(1, (C.warn - s.cuckT) / 0.25) : 1 - (since - C.beat) / C.shut;
          if (a <= 0) return;
          double hx = X(h.x), hy = Y(h.y) - heroUp(s);
          if (s.cuckRush > 0) {
            double k = Min(1, s.cuckRush / 0.15);
            l.globalCompositeOperation = "lighter"; glow(hx, hy - 4, 30, "rgba(255,200,90,A)", 0.5 * k); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 10; i++) { double q = (s.t * 3 + i / 10.0) % 1, b = i * 2.4 + s.t * 6; l.globalAlpha = (1 - q) * k; l.fillStyle = i % 3 != 0 ? "#ffd86a" : "#ffffff"; l.fillRect(Round(hx + Cos(b) * (8 + q * 14)), Round(hy - 4 + Sin(b) * (6 + q * 10)), i % 2 != 0 ? 1 : 2, 1); }
            l.globalAlpha = 1;
          }
          double kick = call && since < 0.12 ? 2 : 0; int open = call ? (since < 0.17 || since > 0.22 && since < 0.46 ? 3 : 2) : s.cuckT <= C.warn ? (int)(s.cuckTk % 2) : 0;
          spr("cuckoo", open, Round(hx), Round(hy - 46 - (1 - a) * (call || s.cuckT <= C.warn ? 14 : -6) - kick), h.facing < 0, false, Min(1, a));
        }
        static void cuckFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {   // a gold ring runs out from the hero, two notes fly up off the clock
          double k = f.t / f.life, e = 1 - (1 - k) * (1 - k), cx = X(f.x), cy = Y(f.y), R = 10 + e * 46;
          l.globalAlpha = 0.85 * (1 - k); l.strokeStyle = "#ffd86a"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy + 4, R, R * 0.62, 0, 0, PI * 2); l.stroke();
          l.globalAlpha = 0.45 * (1 - k); l.strokeStyle = "#fff4c8"; l.beginPath(); l.ellipse(cx, cy + 4, R * 0.82, R * 0.51, 0, 0, PI * 2); l.stroke();
          for (int i = 0; i < 2; i++) {
            double q = f.t - i * 0.2; if (q < 0) continue;
            double d = (f.n + i) % 2 != 0 ? 1 : -1, x = Round(cx + d * (18 + q * 26)), y = Round(cy - 56 - q * 26 + Sin(q * 14) * 2);
            l.globalAlpha = Max(0, 1 - q / 0.6);
            l.fillStyle = "#2a1404"; l.fillRect(x - 1, y - 1, 5, 4); l.fillRect(x + 2, y - 7, 5, 8); l.fillStyle = i != 0 ? "#ffd86a" : "#ffffff"; l.fillRect(x, y, 3, 2); l.fillRect(x + 3, y - 6, 1, 7); l.fillRect(x + 4, y - 6, 2, 2);
          }
          l.globalAlpha = 1;
        }
        // Самовар: its shadow and the pine cones lying round it, each ringed so it is seen in the rye; at the boil a dotted line
        // marks how far the steam goes; when the tea is ready a gold ring marks where to stand
        static void samGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.samovar; var C = CONFIG.samovar; double cx = X(k.x), cy = Y(k.y), up = Min(1, k.t / C.rise), fd = k.st == "gone" ? Max(0, 1 - k.stT / C.fade) : up;
          pxEllipse(l, cx, cy + 3, 22 * fd, 7 * fd, "rgba(18,10,4,0.4)");
          if (k.st == "whistle" || k.st == "boil") {
            double R = C.len * PPU, w = Sin(k.stT * 14), f = k.st == "whistle" ? 0.4 + 0.4 * (w * w) : 0.75 * Min(1, (C.boil - k.stT) / 0.4);
            l.globalAlpha = Max(0, f); l.fillStyle = "#e8f4ff";
            for (int i = 0; i < 72; i++) { double a = i / 72.0 * PI * 2 + s.t * 0.2; l.fillRect(Round(cx + Cos(a) * R), Round(cy + Sin(a) * R * C.squash), i % 3 != 0 ? 1 : 2, 1); }
          }
          if (k.st == "tea") {
            double r = C.cup * PPU + Sin(s.t * 4) * 1.5; bool late = k.stT > C.tea - 3 && Floor(s.t * 6) % 2 == 0;
            l.globalAlpha = late ? 0.35 : 0.9; l.strokeStyle = "#ffd86a"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, r, r * C.squash, 0, 0, PI * 2); l.stroke();
            l.globalAlpha *= 0.18; l.fillStyle = "#ffd86a"; l.beginPath(); l.ellipse(cx, cy, r, r * C.squash, 0, 0, PI * 2); l.fill();
          }
          if (k.st == "cold" || (k.st == "gone" && k.fed < C.cones)) for (int i = 0; i < k.cones.Count; i++) {
            var c = k.cones[i];
            if (c.ft >= 0) continue;
            double x = Round(X(c.x)), y = Round(Y(c.y)), b = Abs(Sin(s.t * 3 + i * 1.3)) * 3 * up, drop = Round((1 - up) * (1 - up) * 26); bool late = k.t > C.life - 6 && Floor(s.t * 6) % 2 == 0;
            l.globalAlpha = fd * 0.5; pxEllipse(l, x, y + 1, 5, 2, "#140a04");
            l.globalAlpha = fd * (late ? 0.3 : 0.95); l.strokeStyle = "#ffc860"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y, 8 + b * 0.5, (8 + b * 0.5) * 0.55, 0, 0, PI * 2); l.stroke();
            spr("cone", i % 2 != 0 ? 0 : 1, x, y - 5 - Round(b) - drop, i % 3 == 0, false, fd * (late ? 0.6 : 1));
            if (Floor(s.t * 2 + i * 0.7) % 3 == 0) { l.globalAlpha = fd * 0.9; l.fillStyle = "#fff4c0"; double gx = x + 3, gy = y - 8 - Round(b); l.fillRect(gx - 1, gy, 3, 1); l.fillRect(gx, gy - 1, 1, 3); }
          }
          l.globalAlpha = 1;
        }
        // …the samovar itself: it comes up out of the rye, trembles at the boil, its firebox glows the brighter the more cones it has had
        static void drawSamovar(Game s, Samovar k, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.samovar; double sx = Round(X(k.x)), sy = Round(Y(k.y));
          if (sx < -40 || sy < -70 || sx > W + 40 || sy > H + 60) return;
          double up = Min(1, k.t / C.rise), al = k.st == "gone" ? Max(0, 1 - k.stT / C.fade) : 1; bool full = k.fed >= C.cones, hot = k.st == "whistle" || k.st == "boil";
          bool late = k.st == "cold" && k.t > C.life - 5 && Floor(s.t * 6) % 2 == 0; double sh = hot ? (Floor(s.t * 36) % 2 != 0 ? 1 : 0) : 0; int f = hot ? 2 : k.st == "tea" || (k.st == "gone" && full) ? 3 : k.fed > 0 ? 1 : 0;
          if (up < 1) { l.save(); l.beginPath(); l.rect(sx - 26, sy - 60, 52, 66); l.clip(); }
          spr("samovar", f, sx + sh, sy - 22 + Round((1 - up) * (1 - up) * 50), false, false, al * (late ? 0.65 : 1));
          if (up < 1) l.restore();
          if (k.fed > 0 && !full || hot) { l.globalCompositeOperation = "lighter"; glow(sx, sy - 11, hot ? 30 : 9 + k.fed * 3, "rgba(255,130,40,A)", (hot ? 0.5 : 0.18 + 0.07 * k.fed) * al * (0.85 + 0.15 * Sin(s.t * 9))); l.globalCompositeOperation = "source-over"; }
          if (k.st == "cold" && up >= 1) for (int i = 0; i < C.cones; i++) {   // how many cones it has had
            double x = sx - C.cones * 3 + i * 6, y = sy - 60; bool on = i < k.fed;
            l.globalAlpha = al; l.fillStyle = "#1a0e06"; l.fillRect(x, y, 5, 6); l.fillStyle = on ? "#ff9a30" : "#6a5a48"; l.fillRect(x + 1, y + 1, 3, 4); if (on) { l.fillStyle = "#ffe6a0"; l.fillRect(x + 1, y + 1, 1, 2); }
          }
          l.globalAlpha = 1;
        }
        // …and all that is in the air about it: cones flying into the pipe, smoke, the whistle's plume, the jets of steam going
        // round; the wisps off the tea, and off the hero while it warms him
        static void samAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.samovar; var C = CONFIG.samovar;
          if (k != null) {
            double cx = X(k.x), cy = Y(k.y), top = cy - 52;
            for (int i = 0; i < k.cones.Count; i++) {
              var c = k.cones[i]; if (c.ft < 0 || c.ft >= C.fly || k.st != "cold") continue;
              double q = c.ft / C.fly, x0 = X(c.hx), y0 = Y(c.hy) - 8;
              for (int j = 2; j >= 0; j--) { double p = Max(0, q - j * 0.05), x = x0 + (cx - x0) * p, y = y0 + (top - y0) * p - Sin(PI * p) * 26; spr("cone", (int)Floor(s.t * 18 + i), x, y, false, false, j != 0 ? 0.35 - j * 0.1 : 1); }
            }
            if (k.fed > 0 && k.st == "cold") for (int i = 0; i < 3 + k.fed; i++) {   // smoke, thicker with every cone
              double q = (s.t * 0.5 + i / (3 + k.fed)) % 1, z = 1.5 + q * (2 + k.fed * 0.7);
              l.globalAlpha = (0.2 + 0.07 * k.fed) * (1 - q); pxEllipse(l, Round(cx + Sin(q * 4 + i * 2 + k.seed * 6) * 3 + q * 6), Round(top - q * (16 + k.fed * 3)), Round(z), Round(z), i % 2 != 0 ? "#8a8078" : "#b8aea4");
            }
            if (k.st == "whistle" || k.st == "boil") {   // straight up out of the pipe
              double g = k.st == "whistle" ? Min(1, k.stT / 0.3) : 0.6 * Min(1, (C.boil - k.stT) / 0.4);
              for (int i = 0; i < 14; i++) { double q = (s.t * 2.4 + i / 14.0) % 1, z = 1.5 + q * 5; l.globalAlpha = 0.6 * (1 - q) * g; pxEllipse(l, Round(cx + (hash(i, 3) - 0.5) * q * 10), Round(top - q * 44 * g), Round(z), Round(z * 0.8), i % 3 != 0 ? "#ffffff" : "#cfe2f2"); }
            }
            if (k.st == "boil") {
              double on = Min(1, k.stT / 0.35) * Min(1, Max(0, C.boil - k.stT) / 0.35), L = C.len * PPU * on;
              for (int i = 0; i < C.jets; i++) {
                double a = k.a + i * PI * 2 / C.jets, ux = Cos(a), uy = Sin(a);
                for (int j = 0; j < 40; j++) {   // puffs rolling out, wider and thinner the further they go
                  double q = (j / 40.0 + s.t * 1.5 + i * 0.21) % 1, d = 8 + q * (L - 8), w = C.w * PPU * (0.35 + 0.65 * q), o = (hash(j, i + 11) - 0.5) * 1.4 * w, z = 3 + q * 8;
                  double x = cx + ux * d - uy * o, y = cy + (uy * d + ux * o) * C.squash - 15 * (1 - q) - 3;
                  l.globalAlpha = (0.46 - 0.3 * q) * on; pxEllipse(l, Round(x), Round(y), Round(z), Round(z * 0.72), j % 4 == 0 ? "#c4d8ea" : "#f6fbff");
                }
                l.fillStyle = "#ffffff";
                for (int j = 0; j < 9; j++) {   // bright streaks at its heart
                  double q = (j / 9.0 + s.t * 3.1) % 1, d = 6 + q * (L * 0.8 - 6), o = (hash(j, i + 31) - 0.5) * C.w * PPU * 0.5 * q;
                  l.globalAlpha = 0.85 * (1 - q) * on; double x = cx + ux * d - uy * o, y = cy + (uy * d + ux * o) * C.squash - 15 * (1 - q) - 3;
                  for (int m = 0; m < 4; m++) l.fillRect(Round(x + ux * m * 1.6), Round(y + uy * m * 1.6 * C.squash), 1, 1);
                }
              }
            }
            if (k.st == "tea") {
              for (int i = 0; i < 6; i++) { double q = (s.t * 0.55 + i / 6.0) % 1; bool pot = i % 2 != 0; l.globalAlpha = 0.55 * (1 - q); l.fillStyle = "#fff6ea"; double x = cx + (pot ? 9 : 11) + Sin(q * 6 + i) * 2, y = (pot ? cy - 48 : cy - 7) - q * 14; l.fillRect(Round(x), Round(y), 1, 2); l.fillRect(Round(x) + 1, Round(y) - 1, 1, 1); }
              double b = Round(Abs(Sin(s.t * 4)) * 4); l.globalAlpha = 1;   // an arrow over it: come and drink
              double ax = Round(cx), ay = Round(cy - 72 - b);
              l.fillStyle = "#2a1404"; for (int i = 0; i < 7; i++) l.fillRect(ax - 7 + i, ay + i, 15 - i * 2, 2);
              for (int i = 0; i < 5; i++) { l.fillStyle = i != 0 ? "#ffd86a" : "#fff2b8"; l.fillRect(ax - 5 + i, ay + 1 + i, 11 - i * 2, 1); }
            }
          }
          if (s.briskT > 0 && s.hero.hp > 0 && !s.over) {   // warm through: wisps off him
            double hx = X(s.hero.x), hy = Y(s.hero.y) - heroUp(s), g = Min(1, s.briskT / 1.5);
            for (int i = 0; i < 5; i++) { double q = (s.t * 0.9 + i / 5.0) % 1, x = Round(hx + (hash(i, 7) - 0.5) * 14 + Sin(q * 7 + i) * 2), y = Round(hy - 12 - q * 16); l.globalAlpha = 0.7 * (1 - q) * g; l.fillStyle = i % 2 != 0 ? "#ffe2b0" : "#ffffff"; l.fillRect(x, y, 1, 2); l.fillRect(x + (i % 2 != 0 ? 1 : -1), y - 2, 1, 2); }
          }
          l.globalAlpha = 1;
        }
        static void samFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          if (f.type == "samfuel") {   // a cone goes down the pipe: sparks shoot up out of it
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 52;
            l.globalCompositeOperation = "lighter"; glow(cx, cy + 2, 14, "rgba(255,170,60,A)", 0.7 * (1 - k)); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 12; i++) { double v = 30 + 50 * hash(i, f.seed), t = f.t, x = cx + (hash(i + 20, f.seed) - 0.5) * 60 * t, y = cy - v * t + 60 * t * t; l.globalAlpha = 1 - k; l.fillStyle = i % 3 != 0 ? "#ffb040" : "#fff0b0"; l.fillRect(Round(x), Round(y), 1, i % 2 != 0 ? 2 : 1); }
            l.globalAlpha = 1;
          } else {   // …he drinks: a warm ring runs out round him
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = 8 + k * 26;
            l.globalCompositeOperation = "lighter"; glow(cx, cy - 4, 26, "rgba(255,190,90,A)", 0.55 * (1 - k)); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = "#ffe0a0"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy + 6, R, R * 0.6, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1;
          }
        }
        // Драконье яйцо: its nest on the ground (the back half of it, the rim comes before the egg), a sea-green ring that says pick
        // it up; the circle the hatching burst takes in; the little dragon's shadow, and the ground its breath will scorch
        static void drakeGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.drake; var C = CONFIG.drake; double cx = X(k.x), cy = Y(k.y);
          if (k.st == "egg" || k.st == "lost") {
            double up = Min(1, k.t / C.rise), fd = k.st == "lost" ? Max(0, 1 - k.stT / C.fade) : up; bool late = k.st == "egg" && k.t > C.life - 6 && Floor(s.t * 6) % 2 == 0;
            l.globalAlpha = fd * 0.5; pxEllipse(l, Round(cx), Round(cy + 2), 20, 8, "#0a0608");
            double r = C.take * PPU + 3 + Sin(s.t * 4) * 1.5;
            l.globalAlpha = fd * (late ? 0.3 : 0.85); l.strokeStyle = "#6fe8d8"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, r, r * C.squash * 0.8, 0, 0, PI * 2); l.stroke();
            l.globalAlpha *= 0.16; l.fillStyle = "#6fe8d8"; l.beginPath(); l.ellipse(cx, cy, r, r * C.squash * 0.8, 0, 0, PI * 2); l.fill();
          } else if (k.st == "held") {   // the open lava about him: rings to stand in
            double R = (C.pool + C.near) * PPU, fy = s.hero.y + CONFIG.bog.foot;
            foreach (var L in lavaPools(s, s.hero.x, fy, 150)) {
              double px = X(L[0]), py = Y(L[1]); bool inn = Hypot(L[0] - s.hero.x, (L[1] - fy) / C.squash) < C.pool + C.near;
              l.globalAlpha = inn ? 0.95 : 0.65 + 0.25 * Sin(s.t * 4); l.fillStyle = inn ? "#fff2b0" : "#ffb040";
              for (int i = 0; i < 48; i++) { if (i % 4 == 3) continue; double a = i / 48.0 * PI * 2 + s.t * 0.35; l.fillRect(Round(px + Cos(a) * R), Round(py + Sin(a) * R * C.squash), 2, 1); }
            }
          } else if (k.st == "hatch") {
            double q = k.stT / C.hatch, R = C.burst * PPU;
            l.globalAlpha = 0.25 + 0.5 * q; l.fillStyle = "#8ff4e4";
            for (int i = 0; i < 56; i++) { double a = i / 56.0 * PI * 2 + s.t * 0.8; l.fillRect(Round(cx + Cos(a) * R), Round(cy + Sin(a) * R * 0.8), i % 3 != 0 ? 1 : 2, 1); }
            l.globalAlpha = 0.45; pxEllipse(l, Round(cx), Round(cy), 8, 3, "#0a0608");
          } else if (k.st == "fly" || k.st == "gone") {
            l.globalAlpha = 0.4 * (k.st == "gone" ? Max(0, 1 - k.stT / C.fade) : 1); pxEllipse(l, Round(cx), Round(cy + 1), 10, 4, "#0a0608");
            if (k.blow > 0) {
              double L = C.len * PPU, ux = Cos(k.a), uy = Sin(k.a);
              l.globalCompositeOperation = "lighter";
              for (int i = 1; i < 5; i++) glow(cx + ux * L * i / 4.6, cy + uy * L * i / 4.6, 10 + i * 8, "rgba(40,150,190,A)", 0.26);
              l.globalCompositeOperation = "source-over";
            }
          }
          l.globalAlpha = 1;
        }
        // …the egg in its nest: it settles up out of the ash, rocks now and then; hatching it stands by the hero, shaking
        static void drawDragonEgg(Game s, Drake k, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.drake; double sx = Round(X(k.x)), sy = Round(Y(k.y));
          if (sx < -40 || sy < -50 || sx > W + 40 || sy > H + 40) return;
          if (k.st == "hatch") {
            double q = k.stT / C.hatch, hop = Round(Abs(Sin(Min(1, q * 2.4) * PI)) * 10), sh = Floor(s.t * 40) % 2 != 0 ? 1 : -1;
            l.globalCompositeOperation = "lighter"; glow(sx, sy - 11 - hop, 16 + 18 * q, "rgba(255,220,120,A)", 0.35 + 0.5 * q); l.globalCompositeOperation = "source-over";
            spr("dregg", 3, sx + (q > 0.35 ? sh : 0), sy - 10 - hop);
            for (int i = 0; i < 6; i++) { double a = i / 6.0 * PI * 2 + k.seed * 6, d = 9 + 26 * ((s.t * 2 + i * 0.37) % 1) * q; l.globalAlpha = q; l.fillStyle = "#fff2b0"; l.fillRect(Round(sx + Cos(a) * d), Round(sy - 11 - hop + Sin(a) * d), 2, 2); }
            l.globalAlpha = 1;
            return;
          }
          double up = Min(1, k.t / C.rise), al = k.st == "lost" ? Max(0, 1 - k.stT / C.fade) : 1; bool late = k.st == "egg" && k.t > C.life - 6 && Floor(s.t * 6) % 2 == 0; double sink = k.st == "lost" ? Round(12 * (1 - al)) : Round((1 - up) * (1 - up) * 18);
          double beat = (s.t * 0.8 + k.seed) % 1, rock = beat < 0.24 ? Round(Sin(beat / 0.24 * PI * 4)) : 0;
          spr("dreggNest", 0, sx, sy - 2, false, false, al * up);
          l.save(); l.beginPath(); l.rect(sx - 14, sy - 40, 28, 43); l.clip();
          spr("dregg", 0, sx + rock, sy - 9 + sink, false, false, al * (late ? 0.6 : 1));
          l.restore();
          spr("dreggNest", 1, sx, sy + 1, false, false, al * up);
          l.globalCompositeOperation = "lighter"; glow(sx, sy - 9 + sink, 15, "rgba(90,230,210,A)", (0.18 + 0.12 * Sin(s.t * 3)) * al * up); l.globalCompositeOperation = "source-over";
          l.globalAlpha = 1;
        }
        // …and all that is in the air: the egg over the hero's head with its bar, the heat streaming to it from the fires about; the
        // little dragon on the wing, its breath of blue fire; at the end it soars away
        static void drakeAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.drake; var C = CONFIG.drake; var h = s.hero;
          if (k.st == "held") {
            double hx = Round(X(h.x)), bob = h.moving ? Round(Abs(Sin(s.t * 9)) * 2) : Round(Sin(s.t * 2.5)), hy = Round(Y(h.y) - heroUp(s) - 27 - bob), qh = Min(1, k.heat / C.need); bool hot = k.fires > 0;
            var fires = new List<double[]>();
            foreach (var z in s.hazards) if (z.kind == "ember" && !z.dead && Hypot(z.x - h.x, z.y - h.y) < z.r + C.near) fires.Add(new[] { X(z.x), Y(z.y), z.x * 0.37 });
            foreach (var p in lavaPools(s, h.x, h.y + CONFIG.bog.foot, C.pool + C.near)) fires.Add(new[] { X(p[0]), Y(p[1]), p[0] * 0.37 });
            if (s.rift != null && s.rift.open) foreach (var p in s.rift.pts) if (Hypot(p[0] - h.x, p[1] - h.y - CONFIG.bog.foot) < C.near + 14) fires.Add(new[] { X(p[0]), Y(p[1]), p[0] * 0.37 });
            foreach (var v in s.geysers) { var P = geyserPhase(v); if (P != null && P.blow && Hypot(v.x - h.x, v.y - h.y - CONFIG.bog.foot) < CONFIG.geyser.r + C.near) fires.Add(new[] { X(v.x), Y(v.y) - 10, v.x * 0.37 }); }
            for (int f0 = 0; f0 < Min(fires.Count, 6); f0++) {
              double fx = fires[f0][0], fy = fires[f0][1], sd = fires[f0][2];
              for (int i = 0; i < 6; i++) {   // heat on its way into the shell
                double p = (s.t * 1.6 + i / 6.0 + sd) % 1, x = fx + (hx - fx) * p + Sin(p * 9 + i + sd) * 3 * (1 - p), y = fy + (hy - fy) * p - Sin(p * PI) * 12;
                l.globalAlpha = 0.35 + 0.6 * p; l.fillStyle = p > 0.66 ? "#fff2b0" : i % 2 != 0 ? "#ffb040" : "#ff7a24"; l.fillRect(Round(x), Round(y), p > 0.5 ? 1 : 2, 2);
              }
            }
            l.globalAlpha = 1; l.globalCompositeOperation = "lighter"; glow(hx, hy, 14 + 12 * qh, hot ? "rgba(255,170,70,A)" : "rgba(90,230,210,A)", 0.2 + 0.35 * qh + (hot ? 0.15 : 0)); l.globalCompositeOperation = "source-over";
            spr("dregg", (int)k.part, hx + (qh > 0.7 && Floor(s.t * 14) % 5 == 0 ? 1 : 0), hy);
            double bw = 20, bx = hx - 10, by = hy - 17;   // how warm it is
            l.fillStyle = "#0a0a14"; l.fillRect(bx - 1, by - 1, bw + 2, 5); l.fillStyle = "#2a3440"; l.fillRect(bx, by, bw, 3);
            double f = Round(bw * qh); l.fillStyle = hot ? "#ff9a30" : "#4ac8bc"; l.fillRect(bx, by, f, 3); l.fillStyle = hot ? "#ffe6a0" : "#c6fff0"; l.fillRect(bx, by, f, 1);
            return;
          }
          if (k.st != "fly" && k.st != "gone") return;
          bool gone = k.st == "gone", on = k.blow > 0, near = !gone && !on && k.cd < 0.35 && k.stT < C.dur && k.stT > 0.7; double q = gone ? k.stT / C.fade : 0;
          double grow = Min(1, k.stT / 0.35), sx = Round(X(k.x) + (gone ? k.face * 90 * q * q : 0)), sy = Round(Y(k.y) - C.up * PPU * (gone ? 1 : grow) - 3 + Sin(s.t * 5) * 2 - (gone ? 260 * q * q : 0)); bool late = !gone && k.stT > C.dur - 4 && Floor(s.t * 6) % 2 == 0;
          if (on) {   // the breath, out of its jaws to the ground
            double t = 1 - k.blow / C.blow, L = C.len * PPU * Min(1, t * 5), fade = Min(1, k.blow / 0.2), ux = Cos(k.a), uy = Sin(k.a), mx = sx + k.face * 14, my = sy - 2, ex = X(k.x), ey = Y(k.y) - 4;
            for (int j = 0; j < 80; j++) {
              double p = (j / 80.0 + s.t * 2.1) % 1, w = (5 + p * C.len * C.flare) * PPU, o = (hash(j, 5) - 0.5) * 1.7 * w * p, z = 2 + p * 6 * (0.6 + 0.7 * hash(j, 9));
              double gx = ex + ux * L * p - uy * o, gy = ey + uy * L * p + ux * o, m = Min(1, p * 1.6), x = mx + (gx - mx) * m, y = my + (gy - my) * m;
              l.globalAlpha = (0.85 - 0.6 * p) * fade; pxEllipse(l, Round(x), Round(y), Round(z), Round(z * 0.8), p < 0.22 ? "#f4fffb" : p < 0.45 ? "#a8fff0" : j % 3 != 0 ? "#3cc8e0" : "#2a78d8");
            }
            l.fillStyle = "#ffffff";
            for (int j = 0; j < 14; j++) { double p = (j / 14.0 + s.t * 2.8) % 1, o = (hash(j, 21) - 0.5) * C.len * C.flare * PPU * p, gx = ex + ux * L * p - uy * o, gy = ey + uy * L * p + ux * o, m = Min(1, p * 1.6); l.globalAlpha = 0.9 * (1 - p) * fade; l.fillRect(Round(mx + (gx - mx) * m), Round(my + (gy - my) * m), 2, 1); }
            l.globalAlpha = 1; l.globalCompositeOperation = "lighter"; glow(mx, my, 16, "rgba(120,240,255,A)", 0.6 * fade); l.globalCompositeOperation = "source-over";
          }
          spr("drakeling", on ? 5 : near ? 4 : (int)(Floor(s.t * (gone ? 16 : 10)) % 4), sx, sy, k.face < 0, false, gone ? Max(0, 1 - q * 0.8) : late ? 0.6 : 1);
          if (gone) for (int i = 0; i < 8; i++) { double p = Max(0, q - i * 0.05), x = X(k.x) + k.face * 90 * p * p, y = Y(k.y) - C.up * PPU - 260 * p * p; l.globalAlpha = 0.8 * (1 - i / 8.0) * (1 - q); l.fillStyle = i % 2 != 0 ? "#ffd86a" : "#8ff4e4"; l.fillRect(Round(x + (hash(i, 3) - 0.5) * 10), Round(y + 8 + i * 2), 2, 2); }
          l.globalAlpha = 1;
        }
        static void drakeFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double k = f.t / f.life;
          if (f.type == "drakechip") {   // a crack runs over it: light and chips fly off
            double cx = X(s.hero.x), cy = Y(s.hero.y) - 27;
            l.globalCompositeOperation = "lighter"; glow(cx, cy, 20, "rgba(255,230,140,A)", 0.8 * (1 - k)); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 9; i++) { double vx = (hash(i, f.seed) - 0.5) * 90, vy = -20 - 50 * hash(i + 9, f.seed), t = f.t; l.globalAlpha = 1 - k; l.fillStyle = i % 3 != 0 ? "#8ff4e4" : "#ffe27a"; l.fillRect(Round(cx + vx * t), Round(cy + vy * t + 110 * t * t), 2, 1); }
          } else if (f.type == "drakehatch") {   // …the shell bursts: a ring of blue fire, the shards of it tumbling, gold sparks
            double cx = X(f.x), cy = Y(f.y), R = f.r * PPU * Min(1, 0.25 + 1.5 * k), a = Max(0, 1 - k * 1.3);
            l.globalCompositeOperation = "lighter"; glow(cx, cy - 8, f.r * PPU * 0.9, "rgba(120,240,220,A)", 0.8 * a); l.globalCompositeOperation = "source-over";
            for (int j = 0; j < 2; j++) { double dr = j == 0 ? 0 : -2; l.globalAlpha = a; l.strokeStyle = j == 0 ? "#3cc8e0" : "#f4fffb"; l.lineWidth = j == 0 ? 3 : 1; l.beginPath(); l.ellipse(cx, cy, Max(1, R + dr), Max(1, (R + dr) * 0.8), 0, 0, PI * 2); l.stroke(); }
            for (int i = 0; i < 14; i++) {
              double b = i / 14.0 * PI * 2 + f.seed * 6, v = 40 + 50 * hash(i, f.seed), t = f.t, x = Round(cx + Cos(b) * v * t), y = Round(cy - 12 + Sin(b) * v * 0.6 * t - 60 * t + 170 * t * t), z = 2 + i % 3;
              l.globalAlpha = Min(1, 2 * (1 - k)); l.fillStyle = "#0a2c3c"; l.fillRect(x - 1, y - 1, z + 2, z + 1); l.fillStyle = i % 4 == 0 ? "#ffe27a" : i % 2 != 0 ? "#5cd0c4" : "#c6fff0"; l.fillRect(x, y, z, z - 1);
            }
          } else {   // …it drinks up a fire: the flame streams off the ground up to its jaws
            var D = s.drake; double x0 = X(f.x), y0 = Y(f.y), x1 = D != null ? X(D.x) + D.face * 12 : x0, y1 = D != null ? Y(D.y) - CONFIG.drake.up * PPU : y0 - 30;
            for (int i = 0; i < 12; i++) { double p = Max(0, Min(1, k * 1.7 - i * 0.06)), x = x0 + (x1 - x0) * p + Sin(p * 8 + i) * 3 * (1 - p), y = y0 + (y1 - y0) * p - Sin(p * PI) * 8; if (p >= 1) continue; l.globalAlpha = 0.95; l.fillStyle = i % 3 == 0 ? "#fff2b0" : i % 3 == 1 ? "#ffb040" : "#ff7a24"; l.fillRect(Round(x), Round(y), 2, 2); }
            l.globalAlpha = 0.5 * (1 - k); pxEllipse(l, Round(x0), Round(y0), 8, 4, "#1a1216");
          }
          l.globalAlpha = 1;
        }
    }
}
