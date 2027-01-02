// render.js draw(): Draw2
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
        static void drawLanes(Game s)
        {
        // the rims of the blows about to land, again over the crowd: the marks lie on the ground and a crowd standing on
        // them hid where a slam, a falling stone, the roof, the roots or a sting would strike. Only the edge comes up here
        // (dark under, the warning colour over it), so the foes stay readable
        void rim(double cx, double cy, double rx, double ry, string col, double a, double[] dash, double off)
        {
          l.setLineDash(dash); l.lineDashOffset = off;
          l.strokeStyle = ("rgba(10,4,14," + ((0.5 * a).toFixed(3)) + ")"); l.lineWidth = 4;
          l.beginPath(); l.ellipse(cx, cy, rx, ry, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = ("rgba(" + (col) + "," + (a.toFixed(3)) + ")"); l.lineWidth = 2;
          l.beginPath(); l.ellipse(cx, cy, rx, ry, 0, 0, PI * 2); l.stroke();
          l.setLineDash(new double[] {  });
        }
        bool onScreen(double cx, double cy, double R) => cx > -R && cy > -R && cx < W + R && cy < H + R;
        void arcRim(double cx, double cy, double r, double a0, double a1, string col, double a, double[] dash, double off)
        {   // part of a ring (a song's sweep still to come)
          l.setLineDash(dash); l.lineDashOffset = off;
          l.strokeStyle = ("rgba(10,4,14," + ((0.5 * a).toFixed(3)) + ")"); l.lineWidth = 4;
          l.beginPath(); l.arc(cx, cy, r, a0, a1); l.stroke();
          l.strokeStyle = ("rgba(" + (col) + "," + (a.toFixed(3)) + ")"); l.lineWidth = 2;
          l.beginPath(); l.arc(cx, cy, r, a0, a1); l.stroke();
          l.setLineDash(new double[] {  });
        }
        // and the lanes of the rushes about to come (a boar's or the Lord's charge, a yeti's ball, an angler's hook, a
        // vulture's dive): their edges, the same way
        void lane(double x0, double y0, double x1, double y1, string col, double a, double[] dash, double off)
        {
          l.setLineDash(dash); l.lineDashOffset = off;
          l.strokeStyle = ("rgba(10,4,14," + ((0.5 * a).toFixed(3)) + ")"); l.lineWidth = 4;
          l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
          l.strokeStyle = ("rgba(" + (col) + "," + (a.toFixed(3)) + ")"); l.lineWidth = 2;
          l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
          l.setLineDash(new double[] {  });
        }
        void path(List<double> pts, string col, double a, double[] dash, double off)
        {   // a line through the points [x0, y0, x1, y1, ...] (Жница's loop)
          l.setLineDash(dash); l.lineDashOffset = off;
          foreach (var (c, w) in new[] { ("rgba(10,4,14," + ((0.5 * a).toFixed(3)) + ")", 4.0), ("rgba(" + (col) + "," + (a.toFixed(3)) + ")", 2.0) }) {
            l.strokeStyle = c; l.lineWidth = w;
            l.beginPath(); l.moveTo(pts[0], pts[1]);
            for (int i = 2; i < pts.Count; i += 2) l.lineTo(pts[i], pts[i + 1]);
            l.stroke();
          }
          l.setLineDash(new double[] {  });
        }
        void edges(double ox, double oy, double ux, double uy, double from, double len, double half, string col, double a, double[] dash, double off)
        {   // both sides of a lane running from (ox, oy) along (ux, uy)
          foreach (var o in T(half) ? new[] { -half, half } : new[] { 0.0 }) lane(ox + ux * from - uy * o, oy + uy * from + ux * o, ox + ux * len - uy * o, oy + uy * len + ux * o, col, a, dash, off);
        }
        if (s.plague != null && s.plague.st == "stir") {   // Саранча: the lane of the swarm, dashed while it follows the hero, solid and blinking once set
          var P = s.plague; var K = ENEMIES["locust"].plague; double k = 1 - P.t / K.stir, ex = X(P.x), ey = Y(P.y) + 5, len = P.len * PPU; bool set = P.t <= K.@lock;
          if (onScreen(ex, ey, len)) edges(ex, ey, P.ux, P.uy, 10, len, (K.wide + 3) * PPU, set && Floor(s.t * 16) % 2 != 0 ? "255,236,190" : "255,80,50", set ? 0.85 : 0.25 + 0.45 * k, set ? new double[] { } : new double[] { 4, 3 }, set ? 0 : -s.t * 30);
        }
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.dead) continue;
          var d = ENEMIES[e.type];
          if (e.state == "windup" && T(d.charge) && !d.charge.hop) {
            var k = 1 - e.stateT / d.charge.windup; var len = d.charge.speed * d.charge.dash * PPU; var ex = X(e.x); var ey = Y(e.y) + 5;
            if (T(onScreen(ex, ey, len))) edges(ex, ey, e.cdx, e.cdy, 8, len, 0, "255,70,90", 0.3 + 0.5 * k, new double[] { 3, 2 }, 0);
          } else if (e.state == "tell" && T(d.elk)) {   // Сохатый: its lane, dashed while the antlers follow the hero, solid once they are set
            var K = d.elk; var k = 1 - e.stateT / K.tell; var len = K.speed * K.run * PPU; var ex = X(e.x); var ey = Y(e.y) + 5; var set = e.stateT <= K.@lock;
            if (T(onScreen(ex, ey, len))) edges(ex, ey, e.cdx, e.cdy, 12, len, e.r * PPU * 0.8, set && Floor(s.t * 16) % 2 != 0 ? "255,236,190" : "255,70,90", set ? 0.9 : 0.3 + 0.5 * k, set ? new double[] { } : new double[] { 3, 3 }, 0);
          } else if (e.state == "wind" && T(d.toss)) {   // Жница: the loop her sickle will fly, dashed while it follows the hero, solid and blinking once set
            var Tt = d.toss; bool set = e.stateT <= Tt.@lock; double k = 1 - e.stateT / Tt.windup, ox = e.x, oy = e.y - 4;
            if (T(onScreen(X(ox), Y(oy), Tt.reach * PPU + 20))) {
              var pts = new List<double>();
              for (int i = 0; i <= 32; i++) { var (px, py) = serpAt(ox, oy, e.aimX, e.aimY, e.side, Tt.wide, ox, oy, (double)i / 32); pts.Add(X(px)); pts.Add(Y(py) + 5); }
              path(pts, set && T(Floor(s.t * 16) % 2) ? "255,236,190" : "255,80,50", set ? 0.85 : 0.3 + 0.45 * k, set ? new double[] {  } : new double[] { 4, 3 }, set ? 0 : -s.t * 30);
            }
          } else if (e.state == "heave" && T(d.roll)) {
            var k = 1 - e.stateT / d.roll.windup; var len = d.roll.lane * PPU; var ex = X(e.x); var ey = Y(e.y) + 5;
            if (T(onScreen(ex, ey, len))) edges(ex, ey, e.cdx, e.cdy, 10, len, d.roll.r[1] * PPU * 0.8, "255,70,90", 0.3 + 0.5 * k, new double[] { 3, 3 }, 0);
          } else if (e.state == "lure" && T(d.hook)) {
            var k = 1 - e.stateT / d.hook.windup; var (lx, ly) = lureAt(e, d.hook); var ex = X(lx); var ey = Y(ly); var len = d.hook.len * PPU;
            if (T(onScreen(ex, ey, len))) edges(ex, ey, e.cdx, e.cdy, 6, len, 0, "255,70,90", 0.3 + 0.5 * k, new double[] { 2, 3 }, 0);
          } else if (e.state == "sight" && T(d.siege)) {   // Самострельщик: the line his quarrel will fly, red and creeping while he aims, still and blinking once he holds
            var P = d.siege; var @lock = e.stateT <= P.@lock; double k = Min(1, Max(0, 1 - (e.stateT - P.@lock) / (P.aim - P.@lock))); var len = P.len * PPU; var ex = X(e.x); var ey = Y(e.y);
            if (T(onScreen(ex, ey, len))) edges(ex, ey, Cos(e.aimA), Sin(e.aimA), P.nose * PPU, len, 0, @lock ? (T(Floor(s.t * 16) % 2) ? "255,236,190" : "255,56,40") : "255,70,90",
              @lock ? 0.95 : 0.25 + 0.45 * k, @lock ? new double[0] : new double[] { 5, 3 }, @lock ? 0 : -s.t * 46);
          } else if (T(d.rank) && (e.state == "rankset" || e.state == "rankrun")) {   // Каменная тура: a red edge along the squares of her slide
            double k = e.state == "rankset" ? 1 - e.stateT / d.rank.tell : 1, len = (e.lineL + e.r + h.r) * PPU * Min(1, k * 1.7), ex = X(e.lineX), ey = Y(e.lineY) + 10, from = (e.x - e.lineX) * e.cdx + (e.y - e.lineY) * e.cdy;
            if (T(onScreen(ex, ey, len + 20)) && len > from * PPU) edges(ex, ey, e.cdx, e.cdy, from * PPU, len, (e.r + h.r) * PPU, "255,70,60", 0.3 + 0.5 * k, new double[] { 5, 3 }, -s.t * 30);
          } else if (e.state == "aim" && (T(d.lord) || T(d.dive))) {
            var k = 1 - e.stateT / (T(d.lord) ? d.lord.rush.windup : d.dive.aim); var len = (T(d.lord) ? d.lord.rush.len : e.diveLen) * PPU; var ex = X(e.x); var ey = Y(e.y) + 6;
            double a = Atan2(e.cdy, e.cdx);
            if (T(onScreen(ex, ey, len))) edges(ex, ey, Cos(a), Sin(a), 0, len, (e.r + h.r) * PPU, T(d.lord) ? "255,90,120" : "255,170,80", 0.35 + 0.5 * k, new double[] { 6, 4 }, -s.t * 30);
          } else if (e.state == "pump" && T(d.jet)) {   // Горнодув: the rim of the fan his jet will sweep; the edge it starts from bright, blinking at the last
            var J = d.jet; var k = 1 - e.stateT / J.set; var len = J.len * PPU; var r0 = J.start * PPU; var ex = X(e.x); var ey = Y(e.y); var b0 = e.jetA - e.jetDir * J.arc / 2; var b1 = e.jetA + e.jetDir * J.arc / 2;
            if (T(onScreen(ex, ey, len))) {
              arcRim(ex, ey, len, Min(b0, b1), Max(b0, b1), "255,150,60", 0.3 + 0.45 * k, new double[] { 4, 3 }, -s.t * 20);
              lane(ex + Cos(b1) * r0, ey + Sin(b1) * r0, ex + Cos(b1) * len, ey + Sin(b1) * len, "255,150,60", 0.3 + 0.45 * k, new double[] { 4, 3 }, -s.t * 20);
              lane(ex + Cos(b0) * r0, ey + Sin(b0) * r0, ex + Cos(b0) * len, ey + Sin(b0) * len, k > 0.7 && T(Floor(s.t * 16) % 2) ? "255,244,200" : "255,90,40", 0.5 + 0.5 * k, new double[0], 0);
            }
          }
          if (e.trait == "shackle" && e.shackT > 0) {   // Кандальная элита winding up: a red line runs from it to the hero, as far as the chain will reach (grey and short of him once he is out of reach)
            var Tr = CONFIG.elite.traits["shackle"]; var k = 1 - e.shackT / Tr.windup; var dx = h.x - e.x; var dy = h.y - e.y; var dd = Or(Hypot(dx, dy), 1); var @out = dd > Tr.near * 1.15;
            double len = Min(dd, Tr.near * 1.15) * PPU * Min(1, 0.4 + k * 1.2); var ex = X(e.x); var ey = Y(e.y);
            if (T(onScreen(ex, ey, len))) edges(ex, ey, dx / dd, dy / dd, e.r * PPU, len, 0, @out ? "170,184,220" : "255,70,90", @out ? 0.35 : 0.3 + 0.55 * k, new double[] { 4, 3 }, -s.t * 40);
          }
          if (e.state == "slam" && T(d.slam)) {
            var k = 1 - e.stateT / d.slam.windup; var R = d.slam.r * PPU; var cx = X(e.x); var cy = Y(e.y) + 6;
            if (T(onScreen(cx, cy, R))) rim(cx, cy, R, R * 0.7, "255,110,80", 0.4 + 0.5 * k, new double[] { 5, 4 }, -s.t * 20);
          } else if (e.state == "sting" && T(d.sting)) {
            var k = 1 - e.stateT / d.sting.windup; var R = d.sting.r * PPU; var cx = X(e.stx); var cy = Y(e.sty) + 4;
            if (T(onScreen(cx, cy, R))) rim(cx, cy, R, R * 0.55, "255,90,110", 0.3 + 0.4 * k, new double[] { 2, 3 }, 0);
          } else if (e.state == "swell" && T(d.blast)) {   // Жаробрюх swelling: its reach burns on the ground, the heat filling it in from the middle
            var k = 1 - e.stateT / d.blast.fuse; var R = (d.blast.r + h.r) * PPU; var cx = X(e.x); var cy = Y(e.y) + 5;
            if (T(onScreen(cx, cy, R))) {
              l.globalAlpha = 0.1 + 0.16 * k; pxEllipse(l, cx, cy, Max(2, R * k), Max(1, R * k * 0.62), "#ff5a28"); l.globalAlpha = 1;
              rim(cx, cy, R, R * 0.62, k > 0.7 && T(Floor(s.t * 14) % 2) ? "255,236,150" : "255,90,50", 0.4 + 0.5 * k, new double[] { 4, 3 }, -s.t * 24);
            }
          } else if (e.state == "warn" && T(d.burrow)) {
            var k = 1 - e.stateT / d.burrow.warn; var R = d.burrow.r * PPU * (0.5 + 0.5 * k); double cx = Round(X(e.wx)); double cy = Round(Y(e.wy)) + 6;
            if (T(onScreen(cx, cy, R))) rim(cx, cy, R, R * 0.55, k > 0.7 ? "255,232,144" : "255,122,36", 0.3 + 0.4 * k, new double[] { 3, 3 }, -s.t * 16);
          } else if (T(d.song) && (e.state == "wake" || e.state == "sing") && !(s.freezeT > 0)) {
            // a singing face: the sweep still to come, and where the song starts (waking) or both sides of the ray (singing)
            var F = d.song; var cx = X(e.x); var cy = Y(e.y) + 4; var len = F.len * PPU; var end = e.ang0 + e.spin * F.sweep; var wake = e.state == "wake";
            if (T(onScreen(cx, cy, len))) {
              var k = wake ? 1 - e.stateT / F.wake : 1;
              arcRim(cx, cy, len, Min(e.ang, end), Max(e.ang, end), "255,180,80", 0.35 + 0.35 * k, new double[] { 3, 3 }, -s.t * 10 * e.spin);
              foreach (var a in wake ? new[] { e.ang } : new[] { e.ang - F.w, e.ang + F.w })
                lane(cx, cy, cx + Cos(a) * len, cy + Sin(a) * len, wake ? "255,236,160" : "255,196,80", wake ? 0.3 + 0.6 * k : 0.85, wake ? new double[0] : new double[] { 4, 3 }, -s.t * 40);
            }
          }
        }
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead) continue;
          if (z.kind == "serp") {   // Жница's sickle in flight: the rest of its loop, faint, so you see where it is going
            var Tt = ENEMIES[z.by].toss; double u0 = Min(1, z.t / z.life); var pts = new List<double>();
            if (!T(onScreen(X(z.x), Y(z.y), Tt.reach * PPU + 20))) continue;
            for (int i = 0; i <= 24; i++) { var (px, py) = serpAt(z.ox, z.oy, z.ax, z.ay, z.side, Tt.wide, z.ex, z.ey, u0 + (1 - u0) * i / 24); pts.Add(X(px)); pts.Add(Y(py) + 5); }
            path(pts, "255,236,190", 0.5, new double[] { 3, 4 }, 0);
            continue;
          }
          if (z.kind == "meteor") {
            double k = Min(1, z.t / z.life); var R = z.r * PPU; var cx = X(z.x); var cy = Y(z.y);
            if (T(onScreen(cx, cy, R))) rim(cx, cy, R, R * 0.62, ("255," + JsNum.ToString((Round(150 - 80 * k))) + ",40"), 0.4 + 0.5 * k, new double[] { 4, 3 }, s.t * 24);
          } else if (z.kind == "roots" && z.t < z.warn) {
            double k = Min(1, z.t / z.warn); var R = z.r * PPU; var cx = X(z.x); var cy = Y(z.y);
            if (T(onScreen(cx, cy, R))) rim(cx, cy, R, R * 0.6, "214,160,96", 0.2 + 0.45 * k, new double[] { 3, 3 }, -s.t * 10);
          } else if (z.kind == "muckball") {   // Кикимора: where her clump of mire will land
            double k = Min(1, z.t / z.life); var R = z.r * PPU * 1.3; var cx = X(z.x); var cy = Y(z.y);
            if (T(onScreen(cx, cy, R))) rim(cx, cy, R * (1.25 - 0.25 * k), R * (1.25 - 0.25 * k) * 0.62, ("" + JsNum.ToString((Round(200 + 55 * k))) + "," + JsNum.ToString((Round(150 - 70 * k))) + ",70"), 0.4 + 0.5 * k, new double[] { 3, 3 }, -s.t * 18);
          } else if (z.kind == "cone") {   // Белка-шишкомёт: where the cone will land, closing in; before it first lands, faint
            // dots run on along its flight to a smaller dashed ring: the spot it will bounce to
            double k = Min(1, z.t / z.life); var R = z.r * PPU * (1.3 - 0.3 * k); var cx = X(z.x); var cy = Y(z.y);
            if (T(onScreen(cx, cy, R))) rim(cx, cy, R, R * 0.62, ("255," + JsNum.ToString((Round(196 - 70 * k))) + "," + JsNum.ToString((Round(90 - 40 * k)))), 0.45 + 0.5 * k, new double[] { 3, 2 }, s.t * 20);
            if (!T(z.hop)) {
              var L = ENEMIES[z.by].lob; var bx = X(z.x + z.ux * L.hop); var by = Y(z.y + z.uy * L.hop); var R2 = L.r2 * PPU; var a = 0.3 + 0.4 * k;
              if (T(onScreen(bx, by, R2 + 40))) {
                rim(bx, by, R2, R2 * 0.62, "255,190,110", a, new double[] { 2, 3 }, -s.t * 16);
                for (int i = 1; i <= 3; i++) {   // the way it will hop: three dots from ring to ring along a low arc
                  var q = (i + 0.5) / 5; double up = Sin(q * PI) * 6; double dx = Round(cx + (bx - cx) * q); double dy = Round(cy + (by - cy) * q - up);
                  l.fillStyle = ("rgba(10,4,14," + ((0.45 * a).toFixed(3)) + ")"); l.fillRect(dx - 2, dy - 1, 4, 3); l.fillRect(dx - 1, dy - 2, 2, 5);
                  l.fillStyle = ("rgba(255,200,120," + (a.toFixed(3)) + ")"); l.fillRect(dx - 1, dy - 1, 2, 2);
                }
              }
            }
          } else if (z.kind == "boulder") {   // Глыба стража: where the boulder will come down, in its guardian's colour, closing in
            double k = Min(1, z.t / z.life); var R = z.r * PPU * (1.35 - 0.35 * k); var cx = X(z.x); var cy = Y(z.y);
            if (T(onScreen(cx, cy, R))) rim(cx, cy, R, R * 0.62, ringRGB(z.by), 0.45 + 0.5 * k, new double[] { 4, 3 }, s.t * 22);
          } else if (z.kind == "powder" && z.sap && !z.lit) {   // a goblin's charge smouldering: how near is too near, a slow pulse
            var R = z.trip * PPU; var cx = X(z.x); var cy = Y(z.y); var q = 0.5 + 0.5 * Sin(s.t * 4 + z.x);
            if (T(onScreen(cx, cy, R))) rim(cx, cy, R, R * 0.62, "255,120,60", 0.42 + 0.25 * q, new double[] { 2, 3 }, s.t * 8);
          } else if (z.kind == "powder") {   // Пороховая ночь: where the charge will burst
            double k = Min(1, z.t / z.life); var R = z.r * PPU; var cx = X(z.x); var cy = Y(z.y);
            if (T(onScreen(cx, cy, R))) rim(cx, cy, R, R * 0.62, ("255," + JsNum.ToString((Round(170 - 100 * k))) + ",50"), 0.3 + 0.6 * k, new double[] { 3, 3 }, s.t * 30);
          }
        }
        for (var (l_c, i_c) = (s.gas, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; if (c.lit) {   // a lit cloud: its edge blinking orange, the way out
          var (_, R, ry, cx, cy, _) = gasLook(c, X, Y);
          if (T(onScreen(cx, cy, R))) rim(cx, cy, R, ry, "255,150,60", 0.6 + 0.4 * Sin(s.t * 40), new double[] { 4, 3 }, s.t * 30);
        } }
        if (T(s.cave)) {
          var c = s.cave; var C = CONFIG.cavein; double k = Min(1, c.t / c.life); var R = c.r * PPU; var cx = X(c.x); var cy = Y(c.y);
          if (T(onScreen(cx, cy, R))) rim(cx, cy, R, R * C.squash, "222,204,255", (0.45 + 0.45 * k) * (0.55 + 0.45 * Sin(c.t * (6 + k * 22))), new double[] { 5, 4 }, -s.t * 20);
        }
        if (T(s.aval)) {   // Лавина: the wall over everything, then the crags over the wall (it parts round them)
          var v = s.aval; var A = CONFIG.avalanche;
          if (double.IsNaN(v.wy)) {   // the slope rumbles: snow pours over the top edge, more and more
            double k = Min(1, v.t / A.warn);
            l.fillStyle = ("rgba(240,246,255," + ((0.18 + 0.3 * k).toFixed(3)) + ")"); l.fillRect(0, 0, W, Round(4 + 14 * k));
            l.fillStyle = "#ffffff";
            for (int i = 0; i < 40; i++) { var q = (s.t * (1.2 + hash(i, 97)) + hash(i, 95)) % 1; l.globalAlpha = (1 - q) * k; l.fillRect(Round(hash(i, 99) * W), Round(q * (10 + 40 * k)), 1, 2); }
            l.globalAlpha = 1;
          } else {
            avalWall(s, X, Y);
            for (int i = 0; i < v.crags.Count; i++) drawCrag(s, v.crags[i], i, v.t, X, Y);
          }
        }
        if (T(s.herd) && !T(s.herd.deer)) {   // the stags' lane while they gather: its two edges, marching the way they will run
          var g = s.herd; var Hd = CONFIG.herd; double cy = Round(Y(g.y)); double hh = Round(Hd.half * PPU);
          if (cy > -hh - 20 && cy < H + hh + 20) {
            double k = Max(0, Min(1, 1 - (g.go - s.t) / Hd.warn)); double march = Floor(s.t * 40) % 9;
            var a = (0.55 + 0.4 * k) * (0.85 + 0.15 * Sin(s.t * (8 + k * 14)));
            foreach (var y in new[] { cy - hh + 1, cy + hh - 1 }) lane(0, y, W, y, "232,224,255", a, new double[] { 5, 4 }, g.dir > 0 ? -march : march);
          }
        }

        // a crowd in front of the hero (drawn after him, below his feet) hides him and his health: then he shows through
        // it, half seen and ringed in warm light, his bar on top. It fades in and out, so a foe passing by doesn't flicker it
        if (aloft || onRug) heroHid = 0;   // Летучая ступа (or Шальной ковёр): above them all
        else if (T(seenHero)) {
          var fr = seenHero.fr; var sx = seenHero.sx; var sy = seenHero.sy; var blink = seenHero.blink; var hi = actors.IndexOf(heroActor);
          double over = 0;
          for (int i = hi + 1; i < actors.Count && over < 3; i++) {
            if (actors[i].vankaS != null) { var v = actors[i]; if (v.vankaS.st != "hop" && Abs(X(v.x) - sx) < 14 && Y(v.y) > sy - 4 && Y(v.y) < sy + 26) over += 2; continue; }   // Ванька-встанька: the hero behind him shows through
            var a = actors[i]; if (a.smanS != null) { if (a.smanS.st != "gone" && a.smanS.st != "lost" && Abs(X(a.x) - sx) < 17 && Y(a.y) > sy - 2 && Y(a.y) < sy + 30) over += 2; continue; }   // Снеговик: behind the ball or him the hero shows through too
            if (T(a.hdgS)) continue;   // «Живая изгородь»: the hedges are low
            if (a.orgS != null) continue;   // Хрустальный орган: a pipe before him is half clear
            if (a.gateS != null) { if (gateTall(X(a.x), Y(a.y), sx, sy)) over += 3; continue; }   // Ворота заставы: he shows through the wall
            if (a.hutS != null) { if (hutTall(a.hutS, X(a.x), Y(a.y), sx, sy)) over += 3; continue; }   // Избушка на курьих ножках: he shows through the logs
            if (a.thbS != null) { if (a.thbS.st != "drop" && a.thbS.st != "hop" && Abs(X(a.x) - sx) < 20 && Y(a.y) > sy - 2 && Y(a.y) < sy + 34) over += 2; continue; }   // Элита-напёрсточница: he shows through a thimble
            if (a.doorS != null) { if (a.doorS.t > CONFIG.elite.traits["door"].knock && Abs(X(a.x) - sx) < 15 && Y(a.y) > sy - 2 && Y(a.y) < sy + 36) over += 2; continue; }   // Элита-привратница: he shows through her doors
            if (a.uzdU || a.emlK != null) continue;   // Уздечка: the foe under him; Емелина печь
            if (a.krvS != null || a.kchS != null || a.hosE != null) continue;   // Каравай, Качели
            if (a.trlS != null) continue;   // Вагонетки: low, and gone at once
            if (a.jstS != null) continue;   // Призрачный турнир: his own horse, the low barrier
            if (a.krsS != null) { if (a.krsK == 0 && Abs(X(a.x) - sx) < 14 && Y(a.y) > sy - 2 && Y(a.y) < sy + 40) over += 2; continue; }   // Карусель на льду: he shows through the post
            if (a.sphS != null) { if (Abs(X(a.x) - sx) < 34 && Y(a.y) > sy - 2 && Y(a.y) < sy + 58 && sphUp(a.sphS) > 0.6) over += 2; continue; }   // Каменный сфинкс: he shows through the statue
            if (a.oddF != 0 || a.apartS || a.griefS) continue;   // «Чёт и нечет»
            if (a.huskS != null) continue;   // Элита-матрёшка: her empty shells lie low
            if ((a.matN > 0 || a.huskHp > 0) && !a.dead && !a.under && Abs(X(a.x) - sx) < 16 && Y(a.y) > sy - 2 && Y(a.y) < sy + 30) over++;   // …and a doll is tall
            if (a.dead || a.prop || T(a.mound) || a.under || a.rugS != null || a.rugFlat != null || a.forkS != null || T(a.charmS) || a.jinS != null || a.flxS != null || a.vlkS != null || a.vlkB != null || T(a.gyreS) || T(a.veinS) || T(a.rickS) || a.eggS != null || a.swnS != null || a.swnA != null || a.anvS != null || a.sawS != null || a.samS != null || a.dewS != null || a.dewH != null || T(a.dwS) || a.hatS || a.camelS != null || a.stakeK != null || a.stakeRope != null) continue;
            var ax = X(a.x); var ay = Y(a.y);
            if (ay > sy + 30) { if (s.hut != null || s.gate != null || s.sph != null || s.krs != null) continue; break; }   // sorted by y: the rest stand lower, clear of him (but the hut and the gate tower are tall)
            if (Abs(ax - sx) < 13 && ay > sy - 2) over++;
          }
          heroHid += ((over >= 2 ? 1 : over * 0.5) - heroHid) * Min(1, fdt * 9);
          double lift = s.lsh != null && fr > 5 ? lshRise(Floor(fr / 6)) : 0;   // Леший: a tall one is seen over the crowd
          if (heroHid > 0.03 && lift >= 0) {   // blinking after a blow, the body blinks and the ring stays: he is never lost
            var name = heroSprite(s); var list = SP[name]; var sp = list[fr % list.Count]; var img = h.facing < 0 ? sp.f : sp.n;
            if (!blink && !(hatVeil(s) > 0)) spr(name, fr, sx, sy + lift, h.facing < 0, false, 0.75 * heroHid);   // his own colours: the white flash of a blow would turn him into a blob
            if (Sim.uzdOn(s)) uzdUnder(s, X, Y, 0.75 * heroHid);   // Уздечка: and with the foe he rides
            else if (Sim.jstOn(s)) jstMount(s, X, Y, 0.75 * heroHid);   // Призрачный турнир: with the horse under him
            else if (Sim.emlUp(s)) emlDraw(s, new Foe { emlK = "quilt", x = h.x, y = h.y }, X, Y);   // Емелина печь: in bed
            else { l.globalAlpha = heroHid * (1 - hatVeil(s)); l.drawImage(outlined(img), Round(sx - (double)sp.w / 2) - 1, Round(sy + lift - (double)sp.h / 2) - 1); l.globalAlpha = 1; }
          }
          if (heroHid > 0.03) heroBar(h, sx, sy, s);
        } else heroHid = 0;

        // snowballs rolling down their lanes, above the crowd they flatten
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "snowball") continue;
          var cx = X(z.x); var cy = Y(z.y); double r = Round(z.r * PPU);
          if (cx < -r * 2 || cy < -r * 2 || cx > W + r * 2 || cy > H + r * 2) continue;
          var vl = Or(Hypot(z.vx, z.vy), 1); var ux = z.vx / vl; var uy = z.vy / vl;
          l.fillStyle = "rgba(205,220,245,0.55)";   // the track it presses into the snow
          for (double d = r; d < r + 14; d += 2) l.fillRect(Round(cx - ux * d) - 1, Round(cy + r - 1 - uy * d), 3, 1);
          shadow(cx, cy + r, r * 2);
          snowball(cx, cy, r, z.t * vl * PPU / Max(1, r), ux, uy);
        }

        // hooks: the line from the angler's stalk to the hook, the hook itself a glowing lure on a barb
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "hook") continue;
          var e = s.enemies.Find(o => o.id == z.from && !o.dead);
          if (!T(e)) continue;
          var K = ENEMIES[e.type].hook; var (lx, ly) = lureAt(e, K); var ax = X(lx); var ay = Y(ly); var bx = X(z.x); var by = Y(z.y);
          if (Min(ax, bx) > W + 10 || Max(ax, bx) < -10 || Min(ay, by) > H + 10 || Max(ay, by) < -10) continue;
          double n = Max(1, Round(Hypot(bx - ax, by - ay) / 2)); var sag = z.mode == "pull" ? 0 : 4;
          l.fillStyle = "rgba(226,240,200,0.85)";
          for (int i = 0; i <= n; i++) {   // a slack line, taut while it drags the hero
            var q = i / n;
            l.fillRect(Round(ax + (bx - ax) * q), Round(ay + (by - ay) * q + Sin(q * PI) * sag), 1, 1);
          }
          l.fillStyle = "#c8d0e4"; l.fillRect(Round(bx) - 1, Round(by) + 1, 1, 2); l.fillRect(Round(bx), Round(by) + 3, 2, 1); l.fillRect(Round(bx) + 2, Round(by) + 2, 1, 1);   // the barb
          lureBulb(bx, by, z.mode == "out" ? 0.6 : 0.3, s.t * 4 + e.phase);
        }

        // orbit blades with a faint trail
        for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if ((WEAPONS[w.id].kind == "orbit" || w.id == "orbit") && !s.over) {
          var big = w.id == "maelstrom";
          for (var (l_b, i_b) = (w.blades, 0); i_b < l_b.Count; i_b++) { var b = l_b[i_b];
            var R = (Or(b.r, w.st.radius * s.stats.area)) * PPU;
            for (int k = 1; k <= 3; k++) {
              var ta = b.a - k * 0.18;
              l.fillStyle = ("rgba(185,239,255," + JsNum.ToString((0.35 - k * 0.1)) + ")");
              l.fillRect(Round(X(h.x) + Cos(ta) * R) - 1, Round(Y(h.y) + Sin(ta) * R) - 1, 3, 3);
            }
            if (w.ext > 0.05 && b.r > w.st.radius * s.stats.area * 1.02) {   // flung out: a slash of light sweeps behind it, a streak runs back toward the hero
              l.strokeStyle = big ? ("rgba(170,230,255," + ((0.6 * w.ext).toFixed(3)) + ")") : ("rgba(225,210,255," + ((0.6 * w.ext).toFixed(3)) + ")");
              l.lineWidth = 2;
              l.beginPath(); l.arc(X(h.x), Y(h.y), R, b.a - 0.9 * w.ext, b.a); l.stroke();
              l.strokeStyle = ("rgba(255,255,255," + ((0.5 * w.ext).toFixed(3)) + ")"); l.lineWidth = 1;
              l.beginPath(); l.arc(X(h.x), Y(h.y), R, b.a - 0.35 * w.ext, b.a); l.stroke();
              for (int k = 1; k <= 5; k++) {
                var rr = R * (1 - k * 0.09 * w.ext); var ta = b.a - k * 0.06;
                l.fillStyle = big ? ("rgba(160,225,255," + JsNum.ToString(((0.5 - k * 0.08) * w.ext)) + ")") : ("rgba(215,200,255," + JsNum.ToString(((0.5 - k * 0.08) * w.ext)) + ")");
                l.fillRect(Round(X(h.x) + Cos(ta) * rr) - 1, Round(Y(h.y) + Sin(ta) * rr) - 1, 2, 2);
              }
            }
            spr(big ? "bladeBig" : "blade", 0, X(b.x), Y(b.y));
          }
        } }

        // Пчелиный рой: each bee is a little striped body with a dark head and wings beating fast; it hovers bobbing on its
        // ring and, darting at a foe or flying back, leaves a short dotted buzz line behind (its last few places, kept here:
        // the simulation never sees them). Гнев улья: angry rust-red bees, their lines red
        for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (WEAPONS[w.id].kind == "bees" && T(w.motes) && !s.over) {
          var evo = !!T(w.st.alarm); var C = evo ? new[] { "#ff5a2a", "#2a1410", "#ffb08a" } : new[] { "#ffd23a", "#2a2014", "#fff2a8" };
          for (int i = 0; i < w.motes.Count; i++) {
            var m = w.motes[i]; double x = Round(X(m.x)); double y = Round(Y(m.y));
            if (moteTrail.Count > 256) moteTrail.Clear();   // (a WeakMap in render.js)
            if (!moteTrail.TryGetValue(m, out var tr)) { tr = new List<double[]>(); moteTrail[m] = tr; }
            tr.Insert(0, new[] { x, y }); if (tr.Count > 6) tr.RemoveRange(6, tr.Count - 6);
            if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
            var fly = m.st != "ring"; var f = m.face < 0 ? -1 : 1; double wing = Floor(s.t * 30 + i * 7) % 2;
            if (fly) for (int k = 2; k < tr.Count; k += 1) {   // the buzz line: every other of its last places, fading
              if (T(k % 2)) continue;
              l.globalAlpha = 0.6 * (1 - (double)k / tr.Count); l.fillStyle = evo ? "#ff8a5a" : "#fff6c8";
              l.fillRect(tr[k][0], tr[k][1] + 1, 1, 1);
            }
            l.globalAlpha = 1;
            l.fillStyle = "rgba(12,8,30,0.25)"; l.fillRect(x - 2, y + 6, 5, 1);   // a speck of shadow on the ground below
            void P(double dx, double dy, /*?*/ object c)
            {
              l.fillStyle = c;
              l.fillRect(x + f * dx - (f < 0 ? 0 : 0), y + dy, 1, 1);
            }
            foreach (var dx in new double[] { -2, 0, 2 }) P(dx, 0, C[0]);   // the body: yellow (or red) bands…
            P(0, -1, C[2]); P(0, 1, C[0]);
            foreach (var dx in new double[] { -1, 1 }) { P(dx, -1, C[1]); P(dx, 0, C[1]); P(dx, 1, C[1]); }   // …between black ones
            P(3, 0, C[1]); P(3, -1, C[1]);   // the head
            P(-3, 0, evo && fly ? C[2] : "#5a4a30");   // the sting
            l.fillStyle = "rgba(235,245,255,0.9)";   // the wings, a blur of up and down
            if (T(wing)) { l.fillRect(x + f * -1 - (f < 0 ? 1 : 0), y - 3, 2, 2); }
            else { l.fillRect(x + f * -1 - (f < 0 ? 1 : 0), y - 2, 2, 1); l.fillRect(x + f * -2 - (f < 0 ? 1 : 0), y - 2, 1, 1); }
          }
        } }

        // Кристальная призма: the crystal turns over the hero's head; a beam is a soft glow down its length with a crisp
        // body and a white core, a flare at the crystal and a spark at the tip. The rainbow one shifts hue along the beam
        for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (WEAPONS[w.id].kind == "prism" && !double.IsNaN(w.px) && !s.over) {
          var rb = !!T(w.st.ring); var ox = X(w.px); var oy = Y(w.py); var dur = w.st.dur; var L = (Or(w.L, w.st.len * s.stats.area)) * PPU;
          double bw = Max(2, Min(5, Round(w.st.width * s.stats.area * PPU * 0.3)));
          Func<double, double> hue = i => Floor((i * 3 + s.t * 500) / 30) % 12 * 30;   // twelve bands, so the glows stay cached
          // one ray from (x0, y0) along angle a, from i0 to n px out (hues counted on from `h0`, so a split ray carries on the colours)
          void ray(double x0, double y0, double a, double i0, double n, double k, double wd0, double h0)
          {
            double c = Cos(a); double sn = Sin(a);
            l.globalCompositeOperation = "lighter";
            for (double i = i0 + 3; i < n; i += 9) glow(x0 + c * i, y0 + sn * i, w.st.width * PPU * 0.9 + 4, rb ? ("hsla(" + JsNum.ToString((hue(i + h0))) + ",90%,60%,A)") : "rgba(120,220,255,A)", 0.32 * k);
            glow(x0 + c * n, y0 + sn * n, 9, "rgba(255,255,255,A)", 0.5 * k);
            l.globalCompositeOperation = "source-over";
            l.globalAlpha = k;
            for (double i = i0; i <= n; i++) {   // the body, pixel by pixel, a touch thinner towards the tip
              double x = Round(x0 + c * i); double y = Round(y0 + sn * i); var wd = i > n * 0.8 ? wd0 - 1 : wd0;
              l.fillStyle = rb ? ("hsl(" + JsNum.ToString((hue(i + h0))) + ",95%,70%)") : "#7fe0ff";
              l.fillRect(x - (ToInt32(wd) >> 1), y - (ToInt32(wd) >> 1), wd, wd);
            }
            l.fillStyle = "#ffffff";
            for (double i = i0; i <= n; i++) l.fillRect(Round(x0 + c * i), Round(y0 + sn * i), 1, 1);
            l.globalAlpha = 1;
          }
          for (var (l_b, i_b) = ((w.beams ?? new List<WeaponBeam>()), 0); i_b < l_b.Count; i_b++) { var b = l_b[i_b];
            var k = b.t <= dur ? 1 : Max(0, 1 - (b.t - dur) / 0.14); double n = Round(L);
            ray(ox, oy, b.a, 3, n, k, bw, 0);
            if (w.fork) {   // Огранщица: half way out the beam splits in three, a bright knot where it breaks
              double at = Round(n * PRISM.fork.at); var tx = ox + Cos(b.a) * at; var ty = oy + Sin(b.a) * at; var m = n - at;
              foreach (var sg in new double[] { -1, 1 }) ray(tx, ty, b.a + sg * PRISM.fork.a, 1, m, k, Max(2, bw - 1), at);
              l.globalCompositeOperation = "lighter"; glow(tx, ty, 12, rb ? "rgba(255,230,255,A)" : "rgba(200,250,255,A)", 0.7 * k); l.globalCompositeOperation = "source-over";
              l.fillStyle = "#ffffff"; l.globalAlpha = k; l.fillRect(Round(tx) - 1, Round(ty) - 1, 3, 3); l.globalAlpha = 1;
            }
          }
          double fl = 0; for (var (l_b, i_b) = (w.beams ?? new List<WeaponBeam>(), 0); i_b < l_b.Count; i_b++) { var b = l_b[i_b]; fl = Max(fl, b.t <= dur ? 1 : 1 - (b.t - dur) / 0.14); }   // one flare at the crystal, however many beams
          if (fl > 0) { l.globalCompositeOperation = "lighter"; glow(ox, oy, 16, rb ? "rgba(255,230,255,A)" : "rgba(190,245,255,A)", 0.6 * fl); l.globalCompositeOperation = "source-over"; }
          spr(rb ? "prismRainbow" : "prism", Floor(s.t * 8), ox, oy + Round(Sin(s.t * 3) * 1.5));
        } }

        // Фонарь душ: the lantern hangs over the hero's back shoulder, swaying a little, its glow growing with the souls it
        // holds; the souls circle it as pale motes. Brass and a deeper blue for Негасимый фонарь
        for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (WEAPONS[w.id].kind == "souls" && !double.IsNaN(w.lx) && !s.over) {
          var evo = !!T(w.st.burn); var n = Or(w.souls, 0); var ox = X(w.lx); var oy = Y(w.ly) + Round(Sin(s.t * 2.6) * 1.2);
          var sinceShot = w.st.cd * s.stats.cd - w.cd; var flare = sinceShot >= 0 ? Max(0, 1 - sinceShot / 0.3) : 0;   // just after a volley
          l.globalCompositeOperation = "lighter";
          glow(ox, oy, 9 + Min(10, n) * 0.9 + flare * 6, evo ? "rgba(90,120,255,A)" : "rgba(110,200,255,A)", 0.28 + Min(10, n) * 0.025 + flare * 0.4);
          for (int i = 0; i < n; i++) {   // the souls it holds, round it
            var a = s.t * 2.4 + i / n * PI * 2; double mx = Round(ox + Cos(a) * 8); double my = Round(oy + 1 + Sin(a) * 5);
            l.globalAlpha = 0.65 + 0.35 * Sin(s.t * 9 + i * 1.7);
            l.fillStyle = evo ? "#6f8cff" : "#7fd0ff"; l.fillRect(mx - 1, my, 2, 2);
            l.fillStyle = "#ffffff"; l.fillRect(mx, my, 1, 1);
          }
          l.globalAlpha = 1; l.globalCompositeOperation = "source-over";
          spr(evo ? "soulLampFire" : "soulLamp", Floor(s.t * 7), ox, oy);
        } }

        }
        static void drawShots(Game s)
        {
        // projectiles
        l.globalCompositeOperation = "lighter";
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "soul") glow(X(p.x), Y(p.y), T(p.burn) ? 11 : 9, T(p.burn) ? "rgba(80,120,255,A)" : "rgba(110,200,255,A)", 0.5 * Min(1, p.life / 0.3)); }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "whirl") glow(X(p.x), Y(p.y), 12, "rgba(200,220,255,A)", 0.35); }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.lag) {   // Вязкая элита: a shot crawling through the thick time: an amber glow, and the
          var sp = Or(Hypot(p.vx, p.vy), 1); var ux = p.vx / sp; var uy = p.vy / sp; var x = X(p.x); var y = Y(p.y);   // echoes it leaves behind
          glow(x, y, 12, "rgba(255,200,110,A)", 0.6);
          l.lineWidth = 1; l.globalCompositeOperation = "source-over";
          for (int j = 1; j <= 3; j++) {
            l.strokeStyle = ("rgba(255,214,130," + ((0.8 - j * 0.18).toFixed(2)) + ")");
            l.beginPath(); l.arc(Round(x - ux * j * 6) + 0.5, Round(y - uy * j * 6) + 0.5, 4 - j * 0.7, 0, PI * 2); l.stroke();
          }
          l.globalCompositeOperation = "lighter";
        } }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "sickle") glow(X(p.x), Y(p.y), p.big ? 15 : 10, p.big ? "rgba(170,140,255,A)" : "rgba(205,220,255,A)", 0.4); }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "auger" && p.st == "bore") {   // Гномий бурав: the hole it bores glows hotter as it spins up
            var k = (Min(p.top, 1 + p.ramp * p.spun) - 1) / Max(1, p.top - 1);
            if (k > 0.02) glow(X(p.x), Y(p.y), 5 + k * 7, p.gold ? "rgba(140,210,255,A)" : "rgba(255,140,60,A)", 0.2 + 0.45 * k);
          } }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "stone" && p.lucky) glow(X(p.x), Y(p.y), 9, "rgba(150,240,120,A)", 0.45); }   // Счастливый камень
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "disc")   // Зеркальный диск: a warm gleam round it, brighter as it glances off an edge
          glow(X(p.x), Y(p.y), (p.pearl ? 14 : p.big ? 12 : 10) + (p.edge > 0 ? Min(6, p.glances) : 0), p.edge > 0 && p.glances >= 3 ? "rgba(255,170,90,A)" : p.pearl ? "rgba(255,215,245,A)" : "rgba(255,236,190,A)", (0.3 + (p.flash > 0 ? 0.25 : 0)) * Min(1, p.life / DISC.fade)); }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "spear") {   // an ice spear sheds rime behind it: a fading streak and a few glinting flakes
          glow(X(p.x), Y(p.y), p.size > 1.2 ? 12 : 9, "rgba(140,215,255,A)", 0.45);
          var v = Or(Hypot(p.vx, p.vy), 1); var nx = -p.vy / v; var ny = p.vx / v; var big = p.size > 1.2;
          for (int k = 1; k <= 4; k++) {
            l.fillStyle = ("rgba(" + (k < 3 ? "225,245,255" : "150,210,255") + "," + ((0.55 - k * 0.11).toFixed(2)) + ")");
            var w = big && k < 3 ? 3 : 2;
            l.fillRect(Round(X(p.x - p.vx * 0.011 * (k + 1))) - (w >> 1), Round(Y(p.y - p.vy * 0.011 * (k + 1))) - (w >> 1), w, w);
          }
          for (int k = 0; k < (big ? 3 : 2); k++) {   // flakes fall off to the sides, each twinkling a moment, then left behind
            var ph = (s.t * 7 + k * 0.37 + p.x * 0.05) % 1; var back = 0.03 + ph * 0.06; var side = (hash(k, Floor(s.t * 7 + p.x * 0.05)) - 0.5) * 7;
            l.fillStyle = ("rgba(240,250,255," + ((0.85 * (1 - ph)).toFixed(2)) + ")");
            l.fillRect(Round(X(p.x - p.vx * back) + nx * side), Round(Y(p.y - p.vy * back) + ny * side * 0.7 + ph * 2), 1, 1);
          }
        } }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "dart") {   // a stone dart: a warm glint and a short streak of sparks behind it
          glow(X(p.x), Y(p.y), 6, p.gold ? "rgba(255,200,80,A)" : "rgba(255,130,60,A)", 0.4);
          for (int k = 1; k <= 3; k++) {
            l.fillStyle = p.gold ? ("rgba(255,214,110," + JsNum.ToString((0.5 - k * 0.13)) + ")") : ("rgba(255,150,80," + JsNum.ToString((0.45 - k * 0.12)) + ")");
            l.fillRect(Round(X(p.x - p.vx * 0.014 * k)) - 1, Round(Y(p.y - p.vy * 0.014 * k)) - 1, 2, 2);
          }
        } }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "crack") glow(X(p.x), Y(p.y) + 4, 12, "rgba(255,120,40,A)", 0.6 * Min(1, p.life / 0.15)); }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "shard") {   // Гранёный венец: a soft glow and a short glitter behind each shard
          var up = shardLift(p);
          glow(X(p.x), Y(p.y) - up, T(p.kid) ? 5 : 7, SHARD_GLOW[(int)p.tier], 0.45);
          for (int k = 1; k <= (T(p.kid) ? 2 : 3); k++) {
            l.fillStyle = SHARD_GLOW[(int)p.tier].Replace("A", (0.55 - k * 0.15).toFixed(2));
            l.fillRect(Round(X(p.x - p.vx * 0.014 * k)), Round(Y(p.y - p.vy * 0.014 * k)) - up, k > 2 ? 1 : 2, 1);
          }
        } }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "bolt") {
          glow(X(p.x), Y(p.y), p.star ? 11 : 9, p.star ? "rgba(255,200,80,A)" : "rgba(160,100,255,A)", 0.5);
          for (int k = 1; k <= 3; k++) {
            l.fillStyle = p.star ? ("rgba(255,220,120," + JsNum.ToString((0.55 - k * 0.13)) + ")") : ("rgba(185,140,255," + JsNum.ToString((0.5 - k * 0.13)) + ")");
            l.fillRect(Round(X(p.x - p.vx * 0.012 * k)) - 1, Round(Y(p.y - p.vy * 0.012 * k)) - 1, 3 - (k > 2 ? 1 : 0), 3 - (k > 2 ? 1 : 0));
          }
        } }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (T(p.tempered)) {   // Калёный наконечник: a shot that went on through a foe glows white-hot, hotter
          double n = Min(3, p.tempered); var v = Or(Hypot(p.vx, p.vy), 1); var ux = p.vx / v; var uy = p.vy / v; var x = X(p.x); var y = Y(p.y);   // each time,
          glow(x, y, 7 + n * 3, "rgba(255,150,50,A)", 0.45 + n * 0.15);   // with a long streak of embers behind it
          for (int k = 1; k <= 3 + n * 3; k++) {
            var w = (hash(k + Round(p.vx), Floor(s.t * 20)) - 0.5) * (1 + k * 0.25);
            l.fillStyle = k <= 2 ? ("rgba(255,244,200," + ((0.9 - k * 0.15).toFixed(2)) + ")") : ("rgba(255," + JsNum.ToString((Max(80, 200 - k * 12))) + ",50," + (Max(0.15, 0.85 - k * 0.06).toFixed(2)) + ")");
            var sz = k <= 3 ? 2 : 1;
            l.fillRect(Round(x - ux * k * 2.4 - uy * w) - (sz >> 1), Round(y - uy * k * 2.4 + ux * w) - (sz >> 1), sz, sz);
          }
        } }
        for (var (l_k, i_k) = (s.jolts, 0); i_k < l_k.Count; i_k++) { var k = l_k[i_k];   // Искра в склянке: a spark leaping from the fallen foe to the next one, glowing mint
          var o = k.o; double f = Min(1, k.t / CONFIG.hero.spill.fly); var x0 = X(k.x); var y0 = Y(k.y);
          k.hx = x0 + (X(o.x) - x0) * f; k.hy = y0 + (Y(o.y - o.r * 0.4) - y0) * f;
          glow(k.hx, k.hy, 8, "rgba(90,255,210,A)", 0.9);
        }
        l.globalCompositeOperation = "source-over";
        for (var (l_k, i_k) = (s.jolts, 0); i_k < l_k.Count; i_k++) { var k = l_k[i_k]; if (!double.IsNaN(k.hx)) {   // and the thread it draws behind it
          joltLine(X(k.x), Y(k.y), k.hx, k.hy, k.n, 0.9, true, Floor(s.t * 30));
          l.fillStyle = "#ffffff"; l.fillRect(Round(k.hx) - 1, Round(k.hy) - 1, 3, 3);
        } }
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
          if (p.kind == "bolt") spr(p.star ? "star" : "bolt", 0, X(p.x), Y(p.y));
          else if (p.kind == "soul") {   // Фонарь душ: a pale flame with a wavering tail back along its flight, a white heart
            var v = Or(Hypot(p.vx, p.vy), 1); var ux = p.vx / v; var uy = p.vy / v; var sx = X(p.x); var sy = Y(p.y); var C = T(p.burn) ? SOUL_FIRE : SOUL_FL; double fade = Min(1, p.life / 0.3);
            for (int k = 5; k >= 1; k--) {
              double wv = Sin(s.t * 20 + k * 1.3 + p.seed) * k * 0.35;
              l.globalAlpha = fade * (0.8 - k * 0.13); l.fillStyle = C[k > 3 ? 0 : 1];
              l.fillRect(Round(sx - ux * k * 2.2 - uy * wv) - (k < 3 ? 1 : 0), Round(sy - uy * k * 2.2 + ux * wv) - (k < 3 ? 1 : 0), k < 3 ? 2 : 1, k < 3 ? 2 : 1);
            }
            double hx = Round(sx); double hy = Round(sy);
            l.globalAlpha = fade; l.fillStyle = C[1]; l.fillRect(hx - 2, hy, 5, 1); l.fillRect(hx, hy - 2, 1, 5);   // a little cross of flame
            l.fillStyle = C[2]; l.fillRect(hx - 1, hy - 1, 3, 3);
            l.fillStyle = C[3]; l.fillRect(hx, hy, 1, 1); l.fillRect(Round(sx + ux * 2), Round(sy + uy * 2), 1, 1); l.globalAlpha = 1;
          }
          else if (p.kind == "shard") {   // a cut shard, point first, turned to where it flies (in sixteenth turns)
            var sp = SP["shard"][(int)p.tier + (T(p.kid) ? 3 : 0)]; double a = Round(Atan2(p.vy, p.vx) / (PI / 8)) * (PI / 8);
            l.save(); l.translate(X(p.x), Y(p.y) - shardLift(p)); l.rotate(a); l.drawImage(sp.n, -Floor((double)sp.w / 2), -Floor((double)sp.h / 2)); l.restore();
          }
          else if (p.kind == "dart") {   // a stone dart, turned to where it flies (in sixteenth turns)
            var sp = SP[p.gold ? "dartGold" : "dart"][0]; double a = Round(Atan2(p.vy, p.vx) / (PI / 8)) * (PI / 8);
            l.save(); l.translate(X(p.x), Y(p.y)); l.rotate(a); l.drawImage(sp.n, -Floor((double)sp.w / 2), -Floor((double)sp.h / 2)); l.restore();
          }
          else if (p.kind == "spear") {
            var sp = SP[p.size > 1.2 ? "spearBig" : "spear"][0]; double a = Round(Atan2(p.vy, p.vx) / (PI / 8)) * (PI / 8);
            l.save(); l.translate(X(p.x), Y(p.y)); l.rotate(a); l.drawImage(sp.n, -Floor((double)sp.w / 2), -Floor((double)sp.h / 2)); l.restore();
          }
          else if (p.kind == "crack") {   // Раскол земли: a fiery split runs along the ground behind the tip
            var ox = X(p.ox); var oy = Y(p.oy) + 4; var tx = X(p.x); var ty = Y(p.y) + 4; double len = Hypot(tx - ox, ty - oy); double n = Max(1, Round(len / 5));
            var nx = -(ty - oy) / (Or(len, 1)); var ny = (tx - ox) / (Or(len, 1)); double seed = ToInt32(Floor(p.ox * 31)) ^ ToInt32(Floor(p.vx));
            l.globalAlpha = Min(1, p.life / 0.15);
            var cool = 1 - p.life / p.maxLife;   // the split cools from the middle out
            foreach (var (col, wdt) in new (string, double)[] { ("#140c0a", 3), (cool < 0.55 ? "#ff7a24" : "#a8341a", 1) }) {
              l.strokeStyle = col; l.lineWidth = wdt; l.beginPath(); l.moveTo(ox + 0.5, oy + 0.5);
              for (int i = 1; i <= n; i++) { var q = i / n; var j = i < n ? (hash(i, seed) - 0.5) * 4 : 0; l.lineTo(Round(ox + (tx - ox) * q + nx * j) + 0.5, Round(oy + (ty - oy) * q + ny * j) + 0.5); }
              l.stroke();
            }
            l.fillStyle = "#ffe890"; l.fillRect(tx - 1, ty - 1, 2, 2);
            l.globalAlpha = 1;
          }
          else if (p.kind == "allyarrow") {   // Пленный стрелок's arrow: a pale shaft with a dark head and two fletchings, drawn along its flight
            var v = Or(Hypot(p.vx, p.vy), 1); var ux = p.vx / v; var uy = p.vy / v; var sx = X(p.x); var sy = Y(p.y);
            l.fillStyle = "#c8f0a0";   // a pale green streak behind, the colour of his ring, so his shots read apart from the foes'
            for (int k = 4; k <= 9; k++) { l.globalAlpha = 0.55 - k * 0.05; l.fillRect(Round(sx - ux * k), Round(sy - uy * k), 1, 1); }
            l.globalAlpha = 1; l.fillStyle = "#d8c49a";
            for (int k = -3; k <= 2; k++) l.fillRect(Round(sx + ux * k), Round(sy + uy * k), 1, 1);
            l.fillStyle = "#3a3e4a"; l.fillRect(Round(sx + ux * 3), Round(sy + uy * 3), 1, 1); l.fillRect(Round(sx + ux * 4), Round(sy + uy * 4), 1, 1);
            l.fillStyle = "#e8eef8"; foreach (var q in new double[] { -1, 1 }) l.fillRect(Round(sx - ux * 3 - uy * q), Round(sy - uy * 3 + ux * q), 1, 1);
          }
          else if (p.kind == "gale" && p.pearl) {   // Перламутровая раковина: the glanced shot flies back, a pearl with a shimmering trail
            var v = Or(Hypot(p.vx, p.vy), 1); double sx = Round(X(p.x)); double sy = Round(Y(p.y)); var PEARL = new List<string> { "#ffd6ec", "#d6f4ff", "#fff1c4" };
            for (int k = 1; k <= 4; k++) { l.globalAlpha = 0.75 - k * 0.15; l.fillStyle = PEARL[(int)((k + Floor(s.t * 12)) % 3)]; l.fillRect(Round(sx - p.vx / v * k * 2.5), Round(sy - p.vy / v * k * 2.5), 2, 2); }
            l.globalAlpha = 1; l.fillStyle = "#e8dcf0"; l.fillRect(sx - 1, sy - 1, 3, 3); l.fillStyle = "#ffffff"; l.fillRect(sx - 1, sy - 1, 1, 1);
            l.fillStyle = "#b8a8d0"; l.fillRect(sx + 1, sy + 1, 1, 1);
          }
          else if (p.kind == "gale") {   // Око бури: a blown shot thrown back at the foes, a pale gold spark with a streak of wind behind
            var v = Or(Hypot(p.vx, p.vy), 1); double sx = Round(X(p.x)); double sy = Round(Y(p.y));
            l.fillStyle = "#cfe6ff";
            for (int k = 1; k <= 3; k++) { l.globalAlpha = 0.6 - k * 0.15; l.fillRect(Round(sx - p.vx / v * k * 3), Round(sy - p.vy / v * k * 3), 2, 1); }
            l.globalAlpha = 1; l.fillStyle = "#ffd54a"; l.fillRect(sx - 1, sy - 1, 3, 3); l.fillStyle = "#ffffff"; l.fillRect(sx, sy, 1, 1);
          }
          else if (p.kind == "stone") {   // Праща: a pebble with a short fading tail back along its flight
            var sp = SP[p.lucky ? "pebbleLucky" : "pebble"][0]; var v = Or(Hypot(p.vx, p.vy), 1); var sx = X(p.x); var sy = Y(p.y);
            l.fillStyle = p.lucky ? "#9cf07a" : "#d8d0c0";
            for (int k = 1; k <= 3; k++) { l.globalAlpha = 0.5 - k * 0.13; l.fillRect(Round(sx - p.vx / v * k * 3) - 1, Round(sy - p.vy / v * k * 3) - 1, 2, 2); }
            l.globalAlpha = 1;
            l.drawImage(sp.n, Round(sx - (double)sp.w / 2), Round(sy - (double)sp.h / 2));
          }
          else if (p.kind == "auger") {   // Гномий бурав: point first, its thread turning as it flies (four frames), over a small
            // shadow, a few fading specks behind; flying home it turns its point to the hero. In a foe it sinks in to the collar
            // from where it went in, and chips and then sparks spray back out of the hole, more and hotter as it spins up, a
            // ring round the hole filling as it nears its top spin
            bool bore = p.st == "bore"; var fr = SP[p.gold ? "augerEver" : "auger"][(int)Floor(p.rot) & 3];
            var k = (Min(p.top, 1 + p.ramp * p.spun) - 1) / Max(1, p.top - 1);
            double a = Round(Atan2(p.uy, p.ux) / (PI / 8)) * (PI / 8), ca = Cos(a), sa = Sin(a);
            double ex = X(p.x), ey = Y(p.y), cx = Round(bore ? ex - ca * 3.5 : ex), cy = Round(bore ? ey - sa * 3.5 : ey);
            if (!bore) {
              shadow(cx, cy + 6, 6);
              for (int j = 1; j <= (p.st == "thru" ? 5 : 3); j++) {
                l.fillStyle = p.gold ? "rgba(180,225,255," + (0.6 - j * 0.1).toFixed(2) + ")" : "rgba(200,205,215," + (0.55 - j * 0.1).toFixed(2) + ")";
                l.fillRect(Round(cx - ca * (6 + j * 3)), Round(cy - sa * (6 + j * 3)), 1, 1);
              }
            }
            l.save(); l.translate(cx, cy); l.rotate(a); l.drawImage(fr.n, -8, -3); l.restore();
            if (bore) {
              double n = 2 + Round(k * 5), nx = -sa, ny = ca;
              for (int i = 0; i < n; i++) {
                var q = (s.t * 5 + i * 0.29 + (p.tid % 7) * 0.13) % 1; var side = (hash(i, Floor(s.t * 5 + i * 0.29 + (p.tid % 7) * 0.13)) - 0.5) * 2;
                bool hot = i % 2 == 1 || k > 0.6; var c = !hot ? "200,170,120" : p.gold ? "190,235,255" : k > 0.5 ? "255,236,150" : "255,160,70";
                l.fillStyle = "rgba(" + c + "," + (0.95 * (1 - q)).toFixed(2) + ")";
                l.fillRect(Round(ex - ca * (2 + q * 9) + nx * side * q * 7), Round(ey - sa * (2 + q * 9) + ny * side * q * 7 + q * q * 3), 1, 1);
              }
              if (k > 0.02) {
                l.strokeStyle = p.gold ? "rgba(170,225,255,0.85)" : "rgba(255,150,70,0.85)"; l.lineWidth = 1;
                l.beginPath(); l.arc(Round(ex) + 0.5, Round(ey) + 0.5, 5, -PI / 2, -PI / 2 + PI * 2 * k); l.stroke();
              }
            }
          }
          else if (p.kind == "tumble") {   // Перекати-поле: the bush hops along over its shadow, turning over in sixteenth turns as it
            // rolls (a frame for each size), a burr on its rim for each foe it took; dust kicks up behind where it lands
            var sp = SP[p.gold ? "tumblePale" : "tumble"]; double R = p.r * PPU; var fr = sp[(int)Max(0, Min(8, Round((R - 5) / 3)))];
            var v = Or(Hypot(p.vx, p.vy), 1); var ux = p.vx / v; var uy = p.vy / v; double hop = Round(Abs(Sin(p.age * 9 + p.seed * 6)) * (1.5 + R * 0.15));
            double sx = Round(X(p.x)); double gy = Round(Y(p.y) + R * 0.55); double cy = Round(Y(p.y) - R * 0.35) - hop;
            shadow(sx, gy, Max(4, Round(R * 1.5) - hop));
            for (int k = 1; k <= 3; k++) {   // the dust it raised
              var q = (p.age * 3 + k * 0.33) % 1;
              l.fillStyle = p.gold ? "rgba(255,226,160," + (0.45 * (1 - q)).toFixed(3) + ")" : "rgba(196,176,140," + (0.4 * (1 - q)).toFixed(3) + ")";
              l.fillRect(Round(sx - ux * (R * 0.8 + q * 10) - uy * (k - 2) * 3), Round(gy - 1 - uy * (R * 0.5 + q * 8) - q * 3), 2, 2);
            }
            double a = Round(p.rot / (PI / 8)) * (PI / 8);
            l.save(); l.translate(sx, cy); l.rotate(a); l.drawImage(fr.n, -Floor((double)fr.w / 2), -Floor((double)fr.h / 2)); l.restore();
            for (int k = 0; k < Min(p.n, 12); k++) {   // the burrs turn with it
              var b = a + hash(k, Floor(p.seed * 1e4)) * PI * 2; double bx = Round(sx + Cos(b) * R * 0.8); double by = Round(cy + Sin(b) * R * 0.8);
              l.fillStyle = "#22300e"; l.fillRect(bx - 1, by, 2, 1); l.fillStyle = "#6a8a2e"; l.fillRect(bx - 1, by - 1, 1, 1);
            }
          }
          else if (p.kind == "disc") {   // Зеркальный диск: the glint turns an eighth a frame as it spins, two fading copies behind it,
            // a white flash as it glances off an edge, and it dims away at the end of its flight
            var sp = SP[p.pearl ? "discPearl" : p.big ? "discBig" : "disc"]; var fr = sp[((Floor(p.rot / (PI / 4)) % 4) + 4) % 4];
            var sx = X(p.x); var sy = Y(p.y); double fade = Min(1, p.life / DISC.fade);
            for (int k = 2; k >= 1; k--) {
              l.globalAlpha = (k == 1 ? 0.35 : 0.15) * fade;
              l.drawImage(fr.n, Round(sx - p.vx * 0.01 * k * PPU - (double)fr.w / 2), Round(sy - p.vy * 0.01 * k * PPU - (double)fr.h / 2));
            }
            l.globalAlpha = fade; l.drawImage(p.flash > 0.1 ? fr.wn : fr.n, Round(sx - (double)fr.w / 2), Round(sy - (double)fr.h / 2)); l.globalAlpha = 1;
            if (p.edge > 0 && p.glances > 0) {   // Скоморох: a bead of fire circles the disc for each glance it has taken, gold, then
              // orange, then red-hot, so a throw that has gathered its damage is seen coming
              double n = Min(6, p.glances); var R = (double)fr.w / 2 + 4; var dir = p.spin < 0 ? -1 : 1; var C = n < 3 ? new[] { "#ffe27a", "#fff6d0" } : n < 5 ? new[] { "#ff9a3a", "#ffd890" } : new[] { "#ff4a2a", "#ffc080" };
              for (int k = 0; k < n; k++) {
                var a = s.t * 9 * dir + k / n * PI * 2; double bx = Round(sx + Cos(a) * R); double by = Round(sy + Sin(a) * R * 0.8);
                for (int j = 1; j <= 2; j++) {   // its trail along the circle
                  var b = a - dir * j * 0.32; l.globalAlpha = fade * (0.55 - j * 0.2); l.fillStyle = C[0];
                  l.fillRect(Round(sx + Cos(b) * R), Round(sy + Sin(b) * R * 0.8), 1, 1);
                }
                l.globalAlpha = fade; l.fillStyle = "#2a1008"; l.fillRect(bx - 1, by, 2, 1);
                l.fillStyle = C[0]; l.fillRect(bx - 1, by - 1, 2, 2); l.fillStyle = C[1]; l.fillRect(bx - 1, by - 1, 1, 1);
              }
              l.globalAlpha = 1;
            }
          }
          else if (p.kind == "sickle") {   // spins in eighth turns, like the axes
            var sk = SP[p.big ? "sickleBig" : "sickle"][0];
            whirled(X(p.x), Y(p.y), p, sk.n, sk.w, sk.h);
          }
          else if (p.kind == "axe" || p.kind == "whirl") {
            var sa = SP["axe"][0];
            whirled(X(p.x), Y(p.y), p, p.vx < 0 ? sa.f : sa.n, sa.w, sa.h);
          }
        }

        drawVines(s, X, Y);   // Жадная лоза, over the crowd it holds, under the night
        drawRavens(s, X, Y);   // Чёрный ворон, over the crowd, under the night
        if (!s.over && !(s.shaft != null && T(s.shaft.ride))) drawGusli(s, X, Y);   // Гусли-самогуды
        if (T(s.gusN)) gusliSmoke(s, X, Y);
        if (T(s.snakeN) && !s.over && !(s.shaft != null && T(s.shaft.ride))) snakeFore(s, X, Y);   // Золотой полоз
        if (T(s.kubarN) && !s.over && !(s.shaft != null && T(s.shaft.ride))) kubarFore(s, X, Y);   // Кубарь
        if (s.grdSeq > 0 && !s.over && !(s.shaft != null && T(s.shaft.ride))) grdAir(s, X, Y);   // Городки
        if (!s.over) uhvPips(s, X, Y);   // Ухват
        if (!s.over && !(s.shaft != null && T(s.shaft.ride))) bowAir(s, X, Y);   // Тугой лук
        if (s.domLaid > 0 && !s.over && !(s.shaft != null && T(s.shaft.ride))) dominoFx(s, X, Y);   // Каменное домино
        if (T(s.clackN)) clackFx(s, X, Y);   // Игрушечник
        if (T(s.goatN) || T(s.mitN) || T(s.kolN)) goatAir(s, X, Y);   // Коза-дереза; Рукавичка: those shaken out of it fly the same way
        if (s.bayun != null) bynAir(s, X, Y);   // Кот учёный
        if (s.pave != null) pavAir(s, X, Y);   // Китоврас
        if (s.kol != null) kolAir(s, X, Y);   // Колобок
        if (s.stats.rod > 0 || s.rod != null) rodAir(s, X, Y);   // Удочка
        if (s.div != null) divAir(s, X, Y);   // Птичница
        if (s.scp != null) scpAir(s, X, Y);   // Пострел
        if (s.lsh != null) lshAir(s, X, Y);   // Леший
        if (s.crk != null) crkAir(s, X, Y);   // Горшеня
        if (T(s.combN)) combFore(s, X, Y);   // Гребень Яги
        if (T(s.clewN)) clewFx(s, X, Y);   // Клубок-путеводник
        if (T(s.mitN)) mitFx(s, X, Y);   // Рукавичка
        if (T(s.seaN)) seaAir(s, X, Y);   // Море в бутылке
        if (T(s.uzdN)) uzdAir(s, X, Y);   // Уздечка
        if (T(s.zhmN)) { if (s.zhm != null) zhmHushed(s, X, Y); zhmAir(s, X, Y); }   // Платок для жмурок
        if (T(s.molN)) molAir(s, X, Y);   // Молодильное яблоко
        if (s.pyt != null) pytAir(s, X, Y);   // Неразменный пятак
        if (T(s.pytN)) pytFx(s, X, Y);
        if (s.stats.clack > 0 && !s.over && !(s.shaft != null && T(s.shaft.ride))) clackToy(s, X, Y);
        if (s.stats.goat > 0 && !s.over && !(s.shaft != null && T(s.shaft.ride))) goatBells(s, X, Y);
        if (!s.over && !(s.shaft != null && T(s.shaft.ride))) drawLuch(s, X, Y);   // Лучина
        if (T(s.beadN)) foreach (var f in s.fx) beadFx(s, f, X, Y);   // Стеклянные бусы
        foreach (var k in s.laps) lapAir(s, k, X, Y);   // Элита с лаптой
        if (T(s.blnN)) foreach (var e in s.enemies) if (!e.dead && (e.blnSt == "ball" || e.blnSt == "aim")) blnArrows(s, e, X, Y);
        if (T(s.blnN)) foreach (var f in s.fx) if (f.type == "blnkick" || f.type == "blnbang") blnFx(f, X, Y);   // Надутая элита
        if (T(s.thbN)) foreach (var f in s.fx) if (f.type.StartsWith("thb", StringComparison.Ordinal)) thbFx(s, f, X, Y);   // Элита-напёрсточница
        if (T(s.brsN)) brsAir(s, X, Y);   // Элита-рисовальщица
        if (T(s.wepN)) wepAir(s, X, Y);   // Элита-несмеяна
        if (T(s.gspN)) gspAir(s, X, Y);   // Элита-сплетница
        if (T(s.phoN)) phoAir(s, X, Y);   // Элита-светописец
        if (T(s.skpN)) { foreach (var e in s.enemies) if (T(e.skpSt) && !e.dead) skpAir(s, e, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("skp", StringComparison.Ordinal)) skpFx(s, f, X, Y); }   // Элита со скакалкой
        if (T(s.stlN)) foreach (var f in s.fx) if (f.type.StartsWith("stl", StringComparison.Ordinal)) stlFx(s, f, X, Y);   // Элита на ходулях
        if (T(s.mntN)) { foreach (var e in s.enemies) if (!e.dead && T(e.mntSt)) mntOver(s, e, X, Y); foreach (var f in s.fx) if (f.type == "mntslip" || f.type == "mntpull" || f.type == "mntdrop") mntFx(f, X, Y); }   // Элита в мантии
        if (T(s.lapN)) foreach (var f in s.fx) if (f.type.StartsWith("lap", StringComparison.Ordinal)) lapFx(f, X, Y);
        if (T(s.dorN)) foreach (var f in s.fx) doorFx(s, f, X, Y);   // Элита-привратница
        if (T(s.yawnW)) foreach (var f in s.fx) if (f.type == "yawnpuff" || f.type == "napwake" || f.type == "napoff" || f.type == "dreamed") yawnFx(s, f, X, Y);   // Сон-трава
        if (T(s.gildN)) foreach (var f in s.fx) if (f.type.StartsWith("gild", StringComparison.Ordinal)) gildFx(s, f, X, Y);   // Змеёвка
        if (T(s.taleN) && !s.over) drawTale(s, X, Y);   // Сказочница
        drawKites(s, X, Y);   // Воздушный змей, over the crowd too
        if (s.bubbles.Count > 0 || s.bubbleCaught > 0) drawBubbles(s, X, Y);   // Зачарованные пузыри, over the crowd
        if (s.lassoCaught > 0) drawLassos(s, X, Y);   // Аркан: the ropes, over the crowd
        if (s.stasisT > 0) drawStasis(s, X, Y);   // Застывший миг

        if (G.look.mist) drawMist(s.t, camX, camY);
        if (T(s.murk)) drawMurk(s, X, Y, camX, camY);
        if (opt.life && T(G.look.ambient)) drawAmbient(G.look.ambient, s.t, camX, camY);

        }
        static void drawNight(Game s)
        {
        if (s.lshade != null) longshadeLight(s);   // Долгая тень: the low sun from the west
        // time of day: golden hour for two minutes before dusk, then night falls over four minutes
        // (deeper when the Dusk Lord comes); beating him brings dawn back. Enemy orbs stay bright on top.
        {
          var mins = s.t / 60; var lateFrom = CONFIG.late.from; var look = G.look;
          if (s.won && !s.endless) { if (double.IsNaN(dawnAt)) dawnAt = now; } else dawnAt = double.NaN;
          var dawn = double.IsNaN(dawnAt) ? 1 : Max(0, 1 - (now - dawnAt) / 1.5);
          var moonless = chMod(s, "dark", 0, Max) > 0;   // «Безлунье»: night from the first minute
          var nightK = (moonless ? 1 : Max(0, Min(1, (mins - lateFrom) / 4))) * dawn;
          double goldK = Max(0, Min(1, (mins - lateFrom + 2) / 2)) * (1 - nightK) * dawn;
          if (goldK > 0) {
            l.globalCompositeOperation = "soft-light";
            l.fillStyle = ("rgba(" + (look.sunset) + "," + ((goldK * 0.75).toFixed(3)) + ")"); l.fillRect(0, 0, W, H);
            l.globalCompositeOperation = "source-over";
          }
          // Вечная ночь: the night turns crimson over a few seconds and stays a little deeper
          var red = s.endless ? Min(1, (s.t - s.endlessFrom) / 3) : 0;
          var darkA = nightK * (s.finale ? 0.54 : 0.46) + red * 0.04;
          if (red > 0) {   // a blood-red cast over everything, the lit circles included
            l.globalCompositeOperation = "soft-light";
            l.fillStyle = ("rgba(255,40,70," + ((red * 0.3).toFixed(3)) + ")"); l.fillRect(0, 0, W, H);
            l.globalCompositeOperation = "source-over";
          }
          if (darkA > 0.01) {
            var d = dctx;
            d.globalCompositeOperation = "copy"; d.globalAlpha = 1;
            var nc = T(red) ? crimsonNight(look.night, red) : look.night;
            d.fillStyle = ("rgba(" + (nc) + "," + (darkA.toFixed(3)) + ")"); d.fillRect(0, 0, W, H);
            d.globalCompositeOperation = "destination-out";
            double budget = 90;                                                     // caps the cost in a crowded late game
            void light(double x, double y, double r, double a)
            {
              r = Max(4, Round(r / 2) * 2);
              if (budget <= 0 || a <= 0 || x < -r || y < -r || x > W + r || y > H + r) return;
              budget--; d.globalAlpha = Min(1, a);
              d.drawImage(lightSprite(r), Round(x) - r, Round(y) - r);
            };
            var hx = X(h.x); var hy = Y(h.y) + 4;
            light(hx, hy, 80 + (Floor(now * 7) % 3) * 2, 1);                    // the hero's own torch
            for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w];
              var k = Or(WEAPONS[w.id].kind, w.id);
              if (k == "aura" && T(w.radius)) light(hx, hy + 2, w.radius * PPU + 14, 0.85);
              if (k == "orbit") for (var (l_b, i_b) = (w.blades, 0); i_b < l_b.Count; i_b++) { var b = l_b[i_b]; light(X(b.x), Y(b.y), 10, 0.4); }
              if (k == "thread" && T(w.pegs)) for (var (l_p, i_p) = (w.pegs, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; light(X(p.x), Y(p.y) - 3, 10, 0.3); }   // Серебряная нить: each peg glints in the dark
              if (k == "flail" && T(w.balls) && w.rage > 0) for (var (l_b, i_b) = (w.balls, 0); i_b < l_b.Count; i_b++) { var b = l_b[i_b]; light(X(b.x), Y(b.y) - 5, 16, 0.6); }
              if (k == "vine" && T(w.vines)) for (var (l_v, i_v) = (w.vines, 0); i_v < l_v.Count; i_v++) { var v = l_v[i_v]; if (T(v.id) && v.k >= 1) light(X(v.x), Y(v.y) + 2, 12, s.t - (Nz(v.sipT, -9)) < 0.35 ? 0.45 : 0.2); }   // a held foe stays in sight   // Цепь возмездия's balls glow red-hot in their rage
              if (k == "prism" && !double.IsNaN(w.px)) {   // the crystal glimmers; a beam lights the ground along its length
                light(X(w.px), Y(w.py), 14, 0.5);
                for (var (l_b, i_b) = ((w.beams ?? new List<WeaponBeam>()), 0); i_b < l_b.Count; i_b++) { var b = l_b[i_b];
                  var L = (Or(w.L, w.st.len * s.stats.area)) * PPU; var q = b.done ? 0.5 : 0.9;
                  for (int i = 18; i < L; i += 26) light(X(w.px) + Cos(b.a) * i, Y(w.py) + Sin(b.a) * i, 16, q);
                  if (w.fork) light(X(w.px) + Cos(b.a) * L * PRISM.fork.at, Y(w.py) + Sin(b.a) * L * PRISM.fork.at, 26, q);   // and where it splits
                }
              }
            }
            for (var (l_y, i_y) = (s.hazards, 0); i_y < l_y.Count; i_y++) { var z = l_y[i_y]; if (!z.dead && z.kind == "sun") light(X(z.x), Y(z.y), z.r * PPU + 14, z.@out >= 0 ? 0.4 : 0.85); }   // Солнцелов's spot: sunlight in the night
            for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z]; if (!z.dead && z.kind == "jet") { var JL = ENEMIES[z.by].jet.len; var jux = Cos(z.a); var juy = Sin(z.a); for (int i = 1; i <= 3; i++) light(X(z.x + jux * JL * i / 3.5), Y(z.y + juy * JL * i / 3.5), 22, 0.75); } }   // Горнодув's jet lights the night
            for (var (l_jz, i_jz) = (s.hazards, 0); i_jz < l_jz.Count; i_jz++) { var z = l_jz[i_jz]; if (!z.dead && T(z.kind) && z.kind != "meteor" && z.kind != "sun" && z.kind != "jet") light(X(z.x), Y(z.y), z.r * PPU + (z.kind == "ember" ? 8 : 2), z.kind == "ember" ? 0.7 : 0.3); }   // orbs glow on top anyway
            for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z]; if (!z.dead && z.kind == "meteor") { var q = 1 - z.t / z.life; light(X(z.x) - q * 60, Y(z.y) - q * 150, 26, 0.9); } }
            foreach (var m in s.helms) if (m.st != "rest") light(X(m.x), Y(m.y) - 3, m.st == "fly" ? 20 : 16, 0.6);   // the ember in a knight's helmet
            foreach (var p in s.leaves) light(X(p.x), Y(p.y) - 3, 26, 0.42 * Min(1, Min(p.t / 0.3, (CONFIG.hero.leaf.life - p.t) / 0.9)));   // Метельщица's smouldering leaves
            foreach (var p in s.stubs) if (CONFIG.hero.stub.life - p.t > 0.6) light(X(p.x), Y(p.y) - 6, 26, 0.55 * Min(1, p.t / 0.25));   // Свечница's candle stubs
            if (T(s.chalk)) light(X(s.chalk.x), Y(s.chalk.y) - 3, CONFIG.props.chalk.r * PPU + 4, 0.4 * Min(1, s.chalk.t / 0.5));   // Обережный мел: the four candles light the circle
            if (s.shaft != null && !s.shaft.end) foreach (var (x, y) in new[] { (s.shaft.ax, s.shaft.ay), (s.shaft.bx, s.shaft.by) }) light(X(x), Y(y) - 14, 22, 0.55 * Min(1, s.shaft.t / CONFIG.shaft.rise));   // Старая штольня: the miners' lanterns
            if (s.sundew != null) { var k = s.sundew; var H = dewHead(s, k, X, Y); var B = k.end == "bloom"; if (k.end != "wither") light(H.x, H.y, B ? 60 : 34, (B ? 0.85 : 0.55) * H.up * (B ? Max(0, 1 - k.endT / CONFIG.sundew.bloom) : 1)); }   // Росянка: the dew on it glimmers
            if (s.bkh != null) light(X(s.bkh.x), Y(s.bkh.y), CONFIG.barkhan.r * PPU * 1.25, 0.42 * bkhShow(s.bkh));   // Бархан: the pale sand shows in the dark
            if (s.sman != null && s.sman.st != "gone" && s.sman.st != "lost") { var k = s.sman; bool L = k.st == "man" && k.q >= 1; light(X(k.x) - (L ? k.face * 21 : 0), Y(k.y) - (L ? 28 : 12), L ? 58 : 24 + 10 * k.q, L ? 0.85 : 0.5); }   // Снеговик: snow shows in the dark, the big one's lantern lights the ground
            if (s.kch != null) { double hq = kchUp(s.kch); light(X(s.kch.x), Y(s.kch.y) - KCH_PIV, 80, 0.95 * hq); light(X(s.kch.x), Y(s.kch.y), 60, 0.9 * hq); if (Sim.kchOn(s)) light(X(s.hero.x), Y(s.hero.y) - s.kch.z * PPU, 40, 1); }   // Качели
            if (s.krv != null && !s.krv.eaten) { double kq = krvUp(s.krv); light(X(s.krv.x), Y(s.krv.y) - 4, 84, 0.95 * kq); if (Sim.krvIn(s)) foreach (var ke in s.enemies) if (!ke.dead && ke.lasso != null && ke.lasso.ph == "krv") light(X(ke.x), Y(ke.y), 26, 0.6); }   // Каравай
            if (s.trl != null) {   // Вагонетки: the lamps
              var tm = s.trl; var tc = CONFIG.trolley; double tq = trlUp(tm); light(X(tm.x + tc.lever), Y(tm.y) - 26, 46, 0.9 * tq); if (tm.k < tc.trains) for (int ti = 1; ti < 6; ti++) { var (tx, ty) = Sim.trlAt(tm, ti * 24, tm.side); light(X(tx), Y(ty), 30, (trlSeen(tm) ? 0.8 : 0.5) * tq); }
              if (tm.st == "go") for (int ti = 0; ti < 2; ti++) { var (tx, ty) = Sim.trlAt(tm, tm.head + (ti == 0 ? 26 : -20), tm.side); light(X(tx), Y(ty) - 8, 60, 0.95); } if (tm.tip != null) { var (tx, ty) = Sim.trlAt(tm, tm.tip.f, tm.side); light(X(tx), Y(ty) - 8, 46, 0.8 * tq); }
            }
            if (s.jst != null) { var jm = s.jst; double jq = jm.st == "gone" ? Max(0, 1 - jm.stT) : Min(1, jm.t); light(X(jm.hx), Y(jm.hy) - 20, 62, 0.95 * jq); if (jm.st != "win") { light(X(jm.kx), Y(jm.y - CONFIG.joust.lane) - 24, 62, 0.95 * jq); for (int jd = -1; jd <= 1; jd += 2) light(X(jm.x + jd * CONFIG.joust.half), Y(jm.y) - 34, 44, 0.8 * jstUp(jm)); light(X(jm.x), Y(jm.y) - 20, 50, 0.7 * jstUp(jm)); } }   // Призрачный турнир: ghosts shine, lamps at the flags
            if (s.krs != null) { var kr = s.krs; double kq = krsUp(kr); var (krx, kry) = Sim.krsSled(kr); light(X(kr.x), Y(kr.y) - 40, 70, 0.9 * kq); if (!krsGone(kr) || kr.st == "fly") light(X(krx), Y(kry) - 8, 40, 0.7 * kq); }   // Карусель на льду: the sun on the post, the sledge
            if (s.sph != null) sphLights(s, X, Y, light);   // Каменный сфинкс
            if (s.swnN > 0) swnLights(s, X, Y, light);   // Царевна-лягушка
            if (s.drake != null) { var k = s.drake; var C = CONFIG.drake; double q = Min(1, k.heat / C.need); if (k.st == "held") light(X(s.hero.x), Y(s.hero.y) - 27, 22 + 20 * q, 0.4 + 0.4 * q); else if (k.st == "fly") { light(X(k.x), Y(k.y) - 30, 30, 0.5); if (k.blow > 0) light(X(k.x) + Cos(k.a) * C.len * 0.6 * PPU, Y(k.y) + Sin(k.a) * C.len * 0.6 * PPU, 64, 0.85); } else if (k.st != "gone") light(X(k.x), Y(k.y) - 10, k.st == "hatch" ? 50 : 26, (k.st == "hatch" ? 0.85 : 0.6) * (k.st == "lost" ? Max(0, 1 - k.stT / C.fade) : 1)); }   // Драконье яйцо: it glimmers, the breath lights the ground
            if (s.organ != null) orgLights(s, X, Y, light);   // Хрустальный орган
            if (s.gate != null) gateLights(s, X, Y, light);   // Ворота заставы
            if (s.hut != null) hutLights(s, X, Y, light);   // Избушка на курьих ножках
            if (s.anv != null) anvLights(s, X, Y, light);   // Небесная кузня
            if (s.saw != null) sawLights(s, X, Y, light);   // Подкидная доска
            if (s.samovar != null && s.samovar.st != "gone") { var k = s.samovar; bool hot = k.st == "whistle" || k.st == "boil"; light(X(k.x), Y(k.y) - 14, hot ? 60 : 22 + k.fed * 5, hot ? 0.8 : 0.45 + 0.06 * k.fed); foreach (var c in k.cones) if (c.ft < 0 && k.st == "cold") light(X(c.x), Y(c.y) - 4, 12, 0.5); }   // Самовар: its fire, and a glint on each cone
            if (T(s.rick) && s.rick.lit && !T(s.rick.end)) light(X(s.rick.x), Y(s.rick.y) - 14, 56, 0.85);   // Скирда: the fire lights the field round it
            if (T(s.vein) && !s.vein.dead) light(X(s.vein.x), Y(s.vein.y) - 10, 30 + 12 * s.vein.left / CONFIG.vein.n, 0.55 * Min(1, s.vein.t / CONFIG.vein.rise));   // Самоцветная жила: its crystals glow in the dark
            if (s.caravan != null) { var v = s.caravan; var fd = v.end ? Max(0, 1 - v.endT / CONFIG.caravan.fade) : 1; foreach (var c in v.camels) light(X(c.x), Y(c.y) - 18, 30, 0.32 * fd); }   // Призрачный караван: the ghosts glow faintly
            if (T(s.spring)) { var w = springWarm(s.spring); if (w > 0) light(X(s.spring.x), Y(s.spring.y), CONFIG.hotspring.r * PPU + 6, 0.45 * w); }   // Горячий источник: the warm water glows in the dark
            if (T(s.heel)) light(X(s.heel.x), Y(s.heel.y), 20, 0.5);   // «Тень по пятам»: the shadow stands dark in a cold glow, seen coming at night too
            if (s.fliesT > 0) for (int i = 0; i < CONFIG.props.flies.n; i++) { var (x, y) = flyPos(s, i); light(X(x), Y(y), 20, 0.55 * Min(1, s.fliesT / 1.5)); }   // the fireflies light the dark round the hero
            for (int i = 0; i < glowSpots.Count; i += 3) light(glowSpots[i] - 1, glowSpots[i + 1], T(glowSpots[i + 2]) ? 26 : 18, T(glowSpots[i + 2]) ? 0.75 : 0.4);
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
              var ed = ENEMIES[e.type];
              if (e.boss) light(X(e.x), Y(e.y), ed.final ? 44 : 34, 0.5);
              else if (e.elite) light(X(e.x), Y(e.y), 20, 0.55);
              else if (ed.@float) light(X(e.x), Y(e.y), 16, 0.7);
              else if (T(ed.lamp)) {
                light(X(e.x), Y(e.y) + ed.lamp[1] + 4, 26, 0.75);   // a miner's lamp lights the dark around his head
                if (T(ed.watch) && T(e.state) && e.state != "leave" && !(e.restT > 0)) foreach (var q in new double[] { 0.3, 0.55, 0.8 })   // a sentry's light cone shows in the dark
                  light(X(e.x) + e.cdx * ed.watch.len * PPU * q, Y(e.y) + 6 + e.cdy * ed.watch.len * PPU * q, ed.watch.len * PPU * Tan(ed.watch.cone) * q + 6, 0.55);
              }
              else if (T(ed.song) && (e.state == "wake" || e.state == "sing")) {   // Поющий лик: its eyes, and its song along the ray
                light(X(e.x), Y(e.y), 20, 0.6);
                if (e.state == "sing") foreach (var q in new double[] { 0.35, 0.65, 0.9 }) light(X(e.x) + Cos(e.ang) * ed.song.len * PPU * q, Y(e.y) + 4 + Sin(e.ang) * ed.song.len * PPU * q, 14 + 10 * q, 0.6);
              }
              else if (T(ed.chain)) light(X(e.x), Y(e.y) - 1, e.head ? 16 : 9, e.head ? 0.6 : 0.3);   // Жильный многоног: its veins glow in the dark, the head's eyes most
              else if (T(ed.sting) && e.state == "sting") light(X(e.stx), Y(e.sty) + 4, 22, 0.6);   // the mark on the sand shows in the dark
              else if (T(ed.eat) && e.belly > 0) light(X(e.x), Y(e.y) - 4, Min(30, 12 + e.belly), 0.6);   // and a full sac lights the dark round him
              else if (T(ed.egg)) { var k = Max(0, 1 - e.hatchT / ed.egg.hatch); light(X(e.x), Y(e.y), 12 + 10 * k, 0.4 + 0.4 * k); }   // Жаркое яйцо glows in the dark, hotter near hatching
              else if (T(ed.stove)) stoveLights(e, X, Y, light);   // Печь-погорелица: her eyes and her mouth, and the way the draught runs
              else if (T(ed.jinn)) light(X(e.x), Y(e.y) - (T(e.jin) ? 12 : 2), T(e.jin) ? 40 : 22, T(e.jin) ? 0.75 : 0.6);   // Джинн
              else if (T(ed.flax)) light(X(e.x), Y(e.y) - 22, 46, 0.85);   // Полудница in a rage
              else if (T(ed.knife)) light(X(e.x), Y(e.y) - 3, T(e.vlk) ? 24 : 15, T(e.vlk) ? 0.6 : 0.4);   // Волкодлак: his eyes
              else if (T(ed.hose)) light(X(e.x), Y(e.y) - 10, 24, 0.6);   // Костяной пожарный
              else if (T(ed.wrap)) light(X(e.x), Y(e.y) - 10, 24, 0.6);   // Мумия-размотайка
              else if (T(ed.rink)) light(X(e.x), Y(e.y) - 8, e.state == "ermcut" ? 36 : 24, 0.6);   // Горностай-фигурист
              else if (T(ed.whistle)) light(X(e.x), Y(e.y) - (T(e.state) && e.state != "rakback" ? 22 : 6), T(e.state) ? 40 : 24, T(e.state) ? 0.8 : 0.5);   // Рак-свистун
              else if (T(ed.lace)) light(X(e.x), Y(e.y) - 4, T(e.state) ? 34 : 24, T(e.state) ? 0.7 : 0.5);   // Кружевница
              else if (T(ed.lode)) light(X(e.x), Y(e.y) - 14, e.state == "lodbare" ? 20 : T(e.state) ? 40 : 24, T(e.state) ? 0.75 : 0.5);   // Железняк
              else if (T(ed.mime) && (e.state == "mime" || e.state == "mimebow")) {   // Передразница: the crystal glows, and the line
                light(X(e.x), Y(e.y), 26, 0.7);
                double off = (h.x - e.mx) * e.mnx + (h.y - e.my) * e.mny; for (double u = -46; u <= 46; u += 23) light(X(h.x - off * e.mnx - e.mny * u), Y(h.y - off * e.mny + e.mnx * u) + 10, 16, 0.5);
              }
              else if (T(ed.rank) && (e.state == "rankset" || e.state == "rankrun")) {   // Каменная тура: her slits, and the squares ahead of her
                double left = e.lineL - ((e.x - e.lineX) * e.cdx + (e.y - e.lineY) * e.cdy);
                light(X(e.x), Y(e.y) - 4, 18, 0.6);
                for (double u = 20; u < left + e.r; u += 24) light(X(e.x + e.cdx * u), Y(e.y + e.cdy * u) + 10, 26, 0.45);
              }
              else if (T(ed.lay)) light(X(e.x), Y(e.y) + 2, 16, e.state == "squat" ? 0.7 : 0.45);   // and so does a brooder's craw
              else if (T(ed.blast)) light(X(e.x), Y(e.y), e.state == "swell" ? 30 : 12, e.state == "swell" ? 0.85 : 0.35);   // a bloater's cracked belly
            }
            if (T(s.funnel) && s.funnel.t > CONFIG.funnel.warn * 0.5) light(X(s.funnel.x), Y(s.funnel.y), CONFIG.funnel.r * PPU * 0.75, 0.35);   // pale running sand shows in the dark
            if (T(s.watch) && s.watch.end != "out") light(X(s.watch.x), Y(s.watch.y) - 10, T(s.watch.end) ? 90 * (1 - s.watch.endT / CONFIG.watch.fade) : 40 + 40 * s.watch.hp / CONFIG.watch.hp, T(s.watch.end) ? 1 : 0.8);   // the watch fire lights the ruins round it
            foreach (var p in s.lods) if (p.st != "worn" && p.st != "gone") light(X(p.x), Y(p.y), p.st == "lie" ? 13 : 20, p.st == "lie" ? 0.5 : 0.75);   // Железняк: the iron, and the lanes' far ends
            foreach (var p in s.lacs) if (p.st == "on") foreach (double u in LAC_LIT) light(X(p.x0 + (p.x1 - p.x0) * u), Y(p.y0 + (p.y1 - p.y0) * u) - 10, 17, 0.45);   // Кружевница: the threads catch what light there is
            foreach (var e in s.enemies) if (e.lasso != null && e.lasso.ph == "lac" && !e.dead) light(X(e.lasso.x1), Y(e.lasso.y1), 26, 0.7);
            foreach (var p in s.lods) if (p.st == "aim") light(X(p.x1), Y(p.y1), 20, 0.6);
            if (s.flax != null) flxLights(s, X, Y, light);   // Полудница
            if (s.jins.Count > 0) jinLights(s, X, Y, light);   // Джинн
            if (s.knives.Count > 0) vlkLights(s, X, Y, light);   // Волкодлак: the knife in the stump, or on its way; the one who lies
            foreach (var p in s.stoveAir) { double q = Min(1, p.t / p.life); light(X(p.x0 + (p.x - p.x0) * q), Y(p.y0 + (p.y - p.y0) * q) - Sin(q * PI) * 30, 18, 0.7); if (p.k == "coal") light(X(p.x), Y(p.y) + 8, 20, 0.6); }   // Печь-погорелица: coals and loaves on their way
            if (s.grief != null && s.grief.st != "neck" && !s.over) light(X(s.grief.x), Y(s.grief.y), 30, 0.6);   // «Горе верёвочкой»
            if (s.apart != null && !s.over) apartLights(s, X, Y, light);   // «Душа нараспашку»
            if (T(s.oddN)) oddLights(s, X, Y, light);   // «Чёт и нечет»
            if (s.giant != null) giantLights(s, X, Y, light);   // «Спящий великан»
            if (s.belt != null && s.belt.st == "lie") light(X(s.belt.x), Y(s.belt.y), 46, 0.8);   // «Дырявый пояс»: the weapon gleams in the dark
            if (s.stare != null) { double o = stareOpen(s.stare), R = CONFIG.stare.r * PPU; for (int i = -1; i <= 1; i++) light(X(s.stare.x) + i * R * 0.5, Y(s.stare.y), (i != 0 ? 40 : 66) * (0.4 + 0.6 * o), (s.stare.st == "look" ? 0.75 : 0.5) * Min(1, o * 2)); }   // «Око сумрака» glows
            if (s.place != null) light(X(s.place.x), Y(s.place.y), CONFIG.omen.place.r * PPU * 1.3, (s.placeIn ? 0.6 : 0.45) * Max(0, Min(1, s.place.t / 0.6, (CONFIG.omen.place.life - s.place.t) / 0.5)));   // Место силы: the circle lights the night
            if (s.fork != null) { var k = s.fork; double r = forkRise(k); light(X(k.x), Y(k.y) - 10, 30, 0.7 * r); for (int i = 0; i < 3; i++) if (k.got < 0 || k.got == i) { var (x, y) = forkEnd(k, i); light(X(x), Y(y) - 8, 30, 0.8 * r); light(X((x + k.x) / 2), Y((y + k.y) / 2), 20, 0.5 * r); } }   // Распутье: its roads shine in the dark
            if (s.comet != null) { var k = s.comet; double R = CONFIG.omen.comet.reach * PPU, x = X(s.hero.x), y = Y(s.hero.y), a = Min(1, (s.t - k.at) / 0.7); light(x, y - COMET_UP, 30, 0.8 * a); foreach (var (q, r) in new[] { (0.1, 20.0), (0.2, 32.0), (0.33, 48.0), (0.5, 68.0), (0.72, 92.0) }) light(x + k.ux * R * q, y + k.uy * R * q, r, 0.7 * a); }   // Хвостатая звезда: her tail lights the dark
            if (s.iris != null && s.iris.st != "rest") { var k = s.iris; var A = irisArc(k, X, Y); var (q0, q1) = irisSpan(k); for (int i = 0; i <= 10; i++) { double q = i / 10.0, a = q * PI, x = A.cx - A.m * Cos(a) * A.hw; if (q >= q0 && q <= q1) light(x, A.y0 + (A.y1 - A.y0) * q - Sin(a) * A.H, i % 10 != 0 ? 22 : 40, 0.6); } }   // Радуга shines at night
            if (s.uzd != null) { var o = uzdMount(s); if (o != null) light(X(o.x), Y(o.y), 66, 0.8); }   // Уздечка
            if (s.sea != null && s.sea.st == "wave") for (int i = -2; i <= 2; i++) { var P = s.sea; double b = i * P.w * 0.4, a = seaBow(P, CONFIG.hero.sea, b); light(X(P.x + a * P.ux - b * P.uy), Y(P.y + a * P.uy + b * P.ux), 50, 0.6); }   // Море в бутылке: the foam shines
            if (T(s.seaN)) foreach (var f in s.fx) if (f.type == "seapop") light(X(f.x), Y(f.y), 46, 0.9 * (1 - f.t / f.life));
            if (s.sea != null && s.sea.st == "still") foreach (var e in s.enemies) if (!e.dead && e.seaF > s.t) light(X(e.x), Y(e.y), 24, 0.5);
            foreach (var f in s.fx) if (f.type == "uzdkick") light(X(f.x + Cos(f.a) * 24), Y(f.y + Sin(f.a) * 24), 70, 0.9 * (1 - f.t / f.life)); else if (f.type == "uzdup" || f.type == "uzdfall") light(X(f.x), Y(f.y), 46, 0.8 * (1 - f.t / f.life));
            if (s.zhm != null) { var o = zhmHeld(s); if (o != null) light(X(o.x), Y(o.y), 62, 0.85); }   // Платок для жмурок
            foreach (var f in s.fx) if (f.type == "zhmcatch") light(X(f.x), Y(f.y), 40, 0.8 * (1 - f.t / f.life)); else if (f.type == "zhmend" && f.w > 0) light(X(s.hero.x), Y(s.hero.y), 100, 0.9 * (1 - f.t / f.life));
            if (s.mol != null) { var P = s.mol; double k = P.st == "fly" ? P.t / CONFIG.hero.apple.air : 1; if (P.t < 1.5) light(X(P.x0 + (P.x1 - P.x0) * k), Y(P.y0 + (P.y1 - P.y0) * k), P.st == "fly" ? 46 : 90, 0.9 * Min(1, 1.5 - P.t)); foreach (var e in s.enemies) if (e.lasso != null && e.lasso.ph == "mol" && !e.dead) light(X(e.x), Y(e.y), 20, 0.5); }   // Молодильное яблоко
            if (s.molYoung > s.t) light(X(s.hero.x), Y(s.hero.y), 64, 0.8);
            foreach (var e in s.enemies) if (e.frogT > 0 && !e.dead) light(X(e.x), Y(e.y), 12, 0.4);
            if (T(s.papN)) papLights(s, X, Y, light);   // Чистый лист
            if (T(s.panN)) panLights(s, X, Y, light);   // Сковорода
            foreach (var w in s.weapons) if (w.oxo != null) oxoLights(w, X, Y, light);   // Крестики-нолики
            foreach (var w in s.weapons) if (w.rsh != null) foreach (var P in w.rsh) light(X(P.x), Y(P.y) - 8, P.r * PPU * 1.2, 0.7);   // Решето
            foreach (var V in s.rshW) light(X(V.x0), Y(V.y0) - 20, 40, 0.8);
            foreach (var w in s.weapons) if (w.skl != null) foreach (var P in w.skl) light(X(P.x), Y(P.y), 44, 0.7);   // Скалка
            foreach (var C in s.sklCuts) light(X(C.x), Y(C.y), 24, 0.7);
            foreach (var O in s.uhvOvs) light(X(O.x), Y(O.y) - 10, 66, O.st == 1 ? 0.6 : 0.95);   // Садись на лопату
            foreach (var w in s.weapons) if (w.arrows != null) { foreach (var o in w.arrows) light(X(o.x), Y(o.y) - 5, o.st == "stuck" ? 14 : o.gold > 0 || T(w.st.home) ? 34 : 22, 0.7); if (w.bow.p >= 1) light(X(s.hero.x) + Cos(w.bow.a) * 13, Y(s.hero.y) + Sin(w.bow.a) * 13, 30, 0.6); }   // Тугой лук
            if (s.grdSeq > 0) foreach (var w in s.weapons) if (w.figs != null) { foreach (var F in w.figs) if (F.st == "set") light(X(F.x), Y(F.y), 34, 0.65); else for (int i = 0; i < F.px.Count; i++) light(X(F.px[i]), Y(F.py[i]), 16, F.st == "go" ? 0.6 : 0.6 * Max(0, 1 - F.t / GRD.lie)); foreach (var b in w.bats) if (b.st != "fall") light(X(b.x), Y(b.y) - 6, 30, 0.7); }   // Городки
            if (s.crk != null && T(s.crk.on)) light(X(h.x), Y(h.y), 44 + 30 * s.crk.n / CONFIG.hero.crock.full, 0.7);   // Горшеня: the cracks glow
            foreach (var C in s.crkBits) light(X(C.x), Y(C.y), 20, 0.6);
            if (s.kol != null && s.kol.R != null) light(X(h.x), Y(h.y), 58, 0.8);   // Колобок rolls
            if (s.pave != null && s.pave.road != null) { var R = s.pave.road; var K = CONFIG.hero.pave; for (int i = 0; i < 6; i++) { double q = (i + 0.5) / 6 * K.len; if (R.ph == "run" ? q < R.laid : R.ph == "blow" && q < K.len - R.t * K.wave) light(X(R.x + R.ux * q), Y(R.y + R.uy * q) + 8, 36, 0.6); } if (R.ph == "blow" && R.t * K.wave < K.len + K.tail) light(X(R.x + R.ux * (K.len - R.t * K.wave)), Y(R.y + R.uy * (K.len - R.t * K.wave)), 62, 0.85); }   // Китоврас: his road shines
            if (s.bayun != null && s.bayun.ring != null) { double r = bynReach(s, s.bayun.ring) * PPU; for (int i = 0; i < 10; i++) { double a = i / 10.0 * PI * 2 + bynTurn(s.bayun.ring); light(X(s.hero.x) + Cos(a) * r, Y(s.hero.y) + Sin(a) * r, 40, 0.8); } }   // Кот учёный
            if (s.sneeze != null && s.sneeze.st == "itch") { var h = s.hero; double r = CONFIG.omen.sneeze.cone.len * PPU, a = Atan2(h.dirY, h.dirX); for (int i = 0; i < 2; i++) { double u = i == 0 ? 0.25 : 0.62; light(X(h.x) + Cos(a) * r * u, Y(h.y) + Sin(a) * r * u, r * (0.25 + u * 0.5), 0.5); } }   // Чих к правде
            if (s.rooster != null && s.rooster.n > 0 && s.rooster.st != "rest") { var (x, y, q) = dawnEnd(s, s.rooster, X, Y); d.globalAlpha = 0.85 * q; d.fillStyle = "#000"; dawnStrip(d, x, y, s.rooster, 0, 1200); }   // Третьи петухи: no night in the light
            if (s.daisy != null && s.daisy.st != "rest") light(X(s.hero.x) + 12, Y(s.hero.y) - 20, 34, 0.6);   // Любит, не любит
            if (s.daisy != null) foreach (var f in s.fx) if (f.type == "dsypaw") light(X(f.x), Y(f.y), 30, 0.8);
            if (slmSafe(s)) { var k = s.slumber; light(X(k.bx), Y(k.by) - 8, 60, 0.8); for (int i = k.st == "walk" ? (int)Floor(k.gi) : 0; i < k.px.Count; i += 5) light(X(k.px[i]), Y(k.py[i]), 44, 0.75); if (k.st == "walk") light(X(k.gx), Y(k.gy) - 30, 90, 0.9); }   // Летал во сне
            if (s.eagle != null) { var k = s.eagle; if (k.st == "drop" || k.st == "spin") light(X(k.x), Y(k.y) - 12, 46, 0.9); else if (k.st == "bird") light(X(k.bx), Y(k.by) - 8 - k.bz * PPU, 56, 0.85); else if (k.st != "rest") light(X(k.cx), Y(k.cy) - 10, k.r * PPU + 24, 0.75); }   // Орёл или решка
            if (s.guest != null) { var k = s.guest; if (k.st == "hang" || k.st == "fall") light(X(k.x), Y(k.y), k.i == 1 ? 104 : 74, 0.6); else if (k.st == "lie" || k.st == "lift") light(X(k.x), Y(k.y) - 40, 80, 0.75); else if (k.st == "sweep") light(X(k.hx), Y(k.by), 110, 0.8); if (k.cake != null) light(X(k.cake.x), Y(k.cake.y) - 10, 36, 0.85); }   // Упала вилка
            if (s.crane != null) { var k = s.crane; if (k.st == "fly") light(X(k.x), Y(k.y), CONFIG.omen.crane.pass.reach * PPU * 1.5, 0.65); foreach (var b in k.birds) light(X(b.x), Y(b.y) - b.z * PPU, 30, 0.75); }   // Журавлиный клин: white birds
            if (s.depart != null) foreach (var p in s.depart.posts) if (p.st == 0) light(X(p.x), Y(p.y) - 14, 26, 0.7);   // Присядем на дорожку: white stripes shine
            if (s.china != null) foreach (var e in s.enemies) if (e.chinaT > 0 && !e.dead) light(X(e.x), Y(e.y) - 16, 20, 0.6);   // Посуда к счастью: white china shines
            foreach (var P in s.piles) light(X(P.x), Y(P.y) - 6, P.r * PPU + 22, P.hits > 0 && CONFIG.omen.salt.beat - P.beat < 0.12 ? 0.8 : 0.55);   // Просыпанная соль: blows spark in the dust
            if (s.zodiac != null) foreach (var p in s.zodiac.stars) light(X(p.x), Y(p.y) - 8, 16, 0.6 * zodiacFade(s, p));   // Созвездие: its stars shine in the dark
            if (T(s.fairy) && s.fairy.end != "done") light(X(s.fairy.x), Y(s.fairy.y), CONFIG.fairy.r * PPU * 1.2, (0.25 + 0.45 * s.fairy.lit / CONFIG.fairy.n) * (T(s.fairy.end) ? 1 - s.fairy.endT / CONFIG.fairy.wither : 1));   // the glowing mushrooms light their glade
            for (var (l_p, i_p) = (s.pickups, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; light(X(p.x), Y(p.y), p.kind == "chest" ? 26 : p.kind == "coin" || p.kind == "potion" ? 10 : 18, p.kind == "chest" ? 0.85 : 0.5); }
            for (var (l_p, i_p) = (s.props, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (!p.dead) light(X(p.x), Y(p.y) - 12, 34 + (Floor(now * 6 + p.seed * 5) % 3) * 2, 0.95); }   // lanterns light the night
            for (var (l_m, i_m) = (s.mounds, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m]; if (!T(m.dam) && !T(m.trunk)) light(X(m.x), Y(m.y) - 16, 26, 0.4 * Min(1, (m.life - m.t) / 1.5)); }   // the crystals in a fresh heap glimmer
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (!e.dead && T(ENEMIES[e.type].mimic)) light(X(e.x), Y(e.y) - 12, 34 + (Floor(now * 6 + e.phase * 5) % 3) * 2, 0.95); }   // and so do the false ones
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (!e.dead && e.burnT > 0) light(X(e.x), Y(e.y) - 8, 14, 0.5); }   // foes set alight glow
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (!e.dead && e.litT > 0) light(X(e.x), Y(e.y) - 6, 24, 0.75); }   // so does a moth alight, brighter
            if (T(s.altar)) light(X(s.altar.x), Y(s.altar.y) - 14, T(s.vow) ? 46 : 34, 0.8);
            if (T(s.trader)) light(X(s.trader.x), Y(s.trader.y) - 18, 36, 0.85);   // the merchant's lantern
            if (T(s.captive)) light(X(s.captive.x), Y(s.captive.y) - 12, 26, 0.6);
            if (Sim.inMortar(s)) light(X(h.x), Y(h.y) + 12 - heroUp(s) + 10, 34, 0.8);   // the witch-fire under the mortar
            if (s.league != null) light(X(s.league.st == "solo" ? s.league.x : h.x), Y(s.league.st == "solo" ? s.league.y : h.y) + 8, 40, 0.75);   // Сапоги-скороходы: gold underfoot
            foreach (var k in s.kas) if (k.st != "done") light(X(k.x), Y(k.y), kasReach(k) * PPU * 1.1 + 24, 0.6);   // Горшочек каши: warm and pale
            if (s.eml != null && s.eml.st == "ride") light(X(s.hero.x + Cos(s.eml.a) * 14), Y(s.hero.y + Sin(s.eml.a) * 10), 60 + s.eml.heat * 50, 0.85);   // Емелина печь
            if (s.kos != null) { var D = s.kos; double z = D.st == "duck" || D.st == "egg" ? D.z : 6; light(X(D.x), Y(D.y - z), D.st == "bend" || D.st == "snap" ? 110 : 52, 0.85); foreach (var e in s.enemies) if (e.kosM == D.id && !e.dead) light(X(e.x), Y(e.y) - 8, 20, 0.5); }   // Кощеев ларец
            if (s.btr != null) { var D = s.btr; if (D.st == "wave") light(X(D.wx + Cos(D.a) * D.r), Y(D.wy + Sin(D.a) * D.r), 90, 0.6 * btrFade(D)); else { light(X(D.cx), Y(D.cy) - 26, 34, 0.7); foreach (var k in D.L) if (k.i % 3 == 0) light(X(k.x), Y(k.y) - 8, 34, 0.55); } }   // Тридцать три богатыря: their scales burn
            if (s.dvo != null) foreach (var P in s.dvo.L) light(X(P.x), Y(P.y) - 12, 40, 0.6);   // Двое из сумы
            foreach (var k in s.mlks) if (k.st != "dry") for (int i = 0; i < k.P.Count; i += 4) light(X(k.P[i][0]), Y(k.P[i][1]), 36, 0.42);   // Крынка молока: white in the dark
            if (s.sau != null && !s.over) { var C = CONFIG.props.saucer; light(X(h.x), Y(h.y + CONFIG.bog.foot), C.r * PPU * 1.05, 0.55); light(X(h.x + s.sau.x), Y(h.y + CONFIG.bog.foot + s.sau.y * C.squash) - 10, s.sau.ripe ? 44 : 28, 0.85); }   // Яблочко на блюдечке: the china shines
            if (s.turnip != null) {   // Репка: gold in the dark, and brighter once there are enough of them
              var k = s.turnip; var C = CONFIG.props.turnip; bool up = k.st == "air", on = k.st == "row" && k.row.Count >= C.need; double q = Min(1, k.t / C.air);
              light(X(up ? k.x + (k.lx - k.x) * q : k.st == "lie" ? k.lx : k.x), Y(up ? k.y + (k.ly - k.y) * q : k.st == "lie" ? k.ly : k.y) - 12 - (up ? Sin(q * PI) * 90 : 0), on || up ? 62 : 46, on || up ? 0.95 : 0.75);
              if (k.st == "row" || k.st == "heave") { double D = turPlace(k, k.row.Count); light(X(k.x + Cos(k.a) * D * 0.5), Y(k.y + Sin(k.a) * D * 0.5), 34 + D * 0.4, 0.5); light(X(k.x + Cos(k.a) * D), Y(k.y + Sin(k.a) * D), 26, on ? 0.85 : 0.5); }
            }
            if (s.cloth != null && s.cloth.st != "tie") { var k = s.cloth; for (int i = k.st == "roll" ? (int)Floor(k.at / CONFIG.props.cloth.step) : 0; i < k.pts.Count; i += 4) light(X(k.pts[i].x), Y(k.pts[i].y), 26, 0.55); }   // Скатерть-самобранка: white linen, plain to see at night
            if (s.cloth != null && s.cloth.st != "feast") light(X(s.cloth.bx), Y(s.cloth.by) - 6, 34, 0.7);
            if (s.fern != null) light(X(h.x) + (h.facing < 0 ? -9 : 9), Y(h.y) - 12, 78 * (1 - 0.5 * Min(1, s.fern.back / CONFIG.props.fern.grace)), 0.9);   // Цвет папоротника: the flower lights his way
            foreach (var e in s.enemies) if (e.fernT > 0 && !e.dead) light(X(e.x), Y(e.y) - 8, e.fernT < 0.42 ? 26 : 13, e.fernT < 0.42 ? 0.85 : 0.35);
            foreach (var p in s.fernPots) light(X(p.x), Y(p.y) - 6, p.big ? 60 : 42, 0.9 * Min(1, p.t * 3));
            foreach (var row in s.salRows) foreach (var p in row.pts) {   // Потешные огни light up the night
              var C = CONFIG.props.salute; double z = C.high * PPU;
              if (p.t < 0) light(X(p.x), Y(p.y) - 8, 14, 0.35);
              else if (p.t < C.rise) { double w = p.t / C.rise; light(X(p.x + (p.bx - p.x) * w), Y(p.y + (p.by - p.y) * w) - z * w, 26, 0.8); }
              else if (p.t < C.rise + C.fall * 1.6) { double u = (p.t - C.rise) / C.fall, a = u < 1 ? 1 : 1 - (u - 1) / 0.6; light(X(p.bx), Y(p.by) - z * (1 - Min(1, u)), 84, a); light(X(p.bx), Y(p.by), 74, 0.9 * a); }
            }
            foreach (var row in s.salRows) if (row.bird != null) { var B = row.bird; var F = CONFIG.props.salute.bird; double a = B.end > 0 ? B.end / F.away : 1; light(X(B.x), Y(B.y) - F.high * PPU, 64, a); light(X(B.x), Y(B.y), 60, 0.8 * a); }
            if (s.sword != null) { var W = s.sword; double c = W.st == "up" || W.st == "hold" ? W.len * 0.55 : 0; light(X(W.x + Cos(W.a) * c), Y(W.y + Sin(W.a) * c), 18 + W.len * 0.7, 0.75); }   // Меч-кладенец: the runes light his way
            if (s.seine != null) light(X(s.seine.x), Y(s.seine.y), 14 + s.seine.r * PPU * 0.8, 0.45 + 0.35 * seineHeat(s, s.seine));   // Невод: the strands glimmer
            if (T(s.mirage)) light(X(s.mirage.x), Y(s.mirage.y), 30, 0.6);   // the double glimmers in the dark
            for (var (l_c, i_c) = (s.gas, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; light(X(c.x), Y(c.y), c.r * PPU * (c.lit ? 1.4 : 0.8), c.lit ? 0.8 : 0.16 * Min(1, c.t / CONFIG.gas.rise)); }   // Гремучий газ glows faintly; a lit one burns bright
            if (T(s.wisps)) {   // the marsh light shows from afar in the dark; the burning path lights its way
              var w = s.wisps; var C = CONFIG.wisps;
              if (!T(w.flare)) { var p = wispPos(w); light(X(p.x), Y(p.y) - C.hover * PPU, 34, 0.8 * (T(w.end) ? 1 - w.endT / C.fade : 1)); }
              else for (int dd = 0; dd < Min(w.flare.d, w.flare.len); dd += 22) {
                var age = (w.flare.d - dd) / C.flare.speed; if (age >= C.flare.glow) continue;
                var p = wispAlong(w.flare.pts, dd); light(X(p.x), Y(p.y), 30, 0.85 * (1 - age / C.flare.glow));
              }
            }
            if (T(s.thunder)) {   // Сухая гроза: the burning grass lights the night (one light for every 2×2 cells), a bolt flashes it white
              var st = s.thunder; var C = CONFIG.thunder;
              foreach (var k in st.cells.Keys) {
                var c = st.cells[k]; var age = st.t - c.at;
                if (age < 0 || age >= C.burn || (ToInt32(c.i) & 1) != 0 || (ToInt32(c.j) & 1) != 0) continue;
                light(X((c.i + 1) * C.cell), Y((c.j + 1) * C.cell), 34, 0.75 * Min(1, age / 0.3, (C.burn - age) / 0.5));
              }
              for (var (l_B, i_B) = (st.bolts, 0); i_B < l_B.Count; i_B++) { var B = l_B[i_B]; if (B.hit && st.t - B.at < 0.5) light(X(B.x), Y(B.y), 90, 1 - (st.t - B.at) / 0.5); }
            }
            if (T(s.rift) && s.rift.t > CONFIG.rift.warn * 0.5) for (int i = 0; i < s.rift.pts.Count; i += 2) light(X(s.rift.pts[i][0]), Y(s.rift.pts[i][1]), 30, s.rift.t < CONFIG.rift.warn ? 0.35 : 0.8 * Max(0, 1 - Max(0, s.rift.t - CONFIG.rift.warn - CONFIG.rift.open) / CONFIG.rift.cool));   // the lava lights the night
            if (!double.IsNaN(s.markId)) for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (e.marked && !e.dead) { light(X(e.x), Y(e.y), 20, 0.5); break; } }
            foreach (var r in s.rugs) light(X(r.x), Y(r.y) - 4, 30, 0.6);   // Шальной ковёр, tame, glints in the dark
            for (var (l_c, i_c) = (s.charms, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; if (!c.dead) light(X(c.x), Y(c.y) - 10, 26, 0.6); }   // Заговорённая элита: the stone's rune glows in the dark
            if (T(s.blnN)) foreach (var e in s.enemies) if (T(e.blnSt) && !e.dead) light(X(e.x), Y(e.y), 60, 0.8);   // Надутая элита
            if (s.pnk != null) { var P = s.pnk; var (u, v) = pnkOrg(P); light(X(P.x), Y(P.y), (pnkR(P) + 30) * PPU, 0.85); light(X(u), Y(v), 44, 1); }   // «Займи пенёк»
            if (T(s.wrmId)) {   // «Холодно — горячо»: he glows, and so do his warm footprints
              double q = wrmFeel(s); var R = s.wrm; var h = s.hero; if (q >= CONFIG.wrm.hot) light(X(h.x), Y(h.y), wrmGlow(q) * PPU * 1.6, 0.9);
              if (R != null && R.st == "seek") for (int i = R.L.Count - 3; i >= 0 && i >= R.L.Count - 60; i -= 6) if (R.L[i + 2] > 0.5) light(X(R.L[i]), Y(R.L[i + 1]) + 9, 16, 0.55);
              if (R != null && R.st == "out") light(X(R.x), Y(R.y), 170, 1); else if (R != null && R.st == "hide") light(X(h.x), Y(h.y) - 30, 60, 0.9);
              foreach (var f in s.fx) if (f.type == "wrmhop") light(X(f.x), Y(f.y), 30, 0.9 * (1 - f.t / f.life));
            }
            foreach (var P in s.phoC) { light(X(P.x), Y(P.y) - 16, P.st == "lock" ? 64 : 44, 0.9); if (P.st == "aim" || P.st == "lock") light(X(P.fx), Y(P.fy), 84, P.st == "lock" ? 0.9 : 0.6); }   // Элита-светописец
            if (s.gspL.Count > 0) foreach (var P in s.gspL) { var A = gspPath(s, P, X, Y); for (int j = 1; j < A.Count; j++) { var (x, y) = gspAt(A[j - 1], A[j], j == 1 && P.t > 0 ? P.q : 0.5, 0); light(x, y, j == 1 ? 46 : 30, j == 1 ? 0.95 : 0.6); } }   // Элита-сплетница
            if (T(s.wepN)) { foreach (var p in s.wepPuds) if (p.t > 0) light(X(p.x), Y(p.y), 40, 0.75); foreach (var e in s.enemies) if (T(e.wepSt) && !e.dead) light(X(e.x), Y(e.y), e.wepSt == "fun" ? 80 : 56, 0.9); }   // Элита-несмеяна
            if (T(s.brsN)) { foreach (var m in s.brsMen) if (m.t > 0) light(X(m.x), Y(m.y), 34, 0.75); foreach (var e in s.enemies) if (e.brsSt == "flat" && !e.dead) light(X(e.x), Y(e.y), 60, 0.9); }   // Элита-рисовальщица
            if (T(s.skpN)) foreach (var e in s.enemies) if (T(e.skpSt) && !e.dead) { double half = CONFIG.elite.traits["rope"].half; for (int i = -2; i <= 2; i++) light(X(e.skpX + e.skpUx * half * i / 2), Y(e.skpY + e.skpUy * half * i / 2) - (i == 2 || i == -2 ? 4 : 14), 34, 0.55); }   // Элита со скакалкой: the whole of the rope
            if (T(s.stlN)) foreach (var e in s.enemies) if (T(e.stlSt) && !e.dead) { light(X(e.x), Y(e.y) - (e.stlSt == "sway" ? 10 : 34), 44, 0.6); foreach (var p in e.stlF) light(X(p.x), Y(p.y) + 8, 26, 0.7); }   // Элита на ходулях: herself up there, and the feet of the stilts
            if (s.hdg != null && s.hdg.st == "up") foreach (var o in s.hdg.ex) { var (gx, gy) = Sim.hdgGate(s.hdg, o); light(X(gx), Y(gy) - 6, 60, 0.8); }   // «Живая изгородь»: the lanterns at the ways out
            foreach (var G in s.thbs) foreach (var c in G.cups) if (G.st != "hop" || c.n > 0) light(X(c.x), Y(c.y) - 8, G.st == "ask" ? 46 : 36, 0.65);   // Элита-напёрсточница
            if (T(s.mntN)) foreach (var e in s.enemies) if (T(e.mntSt) && !e.dead) for (int i = 1; i < 7; i += 2) light(X(e.x + e.mntUx * CONFIG.elite.traits["mantle"].len * i / 7), Y(e.y + e.mntUy * CONFIG.elite.traits["mantle"].len * i / 7), 46, 0.7);   // Элита в мантии
            foreach (var e in s.enemies) if (e.trait == "toy" && !e.dead && !e.under && e.blink == null && e.toySt != "done") light(X(e.x), Y(e.y), e.toySt == "spin" ? 46 : 34, e.toySt == "spin" ? 0.7 : 0.4);   // Заводная элита: her brass, her dial
            if (s.spud != null) light(X(s.spud.x), Y(s.spud.y) - 6, s.spud.left < CONFIG.spud.late ? 54 : 34, 0.8);   // «Горячая картошка»
            if (s.rod != null && !s.over) light(X(s.rod.x), Y(s.rod.y), 56, 0.6);   // Удочка
            if (s.div != null && !s.over) { light(X(s.div.gx), Y(s.div.gy), s.div.st == "rest" ? 34 : 50, 0.75); if (s.div.n > 0) foreach (var e in s.enemies) if (!e.dead && e.lasso != null && e.lasso.ph == "div") light(X(e.x), Y(e.y), 30, 0.5); }   // Птичница: the goose shines
            if (s.scpRow != null) foreach (var e in s.enemies) if (!e.dead && e.lasso != null && e.lasso.ph == "scr") light(X(e.x), Y(e.y) - 10, 34, 0.55);   // Пострел: the ribbons of the «ручеёк»
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (e.trait == "tabor" && !e.dead && !e.under && e.blink == null) light(X(e.x), Y(e.y), 26, e.tabCd <= CONFIG.elite.traits["tabor"].hush ? 0.6 : 0.35); }   // Элита с бубном: the gleam of its jingles
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (e.trait == "leech" && !e.dead && e.sipXp > 0) light(X(e.x), Y(e.y) - 4, 18, 0.5); }   // Элита-пиявка: the light it drank glows in it
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (e.trait == "bind" && !e.dead && T(e.links) && T(e.links.Count)) for (var (l_k, i_k) = (e.links, 0); i_k < l_k.Count; i_k++) { var k = l_k[i_k];   // the chains glow in the dark
              var m = s.enemies.Find(o => o.id == k.id && !o.dead); if (T(m)) light(X((e.x + m.x) / 2), Y((e.y + m.y) / 2) + 6, 18, 0.45);
            } }   // the marked foe is never lost in the dark   // the captive archer stays in sight in the dark
            if (T(s.herd) && T(s.herd.deer)) for (var (l_d, i_d) = (s.herd.deer, 0); i_d < l_d.Count; i_d++) { var dd = l_d[i_d]; light(X(dd.x), Y(dd.y) - 8, 24, 0.7); }   // the stags shine in the dark
            for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (T(w.pets)) for (var (l_p, i_p) = (w.pets, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; light(X(p.x), Y(p.y) - 4, 18, 0.5); } }
            if (s.hatT > 0) light(X(s.hatX), Y(s.hatY), 26, 0.6);   // Шапка-невидимка: the likeness glimmers
            foreach (var w in s.waves) { double F = yokeFront(CONFIG.hero.yoke, w.t) * CONFIG.hero.yoke.len * s.stats.area; light(X(w.x + w.ux * F), Y(w.y + w.uy * F), 60, 0.7 * Max(0, 1 - w.t / (CONFIG.hero.yoke.run + 0.6))); }   // Коромысло's wave
            foreach (var q in s.quilts) light(X(q.x), Y(q.y), 74, 0.5 * Min(1, Min(q.t / CONFIG.hero.quilt.fly, (CONFIG.hero.quilt.fly + CONFIG.hero.quilt.lie + CONFIG.hero.quilt.off - q.t) / 0.5)));   // Лоскутница's quilts
            foreach (var p in s.glasses) light(X(p.x), Y(p.y) - 12, 24, 0.55 * Min(1, p.t / 0.3));   // Зеркальщица's mirrors gleam
            foreach (var w in s.weapons) if (w.echoes != null) foreach (var c in w.echoes) light(X(c.x), Y(c.y) - 4, 26, 0.7);
            foreach (var w in s.weapons) if (w.tune != null) light(gusliX(s, X), gusliY(s, Y), 26, 0.6);   // Гусли-самогуды
            foreach (var w in s.weapons) if (w.snakes != null) snakeLight(s, w, X, Y, light);   // Золотой полоз
            foreach (var w in s.weapons) if (w.doms != null) foreach (var R in w.doms) foreach (var p in R.L) if (p.f < DOMINO.drop) light(X(p.x), Y(p.y) - 4, WEAPONS[w.id].evolved ? 30 : 20, WEAPONS[w.id].evolved ? 0.7 : 0.5);   // Каменное домино
            foreach (var w in s.weapons) if (w.tops != null) foreach (var K in w.tops) if (K.st == "spin") light(X(K.x), Y(K.y), kubarSwift(K) ? 36 : 46, 0.75);   // Кубарь
            foreach (var w in s.weapons) if (WEAPONS[w.id].kind == "luchina") luchLight(s, w, X, Y, light);   // Лучина
            if (s.gild != null) light(X(s.hero.x), Y(s.hero.y) + 4, 40, 0.8);   // Змеёвка: the little snake shines, and so does gold
            if (T(s.gildN)) foreach (var e in s.enemies) if (e.gildT > 0) light(X(e.x), Y(e.y), 22, 0.6);
            if (s.tale != null) taleLight(s, X, Y, light);   // Сказочница
            foreach (var b in s.beads) light(X(b.x), Y(b.y), 11, 0.55);   // Стеклянные бусы
            foreach (var k in s.laps) { light(X(k.x), Y(k.y) - lapZ(k.st, k.t, k.dur), 24, 0.7); if (k.st == "out" || k.st == "hop") light(X(k.x1), Y(k.y1) + 6, k.st == "out" ? 46 : 30, 0.75); }   // Элита с лаптой
            foreach (var k in s.doors) { bool o = k.t > CONFIG.elite.traits["door"].knock; light(X(k.ax), Y(k.ay) - 14, o ? 40 : 26, o ? 0.7 : 0.4); light(X(k.bx), Y(k.by) - 14, o ? 52 : 30, o ? 0.85 : 0.5); }   // Элита-привратница
            foreach (var k in s.husks) light(X(k.x), Y(k.y), 36, 0.65);   // Элита-матрёшка
            foreach (var e in s.enemies) if (!e.dead && (e.matN > 0 || e.huskHp > 0)) light(X(e.x), Y(e.y) - 6, e.matN > 0 ? 40 : 26, e.matN > 0 ? 0.6 : 0.45);
            if (s.comb != null && s.comb.st != "fly") light(X(s.comb.x), Y(s.comb.y), 58, 0.6);   // Гребень Яги
            if (s.mitten != null) light(X(s.mitten.x), Y(s.mitten.y), s.mitten.st == "toss" ? 34 : 66, 0.9);   // Рукавичка
            if (s.pyt != null) light(X(s.pyt.x), Y(s.pyt.y) - 8, s.pyt.st == "hold" ? 66 : 40, 0.9);   // Неразменный пятак
            if (s.clew != null) { light(X(s.clew.x), Y(s.clew.y), s.clew.st == "back" ? 52 : 40, 0.8); if (s.clew.st != "back") for (int i = (int)s.clew.i; i < s.clew.pts.Count; i += 3) light(X(s.clew.pts[i].x), Y(s.clew.pts[i].y) + 8, 22, 0.5); }   // Клубок-путеводник
            if (s.vanka != null) light(X(s.vanka.x), Y(s.vanka.y), 66, 0.9);   // Ванька-встанька
            if (T(s.soloN)) foreach (var e in s.enemies) if (soloOn(e)) light(X(e.x), Y(e.y), 40, 0.6);   // Гусляр: his soloist
            foreach (var w in s.weapons) if (w.needles != null) foreach (var c in w.needles) { if (c.st == "fly") light(X(c.x), Y(c.y) - 4, 18, 0.7); foreach (var p in c.k) if (p.on) light(X(p.x), Y(p.y) - 3, 13, 0.4); }   // Портновская игла
            foreach (var w in s.weapons) if (w.hares != null) { foreach (var c in w.hares) light(X(c.x), Y(c.y) - 4, 30, 0.85); if (w.suns != null) foreach (var p in w.suns) light(X(p.x), Y(p.y), p.r * PPU * 1.1, 0.7 * Min(1, (w.st.glow - p.t) / 0.4)); }   // Солнечный зайчик
            for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (T(w.wells)) for (var (l_p, i_p) = (w.wells, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; light(X(p.x), Y(p.y) + 3, p.R * PPU, 0.25 * Min(1, p.t / WELL.open)); } }   // a pool of dusk glows faintly at its rim
            for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
              if (p.kind == "bolt") light(X(p.x), Y(p.y), p.star ? 18 : 14, 0.8);
              else if (p.kind == "spear") light(X(p.x), Y(p.y), p.size > 1.2 ? 18 : 14, 0.6);
              else if (p.kind == "thorn") light(X(p.x), Y(p.y), p.r * PPU, 0.15);
              else if (p.kind == "sickle") light(X(p.x), Y(p.y), p.big ? 22 : 14, 0.6);
              else if (p.kind == "disc") light(X(p.x), Y(p.y), p.pearl ? 20 : 15, (p.flash > 0 ? 0.8 : 0.55) * Min(1, p.life / DISC.fade));
              else if (p.kind == "stone" && p.lucky) light(X(p.x), Y(p.y), 12, 0.5);
              else if (p.kind == "crack") light(X(p.x), Y(p.y) + 4, 18, 0.7);
              else if (p.kind == "rune") light(X(p.x), Y(p.y), p.gold ? 16 : 12, p.arm <= 0 ? 0.45 : 0.15);
              else if (p.kind == "idol") light(X(p.x), Y(p.y) - 5, p.gold ? 16 : 13, p.flash > 0 ? 0.6 : 0.3);   // the embers in its eyes
              else if (p.kind == "dart") light(X(p.x), Y(p.y), 8, 0.3);
              else if (p.kind == "star") light(X(p.x), Y(p.y), p.R * PPU * 0.9, 0.22 * Min(1, p.life / 0.6));
              else light(X(p.x), Y(p.y), 10, 0.35);
            }
            for (var (l_f, i_f) = (s.fx, 0); i_f < l_f.Count; i_f++) { var f = l_f[i_f];
              if (f.type == "zap") light(X(f.x), Y(f.y), 40, 0.9 * (1 - f.t / f.life));
              else if (f.type == "joltarc") light(X(f.tx), Y(f.ty), 18, 0.5 * (1 - f.t / f.life));   // Искра в склянке
              else if (f.type == "fall") light(X(f.x), Y(f.y), 96, 1.2 * (1 - f.t / f.life));
              else if (f.type == "ring") light(X(f.x), Y(f.y), f.r * PPU * 0.8, 0.6 * (1 - f.t / f.life));
              else if (f.type == "strew") light(X(f.x), Y(f.y), f.r * PPU * 0.9, 0.7 * (1 - f.t / f.life));   // Россыпь
              else if (f.type == "runeburst") light(X(f.x), Y(f.y), f.r * PPU, 0.9 * (1 - f.t / f.life));
              else if (f.type == "wellburst") light(X(f.x), Y(f.y), f.r * PPU, 0.9 * (1 - f.t / f.life));
              else if (f.type == "watchflare") light(X(f.x), Y(f.y), 110, 1 - f.t / f.life);
              else if (f.type == "fairyburst") light(X(f.x), Y(f.y), 60, 0.9 * (1 - f.t / f.life));
              else if (f.type == "wispcatch") light(X(f.x), Y(f.y), 36, 0.9 * (1 - f.t / f.life));
              else if (f.type == "gasboom") light(X(f.x), Y(f.y), f.r * PPU * 1.8, 1 - f.t / f.life);
              else if (f.type == "blast") light(X(f.x), Y(f.y), f.r * PPU * 1.6, 1 - f.t / f.life);
              else if (f.type == "mothfire") light(X(f.x), Y(f.y), f.r * PPU * 1.5, 0.9 * (1 - f.t / f.life));
              else if (f.type == "mothlight") light(X(f.x), Y(f.y), 22, 0.8 * (1 - f.t / f.life));
              else if (f.type == "misfire") light(X(f.x), Y(f.y), f.r * PPU * 1.3, 0.8 * (1 - f.t / f.life));
              else if (f.type == "zodiac") { double far = -1e300; foreach (var p in f.pts) far = Max(far, Hypot(p.x - f.x, p.y - f.y)); light(X(f.x), Y(f.y), Min(110, 20 + far * PPU), 0.9 * (1 - f.t / f.life)); }
              else if (f.type == "glassbreak") light(X(f.x), Y(f.y) - 6, f.r * PPU * 1.2, 0.9 * (1 - f.t / f.life));
              else if (f.type == "sewheap") light(X(f.x), Y(f.y), 26 + Min(12, f.n) * 2, 0.8 * (1 - f.t / f.life));
              else if (f.type == "hareland") light(X(f.x), Y(f.y), f.r * PPU * 1.5, 0.9 * (1 - f.t / f.life));
              else if (f.type == "lgland") light(X(f.x), Y(f.y), f.r * PPU * 1.1, (T(f.k) ? 0.95 : 0.6) * (1 - f.t / f.life));
              else if (f.type == "grdclack") light(X(f.x), Y(f.y), T(f.n) ? 64 : 48, 0.9 * (1 - f.t / f.life));
              else if (f.type == "bynsong") { double r = Min(f.r, f.t * CONFIG.hero.bayun.song.v) * PPU * 0.7; light(X(f.x) + f.nx * r, Y(f.y) + f.ny * r, 24 + r * 1.1, 0.85 * Min(1, (f.life - f.t) / 0.3)); }   // Кот учёный
              else if (f.type == "rodland") light(X(f.x), Y(f.y), 76, 0.8 * (1 - f.t / f.life));   // Удочка
              else if (f.type == "rodsoup") light(X(f.x), Y(f.y), 100, 0.9 * (1 - f.t / f.life));
              else if (f.type == "divpop") light(X(f.x), Y(f.y), 64, 0.95 * (1 - f.t / f.life));   // Птичница
              else if (f.type == "scpbump") light(X(f.x), Y(f.y), 46, 0.9 * (1 - f.t / f.life));   // Пострел
              else if (f.type == "lshhoot") light(X(s.hero.x), Y(s.hero.y), 150, 0.8 * (1 - f.t / f.life));   // Леший
              else if (f.type == "crkburst") light(X(f.x), Y(f.y), 40 + f.r * PPU, 0.95 * (1 - f.t / f.life));   // Горшеня
              else if (f.type == "kolstrike") light(X(f.x), Y(f.y), 96, 0.9 * (1 - f.t / f.life));   // Колобок
              else if (f.type == "pavhoof") light(X(f.x), Y(f.y), f.r * PPU * 1.3, 0.9 * (1 - f.t / f.life));   // Китоврас
              else if (f.type == "byntale") light(X(f.x), Y(f.y), f.r * PPU * 1.1, 0.6 * (1 - f.t / f.life));
              else if (f.type == "snzgust") { double r = f.r * PPU; light(X(f.x) + Cos(f.a) * r * 0.5, Y(f.y) + Sin(f.a) * r * 0.5, r * 0.7, 0.8 * (1 - f.t / f.life)); }   // Чих к правде
              else if (f.type == "snzbless") light(X(f.x), Y(f.y), 46, 0.8 * (1 - f.t / f.life));
              else if (f.type == "crncatch") light(X(f.x), Y(f.y), 80, 0.95 * (1 - f.t / f.life));
              else if (f.type == "chinasmash") light(X(f.x), Y(f.y), 40, 0.8 * (1 - f.t / f.life));
              else if (f.type == "turland") light(X(f.x), Y(f.y) - 8, 90, 0.95 * (1 - f.t / f.life));
              else if (f.type == "clothshake") light(X(f.x), Y(f.y) - 14, 70, 0.95 * (1 - f.t / f.life));
              else if (f.type == "fernburst") light(X(f.x), Y(f.y) - 6, 46, 0.95 * (1 - f.t / f.life));
              else if (f.type == "seineburst") light(X(f.x), Y(f.y), 40 + f.r * PPU, 0.95 * (1 - f.t / f.life));
              else if (f.type == "mirageburst") light(X(f.x), Y(f.y), 40, 0.8 * (1 - f.t / f.life));
              else if (f.type == "tabfall") light(X(f.x), Y(f.y), 40, 0.7 * (1 - f.t / f.life));   // Элита с бубном
              else if (f.type == "beltgrab") light(X(f.x), Y(f.y), CONFIG.belt.r * PPU, 0.9 * (1 - f.t / f.life));   // «Дырявый пояс»
              else if (f.type == "starehit") light(X(f.x), Y(f.y), 44, 0.8 * (1 - f.t / f.life));   // «Око сумрака»
              else if (f.type == "swapland") { light(X(f.x), Y(f.y), 36, 0.7 * (1 - f.t / f.life)); light(X(f.ex), Y(f.ey), 36, 0.7 * (1 - f.t / f.life)); }   // Элита-подменыш
              else if (f.type == "leechspill") light(X(f.x), Y(f.y), 44, 0.8 * (1 - f.t / f.life));   // Элита-пиявка
              else if (f.type == "matburst" || f.type == "matopen") light(X(f.x), Y(f.y), 44, 0.8 * (1 - f.t / f.life));   // Элита-матрёшка
              else if (f.type == "toyburst") light(X(f.x), Y(f.y), 60, 0.9 * (1 - f.t / f.life));   // Заводная элита
              else if (f.type == "yokeheal") light(X(f.x), Y(f.y), 46, 0.8 * (1 - f.t / f.life));   // Коромысло
              else if (f.type == "hat" || f.type == "hatoff") light(X(f.x), Y(f.y), 44, 0.8 * (1 - f.t / f.life));   // Шапка-невидимка
              else if (f.type == "cuckoo") light(X(f.x), Y(f.y) - 20, 60, 0.6 * (1 - f.t / f.life));
              else if (f.type == "hornblow") light(X(f.x), Y(f.y), f.r * PPU * 0.8, 0.45 * (1 - f.t / f.life));
              else if (f.type == "revenge") light(X(f.x), Y(f.y), f.r * PPU * 0.9, 0.6 * (1 - f.t / f.life));
              else if (f.type == "shieldbreak") light(X(f.x), Y(f.y), 34, 0.7 * (1 - f.t / f.life));
              else if (f.type == "quake" && f.big) light(X(f.x), Y(f.y) + 4, f.r * PPU, 0.7 * (1 - f.t / f.life));
            }
            d.globalAlpha = 1; d.globalCompositeOperation = "source-over";
            l.drawImage(dark, 0, 0);
            l.globalCompositeOperation = "lighter";                               // warm flicker around the torch
            glow(hx, hy - 2, 44, "rgba(255,160,80,A)", nightK * (0.1 + 0.03 * Sin(now * 9)));
            var pg = ("rgba(" + (PROP_GLOW[G.look.prop] ?? PROP_GLOW["lantern"]) + ",A)");
            for (var (l_p, i_p) = (s.props, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (!p.dead) glow(X(p.x), Y(p.y) - 13, 26, pg, nightK * (0.22 + 0.05 * Sin(now * 8 + p.seed * 9))); }
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (!e.dead && e.sleep) glow(X(e.x), Y(e.y) - 13, 26, pg, nightK * (0.22 + 0.05 * Sin(now * 8 + e.phase * 9))); }
            l.globalCompositeOperation = "source-over";
          }
          double lifeK = Max(nightK, goldK * 0.5);
          if (opt.life && T(look.glowLife) && lifeK > 0.02) drawGlowLife(look.glowLife, s.t, camX, camY, lifeK, s.props);
        }

        }
        static void drawOver(Game s)
        {
        // the near roots of a sprung ring arch up in front of whoever stands in it
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "roots" || !(z.t >= z.warn)) continue;
          var R = z.r * PPU; var cx = X(z.x); var cy = Y(z.y); var up = (z.t - z.warn) / (z.life - z.warn);
          if (cx < -R - 20 || cy < -R - 30 || cx > W + R + 20 || cy > H + R + 20) continue;
          l.globalAlpha = Max(0, 1 - Max(0, up - 0.5) * 2);
          rootArches(z, cx, cy, R, up, true);
          l.globalAlpha = 1;
        }

        // Связующая элита's chains and Кварцевый звонарь's rings, over the night and the crowd
        drawBinds(s, X, Y);
        drawShackle(s, X, Y);   // Кандальная элита's chain on the hero
        drawSwap(s, X, Y);   // Элита-подменыш's threads, or the two of them in the air
        if (s.stare != null) drawStare(s, X, Y, true);   // «Око сумрака», over the crowd
        if (T(s.chmN)) { if (!s.over) chmOver(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("chm", StringComparison.Ordinal)) chmFx(s, f, X, Y); }   // «Пропасть за спиной»
        if (T(s.hdgN)) { if (s.hdg != null) hdgSigns(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("hdg", StringComparison.Ordinal)) hdgFx(s, f, X, Y); }   // «Живая изгородь»
        if (T(s.pnkId)) pnkAir(s, X, Y);   // «Займи пенёк»
        if (T(s.wrmId)) wrmAir(s, X, Y);   // «Холодно — горячо»
        if (T(s.kntN)) { if (s.kntMud > s.t) kntMuddy(s, X, Y); if (s.knt != null) kntAir(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("knt", StringComparison.Ordinal)) kntFx(f, X, Y); }   // «Кто кого перетянет»
        if (T(s.vltN)) { if (s.vlt != null) vltAir(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("vlt", StringComparison.Ordinal)) vltFx(f, X, Y); }   // «Чехарда»
        if (T(s.spdN)) { if (s.spud != null && !s.over) spudOver(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("spd", StringComparison.Ordinal)) spudFx(f, X, Y); }   // «Горячая картошка»
        if (s.grief != null && !s.over) griefOver(s, X, Y);   // «Горе верёвочкой»
        if (s.grief != null) foreach (var f in s.fx) if (f.type.StartsWith("grf", StringComparison.Ordinal)) griefFx(f, X, Y);
        if (s.apart != null && !s.over) apartOver(s, X, Y);   // «Душа нараспашку»
        if (T(s.apartN)) foreach (var f in s.fx) if (f.type.StartsWith("apt", StringComparison.Ordinal)) apartFx(f, X, Y);
        if (T(s.oddN) && !s.over) oddOver(s, X, Y);   // «Чёт и нечет»
        if (s.giant != null && !s.over) giantOver(s, X, Y);   // «Спящий великан»
        if (T(s.giantN)) drawRiled(s, X, Y);
        if (s.belt != null && !s.over) beltOver(s, X, Y);   // «Дырявый пояс»
        if (T(s.beltGrabs)) beltEager(s, X, Y);
        drawCharms(s, X, Y);
        drawRanks(s, X, Y);
        drawFrights(s, X, Y);
        if (T(s.rick) && s.rick.embers.Count > 0) drawRickEmbers(s, X, Y);   // Скирда: burning tufts in the air
        if (s.stats.cuckoo > 0) drawCuckoo(s, X, Y);   // Часы с кукушкой
        if (s.smanBalls.Count > 0) drawSmanBalls(s, X, Y);   // Снеговик: his snowballs
        if (s.organ != null) orgAir(s, X, Y);   // Хрустальный орган: its notes
        if (s.gate != null) gateAir(s, X, Y);   // Ворота заставы: its torches' glow, the chest off the tower
        if (s.turnip != null) turnipOver(s, X, Y);   // Репка: where to take hold
        if (s.sneeze != null) sneezeSign(s, X, Y);   // Чих к правде
        if (T(s.oxoSeq) && !s.over) oxoAir(s, X, Y);   // Крестики-нолики
        if (T(s.panN) && !s.over) panAir(s, X, Y);   // Сковорода
        if (!s.over) papAir(s, X, Y);   // Чистый лист
        if (s.rub != null && !s.over) rubAir(s, X, Y);   // Рубаха наизнанку
        if (s.daisy != null && !s.over) dsyAir(s, X, Y);   // Любит, не любит
        if (s.slumber != null && !s.over) slmAir(s, X, Y);   // Летал во сне
        if (s.eagle != null && !s.over) eglAir(s, X, Y);   // Орёл или решка
        if (s.guest != null && !s.over) gstAir(s, X, Y);   // Упала вилка
        if (s.rooster != null && !s.over) dawnAir(s, X, Y);   // Третьи петухи
        if (s.crane != null && !s.over) craneAir(s, X, Y);   // Журавлиный клин
        if (s.flax != null) flxAir(s, X, Y);   // Полудница: what she is told, her great sickle
        if (s.jins.Count > 0) jinAir(s, X, Y);   // Джинн: the palms, and he himself in the hero's service
        if (s.knives.Count > 0) vlkAir(s, X, Y);   // Волкодлак: the knife in the air
        if (s.stoveAir.Count > 0) stoveAirDraw(s, X, Y, false);   // Печь-погорелица: loaves and coals in the air
        if (s.hosSeen > 0) hosAir(s, X, Y);   // Костяной пожарный
        if (s.mumSeen > 0) mumAir(s, X, Y);   // Мумия-размотайка
        if (s.ermSeen > 0) ermAir(s, X, Y);   // Горностай-фигурист
        if (s.rakH.Count > 0 || s.rakW.Count > 0 || s.rakP != null || s.t < s.rakTill) rakAir(s, X, Y);   // Рак-свистун: the whistles
        if (s.lacs.Count > 0) lacAir(s, X, Y);   // Кружевница: her threads
        if (s.lods.Count > 0) lodAir(s, X, Y);   // Железняк: the iron stirring and in flight
        if (s.hut != null) hutAir(s, X, Y);   // Избушка на курьих ножках: its smoke, its pies in the air
        if (s.bkh != null) bkhOver(s, X, Y);   // Бархан: its dust
        if (s.drake != null) drakeAir(s, X, Y);   // Драконье яйцо: the egg in his hands, the little dragon and its fire
        if (s.kas.Count > 0) kasAir(s, X, Y);   // Горшочек каши: steam and smell
        if (s.mlks.Count > 0) mlkAir(s, X, Y);   // Крынка молока: the jug, those it spits out
        if (T(s.muhN)) { if (s.muhFlat > 0 && !s.over && s.hero.fly == null) muhHero(s, X(s.hero.x), Y(s.hero.y)); foreach (var f in s.fx) if (f.type.StartsWith("muh", StringComparison.Ordinal)) muhFx(f, X, Y); if (s.muh != null) muhAir(s, X, Y); }   // Мухобойка
        if (T(s.emlN)) { if (s.eml != null) emlAir(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("eml", StringComparison.Ordinal)) emlFx(f, X, Y); }   // Емелина печь
        if (T(s.kosN)) { if (s.kos != null) kosAir(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("kos", StringComparison.Ordinal)) kosFx(f, X, Y); }   // Кощеев ларец
        if (T(s.btrN)) foreach (var f in s.fx) if (f.type.StartsWith("btr", StringComparison.Ordinal)) btrFx(f, X, Y);   // Тридцать три богатыря
        if (T(s.dvoN)) { dvoAir(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("dvo", StringComparison.Ordinal)) dvoFx(f, X, Y); }   // Двое из сумы
        if (T(s.kchN)) kchAir(s, X, Y);   // Качели
        if (T(s.krvN)) { if (s.krv != null) krvAir(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("krv", StringComparison.Ordinal)) krvFx(f, X, Y); }   // Каравай
        if (T(s.trlN)) { if (s.trl != null) trlAir(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("trl", StringComparison.Ordinal)) trlFx(f, X, Y); }   // Вагонетки
        if (T(s.jstN)) { if (s.jst != null) jstAir(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("jst", StringComparison.Ordinal)) jstFx(f, X, Y); }   // Призрачный турнир
        if (T(s.krsN)) { if (s.krs != null) krsAir(s, X, Y); foreach (var f in s.fx) if (f.type.StartsWith("krs", StringComparison.Ordinal)) krsFx(f, X, Y); }   // Карусель на льду
        if (s.sph != null) sphAir(s, X, Y);   // Каменный сфинкс: the tablets, the question, the paw
        if (s.swnN > 0) swnAir(s, X, Y);   // Царевна-лягушка: her swans, the arrow, the two signs
        if (s.anv != null) anvAir(s, X, Y);   // Небесная кузня: the hammer
        if (s.saw != null) sawAirDraw(s, X, Y);   // Подкидная доска: the arrow over its high end, its chest
        if (s.samovar != null || s.briskT > 0) samAir(s, X, Y);   // Самовар: cones in the air, smoke and steam
        if (s.omens.Contains("cat")) { drawJinx(s, X, Y); if (s.cat != null) drawCat(s, X, Y); }   // Чёрная кошка: the jinxed, and the cat running across
        if (s.iris != null && !s.over) irisAir(s, X, Y);   // Радуга
        if (s.china != null && !s.over) chinaAir(s, X, Y);   // Посуда к счастью
        if (s.salt != null && !s.over) saltAir(s, X, Y);   // Просыпанная соль
        if (s.debt != null && !s.over) drawBill(s, X, Y);   // Отсрочка
        if (s.comet != null && !s.over && !(s.shaft != null && s.shaft.ride != null)) cometStar(s, X, Y);   // Хвостатая звезда
        if (s.zodiac != null && !s.over) zodiacStars(s, X, Y);   // Созвездие
        if (s.fork != null && !s.over) forkSigns(s, X, Y);   // Распутье: the signs over the roads
        if (T(s.thralls)) drawThralls(s, X, Y);
        if (T(s.murkN) || T(s.hatN) || T(s.needleHid)) drawMurkMarks(s, X, Y);
        if (T(s.hatN)) drawHat(s, X, Y);   // Шапка-невидимка
        drawRings(s, X, Y);
        drawBlasts(s, X, Y);
        if (T(s.gusN)) jigSigns(s, X, Y);   // Гусли-самогуды
        if (s.beads.Count > 0) beadGlints(s, X, Y);   // Стеклянные бусы
        foreach (var G in s.thbs) thbSigns(s, G, X, Y);   // Элита-напёрсточница
        if (T(s.cufN)) { foreach (var f in s.fx) if (f.type.StartsWith("cuf", StringComparison.Ordinal)) cufFx(s, f, X, Y); if (s.cuf != null) cufSigns(s, X, Y); }   // «Цу-е-фа»
        if (T(s.brsN)) brsSigns(s, X, Y);   // Элита-рисовальщица
        if (T(s.wepN)) wepSigns(s, X, Y);   // Элита-несмеяна
        if (T(s.skpN)) foreach (var e in s.enemies) if (T(e.skpSt) && !e.dead) skpSigns(s, e, X, Y);   // Элита со скакалкой
        if (T(s.stlN)) foreach (var e in s.enemies) if (e.stlSt == "lift" && !e.dead) stlSigns(s, e, X, Y);   // Элита на ходулях
        if (s.doors.Count > 0) doorSigns(s, X, Y);   // Элита-привратница
        if (T(s.soloN)) foreach (var e in s.enemies) if (soloOn(e)) soloSign(s, e, X, Y);   // Гусляр
        if (s.salRows.Count > 0 || s.salute != null) saluteSky(s, X, Y);   // Потешные огни
        if (s.fern != null && !s.over) fernEyes(s, X, Y);   // Цвет папоротника

        // Знак ловчего: the marked foe, over the night and the crowd
        if (!double.IsNaN(s.markId)) for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (e.marked && !e.dead) { drawMark(s, e, X, Y); break; } }

        // enemy orbs
        l.globalCompositeOperation = "lighter";
        if (s.stats.veil > 0) {   // Туманная вуаль: a ring of mist drifting slowly round the hero, where the foes' shots slow down
          var C = CONFIG.hero.veil; var R = (C.r + C.rPer * s.stats.veil) * s.stats.area * PPU; var hx = X(s.hero.x); var hy = Y(s.hero.y); int n = 18;
          for (int i = 0; i < n; i++) {
            var a = (double)i / n * PI * 2 + s.t * 0.22 + Sin(s.t * 0.7 + i * 2.3) * 0.08; var rr = R * (0.93 + 0.07 * Sin(s.t * 1.3 + i * 1.7));
            glow(hx + Cos(a) * rr, hy + Sin(a) * rr, 10 + (i % 3) * 2, "rgba(190,210,236,A)", 0.15 + 0.05 * Sin(s.t * 2.1 + i));
          }
        }
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || T(z.kind)) continue;
          var zx = X(z.x); var zy = Y(z.y);
          if (zx < -12 || zy < -12 || zx > W + 12 || zy > H + 12) continue;
          if (z.veiled) glow(zx, zy, 11, "rgba(200,220,244,A)", 0.28);   // caught in the mist: a pale haze round it
          if (z.arrow) { glow(zx, zy, 7, "rgba(255,210,140,A)", 0.3); continue; }
          if (z.quill) continue;
          if (z.glass) { glow(zx, zy, 7, "rgba(255,150,215,A)", 0.45); continue; }   // Передразница's splinters
          if (z.drop) { glow(zx, zy, 5, "rgba(150,225,255,A)", 0.3); continue; }   // Водомерка's spray
          if (T(z.numb)) {   // Ледяная ворожея's hex: a cold glow, snow dust left hanging behind it
            glow(zx, zy, 13 + Sin(s.t * 9 + z.x) * 1.5, "rgba(140,210,255,A)", 0.6);
            for (int k = 1; k <= 5; k++) {
              var q = hash(k, Floor(z.t * 20)); var tx = X(z.x - z.vx * 0.05 * k) + (q - 0.5) * 4; var ty = Y(z.y - z.vy * 0.05 * k) + (hash(Floor(z.t * 20), k) - 0.5) * 4;
              l.fillStyle = ("rgba(220,245,255," + ((0.6 - k * 0.1).toFixed(2)) + ")"); l.fillRect(Round(tx), Round(ty), 1, 1);
            }
            continue;
          }
          glow(zx, zy, 10 + Sin(s.t * 12 + z.x) * 1.5, "rgba(255,50,100,A)", 0.55);
          for (int k = 1; k <= 3; k++) {
            l.fillStyle = ("rgba(255,90,140," + JsNum.ToString((0.5 - k * 0.13)) + ")");
            l.fillRect(Round(X(z.x - z.vx * 0.04 * k)) - 1, Round(Y(z.y - z.vy * 0.04 * k)) - 1, 3 - (k > 1 ? 1 : 0), 3 - (k > 1 ? 1 : 0));
          }
        }
        if (s.fliesT > 0) {   // Банка светлячков: soft yellow-green glows circling the hero, each blinking on its own beat
          var F = CONFIG.props.flies; double fade = Min(1, s.fliesT / 1.5);
          for (int i = 0; i < F.n; i++) {
            var (x, y) = flyPos(s, i); double fx = Round(X(x)); double fy = Round(Y(y)); var b = 0.55 + 0.45 * Sin(s.t * 7 + i * 2.1);
            glow(fx, fy, 9, "rgba(210,255,110,A)", 0.7 * b * fade);
            l.fillStyle = ("rgba(200,255,110," + ((0.35 * b * fade).toFixed(3)) + ")"); l.fillRect(fx - 2, fy - 1, 4, 2); l.fillRect(fx - 1, fy - 2, 2, 4);
            l.fillStyle = ("rgba(250,255,215," + (((0.6 + 0.4 * b) * fade).toFixed(3)) + ")"); l.fillRect(fx - 1, fy - 1, 2, 2);
          }
        }
        l.globalCompositeOperation = "source-over";
        for (var (l_y, i_y) = (s.hazards, 0); i_y < l_y.Count; i_y++) { var z = l_y[i_y]; if (!z.dead && z.kind == "sun") drawSunBeam(s, z, X, Y); }
        foreach (var z in s.hazards) if (!z.dead && z.kind == "jet") drawJet(s, z, X, Y);
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z]; if (!z.dead && z.kind == "quarrel") drawQuarrel(s, z, X, Y); }
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z]; if (!z.dead && z.kind == "burr" && !z.lay) drawBurr(s, z, X, Y); }   // Репейная элита: burrs in flight
        if (!(s.freezeT > 0)) for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (e.trait == "leech" && e.sipIn && !e.dead) leechStream(s, e, X, Y); }   // Элита-пиявка drinking
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z]; if (!z.dead && z.kind == "serp") drawSerp(s, z, X, Y); }   // Жница: sickles on their loops
        if (s.plague != null) plagueCloud(s, X, Y);   // Саранча: the haze round a swarm
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z]; if (!z.dead && !T(z.kind)) {
          if (z.arrow) drawArrow(X(z.x), Y(z.y), z.vx, z.vy);
          else if (z.quill) drawQuill(X(z.x), Y(z.y), z.vx, z.vy);
          else if (z.glass) { double vl = Or(Hypot(z.vx, z.vy), 1); glassShard(X(z.x), Y(z.y), z.vx / vl, z.vy / vl, 8); }   // Передразница
          else if (z.drop) {   // a drop of marsh water: a pale streak behind it, a white glint on top
            double zx = Round(X(z.x)), zy = Round(Y(z.y)), vl = Or(Hypot(z.vx, z.vy), 1);
            l.fillStyle = "rgba(160,214,236,0.45)"; l.fillRect(Round(zx - z.vx / vl * 2.5), Round(zy - z.vy / vl * 2.5), 1, 1);
            l.fillStyle = "#8cc8e4"; l.fillRect(zx - 1, zy - 1, 2, 2);
            l.fillStyle = "#ffffff"; l.fillRect(zx - 1, zy - 1, 1, 1);
          }
          else if (T(z.numb)) {
            double zx = Round(X(z.x)); double zy = Round(Y(z.y));
            snowflake(zx, zy, 5.5, s.t * 5 + z.x);
            l.fillStyle = "#ffffff"; l.fillRect(zx - 1, zy - 1, 2, 2);
          }
          else spr("hex", Floor(s.t * 8), X(z.x), Y(z.y));
        } }

        // Огненный дождь: stones fall from the upper left onto their marks
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "meteor") continue;
          var q = 1 - z.t / z.life; var mx = X(z.x) - q * 60; var my = Y(z.y) - q * 150;
          if (q > 0.8 || mx < -20 || my < -20 || mx > W + 20 || my > H + 20) continue;
          l.globalCompositeOperation = "lighter";
          glow(mx, my, 16, "rgba(255,120,40,A)", 0.5);
          l.globalCompositeOperation = "source-over";
          spr("meteor", Floor(s.t * 12) % 2, mx - 4, my - 4);
        }

        // Глыба стража: boulders tumble through the air to their marks, a shadow growing on the ground below
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "boulder") continue;
          double q = Min(1, z.t / z.life); var gx = X(z.x0 + (z.x - z.x0) * q); var gy = Y(z.y0 + (z.y - z.y0) * q); var arc = 4 * q * (1 - q) * 38 + (1 - q) * z.h0 * PPU;
          if (gx < -30 || gy < -90 || gx > W + 30 || gy > H + 30) continue;
          shadow(Round(gx), Round(gy), Round(10 + 10 * q));
          drawBoulder(gx, gy - arc, z.by, Floor(z.t * 9 + z.seed * 4));
        }

        // Кикимора: clumps of mire arc through the air to their marks, a shadow sliding over the ground below
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "muckball") continue;
          double q = Min(1, z.t / z.life); var gx = X(z.x0 + (z.x - z.x0) * q); var gy = Y(z.y0 + 12 + (z.y - z.y0 - 12) * q); var arc = 4 * q * (1 - q) * 34 + (1 - q) * 12 * PPU;
          if (gx < -30 || gy < -60 || gx > W + 30 || gy > H + 30) continue;
          shadow(Round(gx), Round(gy), 4);
          muckBlob(Round(gx), Round(gy - arc), 1, s.t);
        }

        // Белка-шишкомёт: pine cones arc through the air to their marks, tumbling, a small shadow below; the bounce is a low hop
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "cone") continue;
          double q = Min(1, z.t / z.life); var top = T(z.hop) ? 9 : 30; var gx = X(z.x0 + (z.x - z.x0) * q); var gy = Y(z.y0 + (z.y - z.y0) * q);
          var arc = 4 * q * (1 - q) * top + (1 - q) * z.h0 * PPU;
          if (gx < -20 || gy < -60 || gx > W + 20 || gy > H + 20) continue;
          shadow(Round(gx), Round(gy), T(z.hop) ? 5 : 3 + Round(3 * q));
          spr("cone", Floor(z.t * (T(z.hop) ? 18 : 12) + z.seed * 4) * (z.ux < 0 ? -1 : 1), gx, gy - arc - 3);
        }

        // Обвал: grit and pebbles trickle from the roof into the oval, thicker as it gives way
        if (T(s.cave)) {
          var c = s.cave; var C = CONFIG.cavein; double k = Min(1, c.t / c.life); var R = c.r * PPU; var cx = X(c.x); var cy = Y(c.y); double sd = Floor(c.seed * 1000);
          for (int i = 0, n = (int)(6 + Round(k * 18)); i < n; i++) {
            var ph = (c.t / 0.5 + hash(i, sd)) % 1; var a = hash(i + 50, sd + 7) * 6.283; double d = Sqrt(hash(i + 90, sd + 3)) * 0.9;
            double gx = Round(cx + Cos(a) * R * d); double gy = Round(cy + Sin(a) * R * d * C.squash); double y = Round(gy - (1 - ph) * 90);
            if (gx < -4 || gx > W + 4 || gy < -4 || y > H + 4) continue;
            l.fillStyle = T(i % 5) ? "#6a6480" : "#c8a8ff";
            l.fillRect(gx, y, T(i % 3) ? 1 : 2, T(i % 3) ? 2 : 3);
            if (ph > 0.88) { l.fillStyle = "rgba(170,160,200,0.55)"; l.fillRect(gx - 2, gy, 5, 1); l.fillRect(gx - 1, gy - 1, 3, 1); }   // a puff where it lands
          }
        }

        }
    }
}
