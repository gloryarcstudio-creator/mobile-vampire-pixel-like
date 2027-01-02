// title.js: the title scene over the main menu. A dusk sky with a moon, mountains and a dark forest beyond the
// rampart; the chosen hero stands on the wall walk beside a banner, torches flicker on the parapet, bats cross the moon
// and eyes blink in the trees. Drawn into a low-res canvas (2 panel pixels a scene pixel) so it matches the field.
using System;
using System.Collections.Generic;
using Twilight.Core;
using Unity.Collections;
using UnityEngine;
using UnityEngine.UIElements;

namespace Twilight.App
{
    public sealed class TitleArt
    {
        static readonly double[] BAYER = { 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 };
        static double bay(int x, int y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
        static readonly string[] SKY = { "#0d0720", "#140b2a", "#1c1036", "#271442", "#36184c", "#4b1f52", "#672853", "#86334e", "#a84a40" };
        static double hash(double a, double b) { double v = Math.Sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.Floor(v); }
        const int PX = 2;   // panel pixels per scene pixel

        sealed class Layout
        {
            public int horizon, forest, walk, mx, my, mr, mW, mH, mStep, mOff, heroX, banner;
            public List<int> torches;
        }

        static Layout layout(int W, int H)
        {
            int walk = H - 13;
            var L = new Layout
            {
                horizon = walk - 6, forest = walk - 4, walk = walk,
                mx = W - 28, my = 27, mr = 11,             // low over the mountains, clear of the title
                mW = 7, mH = 7, mStep = 12, mOff = 3,      // a merlon is centred on every 12th pixel
                heroX = (int)Math.Round(W * 0.25), banner = (int)Math.Round(W * 0.07), torches = new List<int>(),
            };
            foreach (var f in new[] { 0.45, 0.72, 0.92 }) { int x = (int)Math.Round(W * f / 12) * 12; if (x < W - 2) L.torches.Add(x); }
            return L;
        }

        static uint Col(string hex)
        {
            int n = Convert.ToInt32(hex.Substring(1), 16);
            return (uint)(n >> 16 & 255) | (uint)(n >> 8 & 255) << 8 | (uint)(n & 255) << 16 | 0xff000000u;
        }

        // ---- the still layer: sky, moon, mountains, forest, parapet, wall ----
        static HtmlCanvas stillLayer(int W, int H)
        {
            var c = new HtmlCanvas(W, H);
            var d = c.px;
            void put(int px, int py, string hex) { if (px < 0 || py < 0 || px >= W || py >= H) return; d[py * W + px] = Col(hex); }
            var L = layout(W, H);
            // sky: a dithered ramp from night at the top to embers at the horizon
            for (int py = 0; py < H; py++) for (int px = 0; px < W; px++)
                {
                    double t = Math.Min(1, (double)py / L.horizon) * (SKY.Length - 1);
                    put(px, py, SKY[Math.Max(0, Math.Min(SKY.Length - 1, (int)Math.Floor(t + bay(px, py) - 0.25)))]);
                }
            // moon glow, then the moon: lit from the low sun on the left, a few craters
            int mx = L.mx, my = L.my, mr = L.mr;
            for (int py = my - mr - 9; py <= my + mr + 9; py++) for (int px = mx - mr - 9; px <= mx + mr + 9; px++)
                {
                    double r = Math.Sqrt((px + 0.5 - mx) * (px + 0.5 - mx) + (py + 0.5 - my) * (py + 0.5 - my));
                    if (r > mr && r < mr + 9 && (1 - (r - mr) / 9) * 0.75 > bay(px, py)) put(px, py, r < mr + 4 ? "#5a3a78" : "#3e2662");
                }
            var craters = new[] { (-4.0, -3.0, 2.6), (3.0, 2.0, 2.0), (-1.0, 5.0, 1.6), (5.0, -5.0, 1.4), (-6.0, 3.0, 1.2) };
            for (int py = my - mr; py <= my + mr; py++) for (int px = mx - mr; px <= mx + mr; px++)
                {
                    double dx = px + 0.5 - mx, dy = py + 0.5 - my, r = Math.Sqrt(dx * dx + dy * dy);
                    if (r > mr) continue;
                    double lit = -(dx * 0.75 + dy * 0.45) / mr + (1 - r / mr) * 0.6;
                    string col = lit + bay(px, py) * 0.5 > 0.55 ? "#fbf1d6" : lit + bay(px, py) * 0.5 > 0.05 ? "#ecdcb4" : "#cbb68c";
                    foreach (var (cx, cy, cr) in craters)
                    {
                        double q = Math.Sqrt((dx - cx) * (dx - cx) + (dy - cy) * (dy - cy));
                        if (q < cr) col = q < cr - 0.8 && dx - cx < 0 ? "#b09c74" : "#c4ae84";
                    }
                    if (r > mr - 1 && dx > 0) col = "#b9a47c";
                    put(px, py, col);
                }
            // far mountains with a sunset rim along the ridge
            double ridge(int px) => L.horizon - 9 - 6 * Math.Abs(Math.Sin(px * 0.045 + 1.3)) - 3 * Math.Abs(Math.Sin(px * 0.13 + 0.4)) - 1.5 * hash(px >> 1, 3);
            for (int px = 0; px < W; px++)
            {
                int top = (int)Math.Round(ridge(px));
                for (int py = top; py < H; py++) put(px, py, py == top ? "#5a2d58" : py == top + 1 && bay(px, py) > 0.4 ? "#41234e" : "#2a173e");
            }
            // nearer hills
            double hill(int px) => L.horizon - 3 - 3 * Math.Sin(px * 0.07 + 2) - 1.5 * Math.Sin(px * 0.19);
            for (int px = 0; px < W; px++) for (int py = (int)Math.Round(hill(px)); py < H; py++) put(px, py, (py + px) % 7 == 0 && py < hill(px) + 2 ? "#2a173e" : "#1f1232");
            // the forest beyond the wall: rows of pines
            for (int row = 0; row < 2; row++)
            {
                int @base = L.forest + row * 3, step = row > 0 ? 5 : 4;
                string col = row > 0 ? "#120a20" : "#170d28";
                for (int tx = -4 + row * 2; tx < W + 4; tx += step + (int)Math.Floor(hash(tx, row) * 3))
                {
                    int th = 6 + (int)Math.Floor(hash(tx, row + 7) * 7) + row * 2;
                    for (int k = 0; k < th; k++)
                    {
                        int half = (int)Math.Floor(k * 0.42 + (k % 3 == 2 ? 0.9 : 0));
                        for (int q = -half; q <= half; q++) put(tx + q, @base - th + k, col);
                    }
                    put(tx, @base - th - 1, col);
                }
                for (int py = @base; py < H; py++) for (int px = 0; px < W; px++) put(px, py, col);
            }
            // the parapet: merlons along the far edge of the wall walk
            for (int px = 0; px < W; px++)
            {
                int m = (px + L.mOff) % L.mStep; bool merlon = m < L.mW;
                int top = merlon ? L.walk - L.mH : L.walk - 2;
                for (int py = top; py < L.walk; py++)
                {
                    string col = "#3b3052";
                    if (py == top) col = "#7a5a72";                                        // the last of the sunset on the stone
                    else if (merlon && (m == 0 || m == L.mW - 1)) col = "#2c2440";
                    else if ((py - top) % 3 == 0 && merlon) col = "#30273f";
                    put(px, py, col);
                }
            }
            // wall walk and the inner face of the wall: staggered bricks, darker towards the bottom
            for (int px = 0; px < W; px++)
            {
                put(px, L.walk, "#6e5c86"); put(px, L.walk + 1, "#544468");
                for (int py = L.walk + 2; py < H; py++)
                {
                    int row = (py - L.walk - 2) / 3, off = row % 2 != 0 ? 3 : 0, bx = (px + off) % 7, by = (py - L.walk - 2) % 3;
                    double deep = (double)(py - L.walk) / (H - L.walk);
                    string col = by == 2 || bx == 6 ? "#1e1730" : by == 0 && bx < 5 ? (deep < 0.5 ? "#4e4266" : "#3e3456") : (deep < 0.5 ? "#3f3456" : "#2f2744");
                    if (deep > 0.75 && bay(px, py) < deep - 0.6) col = "#1a1428";
                    if (hash(Math.Floor((px + off) / 7.0), row) > 0.86 && by < 2 && bx < 6) col = "#352b4a";   // an odd darker stone
                    put(px, py, col);
                }
            }
            return c;
        }

        // a dithered warm glow: a few prebuilt radii picked by the flicker
        static List<HtmlCanvas> glows;
        static void MakeGlows()
        {
            if (glows != null) return;
            glows = new List<HtmlCanvas>();
            for (int r = 5; r <= 10; r++)
            {
                var c = new HtmlCanvas(r * 2 + 1, r * 2 + 1);
                var x = c.getContext();
                for (int py = 0; py <= r * 2; py++) for (int px = 0; px <= r * 2; px++)
                    {
                        double q = Math.Sqrt((px - r) * (px - r) + (py - r) * (py - r)) / r;
                        if (q < 1 && (1 - q) * 0.85 > bay(px, py)) { x.fillStyle = q < 0.45 ? "rgba(255,190,110,.42)" : "rgba(255,140,70,.28)"; x.fillRect(px, py, 1, 1); }
                    }
                glows.Add(c);
            }
        }

        sealed class Star { public int x, y; public double ph, sp; public bool big; }
        sealed class Eye { public int x, y; public bool red; public double ph; }
        sealed class Bat { public double off, y, sp, ph; }

        public readonly VisualElement element;
        HtmlCanvas cvs, still;
        Ctx2D ctx;
        Texture2D tex;
        int W, H;
        string hero = "hero";
        Layout L;
        double t0, last = -1e9;
        readonly List<Star> stars = new List<Star>();
        readonly List<Eye> eyes = new List<Eye>();
        readonly List<Bat> bats = new List<Bat>();
        static readonly int[][] BAT_UP = { new[] { 0, 0 }, new[] { 4, 0 }, new[] { 1, 1 }, new[] { 2, 1 }, new[] { 3, 1 }, new[] { 2, 2 } };
        static readonly int[][] BAT_DN = { new[] { 1, 1 }, new[] { 2, 1 }, new[] { 3, 1 }, new[] { 0, 2 }, new[] { 4, 2 }, new[] { 2, 2 } };

        public TitleArt()
        {
            element = new VisualElement { name = "titleArt", pickingMode = PickingMode.Ignore };
            MakeGlows();
        }

        // the scene for this hero, starting now
        public void Mount(string heroSprite)
        {
            hero = heroSprite ?? "hero";
            t0 = Time.realtimeSinceStartupAsDouble * 1000; last = -1e9;
            W = 0;
        }

        void build(int w, int h)
        {
            W = w; H = h;
            cvs = new HtmlCanvas(W, H); ctx = cvs.getContext();
            L = layout(W, H); still = stillLayer(W, H);
            stars.Clear();
            for (int i = 0; i < (int)Math.Round(W / 6.0); i++)
            {
                int sx = (int)Math.Floor(hash(i, 1) * W), sy = (int)Math.Floor(hash(i, 2) * (L.horizon - 16));
                if (Math.Sqrt((sx - L.mx) * (sx - L.mx) + (sy - L.my) * (sy - L.my)) < L.mr + 8) continue;
                stars.Add(new Star { x = sx, y = sy, ph = hash(i, 3) * 6.28, sp = 0.8 + hash(i, 4) * 2, big = hash(i, 5) > 0.9 });
            }
            eyes.Clear();
            for (int i = 0; i < 5; i++) eyes.Add(new Eye { x = (int)Math.Floor(W * (0.1 + 0.8 * hash(i, 9))), y = L.forest - 1 - (int)Math.Floor(hash(i, 8) * 3), red = i % 2 == 0, ph = hash(i, 10) * 9 });
            bats.Clear();
            for (int i = 0; i < 3; i++) bats.Add(new Bat { off = hash(i, 12) * (W + 40), y = 24 + hash(i, 13) * 14, sp = 9 + hash(i, 14) * 6, ph = hash(i, 15) * 6 });
            if (tex != null) UnityEngine.Object.Destroy(tex);
            tex = new Texture2D(W, H, TextureFormat.RGBA32, false) { filterMode = FilterMode.Point, wrapMode = TextureWrapMode.Clamp, name = "Title" };
            element.style.backgroundImage = new StyleBackground(Background.FromTexture2D(tex));
        }

        void px1(int x, int y, string c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); }

