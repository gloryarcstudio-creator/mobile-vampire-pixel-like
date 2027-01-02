// render.js draw(): DrawFx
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
        static void drawEffects(Game s)
        {
        // effects
        if (T(s.chalk)) chalkVeil(s, X, Y);   // Обережный мел: the line glows through the crowd on it
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (!e.dead && e.state == "sight" && e.aimLock && T(ENEMIES[e.type].siege)) {   // a held aim shows through the crowd on its line
          var P = ENEMIES[e.type].siege; double ux = Cos(e.aimA); double uy = Sin(e.aimA); var ex = X(e.x); var ey = Y(e.y); var n = P.nose * PPU; var len = P.len * PPU;
          l.strokeStyle = ("rgba(255," + (T(Floor(s.t * 16) % 2) ? 220 : 90) + "," + (T(Floor(s.t * 16) % 2) ? 180 : 70) + ",0.5)"); l.lineWidth = 1;
          l.beginPath(); l.moveTo(ex + ux * n, ey + uy * n); l.lineTo(ex + ux * len, ey + uy * len); l.stroke();
        } }
        drawBits(X, Y);
          for (var (l_f, i_f) = (s.fx, 0); i_f < l_f.Count; i_f++) { var f = l_f[i_f]; _ = drawFx1(s, f) || drawFx2(s, f) || drawFx3(s, f) || drawFx4(s, f); }
        for (var (l_f, i_f) = (s.fx, 0); i_f < l_f.Count; i_f++) { var f = l_f[i_f];
          if (f.type == "tongue") {   // a tongue of the holy flame lashing out past the circle: shoots out, then falls back
            var k = f.t / f.life; double @out = Min(1, k / 0.35); var fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
            var x0 = X(f.x); var y0 = Y(f.y) + 2; var x1 = X(f.tx); var y1 = Y(f.ty) - 2; var len = Or(Hypot(x1 - x0, y1 - y0), 1);
            var nx = -(y1 - y0) / len; var ny = (x1 - x0) / len; var col = f.phx ? new[] { "#7a1236", "#d2304a", "#ff7a5a", "#ffd27a" } : new[] { "#6e180c", "#ff7a24", "#ffc54a", "#fff3b8" };
            var steps = Ceil(len); var reach = @out * (k < 0.6 ? 1 : 1 - (k - 0.6) * 1.2); double lit = Floor(f.t * 30);
            l.globalAlpha = fade;
            l.globalCompositeOperation = "lighter";   // a warm glow along the tongue
            for (int i = 0; i <= steps * reach; i += 6) { var q = i / steps; glow(Round(x0 + (x1 - x0) * q), Round(y0 + (y1 - y0) * q), 7 - q * 3, f.phx ? "rgba(255,80,110,A)" : "rgba(255,150,50,A)", 0.35 * fade); }
            l.globalCompositeOperation = "source-over";
            var pts = new List<double[]>();
            for (int i = 0; i <= steps * reach; i++) {
              var q = i / steps; var wob = Sin(q * 8 + f.t * 40 + (Or(f.seed, 0))) * 3 * q * (1 - q) * 2;
              pts.Add(new double[] { Round(x0 + (x1 - x0) * q + nx * wob), Round(y0 + (y1 - y0) * q + ny * wob), q < 0.3 ? 4 : q < 0.6 ? 3 : 2 });
            }
            l.fillStyle = col[0]; for (var (l_pt, i_pt) = (pts, 0); i_pt < l_pt.Count; i_pt++) { var pt = l_pt[i_pt]; double px = pt[0], py = pt[1], w = pt[2]; l.fillRect(px - (ToInt32(w) >> 1) - 1, py - (ToInt32(w) >> 1) - 1, w + 2, w + 2); }   // dark rim first   // dark rim first
            for (var (l_pt, i_pt) = (pts, 0); i_pt < l_pt.Count; i_pt++) { var pt = l_pt[i_pt]; double px = pt[0], py = pt[1], w = pt[2]; l.fillStyle = col[1]; l.fillRect(px - (ToInt32(w) >> 1), py - (ToInt32(w) >> 1), w, w); }
            for (int i = 0; i < pts.Count; i++) { double px = pts[i][0], py = pts[i][1], w = pts[i][2]; if (w > 2) { l.fillStyle = col[(i + lit) % 5 < 2 ? 3 : 2]; l.fillRect(px - (ToInt32(w) >> 1) + 1, py - (ToInt32(w) >> 1) + 1, w - 2, w - 2); } else if ((i + lit) % 3 == 0) { l.fillStyle = col[2]; l.fillRect(px, py, 1, 1); } }
            if (@out >= 1 && k < 0.6) {   // it bites: a burst at the tip
              l.globalCompositeOperation = "lighter"; glow(x1, y1, 9, f.phx ? "rgba(255,90,110,A)" : "rgba(255,170,60,A)", 0.55 * (1 - k / 0.6)); l.globalCompositeOperation = "source-over";
              l.fillStyle = col[3];
              for (int i = 0; i < 4; i++) { var a = i * 1.57 + f.t * 9; l.fillRect(Round(x1 + Cos(a) * (2 + k * 8)), Round(y1 + Sin(a) * (2 + k * 8) * 0.7), 1, 1); }
            }
            l.globalAlpha = 1;
          } else if (f.type == "quarrelloose") {   // the crossbow looses: dust kicked up at the nose, the string's snap in two short lines
            var k = f.t / f.life; var x = X(f.x); var y = Y(f.y); double ux = Cos(f.a); double uy = Sin(f.a);
            l.globalAlpha = 1 - k;
            for (int i = 0; i < 5; i++) { var a = f.a + PI + (i - 2) * 0.5; var r = 3 + k * 9; l.fillStyle = T(i % 2) ? "#d8c8a8" : "#f4ecd8"; l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r * 0.7), 2, 1); }
            l.fillStyle = "#ffffff";
            foreach (var sd in new double[] { -3, 3 }) for (int i = 2; i < 7; i++) l.fillRect(Round(x + ux * i - uy * sd), Round(y + uy * i + ux * sd), 1, 1);
            l.globalAlpha = 1;
          } else if (f.type == "quarrelhit") {   // it went through: splinters and a spark flung on along its flight
            var k = f.t / f.life; var x = X(f.x); var y = Y(f.y);
            l.globalAlpha = 1 - k;
            for (int i = 0; i < 6; i++) {
              var a = f.a + (i - 2.5) * 0.32; var r = 2 + k * (10 + i * 2);
              l.fillStyle = i % 3 == 0 ? "#fff2c8" : f.foeHit ? "#e0d6c0" : "#ff7a6a";
              l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r), i % 3 == 0 ? 2 : 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "arrowfoe") {   // Мёртвый стрелок: an arrow stuck in a foe that was in its way, quivering, a few chips off it
            var k = f.t / f.life; double x = Round(X(f.x)); double y = Round(Y(f.y)) - 4; double ca = Cos(f.a), sa = Sin(f.a); var wob = f.t < 0.25 ? Sin(f.t * 70) * (1 - f.t / 0.25) : 0;
            l.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
            for (int i = 1; i <= 6; i++)   // the shaft out behind the tip, then the fletching
            {
              double px = Round(x - ca * i * PPU * 0.6 - sa * wob * i * 0.3), py = Round(y - sa * i * PPU * 0.6 + ca * wob * i * 0.3);
              l.fillStyle = i < 5 ? "#6a4a2a" : "#d8d0c0"; l.fillRect(px, py, 1, 1);
              if (i >= 5) { l.fillStyle = "#a89c88"; l.fillRect(px + (sa > 0 ? 1 : -1), py + (ca > 0 ? -1 : 1), 1, 1); }
            }
            if (k < 0.5) for (int i = 0; i < 3; i++)   // chips of old bone
            {
              double q = k / 0.5, an = f.a + PI + (i - 1) * 0.8;
              l.fillStyle = "#e8e0cc"; l.fillRect(Round(x + Cos(an) * (2 + q * 6)), Round(y + Sin(an) * (2 + q * 6) + q * q * 4), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "locrise") {   // Саранча: chaff and bits of ear thrown up where a swarm leaves the ground or comes down
            double k = f.t / f.life;
            for (int i = 0; i < 16; i++) {
              double a = hash(i, f.seed) * 6.28, R = (4 + hash(i, f.seed + 1) * 14) * PPU * (0.5 + k * 0.7), z = Sin(PI * Min(1, k * 1.15)) * (6 + hash(i, f.seed + 2) * 12);
              double x = Round(X(f.x) + Cos(a) * R), y = Round(Y(f.y) + 5 + Sin(a) * R * 0.55 - z);
              l.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4;
              l.fillStyle = "#5a3c14"; l.fillRect(x, y + 1, 2, 1); l.fillStyle = i % 3 != 0 ? "#f2d078" : "#fff2b8"; l.fillRect(x, y, i % 2 != 0 ? 2 : 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "locpeck") {   // Саранча: a rook has one: the beak's flash, a green leg and a wing falling
            double k = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y));
            if (k < 0.3) { l.fillStyle = "#ffffff"; l.fillRect(x - 2, y, 5, 1); l.fillRect(x, y - 2, 1, 5); }
            l.globalAlpha = 1 - k * k;
            for (int i = 0; i < 6; i++) {
              double a = i * 1.05 + 0.4, R = 3 + k * (7 + i % 3 * 3);
              l.fillStyle = i % 2 != 0 ? "#2a4a18" : "#a8d850"; l.fillRect(Round(x + Cos(a) * R), Round(y + Sin(a) * R * 0.7 + k * k * 9), i % 3 != 0 ? 1 : 2, i % 3 != 0 ? 2 : 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "harvcut") {   // Жница's sickle cut: a pale slash across its way, a few red (or straw) flecks flung on
            double k = f.t / f.life, x = X(f.x), y = Y(f.y), ca = Cos(f.a), sa = Sin(f.a);
            l.globalAlpha = 1 - k;
            for (int i = -4; i <= 4; i++) {   // the slash, bowed a little
              double bow = (16 - i * i) * 0.12, px = x + ca * i * 1.2 - sa * bow, py = y + sa * i * 1.2 + ca * bow;
              l.fillStyle = Abs(i) < 2 ? "#ffffff" : "#c8d2e6"; l.fillRect(Round(px), Round(py), 1, 1);
            }
            for (int i = 0; i < 5; i++) {
              double a = f.a + (i - 2) * 0.4, r = 3 + k * (8 + i * 2);
              l.fillStyle = f.foeHit ? "#e8d6a8" : "#ff6a5a"; l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "serpfall") {   // its reaper fell: the sickle drops and lies in the stubble, then fades
            double k = f.t / f.life, x = X(f.x), y = Y(f.y) + Min(1, f.t / 0.2) * 6;
            l.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
            pxEllipse(l, x, Y(f.y) + 8, 3, 1, "rgba(10,6,14,0.35)");
            spr("serp", 1, x, y, false, false);
            l.globalAlpha = 1;
          } else if (f.type == "quarrelstuck") {   // spent, it sticks in the ground at the end of its flight, quivering, then fades
            var k = f.t / f.life; double x = Round(X(f.x)); double y = Round(Y(f.y)) + 4; var dx = Cos(f.a) >= 0 ? 1 : -1; var wob = f.t < 0.4 ? Round(Sin(f.t * 60) * (1 - f.t / 0.4)) : 0;
            l.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
            l.fillStyle = "rgba(30,20,14,0.35)"; l.fillRect(x - 2, y, 5, 1);
            for (int i = 0; i < 8; i++) { var px = x - dx * Round(i * 0.7) + (i > 4 ? wob : 0); var py = y - i; l.fillStyle = i < 6 ? "#3a2414" : "#d8483a"; l.fillRect(px, py, 1, 1); l.fillStyle = i < 6 ? "#8a5a30" : "#f0e6d0"; l.fillRect(px + dx, py, 1, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "sunsear") {   // Солнцелов's light burns: a white-hot fleck, a puff of smoke going up, sparks (more on the hero)
            var k = f.t / f.life; var x = Round(X(f.x)); var y = Round(Y(f.y)); var n = f.foeHit ? 2 : 4;
            if (k < 0.3) { l.fillStyle = "#fffbe0"; l.fillRect(x - 1, y - 1, 3, 2); }
            l.globalAlpha = 1 - k;
            l.fillStyle = "#6a5e52"; l.fillRect(x - 1, Round(y - 3 - k * 10), 2, 2); l.fillRect(x + 1, Round(y - 6 - k * 12), 1, 1);
            for (int i = 0; i < n; i++) {
              var a = -PI / 2 + (i - (n - 1) / 2.0) * 0.7;
              l.fillStyle = T(i % 2) ? "#ffd27a" : "#ff8a30";
              l.fillRect(Round(x + Cos(a) * k * 9), Round(y + Sin(a) * k * 9 + k * k * 6), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "graze") {   // a foe's shot just missed the hero: pale wind streaks trail it as it flies on
            var k = f.t / f.life; var vl = Or(Hypot(f.vx, f.vy), 1); var ux = f.vx / vl; var uy = f.vy / vl;
            var hx = X(f.x + f.vx * f.t); var hy = Y(f.y + f.vy * f.t); var len = 14 + k * 10;
            l.globalAlpha = 1 - k * k;
            foreach (var (sd, from) in new (double, double)[] { (-3.5, 5), (0, 8), (3.5, 5) }) {   // three speed lines, the middle one starting further back
              for (double i = from; i < len + (T(sd) ? 0 : 4); i++) {
                double px = Round(hx - ux * i - uy * sd); double py = Round(hy - uy * i + ux * sd);
                l.fillStyle = i < from + 5 ? "#ffffff" : "#bfe6ff"; l.fillRect(px, py, 1, 1);
              }
            }
            l.globalAlpha = 1;
          } else if (f.type == "ringhit") {   // the ring struck the hero: a sharp white ring and violet chips flying off
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.globalAlpha = 1 - k;
            l.strokeStyle = "#f2ecff"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, 4 + k * 14, 2 + k * 7, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 6; i++) { var a = (double)i / 6 * PI * 2 + 0.3; var d = 3 + k * 12; l.fillStyle = T(i % 2) ? "#d4c0ff" : "#9a72e8"; l.fillRect(Round(cx + Cos(a) * d), Round(cy - 4 + Sin(a) * d * 0.6 - k * 4), 2, 2); }
            l.globalAlpha = 1;
          } else if (f.type == "bindsnap") {   // a chain snaps: a spark, and its links fly apart and drop
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.globalCompositeOperation = "lighter"; glow(cx, cy, 8 + k * 10, "rgba(255,180,70,A)", 0.55 * (1 - k)); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - k * k;
            for (int i = 0; i < 6; i++) {
              var a = (double)i / 6 * PI * 2 + 0.4; var d = 3 + k * 13; double px = Round(cx + Cos(a) * d); double py = Round(cy + Sin(a) * d * 0.7 + k * k * 12);
              l.fillStyle = CHAIN_DARK; l.fillRect(px - 1, py - 1, 3, 3);
              l.fillStyle = T(i % 2) ? CHAIN_HI : CHAIN_LO; l.fillRect(px - 1, py - 1, 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "mend") {   // a healed foe: pink crosses float up off it
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - f.r * PPU;
            l.globalAlpha = 1 - k * k;
            for (int i = 0; i < 3; i++) {
              double q = Min(1, k * 1.4 + i * 0.12); double px = Round(cx + (i - 1) * 5 + Sin(q * 6 + i) * 1.5); double py = Round(cy - 2 - q * 14 - i * 3);
              l.fillStyle = "#120a1c"; l.fillRect(px - 2, py - 1, 5, 3); l.fillRect(px - 1, py - 2, 3, 5);
              l.fillStyle = i == 1 ? "#ffffff" : "#ff9ad0"; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
            }
            l.globalAlpha = 1;
          } else if (f.type == "spark") {
            l.globalAlpha = 1 - f.t / f.life;
            l.fillStyle = f.c;
            var sz = f.t < f.life * 0.4 ? 2 : 1;
            l.fillRect(X(f.x), Y(f.y), sz, sz);
            l.globalAlpha = 1;
          } else if (f.type == "zap") {
            var rng = makeRng(f.seed + Floor(s.t * 30));
            var tx = X(f.x); var ty = Y(f.y);
            var chain = !double.IsNaN(f.fromX);
            var sx0 = chain ? X(f.fromX) : tx + (rng() - 0.5) * 30; var sy0 = chain ? Y(f.fromY) : 0;
            var pts = new List<double[]> { new[] { sx0, sy0 } };
            var steps = chain ? 5 : 9;
            for (int i = 1; i <= steps; i++) {
              var k = (double)i / steps;
              pts.Add(new[] { sx0 + (tx - sx0) * k + (i < steps ? (rng() - 0.5) * (chain ? 8 : 14) : 0), sy0 + (ty - sy0) * k });
            }
            var fade = 1 - f.t / f.life;
            l.globalAlpha = fade;
            foreach (var (col, wdt) in new (string, double)[] { ("rgba(90,170,255,0.45)", 5), ("rgba(170,225,255,0.9)", 2), ("#ffffff", 1) }) {
              l.strokeStyle = col; l.lineWidth = wdt; l.beginPath();
              for (int i = 0; i < pts.Count; i++) { if (T(i)) l.lineTo(pts[i][0], pts[i][1]); else l.moveTo(pts[i][0], pts[i][1]); } l.stroke();
            }
            l.globalAlpha = 1;
            l.globalCompositeOperation = "lighter";
            glow(tx, ty, 16 * fade + 6, "rgba(200,230,255,A)", 0.8);
            l.globalCompositeOperation = "source-over";
          }
        }
        }
        static bool drawFx1(Game s, Fx f)
        {
          if (f.type == "die" && !T(f.how)) {   // the chunks take over; the foe only flashes white for a moment
            if (f.t > 0.06 || DEATH_KIND[f.sprite] == "spirit") return true;
            var sp = SP[f.sprite][0]; var ek = f.elite ? eliteScale(f.sprite) : 1; double dw = Round(sp.w * ek); double dh = Round(sp.h * ek);
            l.drawImage(f.flip ? sp.wf : sp.wn, X(f.x) - Floor(dw / 2), Y(f.y) - Floor(dh / 2) - (ek - 1) * 4, dw, dh);
          } else if (f.type == "crown") {   // an elite's crown pops off and tumbles up, a ring of its gift's colour runs out
            var k = f.t / f.life; var sp = SP[f.sprite][0]; var ek = eliteScale(f.sprite); var sx = X(f.x); var top = Y(f.y) - Round(sp.h * ek / 2) - (ek - 1) * 4;
            var tc = Or(ELITE_GLOW[f.trait], "255,210,80");
            if (f.t < 0.4) {
              var q = f.t / 0.4; var R = 8 + 40 * Sqrt(q);
              l.strokeStyle = ("rgba(" + (tc) + "," + ((1 - q).toFixed(3)) + ")"); l.lineWidth = 2;
              l.beginPath(); l.ellipse(sx, Y(f.y) + 4, R, R * 0.78, 0, 0, PI * 2); l.stroke();
            }
            var up = 30 * (1 - (1 - k) * (1 - k)); double wob = Cos(k * PI * 5); double w = Max(1, Round(7 * Abs(wob)));
            var cx = Round(sx + k * 6 * (f.x % 2 < 1 ? 1 : -1)); double cy = Round(top - 5 - up);
            l.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
            l.fillStyle = wob > 0 ? "#ffd54a" : "#c99a1e";   // turning over: the inside is darker
            l.fillRect(cx - (ToInt32(w) >> 1), cy + 1, w, 2);
            if (w >= 5) { l.fillRect(cx - (ToInt32(w) >> 1), cy - 1, 1, 2); l.fillRect(cx, cy - 2, 1, 3); l.fillRect(cx + (ToInt32(w) >> 1), cy - 1, 1, 2); }
            if (Floor(f.t * 14) % 3 == 0) { l.fillStyle = "#fff6c8"; l.fillRect(cx + 4, cy - 3, 1, 1); l.fillRect(cx - 4, cy + 3, 1, 1); }   // a glint
            l.globalAlpha = 1;
          } else if (f.type == "die") {
            var k = f.t / f.life; var sp = SP[f.sprite][0];
            double dw = Round(sp.w * (1 + k * 0.5)); double dh = Max(1, Round(sp.h * (1 - k)));
            l.globalAlpha = 1 - k;
            l.drawImage(f.flip ? sp.wf : sp.wn, X(f.x) - Floor(dw / 2), Y(f.y) + Floor((double)sp.h / 2) - dh, dw, dh);
            l.globalAlpha = 1;
          } else if (f.type == "blown") {   // Ветряной оберег: a foe's shot torn apart, its bits flung outward on the wind
            var k = f.t / f.life; var d = Or(Hypot(f.vx, f.vy), 1); var ux = f.vx / d; var uy = f.vy / d; var cx = X(f.x); var cy = Y(f.y);
            l.globalAlpha = 1 - k; l.fillStyle = "#eef8ff";
            for (int i = 0; i < 3; i++) { var o = (i - 1) * 3; var r = 2 + k * 12 + i * 2; l.fillRect(Round(cx + ux * r - uy * o), Round(cy + uy * r + ux * o), 2, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "spores") {   // Гриб-пылевик: a cloud of spores bursts out in a cone (all round for Грибница), drifts on and thins away
            var k = f.t / f.life; var n = f.ring ? 44 : 18; double grow = Min(1, 0.25 + k * 2.6); var cx = X(f.x); var cy = Y(f.y) - 3;
            l.globalAlpha = 0.16 * (1 - k); l.fillStyle = "#e6f08c";   // the haze of the whole cloud, so its shape reads on grass and snow alike
            l.beginPath(); if (f.ring) l.arc(cx, cy, f.r * PPU * grow, 0, PI * 2); else { l.moveTo(cx, cy); l.arc(cx, cy, f.r * PPU * grow, f.a - f.arc, f.a + f.arc); l.closePath(); }
            l.fill();
            for (int i = 0; i < n; i++) {
              var u = hash(i, f.seed); var v = hash(i + 41, f.seed); var a = f.ring ? (i + u * 0.8) / n * PI * 2 : f.a + (u * 2 - 1) * f.arc * 0.95;
              var d = f.r * (0.12 + 0.88 * v) * grow; double x = Round(X(f.x + Cos(a) * d)); double y = Round(Y(f.y + Sin(a) * d) - 3 - k * 5);
              double pr = Max(2, Round((1.8 + v * 2.6) * (0.75 + k * 0.6)));   // fluffy: the far ones swell as they drift
              l.globalAlpha = 0.9 * (1 - k * k);
              void blob(double q, /*?*/ object c)
              {   // round-ish
                l.fillStyle = c;
                l.fillRect(x - q + 1, y - q, q * 2 - 2, q * 2);
                l.fillRect(x - q, y - q + 1, q * 2, q * 2 - 2);
              }
              blob(pr + 1, "#3a4612");   // a dark rim
              blob(pr, i % 4 == 0 ? "#f4f8c4" : T(i % 3) ? "#d2e264" : "#aec448");
              l.fillStyle = "#fbffe6"; l.fillRect(x - pr + 2, y - pr + 1, Max(1, pr - 2), 1);   // lit from above
            }
            l.globalAlpha = 1;
          } else if (f.type == "sage") {   // Чаша мудреца: the crystal counted twice, its gold-rimmed twin rises off the hero's shoulder with «×2»
            var k = f.t / f.life; double cx = Round(X(f.x) + f.side * 9); double cy = Round(Y(f.y) - 12 - Min(1, k * 1.8) * 12);
            l.globalAlpha = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
            if (k < 0.35) {   // a gold glint runs out round it
              var r = 3 + k / 0.35 * 7; l.strokeStyle = "rgba(255,213,74," + (0.8 * (1 - k / 0.35)).toFixed(2) + ")"; l.lineWidth = 1;
              l.beginPath(); l.arc(cx + 0.5, cy + 0.5, r, 0, PI * 2); l.stroke();
            }
            l.globalCompositeOperation = "lighter"; glow(cx, cy, 7, "rgba(255,210,90,A)", 0.5 * (1 - k)); l.globalCompositeOperation = "source-over";   // a gold halo: not a crystal on the ground
            spr(f.c == "#ff6e5e" ? "gemRed" : f.c == "#8af06c" ? "gemGreen" : "gemBlue", 0, cx, cy);   // the crystal itself, so it is not taken for a coin
            digits(cx + f.side * 11, cy - 2, "×2", k < 0.12 ? "#ffffff" : "#ffd54a");
            l.globalAlpha = 1;
          } else if (f.type == "gulp") {   // Ненасытная элита: the swallowed foe is pulled into it, shrinking, with a green slaver trail
            var k = f.t / f.life; var e2 = k * k; var list = SP[f.sprite]; var im = T(list) ? list[0] : null;
            if (im != null) {
              var x = X(f.x + (f.tx - f.x) * e2); var y = Y(f.y + (f.ty - f.y) * e2) - Sin(k * PI) * 6; var q = 1 - 0.75 * e2;
              double w = Max(1, Round(im.w * q)); double hh = Max(1, Round(im.h * q));
              l.globalAlpha = 1 - 0.5 * k; l.drawImage(f.flip ? im.f : im.n, Round(x - w / 2), Round(y - hh / 2), w, hh);
              l.fillStyle = "#c8e040"; for (int i = 1; i <= 3; i++) { var b = Max(0, e2 - i * 0.12); l.fillRect(Round(X(f.x + (f.tx - f.x) * b)), Round(Y(f.y + (f.ty - f.y) * b)), 1, 1); }
              l.globalAlpha = 1;
              // the maw where the foe goes: two toothed jaws, wide open at first, snap shut as it arrives
              double jx = Round(X(f.tx)); double jy = Round(Y(f.ty)); double open = Round(6 * (1 - e2)) + 1;
              glow(jx, jy, 9, "rgba(205,235,60,A)", 0.55 * (1 - k * 0.6));
              l.fillStyle = "#2a3010"; l.fillRect(jx - 5, jy - open - 1, 11, 1); l.fillRect(jx - 5, jy + open + 1, 11, 1);
              l.fillStyle = "#d6f04a"; l.fillRect(jx - 5, jy - open, 11, 1); l.fillRect(jx - 5, jy + open, 11, 1);
              for (int i = -4; i <= 4; i += 2) { l.fillRect(jx + i, jy - open + 1, 1, 1); l.fillRect(jx + i + 1, jy + open - 1, 1, 1); }
            }
          } else if (f.type == "twang") {   // Серебряная нить rings: the thread shivers between its pegs, bright, the wave dying out
            var k = f.t / f.life; var ax = X(f.x); var ay = Y(f.y) - 5; var bx = X(f.x2); var by = Y(f.y2) - 5; var L = Or(Hypot(bx - ax, by - ay), 1);
            var nx = -(by - ay) / L; var ny = (bx - ax) / L; var A = 3 * (1 - k); double m = Max(2, Round(L / 22)); double steps = Max(8, Round(L / 3));
            var col = f.evo ? "255,226,150" : "235,244,255";
            l.globalCompositeOperation = "lighter";
            glow((ax + bx) / 2, (ay + by) / 2, Min(24, L / 2 + 4), ("rgba(" + (col) + ",A)"), 0.14 * (1 - k));
            l.globalCompositeOperation = "source-over";
            l.lineWidth = 1;
            foreach (var (w, c) in new (double, string)[] { (2, ("rgba(" + (col) + "," + ((0.35 * (1 - k)).toFixed(2)) + ")")), (1, ("rgba(255,255,255," + ((0.95 * (1 - k)).toFixed(2)) + ")")) }) {
              l.strokeStyle = c; l.lineWidth = w; l.beginPath();
              for (int j = 0; j <= steps; j++) {
                var q = j / steps; double o = Sin(q * PI * m + f.t * 70) * Sin(q * PI) * A;
                var x = ax + (bx - ax) * q + nx * o; var y = ay + (by - ay) * q + ny * o;
                if (T(j)) l.lineTo(x, y); else l.moveTo(x, y);
              }
              l.stroke();
            }
            l.lineWidth = 1;
            for (int i = 0; i < 4; i++) {   // sparks shaken off it
              var q = (hash(i, f.seed) * 0.8 + 0.1); var d = k * 8; var sx = ax + (bx - ax) * q; var sy = ay + (by - ay) * q; var sg = T(i % 2) ? 1 : -1;
              l.globalAlpha = 1 - k; l.fillStyle = T(i % 2) ? "#ffffff" : f.evo ? "#ffd98a" : "#cfe0ff";
              l.fillRect(Round(sx + nx * d * sg), Round(sy + ny * d * sg + k * 3), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "pegout") {   // a peg's time is up: it pulls out of the ground and flakes away into silver dust
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            for (int i = 0; i < 6; i++) {
              var a = (double)i / 6 * PI * 2 + 0.4; var d = 2 + k * 7;
              l.globalAlpha = 1 - k; l.fillStyle = T(i % 2) ? "#ffffff" : f.evo ? "#ffd98a" : "#b8c8e6";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy - 4 + Sin(a) * d * 0.6 - k * 6), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "ropesnap") {   // Снежные ловчие: the rope bites: ice chips burst off round his feet
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            for (int i = 0; i < 8; i++) {
              var a = (double)i / 8 * PI * 2; var d = 3 + k * 12;
              l.globalAlpha = 1 - k; l.fillStyle = T(i % 2) ? "#ffffff" : "#9fd4ff";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.5 - k * 4), 1, 1);
            }
            l.strokeStyle = ("rgba(220,244,255," + ((0.8 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, 4 + k * 10, 1.6 + k * 4, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1;
          } else if (f.type == "ropedrop") {   // its mate fallen, the rope shatters into ice dust where it hung
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            for (int i = 0; i < 7; i++) {
              var x = cx + (i - 3) * 4 + Sin(i * 2.1) * 2; var y = cy + 1 + k * 8 + (i % 2) * 2;
              l.globalAlpha = 1 - k; l.fillStyle = T(i % 3) ? "#cfeeff" : "#ffffff"; l.fillRect(Round(x), Round(y), 2, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "geyserjet") {   // Гейзеры: the column of steam shoots up, stands, then tears into drifting cloud; spray falls round it
            var C = CONFIG.geyser; var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); double up = Min(1, f.t / 0.12); var stand = f.t < C.blow;
            var top = 78 * up; var fade = stand ? 1 : 1 - (f.t - C.blow) / (f.life - C.blow);
            for (int j = 0; j <= 10; j++) {
              var q = (double)j / 10; var y = cy - 2 - q * top - (stand ? 0 : (f.t - C.blow) * 30 * q); double wob = Sin(f.t * 14 + j * 1.7 + f.seed * 9) * (1 + q * 2);
              var r = 4 + q * 5 + (stand ? 0 : (f.t - C.blow) * 14);
              l.globalAlpha = Max(0, fade * (0.9 - q * 0.25));
              pxEllipse(l, cx + wob, y + 1, r, r * 0.8, "#a9bfca");
              pxEllipse(l, cx + wob - 1, y - 1, r * 0.85, r * 0.65, "#eef7fa");
            }
            if (stand) {   // white core and the splash at its foot
              l.globalAlpha = 0.9; l.fillStyle = "#ffffff"; l.fillRect(Round(cx) - 1, Round(cy - top), 3, Round(top));
              pxEllipse(l, cx, cy, 10 + f.t * 20, 3.5 + f.t * 6, "rgba(230,244,250,0.5)");
            }
            l.fillStyle = "#e4f2f8";
            for (int i = 0; i < 14; i++) {   // spray flung out, falling back
              var a = (hash(ToInt32(f.seed * 100), i) - 0.5) * 2.4 - PI / 2; var v = 40 + hash(i, ToInt32(f.seed * 100)) * 50; var t = f.t;
              var x = cx + Cos(a) * v * t * 1.2; var y = cy - top * 0.7 * up + Sin(a) * v * t + 160 * t * t;
              if (y > cy + 6) continue;
              l.globalAlpha = 1 - k; l.fillRect(Round(x), Round(y), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "springopen") {   // Горячий источник breaks out: the snow heaves and bursts in white clods, steam puffs out
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            for (int i = 0; i < 10; i++) {
              var a = (double)i / 10 * PI * 2 + f.seed * 5; double q = Min(1, k * 1.5); var d = 4 + q * (10 + hash(i, 61) * 8);
              l.globalAlpha = 1 - k; l.fillStyle = T(i % 3) ? "#f2f6fc" : "#b8c4d8";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.62 - Sin(PI * q) * 8), 2, 2);
            }
            for (int i = 0; i < 4; i++) { var q = Min(1, k * 1.2 + i * 0.08); l.globalAlpha = 0.55 * (1 - q); pxEllipse(l, cx + (i - 1.5) * 4, cy - 2 - q * 16, 3 + q * 5, 2 + q * 3, "#eef4f8"); }
            l.globalAlpha = 1;
          } else if (f.type == "springfreeze") {   // the spring ices shut: a white flash on the crust, a few ice glints, the last breath of steam
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = CONFIG.hotspring.r * PPU;
            l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = "#ffffff"; l.lineWidth = 1;   // the crust's rim flashes white
            l.beginPath(); l.ellipse(cx, cy, R * (1 + k * 0.15), R * CONFIG.hotspring.squash * (1 + k * 0.15), 0, 0, PI * 2); l.stroke();
            l.fillStyle = "#ffffff";
            for (int i = 0; i < 5; i++) { var a = (double)i / 5 * PI * 2 + f.seed * 3; var d = R * 0.5; l.globalAlpha = (1 - k) * (T(Floor(f.t * 20 + i) % 2) ? 1 : 0.4); l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.62), 1, 1); }
            l.globalAlpha = 0.4 * (1 - k); pxEllipse(l, cx, cy - 4 - k * 14, 3 + k * 5, 2 + k * 3, "#eef4f8");
            l.globalAlpha = 1;
          } else if (f.type == "chalkdraw") {   // Обережный мел: the circle is drawn: a white ring runs out to the line, chalk dust kicked up on it
            var k = f.t / f.life; var C = CONFIG.props.chalk; var cx = X(f.x); var cy = Y(f.y); var R = C.r * PPU * (0.55 + 0.5 * Min(1, k * 2));
            l.globalAlpha = 0.85 * (1 - k); l.strokeStyle = "#fffbea"; l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy, R, R * C.squash, 0, 0, PI * 2); l.stroke();
            l.fillStyle = "#f4efe0";
            for (int i = 0; i < 12; i++) {
              var a = (double)i / 12 * PI * 2 + 0.2; var d = C.r * PPU;
              l.globalAlpha = 0.7 * (1 - k); l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * C.squash - k * 8 - (i % 3)), T(i % 2) ? 2 : 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "chalkspark") {   // a foe pressing on the line: white-gold sparks thrown back out, a bright stroke on the line
            var k = f.t / f.life; var q = CONFIG.props.chalk.squash; var cx = X(f.x); var cy = Y(f.y); double ux = Cos(f.a); double uy = Sin(f.a) * q;
            l.globalAlpha = 1 - k; l.fillStyle = "#ffffff";
            for (int d = -3; d <= 3; d++) l.fillRect(Round(cx - uy * d * 1.2), Round(cy + ux * d * 0.8), 1, 1);
            l.fillStyle = "#ffe9a8";
            for (int i = 0; i < 3; i++) {
              var sp = (i - 1) * 0.6; var d = 2 + k * 7;
              l.fillRect(Round(cx + (ux - uy * sp) * d), Round(cy + (uy + ux * sp * q) * d - Sin(PI * k) * 2), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "chalkshot") {   // a shot crumbles on the line: a white star where it struck, a puff of chalk dust, chips falling
            var k = f.t / f.life; double cx = Round(X(f.x)); double cy = Round(Y(f.y));
            if (k < 0.4) {
              var q = 1 - k / 0.4; double a = Round(2 + q * 4);
              l.globalAlpha = q; l.fillStyle = "#ffffff";
              l.fillRect(cx - a, cy, a * 2 + 1, 1); l.fillRect(cx, cy - a, 1, a * 2 + 1); l.fillRect(cx - 1, cy - 1, 3, 3);
            }
            l.globalAlpha = 0.7 * (1 - k); pxEllipse(l, cx, cy - k * 4, 2.5 + k * 6, 2 + k * 4, "#f6f2e4");
            l.fillStyle = "#fffbe8";
            for (int i = 0; i < 6; i++) { var a = (double)i / 6 * PI * 2 + 0.5; var d = 3 + k * 8; l.globalAlpha = 1 - k; l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.6 + k * k * 8), 1, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "chalkgone") {   // the circle wears out: the line flares and a bright ring runs out over the crowd it throws back, then chalk dust drifts up
            var k = f.t / f.life; var C = CONFIG.props.chalk; var cx = X(f.x); var cy = Y(f.y); var R = C.r * PPU;
            if (k < 0.5) {
              var q = k / 0.5; var rr = R + C.flare * PPU * q;
              l.globalCompositeOperation = "lighter";
              l.globalAlpha = 0.9 * (1 - q); l.strokeStyle = "#fff6d0"; l.lineWidth = 2;
              l.beginPath(); l.ellipse(cx, cy, rr, rr * C.squash, 0, 0, PI * 2); l.stroke();
              l.globalAlpha = 0.6 * (1 - q); l.lineWidth = 1;
              l.beginPath(); l.ellipse(cx, cy - 2, rr * 0.92, rr * 0.92 * C.squash, 0, 0, PI * 2); l.stroke();
              l.globalCompositeOperation = "source-over";
            }
            l.globalAlpha = 0.5 * (1 - k); l.strokeStyle = "#f6f2e4"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, R, R * C.squash, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 10; i++) {
              var a = (double)i / 10 * PI * 2 + 0.3;
              l.globalAlpha = 0.45 * (1 - k); pxEllipse(l, cx + Cos(a) * R, cy + Sin(a) * R * C.squash - k * 10, 1.5 + k * 3, 1 + k * 2, "#efeadb");
            }
            l.globalAlpha = 1;
          } else if (f.type == "springsplash") {   // stepping in: drops jump up round the feet
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.fillStyle = "#c8f6f0";
            for (int i = 0; i < 8; i++) { var a = (double)i / 8 * PI * 2; var d = 3 + k * 9; l.globalAlpha = 1 - k; l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.6 - Sin(PI * k) * 6), 1, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "springheal") {   // warming up: a small green cross and a wisp of steam rise off the hero
            var k = f.t / f.life; double cx = Round(X(f.x) + Sin(f.x * 3 + f.y) * 4); double cy = Round(Y(f.y) - 10 - k * 12);
            l.globalAlpha = 1 - k * k;
            l.fillStyle = "#1e5a2a"; l.fillRect(cx - 2, cy - 1, 5, 3); l.fillRect(cx - 1, cy - 2, 3, 5);
            l.fillStyle = "#7cf08a"; l.fillRect(cx - 1, cy, 3, 1); l.fillRect(cx, cy - 1, 1, 3);
            l.globalAlpha = 0.3 * (1 - k); pxEllipse(l, cx + 4, cy + 4, 2 + k * 3, 1.5 + k * 2, "#eef4f8");
            l.globalAlpha = 1;
          } else if (f.type == "geyseropen") {   // the ground cracks open in a star and puffs of ash and steam break out
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.fillStyle = "#120c0e";
            for (int i = 0; i < 6; i++) {
              var a = (double)i / 6 * PI * 2 + f.seed * 6; double n = Round(Min(1, k * 1.6) * 12);
              for (int d = 2; d < n; d++) l.fillRect(Round(cx + Cos(a + Sin(d) * 0.15) * d), Round(cy + Sin(a + Sin(d) * 0.15) * d * 0.7), 1, 1);
            }
            for (int i = 0; i < 5; i++) {
              double q = Min(1, k * 1.3 + i * 0.05); var a = (double)i / 5 * PI * 2 + f.seed * 3;
              l.globalAlpha = 0.6 * (1 - q); pxEllipse(l, cx + Cos(a) * (4 + q * 10), cy + Sin(a) * (3 + q * 6) - q * 8, 2 + q * 4, 1.5 + q * 3, T(i % 2) ? "#7a6c66" : "#d8e4e8");
            }
            l.globalAlpha = 1;
          } else if (f.type == "geyserclose") {   // spent: the last steam sighs out and the crust settles
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            for (int i = 0; i < 3; i++) { l.globalAlpha = 0.45 * (1 - k); pxEllipse(l, cx + (i - 1) * 4, cy - 3 - k * (10 + i * 4), 2 + k * 4, 1.5 + k * 3, "#dfe8ec"); }
            l.globalAlpha = 1;
          } else if (f.type == "mortarup") {   // Летучая ступа: it leaps off the ground: a green ring runs out, dust and leaves whirl up after it
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = 8 + 34 * Sqrt(k);
            l.strokeStyle = $"rgba(160,255,140,{(0.9 * (1 - k)).toFixed(3)})"; l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 12; i++) {
              double a = (double)i / 12 * PI * 2 + k * 3, d = 6 + 16 * k + (i % 3) * 2;
              l.globalAlpha = 1 - k; l.fillStyle = i % 3 == 0 ? "#ecffd0" : i % 3 == 1 ? "#7fdc6a" : "#8a7a5a";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.45 - k * (14 + (i * 7) % 12)), i % 2 != 0 ? 2 : 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "forktake") {   // Распутье: the road taken flares up
            forkFx(s, f, X, Y);
          } else if (f.type == "swordcut" || f.type == "swordstick" || f.type == "swordgone") {   // Меч-кладенец
            swordFx(s, f, X, Y);
          } else if (f.type == "seineland") {   // Невод: it slaps down: a ring of dust, bits of grass jump up
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 6, Q = CONFIG.props.seine.squash, R = f.r * PPU * (0.9 + 0.25 * Sqrt(k));
            l.strokeStyle = $"rgba(255,236,190,{(0.7 * (1 - k)).toFixed(3)})"; l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy, R, R * Q, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 16; i++) {
              double a = (double)i / 16 * PI * 2 + hash(i, 4), z = Sin(PI * k) * (4 + 7 * hash(i, 6));
              l.globalAlpha = 1 - k; l.fillStyle = i % 3 != 0 ? "#b8ab8a" : "#8fae62";
              l.fillRect(Round(cx + Cos(a) * R), Round(cy + Sin(a) * R * Q - z), 2, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "matburst") {   // Элита-матрёшка: a shell in splinters
            matryBurstFx(f, X, Y);
          } else if (f.type == "matopen") {
            matryOpenFx(f, X, Y);
          } else if (f.type == "matfade") {
            matryFadeFx(f, X, Y);
          } else if (f.type == "toyburst") {   // Заводная элита: her spring breaks
            toyBurstFx(f, X, Y);
          } else if (f.type == "yokeheal") {   // Коромысло: living water
            yokeHealFx(s, f, X, Y);
          } else if (f.type == "vankapush") {   // Ванька-встанька
            vankaPushFx(f, X, Y);
          } else if (f.type == "yokehit") {
            yokeHitFx(f, X, Y);
          } else if (f.type == "scrap") {   // Лоскутница: a scrap of cloth flutters over to her
            scrapFx(s, f, X, Y);
          } else if (f.type == "stitch") {   // Портновская игла: it goes through a foe
            stitchFx(f, X, Y);
          } else if (f.type == "sewheap") {   // …the thread is pulled tight
            sewHeapFx(f, X, Y);
          } else if (f.type == "hareland") {   // Солнечный зайчик: where it lands the light splashes out: a flash, a pixel ring, rays that jump up
            double k = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)), R1 = f.r * PPU, q = Min(1, k / 0.35), R = R1 * (0.45 + 0.55 * Sqrt(q)), b = f.n != 0 ? 1 : 0.55; var C = HARE_RIM[f.moon ? 1 - hareMoon(s) : hareMoon(s)];
            l.globalCompositeOperation = "lighter";
            glow(x, y, R1 * 1.25, C[2], 0.6 * b * (1 - k));
            if (k < 0.4) { l.globalAlpha = 0.34 * b * (1 - k / 0.4); pxEllipse(l, x, y, Round(R), Round(R), C[0]); }
            l.globalCompositeOperation = "source-over";
            double n = Round(R * 2.6);
            for (int i = 0; i < n; i++) {
              if (k > 0.45 && hash(i, 5) < (k - 0.45) * 2.2) continue;
              double a = i / n * PI * 2;
              l.globalAlpha = b * Min(1, (1 - k) * 1.6); l.fillStyle = i % 3 != 0 ? C[0] : C[1];
              l.fillRect(Round(x + Cos(a) * R), Round(y + Sin(a) * R), 2, k < 0.3 ? 2 : 1);
            }
            if (f.n != 0) for (int i = 0; i < 10; i++) {
              double a = (i + hash(i, 17)) / 10 * PI * 2, d = R1 * (0.35 + 0.6 * Sqrt(k)), z = Sin(PI * Min(1, k * 1.15)) * (8 + 9 * hash(i, 23));
              l.globalAlpha = 1 - k; l.fillStyle = i % 2 != 0 ? C[1] : "#ffffff";
              l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d - z), 1, i % 2 != 0 ? 3 : 4);
            }
            l.globalAlpha = 1;
          } else if (f.type == "glassbreak") {   // Зеркальщица: a mirror shatters: a white flash, a ring where the splinters reach, splinters of glass and gilt that fly out, turn and glint
            double k = f.t / f.life, x = X(f.x), y = Y(f.y), R1 = f.r * PPU, q = Min(1, k / 0.3);
            l.globalCompositeOperation = "lighter"; glow(x, y - 8, R1 * 1.1, "rgba(150,205,255,A)", 0.7 * Max(0, 1 - k / 0.45)); l.globalCompositeOperation = "source-over";
            if (q < 1) for (int i = 0; i < 44; i++) { double a = i / 44.0 * PI * 2, R = R1 * (0.3 + 0.7 * Sqrt(q)); l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#dff4ff" : "#8ec4f0"; l.fillRect(Round(x + Cos(a) * R), Round(y + Sin(a) * R), 2, 1); }
            for (int i = 0; i < 30; i++) {
              double a = (i + hash(i, f.seed)) / 30 * PI * 2, v = R1 * (0.5 + 0.6 * hash(i + 30, f.seed)), e = 1 - (1 - k) * (1 - k), z = Max(0, (14 + 40 * hash(i + 60, f.seed)) * k * 2 - 62 * k * k + 10 * (1 - k)), gx = Round(x + Cos(a) * v * e), gy = Round(y + Sin(a) * v * e - z), t = Floor(f.t * 16 + i) % 4;
              l.globalAlpha = Min(1, (1 - k) * 2.2); bool g = i % 5 == 0;
              l.fillStyle = g ? "#e09a1a" : t == 0 ? "#ffffff" : i % 2 != 0 ? "#a4d0ee" : "#d8f2ff";
              if (t == 0) l.fillRect(gx - 1, gy, 3, 1); else if (t == 1) { l.fillRect(gx, gy, 1, 1); l.fillRect(gx + 1, gy - 1, 1, 1); l.fillRect(gx - 1, gy + 1, 1, 1); } else if (t == 2) l.fillRect(gx, gy - 1, 1, 3); else { l.fillRect(gx, gy, 2, 1); l.fillRect(gx, gy - 1, 1, 1); }
            }
            l.globalAlpha = 1;
          } else if (f.type == "pilekick" || f.type == "pileend") { saltFx(f, X, Y);   // Просыпанная соль
          } else if (f.type == "cometmote") {   // Хвостатая звезда: a light goes up from the felled to the star
            cometMote(s, f, X, Y);
          } else if (f.type == "zodiac") {   // Созвездие: the figure flares white-blue, star dust rises inside it, a ray stands up at each star
            double k = f.t / f.life, a = 1 - k, flash = Max(0, 1 - f.t / 0.18); var H = f.pts;
            double x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
            foreach (var p in H) { x0 = Min(x0, p.x); x1 = Max(x1, p.x); y0 = Min(y0, p.y); y1 = Max(y1, p.y); }
            l.beginPath(); for (int i = 0; i < H.Count; i++) if (i > 0) l.lineTo(X(H[i].x), Y(H[i].y)); else l.moveTo(X(H[i].x), Y(H[i].y)); l.closePath();
            l.globalCompositeOperation = "lighter";
            l.fillStyle = "rgba(110,150,255," + (0.3 * a * a + 0.35 * flash).toFixed(3) + ")"; l.fill();
            l.lineJoin = "round";
            l.strokeStyle = "rgba(80,130,255," + (0.8 * a).toFixed(3) + ")"; l.lineWidth = 4; l.stroke();
            l.strokeStyle = "rgba(230,243,255," + (0.95 * a).toFixed(3) + ")"; l.lineWidth = 1; l.stroke();
            l.lineJoin = "miter";
            var dust = Min(90, Round((x1 - x0) * (y1 - y0) / 60));
            for (int i = 0; i < dust; i++) {   // star dust
              double x = x0 + hash(i, 11) * (x1 - x0), y = y0 + hash(i, 23) * (y1 - y0);
              if (!inZodiac(H, x, y, 0)) continue;
              double rise = k * (10 + 16 * hash(i, 5)), px = Round(X(x)), py = Round(Y(y) - rise), tw = Floor(f.t * 12 + i) % 3;
              l.fillStyle = "rgba(" + (T(tw) ? "169,205,255" : "255,255,255") + "," + (0.9 * a).toFixed(3) + ")";
              l.fillRect(px, py, 1, 1); if (tw == 0 && i % 3 == 0) { l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3); }
            }
            foreach (var p in H) {   // the rays
              double hgt = Round(46 * Min(1, k * 5) * a), px = Round(X(p.x)), py = Round(Y(p.y));
              glow(px, py, 14, "rgba(120,170,255,A)", 0.7 * a);
              l.fillStyle = "rgba(120,170,255," + (0.45 * a).toFixed(3) + ")"; l.fillRect(px - 1, py - hgt, 3, hgt);
              l.fillStyle = "rgba(255,255,255," + (0.85 * a).toFixed(3) + ")"; l.fillRect(px, py - hgt - 3, 1, hgt + 3);
            }
            l.globalCompositeOperation = "source-over";
          } else if (f.type == "rshfall" || f.type == "rshland" || f.type == "rshdust" || f.type == "rshup" || f.type == "rshthud" || f.type == "rshstar" || f.type == "rshgift") { rshFx(s, f, X, Y);   // Решето
          } else if (f.type == "sklhit" || f.type == "sklend" || f.type == "sklcut" || f.type == "sklcrumb" || f.type == "sklsnack") { sklFx(s, f, X, Y);   // Скалка
          } else if (f.type == "uhvhit" || f.type == "uhvfling" || f.type == "uhvland" || f.type == "uhvblock" || f.type == "uhvblow" || f.type == "uhvloaf") { uhvFx(s, f, X, Y);   // Ухват
          } else if (f.type == "bowloose" || f.type == "bowhit") { bowFx(f, X, Y);   // Тугой лук
          } else if (f.type == "grdswing" || f.type == "grdclack" || f.type == "grdstamp" || f.type == "grdshot") { grdFx(f, X, Y);   // Городки
          } else if (f.type == "snzgust" || f.type == "snzshot" || f.type == "snzbless") { sneezeFx(f, X, Y);   // Чих к правде
          } else if (f.type == "papset" || f.type == "papsink") { papFx(f, X, Y);   // Чистый лист
          } else if (f.type == "pancrumb" || f.type == "panflop" || f.type == "pancatch") { panFx(f, X, Y);   // Сковорода
          } else if (f.type == "oxomark") { oxoMark(f, X, Y);   // Крестики-нолики
          } else if (f.type == "oxodust") { oxoDust(f, X, Y);
          } else if (f.type.StartsWith("rub", StringComparison.Ordinal)) { rubFx(s, f, X, Y);   // Рубаха наизнанку
          } else if (f.type.StartsWith("dsy", StringComparison.Ordinal)) { dsyFx(f, X, Y);   // Любит, не любит
          } else if (f.type.StartsWith("slm", StringComparison.Ordinal)) { slmFx(f, X, Y);   // Летал во сне
          } else if (f.type.StartsWith("egl", StringComparison.Ordinal)) { eglFx(f, X, Y);   // Орёл или решка
          } else if (f.type.StartsWith("gst", StringComparison.Ordinal)) { gstFx(f, X, Y);   // Упала вилка
          } else if (f.type == "dwnsear" || f.type == "dwnburn" || f.type == "dwnshot") { dawnFx(f, X, Y);   // Третьи петухи
          } else if (f.type == "crnhit" || f.type == "crnshot" || f.type == "crncatch") { craneFx(f, X, Y);   // Журавлиный клин
          } else if (f.type == "depsit" || f.type == "deppost" || f.type == "depshot") { departFx(f, X, Y);   // Присядем на дорожку
          } else if (f.type == "chinasmash" || f.type == "chinawhole") { chinaFx(f, X, Y);   // Посуда к счастью
          } else if (f.type == "irispass" || f.type == "irisplop" || f.type == "irisback") { irisFx(f, X, Y);   // Радуга
          } else if (f.type == "lgup" || f.type == "lgland" || f.type == "lgpoof") { leagueFx(f, X, Y);   // Сапоги-скороходы
          } else if (f.type == "kasboom" || f.type == "kaseat" || f.type == "kasfed") { kasFx(f, X, Y);   // Горшочек каши
          } else if (f.type == "mlkspit" || f.type == "mlkdrop" || f.type == "mlksip") { mlkFx(f, X, Y);   // Крынка молока
          } else if (f.type == "sauhit" || f.type == "sauclang" || f.type == "sauripe" || f.type == "saueat") { sauFx(f, X, Y);   // Яблочко на блюдечке
          } else if (f.type == "turland" || f.type == "turfall") { turnipFx(f, X, Y);   // Репка
          } else if (f.type == "clothbite" || f.type == "clothshake") { clothFx(f, X, Y);   // Скатерть-самобранка
          } else if (f.type == "fernlit" || f.type == "fernout" || f.type == "fernburst") { fernFx(f, X, Y);   // Цвет папоротника
          } else if (f.type == "seineburst") {   // …and bursts: a golden ring, the torn strands and the corks fly, how many it held
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 2, Q = CONFIG.props.seine.squash, R1 = f.r * PPU, q = Min(1, k / 0.4), R = R1 * (0.4 + 0.95 * Sqrt(q));
            if (k < 0.3) { l.globalCompositeOperation = "lighter"; glow(cx, cy - 4, R1 * 1.3, "rgba(255,205,100,A)", 0.9 * (1 - k / 0.3)); l.globalCompositeOperation = "source-over"; }
            if (q < 1) {
              l.strokeStyle = $"rgba(90,40,10,{(0.6 * (1 - q)).toFixed(3)})"; l.lineWidth = 5; l.beginPath(); l.ellipse(cx, cy, R, R * Q, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = $"rgba(255,240,180,{(1 - q).toFixed(3)})"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, R, R * Q, 0, 0, PI * 2); l.stroke();
            }
            for (int i = 0; i < 26; i++) {   // strands, every fourth a cork
              double a = PI * 2 * (i + hash(i, 21)) / 26, v = 45 + 75 * hash(i, 4), tt = k * f.life, z = Max(0, (60 + 60 * hash(i, 9)) * tt - 210 * tt * tt), x = cx + Cos(a) * (R1 * 0.4 + v * tt), y = cy + Sin(a) * (R1 * 0.4 + v * tt) * Q - z;
              l.globalAlpha = Min(1, (1 - k) * 2);
              if (i % 4 == 0) { l.fillStyle = "#4a1512"; l.fillRect(Round(x) - 2, Round(y) - 2, 4, 4); l.fillStyle = "#d8503c"; l.fillRect(Round(x) - 1, Round(y) - 2, 3, 3); }
              else { l.fillStyle = i % 2 != 0 ? "#fbf1cc" : "#dcb060"; var w = Floor(f.t * 14 + i) % 4; for (int j = -2; j <= 2; j++) l.fillRect(Round(x) + (w == 1 ? 0 : j), Round(y) + (w == 0 ? 0 : w == 1 ? j : w == 2 ? j : -j), 1, 1); }
            }
            l.globalAlpha = 1;
            if (f.n >= 5) { var z = Round(Min(1, k * 5) * 8); l.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4; digits(cx, cy - R1 * Q - 12 - z, "×" + f.n, f.t < 0.08 ? "#ffffff" : "#ffe08a", 2); l.globalAlpha = 1; }   // how many it held
          } else if (f.type == "mortarland") {   // …and comes down: a flash of witch-fire, dust running out to the ring, the ground cracked, its staves flying
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), S = CONFIG.props.mortar.squash, R1 = f.r * PPU, q = Min(1, k / 0.45), R = R1 * (0.25 + 0.75 * Sqrt(q));
            l.globalAlpha = 0.75 * (1 - k); l.strokeStyle = "#1a1410"; l.lineWidth = 1;   // cracks
            for (int i = 0; i < 9; i++) {
              double a = (double)i / 9 * PI * 2 + 0.3; int n = 4;
              l.beginPath(); l.moveTo(cx, cy);
              for (int j = 1; j <= n; j++) { double d = R1 * (0.5 + 0.35 * hash(i, 5)) * j / n * Min(1, k * 7), b = a + (hash(i * 7 + j, 11) - 0.5) * 0.5; l.lineTo(cx + Cos(b) * d, cy + Sin(b) * d * S); }
              l.stroke();
            }
            l.globalAlpha = 1;
            if (k < 0.25) { l.globalCompositeOperation = "lighter"; glow(cx, cy - 4, 46, "rgba(150,255,140,A)", 0.8 * (1 - k / 0.25)); l.globalCompositeOperation = "source-over"; }
            if (q < 1) {
              l.strokeStyle = $"rgba(30,24,16,{(0.6 * (1 - q)).toFixed(3)})"; l.lineWidth = 4;
              l.beginPath(); l.ellipse(cx, cy, R, R * S, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = $"rgba(200,255,170,{(0.95 * (1 - q)).toFixed(3)})"; l.lineWidth = 2;
              l.beginPath(); l.ellipse(cx, cy, R, R * S, 0, 0, PI * 2); l.stroke();
            }
            for (int i = 0; i < 14; i++) {   // dust
              double a = (double)i / 14 * PI * 2 + hash(i, 3), d = R1 * (0.35 + 0.5 * hash(i, 8)) * Sqrt(Min(1, k * 1.6));
              l.globalAlpha = 0.55 * (1 - k); pxEllipse(l, cx + Cos(a) * d, cy + Sin(a) * d * S - k * 9, 3 + k * 5, 2 + k * 3.5, i % 2 != 0 ? "#b8ab92" : "#8f8472");
            }
            for (int i = 0; i < 12; i++) {   // staves and hoops
              double a = PI * 2 * (i + hash(i, 21)) / 12, v = 40 + 50 * hash(i, 4), tt = k * f.life, z = Max(0, (70 + 50 * hash(i, 9)) * tt - 190 * tt * tt), x = cx + Cos(a) * v * tt, y = cy + Sin(a) * v * tt * S - z, w = Floor(f.t * 14 + i) % 4;
              l.globalAlpha = Min(1, (1 - k) * 2.5); l.fillStyle = i % 4 == 3 ? "#8b98a8" : i % 2 != 0 ? "#a8754a" : "#5c3a22";
              if (w == 0) l.fillRect(Round(x) - 3, Round(y), 6, 2); else if (w == 2) l.fillRect(Round(x), Round(y) - 3, 2, 6);
              else for (int j = -2; j <= 2; j++) l.fillRect(Round(x) + j, Round(y) + (w == 1 ? j : -j), 2, 1);
            }
            l.globalAlpha = 1;
            if (f.n >= 5) { var z = Round(Min(1, k * 5) * 8); l.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4; digits(cx, cy - 46 - z, "×" + JsNum.ToString(f.n), f.t < 0.08 ? "#ffffff" : "#c8ff9a", 2); l.globalAlpha = 1; }   // how many it fell on
          } else if (f.type == "geyserland") {   // he comes down: a ring of ash runs out over the reach of the thud, dust kicks up
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = f.r * PPU * (0.35 + 0.65 * Sqrt(k));
            l.strokeStyle = ("rgba(30,22,24," + ((0.6 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 3;
            l.beginPath(); l.ellipse(cx, cy, R, R * 0.4, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = ("rgba(220,206,190," + ((0.85 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, R, R * 0.4, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 8; i++) {
              var a = (double)i / 8 * PI * 2; var d = R * (0.7 + 0.2 * (i % 2));
              l.globalAlpha = 0.5 * (1 - k); pxEllipse(l, cx + Cos(a) * d, cy + Sin(a) * d * 0.4 - k * 6, 2 + k * 3, 1.5 + k * 2, "#9a8a80");
            }
            l.globalAlpha = 1;
          } else if (f.type == "cacheopen") {   // Ржавый ключ: the lid bursts off the cache: a gold flash, clods and coins flung up
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.globalCompositeOperation = "lighter"; glow(cx, cy - 4, 30, "rgba(255,220,110,A)", 0.5 * (1 - k)); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 12; i++) {
              var a = -PI * (0.1 + 0.8 * hash(i, 7)); var v = 22 + hash(i, 3) * 26; var tt = k * 0.8;
              var x = cx + Cos(a) * v * tt * (T(i % 2) ? 1 : -1); var y = cy - 4 + Sin(a) * v * tt + 60 * tt * tt;
              l.globalAlpha = 1 - k; l.fillStyle = i % 3 == 0 ? "#ffd54a" : i % 3 == 1 ? "#5a3c22" : "#7c5634";
              l.fillRect(Round(x), Round(y), i % 3 == 0 ? 2 : 1, i % 3 == 0 ? 2 : 1);
            }
            l.globalAlpha = 0.8 * (1 - k); l.strokeStyle = "#ffe08a"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, 8 + k * 22, (8 + k * 22) * 0.45, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1;
          } else if (f.type == "fright") {   // Страшная личина: the foe takes fright: the mask flashes over it, shock lines burst out
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - Round(f.r * PPU);
            if (k < 0.6) spr("iDread", 0, cx, cy - 12 - Round(k * 8), false, false, (1 - k / 0.6) * 0.9);
            l.globalAlpha = 1 - k; l.fillStyle = "#d8b8ff";
            for (int i = 0; i < 6; i++) {
              var an = (double)i / 6 * PI * 2 + 0.3; var r0 = 6 + k * 6; var r1 = r0 + 3;
              for (int j = 0; j <= 3; j++) { var rr = r0 + (r1 - r0) * j / 3; l.fillRect(Round(cx + Cos(an) * rr), Round(cy + Sin(an) * rr * 0.8), 1, 1); }
            }
            l.globalAlpha = 1;
          } else if (f.type == "rankup") {   // «Матёрые»: a foe takes a rank: a red ring snaps in round it, a chevron rises off its head
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = f.r * PPU * (2 - 1 * k);
            l.globalAlpha = 1 - k; l.strokeStyle = f.k >= CONFIG.seasoned.max ? "#ffd54a" : "#ff4a4a"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, R, R * 0.8, 0, 0, PI * 2); l.stroke();
            rankMark(cx, Round(cy - f.r * PPU - 10 - k * 10), f.k >= CONFIG.seasoned.max ? "#ffd54a" : "#ff6a5a");
            l.globalAlpha = 1;
          } else if (f.type == "gyrerise") {   // Элита в каменном вихре: its stones tear up out of the ground round it: a ring of dust, clods flying out
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); double R = Round(f.r * PPU * (0.5 + k * 0.7));
            l.globalAlpha = 1 - k; l.strokeStyle = "#c8b08a"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, R, R * 0.8, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 8; i++) { var an = (double)i / 8 * PI * 2; var d = R + 2 + k * 6; l.fillStyle = T(i % 2) ? "#6e4a30" : "#8a7458"; l.fillRect(Round(cx + Cos(an) * d), Round(cy + Sin(an) * d * 0.8 - Sin(k * PI) * 6), 2, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "gyrechip" || f.type == "gyreregrow") {   // a blow chips a stone: grey flakes spray off it; a stone grows back: a puff of dust
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 7; var chip = f.type == "gyrechip";
            l.globalAlpha = 1 - k;
            for (int i = 0; i < 5; i++) { var an = i * 1.3 + (f.x % 3); var d = 2 + k * (chip ? 7 : 5); l.fillStyle = chip ? (T(i % 2) ? "#bcc2d8" : "#595d7c") : "#a89070"; l.fillRect(Round(cx + Cos(an) * d), Round(cy + Sin(an) * d * 0.7 + (chip ? k * k * 6 : -k * 3)), 1, 1); }
            if (chip && k < 0.3) { l.fillStyle = "#ffffff"; l.fillRect(cx, cy - 1, 1, 3); l.fillRect(cx - 1, cy, 3, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "gyrebreak" || f.type == "gyrefall") {   // a stone split by blows flies apart along its way; one whose elite fell drops and crumbles
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var brk = f.type == "gyrebreak";
            if (brk) {
              var tx = -Sin(f.a); double ty = Cos(f.a) * 0.8;   // on along the whirl
              for (int i = 0; i < 4; i++) {
                var sp = 6 + i * 3; var ox = (i - 1.5) * 2; double x = Round(cx + tx * sp * k * 2 + ox * k * 3); double y = Round(cy - 7 + ty * sp * k * 2 + k * k * 10 - Sin(k * PI) * 4);
                l.globalAlpha = 1 - k * k; l.fillStyle = "#1f2030"; l.fillRect(x - 1, y - 1, 5, 4); l.fillStyle = T(i % 2) ? "#bcc2d8" : "#868ca8"; l.fillRect(x, y, 3, 2);
              }
              if (k < 0.25) { l.globalAlpha = 1 - k * 4; l.fillStyle = "#ffffff"; l.fillRect(cx - 4, cy - 8, 9, 1); l.fillRect(cx, cy - 12, 1, 9); l.fillRect(cx - 2, cy - 10, 5, 5); }   // the crack's flash
              l.globalAlpha = (1 - k) * 0.6; l.fillStyle = "#c8b08a";
              for (int i = 0; i < 6; i++) l.fillRect(Round(cx + Cos(i) * (3 + k * 8)), Round(cy - 4 + Sin(i) * (2 + k * 4)), 1, 1);
            } else {
              double y = Round(cy - 7 + Min(1, k * 2.5) * 7);
              if (k < 0.45) spr("gyreStone", 4, cx, y, false, false, 1);
              l.globalAlpha = Max(0, 1 - k) * 0.7; l.fillStyle = "#8a7458";
              if (k >= 0.4) for (int i = 0; i < 6; i++) l.fillRect(Round(cx + (i - 2.5) * (1 + k * 3)), Round(cy - (i % 2) * k * 3), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "shackhit") {   // Кандальная элита: the cuff claps shut on the hero's ankle: an iron ring closing in, sparks, a white flash
            var k = f.t / f.life; var sp = SP[heroSprite(s)]; var cx = X(f.x); var cy = Y(f.y) + Round((double)(T(sp) ? sp[0].h : 20) / 2) - 3; var R = 4 + Round((1 - Min(1, k * 3)) * 8);
            l.globalAlpha = 1 - k;
            l.strokeStyle = "#1c2032"; l.lineWidth = 3; l.beginPath(); l.ellipse(cx, cy, R, R * 0.5, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "#d8e0f0"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, R, R * 0.5, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 6; i++) { var an = (double)i / 6 * PI * 2 + 0.3; var dd = 5 + k * 9; l.fillStyle = T(i % 2) ? "#ffd27a" : "#ffffff"; l.fillRect(Round(cx + Cos(an) * dd), Round(cy + Sin(an) * dd * 0.5 - Sin(k * PI) * 3), 1, 1); }
            if (k < 0.2) { l.globalAlpha = 1 - k * 5; l.fillStyle = "#ffffff"; l.fillRect(cx - 5, cy, 11, 1); l.fillRect(cx, cy - 3, 1, 7); }
            l.globalAlpha = 1;
          } else return false;
          return true;
        }
        static bool drawFx2(Game s, Fx f)
        {
          if (f.type == "shacksnap" || f.type == "shackfree") {   // the chain snaps (a dash): links fly apart from the middle, a flash at the cuff; it springs open (or its elite fell): the cuff falls off in two halves and the chain slithers back
            var k = f.t / f.life; var sp = SP[heroSprite(s)]; var hx = X(f.x); var hy = Y(f.y) + Round((double)(T(sp) ? sp[0].h : 20) / 2) - 3; var ex = X(f.ex); var ey = Y(f.ey) + 2;
            if (f.type == "shacksnap") {
              var mx = (hx + ex) / 2; var my = (hy + ey) / 2; var ux = hx - ex; var uy = hy - ey; var ul = Or(Hypot(ux, uy), 1); var nx = -uy / ul; var ny = ux / ul;
              if (k < 0.15) { l.globalAlpha = 1 - k / 0.15; l.strokeStyle = "#ffffff"; l.lineWidth = 2; l.beginPath(); l.moveTo(ex, ey); l.lineTo(hx, hy); l.stroke(); }   // the chain flashing white as it goes
              for (int i = 0; i < 12; i++) {   // links thrown out sideways and falling
                var u = (i + 0.5) / 12; var bx = ex + ux * u; var by = ey + uy * u; var side = (T(i % 2) ? 1 : -1) * (5 + (i * 7) % 6); var push = (u - 0.5) * 2;
                double x = Round(bx + nx * side * k * 3 + (ux / ul) * push * k * 14); double y = Round(by + ny * side * k * 3 + (uy / ul) * push * k * 14 + k * k * 16 - Sin(k * PI) * 7);
                l.globalAlpha = 1 - k * k; l.fillStyle = CHAIN_IRON[0]; l.fillRect(x - 2, y - 2, 5, 4); l.fillStyle = T(i % 2) ? CHAIN_IRON[1] : CHAIN_IRON[2]; l.fillRect(x - 1, y - 2, 3, 1); l.fillRect(x - 2, y - 1, 1, 2); l.fillRect(x + 2, y - 1, 1, 2);
              }
              if (k < 0.3) { l.globalAlpha = 1 - k / 0.3; l.fillStyle = "#ffffff"; l.fillRect(Round(mx) - 6, Round(my), 13, 1); l.fillRect(Round(mx), Round(my) - 6, 1, 13); l.fillRect(Round(mx) - 2, Round(my) - 2, 5, 5); l.fillRect(hx - 5, hy, 11, 1); }
            } else {
              var pts = new List<(double x, double y)>(); double m = 14; double upto = Round(m * (1 - k));   // the chain gone slack, pulled back to its elite link by link
              for (int i = 0; i <= upto; i++) { var u = i / m; pts.Add((ex + (hx - ex) * u, ey + (hy - ey) * u + Sin(u * PI) * 8)); }
              l.globalAlpha = Min(1, 1.6 - k * 1.6); ironLinks(pts, false);
              foreach (var side in new double[] { -1, 1 }) {   // the cuff's two halves dropping off his ankle
                double x = Round(hx + side * (4 + k * 10)); double y = Round(hy - Sin(Min(1, k * 2) * PI) * 4 + Min(1, k * 1.6) * 7);
                l.globalAlpha = 1 - k * k; l.fillStyle = CHAIN_IRON[0]; l.fillRect(x - 3, y - 1, 6, 3); l.fillStyle = CHAIN_IRON[2]; l.fillRect(x - 2, y - 1, 4, 1);
              }
              if (k < 0.2) { l.globalAlpha = 1 - k * 5; l.fillStyle = "#ffffff"; l.fillRect(hx - 4, hy - 1, 9, 1); }
            }
            l.globalAlpha = 1;
          } else if (f.type == "gyrehit") {   // a whirling stone strikes the hero: a dull grey burst
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 7; var R = 2 + Round(k * 5);
            l.globalAlpha = 1 - k; l.fillStyle = "#e8e0d0";
            for (int i = 0; i < 6; i++) { var an = (double)i / 6 * PI * 2; l.fillRect(Round(cx + Cos(an) * R), Round(cy + Sin(an) * R * 0.7), T(i % 2) ? 1 : 2, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "shaftopen" || f.type == "shaftfall") {   // Старая штольня: the floor gives way round a mouth (clods thrown out); falling in, a cloud of dust
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var open = f.type == "shaftopen"; var R = Round(open ? 9 + k * 12 : 10 + k * 10);
            l.globalAlpha = (1 - k) * (open ? 0.8 : 0.6); l.fillStyle = "#8a8098";
            if (!open) { l.beginPath(); l.ellipse(cx, cy - 2 - k * 6, R, R * 0.5, 0, 0, PI * 2); l.fill(); }
            l.strokeStyle = "#8a8098"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, R, R * 0.55, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 10; i++) {
              var an = (double)i / 10 * PI * 2 + (Or(f.seed, 0)) * 3; var d = R + 2; var hop = Sin(Min(1, k * 1.6) * PI) * (open ? 5 + (i % 3) * 3 : 2 + (i % 2) * 2);
              l.fillStyle = T(i % 3) ? "#4c475e" : T(i % 2) ? "#824c25" : "#6a6480"; l.fillRect(Round(cx + Cos(an) * d), Round(cy + Sin(an) * d * 0.55 - hop), T(i % 2) ? 2 : 1, T(i % 2) ? 2 : 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "shaftdive") {   // he drops in: dust puffs off the rim, a dark ring closes on the pit
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.globalAlpha = 1 - k; l.strokeStyle = "#05040a"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, 12 - k * 8, (12 - k * 8) * 0.5, 0, 0, PI * 2); l.stroke();
            l.fillStyle = "#a8a0b8";
            for (int i = 0; i < 8; i++) { var an = (double)i / 8 * PI * 2; var d = 10 + k * 8; l.fillRect(Round(cx + Cos(an) * d), Round(cy + Sin(an) * d * 0.5 - k * 5), 2, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "shaftburst") {   // rock bursts out of the mouth after him: a ring of dust, stones flung out, violet sparks
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 4; var R = Round(8 + k * CONFIG.shaft.burst * PPU);
            l.globalAlpha = 0.7 * (1 - k); l.strokeStyle = "#b8b0c8"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy + 4, R, R * 0.55, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1 - k;
            for (int i = 0; i < 12; i++) {
              var an = (double)i / 12 * PI * 2 + (Or(f.seed, 0)) * 6; var d = 4 + k * (24 + (i % 3) * 8); var x = Round(cx + Cos(an) * d); var y = Round(cy + Sin(an) * d * 0.55 - Sin(Min(1, k * 1.3) * PI) * (8 + (i % 4) * 3));
              if (i % 3 == 2) { l.fillStyle = "#d4c0ff"; l.fillRect(x, y, 1, 1); l.fillStyle = "#9a72e8"; l.fillRect(x + 1, y, 1, 1); }
              else { l.fillStyle = "#14121c"; l.fillRect(x - 1, y - 1, 4, 3); l.fillStyle = T(i % 2) ? "#4c475e" : "#6a6480"; l.fillRect(x, y - 1, 2, 1); }
            }
            l.globalAlpha = 1;
          } else if (f.type == "veinrise" || f.type == "veinsink") {   // Самоцветная жила breaks the floor: a ring of dust, rock clods thrown out; sinking, dust settles round it
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var rise = f.type == "veinrise"; var R = Round((rise ? 10 + k * 12 : 18 - k * 6));
            l.globalAlpha = (1 - k) * 0.8; l.strokeStyle = "#8a8098"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, R, R * 0.55, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 10; i++) {
              var an = (double)i / 10 * PI * 2 + (Or(f.seed, 0)) * 3; var d = R + 2 + (rise ? k * 8 : 0); var hop = rise ? Sin(Min(1, k * 1.6) * PI) * (5 + (i % 3) * 3) : 0;
              l.fillStyle = T(i % 3) ? "#4c475e" : "#6a6480"; l.fillRect(Round(cx + Cos(an) * d), Round(cy + Sin(an) * d * 0.55 - hop), T(i % 2) ? 2 : 1, T(i % 2) ? 2 : 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "packdrop") {   // Призрачный караван: a bundle knocked off a camel tumbles to the sand and bursts there
            double k = Min(1, f.t / (f.life * 0.7)); var x0 = X(f.x); var y0 = Y(f.y) - 24; var x1 = X(f.tx); var y1 = Y(f.ty) - 2;
            if (f.t < f.life * 0.7) spr("camelPack", f.kind == "gem" ? 2 : f.kind == "coin" ? 1 : 0, Round(x0 + (x1 - x0) * k), Round(y0 + (y1 - y0) * k - Sin(k * PI) * 9));
            else {   // a puff of sand and a glint where it burst
              var q = (f.t - f.life * 0.7) / (f.life * 0.3);
              l.globalAlpha = 1 - q; l.fillStyle = "#e8d2a0";
              for (int i = 0; i < 6; i++) { var an = i * 1.05 + f.seed * 6; l.fillRect(Round(x1 + Cos(an) * (2 + q * 7)), Round(y1 + Sin(an) * (1 + q * 3) - q * 2), 1, 1); }
              l.fillStyle = f.kind == "gem" ? "#9fe8ff" : f.kind == "coin" ? "#ffe48a" : "#ff8a8a"; l.fillRect(x1 - 2, y1 - 3, 5, 1); l.fillRect(x1, y1 - 5, 1, 5);
              l.globalAlpha = 1;
            }
          } else if (f.type == "veinchip") {   // a crystal knocked out of the vein flies in a low arc to where it lands, a sparkle where it broke off
            double k = Min(1, f.t / (f.life * 0.8)); var x0 = X(f.x); var y0 = Y(f.y) - 12; var x1 = X(f.tx); var y1 = Y(f.ty); double x = Round(x0 + (x1 - x0) * k); double y = Round(y0 + (y1 - y0) * k - Sin(k * PI) * 10);
            if (f.t < f.life * 0.8) {
              l.fillStyle = "#120a1c"; l.fillRect(x - 1, y - 1, f.heart ? 5 : 4, f.heart ? 5 : 4);
              l.fillStyle = f.heart ? "#d4c0ff" : f.dig ? "#c4f2ff" : "#9a72e8"; l.fillRect(x, y, f.heart ? 3 : 2, f.heart ? 3 : 2); l.fillStyle = "#ffffff"; l.fillRect(x, y, 1, 1);
              l.globalAlpha = 0.5; l.fillStyle = "#b89cff"; l.fillRect(Round(x0 + (x1 - x0) * k * 0.8), Round(y0 + (y1 - y0) * k * 0.8 - Sin(k * 0.8 * PI) * 10), 1, 1); l.globalAlpha = 1;
            }
            var q = f.t / f.life;
            if (q < 0.35) {   // where it broke off: a star of light and grit
              l.globalAlpha = 1 - q / 0.35; l.fillStyle = "#ffffff"; var R = f.heart ? 6 : 3;
              l.fillRect(x0 - R, y0, R * 2 + 1, 1); l.fillRect(x0, y0 - R, 1, R * 2 + 1);
              l.fillStyle = "#d4c0ff"; for (int i = 0; i < 5; i++) { var an = i * 1.26 + f.tx; l.fillRect(Round(x0 + Cos(an) * (3 + q * 14)), Round(y0 + Sin(an) * (2 + q * 9) + q * q * 10), 1, 1); }
              l.globalAlpha = 1;
            }
          } else if (f.type == "veinheart") {   // its heart out, the vein bursts with light and its rock falls apart
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 10;
            l.globalCompositeOperation = "lighter"; glow(cx, cy, 30, "rgba(180,150,255,A)", 0.8 * (1 - k)); l.globalCompositeOperation = "source-over";
            if (k < 0.5) { l.globalAlpha = 1 - k * 2; l.fillStyle = "#ffffff"; for (int i = 0; i < 8; i++) { var an = (double)i / 8 * PI * 2; var r0 = 6 + k * 20; var r1 = r0 + 6; l.fillRect(Round(cx + Cos(an) * r1), Round(cy + Sin(an) * r1 * 0.7), 1, 1); l.fillRect(Round(cx + Cos(an) * r0), Round(cy + Sin(an) * r0 * 0.7), 1, 1); } }
            l.globalAlpha = 1 - k;
            for (int i = 0; i < 8; i++) { var an = i * 0.8 + (Or(f.seed, 0)) * 5; var d = 6 + k * 16; var x = Round(cx + Cos(an) * d); var y = Round(cy + 6 + Sin(an) * d * 0.5 - Sin(Min(1, k * 2) * PI) * 6 + k * k * 8);
              l.fillStyle = "#14121c"; l.fillRect(x - 1, y - 1, 4, 3); l.fillStyle = T(i % 2) ? "#4c475e" : "#6a6480"; l.fillRect(x, y - 1, 2, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "charmrise") {   // Заговорённая элита: the stone breaks the ground: a jade flash, clods thrown aside
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.globalCompositeOperation = "lighter"; glow(cx, cy - 8, 22, "rgba(90,230,190,A)", 0.5 * (1 - k)); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 8; i++) {
              var an = (double)i / 8 * PI * 2 + 0.3; var d = 4 + k * 14;
              l.globalAlpha = 1 - k; l.fillStyle = T(i % 2) ? "#6a5a48" : "#8a7a66";
              l.fillRect(Round(cx + Cos(an) * d), Round(cy + Sin(an) * d * 0.45 - Sin(k * PI) * 6), 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "charmglance") {   // a blow glances off a charmed elite: a jade shell flashes round it, sparks skip off
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = f.r * PPU * 1.9 + 3 + k * 4;
            l.globalAlpha = 1 - k; l.strokeStyle = "#7ff0c8"; l.lineWidth = 1;
            l.beginPath(); for (int i = 0; i <= 6; i++) { var an = (double)i / 6 * PI * 2 + PI / 6; lineOrMove(T(i), cx + Cos(an) * R, cy + Sin(an) * R * 0.85); } l.stroke();
            l.fillStyle = "#dcfff2";
            for (int i = 0; i < 3; i++) { var an = (f.x * 7 + f.y * 3 + i * 2.1) % (PI * 2); l.fillRect(Round(cx + Cos(an) * (R + k * 8)), Round(cy + Sin(an) * (R + k * 8) * 0.85), 1, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "charmchip") {   // a weapon chips the stone: stone flakes and a jade spark fly off it
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 10;
            l.globalCompositeOperation = "lighter"; glow(cx, cy, 10, "rgba(90,230,190,A)", 0.45 * (1 - k)); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 5; i++) {
              var an = -PI / 2 + (i - 2) * 0.55; var d = 3 + k * 12;
              l.globalAlpha = 1 - k; l.fillStyle = i == 2 ? "#dcfff2" : T(i % 2) ? "#868ca8" : "#595d7c";
              l.fillRect(Round(cx + Cos(an) * d), Round(cy + Sin(an) * d + k * k * 10), i == 2 ? 1 : 2, i == 2 ? 1 : 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "charmbreak" || f.type == "charmfade") {   // the stone bursts (broken: a jade flash, shards, the thread
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var brk = f.type == "charmbreak";   // snapping back to the elite) or crumbles to dust
            if (brk) {
              l.globalCompositeOperation = "lighter"; glow(cx, cy - 8, 26, "rgba(90,230,190,A)", 0.6 * (1 - k)); l.globalCompositeOperation = "source-over";
              if (k < 0.5) {   // the snapped thread whips back into the elite and goes out
                var ex = X(f.ex); var ey = Y(f.ey); var u = k * 2;
                l.globalAlpha = 1 - u; l.strokeStyle = "#dcfff2"; l.lineWidth = 1;
                l.beginPath(); l.moveTo(cx + (ex - cx) * u, cy - 14 + (ey - cy + 14) * u); l.lineTo(ex, ey); l.stroke(); l.globalAlpha = 1;
              }
              l.globalAlpha = Max(0, 1 - k * 1.6); l.strokeStyle = "#7ff0c8"; l.beginPath(); l.ellipse(cx, cy, 6 + k * 22, (6 + k * 22) * 0.45, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
            } else if (k < 0.6) spr("charmStone", 3, cx, cy - 8 + Round(k * 16), false, false, 1 - k / 0.6);
            for (int i = 0; i < (brk ? 10 : 7); i++) {
              var an = (double)i / (brk ? 10 : 7) * PI * 2 + 0.4; var sp = brk ? 10 + (i % 3) * 7 : 4 + (i % 2) * 3; var d = sp * Min(1, k * 2.2);
              l.globalAlpha = 1 - k; l.fillStyle = brk ? (i % 4 == 0 ? "#7ff0c8" : T(i % 2) ? "#868ca8" : "#595d7c") : "#8a8478";
              if (brk) l.fillRect(Round(cx + Cos(an) * d), Round(cy - 10 + Sin(an) * d * 0.7 + k * k * 18), 2, 2);
              else pxEllipse(l, cx + Cos(an) * d, cy - 2 - k * 6 + Sin(an) * d * 0.4, 1.5 + k * 3, 1 + k * 2, "#8a8478");
            }
            l.globalAlpha = 1;
          } else if (f.type == "cachelost") {   // Ржавый ключ: missed: the mound slumps back into the ground in a puff of dust
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            if (k < 0.5) spr("cache", 0, cx, cy - 3 + Round(k * 8), false, false, 1 - k * 2);
            for (int i = 0; i < 6; i++) { l.globalAlpha = 0.6 * (1 - k); pxEllipse(l, cx + (i - 2.5) * 4, cy - k * 5 + (i % 2), 2 + k * 3, 1.5 + k * 2, "#8a7a66"); }
            l.globalAlpha = 1;
          } else if (f.type == "rushfull") {   // Разбег at full: three gold chevrons burst ahead of the hero and a ring of wind runs out
            var k = f.t / f.life; var dl = Or(Hypot(f.dx, f.dy), 1); var dx = f.dx / dl; var dy = f.dy / dl; var px = -dy; var py = dx;
            var cx = X(s.hero.x); var cy = Y(s.hero.y) + 4;
            for (int c = 0; c < 3; c++) {
              var d = 8 + (k * 26) + c * 6; var a = (1 - k) * (1 - c * 0.25);
              if (a <= 0) continue;
              l.globalAlpha = a; l.fillStyle = T(c) ? "#ffd870" : "#fff6d0";
              for (int j = 0; j <= 4; j++) foreach (var sg in new double[] { -1, 1 }) l.fillRect(Round(cx + dx * (d - j * 1.4) + px * sg * j * 1.5), Round(cy + dy * (d - j * 1.4) * 0.8 + py * sg * j * 1.1), 1, 1);
            }
            l.globalAlpha = 0.6 * (1 - k); l.strokeStyle = "#ffe08a"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy + 2, 6 + k * 20, (6 + k * 20) * 0.45, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1;
          } else if (f.type == "rushdrop") {   // Разбег lost: the wind dies at his feet in a scuff of dust, the streaks falling apart
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 9; double m = Min(8, 3 + f.n / 3);
            for (int i = 0; i < m; i++) {
              var a = PI * (0.05 + 0.9 * i / Max(1, m - 1)); var d = 4 + k * 10;
              l.globalAlpha = 0.75 * (1 - k); pxEllipse(l, cx + Cos(a) * d * (T(i % 2) ? 1 : -1), cy - Sin(a) * d * 0.3 - k * 4, 2 + k * 3, 1.5 + k * 2, "#b8aca0");
              l.globalAlpha = 0.8 * (1 - k); l.fillStyle = "#a8c4f0"; l.fillRect(Round(cx + (i - m / 2) * 3), Round(cy - 10 + k * 8 + (i % 3)), 2, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "yearturn") {   // Колесо года turns: a ring of the new season's motes bursts out round the hero
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 2, R = 5 + k * 28; var C = YEAR_C[(int)f.n];
            for (int i = 0; i < 14; i++) {
              double b = (double)i / 14 * PI * 2 + k * 0.8;
              l.globalAlpha = 1 - k; l.fillStyle = C[i % 2];
              l.fillRect(Round(cx + Cos(b) * R), Round(cy + Sin(b) * R * 0.7), 2, i % 3 != 0 ? 1 : 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "pouchlight") {   // «Тяжёлая сума» emptied at a new level: its crystals fly up out of it and melt into light
            double k = f.t / f.life, cx = X(f.x) - (f.flip ? -1 : 1) * 8, cy = Y(f.y) - 5;
            for (int i = 0; i < 8; i++) {
              double b = -PI / 2 + (i - 3.5) * 0.3, d = 3 + k * (14 + (i % 3) * 4), x = Round(cx + Cos(b) * d), y = Round(cy + Sin(b) * d + k * k * 6);
              l.globalAlpha = 1 - k * k;
              l.fillStyle = "#1e5a8a"; l.fillRect(x - 1, y - 1, 3, 3);
              l.fillStyle = i % 2 != 0 ? "#7ad4ff" : "#5ab8ff"; l.fillRect(x - 1, y - 1, 2, 2);
              l.fillStyle = "#ffffff"; l.fillRect(x - 1, y - 1, 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "scarheal") {   // «Шрамы»: a new level heals the scars: a pale gold light runs along his health bar from the
            // healed end, and motes rise off it
            var h = s.hero; double k = f.t / f.life, cx = X(h.x), by = Y(h.y) + 16, bx = cx - 10, x0 = Round(20 * (1 - f.v));
            double run = Round(x0 + (20 - x0) * Min(1, k * 2.2));
            l.globalAlpha = 1 - k;
            l.globalCompositeOperation = "lighter"; glow(bx + run, by + 1, 10, "rgba(255,230,160,A)", 0.6); l.globalCompositeOperation = "source-over";
            l.fillStyle = "#fff2c0"; l.fillRect(bx + x0, by, Max(1, run - x0), 1);
            for (int i = 0; i < 5; i++) { double q = (k * 1.4 + i * 0.2) % 1; l.fillStyle = i % 2 != 0 ? "#ffe6a0" : "#ffffff"; l.fillRect(Round(bx + x0 + (20 - x0) * (i + 0.5) / 5), Round(by - 2 - q * 12), 1, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "tabfall") {   // Элита с бубном falls: the skin tears, the rim breaks in two, the jingles scatter; the circle breaks up
            var Tr = CONFIG.elite.traits["tabor"]; double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = Tr.r * PPU * (0.92 + 0.08 * k);
            l.strokeStyle = "rgba(255,214,90," + (0.8 * (1 - k)).toFixed(3) + ")"; l.lineWidth = 2; l.setLineDash(new double[] { 10 * (1 - k) + 1, 8 + k * 14 }); l.lineDashOffset = k * 20;
            l.beginPath(); l.ellipse(cx, cy, R, R * Tr.flat, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[] {  }); l.lineWidth = 1;
            l.globalAlpha = 1 - k * k;
            double top = cy - f.r * PPU, up = Sin(PI * Min(1, k * 1.2)) * 12;
            foreach (double sg in new double[] { -1, 1 }) {   // the two halves of its rim
              double x = Round(cx + sg * (4 + k * 12)), y = Round(top - up + k * 14);
              l.fillStyle = "#1c0e06"; l.fillRect(x - 3, y - 5, 6, 10); l.fillStyle = "#a4501e"; l.fillRect(x - 2, y - 4, 4, 8); l.fillStyle = "#f6e6c0"; l.fillRect(sg > 0 ? x - 2 : x, y - 3, 2, 6);
            }
            for (int i = 0; i < 10; i++) {
              double a = i / 10.0 * PI * 2 + 0.4, d = 4 + k * (16 + (i % 3) * 7);
              l.fillStyle = Sin(k * 30 + i * 2) > 0 ? "#fff6c8" : "#ffc83c";
              l.fillRect(Round(cx + Cos(a) * d), Round(top + Sin(a) * d * 0.7 - up + k * 16), 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "oddhit") {   // «Чёт и нечет»
            oddHitFx(f, X, Y);
          } else if (f.type == "giantthud") {   // «Спящий великан»
            giantThudFx(f, X, Y);
          } else if (f.type == "giantzz") {
            giantZzFx(f, X, Y);
          } else if (f.type == "beltland" || f.type == "beltgrab") {   // «Дырявый пояс»
            beltFx(s, f, X, Y);
          } else if (f.type == "starehit") {   // «Око сумрака»: the gaze strikes him: a red bolt out of the dark above, a ring at his feet
            double k = f.t / f.life, x = X(f.x), y = Y(f.y), a = 1 - k;
            foreach (var (c, wd, al) in new (string, double, double)[] { ("60,0,20", 7, 0.5), ("255,70,60", 4, 0.9), ("255,230,210", 1, 1) }) {
              l.strokeStyle = ("rgba(" + (c) + "," + ((al * a).toFixed(3)) + ")"); l.lineWidth = wd * (1 - k * 0.6); l.beginPath(); l.moveTo(x + 14, y - 190);
              for (int i = 1; i < 8; i++) l.lineTo(x + 14 * (1 - i / 8.0) + (i % 2 != 0 ? 7 : -7) * (1 - i / 9.0), y - 190 * (1 - i / 8.0));
              l.lineTo(x, y - 8); l.stroke();
            }
            l.strokeStyle = ("rgba(255,90,70," + (a.toFixed(3)) + ")"); l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, 8 + 30 * k, (8 + 30 * k) * 0.5, 0, 0, PI * 2); l.stroke(); l.lineWidth = 1;
          } else if (f.type == "stareturn") {   // it has not found him: a golden flash runs from the pupil to the lids, rays with it
            var C = CONFIG.stare; double k = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)), R = C.r * PPU, H0 = C.h * PPU, g = Min(1, k * 3.4), a = 1 - k;
            double hh(double dx) { double u = dx / (R * g); return H0 * g * Max(0, 1 - u * u); }
            l.globalCompositeOperation = "lighter"; l.fillStyle = ("rgba(255,214,120," + ((0.55 * a).toFixed(3)) + ")");
            for (double dx = -Round(R * g); dx < R * g; dx += 2) { double h = Round(hh(dx + 1)); if (h > 0) l.fillRect(x + dx, y - h, 2, h * 2); }
            l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 22; i++) {
              double n = i / 22.0 * PI * 2 + 0.1, c = Cos(n), sn = Sin(n), t = 1 / Max(Abs(c), Abs(sn) * R / H0 + c * c * 0.4), d1 = R * g * t * 0.94, d0 = d1 * (0.45 + 0.5 * k);
              l.fillStyle = i % 2 != 0 ? "#fff4c8" : STARE_IRIS; l.globalAlpha = a;
              for (double d = d0; d < d1; d += 2) l.fillRect(Round(x + c * d), Round(y + sn * d), 2, 1);
            }
            l.globalAlpha = a; l.fillStyle = "#fff4c8";
            for (double dx = -Round(R * g); dx < R * g; dx += 2) { double h = Round(hh(dx + 1)); l.fillRect(x + dx, y - h - 1, 2, 2); l.fillRect(x + dx, y + h - 1, 2, 2); }
            l.globalAlpha = 1;
          } else if (f.type == "swapland") {   // Элита-подменыш: both come down in the other's place, a ring of each one's own light and a puff of dust
            var es = SP[f.sprite][0]; double k = f.t / f.life, z = es.w > 24 ? 1.5 : 2, foot = Round(es.h * z / 2 - (z - 1) * 4) - 2;
            for (int j = 0; j < 2; j++) {
              double cx = X(j != 0 ? f.ex : f.x), cy = j != 0 ? Y(f.ey) + foot : Y(f.y) + 11, R = 8 + (1 - (1 - k) * (1 - k)) * (j != 0 ? 26 : 20);
              l.globalAlpha = 0.5 * (1 - k); l.strokeStyle = "#0c0a18"; l.lineWidth = 4; l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, 0, PI * 2); l.stroke();
              l.globalAlpha = 1 - k; l.strokeStyle = SWAP_HUE[j]; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, 0, PI * 2); l.stroke();
              for (int i = 0; i < 9; i++) {
                double an = i / 9.0 * PI * 2 + j, q = R * (0.75 + (i % 3) * 0.2);
                l.fillStyle = i % 3 != 0 ? SWAP_HUE[j] : "#ffffff"; l.fillRect(Round(cx + Cos(an) * q), Round(cy + Sin(an) * q * 0.45 - Sin(k * PI) * (5 + (i % 3) * 4)), 2, 2);
              }
            }
            l.globalAlpha = 1; l.lineWidth = 1;
          } else if (f.type == "swapsnap") {   // …the threads break: they part in the middle and whip back, a white flash where they gave
            double k = f.t / f.life, hx = X(f.x), hy = Y(f.y) + 6, dx = X(f.ex) - hx, dy = Y(f.ey) + 6 - hy, n = Max(6, Round(Hypot(dx, dy) / 5)), B = CONFIG.elite.traits["swap"].bow;
            for (int j = 0; j < 2; j++) for (int i = 1; i < n; i++) {
              double u = i / n, c = Abs(u - 0.5) * 2;   // 0 in the middle, 1 at the ends
              if (c < k * 1.1) continue;
              double o = Sin(u * PI) * B * (j != 0 ? -1 : 1) * (1 + k * 1.4), wave = Sin(u * 22 + k * 26) * 5 * k * (1 - c);
              swapDot(hx + dx * u - dy * o + wave, hy + dy * u + dx * o + k * k * 10, SWAP_HUE[j], 1 - k);
            }
            if (k < 0.35) {
              double a = 1 - k / 0.35;
              foreach (double g in new double[] { -1, 1 }) { double x = Round(hx + dx / 2 - dy * B * g), y = Round(hy + dy / 2 + dx * B * g); l.globalAlpha = a; l.fillStyle = "#ffffff"; l.fillRect(x - 5, y, 11, 1); l.fillRect(x, y - 5, 1, 11); l.fillRect(x - 1, y - 1, 3, 3); }
            }
            l.globalAlpha = 1;
          } else if (f.type == "leechspill") {   // Элита-пиявка falls: the light it drank bursts out of it in a blue splash of sparks
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4, R = f.r * PPU;
            l.globalCompositeOperation = "lighter"; glow(cx, cy, R + 10 + k * 24, "rgba(147,210,255,A)", 0.55 * (1 - k)); l.globalCompositeOperation = "source-over";
            l.strokeStyle = "rgba(255,96,128," + (0.8 * (1 - k)).toFixed(3) + ")"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy + 4, R * (0.6 + k * 1.4), R * (0.6 + k * 1.4) * 0.62, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 14; i++) {
              double a = (double)i / 14 * PI * 2 + 0.3, d = 3 + k * (14 + (i % 3) * 6);
              l.globalAlpha = 1 - k * k; l.fillStyle = i % 3 != 0 ? "#93d2ff" : "#ffffff";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.8 - Sin(PI * k) * 6), 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "burrthrow") {   // Репейная элита lets fly: a puff of burdock fluff off its hide, drifting the way it threw
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 4, c = Cos(f.a), sn = Sin(f.a);
            for (int i = 0; i < 6; i++) {
              double d = 4 + k * (10 + i * 2), sp = (i - 2.5) * 0.35;
              l.globalAlpha = 0.85 * (1 - k); l.fillStyle = i % 2 != 0 ? "#f4e2b0" : "#d8b0d8";
              l.fillRect(Round(cx + (c - sn * sp) * d), Round(cy + (sn + c * sp) * d - k * 4), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "burrstick") {   // a burr catches on the hero: a ring of spines flies off and its tuft flashes
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = 4 + k * 6;
            l.globalAlpha = 1 - k; l.fillStyle = "#f4e2b0";
            for (int i = 0; i < 6; i++) { var b = (double)i / 6 * PI * 2 + 0.3; l.fillRect(Round(cx + Cos(b) * R), Round(cy - 2 + Sin(b) * R * 0.8), 1, 1); }
            if (k < 0.3) { l.fillStyle = "#d070d0"; l.fillRect(Round(cx) - 1, Round(cy) - 3, 3, 1); l.fillRect(Round(cx), Round(cy) - 4, 1, 3); }
            l.globalAlpha = 1;
          } else if (f.type == "burroff") {   // its time up, a burr drops off his cloak to the ground
            var k = f.t / f.life; var sp = BURR_SPOTS[(int)f.spot];
            l.globalAlpha = 1 - k; burrPx(X(f.x) + (f.flip ? -sp[0] : sp[0]), Y(f.y) + sp[1] + k * k * 12, f.spot * 0.9 + k * 3, 0, false); l.globalAlpha = 1;
          } else if (f.type == "burrshed") {   // its elite fell: all of its burrs wither grey and drop off him at once
            var k = f.t / f.life;
            l.globalAlpha = 1 - k;
            for (int i = 0; i < f.n; i++) { var sp = BURR_SPOTS[(i * 3) % 8]; burrPx(X(f.x) + (f.flip ? -sp[0] : sp[0]) + (i % 2 != 0 ? 1 : -1) * k * 4, Y(f.y) + sp[1] + k * k * 14, i + k * 4, 0, true); }
            l.globalAlpha = 1;
          } else if (f.type == "burrwilt") {   // a burr in the air or on the ground withers and crumbles
            var k = f.t / f.life;
            l.globalAlpha = 1 - k; burrPx(X(f.x), Y(f.y) + k * 2, 0, 0, true, true); l.globalAlpha = 1;
          } else if (f.type == "leafmend") {   // Подорожник: the wound starts to mend: a ring of green runs out at his feet and leaves
            // spin up and away round him
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y); var R = 6 + k * 12;
            l.strokeStyle = "rgba(142,224,122," + (0.7 * a).toFixed(3) + ")"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy + 3, R, R * 0.45, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 7; i++) {
              double b = (double)i / 7 * PI * 2 + f.seed * 6 + k * 3, d = 4 + k * 10, x = Round(cx + Cos(b) * d), y = Round(cy - 2 + Sin(b) * d * 0.5 - k * 12);
              l.globalAlpha = a; l.fillStyle = "#2e6a34"; l.fillRect(x, y + 1, 2, 1); l.fillStyle = i % 2 != 0 ? "#8ee07a" : "#d8ffc8"; l.fillRect(x + (i % 2), y, 2, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "foxdodge") {   // Лисий хвост: the blow meets only a fading pale copy where the hero stood, and a
            // bushy orange tail sweeps over it from the side the blow came from, white at its tip, shedding tufts of fur
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 1; var sd = f.side; double R = 13;
            if (k < 0.4) spr(heroSprite(s), 4, cx, cy - 1, f.flip, true, 0.4 * (1 - k / 0.4));
            double head = Min(1, k / 0.35); var fade = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45; double N = 14;
            (double, double) at(double q)
            {
              var th = PI * (1.15 - 1.25 * q);
              return (Round(cx + sd * Cos(th) * R), Round(cy - Sin(th) * R * 0.8));
            }
            foreach (var pass in new double[] { 0, 1 }) for (int j = 0; j <= N; j++) {   // a dark rim first, then the fur
              var q = head - (N - j) / N * 0.65; if (q < 0) continue;
              var (x, y) = at(q); var tip = j >= N - 2; var r = tip ? 2 : j > N * 0.4 ? 2 : 1;
              l.globalAlpha = fade * (0.35 + 0.65 * j / N);
              l.fillStyle = T(pass) ? (tip ? "#ffffff" : j % 3 == 0 ? "#ffb45a" : "#e8741e") : "#3a1606";
              var e = T(pass) ? 0 : 1; l.fillRect(x - r - e, y - r - e, r * 2 + 1 + e * 2, r * 2 + 1 + e * 2);
            }
            for (int i = 0; i < 5; i++) {   // tufts drifting off behind the sweep
              var (x0, y0) = at(Max(0, head - 0.2 - i * 0.12)); var dr = k * 9;
              l.globalAlpha = 0.85 * (1 - k); l.fillStyle = T(i % 2) ? "#ffd9a8" : "#ff9a3a";
              l.fillRect(Round(x0 - sd * dr * 0.4), Round(y0 - dr + i), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "soulin") {   // Фонарь душ: a soul rises off the fallen foe and arcs up into the lantern, trailing light
            var w = s.weapons.Find(q => WEAPONS[q.id].kind == "souls");
            if (T(w) && !double.IsNaN(w.lx)) {
              var tx = X(w.lx); var ty = Y(w.ly); var x0 = X(f.x); var y0 = Y(f.y); var cx = (x0 + tx) / 2 + (hash(f.seed, 3) - 0.5) * 30; double cy = Min(y0, ty) - 22; var C = T(w.st.burn) ? SOUL_FIRE : SOUL_FL;
              (double, double) at(double q)
              {
                q = Max(0, Min(1, q));
                q = q * q * (3 - 2 * q);
                return ((1 - q) * (1 - q) * x0 + 2 * q * (1 - q) * cx + q * q * tx, (1 - q) * (1 - q) * y0 + 2 * q * (1 - q) * cy + q * q * ty);
              }
              var k = f.t / f.life;
              l.globalCompositeOperation = "lighter";
              for (int j = 5; j >= 1; j--) {   // the trail of light behind it, thinning
                var (x, y) = at(k - j * 0.05);
                l.globalAlpha = (1 - j * 0.16) * (k < 0.1 ? k / 0.1 : 1); l.fillStyle = C[j < 3 ? 2 : j < 5 ? 1 : 0];
                l.fillRect(Round(x) - (j < 3 ? 1 : 0), Round(y) - (j < 3 ? 1 : 0), j < 3 ? 2 : 1, j < 3 ? 2 : 1);
              }
              var (hx, hy) = at(k); double rx = Round(hx); double ry = Round(hy);
              glow(hx, hy, 7, T(w.st.burn) ? "rgba(90,120,255,A)" : "rgba(150,220,255,A)", 0.5);
              l.globalAlpha = k < 0.1 ? k / 0.1 : 1; l.fillStyle = C[2]; l.fillRect(rx - 1, ry, 3, 1); l.fillRect(rx, ry - 1, 1, 3);   // the soul itself
              l.fillStyle = C[3]; l.fillRect(rx, ry, 1, 1);
              if (k > 0.85) glow(tx, ty, 8, "rgba(220,245,255,A)", (k - 0.85) / 0.15 * 0.6);   // it reaches the lantern
              l.globalAlpha = 1; l.globalCompositeOperation = "source-over";
            }
          } else if (f.type == "soulburst") {   // the lantern lets its souls out: a flash and a ring of light round it
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var r = 3 + k * (8 + Min(8, f.n));
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 10 + Min(10, f.n), f.fire ? "rgba(90,120,255,A)" : "rgba(150,225,255,A)", 0.6 * (1 - k));
            l.strokeStyle = f.fire ? "#8fb0ff" : "#bff0ff"; l.globalAlpha = 0.7 * (1 - k); l.lineWidth = 1;
            l.beginPath(); l.ellipse(Round(cx) + 0.5, Round(cy) + 0.5, r, r * 0.75, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1; l.globalCompositeOperation = "source-over";
          } else if (f.type == "shardhit") {   // a shard strikes: a flash of its colour and four glints thrown off
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var C = SHARD_DOT[(int)f.tier];
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 6, SHARD_GLOW[(int)f.tier], 0.55 * (1 - k));
            l.globalAlpha = 1 - k; l.fillStyle = C;
            for (int i = 0; i < 4; i++) { var a = i * PI / 2 + 0.4; var d = 2 + k * 5; l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d), 1, 1); }
            l.globalAlpha = 1; l.globalCompositeOperation = "source-over";
          } else if (f.type == "shardburst") {   // Княжна: a felled foe's shard bursts, a bright star of its colour
            var k = f.t / f.life; var cx = Round(X(f.x)); var cy = Round(Y(f.y)); var C = SHARD_DOT[(int)f.tier]; var d = Round(2 + k * 4);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 9, SHARD_GLOW[(int)f.tier], 0.7 * (1 - k));
            l.globalAlpha = 1 - k; l.fillStyle = C;
            l.fillRect(cx - d, cy, d * 2 + 1, 1); l.fillRect(cx, cy - d, 1, d * 2 + 1);
            l.fillStyle = "#ffffff"; l.fillRect(cx, cy, 1, 1);
            l.globalAlpha = 1; l.globalCompositeOperation = "source-over";
          } else if (f.type == "soulhit") {   // a soul flame strikes: a small pale flash, four motes thrown off
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var C = f.fire ? SOUL_FIRE : SOUL_FL;
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 7, f.fire ? "rgba(90,120,255,A)" : "rgba(150,225,255,A)", 0.6 * (1 - k));
            l.globalAlpha = 1 - k; l.fillStyle = C[2];
            for (int i = 0; i < 4; i++) { var a = i * PI / 2 + 0.6; var d = 2 + k * 6; l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d - k * 3), 1, 1); }
            l.globalAlpha = 1; l.globalCompositeOperation = "source-over";
          } else if (f.type == "sapplant") {   // Гоблин-подрывник sets the charge down: a puff of dust round it and a few grit specks
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 2;
            l.fillStyle = ("rgba(180,160,130," + ((0.6 * (1 - k)).toFixed(2)) + ")");
            for (int i = 0; i < 6; i++) { var a = (double)i / 6 * PI * 2; l.fillRect(Round(cx + Cos(a) * (3 + k * 8)), Round(cy + Sin(a) * (1 + k * 3)), 2, 1); }
          } else if (f.type == "sapflare") {   // the hero stepped too near a goblin's charge: its fuse flares up white with a spray of sparks
            var k = f.t / f.life; var cx = X(f.x) + 1; var cy = Y(f.y) - 8;
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 6 + k * 8, "rgba(255,200,90,A)", 0.9 * (1 - k));
            l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 8; i++) {
              var a = (double)i / 8 * PI * 2 + 0.3; var v = 3 + k * 9;
              l.fillStyle = T(i % 2) ? "#ffffff" : "#ffb040";
              l.fillRect(Round(cx + Cos(a) * v), Round(cy + Sin(a) * v * 0.7 - k * 2), 1, 1);
            }
          } else if (f.type == "restlessmark") {   // «Неупокоенные»: the fallen one's soul lifts off, hangs a moment, then dives back into the
            var k = f.t / f.life; var cx = X(f.x); var gy = Y(f.y) + 4;   // ground, and a cold crack opens where it went in
            var up = k < 0.45 ? k / 0.45 : 1 - (k - 0.45) / 0.55; var sy = gy - 4 - up * 14 + (k > 0.45 ? (k - 0.45) / 0.55 * 4 : 0);
            l.globalCompositeOperation = "lighter";
            glow(cx, sy, 6, "rgba(150,210,255,A)", 0.5 * (1 - k * 0.5));
            glow(cx, gy, 6 + k * 6, "rgba(110,170,255,A)", 0.35 * k);
            l.globalCompositeOperation = "source-over";
            l.fillStyle = "#e8f6ff"; l.fillRect(Round(cx) - 1, Round(sy) - 1, 3, 3);   // the soul: a pale mote with a wavering tail
            l.fillStyle = "rgba(160,210,255,0.8)";
            for (int i = 1; i <= 4; i++) l.fillRect(Round(cx + Sin(f.t * 14 + i) * 1.2), Round(sy + (k < 0.45 ? i * 2 : -i * 2)), 1, 1);
            if (k > 0.4) {   // the crack, opening
              double w = Round((k - 0.4) / 0.6 * 6);
              l.fillStyle = "#121620"; l.fillRect(Round(cx) - w, gy, w * 2 + 1, 1);
              l.fillStyle = "#9ad0ff"; l.fillRect(Round(cx) - Floor(w / 2), gy - 1, w + 1, 1);
            }
          } else if (f.type == "restless") {   // «Неупокоенные»: grave-light seeps up round the shade climbing out, and a ring of cold mist
            var k = f.t / f.life; var cx = X(f.x); var gy = Y(f.y) + 4; var R = (Or(f.r, 5)) * PPU;   // spreads at its feet
            l.globalCompositeOperation = "lighter";
            glow(cx, gy - 4, R + 8, "rgba(120,190,255,A)", 0.45 * (1 - k));
            l.globalCompositeOperation = "source-over";
            l.strokeStyle = ("rgba(200,230,255," + ((0.6 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, gy, R + k * 10, (R + k * 10) * 0.35, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 7; i++) {
              var q = (k * 1.4 + hash(f.seed, i)) % 1; var x = cx + (hash(i, f.seed) - 0.5) * R * 2.2 + Sin(q * 7 + i) * 1.5;
              l.fillStyle = q < 0.4 ? "#eaf6ff" : "#8cc4ff"; l.globalAlpha = (1 - q) * (1 - k * 0.6);
              l.fillRect(Round(x), Round(gy - q * 22), 1, q < 0.25 ? 2 : 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "temper") {   // Калёный наконечник: the shot punches out of the foe's far side: a white-hot star, a ring
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var ux = f.ux; var uy = f.uy; double a0 = Atan2(uy, ux);   // of heat bursting forward
            l.globalCompositeOperation = "lighter";   // and a cone of embers thrown on the way it flies, more the hotter it is
            if (k < 0.3) {
              var q = 1 - k / 0.3; var r = 2 + Round(q * 2);
              glow(cx, cy, 7 + f.heat * 2, "rgba(255,170,70,A)", 0.9 * q);
              l.fillStyle = "#fffbe8";
              l.fillRect(Round(cx) - r, Round(cy), r * 2 + 1, 1); l.fillRect(Round(cx), Round(cy) - r, 1, r * 2 + 1);
              l.fillRect(Round(cx) - 1, Round(cy) - 1, 3, 3);
            }
            l.globalCompositeOperation = "source-over";   // the ring and the embers keep their own reds over any ground
            if (k < 0.6) {   // the ring: an arc opening forward
              var R = 4 + k * 22; var sz = k < 0.25 ? 2 : 1; l.fillStyle = k < 0.25 ? "#ffe2a0" : "#ff8a2a"; l.globalAlpha = 1 - k / 0.6;
              for (int i = -4; i <= 4; i++) { var a = a0 + i * 0.28; l.fillRect(Round(cx + Cos(a) * R), Round(cy + Sin(a) * R * 0.8), sz, sz); }
            }
            for (int i = 0; i < 6 + f.heat * 3; i++) {
              var a = a0 + (hash(f.seed, i) - 0.5) * 1.4; var v = 60 + hash(i, f.seed) * 70; var t = f.t * (1 - k * 0.45);
              var x = cx + Cos(a) * v * t; var y = cy + Sin(a) * v * t + 50 * t * t; var big = k < 0.5 && i % 2 == 0;
              l.fillStyle = k < 0.3 ? "#fff0c0" : k < 0.65 ? "#ffb24a" : "#e8601e"; l.globalAlpha = 1 - k * k;
              l.fillRect(Round(x), Round(y), big ? 2 : 1, big ? 2 : 1);
              l.fillRect(Round(x - Cos(a) * 2), Round(y - Sin(a) * 2), 1, 1);
            }
            l.globalAlpha = 1; l.globalCompositeOperation = "source-over";
          } else if (f.type == "joltarc") {   // Искра в склянке: the spark struck: the thread it ran along crackles a moment and fades,
            var k = f.t / f.life; var tx = X(f.tx); var ty = Y(f.ty);   // a white star where it hit, a few sparks thrown off (more down the chain)
            joltLine(X(f.x), Y(f.y), tx, ty, f.seed, 1 - k * k, k < 0.35, Floor(s.t * 30));
            l.globalCompositeOperation = "lighter";
            glow(tx, ty, 8 + f.hop * 2, "rgba(90,255,210,A)", 0.9 * (1 - k));
            l.globalCompositeOperation = "source-over";
            if (k < 0.5) { var r = 1 + Round((1 - k / 0.5) * (1 + f.hop)); l.fillStyle = "#ffffff"; l.fillRect(Round(tx) - r, Round(ty), r * 2 + 1, 1); l.fillRect(Round(tx), Round(ty) - r, 1, r * 2 + 1); }
            for (int i = 0; i < 3 + f.hop * 2; i++) {
              var a = hash(f.seed, i) * 6.283; var v = 30 + hash(i, f.seed) * 40;
              l.fillStyle = T(i % 2) ? "#7ff5d4" : "#ffffff"; l.globalAlpha = 1 - k;
              l.fillRect(Round(tx + Cos(a) * v * f.t), Round(ty + Sin(a) * v * f.t), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "joltfizz") {   // a spark whose foe fell before it came: it fizzles out, a few dim motes drifting up
            var k = f.t / f.life;
            for (int i = 0; i < 4; i++) {
              l.fillStyle = T(i % 2) ? "#3ee0b4" : "#c4fff2"; l.globalAlpha = 0.8 * (1 - k);
              l.fillRect(Round(X(f.x) + (hash(f.seed, i) - 0.5) * 8 * (0.4 + k)), Round(Y(f.y) - k * 8 - hash(i, f.seed) * 3), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "flint") {   // Огниво: steel strikes the flint on the foe: a white star, then sparks fan up and fall in arcs
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.globalCompositeOperation = "lighter";
            if (k < 0.3) {
              var q = 1 - k / 0.3; double r = Round(1 + q * 2);
              glow(cx, cy, 6, "rgba(255,190,80,A)", 0.7 * q);
              l.fillStyle = "#fff6d0"; l.fillRect(Round(cx) - r, Round(cy), r * 2 + 1, 1); l.fillRect(Round(cx), Round(cy) - r, 1, r * 2 + 1);
            }
            for (int i = 0; i < 6; i++) {
              var a = -PI / 2 + (hash(f.seed, i) - 0.5) * 2.6; var v = 26 + hash(i, f.seed) * 22; var t = f.t;
              var x = cx + Cos(a) * v * t; var y = cy + Sin(a) * v * t + 70 * t * t; double vx = Cos(a) * v; double vy = Sin(a) * v + 140 * t; var n = Or(Hypot(vx, vy), 1);
              l.fillStyle = k < 0.35 ? "#fff0b0" : k < 0.7 ? "#ffc54a" : "#ff7a24"; l.globalAlpha = 1 - k * k;
              l.fillRect(Round(x), Round(y), 1, 1); l.fillRect(Round(x - vx / n * 1.6), Round(y - vy / n * 1.6), 1, 1);
            }
            l.globalAlpha = 1; l.globalCompositeOperation = "source-over";
          } else if (f.type == "melt") {   // Тающие кристаллы: the crystal runs into a puddle of its colour that soaks away
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 5; double w = Round(2 + k * 5);
            l.globalAlpha = 0.8 * (1 - k); l.fillStyle = f.c;
            l.fillRect(cx - w, cy, w * 2 + 1, 1); l.fillRect(cx - w + 2, cy - 1, Max(1, w * 2 - 3), 1);
            for (int i = 0; i < 3; i++) l.fillRect(cx - 3 + i * 3, Round(cy - 8 + k * 7 + (i % 2) * 2), 1, 2);
            l.globalAlpha = 1;
          } else if (f.type == "puff") {
            var k = f.t / f.life; var r = f.r * PPU * (0.6 + k); var up = f.smoke ? k * 12 : 0;   // smoke (a gas burst) rolls upward
            l.fillStyle = f.dark ? ("rgba(180,120,255," + JsNum.ToString((0.7 * (1 - k))) + ")") : f.sand ? ("rgba(232,204,150," + JsNum.ToString((0.6 * (1 - k))) + ")") : f.smoke ? ("rgba(58,50,62," + JsNum.ToString((0.6 * (1 - k))) + ")") : ("rgba(220,215,235," + JsNum.ToString((0.45 * (1 - k))) + ")");   // dark: melted by the Lord's arrival
            for (int i = 0; i < 6; i++) {
              var a = (double)i / 6 * PI * 2 + f.x;
              double pr = Max(1, Round(3 * (1 - k) + 1));
              l.fillRect(Round(X(f.x) + Cos(a) * r) - pr, Round(Y(f.y) + Sin(a) * r * 0.5 - up) - pr, pr * 2, pr * 2);
            }
          } else if (f.type == "egghatch") {   // Жаркое яйцо bursts: a hot flash, shell shards flung out, embers drifting up
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); double sd = Floor(f.seed * 1000);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 10 + 10 * k, "rgba(255,140,50,A)", 0.9 * (1 - k));
            l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 8; i++) {
              var a = hash(i, sd) * 6.283; var d = (4 + 14 * hash(i + 9, sd)) * Sqrt(k); double z = Sin(PI * Min(1, k * 1.4)) * (3 + 5 * hash(i + 20, sd));
              l.globalAlpha = 1 - k * 0.7; l.fillStyle = T(i % 3) ? "#3e2e32" : "#62504c";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.6 - z), 2, 1 + (i % 2));
            }
            for (int i = 0; i < 6; i++) { var q = (k + (double)i / 6) % 1; l.globalAlpha = 1 - q; l.fillStyle = T(i % 2) ? "#ffb040" : "#ff6a20"; l.fillRect(Round(cx - 5 + ((i * 7) % 11)), Round(cy - 2 - q * 14), 1, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "blast") {   // Жаробрюх bursts: a white-hot flash, fire running out over the ground to its reach and
            // standing up in tongues there, scraps of charred hide and embers flung out (felled first, the same: only the hero is spared)
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 4; var R = f.r * PPU; double sd = Floor((f.x * 7 + f.y * 13) % 997);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy - 4, R * (0.6 + 0.5 * k), "rgba(255,120,30,A)", 0.8 * (1 - k));
            if (k < 0.25) glow(cx, cy - 4, R * 0.5, "rgba(255,246,200,A)", 1 - k / 0.25);
            l.globalCompositeOperation = "source-over";
            var rr = R * Min(1, 0.3 + k * 2.2);   // the fire runs out to the reach in a quarter of its life and burns there
            l.globalAlpha = 0.5 * (1 - k); pxEllipse(l, cx, cy, rr, rr * 0.62, "#2a0e08"); l.globalAlpha = 1;   // the scorch under it
            l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = k < 0.3 ? "#fff0b0" : "#ff8a3a"; l.lineWidth = k < 0.3 ? 2 : 1;
            l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.62, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 14; i++) {   // tongues of flame standing up round the ring, white, then orange, then dark red
              var a = (double)i / 14 * PI * 2 + hash(i, sd) * 0.4; var d = rr * (0.75 + 0.25 * hash(i + 20, sd));
              double px = Round(cx + Cos(a) * d); double py = Round(cy + Sin(a) * d * 0.62); double ht = Round((4 + 6 * hash(i + 40, sd)) * Sin(PI * Min(1, k * 1.6)));
              if (ht < 1) continue;   // each a flame: wide and red at the root, thin and yellow up top, a pale tip; cooling to dark red
              double sway = Round(Sin(s.t * 18 + i) * 0.6);
              l.fillStyle = k < 0.55 ? "#e8501a" : "#7a2a1a"; l.fillRect(px - 1, py - Ceil(ht * 0.45), 3, Ceil(ht * 0.45));
              l.fillStyle = k < 0.55 ? "#ffb040" : "#c03a18"; l.fillRect(px + sway, py - ht, 1, Ceil(ht * 0.6));
              if (k < 0.55) { l.fillStyle = "#fff3b8"; l.fillRect(px + sway, py - ht, 1, 1); }
            }
            for (int i = 0; i < 12; i++) {   // scraps of hide and embers flung out, arcing down
              var a = hash(i + 60, sd) * PI * 2; var v = R * (0.5 + 0.8 * hash(i + 80, sd)); double q = Min(1, k * 1.3);
              double px = Round(cx + Cos(a) * v * q); double py = Round(cy - 4 + Sin(a) * v * q * 0.62 - Sin(PI * q) * 14);
              l.fillStyle = i % 3 == 0 ? "#1c0e10" : i % 3 == 1 ? "#ffc54a" : "#ff7a24";
              l.fillRect(px, py, i % 3 == 0 ? 2 : 1, i % 3 == 0 ? 2 : 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "gasboom") {   // Гремучий газ bursts: a white-hot flash, a ball of fire rolling out to the cloud's edge, a ring of flame
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = f.r * PPU; double sd = Floor(f.seed * 1000);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy - 6, R * (0.7 + 0.6 * k), "rgba(255,140,40,A)", 0.85 * (1 - k));
            if (k < 0.3) glow(cx, cy - 6, R * 0.55, "rgba(255,248,210,A)", 1 - k / 0.3);
            l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 18; i++) {   // tongues of the fireball, white, then orange, then dark red as they cool
              var a = hash(i, sd) * 6.283; double d = Sqrt(hash(i + 30, sd)) * R * (0.35 + 0.75 * Sqrt(k));
              double px = Round(cx + Cos(a) * d); double py = Round(cy + Sin(a) * d * 0.7 - 4 - k * 14 * hash(i + 60, sd));
              double pr = Max(1, Round((3 + 4 * hash(i + 90, sd)) * (1 - k * 0.8)));
              l.fillStyle = k < 0.3 ? (T(i % 3) ? "#fff0a0" : "#ffffff") : k < 0.6 ? (T(i % 3) ? "#ff9a30" : "#ffd060") : (T(i % 2) ? "#c03a18" : "#7a2a1a");
              l.fillRect(px - pr, py - pr, pr * 2, pr * 2);
            }
            l.globalAlpha = 0.85 * (1 - k); l.strokeStyle = k < 0.4 ? "#ffd060" : "#ff7a28"; l.lineWidth = k < 0.4 ? 3 : 2;
            var rr = R * (0.6 + 0.55 * Sqrt(k));
            l.beginPath(); l.ellipse(cx, cy, rr, rr * CONFIG.gas.squash, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1;
          } else if (f.type == "quake") {   // a ring of dust rolls out and pebbles jump up
            double k = Min(1, f.t / 0.4); var cx = X(f.x); var cy = Y(f.y) + 4; var R = f.r * PPU;
            if (k < 1) {
              var r = R * (0.35 + 0.75 * Sqrt(k));
              l.globalAlpha = 0.7 * (1 - k); l.strokeStyle = f.big ? "#ffb070" : "#e6dcc8"; l.lineWidth = k < 0.4 ? 3 : 2;
              l.beginPath(); l.ellipse(cx, cy, r, r * 0.6, 0, 0, PI * 2); l.stroke();
              for (int i = 0; i < 8; i++) {
                var a = (double)i / 8 * PI * 2 + f.a; var d = R * 0.9 * k; double z = Sin(PI * k) * (6 + (i % 3) * 3);
                l.fillStyle = T(i % 2) ? "#8a7e6c" : "#c2b49a"; l.globalAlpha = 1 - k * 0.6;
                l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.6 - z), 2, 2);
              }
              l.globalAlpha = 1;
            }
            if (f.t < 0.08 && opt.flash) { l.globalCompositeOperation = "lighter"; glow(cx, cy, R * 0.8, f.big ? "rgba(255,150,60,A)" : "rgba(255,240,210,A)", 0.6); l.globalCompositeOperation = "source-over"; }
          } else return false;
          return true;
        }
        static bool drawFx3(Game s, Fx f)
        {
          if (f.type == "runeburst") {   // a rune goes off: a flash at the glyph, a flat ring rolling out, shards of light flying up
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = f.r * PPU; var c = f.gold ? new double[] { 255, 205, 100 } : new double[] { 185, 130, 255 };
            l.globalCompositeOperation = "lighter";
            if (k < 0.35) glow(cx, cy - 2, R * (0.5 + k), ("rgba(" + JsNum.Join((c)) + ",A)"), 0.7 * (1 - k / 0.35));
            l.globalCompositeOperation = "source-over";
            var r = R * (0.3 + 0.7 * Sqrt(k));
            l.globalAlpha = 1 - k;
            l.strokeStyle = ("rgb(" + JsNum.Join((c)) + ")"); l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy, r, r * 0.6, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "rgba(255,255,255,0.8)"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, r * 0.7, r * 0.42, 0, 0, PI * 2); l.stroke();
            l.fillStyle = f.gold ? "#fff2a8" : "#e2ccff";
            for (int i = 0; i < 7; i++) {   // shards of the glyph thrown up
              var a = hash(i, f.seed) * 6.283; var d = R * 0.5 * Sqrt(k) * (0.6 + hash(i + 9, f.seed) * 0.6); var z = 26 * k * (1 - k) * (0.6 + hash(i + 3, f.seed));
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.6 - z), 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "wellburst") {   // a pool of dusk closes: a flash in its middle, a ring thrown out past its rim, shards of dusk
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 3; var R = f.r * PPU; var c = f.deep ? new double[] { 236, 120, 255 } : new double[] { 190, 140, 255 };
            l.globalCompositeOperation = "lighter";
            if (k < 0.4) glow(cx, cy - 2, R * (0.5 + k), ("rgba(" + JsNum.Join((c)) + ",A)"), 0.8 * (1 - k / 0.4));
            l.globalCompositeOperation = "source-over";
            var r = R * (0.35 + 0.8 * Sqrt(k));
            l.globalAlpha = 1 - k;
            l.strokeStyle = ("rgb(" + JsNum.Join((c)) + ")"); l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy, r, r * 0.62, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "rgba(255,255,255,0.75)"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, r * 0.75, r * 0.46, 0, 0, PI * 2); l.stroke();
            l.fillStyle = f.deep ? "#f4c8ff" : "#dcc8ff";
            for (int i = 0; i < 9; i++) {   // shards flung up and out
              var a = (double)i / 9 * 6.283 + hash(i, f.seed) * 0.5; var d = R * (0.2 + 0.9 * Sqrt(k)) * (0.7 + hash(i + 9, f.seed) * 0.5); var z = 20 * k * (1 - k) * (0.6 + hash(i + 3, f.seed));
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.62 - z), 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "ram") {   // Песчаная ладья rams a foe: a white star where the bow struck and sand thrown the way it flies
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 4; double r = Round(3 + 5 * (1 - k));
            l.globalAlpha = 1 - k; l.fillStyle = "#ffffff";
            l.fillRect(cx - r, cy, r * 2 + 1, 1); l.fillRect(cx, cy - r, 1, r * 2 + 1);
            l.fillStyle = "#ffe9a8"; l.fillRect(cx - 1, cy - 1, 3, 3);
            l.fillStyle = "#e8cc96";
            for (int i = 0; i < 6; i++) {
              var d = (6 + i * 2.5) * k * PPU; var sp = (i - 2.5) * 0.35;
              l.fillRect(Round(cx + (f.nx - f.ny * sp) * d), Round(cy + 4 + (f.ny + f.nx * sp) * d * 0.7 - 6 * k * (1 - k)), 2, 1 + (i % 2));
            }
            l.globalAlpha = 1;
          } else if (f.type == "icebreak") {   // Тонкий лёд: the sheet gives way, shards of it jump up and fall back
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y); var t = f.t; var R = f.rx * PPU;
            for (int i = 0; i < 12; i++) {
              var an = (double)i / 12 * PI * 2 + 0.2; var v = R * (0.8 + (i % 3) * 0.3); var px = Round(cx + Cos(an) * v * Min(t, 0.3) * 2.2); var py = Round(cy + Sin(an) * v * 0.5 * Min(t, 0.3) * 2.2 - 60 * t + 160 * t * t);
              l.fillStyle = "rgba(42,64,108," + (0.7 * a).toFixed(3) + ")"; l.fillRect(px - 1, py - 1, 4, 3);
              l.fillStyle = "rgba(236,248,255," + a.toFixed(3) + ")"; l.fillRect(px, py, i % 2 != 0 ? 2 : 3, 1);
            }
          } else if (f.type == "ermsplash" || f.type == "ermrose" || f.type == "ermmarks") {   // Горностай-фигурист: the floe goes over, flowers, the judges
            ermFx(f, X, Y);
          } else if (f.type == "icedunk") {   // a foe falls into the water: a splash and drops
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y); var t = f.t; var R = f.r * PPU;
            l.strokeStyle = "rgba(214,236,255," + (0.9 * a).toFixed(3) + ")"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, R * (0.8 + k * 1.2), R * 0.35 * (0.8 + k * 1.2), 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 7; i++) {
              var an = -PI / 2 + (i - 3) * 0.35; var v = 40 + (i % 3) * 12;
              l.fillStyle = i % 2 != 0 ? "rgba(236,248,255," + a.toFixed(3) + ")" : "rgba(80,130,180," + a.toFixed(3) + ")";
              l.fillRect(Round(cx + Cos(an) * v * t), Round(cy - 2 + Sin(an) * v * t + 120 * t * t), 2, 2);
            }
          } else if (f.type == "toadtongue") {   // Жабий язык: the tongue flicks out to the spell and back, a pink glow at its tip
            var k = f.t / f.life; var @out = k < 0.45 ? k / 0.45 : 1 - (k - 0.45) / 0.55; var cx = X(f.x); var cy = Y(f.y);
            var ex = cx + (X(f.tx) - cx) * @out; var ey = cy + (Y(f.ty) - cy) * @out; var n = Max(1, Round(Hypot(ex - cx, ey - cy)));
            for (double i = 0; i <= n; i++) {
              var q = i / n; var x = Round(cx + (ex - cx) * q); var y = Round(cy + (ey - cy) * q);
              l.fillStyle = "#3a0e1c"; l.fillRect(x, y + 1, 1, 1);
              l.fillStyle = "#e8708e"; l.fillRect(x, y, 1, 1);
            }
            l.fillStyle = "#ff9ab8"; l.fillRect(Round(ex) - 1, Round(ey) - 1, 3, 2);
            if (k < 0.5) glow(ex, ey, 7, "rgba(255,110,200,A)", 0.5 * (1 - k * 2));
          } else if (f.type == "heronjab") {   // Цапля: the beak darts out along its line, a pale streak fading back from the tip
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y) - 4; var ux = Cos(f.a); var uy = Sin(f.a); var L = f.len * PPU;
            var @out = L * Min(1, k / 0.25);   // the tip runs out in the first quarter
            for (double r = 4; r < @out; r++) {
              l.fillStyle = "rgba(255,236,170," + (a * (0.2 + 0.7 * r / L)).toFixed(3) + ")";
              l.fillRect(Round(cx + ux * r), Round(cy + uy * r), 1, 1);
            }
            if (k < 0.45) {
              var tx = Round(cx + ux * @out); var ty = Round(cy + uy * @out);
              l.fillStyle = "rgba(255,255,240," + (1 - k / 0.45).toFixed(3) + ")"; l.fillRect(tx - 1, ty, 3, 1); l.fillRect(tx, ty - 1, 1, 3);
            }
          } else if (f.type == "rookpeck") {   // Грач на огонёк: the beak strikes the glow, black feathers fly and drift down
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y); var t = f.t;
            if (k < 0.3) { l.fillStyle = "rgba(255,255,240," + (1 - k / 0.3).toFixed(3) + ")"; l.fillRect(Round(cx) - 3, Round(cy), 7, 1); l.fillRect(Round(cx), Round(cy) - 3, 1, 7); }
            for (int i = 0; i < 8; i++) {
              var an = (double)i / 8 * PI * 2 + 0.4; var v = 22 + (i % 3) * 8; var sway = Sin(t * 9 + i * 1.7) * 3 * k;
              var px = Round(cx + Cos(an) * v * Min(t, 0.25) * 2 + sway); var py = Round(cy + Sin(an) * v * Min(t, 0.25) * 1.4 + 20 * t * t);
              l.fillStyle = "rgba(200,190,220," + (0.5 * a).toFixed(3) + ")"; l.fillRect(px - 1, py - 1, i % 2 != 0 ? 4 : 3, 3);
              l.fillStyle = "rgba(18,12,26," + a.toFixed(3) + ")"; l.fillRect(px, py, i % 2 != 0 ? 3 : 2, 1);
            }
          } else if (f.type == "misfire") {   // Осечка: the spell bursts in the caster's hand, a ring running out to its reach, shards flying, smoke left
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y); var R = f.r * PPU; var rr = R * (0.25 + 0.75 * Sqrt(k));
            var col = f.hex ? "150,215,255" : "255,70,120"; var hot = f.hex ? "235,250,255" : "255,225,150";
            l.fillStyle = "rgba(40,24,48," + (0.45 * a).toFixed(3) + ")";   // smoke where it went off
            l.beginPath(); l.ellipse(cx, cy - k * 8, 3 + k * 7, 2 + k * 5, 0, 0, PI * 2); l.fill();
            l.lineWidth = 3; l.strokeStyle = "rgba(20,8,24," + (0.55 * a).toFixed(3) + ")";   // the ring, dark under so it reads on snow and rye
            l.beginPath(); l.ellipse(cx, cy + 3, rr, rr * 0.55, 0, 0, PI * 2); l.stroke();
            l.lineWidth = 1.5; l.strokeStyle = "rgba(" + col + "," + (0.95 * a).toFixed(3) + ")";
            l.beginPath(); l.ellipse(cx, cy + 3, rr, rr * 0.55, 0, 0, PI * 2); l.stroke();
            if (k < 0.45) {   // the flash at the hand
              l.globalCompositeOperation = "lighter";
              glow(cx, cy, 6 + 10 * (1 - k / 0.45), "rgba(" + hot + ",A)", 0.9 * (1 - k / 0.45));
              l.globalCompositeOperation = "source-over";
            }
            for (int i = 0; i < 10; i++) {   // shards of the spell
              var an = (double)i / 10 * PI * 2 + 0.3; var v = R * (0.9 + (i % 3) * 0.25); var px = Round(cx + Cos(an) * v * Sqrt(k)); var py = Round(cy + Sin(an) * v * 0.6 * Sqrt(k) + 18 * k * k);
              l.fillStyle = "rgba(20,8,24," + (0.6 * a).toFixed(3) + ")"; l.fillRect(px - 1, py - 1, 4, 4);
              l.fillStyle = i % 3 != 0 ? "rgba(" + col + "," + a.toFixed(3) + ")" : "rgba(" + hot + "," + a.toFixed(3) + ")"; l.fillRect(px, py, 2, 2);
            }
          } else if (f.type == "pipenote") {   // Колдовская свирель: a note flies from the pipe in an arc to the foe it takes
            var k = f.t / f.life; var a = 1 - k * k; var px = f.x + (f.tx - f.x) * k; var py = f.y + (f.ty - f.y) * k - Sin(k * PI) * (10 + f.seed * 2);
            l.globalCompositeOperation = "lighter"; glow(X(px), Y(py) + 2, 6, "rgba(120,255,160,A)", 0.5 * a); l.globalCompositeOperation = "source-over";
            l.globalAlpha = a; pipeNote(Round(X(px)) - 1, Round(Y(py)) - 2, "#e4ffd8"); l.globalAlpha = 1;
          } else if (f.type == "thrallbite") {   // a spellbound foe bites its own: two green fangs snap shut
            var k = f.t / f.life; var a = 1 - k; var cx = Round(X(f.x)); var cy = Round(Y(f.y)); var g = Round(4 * (1 - k));
            l.fillStyle = "rgba(12,32,20," + (0.7 * a).toFixed(3) + ")"; l.fillRect(cx - 3, cy - g - 3, 7, 3); l.fillRect(cx - 3, cy + g + 1, 7, 3);
            l.fillStyle = "rgba(200,255,200," + a.toFixed(3) + ")";
            foreach (var x in new double[] { -2, 0, 2 }) { l.fillRect(cx + x, cy - g - 2, 1, 2); l.fillRect(cx + x, cy + g + 1, 1, 2); }
          } else if (f.type == "thrallend") {   // the spell breaks: the notes fall off it as grey flakes
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y);
            for (int i = 0; i < 4; i++) {
              var px = Round(cx + (i - 1.5) * 4 + Sin(k * 6 + i) * 1.5); var py = Round(cy + k * 10 + (i % 2) * 2);
              l.fillStyle = "rgba(24,28,24," + (0.6 * a).toFixed(3) + ")"; l.fillRect(px, py + 1, 2, 2);
              l.fillStyle = "rgba(160,190,160," + a.toFixed(3) + ")"; l.fillRect(px, py, 1, 2);
            }
          } else if (f.type == "dwup" || f.type == "dwhit" || f.type == "dwfall") {   // Сухостой
            dwFx(f, X, Y);
          } else if (f.type == "rugland" || f.type == "rugfade") {   // Шальной ковёр
            rugFx(s, f, X, Y);
          } else if (f.type == "gfeather") {   // Гуси
            gooseFx(f, X, Y);
          } else if (f.type == "stovegulp") { stoveGulpFx(f, X, Y);   // Печь-погорелица
          } else if (f.type == "stoveburst") { stoveBurstFx(f, X, Y);
          } else if (f.type == "stovecinder") { stoveCinderFx(f, X, Y);
          } else if (f.type == "jinhit") { jinHitFx(f, X, Y);   // Джинн
          } else if (f.type == "jinpuff") { jinPuffFx(f, X, Y);
          } else if (f.type == "jinwish") { jinWishFx(f, X, Y);
          } else if (f.type == "flxgrow") { /* Полудница: drawn on the ground (flxGround) */
          } else if (f.type == "flxcut" || f.type == "flxslash" || f.type == "flxwrath" || f.type == "flxshirt" || f.type == "shirthit") { flxFx(f, X, Y);
          } else if (f.type == "vlkturn") { vlkTurnFx(f, X, Y);   // Волкодлак
          } else if (f.type == "vlkpull") { vlkPullFx(f, X, Y);
          } else if (f.type == "vlkcut") { vlkCutFx(f, X, Y);
          } else if (f.type == "vlkdown") { vlkDownFx(f, X, Y);
          } else if (f.type == "lodspark") { lodSparkFx(f, X, Y);   // Железняк
          } else if (f.type == "lodpick") { lodPickFx(f, X, Y);
          } else if (f.type == "lodvain") { lodVainFx(f, X, Y);
          } else if (f.type == "mimecut") { mimeCutFx(f, X, Y);   // Передразница
          } else if (f.type == "mimeburst") { mimeBurstFx(f, X, Y);
          } else if (f.type == "orgring" || f.type == "orgfull") {   // Хрустальный орган
            orgRingFx(f, X, Y);
          } else if (f.type == "orgmiss") {
            orgMissFx(f, X, Y);
          } else if (f.type == "gateslam") {   // Ворота заставы
            gateSlamFx(f, X, Y);
          } else if (f.type == "gatechip") {
            gateChipFx(f, X, Y);
          } else if (f.type == "hutstep") {   // Избушка на курьих ножках
            hutStepFx(f, X, Y);
          } else if (f.type == "hutkick") {
            hutKickFx(f, X, Y);
          } else if (f.type == "hutsit") {
            hutSitFx(f, X, Y);
          } else if (f.type == "bkhsong") {   // Бархан
            bkhFx(s, f, X, Y);
          } else if (f.type == "smanhit" || f.type == "smangrow" || f.type == "smanup") {   // Снеговик
            smanFx(s, f, X, Y);
          } else if (f.type == "drakechip" || f.type == "drakehatch" || f.type == "drakesip") {   // Драконье яйцо
            drakeFx(s, f, X, Y);
          } else if (f.type == "sphsand" || f.type == "sphgaze" || f.type == "sphslam") {   // Каменный сфинкс
            sphFx(f, X, Y);
          } else if (f.type == "swnhit" || f.type == "swnpour" || f.type == "swnskin") {   // Царевна-лягушка
            swnFx(f, X, Y);
          } else if (f.type == "anvhole") {
            nailPop(f, X, Y);
          } else if (f.type == "anvhit") {   // Небесная кузня
            anvFx(f, X, Y);
          } else if (f.type == "sawslam" || f.type == "sawland" || f.type == "sawend") {   // Подкидная доска
            sawFx(f, X, Y);
          } else if (f.type == "samfuel" || f.type == "samcup") {   // Самовар
            samFx(f, X, Y);
          } else if (f.type == "rickup" || f.type == "rickhit" || f.type == "rickgone" || f.type == "ricklit" || f.type == "rickland" || f.type == "rickout") {   // Скирда
            rickFx(f, X, Y);
          } else if (f.type == "augerbite") {   // Гномий бурав bites in: grey chips kicked back out the way it came, and a dull ring
            double k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), nx = -f.dy, ny = f.dx;
            l.strokeStyle = "rgba(" + (f.gold ? "190,230,255" : "220,215,200") + "," + (0.7 * a).toFixed(3) + ")"; l.lineWidth = 1;
            l.beginPath(); l.arc(Round(cx) + 0.5, Round(cy) + 0.5, 2 + k * 5, 0, PI * 2); l.stroke();
            for (int i = 0; i < 5; i++) {
              double side = (hash(i, f.seed) - 0.5) * 1.6, d = (3 + 9 * hash(i + 20, f.seed)) * Min(1, k * 2.2);
              l.fillStyle = i % 2 != 0 ? "rgba(150,140,125," + a.toFixed(3) + ")" : "rgba(215,200,170," + a.toFixed(3) + ")";
              l.fillRect(Round(cx + (f.dx + nx * side) * d), Round(cy + (f.dy + ny * side) * d + k * k * 5), 1, 1);
            }
          } else if (f.type == "augerburst") {   // the auger bursts out through a felled foe: a flash, and a fan of sparks and chips
            // thrown on along its way, hotter for the spin it had
            double k = f.t / f.life, a = 1 - k, cx = X(f.x), cy = Y(f.y), nx = -f.dy, ny = f.dx;
            var hot = f.gold ? "190,235,255" : f.k > 0.5 ? "255,236,150" : "255,170,80";
            l.globalCompositeOperation = "lighter"; glow(cx, cy, 6 + 6 * f.k + 4 * k, "rgba(" + hot + ",A)", 0.8 * a); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 8; i++) {
              double side = (hash(i, f.seed) - 0.5) * 1.3, d = (4 + 14 * hash(i + 30, f.seed)) * Min(1, k * 1.8);
              l.fillStyle = "rgba(" + (i % 3 == 2 ? "200,190,170" : hot) + "," + a.toFixed(3) + ")";
              double x = Round(cx + (f.dx + nx * side) * d), y = Round(cy + (f.dy + ny * side) * d + k * k * 4);
              l.fillRect(x, y, i % 3 == 2 ? 1 : 2, 1);
            }
          } else if (f.type == "tumbleburst") {   // Перекати-поле falls apart: a puff of dust and chaff, a ring of dust running out over the
            // ground, and stems and thorns flying out to its reach and dropping
            var k = f.t / f.life; var a = 1 - k; double R = f.r * PPU; var cx = X(f.x); var cy = Y(f.y); double n = 14 + Min(26, f.n * 3); var C = f.gold ? TUMBLE_PALE : TUMBLE_C;
            var dust = f.gold ? "255,226,160" : "196,176,140";
            for (int i = 0; i < 7; i++) {
              var b = hash(i + 80, f.seed) * PI * 2; var d = R * 0.45 * Min(1, k * 2.5); double z = Round(2 + R * 0.1 * (1 - k * 0.5));
              l.fillStyle = "rgba(" + dust + "," + (0.4 * a).toFixed(3) + ")";
              l.fillRect(Round(cx + Cos(b) * d) - z, Round(cy - R * 0.25 + Sin(b) * d * 0.7) - z, z * 2, z * 2 - 1);
            }
            l.fillStyle = "rgba(" + dust + "," + (0.55 * a).toFixed(3) + ")";
            for (int i = 0; i < 24; i++) { var b = (double)i / 24 * PI * 2; l.fillRect(Round(cx + Cos(b) * R * k) - 1, Round(cy + Sin(b) * R * k * 0.7), 2, 2); }
            for (int i = 0; i < n; i++) {
              var b = hash(i, f.seed) * PI * 2; var d = R * (0.3 + 0.9 * hash(i + 40, f.seed)) * Min(1, k * 1.8);
              double x = Round(cx + Cos(b) * d); double y = Round(cy - R * 0.35 + Sin(b) * d * 0.8 + k * k * 10);
              l.globalAlpha = a; l.fillStyle = C[0];
              if (i % 2 != 0) { l.fillRect(x, y + 1, 3, 1); l.fillStyle = C[2 + i % 3 % 2]; l.fillRect(x, y, 3, 1); }
              else { l.fillRect(x + 1, y, 1, 3); l.fillStyle = C[2 + i % 3 % 2]; l.fillRect(x, y, 1, 3); }
            }
            l.globalAlpha = 1;
          } else if (f.type == "mothlight") {   // Огнёвка catches fire: a puff of flame where it touched, sparks jumping up
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y);
            l.globalCompositeOperation = "lighter"; glow(cx, cy, 5 + 8 * k, "rgba(255,200,90,A)", 0.9 * a); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 6; i++) {
              var an = -PI / 2 + (i - 2.5) * 0.45; var v = 6 + 10 * k + (i % 2) * 3;
              l.fillStyle = i % 2 != 0 ? "rgba(255,243,184," + a.toFixed(3) + ")" : "rgba(255,140,40," + a.toFixed(3) + ")";
              l.fillRect(Round(cx + Cos(an) * v), Round(cy + Sin(an) * v), 1, 2);
            }
          } else if (f.type == "mothfire") {   // Огнёвка bursts: a white flash, a ring of fire running out to its reach, burning
            // scraps of wing fluttering off and down, a wisp of smoke (felled first, the same: only the hero is spared)
            var k = f.t / f.life; var a = 1 - k; var cx = X(f.x); var cy = Y(f.y) + 2; var R = f.r * PPU; var rr = R * (0.3 + 0.7 * Sqrt(k)); double sd = Floor((f.x * 7 + f.y * 13) % 997);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy - 3, R * (0.5 + 0.4 * k), "rgba(255,130,40,A)", 0.75 * a);
            if (k < 0.3) glow(cx, cy - 3, R * 0.45, "rgba(255,246,210,A)", 1 - k / 0.3);
            l.globalCompositeOperation = "source-over";
            l.globalAlpha = 0.4 * a; pxEllipse(l, cx, cy, rr, rr * 0.6, "#2a0e08"); l.globalAlpha = 1;   // the scorch under it
            l.lineWidth = 3; l.strokeStyle = "rgba(42,12,6," + (0.5 * a).toFixed(3) + ")";
            l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.6, 0, 0, PI * 2); l.stroke();
            l.lineWidth = k < 0.3 ? 2 : 1; l.strokeStyle = k < 0.3 ? "rgba(255,240,176," + a.toFixed(3) + ")" : "rgba(255,138,58," + a.toFixed(3) + ")";
            l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.6, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 8; i++) {   // burning scraps of wing, flung out, then fluttering down
              var an = (double)i / 8 * PI * 2 + hash(i, sd) * 0.6; var v = R * (0.5 + 0.6 * hash(i + 10, sd));
              var px = Round(cx + Cos(an) * v * Sqrt(k) + Sin(s.t * 12 + i) * 1.5); var py = Round(cy - 4 + Sin(an) * v * 0.6 * Sqrt(k) + 14 * k * k);
              l.fillStyle = "rgba(42,12,6," + (0.6 * a).toFixed(3) + ")"; l.fillRect(px - 1, py - 1, 3, 3);
              l.fillStyle = k < 0.5 ? (i % 2 != 0 ? "#ffc54a" : "#ff7a24") : (i % 2 != 0 ? "#c03a18" : "#6a4c40"); l.globalAlpha = a; l.fillRect(px, py, 2, 1); l.globalAlpha = 1;
            }
            if (k > 0.3) { l.fillStyle = "rgba(60,44,48," + (0.5 * a).toFixed(3) + ")"; l.beginPath(); l.ellipse(cx, cy - 6 - k * 8, 2 + k * 4, 1.5 + k * 3, 0, 0, PI * 2); l.fill(); }
          } else if (f.type == "shadehold") {   // Долгая тень: the shadow takes hold of a walker's feet, a dark ring closing on them
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 2; var r = 10 * (1 - k) + 3;
            l.strokeStyle = "rgba(150,100,230," + (0.8 * (1 - k)).toFixed(3) + ")"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, r, r * 0.4, 0, 0, PI * 2); l.stroke();
            l.fillStyle = "rgba(26,14,38," + (0.6 * (1 - k)).toFixed(3) + ")";
            for (int i = 0; i < 4; i++) { var a = i * PI / 2 + k * 2; l.fillRect(Round(cx + Cos(a) * r), Round(cy + Sin(a) * r * 0.4) - 1, 2, 2); }
          } else if (f.type == "bankpuff") {   // Сугробы: a shot buried in the snow throws up a puff of it, the flakes falling back
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 4; var t = k * f.life;
            l.fillStyle = "rgba(63,74,114," + (0.85 * (1 - k)).toFixed(3) + ")";   // the hole it left in the snow
            l.beginPath(); l.ellipse(cx, cy + 3, 3 + k * 2, 1.5 + k, 0, 0, PI * 2); l.fill();
            l.beginPath(); l.ellipse(cx, cy - 2 - k * 6, 4 + k * 8, 3 + k * 6, 0, 0, PI * 2);   // the white burst where it sank, rimmed so it reads on the bank
            l.fillStyle = "rgba(250,252,255," + (0.85 * (1 - k)).toFixed(3) + ")"; l.fill();
            l.strokeStyle = "rgba(63,74,114," + (0.7 * (1 - k)).toFixed(3) + ")"; l.lineWidth = 1; l.stroke();
            for (int i = 0; i < 11; i++) {
              var a = -PI / 2 + (i - 5) * 0.3; var v = 18 + (i % 3) * 9;
              l.fillStyle = i % 2 != 0 ? "rgba(255,255,255," + (1 - k).toFixed(3) + ")" : "rgba(80,94,140," + (1 - k).toFixed(3) + ")";
              var sz = i % 4 == 0 ? 3 : 2;
              l.fillRect(Round(cx + Cos(a) * v * t), Round(cy + Sin(a) * v * t + 70 * t * t), sz, sz);
            }
          } else if (f.type == "furrowring") {   // Обережная борозда: the ring the furrow closed flares gold and burns out, sparks going up its rim
            var k = f.t / f.life; var a = 1 - k;
            l.beginPath(); l.moveTo(X(f.pts[0].x), Y(f.pts[0].y));
            for (int i = 1; i < f.pts.Count; i++) l.lineTo(X(f.pts[i].x), Y(f.pts[i].y));
            l.closePath();
            l.globalCompositeOperation = "lighter";
            l.fillStyle = "rgba(255,190,90," + (0.32 * a * a).toFixed(3) + ")"; l.fill();
            l.lineJoin = "round";
            l.strokeStyle = "rgba(255,150,50," + (0.85 * a).toFixed(3) + ")"; l.lineWidth = 4; l.stroke();
            l.strokeStyle = "rgba(255,244,200," + (0.95 * a).toFixed(3) + ")"; l.lineWidth = 1; l.stroke();
            l.lineJoin = "miter"; l.lineWidth = 1;
            var step = Max(1, Floor(f.pts.Count / 16.0));
            for (int i = 0; i < f.pts.Count; i += (int)step) {   // flames licking up off the rim
              var q = f.pts[i]; var hgt = Round((6 + 10 * hash(i, 7)) * Min(1, k * 4) * a);
              l.fillStyle = "rgba(255," + (180 + Round(60 * hash(i, 3))) + ",110," + (0.8 * a).toFixed(3) + ")";
              l.fillRect(Round(X(q.x)), Round(Y(q.y)) - hgt, 1, hgt);
            }
            l.globalCompositeOperation = "source-over";
          } else if (f.type == "furrowhit") {   // a foe inside the ring: a tongue of gold fire licks up him
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 10, "rgba(255,170,70,A)", 0.7 * (1 - k));
            l.fillStyle = "rgba(255,226,150," + (0.9 * (1 - k)).toFixed(3) + ")";
            for (int i = 0; i < 3; i++) l.fillRect(Round(cx - 3 + i * 3), Round(cy + 4 - k * 16 - i * 2), 1, 3);
            l.globalCompositeOperation = "source-over";
          } else if (f.type == "ploughdust") {   // the plough's time is up: it fades upward as pale dust drifts off it
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            spr("plough", 0, cx, cy - 10 - Round(k * 6), Cos(f.a) < 0, false, 0.85 * (1 - k));
            l.fillStyle = "rgba(206,222,255," + (0.7 * (1 - k)).toFixed(3) + ")";
            for (int i = 0; i < 10; i++) l.fillRect(Round(cx - 13 + hash(i, 5) * 26), Round(cy - 4 - hash(i, 9) * 18 - k * 14), 1, 1);
          } else if (f.type == "sailwreck") {   // the sail tears and the yacht falls to planks: boards tumble out, a strip of cloth flutters off
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var back = Cos(f.a) < 0 ? 1 : -1;
            l.globalAlpha = Min(1, 2.2 * (1 - k));
            for (int i = 0; i < 9; i++) {
              var a = -PI / 2 + (hash(i, f.seed) - 0.5) * 2.6; var v = 26 + hash(i + 9, f.seed) * 40; double t = Min(k, 0.75) * f.life;
              var x = cx + Cos(a) * v * t; var y = cy - 4 + Sin(a) * v * t + 70 * t * t; var @long = i % 3 != 0;
              l.fillStyle = T(i % 2) ? "#824c25" : "#b5783c";
              if (@long) l.fillRect(Round(x) - 3, Round(y), 7, 2); else l.fillRect(Round(x), Round(y) - 3, 2, 6);
            }
            var cxk = cx + back * 30 * k; var cyk = cy - 26 - 10 * k + Sin(k * 12) * 3;   // the torn sail blown off behind
            l.fillStyle = "#e4cfa6"; l.fillRect(Round(cxk) - 4, Round(cyk), 8, 5); l.fillRect(Round(cxk) - 2 + Round(Sin(k * 20)), Round(cyk) + 5, 5, 2);
            l.fillStyle = "#9a3424"; l.fillRect(Round(cxk) - 4, Round(cyk) + 2, 8, 1);
            l.globalAlpha = 1;
          } else if (f.type == "watchflare" || f.type == "watchout") {   // Сторожевой костёр held: a pillar of light goes up and a ring of
            // fire runs out to where it burns the dead; trampled out: a puff of ash and grey smoke
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            if (f.type == "watchflare") {
              l.globalCompositeOperation = "lighter";
              glow(cx, cy - 10, 40, "rgba(255,170,70,A)", 0.9 * (1 - k));
              double pw = Round(10 * (1 - k)) + 2;   // the pillar
              l.fillStyle = ("rgba(255,210,120," + ((0.55 * (1 - k)).toFixed(2)) + ")"); l.fillRect(Round(cx - pw / 2), 0, pw, Round(cy - 4));
              l.fillStyle = ("rgba(255,250,220," + ((0.7 * (1 - k)).toFixed(2)) + ")"); l.fillRect(Round(cx - pw / 4), 0, Max(1, Round(pw / 2)), Round(cy - 4));
              l.globalCompositeOperation = "source-over";
              var R = f.r * PPU * Min(1, k * 2.5);
              l.strokeStyle = ("rgba(255,150,50," + ((0.9 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 3; l.beginPath(); l.ellipse(cx, cy, R, R * 0.8, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = ("rgba(255,230,150," + ((0.9 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, R, R * 0.8, 0, 0, PI * 2); l.stroke();
              for (int i = 0; i < 18; i++) {   // embers thrown out with the ring
                var a = (double)i / 18 * PI * 2 + f.seed * 6; var d = R * (0.7 + 0.3 * ((i * 7) % 5) / 5);
                l.fillStyle = T(i % 3) ? "#ffc54a" : "#ff7a24"; l.globalAlpha = 1 - k;
                l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.8 - k * 10), 2, 2);
              }
              l.globalAlpha = 1;
            } else {
              for (int i = 0; i < 10; i++) {
                var a = (double)i / 10 * PI * 2 + f.seed * 5; var d = 4 + k * 16;
                l.fillStyle = ("rgba(" + (T(i % 2) ? "90,90,100" : "150,140,130") + "," + ((0.7 * (1 - k)).toFixed(2)) + ")");
                l.fillRect(Round(cx + Cos(a) * d), Round(cy - 4 + Sin(a) * d * 0.5 - k * 12), 3, 2);
              }
            }
          } else if (f.type == "fairyburst") {   // a woken ring: a flash in its middle and a ring of spores blown out past it
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = f.r * PPU * Sqrt(k);
            l.globalCompositeOperation = "lighter";
            if (k < 0.35) glow(cx, cy - 2, 30, "rgba(170,255,190,A)", 0.8 * (1 - k / 0.35));
            l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - k;
            l.strokeStyle = "rgba(200,255,210,0.9)"; l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy, R, R * 0.62, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 24; i++) {   // spores riding the ring out
              var a = (double)i / 24 * 6.283 + hash(i, Floor(f.seed * 1e4)) * 0.3; var d = R * (0.85 + hash(i + 3, 7) * 0.3);
              l.fillStyle = T(i % 3) ? "#e8ffe0" : "#9af0b0";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.62 - 6 * k), 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "trophy") {   // Охотничий азарт: the felled elite's fang flies to the hero, then a gold-red ring bursts round him
            var H = CONFIG.omen.hunt; var h = s.hero; var hx = X(h.x); var hy = Y(h.y) - 6;
            if (f.t < H.fly) {
              var q = f.t / H.fly; var e = q * q * (3 - 2 * q); var sx = X(f.x); var sy = Y(f.y);
              var x = sx + (hx - sx) * e; var y = sy + (hy - sy) * e - Sin(PI * e) * 26;
              for (int j = 1; j <= 4; j++) {   // a trail of embers behind it
                double qe = Max(0, q - j * 0.05); var ee = qe * qe * (3 - 2 * qe);
                l.fillStyle = T(j % 2) ? "#ffd54a" : "#ff7a3c"; l.globalAlpha = 0.8 - j * 0.15;
                l.fillRect(Round(sx + (hx - sx) * ee), Round(sy + (hy - sy) * ee - Sin(PI * ee) * 26), 1, 1);
              }
              l.globalAlpha = 1;
              l.globalCompositeOperation = "lighter"; glow(x, y, 13, f.full ? "rgba(200,200,200,A)" : "rgba(255,170,60,A)", 0.8); l.globalCompositeOperation = "source-over";
              spr("trophyFang", 0, x, y, false, false, f.full ? 0.6 : 1);
            } else {
              var k = (f.t - H.fly) / (f.life - H.fly); var R = 8 + 16 * Sqrt(k);
              if (!f.full) { l.globalCompositeOperation = "lighter"; glow(hx, hy, 14 + 8 * k, "rgba(255,140,50,A)", 0.6 * (1 - k)); l.globalCompositeOperation = "source-over"; }
              l.globalAlpha = 1 - k; l.strokeStyle = f.full ? "#c8c8c8" : "#ffd54a"; l.lineWidth = 1;
              l.beginPath(); l.ellipse(hx, hy + 6, R, R * 0.55, 0, 0, PI * 2); l.stroke();
              if (!f.full) {   // the damage the trophies give now, rising over his head
                l.globalAlpha = Min(1, (1 - k) * 1.6);
                digits(hx, hy - 16 - Round(8 * k), "+" + JsNum.ToString(Round(Min(f.n, H.cap) * H.step * 100)) + "%", "#ffd54a");
                l.globalAlpha = 1 - k;
              }
              if (!f.full) for (int i = 0; i < 8; i++) {   // sparks thrown up off him
                var a = (double)i / 8 * 6.283 + f.n; var d = R * 0.8;
                l.fillStyle = T(i % 2) ? "#ff7a3c" : "#ffe680";
                l.fillRect(Round(hx + Cos(a) * d), Round(hy + 6 + Sin(a) * d * 0.55 - 10 * k), 1, 2);
              }
              l.globalAlpha = 1;
            }
          } else if (f.type == "poiseup" || f.type == "poisebreak") {   // Без царапины: the new spark flashes (all lit: a gold ring runs out);
            // a wound: the lit sparks fly off the ring as glassy shards and a pale ring bursts at his feet
            var P = CONFIG.omen.poise; var k = f.t / f.life; var hx = X(s.hero.x); var hy = Y(s.hero.y);
            if (f.type == "poiseup") {
              var (x, y, _) = poiseAt(f.n - 1, P.cap); double cx = Round(hx + x); double cy = Round(hy + y); var r = 1 + Round(4 * Sqrt(k));
              l.globalCompositeOperation = "lighter"; glow(cx, cy, 7, "rgba(255,220,130,A)", 0.8 * (1 - k)); l.globalCompositeOperation = "source-over";
              l.globalAlpha = 1 - k; l.fillStyle = "#fff6d0";
              l.fillRect(cx - r, cy, r * 2 + 1, 1); l.fillRect(cx, cy - r, 1, r * 2 + 1);
              if (f.full) { l.strokeStyle = ("rgba(255,214,110," + ((0.9 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1; l.beginPath(); l.ellipse(hx, hy + POISE_Y, POISE_RX + k * 16, POISE_RY + k * 6, 0, 0, PI * 2); l.stroke(); }
              l.globalAlpha = 1;
            } else {
              l.globalCompositeOperation = "lighter"; glow(hx, hy + POISE_Y, 24, "rgba(220,235,255,A)", 0.5 * (1 - k)); l.globalCompositeOperation = "source-over";
              l.strokeStyle = ("rgba(235,244,255," + ((0.9 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
              l.beginPath(); l.ellipse(hx, hy + POISE_Y, POISE_RX + k * 12, POISE_RY + k * 5, 0, 0, PI * 2); l.stroke();
              for (int i = 0; i < f.n; i++) {   // each lit spark flies off outward as a glassy shard, arcs up and falls
                var (x, y, _) = poiseAt(i, P.cap); var q = ((f.seed * (i + 3) * 7) % 13) / 13; var dx = x / POISE_RX; var dy = (y - POISE_Y) / POISE_RY;
                var @out = (14 + 14 * q) * Sqrt(k); double px = Round(hx + x + dx * @out); double py = Round(hy + y + dy * @out * 0.5 - 16 * k + 26 * k * k);
                l.globalAlpha = Min(1, 1.6 * (1 - k)); l.fillStyle = "rgba(20,12,30,0.5)"; l.fillRect(px - 1, py + 1, 3, 1);
                l.fillStyle = T(i % 2) ? "#ffcf4a" : "#e6f2ff";
                if (k < 0.5) { l.fillRect(px - 1, py - 1, 2, 2); l.fillStyle = "#ffffff"; l.fillRect(px - 1, py - 1, 1, 1); } else l.fillRect(px, py, 1 + (i % 2), 1);
              }
              l.globalAlpha = 1;
            }
          } else if (f.type == "kit") {   // Походный мешок: the pack pops up over the hero's head in a warm glow, motes spilling out
            var k = f.t / f.life; double hx = Round(X(s.hero.x)); double iy = Round(Y(s.hero.y)) - 30 - Round(Min(1, k * 4) * 6); double a = Min(1, k * 6, (1 - k) * 3);
            l.globalCompositeOperation = "lighter"; glow(hx, iy, 16, "rgba(255,200,110,A)", 0.5 * a); l.globalCompositeOperation = "source-over";
            spr("iPack", 0, hx, iy, false, k < 0.06, a);
            for (int i = 0; i < 6; i++) {   // a few bright motes jump out of it
              var an = -PI / 2 + (i - 2.5) * 0.45; var d = 6 + k * 18;
              l.globalAlpha = a; l.fillStyle = T(i % 2) ? "#ffe48a" : "#ffffff";
              l.fillRect(Round(hx + Cos(an) * d), Round(iy - 4 + Sin(an) * d + k * k * 10), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "forge") {   // Кузня: as the run opens the hero's weapon rings over his head under a blow per level it was forged up:
            // each blow flashes it white, throws a spray of sparks and lights one more gold pip under it; then it rises and fades
            double hx = Round(X(s.hero.x)); double k = Max(0, (f.t - FORGE_FX.t0 - FORGE_FX.hit * f.n - FORGE_FX.hold) / (f.life - FORGE_FX.t0 - FORGE_FX.hit * f.n - FORGE_FX.hold));
            double iy = Round(Y(s.hero.y)) - 34 - Round(10 * k * k); double a = Min(1, f.t / FORGE_FX.t0, 1 - k);
            double hits = Max(0, Min(f.n, Floor((f.t - FORGE_FX.t0) / FORGE_FX.hit) + 1)); var last = FORGE_FX.t0 + FORGE_FX.hit * (hits - 1); var since = T(hits) ? f.t - last : 9;
            l.globalCompositeOperation = "lighter"; glow(hx, iy, 14 + (since < 0.2 ? 6 * (1 - since / 0.2) : 0), "rgba(255,150,60,A)", 0.55 * a); l.globalCompositeOperation = "source-over";
            spr(f.icon, 0, hx, iy, false, since < 0.07, a);
            var lit = f.lv - f.n + hits; var px0 = hx - Round((f.lv * 3 - 1) / 2);
            for (int i = 0; i < f.lv; i++) {   // the weapon's level as pips, the forged ones lighting blow by blow
              var on = i < lit; var fresh = on && i == lit - 1 && T(hits) && since < 0.25;
              l.globalAlpha = a; l.fillStyle = "rgba(20,12,30,0.7)"; l.fillRect(px0 + i * 3 - 1, iy + 9, 4, 4);
              l.fillStyle = fresh ? "#ffffff" : on ? "#ffd54a" : "#5a4a3a"; l.fillRect(px0 + i * 3, iy + 10, 2, 2);
            }
            for (int b = 0; b < hits; b++) {   // the sparks of each blow, arcing out and falling
              var q = f.t - FORGE_FX.t0 - FORGE_FX.hit * b;
              if (q >= FORGE_FX.spark) continue;
              var fade = 1 - q / FORGE_FX.spark;
              if (q < 0.18) { l.globalAlpha = (1 - q / 0.18) * a; l.strokeStyle = "#ffe08a"; l.lineWidth = 1; l.beginPath(); l.ellipse(hx, iy, 8 + q * 70, 5 + q * 40, 0, 0, PI * 2); l.stroke(); }
              for (int j = 0; j < 12; j++) {
                var an = (double)j / 12 * 6.283 + b * 0.9 + 0.3; var v = 42 + ((j * 7 + b * 3) % 5) * 12;
                double x = Round(hx + Cos(an) * v * q); double y = Round(iy + Sin(an) * v * q * 0.75 + 120 * q * q); var big = q < 0.22;
                l.globalAlpha = Min(1, fade * 2) * a;
                l.fillStyle = "rgba(40,16,8,0.6)"; l.fillRect(x, y + (big ? 2 : 1), big ? 2 : 1, 1);
                l.fillStyle = T(j % 3) ? "#ffb43c" : "#fff3b8"; l.fillRect(x, y, big ? 2 : 1, big ? 2 : 1 + (j % 2));
              }
            }
            // the hammer: held up beside the weapon, it comes down on it at each blow and springs back, then fades with it
            var gap = FORGE_FX.t0 + FORGE_FX.hit * (f.n - 1) + 0.2;
            if (f.t < gap) {
              double b = Max(0, Min(f.n - 1, Ceil((f.t - FORGE_FX.t0) / FORGE_FX.hit - 0.4))); var rel = f.t - FORGE_FX.t0 - FORGE_FX.hit * b;
              double UP = -1.95; double HIT = -3.14; var A = rel < -0.12 ? UP : rel < 0 ? UP + (HIT - UP) * Pow(1 + rel / 0.12, 2) : HIT + (UP - HIT) * Min(1, rel / 0.2) * 0.6;
              var px = hx + 18; var py = iy + 3; double cx = Cos(A); double cy = Sin(A); var ha = a * Min(1, (gap - f.t) / 0.12);
              l.globalAlpha = ha;
              for (double i = 0; i <= 10; i += 0.5) { l.fillStyle = i < 2.5 ? "#512d18" : "#a8692e"; l.fillRect(Round(px + cx * i), Round(py + cy * i), 1, 1); }
              for (double d = 9; d <= 12.5; d += 0.5) for (double kq = -3.5; kq <= 3.5; kq += 0.5) {
                l.fillStyle = d >= 12.5 ? "#ffffff" : Abs(kq) >= 3.5 || d <= 9 ? "#262a40" : kq < -1 ? "#d6deef" : "#8d97b6";
                l.fillRect(Round(px + cx * d - cy * kq), Round(py + cy * d + cx * kq), 1, 1);
              }
            }
            l.globalAlpha = 1;
          } else if (f.type == "bump") {   // Медвежья лапа: one foe crashes into another: a white star at the point of the crash,
            // a puff of dust thrown out sideways and, down a long run of skittles, a gold ring growing with the count
            var k = f.t / f.life; double cx = Round(X(f.x)); double cy = Round(Y(f.y)); var arm = 3 + Round(5 * Sqrt(k)); var px = -f.ny; var py = f.nx;
            l.globalAlpha = 1 - k; l.fillStyle = "#ffffff";
            l.fillRect(cx - arm, cy, arm * 2 + 1, 1); l.fillRect(cx, cy - arm, 1, arm * 2 + 1);
            l.fillStyle = "#ffe08a";
            for (int i = 0; i < 4; i++) {   // and four short rays between its arms
              var ra = (i + 0.5) * PI / 2; var r0 = 2 + Round(3 * Sqrt(k));
              for (int j = 0; j < 2; j++) l.fillRect(Round(cx + Cos(ra) * (r0 + j)), Round(cy + Sin(ra) * (r0 + j)), 1, 1);
            }
            if (k < 0.4) { l.fillStyle = "#fff6d0"; l.fillRect(cx - 1, cy - 1, 3, 3); }
            for (int i = 0; i < 6; i++) {   // dust flung out either side of the line of flight
              var sd = T(i % 2) ? 1 : -1; var q = 3 + (i >> 1) * 3 + 10 * Sqrt(k); var fw = ((i >> 1) - 1) * 2;
              l.fillStyle = i < 2 ? "#e8dcc0" : "#bfae8c"; l.globalAlpha = (1 - k) * 0.85;
              l.fillRect(Round(cx + px * sd * q + f.nx * fw), Round(cy + py * sd * q * 0.7 + f.ny * fw - 4 * k), 2, 1);
            }
            if (f.n > 1) { l.globalAlpha = (1 - k) * 0.8; l.strokeStyle = f.n > 2 ? "#ffd54a" : "#f0e6d0"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, 4 + 10 * k + f.n, (4 + 10 * k + f.n) * 0.6, 0, 0, PI * 2); l.stroke(); }
            l.globalAlpha = 1;
          } else if (f.type == "bsting") {   // Пчелиный рой: a bee stings: a tiny white prick with four short rays, gold (red for the angry hive)
            var k = f.t / f.life; double cx = Round(X(f.x)); double cy = Round(Y(f.y)); var r = 1 + Round(3 * Sqrt(k));
            l.globalAlpha = 1 - k; l.fillStyle = f.evo ? "#ff9a6a" : "#ffe27a";
            l.fillRect(cx - r - 1, cy, 2, 1); l.fillRect(cx + r, cy, 2, 1); l.fillRect(cx, cy - r - 1, 1, 2); l.fillRect(cx, cy + r, 1, 2);
            if (k < 0.4) { l.fillStyle = "#ffffff"; l.fillRect(cx, cy, 1, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "castlecrack") { castleCrackFx(f, X, Y);
          } else if (f.type == "ballhit") {   // Каторжник's ball smacks into one of his own: a grey-white burst at the ball,
            // up where it flies, and chips of stone flung out
            var k = f.t / f.life; double cx = Round(X(f.x)); double cy = Round(Y(f.y)) - 10; var r = 3 + Round(6 * Sqrt(k));
            l.globalAlpha = 1 - k; l.fillStyle = "#ffffff";
            if (k < 0.35) l.fillRect(cx - 2, cy - 2, 5, 5);
            l.fillStyle = "#c9c4b8";
            for (int i = 0; i < 8; i++) {
              var an = (double)i / 8 * PI * 2 + 0.4;
              l.fillRect(Round(cx + Cos(an) * r), Round(cy + Sin(an) * r * 0.8), T(i % 2) ? 1 : 2, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "discglint") {   // Зеркальный диск glances off an edge of the view: a four-pointed star flashes there,
            // its long arms along the edge it struck, and a couple of sparks fly off it
            var k = f.t / f.life; double cx = Round(X(f.x)); double cy = Round(Y(f.y)); var @long = 4 + Round(7 * Sqrt(k)); var @short = 2 + Round(2 * Sqrt(k));
            var C = f.pearl ? new[] { "#ffffff", "#ffd6ec", "#d6f4ff" } : new[] { "#ffffff", "#ffe08a", "#fff1c4" }; var ax = f.side == 1 ? @short : @long; var ay = f.side == 1 ? @long : @short;
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 9 + 4 * k, f.pearl ? "rgba(255,210,245,A)" : "rgba(255,230,170,A)", 0.8 * (1 - k));
            l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - k;
            l.fillStyle = C[1]; l.fillRect(cx - ax, cy, ax * 2 + 1, 1); l.fillRect(cx, cy - ay, 1, ay * 2 + 1);
            l.fillStyle = C[0]; l.fillRect(cx - Ceil(ax / 2), cy, ax + 1, 1); l.fillRect(cx, cy - Ceil(ay / 2), 1, ay + 1); l.fillRect(cx - 1, cy - 1, 3, 3);
            l.fillStyle = C[2]; foreach (var q in new double[] { -1, 1 }) l.fillRect(cx + q * (2 + Round(4 * k)), cy + q * (2 + Round(4 * k)), 1, 1);
            l.globalAlpha = 1;
          } else if (f.type == "glance") {   // Перламутровая раковина: a shot glances off the hero: a pearly shell-shaped flash opening
            // towards where it flies back, and a few rainbow glints
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var r = 5 + 6 * Sqrt(k); var PEARL = new List<string> { "#ffd6ec", "#d6f4ff", "#fff1c4", "#ffffff" };
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 10 + 6 * k, "rgba(230,200,255,A)", 0.7 * (1 - k));
            l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 7; i++) {   // the ribs of a scallop fanned out away from where it flies, as if it rang off the shell
              var an = f.a + PI + (i - 3) * 0.32;
              l.globalAlpha = 1 - k; l.fillStyle = PEARL[i % 4];
              l.fillRect(Round(cx + Cos(an) * r), Round(cy + Sin(an) * r), 1, 1);
              l.fillRect(Round(cx + Cos(an) * r * 0.6), Round(cy + Sin(an) * r * 0.6), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "mirageburst") {   // Морок: the double tears apart row by row and the haze bursts out in a lilac ring
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = CONFIG.props.mirage.burst * PPU * (0.25 + 0.75 * Sqrt(k));
            if (k < 0.6) hazeDraw(mirageImg(s, f.flip, 4), cx, cy - Round(5 * k), s.t, 1, 16 * Sqrt(k / 0.6), 0.7 * (1 - k / 0.6));
            l.globalCompositeOperation = "lighter";
            if (k < 0.4) glow(cx, cy, 20 + 12 * k, "rgba(190,120,255,A)", 0.75 * (1 - k / 0.4));
            l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - k; l.strokeStyle = "#e0a8ff"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy + 12, R, R * 0.55, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 14; i++) {   // shreds of haze flung out and drifting up
              var a = (double)i / 14 * 6.283 + 0.4; var d = R * (0.55 + 0.45 * hash(i, 11));
              l.fillStyle = T(i % 2) ? "#fbe4ff" : "#b98cff";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + 12 + Sin(a) * d * 0.55 - 12 * k), T(i % 3) ? 1 : 2, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "wispcatch") {   // a caught marsh light bursts into cold sparks before it flits on
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 14 + 8 * k, "rgba(120,230,255,A)", 0.7 * (1 - k));
            l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 10; i++) {
              var a = (double)i / 10 * 6.283 + f.seed * 7; var d = 3 + 15 * Sqrt(k) * (0.7 + 0.3 * hash(i, 5));
              l.fillStyle = T(i % 2) ? "#e8ffff" : "#7fe0f0"; l.globalAlpha = 1 - k;
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.7 - 9 * k), T(i % 3) ? 1 : 2, T(i % 3) ? 1 : 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "hat" || f.type == "hatoff") {   // Шапка-невидимка
            hatFx(f, X, Y);
          } else if (f.type == "cuckoo") {   // Часы с кукушкой
            cuckFx(f, X, Y);
          } else if (f.type == "hornblow") {   // Охотничий рог: he lifts the horn to his lips, its bell toward where he faces, and three
            // brass rings of sound roll out to its reach, broken like a call carried on the wind
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var sd = f.flip ? -1 : 1;
            l.globalCompositeOperation = "lighter";
            if (k < 0.35) glow(cx + sd * 10, cy - 16, 14 + 8 * k, "rgba(255,200,90,A)", 0.6 * (1 - k / 0.35));
            l.globalCompositeOperation = "source-over";
            for (int j = 0; j < 3; j++) {
              var q = (k - j * 0.14) / 0.58; if (q <= 0 || q >= 1) continue;
              var R = f.r * PPU * (0.25 + 0.75 * Sqrt(q)); var a = (1 - q) * (T(j) ? 0.75 : 1); var segs = 14 + j * 2;
              for (int pass = 0; pass < 2; pass++) {
                l.globalAlpha = a; l.strokeStyle = pass == 0 ? "#5a3a10" : j == 0 ? "#fff0a8" : "#ffc850"; l.lineWidth = pass == 0 ? 3 : 1;
                for (int i = 0; i < segs; i++) {   // a broken ring: each piece a little longer than its gap
                  var a0 = (i + 0.2 + j * 0.33) / segs * PI * 2; var a1 = a0 + 0.62 / segs * PI * 2;
                  l.beginPath(); l.ellipse(cx, cy + 2, R, R * 0.7, 0, a0, a1); l.stroke();
                }
              }
            }
            if (k < 0.75) {   // the horn at his lips, raised in a blink and lowered at the end
              var up = Min(1, k / 0.08); var dn = k > 0.6 ? (k - 0.6) / 0.15 : 0;
              spr("iHorn", 0, cx + sd * 9, cy - 14 - Round(5 * up) + Round(6 * dn), f.flip, false, 1 - dn);
            }
            l.globalAlpha = 1;
          } else if (f.type == "revenge") {   // Медальон возмездия: a wound strikes back, a bronze-red ring with spikes flies out to its reach
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 2; var R = f.r * PPU * (0.35 + 0.65 * Sqrt(k)); var e = 1 - k;
            l.globalCompositeOperation = "lighter";
            if (k < 0.4) glow(cx, cy - 4, 16 + 10 * k, "rgba(255,90,60,A)", 0.7 * (1 - k / 0.4));
            l.globalCompositeOperation = "source-over";
            l.globalAlpha = e;
            l.strokeStyle = "#7a1a22"; l.lineWidth = 3;
            l.beginPath(); l.ellipse(cx, cy, R, R * 0.7, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "#ffb04a"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, R, R * 0.7, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 12; i++) {   // spikes standing out of the ring, pointing away
              var a = (double)i / 12 * PI * 2 + 0.26; double c = Cos(a); double sn = Sin(a) * 0.7; var px = cx + c * R; var py = cy + sn * R;
              l.strokeStyle = T(i % 2) ? "#ff6e5e" : "#ffe48a"; l.lineWidth = 2;
              l.beginPath(); l.moveTo(Round(px), Round(py)); l.lineTo(Round(px + c * 5 * e), Round(py + sn * 5 * e)); l.stroke();
            }
            l.globalAlpha = 1;
          } else if (f.type == "thunderbolt") {   // Сухая гроза: the bolt falls from above the screen, forks, and the spot flashes
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var e = 1 - k; var on = k < 0.08 || (k > 0.13 && k < 0.24);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy - 4, 30 + 26 * k, "rgba(200,215,255,A)", 0.9 * e * e);
            if (k < 0.3) glow(cx, cy - 4, 14, "rgba(255,255,240,A)", 1);
            l.globalCompositeOperation = "source-over";
            if (on) {
              var pts = new List<double[]> { new[] { cx, cy } }; double top = -12; double n = 9;
              for (int q = 1; q <= n; q++) pts.Add(new[] { cx + (hash(f.seed * 17 + q, 3) - 0.5) * 18 * (q / n), cy + (top - cy) * q / n });
              void line(List<double[]> P, double w, string col)
              {
                l.strokeStyle = col;
                l.lineWidth = w;
                l.beginPath();
                l.moveTo(Round(P[0][0]), Round(P[0][1]));
                for (var (l_p, i_p) = (P, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; l.lineTo(Round(p[0]), Round(p[1])); }
                l.stroke();
              }
              l.lineJoin = "bevel";
              line(pts, 5, "rgba(150,170,255,0.35)"); line(pts, 2, "#ffffff");
              foreach (var q in new double[] { 3, 6 }) {   // two forks
                var fx0 = pts[(int)q][0]; var fy0 = pts[(int)q][1]; var sd = hash(f.seed * 5 + q, 9) < 0.5 ? -1 : 1;
                line(new List<double[]> { new[] { fx0, fy0 }, new[] { fx0 + sd * 7, fy0 + 6 }, new[] { fx0 + sd * 10, fy0 + 14 } }, 1, "#dfe6ff");
              }
              l.lineJoin = "miter";
            }
            if (k > 0.1) {   // scorch ring and sparks thrown off the spot
              l.globalAlpha = e; l.strokeStyle = "#ffd27a"; l.lineWidth = 1;
              l.beginPath(); l.ellipse(cx, cy, 6 + 22 * k, (6 + 22 * k) * 0.6, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
              for (int q = 0; q < 10; q++) {
                var a = (double)q / 10 * PI * 2 + f.seed; var d = 4 + k * 20;
                l.fillStyle = T(q % 2) ? ("rgba(255,240,180," + (e.toFixed(3)) + ")") : ("rgba(255,150,60," + (e.toFixed(3)) + ")");
                l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.6 - k * 10), 1, 1);
              }
            }
          } else if (f.type == "thunderhit") {   // Сухая гроза: the flames catch at the hero's feet
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var e = 1 - k;
            l.globalCompositeOperation = "lighter";
            glow(cx, cy - 6, 14 + 8 * k, "rgba(255,120,40,A)", 0.75 * e);
            l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 8; i++) {
              var a = (double)i / 8 * PI * 2 + 0.4; var d = 3 + k * 10;
              l.fillStyle = T(i % 2) ? ("rgba(255,213,74," + (e.toFixed(3)) + ")") : ("rgba(255,110,40," + (e.toFixed(3)) + ")");
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.5 - k * 18), 1, 2);
            }
          } else if (f.type == "rifthit") {   // Разлом: the lava catches the hero's feet, a burst of flame and sparks
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var e = 1 - k;
            l.globalCompositeOperation = "lighter";
            glow(cx, cy - 6, 16 + 8 * k, "rgba(255,110,40,A)", 0.8 * e);
            l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 10; i++) {
              var a = (double)i / 10 * PI * 2; var d = 4 + k * 14;
              l.fillStyle = T(i % 2) ? ("rgba(255,197,74," + (e.toFixed(3)) + ")") : ("rgba(255,110,40," + (e.toFixed(3)) + ")");
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.5 - k * 16), 2, 2);
            }
          } else if (f.type == "markdown") {   // Знак ловчего: the marked foe falls, its brackets fly apart and a red flash rings out
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var e = 1 - k; var R = (f.r * PPU + 4) * (1 + 1.6 * k);
            l.globalCompositeOperation = "lighter";
            if (k < 0.5) glow(cx, cy, 14 + 10 * k, "rgba(255,80,60,A)", 0.8 * (1 - k / 0.5));
            l.globalCompositeOperation = "source-over";
            markCorners(cx, cy, Round(R), Round(R * 0.9), 4, e);
            l.globalAlpha = e * 0.9; l.strokeStyle = "#ffcabd"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, R * 0.8, R * 0.6, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1;
          } else if (f.type == "cragsink") {   // the avalanche is over: the crag settles back under the snow
            var sp = SP["crag"][f.v % 2]; var k = f.t / f.life; double cx = Round(X(f.x)); double gy = Round(Y(f.y)) + 3;
            l.save(); l.beginPath(); l.rect(cx - 14, gy - 40, 28, 40); l.clip();
            l.drawImage(sp.n, cx - Round((double)sp.w / 2), gy - sp.h + Round(k * k * sp.h));
            l.restore();
            pxEllipse(l, cx, gy - 1, Round(11 * (1 - k)) + 1, 2, "rgba(235,243,255,0.8)");
          } else if (f.type == "kitecut") {   // the string bites: a white nick across it and three flecks thrown off (gold and red from the dragon)
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 6;
            if (k < 0.45) {
              l.globalAlpha = 1 - k / 0.45; l.fillStyle = "#ffffff";
              for (int j = -3; j <= 3; j++) l.fillRect(Round(cx + f.vx * j), Round(cy + f.vy * j), 1, 1);
            }
            for (int j = 0; j < 3; j++) {
              var a = j * 2.1 + f.x; var dd = 2 + k * 8;
              l.globalAlpha = 1 - k; l.fillStyle = f.dragon ? (T(j % 2) ? "#ffd27a" : "#ff5a3a") : (T(j % 2) ? "#fff2c8" : "#ff7a6a");
              l.fillRect(Round(cx + Cos(a) * dd), Round(cy + Sin(a) * dd * 0.7 + k * 3), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "packcrash") {   // Седая волчица: heads knock: a jagged white flash, sparks flying out, snow thrown up all round
            double q = f.t / f.life, cx = Round(X(f.x)), cy = Round(Y(f.y));
            if (q < 0.45) {
              var R = 5 + q * 22;
              for (int i = 0; i < 8; i++) {
                double a = i / 8.0 * PI * 2 + 0.2, L = i % 2 != 0 ? R : R * 0.62;
                for (double r = 2; r < L; r += 1) { l.fillStyle = r < L * 0.5 ? "#ffffff" : "#ffe27a"; l.fillRect(Round(cx + Cos(a) * r), Round(cy + Sin(a) * r * 0.8), r < L * 0.4 ? 2 : 1, r < L * 0.4 ? 2 : 1); }
              }
            }
            for (int i = 0; i < 12; i++) {
              double a = i / 12.0 * PI * 2, R = 8 + q * 20, y = Round(cy + 6 + Sin(a) * R * 0.5 - Sin(q * PI) * (4 + i % 3 * 2));
              l.fillStyle = "rgba(255,255,255," + (0.9 * (1 - q)).toFixed(3) + ")"; l.fillRect(Round(cx + Cos(a) * R), y, 1 + i % 2, 1 + i % 2);
            }
          } else if (f.type == "cattrip") {   // Чёрная кошка: a foe trips on her trail: a puff of dust at its feet, two little stars spinning up
            var q = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.fillStyle = "rgba(150,130,110," + (0.7 * (1 - q)).toFixed(3) + ")";
            for (int i = 0; i < 6; i++) { var a = i * 1.05; var R = 2 + q * 6; l.fillRect(Round(cx + Cos(a) * R), Round(cy + 3 + Sin(a) * R * 0.4), 1 + (i & 1), 1); }
            for (int i = 0; i < 2; i++) {
              var a = s.t * 9 + i * PI; double sx = Round(cx + Cos(a) * 4), sy = Round(cy - 8 - q * 6 + Sin(a) * 1.5);
              l.globalAlpha = 1 - q; l.fillStyle = "#fff2a0"; l.fillRect(sx, sy - 1, 1, 3); l.fillRect(sx - 1, sy, 3, 1); l.globalAlpha = 1;
            }
          } else if (f.type == "placein") {   // Место силы: stepping into the circle, a ring of gold runs out from his feet
            var k = f.t / f.life; var rr = 4 + k * 22;
            l.globalAlpha = 1 - k; l.strokeStyle = "#ffe08a"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(X(f.x), Y(f.y + CONFIG.bog.foot), rr, rr * 0.62, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
          } else if (f.type == "bubcatch") {   // Зачарованные пузыри: a foe caught: a pale ring closes round it
            var k = f.t / f.life; var rr = Round(f.r * PPU + 8 - k * 6);
            l.globalAlpha = 0.8 * (1 - k); l.strokeStyle = "#e8f8ff"; l.lineWidth = 1;
            l.beginPath(); l.arc(X(f.x), Y(f.y) - 6, Max(2, rr), 0, PI * 2); l.stroke(); l.globalAlpha = 1;
          } else if (f.type == "bubblepop") {   // a bubble bursts: a ring that flies apart into droplets
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 7; var R0 = f.r * PPU * 0.8;
            if (k < 0.3) { l.globalAlpha = 0.7 * (1 - k / 0.3); l.strokeStyle = "#ffffff"; l.lineWidth = 1; l.beginPath(); l.arc(cx, cy, R0 + k * 12, 0, PI * 2); l.stroke(); }
            for (int j = 0; j < 8; j++)
            {
              double a = j / 8.0 * PI * 2 + f.seed * 0.4, dd = R0 + k * 12;
              l.globalAlpha = 1 - k; l.fillStyle = j % 3 == 0 ? "#ffc0ea" : j % 3 == 1 ? "#b8fff0" : "#e8f8ff";
              l.fillRect(Round(cx + Cos(a) * dd), Round(cy + Sin(a) * dd + k * k * 8), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "bubblefade") {   // a bubble that caught no one thins away
            var k = f.t / f.life;
            bubbleBall(X(f.x), Y(f.y) - 7, Max(2, Round(f.r * PPU * 0.8 * (1 + k * 0.3))), 0.6 * (1 - k), 0);
          } else if (f.type == "hurlland") {   // Элита-метательница: the thrown foe comes down: a ring of dust, clods flying out
            var Tr = CONFIG.elite.traits["hurler"]; var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = Tr.r * PPU;
            l.globalAlpha = 0.5 * (1 - k); pxEllipse(l, Round(cx), Round(cy), Round(R * (0.5 + k * 0.6)), Round(R * Tr.flat * (0.5 + k * 0.6)), "#8a7a62");
            l.fillStyle = "#5a4a36";
            for (int j = 0; j < 8; j++) { double a = j / 8.0 * PI * 2 + 0.4, dd = 4 + k * R * 0.9; l.globalAlpha = 1 - k; l.fillRect(Round(cx + Cos(a) * dd), Round(cy + Sin(a) * dd * Tr.flat - Sin(k * PI) * 6), 2, 2); }
            l.globalAlpha = 1;
          } else if (f.type == "leafblaze") {   // Метельщица: the leaves in the pile go up: a warm flash, flames licking up, burning leaves flying
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
            l.globalCompositeOperation = "lighter"; glow(cx, cy - 4, 34 + k * 16, "rgba(255,140,50,A)", 0.75 * (1 - k)); l.globalCompositeOperation = "source-over";
            for (int j = 0; j < 14; j++) {   // flames
              double x = Round(cx + (hash(j, f.seed) - 0.5) * 44), y0 = cy + (hash(j + 20, f.seed) - 0.5) * 26, hg = (8 + 12 * hash(j + 40, f.seed)) * Sin(Min(1, k * 1.15) * PI);
              l.globalAlpha = 0.9 * (1 - k * k);
              for (int q = 0; q < hg; q++) { int w = (int)Max(1, Round((1 - q / hg) * 3.4)); l.fillStyle = q < hg * 0.3 ? "#fff0a0" : q < hg * 0.65 ? "#ffb03c" : "#e8561c"; l.fillRect(x - (w >> 1) + (Floor(q / 2.0 + f.t * 20) % 2), Round(y0 - q), w, 1); }
            }
            for (int j = 0; j < 16; j++) {   // burning leaves
              double a = hash(j + 70, f.seed) * PI * 2, v = 30 + 60 * hash(j + 90, f.seed);
              l.globalAlpha = 1 - k; l.fillStyle = j % 3 != 0 ? LEAF_C[j % 4] : "#ffe27a";
              l.fillRect(Round(cx + Cos(a) * v * f.t + Sin(f.t * 12 + j) * 2), Round(cy + Sin(a) * v * f.t * 0.6 - 60 * f.t), 2, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "broomheap") {   // Помело: the pile is flung on: dust bursts out the way it went, straws fly, the pile's count over a big one
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), m = Min(1, 0.45 + f.n * 0.07);
            for (int j = 0; j < 12; j++) {
              double a = f.a + (hash(j, f.seed) - 0.5) * 2.2, d = (6 + 44 * m * hash(j + 5, f.seed)) * Sqrt(k), z = (3 + 4 * hash(j + 9, f.seed)) * m * (0.7 + k * 0.7);
              l.globalAlpha = 0.6 * (1 - k); pxEllipse(l, Round(cx + Cos(a) * d), Round(cy + Sin(a) * d - k * 6), Round(z), Round(z * 0.7), j % 2 != 0 ? "#d8c69c" : "#a08a60");
            }
            for (int j = 0; j < 10; j++) {   // straws
              double a = f.a + (hash(j + 21, f.seed) - 0.5) * 2.6, tt = f.t, v = 60 + 90 * hash(j + 3, f.seed), z = Max(0, 80 * tt - 200 * tt * tt), x = Round(cx + Cos(a) * v * tt), y = Round(cy + Sin(a) * v * tt - z), t2 = (j + Floor(f.t * 14)) % 3;
              l.globalAlpha = Min(1, (1 - k) * 2.5); l.fillStyle = j % 2 != 0 ? "#f0d68c" : "#a87c38";
              if (t2 == 0) l.fillRect(x - 1, y, 3, 1); else if (t2 == 1) l.fillRect(x, y - 1, 1, 3); else { l.fillRect(x, y, 1, 1); l.fillRect(x + 1, y - 1, 1, 1); l.fillRect(x - 1, y + 1, 1, 1); }
            }
            if (f.n >= 4) { l.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; digits(cx, cy - 50 - Min(1, k * 2) * 8, "×" + JsNum.ToString(f.n), f.n >= 8 ? "#ffd54a" : "#fff2cc", f.n >= 8 ? 2 : 1); }
            l.globalAlpha = 1;
          } else if (f.type == "lassoland") {   // Аркан: the thrown foe hits the ground: a ring of dust runs out, clods fly
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 4; var rr = f.r * PPU * (0.4 + 0.6 * k);
            l.globalAlpha = 0.6 * (1 - k); l.strokeStyle = "#e0cca4"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, rr, rr * f.flat, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 0.4 * (1 - k); pxEllipse(l, Round(cx), Round(cy), Round(5 + k * 8), Round(2 + k * 3), "#9a8466"); l.globalAlpha = 1;
            for (int j = 0; j < 6; j++) {
              var a = j / 6.0 * PI * 2 + f.seed; var dd = 3 + k * rr * 0.7;
              l.globalAlpha = 1 - k; l.fillStyle = T(j % 2) ? "#6a5236" : "#b89c72";
              l.fillRect(Round(cx + Cos(a) * dd), Round(cy + Sin(a) * dd * f.flat - Sin(k * PI) * 5), 2, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "weaselscoop") {   // Свисток ласки: where the weasel scoops the gems up, a ring of gold runs out and sparks rise
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 3; var rr = f.r * PPU * (0.35 + 0.65 * k);
            l.globalAlpha = 0.7 * (1 - k); l.strokeStyle = "#ffe48a"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.6, 0, 0, PI * 2); l.stroke();
            for (int j = 0; j < 6; j++) {
              var a = j / 6.0 * PI * 2 + 0.3; var dd = rr * 0.5;
              l.globalAlpha = 1 - k; l.fillStyle = T(j % 2) ? "#fff6d8" : "#93d2ff";
              l.fillRect(Round(cx + Cos(a) * dd), Round(cy + Sin(a) * dd * 0.6 - k * 10), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "stasisin") {   // Застывший миг: two pale rings run out from the hero as the foes' time stops
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 6;
            l.strokeStyle = "#d8ecff"; l.lineWidth = 1;
            for (int j = 0; j < 2; j++) {
              var q = Max(0, k - j * 0.25); var rr = 70 * q;
              if (q <= 0) continue;
              l.globalAlpha = 0.8 * (1 - q); l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.7, 0, 0, PI * 2); l.stroke();
            }
            l.globalAlpha = 1;
          } else if (f.type == "trapsnap") {   // Волчий капкан: the jaws snap shut: iron sparks jump off the teeth, a puff of dust
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.globalAlpha = 0.45 * (1 - k); pxEllipse(l, Round(cx), Round(cy) + 1, Round(4 + k * 6), Round(1 + k * 2), "#8a7e6e"); l.globalAlpha = 1;
            for (int j = 0; j < 4; j++) {
              var a = -PI / 2 + (j - 1.5) * 0.7 + f.seed; var dd = 2 + k * 8;
              l.globalAlpha = 1 - k; l.fillStyle = T(j % 2) ? "#fff4c8" : "#ffd060";
              l.fillRect(Round(cx + Cos(a) * dd), Round(cy - 4 + Sin(a) * dd + k * k * 7), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "stakehit") {   // Частокол: a foe runs onto a stake: chips of wood fly off it (sparks off a red-hot one)
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 7;
            for (int j = 0; j < 3; j++) {
              var a = j * 2.1 + f.x * 1.7; var dd = 1 + k * 7;
              l.globalAlpha = 1 - k; l.fillStyle = f.fire ? (T(j % 2) ? "#ffd060" : "#ff7a2a") : (T(j % 2) ? "#e4c48c" : "#a87a44");
              l.fillRect(Round(cx + Cos(a) * dd), Round(cy + Sin(a) * dd * 0.6 + k * k * 6), 1 + (j == 0 ? 1 : 0), 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "stakebreak") {   // a stake snaps: its point spins off away from the hero, chips and a puff of dust
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.globalAlpha = 0.5 * (1 - k); pxEllipse(l, Round(cx), Round(cy), Round(3 + k * 7), Round(1 + k * 3), "#8a7a62"); l.globalAlpha = 1;
            double px = Round(cx + f.side * k * 12), py = Round(cy - 14 - Sin(k * PI) * 8 + k * 10); var spin = Floor(k * 8) % 2;
            l.globalAlpha = 1 - k * k;
            l.fillStyle = f.fire ? "#ff8a2a" : "#c09058"; l.fillRect(px, py, T(spin) ? 3 : 1, T(spin) ? 1 : 3);
            l.fillStyle = f.fire ? "#fff0b0" : "#f6e6c0"; l.fillRect(px + (T(spin) ? 2 : 0), py, 1, 1);
            for (int j = 0; j < 5; j++) {
              var a = j * 1.26 + f.seed * 6; var dd = 2 + k * 10;
              l.fillStyle = f.fire ? (T(j % 2) ? "#ffd060" : "#ff5a1a") : (T(j % 2) ? "#e4c48c" : "#6a4a26");
              l.fillRect(Round(cx + Cos(a) * dd), Round(cy - 6 + Sin(a) * dd * 0.6 + k * k * 8), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "splinters") {   // Калёный острог: a broken stake bursts into red-hot splinters flying out all round
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 6; var R = f.r * PPU;
            if (k < 0.35) { l.globalCompositeOperation = "lighter"; glow(cx, cy, Round(R * 0.6), "rgba(255,140,50,A)", 0.4 * (1 - k / 0.35)); l.globalCompositeOperation = "source-over"; }
            for (int j = 0; j < 9; j++) {
              double a = j * 0.698 + f.seed * 6, d0 = R * k, d1 = R * Min(1, k + 0.18);
              l.globalAlpha = 1 - k; l.fillStyle = T(j % 3) ? "#ff8a2a" : "#fff0a0";
              double ax = cx + Cos(a) * d0, ay = cy + Sin(a) * d0 * 0.6, bx = cx + Cos(a) * d1, by = cy + Sin(a) * d1 * 0.6;
              for (int q = 0; q <= 2; q++) l.fillRect(Round(ax + (bx - ax) * q / 2.0), Round(ay + (by - ay) * q / 2.0), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "ravenpeck") {   // Чёрный ворон: the beak strikes, a white glint and two black feathers fluttering down
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 4;
            if (k < 0.4) { l.globalAlpha = 1 - k / 0.4; l.fillStyle = "#ffffff"; l.fillRect(cx - 2, cy, 5, 1); l.fillRect(cx, cy - 2, 1, 5); }
            for (int i = 0; i < 2; i++) {
              double sw = Sin(k * 9 + i * 2) * 3; var fx = Round(cx + (T(i) ? 4 : -4) * f.face * -1 + sw); double fy = Round(cy - 2 + k * 9 + i * 2);
              l.globalAlpha = 1 - k; l.fillStyle = "#100c1a"; l.fillRect(fx - 1, fy, 3, 1); l.fillStyle = "#3e3a5e"; l.fillRect(fx, fy - 1, 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "ravenexec") {   // finished off: a dark cross slashed over it, white at its heart, and a puff of black feathers
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 4; double R = Round(3 + Min(1, k * 4) * 4);
            l.globalAlpha = Min(1, (1 - k) * 2);
            for (double j = -R; j <= R; j++) {
              l.fillStyle = "#0c0814"; l.fillRect(cx + j - 1, cy + j, 3, 1); l.fillRect(cx + j - 1, cy - j, 3, 1);
              if (Abs(j) < R - 1) { l.fillStyle = Abs(j) < 2 ? "#ffffff" : "#c8b8ff"; l.fillRect(cx + j, cy + j, 1, 1); l.fillRect(cx + j, cy - j, 1, 1); }
            }
            for (int i = 0; i < 5; i++) {
              var a = (double)i / 5 * PI * 2 + 0.4; var dd = 3 + k * 9;
              l.fillStyle = "#16121f"; l.fillRect(Round(cx + Cos(a) * dd), Round(cy + Sin(a) * dd * 0.7 + k * 4), 2, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "ravenchain") {   // Вещунья's raven goes straight on after a kill: a lilac flick of light round it, a gold spark
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 6; double R = Round(2 + k * 7);
            l.globalAlpha = 1 - k;
            l.fillStyle = "#c8b8ff";
            for (int i = 0; i < 6; i++) { var a = (double)i / 6 * PI * 2 + k * 2; l.fillRect(Round(cx + Cos(a) * R), Round(cy + Sin(a) * R * 0.7), 1, 1); }
            l.fillStyle = "#ffd860"; l.fillRect(cx, cy - Round(k * 4), 1, 2); l.fillRect(cx - 1, cy + 1 - Round(k * 4), 3, 1);
            l.globalAlpha = 1;
          } else if (f.type == "umbrahit") {   // Тень-спутница: the shade's touch, three dark claw marks raked across the foe and a violet glint
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 3; var dir = f.flip ? -1 : 1;
            for (int i = -1; i <= 1; i++) for (int j = 0; j < 6; j++) {
              if (j > 6 * (k * 2.2)) break;   // they rake in fast
              double x = Round(cx + (j - 3) * dir + i * 2); double y = Round(cy - 3 + j + i * 2);
              l.globalAlpha = (1 - k) * 0.9; l.fillStyle = "#1a0c30"; l.fillRect(x, y + 1, 1, 1);
              l.fillStyle = j == 5 || j == 0 ? "#e4d4ff" : "#a47cf0"; l.fillRect(x, y, 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "coneland") {   // Белка-шишкомёт: the cone thumps down: a puff of dust, a few scales flying; where it
            // stopped (struck the hero, or after its bounce) it lies a moment, fading
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = f.r * PPU; double sd = Floor(f.seed * 1000);
            l.globalAlpha = 0.5 * (1 - k); l.fillStyle = "#d2c09a";
            foreach (var sg in new double[] { -1, 1 }) { var px = Round(cx + sg * R * (0.3 + 0.5 * k)); var py = Round(cy - 2 * k); var w = 3 + Round(3 * k); l.fillRect(px - w, py - 1, w * 2, 3); l.fillRect(px - w + 1, py - 2, w * 2 - 2, 4); }
            for (int i = 0; i < 6; i++) {
              var a = ((double)i / 6 + hash(i, sd) * 0.1) * PI * 2; double q = Min(1, k * 1.8); var dd = 2 + q * (6 + (i % 3) * 3); double up = Sin(q * PI) * (5 + (i % 2) * 3);
              l.globalAlpha = Min(1, 2.5 * (1 - k)); l.fillStyle = CONE_BITS[i % 3];
              l.fillRect(Round(cx + Cos(a) * dd), Round(cy + Sin(a) * dd * 0.6 - up), T(i % 2) ? 2 : 1, 1);
            }
            l.globalAlpha = 1;
            if (T(f.hop) || f.hit) spr("cone", 2, cx, cy - 2, false, false, Min(1, 2 * (1 - k)));
          } else if (f.type == "boulderland") {   // Глыба стража: the boulder bursts on the ground, stones and dust fly out, a dent stays a moment
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = f.r * PPU; var Tr = BOULDER_TINT[f.by] ?? BOULDER_TINT["golem"]; double sd = Floor(f.seed * 1000);
            if (k < 0.25) { l.globalCompositeOperation = "lighter"; glow(cx, cy - 4, R * 1.1, ("rgba(" + (ringRGB(f.by)) + ",A)"), 0.5 * (1 - k / 0.25)); l.globalCompositeOperation = "source-over"; }
            l.strokeStyle = ("rgba(" + (ringRGB(f.by)) + "," + ((0.9 * (1 - k)).toFixed(3)) + ")"); l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy, R * (0.6 + 1.0 * k), R * (0.6 + 1.0 * k) * 0.62, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 9; i++) {   // dust rolls out
              var a = (double)i / 9 * PI * 2 + 0.5; var dd = R * (0.45 + k * 0.95); var w = 4 + Round(k * 5);
              double px = Round(cx + Cos(a) * dd); double py = Round(cy + Sin(a) * dd * 0.62 - k * 7);
              l.globalAlpha = 0.42 * (1 - k); l.fillStyle = Tr[2];
              l.fillRect(px - w, py - 1, w * 2, 3); l.fillRect(px - w + 2, py - 3, w * 2 - 4, 6);
            }
            for (int i = 0; i < 14; i++) {   // and the pieces of it fly, then lie a moment where they fell
              var a = ((double)i / 14 + hash(i, sd) * 0.06) * PI * 2; var far = 0.9 + (i % 3) * 0.35; double q = Min(1, k * 1.6);
              var dd = R * (0.2 + q * far); double up = Sin(q * PI) * (8 + (i % 4) * 4);
              l.globalAlpha = Min(1, 3 * (1 - k)); l.fillStyle = i % 5 == 4 ? Tr[3] : Tr[i % 3];
              var w = i % 3 == 0 ? 4 : i % 3 == 1 ? 3 : 2;
              l.fillRect(Round(cx + Cos(a) * dd) - 1, Round(cy + Sin(a) * dd * 0.62 - up) - 1, w, w - (i % 2));
            }
            l.globalAlpha = 1;
          } else return false;
          return true;
        }
        static bool drawFx4(Game s, Fx f)
        {
          if (f.type == "logsplash") {   // Бобр-запрудник: a stake bursts up out of the mire: muddy water flies, a ring spreads
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            l.strokeStyle = ("rgba(190,210,190," + ((0.7 * (1 - k)).toFixed(3)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, 5 + k * 10, (5 + k * 10) * 0.6, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 7; i++) {
              var a = (double)i / 7 * PI * 2 + f.seed; var d = 2 + k * (6 + (i % 3) * 3);
              l.globalAlpha = 1 - k; l.fillStyle = T(i % 3) ? "#4a3a22" : "#a8c0b0";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.6 - Sin(k * PI) * 9), i % 2 + 1, i % 2 + 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "rewind") {   // Возвратная элита: a pale streak from where it stood back to its echo, a ring closing on the echo
            var k = f.t / f.life; var ax = X(f.x); var ay = Y(f.y) - 6; var bx = X(f.ex); var by = Y(f.ey) - 6; var rr = 16 * (1 - k) + 4;
            for (int i = 0; i <= 10; i++) {
              var u = (double)i / 10; if (u < k) continue;
              l.fillStyle = "rgba(255," + (190 + i * 6) + ",245," + ((1 - k) * (0.4 + 0.6 * u)).toFixed(3) + ")"; l.fillRect(Round(ax + (bx - ax) * u) - 1, Round(ay + (by - ay) * u) - 1, 3, 2);
            }
            l.strokeStyle = "rgba(255,140,230," + (1 - k).toFixed(3) + ")"; l.lineWidth = 2;
            l.beginPath(); l.ellipse(bx, by, rr, rr * 0.8, 0, 0, PI * 2); l.stroke(); l.lineWidth = 1;
          } else if (f.type == "rewindbreak") {   // the echo shatters: pale shards fly off and fall
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 8; var rr = 6 + k * 22;
            l.strokeStyle = "rgba(255,170,240," + (0.8 * (1 - k)).toFixed(3) + ")"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy + 6, rr, rr * 0.6, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 12; i++) {
              var a = (double)i / 12 * PI * 2 + 0.3; var d = 4 + k * 28 * (0.7 + (i % 3) * 0.2);
              l.fillStyle = "rgba(" + (i % 2 != 0 ? "255,200,245" : "255,255,255") + "," + (1 - k).toFixed(3) + ")"; l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.8 + k * k * 12), 3, i % 3 != 0 ? 2 : 3);
            }
          } else if (f.type == "pendcut") {   // Маятник: a bright slash across the foe the way the blade went, sparks flying on
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 4; var sx = -f.dy; var sy = f.dx;
            for (int i = -6; i <= 6; i++) {
              var x = Round(cx + sx * i + f.dx * (k * 10 + Abs(i) * 0.4)); var y = Round(cy + sy * i * 0.8 + f.dy * (k * 10 + Abs(i) * 0.4));
              l.fillStyle = "rgba(255," + (Abs(i) < 3 ? 250 : 190) + "," + (Abs(i) < 3 ? 230 : 160) + "," + (1 - k).toFixed(3) + ")"; l.fillRect(x, y, 2, 1);
            }
            l.fillStyle = "rgba(255,170,90," + (1 - k).toFixed(3) + ")";
            for (int i = 0; i < 4; i++) l.fillRect(Round(cx + f.dx * (8 + k * 18) + sx * (i - 1.5) * 4), Round(cy + f.dy * (8 + k * 18) + sy * (i - 1.5) * 3), 1, 1);
          } else if (f.type == "helmkick") {   // Шлем латника: the boot lands: dust back, a white arc ahead
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 2, a = Atan2(f.dy, f.dx);
            l.strokeStyle = "rgba(255,244,214," + ((0.9 * (1 - k))).toFixed(2) + ")"; l.lineWidth = 2; l.beginPath(); l.arc(cx, cy, 6 + k * 12, a - 0.9, a + 0.9); l.stroke();
            for (int i = 0; i < 6; i++) { double b = a + PI + (i - 2.5) * 0.3, d = 4 + k * (12 + (i % 3) * 5); l.fillStyle = "rgba(190,176,150," + ((0.8 * (1 - k))).toFixed(2) + ")"; l.fillRect(Round(cx + Cos(b) * d), Round(cy + 4 + Sin(b) * d * 0.6), 2, 1); }
          } else if (f.type == "helmhit") {   // …it rings off a foe: a star and sparks
            double k = f.t / f.life, cx = Round(X(f.x)), cy = Round(Y(f.y)) - 4, r = Round(7 * (1 - k)) + 1;
            l.fillStyle = k < 0.4 ? "#ffffff" : "#ffd27a"; l.fillRect(cx - r, cy, r * 2 + 1, 1); l.fillRect(cx, cy - r, 1, r * 2 + 1); l.fillRect(cx - 1, cy - 1, 3, 3);
            for (int i = 0; i < 5; i++) { double b = i * 1.26 + f.n, d = 4 + k * 14; l.fillStyle = "rgba(255,170,80," + ((1 - k)).toFixed(2) + ")"; l.fillRect(Round(cx + Cos(b) * d), Round(cy + Sin(b) * d), 1, 1); }
          } else if (f.type == "helmrise") {   // …nobody kicked it: the plates snap together
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
            l.strokeStyle = "rgba(255,160,70," + ((0.8 * (1 - k))).toFixed(2) + ")"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, 8 + k * 14, 3.5 + k * 6, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 8; i++) { double b = i * 0.785 + f.seed, d = 14 * (1 - k); l.fillStyle = i % 2 != 0 ? "#bb8858" : "#ffb04a"; l.globalAlpha = 1 - k * 0.6; l.fillRect(Round(cx + Cos(b) * d), Round(cy - 4 - k * 16 + Sin(b) * d * 0.5), 2, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "millland" || f.type == "millcrush") {   // Жернов: it drops on its edge (a ring of dust); it runs over a foe (grit and a flash)
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var land = f.type == "millland";
            l.strokeStyle = ("rgba(214,202,174," + ((0.8 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, (land ? 12 : 6) + k * (land ? 20 : 10), ((land ? 12 : 6) + k * (land ? 20 : 10)) * 0.45, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < (land ? 10 : 7); i++) {
              var a = (double)i / (land ? 10 : 7) * PI * 2 + 0.4; var d = 3 + k * (land ? 22 : 12) * (0.7 + (i % 3) * 0.2);
              l.globalAlpha = 1 - k; l.fillStyle = T(i % 3) ? "#8f836f" : "#d6caae";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.45 - Sin(k * PI) * (land ? 5 : 8)), 2, i % 2 + 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "millbreak") {   // it splits: chunks of stone fly out and drop, dust hangs
            var k = f.t / f.life; var cx = X(f.x); var gy = Y(f.y);
            l.globalAlpha = 0.5 * (1 - k); l.fillStyle = "#b9ab92";
            pxEllipse(l, cx, gy - 6 - k * 6, 14 + k * 14, 7 + k * 6, "#b9ab92");
            l.globalAlpha = 1;
            for (int i = 0; i < 7; i++) {
              var a = -PI / 2 + (i - 3) * 0.45 + f.seed; var sp = 26 + (i % 3) * 10; var x = cx + Cos(a) * sp * k * 1.4; var y = gy - 16 + Sin(a) * sp * k + 60 * k * k;
              var z = T(i % 3) ? 3 : 5;
              l.fillStyle = "#140e0a"; l.fillRect(Round(x) - 1, Round(Min(y, gy - 1)) - 1, z + 2, z + 1);
              l.fillStyle = T(i % 2) ? "#b9ab92" : "#d6caae"; l.fillRect(Round(x), Round(Min(y, gy - 1)), z, z - 1);
              l.fillStyle = "#8f836f"; l.fillRect(Round(x), Round(Min(y, gy - 1)) + z - 2, z, 1);
            }
          } else if (f.type == "twinswap") {   // Двоящаяся элита: a shimmer runs up each of them as the real one takes another place
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); double R = Max(8, f.r * PPU);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, R + 6, "rgba(214,170,255,A)", 0.45 * (1 - k));
            l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 7; i++) {   // thin lilac streaks going up
              double x = Round(cx - R * 0.8 + (i * 7) % Max(1, Round(R * 1.6))); double y = Round(cy + R * 0.6 - k * R * 1.6 - (i % 3) * 3);
              l.globalAlpha = 0.9 * (1 - k); l.fillStyle = T(i % 2) ? "#dcb0ff" : "#ffffff";
              l.fillRect(x, y, 1, 3 + (i % 2) * 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "twinpop") {   // a double bursts: its pale shape swells and thins out into lilac haze
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); double R = Max(8, f.r * PPU);
            if (T(f.sprite) && T(SP[f.sprite])) {
              var sp = SP[f.sprite][0]; var ek = eliteScale(f.sprite); double dw = Round(sp.w * ek * (1 + k * 0.7)); double dh = Round(sp.h * ek * (1 - k * 0.3));
              l.globalAlpha = 0.75 * (1 - k) * (1 - k);
              l.drawImage(f.flip ? sp.wf : sp.wn, Round(cx - dw / 2), Round(cy - dh / 2 - (ek - 1) * 4 - k * 6), dw, dh);
              l.globalAlpha = 1;
            }
            l.globalCompositeOperation = "lighter"; glow(cx, cy, R * 1.8, "rgba(214,170,255,A)", 0.55 * (1 - k)); l.globalCompositeOperation = "source-over";
            l.strokeStyle = ("rgba(220,180,255," + ((0.8 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy + R * 0.5, R * (0.7 + k * 1.2), R * (0.7 + k * 1.2) * 0.5, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 14; i++) {
              var a = (double)i / 14 * PI * 2 + 0.3; var d = R * (0.4 + k * (1.1 + (i % 3) * 0.3)); var z = T(i % 2) ? 3 : 2;
              l.globalAlpha = 0.9 * (1 - k); l.fillStyle = T(i % 3) ? "#b48ae6" : "#f0dcff";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.7 - k * 8), z, z);
            }
            l.globalAlpha = 1;
          } else if (f.type == "mucksplash") {   // Кикимора: the clump splats, mire flies out in drops
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y);
            for (int i = 0; i < 10; i++) {
              var a = (double)i / 10 * PI * 2 + 0.2; var d = 3 + k * (12 + (i % 3) * 4);
              l.globalAlpha = 1 - k; l.fillStyle = T(i % 3) ? "#3a3220" : "#7c6a3e";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.6 - Sin(k * PI) * 6), 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "wardpop") {   // Рябиновый оберег: a berry bursts as it turns a blow aside, red juice and a leaf fly off, a ring flashes round the hero
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var hx = X(s.hero.x); var hy = Y(s.hero.y);
            l.strokeStyle = ("rgba(255,190,170," + ((0.85 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(hx, hy, 11 + k * 9, (11 + k * 9) * 0.9, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 8; i++) {
              var a = (double)i / 8 * PI * 2 + 0.4; var d = 2 + k * (7 + (i % 3) * 3);
              l.globalAlpha = 1 - k; l.fillStyle = T(i % 3) ? "#d8282a" : "#ff9a7a";
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.8 + k * k * 6), T(i % 3) ? 2 : 1, T(i % 3) ? 2 : 1);
            }
            l.fillStyle = "#4f8f3a"; l.fillRect(Round(cx + 2 + k * 8), Round(cy - 3 - k * 10 + k * k * 14), 2, 1);
            l.globalAlpha = 1;
          } else if (f.type == "ropes") {   // Пленный стрелок cut free: bits of rope fly off and a green ring of joy goes up
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 12;
            l.strokeStyle = ("rgba(170,240,130," + ((0.8 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy + 10, 8 + k * 14, (8 + k * 14) * 0.45, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1 - k; l.fillStyle = "#c8a46a";
            for (int j = 0; j < 7; j++) { var a = (double)j / 7 * PI * 2 + 0.3; var d = 3 + k * 12; l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.7 + k * k * 10), T(j % 2) ? 2 : 1, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "flailhit") {   // Цепной кистень struck hard: sparks spray on along its flight, a ring of dust where it hit
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - FLAIL.lift * PPU; double a0 = Atan2(f.vy, f.vx); var R = 3 + k * 7;
            l.strokeStyle = f.rage ? ("rgba(255,120,90," + ((0.8 * (1 - k)).toFixed(2)) + ")") : ("rgba(230,236,255," + ((0.7 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, R, R * 0.8, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1 - k;
            for (int j = 0; j < 6; j++) {
              var a = a0 + (j - 2.5) * 0.32; var dd = 3 + k * (8 + (j % 3) * 4) * Min(1.6, f.bigN);
              l.fillStyle = f.rage ? (T(j % 2) ? "#ff6e5e" : "#ffcabd") : (T(j % 2) ? "#ffd27a" : "#ffffff");
              l.fillRect(Round(cx + Cos(a) * dd), Round(cy + Sin(a) * dd + k * k * 4), 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "heelhit") {   // the shadow caught the hero: dark smoke bursts off him and a cold ring flies out
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = 6 + k * 16;
            l.strokeStyle = ("rgba(170,150,255," + ((0.8 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy + 6, R, R * 0.45, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 10; i++) {
              var a = (double)i / 10 * PI * 2 + 0.3; var d = 3 + k * (10 + (i % 3) * 4);
              l.globalAlpha = 0.85 * (1 - k); l.fillStyle = T(i % 3) ? "#140e24" : "#4a3a86";
              l.fillRect(Round(cx + Cos(a) * d) - 1, Round(cy + Sin(a) * d * 0.7 - k * 6) - 1, 3, 3);
            }
            l.globalAlpha = 1;
          } else if (f.type == "shadepool") {   // a Теневая элита's pool shuts behind it
            var k = f.t / f.life; var ek = eliteScale(f.sprite); var sp = SP[f.sprite][0]; var cx = X(f.x); double gy = Round(Y(f.y) + sp.h * ek / 2 - (ek - 1) * 4) - 2;
            double rx = Round((sp.w * ek * 0.42 + 4) * (1 - k) * (1 - k)) + 1;
            if (rx > 1) { pxEllipse(l, cx, gy, rx + 2, Max(1, rx * 0.36 + 1), "#4a2678"); pxEllipse(l, cx, gy, rx, Max(1, rx * 0.36), "#0c0614"); }
            l.globalAlpha = 1 - k; l.fillStyle = "#c58cff";
            for (int i = 0; i < 5; i++) l.fillRect(Round(cx - 8 + i * 4), Round(gy - 2 - k * (10 + (i % 3) * 6)), 1, 1);
            l.globalAlpha = 1;
          } else if (f.type == "lordpool") {   // the pool of shadow the Lord rose out of shrinks shut, its last motes flying up
            var k = f.t / f.life; var cx = X(f.x); var gy = Y(f.y) + Round((double)SP["dusklord"][0].h / 2) - 4; double rx = Round(17 * (1 - k) * (1 - k)) + 1;
            if (rx > 1) {
              pxEllipse(l, cx, gy, rx + 3, Max(1, rx * 0.34 + 1.5), "#4a2678");
              pxEllipse(l, cx, gy, rx, Max(1, rx * 0.34), "#0c0614");
            }
            l.globalAlpha = 1 - k;
            for (int i = 0; i < 8; i++) {
              l.fillStyle = T(i % 3) ? "#c58cff" : "#f4e8ff";
              l.fillRect(Round(cx - 14 + i * 4 + Sin(i * 2.3) * 2), Round(gy - 2 - k * (16 + (i % 3) * 8)), T(i % 2) ? 2 : 1, T(i % 2) ? 2 : 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "thickfull") {   // В гуще, packed in all round: a gold ring runs out from the gauge, sparks fly off each arc
            var k = f.t / f.life; var cx = X(s.hero.x); var cy = Y(s.hero.y); var R = CONFIG.omen.thick.r * PPU; var n = CONFIG.omen.thick.cap;
            l.strokeStyle = ("rgba(255,214,120," + ((0.8 * (1 - k)).toFixed(3)) + ")"); l.lineWidth = 2;
            l.beginPath(); l.arc(cx, cy, R + 16 * k, 0, PI * 2); l.stroke(); l.lineWidth = 1;
            for (int i = 0; i < n; i++) {
              var a = -PI / 2 + (i + 0.5) / n * PI * 2; var d = R + 4 + 22 * k;
              l.fillStyle = ("rgba(" + (T(i % 2) ? "255,240,190" : "255,150,70") + "," + ((1 - k).toFixed(3)) + ")");
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d), 2, 2);
            }
          } else if (f.type == "rime") {   // Иней: a ring of frost runs out from the hero's feet, a pale bloom of rime fading behind it, flakes along its edge
            var k = f.t / f.life; var e = 1 - Pow(1 - Min(1, k / 0.55), 3); double cx = Round(X(f.x)); double cy = Round(Y(f.y) + 5); var R = CONFIG.omen.rime.r * PPU * e; var a = 1 - k;
            l.fillStyle = ("rgba(200,236,255," + ((0.16 * a).toFixed(3)) + ")"); l.beginPath(); l.arc(cx, cy, R, 0, PI * 2); l.fill();
            l.lineWidth = 3; l.strokeStyle = ("rgba(24,52,104," + ((0.45 * a).toFixed(3)) + ")"); l.beginPath(); l.arc(cx, cy, R, 0, PI * 2); l.stroke();
            l.lineWidth = 1.5; l.strokeStyle = ("rgba(226,246,255," + ((0.95 * a).toFixed(3)) + ")"); l.beginPath(); l.arc(cx, cy, R, 0, PI * 2); l.stroke(); l.lineWidth = 1;
            for (int i = 0; i < 14; i++) {   // flakes riding the edge: a little white cross with a blue rim
              var an = (i + (Or(f.seed, 0)) * 0.37) / 14 * PI * 2; double x = Round(cx + Cos(an) * R); double y = Round(cy + Sin(an) * R);
              l.fillStyle = ("rgba(120,190,255," + (a.toFixed(3)) + ")"); l.fillRect(x - 2, y, 5, 1); l.fillRect(x, y - 2, 1, 5);
              l.fillStyle = ("rgba(255,255,255," + (a.toFixed(3)) + ")"); l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);
            }
            for (int i = 0; i < 26; i++) {   // rime left on the ground inside the ring, twinkling out
              var q = ((i * 0.618 + (Or(f.seed, 0)) * 0.29) % 1); double d = Sqrt((i * 0.377 + 0.13) % 1) * R; var an = q * PI * 2;
              if ((i + Floor(k * 12)) % 3 == 0) continue;
              l.fillStyle = ("rgba(" + (T(i % 2) ? "255,255,255" : "170,220,255") + "," + ((0.85 * a).toFixed(3)) + ")");
              l.fillRect(Round(cx + Cos(an) * d), Round(cy + Sin(an) * d), 1, 1);
            }
          } else if (f.type == "closeburn") {   // Тесный круг: the dusk scorches the hero: a violet flare, sparks curling up
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 4;
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 13, "rgba(190,90,255,A)", 0.6 * (1 - k));
            l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 6; i++) {
              var a = (double)i / 6 * PI * 2 + f.x; var d = 4 + 6 * k;
              l.fillStyle = ("rgba(" + (T(i % 2) ? "230,190,255" : "170,90,240") + "," + ((1 - k).toFixed(3)) + ")");
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.6 - 12 * k), 1, 2);
            }
          } else if (f.type == "numb") {   // Ледяная ворожея: a hex bursts on the hero: a cold flash, a ring of rime, shards of ice flung out
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) - 3;
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 14, "rgba(150,215,255,A)", 0.7 * (1 - k));
            l.globalCompositeOperation = "source-over";
            l.strokeStyle = ("rgba(220,248,255," + ((1 - k).toFixed(3)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy + 14, 6 + 14 * k, (6 + 14 * k) * 0.36, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 8; i++) {
              var a = (double)i / 8 * PI * 2 + 0.3; var d = 3 + 16 * Sqrt(k);
              l.fillStyle = T(i % 2) ? ("rgba(191,232,255," + ((1 - k).toFixed(3)) + ")") : ("rgba(255,255,255," + ((1 - k).toFixed(3)) + ")");
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.8), T(i % 3) ? 1 : 2, 1);
            }
          } else if (f.type == "iceblock") {   // a shot shatters on a shieldman's slab: a white flash, a brief arc of the slab lit, flecks of ice thrown back
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); double a0 = Atan2(f.dy, f.dx);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 10, "rgba(170,230,255,A)", 0.8 * (1 - k));
            l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - k;
            l.strokeStyle = "#e8fbff"; l.lineWidth = 1;
            l.beginPath(); l.arc(cx, cy, 5 + 4 * k, a0 - 0.9, a0 + 0.9); l.stroke();
            for (int i = 0; i < 5; i++) {   // flecks fly back the way the shot came, then drop
              var a = a0 + (hash(i, f.seed) - 0.5) * 1.8; var d = 4 + 14 * Sqrt(k) * (0.6 + hash(i + 5, f.seed) * 0.6);
              double qx = Round(cx + Cos(a) * d); double qy = Round(cy + Sin(a) * d * 0.7 + 10 * k * k);
              l.fillStyle = "#2b73ad"; l.fillRect(qx, qy + 1, T(i % 3) ? 1 : 2, 1);
              l.fillStyle = T(i % 2) ? "#bfe8ff" : "#ffffff"; l.fillRect(qx, qy, T(i % 3) ? 1 : 2, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "shieldbreak") {   // the slab bursts: a flash, a ring of frost, chunks of ice flung out that tumble to the ground
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); double a0 = Atan2(f.dy, f.dx);
            l.globalCompositeOperation = "lighter";
            if (k < 0.35) glow(cx, cy, 22, "rgba(160,225,255,A)", 0.9 * (1 - k / 0.35));
            l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - k;
            var r = 4 + 18 * Sqrt(k);
            l.strokeStyle = "#3a8cc4"; l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy + 6, r, r * 0.55, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "#e8fbff"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy + 5, r, r * 0.55, 0, PI * 1.05, PI * 1.95); l.stroke();
            for (int i = 0; i < 12; i++) {   // chunks: mostly towards the hero (the side the blow broke), some every way
              var a = i < 8 ? a0 + (hash(i, f.seed) - 0.5) * 2.4 : hash(i, f.seed) * 6.283;
              var v = 18 + 26 * hash(i + 4, f.seed); var d = v * k; var z = 22 * (0.5 + hash(i + 8, f.seed)) * k - 60 * k * k;
              double px = Round(cx + Cos(a) * d); double py = Round(cy + Sin(a) * d * 0.6 - Max(z, -8));
              var big = i % 3 == 0; var w = big ? 4 : 3; var hh = big ? 3 : 2;   // a dark edge so the ice reads on snow too
              l.fillStyle = "#1c4f80"; l.fillRect(px - 1, py - 1, w, hh + 1);
              l.fillStyle = "#74c2ea"; l.fillRect(px, py, w - 2, hh - 1);
              l.fillStyle = T(i % 2) ? "#ffffff" : "#bfeeff"; l.fillRect(px, py - 1 + 1, 1, 1);
            }
            l.globalAlpha = 1;
          } else if (f.type == "shock") {   // the hammer's wave rolls through the ground past the blow's circle: a low ridge of dust
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 4; var r = (f.r0 + (f.r - f.r0) * Sqrt(k)) * PPU;
            l.globalAlpha = (1 - k) * 0.85;
            l.strokeStyle = f.big ? "#c8603a" : "#cdb88e"; l.lineWidth = 3;
            l.beginPath(); l.ellipse(cx, cy, r, r * 0.62, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = f.big ? "#ffb070" : "#f0e2c0"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy - 1, r, r * 0.62, 0, PI * 1.05, PI * 1.95); l.stroke();   // the lit top of the ridge
            l.fillStyle = f.big ? "#8a3a20" : "#9a8460";
            for (int i = 0; i < 14; i++) {   // grit kicked up off the ridge
              var a = (double)i / 14 * 6.283 + hash(i, Floor(f.x * 7)) * 0.4; var z = 7 * Sin(PI * Min(1, k * 1.6));
              l.fillRect(Round(cx + Cos(a) * r), Round(cy + Sin(a) * r * 0.62 - z * (0.5 + hash(i, 3))), 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "pounce") {   // a wolf lands: a burst of ghost light, claw rakes and spirit sparks
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y) + 3; var r = f.r * PPU * (0.45 + 0.55 * Sqrt(k));
            var c1 = f.moon ? "#b9a6ff" : "#8fd0ff"; var c2 = f.moon ? "#f2ecff" : "#e8f8ff";
            l.globalAlpha = (1 - k) * 0.8;
            l.strokeStyle = c1; l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy, r, r * 0.55, 0, 0, PI * 2); l.stroke();
            l.fillStyle = c2;
            for (int i = 0; i < 3; i++) {   // three claw rakes across the spot
              var ox = (i - 1) * 4; double len = Round(9 * Min(1, k * 4));
              for (int j = 0; j < len; j++) l.fillRect(Round(cx + ox - 4 + j * 0.9), Round(cy - 7 + j * 1.1), 1, 1);
            }
            l.fillStyle = c1;
            for (int i = 0; i < 10; i++) {
              var a = (double)i / 10 * 6.283 + hash(i, Floor(f.x * 5)) * 0.5; var d = r * (0.7 + 0.5 * k); var z = 9 * k * (1 - k) * 4 * hash(i + 5, 2);
              l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.55 - z), 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "idolfall") {   // an idol's time is up: it sinks back into the ground as chips of stone fly off it
            var k = f.t / f.life; var sp = SP[f.gold ? "idolGold" : "idol"][0]; var sx = X(f.x); var foot = Y(f.y) + 8; double hgt = Max(1, Round(sp.h * (1 - k)));
            l.globalAlpha = 1 - k * 0.5;
            l.drawImage(sp.n, 0, 0, sp.w, hgt, Round(sx - (double)sp.w / 2), foot - hgt + 1, sp.w, hgt);
            for (int i = 0; i < 7; i++) {
              var a = hash(i, f.seed) * PI * 2; var v = 10 + hash(i + 9, f.seed) * 14; var z = 26 * k - 40 * k * k + 4;
              l.fillStyle = i % 3 == 0 ? (f.gold ? "#ffd54a" : "#868ca8") : (f.gold ? "#3e3652" : "#595d7c");
              l.fillRect(Round(sx + Cos(a) * v * k * 1.6), Round(foot - 8 + Sin(a) * v * k * 0.6 - z), 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "runefade") {   // the oldest rune lets go so a new one can be drawn
            spr(f.gold ? "sigilMark" : "runeMark", 0, X(f.x), Y(f.y), false, false, 0.8 * (1 - f.t / f.life));
          } else if (f.type == "starland") {   // Падающая звезда strikes: a white burst, rays out of it and a scorched ring
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var R = f.r * PPU;
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, R * (0.6 + k), "rgba(200,230,255,A)", 0.8 * (1 - k));
            l.globalCompositeOperation = "source-over";
            l.fillStyle = ("rgba(255,255,255," + ((1 - k).toFixed(3)) + ")");
            for (int i = 0; i < 10; i++) {
              var a = (double)i / 10 * PI * 2 + 0.3; var r0 = R * 0.3 * (1 + k); var r1 = R * (0.5 + k * 0.9);
              for (double t = r0; t < r1; t += 2) l.fillRect(Round(cx + Cos(a) * t), Round(cy + Sin(a) * t * 0.6), 1, 1);
            }
            l.strokeStyle = ("rgba(60,40,70," + ((0.5 * (1 - k)).toFixed(3)) + ")"); l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy + 3, R * 0.7, R * 0.42, 0, 0, PI * 2); l.stroke();
          } else if (f.type == "strew") {   // Россыпь: the crystal flares, a ring of its colour runs out and six sparks fly off
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); var r = f.r * PPU * (0.2 + 0.8 * Sqrt(k));
            glow(cx, cy, 14 * (1 - k) + 4, "rgba(" + f.c + ",A)", 0.8 * (1 - k));
            l.globalAlpha = 1 - k;
            l.strokeStyle = "rgb(" + f.c + ")"; l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy + 2, r, r * 0.72, 0, 0, PI * 2); l.stroke();
            l.fillStyle = "#fffbe8";
            for (int i = 0; i < 6; i++) {
              var a = i / 6.0 * PI * 2 + (f.x * 3 + f.y) % 1; var d = r * 0.8;
              l.fillRect(Round(cx + Cos(a) * d) - 1, Round(cy + 2 + Sin(a) * d * 0.72) - 1, 2, 2);
            }
            l.globalAlpha = 1;
          } else if (f.type == "ring") {
            var k = f.t / f.life; var r = f.r * PPU * (0.25 + 0.75 * Sqrt(k));
            l.globalAlpha = 1 - k;
            l.strokeStyle = f.c; l.lineWidth = 2;
            l.beginPath(); l.ellipse(X(f.x), Y(f.y) + 4, r, r * 0.78, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1;
          } else if (f.type == "fall") {   // a guardian falls: rays of its colour break out of it and turn slowly, a ring runs out
            var k = f.t / f.life; var cx = X(f.x); var cy = Y(f.y); double grow = Min(1, f.t / 0.2); var turn = (f.x * 7 + f.y * 3) % 6.283 + f.t * 0.45;
            l.fillStyle = f.c; l.globalAlpha = 0.5 * (1 - k) * (1 - k);
            for (int i = 0; i < 12; i++) {
              var a = turn + (double)i / 12 * PI * 2; var len = (T(i % 2) ? 58 : 96) * grow * (1 + k * 0.25); double w = 0.065;
              l.beginPath(); l.moveTo(cx, cy);
              l.lineTo(cx + Cos(a - w) * len, cy + Sin(a - w) * len * 0.8); l.lineTo(cx + Cos(a + w) * len, cy + Sin(a + w) * len * 0.8);
              l.closePath(); l.fill();
            }
            double hr = Round(16 * (1 - k) * grow);   // a white heart that shrinks away
            if (hr > 0) { l.globalAlpha = 0.85 * (1 - k); l.fillStyle = "#fffbe8"; l.beginPath(); l.arc(cx, cy, hr, 0, PI * 2); l.fill(); }
            if (f.t < 0.5) {   // the blast ring, thick and quick
              var q = f.t / 0.5; var R = 12 + 84 * Sqrt(q);
              l.globalAlpha = 1 - q; l.strokeStyle = f.c; l.lineWidth = 3;
              l.beginPath(); l.ellipse(cx, cy + 4, R, R * 0.78, 0, 0, PI * 2); l.stroke();
            }
            l.globalAlpha = 1;
          } else return false;
          return true;
        }
    }
}
