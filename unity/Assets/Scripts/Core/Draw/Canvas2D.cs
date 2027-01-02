// Canvas2D: the part of the browser's 2D canvas that the game's renderer (render.js) uses, drawn in software into a
// pixel buffer. The port of the renderer calls it with the same names and arguments as the JavaScript calls the
// browser, so the picture comes out the same; Unity only uploads the finished buffer to a texture and scales it up.
//
// Pixels are premultiplied RGBA, one uint each, red in the low byte (Unity's RGBA32 byte order). Shapes are
// antialiased the way the browser does it: each pixel is covered by the exact area of the shape over it. Paths are
// flattened to polygons in device space; a stroke becomes the union of quads (segments), joins and caps.
using System;
using System.Collections.Generic;
using System.Globalization;

#pragma warning disable IDE1006   // lower-case names, as in the canvas API
namespace Twilight.Core
{
    // a <canvas>: its size (setting either clears it, as in the browser) and its 2D context
    public sealed class HtmlCanvas
    {
        int w, h;
        public uint[] px;
        Ctx2D ctx;
        public HtmlCanvas(int width = 300, int height = 150) { w = Math.Max(0, width); h = Math.Max(0, height); px = new uint[w * h]; }
        public int Width => w;
        public int Height => h;
        // as in JavaScript: numbers, a fraction set is cut off
        public double width { get => w; set { w = Math.Max(0, (int)value); px = new uint[w * h]; ctx?.Resized(); } }
        public double height { get => h; set { h = Math.Max(0, (int)value); px = new uint[w * h]; ctx?.Resized(); } }
        public Ctx2D getContext(string kind = "2d") => ctx ??= new Ctx2D(this);
    }

    // a colour as the canvas keeps it: straight (not premultiplied) RGBA, 0..1
    public struct Rgba
    {
        public float r, g, b, a;
        public Rgba(float r, float g, float b, float a) { this.r = r; this.g = g; this.b = b; this.a = a; }
    }

    // a gradient or a pattern given as fillStyle / strokeStyle
    public abstract class CanvasPaint
    {
        // the colour at a point of user space (the space the paint was made in), straight RGBA
        internal abstract Rgba At(double x, double y);
    }

    public sealed class CanvasGradient : CanvasPaint
    {
        readonly bool radial;
        readonly double x0, y0, r0, x1, y1, r1;
        readonly List<(double t, Rgba c)> stops = new List<(double, Rgba)>();
        internal CanvasGradient(double x0, double y0, double x1, double y1) { this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1; }
        internal CanvasGradient(double x0, double y0, double r0, double x1, double y1, double r1)
        { radial = true; this.x0 = x0; this.y0 = y0; this.r0 = r0; this.x1 = x1; this.y1 = y1; this.r1 = r1; }

        public void addColorStop(double offset, string color)
        {
            var c = CanvasColor.Parse(color);
            int i = stops.Count;
            while (i > 0 && stops[i - 1].t > offset) i--;   // kept in order; equal offsets keep the order they came in
            stops.Insert(i, (Math.Max(0, Math.Min(1, offset)), c));
        }

        internal override Rgba At(double x, double y)
        {
            if (stops.Count == 0) return default;
            double t;
            if (!radial)
            {
                double dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy;
                t = L2 > 0 ? ((x - x0) * dx + (y - y0) * dy) / L2 : 0;
            }
            else
            {
                // the game's gradients share one centre (or nearly): t from the distance between the two radii
                double cx = x0 + (x1 - x0) * 0.5, cy = y0 + (y1 - y0) * 0.5;
                if (x0 == x1 && y0 == y1) { cx = x0; cy = y0; }
                double d = Math.Sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
                t = r1 != r0 ? (d - r0) / (r1 - r0) : (d >= r1 ? 1 : 0);
            }
            if (t <= stops[0].t) return stops[0].c;
            var last = stops[stops.Count - 1];
            if (t >= last.t) return last.c;
            for (int i = 1; i < stops.Count; i++)
            {
                if (t > stops[i].t) continue;
                var a = stops[i - 1]; var b = stops[i];
                double k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 1;
                // interpolated on straight colours, as Chrome does
                return new Rgba((float)(a.c.r + (b.c.r - a.c.r) * k), (float)(a.c.g + (b.c.g - a.c.g) * k), (float)(a.c.b + (b.c.b - a.c.b) * k), (float)(a.c.a + (b.c.a - a.c.a) * k));
            }
            return last.c;
        }
    }

    public sealed class CanvasPattern : CanvasPaint
    {
        internal readonly HtmlCanvas img;
        internal CanvasPattern(HtmlCanvas img) { this.img = img; }
        internal override Rgba At(double x, double y)
        {
            int w = img.Width, h = img.Height;
            if (w == 0 || h == 0) return default;
            int i = (int)Math.Floor(x) % w, j = (int)Math.Floor(y) % h;
            if (i < 0) i += w;
            if (j < 0) j += h;
            uint p = img.px[j * w + i];
            float a = (p >> 24) / 255f;
            if (a <= 0) return default;
            return new Rgba((p & 255) / 255f / a, (p >> 8 & 255) / 255f / a, (p >> 16 & 255) / 255f / a, a);
        }
    }

