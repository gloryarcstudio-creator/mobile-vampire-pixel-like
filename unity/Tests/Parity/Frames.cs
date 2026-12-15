// Replays a scenario written by js/frames.js: the C# simulation steps with the same inputs, Render draws after every
// step as render.js did in Chromium, the state hash is checked after every step, and at the steps the JavaScript run
// kept a frame of, the C# frame is compared with it pixel by pixel (JS | C# | difference ×4 in OUTDIR/frameK.png).
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Text.Json;
using Twilight.Core;

namespace Twilight.Parity
{
    static class Frames
    {
        public static int Check(string file, string outDir)
        {
            var doc = JsonDocument.Parse(File.ReadAllText(file)).RootElement;
            var sc = doc.GetProperty("scenario");
            string root = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".."));
            if (!SpriteBank.Loaded) SpriteBank.Load(File.ReadAllBytes(Path.Combine(root, "Assets", "Resources", "Art", "sprites.bytes")));
            double now = 0;
            Render.clock = () => now;
            Render.random = () => 0.5;
            Render.Init();
            var size = sc.GetProperty("size"); double dpr = sc.GetProperty("dpr").GetDouble();
            Render.Resize(Math.Round(size[0].GetDouble() * dpr), Math.Round(size[1].GetDouble() * dpr), dpr);

            var chal = new List<string>();
            foreach (var c in sc.GetProperty("challenges").EnumerateArray()) chal.Add(c.GetString());
            var s = Sim.createGame(sc.GetProperty("seed").GetDouble(), new GameOpts
            {
                map = sc.GetProperty("map").GetString(), hero = sc.GetProperty("hero").GetString(), challenges = chal, god = sc.GetProperty("god").GetBoolean(),
            });
            var view = sc.GetProperty("view");
            s.view = new View { w = view[0].GetDouble(), h = view[1].GetDouble() };
            foreach (var g in sc.GetProperty("give").EnumerateArray()) Driver.Give(s, g.GetString());
            int drawEvery = sc.GetProperty("drawEvery").GetInt32();

            var want = new Dictionary<int, JsonElement>();
            foreach (var f in doc.GetProperty("frames").EnumerateArray()) want[f.GetProperty("k").GetInt32()] = f;
            var hashes = doc.GetProperty("hashes");
            var inputs = doc.GetProperty("inputs");
            if (outDir != null) Directory.CreateDirectory(outDir);
            int steps = inputs.GetArrayLength(), bad = 0;
            var drawTime = new Stopwatch();
            if (StateDump.Hash(StateDump.Canon(s)) != hashes[0].GetString()) { Console.WriteLine("step 0: the new game differs from JavaScript's"); return 1; }
            for (int k = 1; k <= steps; k++)
            {
                var inp = inputs[k - 1];
                Sim.stepGame(s, 1.0 / 60, new Input { x = inp[0].GetDouble(), y = inp[1].GetDouble() });
                Driver.Settle(s);
                if (s.won && !s.endless) Sim.enterEndless(s);
                now += 1000.0 / 60;
                if (k % drawEvery == 0) { drawTime.Start(); Render.draw(s, 0.5, 0); drawTime.Stop(); }
                string text = StateDump.Canon(s), got = StateDump.Hash(text);
                s.events.Clear();
                if (got != hashes[k].GetString())
                {
                    File.WriteAllText(Path.ChangeExtension(file, null) + $".cs.state{k}.json", text);
                    Console.WriteLine($"step {k} (t {JsNum.ToString(s.t)}): the state differs from JavaScript's after the draw (C# state in …cs.state{k}.json; js/frames.js … --dump {k} writes JavaScript's)");
                    return 1;
                }
                if (want.TryGetValue(k, out var f)) bad += Compare(f, k, outDir) ? 0 : 1;
            }
            int drawn = steps / drawEvery;
            Console.WriteLine($"{steps} steps, every state the same; {want.Count} frames compared, {bad} over the limit; draw {drawTime.Elapsed.TotalMilliseconds / Math.Max(1, drawn):F2} ms a frame");
            return bad == 0 ? 0 : 1;
        }

        // the C# frame against the JavaScript one: a frame passes when under 1% of its pixels are more than 32 apart
        static bool Compare(JsonElement f, int k, string outDir)
        {
            int w = f.GetProperty("w").GetInt32(), h = f.GetProperty("h").GetInt32();
            var js = Convert.FromBase64String(f.GetProperty("rgba").GetString());
            var cv = Render.Screen;
            if (cv.Width != w || cv.Height != h) { Console.WriteLine($"  frame {k}: C# {cv.Width}×{cv.Height}, JS {w}×{h}"); return false; }
            var cs = Pixels.Straight(cv);
            int over8 = 0, over32 = 0, max = 0;
            for (int i = 0; i < w * h; i++)
            {
                int d = 0;
                for (int c = 0; c < 4; c++) d = Math.Max(d, Math.Abs(js[i * 4 + c] - cs[i * 4 + c]));
                if (d > 8) over8++;
                if (d > 32) over32++;
                if (d > max) max = d;
            }
            double p8 = 100.0 * over8 / (w * h), p32 = 100.0 * over32 / (w * h);
            bool ok = p32 < 1;
            Console.WriteLine($"  frame {k}: {w}×{h}, {p8:F2}% of pixels more than 8 apart, {p32:F2}% more than 32, most {max}{(ok ? "" : "  ← over the limit")}");
            if (outDir != null) Pixels.WriteCompare(Path.Combine(outDir, $"frame{k}.png"), w, h, js, cs, 2);
            return ok;
        }
    }
}
