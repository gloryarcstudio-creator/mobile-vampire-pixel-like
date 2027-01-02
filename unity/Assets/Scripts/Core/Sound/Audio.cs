// audio.js: tiny synthesized sound effects, the music's step sequencer and each map's air, ported 1:1 against
// WebAudio.cs. The sound effects table is in Audio.Sfx.cs, the themes and the maps' beds in Music.g.cs.
//
// The front end calls play(), music(), ambience()… from the game thread; the context renders on the audio thread
// and runs schedule() (audio.js's setInterval) before each block. Every public call locks the context.
// Settings (on, levels) are kept by the front end, which passes them in (no localStorage here).
using System;
using System.Collections.Generic;
using System.Diagnostics;

#pragma warning disable IDE1006
namespace Twilight.Core.Sound
{
    public sealed class Track
    {
        public double bpm = double.NaN, swing;
        public (double root, string q)[] bars;
        public double[] bass, arp, kick, tom, drip, snare, hat;
        public string bassWave, arpWave, leadWave, padWave;
        public double bassVol, arpVol, arpOct, leadVol, padOct, padVol, snareVol, hatVol;
        public bool pad;
        public double[][] lead;
    }
    public sealed class Amb
    {
        public string bedType; public double bedHz, bedLevel; public bool bedWind;
        public (string name, double min, double max)[] day, dusk;
    }

    public sealed partial class Audio
    {
        AudioContext ctx;
        bool on = true, musicOn = true;
        GainNode bus, musicBus, ambBus;
        AudioBuffer noise;
        readonly Dictionary<string, double> last = new Dictionary<string, double>();
        // Громкость: five steps for the sounds and five for the music, apart from the on/off switches (the loudest is
        // how it always was). A step is a gain on a curve, so each one sounds about as much quieter as the one before
        public const int VOL_STEPS = 5;
        static double volGain(double n) => Math.Pow(n / VOL_STEPS, 1.6);
        int sfxLvl = VOL_STEPS, musLvl = VOL_STEPS;
        Func<double> Rand = new Random().NextDouble;   // Math.random (the tests put a seeded one in both)
        static readonly Stopwatch clock = Stopwatch.StartNew();
        static double nowMs() => clock.Elapsed.TotalMilliseconds;   // performance.now()

        public Audio(bool on = true, bool musicOn = true, int sfxLvl = VOL_STEPS, int musLvl = VOL_STEPS)
        {
            this.on = on; this.musicOn = musicOn;
            this.sfxLvl = Math.Max(1, Math.Min(VOL_STEPS, sfxLvl)); this.musLvl = Math.Max(1, Math.Min(VOL_STEPS, musLvl));
            InitCalls(); InitSfx();
        }

        public AudioContext context => ctx;
        public bool started => ctx != null;

        // the first touch: the context starts (Unity passes its output rate)
        public void unlock(double sampleRate)
        {
            if (ctx != null) return;
            ctx = new AudioContext(sampleRate);
            lock (ctx.sync)
            {
                bus = ctx.createGain(); bus.keep = true; bus.gain.value = volGain(sfxLvl); bus.connect(ctx.destination);
                musicBus = ctx.createGain(); musicBus.keep = true; musicBus.gain.value = 0; musicBus.connect(ctx.destination);
                ambBus = ctx.createGain(); ambBus.keep = true; ambBus.gain.value = ambPaused ? 0 : 1; ambBus.connect(bus);
                noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
                var d = noise.getChannelData(0);
                for (int i = 0; i < d.Length; i++) d[i] = (float)(Rand() * 2 - 1);
                ctx.onRender = schedule;
                if (track != null) startTrack(track);
                if (amb != null) { ambBuild(); ambReset(); }
            }
        }

        void tone(double f0, double f1, double dur, string type, double vol, double delay = 0, GainNode @out = null)
        {
            if (ctx == null || !on) return;
            @out = @out ?? bus;
            double t = ctx.currentTime + delay;
            vol *= mixVol; f0 *= mixPitch; f1 *= mixPitch;   // play() sets these for the sound it is making
            var o = ctx.createOscillator(); var g = ctx.createGain();
            o.type = type; o.frequency.setValueAtTime(f0, t);
            o.frequency.exponentialRampToValueAtTime(Math.Max(20, f1), t + dur);
            g.gain.value = vol; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g).connect(@out); o.start(t); o.stop(t + dur + 0.02);
        }