    // the source pixel of a drawImage under a point of user space (see Canvas2D.drawImage for the rule)
    sealed class ImageSample : CanvasPaint
    {
        readonly HtmlCanvas img;
        readonly double sx, sy, kx, ky, dx, dy;
        readonly int i0, i1, j0, j1;
        internal ImageSample(HtmlCanvas img, double sx, double sy, double sw, double sh, double dx, double dy, double dw, double dh)
        {
            this.img = img; this.sx = sx; this.sy = sy; this.dx = dx; this.dy = dy; kx = sw / dw; ky = sh / dh;
            i0 = (int)Math.Max(0, Math.Floor(Math.Min(sx, sx + sw))); i1 = (int)Math.Min(img.Width, Math.Ceiling(Math.Max(sx, sx + sw))) - 1;
            j0 = (int)Math.Max(0, Math.Floor(Math.Min(sy, sy + sh))); j1 = (int)Math.Min(img.Height, Math.Ceiling(Math.Max(sy, sy + sh))) - 1;
        }
        // premultiplied, packed like HtmlCanvas.px
        internal uint Px(double x, double y)
        {
            if (i1 < i0 || j1 < j0) return 0;
            double u = sx + (x - dx) * kx, v = sy + (y - dy) * ky;
            int i = (int)Math.Max(i0, Math.Min(i1, Math.Ceiling(u) - 1)), j = (int)Math.Max(j0, Math.Min(j1, Math.Ceiling(v) - 1));
            return img.px[j * img.Width + i];
        }
        // for an unturned draw over device pixels [bx, ex) × [by, ey): the source column of each x, the source row
        // (times the width) of each y, as Px would pick them from Inverse(x + 0.5, y + 0.5); false if nothing to sample
        internal bool Cols(int bx, int ex, int by, int ey, Ctx2D ctx, ref int[] cols, ref int[] rows)
        {
            if (i1 < i0 || j1 < j0) return false;
            if (cols.Length < ex - bx) cols = new int[Math.Max(ex - bx, cols.Length * 2)];
            if (rows.Length < ey - by) rows = new int[Math.Max(ey - by, rows.Length * 2)];
            double y0 = by + 0.5, x0 = bx + 0.5;
            for (int x = bx; x < ex; x++)
            {
                ctx.InverseAt(x + 0.5, y0, out var ux, out _);
                double u = sx + (ux - dx) * kx;
                cols[x - bx] = (int)Math.Max(i0, Math.Min(i1, Math.Ceiling(u) - 1));
            }
            for (int y = by; y < ey; y++)
            {
                ctx.InverseAt(x0, y + 0.5, out _, out var uy);
                double v = sy + (uy - dy) * ky;
                rows[y - by] = (int)Math.Max(j0, Math.Min(j1, Math.Ceiling(v) - 1)) * img.Width;
            }
            return true;
        }
        internal override Rgba At(double x, double y)
        {
            uint p = Px(x, y);
            float a = (p >> 24) / 255f;
            if (a <= 0) return default;
            return new Rgba((p & 255) / 255f / a, (p >> 8 & 255) / 255f / a, (p >> 16 & 255) / 255f / a, a);
        }
    }

    // pixels to put straight onto a canvas (createImageData / putImageData): straight RGBA bytes
    public sealed class ImageData
    {
        public readonly int width, height;
        public readonly byte[] data;
        public ImageData(int w, int h) { width = w; height = h; data = new byte[w * h * 4]; }
    }

    // CSS colour strings: #rgb, #rrggbb, #rrggbbaa, rgb()/rgba(), hsl()/hsla() and a few names; parsed once each
    public static class CanvasColor
    {
        static readonly Dictionary<string, Rgba> cache = new Dictionary<string, Rgba>();

        public static Rgba Parse(string s)
        {
            if (s == null) return new Rgba(0, 0, 0, 1);
            if (cache.TryGetValue(s, out var c)) return c;
            c = ParseNew(s.Trim().ToLowerInvariant());
            if (cache.Count > 4096) cache.Clear();   // strings built per frame (rgba(…, 0.123)) must not pile up
            cache[s] = c;
            return c;
        }

        static float Hex(string s, int i, int n) => Convert.ToInt32(s.Substring(i, n), 16) / (n == 1 ? 15f : 255f);

        static Rgba ParseNew(string s)
        {
            if (s.StartsWith("#"))
            {
                if (s.Length == 4) return new Rgba(Hex(s, 1, 1), Hex(s, 2, 1), Hex(s, 3, 1), 1);
                if (s.Length == 7) return new Rgba(Hex(s, 1, 2), Hex(s, 3, 2), Hex(s, 5, 2), 1);
                if (s.Length == 9) return new Rgba(Hex(s, 1, 2), Hex(s, 3, 2), Hex(s, 5, 2), Hex(s, 7, 2));
                return new Rgba(0, 0, 0, 1);
            }
            switch (s)
            {
                case "transparent": return default;
                case "white": return new Rgba(1, 1, 1, 1);
                case "black": return new Rgba(0, 0, 0, 1);
                case "red": return new Rgba(1, 0, 0, 1);
            }
            int open = s.IndexOf('('), close = s.LastIndexOf(')');
            if (open < 0 || close < open) return new Rgba(0, 0, 0, 1);
            string fn = s.Substring(0, open);
            var parts = s.Substring(open + 1, close - open - 1).Split(',');
            double Num(int i)
            {
                if (i >= parts.Length) return double.NaN;
                var p = parts[i].Trim();
                bool pct = p.EndsWith("%");
                if (pct) p = p.Substring(0, p.Length - 1);
                double v = double.Parse(p, NumberStyles.Float, CultureInfo.InvariantCulture);
                return pct ? v / 100 : v;
            }
            double alpha = parts.Length > 3 ? Math.Max(0, Math.Min(1, Num(3))) : 1;
            if (fn == "rgb" || fn == "rgba")
            {
                float ch(int i) => (float)(Math.Max(0, Math.Min(255, Math.Round(Num(i)))) / 255);
                return new Rgba(ch(0), ch(1), ch(2), (float)alpha);
            }
            if (fn == "hsl" || fn == "hsla")
            {
                double H = ((Num(0) % 360) + 360) % 360, S = Math.Max(0, Math.Min(1, Num(1))), L = Math.Max(0, Math.Min(1, Num(2)));
                double a = S * Math.Min(L, 1 - L);
                double f(double n) { double k = (n + H / 30) % 12; return L - a * Math.Max(-1, Math.Min(Math.Min(k - 3, 9 - k), 1)); }
                // the browser keeps 8 bits a channel
                float q(double v) => (float)(Math.Round(v * 255) / 255);
                return new Rgba(q(f(0)), q(f(8)), q(f(4)), (float)alpha);
            }
            return new Rgba(0, 0, 0, 1);
        }
    }

    public sealed class Ctx2D
    {
        public readonly HtmlCanvas canvas;
        int W, H;

        // ---------- drawing state (save / restore) ----------
        struct State
        {
            public object fill, stroke;
            public double alpha, lineWidth, dashOffset;
            public string op, cap, join;
            public int opK;   // op as a number (OP_*): Blend runs per pixel, a string switch there was a third of a frame
            public double[] dash;
            public double a, b, c, d, e, f;
            public byte[] clip;
            public bool smooth;
        }
        State st;
        readonly Stack<State> saved = new Stack<State>();

        internal Ctx2D(HtmlCanvas canvas)
        {
            this.canvas = canvas;
            Resized();
        }

        internal void Resized()
        {
            W = canvas.Width; H = canvas.Height;
            acc = new float[(W + 3) * Math.Max(1, H)];
            saved.Clear();
            st = new State { fill = "#000000", stroke = "#000000", alpha = 1, lineWidth = 1, op = "source-over", opK = OP_OVER, cap = "butt", join = "miter", dash = Array.Empty<double>(), a = 1, d = 1, smooth = true };
            fillPaint = strokePaint = (object)new Rgba(0, 0, 0, 1);
            path.Clear(); cur = null;
            BoxReset();
        }

