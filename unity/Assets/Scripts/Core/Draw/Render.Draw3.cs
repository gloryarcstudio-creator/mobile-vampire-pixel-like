// render.js draw(): Draw3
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
        static void drawSky(Game s)
        {
        // Падающая звезда in the sky: a white head with a long tail streaking down to where it will strike, and a ring
        // on the ground there that closes in as it comes
        if (T(s.star) && !s.over) {
          var st = s.star; var F = CONFIG.starfall; double k = Max(0, Min(1, 1 - (st.at - s.t) / F.fall)); var cx = X(st.x); var cy = Y(st.y);
          var R = F.r * PPU * (1.6 - 0.6 * k);
          l.strokeStyle = ("rgba(220,240,255," + ((0.3 + 0.5 * k).toFixed(3)) + ")"); l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy + 3, R, R * 0.6, 0, 0, PI * 2); l.stroke();
          var sx = cx - 90 * (1 - k); var sy = cy - 260 * (1 - k);   // it comes in steeply from up and to the left
          l.globalCompositeOperation = "lighter";
          for (int i = 0; i < 14; i++) {
            var q = (double)i / 14; var tx = sx - 90 * 0.22 * q * 3; var ty = sy - 260 * 0.22 * q * 3;
            glow(tx, ty, 9 - i * 0.5, "rgba(170,210,255,A)", 0.5 * (1 - q));
          }
          glow(sx, sy, 16, "rgba(230,245,255,A)", 0.9);
          l.globalCompositeOperation = "source-over";
          l.fillStyle = "#ffffff"; l.fillRect(Round(sx) - 1, Round(sy) - 1, 3, 3);
        }

        if (opt.nums) for (var (l_f, i_f) = (s.fx, 0); i_f < l_f.Count; i_f++) { var f = l_f[i_f]; if (f.type == "num") {
          l.globalAlpha = f.t < f.life * 0.6 ? 1 : 1 - (f.t - f.life * 0.6) / (f.life * 0.4);
          if (f.gold || f.heal || f.starve) digits(X(f.x), Y(f.y) - 12, f.v, f.heal ? "#7be37f" : f.starve ? "#ff8a4a" : "#ffd54a");   // gold picked up, health back, health hunger took
          else if (f.crit) digits(X(f.x), Y(f.y) - 10 - Round(Max(0, 0.1 - f.t) * 30), f.v, f.charm ? "#7ff0c8" : f.ward ? "#9cc8ff" : f.bound ? "#f0a850" : "#ff9a3c", 2);
          else digits(X(f.x), Y(f.y) - 6, f.v, f.jolt ? "#a6ffe6" : f.snow ? "#b9efff" : f.charm ? "#7ff0c8" : f.ward ? "#9cc8ff" : f.bound ? "#f0a850" : f.plate ? "#b8bcc8" : f.tick ? (f.hot > s.t ? "#ff9a3c" : "#ffcf9e") : f.v >= 30 ? "#ffd54a" : "#ffffff");   // peach: the flame's ticks, counted up (orange a moment after a double one)   // blue: the hit went into a ward; grey: into rusty plate; jade: it glanced off a charm
          l.globalAlpha = 1;
        } }
        foreach (var w in s.weapons) if (w.echoes != null && !s.over) foreach (var c in w.echoes) drawEcho(s, c, X, Y);
        foreach (var f in s.fx) if (f.type == "sewcut") sewFall(f, X, Y); else if (f.type == "sewheap") {   // Портновская игла: over the heap a knot is tied, and rises
          double k = f.t / f.life, x = X(f.x), y = Y(f.y) - 5 - Round(9 * k * k), z = k < 0.12 ? 1 : 0;
          spr("sewKnot", (f.gold ? 2 : 0) + z, x, y, false, false, Min(1, (1 - k) * 2.2));
        }
        foreach (var w in s.weapons) if (w.needles != null && !s.over) foreach (var c in w.needles) drawNeedle(s, c, X, Y);
        foreach (var w in s.weapons) if (w.hares != null && !s.over) foreach (var c in w.hares) drawHare(s, w, c, X, Y);   // Солнечный зайчик: light, so nothing hides it, the numbers neither
        foreach (var f in s.fx) if (f.type == "debtcut" || f.type == "debthalf" || f.type == "debtpay") {   // Отсрочка: a line struck off, the half gone, the debt called in
          double q = f.t / f.life, side = h.facing < 0 ? -1 : 1, bx = X(h.x) + side * BILL_AT[0], by = Y(h.y) - heroUp(s) + BILL_AT[1];
          if (f.type == "debtcut") {   // a scrap of parchment flies off
            double x = Round(bx + side * (3 + q * 12)), y = Round(by - 2 + (f.n % 3) * 3 - 10 * q + 16 * q * q);
            l.globalAlpha = 1 - q * q; l.fillStyle = "#120a1c"; l.fillRect(x - 1, y - 1, 4, 3); l.fillStyle = f.n % 2 != 0 ? "#fff4d2" : "#ecd9a8"; l.fillRect(x, y, 2, 1);
          } else if (f.type == "debthalf") {   // a green stamp of light round the bill
            double r = 6 + q * 12;
            l.globalCompositeOperation = "lighter"; glow(bx, by, 14, "rgba(130,240,120,A)", 0.7 * (1 - q)); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - q; l.strokeStyle = "#b8f0a0"; l.lineWidth = 1; l.beginPath(); l.arc(bx, by, r, 0, PI * 2); l.stroke();
            l.fillStyle = "#e8ffd8"; for (var i = 0; i < 6; i++) { double a = (double)i / 6 * PI * 2 + 0.4; l.fillRect(Round(bx + Cos(a) * (r + 2)), Round(by + Sin(a) * (r + 2)), 1, 1); }
          } else {   // the bill bursts into red scraps, what was left of the wound rises off him
            double k = Min(1, q * 1.6);
            if (k < 1) {
              l.globalCompositeOperation = "lighter"; glow(X(f.x), Y(f.y), 16, "rgba(255,60,50,A)", 0.55 * (1 - k)); l.globalCompositeOperation = "source-over";
              for (var i = 0; i < 8; i++) {
                double a = (double)i / 8 * PI * 2 + 0.3, d = 4 + 13 * Sqrt(k), x = Round(bx + Cos(a) * d), y = Round(by + Sin(a) * d * 0.8 + 10 * k * k);
                l.globalAlpha = 1 - k; l.fillStyle = i % 3 == 0 ? "#d02a34" : i % 3 == 1 ? "#ffb060" : "#ecd9a8"; l.fillRect(x, y, i % 2 != 0 ? 2 : 1, 1);
              }
            }
            l.globalAlpha = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4;
            digits(X(f.x), Y(f.y) - 25 - Round(q * 9), "-" + JsNum.ToString(f.n), f.t < 0.08 ? "#ffffff" : "#ff5a4a", 2);
          }
          l.globalAlpha = 1;
        }
        foreach (var f in s.fx) if (f.type == "helmcount") {   // Шлем латника: how many one kick struck
          double q = f.t / f.life;
          l.globalAlpha = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4; digits(X(f.x), Y(f.y) - 12 - Round(q * 8), "×" + JsNum.ToString(f.n), f.t < 0.08 ? "#ffffff" : f.n > 9 ? "#ff9a3c" : "#ffd54a", 2); l.globalAlpha = 1;
        }
        // Серия: a mark reached, «×100» swells in over the hero, rises and fades, a ring of its colour runs out at his feet
        for (var (l_f, i_f) = (s.fx, 0); i_f < l_f.Count; i_f++) { var f = l_f[i_f]; if (f.type == "streak") {
          var q = f.t / f.life; var c = STREAK_TINT[(int)Min(STREAK_TINT.Length - 1, f.tier - 1)]; var hx = X(h.x); var hy = Y(h.y);
          if (q < 0.4) {
            var r = 10 + q / 0.4 * 44;
            l.globalAlpha = 0.75 * (1 - q / 0.4); l.strokeStyle = c; l.lineWidth = 2;
            l.beginPath(); l.ellipse(hx, hy + 12, r, r * 0.4, 0, 0, PI * 2); l.stroke();
          }
          l.globalAlpha = q < 0.7 ? 1 : 1 - (q - 0.7) / 0.3;
          digits(hx, hy - 34 - Round(Min(1, q * 1.6) * 12), "×" + JsNum.ToString(f.n), f.t < 0.08 ? "#ffffff" : c, f.t < 0.16 ? 3 : 2);
          l.globalAlpha = 1;
        } }

        // atmosphere
        l.drawImage(vignette, 0, 0);
        // low health: below 30% dark blood seeps in from the edges, deeper as it falls, and throbs at each heartbeat;
        // healed, it drains away. Without flashes it stays still
        var hpf = h.hp / h.maxHp; var want = s.over || !(hpf < LOW_HP) ? 0 : 0.35 + 0.65 * Min(1, (LOW_HP - hpf) / 0.22);
        danger += (want - danger) * Min(1, fdt * (want > danger ? 6 : 2.5));
        if (danger > 0.01) {
          l.globalAlpha = Min(1, danger * (opt.flash ? 0.5 + 0.5 * heartPulse() : 0.7)); l.drawImage(bloodVig, 0, 0); l.globalAlpha = 1;
        }
        if (h.hurt > 0) { l.fillStyle = "rgba(224,67,63,0.15)"; l.fillRect(0, 0, W, H); }
        if (s.raining || (T(s.rainEnd) && s.t - s.rainEnd < 1.5)) {   // Огненный дождь: the sky reddens and ash drifts down
          var k = s.raining ? Min(1, (s.t - (s.rainEnd - CONFIG.meteor.dur)) / 1.2, (s.rainEnd - s.t) / 1.2 + 0.4) : Max(0, 1 - (s.t - s.rainEnd) / 1.5) * 0.4;
          l.fillStyle = ("rgba(255,80,30," + ((0.09 * k).toFixed(3)) + ")"); l.fillRect(0, 0, W, H);
          for (int i = 0; i < 28; i++) {
            var x = (i * 53.7 + s.t * (14 + i % 5 * 3)) % (W + 20) - 10; var y = (i * 97.3 + s.t * (40 + i % 7 * 6)) % (H + 20) - 10;
            l.fillStyle = T(i % 4) ? ("rgba(255,160,70," + ((0.55 * k).toFixed(3)) + ")") : ("rgba(255,236,160," + ((0.7 * k).toFixed(3)) + ")");
            l.fillRect(Round(x), Round(y), 1, 1 + (i % 3 == 0 ? 1 : 0));
          }
        }
        if (s.alarm > 0) {   // Набат: the edges burn red, and each stroke of the bell rolls out from the hero
          var since = s.t - (s.tollT - CONFIG.alarm.toll); double p = Max(0, 1 - since / 0.9);
          l.globalAlpha = s.alarm * (0.45 + 0.55 * p); l.drawImage(alarmVig, 0, 0); l.globalAlpha = 1;
          for (int i = 0; i < 2; i++) {
            var q = (since - i * 0.18) / 1.1;
            if (q <= 0 || q >= 1) continue;
            l.strokeStyle = ("rgba(255," + (150 + i * 40) + ",90," + ((0.55 * (1 - q) * s.alarm).toFixed(3)) + ")"); l.lineWidth = 2 - i;
            l.beginPath(); l.ellipse(Round(X(h.x)), Round(Y(h.y)) - 6, 14 + q * 150, (14 + q * 150) * 0.7, 0, 0, PI * 2); l.stroke();
          }
        }
        if (s.tide > 0) {   // Прилив: a cold drizzle slants down over the marsh
          l.fillStyle = ("rgba(175,205,215," + ((0.4 * s.tide).toFixed(3)) + ")");
          for (int i = 0; i < 60; i++) {
            var x = wrap(hash(i, 61) * 1607 - s.t * 18 - camX * 1.1, W + 20) - 10; var y = wrap(hash(i, 67) * 1409 + s.t * 120 - camY * 1.1, H + 20) - 10;
            l.fillRect(Round(x), Round(y), 1, 3); l.fillRect(Round(x) - 1, Round(y) + 3, 1, 2);
          }
          l.fillStyle = ("rgba(20,50,45," + ((0.08 * s.tide).toFixed(3)) + ")"); l.fillRect(0, 0, W, H);
        }
        if (T(s.wind)) {   // Метель: haze from the edges and snow driven sideways in streaks
          double k = Abs(s.wind); var dir = Sign(s.wind);
          l.globalAlpha = k; l.drawImage(whiteout, 0, 0); l.globalAlpha = 1;
          l.fillStyle = ("rgba(230,240,255," + ((0.07 * k).toFixed(3)) + ")"); l.fillRect(0, 0, W, H);
          for (int i = 0; i < 80; i++) {
            var len = 4 + (i % 5) * 2; var x = wrap(hash(i, 51) * 1777 + windAcc * (1.6 + (i % 3) * 0.5) - camX * 1.2, W + 40) - 20;
            var y = wrap(hash(i, 53) * 1543 + s.t * (10 + i % 5 * 4) + Sin(s.t * 2 + i) * 3 - camY * 1.2, H + 10) - 5;
            var sx = Round(x - (dir > 0 ? len : 0)); double sy = Round(y);
            l.fillStyle = ("rgba(90,110,160," + ((0.22 * k).toFixed(3)) + ")"); l.fillRect(sx, sy + 1, len, 1);   // a faint shadow so it shows on snow
            l.fillStyle = ("rgba(255,255,255," + (((T(i % 3) ? 0.6 : 0.95) * k).toFixed(3)) + ")"); l.fillRect(sx, sy, len, 1);
            if (i % 7 == 0) l.fillRect(sx + (dir > 0 ? len - 2 : 0), sy - 1, 2, 1);   // the flake at the head of the streak
          }
        }
        if (s.freezeT > 0) {   // Ледяная печать: frosted edges while the world stands still
          double k = Min(1, s.freezeT / 0.6);
          l.fillStyle = ("rgba(170,225,255," + ((0.1 * k).toFixed(3)) + ")"); l.fillRect(0, 0, W, H);
          l.fillStyle = ("rgba(220,245,255," + ((0.35 * k).toFixed(3)) + ")");
          l.fillRect(0, 0, W, 3); l.fillRect(0, H - 3, W, 3); l.fillRect(0, 0, 3, H); l.fillRect(W - 3, 0, 3, H);
        }
        if (s.drumT > 0) {   // Боевой барабан: warm edges throb to the beat while the weapons run fast (steady with flashes off)
          double k = Min(1, s.drumT); var q = 1 - (s.t % DRUM_BEAT) / DRUM_BEAT;
          l.fillStyle = ("rgba(255,150,60," + (((opt.flash ? 0.12 + 0.3 * q * q : 0.2) * k).toFixed(3)) + ")");
          l.fillRect(0, 0, W, 3); l.fillRect(0, H - 3, W, 3); l.fillRect(0, 0, 3, H); l.fillRect(W - 3, 0, 3, H);
        }
        if (s.closeR > 0) closingRing(s, X, Y);   // Испытание «Тесный круг»
        if (moonTrial(s)) {   // Испытание «Кровавая луна»: while it is up, red moonlight pours down from the top and red motes drift
          var P = moonPhase(s.t); var k = P.up ? Min(1, (s.t - P.start) / 1.2, P.left / 1.2) : 0;
          if (k > 0) {
            if (!T(moonGrad) || moonGradH != H) { moonGrad = l.createLinearGradient(0, 0, 0, H); moonGrad.addColorStop(0, "rgba(190,20,50,0.30)"); moonGrad.addColorStop(0.45, "rgba(150,10,40,0.16)"); moonGrad.addColorStop(1, "rgba(110,0,30,0.22)"); moonGradH = H; }
            l.globalAlpha = k; l.fillStyle = moonGrad; l.fillRect(0, 0, W, H); l.globalAlpha = 1;
            for (int i = 0; i < 24; i++) {
              var x = wrap(hash(i, 71) * 1301 + Sin(s.t * 0.7 + i) * 6 - camX * 1.05, W + 10) - 5; var y = wrap(hash(i, 73) * 1709 - s.t * (8 + i % 4 * 3) - camY * 1.05, H + 10) - 5;
              l.fillStyle = ("rgba(" + (T(i % 3) ? "255,70,90" : "255,190,190") + "," + ((0.6 * k).toFixed(3)) + ")"); l.fillRect(Round(x), Round(y), 1, 1);
            }
            l.fillStyle = ("rgba(255,60,80," + ((0.35 * k).toFixed(3)) + ")");   // and the edges glow red
            l.fillRect(0, 0, W, 2); l.fillRect(0, H - 2, W, 2); l.fillRect(0, 0, 2, H); l.fillRect(W - 2, 0, 2, H);
          }
        }
        if (s.numbT > 0) {   // Ледяная ворожея: numb hands: frost creeps in from the corners of the screen while the weapons run slow
          double k = Min(1, s.numbT / 0.6); double grow = Min(1, (ENEMIES["frostwitch"].numb.t - s.numbT + 0.25) / 0.35);
          l.fillStyle = ("rgba(170,220,255," + ((0.16 * k).toFixed(3)) + ")");
          l.fillRect(0, 0, W, 3); l.fillRect(0, H - 3, W, 3); l.fillRect(0, 0, 3, H); l.fillRect(W - 3, 0, 3, H);
          l.lineWidth = 1;
          for (int c = 0; c < 4; c++) {
            var cx = T(c % 2) ? W : 0; var cy = c < 2 ? 0 : H; var sx2 = T(c % 2) ? -1 : 1; var sy2 = c < 2 ? 1 : -1;
            for (int i = 0; i < 7; i++) {   // jagged frost spikes fanning out of the corner, each with a twig
              var a = (i + 0.5) / 7 * PI / 2 + (hash(i, c) - 0.5) * 0.15; var L = (22 + hash(c, i + 9) * 36) * grow;
              var ex = cx + Cos(a) * L * sx2; var ey = cy + Sin(a) * L * sy2; var mx = cx + Cos(a) * L * 0.55 * sx2; var my = cy + Sin(a) * L * 0.55 * sy2;
              foreach (var (c2, lw, al) in new (string, double, double)[] { ("40,80,140", 3, 0.4), ("215,242,255", 1, 0.85) }) {   // a dark edge under it, so it shows on snow too
                l.strokeStyle = ("rgba(" + (c2) + "," + ((al * k).toFixed(3)) + ")"); l.lineWidth = lw;
                l.beginPath(); l.moveTo(cx, cy); l.lineTo(ex, ey);
                l.moveTo(mx, my); l.lineTo(mx + Cos(a + 0.7) * L * 0.25 * sx2, my + Sin(a + 0.7) * L * 0.25 * sy2); l.stroke();
              }
            }
            l.lineWidth = 1;
            l.fillStyle = ("rgba(110,170,235," + ((0.22 * k).toFixed(3)) + ")");
            l.beginPath(); l.moveTo(cx, cy); l.arc(cx, cy, 30 * grow, c == 0 ? 0 : c == 1 ? PI / 2 : c == 2 ? -PI / 2 : PI, (c == 0 ? 0 : c == 1 ? PI / 2 : c == 2 ? -PI / 2 : PI) + PI / 2); l.fill();
          }
        }
        if (opt.flash) for (var (l_f, i_f) = (s.fx, 0); i_f < l_f.Count; i_f++) { var f = l_f[i_f]; if (f.type == "flash") { l.fillStyle = ("rgba(" + (f.c) + "," + ((0.45 * (1 - f.t / f.life)).toFixed(3)) + ")"); l.fillRect(0, 0, W, H); } }

        }
        static void drawEdges(Game s)
        {
        // arrows toward an off-screen boss (red) and a waiting altar (violet). They keep below the HUD rows (clock, kills,
        // boss and vow bars) and off the dash button: something hidden under the HUD counts as off screen too
        var kz = dpr / scale; double top = Min(H * 0.4, Ceil(opt.hudTop * kz)); var db = opt.dashBox;
        (double, double) edgeSpot(double bx, double by, double m)
        {
          var cx = W / 2; var cy = H / 2; var dx = bx - cx; var dy = by - cy;
          var t = Min((W / 2 - m) / Abs(Or(dx, 1e-6)), (dy < 0 ? cy - top - m : H - cy - m) / Abs(Or(dy, 1e-6)));
          var ax = cx + dx * t; var ay = cy + dy * t;
          if (T(db)) {   // under the dash button: slide along the edge, away from its corner
            var l0 = db.left * kz - 6; var r0 = db.right * kz + 6; var t0 = db.top * kz - 6; var b0 = db.bottom * kz + 6;
            if (ax > l0 && ax < r0 && ay > t0 && ay < b0) {
              if (ay > H - m - 1) ax = ax > W / 2 ? l0 : r0;
              else ay = t0;
            }
          }
          // under a banner or a pop-up (they hang below the HUD, over the top edge): step down below it while it shows,
          // with the picture still clear of it, and glide there and back. They stack, so the lower one is looked at after the upper
          double under(List<Box> cs)
          {
            var y = ay;
            for (var (l_c, i_c) = (cs, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; if (ax > c.left * kz - 10 && ax < c.right * kz + 10 && y > c.top * kz - m && y < c.bottom * kz + m) y = c.bottom * kz + m; }
            return y;
          }
          double g = Min(1, (Now() - coversAt) / 220); var e = g * g * (3 - 2 * g);
          ay = e >= 1 ? under(opt.covers) : under(coversWere) + (under(opt.covers) - under(coversWere)) * e;
          return (ax, ay);
        }
        bool edgeArrow(double wx, double wy, string col, double m, string pic = null, double big = 1)
        {
          var bx = X(wx); var by = Y(wy);
          if (bx >= 0 && by >= top && bx <= W && by <= H) return false;
          var (ax, ay) = edgeSpot(bx, by, m); double a = Atan2(by - ay, bx - ax);
          var pulse = (1 + Sin(s.t * 8) * 0.15) * big;
          l.save(); l.translate(Round(ax), Round(ay)); l.rotate(a); l.scale(pulse, pulse);
          l.fillStyle = "#120a1c"; l.beginPath(); l.moveTo(9, 0); l.lineTo(-6, -7); l.lineTo(-3, 0); l.lineTo(-6, 7); l.closePath(); l.fill();
          l.fillStyle = col; l.beginPath(); l.moveTo(7, 0); l.lineTo(-4, -5); l.lineTo(-1.5, 0); l.lineTo(-4, 5); l.closePath(); l.fill();
          l.restore();
          if (T(pic)) {   // what waits there, beside the tip, on a dark badge ringed in the arrow's colour: a sign, not a thing lying on the field
            var sp = SP[pic][0]; var r = Ceil(Max(sp.w, sp.h) / 2) + 2; var off = r + 9;
            double px = Round(ax - Cos(a) * off); double py = Round(ay - Sin(a) * off + Sin(s.t * 3) * 1.5);
            pxEllipse(l, px, py, r + 1, r + 1, "#120a1c"); pxEllipse(l, px, py, r, r, col); pxEllipse(l, px, py, r - 1, r - 1, "#241538");
            l.drawImage(sp.n, Round(px - (double)sp.w / 2), Round(py - (double)sp.h / 2));
          }
          return true;
        }
        if (T(s.boss) && !s.over) edgeArrow(s.boss.x, s.boss.y, "#e0433f", 22, null, 1.4 * (1 + 0.5 * Exp(-(Now() - thumpAt) / 110)));   // bigger, and it jumps at each footfall
        if (s.hdg != null && s.hdg.st == "up" && !s.over) foreach (var o in s.hdg.ex) { var (gx, gy) = Sim.hdgGate(s.hdg, o); edgeArrow(gx, gy, "#ffd86a", 14); }   // «Живая изгородь»: a way out beyond the edge
        if (T(s.altar) && !T(s.vow) && !s.over) edgeArrow(s.altar.x, s.altar.y - 8, "#a979ff", 24);
        if (T(s.trader) && !s.over) edgeArrow(s.trader.x, s.trader.y - 8, "#ffd54a", 24);
        if (T(s.captive) && s.captive.state == "tied" && !s.over) edgeArrow(s.captive.x, s.captive.y - 8, "#9fe07a", 24);
        if (s.belt != null && s.belt.st == "lie" && !s.over) edgeArrow(s.belt.x, s.belt.y, "#ffd54a", 30, WEAPONS[s.belt.w.id].icon, 1.1);   // «Дырявый пояс»: where the weapon lies
        if (T(s.cache) && !s.over) edgeArrow(s.cache.x, s.cache.y - 4, "#ffd54a", 30, "key", 1.1);
        if (!s.over) for (var (l_c, i_c) = (s.charms, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; if (!c.dead) edgeArrow(c.x, c.y - 6, "#7ff0c8", 30, "charmStone"); }   // Заговорённая элита: where its stone stands   // Ржавый ключ: where the cache waits
        if (s.turnip != null && s.turnip.st == "row" && !s.over) { var k = s.turnip; double D = turPlace(k, k.row.Count); edgeArrow(k.x + Cos(k.a) * D, k.y + Sin(k.a) * D - 6, k.row.Count >= CONFIG.props.turnip.need ? "#b8f06a" : "#ffe07a", 30, "turslice", 1.1); }   // Репка: the end of the row
        if (!s.over) foreach (var k in s.jins) if (k.st == "out" || k.st == "lie") edgeArrow(k.x, k.y - 8, "#ffd45a", 30, "jinIcon", 1.1);   // Джинн: where his lamp is
        if (!s.over) foreach (var p in s.rakH) if (p.st == "up") edgeArrow(p.x, p.y - 12, "#ff9a50", 30, "rakicon", 1.1);   // Рак-свистун: where his hill is
        if (!s.over) foreach (var k in s.knives) if (k.st == "in") edgeArrow(k.x, k.y - 8, "#ffbe60", 30, "vlkknife", 1.1);   // Волкодлак: where his knife is
        if (s.rooster != null && !s.over) dawnCock(s, edgeSpot);   // Третьи петухи
        if (s.crane != null && s.crane.st == "fly" && !s.over) edgeArrow(s.crane.x, s.crane.y, "#ffe08a", 30, "iOmenCrane", 1.1);   // Журавлиный клин: where the leader's shadow is
        if (T(s.fairy) && !T(s.fairy.end) && !s.over) edgeArrow(s.fairy.x, s.fairy.y, "#b8ffc8", 24);
        if (s.place != null && !s.over) edgeArrow(s.place.x, s.place.y, "#ffe08a", 24);   // Место силы
        if (s.kch != null && !s.over && (s.kch.st == "up" || s.kch.st == "wait")) edgeArrow(s.kch.x, s.kch.y - 14, "#ffb02e", 24, "kchicon");   // Качели off screen
        if (s.krv != null && !s.over && (s.krv.st == "up" || s.krv.st == "wait")) edgeArrow(s.krv.x, s.krv.y, "#ffd458", 24, "krvicon");   // Каравай off screen
        if (s.trl != null && !s.over) { var tm = s.trl; if (tm.st == "warn") edgeArrow(tm.x, tm.y - tm.uy * 170, "#ff5a4a", 30, "trlIcon"); else if (tm.st == "up" || tm.st == "calm") edgeArrow(tm.x + CONFIG.trolley.lever, tm.y - 14, "#ffd458", 30, "trlIcon"); }   // Вагонетки off screen
        if (s.jst != null && !s.over) { var jm = s.jst; var jc = CONFIG.joust; if (jm.st == "up" || jm.st == "call") edgeArrow(jm.hx, jm.hy - 14, "#8af0ff", 30, "jstIcon"); else if (jm.on && jm.st == "turn") edgeArrow(jm.x + jm.kd * jc.half, jm.y + jc.lane, "#ffd84a", 30, "jstIcon"); else if (jm.st == "run" && !jm.met) edgeArrow(jm.kx, jm.y - jc.lane - 14, "#ff5a4a", 30, "jstIcon"); }   // Призрачный турнир off screen
        if (s.krs != null && (s.krs.st == "up" || s.krs.st == "stand") && !s.over) edgeArrow(s.krs.x, s.krs.y - 8, "#ffd84a", 30, "krsIcon");   // Карусель на льду off screen
        if (s.sph != null && (s.sph.st == "up" || s.sph.st == "ask") && !s.over) edgeArrow(s.sph.x, s.sph.y + 10, "#ffe0a0", 30, "sphicon", 0.8);   // Каменный сфинкс off screen
        if (s.swn != null && s.swn.st == "sit" && s.swn.down && !s.over) { var k = s.swn; if (k.has) edgeArrow(k.x, k.y - 8, "#8af0a0", 30, "swnicon", 1.1); else edgeArrow(k.ax, k.ay - 6, "#ffd86a", 30, "swnarrow", 1.1); }   // Царевна-лягушка: the arrow, then she
        if (s.fork != null && s.fork.got < 0 && !s.over) edgeArrow(s.fork.x, s.fork.y - 8, "#c8d0f0", 24);   // Распутье: where the stone stands
        if (T(s.watch) && !T(s.watch.end) && !s.over) edgeArrow(s.watch.x, s.watch.y - 6, "#ffa24a", 24);   // the watch fire off screen
        if (T(s.sail) && !s.sail.ride && !T(s.sail.end) && !s.over) edgeArrow(s.sail.x, s.sail.y - 10, "#ffe08a", 24);
        if (s.plough != null && !s.plough.held && s.plough.end == null && !s.over) edgeArrow(s.plough.x, s.plough.y - 10, "#cddcff", 24);   // Обережная борозда: where the plough waits
        if (s.shaft != null && !s.shaft.end && !s.over) foreach (var (x, y) in new[] { (s.shaft.ax, s.shaft.ay), (s.shaft.bx, s.shaft.by) }) edgeArrow(x, y - 10, "#ffd27a", 30, "shaft");   // Старая штольня off screen
        if (T(s.vein) && !s.vein.dead && !s.over) edgeArrow(s.vein.x, s.vein.y - 10, "#b89cff", 30, "vein");   // Самоцветная жила off screen
        if (s.caravan != null && !s.caravan.end && !s.over) {   // Призрачный караван off screen: toward the nearest camel still laden
          Camel best = null; double bd = 1e9;
          foreach (var c in s.caravan.camels) { var d = Hypot(c.x - h.x, c.y - h.y); if (c.packs > 0 && d < bd) { bd = d; best = c; } }
          if (best != null && !s.caravan.camels.Exists(c => { var x = X(c.x); var y = Y(c.y); return x >= 0 && x <= W && y >= top && y <= H; })) edgeArrow(best.x, best.y - 16, "#9fe8d8", 30, "camelPack");
        }
        if (s.organ != null && s.organ.st != "fall" && !s.over) edgeArrow(s.organ.x, s.organ.y + CONFIG.organ.len * 0.5, "#9fd8ff", 28);   // the crystal organ's strings off screen
        if (s.gate != null && s.gate.st != "fall" && !s.over) edgeArrow(s.gate.x, s.gate.y - 14, "#d8c8a8", 28);   // the fort's gate off screen
        if (s.hut != null && s.hut.st != "go" && !s.over) edgeArrow(s.hut.x, s.hut.y - 14, "#ffd27a", 26, "pie");   // Избушка на курьих ножках off screen
        if (s.anv != null && s.anv.st == "up" && !s.over) edgeArrow(s.anv.x, s.anv.y - 14, "#ff9a4a", 24);   // Небесная кузня: the anvil off screen
        if (s.saw != null && s.saw.st == "up" && !s.over) edgeArrow(s.saw.x - s.saw.side * CONFIG.seesaw.half, s.saw.y - 8, "#ffcf6a", 24);   // Подкидная доска: its high end off screen
        if (s.bkh != null && s.bkh.st == "up" && !s.over) edgeArrow(s.bkh.x, s.bkh.y, "#ffe0a0", 24);   // Бархан off screen
        if (!s.over) foreach (var k in s.kas) if (k.st == "boil") edgeArrow(k.x, k.y - 12, k.t > CONFIG.props.kasha.t - CONFIG.props.kasha.late ? "#ff7a3a" : "#ffe6a4", 30, "kasha", k.t > CONFIG.props.kasha.t * CONFIG.props.kasha.ripe ? 1.35 : 1.1);   // Горшочек каши: where it boils
        if (s.sman != null && s.sman.st == "ball" && !s.over) edgeArrow(s.sman.x, s.sman.y - 6, "#dff0ff", 24);   // the ball of snow off screen
        if (T(s.mill) && !s.over) edgeArrow(s.mill.x, s.mill.y - 10, "#d8ccb4", 24);   // the millstone off screen   // a beached sand yacht off screen
        if (T(s.pend) && !s.over) edgeArrow(s.pend.x, s.pend.y - 10, "#c44a34", 24);   // the pendulum off screen
        if (T(s.wisps) && !T(s.wisps.end) && !T(s.wisps.flare) && !s.over) { var p = wispPos(s.wisps); edgeArrow(p.x, p.y - CONFIG.bog.foot - CONFIG.wisps.hover, "#a8f0ff", 24); }   // a marsh light off screen   // a ring of mushrooms off screen
        if (T(s.star) && !s.over) edgeArrow(s.star.x, s.star.y, "#ffffff", 30, "starshard");   // where the falling star will strike
        if (!s.over && s.omens.Contains("lamps")) {   // Свет фонарей: the lanterns off screen, a sleeping false one among them
          var h = s.hero; double near = Max(W, H) * CONFIG.omen.lamps.arrow; bool lit(Body o) => Hypot(X(o.x) - X(h.x), Y(o.y) - Y(h.y)) < near;
          for (var (l_p, i_p) = (s.props, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (!p.dead && T(lit(p))) edgeArrow(p.x, p.y - 10, "#ffc861", 24); }
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (e.sleep && !e.dead && T(lit(e))) edgeArrow(e.x, e.y - 10, "#ffc861", 24); }
        }
        if (!s.over) {   // finds left off screen: chests (any distance, two at most) and, within two screens, a magnet, scroll or ice seal
          var h = s.hero; double near = Max(W, H) * 2; var far = new List<FindMark>(); var thirsty = wantsPotion(s);
          FindMark potion = null;
          for (var (l_p, i_p) = (s.pickups, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
            if (p.kind == "potion" && thirsty) {   // only the nearest potion, and only when it is off screen
              double pd = Hypot(X(p.x) - X(h.x), Y(p.y) - Y(h.y)); var bx = X(p.x); var by = Y(p.y);
              if (pd < near && (bx < 0 || by < top || bx > W || by > H) && (!T(potion) || pd < potion.d)) potion = new FindMark { p = p, col = POTION_ARROW, d = pd };
              continue;
            }
            var col = FIND_ARROW[p.kind]; if (!T(col)) continue;
            double d = Hypot(X(p.x) - X(h.x), Y(p.y) - Y(h.y));
            if (p.kind == "chest" || p.kind == "starshard" || d < near) far.Add(new FindMark { p = p, col = col, d = p.kind == "starshard" ? d - 2e6 : p.kind == "chest" ? d - 1e6 : d });   // the shard, then chests
          }
          if (potion != null) far.Add(new FindMark { p = potion.p, col = potion.col, d = potion.d - 3e6 });   // health first, even before the star's shard
          StableSort(far, (a, b) => Cmp(a.d - b.d));
          double chests = 0; double shown = 0;
          for (var (l_fm, i_fm) = (far, 0); i_fm < l_fm.Count; i_fm++) { var fm = l_fm[i_fm]; var p = fm.p; var col = fm.col;
            if (shown >= 3) break;
            if (p.kind == "chest" && chests >= 2) continue;
            if (edgeArrow(p.x, p.y, col, 30, p.kind)) { shown++; if (p.kind == "chest") chests++; }
          }
        }
        // shot from off screen: a red glow and a notch on that edge for 0.8 s, so the shooter is easy to find
        var hf = s.hurtFrom; var hage = T(hf) ? s.t - hf.t : 9;
        if (T(hf) && hage >= 0 && hage < 0.8 && !s.over) {
          var bx = X(hf.x); var by = Y(hf.y);
          if (bx < 0 || by < top || bx > W || by > H) {
            var (ax, ay) = edgeSpot(bx, by, 4); double a = Atan2(by - ay, bx - ax); var k = 1 - hage / 0.8;
            var gr = l.createRadialGradient(ax, ay, 0, ax, ay, 70);
            gr.addColorStop(0, ("rgba(230,40,40," + ((0.55 * k).toFixed(3)) + ")")); gr.addColorStop(1, "rgba(230,40,40,0)");
            l.fillStyle = gr; l.fillRect(ax - 70, ay - 70, 140, 140);
            l.save(); l.translate(Round(ax - Cos(a) * 14), Round(ay - Sin(a) * 14)); l.rotate(a);
            l.fillStyle = ("rgba(255,96,80," + (Min(1, k * 2.5).toFixed(3)) + ")");
            l.beginPath(); l.moveTo(8, 0); l.lineTo(-3, -9); l.lineTo(0, 0); l.lineTo(-3, 9); l.closePath(); l.fill();
            l.restore();
          }
        }
        // the hero falls: he topples over the foes that buried him, and the dark closes in on everything but him
        var fell = s.over && h.hp <= 0;
        if (fell && !T(fellAt)) fellAt = Now(); else if (!fell) fellAt = 0;
        if (fell) {
          var ft = (Now() - fellAt) / 1000; var hx = X(h.x); var hy = Y(h.y) - 4; double R = Max(W, H) * 0.75;
          var gr = l.createRadialGradient(hx, hy, 18, hx, hy, R); double a = Min(1, ft / 1.2);
          gr.addColorStop(0, ("rgba(30,4,16," + ((0.12 * a).toFixed(3)) + ")")); gr.addColorStop(0.25, ("rgba(30,4,16," + ((0.55 * a).toFixed(3)) + ")")); gr.addColorStop(1, ("rgba(30,4,16," + ((0.8 * a).toFixed(3)) + ")"));
          l.fillStyle = gr; l.fillRect(0, 0, W, H);
          fallenHero(s, hx, hy + 4, Min(1, ft / 0.32));
          if (ft > 0.3 && ft < 1) {   // dust where he lands
            var k = (ft - 0.3) / 0.7;
            l.fillStyle = ("rgba(190,170,150," + ((0.7 * (1 - k)).toFixed(3)) + ")");
            for (int i = 0; i < 8; i++) { var sd = i < 4 ? -1 : 1; var d = 6 + k * (10 + (i % 4) * 4); l.fillRect(Round(hx + sd * d), Round(hy + 12 - (i % 4) * k * 3), 2, 1); }
          }
        } else if (dim > 0) { l.fillStyle = ("rgba(30,4,16," + JsNum.ToString((dim * 0.6)) + ")"); l.fillRect(0, 0, W, H); }

        }
    }
}
