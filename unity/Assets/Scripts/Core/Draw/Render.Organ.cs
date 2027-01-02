// render.js: Хрустальный орган (C333): orgUp, orgSong, orgCue, orgString, orgGround, drawOrgPipe, orgAir, its lights, its effects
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
        // sprites.js: ORGAN_HUE (the five pipes' colours and the golden note's), ORGAN: how tall the pipes are, px
        static readonly string[][] ORGAN_HUE = {
          new[] { "#141a5a", "#2c44b4", "#5c84ff", "#b0caff", "#ffffff" }, new[] { "#0c3a54", "#1c80a4", "#4acce8", "#baf6ff", "#ffffff" }, new[] { "#0e4632", "#219264", "#5ae09c", "#ccffe0", "#ffffff" },
          new[] { "#561450", "#ac3898", "#ff78d0", "#ffccf0", "#ffffff" }, new[] { "#562a0a", "#b86c18", "#ffb44a", "#ffe8a8", "#ffffff" }, new[] { "#6a3c06", "#d08c14", "#ffd23a", "#fff4a8", "#ffffff" },
        };
        static readonly double[] ORGAN_TALL = { 70, 61, 52, 45, 39 };
        const int ORGAN_CX = 14;
        static readonly string[] ORG_GLOW = { "rgba(90,130,255,A)", "rgba(70,205,235,A)", "rgba(90,225,155,A)", "rgba(255,120,210,A)", "rgba(255,180,75,A)" };
        // how much of a pipe stands out of the floor (0..1: they come up, and go down, one after another), how brightly it
        // sings, how bright its string is
        static double orgUp(Organ o, int k)
        {
          var C = CONFIG.organ;
          if (o.st == "up") { double q = Max(0, Min(1, (o.stT / C.rise - k * 0.09) / 0.64)); return 1 - (1 - q) * (1 - q); }
          if (o.st == "fall") { double q = Max(0, Min(1, (o.stT / C.fall - (4 - k) * 0.08) / 0.68)); return 1 - q * q; }
          return 1;
        }
        static double orgSong(Game s, Organ o, int k) => Max(0, 1 - (s.t - o.lit[k]) / 0.55);
        static double orgCue(Organ o, int k)
        {   // the pipe draws breath before its note
          if (o.st != "play" || o.next >= o.tune.Count || o.tune[(int)o.next] != k) return 0;
          return Max(0, 1 - ((o.next + 1) * o.beat - o.stT) / Min(0.5, o.beat));
        }
        static double orgString(Game s, Organ o, int k)
        {
          if (o.st == "up") return 0;
          if (o.st == "fall") return Max(0, 1 - o.stT / 0.35);
          if (o.st == "coda") return Max(0.35, 1 - o.stT * 0.5);
          return o.st == "count" && o.lit[k] < 0 ? 0 : 1;
        }
        static void orgGround(Game s, Func<double, double> X, Func<double, double> Y)
        {   // five strings of light down the floor, trembling where a note has run; the one he stands on is brighter
          var o = s.organ; var C = CONFIG.organ; var h = s.hero;
          double y0 = Round(Y(o.y + 2)), len = Round(C.len * PPU), hx = (h.x - o.x) / C.lane + 2, on = Round(hx), hy = h.y + CONFIG.bog.foot; bool near = hy > o.y && hy < o.y + C.len + 10;
          if (y0 > H + 60 || y0 + len < -40) return;
          for (int k = 0; k < 5; k++) {
            double x = Round(X(organX(o, k))), up = orgUp(o, k); var c = ORGAN_HUE[k];
            if (x < -30 || x > W + 30) continue;
            if (up > 0) { l.globalAlpha = 0.5 * up; pxEllipse(l, x, y0 - 2, 13, 5, "#0a0714"); l.globalAlpha = 1; }
            double a = orgString(s, o, k); if (a <= 0) continue;
            bool mine = near && on == k && !s.over; double amp = 2.4 * Exp(-(s.t - o.lit[k]) * 2.6), down = o.st == "count" ? Min(1, (s.t - o.lit[k]) / 0.35) : 1, end = Round(len * down);
            for (double y = 4; y < end; y += 4) {
              double fade = Min(1, (len - y) / 46), w = amp * Sin(y * 0.09) * Sin(s.t * 46 + k);
              l.globalAlpha = a * fade * (mine ? 0.26 : 0.11); l.fillStyle = c[2]; l.fillRect(Round(x + w) - 3, y0 + y, 7, 4);
              l.globalAlpha = a * fade * (mine ? 0.95 : 0.55); l.fillStyle = mine ? c[3] : c[2]; l.fillRect(Round(x + w), y0 + y, 1, 4);
            }
            if (down >= 1) { l.globalAlpha = a * 0.7; l.fillStyle = c[2]; l.fillRect(x - 2, y0 + len - 1, 5, 1); l.fillRect(x - 1, y0 + len - 2, 3, 3); }   // its end: a note gets no further
            l.globalAlpha = 1;
          }
          foreach (var z in o.notes) {   // the light a note throws on the floor
            double x = X(organX(o, z.k)), y = Y(z.y); bool g = z.i == o.tune.Count - 1;
            l.globalCompositeOperation = "lighter"; glow(x, y, g ? 20 : 14, g ? "rgba(255,200,70,A)" : ORG_GLOW[(int)z.k], g ? 0.6 : 0.5); l.globalCompositeOperation = "source-over";
          }
        }
        static void drawOrgPipe(Game s, Organ o, int k, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; double up = orgUp(o, k), x = Round(X(organX(o, k))), y = Round(Y(o.y)) + 3;
          if (x < -30 || x > W + 30 || y < -4 || y > H + 80 || up <= 0) return;
          double sing = orgSong(s, o, k), cue = orgCue(o, k); bool lit = sing > 0.25 || (cue > 0.55 && Floor(s.t * 24) % 2 == 0), late = o.st == "fall";
          double shake = (o.st == "up" && up < 1) || late ? Round(Sin(s.t * 55 + k)) : sing > 0.6 ? Round(Sin(s.t * 70)) : 0;
          double see = Abs(h.x - organX(o, k)) < 10 && h.y + CONFIG.bog.foot < o.y && h.y > o.y - 50 ? 0.5 : 1; var im = SP["orgpipe"][k * 2 + (lit ? 1 : 0)]; double vis = Round(im.h * up);
          if (sing > 0 || cue > 0) { l.globalCompositeOperation = "lighter"; glow(x, y - ORGAN_TALL[k] * 0.5, 30, ORG_GLOW[k], Max(sing * 0.6, cue * 0.35) * see); l.globalCompositeOperation = "source-over"; }
          l.globalAlpha = see; l.drawImage(im.n, 0, 0, im.w, vis, x + shake - ORGAN_CX, y - vis, im.w, vis); l.globalAlpha = 1;
          if (up < 1) for (int i = 0; i < 6; i++) {   // the grit it comes up in, the splinters it goes down in
            double u = (s.t * 1.7 + i * 0.37 + k * 0.21) % 1, a = hash(i, k + 61) * 2 - 1;
            l.globalAlpha = (1 - u) * 0.8; l.fillStyle = late ? ORGAN_HUE[k][2 + i % 2] : i % 2 != 0 ? "#6a6480" : "#4c475e";
            l.fillRect(Round(x + a * (8 + u * 12)), Round(y - 4 - Sin(u * PI) * (10 + 10 * hash(i, 3))), 2, 2);
          }
          l.globalAlpha = 1;
        }
        static void orgNoteAir(double x, double y, int k, double a = 1) { var im = SP["orgnote"][k]; l.globalAlpha = a; l.drawImage(im.n, Round(x - (k == 5 ? 7 : 5)), Round(y - (k == 5 ? 17 : 14))); l.globalAlpha = 1; }
        // over the crowd, so that he sees them coming: the notes with a tail of light behind; small ones over those who listen; the chest
        static void orgAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var o = s.organ; var C = CONFIG.organ;
          foreach (var z in o.notes) {
            bool g = z.i == o.tune.Count - 1; int k = g ? 5 : (int)z.k; double x = X(organX(o, z.k)), y = Y(z.y) - 7 + Sin(s.t * 7 + z.i) * 1.5, late = o.y + C.len - z.y; var c = ORGAN_HUE[k]; int n = g ? 12 : 8;
            if (x < -20 || x > W + 20 || y < -20 || y > H + 30) continue;
            for (int i = 1; i <= n; i++) { double u = (double)i / n; l.globalAlpha = 0.7 * (1 - u) * Min(1, (z.y - o.y) / 14); l.fillStyle = c[u < 0.3 ? 3 : 2]; double w = Max(1, Round((g ? 5 : 4) * (1 - u))); l.fillRect(Round(x + Sin(s.t * 9 + i * 0.7) * u * 2 - w / 2), Round(y - 3 - i * 3), w, 3); }
            l.globalCompositeOperation = "lighter"; glow(x, y, g ? 15 : 11, g ? "rgba(255,210,90,A)" : ORG_GLOW[(int)z.k], 0.55); l.globalCompositeOperation = "source-over";
            orgNoteAir(x, y + 2, k, late < 16 && Floor(s.t * 14) % 2 != 0 ? 0.45 : 1);
          }
          if (o.streak >= 3 && !s.over) {   // the crowd is listening
            int n = 0;
            foreach (var e in s.enemies) {
              if (n >= 10) break;
              if (e.dead || e.prop || e.boss || e.riseT > 0 || (e.id * 7) % 3 != 0 || Hypot(e.x - s.hero.x, e.y - s.hero.y) > C.hear) continue;
              double x = X(e.x), y = Y(e.y); if (x < -10 || x > W + 10 || y < -10 || y > H + 20) continue;
              double u = (s.t * 0.9 + (e.id * 0.618) % 1) % 1, nx = Round(x + Sin(u * 5 + e.id) * 4), ny = Round(y - e.r * PPU - 8 - u * 11), a = Min(1, Min(u * 5, (1 - u) * 3)); int k = (int)(e.id % 5); n++;
              for (int d = 1; d >= 0; d--) { l.globalAlpha = a * (d != 0 ? 0.6 : 1); l.fillStyle = d != 0 ? "#0a0616" : ORGAN_HUE[k][3]; l.fillRect(nx - 1 + d, ny + d, 3, 2); l.fillRect(nx + 1 + d, ny - 4 + d, 1, 4); l.fillRect(nx + 2 + d, ny - 4 + d, 2, 1); }
            }
            l.globalAlpha = 1;
          }
          if (o.prize != null) {   // the chest comes up out of the floor in a shaft of light
            double q = Min(1, o.prize.t / C.show), e = 1 - (1 - q) * (1 - q), cx = Round(X(o.prize.x)), py = Round(Y(o.prize.y)), top = Round(54 * e);
            l.globalCompositeOperation = "lighter";
            for (int j = 0; j < 3; j++) for (int m = 0; m < top; m += 3) { l.fillStyle = $"rgba(190,170,255,{(0.2 * e * (1 - m / 54.0)).toFixed(3)})"; l.fillRect(cx - 4 - j * 4, py + 4 - m, 8 + j * 8, 3); }
            glow(cx, py, 22, "rgba(190,170,255,A)", 0.5 * e); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 0.8; pxEllipse(l, cx, py + 7, 13, 4, "#14121c"); l.globalAlpha = 1;
            l.save(); l.beginPath(); l.rect(cx - 16, py - 30, 32, 38); l.clip(); spr("chest", 0, cx, py + (1 - e) * 15); l.restore();
          }
        }
        static void orgLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)
        {   // its pipes and notes glow
          var o = s.organ;
          for (int k = 0; k < 5; k++) light(X(organX(o, k)), Y(o.y) - ORGAN_TALL[k] * 0.5, 34, orgUp(o, k) * (0.4 + 0.5 * Max(orgSong(s, o, k), orgCue(o, k))));
          foreach (var z in o.notes) light(X(organX(o, z.k)), Y(z.y) - 6, z.i == o.tune.Count - 1 ? 30 : 22, 0.8);
        }
        // a note caught rings out: two rings in its colour and one white, notes thrown off along them; a tune without a miss: five rings, one a pipe
        static void orgRingFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double t = f.t / f.life, cx = X(f.x), cy = Y(f.y), e = 1 - (1 - t) * (1 - t); bool full = f.type == "orgfull", gold = f.k == 5;
          void ring(double r, string col, double w, double a) { if (r <= 0 || a <= 0) return; l.globalAlpha = Min(1, a); l.strokeStyle = col; l.lineWidth = w; l.beginPath(); l.ellipse(cx, cy, r, r, 0, 0, PI * 2); l.stroke(); }
          if (full) for (int k = 0; k < 5; k++) { double q = t * 1.7 - k * 0.15; if (q <= 0 || q >= 1) continue; double r = f.r * PPU * (1 - (1 - q) * (1 - q)); ring(r, ORGAN_HUE[k][2], 4, 1.1 * (1 - q)); ring(r - 1, "#ffffff", 1, 1 - q); }
          else {
            var c = ORGAN_HUE[(int)f.k]; double R = f.r * PPU;
            if (t < 0.4) { l.globalCompositeOperation = "lighter"; glow(cx, cy, Round(R * 0.75), gold ? "rgba(255,205,80,A)" : ORG_GLOW[(int)f.k], 0.4 * (1 - t / 0.4)); l.globalCompositeOperation = "source-over"; }
            ring(R * e, c[1], 5, 0.7 * (1 - t)); ring(R * e, c[2], 3, 1.2 * (1 - t)); ring(R * e, "#ffffff", 1, 1.3 * (1 - t)); ring(R * e * 0.72, c[3], gold ? 2 : 1, 0.8 * (1 - t));
          }
          int n = full ? 20 : gold ? 12 : 6;
          for (int i = 0; i < n; i++) {
            double a = (double)i / n * PI * 2 + (full ? 0 : f.k) + t * 0.6, r = f.r * PPU * e * (0.86 + 0.1 * (i % 2)), x = Round(cx + Cos(a) * r), y = Round(cy + Sin(a) * r); int k = full ? i % 5 : (int)f.k;
            l.globalAlpha = Min(1, 2 * (1 - t)); l.fillStyle = "#0a0616"; l.fillRect(x - 2, y - 1, 5, 4); l.fillRect(x + 1, y - 6, 3, 6); l.fillStyle = ORGAN_HUE[k][3]; l.fillRect(x - 1, y, 3, 2); l.fillRect(x + 1, y - 5, 1, 5); l.fillRect(x + 2, y - 5, 2, 1);
          }
          l.globalAlpha = 1;
        }
        static void orgMissFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {   // a note breaks at the end of its string: grey splinters, a crossed ring
          double t = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 5; var c = ORGAN_HUE[(int)f.k];
          for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2 + hash(i, 71), v = (10 + 14 * hash(i, 73)) * (1 - (1 - t) * (1 - t)), z = i % 3 != 0 ? 2 : 3; l.globalAlpha = 1 - t; l.fillStyle = i % 2 != 0 ? c[2] : "#9a94b0"; l.fillRect(Round(cx + Cos(a) * v), Round(cy + Sin(a) * v * 0.7 + 14 * t * t), z, z); }
          l.globalAlpha = 0.7 * (1 - t); l.strokeStyle = "#8a84a0"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy + 5, 5 + 12 * t, 3 + 7 * t, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
        }
    }
}