        object fillPaint, strokePaint;   // a parsed Rgba, a CanvasPaint
        static object Paint(object v) => v is string str ? CanvasColor.Parse(str) : v is CanvasPaint p ? (object)p : null;

        public object fillStyle { get => st.fill; set { var p = Paint(value); if (p == null) return; st.fill = value; fillPaint = p; } }
        public object strokeStyle { get => st.stroke; set { var p = Paint(value); if (p == null) return; st.stroke = value; strokePaint = p; } }
        public double globalAlpha { get => st.alpha; set { if (value >= 0 && value <= 1) st.alpha = value; } }
        public string globalCompositeOperation { get => st.op; set { if (value != null) { st.op = value; st.opK = OpCode(value); } } }
        const int OP_OVER = 0, OP_LIGHTER = 1, OP_DEST_OUT = 2, OP_ATOP = 3, OP_IN = 4, OP_DEST_IN = 5, OP_COPY = 6, OP_SOFT = 7;
        static int OpCode(string op) => op switch
        {
            "lighter" => OP_LIGHTER, "destination-out" => OP_DEST_OUT, "source-atop" => OP_ATOP, "source-in" => OP_IN,
            "destination-in" => OP_DEST_IN, "copy" => OP_COPY, "soft-light" => OP_SOFT, _ => OP_OVER,
        };
        // the ops that clear where the source is clear, so a transparent source pixel still counts
        bool KeepClear => st.opK == OP_COPY || st.opK == OP_IN || st.opK == OP_DEST_IN;
        // plain source-over with nothing in the way: an opaque source pixel simply replaces the one under it
        bool Opaque1 => st.opK == OP_OVER && st.clip == null && st.alpha == 1;
        public double lineWidth { get => st.lineWidth; set { if (value > 0 && !double.IsInfinity(value)) st.lineWidth = value; } }
        public string lineCap { get => st.cap; set { if (value != null) st.cap = value; } }
        public string lineJoin { get => st.join; set { if (value != null) st.join = value; } }
        public double lineDashOffset { get => st.dashOffset; set { if (!double.IsNaN(value)) st.dashOffset = value; } }
        public bool imageSmoothingEnabled { get => st.smooth; set => st.smooth = value; }

        public void setLineDash(double[] segs)
        {
            foreach (var v in segs) if (!(v >= 0) || double.IsInfinity(v)) return;
            st.dash = segs.Length % 2 == 1 ? Concat(segs, segs) : (double[])segs.Clone();
        }
        static double[] Concat(double[] a, double[] b) { var r = new double[a.Length + b.Length]; a.CopyTo(r, 0); b.CopyTo(r, a.Length); return r; }

        public void save()
        {
            saved.Push(st);
        }
        public void restore()
        {
            if (saved.Count == 0) return;
            st = saved.Pop();
            fillPaint = Paint(st.fill); strokePaint = Paint(st.stroke);
        }

        // ---------- transform ----------
        public void translate(double x, double y) { st.e += st.a * x + st.c * y; st.f += st.b * x + st.d * y; }
        public void scale(double x, double y) { st.a *= x; st.b *= x; st.c *= y; st.d *= y; }
        public void rotate(double t)
        {
            double cs = Math.Cos(t), sn = Math.Sin(t);
            double a = st.a * cs + st.c * sn, b = st.b * cs + st.d * sn, c = st.c * cs - st.a * sn, d = st.d * cs - st.b * sn;
            st.a = a; st.b = b; st.c = c; st.d = d;
        }
        public void setTransform(double a, double b, double c, double d, double e, double f) { st.a = a; st.b = b; st.c = c; st.d = d; st.e = e; st.f = f; }
        public void resetTransform() => setTransform(1, 0, 0, 1, 0, 0);
        double Tx(double x, double y) => st.a * x + st.c * y + st.e;
        double Ty(double x, double y) => st.b * x + st.d * y + st.f;
        bool Plain => st.b == 0 && st.c == 0 && st.a == 1 && st.d == 1;   // only a translation
        // the user-space point under a device pixel's centre (for gradients and patterns)
        void Inverse(double X, double Y, out double x, out double y)
        {
            double det = st.a * st.d - st.b * st.c;
            if (det == 0) { x = y = 0; return; }
            double dx = X - st.e, dy = Y - st.f;
            x = (st.d * dx - st.c * dy) / det; y = (st.a * dy - st.b * dx) / det;
        }

        // ---------- paths (kept flattened, in device space) ----------
        sealed class Sub { public readonly List<double> p = new List<double>(); public bool closed; }
        readonly List<Sub> path = new List<Sub>();
        Sub cur;

