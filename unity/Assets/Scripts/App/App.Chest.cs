// main.js chestScene and fateSpin. Открытие сундука: before a chest's cards a short scene plays on a small canvas
// scaled up, so it stays pixel art. The chest rattles, light leaks from under the lid, then the lid flies open: a flash,
// turning rays, a spray of coins and sparks. From an evolution chest the reborn weapon rises in violet light.
// «Жребий»: a gold frame runs over the cards, slowing with each hop, and stops on the card the run drew.
using System;
using System.Collections.Generic;
using Twilight.Core;
using UnityEngine;
using UnityEngine.UIElements;
using static Twilight.App.Ui;

namespace Twilight.App
{
    public sealed partial class App
    {
        sealed class ChestBit { public bool coin; public double x, y, vx, vy, f, t; public string c; }

        // the scene's element; `done` is called once it has played (about a second) or when the player taps it
        VisualElement chestScene(string evoIcon, Action done, bool big)
        {
            const int W = 120, H = 84;
            const double OPEN = 0.55, END = 1.25, cx = W / 2.0, cy = H - 30;
            var cv = new HtmlCanvas(W, H); var c = cv.getContext("2d");
            c.imageSmoothingEnabled = false;
            var tex = new Texture2D(W, H, TextureFormat.RGBA32, false) { filterMode = FilterMode.Point, wrapMode = TextureWrapMode.Clamp };
            var buf = new Color32[W * H];
            var img = new Image { image = tex, scaleMode = ScaleMode.ScaleToFit };
            var goldEl = Div("cgold");
            var fx = Div("chestfx", img, goldEl);
            var closed = Render.sprite(big ? "chestBig" : "chest"); var open = Render.sprite(big ? "chestBigOpen" : "chestOpen");
            var item = evoIcon != null ? Render.sprite(evoIcon) : null;
            string[] ray = evoIcon != null ? new[] { "169,121,255", "255,213,74" } : new[] { "255,213,74", "255,240,190" };
            var bits = new List<ChestBit>();
            var rng = new System.Random();
            double t0 = Now(), last = 0, popAt = -1;
            bool opened = false, over = false;
            IVisualElementScheduledItem loop = null;
            void finish()
            {
                if (over) return;
                over = true; loop?.Pause();
                done();
            }
            fx.RegisterCallback<PointerDownEvent>(_ => finish());
            fx.userData = (Action)finish;   // so a key (Ui.Press) skips it as a tap does
            sfx.play("chestshake");
            void burst()
            {
                opened = true;
                sfx.play(evoIcon != null ? "evoopen" : "chestopen");
                int coins = evoIcon != null ? 6 : big ? 18 : 11;
                for (int i = 0; i < coins; i++)
                    bits.Add(new ChestBit { coin = true, x = cx, y = cy - 6, vx = (rng.NextDouble() - 0.5) * 90, vy = -70 - rng.NextDouble() * 55, f = rng.NextDouble() * 4 });
                for (int i = 0; i < 26; i++)
                {
                    double a = rng.NextDouble() * Math.PI * 2, v = 25 + rng.NextDouble() * 60;
                    bits.Add(new ChestBit { x = cx, y = cy - 8, vx = Math.Cos(a) * v, vy = Math.Sin(a) * v - 30, c = i % 3 != 0 ? ray[0] : "255,255,255" });
                }
                if (Js.T(game.chestGold))
                {
                    goldEl.Clear();
                    goldEl.Add(Pic(icon("iCoin"))); goldEl.Add(Text(null, "+" + JsNum.ToString(game.chestGold)));
                    popAt = Now();
                }
            }
            string A(double v) => v.ToString("0.00", INV);
            void tick()
            {
                if (over) return;
                if (fx.panel == null) { over = true; loop?.Pause(); return; }   // the panel went away under it
                double t = (Now() - t0) / 1000, dt = Math.Min(0.05, t - last); last = t;
                if (!opened && t >= OPEN) burst();
                c.clearRect(0, 0, W, H);
                // glow behind the chest: a seam of light before, a wide halo after
                double k = opened ? Math.Min(1, (t - OPEN) / 0.2) : t / OPEN;
                var halo = c.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, opened ? 46 : 10 + k * 10);
                halo.addColorStop(0, "rgba(" + ray[1] + "," + A(opened ? 0.55 : 0.35 * k) + ")"); halo.addColorStop(1, "rgba(" + ray[0] + ",0)");
                c.fillStyle = halo; c.fillRect(0, 0, W, H);
                if (opened)
                {   // rays turning behind the open chest, each fading out before the edge of the scene
                    double a0 = t * 0.7, len = 64 * Math.Min(1, (t - OPEN) / 0.25);
                    var fade = new CanvasGradient[2];
                    for (int j = 0; j < 2; j++)
                    {
                        var g = c.createRadialGradient(cx, cy - 6, 4, cx, cy - 6, len);
                        g.addColorStop(0, "rgba(" + ray[j] + "," + A(0.4 * k) + ")"); g.addColorStop(1, "rgba(" + ray[j] + ",0)");
                        fade[j] = g;
                    }
                    for (int i = 0; i < 12; i++)
                    {
                        double a = a0 + i / 12.0 * Math.PI * 2;
                        c.fillStyle = fade[i % 2];
                        c.beginPath(); c.moveTo(cx, cy - 6);
                        c.lineTo(cx + Math.Cos(a - 0.08) * len, cy - 6 + Math.Sin(a - 0.08) * len);
                        c.lineTo(cx + Math.Cos(a + 0.08) * len, cy - 6 + Math.Sin(a + 0.08) * len);
                        c.fill();
                    }
                }
                // the chest, drawn at twice its size: rattling and hopping before it opens
                double dx = 0, dy = 0;
                if (!opened) { double amp = 0.4 + t * 2.6; dx = Math.Round(Math.Sin(t * 55) * amp); dy = t > 0.3 ? -Math.Round(Math.Abs(Math.Sin(t * 24)) * 2) : 0; }
                var im = opened ? open : closed; double cw = im.width * 2, ch = im.height * 2;
                c.drawImage(im, Math.Round(cx - cw / 2) + dx, Math.Round(cy + 15 - ch) + dy, cw, ch);
                if (!opened && t > 0.15)
                {   // light leaking from under the lid
                    c.fillStyle = "rgba(255,240,190," + A(0.4 + 0.6 * k) + ")";
                    c.fillRect(Math.Round(cx - 14) + dx, Math.Round(cy + 15 - ch + 12) + dy, 28, 1);
                }
                if (item != null)
                {   // the reborn weapon rises out of the chest
                    double q = Math.Min(1, Math.Max(0, (t - OPEN - 0.1) / 0.45)), e = 1 - (1 - q) * (1 - q);
                    if (q > 0)
                    {
                        double iy = cy - 10 - e * 24 + Math.Sin(t * 4) * 1.5;
                        var g2 = c.createRadialGradient(cx, iy, 1, cx, iy, 22);
                        g2.addColorStop(0, "rgba(230,210,255," + A(0.7 * e) + ")"); g2.addColorStop(1, "rgba(169,121,255,0)");
                        c.fillStyle = g2; c.fillRect(cx - 24, iy - 24, 48, 48);
                        c.globalAlpha = Math.Min(1, q * 2);
                        c.drawImage(item, Math.Round(cx - item.width), Math.Round(iy - item.height), item.width * 2, item.height * 2);
                        c.globalAlpha = 1;
                    }
                }
                foreach (var b in bits)
                {   // coins and sparks fly out and fall
                    b.t += dt; b.vy += (b.coin ? 170 : 60) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
                    if (b.coin)
                    {
                        if (b.y > cy + 13) { b.y = cy + 13; b.vy *= -0.35; b.vx *= 0.6; }
                        c.globalAlpha = Math.Max(0, Math.Min(1, 1.6 - b.t));
                        var ci = Render.sprite("coin", Math.Floor(b.f + b.t * 12));
                        c.drawImage(ci, Math.Round(b.x - ci.width / 2), Math.Round(b.y - ci.height / 2));
                    }
                    else
                    {
                        c.globalAlpha = Math.Max(0, 1 - b.t / 0.7);
                        c.fillStyle = "rgb(" + b.c + ")"; c.fillRect(Math.Round(b.x), Math.Round(b.y), 1, 1);
                    }
                }
                c.globalAlpha = 1;
                if (opened && opts.flash && t - OPEN < 0.25)
                {   // a white burst where the lid flew off
                    var f = c.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, 50);
                    f.addColorStop(0, "rgba(255,255,255," + A(0.9 * (1 - (t - OPEN) / 0.25)) + ")"); f.addColorStop(1, "rgba(255,255,255,0)");
                    c.fillStyle = f; c.fillRect(0, 0, W, H);
                }
                Upload(cv, tex, buf);
                if (popAt >= 0) goldPop(goldEl, (Now() - popAt) / 900);
                if (t >= END) finish();
            }
            loop = fx.schedule.Execute(tick).Every(16);
            tick();
            return fx;
        }

        // the chest's gold: goldpop .9s ease-out — in from below and small, a bounce, then up a little
        static void goldPop(VisualElement e, double p)
        {
            p = Math.Min(1, p);
            double q = 1 - (1 - p) * (1 - p);   // ease-out over the whole run, near enough for nine frames
            double op, y, sc;
            if (q < 0.3) { double u = q / 0.3; op = u; y = 10 * (1 - u); sc = 0.6 + 0.55 * u; }
            else if (q < 0.45) { double u = (q - 0.3) / 0.15; op = 1; y = 0; sc = 1.15 - 0.15 * u; }
            else { double u = (q - 0.45) / 0.55; op = 1; y = -6 * u; sc = 1; }
            e.style.opacity = (float)op;
            e.style.translate = new Translate(new Length(-50, LengthUnit.Percent), (float)y);
            e.style.scale = new Scale(new Vector2((float)sc, (float)sc));
        }

        // a canvas (premultiplied, first row on top) onto a texture of its size (straight alpha, rows turned over)
        static void Upload(HtmlCanvas cv, Texture2D tex, Color32[] buf)
        {
            int W = cv.Width, H = cv.Height;
            for (int y = 0; y < H; y++)
                for (int x = 0; x < W; x++)
                {
                    uint p = cv.px[y * W + x];
                    byte a = (byte)(p >> 24);
                    if (a == 0) { buf[(H - 1 - y) * W + x] = default; continue; }
                    byte r = (byte)(p & 255), g = (byte)(p >> 8 & 255), b = (byte)(p >> 16 & 255);
                    if (a < 255) { r = (byte)Math.Min(255, r * 255 / a); g = (byte)Math.Min(255, g * 255 / a); b = (byte)Math.Min(255, b * 255 / a); }
                    buf[(H - 1 - y) * W + x] = new Color32(r, g, b, a);
                }
            tex.SetPixels32(buf);
            tex.Apply(false, false);
        }

        // «Жребий»: once the cards are in, a gold frame runs over them, slowing with each hop and ticking, and stops on
        // the card the run drew; it glows for a moment and is taken. A tap or a key lands it at once; one card (an
        // evolution) skips the run of the frame. Returns `land`, which hurries it on
        Action fateSpin(VisualElement cards, Label subEl, bool fresh, Action<int> take)
        {
            int n = game.offer.Count, at = double.IsNaN(game.fatePick) ? 0 : (int)game.fatePick, hops = n > 1 ? 2 * n + at : 0;
            int k = 0; bool done = false;
            IVisualElementScheduledItem timer = null;
            void show(int i) { int j = 0; foreach (var b in cards.Children()) b.EnableInClassList("lit", j++ == i); }
            void land()
            {
                if (done) return;
                done = true; timer?.Pause(); show(at);
                if (at < cards.childCount)
                {
                    var b = cards.ElementAt(at);
                    b.AddToClassList("fated");
                    // cardFate .6s steps(6): the frame flares bright and back three times
                    for (int s = 0; s <= 6; s++) { int ss = s; b.schedule.Execute(() => b.EnableInClassList("flare", ss % 2 == 0 && ss < 6)).StartingIn(100 * s); }
                }
                subEl.text = "Жребий брошен";
                sfx.play("fateland");
                cards.schedule.Execute(() => take(at)).StartingIn(650);
            }
            void hop()
            {
                if (done) return;
                show(k % n);
                if (k >= hops) { land(); return; }
                sfx.play("fatetick");
                timer = cards.schedule.Execute(hop).StartingIn((long)(70 * Math.Pow(1.17, k++)));
            }
            timer = cards.schedule.Execute(hop).StartingIn(fresh ? 450 : 200);
            return land;
        }

        // fresh cards (a new level, a reroll) slide in one after another (cardin .3s ease-out, 0.06 s apart)
        static void RevealCards(VisualElement cards)
        {
            int i = 0;
            foreach (var b in cards.Children())
            {
                var card = b; long delay = 60 * i++;
                card.style.opacity = 0;
                card.style.translate = new Translate(0, 14);
                double start = -1;
                IVisualElementScheduledItem it = null;
                it = card.schedule.Execute(() =>
                {
                    if (start < 0) start = Now();
                    double p = Math.Min(1, (Now() - start) / 300), e = 1 - (1 - p) * (1 - p);
                    card.style.opacity = StyleKeyword.Null;
                    if (p < 1) card.style.opacity = (float)e;
                    card.style.translate = p < 1 ? new Translate(0, (float)(14 * (1 - e))) : new StyleTranslate(StyleKeyword.Null);
                    if (p >= 1) it.Pause();
                }).StartingIn(delay).Every(16);
            }
        }
    }
}
