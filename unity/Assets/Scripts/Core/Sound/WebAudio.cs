// The part of the Web Audio API that audio.js uses, in plain C#: a context whose clock is the count of frames rendered,
// gain, oscillator, biquad filter and buffer source nodes, and AudioParams with their automation (setValueAtTime,
// linear and exponential ramps, setTargetAtTime, cancelScheduledValues) and audio-rate inputs (an LFO into a gain or a
// filter's frequency). The graph is pulled from the destination in render quanta of 128 frames, as a browser does.
// audio.js is ported against this 1:1 (Audio.cs); Unity only asks the context for samples (OnAudioFilterRead).
//
// Nodes are not collected by a garbage collector here: a source that has stopped is dropped from whatever it feeds,
// and a gain or filter that had inputs and has none left is dropped too, unless it is marked `keep` (the buses).
// Every call from the game goes through `sync`, as rendering runs on the audio thread.
using System;
using System.Collections.Generic;

namespace Twilight.Core.Sound
{
    public sealed class AudioContext
    {
        public const int QUANTUM = 128;
        public readonly double sampleRate;
        public readonly object sync = new object();
        public readonly AudioDestinationNode destination;
        internal long frame;      // frames rendered so far: the clock
        internal long quantum;    // the quantum being rendered (a node computes its block once a quantum)
        public double currentTime => frame / sampleRate;
        /// <summary>Called on the audio thread at the start of every render call, inside `sync` (audio.js's setInterval).</summary>
        public Action onRender;

        public AudioContext(double sampleRate)
        {
            this.sampleRate = sampleRate;
            destination = new AudioDestinationNode(this) { keep = true };
            for (int kind = 1; kind <= 3; kind++) Wavetables.For(kind, sampleRate);   // made here, not on the audio thread at the first note
        }

        public GainNode createGain() => new GainNode(this);
        public OscillatorNode createOscillator() => new OscillatorNode(this);
        public BiquadFilterNode createBiquadFilter() => new BiquadFilterNode(this);
        public AudioBufferSourceNode createBufferSource() => new AudioBufferSourceNode(this);
        public AudioBuffer createBuffer(int channels, double length, double rate) => new AudioBuffer((int)length, rate);

        /// <summary>Renders `frames` frames of the mix into `out` (interleaved, `channels` a frame, the same sound in each),
        /// adding to what is there when `add` is set.</summary>
        public void render(float[] @out, int frames, int channels, bool add = false)
        {
            lock (sync)
            {
                onRender?.Invoke();
                int done = 0;
                while (done < frames)
                {
                    if (spareAt >= QUANTUM)
                    {
                        var block = destination.Pull(quantum);
                        Array.Copy(block, spare, QUANTUM);
                        spareAt = 0; frame += QUANTUM; quantum++;
                    }
                    int n = Math.Min(QUANTUM - spareAt, frames - done);
                    for (int i = 0; i < n; i++)
                    {
                        float v = spare[spareAt + i];
                        int o = (done + i) * channels;
                        for (int c = 0; c < channels; c++) @out[o + c] = add ? @out[o + c] + v : v;
                    }
                    done += n; spareAt += n;   // a call that ends inside a quantum leaves the rest for the next one
                }
            }
        }
        readonly float[] spare = new float[QUANTUM];
        int spareAt = QUANTUM;
        /// <summary>A whole number of quanta into a mono buffer (the tests).</summary>
        public float[] renderOffline(double seconds)
        {
            int n = (int)Math.Round(seconds * sampleRate);
            var buf = new float[(n + QUANTUM - 1) / QUANTUM * QUANTUM];
            render(buf, buf.Length, 1);
            Array.Resize(ref buf, n);
            return buf;
        }
    }

    public sealed class AudioBuffer
    {
        public readonly float[] data;
        public readonly double sampleRate;
        public AudioBuffer(int length, double sampleRate) { data = new float[Math.Max(1, length)]; this.sampleRate = sampleRate; }
        public int length => data.Length;
        public float[] getChannelData(int ch) => data;
    }

    public abstract class AudioNode
    {
        internal readonly AudioContext ctx;
        internal readonly List<AudioNode> inputs = new List<AudioNode>();
        internal readonly float[] block = new float[AudioContext.QUANTUM];
        long lastQ = -1;
        internal bool hadInput;
        /// <summary>Kept in the graph with no inputs left (the buses audio.js holds on to).</summary>
        public bool keep;
        protected AudioNode(AudioContext ctx) { this.ctx = ctx; }