        public void beginPath() { path.Clear(); cur = null; }
        public void moveTo(double x, double y) { cur = new Sub(); path.Add(cur); cur.p.Add(Tx(x, y)); cur.p.Add(Ty(x, y)); }
        void To(double X, double Y)   // a device-space point onto the current subpath
        {
            if (cur == null) { cur = new Sub(); path.Add(cur); }
            int n = cur.p.Count;
            if (n >= 2 && cur.p[n - 2] == X && cur.p[n - 1] == Y) return;
            cur.p.Add(X); cur.p.Add(Y);
        }
        public void lineTo(double x, double y)
        {
            if (cur == null) { moveTo(x, y); return; }
            To(Tx(x, y), Ty(x, y));
        }
        public void closePath()
        {
            if (cur == null || cur.p.Count == 0) return;
            cur.closed = true;
            double x = cur.p[0], y = cur.p[1];
            cur = new Sub(); path.Add(cur); cur.p.Add(x); cur.p.Add(y);
        }
        public void rect(double x, double y, double w, double h)
        {
            moveTo(x, y); lineTo(x + w, y); lineTo(x + w, y + h); lineTo(x, y + h); closePath();
        }
        double DevScale => Math.Sqrt(Math.Abs(st.a * st.d - st.b * st.c));
        public void arc(double x, double y, double r, double a0, double a1, bool ccw = false) => ellipse(x, y, r, r, 0, a0, a1, ccw);
        public void ellipse(double x, double y, double rx, double ry, double rot, double a0, double a1, bool ccw = false)
        {
            if (rx < 0 || ry < 0) return;
            const double TAU = Math.PI * 2;
            // the sweep as Blink works it out (AdjustEndAngle): a whole turn either way is the whole ellipse, and so is
            // arc(x, y, r, 0, 2π, true), which pages use to cut a round hole (Тесный круг) though the spec leaves it open
            double sweep;
            if (!ccw) sweep = a1 - a0 >= TAU ? TAU : a0 > a1 ? TAU - (a0 - a1) % TAU : a1 - a0;
            else sweep = a0 - a1 >= TAU ? -TAU : a0 < a1 ? -(TAU - (a1 - a0) % TAU) : a1 - a0;
            double R = Math.Max(rx, ry) * DevScale;
            int n = (int)Math.Ceiling(Math.Abs(sweep) * Math.Max(1, R) / 1.2);
            n = Math.Max(Math.Abs(sweep) > 0 ? 4 : 1, Math.Min(720, n));
            double cr = Math.Cos(rot), sr = Math.Sin(rot);
            for (int i = 0; i <= n; i++)
            {
                double t = a0 + sweep * i / n, ex = Math.Cos(t) * rx, ey = Math.Sin(t) * ry;
                double ux = x + ex * cr - ey * sr, uy = y + ex * sr + ey * cr;
                if (i == 0 && cur == null) moveTo(ux, uy); else To(Tx(ux, uy), Ty(ux, uy));
            }
        }
        public void quadraticCurveTo(double cx, double cy, double x, double y)
        {
            if (cur == null) moveTo(cx, cy);
            int m = cur.p.Count;
            double X0 = cur.p[m - 2], Y0 = cur.p[m - 1], CX = Tx(cx, cy), CY = Ty(cx, cy), X1 = Tx(x, y), Y1 = Ty(x, y);
            double len = Math.Sqrt((CX - X0) * (CX - X0) + (CY - Y0) * (CY - Y0)) + Math.Sqrt((X1 - CX) * (X1 - CX) + (Y1 - CY) * (Y1 - CY));
            int n = Math.Max(2, Math.Min(256, (int)Math.Ceiling(len / 1.5)));
            for (int i = 1; i <= n; i++)
            {
                double t = (double)i / n, u = 1 - t;
                To(u * u * X0 + 2 * u * t * CX + t * t * X1, u * u * Y0 + 2 * u * t * CY + t * t * Y1);
            }
        }
        public void bezierCurveTo(double c1x, double c1y, double c2x, double c2y, double x, double y)
        {
            if (cur == null) moveTo(c1x, c1y);
            int m = cur.p.Count;
            double X0 = cur.p[m - 2], Y0 = cur.p[m - 1], AX = Tx(c1x, c1y), AY = Ty(c1x, c1y), BX = Tx(c2x, c2y), BY = Ty(c2x, c2y), X1 = Tx(x, y), Y1 = Ty(x, y);
            double len = Math.Sqrt((AX - X0) * (AX - X0) + (AY - Y0) * (AY - Y0)) + Math.Sqrt((BX - AX) * (BX - AX) + (BY - AY) * (BY - AY)) + Math.Sqrt((X1 - BX) * (X1 - BX) + (Y1 - BY) * (Y1 - BY));
            int n = Math.Max(2, Math.Min(256, (int)Math.Ceiling(len / 1.5)));
            for (int i = 1; i <= n; i++)
            {
                double t = (double)i / n, u = 1 - t;
                To(u * u * u * X0 + 3 * u * u * t * AX + 3 * u * t * t * BX + t * t * t * X1, u * u * u * Y0 + 3 * u * u * t * AY + 3 * u * t * t * BY + t * t * t * Y1);
            }
        }

        // ---------- coverage: exact area of a set of polygons over each pixel ----------
        // Signed area accumulation (the method of font-rs): each edge adds its signed coverage to the cells it crosses and
        // a running sum along each row gives the winding-weighted coverage; |sum| clamped to 1 is the nonzero fill.
        float[] acc;
        int bx0, by0, bx1, by1;   // the cells touched since the last Resolve
        void BoxReset() { bx0 = int.MaxValue; by0 = int.MaxValue; bx1 = -1; by1 = -1; }

        void Edge(double x0, double y0, double x1, double y1)
        {
            if (y0 == y1 || double.IsNaN(x0 + y0 + x1 + y1)) return;
            double dir = 1;
            if (y0 > y1) { (x0, x1) = (x1, x0); (y0, y1) = (y1, y0); dir = -1; }
            if (y1 <= 0 || y0 >= H) return;
            int stride = W + 3;
            double dxdy = (x1 - x0) / (y1 - y0);
            double x = x0;
            if (y0 < 0) { x -= y0 * dxdy; y0 = 0; }
            if (y1 > H) y1 = H;
            int yStart = (int)Math.Floor(y0), yEnd = (int)Math.Ceiling(y1);
            if (yStart < by0) by0 = yStart;
            if (yEnd - 1 > by1) by1 = yEnd - 1;
            for (int yy = yStart; yy < yEnd; yy++)
            {
                int row = yy * stride;
                double dy = Math.Min(yy + 1, y1) - Math.Max(yy, y0);
                double xnext = x + dxdy * dy;
                double d = dy * dir;
                double xa = x < xnext ? x : xnext, xb = x < xnext ? xnext : x;
                // horizontally the plane is clamped to [0, W]: what lies left of the canvas still counts for the cells right of it
                xa = Math.Max(0, Math.Min(W, xa)); xb = Math.Max(0, Math.Min(W, xb));
                double xaf = Math.Floor(xa), xbc = Math.Ceiling(xb);
                int xai = (int)xaf, xbi = (int)xbc;
                if (xai < bx0) bx0 = xai;
                if (xbi + 1 > bx1) bx1 = xbi + 1;
                if (xbi <= xai + 1)
                {
                    double xm = 0.5 * (xa + xb) - xaf;
                    acc[row + xai] += (float)(d - d * xm);
                    acc[row + xai + 1] += (float)(d * xm);
                }
                else
                {
                    double s = 1 / (xb - xa), x0f = xa - xaf, a0 = 0.5 * s * (1 - x0f) * (1 - x0f), x1f = xb - xbc + 1, am = 0.5 * s * x1f * x1f;
                    acc[row + xai] += (float)(d * a0);
                    if (xbi == xai + 2) acc[row + xai + 1] += (float)(d * (1 - a0 - am));
                    else
                    {
                        double a1 = s * (1.5 - x0f);
                        acc[row + xai + 1] += (float)(d * (a1 - a0));
                        for (int xi = xai + 2; xi < xbi - 1; xi++) acc[row + xi] += (float)(d * s);
                        double a2 = a1 + (xbi - xai - 3) * s;
                        acc[row + xbi - 1] += (float)(d * (1 - a2 - am));
                    }
                    acc[row + xbi] += (float)(d * am);
                }
                x = xnext;
            }
        }