        // once a frame while the menu shows (about 30 times a second is plenty)
        public void Tick()
        {
            if (element.panel == null) return;
            float cw = element.resolvedStyle.width, ch = element.resolvedStyle.height;
            if (!(cw > 0) || !(ch > 0)) return;
            double now = Time.realtimeSinceStartupAsDouble * 1000;
            int w = Math.Max(80, (int)Math.Round(cw / PX)), h = Math.Max(56, (int)Math.Round(ch / PX));
            if (w != W || h != H) build(w, h);
            else if (now - last < 30) return;
            last = now;
            double t = (now - t0) / 1000;
            Array.Copy(still.px, cvs.px, still.px.Length);
            // stars twinkle
            foreach (var s in stars)
            {
                double v = 0.5 + 0.5 * Math.Sin(t * s.sp + s.ph);
                if (v < 0.15) continue;
                px1(s.x, s.y, v > 0.7 ? "#fff6d8" : "#a99ad0");
                if (s.big && v > 0.8) { px1(s.x - 1, s.y, "#8f80b8"); px1(s.x + 1, s.y, "#8f80b8"); px1(s.x, s.y - 1, "#8f80b8"); px1(s.x, s.y + 1, "#8f80b8"); }
            }
            // a falling star now and then
            double fs = t % 9;
            if (fs < 0.7)
            {
                double k = Math.Floor(t / 9), sx = W * (0.15 + 0.5 * hash(k, 21)), sy = 4 + 8 * hash(k, 22), p = fs / 0.7;
                for (int i = 0; i < 6; i++) px1((int)Math.Round(sx + p * 34 - i), (int)Math.Round(sy + p * 14 - i * 0.4), i == 0 ? "#fffbe8" : i < 3 ? "#cdbfff" : "#6e5c9e");
            }
            // bats crossing the sky, flapping
            foreach (var b in bats)
            {
                int bx = (int)Math.Round((b.off + t * b.sp) % (W + 40) - 20), by = (int)Math.Round(b.y + Math.Sin(t * 1.7 + b.ph) * 3);
                ctx.fillStyle = "#07040e";
                foreach (var d in Math.Sin(t * 14 + b.ph) > 0 ? BAT_UP : BAT_DN) ctx.fillRect(bx + d[0], by + d[1], 1, 1);
            }
            // eyes in the trees, blinking
            foreach (var e in eyes)
            {
                double cyc = (t + e.ph) % 4.3;
                if (cyc < 0.16 || (cyc > 2.1 && cyc < 2.4 && e.red)) continue;
                string c = e.red ? "#ff4b3a" : "#ffd23f";
                px1(e.x, e.y, c); px1(e.x + 2, e.y, c);
            }
            // mist drifting along the treeline
            ctx.fillStyle = "rgba(160,130,200,.30)";
            for (int py = L.forest - 5; py < L.walk - 1; py++) for (int qx = 0; qx < W; qx++)
                {
                    double dens = 0.35 + 0.3 * Math.Sin(qx * 0.09 + t * 0.35 + py * 0.6) + 0.25 * Math.Sin(qx * 0.023 - t * 0.2) - Math.Abs(py - (L.forest - 2)) * 0.09;
                    if (dens > bay(qx, py) + 0.15) ctx.fillRect(qx, py, 1, 1);
                }
            // torches on the merlons: a glow, a sconce and a flickering flame
            for (int i = 0; i < L.torches.Count; i++)
            {
                int tx = L.torches[i];
                double fl = Math.Sin(t * 9 + i * 2) * 0.5 + Math.Sin(t * 23 + i) * 0.5; int ty = L.walk - L.mH - 1;
                var g = glows[Math.Max(0, Math.Min(glows.Count - 1, (int)Math.Round(3 + fl * 2)))];
                ctx.globalCompositeOperation = "lighter";
                ctx.drawImage(g, tx - (g.Width >> 1), ty - 2 - (g.Height >> 1));
                ctx.globalCompositeOperation = "source-over";
                ctx.fillStyle = "#1a1220"; ctx.fillRect(tx - 1, ty, 3, 1); ctx.fillRect(tx, ty + 1, 1, 2);
                int fh = 3 + (int)Math.Round(fl + 1);
                for (int k = 0; k < fh; k++)
                {
                    int w2 = k < fh - 2 ? 3 : 1, sway = k > 1 ? (int)Math.Round(Math.Sin(t * 12 + k + i)) * (k > 2 ? 1 : 0) : 0;
                    ctx.fillStyle = k == 0 ? "#ff6a2a" : k < fh - 1 ? "#ffb347" : "#fff1a0";
                    ctx.fillRect(tx - (w2 >> 1) + sway, ty - 1 - k, w2, 1);
                }
                px1(tx, ty - 2, "#fff1a0");
            }
            // the banner beside the hero, flapping in the wind
            int bp = L.banner, top = L.walk - 30;
            ctx.fillStyle = "#2a1a14"; ctx.fillRect(bp, top, 1, 30);
            px1(bp, top - 1, "#ffd54a");
            for (int fx = 0; fx < 12; fx++)
            {
                int wave = (int)Math.Round(Math.Sin(t * 4 - fx * 0.6) * (fx / 11.0) * 1.6), len = 9 - fx / 4;
                for (int fy = 0; fy < len; fy++)
                {
                    bool edge = fy == 0 || fy == len - 1 || fx == 11;
                    bool shade = Math.Sin(t * 4 - fx * 0.6 + 0.8) > 0.35;
                    px1(bp + 1 + fx, top + 1 + fy + wave, edge ? "#c9902a" : shade ? "#86202e" : "#b8343e");
                }
            }
            // a crescent sewn on the cloth
            int cwv = (int)Math.Round(Math.Sin(t * 4 - 3) * 0.6);
            px1(bp + 5, top + 3 + cwv, "#ffd54a"); px1(bp + 4, top + 4 + cwv, "#ffd54a"); px1(bp + 4, top + 5 + cwv, "#ffd54a"); px1(bp + 5, top + 6 + cwv, "#ffd54a");
            // the hero on the wall walk, idling
            var sp = Render.sprite(hero, 4 + Math.Floor(t / 0.6) % 2); var ss = Render.spriteSize(hero);
            ctx.drawImage(sp, L.heroX - ((int)ss.w >> 1), L.walk + 1 - ss.h);
            // onto the texture, rows turned over
            var dst = tex.GetPixelData<uint>(0);
            for (int y = 0; y < H; y++) NativeArray<uint>.Copy(cvs.px, (H - 1 - y) * W, dst, y * W, W);
            tex.Apply(false, false);
        }
    }
}