        public AudioNode connect(AudioNode to) { to.inputs.Add(this); to.hadInput = true; return to; }
        public void connect(AudioParam to) { to.inputs.Add(this); }

        internal virtual bool Finished => !keep && hadInput && inputs.Count == 0;

        internal float[] Pull(long q)
        {
            if (q == lastQ) return block;
            lastQ = q;
            Process();
            return block;
        }
        protected abstract void Process();

        // the sum of the inputs into `block`; finished inputs leave the list once they have given their last block
        protected void SumInputs()
        {
            Array.Clear(block, 0, block.Length);
            for (int k = 0; k < inputs.Count; k++)
            {
                var src = inputs[k].Pull(ctx.quantum);
                for (int i = 0; i < block.Length; i++) block[i] += src[i];
                if (inputs[k].Finished) { inputs.RemoveAt(k); k--; }
            }
        }
    }

    public sealed class AudioDestinationNode : AudioNode
    {
        internal AudioDestinationNode(AudioContext ctx) : base(ctx) { }
        protected override void Process() => SumInputs();
    }

    public sealed class GainNode : AudioNode
    {
        public readonly AudioParam gain;
        readonly float[] g = new float[AudioContext.QUANTUM];
        internal GainNode(AudioContext ctx) : base(ctx) { gain = new AudioParam(ctx, 1); }
        protected override void Process()
        {
            SumInputs();
            gain.Fill(g);
            for (int i = 0; i < block.Length; i++) block[i] *= g[i];
        }
    }

    // ---------- sources ----------
    public abstract class AudioScheduledSourceNode : AudioNode
    {
        protected long startFrame = long.MaxValue, stopFrame = long.MaxValue;
        protected AudioScheduledSourceNode(AudioContext ctx) : base(ctx) { }
        // the first frame at or after the time, as Chromium rounds it (0.07 s × 44100 is 3087.0000000000005: frame 3088)
        public virtual void start(double when = 0) => startFrame = (long)Math.Ceiling(Math.Max(when, ctx.currentTime) * ctx.sampleRate);
        public void stop(double when = 0) => stopFrame = (long)Math.Ceiling(Math.Max(when, ctx.currentTime) * ctx.sampleRate);
        // gone once its stop time has passed (a source never started stays, as it may yet start)
        internal override bool Finished => ctx.frame + AudioContext.QUANTUM >= stopFrame;
        // the part of this quantum the source plays: [from, to)
        protected bool Span(out int from, out int to)
        {
            long q0 = ctx.frame;
            from = (int)Math.Max(0, Math.Min(AudioContext.QUANTUM, startFrame - q0));
            to = (int)Math.Max(0, Math.Min(AudioContext.QUANTUM, stopFrame - q0));
            return to > from;
        }
    }

    public sealed class OscillatorNode : AudioScheduledSourceNode
    {
        public readonly AudioParam frequency;
        public string type = "sine";
        double phase;   // in cycles
        bool begun;
        readonly float[] f = new float[AudioContext.QUANTUM];
        internal OscillatorNode(AudioContext ctx) : base(ctx) { frequency = new AudioParam(ctx, 440); }

        protected override void Process()
        {
            Array.Clear(block, 0, block.Length);
            if (!Span(out int from, out int to)) return;
            frequency.Fill(f);
            double sr = ctx.sampleRate;
            int kind = type == "square" ? 1 : type == "sawtooth" ? 2 : type == "triangle" ? 3 : 0;
            // Chromium's quirk, kept for the same sound: in the quantum an oscillator starts in, frame `from + j` reads
            // the frequency of frame j, so a note started mid-quantum plays its first `from` frames at the pitch the
            // param had before its setValueAtTime (440 Hz, a short blip of the default at every note's start)
            int lag = begun ? 0 : from;
            begun = true;
            var bank = kind == 0 ? null : Wavetables.For(kind, sr);
            for (int i = from; i < to; i++)
            {
                double fr = Math.Max(-sr / 2, Math.Min(sr / 2, f[i - lag]));   // a browser clamps to ±Nyquist
                double v;
                if (bank == null) v = Math.Sin(2 * Math.PI * phase);
                else v = bank.Sample(phase, fr);
                block[i] = (float)v;
                phase += fr / sr;
                phase -= Math.Floor(phase);
            }
        }
    }

