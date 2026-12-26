// `Parity appicon OUTDIR [HERO]`: the app icon from Core/Draw/AppIcon.cs as PNG files. OUTDIR/icon45.png is the HTML
// version's icon at 1 px a pixel (compare with js/appicon.js, which saves title.iconURL from Chromium); the rest are
// the files Assets/Art/Icon keeps: AppIcon.png (1024, opaque RGB as the App Store wants; the iOS and Android legacy
// icon and Unity's default),
// AdaptiveBack.png and AdaptiveFore.png (432, Android's adaptive icon: the scene, and the hero on clear).
using System;
using System.IO;
using Twilight.Core;

namespace Twilight.Parity
{
    static class Icon
    {
        public static int Write(string outDir, string hero = "hero")
        {
            string root = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".."));
            if (!SpriteBank.Loaded) SpriteBank.Load(File.ReadAllBytes(Path.Combine(root, "Assets", "Resources", "Art", "sprites.bytes")));
            Render.Init();
            Directory.CreateDirectory(outDir);
            Save(Path.Combine(outDir, "icon45.png"), AppIcon.Draw(hero));
            // 1024: one scene pixel of margin, 22 times, cut to 1024 (a third of a scene pixel off each edge)
            Save(Path.Combine(outDir, "AppIcon.png"), AppIcon.Scaled(AppIcon.Draw(hero, 1), 22, 1024), alpha: false);
            // 432 = 108 dp at xxxhdpi; the launcher shows the middle 72 dp, so 14 scene pixels of margin put the whole
            // 45 inside it: 73 × 6 = 438, cut to 432
            Save(Path.Combine(outDir, "AdaptiveBack.png"), AppIcon.Scaled(AppIcon.Draw(hero, 14, AppIcon.Layers.Scene), 6, 432));
            Save(Path.Combine(outDir, "AdaptiveFore.png"), AppIcon.Scaled(AppIcon.Draw(hero, 14, AppIcon.Layers.Hero), 6, 432));
            Console.WriteLine("icons in " + outDir);
            return 0;
        }

        // canvas pixels are premultiplied RGBA packed R | G << 8 | B << 16 | A << 24; PNG wants straight
        static void Save(string file, HtmlCanvas c, bool alpha = true)
        {
            int w = c.Width, h = c.Height; var rgba = new byte[w * h * 4];
            for (int i = 0; i < w * h; i++)
            {
                uint p = c.px[i]; int a = (int)(p >> 24);
                int Un(int v) => a == 0 ? 0 : Math.Min(255, (v * 255 + a / 2) / a);
                rgba[i * 4] = (byte)Un((int)(p & 255)); rgba[i * 4 + 1] = (byte)Un((int)(p >> 8 & 255)); rgba[i * 4 + 2] = (byte)Un((int)(p >> 16 & 255)); rgba[i * 4 + 3] = (byte)a;
            }
            if (!alpha) for (int i = 0; i < w * h; i++) if (rgba[i * 4 + 3] != 255) throw new Exception(file + ": not opaque at pixel " + i);
            Pixels.Png(file, w, h, rgba, alpha);
        }
    }
}
