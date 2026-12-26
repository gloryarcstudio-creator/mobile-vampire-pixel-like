// `Parity drawperf [steps] [seed] [map[+challenge…]] [out]`: what a frame costs. A run of the god-mode hero walking in a slow circle (the
// cards taken as Driver takes them), drawn after every step on a phone's buffer (390×844 at dpr 3), timed per minute of
// play: the simulation step, the draw, and the draw's worst frame. Mobile CPUs under IL2CPP run this some times slower.
// With OUT, every frame's hash goes to OUT.hashes and every 600th frame's pixels to OUT.K.px: run it before and after a
// change to the canvas, and `drawcmp A B` says which frames differ and by how much (a speed-up should change none).
// SLOW=1 in the environment lists every frame over 16 ms (the first frame of a kind is slow here only for the JIT
// compiling the big draw methods; IL2CPP compiles ahead of time).
using System;
using System.Diagnostics;
using System.IO;
using Twilight.Core;

namespace Twilight.Parity
{
    static class Perf
    {
        public static int Draw(int steps, double seed, string map, string outPath = null)
        {
            var hashes = outPath != null ? new System.Text.StringBuilder() : null;
            string root = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".."));
            if (!SpriteBank.Loaded) SpriteBank.Load(File.ReadAllBytes(Path.Combine(root, "Assets", "Resources", "Art", "sprites.bytes")));
            double now = 0;
            Render.clock = () => now;
            Render.random = () => 0.5;
            Render.Init();
            Render.Resize(390 * 3, 844 * 3, 3);
            // MAP+CHAL+CHAL…: a map with challenges on (forest+dark: the darkness)
            var parts = map.Split('+');
            var s = Sim.createGame(seed, new GameOpts { map = parts[0], hero = "wanderer", god = true, challenges = new System.Collections.Generic.List<string>(parts[1..]) });
            s.view = new View { w = 390 / 1.7, h = 844 / 1.7 };
            var sim = new Stopwatch(); var draw = new Stopwatch();
            double worst = 0, minuteSim = 0, minuteDraw = 0;
            int perMinute = 3600;
            Console.WriteLine($"screen {Render.Screen.Width}×{Render.Screen.Height}");
            for (int k = 1; k <= steps; k++)
            {
                double a = k / 600.0;
                sim.Restart();
                Sim.stepGame(s, 1.0 / 60, new Input { x = Math.Cos(a), y = Math.Sin(a) });
                Driver.Settle(s);
                if (s.won && !s.endless) Sim.enterEndless(s);
                s.events.Clear();
                minuteSim += sim.Elapsed.TotalMilliseconds;
                now += 1000.0 / 60;
                draw.Restart();
                Render.draw(s, 0.5, 0);
                double d = draw.Elapsed.TotalMilliseconds;
                minuteDraw += d; if (k > 60) worst = Math.Max(worst, d);
                if (k > 60 && d > 16 && Environment.GetEnvironmentVariable("SLOW") != null) Console.WriteLine($"  slow frame {k}: {d:F1} ms");
                if (hashes != null)
                {
                    var px = Render.Screen.px; ulong hh = 14695981039346656037;
                    foreach (var p in px) { hh ^= p; hh *= 1099511628211; }
                    hashes.Append(hh.ToString("x16")).Append('\n');
                    if (k % 600 == 0)
                    {
                        var bytes = new byte[px.Length * 4];
                        Buffer.BlockCopy(px, 0, bytes, 0, bytes.Length);
                        File.WriteAllBytes(outPath + "." + k + ".px", bytes);
                    }
                }
                if (k % perMinute == 0)
                {
                    Console.WriteLine($"minute {k / perMinute}: foes {s.enemies.Count,4}  step {minuteSim / perMinute:F2} ms  draw {minuteDraw / perMinute:F2} ms (worst {worst:F1})");
                    minuteSim = minuteDraw = worst = 0;
                }
            }
            if (hashes != null) File.WriteAllText(outPath + ".hashes", hashes.ToString());
            return 0;
        }

        // two drawperf runs' frames: how many differ, and for the kept ones how many pixels and how far
        public static int Compare(string a, string b)
        {
            var ha = File.ReadAllLines(a + ".hashes"); var hb = File.ReadAllLines(b + ".hashes");
            int diff = 0, first = -1;
            for (int i = 0; i < Math.Min(ha.Length, hb.Length); i++) if (ha[i] != hb[i]) { diff++; if (first < 0) first = i + 1; }
            Console.WriteLine($"{Math.Min(ha.Length, hb.Length)} frames, {diff} differ" + (first > 0 ? $" (first at step {first})" : ""));
            foreach (var fa in Directory.GetFiles(Path.GetDirectoryName(Path.GetFullPath(a)), Path.GetFileName(a) + ".*.px"))
            {
                string k = fa.Substring(Path.GetFullPath(a).Length + 1).Split('.')[0];
                string fb = b + "." + k + ".px";
                if (!File.Exists(fb)) continue;
                var x = File.ReadAllBytes(fa); var y = File.ReadAllBytes(fb);
                int n = 0, over8 = 0, max = 0;
                for (int i = 0; i < Math.Min(x.Length, y.Length); i++) { int dd = Math.Abs(x[i] - y[i]); if (dd > 0) n++; if (dd > 8) over8++; max = Math.Max(max, dd); }
                if (n > 0) Console.WriteLine($"  step {k}: {n} channel values differ, {over8} by more than 8, at most {max}");
            }
            return diff == 0 ? 0 : 1;
        }
    }
}