        void bell(double v)
        {   // a struck bell: a hum and a few inharmonic partials ringing out
            foreach (var p in new[] { new[] { 1, 1.8, 0.05 }, new[] { 2.01, 1.3, 0.03 }, new[] { 2.76, 0.9, 0.022 }, new[] { 5.4, 0.45, 0.012 }, new[] { 0.5, 2.2, 0.03 } })
                tone(277 * p[0], 277 * p[0] * 0.995, p[1], "sine", p[2] * v);
            tone(1600, 600, 0.03, "square", 0.02 * v);   // the clapper's strike
        }
        // a howling gust: band-passed noise that swells and fades, its pitch wandering, with a low moan under it
        void howl(double dur, double vol)
        {
            if (ctx == null || !on || noise == null) return;
            double t = ctx.currentTime; var src = ctx.createBufferSource(); var f = ctx.createBiquadFilter(); var g = ctx.createGain();
            src.buffer = noise; src.loop = true;
            f.type = "bandpass"; f.Q.value = 6;
            f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(900, t + dur * 0.4); f.frequency.linearRampToValueAtTime(500, t + dur);
            g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            src.connect(f).connect(g).connect(bus); src.start(t); src.stop(t + dur + 0.05);
            tone(110, 160, dur * 0.8, "sine", vol * 0.25, 0.2);
        }
        // Седая волчица: one voice of a howl, a tone that climbs from f0 to f1, holds and sinks to f2, swelling and dying away
        void bay(double f0, double f1, double f2, double dur, double vol, double delay = 0)
        {
            if (ctx == null || !on) return;
            double t = ctx.currentTime + delay; var o = ctx.createOscillator(); var g = ctx.createGain();
            vol *= mixVol;
            o.type = "triangle"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.28);
            o.frequency.linearRampToValueAtTime(f1 * 0.97, t + dur * 0.65); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
            g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
            g.gain.exponentialRampToValueAtTime(vol * 0.7, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
        }
        // Лавина: a deep roar of snow, low-passed noise swelling and dying away
        void roar(double dur, double vol, double up = 0.3)
        {
            if (ctx == null || !on || noise == null) return;
            double t = ctx.currentTime; var src = ctx.createBufferSource(); var f = ctx.createBiquadFilter(); var g = ctx.createGain();
            src.buffer = noise; src.loop = true;
            f.type = "lowpass"; f.Q.value = 0.8;
            f.frequency.setValueAtTime(220, t); f.frequency.linearRampToValueAtTime(760, t + dur * up); f.frequency.linearRampToValueAtTime(260, t + dur);
            g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * up); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            src.connect(f).connect(g).connect(bus); src.start(t); src.stop(t + dur + 0.05);
        }
        // «Гололёд»: boots skidding on ice, a bright hiss that slides down as he slows
        void scrape(double dur, double vol)
        {
            if (ctx == null || !on || noise == null) return;
            double t = ctx.currentTime; var src = ctx.createBufferSource(); var f = ctx.createBiquadFilter(); var g = ctx.createGain();
            src.buffer = noise; src.loop = true;
            f.type = "bandpass"; f.Q.value = 2.5;
            f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(2200, t + dur);
            g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            src.connect(f).connect(g).connect(bus); src.start(t); src.stop(t + dur + 0.05);
        }
        // Гриб-пылевик: a soft «pff», low-passed noise that opens and closes at once
        void puff(double dur, double vol)
        {
            if (ctx == null || !on || noise == null) return;
            double t = ctx.currentTime; var src = ctx.createBufferSource(); var f = ctx.createBiquadFilter(); var g = ctx.createGain();
            src.buffer = noise; src.loop = true;
            f.type = "lowpass"; f.Q.value = 0.8;
            f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(380, t + dur);
            g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            src.connect(f).connect(g).connect(bus); src.start(t); src.stop(t + dur + 0.05);
        }
        // drumming hooves: gallop triplets that swell from v0 to v1 over `dur` seconds
        void hooves(double dur, double v0, double v1)
        {
            if (ctx == null || !on) return;
            for (double t = 0; t < dur; t += 0.3) for (int k = 0; k < 3; k++)
                {
                    double v = v0 + (v1 - v0) * t / dur;
                    tone(110 - k * 12, 45, 0.08, "sine", v, t + k * 0.075);
                    tone(420, 180, 0.025, "triangle", v * 0.25, t + k * 0.075);
                }
        }

        // ---------- ambience: each map's own air, very quiet under the fight ----------
        // A bed (looped noise through a filter, slowly swelling; the wind's pitch wanders too) and, every few seconds, a
        // creature or a drip. Through the sounds' bus (their volume and switch); the game pauses it and stops it in the
        // menu and on the results
        string amb; bool ambDusk, ambPaused;
        Bed ambBed; AudioBuffer ambNoise;
        Dictionary<string, double> ambNext = new Dictionary<string, double>();
        double rnd(double a, double b) => a + Rand() * (b - a);
        AudioBuffer ambBuf()
        {   // three seconds of noise: the half-second one would be heard looping under a quiet wind
            if (ambNoise != null) return ambNoise;
            ambNoise = ctx.createBuffer(1, Math.Round(ctx.sampleRate * 3), ctx.sampleRate);
            var d = ambNoise.getChannelData(0);
            for (int i = 0; i < d.Length; i++) d[i] = (float)(Rand() * 2 - 1);
            return ambNoise;
        }
        void anvil(double d, double up = 1)
        {   // a hammer blow on an anvil `d` s from now: a dull thump under clashing, slowly dying partials
            tone(140 * up, 70, 0.07, "sine", 0.035, d);
            Each(new double[] { 988, 1397, 1865, 2637 }, (f, i) => tone(f * up, f * up * 0.997, 0.5 - i * 0.09, "triangle", 0.009 - i * 0.0015, d));
            hiss(d, 0.14, "highpass", 5200, 0.012);
        }
        void hiss(double d, double dur, string type, double f, double vol, double q = 1, double attack = 0)
        {   // a breath of filtered noise `d` s from now
            double t = ctx.currentTime + d; var src = ctx.createBufferSource(); var fl = ctx.createBiquadFilter(); var g = ctx.createGain();
            src.buffer = ambBuf(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
            g.gain.value = attack != 0 ? 0.0001 : vol; g.gain.setValueAtTime(attack != 0 ? 0.0001 : vol, t);
            if (attack != 0) g.gain.exponentialRampToValueAtTime(vol, t + attack);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            src.connect(fl).connect(g).connect(ambBus); src.start(t, Rand() * 2); src.stop(t + dur + 0.05);
        }
        void hum(double d, double f, double dur, double vol)
        {   // a soft tone that swells in and out
            double t = ctx.currentTime + d; var o = ctx.createOscillator(); var g = ctx.createGain();
            o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.99, t + dur);
            g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g).connect(ambBus); o.start(t); o.stop(t + dur + 0.05);
        }
        void at(double d, double f0, double f1, double dur, string type, double vol) => tone(f0, f1, dur, type, vol, d, ambBus);
        Dictionary<string, Action<double>> CALLS;
        void InitCalls()
        {
            CALLS = new Dictionary<string, Action<double>>
            {
                ["birds"] = d => { double n = 2 + Math.Floor(Rand() * 3), f = rnd(2600, 3600);
                    for (int i = 0; i < n; i++) at(d + i * 0.12, f * (1 + i * 0.04), f * 1.25, 0.06, "sine", 0.012); },
                ["crickets"] = d => { double f = rnd(4200, 4700);
                    for (int k = 0; k < 2; k++) for (int i = 0; i < 3; i++) at(d + k * 0.32 + i * 0.045, f, f * 0.98, 0.022, "sine", 0.006); },
                ["owl"] = d => { at(d, 400, 380, 0.3, "triangle", 0.016); at(d + 0.5, 400, 370, 0.22, "triangle", 0.012); at(d + 0.78, 400, 360, 0.4, "triangle", 0.012); },
                ["gust"] = d => { double dur = rnd(1.8, 3); hiss(d, dur, "bandpass", rnd(700, 1100), 0.05, 4, dur * 0.4); },
                ["crack"] = d => { hiss(d, 0.04, "highpass", 3000, 0.012); at(d + 0.01, 2500, 2380, 0.3, "sine", 0.005); },
                ["crackle"] = d => { double n = 3 + Math.Floor(Rand() * 5);
                    for (int i = 0; i < n; i++) hiss(d + rnd(0, 0.5), 0.012, "highpass", rnd(2000, 4000), rnd(0.008, 0.02)); },
                ["boom"] = d => { at(d, 58, 34, 1.1, "sine", 0.022); hiss(d, 1, "lowpass", 220, 0.015, 0.7, 0.08); },
                ["plop"] = d => { at(d, rnd(650, 1000), 240, 0.08, "sine", 0.014); },
                ["frog"] = d => { double f = rnd(110, 170), n = 4 + Math.Floor(Rand() * 3);
                    for (int i = 0; i < n; i++) { at(d + i * 0.055, f, f * 0.9, 0.04, "square", 0.0045); at(d + i * 0.055, f * 2, f * 1.8, 0.03, "sine", 0.006); } },
                ["crow"] = d => { foreach (var o in new[] { 0, 0.32 }) { at(d + o, 760, 540, 0.17, "sawtooth", 0.005); hiss(d + o, 0.17, "bandpass", 1300, 0.02, 3); } },
                ["clink"] = d => { at(d, 2300, 2260, 0.14, "triangle", 0.006); at(d + 0.09, 2650, 2600, 0.12, "triangle", 0.005); },
                ["drip"] = d => { double f = rnd(1300, 1800); at(d, f, f * 0.33, 0.07, "sine", 0.016); at(d + 0.27, f, f * 0.33, 0.07, "sine", 0.005); },
                ["pebbles"] = d => { double n = 4 + Math.Floor(Rand() * 5);
                    for (int i = 0; i < n; i++) hiss(d + i * 0.07 + rnd(0, 0.04), 0.015, "bandpass", rnd(1500, 3200), 0.035 * (1 - i / (n + 2)), 2); },
                ["sand"] = d => { double dur = rnd(1.5, 2.6); hiss(d, dur, "highpass", rnd(3000, 4500), 0.012, 0.7, dur * 0.45); },
                ["hum"] = d => { double f = rnd(200, 240); hum(d, f, 2.6, 0.007); hum(d + 0.35, f * 1.5, 2.3, 0.005); },
            };
        }
        sealed class Bed { public List<AudioScheduledSourceNode> nodes; public GainNode fade; }
        Bed bedStart(Amb B)
        {
            double t = ctx.currentTime; var src = ctx.createBufferSource(); var fl = ctx.createBiquadFilter(); var sw = ctx.createGain(); var fade = ctx.createGain();
            src.buffer = ambBuf(); src.loop = true;
            fl.type = B.bedType; fl.frequency.value = B.bedHz; fl.Q.value = B.bedType == "bandpass" ? 2 : 0.7;
            sw.gain.value = B.bedLevel;
            var lfo = ctx.createOscillator(); var lg = ctx.createGain();   // the bed breathes, slower than a phrase of the music
            lfo.frequency.value = rnd(0.06, 0.11); lg.gain.value = B.bedLevel * 0.45; lfo.connect(lg).connect(sw.gain);
            var nodes = new List<AudioScheduledSourceNode> { src, lfo };
            if (B.bedWind)
            {   // wind: its pitch wanders too
                var l2 = ctx.createOscillator(); var g2 = ctx.createGain();
                l2.frequency.value = rnd(0.04, 0.08); g2.gain.value = B.bedHz * 0.4; l2.connect(g2).connect(fl.frequency); nodes.Add(l2);
            }
            fade.gain.value = 0.0001; fade.gain.setValueAtTime(0.0001, t); fade.gain.exponentialRampToValueAtTime(1, t + 1.5);
            src.connect(fl).connect(sw).connect(fade).connect(ambBus);
            foreach (var n in nodes) if (n == src) src.start(t, Rand() * 2); else n.start(t);
            return new Bed { nodes = nodes, fade = fade };
        }
        void bedStop(Bed b, double sec = 1)
        {
            if (b == null) return;
            double t = ctx.currentTime;
            b.fade.gain.cancelScheduledValues(t); b.fade.gain.setValueAtTime(Math.Max(0.0001, b.fade.gain.value), t);
            b.fade.gain.exponentialRampToValueAtTime(0.0001, t + sec);
            foreach (var n in b.nodes) n.stop(t + sec + 0.05);
        }
        (string name, double min, double max)[] ambCalls()
        {
            var A = amb != null ? AMB[amb] : null;
            return A == null ? Array.Empty<(string, double, double)>() : (ambDusk && A.dusk != null ? A.dusk : A.day) ?? Array.Empty<(string, double, double)>();
        }
        void ambReset()
        {   // the calls start spread out, not all at once
            ambNext = new Dictionary<string, double>();
            double now = ctx != null ? ctx.currentTime : 0;
            foreach (var (k, a, b) in ambCalls()) ambNext[k] = now + rnd(a * 0.5, b);
        }
        void ambBuild()
        {   // the bed for the current map, if it should sound now
            bedStop(ambBed); ambBed = null;
            if (ctx != null && amb != null && on && AMB[amb] != null) ambBed = bedStart(AMB[amb]);
        }
        void ambTick()
        {
            if (ctx == null || amb == null || !on || ambPaused || AMB[amb] == null) return;
            double now = ctx.currentTime;
            foreach (var (k, a, b) in ambCalls())
            {
                if (!ambNext.ContainsKey(k)) ambNext[k] = now + rnd(a, b);
                if (now >= ambNext[k]) { if (now - ambNext[k] < 0.5) CALLS[k](0.02); ambNext[k] = now + rnd(a, b); }   // (none piled up while the game slept)
            }
        }
        public void ambience(string name, bool dusk)
        {
            Locked(() =>
            {
                if (name == amb && dusk == ambDusk) return;
                bool mapChange = name != amb;
                amb = name; ambDusk = dusk;
                if (ctx != null && mapChange) ambBuild();
                if (ctx != null) ambReset();
            });
        }
        public void pauseAmb(bool p)
        {
            Locked(() =>
            {
                if (p == ambPaused) return;
                ambPaused = p;
                if (ambBus == null) return;
                double t = ctx.currentTime;
                ambBus.gain.cancelScheduledValues(t); ambBus.gain.setValueAtTime(ambBus.gain.value, t); ambBus.gain.linearRampToValueAtTime(p ? 0 : 1, t + 0.3);
                if (!p) ambReset();
            });
        }

        // ---------- music ----------
        // each map has its own day and dusk themes (`run_<map>`, `dusk_<map>`); the forest plays `run` and `dusk`
        public static string mapMusic(string mapId, string phase) => MUSIC.Has(phase + "_" + mapId) ? phase + "_" + mapId : phase;
        string track; long step; double nextT; bool paused;
        static double hz(double m) => 440 * Math.Pow(2, (m - 69) / 12);
        void note(double m, double t, double dur, string type, double vol, double attack = 0.01)
        {
            var o = ctx.createOscillator(); var g = ctx.createGain();
            o.type = type; o.frequency.setValueAtTime(hz(m), t);
            g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g).connect(musicBus); o.start(t); o.stop(t + dur + 0.02);
        }
        void drum(string kind, double t, double vol = double.NaN)
        {
            if (kind == "tom" || kind == "drip")
            {   // a low war drum; a drop falling into still water
                var o = ctx.createOscillator(); var g = ctx.createGain(); bool tom = kind == "tom"; double len = tom ? 0.26 : 0.08;
                o.type = tom ? "triangle" : "sine";
                o.frequency.setValueAtTime(tom ? 190 : 1500, t); o.frequency.exponentialRampToValueAtTime(tom ? 70 : 480, t + len * 0.8);
                g.gain.value = vol; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
                o.connect(g).connect(musicBus); o.start(t); o.stop(t + len + 0.02);
                return;
            }
            if (kind == "kick")
            {
                var o = ctx.createOscillator(); var g = ctx.createGain();
                o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
                g.gain.value = 0.16; g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
                o.connect(g).connect(musicBus); o.start(t); o.stop(t + 0.18);
                return;
            }
            var src = ctx.createBufferSource(); var f = ctx.createBiquadFilter(); var gn = ctx.createGain();
            src.buffer = noise;
            f.type = kind == "hat" ? "highpass" : "bandpass"; f.frequency.value = kind == "hat" ? 7000 : 1800;
            double l = kind == "hat" ? 0.04 : 0.12;
            gn.gain.value = vol; gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + l);
            src.connect(f).connect(gn).connect(musicBus); src.start(t); src.stop(t + l + 0.02);
        }
        static bool Has(double[] a, double v) => a != null && Array.IndexOf(a, v) >= 0;
        void playStep(Track T, long st, double t, double sd)
        {
            int bar = (int)(st / 16 % T.bars.Length); long s16 = st % 16;
            if (T.swing != 0 && s16 % 2 != 0) t += sd * T.swing;
            var (root, q) = T.bars[bar]; double third = q == "m" ? 3 : q == "s" ? 2 : 4;
            var tones = new[] { 0, third, 7, 12 };
            if (T.pad && s16 == 0) foreach (var k in new[] { 0, third, 7 }) note(root + 12 * T.padOct + k, t, sd * 16, T.padWave, T.padVol, sd * 4);
            if (Has(T.bass, s16))
                note(root - 12 + (T.bass.Length > 4 && s16 % 4 == 2 ? 12 : 0), t, T.bass.Length <= 2 ? sd * (T.bass.Length == 1 ? 15 : 9) : sd * 1.6,
                    T.bassWave ?? "triangle", T.bassVol != 0 ? T.bassVol : 0.11, 0.02);
            int ai = T.arp != null ? Array.IndexOf(T.arp, (double)s16) : -1;
            if (ai >= 0) note(root + 12 * (T.arpOct - 1) + tones[(ai + bar) % 4], t, sd * 1.8, T.arpWave, T.arpVol);
            if (T.lead != null) foreach (var L in T.lead) if (L[0] == st % 64) note(L[1], t, sd * L[2], T.leadWave ?? "triangle", T.leadVol != 0 ? T.leadVol : 0.045, 0.03);
            if (Has(T.kick, s16)) drum("kick", t);
            if (Has(T.tom, s16)) drum("tom", t, 0.12);
            if (Has(T.drip, s16)) drum("drip", t, 0.035);
            if (Has(T.snare, s16)) drum("snare", t, T.snareVol != 0 ? T.snareVol : 0.05);
            if (Has(T.hat, s16)) drum("hat", t, T.hatVol);
        }
        void schedule()
        {
            ambTick();
            if (ctx == null || track == null || !musicOn) return;
            var T = MUSIC[track]; double sd = 60 / T.bpm / 4;
            if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;   // fell behind (the game was away)
            while (nextT < ctx.currentTime + 0.15)
            {
                playStep(T, step, nextT, sd);
                nextT += sd; step = (step + 1) % (16 * T.bars.Length);
            }
        }
        double soft = 1;   // «Займи пенёк»: the music makes way for the barrel organ
        double level() => musicOn && !paused && track != null ? 0.7 * volGain(musLvl) * soft : 0;
        public void softMusic(double k) { if (k == soft) return; Locked(() => { bool up = k > soft; soft = k; if (ctx != null) fadeTo(level(), up ? 0.8 : 0.25); }); }
        void fadeTo(double v, double sec)
        {
            if (musicBus == null) return;
            double t = ctx.currentTime;
            musicBus.gain.cancelScheduledValues(t);
            musicBus.gain.setValueAtTime(musicBus.gain.value, t);
            musicBus.gain.linearRampToValueAtTime(v, t + sec);
        }
        void startTrack(string name) { step = 0; if (ctx != null) { nextT = ctx.currentTime + 0.08; fadeTo(level(), 0.4); } }
        public void music(string name)
        {
            Locked(() =>
            {
                if (name == track) return;
                track = name;
                if (name == null) { if (ctx != null) fadeTo(0, 0.3); return; }
                startTrack(name);
            });
        }
        public string currentTrack => track;
        public void pauseMusic(bool p) => Locked(() => { paused = p; if (ctx != null) fadeTo(level(), 0.25); });

        // ---------- the mix ----------
        // In a thick fight hits, kills, crystals and shots come 40 times a second; at full volume they turn into a buzz
        // that buries the music and the sounds that matter. So the small ones (BUSY) are counted as they play and share a
        // level that falls as they crowd, and they each get a slightly different pitch so the stream doesn't drone on
        // one note. A sound that matters (CUE) hushes them for a moment so it is heard
        const double CROWD = 6, CROWD_TAU = 500, HUSH = 0.35, FLOOR = 0.3;
        double mixVol = 1, mixPitch = 1, busy, busyAt, hushTo;
        public double mixLevel = 1; public bool mixHushed;   // what the last small sound was played at (for the tests)
        void hush(double ms) { hushTo = Math.Max(hushTo, nowMs() + ms); }
        public void play(string name)
        {
            if (!SFX.TryGetValue(name, out var s) || ctx == null || !on) return;
            Locked(() =>
            {
                double now = nowMs();
                if (last.TryGetValue(name, out var l) && now - l < s.ms) return;
                last[name] = now;
                if (BUSY.Contains(name))
                {
                    busy = busy * Math.Exp(-(now - busyAt) / CROWD_TAU) + 1; busyAt = now;
                    mixHushed = now < hushTo;
                    mixLevel = Math.Max(FLOOR, Math.Min(1, Math.Sqrt(CROWD / busy))) * (mixHushed ? HUSH : 1);
                    mixVol = mixLevel;
                    if (WOBBLE.TryGetValue(name, out var w)) mixPitch = 1 + (Rand() * 2 - 1) * w;
                }
                else if (CUE.TryGetValue(name, out var c)) hush(c);
                try { s.fn(); } finally { mixVol = 1; mixPitch = 1; }
            });
        }

        // a guardian's footfall, heard before it is seen: louder as it nears (k from 0 to 1). The square and triangle
        // carry it on a phone speaker, which drops the low thump
        public void footfall(double k)
        {
            if (ctx == null || !on) return;
            Locked(() =>
            {
                tone(78, 40, 0.32, "sine", 0.05 + 0.08 * k);
                tone(150, 70, 0.14, "square", 0.01 + 0.025 * k);
                tone(240, 120, 0.06, "triangle", 0.008 + 0.02 * k, 0.01);
            });
        }
        // low health: lub-dub, a dull thump and a softer one, louder as health falls; the fight hushes under it
        public void heartbeat(double k)
        {
            if (ctx == null || !on) return;
            Locked(() =>
            {
                hush(300);
                tone(64, 40, 0.16, "sine", 0.12 + 0.1 * k);
                tone(120, 60, 0.05, "triangle", 0.015 + 0.015 * k);
                tone(58, 38, 0.14, "sine", 0.07 + 0.06 * k, 0.17);
            });
        }

        // ---------- switches and levels ----------
        public bool soundOn => on;
        public bool musicIsOn => musicOn;
        public int sfxLevel => sfxLvl;
        public int musLevel => musLvl;
        public bool toggle()
        {
            Locked(() => { on = !on; if (ctx != null) ambBuild(); });   // the map's air goes quiet with the sounds, and comes back with them
            return on;
        }
        public bool toggleMusic()
        {
            Locked(() =>
            {
                musicOn = !musicOn;
                if (musicOn && ctx != null) nextT = ctx.currentTime + 0.05;
                if (ctx != null) fadeTo(level(), 0.25);
            });
            return musicOn;
        }
        // a volume step; moving it turns its sound on, if it was off
        public int setVolume(string ch, int n)
        {
            n = Math.Max(1, Math.Min(VOL_STEPS, n));
            if (ch == "music")
            {
                musLvl = n;
                if (!musicOn) toggleMusic(); else Locked(() => { if (ctx != null) fadeTo(level(), 0.15); });
                return n;
            }
            sfxLvl = n;
            if (!on) toggle();
            Locked(() => { if (bus != null) { bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setValueAtTime(volGain(n), ctx.currentTime); } });
            return n;
        }

        void Locked(Action a)
        {
            if (ctx == null) { a(); return; }
            lock (ctx.sync) a();
        }
        static void Each(double[] a, Action<double, int> f) { for (int i = 0; i < a.Length; i++) f(a[i], i); }
        static void Each(double[] a, Action<double> f) { foreach (var v in a) f(v); }
        static void Each(double[][] a, Action<double[]> f) { foreach (var v in a) f(v); }
    }
}