        // one closed polygon (device space, x,y pairs); `norm`: made counter-clockwise first, so a union of pieces adds up
        void Poly(List<double> p, int from, int count, bool norm)
        {
            if (count < 3) return;
            bool flip = false;
            if (norm)
            {
                double area = 0;
                for (int i = 0; i < count; i++)
                {
                    int j = (i + 1) % count;
                    area += p[from + 2 * i] * p[from + 2 * j + 1] - p[from + 2 * j] * p[from + 2 * i + 1];
                }
                flip = area < 0;
            }
            for (int i = 0; i < count; i++)
            {
                int j = (i + 1) % count;
                if (!flip) Edge(p[from + 2 * i], p[from + 2 * i + 1], p[from + 2 * j], p[from + 2 * j + 1]);
                else Edge(p[from + 2 * j], p[from + 2 * j + 1], p[from + 2 * i], p[from + 2 * i + 1]);
            }
        }
        readonly List<double> tmp = new List<double>();
        void Quad(double ax, double ay, double bx, double by, double cx, double cy, double dx, double dy)
        {
            tmp.Clear(); tmp.Add(ax); tmp.Add(ay); tmp.Add(bx); tmp.Add(by); tmp.Add(cx); tmp.Add(cy); tmp.Add(dx); tmp.Add(dy);
            Poly(tmp, 0, 4, true);
        }
        void Tri(double ax, double ay, double bx, double by, double cx, double cy)
        {
            tmp.Clear(); tmp.Add(ax); tmp.Add(ay); tmp.Add(bx); tmp.Add(by); tmp.Add(cx); tmp.Add(cy);
            Poly(tmp, 0, 3, true);
        }
        void Disc(double x, double y, double r)
        {
            int n = Math.Max(8, Math.Min(96, (int)Math.Ceiling(r * 2 * Math.PI / 1.2)));
            tmp.Clear();
            for (int i = 0; i < n; i++) { double t = Math.PI * 2 * i / n; tmp.Add(x + Math.Cos(t) * r); tmp.Add(y + Math.Sin(t) * r); }
            Poly(tmp, 0, n, true);
        }

        // turns the accumulated coverage into paint on the canvas, and clears what it used
        void Resolve(object paint)
        {
            if (by1 < by0 || bx1 < bx0) { BoxReset(); return; }
            int stride = W + 3, x0 = Math.Max(0, bx0), x1 = Math.Min(W + 2, bx1), y0 = Math.Max(0, by0), y1 = Math.Min(H - 1, by1);
            // a solid opaque colour where a pixel is wholly covered: no blending to do
            uint solidPx = 0; bool solid = false;
            if (paint is Rgba sc && Opaque1 && sc.a >= 1) { solid = true; solidPx = Pack(sc.r, sc.g, sc.b, 1); }
            for (int y = y0; y <= y1; y++)
            {
                int row = y * stride;
                float sum = 0;
                for (int x = x0; x <= x1; x++)
                {
                    sum += acc[row + x];
                    acc[row + x] = 0;
                    if (x >= W) continue;
                    float cov = Math.Abs(sum);
                    if (cov > 1) cov = 1;
                    if (cov < 1f / 512) continue;
                    if (solid && cov == 1) { canvas.px[y * W + x] = solidPx; continue; }
                    PutPaint(x, y, cov, paint);
                }
            }
            BoxReset();
        }

        // ---------- compositing ----------
        // One call's memo of Blend when there is no clip: the same source pixel over the same destination pixel comes
        // out the same, and a big draw meets few such pairs (the night veil over a ground of a dozen colours, the
        // vignette's rings). Keyed by the packed source and destination; memoNow starts afresh with every call, since
        // the globalAlpha and the operation that turn a source pixel into a colour are the call's own.
        const int MEMO = 4096;
        readonly ulong[] memoKey = new ulong[MEMO];
        readonly uint[] memoVal = new uint[MEMO];
        readonly int[] memoGen = new int[MEMO];
        int memoNow;
        const int MEMO_FROM = 2048;   // pixels in a call before the memo pays
        void BlendMemo(int x, int y, uint src, float sr, float sg, float sb, float sa)
        {
            int i = y * W + x;
            ulong key = (ulong)src << 32 | canvas.px[i];
            int h = (int)((key * 0x9E3779B97F4A7C15UL) >> 52);
            if (memoGen[h] == memoNow && memoKey[h] == key) { canvas.px[i] = memoVal[h]; return; }
            Blend(x, y, sr, sg, sb, sa);
            memoGen[h] = memoNow; memoKey[h] = key; memoVal[h] = canvas.px[i];
        }

        // src: premultiplied, 0..1
        void Blend(int x, int y, float sr, float sg, float sb, float sa)
        {
            var clip = st.clip;
            int i = y * W + x;
            if (clip != null)
            {
                float m = clip[i] / 255f;
                if (m <= 0) return;
                sr *= m; sg *= m; sb *= m; sa *= m;
            }
            uint d = canvas.px[i];
            float dr = U8[d & 255], dg = U8[d >> 8 & 255], db = U8[d >> 16 & 255], da = U8[d >> 24];
            float r, g, b, a;
            switch (st.opK)
            {
                case OP_LIGHTER:
                    r = sr + dr; g = sg + dg; b = sb + db; a = sa + da; break;
                case OP_DEST_OUT:
                    r = dr * (1 - sa); g = dg * (1 - sa); b = db * (1 - sa); a = da * (1 - sa); break;
                case OP_ATOP:
                    r = sr * da + dr * (1 - sa); g = sg * da + dg * (1 - sa); b = sb * da + db * (1 - sa); a = da; break;
                case OP_IN:
                    r = sr * da; g = sg * da; b = sb * da; a = sa * da; break;
                case OP_DEST_IN:
                    r = dr * sa; g = dg * sa; b = db * sa; a = da * sa; break;
                case OP_COPY:
                    r = sr; g = sg; b = sb; a = sa; break;
                case OP_SOFT:
                    {
                        // W3C soft-light on straight colours, then composited source-over
                        float ur = sa > 0 ? sr / sa : 0, ug = sa > 0 ? sg / sa : 0, ub = sa > 0 ? sb / sa : 0;
                        float vr = da > 0 ? dr / da : 0, vg = da > 0 ? dg / da : 0, vb = da > 0 ? db / da : 0;
                        float br = SoftLight(vr, ur), bg = SoftLight(vg, ug), bb = SoftLight(vb, ub);
                        // mixed by the destination's alpha (B(cb, cs) where both are there)
                        float mr = (1 - da) * ur + da * br, mg = (1 - da) * ug + da * bg, mb = (1 - da) * ub + da * bb;
                        r = sa * mr + dr * (1 - sa); g = sa * mg + dg * (1 - sa); b = sa * mb + db * (1 - sa); a = sa + da * (1 - sa);
                        break;
                    }
                default:   // source-over
                    r = sr + dr * (1 - sa); g = sg + dg * (1 - sa); b = sb + db * (1 - sa); a = sa + da * (1 - sa); break;
            }
            canvas.px[i] = Pack(r, g, b, a);
        }
        static float SoftLight(float cb, float cs)
        {
            if (cs <= 0.5f) return cb - (1 - 2 * cs) * cb * (1 - cb);
            float d = cb <= 0.25f ? ((16 * cb - 12) * cb + 4) * cb : (float)Math.Sqrt(cb);
            return cb + (2 * cs - 1) * (d - cb);
        }
        static uint Pack(float r, float g, float b, float a)
        {
            uint A = Q(a), R = Q(Math.Min(r, a)), G = Q(Math.Min(g, a)), B = Q(Math.Min(b, a));
            return R | G << 8 | B << 16 | A << 24;
        }
        // byte / 255f, looked up: the same floats without a division per channel
        static readonly float[] U8 = MakeU8();
        static float[] MakeU8() { var t = new float[256]; for (int i = 0; i < 256; i++) t[i] = i / 255f; return t; }
        static uint Q(float v) => v <= 0 ? 0u : v >= 1 ? 255u : (uint)(v * 255 + 0.5f);