    // Chromium's built-in square, sawtooth and triangle: band-limited wavetables, one per third of an octave (36 of
    // them, 400 cents apart from 10.8 Hz up), each holding only the partials that stay under Nyquist at the top of
    // its range, all scaled so the fullest table peaks at 1 (the square's and saw's Gibbs overshoot: their flat parts
    // sit at 0.848). A note reads two neighbouring tables and blends them, linear within each (periodic_wave.cc and
    // oscillator_handler.cc). Sine is Math.Sin: its one-partial table is a sine to 3e-7.
    sealed class Wavetables
    {
        const int RANGES_PER_OCTAVE = 3;
        readonly int size, mask, ranges;
        readonly double lowest, centsPerRange;
        readonly float[][] tables;
        static readonly System.Collections.Generic.Dictionary<(int, double), Wavetables> made = new System.Collections.Generic.Dictionary<(int, double), Wavetables>();

        internal static Wavetables For(int kind, double sampleRate)
        {
            lock (made)
            {
                if (!made.TryGetValue((kind, sampleRate), out var w)) made[(kind, sampleRate)] = w = new Wavetables(kind, sampleRate);
                return w;
            }
        }

        Wavetables(int kind, double sr)
        {
            size = sr <= 24000 ? 2048 : sr <= 88200 ? 4096 : 16384;
            mask = size - 1;
            int maxPartials = size / 2;
            ranges = (int)(0.5 + RANGES_PER_OCTAVE * Math.Log(size, 2));
            lowest = (float)(sr / 2 / maxPartials);
            centsPerRange = 1200 / RANGES_PER_OCTAVE;
            // the partials' sine coefficients (the spec's formulas); a table keeps 1 … n of them
            double coef(int n) => kind == 1 ? (n % 2 == 1 ? 4 / (n * Math.PI) : 0)
                : kind == 2 ? (n % 2 == 1 ? 2 : -2) / (n * Math.PI)
                : 8 * Math.Sin(n * Math.PI / 2) / (Math.PI * n * Math.PI * n);
            var keep = new int[ranges];
            for (int r = 0; r < ranges; r++)
                keep[r] = Math.Min(maxPartials - 1, (int)((float)Math.Pow(2, -(r * (float)centsPerRange) / 1200) * maxPartials));
            var sin = new double[size];
            for (int k = 0; k < size; k++) sin[k] = Math.Sin(2 * Math.PI * k / size);
            // add the partials from the first up, taking a copy of the sum each time a range's count is reached
            tables = new float[ranges][];
            var acc = new double[size];
            int added = 0;
            for (int r = ranges - 1; r >= 0; r--)
            {
                for (; added < keep[r]; added++)
                {
                    int n = added + 1; double c = coef(n);
                    if (c == 0) continue;
                    for (int k = 0; k < size; k++) acc[k] += c * sin[(int)((long)n * k & mask)];
                }
                tables[r] = new float[size];
                for (int k = 0; k < size; k++) tables[r][k] = (float)acc[k];
            }
            double peak = 0;
            foreach (var v in tables[0]) peak = Math.Max(peak, Math.Abs(v));
            float scale = peak > 0 ? (float)(1 / peak) : 1;
            foreach (var t in tables) for (int k = 0; k < size; k++) t[k] *= scale;
        }

        // the wave at `phase` (cycles) for a note of `freq` Hz
        internal double Sample(double phase, double freq)
        {
            double fa = Math.Abs(freq);
            double ratio = fa > 0 ? fa / lowest : 0.5;
            double range = 1 + Math.Log(ratio, 2) * 1200 / centsPerRange;   // one up: partials go before they would alias
            range = Math.Max(0, Math.Min(ranges - 1, range));
            int r1 = (int)range, r2 = r1 < ranges - 1 ? r1 + 1 : r1;
            double blend = range - r1;
            float[] higher = tables[r1], lower = tables[r2];
            double x = phase * size;
            int i0 = (int)x;
            double frac = (float)x - i0;
            i0 &= mask; int i1 = (i0 + 1) & mask;
            double h = (1 - frac) * higher[i0] + frac * higher[i1];
            double l = (1 - frac) * lower[i0] + frac * lower[i1];
            return (1 - blend) * h + blend * l;
        }
    }

