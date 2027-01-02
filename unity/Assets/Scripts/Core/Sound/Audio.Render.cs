// audio.js's offline renders (renderTrack, renderAmb) and one more for a single sound, for the tests: each plays into a
// context of its own at 44.1 kHz and returns the samples. `Parity sound` compares them with Chromium's
// OfflineAudioContext playing audio.js itself (js/sound.js).
using System;

namespace Twilight.Core.Sound
{
    public sealed partial class Audio
    {
        // a fresh synth with its context made, every switch on and at full level; Math.random is a seeded mulberry32
        // here and in js/sound.js, so the noise and every random pick come out the same as in Chromium
        static Audio Offline(uint seed, bool noise = true)
        {
            var a = new Audio(true, true, VOL_STEPS, VOL_STEPS);
            a.Rand = Mulberry32(seed);
            a.ctx = new AudioContext(44100);
            var ctx = a.ctx;
            a.bus = ctx.createGain(); a.bus.keep = true; a.bus.gain.value = 1; a.bus.connect(ctx.destination);
            a.musicBus = ctx.createGain(); a.musicBus.keep = true; a.musicBus.gain.value = 0.7; a.musicBus.connect(ctx.destination);
            a.ambBus = ctx.createGain(); a.ambBus.keep = true; a.ambBus.gain.value = 1; a.ambBus.connect(a.bus);
            if (!noise) return a;
            a.noise = ctx.createBuffer(1, 22050, 44100);
            var d = a.noise.getChannelData(0);
            for (int i = 0; i < d.Length; i++) d[i] = (float)(a.Rand() * 2 - 1);
            return a;
        }
        static Func<double> Mulberry32(uint s) => () =>
        {
            s += 0x6D2B79F5;
            uint t = (s ^ (s >> 15)) * (1 | s);
            t = (t + (t ^ (t >> 7)) * (61 | t)) ^ t;
            return (t ^ (t >> 14)) / 4294967296.0;
        };

        /// <summary>One sound effect as its SFX entry plays it (no throttle, no mix), `seconds` long.</summary>
        public static float[] renderSfx(string name, double seconds = 2, uint seed = 1)
        {
            var a = Offline(seed);
            if (!a.SFX.TryGetValue(name, out var s)) return null;
            s.fn();
            return a.ctx.renderOffline(seconds);
        }

        /// <summary>`seconds` of a theme, as renderTrack plays it: every step scheduled from 0.05 s on.</summary>
        public static float[] renderTrack(string name, double seconds = 8, uint seed = 1)
        {
            var T = MUSIC[name];
            if (T == null) return null;
            var a = Offline(seed);
            double sd = 60 / T.bpm / 4;
            long st = 0;
            for (double t = 0.05; t < seconds - 0.3; st++, t += sd) a.playStep(T, st % (16 * T.bars.Length), t, sd);
            return a.ctx.renderOffline(seconds);
        }

        /// <summary>`seconds` of a map's air as renderAmb plays it: the bed and the calls compressed so each sounds at
        /// least once (`only`: "bed", or one call's name).</summary>
        public static float[] renderAmb(string name, bool dusk, double seconds = 10, string only = null, uint seed = 1)
        {
            var A = AMB[name];
            if (A == null) return null;
            var a = Offline(seed, noise: false);   // (renderAmb plays on the live synth's half-second noise, never made there)
            var b = only != null && only != "bed" ? null : a.bedStart(A);
            var calls = (dusk && A.dusk != null ? A.dusk : A.day) ?? Array.Empty<(string, double, double)>();
            foreach (var (k, every, _) in calls)
            {
                if (only != null && only != k) continue;
                for (double t = 0.3; t < seconds - 1.2; t += Math.Min(every, seconds / 3)) a.CALLS[k](t);
            }
            if (b != null) foreach (var n in b.nodes) n.stop(seconds);
            return a.ctx.renderOffline(seconds);
        }
    }
}
