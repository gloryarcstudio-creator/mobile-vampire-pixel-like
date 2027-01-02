// render.js lines 2522–2614, by hand: elite looks (scale, glow colour, sign), soft glows, the night's light pools and
// the outlined digit glyphs (DIGITS and GLYPH_SIGNS come from sprites.js)
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // elite gifts: aura colour and a tiny 5×5 sign next to the crown
        static double eliteScale(string name) => SP[name][0].w > 24 ? 1.5 : 2;   // an elite is drawn this much bigger than its kind
        const double BOUND_S = 0.5;   // one bound of a foe sent on by the tabor (its `surge`) or let out from under a wrong thimble, s
        static readonly JsMap<string> ELITE_GLOW = new JsMap<string> { ["photo"] = "255,226,170", ["gossip"] = "255,110,140", ["weep"] = "120,190,255", ["brush"] = "255,130,210", ["rope"] = "255,190,70", ["stilt"] = "255,150,60", ["thimble"] = "200,214,255", ["mantle"] = "255,90,120", ["balloon"] = "255,120,190", ["lapta"] = "225,255,110", ["door"] = "130,150,255", ["matry"] = "255,120,90", ["toy"] = "240,176,70", ["swift"] = "120,220,255", ["ward"] = "140,180,255", ["volatile"] = "255,90,60", ["leader"] = "150,235,110", ["mend"] = "255,140,200", ["frost"] = "215,242,255", ["shade"] = "175,120,255", ["bind"] = "255,178,64", ["viscous"] = "255,226,150", ["twins"] = "214,170,255", ["glutton"] = "205,235,60", ["charm"] = "90,230,190", ["gyre"] = "214,190,150", ["shackle"] = "170,184,220", ["hurler"] = "255,150,90", ["rewind"] = "255,110,220", ["burr"] = "200,110,215", ["leech"] = "235,60,95", ["tabor"] = "255,205,60", ["swap"] = "110,235,240" };
        static readonly JsMap<(string c, string[] rows)> ELITE_SIGN = new JsMap<(string c, string[] rows)> {
            ["swift"] = ("#8ae0ff", new[] { "1.1..", ".1.1.", "..1.1", ".1.1.", "1.1.." }),     // »
            ["ward"] = ("#b0d0ff", new[] { "11111", "1...1", "1...1", ".1.1.", "..1.." }),      // a shield
            ["volatile"] = ("#ff7a4a", new[] { "..1..", ".11..", ".111.", "11111", ".111." }),  // a flame
            ["leader"] = ("#9af06c", new[] { "1....", "111..", "11111", "111..", "1...." }),    // a pennant
            ["mend"] = ("#ff9ad0", new[] { "..1..", "..1..", "11111", "..1..", "..1.." }),      // a healer's cross
            ["frost"] = ("#dff6ff", new[] { "1.1.1", ".111.", "11.11", ".111.", "1.1.1" }),     // a snowflake
            ["shade"] = ("#c9a6ff", new[] { ".111.", "11...", "11...", "11...", ".111." }),     // a crescent
            ["bind"] = ("#ffc45a", new[] { "111..", "1.1..", "11111", "..1.1", "..111" }),      // two links of a chain
            ["viscous"] = ("#ffe29a", new[] { "11111", ".111.", "..1..", ".1.1.", "11111" }),   // an hourglass
            ["twins"] = ("#dcb0ff", new[] { ".1.1.", "11111", ".1.1.", ".1.1.", "1.1.1" }),     // two of a kind, hand in hand
            ["glutton"] = ("#d6f04a", new[] { "11111", "1.1.1", ".....", "1.1.1", "11111" }),   // open jaws, teeth top and bottom
            ["charm"] = ("#7ff0c8", new[] { ".111.", "11.11", "1.1.1", "11.11", ".111." }),     // a rune in a ring, as cut on its stone
            ["gyre"] = ("#d6be96", new[] { ".1.1.", "1...1", "..1..", "1...1", ".1.1." }),      // stones round a heart
            ["shackle"] = ("#b8c4e0", new[] { ".111.", "1...1", ".111.", "..1..", ".111." }),   // a cuff with a link hanging off it
            ["hurler"] = ("#ff9a5a", new[] { ".111.", "1...1", "1...1", "..1.1", "...11" }),   // an arc with an arrow's head: a throw
            ["rewind"] = ("#ff8ae6", new[] { "1..11", "1.111", "11111", "1.111", "1..11" }),
            ["burr"] = ("#d878d8", new[] { ".1.1.", "..1..", ".111.", "11111", ".111." }),   // a burr with its tuft   // back to the start: a bar and a triangle pointing at it
            ["leech"] = ("#ff5a7e", new[] { "1...1", ".1.1.", "..1..", ".111.", ".111." }),   // a mouth drawing a drop in
            ["tabor"] = ("#ffd23c", new[] { "1.1.1", ".111.", "11.11", ".111.", "1.1.1" }),   // a tambourine, jingles round it
            ["photo"] = ("#ffe0a0", new[] { ".11..", "11111", "11.11", "11111", "....." }),   // a box with an eye
            ["gossip"] = ("#ff6a8a", new[] { ".111.", "11111", ".111.", ".1...", "1...." }),   // a bubble with a word in it
            ["weep"] = ("#7cc4ff", new[] { "11.11", ".1.1.", ".....", ".111.", "1...1" }),   // a crying face
            ["brush"] = ("#ff8ad0", new[] { ".111.", ".111.", "..1..", "11111", ".1.1." }),   // a little man
            ["rope"] = ("#ffd24a", new[] { ".111.", "1...1", "1.1.1", "1.1.1", "1...1" }),   // somebody under a rope
            ["stilt"] = ("#ffb060", new[] { "..1..", ".111.", ".1.1.", "1...1", "1...1" }),   // somebody up on two long legs
            ["thimble"] = ("#dfe8ff", new[] { ".111.", ".1.1.", ".111.", "11111", "11.11" }),   // a thimble, somebody under it
            ["mantle"] = ("#ff5a78", new[] { "11...", "111..", ".111.", ".1111", "..111" }),   // a train sweeping away, wider to the hem
            ["balloon"] = ("#ff8ac8", new[] { ".111.", "1.111", "11111", ".111.", "..1.." }),   // a balloon, a glint on it
            ["lapta"] = ("#e6ff6a", new[] { "1...1", "...11", "..11.", ".11..", "11..." }),   // a bat and a ball
            ["door"] = ("#9ab0ff", new[] { ".111.", "1...1", "1.1.1", "1.1.1", "1...1" }),   // a doorway, somebody in it
            ["matry"] = ("#ff9a7a", new[] { ".111.", ".1.1.", ".111.", "11111", "11111" }),   // a nesting doll
            ["toy"] = ("#ffce5a", new[] { "11.11", "1.1.1", "11.11", "..1..", "..1.." }),   // a wind-up key
            ["swap"] = ("#8af0f4", new[] { ".1...", "1111.", ".....", ".1111", "...1." }),   // two arrows passing each other
        };
        static void eliteSign(string tr, double x, double y)
        {
            var (c, rows) = ELITE_SIGN[tr];
            l.fillStyle = "#120a1c"; l.fillRect(x - 1, y - 1, 7, 7);
            l.fillStyle = c;
            for (int j = 0; j < rows.Length; j++) for (int i = 0; i < 5; i++) if (rows[j][i] == '1') l.fillRect(x + i, y + j, 1, 1);
        }

        // soft glows are pre-rendered once per (colour, radius) and stamped with globalAlpha
        static readonly Dictionary<string, HtmlCanvas> glowCache = new Dictionary<string, HtmlCanvas>();
        static string ReplaceA(string color, string v) { int i = color.IndexOf('A'); return i < 0 ? color : color.Substring(0, i) + v + color.Substring(i + 1); }
        static void glow(double x, double y, double r, string color, double a)
        {
            r = Max(1, Round(r));
            var key = color + JsNum.ToString(r);
            if (!glowCache.TryGetValue(key, out var c))
            {
                if (glowCache.Count > 256) glowCache.Clear();
                c = new HtmlCanvas(); c.width = c.height = r * 2;
                var gc = c.getContext("2d"); var g = gc.createRadialGradient(r, r, 0, r, r, r);
                g.addColorStop(0, ReplaceA(color, "1")); g.addColorStop(1, ReplaceA(color, "0"));
                gc.fillStyle = g; gc.fillRect(0, 0, r * 2, r * 2);
                glowCache[key] = c;
            }
            var ga = l.globalAlpha;
            l.globalAlpha = ga * Max(0, Min(1, a));
            l.drawImage(c, Round(x) - r, Round(y) - r);
            l.globalAlpha = ga;
        }

        // Night lighting. After dusk a darkness layer covers the field and light pools are cut out of it: the hero's torch,
        // fire, magic, gems, chests, glowing foes. Pools are banded with an ordered dither so they read as pixel art, and
        // cached per radius.
        static readonly double[] BAYER = { 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 };
        static readonly Dictionary<double, HtmlCanvas> lightCache = new Dictionary<double, HtmlCanvas>();
        static HtmlCanvas lightSprite(double r)
        {
            if (lightCache.TryGetValue(r, out var c)) return c;
            if (lightCache.Count > 96) lightCache.Clear();
            var n = r * 2;
            c = new HtmlCanvas(); c.width = c.height = n;
            var g = c.getContext("2d"); var img = g.createImageData(n, n); var D = img.data;
            for (int y = 0; y < n; y++) for (int x = 0; x < n; x++)
            {
                var d = Hypot(x + 0.5 - r, (y + 0.5 - r) / 0.8) / r;   // a little flattened, lying on the ground
                if (d >= 1) continue;
                var band = Min(3, Floor(3 * Pow(1 - d, 0.75) + BAYER[(y & 3) * 4 + (x & 3)] / 16));
                int i = (y * img.width + x) * 4 + 3;
                if (x < img.width && y < img.height) D[i] = (byte)(band * 85);
            }
            g.putImageData(img, 0, 0);
            lightCache[r] = c;
            return c;
        }

        // outlined 3x5 digit glyphs, cached per colour and size
        static readonly string[] DIGITS = {
            "111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001",
            "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111",
        };
        static readonly JsMap<string> GLYPH_SIGNS = new JsMap<string> { ["+"] = "000010111010000", ["%"] = "101001010100101", ["×"] = "000101010101000", ["-"] = "000000111000000" };   // for «+12%» and «×100» over the hero
        static readonly Dictionary<string, HtmlCanvas> glyphCache = new Dictionary<string, HtmlCanvas>();
        static HtmlCanvas glyph(string ch, string color, double k)
        {
            var key = ch + color + JsNum.ToString(k);
            if (!glyphCache.TryGetValue(key, out var c))
            {
                c = new HtmlCanvas(); c.width = 3 * k + 2; c.height = 5 * k + 2;
                var g = c.getContext("2d"); int di = ch[0] - 48;
                var d = GLYPH_SIGNS[ch] ?? (di >= 0 && di < 10 ? DIGITS[di] : null);
                if (d != null)
                    for (int pass = 0; pass < 2; pass++) for (int i = 0; i < 15; i++) if (d[i] == '1')
                    {
                        var dx = 1 + (i % 3) * k; var dy = 1 + Floor(i / 3.0) * k;
                        if (pass == 0) { g.fillStyle = "#120a1c"; g.fillRect(dx - 1, dy - 1, k + 2, k + 2); }
                        else { g.fillStyle = color; g.fillRect(dx, dy, k, k); }
                    }
                glyphCache[key] = c;
            }
            return c;
        }
        static readonly string[] STREAK_TINT = { "#ffd54a", "#ffd54a", "#ffa040", "#ff6a5a", "#ff6a5a", "#d9a0ff", "#d9a0ff" };   // Серия: by the mark, gold to violet
        static void digits(double x, double y, double n, string color, double k = 1) => digits(x, y, JsNum.ToString(n), color, k);
        static void digits(double x, double y, string str, string color, double k = 1)
        {
            var w = (str.Length * 4 - 1) * k;
            var cx = Round(x - w / 2); var py = Round(y);
            foreach (var ch in StringInfoChars(str)) { l.drawImage(glyph(ch, color, k), cx - 1, py - 1); cx += 4 * k; }
        }
        // the characters of a string as JavaScript's for…of gives them (code points)
        static IEnumerable<string> StringInfoChars(string s)
        {
            for (int i = 0; i < s.Length; i++)
            {
                if (char.IsHighSurrogate(s[i]) && i + 1 < s.Length) { yield return s.Substring(i, 2); i++; }
                else yield return s[i].ToString();
            }
        }
    }
}