        void PutPaint(int x, int y, float cov, object paint)
        {
            Rgba c;
            if (paint is Rgba solid) c = solid;
            else { Inverse(x + 0.5, y + 0.5, out var ux, out var uy); c = ((CanvasPaint)paint).At(ux, uy); }
            float a = c.a * cov * (float)st.alpha;
            if (a <= 0 && !KeepClear) return;
            Blend(x, y, c.r * a, c.g * a, c.b * a, a);
        }

        // ---------- the drawing calls ----------
        public void fillRect(double x, double y, double w, double h)
        {
            if (!(w != 0 && h != 0) || double.IsNaN(x + y + w + h)) return;
            if (w < 0) { x += w; w = -w; }
            if (h < 0) { y += h; h = -h; }
            if (Plain)
            {
                double X0 = x + st.e, Y0 = y + st.f, X1 = X0 + w, Y1 = Y0 + h;
                // whole pixels: no edges to antialias (the common case: the game rounds its rectangles)
                bool whole = X0 == Math.Floor(X0) && Y0 == Math.Floor(Y0) && X1 == Math.Floor(X1) && Y1 == Math.Floor(Y1);
                if (whole && fillPaint is Rgba c)
                {
                    int ix0 = (int)Math.Max(0, X0), iy0 = (int)Math.Max(0, Y0), ix1 = (int)Math.Min(W, X1), iy1 = (int)Math.Min(H, Y1);
                    float a = c.a * (float)st.alpha;
                    if (a <= 0 && !KeepClear) return;
                    float r = c.r * a, g = c.g * a, b = c.b * a;
                    if (st.clip == null && (st.opK == OP_COPY || st.opK == OP_OVER && st.alpha == 1 && a >= 1))
                    {
                        // the colour replaces what is there: copy, or an opaque source-over
                        uint p = st.opK == OP_COPY ? Pack(r, g, b, a) : Pack(r, g, b, 1);
                        if (ix1 > ix0) for (int yy = iy0; yy < iy1; yy++) Array.Fill(canvas.px, p, yy * W + ix0, ix1 - ix0);
                        return;
                    }
                    if (st.clip == null && (long)(ix1 - ix0) * (iy1 - iy0) >= MEMO_FROM)
                    {
                        memoNow++;
                        for (int yy = iy0; yy < iy1; yy++) for (int xx = ix0; xx < ix1; xx++) BlendMemo(xx, yy, 0, r, g, b, a);
                        return;
                    }
                    for (int yy = iy0; yy < iy1; yy++) for (int xx = ix0; xx < ix1; xx++) Blend(xx, yy, r, g, b, a);
                    return;
                }
                // a pattern over whole pixels (the ground, every frame): the pattern's pixel under each centre
                if (whole && fillPaint is CanvasPattern pat && pat.img.Width > 0 && pat.img.Height > 0)
                {
                    int ix0 = (int)Math.Max(0, X0), iy0 = (int)Math.Max(0, Y0), ix1 = (int)Math.Min(W, X1), iy1 = (int)Math.Min(H, Y1);
                    var img = pat.img; int pw = img.Width, ph = img.Height; bool direct = Opaque1;
                    for (int yy = iy0; yy < iy1; yy++)
                    {
                        int j = (int)Math.Floor((yy + 0.5) - st.f) % ph; if (j < 0) j += ph;
                        for (int xx = ix0; xx < ix1; xx++)
                        {
                            int i = (int)Math.Floor((xx + 0.5) - st.e) % pw; if (i < 0) i += pw;
                            uint p = img.px[j * pw + i];
                            if (direct && p >> 24 == 255) { canvas.px[yy * W + xx] = p; continue; }
                            PutPaint(xx, yy, 1, pat);
                        }
                    }
                    return;
                }
            }
            BoxReset();
            Quad(Tx(x, y), Ty(x, y), Tx(x + w, y), Ty(x + w, y), Tx(x + w, y + h), Ty(x + w, y + h), Tx(x, y + h), Ty(x, y + h));
            Resolve(fillPaint);
        }

        public void clearRect(double x, double y, double w, double h)
        {
            var op = st.op; var opK = st.opK; var al = st.alpha; var cl = st.clip; var fp = fillPaint;
            st.op = "destination-out"; st.opK = OP_DEST_OUT; st.alpha = 1; fillPaint = new Rgba(0, 0, 0, 1);
            fillRect(x, y, w, h);
            st.op = op; st.opK = opK; st.alpha = al; st.clip = cl; fillPaint = fp;
        }

        public void fill(string rule = "nonzero")
        {
            BoxReset();
            foreach (var sp in path) Poly(sp.p, 0, sp.p.Count / 2, false);
            Resolve(fillPaint);
        }

        public void stroke()
        {
            BoxReset();
            double w = st.lineWidth * DevScale, hw = w / 2;
            foreach (var sp in path)
            {
                if (sp.p.Count < 4) continue;
                if (st.dash.Length > 0) foreach (var piece in Dashed(sp)) StrokeLine(piece, false, hw);
                else StrokeLine(sp.p, sp.closed, hw);
            }
            Resolve(strokePaint);
        }