    public sealed class AudioBufferSourceNode : AudioScheduledSourceNode
    {
        public AudioBuffer buffer;
        public bool loop;
        double pos;   // in frames of the buffer
        internal AudioBufferSourceNode(AudioContext ctx) : base(ctx) { }
        public void start(double when, double offset)
        {
            start(when);
            pos = buffer != null ? Math.Floor(offset * buffer.sampleRate + 0.5) : 0;   // to the nearest frame, as Chromium does
            // a start between two frames: the first frame played reads the buffer that much further on. 0.1 * 3 s is
            // 13230.000000000002 frames, so the sound starts at frame 13231 with the buffer's second sample
            pos += (startFrame - Math.Max(when, ctx.currentTime) * ctx.sampleRate) * (buffer != null ? buffer.sampleRate / ctx.sampleRate : 1);
        }
        protected override void Process()
        {
            Array.Clear(block, 0, block.Length);
            if (buffer == null || !Span(out int from, out int to)) return;
            var d = buffer.data; int n = d.Length;
            double step = buffer.sampleRate / ctx.sampleRate;
            for (int i = from; i < to; i++)
            {
                if (pos >= n) { if (loop) pos %= n; else { stopFrame = Math.Min(stopFrame, ctx.frame + i); break; } }
                int k = (int)pos; double part = pos - k;
                block[i] = part < 1e-6 ? d[k] : (float)(d[k] + (d[k + 1 < n ? k + 1 : loop ? 0 : k] - d[k]) * part);
                pos += step;
            }
        }
    }

    // ---------- the biquad filter (the formulas of the Web Audio spec; the Q of a low- or high-pass is in dB) ----------
    public sealed class BiquadFilterNode : AudioNode
    {
        public string type = "lowpass";
        public readonly AudioParam frequency, Q;
        readonly float[] f = new float[AudioContext.QUANTUM], q = new float[AudioContext.QUANTUM];
        double x1, x2, y1, y2;
        double cf = double.NaN, cq = double.NaN; string ct;
        double b0, b1, b2, a1, a2;
        internal BiquadFilterNode(AudioContext ctx) : base(ctx) { frequency = new AudioParam(ctx, 350); Q = new AudioParam(ctx, 1); }

        void Coefs(double freq, double qv)
        {
            if (freq == cf && qv == cq && type == ct) return;
            cf = freq; cq = qv; ct = type;
            double nyq = ctx.sampleRate / 2, fr = Math.Max(0, Math.Min(nyq, freq)) / nyq;
            double w0 = Math.PI * fr, cw = Math.Cos(w0), sw = Math.Sin(w0);
            double A0, B0, B1, B2, A1, A2;
            if (type == "bandpass")
            {
                double alpha = sw / (2 * Math.Max(1e-4, qv));
                B0 = alpha; B1 = 0; B2 = -alpha; A0 = 1 + alpha; A1 = -2 * cw; A2 = 1 - alpha;
            }
            else
            {
                double alpha = sw / (2 * Math.Pow(10, qv / 20));
                if (type == "highpass") { B0 = (1 + cw) / 2; B1 = -(1 + cw); B2 = (1 + cw) / 2; }
                else { B0 = (1 - cw) / 2; B1 = 1 - cw; B2 = (1 - cw) / 2; }
                A0 = 1 + alpha; A1 = -2 * cw; A2 = 1 - alpha;
            }
            b0 = B0 / A0; b1 = B1 / A0; b2 = B2 / A0; a1 = A1 / A0; a2 = A2 / A0;
        }

        protected override void Process()
        {
            SumInputs();
            frequency.Fill(f); Q.Fill(q);
            for (int i = 0; i < block.Length; i++)
            {
                Coefs(f[i], q[i]);
                double x = block[i];
                double y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
                x2 = x1; x1 = x; y2 = y1; y1 = y;
                if (Math.Abs(y1) < 1e-30) y1 = 0;   // no denormals in a long silence
                block[i] = (float)y;
            }
        }
    }

    // ---------- AudioParam ----------
    public sealed class AudioParam
    {
        enum Kind { Set, Linear, Exp, Target }
        // t: the event's time in seconds; f: the frame it takes effect on, the first at or after t (as Chromium counts:
        // a set at 0.07 s is heard from frame 3088 at 44.1 kHz, as 0.07 × 44100 is 3087.0000000000005)
        struct Ev { public Kind kind; public double v, t, tc; public long f; }
        readonly AudioContext ctx;
        readonly List<Ev> events = new List<Ev>();
        internal readonly List<AudioNode> inputs = new List<AudioNode>();
        double intrinsic;   // .value when no event has come
        double last;        // the value of the last sample computed
        internal AudioParam(AudioContext ctx, double v) { this.ctx = ctx; intrinsic = last = v; }

