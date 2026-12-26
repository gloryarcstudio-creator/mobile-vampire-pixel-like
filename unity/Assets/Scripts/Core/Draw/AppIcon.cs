// The app icon: title.js iconURL (the moon over a parapet at dusk, the hero on the wall walk), 45×45 scene pixels.
// `pad` widens the scene on every side (the sky, the merlons and the wall go on), for the launchers that crop an
// icon's edges: Android's adaptive icons show only the middle two thirds of their layers. `layers` splits it into an
// adaptive icon's background (the scene) and foreground (the hero on clear, so the launcher can move it a little).
// With pad 0 and both layers it is the HTML version's icon pixel for pixel. Tools: `Parity appicon OUTDIR` writes the
// PNGs in Assets/Art/Icon; Assets/Editor/ProjectSetup.cs gives them to the player settings.
using System;
using static Twilight.Core.JsMath;

namespace Twilight.Core
{
    public static class AppIcon
    {
        public const int S = 45;
        public enum Layers { All, Scene, Hero }

        static readonly double[] BAYER = { 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 };
        static double bay(int x, int y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
        static readonly string[] SKY = { "#0d0720", "#140b2a", "#1c1036", "#271442", "#36184c", "#4b1f52", "#672853", "#86334e", "#a84a40" };
        static int Mod(int a, int n) => ((a % n) + n) % n;

        public static HtmlCanvas Draw(string heroSprite = "hero", int pad = 0, Layers layers = Layers.All)
        {
            int N = S + 2 * pad;
            var c = new HtmlCanvas(N, N);
            var x = c.getContext("2d"); x.imageSmoothingEnabled = false;
            x.translate(pad, pad);   // scene coordinates: the 45×45 of the HTML icon from 0, the margins below 0 and past 45
            if (layers != Layers.Hero)
            {
                for (int py = -pad; py < S + pad; py++)
                    for (int qx = -pad; qx < S + pad; qx++)
                    {
                        double t = Min(1, Max(0, py) / 34.0) * (SKY.Length - 1);
                        x.fillStyle = SKY[(int)Max(0, Min(SKY.Length - 1, Floor(t + bay(qx, py) - 0.25)))]; x.fillRect(qx, py, 1, 1);
                    }
                const int mx = 31, my = 12, mr = 8;
                for (int py = 0; py < 24; py++)
                    for (int qx = 18; qx < S; qx++)
                    {
                        double dx = qx + 0.5 - mx, dy = py + 0.5 - my, r = Hypot(dx, dy);
                        if (r <= mr) x.fillStyle = -(dx * 0.75 + dy * 0.45) / mr + (1 - r / mr) * 0.6 + bay(qx, py) * 0.5 > 0.3 ? "#fbf1d6" : "#d9c79c";
                        else if (r < mr + 5 && (1 - (r - mr) / 5) * 0.7 > bay(qx, py)) x.fillStyle = "#4e3270";
                        else continue;
                        x.fillRect(qx, py, 1, 1);
                    }
                foreach (var (cx, cy, cr) in new[] { (-3.0, -2.0, 1.8), (2.0, 2.0, 1.5) })
                {
                    x.fillStyle = "#c4ae84"; x.beginPath(); x.arc(mx + cx, my + cy, cr, 0, 7); x.fill();
                }
                for (int qx = -pad; qx < S + pad; qx++)
                {
                    bool merlon = Mod(qx + 2, 9) < 5;
                    x.fillStyle = "#3b3052"; x.fillRect(qx, merlon ? 30 : 33, 1, 4);
                    x.fillStyle = "#7a5a72"; x.fillRect(qx, merlon ? 30 : 33, 1, 1);
                    x.fillStyle = "#6e5c86"; x.fillRect(qx, 37, 1, 1);
                    for (int py = 38; py < S + pad; py++)
                    {
                        x.fillStyle = (py - 38) % 3 == 2 || Mod(qx + (py - 38) / 3 % 2 * 3, 7) == 6 ? "#1e1730" : "#3f3456";
                        x.fillRect(qx, py, 1, 1);
                    }
                }
            }
            if (layers != Layers.Scene)
            {
                var sp = Render.sprite(heroSprite, 4); var ss = Render.spriteSize(heroSprite);
                x.drawImage(sp, Round(S / 2.0 - ss.w / 2) - 3, 38 - ss.h);
            }
            return c;
        }

        // the scene scaled up `px` times, pixel for pixel, then cut to `size` around its middle (0: no cut)
        public static HtmlCanvas Scaled(HtmlCanvas scene, int px, int size = 0)
        {
            int full = scene.Width * px; if (size <= 0) size = full;
            int off = (full - size) / 2;
            var o = new HtmlCanvas(size, size);
            for (int y = 0; y < size; y++)
                for (int xx = 0; xx < size; xx++)
                {
                    int sx = (xx + off) / px, sy = (y + off) / px;
                    if (sx >= 0 && sy >= 0 && sx < scene.Width && sy < scene.Height) o.px[y * size + xx] = scene.px[sy * scene.Width + sx];
                }
            return o;
        }
    }
}
