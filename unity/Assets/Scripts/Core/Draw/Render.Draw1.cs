// render.js draw(): Draw1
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
        static void drawFloor(Game s)
        {
        s.view.w = W / PPU; s.view.h = H / PPU;
        h = s.hero;
        now = Now() / 1000; fdt = Min(0.05, now - lastNow); lastNow = now;
        windAcc += (Or(s.wind, 0)) * 110 * fdt;
        sx0 = 0; sy0 = 0;
        if (shakeT > 0) {
          shakeT -= fdt;
          var a = shakeAmp * Max(0, shakeT / 0.3);
          sx0 = Round((Rand() * 2 - 1) * a); sy0 = Round((Rand() * 2 - 1) * a);
        }
        double kE = s.kch != null && !s.over ? s.kch.eye * s.kch.eye * (3 - 2 * s.kch.eye) : 0;   // Качели: the eye rests on the swing, not on him who flies to and fro
        camX = Round((kE > 0 ? h.x + (s.kch.x - h.x) * CONFIG.swing.eye * kE : h.x) * PPU - W / 2) + sx0; camY = Round(h.y * PPU - H * focusY - 18 * kE) + sy0;

        l.imageSmoothingEnabled = false;

        // ground
        G = ground(Or(s.mapId, "forest")); var DECOR = G.look.decor;
        l.save(); l.translate(-camX, -camY); l.fillStyle = G.pat; l.fillRect(camX, camY, W, H); l.restore();
        double PC = 120; glowSpots.Clear();
        for (double cx = Floor(camX / PC) - 1; cx <= Floor((camX + W) / PC) + 1; cx++)
          for (double cy = Floor(camY / PC) - 1; cy <= Floor((camY + H) / PC) + 1; cy++) {
            var r = hash(cx * 3 + 1, cy * 5 + 2);
            if (r >= 0.55) continue;
            var px = cx * PC + hash(cx, cy + 7) * PC - camX; var py = cy * PC + hash(cx + 3, cy) * PC - camY;
            spr(G.look.patch, r < 0.3 ? 0 : 1, px, py);
            if (G.look.patchGlow) glowSpots.AddRange(new[] { px, py, r < 0.3 ? 0 : 1.0 });   // magma pools light up the night
          }
        const double C = 44;
        for (double cx = Floor(camX / C) - 1; cx <= Floor((camX + W) / C) + 1; cx++)
          for (double cy = Floor(camY / C) - 1; cy <= Floor((camY + H) / C) + 1; cy++) {
            var r = hash(cx, cy);
            if (r > 0.5) continue;
            var (name, fr) = DECOR[(int)Floor(hash(cy, cx) * DECOR.Length)];
            spr(name, fr, cx * C + r * 80 - camX, cy * C + hash(cx + 9, cy) * C - camY);
          }
        if (T(iceGrip(s))) {   // «Гололёд»: a cold film over the whole field, glassy plates with a bright rim, a crack and a glint
          l.fillStyle = "rgba(176,218,255,0.12)"; l.fillRect(0, 0, W, H);
          double IC = 90;
          for (double cx = Floor(camX / IC) - 1; cx <= Floor((camX + W) / IC) + 1; cx++)
            for (double cy = Floor(camY / IC) - 1; cy <= Floor((camY + H) / IC) + 1; cy++) {
              var r = hash(cx * 7 + 3, cy * 11 + 5);
              if (r > 0.75) continue;
              double px = Round(cx * IC + hash(cx + 5, cy + 1) * IC - camX); double py = Round(cy * IC + hash(cx + 1, cy + 9) * IC - camY);
              var rx = 18 + Round(r * 30); double ry = Round(rx * 0.42);
              if (px < -rx - 4 || px > W + rx + 4 || py < -ry - 4 || py > H + ry + 4) continue;
              pxEllipse(l, px, py + 1, rx, ry, "rgba(28,70,112,0.18)", r * 9);   // the lower edge, a shade darker
              pxEllipse(l, px, py, rx, ry, "rgba(196,234,255,0.26)", r * 9);
              pxEllipse(l, px - rx * 0.15, py - ry * 0.2, rx * 0.62, ry * 0.5, "rgba(240,250,255,0.16)");
              l.fillStyle = "rgba(255,255,255,0.45)";   // the rim catches the light along the top left
              for (double a = PI * 1.02; a < PI * 1.62; a += 0.07) l.fillRect(Round(px + Cos(a) * (rx - 1)), Round(py + Sin(a) * (ry - 1)), 1, 1);
              l.fillStyle = "rgba(255,255,255,0.5)";   // the shine: two short slanted streaks
              for (int i = 0; i < 6; i++) l.fillRect(px - Round(rx * 0.5) + i * 2, py - Round(ry * 0.15) - i, 2, 1);
              for (int i = 0; i < 3; i++) l.fillRect(px - Round(rx * 0.5) + 5 + i * 2, py - Round(ry * 0.15) + 2 - i, 2, 1);
              l.fillStyle = "rgba(40,92,140,0.38)";   // a crack, a few kinked pixel steps
              var qx = px + Round(rx * 0.12); var qy = py - Round(ry * 0.2);
              for (int i = 0; i < 9; i++) { l.fillRect(qx, qy, 1, 1); qx += hash(cx + i, cy - i) < 0.5 ? 1 : 2; qy += hash(cx - i, cy + i) < 0.35 ? 0 : 1; }
              var tw = (s.t * 0.7 + r * 13) % 1;   // the glint flares now and then
              if (tw < 0.14) {
                var gx = px + Round((hash(cx, cy + 3) - 0.5) * rx); var gy = py + Round((hash(cx + 4, cy) - 0.5) * ry); var a = tw < 0.07 ? 1 : 0.6;
                l.fillStyle = ("rgba(255,255,255," + JsNum.ToString((a)) + ")"); l.fillRect(gx, gy, 1, 1); l.fillRect(gx - 2, gy, 2, 1); l.fillRect(gx + 1, gy, 2, 1); l.fillRect(gx, gy - 2, 1, 2); l.fillRect(gx, gy + 1, 1, 2);
              }
            }
        }
        if (MAPS[Or(s.mapId, "forest")].bog) {   // pools of mire, laid out per run by bogPool in core.js
          var B = CONFIG.bog; var CW = B.cell * PPU;
          for (double cx = Floor(camX / CW) - 1; cx <= Floor((camX + W) / CW) + 1; cx++)
            for (double cy = Floor(camY / CW) - 1; cy <= Floor((camY + H) / CW) + 1; cy++) {
              var b = bogPool(s, cx, cy);
              if (!T(b)) continue;
              double rx = Round(b.r * PPU); var img = bogImage(rx, b.seed); var bx = X(b.x); var by = Y(b.y);
              if (s.tide > 0) {   // Прилив: the water spills over the banks, rings spreading on it
                var m = 1 + CONFIG.tide.grow * s.tide; var fx = rx * m; var fy = rx * B.flat * m;
                pxEllipse(l, bx, by + 1, fx + 2, fy + 1.5, "#2a3320", b.seed + 3);
                pxEllipse(l, bx, by, fx, fy, "#173029", b.seed + 4);
                l.strokeStyle = ("rgba(140,190,170," + ((0.3 * s.tide).toFixed(3)) + ")"); l.lineWidth = 1;
                for (int q = 0; q < 2; q++) {
                  var kq = (s.t * 0.4 + q * 0.5 + b.seed) % 1;
                  l.beginPath(); l.ellipse(bx, by, fx * (0.55 + 0.45 * kq), fy * (0.55 + 0.45 * kq), 0, 0, PI * 2); l.stroke();
                }
              }
              l.drawImage(img, bx - rx - 5, by - Round(rx * B.flat) - 16);
              var k = (s.t * 0.55 + b.seed * 7) % 1;   // a bubble rises and pops now and then
              if (k < 0.3) {
                var a = b.seed * 40 + Floor(s.t * 0.55 + b.seed * 7); double qx = Round(bx + Cos(a) * rx * 0.45); double qy = Round(by + Sin(a) * rx * B.flat * 0.4);
                l.fillStyle = k < 0.15 ? "#5e8e7c" : "rgba(120,170,150,0.6)";
                if (k < 0.15) l.fillRect(qx, qy, 2, 2);
                else { var rr = Round(2 + (k - 0.15) * 20); l.fillRect(qx - rr, qy, 1, 1); l.fillRect(qx + rr, qy, 1, 1); l.fillRect(qx, qy - Ceil(rr / 2), 1, 1); l.fillRect(qx, qy + Ceil(rr / 2), 1, 1); }
              }
            }
        }
        if (MAPS[Or(s.mapId, "forest")].banks) {   // Сугробы: banks of snow, laid out per run by snowBank in core.js; a glint winks on each now and then
          var B = CONFIG.snowbank; var CW = B.cell * PPU;
          for (double cx = Floor(camX / CW) - 1; cx <= Floor((camX + W) / CW) + 1; cx++)
            for (double cy = Floor(camY / CW) - 1; cy <= Floor((camY + H) / CW) + 1; cy++) {
              var b = snowBank(s, cx, cy);
              if (b == null) continue;
              double rx = Round(b.rx * PPU); double ry = Round(rx * B.flat); var bx = X(b.x); var by = Y(b.y);
              if (bx < -rx - 10 || bx > W + rx + 10 || by < -ry - 20 || by > H + ry + 20) continue;
              l.drawImage(bankImage(rx, b.seed), Round(bx) - rx - 5, Round(by) - ry - 9);
              var k = (s.t * 0.4 + b.seed * 9) % 1;
              if (k < 0.12) {
                var a = b.seed * 50 + Floor(s.t * 0.4 + b.seed * 9); var gx = Round(bx - 1 + Cos(a) * rx * 0.5); var gy = Round(by - 4 + Sin(a) * ry * 0.4);
                l.fillStyle = "rgba(255,255,255," + (k < 0.06 ? "1" : "0.6") + ")"; l.fillRect(gx, gy, 1, 1); l.fillRect(gx - 2, gy, 2, 1); l.fillRect(gx + 1, gy, 2, 1); l.fillRect(gx, gy - 2, 1, 2); l.fillRect(gx, gy + 1, 1, 2);
              }
            }
        }
        if (MAPS[Or(s.mapId, "forest")].thinice) {   // Тонкий лёд: sheets laid out by iceSheet in core.js; cracks spread under a heavy foot; the holes
          var TI = CONFIG.thinice; var CW = CONFIG.snowbank.cell * PPU;
          for (double cx = Floor(camX / CW) - 1; cx <= Floor((camX + W) / CW) + 1; cx++)
            for (double cy = Floor(camY / CW) - 1; cy <= Floor((camY + H) / CW) + 1; cy++) {
              var b = iceSheet(s, cx, cy);
              if (b == null) continue;
              double rx = Round(b.rx * PPU); double ry = Round(rx * TI.flat); var bx = X(b.x); var by = Y(b.y);
              if (bx < -rx - 10 || bx > W + rx + 10 || by < -ry - 10 || by > H + ry + 10) continue;
              var o = s.ice.Find(q => q.cx == cx && q.cy == cy); var ox = Round(bx) - rx - 4; var oy = Round(by) - ry - 4;
              if (o != null && o.open) {
                l.drawImage(sheetImage(rx, b.seed, true), ox, oy);
                var q = (o.t - (TI.open - TI.refreeze)) / TI.refreeze;   // freezing over
                if (q > 0) { l.globalAlpha = Min(1, q); l.drawImage(sheetImage(rx, b.seed, false), ox, oy); l.globalAlpha = 1; }
                continue;
              }
              l.drawImage(sheetImage(rx, b.seed, false), ox, oy);
              if (o != null) {   // cracking: dark rays run out from the middle
                var k = Min(1, o.t / TI.crack);
                l.fillStyle = "#2f4f7d";
                for (int i = 0; i < 6; i++) {
                  var a = (double)i / 6 * PI * 2 + b.seed * 3; var n = Round(rx * 0.9 * k);
                  for (int j = 0; j < n; j += 2) l.fillRect(Round(bx + Cos(a) * j + (((j >> 2) % 2) != 0 ? 1 : -1) * (i % 2)), Round(by + Sin(a) * j * TI.flat), 2, 1);
                }
              }
            }
        }
        foreach (var c in s.carrion ?? new List<Carrion>()) {   // Падаль: a carcass on the sand, fading at the end, flies circling over it
          var cx = X(c.x); var cy = Y(c.y);
          if (cx < -30 || cy < -30 || cx > W + 30 || cy > H + 30) continue;
          var A = CONFIG.carrion; var a = Max(0, Min(1, Min((A.life - c.t) / 1.5, c.t / 0.2)));
          spr("carrion", c.big ? 1 : 0, cx, cy, c.seed > 0.5, false, a);
          l.fillStyle = "rgba(26,18,8," + a.toFixed(3) + ")";
          for (int i = 0; i < 3; i++) { var g = s.t * (4 + i) + c.seed * 9 + i * 2.1; l.fillRect(Round(cx + Cos(g) * (5 + i * 2)), Round(cy - 8 + Sin(g * 1.3) * 2.5), 1, 1); }
        }
        for (var (l_r, i_r) = ((s.risers ?? new List<Riser>()), 0); i_r < l_r.Count; i_r++) { var r = l_r[i_r];   // a beaten drowned under the surface: rings and bubbles where it will come up
          var cx = X(r.e.x); var cy = Y(r.e.y) + 8;
          if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
          pxEllipse(l, cx, cy, 9, 4, "rgba(20,44,38,0.6)");
          var k = (s.t * 2.2) % 1;
          l.strokeStyle = ("rgba(150,200,180," + ((0.7 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy, 4 + k * 9, (4 + k * 9) * 0.45, 0, 0, PI * 2); l.stroke();
          l.fillStyle = "#7ab0a0"; l.fillRect(cx - 2 + Floor(s.t * 9) % 5, cy - 1 - Floor(s.t * 6) % 3, 1, 1);
        }

        }
        static void drawPrints(Game s)
        {
        // footprints: on snow, ash and sand (look.prints: dent, rim) the hero's steps sink in, left and right in turn,
        // and fade over PRINT_LIFE s of the run; only on screen, never in the sim
        var PR = G.look.prints;
        if (printRun != s) { printRun = s; prints.RemoveRange(0, prints.Count - 0); printLast = null; skids.RemoveRange(0, skids.Count - 0); skidLast = null; }
        if (T(PR)) {
          if (!T(printLast)) printLast = new Pt { x = h.x, y = h.y };
          var dx = h.x - printLast.x; var dy = h.y - printLast.y; double d = Hypot(dx, dy);
          if (d > 30 || s.t < (T(prints.Count) ? prints[prints.Count - 1].t : 0)) { printLast = new Pt { x = h.x, y = h.y }; prints.RemoveRange(0, prints.Count - 0); }   // a jump or a reload: afresh
          else if (d >= PRINT_STEP) {
            printSide = -printSide;
            prints.Add(new Pt { x = h.x - dy / d * 2.2 * printSide, y = h.y + CONFIG.bog.foot + dx / d * 2.2 * printSide, t = s.t });
            if (prints.Count > 80) prints.RemoveAt(0);
            printLast = new Pt { x = h.x, y = h.y };
          }
          for (var (l_p, i_p) = (prints, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
            var age = s.t - p.t;
            if (age > PRINT_LIFE) continue;
            var cx = X(p.x); var cy = Y(p.y);
            if (cx < -4 || cy < -4 || cx > W + 4 || cy > H + 4) continue;
            l.globalAlpha = 0.9 * Min(1, 1.6 * (1 - age / PRINT_LIFE));
            l.fillStyle = PR[0]; l.fillRect(cx - 1, cy - 1, 3, 2); l.fillRect(cx, cy - 2, 1, 4);   // a small rounded dent
            l.fillStyle = PR[1]; l.fillRect(cx - 1, cy + 2, 3, 1);   // the snow (sand, ash) pushed up behind the heel
          }
          l.globalAlpha = 1;
        }
        if (printRun == s && T(iceGrip(s))) {   // «Гололёд»: two pale scratches from the boots while he skids, fading over SKID_LIFE s
          var sp = Hypot(Or(h.vx, 0), Or(h.vy, 0));
          if (!T(skidLast) || s.t < skidLast.t || Hypot(h.x - skidLast.x, h.y - skidLast.y) > 30) { skidLast = new Pt { x = h.x, y = h.y, t = s.t }; skids.RemoveRange(0, skids.Count - 0); }
          else if (Hypot(h.x - skidLast.x, h.y - skidLast.y) >= SKID_STEP) {
            if ((Or(h.slip, 0)) > 0.3 && sp > 1) skids.Add(new Pt { x = h.x, y = h.y + CONFIG.bog.foot, ux = h.vx / sp, uy = h.vy / sp, t = s.t, k = Min(1, h.slip) });
            if (skids.Count > 120) skids.RemoveAt(0);
            skidLast = new Pt { x = h.x, y = h.y, t = s.t };
          }
          for (var (l_m, i_m) = (skids, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m];
            var age = s.t - m.t;
            if (age > SKID_LIFE || age < 0) continue;
            var a = (0.35 + 0.5 * m.k) * Min(1, 1.5 * (1 - age / SKID_LIFE));
            foreach (var side in new double[] { -1, 1 }) {
              var bx = X(m.x - m.uy * 2.2 * side); var by = Y(m.y + m.ux * 1.4 * side);
              if (bx < -6 || by < -6 || bx > W + 6 || by > H + 6) continue;
              l.fillStyle = ("rgba(40,86,128," + ((a * 0.5).toFixed(3)) + ")");
              for (int i = 0; i < 6; i++) l.fillRect(Round(bx - m.ux * i * 1.2), Round(by - m.uy * i * 1.2) + 1, 1, 1);
              l.fillStyle = ("rgba(240,250,255," + (a.toFixed(3)) + ")");
              for (int i = 0; i < 6; i++) l.fillRect(Round(bx - m.ux * i * 1.2), Round(by - m.uy * i * 1.2), 1, 1);
            }
          }
        }

        if (s.kas.Count > 0) kasGround(s, X, Y);   // Горшочек каши: the porridge, under every mark on the ground
        if (s.mlks.Count > 0) mlkGround(s, X, Y);   // Крынка молока: the river
        if (s.sau != null && !s.over) sauGround(s, X, Y);   // Яблочко на блюдечке: under every mark on the ground

        al = s.altar;   // Алтарь обета: the dais, a charge ring while the hero stands on it, a pulse to draw the eye
        if (T(al)) {
          var cx = X(al.x); var cy = Y(al.y);
          if (cx > -40 && cy > -40 && cx < W + 40 && cy < H + 40) {
            var on = !!T(s.vow) || al.charge > 0; var A = CONFIG.altar;
            spr("altarDais", on ? 1 : 0, cx, cy);
            l.globalCompositeOperation = "lighter";
            glow(cx, cy - 1, 26, "rgba(169,121,255,A)", T(s.vow) ? 0.3 + Sin(s.t * 6) * 0.08 : on ? 0.25 : 0.1 + Sin(s.t * 3) * 0.06);
            l.globalCompositeOperation = "source-over";
            if (!T(s.vow) && al.charge > 0) {   // the vow fills in as a gold ring
              double k = Min(1, al.charge / A.hold);
              l.strokeStyle = "rgba(18,10,28,0.45)"; l.lineWidth = 2;
              l.beginPath(); l.ellipse(cx, cy - 1, 22, 10, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = "#ffd27a"; l.lineWidth = 2;
              l.beginPath(); l.ellipse(cx, cy - 1, 22, 10, 0, -PI / 2, -PI / 2 + k * PI * 2); l.stroke();
            } else if (!T(s.vow)) {   // waiting: a slow ring rises off the rim
              var k = (s.t * 0.7) % 1;
              l.strokeStyle = ("rgba(201,166,255," + ((0.5 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
              l.beginPath(); l.ellipse(cx, cy - 1 - k * 4, 20 + k * 6, 9 + k * 2.5, 0, 0, PI * 2); l.stroke();
            }
          }
        }

        var ca = s.cache;   // Ржавый ключ: the buried cache: a gold X scratched on the ground, the mound over it, a ring of the
        if (T(ca)) {               // time it waits yet draining round it (faster blinks in its last seconds), glints rising off the lid
          var cx = X(ca.x); var cy = Y(ca.y); var K = CONFIG.props.key; double k = Max(0, ca.t / K.t); var late = ca.t < 8;
          if (cx > -40 && cy > -40 && cx < W + 40 && cy < H + 40) {
            l.globalCompositeOperation = "lighter";
            glow(cx, cy, 24, "rgba(255,213,74,A)", 0.14 + Sin(s.t * (late ? 9 : 3)) * 0.06);
            l.globalCompositeOperation = "source-over";
            foreach (var (c, o) in new (string, double)[] { ("rgba(30,16,8,0.55)", 1), ("#ffd54a", 0) }) {   // the X, on a dark line so it shows on sand and snow
              l.fillStyle = c;
              for (int i = -9; i <= 9; i++) { if (Abs(i) < 2) continue; l.fillRect(Round(cx + i * 1.5), Round(cy + i * 0.55) + o, 2, 1); l.fillRect(Round(cx + i * 1.5), Round(cy - i * 0.55) + o, 2, 1); }
            }
            spr("cache", 0, cx, cy - 3);
            if (!late || T(Floor(s.t * 6) % 2)) {
              l.strokeStyle = "rgba(18,10,28,0.5)"; l.lineWidth = 2;
              l.beginPath(); l.ellipse(cx, cy, 15, 7, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = late ? "#ff9a4a" : "#ffd54a"; l.lineWidth = 1;
              l.beginPath(); l.ellipse(cx, cy, 15, 7, 0, -PI / 2, -PI / 2 + k * PI * 2); l.stroke();
            }
            for (int i = 0; i < 3; i++) {   // glints rising off the lid
              var q = (s.t * 0.9 + (double)i / 3) % 1;
              l.globalAlpha = 1 - q; l.fillStyle = T(i % 2) ? "#fff2b0" : "#ffd54a";
              l.fillRect(Round(cx - 3 + i * 3 + Sin(q * 6 + i) * 1.5), Round(cy - 7 - q * 12), 1, 1);
            }
            l.globalAlpha = 1;
          }
        }

        var cap = s.captive;   // Пленный стрелок: a ring at the stake that fills while the hero cuts the ropes
        if (T(cap) && cap.state == "tied") {
          var cx = X(cap.x); var cy = Y(cap.y);
          if (cx > -40 && cy > -40 && cx < W + 40 && cy < H + 40) {
            var C = CONFIG.captive; var R = C.r * PPU;
            if (cap.cut > 0) {
              double k = Min(1, cap.cut / C.need);
              l.strokeStyle = "rgba(18,10,28,0.45)"; l.lineWidth = 2;
              l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = "#9fe07a"; l.lineWidth = 2;
              l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, -PI / 2, -PI / 2 + k * PI * 2); l.stroke();
            } else {
              var k = (s.t * 0.8) % 1;
              l.strokeStyle = ("rgba(160,230,120," + ((0.5 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
              l.beginPath(); l.ellipse(cx, cy - k * 3, R * (0.85 + k * 0.3), R * 0.45 * (0.85 + k * 0.3), 0, 0, PI * 2); l.stroke();
            }
          }
        }
        var tr = s.trader;   // Странствующий торговец: a rug spread on the ground, a ring that fills while the hero stands by
        if (T(tr)) {
          var cx = X(tr.x); var cy = Y(tr.y);
          if (cx > -40 && cy > -40 && cx < W + 40 && cy < H + 40) {
            pxEllipse(l, cx, cy, 18, 7, "#5a1a24"); pxEllipse(l, cx, cy, 15, 5.5, "#8a2a34");
            l.fillStyle = "#eaa92e"; for (int i = -12; i <= 12; i += 6) l.fillRect(cx + i, cy - 1, 2, 1);
            var Tr = CONFIG.trader;
            if (tr.charge > 0) {
              double k = Min(1, tr.charge / Tr.hold);
              l.strokeStyle = "rgba(18,10,28,0.45)"; l.lineWidth = 2;
              l.beginPath(); l.ellipse(cx, cy, 22, 10, 0, 0, PI * 2); l.stroke();
              l.strokeStyle = "#ffd54a"; l.lineWidth = 2;
              l.beginPath(); l.ellipse(cx, cy, 22, 10, 0, -PI / 2, -PI / 2 + k * PI * 2); l.stroke();
            } else {
              var k = (s.t * 0.8) % 1;
              l.strokeStyle = ("rgba(255,213,74," + ((0.5 * (1 - k)).toFixed(2)) + ")"); l.lineWidth = 1;
              l.beginPath(); l.ellipse(cx, cy - k * 4, 20 + k * 6, 9 + k * 2.5, 0, 0, PI * 2); l.stroke();
            }
          }
        }

        // Ветряной оберег: a ring of wind runs out over the ground, pale arcs whirling along it, and lingers a moment at its edge
        for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (WEAPONS[w.id].kind == "gust" && T(w.gust) && !s.over) {
          var g = w.gust; var dur = w.st.dur; var eye = !!T(w.st.reflect); double k = Min(1, g.t / dur); double R = Max(2, g.R * k * PPU); var cx = X(h.x); var cy = Y(h.y) + 6;
          var a = g.t <= dur ? 1 : Max(0, 1 - (g.t - dur) / GUST_FADE);
          l.fillStyle = eye ? ("rgba(110,150,255," + JsNum.ToString((0.12 * a)) + ")") : ("rgba(215,240,255," + JsNum.ToString((0.09 * a)) + ")");
          l.beginPath(); l.ellipse(cx, cy, R, R * 0.78, 0, 0, PI * 2); l.fill();
          l.lineWidth = 2; l.strokeStyle = eye ? ("rgba(170,200,255," + JsNum.ToString((0.75 * a)) + ")") : ("rgba(235,250,255," + JsNum.ToString((0.7 * a)) + ")");
          l.beginPath(); l.ellipse(cx, cy, R, R * 0.78, 0, 0, PI * 2); l.stroke();
          l.lineWidth = 1; l.strokeStyle = eye ? ("rgba(255,236,160," + JsNum.ToString((0.8 * a)) + ")") : ("rgba(255,255,255," + JsNum.ToString((0.8 * a)) + ")");
          for (int i = 0; i < 6; i++) {   // the whirl: short arcs racing round inside the ring
            var a0 = (double)i / 6 * PI * 2 + g.t * 9; var r = R * (0.7 + 0.12 * (i % 2));
            l.beginPath(); l.ellipse(cx, cy, r, r * 0.78, 0, a0, a0 + 0.55); l.stroke();
          }
        } }

        foreach (var w in s.weapons) if (w.sweep != null && WEAPONS[w.id].kind == "broom" && !s.over) broomTrail(w, h, X, Y);   // Помело
        foreach (var w in s.weapons) if (w.hares != null && !s.over) hareGround(s, w, X, Y);   // Солнечный зайчик

        // aura: warm disc with a ring of dancing flames
        for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (WEAPONS[w.id].kind == "aura" || w.id == "aura") {
          if (s.over) break;
          var phx = w.id == "phoenix";
          var R = w.radius * PPU; var cx = X(h.x); var cy = Y(h.y) + 6;
          l.fillStyle = phx ? "rgba(255,90,90,0.14)" : "rgba(255,170,60,0.12)";
          l.beginPath(); l.ellipse(cx, cy, R, R * 0.78, 0, 0, PI * 2); l.fill();
          l.fillStyle = "rgba(255,200,90,0.10)";
          l.beginPath(); l.ellipse(cx, cy, R * 0.65, R * 0.5, 0, 0, PI * 2); l.fill();
          double n = Max(8, Floor(R / 5));
          for (int i = 0; i < n; i++) {
            var a = i / n * PI * 2 + s.t * 0.9;
            spr(phx ? "flameP" : "flame", Floor(s.t * 10 + i), cx + Cos(a) * R, cy + Sin(a) * R * 0.78 - 4);
          }
        } }

        if (s.flxSeen > 0) flxGround(s, X, Y);   // Полудница: her noon and the flax: under the crystals
        if (s.eml != null) emlGround(s, X, Y);   // Емелина печь
        if (s.muh != null) muhGround(s, X, Y);   // Мухобойка
        if (s.kos != null) kosGround(s, X, Y);   // Кощеев ларец
        if (s.btr != null) btrGround(s, X, Y);   // Тридцать три богатыря
        if (s.dvo != null) dvoGround(s, X, Y);   // Двое из сумы: the line between them
        if (s.kch != null) kchGround(s, X, Y);   // Качели
        if (s.krv != null) krvGround(s, X, Y);   // Каравай
        if (s.trl != null) trlGround(s, X, Y);   // Вагонетки: the track
        if (s.jst != null) jstGround(s, X, Y);   // Призрачный турнир: the sand of the lanes
        if (s.krs != null) krsGround(s, X, Y);   // Карусель на льду: the ice it stands in
        if (s.sph != null) sphGround(s, X, Y);   // Каменный сфинкс: its slabs, under the crystals
        if (s.swnN > 0) swnGround(s, X, Y);   // Царевна-лягушка: her pad, her lakes, the shadows of her swans: under the crystals

        // pickups
        melt = gemMelt(s);   // Тающие кристаллы: in its last MELT_WARN seconds a crystal on the ground fades in and out, faster at the end
        double strew = s.omens.Contains("strew") ? CONFIG.omen.strew.ripe : 0;   // Россыпь: a ripe crystal glints
        double shy = chMod(s, "shy", 0, Max) > 0 ? CONFIG.shy.wake : 0;   // «Пугливые кристаллы»
        for (var (l_g, i_g) = (s.gems, 0); i_g < l_g.Count; i_g++) { var g = l_g[i_g];
          var name = g.v >= 10 ? "gemRed" : g.v >= 3 ? "gemGreen" : "gemBlue";
          var gx = X(g.x); var gy = Y(g.y);
          if (gx < -10 || gy < -10 || gx > W + 10 || gy > H + 10) continue;
          shadow(gx, gy + 6, 5);
          var left = T(melt) && !g.mag ? melt - (s.t - g.born) : 1e9;
          double bob = Round(Sin(s.t * 4 + g.x) * 1); var ripe = T(strew) && !g.mag && !g.spent && s.t - g.born >= strew;
          double q = ripe ? 0.5 + 0.5 * Sin(s.t * 5 + g.x * 0.7 + g.y * 0.3) : 0; var gc = g.v >= 10 ? "255,110,94" : g.v >= 3 ? "138,240,108" : "147,210,255";
          if (ripe) glow(gx, gy + bob, 10, "rgba(" + gc + ",A)", 0.3 + 0.25 * q * Min(1, (s.t - g.born - strew) * 3));
          if (left < MELT_WARN) l.globalAlpha = 0.3 + 0.7 * Abs(Cos(s.t * (left < 1 ? 13 : 6)));
          if (shy > 0 && !g.mag && s.t - g.born > shy) { shyGem(s, g, name, gx, gy, X(s.hero.x), Y(s.hero.y)); l.globalAlpha = 1; continue; }
          spr(name, 0, gx, gy + bob);
          l.globalAlpha = 1;
          if (ripe && q > 0.35) {   // a small four-point glint over its shoulder, coming and going
            double sx = Round(gx + 3); double sy = Round(gy + bob - 5); var ga = Min(1, (q - 0.35) * 2.2);
            l.fillStyle = ("rgba(255,255,236," + (ga.toFixed(3)) + ")"); l.fillRect(sx, sy - 1, 1, 3); l.fillRect(sx - 1, sy, 3, 1);
          }
        }
        if (s.weasel != null) {   // Свисток ласки: the weasel trotting at his heels (sitting up, sniffing, while he stands), bounding off to the gems and back
          var wz = s.weasel; var wh = s.hero; var wx = X(wz.x); var wy = Y(wz.y);
          var still = wz.st == "home" && !wh.moving && Hypot(wz.x - (wh.x - Or(wh.facing, 1) * CONFIG.hero.weasel.home), wz.y - wh.y - 4) < 1;
          shadow(wx, wy + 4, 5);
          spr("weasel", still ? 4 + Floor(s.t * 1.5) % 2 : Floor(s.t * 14) % 4, wx, wy, wz.face < 0);
        }
        thirsty = wantsPotion(s);
        for (var (l_p, i_p) = (s.pickups, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
          var px = X(p.x); var py = Y(p.y);
          if (p.kind == "potion" && thirsty) {   // a rose throb and a small cross rising off it: health is lying here
            glow(px, py, 24, "rgba(255,90,130,A)", 0.55 + Sin(s.t * 6) * 0.18);
            var k = (s.t * 0.9 + p.x * 0.013) % 1; double cx = Round(px + Sin(k * 6.283) * 2); double cy = Round(py - 9 - k * 10);
            l.globalAlpha = Min(1, (1 - k) * 2.2);
            l.fillStyle = "#3a0c1c"; l.fillRect(cx - 2, cy - 1, 5, 3); l.fillRect(cx - 1, cy - 2, 3, 5);
            l.fillStyle = "#ff9db4"; l.fillRect(cx - 1, cy, 3, 1); l.fillRect(cx, cy - 1, 1, 3);
            l.globalAlpha = 1;
          }
          if (p.kind == "chest") glow(px, py, p.big ? 30 : 22, "rgba(255,210,90,A)", (p.big ? 0.45 : 0.35) + Sin(s.t * 4) * 0.1);
          if (p.big) {   // Сундук стража: a slow green pulse from the rune on its lock, and a ring of gold motes going round it
            glow(px, py - 1, 16, "rgba(110,255,140,A)", 0.18 + Sin(s.t * 2.5) * 0.08);
            l.fillStyle = "#ffe48a";
            for (int i = 0; i < 5; i++) { var a = s.t * 1.4 + i * 1.2566; var rr = 17; l.fillRect(Round(px + Cos(a) * rr), Round(py + 2 + Sin(a) * rr * 0.45), 1, 1); }
          }
          if (p.kind == "loaf") { drawLoaf(s, p, px, py); continue; }   // Печь-погорелица
          if (p.kind == "bagel") { l.globalAlpha = 1; shadow(px, py + 6, 7); spr("bagel", 0, px, py + Round(Abs(Sin(s.t * 3 + p.x)) * -2)); continue; }   // Карусель на льду: a bread ring
          if (p.kind == "pie") { drawPie(s, p, px, py); continue; }   // Избушка на курьих ножках
          if (p.kind == "magnet") glow(px, py, 18, "rgba(120,190,255,A)", 0.4 + Sin(s.t * 5) * 0.15);
          if (p.kind == "scroll") glow(px, py, 18, "rgba(150,200,255,A)", 0.4 + Sin(s.t * 7) * 0.15);
          if (p.kind == "freeze") glow(px, py, 18, "rgba(190,235,255,A)", 0.45 + Sin(s.t * 4) * 0.15);
          if (p.kind == "drum") glow(px, py, 18, "rgba(255,150,70,A)", 0.3 + Pow(1 - (s.t % DRUM_BEAT) / DRUM_BEAT, 2) * 0.3);
          if (p.kind == "flies") glow(px, py, 18, "rgba(210,255,120,A)", 0.35 + Sin(s.t * 5) * 0.12);
          if (p.kind == "ward") glow(px, py, 18, "rgba(255,90,70,A)", 0.32 + Sin(s.t * 4) * 0.12);
          if (p.kind == "league") glow(px, py, 20, "rgba(255,130,90,A)", 0.4 + Sin(s.t * 4.5) * 0.13);
          if (p.kind == "kasha") glow(px, py, 20, "rgba(255,214,130,A)", 0.4 + Sin(s.t * 3.7) * 0.12);
          if (p.kind == "swatter") glow(px, py, 19, "rgba(140,240,110,A)", 0.4 + Sin(s.t * 3.4) * 0.12);   // Мухобойка
          if (p.kind == "emelya") glow(px, py, 21, "rgba(255,170,70,A)", 0.42 + Sin(s.t * 3.4) * 0.12);   // Емелина печь
          if (p.kind == "kalach") { l.globalAlpha = 1; shadow(px, py + 7, 9); spr("kalach", 0, px, py + Round(Abs(Sin(s.t * 3 + p.x)) * -2)); continue; }   // and a loaf out of it
          if (p.kind == "koschei") glow(px, py, 21, "rgba(90,240,170,A)", 0.42 + Sin(s.t * 3.4) * 0.12);   // Кощеев ларец
          if (p.kind == "knights") glow(px, py, 21, "rgba(110,200,255,A)", 0.42 + Sin(s.t * 3.4) * 0.12);   // Тридцать три богатыря
          if (p.kind == "suma") glow(px, py, 20, "rgba(255,206,120,A)", 0.4 + Sin(s.t * 3.7) * 0.12);   // Двое из сумы
          if (p.kind == "milk") glow(px, py, 20, "rgba(255,190,214,A)", 0.4 + Sin(s.t * 3.7) * 0.12);
          if (p.kind == "saucer") glow(px, py, 20, "rgba(150,190,255,A)", 0.4 + Sin(s.t * 3.7) * 0.12);
          if (p.kind == "turnip") glow(px, py, 20, "rgba(255,220,100,A)", 0.36 + Sin(s.t * 3.7) * 0.12);
          if (p.kind == "turslice") { drawTurSlice(s, p, px, py); continue; }   // Репка: a slice, still sweet
          if (p.kind == "cloth") glow(px, py, 20, "rgba(255,196,170,A)", 0.36 + Sin(s.t * 3.5) * 0.12);
          if (p.kind == "fern") glow(px, py - 4, 21, "rgba(255,110,50,A)", 0.42 + Sin(s.t * 6) * 0.13);
          if (p.kind == "salute") glow(px, py + 1, 20, new[] { "rgba(255,120,100,A)", "rgba(120,190,255,A)", "rgba(255,214,90,A)" }[(int)(Floor(s.t * 1.5) % 3)], 0.4 + Sin(s.t * 9.42) * 0.12);
          if (p.kind == "sword") glow(px, py + 2, 21, "rgba(110,240,224,A)", 0.36 + Sin(s.t * 3) * 0.13);
          if (p.kind == "seine") glow(px, py + 1, 19, "rgba(255,214,130,A)", 0.34 + Sin(s.t * 3.5) * 0.12);
          if (p.kind == "mirage") glow(px, py, 18, "rgba(200,140,255,A)", 0.34 + Sin(s.t * 3) * 0.12);
          if (p.kind == "mortar") glow(px, py + 2, 20, "rgba(120,255,130,A)", 0.36 + Sin(s.t * 4) * 0.12);
          if (p.kind == "chalk") glow(px, py, 18, "rgba(255,246,220,A)", 0.3 + Sin(s.t * 3.5) * 0.12);
          if (p.kind == "starshard") {   // Падающая звезда: it shines and twinkles, and flickers in its last seconds
            var end = p.life < 5 ? 0.5 + 0.5 * Cos(p.life * 14) : 1;
            l.globalCompositeOperation = "lighter";
            glow(px, py, 30, "rgba(170,215,255,A)", (0.45 + Sin(s.t * 5) * 0.15) * end);
            l.globalCompositeOperation = "source-over";
            l.fillStyle = ("rgba(255,255,255," + ((0.8 * end).toFixed(3)) + ")");
            for (int i = 0; i < 4; i++) { var a = s.t * 1.6 + i * PI / 2; var rr = 11 + Sin(s.t * 3 + i) * 3; l.fillRect(Round(px + Cos(a) * rr), Round(py + Sin(a) * rr * 0.7), 1, 1); }
            shadow(px, py + 8, 8);
            spr("starshard", 0, px, py + Round(Sin(s.t * 3) * 1.5) - 2, false, false, end);
            continue;
          }
          if (p.kind == "coin") { shadow(px, py + 5, 5); spr("coin", Floor(s.t * 8 + p.x), px, py); continue; }
          shadow(px, py + 8, p.big ? 15 : 12);
          spr(p.big ? "chestBig" : p.kind, p.kind == "flies" || p.kind == "emelya" || p.kind == "swatter" || p.kind == "mortar" || p.kind == "salute" || p.kind == "fern" || p.kind == "league" ? Floor(s.t * 3) % 2 : p.kind == "mirage" ? Floor(s.t * 2.5) % 2 : p.kind == "seine" || p.kind == "sword" || p.kind == "cloth" || p.kind == "turnip" || p.kind == "saucer" || p.kind == "kasha" || p.kind == "milk" || p.kind == "suma" || p.kind == "knights" || p.kind == "koschei" ? (s.t % 1.6 < 0.16 ? 1 : 0) : 0, px, py + (p.kind == "sword" ? -3 : Round(Sin(s.t * 3) * 1.5)));
        }

        }
        static void drawMarks1(Game s)
        {
        // ice slicks left by frost wisps: pale ellipse with a glint, fading at the end
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "frost") continue;
          var cx = X(z.x); var cy = Y(z.y); var R = z.r * PPU;
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          double a = Min(1, z.t / 0.25, (z.life - z.t) / 0.6);
          l.globalAlpha = a;
          l.fillStyle = "rgba(70,110,170,0.55)"; l.beginPath(); l.ellipse(cx, cy, R, R * 0.62, 0, 0, PI * 2); l.fill();
          l.fillStyle = "rgba(205,235,255,0.7)"; l.beginPath(); l.ellipse(cx, cy - 1, R - 2, R * 0.62 - 2, 0, 0, PI * 2); l.fill();
          l.fillStyle = "rgba(235,248,255,0.9)"; l.beginPath(); l.ellipse(cx - R * 0.3, cy - R * 0.2, R * 0.35, R * 0.12, -0.3, 0, PI * 2); l.fill();
          var gl = (Floor(s.t * 3 + z.x) % 4);
          l.fillStyle = "#ffffff"; l.fillRect(Round(cx + R * 0.35 - gl), Round(cy - 2), 1, 1); l.fillRect(Round(cx - R * 0.5 + gl), Round(cy + 3), 1, 1);
          l.globalAlpha = 1;
        }

        // Павший знаменосец: the reach of his banner on the ground (the ellipse the sim checks): a faint crimson wash, a dashed
        // rim marching round, a few red sparks rising off it. Foes inside march faster (marked where they are drawn)
        if (!(s.freezeT > 0)) for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.dead || e.under || !T(ENEMIES[e.type].banner)) continue;
          var B = ENEMIES[e.type].banner; var cx = X(e.x); var cy = Y(e.y); var R = B.r * PPU; var ry = R * B.flat;
          if (cx < -R || cy < -ry || cx > W + R || cy > H + ry) continue;
          var pulse = 0.5 + Sin(s.t * 3 + e.phase) * 0.5;
          l.fillStyle = ("rgba(200,50,50," + ((0.06 + pulse * 0.03).toFixed(3)) + ")"); l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.fill();
          l.setLineDash(new double[] { 6, 5 }); l.lineDashOffset = -s.t * 14;
          l.strokeStyle = "rgba(40,8,14,0.4)"; l.lineWidth = 3;
          l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = ("rgba(255,110,90," + ((0.45 + pulse * 0.25).toFixed(3)) + ")"); l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.stroke();
          l.setLineDash(new double[] {  });
          for (int i = 0; i < 8; i++) {   // sparks rising off the rim
            var a = (double)i / 8 * PI * 2 + e.phase; var q = (s.t * 0.7 + i * 0.37 + e.phase) % 1;
            l.fillStyle = ("rgba(255," + (120 + (i % 3) * 40) + ",90," + ((0.7 * (1 - q)).toFixed(3)) + ")");
            l.fillRect(Round(cx + Cos(a) * R), Round(cy + Sin(a) * ry - q * 14), 1, 2);
          }
        }

        // Стужевая элита: hoarfrost on the ground round it, as far as the cold reaches (the same ellipse the sim checks),
        // a dashed rim creeping round, flakes drifting inside; brighter while the hero wades in it. Still under the seal
        if (!(s.freezeT > 0)) for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.dead || e.trait != "frost" || e.under) continue;
          var Tr = CONFIG.elite.traits["frost"]; var cx = X(e.x); var cy = Y(e.y); var R = Tr.r * PPU; var ry = R * Tr.flat;
          if (cx < -R || cy < -ry || cx > W + R || cy > H + ry) continue;
          var on = e.frostIn ? 1 : 0; var pulse = 0.5 + Sin(s.t * 2.2 + e.phase) * 0.5;
          l.fillStyle = ("rgba(150,200,255," + ((0.1 + on * 0.06).toFixed(3)) + ")"); l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.fill();
          l.fillStyle = ("rgba(215,240,255," + ((0.08 + pulse * 0.05 + on * 0.05).toFixed(3)) + ")"); l.beginPath(); l.ellipse(cx, cy, R * 0.55, ry * 0.55, 0, 0, PI * 2); l.fill();
          l.setLineDash(new double[] { 5, 4 }); l.lineDashOffset = -s.t * 8;
          l.strokeStyle = ("rgba(20,40,70," + ((0.35 + on * 0.15).toFixed(3)) + ")"); l.lineWidth = 3;
          l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = ("rgba(215,242,255," + ((0.5 + on * 0.35).toFixed(3)) + ")"); l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.stroke();
          l.setLineDash(new double[] {  });
          for (int i = 0; i < 12; i++) {   // flakes circling slowly inward, fading as they reach the middle
            var q = (s.t * 0.25 + i * 0.37 + e.phase) % 1; var an = (double)i / 12 * PI * 2 + s.t * 0.5 + e.phase; var d = 1 - q * 0.75;
            double fx = Round(cx + Cos(an) * R * d); double fy = Round(cy + Sin(an) * ry * d);
            l.fillStyle = ("rgba(240,250,255," + ((0.85 * (1 - q * 0.8)).toFixed(3)) + ")");
            if (T(i % 3)) l.fillRect(fx, fy, 1, 1); else { l.fillRect(fx - 1, fy, 3, 1); l.fillRect(fx, fy - 1, 1, 3); }
          }
        }

        // Элита с бубном: its circle on the ground. Before a beat a golden ring closes in from the rim to its feet (the count); then
        // the beat runs back out as a bright wave
        if (!(s.freezeT > 0)) for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.dead || e.trait != "tabor" || e.under || e.blink != null) continue;
          var Tr = CONFIG.elite.traits["tabor"]; double cx = X(e.x), cy = Y(e.y), R = Tr.r * PPU, ry = R * Tr.flat;
          if (cx < -R || cy < -ry || cx > W + R || cy > H + ry) continue;
          double q = e.tabCd <= Tr.hush ? 1 - e.tabCd / Tr.hush : 0;
          l.strokeStyle = "rgba(255,214,90," + (0.16 + q * 0.2).toFixed(3) + ")"; l.lineWidth = 1; l.setLineDash(new double[] { 2, 6 });
          l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[] {  });
          if (q > 0) {
            double k = 1 - q * q * 0.86;
            l.fillStyle = "rgba(255,196,60," + (0.05 + q * 0.07).toFixed(3) + ")"; l.beginPath(); l.ellipse(cx, cy, R * k, ry * k, 0, 0, PI * 2); l.fill();
            l.strokeStyle = "rgba(60,34,4," + (0.25 + q * 0.3).toFixed(3) + ")"; l.lineWidth = 4; l.beginPath(); l.ellipse(cx, cy, R * k, ry * k, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "rgba(255,214,90," + (0.35 + q * 0.6).toFixed(3) + ")"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, R * k, ry * k, 0, 0, PI * 2); l.stroke();
          }
          if (e.tabW >= 0) {
            double f = Max(0.05, e.tabW / Tr.r), al = 1 - f * 0.55;
            foreach (var (o, a, c, w) in new (double, double, string, double)[] { (0, 0.95, "255,244,200", 3), (-7, 0.6, "255,205,60", 2), (-14, 0.35, "214,130,30", 2) }) {
              double rr = R * f + o; if (rr < 4) continue;
              l.strokeStyle = "rgba(" + c + "," + (a * al).toFixed(3) + ")"; l.lineWidth = w; l.beginPath(); l.ellipse(cx, cy, rr, rr * Tr.flat, 0, 0, PI * 2); l.stroke();
            }
            l.lineWidth = 1;
          }
        }

        foreach (var e in s.enemies) if (e.trait == "toy" && !e.dead && (e.toySt == "run" || e.toySt == "rest") && !e.under && e.blink == null && !(s.freezeT > 0)) toyDial(s, e, X, Y);   // Заводная элита

        // Элита-пиявка: its ring on the ground (the ellipse the sim checks): a faint crimson wash, a dashed rim creeping round;
        // while it drinks the wash throbs darker and specks of light run in from the rim to it
        if (!(s.freezeT > 0)) for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.dead || e.trait != "leech" || e.under) continue;
          var Tr = CONFIG.elite.traits["leech"]; var cx = X(e.x); var cy = Y(e.y); var R = Tr.r * PPU; var ry = R * Tr.flat;
          if (cx < -R || cy < -ry || cx > W + R || cy > H + ry) continue;
          var on = e.sipIn ? 1 : 0; var pulse = 0.5 + Sin(s.t * (on != 0 ? 9 : 2.4) + e.phase) * 0.5;
          l.fillStyle = ("rgba(200,30,70," + ((0.09 + on * (0.06 + pulse * 0.06)).toFixed(3)) + ")"); l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.fill();
          l.setLineDash(new double[] { 3, 5 }); l.lineDashOffset = s.t * 6;
          l.strokeStyle = ("rgba(40,6,18," + ((0.35 + on * 0.15).toFixed(3)) + ")"); l.lineWidth = 3;
          l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = ("rgba(255,96,128," + ((0.45 + on * 0.4).toFixed(3)) + ")"); l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.stroke();
          l.setLineDash(new double[] {  });
          if (on != 0) for (int i = 0; i < 10; i++) {
            var q = (s.t * 0.9 + i * 0.41 + e.phase) % 1; var an = (double)i / 10 * PI * 2 + e.phase; var d = 1 - q * 0.85;
            l.fillStyle = ("rgba(255,150,170," + ((0.8 * (1 - q)).toFixed(3)) + ")");
            l.fillRect(Round(cx + Cos(an) * R * d), Round(cy + Sin(an) * ry * d), 1, 1);
          }
        }

        // Вязкая элита: the circle where time runs thick (the circle the sim checks): an amber haze, a slow dashed rim, twelve
        // hour marks round it and one bright mote creeping round like a second hand; specks of dust hang still in it
        if (!(s.freezeT > 0)) for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.dead || e.trait != "viscous" || e.under) continue;
          var Tr = CONFIG.elite.traits["viscous"]; var cx = X(e.x); var cy = Y(e.y); var R = Tr.r * PPU;
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          var pulse = 0.5 + Sin(s.t * 1.3 + e.phase) * 0.5;
          l.fillStyle = ("rgba(255,214,130," + ((0.09 + pulse * 0.04).toFixed(3)) + ")"); l.beginPath(); l.arc(cx, cy, R, 0, PI * 2); l.fill();
          l.setLineDash(new double[] { 4, 6 }); l.lineDashOffset = -s.t * 2;
          l.strokeStyle = "rgba(50,30,10,0.35)"; l.lineWidth = 3; l.beginPath(); l.arc(cx, cy, R, 0, PI * 2); l.stroke();
          l.strokeStyle = ("rgba(255,226,150," + ((0.45 + pulse * 0.2).toFixed(3)) + ")"); l.lineWidth = 1; l.beginPath(); l.arc(cx, cy, R, 0, PI * 2); l.stroke();
          l.setLineDash(new double[] {  });
          for (int i = 0; i < 12; i++) {   // the hour marks, the quarters bigger
            var a = (double)i / 12 * PI * 2; var big = i % 3 == 0; double mx = Round(cx + Cos(a) * (R - 3)); double my = Round(cy + Sin(a) * (R - 3));
            l.fillStyle = big ? "#ffe29a" : "rgba(255,226,150,0.6)";
            if (big) l.fillRect(mx - 1, my - 1, 2, 2); else l.fillRect(mx, my, 1, 1);
          }
          var sa = s.t * 0.6 + e.phase;   // the second hand: a bright mote creeping round, a short fading tail behind it
          for (int j = 4; j >= 0; j--) {
            var a = sa - j * 0.07;
            l.fillStyle = T(j) ? ("rgba(255,240,200," + ((0.5 - j * 0.1).toFixed(2)) + ")") : "#fff6d8";
            l.fillRect(Round(cx + Cos(a) * R) - (T(j) ? 0 : 1), Round(cy + Sin(a) * R) - (T(j) ? 0 : 1), T(j) ? 1 : 2, T(j) ? 1 : 2);
          }
          for (int i = 0; i < 9; i++) {   // dust hanging in the thick air, barely drifting
            var q = hash(i, Floor(e.phase * 97)); var a = q * PI * 2 + s.t * 0.05; var d = R * (0.3 + hash(Floor(e.phase * 97), i) * 0.6);
            l.fillStyle = ("rgba(255,236,190," + ((0.35 + 0.25 * Sin(s.t * 0.8 + i)).toFixed(3)) + ")");
            l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d + Sin(s.t * 0.4 + i) * 2), 1, 1);
          }
        }

        // smouldering patches left by fire beetles: scorched ground, flickering embers, small flames
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "ember") continue;
          var cx = X(z.x); var cy = Y(z.y); var R = z.r * PPU;
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          l.globalAlpha = Max(0, Min(1, z.t / 0.2, (z.life - z.t) / 0.6));
          if (z.trail) {   // Огненная саламандра's track: a glowing coal that catches after 0.3 s into one small flame
            l.fillStyle = "rgba(28,10,8,0.45)"; l.beginPath(); l.ellipse(cx, cy, R * 0.8, R * 0.48, 0, 0, PI * 2); l.fill();
            l.fillStyle = z.t < 0.3 ? "#ffa030" : "#ffe890"; l.fillRect(Round(cx) - 1, Round(cy), 2, 1);
            if (z.t >= 0.3) spr("flame", Floor(s.t * 10 + z.seed * 7), cx + (z.seed - 0.5) * 3, cy - 3);
            l.globalAlpha = 1;
            continue;
          }
          l.fillStyle = "rgba(28,10,8,0.55)"; l.beginPath(); l.ellipse(cx, cy, R, R * 0.6, 0, 0, PI * 2); l.fill();
          l.fillStyle = "rgba(232,80,26,0.32)"; l.beginPath(); l.ellipse(cx, cy, R * 0.72, R * 0.42, 0, 0, PI * 2); l.fill();
          var rng = makeRng(Floor(z.seed * 1e6) + Floor(s.t * 10));
          for (int k = 0; k < 7; k++) {
            var a = rng() * 6.283; double d = Sqrt(rng()) * R * 0.85;
            l.fillStyle = T(k % 3) ? "#ffa030" : "#ffe890";
            l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.6), 1, 1);
          }
          for (int k = 0; k < 3; k++) {
            var a = z.seed * 6.283 + k * 2.1;
            spr("flame", Floor(s.t * 10 + k), cx + Cos(a) * R * 0.45, cy + Sin(a) * R * 0.25 - 3);
          }
          l.globalAlpha = 1;
        }

        // Солнцелов: the scorched trail the spot of sunlight leaves on the sand; a glint where the light will fall while he
        // lifts the lens; then the spot itself: a warm halo, a bright pool, a white-hot heart, a rim of heat running round it
        // (white and red, blinking, once it has the hero's feet) and smoke curling up off the heart
        for (var (l_f, i_f) = (s.fx, 0); i_f < l_f.Count; i_f++) { var f = l_f[i_f];
          if (f.type != "sunscorch") continue;
          var cx = X(f.x); var cy = Y(f.y); var R = f.r * PPU;
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          pxEllipse(l, cx, cy, R, R * 0.6, "rgba(64,30,10," + (0.2 * (1 - f.t / f.life)).toFixed(3) + ")", f.seed);
        }
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.dead || e.state != "lift" || ENEMIES[e.type].lens == null) continue;
          var L = ENEMIES[e.type].lens; var fy = h.y + CONFIG.bog.foot; var ux = e.x - h.x; var uy = e.y - fy; var ul = Or(Hypot(ux, uy), 1); var o = Min(L.start, ul * 0.5);
          var cx = X(h.x + ux / ul * o); var cy = Y(fy + uy / ul * o); var k = 1 - e.stateT / L.set;
          if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
          l.globalCompositeOperation = "lighter";
          glow(cx, cy, 4 + 10 * k, "rgba(255,200,90,A)", 0.2 + 0.4 * k);
          l.globalCompositeOperation = "source-over";
          if (T(Floor(s.t * 14) % 2)) { l.fillStyle = "#fff4c8"; l.fillRect(Round(cx) - 1, Round(cy), 3, 1); l.fillRect(Round(cx), Round(cy) - 1, 1, 3); }
        }
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "sun") continue;
          var cx = X(z.x); var cy = Y(z.y); var R = z.r * PPU; var sq = ENEMIES[z.by].lens.sq;
          if (cx < -R - 6 || cy < -R - 6 || cx > W + R + 6 || cy > H + R + 6) continue;
          var fade = z.@out >= 0 ? Max(0, 1 - (z.t - z.@out) / 0.35) : Min(1, z.t / 0.15); var fl = Floor(s.t * 12 + z.from) % 2;
          l.globalCompositeOperation = "lighter";
          pxEllipse(l, cx, cy, R + 4, (R + 4) * sq, "rgba(255,130,30," + (0.16 * fade).toFixed(3) + ")");
          pxEllipse(l, cx, cy, R, R * sq, "rgba(255,186,70," + (0.3 * fade).toFixed(3) + ")");
          pxEllipse(l, cx, cy, R * 0.62, R * 0.62 * sq, "rgba(255,232,150," + (0.36 * fade).toFixed(3) + ")");
          pxEllipse(l, cx + (T(fl) ? 1 : 0), cy, R * 0.28 + 1, (R * 0.28 + 1) * sq, "rgba(255,255,236," + (0.75 * fade).toFixed(3) + ")");
          l.globalCompositeOperation = "source-over";
          var hot = z.inT > 0 && z.@out < 0;
          for (int i = 0; i < 14; i++) {   // the rim of heat
            var a = (double)i / 14 * PI * 2 + s.t * 1.6;
            l.fillStyle = hot ? (T(Floor(s.t * 16) % 2) ? "#fff4d8" : "#ff4a2a") : T(i % 2) ? "rgba(255,220,130,0.85)" : "rgba(255,150,50,0.7)";
            l.globalAlpha = fade;
            l.fillRect(Round(cx + Cos(a) * R), Round(cy + Sin(a) * R * sq), hot ? 2 : 1, 1);
          }
          for (int i = 0; i < 3; i++) {   // smoke off the heart
            var q = (s.t * 0.9 + (double)i / 3 + z.from * 0.13) % 1;
            l.globalAlpha = fade * (1 - q) * 0.7;
            l.fillStyle = q < 0.3 ? "#8a7a68" : "#5e544a";
            l.fillRect(Round(cx + Sin(q * 5 + i * 2) * 2 + (i - 1) * 2), Round(cy - 2 - q * 16), q < 0.5 ? 1 : 2, 1);
          }
          l.globalAlpha = 1;
        }
        // Горнодув: the fan of ash his jet will sweep glows as he pumps the bellows; as the jet sweeps it, the part behind it
        // lies scorched and the part ahead still glows
        void fanFill(double cx, double cy, double r0, double r1, double a0, double a1, string col)
        {
          l.fillStyle = col; l.beginPath(); l.arc(cx, cy, r1, Min(a0, a1), Max(a0, a1)); l.arc(cx, cy, r0, Max(a0, a1), Min(a0, a1), true); l.closePath(); l.fill();
        }
        foreach (var e in s.enemies) {
          if (e.dead || e.state != "pump" || ENEMIES[e.type].jet == null) continue;
          var J = ENEMIES[e.type].jet; var cx = X(e.x); var cy = Y(e.y); var L = J.len * PPU; var k = 1 - e.stateT / J.set;
          if (cx < -L || cy < -L || cx > W + L || cy > H + L) continue;
          fanFill(cx, cy, J.start * PPU, L, e.jetA - J.arc / 2, e.jetA + J.arc / 2, "rgba(255,120,40," + (0.06 + 0.12 * k).toFixed(3) + ")");
        }
        foreach (var z in s.hazards) {
          if (z.dead || z.kind != "jet") continue;
          var J = ENEMIES[z.by].jet; var cx = X(z.x); var cy = Y(z.y); var L = J.len * PPU; var a2 = z.a0 + z.dir * J.arc;
          if (cx < -L || cy < -L || cx > W + L || cy > H + L) continue;
          fanFill(cx, cy, J.start * PPU, L, z.a0, z.a, "rgba(40,14,6,0.22)");
          fanFill(cx, cy, J.start * PPU, L, z.a, a2, "rgba(255,120,40,0.16)");
        }
        // Водомерка: rings run out on the water from the tips of its legs at each push of the oars (brighter on the mire),
        // and a few pale dots ahead of it show the line it skates along
        foreach (var f in s.fx) {
          if (f.type != "skate") continue;
          double cx = X(f.x), cy = Y(f.y), k = f.t / f.life, fl = f.dx < 0 ? -1 : 1;
          if (cx < -30 || cy < -30 || cx > W + 30 || cy > H + 30) continue;
          l.fillStyle = f.wet ? "rgba(200,236,222," + (0.6 * (1 - k)).toFixed(3) + ")" : "rgba(176,186,150," + (0.45 * (1 - k)).toFixed(3) + ")";
          double rx = 1 + 4.5 * k, ry = rx * 0.55, n = Max(8, Round(rx * 5));
          foreach (var (ox, oy) in SKATE_TIPS) {
            double tx = cx + ox * fl, ty = cy + 0.5 + oy;
            for (var i = 0; i < n; i++) { var a = i / n * PI * 2; l.fillRect(Round(tx + Cos(a) * rx), Round(ty + Sin(a) * ry), 1, 1); }
          }
        }
        foreach (var e in s.enemies) {
          if (e.dead || double.IsNaN(e.sdx) || ENEMIES[e.type].skate == null) continue;
          double cx = X(e.x), cy = Y(e.y);
          if (cx < -40 || cy < -40 || cx > W + 40 || cy > H + 40) continue;
          for (var i = 0; i < 3; i++) {
            l.fillStyle = "rgba(214,230,206," + JsNum.ToString(SKATE_DOTS[i]) + ")";
            l.fillRect(Round(X(e.x + e.sdx * (14 + i * 7))), Round(Y(e.y + e.sdy * (14 + i * 7))), 1, 1);
          }
        }
        // Снежный барс: its pawprints in the snow as it prowls (two dents a step, fading), and while it crouches, claw marks
        // running out along the lane it will spring down
        foreach (var f in s.fx) {
          if (f.type != "leopardpaw") continue;
          double cx = X(f.x), cy = Y(f.y);
          if (cx < -10 || cy < -10 || cx > W + 10 || cy > H + 10) continue;
          double k = f.t / f.life, px = Round(cx), py = Round(cy);
          l.fillStyle = "rgba(44,54,92," + (0.6 * (1 - k)).toFixed(3) + ")";
          l.fillRect(px - 1, py, 3, 2); l.fillRect(px + Round(f.dx * 3) - 1, py + Round(f.dy * 3) - 1, 1, 1); l.fillRect(px + Round(f.dx * 3) + 1, py + Round(f.dy * 3) - 1, 1, 1);
        }
        // Саранча: the lane a dark heap is about to fly down, a warm band on the ground with chevrons running along it
        if (s.plague != null && !(s.freezeT > 0)) plagueLane(s, X, Y);
        if (T(s.snakeN) && !s.over) snakeGround(s, X, Y);   // Золотой полоз
        if (T(s.kubarN) && !s.over) kubarGround(s, X, Y);   // Кубарь
        if (s.grdSeq > 0 && !s.over) grdGround(s, X, Y);   // Городки
        if (T(s.rshSeq) && !s.over) rshWing(s, X, Y);   // Решето
        if (T(s.sklSeq) && !s.over) sklGround(s, X, Y);   // Скалка
        if (!s.over) uhvGround(s, X, Y);   // Ухват
        if (!s.over) bowGround(s, X, Y);   // Тугой лук
        if (s.domLaid > 0 && !s.over) dominoGround(s, X, Y);   // Каменное домино
        if (T(s.clackN)) clackGround(s, X, Y);   // Игрушечник
        if (s.goat != null) goatGround(s, X, Y);   // Коза-дереза
        if (s.bayun != null) bynGround(s, X, Y);   // Кот учёный
        if (s.pave != null) pavGround(s, X, Y);   // Китоврас
        if (s.kol != null) kolGround(s, X, Y);   // Колобок
        if (s.rod != null) rodGround(s, X, Y);   // Удочка
        if (s.div != null) divGround(s, X, Y);   // Птичница
        if (s.scp != null) scpGround(s, X, Y);   // Пострел
        if (s.lsh != null) lshGround(s, X, Y);   // Леший
        if (s.crk != null) crkGround(s, X, Y);   // Горшеня
        if (T(s.combN)) combGround(s, X, Y);   // Гребень Яги
        if (s.clew != null) clewGround(s, X, Y);   // Клубок-путеводник
        if (s.mitten != null) mitGround(s, X, Y);   // Рукавичка
        if (T(s.seaN)) seaGround(s, X, Y);   // Море в бутылке
        if (s.uzd != null) uzdGround(s, X, Y);   // Уздечка
        if (s.zhm != null) zhmGround(s, X, Y);   // Платок для жмурок
        if (s.mol != null) molGround(s, X, Y);   // Молодильное яблоко
        if (s.pyt != null) pytGround(s, X, Y);   // Неразменный пятак
        if (T(s.luchN) && !s.over) luchGround(s, X, Y);   // Лучина
        if (s.beads.Count > 0) beadGround(s, X, Y);   // Стеклянные бусы
        if (T(s.gusN) && !s.over) gusliGround(s, X, Y);   // Гусли-самогуды
        foreach (var k in s.laps) lapGround(s, k, X, Y);   // Элита с лаптой
        if (T(s.blnN)) foreach (var e in s.enemies) if (T(e.blnSt) && !e.dead) blnGround(s, e, X, Y);   // Надутая элита
        if (T(s.mntN)) foreach (var e in s.enemies) if (e.trait == "mantle" && !e.mntOff && !e.dead && !e.under) mntGround(s, e, X, Y);   // Элита в мантии
        if (s.mntT > 0 && h.fly == null && !s.over) mntCloth(s.mntP, X, Y, Round(CONFIG.bog.foot * PPU), 7, CONFIG.elite.traits["mantle"].half * PPU, s.mntT < 1.5 && Floor(s.t * 8) % 2 != 0 ? 0 : s.mntT / CONFIG.elite.traits["mantle"].wear);
        foreach (var G in s.thbs) thbGround(s, G, X, Y);   // Элита-напёрсточница
        if (T(s.brsN)) brsGround(s, X, Y);   // Элита-рисовальщица
        if (T(s.wepN)) wepGround(s, X, Y);   // Элита-несмеяна
        if (s.gspL.Count > 0) gspGround(s, X, Y);   // Элита-сплетница
        if (s.phoC.Count > 0) phoGround(s, X, Y);   // Элита-светописец
        if (T(s.skpN)) foreach (var e in s.enemies) if (T(e.skpSt) && !e.dead) skpGround(s, e, X, Y);   // Элита со скакалкой
        if (T(s.stlN)) foreach (var e in s.enemies) if (T(e.stlSt) && !e.dead) stlGround(s, e, X, Y);   // Элита на ходулях
        foreach (var k in s.doors) doorGround(s, k, X, Y);   // Элита-привратница
        foreach (var k in s.husks) huskGround(s, k, X, Y);   // Элита-матрёшка
        if (s.vanka != null) vankaGround(s, s.vanka, X, Y);   // Ванька-встанька
        if (T(s.vankaN)) foreach (var f in s.fx) if (f.type == "vankathump") vankaThumpFx(f, X, Y); else if (f.type == "vankaslap") vankaSlapFx(f, X, Y);
        if (T(s.soloN)) { soloGround(s, X, Y); foreach (var f in s.fx) if (f.type == "solokick") soloKickFx(f, X, Y); }   // Гусляр
        if (s.leagueN > 0) leagueGround(s, X, Y);   // Сапоги-скороходы
        if (s.turnip != null) turnipGround(s, X, Y);   // Репка
        if (s.clothN > 0) clothGround(s, X, Y);   // Скатерть-самобранка
        if (s.fernN > 0) fernGround(s, X, Y);   // Цвет папоротника
        if (s.salRows.Count > 0) saluteGround(s, X, Y);   // Потешные огни: the cord, the rings where sparks come down
        if (s.sword != null && !s.over) swordLane(s, s.sword, X, Y);   // Меч-кладенец: where it will fly
        // Шальной ковёр: where one is about to set its riders down
        foreach (var e in s.enemies) if (e.state == "land" && !e.dead && T(ENEMIES[e.type].rides)) rugMark(s, e, ENEMIES[e.type].rides, X, Y);
        // Седая волчица: once the pack crouches, paw prints run out from each wolf to the spot they have their eyes on, and a
        // ring closes on it
        foreach (var e in s.enemies) {
          if (e.dead || !e.howlSet || s.freezeT > 0) continue;
          var K = ENEMIES[e.type].howl; double k = Min(1, 1 - e.stateT / K.@lock), cx = Round(X(e.howlX)), cy = Round(Y(e.howlY + CONFIG.bog.foot));
          var fixd = e.stateT <= K.fix; double rx = fixd ? 13 : 13 + e.stateT / K.@lock * 16;
          foreach (var (dy, col) in new[] { (1.0, "rgba(24,30,58,0.7)"), (0.0, fixd ? "#ff5a50" : "rgba(255,150,130,0.75)") }) {   // it closes while it follows him, and burns red once it stands still
            l.strokeStyle = col; l.lineWidth = fixd ? 2 : 1; l.beginPath(); l.ellipse(cx, cy + dy, rx, rx * 0.5, 0, 0, PI * 2); l.stroke();
          }
          foreach (var o in s.enemies) {
            if (o.dead || o.den != e.id || o.state != "ringset") continue;
            double fy = o.y + o.r * 0.8, dx = e.howlX - o.x, dy = e.howlY + CONFIG.bog.foot - fy, D = Or(Hypot(dx, dy), 1), ux = dx / D, uy = dy / D;
            int i = 0;
            for (double r = 8; r < 8 + (D - 12) * k; r += 5) {   // left, right, left: a pad and two toes each
              double g = i++ % 2 != 0 ? 1.6 : -1.6, x = Round(X(o.x + ux * r - uy * g)), y = Round(Y(fy + uy * r + ux * g));
              l.fillStyle = "rgba(38,48,92,0.8)";
              l.fillRect(x - 1, y, 3, 2); l.fillRect(x + Round(ux * 3) - 1, y + Round(uy * 3) - 1, 1, 1); l.fillRect(x + Round(ux * 3) + 1, y + Round(uy * 3) - 1, 1, 1);
            }
          }
        }
        // Слепыш: while one hears him, the hero's steps ring out on the ground round his feet
        foreach (var f in s.fx) {
          if (f.type != "molestep") continue;
          double k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
          foreach (var (r0, a0) in new[] { (5.0, 0.95), (2.0, 0.55) }) {   // two rings, the inner one fainter
            double rx = r0 + k * 13;
            l.strokeStyle = "rgba(24,16,20," + (0.6 * a0 * (1 - k)).toFixed(3) + ")"; l.lineWidth = 2;
            l.beginPath(); l.ellipse(cx, cy + 1, rx, rx * 0.4, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "rgba(255,226,206," + (a0 * (1 - k)).toFixed(3) + ")"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, rx, rx * 0.4, 0, 0, PI * 2); l.stroke();
          }
        }
        foreach (var e in s.enemies) {
          if (e.dead || e.state != "crouch" || ENEMIES[e.type].prowl == null) continue;
          var P = ENEMIES[e.type].prowl; double k = Min(1, 1 - e.stateT / P.crouch), L = e.leapL * k, fy = e.y + e.r * 0.8;
          if (s.freezeT > 0) continue;
          for (double r = 9; r < L; r += 7) {
            double q = r / P.far, x = X(e.x + e.cdx * r), y = Y(fy + e.cdy * r);
            if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
            l.fillStyle = "rgba(48,60,104," + (0.85 - 0.45 * q).toFixed(3) + ")";
            for (double o = -2; o <= 2; o += 2) l.fillRect(Round(x - e.cdy * o), Round(y + e.cdx * o), 2, 1);   // three claw scratches
          }
        }
        // Цапля: rings spread on the water round a heron standing in her pool; drawing back her neck she marks the line of
        // her strike on the water, a row of pale dashes running out to its reach
        foreach (var e in s.enemies) {
          if (e.dead || !T(e.state) || e.state == "fly" || ENEMIES[e.type].jab == null) continue;
          var J = ENEMIES[e.type].jab; double fy = e.y + e.r * 0.8, cx = X(e.x), cy = Y(fy);
          if (cx < -80 || cy < -80 || cx > W + 80 || cy > H + 80) continue;
          for (int i = 0; i < 2; i++) {
            double q = (s.t * 0.7 + i / 2.0 + e.phase) % 1, rx = 4 + q * 9;
            l.strokeStyle = "rgba(200,222,212," + (0.45 * (1 - q)).toFixed(3) + ")"; l.lineWidth = 1;
            l.beginPath(); l.ellipse(Round(cx), Round(cy), rx, rx * 0.4, 0, 0, PI * 2); l.stroke();
          }
          if (e.state != "aim") continue;
          double k = Min(1, 1 - e.stateT / J.tell), L = J.reach * (0.35 + 0.65 * k);
          foreach (var (dy, col) in new[] { (1.0, "rgba(14,20,14," + (0.3 + 0.4 * k).toFixed(3) + ")"), (0.0, "rgba(255,240,170," + (0.5 + 0.5 * k).toFixed(3) + ")") }) {   // dark under, pale over
            l.fillStyle = col;
            for (double r = 6; r < L; r += 5) l.fillRect(Round(X(e.x + e.cdx * r)) - 1, Round(Y(fy + e.cdy * r)) + dy, 3, 1);
          }
        }
        // Частокол: fresh earth thrown up round each stake as it bursts out of the ground (a ring of clods running out and a
        // dark scar that stays while it stands)
        foreach (var k in s.stakes) {
          if (k.dead || k.t < 0) continue;
          double cx = X(k.x), cy = Y(k.y);
          if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
          double fade = Max(0, Min(1, (k.life - k.t) / Sim.STAKE.sink));
          l.globalAlpha = 0.5 * fade; pxEllipse(l, Round(cx), Round(cy) + 1, 5, 2, "#1a120a"); l.globalAlpha = 1;
          if (k.t < 0.3) {
            double q = k.t / 0.3, R = 3 + q * 7;
            l.fillStyle = "rgba(92,70,44," + (0.8 * (1 - q)).toFixed(3) + ")";
            for (var i = 0; i < 7; i++) { var a = i * 0.9 + k.seed * 6; l.fillRect(Round(cx + Cos(a) * R), Round(cy + 1 + Sin(a) * R * 0.45 - Sin(q * PI) * 3), 1 + (i & 1), 1); }
          }
        }

        if (s.stare != null) drawStare(s, X, Y, false);   // «Око сумрака»
        if (s.chmP.Count > 0) chmGround(s, X, Y);   // «Пропасть за спиной»
        if (s.cuf != null) cufGround(s, X, Y);   // «Цу-е-фа»
        if (s.hdg != null) hdgGround(s, X, Y);   // «Живая изгородь»
        if (s.pnk != null) pnkGround(s, X, Y);   // «Займи пенёк»
        if (T(s.wrmId)) wrmGround(s, X, Y);   // «Холодно — горячо»
        if (T(s.kntN)) kntGround(s, X, Y);   // «Кто кого перетянет»
        if (s.vlt != null) vltGround(s, X, Y);   // «Чехарда»
        if (s.spud != null || s.spudBits.Count > 0) spudGround(s, X, Y);   // «Горячая картошка»
        if (s.apart != null && s.apart.st == "out" && !s.over) apartGround(s, X, Y);   // «Душа нараспашку»
        if (s.grief != null && s.grief.st != "neck" && s.grief.st != "spin" && !s.over && s.gild == null) griefRope(s, X, Y);   // «Горе верёвочкой»
        if (T(s.oddN) || Sim.oddOn(s)) oddGround(s, X, Y);   // «Чёт и нечет»: the board
        if (s.giant != null) giantGround(s, X, Y);   // «Спящий великан»
        if (s.belt != null) beltGround(s, X, Y);   // «Дырявый пояс»
        // Место силы: a golden circle on the ground: a warm wash, two rings with runes turning slowly between them, motes rising
        // inside; it comes down as a shaft of light, blinks the last `warn` s and fades; brighter while the hero stands in it
        if (s.place != null) {
          var p = s.place; var P = CONFIG.omen.place; double R = P.r * PPU, ry = R * P.flat, cx = X(p.x), cy = Y(p.y);
          if (cx > -R - 12 && cy > -ry - 40 && cx < W + R + 12 && cy < H + ry + 16) {
            double grow = Max(0.05, Min(1, p.t / 0.6)), fade = Max(0, Min(1, (P.life - p.t) / 0.5));
            bool blink = p.t > P.life - P.warn && Floor(p.t * 6) % 2 == 1, on = s.placeIn; double k = grow * fade * (blink ? 0.55 : 1);
            l.globalAlpha = (on ? 0.2 : 0.12) * k; l.fillStyle = "#ffe08a"; l.beginPath(); l.ellipse(cx, cy, R * grow, ry * grow, 0, 0, PI * 2); l.fill();
            l.strokeStyle = on ? "#fff2b0" : "#f0c050"; l.lineWidth = 1;
            l.globalAlpha = 0.85 * k; l.beginPath(); l.ellipse(cx, cy, R * grow, ry * grow, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 0.5 * k; l.beginPath(); l.ellipse(cx, cy, R * grow * 0.78, ry * grow * 0.78, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = k; l.fillStyle = on ? "#ffffff" : "#ffe9a0";
            for (int i = 0; i < 8; i++) {   // the runes: little crosses between the rings
              double a = i / 8.0 * PI * 2 + s.t * 0.4, mx = Round(cx + Cos(a) * R * grow * 0.89), my = Round(cy + Sin(a) * ry * grow * 0.89);
              l.fillRect(mx, my - 1, 1, 3); l.fillRect(mx - 1, my, 3, 1);
            }
            for (int i = 0; i < 6; i++) {   // motes drifting up inside
              double q = (s.t * 0.6 + i / 6.0 + p.seed) % 1, a = i * 2.4 + p.seed * 6, rr = 0.25 + (i * 37 % 10) / 14.0;
              l.globalAlpha = k * (1 - q) * (on ? 1 : 0.7); l.fillStyle = q < 0.4 ? "#fff6c8" : "#ffd060";
              l.fillRect(Round(cx + Cos(a) * R * rr * 0.9), Round(cy + Sin(a) * ry * rr * 0.9 - q * 22), 1, q < 0.3 ? 2 : 1);
            }
            if (p.t < 0.8) {   // it comes down as a shaft of light
              double b = 1 - p.t / 0.8;
              l.globalCompositeOperation = "lighter"; l.globalAlpha = 0.5 * b; l.fillStyle = "#ffe9a0";
              l.fillRect(Round(cx - R * 0.5 * b - 2), 0, Round(R * b + 4), Max(0, Round(cy))); l.globalCompositeOperation = "source-over";
            }
            l.globalAlpha = 1;
          }
        }

        // Элита-метательница: a red ring where the thrown foe will come down, filling in as it nears, blinking at the end
        for (var (l_a, i_a) = (s.enemies, 0); i_a < l_a.Count; i_a++) { var a = l_a[i_a];
          if (a.dead || a.hurl == null) continue;
          var Tr = CONFIG.elite.traits["hurler"]; var Q = a.hurl; double R = Tr.r * PPU, ry = R * Tr.flat, cx = X(Q.x1), cy = Y(Q.y1);
          if (cx < -R - 4 || cy < -ry - 4 || cx > W + R + 4 || cy > H + ry + 4) continue;
          double p = Min(1, ((Q.ph == "air" ? Tr.lift : 0) + Q.t) / (Tr.lift + Tr.air)); bool late = Q.ph == "air" && Q.t > Tr.air * 0.6 && Floor(s.t * 16) % 2 == 1;
          l.globalAlpha = (0.1 + 0.16 * p) * (late ? 1.6 : 1); l.fillStyle = "#ff5a40"; l.beginPath(); l.ellipse(cx, cy, R * p, ry * p, 0, 0, PI * 2); l.fill();
          l.globalAlpha = late ? 1 : 0.55 + 0.35 * p; l.strokeStyle = "#ff5a40"; l.lineWidth = 1;
          l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.stroke();
          l.globalAlpha = 0.8; l.fillStyle = "#ffd0b0";   // a cross at the heart of it
          l.fillRect(Round(cx) - 2, Round(cy), 5, 1); l.fillRect(Round(cx), Round(cy) - 1, 1, 3);
          l.globalAlpha = 1;
        }

        // Волчий капкан: a set trap lies open on the ground, a glint running over its teeth now and then, fading as it rusts
        // away; a sprung one stands shut round its foe's feet, and opens and fades once the foe is free.
        // «Забытые капканы»: the old ones are rust-brown (frames 2–3), come up out of the ground and lie till sprung; spent, they lie shut and fade
        if (s.traps.Count > 0) {
          var C = CONFIG.hero.trap; var S = CONFIG.snares;
          foreach (var k in s.traps) {
            if (k.dead) continue;
            double cx = X(k.x), cy = Y(k.y);
            if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
            double a = k.wild ? (k.armed ? Min(1, k.t / S.rise) : T(k.open) ? Max(0, 1 - (s.t - k.open) / S.open) : 1)
              : k.armed ? Min(1, Min((C.life - k.t) / 1.5, k.t / 0.15)) : T(k.open) ? Max(0, 1 - (s.t - k.open) / C.open) : 1;
            l.globalAlpha = 0.35 * a; pxEllipse(l, Round(cx), Round(cy) + 2, 7, 2, "#0e0a08"); l.globalAlpha = 1;
            bool open = k.armed || (T(k.open) && !k.wild);   // an old one, once sprung, lies shut while it fades
            spr("trap", (open ? 0 : 1) + (k.wild ? 2 : 0), cx, cy - (open ? 0 : 2), false, false, a);
            double gp = k.wild ? 2.2 : 1.6, gt = (k.t + k.seed * 3) % gp;
            if (k.armed && gt < 0.12) { l.globalAlpha = a; l.fillStyle = k.wild ? "#ffe2b8" : "#ffffff"; l.fillRect(Round(cx) - 4 + Floor(gt / 0.12 * 8), Round(cy) - 3, 1, 1); l.globalAlpha = 1; }
          }
        }

        // Пороховая ночь: a charge left where a foe fell, its fuse fizzing; the ring it will burst in reddens as the fuse
        // burns down, and the charge blinks faster at the end (the ring's edge is drawn again over the crowd, below)
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "powder") continue;
          var cx = X(z.x); var cy = Y(z.y); var R = z.r * PPU; double k = Min(1, z.t / z.life);
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          if (z.sap && !z.lit) {   // a goblin's charge, set and smouldering: no ring of fire yet, only an ember on its fuse
            var em = Floor(s.t * 1.6 + z.x * 0.1) % 2 == 0;
            glow(cx, cy - 2, 9, "rgba(255,120,50,A)", em ? 0.22 : 0.12);   // a warm halo so the black charge shows on dark rock
            pxEllipse(l, cx, cy + 2, 4, 1.5, "rgba(10,4,14,0.45)");
            l.fillStyle = "#2a2230"; l.fillRect(cx - 3, cy - 4, 6, 5); l.fillRect(cx - 2, cy - 5, 4, 7);
            l.fillStyle = "#6a5a74"; l.fillRect(cx - 2, cy - 3, 1, 2); l.fillRect(cx - 1, cy - 5, 2, 1);   // a dull shine on its top
            l.fillStyle = "#8a6a4a"; l.fillRect(cx + 1, cy - 7, 1, 2);
            l.fillStyle = em ? "#ffb060" : "#c0482a"; l.fillRect(cx + 1, cy - 8, 1, 1);
            glow(cx + 1, cy - 8, 4, "rgba(255,110,40,A)", em ? 0.45 : 0.25);
            continue;
          }
          l.fillStyle = ("rgba(255," + JsNum.ToString((Round(150 - 90 * k))) + ",50," + ((0.1 + 0.22 * k).toFixed(3)) + ")");
          l.beginPath(); l.ellipse(cx, cy, R * (0.4 + 0.6 * k), R * 0.62 * (0.4 + 0.6 * k), 0, 0, PI * 2); l.fill();
          var lit = Floor(s.t * (8 + 22 * k)) % 2 == 0;
          pxEllipse(l, cx, cy + 2, 4, 1.5, "rgba(10,4,14,0.45)");   // its shadow
          l.fillStyle = "#2a2230"; l.fillRect(cx - 3, cy - 4, 6, 5); l.fillRect(cx - 2, cy - 5, 4, 7);   // a round black charge
          l.fillStyle = lit ? "#ff5a3a" : "#5a4a62"; l.fillRect(cx - 2, cy - 3, 1, 2);   // its glint blinks red as time runs out
          l.fillStyle = "#8a6a4a"; l.fillRect(cx + 1, cy - 7, 1, 2);   // the fuse
          l.fillStyle = lit ? "#ffffff" : "#ffd36a"; l.fillRect(cx + 1 + (lit ? 1 : 0), cy - 8 - (lit ? 1 : 0), 1, 1);   // and its spark
          glow(cx + 1, cy - 8, 5, "rgba(255,190,80,A)", 0.5);
        }

        stepDeaths(s, fdt);
        drawMarks(X, Y, s);
        foreach (var m in s.helms) if (m.st == "lie") helmLie(s, m, X, Y);   // Шлем латника: the fallen knight's plates and helmet
        // Свечница: a foe her pin felled lies as a pool of wax with a candle stub burning in the middle: the pool runs out
        // over the first beat, the stub burns down, and at the end the flame goes out in a wisp and the wax sinks away
        foreach (var p in s.stubs) stubGround(s, p, X(p.x), Y(p.y));
        foreach (var p in s.leaves) leafGround(s, p, X(p.x), Y(p.y));   // Метельщица's smouldering leaves
        drawQuakes(X, Y, s);

        // thorn thickets grow on the ground, under everyone
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
          if (p.kind != "thorn") continue;
          var cx = X(p.x); var cy = Y(p.y); var R = p.r * PPU;
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          var k = 1 - p.life / p.maxLife; var fr = k < 0.12 ? 0 : k > 0.85 ? 2 : 1;
          l.globalAlpha = k > 0.85 ? Max(0, (1 - k) / 0.15) : 1;
          l.fillStyle = "rgba(30,16,10,0.3)";
          l.beginPath(); l.ellipse(cx, cy + 2, R, R * 0.6, 0, 0, PI * 2); l.fill();
          var n = 1 + Floor(p.r / 9);
          for (int i = 0; i < n; i++) {
            var a = p.seed * 6.283 + i / n * 6.283; var d = i == 0 ? 0 : R * 0.5;
            spr("thorns", fr, cx + Cos(a) * d, cy + Sin(a) * d * 0.55 - 2, i % 2 == 1);
          }
          l.globalAlpha = 1;
        }

        // Сумеречный омут: a dark pool opens on the ground, a pale violet rim round it; arms of dusk wind into its middle and
        // motes spiral down them. In its last moments it shrinks a little and its rim flares: it is about to burst.
        // The Бездна's pools are blacker, ringed in magenta, with stars glinting deep inside
        for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (WEAPONS[w.id].kind == "well" && T(w.wells) && !s.over) for (var (l_p, i_p) = (w.wells, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
          var cx = X(p.x); var cy = Y(p.y) + 3; var deep = !!T(w.st.gems);
          double open = Min(1, p.t / WELL.open); var left = p.life - p.t; var end = left < 0.35 ? 1 - left / 0.35 : 0;
          double R = Max(2, p.R * PPU * (1 - Pow(1 - open, 3)) * (1 - 0.15 * end)); double ry = 0.62;
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          var rim = deep ? "232,110,255" : "178,130,255";
          for (int i = 0; i < 3; i++) {   // the pool, darker toward its middle
            var r = R * (1 - i * 0.28);
            l.fillStyle = deep ? ("rgba(8,0,22," + JsNum.ToString((0.34 + i * 0.16)) + ")") : ("rgba(26,10,52," + JsNum.ToString((0.26 + i * 0.13)) + ")");
            l.beginPath(); l.ellipse(cx, cy, r, r * ry, 0, 0, PI * 2); l.fill();
          }
          l.lineWidth = 1;
          for (int i = 0; i < 3; i++) {   // arms of dusk winding in, turning the way the pool turns
            var a0 = (double)i / 3 * PI * 2 + p.t * 2.6 * p.spin;
            l.strokeStyle = ("rgba(" + (rim) + "," + JsNum.ToString((0.5 * open)) + ")");
            l.beginPath();
            for (int j = 0; j <= 10; j++) {
              var q = (double)j / 10; var r = R * (0.95 - 0.8 * q); var a = a0 + q * 2.2 * p.spin;
              var x = cx + Cos(a) * r; var y = cy + Sin(a) * r * ry;
              if (T(j)) l.lineTo(x, y); else l.moveTo(x, y);
            }
            l.stroke();
          }
          for (int i = 0; i < 7; i++) {   // motes sinking down the arms
            var q = (p.t * 0.9 + (double)i / 7) % 1; var a = i * 2.4 + q * 3 * p.spin + p.t * 1.5 * p.spin; var r = R * (1 - q);
            l.fillStyle = T(i % 3) ? ("rgba(220,200,255," + JsNum.ToString(((1 - q) * open)) + ")") : ("rgba(255,255,255," + JsNum.ToString(((1 - q) * open)) + ")");
            l.fillRect(Round(cx + Cos(a) * r), Round(cy + Sin(a) * r * ry), 1, 1);
          }
          if (deep) for (int i = 0; i < 5; i++) {   // the Бездна: stars far down in it
            var tw = 0.5 + 0.5 * Sin(s.t * 5 + i * 1.9); var a = i * 1.3 + 0.4; var r = R * 0.3 * ((i * 0.37) % 1 + 0.2);
            l.fillStyle = ("rgba(255,240,255," + JsNum.ToString(((0.3 + 0.7 * tw) * open)) + ")");
            l.fillRect(Round(cx + Cos(a) * r), Round(cy + Sin(a) * r * ry), 1, 1);
          }
          l.globalCompositeOperation = "lighter";
          glow(cx, cy, R * 0.9, ("rgba(" + (rim) + ",A)"), (0.1 + 0.35 * end) * open);
          l.globalCompositeOperation = "source-over";
          l.strokeStyle = ("rgba(" + (rim) + "," + JsNum.ToString(((0.65 + 0.35 * end) * open)) + ")"); l.lineWidth = end > 0 ? 2 : 1.5;
          l.beginPath(); l.ellipse(cx, cy, R, R * ry, 0, 0, PI * 2); l.stroke();
        } }

        }
        static void drawMarks2(Game s)
        {
        // Серебряная нить: silver pegs in the ground, a thread strung between their heads at knee height, a faint shadow of
        // it on the ground under it, a glint running along it; a peg just thrown flies there in a low arc. A thread that rings
        // shivers (fx 'twang', over the foes). Поющая сеть: pale gold threads, every peg tied to every other one
        for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (WEAPONS[w.id].kind == "thread" && T(w.pegs) && !s.over) {
          var evo = !!T(w.st.web); var col = evo ? "255,226,150" : "222,236,255"; double HEAD = 5;
          l.lineWidth = 1;
          foreach (var (a, b) in threadLinks(w, w.st, s.stats.area)) {
            var ax = X(a.x); var ay = Y(a.y); var bx = X(b.x); var by = Y(b.y);
            if (Max(ax, bx) < -4 || Min(ax, bx) > W + 4 || Max(ay, by) < -4 || Min(ay, by) > H + 12) continue;
            double fade = Min(1, a.life / 0.4, b.life / 0.4); var rang = (w.tw.TryGetValue(JsNum.ToString(a.n) + ":" + JsNum.ToString(b.n), out var twAt) ? Nz(twAt, -1e9) : -1e9) > s.t;
            l.strokeStyle = ("rgba(20,16,32," + ((0.24 * fade).toFixed(2)) + ")");
            l.beginPath(); l.moveTo(ax + 0.5, ay + 2.5); l.lineTo(bx + 0.5, by + 2.5); l.stroke();   // its shadow on the ground
            var on = (rang ? 0.45 : 0.8 + 0.15 * Sin(s.t * 3 + a.n)) * fade;
            l.strokeStyle = ("rgba(" + (col) + "," + ((on * 0.3).toFixed(2)) + ")"); l.lineWidth = T(s.stats.threadW) ? 5 : 3;   // a soft sheen round it (wider for Пряха)
            l.beginPath(); l.moveTo(ax + 0.5, ay - HEAD + 0.5); l.lineTo(bx + 0.5, by - HEAD + 0.5); l.stroke();
            l.strokeStyle = ("rgba(" + (col) + "," + (on.toFixed(2)) + ")"); l.lineWidth = 1;
            l.beginPath(); l.moveTo(ax + 0.5, ay - HEAD + 0.5); l.lineTo(bx + 0.5, by - HEAD + 0.5); l.stroke();
            var q = (s.t * 0.7 + a.n * 0.37 + b.n * 0.11) % 1;   // a glint running along it
            l.fillStyle = ("rgba(255,255,255," + ((0.9 * fade).toFixed(2)) + ")");
            l.fillRect(Round(ax + (bx - ax) * q), Round(ay - HEAD + (by - ay) * q), 1, 1);
          }
          for (var (l_p, i_p) = (w.pegs, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
            double k = Min(1, p.age / THREAD.rise); var cx = X(p.x); var cy = Y(p.y);
            if (cx < -10 || cy < -16 || cx > W + 10 || cy > H + 16) continue;
            double fade = Min(1, p.life / 0.4);
            if (k < 1) {   // in flight: from the hero's hand out to its spot, a low arc, turning over; its shadow slides under it
              (double, double) at(double q) => (X(p.x0 + (p.x - p.x0) * q), Y(p.y0 + (p.y - p.y0) * q) - Sin(q * PI) * 14);
              var (x, y) = at(k); var gy = Y(p.y0 + 6 + (p.y - p.y0 - 6) * k);
              pxEllipse(l, x, gy + 2, 2.5, 1, "rgba(20,16,32,0.35)");
              for (int j = 1; j <= 4; j++) {   // a silver streak behind it along the arc
                var q = k - j * 0.08; if (q <= 0) break;
                var (tx, ty) = at(q);
                l.fillStyle = ("rgba(" + (col) + "," + ((0.75 - j * 0.15).toFixed(2)) + ")"); l.fillRect(Round(tx), Round(ty) - 7, j < 3 ? 2 : 1, 1);
              }
              spr(evo ? "pegGold" : "peg", 0, x, y - 3.5);
              continue;
            }
            pxEllipse(l, cx, cy + 2, 3, 1, "rgba(40,30,24,0.45)");   // the earth it went into
            l.globalCompositeOperation = "lighter";   // its ring glints; brighter as it bites
            glow(cx, cy - 8, p.age < THREAD.rise + 0.15 ? 9 : 5, ("rgba(" + (col) + ",A)"), (p.age < THREAD.rise + 0.15 ? 0.7 : 0.22 + 0.08 * Sin(s.t * 4 + p.n)) * fade);
            l.globalCompositeOperation = "source-over";
            spr(evo ? "pegGold" : "peg", 0, cx, cy - 3.5 + Round((1 - fade) * 4), false, false, fade);
          }
        } }

        // Звёздная поступь: a trail of twinkling stars on the ground behind the hero, the hurting area a faint pool under each
        // (pale blue; violet-white, wider and denser for the Млечный путь); they flare up on landing and dim out at the end
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
          if (p.kind != "star" || p.life <= 0) continue;
          var cx = X(p.x); var cy = Y(p.y);
          if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
          var age = p.maxLife - p.life; double a = Min(1, p.life / 0.6); var tw = 0.5 + 0.5 * Sin(s.t * 9 + p.seed * 40);
          l.globalCompositeOperation = "lighter";
          glow(cx, cy, p.R * PPU * 0.9, p.gold ? "rgba(170,120,255,A)" : "rgba(110,180,255,A)", a * (0.26 + (age < 0.15 ? 0.3 : 0)));
          l.globalCompositeOperation = "source-over";
          var k = (age < 0.12 ? 4 : tw > 0.7 ? 3 : 2) + (p.gold ? 1 : 0); double ox = Round((p.seed - 0.5) * p.R * PPU * 0.8); double x = Round(cx + ox); double y = Round(cy);
          l.globalAlpha = a;
          l.fillStyle = p.gold ? "#c9a2ff" : "#8fd0ff";
          l.fillRect(x - k, y, 2 * k + 1, 1); l.fillRect(x, y - k, 1, 2 * k + 1);
          l.fillStyle = "#ffffff"; l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3);   // a white heart to the star
          if (p.gold) { var x2 = Round(cx - ox * 0.7); var y2 = y + (p.seed > 0.5 ? 3 : -3); l.fillStyle = tw > 0.5 ? "#ffffff" : "#e3d2ff"; l.fillRect(x2, y2, 1, 1); }   // the river is thicker with stars
          l.globalAlpha = 1;
        }

        // runes traced on the ground: drawn in over a moment (dim until armed), then they glow and pulse
        for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
          if (p.kind != "rune") continue;
          var cx = X(p.x); var cy = Y(p.y);
          if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
          double inK = Min(1, (p.maxLife - p.life) / 0.25); double @out = Min(1, p.life / 0.8); var armed = p.arm <= 0;
          var blink = p.life < 2 ? 0.55 + 0.45 * Cos(p.life * 18) : 1;   // about to fade: it flickers
          var a = inK * @out * blink; var pulse = 0.5 + 0.5 * Sin(s.t * 5 + p.seed * 9); var lit = p.fuse > 0;   // lit: a foe stepped on it
          l.globalCompositeOperation = "lighter";
          glow(cx, cy, (p.gold ? 16 : 13) * (lit ? 1.4 : 1), p.gold ? "rgba(255,196,80,A)" : "rgba(160,100,255,A)",
            a * (lit ? 0.6 + 0.3 * Sin(s.t * 60) : armed ? 0.22 + 0.12 * pulse + (p.flash > 0 ? 0.4 : 0) : 0.08));
          l.globalCompositeOperation = "source-over";
          spr(p.gold ? "sigilMark" : "runeMark", armed ? 1 + Floor(s.t * 8 + p.seed * 3) % 3 : 0, cx, cy, false, false, a);
          if (armed && p.lured > 0 && !lit) {   // Манящая руна: rings drawing in towards the glyph while it beckons someone
            var R = RUNE.lure.r * s.stats.area * (1 + (Or(s.stats.runeLure, 0))) * PPU;
            l.strokeStyle = p.gold ? "#ffd27a" : "#b48cff"; l.lineWidth = 1;
            var q = (s.t * 0.9 + p.seed) % 1; var r = R * (1 - q) * 0.7 + 6;
            l.globalAlpha = a * 0.4 * Sin(PI * q);
            l.beginPath(); l.ellipse(cx, cy + 1, r, r * 0.5, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1;
          }
        }
        // ...and a beckoned foe trails motes of rune light that drift ahead of it, towards the rune
        {
          var lures = new List<LureSpot>(s.projectiles.FindAll(p => p.lured > 0 && p.life > 0 && (p.kind == "idol" || (p.kind == "rune" && p.arm <= 0 && p.charges > 0 && !(p.fuse > 0)))));
          if (T(s.mirage) && s.mirage.lured > 0) lures.Add(s.mirage);   // Морок: lilac haze towards the double
          if (T(lures.Count)) for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.sleep) continue;
            var p = lureOf(s, e, ENEMIES[e.type], lures);
            if (!T(p)) continue;
            var ex = X(e.x); var ey = Y(e.y);
            if (ex < -20 || ey < -20 || ex > W + 20 || ey > H + 20) continue;
            var px = X(p.x); var py = Y(p.y); var ph = Or(e.phase, 0);
            var ps = p as Shot; l.fillStyle = p == s.mirage ? (T(Floor(ph * 10) % 2) ? "#f3d8ff" : "#d39cff") : ps.kind == "idol" ? (ps.gold ? "#ffd54a" : "#ff9a4a") : ps.gold ? "#ffd27a" : "#c9a8ff";   // a beckoning idol: embers
            for (int k = 0; k < 3; k++) {
              var q = (s.t * 1.4 + (double)k / 3 + ph) % 1;
              l.globalAlpha = 0.8 * Sin(PI * q);
              l.fillRect(Round(ex + (px - ex) * q * 0.8), Round(ey + (py - ey) * q * 0.8 - 2), 2, 2);
            }
          }
          l.globalAlpha = 1;
        }

        // a guardian winding up a slam: the ring it will strike fills from the middle
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.state != "slam") continue;
          var S = ENEMIES[e.type].slam; var k = 1 - e.stateT / S.windup; var R = S.r * PPU; var cx = X(e.x); var cy = Y(e.y) + 6;
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          l.fillStyle = ("rgba(255,70,50," + ((0.1 + 0.14 * k).toFixed(3)) + ")");
          l.beginPath(); l.ellipse(cx, cy, R * k, R * k * 0.7, 0, 0, PI * 2); l.fill();
          l.strokeStyle = ("rgba(255,90,70," + ((0.35 + 0.5 * k).toFixed(3)) + ")"); l.lineWidth = 2;
          l.setLineDash(new double[] { 5, 4 }); l.lineDashOffset = -s.t * 20;
          l.beginPath(); l.ellipse(cx, cy, R, R * 0.7, 0, 0, PI * 2); l.stroke();
          l.setLineDash(new double[] {  });
        }

        // Каторжник whirling his ball: a red ring on the ground where it will fly (faint while he winds up), a band as wide
        // as the ball, and a marker under the ball itself running round it
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          var K = ENEMIES[e.type].chainBall;
          if (!T(K) || (e.state != "wind" && e.state != "whirl")) continue;
          var R = K.R * PPU; var cx = X(e.x); var cy = Y(e.y) + 13;
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          var spin = e.state == "whirl"; var k = spin ? 1 : Min(1, 1 - e.stateT / K.wind);
          l.strokeStyle = ("rgba(255,70,50," + ((0.06 + 0.12 * k).toFixed(3)) + ")"); l.lineWidth = Round(K.ball * 2 * PPU);
          l.beginPath(); l.ellipse(cx, cy, R, R * K.sq, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = ("rgba(255,90,70," + ((0.3 + 0.55 * k).toFixed(3)) + ")"); l.lineWidth = spin ? 2 : 1;
          l.setLineDash(new double[] { 5, 4 }); l.lineDashOffset = -s.t * 30 * (Or(e.whirlDir, 1));
          l.beginPath(); l.ellipse(cx, cy, R, R * K.sq, 0, 0, PI * 2); l.stroke();
          l.setLineDash(new double[] {  });
        }

        for (int i_e = 0; i_e < s.enemies.Count; i_e++) { var e = s.enemies[i_e]; if (!e.dead && T(ENEMIES[e.type].rank) && T(e.state)) castleLane(s, e, X, Y); }   // Каменная тура: the squares of her slide
        for (int i_e = 0; i_e < s.enemies.Count; i_e++) { var e = s.enemies[i_e]; if (!e.dead && T(ENEMIES[e.type].stove) && T(e.state)) stoveGround(s, e, X, Y); }   // Печь-погорелица: the draught
        if (s.stoveAir.Count > 0) stoveAirDraw(s, X, Y, true);
        if (s.jins.Count > 0) jinGround(s, X, Y);   // Джинн: where his palms will meet
        if (s.flxWraths > 0) foreach (var e in s.enemies) if (!e.dead && e.state == "flxup") flxSlice(s, e, X, Y);   // Полудница: where her sickle will come down
        if (s.knives.Count > 0) vlkGround(s, X, Y);   // Волкодлак: the knife's way, the prints before a spring
        for (int i_e = 0; i_e < s.enemies.Count; i_e++) { var e = s.enemies[i_e]; if (!e.dead && T(ENEMIES[e.type].mime) && T(e.state)) mimeLineOn(s, e, X, Y); }   // Передразница: the line between them
        if (s.hosSeen > 0) hosGround(s, X, Y);   // Костяной пожарный
        if (s.mumSeen > 0) mumGround(s, X, Y);   // Мумия-размотайка
        if (s.ermR.Count > 0) ermGround(s, X, Y);   // Горностай-фигурист
        if (s.rakH.Count > 0) rakGround(s, X, Y);   // Рак-свистун
        if (s.lacs.Count > 0) lacGround(s, X, Y);   // Кружевница: where her puppets will come down
        if (s.lods.Count > 0) lodGround(s, X, Y);   // Железняк: the iron on the floor, the lanes it will fly along

        // the Dusk Lord fading into the dark: a pool of shadow gathers where he will step out, beside the hero
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.state != "fade" || !T(ENEMIES[e.type].lord)) continue;
          var St = ENEMIES[e.type].lord.step; var k = 1 - e.stateT / St.fade;
          var cx = X(h.x + Cos(e.stepA) * St.dist); var cy = Y(h.y + Sin(e.stepA) * St.dist) + 10; var R = (8 + 14 * k) * PPU / 1.7;
          l.globalCompositeOperation = "lighter"; glow(cx, cy - 4, R + 10, "rgba(150,90,230,A)", 0.15 + 0.2 * k); l.globalCompositeOperation = "source-over";
          l.fillStyle = ("rgba(20,6,40," + ((0.25 + 0.45 * k).toFixed(3)) + ")");
          l.beginPath(); l.ellipse(cx, cy, R, R * 0.5, 0, 0, PI * 2); l.fill();
          l.strokeStyle = ("rgba(197,140,255," + ((0.3 + 0.6 * k).toFixed(3)) + ")"); l.lineWidth = 2;
          l.setLineDash(new double[] { 3, 3 }); l.lineDashOffset = s.t * 18;
          l.beginPath(); l.ellipse(cx, cy, R + 3, (R + 3) * 0.5, 0, 0, PI * 2); l.stroke();
          l.setLineDash(new double[] {  });
        }

        // the Dusk Lord aiming a rush: his lane reddens and chevrons run along it toward the far end
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.state != "aim" || !T(ENEMIES[e.type].lord)) continue;
          var Rr = ENEMIES[e.type].lord.rush; var k = 1 - e.stateT / Rr.windup; var half = (e.r + h.r) * PPU; var len = Rr.len * PPU;
          l.save(); l.translate(X(e.x), Y(e.y) + 6); l.rotate(Atan2(e.cdy, e.cdx));
          l.fillStyle = ("rgba(255,50,90," + ((0.08 + 0.18 * k).toFixed(3)) + ")");
          l.fillRect(0, -half, len * Min(1, 0.35 + k * 1.3), half * 2);
          l.strokeStyle = ("rgba(255,90,120," + ((0.35 + 0.5 * k).toFixed(3)) + ")"); l.lineWidth = 2;
          l.setLineDash(new double[] { 6, 4 }); l.lineDashOffset = -s.t * 30;
          l.beginPath(); l.moveTo(0, -half); l.lineTo(len, -half); l.moveTo(0, half); l.lineTo(len, half); l.stroke();
          l.setLineDash(new double[] {  });
          l.fillStyle = ("rgba(255,150,170," + ((0.3 + 0.5 * k).toFixed(3)) + ")");
          double step = 16; var sh = (s.t * 60) % step;
          for (double x = sh; x < len - 6; x += step) {   // chevrons: two little steps of pixels pointing along the lane
            for (int j = 0; j < 5; j++) { l.fillRect(Round(x - j), -j - 1, 2, 2); l.fillRect(Round(x - j), j - 1, 2, 2); }
          }
          l.restore();
        }

        // Пустынный гриф hanging over its dive: a lane of shadowed sand from under it through where the hero is heading,
        // darker as the dive draws near, sand-coloured chevrons running along it
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.dead || e.state != "aim" || !T(ENEMIES[e.type].dive)) continue;
          var V = ENEMIES[e.type].dive; var k = 1 - e.stateT / V.aim; var half = (e.r + h.r) * PPU; var len = e.diveLen * PPU;
          l.save(); l.translate(X(e.x), Y(e.y) + 6); l.rotate(Atan2(e.cdy, e.cdx));
          l.fillStyle = ("rgba(60,24,10," + ((0.1 + 0.22 * k).toFixed(3)) + ")");
          l.fillRect(0, -half, len * Min(1, 0.3 + k * 1.4), half * 2);
          l.strokeStyle = ("rgba(255,170,80," + ((0.35 + 0.5 * k).toFixed(3)) + ")"); l.lineWidth = 2;
          l.setLineDash(new double[] { 5, 4 }); l.lineDashOffset = -s.t * 30;
          l.beginPath(); l.moveTo(0, -half); l.lineTo(len, -half); l.moveTo(0, half); l.lineTo(len, half); l.stroke();
          l.setLineDash(new double[] {  });
          l.fillStyle = ("rgba(255,220,150," + ((0.3 + 0.5 * k).toFixed(3)) + ")");
          double step = 14; var sh = (s.t * 50) % step;
          for (double x = sh; x < len - 6; x += step) for (int j = 0; j < 4; j++) { l.fillRect(Round(x - j), -j - 1, 2, 2); l.fillRect(Round(x - j), j - 1, 2, 2); }
          l.restore();
        }

        // Мёртвый дозорный: his lantern throws a cone of warm light on the ground ahead, brighter as his eye fills on the hero,
        // red while he blows his horn; shuttered for a while after a call
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          var Wt = e.dead ? null : ENEMIES[e.type].watch;
          if (Wt == null || e.restT > 0 || e.state == "leave" || !T(e.state) || s.freezeT > 0) continue;
          var cx = X(e.x) + e.cdx * 4; var cy = Y(e.y) + 6; var len = Wt.len * PPU;
          if (cx < -len || cy < -len || cx > W + len || cy > H + len) continue;
          var k = e.state == "horn" ? 1 : Min(1, (Or(e.eye, 0)) / Wt.spot); double a0 = Atan2(e.cdy, e.cdx);
          var rgb = e.state == "horn" ? "255,90,60" : k > 0.6 ? "255,170,90" : "255,214,120";
          var g = l.createRadialGradient(cx, cy, 2, cx, cy, len);
          g.addColorStop(0, ("rgba(" + (rgb) + "," + ((0.2 + 0.2 * k).toFixed(3)) + ")")); g.addColorStop(0.75, ("rgba(" + (rgb) + "," + ((0.1 + 0.12 * k).toFixed(3)) + ")")); g.addColorStop(1, ("rgba(" + (rgb) + ",0)"));
          l.globalCompositeOperation = "lighter"; l.fillStyle = g;
          l.beginPath(); l.moveTo(cx, cy); l.arc(cx, cy, len, a0 - Wt.cone, a0 + Wt.cone); l.closePath(); l.fill();
          l.globalCompositeOperation = "source-over";
          l.strokeStyle = ("rgba(" + (rgb) + "," + ((0.3 + 0.5 * k).toFixed(3)) + ")"); l.lineWidth = 1;   // its edges, so the light reads on pale stone
          l.setLineDash(new double[] { 3, 3 }); l.lineDashOffset = -s.t * 12;
          l.beginPath();
          foreach (var sg in new double[] { -1, 1 }) { l.moveTo(cx, cy); l.lineTo(cx + Cos(a0 + sg * Wt.cone) * len, cy + Sin(a0 + sg * Wt.cone) * len); }
          l.stroke(); l.setLineDash(new double[] {  });
        }

        // Поющий лик: waking, the arc its song will sweep shows on the sand (and where the ray starts); singing, a golden ray turns
        // through it, rings of sound running out along it; the part already swept is safe again and no longer shown
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          var F = e.dead ? null : ENEMIES[e.type].song;
          if (F == null || (e.state != "wake" && e.state != "sing") || s.freezeT > 0) continue;
          var cx = X(e.x); var cy = Y(e.y) + 4; var len = F.len * PPU;
          if (cx < -len || cy < -len || cx > W + len || cy > H + len) continue;
          var end = e.ang0 + e.spin * F.sweep; var wake = e.state == "wake"; var k = wake ? 1 - e.stateT / F.wake : 1;
          double lo = Min(e.ang, end); double hi = Max(e.ang, end);
          l.fillStyle = ("rgba(140,60,10," + ((0.06 + 0.1 * k).toFixed(3)) + ")");   // what is still to come: shaded, so it reads on pale sand
          l.beginPath(); l.moveTo(cx, cy); l.arc(cx, cy, len, lo, hi); l.closePath(); l.fill();
          l.strokeStyle = ("rgba(150,60,10," + ((0.45 + 0.35 * k).toFixed(3)) + ")"); l.lineWidth = 1.5;
          l.setLineDash(new double[] { 3, 3 }); l.lineDashOffset = -s.t * 10 * e.spin;
          l.beginPath(); l.arc(cx, cy, len, lo, hi); l.moveTo(cx, cy); l.lineTo(cx + Cos(end) * len, cy + Sin(end) * len); l.stroke(); l.setLineDash(new double[] {  });
          if (wake) {   // where the song will begin: a line that brightens as it wakes (dark under it, so pale sand does not swallow it)
            l.strokeStyle = "rgba(90,40,8,0.5)"; l.lineWidth = 4;
            l.beginPath(); l.moveTo(cx, cy); l.lineTo(cx + Cos(e.ang) * len, cy + Sin(e.ang) * len); l.stroke();
            l.strokeStyle = ("rgba(255,240,170," + ((0.3 + 0.6 * k * (0.75 + 0.25 * Sin(s.t * 24))).toFixed(3)) + ")"); l.lineWidth = 2;
            l.beginPath(); l.moveTo(cx, cy); l.lineTo(cx + Cos(e.ang) * len, cy + Sin(e.ang) * len); l.stroke();
            continue;
          }
          var g = l.createRadialGradient(cx, cy, 2, cx, cy, len);   // the ray itself
          g.addColorStop(0, "rgba(255,230,140,0.55)"); g.addColorStop(0.8, "rgba(255,200,90,0.3)"); g.addColorStop(1, "rgba(255,190,80,0)");
          l.globalCompositeOperation = "lighter"; l.fillStyle = g;
          l.beginPath(); l.moveTo(cx, cy); l.arc(cx, cy, len, e.ang - F.w, e.ang + F.w); l.closePath(); l.fill();
          l.strokeStyle = "rgba(255,240,180,0.55)"; l.lineWidth = 2;   // rings of sound running out along it
          for (int i = 0; i < 4; i++) {
            var r = (s.t * 120 + i * len / 4) % len;
            l.beginPath(); l.arc(cx, cy, r, e.ang - F.w * 0.9, e.ang + F.w * 0.9); l.stroke();
          }
          l.globalCompositeOperation = "source-over";
        }

        // Пепельный червь about to burst out: the ash darkens under the mark, cracks run out from it and glow hotter
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.dead || e.state != "warn" || !T(ENEMIES[e.type].burrow)) continue;
          var B = ENEMIES[e.type].burrow; var k = 1 - e.stateT / B.warn; var R = B.r * PPU; double cx = Round(X(e.wx)); double cy = Round(Y(e.wy)) + 6;
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          l.fillStyle = ("rgba(30,12,6," + ((0.2 + 0.35 * k).toFixed(3)) + ")");
          l.beginPath(); l.ellipse(cx, cy, R * (0.5 + 0.5 * k), R * (0.5 + 0.5 * k) * 0.55, 0, 0, PI * 2); l.fill();
          l.globalCompositeOperation = "lighter"; glow(cx, cy, R * 0.8, "rgba(255,110,30,A)", 0.12 + 0.35 * k * (0.8 + Sin(s.t * 30) * 0.2)); l.globalCompositeOperation = "source-over";
          l.fillStyle = k > 0.7 ? "#ffe890" : "#ff7a24";
          for (int i = 0; i < 7; i++) {   // jagged cracks growing outward
            var a = (double)i / 7 * PI * 2 + e.id; var len = R * Min(1, 0.3 + k);
            var px = cx; var py = cy;
            for (int j = 0; j < len; j += 2) {
              px += Cos(a + Sin(j * 0.7 + i) * 0.6) * 2; py += Sin(a + Sin(j * 0.7 + i) * 0.6) * 1.1;
              l.fillRect(Round(px), Round(py), 1, 1);
            }
          }
        }

        // Костяной жрец calling up the dead: green runes turn on the ground where they will climb out, then it opens
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.dead || e.state != "raise" || !T(e.runes)) continue;
          var k = 1 - e.stateT / ENEMIES[e.type].raise.windup; double rr = Round(9 - 2 * k);
          for (var (l_r, i_r) = (e.runes, 0); i_r < l_r.Count; i_r++) { var r = l_r[i_r];
            double cx = Round(X(r.x)); double cy = Round(Y(r.y)) + 6;
            if (cx < -20 || cy < -20 || cx > W + 20 || cy > H + 20) continue;
            l.globalCompositeOperation = "lighter"; glow(cx, cy, 10 + k * 6, "rgba(120,255,110,A)", 0.15 + 0.3 * k); l.globalCompositeOperation = "source-over";
            if (k > 0.55) { l.fillStyle = ("rgba(24,16,14," + (((k - 0.55) * 1.8).toFixed(3)) + ")"); l.beginPath(); l.ellipse(cx, cy, 6 * k, 3 * k, 0, 0, PI * 2); l.fill(); }
            var c = ("rgba(160,255,130," + ((0.35 + 0.55 * k).toFixed(3)) + ")");
            l.strokeStyle = c; l.lineWidth = 1;
            l.beginPath(); l.ellipse(cx, cy, rr, rr * 0.5, 0, 0, PI * 2); l.stroke();
            l.fillStyle = c;
            for (int i = 0; i < 4; i++) {   // four glyphs creeping round the ring
              var a = s.t * 1.6 + i * PI / 2;
              l.fillRect(Round(cx + Cos(a) * rr) - 1, Round(cy + Sin(a) * rr * 0.5) - 1, 2, 2);
            }
          }
        }

        }
        static void drawMarks3(Game s)
        {
        // Корнехват's roots: root tips break the soil in a ring where the hero stood, then the roots shoot up and sink back
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "roots") continue;
          var R = z.r * PPU; var cx = X(z.x); var cy = Y(z.y);
          if (cx < -R - 20 || cy < -R - 30 || cx > W + R + 20 || cy > H + R + 20) continue;
          double k = Min(1, z.t / z.warn); var up = z.t >= z.warn ? (z.t - z.warn) / (z.life - z.warn) : -1;
          var fade = up < 0 ? 1 : Max(0, 1 - Max(0, up - 0.5) * 2);
          l.globalAlpha = fade;
          l.fillStyle = ("rgba(40,24,12," + ((0.16 + 0.3 * k).toFixed(3)) + ")");
          l.beginPath(); l.ellipse(cx, cy, R, R * 0.6, 0, 0, PI * 2); l.fill();
          if (up < 0) {   // the warning: a ring of tips pushing up, the soil cracking towards the middle
            l.strokeStyle = ("rgba(214,160,96," + ((0.25 + 0.55 * k).toFixed(3)) + ")"); l.lineWidth = 1;
            l.setLineDash(new double[] { 3, 3 }); l.lineDashOffset = -s.t * 10;
            l.beginPath(); l.ellipse(cx, cy, R, R * 0.6, 0, 0, PI * 2); l.stroke();
            l.setLineDash(new double[] {  });
            for (int i = 0; i < 12; i++) {
              var a = (double)i / 12 * 6.283 + z.seed * 3; double tip = Round(1 + k * 3 + ((i * 5) % 3) * k); double bx = Round(cx + Cos(a) * R); double by = Round(cy + Sin(a) * R * 0.6);
              l.fillStyle = "#40261a"; l.fillRect(bx, by - tip, 2, tip);
              l.fillStyle = "#8c6040"; l.fillRect(bx, by - tip, 1, tip);
              if (i % 3 == 0) { l.fillStyle = "#5a4630"; l.fillRect(bx + (T(i % 2) ? 2 : -2), by + 1, 2, 1); }
            }
          } else rootArches(z, cx, cy, R, up, false);   // sprung: the far roots arch up behind whoever stands there
          l.globalAlpha = 1;
        }
        // Каменный страж's cracks: the split runs out from the blow, its lip glowing while the roots are still to come; behind
        // the front the roots burst up along it, lean this way and that, and sink back
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "rootline") continue;
          double STEP = 6; double crack = Min(z.len, z.t * z.speed); double n = Floor(crack / STEP);
          var ox = X(z.x); var oy = Y(z.y); var ex = X(z.x + z.dx * crack); var ey = Y(z.y + z.dy * crack);
          if (Max(ox, ex) < -20 || Min(ox, ex) > W + 20 || Max(oy, ey) < -10 || Min(oy, ey) > H + 30 || n < 1) continue;
          var nx = -z.dy; var ny = z.dx;
          (double, double) pt(double j)
          {
            var d = j * STEP; var w = T(j) ? Sin(j * 2.3 + z.seed * 17) * 1.4 : 0;
            return (Round(X(z.x + z.dx * d + nx * w)), Round(Y(z.y + z.dy * d + ny * w)));
          }
          l.globalAlpha = Max(0, Min(1, (z.life - z.t) / 0.35));
          var lit = z.t < z.warn + z.len / z.speed ? 0.35 + 0.35 * Abs(Sin(s.t * 9)) : 0.2;
          foreach (var (ink, lw, dy) in new (string, double, double)[] { ("#1a1008", 3, 0), (("rgba(214,160,96," + (lit.toFixed(3)) + ")"), 1, 1.5) }) {
            l.strokeStyle = ink; l.lineWidth = lw; l.beginPath();
            for (int j = 0; j <= n; j++) { var (x, y) = pt(j); if (T(j)) l.lineTo(x, y + dy); else l.moveTo(x, y + dy); }
            l.stroke();
          }
          for (int j = 1; j <= n; j++) {
            var u = (z.t - z.warn - j * STEP / z.speed) / z.up;
            if (u <= 0 || u >= 1) continue;
            var (bx, by) = pt(j); double hgt = Round(Sin(PI * Min(1, u * 1.4)) * (12 + (j % 3) * 4)); var lean = (T(j % 2) ? 1 : -1) * hgt * 0.3;
            if (u < 0.25) { l.fillStyle = "#5a4630"; l.fillRect(bx - 3, by - 1, 2, 1); l.fillRect(bx + 2, by - 2, 2, 1); }   // soil thrown up
            foreach (var (pass, col) in new (double pass, string col)[] { (1, "#1a1008"), (0, null) }) for (int k = 0; k < hgt; k++) {
              var q = k / Max(1, hgt); double x = Round(bx + lean * q * q); var y = by - k; var w = q < 0.3 ? 4 : q < 0.6 ? 3 : q < 0.85 ? 2 : 1;
              l.fillStyle = col ?? (q < 0.4 ? "#40261a" : q < 0.75 ? "#64402a" : "#8c6040");
              l.fillRect(x - 1 - pass, y - pass, w + pass * 2, 1 + pass);
            }
            if (j % 4 == 0 && hgt > 6) { l.fillStyle = "#3a8a48"; l.fillRect(Round(bx + lean * 0.3) + 2, by - Round(hgt * 0.55), 2, 1); }   // a leaf on a root
          }
          l.globalAlpha = 1;
        }

        // Кикимора: puddles of thrown mire, and where a clump in flight will come down the ground darkens under a closing ring
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z]; if (!z.dead && z.kind == "muck") muckPuddle(s, z, X, Y); }
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "muckball") continue;
          double k = Min(1, z.t / z.life); var R = z.r * PPU * 1.3; var cx = X(z.x); var cy = Y(z.y);
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          pxEllipse(l, cx, cy, R * (0.3 + 0.7 * k), R * (0.3 + 0.7 * k) * 0.62, ("rgba(30,24,10," + ((0.2 + 0.35 * k).toFixed(3)) + ")"));
        }

        // Бобр-запрудник: under a standing dam a band of packed mud and sticks joins its stakes; while a beaver slaps his
        // tail, the stakes-to-be show as pale rings on the mire with a dashed line through them, firmer as they are about to rise
        if (T(s.mounds.Count)) damGround(s, X, Y);
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (!e.dead && e.state == "slap" && T(e.dam)) damShadow(s, e, X, Y); }

        // Белка-шишкомёт: the ground darkens where a pine cone will come down, more as it nears
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "cone") continue;
          double k = Min(1, z.t / z.life); var R = z.r * PPU; var cx = X(z.x); var cy = Y(z.y);
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          pxEllipse(l, cx, cy, R * (0.3 + 0.7 * k), R * (0.3 + 0.7 * k) * 0.62, ("rgba(34,22,8," + ((0.16 + 0.3 * k).toFixed(3)) + ")"));
        }

        // Репейная элита: burrs lying where they fell
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z]; if (!z.dead && z.kind == "burr" && z.lay) drawBurr(s, z, X, Y); }

        // Глыба стража: the ground darkens where the boulder will come down, more as it nears
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "boulder") continue;
          double k = Min(1, z.t / z.life); var R = z.r * PPU; var cx = X(z.x); var cy = Y(z.y);
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          pxEllipse(l, cx, cy, R * (0.3 + 0.7 * k), R * (0.3 + 0.7 * k) * 0.62, ("rgba(24,16,10," + ((0.2 + 0.38 * k).toFixed(3)) + ")"));
        }

        // Огненный дождь: where a stone will land the ground darkens and a ring tightens to the mark
        for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
          if (z.dead || z.kind != "meteor") continue;
          double k = Min(1, z.t / z.life); var R = z.r * PPU; var cx = X(z.x); var cy = Y(z.y);
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          l.fillStyle = ("rgba(30,8,4," + ((0.18 + 0.34 * k).toFixed(3)) + ")");
          l.beginPath(); l.ellipse(cx, cy, R * (0.35 + 0.65 * k), R * (0.35 + 0.65 * k) * 0.62, 0, 0, PI * 2); l.fill();
          l.strokeStyle = ("rgba(255," + JsNum.ToString((Round(150 - 80 * k))) + ",40," + ((0.4 + 0.5 * k).toFixed(3)) + ")"); l.lineWidth = 2;
          l.setLineDash(new double[] { 4, 3 }); l.lineDashOffset = s.t * 24;
          l.beginPath(); l.ellipse(cx, cy, R, R * 0.62, 0, 0, PI * 2); l.stroke();
          l.setLineDash(new double[] {  });
        }

        // Обвал: the floor darkens under the cracking roof, cracks run out from the middle, the shadow of the heap-to-be
        // spreads and the rim blinks faster and faster until the rock comes down
        if (T(s.cave)) {
          var c = s.cave; var C = CONFIG.cavein; double k = Min(1, c.t / c.life); var R = c.r * PPU; var ry = R * C.squash; var cx = X(c.x); var cy = Y(c.y);
          if (cx > -R && cy > -ry && cx < W + R && cy < H + ry) {
            l.fillStyle = ("rgba(8,4,16," + ((0.22 + 0.36 * k).toFixed(3)) + ")");
            l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.fill();
            var mr = C.mound.r * PPU * (0.3 + 0.7 * k);
            l.fillStyle = ("rgba(0,0,0," + ((0.3 * k).toFixed(3)) + ")");
            l.beginPath(); l.ellipse(cx, cy, mr, mr * C.squash, 0, 0, PI * 2); l.fill();
            l.fillStyle = "#05030a";
            for (int i = 0; i < 8; i++) {   // jagged cracks, longer as the roof gives way
              var a = (double)i / 8 * 6.283 + c.seed * 9; var x = cx; var y = cy;
              var len = R * (0.3 + 0.6 * k) * (0.75 + 0.25 * ((i * 5) % 3) / 2);
              for (int d = 0; d < len; d++) {
                a += Sin(c.seed * 40 + i * 3 + d * 0.35) * 0.18;
                x += Cos(a); y += Sin(a) * C.squash;
                l.fillRect(Round(x), Round(y), 1, 1);
                if (d > 6 && d % 11 == 0) l.fillRect(Round(x + Sin(a) * 2), Round(y - Cos(a)), 1, 1);   // a hair crack off it
              }
            }
            var blink = 0.55 + 0.45 * Sin(c.t * (6 + k * 22));
            l.strokeStyle = ("rgba(222,204,255," + (((0.45 + 0.45 * k) * blink).toFixed(3)) + ")"); l.lineWidth = 2;
            l.setLineDash(new double[] { 5, 4 }); l.lineDashOffset = -s.t * 20;
            l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.stroke();
            l.setLineDash(new double[] {  });
          }
        }

        if (T(s.gas.Count)) gasGround(s, X, Y);   // Гремучий газ: the clouds' haze on the floor
        if (T(s.geysers.Count)) geyserGround(s, X, Y);   // Гейзеры: the vents, wet ground round them, bubbling before they blow
        if (T(s.spring)) springGround(s, X, Y);   // Горячий источник: the steaming pool in the snow
        if (T(s.vein)) veinGround(s, X, Y);   // Самоцветная жила: the floor cracked round it, a violet seam glowing in the cracks
        if (s.shaft != null) shaftGround(s, X, Y);   // Старая штольня: the two mouths and the way between them
        if (T(s.chalk)) chalkGround(s, X, Y);   // Обережный мел: the circle no foe steps over
        if (T(s.ropePairs)) trapperRopes(s, X, Y);   // Снежные ловчие: the ropes of ice between the pairs, at hand height

        // Воронка: while the sand sings, grains start to circle and a shallow dip shows; once open, the sand runs down in
        // three spiral arms to a dark throat, quicker the deeper it goes; as it fills in, it all slows and fades
        if (T(s.funnel)) {
          var f = s.funnel; var C = CONFIG.funnel; var R = C.r * PPU; var cx = X(f.x); var cy = Y(f.y);
          if (cx > -R && cy > -R && cx < W + R && cy < H + R) {
            var Tr = f.t - C.warn; var open = Tr >= 0; var k = open ? Max(0, Min(1, Tr / C.ramp, (C.dur - Tr) / C.fade)) : 0;
            var w = open ? Max(0, Min(1, (C.dur - Tr) / C.fade)) : f.t / C.warn;   // how much of it shows
            var spin = f.seed * 6.283 + (open ? 0.4 * C.warn + 2.6 * Tr : 0.4 * f.t * f.t / C.warn);   // circling faster once open
            for (int i = 6; i >= 1; i--) {   // the dip, darker towards the middle
              l.fillStyle = ("rgba(74,44,16," + ((0.06 * w + 0.05 * k).toFixed(3)) + ")");
              l.beginPath(); l.arc(cx, cy, R * i / 6 * (open ? 1 : 0.55 + 0.45 * w), 0, PI * 2); l.fill();
            }
            for (int j = 0; j < 3; j++) for (int i = 4; i < 90; i++) {   // spiral arms of pale sand with a shadow beside them
              var q = (double)i / 90; var rr = R * (1 - q) * (open ? 1 : 0.6 + 0.4 * w); var a = spin + j * 2.094 + q * 2.8;
              double x = Round(cx + Cos(a) * rr); double y = Round(cy + Sin(a) * rr);
              l.fillStyle = ("rgba(110,72,30," + ((0.55 * w).toFixed(3)) + ")"); l.fillRect(x + 1, y + 1, 2, 2);
              l.fillStyle = ("rgba(244,220,160," + ((0.7 * w).toFixed(3)) + ")"); l.fillRect(x, y, 2, 2);
            }
            for (int g = 0; g < 22; g++) {   // grains riding the spiral down
              var u = (f.t * (open ? 0.55 : 0.12) + (double)g / 22) % 1; var rr = R * (open ? 1 - u : 0.8 + 0.1 * Sin(g)); var a = spin * 1.3 + g * 2.39 + u * 4.5;
              l.fillStyle = T(g % 3) ? ("rgba(250,232,180," + ((0.8 * w).toFixed(3)) + ")") : ("rgba(122,86,52," + ((0.8 * w).toFixed(3)) + ")");
              l.fillRect(Round(cx + Cos(a) * rr), Round(cy + Sin(a) * rr), 1, 1);
            }
            if (open) {   // the throat, with a pale lip
              var cr = C.core * PPU * (0.5 + 0.5 * w);
              l.fillStyle = ("rgba(232,200,138," + ((0.7 * w).toFixed(3)) + ")"); l.beginPath(); l.arc(cx, cy, cr + 2, 0, PI * 2); l.fill();
              l.fillStyle = ("rgba(46,26,10," + ((0.9 * w).toFixed(3)) + ")"); l.beginPath(); l.arc(cx, cy + 1, cr, 0, PI * 2); l.fill();
              l.fillStyle = ("rgba(16,8,2," + ((0.9 * w).toFixed(3)) + ")"); l.beginPath(); l.arc(cx, cy + 2, cr * 0.55, 0, PI * 2); l.fill();
            }
          }
        }

        // Ведьмин круг: pale mushrooms pop up in turn round a faint glade; standing in it lights them one by one from the top,
        // a thin line of light runs round as far as it has charged, spores drift up while the hero is inside. A woken ring's
        // mushrooms puff into spore clouds; one left alone blinks in its last seconds and sinks into the grass
        if (T(s.fairy)) {
          var f = s.fairy; var C = CONFIG.fairy; var R = C.r * PPU; var ry = R * C.flat; var cx = X(f.x); var cy = Y(f.y);
          if (cx > -R - 12 && cy > -ry - 16 && cx < W + R + 12 && cy < H + ry + 16) {
            double grow = Min(1, f.t / 0.7); var endK = T(f.end) ? Min(1, f.endT / C.wither) : 0; double q = Min(1, f.charge / C.need);
            var h = s.hero; var hx = (h.x - f.x) / C.r; var hy = (h.y + CONFIG.bog.foot - f.y) / (C.r * C.flat); var inside = !T(f.end) && hx * hx + hy * hy < 1;
            var late = !T(f.end) && f.t > C.life - 3; var blink = late && Floor(f.t * 6) % 2 == 1;
            l.globalAlpha = (0.08 + 0.16 * q + (inside ? 0.05 : 0)) * grow * (1 - endK);   // the glade: a soft mint wash, brighter as it charges
            l.fillStyle = "#b8ffd0"; l.beginPath(); l.ellipse(cx, cy, R, ry, 0, 0, PI * 2); l.fill();
            l.globalAlpha = 1;
            if (q > 0 && !T(f.end)) {   // how far round it has charged
              l.strokeStyle = "rgba(214,255,190,0.85)"; l.lineWidth = 1;
              l.beginPath(); l.ellipse(cx, cy, R, ry, 0, -PI / 2, -PI / 2 + q * PI * 2); l.stroke();
            }
            for (int i = 0; i < C.n; i++) {
              var a = -PI / 2 + i / C.n * PI * 2; var mx = cx + Cos(a) * R; var my = cy + Sin(a) * ry - 3;
              if (f.end == "done") {   // a puff of spores where each mushroom stood
                var r = 2 + endK * 7;
                l.globalAlpha = 0.7 * (1 - endK); l.fillStyle = "#dcffe6";
                l.beginPath(); l.arc(mx, my - endK * 6, r, 0, PI * 2); l.fill();
                l.globalAlpha = 1;
                continue;
              }
              double up = Max(0, Min(1, grow * 1.8 - i / C.n * 0.8)); var lit = i < f.lit;
              if (up <= 0) continue;
              if (lit) { l.globalCompositeOperation = "lighter"; glow(mx, my - 1, 7, "rgba(150,255,170,A)", 0.45 * (1 - endK)); l.globalCompositeOperation = "source-over"; }
              var sink = f.end == "gone" ? endK * 6 : (1 - up) * 4;
              l.save(); l.beginPath(); l.rect(mx - 8, my - 12, 16, 17); l.clip();   // they rise out of the grass and sink back into it
              spr("fairyShroom", lit ? 0 : 1, mx, my + sink, i % 2 == 1, false, (blink ? 0.45 : 1) * (1 - endK * 0.6) * Min(1, up * 1.5));
              l.restore();
            }
            if (inside) for (int g = 0; g < 8; g++) {   // spores drifting up from the glade while the hero stands in it
              var u = (s.t * 0.7 + (double)g / 8) % 1; var a = f.seed * 9 + g * 2.4;
              l.fillStyle = ("rgba(220,255,200," + ((0.8 * (1 - u)).toFixed(3)) + ")");
              l.fillRect(Round(cx + Cos(a) * R * 0.7), Round(cy + Sin(a) * ry * 0.7 - u * 22), 1, 1);
            }
          }
        }

        if (T(s.watch)) watchGround(s, X, Y);   // Сторожевой костёр: the warm circle round it and how long it has held
        if (T(s.pend)) pendGround(s, X, Y);   // Маятник: its swing line and the blade's shadow
        if (T(s.sail)) sailGround(s, X, Y);   // Песчаная ладья: where to step aboard
        if (s.plough != null) ploughGround(s, X, Y);   // Обережная борозда: the furrow, and where the plough waits
        if (s.lshade != null) longShade(s, X, Y);   // Долгая тень: the hero's shadow over the rye, and the walkers it holds
        if (s.sundew != null) dewGround(s, X, Y);   // Росянка: its reach, what it has eaten, whom it leans to
        if (T(s.rick)) rickGround(s, X, Y);   // Скирда: the rye scorched round it while it burns
        if (s.organ != null) orgGround(s, X, Y);   // Хрустальный орган: its strings of light
        if (s.gate != null) gateGround(s, X, Y);   // Ворота заставы: its shade, the way through
        if (s.hut != null) hutGround(s, X, Y);   // Избушка на курьих ножках: its shadow, the way round to its door
        if (s.bkh != null) bkhGround(s, X, Y);   // Бархан: the dune, its crest, the sand on its way down
        if (s.sman != null) smanGround(s, X, Y);   // Снеговик: the furrow behind the ball, the ring round it
        if (s.drake != null) drakeGround(s, X, Y);   // Драконье яйцо: its nest's ring, the dragon's shadow
        if (T(s.anvPops)) foreach (var f in s.fx) if (f.type == "anvhole") nailHole(f, X, Y);   // Небесная кузня: where he was driven in
        if (s.anv != null) anvGround(s, X, Y);   // Небесная кузня: the hammer's shadow, where it will strike
        if (s.saw != null) sawGround(s, X, Y);   // Подкидная доска: its shadow, where to tread
        if (s.samovar != null) samGround(s, X, Y);   // Самовар: the cones round it, how far its steam goes
        if (T(s.dw)) dwGround(s, X, Y);   // Сухостой: where it will fall, and the trunk lying there
        if (s.omens.Contains("thick") && !s.over) thickGround(s, X, Y);   // В гуще: where the foes count, and how many do now
        if (Sim.inMortar(s) && !s.over) mortarRing(s, X, Y, false);   // Летучая ступа
        if (s.seine != null) seineGround(s, X, Y);   // Невод: its shadow, the far edge
        if (T(s.mirage)) mirageGround(s, X, Y);   // Морок: the double's glow and its beckoning waves
        if (s.omens.Contains("umbra") && !s.over) umbraShade(s, X, Y);   // Тень-спутница: the shade on the ground under the crowd
        if (s.cat != null) catGround(s, X, Y);   // Чёрная кошка: her paw prints
        if (s.china != null || s.chinaN > 0) chinaGround(s, X, Y);   // Посуда к счастью
        if (s.sneeze != null && !s.over) sneezeGround(s, X, Y);   // Чих к правде
        if (T(s.oxoSeq) && !s.over) oxoGround(s, X, Y);   // Крестики-нолики
        if (T(s.panN) && !s.over) panGround(s, X, Y);   // Сковорода
        if (T(s.papN) && !s.over) papGround(s, X, Y);   // Чистый лист
        if (s.rub != null && !s.over) rubGround(s, X, Y);   // Рубаха наизнанку
        if (s.daisy != null && !s.over) dsyGround(s, X, Y);   // Любит, не любит
        if (s.slumber != null && !s.over) { foreach (var f in s.fx) if (f.type == "slmstep") slmPrint(f, X, Y); slmGround(s, X, Y); }   // Летал во сне
        if (s.eagle != null && !s.over) eglGround(s, X, Y);   // Орёл или решка
        if (s.guest != null && !s.over) gstGround(s, X, Y);   // Упала вилка
        if (s.rooster != null && !s.over) dawnGround(s, X, Y);   // Третьи петухи
        if (s.crane != null && !s.over) craneGround(s, X, Y);   // Журавлиный клин
        if (s.depart != null && !s.over) departGround(s, X, Y);   // Присядем на дорожку
        if (s.iris != null && !s.over) irisGround(s, X, Y);   // Радуга
        if (s.salt != null && !s.over) saltGround(s, X, Y);   // Просыпанная соль
        if (s.comet != null && !s.over && !(s.shaft != null && s.shaft.ride != null)) cometTail(s, X, Y);   // Хвостатая звезда
        if (s.zodiac != null && !s.over) zodiacGround(s, X, Y);   // Созвездие: the threads between its stars
        if (s.fork != null && !s.over) forkGround(s, X, Y);   // Распутье: the three roads
        foreach (var w in s.waves) drawWave(s, w, X, Y);   // Коромысло: the wave of dead water
        if (T(s.thunder)) thunderGround(s, X, Y);   // Сухая гроза: the bolt's mark, the running fire, the ash it leaves
        if (T(s.wisps)) wispGround(s, X, Y);   // Болотные огни: the trail of gas behind the caught lights, the light's glow on the mire, the flame along the path

        // Разлом: the crack runs along its course and glows hotter as it is about to open; then a seam of lava, crusted at
        // its edges, bubbling, with embers rising off it; it narrows and darkens to a scar as it cools
        if (T(s.rift)) {
          var r = s.rift; var C = CONFIG.rift; var P = r.pts.ConvertAll(q => new[] { X(q[0]), Y(q[1]) });
          var segL = new List<double>(); double tot = 0;
          for (int i = 1; i < P.Count; i++) { var d = Hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); segL.Add(d); tot += d; }
          double[] path(double upto, double from)
          {   // the line from the end it starts at, `upto` of its length
            var Q = P; var L = segL;
            if (T(from)) { Q = new List<double[]>(P); Q.Reverse(); L = new List<double>(segL); L.Reverse(); }
            l.beginPath(); l.moveTo(Q[0][0], Q[0][1]);
            var left = upto * tot; var tip = Q[0];
            for (int i = 1; i < Q.Count && left > 0; i++) {
              var k = Min(1, left / L[i - 1]); tip = new[] { Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * k, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * k };
              l.lineTo(tip[0], tip[1]); left -= L[i - 1];
            }
            return tip;
          }
          l.lineCap = "round"; l.lineJoin = "round";
          if (r.t < C.warn) {
            double g = Min(1, r.t / C.grow); double heat = Max(0, (r.t - C.grow) / (C.warn - C.grow)); var fl = 0.55 + 0.45 * Sin(s.t * (10 + heat * 26));
            if (heat > 0) { l.strokeStyle = ("rgba(255,96,32," + ((0.1 + 0.16 * heat * fl).toFixed(3)) + ")"); l.lineWidth = C.w * PPU * 2; path(1, 0); l.stroke(); }   // where the lava will reach
            l.strokeStyle = "rgba(20,8,6,0.85)"; l.lineWidth = 3 + heat * 3; path(g, r.from); l.stroke();
            l.strokeStyle = ("rgba(255," + JsNum.ToString((Round(110 + 80 * heat))) + ",40," + ((0.45 + 0.5 * fl * Max(0.4, heat)).toFixed(3)) + ")"); l.lineWidth = 1.5 + heat * 1.5;
            var tip = path(g, r.from); l.stroke();
            if (g < 1) for (int i = 0; i < 4; i++) {   // the running tip throws grit and sparks
              var a = s.t * 23 + i * 1.7; var d = (Sin(a * 3.1) * 0.5 + 0.5) * 6;
              l.fillStyle = T(i % 2) ? "#ffc54a" : "#5a4a44"; l.fillRect(Round(tip[0] + Cos(a) * d), Round(tip[1] + Sin(a) * d - d * 0.6), 1, 1);
            }
            if (heat > 0) {   // heat shimmering up out of the whole crack before it opens
              l.globalCompositeOperation = "lighter";
              for (int i = 0; i < P.Count; i += 2) glow(P[i][0], P[i][1], 10 + 6 * heat, "rgba(255,90,30,A)", 0.12 + 0.3 * heat * fl);
              l.globalCompositeOperation = "source-over";
            }
          } else {
            var end = C.warn + C.open; var open = r.t < end; var cool = open ? 0 : Min(1, (r.t - end) / C.cool); var w = C.w * PPU;
            double rise = Min(1, (r.t - C.warn) / 0.3); var wide = (open ? rise : 1 - cool * 0.7);
            l.strokeStyle = open ? "#2a0f08" : ("rgba(26,12,8," + ((1 - cool * 0.6).toFixed(3)) + ")"); l.lineWidth = w * 2 * wide; path(1, 0); l.stroke();   // the crust at its edges
            if (cool < 1) {
              var hot = 1 - cool; var fl = 0.85 + 0.15 * Sin(s.t * 13);
              l.strokeStyle = ("rgba(200,60,24," + (hot.toFixed(3)) + ")"); l.lineWidth = w * 1.4 * wide; path(1, 0); l.stroke();
              l.strokeStyle = ("rgba(255," + JsNum.ToString((Round(160 + 40 * fl))) + ",74," + ((hot * fl).toFixed(3)) + ")"); l.lineWidth = Max(1, w * 0.6 * wide); path(1, 0); l.stroke();
              l.globalCompositeOperation = "lighter";
              for (int i = 0; i < P.Count; i++) glow(P[i][0], P[i][1], w * 2.4, "rgba(255,110,40,A)", (open && r.t - C.warn < 0.35 ? 0.6 : 0.22) * hot);
              l.globalCompositeOperation = "source-over";
              for (int i = 0; i < 24; i++) {   // bubbles popping on the lava and embers rising off it
                var seg = i % (P.Count - 1); var u = (Sin(i * 12.9898 + r.id * 7.1) * 43758.5453) % 1; var k = u < 0 ? u + 1 : u;
                var bx = P[seg][0] + (P[seg + 1][0] - P[seg][0]) * k; var by = P[seg][1] + (P[seg + 1][1] - P[seg][1]) * k;
                var ph = (s.t * (0.8 + k) + k * 5) % 1;
                if (T(i % 3)) { l.fillStyle = ("rgba(255,236,150," + ((hot * (1 - ph)).toFixed(3)) + ")"); l.fillRect(Round(bx + (k - 0.5) * w), Round(by), 1, 1); }
                else { l.fillStyle = ("rgba(255,140,50," + ((hot * (1 - ph)).toFixed(3)) + ")"); l.fillRect(Round(bx + Sin(ph * 6 + i) * 3), Round(by - ph * 22), 1, 1); }
              }
            }
          }
          l.lineCap = "butt"; l.lineJoin = "miter";
        }

        // Лавина: below each crag the lee where the snow will part: a pale band down to where the wall stops, its edges
        // marching down while the slope rumbles; it fades once the wall has gone by
        if (T(s.aval)) {
          var v = s.aval; var A = CONFIG.avalanche; double k = Min(1, v.t / A.warn); double hw = Round(A.lee / 2 * PPU); double yEnd = Round(Y(v.y1));
          var fade = double.IsNaN(v.wy) ? 1 : Max(0, Min(1, (v.y1 - v.wy) / 60)); double m = Floor(s.t * 24) % 8;
          for (var (l_c, i_c) = (v.crags, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
            double cx = Round(X(c.x)); double yA = Max(Round(Y(c.y)) + 2, -8); double yB = Min(H + 8, yEnd);
            if (cx < -hw - 4 || cx > W + hw + 4 || yB <= yA) continue;
            l.fillStyle = ("rgba(225,242,255," + ((0.28 * k * fade).toFixed(3)) + ")"); l.fillRect(cx - hw, yA, hw * 2, yB - yA);
            l.fillStyle = ("rgba(255,255,255," + (((0.45 + 0.35 * Sin(s.t * 9)) * k * fade).toFixed(3)) + ")");
            for (double y = yA - 8 + m; y < yB; y += 8) if (y >= yA) { l.fillRect(cx - hw, y, 1, 4); l.fillRect(cx + hw - 1, y, 1, 4); }
          }
        }

        // Сумеречное стадо: the lane the stags will take. While they gather, dust lines march along its edges,
        // arrows point the way and a dust cloud swells at the edge they come from; once they run, a dusty trail
        if (T(s.herd)) {
          var g = s.herd; var Hd = CONFIG.herd; double cy = Round(Y(g.y)); double hh = Round(Hd.half * PPU); var dir = g.dir;
          if (cy > -hh - 20 && cy < H + hh + 20) {
            var k = T(g.deer) ? 1 : Max(0, Min(1, 1 - (g.go - s.t) / Hd.warn)); var blink = T(g.deer) ? 0.55 : 0.8 + 0.2 * Sin(s.t * (8 + k * 14));
            l.fillStyle = ("rgba(150,140,220," + ((0.1 + 0.12 * k).toFixed(3)) + ")"); l.fillRect(0, cy - hh, W, hh * 2);
            double march = Floor(s.t * 40) % 9;
            l.fillStyle = ("rgba(232,224,255," + (((0.5 + 0.4 * k) * blink).toFixed(3)) + ")");
            for (int x = -9; x < W + 9; x += 9) {   // dust lines marching the way the herd will run
              var xx = dir > 0 ? x + march : x - march;
              l.fillRect(xx, cy - hh, 5, 2); l.fillRect(xx, cy + hh - 2, 5, 2);
            }
            if (!T(g.deer)) for (int x = -32; x < W + 32; x += 32) {   // pixel chevrons pointing the way
              double xx = Round(x + ((s.t * 60) % 32) * dir);
              for (int j = -3; j <= 3; j++) l.fillRect(xx + (3 - Abs(j)) * dir, cy + j, 2, 1);
            }
            var ex = dir > 0 ? 0 : W; var grow = T(g.deer) ? 1 : k;   // the cloud at the edge they come from
            for (int i = 0; i < 6; i++) {
              var r = (5 + (i % 3) * 3) * (0.5 + grow * 0.7); var px = ex + dir * (Abs(Sin(i * 1.7 + s.t * 3)) * 14 * grow - 4); var py = cy + ((double)i / 5 - 0.5) * hh * 1.6;
              pxEllipse(l, px, py, r, r * 0.7, ("rgba(200,190,235," + ((0.18 + 0.2 * grow).toFixed(3)) + ")"));
            }
          }
        }

        // charge lanes: telegraph where a winding-up enemy is about to dash
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.state != "windup") continue;
          var C = ENEMIES[e.type].charge; var k = 1 - e.stateT / C.windup;
          if (C.hop) continue;   // a toad's crouch is its own warning
          var len = C.speed * C.dash * PPU; var ex = X(e.x); var ey = Y(e.y) + 5;
          if (ex < -len || ey < -len || ex > W + len || ey > H + len) continue;
          l.fillStyle = ("rgba(255,70,90," + JsNum.ToString((0.18 + 0.4 * k)) + ")");
          for (int d = 8; d < len; d += 5) {
            var sz = d < len * k + 8 ? 3 : 2;
            l.fillRect(Round(ex + e.cdx * d) - 1, Round(ey + e.cdy * d) - 1, sz, sz);
          }
        }

        // snowball lanes: while a yeti heaves, the lane the ball will roll down
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.state != "heave") continue;
          var Rl = ENEMIES[e.type].roll; var k = 1 - e.stateT / Rl.windup; var len = Rl.lane * PPU; var ex = X(e.x); var ey = Y(e.y) + 5;
          if (ex < -len || ey < -len || ex > W + len || ey > H + len) continue;
          var half = Rl.r[1] * PPU * 0.8; var nx = -e.cdy; var ny = e.cdx;
          l.fillStyle = ("rgba(255,70,90," + JsNum.ToString((0.16 + 0.4 * k)) + ")");
          for (int d = 10; d < len; d += 6) {
            var sz = d < len * k + 10 ? 3 : 2;
            foreach (var o in new[] { -half, half }) l.fillRect(Round(ex + e.cdx * d + nx * o) - 1, Round(ey + e.cdy * d + ny * o) - 1, sz, sz);
            if (d % 12 == 10) l.fillRect(Round(ex + e.cdx * d) - 1, Round(ey + e.cdy * d) - 1, 2, 2);
          }
        }

        // Сохатый: while it lowers its antlers, the lane it will charge down, as wide as it is
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.state != "tell" || !T(ENEMIES[e.type].elk)) continue;
          var K = ENEMIES[e.type].elk; var k = 1 - e.stateT / K.tell; var len = K.speed * K.run * PPU; var ex = X(e.x); var ey = Y(e.y) + 5;
          if (ex < -len || ey < -len || ex > W + len || ey > H + len) continue;
          var half = e.r * PPU * 0.8; var nx = -e.cdy; var ny = e.cdx;
          l.fillStyle = ("rgba(255,70,90," + JsNum.ToString((0.16 + 0.4 * k)) + ")");
          for (int d = 12; d < len; d += 6) {
            var sz = d < len * k + 12 ? 3 : 2;
            foreach (var o in new[] { -half, half }) l.fillRect(Round(ex + e.cdx * d + nx * o) - 1, Round(ey + e.cdy * d + ny * o) - 1, sz, sz);
          }
        }

        // hook lines: while an angler's lure blazes, the line his hook will fly down
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.state != "lure") continue;
          var K = ENEMIES[e.type].hook; var k = 1 - e.stateT / K.windup; var (lx, ly) = lureAt(e, K); var ex = X(lx); var ey = Y(ly); var len = K.len * PPU;
          if (ex < -len || ey < -len || ex > W + len || ey > H + len) continue;
          l.fillStyle = ("rgba(255,70,90," + JsNum.ToString((0.2 + 0.45 * k)) + ")");
          for (int d = 6; d < len; d += 5) l.fillRect(Round(ex + e.cdx * d) - 1, Round(ey + e.cdy * d) - 1, d < len * k + 6 ? 2 : 1, d < len * k + 6 ? 2 : 1);
        }

        // sting marks: where a rearing scorpion's tail will come down, a ring on the sand closing in as the strike nears
        for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
          if (e.state != "sting") continue;
          var K = ENEMIES[e.type].sting; var k = 1 - e.stateT / K.windup; var cx = X(e.stx); var cy = Y(e.sty) + 4; var R = K.r * PPU;
          if (cx < -R || cy < -R || cx > W + R || cy > H + R) continue;
          pxEllipse(l, cx, cy, R * (0.25 + 0.75 * k), R * 0.55 * (0.25 + 0.75 * k), ("rgba(255,70,90," + ((0.08 + 0.16 * k).toFixed(3)) + ")"));
          l.fillStyle = ("rgba(255,70,90," + ((0.3 + 0.45 * k).toFixed(3)) + ")");
          for (int i = 0; i < 18; i++) { var a = (double)i / 18 * PI * 2; l.fillRect(Round(cx + Cos(a) * R) - 1, Round(cy + Sin(a) * R * 0.55) - 1, 2, 2); }
        }

        }
    }
}