        public double value
        {
            get => events.Count == 0 && inputs.Count == 0 ? intrinsic : last;
            // as the spec has it: with automation around, a set at the current time
            set { intrinsic = value; last = value; if (events.Count > 0) setValueAtTime(value, ctx.currentTime); }
        }
        void Insert(Ev e)
        {
            e.f = (long)Math.Ceiling(e.t * ctx.sampleRate);
            int i = events.Count;
            while (i > 0 && events[i - 1].t > e.t) i--;   // in time order; an event at the same time goes after the ones there
            events.Insert(i, e);
        }
        public AudioParam setValueAtTime(double v, double t) { Insert(new Ev { kind = Kind.Set, v = v, t = t }); return this; }
        public AudioParam linearRampToValueAtTime(double v, double t) { Start(t); Insert(new Ev { kind = Kind.Linear, v = v, t = t }); return this; }
        public AudioParam exponentialRampToValueAtTime(double v, double t) { Start(t); Insert(new Ev { kind = Kind.Exp, v = v, t = t }); return this; }
        // a ramp with nothing before it starts from the value now, at the time it was asked for (as Chrome does)
        void Start(double t)
        {
            if (events.Count == 0 || events[0].t > t && events[0].t > ctx.currentTime)
                Insert(new Ev { kind = Kind.Set, v = value, t = Math.Min(t, ctx.currentTime) });
        }
        public AudioParam setTargetAtTime(double v, double t, double tc) { Insert(new Ev { kind = Kind.Target, v = v, t = t, tc = tc }); return this; }
        public AudioParam cancelScheduledValues(double t)
        {
            // what has already played stays as it was: the value now becomes the start for later events
            events.RemoveAll(e => e.t >= t);
            return this;
        }

        // the automation's value at time t (seconds)
        double At(long fr)
        {
            double t = fr / ctx.sampleRate;
            double v = intrinsic, t0 = 0;
            int n = events.Count;
            for (int i = 0; i < n; i++)
            {
                var e = events[i];
                if (e.f > fr)
                {
                    // a ramp that has begun: from the previous event's end (its time and value) to this one
                    if (e.kind == Kind.Linear) return t0 >= e.t ? e.v : v + (e.v - v) * (t - t0) / (e.t - t0);
                    if (e.kind == Kind.Exp)
                    {
                        if (v == 0 || v * e.v <= 0) return v;   // the spec holds the old value when a ramp can't be exponential
                        return t0 >= e.t ? e.v : v * Math.Pow(e.v / v, (t - t0) / (e.t - t0));
                    }
                    return v;   // the next is a set or a target: hold until then
                }
                if (e.kind == Kind.Target)
                {
                    // approaches e.v from the value at e.t, until the next event (if that is past t, we are inside it)
                    double from = v, start = e.t;
                    double end = i + 1 < n ? events[i + 1].t : double.PositiveInfinity;
                    if (i + 1 >= n || events[i + 1].f > fr) return e.v + (from - e.v) * Math.Exp(-(t - start) / e.tc);
                    v = e.v + (from - e.v) * Math.Exp(-(end - start) / e.tc); t0 = end;
                    continue;
                }
                v = e.v; t0 = e.t;
            }
            return v;
        }

        // the values of this quantum, one a frame, with the audio-rate inputs added
        internal void Fill(float[] o)
        {
            int N = o.Length;
            long q0 = ctx.frame;
            if (events.Count == 0) { for (int i = 0; i < N; i++) o[i] = (float)intrinsic; }
            else if (events[0].f >= q0 + N && events[0].kind == Kind.Set) { for (int i = 0; i < N; i++) o[i] = (float)intrinsic; }
            else
            {
                // drop what lies wholly in the past, so the list stays short: a run of events before now folds into one set
                double first = At(q0);
                int k = 0;
                while (k + 1 < events.Count && events[k + 1].f <= q0 && events[k].kind != Kind.Target && events[k + 1].kind != Kind.Target) k++;
                if (k > 0) { events.RemoveRange(0, k); }
                // values along the quantum: exact at its start and every 16 frames, a straight line between; a stretch with
                // an event in it is exact at every frame (a line would smear a set's step, the start of a sound, into a click)
                double a = first;
                for (int i = 0; i < N; i += 16)
                {
                    int m = Math.Min(16, N - i);
                    long fa = q0 + i, fb = fa + m;
                    double b = At(fb);
                    bool step = false;
                    foreach (var e in events) if (e.f > fa && e.f <= fb) { step = true; break; }
                    if (step) for (int j = 0; j < m; j++) o[i + j] = (float)(j == 0 ? a : At(fa + j));
                    else for (int j = 0; j < m; j++) o[i + j] = (float)(a + (b - a) * j / m);
                    a = b;
                }
            }
            for (int k = 0; k < inputs.Count; k++)
            {
                var src = inputs[k].Pull(ctx.quantum);
                for (int i = 0; i < N; i++) o[i] += src[i];
                if (inputs[k].Finished) { inputs.RemoveAt(k); k--; }
            }
            last = o[N - 1];
        }
    }
}
