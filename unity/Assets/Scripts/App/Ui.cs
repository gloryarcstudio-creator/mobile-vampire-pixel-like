// Small helpers to build the panels: elements with classes, text, pictures and buttons. A "button" is a plain element
// with a Clickable (no theme look to undo); the USS gives it the look of the HTML version's .btn / .card.
using System;
using System.Collections.Generic;
using Twilight.Core;
using UnityEngine;
using UnityEngine.UIElements;

namespace Twilight.App
{
    static class Ui
    {
        public static VisualElement Div(string cls, params VisualElement[] kids)
        {
            var e = new VisualElement();
            AddClasses(e, cls);
            foreach (var k in kids) if (k != null) e.Add(k);
            return e;
        }

        // text; <b>, <i>, <color=#…> and <size=…> work inside (Unity rich text)
        public static Label Text(string cls, string text)
        {
            var l = new Label(text) { enableRichText = true };
            AddClasses(l, cls);
            return l;
        }

        public static Image Pic(Texture2D tex, string cls = null)
        {
            var i = new Image { image = tex, scaleMode = ScaleMode.ScaleToFit, pickingMode = PickingMode.Ignore };
            AddClasses(i, cls);
            return i;
        }

        public static VisualElement Btn(string cls, Action onClick, params VisualElement[] kids)
        {
            var b = Div(cls, kids);
            b.focusable = true;
            b.userData = onClick;
            b.AddManipulator(new Clickable(onClick));
            foreach (var k in kids) if (k != null) k.pickingMode = PickingMode.Ignore;
            return b;
        }
        public static VisualElement Btn(string cls, string text, Action onClick) => Btn(cls, onClick, Text(null, text));

        // presses a button made by Btn, as a tap would (for keys)
        public static void Press(VisualElement b)
        {
            if (b != null && b.enabledInHierarchy && b.userData is Action a) a();
        }

        public static void AddClasses(VisualElement e, string cls)
        {
            if (string.IsNullOrEmpty(cls)) return;
            foreach (var c in cls.Split(' ')) if (c.Length > 0) e.AddToClassList(c);
        }

        // the field's pictures (icons, portraits) as textures, made once each
        static readonly Dictionary<string, Texture2D> pics = new Dictionary<string, Texture2D>();
        public static Texture2D icon(string name) => PicOf("i:" + name, () => Render.iconURL(name));
        public static Texture2D icon(string name, double px, double frame = 0, bool dark = false) =>
            PicOf("i:" + name + ":" + px + ":" + frame + (dark ? "d" : ""), () => Render.iconURL(name, px, frame, dark));

        static Texture2D PicOf(string key, Func<HtmlCanvas> make)
        {
            if (pics.TryGetValue(key, out var t)) return t;
            var c = make();
            t = c == null ? null : ToTexture(c);
            pics[key] = t;
            return t;
        }

        // a canvas (premultiplied, first row on top) as a texture (straight alpha, first row at the bottom), point-sampled
        public static Texture2D ToTexture(HtmlCanvas c)
        {
            int w = Math.Max(1, c.Width), h = Math.Max(1, c.Height);
            var t = new Texture2D(w, h, TextureFormat.RGBA32, false) { filterMode = FilterMode.Point, wrapMode = TextureWrapMode.Clamp };
            var px = new Color32[w * h];
            for (int y = 0; y < c.Height; y++)
                for (int x = 0; x < c.Width; x++)
                {
                    uint p = c.px[y * c.Width + x];
                    byte a = (byte)(p >> 24);
                    if (a == 0) continue;
                    byte r = (byte)(p & 255), g = (byte)(p >> 8 & 255), b = (byte)(p >> 16 & 255);
                    if (a < 255) { r = (byte)Math.Min(255, r * 255 / a); g = (byte)Math.Min(255, g * 255 / a); b = (byte)Math.Min(255, b * 255 / a); }
                    px[(h - 1 - y) * w + x] = new Color32(r, g, b, a);
                }
            t.SetPixels32(px);
            t.Apply(false, true);
            return t;
        }
    }
}
