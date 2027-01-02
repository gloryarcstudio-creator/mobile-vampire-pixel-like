// `Parity sound REF.json [OUTDIR]`: every sound of Core/Sound against Chromium playing audio.js (js/sound.js), both with
// the same seeded Math.random. Compared: the loudness over time (RMS per 10 ms, as a correlation and as the level in
// dB), the pitch (zero crossings per 10 ms where it is heard) and the waveform itself (the samples' correlation in
// each loud 10 ms window, from REF.raw/NAME.f32; the 5th percentile of them).
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using Twilight.Core.Sound;

namespace Twilight.Parity
{
    static class SoundCheck
    {
        sealed class Env { public double[] rms; public double[] zc; public double all, peak; }

        static Env Envelope(float[] d)
        {
            const int W = 441;
            int n = d.Length / W;
            var e = new Env { rms = new double[n], zc = new double[n] };
            double sum = 0, peak = 0;
            for (int w = 0; w < n; w++)
            {
                double s = 0; int z = 0;
                for (int i = w * W; i < (w + 1) * W; i++) { s += d[i] * (double)d[i]; peak = Math.Max(peak, Math.Abs(d[i])); }
                // crossings with a little hysteresis (a third of the window's RMS), so ripple near zero doesn't count
                double r = Math.Sqrt(s / W), th = r / 3;
                int sg = 0;
                for (int i = w * W; i < (w + 1) * W; i++)
                {
                    int g = d[i] > th ? 1 : d[i] < -th ? -1 : 0;
                    if (g != 0 && g != sg) { if (sg != 0) z++; sg = g; }
                }
                sum += s; e.rms[w] = r; e.zc[w] = z;
            }
            e.all = Math.Sqrt(sum / (n * W)); e.peak = peak;
            return e;
        }

        static double Corr(double[] a, double[] b)
        {
            int n = Math.Min(a.Length, b.Length);
            double ma = 0, mb = 0;
            for (int i = 0; i < n; i++) { ma += a[i]; mb += b[i]; }
            ma /= n; mb /= n;
            double sab = 0, saa = 0, sbb = 0;
            for (int i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) * (a[i] - ma); sbb += (b[i] - mb) * (b[i] - mb); }
            return saa == 0 || sbb == 0 ? (saa == sbb ? 1 : 0) : sab / Math.Sqrt(saa * sbb);
        }