        // the dash pattern cut along a polyline (in device space, scaled with the transform)
        IEnumerable<List<double>> Dashed(Sub sp)
        {
            var pts = new List<double>(sp.p);
            if (sp.closed) { pts.Add(pts[0]); pts.Add(pts[1]); }
            double scale = DevScale, total = 0;
            var dash = new double[st.dash.Length];
            for (int i = 0; i < dash.Length; i++) { dash[i] = st.dash[i] * scale; total += dash[i]; }
            if (total <= 0) { yield return pts; yield break; }
            double off = (st.dashOffset * scale) % total;
            if (off < 0) off += total;
            int k = 0;
            while (off >= dash[k]) { off -= dash[k]; k = (k + 1) % dash.Length; }
            double left = dash[k] - off;   // what is left of the current dash or gap
            bool on = k % 2 == 0;
            List<double> piece = on ? new List<double> { pts[0], pts[1] } : null;
            for (int i = 2; i < pts.Count; i += 2)
            {
                double ax = pts[i - 2], ay = pts[i - 1], bx = pts[i], by = pts[i + 1];
                double L = Math.Sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), pos = 0;
                while (L - pos > left)
                {
                    pos += left;
                    double t = pos / L, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
                    if (on) { piece.Add(x); piece.Add(y); yield return piece; piece = null; }
                    else piece = new List<double> { x, y };
                    on = !on; k = (k + 1) % dash.Length; left = dash[k];
                }
                left -= L - pos;
                if (on) { piece.Add(bx); piece.Add(by); }
            }
            if (on && piece != null && piece.Count >= 4) yield return piece;
        }

        void StrokeLine(List<double> p, bool closed, double hw)
        {
            int n = p.Count / 2;
            // drop repeated points
            var q = new List<double>(p.Count);
            for (int i = 0; i < n; i++)
            {
                double x = p[2 * i], y = p[2 * i + 1];
                int m = q.Count;
                if (m >= 2 && Math.Abs(q[m - 2] - x) < 1e-9 && Math.Abs(q[m - 1] - y) < 1e-9) continue;
                q.Add(x); q.Add(y);
            }
            if (closed && q.Count >= 4 && Math.Abs(q[0] - q[q.Count - 2]) < 1e-9 && Math.Abs(q[1] - q[q.Count - 1]) < 1e-9) q.RemoveRange(q.Count - 2, 2);
            n = q.Count / 2;
            if (n < 2)
            {
                if (n == 1 && st.cap == "round") Disc(q[0], q[1], hw);
                return;
            }
            int segs = closed ? n : n - 1;
            for (int i = 0; i < segs; i++)
            {
                int j = (i + 1) % n;
                double ax = q[2 * i], ay = q[2 * i + 1], bx = q[2 * j], by = q[2 * j + 1];
                double dx = bx - ax, dy = by - ay, L = Math.Sqrt(dx * dx + dy * dy);
                if (L == 0) continue;
                double nx = -dy / L * hw, ny = dx / L * hw;
                if (!closed && st.cap == "square")
                {
                    double ex = dx / L * hw, ey = dy / L * hw;
                    if (i == 0) { ax -= ex; ay -= ey; }
                    if (i == segs - 1) { bx += ex; by += ey; }
                }
                Quad(ax + nx, ay + ny, bx + nx, by + ny, bx - nx, by - ny, ax - nx, ay - ny);
            }
            // joins
            for (int i = closed ? 0 : 1; i < (closed ? n : n - 1); i++)
            {
                int ip = (i - 1 + n) % n, inx = (i + 1) % n;
                double vx = q[2 * i], vy = q[2 * i + 1];
                if (st.join == "round") { Disc(vx, vy, hw); continue; }
                double d1x = vx - q[2 * ip], d1y = vy - q[2 * ip + 1], d2x = q[2 * inx] - vx, d2y = q[2 * inx + 1] - vy;
                double l1 = Math.Sqrt(d1x * d1x + d1y * d1y), l2 = Math.Sqrt(d2x * d2x + d2y * d2y);
                if (l1 == 0 || l2 == 0) continue;
                d1x /= l1; d1y /= l1; d2x /= l2; d2y /= l2;
                double cross = d1x * d2y - d1y * d2x;
                if (Math.Abs(cross) < 1e-12) continue;
                double side = cross > 0 ? -1 : 1;   // the outer side of the turn
                double n1x = -d1y * hw * side, n1y = d1x * hw * side, n2x = -d2y * hw * side, n2y = d2x * hw * side;
                if (st.join == "miter")
                {
                    double mx = n1x + n2x, my = n1y + n2y, ml = Math.Sqrt(mx * mx + my * my);
                    double cosHalf = ml / (2 * hw);
                    if (cosHalf > 1e-6 && 1 / cosHalf <= 10)
                    {
                        double k = hw / cosHalf / ml;
                        Quad(vx, vy, vx + n1x, vy + n1y, vx + mx * k, vy + my * k, vx + n2x, vy + n2y);
                        continue;
                    }
                }
                Tri(vx, vy, vx + n1x, vy + n1y, vx + n2x, vy + n2y);
            }
            if (!closed && st.cap == "round") { Disc(q[0], q[1], hw); Disc(q[2 * n - 2], q[2 * n - 1], hw); }
        }

        public void clip(string rule = "nonzero")
        {
            BoxReset();
            foreach (var sp in path) Poly(sp.p, 0, sp.p.Count / 2, false);
            var mask = new byte[W * H];
            var old = st.clip;
            if (by1 >= by0 && bx1 >= bx0)
            {
                int stride = W + 3, x0 = Math.Max(0, bx0), x1 = Math.Min(W + 2, bx1), y0 = Math.Max(0, by0), y1 = Math.Min(H - 1, by1);
                for (int y = y0; y <= y1; y++)
                {
                    int row = y * stride;
                    float sum = 0;
                    for (int x = x0; x <= x1; x++)
                    {
                        sum += acc[row + x]; acc[row + x] = 0;
                        if (x >= W) continue;
                        float cov = Math.Min(1, Math.Abs(sum));
                        int i = y * W + x;
                        mask[i] = (byte)(cov * (old != null ? old[i] : 255) + 0.5f);
                    }
                }
            }
            BoxReset();
            st.clip = mask;
        }

