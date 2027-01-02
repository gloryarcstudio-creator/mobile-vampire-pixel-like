// render.js: Кощеев ларец (C398): kosRing, kosGround, kosActors, kosDraw, sprPut, kosPin, kosHead, kosAir, kosFx
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006
namespace Twilight.Core
{
    public static partial class Render
    {
        // Кощеев ларец (kosSystem in Sim.Koschei.cs). `kosGround`: where the hare comes down, the duck's shadow, where the egg will fall, the smashed one; `kosActors`, `kosDraw`: the casket on its chains, the hare; `kosAir`, over the
        // night: a needle over everyone whose death is on it, the duck, the egg, the needle in his hand, the threads from it, the shade of Кощей; `kosFx`
        static readonly string[] KOS_GREEN = { "#0c4a3c", "#1e9a72", "#5cecac", "#d8fff0" }, KOS_YOLK = { "#ffd850", "#ffffff", "#f0a020" };
        static void kosRing(double x, double y, double r, double fl, int n, string col, int w) { for (int p = 0; p < 2; p++) { l.fillStyle = p != 0 ? col : "#0a1e24"; for (int i = 0; i < n; i++) { double a = i / (double)n * PI * 2; l.fillRect(Round(x + Cos(a) * r) - (w >> 1), Round(y + Sin(a) * r * fl) + 1 - p, w + 1, 1 + p); } } }
        static void kosGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var D = s.kos; var C = CONFIG.props.koschei; double foot = CONFIG.bog.foot, x = X(D.x), y = Y(D.y + foot);
          if (D.st == "chest") { double q = Min(1, D.t / C.land), g = Max(0, D.t - C.land); l.globalAlpha = 0.5 * q; l.fillStyle = "#0a0612"; l.fillRect(x - Round(15 * q), y - 3, Round(30 * q), 5); if (g > 0) { l.globalAlpha = Max(0, 1 - g * 2.4); kosRing(x, y, 14 + g * 70, 0.6, 34, "#d6d6ea", 3); } l.globalAlpha = 1; }
          else if (D.st == "hare") {
            var H = C.hare; bool late = D.t > H.t - H.late && s.t * 6 % 1 < 0.5; if (D.up) { double k = D.u / H.air, tx = X(D.x1), ty = Y(D.y1 + foot); l.globalAlpha = 0.35 + 0.5 * k; kosRing(tx, ty, H.r * PPU * (1.25 - 0.25 * k), 0.7, 30, late ? "#ff8a7a" : KOS_GREEN[2], 2); l.globalAlpha = 1; }
            else { l.globalAlpha = Max(0, 0.8 - D.u * 3); kosRing(x, y, H.r * PPU * (1 + D.u), 0.7, 30, KOS_GREEN[3], 2); l.globalAlpha = 1; }
          } else if (D.st == "duck") { double r = C.duck.r * PPU; l.globalAlpha = 0.4; l.fillStyle = "#0a1a18"; for (int j = -4; j <= 4; j++) { double w = Round(Sqrt(1 - j * j / 22.0) * 11); l.fillRect(x - w, y + j, w * 2, 1); } l.globalAlpha = 0.45 + 0.25 * Sin(s.t * 9); kosRing(x, y, r, 0.7, 26, KOS_GREEN[2], 2); l.globalAlpha = 1; }
          else if (D.st == "egg") {
            double q = Min(1, D.t / C.egg.fall), r = C.egg.@catch * PPU; l.globalAlpha = 0.9; kosRing(x, y, r, 0.7, 30, "#ffffff", 2); kosRing(x, y, r * (1 - q), 0.7, 22, KOS_GREEN[2], 2); l.globalAlpha = 0.3 + 0.3 * q; l.fillStyle = "#0a1a18"; l.fillRect(x - 2 - Round(q * 3), y - 1, 5 + Round(q * 6), 3); l.globalAlpha = 1;
          } else if (D.st == "lie") { var im = SP["kosegg"][4]; l.drawImage(im.n, x - 13, y - 13); l.globalAlpha = 0.5 + 0.4 * Sin(s.t * 8); kosRing(x, y, C.egg.grab * PPU, 0.7, 28, "#ffe08a", 2); l.globalAlpha = 1; }
          else if (D.st == "bend" || D.st == "snap") { double q = D.st == "bend" ? Min(1, D.t / 0.3) : Max(0, 1 - D.t / 0.4), g = D.st == "snap" ? D.t * 160 : 0; l.globalAlpha = 0.7 * q; kosRing(x, y, 30 + g, 0.62, 44, KOS_GREEN[2], 3); kosRing(x, y, 24 + g * 0.8, 0.62, 30, KOS_GREEN[1], 2); l.globalAlpha = 1; }
        }
        static readonly Foe kosChestA = new Foe { kosA = "chest" }, kosHareA = new Foe { kosA = "hare" };
        static void kosActors(Game s, List<Foe> actors)
        {
          var D = s.kos;
          if (D.st == "chest" || (D.st == "hare" && D.t < 1.5)) { kosChestA.x = D.cx; kosChestA.y = D.cy; actors.Add(kosChestA); }
          if (D.st == "hare" || (D.st == "dug" && !T(D.r))) { kosHareA.x = D.x; kosHareA.y = D.y; actors.Add(kosHareA); }
        }
        static void kosDraw(Game s, Foe a, Func<double, double> X, Func<double, double> Y)
        {
          var D = s.kos; var C = CONFIG.props.koschei; double foot = CONFIG.bog.foot, x = Round(X(a.x)), y = Round(Y(a.y + foot));
          if (a.kosA == "chest") {   // it hangs on two chains out of nowhere, and goes back up on them
            bool open = D.st == "hare"; double q = open ? Max(0, D.t - 0.7) / 0.8 : 1 - Min(1, D.t / C.land), z = Round(q * q * 190), sh = !open && D.t > C.land + 0.12 ? Round(Sin(s.t * 70) * 1.4) : 0; var im = SP["koschest"][open ? 2 : sh != 0 ? 1 : 0];
            for (int d = -9; d <= 9; d += 18) for (int j = 0; j < 22; j++) { double Y0 = y - 24 - z - j * 5; l.globalAlpha = Max(0, 1 - j / 22.0); l.fillStyle = j % 2 != 0 ? "#a8a2bc" : "#464058"; l.fillRect(x + d + sh, Y0, j % 2 != 0 ? 1 : 3, 4); } l.globalAlpha = 1;
            if (z == 0) shadow(x, y, 28); l.drawImage(im.n, x - 19 + sh, y - 33 - z);
            if (open && D.t < 0.7) { l.globalAlpha = 0.5 * (1 - D.t / 0.7); l.fillStyle = KOS_GREEN[2]; for (int j = 0; j < 34; j++) { double w = 11 + j * 0.45; l.fillRect(Round(x - w), y - 16 - j, Round(w * 2), 1); } l.globalAlpha = 1; }
            return;
          }
          if (D.st == "dug") { double q = Min(1, D.t / C.gone); l.save(); l.beginPath(); l.rect(x - 24, y - 40, 48, 41); l.clip(); sprPut("koshare", 6, D.dir, x, y + Round(q * 20)); l.restore(); return; }
          {
            var H = C.hare; double z = Round(D.z * PPU), k = D.u / H.air; int f = D.up ? (k < 0.22 ? 3 : k < 0.72 ? 4 : 5) : D.u < 0.07 ? 5 : D.n < 1 || (D.u > H.rest[0] && D.t < H.t - H.late) ? (int)(Floor(s.t * 3) % 2) : 2;
            shadow(x, y, D.up ? 12 : 16); glow(x, y - z - 9, 24, "rgba(90,240,170,A)", 0.55 + 0.15 * Sin(s.t * 8)); sprPut("koshare", f, D.dir, x, y - z);
            if (D.up) { l.fillStyle = KOS_GREEN[3]; for (int i = 1; i < 5; i++) { double q = Max(0, k - i * 0.09), px = X(D.x0 + (D.x1 - D.x0) * q), py = Y(D.y0 + (D.y1 - D.y0) * q + foot) - Sin(q * PI) * H.lift * PPU - 9; l.globalAlpha = 0.5 - i * 0.1; l.fillRect(Round(px) - 2, Round(py), 4, 2); } l.globalAlpha = 1; }
          }
        }
        static void sprPut(string k, int f, double d, double x, double y) { var im = SP[k][f]; l.drawImage(d < 0 ? im.f : im.n, x - ((int)im.w >> 1), y - im.h + 4); }   // its feet four rows above the edge
        static void kosPin(double x, double y, double a) {   // a little needle, an eye at its top
          l.globalAlpha = a * 0.9; l.fillStyle = "#08231c"; l.fillRect(x - 2, y - 1, 5, 6); l.fillRect(x - 1, y + 5, 3, 5); l.globalAlpha = a; l.fillStyle = KOS_GREEN[3]; l.fillRect(x - 1, y, 3, 1); l.fillRect(x - 1, y + 3, 3, 1); l.fillRect(x - 1, y, 1, 4); l.fillRect(x + 1, y, 1, 4); l.fillStyle = KOS_GREEN[2]; l.fillRect(x, y + 4, 1, 5); l.globalAlpha = 1;
        }
        static double kosHead(Foe e) => Round(e.r * 2.5) + 14;
        static void kosAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var D = s.kos; var C = CONFIG.props.koschei; var h = s.hero; double foot = CONFIG.bog.foot, x = Round(X(D.x)), y = Round(Y(D.y + foot)), taut = D.st == "bend" ? Min(1, D.t / 0.35) : 0, nx = x + (h.dirX < 0 ? -5 : 5), ny = y - 40; bool hold = D.st == "bend" || D.st == "snap";
          if (hold) {   // the shade of Кощей
            double up = D.st == "bend" ? Min(1, D.t / 0.4) : 1, q = D.st == "snap" ? D.t / C.gone : 0, Y0 = y - 132 + Round((1 - up) * 26 + Sin(s.t * 3) * 2); var im = SP["kosman"][D.st == "snap" ? 2 : D.t > 0.42 ? 1 : 0];
            l.globalAlpha = Max(0, 0.8 * up * (1 - q));
            if (D.st == "bend") { double sh = D.t > 0.42 ? Round(Sin(s.t * 60)) : 0; l.drawImage(im.n, x - 42 + sh, Y0); }
            else for (int i = 0; i < 7; i++) l.drawImage(im.n, i * 12, 0, 12, im.h, Round(x - 42 + i * 12 + (i - 3) * q * 9), Round(Y0 + q * q * (24 + i * 37 % 40)), 12, im.h);
            l.globalAlpha = 1;
          }
          foreach (var e in s.enemies) {
            if (e.kosM != D.id || e.dead) continue; double ex = Round(X(e.x)), ey = Round(Y(e.y)) - kosHead(e) + Round(Sin(s.t * 5 + e.id) * 1.4);
            if (hold) {   // a thread from the needle to each
              double dx = ex - nx, dy = ey + 4 - ny, n = Max(2, Round(Hypot(dx, dy) / 3)), sag = (1 - taut) * 16, f = s.t * 26; for (int i = 0; i <= n * (D.st == "bend" ? Min(1, D.t / 0.2) : 1); i++) { double u = i / n; l.globalAlpha = 0.85; l.fillStyle = KOS_GREEN[(i + Floor(f)) % 5 != 0 ? 2 : 3]; l.fillRect(Round(nx + dx * u), Round(ny + dy * u + Sin(u * PI) * sag), i % 2 != 0 ? 1 : 2, 1); }
              l.globalAlpha = 1;
            }
            kosPin(ex, ey, 1);
          }
          if (D.st == "duck") { var im = SP["kosduck"][(int)(Floor(s.t * 14) % 4)]; double z = Round(D.z * PPU); l.drawImage(D.ux < 0 ? im.f : im.n, x - 20, y - z - 20); }
          else if (D.st == "egg") {
            var im = SP["kosegg"][(int)(Floor(D.t * 11) % 4)]; double z = Round(D.z * PPU), ay = y - z - 22 + Round(Sin(s.t * 10) * 2); l.drawImage(im.n, x - 9, y - z - 13);
            for (int p = 0; p < 2; p++) { l.fillStyle = p != 0 ? "#ffffff" : "#08231c"; int o = p != 0 ? 0 : 1; l.fillRect(x - 1 - o, ay - 8 - o, 3 + o * 2, 6 + o); for (int j = 0; j < 4; j++) l.fillRect(x - 3 + j - o, ay - 2 + j, 7 - j * 2 + o * 2, 1 + o); }
          } else if (D.st == "lie") { var im = SP["kosneedle"][0]; l.drawImage(im.n, x - 8, y - 30 + Round(Sin(s.t * 4) * 1.5)); }
          else if (hold) {
            int f = D.st == "snap" ? 3 : D.t < 0.3 ? 0 : D.t < 0.58 ? 1 : 2; var im = SP["kosneedle"][f]; double q = D.st == "snap" ? D.t / C.gone : 0; glow(nx, ny, 26, "rgba(120,255,200,A)", D.st == "snap" ? 0.7 * (1 - q) : 0.35 + 0.4 * D.t);
            if (f < 3) l.drawImage(im.n, nx - 8, ny - 16); else if (q < 1) { l.globalAlpha = 1 - q; l.drawImage(im.n, 0, 0, 8, 28, Round(nx - 8 - q * 16), Round(ny - 16 + q * q * 34 - q * 14), 8, 28); l.drawImage(im.n, 8, 0, 8, 28, Round(nx + q * 16), Round(ny - 16 + q * q * 30 - q * 20), 8, 28); l.globalAlpha = 1; }
            if (D.st == "snap" && D.t < 0.12) { l.fillStyle = "#ffffff"; for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2, r = 8 + D.t * 220; for (int j = 0; j < 5; j++) l.fillRect(Round(nx + Cos(a) * (r + j * 3)), Round(ny + Sin(a) * (r + j * 3)), 2, 2); } }
          }
        }
        static void kosFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = Round(X(f.x)), y = Round(Y(f.y)), foot = CONFIG.bog.foot * PPU;
          if (f.type == "kosmark") {   // his death leaves him, a green spark that turns into a needle
            l.globalAlpha = 1 - q; for (int i = 0; i < 9; i++) { double a = i * 2.399 + f.k, r = 13 * (1 - e) + 2; l.fillStyle = KOS_GREEN[2 + i % 2]; l.fillRect(Round(x + Cos(a) * r), Round(y - 6 - e * 14 + Sin(a) * r), 2, 2); }
          } else if (f.type == "koswisp") {
            double x1 = X(f.x1), y1 = Y(f.y1); for (int i = 0; i < 6; i++) { double u = Max(0, e - i * 0.07); l.globalAlpha = 0.9 - i * 0.14; l.fillStyle = KOS_GREEN[i < 2 ? 3 : 2]; int w = i < 2 ? 3 : 2; l.fillRect(Round(x + (x1 - x) * u) - 1, Round(y - 12 + (y1 - y) * u - Sin(u * PI) * 14), w, w); }
          } else if (f.type == "kosfur") {
            l.globalAlpha = 1 - q * q; for (int i = 0; i < 26; i++) { double a = i * 2.399, r = (6 + i * 7 % 22) * e; int w = i % 3 != 0 ? 2 : 4; l.fillStyle = i % 4 != 0 ? "#f8f8ff" : "#a4a2c0"; l.fillRect(Round(x + Cos(a) * r), Round(y + foot - 10 + Sin(a) * r * 0.8 - Sin(q * PI) * 8 + q * 6), w, w - 1); }
          } else if (f.type == "kossplat") {
            l.globalAlpha = 1 - q; for (int i = 0; i < 18; i++) { double a = i / 18.0 * PI * 2 + i % 3, r = (5 + i * 5 % 15) * e, z = Sin(Min(1, q * 1.1) * PI) * (6 + i * 3 % 11); l.fillStyle = KOS_YOLK[i % 3]; l.fillRect(Round(x + Cos(a) * r), Round(y + foot + Sin(a) * r * 0.6 - z), 2, 2); }
          } else if (f.type == "kosfree") kosPin(x, y - 26 - Round(e * 16), 1 - q);
          else {   // kosrip: the thread snaps, his shade flies up out of him and is gone
            double H = Round(14 + f.r * 3); l.globalAlpha = 1 - q; for (int i = 0; i < 22; i++) { double u = i / 22.0, w = Max(1, Round((1 - u) * f.r * 1.5 * (1 - q * 0.6))), sw = Round(Sin(u * 6 + q * 9 + f.k) * 3 * e); l.fillStyle = KOS_GREEN[u < 0.35 ? 3 : u < 0.7 ? 2 : 1]; if ((i + f.k) % 5 != 0) l.fillRect(x - w + sw, Round(y + foot - u * H - e * 20), w * 2, 2); }
            l.fillStyle = "#ffffff"; for (int d = -1; d <= 1; d += 2) l.fillRect(x + d * 3 - 1, Round(y + foot - H * 0.55 - e * 20), 2, 2);
            for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2 + f.k; l.fillStyle = i % 2 != 0 ? KOS_GREEN[3] : "#ffffff"; l.fillRect(Round(x + Cos(a) * 16 * e), Round(y + Sin(a) * 11 * e), 2, 2); }
          }
          l.globalAlpha = 1;
        }
    }
}