        public static int Check(string refFile, string outDir)
        {
            var doc = JsonDocument.Parse(File.ReadAllText(refFile));
            var rows = new List<(string k, double db, double corr, double zc, double wave, bool bad)>();
            var t0 = DateTime.Now;
            foreach (var p in doc.RootElement.EnumerateObject())
            {
                var js = new Env
                {
                    rms = p.Value.GetProperty("rms").EnumerateArray().Select(x => x.GetDouble()).ToArray(),
                    zc = p.Value.GetProperty("zc").EnumerateArray().Select(x => x.GetDouble()).ToArray(),
                    all = p.Value.GetProperty("all").GetDouble(), peak = p.Value.GetProperty("peak").GetDouble(),
                };
                string[] kn = p.Name.Split(':');
                float[] d = kn[0] == "sfx" ? Audio.renderSfx(kn[1], 2)
                    : kn[0] == "track" ? Audio.renderTrack(kn[1], 8)
                    : Audio.renderAmb(kn[1].Split('/')[0], kn[1].EndsWith("/dusk"), 8);
                if (d == null) { rows.Add((p.Name, double.NaN, 0, 0, 0, true)); continue; }
                var cs = Envelope(d);
                double db = 20 * Math.Log10((cs.all + 1e-9) / (js.all + 1e-9));
                double corr = Corr(js.rms, cs.rms);
                // pitch: zero crossings where both are well above their quiet parts, as a mean relative difference
                double zsum = 0; int zn = 0;
                double floor = Math.Max(js.rms.Max(), cs.rms.Max()) * 0.1;
                for (int i = 0; i < Math.Min(js.rms.Length, cs.rms.Length); i++)
                    if (js.rms[i] > floor && cs.rms[i] > floor) { zsum += Math.Abs(js.zc[i] - cs.zc[i]) / Math.Max(4, Math.Max(js.zc[i], cs.zc[i])); zn++; }
                double zc = zn > 0 ? zsum / zn : 0;
                // the waveform: the samples' correlation in each window where both are loud, the worst of them
                double wave = 1;
                string rawFile = Path.Combine(Path.ChangeExtension(refFile, null) + ".raw", p.Name.Replace(':', '_').Replace('/', '_') + ".f32");
                if (File.Exists(rawFile))
                {
                    var bytes = File.ReadAllBytes(rawFile);
                    var rj = new double[d.Length];
                    for (int i = 0; i < Math.Min(rj.Length, bytes.Length / 4); i++) rj[i] = BitConverter.ToSingle(bytes, i * 4);
                    var wc = new List<double>();
                    for (int w = 0; w + 1 < Math.Min(js.rms.Length, cs.rms.Length); w++)
                    {
                        if (js.rms[w] <= floor || cs.rms[w] <= floor) continue;
                        var a = new double[441]; var b = new double[441];
                        for (int i = 0; i < 441; i++) { a[i] = rj[w * 441 + i]; b[i] = d[w * 441 + i]; }
                        wc.Add(Corr(a, b));
                    }
                    if (wc.Count > 0) { wc.Sort(); wave = wc[wc.Count / 20]; }   // the 5th percentile: one click at a step is not the sound
                }
                bool silent = js.all < 1e-6 && cs.all < 1e-6;
                bool bad = !silent && (Math.Abs(db) > 0.5 || corr < 0.99 || zc > 0.1 || wave < 0.95);
                rows.Add((p.Name, silent ? 0 : db, silent ? 1 : corr, zc, wave, bad));
                if (outDir != null && p.Value.TryGetProperty("raw", out var rawJs))
                {
                    var rj = rawJs.EnumerateArray().Select(x => x.GetDouble()).ToArray();
                    Directory.CreateDirectory(outDir);
                    File.WriteAllText(Path.Combine(outDir, p.Name.Replace(':', '_').Replace('/', '_') + ".raw.tsv"),
                        string.Join("\n", Enumerable.Range(0, Math.Min(rj.Length, d.Length)).Select(i => $"{i}\t{rj[i]:G5}\t{d[i]:G5}")));
                }
                if (outDir != null && bad)
                {
                    Directory.CreateDirectory(outDir);
                    File.WriteAllText(Path.Combine(outDir, p.Name.Replace(':', '_').Replace('/', '_') + ".tsv"),
                        string.Join("\n", Enumerable.Range(0, Math.Min(js.rms.Length, cs.rms.Length)).Select(i => $"{i * 10}\t{js.rms[i]:G4}\t{cs.rms[i]:G4}\t{js.zc[i]}\t{cs.zc[i]}")));
                }
            }
            foreach (var r in rows.Where(r => r.bad).OrderBy(r => r.corr))
                Console.WriteLine($"  {r.k,-28} level {r.db,6:F2} dB  envelope r {r.corr:F3}  pitch {r.zc * 100,5:F1}%  waveform r {r.wave:F3}");
            int badN = rows.Count(r => r.bad);
            var ok = rows.Where(r => !r.bad).ToList();
            Console.WriteLine($"{rows.Count} sounds, {badN} apart (|level| > 0.5 dB, envelope r < 0.99, pitch > 10% or waveform r < 0.95); " +
                $"the rest: level within {(ok.Count > 0 ? ok.Max(r => Math.Abs(r.db)) : 0):F2} dB, envelope r ≥ {(ok.Count > 0 ? ok.Min(r => r.corr) : 1):F3}, " +
                $"pitch within {(ok.Count > 0 ? ok.Max(r => r.zc) * 100 : 0):F1}%, waveform r ≥ {(ok.Count > 0 ? ok.Min(r => r.wave) : 1):F3}; " +
                $"{(DateTime.Now - t0).TotalSeconds:F1} s");
            return badN == 0 ? 0 : 1;
        }

        // `Parity soundperf [seconds]`: a thick fight's worth of sound through the live path (a theme, the forest's air,
        // a small sound every frame and a cue now and then, in blocks of 1024 frames at 48 kHz), and the time it takes
        public static int Perf(double seconds)
        {
            var a = new Audio();
            a.unlock(48000);
            a.music("run"); a.ambience("forest", false);
            var names = new System.Collections.Generic.List<string>(a.SoundNames);
            string[] busy = { "hit", "kill", "gem", "shoot", "crithit", "coin", "zap", "flare", "bite", "throw" };
            var rnd = new Random(1);
            var buf = new float[1024 * 2];
            int blocks = (int)(seconds * 48000 / 1024);
            var sw = System.Diagnostics.Stopwatch.StartNew();
            double worst = 0;
            for (int b = 0; b < blocks; b++)
            {
                // about 47 blocks a second: two small sounds each (the throttle lets through what it lets through) and
                // a random sound of the whole table twice a second
                a.play(busy[rnd.Next(busy.Length)]); a.play(busy[rnd.Next(busy.Length)]);
                if (b % 24 == 0) a.play(names[rnd.Next(names.Count)]);
                var t0 = sw.Elapsed.TotalMilliseconds;
                Array.Clear(buf, 0, buf.Length);
                a.context.render(buf, 1024, 2, add: true);
                worst = Math.Max(worst, sw.Elapsed.TotalMilliseconds - t0);
                System.Threading.Thread.Sleep(0);
            }
            double ms = sw.Elapsed.TotalMilliseconds;
            Console.WriteLine($"{seconds} s of a fight's sound in {ms:F0} ms ({seconds * 1000 / ms:F1}× real time); a block of 21.3 ms took {ms / blocks:F2} ms on average, {worst:F2} ms at worst");
            return 0;
        }
    }
}
