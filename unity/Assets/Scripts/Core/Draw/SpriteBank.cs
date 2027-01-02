// The game's sprites, as unity/Tools/spritebake.js baked them from src/sprites.js (Resources/Art/sprites.bytes).
// Each frame comes in the four forms render.js builds with PF.toCanvas: as drawn, flipped, and both in flat white
// (the flash of a hit).
using System;
using System.Collections.Generic;
using System.Text;

#pragma warning disable IDE1006
namespace Twilight.Core
{
    public sealed class SpriteImg
    {
        public int w, h;
        public HtmlCanvas n, f, wn, wf;   // normal, flipped, white, white flipped
        public uint[] rgba;               // the frame's pixels (premultiplied, opaque or empty), as n holds them
        // px[i] of the JavaScript pixel array: is there a pixel (it holds a colour string there, null where empty)
        public bool Solid(int i) => rgba[i] >> 24 != 0;
    }

    // a sprite's frames; render.js indexes them with numbers that are whole but typed as doubles
    public sealed class Frames : List<SpriteImg>
    {
        public Frames(int n) : base(n) { }
        public SpriteImg this[double i] => i >= 0 && i < Count && i == Math.Floor(i) ? base[(int)i] : null;
    }

    public static class SpriteBank
    {
        static Dictionary<string, Frames> all;
        static List<string> order;

        public static bool Loaded => all != null;
        // the names in the order of SPRITES in sprites.js
        public static IReadOnlyList<string> Names => order;
        public static bool Has(string name) => name != null && all.ContainsKey(name);
        public static Frames Get(string name) => name != null && all.TryGetValue(name, out var l) ? l : null;

        public static void Load(byte[] b)
        {
            int p = 0;
            int U8() => b[p++];
            int U16() { int v = b[p] | b[p + 1] << 8; p += 2; return v; }
            if (Encoding.ASCII.GetString(b, 0, 4) != "TWSP") throw new Exception("sprites.bytes: not a sprite bank");
            p = 4;
            int version = U16();
            if (version != 1) throw new Exception("sprites.bytes: version " + version);
            int count = U16();
            all = new Dictionary<string, Frames>(count);
            order = new List<string>(count);
            var pal = new uint[256];
            for (int s = 0; s < count; s++)
            {
                int nl = U8();
                string name = Encoding.UTF8.GetString(b, p, nl); p += nl;
                int frames = U16();
                var list = new Frames(frames);
                for (int f = 0; f < frames; f++)
                {
                    int w = U16(), h = U16(), P = U8();
                    for (int k = 1; k <= P; k++) { pal[k] = (uint)(b[p] | b[p + 1] << 8 | b[p + 2] << 16) | 0xFF000000u; p += 3; }
                    var img = new SpriteImg { w = w, h = h, rgba = new uint[w * h] };
                    for (int i = 0; i < w * h; i++) { int k = b[p++]; if (k != 0) img.rgba[i] = pal[k]; }
                    img.n = new HtmlCanvas(w, h); img.f = new HtmlCanvas(w, h); img.wn = new HtmlCanvas(w, h); img.wf = new HtmlCanvas(w, h);
                    for (int y = 0; y < h; y++)
                        for (int x = 0; x < w; x++)
                        {
                            uint c = img.rgba[y * w + x];
                            if (c == 0) continue;
                            img.n.px[y * w + x] = c; img.f.px[y * w + (w - 1 - x)] = c;
                            img.wn.px[y * w + x] = 0xFFFFFFFFu; img.wf.px[y * w + (w - 1 - x)] = 0xFFFFFFFFu;
                        }
                    list.Add(img);
                }
                all[name] = list;
                order.Add(name);
            }
        }
    }
}
