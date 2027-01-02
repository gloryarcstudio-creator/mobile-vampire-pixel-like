// The renderer's state: what createRenderer in render.js keeps in its closure, here static fields of Render (there is
// one field on the screen). The functions are in Render.*.cs, ported from render.js in order.
//
// The front end (Unity) calls Init once with the sprite bank loaded, Resize when the screen changes, Draw every frame,
// and uploads Render.Screen.px (premultiplied RGBA32, W×H) to a texture shown `scale` times bigger.
// fields the not yet ported parts of render.js use
#pragma warning disable CS0169, CS0414
using System;
using System.Collections.Generic;
using System.Runtime.CompilerServices;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    // a point the renderer remembers between frames (footprints, skid marks)
    public sealed class Pt { public double x, y, t, ux, uy, k; }
    // a box on the screen in CSS pixels (the dash button, a banner over the field), as getBoundingClientRect gives it
    public sealed class Box { public double left, right, top, bottom; }

    // Настройки that change the picture, and the HUD's rows and boxes the field must keep clear of
    public sealed class RenderOptions
    {
        public bool flash = true, nums = true, life = true;
        public double zoom, hudTop;
        public Box dashBox;
        public List<Box> covers = new List<Box>();
    }

    // a chunk of a beaten foe's sprite flying off, or its spirit rising
    public sealed class DeathBit
    {
        public bool ghost, flip, rest;
        public string name;
        public double[] c;   // the chunk: x, y, w, h in the sprite
        public double zs = double.NaN, x, y, vx, vy, z, t, life;
    }
    // what a beaten foe leaves on the ground for a few seconds
    public sealed class DeathMark { public string kind, col; public double x, y, t, life, seed; public bool big; }
    // a sprite cut into small blocks with something in them
    public sealed class Chunks { public double w, h; public List<double[]> list; }
    // a map's ground: its tile, the tile as a pattern, its look
    public sealed class Ground { public HtmlCanvas tile; public CanvasPattern pat; public MapDefLook look; }

    // SP[name]: a sprite's frames, or null for a name there is none of
    public sealed class SpTable { public Frames this[string k] => SpriteBank.Get(k); }

    public static partial class Render
    {
        public static HtmlCanvas Screen => canvas;
        public static double Scale => scale;

        static HtmlCanvas canvas;
        static Ctx2D l;
        static readonly double PPU = CONFIG.pixelsPerUnit;
        static double W = 300, H = 520, scale = 3, dpr = 1;
        static HtmlCanvas vignette, whiteout, alarmVig, bloodVig;
        static CanvasGradient moonGrad; static double moonGradH = double.NaN;   // Кровавая луна: the red moonlight, made once per screen height
        const double PRINT_STEP = 6, PRINT_LIFE = 5;   // a footprint every this many world units walked; it fades over this many seconds
        static double shakeAmp = 0, shakeT = 0, lastNow = 0;
        static readonly List<Pt> prints = new List<Pt>(); static Game printRun; static Pt printLast; static double printSide = 1;   // the hero's footprints (MAPS[id].look.prints)
        static readonly List<Pt> skids = new List<Pt>(); static Pt skidLast;   // «Гололёд»: the hero's skid marks while he slides (h.slip), like the prints
        const double SKID_STEP = 3, SKID_LIFE = 1.8;
        public static readonly RenderOptions opt = new RenderOptions();
        static List<Box> coversWere = new List<Box>(); static double coversAt = -1e9;   // the banner and pop-up boxes before the last change, and when it came: arrows glide between
        static double thumpAt = -1e9;
        static double beatAt = -1e9, danger = 0, fellAt = 0, heroHid = 0;   // heroHid: how far a crowd covers the hero (0..1, eased)
        const double LOW_HP = 0.3;
        static readonly SpTable SP = new SpTable();
        static readonly Dictionary<string, Chunks> chunkCache = new Dictionary<string, Chunks>();
        static List<DeathBit> bits = new List<DeathBit>(); static List<DeathMark> marks = new List<DeathMark>(); static Game deathGame; static double deathT = 0;
        static readonly Dictionary<string, Ground> GROUNDS = new Dictionary<string, Ground>();
        static HtmlCanvas dark; static Ctx2D dctx; static double dawnAt = double.NaN;   // the night's dark layer (lights cut out of it)

        // the clock render.js reads as performance.now(), in ms; the front end sets it (it only times flashes and throbs)
        public static Func<double> clock;
        static double Now() => clock != null ? clock() : 0;
        // Math.random: only the screen's shake reads it; a check can pin it (`random`) to compare frames
        public static Func<double> random;
        static readonly Random rnd = new Random();
        static double Rand() => random != null ? random() : rnd.NextDouble();

        public static void Init()
        {
            if (!SpriteBank.Loaded) throw new InvalidOperationException("Render.Init: load the sprite bank first (SpriteBank.Load)");
            canvas = new HtmlCanvas(300, 520);
            l = canvas.getContext("2d");
        }

        // the screen is dw × dh device pixels (devicePixelRatio `ratio`, at most 3): the field is drawn that size / scale and
        // scaled up by a whole number
        public static void Resize(double dw, double dh, double ratio = double.NaN)
        {
            if (!double.IsNaN(ratio)) dpr = Min(ratio, 3);
            // a tall phone: its width is the short side (or the height, on a squat screen); a wide one: most of its height.
            // Масштаб поля in Настройки draws a step bigger or smaller than that
            double @short = dw > dh ? dh * CONFIG.wideView : Min(dw, dh * 0.62);
            scale = Max(1, Round(@short / CONFIG.targetViewWidth) + Or(opt.zoom, 0));
            W = Ceil(dw / scale); H = Ceil(dh / scale);
            canvas.width = (int)W; canvas.height = (int)H;
            dark = new HtmlCanvas((int)W, (int)H); dctx = dark.getContext("2d");
            vignette = new HtmlCanvas((int)W, (int)H);
            var v = vignette.getContext("2d");
            var g = v.createRadialGradient(W / 2, H / 2, Min(W, H) * 0.42, W / 2, H / 2, Hypot(W, H) * 0.62);
            g.addColorStop(0, "rgba(24,10,56,0)"); g.addColorStop(1, "rgba(24,10,56,0.55)");
            v.fillStyle = g; v.fillRect(0, 0, W, H);
            alarmVig = new HtmlCanvas((int)W, (int)H);   // Набат: red closing in from the edges
            var av = alarmVig.getContext("2d"); var ag = av.createRadialGradient(W / 2, H / 2, Min(W, H) * 0.35, W / 2, H / 2, Hypot(W, H) * 0.55);
            ag.addColorStop(0, "rgba(200,30,20,0)"); ag.addColorStop(0.6, "rgba(200,30,20,0.2)"); ag.addColorStop(1, "rgba(230,40,20,0.62)");
            av.fillStyle = ag; av.fillRect(0, 0, W, H);
            bloodVig = new HtmlCanvas((int)W, (int)H);   // low health: dark blood seeping in from the edges
            var bv = bloodVig.getContext("2d"); var bg = bv.createRadialGradient(0, 0, 0.6, 0, 0, 1.45);   // an ellipse the shape of the screen: every edge reddens alike
            bg.addColorStop(0, "rgba(110,0,24,0)"); bg.addColorStop(0.45, "rgba(120,0,26,0.4)"); bg.addColorStop(1, "rgba(150,4,30,0.85)");
            bv.setTransform(W / 2, 0, 0, H / 2, W / 2, H / 2); bv.fillStyle = bg; bv.fillRect(-1, -1, 2, 2);
            whiteout = new HtmlCanvas((int)W, (int)H);   // Метель: snow haze closing in from the edges
            var wv = whiteout.getContext("2d"); var wg = wv.createRadialGradient(W / 2, H / 2, Min(W, H) * 0.3, W / 2, H / 2, Hypot(W, H) * 0.55);
            wg.addColorStop(0, "rgba(226,236,252,0)"); wg.addColorStop(0.55, "rgba(226,236,252,0.35)"); wg.addColorStop(1, "rgba(236,244,255,0.8)");
            wv.fillStyle = wg; wv.fillRect(0, 0, W, H);
            lastDw = dw; lastDh = dh;
        }
        static double lastDw = 300 * 3, lastDh = 520 * 3;
        static void resize() => Resize(lastDw, lastDh);

        public static void setOptions(RenderOptions o)
        {
            double z = opt.zoom; var c = opt.covers;
            opt.flash = o.flash; opt.nums = o.nums; opt.life = o.life; opt.zoom = o.zoom; opt.hudTop = o.hudTop; opt.dashBox = o.dashBox;
            if (o.covers != null && !SameBoxes(o.covers, c)) { coversWere = c; coversAt = Now(); opt.covers = o.covers; }
            if (opt.zoom != z) resize();
        }
        static bool SameBoxes(List<Box> a, List<Box> b)
        {
            if (a == null || b == null) return a == b;
            if (a.Count != b.Count) return false;
            for (int i = 0; i < a.Count; i++) if (a[i].left != b[i].left || a[i].right != b[i].right || a[i].top != b[i].top || a[i].bottom != b[i].bottom) return false;
            return true;
        }
    }
}