        // ---------- images ----------
        public void drawImage(HtmlCanvas img, double dx, double dy) => drawImage(img, 0, 0, img.width, img.height, dx, dy, img.width, img.height);
        public void drawImage(HtmlCanvas img, double dx, double dy, double dw, double dh) => drawImage(img, 0, 0, img.width, img.height, dx, dy, dw, dh);
        int[] colBuf = new int[0], rowBuf = new int[0];
        internal void InverseAt(double X, double Y, out double x, out double y) => Inverse(X, Y, out x, out y);
        public void drawImage(HtmlCanvas img, double sx, double sy, double sw, double sh, double dx, double dy, double dw, double dh)
        {
            if (img == null || img.width == 0 || img.height == 0 || sw == 0 || sh == 0 || dw == 0 || dh == 0) return;
            var src = img.px; int iw = img.Width, ih = img.Height;
            float ga = (float)st.alpha;
            // How Chromium (Skia) draws an image with imageSmoothingEnabled = false, measured on drawn pixels:
            //  * no turn (translate, scale, flip): no antialiasing; a device pixel is in when its centre lies in
            //    (left, right] × (top, bottom], so edges at .5 round up (an unscaled sprite at x 10.5 starts at pixel 11);
            //  * turned: the quad's edges are antialiased by exact area, like a fill;
            //  * a covered pixel takes the source pixel under its centre; a centre on a source pixel border takes the one
            //    before it (ceil(u) − 1), clamped to the source rectangle.
            if (st.b == 0 && st.c == 0)
            {
                // an unscaled sprite: whole source pixels, so the source pixel is the device pixel less one offset
                if (st.a == 1 && st.d == 1 && sw == dw && sh == dh && sw > 0 && sh > 0 && sx == Math.Floor(sx) && sy == Math.Floor(sy))
                {
                    int ox = (int)Math.Floor(dx + st.e + 0.5), oy = (int)Math.Floor(dy + st.f + 0.5), isx = (int)sx, isy = (int)sy, w = (int)sw, h = (int)sh;
                    int x0 = Math.Max(0, Math.Max(ox, ox - isx)), y0 = Math.Max(0, Math.Max(oy, oy - isy));
                    int x1 = Math.Min(W, Math.Min(ox + w, ox - isx + iw)), y1 = Math.Min(H, Math.Min(oy + h, oy - isy + ih));
                    bool keepClear = KeepClear, direct = Opaque1;
                    float k = ga / 255f;
                    bool memo = st.clip == null && (long)(x1 - x0) * (y1 - y0) >= MEMO_FROM;
                    if (memo) memoNow++;
                    for (int y = y0; y < y1; y++)
                    {
                        int srow = (y - oy + isy) * iw - ox + isx;
                        for (int x = x0; x < x1; x++)
                        {
                            uint p = src[srow + x];
                            if (p >> 24 == 0 && !keepClear) continue;
                            if (direct && p >> 24 == 255) { canvas.px[y * W + x] = p; continue; }
                            if (memo) BlendMemo(x, y, p, (p & 255) * k, (p >> 8 & 255) * k, (p >> 16 & 255) * k, (p >> 24) * k);
                            else Blend(x, y, (p & 255) * k, (p >> 8 & 255) * k, (p >> 16 & 255) * k, (p >> 24) * k);
                        }
                    }
                    return;
                }
                double ax0 = st.a * dx + st.e, ax1 = st.a * (dx + dw) + st.e, ay0 = st.d * dy + st.f, ay1 = st.d * (dy + dh) + st.f;
                int bx = (int)Math.Max(0, Math.Floor(Math.Min(ax0, ax1) + 0.5)), ex = (int)Math.Min(W, Math.Floor(Math.Max(ax0, ax1) + 0.5));
                int by = (int)Math.Max(0, Math.Floor(Math.Min(ay0, ay1) + 0.5)), ey = (int)Math.Min(H, Math.Floor(Math.Max(ay0, ay1) + 0.5));
                if (ex <= bx || ey <= by) return;
                var smp = new ImageSample(img, sx, sy, sw, sh, dx, dy, dw, dh);
                // no turn: the source column depends on x alone and the row on y alone, so look each up once
                if (!smp.Cols(bx, ex, by, ey, this, ref colBuf, ref rowBuf)) return;
                float kk = ga / 255f; bool over = Opaque1;
                bool memo2 = st.clip == null && (long)(ex - bx) * (ey - by) >= MEMO_FROM;
                if (memo2) memoNow++;
                for (int y = by; y < ey; y++)
                {
                    int row = rowBuf[y - by];
                    for (int x = bx; x < ex; x++)
                    {
                        uint p = src[row + colBuf[x - bx]];
                        if (p >> 24 == 0) continue;
                        if (over && p >> 24 == 255) { canvas.px[y * W + x] = p; continue; }
                        if (memo2) BlendMemo(x, y, p, (p & 255) * kk, (p >> 8 & 255) * kk, (p >> 16 & 255) * kk, (p >> 24) * kk);
                        else Blend(x, y, (p & 255) * kk, (p >> 8 & 255) * kk, (p >> 16 & 255) * kk, (p >> 24) * kk);
                    }
                }
                return;
            }
            // turned: the quad filled with the image as its paint
            BoxReset();
            Quad(Tx(dx, dy), Ty(dx, dy), Tx(dx + dw, dy), Ty(dx + dw, dy), Tx(dx + dw, dy + dh), Ty(dx + dw, dy + dh), Tx(dx, dy + dh), Ty(dx, dy + dh));
            Resolve(new ImageSample(img, sx, sy, sw, sh, dx, dy, dw, dh));
        }

        public CanvasGradient createLinearGradient(double x0, double y0, double x1, double y1) => new CanvasGradient(x0, y0, x1, y1);
        public CanvasGradient createRadialGradient(double x0, double y0, double r0, double x1, double y1, double r1) => new CanvasGradient(x0, y0, r0, x1, y1, r1);
        public CanvasPattern createPattern(HtmlCanvas img, string repeat = "repeat") => new CanvasPattern(img);

        public ImageData createImageData(double w, double h) => new ImageData((int)w, (int)h);
        public void putImageData(ImageData img, double dx, double dy)
        {
            int ox = (int)dx, oy = (int)dy;
            for (int y = 0; y < img.height; y++)
            {
                int Y = oy + y;
                if (Y < 0 || Y >= H) continue;
                for (int x = 0; x < img.width; x++)
                {
                    int X = ox + x;
                    if (X < 0 || X >= W) continue;
                    int k = (y * img.width + x) * 4;
                    float a = img.data[k + 3] / 255f;
                    canvas.px[Y * W + X] = Pack(img.data[k] / 255f * a, img.data[k + 1] / 255f * a, img.data[k + 2] / 255f * a, a);
                }
            }
        }
    }
}
