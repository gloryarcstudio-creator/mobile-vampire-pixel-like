// audio.js — tiny synthesized sound effects (WebAudio), throttled per sound.

// Music: original loops in A minor played by a look-ahead step sequencer (16 steps per bar).
// Each bar has a chord [root MIDI note, 'm' minor | 'M' major]; parts are step patterns.
const MUSIC = {
  menu:   { bpm: 76,  bars: [[45, 'm'], [41, 'M'], [48, 'M'], [40, 'm']],
            bass: [0], arp: [0, 2, 4, 6, 8, 10, 12, 14], arpWave: 'triangle', arpOct: 2, arpVol: 0.05,
            lead: [[0, 76, 6], [6, 74, 2], [8, 72, 4], [12, 69, 4], [16, 72, 6], [22, 71, 2], [24, 69, 8], [32, 67, 6], [38, 69, 2], [40, 72, 8], [48, 71, 12], [60, 69, 4]],
            kick: [], hat: [] },
  run:    { bpm: 104, bars: [[45, 'm'], [43, 'M'], [41, 'M'], [40, 'M']],
            bass: [0, 3, 6, 8, 11, 14], arp: [0, 2, 4, 6, 8, 10, 12, 14], arpWave: 'square', arpOct: 2, arpVol: 0.022,
            kick: [0, 8], hat: [4, 12], hatVol: 0.025 },
  dusk:   { bpm: 112, bars: [[38, 'm'], [45, 'm'], [46, 'M'], [40, 'M']],
            bass: [0, 2, 6, 8, 10, 14], arp: [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14], arpWave: 'square', arpOct: 2, arpVol: 0.02,
            kick: [0, 6, 8], hat: [2, 6, 10, 14], hatVol: 0.025 },
  finale: { bpm: 126, bars: [[45, 'm'], [45, 'm'], [46, 'M'], [40, 'M']],
            bass: [0, 2, 4, 6, 8, 10, 12, 14], arp: [0, 3, 6, 8, 11, 14], arpWave: 'sawtooth', arpOct: 2, arpVol: 0.018,
            kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], hatVol: 0.03 },
  // Страж пробудился: while a map's guardian walks the field. A minor with the half-step above (Bb) and a chromatic Ab
  // chord, a pumping octave saw bass, war drums under a steady march, and a square horn line that climbs and sinks
  // back; shared by every map, like the Lord's finale, and quieter than it
  guard:  { bpm: 116, bars: [[45, 'm'], [46, 'M'], [45, 'm'], [44, 'M']],
            bass: [0, 2, 4, 6, 8, 10, 12, 14], bassWave: 'sawtooth', bassVol: 0.042, arp: [0, 3, 6, 8, 11, 14], arpWave: 'triangle', arpOct: 3, arpVol: 0.018,
            lead: [[0, 69, 4], [4, 72, 4], [8, 76, 6], [14, 75, 2], [16, 74, 6], [22, 72, 2], [24, 70, 8],
                   [32, 69, 4], [36, 72, 4], [40, 76, 4], [44, 77, 4], [48, 75, 8], [56, 72, 4], [60, 68, 4]], leadWave: 'square', leadVol: 0.022,
            tom: [0, 3, 6, 10, 14], kick: [0, 8], snare: [4, 12], snareVol: 0.042, hat: [2, 6, 10, 14], hatVol: 0.016 },
  // Вечная ночь: after the win, while the Lord is away (he brings his own theme back with him). B minor, a slow
  // bell tune high over a humming pad, a pulsing saw bass, a starry sine arpeggio, a steady heartbeat of a kick
  night:  { bpm: 122, bars: [[47, 'm'], [43, 'M'], [40, 'm'], [42, 'M']],
            bass: [0, 2, 4, 6, 8, 10, 12, 14], bassWave: 'sawtooth', bassVol: 0.034, arp: [0, 2, 5, 8, 10, 13], arpWave: 'sine', arpOct: 3, arpVol: 0.026,
            pad: true, padOct: 0, padWave: 'triangle', padVol: 0.022,
            lead: [[0, 78, 6], [6, 76, 2], [8, 74, 4], [12, 71, 4], [16, 79, 8], [24, 78, 4], [28, 74, 4],
                   [32, 76, 6], [38, 74, 2], [40, 71, 8], [48, 70, 4], [52, 73, 4], [56, 78, 8]], leadWave: 'triangle', leadVol: 0.032,
            kick: [0, 4, 8, 12], snare: [12], snareVol: 0.03, hat: [2, 6, 10, 14], hatVol: 0.018 },
  // Рассвет: the results after a win (and after a night ended by choice). C major, slow: a warm pad swelling in, a soft
  // sine arpeggio climbing, a hopeful triangle tune that rises to the top of the scale and comes to rest; no drums
  dawn:   { bpm: 80, bars: [[48, 'M'], [43, 'M'], [45, 'm'], [41, 'M']],
            bass: [0, 8], bassVol: 0.08, arp: [0, 2, 4, 6, 8, 10, 12, 14], arpWave: 'sine', arpOct: 3, arpVol: 0.03,
            pad: true, padOct: 0, padWave: 'triangle', padVol: 0.024,
            lead: [[0, 76, 4], [4, 79, 4], [8, 84, 6], [14, 83, 2], [16, 79, 8], [24, 74, 4], [28, 76, 4],
                   [32, 72, 4], [36, 76, 4], [40, 81, 6], [46, 79, 2], [48, 77, 6], [54, 76, 2], [56, 72, 8]], leadWave: 'triangle', leadVol: 0.04,
            kick: [], hat: [] },
  // Павший: the results after a fall. A minor, slower still: long bass notes under a dark pad, a sparse bell arpeggio,
  // a lament that falls step by step and ends on the leading note, waiting
  fallen: { bpm: 66, bars: [[45, 'm'], [41, 'M'], [38, 'm'], [40, 'M']],
            bass: [0], bassVol: 0.09, arp: [0, 6, 12], arpWave: 'sine', arpOct: 3, arpVol: 0.03,
            pad: true, padOct: 0, padWave: 'triangle', padVol: 0.026,
            lead: [[0, 76, 8], [8, 74, 4], [12, 72, 4], [16, 69, 12], [28, 72, 4], [32, 74, 6], [38, 72, 2], [40, 69, 8], [48, 68, 8], [56, 71, 8]],
            leadWave: 'triangle', leadVol: 0.045, kick: [], hat: [] },
  // Each map has its own day and dusk themes (`run_<map>`, `dusk_<map>`); the forest plays `run` and `dusk`.
  // Chords may also be 's' (sus2: open, cold). Extra parts: `pad` (a held chord, slow attack), `swing` (odd steps
  // late by that share of a step), `tom` and `drip` drums, `bassWave`/`leadWave` and their volumes.
  // Снежный перевал: open sus chords, a high music-box arpeggio, a slow bell tune; little drumming
  run_pass:   { bpm: 92, bars: [[50, 's'], [46, 'M'], [48, 's'], [45, 'm']],
                bass: [0, 10], arp: [0, 3, 6, 8, 11, 14], arpWave: 'sine', arpOct: 3, arpVol: 0.034,
                pad: true, padOct: 0, padWave: 'triangle', padVol: 0.028,
                lead: [[0, 81, 8], [8, 79, 4], [12, 77, 4], [16, 74, 12], [28, 72, 4], [32, 77, 8], [40, 76, 4], [44, 74, 4], [48, 69, 16]], leadWave: 'sine', leadVol: 0.04,
                kick: [0], hat: [8], hatVol: 0.018 },
  dusk_pass:  { bpm: 100, bars: [[50, 'm'], [46, 'M'], [43, 'm'], [45, 'M']],
                bass: [0, 3, 6, 10], arp: [0, 2, 3, 6, 8, 10, 11, 14], arpWave: 'sine', arpOct: 3, arpVol: 0.03,
                pad: true, padOct: 0, padWave: 'triangle', padVol: 0.026,
                kick: [0, 8], hat: [4, 12], hatVol: 0.022 },
  // Пепельная пустошь: Phrygian E, a growling saw bass, war drums, a biting square riff
  run_ash:    { bpm: 108, bars: [[40, 'm'], [41, 'M'], [40, 'm'], [43, 'M']],
                bass: [0, 3, 6, 10, 12], bassWave: 'sawtooth', bassVol: 0.05, arp: [0, 6, 12], arpWave: 'square', arpOct: 2, arpVol: 0.02,
                lead: [[0, 76, 2], [2, 77, 2], [4, 76, 4], [10, 74, 2], [12, 72, 4], [16, 71, 6], [22, 72, 2], [24, 74, 8],
                       [32, 76, 2], [34, 77, 2], [36, 79, 4], [42, 77, 2], [44, 76, 4], [48, 74, 4], [52, 72, 4], [56, 71, 8]], leadWave: 'square', leadVol: 0.022,
                tom: [0, 3, 6, 10, 11], kick: [0, 8], snare: [12], snareVol: 0.04, hat: [] },
  dusk_ash:   { bpm: 118, bars: [[40, 'm'], [41, 'M'], [43, 'M'], [38, 'M']],
                bass: [0, 2, 4, 6, 8, 10, 12, 14], bassWave: 'sawtooth', bassVol: 0.045, arp: [0, 3, 6, 9, 12], arpWave: 'square', arpOct: 2, arpVol: 0.018,
                tom: [0, 3, 6, 7, 10, 11, 14], kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 10], hatVol: 0.02 },
  // Туманная топь: slow and swung, a low murky arpeggio over a held chord, drips and croaks instead of drums
  run_marsh:  { bpm: 86, swing: 0.3, bars: [[48, 'm'], [44, 'M'], [46, 'M'], [43, 'm']],
                bass: [0, 7, 10], arp: [0, 4, 7, 10, 12], arpWave: 'triangle', arpOct: 1, arpVol: 0.04,
                pad: true, padOct: 1, padWave: 'sine', padVol: 0.022,
                lead: [[0, 72, 6], [6, 70, 2], [8, 67, 8], [20, 68, 4], [24, 67, 8], [32, 63, 6], [38, 65, 2], [40, 67, 8], [52, 62, 12]], leadWave: 'triangle', leadVol: 0.035,
                drip: [3, 11], kick: [], hat: [6, 14], hatVol: 0.016 },
  dusk_marsh: { bpm: 94, swing: 0.3, bars: [[48, 'm'], [44, 'M'], [43, 'M'], [43, 'M']],
                bass: [0, 3, 7, 10], arp: [0, 2, 4, 7, 10, 12, 14], arpWave: 'triangle', arpOct: 1, arpVol: 0.038,
                pad: true, padOct: 1, padWave: 'sine', padVol: 0.02,
                drip: [3, 9, 11], kick: [0, 10], hat: [2, 6, 10, 14], hatVol: 0.018 },
  // Павшая застава: a march in G minor, snare rolls at the end of each bar, a bugle call over it
  run_ruins:  { bpm: 100, bars: [[43, 'm'], [39, 'M'], [46, 'M'], [38, 'M']],
                bass: [0, 4, 8, 12], arp: [0, 4, 8, 12], arpWave: 'square', arpOct: 2, arpVol: 0.016,
                lead: [[0, 67, 4], [4, 70, 2], [6, 74, 2], [8, 79, 8], [16, 77, 4], [20, 75, 4], [24, 74, 8],
                       [32, 74, 4], [36, 75, 2], [38, 77, 2], [40, 79, 6], [46, 77, 2], [48, 74, 8], [56, 78, 8]], leadWave: 'square', leadVol: 0.02,
                kick: [0, 8], snare: [12, 14, 15], snareVol: 0.04, hat: [2, 6, 10, 14], hatVol: 0.014 },
  dusk_ruins: { bpm: 112, bars: [[43, 'm'], [44, 'M'], [43, 'm'], [38, 'M']],
                bass: [0, 2, 4, 6, 8, 10, 12, 14], arp: [0, 2, 4, 6, 8, 10, 12, 14], arpWave: 'square', arpOct: 2, arpVol: 0.016,
                kick: [0, 6, 8], snare: [4, 12, 14, 15], snareVol: 0.045, hat: [2, 6, 10], hatVol: 0.02 },
  // Хрустальные копи: D Dorian, a glassy bell-like arpeggio ringing over a deep drone, a hammer-on-anvil tick for a hat,
  // a slow lead that echoes down the galleries
  run_mines:  { bpm: 96, bars: [[38, 'm'], [43, 'M'], [41, 'M'], [36, 'M']],
                bass: [0, 6, 10], arp: [0, 3, 7, 10, 14], arpWave: 'sine', arpOct: 3, arpVol: 0.034,
                pad: true, padOct: 0, padWave: 'triangle', padVol: 0.024,
                lead: [[0, 74, 6], [6, 76, 2], [8, 77, 8], [16, 81, 4], [20, 79, 4], [24, 77, 8], [32, 76, 6], [38, 74, 2], [40, 72, 8], [48, 69, 16]], leadWave: 'triangle', leadVol: 0.036,
                drip: [5, 13], kick: [0, 8], hat: [4, 12], hatVol: 0.016 },
  dusk_mines: { bpm: 108, bars: [[38, 'm'], [41, 'M'], [43, 'M'], [45, 'M']],
                bass: [0, 3, 6, 10, 12], arp: [0, 2, 3, 7, 10, 12, 14], arpWave: 'sine', arpOct: 3, arpVol: 0.03,
                pad: true, padOct: 0, padWave: 'triangle', padVol: 0.022,
                drip: [3, 11], tom: [0, 6, 10], kick: [0, 8], hat: [2, 6, 10, 14], hatVol: 0.018 },
  // Поющие пески: D with a raised third and a flat second (D Eb F# G A Bb C), a lilting swung hand-drum pattern,
  // a plucked arpeggio and a long winding reed-like lead
  run_dunes:  { bpm: 98, swing: 0.2, bars: [[38, 'M'], [39, 'M'], [38, 'M'], [36, 'm']],
                bass: [0, 6, 10], arp: [0, 3, 6, 8, 11, 14], arpWave: 'triangle', arpOct: 2, arpVol: 0.03,
                pad: true, padOct: 0, padWave: 'sine', padVol: 0.018,
                lead: [[0, 74, 4], [4, 72, 2], [6, 70, 2], [8, 69, 8], [16, 70, 2], [18, 69, 2], [20, 67, 4], [24, 66, 8],
                       [32, 67, 4], [36, 66, 2], [38, 63, 2], [40, 62, 8], [48, 66, 4], [52, 63, 4], [56, 62, 8]], leadWave: 'triangle', leadVol: 0.034,
                tom: [0, 3, 6, 10, 12], kick: [0, 8], hat: [2, 6, 10, 14], hatVol: 0.014 },
  dusk_dunes: { bpm: 112, swing: 0.2, bars: [[38, 'M'], [39, 'M'], [43, 'm'], [38, 'M']],
                bass: [0, 3, 6, 10, 12], arp: [0, 2, 3, 6, 8, 10, 11, 14], arpWave: 'triangle', arpOct: 2, arpVol: 0.028,
                pad: true, padOct: 0, padWave: 'sine', padVol: 0.016,
                tom: [0, 2, 3, 6, 8, 10, 11, 14], kick: [0, 8], snare: [12], snareVol: 0.035, hat: [4, 12], hatVol: 0.016 },
  // Закатная нива: G major like a field song: a lilting swung bass, a plucked arpeggio, a pipe tune going up and coming
  // home; at dusk E minor, faster, with a hand drum
  run_field:  { bpm: 104, swing: 0.15, bars: [[43, 'M'], [48, 'M'], [43, 'M'], [50, 'M']],
                bass: [0, 6, 8, 14], arp: [0, 2, 4, 6, 8, 10, 12, 14], arpWave: 'triangle', arpOct: 3, arpVol: 0.026,
                pad: true, padOct: 0, padWave: 'sine', padVol: 0.016,
                lead: [[0, 74, 4], [4, 76, 2], [6, 74, 2], [8, 71, 4], [12, 69, 4], [16, 67, 6], [22, 69, 2], [24, 71, 8],
                       [32, 74, 4], [36, 79, 4], [40, 76, 6], [46, 74, 2], [48, 71, 4], [52, 69, 4], [56, 67, 8]], leadWave: 'triangle', leadVol: 0.034,
                kick: [0, 8], tom: [6, 14], hat: [4, 12], hatVol: 0.014 },
  dusk_field: { bpm: 114, swing: 0.15, bars: [[40, 'm'], [48, 'M'], [43, 'M'], [47, 'm']],
                bass: [0, 3, 6, 8, 11, 14], arp: [0, 2, 3, 6, 8, 10, 11, 14], arpWave: 'triangle', arpOct: 3, arpVol: 0.026,
                pad: true, padOct: 0, padWave: 'sine', padVol: 0.016,
                tom: [0, 3, 6, 10, 12], kick: [0, 8], snare: [12], snareVol: 0.03, hat: [2, 6, 10, 14], hatVol: 0.016 },
};
// the theme for a run phase ('run' or 'dusk') on the run's map
const mapMusic = (s, phase) => MUSIC[phase + '_' + s.mapId] ? phase + '_' + s.mapId : phase;

function createAudio() {
  let ctx = null, on = true, musicOn = true, vibeOn = true, bus = null, musicBus = null, noise = null;
  const last = {};
  // Громкость: five steps for the sounds and five for the music, apart from the on/off switches (the loudest is how it
  // always was). A step is a gain on a curve, so each one sounds about as much quieter as the one before (-3 to -9 dB)
  const VOL_STEPS = 5, volGain = n => Math.pow(n / VOL_STEPS, 1.6);
  let sfxLvl = VOL_STEPS, musLvl = VOL_STEPS;
  try { on = localStorage.getItem('sr_sound') !== '0'; musicOn = localStorage.getItem('sr_music') !== '0'; vibeOn = localStorage.getItem('sr_vibe') !== '0'; } catch (_) {}
  const lvlOf = k => { try { const n = parseInt(localStorage.getItem(k), 10); return n >= 1 && n <= VOL_STEPS ? n : VOL_STEPS; } catch (_) { return VOL_STEPS; } };
  sfxLvl = lvlOf('sr_sound_lvl'); musLvl = lvlOf('sr_music_lvl');

  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { ctx = null; return; }
    bus = ctx.createGain(); bus.gain.value = volGain(sfxLvl); bus.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(ctx.destination);
    ambBus = ctx.createGain(); ambBus.gain.value = ambPaused ? 0 : 1; ambBus.connect(bus);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(schedule, 30);
    if (track) startTrack(track);
    if (amb) { ambBuild(); ambReset(); }
  }

  // Every envelope sets gain.value to its first level too: a new gain is 1, and now and then (one burst of noise in a thousand)
  // the source starts a sample before the envelope's first event, which let one full-loud sample through, a click
  function tone(f0, f1, dur, type, vol, delay = 0, out = bus) {
    if (!ctx || !on) return;
    const t = ctx.currentTime + delay;
    vol *= mixVol; f0 *= mixPitch; f1 *= mixPitch;   // play() sets these for the sound it is making
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.value = vol; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
  }

  // a howling gust: band-passed noise that swells and fades, its pitch wandering, with a low moan under it
  function bell(v) {   // a struck bell: a hum and a few inharmonic partials ringing out
    [[1, 1.8, 0.05], [2.01, 1.3, 0.03], [2.76, 0.9, 0.022], [5.4, 0.45, 0.012], [0.5, 2.2, 0.03]]
      .forEach(([m, d, a]) => tone(277 * m, 277 * m * 0.995, d, 'sine', a * v));
    tone(1600, 600, 0.03, 'square', 0.02 * v);   // the clapper's strike
  }
  function howl(dur, vol) {
    if (!ctx || !on || !noise) return;
    const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise; src.loop = true;
    f.type = 'bandpass'; f.Q.value = 6;
    f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(900, t + dur * 0.4); f.frequency.linearRampToValueAtTime(500, t + dur);
    g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus); src.start(t); src.stop(t + dur + 0.05);
    tone(110, 160, dur * 0.8, 'sine', vol * 0.25, 0.2);
  }

  // Седая волчица: one voice of a howl, a tone that climbs from f0 to f1, holds and sinks to f2, swelling and dying away
  function bay(f0, f1, f2, dur, vol, delay = 0) {
    if (!ctx || !on) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    vol *= mixVol;
    o.type = 'triangle'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.28);
    o.frequency.linearRampToValueAtTime(f1 * 0.97, t + dur * 0.65); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(vol * 0.7, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }

  // Лавина: a deep roar of snow, low-passed noise swelling and dying away
  function roar(dur, vol, up = 0.3) {
    if (!ctx || !on || !noise) return;
    const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise; src.loop = true;
    f.type = 'lowpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(220, t); f.frequency.linearRampToValueAtTime(760, t + dur * up); f.frequency.linearRampToValueAtTime(260, t + dur);
    g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * up); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus); src.start(t); src.stop(t + dur + 0.05);
  }

  // «Гололёд»: boots skidding on ice, a bright hiss that slides down as he slows
  function scrape(dur, vol) {
    if (!ctx || !on || !noise) return;
    const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise; src.loop = true;
    f.type = 'bandpass'; f.Q.value = 2.5;
    f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(2200, t + dur);
    g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus); src.start(t); src.stop(t + dur + 0.05);
  }

  // Гриб-пылевик: a soft «pff», low-passed noise that opens and closes at once
  function puff(dur, vol) {
    if (!ctx || !on || !noise) return;
    const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise; src.loop = true;
    f.type = 'lowpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(380, t + dur);
    g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus); src.start(t); src.stop(t + dur + 0.05);
  }

  // drumming hooves: gallop triplets that swell from v0 to v1 over `dur` seconds
  function hooves(dur, v0, v1) {
    if (!ctx || !on) return;
    for (let t = 0; t < dur; t += 0.3) for (let k = 0; k < 3; k++) {
      const v = v0 + (v1 - v0) * t / dur;
      tone(110 - k * 12, 45, 0.08, 'sine', v, t + k * 0.075);
      tone(420, 180, 0.025, 'triangle', v * 0.25, t + k * 0.075);
    }
  }

  // ---------- ambience: each map's own air, very quiet under the fight ----------
  // A bed (looped noise through a filter, slowly swelling; the wind's pitch wanders too) and, every few seconds, a
  // creature or a drip: birds by day and crickets and an owl at dusk in the forest, gusts and ice cracking on the pass,
  // embers on the ash, frogs and plops in the mire (more frogs at dusk), crows and a chain over the ruins, drips in the
  // mines, sand hissing and a far hum on the dunes, wind in the rye with larks and rooks (crickets at dusk) on the field. Through the sounds' bus (their volume and switch); the game pauses
  // it and stops it in the menu and on the results. bed: [filter, Hz, level, wind]; calls: [name, every min, max s]
  const AMB = {
    forest: { bed: ['lowpass', 700, 0.021], day: [['birds', 2.5, 6]], dusk: [['crickets', 0.7, 1.8], ['owl', 10, 20]] },
    pass:   { bed: ['bandpass', 600, 0.03, 1], day: [['gust', 6, 13], ['crack', 8, 18]] },
    ash:    { bed: ['lowpass', 160, 0.042], day: [['crackle', 1.2, 3.5], ['boom', 14, 26]] },
    marsh:  { bed: ['lowpass', 450, 0.028], day: [['plop', 2, 5], ['frog', 4, 9]], dusk: [['frog', 1.4, 3.5], ['plop', 3, 6]] },
    ruins:  { bed: ['bandpass', 320, 0.045, 1], day: [['crow', 7, 15], ['clink', 9, 20]] },
    mines:  { bed: ['lowpass', 110, 0.048], day: [['drip', 1.5, 4], ['pebbles', 10, 20]] },
    dunes:  { bed: ['highpass', 2600, 0.005, 1], day: [['sand', 5, 10], ['hum', 14, 26]] },
    field:  { bed: ['bandpass', 900, 0.02, 1], day: [['birds', 3, 8], ['crow', 8, 16]], dusk: [['crickets', 0.6, 1.6], ['owl', 12, 22]] },
  };
  let amb = null, ambDusk = false, ambPaused = false, ambBus = null, ambBed = null, ambNoise = null, ambNext = {};
  const rnd = (a, b) => a + Math.random() * (b - a);
  function ambBuf() {   // three seconds of noise: the half-second one would be heard looping under a quiet wind
    if (ambNoise && ambNoise.sampleRate === ctx.sampleRate && ambNoise._ctx === ctx) return ambNoise;
    ambNoise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 3), ctx.sampleRate); ambNoise._ctx = ctx;
    const d = ambNoise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ambNoise;
  }
  function anvil(d, up = 1) {   // a hammer blow on an anvil `d` s from now: a dull thump under clashing, slowly dying partials
    tone(140 * up, 70, 0.07, 'sine', 0.035, d);
    [988, 1397, 1865, 2637].forEach((f, i) => tone(f * up, f * up * 0.997, 0.5 - i * 0.09, 'triangle', 0.009 - i * 0.0015, d));
    hiss(d, 0.14, 'highpass', 5200, 0.012);
  }
  function hiss(d, dur, type, f, vol, q = 1, attack = 0) {   // a breath of filtered noise `d` s from now
    const t = ctx.currentTime + d, src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = ambBuf(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    g.gain.value = attack ? 0.0001 : vol; g.gain.setValueAtTime(attack ? 0.0001 : vol, t);
    if (attack) g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl).connect(g).connect(ambBus); src.start(t, Math.random() * 2); src.stop(t + dur + 0.05);
  }
  function hum(d, f, dur, vol) {   // a soft tone that swells in and out
    const t = ctx.currentTime + d, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.99, t + dur);
    g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ambBus); o.start(t); o.stop(t + dur + 0.05);
  }
  const at = (d, f0, f1, dur, type, vol) => tone(f0, f1, dur, type, vol, d, ambBus);
  const CALLS = {
    birds: d => { const n = 2 + Math.floor(Math.random() * 3), f = rnd(2600, 3600);
      for (let i = 0; i < n; i++) at(d + i * 0.12, f * (1 + i * 0.04), f * 1.25, 0.06, 'sine', 0.012); },
    crickets: d => { const f = rnd(4200, 4700);
      for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) at(d + k * 0.32 + i * 0.045, f, f * 0.98, 0.022, 'sine', 0.006); },
    owl: d => { at(d, 400, 380, 0.3, 'triangle', 0.016); at(d + 0.5, 400, 370, 0.22, 'triangle', 0.012); at(d + 0.78, 400, 360, 0.4, 'triangle', 0.012); },
    gust: d => { const dur = rnd(1.8, 3); hiss(d, dur, 'bandpass', rnd(700, 1100), 0.05, 4, dur * 0.4); },
    crack: d => { hiss(d, 0.04, 'highpass', 3000, 0.012); at(d + 0.01, 2500, 2380, 0.3, 'sine', 0.005); },
    crackle: d => { const n = 3 + Math.floor(Math.random() * 5);
      for (let i = 0; i < n; i++) hiss(d + rnd(0, 0.5), 0.012, 'highpass', rnd(2000, 4000), rnd(0.008, 0.02)); },
    boom: d => { at(d, 58, 34, 1.1, 'sine', 0.022); hiss(d, 1, 'lowpass', 220, 0.015, 0.7, 0.08); },
    plop: d => { at(d, rnd(650, 1000), 240, 0.08, 'sine', 0.014); },
    frog: d => { const f = rnd(110, 170), n = 4 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) { at(d + i * 0.055, f, f * 0.9, 0.04, 'square', 0.0045); at(d + i * 0.055, f * 2, f * 1.8, 0.03, 'sine', 0.006); } },
    crow: d => { for (const o of [0, 0.32]) { at(d + o, 760, 540, 0.17, 'sawtooth', 0.005); hiss(d + o, 0.17, 'bandpass', 1300, 0.02, 3); } },
    clink: d => { at(d, 2300, 2260, 0.14, 'triangle', 0.006); at(d + 0.09, 2650, 2600, 0.12, 'triangle', 0.005); },
    drip: d => { const f = rnd(1300, 1800); at(d, f, f * 0.33, 0.07, 'sine', 0.016); at(d + 0.27, f, f * 0.33, 0.07, 'sine', 0.005); },
    pebbles: d => { const n = 4 + Math.floor(Math.random() * 5);
      for (let i = 0; i < n; i++) hiss(d + i * 0.07 + rnd(0, 0.04), 0.015, 'bandpass', rnd(1500, 3200), 0.035 * (1 - i / (n + 2)), 2); },
    sand: d => { const dur = rnd(1.5, 2.6); hiss(d, dur, 'highpass', rnd(3000, 4500), 0.012, 0.7, dur * 0.45); },
    hum: d => { const f = rnd(200, 240); hum(d, f, 2.6, 0.007); hum(d + 0.35, f * 1.5, 2.3, 0.005); },
  };
  function bedStart(B) {
    const t = ctx.currentTime, src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), sw = ctx.createGain(), fade = ctx.createGain();
    src.buffer = ambBuf(); src.loop = true;
    fl.type = B[0]; fl.frequency.value = B[1]; fl.Q.value = B[0] === 'bandpass' ? 2 : 0.7;
    sw.gain.value = B[2];
    const lfo = ctx.createOscillator(), lg = ctx.createGain();   // the bed breathes, slower than a phrase of the music
    lfo.frequency.value = rnd(0.06, 0.11); lg.gain.value = B[2] * 0.45; lfo.connect(lg).connect(sw.gain);
    const nodes = [src, lfo];
    if (B[3]) {   // wind: its pitch wanders too
      const l2 = ctx.createOscillator(), g2 = ctx.createGain();
      l2.frequency.value = rnd(0.04, 0.08); g2.gain.value = B[1] * 0.4; l2.connect(g2).connect(fl.frequency); nodes.push(l2);
    }
    fade.gain.value = 0.0001; fade.gain.setValueAtTime(0.0001, t); fade.gain.exponentialRampToValueAtTime(1, t + 1.5);
    src.connect(fl).connect(sw).connect(fade).connect(ambBus);
    for (const n of nodes) n.start(t, n === src ? Math.random() * 2 : 0);
    return { nodes, fade };
  }
  function bedStop(b, sec = 1) {
    if (!b) return;
    const t = ctx.currentTime;
    b.fade.gain.cancelScheduledValues(t); b.fade.gain.setValueAtTime(Math.max(0.0001, b.fade.gain.value), t);
    b.fade.gain.exponentialRampToValueAtTime(0.0001, t + sec);
    for (const n of b.nodes) n.stop(t + sec + 0.05);
  }
  function ambCalls() { const A = AMB[amb]; return A ? (ambDusk && A.dusk) || A.day : []; }
  function ambReset() {   // the calls start spread out, not all at once
    ambNext = {};
    const now = ctx ? ctx.currentTime : 0;
    for (const [k, a, b] of ambCalls()) ambNext[k] = now + rnd(a * 0.5, b);
  }
  function ambBuild() {   // the bed for the current map, if it should sound now
    bedStop(ambBed); ambBed = null;
    if (ctx && amb && on && AMB[amb]) ambBed = bedStart(AMB[amb].bed);
  }
  function ambTick() {
    if (!ctx || !amb || !on || ambPaused || !AMB[amb]) return;
    const now = ctx.currentTime;
    for (const [k, a, b] of ambCalls()) {
      if (ambNext[k] === undefined) ambNext[k] = now + rnd(a, b);
      if (now >= ambNext[k]) { if (now - ambNext[k] < 0.5) CALLS[k](0.02); ambNext[k] = now + rnd(a, b); }   // (none piled up while the tab slept)
    }
  }
  function ambience(name, dusk) {
    name = name || null; dusk = !!dusk;
    if (name === amb && dusk === ambDusk) return;
    const mapChange = name !== amb;
    amb = name; ambDusk = dusk;
    if (mapChange) ambBuild();
    ambReset();
  }
  function pauseAmb(p) {
    if (p === ambPaused) return;
    ambPaused = p;
    if (!ambBus) return;
    const t = ctx.currentTime;
    ambBus.gain.cancelScheduledValues(t); ambBus.gain.setValueAtTime(ambBus.gain.value, t); ambBus.gain.linearRampToValueAtTime(p ? 0 : 1, t + 0.3);
    if (!p) ambReset();
  }
  // Plays `seconds` of a map's air into an OfflineAudioContext and resolves with its loudness (for the tests, like
  // renderTrack): the calls come on their own timing, compressed so each sounds at least once
  function renderAmb(name, dusk, seconds = 10, only = null) {   // only: 'bed', or one call's name
    const A = AMB[name], OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!A || !OAC) return Promise.resolve(null);
    const off = new OAC(1, Math.round(44100 * seconds), 44100);
    const keep = [ctx, ambBus, ambNoise, on];
    ctx = off; on = true; ambNoise = null; ambBus = off.createGain(); ambBus.gain.value = 1; ambBus.connect(off.destination);
    const b = only && only !== 'bed' ? null : bedStart(A.bed);
    const calls = ((dusk && A.dusk) || A.day).filter(([k]) => !only || only === k);
    for (const [k, a] of calls) for (let t = 0.3; t < seconds - 1.2; t += Math.min(a, seconds / 3)) CALLS[k](t);
    if (b) for (const n of b.nodes) n.stop(seconds);
    [ctx, ambBus, ambNoise, on] = keep;
    return off.startRendering().then(buf => {
      const d = buf.getChannelData(0);
      let sum = 0, peak = 0;
      for (let i = 0; i < d.length; i++) { sum += d[i] * d[i]; peak = Math.max(peak, Math.abs(d[i])); }
      return { rms: Math.sqrt(sum / d.length), peak };
    });
  }

  // ---------- music ----------
  let track = null, step = 0, nextT = 0, paused = false;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function note(m, t, dur, type, vol, attack = 0.01) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(hz(m), t);
    g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(musicBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function drum(kind, t, vol) {
    if (kind === 'tom' || kind === 'drip') {   // a low war drum; a drop falling into still water
      const o = ctx.createOscillator(), g = ctx.createGain(), tom = kind === 'tom', len = tom ? 0.26 : 0.08;
      o.type = tom ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(tom ? 190 : 1500, t); o.frequency.exponentialRampToValueAtTime(tom ? 70 : 480, t + len * 0.8);
      g.gain.value = vol; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(musicBus); o.start(t); o.stop(t + len + 0.02);
      return;
    }
    if (kind === 'kick') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.value = 0.16; g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(musicBus); o.start(t); o.stop(t + 0.18);
      return;
    }
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise;
    f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1800;
    const len = kind === 'hat' ? 0.04 : 0.12;
    g.gain.value = vol; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(musicBus); src.start(t); src.stop(t + len + 0.02);
  }
  function playStep(T, st, t, sd) {
    const bar = Math.floor(st / 16) % T.bars.length, s16 = st % 16;
    if (T.swing && s16 % 2) t += sd * T.swing;
    const [root, q] = T.bars[bar], third = q === 'm' ? 3 : q === 's' ? 2 : 4, tones = [0, third, 7, 12];
    if (T.pad && s16 === 0) for (const k of [0, third, 7]) note(root + 12 * T.padOct + k, t, sd * 16, T.padWave, T.padVol, sd * 4);
    if (T.bass.includes(s16)) note(root - 12 + (T.bass.length > 4 && s16 % 4 === 2 ? 12 : 0), t, T.bass.length <= 2 ? sd * (T.bass.length === 1 ? 15 : 9) : sd * 1.6, T.bassWave || 'triangle', T.bassVol || 0.11, 0.02);
    const ai = T.arp.indexOf(s16);
    if (ai >= 0) note(root + 12 * (T.arpOct - 1) + tones[(ai + bar) % 4], t, sd * 1.8, T.arpWave, T.arpVol);
    if (T.lead) for (const [at, m, len] of T.lead) if (at === st % 64) note(m, t, sd * len, T.leadWave || 'triangle', T.leadVol || 0.045, 0.03);
    if (T.kick.includes(s16)) drum('kick', t);
    if (T.tom && T.tom.includes(s16)) drum('tom', t, 0.12);
    if (T.drip && T.drip.includes(s16)) drum('drip', t, 0.035);
    if (T.snare && T.snare.includes(s16)) drum('snare', t, T.snareVol || 0.05);
    if (T.hat.includes(s16)) drum('hat', t, T.hatVol);
  }

  // Plays `seconds` of a theme into an OfflineAudioContext and resolves with its loudness (rms, peak).
  // Used by the tests to keep the themes level with each other; the live context is put back afterwards.
  function renderTrack(name, seconds = 8) {
    const T = MUSIC[name], OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!T || !OAC) return Promise.resolve(null);
    const off = new OAC(1, Math.round(44100 * seconds), 44100);
    const keep = [ctx, musicBus, noise];
    ctx = off; musicBus = off.createGain(); musicBus.gain.value = 0.7; musicBus.connect(off.destination);
    noise = off.createBuffer(1, 22050, 44100);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const sd = 60 / T.bpm / 4;
    for (let st = 0, t = 0.05; t < seconds - 0.3; st++, t += sd) playStep(T, st % (16 * T.bars.length), t, sd);
    [ctx, musicBus, noise] = keep;
    return off.startRendering().then(buf => {
      const d = buf.getChannelData(0);
      let sum = 0, peak = 0;
      for (let i = 0; i < d.length; i++) { sum += d[i] * d[i]; peak = Math.max(peak, Math.abs(d[i])); }
      return { rms: Math.sqrt(sum / d.length), peak };
    });
  }
  function schedule() {
    ambTick();
    if (!ctx || !track || !musicOn) return;
    const T = MUSIC[track], sd = 60 / T.bpm / 4;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;   // fell behind (tab hidden)
    while (nextT < ctx.currentTime + 0.15) {
      playStep(T, step, nextT, sd);
      nextT += sd; step = (step + 1) % (16 * T.bars.length);
    }
  }
  let soft = 1;   // «Займи пенёк»: the music makes way for the barrel organ
  function level() { return musicOn && !paused && track ? 0.7 * volGain(musLvl) * soft : 0; }
  function softMusic(k) { if (k === soft) return; const up = k > soft; soft = k; fadeTo(level(), up ? 0.8 : 0.25); }
  function fadeTo(v, sec) {
    if (!musicBus) return;
    const t = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setValueAtTime(musicBus.gain.value, t);
    musicBus.gain.linearRampToValueAtTime(v, t + sec);
  }
  function startTrack(name) { step = 0; if (ctx) { nextT = ctx.currentTime + 0.08; fadeTo(level(), 0.4); } }
  function music(name) {
    if (name === track) return;
    track = name;
    if (!name) { fadeTo(0, 0.3); return; }
    startTrack(name);
  }
  function pauseMusic(p) { paused = p; fadeTo(level(), 0.25); }

  const SFX = {
    hit:     [50,  () => tone(260, 120, 0.05, 'square', 0.025)],
    // Двойной удар: the blow lands harder and brighter, a crack with a short high ring on top, so a crit is heard
    // as well as seen (the big orange number); with Совиный глаз they come often, so it stays in the busy mix
    crithit: [80,  () => { tone(420, 150, 0.06, 'square', 0.018); tone(1760, 1320, 0.09, 'triangle', 0.009, 0.012); tone(90, 50, 0.07, 'sine', 0.024); }],
    kill:    [70,  () => tone(180, 60, 0.08, 'square', 0.03)],
    gem:     [45,  () => {   // crystals picked one after another climb a pentatonic scale; a pause starts it again
      const now = ctx.currentTime;
      gemStep = now - gemAt < 0.4 ? Math.min(gemStep + 1, GEM_SCALE.length - 1) : 0; gemAt = now;
      const f = GEM_SCALE[gemStep];
      tone(f, f * 1.4, 0.06, 'triangle', 0.035 - gemStep * 0.002);
      if (gemStep === GEM_SCALE.length - 1) tone(f * 2, f * 2.1, 0.05, 'sine', 0.01, 0.02);   // at the top it sparkles
    }],
    shoot:   [90,  () => tone(700, 300, 0.07, 'sine', 0.02)],
    spore:   [250, () => { puff(0.26, 0.06); tone(190, 120, 0.12, 'sine', 0.012); }],   // Гриб-пылевик squeezed: a soft pff of spores
    // Фонарь душ: a soul drawn in is a soft rising glassy whisper; a volley is an airy breath out with a low hollow note under it
    soulin:  [90,  () => { tone(880, 1320, 0.09, 'sine', 0.006); tone(1760, 2200, 0.06, 'triangle', 0.002, 0.03); }],
    soulvolley: [260, () => { puff(0.22, 0.035); tone(330, 495, 0.18, 'sine', 0.012); tone(660, 990, 0.14, 'triangle', 0.005, 0.04); }],
    // Серебряная нить: a peg thrown is a short whistle and a dull tock as it bites the earth; a thread that rings is a plucked
    // string, each one a note on from the last (a pentatonic run, so a web ringing in a crowd plays a little tune)
    ravendive: [250, () => { tone(900, 420, 0.22, 'sine', 0.004); puff(0.12, 0.012); }],   // Чёрный ворон: a whoosh as it folds its wings and drops
    kitecut: [110, () => { tone(2100, 1500, 0.035, 'triangle', 0.006); tone(700, 520, 0.05, 'square', 0.003, 0.005); }],   // Воздушный змей: the string's thin zing as it bites
    stakeup: [180, () => { tone(150, 70, 0.07, 'square', 0.012); puff(0.08, 0.012); tone(420, 300, 0.03, 'triangle', 0.004, 0.02); }],   // Частокол: the stakes thump up out of the ground
    weaselgo: [400, () => { tone(2600, 3400, 0.05, 'sine', 0.006); tone(3000, 3800, 0.04, 'sine', 0.005, 0.07); }],   // Свисток ласки: off it runs, a little double squeak
    weaselscoop: [150, () => { tone(1600, 2400, 0.04, 'triangle', 0.006); tone(2093, 2093, 0.12, 'sine', 0.005, 0.04); tone(2637, 2637, 0.14, 'sine', 0.004, 0.09); }],   // it scoops the gems up: a chirp and a bright chime
    trapset: [300, () => { tone(2200, 1800, 0.015, 'square', 0.003); tone(900, 700, 0.03, 'triangle', 0.004, 0.025); }],   // Волчий капкан: a trap is set behind the hero, a soft iron click
    trapsnap: [90, () => { tone(1800, 900, 0.02, 'square', 0.012); scrape(0.04, 0.012); tone(320, 160, 0.06, 'square', 0.008, 0.01); }],   // its jaws snap shut on a foe: a hard clack
    placeup: [400, () => { tone(523, 523, 0.5, 'sine', 0.012); tone(659, 659, 0.45, 'sine', 0.009, 0.08); tone(784, 790, 0.6, 'triangle', 0.008, 0.16); tone(1568, 1570, 0.4, 'sine', 0.003, 0.24); }],   // Место силы: a circle of gold lights up: a soft bell chord rising
    placein: [300, () => { tone(880, 1320, 0.12, 'sine', 0.012); tone(1760, 1760, 0.25, 'triangle', 0.005, 0.05); }],   // he steps into it: a bright chime
    placeout: [300, () => { tone(660, 440, 0.15, 'sine', 0.006); }],   // the gold on him wears off (`linger` s after he steps out): the chime falls away
    snarehero: [300, () => { tone(1500, 700, 0.03, 'square', 0.022); scrape(0.07, 0.02); tone(260, 90, 0.16, 'square', 0.02, 0.01); tone(140, 60, 0.2, 'sawtooth', 0.016, 0.03); }],   // «Забытые капканы»: old jaws bite on the hero's leg: a heavy iron clang and a thud
    stakehit: [120, () => { tone(520, 380, 0.03, 'triangle', 0.006); scrape(0.03, 0.006); }],   // a foe runs onto a stake: a dull knock of wood
    stakebreak: [140, () => { scrape(0.09, 0.016); tone(300, 120, 0.08, 'sawtooth', 0.005); }],   // a stake snaps
    splinter: [160, () => { puff(0.1, 0.014); tone(1400, 600, 0.08, 'sawtooth', 0.004); tone(900, 300, 0.1, 'square', 0.003, 0.02); }],   // Калёный острог: a hot stake bursts into splinters
    ravenpeck: [120, () => { tone(1500, 1100, 0.03, 'square', 0.007); tone(240, 160, 0.05, 'triangle', 0.01, 0.01); }],   // the beak's knock
    ravenexec: [200, () => { tone(520, 360, 0.09, 'sawtooth', 0.011); tone(330, 250, 0.16, 'sawtooth', 0.009, 0.08); }],   // finished off: a harsh caw, two notes
    pegthrow: [200, () => { tone(1100, 600, 0.08, 'sine', 0.005); tone(150, 90, 0.05, 'square', 0.006, 0.22); }],
    twang:   [140, () => { const f = TWANG[twangN++ % TWANG.length]; tone(f, f * 0.996, 0.34, 'triangle', 0.013); tone(f * 2, f * 1.99, 0.16, 'sine', 0.004); tone(f * 3.01, f * 3, 0.07, 'sine', 0.002); }],
    // Чаша мудреца: a crystal counted twice rings like a tapped glass, two clear notes a fifth apart over the gem's own
    // Огниво: steel scrapes the flint, a dry crack and a tiny high fizz of sparks
    // Лисий хвост: the blow whiffs past: a quick airy swish, high to low, and a light patter of feet
    leafmend: [900, () => { puff(0.18, 0.025); tone(523, 659, 0.22, 'triangle', 0.02, 0.03); tone(784, 880, 0.3, 'sine', 0.016, 0.12); }],   // Подорожник: a leafy rustle and a soft rising chime as the wound mends
    // Шапка-невидимка: a breath of air and four notes running up as he goes; running down and muffled as he comes back; a small
    // chime when the cap is ready again
    haton: [250, () => { puff(0.22, 0.02); [660, 880, 1175, 1568].forEach((f, i) => tone(f, f * 1.03, 0.13, 'sine', 0.02 - i * 0.003, i * 0.045)); tone(240, 900, 0.2, 'triangle', 0.012); }],
    hatoff: [250, () => { puff(0.14, 0.014); [1175, 880, 659].forEach((f, i) => tone(f, f * 0.97, 0.11, 'sine', 0.014, i * 0.05)); tone(700, 260, 0.16, 'triangle', 0.009); }],
    hatready: [400, () => { tone(1319, 1319, 0.09, 'sine', 0.007); tone(1760, 1760, 0.16, 'sine', 0.007, 0.08); }],
    // Часы с кукушкой: a wooden tick, a tock, then the call itself, a falling third over a puff of bellows
    cucktick: [120, () => { tone(1900, 1500, 0.025, 'square', 0.009); tone(760, 700, 0.03, 'triangle', 0.016); }],
    cucktock: [120, () => { tone(1400, 1100, 0.03, 'square', 0.009); tone(560, 510, 0.035, 'triangle', 0.018); }],
    cuckoo: [300, () => { tone(988, 980, 0.15, 'sine', 0.05); tone(1976, 1960, 0.1, 'sine', 0.008); tone(784, 776, 0.24, 'sine', 0.052, 0.2); tone(1568, 1552, 0.14, 'sine', 0.007, 0.2); puff(0.12, 0.014); tone(520, 420, 0.04, 'square', 0.01); }],
    hornblow: [700, () => { tone(196, 198, 0.2, 'sawtooth', 0.02); tone(392, 394, 0.18, 'triangle', 0.012); tone(262, 264, 0.6, 'sawtooth', 0.024, 0.17); tone(523, 527, 0.5, 'triangle', 0.014, 0.17); tone(131, 132, 0.65, 'sine', 0.03, 0.17); puff(0.25, 0.018); }],   // Охотничий рог: a short call and a long one, «ту-туу»
    foxdodge: [160, () => { puff(0.12, 0.03); tone(1400, 520, 0.1, 'sine', 0.008); tone(260, 300, 0.03, 'triangle', 0.006, 0.06); tone(280, 320, 0.03, 'triangle', 0.005, 0.11); }],
    // Калёный наконечник: the shot punches through: a bright metal tick and a short hot hiss going on past
    jolt: [90, () => { tone(3400, 5600, 0.028, 'square', 0.005); tone(1900, 2900, 0.04, 'sawtooth', 0.0035, 0.014); scrape(0.045, 0.005); }],   // Искра в склянке: a spark leaps on, a dry crackle
    temper: [120, () => { tone(2900, 2700, 0.035, 'triangle', 0.009); tone(4400, 3600, 0.05, 'sine', 0.004, 0.012); scrape(0.07, 0.006); }],
    flint: [140, () => { scrape(0.05, 0.012); tone(3200, 2400, 0.04, 'square', 0.004); tone(5200, 4200, 0.09, 'sine', 0.003, 0.03); }],
    sagedouble: [110, () => { tone(1568, 1560, 0.06, 'triangle', 0.012); tone(2349, 2340, 0.12, 'sine', 0.009, 0.045); }],
    leap:    [200, () => { tone(340, 760, 0.12, 'triangle', 0.01); }],   // Дух-волк springs
    pounce:  [160, () => { tone(150, 60, 0.12, 'square', 0.02); tone(900, 300, 0.08, 'triangle', 0.012, 0.02); }],   // and lands
    bite:    [120, () => { tone(260, 90, 0.06, 'square', 0.018); tone(1100, 500, 0.04, 'triangle', 0.01, 0.01); }],   // Дух-волк snaps
    throw:   [120, () => tone(300, 500, 0.1, 'triangle', 0.03)],
    zap:     [120, () => { tone(1200, 80, 0.18, 'sawtooth', 0.035); }],
    hurt:    [150, () => tone(200, 60, 0.18, 'sawtooth', 0.06)],
    coin:    [60, () => tone(1320, 1760, 0.05, 'square', 0.025)],
    thorns:  [300, () => { tone(140, 260, 0.14, 'sawtooth', 0.02); }],
    cast:    [220, () => tone(420, 980, 0.12, 'sine', 0.025)],
    // a ranged foe winds up (0.5–0.6 s before the shot): a hex gathers with a soft rising shimmer, a bowstring creaks
    // as it is drawn. Quiet, and in the busy mix, so a few shamans read as a warning and not a drone
    // Ледяная ворожея: a hex of frost spins up on her staff (a glassy shimmer climbing), and flies off with a cold breath;
    // when it numbs the hero, ice cracks and the sound goes dull; as the hands thaw, a soft rising drip
    // Испытание «Тесный круг»: a new ring shows (a low swell under a falling chime), the dusk starts to close (a long
    // dark slide), the hero burns outside it (a short violet sizzle), the dusk has closed (a soft thud)
    closewarn:   [2000, () => { tone(110, 150, 1.1, 'sawtooth', 0.012); tone(880, 520, 0.6, 'sine', 0.01, 0.1); tone(660, 390, 0.6, 'sine', 0.008, 0.35); }],
    closeshrink: [2000, () => { tone(180, 70, 1.6, 'triangle', 0.02); tone(90, 55, 1.4, 'sawtooth', 0.008, 0.2); }],
    closeburn:   [380, () => { scrape(0.16, 0.018); tone(620, 300, 0.14, 'square', 0.006); }],
    // Испытание «Кровавая луна»: before it rises a low hum swells under a far bell; it rises with a deep toll and a
    // dark chord that slides down; it sets with a soft high chime
    moonwarn: [3000, () => { tone(70, 95, 1.4, 'sawtooth', 0.01); tone(523, 523, 1.2, 'sine', 0.006, 0.3); }],
    moonrise: [3000, () => { tone(98, 82, 2.2, 'sine', 0.035); tone(147, 123, 2, 'triangle', 0.012, 0.05); tone(196, 165, 1.8, 'sawtooth', 0.005, 0.1); tone(784, 740, 1.6, 'sine', 0.008, 0.02); }],
    moonset:  [3000, () => { tone(880, 1320, 0.6, 'sine', 0.008); tone(1320, 1760, 0.5, 'sine', 0.005, 0.15); }],
    closed:      [1500, () => { tone(120, 60, 0.4, 'sine', 0.03); tone(240, 180, 0.3, 'triangle', 0.008, 0.05); }],
    roped:    [400, () => { tone(2400, 900, 0.09, 'square', 0.014); scrape(0.35, 0.03); tone(160, 90, 0.3, 'triangle', 0.03, 0.03); }],   // Снежные ловчие: the ice rope snaps tight round his legs
    ropefree: [300, () => { tone(1800, 2600, 0.12, 'triangle', 0.008); tone(2600, 3400, 0.1, 'sine', 0.006, 0.06); }],   // and falls off: a light tinkle
    ropedrop: [300, () => { for (let i = 0; i < 4; i++) tone(3000 - i * 300, 1500, 0.05, 'triangle', 0.007, i * 0.05); }],   // a mate falls: the rope shatters
    ropenear: [2000, () => { tone(900, 1100, 0.5, 'sine', 0.006); tone(1350, 1650, 0.4, 'sine', 0.004, 0.12); }],   // a rope of ice coming: a thin creak
    hexup:   [300, () => { tone(1400, 2600, 0.8, 'sine', 0.007); tone(2100, 3900, 0.7, 'triangle', 0.004, 0.1); tone(700, 1300, 0.8, 'sine', 0.006, 0.05); }],
    hex:     [250, () => { scrape(0.28, 0.02); tone(1800, 900, 0.22, 'sine', 0.012); }],
    numbed:  [500, () => { tone(3200, 1400, 0.08, 'square', 0.012); tone(1900, 700, 0.12, 'square', 0.008, 0.03); tone(180, 110, 0.5, 'triangle', 0.03, 0.04); tone(90, 70, 0.6, 'sine', 0.03, 0.06); }],
    numbend: [500, () => { tone(900, 1500, 0.12, 'sine', 0.012); tone(1300, 2200, 0.1, 'sine', 0.008, 0.08); }],
    castup:  [260, () => { tone(260, 520, 0.42, 'sine', 0.012); tone(390, 780, 0.42, 'triangle', 0.006, 0.05); tone(1300, 2100, 0.3, 'sine', 0.004, 0.18); }],
    draw:    [260, () => { tone(150, 185, 0.32, 'sawtooth', 0.006); tone(300, 370, 0.3, 'triangle', 0.007, 0.03); }],
    // the arrow leaves the string: a low twang that drops, the string's buzz, and the swish of the shaft
    loose:   [160, () => { tone(240, 120, 0.14, 'triangle', 0.03); tone(480, 260, 0.06, 'square', 0.006); tone(2600, 900, 0.09, 'sine', 0.008, 0.02); }],
    charge:  [250, () => { tone(160, 80, 0.22, 'sawtooth', 0.035); }],
    volley:  [300, () => { tone(300, 900, 0.18, 'triangle', 0.035); tone(200, 600, 0.2, 'sine', 0.03, 0.04); }],
    summon:  [400, () => { tone(600, 200, 0.35, 'sine', 0.04); }],
    rootup:  [400, () => { tone(140, 90, 0.4, 'sawtooth', 0.02); tone(70, 60, 0.4, 'square', 0.012, 0.05); }],   // Корнехват creaks, driving its roots in
    bristle: [300, () => { for (let i = 0; i < 5; i++) tone(700 + i * 260, 1100 + i * 260, 0.035, 'square', 0.008, i * 0.05); }],   // Колючий ёж curls: a dry rising rustle of quills
    // Огненная саламандра swings round the hero: a soft rising whoosh of flame and a few crackles along its track
    salamander: [400, () => { tone(160, 380, 0.22, 'sawtooth', 0.009); tone(320, 700, 0.2, 'triangle', 0.007, 0.03); for (let i = 0; i < 3; i++) tone(2600 - i * 300, 1900 - i * 200, 0.025, 'square', 0.004, 0.08 + i * 0.07); }],
    quills:  [200, () => { tone(2600, 1200, 0.07, 'sawtooth', 0.014); tone(1800, 900, 0.06, 'triangle', 0.012, 0.02); tone(3200, 1500, 0.05, 'square', 0.006, 0.04); }],   // the quills fly: a sharp hiss
    rootwarn:[400, () => { for (let i = 0; i < 4; i++) tone(320 + i * 60, 180, 0.05, 'square', 0.01, i * 0.18); }],   // soil cracking where the tips push up
    snared:  [300, () => { tone(220, 70, 0.18, 'sawtooth', 0.03); tone(900, 200, 0.08, 'square', 0.014, 0.02); }],   // the roots snap shut
    rootmiss:[300, () => { tone(260, 120, 0.15, 'triangle', 0.016); }],
    // Каменный страж: the ground splits away from the blow, a run of dry cracks going off and a low groan of roots
    rootcrack:[400, () => { for (let i = 0; i < 6; i++) tone(520 - i * 50, 160, 0.045, 'square', 0.011, 0.05 + i * 0.08); tone(70, 45, 0.7, 'sawtooth', 0.02, 0.45); }],
    unroot:  [300, () => { tone(180, 520, 0.12, 'sawtooth', 0.016); }],   // torn free
    wormwarn:[400, () => { tone(60, 110, 0.9, 'sawtooth', 0.035); tone(90, 70, 0.9, 'square', 0.015, 0.1); }],   // a rumble under the feet
    // Пороховая ночь: a charge goes off, a dry crack and a short thump; in the busy mix, as they come in chains
    powder:  [80,  () => { tone(240, 50, 0.2, 'square', 0.035); tone(1100, 140, 0.09, 'sawtooth', 0.012); tone(85, 40, 0.22, 'sine', 0.06); }],
    erupt:   [300, () => { tone(140, 40, 0.4, 'square', 0.06); tone(900, 200, 0.18, 'sawtooth', 0.025, 0.02); }],
    wormdive:[400, () => { tone(300, 80, 0.3, 'triangle', 0.03); }],
    mimic:   [300, () => { tone(140, 380, 0.22, 'sawtooth', 0.045); [0.05, 0.09, 0.13, 0.17].forEach(d => tone(1400, 900, 0.025, 'square', 0.014, d)); }],   // a snarl and a clatter of legs
    stingup: [400, () => { [0, 0.04, 0.08, 0.12, 0.16, 0.2].forEach(d => tone(2400, 2100, 0.02, 'square', 0.008, d)); tone(300, 520, 0.5, 'sawtooth', 0.014); }],   // a dry rattle as the tail goes up
    vultureaim: [600, () => { tone(1500, 1100, 0.18, 'sawtooth', 0.02); tone(1250, 900, 0.14, 'square', 0.012, 0.1); }],   // a vulture's harsh cry from above
    dive:    [300, () => { tone(300, 900, 0.22, 'triangle', 0.02); tone(1800, 600, 0.2, 'sine', 0.012, 0.04); }],   // the rush of its dive
    sting:   [250, () => { tone(900, 160, 0.12, 'sawtooth', 0.03); tone(120, 60, 0.12, 'square', 0.03, 0.02); }],   // the sting strikes the sand
    stung:   [250, () => { tone(1300, 500, 0.14, 'triangle', 0.03); }],
    // Кикимора: a wet slurp as she gathers the mire, a heavy whoosh as she flings it, a splat where it lands (a thud if it struck)
    // Кварцевый звонарь: the fork lifted hums up; struck, it rings out like glass; the ring catching the hero clangs sour,
    // and letting it by through an opening is a soft bright chime
    // Ветродуй: a long rising breath in through pursed lips, then the blast of sand roars out; the grit stings in a rattle
    // Перламутровая раковина: a shot rings off the shell, a bright glassy ping that bends up as it flies back
    glance:   [120, () => { tone(2093, 2637, 0.12, 'sine', 0.02); tone(3136, 3520, 0.18, 'triangle', 0.008, 0.02); tone(1200, 1500, 0.05, 'square', 0.008); }],
    blowtell: [500, () => { roar(0.9, 0.045, 0.95); tone(170, 430, 0.85, 'triangle', 0.008); }],
    blow:     [400, () => { roar(1.1, 0.09, 0.08); tone(110, 55, 0.5, 'sine', 0.03); }],
    blowhit:  [250, () => { [0, 0.035, 0.07, 0.1].forEach((d, i) => tone(2600 - i * 250, 1400, 0.04, 'square', 0.011, d)); }],
    ringtell: [500, () => { tone(880, 1320, 0.8, 'sine', 0.012); tone(1760, 2640, 0.75, 'sine', 0.006, 0.05); }],
    ringwave: [400, () => { tone(1568, 1568, 1.2, 'sine', 0.03); tone(2349, 2349, 0.9, 'sine', 0.016, 0.01); tone(3136, 3100, 0.6, 'triangle', 0.008, 0.02); tone(392, 380, 0.5, 'triangle', 0.02); }],
    ringhit:  [300, () => { tone(1480, 1400, 0.3, 'square', 0.014); tone(1570, 1500, 0.3, 'square', 0.012); tone(160, 70, 0.22, 'sine', 0.05); }],
    ringslip: [500, () => { tone(2093, 2093, 0.25, 'sine', 0.012); tone(2637, 2637, 0.3, 'sine', 0.01, 0.06); }],
    muckup:   [500, () => { tone(140, 90, 0.4, 'sawtooth', 0.02); tone(260, 180, 0.35, 'sine', 0.025, 0.05); tone(90, 70, 0.3, 'triangle', 0.02, 0.2); }],
    muckthrow:[250, () => { tone(400, 180, 0.22, 'triangle', 0.025); }],
    damup:    [400, () => { for (let i = 0; i < 3; i++) tone(950 + i * 40, 1350, 0.045, 'square', 0.007, i * 0.08); tone(120, 210, 0.5, 'sine', 0.016, 0.1); }],   // Бобр-запрудник: teeth chatter, the tail goes up
    dam:      [250, () => { puff(0.12, 0.09); tone(170, 55, 0.14, 'sine', 0.055); for (let i = 0; i < 4; i++) tone(560 - i * 45, 300, 0.05, 'triangle', 0.022, 0.06 + i * 0.05); }],   // the slap on the water, and the stakes knock up out of the mire
    // Белка-шишкомёт: she sits up with a cone and chatters (quick high chirps); the throw whips; the cone knocks down on
    // the ground like wood, a lighter tock on the bounce; on the hero a thump with a crack
    umbrahit: [150, () => { tone(240, 120, 0.09, 'sine', 0.022); tone(900, 420, 0.05, 'triangle', 0.006, 0.01); puff(0.07, 0.012); }],   // Тень-спутница: a dull, breathy swipe
    // Самострельщик: the stand thumped down, the ratchet clicking as he lays the aim, a sharp double tick when it holds;
    // the heavy bow lets go with a deep thrum and a whip of air; the quarrel strikes with a crack, a foe with a dull chock
    siegeset:  [300, () => { tone(140, 80, 0.1, 'triangle', 0.024); tone(420, 300, 0.04, 'square', 0.004, 0.06); }],
    siegeaim:  [500, () => { for (let i = 0; i < 5; i++) tone(1600 - i * 60, 1400 - i * 60, 0.02, 'square', 0.004, i * 0.11); }],
    siegelock: [300, () => { tone(2400, 2400, 0.025, 'square', 0.007); tone(2400, 2400, 0.025, 'square', 0.007, 0.07); }],
    quarrel:   [250, () => { tone(110, 55, 0.22, 'sawtooth', 0.02); tone(220, 90, 0.12, 'triangle', 0.02); puff(0.16, 0.016); tone(3000, 700, 0.12, 'sine', 0.006, 0.02); }],
    quarrelhit:[200, () => { tone(320, 120, 0.1, 'square', 0.014); scrape(0.05, 0.012); }],
    quarrelfoe:[90, () => { tone(260, 140, 0.06, 'triangle', 0.016); tone(1400, 900, 0.03, 'square', 0.003); }],
    // Солнцелов: the staff thumped into the sand and the lens turned up (a glassy shimmer climbing); the light catching (a
    // clear high ring, a soft breath); the hero burning (a hot sizzle with a sting in it); foes singed (a short dry crackle)
    lensup:  [400, () => { tone(150, 90, 0.08, 'triangle', 0.02); for (let i = 0; i < 4; i++) tone(1760 + i * 440, 1800 + i * 440, 0.18, 'sine', 0.005, 0.12 + i * 0.09); }],
    sunlit:  [300, () => { tone(2637, 2637, 0.6, 'sine', 0.012); tone(3951, 3940, 0.4, 'sine', 0.006, 0.03); puff(0.3, 0.006); }],
    sunburn: [250, () => { scrape(0.25, 0.022); tone(1900, 1300, 0.2, 'sawtooth', 0.005); tone(300, 180, 0.1, 'triangle', 0.016); }],
    sunfoe:  [160, () => { scrape(0.1, 0.012); tone(2400, 1800, 0.06, 'square', 0.003); }],
    // Горнодув: the bellows drawn and squeezed (a husky wheeze, the boards creaking); the jet roaring out (a long hiss of
    // fire over a low rumble); the hero caught in it (a hot sizzle); foes caught (a short crackle)
    skate:   [450, () => { tone(1500, 2300, 0.035, 'sine', 0.004); tone(700, 1100, 0.05, 'triangle', 0.003, 0.03); }],   // Водомерка: a flick of its oars on the water
    skatespray: [250, () => { puff(0.12, 0.012); tone(1100, 520, 0.09, 'sine', 0.006); }],   // ...and a splash flung back
    veil: [300, () => { puff(0.16, 0.005); tone(520, 300, 0.14, 'sine', 0.0035); }],   // Туманная вуаль: a soft hush as a shot sinks into the mist
    shehowl: [900, () => { bay(300, 585, 400, 1.25, 0.05); bay(302, 588, 396, 1.25, 0.022, 0.03); bay(600, 1170, 800, 1.1, 0.008, 0.04); bay(225, 440, 330, 0.95, 0.016, 0.3); }],   // Седая волчица: a long howl, a wolf far off joins in
    packset: [300, () => { for (let i = 0; i < 4; i++) tone(96 - i * 4, 78 - i * 4, 0.11, 'sawtooth', 0.016, i * 0.09); }],   // the pack crouches: a low growl all round
    packrush: [300, () => { puff(0.22, 0.024); tone(420, 190, 0.14, 'triangle', 0.02); tone(360, 160, 0.16, 'triangle', 0.016, 0.05); }],
    packbite: [200, () => { tone(260, 80, 0.08, 'square', 0.028); tone(1200, 500, 0.05, 'triangle', 0.014, 0.01); }],
    packcrash: [300, () => { puff(0.2, 0.03); tone(150, 58, 0.16, 'sine', 0.06); tone(880, 520, 0.12, 'triangle', 0.024, 0.05); tone(990, 600, 0.12, 'triangle', 0.02, 0.13); tone(760, 440, 0.16, 'triangle', 0.02, 0.22); }],   // heads knock, yelps
    packlost: [600, () => { for (let i = 0; i < 4; i++) tone(840 - i * 70, 560 - i * 60, 0.13, 'triangle', 0.018, i * 0.12); }],   // whimpering off
    leopardcrouch: [500, () => { for (let i = 0; i < 5; i++) tone(112 - i * 5, 92 - i * 5, 0.11, 'sawtooth', 0.017, i * 0.085); tone(58, 52, 0.45, 'square', 0.008, 0.02); }],   // Снежный барс: a low rolling growl as it crouches
    leopardleap: [300, () => { puff(0.18, 0.018); tone(380, 170, 0.16, 'triangle', 0.018); }],
    molerun:  [600, () => { tone(1500, 2300, 0.07, 'square', 0.006); tone(1900, 2700, 0.06, 'square', 0.005, 0.09); for (let i = 0; i < 4; i++) hiss(0.12 + i * 0.06, 0.05, 'bandpass', 2600 + i * 300, 0.03 - i * 0.004, 1.2); }],   // Слепыш: a thin squeak as it hears him, and claws scrabbling off
    arrowfoe: [120, () => { tone(260, 150, 0.05, 'square', 0.009); puff(0.04, 0.008); tone(1300, 900, 0.03, 'triangle', 0.004, 0.01); }],   // Мёртвый стрелок: the dull thunk of an arrow going into one of his own
    crowhop:  [180, () => { hiss(0, 0.08, 'bandpass', 1700, 0.02, 0.8); tone(150, 110, 0.05, 'triangle', 0.007, 0.03); }],   // Пугало: a rustle of straw as it hops, the pole thuds down
    toadsnap: [200, () => { tone(900, 300, 0.05, 'triangle', 0.009); hiss(0.02, 0.04, 'bandpass', 1800, 0.01, 1.4); tone(140, 90, 0.09, 'sine', 0.014, 0.07); }],   // Жабий язык: a wet flick of the tongue, then a gulp
    elkrage:  [600, () => { tone(150, 98, 0.46, 'sawtooth', 0.016); tone(154, 101, 0.46, 'square', 0.006, 0.02); tone(98, 126, 0.24, 'sawtooth', 0.012, 0.44); hiss(0.4, 0.2, 'lowpass', 500, 0.01, 0.7); }],   // Сохатый: a deep bellow as it lowers its antlers
    elkcharge: [400, () => { for (let i = 0; i < 6; i++) { tone(74, 48, 0.07, 'sine', 0.022, i * 0.085); hiss(i * 0.085, 0.05, 'lowpass', 420, 0.016, 0.7); } }],   // ...the drum of its hooves at the charge
    elkgore:  [120, () => { tone(130, 58, 0.09, 'square', 0.02); hiss(0, 0.06, 'bandpass', 1100, 0.016, 1); tone(420, 260, 0.04, 'triangle', 0.006, 0.02); }],   // ...and the thud of the antlers into one of the crowd
    heronup:  [400, () => { hiss(0, 0.07, 'lowpass', 700, 0.02, 0.7); hiss(0.11, 0.07, 'lowpass', 650, 0.018, 0.7); hiss(0.22, 0.06, 'lowpass', 600, 0.012, 0.7); }],   // Цапля: heavy slow wingbeats as she takes off
    heronaim: [300, () => { tone(260, 190, 0.13, 'sawtooth', 0.008); tone(268, 196, 0.13, 'square', 0.004, 0.01); hiss(0, 0.1, 'bandpass', 900, 0.006, 1.5); }],   // ...a harsh croak as she draws her neck back
    heronjab: [150, () => { hiss(0, 0.06, 'bandpass', 2600, 0.016, 1.2); tone(1100, 1500, 0.025, 'square', 0.004, 0.045); }],   // ...and the swish of the beak, a click at its end
    // Шальной ковёр: it slaps open under them and they hop on; off it goes with a run up a desert scale; the place is set; down with a slap;
    // shot down: threads tear, a fall; riders hitting the sand; it carries the hero off; it comes apart under him
    rugload:  [300, () => { hiss(0, 0.16, 'bandpass', 700, 0.04, 0.9); puff(0.12, 0.03); [0, 1, 2].forEach(i => tone(220 + i * 40, 330 + i * 60, 0.07, 'triangle', 0.018, 0.14 + i * 0.13)); }],
    rugup:    [500, () => { hiss(0, 0.6, 'bandpass', 500, 0.04, 0.7, 0.2); [294, 311, 370, 392, 440, 466].forEach((f, i) => tone(f, f * 1.01, 0.1, 'triangle', 0.016, 0.04 + i * 0.06)); }],
    ruglock:  [400, () => { [466, 440, 370].forEach((f, i) => { tone(f, f * 0.99, 0.12, 'square', 0.009, i * 0.1); tone(f * 0.5, f * 0.5, 0.12, 'triangle', 0.018, i * 0.1); }); }],
    rugland:  [300, () => { puff(0.2, 0.05); tone(130, 60, 0.14, 'sine', 0.045); hiss(0.02, 0.1, 'bandpass', 900, 0.03, 0.9); }],
    rugfall:  [400, () => { for (let i = 0; i < 6; i++) hiss(i * 0.04, 0.03, 'highpass', 2400 - i * 200, 0.016, 1); tone(880, 220, 0.34, 'triangle', 0.024); hiss(0.1, 0.3, 'bandpass', 600, 0.03, 0.8); }],
    rugthud:  [90, () => { tone(170, 70, 0.1, 'sine', 0.04); puff(0.1, 0.03); }],
    rugride:  [600, () => { hiss(0, 1.4, 'bandpass', 620, 0.045, 0.7, 0.3); [294, 370, 440, 587, 740, 880].forEach((f, i) => tone(f, f * 1.005, 0.2, 'triangle', 0.022, i * 0.08)); tone(1175, 1180, 0.4, 'sine', 0.008, 0.5); }],
    rugend:   [500, () => { puff(0.3, 0.05); tone(120, 60, 0.16, 'sine', 0.045); [880, 740, 587].forEach((f, i) => tone(f, f * 0.98, 0.16, 'triangle', 0.012, 0.05 + i * 0.07)); }],
    // Саранча: a dry rattle that thickens and climbs as the heap darkens; the swarm up and whirring past; its bites; pattering down
    // into the rye; a rattle that falls apart when too few are left; a rook's beak snapping one up
    // Гуси: they hiss and set off after him; a pinch; honking, wings beating, they bolt; each foe they run into; they shake themselves, muttering
    goosehiss: [700, () => { hiss(0, 0.5, 'highpass', 3400, 0.03, 0.8, 0.12); hiss(0.16, 0.5, 'highpass', 4200, 0.022, 0.8, 0.14); tone(330, 300, 0.12, 'sawtooth', 0.02, 0.06); tone(392, 340, 0.16, 'sawtooth', 0.022, 0.24); }],
    goosebite: [200, () => { tone(620, 380, 0.06, 'square', 0.02); tone(300, 180, 0.08, 'sawtooth', 0.02, 0.04); }],
    goosescare: [500, () => { [440, 523, 415, 494, 392, 466].forEach((f, i) => { tone(f, f * 0.82, 0.1, 'sawtooth', 0.024, i * 0.12); tone(f * 1.5, f * 1.3, 0.08, 'square', 0.007, i * 0.12 + 0.02); }); for (let i = 0; i < 8; i++) hiss(i * 0.1, 0.06, 'bandpass', 900 + (i % 2) * 300, 0.026, 0.8); }],
    goosehit: [80, () => { puff(0.1, 0.035); tone(210, 90, 0.09, 'triangle', 0.035); tone(480, 330, 0.05, 'sawtooth', 0.01, 0.03); }],
    gooserest: [600, () => { for (let i = 0; i < 4; i++) hiss(i * 0.08, 0.06, 'bandpass', 1300, 0.018, 0.9); [262, 247, 233].forEach((f, i) => tone(f, f * 0.9, 0.09, 'sawtooth', 0.011, 0.36 + i * 0.16)); }],
    locstir:  [600, () => { for (let i = 0; i < 10; i++) { const t = i * 0.12; hiss(t, 0.04, 'highpass', 3000 + i * 200, 0.004 + i * 0.001, 1); tone(1500 + i * 80, 1700 + i * 90, 0.03, 'square', 0.0012 + i * 0.0004, t + 0.02); } }],
    locfly:   [400, () => { hiss(0, 1.1, 'bandpass', 1900, 0.05, 1.6, 0.3); for (let i = 0; i < 16; i++) tone(210 + Math.sin(i * 0.9) * 40 + i * 6, 180 + i * 5, 0.055, 'sawtooth', 0.008 * Math.sin(Math.PI * (i + 1) / 17), i * 0.06); }],
    lochit:   [250, () => { for (let i = 0; i < 5; i++) tone(1500 - i * 160, 500, 0.035, 'square', 0.011, i * 0.03); tone(210, 80, 0.12, 'sawtooth', 0.022); }],
    locland:  [400, () => { for (let i = 0; i < 6; i++) hiss(i * 0.06, 0.05, 'bandpass', 2600 - i * 220, 0.012 - i * 0.0014, 1.2); }],
    locbreak: [400, () => { for (let i = 0; i < 6; i++) tone(2300 - i * 260, 1900 - i * 240, 0.04, 'triangle', 0.009 - i * 0.001, i * 0.08); hiss(0.1, 0.2, 'highpass', 3400, 0.006); }],
    locpeck:  [120, () => { tone(2300, 900, 0.03, 'square', 0.008); hiss(0.02, 0.04, 'highpass', 3600, 0.006); }],
    harvup:   [400, () => { hiss(0, 0.09, 'bandpass', 3200, 0.014, 2.5); hiss(0.12, 0.09, 'bandpass', 3600, 0.014, 2.5); tone(2400, 2600, 0.03, 'square', 0.002, 0.2); }],   // Жница: the whetstone along the blade, twice, and a ring
    harvthrow:[300, () => { [0, 0.18, 0.36, 0.54].forEach((d, i) => hiss(d, 0.09, 'bandpass', 1500 + i * 150, 0.012 - i * 0.002, 1.4)); }],   // ...the sickle whirring away on its loop
    harvcut:  [90, () => { tone(1700, 2300, 0.03, 'square', 0.004); hiss(0, 0.04, 'highpass', 3000, 0.012, 0.7); }],   // ...and a snick as it cuts through a foe
    crowfreeze: [300, () => { tone(330, 255, 0.16, 'sawtooth', 0.007); tone(205, 178, 0.12, 'square', 0.004, 0.05); hiss(0, 0.05, 'highpass', 3000, 0.008); }],   // ...and a wooden creak as it stiffens, seen
    molebite: [250, () => { tone(220, 110, 0.07, 'square', 0.016); puff(0.08, 0.014); tone(900, 500, 0.05, 'triangle', 0.008, 0.02); }],   // ...and the snap of its bite   // ...and the rush of the spring
    jetup:   [450, () => { puff(0.4, 0.02); tone(110, 78, 0.14, 'triangle', 0.018); tone(240, 170, 0.07, 'square', 0.004, 0.32); tone(72, 60, 0.3, 'sawtooth', 0.005, 0.36); }],
    jetfire: [500, () => { scrape(0.9, 0.018); puff(1.1, 0.03); tone(92, 58, 1.0, 'sawtooth', 0.01); tone(180, 120, 0.8, 'triangle', 0.008, 0.05); }],
    jetburn: [250, () => { scrape(0.25, 0.024); tone(1700, 1100, 0.2, 'sawtooth', 0.005); tone(260, 150, 0.12, 'triangle', 0.018); }],
    jetfoe:  [160, () => { scrape(0.08, 0.012); tone(2000, 1500, 0.05, 'square', 0.003); }],
    // Призрачный караван: small brass camel bells far off over the wind; the lead camel's bell as it walks; a bundle thumping
    // into the sand with a jingle; the last one off; the bells fading into the dunes
    caravanup: [1500, () => { puff(1.4, 0.012); [[880, 0], [990, 0.32], [880, 0.55], [1175, 0.9], [990, 1.15]].forEach(([f, d]) => { tone(f, f * 0.996, 0.7, 'sine', 0.012, d); tone(f * 2.76, f * 2.75, 0.25, 'sine', 0.003, d); }); }],
    caravanbell: [700, () => { const f = 880 + Math.random() * 40; tone(f, f * 0.996, 0.55, 'sine', 0.007); tone(f * 2.76, f * 2.75, 0.18, 'sine', 0.002); tone(f * 5.4, f * 5.4, 0.08, 'sine', 0.001); }],
    caravanpack: [90, () => { tone(150, 70, 0.08, 'triangle', 0.02); puff(0.12, 0.012); const f = 1600 + Math.random() * 500; tone(f, f, 0.05, 'triangle', 0.004, 0.05); }],
    caravanfull: [400, () => { [1175, 1397, 1760, 2093].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.01, i * 0.07)); }],
    caravangone: [900, () => { [0, 0.4, 0.9].forEach((d, i) => tone(880, 876, 0.8, 'sine', 0.008 / (i + 1), d)); puff(0.9, 0.008); }],
    // Гоблин-подрывник: a match struck and a fuse catching (a scratch, a hiss), then the thump of the charge set down
    saplit:   [400, () => { scrape(0.06, 0.01); puff(0.35, 0.006); tone(5200, 4800, 0.3, 'sine', 0.0015, 0.05); }],
    sapplant: [250, () => { tone(160, 90, 0.08, 'triangle', 0.02); tone(2600, 2400, 0.04, 'square', 0.003, 0.05); }],
    saptrip:  [200, () => { puff(0.4, 0.012); tone(1800, 3600, 0.2, 'sawtooth', 0.004); tone(5400, 6200, 0.25, 'sine', 0.003, 0.03); }],
    coneup:   [450, () => { for (let i = 0; i < 4; i++) tone(2400 + (i % 2) * 500, 1900, 0.035, 'square', 0.008, i * 0.055); }],
    conethrow:[200, () => { tone(900, 300, 0.12, 'triangle', 0.016); puff(0.1, 0.02); }],
    conebounce:[120, () => { tone(520, 260, 0.06, 'square', 0.02); tone(300, 160, 0.08, 'triangle', 0.025, 0.01); }],
    conerest: [120, () => { tone(420, 220, 0.05, 'square', 0.014); }],
    conehit:  [250, () => { tone(260, 90, 0.14, 'square', 0.035); tone(1400, 500, 0.05, 'square', 0.012, 0.02); }],
    muckland: [200, () => { tone(180, 60, 0.18, 'sawtooth', 0.03); tone(110, 50, 0.25, 'sine', 0.04, 0.02); }],
    mucked:   [300, () => { tone(90, 40, 0.25, 'square', 0.04); }],
    // Глыба стража: rock tearing out of the ground with a grinding groan, a heavy whoosh away, a crash and crumble
    heft:     [500, () => { roar(0.7, 0.05, 0.6); tone(70, 50, 0.7, 'sawtooth', 0.025); tone(240, 120, 0.12, 'square', 0.02, 0.05); tone(200, 90, 0.1, 'square', 0.015, 0.2); }],
    hurl:     [250, () => { roar(0.45, 0.04, 0.2); tone(160, 70, 0.3, 'triangle', 0.03); }],
    boulderland: [200, () => { tone(120, 30, 0.4, 'square', 0.06); tone(70, 25, 0.5, 'sine', 0.07, 0.01); roar(0.35, 0.05, 0.1); tone(900, 300, 0.06, 'square', 0.012, 0.05); tone(700, 250, 0.05, 'square', 0.01, 0.12); }],
    boulderhit: [300, () => { tone(100, 40, 0.3, 'square', 0.05); }],
    hookup:  [400, () => { tone(520, 980, 0.8, 'sine', 0.03); tone(780, 1470, 0.7, 'triangle', 0.012, 0.1); }],   // the lure hums brighter
    hookcast:[200, () => { tone(1500, 300, 0.16, 'sawtooth', 0.025); }],   // the line whips out
    hooked:  [250, () => { tone(200, 70, 0.2, 'square', 0.05); [0, 0.05, 0.1, 0.15, 0.2].forEach(d => tone(900, 700, 0.025, 'square', 0.012, d)); }],   // caught, the reel clicks
    unhook:  [200, () => { tone(1800, 600, 0.08, 'triangle', 0.03); }],   // the line snaps
    heave:   [400, () => { tone(85, 150, 0.7, 'sawtooth', 0.04); tone(64, 110, 0.6, 'square', 0.016, 0.08); }],   // the yeti grunts, lifting the ball
    roll:    [300, () => { tone(75, 48, 0.9, 'triangle', 0.06); tone(120, 60, 0.45, 'square', 0.014, 0.04); }],
    crush:   [90,  () => { tone(170, 55, 0.12, 'square', 0.04); }],
    snowhit: [200, () => { tone(700, 140, 0.2, 'triangle', 0.035); tone(130, 50, 0.22, 'sine', 0.06); }],
    snowburst:[200, () => { tone(600, 160, 0.16, 'triangle', 0.018); }],
    raiseup: [400, () => { tone(110, 220, 0.9, 'sine', 0.045); tone(165, 330, 0.8, 'triangle', 0.02, 0.12); }],   // the priest calls
    faceup:  [500, () => { tone(196, 262, 1.0, 'sine', 0.04); tone(294, 392, 0.9, 'triangle', 0.016, 0.15); }],   // a stone throat clears, rising
    sing:    [800, () => {   // a long, hollow chord, on its own gain so a broken head can choke it
      songBus = ctx.createGain(); songBus.connect(bus);
      [262, 330, 392].forEach((f, i) => tone(f, f * 1.01, 2.4, 'triangle', 0.018, i * 0.04, songBus)); tone(131, 131, 2.4, 'sine', 0.03, 0, songBus);
    }],
    singend: [400, () => { tone(392, 196, 0.5, 'sine', 0.025); }],
    songcut: [200, () => { tone(1200, 300, 0.06, 'square', 0.025); tone(330, 233, 0.35, 'sawtooth', 0.022, 0.02); tone(98, 60, 0.3, 'triangle', 0.04); }],   // stone cracks, the note sours and drops
    songhush:[100, () => { if (songBus) { songBus.gain.setTargetAtTime(0, ctx.currentTime, 0.04); songBus = null; } }],   // no head sings now: the chord dies at once
    crawlcut: [250, () => { tone(1500, 500, 0.05, 'square', 0.02); tone(260, 110, 0.12, 'triangle', 0.03, 0.03); }],   // a plate cracks, the next one stirs
    sentrylit: [700, () => { tone(700, 980, 0.08, 'square', 0.014); tone(980, 1180, 0.1, 'square', 0.012, 0.1); }],   // the watchman's «hm?» as his light falls on you
    hornup:  [400, () => { tone(98, 104, 1.05, 'sawtooth', 0.03); tone(147, 156, 1.0, 'triangle', 0.02, 0.05); tone(196, 208, 0.9, 'square', 0.008, 0.1); }],   // a long, cracked horn call
    horn:    [300, () => { tone(80, 45, 0.4, 'square', 0.04); [0, 0.06, 0.12, 0.2].forEach((d, i) => tone(900 - i * 120, 380, 0.035, 'square', 0.016, d)); }],   // stones shift, the garrison climbs out
    hornstop:[300, () => { tone(200, 70, 0.25, 'sawtooth', 0.03); }],   // the call breaks off
    raise:   [300, () => { [0, 0.04, 0.09, 0.15].forEach((d, i) => tone(950 - i * 140, 420, 0.035, 'square', 0.018, d)); tone(90, 50, 0.25, 'sine', 0.05); }],   // bones rattle up
    crumble: [400, () => { tone(520, 70, 0.45, 'sawtooth', 0.03); [0, 0.05, 0.11, 0.18].forEach(d => tone(1300, 600, 0.03, 'square', 0.014, d)); }],
    lordrise:[500, () => { tone(130, 65, 0.6, 'sawtooth', 0.055); tone(196, 98, 0.5, 'square', 0.03, 0.06); }],
    lordaim: [300, () => { tone(70, 140, 0.8, 'sawtooth', 0.04); }],   // a growl that rises while he aims
    lordrush:[300, () => { tone(900, 120, 0.35, 'sawtooth', 0.035); tone(80, 40, 0.4, 'square', 0.04, 0.02); }],
    dash:    [150, () => { tone(320, 1400, 0.12, 'triangle', 0.035); tone(160, 90, 0.1, 'sine', 0.03, 0.02); }],   // Рывок: a quick whoosh
    dash2:   [150, () => { tone(420, 1800, 0.12, 'triangle', 0.035); tone(200, 110, 0.1, 'sine', 0.03, 0.02); tone(1400, 2100, 0.06, 'sine', 0.012, 0.05); }],   // Ветер в сапогах: the stored dash, a brighter whoosh
    dashback:[400, () => { tone(1320, 1320, 0.09, 'sine', 0.014); tone(1760, 1760, 0.12, 'sine', 0.012, 0.06); }],   // and its soft chime as it comes back
    graze:   [180, () => { tone(2400, 700, 0.09, 'sine', 0.014); tone(1200, 500, 0.07, 'triangle', 0.008, 0.02); }],   // a shot flew just past: a thin whistle falling away
    lordwave:[600, () => { tone(220, 40, 1.1, 'sawtooth', 0.045); tone(330, 60, 0.9, 'triangle', 0.03, 0.1); }],   // the small fry melt away
    lordfade:[400, () => { tone(500, 90, 0.55, 'sine', 0.035); }],
    lordstep:[400, () => { tone(60, 180, 0.3, 'sawtooth', 0.04); tone(700, 300, 0.2, 'triangle', 0.025, 0.05); }],
    lordspin:[400, () => { [660, 880, 990, 1320].forEach((f, i) => tone(f, f * 0.7, 0.4, 'triangle', 0.025, i * 0.12)); }],
    enrage:  [500, () => { tone(110, 55, 0.7, 'sawtooth', 0.06); tone(165, 80, 0.6, 'square', 0.035, 0.08); }],
    finale:  [500, () => { [98, 92, 87, 82].forEach((f, i) => tone(f, f * 0.95, 0.5, 'sawtooth', 0.05, i * 0.22)); tone(41, 82, 2.3, 'sawtooth', 0.025, 0.1); }],   // and a growl rising with him out of the shadow
    victory: [800, () => { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, f, i === 6 ? 0.6 : 0.16, 'square', 0.05, i * 0.11)); }],
    endless: [500, () => { [196, 185, 165, 147].forEach((f, i) => tone(f, f * 0.97, 0.45, 'sawtooth', 0.04, i * 0.16)); tone(73, 55, 1.2, 'sine', 0.06, 0.1); }],
    nightgrow:[500, () => { tone(73, 62, 0.9, 'sine', 0.05); tone(147, 139, 0.6, 'sawtooth', 0.02, 0.05); }],   // Ночь крепнет: a low toll each minute
    lordback:[500, () => { [98, 92, 87, 82].forEach((f, i) => tone(f, f * 0.95, 0.5, 'sawtooth', 0.05, i * 0.22)); tone(41, 82, 2.3, 'sawtooth', 0.025, 0.1); }],
    lordcome:[500, () => { tone(70, 28, 0.7, 'sine', 0.09); tone(150, 55, 0.4, 'sawtooth', 0.04, 0.02); [220, 262, 330].forEach((f, i) => tone(f, f * 0.98, 0.8, 'triangle', 0.025, 0.06 + i * 0.05)); }],   // risen: a thud and a dark chord
    lorddown:[500, () => { tone(400, 40, 0.6, 'square', 0.06); [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.16, 'square', 0.04, 0.3 + i * 0.1)); }],
    dusk:    [500, () => { [330, 262, 196].forEach((f, i) => tone(f, f * 0.98, 0.5, 'triangle', 0.04, i * 0.18)); }],
    revive:  [500, () => { [392, 523, 659, 784].forEach((f, i) => tone(f, f * 1.01, 0.22, 'triangle', 0.06, i * 0.09)); }],
    hammerup:[160, () => tone(170, 420, 0.18, 'triangle', 0.018)],   // the hammer goes up
    hammer:  [150, () => { tone(120, 36, 0.32, 'square', 0.05); tone(70, 30, 0.4, 'sine', 0.08); tone(700, 120, 0.08, 'triangle', 0.02, 0.01); }],   // and comes down
    sickle:  [160, () => { tone(420, 900, 0.1, 'triangle', 0.025); tone(900, 520, 0.12, 'sine', 0.018, 0.09); }],
    bladeswing: [300, () => { tone(520, 1240, 0.16, 'triangle', 0.014); tone(1240, 700, 0.2, 'sine', 0.01, 0.16); }],   // the rune blades fling out and back
    prism:   [300, () => { tone(1760, 2640, 0.05, 'sine', 0.012); tone(880, 1320, 0.3, 'triangle', 0.01, 0.03); tone(2640, 2600, 0.22, 'sine', 0.005, 0.05); }],   // the crystal rings and its beam hums across
    rainbow: [400, () => { [1318, 1568, 1976, 2637].forEach((f, i) => tone(f, f * 1.01, 0.18, 'sine', 0.008, i * 0.05)); tone(660, 990, 0.55, 'triangle', 0.009, 0.04); }],   // a glassy arpeggio round the circle
    sling:   [160, () => { tone(240, 520, 0.12, 'triangle', 0.012); tone(700, 1200, 0.06, 'sine', 0.006, 0.05); }],   // a sling whirls and lets go
    riftcrack:[600, () => { roar(1.6, 0.05, 0.6); [0, 0.2, 0.45, 0.7, 0.9].forEach(d => tone(90 + d * 40, 50, 0.08, 'square', 0.03, d)); }],   // Разлом: the ground rumbles and cracks
    riftopen: [600, () => { roar(1.2, 0.08, 0.15); tone(70, 40, 0.5, 'sawtooth', 0.04); tone(300, 900, 0.35, 'triangle', 0.012, 0.05); }],   // lava wells up with a roar
    rifthit:  [250, () => { tone(600, 200, 0.18, 'sawtooth', 0.03); roar(0.25, 0.04, 0.2); }],   // the lava catches the hero
    riftcool: [600, () => { roar(0.9, 0.025, 0.1); tone(2400, 1200, 0.5, 'sine', 0.004); }],   // it cools with a hiss
    thunderup:   [800, () => { roar(2.4, 0.04, 0.22); [0.3, 0.9, 1.5].forEach(d => tone(55 + d * 10, 38, 0.5, 'sawtooth', 0.018, d)); }],   // Сухая гроза: thunder rolls in the distance
    thunderwarn: [600, () => { roar(1.5, 0.028, 0.3); }],   // and again, nearer
    thunderbolt: [300, () => { scrape(0.16, 0.08); tone(1800, 300, 0.08, 'square', 0.02); roar(1.5, 0.09, 0.04); tone(62, 34, 0.7, 'sawtooth', 0.05, 0.02); puff(0.7, 0.03); }],   // the crack of the bolt, the grass flaring up
    thunderhit:  [250, () => { tone(700, 240, 0.16, 'sawtooth', 0.026); puff(0.28, 0.04); }],   // the flames catch the hero's feet
    thunderout:  [800, () => { scrape(0.9, 0.012); }],   // the last of the fire hisses out
    record:  [800, () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.003, i === 3 ? 0.5 : 0.12, 'square', 0.014, i * 0.09)); tone(262, 262, 0.6, 'triangle', 0.03, 0.27); tone(2093, 2100, 0.4, 'sine', 0.006, 0.3); }],   // Погоня за рекордом: the map's best time is beaten, a short rising fanfare
    markon:  [500, () => { tone(1320, 1980, 0.05, 'square', 0.006); tone(1980, 1960, 0.12, 'sine', 0.01, 0.05); }],   // Знак ловчего: a quick high «tick-ting» as the mark snaps on
    markdown:[200, () => { tone(220, 110, 0.14, 'triangle', 0.05); tone(880, 1320, 0.1, 'sine', 0.016, 0.03); tone(1320, 1760, 0.18, 'sine', 0.012, 0.1); }],   // the marked foe falls: a thump and a rising two-note call
    revenge: [200, () => { tone(180, 60, 0.22, 'sawtooth', 0.04); tone(1400, 500, 0.12, 'square', 0.012, 0.01); tone(90, 45, 0.3, 'sine', 0.05); }],   // Медальон возмездия: a wound strikes back
    bannerup:[600, () => { [0, 0.16, 0.32].forEach((d, i) => tone(110 - i * 8, 55, 0.14, 'sine', 0.06, d)); tone(147, 156, 0.55, 'sawtooth', 0.018, 0.4); }],   // Павший знаменосец: a drum, then a low call
    chime:   [300, () => [[1, 0.55, 0.022], [2.72, 0.35, 0.009], [5.1, 0.2, 0.004]].forEach(([m, d, a]) => tone(1180 * m, 1180 * m * 0.998, d, 'sine', a))],   // Медный колокольчик rings as the hurt holds off
    gust:    [400, () => { tone(180, 620, 0.26, 'triangle', 0.016); tone(620, 300, 0.22, 'sine', 0.008, 0.06); tone(1400, 900, 0.16, 'sine', 0.003, 0.04); }],   // Ветряной оберег: a ring of wind runs out
    blowoff: [90, () => tone(1500, 600, 0.06, 'sine', 0.007)],   // a foe's shot torn apart by it
    captive: [600, () => { tone(880, 1320, 0.12, 'sine', 0.012); tone(1320, 990, 0.16, 'sine', 0.01, 0.14); }],   // Пленный стрелок: a whistle from the edge of the screen
    captivecut:[400, () => { [0, 0.08, 0.16].forEach(d => tone(2400, 1200, 0.05, 'sawtooth', 0.004, d)); }],   // a blade sawing at the rope
    captivefree:[500, () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.014, i * 0.06)); tone(330, 520, 0.12, 'sine', 0.01); }],   // cut free: a bright run up
    allyshot:[160, () => { tone(310, 150, 0.08, 'triangle', 0.012); tone(1900, 1500, 0.04, 'sine', 0.004, 0.01); }],   // his bow: a twang and a hiss
    captivebye:[600, () => { [784, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.12, 'sine', 0.01, i * 0.09)); }],   // a farewell tune as he goes
    captivegone:[600, () => tone(520, 300, 0.25, 'sine', 0.008)],   // he slipped away unhelped
    flailhit:[110, () => { tone(150, 70, 0.09, 'sine', 0.035); tone(520, 300, 0.05, 'square', 0.006); tone(2300, 1900, 0.04, 'triangle', 0.004, 0.01); }],   // Цепной кистень: a heavy iron thump and a clink of spikes
    flailhitr:[110, () => { tone(130, 55, 0.12, 'sine', 0.04); tone(420, 210, 0.08, 'sawtooth', 0.008); tone(1700, 1200, 0.06, 'triangle', 0.005, 0.01); }],   // a raging ball of Цепь возмездия hits deeper
    flailswish:[500, () => { tone(260, 520, 0.16, 'triangle', 0.005); tone(900, 1300, 0.12, 'sine', 0.002, 0.03); }],   // a soft swish each time it comes round
    vinelatch:[140, () => { tone(220, 330, 0.09, 'triangle', 0.016); tone(1400, 900, 0.03, 'square', 0.003, 0.02); }],   // Жадная лоза: a shoot whips out and bites in
    vinesip:[260, () => { tone(180, 120, 0.12, 'sine', 0.02); tone(420, 640, 0.06, 'sine', 0.006, 0.05); }],   // a soft gulp as they drink
    vinesnap:[200, () => { tone(900, 300, 0.07, 'sawtooth', 0.006); tone(160, 90, 0.08, 'triangle', 0.012); }],   // a shoot torn loose
    disc:[180, () => { tone(520, 980, 0.14, 'triangle', 0.012); tone(2600, 3100, 0.1, 'sine', 0.004, 0.02); }],   // Зеркальный диск: flung with a rising whirr and a glassy shimmer
    beego:   [110, () => { tone(210, 260, 0.09, 'sawtooth', 0.004); tone(420, 520, 0.07, 'square', 0.002, 0.01); }],   // Пчелиный рой: a bee darts off with a short buzz
    bsting:  [70, () => { tone(2600, 2100, 0.035, 'triangle', 0.006); tone(900, 700, 0.03, 'sine', 0.003, 0.01); }],   // ... and stings: a tiny sharp tick
    hiveup:  [500, () => { for (let i = 0; i < 4; i++) tone(180 + i * 23, 240 + i * 31, 0.35, 'sawtooth', 0.004, i * 0.03); }],   // Гнев улья: the whole hive rises with an angry swelling hum
    discglance:[90, () => { tone(2900, 2500, 0.07, 'sine', 0.008); tone(4400, 4200, 0.05, 'triangle', 0.003, 0.005); tone(700, 520, 0.04, 'square', 0.003); }],   // a bright ting as it glances off an edge
    flailrage:[400, () => { tone(110, 220, 0.3, 'sawtooth', 0.02); [0, 0.05, 0.1].forEach((d, i) => tone(1800 + i * 300, 1500, 0.05, 'square', 0.004, d)); }],   // a wound sets the chain raging: a growl and its links rattle
    wellopen:[400, () => { tone(240, 70, 0.4, 'sine', 0.035); tone(700, 330, 0.3, 'triangle', 0.007, 0.03); tone(1320, 1250, 0.32, 'sine', 0.004, 0.06); }],   // Сумеречный омут: the ground gives way with a low gulp
    wellburst:[250, () => { tone(150, 40, 0.32, 'sine', 0.06); tone(95, 40, 0.2, 'square', 0.018); tone(1500, 700, 0.12, 'triangle', 0.012, 0.02); tone(2100, 1800, 0.2, 'sine', 0.005, 0.04); }],   // and closes with a thump and a glassy crack
    block:   [80, () => { tone(2600, 2200, 0.05, 'triangle', 0.009); tone(3900, 3600, 0.07, 'sine', 0.004, 0.01); tone(420, 300, 0.04, 'square', 0.006); }],   // a shot shatters on a shieldman's slab of ice: a hard glassy clink
    shieldbreak:[200, () => { tone(1800, 600, 0.18, 'triangle', 0.016); tone(3100, 1400, 0.22, 'sine', 0.007, 0.02); [2900, 3700, 2400, 4200].forEach((f, i) => tone(f, f * 0.94, 0.06, 'triangle', 0.005, 0.05 + i * 0.035)); tone(160, 70, 0.2, 'sine', 0.03); }],   // the slab bursts: a crash and ice tinkling down
    ricochet:[70, () => { tone(1900, 1300, 0.035, 'square', 0.006); tone(700, 520, 0.05, 'triangle', 0.012); }],   // the stone cracks off a foe
    rune:    [500, () => tone(990, 1480, 0.08, 'sine', 0.006)],   // a rune traced on the ground: a faint chime
    idol:    [400, () => { tone(90, 150, 0.22, 'triangle', 0.04); tone(55, 70, 0.3, 'sine', 0.05, 0.04); }],   // a stone idol thuds down and grinds up out of the ground
    idolshot:[140, () => { tone(1100, 500, 0.05, 'square', 0.006); tone(260, 180, 0.04, 'triangle', 0.01); }],   // a dart flicks off the stone
    idolfall:[200, () => { tone(200, 60, 0.18, 'square', 0.02); for (let i = 0; i < 3; i++) tone(900 - i * 200, 400, 0.04, 'triangle', 0.008, 0.05 + i * 0.05); }],   // it cracks and crumbles
    runeburst: [70, () => { tone(240, 55, 0.24, 'square', 0.03); tone(1300, 420, 0.14, 'triangle', 0.016); tone(660, 990, 0.08, 'sine', 0.012, 0.03); }],   // it goes off
    propbreak: [90, () => { tone(900, 300, 0.08, 'square', 0.03); tone(1500, 700, 0.06, 'triangle', 0.025, 0.03); }],
    scroll:  [500, () => { tone(1600, 90, 0.35, 'sawtooth', 0.05); tone(120, 40, 0.5, 'square', 0.05, 0.05); }],
    freeze:  [500, () => { [1760, 1318, 1568, 2093].forEach((f, i) => tone(f, f * 1.02, 0.25, 'sine', 0.035, i * 0.06)); }],
    drum:    [500, () => {   // Боевой барабан: a roll that quickens, a boom and a bright chord
      [0, 0.09, 0.16, 0.22, 0.27, 0.31].forEach((d, i) => { tone(150, 60, 0.09, 'sine', 0.02 + i * 0.004, d); tone(420, 200, 0.03, 'triangle', 0.008, d); });
      tone(110, 40, 0.4, 'sine', 0.05, 0.38); tone(220, 70, 0.22, 'square', 0.016, 0.38);
      [392, 523, 659].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.018, 0.4 + i * 0.03)); }],
    drumend: [500, () => { tone(130, 50, 0.2, 'sine', 0.035); tone(90, 40, 0.3, 'sine', 0.03, 0.18); }],   // and its beat dies away
    // Банка светлячков: the cork pops and a twinkle of high soft notes rises as they fly out; at the end they drift off
    flies:   [400, () => { tone(900, 500, 0.05, 'square', 0.012); [1320, 1568, 1760, 2093, 2349].forEach((f, i) => tone(f, f, 0.16, 'sine', 0.016, 0.05 + i * 0.06)); }],
    // Рябиновый оберег: a wooden knock and three bright berry notes as it is tied on; a berry pops off a turned blow (a crisp
    // snap and a small bell), the last one lower; the rest fade if its time runs out
    // Ржавый ключ: an iron jingle; the cache bursting open (a dull thud of earth, a lid's creak, a spill of coins); a missed one sinking
    key:      [400, () => { [2637, 3136, 2349].forEach((f, i) => tone(f, f * 0.99, 0.07, 'square', 0.006, i * 0.05)); tone(1175, 1170, 0.3, 'triangle', 0.012, 0.12); }],
    cacheopen: [600, () => { tone(90, 50, 0.2, 'sine', 0.05); tone(320, 180, 0.18, 'sawtooth', 0.008, 0.05); [1568, 1976, 2349, 2093, 2637].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.012, 0.18 + i * 0.05)); }],
    cachelost: [600, () => { puff(0.4, 0.03); tone(260, 110, 0.4, 'sine', 0.012); }],
    ward:     [400, () => { tone(220, 160, 0.08, 'triangle', 0.05); [988, 1319, 1568].forEach((f, i) => tone(f, f, 0.18, 'sine', 0.02, 0.06 + i * 0.07)); }],
    wardblock:[120, () => { tone(1800, 600, 0.05, 'square', 0.02); tone(2637, 2637, 0.22, 'sine', 0.018, 0.02); }],
    wardgone: [200, () => { tone(1600, 500, 0.06, 'square', 0.022); tone(1760, 880, 0.35, 'sine', 0.018, 0.03); }],
    wardend:  [500, () => { tone(1319, 988, 0.3, 'sine', 0.01); tone(988, 740, 0.35, 'sine', 0.008, 0.12); }],
    // Морок: the seal pops and a wavering glassy chord swims up as the double stands; when it bursts, a soft pop and the
    // chord slides down, smeared
    mirage:   [400, () => { tone(820, 420, 0.06, 'square', 0.012); [622, 740, 932, 1245].forEach((f, i) => { tone(f, f * 1.02, 0.4, 'sine', 0.014, 0.05 + i * 0.07); tone(f * 1.007, f * 0.99, 0.4, 'triangle', 0.007, 0.06 + i * 0.07); }); }],
    // Свет фонарей: a lantern lights somewhere near: a soft two-note chime, like a wick catching
    lampup:   [800, () => { tone(1319, 1319, 0.25, 'sine', 0.009); tone(1976, 1976, 0.3, 'sine', 0.007, 0.09); tone(660, 680, 0.2, 'triangle', 0.004, 0.02); }],
    // Летучая ступа: old wood creaks, a gust swells and a crooked little tune hops up as it leaves the ground; the same hop alone
    // for a fresh one in the air; the time running out (two knocks on the tub, a whistle starting to fall); the crash: a deep
    // thud, staves clattering apart and a last cackle of witch-fire
    mortarup: [400, () => { tone(190, 130, 0.14, 'sawtooth', 0.016); tone(150, 240, 0.16, 'sawtooth', 0.012, 0.1); roar(0.7, 0.05, 0.6); [392, 466, 587, 740, 932].forEach((f, i) => tone(f, f * 1.03, 0.13, 'triangle', 0.02, 0.12 + i * 0.075)); tone(220, 700, 0.6, 'sine', 0.018, 0.1); }],
    mortarmore: [300, () => { [587, 740, 932].forEach((f, i) => tone(f, f * 1.03, 0.12, 'triangle', 0.018, i * 0.07)); roar(0.3, 0.03, 0.5); }],
    mortarwarn: [600, () => { tone(240, 170, 0.07, 'square', 0.022); tone(240, 170, 0.07, 'square', 0.022, 0.16); tone(1480, 620, 1.5, 'sine', 0.012, 0.3); tone(1492, 612, 1.5, 'triangle', 0.005, 0.3); }],
    mortarland: [400, () => { tone(120, 30, 0.5, 'sine', 0.11); tone(260, 55, 0.18, 'square', 0.035); roar(0.45, 0.07, 0.05); [0.05, 0.11, 0.16, 0.24, 0.33].forEach((d, i) => tone(520 - i * 60, 240 - i * 20, 0.05, 'square', 0.018 - i * 0.002, d)); [932, 740, 988].forEach((f, i) => tone(f, f * 0.94, 0.12, 'triangle', 0.012, 0.2 + i * 0.08)); }],
    // Потешные огни: the bundle in his hands (three bright notes and a rustle); more of them; one stuck in the ground; the cord
    // catches and spits; a rocket whistles up; the bursts, a dull one, one that crackles, one that rings; the crowd's «о-о-о»;
    // sparks on the heads; the Firebird comes with a chord like bells and goes with it falling away
    // Сапоги-скороходы: two stamps and a fifth when they are on; a swish with a creak of leather at each step; the landing, a stamp with a note of
    // the scale that climbs as the row grows; bare ground, only a thud; the seven-league leap, a long rise, and its landing, a drum with all the
    // notes at once; off his feet they slip with a squeak and patter on, and are gone with a tinkle
    lgon: [400, () => { [0, 0.13].forEach(d => { tone(120, 60, 0.12, 'sine', 0.09, d); hiss(d, 0.05, 'lowpass', 900, 0.05, 0.8); }); [392, 587, 784].forEach((f, i) => tone(f, f * 1.002, 0.22, 'triangle', 0.034, 0.26 + i * 0.07)); }],
    lgmore: [300, () => { [587, 784, 1175].forEach((f, i) => tone(f, f, 0.13, 'triangle', 0.024, i * 0.06)); }],
    lgjump: [90, () => { hiss(0, 0.16, 'bandpass', 900, 0.034, 0.9); tone(210, 420, 0.14, 'triangle', 0.018); }],
    lgleap: [300, () => { hiss(0, 0.5, 'bandpass', 700, 0.05, 0.8, 0.06); tone(196, 880, 0.55, 'triangle', 0.032); tone(392, 1760, 0.5, 'sine', 0.012, 0.04); }],
    lgstep0: [80, () => { tone(130, 55, 0.13, 'sine', 0.1); hiss(0, 0.06, 'lowpass', 1200, 0.05, 0.8); tone(392, 392, 0.12, 'triangle', 0.02, 0.01); }],
    lgstep1: [80, () => { tone(130, 55, 0.13, 'sine', 0.1); hiss(0, 0.06, 'lowpass', 1200, 0.05, 0.8); tone(440, 440, 0.12, 'triangle', 0.021, 0.01); }],
    lgstep2: [80, () => { tone(132, 55, 0.13, 'sine', 0.1); hiss(0, 0.06, 'lowpass', 1250, 0.05, 0.8); tone(494, 494, 0.12, 'triangle', 0.022, 0.01); }],
    lgstep3: [80, () => { tone(134, 54, 0.14, 'sine', 0.105); hiss(0, 0.06, 'lowpass', 1300, 0.052, 0.8); tone(587, 587, 0.13, 'triangle', 0.023, 0.01); }],
    lgstep4: [80, () => { tone(136, 54, 0.14, 'sine', 0.11); hiss(0, 0.07, 'lowpass', 1350, 0.054, 0.8); tone(659, 659, 0.13, 'triangle', 0.024, 0.01); }],
    lgstep5: [80, () => { tone(140, 52, 0.15, 'sine', 0.115); hiss(0, 0.07, 'lowpass', 1400, 0.056, 0.8); tone(784, 784, 0.16, 'triangle', 0.026, 0.01); tone(1175, 1175, 0.1, 'sine', 0.01, 0.05); }],
    lgmiss: [80, () => { tone(95, 50, 0.12, 'sine', 0.07); hiss(0, 0.09, 'lowpass', 500, 0.04, 0.8); }],
    lgseven: [400, () => { tone(90, 32, 0.5, 'sine', 0.2); hiss(0, 0.35, 'lowpass', 700, 0.12, 0.7); [392, 494, 587, 784, 988].forEach((f, i) => tone(f, f * 0.998, 0.5, 'triangle', 0.026, 0.02 + i * 0.03)); }],
    lgwarn: [500, () => { [0, 0.12].forEach(d => tone(784, 740, 0.08, 'triangle', 0.024, d)); }],
    lgoff: [300, () => { tone(520, 980, 0.12, 'sine', 0.03); hiss(0, 0.1, 'bandpass', 1600, 0.03, 1.2); [0.16, 0.25].forEach(d => { tone(150, 80, 0.07, 'sine', 0.06, d); hiss(d, 0.03, 'lowpass', 1500, 0.03, 0.8); }); }],
    lgsolo: [80, () => { [0, 0.07].forEach(d => { tone(150, 70, 0.09, 'sine', 0.07, d); hiss(d, 0.04, 'lowpass', 1300, 0.036, 0.8); }); }],
    lgend: [300, () => { [1568, 1319, 1047, 784].forEach((f, i) => tone(f, f * 0.996, 0.12, 'sine', 0.018, i * 0.06)); hiss(0, 0.2, 'highpass', 5000, 0.012, 0.8); }],
    // Горшочек каши: it lands and starts to simmer; bubbles; done; the lid rattles; «не вари!» and the slurp back in; the burst, raw and done; a bowl, a raw one; his strength is gone; run over.
    // Репка: a seed pushed into the earth and a creak as it swells; each new hand a step up the scale, the pulls in turn; six of them: a chord; his
    // tug in vain; the grip, the pop, they go down one after another, the thud, a cheer for a full row; they manage it themselves; it withers; a crunch
    // Мухобойка: out of the lantern, a buzz and a whistle of something big coming down after it; the time again; the fly going round (0-2), making for a foe's head, for his own; it has sat down on a foe, on him, a drum roll; the swatter falls; splat on the crowd (0-2), a
    // great one where he stood, past everybody, on himself; how many were under it, higher and higher (0-7); on a guardian; a pancake pops up; the fly sniggers; not long now; it has sat down on the swatter; which breaks, and off it flies
    muhtake:    [500, () => { for (let i = 0; i < 9; i++) tone(176 + i * 9 + i % 2 * 26, 190 + i * 9, 0.07, 'sawtooth', 0.016, i * 0.055); tone(1400, 260, 0.42, 'sine', 0.035, 0.16); hiss(0.16, 0.42, 'bandpass', 2200, 0.07, 1.1, 0.35); [392, 523, 659].forEach((f, i) => tone(f, f * 0.997, 0.16, 'triangle', 0.04, 0.5 + i * 0.07)); }],
    muhmore:    [300, () => { for (let i = 0; i < 5; i++) tone(210 + i * 14 + i % 2 * 24, 230 + i * 14, 0.06, 'sawtooth', 0.014, i * 0.05); [523, 659, 784].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.034, 0.1 + i * 0.06)); }],
    muhbuzz0:   [120, () => { for (let i = 0; i < 6; i++) tone(182 + i % 2 * 22, 190 - i * 2, 0.065, 'sawtooth', 0.0085, i * 0.058); }],
    muhbuzz1:   [120, () => { for (let i = 0; i < 6; i++) tone(204 + i % 2 * 24, 196 + i * 4, 0.065, 'sawtooth', 0.0085, i * 0.058); }],
    muhbuzz2:   [120, () => { for (let i = 0; i < 6; i++) tone(168 + i % 2 * 20, 186 - i * 3, 0.065, 'sawtooth', 0.0085, i * 0.058); }],
    muhgo:      [120, () => { tone(200, 330, 0.26, 'sawtooth', 0.014); tone(212, 350, 0.26, 'sawtooth', 0.009, 0.01); }],
    muhme:      [120, () => { tone(220, 420, 0.28, 'sawtooth', 0.018); tone(233, 445, 0.28, 'sawtooth', 0.011, 0.01); tone(880, 740, 0.12, 'triangle', 0.02, 0.2); }],
    muhsit:     [90, () => { tone(330, 210, 0.05, 'sawtooth', 0.014); [0.08, 0.15, 0.22].forEach((d, i) => tone(1500 + i % 2 * 180, 1400, 0.025, 'triangle', 0.018, d)); }],
    muhsat:     [200, () => { tone(420, 240, 0.06, 'sawtooth', 0.018); for (let i = 0; i < 13; i++) { const d = 0.06 + i * 0.06; tone(150 + i * 5, 120 + i * 5, 0.045, 'sine', 0.026 + i * 0.004, d); hiss(d, 0.03, 'bandpass', 1500 + i * 60, 0.012 + i * 0.003, 1.2); } }],
    muhfall:    [90, () => { hiss(0, 0.17, 'bandpass', 700, 0.1, 0.9, 3.2); tone(900, 320, 0.15, 'sine', 0.022); }],
    muhslap0:   [90, () => { hiss(0, 0.035, 'highpass', 1500, 0.24, 0.7); hiss(0.01, 0.13, 'bandpass', 900, 0.16, 0.8, 0.5); tone(190, 52, 0.14, 'sine', 0.19); hiss(0.1, 0.05, 'highpass', 2600, 0.04, 0.9); }],
    muhslap1:   [90, () => { hiss(0, 0.035, 'highpass', 1700, 0.24, 0.7); hiss(0.01, 0.12, 'bandpass', 1050, 0.16, 0.8, 0.5); tone(212, 58, 0.13, 'sine', 0.19); hiss(0.11, 0.05, 'highpass', 2900, 0.04, 0.9); }],
    muhslap2:   [90, () => { hiss(0, 0.035, 'highpass', 1350, 0.24, 0.7); hiss(0.01, 0.14, 'bandpass', 790, 0.16, 0.8, 0.5); tone(172, 47, 0.15, 'sine', 0.19); hiss(0.1, 0.05, 'highpass', 2300, 0.04, 0.9); }],
    muhbig:     [150, () => { hiss(0, 0.05, 'highpass', 1200, 0.3, 0.7); hiss(0.01, 0.26, 'bandpass', 620, 0.22, 0.7, 0.4); tone(150, 34, 0.32, 'sine', 0.27); tone(300, 90, 0.1, 'triangle', 0.1); [0.13, 0.21].forEach((d, i) => hiss(d, 0.07, 'bandpass', 1500 + i * 500, 0.06 - i * 0.02, 0.9)); }],
    muhmiss:    [120, () => { hiss(0, 0.04, 'highpass', 1500, 0.14, 0.7); tone(140, 60, 0.12, 'sine', 0.13); tone(520, 390, 0.12, 'triangle', 0.026, 0.12); tone(390, 290, 0.16, 'triangle', 0.026, 0.24); }],
    muhown:     [200, () => { tone(260, 70, 0.22, 'sine', 0.16); tone(700, 180, 0.34, 'triangle', 0.045, 0.04); for (let i = 0; i < 4; i++) tone(1568 - i * 130, 1560 - i * 130, 0.09, 'sine', 0.022, 0.2 + i * 0.09); }],
    muhrow0:    [70, () => { tone(523, 523, 0.13, 'triangle', 0.045, 0.06); tone(1046, 1046, 0.1, 'sine', 0.016, 0.07); hiss(0.06, 0.02, 'highpass', 3000, 0.03, 1); }],
    muhrow1:    [70, () => { tone(587, 587, 0.13, 'triangle', 0.045, 0.06); tone(1174, 1174, 0.1, 'sine', 0.016, 0.07); hiss(0.06, 0.02, 'highpass', 3000, 0.03, 1); }],
    muhrow2:    [70, () => { tone(659, 659, 0.13, 'triangle', 0.045, 0.06); tone(1318, 1318, 0.1, 'sine', 0.016, 0.07); hiss(0.06, 0.02, 'highpass', 3000, 0.03, 1); }],
    muhrow3:    [70, () => { tone(784, 784, 0.13, 'triangle', 0.045, 0.06); tone(1568, 1568, 0.1, 'sine', 0.016, 0.07); hiss(0.06, 0.02, 'highpass', 3000, 0.03, 1); }],
    muhrow4:    [70, () => { tone(880, 880, 0.13, 'triangle', 0.045, 0.06); tone(1760, 1760, 0.1, 'sine', 0.016, 0.07); hiss(0.06, 0.02, 'highpass', 3000, 0.03, 1); }],
    muhrow5:    [70, () => { tone(988, 988, 0.13, 'triangle', 0.045, 0.06); tone(1976, 1976, 0.1, 'sine', 0.016, 0.07); hiss(0.06, 0.02, 'highpass', 3000, 0.03, 1); }],
    muhrow6:    [70, () => { tone(1175, 1175, 0.13, 'triangle', 0.045, 0.06); tone(2350, 2350, 0.1, 'sine', 0.016, 0.07); hiss(0.06, 0.02, 'highpass', 3000, 0.03, 1); }],
    muhrow7:    [70, () => { tone(1319, 1319, 0.13, 'triangle', 0.045, 0.06); tone(2638, 2638, 0.1, 'sine', 0.016, 0.07); hiss(0.06, 0.02, 'highpass', 3000, 0.03, 1); }],
    muhboss:    [200, () => { tone(98, 62, 0.4, 'sine', 0.16); tone(147, 139, 0.3, 'sawtooth', 0.02, 0.03); hiss(0.02, 0.2, 'lowpass', 500, 0.1, 0.8); }],
    muhpop:     [45, () => { tone(190, 620, 0.09, 'sine', 0.045); hiss(0.07, 0.03, 'bandpass', 1900, 0.05, 1.4); }],
    muhhe:      [300, () => { for (let i = 0; i < 4; i++) tone(560 - i * 34 + i % 2 * 40, 470 - i * 34, 0.05, 'sawtooth', 0.013, i * 0.075); }],
    muhwarn:    [400, () => { [330, 294, 262].forEach((f, i) => { tone(f, f * 0.98, 0.12, 'triangle', 0.032, i * 0.12); tone(f * 0.5, f * 0.5, 0.1, 'sawtooth', 0.008, i * 0.12); }); }],
    muhaim:     [500, () => { tone(300, 190, 0.07, 'sawtooth', 0.016); for (let i = 0; i < 11; i++) tone(220 + i * 17, 224 + i * 17, 0.05, 'triangle', 0.03, 0.2 + i * 0.07); tone(660, 990, 0.16, 'triangle', 0.024, 0.9); }],
    muhbreak:   [500, () => { hiss(0, 0.05, 'highpass', 1500, 0.24, 0.7); tone(210, 60, 0.16, 'sine', 0.18); [0.05, 0.1, 0.17, 0.25].forEach((d, i) => { hiss(d, 0.05, 'bandpass', 1300 + i * 420, 0.11 - i * 0.018, 1.7); tone(420 - i * 60, 250 - i * 30, 0.05, 'triangle', 0.05, d); }); for (let i = 0; i < 6; i++) tone(620 - i * 30 + i % 2 * 50, 520 - i * 24, 0.055, 'sawtooth', 0.016, 0.36 + i * 0.08); [1319, 1568].forEach((f, i) => tone(f, f, 0.14, 'sine', 0.022, 0.3 + i * 0.07)); }],
    // Емелина печь: bricks grind up out of the ground, a strum of balalaika; off it goes, the logs rumble; more firewood; over a foe and another (0-2), against a guardian; red-hot, the fire roars; the pike leaps, splash and chime; the pails set off; their
    // steps; a splash; the axe takes wing, chops, comes back; the sledge with its bells, and into the crowd; the fire is going out; it draws breath and sneezes; a bite of a loaf
    emltake:    [500, () => { hiss(0, 0.5, 'lowpass', 420, 0.16, 0.8, 1.6); for (let i = 0; i < 6; i++) { tone(96 + i * 12, 70, 0.07, 'sine', 0.09, i * 0.08); hiss(i * 0.08, 0.04, 'bandpass', 900 + i % 3 * 260, 0.06, 1.6); } [330, 440, 554, 659].forEach((f, i) => tone(f, f * 0.997, 0.3, 'triangle', 0.036, 0.46 + i * 0.028)); }],
    emlgo:      [500, () => { [440, 440, 554, 659].forEach((f, i) => tone(f, f * 0.996, 0.16, 'triangle', 0.034, i * 0.09)); [0, 0.11, 0.2, 0.28, 0.35].forEach((d, i) => { tone(112 + i * 6, 74, 0.08, 'sine', 0.1, d); hiss(d, 0.05, 'lowpass', 700, 0.07, 0.9); }); }],
    emlmore:    [300, () => { [0, 0.07, 0.13].forEach((d, i) => { tone(420 - i * 50, 260, 0.05, 'triangle', 0.05, d); hiss(d, 0.03, 'bandpass', 1500, 0.06, 2); }); hiss(0.12, 0.5, 'bandpass', 700, 0.09, 0.7, 2.4); }],
    emlhit0:    [45, () => { tone(150, 52, 0.11, 'sine', 0.13); hiss(0, 0.06, 'lowpass', 900, 0.1, 0.9); tone(520, 300, 0.07, 'square', 0.012, 0.02); }],
    emlhit1:    [45, () => { tone(166, 58, 0.11, 'sine', 0.13); hiss(0, 0.06, 'lowpass', 1050, 0.1, 0.9); tone(610, 350, 0.07, 'square', 0.012, 0.02); }],
    emlhit2:    [45, () => { tone(138, 48, 0.12, 'sine', 0.13); hiss(0, 0.06, 'lowpass', 800, 0.1, 0.9); tone(460, 250, 0.08, 'square', 0.012, 0.02); }],
    emlbump:    [250, () => { tone(104, 36, 0.3, 'sine', 0.2); hiss(0, 0.16, 'lowpass', 600, 0.16, 0.8); [0.05, 0.12, 0.2].forEach((d, i) => { hiss(d, 0.04, 'bandpass', 1300 + i * 400, 0.06, 1.8); tone(300 - i * 40, 220 - i * 30, 0.05, 'triangle', 0.03, d); }); }],
    emlhot:     [700, () => { hiss(0, 0.9, 'bandpass', 380, 0.17, 0.7, 2.6); hiss(0.1, 0.7, 'lowpass', 260, 0.14, 0.7, 1.8); [440, 554, 659, 880].forEach((f, i) => tone(f, f * 1.006, 0.3, 'triangle', 0.032, 0.05 + i * 0.07)); for (let i = 0; i < 7; i++) hiss(0.12 + i * 0.09, 0.02, 'highpass', 3600, 0.05, 1); }],
    emlwish:    [400, () => { hiss(0, 0.05, 'highpass', 2200, 0.08, 0.9); hiss(0.02, 0.28, 'bandpass', 900, 0.11, 0.8, 2); tone(260, 760, 0.16, 'sine', 0.05); [1047, 1319, 1568, 2093].forEach((f, i) => { tone(f, f, 0.3, 'sine', 0.026, 0.14 + i * 0.06); tone(f * 2.01, f * 2, 0.16, 'sine', 0.008, 0.14 + i * 0.06); }); hiss(0.66, 0.16, 'lowpass', 1100, 0.1, 0.9); }],
    emlpails:   [400, () => { [0, 0.1, 0.2, 0.3].forEach((d, i) => { tone(262 + i % 2 * 68, 200, 0.06, 'triangle', 0.06, d); hiss(d + 0.02, 0.07, 'bandpass', 1500 + i * 200, 0.05, 1.2, 1.6); }); [523, 659, 784].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.028, 0.36 + i * 0.06)); }],
    emlpail:    [90, () => { tone(250, 170, 0.05, 'triangle', 0.028); hiss(0.01, 0.06, 'bandpass', 1700, 0.022, 1.4, 1.5); }],
    emlsplash:  [90, () => { hiss(0, 0.2, 'bandpass', 1300, 0.08, 0.8, 0.5); tone(420, 900, 0.07, 'sine', 0.022, 0.02); tone(560, 1150, 0.06, 'sine', 0.016, 0.08); }],
    emlaxe:     [300, () => { for (let i = 0; i < 5; i++) hiss(i * 0.075, 0.06, 'bandpass', 800 + i * 220, 0.07, 1.6, 1.5); tone(1245, 1240, 0.3, 'sine', 0.018, 0.02); }],
    emlchop:    [70, () => { hiss(0, 0.03, 'highpass', 2600, 0.12, 0.9); tone(300, 130, 0.07, 'triangle', 0.11); hiss(0.02, 0.1, 'bandpass', 1000, 0.1, 1.1); [0.09, 0.14].forEach((d) => tone(480, 340, 0.04, 'triangle', 0.03, d)); }],
    emlback:    [200, () => { tone(190, 120, 0.06, 'sine', 0.07); tone(740, 738, 0.12, 'triangle', 0.02, 0.02); }],
    emlsled:    [500, () => { for (let i = 0; i < 10; i++) { const d = i * 0.062; tone(2637 + i % 3 * 240, 2600 + i % 3 * 240, 0.07, 'sine', 0.02, d); tone(3951 + i % 2 * 200, 3900, 0.04, 'sine', 0.008, d); } hiss(0, 0.66, 'bandpass', 2400, 0.06, 0.8, 0.5); [392, 523, 659].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.03, i * 0.07)); }],
    emlrun:     [70, () => { tone(190, 64, 0.1, 'sine', 0.11); hiss(0, 0.05, 'bandpass', 1200, 0.08, 1); tone(2793, 2760, 0.06, 'sine', 0.014, 0.02); }],
    emlwarn:    [400, () => { [659, 523, 440].forEach((f, i) => tone(f, f * 0.985, 0.13, 'triangle', 0.032, i * 0.12)); hiss(0, 0.4, 'bandpass', 900, 0.04, 0.8, 0.4); }],
    emlend:     [700, () => { hiss(0, 0.2, 'bandpass', 700, 0.07, 0.9, 2.6); tone(300, 640, 0.18, 'sawtooth', 0.014); hiss(0.22, 0.09, 'highpass', 2000, 0.2, 0.7); hiss(0.22, 0.6, 'lowpass', 900, 0.24, 0.8, 0.3); tone(170, 46, 0.34, 'sine', 0.2, 0.22); tone(640, 180, 0.2, 'sawtooth', 0.03, 0.22); [523, 659, 784].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.026, 0.52 + i * 0.07)); }],
    emleat:     [120, () => { [0, 0.09, 0.18].forEach((d, i) => { hiss(d, 0.05, 'bandpass', 1900 - i * 300, 0.07, 1.4); tone(240, 180, 0.04, 'triangle', 0.02, d); }); tone(659, 784, 0.14, 'sine', 0.028, 0.2); }],
    // Кощеев ларец: chains run out over a low bell; it hits the ground; the lock bursts, a green shiver; the hare's leaps (0-2); a death goes over to the needle; the hare bursts, the duck is up, quacking; the egg drops,
    // whistling down; it is in his hands, and the needle creaks as he bends it; smashed; the hare digs itself in; the deaths go home; the needle snaps, a groan under it; one after another they fall (0-2)
    kostake:    [500, () => { for (let i = 0; i < 9; i++) { hiss(i * 0.034, 0.03, 'bandpass', 2600 + i % 3 * 500, 0.045, 3); tone(1500 - i * 70, 1380 - i * 70, 0.03, 'square', 0.006, i * 0.034); } tone(73, 71, 0.9, 'sine', 0.12, 0.05); tone(147, 145, 0.7, 'triangle', 0.03, 0.05); tone(174, 172, 0.7, 'triangle', 0.018, 0.05); }],
    kosland:    [300, () => { tone(120, 42, 0.22, 'sine', 0.2); hiss(0, 0.14, 'lowpass', 700, 0.16, 0.8); hiss(0.02, 0.08, 'bandpass', 2300, 0.05, 2); [0.2, 0.3, 0.38, 0.45].forEach((d) => { tone(210, 160, 0.04, 'square', 0.014, d); hiss(d, 0.03, 'bandpass', 1500, 0.05, 2); }); }],
    kosopen:    [400, () => { hiss(0, 0.05, 'highpass', 2600, 0.08, 0.9); tone(900, 300, 0.07, 'square', 0.02); [392, 466, 587, 784].forEach((f, i) => tone(f, f * 1.01, 0.34, 'sine', 0.03, 0.04 + i * 0.05)); hiss(0.05, 0.5, 'bandpass', 1800, 0.04, 1.2, 2); }],
    koshop0:    [90, () => { tone(300, 620, 0.09, 'sine', 0.05); hiss(0, 0.04, 'bandpass', 1300, 0.04, 1); }],
    koshop1:    [90, () => { tone(340, 700, 0.09, 'sine', 0.05); hiss(0, 0.04, 'bandpass', 1500, 0.04, 1); }],
    koshop2:    [90, () => { tone(270, 560, 0.09, 'sine', 0.05); hiss(0, 0.04, 'bandpass', 1100, 0.04, 1); }],
    kosmark:    [80, () => { tone(1318, 1310, 0.16, 'sine', 0.02); tone(1865, 1850, 0.12, 'sine', 0.012, 0.02); hiss(0, 0.1, 'highpass', 5200, 0.012, 1); }],
    kosduck:    [400, () => { hiss(0, 0.1, 'bandpass', 1200, 0.1, 0.8); [0.02, 0.2, 0.33].forEach((d, i) => { tone(340 - i * 16, 236, 0.1, 'sawtooth', 0.04, d); tone(680 - i * 30, 470, 0.09, 'square', 0.012, d); }); for (let i = 0; i < 6; i++) hiss(0.05 + i * 0.075, 0.05, 'bandpass', 700, 0.05, 1); }],
    kosegg:     [400, () => { tone(300, 210, 0.09, 'sawtooth', 0.036); tone(1760, 520, 1.15, 'sine', 0.028, 0.08); tone(1772, 524, 1.15, 'sine', 0.012, 0.1); }],
    koscatch:   [400, () => { tone(180, 90, 0.08, 'sine', 0.12); [659, 880, 1318].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.034, 0.02 + i * 0.05)); for (let i = 0; i < 7; i++) tone(420 + i * 60, 470 + i * 66, 0.05, 'sawtooth', 0.008 + i * 0.002, 0.28 + i * 0.068); tone(196, 392, 0.5, 'sine', 0.04, 0.28); }],
    kossplat:   [400, () => { hiss(0, 0.05, 'highpass', 3000, 0.07, 0.9); hiss(0.02, 0.2, 'lowpass', 620, 0.14, 0.9); tone(260, 90, 0.18, 'sine', 0.08); [0.12, 0.2].forEach((d) => tone(2093, 2070, 0.12, 'sine', 0.018, d)); }],
    kosdug:     [500, () => { for (let i = 0; i < 6; i++) hiss(i * 0.06, 0.05, 'lowpass', 900 - i * 80, 0.09, 0.8); [523, 466, 392, 311].forEach((f, i) => tone(f, f * 0.98, 0.2, 'triangle', 0.028, 0.1 + i * 0.11)); }],
    kosfade:    [500, () => { [784, 659, 523, 392].forEach((f, i) => tone(f, f * 0.97, 0.3, 'sine', 0.026, i * 0.1)); hiss(0, 0.6, 'bandpass', 2000, 0.03, 0.8, 0.4); }],
    kossnap:    [500, () => { hiss(0, 0.03, 'highpass', 4000, 0.2, 0.8); tone(2600, 700, 0.05, 'square', 0.05); tone(3520, 3480, 0.5, 'sine', 0.024, 0.01); tone(92, 38, 0.9, 'sine', 0.2, 0.02); tone(210, 70, 0.8, 'sawtooth', 0.045, 0.04); tone(198, 66, 0.8, 'sawtooth', 0.035, 0.06); hiss(0.04, 0.8, 'lowpass', 500, 0.12, 0.7, 0.5); }],
    kosrip0:    [40, () => { tone(880, 220, 0.12, 'triangle', 0.04); hiss(0, 0.07, 'bandpass', 2600, 0.04, 1); }],
    kosrip1:    [40, () => { tone(988, 247, 0.12, 'triangle', 0.04); hiss(0, 0.07, 'bandpass', 3000, 0.04, 1); }],
    kosrip2:    [40, () => { tone(740, 185, 0.12, 'triangle', 0.04); hiss(0, 0.07, 'bandpass', 2200, 0.04, 1); }],
    // Тридцать три богатыря: the sea roars out of the lantern; each rank that steps ashore, higher; a spear home (0-2); a shot on a shield; a man gone to foam; ten men left; the shields lock; off they march again; the old man calls; the wave, whom it takes, the surf; nobody left
    btrtake:    [500, () => { hiss(0, 0.9, 'lowpass', 500, 0.16, 0.7, 2.4); hiss(0.18, 0.7, 'bandpass', 1500, 0.07, 0.8, 0.5); tone(70, 46, 0.6, 'sine', 0.16); [294, 440, 587, 880].forEach((f, i) => { tone(f, f, 0.26, 'triangle', 0.034, 0.3 + i * 0.1); tone(f / 2, f / 2, 0.24, 'square', 0.008, 0.3 + i * 0.1); }); }],
    btrrow:     [90, () => { hiss(0, 0.16, 'bandpass', 1900, 0.05, 0.8, 0.6); [0.02, 0.07].forEach((d) => { tone(150, 74, 0.07, 'sine', 0.07, d); hiss(d, 0.04, 'bandpass', 3200, 0.035, 1.4); }); tone(587, 587, 0.1, 'triangle', 0.018, 0.04); }],
    btrstab0:   [60, () => { hiss(0, 0.05, 'highpass', 3000, 0.035, 0.8); tone(420, 170, 0.06, 'triangle', 0.04); }],
    btrstab1:   [60, () => { hiss(0, 0.05, 'highpass', 3500, 0.033, 0.8); tone(480, 190, 0.06, 'triangle', 0.038); }],
    btrstab2:   [60, () => { hiss(0, 0.06, 'highpass', 2600, 0.036, 0.8); tone(360, 150, 0.07, 'triangle', 0.042); }],
    btrblock:   [70, () => { tone(1180, 1160, 0.1, 'triangle', 0.03); tone(1770, 1740, 0.07, 'sine', 0.014); hiss(0, 0.04, 'bandpass', 2800, 0.06, 1.2); }],
    btrfall:    [120, () => { hiss(0, 0.32, 'bandpass', 2400, 0.05, 0.7, 0.35); tone(520, 190, 0.22, 'sine', 0.03); [0.06, 0.12, 0.19].forEach((d, i) => tone(900 + i * 240, 1300 + i * 260, 0.04, 'sine', 0.014, d)); }],
    btrfew:     [900, () => { [440, 349, 294].forEach((f, i) => { tone(f, f, 0.2, 'triangle', 0.036, i * 0.14); tone(f / 2, f / 2, 0.2, 'square', 0.008, i * 0.14); }); }],
    btrring:    [350, () => { [0, 0.045, 0.085, 0.13].forEach((d, i) => { hiss(d, 0.06, 'bandpass', 1700 + i * 260, 0.09, 1.1); tone(240 - i * 14, 110, 0.08, 'triangle', 0.05, d); }); tone(98, 60, 0.24, 'sine', 0.12, 0.13); tone(1320, 1310, 0.3, 'sine', 0.014, 0.15); }],
    btrgo:      [350, () => { [0, 0.13].forEach((d) => { tone(130, 62, 0.09, 'sine', 0.1, d); hiss(d, 0.05, 'lowpass', 1100, 0.06, 0.8); }); tone(440, 440, 0.1, 'triangle', 0.022, 0.02); tone(587, 587, 0.14, 'triangle', 0.022, 0.13); }],
    btrcall:    [600, () => { tone(220, 330, 0.18, 'sawtooth', 0.026); tone(330, 294, 0.36, 'sawtooth', 0.028, 0.18); tone(110, 165, 0.18, 'triangle', 0.05); tone(165, 147, 0.36, 'triangle', 0.052, 0.18); hiss(0.05, 0.55, 'lowpass', 420, 0.09, 0.7, 2.2); }],
    btrwave:    [600, () => { hiss(0, 0.95, 'lowpass', 460, 0.2, 0.7, 2.6); hiss(0.1, 0.8, 'bandpass', 1300, 0.09, 0.7, 1.7); tone(82, 40, 0.8, 'sine', 0.18); [587, 740, 880, 1175].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.026, 0.05 + i * 0.09)); }],
    btrwash:    [70, () => { hiss(0, 0.14, 'bandpass', 1100, 0.08, 0.8, 0.5); tone(170, 70, 0.12, 'sine', 0.08); }],
    btrsurf:    [500, () => { hiss(0, 0.7, 'bandpass', 2200, 0.09, 0.6, 0.35); hiss(0.05, 0.4, 'lowpass', 700, 0.12, 0.7, 0.5); tone(90, 42, 0.4, 'sine', 0.12); }],
    btrbye:     [600, () => { [587, 440, 349, 294].forEach((f, i) => tone(f, f * 0.98, 0.26, 'triangle', 0.03, i * 0.13)); hiss(0.1, 0.6, 'bandpass', 1600, 0.04, 0.7, 0.4); }],
    // Двое из сумы: a whistle, and out they leap; a ball struck, a note higher each time (dvobat0-5); a foe bowled over; the ball gone to pieces; a cudgel on whoever is near; one more ball; the wind-up; the last blow; back into the sack with nothing in hand; the burst
    dvotake:    [500, () => { tone(1320, 1980, 0.12, 'sine', 0.03); tone(1980, 1500, 0.16, 'sine', 0.026, 0.12); hiss(0.05, 0.22, 'bandpass', 900, 0.08, 0.8, 1.8); [0.24, 0.36].forEach((d, i) => { tone(150 - i * 20, 62, 0.12, 'sine', 0.12, d); hiss(d, 0.07, 'lowpass', 900, 0.08, 0.8); }); [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.03, 0.42 + i * 0.07)); }],
    dvobat0:    [40, () => { tone(300, 150, 0.05, 'square', 0.03); tone(190, 84, 0.09, 'triangle', 0.07); hiss(0, 0.05, 'bandpass', 1500, 0.1, 0.8); tone(523, 523, 0.12, 'triangle', 0.022, 0.03); }],
    dvobat1:    [40, () => { tone(330, 164, 0.05, 'square', 0.03); tone(206, 90, 0.09, 'triangle', 0.07); hiss(0, 0.05, 'bandpass', 1660, 0.1, 0.8); tone(587, 587, 0.12, 'triangle', 0.022, 0.03); }],
    dvobat2:    [40, () => { tone(360, 178, 0.05, 'square', 0.03); tone(222, 96, 0.09, 'triangle', 0.07); hiss(0, 0.05, 'bandpass', 1820, 0.1, 0.8); tone(659, 659, 0.12, 'triangle', 0.022, 0.03); }],
    dvobat3:    [40, () => { tone(390, 192, 0.05, 'square', 0.03); tone(238, 102, 0.09, 'triangle', 0.07); hiss(0, 0.05, 'bandpass', 1980, 0.1, 0.8); tone(784, 784, 0.12, 'triangle', 0.022, 0.03); }],
    dvobat4:    [40, () => { tone(420, 206, 0.05, 'square', 0.03); tone(254, 108, 0.09, 'triangle', 0.07); hiss(0, 0.05, 'bandpass', 2140, 0.1, 0.8); tone(880, 880, 0.12, 'triangle', 0.022, 0.03); }],
    dvobat5:    [40, () => { tone(450, 220, 0.05, 'square', 0.03); tone(270, 114, 0.09, 'triangle', 0.07); hiss(0, 0.05, 'bandpass', 2300, 0.1, 0.8); tone(1047, 1047, 0.12, 'triangle', 0.022, 0.03); }],
    dvohit0:    [50, () => { tone(220, 90, 0.07, 'triangle', 0.05); hiss(0, 0.05, 'bandpass', 1900, 0.05, 0.9); }],
    dvohit1:    [50, () => { tone(260, 104, 0.07, 'triangle', 0.05); hiss(0, 0.05, 'bandpass', 2200, 0.05, 0.9); }],
    dvohit2:    [50, () => { tone(190, 80, 0.08, 'triangle', 0.052); hiss(0, 0.06, 'bandpass', 1650, 0.05, 0.9); }],
    dvopop:     [80, () => { tone(620, 140, 0.12, 'triangle', 0.05); hiss(0, 0.16, 'highpass', 2000, 0.05, 0.8); [0.05, 0.1, 0.15].forEach((d, i) => tone(300 - i * 50, 160 - i * 20, 0.04, 'square', 0.016, d)); }],
    dvobeat:    [90, () => { hiss(0, 0.08, 'bandpass', 1200, 0.05, 0.8, 1.6); tone(170, 70, 0.1, 'sine', 0.1, 0.04); hiss(0.04, 0.06, 'lowpass', 1100, 0.09, 0.8); }],
    dvomore:    [300, () => { [659, 784, 988, 1319].forEach((f, i) => { tone(f, f, 0.12, 'triangle', 0.034, i * 0.06); tone(f * 2, f * 2, 0.06, 'sine', 0.01, i * 0.06); }); }],
    dvowind:    [500, () => { hiss(0, 0.55, 'bandpass', 420, 0.07, 0.9, 2.6); tone(130, 330, 0.55, 'triangle', 0.045); tone(196, 495, 0.55, 'sine', 0.02); }],
    dvoend:     [400, () => { tone(120, 50, 0.22, 'sine', 0.17); tone(420, 160, 0.09, 'square', 0.04); hiss(0, 0.12, 'bandpass', 1500, 0.14, 0.8); hiss(0.05, 0.42, 'bandpass', 1200, 0.05, 0.8, 1.9); tone(700, 1400, 0.4, 'sine', 0.018, 0.05); }],
    dvobye:     [400, () => { tone(1500, 1980, 0.1, 'sine', 0.022); tone(1980, 1200, 0.14, 'sine', 0.02, 0.1); hiss(0.12, 0.2, 'bandpass', 900, 0.05, 0.8, 0.6); tone(150, 70, 0.1, 'sine', 0.07, 0.3); }],
    dvoburst:   [90, () => { tone(140, 40, 0.3, 'sine', 0.2); hiss(0, 0.28, 'lowpass', 900, 0.15, 0.8, 0.5); hiss(0.02, 0.12, 'bandpass', 2400, 0.06, 0.9); [523, 784, 1047].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.02, 0.06 + i * 0.05)); }],
    // Крынка молока: the lid off and the first gush; the river gurgling along; one falls in, one is spat out, one comes down; it is all poured; churned to butter; the last of it gone
    mlktake: [400, () => { tone(1480, 1420, 0.12, 'triangle', 0.04); tone(2220, 2200, 0.08, 'sine', 0.014, 0.01); hiss(0.08, 0.5, 'bandpass', 1100, 0.05, 0.8, 0.7); for (let i = 0; i < 6; i++) tone(260 + i * 34, 420 + i * 48, 0.05, 'sine', 0.026, 0.1 + i * 0.06); [587, 740, 880, 1175].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.022, 0.22 + i * 0.08)); }],
    mlkflow: [300, () => { hiss(0, 0.5, 'bandpass', 700, 0.014, 0.9, 0.7); tone(230, 330, 0.07, 'sine', 0.012, 0.05); tone(300, 430, 0.06, 'sine', 0.01, 0.2); tone(200, 290, 0.07, 'sine', 0.011, 0.36); }],
    mlkin0: [70, () => { tone(320, 120, 0.09, 'sine', 0.05); tone(260, 520, 0.06, 'sine', 0.022, 0.08); hiss(0, 0.09, 'lowpass', 1500, 0.035, 0.8); }],
    mlkin1: [70, () => { tone(280, 104, 0.1, 'sine', 0.05); tone(230, 460, 0.06, 'sine', 0.022, 0.09); hiss(0, 0.1, 'lowpass', 1300, 0.036, 0.8); }],
    mlkin2: [70, () => { tone(370, 140, 0.08, 'sine', 0.048); tone(300, 610, 0.05, 'sine', 0.02, 0.07); hiss(0, 0.08, 'lowpass', 1700, 0.034, 0.8); }],
    mlkout0: [60, () => { tone(170, 640, 0.12, 'sine', 0.05); hiss(0, 0.14, 'bandpass', 1500, 0.045, 0.9); tone(900, 1300, 0.04, 'triangle', 0.014, 0.06); }],
    mlkout1: [60, () => { tone(200, 740, 0.11, 'sine', 0.048); hiss(0, 0.13, 'bandpass', 1700, 0.043, 0.9); tone(1000, 1460, 0.04, 'triangle', 0.013, 0.06); }],
    mlkout2: [60, () => { tone(150, 560, 0.13, 'sine', 0.05); hiss(0, 0.15, 'bandpass', 1350, 0.046, 0.9); tone(800, 1180, 0.04, 'triangle', 0.014, 0.07); }],
    mlkdrop: [70, () => { tone(150, 60, 0.1, 'sine', 0.08); hiss(0, 0.08, 'lowpass', 900, 0.06, 0.8); hiss(0.05, 0.1, 'bandpass', 2300, 0.02, 1); }],
    mlksip: [200, () => { [0, 0.09].forEach((d, i) => { tone(240 + i * 40, 400 + i * 60, 0.05, 'sine', 0.03, d); hiss(d, 0.03, 'lowpass', 900, 0.012, 0.8); }); tone(880, 1100, 0.1, 'triangle', 0.012, 0.14); }],
    mlkrun: [400, () => { hiss(0, 0.6, 'bandpass', 900, 0.05, 0.8, 0.7); [440, 554, 659, 880].forEach((f, i) => tone(f, f * 1.01, 0.18, 'triangle', 0.022, i * 0.07)); tone(180, 420, 0.4, 'sine', 0.03); }],
    mlkbutter: [600, () => { [0, 0.13, 0.26].forEach((d, i) => { tone(130 + i * 14, 70, 0.08, 'sine', 0.1, d); hiss(d, 0.07, 'lowpass', 800, 0.06, 0.8); }); [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, f, 0.32, 'triangle', 0.03, 0.4 + i * 0.07); tone(f * 2, f * 2, 0.14, 'sine', 0.009, 0.4 + i * 0.07); }); }],
    mlkdry: [500, () => { hiss(0, 0.5, 'bandpass', 1500, 0.03, 1.2, 1.4); for (let i = 0; i < 6; i++) tone(420 - i * 40, 240 - i * 22, 0.05, 'sine', 0.024, i * 0.07); tone(140, 90, 0.12, 'sine', 0.04, 0.46); }],
    kastake: [400, () => { tone(210, 96, 0.14, 'sine', 0.09); [880, 1320, 2090].forEach((f, i) => tone(f, f * 0.996, 0.16 - i * 0.03, 'triangle', 0.024 / (1 + i))); hiss(0, 0.05, 'lowpass', 1200, 0.05, 0.8); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.024, 0.2 + i * 0.08)); [0.3, 0.44, 0.55, 0.64].forEach((d, i) => tone(190 + i * 40, 330 + i * 60, 0.06, 'sine', 0.026, d)); }],
    kasblub0: [60, () => { tone(150, 290, 0.08, 'sine', 0.03); tone(300, 620, 0.03, 'sine', 0.012, 0.07); hiss(0.06, 0.04, 'lowpass', 900, 0.014, 0.8); }],
    kasblub1: [60, () => { tone(180, 340, 0.07, 'sine', 0.028); tone(360, 700, 0.03, 'sine', 0.011, 0.06); hiss(0.05, 0.04, 'lowpass', 1000, 0.014, 0.8); }],
    kasblub2: [60, () => { tone(124, 236, 0.1, 'sine', 0.032); tone(250, 500, 0.04, 'sine', 0.012, 0.08); hiss(0.07, 0.05, 'lowpass', 800, 0.015, 0.8); }],
    kasripe: [500, () => { [784, 988, 1175, 1568].forEach((f, i) => { tone(f, f, 0.3, 'triangle', 0.028, i * 0.08); tone(f * 2, f * 2, 0.16, 'sine', 0.008, i * 0.08); }); hiss(0, 0.5, 'bandpass', 2600, 0.012, 1.4); }],
    kaslid: [90, () => { tone(1240, 1130, 0.05, 'triangle', 0.03); tone(1980, 1820, 0.04, 'sine', 0.012, 0.06); tone(240, 170, 0.04, 'sine', 0.03); hiss(0, 0.14, 'bandpass', 3000, 0.018, 1.2); }],
    kasstop: [400, () => { tone(1320, 1240, 0.09, 'triangle', 0.04); tone(230, 120, 0.09, 'sine', 0.07); for (let i = 0; i < 9; i++) tone(150 + i * 26, 250 + i * 52, 0.06, 'sine', 0.03, 0.06 + i * 0.066); hiss(0.05, 0.6, 'bandpass', 700, 0.06, 1.4, 0.8); tone(110, 420, 0.62, 'sawtooth', 0.012, 0.05); }],
    kasboom0: [300, () => { tone(140, 44, 0.3, 'sine', 0.17); tone(420, 1100, 0.09, 'sine', 0.05); hiss(0, 0.24, 'lowpass', 900, 0.13, 0.7); [0.1, 0.17, 0.26].forEach((d, i) => { tone(260 - i * 40, 120, 0.05, 'sine', 0.034, d); hiss(d, 0.04, 'lowpass', 1200, 0.03, 0.8); }); }],
    kasboom1: [300, () => { tone(110, 32, 0.5, 'sine', 0.22); tone(380, 1500, 0.11, 'sine', 0.06); hiss(0, 0.4, 'lowpass', 1000, 0.17, 0.7); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f * 0.998, 0.4, 'triangle', 0.026, 0.05 + i * 0.045)); [0.12, 0.19, 0.27, 0.36, 0.46].forEach((d, i) => { tone(280 - i * 30, 110, 0.05, 'sine', 0.034, d); hiss(d, 0.04, 'lowpass', 1300, 0.03, 0.8); }); [0.72, 0.8].forEach((d, i) => tone(1500 - i * 220, 1380 - i * 220, 0.09, 'triangle', 0.02, d)); }],
    kaseat: [400, () => { [0, 0.2].forEach(d => { tone(900, 860, 0.03, 'triangle', 0.024, d); hiss(d + 0.04, 0.1, 'bandpass', 1500, 0.04, 1.4); tone(200, 330, 0.08, 'sine', 0.03, d + 0.05); }); [659, 784, 1047].forEach((f, i) => tone(f, f, 0.24, 'triangle', 0.022, 0.4 + i * 0.07)); }],
    kasraw: [400, () => { [0, 0.2].forEach(d => { tone(900, 860, 0.03, 'triangle', 0.024, d); hiss(d + 0.04, 0.1, 'bandpass', 1500, 0.04, 1.4); }); [440, 392, 330].forEach((f, i) => tone(f, f * 0.96, 0.18, 'triangle', 0.022, 0.4 + i * 0.12)); }],
    kasweak: [300, () => { [784, 659, 523].forEach((f, i) => tone(f, f * 0.98, 0.14, 'triangle', 0.018, i * 0.07)); }],
    kasover: [600, () => { hiss(0, 0.9, 'bandpass', 2400, 0.06, 0.8); hiss(0, 0.7, 'lowpass', 600, 0.08, 0.7); for (let i = 0; i < 7; i++) tone(260 - i * 22, 140 - i * 8, 0.09, 'sine', 0.04, i * 0.08); [392, 330, 262].forEach((f, i) => tone(f, f * 0.97, 0.22, 'triangle', 0.03, 0.2 + i * 0.16)); tone(1300, 1100, 0.06, 'triangle', 0.03, 0.62); }],
    sautake: [400, () => { hiss(0, 0.14, 'highpass', 3000, 0.03, 0.8); [1568, 2093, 2637].forEach((f, i) => { tone(f, f * 0.999, 0.5, 'sine', 0.02, i * 0.07); tone(f * 2.76, f * 2.75, 0.16, 'sine', 0.005, i * 0.07); }); tone(240, 150, 0.09, 'sine', 0.05, 0.36); tone(270, 180, 0.07, 'sine', 0.03, 0.5); }],
    saumore: [300, () => [2093, 2637, 3136].forEach((f, i) => tone(f, f, 0.3, 'sine', 0.014, i * 0.06))],
    sauroll0: [60, () => { tone(165, 150, 0.07, 'sine', 0.022); hiss(0, 0.05, 'bandpass', 900, 0.012, 2); }],
    sauroll1: [60, () => { tone(185, 165, 0.07, 'sine', 0.022); hiss(0, 0.05, 'bandpass', 1030, 0.012, 2); }],
    sauroll2: [60, () => { tone(150, 138, 0.07, 'sine', 0.022); hiss(0, 0.05, 'bandpass', 1160, 0.012, 2); }],
    sauhit0: [45, () => { tone(174, 104, 0.08, 'sine', 0.050); tone(523, 523, 0.1, 'triangle', 0.024); hiss(0, 0.05, 'bandpass', 1500, 0.032, 1.2); }],
    sauhit1: [45, () => { tone(195, 117, 0.08, 'sine', 0.053); tone(587, 587, 0.1, 'triangle', 0.024); hiss(0, 0.05, 'bandpass', 1660, 0.032, 1.2); }],
    sauhit2: [45, () => { tone(219, 131, 0.08, 'sine', 0.056); tone(659, 659, 0.1, 'triangle', 0.024); hiss(0, 0.05, 'bandpass', 1820, 0.032, 1.2); }],
    sauhit3: [45, () => { tone(261, 156, 0.08, 'sine', 0.059); tone(784, 784, 0.1, 'triangle', 0.024); hiss(0, 0.05, 'bandpass', 1980, 0.032, 1.2); }],
    sauhit4: [45, () => { tone(293, 176, 0.08, 'sine', 0.062); tone(880, 880, 0.1, 'triangle', 0.024); hiss(0, 0.05, 'bandpass', 2140, 0.032, 1.2); }],
    sauhit5: [45, () => { tone(349, 209, 0.08, 'sine', 0.065); tone(1047, 1047, 0.1, 'triangle', 0.024); hiss(0, 0.05, 'bandpass', 2300, 0.032, 1.2); }],
    saushot: [60, () => { hiss(0, 0.06, 'bandpass', 2400, 0.036, 1.2); tone(1320, 700, 0.08, 'triangle', 0.02); }],
    sauclang: [200, () => { [1245, 1976, 2960, 4186].forEach((f, i) => tone(f, f * 0.998, 0.7 - i * 0.13, 'sine', 0.034 / (1 + i * 0.7))); tone(330, 200, 0.07, 'triangle', 0.05); hiss(0, 0.03, 'highpass', 4000, 0.04, 0.7); }],
    sauripe: [600, () => { [659, 784, 988, 1319, 1568].forEach((f, i) => { tone(f, f, 0.3, 'triangle', 0.028, i * 0.055); tone(f * 2, f * 2, 0.24, 'sine', 0.009, i * 0.055); }); }],
    saulast: [400, () => { tone(300, 900, 0.22, 'sine', 0.04); hiss(0.02, 0.16, 'bandpass', 1400, 0.016, 1); }],
    saueat: [400, () => { [0, 0.09, 0.17].forEach((d, i) => { hiss(d, 0.05, 'bandpass', 2600 - i * 350, 0.08, 1); tone(380 - i * 60, 190, 0.05, 'triangle', 0.03, d); }); [784, 988, 1319].forEach((f, i) => tone(f, f, 0.24, 'triangle', 0.02, 0.28 + i * 0.06)); }],
    tursow: [400, () => { hiss(0, 0.1, 'lowpass', 700, 0.06, 0.8); tone(150, 80, 0.1, 'sine', 0.05); [0.14, 0.36, 0.6, 0.86].forEach((d, i) => { tone(150 + i * 60, 230 + i * 90, 0.2, 'triangle', 0.026, d); hiss(d, 0.12, 'bandpass', 700, 0.024, 1.4); }); }],
    turgrown: [400, () => { tone(120, 74, 0.24, 'sine', 0.08); [392, 523, 659].forEach((f, i) => tone(f, f * 0.998, 0.2, 'triangle', 0.026, 0.04 + i * 0.07)); hiss(0, 0.2, 'lowpass', 600, 0.05, 0.7); }],
    turmore: [300, () => { [523, 659, 784].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.02, i * 0.06)); hiss(0, 0.16, 'bandpass', 700, 0.026, 1); }],
    turjoin0: [70, () => { tone(262, 262, 0.13, 'triangle', 0.03); hiss(0, 0.05, 'lowpass', 900, 0.03, 0.8); }],
    turjoin1: [70, () => { tone(294, 294, 0.13, 'triangle', 0.03); hiss(0, 0.05, 'lowpass', 900, 0.03, 0.8); }],
    turjoin2: [70, () => { tone(330, 330, 0.13, 'triangle', 0.03); hiss(0, 0.05, 'lowpass', 900, 0.03, 0.8); }],
    turjoin3: [70, () => { tone(392, 392, 0.13, 'triangle', 0.03); hiss(0, 0.05, 'lowpass', 900, 0.03, 0.8); }],
    turjoin4: [70, () => { tone(440, 440, 0.13, 'triangle', 0.03); hiss(0, 0.05, 'lowpass', 900, 0.03, 0.8); }],
    turready: [500, () => { [523, 659, 784, 1047].forEach((f, i) => { tone(f, f, 0.26, 'triangle', 0.028, i * 0.06); tone(f * 2, f * 2, 0.1, 'sine', 0.008, i * 0.06); }); }],
    turbeat0: [300, () => { tone(130, 104, 0.2, 'sawtooth', 0.011); hiss(0, 0.16, 'bandpass', 480, 0.02, 1.6); }],
    turbeat1: [300, () => { tone(98, 82, 0.24, 'sawtooth', 0.012); hiss(0.02, 0.18, 'bandpass', 620, 0.02, 1.6); }],
    turno: [500, () => { tone(220, 160, 0.14, 'triangle', 0.03); tone(165, 116, 0.2, 'triangle', 0.03, 0.13); hiss(0, 0.12, 'bandpass', 500, 0.03, 1.4); }],
    turgrip: [400, () => { tone(110, 320, 0.4, 'sawtooth', 0.02); tone(220, 640, 0.4, 'triangle', 0.02); hiss(0, 0.4, 'bandpass', 520, 0.05, 1.2, 0.2); }],
    turpop: [300, () => { tone(180, 1100, 0.14, 'sine', 0.09); hiss(0, 0.14, 'bandpass', 900, 0.09, 0.8); tone(520, 1500, 0.5, 'sine', 0.014, 0.08); }],
    turfall0: [50, () => { tone(190, 90, 0.1, 'sine', 0.05); hiss(0, 0.05, 'lowpass', 900, 0.04, 0.8); }],
    turfall1: [50, () => { tone(175, 84, 0.1, 'sine', 0.05); hiss(0, 0.05, 'lowpass', 850, 0.04, 0.8); }],
    turfall2: [50, () => { tone(160, 78, 0.1, 'sine', 0.052); hiss(0, 0.05, 'lowpass', 800, 0.04, 0.8); }],
    turfall3: [50, () => { tone(147, 72, 0.11, 'sine', 0.054); hiss(0, 0.06, 'lowpass', 750, 0.042, 0.8); }],
    turfall4: [50, () => { tone(131, 66, 0.12, 'sine', 0.056); hiss(0, 0.06, 'lowpass', 700, 0.044, 0.8); }],
    turland: [400, () => { tone(100, 30, 0.5, 'sine', 0.2); hiss(0, 0.4, 'lowpass', 620, 0.13, 0.7); [0.02, 0.08, 0.15].forEach((d, i) => hiss(d, 0.07, 'bandpass', 2300 - i * 420, 0.06, 1.1)); }],
    turself: [500, () => { tone(140, 220, 0.34, 'sawtooth', 0.014); tone(330, 247, 0.3, 'triangle', 0.02, 0.2); }],
    turwilt: [500, () => { [392, 330, 262].forEach((f, i) => tone(f, f * 0.96, 0.18, 'triangle', 0.022, i * 0.12)); hiss(0, 0.3, 'lowpass', 500, 0.03, 0.8); }],
    turprize: [900, () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, f, 0.2, 'triangle', 0.03, 0.16 + i * 0.09); tone(f / 2, f / 2, 0.16, 'square', 0.007, 0.16 + i * 0.09); }); }],
    turslice: [90, () => { hiss(0, 0.05, 'bandpass', 2600, 0.05, 1.2); hiss(0.07, 0.05, 'bandpass', 2100, 0.044, 1.2); tone(659, 880, 0.14, 'triangle', 0.022, 0.05); }],
    // Скатерть-самобранка: a flap and a dance on the strings, dishes set down, guests sit, munch, he has a bite, the table laid, all rolled up with
    // someone's grunt now and then, the knot pulled tight, everything shaken out, and a round of applause for a feast
    cloth: [500, () => { hiss(0, 0.32, 'bandpass', 700, 0.06, 0.7, 0.05); hiss(0.2, 0.2, 'bandpass', 1500, 0.03, 0.8); [[392, 0.1], [494, 0.2], [587, 0.3], [784, 0.4], [587, 0.5], [784, 0.6]].forEach(([f, d]) => { tone(f, f * 0.998, 0.14, 'triangle', 0.03, d); tone(f * 2, f * 1.996, 0.07, 'square', 0.005, d); }); }],
    clothmore: [300, () => { hiss(0, 0.2, 'bandpass', 900, 0.03, 0.8); [784, 988, 1175].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.02, i * 0.06)); }],
    clothdish0: [60, () => { tone(1568, 1560, 0.09, 'sine', 0.016); tone(2350, 2340, 0.05, 'triangle', 0.007); hiss(0, 0.03, 'highpass', 5000, 0.012, 0.8); }],
    clothdish1: [60, () => { tone(1760, 1750, 0.09, 'sine', 0.015); tone(2640, 2630, 0.05, 'triangle', 0.007); hiss(0, 0.03, 'highpass', 5000, 0.012, 0.8); }],
    clothdish2: [60, () => { tone(1976, 1966, 0.09, 'sine', 0.014); tone(2960, 2950, 0.05, 'triangle', 0.006); hiss(0, 0.03, 'highpass', 5000, 0.012, 0.8); }],
    clothlaid: [400, () => { [523, 659, 784].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.022, i * 0.03)); tone(1047, 1047, 0.4, 'sine', 0.012, 0.12); hiss(0, 0.2, 'lowpass', 500, 0.05, 0.7); }],
    clothsit: [80, () => { tone(150, 90, 0.1, 'sine', 0.04); hiss(0, 0.06, 'lowpass', 700, 0.03, 0.8); tone(440, 520, 0.06, 'square', 0.004, 0.06); }],
    clothmunch0: [110, () => { [0, 0.09].forEach(d => { hiss(d, 0.05, 'bandpass', 1500, 0.026, 1.4); tone(230, 150, 0.05, 'triangle', 0.012, d); }); }],
    clothmunch1: [110, () => { [0, 0.08, 0.16].forEach(d => { hiss(d, 0.04, 'bandpass', 2000, 0.02, 1.4); tone(270, 180, 0.04, 'triangle', 0.01, d); }); }],
    clothmunch2: [130, () => { hiss(0, 0.12, 'bandpass', 900, 0.026, 2, 0.04); tone(180, 260, 0.14, 'sine', 0.014, 0.02); }],
    clothbite: [120, () => { hiss(0, 0.05, 'bandpass', 1900, 0.03, 1.2); [659, 880].forEach((f, i) => tone(f, f * 1.01, 0.12, 'triangle', 0.02, 0.04 + i * 0.07)); }],
    clothroll: [500, () => { hiss(0, 0.9, 'bandpass', 600, 0.06, 1.1, 0.25); [294, 330, 392, 440, 523, 587, 659, 784].forEach((f, i) => tone(f, f * 1.01, 0.1, 'triangle', 0.02, i * 0.09)); }],
    clothgrab0: [70, () => { hiss(0, 0.07, 'lowpass', 900, 0.04, 0.8); tone(210, 330, 0.08, 'square', 0.008); }],
    clothgrab1: [70, () => { hiss(0, 0.07, 'lowpass', 900, 0.04, 0.8); tone(260, 180, 0.09, 'square', 0.008); }],
    clothgrab2: [70, () => { hiss(0, 0.07, 'lowpass', 900, 0.04, 0.8); tone(330, 470, 0.07, 'square', 0.007); }],
    clothtie: [400, () => { hiss(0, 0.22, 'bandpass', 1100, 0.05, 1.6, 0.08); tone(160, 320, 0.24, 'sawtooth', 0.012); [0.2, 0.36, 0.5].forEach((d, i) => tone(120 + i * 30, 70, 0.09, 'sine', 0.05, d)); }],
    clothshake: [400, () => { hiss(0, 0.5, 'lowpass', 900, 0.16, 0.7, 0.02); tone(130, 44, 0.4, 'sine', 0.1); hiss(0.04, 0.3, 'bandpass', 1300, 0.05, 0.8); [[0.05, 2100], [0.1, 1650], [0.17, 2500], [0.24, 1900], [0.33, 2250]].forEach(([d, f]) => tone(f, f * 0.97, 0.1, 'triangle', 0.013, d)); }],
    clothprize: [900, () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, f, 0.2, 'triangle', 0.03, 0.1 + i * 0.09); tone(f / 2, f / 2, 0.16, 'square', 0.007, 0.1 + i * 0.09); }); for (let i = 0; i < 9; i++) hiss(0.2 + i * 0.07, 0.05, 'bandpass', 1500 + (i * 370) % 900, 0.026, 1.2); }],
    // Цвет папоротника: it lights up (an old tune on a reed, a flame catching), ferns rustle up, flowers of fire open, whispers call him back, it dies, the earth opens
    fern: [500, () => { [[440, 0, 0.26], [523, 0.2, 0.2], [494, 0.36, 0.2], [659, 0.52, 0.6]].forEach(([f, d, n]) => { tone(f, f * 1.01, n, 'triangle', 0.03, d); tone(f * 2, f * 2.02, n, 'sine', 0.008, d + 0.02); }); hiss(0, 0.5, 'bandpass', 900, 0.03, 0.8, 0.12); tone(110, 165, 0.8, 'sine', 0.03); }],
    fernmore: [300, () => { [523, 659, 880].forEach((f, i) => tone(f, f * 1.01, 0.22, 'triangle', 0.02, i * 0.07)); hiss(0, 0.3, 'bandpass', 1000, 0.02, 0.8, 0.06); }],
    ferntwine: [80, () => { [0, 0.05, 0.11].forEach((d, i) => hiss(d, 0.07, 'bandpass', 2600 + i * 700, 0.026 - i * 0.005, 1.4)); tone(190, 330, 0.12, 'triangle', 0.016); tone(620, 430, 0.05, 'square', 0.004, 0.06); }],
    fernbloom0: [70, () => { hiss(0, 0.26, 'bandpass', 1300, 0.05, 0.8, 0.03); tone(170, 70, 0.2, 'sine', 0.05); tone(784, 1175, 0.16, 'triangle', 0.012, 0.02); }],
    fernbloom1: [70, () => { hiss(0, 0.24, 'bandpass', 1600, 0.045, 0.8, 0.03); tone(190, 80, 0.2, 'sine', 0.045); tone(880, 1319, 0.16, 'triangle', 0.012, 0.02); }],
    fernbloom2: [70, () => { hiss(0, 0.28, 'bandpass', 1100, 0.05, 0.8, 0.03); tone(150, 62, 0.22, 'sine', 0.05); tone(659, 988, 0.18, 'triangle', 0.012, 0.02); }],
    fernback: [350, () => { [[0, 0.16, 1500], [0.17, 0.12, 2300], [0.32, 0.3, 1800]].forEach(([d, n, f]) => hiss(d, n, 'bandpass', f, 0.06, 5, 0.04)); tone(233, 220, 0.4, 'sawtooth', 0.007); tone(247, 220, 0.4, 'sawtooth', 0.007, 0.02); }],
    fernout: [500, () => { tone(659, 196, 0.5, 'triangle', 0.035); tone(622, 185, 0.5, 'triangle', 0.02, 0.06); hiss(0, 0.6, 'highpass', 2400, 0.04, 0.7); [0.3, 0.42, 0.6].forEach((d, i) => tone(330 - i * 50, 300 - i * 50, 0.14, 'sawtooth', 0.007, d)); }],
    fernend: [500, () => { tone(523, 392, 0.4, 'triangle', 0.022); hiss(0, 0.4, 'highpass', 2400, 0.02, 0.7); }],
    fernpot: [600, () => { hiss(0, 0.7, 'lowpass', 260, 0.16, 0.7, 0.2); tone(60, 96, 0.8, 'sine', 0.07); [392, 494, 587, 784].forEach((f, i) => tone(f, f * 1.005, 0.5, 'triangle', 0.018, 0.25 + i * 0.13)); }],
    fernbig: [900, () => { hiss(0, 0.8, 'lowpass', 280, 0.2, 0.7, 0.2); tone(55, 98, 0.9, 'sine', 0.09); [392, 494, 587, 784, 988, 1175].forEach((f, i) => { tone(f, f * 1.005, 0.7 - i * 0.05, 'triangle', 0.022 - i * 0.001, 0.2 + i * 0.11); tone(f * 2, f * 2.01, 0.4, 'sine', 0.006, 0.24 + i * 0.11); }); }],
    ferngold: [400, () => { [[0, 1568], [0.05, 2093], [0.09, 1760], [0.15, 2349], [0.2, 1976], [0.27, 2637], [0.35, 2093]].forEach(([d, f]) => tone(f, f * 1.005, 0.12, 'square', 0.009, d)); hiss(0, 0.2, 'highpass', 5000, 0.012, 0.8); }],
    salute: [500, () => { [523, 659, 784].forEach((f, i) => tone(f, f * 1.01, 0.3, 'triangle', 0.022, i * 0.08)); [0, 0.1, 0.2].forEach(d => hiss(d, 0.08, 'highpass', 3200, 0.018, 0.8)); tone(1568, 1580, 0.3, 'sine', 0.01, 0.24); }],
    salmore: [300, () => { [659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.2, 'triangle', 0.018, i * 0.06)); }],
    salset: [80, () => { tone(260, 130, 0.07, 'triangle', 0.035); hiss(0, 0.06, 'bandpass', 1400, 0.022, 1.2); tone(784, 790, 0.1, 'sine', 0.01, 0.04); }],
    salfuse: [400, () => { [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7].forEach((d, i) => hiss(d, 0.1, 'highpass', 3600 + (i % 3) * 700, 0.022 - i * 0.001, 0.8)); tone(1300, 2100, 0.08, 'square', 0.006); }],
    salup: [90, () => { tone(620, 2100, 0.46, 'sine', 0.017); tone(630, 2060, 0.46, 'triangle', 0.006, 0.02); hiss(0, 0.4, 'bandpass', 2600, 0.014, 1.6); }],
    salburst0: [90, () => { puff(0.3, 0.07); tone(150, 48, 0.3, 'sine', 0.085); [0.24, 0.32, 0.4, 0.48].forEach((d, i) => hiss(d, 0.06, 'highpass', 4200, 0.016 - i * 0.003, 0.8)); }],
    salburst1: [90, () => { puff(0.26, 0.06); tone(180, 60, 0.26, 'sine', 0.07); [0.16, 0.2, 0.26, 0.3, 0.38, 0.42, 0.5, 0.56, 0.64].forEach((d, i) => hiss(d, 0.04, 'highpass', 3400 + (i % 4) * 600, 0.026 - i * 0.002, 0.8)); }],
    salburst2: [90, () => { puff(0.28, 0.06); tone(132, 44, 0.32, 'sine', 0.08); [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f * 0.99, 0.36, 'sine', 0.009, 0.1 + i * 0.05)); }],
    salgasp: [900, () => { [196, 247, 294, 330].forEach((f, i) => { tone(f, f * 1.18, 0.34, 'triangle', 0.017 - i * 0.002, i * 0.02); tone(f * 1.18, f * 0.94, 0.5, 'triangle', 0.015 - i * 0.002, 0.34 + i * 0.02); }); hiss(0.02, 0.6, 'bandpass', 800, 0.014, 1.4, 0.2); }],
    salhit: [70, () => { [0, 0.04, 0.1].forEach(d => hiss(d, 0.05, 'highpass', 2800, 0.02, 0.8)); tone(240, 120, 0.08, 'triangle', 0.022); }],
    salbird: [900, () => { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, f * 1.005, 0.9 - i * 0.08, 'triangle', 0.024 - i * 0.002, i * 0.07); tone(f * 2, f * 2.01, 0.5, 'sine', 0.006, i * 0.07 + 0.04); }); hiss(0, 0.9, 'bandpass', 1900, 0.026, 1.2, 0.3); tone(98, 196, 0.7, 'sine', 0.04); }],
    salaway: [600, () => { [1319, 1047, 784, 659, 523].forEach((f, i) => tone(f, f * 0.995, 0.5, 'triangle', 0.016 - i * 0.002, i * 0.08)); hiss(0, 0.8, 'bandpass', 1500, 0.018, 1.2, 0.2); }],
    // Меч-кладенец: steel drawn from the stone and a chord that rings on; a fresh one (the chord again, short); a sweep, a turn
    // right round (longer, rising); it bites; a shot is cut; a rune lights up, all eight; three notes before it goes; it whirls
    // away; drives into the ground and hums
    sword: [500, () => { hiss(0, 0.5, 'bandpass', 2600, 0.03, 2.5); [294, 440, 588, 880].forEach((f, i) => tone(f, f * 1.01, 0.7 - i * 0.08, 'triangle', 0.024 - i * 0.003, 0.08 + i * 0.07)); tone(1760, 1770, 0.6, 'sine', 0.012, 0.34); tone(147, 146, 0.7, 'sine', 0.03, 0.06); }],
    swordmore: [300, () => { [588, 880, 1176].forEach((f, i) => tone(f, f * 1.01, 0.35, 'triangle', 0.018, i * 0.05)); }],
    swordswing: [120, () => { hiss(0, 0.16, 'bandpass', 700, 0.045, 1.4); hiss(0.06, 0.14, 'bandpass', 1700, 0.02, 1.4); tone(220, 110, 0.14, 'sine', 0.02); }],
    swordspin: [250, () => { hiss(0, 0.4, 'bandpass', 600, 0.05, 1.2); hiss(0.1, 0.3, 'bandpass', 1500, 0.026, 1.4); hiss(0.24, 0.2, 'bandpass', 2300, 0.016, 1.6); tone(130, 260, 0.36, 'sine', 0.03); tone(588, 882, 0.32, 'triangle', 0.009, 0.04); }],
    swordhit: [50, () => { hiss(0, 0.05, 'highpass', 3200, 0.02, 0.8); tone(190, 80, 0.08, 'triangle', 0.034); }],
    swordclang: [60, () => { tone(2350, 2300, 0.14, 'triangle', 0.02); tone(3480, 3440, 0.09, 'sine', 0.012, 0.01); hiss(0, 0.04, 'highpass', 4200, 0.016, 0.8); }],
    swordgrow: [150, () => { tone(660, 990, 0.16, 'triangle', 0.02); tone(1320, 1330, 0.24, 'sine', 0.012, 0.08); }],
    swordfull: [500, () => { [440, 588, 740, 880].forEach((f, i) => tone(f, f * 1.01, 0.5 - i * 0.05, 'triangle', 0.022, i * 0.06)); tone(147, 220, 0.5, 'sine', 0.034); hiss(0.1, 0.4, 'bandpass', 3000, 0.012, 2); }],
    swordwarn: [600, () => { [0, 0.24, 0.48].forEach((d, i) => tone(880 + i * 147, 870 + i * 147, 0.18, 'triangle', 0.015, d)); hiss(0, 0.6, 'bandpass', 1900, 0.01, 3); }],
    swordfly: [400, () => { [0, 0.12, 0.24, 0.36, 0.48].forEach((d, i) => hiss(d, 0.12, 'bandpass', 1200 - i * 90, 0.036 - i * 0.004, 1.6)); tone(330, 165, 0.6, 'sine', 0.026); }],
    swordstick: [400, () => { puff(0.2, 0.06); tone(120, 46, 0.26, 'sine', 0.09); tone(588, 580, 0.6, 'triangle', 0.018, 0.02); [0.06, 0.13, 0.2, 0.27].forEach((d, i) => tone(1180 - i * 8, 1170, 0.06, 'sine', 0.012 - i * 0.002, d)); }],
    // Невод: the net swishes out through the air; slaps down (corks clatter); foes tangle (a rustle, a cork knocks); a blow
    // rings in the strands; a fresh one (the cast again, short); the rope creaks as the time runs out; it is drawn tight, the
    // strands singing up; it bursts: a snap of twine, a chord ringing out (a full one: deeper, with a bell run over it)
    seinecast: [400, () => { hiss(0, 0.3, 'bandpass', 900, 0.03, 0.9); hiss(0.1, 0.3, 'bandpass', 1500, 0.02, 0.9); tone(180, 420, 0.3, 'triangle', 0.02); tone(520, 660, 0.18, 'sine', 0.012, 0.12); }],
    seineland: [300, () => { puff(0.22, 0.05); tone(130, 60, 0.18, 'sine', 0.05); [0.03, 0.07, 0.12, 0.18].forEach((d, i) => tone(700 - i * 70, 420, 0.03, 'triangle', 0.02 - i * 0.003, d)); }],
    seinegrab: [140, () => { hiss(0, 0.08, 'bandpass', 1900, 0.018, 1.2); tone(540, 380, 0.05, 'triangle', 0.016, 0.02); }],
    seinehum: [80, () => { tone(294, 292, 0.16, 'triangle', 0.011); tone(588, 584, 0.1, 'sine', 0.007); }],
    seinemore: [300, () => { hiss(0, 0.2, 'bandpass', 1300, 0.022, 0.9); tone(420, 660, 0.18, 'triangle', 0.02, 0.04); }],
    seinewarn: [600, () => { [0, 0.22, 0.4].forEach((d, i) => { tone(150 + i * 18, 118 + i * 18, 0.13, 'sawtooth', 0.013, d); tone(310 + i * 30, 250, 0.1, 'triangle', 0.008, d + 0.02); }); }],
    seinehaul: [400, () => { [294, 392, 494, 588].forEach((f, i) => tone(f, f * 1.5, 0.42 - i * 0.05, 'triangle', 0.014, i * 0.05)); hiss(0.06, 0.4, 'bandpass', 1100, 0.018, 1); tone(170, 260, 0.4, 'sawtooth', 0.009); }],
    seineburst: [300, () => { tone(1800, 300, 0.07, 'square', 0.026); puff(0.25, 0.05); tone(150, 50, 0.3, 'sine', 0.07); [588, 740, 880].forEach((f, i) => tone(f, f * 0.98, 0.35, 'triangle', 0.02, 0.03 + i * 0.03)); }],
    seineburstbig: [400, () => { tone(1800, 240, 0.09, 'square', 0.03); roar(0.5, 0.06, 0.05); tone(110, 32, 0.5, 'sine', 0.11); [294, 370, 440, 588].forEach((f, i) => tone(f, f * 0.99, 0.5, 'triangle', 0.02, 0.03 + i * 0.02)); [1175, 1480, 1760, 2349].forEach((f, i) => tone(f, f, 0.22, 'sine', 0.015, 0.14 + i * 0.06)); }],
    // Обережный мел: a dry scratch running round as the circle is drawn, then a low hum and a soft bell; a shot crumbling on
    // the line (a dull tick and a sift of grit); the circle wearing out (the line flares up with a bright note and a low thump,
    // dust sifts down, the hum sinks away)
    chalk:    [450, () => { [0, 0.05, 0.1, 0.15, 0.2, 0.25].forEach((d, i) => tone(3200 - i * 160, 2400, 0.04, 'sawtooth', 0.004, d)); tone(147, 147, 0.7, 'sine', 0.03, 0.3); tone(294, 294, 0.6, 'triangle', 0.01, 0.3); tone(1175, 1175, 0.5, 'sine', 0.014, 0.32); }],
    chalkshot:[150, () => { tone(520, 220, 0.04, 'square', 0.014); puff(0.12, 0.012); }],
    chalkend: [500, () => { tone(1568, 2093, 0.12, 'triangle', 0.016); tone(147, 98, 0.35, 'sine', 0.04); puff(0.3, 0.02); tone(294, 147, 0.5, 'sine', 0.012, 0.08); }],
    mirageburst:[300, () => { tone(1500, 300, 0.12, 'square', 0.012); [1245, 932, 740].forEach((f, i) => tone(f, f * 0.7, 0.3, 'sine', 0.013, 0.04 + i * 0.05)); }],
    fliesend:[500, () => { tone(2093, 1568, 0.25, 'sine', 0.012); tone(1568, 1175, 0.3, 'sine', 0.009, 0.12); }],
    latch:   [250, () => { tone(320, 180, 0.08, 'square', 0.02); tone(90, 70, 0.12, 'sine', 0.03, 0.03); }],   // a tick takes hold: a wet little click
    tickout: [400, () => { [0, 0.04, 0.08].forEach((d, i) => tone(2600 - i * 300, 1800, 0.03, 'square', 0.008, d)); tone(700, 1100, 0.05, 'square', 0.012, 0.1); }],   // ticks spring out of the grass
    shake:   [300, () => { tone(500, 900, 0.1, 'triangle', 0.025); tone(260, 120, 0.15, 'square', 0.015, 0.05); }],   // shaken off
    starfall:[1200, () => { tone(2600, 700, 1.0, 'sine', 0.025); tone(1300, 350, 1.0, 'triangle', 0.012, 0.05); }],   // a star whistles down the sky
    starland:[400, () => { tone(120, 40, 0.5, 'square', 0.05); [1568, 2093, 2637].forEach((f, i) => tone(f, f, 0.3, 'sine', 0.025, 0.08 + i * 0.07)); }],   // it strikes, and rings
    starshard:[400, () => { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, f * 1.01, 0.22, 'sine', 0.035, i * 0.05)); }],   // the shard taken: a shimmer up the scale
    magnet:  [300, () => { [880, 1175, 1568].forEach((f, i) => tone(f, f * 1.5, 0.2, 'sine', 0.04, i * 0.05)); }],
    nav:     [40,  () => tone(1250, 1180, 0.03, 'triangle', 0.02)],   // the frame steps to another button: a soft tick
    reroll:  [150, () => { [0, 0.05, 0.1, 0.16].forEach((d, i) => tone(700 + i * 160, 500 + i * 120, 0.04, 'square', 0.025, d)); }],
    banish:  [200, () => { tone(520, 70, 0.35, 'sawtooth', 0.035); tone(260, 40, 0.4, 'sine', 0.04, 0.05); }],
    slamup:  [600, () => { tone(70, 110, 1.0, 'sawtooth', 0.03); tone(55, 80, 1.0, 'square', 0.015); }],   // a guardian winds up
    herd:    [1500, () => { tone(170, 105, 0.9, 'sawtooth', 0.025); tone(85, 62, 1.0, 'sine', 0.05, 0.05); }],   // a stag bellows: the herd is coming
    herdwarn:[600, () => hooves(1.5, 0.02, 0.07)],   // hooves drum closer while the lane is marked
    herdgo:  [600, () => hooves(1.5, 0.09, 0.04)],   // and thunder past
    tide:    [1500, () => { howl(2.2, 0.05); [196, 147, 110].forEach((f, i) => tone(f, f * 0.7, 0.7, 'sine', 0.05, i * 0.25)); }],   // the mire rises: a deep, wet swell
    trader:  [900, () => [1318, 1568, 2093].forEach((f, i) => tone(f, f, 0.25, 'triangle', 0.025, i * 0.09))],   // a merchant's little bell
    shop:    [400, () => { tone(660, 990, 0.12, 'triangle', 0.03); tone(990, 1320, 0.14, 'triangle', 0.025, 0.08); }],
    buy:     [120, () => { [1320, 1760, 2200].forEach((f, i) => tone(f, f * 1.05, 0.07, 'square', 0.02, i * 0.05)); }],   // coins on the counter
    traderbye: [400, () => tone(1046, 784, 0.3, 'triangle', 0.02)],
    alarm:   [1500, () => bell(1)],   // Набат: the outpost bell
    toll:    [900, () => bell(0.6)],
    clank:   [90, () => { tone(1900, 1500, 0.04, 'square', 0.01); tone(2600, 2300, 0.05, 'triangle', 0.008, 0.005); }],   // a blow glances off rusty plate
    alarmend:[800, () => bell(0.35)],
    tideend: [800, () => { tone(110, 196, 0.8, 'sine', 0.03); }],
    blizzard: [1500, () => howl(2.6, 0.12)],   // the wind rises on the pass
    blizzardend: [800, () => howl(1.4, 0.05)],
    avalanche: [2000, () => { roar(2.4, 0.05, 0.9); tone(46, 40, 2.3, 'sawtooth', 0.03); tone(58, 50, 2, 'square', 0.012, 0.3); }],   // Лавина: the slope groans
    avalgo: [1500, () => { roar(4, 0.15, 0.15); tone(62, 36, 2.6, 'sawtooth', 0.035); tone(90, 55, 1.4, 'square', 0.015, 0.1); }],   // and comes down roaring
    avalhit: [400, () => { tone(120, 40, 0.35, 'square', 0.06); roar(0.6, 0.12, 0.1); }],   // buried for a moment: a thud in the snow
    avalend: [800, () => roar(1.2, 0.03, 0.2)],
    rain:    [800, () => { tone(90, 40, 1.4, 'sawtooth', 0.03); tone(400, 120, 1.0, 'triangle', 0.02, 0.1); }],   // the sky rumbles: fire rain
    meteor:  [110, () => { tone(160, 40, 0.3, 'square', 0.025); tone(900, 150, 0.12, 'triangle', 0.012); }],
    gulp:    [90, () => { tone(260, 120, 0.09, 'square', 0.02); tone(1400, 2200, 0.05, 'triangle', 0.008, 0.04); }],   // Рудоед swallows a gem
    gemgrow: [300, () => { tone(140, 90, 0.25, 'sawtooth', 0.03); tone(330, 520, 0.18, 'triangle', 0.015, 0.06); }],
    gemburst:[200, () => { for (let i = 0; i < 5; i++) tone(900 + i * 240, 1300 + i * 260, 0.08, 'triangle', 0.016, i * 0.04); tone(180, 60, 0.2, 'square', 0.03); }],
    caveup:  [900, () => { tone(48, 38, 1.6, 'sawtooth', 0.045); tone(62, 44, 1.5, 'square', 0.02, 0.1);   // the roof groans, grit trickles down
                           for (let i = 0; i < 6; i++) tone(1700 - i * 130, 900, 0.03, 'triangle', 0.008, 0.2 + i * 0.22); }],
    cavein:  [400, () => { tone(110, 28, 0.8, 'square', 0.08); tone(70, 22, 1.0, 'sawtooth', 0.06, 0.03);   // the roof comes down: a crash, then rocks settling
                           for (let i = 0; i < 5; i++) tone(520 - i * 60, 140, 0.07, 'square', 0.02, 0.12 + i * 0.09); }],
    caveinfar: [400, () => { tone(90, 26, 0.7, 'square', 0.04); tone(60, 22, 0.8, 'sawtooth', 0.03, 0.03); }],
    squat:   [600, () => { tone(180, 120, 0.35, 'square', 0.02); tone(240, 160, 0.3, 'triangle', 0.018, 0.12); roar(0.5, 0.02, 0.5); }],   // Пепельная наседка strains: a croaking cluck and a hiss of heat
    lay:     [300, () => { tone(140, 70, 0.12, 'sine', 0.05); tone(900, 1400, 0.25, 'sawtooth', 0.004, 0.05); }],   // a soft plop and a sizzle
    hatch:   [150, () => { tone(1800, 600, 0.05, 'square', 0.02); tone(1200, 400, 0.05, 'square', 0.016, 0.04); for (let i = 0; i < 3; i++) tone(500 + i * 120, 900 + i * 150, 0.05, 'triangle', 0.012, 0.08 + i * 0.06); }],   // the shell cracks, the cinders pop out
    swellup: [500, () => { tone(150, 460, 1.05, 'sawtooth', 0.01); roar(1.05, 0.022, 0.85); tone(700, 1700, 0.9, 'triangle', 0.005, 0.15); }],   // Жаробрюх swells: a rising hiss and whine of heat
    blast:   [120, () => { tone(120, 38, 0.38, 'sine', 0.065); tone(300, 60, 0.24, 'square', 0.028); puff(0.4, 0.045); tone(1600, 300, 0.12, 'sawtooth', 0.008, 0.03); }],   // a deep whump, a crack and a rush of flame
    gasup:   [900, () => { roar(1.6, 0.028, 0.7); for (let i = 0; i < 5; i++) tone(260 + i * 40, 420 + i * 50, 0.05, 'sine', 0.012, 0.25 + i * 0.27); }],   // firedamp seeps up: a low breath, bubbles popping
    gaslit:  [150, () => { scrape(0.6, 0.03); tone(1300, 2600, 0.5, 'sawtooth', 0.004); tone(220, 330, 0.5, 'triangle', 0.012); }],   // a spark catches: a fizz that climbs
    shaftup:  [900, () => { tone(80, 46, 0.6, 'sawtooth', 0.03); puff(0.5, 0.02); tone(180, 150, 0.12, 'square', 0.012, 0.3); tone(150, 120, 0.14, 'square', 0.012, 0.42); [880, 1180].forEach((f, i) => tone(f, f, 0.1, 'triangle', 0.006, 0.6 + i * 0.1)); }],   // Старая штольня: the floor gives, the timbers knock into place, the lantern chimes
    shaftin:  [250, () => { tone(520, 140, 0.22, 'triangle', 0.03); tone(120, 50, 0.35, 'sawtooth', 0.03, 0.04); puff(0.3, 0.02); }],   // he drops in: a falling whoop and the earth closing over
    shaftout: [250, () => { tone(70, 160, 0.16, 'square', 0.04); puff(0.28, 0.035); tone(110, 40, 0.3, 'sawtooth', 0.035, 0.03); [1320, 1760].forEach((f, i) => tone(f, f, 0.06, 'triangle', 0.008, 0.08 + i * 0.05)); }],   // rock bursts out after him, a glint of crystal in it
    shaftfall: [500, () => { tone(100, 30, 0.8, 'square', 0.04); tone(65, 22, 0.9, 'sawtooth', 0.03, 0.05); puff(0.6, 0.02); }],   // the timbers give and the mouths fall in
    orgup:   [900, () => { tone(58, 88, 1.1, 'sawtooth', 0.03); puff(0.5, 0.02); [[587, 0.2], [698, 0.36], [784, 0.52], [880, 0.68], [1047, 0.84]].forEach(([f, d]) => tone(f, f * 1.003, 0.4, 'triangle', 0.009, d)); }],   // Хрустальный орган: crystal grinds up out of the floor, five pipes chime as they come
    orgcall0: [120, () => { [[1, 0.5, 0.02], [2, 0.3, 0.009], [3, 0.16, 0.004]].forEach(([m, d, v]) => tone(294 * m, 294 * m, d, 'sine', v)); }],   // it calls its strings, one by one
    orgcall1: [120, () => { [[1, 0.5, 0.02], [2, 0.3, 0.009], [3, 0.16, 0.004]].forEach(([m, d, v]) => tone(349 * m, 349 * m, d, 'sine', v)); }],
    orgcall2: [120, () => { [[1, 0.5, 0.02], [2, 0.3, 0.009], [3, 0.16, 0.004]].forEach(([m, d, v]) => tone(392 * m, 392 * m, d, 'sine', v)); }],
    orgcall3: [120, () => { [[1, 0.5, 0.02], [2, 0.3, 0.009], [3, 0.16, 0.004]].forEach(([m, d, v]) => tone(440 * m, 440 * m, d, 'sine', v)); }],
    orgcall4: [120, () => { [[1, 0.5, 0.02], [2, 0.3, 0.009], [3, 0.16, 0.004]].forEach(([m, d, v]) => tone(523 * m, 523 * m, d, 'sine', v)); }],
    orgn0:   [120, () => { [[0.5, 0.9, 0.026], [1, 0.85, 0.036], [2, 0.6, 0.019], [3, 0.4, 0.009], [4, 0.26, 0.006]].forEach(([m, d, v]) => tone(294 * m, 294 * m, d, 'sine', v)); tone(1764, 1764, 0.05, 'triangle', 0.008); tone(120, 60, 0.12, 'sine', 0.03); }],   // a note caught: the pipe answers with its whole voice
    orgn1:   [120, () => { [[0.5, 0.9, 0.026], [1, 0.85, 0.036], [2, 0.6, 0.019], [3, 0.4, 0.009], [4, 0.26, 0.006]].forEach(([m, d, v]) => tone(349 * m, 349 * m, d, 'sine', v)); tone(2094, 2094, 0.05, 'triangle', 0.008); tone(120, 60, 0.12, 'sine', 0.03); }],
    orgn2:   [120, () => { [[0.5, 0.9, 0.026], [1, 0.85, 0.036], [2, 0.6, 0.019], [3, 0.4, 0.009], [4, 0.26, 0.006]].forEach(([m, d, v]) => tone(392 * m, 392 * m, d, 'sine', v)); tone(2352, 2352, 0.05, 'triangle', 0.008); tone(120, 60, 0.12, 'sine', 0.03); }],
    orgn3:   [120, () => { [[0.5, 0.9, 0.026], [1, 0.85, 0.036], [2, 0.6, 0.019], [3, 0.4, 0.009], [4, 0.26, 0.006]].forEach(([m, d, v]) => tone(440 * m, 440 * m, d, 'sine', v)); tone(2640, 2640, 0.05, 'triangle', 0.008); tone(120, 60, 0.12, 'sine', 0.03); }],
    orgn4:   [120, () => { [[0.5, 0.9, 0.026], [1, 0.85, 0.036], [2, 0.6, 0.019], [3, 0.4, 0.009], [4, 0.26, 0.006]].forEach(([m, d, v]) => tone(523 * m, 523 * m, d, 'sine', v)); tone(3138, 3138, 0.05, 'triangle', 0.008); tone(120, 60, 0.12, 'sine', 0.03); }],
    orggold:  [300, () => { [[294, 0], [440, 0.02], [587, 0.05], [880, 0.09]].forEach(([f, d]) => tone(f, f, 1.1, 'sine', 0.026, d)); [[1175, 0.12], [1760, 0.18], [2349, 0.24]].forEach(([f, d]) => tone(f, f, 0.4, 'triangle', 0.009, d)); tone(110, 46, 0.3, 'sine', 0.06); }],   // the last, golden one
    orgpuff:  [90, () => { hiss(0, 0.09, 'bandpass', 1500, 0.012, 1.2, 0.02); }],   // a pipe breathes out
    orgmiss:  [160, () => { tone(233, 207, 0.32, 'square', 0.008); tone(247, 220, 0.32, 'square', 0.008); hiss(0.02, 0.1, 'highpass', 4200, 0.018, 0.8); tone(2100, 1500, 0.06, 'triangle', 0.007, 0.03); }],   // a note breaks: two sour voices, a tinkle of glass
    orgfull:  [900, () => { [[147, 0], [220, 0.03], [294, 0.06], [349, 0.1], [440, 0.14], [587, 0.2], [698, 0.26], [880, 0.32]].forEach(([f, d]) => { tone(f, f, 1.9, 'sine', 0.021, d); tone(f * 2, f * 2, 1.1, 'triangle', 0.005, d); }); tone(90, 34, 0.7, 'sine', 0.08); }],   // not one missed: the whole organ sings out
    orgend:   [900, () => { [[392, 0], [349, 0.16], [440, 0.32], [587, 0.5]].forEach(([f, d]) => { tone(f, f, 0.8, 'sine', 0.026, d); tone(f * 2, f * 2, 0.5, 'triangle', 0.007, d); }); tone(147, 147, 1.2, 'sine', 0.03, 0.5); }],   // played well enough
    orgpoor:  [900, () => { [[349, 0], [330, 0.18], [277, 0.36]].forEach(([f, d]) => { tone(f, f * 0.96, 0.6, 'sine', 0.022, d); tone(f * 1.5, f * 1.42, 0.4, 'triangle', 0.005, d); }); }],   // …or not
    orghush:  [900, () => { [[440, 0], [349, 0.2], [294, 0.4]].forEach(([f, d]) => tone(f, f * 0.98, 0.5, 'sine', 0.013, d)); puff(0.6, 0.012); }],   // nobody stayed to listen
    orgfall:  [600, () => { [[1760, 0], [1397, 0.07], [1175, 0.13], [1568, 0.2], [880, 0.27], [1047, 0.36]].forEach(([f, d]) => tone(f, f * 0.9, 0.16, 'triangle', 0.009, d)); tone(96, 48, 0.6, 'sawtooth', 0.02); puff(0.5, 0.018); }],   // the pipes come down in a tinkle
    veinup:  [900, () => { tone(70, 50, 0.7, 'sawtooth', 0.03); puff(0.4, 0.02); [1320, 1580, 1980, 2350].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.006, 0.35 + i * 0.09)); }],   // Самоцветная жила: rock grinding up, then crystals chiming
    veinchip: [90, () => { const f = 1700 + Math.random() * 900; tone(f, f * 1.05, 0.05, 'triangle', 0.012); tone(f * 1.5, f * 1.5, 0.03, 'sine', 0.005, 0.02); tone(240, 160, 0.03, 'square', 0.006); }],   // a crystal knocked out: a bright tink and a knock
    veinheart: [300, () => { [1050, 1320, 1580, 2100, 2640].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.012, i * 0.06)); tone(110, 50, 0.4, 'square', 0.03, 0.05); puff(0.3, 0.025); }],   // its heart: a run of chimes, the rock falling apart
    veingone: [500, () => { tone(90, 45, 0.8, 'sawtooth', 0.022); puff(0.5, 0.015); }],   // it sinks back into the floor
    gasboom: [200, () => { roar(0.7, 0.1, 0.06); tone(95, 28, 0.7, 'sine', 0.09); tone(170, 45, 0.35, 'square', 0.04); tone(600, 180, 0.12, 'sawtooth', 0.015, 0.02); }],   // the cloud bursts: a deep whoomp
    gasboomfar: [200, () => { roar(0.5, 0.045, 0.1); tone(85, 30, 0.5, 'sine', 0.04); }],
    gashit:  [300, () => { tone(320, 110, 0.22, 'square', 0.035); roar(0.25, 0.04, 0.1); }],
    geyserup:   [900, () => { tone(58, 40, 1.0, 'sawtooth', 0.04); roar(1.1, 0.03, 0.5); for (let i = 0; i < 4; i++) tone(1500 - i * 160, 700, 0.03, 'square', 0.01, 0.15 + i * 0.2); }],   // Гейзеры: the ground cracks, a rumble below
    springup:   [900, () => { puff(1.2, 0.03); tone(70, 50, 0.6, 'sine', 0.03); for (let i = 0; i < 7; i++) tone(240 + (i % 4) * 60, 380 + (i % 4) * 70, 0.05, 'sine', 0.012, 0.3 + i * 0.13); }],   // Горячий источник: snow heaves, water wells up bubbling
    springin:   [700, () => { puff(0.18, 0.02); tone(420, 180, 0.12, 'sine', 0.016); tone(900, 520, 0.08, 'sine', 0.008, 0.05); }],   // a splash as the hero wades in
    springgone: [900, () => { for (let i = 0; i < 5; i++) tone(2400 - i * 220, 1900 - i * 200, 0.04, 'triangle', 0.007, i * 0.09); puff(0.5, 0.01); }],   // the spring ices shut with a crackle
    geysertell: [600, () => { for (let i = 0; i < 6; i++) tone(190 + (i % 3) * 55, 300 + (i % 3) * 70, 0.05, 'sine', 0.014, i * 0.17); roar(1.0, 0.012, 0.9); }],   // it bubbles, louder to the blow
    geyserblow: [250, () => { roar(0.9, 0.07, 0.12); scrape(0.8, 0.035); tone(140, 60, 0.4, 'sine', 0.05); }],   // the steam shoots up: a roaring hiss
    geyserfar:  [400, () => { roar(0.6, 0.025, 0.15); }],
    geyserfly:  [300, () => { tone(300, 900, 0.35, 'triangle', 0.03); scrape(0.5, 0.02); }],   // the hero thrown up on it
    geyserland: [300, () => { tone(110, 35, 0.35, 'sine', 0.08); tone(220, 60, 0.15, 'square', 0.025); roar(0.3, 0.04, 0.1); }],   // and down with a thud
    cut:     [70, () => { tone(2200, 700, 0.07, 'sawtooth', 0.016); tone(900, 300, 0.05, 'triangle', 0.012, 0.02); }],   // the feather's edge through a foe
    funnelup: [900, () => { tone(98, 104, 1.6, 'triangle', 0.06); tone(147, 139, 1.5, 'sine', 0.045, 0.15); tone(196, 208, 1.2, 'sine', 0.03, 0.4);   // the sands sing: a low wavering hum
                            tone(294, 277, 0.9, 'sine', 0.015, 0.7); }],
    funnel:  [600, () => { tone(160, 50, 0.9, 'sawtooth', 0.035); for (let i = 0; i < 8; i++) tone(1500 - i * 110, 700, 0.04, 'triangle', 0.007, i * 0.1); }],   // the sand gives way and starts to run
    swallow: [120, () => { tone(220, 70, 0.16, 'triangle', 0.035); tone(110, 50, 0.14, 'sine', 0.025, 0.04); }],   // one more goes under
    funnelburn: [300, () => { tone(900, 300, 0.12, 'sawtooth', 0.02); }],
    funnelshut: [400, () => { tone(70, 110, 0.5, 'triangle', 0.035); }],
    fairyup: [900, () => { [659, 784, 988, 1319].forEach((f, i) => tone(f, f * 1.004, 0.32, 'sine', 0.009, i * 0.09)); tone(180, 260, 0.1, 'triangle', 0.018); tone(240, 330, 0.1, 'triangle', 0.012, 0.12); }],   // Ведьмин круг: mushrooms pop up with a soft rising chime
    fairylit: [60, () => { tone(1568, 1576, 0.14, 'sine', 0.007); tone(3136, 3130, 0.08, 'sine', 0.002, 0.01); }],   // one more mushroom lights: a tiny bell
    fairydone: [500, () => { [523, 659, 784, 1047].forEach(f => tone(f, f * 1.002, 0.7, 'sine', 0.008)); tone(260, 1300, 0.35, 'triangle', 0.016, 0.02); for (let i = 0; i < 6; i++) tone(2400 + i * 260, 2300 + i * 260, 0.06, 'sine', 0.004, 0.08 + i * 0.05); }],   // the ring wakes: a bright chord, a rush of spores, sparkles
    trophy: [300, () => { tone(392, 396, 0.16, 'sawtooth', 0.016); tone(587, 590, 0.32, 'sawtooth', 0.016, 0.15); tone(784, 788, 0.22, 'square', 0.004, 0.17); tone(70, 40, 0.18, 'sine', 0.05); }],   // Охотничий азарт: a trophy taken, a short hunting-horn call over a drum
    trophyfull: [300, () => { tone(587, 590, 0.18, 'sawtooth', 0.008); tone(70, 40, 0.14, 'sine', 0.03); }],   // past the last that counts: a short note only
    // Без царапины: a spark lights in the ring, a soft glassy tick a little higher each time; the last one chimes;
    // a wound shatters the lot, a crack and a spill of falling glass
    poiseup: [200, () => { const f = 880 * Math.pow(2, Math.min(9, poiseN++) * 2 / 12); tone(f, f * 1.01, 0.12, 'sine', 0.012); tone(f * 2, f * 2.02, 0.06, 'triangle', 0.004, 0.01); }],
    poisefull: [400, () => { poiseN = 0; [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f * 1.005, 0.4, 'sine', 0.01, i * 0.06)); tone(523, 526, 0.6, 'triangle', 0.008, 0.05); }],
    // В гуще: packed in all round: a war drum's two heavy beats under a rising growl of brass
    rime:    [1500, () => { [2637, 2093, 2349, 1760, 1976].forEach((f, i) => tone(f, f * 0.98, 0.22, 'triangle', 0.012, i * 0.045)); scrape(0.4, 0.008); tone(330, 220, 0.35, 'sine', 0.012, 0.02); }],   // Иней: frost cracks out, a scatter of glassy notes over a hiss
    // Разбег: full stride: a rising rush of wind and two bright notes; lost: the wind sags away under a dull scuff
    rushfull: [1500, () => { puff(0.35, 0.03); tone(330, 990, 0.32, 'sine', 0.008); tone(1319, 1324, 0.2, 'triangle', 0.009, 0.18); tone(1760, 1766, 0.3, 'triangle', 0.008, 0.26); }],
    rushdrop: [600, () => { puff(0.2, 0.025); tone(660, 220, 0.28, 'sine', 0.007); tone(110, 80, 0.12, 'triangle', 0.012, 0.02); }],
    thickfull: [1500, () => { tone(70, 45, 0.22, 'sine', 0.05); tone(70, 45, 0.22, 'sine', 0.045, 0.2); tone(147, 220, 0.5, 'sawtooth', 0.01, 0.05); tone(294, 440, 0.45, 'square', 0.004, 0.1); }],
    poisebreak: [300, () => { poiseN = 0; tone(2400, 1200, 0.08, 'square', 0.008); [3100, 2500, 2800, 1900, 2300].forEach((f, i) => tone(f, f * 0.9, 0.07, 'sine', 0.007, 0.04 + i * 0.045)); tone(220, 110, 0.18, 'triangle', 0.012); }],
    // Серия: a mark reached, a bright square-wave arpeggio, a step higher with each mark of the same streak; the streak
    // ends after a mark: three falling notes, or after a wound a crack. A streak that reached no mark ends quietly
    streakmark: [150, () => { const b = 523 * Math.pow(2, Math.min(6, streakN++) * 2 / 12); [1, 1.26, 1.5, 2].forEach((m, i) => tone(b * m, b * m * 1.003, 0.16 + i * 0.04, 'square', 0.006, i * 0.055)); tone(b / 2, b / 2, 0.3, 'triangle', 0.012, 0.05); }],
    streakend: [200, () => { if (streakN) [784, 659, 523].forEach((f, i) => tone(f, f * 0.998, 0.16, 'triangle', 0.007, i * 0.07)); streakN = 0; }],
    streakcut: [200, () => { if (streakN) { tone(1800, 600, 0.12, 'square', 0.006); tone(300, 140, 0.2, 'triangle', 0.012, 0.03); } streakN = 0; }],
    // Медвежья лапа: a foe thrown into another, a dull thump and a knock; down a long run of skittles a wooden clatter on top
    stoveopen:  [300, () => { tone(196, 330, 0.5, 'sawtooth', 0.012); tone(311, 247, 0.34, 'square', 0.006, 0.12); hiss(0, 0.5, 'bandpass', 1500, 0.02, 5, 0.1); tone(110, 98, 0.3, 'triangle', 0.03, 0.42); }],   // Печь-погорелица: the iron door creaks open
    stovedraw:  [900, () => { hiss(0, 3.1, 'bandpass', 420, 0.07, 0.9, 0.5); hiss(0.1, 2.9, 'lowpass', 190, 0.08, 0.7, 0.4); tone(65, 98, 2.8, 'sawtooth', 0.012, 0.1); }],   // the draught howls in the chimney
    stovegulp0: [45, () => { tone(150, 260, 0.1, 'sine', 0.045); hiss(0, 0.1, 'bandpass', 900, 0.03, 1.2); }],   // a mouthful…
    stovegulp1: [45, () => { tone(178, 310, 0.1, 'sine', 0.045); hiss(0, 0.1, 'bandpass', 1050, 0.03, 1.2); }],
    stovegulp2: [45, () => { tone(212, 370, 0.1, 'sine', 0.045); hiss(0, 0.1, 'bandpass', 1200, 0.03, 1.2); }],
    stovegulp3: [45, () => { tone(252, 440, 0.1, 'sine', 0.045); tone(504, 880, 0.08, 'triangle', 0.012); hiss(0, 0.1, 'bandpass', 1400, 0.03, 1.2); }],   // …one too many
    stoveshut:  [300, () => { tone(140, 62, 0.22, 'sine', 0.07); tone(523, 494, 0.3, 'triangle', 0.018); tone(784, 760, 0.18, 'square', 0.006); hiss(0, 0.12, 'bandpass', 2100, 0.04, 1.4); hiss(0.2, 1, 'bandpass', 700, 0.016, 2, 0.2); }],   // the door slams, the fire crackles behind it
    stoveloaf:  [70, () => { tone(330, 660, 0.12, 'sine', 0.036); tone(988, 1320, 0.08, 'triangle', 0.01, 0.04); hiss(0, 0.12, 'highpass', 2600, 0.014, 0.8); }],   // a loaf pops out
    loafland:   [70, () => { tone(220, 130, 0.08, 'sine', 0.034); hiss(0, 0.06, 'lowpass', 900, 0.03, 0.8); }],
    loaf:       [90, () => { hiss(0, 0.05, 'bandpass', 2400, 0.05, 1.2); hiss(0.08, 0.06, 'bandpass', 1900, 0.044, 1.2); [[523, 0.06], [659, 0.14], [784, 0.22]].forEach(([f, d]) => tone(f, f, 0.18, 'triangle', 0.024, d)); }],   // a crust that crunches, and it is warm inside
    stovespit:  [80, () => { tone(420, 130, 0.14, 'square', 0.014); hiss(0, 0.2, 'bandpass', 1300, 0.05, 1); }],   // hungry: she spits a coal
    coalhit:    [70, () => { tone(180, 60, 0.16, 'sine', 0.05); hiss(0, 0.3, 'highpass', 2400, 0.03, 0.8); hiss(0, 0.12, 'lowpass', 700, 0.05, 0.8); }],
    stovebite:  [300, () => { tone(110, 330, 0.16, 'sawtooth', 0.026); hiss(0, 0.3, 'bandpass', 2800, 0.05, 0.9); tone(330, 90, 0.26, 'square', 0.02, 0.16); }],   // burnt, and out he flies
    stovefull:  [500, () => { [[98, 0], [110, 0.24], [131, 0.46], [156, 0.66], [185, 0.84], [220, 1]].forEach(([f, d]) => tone(f, f * 1.12, 0.2, 'sawtooth', 0.02, d)); hiss(0, 1.3, 'bandpass', 2200, 0.02, 1.6, 0.5); [[0.1, 1700], [0.5, 2100], [0.8, 2500], [1.04, 2900]].forEach(([d, f]) => hiss(d, 0.05, 'highpass', f, 0.05, 0.8)); }],   // she has overeaten: the brickwork cracks
    stoveburst: [300, () => { tone(120, 34, 0.7, 'sine', 0.12); hiss(0, 0.7, 'lowpass', 620, 0.13, 0.7); hiss(0, 0.2, 'highpass', 2000, 0.05, 0.7); [[640, 0.2], [520, 0.3], [700, 0.36], [430, 0.46], [580, 0.6]].forEach(([f, d]) => { tone(f, f * 0.6, 0.06, 'square', 0.012, d); hiss(d, 0.05, 'bandpass', 1800, 0.03, 1); }); }],   // brick from brick
    flxcome:    [900, () => { hiss(0, 0.9, 'highpass', 5200, 0.012, 0.8, 0.4); for (let i = 0; i < 12; i++) tone(4200, 4100, 0.03, 'square', 0.003, i * 0.06); tone(294, 392, 0.8, 'sine', 0.02); tone(587, 784, 0.7, 'triangle', 0.008, 0.14); }],   // Полудница: the air shimmers, crickets chirr, noon comes over the rye
    flxask:     [900, () => { [392, 494, 587].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.02, i * 0.12)); tone(784, 880, 0.4, 'sine', 0.014, 0.4); tone(196, 196, 0.7, 'sine', 0.025); }],   // she asks
    flxtell0:   [120, () => { tone(392, 392, 0.32, 'triangle', 0.032); tone(784, 784, 0.16, 'sine', 0.01, 0.02); tone(196, 196, 0.3, 'sine', 0.02); hiss(0, 0.2, 'bandpass', 2400, 0.03, 0.8); hiss(0.06, 0.24, 'highpass', 5000, 0.012, 0.8); }],   // a sign told, each a step higher; the flax rustles up
    flxtell1:   [120, () => { tone(440, 440, 0.32, 'triangle', 0.032); tone(880, 880, 0.16, 'sine', 0.01, 0.02); tone(220, 220, 0.3, 'sine', 0.02); hiss(0, 0.2, 'bandpass', 2600, 0.03, 0.8); hiss(0.06, 0.24, 'highpass', 5000, 0.012, 0.8); }],
    flxtell2:   [120, () => { tone(494, 494, 0.32, 'triangle', 0.032); tone(988, 988, 0.16, 'sine', 0.01, 0.02); tone(247, 247, 0.3, 'sine', 0.02); hiss(0, 0.2, 'bandpass', 2800, 0.03, 0.8); hiss(0.06, 0.24, 'highpass', 5000, 0.012, 0.8); }],
    flxtell3:   [120, () => { tone(587, 587, 0.32, 'triangle', 0.032); tone(1174, 1174, 0.16, 'sine', 0.01, 0.02); tone(293.5, 293.5, 0.3, 'sine', 0.02); hiss(0, 0.2, 'bandpass', 3000, 0.03, 0.8); hiss(0.06, 0.24, 'highpass', 5000, 0.012, 0.8); }],
    flxtell4:   [120, () => { tone(659, 659, 0.32, 'triangle', 0.032); tone(1318, 1318, 0.16, 'sine', 0.01, 0.02); tone(329.5, 329.5, 0.3, 'sine', 0.02); hiss(0, 0.2, 'bandpass', 3200, 0.03, 0.8); hiss(0.06, 0.24, 'highpass', 5000, 0.012, 0.8); }],
    flxtell5:   [120, () => { tone(784, 784, 0.32, 'triangle', 0.032); tone(1568, 1568, 0.16, 'sine', 0.01, 0.02); tone(392, 392, 0.3, 'sine', 0.02); hiss(0, 0.2, 'bandpass', 3400, 0.03, 0.8); hiss(0.06, 0.24, 'highpass', 5000, 0.012, 0.8); }],
    flxtell6:   [120, () => { tone(988, 988, 0.32, 'triangle', 0.032); tone(1976, 1976, 0.16, 'sine', 0.01, 0.02); tone(494, 494, 0.3, 'sine', 0.02); hiss(0, 0.2, 'bandpass', 3600, 0.03, 0.8); hiss(0.06, 0.24, 'highpass', 5000, 0.012, 0.8); }],
    flxdone:    [900, () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.4, 'triangle', 0.02, i * 0.06)); [392, 587].forEach(f => tone(f, f, 0.7, 'sine', 0.018)); }],   // the tale is told out
    flxreap:    [500, () => { hiss(0, 0.7, 'bandpass', 1100, 0.09, 0.8, 0.12); hiss(0.05, 0.6, 'highpass', 4600, 0.03, 0.8, 0.1); tone(1568, 1175, 0.6, 'triangle', 0.016); tone(150, 70, 0.6, 'sine', 0.06); }],   // the great sickle goes round
    flxshirt:   [600, () => { hiss(0, 0.26, 'lowpass', 1400, 0.05, 0.7); [587, 784, 988].forEach((f, i) => tone(f, f, 0.34, 'triangle', 0.016, 0.2 + i * 0.08)); }],   // linen over his head
    flxwrath:   [900, () => { tone(196, 98, 0.7, 'sawtooth', 0.03); tone(208, 104, 0.7, 'sawtooth', 0.022); hiss(0, 0.6, 'bandpass', 700, 0.06, 0.8); tone(880, 1320, 0.3, 'square', 0.012, 0.1); tone(70, 40, 0.5, 'sine', 0.08); }],   // the noon goes red
    flxup:      [300, () => { tone(1320, 2640, 0.3, 'triangle', 0.018); tone(1330, 2660, 0.3, 'square', 0.004); hiss(0, 0.4, 'highpass', 3600, 0.012, 0.8, 0.3); }],   // the sickle rings as it goes up
    flxslash:   [200, () => { hiss(0, 0.16, 'bandpass', 2200, 0.09, 0.9); tone(1760, 440, 0.14, 'triangle', 0.02); tone(140, 60, 0.18, 'sine', 0.05); }],   // and down
    flxgone:    [600, () => { tone(587, 294, 0.7, 'sine', 0.018); hiss(0, 0.8, 'highpass', 4800, 0.012, 0.8, 0.2); }],   // she has done
    shirthit:   [200, () => { hiss(0, 0.1, 'lowpass', 1200, 0.07, 0.7); tone(260, 180, 0.08, 'sine', 0.03); }],   // the linen takes a blow
    shirttear:  [300, () => { for (let i = 0; i < 5; i++) hiss(i * 0.04, 0.05, 'bandpass', 1800 + i * 400, 0.05, 1.2); tone(300, 140, 0.2, 'triangle', 0.02, 0.05); }],   // and tears
    jinshake:   [300, () => { for (let i = 0; i < 9; i++) tone(1500 + (i * 7 % 4) * 210, 1300, 0.05, 'square', 0.006 + i * 0.0006, i * 0.055); hiss(0, 0.5, 'highpass', 5200, 0.014, 0.8, 0.3); }],   // Джинн: the lamp rattles on the sand
    jinout:     [600, () => { hiss(0, 0.8, 'bandpass', 520, 0.06, 0.8, 0.3); tone(110, 330, 0.7, 'sine', 0.05); [[196, 0.42], [175, 0.6], [147, 0.78]].forEach(([f, d]) => { tone(f, f * 0.86, 0.13, 'sawtooth', 0.018, d); tone(f * 2, f * 1.7, 0.12, 'triangle', 0.01, d); }); }],   // out he pours, and laughs: ho, ho, ho
    jinup:      [300, () => { hiss(0, 0.7, 'bandpass', 380, 0.035, 0.9, 0.4); tone(165, 262, 0.6, 'triangle', 0.02); tone(247, 392, 0.5, 'sine', 0.008, 0.12); }],   // two great palms rise
    jinclap:    [250, () => { hiss(0, 0.05, 'bandpass', 1300, 0.12, 0.9); hiss(0.02, 0.24, 'lowpass', 900, 0.08, 0.7); tone(120, 46, 0.3, 'sine', 0.12); tone(420, 160, 0.07, 'square', 0.02); }],   // and clap
    jinsmite:   [250, () => { hiss(0, 0.05, 'bandpass', 1300, 0.12, 0.9); hiss(0.02, 0.3, 'lowpass', 900, 0.08, 0.7); tone(120, 42, 0.36, 'sine', 0.13); [587, 740, 880].forEach((f, i) => tone(f, f, 0.24, 'triangle', 0.018, 0.04 + i * 0.05)); }],   // the same, for the hero
    jinfall:    [300, () => { hiss(0, 0.5, 'bandpass', 900, 0.05, 0.9); tone(420, 90, 0.5, 'sine', 0.04); tone(1760, 1700, 0.2, 'triangle', 0.018, 0.42); tone(2330, 2280, 0.16, 'triangle', 0.01, 0.5); }],   // sucked back into the lamp, the lid clicks
    jinrub:     [300, () => { [0, 0.1, 0.2].forEach((d, i) => { hiss(d, 0.07, 'bandpass', 2600 + i * 500, 0.04, 2); tone(900 + i * 160, 1100 + i * 160, 0.06, 'triangle', 0.012, d); }); }],   // a sleeve over brass
    jinserve:   [900, () => { [440, 466, 554, 659, 698, 880].forEach((f, i) => { tone(f, f, 0.42, 'triangle', 0.02, i * 0.065); tone(f * 2, f * 2, 0.3, 'sine', 0.006, i * 0.065); }); tone(110, 165, 0.6, 'sine', 0.05); hiss(0, 0.5, 'bandpass', 700, 0.035, 0.8); }],   // «Слушаю и повинуюсь!»
    jinheal:    [400, () => { [554, 659, 880, 1109].forEach((f, i) => tone(f, f * 1.01, 0.34, 'sine', 0.024, i * 0.07)); hiss(0, 0.4, 'highpass', 5000, 0.01, 0.8, 0.2); }],
    jingold:    [400, () => { [1397, 1760, 1568, 2093, 1760, 2349].forEach((f, i) => tone(f, f, 0.09, 'triangle', 0.018, i * 0.06)); hiss(0.05, 0.35, 'highpass', 6200, 0.014, 0.8); }],
    jinbye:     [600, () => { [880, 698, 659, 554, 466, 440].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.015, i * 0.08)); hiss(0.1, 0.7, 'bandpass', 600, 0.035, 0.8, 0.3); tone(330, 990, 0.6, 'sine', 0.012, 0.2); }],   // free at last, up and away
    jingone:    [400, () => { hiss(0, 0.6, 'lowpass', 700, 0.05, 0.7, 0.2); tone(880, 440, 0.4, 'triangle', 0.012); }],   // the sand takes the lamp
    vlkstump:   [300, () => { hiss(0, 0.4, 'lowpass', 520, 0.06, 0.7); [[150, 0], [190, 0.12], [130, 0.22]].forEach(([f, d]) => tone(f, f * 0.7, 0.12, 'square', 0.012, d)); }],   // Волкодлак: an old stump grinds up through the leaves
    vlkstab:    [200, () => { tone(190, 70, 0.14, 'triangle', 0.07); hiss(0, 0.05, 'bandpass', 1700, 0.07, 1); tone(1480, 1430, 0.5, 'sine', 0.012, 0.02); tone(1496, 1420, 0.42, 'sine', 0.007, 0.03); }],   // the knife goes in and hums
    vlkflip:    [300, () => { hiss(0, 0.45, 'bandpass', 900, 0.034, 0.8); [262, 311, 370, 440].forEach((f, i) => tone(f, f * 1.2, 0.1, 'triangle', 0.02, i * 0.1)); }],   // head over heels
    vlkhowl:    [700, () => { bay(165, 330, 247, 0.95, 0.05); bay(167, 333, 245, 0.95, 0.022, 0.02); bay(330, 660, 494, 0.85, 0.008, 0.03); hiss(0, 0.2, 'lowpass', 500, 0.03, 0.8); }],   // and it is a wolf that stands there: a hoarse short howl
    vlkcrouch:  [400, () => { for (let i = 0; i < 6; i++) tone(88 - i * 4, 70 - i * 3, 0.1, 'sawtooth', 0.02, i * 0.08); tone(44, 40, 0.5, 'square', 0.008); }],   // a growl from the belly
    vlkspring:  [300, () => { hiss(0, 0.22, 'bandpass', 700, 0.04, 0.8); tone(210, 95, 0.2, 'sawtooth', 0.022); }],
    vlkbite:    [300, () => { hiss(0, 0.05, 'bandpass', 2200, 0.06, 1); tone(240, 70, 0.16, 'square', 0.03); hiss(0.07, 0.05, 'bandpass', 1500, 0.05, 1); }],   // the jaws
    vlkfall:    [250, () => { tone(520, 240, 0.22, 'triangle', 0.026); tone(100, 48, 0.24, 'sine', 0.06, 0.1); hiss(0.1, 0.14, 'lowpass', 600, 0.04, 0.8); }],   // a yelp and down it goes
    vlkrise:    [400, () => { tone(62, 104, 0.4, 'sawtooth', 0.024); tone(1480, 1520, 0.4, 'sine', 0.01, 0.05); hiss(0.2, 0.2, 'lowpass', 600, 0.03, 0.8); }],   // the knife hums, and it gets up
    vlkpull:    [300, () => { hiss(0, 0.16, 'highpass', 3400, 0.05, 0.8); [784, 1175, 1760].forEach((f, i) => tone(f, f * 1.02, 0.3, 'triangle', 0.024, i * 0.05)); }],   // out it comes, ringing
    vlkcut0:    [40, () => { hiss(0, 0.05, 'highpass', 3800, 0.03, 0.8); tone(880, 860, 0.12, 'triangle', 0.022); }],   // through one after another, each a note higher
    vlkcut1:    [40, () => { hiss(0, 0.05, 'highpass', 3900, 0.03, 0.8); tone(1047, 1020, 0.12, 'triangle', 0.022); }],
    vlkcut2:    [40, () => { hiss(0, 0.05, 'highpass', 4000, 0.03, 0.8); tone(1175, 1150, 0.12, 'triangle', 0.022); }],
    vlkcut3:    [40, () => { hiss(0, 0.05, 'highpass', 4100, 0.03, 0.8); tone(1319, 1290, 0.12, 'triangle', 0.022); }],
    vlkcut4:    [40, () => { hiss(0, 0.05, 'highpass', 4200, 0.03, 0.8); tone(1568, 1540, 0.12, 'triangle', 0.022); }],
    vlkdown:    [400, () => { tone(150, 44, 0.4, 'sine', 0.1); hiss(0, 0.1, 'bandpass', 1500, 0.06, 1); tone(659, 220, 0.5, 'triangle', 0.024, 0.05); [587, 740, 880, 1175].forEach((f, i) => tone(f, f, 0.34, 'triangle', 0.018, 0.2 + i * 0.07)); }],   // it has found its master
    vlkman:     [400, () => { [440, 370, 311, 262].forEach((f, i) => tone(f, f * 0.94, 0.12, 'triangle', 0.018, i * 0.09)); hiss(0, 0.3, 'lowpass', 700, 0.03, 0.8); }],   // the spell runs out
    vlkgone:    [300, () => { [[240, 0], [170, 0.08], [120, 0.18]].forEach(([f, d]) => tone(f, f * 0.6, 0.1, 'square', 0.012, d)); hiss(0.05, 0.3, 'lowpass', 900, 0.03, 0.8); }],   // the stump falls to rot
    // Костяной пожарный: a barrel set down, a pump that squeaks, canvas running out, water beating; a foot on the hose and the rubber groaning a fourth higher each time, a cork out of a bottle, a galop on the heads, a splash and a tuba that gives up
    hosset:     [300, () => { tone(140, 62, 0.16, 'sine', 0.09); hiss(0, 0.07, 'lowpass', 600, 0.09, 0.8); [0.16, 0.36, 0.56].forEach((d) => { tone(620, 880, 0.08, 'triangle', 0.02, d); tone(470, 330, 0.08, 'triangle', 0.018, d + 0.1); hiss(d + 0.1, 0.06, 'bandpass', 900, 0.03, 1.4); }); }],
    hosrun:     [300, () => { for (let i = 0; i < 9; i++) hiss(i * 0.05, 0.04, 'bandpass', 700 + i * 90, 0.045, 1.6); tone(196, 392, 0.4, 'triangle', 0.018); }],
    hosjet:     [300, () => { hiss(0, 0.8, 'bandpass', 1100, 0.1, 0.7, 0.12); tone(70, 150, 0.4, 'sine', 0.05); tone(1400, 700, 0.3, 'sine', 0.012); }],
    hoswater:   [350, () => { hiss(0, 0.75, 'bandpass', 1300, 0.042, 0.7, 0.2); hiss(0.1, 0.6, 'lowpass', 500, 0.034, 0.8, 0.2); }],
    hossting:   [200, () => { hiss(0, 0.24, 'bandpass', 1900, 0.09, 0.9, 0.01); tone(260, 120, 0.14, 'sine', 0.06); }],
    hoshiss:    [120, () => { hiss(0, 0.4, 'highpass', 3600, 0.045, 0.8, 0.03); }],
    hosstep:    [200, () => { tone(330, 190, 0.12, 'sawtooth', 0.022); tone(240, 420, 0.14, 'triangle', 0.03, 0.08); hiss(0, 0.16, 'bandpass', 900, 0.06, 1.2); tone(494, 659, 0.12, 'triangle', 0.024, 0.34); tone(659, 988, 0.1, 'triangle', 0.024, 0.48); }],
    hosswell1:  [200, () => { tone(110, 143, 0.34, 'sawtooth', 0.016); tone(220, 293, 0.34, 'triangle', 0.034); for (let i = 0; i < 3; i++) hiss(0.05 + i * 0.06, 0.04, 'highpass', 3200, 0.03, 1); }],
    hosswell2:  [200, () => { tone(147, 191, 0.34, 'sawtooth', 0.016); tone(294, 391, 0.34, 'triangle', 0.034); for (let i = 0; i < 4; i++) hiss(0.05 + i * 0.06, 0.04, 'highpass', 3200, 0.03, 1); }],
    hosswell3:  [200, () => { tone(196, 255, 0.34, 'sawtooth', 0.016); tone(392, 521, 0.34, 'triangle', 0.034); for (let i = 0; i < 5; i++) hiss(0.05 + i * 0.06, 0.04, 'highpass', 3200, 0.03, 1); }],
    hosleak:    [150, () => { hiss(0, 0.14, 'highpass', 2600, 0.04, 1); tone(1500, 2300, 0.07, 'sine', 0.008); }],
    hossquirt:  [300, () => { hiss(0, 0.1, 'bandpass', 2200, 0.09, 1); for (let i = 0; i < 4; i++) { hiss(0.14 + i * 0.07, 0.05, 'bandpass', 1500 - i * 200, 0.05, 1.4); tone(300 - i * 30, 180, 0.05, 'triangle', 0.022, 0.14 + i * 0.07); } }],
    hostear:    [300, () => { tone(140, 620, 0.06, 'sine', 0.11); hiss(0, 0.05, 'highpass', 1800, 0.1, 0.8); hiss(0.05, 0.7, 'bandpass', 2000, 0.09, 0.8, 0.02); tone(500, 1700, 0.5, 'triangle', 0.03, 0.05); [523, 659, 784].forEach((v, i) => tone(v, v, 0.07, 'triangle', 0.026, 0.1 + i * 0.07)); }],
    hoswhiz:    [200, () => { hiss(0, 0.34, 'bandpass', 1700, 0.05, 1.4, 0.05); tone(700, 380, 0.3, 'triangle', 0.016); }],
    hosbonk0:   [50, () => { tone(392, 388, 0.11, 'triangle', 0.034); tone(784, 776, 0.08, 'square', 0.008, 0.01); tone(190, 84, 0.1, 'sine', 0.06); hiss(0.01, 0.07, 'bandpass', 1500, 0.045, 1.2); }],
    hosbonk1:   [50, () => { tone(494, 489, 0.11, 'triangle', 0.034); tone(988, 978, 0.08, 'square', 0.008, 0.01); tone(190, 84, 0.1, 'sine', 0.06); hiss(0.01, 0.07, 'bandpass', 1620, 0.045, 1.2); }],
    hosbonk2:   [50, () => { tone(587, 581, 0.11, 'triangle', 0.034); tone(1174, 1162, 0.08, 'square', 0.008, 0.01); tone(190, 84, 0.1, 'sine', 0.06); hiss(0.01, 0.07, 'bandpass', 1740, 0.045, 1.2); }],
    hosbonk3:   [50, () => { tone(784, 776, 0.11, 'triangle', 0.034); tone(1568, 1552, 0.08, 'square', 0.008, 0.01); tone(190, 84, 0.1, 'sine', 0.06); hiss(0.01, 0.07, 'bandpass', 1860, 0.045, 1.2); }],
    hosbonk4:   [50, () => { tone(740, 733, 0.11, 'triangle', 0.034); tone(1480, 1465, 0.08, 'square', 0.008, 0.01); tone(190, 84, 0.1, 'sine', 0.06); hiss(0.01, 0.07, 'bandpass', 1980, 0.045, 1.2); }],
    hosbonk5:   [50, () => { tone(784, 776, 0.11, 'triangle', 0.034); tone(1568, 1552, 0.08, 'square', 0.008, 0.01); tone(190, 84, 0.1, 'sine', 0.06); hiss(0.01, 0.07, 'bandpass', 2100, 0.045, 1.2); }],
    hosbonk6:   [50, () => { tone(880, 871, 0.11, 'triangle', 0.034); tone(1760, 1742, 0.08, 'square', 0.008, 0.01); tone(190, 84, 0.1, 'sine', 0.06); hiss(0.01, 0.07, 'bandpass', 2220, 0.045, 1.2); }],
    hosbonk7:   [50, () => { tone(988, 978, 0.11, 'triangle', 0.034); tone(1976, 1956, 0.08, 'square', 0.008, 0.01); tone(190, 84, 0.1, 'sine', 0.06); hiss(0.01, 0.07, 'bandpass', 2340, 0.045, 1.2); }],
    hosplop:    [300, () => { hiss(0, 0.5, 'bandpass', 900, 0.12, 0.7, 0.01); tone(200, 60, 0.24, 'sine', 0.1); for (let i = 0; i < 5; i++) tone(900 + (i * 7) % 5 * 180, 1300 + (i * 3) % 4 * 160, 0.05, 'sine', 0.018, 0.2 + i * 0.06); [[233, 0.5], [220, 0.72], [208, 0.94]].forEach(([f, d]) => tone(f / 2, f / 2 * 0.97, 0.22, 'sawtooth', 0.026, d)); }],
    hospack:    [300, () => { for (let i = 0; i < 8; i++) hiss(i * 0.09, 0.05, 'bandpass', 1400 - i * 90, 0.036, 1.6); tone(330, 165, 0.7, 'triangle', 0.016); }],
    hosoff:     [200, () => { [0, 0.08, 0.14, 0.24].forEach((d, i) => tone(300 - i * 40, 160, 0.07, 'triangle', 0.034, d)); hiss(0, 0.3, 'lowpass', 900, 0.07, 0.8); }],
    // Мумия-размотайка: linen whistling through the air, a snake charmer's scale that climbs with every turn, a lullaby on a music box as she winds him up, a trombone for the drawers
    mumaim:     [300, () => { [0, 0.16, 0.32].forEach((d) => { hiss(d, 0.14, 'bandpass', 900, 0.04, 2.2, 0.05); tone(233, 262, 0.12, 'triangle', 0.016, d); }); }],
    mumthrow:   [200, () => { hiss(0, 0.34, 'bandpass', 1700, 0.07, 1.2, 0.05); tone(330, 740, 0.3, 'triangle', 0.02); }],
    mummiss:    [300, () => { hiss(0, 0.08, 'lowpass', 700, 0.07, 0.8); tone(247, 185, 0.16, 'triangle', 0.024, 0.05); tone(208, 156, 0.2, 'triangle', 0.02, 0.2); }],
    mumtie:     [300, () => { hiss(0, 0.05, 'highpass', 2200, 0.07, 0.8); tone(880, 440, 0.07, 'square', 0.014); [392, 415, 392].forEach((v, i) => tone(v, v, 0.07, 'triangle', 0.03, 0.06 + i * 0.07)); tone(120, 70, 0.14, 'sine', 0.06); }],
    mumtaut:    [300, () => { tone(98, 196, 0.16, 'triangle', 0.05); tone(392, 784, 0.12, 'sine', 0.02, 0.06); hiss(0.02, 0.22, 'bandpass', 2400, 0.04, 1.6, 0.06); }],
    mumcoil0:   [60, () => { hiss(0, 0.16, 'bandpass', 1200, 0.055, 1.6, 0.03); tone(294, 303, 0.13, 'triangle', 0.03); tone(441, 450, 0.1, 'triangle', 0.016, 0.07); tone(150, 70, 0.1, 'sine', 0.045); }],
    mumcoil1:   [60, () => { hiss(0, 0.16, 'bandpass', 1460, 0.055, 1.6, 0.03); tone(330, 340, 0.13, 'triangle', 0.03); tone(495, 505, 0.1, 'triangle', 0.016, 0.07); tone(162, 70, 0.1, 'sine', 0.045); }],
    mumcoil2:   [60, () => { hiss(0, 0.16, 'bandpass', 1720, 0.055, 1.6, 0.03); tone(349, 359, 0.13, 'triangle', 0.03); tone(524, 534, 0.1, 'triangle', 0.016, 0.07); tone(174, 70, 0.1, 'sine', 0.045); }],
    mumcoil3:   [60, () => { hiss(0, 0.16, 'bandpass', 1980, 0.055, 1.6, 0.03); tone(440, 453, 0.13, 'triangle', 0.03); tone(660, 673, 0.1, 'triangle', 0.016, 0.07); tone(186, 70, 0.1, 'sine', 0.045); }],
    mumcoil4:   [60, () => { hiss(0, 0.16, 'bandpass', 2240, 0.055, 1.6, 0.03); tone(494, 509, 0.13, 'triangle', 0.03); tone(741, 756, 0.1, 'triangle', 0.016, 0.07); tone(198, 70, 0.1, 'sine', 0.045); }],
    mumcoil5:   [60, () => { hiss(0, 0.16, 'bandpass', 2500, 0.055, 1.6, 0.03); tone(554, 571, 0.13, 'triangle', 0.03); tone(831, 848, 0.1, 'triangle', 0.016, 0.07); tone(210, 70, 0.1, 'sine', 0.045); }],
    mumcoil6:   [60, () => { hiss(0, 0.16, 'bandpass', 2760, 0.055, 1.6, 0.03); tone(659, 679, 0.13, 'triangle', 0.03); tone(988, 1008, 0.1, 'triangle', 0.016, 0.07); tone(222, 70, 0.1, 'sine', 0.045); }],
    mumtrip:    [60, () => { tone(180, 82, 0.1, 'sine', 0.05); tone(700, 520, 0.05, 'triangle', 0.018, 0.02); hiss(0.04, 0.06, 'lowpass', 900, 0.05, 0.8); }],
    mumwind0:   [200, () => { [523, 659, 523].forEach((v, i) => tone(v, v * 1.002, 0.2, 'sine', 0.022, i * 0.16)); [0, 0.24].forEach((d) => hiss(d, 0.16, 'bandpass', 1500, 0.024, 1.4, 0.04)); }],
    mumwind1:   [200, () => { [587, 698, 587].forEach((v, i) => tone(v, v * 1.002, 0.2, 'sine', 0.022, i * 0.16)); [0, 0.24].forEach((d) => hiss(d, 0.16, 'bandpass', 1700, 0.024, 1.4, 0.04)); }],
    mumwind2:   [200, () => { [659, 784, 659].forEach((v, i) => tone(v, v * 1.002, 0.2, 'sine', 0.022, i * 0.16)); [0, 0.24].forEach((d) => hiss(d, 0.16, 'bandpass', 1900, 0.024, 1.4, 0.04)); }],
    mumwind3:   [200, () => { [698, 880, 698].forEach((v, i) => tone(v, v * 1.002, 0.2, 'sine', 0.022, i * 0.16)); [0, 0.24].forEach((d) => hiss(d, 0.16, 'bandpass', 2100, 0.024, 1.4, 0.04)); }],
    mumswad:    [300, () => { hiss(0, 0.3, 'bandpass', 1300, 0.06, 1, 0.03); tone(160, 92, 0.2, 'sine', 0.06); [784, 659, 784, 523].forEach((v, i) => tone(v, v * 1.002, 0.24, 'sine', 0.024, 0.12 + i * 0.2)); }],
    mumtear:    [300, () => { for (let i = 0; i < 7; i++) hiss(i * 0.035, 0.03, 'bandpass', 1100 + i * 330, 0.06, 1.8); tone(240, 520, 0.2, 'triangle', 0.026, 0.06); }],
    mumloose:   [300, () => { hiss(0, 0.26, 'lowpass', 1100, 0.04, 0.8); tone(330, 196, 0.24, 'triangle', 0.018); }],
    mumbare:    [400, () => { for (let i = 0; i < 6; i++) tone(1250 - i * 110, 900, 0.035, 'square', 0.01, i * 0.05); [[311, 0.3], [294, 0.52], [277, 0.74]].forEach(([f, d]) => tone(f, f * 0.97, 0.2, 'sawtooth', 0.02, d)); tone(262, 220, 0.5, 'sawtooth', 0.022, 0.96); }],
    mumlaugh:   [400, () => { for (let i = 0; i < 12; i++) { const b = 230 + (i * 5) % 4 * 58 - i * 6; tone(b, b * 0.82, 0.07, 'triangle', 0.026, 0.06 + i * 0.075); if (i % 3 === 0) hiss(0.06 + i * 0.075, 0.05, 'bandpass', 1300, 0.024, 1.6); } }],
    mumdress:   [300, () => { [0, 0.2, 0.4, 0.6].forEach((d) => hiss(d, 0.16, 'bandpass', 1500, 0.034, 1.4, 0.05)); [294, 349, 440, 587].forEach((v, i) => tone(v, v * 1.01, 0.12, 'triangle', 0.02, i * 0.2)); }],
    // Горностай-фигурист: blades of bone on ice, a waltz a quarter at a time, the floe going over
    ermjump:    [300, () => { hiss(0, 0.12, 'bandpass', 3600, 0.04, 1.4); tone(520, 1180, 0.34, 'triangle', 0.024, 0.05); hiss(0.1, 0.4, 'bandpass', 1800, 0.018, 1); }],
    ermland:    [300, () => { hiss(0, 0.09, 'highpass', 3000, 0.06, 0.8); tone(1500, 1100, 0.07, 'triangle', 0.02); tone(140, 80, 0.12, 'sine', 0.05); }],
    ermcut0:    [200, () => { hiss(0, 0.7, 'bandpass', 2700, 0.034, 2.2, 0.1); tone(523, 526, 0.16, 'triangle', 0.024); tone(784, 788, 0.1, 'triangle', 0.016, 0.24); tone(784, 788, 0.1, 'triangle', 0.016, 0.48); }],
    ermcut1:    [200, () => { hiss(0, 0.7, 'bandpass', 3000, 0.036, 2.2, 0.1); tone(587, 590, 0.16, 'triangle', 0.025); tone(880, 884, 0.1, 'triangle', 0.017, 0.24); tone(880, 884, 0.1, 'triangle', 0.017, 0.48); }],
    ermcut2:    [200, () => { hiss(0, 0.7, 'bandpass', 3300, 0.04, 2.2, 0.1); tone(698, 702, 0.16, 'triangle', 0.028); tone(1047, 1051, 0.1, 'triangle', 0.019, 0.24); tone(1047, 1051, 0.1, 'triangle', 0.019, 0.48); }],
    ermcut3:    [200, () => { hiss(0, 0.75, 'bandpass', 3700, 0.046, 2.2, 0.1); tone(880, 885, 0.14, 'triangle', 0.03); [0.2, 0.4, 0.6].forEach((d) => tone(1319, 1326, 0.09, 'square', 0.009, d)); tone(98, 130, 0.7, 'sine', 0.03); }],
    ermshut:    [300, () => { hiss(0, 0.05, 'highpass', 2400, 0.08, 0.8); for (let i = 0; i < 6; i++) { const d = i * 0.045; hiss(d, 0.03, 'bandpass', 1500 + i * 420, 0.05, 2.4); tone(1700 - i * 170, 600, 0.05, 'square', 0.007, d); } tone(95, 48, 0.3, 'sine', 0.08); }],
    ermtip:     [300, () => { tone(120, 34, 0.7, 'sine', 0.1); hiss(0, 0.6, 'lowpass', 900, 0.09, 0.9, 0.04); hiss(0.12, 0.7, 'bandpass', 2100, 0.05, 0.8, 0.08); for (let i = 0; i < 7; i++) tone(260 + i * 60, 110, 0.12, 'sine', 0.02, 0.1 + i * 0.06); }],
    ermsoak:    [300, () => { hiss(0, 0.3, 'lowpass', 1300, 0.08, 0.9); tone(300, 90, 0.24, 'sine', 0.05); for (let i = 0; i < 6; i++) tone(1900 + i % 2 * 260, 1700, 0.03, 'square', 0.007, 0.28 + i * 0.05); }],
    ermfreeze:  [500, () => { [2093, 2637, 3136, 2794].forEach((v, i) => tone(v, v * 1.01, 0.18, 'sine', 0.011, i * 0.11)); hiss(0, 0.6, 'highpass', 4200, 0.014, 0.8, 0.2); }],
    ermtrip:    [300, () => { tone(210, 90, 0.12, 'sine', 0.07); hiss(0, 0.08, 'bandpass', 1400, 0.05, 1); for (let i = 0; i < 9; i++) tone(1320 - i * 90, 1100 - i * 90, 0.06, 'triangle', 0.024, 0.06 + i * 0.075); hiss(0.05, 0.9, 'bandpass', 2300, 0.034, 1.6); }],
    ermbowl:    [60, () => { tone(620, 430, 0.07, 'triangle', 0.034); tone(190, 80, 0.12, 'sine', 0.055); hiss(0, 0.04, 'bandpass', 1700, 0.05, 1.6); }],
    ermdown:    [400, () => { tone(150, 60, 0.18, 'sine', 0.05); [1568, 1760, 1568, 1760].forEach((v, i) => tone(v, v * 0.98, 0.09, 'sine', 0.014, 0.12 + i * 0.12)); }],
    ermmarks:   [400, () => { [0, 0.14, 0.28].forEach((d) => { tone(330, 300, 0.05, 'triangle', 0.03, d); hiss(d, 0.03, 'bandpass', 2000, 0.03, 1.4); }); tone(659, 662, 0.14, 'triangle', 0.02, 0.42); tone(784, 788, 0.22, 'triangle', 0.02, 0.54); }],
    ermsix:     [400, () => { [0, 0.14, 0.28].forEach((d) => { tone(330, 300, 0.05, 'triangle', 0.03, d); hiss(d, 0.03, 'bandpass', 2000, 0.03, 1.4); }); [784, 988, 1175, 1568].forEach((v, i) => tone(v, v * 1.005, 0.16, 'triangle', 0.03, 0.42 + i * 0.09)); tone(1568, 1576, 0.4, 'sine', 0.024, 0.78); hiss(0.45, 1.1, 'bandpass', 1900, 0.03, 0.6, 0.3); }],
    // Рак-свистун: mud, a long breath in, a clay whistle with a pea in it
    rakdig:     [400, () => { for (let i = 0; i < 6; i++) { const d = i * 0.11; tone(90 + i * 14, 52, 0.13, 'sine', 0.05, d); hiss(d, 0.1, 'lowpass', 520 + i * 90, 0.045, 1.6); } tone(220, 330, 0.5, 'triangle', 0.014, 0.3); }],
    rakpuff0:   [300, () => { hiss(0, 0.8, 'bandpass', 900, 0.03, 1.8); hiss(0.4, 0.6, 'bandpass', 1500, 0.03, 2); tone(180, 300, 0.9, 'sine', 0.018); }],
    rakpuff1:   [300, () => { hiss(0, 0.8, 'bandpass', 1050, 0.033, 1.8); hiss(0.4, 0.6, 'bandpass', 1750, 0.033, 2); tone(202, 340, 0.9, 'sine', 0.02); }],
    rakpuff2:   [300, () => { hiss(0, 0.8, 'bandpass', 1200, 0.037, 1.8); hiss(0.4, 0.6, 'bandpass', 2000, 0.037, 2); tone(227, 420, 0.9, 'sine', 0.022); tone(110, 116, 0.8, 'square', 0.005, 0.1); }],
    rakwhistle0: [300, () => { for (let i = 0; i < 9; i++) tone(i % 2 > 0 ? 1480 : 1660, i % 2 > 0 ? 1500 : 1640, 0.055, 'triangle', 0.03, i * 0.05); tone(1568, 1420, 0.22, 'sine', 0.032, 0.45); hiss(0, 0.6, 'bandpass', 3000, 0.022, 1.2); tone(320, 120, 0.4, 'sine', 0.035); }],
    rakwhistle1: [300, () => { for (let i = 0; i < 10; i++) tone(i % 2 > 0 ? 1660 : 1865, i % 2 > 0 ? 1680 : 1845, 0.055, 'triangle', 0.032, i * 0.048); tone(1760, 1590, 0.24, 'sine', 0.034, 0.48); hiss(0, 0.65, 'bandpass', 3300, 0.024, 1.2); tone(340, 115, 0.42, 'sine', 0.04); }],
    rakwhistle2: [300, () => { for (let i = 0; i < 13; i++) tone(i % 2 > 0 ? 1865 : 2093, i % 2 > 0 ? 1885 : 2073, 0.055, 'triangle', 0.034, i * 0.046); tone(2093, 1480, 0.36, 'sine', 0.036, 0.6); hiss(0, 0.8, 'bandpass', 3700, 0.028, 1.1); tone(380, 90, 0.6, 'sine', 0.055); }],
    rakoff:     [400, () => { tone(620, 170, 0.4, 'triangle', 0.024); hiss(0.05, 0.35, 'lowpass', 900, 0.04, 1); tone(110, 48, 0.2, 'sine', 0.06, 0.4); hiss(0.4, 0.14, 'lowpass', 620, 0.05, 1.4); }],
    rakshove:   [400, () => { tone(150, 52, 0.18, 'sine', 0.08); [880, 660, 494, 370, 277].forEach((v, i) => tone(v, v * 0.8, 0.09, 'triangle', 0.028, 0.06 + i * 0.07)); for (let i = 0; i < 5; i++) hiss(0.1 + i * 0.07, 0.03, 'bandpass', 1900 - i * 190, 0.04, 2.4); tone(1319, 1568, 0.16, 'sine', 0.03, 0.46); tone(1976, 1960, 0.3, 'sine', 0.024, 0.58); }],
    rakmine0:   [200, () => { [1047, 1319, 1568].forEach((v, i) => tone(v, v * 1.01, 0.12, 'triangle', 0.034, i * 0.07)); tone(1568, 1590, 0.3, 'sine', 0.03, 0.2); hiss(0, 0.4, 'bandpass', 2600, 0.022, 1); tone(260, 96, 0.36, 'sine', 0.05); }],
    rakmine1:   [200, () => { [1175, 1480, 1760].forEach((v, i) => tone(v, v * 1.01, 0.12, 'triangle', 0.034, i * 0.07)); tone(1760, 1785, 0.3, 'sine', 0.03, 0.2); hiss(0, 0.4, 'bandpass', 2900, 0.022, 1); tone(290, 100, 0.36, 'sine', 0.05); }],
    rakmine2:   [200, () => { [1319, 1661, 1976, 2637].forEach((v, i) => tone(v, v * 1.01, 0.13, 'triangle', 0.036, i * 0.07)); tone(2637, 2660, 0.42, 'sine', 0.026, 0.27); hiss(0, 0.5, 'bandpass', 3300, 0.024, 1); tone(330, 90, 0.44, 'sine', 0.06); }],
    rakcrack:   [300, () => { hiss(0, 0.04, 'highpass', 2600, 0.06, 0.8); tone(1850, 900, 0.06, 'square', 0.01); [2200, 1700, 1350].forEach((v, i) => tone(v, v * 0.7, 0.06, 'triangle', 0.02, 0.05 + i * 0.045)); }],
    rakhit:     [250, () => { tone(210, 70, 0.17, 'sine', 0.07); tone(600, 380, 0.09, 'triangle', 0.02); hiss(0, 0.08, 'bandpass', 1500, 0.04, 0.9); }],
    // Кружевница: wooden bobbins knocking on one another, silk under strain
    lacup:      [400, () => { for (let i = 0; i < 9; i++) { const d = i * 0.065; tone(1180 + (i * 5 % 4) * 170, 900, 0.04, 'triangle', 0.026, d); hiss(d, 0.03, 'bandpass', 2400 + (i % 3) * 500, 0.03, 2); } tone(392, 587, 0.5, 'sine', 0.014, 0.1); }],
    lacfly:     [300, () => { hiss(0, 0.3, 'bandpass', 2600, 0.045, 1.4); [0, 0.04, 0.08, 0.12].forEach((d, i) => tone(700 + i * 180, 1500 + i * 200, 0.16, 'sine', 0.012, d)); }],
    lachook:    [60, () => { tone(1320, 1280, 0.05, 'triangle', 0.02); tone(880, 660, 0.07, 'square', 0.006, 0.03); }],
    lacjerk:    [300, () => { [330, 415, 494, 622].forEach((v, i) => tone(v, v * 1.5, 0.24, 'sawtooth', 0.01, i * 0.02)); tone(196, 392, 0.3, 'triangle', 0.03); hiss(0.02, 0.2, 'highpass', 2600, 0.02, 0.8); }],   // four strings plucked at once
    lacgo:      [200, () => { hiss(0, 0.34, 'bandpass', 1300, 0.03, 0.9); tone(523, 262, 0.34, 'triangle', 0.022); tone(1047, 700, 0.1, 'square', 0.006); }],   // the rings stand still, down they come
    lacland:    [60, () => { tone(150, 58, 0.12, 'sine', 0.05); hiss(0, 0.07, 'lowpass', 900, 0.03, 0.8); tone(1100, 1000, 0.04, 'triangle', 0.01, 0.02); }],
    lacsnap0:   [60, () => { hiss(0, 0.05, 'highpass', 3200, 0.06, 0.8); tone(1568, 784, 0.05, 'square', 0.012); tone(1175, 1155, 0.3, 'triangle', 0.024, 0.04); tone(2350, 2320, 0.36, 'sine', 0.012, 0.09); }],
    lacsnap1:   [60, () => { hiss(0, 0.05, 'highpass', 3200, 0.06, 0.8); tone(1760, 880, 0.05, 'square', 0.012); tone(1319, 1299, 0.3, 'triangle', 0.024, 0.04); tone(2638, 2608, 0.36, 'sine', 0.012, 0.09); }],
    lacsnap2:   [60, () => { hiss(0, 0.05, 'highpass', 3200, 0.06, 0.8); tone(1976, 988, 0.05, 'square', 0.012); tone(1480, 1460, 0.3, 'triangle', 0.024, 0.04); tone(2960, 2930, 0.36, 'sine', 0.012, 0.09); }],
    lacsnap3:   [60, () => { hiss(0, 0.05, 'highpass', 3200, 0.06, 0.8); tone(2350, 1175, 0.05, 'square', 0.012); tone(1760, 1740, 0.3, 'triangle', 0.024, 0.04); tone(3520, 3490, 0.36, 'sine', 0.012, 0.09); }],
    lactangle:  [500, () => { for (let i = 0; i < 12; i++) { const d = i * 0.05; tone(1500 - i * 70, 700 - i * 20, 0.05, 'triangle', 0.022, d); hiss(d, 0.03, 'bandpass', 2800 - i * 130, 0.028, 1.6); } [659, 523, 415, 330].forEach((v, i) => tone(v, v * 0.94, 0.16, 'square', 0.009, 0.1 + i * 0.12)); tone(120, 50, 0.3, 'sine', 0.06, 0.55); }],
    lachit:     [250, () => { tone(180, 64, 0.2, 'sine', 0.07); hiss(0, 0.1, 'bandpass', 1300, 0.04, 0.8); tone(740, 520, 0.12, 'triangle', 0.016, 0.02); }],
    lacfall:    [400, () => { [0, 0.06, 0.13, 0.21].forEach((d, i) => { hiss(d, 0.04, 'highpass', 3000, 0.04, 0.8); tone(988 - i * 120, 330, 0.12, 'triangle', 0.018, d); tone(140 - i * 12, 52, 0.12, 'sine', 0.04, d + 0.08); }); }],
    lodhum:     [500, () => { [110, 111.6, 220.8].forEach((v, i) => tone(v, v * 1.35, 1.1, i > 0 ? 'triangle' : 'sawtooth', i > 0 ? 0.022 : 0.012)); tone(880, 1320, 1.05, 'sine', 0.006, 0.1); hiss(0.1, 1, 'bandpass', 2600, 0.01, 4, 0.3); }],   // Железняк: a hum that climbs, iron trembling to it
    lodfly:     [300, () => { hiss(0, 0.5, 'bandpass', 900, 0.034, 1.2, 0.3); tone(160, 520, 0.48, 'triangle', 0.02); }],   // it comes, faster and faster
    lodstick:   [50, () => { tone(1240, 1180, 0.16, 'triangle', 0.018); tone(2830, 2760, 0.1, 'sine', 0.008); hiss(0, 0.04, 'highpass', 3000, 0.02, 0.8); }],   // clank, onto his shell
    lodbonk:    [60, () => { tone(620, 380, 0.09, 'square', 0.012); tone(1710, 1650, 0.12, 'triangle', 0.012); }],   // a bucket on somebody's head
    lodhit:     [250, () => { tone(210, 80, 0.2, 'sine', 0.06); tone(940, 860, 0.24, 'triangle', 0.02); hiss(0, 0.08, 'bandpass', 1800, 0.03, 0.9); }],   // on his
    lodflip:    [500, () => { tone(520, 130, 0.22, 'sawtooth', 0.014); [147, 148.4].forEach(v => tone(v, v * 1.5, 0.8, 'triangle', 0.024, 0.16)); hiss(0.1, 0.8, 'bandpass', 1500, 0.014, 3, 0.4); }],   // the poles go over with a thud, the hum turned inside out
    lodcast:    [400, () => { tone(130, 44, 0.3, 'sine', 0.08); hiss(0, 0.3, 'bandpass', 1300, 0.05, 0.8); [1480, 1240, 1720, 1100].forEach((v, i) => tone(v, v * 0.8, 0.12, 'triangle', 0.01, i * 0.03)); }],   // off with the lot
    lodclink:   [60, () => { tone(1560, 1480, 0.09, 'triangle', 0.011); tone(2210, 2150, 0.06, 'sine', 0.006, 0.05); }],   // it drops and rolls
    lodpick:    [60, () => { tone(988, 988, 0.08, 'triangle', 0.018); tone(1480, 1480, 0.14, 'triangle', 0.016, 0.06); hiss(0, 0.03, 'highpass', 4000, 0.014, 0.8); }],   // into the hero's sack
    lodclean:   [400, () => { [784, 988, 1175, 1568].forEach((v, i) => tone(v, v, 0.18, 'triangle', 0.02, i * 0.07)); }],   // that was the last of it
    lodvain:    [500, () => { tone(150, 146, 0.3, 'sawtooth', 0.012); [330, 311, 262].forEach((v, i) => tone(v, v * 0.96, 0.22, 'triangle', 0.02, 0.28 + i * 0.2)); }],   // he hums, and nothing comes
    lodshed:    [300, () => { [1320, 1760, 1480, 1980, 1240].forEach((v, i) => tone(v, v * 0.96, 0.12, 'triangle', 0.012, i * 0.045)); hiss(0, 0.2, 'highpass', 3000, 0.02, 0.8); }],   // the lot tumbles off him
    mimebow:    [300, () => { [1318, 1175, 988, 784].forEach((v, i) => tone(v, v, 0.22, 'sine', 0.016, i * 0.08)); tone(392, 392, 0.4, 'triangle', 0.012, 0.32); hiss(0, 0.3, 'highpass', 6200, 0.005, 0.8); }],   // Передразница: a curtsy, a music box winding down
    mimestart:  [400, () => { [523, 659, 988].forEach((v, i) => { tone(v, v * 1.004, 0.7, 'sine', 0.018, i * 0.04); tone(v * 2.01, v * 2, 0.4, 'triangle', 0.005, i * 0.04); }); hiss(0, 0.5, 'bandpass', 5200, 0.012, 3, 0.1); }],   // the glass sings: she has his face now
    mimewaltz0: [120, () => { tone(262, 262, 0.2, 'triangle', 0.02); tone(1047, 1047, 0.14, 'sine', 0.01); }],   // one…
    mimewaltz1: [120, () => { tone(659, 659, 0.13, 'sine', 0.012); tone(784, 784, 0.13, 'sine', 0.009); }],   // …two…
    mimewaltz2: [120, () => { tone(659, 659, 0.12, 'sine', 0.01); tone(988, 988, 0.16, 'sine', 0.009); }],   // …three
    mimecut:    [70, () => { tone(2400, 1500, 0.09, 'triangle', 0.014); hiss(0, 0.08, 'highpass', 4200, 0.022, 0.8); }],   // a sharp edge through one of the crowd
    mimeting:   [110, () => { tone(2093, 2070, 0.12, 'sine', 0.009); tone(3520, 3500, 0.06, 'sine', 0.004); }],   // a blow glances off the crystal
    mimeshard:  [200, () => { tone(1568, 2350, 0.1, 'sine', 0.012); hiss(0.02, 0.16, 'bandpass', 3600, 0.014, 1.4); }],   // a splinter flung across the line
    mimebreak:  [500, () => { [784, 988, 1175, 1568, 1976].forEach((v, i) => tone(v, v, 0.34, 'triangle', 0.02, 0.06 + i * 0.06)); tone(196, 98, 0.3, 'sine', 0.03); }],   // the last crack: she goes to pieces on the crowd
    mimeburst:  [250, () => { hiss(0, 0.45, 'highpass', 3000, 0.05, 0.7); [3100, 2500, 3700, 2100, 2800].forEach((v, i) => tone(v, v * 0.7, 0.12, 'triangle', 0.012, i * 0.04)); hiss(0.1, 0.5, 'bandpass', 6400, 0.016, 2.4, 0.04); }],   // a window falling down a mineshaft
    mimebump:   [300, () => { tone(170, 60, 0.26, 'sine', 0.06); tone(740, 220, 0.14, 'square', 0.014); hiss(0, 0.14, 'lowpass', 900, 0.034, 0.8); }],   // he has walked into his own reflection
    mimetired:  [300, () => { tone(740, 494, 0.3, 'sine', 0.014); tone(494, 370, 0.34, 'triangle', 0.01, 0.24); hiss(0.1, 0.4, 'bandpass', 1400, 0.012, 1, 0.1); }],   // the dance is over, she is out of breath
    castlehop:  [140, () => { tone(96, 52, 0.09, 'sine', 0.026); hiss(0, 0.05, 'lowpass', 380, 0.014, 0.8); }],   // Каменная тура: a block of marble set down on the next square
    castleset:  [300, () => { hiss(0, 0.3, 'bandpass', 420, 0.02, 1.1, 0.05); tone(196, 196, 0.12, 'triangle', 0.018); tone(294, 294, 0.16, 'triangle', 0.018, 0.15); tone(370, 370, 0.3, 'triangle', 0.02, 0.3); }],   // she turns on her foot and takes aim: check!
    castlerun:  [300, () => { hiss(0, 0.7, 'lowpass', 520, 0.05, 0.9, 0.04); tone(58, 92, 0.6, 'sawtooth', 0.026); tone(61, 97, 0.6, 'square', 0.008, 0.02); }],   // off she goes, stone grinding on stone
    castlecrush: [90, () => { tone(150, 52, 0.1, 'square', 0.022); hiss(0, 0.07, 'bandpass', 900, 0.02, 1); }],   // one of the crowd goes under her
    castlejam:  [300, () => { tone(82, 34, 0.3, 'sine', 0.06); hiss(0, 0.2, 'lowpass', 600, 0.04, 0.8); tone(420, 380, 0.05, 'triangle', 0.01, 0.1); tone(400, 360, 0.05, 'triangle', 0.007, 0.2); }],   // she fetches up askew between the slabs, rocking
    castleup:   [300, () => { hiss(0, 0.2, 'bandpass', 520, 0.016, 1.2, 0.05); tone(110, 74, 0.1, 'sine', 0.024, 0.2); }],   // and works herself loose
    castlecrack: [400, () => { hiss(0, 0.4, 'highpass', 1500, 0.04, 0.7); [0, 0.05, 0.1].forEach((d, i) => tone(900 - i * 220, 180, 0.09, 'square', 0.018, d)); tone(70, 30, 0.5, 'sine', 0.06, 0.05); }],   // two of them head-on: marble splits
    castlehit:  [250, () => { tone(104, 42, 0.24, 'sine', 0.06); tone(480, 180, 0.1, 'square', 0.014); hiss(0, 0.1, 'lowpass', 700, 0.03, 0.8); }],   // right over the hero
    whirlup: [300, () => { [0, 0.12, 0.24].forEach((d, i) => tone(300 + i * 40, 220 + i * 40, 0.05, 'square', 0.008, d)); }],   // Каторжник: the chain clinks as the ball lifts
    whirl:   [400, () => { roar(0.35, 0.02, 0.6); tone(90, 160, 0.3, 'sawtooth', 0.01); }],   // up to speed: a heavy whoosh
    whirlswish: [140, () => { roar(0.16, 0.012, 0.9); }],   // each half turn
    whirlhit: [200, () => { tone(110, 50, 0.16, 'sine', 0.05); tone(520, 260, 0.08, 'square', 0.01); }],   // the ball strikes the hero
    whirlfoe: [80, () => { tone(160, 80, 0.08, 'sine', 0.03); tone(780, 500, 0.05, 'triangle', 0.008); }],   // ... or one of his own
    dizzy:   [400, () => { tone(60, 45, 0.2, 'sine', 0.05); [900, 1100, 1000].forEach((f, i) => tone(f, f * 1.05, 0.08, 'triangle', 0.006, 0.18 + i * 0.09)); }],   // the ball thuds down, he sees stars
    bump:    [70, () => { tone(150, 70, 0.07, 'sine', 0.03); tone(420, 300, 0.04, 'square', 0.004); }],
    bumpbig: [120, () => { tone(150, 60, 0.09, 'sine', 0.035); [700, 900, 620].forEach((f, i) => tone(f, f * 0.8, 0.05, 'triangle', 0.007, i * 0.045)); }],
    // Кузня: as a run opens the forged weapon rings under the hammer, a bright anvil clang and a spit of sparks a blow
    forge:  [500, () => anvil(0.3)],
    // Походный мешок: a buckle clicks, the flap rustles open, a soft two-note chime
    kitopen: [600, () => { tone(2200, 1600, 0.03, 'square', 0.008); scrape(0.22, 0.012); [523, 784].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.016, 0.16 + i * 0.1)); }],
    forge2: [500, () => { anvil(0.3); anvil(0.66, 1.12); }],
    // Сторожевой костёр: it catches with a whoosh and a crackle under a low horn note; the dead stamping on it, a
    // dull thud and a hiss of sparks; held, it roars up with a bright chord; trampled out, a long hiss of steam
    // Песчаная ладья: the wind brings it, a long gust and a creak of wood; aboard, a snap of rope and the sail filling;
    // the bow strikes, a dull wooden thud (a heavier crack through a crowd); the sail tears and the planks clatter down;
    // left alone, it hisses down into the sand
    sailup:    [800, () => { roar(1.1, 0.04, 0.5); tone(140, 190, 0.25, 'sawtooth', 0.006, 0.3); tone(190, 150, 0.2, 'sawtooth', 0.005, 0.55); }],
    sailboard: [400, () => { tone(900, 300, 0.05, 'square', 0.01); roar(0.6, 0.05, 1.2); [392, 523, 659].forEach((f, i) => tone(f, f * 1.01, 0.25, 'triangle', 0.008, 0.08 + i * 0.07)); }],
    ram:       [90, () => { tone(150, 70, 0.09, 'sine', 0.03); tone(420, 220, 0.05, 'square', 0.006); }],
    rambig:    [160, () => { tone(120, 50, 0.14, 'sine', 0.045); tone(380, 160, 0.08, 'square', 0.01); scrape(0.12, 0.012); }],
    sailend:   [600, () => { scrape(0.35, 0.03); for (let i = 0; i < 5; i++) tone(320 - i * 30, 200 - i * 20, 0.06, 'square', 0.008, 0.15 + i * 0.07); tone(110, 60, 0.3, 'sine', 0.03, 0.1); }],
    sailgone:  [600, () => { scrape(0.9, 0.018); tone(240, 120, 0.5, 'triangle', 0.006); }],
    // Сугробы: a shot buried in a bank of snow, a soft dull thump and a hiss of powder
    bankshot:      [120, () => { tone(160, 70, 0.08, 'sine', 0.03); scrape(0.14, 0.012); }],
    // Обережная борозда: the plough rises out of the rye with a soft wooden knock and a pale two-note chime; taken, a creak
    // and the share biting earth; a ring closed, a rising gold chord over a whoosh of flame (a fuller one through a crowd);
    // its time up, it crumbles with a dry rustle; left alone, the chime fades downward
    ploughup:      [800, () => { tone(180, 150, 0.08, 'square', 0.012); [659, 880].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.012, 0.12 + i * 0.14)); }],
    ploughtake:    [400, () => { tone(260, 180, 0.18, 'sawtooth', 0.006); scrape(0.3, 0.02); tone(110, 80, 0.14, 'sine', 0.03, 0.05); }],
    ploughring:    [250, () => { roar(0.45, 0.04, 0.6); [523, 659, 784].forEach((f, i) => tone(f, f * 1.01, 0.35, 'triangle', 0.012, i * 0.06)); }],
    ploughringbig: [250, () => { roar(0.7, 0.06, 0.8); [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.45, 'triangle', 0.015, i * 0.06)); tone(130, 65, 0.3, 'sine', 0.04); }],
    ploughend:     [600, () => { scrape(0.6, 0.016); tone(440, 220, 0.4, 'triangle', 0.008, 0.05); }],
    // Долгая тень: a warm low swell as the sun sinks, a soft dark thock as the shadow takes a walker's feet, a falling
    // fifth when it fades into the dusk
    lshadeup:      [800, () => { [196, 294, 392].forEach((f, i) => tone(f, f * 1.005, 1.2, 'triangle', 0.01, i * 0.18)); tone(98, 98, 1.4, 'sine', 0.02); }],
    icecrack:      [200, () => { tone(1800, 900, 0.05, 'square', 0.006); tone(2400, 1300, 0.04, 'square', 0.005, 0.07); tone(1500, 700, 0.05, 'square', 0.005, 0.15); }],   // Тонкий лёд: the sheet creaks under a heavy foot
    icebreak:      [150, () => { scrape(0.18, 0.02); tone(900, 200, 0.14, 'square', 0.014); tone(120, 60, 0.2, 'sine', 0.03, 0.04); }],   // it gives way
    icedunk:       [140, () => { puff(0.16, 0.018); tone(260, 90, 0.18, 'sine', 0.03); tone(700, 1200, 0.06, 'sine', 0.008, 0.08); }],   // a splash, a gulp
    rookdive:      [250, () => { tone(620, 380, 0.09, 'sawtooth', 0.01); tone(560, 340, 0.08, 'square', 0.006, 0.12); }],   // Грач на огонёк: a hoarse caw as it goes for the glow
    carrion:       [300, () => { tone(520, 300, 0.16, 'sawtooth', 0.016); tone(440, 260, 0.12, 'square', 0.01, 0.14); }],   // Падаль: a low croak as a vulture goes down to a carcass
    carrionland:   [200, () => { puff(0.1, 0.014); tone(160, 110, 0.07, 'triangle', 0.02); }],   // wings beating as it lands on the sand
    mothlit:       [220, () => { puff(0.12, 0.012); tone(500, 1300, 0.1, 'triangle', 0.007); tone(1800, 2600, 0.06, 'sine', 0.004, 0.05); }],   // Огнёвка catches fire: a soft whoosh and a crackle
    mothfire:      [110, () => { tone(220, 70, 0.2, 'sine', 0.04); puff(0.22, 0.03); tone(1300, 400, 0.08, 'sawtooth', 0.006, 0.02); }],   // and bursts: a dull pop and a rush of flame
    rookpeck:      [120, () => { tone(2600, 1800, 0.03, 'square', 0.01); puff(0.12, 0.01); }],   // the beak's tick, a flurry of feathers
    misfire:       [130, () => { tone(900, 1700, 0.05, 'triangle', 0.012); tone(320, 60, 0.16, 'square', 0.022, 0.03); puff(0.09, 0.012); tone(2400, 900, 0.07, 'sine', 0.005, 0.06); }],   // Осечка: the spell squeals and pops in the caster's hand
    lshadehold:    [150, () => { tone(140, 90, 0.12, 'sine', 0.035); tone(70, 55, 0.1, 'square', 0.006, 0.01); }],
    lshadeend:     [600, () => { [392, 262].forEach((f, i) => tone(f, f * 0.99, 0.6, 'triangle', 0.009, i * 0.2)); }],
    dwup:          [800, () => { puff(0.5, 0.012); tone(410, 370, 0.22, 'sine', 0.009, 0.12); tone(410, 360, 0.36, 'sine', 0.009, 0.44); }],   // Сухостой: it comes out of the mist, an owl hoots twice
    dwhit:         [150, () => { tone(260, 140, 0.07, 'square', 0.02); scrape(0.05, 0.02); tone(900, 600, 0.03, 'triangle', 0.006); }],   // a blow bites into the dead wood: a dry tock
    dwcreak:       [700, () => { tone(70, 96, 0.7, 'sawtooth', 0.02); tone(140, 118, 0.6, 'square', 0.006, 0.1); for (let i = 0; i < 4; i++) tone(1200 - i * 150, 900, 0.02, 'square', 0.004, 0.15 + i * 0.13); }],   // felled: the trunk groans, fibres crack
    dwfall:        [500, () => { tone(90, 30, 0.5, 'sine', 0.06); roar(0.5, 0.05, 0.2); scrape(0.4, 0.03); for (let i = 0; i < 5; i++) tone(2000 - i * 250, 1200, 0.02, 'square', 0.005, 0.05 + i * 0.05); }],   // it crashes down, twigs snapping
    dwgone:        [600, () => { puff(0.6, 0.012); [523, 392].forEach((f, i) => tone(f, f * 0.97, 0.4, 'triangle', 0.006, i * 0.18)); }],   // not felled, it sinks back into the mist
    sphup:         [900, () => { roar(1.2, 0.05, 0.4); puff(1.2, 0.03); tone(55, 82, 1.2, 'sawtooth', 0.02); tone(82, 82, 0.9, 'sine', 0.05, 0.4); [330, 349, 415, 494].forEach((f, i) => tone(f, f, 0.32, 'triangle', 0.012, 0.75 + i * 0.13)); }],   // Каменный сфинкс: it heaves up, the sand pours off it, an old tune
    sphask:        [500, () => { tone(98, 92, 0.24, 'square', 0.016); tone(110, 104, 0.2, 'square', 0.016, 0.26); tone(104, 147, 0.36, 'square', 0.018, 0.48); tone(208, 294, 0.36, 'triangle', 0.016, 0.48); [415, 494, 659].forEach((f, i) => tone(f, f, 0.3, 'sine', 0.012, 0.5 + i * 0.08)); }],   // a voice of stone asks, going up at the end
    sphstep:       [160, () => { tone(150, 100, 0.12, 'sine', 0.05); scrape(0.12, 0.02); tone(330, 660, 0.75, 'sine', 0.012, 0.05); }],   // the slab gives under his feet, the ring begins to fill
    sphyes0:       [500, () => { [330, 415, 494, 659].forEach((f, i) => tone(f, f, 0.4, 'triangle', 0.024, i * 0.07)); tone(165, 165, 0.5, 'sine', 0.03); }],   // right! each riddle rings higher
    sphyes1:       [500, () => { [415, 494, 659, 831].forEach((f, i) => tone(f, f, 0.4, 'triangle', 0.024, i * 0.07)); tone(208, 208, 0.5, 'sine', 0.03); }],
    sphyes2:       [600, () => { [494, 659, 831, 988, 1319].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.022, i * 0.07)); [165, 247, 330].forEach(f => tone(f, f, 0.8, 'sine', 0.02, 0.1)); }],
    sphgaze:       [400, () => { tone(220, 880, 0.18, 'sawtooth', 0.012); tone(1320, 660, 0.6, 'sine', 0.018, 0.12); tone(1326, 663, 0.6, 'sine', 0.014, 0.12); scrape(0.5, 0.025); }],   // its eyes blaze, the crowd goes to stone
    sphcrumble:    [400, () => { tone(220, 880, 0.18, 'sawtooth', 0.012); tone(1320, 660, 0.6, 'sine', 0.018, 0.12); scrape(0.4, 0.03); hiss(0.2, 0.9, 'highpass', 2600, 0.04, 0.8); hiss(0.25, 0.7, 'bandpass', 900, 0.03, 0.8); tone(120, 50, 0.4, 'sine', 0.05, 0.2); }],   // …and those it named run out into sand
    sphno:         [500, () => { tone(196, 185, 0.22, 'square', 0.022); tone(139, 98, 0.5, 'square', 0.024, 0.24); roar(0.7, 0.05, 0.3); }],   // wrong: it growls, a paw goes up
    sphslam:       [400, () => { tone(120, 32, 0.4, 'sine', 0.11); roar(0.35, 0.08, 0.02); hiss(0.05, 0.5, 'bandpass', 1200, 0.04, 0.7); for (let i = 0; i < 4; i++) tone(900 - i * 150, 500, 0.03, 'square', 0.008, 0.06 + i * 0.05); }],   // the paw comes down
    sphbow:        [900, () => { [165, 208, 247, 330].forEach((f, i) => tone(f, f, 1 - i * 0.1, 'triangle', 0.022, i * 0.1)); [659, 698, 831, 988].forEach((f, i) => tone(f, f, 0.4, 'sine', 0.014, 0.4 + i * 0.1)); }],   // all three: it bows its head
    sphgift:       [600, () => { tone(130, 60, 0.2, 'sine', 0.05); scrape(0.2, 0.02); [659, 831, 988, 1319].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.018, 0.08 + i * 0.07)); }],   // a chest between its paws
    sphbored:      [700, () => { tone(147, 98, 0.6, 'square', 0.014); tone(110, 73, 0.7, 'sine', 0.03, 0.3); puff(0.9, 0.03); }],   // a long sigh of sand, it has waited enough
    sphgone:       [600, () => { roar(0.8, 0.035, 0.05); hiss(0, 1, 'bandpass', 1100, 0.03, 0.7); tone(82, 41, 0.9, 'sine', 0.04); }],   // the sand closes over it
    swnup:         [900, () => { tone(150, 340, 0.12, 'square', 0.02); tone(120, 260, 0.16, 'square', 0.022, 0.17); tone(150, 380, 0.2, 'square', 0.02, 0.42); puff(0.3, 0.02); [523, 622, 784].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.008, 0.6 + i * 0.07)); }],   // Царевна-лягушка: a croak off the lily pad, her crown glints
    swnshot:       [500, () => { hiss(0, 0.65, 'bandpass', 2600, 0.022, 2.5); tone(2300, 620, 0.68, 'sine', 0.012); tone(90, 70, 0.12, 'triangle', 0.02); }],   // an arrow whistles in from far away
    swnstick:      [300, () => { tone(190, 70, 0.1, 'sine', 0.06); hiss(0, 0.06, 'lowpass', 900, 0.04); for (let i = 0; i < 6; i++) tone(420 - i * 12, 400 - i * 12, 0.045, 'square', 0.014 - i * 0.002, 0.04 + i * 0.05); }],   // it sticks, shivering
    swntake:       [300, () => { tone(320, 520, 0.09, 'triangle', 0.03); hiss(0.02, 0.09, 'bandpass', 1500, 0.02); [622, 784].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.016, 0.1 + i * 0.09)); }],   // out of the ground, into his hands
    swnlost:       [600, () => { tone(260, 130, 0.22, 'square', 0.02); tone(210, 100, 0.3, 'square', 0.02, 0.26); hiss(0.6, 0.2, 'lowpass', 900, 0.05); tone(300, 90, 0.16, 'sine', 0.04, 0.6); }],   // nobody brought it: two sad croaks and a splash
    swnturn:       [1100, () => { hiss(0, 0.3, 'highpass', 3000, 0.025); tone(80, 40, 0.5, 'sine', 0.07); [392, 523, 622, 784, 1047, 1245, 1568].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.018, 0.05 + i * 0.07)); [262, 392].forEach(f => tone(f, f * 1.005, 1, 'sine', 0.02, 0.3)); }],   // the frog's skin falls from her
    swnbar0:       [900, () => { [523, 622, 784, 622].forEach((f, i) => { tone(f, f, 0.26, 'triangle', 0.024, i * 0.325); tone(f * 2, f * 2, 0.1, 'sine', 0.005, i * 0.325); }); tone(131, 131, 0.4, 'sine', 0.03); tone(196, 196, 0.4, 'sine', 0.022, 0.65); }],   // her tune on a reed pipe, four bars that go round; a drum of water under it
    swnbar1:       [900, () => { [698, 622, 523, 622].forEach((f, i) => { tone(f, f, 0.26, 'triangle', 0.024, i * 0.325); tone(f * 2, f * 2, 0.1, 'sine', 0.005, i * 0.325); }); tone(104, 104, 0.4, 'sine', 0.03); tone(156, 156, 0.4, 'sine', 0.022, 0.65); }],
    swnbar2:       [900, () => { [587, 698, 932, 698].forEach((f, i) => { tone(f, f, 0.26, 'triangle', 0.024, i * 0.325); tone(f * 2, f * 2, 0.1, 'sine', 0.005, i * 0.325); }); tone(117, 117, 0.4, 'sine', 0.03); tone(175, 175, 0.4, 'sine', 0.022, 0.65); }],
    swnbar3:       [900, () => { [784, 698, 622, 587].forEach((f, i) => { tone(f, f, 0.26, 'triangle', 0.024, i * 0.325); tone(f * 2, f * 2, 0.1, 'sine', 0.005, i * 0.325); }); tone(98, 98, 0.4, 'sine', 0.03); tone(196, 196, 0.4, 'sine', 0.022, 0.65); }],
    swnliftl:      [300, () => { hiss(0, 0.3, 'bandpass', 900, 0.022, 1); tone(520, 300, 0.3, 'sine', 0.016); tone(300, 260, 0.2, 'sine', 0.014, 0.18); }],   // the left sleeve goes up: water stirs in it
    swnliftr:      [300, () => { hiss(0, 0.3, 'bandpass', 1900, 0.02, 1); tone(420, 780, 0.3, 'sine', 0.014); tone(620, 560, 0.1, 'sawtooth', 0.008, 0.22); }],   // the right one: a bird calls out of it
    swnlake:       [300, () => { hiss(0, 0.55, 'lowpass', 1300, 0.05, 0.7); hiss(0.3, 0.35, 'bandpass', 700, 0.045, 0.8); tone(240, 90, 0.35, 'sine', 0.05, 0.3); for (let i = 0; i < 4; i++) tone(500 + i * 130, 760 + i * 130, 0.07, 'sine', 0.012, 0.42 + i * 0.06); }],   // a lake pours out
    swnfly:        [300, () => { for (let i = 0; i < 6; i++) hiss(i * 0.085, 0.07, 'lowpass', 1100 - i * 60, 0.045 - i * 0.004, 0.8); tone(560, 500, 0.13, 'sawtooth', 0.014, 0.05); tone(700, 610, 0.18, 'sawtooth', 0.014, 0.24); }],   // a flock breaks out: wings, two calls
    swnhit0:       [110, () => { tone(260, 110, 0.09, 'triangle', 0.035); hiss(0, 0.07, 'bandpass', 1700, 0.03, 0.9); }],   // a wing knocks a foe about
    swnhit1:       [110, () => { tone(300, 130, 0.09, 'triangle', 0.035); hiss(0, 0.12, 'bandpass', 1000, 0.04, 0.8); tone(620, 900, 0.06, 'sine', 0.01, 0.04); }],   // …and in the water, with a splash
    swnbow:        [900, () => { [523, 622, 784, 1047].forEach((f, i) => tone(f, f, 0.7 - i * 0.1, 'triangle', 0.02, i * 0.11)); [262, 311, 392].forEach(f => tone(f, f, 0.9, 'sine', 0.016, 0.44)); hiss(0.05, 0.3, 'bandpass', 1500, 0.012, 0.8); }],   // the last chord, she bows
    swngift:       [700, () => { tone(140, 60, 0.2, 'sine', 0.05); [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.35, 'triangle', 0.018, 0.06 + i * 0.07)); }],   // a chest for a fine dance
    swnsip:        [500, () => { [622, 784].forEach((f, i) => tone(f, f * 1.02, 0.25, 'triangle', 0.016, i * 0.1)); tone(300, 420, 0.12, 'sine', 0.02, 0.2); }],   // …a potion for a plain one
    swngone:       [500, () => { tone(160, 360, 0.14, 'square', 0.018); hiss(0.5, 0.22, 'lowpass', 1000, 0.05); tone(320, 90, 0.18, 'sine', 0.045, 0.5); }],   // a croak, a leap, a splash
    dewup:         [800, () => { puff(0.5, 0.014); [262, 330, 392, 494].forEach((f, i) => tone(f, f * 1.06, 0.22, 'sine', 0.014, 0.08 + i * 0.09)); tone(1760, 1900, 0.12, 'triangle', 0.005, 0.5); }],   // Росянка: it unfolds, leaf after leaf, a drop rings
    dewsnap:       [120, () => { tone(260, 820, 0.07, 'sine', 0.035); tone(700, 170, 0.12, 'triangle', 0.028, 0.08); tone(150, 90, 0.1, 'sine', 0.035, 0.2); }],   // it darts out, snaps, and gulps
    dewbite:       [300, () => { tone(300, 900, 0.07, 'sawtooth', 0.02); tone(520, 120, 0.2, 'square', 0.022, 0.06); puff(0.12, 0.03); }],   // it stings the hero
    dewfed:        [600, () => { tone(110, 240, 0.45, 'sine', 0.045); tone(330, 620, 0.42, 'triangle', 0.012); }],   // fed, it swells
    dewbloom:      [900, () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.018, i * 0.08)); puff(0.5, 0.025); }],   // and bursts into flower
    dewgone:       [600, () => { [494, 415, 330, 262].forEach((f, i) => tone(f, f * 0.94, 0.3, 'triangle', 0.009, i * 0.13)); scrape(0.5, 0.01); }],   // not fed, it withers
    gateup:        [900, () => { roar(1.2, 0.05, 0.5); scrape(0.5, 0.03); tone(46, 74, 1.2, 'sine', 0.07); for (let i = 0; i < 6; i++) hiss(0.1 + i * 0.18, 0.05, 'lowpass', 700 + i * 60, 0.03, 0.8); }],   // Ворота заставы: stone grinds up out of the ground
    gatestand:     [500, () => { tone(92, 36, 0.4, 'sine', 0.08); hiss(0, 0.14, 'lowpass', 600, 0.05, 0.7); [196, 294].forEach((f, i) => tone(f, f * 1.005, 0.5, 'sawtooth', 0.009, 0.12 + i * 0.16)); }],   // it stands; a far horn on the wall
    gatearm:       [500, () => { for (let i = 0; i < 7; i++) hiss(i * 0.09, 0.03, 'bandpass', 1500 + (i % 3) * 420, 0.022, 3); tone(140, 104, 0.7, 'sawtooth', 0.012); [147, 147, 220].forEach((f, i) => tone(f, f * 1.01, i > 1 ? 0.5 : 0.14, 'square', 0.013, 0.05 + i * 0.17)); }],   // the chain rattles, the dead horn blows for the chase
    gateslam:      [300, () => { tone(150, 32, 0.45, 'sine', 0.1); anvil(0, 0.7); hiss(0, 0.2, 'lowpass', 900, 0.08, 0.7); hiss(0.05, 0.09, 'bandpass', 420, 0.06, 1); [0.08, 0.13, 0.2].forEach((t, i) => tone(1300 - i * 260, 900 - i * 200, 0.07, 'square', 0.008, t)); }],   // down it comes on them
    gateshut:      [300, () => { tone(130, 44, 0.3, 'sine', 0.06); anvil(0, 0.85); hiss(0, 0.1, 'lowpass', 800, 0.03, 0.7); }],   // …on nobody
    gatelift:      [400, () => { for (let i = 0; i < 5; i++) { hiss(i * 0.16, 0.03, 'bandpass', 1100 + i * 130, 0.03, 4); tone(110 + i * 14, 124 + i * 14, 0.1, 'sawtooth', 0.01, i * 0.16); } }],   // the winch, turn by turn
    gatechest:     [600, () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.026, i * 0.08)); tone(120, 60, 0.16, 'sine', 0.05, 0.9); }],   // the garrison's chest off the tower
    gatechip:      [120, () => { hiss(0, 0.03, 'highpass', 3600, 0.02, 0.8); tone(1700, 900, 0.04, 'triangle', 0.01); }],   // a shot breaks on the wall
    gatebonk:      [300, () => { tone(170, 60, 0.2, 'sine', 0.06); hiss(0, 0.06, 'lowpass', 900, 0.03, 0.8); tone(700, 520, 0.18, 'sine', 0.008, 0.06); }],   // a boar runs its head into it
    gatecrumble:   [600, () => { for (let i = 0; i < 6; i++) hiss(i * 0.07 + (i % 2) * 0.03, 0.05, 'bandpass', 800 - i * 70, 0.03, 1.2); tone(70, 52, 0.5, 'sine', 0.04); }],   // cracks run through it
    gatebreach:    [600, () => { tone(120, 28, 0.6, 'sine', 0.1); roar(0.6, 0.06, 0.05); hiss(0, 0.25, 'lowpass', 700, 0.07, 0.7); }],   // a guardian walks through it
    gatefall:      [600, () => { roar(0.9, 0.07, 0.06); tone(84, 28, 0.8, 'sine', 0.08); for (let i = 0; i < 7; i++) { hiss(0.05 + i * 0.09, 0.06, 'lowpass', 900 - i * 80, 0.045, 0.8); tone(190 - i * 14, 90, 0.07, 'triangle', 0.02, 0.05 + i * 0.09); } }],   // down it goes, stone after stone
    hutup:         [900, () => { [294, 349, 440, 349].forEach((f, i) => tone(f, f * 1.01, 0.13, 'square', 0.014, i * 0.13)); tone(520, 900, 0.09, 'sawtooth', 0.012, 0.56); tone(900, 420, 0.22, 'sawtooth', 0.014, 0.65); tone(74, 52, 0.4, 'sine', 0.05); }],   // Избушка на курьих ножках: somewhere in the wood a hen the size of a house clucks
    hutstep:       [90, () => { tone(96, 38, 0.18, 'sine', 0.05); scrape(0.09, 0.014); tone(300, 210, 0.05, 'triangle', 0.01, 0.03); }],   // a footfall, its logs creak
    hutstand:      [500, () => { tone(180, 128, 0.3, 'sawtooth', 0.012); tone(92, 60, 0.25, 'sine', 0.04); [523, 440].forEach((f, i) => tone(f, f * 0.98, 0.08, 'square', 0.012, 0.1 + i * 0.1)); }],   // it stops, settling on its legs
    huthop:        [120, () => { scrape(0.08, 0.012); tone(210, 160, 0.09, 'triangle', 0.014); }],   // it shuffles round, nobody by it
    hutkick:       [90, () => { scrape(0.12, 0.024); tone(620, 240, 0.1, 'square', 0.014); tone(140, 58, 0.14, 'sine', 0.045); }],   // it rakes the crowd with its claws
    hutface:       [500, () => { [392, 523, 659].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.026, i * 0.07)); tone(240, 420, 0.3, 'sawtooth', 0.01, 0.1); }],   // he is at its door: it gives in
    hutsit:        [500, () => { tone(110, 30, 0.6, 'sine', 0.08); roar(0.4, 0.045, 0.02); scrape(0.3, 0.026); for (let i = 0; i < 4; i++) tone(900 - i * 120, 600, 0.03, 'triangle', 0.01, 0.08 + i * 0.06); }],   // down it sits, windows rattling
    hutpie:        [90, () => { puff(0.1, 0.02); tone(330, 700, 0.12, 'sine', 0.026); }],   // a pie flies out of the oven
    pie:           [70, () => { tone(180, 110, 0.05, 'square', 0.014); tone(587, 587, 0.1, 'triangle', 0.024, 0.04); tone(880, 884, 0.18, 'triangle', 0.02, 0.1); }],   // a bite, and he feels better
    hutrise:       [500, () => { tone(120, 230, 0.4, 'sawtooth', 0.012); tone(56, 92, 0.4, 'sine', 0.045); scrape(0.3, 0.012); }],   // it heaves itself up
    hutgo:         [700, () => { [440, 392, 440, 587].forEach((f, i) => tone(f, f * 1.01, 0.09, 'square', 0.012, i * 0.1)); tone(587, 1100, 0.1, 'sawtooth', 0.01, 0.42); tone(1100, 500, 0.24, 'sawtooth', 0.012, 0.52); }],   // and off it goes, clucking
    bkhup:         [900, () => { hiss(0, 1.1, 'bandpass', 700, 0.034, 0.7); tone(62, 98, 1.1, 'sine', 0.05); tone(124, 196, 1, 'triangle', 0.012, 0.1); [392, 440, 587].forEach((f, i) => tone(f, f * 1.003, 0.3, 'sine', 0.012, 0.6 + i * 0.12)); }],   // Бархан: a dune heaves up out of the plain: a hum rising out of the ground
    bkhslide0:     [70, () => { hiss(0, 0.6, 'lowpass', 1500, 0.04, 0.6); tone(196, 196, 0.62, 'triangle', 0.024); tone(98, 98, 0.7, 'sine', 0.034); tone(392, 392, 0.3, 'sine', 0.007, 0.05); }],   // a piece of the crest slides: the sand hisses and hums, higher the more of it is down
    bkhslide1:     [70, () => { hiss(0, 0.6, 'lowpass', 1500, 0.04, 0.6); tone(220, 220, 0.62, 'triangle', 0.024); tone(110, 110, 0.7, 'sine', 0.034); tone(440, 440, 0.3, 'sine', 0.007, 0.05); }],
    bkhslide2:     [70, () => { hiss(0, 0.6, 'lowpass', 1500, 0.04, 0.6); tone(262, 262, 0.62, 'triangle', 0.024); tone(131, 131, 0.7, 'sine', 0.034); tone(524, 524, 0.3, 'sine', 0.007, 0.05); }],
    bkhslide3:     [70, () => { hiss(0, 0.6, 'lowpass', 1500, 0.04, 0.6); tone(294, 294, 0.62, 'triangle', 0.024); tone(147, 147, 0.7, 'sine', 0.034); tone(588, 588, 0.3, 'sine', 0.007, 0.05); }],
    bkhslide4:     [70, () => { hiss(0, 0.6, 'lowpass', 1500, 0.04, 0.6); tone(330, 330, 0.62, 'triangle', 0.024); tone(165, 165, 0.7, 'sine', 0.034); tone(660, 660, 0.3, 'sine', 0.007, 0.05); }],
    bkhhit:        [70, () => { tone(150, 70, 0.1, 'sine', 0.036); puff(0.12, 0.022); }],   // it strikes a foe and buries it
    bkhsong:       [1200, () => { [98, 147, 196, 294, 392, 494].forEach((f, i) => { tone(f, f * 1.002, 1.7 - i * 0.12, i < 2 ? 'sine' : 'triangle', i < 2 ? 0.05 : 0.02, i * 0.07); tone(f * 1.007, f * 1.004, 1.5 - i * 0.12, 'sine', 0.012, i * 0.07); }); hiss(0, 0.8, 'lowpass', 900, 0.03, 0.6); [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.35, 'sine', 0.01, 0.5 + i * 0.1)); }],   // all of it down: the dune sings, and the chest rings
    bkhsing:       [1200, () => { [98, 147, 196, 262].forEach((f, i) => tone(f, f * 0.985, 1.3 - i * 0.12, i < 2 ? 'sine' : 'triangle', i < 2 ? 0.045 : 0.018, i * 0.08)); hiss(0, 0.8, 'lowpass', 900, 0.03, 0.6); }],   // …with too few foes under it: a shorter, sadder song
    bkhgone:       [900, () => { hiss(0, 1.3, 'bandpass', 900, 0.026, 0.7); tone(110, 70, 1, 'sine', 0.026); }],   // the wind takes it away
    smanfound:     [800, () => { puff(0.35, 0.02); [1047, 1319, 1568].forEach((f, i) => tone(f, f * 1.002, 0.35, 'sine', 0.01, 0.08 + i * 0.1)); tone(140, 90, 0.16, 'sine', 0.04, 0.02); }],   // Снеговик: a ball of snow rolls up: a soft thump, three icy bells
    smanroll:      [200, () => { scrape(0.16, 0.016); puff(0.1, 0.01); tone(120, 90, 0.1, 'sine', 0.014); }],   // it goes crunching over the snow
    smanbump:      [140, () => { tone(210, 90, 0.09, 'sine', 0.035); puff(0.1, 0.024); }],   // a foe in its way is shoved off
    smangrow1:     [300, () => { tone(392, 523, 0.14, 'triangle', 0.018); puff(0.12, 0.016); }],   // a quarter bigger, half, three quarters: higher each time
    smangrow2:     [300, () => { tone(494, 659, 0.14, 'triangle', 0.018); puff(0.12, 0.016); }],
    smangrow3:     [300, () => { tone(587, 784, 0.16, 'triangle', 0.018); tone(1175, 1568, 0.12, 'sine', 0.006, 0.06); puff(0.12, 0.016); }],
    smanstick:     [300, () => { tone(130, 60, 0.2, 'sine', 0.05); puff(0.25, 0.04); scrape(0.2, 0.02); }],   // a yeti's ball runs into it
    smanbury:      [120, () => { tone(190, 90, 0.08, 'sine', 0.028); puff(0.1, 0.014); }],   // a shot is buried in the snow
    smanup:        [900, () => { hiss(0, 0.9, 'bandpass', 900, 0.03, 0.8, 0.3); [262, 392, 523].forEach((f, i) => { tone(f, f * 1.5, 0.12, 'triangle', 0.022, 0.12 + i * 0.27); tone(110 + i * 40, 70, 0.1, 'sine', 0.035, 0.24 + i * 0.27); }); }],   // it stands up, ball upon ball, in a whirl of snow
    smanstand:     [600, () => { tone(720, 700, 0.09, 'square', 0.012); tone(1440, 1400, 0.16, 'triangle', 0.01, 0.01); puff(0.3, 0.03); [784, 988, 1175].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.014, 0.1 + i * 0.07)); }],   // the bucket clanks onto his head
    smanthrow:     [90, () => { tone(280, 620, 0.09, 'sine', 0.018); hiss(0, 0.12, 'bandpass', 1500, 0.016, 0.8); }],   // off it flies
    smanhit:       [90, () => { puff(0.12, 0.03); tone(240, 100, 0.07, 'sine', 0.026); }],   // a snowball bursts
    smanbye:       [900, () => { [659, 523, 440, 349].forEach((f, i) => tone(f, f * 0.96, 0.3, 'triangle', 0.013, i * 0.14)); for (let i = 0; i < 5; i++) tone(1300 + (i % 3) * 260, 700, 0.05, 'sine', 0.01, 0.1 + i * 0.13); tone(700, 660, 0.14, 'square', 0.008, 0.72); }],   // he melts: drops, and the bucket falls
    smanlost:      [600, () => { puff(0.5, 0.014); tone(330, 220, 0.4, 'triangle', 0.01); }],   // never rolled, it settles into the snow
    anvup:         [900, () => { tone(62, 48, 1.1, 'sine', 0.07); hiss(0, 0.9, 'lowpass', 420, 0.06, 0.7, 0.2); anvil(0.75, 0.75); tone(196, 208, 0.9, 'triangle', 0.012, 0.3); }],   // Небесная кузня: the ash heaves, iron rings
    anvlock0:      [200, () => { tone(180, 320, 0.22, 'sine', 0.018); tone(90, 150, 0.3, 'triangle', 0.014); }],   // the shadow stands still, the hammer swings back
    anvlock1:      [200, () => { tone(180, 320, 0.22, 'sine', 0.018); tone(1175, 1175, 0.2, 'triangle', 0.012); tone(1568, 1568, 0.26, 'sine', 0.009, 0.08); }],   // …over the anvil: a bright double note
    anvnail:       [300, () => { tone(640, 380, 0.05, 'square', 0.035); tone(95, 38, 0.34, 'sine', 0.09); hiss(0.03, 0.3, 'lowpass', 620, 0.06); tone(980, 940, 0.3, 'sine', 0.012, 0.06); }],   // knocked in like a nail
    anvpop:        [300, () => { tone(170, 760, 0.12, 'triangle', 0.07); tone(820, 430, 0.07, 'sine', 0.05, 0.11); hiss(0.06, 0.34, 'bandpass', 950, 0.035, 0.7); }],   // and out like a cork
    anvhit0:       [200, () => { tone(110, 34, 0.32, 'sine', 0.08); hiss(0, 0.2, 'lowpass', 520, 0.07); hiss(0.05, 0.25, 'bandpass', 1400, 0.02, 0.8); }],   // into the ash
    anvhit1:       [200, () => { tone(125, 36, 0.32, 'sine', 0.085); hiss(0, 0.2, 'lowpass', 700, 0.07); tone(210, 70, 0.14, 'square', 0.022); tone(330, 120, 0.1, 'square', 0.012, 0.03); }],   // onto somebody
    anvclang0:     [250, () => { tone(120, 38, 0.3, 'sine', 0.08); anvil(0, 1); anvil(0.012, 1.5); hiss(0, 0.5, 'highpass', 6000, 0.018); }],   // onto the iron: the peal goes up blow by blow
    anvclang1:     [250, () => { tone(120, 38, 0.3, 'sine', 0.08); anvil(0, 1.122); anvil(0.012, 1.68); hiss(0, 0.5, 'highpass', 6000, 0.018); }],
    anvclang2:     [250, () => { tone(120, 38, 0.3, 'sine', 0.08); anvil(0, 1.26); anvil(0.012, 1.89); hiss(0, 0.5, 'highpass', 6000, 0.018); }],
    anvclang3:     [250, () => { tone(120, 34, 0.4, 'sine', 0.09); anvil(0, 1.498); anvil(0.012, 2.245); hiss(0, 0.7, 'highpass', 6000, 0.022); }],
    anvkey:        [900, () => { [784, 988, 1175, 1568].forEach((f, i) => { tone(f, f, 0.4, 'triangle', 0.017, 0.18 + i * 0.09); tone(f * 2, f * 2, 0.3, 'sine', 0.005, 0.2 + i * 0.09); }); tone(1900, 1500, 0.05, 'square', 0.008, 0.72); tone(300, 200, 0.12, 'square', 0.014, 0.76); }],   // a key, and the click of a lock
    anvthx:        [120, () => { tone(130, 40, 0.24, 'sine', 0.075); hiss(0, 0.16, 'lowpass', 800, 0.06); anvil(0.01, 0.84); }],
    anvgone:       [800, () => { tone(90, 240, 0.9, 'sine', 0.03); hiss(0, 0.9, 'bandpass', 500, 0.03, 0.7, 0.3); }],   // up into the cloud
    anvcold:       [900, () => { hiss(0, 1, 'highpass', 3000, 0.03, 0.7, 0.05); anvil(0.1, 0.6); [330, 262, 196].forEach((f, i) => tone(f, f * 0.98, 0.35, 'triangle', 0.012, 0.25 + i * 0.16)); }],   // it hisses and goes dark
    drakeup:       [800, () => { tone(98, 104, 0.9, 'sine', 0.035); tone(196, 208, 0.7, 'triangle', 0.012, 0.1); [784, 1175].forEach((f, i) => tone(f, f * 1.01, 0.35, 'sine', 0.008, 0.25 + i * 0.13)); tone(420, 300, 0.05, 'square', 0.008, 0.6); }],   // Драконье яйцо: a deep hum out of the ash, a knock from inside
    draketake:     [600, () => { scrape(0.12, 0.02); tone(260, 390, 0.14, 'triangle', 0.02); tone(1300, 1750, 0.09, 'sine', 0.01, 0.16); tone(1500, 1900, 0.08, 'sine', 0.008, 0.28); }],   // picked up; a peep in the shell
    drakecrack:    [200, () => { tone(1700, 500, 0.05, 'square', 0.014); tone(900, 300, 0.06, 'square', 0.01, 0.06); tone(1400, 1900, 0.1, 'sine', 0.01, 0.14); }],   // a crack runs over it
    drakewake:     [800, () => { for (let i = 0; i < 6; i++) tone(1500 - i * 90, 500, 0.04, 'square', 0.01, i * 0.12); tone(180, 720, 0.8, 'triangle', 0.018); tone(360, 1440, 0.8, 'sine', 0.007, 0.05); }],   // it rattles, faster and higher
    drakehatch:    [900, () => { roar(0.7, 0.07, 0.1); [523, 784, 1047, 1568].forEach((f, i) => tone(f, f * 1.003, 0.4, 'triangle', 0.014, 0.08 + i * 0.07)); tone(700, 1500, 0.12, 'sawtooth', 0.01, 0.4); tone(1500, 900, 0.22, 'sawtooth', 0.01, 0.52); }],   // the shell bursts; a small proud roar
    drakefire:     [500, () => { hiss(0, 0.95, 'bandpass', 1100, 0.045, 0.6); hiss(0.05, 0.85, 'lowpass', 420, 0.04); tone(620, 340, 0.3, 'sawtooth', 0.005); }],   // it breathes
    drakesip:      [120, () => { tone(300, 900, 0.1, 'sine', 0.014); tone(220, 160, 0.07, 'triangle', 0.012, 0.1); }],   // it gulps a fire down
    drakebye:      [900, () => { for (let i = 0; i < 4; i++) hiss(i * 0.16, 0.1, 'lowpass', 600, 0.03); [1047, 1319, 988].forEach((f, i) => tone(f, f * 1.2, 0.14, 'triangle', 0.011, 0.1 + i * 0.17)); tone(1760, 1770, 0.3, 'sine', 0.007, 0.62); }],   // wings beating off, a farewell chirp, the scale rings
    drakecold:     [600, () => { [330, 247].forEach((f, i) => tone(f, f * 0.95, 0.4, 'triangle', 0.01, i * 0.16)); scrape(0.4, 0.012); }],   // the ash covers it again
    samup:         [800, () => { tone(620, 600, 0.5, 'triangle', 0.02); tone(1550, 1530, 0.35, 'sine', 0.007, 0.01); tone(930, 920, 0.4, 'sine', 0.008, 0.16); scrape(0.3, 0.014); }],   // Самовар: brass set down on a stump, it rings
    samcone:       [80, () => { tone(520, 780, 0.07, 'triangle', 0.012); scrape(0.08, 0.02); }],   // a pine cone scooped up and thrown
    samfuel:       [120, () => { tone(210, 150, 0.09, 'square', 0.012); tone(980, 960, 0.16, 'triangle', 0.009, 0.01); puff(0.3, 0.018); }],   // it rattles down the pipe, the fire huffs
    samwhistle:    [900, () => { tone(900, 2350, 0.85, 'sine', 0.016); tone(905, 2390, 0.85, 'triangle', 0.006); hiss(0, 0.9, 'highpass', 3000, 0.012); }],   // it comes to the boil: a rising whistle
    samboil:       [1500, () => { hiss(0, 2.6, 'bandpass', 2600, 0.05, 0.7); hiss(0.1, 2.4, 'lowpass', 700, 0.03); tone(2350, 2200, 0.5, 'sine', 0.008); }],   // the steam lets go
    samtea:        [900, () => { [659, 880, 1109].forEach((f, i) => tone(f, f, 0.45, 'triangle', 0.013, i * 0.1)); tone(1760, 1750, 0.3, 'sine', 0.005, 0.3); hiss(0, 0.6, 'bandpass', 1800, 0.012); }],   // the lid rings: the tea is ready
    samcup:        [600, () => { tone(300, 460, 0.12, 'sine', 0.018); tone(340, 520, 0.12, 'sine', 0.016, 0.16); [554, 659, 880].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.012, 0.3 + i * 0.07)); }],   // two gulps, and warmth
    samcool:       [600, () => { [880, 659].forEach((f, i) => tone(f, f * 0.98, 0.35, 'triangle', 0.008, i * 0.14)); }],   // nobody drank it
    samcold:       [600, () => { [554, 415].forEach((f, i) => tone(f, f * 0.97, 0.4, 'triangle', 0.009, i * 0.15)); puff(0.3, 0.01); }],   // it goes cold unlit
    sawup:         [800, () => { tone(420, 90, 0.5, 'sine', 0.02); tone(150, 80, 0.2, 'square', 0.03, 0.5); tone(640, 560, 0.18, 'triangle', 0.02, 0.5); hiss(0.5, 0.25, 'lowpass', 700, 0.05); tone(560, 500, 0.12, 'triangle', 0.012, 0.66); }],   // Подкидная доска: a plank drops on a log and knocks
    sawsit0:       [90, () => { tone(260, 330, 0.09, 'triangle', 0.014); tone(150, 130, 0.07, 'square', 0.006, 0.02); }],   // somebody sits down: a knock, higher with each pair
    sawsit1:       [90, () => { tone(310, 390, 0.09, 'triangle', 0.014); tone(165, 145, 0.07, 'square', 0.006, 0.02); }],
    sawsit2:       [90, () => { tone(390, 490, 0.09, 'triangle', 0.015); tone(185, 160, 0.07, 'square', 0.006, 0.02); }],
    sawsit3:       [90, () => { tone(520, 660, 0.12, 'triangle', 0.017); tone(780, 990, 0.12, 'sine', 0.008, 0.05); }],
    sawbored:      [250, () => { tone(300, 210, 0.2, 'triangle', 0.01); tone(280, 190, 0.2, 'sine', 0.006, 0.04); }],   // it gets off, grumbling
    sawtap:        [200, () => { tone(170, 110, 0.1, 'square', 0.018); tone(520, 430, 0.12, 'triangle', 0.013); }],   // the plank slaps down with nobody on it
    sawthrow0:     [250, () => { tone(140, 60, 0.18, 'square', 0.03); tone(600, 470, 0.12, 'triangle', 0.02); tone(320, 1250, 0.38, 'sine', 0.016, 0.03); hiss(0, 0.12, 'lowpass', 900, 0.05); }],   // …and up they go: a slap and a whistle rising
    sawthrow1:     [250, () => { tone(130, 52, 0.22, 'square', 0.04); tone(600, 450, 0.14, 'triangle', 0.024); tone(300, 1500, 0.42, 'sine', 0.018, 0.03); tone(380, 1780, 0.44, 'triangle', 0.008, 0.07); hiss(0, 0.16, 'lowpass', 900, 0.07); }],
    sawthrow2:     [250, () => { tone(120, 42, 0.3, 'square', 0.05); tone(620, 430, 0.16, 'triangle', 0.028); tone(280, 1760, 0.48, 'sine', 0.02, 0.03); tone(350, 2100, 0.5, 'triangle', 0.009, 0.07); tone(440, 2500, 0.5, 'sine', 0.007, 0.12); hiss(0, 0.22, 'lowpass', 1000, 0.09); }],
    sawland0:      [45, () => { tone(150, 60, 0.13, 'sine', 0.035); hiss(0, 0.1, 'lowpass', 800, 0.035); }],   // down on somebody's head
    sawland1:      [45, () => { tone(125, 52, 0.14, 'sine', 0.037); hiss(0, 0.11, 'lowpass', 650, 0.035); }],
    sawland2:      [45, () => { tone(180, 70, 0.12, 'sine', 0.033); hiss(0, 0.09, 'lowpass', 1000, 0.032); }],
    sawrich:       [900, () => { tone(200, 70, 0.25, 'square', 0.035); hiss(0, 0.3, 'bandpass', 1500, 0.05, 0.8); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.4, 'triangle', 0.016, 0.16 + i * 0.09)); }],   // the log splits, there's a chest in it
    sawgone:       [900, () => { tone(180, 80, 0.2, 'square', 0.022); hiss(0, 0.25, 'bandpass', 1300, 0.035, 0.8); [392, 311].forEach((f, i) => tone(f, f * 0.97, 0.3, 'triangle', 0.01, 0.2 + i * 0.15)); }],   // it falls apart
    rickup:        [800, () => { scrape(0.45, 0.025); puff(0.3, 0.02); [392, 523].forEach((f, i) => tone(f, f, 0.4, 'triangle', 0.01, 0.15 + i * 0.12)); }],   // Скирда: hay rustles up out of the rye
    rickhit:       [150, () => { scrape(0.14, 0.03); tone(150, 110, 0.08, 'sine', 0.03); }],   // a blow in the hay: a soft thump and a rustle
    ricklit:       [400, () => { roar(0.8, 0.07, 0.15); tone(90, 50, 0.4, 'sine', 0.05); for (let i = 0; i < 5; i++) tone(1800 - i * 200, 900, 0.03, 'square', 0.006, 0.08 + i * 0.07); }],   // it goes up with a whoosh and a crackle
    rickout:       [500, () => { tone(120, 40, 0.5, 'sine', 0.05); roar(0.6, 0.04, 0.6); scrape(0.5, 0.02); }],   // it falls in
    rickgone:      [600, () => { scrape(0.7, 0.015); [659, 523].forEach((f, i) => tone(f, f * 0.98, 0.4, 'triangle', 0.008, i * 0.15)); }],   // the wind takes it
    ploughgone:    [600, () => { [880, 659].forEach((f, i) => tone(f, f * 0.98, 0.45, 'triangle', 0.008, i * 0.16)); }],
    // Жернов: a stone drops on its edge with a deep thump and a creak; a push grinds it off; it crunches the dead it rolls
    // over (a heavy thud on an elite or a guardian); in the end it splits with a crack and the pieces knock down
    millup:     [800, () => { tone(70, 38, 0.35, 'sine', 0.06); scrape(0.25, 0.02); tone(260, 180, 0.22, 'sawtooth', 0.006, 0.18); }],
    helmfall:   [160, () => { tone(900, 520, 0.05, 'square', 0.006); tone(640, 400, 0.05, 'square', 0.006, 0.07); tone(1180, 860, 0.12, 'sine', 0.01, 0.13); scrape(0.12, 0.006); }],   // Шлем латника: plate clatters down, the helmet rolls aside
    helmkick:   [90, () => { tone(180, 80, 0.07, 'sine', 0.035); tone(1320, 1180, 0.22, 'triangle', 0.02, 0.01); tone(1980, 1840, 0.14, 'sine', 0.008, 0.01); puff(0.06, 0.012); }],   // kicked: a boot's thump and a ringing pot
    helmhit:    [50, () => { tone(980, 760, 0.09, 'triangle', 0.015); tone(240, 120, 0.05, 'square', 0.007); }],   // it strikes a foe
    helmrise:   [300, () => { scrape(0.4, 0.01); tone(300, 520, 0.35, 'sawtooth', 0.005); tone(760, 1040, 0.1, 'triangle', 0.01, 0.34); }],   // the plates close up again
    millkick:   [250, () => { tone(95, 60, 0.12, 'sine', 0.035); scrape(0.3, 0.016); }],
    millkickbig:[250, () => { tone(80, 45, 0.18, 'sine', 0.05); scrape(0.45, 0.022); tone(170, 90, 0.12, 'square', 0.006, 0.02); }],
    millcrush:  [70, () => { tone(140, 60, 0.07, 'sine', 0.03); tone(620, 240, 0.04, 'square', 0.006, 0.01); }],
    millthud:   [200, () => { tone(60, 32, 0.25, 'sine', 0.06); scrape(0.15, 0.02); }],
    pendup:     [800, () => { for (let i = 0; i < 6; i++) tone(1900 - i * 60, 1500 - i * 60, 0.03, 'square', 0.005, i * 0.07); tone(95, 70, 0.45, 'sawtooth', 0.008, 0.1); }],   // Маятник: the chain rattles down
    pendswing:  [300, () => { puff(0.32, 0.016); tone(170, 110, 0.26, 'sine', 0.008); }],   // the blade sweeps by
    pendcut:    [70, () => { tone(900, 280, 0.06, 'sawtooth', 0.018); puff(0.08, 0.01); }],
    pendthud:   [200, () => { tone(70, 40, 0.25, 'sine', 0.06); scrape(0.12, 0.02); tone(1250, 900, 0.16, 'triangle', 0.012); }],
    pendhurt:   [300, () => { tone(720, 200, 0.1, 'sawtooth', 0.03); scrape(0.1, 0.014); }],
    millbreak:  [800, () => { tone(1800, 700, 0.05, 'square', 0.01); tone(75, 40, 0.4, 'sine', 0.05, 0.02); scrape(0.5, 0.025); for (let i = 0; i < 4; i++) tone(260 - i * 30, 180 - i * 25, 0.05, 'square', 0.007, 0.12 + i * 0.08); }],
    watchup:   [800, () => { roar(0.9, 0.05, 0.2); for (let i = 0; i < 6; i++) tone(2400 + i * 300, 1600, 0.03, 'square', 0.004, 0.1 + i * 0.09); tone(147, 150, 0.9, 'sawtooth', 0.01, 0.1); tone(220, 222, 0.7, 'triangle', 0.008, 0.35); }],
    watchbite: [400, () => { tone(90, 50, 0.1, 'sine', 0.02); scrape(0.18, 0.01); }],
    watchheld: [800, () => { roar(1.4, 0.09, 0.25); [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.003, 0.7, 'triangle', 0.01, 0.08 + i * 0.05)); tone(65, 40, 0.5, 'sine', 0.05); }],
    watchout:  [800, () => { scrape(1.1, 0.03); tone(180, 70, 0.6, 'triangle', 0.012); }],
    wispup: [800, () => { wispStep = 0; tone(620, 940, 0.7, 'sine', 0.008); tone(627, 951, 0.7, 'sine', 0.006, 0.05); tone(1240, 1880, 0.5, 'sine', 0.003, 0.12); hiss(0, 0.6, 'bandpass', 2400, 0.008, 2, 0.2); }],   // Болотные огни: a light kindles over the mire, a ghostly rising whistle on a breath
    murkup:    [800, () => { roar(2.6, 0.035, 0.6); tone(196, 185, 2.2, 'sine', 0.012, 0.2); tone(233, 220, 2.0, 'sine', 0.008, 0.5); tone(147, 139, 2.4, 'triangle', 0.006, 0.8); }],   // Болотный морок: the murk rolls in, a low breath and a sagging chord
    murkfound: [500, () => { tone(392, 784, 0.09, 'square', 0.012); tone(523, 1046, 0.12, 'square', 0.01, 0.08); }],   // a foe in the murk has found the hero again: a sharp yelp
    murkout:   [800, () => { puff(0.8, 0.02); [392, 494, 587].forEach((f, i) => tone(f, f * 1.004, 0.9, 'sine', 0.006, 0.1 + i * 0.12)); }],   // the murk lifts
    wispcatch: [80, () => { const f = WISP_SCALE[Math.min(WISP_SCALE.length - 1, wispStep++)]; tone(f, f * 1.01, 0.35, 'sine', 0.012); tone(f * 2, f * 2.01, 0.2, 'sine', 0.004, 0.02); tone(f * 1.5, f * 1.5, 0.25, 'triangle', 0.004, 0.06); }],   // caught: a glassy note, a step higher each light
    wispgone: [400, () => { tone(520, 300, 0.5, 'sine', 0.008); hiss(0, 0.4, 'lowpass', 900, 0.008); }],   // a light nobody reached goes out
    wispdone: [700, () => { wispStep = 0; [659, 831, 988, 1319].forEach((f, i) => tone(f, f * 1.003, 0.6, 'sine', 0.008, i * 0.05)); hiss(0.05, 1.3, 'bandpass', 700, 0.05, 0.8, 0.2); hiss(0.1, 1.0, 'lowpass', 300, 0.04, 1, 0.1); tone(90, 50, 0.6, 'sawtooth', 0.02, 0.05); }],   // the last one: a chord and the gas along the path goes up in a rushing whoosh
    fairygone: [400, () => { tone(392, 262, 0.6, 'sine', 0.01); tone(294, 196, 0.6, 'sine', 0.006, 0.1); }],   // a ring left alone withers: a soft falling sigh
    meteornear: [110, () => { tone(130, 30, 0.45, 'square', 0.06); tone(70, 25, 0.5, 'sawtooth', 0.04, 0.02); }],
    slam:    [300, () => { tone(140, 30, 0.45, 'square', 0.07); tone(90, 20, 0.6, 'sawtooth', 0.05, 0.02); tone(1200, 200, 0.15, 'triangle', 0.02); }],
    sink:    [200, () => { tone(320, 90, 0.22, 'sine', 0.04); tone(180, 60, 0.18, 'triangle', 0.025, 0.06); }],   // a gulp into the mire
    // «Неупокоенные»: a shade climbs out of the ground: a hollow rising moan, two notes a little apart, over a breath of earth
    restless: [260, () => { puff(0.3, 0.012); tone(196, 262, 0.5, 'sine', 0.016); tone(199, 266, 0.5, 'triangle', 0.007, 0.03); tone(392, 524, 0.35, 'sine', 0.004, 0.12); }],
    rise:    [300, () => { tone(70, 160, 0.35, 'sawtooth', 0.025); tone(110, 220, 0.3, 'sine', 0.02, 0.05); }],
    thief:   [400, () => { [1568, 1976, 1568, 2349].forEach((f, i) => tone(f, f * 1.08, 0.06, 'square', 0.02, i * 0.07)); }],
    thiefdown:[300, () => { [988, 1319, 1568, 1976, 2637].forEach((f, i) => tone(f, f, 0.09, 'triangle', 0.04, i * 0.05)); }],
    wardbreak:[200, () => { [2093, 1568, 1175, 880].forEach((f, i) => tone(f, f * 0.9, 0.08, 'triangle', 0.035, i * 0.03)); }],   // a ward shatters
    wardup:  [400, () => { tone(600, 1400, 0.3, 'sine', 0.02); }],
    frostin: [700, () => { tone(2600, 1300, 0.4, 'sine', 0.012); tone(3400, 2900, 0.18, 'triangle', 0.007, 0.06); tone(1900, 1700, 0.3, 'triangle', 0.006, 0.12); }],   // stepping into a frost elite's cold
    burst:   [300, () => { tone(260, 60, 0.3, 'square', 0.05); tone(1800, 400, 0.25, 'sawtooth', 0.02, 0.02); }],
    flare:   [250, () => { tone(180, 620, 0.12, 'sawtooth', 0.022); tone(900, 300, 0.1, 'triangle', 0.02, 0.03); }],   // a tongue of flame lashing out
    mendup:  [400, () => { tone(523, 784, 0.5, 'sine', 0.03); tone(659, 988, 0.5, 'sine', 0.018, 0.05); }],   // a healer gathering light
    mend:    [400, () => { tone(1047, 1047, 0.35, 'triangle', 0.04); tone(1319, 1319, 0.45, 'triangle', 0.03, 0.08); tone(1568, 1568, 0.5, 'sine', 0.02, 0.16); }],   // and the chime as it heals
    call:    [500, () => { tone(147, 147, 0.22, 'square', 0.035); tone(196, 196, 0.32, 'square', 0.035, 0.2); }],   // a leader's horn
    altarup: [400, () => { [659, 988, 1319].forEach((f, i) => tone(f, f, 0.3, 'sine', 0.025, i * 0.12)); }],   // a chime: an altar has risen
    vow:     [500, () => { tone(110, 220, 0.5, 'sawtooth', 0.035); [440, 554, 659].forEach((f, i) => tone(f, f, 0.2, 'square', 0.03, 0.1 + i * 0.08)); }],
    vowkept: [500, () => { [523, 784, 659, 1046, 1318].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.05, i * 0.08)); }],
    vowbroken:[400, () => { tone(330, 110, 0.5, 'triangle', 0.04); tone(220, 70, 0.6, 'sine', 0.035, 0.1); }],
    thiefgone:[400, () => { tone(1400, 2600, 0.25, 'sine', 0.02); tone(700, 300, 0.3, 'triangle', 0.02, 0.05); }],
    heal:    [100, () => { tone(500, 900, 0.15, 'sine', 0.05); }],
    levelup: [200, () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.12, 'square', 0.04, i * 0.07)); }],
    omen:    [800, () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, f * 1.01, 0.5, 'sine', 0.03, i * 0.12)); tone(110, 90, 0.9, 'triangle', 0.03); }],   // Знамения: a bell-like chime from the sky
    // Затишье: the hero has stood still long enough and his weapons quicken: a soft glassy note, a fifth above it
    skid: [900, () => { scrape(0.34, 0.03); tone(2700, 2000, 0.14, 'sine', 0.004, 0.04); }],   // «Гололёд»: the hero skids
    // Теневая элита: a breathy fall as it goes down into its shadow; a dark swell and a hiss as it comes up
    shadedown: [300, () => { tone(520, 90, 0.38, 'sine', 0.03); tone(260, 60, 0.32, 'triangle', 0.018, 0.04); }],
    // Связующая элита: a chain clinks out to a foe; a chain snaps with a bright crack and a falling rattle
    bindlink: [180, () => { tone(1700, 1350, 0.05, 'square', 0.01); tone(2500, 2250, 0.06, 'triangle', 0.009, 0.03); tone(1250, 1050, 0.05, 'square', 0.007, 0.07); }],
    bindsnap: [220, () => { tone(2600, 900, 0.09, 'square', 0.014); tone(700, 220, 0.16, 'triangle', 0.02, 0.01); tone(1900, 1500, 0.04, 'square', 0.006, 0.09); tone(1500, 1200, 0.04, 'square', 0.005, 0.15); }],
    // Вязкая элита: the hero's first shot caught in its circle: a note that sags and slows, like a tape winding down
    lagfirst: [600, () => { tone(880, 520, 0.42, 'triangle', 0.016); tone(1320, 700, 0.5, 'sine', 0.008, 0.06); tone(440, 300, 0.55, 'sine', 0.012, 0.12); }],
    // Двоящаяся элита: a double comes out of the haze (a glassy note bending up); all of them shimmer as the real one
    // takes another place (two notes beating against each other); a double bursts (a soft airy pop)
    twinup:   [400, () => { tone(620, 930, 0.22, 'sine', 0.012); tone(627, 940, 0.22, 'sine', 0.01, 0.02); }],
    twinswap: [500, () => { tone(740, 740, 0.36, 'sine', 0.014); tone(748, 735, 0.36, 'sine', 0.014); tone(1480, 1110, 0.18, 'triangle', 0.006, 0.12); }],
    // Ненасытная элита: a wet low gulp as a foe goes down, and a run of crystal chimes when it spills them all
    gulpfoe:  [250, () => { tone(220, 70, 0.16, 'sine', 0.03); tone(120, 60, 0.12, 'triangle', 0.012, 0.06); }],
    glutspill: [400, () => { [1047, 1319, 1568, 2093, 1760].forEach((f, i) => tone(f, f * 1.01, 0.18, 'sine', 0.009, i * 0.05)); }],
    // Заговорённая элита: the stone grinds up out of the ground under a high glassy chord; a blow glances off with a
    // thin ring; a chip knocks dully on stone; the stone bursts (a crack and a falling chime) or crumbles (a dry hush)
    charmup:  [600, () => { tone(70, 110, 0.35, 'sawtooth', 0.02); [880, 1320, 1760].forEach((f, i) => tone(f, f, 0.4, 'sine', 0.006, 0.08 + i * 0.04)); }],
    charmglance: [140, () => { tone(2640, 2400, 0.07, 'sine', 0.007); tone(1760, 1700, 0.05, 'triangle', 0.004, 0.01); }],
    charmchip: [120, () => { tone(320, 160, 0.06, 'square', 0.018); tone(1400, 900, 0.04, 'triangle', 0.006, 0.01); }],
    charmbreak: [500, () => { tone(200, 60, 0.18, 'square', 0.035); [2093, 1568, 1319, 1047].forEach((f, i) => tone(f, f * 0.98, 0.12, 'sine', 0.012, 0.05 + i * 0.05)); }],
    charmfade: [400, () => { tone(160, 80, 0.3, 'triangle', 0.015); tone(600, 400, 0.2, 'sine', 0.004, 0.05); }],
    // Элита в каменном вихре: its stones tear out of the ground with a low grinding rumble; a chip is a dry knock on stone;
    // a stone splits with a crack and a scatter of pebbles; one grows back with a short scrape; a stone striking the hero thuds
    gyreup:   [600, () => { tone(55, 90, 0.4, 'sawtooth', 0.022); tone(110, 70, 0.3, 'square', 0.008, 0.05); puff(0.25, 0.02); }],
    gyrechip: [100, () => { tone(420, 240, 0.04, 'square', 0.014); tone(1800, 1200, 0.03, 'triangle', 0.004, 0.005); }],
    gyrebreak: [300, () => { tone(180, 50, 0.14, 'square', 0.03); [900, 700, 1100, 800].forEach((f, i) => tone(f, f * 0.7, 0.04, 'triangle', 0.008, 0.04 + i * 0.035)); }],
    gyreregrow: [400, () => { tone(80, 140, 0.18, 'sawtooth', 0.012); puff(0.1, 0.012); }],
    shackup:  [500, () => { for (let i = 0; i < 5; i++) tone(700 + (i % 2) * 260, 520, 0.03, 'square', 0.006, i * 0.11); tone(90, 120, 0.6, 'sawtooth', 0.01); }],   // Кандальная элита: the chain whirling, links rattling
    shackle:  [300, () => { tone(260, 90, 0.1, 'square', 0.03); tone(1500, 1100, 0.06, 'triangle', 0.012, 0.01); tone(1900, 1500, 0.05, 'triangle', 0.008, 0.06); }],   // the cuff claps shut
    shacktaut: [600, () => { tone(70, 55, 0.22, 'sawtooth', 0.016); tone(330, 300, 0.12, 'square', 0.005, 0.02); }],   // pulled tight: an iron creak
    shacksnap: [300, () => { tone(1200, 600, 0.05, 'square', 0.02); [1500, 1100, 1700, 1300, 900].forEach((f, i) => tone(f, f * 0.8, 0.03, 'triangle', 0.007, 0.03 + i * 0.03)); }],   // a dash snaps it: links ringing apart
    shackfree: [300, () => { tone(900, 700, 0.04, 'triangle', 0.01); [600, 500, 420].forEach((f, i) => tone(f, f * 0.9, 0.04, 'square', 0.006, 0.06 + i * 0.07)); }],   // it springs open and drops
    shackmiss: [400, () => { tone(400, 200, 0.08, 'triangle', 0.008); puff(0.12, 0.008); }],   // thrown short: the chain thumps the ground
    crownshot:  [80, () => { tone(2300, 3100, 0.05, 'triangle', 0.007); tone(3500, 3500, 0.03, 'sine', 0.003, 0.025); }],   // Гранёный венец: a shard leaves the crown, a high glassy tick
    crownsplit: [120, () => { puff(0.03, 0.006); tone(4200, 2600, 0.04, 'triangle', 0.006); tone(3000, 1900, 0.05, 'triangle', 0.005, 0.03); }],   // Княжна: a shard bursts in two, a glassy crack
    lassogo:    [250, () => { puff(0.1, 0.008); tone(900, 1500, 0.08, 'triangle', 0.005); tone(1500, 1100, 0.04, 'sine', 0.003, 0.07); }],   // Аркан: the noose whirrs out and snaps tight
    stasisin:   [400, () => { tone(1400, 520, 0.55, 'sine', 0.006); tone(700, 260, 0.6, 'triangle', 0.004, 0.05); puff(0.3, 0.004); }],   // Застывший миг: time stops, a glassy chime falling away
    stasisout:  [400, () => { tone(520, 1200, 0.25, 'sine', 0.005); }],   // and starts again, rising
    lassospin:  [250, () => { puff(0.42, 0.007); tone(170, 300, 0.22, 'sine', 0.004); tone(300, 170, 0.22, 'sine', 0.004, 0.22); }],   // Табунщик swings it round: a rope whirring past
    lassothrow: [250, () => { puff(0.2, 0.012); tone(380, 160, 0.2, 'sine', 0.005); }],   // swung up and thrown: a whoosh
    pipe:       [300, () => { tone(660, 667, 0.1, 'triangle', 0.007); tone(880, 889, 0.1, 'triangle', 0.007, 0.07); tone(990, 1000, 0.1, 'triangle', 0.007, 0.14); tone(1320, 1333, 0.1, 'triangle', 0.007, 0.21); puff(0.08, 0.003); }],   // Колдовская свирель: four quick rising notes, breathy
    thrallbite: [140, () => { tone(520, 260, 0.05, 'square', 0.008); puff(0.05, 0.01); }],   // a spellbound foe bites its own: a short snap
    tumble:     [260, () => { puff(0.3, 0.008); tone(150, 110, 0.12, 'triangle', 0.006); tone(190, 140, 0.1, 'triangle', 0.005, 0.12); }],   // Перекати-поле: a rustle of dry stems and two soft bumps as it sets off
    tumbleburst: [120, () => { puff(0.1, 0.01); tone(900, 500, 0.04, 'square', 0.004); tone(700, 380, 0.04, 'square', 0.004, 0.04); tone(1100, 600, 0.03, 'square', 0.003, 0.08); }],   // it falls apart: a crackle of snapping twigs
    auger:      [220, () => { tone(200, 520, 0.16, 'sawtooth', 0.0035); tone(300, 760, 0.14, 'triangle', 0.004, 0.03); puff(0.1, 0.004); }],   // Гномий бурав: a whirr that winds up as it is thrown
    augerbite:  [140, () => { tone(118, 92, 0.13, 'square', 0.0045); tone(170, 128, 0.1, 'sawtooth', 0.0035, 0.03); puff(0.07, 0.008); }],   // it bites in: a short grinding growl
    glassset:   [200, () => { tone(1760, 1740, 0.16, 'sine', 0.004); tone(2640, 2620, 0.1, 'sine', 0.002, 0.02); tone(210, 150, 0.06, 'triangle', 0.008); }],   // Зеркальщица sets a mirror down: a soft knock and the glass rings
    glassjump:  [140, () => { tone(980, 1960, 0.08, 'sine', 0.0045); tone(1480, 2940, 0.07, 'sine', 0.0022, 0.03); }],   // a reflection leaps out of the glass: a thin rising chime
    glasshit:   [150, () => { tone(930, 1470, 0.07, 'sine', 0.005); tone(1860, 2900, 0.06, 'triangle', 0.002, 0.02); }],   // …and lands: the hare's ping a fifth higher
    glassbreak: [180, () => { puff(0.12, 0.012); tone(2900, 2300, 0.05, 'square', 0.0035); tone(3600, 2700, 0.06, 'triangle', 0.005, 0.03); tone(2200, 1500, 0.07, 'square', 0.003, 0.06); tone(4100, 3500, 0.08, 'triangle', 0.003, 0.1); tone(1700, 1200, 0.09, 'triangle', 0.003, 0.15); }],   // the mirror shatters: a crack and splinters tinkling down
    yokefull:  [300, () => { tone(760, 1240, 0.06, 'sine', 0.006); tone(1140, 1720, 0.05, 'sine', 0.004, 0.07); }],   // Коромысло: a pail is full, a drop falls
    yokepour:  [300, () => { hiss(0, 0.5, 'bandpass', 900, 0.02, 0.8, 0.12); puff(0.3, 0.02); tone(260, 90, 0.34, 'sine', 0.018); [0, 0.06, 0.12].forEach((d, i) => tone(520 - i * 90, 300 - i * 50, 0.07, 'sine', 0.007, d)); }],   // …dead water goes over in a wave
    yokehit:   [140, () => { puff(0.1, 0.012); tone(420, 160, 0.09, 'sine', 0.01); tone(1300, 700, 0.05, 'triangle', 0.003, 0.02); }],   // …it breaks over them
    yokeheal:  [500, () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.22, 'sine', 0.011, 0.05 + i * 0.07)); [0, 0.08, 0.15, 0.24].forEach((d, i) => tone(900 + i * 140, 1500 + i * 160, 0.04, 'sine', 0.005, d)); hiss(0, 0.4, 'highpass', 3000, 0.006, 0.7, 0.1); }],   // …living water: bubbles, and four warm notes rising
    scrap:      [90, () => { puff(0.035, 0.0045); tone(660, 880, 0.04, 'triangle', 0.0035, 0.01); }],   // Лоскутница: a scrap of cloth flicks into her hand
    quilt:      [400, () => { [0, 0.08, 0.16].forEach((d, i) => tone(320 + i * 90, 210 + i * 60, 0.07, 'triangle', 0.007, d)); scrape(0.3, 0.01); puff(0.22, 0.014); tone(180, 420, 0.3, 'sine', 0.012); }],   // …the quilt flung out, cloth flapping as it opens
    quiltland:  [400, () => { tone(130, 58, 0.2, 'sine', 0.03); puff(0.2, 0.024); tone(260, 150, 0.09, 'triangle', 0.01, 0.02); [0, 0.05, 0.1, 0.15].forEach((d, i) => tone(1250 + i * 170, 1500 + i * 170, 0.025, 'triangle', 0.0045, 0.08 + d)); }],   // …drops over them with a soft thump, and the stitches run round it
    quiltoff:   [400, () => { [0, 0.05, 0.11, 0.18, 0.24].forEach((d, i) => tone(900 - i * 110, 1250 - i * 130, 0.035, 'triangle', 0.0055, d)); scrape(0.18, 0.009); puff(0.16, 0.01); }],   // …comes apart, seam by seam
    vankaout:   [500, () => { tone(320, 980, 0.2, 'triangle', 0.016); tone(660, 1500, 0.16, 'sine', 0.007, 0.06); }],   // Ванька-встанька: up he hops
    vankaland:  [500, () => { tone(210, 80, 0.12, 'sine', 0.03); puff(0.08, 0.016); [1319, 1760, 2093].forEach((f, i) => tone(f, f * 0.998, 0.4, 'sine', 0.008 - i * 0.002, 0.05 + i * 0.05)); }],   // …down on his round bottom, and the little bell in him rings
    vankatock:  [160, () => { tone(1568, 1562, 0.24, 'sine', 0.005); tone(520, 470, 0.05, 'triangle', 0.006); }],   // …a swing past everybody
    vankahit:   [130, () => { tone(430, 190, 0.07, 'triangle', 0.02); puff(0.03, 0.012); tone(1760, 1752, 0.26, 'sine', 0.007); }],   // …a knock of the wooden head
    vankahit2:  [130, () => { tone(330, 110, 0.1, 'triangle', 0.028); tone(120, 60, 0.09, 'sine', 0.024); puff(0.05, 0.018); [1760, 2637].forEach((f, i) => tone(f, f * 0.997, 0.3, 'sine', 0.008 - i * 0.003, i * 0.03)); }],   // …with all his swing
    vankashove: [300, () => { tone(240, 620, 0.12, 'triangle', 0.018); puff(0.06, 0.014); [1319, 1568, 2093].forEach((f, i) => tone(f, f, 0.2, 'sine', 0.007, 0.03 + i * 0.05)); }],   // …the hero gives him a shove
    vankaspin:  [300, () => { tone(260, 900, 0.4, 'triangle', 0.018); hiss(0, 0.7, 'bandpass', 1400, 0.014, 1.2, 0.1); [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, f, 0.22, 'sine', 0.008, 0.04 + i * 0.06)); }],   // …and sets him whirling
    vankabow:   [500, () => { tone(280, 1100, 0.24, 'triangle', 0.018); }],   // …his time is up: he springs into the air
    vankathump: [300, () => { tone(140, 44, 0.3, 'sine', 0.045); puff(0.2, 0.03); tone(300, 120, 0.12, 'triangle', 0.02); [2093, 1568, 1047].forEach((f, i) => tone(f, f * 0.995, 0.36, 'sine', 0.009, 0.08 + i * 0.09)); }],   // …and thumps down
    beadsnap:   [500, () => { tone(1500, 260, 0.07, 'triangle', 0.026); hiss(0, 0.05, 'highpass', 4200, 0.02); [0.07, 0.11, 0.14, 0.19, 0.23, 0.29, 0.34, 0.42].forEach((d, i) => tone(2100 + (i * 7 % 5) * 330, 2060 + (i * 7 % 5) * 330, 0.05, 'sine', 0.011 - i * 0.0009, d)); }],   // Стеклянные бусы: the string snaps, and glass patters over the ground
    beadslip0:  [90, () => { tone(520, 1500, 0.09, 'sine', 0.013); tone(1500, 300, 0.12, 'sine', 0.011, 0.09); tone(140, 58, 0.1, 'sine', 0.028, 0.2); puff(0.06, 0.014); }],   // …a heel shoots up, and down he goes on his back
    beadslip1:  [90, () => { tone(330, 170, 0.06, 'triangle', 0.016); tone(160, 64, 0.1, 'sine', 0.026, 0.08); }],   // …and takes another with him
    beadslip2:  [90, () => { tone(400, 200, 0.06, 'triangle', 0.015); tone(180, 70, 0.1, 'sine', 0.024, 0.08); }],
    beadget0:   [60, () => { tone(1568, 1568, 0.12, 'sine', 0.013); tone(3136, 3136, 0.06, 'sine', 0.004); }],   // …picked up, glass on glass
    beadget1:   [60, () => { tone(1760, 1760, 0.12, 'sine', 0.013); tone(3520, 3520, 0.06, 'sine', 0.004); }],
    beadget2:   [60, () => { tone(2093, 2093, 0.12, 'sine', 0.013); tone(4186, 4186, 0.06, 'sine', 0.004); }],
    beadset:    [500, () => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f, 0.22, 'sine', 0.01, i * 0.06)); hiss(0.2, 0.1, 'highpass', 5000, 0.005); }],   // …strung again
    yawnready:  [600, () => { [784, 1175].forEach((f, i) => tone(f, f * 0.997, 0.3, 'sine', 0.006, i * 0.12)); hiss(0, 0.14, 'highpass', 5200, 0.004); }],   // Сон-трава: the flowers open
    yawnpuff:   [400, () => { hiss(0, 0.4, 'bandpass', 2600, 0.02, 0.8, 0.06); [1175, 988, 784, 659].forEach((f, i) => tone(f, f * 0.98, 0.3, 'sine', 0.008, i * 0.09)); }],   // …and shake their pollen out
    yawn0:      [90, () => { tone(620, 980, 0.13, 'triangle', 0.013); tone(980, 430, 0.26, 'triangle', 0.014, 0.12); hiss(0.1, 0.24, 'bandpass', 1900, 0.008, 1.6, 0.05); }],   // …a yawn, small,
    yawn1:      [90, () => { tone(250, 430, 0.18, 'sawtooth', 0.007); tone(430, 170, 0.34, 'sawtooth', 0.008, 0.17); tone(500, 860, 0.18, 'sine', 0.008); tone(860, 340, 0.34, 'sine', 0.009, 0.17); hiss(0.1, 0.36, 'bandpass', 1100, 0.012, 1.4, 0.08); }],   // …middling
    yawn2:      [90, () => { tone(110, 190, 0.24, 'sawtooth', 0.012); tone(190, 72, 0.44, 'sawtooth', 0.013, 0.22); tone(330, 570, 0.24, 'sine', 0.008); tone(570, 216, 0.44, 'sine', 0.008, 0.22); hiss(0.14, 0.46, 'bandpass', 620, 0.018, 1.3, 0.1); }],   // …and great
    nap0:       [450, () => { hiss(0, 0.3, 'bandpass', 260, 0.022, 2.4, 0.1); for (let i = 0; i < 5; i++) tone(74 + i * 4, 66, 0.045, 'sawtooth', 0.008, 0.03 + i * 0.055); tone(520, 760, 0.26, 'sine', 0.004, 0.4); }],   // …snores
    nap1:       [450, () => { hiss(0, 0.26, 'bandpass', 380, 0.02, 2.2, 0.1); for (let i = 0; i < 4; i++) tone(98 + i * 5, 88, 0.045, 'sawtooth', 0.007, 0.03 + i * 0.06); tone(690, 990, 0.22, 'sine', 0.004, 0.36); }],
    dreamup:    [400, () => { [[659, 0], [988, 0.1], [1319, 0.2], [1976, 0.32]].forEach(([f, d]) => { tone(f, f, 0.5, 'sine', 0.012, d); tone(f * 2.01, f * 2, 0.3, 'sine', 0.003, d); }); hiss(0.05, 0.5, 'bandpass', 4200, 0.005, 1.2, 0.1); }],   // …a prophetic dream comes,
    dreamed:    [200, () => { [[1319, 1398, 0], [1047, 984, 0.055], [1568, 1662, 0.11], [1245, 1170, 0.165], [2093, 2219, 0.22]].forEach(([f, to, d]) => tone(f, to, 0.24, 'sine', 0.013, d)); tone(220, 440, 0.4, 'triangle', 0.018); hiss(0, 0.45, 'bandpass', 1500, 0.018, 1, 0.12); }],   // …and comes true
    napwake:    [70, () => { tone(1500, 520, 0.045, 'sine', 0.012); tone(300, 760, 0.1, 'triangle', 0.013, 0.03); hiss(0, 0.04, 'highpass', 3800, 0.012); }],   // …the bubble pops, and up it starts
    gildready:  [500, () => { [1568, 2093].forEach((f, i) => tone(f, f * 1.004, 0.16, 'sine', 0.007, i * 0.07)); }],   // Змеёвка: she can turn again
    gildslip:   [300, () => { hiss(0, 0.32, 'highpass', 3600, 0.034, 0.7, 0.04); tone(980, 240, 0.22, 'triangle', 0.018); tone(1470, 360, 0.18, 'sine', 0.008, 0.03); }],   // …down into a little snake, and away
    gildtouch0: [60, () => { tone(2093, 2080, 0.2, 'sine', 0.013); tone(4186, 4170, 0.09, 'triangle', 0.005); }],   // …gold runs up a foe
    gildtouch1: [60, () => { tone(2349, 2336, 0.2, 'sine', 0.013); tone(4698, 4680, 0.09, 'triangle', 0.005); }],
    gildtouch2: [60, () => { tone(2637, 2622, 0.22, 'sine', 0.013); tone(5274, 5250, 0.09, 'triangle', 0.005); }],
    gildup:     [300, () => { hiss(0, 0.18, 'highpass', 4200, 0.018); tone(320, 900, 0.18, 'triangle', 0.016); tone(1318, 1326, 0.24, 'sine', 0.009, 0.12); }],   // …she stands up again
    gildoff:    [120, () => { hiss(0, 0.07, 'bandpass', 4200, 0.011, 1.8); tone(1240, 860, 0.06, 'triangle', 0.007); }],   // …the gold flakes off
    gildburst0: [70, () => { hiss(0, 0.08, 'highpass', 5200, 0.024); tone(3136, 3000, 0.16, 'sine', 0.011); tone(1760, 1700, 0.22, 'triangle', 0.012, 0.02); tone(140, 60, 0.1, 'sine', 0.026); }],   // …a statue flies to pieces
    gildburst1: [70, () => { hiss(0, 0.08, 'highpass', 5600, 0.024); tone(3520, 3360, 0.16, 'sine', 0.011); tone(1976, 1900, 0.22, 'triangle', 0.012, 0.02); tone(150, 62, 0.1, 'sine', 0.026); }],
    gildburst2: [70, () => { hiss(0, 0.09, 'highpass', 4800, 0.024); tone(2794, 2680, 0.18, 'sine', 0.011); tone(1568, 1500, 0.24, 'triangle', 0.012, 0.02); tone(130, 56, 0.11, 'sine', 0.026); }],
    talewolf:   [500, () => { tone(150, 470, 0.34, 'triangle', 0.018); tone(470, 300, 0.42, 'triangle', 0.016, 0.32); tone(152, 476, 0.34, 'sine', 0.012); tone(476, 304, 0.42, 'sine', 0.01, 0.32); hiss(0.05, 0.5, 'bandpass', 700, 0.008, 1.6); }],   // Сказочница: two hands folded, and a wolf howls
    taleowl:    [500, () => { tone(350, 330, 0.16, 'sine', 0.024); tone(390, 320, 0.4, 'sine', 0.026, 0.22); tone(702, 660, 0.16, 'sine', 0.005); tone(780, 640, 0.4, 'sine', 0.005, 0.22); hiss(0, 0.5, 'lowpass', 500, 0.014); }],   // …an owl hoots
    talehare:   [500, () => { tone(620, 1240, 0.08, 'triangle', 0.012); tone(740, 1480, 0.08, 'triangle', 0.012, 0.1); tone(930, 1860, 0.1, 'sine', 0.01, 0.2); }],   // …a hare squeaks
    talebite:   [140, () => { tone(210, 48, 0.16, 'sawtooth', 0.02); tone(1500, 340, 0.05, 'triangle', 0.016); tone(95, 40, 0.16, 'sine', 0.034); puff(0.07, 0.018); }],   // …the great jaws snap shut on them
    talesnap:   [140, () => { tone(1300, 380, 0.04, 'triangle', 0.012); tone(150, 70, 0.07, 'sine', 0.016); }],   // …on nobody
    taleflap:   [140, () => { hiss(0, 0.24, 'lowpass', 760, 0.04); tone(170, 62, 0.2, 'sine', 0.026); hiss(0.05, 0.2, 'bandpass', 1500, 0.01, 0.8); }],   // …a beat of the great wings
    talehop:    [120, () => { tone(280, 560, 0.08, 'triangle', 0.01); puff(0.04, 0.009); }],   // …a hop
    talebonk:   [300, () => { tone(620, 230, 0.1, 'triangle', 0.024); tone(540, 200, 0.12, 'triangle', 0.02, 0.05); tone(130, 50, 0.16, 'sine', 0.032); [1568, 2093, 2637].forEach((f, i) => tone(f, f * 0.996, 0.3, 'sine', 0.007, 0.08 + i * 0.07)); }],   // …the hare is gone, and their heads knock together
    talegone:   [300, () => { tone(900, 300, 0.12, 'sine', 0.01); puff(0.08, 0.012); }],   // …gone, and nobody there
    solo:       [500, () => { tone(1100, 2300, 0.16, 'sine', 0.014); tone(2300, 1500, 0.2, 'sine', 0.013, 0.17); tone(1650, 3450, 0.16, 'sine', 0.003); [0.3, 0.42].forEach(d => { tone(150, 62, 0.08, 'sine', 0.03, d); puff(0.04, 0.012); }); tone(300, 420, 0.12, 'triangle', 0.01, 0.42); }],   // Гусляр: a whistle through two fingers, and out steps the dancer
    solokick:   [120, () => { tone(170, 60, 0.07, 'sine', 0.026); tone(150, 55, 0.07, 'sine', 0.022, 0.1); puff(0.04, 0.012); tone(880, 520, 0.03, 'triangle', 0.006, 0.02); }],   // …heel and toe, and somebody flies
    soloend:    [300, () => { [0, 0.07, 0.14].forEach((d, i) => tone(180 - i * 20, 56, 0.08, 'sine', 0.026, d)); tone(420, 210, 0.3, 'triangle', 0.012, 0.16); tone(90, 40, 0.26, 'sine', 0.034, 0.2); puff(0.2, 0.024); }],   // …three stamps, and down it goes
    // Рукавичка: it dangles on its string, ready; is dropped; plumps down, warm; the guests creep in one after another as in the tale, each with a deeper voice: a mouse, a frog, a hare, a fox, a wolf, a boar, a bear, and
    // Удочка: ready again; the line whirrs out; plop; a bite, the little bell on the rod; out it comes; it smacks down, a tone higher for each one in a row; off the hook; wound in empty; «Уха!», it bubbles and the spoon rings
    rodready: [600, () => { [784, 1047].forEach((f, i) => tone(f, f + 2, 0.16, 'triangle', 0.014, i * 0.09)); }],
    rodcast: [200, () => { hiss(0, 0.2, 'bandpass', 1500, 0.07, 0.8, 0.05); for (let i = 0; i < 7; i++) tone(1500 - i * 70, 1450 - i * 70, 0.012, 'square', 0.012, 0.05 + i * 0.03); }],
    rodplop: [150, () => { tone(300, 620, 0.06, 'sine', 0.1); tone(520, 900, 0.05, 'sine', 0.05, 0.07); hiss(0.01, 0.12, 'bandpass', 1900, 0.04, 0.8); }],
    rodbite: [250, () => { tone(520, 170, 0.1, 'sine', 0.12); for (let i = 0; i < 6; i++) { tone(2093, 2096, 0.08, 'sine', 0.035, 0.03 + i * 0.075); tone(2637, 2640, 0.06, 'sine', 0.02, 0.06 + i * 0.075); } }],
    rodstrike: [150, () => { hiss(0, 0.16, 'bandpass', 2300, 0.11, 0.9, 0.02); tone(180, 760, 0.16, 'sawtooth', 0.035); hiss(0.05, 0.3, 'highpass', 2600, 0.05, 0.7, 0.03); tone(620, 1240, 0.18, 'sine', 0.05, 0.05); }],
    rodland0: [60, () => { hiss(0, 0.07, 'lowpass', 900, 0.2, 0.7); tone(210, 70, 0.09, 'sine', 0.13); hiss(0.02, 0.22, 'bandpass', 1700, 0.07, 0.8, 0.02); tone(392, 394, 0.16, 'triangle', 0.05, 0.03); tone(588, 591, 0.1, 'sine', 0.025, 0.09); }],
    rodland1: [60, () => { hiss(0, 0.07, 'lowpass', 900, 0.2, 0.7); tone(216, 70, 0.09, 'sine', 0.13); hiss(0.02, 0.22, 'bandpass', 1860, 0.07, 0.8, 0.02); tone(440, 442, 0.16, 'triangle', 0.05, 0.03); tone(660, 663, 0.1, 'sine', 0.025, 0.09); }],
    rodland2: [60, () => { hiss(0, 0.07, 'lowpass', 900, 0.2, 0.7); tone(222, 70, 0.09, 'sine', 0.13); hiss(0.02, 0.22, 'bandpass', 2020, 0.07, 0.8, 0.02); tone(494, 496, 0.16, 'triangle', 0.05, 0.03); tone(741, 744, 0.1, 'sine', 0.025, 0.09); }],
    rodland3: [60, () => { hiss(0, 0.07, 'lowpass', 900, 0.2, 0.7); tone(228, 70, 0.09, 'sine', 0.13); hiss(0.02, 0.22, 'bandpass', 2180, 0.07, 0.8, 0.02); tone(523, 525, 0.16, 'triangle', 0.05, 0.03); tone(784, 787, 0.1, 'sine', 0.025, 0.09); }],
    rodland4: [60, () => { hiss(0, 0.07, 'lowpass', 900, 0.2, 0.7); tone(234, 70, 0.09, 'sine', 0.13); hiss(0.02, 0.22, 'bandpass', 2340, 0.07, 0.8, 0.02); tone(587, 589, 0.16, 'triangle', 0.05, 0.03); tone(880, 883, 0.1, 'sine', 0.025, 0.09); }],
    rodland5: [60, () => { hiss(0, 0.07, 'lowpass', 900, 0.2, 0.7); tone(240, 70, 0.09, 'sine', 0.13); hiss(0.02, 0.22, 'bandpass', 2500, 0.07, 0.8, 0.02); tone(659, 661, 0.16, 'triangle', 0.05, 0.03); tone(988, 991, 0.1, 'sine', 0.025, 0.09); }],
    rodland6: [60, () => { hiss(0, 0.07, 'lowpass', 900, 0.2, 0.7); tone(246, 70, 0.09, 'sine', 0.13); hiss(0.02, 0.22, 'bandpass', 2660, 0.07, 0.8, 0.02); tone(740, 742, 0.16, 'triangle', 0.05, 0.03); tone(1110, 1113, 0.1, 'sine', 0.025, 0.09); }],
    rodland7: [60, () => { hiss(0, 0.07, 'lowpass', 900, 0.2, 0.7); tone(252, 70, 0.09, 'sine', 0.13); hiss(0.02, 0.22, 'bandpass', 2820, 0.07, 0.8, 0.02); tone(784, 786, 0.16, 'triangle', 0.05, 0.03); tone(1176, 1179, 0.1, 'sine', 0.025, 0.09); }],
    rodslip: [300, () => { tone(880, 220, 0.24, 'triangle', 0.07); tone(1320, 300, 0.12, 'sawtooth', 0.02); tone(380, 190, 0.1, 'sine', 0.08, 0.2); }],
    rodwind: [300, () => { for (let i = 0; i < 9; i++) tone(900 + (i % 2) * 220, 880, 0.012, 'square', 0.016, i * 0.04); }],
    rodsoup: [400, () => { for (let i = 0; i < 6; i++) tone(240 + (i * 97) % 180, 420 + (i * 97) % 200, 0.07, 'sine', 0.05, i * 0.06); hiss(0.05, 0.7, 'bandpass', 1100, 0.05, 0.7, 0.1); [523, 659, 784, 1047].forEach((f, i) => tone(f, f + 2, 0.34, 'triangle', 0.045, 0.12 + i * 0.07)); [2349, 2794].forEach((f, i) => tone(f, f + 4, 0.12, 'sine', 0.025, 0.5 + i * 0.12)); }],
    // Море в бутылке: full again; the cork is out; the three waves, each a tone higher; «Замри!», a bell and then not a drop; a figure bursts, higher and higher; every one of them; they come to
    seaready: [600, () => { [1175, 1568].forEach((f, i) => tone(f, f + 3, 0.2, 'sine', 0.014, i * 0.08)); hiss(0, 0.24, 'bandpass', 1500, 0.014, 0.8, 0.1); }],
    seaopen: [300, () => { tone(240, 760, 0.07, 'sine', 0.11); hiss(0.03, 0.05, 'highpass', 2400, 0.06, 0.7); for (let i = 0; i < 5; i++) tone(420 + i * 70, 560 + i * 90, 0.06, 'sine', 0.035, 0.12 + i * 0.07); hiss(0.12, 0.34, 'bandpass', 900, 0.05, 0.8, 0.1); }],
    seawave0: [400, () => { hiss(0, 0.95, 'lowpass', 700, 0.17, 0.6, 0.3); hiss(0.25, 0.75, 'bandpass', 2200, 0.06, 0.6, 0.25); tone(70, 120, 0.5, 'sine', 0.06); tone(330, 331, 0.22, 'triangle', 0.05); tone(495, 497, 0.3, 'triangle', 0.03, 0.08); }],
    seawave1: [400, () => { hiss(0, 0.95, 'lowpass', 920, 0.17, 0.6, 0.3); hiss(0.25, 0.75, 'bandpass', 2700, 0.06, 0.6, 0.25); tone(78, 134, 0.5, 'sine', 0.06); tone(392, 393, 0.22, 'triangle', 0.05); tone(588, 590, 0.3, 'triangle', 0.03, 0.08); }],
    seawave2: [400, () => { hiss(0, 0.95, 'lowpass', 1140, 0.17, 0.6, 0.3); hiss(0.25, 0.75, 'bandpass', 3200, 0.06, 0.6, 0.25); tone(86, 148, 0.5, 'sine', 0.06); tone(494, 495, 0.22, 'triangle', 0.05); tone(741, 743, 0.3, 'triangle', 0.03, 0.08); }],
    seastill: [400, () => { tone(988, 990, 0.6, 'sine', 0.05); tone(1976, 1980, 0.5, 'sine', 0.026, 0.01); tone(1319, 1321, 0.5, 'sine', 0.03, 0.09); tone(494, 494, 0.5, 'triangle', 0.04); hiss(0, 0.05, 'highpass', 3000, 0.07, 0.7); }],
    seapop0: [60, () => { tone(262, 575, 0.05, 'sine', 0.06); tone(523, 525, 0.14, 'triangle', 0.045, 0.02); hiss(0, 0.16, 'bandpass', 900, 0.07, 0.8, 0.01); hiss(0.03, 0.12, 'highpass', 4200, 0.022, 0.7); }],
    seapop1: [60, () => { tone(294, 646, 0.05, 'sine', 0.06); tone(587, 589, 0.14, 'triangle', 0.045, 0.02); hiss(0, 0.16, 'bandpass', 1020, 0.07, 0.8, 0.01); hiss(0.03, 0.12, 'highpass', 4200, 0.022, 0.7); }],
    seapop2: [60, () => { tone(330, 725, 0.05, 'sine', 0.06); tone(659, 661, 0.14, 'triangle', 0.045, 0.02); hiss(0, 0.16, 'bandpass', 1140, 0.07, 0.8, 0.01); hiss(0.03, 0.12, 'highpass', 4200, 0.022, 0.7); }],
    seapop3: [60, () => { tone(392, 862, 0.05, 'sine', 0.06); tone(784, 786, 0.14, 'triangle', 0.045, 0.02); hiss(0, 0.16, 'bandpass', 1260, 0.07, 0.8, 0.01); hiss(0.03, 0.12, 'highpass', 4200, 0.022, 0.7); }],
    seapop4: [60, () => { tone(440, 968, 0.05, 'sine', 0.06); tone(880, 882, 0.14, 'triangle', 0.045, 0.02); hiss(0, 0.16, 'bandpass', 1380, 0.07, 0.8, 0.01); hiss(0.03, 0.12, 'highpass', 4200, 0.022, 0.7); }],
    seapop5: [60, () => { tone(494, 1087, 0.05, 'sine', 0.06); tone(988, 990, 0.14, 'triangle', 0.045, 0.02); hiss(0, 0.16, 'bandpass', 1500, 0.07, 0.8, 0.01); hiss(0.03, 0.12, 'highpass', 4200, 0.022, 0.7); }],
    seapop6: [60, () => { tone(588, 1292, 0.05, 'sine', 0.06); tone(1175, 1177, 0.14, 'triangle', 0.045, 0.02); hiss(0, 0.16, 'bandpass', 1620, 0.07, 0.8, 0.01); hiss(0.03, 0.12, 'highpass', 4200, 0.022, 0.7); }],
    seapop7: [60, () => { tone(660, 1451, 0.05, 'sine', 0.06); tone(1319, 1321, 0.14, 'triangle', 0.045, 0.02); hiss(0, 0.16, 'bandpass', 1740, 0.07, 0.8, 0.01); hiss(0.03, 0.12, 'highpass', 4200, 0.022, 0.7); }],
    seaall: [500, () => { [784, 988, 1175, 1568].forEach((f, i) => { tone(f, f + 2, 0.16 + i * 0.06, 'triangle', 0.045, i * 0.08); tone(f * 2, f * 2 + 3, 0.12, 'sine', 0.012, i * 0.08 + 0.02); }); hiss(0.1, 0.6, 'bandpass', 1400, 0.05, 0.6, 0.2); }],
    seaend: [300, () => { hiss(0, 0.5, 'bandpass', 900, 0.05, 0.6, 0.06); tone(494, 392, 0.16, 'triangle', 0.03); tone(392, 294, 0.22, 'triangle', 0.026, 0.12); }],
    // Уздечка: ready again; off it flies, jingling; on it is; up he gets, on a small one, a middling one, a big one (each with its own whinny); hoofbeats; trodden down, one after another; a kick with both hind legs, or at nobody; the mount is wounded; off he jumps; down it goes
    uzdready:   [600, () => { tone(1319, 1322, 0.16, 'sine', 0.014); tone(1760, 1764, 0.2, 'sine', 0.011, 0.06); tone(2349, 2349, 0.12, 'sine', 0.006, 0.12); }],
    uzdthrow:   [200, () => { hiss(0, 0.32, 'bandpass', 1100, 0.05, 0.8, 0.1); tone(240, 620, 0.26, 'triangle', 0.024); [2093, 2489, 2217].forEach((f, i) => tone(f, f, 0.05, 'sine', 0.012, 0.04 + i * 0.07)); }],
    uzdcatch:   [200, () => { hiss(0, 0.04, 'bandpass', 1700, 0.1, 0.9); tone(520, 300, 0.07, 'triangle', 0.05); [1760, 2217].forEach((f, i) => tone(f, f, 0.1, 'sine', 0.018, 0.03 + i * 0.05)); }],
    uzdon0:     [300, () => { tone(700, 1250, 0.1, 'triangle', 0.04); tone(1250, 620, 0.26, 'triangle', 0.036, 0.1); tone(1290, 660, 0.24, 'sine', 0.018, 0.12); [392, 523, 659].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.028, 0.16 + i * 0.06)); }],
    uzdon1:     [300, () => { tone(460, 830, 0.12, 'triangle', 0.045); tone(830, 380, 0.3, 'triangle', 0.04, 0.12); tone(860, 400, 0.28, 'sine', 0.02, 0.14); [330, 440, 554].forEach((f, i) => tone(f, f, 0.13, 'triangle', 0.03, 0.2 + i * 0.06)); }],
    uzdon2:     [300, () => { tone(210, 400, 0.14, 'triangle', 0.06); tone(400, 150, 0.4, 'triangle', 0.055, 0.14); hiss(0.1, 0.35, 'lowpass', 600, 0.06, 0.8); [220, 330, 440].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.034, 0.26 + i * 0.07)); }],
    uzdclop0:   [60, () => { tone(520, 300, 0.03, 'triangle', 0.03); tone(430, 260, 0.03, 'triangle', 0.024, 0.07); hiss(0, 0.025, 'bandpass', 1300, 0.03, 0.9); }],
    uzdclop1:   [90, () => { tone(170, 80, 0.07, 'triangle', 0.06); tone(140, 70, 0.07, 'triangle', 0.045, 0.1); hiss(0, 0.05, 'lowpass', 500, 0.05, 0.8); }],
    uzdtrod0: [50, () => { tone(196, 108, 0.09, 'triangle', 0.07); hiss(0, 0.06, 'lowpass', 900, 0.11, 0.8); tone(588, 588, 0.05, 'sine', 0.012, 0.02); }],
    uzdtrod1: [50, () => { tone(220, 121, 0.09, 'triangle', 0.07); hiss(0, 0.06, 'lowpass', 900, 0.11, 0.8); tone(660, 660, 0.05, 'sine', 0.012, 0.02); }],
    uzdtrod2: [50, () => { tone(262, 144, 0.09, 'triangle', 0.07); hiss(0, 0.06, 'lowpass', 900, 0.11, 0.8); tone(786, 786, 0.05, 'sine', 0.012, 0.02); }],
    uzdtrod3: [50, () => { tone(294, 162, 0.09, 'triangle', 0.07); hiss(0, 0.06, 'lowpass', 900, 0.11, 0.8); tone(882, 882, 0.05, 'sine', 0.012, 0.02); }],
    uzdtrod4: [50, () => { tone(330, 182, 0.09, 'triangle', 0.07); hiss(0, 0.06, 'lowpass', 900, 0.11, 0.8); tone(990, 990, 0.05, 'sine', 0.012, 0.02); }],
    uzdtrod5: [50, () => { tone(392, 216, 0.09, 'triangle', 0.07); hiss(0, 0.06, 'lowpass', 900, 0.11, 0.8); tone(1176, 1176, 0.05, 'sine', 0.012, 0.02); }],
    uzdkick:    [120, () => { tone(130, 46, 0.24, 'sine', 0.17); tone(300, 90, 0.12, 'triangle', 0.09); hiss(0, 0.12, 'lowpass', 1300, 0.17, 0.8); [1568, 2093].forEach((f, i) => tone(f, f * 0.98, 0.18, 'sine', 0.022, 0.02 + i * 0.05)); }],
    uzdrear:    [160, () => { hiss(0, 0.2, 'bandpass', 800, 0.06, 0.7, 0.06); tone(320, 170, 0.14, 'triangle', 0.035); }],
    uzdhit:     [160, () => { tone(620, 240, 0.16, 'triangle', 0.06); hiss(0, 0.07, 'bandpass', 1000, 0.08, 0.9); tone(1865, 1760, 0.14, 'sine', 0.018, 0.05); }],
    uzdoff:     [200, () => { tone(300, 780, 0.16, 'triangle', 0.04); hiss(0, 0.22, 'bandpass', 1200, 0.05, 0.7, 0.05); [523, 659].forEach((f, i) => tone(f, f, 0.09, 'triangle', 0.026, 0.1 + i * 0.06)); }],
    uzdfall:    [200, () => { tone(150, 50, 0.26, 'triangle', 0.1); hiss(0, 0.3, 'lowpass', 600, 0.12, 0.8); [1760, 1397, 1175].forEach((f, i) => tone(f, f, 0.08, 'sine', 0.014, 0.08 + i * 0.07)); }],
    // Платок для жмурок: ready again; off it flies; they spin him round, «раз, два, три»; the hero claps; one caught after another, a note higher each; enough of them; off a guardian he bounces; won; over; he has caught the hero
    zhmready:   [600, () => { tone(988, 992, 0.2, 'sine', 0.014); tone(1480, 1484, 0.24, 'sine', 0.01, 0.07); hiss(0, 0.06, 'highpass', 3600, 0.008); }],
    zhmthrow:   [200, () => { hiss(0, 0.3, 'bandpass', 900, 0.05, 0.7, 0.1); tone(280, 560, 0.24, 'triangle', 0.022); }],
    zhmspin:    [200, () => { [587, 587, 880].forEach((f, i) => { tone(f, f, i > 1 ? 0.2 : 0.09, 'triangle', 0.045, i * 0.2); tone(f * 2, f * 2, 0.08, 'sine', 0.012, i * 0.2); }); hiss(0, 0.6, 'bandpass', 700, 0.03, 1.2, 0.3); }],
    zhmclap:    [200, () => { hiss(0, 0.035, 'bandpass', 1500, 0.13, 0.9); hiss(0.012, 0.07, 'bandpass', 2300, 0.05, 0.8); tone(420, 260, 0.03, 'triangle', 0.03); }],
    zhmcatch0: [45, () => { tone(440, 660, 0.07, 'triangle', 0.05); tone(880, 880, 0.12, 'sine', 0.02, 0.05); hiss(0, 0.05, 'bandpass', 1100, 0.06, 0.9); tone(150, 80, 0.08, 'sine', 0.05); }],
    zhmcatch1: [45, () => { tone(494, 741, 0.07, 'triangle', 0.05); tone(988, 988, 0.12, 'sine', 0.02, 0.05); hiss(0, 0.05, 'bandpass', 1100, 0.06, 0.9); tone(150, 80, 0.08, 'sine', 0.05); }],
    zhmcatch2: [45, () => { tone(554, 831, 0.07, 'triangle', 0.05); tone(1108, 1108, 0.12, 'sine', 0.02, 0.05); hiss(0, 0.05, 'bandpass', 1100, 0.06, 0.9); tone(150, 80, 0.08, 'sine', 0.05); }],
    zhmcatch3: [45, () => { tone(587, 880, 0.07, 'triangle', 0.05); tone(1174, 1174, 0.12, 'sine', 0.02, 0.05); hiss(0, 0.05, 'bandpass', 1100, 0.06, 0.9); tone(150, 80, 0.08, 'sine', 0.05); }],
    zhmcatch4: [45, () => { tone(659, 988, 0.07, 'triangle', 0.05); tone(1318, 1318, 0.12, 'sine', 0.02, 0.05); hiss(0, 0.05, 'bandpass', 1100, 0.06, 0.9); tone(150, 80, 0.08, 'sine', 0.05); }],
    zhmcatch5: [45, () => { tone(740, 1110, 0.07, 'triangle', 0.05); tone(1480, 1480, 0.12, 'sine', 0.02, 0.05); hiss(0, 0.05, 'bandpass', 1100, 0.06, 0.9); tone(150, 80, 0.08, 'sine', 0.05); }],
    zhmcatch6: [45, () => { tone(880, 1320, 0.07, 'triangle', 0.05); tone(1760, 1760, 0.12, 'sine', 0.02, 0.05); hiss(0, 0.05, 'bandpass', 1100, 0.06, 0.9); tone(150, 80, 0.08, 'sine', 0.05); }],
    zhmfull:    [300, () => { [880, 1109, 1319].forEach((f, i) => { tone(f, f, 0.16, 'triangle', 0.034, i * 0.06); tone(f * 2, f * 2, 0.12, 'sine', 0.01, i * 0.06); }); }],
    zhmbump:    [160, () => { tone(180, 70, 0.2, 'triangle', 0.1); hiss(0, 0.1, 'lowpass', 700, 0.12, 0.8); [1319, 1175, 988].forEach((f, i) => { tone(f, f * 0.97, 0.09, 'sine', 0.018, 0.1 + i * 0.07); }); }],
    zhmwin:     [300, () => { [587, 740, 880, 1175, 1480].forEach((f, i) => { tone(f, f, 0.2, 'triangle', 0.038, i * 0.065); tone(f * 2, f * 2, 0.15, 'sine', 0.01, i * 0.065); }); hiss(0.1, 0.45, 'highpass', 5200, 0.016, 0.7); }],
    zhmend:     [200, () => { tone(740, 440, 0.2, 'triangle', 0.03); tone(494, 330, 0.24, 'triangle', 0.026, 0.12); hiss(0, 0.2, 'bandpass', 900, 0.02, 0.8); }],
    zhmgot:     [200, () => { tone(660, 1320, 0.1, 'triangle', 0.04); tone(1320, 520, 0.24, 'triangle', 0.036, 0.1); hiss(0, 0.05, 'bandpass', 1400, 0.05, 0.9); }],
    // Молодильное яблоко: ripe again; thrown; it bursts, juice all over; they giggle; one tagged after another, a note higher each; one grown up again; all of them: he is young himself
    molready:   [600, () => { tone(1319, 1325, 0.24, 'sine', 0.014); tone(1976, 1980, 0.26, 'sine', 0.01, 0.07); hiss(0, 0.03, 'highpass', 5000, 0.006); }],
    molthrow:   [200, () => { tone(300, 720, 0.26, 'triangle', 0.03); hiss(0, 0.22, 'bandpass', 1300, 0.026, 0.9); [1047, 1319].forEach((f, i) => tone(f, f, 0.1, 'sine', 0.014, 0.05 + i * 0.07)); }],
    molburst:   [200, () => { tone(420, 130, 0.12, 'triangle', 0.08); hiss(0, 0.07, 'bandpass', 1700, 0.11, 0.8); hiss(0.04, 0.34, 'lowpass', 1500, 0.05, 0.7); [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.28, 'sine', 0.02, 0.04 + i * 0.045)); }],
    molgiggle0: [200, () => { [988, 1175, 1047, 1319, 1175].forEach((f, i) => { tone(f, f * 1.18, 0.05, 'triangle', 0.024, 0.12 + i * 0.085); tone(f * 2, f * 2.3, 0.035, 'sine', 0.008, 0.125 + i * 0.085); }); }],
    molgiggle1: [200, () => { [1175, 988, 1319, 1109, 1397].forEach((f, i) => { tone(f, f * 1.18, 0.05, 'triangle', 0.024, 0.12 + i * 0.085); tone(f * 2, f * 2.3, 0.035, 'sine', 0.008, 0.125 + i * 0.085); }); }],
    molgiggle2: [200, () => { [1047, 1319, 1175, 1480, 1245, 1568].forEach((f, i) => { tone(f, f * 1.18, 0.05, 'triangle', 0.024, 0.12 + i * 0.085); tone(f * 2, f * 2.3, 0.035, 'sine', 0.008, 0.125 + i * 0.085); }); }],
    moltag0: [50, () => { tone(523, 784, 0.07, 'triangle', 0.045); tone(784, 784, 0.16, 'sine', 0.026, 0.06); tone(1046, 1046, 0.09, 'sine', 0.01, 0.06); hiss(0, 0.03, 'bandpass', 2600, 0.03, 1.2); }],
    moltag1: [50, () => { tone(587, 880, 0.07, 'triangle', 0.045); tone(880, 880, 0.16, 'sine', 0.026, 0.06); tone(1174, 1174, 0.09, 'sine', 0.01, 0.06); hiss(0, 0.03, 'bandpass', 2600, 0.03, 1.2); }],
    moltag2: [50, () => { tone(659, 988, 0.07, 'triangle', 0.045); tone(988, 988, 0.16, 'sine', 0.026, 0.06); tone(1318, 1318, 0.09, 'sine', 0.01, 0.06); hiss(0, 0.03, 'bandpass', 2600, 0.03, 1.2); }],
    moltag3: [50, () => { tone(784, 1176, 0.07, 'triangle', 0.045); tone(1176, 1176, 0.16, 'sine', 0.026, 0.06); tone(1568, 1568, 0.09, 'sine', 0.01, 0.06); hiss(0, 0.03, 'bandpass', 2600, 0.03, 1.2); }],
    moltag4: [50, () => { tone(880, 1320, 0.07, 'triangle', 0.045); tone(1320, 1320, 0.16, 'sine', 0.026, 0.06); tone(1760, 1760, 0.09, 'sine', 0.01, 0.06); hiss(0, 0.03, 'bandpass', 2600, 0.03, 1.2); }],
    moltag5: [50, () => { tone(1047, 1570, 0.07, 'triangle', 0.045); tone(1570, 1570, 0.16, 'sine', 0.026, 0.06); tone(2094, 2094, 0.09, 'sine', 0.01, 0.06); hiss(0, 0.03, 'bandpass', 2600, 0.03, 1.2); }],
    moltag6: [50, () => { tone(1319, 1978, 0.07, 'triangle', 0.045); tone(1978, 1978, 0.16, 'sine', 0.026, 0.06); tone(2638, 2638, 0.09, 'sine', 0.01, 0.06); hiss(0, 0.03, 'bandpass', 2600, 0.03, 1.2); }],
    molgrow:    [90, () => { tone(620, 210, 0.14, 'triangle', 0.028); tone(180, 120, 0.12, 'sine', 0.03, 0.08); hiss(0, 0.04, 'bandpass', 900, 0.02, 1); }],
    molall:     [300, () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone(f, f, 0.2, 'triangle', 0.036, i * 0.06); tone(f * 2, f * 2, 0.16, 'sine', 0.01, i * 0.06); }); [1047, 1319, 1568].forEach(f => tone(f, f * 1.003, 0.7, 'sine', 0.014, 0.4)); hiss(0.1, 0.5, 'highpass', 5400, 0.014, 0.7); }],
    // one more; an arrow is lost in the wool; it is stuffed and hops; nobody has come; he puts it on; out they fly; bowl somebody over; come down; it wards off a blow; the last one; cools; its seams burst
    pytready:   [600, () => { tone(2093, 2100, 0.3, 'sine', 0.012); tone(3136, 3140, 0.22, 'sine', 0.006, 0.01); hiss(0, 0.03, 'highpass', 5000, 0.008); }],
    pytpay:     [300, () => { hiss(0, 0.05, 'bandpass', 1500, 0.07, 0.9); tone(260, 90, 0.12, 'sine', 0.07); [1568, 2349].forEach((f, i) => tone(f, f * 1.004, 0.4, 'sine', 0.03 - i * 0.012, 0.02 + i * 0.015)); hiss(0.04, 0.24, 'bandpass', 2400, 0.024, 0.8, 0.05); }],
    pytgrab:    [200, () => { tone(330, 560, 0.12, 'sawtooth', 0.014); tone(560, 400, 0.2, 'sawtooth', 0.012, 0.12); [1568, 1976, 2349].forEach((f, i) => tone(f, f, 0.2, 'sine', 0.014, 0.05 + i * 0.07)); }],
    pytfree:    [200, () => { tone(1175, 2349, 0.12, 'triangle', 0.03); tone(2349, 2360, 0.35, 'sine', 0.022, 0.08); hiss(0, 0.12, 'bandpass', 2200, 0.022, 0.9); }],
    pythop0:    [50, () => { hiss(0, 0.03, 'bandpass', 1100, 0.05, 1.1); tone(420, 210, 0.06, 'triangle', 0.045); tone(1319, 1323, 0.26, 'sine', 0.034, 0.01); tone(3640, 3646, 0.1, 'sine', 0.01, 0.01); }],
    pythop1:    [50, () => { hiss(0, 0.03, 'bandpass', 1100, 0.05, 1.1); tone(420, 210, 0.06, 'triangle', 0.045); tone(1480, 1484, 0.26, 'sine', 0.034, 0.01); tone(4085, 4091, 0.1, 'sine', 0.01, 0.01); }],
    pythop2:    [50, () => { hiss(0, 0.03, 'bandpass', 1100, 0.05, 1.1); tone(420, 210, 0.06, 'triangle', 0.045); tone(1661, 1665, 0.26, 'sine', 0.034, 0.01); tone(4584, 4590, 0.1, 'sine', 0.01, 0.01); }],
    pythop3:    [50, () => { hiss(0, 0.03, 'bandpass', 1100, 0.05, 1.1); tone(420, 210, 0.06, 'triangle', 0.045); tone(1976, 1980, 0.26, 'sine', 0.034, 0.01); tone(5454, 5460, 0.1, 'sine', 0.01, 0.01); }],
    pythop4:    [50, () => { hiss(0, 0.03, 'bandpass', 1100, 0.05, 1.1); tone(420, 210, 0.06, 'triangle', 0.045); tone(2217, 2221, 0.26, 'sine', 0.034, 0.01); tone(6119, 6125, 0.1, 'sine', 0.01, 0.01); }],
    pythop5:    [50, () => { hiss(0, 0.03, 'bandpass', 1100, 0.05, 1.1); tone(420, 210, 0.06, 'triangle', 0.045); tone(2637, 2641, 0.26, 'sine', 0.034, 0.01); tone(7278, 7284, 0.1, 'sine', 0.01, 0.01); }],
    pytback:    [300, () => { hiss(0, 0.04, 'lowpass', 1400, 0.05); tone(300, 170, 0.07, 'triangle', 0.04); [1319, 1661, 1976, 2637].forEach((f, i) => tone(f, f * 1.003, 0.3, 'sine', 0.026, 0.05 + i * 0.05)); [0.1, 0.17, 0.22, 0.29].forEach((d, i) => { tone(3300 + i * 260, 3200 + i * 260, 0.05, 'triangle', 0.011, d); }); }],
    pytslip:    [300, () => { tone(880, 494, 0.16, 'triangle', 0.022); tone(660, 330, 0.2, 'triangle', 0.016, 0.12); hiss(0, 0.16, 'bandpass', 1600, 0.014, 0.8, 0.04); }],
    pythome:    [300, () => { hiss(0, 0.03, 'lowpass', 1300, 0.032); tone(1319, 1312, 0.2, 'sine', 0.016, 0.01); }],
    pytroll:    [300, () => { hiss(0, 0.05, 'bandpass', 1500, 0.06, 0.9); tone(220, 84, 0.12, 'sine', 0.06); [0, 0.08, 0.17, 0.27, 0.38, 0.5].forEach((d, i) => { tone(1480 - i * 40, 1440 - i * 40, 0.05, 'sine', 0.022 - i * 0.002, 0.03 + d); hiss(0.03 + d, 0.04, 'highpass', 3000, 0.012); }); }],
    pytlie:     [300, () => { [0, 0.09, 0.16, 0.21, 0.25, 0.28, 0.3].forEach((d, i) => { tone(1560 + i * 30, 1500 + i * 30, 0.05, 'triangle', 0.017 - i * 0.002, d); }); }],
    pytpick:    [300, () => { hiss(0, 0.03, 'lowpass', 1400, 0.036); [1568, 2093, 2349].forEach((f, i) => tone(f, f * 1.003, 0.24, 'sine', 0.022, 0.01 + i * 0.05)); }],
    mitready:   [600, () => { [587, 784].forEach((f, i) => tone(f, f * 1.1, 0.09, 'triangle', 0.007, i * 0.08)); }],
    mittoss:    [300, () => { hiss(0, 0.26, 'bandpass', 1500, 0.024, 0.9, 0.04); tone(420, 780, 0.2, 'triangle', 0.016); }],
    mitland:    [300, () => { tone(170, 70, 0.16, 'sine', 0.06); hiss(0, 0.16, 'lowpass', 900, 0.034); [392, 494, 587].forEach((f, i) => tone(f, f * 1.01, 0.22, 'triangle', 0.013, 0.06 + i * 0.06)); }],
    mitin0:     [60, () => { tone(1760, 2350, 0.06, 'triangle', 0.013); tone(2100, 1700, 0.05, 'triangle', 0.01, 0.07); hiss(0, 0.05, 'highpass', 3600, 0.006); }],
    mitin1:     [60, () => { tone(300, 420, 0.06, 'square', 0.009); tone(320, 460, 0.07, 'square', 0.009, 0.08); hiss(0, 0.05, 'bandpass', 1300, 0.008); }],
    mitin2:     [60, () => { tone(880, 1180, 0.07, 'triangle', 0.014); hiss(0, 0.04, 'lowpass', 1100, 0.022); hiss(0.07, 0.04, 'lowpass', 1100, 0.022); }],
    mitin3:     [60, () => { tone(760, 520, 0.08, 'sawtooth', 0.008); tone(820, 480, 0.09, 'sawtooth', 0.008, 0.09); hiss(0, 0.05, 'bandpass', 1500, 0.01); }],
    mitin4:     [60, () => { tone(210, 330, 0.12, 'sawtooth', 0.011); tone(330, 250, 0.14, 'sawtooth', 0.009, 0.1); hiss(0, 0.07, 'lowpass', 900, 0.018); }],
    mitin5:     [60, () => { tone(150, 120, 0.08, 'square', 0.011); tone(160, 110, 0.1, 'square', 0.011, 0.1); hiss(0, 0.1, 'lowpass', 700, 0.026); }],
    mitin6:     [60, () => { tone(110, 78, 0.28, 'sawtooth', 0.016); tone(74, 58, 0.26, 'sine', 0.04); hiss(0, 0.2, 'lowpass', 500, 0.03, 0.8, 0.03); }],
    mitin7:     [60, () => { tone(98, 70, 0.3, 'sawtooth', 0.016); tone(66, 50, 0.28, 'sine', 0.044); hiss(0, 0.22, 'lowpass', 460, 0.032, 0.8, 0.03); }],
    mitshot:    [80, () => { hiss(0, 0.09, 'bandpass', 1900, 0.026, 0.9); tone(520, 210, 0.1, 'triangle', 0.018, 0.05); }],
    mitfull:    [400, () => { [330, 392, 466, 523].forEach((f, i) => tone(f, f * 1.03, 0.1, 'triangle', 0.02, i * 0.06)); hiss(0, 0.3, 'bandpass', 700, 0.024, 0.8, 0.06); tone(130, 180, 0.24, 'sine', 0.03); }],
    mitempty:   [300, () => { tone(392, 247, 0.22, 'triangle', 0.013); hiss(0, 0.18, 'lowpass', 900, 0.014); }],
    mitput:     [400, () => { [392, 523, 659, 784].forEach((f, i) => tone(f, f * 1.01, 0.24, 'triangle', 0.02, i * 0.045)); hiss(0, 0.34, 'bandpass', 1200, 0.03, 0.8, 0.04); tone(196, 392, 0.2, 'sine', 0.036); }],
    mitout0:    [50, () => { tone(260, 720, 0.09, 'triangle', 0.022); hiss(0, 0.07, 'bandpass', 1600, 0.024); }],
    mitout1:    [50, () => { tone(290, 800, 0.09, 'triangle', 0.022); hiss(0, 0.07, 'bandpass', 1750, 0.024); }],
    mitout2:    [50, () => { tone(320, 880, 0.09, 'triangle', 0.022); hiss(0, 0.07, 'bandpass', 1900, 0.024); }],
    mithit0:    [70, () => { tone(160, 58, 0.13, 'sine', 0.055); hiss(0, 0.07, 'lowpass', 1200, 0.034); tone(390, 220, 0.05, 'triangle', 0.013); }],
    mithit1:    [70, () => { tone(178, 64, 0.13, 'sine', 0.055); hiss(0, 0.07, 'lowpass', 1300, 0.034); tone(440, 246, 0.05, 'triangle', 0.013); }],
    mithit2:    [70, () => { tone(198, 70, 0.13, 'sine', 0.055); hiss(0, 0.07, 'lowpass', 1400, 0.034); tone(494, 277, 0.05, 'triangle', 0.013); }],
    mitdrop:    [70, () => { tone(130, 52, 0.12, 'sine', 0.04); hiss(0, 0.08, 'lowpass', 800, 0.024); }],
    mitward:    [90, () => { hiss(0, 0.05, 'bandpass', 1500, 0.06, 0.9); tone(240, 90, 0.12, 'sine', 0.06); tone(988, 1319, 0.12, 'triangle', 0.013, 0.02); }],
    mitlast:    [90, () => { hiss(0, 0.06, 'bandpass', 1400, 0.06, 0.9); tone(220, 80, 0.14, 'sine', 0.06); [784, 587, 440].forEach((f, i) => tone(f, f * 0.98, 0.1, 'triangle', 0.012, 0.04 + i * 0.06)); }],
    mitcool:    [300, () => { tone(587, 330, 0.26, 'triangle', 0.011); hiss(0, 0.24, 'highpass', 3000, 0.008, 0.7, 0.05); }],
    mitburst:   [300, () => { hiss(0, 0.5, 'bandpass', 900, 0.075, 0.8); tone(170, 40, 0.34, 'sine', 0.085); hiss(0.02, 0.22, 'highpass', 2600, 0.03, 0.7); [880, 660, 990, 740].forEach((f, i) => tone(f, f * 0.7, 0.08, 'triangle', 0.013, 0.05 + i * 0.05)); }],
    // Клубок-путеводник: it hops at his heels, ready; leaps down and rolls off; stops, waiting; a run of notes as the thread is wound; knocks somebody aside; somebody falls over
    // the thread; a blow slides off; the whole of it in his hand; it rolls back over them; unwinds to nothing; is gone unwound
    clewready:  [600, () => { [659, 880].forEach((f, i) => tone(f, f * 1.12, 0.08, 'triangle', 0.007, i * 0.07)); }],
    clewroll:   [300, () => { tone(320, 760, 0.16, 'triangle', 0.02); hiss(0, 0.5, 'bandpass', 1400, 0.022, 0.9, 0.06); [523, 659, 784].forEach((f, i) => tone(f, f * 1.02, 0.12, 'triangle', 0.014, 0.05 + i * 0.07)); [0.1, 0.24, 0.36].forEach((d, i) => tone(190 - i * 20, 110, 0.06, 'sine', 0.022, d)); }],
    clewlie:    [300, () => { [0, 0.13, 0.22].forEach((d, i) => tone(230 - i * 20, 130, 0.07, 'sine', 0.026 - i * 0.006, d)); tone(1047, 1319, 0.16, 'triangle', 0.009, 0.08); }],
    clewwind0:  [70, () => { tone(523, 530, 0.09, 'triangle', 0.011); hiss(0, 0.05, 'highpass', 3600, 0.005); }],
    clewwind1:  [70, () => { tone(587, 594, 0.09, 'triangle', 0.011); hiss(0, 0.05, 'highpass', 3900, 0.005); }],
    clewwind2:  [70, () => { tone(659, 667, 0.09, 'triangle', 0.011); hiss(0, 0.05, 'highpass', 4200, 0.005); }],
    clewwind3:  [70, () => { tone(784, 793, 0.09, 'triangle', 0.011); hiss(0, 0.05, 'highpass', 4500, 0.005); }],
    clewbump:   [80, () => { tone(240, 110, 0.09, 'sine', 0.04); hiss(0, 0.06, 'bandpass', 1100, 0.02, 0.9); }],
    clewtrip0:  [90, () => { tone(430, 180, 0.12, 'triangle', 0.018); tone(140, 62, 0.12, 'sine', 0.034, 0.07); hiss(0.07, 0.07, 'lowpass', 900, 0.02); }],
    clewtrip1:  [90, () => { tone(380, 160, 0.12, 'triangle', 0.018); tone(125, 58, 0.12, 'sine', 0.034, 0.07); hiss(0.07, 0.07, 'lowpass', 800, 0.02); }],
    clewmiss:   [90, () => { hiss(0, 0.12, 'bandpass', 2600, 0.03, 1, 0.02); tone(988, 1480, 0.1, 'triangle', 0.014); }],
    clewcatch:  [400, () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.18, 'triangle', 0.02, i * 0.05)); tone(180, 90, 0.14, 'sine', 0.04); hiss(0.04, 0.3, 'bandpass', 1700, 0.02, 0.9, 0.05); }],
    clewhit0:   [70, () => { tone(150, 54, 0.14, 'sine', 0.06); hiss(0, 0.07, 'lowpass', 1200, 0.036); tone(330, 190, 0.05, 'triangle', 0.014); }],
    clewhit1:   [70, () => { tone(168, 60, 0.14, 'sine', 0.06); hiss(0, 0.07, 'lowpass', 1300, 0.036); tone(370, 210, 0.05, 'triangle', 0.014); }],
    clewhit2:   [70, () => { tone(188, 66, 0.14, 'sine', 0.06); hiss(0, 0.07, 'lowpass', 1400, 0.036); tone(415, 230, 0.05, 'triangle', 0.014); }],
    clewend:    [300, () => { [784, 659, 523].forEach((f, i) => tone(f, f * 0.98, 0.1, 'triangle', 0.01, i * 0.05)); hiss(0, 0.2, 'highpass', 3400, 0.008, 0.7, 0.05); }],
    clewgone:   [300, () => { tone(440, 262, 0.3, 'triangle', 0.012); hiss(0, 0.24, 'highpass', 3200, 0.008, 0.7, 0.05); }],
    // Гребень Яги: the comb whirls off, teeth ringing; a wood shoots up, creaking; a foe caught in the brushwood; a shot stuck in a trunk; the trees creak, and fall
    combready:  [600, () => { [880, 988, 1109, 1319].forEach((f, i) => tone(f, f, 0.09, 'triangle', 0.006, i * 0.04)); }],
    combthrow:  [300, () => { hiss(0, 0.26, 'bandpass', 1800, 0.026, 1.2, 0.05); [1319, 1175, 1047, 880, 784].forEach((f, i) => tone(f, f * 0.98, 0.06, 'triangle', 0.012, i * 0.035)); }],
    combgrow:   [300, () => { hiss(0, 0.5, 'bandpass', 900, 0.05, 0.7, 0.05); tone(60, 130, 0.4, 'sine', 0.06); [150, 190, 170, 230, 280].forEach((f, i) => tone(f, f * 1.7, 0.16, 'sawtooth', 0.009, i * 0.055)); hiss(0.12, 0.5, 'highpass', 4200, 0.016, 0.7, 0.08); }],
    combcatch0: [90, () => { hiss(0, 0.12, 'bandpass', 3000, 0.018, 0.9, 0.02); tone(240, 170, 0.07, 'triangle', 0.012); }],
    combcatch1: [90, () => { hiss(0, 0.14, 'bandpass', 2500, 0.018, 0.9, 0.02); tone(210, 150, 0.07, 'triangle', 0.012); }],
    combcatch2: [90, () => { hiss(0, 0.11, 'bandpass', 3600, 0.018, 0.9, 0.02); tone(270, 190, 0.07, 'triangle', 0.012); }],
    combshot0:  [70, () => { hiss(0, 0.03, 'bandpass', 1500, 0.04, 1.4); tone(300, 180, 0.09, 'triangle', 0.03); hiss(0.03, 0.14, 'highpass', 4800, 0.01); }],
    combshot1:  [70, () => { hiss(0, 0.03, 'bandpass', 1300, 0.04, 1.4); tone(260, 160, 0.09, 'triangle', 0.03); hiss(0.03, 0.14, 'highpass', 4400, 0.01); }],
    combeat:    [80, () => { hiss(0, 0.05, 'bandpass', 2400, 0.02, 1.2); [784, 1047, 1319].forEach((f, i) => tone(f, f * 1.02, 0.09, 'triangle', 0.016, i * 0.05)); }],
    combcreak:  [500, () => { tone(92, 128, 0.3, 'sawtooth', 0.016); tone(128, 84, 0.34, 'sawtooth', 0.018, 0.28); tone(310, 420, 0.2, 'triangle', 0.007, 0.1); tone(420, 260, 0.26, 'triangle', 0.007, 0.32); }],
    combfall:   [300, () => { hiss(0, 0.12, 'bandpass', 1100, 0.07, 0.8); tone(96, 34, 0.42, 'sine', 0.13); hiss(0.02, 0.5, 'lowpass', 700, 0.06); [0.03, 0.09, 0.16].forEach((d, i) => { hiss(d, 0.05, 'bandpass', 1700 - i * 300, 0.04, 1.2); tone(210 - i * 30, 90, 0.08, 'square', 0.01, d); }); hiss(0.1, 0.5, 'highpass', 4600, 0.014); }],
    // Коза-дереза: her horns are down, the bells on them ring; the run is as long as it counts; horns meet a foe, she bleats; a heavy one; the tossed foe
    // knocks the others aside, each higher; it lands; top-top-top with her hooves, and the last beat
    goatset:   [300, () => { tone(2100, 2060, 0.09, 'sine', 0.014); tone(3150, 3080, 0.06, 'sine', 0.008, 0.02); tone(2500, 2450, 0.08, 'sine', 0.01, 0.06); }],
    goatfull:  [300, () => { [0, 0.05, 0.1].forEach((d, i) => { tone(2100 + i * 400, 2060 + i * 400, 0.1, 'sine', 0.014, d); }); hiss(0, 0.05, 'lowpass', 500, 0.03); }],
    goatbutt0: [100, () => { tone(520, 150, 0.09, 'triangle', 0.06); hiss(0, 0.04, 'bandpass', 1500, 0.045, 1.2); tone(160, 60, 0.16, 'sine', 0.07); hiss(0.05, 0.22, 'bandpass', 1200, 0.018, 1); }],
    goatbutt1: [100, () => { tone(600, 150, 0.1, 'triangle', 0.075); hiss(0, 0.05, 'bandpass', 1500, 0.055, 1.2); tone(160, 48, 0.24, 'sine', 0.1); hiss(0.05, 0.3, 'bandpass', 1300, 0.024, 1);
      [0, 0.055, 0.11, 0.165].forEach((d, i) => { tone(620 - i * 20, 560 - i * 20, 0.045, 'sawtooth', 0.012, 0.09 + d); }); }],
    goatbig:   [120, () => { tone(420, 110, 0.12, 'triangle', 0.07); tone(1300, 500, 0.05, 'square', 0.012); hiss(0, 0.06, 'bandpass', 1000, 0.05, 1); tone(120, 42, 0.3, 'sine', 0.11); hiss(0.03, 0.2, 'lowpass', 600, 0.035); }],
    goatbowl0: [40, () => { tone(700, 420, 0.05, 'triangle', 0.035); hiss(0, 0.03, 'bandpass', 1800, 0.024, 1.4); }],
    goatbowl1: [40, () => { tone(790, 470, 0.05, 'triangle', 0.035); hiss(0, 0.03, 'bandpass', 1900, 0.024, 1.4); }],
    goatbowl2: [40, () => { tone(890, 530, 0.05, 'triangle', 0.035); hiss(0, 0.03, 'bandpass', 2000, 0.024, 1.4); }],
    goatbowl3: [40, () => { tone(1000, 600, 0.05, 'triangle', 0.035); hiss(0, 0.03, 'bandpass', 2100, 0.024, 1.4); }],
    goatbowl4: [40, () => { tone(1120, 670, 0.05, 'triangle', 0.035); hiss(0, 0.03, 'bandpass', 2200, 0.024, 1.4); }],
    goatland:  [70, () => { tone(180, 62, 0.13, 'sine', 0.06); hiss(0, 0.12, 'lowpass', 700, 0.034); }],
    goattop:   [300, () => { [0, 0.12, 0.24].forEach((d, i) => { tone(300 + i * 40, 120, 0.05, 'triangle', 0.05, d); hiss(d, 0.04, 'bandpass', 900 + i * 120, 0.034, 1.2); tone(110, 60, 0.08, 'sine', 0.05, d); }); }],
    goatstamp: [200, () => { tone(420, 110, 0.08, 'triangle', 0.07); tone(100, 34, 0.42, 'sine', 0.13); hiss(0, 0.07, 'bandpass', 900, 0.06, 1); hiss(0.03, 0.4, 'lowpass', 520, 0.06); }],
    // Кот учёный: the half of the chain is full, a clear link and a low one; he sings, a long mew over three notes; he tells, purring, a page turns, a harp goes
    // down to sleep; the chain runs out, link after link, and a bell; whoever it strikes; it drops
    // Птичница: one more has stuck, a note higher each time; enough of them for a shake; no room left; the string elbows its way; «га-га-га!»; off they fly one after another, higher and higher; all gone; they come off by themselves; the goose has preened itself
    divstick1: [90, () => { tone(196, 368, 0.05, 'sine', 0.05); tone(392, 395, 0.1, 'triangle', 0.045, 0.04); tone(1176, 1183, 0.14, 'sine', 0.016, 0.06); hiss(0, 0.04, 'bandpass', 900, 0.05, 1.4); }],
    divstick2: [90, () => { tone(220, 413, 0.05, 'sine', 0.05); tone(440, 444, 0.1, 'triangle', 0.045, 0.04); tone(1320, 1328, 0.14, 'sine', 0.016, 0.06); hiss(0, 0.04, 'bandpass', 990, 0.05, 1.4); }],
    divstick3: [90, () => { tone(247, 464, 0.05, 'sine', 0.05); tone(494, 498, 0.1, 'triangle', 0.045, 0.04); tone(1482, 1491, 0.14, 'sine', 0.016, 0.06); hiss(0, 0.04, 'bandpass', 1080, 0.05, 1.4); }],
    divstick4: [90, () => { tone(261, 491, 0.05, 'sine', 0.05); tone(523, 528, 0.1, 'triangle', 0.045, 0.04); tone(1569, 1579, 0.14, 'sine', 0.016, 0.06); hiss(0, 0.04, 'bandpass', 1170, 0.05, 1.4); }],
    divstick5: [90, () => { tone(293, 551, 0.05, 'sine', 0.05); tone(587, 592, 0.1, 'triangle', 0.045, 0.04); tone(1761, 1772, 0.14, 'sine', 0.016, 0.06); hiss(0, 0.04, 'bandpass', 1260, 0.05, 1.4); }],
    divstick6: [90, () => { tone(329, 619, 0.05, 'sine', 0.05); tone(659, 665, 0.1, 'triangle', 0.045, 0.04); tone(1977, 1990, 0.14, 'sine', 0.016, 0.06); hiss(0, 0.04, 'bandpass', 1350, 0.05, 1.4); }],
    divstick7: [90, () => { tone(349, 656, 0.05, 'sine', 0.05); tone(698, 704, 0.1, 'triangle', 0.045, 0.04); tone(2094, 2107, 0.14, 'sine', 0.016, 0.06); hiss(0, 0.04, 'bandpass', 1440, 0.05, 1.4); }],
    divstick8: [90, () => { tone(392, 736, 0.05, 'sine', 0.05); tone(784, 791, 0.1, 'triangle', 0.045, 0.04); tone(2352, 2367, 0.14, 'sine', 0.016, 0.06); hiss(0, 0.04, 'bandpass', 1530, 0.05, 1.4); }],
    divset: [400, () => { tone(784, 786, 0.1, 'triangle', 0.045, 0.06); tone(1046, 1048, 0.2, 'triangle', 0.045, 0.16); tone(523, 524, 0.28, 'sine', 0.03, 0.16); }],
    divfull: [400, () => { tone(440, 380, 0.09, 'sawtooth', 0.026, 0.05); tone(494, 420, 0.1, 'sawtooth', 0.028, 0.18); tone(1318, 1320, 0.22, 'triangle', 0.03, 0.2); }],
    divelbow: [160, () => { tone(210, 120, 0.07, 'triangle', 0.05); hiss(0, 0.05, 'bandpass', 700, 0.05, 1); }],
    divring: [400, () => { tone(440, 352, 0.13, 'sawtooth', 0.042, 0.0); tone(660, 563, 0.11, 'square', 0.012, 0.0); hiss(0.0, 0.1, 'bandpass', 1500, 0.05, 2, 0.01); tone(494, 395, 0.13, 'sawtooth', 0.042, 0.17); tone(741, 632, 0.11, 'square', 0.012, 0.17); hiss(0.17, 0.1, 'bandpass', 1500, 0.05, 2, 0.01); tone(466, 373, 0.13, 'sawtooth', 0.042, 0.34); tone(699, 596, 0.11, 'square', 0.012, 0.34); hiss(0.34, 0.1, 'bandpass', 1500, 0.05, 2, 0.01); tone(1046, 1050, 0.5, 'triangle', 0.03, 0.02); tone(98, 60, 0.4, 'sine', 0.09); }],
    divpop0: [40, () => { tone(330, 495, 0.06, 'triangle', 0.06); tone(150, 62, 0.12, 'sine', 0.085); hiss(0, 0.07, 'bandpass', 1100, 0.06, 0.9); tone(990, 1023, 0.09, 'sine', 0.018, 0.03); }],
    divpop1: [40, () => { tone(349, 524, 0.06, 'triangle', 0.06); tone(150, 62, 0.12, 'sine', 0.085); hiss(0, 0.07, 'bandpass', 1210, 0.06, 0.9); tone(1047, 1082, 0.09, 'sine', 0.018, 0.03); }],
    divpop2: [40, () => { tone(392, 588, 0.06, 'triangle', 0.06); tone(150, 62, 0.12, 'sine', 0.085); hiss(0, 0.07, 'bandpass', 1320, 0.06, 0.9); tone(1176, 1215, 0.09, 'sine', 0.018, 0.03); }],
    divpop3: [40, () => { tone(440, 660, 0.06, 'triangle', 0.06); tone(150, 62, 0.12, 'sine', 0.085); hiss(0, 0.07, 'bandpass', 1430, 0.06, 0.9); tone(1320, 1364, 0.09, 'sine', 0.018, 0.03); }],
    divpop4: [40, () => { tone(466, 699, 0.06, 'triangle', 0.06); tone(150, 62, 0.12, 'sine', 0.085); hiss(0, 0.07, 'bandpass', 1540, 0.06, 0.9); tone(1398, 1445, 0.09, 'sine', 0.018, 0.03); }],
    divpop5: [40, () => { tone(523, 784, 0.06, 'triangle', 0.06); tone(150, 62, 0.12, 'sine', 0.085); hiss(0, 0.07, 'bandpass', 1650, 0.06, 0.9); tone(1569, 1621, 0.09, 'sine', 0.018, 0.03); }],
    divpop6: [40, () => { tone(587, 880, 0.06, 'triangle', 0.06); tone(150, 62, 0.12, 'sine', 0.085); hiss(0, 0.07, 'bandpass', 1760, 0.06, 0.9); tone(1761, 1820, 0.09, 'sine', 0.018, 0.03); }],
    divpop7: [40, () => { tone(622, 933, 0.06, 'triangle', 0.06); tone(150, 62, 0.12, 'sine', 0.085); hiss(0, 0.07, 'bandpass', 1870, 0.06, 0.9); tone(1866, 1928, 0.09, 'sine', 0.018, 0.03); }],
    divpop8: [40, () => { tone(698, 1047, 0.06, 'triangle', 0.06); tone(150, 62, 0.12, 'sine', 0.085); hiss(0, 0.07, 'bandpass', 1980, 0.06, 0.9); tone(2094, 2164, 0.09, 'sine', 0.018, 0.03); }],
    divpop9: [40, () => { tone(784, 1176, 0.06, 'triangle', 0.06); tone(150, 62, 0.12, 'sine', 0.085); hiss(0, 0.07, 'bandpass', 2090, 0.06, 0.9); tone(2352, 2430, 0.09, 'sine', 0.018, 0.03); }],
    divdone: [400, () => { hiss(0, 0.5, 'highpass', 4800, 0.022, 0.7, 0.03); tone(784, 786, 0.1, 'triangle', 0.045, 0.02); tone(988, 990, 0.1, 'triangle', 0.045, 0.12); tone(1175, 1178, 0.34, 'triangle', 0.05, 0.22); tone(392, 392, 0.4, 'sine', 0.045, 0.22); }],
    divloose: [300, () => { tone(440, 300, 0.14, 'sawtooth', 0.02); tone(392, 262, 0.2, 'triangle', 0.035, 0.1); hiss(0, 0.16, 'bandpass', 800, 0.035, 1, 0.03); }],
    divready: [300, () => { for (let i = 0; i < 3; i++) hiss(i * 0.07, 0.05, 'bandpass', 1400, 0.022, 0.9); tone(523, 440, 0.07, 'sawtooth', 0.016, 0.24); tone(587, 494, 0.09, 'sawtooth', 0.018, 0.34); }],
    // Пострел: he slips through, a note higher each time, after the fifth the call to the game; two foreheads meet; «Ручеёк!» and they hop to their places; a pair behind him, a note of the song to each; out at the far end; the row lets go
    scpslip1: [90, () => { hiss(0, 0.11, 'bandpass', 1700, 0.05, 1.3, 0.03); tone(294, 392, 0.05, 'sine', 0.02); tone(392, 395, 0.09, 'triangle', 0.034, 0.05); }],
    scpslip2: [90, () => { hiss(0, 0.11, 'bandpass', 1960, 0.05, 1.3, 0.03); tone(330, 440, 0.05, 'sine', 0.02); tone(440, 444, 0.09, 'triangle', 0.034, 0.05); }],
    scpslip3: [90, () => { hiss(0, 0.11, 'bandpass', 2220, 0.05, 1.3, 0.03); tone(392, 523, 0.05, 'sine', 0.02); tone(523, 528, 0.09, 'triangle', 0.034, 0.05); }],
    scpslip4: [90, () => { hiss(0, 0.11, 'bandpass', 2480, 0.05, 1.3, 0.03); tone(440, 587, 0.05, 'sine', 0.02); tone(587, 592, 0.09, 'triangle', 0.034, 0.05); }],
    scpslip5: [90, () => { tone(784, 788, 0.16, 'triangle', 0.034, 0.12); tone(1046, 1050, 0.24, 'triangle', 0.03, 0.2); hiss(0, 0.11, 'bandpass', 2740, 0.05, 1.3, 0.03); tone(494, 659, 0.05, 'sine', 0.02); tone(659, 665, 0.09, 'triangle', 0.034, 0.05); }],
    scpbump0: [70, () => { tone(620, 384, 0.045, 'triangle', 0.085); tone(787, 496, 0.06, 'triangle', 0.075, 0.018); tone(190, 84, 0.09, 'sine', 0.09); hiss(0, 0.025, 'highpass', 2600, 0.05, 0.7); tone(2093, 2100, 0.12, 'sine', 0.014, 0.07); tone(2637, 2640, 0.12, 'sine', 0.011, 0.14); }],
    scpbump1: [70, () => { tone(660, 409, 0.045, 'triangle', 0.085); tone(838, 528, 0.06, 'triangle', 0.075, 0.018); tone(190, 84, 0.09, 'sine', 0.09); hiss(0, 0.025, 'highpass', 2600, 0.05, 0.7); tone(2183, 2190, 0.12, 'sine', 0.014, 0.07); tone(2727, 2730, 0.12, 'sine', 0.011, 0.14); }],
    scpbump2: [70, () => { tone(700, 434, 0.045, 'triangle', 0.085); tone(889, 560, 0.06, 'triangle', 0.075, 0.018); tone(190, 84, 0.09, 'sine', 0.09); hiss(0, 0.025, 'highpass', 2600, 0.05, 0.7); tone(2273, 2280, 0.12, 'sine', 0.014, 0.07); tone(2817, 2820, 0.12, 'sine', 0.011, 0.14); }],
    scpbump3: [70, () => { tone(740, 459, 0.045, 'triangle', 0.085); tone(940, 592, 0.06, 'triangle', 0.075, 0.018); tone(190, 84, 0.09, 'sine', 0.09); hiss(0, 0.025, 'highpass', 2600, 0.05, 0.7); tone(2363, 2370, 0.12, 'sine', 0.014, 0.07); tone(2907, 2910, 0.12, 'sine', 0.011, 0.14); }],
    scpbump4: [70, () => { tone(785, 487, 0.045, 'triangle', 0.085); tone(997, 628, 0.06, 'triangle', 0.075, 0.018); tone(190, 84, 0.09, 'sine', 0.09); hiss(0, 0.025, 'highpass', 2600, 0.05, 0.7); tone(2453, 2460, 0.12, 'sine', 0.014, 0.07); tone(2997, 3000, 0.12, 'sine', 0.011, 0.14); }],
    scpbump5: [70, () => { tone(830, 515, 0.045, 'triangle', 0.085); tone(1054, 664, 0.06, 'triangle', 0.075, 0.018); tone(190, 84, 0.09, 'sine', 0.09); hiss(0, 0.025, 'highpass', 2600, 0.05, 0.7); tone(2543, 2550, 0.12, 'sine', 0.014, 0.07); tone(3087, 3090, 0.12, 'sine', 0.011, 0.14); }],
    scpline: [400, () => { tone(392, 394, 0.12, 'triangle', 0.05); tone(523, 525, 0.12, 'triangle', 0.05, 0.1); tone(659, 661, 0.12, 'triangle', 0.05, 0.2); tone(784, 786, 0.26, 'triangle', 0.055, 0.3); tone(196, 196, 0.5, 'sine', 0.04); hiss(0.05, 0.1, 'bandpass', 900, 0.05, 1, 0.02); hiss(0.2, 0.12, 'bandpass', 1200, 0.05, 1, 0.02); hiss(0.34, 0.05, 'lowpass', 500, 0.1, 0.8); tone(110, 62, 0.1, 'sine', 0.08, 0.36); }],
    scpunder1: [90, () => { tone(392, 394, 0.16, 'triangle', 0.05); tone(784, 787, 0.12, 'sine', 0.02); hiss(0, 0.06, 'highpass', 4200, 0.02, 0.7, 0.01); }],
    scpunder2: [90, () => { tone(440, 442, 0.16, 'triangle', 0.05); tone(880, 883, 0.12, 'sine', 0.02); hiss(0, 0.06, 'highpass', 4200, 0.02, 0.7, 0.01); }],
    scpunder3: [90, () => { tone(523, 525, 0.16, 'triangle', 0.05); tone(1046, 1049, 0.12, 'sine', 0.02); hiss(0, 0.06, 'highpass', 4200, 0.02, 0.7, 0.01); }],
    scpunder4: [90, () => { tone(587, 589, 0.16, 'triangle', 0.05); tone(1174, 1177, 0.12, 'sine', 0.02); hiss(0, 0.06, 'highpass', 4200, 0.02, 0.7, 0.01); }],
    scpunder5: [90, () => { tone(659, 661, 0.16, 'triangle', 0.05); tone(1318, 1321, 0.12, 'sine', 0.02); hiss(0, 0.06, 'highpass', 4200, 0.02, 0.7, 0.01); }],
    scpdone: [500, () => { tone(784, 786, 0.12, 'triangle', 0.05); tone(659, 661, 0.12, 'triangle', 0.045, 0.1); tone(784, 786, 0.12, 'triangle', 0.05, 0.2); tone(1046, 1050, 0.4, 'triangle', 0.055, 0.3); tone(523, 525, 0.4, 'triangle', 0.03, 0.3); tone(262, 262, 0.5, 'sine', 0.05, 0.3); hiss(0.3, 0.3, 'highpass', 5200, 0.02, 0.7, 0.02); }],
    scploose: [300, () => { tone(523, 440, 0.12, 'triangle', 0.035); tone(440, 330, 0.18, 'triangle', 0.03, 0.1); hiss(0, 0.14, 'bandpass', 800, 0.04, 1, 0.03); }],
    // Леший: he grows, the wood creaks lower and lower; he shrinks; down into the grass and out of it; his foot comes down, heavier the taller he is, on three or more; «Ау-у!» and its echo; a shot goes by over his head
    lshup1: [200, () => { tone(150, 210, 0.16, 'sawtooth', 0.018); tone(300, 420, 0.14, 'triangle', 0.028); hiss(0, 0.14, 'bandpass', 900, 0.05, 1.4, 0.03); }],
    lshup2: [200, () => { tone(118, 176, 0.24, 'sawtooth', 0.022); tone(236, 352, 0.2, 'triangle', 0.034); hiss(0, 0.2, 'bandpass', 760, 0.06, 1.4, 0.04); hiss(0.1, 0.14, 'highpass', 3600, 0.02, 0.7); }],
    lshup3: [260, () => { tone(84, 132, 0.4, 'sawtooth', 0.028); tone(168, 264, 0.34, 'triangle', 0.044); tone(62, 48, 0.4, 'sine', 0.08, 0.06); hiss(0, 0.32, 'bandpass', 620, 0.08, 1.3, 0.05); hiss(0.12, 0.26, 'highpass', 3200, 0.03, 0.7); }],
    lshdown: [240, () => { tone(220, 130, 0.18, 'triangle', 0.028); hiss(0, 0.16, 'bandpass', 700, 0.04, 1.3, 0.03); }],
    lshlow:  [300, () => { tone(640, 380, 0.09, 'sine', 0.022); hiss(0, 0.16, 'highpass', 3800, 0.035, 0.7, 0.03); }],
    lshpop:  [300, () => { tone(380, 640, 0.08, 'sine', 0.024); hiss(0, 0.1, 'highpass', 3400, 0.03, 0.7, 0.02); }],
    lshstep0: [90, () => { tone(120, 62, 0.13, 'sine', 0.075); hiss(0, 0.07, 'lowpass', 480, 0.08, 0.8); }],
    lshstep1: [90, () => { tone(98, 46, 0.18, 'sine', 0.105); hiss(0, 0.1, 'lowpass', 420, 0.11, 0.8); hiss(0.04, 0.1, 'bandpass', 1500, 0.016, 0.9); }],
    lshstep2: [90, () => { tone(78, 34, 0.25, 'sine', 0.14); tone(156, 70, 0.1, 'triangle', 0.03); hiss(0, 0.14, 'lowpass', 360, 0.14, 0.8); hiss(0.05, 0.16, 'bandpass', 1300, 0.022, 0.9); }],
    lshcrush: [110, () => { hiss(0, 0.09, 'bandpass', 2100, 0.05, 1.1); tone(420, 190, 0.07, 'triangle', 0.024); }],
    lshhoot: [500, () => { [[0, 0.075], [0.44, 0.032], [0.84, 0.014]].forEach(([d, v]) => { tone(392, 370, 0.13, 'triangle', v, d); tone(523, 494, 0.36, 'triangle', v * 1.1, d + 0.13); tone(262, 247, 0.4, 'sine', v * 0.8, d + 0.13); tone(1046, 988, 0.24, 'sine', v * 0.16, d + 0.15); }); hiss(0.1, 0.5, 'bandpass', 900, 0.03, 0.8, 0.1); }],
    lshover: [120, () => { hiss(0, 0.12, 'bandpass', 2600, 0.035, 1.4, 0.05); tone(900, 1300, 0.08, 'sine', 0.012); }],
    // Горшеня: the lump is thrown, the pot stands raw, it rings as it is fired; down it comes over him; they rap on the clay, higher and higher; it bursts, louder the more they rapped; a sherd strikes
    crkmade0: [200, () => { hiss(0, 0.16, 'lowpass', 700, 0.035, 0.8, 0.04); tone(180, 240, 0.12, 'sine', 0.022); }],
    crkmade1: [200, () => { hiss(0, 0.2, 'lowpass', 900, 0.035, 0.8, 0.05); tone(220, 320, 0.14, 'sine', 0.024); }],
    crkmade2: [200, () => { [523, 784].forEach((f, i) => { tone(f, f * 0.995, 0.26, 'triangle', 0.034, i * 0.09); tone(f * 2.76, f * 2.74, 0.12, 'sine', 0.01, i * 0.09); }); }],
    crkdrop:  [160, () => { tone(420, 150, 0.12, 'sine', 0.035); tone(118, 58, 0.26, 'sine', 0.12, 0.12); tone(196, 150, 0.2, 'triangle', 0.04, 0.12); hiss(0.12, 0.12, 'lowpass', 520, 0.12, 0.8); }],
    crkrap0: [40, () => { tone(300, 262, 0.09, 'triangle', 0.050); tone(828, 800, 0.05, 'sine', 0.014); hiss(0, 0.02, 'bandpass', 1500, 0.04, 1.2); }],
    crkrap1: [40, () => { tone(346, 304, 0.09, 'triangle', 0.053); tone(955, 927, 0.05, 'sine', 0.014); hiss(0, 0.02, 'bandpass', 1660, 0.04, 1.2); }],
    crkrap2: [40, () => { tone(392, 346, 0.09, 'triangle', 0.056); tone(1082, 1054, 0.05, 'sine', 0.014); hiss(0, 0.02, 'bandpass', 1820, 0.04, 1.2); }],
    crkrap3: [40, () => { tone(438, 388, 0.09, 'triangle', 0.059); tone(1209, 1181, 0.05, 'sine', 0.014); hiss(0, 0.02, 'bandpass', 1980, 0.04, 1.2); hiss(0.02, 0.05, 'highpass', 4200, 0.012, 0.8); }],
    crkrap4: [40, () => { tone(484, 430, 0.09, 'triangle', 0.062); tone(1336, 1308, 0.05, 'sine', 0.014); hiss(0, 0.02, 'bandpass', 2140, 0.04, 1.2); hiss(0.02, 0.05, 'highpass', 4200, 0.016, 0.8); }],
    crkrap5: [40, () => { tone(530, 472, 0.09, 'triangle', 0.065); tone(1463, 1435, 0.05, 'sine', 0.014); hiss(0, 0.02, 'bandpass', 2300, 0.04, 1.2); hiss(0.02, 0.05, 'highpass', 4200, 0.020, 0.8); }],
    crkburst0: [160, () => { tone(300, 120, 0.12, 'triangle', 0.05); hiss(0, 0.16, 'bandpass', 1500, 0.11, 0.8); [0.03, 0.08, 0.14].forEach((d, i) => { tone(1300 + i * 330, 1100 + i * 260, 0.05, 'triangle', 0.018, d); }); }],
    crkburst1: [160, () => { tone(240, 80, 0.2, 'triangle', 0.08); tone(110, 46, 0.24, 'sine', 0.1); hiss(0, 0.26, 'bandpass', 1300, 0.15, 0.7); [0.03, 0.07, 0.12, 0.18, 0.25].forEach((d, i) => { tone(1200 + i * 290, 1000 + i * 240, 0.06, 'triangle', 0.02, d); }); }],
    crkburst2: [200, () => { tone(210, 60, 0.3, 'triangle', 0.11); tone(96, 38, 0.38, 'sine', 0.14); hiss(0, 0.4, 'bandpass', 1100, 0.2, 0.6); hiss(0.04, 0.3, 'highpass', 4600, 0.03, 0.7); [0.02, 0.06, 0.1, 0.15, 0.21, 0.28, 0.36].forEach((d, i) => { tone(1150 + i * 260, 960 + i * 210, 0.07, 'triangle', 0.022, d); }); [523, 659, 784].forEach((f, i) => { tone(f, f, 0.2, 'triangle', 0.02, 0.12 + i * 0.05); }); }],
    crkcut0:  [50, () => { tone(1500, 900, 0.05, 'triangle', 0.028); hiss(0, 0.05, 'bandpass', 2400, 0.05, 1.2); }],
    crkcut1:  [50, () => { tone(1720, 1000, 0.05, 'triangle', 0.028); hiss(0, 0.05, 'bandpass', 2800, 0.05, 1.2); }],
    // Колобок: six lines of his song; off he rolls; whom he knocks over, whom those knock over, an elite, a guardian he bounces off; a dozen in one go; he pulls up
    kolnote0: [60, () => { tone(587, 587, 0.09, 'triangle', 0.034); tone(587, 594, 0.2, 'sine', 0.03, 0.07); tone(1174, 1174, 0.12, 'sine', 0.008, 0.02); hiss(0, 0.02, 'bandpass', 2400, 0.012, 1.4); }],
    kolnote1: [60, () => { tone(740, 740, 0.09, 'triangle', 0.034); tone(740, 749, 0.2, 'sine', 0.03, 0.07); tone(1480, 1480, 0.12, 'sine', 0.008, 0.02); hiss(0, 0.02, 'bandpass', 2400, 0.012, 1.4); }],
    kolnote2: [60, () => { tone(659, 659, 0.09, 'triangle', 0.034); tone(659, 667, 0.2, 'sine', 0.03, 0.07); tone(1318, 1318, 0.12, 'sine', 0.008, 0.02); hiss(0, 0.02, 'bandpass', 2400, 0.012, 1.4); }],
    kolnote3: [60, () => { tone(784, 784, 0.09, 'triangle', 0.034); tone(784, 793, 0.2, 'sine', 0.03, 0.07); tone(1568, 1568, 0.12, 'sine', 0.008, 0.02); hiss(0, 0.02, 'bandpass', 2400, 0.012, 1.4); }],
    kolnote4: [60, () => { tone(740, 740, 0.09, 'triangle', 0.034); tone(740, 749, 0.2, 'sine', 0.03, 0.07); tone(1480, 1480, 0.12, 'sine', 0.008, 0.02); hiss(0, 0.02, 'bandpass', 2400, 0.012, 1.4); }],
    kolnote5: [60, () => { tone(880, 880, 0.09, 'triangle', 0.034); tone(880, 891, 0.2, 'sine', 0.03, 0.07); tone(1760, 1760, 0.12, 'sine', 0.008, 0.02); hiss(0, 0.02, 'bandpass', 2400, 0.012, 1.4); tone(1175, 1175, 0.3, 'triangle', 0.03, 0.17); tone(1480, 1480, 0.26, 'sine', 0.016, 0.2); }],
    kolroll:  [300, () => { tone(180, 520, 0.34, 'triangle', 0.05); tone(360, 1040, 0.34, 'sine', 0.026); hiss(0, 1.35, 'lowpass', 340, 0.075, 0.8); [0.1, 0.27, 0.43, 0.58, 0.72, 0.86, 1, 1.14].forEach((d, i) => { tone(96 - i * 3, 62 - i * 2, 0.08, 'sine', 0.05, d); }); [587, 880, 1175].forEach((f, i) => { tone(f, f, 0.09, 'triangle', 0.024, i * 0.06); }); }],
    kolpin0: [40, () => { tone(420, 250, 0.06, 'triangle', 0.06); tone(840, 620, 0.035, 'square', 0.012); hiss(0, 0.045, 'bandpass', 1200, 0.055, 1.1); }],
    kolpin1: [40, () => { tone(478, 286, 0.06, 'triangle', 0.06); tone(956, 700, 0.035, 'square', 0.012); hiss(0, 0.045, 'bandpass', 1370, 0.055, 1.1); }],
    kolpin2: [40, () => { tone(536, 322, 0.06, 'triangle', 0.06); tone(1072, 780, 0.035, 'square', 0.012); hiss(0, 0.045, 'bandpass', 1540, 0.055, 1.1); }],
    kolpin3: [40, () => { tone(594, 358, 0.06, 'triangle', 0.06); tone(1188, 860, 0.035, 'square', 0.012); hiss(0, 0.045, 'bandpass', 1710, 0.055, 1.1); }],
    kolpin4: [40, () => { tone(652, 394, 0.06, 'triangle', 0.06); tone(1304, 940, 0.035, 'square', 0.012); hiss(0, 0.045, 'bandpass', 1880, 0.055, 1.1); }],
    kolpin5: [40, () => { tone(710, 430, 0.06, 'triangle', 0.06); tone(1420, 1020, 0.035, 'square', 0.012); hiss(0, 0.045, 'bandpass', 2050, 0.055, 1.1); }],
    kolbowl0: [50, () => { tone(330, 190, 0.07, 'triangle', 0.045); hiss(0, 0.05, 'bandpass', 900, 0.045, 1.2); }],
    kolbowl1: [50, () => { tone(392, 224, 0.07, 'triangle', 0.045); hiss(0, 0.05, 'bandpass', 1110, 0.045, 1.2); }],
    kolbowl2: [50, () => { tone(454, 258, 0.07, 'triangle', 0.045); hiss(0, 0.05, 'bandpass', 1320, 0.045, 1.2); }],
    kolbig:   [80, () => { tone(260, 90, 0.16, 'triangle', 0.1); tone(520, 210, 0.07, 'square', 0.022); hiss(0, 0.09, 'bandpass', 900, 0.08, 0.9); }],
    kolclang: [150, () => { tone(150, 48, 0.32, 'sine', 0.13); tone(620, 560, 0.2, 'triangle', 0.035); hiss(0, 0.12, 'lowpass', 900, 0.1, 0.8); tone(300, 760, 0.18, 'sine', 0.035, 0.05); }],
    kolstrike: [300, () => { [587, 740, 880, 1175, 1480].forEach((f, i) => { tone(f, f, 0.16, 'triangle', 0.04, i * 0.07); tone(f * 2, f * 2, 0.12, 'sine', 0.012, i * 0.07); }); tone(1760, 1760, 0.5, 'sine', 0.018, 0.36); tone(140, 60, 0.3, 'sine', 0.09); hiss(0, 0.4, 'highpass', 5200, 0.022, 0.7); }],
    kolstop:  [200, () => { tone(320, 130, 0.2, 'triangle', 0.035); hiss(0, 0.26, 'bandpass', 700, 0.045, 0.8); hiss(0.05, 0.2, 'highpass', 3600, 0.012, 0.7); }],
    // Китоврас: he can have a road again; its planks drop into place; hooves on the wood; the blow that runs back along it; it falls apart unused
    pavset:   [300, () => { tone(1175, 1175, 0.12, 'triangle', 0.016); tone(1760, 1756, 0.2, 'sine', 0.014, 0.05); tone(2637, 2630, 0.14, 'sine', 0.006, 0.05); }],
    pavroad0: [200, () => { [0, 0.045, 0.09, 0.135, 0.18, 0.225, 0.27, 0.315].forEach((d, i) => { tone(196 + i * 22, 150 + i * 18, 0.05, 'triangle', 0.045, d); hiss(d, 0.03, 'bandpass', 1100 + i * 90, 0.03, 1.3); }); tone(392, 587, 0.34, 'sine', 0.022, 0.04); }],
    pavroad1: [200, () => { [0, 0.045, 0.09, 0.135, 0.18, 0.225, 0.27, 0.315].forEach((d, i) => { tone(220 + i * 24, 168 + i * 20, 0.05, 'triangle', 0.045, d); hiss(d, 0.03, 'bandpass', 1180 + i * 90, 0.03, 1.3); }); tone(440, 659, 0.34, 'sine', 0.022, 0.04); }],
    pavroad2: [200, () => { [0, 0.045, 0.09, 0.135, 0.18, 0.225, 0.27, 0.315].forEach((d, i) => { tone(175 + i * 20, 134 + i * 16, 0.05, 'triangle', 0.045, d); hiss(d, 0.03, 'bandpass', 1020 + i * 90, 0.03, 1.3); }); tone(349, 523, 0.34, 'sine', 0.022, 0.04); }],
    pavstep0: [80, () => { tone(330, 180, 0.05, 'triangle', 0.04); hiss(0, 0.025, 'bandpass', 1500, 0.026, 1.6); tone(262, 150, 0.05, 'triangle', 0.03, 0.07); hiss(0.07, 0.025, 'bandpass', 1250, 0.02, 1.6); }],
    pavstep1: [80, () => { tone(370, 200, 0.05, 'triangle', 0.04); hiss(0, 0.025, 'bandpass', 1650, 0.026, 1.6); tone(294, 165, 0.05, 'triangle', 0.03, 0.07); hiss(0.07, 0.025, 'bandpass', 1380, 0.02, 1.6); }],
    pavhoof:  [200, () => { tone(110, 34, 0.42, 'sine', 0.15); tone(196, 65, 0.14, 'square', 0.035); hiss(0, 0.08, 'bandpass', 1300, 0.07, 0.9); hiss(0.02, 0.45, 'lowpass', 520, 0.09, 0.7); [0.07, 0.13, 0.19, 0.25, 0.31, 0.37].forEach((d, i) => { tone(300 - i * 26, 170 - i * 14, 0.05, 'triangle', 0.045 - i * 0.005, d); hiss(d, 0.035, 'bandpass', 1500 - i * 140, 0.034 - i * 0.004, 1.3); }); tone(784, 1175, 0.16, 'triangle', 0.024, 0.02); }],
    pavlost:  [300, () => { [0, 0.06, 0.11, 0.18].forEach((d, i) => { tone(190 - i * 24, 120 - i * 14, 0.06, 'triangle', 0.03 - i * 0.004, d); hiss(d, 0.04, 'bandpass', 900 - i * 110, 0.02, 1.2); }); }],
    bynfull0:  [300, () => { tone(1568, 1568, 0.09, 'sine', 0.012); tone(2093, 2093, 0.12, 'sine', 0.01, 0.05); }],
    bynfull1:  [300, () => { tone(784, 784, 0.1, 'sine', 0.014); tone(587, 587, 0.14, 'sine', 0.012, 0.06); }],
    bynsong0:  [150, () => { tone(527, 784, 0.13, 'triangle', 0.05); tone(784, 988, 0.14, 'triangle', 0.055, 0.12); tone(988, 721, 0.3, 'triangle', 0.05, 0.25);
      tone(1054, 1568, 0.13, 'sine', 0.012); tone(1568, 1976, 0.14, 'sine', 0.013, 0.12); tone(1976, 1443, 0.26, 'sine', 0.011, 0.25); hiss(0.1, 0.3, 'bandpass', 2600, 0.012, 1.1, 0.05); }],
    bynsong1:  [150, () => { tone(627, 988, 0.13, 'triangle', 0.05); tone(988, 1175, 0.14, 'triangle', 0.055, 0.12); tone(1175, 909, 0.3, 'triangle', 0.05, 0.25);
      tone(1254, 1976, 0.13, 'sine', 0.012); tone(1976, 2350, 0.14, 'sine', 0.013, 0.12); tone(2350, 1818, 0.26, 'sine', 0.011, 0.25); hiss(0.1, 0.3, 'bandpass', 2600, 0.012, 1.1, 0.05); }],
    bynsong2:  [150, () => { tone(470, 740, 0.13, 'triangle', 0.05); tone(740, 988, 0.14, 'triangle', 0.055, 0.12); tone(988, 681, 0.3, 'triangle', 0.05, 0.25);
      tone(939, 1480, 0.13, 'sine', 0.012); tone(1480, 1976, 0.14, 'sine', 0.013, 0.12); tone(1976, 1362, 0.26, 'sine', 0.011, 0.25); hiss(0.1, 0.3, 'bandpass', 2600, 0.012, 1.1, 0.05); }],
    byntale0:  [150, () => { hiss(0, 0.13, 'highpass', 3200, 0.018, 0.8, 0.03); [784, 659, 523, 392].forEach((f, i) => tone(f, f * 0.995, 0.26, 'sine', 0.026, 0.05 + i * 0.09)); [0.08, 0.15, 0.22, 0.29, 0.36, 0.43].forEach(d => tone(74, 62, 0.05, 'triangle', 0.035, d)); }],
    byntale1:  [150, () => { hiss(0, 0.13, 'highpass', 3200, 0.018, 0.8, 0.03); [880, 698, 587, 440].forEach((f, i) => tone(f, f * 0.995, 0.26, 'sine', 0.026, 0.05 + i * 0.09)); [0.08, 0.15, 0.22, 0.29, 0.36, 0.43].forEach(d => tone(74, 62, 0.05, 'triangle', 0.035, d)); }],
    byntale2:  [150, () => { hiss(0, 0.13, 'highpass', 3200, 0.018, 0.8, 0.03); [740, 622, 494, 370].forEach((f, i) => tone(f, f * 0.995, 0.26, 'sine', 0.026, 0.05 + i * 0.09)); [0.08, 0.15, 0.22, 0.29, 0.36, 0.43].forEach(d => tone(74, 62, 0.05, 'triangle', 0.035, d)); }],
    bynchain:  [300, () => { [0, 0.03, 0.06, 0.09, 0.12, 0.16, 0.2, 0.25].forEach((d, i) => { tone(2400 + (i * 733) % 900, 1900, 0.035, 'square', 0.007, d); hiss(d, 0.03, 'bandpass', 5200, 0.014, 1.6); }); tone(523, 520, 0.7, 'sine', 0.04, 0.05); tone(1318, 1312, 0.5, 'sine', 0.018, 0.05); hiss(0, 0.3, 'bandpass', 1400, 0.03, 0.8, 0.06); }],
    bynhit0:   [45, () => { tone(1760, 1584, 0.06, 'square', 0.009); tone(440, 196, 0.08, 'triangle', 0.035); hiss(0, 0.03, 'bandpass', 4200, 0.02, 1.4); }],
    bynhit1:   [45, () => { tone(1976, 1778, 0.06, 'square', 0.009); tone(494, 220, 0.08, 'triangle', 0.035); hiss(0, 0.03, 'bandpass', 4200, 0.02, 1.4); }],
    bynhit2:   [45, () => { tone(2217, 1995, 0.06, 'square', 0.009); tone(554, 246, 0.08, 'triangle', 0.035); hiss(0, 0.03, 'bandpass', 4200, 0.02, 1.4); }],
    bynoff:    [300, () => { [0, 0.05, 0.09, 0.15].forEach((d, i) => { tone(2000 - i * 260, 1500 - i * 200, 0.04, 'square', 0.006, d); hiss(d, 0.03, 'bandpass', 4600 - i * 500, 0.012, 1.6); }); }],
    // Игрушечник: the peasant's hammer, a sharp knock on wood; the bear's, deeper, the ground hums; the bars drawn as far as they go
    clackman0: [100, () => { tone(760, 300, 0.06, 'triangle', 0.04); tone(1824, 600, 0.04, 'square', 0.012); hiss(0, 0.035, 'bandpass', 1900, 0.036, 1.3); tone(150, 58, 0.12, 'sine', 0.05); }],
    clackman1: [100, () => { tone(820, 300, 0.06, 'triangle', 0.05); tone(1968, 600, 0.04, 'square', 0.012); hiss(0, 0.035, 'bandpass', 1900, 0.045, 1.3); tone(150, 58, 0.17, 'sine', 0.07); }],
    clackman2: [100, () => { tone(900, 310, 0.06, 'triangle', 0.06); tone(2160, 620, 0.04, 'square', 0.012); hiss(0, 0.035, 'bandpass', 1900, 0.054, 1.3); tone(150, 58, 0.22, 'sine', 0.09); }],
    clackbear0: [100, () => { tone(430, 170, 0.09, 'triangle', 0.04); hiss(0, 0.06, 'bandpass', 900, 0.040, 1); tone(110, 40, 0.20, 'sine', 0.07); hiss(0.02, 0.16, 'lowpass', 600, 0.030); }],
    clackbear1: [100, () => { tone(400, 150, 0.09, 'triangle', 0.05); hiss(0, 0.06, 'bandpass', 900, 0.050, 1); tone(110, 40, 0.27, 'sine', 0.09); hiss(0.02, 0.22, 'lowpass', 600, 0.042); }],
    clackbear2: [100, () => { tone(370, 130, 0.09, 'triangle', 0.06); hiss(0, 0.06, 'bandpass', 900, 0.060, 1); tone(110, 40, 0.34, 'sine', 0.11); hiss(0.02, 0.28, 'lowpass', 600, 0.054); }],
    clackfull:  [300, () => { [0, 0.045, 0.09].forEach((d, i) => { tone(900 + i * 160, 700 + i * 160, 0.025, 'square', 0.008, d); hiss(d, 0.015, 'bandpass', 3000, 0.014, 2); }); }],
    // Кубарь: wound up and let go, the eight lashes one above another, wood knocking on them, grinding, it slows to a hum, reels, falls over; asleep, rudely woken
    domup0: [70, () => { hiss(0, 0.07, 'lowpass', 640, 0.034, 0.9); tone(98, 147, 0.08, 'triangle', 0.03); hiss(0.05, 0.03, 'bandpass', 1280, 0.016, 1.2); }],
    domup1: [70, () => { hiss(0, 0.07, 'lowpass', 720, 0.034, 0.9); tone(110, 165, 0.08, 'triangle', 0.03); hiss(0.05, 0.03, 'bandpass', 1440, 0.016, 1.2); }],
    domup2: [70, () => { hiss(0, 0.07, 'lowpass', 800, 0.034, 0.9); tone(123, 184, 0.08, 'triangle', 0.03); hiss(0.05, 0.03, 'bandpass', 1600, 0.016, 1.2); }],
    domup3: [70, () => { hiss(0, 0.07, 'lowpass', 880, 0.034, 0.9); tone(131, 196, 0.08, 'triangle', 0.03); hiss(0.05, 0.03, 'bandpass', 1760, 0.016, 1.2); }],
    domfall0: [40, () => { tone(150, 58, 0.11, 'sine', 0.050); hiss(0, 0.05, 'lowpass', 900, 0.045, 0.8); tone(262, 254, 0.07, 'triangle', 0.026); tone(786, 734, 0.025, 'square', 0.006); }],
    domfall1: [40, () => { tone(156, 61, 0.11, 'sine', 0.054); hiss(0, 0.05, 'lowpass', 970, 0.049, 0.8); tone(294, 285, 0.07, 'triangle', 0.026); tone(882, 823, 0.025, 'square', 0.006); }],
    domfall2: [40, () => { tone(162, 64, 0.11, 'sine', 0.058); hiss(0, 0.05, 'lowpass', 1040, 0.052, 0.8); tone(330, 320, 0.07, 'triangle', 0.026); tone(990, 924, 0.025, 'square', 0.006); }],
    domfall3: [40, () => { tone(168, 67, 0.11, 'sine', 0.062); hiss(0, 0.05, 'lowpass', 1110, 0.056, 0.8); tone(392, 380, 0.07, 'triangle', 0.026); tone(1176, 1098, 0.025, 'square', 0.006); }],
    domfall4: [40, () => { tone(174, 70, 0.11, 'sine', 0.066); hiss(0, 0.05, 'lowpass', 1180, 0.059, 0.8); tone(440, 427, 0.07, 'triangle', 0.026); tone(1320, 1232, 0.025, 'square', 0.006); }],
    domfall5: [40, () => { tone(180, 73, 0.11, 'sine', 0.070); hiss(0, 0.05, 'lowpass', 1250, 0.063, 0.8); tone(523, 507, 0.07, 'triangle', 0.026); tone(1569, 1464, 0.025, 'square', 0.006); }],
    domfall6: [40, () => { tone(186, 76, 0.11, 'sine', 0.074); hiss(0, 0.05, 'lowpass', 1320, 0.067, 0.8); tone(587, 569, 0.07, 'triangle', 0.026); tone(1761, 1644, 0.025, 'square', 0.006); }],
    domfall7: [40, () => { tone(192, 79, 0.11, 'sine', 0.078); hiss(0, 0.05, 'lowpass', 1390, 0.070, 0.8); tone(659, 639, 0.07, 'triangle', 0.026); tone(1977, 1845, 0.025, 'square', 0.006); }],
    domglass0: [36, () => { tone(524, 524, 0.2, 'sine', 0.028); tone(1415, 1415, 0.09, 'sine', 0.009, 0.01); hiss(0, 0.05, 'highpass', 4200, 0.02, 0.8); tone(170, 70, 0.08, 'sine', 0.034); }],
    domglass1: [36, () => { tone(588, 588, 0.2, 'sine', 0.028); tone(1588, 1588, 0.09, 'sine', 0.009, 0.01); hiss(0, 0.05, 'highpass', 4200, 0.02, 0.8); tone(176, 73, 0.08, 'sine', 0.034); }],
    domglass2: [36, () => { tone(660, 660, 0.2, 'sine', 0.028); tone(1782, 1782, 0.09, 'sine', 0.009, 0.01); hiss(0, 0.05, 'highpass', 4200, 0.02, 0.8); tone(182, 76, 0.08, 'sine', 0.034); }],
    domglass3: [36, () => { tone(784, 784, 0.2, 'sine', 0.028); tone(2117, 2117, 0.09, 'sine', 0.009, 0.01); hiss(0, 0.05, 'highpass', 4200, 0.02, 0.8); tone(188, 79, 0.08, 'sine', 0.034); }],
    domglass4: [36, () => { tone(880, 880, 0.2, 'sine', 0.028); tone(2376, 2376, 0.09, 'sine', 0.009, 0.01); hiss(0, 0.05, 'highpass', 4200, 0.02, 0.8); tone(194, 82, 0.08, 'sine', 0.034); }],
    domglass5: [36, () => { tone(1046, 1046, 0.2, 'sine', 0.028); tone(2824, 2824, 0.09, 'sine', 0.009, 0.01); hiss(0, 0.05, 'highpass', 4200, 0.02, 0.8); tone(200, 85, 0.08, 'sine', 0.034); }],
    domglass6: [36, () => { tone(1174, 1174, 0.2, 'sine', 0.028); tone(3170, 3170, 0.09, 'sine', 0.009, 0.01); hiss(0, 0.05, 'highpass', 4200, 0.02, 0.8); tone(206, 88, 0.08, 'sine', 0.034); }],
    domglass7: [36, () => { tone(1318, 1318, 0.2, 'sine', 0.028); tone(3559, 3559, 0.09, 'sine', 0.009, 0.01); hiss(0, 0.05, 'highpass', 4200, 0.02, 0.8); tone(212, 91, 0.08, 'sine', 0.034); }],
    domgo:   [200, () => { hiss(0, 0.14, 'bandpass', 700, 0.03, 1.6); tone(196, 130, 0.14, 'triangle', 0.024); }],
    domboom: [300, () => { tone(88, 30, 0.6, 'sine', 0.16); tone(140, 52, 0.2, 'square', 0.05); hiss(0, 0.5, 'lowpass', 420, 0.13, 0.7); hiss(0.06, 0.5, 'bandpass', 900, 0.04, 1); [0.14, 0.23, 0.31].forEach(d => { hiss(d, 0.07, 'bandpass', 620, 0.04, 2); }); }],
    domring: [300, () => { hiss(0, 0.26, 'bandpass', 420, 0.05, 1.4); tone(98, 62, 0.34, 'sine', 0.07); [392, 494, 587, 784].forEach((f, i) => { tone(f, f, 0.24, 'triangle', 0.02, 0.04 * i); }); }],
    domback: [200, () => { hiss(0, 0.2, 'highpass', 2600, 0.022, 0.8, 0.06); tone(523, 1046, 0.2, 'sine', 0.018); tone(784, 1568, 0.18, 'sine', 0.008, 0.04); }],
    domchip: [90, () => { hiss(0, 0.035, 'bandpass', 2300, 0.032, 1.4); tone(880, 520, 0.05, 'triangle', 0.018); }],
    kubarthrow: [150, () => { [0, 0.05, 0.1].forEach(d => { tone(420, 520, 0.04, 'triangle', 0.018, d); }); hiss(0.12, 0.2, 'bandpass', 1500, 0.03, 0.9, 0.04); tone(240, 620, 0.24, 'triangle', 0.024, 0.12); }],
    kubarlash0: [80, () => { hiss(0, 0.1, 'highpass', 1800, 0.02, 0.7, 0.05); hiss(0.07, 0.035, 'highpass', 3000, 0.075, 0.8); tone(1900, 300, 0.05, 'square', 0.016, 0.07); tone(392, 784, 0.16, 'triangle', 0.026, 0.09); tone(588, 1176, 0.12, 'sine', 0.01, 0.11); }],
    kubarlash1: [80, () => { hiss(0, 0.1, 'highpass', 1800, 0.02, 0.7, 0.05); hiss(0.07, 0.035, 'highpass', 3000, 0.079, 0.8); tone(1900, 300, 0.05, 'square', 0.016, 0.07); tone(440, 880, 0.16, 'triangle', 0.026, 0.09); tone(660, 1320, 0.12, 'sine', 0.01, 0.11); }],
    kubarlash2: [80, () => { hiss(0, 0.1, 'highpass', 1800, 0.02, 0.7, 0.05); hiss(0.07, 0.035, 'highpass', 3000, 0.083, 0.8); tone(1900, 300, 0.05, 'square', 0.016, 0.07); tone(494, 988, 0.16, 'triangle', 0.026, 0.09); tone(741, 1482, 0.12, 'sine', 0.01, 0.11); }],
    kubarlash3: [80, () => { hiss(0, 0.1, 'highpass', 1800, 0.02, 0.7, 0.05); hiss(0.07, 0.035, 'highpass', 3000, 0.087, 0.8); tone(1900, 300, 0.05, 'square', 0.016, 0.07); tone(523, 1046, 0.16, 'triangle', 0.026, 0.09); tone(784, 1569, 0.12, 'sine', 0.01, 0.11); }],
    kubarlash4: [80, () => { hiss(0, 0.1, 'highpass', 1800, 0.02, 0.7, 0.05); hiss(0.07, 0.035, 'highpass', 3000, 0.091, 0.8); tone(1900, 300, 0.05, 'square', 0.016, 0.07); tone(587, 1174, 0.16, 'triangle', 0.026, 0.09); tone(880, 1761, 0.12, 'sine', 0.01, 0.11); }],
    kubarlash5: [80, () => { hiss(0, 0.1, 'highpass', 1800, 0.02, 0.7, 0.05); hiss(0.07, 0.035, 'highpass', 3000, 0.095, 0.8); tone(1900, 300, 0.05, 'square', 0.016, 0.07); tone(659, 1318, 0.16, 'triangle', 0.026, 0.09); tone(988, 1977, 0.12, 'sine', 0.01, 0.11); }],
    kubarlash6: [80, () => { hiss(0, 0.1, 'highpass', 1800, 0.02, 0.7, 0.05); hiss(0.07, 0.035, 'highpass', 3000, 0.099, 0.8); tone(1900, 300, 0.05, 'square', 0.016, 0.07); tone(740, 1480, 0.16, 'triangle', 0.026, 0.09); tone(1110, 2220, 0.12, 'sine', 0.01, 0.11); }],
    kubarlash7: [80, () => { hiss(0, 0.1, 'highpass', 1800, 0.02, 0.7, 0.05); hiss(0.07, 0.035, 'highpass', 3000, 0.103, 0.8); tone(1900, 300, 0.05, 'square', 0.016, 0.07); tone(784, 1568, 0.16, 'triangle', 0.026, 0.09); tone(1176, 2352, 0.12, 'sine', 0.01, 0.11); }],
    kubarhit0: [60, () => { tone(620, 250, 0.05, 'triangle', 0.036); tone(1500, 900, 0.03, 'square', 0.009); hiss(0, 0.03, 'bandpass', 1900, 0.028, 1.4); }],
    kubarhit1: [60, () => { tone(700, 280, 0.05, 'triangle', 0.036); tone(1700, 1000, 0.03, 'square', 0.009); hiss(0, 0.03, 'bandpass', 2200, 0.028, 1.4); }],
    kubarhit2: [60, () => { tone(540, 220, 0.05, 'triangle', 0.036); tone(1330, 800, 0.03, 'square', 0.009); hiss(0, 0.03, 'bandpass', 1700, 0.028, 1.4); }],
    kubargrind: [110, () => { hiss(0, 0.07, 'bandpass', 1250, 0.022, 2.4); tone(260, 210, 0.05, 'sawtooth', 0.007); }],
    kubarslow:  [300, () => { tone(620, 330, 0.42, 'triangle', 0.016); tone(930, 495, 0.34, 'sine', 0.007); }],
    kubarwob:   [300, () => { [0, 0.16, 0.3, 0.42].forEach(d => { tone(360, 270, 0.09, 'triangle', 0.024, d); tone(720, 560, 0.05, 'sine', 0.007, d); }); }],
    kubarfall:  [200, () => { [[0, 0.04], [0.11, 0.028], [0.19, 0.018], [0.25, 0.011]].forEach(([d, v]) => { tone(300, 120, 0.06, 'triangle', v, d); hiss(d, 0.025, 'bandpass', 1400, v * 0.8, 1.4); }); tone(330, 150, 0.4, 'sine', 0.012, 0.05); }],
    kubarsleep: [400, () => { tone(220, 208, 0.7, 'sine', 0.026); tone(330, 312, 0.7, 'sine', 0.012, 0.03); tone(880, 660, 0.4, 'triangle', 0.006, 0.1); }],
    kubarwake:  [200, () => { tone(150, 46, 0.34, 'sine', 0.085); tone(330, 1320, 0.2, 'triangle', 0.024); tone(1760, 2640, 0.3, 'sine', 0.01, 0.06); hiss(0, 0.3, 'highpass', 2600, 0.045, 0.7); }],
    // Золотой полоз: he comes out of the ground hissing, winds round them, bites his tail, the squeezes, scales grazing a foe, back into the ground, fed, the scales flying
    snakeout:   [300, () => { hiss(0, 0.4, 'highpass', 4200, 0.03, 0.8, 0.08); hiss(0, 0.16, 'lowpass', 500, 0.05); tone(130, 210, 0.22, 'triangle', 0.014); }],
    snakering:  [250, () => { for (let i = 0; i < 5; i++) hiss(i * 0.09, 0.08, 'bandpass', 2400 + i * 240, 0.014, 1.8); tone(300, 420, 0.4, 'sine', 0.008); }],
    snakebite:  [200, () => { hiss(0, 0.05, 'highpass', 3000, 0.035); tone(720, 240, 0.07, 'square', 0.014); tone(180, 90, 0.14, 'triangle', 0.03); }],
    snakecrunch0: [110, () => { tone(170, 60, 0.12, 'triangle', 0.045); hiss(0, 0.06, 'bandpass', 900, 0.04, 1.2); hiss(0.05, 0.04, 'bandpass', 1700, 0.025, 1.6); }],
    snakecrunch1: [110, () => { tone(190, 66, 0.12, 'triangle', 0.045); hiss(0, 0.06, 'bandpass', 1050, 0.04, 1.2); hiss(0.045, 0.04, 'bandpass', 2000, 0.025, 1.6); }],
    snakecrunch2: [110, () => { tone(150, 52, 0.15, 'triangle', 0.05); hiss(0, 0.07, 'bandpass', 780, 0.045, 1.2); hiss(0.06, 0.05, 'bandpass', 1500, 0.028, 1.6); }],
    snakegraze: [90, () => { hiss(0, 0.05, 'bandpass', 3400, 0.014, 2.2); tone(980, 760, 0.03, 'triangle', 0.006); }],
    snakedive:  [250, () => { hiss(0, 0.3, 'lowpass', 700, 0.035); hiss(0.05, 0.22, 'highpass', 4200, 0.014); tone(220, 90, 0.22, 'triangle', 0.012); }],
    snakefed:   [250, () => { hiss(0, 0.26, 'lowpass', 700, 0.032); tone(110, 190, 0.12, 'sine', 0.04); tone(160, 80, 0.16, 'sine', 0.035, 0.12); tone(1180, 1570, 0.14, 'triangle', 0.01, 0.16); }],
    snakeburst: [250, () => { for (let i = 0; i < 6; i++) tone(1400 + i * 330, 1300 + i * 340, 0.16, 'triangle', 0.011, i * 0.022); hiss(0, 0.24, 'highpass', 5200, 0.028); }],
    luch:       [300, () => { hiss(0, 0.05, 'highpass', 3200, 0.03); hiss(0.05, 0.34, 'bandpass', 1500, 0.03, 0.9); tone(240, 720, 0.2, 'triangle', 0.012, 0.03); tone(960, 1300, 0.24, 'sine', 0.005, 0.06); }],   // Лучина: a scrape, and it flares up
    luchbite0:  [110, () => { tone(190, 62, 0.11, 'sawtooth', 0.011); tone(1300, 420, 0.035, 'triangle', 0.008); puff(0.05, 0.009); }],   // …the shadows snap their jaws
    luchbite1:  [110, () => { tone(164, 56, 0.12, 'sawtooth', 0.011); tone(1150, 380, 0.035, 'triangle', 0.008); puff(0.05, 0.009); }],
    luchbite2:  [110, () => { tone(214, 70, 0.1, 'sawtooth', 0.011); tone(1480, 470, 0.035, 'triangle', 0.008); puff(0.05, 0.009); }],
    luchtick:   [150, () => { hiss(0, 0.05, 'bandpass', 2600, 0.008, 2); tone(520, 300, 0.05, 'triangle', 0.003); }],   // …on nobody: the splinter only crackles
    luchout:    [300, () => { hiss(0, 0.16, 'lowpass', 900, 0.02); tone(420, 150, 0.16, 'sine', 0.009); }],   // …burnt down
    luchrun:    [300, () => { hiss(0, 0.6, 'bandpass', 620, 0.03, 1.4); tone(110, 330, 0.36, 'sawtooth', 0.007); tone(440, 110, 0.5, 'sine', 0.012, 0.1); tone(466, 117, 0.5, 'sine', 0.008, 0.12); }],   // Театр теней: they tear loose with a howl
    luchsnap:   [100, () => { tone(260, 80, 0.08, 'sawtooth', 0.01); tone(1700, 520, 0.03, 'triangle', 0.008); }],   // …and snap as they run
    gusli:      [400, () => { [220, 330, 440, 523, 659, 880].forEach((f, i) => { tone(f, f * 0.998, 0.5, 'triangle', 0.012, i * 0.045); tone(f * 2, f * 2, 0.16, 'sine', 0.004, i * 0.045); }); }],   // Гусли-самогуды: a sweep down all the strings
    jig0:       [120, () => { tone(440, 440, 0.34, 'triangle', 0.02); tone(880, 880, 0.1, 'sine', 0.007); tone(523, 523, 0.22, 'triangle', 0.011, 0.19); tone(120, 58, 0.09, 'sine', 0.03); puff(0.05, 0.008); }],   // …a beat: a string, the one that answers it, feet on the ground
    jig1:       [120, () => { tone(659, 659, 0.34, 'triangle', 0.02); tone(1318, 1318, 0.1, 'sine', 0.007); tone(587, 587, 0.22, 'triangle', 0.011, 0.19); tone(120, 58, 0.09, 'sine', 0.03); puff(0.05, 0.008); }],
    jig2:       [120, () => { tone(523, 523, 0.34, 'triangle', 0.02); tone(1046, 1046, 0.1, 'sine', 0.007); tone(440, 440, 0.22, 'triangle', 0.011, 0.19); tone(120, 58, 0.09, 'sine', 0.03); puff(0.05, 0.008); }],
    jig3:       [120, () => { tone(784, 784, 0.34, 'triangle', 0.02); tone(1568, 1568, 0.1, 'sine', 0.007); tone(659, 659, 0.22, 'triangle', 0.011, 0.19); tone(120, 58, 0.09, 'sine', 0.03); puff(0.05, 0.008); }],
    jig4:       [120, () => { tone(587, 587, 0.34, 'triangle', 0.02); tone(1174, 1174, 0.1, 'sine', 0.007); tone(523, 523, 0.22, 'triangle', 0.011, 0.19); tone(120, 58, 0.09, 'sine', 0.03); puff(0.05, 0.008); }],
    jig5:       [120, () => { tone(880, 880, 0.34, 'triangle', 0.02); tone(1760, 1760, 0.1, 'sine', 0.007); tone(784, 784, 0.22, 'triangle', 0.011, 0.19); tone(120, 58, 0.09, 'sine', 0.03); puff(0.05, 0.008); }],
    jig6:       [120, () => { tone(659, 659, 0.34, 'triangle', 0.02); tone(1318, 1318, 0.1, 'sine', 0.007); tone(587, 587, 0.22, 'triangle', 0.011, 0.19); tone(120, 58, 0.09, 'sine', 0.03); puff(0.05, 0.008); }],
    jig7:       [120, () => { tone(1047, 1047, 0.34, 'triangle', 0.02); tone(2094, 2094, 0.1, 'sine', 0.007); tone(880, 880, 0.22, 'triangle', 0.011, 0.19); tone(120, 58, 0.09, 'sine', 0.03); puff(0.05, 0.008); }],
    jigend:     [300, () => { [220, 440, 659, 880].forEach((f, i) => tone(f, f, 0.7, 'triangle', 0.016, i * 0.012)); tone(140, 46, 0.24, 'square', 0.02); puff(0.2, 0.02); }],   // …the last beat: a chord, everyone stamps at once
    jigsmoke:   [500, () => { hiss(0, 0.9, 'lowpass', 700, 0.05); hiss(0.1, 0.5, 'bandpass', 1500, 0.012); }],   // Дым коромыслом: it billows up
    needle:     [160, () => { tone(1500, 3100, 0.09, 'sine', 0.004); tone(2300, 4200, 0.07, 'triangle', 0.0018, 0.02); puff(0.05, 0.004); }],   // Портновская игла: it darts off with a thin whistle
    needlein:   [70, () => { tone(2600, 1500, 0.03, 'triangle', 0.0045); tone(420, 260, 0.04, 'triangle', 0.005, 0.01); }],   // …through a foe: a tick and a dull prick
    needletight: [160, () => { tone(260, 940, 0.2, 'sawtooth', 0.0032); tone(520, 1880, 0.2, 'triangle', 0.0035, 0.02); puff(0.16, 0.005); }],   // …the thread zips tight, rising
    needleheap: [150, () => { tone(170, 84, 0.11, 'square', 0.011); tone(980, 620, 0.06, 'triangle', 0.005, 0.02); puff(0.09, 0.009); }],   // …the heap is struck together, the knot snaps shut
    needlebig:  [160, () => { tone(140, 54, 0.18, 'square', 0.018); tone(980, 560, 0.08, 'triangle', 0.007, 0.02); tone(1470, 1460, 0.2, 'sine', 0.003, 0.06); puff(0.2, 0.015); }],   // …six or more: heavier, the thread sings after
    harehit:    [150, () => { tone(620, 980, 0.07, 'sine', 0.008); tone(1240, 1960, 0.06, 'triangle', 0.0035, 0.02); puff(0.05, 0.004); }],   // Солнечный зайчик: it lands: a light springy ping
    harebig:    [170, () => { tone(190, 110, 0.13, 'sine', 0.014); tone(660, 1050, 0.09, 'sine', 0.009); tone(1320, 2100, 0.1, 'triangle', 0.005, 0.03); tone(1980, 2100, 0.22, 'sine', 0.0025, 0.07); puff(0.14, 0.008); }],   // …in the thick of six or more: a bump under it and a ringing afterwards
    broom:      [160, () => { puff(0.3, 0.012); tone(420, 760, 0.16, 'triangle', 0.004); tone(760, 380, 0.2, 'triangle', 0.003, 0.14); }],   // Помело: the twigs go over the ground, a dry swish up and down
    broomheap:  [140, () => { tone(150, 80, 0.1, 'square', 0.011); puff(0.1, 0.01); }],   // the pile takes it: a slap and dust
    broomheapbig: [140, () => { tone(130, 52, 0.18, 'square', 0.02); tone(320, 120, 0.12, 'triangle', 0.012, 0.01); puff(0.22, 0.017); }],   // a big one: heavier, more dust
    leafheap:   [160, () => { puff(0.26, 0.007); tone(1500, 900, 0.05, 'triangle', 0.002, 0.04); tone(1900, 1200, 0.05, 'triangle', 0.0018, 0.11); }],   // Метельщица: dry leaves settle in a heap, a rustle
    leafup:     [160, () => { puff(0.2, 0.01); tone(700, 1500, 0.12, 'triangle', 0.0025); }],   // …swept up again
    leafblaze:  [140, () => { puff(0.4, 0.018); tone(180, 420, 0.22, 'sawtooth', 0.006); tone(420, 160, 0.3, 'triangle', 0.007, 0.08); }],   // …and the pile goes up in flame with a whoosh
    dollpin:    [200, () => { tone(2100, 1700, 0.04, 'square', 0.0028); tone(560, 240, 0.12, 'triangle', 0.0055, 0.025); tone(1180, 1120, 0.18, 'sine', 0.0022, 0.05); }],   // Восковая кукла: a pin goes in: a tiny click, a soft waxen thud, a thin ring after
    stub:       [160, () => { tone(300, 170, 0.12, 'sine', 0.007, 0.05); tone(210, 330, 0.06, 'sine', 0.005, 0.15); puff(0.12, 0.003); }],   // Свечница: a foe melts down: a soft drop of wax, and the stub's wick catches
    augerburst: [120, () => { puff(0.07, 0.012); tone(1300, 880, 0.06, 'square', 0.0035); tone(640, 300, 0.11, 'triangle', 0.006, 0.02); }],   // it bursts out through a felled foe: a crack and a dull ring
    lassoland:  [160, () => { tone(110, 50, 0.14, 'square', 0.02); puff(0.12, 0.014); }],   // it comes down in the crowd: a thud and dust
    bubble:   [220, () => { tone(360, 640, 0.09, 'sine', 0.012); tone(720, 980, 0.05, 'sine', 0.004, 0.03); }],   // Зачарованные пузыри: a soft bloop as they float out
    bubcatch: [150, () => { tone(280, 820, 0.13, 'sine', 0.014); tone(560, 1240, 0.07, 'triangle', 0.004, 0.06); }],   // a foe caught: a wobbling rising plop
    bubpop:   [90, () => { tone(1500, 520, 0.035, 'square', 0.005); puff(0.05, 0.012); tone(900, 1300, 0.03, 'sine', 0.004, 0.02); }],   // it bursts: a pop and a splash of droplets
    hurlup:   [400, () => { tone(110, 150, 0.22, 'sawtooth', 0.014); tone(220, 260, 0.18, 'square', 0.004, 0.04); puff(0.08, 0.008); }],   // Элита-метательница: it heaves a foe up with a grunt
    hurlgo:   [300, () => { puff(0.22, 0.016); tone(520, 180, 0.24, 'sine', 0.006); }],   // flung: a whoosh falling away
    rewindup: [400, () => { for (let i = 0; i < 3; i++) tone(1300 - i * 160, 1300 - i * 160, 0.035, 'square', 0.0035, i * 0.17); }],   // Возвратная элита: a clock ticking down
    rewind:   [300, () => { tone(260, 1300, 0.3, 'sine', 0.007); tone(520, 2600, 0.26, 'triangle', 0.0025, 0.04); }],   // stepping back: a whoosh run backwards, rising
    rewindbreak: [300, () => { tone(2600, 1900, 0.08, 'square', 0.0035); tone(3300, 2800, 0.1, 'triangle', 0.004, 0.04); puff(0.12, 0.012); }],   // the echo breaks like glass
    burrup:   [400, () => { scrape(0.22, 0.012); for (let i = 0; i < 3; i++) tone(1800 + i * 300, 1500 + i * 300, 0.025, 'square', 0.0025, i * 0.07); }],   // Репейная элита bristles: a dry crackle of spines
    burrthrow: [300, () => { puff(0.14, 0.016); tone(700, 260, 0.16, 'triangle', 0.006); tone(900, 340, 0.14, 'triangle', 0.004, 0.05); }],   // the fan of burrs flies: a soft whoosh
    burrstick: [200, () => { scrape(0.06, 0.018); tone(2200, 1600, 0.04, 'square', 0.004); tone(180, 120, 0.06, 'sine', 0.01); }],   // a burr catches on the hero: a scratchy snag
    // Созвездие: each star rings one step higher, the last runs up and round the figure, then it flares
    // Распутье: the rune stone grinds up and a low bell sounds; the roads ripen: three notes for three roads; the sword's road:
    // a blade drawn and a rising fifth; the coins' road: a spill of coins and a far horn; the heart's: a warm chord; the stone
    // sinks unused; the sword's strength goes out; the arm is strong again
    forkup: [500, () => { scrape(0.44, 0.03); tone(98, 82, 0.5, 'triangle', 0.03); tone(196, 196, 0.9, 'sine', 0.016, 0.3); tone(294, 294, 0.8, 'sine', 0.007, 0.34); }],
    forkripe: [500, () => { [392, 494, 587].forEach((f, i) => { tone(f, f, 0.3, 'triangle', 0.014, i * 0.08); tone(f * 2, f * 2, 0.2, 'sine', 0.005, i * 0.08); }); }],
    forkmight: [500, () => { hiss(0, 0.2, 'highpass', 3600, 0.02); tone(1320, 1760, 0.18, 'triangle', 0.012, 0.04); tone(220, 330, 0.35, 'sawtooth', 0.012, 0.06); tone(330, 330, 0.5, 'triangle', 0.018, 0.2); tone(110, 110, 0.5, 'triangle', 0.022, 0.2); }],
    forkgold: [500, () => { [1568, 2093, 1760, 2349, 1976].forEach((f, i) => tone(f, f * 1.01, 0.12, 'square', 0.006, i * 0.06)); tone(147, 156, 0.7, 'sawtooth', 0.01, 0.34); tone(220, 233, 0.7, 'triangle', 0.014, 0.34); }],
    forkmend: [500, () => { [262, 330, 392, 523].forEach((f, i) => tone(f, f, 0.6 - i * 0.05, 'sine', 0.016, i * 0.07)); tone(1047, 1047, 0.4, 'triangle', 0.005, 0.3); }],
    forkgone: [500, () => { scrape(0.4, 0.02); tone(147, 98, 0.5, 'triangle', 0.018); }],
    forkend: [500, () => { tone(330, 220, 0.3, 'triangle', 0.014); tone(165, 110, 0.35, 'sine', 0.014, 0.05); }],
    forkfree: [500, () => { tone(330, 440, 0.16, 'triangle', 0.011); tone(587, 587, 0.2, 'sine', 0.008, 0.1); }],
    // Просыпанная соль: his hand in the pouch, the pinch thrown, it patters down; they go for each other; three blows, one more
    // drawn in, his boot, and they fly apart (many of them: with a whistle and a gong)
    // Радуга: a harp up the seven notes, gulps at the foot that drinks, frogs falling with a plop, croaks, his run under it, the bow gone, a frog no more
    // Чистый лист: a sheet is unfurled; two creases; a plane is off with a swish, and comes round; a pinwheel is stuck into the ground and rattles; a crane beats its wings; all three made: a music box; somebody folds into a dove (0-2), and it pecks (0-1); boats put out: a trickle and a toy horn; one goes down, gurgling
    papopen:    [120, () => { [0, 0.045, 0.1].forEach((d, i) => hiss(d, 0.06, 'highpass', 2200 + i * 500, 0.06, 0.8, 0.9)); tone(300, 440, 0.07, 'triangle', 0.02, 0.02); }],
    papcrease0: [80, () => { hiss(0, 0.05, 'highpass', 3000, 0.075, 0.9, 0.5); hiss(0.05, 0.09, 'bandpass', 2100, 0.06, 0.8, 1.5); tone(392, 490, 0.04, 'triangle', 0.02, 0.01); }],
    papcrease1: [80, () => { hiss(0, 0.05, 'highpass', 3500, 0.075, 0.9, 0.5); hiss(0.05, 0.09, 'bandpass', 2600, 0.06, 0.8, 1.5); tone(494, 618, 0.04, 'triangle', 0.02, 0.01); }],
    papplane:   [90, () => { hiss(0, 0.3, 'bandpass', 2300, 0.1, 1.2, 0.45); tone(520, 1040, 0.16, 'sine', 0.035); tone(1040, 780, 0.14, 'sine', 0.02, 0.15); }],
    paploop:    [90, () => { hiss(0, 0.24, 'bandpass', 1500, 0.06, 1.3, 1.7); tone(880, 560, 0.1, 'sine', 0.022); tone(560, 990, 0.14, 'sine', 0.022, 0.09); }],
    papwheel:   [120, () => { tone(190, 90, 0.08, 'triangle', 0.09); hiss(0, 0.05, 'lowpass', 1000, 0.12, 0.7, 1); [0.08, 0.14, 0.2, 0.26, 0.32, 0.38, 0.44].forEach((d, i) => hiss(d, 0.03, 'bandpass', 1900 + i * 90, 0.06, 1.4, 1)); tone(660, 880, 0.3, 'sine', 0.018, 0.1); }],
    papcrane:   [120, () => { [0, 0.13, 0.26].forEach((d, i) => hiss(d, 0.08, 'lowpass', 1300 + i * 150, 0.11, 0.8, 0.5)); [587, 784, 1175].forEach((f, i) => tone(f, f, 0.16, 'sine', 0.03, 0.03 + i * 0.1)); }],
    papset:     [300, () => { [784, 988, 1175, 1568, 1976].forEach((f, i) => { tone(f, f, 0.22, 'sine', 0.04, i * 0.08); tone(f * 2, f * 2, 0.1, 'triangle', 0.012, i * 0.08); }); hiss(0.36, 0.3, 'highpass', 5200, 0.035, 0.8, 1.2); }],
    papdove0:   [70, () => { [0, 0.06, 0.12].forEach((d, i) => hiss(d, 0.035, 'bandpass', 1500 + i * 300, 0.07, 1.1, 0.8)); tone(660, 990, 0.1, 'sine', 0.03, 0.05); }],
    papdove1:   [70, () => { [0, 0.06, 0.12].forEach((d, i) => hiss(d, 0.035, 'bandpass', 1700 + i * 300, 0.07, 1.1, 0.8)); tone(740, 1110, 0.1, 'sine', 0.03, 0.05); }],
    papdove2:   [70, () => { [0, 0.06, 0.12].forEach((d, i) => hiss(d, 0.035, 'bandpass', 1350 + i * 300, 0.07, 1.1, 0.8)); tone(587, 880, 0.1, 'sine', 0.03, 0.05); }],
    pappeck0:   [60, () => { hiss(0, 0.03, 'highpass', 3200, 0.1, 0.9, 0.6); tone(540, 297, 0.05, 'triangle', 0.045); }],
    pappeck1:   [60, () => { hiss(0, 0.03, 'highpass', 3700, 0.1, 0.9, 0.6); tone(620, 341, 0.05, 'triangle', 0.045); }],
    papfleet:   [200, () => { hiss(0, 0.5, 'bandpass', 900, 0.07, 0.9, 1.5); [0.05, 0.16, 0.27, 0.36].forEach((d, i) => tone(500 + i * 130, 820 + i * 130, 0.06, 'sine', 0.025, d)); tone(311, 311, 0.13, 'square', 0.016, 0.1); tone(415, 415, 0.2, 'square', 0.016, 0.24); }],
    papsink:    [120, () => { hiss(0, 0.22, 'lowpass', 1100, 0.15, 0.7, 0.5); tone(420, 120, 0.26, 'sine', 0.06, 0.02); [0.16, 0.24, 0.31].forEach((d, i) => tone(300 + i * 90, 520 + i * 90, 0.05, 'sine', 0.035, d)); }],
    // Сковорода: batter into the hot pan: it hisses and spits; the lump is off with a boing, and thuds; a pancake goes up with a swoop, each of a stack a note higher; caught: a knock of iron and a bell, higher with each in a row; missed: a wet flop and a sad slide; a slap on their heads, a bigger one; a whole stack: a short jig; the sun of Масленица: it comes down whistling, and a fair strikes up
    panfry: [160, () => { hiss(0, 0.34, 'highpass', 3200, 0.085, 0.8, 0.01); hiss(0.02, 0.3, 'bandpass', 5200, 0.05, 1.4, 0.02); [0.05, 0.12, 0.17, 0.25].forEach((d, i) => tone(1500 + i * 210, 900, 0.018, 'square', 0.008, d)); tone(240, 180, 0.07, 'triangle', 0.04); }],
    panlump: [90, () => { tone(140, 330, 0.14, 'sine', 0.075); tone(330, 200, 0.1, 'sine', 0.05, 0.13); hiss(0, 0.1, 'bandpass', 900, 0.05, 0.9, 0.01); }],
    panthud0: [70, () => { tone(150, 62, 0.13, 'sine', 0.1); hiss(0, 0.07, 'lowpass', 900, 0.11, 0.7); tone(210, 260, 0.05, 'triangle', 0.02, 0.06); }],
    panthud1: [70, () => { tone(172, 70, 0.12, 'sine', 0.095); hiss(0, 0.07, 'lowpass', 1100, 0.11, 0.7); tone(240, 300, 0.05, 'triangle', 0.02, 0.06); }],
    pantoss0: [80, () => { tone(330, 660, 0.16, 'sine', 0.045); hiss(0, 0.2, 'bandpass', 1300, 0.045, 1.1, 0.03); tone(180, 130, 0.05, 'triangle', 0.04); }],
    pantoss1: [80, () => { tone(370, 740, 0.16, 'sine', 0.045); hiss(0, 0.2, 'bandpass', 1500, 0.045, 1.1, 0.03); tone(180, 130, 0.05, 'triangle', 0.04); }],
    pantoss2: [80, () => { tone(415, 830, 0.16, 'sine', 0.045); hiss(0, 0.2, 'bandpass', 1700, 0.045, 1.1, 0.03); tone(180, 130, 0.05, 'triangle', 0.04); }],
    pantoss3: [80, () => { tone(466, 932, 0.16, 'sine', 0.045); hiss(0, 0.2, 'bandpass', 1900, 0.045, 1.1, 0.03); tone(180, 130, 0.05, 'triangle', 0.04); }],
    pancatch0: [70, () => { tone(392, 392, 0.05, 'triangle', 0.05); tone(784, 784, 0.16, 'sine', 0.045, 0.02); tone(1176, 1176, 0.2, 'triangle', 0.03, 0.05); hiss(0.01, 0.16, 'highpass', 3600, 0.05, 0.8, 0.02); }],
    pancatch1: [70, () => { tone(440, 440, 0.05, 'triangle', 0.05); tone(880, 880, 0.16, 'sine', 0.045, 0.02); tone(1320, 1320, 0.2, 'triangle', 0.03, 0.05); hiss(0.01, 0.16, 'highpass', 3600, 0.05, 0.8, 0.02); }],
    pancatch2: [70, () => { tone(494, 494, 0.05, 'triangle', 0.05); tone(988, 988, 0.16, 'sine', 0.045, 0.02); tone(1482, 1482, 0.2, 'triangle', 0.03, 0.05); hiss(0.01, 0.16, 'highpass', 3600, 0.05, 0.8, 0.02); }],
    pancatch3: [70, () => { tone(523, 523, 0.05, 'triangle', 0.05); tone(1046, 1046, 0.16, 'sine', 0.045, 0.02); tone(1569, 1569, 0.2, 'triangle', 0.03, 0.05); hiss(0.01, 0.16, 'highpass', 3600, 0.05, 0.8, 0.02); }],
    pancatch4: [70, () => { tone(587, 587, 0.05, 'triangle', 0.05); tone(1174, 1174, 0.16, 'sine', 0.045, 0.02); tone(1761, 1761, 0.2, 'triangle', 0.03, 0.05); hiss(0.01, 0.16, 'highpass', 3600, 0.05, 0.8, 0.02); }],
    pancatch5: [70, () => { tone(659, 659, 0.05, 'triangle', 0.05); tone(1318, 1318, 0.16, 'sine', 0.045, 0.02); tone(1977, 1977, 0.2, 'triangle', 0.03, 0.05); hiss(0.01, 0.16, 'highpass', 3600, 0.05, 0.8, 0.02); }],
    panmiss: [120, () => { hiss(0, 0.13, 'lowpass', 1300, 0.12, 0.8, 0.01); tone(320, 110, 0.22, 'sine', 0.05, 0.02); tone(210, 90, 0.16, 'triangle', 0.03, 0.14); }],
    panslap0: [60, () => { hiss(0, 0.07, 'bandpass', 1500, 0.18, 0.7); tone(210, 70, 0.1, 'triangle', 0.09); hiss(0.05, 0.3, 'highpass', 3800, 0.045, 0.8, 0.02); }],
    panslap1: [60, () => { hiss(0, 0.1, 'bandpass', 1200, 0.2, 0.7); tone(170, 52, 0.17, 'triangle', 0.11); hiss(0.05, 0.42, 'highpass', 3600, 0.06, 0.8, 0.02); tone(988, 988, 0.14, 'sine', 0.022, 0.05); }],
    panfull: [200, () => { [784, 988, 1175, 988, 1175, 1568].forEach((f, i) => tone(f, f, i === 5 ? 0.24 : 0.07, 'square', 0.016, 0.06 + i * 0.07)); [392, 494, 587].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.028, 0.06 + i * 0.14)); }],
    pansun: [200, () => { tone(1760, 440, 0.7, 'sine', 0.035); tone(1768, 446, 0.7, 'triangle', 0.018); hiss(0.1, 0.6, 'bandpass', 1500, 0.05, 0.8, 0.3); }],
    pansunny: [200, () => { hiss(0, 0.16, 'bandpass', 900, 0.24, 0.6); tone(120, 36, 0.4, 'sine', 0.14); hiss(0.06, 0.6, 'highpass', 3400, 0.07, 0.8, 0.03); [[523, 0.06], [659, 0.14], [784, 0.22], [659, 0.3], [784, 0.38], [1047, 0.46]].forEach(([f, d]) => { tone(f, f, 0.1, 'square', 0.016, d); tone(f / 2, f / 2, 0.1, 'triangle', 0.03, d); }); }],
    // Крестики-нолики: four lines squeak on the slate; a cross, two strokes and a knock, each a note higher; a nought goes round and plops; somebody treads on a hot cross: it fizzes; three in a row: a short fanfare (two rows at once, a longer one); the line tears through the crowd; the huge cross; nobody's game; the rival giggles
    oxogo: [160, () => { [0, 0.07, 0.14, 0.21].forEach((d, i) => { hiss(d, 0.06, 'bandpass', 2600 + i * 200, 0.05, 1.6, 0.02); tone(1900 + i * 90, 2150 + i * 90, 0.05, 'sine', 0.006, d); }); tone(300, 240, 0.06, 'triangle', 0.03); }],
    oxox0: [60, () => { hiss(0, 0.07, 'bandpass', 3000, 0.075, 1.3, 0.01); hiss(0.08, 0.08, 'bandpass', 3500, 0.085, 1.3, 0.01); tone(170, 70, 0.12, 'triangle', 0.055, 0.08); tone(523, 523, 0.13, 'triangle', 0.03, 0.09); }],
    oxox1: [60, () => { hiss(0, 0.07, 'bandpass', 3000, 0.075, 1.3, 0.01); hiss(0.08, 0.08, 'bandpass', 3500, 0.085, 1.3, 0.01); tone(170, 70, 0.12, 'triangle', 0.055, 0.08); tone(659, 659, 0.13, 'triangle', 0.03, 0.09); }],
    oxox2: [60, () => { hiss(0, 0.07, 'bandpass', 3000, 0.075, 1.3, 0.01); hiss(0.08, 0.08, 'bandpass', 3500, 0.085, 1.3, 0.01); tone(170, 70, 0.12, 'triangle', 0.055, 0.08); tone(784, 784, 0.13, 'triangle', 0.03, 0.09); }],
    oxox3: [60, () => { hiss(0, 0.07, 'bandpass', 3000, 0.075, 1.3, 0.01); hiss(0.08, 0.08, 'bandpass', 3500, 0.085, 1.3, 0.01); tone(170, 70, 0.12, 'triangle', 0.055, 0.08); tone(880, 880, 0.13, 'triangle', 0.03, 0.09); }],
    oxox4: [60, () => { hiss(0, 0.07, 'bandpass', 3000, 0.075, 1.3, 0.01); hiss(0.08, 0.08, 'bandpass', 3500, 0.085, 1.3, 0.01); tone(170, 70, 0.12, 'triangle', 0.055, 0.08); tone(988, 988, 0.13, 'triangle', 0.03, 0.09); }],
    oxoo0: [90, () => { hiss(0, 0.2, 'bandpass', 2000, 0.05, 1.5, 0.05); tone(420, 210, 0.16, 'sine', 0.034, 0.04); }],
    oxoo1: [90, () => { hiss(0, 0.2, 'bandpass', 2250, 0.05, 1.5, 0.05); tone(370, 185, 0.16, 'sine', 0.034, 0.04); }],
    oxoburn: [150, () => { hiss(0, 0.13, 'highpass', 3400, 0.03, 0.8, 0.02); tone(620, 300, 0.07, 'triangle', 0.012); }],
    oxowin: [200, () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, i === 3 ? 0.26 : 0.09, 'square', 0.017, i * 0.055)); [392, 494, 587].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.026, i * 0.055)); }],
    oxotwo: [200, () => { [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => tone(f, f, i === 5 ? 0.34 : 0.09, 'square', 0.017, i * 0.055)); [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.028, i * 0.055)); }],
    oxoline: [90, () => { hiss(0, 0.3, 'bandpass', 2400, 0.12, 0.8, 0.04); hiss(0.02, 0.26, 'bandpass', 900, 0.09, 0.7, 0.06); tone(130, 46, 0.32, 'sine', 0.09, 0.02); tone(420, 1500, 0.22, 'sawtooth', 0.016); }],
    oxobig: [90, () => { hiss(0, 0.4, 'bandpass', 1700, 0.13, 0.7, 0.05); tone(100, 36, 0.5, 'sine', 0.12, 0.03); tone(300, 1300, 0.3, 'sawtooth', 0.02); [523, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.3, 'triangle', 0.018, 0.08 + i * 0.04)); }],
    oxotie: [200, () => { [440, 440, 415].forEach((f, i) => tone(f, f, 0.1, 'triangle', 0.026, i * 0.09)); hiss(0.02, 0.24, 'bandpass', 1600, 0.05, 1, 0.08); tone(150, 66, 0.16, 'sine', 0.04); }],
    oxolost: [200, () => { [0, 0.09, 0.18, 0.27].forEach((d, i) => tone(1180 - i * 110, 1320 - i * 110, 0.06, 'triangle', 0.026, d)); tone(294, 208, 0.34, 'square', 0.012, 0.1); hiss(0, 0.16, 'bandpass', 2100, 0.03, 1.3, 0.04); }],
    // Решето: it whirrs off; clap over the crowd (or over nothing); it rattles by itself; at each of his own jerks louder and a step higher; those who fall through patter on the ground, more of them more; heave-ho; sifted clean, a chime; tossed ones thump down
    rshgo: [160, () => { [0, 0.06, 0.12, 0.18].forEach((d, i) => hiss(d, 0.07, 'bandpass', 700 + i * 160, 0.04, 1.4, 0.03)); tone(240, 420, 0.24, 'triangle', 0.022); }],
    rshland: [160, () => { tone(190, 88, 0.13, 'triangle', 0.05); tone(560, 430, 0.05, 'square', 0.014); hiss(0, 0.16, 'bandpass', 1300, 0.06, 0.9); }],
    rshmiss: [200, () => { tone(200, 150, 0.09, 'triangle', 0.026); hiss(0, 0.1, 'lowpass', 900, 0.03, 0.8); }],
    rshake0: [90, () => { [0, 0.05, 0.1].forEach((d, i) => hiss(d, 0.04, 'bandpass', 2600 - i * 300, 0.045, 1.2)); tone(230, 200, 0.06, 'triangle', 0.018); }],
    rshake1: [90, () => { [0, 0.05, 0.1].forEach((d, i) => hiss(d, 0.04, 'bandpass', 2200 + i * 300, 0.045, 1.2)); tone(260, 226, 0.06, 'triangle', 0.018); }],
    rshown0: [60, () => { [0, 0.035, 0.07, 0.105].forEach((d, i) => hiss(d, 0.04, 'bandpass', 2500 + i * 250, 0.07, 1.1)); tone(330, 440, 0.1, 'triangle', 0.034); }],
    rshown1: [60, () => { [0, 0.035, 0.07, 0.105].forEach((d, i) => hiss(d, 0.04, 'bandpass', 2700 + i * 250, 0.07, 1.1)); tone(392, 523, 0.1, 'triangle', 0.034); }],
    rshown2: [60, () => { [0, 0.035, 0.07, 0.105].forEach((d, i) => hiss(d, 0.04, 'bandpass', 2900 + i * 250, 0.07, 1.1)); tone(440, 587, 0.1, 'triangle', 0.034); }],
    rshown3: [60, () => { [0, 0.035, 0.07, 0.105].forEach((d, i) => hiss(d, 0.04, 'bandpass', 3100 + i * 250, 0.07, 1.1)); tone(523, 698, 0.1, 'triangle', 0.034); }],
    rshown4: [60, () => { [0, 0.035, 0.07, 0.105].forEach((d, i) => hiss(d, 0.04, 'bandpass', 3300 + i * 250, 0.07, 1.1)); tone(587, 784, 0.12, 'triangle', 0.034); }],
    rshfall0: [70, () => { hiss(0, 0.1, 'highpass', 3000, 0.034, 0.8, 0.02); tone(520, 180, 0.12, 'sine', 0.03); }],
    rshfall1: [70, () => { hiss(0, 0.14, 'highpass', 2800, 0.042, 0.8, 0.02); [0, 0.05].forEach((d, i) => tone(560 + i * 90, 190, 0.12, 'sine', 0.03, d)); }],
    rshfall2: [70, () => { hiss(0, 0.2, 'highpass', 2600, 0.05, 0.8, 0.02); [0, 0.04, 0.08, 0.12].forEach((d, i) => tone(560 + i * 90, 190 + i * 10, 0.12, 'sine', 0.028, d)); }],
    rshtoss: [200, () => { tone(150, 520, 0.2, 'sine', 0.05); hiss(0, 0.24, 'bandpass', 900, 0.07, 0.8, 0.08); tone(300, 620, 0.16, 'triangle', 0.02, 0.03); }],
    rshclean: [200, () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.02, i * 0.05)); hiss(0, 0.12, 'highpass', 4200, 0.016); }],
    rshend: [200, () => { hiss(0, 0.18, 'bandpass', 900, 0.034, 0.9, 0.05); tone(300, 420, 0.12, 'triangle', 0.016); }],
    rshthud0: [70, () => { tone(150, 56, 0.12, 'sine', 0.05); hiss(0, 0.07, 'lowpass', 800, 0.05, 0.8); }],
    rshthud1: [70, () => { tone(172, 62, 0.12, 'sine', 0.05); hiss(0, 0.07, 'lowpass', 950, 0.05, 0.8); }],
    // Чудеса в решете: a star whistles up and bursts; a pie pops out, he eats it; the golden fish leaps with a splash and calls the crystals
    rshwon0: [160, () => { tone(660, 1760, 0.3, 'triangle', 0.022); [0.05, 0.12, 0.19].forEach((d, i) => tone(1760 + i * 220, 1760 + i * 220, 0.08, 'sine', 0.012, d)); }],
    rshwon1: [160, () => { tone(260, 620, 0.09, 'sine', 0.04); tone(784, 784, 0.12, 'triangle', 0.018, 0.08); }],
    rshwon2: [160, () => { hiss(0, 0.14, 'bandpass', 1800, 0.05, 0.9, 0.02); [880, 1109, 1319].forEach((f, i) => tone(f, f * 1.02, 0.12, 'sine', 0.018, 0.04 + i * 0.05)); }],
    rshstar: [120, () => { tone(1400, 220, 0.16, 'sawtooth', 0.02); tone(140, 48, 0.24, 'sine', 0.07, 0.03); [1319, 1568, 1976].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.014, 0.05 + i * 0.03)); hiss(0.02, 0.24, 'bandpass', 1500, 0.07, 0.7); }],
    rshpie: [160, () => { [0, 0.07].forEach(d => hiss(d, 0.05, 'bandpass', 1500, 0.05, 1.4)); tone(587, 880, 0.16, 'triangle', 0.02, 0.1); }],
    rshfish: [160, () => { [988, 1319, 1760, 2093].forEach((f, i) => tone(f, f * 1.01, 0.14, 'sine', 0.016, i * 0.045)); hiss(0, 0.2, 'highpass', 3600, 0.016, 0.8, 0.05); }],
    // Скалка: it trundles off over the boards; a flop as somebody is flattened; each one wound up a slither, higher and higher, a full roll sings out; it turns; boing, he hops over it; it unrolls with a rumble; gone with a clack
    sklroll: [160, () => { hiss(0, 0.32, 'lowpass', 520, 0.07, 0.8, 0.04); [0, 0.06, 0.12, 0.18, 0.24].forEach((d, i) => tone(150 + i * 14, 110 + i * 10, 0.05, 'triangle', 0.026, d)); tone(620, 560, 0.05, 'square', 0.008); }],
    sklflat0: [50, () => { tone(260, 70, 0.1, 'sine', 0.045); hiss(0, 0.07, 'lowpass', 900, 0.05, 0.8); }],
    sklflat1: [50, () => { tone(300, 82, 0.1, 'sine', 0.045); hiss(0, 0.07, 'lowpass', 1050, 0.05, 0.8); }],
    sklflat2: [50, () => { tone(228, 62, 0.11, 'sine', 0.045); hiss(0, 0.08, 'lowpass', 780, 0.05, 0.8); }],
    skltake0: [50, () => { hiss(0, 0.12, 'bandpass', 1100, 0.034, 2, 0.02); tone(294, 440, 0.1, 'triangle', 0.024); }],
    skltake1: [50, () => { hiss(0, 0.12, 'bandpass', 1300, 0.034, 2, 0.02); tone(349, 523, 0.1, 'triangle', 0.024); }],
    skltake2: [50, () => { hiss(0, 0.12, 'bandpass', 1500, 0.034, 2, 0.02); tone(392, 587, 0.1, 'triangle', 0.024); }],
    skltake3: [50, () => { hiss(0, 0.12, 'bandpass', 1750, 0.034, 2, 0.02); tone(440, 659, 0.1, 'triangle', 0.024); }],
    skltake4: [50, () => { hiss(0, 0.12, 'bandpass', 2000, 0.034, 2, 0.02); tone(523, 784, 0.1, 'triangle', 0.024); }],
    sklfull: [200, () => { [523, 659, 784].forEach((f, i) => tone(f, f * 1.01, 0.13, 'triangle', 0.026, i * 0.045)); hiss(0, 0.1, 'highpass', 4200, 0.012); }],
    sklback: [160, () => { tone(210, 130, 0.12, 'triangle', 0.03); hiss(0, 0.2, 'lowpass', 600, 0.05, 0.8, 0.05); }],
    sklcatch: [160, () => { tone(520, 500, 0.05, 'square', 0.012); tone(330, 300, 0.07, 'triangle', 0.026, 0.02); }],
    sklon0: [160, () => { tone(160, 420, 0.16, 'sine', 0.045); hiss(0.05, 0.36, 'lowpass', 460, 0.09, 0.8, 0.05); [0.08, 0.15, 0.22, 0.29].forEach((d, i) => tone(96 - i * 6, 70 - i * 4, 0.07, 'square', 0.014, d)); }],
    sklon1: [160, () => { tone(160, 520, 0.18, 'sine', 0.055); hiss(0.05, 0.46, 'lowpass', 520, 0.12, 0.8, 0.05); [0.08, 0.15, 0.22, 0.29, 0.36].forEach((d, i) => tone(92 - i * 6, 64 - i * 4, 0.08, 'square', 0.02, d)); }],
    sklend: [160, () => { tone(700, 640, 0.05, 'square', 0.01); tone(430, 380, 0.08, 'triangle', 0.026, 0.05); hiss(0, 0.16, 'bandpass', 700, 0.04, 0.8, 0.03); }],
    // Яблочный рулет: a drum of knives on the board, slices bowl off; a slice bites with a crunch
    sklcut0: [160, () => { [0, 0.05, 0.1, 0.15].forEach((d, i) => { tone(900 - i * 60, 420 - i * 30, 0.04, 'square', 0.014, d); hiss(d, 0.03, 'highpass', 3600, 0.03, 1); }); hiss(0.14, 0.3, 'lowpass', 700, 0.08, 0.8, 0.03); }],
    sklcut1: [160, () => { [0, 0.045, 0.09, 0.135, 0.18].forEach((d, i) => { tone(980 - i * 60, 440 - i * 30, 0.04, 'square', 0.016, d); hiss(d, 0.03, 'highpass', 3800, 0.034, 1); }); hiss(0.18, 0.36, 'lowpass', 760, 0.1, 0.8, 0.03); [659, 784, 988].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.014, 0.2 + i * 0.05)); }],
    sklslice0: [60, () => { hiss(0, 0.06, 'bandpass', 2300, 0.05, 1.2); tone(210, 120, 0.06, 'square', 0.014); }],
    sklslice1: [60, () => { hiss(0, 0.06, 'bandpass', 2700, 0.05, 1.2); tone(240, 134, 0.06, 'square', 0.014); }],
    // Ухват: the thrust, an iron clink; each one caught a note higher; dull knocks of the ram; a shot rings on the shield; the heave (a full fork: with a cheer of the horn), down on their heads
    uhvjab: [120, () => { hiss(0, 0.09, 'bandpass', 1900, 0.03, 1, 0.02); tone(1240, 1180, 0.09, 'triangle', 0.012, 0.03); tone(180, 240, 0.07, 'triangle', 0.02); }],
    uhvtake0: [60, () => { tone(392, 420, 0.09, 'triangle', 0.034); tone(1568, 1500, 0.05, 'square', 0.006); hiss(0, 0.03, 'bandpass', 1500, 0.03, 1); }],
    uhvtake1: [60, () => { tone(494, 530, 0.09, 'triangle', 0.034); tone(1976, 1890, 0.05, 'square', 0.006); hiss(0, 0.03, 'bandpass', 1650, 0.03, 1); }],
    uhvtake2: [60, () => { tone(587, 630, 0.09, 'triangle', 0.034); tone(2349, 2250, 0.05, 'square', 0.006); hiss(0, 0.03, 'bandpass', 1800, 0.03, 1); }],
    uhvtake3: [60, () => { tone(698, 750, 0.09, 'triangle', 0.034); tone(2794, 2680, 0.05, 'square', 0.005); hiss(0, 0.03, 'bandpass', 1950, 0.03, 1); }],
    uhvtake4: [60, () => { tone(784, 840, 0.12, 'triangle', 0.036); tone(1175, 1260, 0.12, 'triangle', 0.016, 0.03); hiss(0, 0.03, 'bandpass', 2100, 0.03, 1); }],
    uhvhit0: [60, () => { tone(150, 88, 0.07, 'square', 0.016); hiss(0, 0.04, 'lowpass', 900, 0.05, 0.8); }],
    uhvhit1: [60, () => { tone(168, 96, 0.07, 'square', 0.016); hiss(0, 0.04, 'lowpass', 1000, 0.05, 0.8); }],
    uhvhit2: [60, () => { tone(134, 80, 0.07, 'square', 0.016); hiss(0, 0.04, 'lowpass', 820, 0.05, 0.8); }],
    uhvblock: [90, () => { tone(1480, 1420, 0.12, 'triangle', 0.02); tone(2217, 2150, 0.09, 'sine', 0.012, 0.01); hiss(0, 0.03, 'highpass', 3200, 0.024); }],
    uhvfling0: [140, () => { hiss(0, 0.18, 'bandpass', 900, 0.04, 0.9, 0.05); tone(190, 420, 0.15, 'triangle', 0.03); }],
    uhvfling1: [140, () => { hiss(0, 0.24, 'bandpass', 1100, 0.055, 0.8, 0.05); tone(170, 520, 0.18, 'triangle', 0.045); [392, 523, 784].forEach((f, i) => tone(f, f * 1.01, 0.14, 'sawtooth', 0.007, 0.03 + i * 0.05)); }],
    uhvland0: [60, () => { tone(120, 52, 0.12, 'square', 0.022); hiss(0, 0.09, 'lowpass', 700, 0.06, 0.7); }],
    uhvland1: [60, () => { tone(110, 40, 0.18, 'square', 0.032); tone(70, 34, 0.22, 'sine', 0.05); hiss(0, 0.14, 'lowpass', 800, 0.08, 0.7); }],
    // Садись на лопату: the stove heaves up out of the ground, gulps one after another, the shutter claps to, and it breathes out with a roar (after a full peel a warm chord: the loaf)
    uhvoven: [200, () => { hiss(0, 0.3, 'lowpass', 420, 0.09, 0.8, 0.04); tone(62, 96, 0.28, 'sawtooth', 0.026); [0.02, 0.09, 0.16].forEach((d, i) => tone(210 - i * 24, 120 - i * 12, 0.06, 'square', 0.012, d)); }],
    uhvin0: [50, () => { tone(520, 190, 0.1, 'sine', 0.04); hiss(0.05, 0.08, 'bandpass', 700, 0.034, 1); }],
    uhvin1: [50, () => { tone(585, 214, 0.1, 'sine', 0.04); hiss(0.05, 0.08, 'bandpass', 780, 0.034, 1); }],
    uhvin2: [50, () => { tone(655, 240, 0.1, 'sine', 0.04); hiss(0.05, 0.08, 'bandpass', 860, 0.034, 1); }],
    uhvin3: [50, () => { tone(740, 270, 0.1, 'sine', 0.04); hiss(0.05, 0.08, 'bandpass', 940, 0.034, 1); }],
    uhvin4: [50, () => { tone(830, 300, 0.12, 'sine', 0.042); hiss(0.05, 0.1, 'bandpass', 1020, 0.036, 1); }],
    uhvshut: [200, () => { tone(330, 300, 0.2, 'square', 0.014); tone(817, 790, 0.24, 'triangle', 0.016); tone(1263, 1240, 0.16, 'sine', 0.01); hiss(0, 0.05, 'bandpass', 1400, 0.06, 0.9); }],
    uhvblow0: [200, () => { hiss(0, 0.45, 'lowpass', 1100, 0.12, 0.6, 0.02); tone(95, 38, 0.32, 'sine', 0.08); tone(140, 58, 0.24, 'sawtooth', 0.024); }],
    uhvblow1: [200, () => { hiss(0, 0.5, 'lowpass', 1250, 0.13, 0.6, 0.02); tone(95, 36, 0.36, 'sine', 0.085); tone(140, 58, 0.24, 'sawtooth', 0.024); [523, 659, 784].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.012, 0.12 + i * 0.05)); }],
    // Тугой лук: the wood creaks as he draws, a clear gleam at the full, the string let go (weak, full, at the gleam: with a ringing), an arrow through one foe after another, each a step
    // higher; the faithful ones: one into the ground, all of them called back, one back in his quiver
    bowdraw: [260, () => { [0, 0.05, 0.11, 0.18].forEach((d, i) => { tone(150 + i * 26, 172 + i * 30, 0.05, 'sawtooth', 0.011, d); hiss(d, 0.03, 'bandpass', 900 + i * 160, 0.012, 3); }); }],
    bowfull: [200, () => { [1318, 1976].forEach((f, i) => tone(f, f * 1.003, 0.22 - i * 0.05, 'sine', 0.03 - i * 0.012, i * 0.045)); }],
    bowloose0: [80, () => { tone(210, 118, 0.09, 'triangle', 0.042); hiss(0.01, 0.1, 'bandpass', 2400, 0.022, 1.1, 0.03); }],
    bowloose1: [80, () => { tone(196, 92, 0.14, 'triangle', 0.062); tone(392, 330, 0.06, 'square', 0.009); hiss(0.01, 0.17, 'bandpass', 2000, 0.036, 1, 0.04); }],
    bowgold: [80, () => { tone(196, 82, 0.17, 'triangle', 0.072); tone(98, 60, 0.13, 'sine', 0.05); hiss(0.01, 0.22, 'bandpass', 1800, 0.042, 0.9, 0.05); [988, 1318, 1976].forEach((f, i) => tone(f, f, 0.2, 'sine', 0.016, 0.02 + i * 0.035)); }],
    bowhit0: [40, () => { hiss(0, 0.035, 'bandpass', 1700, 0.045, 0.9); tone(330, 210, 0.05, 'triangle', 0.032); }],
    bowhit1: [40, () => { hiss(0, 0.035, 'bandpass', 1950, 0.045, 0.9); tone(392, 250, 0.05, 'triangle', 0.032); }],
    bowhit2: [40, () => { hiss(0, 0.035, 'bandpass', 2200, 0.045, 0.9); tone(466, 296, 0.05, 'triangle', 0.032); }],
    bowstick: [90, () => { hiss(0, 0.03, 'lowpass', 900, 0.05, 0.8); tone(240, 150, 0.05, 'triangle', 0.04); tone(620, 600, 0.12, 'sine', 0.01, 0.03); }],
    bowcall: [200, () => { [659, 784, 988, 1175].forEach((f, i) => tone(f, f * 1.01, 0.13, 'triangle', 0.02, i * 0.04)); hiss(0, 0.2, 'highpass', 2600, 0.014, 0.8, 0.1); }],
    bowback: [70, () => { hiss(0, 0.03, 'bandpass', 1300, 0.032, 1); tone(523, 440, 0.05, 'triangle', 0.024); }],
    // Городки: the pins drop into place, the swing and the throw (from behind the line: a brighter one), the crack of the bat on the figure (five figures, each a note higher;
    // from behind the line harder), the letter sealed, a shot knocked away, the bat back in his hand
    grdset: [200, () => { [0, 0.045, 0.09, 0.13, 0.17].forEach((d, i) => { tone(620 + i * 70, 560 + i * 70, 0.04, 'triangle', 0.024, d); hiss(d, 0.02, 'bandpass', 1900, 0.02, 1.4); }); }],
    grdthrow: [120, () => { hiss(0, 0.2, 'bandpass', 620, 0.06, 0.9, 0.05); tone(150, 270, 0.15, 'triangle', 0.028); }],
    grdline: [120, () => { hiss(0, 0.2, 'bandpass', 760, 0.066, 0.9, 0.05); tone(150, 300, 0.15, 'triangle', 0.028); [784, 1175].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.018, i * 0.06)); }],
    grdclack0: [60, () => { hiss(0, 0.05, 'bandpass', 1500, 0.085, 0.8); tone(392, 314, 0.07, 'triangle', 0.075); tone(1058, 1019, 0.04, 'square', 0.016); [0.05, 0.09, 0.14].forEach((d, i) => tone(482 + i * 80, 432 + i * 80, 0.04, 'triangle', 0.024, d)); }],
    grdhard0: [60, () => { hiss(0, 0.07, 'bandpass', 1300, 0.11, 0.7); tone(130, 60, 0.14, 'sine', 0.075); tone(392, 306, 0.08, 'triangle', 0.085); tone(1058, 1019, 0.05, 'square', 0.02); [0.05, 0.09, 0.14, 0.19].forEach((d, i) => tone(482 + i * 90, 432 + i * 90, 0.05, 'triangle', 0.026, d)); }],
    grdclack1: [60, () => { hiss(0, 0.05, 'bandpass', 1500, 0.085, 0.8); tone(440, 352, 0.07, 'triangle', 0.075); tone(1188, 1144, 0.04, 'square', 0.016); [0.05, 0.09, 0.14].forEach((d, i) => tone(530 + i * 80, 480 + i * 80, 0.04, 'triangle', 0.024, d)); }],
    grdhard1: [60, () => { hiss(0, 0.07, 'bandpass', 1300, 0.11, 0.7); tone(130, 60, 0.14, 'sine', 0.075); tone(440, 343, 0.08, 'triangle', 0.085); tone(1188, 1144, 0.05, 'square', 0.02); [0.05, 0.09, 0.14, 0.19].forEach((d, i) => tone(530 + i * 90, 480 + i * 90, 0.05, 'triangle', 0.026, d)); }],
    grdclack2: [60, () => { hiss(0, 0.05, 'bandpass', 1500, 0.085, 0.8); tone(494, 395, 0.07, 'triangle', 0.075); tone(1334, 1284, 0.04, 'square', 0.016); [0.05, 0.09, 0.14].forEach((d, i) => tone(584 + i * 80, 534 + i * 80, 0.04, 'triangle', 0.024, d)); }],
    grdhard2: [60, () => { hiss(0, 0.07, 'bandpass', 1300, 0.11, 0.7); tone(130, 60, 0.14, 'sine', 0.075); tone(494, 385, 0.08, 'triangle', 0.085); tone(1334, 1284, 0.05, 'square', 0.02); [0.05, 0.09, 0.14, 0.19].forEach((d, i) => tone(584 + i * 90, 534 + i * 90, 0.05, 'triangle', 0.026, d)); }],
    grdclack3: [60, () => { hiss(0, 0.05, 'bandpass', 1500, 0.085, 0.8); tone(523, 418, 0.07, 'triangle', 0.075); tone(1412, 1360, 0.04, 'square', 0.016); [0.05, 0.09, 0.14].forEach((d, i) => tone(613 + i * 80, 563 + i * 80, 0.04, 'triangle', 0.024, d)); }],
    grdhard3: [60, () => { hiss(0, 0.07, 'bandpass', 1300, 0.11, 0.7); tone(130, 60, 0.14, 'sine', 0.075); tone(523, 408, 0.08, 'triangle', 0.085); tone(1412, 1360, 0.05, 'square', 0.02); [0.05, 0.09, 0.14, 0.19].forEach((d, i) => tone(613 + i * 90, 563 + i * 90, 0.05, 'triangle', 0.026, d)); }],
    grdclack4: [60, () => { hiss(0, 0.05, 'bandpass', 1500, 0.085, 0.8); tone(587, 470, 0.07, 'triangle', 0.075); tone(1585, 1526, 0.04, 'square', 0.016); [0.05, 0.09, 0.14].forEach((d, i) => tone(677 + i * 80, 627 + i * 80, 0.04, 'triangle', 0.024, d)); }],
    grdhard4: [60, () => { hiss(0, 0.07, 'bandpass', 1300, 0.11, 0.7); tone(130, 60, 0.14, 'sine', 0.075); tone(587, 458, 0.08, 'triangle', 0.085); tone(1585, 1526, 0.05, 'square', 0.02); [0.05, 0.09, 0.14, 0.19].forEach((d, i) => tone(677 + i * 90, 627 + i * 90, 0.05, 'triangle', 0.026, d)); }],
    grdstamp: [200, () => { tone(110, 55, 0.18, 'sine', 0.085); hiss(0, 0.08, 'lowpass', 800, 0.07, 0.8); tone(523, 494, 0.07, 'triangle', 0.034); }],
    grdshot: [60, () => { hiss(0, 0.03, 'highpass', 2600, 0.03, 0.9); tone(990, 760, 0.05, 'triangle', 0.024); }],
    grdback: [200, () => { hiss(0, 0.05, 'lowpass', 900, 0.05, 0.9); tone(330, 262, 0.06, 'triangle', 0.034); }],
    // Чих к правде: the feather comes down, three gasps, each deeper; а… а… апчхи!; theirs, from a rat's to a troll's, an elite's, a guardian's; «Будь здоров!»
    snzitch: [500, () => { [0, 0.09, 0.18, 0.27, 0.36].forEach((d, i) => { hiss(d, 0.07, 'highpass', 4200 + (i % 2) * 1400, 0.016, 0.7, 0.02); tone(1760 + (i % 2) * 220, 1900 + (i % 2) * 220, 0.05, 'sine', 0.007, d); }); }],
    snzgasp0: [200, () => { hiss(0, 0.26, 'bandpass', 900, 0.05, 1.6, 0.16); tone(330, 415, 0.24, 'triangle', 0.026); tone(660, 830, 0.22, 'sine', 0.01); }],
    snzgasp1: [200, () => { hiss(0, 0.3, 'bandpass', 1200, 0.06, 1.6, 0.2); tone(392, 523, 0.28, 'triangle', 0.03); tone(784, 1047, 0.26, 'sine', 0.012); }],
    snzgasp2: [200, () => { hiss(0, 0.42, 'bandpass', 1600, 0.075, 1.6, 0.32); tone(466, 698, 0.42, 'triangle', 0.034); tone(932, 1397, 0.4, 'sine', 0.014); }],
    snzboo: [500, () => { hiss(0, 0.05, 'highpass', 3200, 0.14, 0.7); hiss(0.05, 0.5, 'bandpass', 1500, 0.17, 0.5); hiss(0.08, 0.6, 'lowpass', 620, 0.14, 0.7); tone(620, 130, 0.22, 'sawtooth', 0.05, 0.03); tone(180, 48, 0.36, 'sine', 0.13, 0.04); tone(880, 440, 0.12, 'square', 0.014, 0.03); }],
    snzfoe0: [70, () => { hiss(0, 0.05, 'highpass', 4600, 0.04, 0.7); tone(1320, 700, 0.07, 'triangle', 0.028); }],
    snzfoe1: [70, () => { hiss(0, 0.08, 'bandpass', 2600, 0.06, 0.7); tone(740, 330, 0.1, 'triangle', 0.034); }],
    snzfoe2: [70, () => { hiss(0, 0.08, 'bandpass', 2100, 0.06, 0.7); tone(587, 262, 0.1, 'triangle', 0.036); }],
    snzfoe3: [70, () => { hiss(0, 0.12, 'bandpass', 1200, 0.08, 0.7); tone(330, 110, 0.15, 'sawtooth', 0.026); tone(165, 62, 0.16, 'sine', 0.05); }],
    snzelite: [200, () => { hiss(0, 0.05, 'highpass', 2600, 0.08, 0.7); hiss(0.04, 0.34, 'bandpass', 1000, 0.11, 0.6); tone(415, 98, 0.24, 'sawtooth', 0.036); tone(130, 48, 0.3, 'sine', 0.09, 0.02); }],
    snzboss: [400, () => { hiss(0, 0.08, 'highpass', 1800, 0.12, 0.7); hiss(0.06, 0.8, 'lowpass', 760, 0.2, 0.6); tone(262, 52, 0.5, 'sawtooth', 0.05); tone(92, 32, 0.7, 'sine', 0.15, 0.03); [0.3, 0.42, 0.56].forEach((d, i) => { hiss(d, 0.08, 'bandpass', 500 - i * 80, 0.04, 0.8); }); }],
    snzbless0: [300, () => { [[0, 523], [0.09, 659], [0.18, 784]].forEach(([d, f]) => { tone(f, f, 0.24, 'triangle', 0.034, d); tone(f * 2, f * 2, 0.18, 'sine', 0.012, d); }); }],
    snzbless1: [300, () => { [[0, 587], [0.09, 740], [0.18, 880]].forEach(([d, f]) => { tone(f, f, 0.24, 'triangle', 0.034, d); tone(f * 2, f * 2, 0.18, 'sine', 0.012, d); }); }],
    snzbless2: [300, () => { [[0, 659], [0.09, 831], [0.18, 988]].forEach(([d, f]) => { tone(f, f, 0.26, 'triangle', 0.034, d); tone(f * 2, f * 2, 0.2, 'sine', 0.012, d); }); }],
    snzbless3: [300, () => { [[0, 784], [0.08, 988], [0.16, 1175], [0.26, 1568]].forEach(([d, f]) => { tone(f, f, 0.3, 'triangle', 0.034, d); tone(f * 2, f * 2, 0.24, 'sine', 0.012, d); }); }],
    // Рубаха наизнанку: he struggles with the shirt over his head, mumbling; it is on, seams out; a cuff that does him good (0-2); those inside out cuff their own (0-2); he whirls the shirt: a whoosh, a crack, the dust; or it gives him the rest itself; they snap right side out
    rubturn:    [500, () => { [0, 0.16, 0.32].forEach((d, i) => { hiss(d, 0.13, 'bandpass', 1700 - i * 300, 0.1, 0.7, 1.5); tone(170 + i * 24, 140 + i * 20, 0.12, 'triangle', 0.07, d + 0.03); }); hiss(0.46, 0.1, 'highpass', 2400, 0.06, 0.6, 1.6); }],
    rubon:      [500, () => { tone(260, 780, 0.12, 'square', 0.03); hiss(0, 0.1, 'bandpass', 2600, 0.09, 1, 1.6); [587, 494, 659].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.06, 0.1 + i * 0.09)); }],
    rubcuff0:   [50, () => { hiss(0, 0.045, 'bandpass', 1900, 0.2, 0.9, 0.6); tone(190, 86, 0.09, 'sine', 0.16); hiss(0.03, 0.12, 'highpass', 2600, 0.03, 0.6, 0.6); tone(988, 1107, 0.12, 'triangle', 0.03, 0.05); }],
    rubcuff1:   [50, () => { hiss(0, 0.045, 'bandpass', 2300, 0.2, 0.9, 0.6); tone(170, 76, 0.09, 'sine', 0.16); hiss(0.03, 0.12, 'highpass', 2600, 0.03, 0.6, 0.6); tone(1175, 1316, 0.12, 'triangle', 0.03, 0.05); }],
    rubcuff2:   [50, () => { hiss(0, 0.045, 'bandpass', 1600, 0.2, 0.9, 0.6); tone(215, 97, 0.09, 'sine', 0.16); hiss(0.03, 0.12, 'highpass', 2600, 0.03, 0.6, 0.6); tone(1319, 1477, 0.12, 'triangle', 0.03, 0.05); }],
    rubbash0:   [70, () => { hiss(0, 0.05, 'bandpass', 1100, 0.11, 0.8, 0.5); tone(150, 75, 0.08, 'triangle', 0.07); tone(420, 294, 0.07, 'square', 0.012, 0.03); }],
    rubbash1:   [70, () => { hiss(0, 0.05, 'bandpass', 1400, 0.11, 0.8, 0.5); tone(175, 88, 0.08, 'triangle', 0.07); tone(370, 259, 0.07, 'square', 0.012, 0.03); }],
    rubbash2:   [70, () => { hiss(0, 0.05, 'bandpass', 950, 0.11, 0.8, 0.5); tone(130, 65, 0.08, 'triangle', 0.07); tone(500, 350, 0.07, 'square', 0.012, 0.03); }],
    rubshake:   [400, () => { hiss(0, 0.26, 'bandpass', 700, 0.2, 0.7, 2.6); hiss(0.2, 0.05, 'highpass', 2800, 0.3, 0.8, 0.6); tone(240, 60, 0.16, 'sine', 0.24, 0.2); hiss(0.24, 0.45, 'lowpass', 900, 0.1, 0.6, 0.5); }],
    rubown:     [500, () => { [0, 0.17, 0.34].forEach((d, i) => { hiss(d, 0.06, 'bandpass', 1500 - i * 200, 0.2, 0.9, 0.5); tone(200 - i * 20, 80, 0.1, 'sine', 0.18, d); }); [392, 330, 262].forEach((f, i) => tone(f, f * 0.94, 0.16, 'sawtooth', 0.03, 0.06 + i * 0.17)); }],
    rubsnap:    [300, () => { [0, 0.05, 0.11, 0.18].forEach((d, i) => { tone(320 + i * 60, 1150 + i * 120, 0.06, 'square', 0.022, d); hiss(d + 0.04, 0.03, 'highpass', 3000, 0.07, 0.8, 0.6); }); }],
    // Любит, не любит: a daisy opens in his hand; a petal comes off, each word at its own pitch (0-5); the word comes true: a harp of love, a sour horn, ptooey, a smack of a kiss, a heartbeat as they are drawn in, the devil's laugh under
    // the ground (0-5); a drop of spit lands; the paw takes one; the squeeze, and he lets go
    dsygrow:    [500, () => { [587, 740, 880, 1175].forEach((f, i) => { tone(f * 0.96, f, 0.24, 'triangle', 0.04, i * 0.07); tone(f * 2, f * 2, 0.16, 'sine', 0.01, i * 0.07); }); hiss(0, 0.3, 'highpass', 4200, 0.016, 0.6, 1.6); }],
    dsypet0:    [40, () => { tone(1760, 880, 0.05, 'triangle', 0.05); tone(880, 933, 0.22, 'sine', 0.03, 0.02); hiss(0, 0.035, 'highpass', 3200, 0.03, 0.7); }],
    dsypet1:    [40, () => { tone(1396, 698, 0.05, 'triangle', 0.05); tone(698, 628, 0.22, 'sine', 0.03, 0.02); hiss(0, 0.035, 'highpass', 3200, 0.03, 0.7); }],
    dsypet2:    [40, () => { tone(1244, 622, 0.05, 'triangle', 0.05); tone(622, 498, 0.22, 'sine', 0.03, 0.02); hiss(0, 0.035, 'highpass', 3200, 0.03, 0.7); }],
    dsypet3:    [40, () => { tone(2350, 1175, 0.05, 'triangle', 0.05); tone(1175, 1316, 0.22, 'sine', 0.03, 0.02); hiss(0, 0.035, 'highpass', 3200, 0.03, 0.7); }],
    dsypet4:    [40, () => { tone(1976, 988, 0.05, 'triangle', 0.05); tone(988, 1067, 0.22, 'sine', 0.03, 0.02); hiss(0, 0.035, 'highpass', 3200, 0.03, 0.7); }],
    dsypet5:    [40, () => { tone(932, 466, 0.05, 'triangle', 0.05); tone(466, 336, 0.22, 'sine', 0.03, 0.02); hiss(0, 0.035, 'highpass', 3200, 0.03, 0.7); }],
    dsyword0:   [300, () => { [523, 659, 784, 988, 1175, 1568].forEach((f, i) => { tone(f, f, 0.5, 'sine', 0.045, i * 0.045); tone(f * 2, f * 2, 0.3, 'triangle', 0.01, i * 0.045); }); }],
    dsyword1:   [300, () => { tone(311, 294, 0.2, 'sawtooth', 0.05); tone(294, 207, 0.42, 'sawtooth', 0.055, 0.17); tone(147, 62, 0.4, 'sine', 0.2, 0.02); hiss(0, 0.22, 'bandpass', 900, 0.12, 0.6, 0.5); }],
    dsyword2:   [300, () => { hiss(0, 0.07, 'bandpass', 2600, 0.12, 0.8, 1.4); tone(190, 620, 0.06, 'square', 0.05, 0.05); hiss(0.07, 0.16, 'highpass', 2200, 0.1, 0.7, 0.5); tone(720, 260, 0.14, 'sine', 0.05, 0.08); }],
    dsyword3:   [300, () => { tone(420, 1500, 0.07, 'sine', 0.09); hiss(0.05, 0.05, 'bandpass', 2400, 0.16, 1.2, 0.5); tone(1600, 2100, 0.05, 'sine', 0.06, 0.06); [1047, 1319, 1568].forEach((f, i) => tone(f, f * 1.01, 0.36, 'triangle', 0.035, 0.14 + i * 0.07)); }],
    dsyword4:   [300, () => { [0, 0.16, 0.42, 0.58].forEach((d, i) => tone(i % 2 * -10 + 84, 46, 0.14, 'sine', 0.22, d)); tone(196, 392, 0.7, 'triangle', 0.045); tone(247, 494, 0.7, 'sine', 0.035); }],
    dsyword5:   [300, () => { [0, 0.12, 0.24, 0.36].forEach((d, i) => { tone(150 - i * 14, 92 - i * 10, 0.1, 'sawtooth', 0.06, d); tone(75 - i * 6, 48 - i * 4, 0.1, 'sine', 0.16, d); }); hiss(0, 0.5, 'lowpass', 420, 0.12, 0.7, 1.4); }],
    dsysplash:  [60, () => { hiss(0, 0.07, 'bandpass', 1500, 0.09, 0.8, 0.5); tone(520, 180, 0.08, 'sine', 0.05); }],
    dsygrab:    [70, () => { tone(420, 90, 0.16, 'square', 0.03); tone(110, 40, 0.2, 'sine', 0.2); hiss(0.02, 0.14, 'lowpass', 900, 0.14, 0.7, 0.5); }],
    dsyhug:     [300, () => { tone(130, 50, 0.24, 'sine', 0.26); hiss(0, 0.12, 'lowpass', 1100, 0.16, 0.7, 0.5); [784, 1047, 1319].forEach((f, i) => tone(f, f * 1.02, 0.3, 'triangle', 0.04, 0.05 + i * 0.05)); }],
    // Летал во сне: he yawns; the lullaby of the dream; its stars, one after another (0-3); more and more of them are on the way; he snores in the featherbed; he starts up; the footfalls of the dream (0-1); he has grown
    slmyawn:    [600, () => { tone(260, 470, 0.4, 'triangle', 0.05); tone(470, 190, 0.6, 'triangle', 0.055, 0.38); tone(523, 940, 0.4, 'sine', 0.014); tone(940, 380, 0.6, 'sine', 0.016, 0.38); hiss(0.05, 0.9, 'bandpass', 900, 0.035, 0.6, 0.5); }],
    slmsleep:   [600, () => { [1568, 1319, 1047, 1319, 1047, 784].forEach((f, i) => { tone(f, f, 0.5, 'sine', 0.042, i * 0.13); tone(f * 2, f * 2, 0.24, 'triangle', 0.01, i * 0.13); }); hiss(0, 0.7, 'lowpass', 700, 0.05, 0.6, 1.8); }],
    slmfly0:    [90, () => { tone(1047, 1057, 0.34, 'sine', 0.022); tone(2093, 2093, 0.16, 'triangle', 0.006); }],
    slmfly1:    [90, () => { tone(1319, 1331, 0.34, 'sine', 0.021); tone(2637, 2637, 0.16, 'triangle', 0.006); }],
    slmfly2:    [90, () => { tone(1568, 1582, 0.34, 'sine', 0.02); tone(3136, 3136, 0.16, 'triangle', 0.005); }],
    slmfly3:    [90, () => { tone(1976, 1992, 0.34, 'sine', 0.018); tone(3951, 3951, 0.16, 'triangle', 0.005); }],
    slmmore:    [80, () => { tone(2349, 2349, 0.12, 'sine', 0.03); tone(3136, 3136, 0.2, 'sine', 0.024, 0.05); }],
    slmsnore:   [500, () => { [0, 0.045, 0.09, 0.135, 0.18, 0.225, 0.27].forEach(d => tone(96 + d * 90, 74 + d * 90, 0.05, 'sawtooth', 0.02, d)); hiss(0, 0.32, 'bandpass', 420, 0.05, 0.8, 1.5); tone(1250, 760, 0.36, 'sine', 0.012, 0.5); hiss(0.5, 0.36, 'highpass', 2600, 0.012, 0.7); }],
    slmwake:    [400, () => { [1760, 2217, 1760, 2217, 1760, 2217].forEach((f, i) => tone(f, f, 0.07, 'square', 0.014, i * 0.05)); hiss(0, 0.24, 'bandpass', 1500, 0.08, 0.6, 0.5); tone(65, 196, 0.42, 'sine', 0.12, 0.06); tone(131, 392, 0.42, 'triangle', 0.04, 0.06); }],
    slmstep0:   [70, () => { tone(92, 36, 0.3, 'sine', 0.24); hiss(0, 0.1, 'lowpass', 520, 0.14, 0.7, 0.5); tone(1047, 1040, 0.24, 'sine', 0.016, 0.02); }],
    slmstep1:   [70, () => { tone(82, 33, 0.3, 'sine', 0.24); hiss(0, 0.1, 'lowpass', 460, 0.14, 0.7, 0.5); tone(1319, 1310, 0.24, 'sine', 0.015, 0.02); }],
    slmgrow:    [400, () => { [523, 659, 784, 1047].forEach((f, i) => { tone(f, f * 1.04, 0.3, 'triangle', 0.045, i * 0.07); tone(f * 2, f * 2.08, 0.24, 'sine', 0.012, i * 0.07); }); }],
    // Орёл или решка: a coin tossed; it lands and spins; it turns over (eglturn0 heads, bright; eglturn1 tails, dull); picked up heads: the eagle cries; tails: iron; the third time running; its stoop (0-1);
    // the cage comes down; its bars shaken; they run together; they meet; the eagle is off
    eglcoin:    [500, () => { tone(2637, 2637, 0.3, 'triangle', 0.035); tone(5274, 5180, 0.2, 'sine', 0.012); [0.1, 0.2, 0.3, 0.4, 0.5].forEach((d, i) => tone(1900 + i % 2 * 260, 1880, 0.05, 'sine', 0.016 + i * 0.003, d)); }],
    eglland:    [400, () => { tone(2093, 2060, 0.4, 'triangle', 0.05); tone(3322, 3280, 0.3, 'sine', 0.024); hiss(0, 0.05, 'highpass', 4200, 0.05, 0.8); tone(180, 90, 0.09, 'sine', 0.08); }],
    eglturn0:   [150, () => { tone(1568, 1568, 0.12, 'triangle', 0.034); tone(2349, 2349, 0.16, 'sine', 0.018, 0.03); }],
    eglturn1:   [150, () => { tone(784, 780, 0.12, 'triangle', 0.036); tone(1175, 1165, 0.14, 'sine', 0.016, 0.03); }],
    eglhead:    [500, () => { tone(1760, 2093, 0.16, 'triangle', 0.045); [[0.12, 2300, 1500], [0.34, 2150, 1350], [0.52, 1950, 1150]].forEach(([d, a, b]) => { tone(a, b, 0.2, 'sawtooth', 0.013, d); tone(a * 1.5, b * 1.5, 0.18, 'triangle', 0.016, d); }); hiss(0.1, 0.5, 'bandpass', 700, 0.06, 0.7, 1.8); }],
    egltail:    [500, () => { tone(587, 580, 0.3, 'triangle', 0.05); tone(880, 870, 0.24, 'square', 0.012); [0.1, 0.17, 0.24, 0.31].forEach((d, i) => { hiss(d, 0.04, 'bandpass', 2600 - i * 200, 0.05, 0.9); tone(420 - i * 30, 300, 0.05, 'square', 0.014, d); }); }],
    eglbig:     [600, () => { [784, 988, 1175, 1568].forEach((f, i) => { tone(f, f, 0.3, 'triangle', 0.04, i * 0.08); tone(f * 2, f * 2, 0.22, 'sine', 0.012, i * 0.08); }); }],
    eglstoop0:  [90, () => { hiss(0, 0.14, 'bandpass', 1500, 0.1, 0.7, 0.4); tone(170, 58, 0.16, 'sine', 0.17, 0.03); tone(900, 300, 0.09, 'triangle', 0.04, 0.02); hiss(0.04, 0.08, 'highpass', 3000, 0.07, 0.9); }],
    eglstoop1:  [90, () => { hiss(0, 0.14, 'bandpass', 1750, 0.1, 0.7, 0.4); tone(190, 62, 0.16, 'sine', 0.17, 0.03); tone(1050, 340, 0.09, 'triangle', 0.04, 0.02); hiss(0.04, 0.08, 'highpass', 3400, 0.07, 0.9); }],
    eglslam:    [300, () => { tone(120, 40, 0.34, 'sine', 0.22); hiss(0, 0.2, 'lowpass', 800, 0.16, 0.7, 0.5); [523, 659, 831, 1109].forEach((f, i) => tone(f, f * 0.985, 0.55 - i * 0.07, 'triangle', 0.03, i * 0.012)); }],
    eglrattle:  [200, () => { [0, 0.06, 0.13].forEach((d, i) => { tone(1245 + i * 140, 1230 + i * 140, 0.09, 'triangle', 0.014, d); hiss(d, 0.03, 'bandpass', 3000, 0.016, 0.9); }); }],
    eglshut:    [300, () => { hiss(0, 0.32, 'bandpass', 1300, 0.1, 0.6, 2.2); tone(330, 990, 0.32, 'sawtooth', 0.014); tone(660, 1980, 0.32, 'triangle', 0.016); }],
    eglclash:   [300, () => { tone(140, 44, 0.3, 'sine', 0.2); [880, 1109, 1480, 2217].forEach((f, i) => tone(f, f * 0.98, 0.6 - i * 0.08, 'triangle', 0.034, i * 0.008)); hiss(0, 0.14, 'highpass', 3600, 0.09, 0.8); }],
    eglaway:    [500, () => { [[0, 1900, 1300], [0.2, 1750, 1100]].forEach(([d, a, b]) => { tone(a, b, 0.18, 'sawtooth', 0.008, d); tone(a * 1.5, b * 1.5, 0.16, 'triangle', 0.01, d); }); [0.1, 0.28, 0.46].forEach(d => hiss(d, 0.12, 'bandpass', 600, 0.03, 0.7, 0.6)); }],
    // Упала вилка: something slides to the edge of the table; it falls; the fork goes in, the spoon rings, the knife cuts; picked up again; three knocks: the guest; his hand over the cloth, crumbs before it (gstcrumb0-2); «Ну, спасибо!»; the honey-cake
    gstup:      [900, () => { hiss(0, 0.34, 'bandpass', 2600, 0.03, 0.8, 1.5); [[0.3, 2093, 0.03], [0.38, 2637, 0.022], [0.52, 1976, 0.016]].forEach(([d, f, v]) => { tone(f, f, 0.32, 'triangle', v, d); tone(f * 2.76, f * 2.76, 0.16, 'sine', v * 0.4, d); }); }],
    gstdrop:    [400, () => { tone(1760, 420, 0.4, 'sine', 0.045); tone(1320, 320, 0.4, 'triangle', 0.02); hiss(0.08, 0.34, 'bandpass', 1500, 0.05, 0.8, 0.5); }],
    gstfork:    [300, () => { tone(120, 42, 0.3, 'sine', 0.2); hiss(0, 0.2, 'lowpass', 900, 0.16, 0.8, 0.6); [0, 0.018, 0.036, 0.054].forEach((d, i) => tone(1480 + i * 210, 1480 + i * 210, 0.5, 'triangle', 0.024, d)); tone(3960, 3900, 0.7, 'sine', 0.012, 0.02); tone(5400, 5300, 0.4, 'sine', 0.006, 0.02); }],
    gstspoon:   [300, () => { tone(150, 48, 0.3, 'sine', 0.2); tone(520, 300, 0.1, 'square', 0.05); tone(784, 760, 0.16, 'triangle', 0.07, 0.01); hiss(0, 0.12, 'bandpass', 1300, 0.12, 0.9); [0.12, 0.24, 0.38].forEach((d, i) => tone(392 - i * 30, 380 - i * 30, 0.3, 'sine', 0.05 - i * 0.012, d)); }],
    gstknife:   [300, () => { hiss(0, 0.07, 'highpass', 5200, 0.12, 0.8); tone(110, 44, 0.24, 'sine', 0.16, 0.02); tone(2349, 2300, 0.7, 'triangle', 0.03, 0.01); tone(3520, 3440, 0.5, 'sine', 0.018, 0.01); tone(6300, 6100, 0.3, 'sine', 0.008, 0.01); hiss(0.03, 0.24, 'bandpass', 2400, 0.05, 0.9, 0.5); }],
    gstpick:    [400, () => { hiss(0.12, 0.42, 'bandpass', 700, 0.06, 0.8, 2.6); tone(1568, 1568, 0.12, 'triangle', 0.02, 0.1); tone(220, 660, 0.4, 'sine', 0.026, 0.14); }],
    gstguest:   [900, () => { [0, 0.2, 0.4].forEach((d, i) => { tone(190 + i * 12, 90, 0.11, 'triangle', 0.13, d); tone(95, 55, 0.14, 'sine', 0.16, d); hiss(d, 0.05, 'bandpass', 900, 0.09, 0.9); }); [[0.66, 523], [0.76, 659], [0.86, 784]].forEach(([d, f]) => tone(f, f, 0.26, 'triangle', 0.034, d)); }],
    gstsweep:   [600, () => { hiss(0, 0.85, 'bandpass', 1100, 0.12, 0.5, 1.7); hiss(0.05, 0.75, 'lowpass', 500, 0.1, 0.6); tone(82, 130, 0.8, 'sine', 0.07); }],
    gstcrumb0:  [45, () => { tone(320, 130, 0.07, 'triangle', 0.05); hiss(0, 0.05, 'bandpass', 2300, 0.05, 0.9); }],
    gstcrumb1:  [45, () => { tone(380, 160, 0.06, 'triangle', 0.046); hiss(0, 0.05, 'bandpass', 2800, 0.045, 0.9); }],
    gstcrumb2:  [45, () => { tone(270, 110, 0.08, 'triangle', 0.052); hiss(0, 0.06, 'bandpass', 1900, 0.05, 0.9); }],
    gstbye:     [600, () => { tone(130, 46, 0.3, 'sine', 0.17); hiss(0, 0.3, 'bandpass', 1000, 0.12, 0.7, 0.5); [[0.16, 247, 220], [0.32, 294, 262], [0.48, 330, 247]].forEach(([d, a, b]) => { tone(a, b, 0.15, 'sawtooth', 0.014, d); tone(a * 2, b * 2, 0.14, 'triangle', 0.02, d); }); }],
    gstcake:    [300, () => { [0, 0.09, 0.18].forEach((d, i) => { hiss(d, 0.05, 'bandpass', 2100 - i * 300, 0.07, 0.9); tone(300 - i * 40, 160, 0.05, 'triangle', 0.03, d); }); [659, 831, 988, 1319].forEach((f, i) => { tone(f, f, 0.24, 'triangle', 0.03, 0.2 + i * 0.06); tone(f * 2, f * 2, 0.16, 'sine', 0.009, 0.2 + i * 0.06); }); }],
    // Журавлиный клин: they call from afar, he answers and they turn to him, wings, a shot swept off; they fall in, and away; they pass by
    dwnup: [1500, () => { for (let i = 0; i < 5; i++) hiss(i * 0.09, 0.08, 'bandpass', 700 + i * 60, 0.03, 0.9); tone(196, 294, 1.1, 'sine', 0.03, 0.1); tone(392, 440, 0.9, 'triangle', 0.014, 0.35); }],
    dwncrow1: [900, () => { [[0, 0.1, 560, 640], [0.13, 0.13, 700, 780], [0.29, 0.13, 800, 880], [0.45, 0.6, 940, 620]].forEach(([d, t, a, b]) => { tone(a, b, t, 'sawtooth', 0.022, d); tone(a * 1.5, b * 1.5, t, 'square', 0.006, d); tone(a * 2, b * 2, t, 'triangle', 0.012, d); }); tone(262, 262, 0.9, 'sine', 0.02, 0.45); }],
    dwncrow2: [900, () => { [[0, 0.1, 620, 710], [0.13, 0.13, 780, 860], [0.29, 0.13, 880, 980], [0.45, 0.68, 1050, 690]].forEach(([d, t, a, b]) => { tone(a, b, t, 'sawtooth', 0.028, d); tone(a * 1.5, b * 1.5, t, 'square', 0.008, d); tone(a * 2, b * 2, t, 'triangle', 0.015, d); }); tone(330, 330, 0.9, 'sine', 0.024, 0.45); tone(392, 392, 0.9, 'sine', 0.016, 0.5); }],
    dwncrow3: [900, () => { [[0, 0.1, 700, 800], [0.13, 0.13, 880, 960], [0.29, 0.13, 980, 1100], [0.45, 0.9, 1240, 780]].forEach(([d, t, a, b]) => { tone(a, b, t, 'sawtooth', 0.034, d); tone(a * 1.5, b * 1.5, t, 'square', 0.01, d); tone(a * 2, b * 2, t, 'triangle', 0.018, d); }); }],
    dwnin: [500, () => { [[0, 659], [0.08, 880], [0.16, 1319]].forEach(([d, a]) => { tone(a, a, 0.3, 'triangle', 0.022, d); tone(a * 2, a * 2, 0.2, 'sine', 0.008, d); }); }],
    dwnhiss0: [80, () => { hiss(0, 0.16, 'highpass', 3200, 0.022, 0.8, 0.02); tone(300, 190, 0.12, 'sawtooth', 0.008); }],
    dwnhiss1: [80, () => { hiss(0, 0.2, 'highpass', 2600, 0.02, 0.8, 0.02); tone(340, 210, 0.13, 'sawtooth', 0.008); }],
    dwnhiss2: [80, () => { hiss(0, 0.14, 'highpass', 3900, 0.02, 0.8, 0.02); tone(270, 170, 0.12, 'sawtooth', 0.008); }],
    dwnflood: [900, () => { hiss(0, 0.9, 'bandpass', 900, 0.1, 0.6, 0.12); hiss(0.1, 0.8, 'highpass', 3000, 0.035, 0.6, 0.2); tone(98, 196, 0.8, 'sine', 0.07); [[0, 523], [0.07, 659], [0.14, 784], [0.21, 1047], [0.3, 1319]].forEach(([d, a]) => { tone(a, a, 0.9, 'triangle', 0.028, d); tone(a * 2, a * 2, 0.6, 'sine', 0.009, d); }); }],
    dwnmiss: [800, () => { [[0, 494], [0.16, 440], [0.34, 330]].forEach(([d, a]) => { tone(a, a * 0.94, 0.3, 'triangle', 0.026, d); }); hiss(0.3, 0.4, 'lowpass', 500, 0.03, 0.7); }],
    crnup: [1500, () => { [[0, 587, 784, 0.017], [0.17, 740, 622, 0.0156], [0.42, 659, 880, 0.0142], [0.58, 831, 659, 0.0128], [0.86, 587, 784, 0.0114], [1.0, 740, 587, 0.01]].forEach(([d, a, b, v]) => { tone(a, b, 0.15, 'sawtooth', v, d); tone(a * 1.5, b * 1.5, 0.13, 'square', v * 0.28, d); tone(a * 2.01, b * 2.01, 0.12, 'sine', v * 0.7, d); }); }],
    crncatch: [600, () => { [[0, 659, 880], [0.1, 784, 1047], [0.22, 988, 1319]].forEach(([d, a, b]) => { tone(a, b, 0.14, 'sawtooth', 0.018, d); tone(b, b, 0.34, 'triangle', 0.03, d + 0.1); tone(b * 2, b * 2, 0.22, 'sine', 0.01, d + 0.1); }); hiss(0, 0.5, 'bandpass', 900, 0.045, 0.7, 0.2); }],
    crnflap0: [200, () => { hiss(0, 0.13, 'bandpass', 520, 0.034, 0.8, 0.05); hiss(0.15, 0.1, 'bandpass', 380, 0.018, 0.8, 0.04); }],
    crnflap1: [200, () => { hiss(0, 0.13, 'bandpass', 600, 0.03, 0.8, 0.05); hiss(0.15, 0.1, 'bandpass', 430, 0.016, 0.8, 0.04); }],
    crnhit0: [70, () => { hiss(0, 0.07, 'bandpass', 1300, 0.05, 0.8); tone(210, 120, 0.07, 'triangle', 0.036); }],
    crnhit1: [70, () => { hiss(0, 0.07, 'bandpass', 1550, 0.05, 0.8); tone(236, 132, 0.07, 'triangle', 0.036); }],
    crnhit2: [70, () => { hiss(0, 0.07, 'bandpass', 1150, 0.05, 0.8); tone(188, 108, 0.07, 'triangle', 0.036); }],
    crnshot: [60, () => { hiss(0, 0.06, 'highpass', 2200, 0.03, 0.8); tone(1180, 1760, 0.07, 'triangle', 0.02); }],
    crnform: [500, () => { [[0, 659], [0.14, 784], [0.28, 988]].forEach(([d, f]) => { tone(f * 0.86, f, 0.12, 'sawtooth', 0.016, d); tone(f * 2, f * 2, 0.1, 'sine', 0.01, d); }); hiss(0.1, 0.5, 'bandpass', 700, 0.03, 0.7, 0.4); }],
    crnroad: [600, () => { hiss(0, 0.7, 'bandpass', 620, 0.1, 0.6, 0.08); hiss(0.05, 0.5, 'highpass', 2400, 0.03, 0.6, 0.1); tone(160, 320, 0.4, 'sine', 0.05); [[0, 784, 1175], [0.12, 988, 1319]].forEach(([d, a, b]) => { tone(a, b, 0.22, 'sawtooth', 0.02, d); tone(b, b, 0.3, 'triangle', 0.022, d + 0.12); }); }],
    crnmiss: [800, () => { [[0, 622, 740], [0.2, 659, 494]].forEach(([d, a, b]) => { tone(a, b, 0.18, 'sawtooth', 0.007, d); tone(a * 2, b * 2, 0.16, 'sine', 0.005, d); }); }],
    depready: [400, () => { hiss(0, 0.09, 'bandpass', 1400, 0.022, 1.2, 0.02); tone(494, 494, 0.1, 'triangle', 0.022, 0.05); tone(659, 657, 0.18, 'triangle', 0.024, 0.14); }],
    depsit: [500, () => { hiss(0, 0.16, 'lowpass', 520, 0.09, 0.7); tone(118, 62, 0.2, 'sine', 0.09); [0.05, 0.1, 0.14, 0.2, 0.27].forEach((d, i) => { hiss(d, 0.06, 'lowpass', 420 + i * 60, 0.05, 0.8); tone(104 - i * 6, 66, 0.07, 'sine', 0.04, d); }); hiss(0.3, 0.5, 'bandpass', 640, 0.014, 0.6, 0.12); }],
    depdot0: [150, () => { tone(880, 860, 0.05, 'sine', 0.022); hiss(0, 0.02, 'highpass', 3000, 0.012, 0.8); }],
    depdot1: [150, () => { tone(988, 966, 0.05, 'sine', 0.024); hiss(0, 0.02, 'highpass', 3000, 0.013, 0.8); }],
    depbreak: [300, () => { tone(392, 330, 0.12, 'triangle', 0.03); tone(294, 220, 0.2, 'triangle', 0.028, 0.1); hiss(0.02, 0.14, 'lowpass', 700, 0.035, 0.8); }],
    depgo: [500, () => { [[0, 1568], [0.09, 1760], [0.18, 1568], [0.27, 2093], [0.36, 1760], [0.45, 2349]].forEach(([d, f]) => { tone(f, f * 0.996, 0.12, 'triangle', 0.02, d); tone(f * 2.4, f * 2.38, 0.06, 'sine', 0.008, d); }); tone(262, 392, 0.22, 'triangle', 0.03); tone(392, 523, 0.26, 'triangle', 0.028, 0.16); }],
    deppost0: [120, () => { hiss(0, 0.09, 'lowpass', 900, 0.08, 0.8); tone(180, 92, 0.13, 'sine', 0.085); tone(420, 416, 0.09, 'square', 0.018, 0.02); tone(523, 523, 0.34, 'triangle', 0.03, 0.05); tone(1046, 1044, 0.2, 'sine', 0.012, 0.05); }],
    deppost1: [120, () => { hiss(0, 0.09, 'lowpass', 900, 0.08, 0.8); tone(194, 100, 0.13, 'sine', 0.085); tone(440, 436, 0.09, 'square', 0.018, 0.02); tone(587, 587, 0.34, 'triangle', 0.03, 0.05); tone(1174, 1172, 0.2, 'sine', 0.012, 0.05); }],
    deppost2: [120, () => { hiss(0, 0.09, 'lowpass', 900, 0.08, 0.8); tone(208, 108, 0.13, 'sine', 0.085); tone(470, 465, 0.09, 'square', 0.018, 0.02); tone(659, 659, 0.34, 'triangle', 0.03, 0.05); tone(1318, 1315, 0.2, 'sine', 0.012, 0.05); }],
    deppost3: [120, () => { hiss(0, 0.09, 'lowpass', 900, 0.08, 0.8); tone(222, 116, 0.13, 'sine', 0.085); tone(500, 495, 0.09, 'square', 0.018, 0.02); tone(784, 784, 0.34, 'triangle', 0.03, 0.05); tone(1568, 1565, 0.2, 'sine', 0.012, 0.05); }],
    deppost4: [120, () => { hiss(0, 0.09, 'lowpass', 900, 0.08, 0.8); tone(236, 124, 0.13, 'sine', 0.085); tone(530, 525, 0.09, 'square', 0.018, 0.02); tone(1047, 1047, 0.34, 'triangle', 0.03, 0.05); tone(2094, 2090, 0.2, 'sine', 0.012, 0.05); }],
    depfull: [700, () => { [[0, 523], [0.1, 659], [0.2, 784], [0.32, 1047]].forEach(([d, f]) => { tone(f, f, 0.24, 'triangle', 0.034, d); tone(f * 1.5, f * 1.5, 0.18, 'sine', 0.012, d); }); [[0.4, 2093], [0.48, 2349], [0.56, 2637]].forEach(([d, f]) => tone(f, f * 0.996, 0.1, 'triangle', 0.014, d)); }],
    depback: [500, () => { [[0, 240], [0.1, 200], [0.22, 168], [0.36, 140]].forEach(([d, f]) => { tone(f, f * 0.6, 0.12, 'square', 0.02, d); hiss(d, 0.07, 'lowpass', 1000, 0.05, 0.9); }); tone(330, 165, 0.5, 'triangle', 0.03, 0.05); }],
    depdim: [400, () => { [[0, 784], [0.09, 659], [0.18, 523]].forEach(([d, f]) => tone(f, f * 0.98, 0.16, 'triangle', 0.012, d)); }],
    chinaset: [400, () => { [[0, 1900], [0.09, 2200], [0.17, 1760], [0.26, 2500], [0.36, 2090]].forEach(([d, f]) => { tone(f, f * 0.985, 0.07, 'triangle', 0.026, d); tone(f * 2.76, f * 2.7, 0.04, 'sine', 0.012, d); }); hiss(0, 0.12, 'bandpass', 3200, 0.01, 1.4); }],
    chinabreak0: [60, () => { tone(523, 518, 0.2, 'triangle', 0.034); tone(1443, 1412, 0.14, 'sine', 0.016); tone(2129, 2040, 0.08, 'sine', 0.012, 0.04); hiss(0, 0.09, 'highpass', 4200, 0.045, 0.8); hiss(0.05, 0.16, 'bandpass', 6200, 0.02, 1.2, 0.02); }],
    chinabreak1: [60, () => { tone(587, 581, 0.2, 'triangle', 0.034); tone(1620, 1585, 0.14, 'sine', 0.016); tone(2389, 2289, 0.08, 'sine', 0.012, 0.04); hiss(0, 0.09, 'highpass', 4200, 0.045, 0.8); hiss(0.05, 0.16, 'bandpass', 6200, 0.02, 1.2, 0.02); }],
    chinabreak2: [60, () => { tone(659, 652, 0.2, 'triangle', 0.034); tone(1819, 1779, 0.14, 'sine', 0.016); tone(2682, 2570, 0.08, 'sine', 0.012, 0.04); hiss(0, 0.09, 'highpass', 4200, 0.045, 0.8); hiss(0.05, 0.16, 'bandpass', 6200, 0.02, 1.2, 0.02); }],
    chinabreak3: [60, () => { tone(784, 776, 0.2, 'triangle', 0.034); tone(2164, 2117, 0.14, 'sine', 0.016); tone(3191, 3058, 0.08, 'sine', 0.012, 0.04); hiss(0, 0.09, 'highpass', 4200, 0.045, 0.8); hiss(0.05, 0.16, 'bandpass', 6200, 0.02, 1.2, 0.02); }],
    chinabreak4: [60, () => { tone(880, 871, 0.2, 'triangle', 0.034); tone(2429, 2376, 0.14, 'sine', 0.016); tone(3582, 3432, 0.08, 'sine', 0.012, 0.04); hiss(0, 0.09, 'highpass', 4200, 0.045, 0.8); hiss(0.05, 0.16, 'bandpass', 6200, 0.02, 1.2, 0.02); }],
    chinabreak5: [60, () => { tone(1047, 1037, 0.2, 'triangle', 0.034); tone(2890, 2827, 0.14, 'sine', 0.016); tone(4261, 4083, 0.08, 'sine', 0.012, 0.04); hiss(0, 0.09, 'highpass', 4200, 0.045, 0.8); hiss(0.05, 0.16, 'bandpass', 6200, 0.02, 1.2, 0.02); }],
    chinabreak6: [60, () => { tone(1175, 1163, 0.2, 'triangle', 0.034); tone(3243, 3172, 0.14, 'sine', 0.016); tone(4782, 4582, 0.08, 'sine', 0.012, 0.04); hiss(0, 0.09, 'highpass', 4200, 0.045, 0.8); hiss(0.05, 0.16, 'bandpass', 6200, 0.02, 1.2, 0.02); }],
    chinabreak7: [60, () => { tone(1319, 1306, 0.2, 'triangle', 0.034); tone(3640, 3561, 0.14, 'sine', 0.016); tone(5368, 5144, 0.08, 'sine', 0.012, 0.04); hiss(0, 0.09, 'highpass', 4200, 0.045, 0.8); hiss(0.05, 0.16, 'bandpass', 6200, 0.02, 1.2, 0.02); }],
    chinaslip: [120, () => { tone(620, 240, 0.12, 'triangle', 0.026); hiss(0.03, 0.12, 'highpass', 3600, 0.028, 0.8); tone(1500, 1100, 0.06, 'sine', 0.012, 0.06); }],
    chinawhole: [700, () => { [[0, 784], [0.07, 988], [0.14, 1175], [0.21, 1568], [0.3, 1976]].forEach(([d, f]) => { tone(f, f * 1.002, 0.34, 'triangle', 0.03, d); tone(f * 2, f * 2, 0.2, 'sine', 0.01, d); }); hiss(0, 0.4, 'highpass', 5000, 0.03, 0.7, 0.05); tone(392, 784, 0.3, 'sine', 0.03, 0.1); }],
    chinadim: [400, () => { [[0, 880], [0.08, 698], [0.16, 587]].forEach(([d, f]) => tone(f, f * 0.98, 0.16, 'triangle', 0.013, d)); }],
    irisrise: [500, () => { [523, 587, 659, 784, 880, 1047, 1175].forEach((f, i) => { tone(f, f, 0.5, 'triangle', 0.024, i * 0.08); tone(f * 2, f * 2, 0.25, 'sine', 0.007, i * 0.08); }); hiss(0, 0.8, 'highpass', 5200, 0.012, 0.7, 0.3); }],
    irisgulp0: [80, () => { tone(220, 620, 0.12, 'sine', 0.04); hiss(0, 0.07, 'bandpass', 900, 0.018, 1.6); }],
    irisgulp1: [80, () => { tone(260, 740, 0.12, 'sine', 0.038); hiss(0, 0.07, 'bandpass', 1100, 0.018, 1.6); }],
    irisgulp2: [80, () => { tone(190, 540, 0.13, 'sine', 0.042); hiss(0, 0.07, 'bandpass', 800, 0.018, 1.6); }],
    irisplop0: [70, () => { tone(700, 190, 0.09, 'sine', 0.045); hiss(0.02, 0.1, 'bandpass', 1500, 0.022, 0.9); }],
    irisplop1: [70, () => { tone(820, 230, 0.09, 'sine', 0.042); hiss(0.02, 0.1, 'bandpass', 1800, 0.022, 0.9); }],
    irisplop2: [70, () => { tone(600, 160, 0.1, 'sine', 0.048); hiss(0.02, 0.1, 'bandpass', 1300, 0.022, 0.9); }],
    frogcroak0: [160, () => { for (let i = 0; i < 5; i++) tone(150, 128, 0.035, 'sawtooth', 0.016, i * 0.042); }],
    frogcroak1: [160, () => { for (let i = 0; i < 4; i++) tone(196, 170, 0.035, 'sawtooth', 0.015, i * 0.046); tone(240, 200, 0.09, 'sawtooth', 0.012, 0.22); }],
    frogcroak2: [160, () => { tone(120, 180, 0.09, 'square', 0.012); tone(180, 110, 0.14, 'square', 0.013, 0.1); }],
    irispass: [500, () => { [784, 988, 1175, 1319, 1568, 1976, 2349].forEach((f, i) => tone(f, f * 1.003, 0.32, 'triangle', 0.022, i * 0.035)); tone(392, 784, 0.35, 'sine', 0.03); hiss(0.1, 0.5, 'highpass', 6000, 0.014, 0.7, 0.1); }],
    irisdim: [400, () => { [988, 784, 587].forEach((f, i) => tone(f, f * 0.98, 0.18, 'triangle', 0.014, i * 0.07)); }],
    irisfade: [500, () => { [1175, 1047, 880, 784, 659, 587, 523].forEach((f, i) => tone(f, f * 0.995, 0.24, 'triangle', 0.012, i * 0.06)); }],
    frogback: [90, () => { hiss(0, 0.12, 'bandpass', 1200, 0.03, 0.8, 0.02); tone(300, 480, 0.09, 'triangle', 0.014); }],
    saltup: [300, () => { for (let i = 0; i < 4; i++) hiss(i * 0.07, 0.05, 'highpass', 5200, 0.012); tone(880, 1175, 0.16, 'sine', 0.006); }],
    salttoss: [300, () => { hiss(0, 0.3, 'highpass', 4600, 0.02); tone(520, 1040, 0.2, 'triangle', 0.007); }],
    saltfall: [300, () => { for (let i = 0; i < 7; i++) hiss(i * 0.035, 0.03, 'highpass', 6000 - i * 300, 0.016); tone(311, 294, 0.3, 'square', 0.004, 0.1); tone(330, 311, 0.3, 'square', 0.004, 0.1); }],
    pilestart: [250, () => { tone(200, 520, 0.16, 'sawtooth', 0.012); tone(150, 60, 0.18, 'square', 0.016, 0.12); hiss(0.1, 0.25, 'lowpass', 900, 0.05); tone(700, 500, 0.12, 'square', 0.005, 0.2); }],
    pilehit0: [90, () => { tone(190, 70, 0.09, 'square', 0.013); hiss(0, 0.06, 'lowpass', 1400, 0.03); }],
    pilehit1: [90, () => { tone(260, 90, 0.08, 'square', 0.011); hiss(0, 0.05, 'bandpass', 1800, 0.028); }],
    pilehit2: [90, () => { tone(150, 60, 0.1, 'triangle', 0.024); tone(620, 480, 0.05, 'square', 0.005, 0.03); }],
    pilemore: [120, () => { tone(320, 760, 0.1, 'triangle', 0.013); hiss(0.02, 0.07, 'lowpass', 1200, 0.02); }],
    pilekick: [200, () => { tone(120, 45, 0.16, 'sine', 0.05); tone(300, 900, 0.22, 'triangle', 0.01, 0.03); hiss(0, 0.08, 'lowpass', 800, 0.05); }],
    pileend: [250, () => { hiss(0, 0.35, 'lowpass', 1100, 0.05); tone(500, 160, 0.3, 'triangle', 0.013); [0.12, 0.2, 0.27].forEach(d => tone(140, 60, 0.07, 'square', 0.008, d)); }],
    pileendbig: [400, () => { hiss(0, 0.5, 'lowpass', 1000, 0.07); tone(900, 200, 0.55, 'sine', 0.014); [0.14, 0.22, 0.3, 0.37].forEach(d => tone(130, 55, 0.08, 'square', 0.01, d)); tone(196, 194, 0.9, 'triangle', 0.022, 0.34); tone(294, 291, 0.7, 'sine', 0.01, 0.34); }],
    cometup: [500, () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f * 1.01, 0.5 - i * 0.05, 'sine', 0.014, i * 0.09)); tone(2093, 1568, 0.7, 'triangle', 0.004, 0.4); }],   // Хвостатая звезда
    cometmote: [90, () => { tone(1760, 2349, 0.09, 'sine', 0.007); }],
    cometfull: [500, () => { tone(392, 1568, 0.42, 'sine', 0.022); tone(784, 3136, 0.42, 'triangle', 0.006); hiss(0.05, 0.4, 'highpass', 4200, 0.012); }],
    cometwhip: [500, () => { hiss(0, 1.1, 'bandpass', 900, 0.07); hiss(0.25, 0.6, 'highpass', 3000, 0.03); tone(180, 640, 0.55, 'sawtooth', 0.012); tone(640, 150, 0.6, 'sawtooth', 0.012, 0.5); tone(1568, 784, 0.9, 'sine', 0.012, 0.1); }],
    comethit: [70, () => { tone(230, 90, 0.12, 'triangle', 0.03); hiss(0, 0.07, 'highpass', 2600, 0.014); }],
    zodstar1: [100, () => { tone(1047, 1047, 0.28, 'sine', 0.014); tone(2093, 2093, 0.14, 'triangle', 0.004, 0.02); }],
    zodstar2: [100, () => { tone(1175, 1175, 0.28, 'sine', 0.014); tone(2349, 2349, 0.14, 'triangle', 0.004, 0.02); }],
    zodstar3: [100, () => { tone(1319, 1319, 0.28, 'sine', 0.015); tone(2637, 2637, 0.14, 'triangle', 0.004, 0.02); }],
    zodstar4: [100, () => { tone(1568, 1568, 0.3, 'sine', 0.015); tone(3136, 3136, 0.14, 'triangle', 0.004, 0.02); }],
    zodshut: [300, () => { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.009, i * 0.06)); tone(260, 520, 0.38, 'sine', 0.02); }],
    zodflare: [300, () => { [523, 784, 1047, 1568].forEach((f, i) => tone(f, f * 0.995, 0.55 - i * 0.06, 'sine', 0.016 - i * 0.002, i * 0.01)); tone(140, 60, 0.3, 'sine', 0.05); puff(0.22, 0.03); }],
    zodflarebig: [300, () => { [392, 523, 784, 1047, 1568].forEach((f, i) => tone(f, f * 0.995, 0.75 - i * 0.08, 'sine', 0.018 - i * 0.002, i * 0.01)); tone(130, 44, 0.42, 'sine', 0.08); puff(0.34, 0.045); }],
    debt:    [200, () => { [0, 0.05, 0.1, 0.16].forEach((d, i) => tone(2300 + i * 180, 1700 + i * 120, 0.035, 'sawtooth', 0.004, 0.06 + d)); tone(170, 90, 0.09, 'sine', 0.03, 0.26); }],   // Отсрочка: a quill scratches the wound down, the seal is pressed
    debthalf: [250, () => { roar(0.12, 0.02, 0.1); [880, 1319, 1760].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.012, 0.05 + i * 0.06)); }],   // half of it struck off: the sheet tears, a bright little chime
    debtpay: [250, () => { tone(420, 180, 0.12, 'square', 0.014); tone(150, 60, 0.22, 'sine', 0.05); roar(0.16, 0.03, 0.05); }],   // it falls due
    yearturn: [600, () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.008, i * 0.06)); puff(0.2, 0.006); }],   // Колесо года turns: a rising chime and a breath of wind
    shyrun:   [500, () => { [0, 0.07, 0.13, 0.2, 0.26].forEach((d, i) => tone(1500 + (i % 2) * 260, 1100, 0.025, 'triangle', 0.009, d)); tone(1250, 2100, 0.09, 'sine', 0.008, 0.02); }],   // «Пугливые кристаллы»: a squeak and a patter of little glass feet
    scarheal: [600, () => { [523, 659, 784].forEach((f, i) => tone(f, f * 1.01, 0.3, 'sine', 0.014, i * 0.07)); tone(1568, 1568, 0.25, 'triangle', 0.004, 0.2); }],   // «Шрамы»: a new level heals the scars: a warm rising chime
    pouchheavy: [800, () => { tone(110, 70, 0.14, 'sine', 0.02); puff(0.12, 0.012); tone(1900, 1700, 0.05, 'triangle', 0.004, 0.06); tone(2300, 2100, 0.05, 'triangle', 0.003, 0.11); }],   // «Тяжёлая сума» grows heavy: a dull sack thump and a clink of crystals
    taborhush: [400, () => { for (let i = 0; i < 7; i++) hiss(i * 0.12, 0.05, 'highpass', 6800, 0.004 + i * 0.0011, 0.8); tone(210, 236, 0.8, 'triangle', 0.007); }],   // Элита с бубном: the jingles shiver, louder and louder, before the beat
    taborbeat: [150, () => { tone(168, 58, 0.2, 'sine', 0.05); tone(330, 150, 0.07, 'triangle', 0.02); hiss(0, 0.05, 'bandpass', 1500, 0.02, 0.9); hiss(0.01, 0.16, 'highpass', 6500, 0.012, 0.7); }],   // the beat: a slap on the skin, a splash of jingles
    taborfall: [400, () => { tone(240, 70, 0.16, 'sawtooth', 0.016); hiss(0, 0.12, 'bandpass', 900, 0.022, 0.8); [2637, 3136, 2349, 2794, 2093].forEach((f, i) => tone(f, f * 0.97, 0.07, 'square', 0.004, 0.08 + i * 0.07)); }],   // it falls: the skin tears, the jingles scatter over the ground
    // «Душа нараспашку»: two heartbeats and a glass shimmer that climbs; it flies out: a breath and a high voice; a spark taken, each higher; all three:
    // a chord; the two are one: a deep thump under a warm chord; home short of a spark: the chord sinks; something bites it; the cold; it hurries back
    aptopen: [900, () => { [[70, 0], [84, 0.2], [70, 0.55], [84, 0.75]].forEach(([f, t]) => tone(f, 46, 0.14, 'sine', 0.07, t)); [660, 784, 988, 1175, 1480].forEach((f, i) => tone(f, f * 1.02, 0.3, 'sine', 0.007, 0.2 + i * 0.16)); hiss(0.2, 0.85, 'bandpass', 1800, 0.012, 0.8); }],
    aptout: [900, () => { hiss(0, 0.45, 'bandpass', 1200, 0.045, 0.7); tone(330, 990, 0.35, 'sine', 0.028); tone(1319, 1319, 0.6, 'sine', 0.014, 0.18); tone(1976, 1965, 0.6, 'sine', 0.007, 0.22); tone(90, 50, 0.25, 'sine', 0.05); }],
    // Качели: the trestles are set down and a chime; nobody came; he steps on; a rope creaks; a flight in time, one higher than the last; not in time; as high as it goes; up and over; the little sun; a leap off; he lands (a leap, off the top); falls off; the plank strikes, harder and harder; on a guardian;
    // a foe giggles as it swings; it is thrown off; it comes down
    kchup:    [900, () => { [0, 0.12].forEach(d => { tone(170, 60, 0.12, 'sine', 0.16, d); hiss(d, 0.05, 'bandpass', 1300, 0.12, 1); }); tone(330, 260, 0.2, 'sawtooth', 0.014, 0.2); [[659, 0.28], [784, 0.42], [988, 0.56], [784, 0.7]].forEach(([f, d]) => { tone(f, f, 0.16, 'triangle', 0.045, d); tone(f * 2, f * 2, 0.11, 'square', 0.007, d); tone(f / 2, f / 2, 0.16, 'sine', 0.027, d); }); }],
    kchgone:  [500, () => { tone(300, 240, 0.3, 'sawtooth', 0.014); [[494, 0.1], [440, 0.26], [330, 0.42]].forEach(([f, d]) => { tone(f, f, 0.2, 'sine', 0.045, d); tone(f / 2, f / 2, 0.2, 'sine', 0.027, d); }); }],
    kchon:    [400, () => { tone(190, 90, 0.1, 'sine', 0.13); hiss(0, 0.05, 'bandpass', 1100, 0.1, 1); [[523, 0.06], [659, 0.16], [784, 0.26]].forEach(([f, d]) => { tone(f, f, 0.16, 'triangle', 0.05, d); tone(f * 2, f * 2, 0.11, 'square', 0.008, d); tone(f / 2, f / 2, 0.16, 'sine', 0.03, d); }); }],
    kchcreak: [300, () => { [[310, 352, 0], [352, 300, 0.1]].forEach(([a, b, d]) => tone(a, b, 0.1, 'sawtooth', 0.009, d)); hiss(0.02, 0.16, 'bandpass', 2600, 0.014, 3); }],
    kchgood0: [200, () => { hiss(0, 0.26, 'bandpass', 700, 0.07, 0.7); [[523, 0.02], [698, 0.1]].forEach(([f, d]) => { tone(f, f, 0.18, 'triangle', 0.055, d); tone(f * 2, f * 2, 0.13, 'square', 0.009, d); tone(f / 2, f / 2, 0.18, 'sine', 0.033, d); }); }],
    kchgood1: [200, () => { hiss(0, 0.29, 'bandpass', 920, 0.084, 0.7); [[587, 0.02], [784, 0.1]].forEach(([f, d]) => { tone(f, f, 0.18, 'triangle', 0.055, d); tone(f * 2, f * 2, 0.13, 'square', 0.009, d); tone(f / 2, f / 2, 0.18, 'sine', 0.033, d); }); }],
    kchgood2: [200, () => { hiss(0, 0.32, 'bandpass', 1140, 0.098, 0.7); [[659, 0.02], [880, 0.1]].forEach(([f, d]) => { tone(f, f, 0.18, 'triangle', 0.055, d); tone(f * 2, f * 2, 0.13, 'square', 0.009, d); tone(f / 2, f / 2, 0.18, 'sine', 0.033, d); }); }],
    kchgood3: [200, () => { hiss(0, 0.35, 'bandpass', 1360, 0.112, 0.7); [[784, 0.02], [1047, 0.1]].forEach(([f, d]) => { tone(f, f, 0.18, 'triangle', 0.055, d); tone(f * 2, f * 2, 0.13, 'square', 0.009, d); tone(f / 2, f / 2, 0.18, 'sine', 0.033, d); }); }],
    kchgood4: [200, () => { hiss(0, 0.38, 'bandpass', 1580, 0.126, 0.7); [[880, 0.02], [1175, 0.1]].forEach(([f, d]) => { tone(f, f, 0.18, 'triangle', 0.055, d); tone(f * 2, f * 2, 0.13, 'square', 0.009, d); tone(f / 2, f / 2, 0.18, 'sine', 0.033, d); }); }],
    kchgood5: [200, () => { hiss(0, 0.41, 'bandpass', 1800, 0.14, 0.7); [[988, 0.02], [1319, 0.1]].forEach(([f, d]) => { tone(f, f, 0.18, 'triangle', 0.055, d); tone(f * 2, f * 2, 0.13, 'square', 0.009, d); tone(f / 2, f / 2, 0.18, 'sine', 0.033, d); }); }],
    kchmiss:  [200, () => { [[330, 0], [277, 0.12], [233, 0.24]].forEach(([f, d]) => tone(f, f * 0.92, 0.16, 'sawtooth', 0.026, d)); tone(360, 250, 0.26, 'sawtooth', 0.012); }],
    kchtop:   [500, () => { [[784, 0], [988, 0.08], [1175, 0.16], [1568, 0.26]].forEach(([f, d]) => { tone(f, f, 0.22, 'triangle', 0.055, d); tone(f * 2, f * 2, 0.15, 'square', 0.009, d); tone(f / 2, f / 2, 0.22, 'sine', 0.033, d); }); hiss(0, 0.4, 'highpass', 4800, 0.03); }],
    kchover:  [500, () => { tone(240, 920, 0.46, 'triangle', 0.05); tone(120, 460, 0.46, 'sine', 0.07); hiss(0, 0.5, 'bandpass', 1300, 0.16, 0.5); }],
    kchsun:   [500, () => { [[1047, 0], [1319, 0.07], [1568, 0.14], [2093, 0.21], [1568, 0.3], [2093, 0.38]].forEach(([f, d]) => { tone(f, f, 0.24, 'triangle', 0.05, d); tone(f * 2, f * 2, 0.17, 'square', 0.008, d); tone(f / 2, f / 2, 0.24, 'sine', 0.03, d); }); hiss(0, 0.6, 'highpass', 5200, 0.04); tone(262, 262, 0.6, 'sine', 0.06); }],
    kchleap:  [300, () => { tone(260, 760, 0.2, 'triangle', 0.06); hiss(0, 0.34, 'bandpass', 1700, 0.12, 0.6); tone(880, 420, 0.24, 'sine', 0.03, 0.2); }],
    kchland0: [200, () => { tone(150, 40, 0.28, 'sine', 0.24); hiss(0, 0.2, 'lowpass', 1000, 0.2); [0.03, 0.07].forEach(d => hiss(d, 0.04, 'bandpass', 2000, 0.1, 1)); }],
    kchland1: [400, () => { tone(170, 30, 0.6, 'sine', 0.32); hiss(0, 0.5, 'lowpass', 1100, 0.28); hiss(0.05, 0.6, 'bandpass', 2400, 0.09, 0.5); [[523, 0.05], [784, 0.1], [1047, 0.15], [1319, 0.2], [1568, 0.28]].forEach(([f, d]) => { tone(f, f, 0.26, 'triangle', 0.05, d); tone(f * 2, f * 2, 0.18, 'square', 0.008, d); tone(f / 2, f / 2, 0.26, 'sine', 0.03, d); }); }],
    kchfell:  [500, () => { tone(620, 130, 0.34, 'triangle', 0.06); tone(150, 50, 0.16, 'sine', 0.2, 0.26); hiss(0.26, 0.14, 'lowpass', 900, 0.16); [[392, 0.42], [370, 0.56], [330, 0.7]].forEach(([f, d]) => tone(f, f * 0.95, 0.16, 'sawtooth', 0.022, d)); }],
    kchhit0:  [80, () => { tone(460, 240, 0.06, 'square', 0.02); tone(230, 120, 0.09, 'sine', 0.09); hiss(0, 0.05, 'bandpass', 1900, 0.1, 1); }],
    kchhit1:  [80, () => { tone(380, 160, 0.06, 'square', 0.026); tone(190, 80, 0.13, 'sine', 0.13); hiss(0, 0.08, 'bandpass', 1600, 0.14, 1); }],
    kchhit2:  [80, () => { tone(320, 100, 0.06, 'square', 0.032); tone(160, 50, 0.17, 'sine', 0.18); hiss(0, 0.11, 'bandpass', 1300, 0.18, 1); }],
    kchbonk:  [200, () => { tone(98, 60, 0.34, 'sine', 0.24); tone(392, 380, 0.3, 'square', 0.022); tone(587, 560, 0.24, 'square', 0.014, 0.01); hiss(0, 0.1, 'bandpass', 900, 0.16, 1); }],
    kchhee:   [500, () => { [[620, 0], [740, 0.09], [660, 0.18], [780, 0.27], [700, 0.36]].forEach(([f, d]) => { tone(f, f * 1.14, 0.06, 'square', 0.02, d); tone(f / 2, f / 2, 0.06, 'triangle', 0.03, d); }); }],
    kchshoo:  [300, () => { tone(980, 260, 0.5, 'triangle', 0.045); tone(1040, 300, 0.5, 'sine', 0.03, 0.03); hiss(0, 0.2, 'bandpass', 1800, 0.1, 0.8); }],
    kchthud:  [200, () => { tone(170, 50, 0.16, 'sine', 0.19); hiss(0, 0.09, 'lowpass', 1100, 0.17); tone(420, 180, 0.06, 'square', 0.024, 0.02); }],
    // Каравай: the oven door and a chime; nobody came, it goes cold; «ка-ра-вай!» and they take hands; the four lines: up the scale, down it, far apart, close together; in tune, one higher than the last; out of tune; they leap and land, kick, step out, step in; four without a slip; «выбирай!»;
    // the round flies apart; somebody is bowled over; it is broken off; nobody was chosen
    krvup:    [900, () => { tone(150, 70, 0.16, 'sine', 0.14); hiss(0, 0.3, 'bandpass', 900, 0.08, 0.8); [[784, 0.16], [988, 0.3], [1175, 0.44], [1568, 0.58]].forEach(([f, d]) => { tone(f, f, 0.16, 'triangle', 0.045, d); tone(f * 2, f * 2, 0.11, 'square', 0.007, d); tone(f / 2, f / 2, 0.16, 'sine', 0.027, d); }); }],
    krvcold:  [500, () => { [[523, 0], [466, 0.16], [392, 0.32]].forEach(([f, d]) => { tone(f, f, 0.2, 'sine', 0.045, d); tone(f / 2, f / 2, 0.2, 'sine', 0.027, d); }); hiss(0.1, 0.5, 'lowpass', 500, 0.06); }],
    krvcall:  [600, () => { [[392, 0], [523, 0.16], [659, 0.32], [659, 0.5], [784, 0.66]].forEach(([f, d]) => { tone(f, f, 0.16, 'sawtooth', 0.03, d); tone(f * 2, f * 2, 0.11, 'square', 0.005, d); tone(f / 2, f / 2, 0.16, 'sine', 0.018, d); }); [0, 0.32, 0.66].forEach(d => hiss(d, 0.04, 'bandpass', 1500, 0.09, 1)); }],
    krvline0: [500, () => { [[392, 0.0], [523, 0.3], [659, 0.6], [784, 0.9]].forEach(([f, d]) => { tone(f, f, 0.24, 'sawtooth', 0.028, d); tone(f * 2, f * 2, 0.17, 'square', 0.004, d); tone(f / 2, f / 2, 0.24, 'sine', 0.017, d); }); [0, 0.3, 0.6, 0.9].forEach((d, i) => { tone(i % 2 === 1 ? 190 : 120, 60, 0.08, 'sine', 0.1, d); hiss(d + 0.15, 0.03, 'highpass', 3600, 0.035); }); }],
    krvline1: [500, () => { [[784, 0.0], [659, 0.3], [523, 0.6], [392, 0.9]].forEach(([f, d]) => { tone(f, f, 0.24, 'sawtooth', 0.028, d); tone(f * 2, f * 2, 0.17, 'square', 0.004, d); tone(f / 2, f / 2, 0.24, 'sine', 0.017, d); }); [0, 0.3, 0.6, 0.9].forEach((d, i) => { tone(i % 2 === 1 ? 190 : 120, 60, 0.08, 'sine', 0.1, d); hiss(d + 0.15, 0.03, 'highpass', 3600, 0.035); }); }],
    krvline2: [500, () => { [[523, 0.0], [392, 0.3], [880, 0.6], [523, 0.9]].forEach(([f, d]) => { tone(f, f, 0.24, 'sawtooth', 0.028, d); tone(f * 2, f * 2, 0.17, 'square', 0.004, d); tone(f / 2, f / 2, 0.24, 'sine', 0.017, d); }); [0, 0.3, 0.6, 0.9].forEach((d, i) => { tone(i % 2 === 1 ? 190 : 120, 60, 0.08, 'sine', 0.1, d); hiss(d + 0.15, 0.03, 'highpass', 3600, 0.035); }); }],
    krvline3: [500, () => { [[587, 0.0], [659, 0.3], [587, 0.6], [659, 0.9]].forEach(([f, d]) => { tone(f, f, 0.24, 'sawtooth', 0.028, d); tone(f * 2, f * 2, 0.17, 'square', 0.004, d); tone(f / 2, f / 2, 0.24, 'sine', 0.017, d); }); [0, 0.3, 0.6, 0.9].forEach((d, i) => { tone(i % 2 === 1 ? 190 : 120, 60, 0.08, 'sine', 0.1, d); hiss(d + 0.15, 0.03, 'highpass', 3600, 0.035); }); }],
    krvok0:   [200, () => { [[659, 0], [784, 0.09]].forEach(([f, d]) => { tone(f, f, 0.2, 'triangle', 0.06, d); tone(f * 2, f * 2, 0.14, 'square', 0.01, d); tone(f / 2, f / 2, 0.2, 'sine', 0.036, d); }); [0, 0.05].forEach(d => hiss(d, 0.03, 'bandpass', 1900, 0.1, 1.2)); }],
    krvok1:   [200, () => { [[784, 0], [988, 0.09]].forEach(([f, d]) => { tone(f, f, 0.2, 'triangle', 0.06, d); tone(f * 2, f * 2, 0.14, 'square', 0.01, d); tone(f / 2, f / 2, 0.2, 'sine', 0.036, d); }); [0, 0.05].forEach(d => hiss(d, 0.03, 'bandpass', 2200, 0.1, 1.2)); }],
    krvok2:   [200, () => { [[988, 0], [1175, 0.09]].forEach(([f, d]) => { tone(f, f, 0.2, 'triangle', 0.06, d); tone(f * 2, f * 2, 0.14, 'square', 0.01, d); tone(f / 2, f / 2, 0.2, 'sine', 0.036, d); }); [0, 0.05].forEach(d => hiss(d, 0.03, 'bandpass', 2500, 0.1, 1.2)); }],
    krvok3:   [200, () => { [[1175, 0], [1568, 0.09]].forEach(([f, d]) => { tone(f, f, 0.2, 'triangle', 0.06, d); tone(f * 2, f * 2, 0.14, 'square', 0.01, d); tone(f / 2, f / 2, 0.2, 'sine', 0.036, d); }); [0, 0.05].forEach(d => hiss(d, 0.03, 'bandpass', 2800, 0.1, 1.2)); }],
    krvsour:  [300, () => { [[311, 0], [294, 0.02], [277, 0.16], [233, 0.3]].forEach(([f, d]) => tone(f, f * 0.94, 0.2, 'sawtooth', 0.03, d)); hiss(0.1, 0.1, 'bandpass', 700, 0.05, 1); }],
    krvhit0:  [200, () => { tone(140, 36, 0.3, 'sine', 0.24); hiss(0, 0.18, 'lowpass', 900, 0.2); [0.02, 0.05, 0.09].forEach((d, i) => tone(210 - i * 30, 80, 0.07, 'square', 0.03, d)); }],
    krvhit1:  [200, () => { [0, 0.09, 0.18, 0.27, 0.36].forEach((d, i) => { tone(i % 2 === 1 ? 260 : 200, 90, 0.06, 'square', 0.034, d); hiss(d, 0.04, 'bandpass', 1400 + i * 200, 0.12, 1); tone(130, 60, 0.07, 'sine', 0.12, d); }); }],
    krvhit2:  [200, () => { hiss(0, 0.32, 'bandpass', 1100, 0.16, 0.6); tone(220, 520, 0.16, 'triangle', 0.05); tone(130, 40, 0.3, 'sine', 0.22, 0.08); hiss(0.1, 0.1, 'lowpass', 1200, 0.18); }],
    krvhit3:  [200, () => { tone(640, 210, 0.22, 'triangle', 0.05); hiss(0, 0.24, 'bandpass', 2200, 0.1, 0.9); [[1319, 0.16], [1568, 0.22], [2093, 0.28]].forEach(([f, d]) => { tone(f, f, 0.12, 'sine', 0.03, d); tone(f / 2, f / 2, 0.12, 'sine', 0.018, d); }); }],
    krvfull:  [600, () => { [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3], [784, 0.44], [1047, 0.54]].forEach(([f, d]) => { tone(f, f, 0.22, 'triangle', 0.055, d); tone(f * 2, f * 2, 0.15, 'square', 0.009, d); tone(f / 2, f / 2, 0.22, 'sine', 0.033, d); }); hiss(0, 0.5, 'highpass', 5000, 0.03); }],
    krvpick:  [600, () => { [[523, 0], [523, 0.14], [659, 0.28], [784, 0.42]].forEach(([f, d]) => { tone(f, f, 0.2, 'triangle', 0.05, d); tone(f * 2, f * 2, 0.14, 'square', 0.008, d); tone(f / 2, f / 2, 0.2, 'sine', 0.03, d); }); }],
    krvfling: [400, () => { hiss(0, 0.5, 'bandpass', 1500, 0.2, 0.6); tone(160, 38, 0.4, 'sine', 0.26); [0, 0.04, 0.08, 0.12, 0.16].forEach((d, i) => hiss(d, 0.04, 'bandpass', 2300 + i * 350, 0.12, 1.4)); [[784, 0.08], [988, 0.15], [1175, 0.22], [1568, 0.3]].forEach(([f, d]) => { tone(f, f, 0.2, 'triangle', 0.05, d); tone(f * 2, f * 2, 0.14, 'square', 0.008, d); tone(f / 2, f / 2, 0.2, 'sine', 0.03, d); }); }],
    krvbowl:  [50, () => { tone(520, 220, 0.06, 'square', 0.026); tone(170, 66, 0.08, 'sine', 0.13); hiss(0, 0.04, 'bandpass', 1800, 0.11, 1); }],
    krvoff:   [400, () => { [[440, 0], [349, 0.14], [262, 0.28]].forEach(([f, d]) => { tone(f, f, 0.18, 'sawtooth', 0.03, d); tone(f / 2, f / 2, 0.18, 'sine', 0.018, d); }); hiss(0, 0.2, 'bandpass', 900, 0.09, 0.8); }],
    krvshy:   [400, () => { [[523, 0], [466, 0.2], [392, 0.4]].forEach(([f, d]) => { tone(f, f, 0.24, 'triangle', 0.04, d); tone(f / 2, f / 2, 0.24, 'sine', 0.024, d); }); }],
    // Вагонетки: rails clank up out of the floor; he throws the lever; the points spring over by themselves; a whistle far off and a rumble that grows; the train roars by; wheels over the points; somebody is bumped, higher and higher; he is; a heap of rock flies apart; the loose cart brakes; the ore pours out; the track sinks
    trlup:    [900, () => { hiss(0, 1.1, 'lowpass', 420, 0.09); [0, 0.13, 0.26, 0.4, 0.55, 0.72, 0.9].forEach((d, i) => { tone(620 + i % 3 * 90, 560 + i % 3 * 80, 0.09, 'square', 0.022, d); tone(150, 80, 0.09, 'sine', 0.1, d); hiss(d, 0.04, 'bandpass', 2600, 0.05, 1.4); }); }],
    trlflip:  [150, () => { tone(300, 120, 0.07, 'square', 0.04); hiss(0, 0.05, 'bandpass', 1900, 0.13, 1); tone(880, 860, 0.16, 'triangle', 0.045, 0.06); tone(1320, 1300, 0.2, 'triangle', 0.03, 0.09); tone(130, 60, 0.12, 'sine', 0.14, 0.05); hiss(0.07, 0.04, 'highpass', 2600, 0.08); }],
    trlspring: [300, () => { tone(240, 150, 0.06, 'square', 0.02); tone(660, 640, 0.12, 'triangle', 0.022, 0.05); hiss(0.04, 0.04, 'bandpass', 1700, 0.06, 1); }],
    trlwarn:  [900, () => { [[740, 0], [740, 0.34]].forEach(([f, d]) => { tone(f, f * 1.03, 0.26, 'square', 0.02, d); tone(f * 1.26, f * 1.3, 0.26, 'triangle', 0.03, d); }); [0.2, 0.42, 0.62, 0.8, 0.96, 1.1, 1.23, 1.35, 1.46, 1.56, 1.65, 1.74].forEach((d, i) => { tone(74, 52, 0.09, 'sine', 0.05 + i * 0.009, d); hiss(d, 0.05, 'lowpass', 380 + i * 40, 0.04 + i * 0.006); }); }],
    trlgo:    [900, () => { hiss(0, 1.5, 'lowpass', 700, 0.2); hiss(0.1, 1.1, 'bandpass', 2300, 0.05, 0.7); for (let i = 0; i < 10; i++) { const d = i * 0.14; tone(96, 50, 0.08, 'sine', 0.13 - i * 0.008, d); tone(190, 120, 0.04, 'square', 0.018, d + 0.05); } tone(988, 940, 0.3, 'square', 0.018); tone(1245, 1190, 0.3, 'triangle', 0.026); }],
    trlclack: [50, () => { tone(480, 210, 0.03, 'square', 0.028); hiss(0, 0.03, 'bandpass', 2100, 0.08, 1.2); tone(430, 190, 0.03, 'square', 0.022, 0.045); }],
    trlhit0:  [60, () => { tone(330, 150, 0.09, 'square', 0.034); tone(150, 60, 0.12, 'sine', 0.14); hiss(0, 0.05, 'bandpass', 1500, 0.1, 0.9); }],
    trlhit1:  [60, () => { tone(440, 200, 0.09, 'square', 0.034); tone(160, 62, 0.12, 'sine', 0.14); hiss(0, 0.05, 'bandpass', 1800, 0.1, 0.9); tone(880, 860, 0.08, 'triangle', 0.02, 0.03); }],
    trlhit2:  [60, () => { tone(554, 250, 0.09, 'square', 0.034); tone(170, 64, 0.12, 'sine', 0.15); hiss(0, 0.05, 'bandpass', 2100, 0.1, 0.9); tone(1109, 1090, 0.09, 'triangle', 0.024, 0.03); }],
    trlhit3:  [60, () => { tone(698, 320, 0.1, 'square', 0.034); tone(180, 66, 0.13, 'sine', 0.15); hiss(0, 0.05, 'bandpass', 2500, 0.1, 0.9); [[1397, 0.03], [1760, 0.08]].forEach(([f, d]) => tone(f, f, 0.09, 'triangle', 0.024, d)); }],
    trlouch:  [400, () => { hiss(0, 0.07, 'highpass', 1700, 0.18); tone(260, 60, 0.2, 'square', 0.05); tone(120, 36, 0.36, 'sine', 0.24); [[392, 0.16], [294, 0.3]].forEach(([f, d]) => tone(f, f * 0.92, 0.14, 'sawtooth', 0.02, d)); }],
    trlsmash: [300, () => { hiss(0, 0.3, 'lowpass', 1300, 0.26); tone(110, 34, 0.3, 'sine', 0.22); [0.05, 0.11, 0.18, 0.27].forEach((d, i) => { tone(240 - i * 30, 90, 0.05, 'triangle', 0.07, d); hiss(d, 0.05, 'bandpass', 1200 - i * 150, 0.1, 1); }); }],
    trlcreak: [400, () => { [0, 0.09, 0.19].forEach((d, i) => tone(900 + i * 190, 760 + i * 170, 0.12, 'sawtooth', 0.016, d)); hiss(0, 0.3, 'bandpass', 3100, 0.07, 2.4); }],
    trlspill: [600, () => { tone(130, 44, 0.26, 'sine', 0.2); hiss(0, 0.5, 'bandpass', 1500, 0.15, 0.7); [[1568, 0.05], [1976, 0.1], [1319, 0.16], [2349, 0.21], [1760, 0.28], [2093, 0.34], [2637, 0.42], [1976, 0.5], [3136, 0.6]].forEach(([f, d]) => { tone(f, f * 0.98, 0.09, 'triangle', 0.028, d); tone(180 - d * 100, 100, 0.04, 'triangle', 0.05, d); }); }],
    trloff:   [500, () => { hiss(0, 0.8, 'lowpass', 400, 0.08); [0, 0.16, 0.34, 0.54].forEach((d, i) => { tone(560 - i * 60, 500 - i * 60, 0.08, 'square', 0.016, d); tone(120, 66, 0.09, 'sine', 0.08, d); }); }],
    // Призрачный турнир: horns and a drum as the barrier rises; a neigh, he is up in the saddle; the visor down, a drum roll; the horn, off they go; hoofbeats; somebody under the hooves; lance on shield, once and for good; the knight's lance on him; past each other; the horse is his; the knight has won; the horse goes; nobody came
    jstup:    [900, () => { [[294, 0], [392, 0.14], [392, 0.28], [494, 0.4], [587, 0.56]].forEach(([f, d]) => { tone(f, f, 0.15, 'square', 0.026, d); tone(f * 1.5, f * 1.5, 0.13, 'triangle', 0.022, d); }); [0, 0.28, 0.42, 0.56].forEach((d, i) => { tone(120, 62, 0.12, 'sine', 0.12, d); hiss(d, 0.05, 'lowpass', 900, 0.07); }); hiss(0, 0.7, 'lowpass', 520, 0.05); }],
    jstmount: [500, () => { [0, 0.07, 0.14, 0.21, 0.28, 0.35].forEach((d, i) => tone(1180 - i * 110, 1010 - i * 110, 0.075, 'sawtooth', 0.026, d)); hiss(0.02, 0.36, 'bandpass', 1700, 0.05, 1.2); tone(150, 70, 0.12, 'sine', 0.14); [[587, 0.3], [784, 0.4]].forEach(([f, d]) => tone(f, f, 0.18, 'triangle', 0.034, d)); }],
    jstset:   [500, () => { tone(2400, 1300, 0.05, 'square', 0.02); tone(3100, 2900, 0.12, 'triangle', 0.018, 0.02); for (let i = 0; i < 9; i++) { const d = 0.1 + i * 0.075; tone(190, 120, 0.05, 'triangle', 0.03 + i * 0.006, d); hiss(d, 0.03, 'bandpass', 2400, 0.03 + i * 0.006, 0.8); } }],
    jstrun:   [500, () => { [[392, 0], [587, 0.1], [784, 0.2]].forEach(([f, d]) => { tone(f, f, 0.17, 'square', 0.03, d); tone(f / 2, f / 2, 0.17, 'sawtooth', 0.014, d); }); hiss(0, 0.3, 'bandpass', 900, 0.07, 0.8); tone(100, 58, 0.18, 'sine', 0.13); }],
    jstclop:  [90, () => { tone(210, 96, 0.05, 'triangle', 0.07); hiss(0, 0.03, 'bandpass', 760, 0.07, 1.3); tone(180, 88, 0.05, 'triangle', 0.05, 0.07); }],
    jsttrod:  [70, () => { tone(170, 54, 0.11, 'sine', 0.13); hiss(0, 0.07, 'lowpass', 1100, 0.1); tone(520, 230, 0.05, 'square', 0.018, 0.01); }],
    jsthit0:  [400, () => { hiss(0, 0.05, 'highpass', 2200, 0.2); tone(1500, 260, 0.07, 'square', 0.045); tone(150, 46, 0.3, 'sine', 0.2); [0.04, 0.09, 0.15, 0.22].forEach((d, i) => { tone(1300 - i * 190, 520, 0.045, 'square', 0.026, d); hiss(d, 0.04, 'bandpass', 2600 - i * 300, 0.08, 1.1); }); tone(1865, 1840, 0.5, 'triangle', 0.024, 0.02); }],
    jsthit1:  [500, () => { hiss(0, 0.07, 'highpass', 1900, 0.24); tone(1700, 210, 0.09, 'square', 0.05); tone(130, 34, 0.45, 'sine', 0.24); [0.04, 0.08, 0.13, 0.19, 0.27, 0.36].forEach((d, i) => { tone(1500 - i * 170, 420, 0.05, 'square', 0.028, d); hiss(d, 0.05, 'bandpass', 2900 - i * 300, 0.09, 1); }); tone(2217, 2190, 0.7, 'triangle', 0.028, 0.02); [0.5, 0.58, 0.7].forEach((d, i) => { tone(900 - i * 160, 300, 0.06, 'square', 0.03, d); hiss(d, 0.07, 'highpass', 3000, 0.05); }); }],
    jstouch:  [400, () => { hiss(0, 0.05, 'highpass', 2000, 0.18); tone(900, 170, 0.09, 'square', 0.045); tone(140, 40, 0.32, 'sine', 0.21); tone(1245, 1220, 0.35, 'triangle', 0.024, 0.02); [[330, 0.2], [262, 0.34]].forEach(([f, d]) => tone(f, f * 0.94, 0.16, 'sawtooth', 0.022, d)); }],
    jstmiss:  [400, () => { hiss(0, 0.34, 'bandpass', 1300, 0.1, 0.6); tone(620, 240, 0.28, 'triangle', 0.03); tone(294, 262, 0.18, 'sawtooth', 0.018, 0.2); }],
    jstwin:   [900, () => { [[523, 0.1], [523, 0.22], [523, 0.32], [659, 0.42], [784, 0.56], [659, 0.7], [1047, 0.82]].forEach(([f, d]) => { tone(f, f, 0.17, 'square', 0.024, d); tone(f / 2, f / 2, 0.17, 'triangle', 0.03, d); }); [0.42, 0.56, 0.82].forEach((d, i) => { tone(118, 58, 0.14, 'sine', 0.13, d); hiss(d, 0.06, 'highpass', 3200, 0.04); }); [0.9, 0.96, 1.02, 1.08].forEach((d, i) => tone(1240 - i * 120, 1060 - i * 120, 0.07, 'sawtooth', 0.02, d)); }],
    jstlose:  [900, () => { [[392, 0], [349, 0.18], [311, 0.36], [262, 0.56]].forEach(([f, d]) => { tone(f, f * 0.97, 0.22, 'sawtooth', 0.022, d); tone(f / 2, f / 2, 0.22, 'triangle', 0.034, d); }); tone(96, 48, 0.5, 'sine', 0.12, 0.56); }],
    jstoff:   [500, () => { [0, 0.1, 0.24, 0.34, 0.5, 0.6].forEach((d, i) => { tone(200, 92, 0.05, 'triangle', 0.066 - i * 0.009, d); hiss(d, 0.03, 'bandpass', 740, 0.066 - i * 0.009, 1.3); }); [0, 0.06, 0.12, 0.18].forEach((d, i) => tone(1000 - i * 90, 860 - i * 90, 0.06, 'sawtooth', 0.016, 0.1 + d)); }],
    jstgone:  [600, () => { tone(440, 330, 0.5, 'triangle', 0.03); tone(330, 247, 0.6, 'triangle', 0.024, 0.14); hiss(0, 0.8, 'bandpass', 700, 0.05, 0.7); }],
    // Карусель на льду: the ice cracks and it comes up, bells on it; he leans on the pole, it creaks; somebody is scooped up; the sledge strikes; each whole turn a tone higher, like a street organ; the rope winds round the post; it snaps; the sledge goes to pieces; a chest; it sinks; a bite of a bread ring
    krsup:    [900, () => { [0, 0.07, 0.2, 0.34].forEach((d, i) => { hiss(d, 0.05, 'highpass', 2600 - i * 300, 0.09); tone(1500 - i * 210, 520, 0.06, 'square', 0.014, d); }); tone(70, 128, 0.8, 'triangle', 0.07); hiss(0.1, 0.7, 'lowpass', 700, 0.07); [0, 0.05, 0.11, 0.16].forEach((d, i) => tone(2350 + (i % 2) * 420, 2300 + (i % 2) * 420, 0.09, 'triangle', 0.022, 0.62 + d)); [[392, 0.62], [494, 0.74], [587, 0.86], [784, 0.98]].forEach(([f, d]) => tone(f, f, 0.24, 'triangle', 0.03, d)); }],
    krsgrip:  [500, () => { [0, 0.06, 0.11, 0.17, 0.24].forEach((d, i) => tone(150 + i * 26, 210 + i * 30, 0.06, 'sawtooth', 0.028, d)); hiss(0, 0.28, 'bandpass', 620, 0.06, 1.4); tone(98, 73, 0.2, 'sine', 0.09); [0, 0.05, 0.11, 0.16].forEach((d, i) => tone(2350 + (i % 2) * 420, 2300 + (i % 2) * 420, 0.09, 'triangle', 0.014, 0.2 + d)); }],
    krsride:  [120, () => { tone(330, 900, 0.22, 'triangle', 0.045); tone(660, 1500, 0.2, 'sine', 0.02, 0.04); tone(170, 90, 0.1, 'sine', 0.09); hiss(0, 0.08, 'lowpass', 1200, 0.08); }],
    krshit:   [70, () => { tone(190, 62, 0.12, 'sine', 0.13); hiss(0, 0.09, 'bandpass', 1500, 0.1, 0.7); tone(820, 340, 0.05, 'square', 0.02); tone(2500, 2380, 0.08, 'triangle', 0.014, 0.03); }],
    krslap0:  [300, () => { [392, 494, 587].forEach((f, i) => { tone(f, f, 0.16, 'square', 0.016, i * 0.09); tone(f * 2, f * 2, 0.2, 'triangle', 0.024, i * 0.09); }); [0, 0.05, 0.11, 0.16].forEach((d, i) => tone(2350 + (i % 2) * 420, 2300 + (i % 2) * 420, 0.09, 'triangle', 0.018, 0.27 + d)); hiss(0, 0.16, 'bandpass', 1100, 0.05, 0.9); }],
    krslap1:  [300, () => { [440, 554, 659].forEach((f, i) => { tone(f, f, 0.16, 'square', 0.016, i * 0.09); tone(f * 2, f * 2, 0.2, 'triangle', 0.024, i * 0.09); }); [0, 0.05, 0.11, 0.16].forEach((d, i) => tone(2350 + (i % 2) * 420, 2300 + (i % 2) * 420, 0.09, 'triangle', 0.018, 0.27 + d)); hiss(0, 0.16, 'bandpass', 1260, 0.05, 0.9); }],
    krslap2:  [300, () => { [494, 622, 740].forEach((f, i) => { tone(f, f, 0.16, 'square', 0.016, i * 0.09); tone(f * 2, f * 2, 0.2, 'triangle', 0.024, i * 0.09); }); [0, 0.05, 0.11, 0.16].forEach((d, i) => tone(2350 + (i % 2) * 420, 2300 + (i % 2) * 420, 0.09, 'triangle', 0.018, 0.27 + d)); hiss(0, 0.16, 'bandpass', 1420, 0.05, 0.9); }],
    krslap3:  [300, () => { [523, 659, 784].forEach((f, i) => { tone(f, f, 0.16, 'square', 0.016, i * 0.09); tone(f * 2, f * 2, 0.2, 'triangle', 0.024, i * 0.09); }); [0, 0.05, 0.11, 0.16].forEach((d, i) => tone(2350 + (i % 2) * 420, 2300 + (i % 2) * 420, 0.09, 'triangle', 0.018, 0.27 + d)); hiss(0, 0.16, 'bandpass', 1580, 0.05, 0.9); }],
    krslap4:  [300, () => { [587, 740, 880].forEach((f, i) => { tone(f, f, 0.16, 'square', 0.016, i * 0.09); tone(f * 2, f * 2, 0.2, 'triangle', 0.024, i * 0.09); }); [0, 0.05, 0.11, 0.16].forEach((d, i) => tone(2350 + (i % 2) * 420, 2300 + (i % 2) * 420, 0.09, 'triangle', 0.018, 0.27 + d)); hiss(0, 0.16, 'bandpass', 1740, 0.05, 0.9); }],
    krsloose: [900, () => { tone(210, 880, 1.5, 'sawtooth', 0.02); tone(105, 330, 1.5, 'triangle', 0.06); for (let i = 0; i < 9; i++) { const d = i * (0.2 - i * 0.009); hiss(d, 0.08, 'bandpass', 900 + i * 190, 0.07, 1.1); tone(2300 + (i % 2) * 380, 2250, 0.07, 'triangle', 0.02, d); } tone(700, 260, 0.08, 'square', 0.022); }],
    krsfly:   [400, () => { tone(1300, 210, 0.07, 'square', 0.04); hiss(0, 0.04, 'highpass', 2600, 0.14); hiss(0.03, 0.6, 'bandpass', 1500, 0.12, 0.6); tone(620, 190, 0.6, 'triangle', 0.04, 0.03); [0, 0.05, 0.11, 0.16].forEach((d, i) => tone(2350 + (i % 2) * 420, 2300 + (i % 2) * 420, 0.09, 'triangle', 0.022, 0.1 + d)); }],
    krsburst: [500, () => { tone(130, 36, 0.45, 'sine', 0.2); hiss(0, 0.5, 'lowpass', 1300, 0.17); hiss(0.05, 0.7, 'highpass', 3400, 0.045); [0, 0.05, 0.1, 0.17, 0.25].forEach((d, i) => tone(620 - i * 90, 180, 0.06, 'square', 0.028, d)); [0.12, 0.24, 0.38, 0.55].forEach((d, i) => tone(2600 - i * 170, 2500 - i * 170, 0.12, 'triangle', 0.022, d)); }],
    krsgift:  [600, () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { tone(f, f, 0.2, 'triangle', 0.034, 0.3 + i * 0.1); tone(f / 2, f / 2, 0.12, 'square', 0.01, 0.3 + i * 0.1); }); [0, 0.05, 0.11, 0.16].forEach((d, i) => tone(2350 + (i % 2) * 420, 2300 + (i % 2) * 420, 0.09, 'triangle', 0.02, 0.9 + d)); }],
    krsgone:  [600, () => { hiss(0, 0.7, 'lowpass', 600, 0.07); tone(128, 58, 0.8, 'triangle', 0.06); [[494, 0], [440, 0.14], [392, 0.28]].forEach(([f, d]) => tone(f, f, 0.2, 'triangle', 0.024, d)); }],
    krseat:   [120, () => { [0, 0.07].forEach((d, i) => { hiss(d, 0.045, 'bandpass', 2100 - i * 500, 0.13, 0.8); tone(300 - i * 60, 150, 0.04, 'square', 0.02, d); }); [[659, 0.12], [880, 0.19]].forEach(([f, d]) => tone(f, f, 0.16, 'triangle', 0.032, d)); }],
    // «Живая изгородь»: it springs up, twigs creaking; it stirs, he has not long; he is out, the openings shut one after another; the thorns find the foes; nobody inside; it closes on him; it withers; an elite breaks through
    hdggrow:  [600, () => { [0, 0.09, 0.17, 0.26, 0.36, 0.48].forEach((d, i) => { hiss(d, 0.14, 'bandpass', 900 + i * 210, 0.055, 0.8); tone(96 + i * 11, 150 + i * 22, 0.1, 'sawtooth', 0.018, d); }); tone(82, 164, 0.6, 'triangle', 0.05); [[392, 0.42], [494, 0.5], [587, 0.58]].forEach(([f, d]) => tone(f, f, 0.2, 'triangle', 0.026, d)); }],
    hdgwarn:  [900, () => { [0, 0.24, 0.48].forEach((d, i) => { hiss(d, 0.12, 'bandpass', 1700 - i * 200, 0.05, 1); tone(330 - i * 24, 311 - i * 24, 0.14, 'square', 0.016, d); }); tone(110, 98, 0.7, 'triangle', 0.05); }],
    hdgout:   [400, () => { [[523, 0], [784, 0.08]].forEach(([f, d]) => tone(f, f, 0.22, 'triangle', 0.04, d)); [0.05, 0.12, 0.19].forEach((d, i) => { hiss(d, 0.1, 'bandpass', 700 - i * 90, 0.11, 0.8); tone(170 - i * 22, 80, 0.1, 'sine', 0.08, d); }); }],
    hdgprick: [400, () => { [0, 0.03, 0.06, 0.1, 0.14].forEach((d, i) => { hiss(d, 0.04, 'highpass', 2600 + i * 300, 0.1); tone(900 + i * 130, 380, 0.05, 'square', 0.016, d); }); tone(120, 46, 0.24, 'sine', 0.13); hiss(0, 0.2, 'lowpass', 1000, 0.09); [[659, 0.2], [831, 0.27], [988, 0.34], [1319, 0.41]].forEach(([f, d]) => tone(f, f, 0.24, 'triangle', 0.026, d)); }],
    hdgbare:  [400, () => { hiss(0, 0.1, 'highpass', 2400, 0.06); tone(200, 90, 0.14, 'sine', 0.07); [[440, 0.14], [392, 0.24]].forEach(([f, d]) => tone(f, f, 0.14, 'triangle', 0.022, d)); }],
    hdgouch:  [500, () => { [0, 0.03, 0.06, 0.1].forEach((d, i) => hiss(d, 0.05, 'highpass', 2200 + i * 260, 0.13)); tone(150, 48, 0.32, 'sine', 0.16); hiss(0, 0.3, 'lowpass', 800, 0.12); [[330, 0.12], [294, 0.22], [220, 0.34]].forEach(([f, d]) => tone(f, f * 0.94, 0.18, 'sawtooth', 0.02, d)); }],
    hdgwilt:  [500, () => { hiss(0, 0.7, 'bandpass', 1500, 0.05, 0.7); [0.05, 0.2, 0.33, 0.5].forEach((d, i) => { hiss(d, 0.05, 'highpass', 3000 - i * 300, 0.045); tone(210 - i * 28, 140 - i * 20, 0.07, 'triangle', 0.02, d); }); }],
    hdgtear:  [120, () => { hiss(0, 0.16, 'bandpass', 1250, 0.13, 0.7); hiss(0.03, 0.05, 'highpass', 2700, 0.1); tone(130, 60, 0.14, 'sine', 0.1); tone(420, 190, 0.07, 'sawtooth', 0.02, 0.02); }],
    // «Займи пенёк»: «come and play!», out of the ground with a pop; the handle turns, off it goes; the tune of a barrel organ, two reeds and a wheeze; it turns back; the same notes out of tune; the music breaks off, with a squeak; a foe plumps down; he sits: a slap on the wood and a flourish; he has
    // won them all: a fanfare; too soon: a hoof on his shin; the odd one out: a horn lets its air go, and how they laugh; and off they come
    pnkcall:  [600, () => { [[392, 0], [523, 0.1], [659, 0.2], [784, 0.3], [659, 0.42], [784, 0.52]].forEach(([f, d]) => { tone(f, f, 0.12, 'square', 0.02, d); tone(f / 2, f / 2, 0.1, 'triangle', 0.03, d); }); [0.05, 0.16, 0.27].forEach((d, i) => { tone(150 + i * 50, 420 + i * 90, 0.09, 'sine', 0.1, d); hiss(d, 0.05, 'lowpass', 900, 0.08, 0.8); }); }],
    pnkform:  [300, () => { [0, 0.11].forEach((d, i) => { tone(170 + i * 60, 460 + i * 90, 0.09, 'sine', 0.1, d); hiss(d, 0.05, 'lowpass', 900, 0.08, 0.8); }); [[659, 0.16], [784, 0.24]].forEach(([f, d]) => tone(f, f, 0.1, 'square', 0.018, d)); }],
    pnkplay:  [300, () => { [0, 0.07, 0.14].forEach((d, i) => { hiss(d, 0.04, 'bandpass', 1500 + i * 300, 0.05, 2.5); tone(900 + i * 120, 700 + i * 120, 0.03, 'square', 0.01, d); }); tone(262, 523, 0.18, 'square', 0.02, 0.06); }],
    pnkturn:  [300, () => { tone(880, 440, 0.12, 'square', 0.018); tone(440, 880, 0.14, 'square', 0.018, 0.12); hiss(0, 0.1, 'bandpass', 2200, 0.05, 2); hiss(0.13, 0.1, 'bandpass', 1400, 0.05, 2); }],
    pnknote0: [60, () => { tone(523, 523, 0.17, 'square', 0.018); tone(1046, 1046, 0.15, 'triangle', 0.018, 0.005); tone(261.5, 261.5, 0.12, 'triangle', 0.03); hiss(0, 0.05, 'bandpass', 2400, 0.012, 1.5); }],
    pnknote1: [60, () => { tone(587, 587, 0.17, 'square', 0.018); tone(1174, 1174, 0.15, 'triangle', 0.018, 0.005); tone(293.5, 293.5, 0.12, 'triangle', 0.03); hiss(0, 0.05, 'bandpass', 2400, 0.012, 1.5); }],
    pnknote2: [60, () => { tone(659, 659, 0.17, 'square', 0.018); tone(1318, 1318, 0.15, 'triangle', 0.018, 0.005); tone(329.5, 329.5, 0.12, 'triangle', 0.03); hiss(0, 0.05, 'bandpass', 2400, 0.012, 1.5); }],
    pnknote3: [60, () => { tone(698, 698, 0.17, 'square', 0.018); tone(1396, 1396, 0.15, 'triangle', 0.018, 0.005); tone(349, 349, 0.12, 'triangle', 0.03); hiss(0, 0.05, 'bandpass', 2400, 0.012, 1.5); }],
    pnknote4: [60, () => { tone(784, 784, 0.17, 'square', 0.018); tone(1568, 1568, 0.15, 'triangle', 0.018, 0.005); tone(392, 392, 0.12, 'triangle', 0.03); hiss(0, 0.05, 'bandpass', 2400, 0.012, 1.5); }],
    pnknote5: [60, () => { tone(880, 880, 0.17, 'square', 0.018); tone(1760, 1760, 0.15, 'triangle', 0.018, 0.005); tone(440, 440, 0.12, 'triangle', 0.03); hiss(0, 0.05, 'bandpass', 2400, 0.012, 1.5); }],
    pnksour0: [60, () => { tone(492, 450, 0.19, 'square', 0.022); tone(539, 507, 0.17, 'sawtooth', 0.012, 0.01); hiss(0, 0.08, 'bandpass', 1600, 0.03, 2); }],
    pnksour1: [60, () => { tone(552, 505, 0.19, 'square', 0.022); tone(605, 569, 0.17, 'sawtooth', 0.012, 0.01); hiss(0, 0.08, 'bandpass', 1600, 0.03, 2); }],
    pnksour2: [60, () => { tone(619, 567, 0.19, 'square', 0.022); tone(679, 639, 0.17, 'sawtooth', 0.012, 0.01); hiss(0, 0.08, 'bandpass', 1600, 0.03, 2); }],
    pnksour3: [60, () => { tone(656, 600, 0.19, 'square', 0.022); tone(719, 677, 0.17, 'sawtooth', 0.012, 0.01); hiss(0, 0.08, 'bandpass', 1600, 0.03, 2); }],
    pnksour4: [60, () => { tone(737, 674, 0.19, 'square', 0.022); tone(808, 760, 0.17, 'sawtooth', 0.012, 0.01); hiss(0, 0.08, 'bandpass', 1600, 0.03, 2); }],
    pnksour5: [60, () => { tone(827, 757, 0.19, 'square', 0.022); tone(906, 854, 0.17, 'sawtooth', 0.012, 0.01); hiss(0, 0.08, 'bandpass', 1600, 0.03, 2); }],
    pnkstop:  [400, () => { tone(1400, 260, 0.16, 'sawtooth', 0.035); hiss(0, 0.14, 'bandpass', 2800, 0.1, 1.5); tone(1175, 1175, 0.1, 'triangle', 0.06, 0.16); tone(1568, 1568, 0.18, 'triangle', 0.06, 0.25); }],
    pnksat:   [70, () => { hiss(0, 0.05, 'lowpass', 1100, 0.12, 0.8); tone(220, 130, 0.08, 'sine', 0.1); }],
    pnksit0:  [300, () => { hiss(0, 0.07, 'lowpass', 1300, 0.2, 0.8); tone(190, 90, 0.14, 'sine', 0.18); hiss(0.04, 0.35, 'bandpass', 1900, 0.05, 0.8); [[523, 0.06], [659, 0.14], [784, 0.22]].forEach(([f, d]) => { tone(f, f, 0.14, 'square', 0.024, d); tone(f / 2, f / 2, 0.12, 'triangle', 0.04, d); }); }],
    pnksit1:  [300, () => { hiss(0, 0.07, 'lowpass', 1300, 0.2, 0.8); tone(190, 90, 0.14, 'sine', 0.18); hiss(0.04, 0.35, 'bandpass', 1900, 0.05, 0.8); [[587, 0.06], [784, 0.14], [880, 0.22], [1175, 0.3]].forEach(([f, d]) => { tone(f, f, 0.14, 'square', 0.024, d); tone(f / 2, f / 2, 0.12, 'triangle', 0.04, d); }); }],
    pnkking:  [700, () => { hiss(0, 0.08, 'lowpass', 1300, 0.22, 0.8); tone(150, 60, 0.3, 'sine', 0.2); hiss(0.05, 0.5, 'bandpass', 2400, 0.05, 0.8); [[523, 0.06], [523, 0.16], [523, 0.24], [698, 0.32], [659, 0.46], [698, 0.56], [880, 0.66]].forEach(([f, d]) => { tone(f, f, 0.16, 'square', 0.028, d); tone(f * 1.5, f * 1.5, 0.14, 'triangle', 0.02, d); tone(f / 2, f / 2, 0.14, 'triangle', 0.04, d); }); }],
    pnkearly: [200, () => { tone(260, 110, 0.1, 'square', 0.05); hiss(0, 0.06, 'lowpass', 1500, 0.2, 0.8); tone(740, 620, 0.09, 'sawtooth', 0.025, 0.08); tone(620, 480, 0.12, 'sawtooth', 0.025, 0.17); }],
    pnklose:  [600, () => { [[392, 0], [370, 0.18], [349, 0.36]].forEach(([f, d]) => { tone(f, f * 0.97, 0.17, 'sawtooth', 0.03, d); tone(f / 2, f / 2, 0.16, 'triangle', 0.04, d); }); tone(330, 165, 0.5, 'sawtooth', 0.035, 0.54); [0.3, 0.42, 0.54, 0.66, 0.78, 0.9, 1.02].forEach((d, i) => { tone(360 + i % 3 * 60, 270 + i % 3 * 40, 0.07, 'square', 0.022, d); hiss(d, 0.05, 'bandpass', 1300 + i % 3 * 300, 0.06, 1.5); }); }],
    pnkrage:  [400, () => { tone(110, 190, 0.3, 'sawtooth', 0.05); tone(82, 130, 0.35, 'square', 0.03); hiss(0, 0.35, 'lowpass', 800, 0.14, 0.7); }],
    // «Холодно — горячо»: the stone rings, flies up and down it goes; «look for it!»; as he walks, a tick, the quicker and the higher the warmer; warmer, step by step, in the end with a crackle; colder, glassy, lower and lower, in the end the wind; a foe burns its
    // heel; here it is, the heat rolls out; too late: ice
    wrmhide:  [600, () => { [[880, 0], [1109, 0.12], [1319, 0.24], [1109, 0.36], [1319, 0.48]].forEach(([f, d]) => { tone(f, f, 0.16, 'sine', 0.035, d); tone(f * 2, f * 2, 0.1, 'triangle', 0.012, d); }); tone(700, 1900, 0.3, 'sine', 0.03, 0.55); tone(1900, 260, 0.28, 'sine', 0.04, 0.86); hiss(0.86, 0.28, 'bandpass', 1800, 0.03, 1); tone(140, 60, 0.18, 'sine', 0.14, 1.14); hiss(1.14, 0.16, 'lowpass', 700, 0.1, 0.8); }],
    wrmgo:    [500, () => { [[659, 0], [988, 0.11]].forEach(([f, d]) => { tone(f, f, 0.2, 'triangle', 0.05, d); tone(f * 2, f * 2, 0.14, 'sine', 0.014, d); }); }],
    wrmtick0: [60, () => { tone(330, 264, 0.045, 'sine', 0.05); hiss(0, 0.02, 'bandpass', 990, 0.03, 2); }],
    wrmtick1: [60, () => { tone(440, 352, 0.045, 'sine', 0.05); hiss(0, 0.02, 'bandpass', 1320, 0.03, 2); }],
    wrmtick2: [60, () => { tone(587, 470, 0.045, 'sine', 0.05); hiss(0, 0.02, 'bandpass', 1761, 0.03, 2); }],
    wrmtick3: [60, () => { tone(784, 627, 0.045, 'sine', 0.055); hiss(0, 0.02, 'bandpass', 2352, 0.03, 2); }],
    wrmtick4: [60, () => { tone(1047, 838, 0.045, 'sine', 0.06); hiss(0, 0.02, 'bandpass', 3141, 0.03, 2); }],
    wrmup1:   [200, () => { tone(440, 440, 0.12, 'triangle', 0.045); tone(554, 554, 0.2, 'triangle', 0.05, 0.09); tone(1108, 1108, 0.12, 'sine', 0.012, 0.09); }],
    wrmup2:   [200, () => { tone(494, 494, 0.12, 'triangle', 0.045); tone(622, 622, 0.2, 'triangle', 0.05, 0.09); tone(1244, 1244, 0.12, 'sine', 0.012, 0.09); }],
    wrmup3:   [200, () => { tone(587, 587, 0.12, 'triangle', 0.045); tone(740, 740, 0.2, 'triangle', 0.05, 0.09); tone(1480, 1480, 0.12, 'sine', 0.012, 0.09); [0.1, 0.17, 0.22, 0.3].forEach((d, i) => hiss(d, 0.03, 'bandpass', 2600 + i * 500, 0.06, 2)); }],
    wrmup4:   [200, () => { tone(740, 740, 0.12, 'triangle', 0.045); tone(988, 988, 0.2, 'triangle', 0.05, 0.09); tone(1976, 1976, 0.12, 'sine', 0.012, 0.09); tone(1319, 1319, 0.22, 'triangle', 0.04, 0.18); [0.06, 0.12, 0.2, 0.25, 0.33, 0.38].forEach((d, i) => hiss(d, 0.035, 'bandpass', 2200 + i * 420, 0.08, 2)); hiss(0, 0.4, 'lowpass', 900, 0.05, 0.7); }],
    wrmdn0:   [200, () => { tone(392, 392, 0.14, 'sine', 0.04); tone(262, 262, 0.24, 'sine', 0.045, 0.1); tone(524, 524, 0.16, 'sine', 0.012, 0.1); hiss(0, 0.7, 'bandpass', 900, 0.06, 1.4); hiss(0.25, 0.6, 'bandpass', 1500, 0.035, 2); tone(131, 110, 0.5, 'sine', 0.06, 0.1); }],
    wrmdn1:   [200, () => { tone(660, 660, 0.14, 'sine', 0.04); tone(524, 524, 0.24, 'sine', 0.045, 0.1); tone(1048, 1048, 0.16, 'sine', 0.012, 0.1); }],
    wrmdn2:   [200, () => { tone(880, 880, 0.14, 'sine', 0.04); tone(698, 698, 0.24, 'sine', 0.045, 0.1); tone(1396, 1396, 0.16, 'sine', 0.012, 0.1); }],
    wrmdn3:   [200, () => { tone(1046, 1046, 0.14, 'sine', 0.04); tone(880, 880, 0.24, 'sine', 0.045, 0.1); tone(1760, 1760, 0.16, 'sine', 0.012, 0.1); }],
    wrmhop:   [90, () => { hiss(0, 0.16, 'highpass', 3200, 0.05, 0.8); tone(520, 1180, 0.11, 'square', 0.02, 0.02); tone(1180, 760, 0.1, 'square', 0.016, 0.13); }],
    wrmfind:  [500, () => { hiss(0, 0.6, 'lowpass', 1400, 0.18, 0.6); tone(120, 40, 0.45, 'sine', 0.18); hiss(0.08, 0.7, 'bandpass', 2600, 0.05, 0.8); [[523, 0.06], [659, 0.15], [784, 0.24], [1047, 0.33], [1319, 0.45], [1568, 0.57]].forEach(([f, d]) => { tone(f, f, 0.24, 'triangle', 0.05, d); tone(f / 2, f / 2, 0.2, 'sine', 0.03, d); }); }],
    wrmfreeze: [500, () => { [0, 0.05, 0.09, 0.16, 0.2].forEach((d, i) => { hiss(d, 0.06, 'highpass', 2400 + i * 500, 0.11, 1.2); tone(1900 - i * 210, 900 - i * 90, 0.05, 'square', 0.014, d); }); hiss(0.2, 0.8, 'bandpass', 800, 0.07, 1.2); [[784, 0.18], [622, 0.32], [523, 0.46], [392, 0.6]].forEach(([f, d]) => { tone(f, f, 0.26, 'sine', 0.045, d); tone(f * 2, f * 2, 0.16, 'sine', 0.012, d); }); tone(98, 62, 0.6, 'sine', 0.12, 0.2); }],
    // «Кто кого перетянет»: a rope whistles down and slaps the mud; off they go; «и-и-и», up and up; «раз!», lower and heavier each time; at nothing, and down they sit; up again; over the line; one after another
    // into the mud; the wave, and a fanfare; he is in it, and they laugh; the rope is gone
    kntcall:  [600, () => { tone(1400, 420, 0.32, 'sine', 0.03); hiss(0, 0.32, 'bandpass', 2400, 0.03, 1.2); hiss(0.33, 0.12, 'lowpass', 700, 0.16, 0.8); tone(150, 70, 0.14, 'sine', 0.12, 0.33); [[392, 0.5], [392, 0.62], [523, 0.74]].forEach(([f, d]) => tone(f, f, 0.1, 'triangle', 0.04, d)); }],
    kntgo:    [400, () => { hiss(0, 0.12, 'bandpass', 420, 0.09, 1.6); tone(210, 260, 0.14, 'sawtooth', 0.02); [[523, 0], [659, 0.08]].forEach(([f, d]) => tone(f, f, 0.12, 'triangle', 0.035, d)); }],
    kntcue:   [400, () => { [330, 392, 494].forEach((f, i) => { tone(f, f * 1.12, 0.15, 'square', 0.017, i * 0.18); tone(f * 0.5, f * 0.56, 0.15, 'sawtooth', 0.024, i * 0.18); hiss(i * 0.18, 0.1, 'bandpass', 900 + i * 260, 0.03, 2); }); }],
    kntheave0: [300, () => { tone(196, 92, 0.3, 'sawtooth', 0.050); tone(98, 46, 0.32, 'sine', 0.130); hiss(0, 0.26, 'bandpass', 620, 0.090, 0.8); hiss(0.05, 0.3, 'lowpass', 500, 0.06, 0.8); }],
    kntheave1: [300, () => { tone(182, 84, 0.3, 'sawtooth', 0.056); tone(91, 43, 0.32, 'sine', 0.142); hiss(0, 0.26, 'bandpass', 560, 0.102, 0.8); hiss(0.05, 0.3, 'lowpass', 500, 0.06, 0.8); }],
    kntheave2: [300, () => { tone(168, 76, 0.3, 'sawtooth', 0.062); tone(84, 40, 0.32, 'sine', 0.154); hiss(0, 0.26, 'bandpass', 500, 0.114, 0.8); hiss(0.05, 0.3, 'lowpass', 500, 0.06, 0.8); }],
    kntheave3: [300, () => { tone(154, 68, 0.3, 'sawtooth', 0.068); tone(77, 37, 0.32, 'sine', 0.166); hiss(0, 0.26, 'bandpass', 440, 0.126, 0.8); hiss(0.05, 0.3, 'lowpass', 500, 0.06, 0.8); }],
    kntsit:   [400, () => { tone(880, 250, 0.26, 'sine', 0.05); tone(886, 254, 0.26, 'triangle', 0.02); [0.22, 0.29, 0.36, 0.42].forEach((d, i) => { tone(150 - i * 12, 60, 0.12, 'sine', 0.12, d); hiss(d, 0.07, 'lowpass', 800, 0.06, 0.8); }); [[784, 0.3], [988, 0.38]].forEach(([f, d]) => tone(f, f, 0.14, 'triangle', 0.032, d)); }],
    kntup:    [400, () => { [[196, 0], [220, 0.1]].forEach(([f, d]) => tone(f, f * 1.2, 0.09, 'sawtooth', 0.022, d)); hiss(0, 0.16, 'bandpass', 700, 0.035, 1); }],
    kntwin:   [500, () => { tone(260, 1040, 0.3, 'triangle', 0.045); hiss(0, 0.3, 'bandpass', 1300, 0.06, 0.8); [0, 0.07, 0.14].forEach((d, i) => tone(620 + i * 90, 420, 0.08, 'square', 0.014, d)); }],
    kntplop0: [50, () => { tone(170, 320, 0.07, 'sine', 0.12); hiss(0, 0.13, 'lowpass', 900, 0.13, 0.7); tone(120, 58, 0.12, 'sine', 0.09, 0.05); }],
    kntplop1: [50, () => { tone(196, 370, 0.07, 'sine', 0.12); hiss(0, 0.13, 'lowpass', 1060, 0.13, 0.7); tone(132, 58, 0.12, 'sine', 0.09, 0.05); }],
    kntplop2: [50, () => { tone(222, 420, 0.07, 'sine', 0.12); hiss(0, 0.13, 'lowpass', 1220, 0.13, 0.7); tone(144, 58, 0.12, 'sine', 0.09, 0.05); }],
    kntplop3: [50, () => { tone(248, 470, 0.07, 'sine', 0.12); hiss(0, 0.13, 'lowpass', 1380, 0.13, 0.7); tone(156, 58, 0.12, 'sine', 0.09, 0.05); }],
    kntwave:  [500, () => { hiss(0, 0.5, 'lowpass', 1100, 0.17, 0.6); tone(110, 38, 0.42, 'sine', 0.17); hiss(0.1, 0.5, 'bandpass', 2200, 0.04, 0.8); [[523, 0.12], [659, 0.2], [784, 0.28], [1047, 0.36], [1319, 0.46]].forEach(([f, d]) => tone(f, f, 0.2, 'triangle', 0.04, d)); }],
    kntflop:  [500, () => { hiss(0, 0.3, 'lowpass', 900, 0.18, 0.7); tone(220, 60, 0.3, 'sine', 0.17); [0.12, 0.2, 0.27].forEach((d, i) => tone(180 + i * 40, 340 + i * 60, 0.06, 'sine', 0.07, d)); [[523, 0.36], [466, 0.48], [523, 0.6], [440, 0.72], [466, 0.84]].forEach(([f, d]) => tone(f, f * 0.84, 0.09, 'sawtooth', 0.018, d)); }],
    kntoff:   [400, () => { hiss(0, 0.18, 'bandpass', 1500, 0.04, 1); tone(420, 210, 0.14, 'triangle', 0.028); }],
    // «Цу-е-фа»: his fist swings, цу, е, фа; it is stone, scissors, paper; one that he beats is broken, higher each time; one that beats him has bitten; the time runs out; won; a finger is drawn back; it flicks the crowd; it flicks him
    cufone:   [200, () => { hiss(0, 0.08, 'bandpass', 700, 0.09, 1); tone(180, 120, 0.12, 'sine', 0.12); tone(392, 392, 0.14, 'triangle', 0.05, 0.01); }],
    cuftwo:   [200, () => { hiss(0, 0.08, 'bandpass', 800, 0.09, 1); tone(190, 126, 0.12, 'sine', 0.12); tone(440, 440, 0.14, 'triangle', 0.05, 0.01); }],
    cufthree: [200, () => { hiss(0, 0.08, 'bandpass', 900, 0.1, 1); tone(200, 132, 0.12, 'sine', 0.13); tone(494, 494, 0.16, 'triangle', 0.055, 0.01); }],
    cufshow0: [300, () => { tone(130, 52, 0.26, 'sine', 0.2); hiss(0, 0.14, 'lowpass', 900, 0.14); tone(260, 140, 0.07, 'square', 0.03); [[587, 0.05], [740, 0.11]].forEach(([f, d]) => tone(f, f, 0.26, 'triangle', 0.04, d)); }],
    cufshow1: [300, () => { [0, 0.12].forEach(d => { hiss(d, 0.04, 'highpass', 4200, 0.12); hiss(d + 0.05, 0.03, 'highpass', 5600, 0.1); tone(2400, 1700, 0.05, 'square', 0.012, d + 0.04); }); [[587, 0.05], [740, 0.11]].forEach(([f, d]) => tone(f, f, 0.26, 'triangle', 0.04, d)); }],
    cufshow2: [300, () => { [0, 0.06, 0.13].forEach((d, i) => hiss(d, 0.1, 'bandpass', 2600 + i * 500, 0.075, 0.7)); [[587, 0.05], [740, 0.11]].forEach(([f, d]) => tone(f, f, 0.26, 'triangle', 0.04, d)); }],
    cufbreak0: [40, () => { hiss(0, 0.06, 'highpass', 1800, 0.08); tone(200, 90, 0.09, 'sine', 0.1); tone(523, 523, 0.16, 'triangle', 0.05, 0.02); tone(1046, 1046, 0.1, 'sine', 0.018, 0.05); }],
    cufbreak1: [40, () => { hiss(0, 0.06, 'highpass', 1960, 0.08); tone(212, 90, 0.09, 'sine', 0.1); tone(587, 587, 0.16, 'triangle', 0.05, 0.02); tone(1174, 1174, 0.1, 'sine', 0.018, 0.05); }],
    cufbreak2: [40, () => { hiss(0, 0.06, 'highpass', 2120, 0.08); tone(224, 90, 0.09, 'sine', 0.1); tone(659, 659, 0.16, 'triangle', 0.05, 0.02); tone(1318, 1318, 0.1, 'sine', 0.018, 0.05); }],
    cufbreak3: [40, () => { hiss(0, 0.06, 'highpass', 2280, 0.08); tone(236, 90, 0.09, 'sine', 0.1); tone(784, 784, 0.16, 'triangle', 0.05, 0.02); tone(1568, 1568, 0.1, 'sine', 0.018, 0.05); }],
    cufbreak4: [40, () => { hiss(0, 0.06, 'highpass', 2440, 0.08); tone(248, 90, 0.09, 'sine', 0.1); tone(880, 880, 0.16, 'triangle', 0.05, 0.02); tone(1760, 1760, 0.1, 'sine', 0.018, 0.05); }],
    cufbreak5: [40, () => { hiss(0, 0.06, 'highpass', 2600, 0.08); tone(260, 90, 0.09, 'sine', 0.1); tone(1047, 1047, 0.16, 'triangle', 0.05, 0.02); tone(2094, 2094, 0.1, 'sine', 0.018, 0.05); }],
    cufbreak6: [40, () => { hiss(0, 0.06, 'highpass', 2760, 0.08); tone(272, 90, 0.09, 'sine', 0.1); tone(1175, 1175, 0.16, 'triangle', 0.05, 0.02); tone(2350, 2350, 0.1, 'sine', 0.018, 0.05); }],
    cufbreak7: [40, () => { hiss(0, 0.06, 'highpass', 2920, 0.08); tone(284, 90, 0.09, 'sine', 0.1); tone(1319, 1319, 0.16, 'triangle', 0.05, 0.02); tone(2638, 2638, 0.1, 'sine', 0.018, 0.05); }],
    cufminus: [250, () => { [[440, 0], [349, 0.09], [262, 0.18]].forEach(([f, d]) => tone(f, f * 0.94, 0.12, 'sawtooth', 0.024, d)); hiss(0, 0.08, 'highpass', 2400, 0.07); tone(150, 70, 0.14, 'sine', 0.09); }],
    cufwarn:  [900, () => { [0, 0.25, 0.5].forEach((d, i) => { tone(880 - i * 30, 860 - i * 30, 0.06, 'square', 0.02, d); hiss(d, 0.03, 'highpass', 3400, 0.05); tone(660, 650, 0.05, 'square', 0.014, d + 0.12); }); }],
    cufwin:   [500, () => { [[587, 0], [740, 0.08], [880, 0.16], [1175, 0.24]].forEach(([f, d]) => tone(f, f, 0.2, 'triangle', 0.045, d)); hiss(0.02, 0.4, 'bandpass', 520, 0.05, 1.2); tone(90, 210, 0.44, 'sawtooth', 0.02, 0.04); }],
    cufcock:  [500, () => { [0, 0.1, 0.2, 0.3].forEach((d, i) => { hiss(d, 0.05, 'bandpass', 600 + i * 160, 0.07, 1.4); tone(100 + i * 24, 120 + i * 30, 0.09, 'sawtooth', 0.026, d); }); [[330, 0.02], [311, 0.18]].forEach(([f, d]) => tone(f, f, 0.16, 'triangle', 0.03, d)); }],
    cufflick: [300, () => { hiss(0, 0.05, 'highpass', 3000, 0.16); tone(420, 60, 0.2, 'sine', 0.2); hiss(0.02, 0.42, 'bandpass', 760, 0.17, 0.6); tone(96, 38, 0.44, 'sine', 0.2, 0.03); [0.1, 0.17, 0.25].forEach((d, i) => tone(300 - i * 40, 120, 0.08, 'square', 0.018, d)); }],
    cufouch:  [400, () => { tone(620, 210, 0.12, 'square', 0.04); tone(170, 60, 0.26, 'sine', 0.19); hiss(0, 0.08, 'bandpass', 1500, 0.13, 1); [0.2, 0.32, 0.44, 0.56].forEach((d, i) => tone(1568 + i % 2 * 300, 1760 + i % 2 * 300, 0.08, 'sine', 0.026, d)); }],
    // «Чехарда»: a whistle, and they run into a row; hands clapped on knees; four leaps, each boing higher than the last; one comes down; one comes down on
    // him, and they laugh; near him, no turning any more: a rising call; they look round, and the slide whistle falls; the heap comes down; out of breath, or up again
    vltcall:  [600, () => { [[1568, 0], [1568, 0.13], [2093, 0.26]].forEach(([f, d]) => tone(f, f * 1.04, d > 0.2 ? 0.22 : 0.08, 'square', 0.014, d)); for (let i = 0; i < 6; i++) tone(130, 90, 0.05, 'sine', 0.05, 0.35 + i * 0.09); }],
    vltset:   [400, () => { hiss(0, 0.05, 'bandpass', 1300, 0.07, 1.2); hiss(0.12, 0.05, 'bandpass', 1500, 0.07, 1.2); tone(392, 392, 0.1, 'triangle', 0.035); tone(523, 523, 0.14, 'triangle', 0.035, 0.12); }],
    vlthop0:  [70, () => { tone(196, 392, 0.13, 'triangle', 0.05); tone(98, 150, 0.08, 'sine', 0.05); }],
    vlthop1:  [70, () => { tone(233, 466, 0.13, 'triangle', 0.05); tone(104, 158, 0.08, 'sine', 0.05); }],
    vlthop2:  [70, () => { tone(262, 523, 0.13, 'triangle', 0.05); tone(110, 166, 0.08, 'sine', 0.05); }],
    vlthop3:  [70, () => { tone(311, 622, 0.13, 'triangle', 0.05); tone(116, 174, 0.08, 'sine', 0.05); }],
    vltlock:  [400, () => { [[784, 0], [988, 0.08], [1319, 0.16]].forEach(([f, d]) => tone(f, f * 1.06, 0.09, 'square', 0.022, d)); hiss(0, 0.22, 'bandpass', 2200, 0.02, 1.2); }],
    vltland:  [60, () => { tone(120, 62, 0.07, 'sine', 0.07); hiss(0, 0.05, 'lowpass', 700, 0.025, 0.9); }],
    vltouch:  [400, () => { hiss(0, 0.07, 'bandpass', 1900, 0.12, 0.9); tone(150, 60, 0.16, 'sine', 0.13); [[523, 0.16], [494, 0.28], [523, 0.4], [440, 0.52]].forEach(([f, d]) => tone(f, f * 0.84, 0.09, 'sawtooth', 0.018, d)); }],
    vltmiss:  [500, () => { tone(1320, 280, 0.5, 'sine', 0.045); tone(1326, 284, 0.5, 'triangle', 0.018); }],
    vltheap:  [500, () => { tone(130, 38, 0.34, 'sine', 0.15); hiss(0, 0.18, 'lowpass', 900, 0.12, 0.8); hiss(0.06, 0.4, 'highpass', 2400, 0.025); [[523, 0.14], [659, 0.21], [784, 0.28], [1047, 0.35]].forEach(([f, d]) => tone(f, f, 0.18, 'triangle', 0.028, d)); }],
    vltoff:   [400, () => { [[330, 0], [294, 0.1], [247, 0.2]].forEach(([f, d]) => tone(f, f * 1.1, 0.09, 'triangle', 0.022, d)); hiss(0, 0.2, 'bandpass', 900, 0.018, 0.8); }],
    // «Горячая картошка»: it whistles in; it lands in his hands, a sizzle and an «ой»; back in them, lower and crosser; from hand to hand; its time
    // ticks out; he hands it over; a foe throws it at him; it thuds on the ground beside him; from foe to foe; it bursts among them, with a bright chord
    // for him; it bursts in his hands; a piece eaten
    spdfly:   [500, () => { tone(1500, 520, 1.0, 'sine', 0.022); hiss(0, 1.0, 'bandpass', 1700, 0.012, 1.2); }],
    spdcatch: [300, () => { tone(210, 120, 0.1, 'sine', 0.09); hiss(0, 0.5, 'highpass', 3600, 0.03); [[740, 0.08], [988, 0.2]].forEach(([f, d]) => tone(f, f * 1.12, 0.1, 'triangle', 0.035, d)); }],
    spdagain: [300, () => { tone(190, 100, 0.12, 'sine', 0.1); hiss(0, 0.5, 'highpass', 3200, 0.035); [[622, 0.08], [466, 0.2]].forEach(([f, d]) => tone(f, f * 0.9, 0.13, 'triangle', 0.04, d)); }],
    spdjug0:  [120, () => { tone(320, 210, 0.06, 'sine', 0.04); hiss(0.01, 0.09, 'highpass', 4200, 0.009); }],
    spdjug1:  [120, () => { tone(360, 236, 0.06, 'sine', 0.04); hiss(0.01, 0.09, 'highpass', 4600, 0.009); }],
    spdjug2:  [120, () => { tone(400, 262, 0.06, 'sine', 0.04); hiss(0.01, 0.09, 'highpass', 5000, 0.009); }],
    spdtick:  [80, () => { tone(1240, 1180, 0.045, 'square', 0.016); hiss(0, 0.05, 'highpass', 5200, 0.012); }],
    spdgive:  [250, () => { tone(300, 760, 0.16, 'triangle', 0.045); tone(988, 988, 0.12, 'sine', 0.022, 0.1); hiss(0, 0.12, 'bandpass', 1500, 0.025, 0.8); }],
    spdback:  [250, () => { tone(760, 300, 0.4, 'sawtooth', 0.016); tone(500, 760, 0.12, 'triangle', 0.03); hiss(0, 0.3, 'bandpass', 1100, 0.025, 0.8); }],
    spdmiss:  [250, () => { tone(150, 66, 0.12, 'sine', 0.09); hiss(0, 0.1, 'lowpass', 700, 0.04, 0.9); [[784, 0.1], [1047, 0.18]].forEach(([f, d]) => tone(f, f, 0.1, 'sine', 0.02, d)); }],
    spdhop0:  [140, () => { tone(420, 620, 0.09, 'triangle', 0.024); hiss(0.05, 0.06, 'highpass', 3800, 0.01); }],
    spdhop1:  [140, () => { tone(470, 700, 0.09, 'triangle', 0.024); hiss(0.05, 0.06, 'highpass', 4100, 0.01); }],
    spdhop2:  [140, () => { tone(520, 780, 0.09, 'triangle', 0.024); hiss(0.05, 0.06, 'highpass', 4400, 0.01); }],
    spdboom:  [400, () => { tone(140, 40, 0.34, 'sine', 0.15); hiss(0, 0.16, 'lowpass', 1200, 0.12, 0.8); hiss(0.1, 0.7, 'highpass', 2800, 0.035); [[784, 0.16], [988, 0.22], [1319, 0.28]].forEach(([f, d]) => tone(f, f, 0.22, 'triangle', 0.026, d)); }],
    spdouch:  [400, () => { tone(120, 34, 0.42, 'sine', 0.17); hiss(0, 0.2, 'lowpass', 1000, 0.14, 0.8); hiss(0.1, 0.7, 'highpass', 2600, 0.035); [[466, 0.14], [349, 0.28]].forEach(([f, d]) => tone(f, f * 0.94, 0.22, 'sawtooth', 0.018, d)); }],
    spdeat:   [120, () => { hiss(0, 0.05, 'bandpass', 1900, 0.03, 1.2); hiss(0.08, 0.05, 'bandpass', 1500, 0.025, 1.2); [[659, 0.04], [880, 0.12]].forEach(([f, d]) => tone(f, f, 0.12, 'sine', 0.026, d)); }],
    // «Пропасть за спиной»: the first time the ground gives, a long crack and a rumble; then a soft patter of stones behind him; a foe slips in;
    // he falls: a drop and a thud; he leaps out; he lands; the crystals come up again; a dash carries him over
    chmfirst: [900, () => { hiss(0, 0.09, 'highpass', 2600, 0.07); hiss(0.1, 0.07, 'highpass', 1900, 0.06); hiss(0.18, 0.9, 'lowpass', 260, 0.12, 0.8); tone(96, 38, 0.9, 'sine', 0.08, 0.16); tone(140, 52, 0.3, 'sawtooth', 0.016, 0.05); }],
    chmopen0: [300, () => { hiss(0, 0.2, 'lowpass', 420, 0.032, 0.8); tone(120, 62, 0.16, 'sine', 0.02); hiss(0.1, 0.05, 'bandpass', 1500, 0.01, 1.4); }],
    chmopen1: [300, () => { hiss(0, 0.22, 'lowpass', 360, 0.034, 0.8); tone(106, 54, 0.18, 'sine', 0.02); hiss(0.14, 0.05, 'bandpass', 1250, 0.01, 1.4); }],
    chmopen2: [300, () => { hiss(0, 0.18, 'lowpass', 500, 0.03, 0.8); tone(134, 70, 0.15, 'sine', 0.02); hiss(0.07, 0.05, 'bandpass', 1800, 0.009, 1.4); }],
    chmdunk0: [140, () => { tone(430, 150, 0.13, 'triangle', 0.018); tone(92, 50, 0.1, 'sine', 0.035, 0.1); hiss(0.1, 0.06, 'lowpass', 600, 0.025, 1); }],
    chmdunk1: [140, () => { tone(370, 130, 0.14, 'triangle', 0.018); tone(84, 46, 0.1, 'sine', 0.035, 0.11); hiss(0.11, 0.06, 'lowpass', 520, 0.025, 1); }],
    chmdunk2: [140, () => { tone(490, 170, 0.12, 'triangle', 0.018); tone(100, 54, 0.1, 'sine', 0.035, 0.09); hiss(0.09, 0.06, 'lowpass', 680, 0.025, 1); }],
    chmfall:  [300, () => { tone(620, 90, 0.26, 'triangle', 0.05); hiss(0, 0.22, 'bandpass', 900, 0.05, 0.8); tone(110, 40, 0.24, 'sine', 0.14, 0.2); hiss(0.2, 0.16, 'lowpass', 700, 0.09, 0.9); }],
    chmup:    [300, () => { tone(180, 560, 0.2, 'triangle', 0.045); hiss(0, 0.18, 'bandpass', 1500, 0.035, 0.8); }],
    chmland:  [300, () => { tone(130, 52, 0.14, 'sine', 0.09); hiss(0, 0.1, 'lowpass', 800, 0.05, 0.9); }],
    chmgems:  [160, () => { hiss(0, 0.08, 'lowpass', 700, 0.02, 1); [[988, 0.05], [1319, 0.1], [1760, 0.15]].forEach(([f, d]) => tone(f, f, 0.12, 'sine', 0.013, d)); }],
    chmleap:  [300, () => { hiss(0, 0.2, 'bandpass', 1300, 0.04, 0.7); tone(520, 880, 0.14, 'triangle', 0.03); tone(1175, 1175, 0.18, 'sine', 0.016, 0.12); }],
    // «Горе верёвочкой»: a thin whine as it takes hold of the rope, the rope creaks, up on his neck with a thump and a sob; the ring he runs rings up step by step;
    // it is whirled off (from arm's length: with a howl), the rope smacks, it flops down
    grfhaul:  [600, () => { tone(392, 330, 0.3, 'triangle', 0.016); tone(330, 262, 0.4, 'triangle', 0.014, 0.28); }],
    grfpull:  [250, () => { tone(150, 210, 0.09, 'sawtooth', 0.008); tone(190, 140, 0.08, 'sawtooth', 0.007, 0.1); hiss(0, 0.16, 'bandpass', 900, 0.008, 2); }],
    grfup:    [600, () => { tone(120, 60, 0.14, 'sine', 0.09); [0.12, 0.34, 0.56].forEach((d, i) => tone(440 - i * 40, 300 - i * 30, 0.17, 'triangle', 0.02, d)); hiss(0.1, 0.4, 'highpass', 3000, 0.006); }],
    grfturn1: [90, () => tone(523, 540, 0.08, 'triangle', 0.02)],
    grfturn2: [90, () => tone(659, 680, 0.08, 'triangle', 0.022)],
    grfturn3: [90, () => tone(784, 810, 0.09, 'triangle', 0.024)],
    grfspin0: [400, () => { [0, 0.22, 0.44, 0.66].forEach((d, i) => { hiss(d, 0.2, 'bandpass', 700 + i * 60, 0.03, 1.2); tone(300 + i * 20, 420 + i * 20, 0.2, 'triangle', 0.012, d); }); }],
    grfspin1: [400, () => { [0, 0.22, 0.44, 0.66].forEach((d, i) => { hiss(d, 0.2, 'bandpass', 900 + i * 80, 0.045, 1.2); tone(480 + i * 40, 760 + i * 40, 0.2, 'triangle', 0.02, d); }); tone(98, 196, 0.5, 'sawtooth', 0.014); }],
    grfhit0:  [60, () => { tone(260, 120, 0.07, 'square', 0.02); hiss(0, 0.05, 'bandpass', 1400, 0.035, 1); }],
    grfhit1:  [60, () => { tone(300, 140, 0.07, 'square', 0.02); hiss(0, 0.05, 'bandpass', 1600, 0.035, 1); }],
    grfhit2:  [60, () => { tone(230, 110, 0.07, 'square', 0.02); hiss(0, 0.05, 'bandpass', 1250, 0.035, 1); }],
    grfland:  [300, () => { tone(140, 60, 0.12, 'sine', 0.06); hiss(0, 0.12, 'lowpass', 700, 0.03); tone(520, 300, 0.24, 'triangle', 0.014, 0.1); }],
    aptspark0: [150, () => { [784, 1175].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.022, i * 0.06)); tone(2349, 2349, 0.16, 'sine', 0.008, 0.1); }],
    aptspark1: [150, () => { [988, 1480].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.022, i * 0.06)); tone(2960, 2960, 0.16, 'sine', 0.008, 0.1); }],
    aptspark2: [150, () => { [1175, 1760].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.022, i * 0.06)); tone(3520, 3520, 0.18, 'sine', 0.008, 0.1); }],
    aptready: [600, () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.42, 'sine', 0.014, 0.16 + i * 0.05)); }],
    apthome: [600, () => { tone(110, 44, 0.4, 'sine', 0.1); hiss(0, 0.4, 'lowpass', 1400, 0.05, 0.6); [392, 494, 587, 784, 1175].forEach((f, i) => tone(f, f, 0.7 - i * 0.06, 'triangle', 0.02, i * 0.025)); [1568, 1976, 2349].forEach((f, i) => tone(f, f, 0.3, 'sine', 0.007, 0.2 + i * 0.07)); }],
    apthalf: [600, () => { tone(110, 60, 0.25, 'sine', 0.05); [587, 494, 370].forEach((f, i) => tone(f, f * 0.96, 0.32, 'triangle', 0.018, i * 0.12)); }],
    aptbite: [200, () => { tone(1700, 420, 0.14, 'sawtooth', 0.016); hiss(0, 0.1, 'highpass', 3800, 0.03, 0.7); tone(200, 90, 0.16, 'square', 0.016); }],
    aptcold: [500, () => { hiss(0, 0.4, 'highpass', 5200, 0.02, 0.6); [1760, 1661].forEach((f, i) => tone(f, f * 0.94, 0.22, 'sine', 0.012, i * 0.09)); }],
    aptback: [600, () => { tone(1175, 392, 0.3, 'sine', 0.016); hiss(0, 0.25, 'bandpass', 900, 0.016, 0.8); }],
    oddroll: [600, () => { [0, 0.05, 0.11, 0.16, 0.23, 0.29].forEach((t, i) => { tone(1500 + (i * 613) % 900, 900, 0.025, 'triangle', 0.016, t); hiss(t, 0.02, 'bandpass', 2600 + (i * 370) % 900, 0.02, 2.2); }); [0.42, 0.6, 0.72, 0.8].forEach((t, i) => { tone(820 - i * 70, 420, 0.045, 'triangle', 0.03 - i * 0.004, t); hiss(t, 0.025, 'bandpass', 1500, 0.026 - i * 0.004, 1.6); }); }],   // «Чёт и нечет»: bones rattle in the fist, then bounce, lower and lower
    oddsun: [600, () => { [392, 494, 587].forEach((f, i) => { tone(f, f, 0.34, 'triangle', 0.02, i * 0.06); tone(f * 2, f * 2, 0.22, 'sine', 0.007, i * 0.06); }); hiss(0, 0.5, 'lowpass', 900, 0.014, 0.6); }],   // even: a warm chord, going up
    oddmoon: [600, () => { [880, 698, 523].forEach((f, i) => { tone(f, f * 0.997, 0.42, 'sine', 0.02, i * 0.08); tone(f * 2.76, f * 2.74, 0.16, 'sine', 0.005, i * 0.08); }); }],   // odd: three cool bells, going down
    oddpair: [600, () => { [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.22, 'square', 0.009, i * 0.07)); [880, 698, 523].forEach((f, i) => tone(f, f, 0.34, 'sine', 0.016, 0.34 + i * 0.07)); }],   // a double: the one, and the other after it
    oddbeat1: [200, () => { tone(196, 185, 0.12, 'triangle', 0.035); tone(784, 760, 0.06, 'sine', 0.012); }],   // the next beats
    oddbeat2: [200, () => { tone(262, 247, 0.12, 'triangle', 0.042); tone(1047, 1010, 0.07, 'sine', 0.016); tone(262, 247, 0.1, 'triangle', 0.03, 0.2); }],
    oddburn0: [400, () => { hiss(0, 0.5, 'lowpass', 1500, 0.09, 0.6); hiss(0.02, 0.28, 'bandpass', 480, 0.07, 0.8); tone(130, 46, 0.4, 'sawtooth', 0.03); tone(70, 36, 0.45, 'sine', 0.08); [0.12, 0.2, 0.27, 0.36, 0.44].forEach((t, i) => hiss(t, 0.02, 'highpass', 3200 + i * 300, 0.018, 0.8)); }],   // the suns flare: a roar and a crackle
    oddburn1: [400, () => { hiss(0, 0.5, 'bandpass', 1900, 0.07, 0.5); hiss(0.02, 0.3, 'highpass', 4200, 0.02, 0.7); tone(98, 52, 0.42, 'triangle', 0.05); tone(1320, 660, 0.4, 'sine', 0.014); tone(1980, 1040, 0.34, 'sine', 0.007, 0.04); }],   // the moons: colder, with a ring to it
    oddhit: [300, () => { hiss(0, 0.34, 'highpass', 2600, 0.035, 0.6); tone(340, 90, 0.2, 'sawtooth', 0.026); tone(180, 60, 0.16, 'square', 0.014, 0.03); }],   // his boots catch fire
    giantup: [2500, () => { tone(62, 88, 0.7, 'sawtooth', 0.05); tone(88, 52, 0.9, 'sawtooth', 0.045, 0.65); tone(124, 176, 0.7, 'triangle', 0.022); tone(176, 104, 0.9, 'triangle', 0.02, 0.65); hiss(0.1, 1.3, 'lowpass', 260, 0.05, 0.5); [0.3, 0.75, 1.1].forEach(t => tone(210, 120, 0.05, 'square', 0.01, t)); }],   // a groan deep under the ground as he stirs
    giantset: [900, () => { hiss(0, 0.32, 'lowpass', 520, 0.07, 0.6); [0, 0.06, 0.13].forEach((t, i) => tone(150 - i * 24, 60, 0.1, 'square', 0.016, t)); tone(70, 38, 0.36, 'sine', 0.07); }],   // the gully drops
    giantlean: [2500, () => { hiss(0, 1.6, 'lowpass', 340, 0.075, 0.5); tone(46, 70, 1.1, 'sawtooth', 0.035); tone(92, 140, 0.7, 'triangle', 0.02); [0.1, 0.26, 0.38, 0.55, 0.64, 0.82, 0.96].forEach((t, i) => tone(320 - i * 22, 150, 0.05, 'square', 0.009, t)); }],   // it all tips over
    giantroll: [450, () => { [0, 0.09, 0.17, 0.28, 0.36].forEach((t, i) => { tone(170 + (i * 37) % 90, 80, 0.07, 'triangle', 0.022, t); hiss(t, 0.05, 'bandpass', 700 + (i * 230) % 600, 0.012, 1.4); }); }],   // bodies tumbling
    giantbump: [400, () => { tone(150, 48, 0.2, 'sine', 0.08); hiss(0, 0.12, 'lowpass', 900, 0.05, 0.7); tone(520, 170, 0.3, 'triangle', 0.018, 0.05); }],   // he is bowled over
    giantthud: [2000, () => { tone(74, 26, 0.6, 'sine', 0.14); hiss(0, 0.5, 'lowpass', 300, 0.09, 0.5); tone(110, 40, 0.24, 'square', 0.02); [0.16, 0.24, 0.31, 0.42].forEach((t, i) => tone(230 - i * 30, 110, 0.05, 'triangle', 0.013, t)); }],   // he lies still again
    giantsnore: [2500, () => { hiss(0, 0.8, 'bandpass', 210, 0.05, 2.2); [0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.42, 0.49, 0.56].forEach((t, i) => tone(66 + i * 3, 58, 0.05, 'sawtooth', 0.02, t)); tone(420, 700, 0.6, 'sine', 0.007, 0.95); hiss(0.95, 0.6, 'bandpass', 900, 0.012, 1.4); }],   // a snore, and a whistle on the way out
    beltslip: [1000, () => { [0, 0.34, 0.68, 1.02, 1.3].forEach((t, i) => { tone(190 + i * 14, 150, 0.07, 'sawtooth', 0.01, t); tone(2093 + i * 90, 1980, 0.05, 'square', 0.005, t + 0.04); tone(3136, 3040, 0.05, 'triangle', 0.006, t + 0.08); }); hiss(1.3, 0.24, 'highpass', 2600, 0.016, 0.8); }],   // «Дырявый пояс»: the leather creaks, the buckle clinks, the strap tears
    beltfall: [600, () => { tone(320, 780, 0.1, 'triangle', 0.018); tone(760, 300, 0.34, 'sine', 0.014, 0.1); [0.1, 0.2, 0.3, 0.4].forEach(t => hiss(t, 0.06, 'bandpass', 1500, 0.014, 1.2)); }],   // it slips out and turns over in the air
    beltland: [500, () => { tone(120, 52, 0.18, 'sine', 0.06); puff(0.12, 0.024); [880, 1318, 1976, 2637].forEach((f, i) => tone(f, f * 0.985, 0.5 - i * 0.08, 'triangle', 0.013 - i * 0.002, 0.02)); [0.08, 0.16, 0.24].forEach(t => tone(1318, 1290, 0.05, 'square', 0.005, t)); }],   // sticks in the ground and quivers
    beltgape: [800, () => { [196, 233, 175, 262, 208].forEach((f, i) => { tone(f, f * 1.35, 0.13, 'triangle', 0.018, i * 0.08); tone(f * 2, f * 2.6, 0.1, 'sine', 0.007, i * 0.08 + 0.02); }); }],   // the foes come to look: a murmur of questions
    beltgrab: [500, () => { hiss(0, 0.26, 'bandpass', 1100, 0.04, 0.7); tone(180, 620, 0.16, 'sawtooth', 0.018); tone(92, 48, 0.26, 'sine', 0.06, 0.04); [659, 880, 1109, 1319].forEach((f, i) => tone(f, f, 0.26, 'triangle', 0.016, 0.06 + i * 0.05)); tone(2637, 2620, 0.4, 'sine', 0.007, 0.22); }],   // snatched up with a swing
    beltback: [700, () => { [0, 0.12, 0.24, 0.36, 0.48].forEach((t, i) => hiss(t, 0.08, 'bandpass', 900 + i * 220, 0.014, 1.2)); tone(260, 560, 0.56, 'sine', 0.014); }],   // nobody came: it whirls home
    beltin: [400, () => { tone(520, 260, 0.08, 'square', 0.012); tone(130, 80, 0.12, 'sine', 0.035); tone(1568, 1540, 0.12, 'triangle', 0.009, 0.05); }],   // back under the belt, the buckle shuts
    beltend: [600, () => { tone(880, 587, 0.22, 'triangle', 0.011); tone(587, 440, 0.26, 'sine', 0.01, 0.12); }],   // the rested arm has tired again
    stareopen: [2000, () => { tone(58, 66, 2.3, 'sine', 0.04, 0.05); tone(87, 99, 2.2, 'triangle', 0.012, 0.1); tone(220, 311, 2.1, 'sine', 0.005, 0.2); tone(120, 74, 0.16, 'sine', 0.05); tone(94, 60, 0.18, 'sine', 0.035, 0.17); }],   // «Око сумрака»: the lids part: a hum that rises for as long as they take, and the first beat of a heart
    starebeat: [300, () => { tone(132, 80, 0.16, 'sine', 0.055); tone(102, 64, 0.18, 'sine', 0.04, 0.17); tone(523, 554, 0.1, 'triangle', 0.007); }],   // the next beats
    starelook: [1000, () => { puff(0.25, 0.014); tone(1175, 1175, 1.5, 'sine', 0.007, 0.03); tone(1245, 1238, 1.5, 'sine', 0.006, 0.05); tone(311, 311, 1.4, 'triangle', 0.007, 0.03); tone(70, 70, 1.4, 'sine', 0.03, 0.03); }],   // wide open: a held, uneasy ringing while it looks
    starehit: [300, () => { tone(1500, 140, 0.24, 'sawtooth', 0.024); tone(980, 90, 0.3, 'square', 0.008, 0.02); tone(84, 40, 0.34, 'sine', 0.06); puff(0.2, 0.024); }],   // and has seen him
    stareturn: [800, () => { puff(0.3, 0.02); tone(110, 52, 0.3, 'sine', 0.05); tone(294, 880, 0.24, 'triangle', 0.016); [587, 740, 880, 1175].forEach((f, i) => tone(f, f, 0.32, 'sine', 0.011, 0.1 + i * 0.06)); }],   // it has not: the gaze turns on the foes
    stareshut: [500, () => { tone(180, 96, 0.14, 'triangle', 0.018, 0.12); tone(74, 52, 0.2, 'sine', 0.035, 0.14); }],   // the lids come together
    matopen0: [300, () => { hiss(0, 0.05, 'bandpass', 900, 0.05, 1.5); tone(196, 330, 0.09, 'triangle', 0.045); tone(392, 660, 0.07, 'sine', 0.02, 0.01); hiss(0.05, 0.16, 'bandpass', 520, 0.02, 0.8); [523, 659, 784].forEach((f, i) => tone(f, f * 1.03, 0.07, 'triangle', 0.013, 0.13 + i * 0.065)); }],   // Элита-матрёшка: a shell pops open, and somebody giggles inside: low
    matopen1: [300, () => { hiss(0, 0.05, 'bandpass', 1200, 0.045, 1.5); tone(262, 440, 0.08, 'triangle', 0.042); tone(524, 880, 0.07, 'sine', 0.018, 0.01); hiss(0.05, 0.14, 'bandpass', 700, 0.018, 0.8); [659, 831, 988].forEach((f, i) => tone(f, f * 1.03, 0.06, 'triangle', 0.013, 0.12 + i * 0.058)); }],   // …higher
    matopen2: [300, () => { hiss(0, 0.05, 'bandpass', 1600, 0.04, 1.5); tone(349, 587, 0.07, 'triangle', 0.04); tone(698, 1175, 0.06, 'sine', 0.016, 0.01); [831, 988, 1175, 1480].forEach((f, i) => tone(f, f * 0.94, 0.05, 'square', 0.006, 0.1 + i * 0.05)); }],   // …and higher yet: this one is cross
    matland:  [150, () => { tone(210, 120, 0.07, 'triangle', 0.035); tone(420, 380, 0.04, 'sine', 0.02); hiss(0, 0.05, 'lowpass', 700, 0.02, 0.8); }],   // wood set down on the ground
    matlast:  [300, () => { tone(880, 1320, 0.07, 'square', 0.008); tone(1320, 990, 0.12, 'square', 0.008, 0.08); hiss(0, 0.04, 'lowpass', 900, 0.015, 0.8); }],   // the last of her is out, with a squeal
    matknock: [60, () => { tone(620, 520, 0.035, 'triangle', 0.022); tone(310, 260, 0.05, 'sine', 0.018); hiss(0, 0.02, 'bandpass', 1800, 0.012, 2); }],   // a blow on a shell: a hollow knock
    matshut:  [200, () => { tone(150, 110, 0.06, 'triangle', 0.02); hiss(0.05, 0.1, 'bandpass', 600, 0.016, 1); tone(330, 196, 0.08, 'triangle', 0.042, 0.13); tone(165, 98, 0.1, 'sine', 0.04, 0.13); hiss(0.13, 0.03, 'bandpass', 1400, 0.03, 1.5); }],   // a foe climbs in and slams the lid
    mattread: [200, () => { hiss(0, 0.05, 'bandpass', 1500, 0.05, 1.2); tone(240, 90, 0.12, 'square', 0.018); [0.03, 0.07, 0.1, 0.15].forEach((d, i) => { hiss(d, 0.03, 'bandpass', 2200 + i * 400, 0.024, 2); tone(520 - i * 60, 380 - i * 50, 0.03, 'triangle', 0.018, d); }); [1319, 1568, 2093].forEach((f, i) => tone(f, f, 0.14, 'sine', 0.009, 0.1 + i * 0.05)); }],   // his boot goes through it, crystals ring in the splinters
    matburst: [90, () => { hiss(0, 0.06, 'bandpass', 1300, 0.045, 1); tone(210, 80, 0.12, 'square', 0.016); [0.03, 0.06, 0.1].forEach((d, i) => { hiss(d, 0.03, 'bandpass', 2000 + i * 500, 0.02, 2); tone(480 - i * 70, 340 - i * 50, 0.03, 'triangle', 0.015, d); }); }],   // a shell flies to splinters
    laptoss:  [200, () => { tone(320, 760, 0.16, 'sine', 0.022); hiss(0, 0.12, 'bandpass', 1300, 0.012, 1.2, 0.04); }],   // Элита с лаптой: up goes the ball
    lapbat0:  [90, () => { hiss(0, 0.03, 'highpass', 2600, 0.05); tone(620, 240, 0.07, 'square', 0.022); tone(190, 90, 0.12, 'triangle', 0.06); hiss(0.02, 0.24, 'bandpass', 1700, 0.012, 1.4, 0.05); }],   // …crack,
    lapbat1:  [90, () => { hiss(0, 0.03, 'highpass', 3000, 0.056); tone(780, 300, 0.07, 'square', 0.024); tone(230, 105, 0.12, 'triangle', 0.066); hiss(0.02, 0.22, 'bandpass', 2300, 0.014, 1.4, 0.05); }],   // …and harder
    lapback0: [90, () => { hiss(0, 0.03, 'highpass', 3200, 0.05); tone(700, 280, 0.07, 'square', 0.022); tone(210, 100, 0.12, 'triangle', 0.06); [659, 988].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.024, 0.04 + i * 0.07)); }],   // he bats it back
    lapback1: [90, () => { hiss(0, 0.03, 'highpass', 3600, 0.056); tone(880, 340, 0.07, 'square', 0.024); tone(250, 115, 0.12, 'triangle', 0.066); [784, 1175, 1568].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.024, 0.04 + i * 0.07)); }],   // …and again
    lapland:  [120, () => { tone(150, 62, 0.14, 'sine', 0.09); hiss(0, 0.07, 'lowpass', 900, 0.05); tone(180, 420, 0.14, 'sine', 0.016, 0.1); }],   // it thuds down and hops on
    laphit0:  [45, () => { tone(392, 210, 0.08, 'triangle', 0.045); hiss(0, 0.03, 'bandpass', 1500, 0.03, 1.2); tone(784, 784, 0.09, 'sine', 0.014); }],   // a foe on its way, higher and higher
    laphit1:  [45, () => { tone(440, 235, 0.08, 'triangle', 0.045); hiss(0, 0.03, 'bandpass', 1700, 0.03, 1.2); tone(988, 988, 0.09, 'sine', 0.014); }],
    laphit2:  [45, () => { tone(494, 262, 0.08, 'triangle', 0.045); hiss(0, 0.03, 'bandpass', 1900, 0.03, 1.2); tone(1175, 1175, 0.09, 'sine', 0.014); }],
    laphit3:  [45, () => { tone(587, 311, 0.08, 'triangle', 0.045); hiss(0, 0.03, 'bandpass', 2200, 0.03, 1.2); tone(1568, 1568, 0.1, 'sine', 0.014); }],
    lapout:   [300, () => { hiss(0, 0.05, 'lowpass', 1800, 0.09); tone(260, 70, 0.24, 'square', 0.03); [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.02, 0.08 + i * 0.06)); tone(1500, 500, 0.5, 'sine', 0.01, 0.12); }],   // she misses: right on the nose
    doorknock0: [90, () => { tone(196, 150, 0.09, 'triangle', 0.06); tone(98, 80, 0.12, 'sine', 0.05); hiss(0, 0.03, 'bandpass', 1100, 0.03, 1.5); }],   // Элита-привратница: knock…
    doorknock1: [90, () => { tone(208, 158, 0.09, 'triangle', 0.066); tone(104, 84, 0.12, 'sine', 0.055); hiss(0, 0.03, 'bandpass', 1200, 0.032, 1.5); }],   // …knock…
    doorknock2: [90, () => { tone(247, 175, 0.12, 'triangle', 0.075); tone(123, 90, 0.16, 'sine', 0.06); hiss(0, 0.04, 'bandpass', 1300, 0.036, 1.5); }],   // …knock
    dooropen: [400, () => { for (let i = 0; i < 7; i++) tone(300 + i * 34 + (i % 2) * 40, 330 + i * 34, 0.05, 'sawtooth', 0.007, i * 0.05); hiss(0.05, 0.4, 'bandpass', 700, 0.02, 0.8); [440, 554, 659, 831].forEach((f, i) => tone(f, f, 0.4, 'sine', 0.011, 0.2 + i * 0.06)); }],   // two leaves creak open, the night hums in them
    doorin:   [70, () => { tone(520, 180, 0.12, 'sine', 0.018); hiss(0, 0.1, 'bandpass', 900, 0.012, 1.2); }],   // over the threshold and gone
    doorout:  [70, () => { tone(180, 620, 0.1, 'sine', 0.022); tone(360, 930, 0.08, 'triangle', 0.009, 0.02); hiss(0.02, 0.06, 'bandpass', 1600, 0.014, 1.2); }],   // pop, and it is here
    doorshut: [300, () => { tone(170, 120, 0.08, 'triangle', 0.03); hiss(0, 0.05, 'lowpass', 900, 0.02, 0.8); hiss(0.08, 0.3, 'highpass', 4200, 0.008, 0.7); }],   // it closes by itself, the chalk is rubbed off
    doorslam: [300, () => { hiss(0, 0.16, 'lowpass', 1500, 0.12, 0.8); tone(150, 48, 0.26, 'square', 0.03); tone(92, 40, 0.34, 'sine', 0.11); tone(330, 140, 0.08, 'triangle', 0.05); [0.09, 0.15, 0.2].forEach((d, i) => { tone(240 - i * 30, 190 - i * 30, 0.04, 'triangle', 0.02 - i * 0.005, d); hiss(d, 0.02, 'bandpass', 1800, 0.014, 2); }); }],   // both leaves slam, the frames rattle
    toywind:  [500, () => { for (let i = 0; i < 10; i++) { hiss(i * 0.1, 0.03, 'bandpass', 1900 + i * 130, 0.014, 2); tone(300 + i * 28, 280 + i * 28, 0.025, 'square', 0.005, i * 0.1); } }],   // Заводная элита: the key winds itself up, a ratchet, higher and higher
    toygo:    [500, () => { tone(420, 900, 0.08, 'triangle', 0.016); for (let i = 0; i < 9; i++) tone(640 - i * 26, 580 - i * 26, 0.03, 'square', 0.006, 0.06 + i * 0.07); }],   // the spring let go: a twang and a run of ticks, slower down
    toyk1:    [60, () => { tone(880, 900, 0.06, 'square', 0.012); tone(1760, 1700, 0.14, 'sine', 0.014, 0.02); hiss(0, 0.03, 'highpass', 5000, 0.012, 1); }],   // a quarter of the way round: a click of brass
    toyk2:    [60, () => { tone(1109, 1130, 0.06, 'square', 0.012); tone(2217, 2150, 0.14, 'sine', 0.014, 0.02); hiss(0, 0.03, 'highpass', 5000, 0.012, 1); }],
    toyk3:    [60, () => { tone(1480, 1510, 0.06, 'square', 0.012); tone(2960, 2880, 0.16, 'sine', 0.014, 0.02); hiss(0, 0.03, 'highpass', 5000, 0.012, 1); tone(300, 360, 0.2, 'sawtooth', 0.006, 0.04); }],   // one more and it goes: it creaks
    // Элита в мантии: velvet gathered up, a crack of cloth as it runs out, two notes of a court trumpet; blows sink into the folds; the jerk, a tear, everybody down; a slip on his own train; it slides off him
// Элита-светописец: three legs unfold, a creak and three knocks; the bellows slide out and a little tune climbs while the frame runs; a crowd says «cheese»; clack, it has clicked shut, and two quick pips; the powder goes up, «pfff», and the birdie; he blinked: a wry slide;
    // she is on it herself: a fanfare that trips over, and the box goes down; the picture is pulled out, a tone higher the more faces; nobody on it, a cricket; the legs fold up; the box tips over
    phoset:   [300, () => { [0, 0.11, 0.2].forEach((d, i) => { hiss(d, 0.05, 'bandpass', 900 + i * 300, 0.14, 2); tone(190 + i * 30, 120, 0.07, 'triangle', 0.1, d); }); tone(300, 520, 0.16, 'sawtooth', 0.014, 0.02); }],
    phoaim:   [300, () => { hiss(0, 0.28, 'bandpass', 700, 0.07, 1.2, 0.12); [523, 587, 659, 784, 880].forEach((f, i) => { tone(f, f, 0.09, 'triangle', 0.045, 0.16 + i * 0.17); tone(f * 2, f * 2, 0.05, 'sine', 0.014, 0.16 + i * 0.17); }); }],
    phosmile: [400, () => { [330, 392, 494, 587].forEach((f, i) => { tone(f, f * 1.5, 0.28, 'triangle', 0.03, i * 0.02); tone(f * 1.5, f * 1.45, 0.2, 'sawtooth', 0.005, 0.2 + i * 0.02); }); [1, 2, 3].forEach(i => tone(2600 + i * 420, 2600 + i * 420, 0.06, 'sine', 0.018, 0.26 + i * 0.05)); }],
    pholock:  [200, () => { hiss(0, 0.03, 'highpass', 3000, 0.2); tone(240, 110, 0.05, 'square', 0.05); hiss(0.05, 0.03, 'bandpass', 1800, 0.14, 2); [0.16, 0.32].forEach(d => tone(1568, 1568, 0.07, 'square', 0.022, d)); }],
    phoflash: [150, () => { hiss(0, 0.5, 'lowpass', 2600, 0.26, 0.6); hiss(0, 0.06, 'highpass', 4200, 0.18); tone(140, 44, 0.3, 'sine', 0.2); [2637, 3136, 2794, 3520, 3136].forEach((f, i) => tone(f, f * 1.12, 0.05, 'sine', 0.03, 0.2 + i * 0.075)); }],
    phoblink: [400, () => { tone(587, 220, 0.34, 'triangle', 0.09, 0.05); tone(592, 208, 0.34, 'sawtooth', 0.014, 0.05); [0.42, 0.52].forEach((d, i) => tone(196 - i * 30, 180 - i * 30, 0.09, 'square', 0.028, d)); }],
    phobare:  [400, () => { [0.1, 0.17, 0.24, 0.5, 0.57, 0.64].forEach(d => { tone(4200, 4100, 0.035, 'sine', 0.022, d); tone(4900, 4800, 0.03, 'sine', 0.012, d); }); }],
    phoself:  [500, () => { [523, 659, 784, 1047].forEach((f, i) => { tone(f, f, 0.12, 'triangle', 0.07, i * 0.08); tone(f * 2, f * 2, 0.1, 'sine', 0.016, i * 0.08); }); tone(988, 196, 0.34, 'triangle', 0.08, 0.36); tone(996, 185, 0.34, 'sawtooth', 0.014, 0.36); [0.66, 0.74, 0.86].forEach((d, i) => { hiss(d, 0.07, 'bandpass', 1400 - i * 350, 0.16, 1.5); tone(170 - i * 30, 80, 0.09, 'sine', 0.13, d); }); }],
    phopack:  [300, () => { [0, 0.08, 0.15].forEach((d, i) => { hiss(d, 0.045, 'bandpass', 1500 - i * 350, 0.12, 2); tone(260 - i * 40, 170 - i * 30, 0.06, 'triangle', 0.08, d); }); }],
    phofall:  [300, () => { tone(420, 170, 0.18, 'sawtooth', 0.016); [0.16, 0.26, 0.38].forEach((d, i) => { hiss(d, 0.08, 'bandpass', 1300 - i * 300, 0.18, 1.2); tone(160 - i * 25, 70, 0.1, 'sine', 0.14, d); }); [2093, 2637, 3322].forEach((f, i) => tone(f, f * 0.98, 0.07, 'sine', 0.02, 0.27 + i * 0.04)); }],
    phoprint0: [250, () => { hiss(0.03, 0.16, 'highpass', 2600, 0.06, 0.8, 0.05); [392, 490].forEach((f, i) => { tone(f, f, 0.15, 'triangle', 0.06, 0.06 + i * 0.07); tone(f * 2, f * 2, 0.12, 'sine', 0.016, 0.06 + i * 0.07); }); [0.1, 0.16].forEach(d => tone(1976, 1976, 0.05, 'square', 0.01, d + 0.1)); }],
    phoprint1: [250, () => { hiss(0.03, 0.16, 'highpass', 2600, 0.06, 0.8, 0.05); [494, 618, 741].forEach((f, i) => { tone(f, f, 0.15, 'triangle', 0.06, 0.06 + i * 0.07); tone(f * 2, f * 2, 0.12, 'sine', 0.016, 0.06 + i * 0.07); }); [0.1, 0.16].forEach(d => tone(1976, 1976, 0.05, 'square', 0.01, d + 0.15)); }],
    phoprint2: [250, () => { hiss(0.03, 0.16, 'highpass', 2600, 0.06, 0.8, 0.05); [587, 734, 880, 1174].forEach((f, i) => { tone(f, f, 0.15, 'triangle', 0.06, 0.06 + i * 0.07); tone(f * 2, f * 2, 0.12, 'sine', 0.016, 0.06 + i * 0.07); }); [0.1, 0.16].forEach(d => tone(1976, 1976, 0.05, 'square', 0.01, d + 0.2)); }],
    phoprint3: [250, () => { hiss(0.03, 0.16, 'highpass', 2600, 0.06, 0.8, 0.05); [784, 980, 1176, 1568, 1960].forEach((f, i) => { tone(f, f, 0.15, 'triangle', 0.06, 0.06 + i * 0.07); tone(f * 2, f * 2, 0.12, 'sine', 0.016, 0.06 + i * 0.07); }); [0.1, 0.16].forEach(d => tone(1976, 1976, 0.05, 'square', 0.01, d + 0.25)); }],
    phoprint4: [250, () => { hiss(0.03, 0.16, 'highpass', 2600, 0.06, 0.8, 0.05); [988, 1235, 1482, 1976, 2470].forEach((f, i) => { tone(f, f, 0.15, 'triangle', 0.06, 0.06 + i * 0.07); tone(f * 2, f * 2, 0.12, 'sine', 0.016, 0.06 + i * 0.07); }); [0.1, 0.16].forEach(d => tone(1976, 1976, 0.05, 'square', 0.01, d + 0.3)); }],
    // Элита-сплетница: the cans clink on their thread, and she whispers; the word from ear to ear, a tone higher each, or, once it is garbled, a quack each; he runs into the thread; the word gets twisted, once, twice, three times; those who heard it right rush;
    // «А?!»; three voices telling her off; she could sink through the ground, and the coins; nobody heard it, and the cans drop
    gspgo:    [300, () => { [0, 0.08, 0.16, 0.24].forEach((d, i) => { tone(1500 + i * 190, 1380 + i * 190, 0.06, 'square', 0.012, d); tone(2900 + i * 260, 2700 + i * 260, 0.09, 'sine', 0.022, d); hiss(d, 0.03, 'bandpass', 4200, 0.04, 2); }); [0.34, 0.44, 0.58, 0.66, 0.8].forEach((d, i) => hiss(d, 0.08, 'bandpass', 2300 + (i % 3) * 700, 0.055, 1.6, 0.02)); }],
    gspear0: [70, () => { hiss(0, 0.09, 'bandpass', 2300, 0.05, 1.5, 0.02); hiss(0.08, 0.07, 'bandpass', 3100, 0.045, 1.5); tone(330, 330, 0.12, 'triangle', 0.045, 0.1); tone(660, 660, 0.1, 'sine', 0.014, 0.1); }],
    gspear1: [70, () => { hiss(0, 0.09, 'bandpass', 2390, 0.05, 1.5, 0.02); hiss(0.08, 0.07, 'bandpass', 3190, 0.045, 1.5); tone(370, 370, 0.12, 'triangle', 0.045, 0.1); tone(740, 740, 0.1, 'sine', 0.014, 0.1); }],
    gspear2: [70, () => { hiss(0, 0.09, 'bandpass', 2480, 0.05, 1.5, 0.02); hiss(0.08, 0.07, 'bandpass', 3280, 0.045, 1.5); tone(415, 415, 0.12, 'triangle', 0.045, 0.1); tone(830, 830, 0.1, 'sine', 0.014, 0.1); }],
    gspear3: [70, () => { hiss(0, 0.09, 'bandpass', 2570, 0.05, 1.5, 0.02); hiss(0.08, 0.07, 'bandpass', 3370, 0.045, 1.5); tone(440, 440, 0.12, 'triangle', 0.045, 0.1); tone(880, 880, 0.1, 'sine', 0.014, 0.1); }],
    gspear4: [70, () => { hiss(0, 0.09, 'bandpass', 2660, 0.05, 1.5, 0.02); hiss(0.08, 0.07, 'bandpass', 3460, 0.045, 1.5); tone(494, 494, 0.12, 'triangle', 0.045, 0.1); tone(988, 988, 0.1, 'sine', 0.014, 0.1); }],
    gspear5: [70, () => { hiss(0, 0.09, 'bandpass', 2750, 0.05, 1.5, 0.02); hiss(0.08, 0.07, 'bandpass', 3550, 0.045, 1.5); tone(554, 554, 0.12, 'triangle', 0.045, 0.1); tone(1108, 1108, 0.1, 'sine', 0.014, 0.1); }],
    gspear6: [70, () => { hiss(0, 0.09, 'bandpass', 2840, 0.05, 1.5, 0.02); hiss(0.08, 0.07, 'bandpass', 3640, 0.045, 1.5); tone(622, 622, 0.12, 'triangle', 0.045, 0.1); tone(1244, 1244, 0.1, 'sine', 0.014, 0.1); }],
    gspear7: [70, () => { hiss(0, 0.09, 'bandpass', 2930, 0.05, 1.5, 0.02); hiss(0.08, 0.07, 'bandpass', 3730, 0.045, 1.5); tone(659, 659, 0.12, 'triangle', 0.045, 0.1); tone(1318, 1318, 0.1, 'sine', 0.014, 0.1); }],
    gspwrong0: [70, () => { tone(495, 297, 0.11, 'sawtooth', 0.026); tone(495, 297, 0.11, 'triangle', 0.05); tone(297, 442, 0.13, 'triangle', 0.04, 0.13); hiss(0.02, 0.06, 'bandpass', 1500, 0.03, 2); }],
    gspwrong1: [70, () => { tone(555, 333, 0.11, 'sawtooth', 0.026); tone(555, 333, 0.11, 'triangle', 0.05); tone(333, 495, 0.13, 'triangle', 0.04, 0.13); hiss(0.02, 0.06, 'bandpass', 1500, 0.03, 2); }],
    gspwrong2: [70, () => { tone(622, 373, 0.11, 'sawtooth', 0.026); tone(622, 373, 0.11, 'triangle', 0.05); tone(373, 556, 0.13, 'triangle', 0.04, 0.13); hiss(0.02, 0.06, 'bandpass', 1500, 0.03, 2); }],
    gspwrong3: [70, () => { tone(660, 396, 0.11, 'sawtooth', 0.026); tone(660, 396, 0.11, 'triangle', 0.05); tone(396, 589, 0.13, 'triangle', 0.04, 0.13); hiss(0.02, 0.06, 'bandpass', 1500, 0.03, 2); }],
    gspwrong4: [70, () => { tone(741, 444, 0.11, 'sawtooth', 0.026); tone(741, 444, 0.11, 'triangle', 0.05); tone(444, 661, 0.13, 'triangle', 0.04, 0.13); hiss(0.02, 0.06, 'bandpass', 1500, 0.03, 2); }],
    gspwrong5: [70, () => { tone(831, 498, 0.11, 'sawtooth', 0.026); tone(831, 498, 0.11, 'triangle', 0.05); tone(498, 742, 0.13, 'triangle', 0.04, 0.13); hiss(0.02, 0.06, 'bandpass', 1500, 0.03, 2); }],
    gspwrong6: [70, () => { tone(933, 559, 0.11, 'sawtooth', 0.026); tone(933, 559, 0.11, 'triangle', 0.05); tone(559, 833, 0.13, 'triangle', 0.04, 0.13); hiss(0.02, 0.06, 'bandpass', 1500, 0.03, 2); }],
    gspwrong7: [70, () => { tone(988, 593, 0.11, 'sawtooth', 0.026); tone(988, 593, 0.11, 'triangle', 0.05); tone(593, 883, 0.13, 'triangle', 0.04, 0.13); hiss(0.02, 0.06, 'bandpass', 1500, 0.03, 2); }],
    gsppluck: [110, () => { [0, 0.05, 0.1, 0.16].forEach((d, i) => tone(392 + (i % 2) * 26, 380, 0.16 - i * 0.02, 'triangle', 0.06 - i * 0.012, d)); tone(196, 185, 0.34, 'sawtooth', 0.016); tone(1568, 1500, 0.05, 'square', 0.012); hiss(0, 0.05, 'highpass', 3600, 0.05); }],
    gsptwist1: [150, () => { [523, 740, 440, 660].forEach((f, i) => { tone(f, f * (i % 2 === 1 ? 1.4 : 0.7), 0.06, 'square', 0.014, i * 0.055); tone(f, f * (i % 2 === 1 ? 1.4 : 0.7), 0.07, 'triangle', 0.045, i * 0.055); }); tone(390, 740, 0.22, 'sine', 0.05, 0.22); }],
    gsptwist2: [150, () => { [587, 392, 880, 494, 740].forEach((f, i) => { tone(f, f * (i % 2 === 1 ? 1.4 : 0.7), 0.06, 'square', 0.014, i * 0.055); tone(f, f * (i % 2 === 1 ? 1.4 : 0.7), 0.07, 'triangle', 0.045, i * 0.055); }); tone(480, 860, 0.22, 'sine', 0.05, 0.28); }],
    gsptwist3: [150, () => { [659, 988, 415, 830, 554, 1109].forEach((f, i) => { tone(f, f * (i % 2 === 1 ? 1.4 : 0.7), 0.06, 'square', 0.014, i * 0.055); tone(f, f * (i % 2 === 1 ? 1.4 : 0.7), 0.07, 'triangle', 0.045, i * 0.055); }); tone(570, 980, 0.22, 'sine', 0.05, 0.33); }],
    gspcharge: [400, () => { tone(220, 440, 0.35, 'sawtooth', 0.04); tone(277, 554, 0.35, 'sawtooth', 0.026, 0.03); tone(330, 660, 0.4, 'triangle', 0.05, 0.05); hiss(0, 0.45, 'bandpass', 1200, 0.1, 0.8, 0.08); [0.36, 0.48, 0.6].forEach(d => tone(110, 60, 0.09, 'sine', 0.13, d)); }],
    gsphuh:   [300, () => { [330, 392, 440].forEach((f, i) => { tone(f, f * 0.9, 0.1, 'triangle', 0.04, i * 0.03); tone(f * 0.9, f * 1.6, 0.18, 'triangle', 0.045, 0.14 + i * 0.03); tone(f * 0.9, f * 1.6, 0.18, 'sawtooth', 0.007, 0.14 + i * 0.03); }); }],
    gspscold0: [90, () => { [1, 1.26, 0.94, 1.4, 1.1].forEach((m, j) => { tone(524 * m, 445 * m, 0.05, 'sawtooth', 0.02, j * 0.055); tone(524 * m, 445 * m, 0.05, 'triangle', 0.045, j * 0.055); }); hiss(0.28, 0.07, 'bandpass', 1700, 0.09, 1); tone(150, 70, 0.1, 'sine', 0.13, 0.28); }],
    gspscold1: [90, () => { [1, 1.26, 0.94, 1.4, 1.1].forEach((m, j) => { tone(622 * m, 528 * m, 0.05, 'sawtooth', 0.02, j * 0.055); tone(622 * m, 528 * m, 0.05, 'triangle', 0.045, j * 0.055); }); hiss(0.28, 0.07, 'bandpass', 1700, 0.09, 1); tone(150, 70, 0.1, 'sine', 0.13, 0.28); }],
    gspscold2: [90, () => { [1, 1.26, 0.94, 1.4, 1.1].forEach((m, j) => { tone(784 * m, 666 * m, 0.05, 'sawtooth', 0.02, j * 0.055); tone(784 * m, 666 * m, 0.05, 'triangle', 0.045, j * 0.055); }); hiss(0.28, 0.07, 'bandpass', 1700, 0.09, 1); tone(150, 70, 0.1, 'sine', 0.13, 0.28); }],
    gspred:   [500, () => { [784, 698, 587, 440].forEach((f, i) => { tone(f, f * 0.94, 0.13, 'triangle', 0.05, i * 0.11); tone(f * 2, f * 1.88, 0.1, 'sine', 0.012, i * 0.11); }); hiss(0.42, 0.5, 'highpass', 3000, 0.035, 0.7, 0.1); [1319, 1661, 1976, 2637].forEach((f, i) => tone(f, f, 0.12, 'sine', 0.022, 0.5 + i * 0.07)); }],
    gspcut:   [300, () => { [0, 0.11, 0.19, 0.25].forEach((d, i) => { tone(1900 - i * 240, 1750 - i * 240, 0.06, 'square', 0.012, d); tone(980 - i * 90, 900 - i * 90, 0.07, 'triangle', 0.035, d); }); hiss(0.02, 0.2, 'bandpass', 3000, 0.03, 1.5); }],
    // Элита-несмеяна: three sobs, each lower; a great tear lets go; splash, a note each; heels up and a thump, a note higher the merrier she is; his own long skid; she draws breath; the howl; she laughs till she drops, and the coins; up again, a last hiccup; laughed to death
    wepcry:   [400, () => { [0, 0.26, 0.52].forEach((d, i) => { tone(740 - i * 70, 500 - i * 60, 0.2, 'triangle', 0.045, d); tone(750 - i * 70, 508 - i * 60, 0.2, 'sawtooth', 0.008, d); hiss(d + 0.19, 0.05, 'bandpass', 2400, 0.03, 1.5); }); tone(420, 300, 0.4, 'sine', 0.035, 0.78); }],
    wepdrop:  [80, () => { tone(900, 1500, 0.07, 'sine', 0.03); tone(520, 760, 0.09, 'triangle', 0.02, 0.02); }],
    wepsplat0: [80, () => { hiss(0, 0.16, 'lowpass', 1000, 0.13); hiss(0.03, 0.14, 'highpass', 3200, 0.03, 0.8); tone(392, 784, 0.07, 'sine', 0.06, 0.02); tone(784, 784, 0.16, 'triangle', 0.03, 0.06); }],
    wepsplat1: [80, () => { hiss(0, 0.16, 'lowpass', 1140, 0.13); hiss(0.03, 0.14, 'highpass', 3200, 0.03, 0.8); tone(440, 880, 0.07, 'sine', 0.06, 0.02); tone(880, 880, 0.16, 'triangle', 0.03, 0.06); }],
    wepsplat2: [80, () => { hiss(0, 0.16, 'lowpass', 1280, 0.13); hiss(0.03, 0.14, 'highpass', 3200, 0.03, 0.8); tone(494, 988, 0.07, 'sine', 0.06, 0.02); tone(988, 988, 0.16, 'triangle', 0.03, 0.06); }],
    wepsplat3: [80, () => { hiss(0, 0.16, 'lowpass', 1420, 0.13); hiss(0.03, 0.14, 'highpass', 3200, 0.03, 0.8); tone(523, 1046, 0.07, 'sine', 0.06, 0.02); tone(1046, 1046, 0.16, 'triangle', 0.03, 0.06); }],
    weptrip0: [70, () => { tone(392, 823, 0.13, 'sine', 0.045); tone(170, 60, 0.09, 'sine', 0.1, 0.13); hiss(0.13, 0.06, 'lowpass', 700, 0.09); tone(784, 784, 0.1, 'triangle', 0.024, 0.15); }],
    weptrip1: [70, () => { tone(440, 924, 0.13, 'sine', 0.045); tone(178, 60, 0.09, 'sine', 0.1, 0.13); hiss(0.13, 0.06, 'lowpass', 760, 0.09); tone(880, 880, 0.1, 'triangle', 0.024, 0.15); }],
    weptrip2: [70, () => { tone(523, 1098, 0.13, 'sine', 0.045); tone(186, 60, 0.09, 'sine', 0.1, 0.13); hiss(0.13, 0.06, 'lowpass', 820, 0.09); tone(1046, 1046, 0.1, 'triangle', 0.024, 0.15); }],
    weptrip3: [70, () => { tone(587, 1233, 0.13, 'sine', 0.045); tone(194, 60, 0.09, 'sine', 0.1, 0.13); hiss(0.13, 0.06, 'lowpass', 880, 0.09); tone(1174, 1174, 0.1, 'triangle', 0.024, 0.15); }],
    weptrip4: [70, () => { tone(659, 1384, 0.13, 'sine', 0.045); tone(202, 60, 0.09, 'sine', 0.1, 0.13); hiss(0.13, 0.06, 'lowpass', 940, 0.09); tone(1318, 1318, 0.1, 'triangle', 0.024, 0.15); }],
    weptrip5: [70, () => { tone(784, 1646, 0.13, 'sine', 0.045); tone(210, 60, 0.09, 'sine', 0.1, 0.13); hiss(0.13, 0.06, 'lowpass', 1000, 0.09); tone(1568, 1568, 0.1, 'triangle', 0.024, 0.15); }],
    wepskid:  [200, () => { tone(1500, 420, 0.4, 'sine', 0.05); tone(1510, 430, 0.4, 'triangle', 0.014); hiss(0, 0.42, 'bandpass', 2600, 0.05, 0.8); [784, 988].forEach((f, i) => tone(f, f, 0.09, 'triangle', 0.03, 0.4 + i * 0.07)); }],
    wepgasp:  [500, () => { hiss(0, 0.7, 'bandpass', 1500, 0.09, 1.1, 0.5); tone(260, 620, 0.75, 'triangle', 0.035); tone(264, 628, 0.75, 'sawtooth', 0.006); tone(620, 640, 0.25, 'sine', 0.03, 0.78); }],
    wepwail:  [500, () => { tone(660, 330, 0.75, 'sawtooth', 0.035); tone(668, 336, 0.75, 'triangle', 0.06); tone(990, 495, 0.6, 'sine', 0.02); hiss(0, 0.6, 'bandpass', 1300, 0.09, 0.7); tone(110, 50, 0.4, 'sine', 0.14); }],
    wepfun:   [600, () => { [0, 0.12, 0.24, 0.36, 0.5, 0.64].forEach((d, i) => { tone(880 - i * 46, 700 - i * 46, 0.09, 'triangle', 0.055, d); tone(1760 - i * 92, 1400 - i * 92, 0.07, 'sine', 0.014, d); hiss(d, 0.05, 'bandpass', 1900, 0.04, 1.2); }); [1568, 1976, 2349, 2637].forEach((f, i) => tone(f, f, 0.12, 'sine', 0.022, 0.2 + i * 0.08)); tone(131, 65, 0.2, 'sine', 0.12); }],
    wepup:    [300, () => { tone(620, 940, 0.06, 'triangle', 0.035); tone(560, 860, 0.06, 'triangle', 0.03, 0.24); hiss(0.4, 0.2, 'bandpass', 900, 0.03, 1); }],
    wepdie:   [400, () => { [0, 0.1, 0.2, 0.32, 0.48].forEach((d, i) => tone(988 - i * 110, 740 - i * 90, 0.08, 'triangle', 0.05, d)); tone(440, 110, 0.5, 'sine', 0.045, 0.56); [1319, 1661, 1976].forEach((f, i) => tone(f, f, 0.2, 'sine', 0.02, 0.62 + i * 0.09)); }],
        // Элита-рисовальщица: a brush rattles in its jar; stick, stick, cucumber; a splash of wet paint, a note higher each time; a little man jumps up; she goes flat with a slap; the rubber goes to and fro; not a trace of her; she peels off
    brsgo:    [500, () => { [0, 0.07, 0.13, 0.2, 0.25].forEach((d, i) => { tone(1760 + (i % 2) * 420, 1700 + (i % 2) * 420, 0.05, 'triangle', 0.026, d); hiss(d, 0.03, 'highpass', 3600, 0.04); }); [523, 659, 587, 784].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.034, 0.32 + i * 0.09)); }],
    brsline0: [120, () => { hiss(0, 0.13, 'bandpass', 900, 0.06, 1.4); hiss(0.17, 0.13, 'bandpass', 1150, 0.06, 1.4); hiss(0.34, 0.2, 'bandpass', 700, 0.05, 1.1); tone(330, 392, 0.12, 'triangle', 0.02); tone(330, 392, 0.12, 'triangle', 0.02, 0.17); tone(392, 523, 0.2, 'sine', 0.022, 0.34); }],
    brsline1: [120, () => { hiss(0, 0.13, 'bandpass', 1160, 0.06, 1.4); hiss(0.17, 0.13, 'bandpass', 1410, 0.06, 1.4); hiss(0.34, 0.2, 'bandpass', 960, 0.05, 1.1); tone(392, 462, 0.12, 'triangle', 0.02); tone(392, 462, 0.12, 'triangle', 0.02, 0.17); tone(462, 603, 0.2, 'sine', 0.022, 0.34); }],
    brsline2: [120, () => { hiss(0, 0.13, 'bandpass', 1420, 0.06, 1.4); hiss(0.17, 0.13, 'bandpass', 1670, 0.06, 1.4); hiss(0.34, 0.2, 'bandpass', 1220, 0.05, 1.1); tone(454, 532, 0.12, 'triangle', 0.02); tone(454, 532, 0.12, 'triangle', 0.02, 0.17); tone(532, 683, 0.2, 'sine', 0.022, 0.34); }],
    brswipe0: [120, () => { hiss(0, 0.16, 'lowpass', 900, 0.16); tone(260, 90, 0.16, 'sine', 0.09); hiss(0.05, 0.12, 'bandpass', 2100, 0.03, 1.2); tone(587, 593, 0.2, 'triangle', 0.045, 0.05); tone(1174, 1174, 0.14, 'sine', 0.016, 0.09); }],
    brswipe1: [120, () => { hiss(0, 0.16, 'lowpass', 1060, 0.16); tone(290, 104, 0.16, 'sine', 0.09); hiss(0.05, 0.12, 'bandpass', 2100, 0.03, 1.2); tone(740, 747, 0.2, 'triangle', 0.045, 0.05); tone(1480, 1480, 0.14, 'sine', 0.016, 0.09); }],
    brswipe2: [120, () => { hiss(0, 0.16, 'lowpass', 1220, 0.16); tone(320, 118, 0.16, 'sine', 0.09); hiss(0.05, 0.12, 'bandpass', 2100, 0.03, 1.2); tone(988, 998, 0.2, 'triangle', 0.045, 0.05); tone(1976, 1976, 0.14, 'sine', 0.016, 0.09); }],
    brspop:   [150, () => { tone(240, 900, 0.09, 'square', 0.026); hiss(0, 0.05, 'highpass', 2400, 0.08); [660, 880, 660].forEach((f, i) => tone(f, f * 1.04, 0.06, 'triangle', 0.026, 0.1 + i * 0.06)); }],
    brsflat:  [400, () => { tone(1400, 160, 0.3, 'triangle', 0.05); hiss(0, 0.28, 'bandpass', 1800, 0.06, 0.8); hiss(0.28, 0.1, 'lowpass', 1300, 0.24); tone(150, 60, 0.18, 'sine', 0.16, 0.28); [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.03, 0.4 + i * 0.07)); }],
    brsrub0: [90, () => { hiss(0, 0.07, 'bandpass', 1500, 0.1, 1.5); hiss(0.08, 0.07, 'bandpass', 1150, 0.09, 1.5); tone(620, 500, 0.07, 'square', 0.012); tone(500, 640, 0.07, 'square', 0.012, 0.08); }],
    brsrub1: [90, () => { hiss(0, 0.07, 'bandpass', 1800, 0.1, 1.5); hiss(0.08, 0.07, 'bandpass', 1450, 0.09, 1.5); tone(750, 620, 0.07, 'square', 0.012); tone(620, 770, 0.07, 'square', 0.012, 0.08); }],
    brsrub2: [90, () => { hiss(0, 0.07, 'bandpass', 2100, 0.1, 1.5); hiss(0.08, 0.07, 'bandpass', 1750, 0.09, 1.5); tone(880, 740, 0.07, 'square', 0.012); tone(740, 900, 0.07, 'square', 0.012, 0.08); }],
    brsgone:  [400, () => { [0, 0.05, 0.11, 0.16, 0.24, 0.3].forEach((d, i) => hiss(d, 0.05, 'bandpass', 2600 - i * 260, 0.1, 0.9)); tone(980, 240, 0.34, 'sine', 0.04); [1175, 1480, 1760].forEach((f, i) => tone(f, f, 0.16, 'sine', 0.024, 0.34 + i * 0.08)); }],
    brsup:    [300, () => { hiss(0, 0.3, 'bandpass', 1300, 0.09, 1.3); tone(180, 640, 0.3, 'sawtooth', 0.014); hiss(0.3, 0.05, 'highpass', 2600, 0.1); tone(520, 330, 0.16, 'triangle', 0.03, 0.3); }],
    // Элита со скакалкой: a whistle, and the end of the rope flies over; round it goes; it whips the ground; he has run under, a note higher each time; it winds them up; the ends lash out
    skpcall:  [500, () => { tone(1175, 1568, 0.12, 'sine', 0.03); tone(1568, 1175, 0.16, 'sine', 0.03, 0.15); hiss(0.2, 0.42, 'bandpass', 900, 0.05, 0.8); tone(240, 520, 0.36, 'triangle', 0.016, 0.24); }],
    skpgo:    [300, () => { hiss(0, 0.34, 'bandpass', 700, 0.05, 0.9); tone(180, 340, 0.3, 'triangle', 0.02); }],
    skpbeat0: [100, () => { hiss(0, 0.05, 'highpass', 2600, 0.12); hiss(0, 0.12, 'lowpass', 900, 0.1); tone(180, 70, 0.11, 'sine', 0.1); hiss(0.14, 0.4, 'bandpass', 620, 0.03, 0.9); }],
    skpbeat1: [100, () => { hiss(0, 0.05, 'highpass', 2300, 0.12); hiss(0, 0.12, 'lowpass', 800, 0.1); tone(160, 62, 0.11, 'sine', 0.1); hiss(0.14, 0.4, 'bandpass', 520, 0.03, 0.9); }],
    skpjump0: [120, () => { tone(784, 792, 0.16, 'triangle', 0.045); tone(1568, 1568, 0.12, 'sine', 0.016, 0.03); tone(588, 588, 0.06, 'square', 0.014); hiss(0, 0.16, 'bandpass', 1500, 0.03, 0.9); }],
    skpjump1: [120, () => { tone(988, 998, 0.16, 'triangle', 0.045); tone(1976, 1976, 0.12, 'sine', 0.016, 0.03); tone(741, 741, 0.06, 'square', 0.014); hiss(0, 0.16, 'bandpass', 2000, 0.03, 0.9); }],
    skpjump2: [120, () => { tone(1319, 1332, 0.16, 'triangle', 0.045); tone(2638, 2638, 0.12, 'sine', 0.016, 0.03); tone(989, 989, 0.06, 'square', 0.014); hiss(0, 0.16, 'bandpass', 2500, 0.03, 0.9); }],
    skpknot:  [300, () => { [0, 0.08, 0.15, 0.21, 0.26, 0.3].forEach((d, i) => { tone(300 + i * 90, 420 + i * 110, 0.06, 'sawtooth', 0.012, d); hiss(d, 0.05, 'bandpass', 1100 + i * 260, 0.06, 1.1); }); tone(260, 900, 0.36, 'triangle', 0.02); }],
    skplash:  [300, () => { hiss(0, 0.05, 'highpass', 3200, 0.2); hiss(0, 0.24, 'lowpass', 1100, 0.14); tone(140, 44, 0.3, 'sine', 0.16); hiss(0.1, 0.04, 'highpass', 2800, 0.12); [784, 988, 1319, 1568].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.026, 0.1 + i * 0.06)); }],
    // Элита-напёрсточница: she claps, tin comes down, it slides over the ground with a whirr, a sly question; a drum roll and a peal, a fist on a spring, a snigger
    stlup:    [400, () => { [0, 0.16, 0.32, 0.48].forEach((d, i) => { tone(320 + i * 70, 290 + i * 70, 0.05, 'square', 0.02, d); tone(640 + i * 140, 600 + i * 140, 0.04, 'triangle', 0.02, d); hiss(d, 0.03, 'lowpass', 1800, 0.05); }); tone(420, 700, 0.3, 'triangle', 0.012, 0.36); }],
    stllift:  [150, () => { tone(210, 330, 0.24, 'sawtooth', 0.006); tone(424, 640, 0.18, 'triangle', 0.01, 0.04); }],
    stlstep0: [100, () => { tone(170, 62, 0.16, 'sine', 0.12); tone(520, 470, 0.05, 'square', 0.024); tone(980, 900, 0.04, 'triangle', 0.02); hiss(0, 0.07, 'lowpass', 900, 0.1); }],
    stlstep1: [100, () => { tone(150, 56, 0.16, 'sine', 0.12); tone(440, 400, 0.05, 'square', 0.024); tone(840, 770, 0.04, 'triangle', 0.02); hiss(0, 0.07, 'lowpass', 800, 0.1); }],
    stlwood:  [70, () => { tone(620, 560, 0.04, 'square', 0.012); tone(1240, 1130, 0.03, 'triangle', 0.012); hiss(0, 0.02, 'bandpass', 1500, 0.03, 1.4); }],
    stlkick:  [200, () => { tone(760, 520, 0.07, 'square', 0.04); tone(1520, 1100, 0.06, 'triangle', 0.03); hiss(0, 0.05, 'lowpass', 2200, 0.12); tone(190, 80, 0.12, 'sine', 0.1); tone(900, 330, 0.4, 'triangle', 0.022, 0.06); tone(460, 170, 0.38, 'sawtooth', 0.007, 0.08); }],
    stlfall:  [250, () => { tone(120, 34, 0.42, 'sine', 0.2); hiss(0, 0.22, 'lowpass', 900, 0.2); [0.02, 0.07, 0.13, 0.22].forEach((d, i) => { tone(560 - i * 60, 500 - i * 60, 0.05, 'square', 0.022, d); hiss(d, 0.03, 'bandpass', 1700 - i * 200, 0.07, 1.2); }); [659, 880, 1175].forEach((f, i) => tone(f, f * 1.01, 0.16, 'triangle', 0.016, 0.24 + i * 0.07)); }],
    stloff:   [300, () => { tone(520, 260, 0.22, 'triangle', 0.022); [0.26, 0.34].forEach((d, i) => { tone(430 - i * 60, 380 - i * 60, 0.05, 'square', 0.02, d); hiss(d, 0.03, 'lowpass', 1500, 0.06); }); }],
    thbset:   [400, () => { [0, 0.12].forEach(d => hiss(d, 0.05, 'highpass', 1800, 0.07)); [[0.2, 523], [0.28, 622], [0.36, 740]].forEach(([d, f]) => tone(f, f, 0.07, 'square', 0.012, d)); tone(900, 240, 0.36, 'sine', 0.02, 0.2); }],
    thbdrop:  [300, () => { [0, 0.05, 0.1].forEach((d, i) => { hiss(d, 0.05, 'lowpass', 1600, 0.08); tone(1480 + i * 210, 1440 + i * 200, 0.2, 'triangle', 0.022, d); tone(2790 + i * 330, 2760 + i * 330, 0.12, 'sine', 0.012, d); tone(140, 60, 0.12, 'sine', 0.08, d); }); }],
    thbmix0:  [120, () => { hiss(0, 0.32, 'bandpass', 1300, 0.05, 1.4, 0.1); tone(392, 587, 0.26, 'triangle', 0.018); tone(784, 1175, 0.2, 'sine', 0.008, 0.06); }],
    thbmix1:  [120, () => { hiss(0, 0.3, 'bandpass', 1500, 0.05, 1.4, 0.1); tone(440, 659, 0.24, 'triangle', 0.018); tone(880, 1319, 0.18, 'sine', 0.008, 0.06); }],
    thbmix2:  [120, () => { hiss(0, 0.27, 'bandpass', 1700, 0.05, 1.4, 0.08); tone(494, 740, 0.22, 'triangle', 0.018); tone(988, 1480, 0.16, 'sine', 0.008, 0.05); }],
    thbmix3:  [120, () => { hiss(0, 0.24, 'bandpass', 1900, 0.05, 1.4, 0.08); tone(554, 831, 0.2, 'triangle', 0.018); tone(1109, 1661, 0.15, 'sine', 0.008, 0.05); }],
    thbask:   [400, () => { [[0, 659], [0.1, 587], [0.2, 622], [0.34, 932]].forEach(([d, f]) => { tone(f, f, 0.08, 'square', 0.013, d); tone(f / 2, f / 2, 0.08, 'triangle', 0.02, d); }); tone(932, 1047, 0.24, 'square', 0.012, 0.42); }],
    thbtick:  [120, () => { tone(2093, 2060, 0.05, 'triangle', 0.02); tone(1568, 1540, 0.06, 'triangle', 0.014, 0.07); hiss(0, 0.02, 'highpass', 3000, 0.03); }],
    thbwin:   [400, () => { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, f, 0.22, 'triangle', 0.028, i * 0.06); tone(f * 2, f * 2, 0.14, 'sine', 0.01, i * 0.06); }); hiss(0, 0.12, 'highpass', 2400, 0.06); tone(1760, 1740, 0.4, 'triangle', 0.014, 0.3); [0.34, 0.4, 0.46].forEach((d, i) => tone(2349 + i * 280, 2349 + i * 280, 0.07, 'square', 0.006, d)); }],
    thbhop:   [90, () => { tone(1500, 1440, 0.12, 'triangle', 0.02); tone(150, 70, 0.09, 'sine', 0.05); hiss(0, 0.04, 'lowpass', 1400, 0.04); }],
    thbhit0:  [90, () => { tone(1480, 1420, 0.16, 'triangle', 0.028); tone(2790, 2740, 0.1, 'sine', 0.012); tone(180, 58, 0.14, 'sine', 0.1); hiss(0, 0.06, 'lowpass', 1500, 0.08); }],
    thbhit1:  [90, () => { tone(1660, 1590, 0.16, 'triangle', 0.028); tone(3130, 3080, 0.1, 'sine', 0.012); tone(195, 62, 0.14, 'sine', 0.1); hiss(0, 0.06, 'lowpass', 1600, 0.08); }],
    thbhit2:  [90, () => { tone(1865, 1790, 0.16, 'triangle', 0.028); tone(3520, 3460, 0.1, 'sine', 0.012); tone(210, 66, 0.14, 'sine', 0.1); hiss(0, 0.06, 'lowpass', 1700, 0.08); }],
    thbmiss:  [300, () => { tone(140, 720, 0.12, 'square', 0.03); [0, 1, 2, 3, 4].forEach(i => tone(520 - i * 60, 300 - i * 30, 0.08, 'triangle', 0.026 - i * 0.004, 0.14 + i * 0.09)); hiss(0.1, 0.06, 'lowpass', 1300, 0.11); tone(150, 52, 0.2, 'sine', 0.1, 0.1); }],
    thblate:  [400, () => { [0, 0.1, 0.2, 0.34, 0.42].forEach((d, i) => { tone(740 - i * 45, 560 - i * 40, 0.08, 'square', 0.014, d); tone(370 - i * 22, 280 - i * 20, 0.08, 'triangle', 0.022, d); }); hiss(0, 0.3, 'bandpass', 1800, 0.03, 1, 0.1); }],
    thbgone:  [300, () => { hiss(0, 0.3, 'bandpass', 1500, 0.04, 1, 0.1); tone(1480, 1760, 0.2, 'triangle', 0.014); tone(1200, 1500, 0.2, 'triangle', 0.01, 0.06); }],
    mntwind:  [250, () => { hiss(0, 0.5, 'bandpass', 900, 0.05, 0.8, 0.2); tone(196, 262, 0.4, 'triangle', 0.03); }],
    mntroll:  [250, () => { hiss(0, 0.22, 'bandpass', 1500, 0.1, 0.8); hiss(0.2, 0.06, 'highpass', 1800, 0.09); tone(120, 60, 0.18, 'sine', 0.09, 0.18); }],
    mntlie:   [400, () => { [[0, 392], [0.12, 392], [0.24, 523]].forEach(([d, f]) => { tone(f, f, 0.13, 'sawtooth', 0.018, d); tone(f * 2, f * 2, 0.1, 'triangle', 0.014, d); }); }],
    mntback:  [250, () => { hiss(0, 0.4, 'bandpass', 1100, 0.04, 0.8); }],
    mntsoft:  [70, () => { hiss(0, 0.06, 'lowpass', 700, 0.045); tone(170, 110, 0.06, 'sine', 0.03); }],
    mntpull:  [200, () => { hiss(0, 0.16, 'highpass', 2200, 0.1); hiss(0.05, 0.2, 'bandpass', 900, 0.08, 1); tone(180, 620, 0.16, 'triangle', 0.045); tone(130, 48, 0.24, 'sine', 0.12, 0.1); }],
    mntfall0: [150, () => { tone(210, 90, 0.12, 'sine', 0.08, 0.08); hiss(0.08, 0.08, 'lowpass', 900, 0.05); }],
    mntfall1: [150, () => { [0.06, 0.13, 0.2].forEach((d, i) => { tone(230 - i * 22, 88, 0.12, 'sine', 0.075, d); hiss(d, 0.07, 'lowpass', 900, 0.045); }); }],
    mntfall2: [150, () => { [0.05, 0.1, 0.16, 0.22, 0.29, 0.37].forEach((d, i) => { tone(250 - i * 20, 84, 0.12, 'sine', 0.075, d); hiss(d, 0.07, 'lowpass', 900, 0.045); }); }],
    mntslip0: [80, () => { tone(700, 1050, 0.08, 'sine', 0.022); tone(170, 80, 0.1, 'sine', 0.06, 0.08); }],
    mntslip1: [80, () => { tone(780, 1160, 0.08, 'sine', 0.022); tone(190, 86, 0.1, 'sine', 0.06, 0.08); }],
    mntslip2: [80, () => { tone(860, 1290, 0.08, 'sine', 0.022); tone(210, 92, 0.1, 'sine', 0.06, 0.08); }],
    mntgone:  [300, () => { hiss(0, 0.5, 'lowpass', 1100, 0.05, 0.8); tone(420, 210, 0.4, 'triangle', 0.02); }],
    // Надутая элита: rubber squeaks as she fills, higher each time; blows bounce off her; a kick, foes bowled over, the bang; the air hisses, whistles out, and she flops down
    blnpuff1: [150, () => { tone(260, 390, 0.13, 'triangle', 0.03); hiss(0, 0.1, 'bandpass', 1700, 0.014, 2); }],
    blnpuff2: [150, () => { tone(340, 520, 0.13, 'triangle', 0.03); hiss(0, 0.1, 'bandpass', 2100, 0.014, 2); }],
    blnpuff3: [150, () => { tone(450, 700, 0.14, 'triangle', 0.032); hiss(0, 0.1, 'bandpass', 2600, 0.014, 2); }],
    blntap:   [70, () => { tone(520, 300, 0.07, 'sine', 0.022); tone(1040, 620, 0.04, 'triangle', 0.006); }],
    blnfull:  [300, () => { tone(300, 960, 0.2, 'triangle', 0.034); [0.18, 0.27, 0.36].forEach((d, i) => tone(720 + i * 90, 880 + i * 90, 0.08, 'sine', 0.026, d)); }],
    blnkick:  [200, () => { hiss(0, 0.07, 'lowpass', 900, 0.09); tone(150, 52, 0.16, 'sine', 0.13); tone(260, 760, 0.3, 'triangle', 0.028, 0.04); }],
    blnbowl0: [80, () => { tone(620, 380, 0.08, 'triangle', 0.028); hiss(0, 0.05, 'bandpass', 1500, 0.03, 1); }],
    blnbowl1: [80, () => { tone(700, 430, 0.08, 'triangle', 0.028); hiss(0, 0.05, 'bandpass', 1700, 0.03, 1); }],
    blnbang:  [250, () => { hiss(0, 0.05, 'highpass', 1600, 0.14); hiss(0.01, 0.26, 'lowpass', 1200, 0.08); tone(420, 60, 0.2, 'square', 0.035); tone(110, 40, 0.3, 'sine', 0.1); }],
    blnhiss:  [250, () => { hiss(0, 0.42, 'highpass', 3600, 0.03, 0.8, 0.02); tone(900, 1240, 0.4, 'sine', 0.008); }],
    blnzip:   [150, () => { tone(620, 210, 0.36, 'sawtooth', 0.022); [0, 0.06, 0.12, 0.18, 0.24].forEach((d, i) => tone(300 - i * 26, 210 - i * 18, 0.05, 'square', 0.014, d)); hiss(0, 0.3, 'bandpass', 2400, 0.022, 0.8); }],
    blnflat:  [300, () => { tone(320, 90, 0.34, 'triangle', 0.024); hiss(0.05, 0.3, 'lowpass', 700, 0.03); }],
    toyburst: [300, () => { tone(180, 940, 0.16, 'sawtooth', 0.026); tone(940, 140, 0.5, 'triangle', 0.026, 0.1); hiss(0, 0.2, 'bandpass', 2400, 0.03, 0.8); for (let i = 0; i < 6; i++) tone(520 - i * 50, 720 - i * 64, 0.07, 'triangle', 0.014, 0.18 + i * 0.07); [2093, 2637, 1760, 2349].forEach((f, i) => tone(f, f * 0.96, 0.08, 'square', 0.004, 0.32 + i * 0.09)); }],   // the spring breaks: boing, and the cogs come down
    toyspin:  [200, () => { tone(230, 430, 0.26, 'triangle', 0.016); tone(430, 260, 0.26, 'triangle', 0.013, 0.26); hiss(0, 0.5, 'bandpass', 1100, 0.016, 1.2); }],   // she whirls off
    toybump:  [70, () => { tone(150, 80, 0.09, 'square', 0.014); hiss(0, 0.05, 'bandpass', 1400, 0.018, 1); }],   // into somebody
    toystop:  [400, () => { [0, 0.16, 0.28, 0.38, 0.46, 0.52].forEach((d, i) => tone(360 - i * 30, 310 - i * 30, 0.05, 'triangle', 0.014, d)); tone(120, 50, 0.2, 'sine', 0.04, 0.6); hiss(0.6, 0.12, 'lowpass', 500, 0.03, 0.8); }],   // wobbles like a dropped coin and topples
    swapup:   [500, () => { tone(262, 740, 0.8, 'triangle', 0.013); tone(740, 262, 0.8, 'triangle', 0.013); for (let i = 0; i < 7; i++) tone(1110 + (i % 2) * 370, 1240 + (i % 2) * 80, 0.05, 'sine', 0.004 + i * 0.0008, 0.06 + i * 0.11); }],   // Элита-подменыш winds up: one voice climbs as the other sinks, sparks run along the threads
    swapgo:   [300, () => { puff(0.3, 0.02); tone(300, 1250, 0.32, 'sine', 0.022); tone(1250, 300, 0.32, 'sine', 0.018, 0.02); }],   // they fly past each other
    swapland: [300, () => { tone(150, 62, 0.14, 'sine', 0.05); tone(110, 48, 0.18, 'sine', 0.04, 0.06); [988, 740, 988].forEach((f, i) => tone(f, f, 0.09, 'triangle', 0.008, 0.05 + i * 0.05)); }],   // and come down: two thuds, a turned-about chime
    swapsnap: [300, () => { tone(1400, 380, 0.09, 'sawtooth', 0.014); tone(1050, 300, 0.1, 'sawtooth', 0.012, 0.05); [0, 0.09, 0.18, 0.27].forEach((d, i) => tone(520 - i * 60, 420 - i * 60, 0.08, 'triangle', 0.009, 0.14 + d)); }],   // the threads snap, and it reels
    leechon:  [900, () => { tone(320, 140, 0.22, 'sine', 0.02); tone(640, 280, 0.18, 'triangle', 0.006, 0.02); puff(0.16, 0.01); }],   // Элита-пиявка latches on to his light: a low wet pull
    leechsip: [400, () => { tone(260, 150, 0.09, 'sine', 0.014); tone(1400, 1900, 0.05, 'sine', 0.003, 0.04); }],   // and each sip: a soft gulp, a glint of the light going
    leechspill: [400, () => { tone(180, 90, 0.12, 'sine', 0.02); [1319, 1568, 1976, 2349, 1760].forEach((f, i) => tone(f, f * 0.98, 0.16, 'triangle', 0.008, 0.04 + i * 0.045)); puff(0.18, 0.01); }],   // it falls: the drunk light spills out, a glassy cascade
    burrshed: [500, () => { puff(0.3, 0.02); for (let i = 0; i < 3; i++) tone(500 - i * 90, 300 - i * 60, 0.09, 'triangle', 0.006, i * 0.08); }],   // its elite fell: the burrs drop off him, patter
    hurlland: [250, () => { tone(90, 40, 0.18, 'square', 0.03); puff(0.16, 0.02); tone(300, 120, 0.06, 'triangle', 0.01, 0.01); }],   // it comes down: a thud and a puff of dust
    gyrehit:  [200, () => { tone(120, 60, 0.12, 'square', 0.03); tone(260, 140, 0.06, 'triangle', 0.012); }],
    // Страшная личина: a foe takes fright: a short rising yelp over a hollow wooden knock
    fright:   [180, () => { tone(520, 1180, 0.09, 'square', 0.012); tone(160, 120, 0.06, 'triangle', 0.02); tone(1400, 1900, 0.05, 'sine', 0.006, 0.05); }],
    twinpop:  [90, () => { tone(1100, 420, 0.08, 'sine', 0.016); tone(2200, 1600, 0.05, 'triangle', 0.005, 0.01); }],
    shadeup: [300, () => { tone(60, 180, 0.32, 'sawtooth', 0.02); tone(140, 420, 0.28, 'sine', 0.025, 0.05); tone(1800, 900, 0.12, 'triangle', 0.006, 0.18); }],
    // «Тень по пятам»: the shadow is nearly on a hero who stands still: a cold falling whisper; when it catches him, a hollow thud and a sigh
    heelnear: [1500, () => { tone(660, 330, 0.5, 'sine', 0.012); tone(990, 470, 0.45, 'triangle', 0.006, 0.05); tone(110, 82, 0.6, 'sine', 0.03, 0.1); }],
    hungerlow: [2000, () => { tone(92, 68, 0.38, 'sawtooth', 0.012); tone(130, 92, 0.32, 'triangle', 0.012, 0.14); tone(84, 60, 0.3, 'sawtooth', 0.008, 0.3); }],   // «Голодный край»: the belly growls as the bar runs low
    starving: [2000, () => { tone(70, 48, 0.65, 'sawtooth', 0.018); tone(440, 330, 0.22, 'square', 0.004, 0.08); tone(330, 250, 0.22, 'square', 0.004, 0.3); }],   // empty: a deep growl and a warning
    starve: [450, () => { tone(130, 62, 0.13, 'sine', 0.032); tone(70, 50, 0.16, 'sawtooth', 0.006, 0.02); }],   // a bite of hunger
    sated: [900, () => { tone(520, 780, 0.12, 'triangle', 0.012); tone(780, 1040, 0.1, 'sine', 0.007, 0.06); }],   // fed again off empty
    heelhit: [350, () => { tone(140, 50, 0.2, 'sine', 0.08); tone(300, 120, 0.3, 'sawtooth', 0.015, 0.02); tone(820, 260, 0.35, 'triangle', 0.008, 0.06); }],
    lull: [700, () => { tone(880, 880, 0.35, 'sine', 0.011); tone(1320, 1320, 0.3, 'sine', 0.007, 0.07); }],
    // Загнанный зверь: health has dropped under half and the hero turns fierce: two heartbeats and a low growl
    beast: [900, () => { tone(78, 40, 0.12, 'sine', 0.07); tone(70, 38, 0.13, 'sine', 0.05, 0.17); tone(98, 70, 0.55, 'sawtooth', 0.02, 0.32); tone(196, 140, 0.45, 'square', 0.007, 0.34); }],
    omenTaken: [400, () => { [392, 587, 784].forEach((f, i) => tone(f, f, 0.25, 'triangle', 0.035, i * 0.06)); }],
    cat:     [600, () => { tone(560, 860, 0.08, 'triangle', 0.016); tone(860, 470, 0.24, 'triangle', 0.016, 0.08); tone(1120, 760, 0.16, 'sine', 0.005, 0.09); puff(0.04, 0.004); }],   // Чёрная кошка: a meow as she darts across
    cattrip: [120, () => { puff(0.07, 0.01); tone(170, 85, 0.09, 'sine', 0.016); tone(1500, 1900, 0.05, 'triangle', 0.004, 0.06); }],   // a foe trips on her trail: a thud and a twinkle
    strew:   [110, () => { tone(1760, 2640, 0.09, 'triangle', 0.014); tone(880, 440, 0.12, 'sine', 0.012, 0.02); puff(0.08, 0.006); }],   // Россыпь: a crystal flares underfoot
    reap:    [150, () => { tone(520, 140, 0.16, 'sawtooth', 0.025); tone(1400, 700, 0.08, 'triangle', 0.012, 0.03); }],   // Жатва: a foe bursts
    gleam:   [200, () => { tone(2400, 900, 0.16, 'sawtooth', 0.012, 0.3); tone(1600, 2400, 0.3, 'sine', 0.02, 0.3); tone(90, 60, 0.5, 'triangle', 0.025, 0.32); }],   // Зарница: after the level chime, a bright crackle and a far soft rumble
    evolve:  [500, () => { [262, 392, 523, 784, 1046, 1568].forEach((f, i) => tone(f, f, 0.18, 'square', 0.045, i * 0.07)); }],
    elite:   [500, () => tone(300, 150, 0.4, 'square', 0.04)],
    fatetick:[40, () => { tone(1250, 1100, 0.025, 'square', 0.012); tone(330, 300, 0.03, 'triangle', 0.014); }],   // «Жребий»: the frame hops on a card, a wooden tick
    fateland:[300, () => { tone(660, 660, 0.06, 'triangle', 0.03); tone(990, 990, 0.08, 'triangle', 0.028, 0.06); tone(1320, 1320, 0.16, 'sine', 0.026, 0.12); }],   // and stops: three rising chimes
    pick:    [150, () => { tone(880, 880, 0.05, 'square', 0.03); tone(1319, 1319, 0.12, 'triangle', 0.035, 0.04); }],   // a card is taken
    rolltick:[60, () => tone(1900, 1700, 0.02, 'square', 0.008)],   // the results roll up
    rolldone:[300, () => { tone(1319, 1319, 0.08, 'triangle', 0.03); tone(1976, 1976, 0.2, 'triangle', 0.025, 0.06); }],
    elitedown: [400, () => {   // an elite falls: a crunch, then its crown rings up
      tone(320, 60, 0.28, 'square', 0.045); tone(90, 40, 0.35, 'sine', 0.07);
      [659, 784, 988].forEach((f, i) => tone(f, f, i === 2 ? 0.25 : 0.1, 'triangle', 0.035, 0.1 + i * 0.07));
      tone(1976, 2093, 0.18, 'sine', 0.012, 0.32);
    }],
    chest:   [200, () => { tone(150, 80, 0.12, 'square', 0.05); tone(600, 900, 0.06, 'triangle', 0.02, 0.05); }],   // picked up: a heavy thunk
    // Сундук стража picked up: an iron clank over the thunk, a low ring, and a little run of gold
    bigchest: [300, () => { tone(90, 55, 0.22, 'square', 0.04); tone(1250, 1180, 0.4, 'sine', 0.014, 0.02); tone(1880, 1800, 0.3, 'sine', 0.008, 0.03); [784, 988, 1175].forEach((f, i) => tone(f, f, 0.1, 'triangle', 0.02, 0.12 + i * 0.06)); }],
    chestshake: [300, () => { [0, 0.14, 0.26, 0.36, 0.44].forEach((d, i) => { tone(320 + i * 70, 200 + i * 50, 0.05, 'square', 0.025, d); tone(1400 + i * 200, 900, 0.03, 'triangle', 0.012, d + 0.01); }); }],   // the lid rattles
    chestopen: [300, () => { tone(90, 50, 0.25, 'sawtooth', 0.04); [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.05, 0.04 + i * 0.07)); [1568, 2093, 2637].forEach((f, i) => tone(f, f * 1.02, 0.3, 'sine', 0.02, 0.4 + i * 0.05)); }],
    evoopen: [300, () => { tone(70, 40, 0.4, 'sawtooth', 0.05); [262, 392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f, 0.22, 'square', 0.04, 0.05 + i * 0.08)); [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, f * 1.03, 0.4, 'sine', 0.025, 0.6 + i * 0.06)); }],
    boss:    [500, () => { tone(90, 50, 0.8, 'sawtooth', 0.07); tone(120, 60, 0.8, 'square', 0.04, 0.1); }],
    // Страж в ярости: a stone throat rising to a roar that breaks with a crack, a rumble under it
    guardrage:[600, () => { tone(70, 150, 0.35, 'sawtooth', 0.045); tone(150, 48, 0.6, 'sawtooth', 0.055, 0.3); tone(950, 160, 0.12, 'square', 0.018, 0.3); tone(62, 34, 0.8, 'sine', 0.08, 0.3); }],
    bossin:  [500, () => { tone(60, 95, 0.55, 'sawtooth', 0.06); tone(120, 80, 0.7, 'square', 0.03, 0.08); tone(78, 30, 0.5, 'sine', 0.1); }],   // it comes into view: a growl
    bossdown:[500, () => {   // the guardian falls: a deep boom, stone crumbling, then a rising call as the world catches up
      tone(400, 40, 0.6, 'square', 0.06); tone(95, 32, 0.9, 'sine', 0.1);
      [0.05, 0.13, 0.2, 0.29, 0.37].forEach((d, i) => tone(260 - i * 30, 120 - i * 15, 0.06, 'square', 0.022, d));
      [392, 494, 587, 784].forEach((f, i) => tone(f, f, i === 3 ? 0.4 : 0.18, 'triangle', 0.045, 0.5 + i * 0.09));
    }],
    swarm:   [500, () => { tone(600, 200, 0.4, 'triangle', 0.04); }],
    gameover:[500, () => { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.98, 0.25, 'square', 0.05, i * 0.2)); }],
  };

  let songBus = null, gemStep = 0, gemAt = -1;
  let wispStep = 0;   // Болотные огни: the lights caught in this chain, for the rising notes
  const WISP_SCALE = [659, 740, 831, 988, 1109];
  let streakN = 0;   // Серия: marks the running streak has reached
  let poiseN = 0;   // Без царапины: how many sparks have ticked since the ring last broke or filled
  const GEM_SCALE = [880, 988, 1109, 1319, 1480, 1760, 1976, 2217];   // A major pentatonic, two octaves
  const TWANG = [587, 659, 784, 880, 988, 784, 659];   // Серебряная нить's strings: up a pentatonic run and back
  let twangN = 0;

  // The mix. In a thick fight hits, kills, crystals and shots come 40 times a second; at full volume they turn into a
  // buzz that buries the music and the sounds that matter. So the small ones (BUSY) are counted as they play and
  // share a level that falls as they crowd (their summed loudness stays about where a dozen a second would be),
  // and they each get a slightly different pitch so the stream doesn't drone on one note. A sound that matters
  // (CUE: a wound, a level, a chest, a guardian, the heart at low health) hushes them for a moment so it is heard.
  const BUSY = new Set(['papcrease0', 'papcrease1', 'papdove0', 'papdove1', 'papdove2', 'pappeck0', 'pappeck1', 'paploop', 'rubcuff0', 'rubcuff1', 'rubcuff2', 'rubbash0', 'rubbash1', 'rubbash2', 'muhbuzz0', 'muhbuzz1', 'muhbuzz2', 'muhpop', 'muhsit', 'muhgo', 'kchhit0', 'kchcreak', 'pnksat', 'phoset', 'phoaim', 'phosmile', 'pholock', 'phopack', 'phoprint0', 'phoprint1', 'phoprint2', 'phoprint3', 'phoprint4', 'rodland0', 'rodland1', 'rodland2', 'rodland3', 'rodland4', 'rodland5', 'rodland6', 'rodland7', 'rodplop', 'divelbow', 'divpop1', 'divpop2', 'divpop3', 'divpop4', 'divpop5', 'divpop6', 'divpop7', 'divpop8', 'divpop9', 'panthud0', 'panthud1', 'panslap0', 'pantoss0', 'pantoss1', 'pantoss2', 'pantoss3', 'panfry', 'dsypet0', 'dsypet1', 'dsypet2', 'dsypet3', 'dsypet4', 'dsypet5', 'dsysplash', 'dsygrab', 'emlhit0', 'emlhit1', 'emlhit2', 'emlpail', 'emlsplash', 'emlchop', 'emlrun', 'krvbowl', 'wrmhop', 'wrmtick0', 'wrmtick1', 'wrmtick2', 'wrmtick3', 'wrmtick4', 'gspear0', 'gspear1', 'gspear2', 'gspear3', 'gspear4', 'gspear5', 'gspear6', 'gspear7', 'gspwrong0', 'gspwrong1', 'gspwrong2', 'gspwrong3', 'gspwrong4', 'gspwrong5', 'gspwrong6', 'gspwrong7', 'gspscold0', 'gspscold1', 'gspscold2', 'seapop0', 'seapop1', 'seapop2', 'seapop3', 'seapop4', 'seapop5', 'seapop6', 'seapop7', 'scpbump0', 'scpbump1', 'scpbump2', 'scpbump3', 'scpbump4', 'scpbump5', 'oxoburn', 'oxox0', 'oxoo0', 'oxoo1', 'oxogo', 'slmfly0', 'slmfly1', 'slmfly2', 'slmfly3', 'slmmore', 'slmsnore', 'koshop0', 'koshop1', 'koshop2', 'kosmark', 'kosrip0', 'kosrip1', 'kosrip2', 'trlclack', 'trlhit0', 'trlhit1', 'trlhit2', 'trlhit3', 'kntplop0', 'kntplop1', 'kntplop2', 'kntplop3', 'weptrip0', 'weptrip1', 'weptrip2', 'weptrip3', 'weptrip4', 'weptrip5', 'uzdclop0', 'uzdclop1', 'uzdtrod0', 'uzdtrod1', 'uzdtrod2', 'uzdtrod3', 'uzdtrod4', 'uzdtrod5', 'lshstep0', 'lshstep1', 'lshstep2', 'lshcrush', 'lshover', 'rshake0', 'rshake1', 'rshfall0', 'rshfall1', 'rshfall2', 'rshmiss', 'rshend', 'rshthud0', 'rshthud1', 'rshgo', 'eglturn0', 'eglturn1', 'eglrattle', 'btrstab0', 'btrstab1', 'btrstab2', 'btrblock', 'btrfall', 'btrwash', 'btrrow', 'jsttrod', 'jstclop', 'cufbreak0', 'cufbreak1', 'cufbreak2', 'cufbreak3', 'cufbreak4', 'cufbreak5', 'cufbreak6', 'cufbreak7', 'brsrub0', 'brsrub1', 'brsrub2', 'zhmcatch0', 'zhmcatch1', 'zhmcatch2', 'zhmcatch3', 'zhmcatch4', 'zhmcatch5', 'zhmcatch6', 'zhmclap', 'crkrap0', 'crkrap1', 'crkrap2', 'crkrap3', 'crkrap4', 'crkrap5', 'crkcut0', 'crkcut1', 'sklroll', 'sklflat0', 'sklflat1', 'sklflat2', 'skltake0', 'skltake1', 'skltake2', 'skltake3', 'skltake4', 'sklback', 'sklcatch', 'sklend', 'sklslice0', 'sklslice1', 'gstcrumb0', 'gstcrumb1', 'gstcrumb2', 'dvohit0', 'dvohit1', 'dvohit2', 'dvobat0', 'dvobat1', 'dvobat2', 'dvobat3', 'dvobat4', 'dvobat5', 'dvobeat', 'dvopop', 'lachook', 'lacland', 'krshit', 'krsride', 'krseat', 'hdgtear', 'hdgwilt', 'skpgo', 'skpbeat0', 'skpbeat1', 'moltag0', 'moltag1', 'moltag2', 'moltag3', 'moltag4', 'moltag5', 'moltag6', 'molgrow', 'kolpin0', 'kolpin1', 'kolpin2', 'kolpin3', 'kolpin4', 'kolpin5', 'kolbowl0', 'kolbowl1', 'kolbowl2', 'uhvjab', 'uhvhit0', 'uhvhit1', 'uhvhit2', 'uhvtake0', 'uhvtake1', 'uhvtake2', 'uhvtake3', 'uhvtake4', 'uhvland0', 'uhvblock', 'uhvin0', 'uhvin1', 'uhvin2', 'uhvin3', 'uhvin4', 'dwnhiss0', 'dwnhiss1', 'dwnhiss2', 'mlkin0', 'mlkin1', 'mlkin2', 'mlkout0', 'mlkout1', 'mlkout2', 'mlkdrop', 'mlkflow', 'lodstick', 'lodbonk', 'lodclink', 'vlthop0', 'vlthop1', 'vlthop2', 'vlthop3', 'vltland', 'stllift', 'stlstep0', 'stlstep1', 'stlwood', 'pythop0', 'pythop1', 'pythop2', 'pavstep0', 'pavstep1', 'bowdraw', 'bowfull', 'bowloose0', 'bowloose1', 'bowhit0', 'bowhit1', 'bowhit2', 'bowstick', 'bowback', 'snzfoe0', 'snzfoe1', 'snzfoe2', 'snzfoe3', 'kasblub0', 'kasblub1', 'kasblub2', 'kaslid', 'swnhit0', 'swnhit1', 'spdjug0', 'spdjug1', 'spdjug2', 'spdtick', 'spdhop0', 'spdhop1', 'spdhop2', 'thbhop', 'thbhit0', 'thbhit1', 'thbhit2', 'mitshot', 'mitout0', 'mitout1', 'mitout2', 'mithit0', 'mithit1', 'mithit2', 'mitdrop', 'bynfull0', 'bynfull1', 'bynhit0', 'bynhit1', 'bynhit2', 'bynoff', 'grdset', 'grdthrow', 'grdline', 'grdshot', 'grdback', 'grdstamp', 'crnflap0', 'crnflap1', 'crnhit0', 'crnhit1', 'crnhit2', 'crnshot', 'sauroll0', 'sauroll1', 'sauroll2', 'sauhit0', 'sauhit1', 'sauhit2', 'saushot', 'anvhit0', 'anvlock0', 'chmopen0', 'chmopen1', 'chmopen2', 'chmdunk0', 'chmdunk1', 'chmdunk2', 'chmgems', 'mntsoft', 'mntslip0', 'mntslip1', 'mntslip2', 'clewwind0', 'clewwind1', 'clewwind2', 'clewwind3', 'clewbump', 'clewtrip0', 'clewtrip1', 'clewhit0', 'clewhit1', 'clewhit2', 'domup0', 'domup1', 'domup2', 'domup3', 'domfall0', 'domfall1', 'domfall2', 'domfall3', 'domfall4', 'domfall5', 'domfall6', 'domfall7', 'domglass0', 'domglass1', 'domglass2', 'domglass3', 'domglass4', 'domglass5', 'domglass6', 'domglass7', 'domchip', 'turjoin0', 'turjoin1', 'turjoin2', 'turjoin3', 'turjoin4', 'turbeat0', 'turbeat1', 'turfall0', 'turfall1', 'turfall2', 'turfall3', 'turfall4', 'vlkcut0', 'vlkcut1', 'vlkcut2', 'vlkcut3', 'vlkcut4', 'sawsit0', 'sawsit1', 'sawsit2', 'sawsit3', 'sawland0', 'sawland1', 'sawland2', 'grfhit0', 'grfhit1', 'grfhit2', 'blntap', 'blnbowl0', 'blnbowl1', 'combcatch0', 'combcatch1', 'combcatch2', 'combshot0', 'combshot1', 'kubarhit0', 'kubarhit1', 'kubarhit2', 'kubargrind', 'kubarslow', 'lgsolo', 'lgjump', 'stovegulp0', 'stovegulp1', 'stovegulp2', 'stovegulp3', 'loafland', 'coalhit', 'laphit0', 'laphit1', 'laphit2', 'laphit3', 'yawn0', 'yawn1', 'yawn2', 'nap0', 'nap1', 'napwake', 'gildtouch0', 'gildtouch1', 'gildtouch2', 'gildoff', 'gildburst0', 'gildburst1', 'gildburst2', 'snakecrunch0', 'snakecrunch1', 'snakecrunch2', 'snakegraze', 'snakering', 'snakebite', 'irisgulp0', 'irisgulp1', 'irisgulp2', 'irisplop0', 'irisplop1', 'irisplop2', 'frogcroak0', 'frogcroak1', 'frogcroak2', 'frogback', 'clothdish0', 'clothdish1', 'clothdish2', 'clothsit', 'clothmunch0', 'clothmunch1', 'clothmunch2', 'clothgrab0', 'clothgrab1', 'clothgrab2', 'mimecut', 'mimeting', 'mimewaltz0', 'mimewaltz1', 'mimewaltz2', 'gatechip', 'doorin', 'doorout', 'beadslip0', 'beadslip1', 'beadslip2', 'beadget0', 'beadget1', 'beadget2', 'talebite', 'talesnap', 'taleflap', 'talehop', 'luchbite0', 'luchbite1', 'luchbite2', 'luchtick', 'luchsnap', 'pilehit0', 'pilehit1', 'pilehit2', 'pilemore', 'ferntwine', 'fernbloom0', 'fernbloom1', 'fernbloom2', 'castlehop', 'castlecrush', 'hutstep', 'hutkick', 'huthop', 'matknock', 'matburst', 'vankatock', 'vankahit', 'vankahit2', 'solokick', 'jig0', 'jig1', 'jig2', 'jig3', 'jig4', 'jig5', 'jig6', 'jig7', 'cometmote', 'comethit', 'salset', 'salup', 'salburst0', 'salburst1', 'salburst2', 'salhit', 'goosehit', 'bkhhit', 'toybump', 'yokehit', 'scrap', 'needlein', 'swordswing', 'swordhit', 'swordclang', 'smanroll', 'smanbump', 'smanthrow', 'smanhit', 'smanbury', 'glassjump', 'glasshit', 'harehit', 'seinegrab', 'seinehum', 'veil', 'harvcut', 'augerbite', 'crownshot', 'crownsplit', 'lassogo', 'lassospin', 'lassothrow', 'lassoland', 'weaselscoop', 'bubpop', 'bubble', 'stakehit', 'skate', 'jetfoe', 'caravanpack', 'sunfoe', 'jolt', 'veinchip', 'quarrelfoe', 'siegeaim', 'kitecut', 'chalkshot', 'saplit', 'sapplant', 'saptrip', 'restless', 'temper', 'gyrechip', 'gyrebreak', 'ravendive', 'ravenpeck', 'ravenexec', 'murkfound', 'umbrahit', 'coneup', 'conethrow', 'conebounce', 'conerest', 'blast', 'twang', 'soulin', 'flint', 'millcrush', 'pendcut', 'pendswing', 'twinpop', 'sagedouble', 'ram', 'beego', 'bsting', 'salamander', 'hit', 'crithit', 'kill', 'powder', 'gem', 'shoot', 'coin', 'rune', 'runeburst', 'flare', 'zap', 'cast', 'castup', 'draw', 'loose', 'throw', 'bite', 'leap', 'pounce',
    'cut', 'clank', 'crush', 'strew', 'cattrip', 'zodstar1', 'zodstar2', 'zodstar3', 'zodstar4', 'propbreak', 'idolshot', 'sling', 'ricochet', 'meteor', 'swallow', 'gulp', 'dewsnap', 'reap', 'sickle', 'bladeswing', 'prism', 'hammerup', 'hammer', 'thorns', 'gust', 'blowoff', 'wellopen', 'wellburst', 'block', 'flailhit', 'flailhitr', 'flailswish', 'allyshot', 'vinelatch', 'vinesip', 'vinesnap', 'disc', 'discglance', 'charmglance', 'charmchip', 'fright']);
  const WOBBLE = { papopen: 0.06, papcrease0: 0.08, papcrease1: 0.08, papplane: 0.05, paploop: 0.05, papdove0: 0.06, papdove1: 0.06, papdove2: 0.06, pappeck0: 0.1, pappeck1: 0.1, papsink: 0.07, rubcuff0: 0.08, rubcuff1: 0.08, rubcuff2: 0.08, rubbash0: 0.1, rubbash1: 0.1, rubbash2: 0.1, muhbuzz0: 0.08, muhbuzz1: 0.08, muhbuzz2: 0.08, muhgo: 0.06, muhsit: 0.08, muhslap0: 0.07, muhslap1: 0.07, muhslap2: 0.07, muhpop: 0.16, muhhe: 0.08, muhfall: 0.05, hossting: 0.08, hosleak: 0.12, hoshiss: 0.1, hosrun: 0.04, hoswhiz: 0.14, hosset: 0.03, kchhit0: 0.08, kchhit1: 0.06, kchhit2: 0.05, kchcreak: 0.06, kchhee: 0.06, pnksat: 0.1, phoprint0: 0.03, phoprint1: 0.03, phoprint2: 0.03, phoprint3: 0.03, phoprint4: 0.03, phosmile: 0.05, rodland0: 0.03, rodland1: 0.03, rodland2: 0.03, rodland3: 0.03, rodland4: 0.03, rodland5: 0.03, rodland6: 0.03, rodland7: 0.03, rodcast: 0.05, rodplop: 0.06, divelbow: 0.08, divloose: 0.04, divready: 0.05, divstick1: 0.015, divstick2: 0.015, divstick3: 0.015, divstick4: 0.015, panfry: 0.06, panlump: 0.06, panthud0: 0.08, panthud1: 0.08, pantoss0: 0.02, pantoss1: 0.02, pantoss2: 0.02, pantoss3: 0.02, panmiss: 0.06, panslap0: 0.07, panslap1: 0.05, pansunny: 0.02, dsysplash: 0.1, dsygrab: 0.08, emlhit0: 0.08, emlhit1: 0.08, emlhit2: 0.08, emlpail: 0.1, emlsplash: 0.12, emlchop: 0.08, emlrun: 0.08, mumthrow: 0.06, mummiss: 0.04, mumtie: 0.04, mumtrip: 0.1, mumlaugh: 0.05, mumtear: 0.04, krvbowl: 0.08, krvhit0: 0.03, krvhit1: 0.03, krvhit2: 0.03, wrmhop: 0.08, gspwrong0: 0.05, gspwrong1: 0.05, gspwrong2: 0.05, gspwrong3: 0.05, gspwrong4: 0.05, gspwrong5: 0.05, gspwrong6: 0.05, gspwrong7: 0.05, gspscold0: 0.05, gspscold1: 0.05, gspscold2: 0.05, gsppluck: 0.06, seapop0: 0.03, seapop1: 0.03, seapop2: 0.03, seapop3: 0.03, seapop4: 0.03, seapop5: 0.03, seapop6: 0.03, seapop7: 0.03, seawave0: 0.04, seawave1: 0.04, seawave2: 0.04, scpslip1: 0.02, scpslip2: 0.02, scpslip3: 0.02, scpslip4: 0.02, scpbump0: 0.07, scpbump1: 0.07, scpbump2: 0.07, scpbump3: 0.07, scpbump4: 0.07, scpbump5: 0.07, scploose: 0.04, oxogo: 0.05, oxoburn: 0.1, oxox0: 0.02, oxox1: 0.02, oxox2: 0.02, oxox3: 0.02, oxox4: 0.02, oxoo0: 0.06, oxoo1: 0.06, oxoline: 0.06, oxobig: 0.04, oxotie: 0.04, oxolost: 0.05, slmstep0: 0.06, slmstep1: 0.06, koshop0: 0.06, koshop1: 0.06, koshop2: 0.06, kosmark: 0.09, kosrip0: 0.08, kosrip1: 0.08, kosrip2: 0.08, ermjump: 0.04, ermland: 0.05, ermshut: 0.03, ermtip: 0.04, ermbowl: 0.09, ermtrip: 0.03, trlclack: 0.07, trlflip: 0.02, trlsmash: 0.05, trlouch: 0.03, kntplop0: 0.05, kntplop1: 0.05, kntplop2: 0.05, kntplop3: 0.05, kntheave0: 0.03, kntheave1: 0.03, kntheave2: 0.03, kntheave3: 0.03, weptrip0: 0.05, weptrip1: 0.05, weptrip2: 0.05, weptrip3: 0.05, weptrip4: 0.05, weptrip5: 0.05, wepdrop: 0.05, wepup: 0.05, wepskid: 0.04, uzdclop0: 0.08, uzdclop1: 0.07, uzdkick: 0.05, uzdthrow: 0.05, uzdon0: 0.06, uzdon1: 0.06, uzdon2: 0.06, uzdfall: 0.06, lshstep0: 0.08, lshstep1: 0.07, lshstep2: 0.06, lshcrush: 0.1, lshover: 0.1, lshup1: 0.04, lshup2: 0.04, lshup3: 0.04, lshdown: 0.05, lshlow: 0.05, lshpop: 0.05, rshgo: 0.06, rshland: 0.06, rshmiss: 0.06, rshake0: 0.08, rshake1: 0.08, rshown0: 0.02, rshown1: 0.02, rshown2: 0.02, rshown3: 0.02, rshown4: 0.02, rshfall0: 0.1, rshfall1: 0.1, rshfall2: 0.1, rshtoss: 0.05, rshend: 0.05, rshthud0: 0.12, rshthud1: 0.12, rshwon0: 0.04, rshwon1: 0.05, rshwon2: 0.04, rshstar: 0.05, eglstoop0: 0.08, eglstoop1: 0.08, eglrattle: 0.1, btrstab0: 0.08, btrstab1: 0.08, btrstab2: 0.08, btrblock: 0.07, btrfall: 0.06, btrwash: 0.08, rakdig: 0.05, rakwhistle0: 0.02, rakwhistle1: 0.02, rakwhistle2: 0.02, rakmine0: 0.02, rakmine1: 0.02, rakmine2: 0.02, rakhit: 0.07, rakoff: 0.05, rakcrack: 0.06, jstclop: 0.06, jsttrod: 0.08, jsthit0: 0.03, jsthit1: 0.02, jstouch: 0.03, cufflick: 0.04, cufouch: 0.03, brsrub0: 0.06, brsrub1: 0.06, brsrub2: 0.06, zhmclap: 0.06, zhmthrow: 0.05, zhmbump: 0.05, crkrap0: 0.05, crkrap1: 0.05, crkrap2: 0.05, crkrap3: 0.05, crkrap4: 0.05, crkrap5: 0.05, crkcut0: 0.05, crkcut1: 0.05, crkdrop: 0.04, crkburst0: 0.05, crkburst1: 0.05, crkburst2: 0.04, crkmade0: 0.05, crkmade1: 0.05, sklroll: 0.06, sklflat0: 0.12, sklflat1: 0.12, sklflat2: 0.12, skltake0: 0.02, skltake1: 0.02, skltake2: 0.02, skltake3: 0.02, skltake4: 0.02, sklback: 0.06, sklcatch: 0.05, sklon0: 0.05, sklon1: 0.05, sklend: 0.06, sklcut0: 0.04, sklcut1: 0.04, sklslice0: 0.1, sklslice1: 0.1, gstcrumb0: 0.12, gstcrumb1: 0.12, gstcrumb2: 0.12, gstfork: 0.03, gstspoon: 0.03, gstknife: 0.03, dvohit0: 0.08, dvohit1: 0.08, dvohit2: 0.08, dvobeat: 0.08, dvopop: 0.08, dvoburst: 0.05, lachook: 0.1, lacland: 0.1, lacsnap0: 0.04, lacsnap1: 0.04, lacsnap2: 0.04, lacsnap3: 0.04, krshit: 0.08, krsride: 0.09, krseat: 0.06, krsburst: 0.04, hdggrow: 0.04, hdgprick: 0.04, hdgtear: 0.08, skpgo: 0.05, skpbeat0: 0.06, skpbeat1: 0.06, molthrow: 0.05, molburst: 0.05, molgiggle0: 0.06, molgiggle1: 0.06, molgiggle2: 0.06, molgrow: 0.08, kolpin0: 0.05, kolpin1: 0.05, kolpin2: 0.05, kolpin3: 0.05, kolpin4: 0.05, kolpin5: 0.05, kolbowl0: 0.05, kolbowl1: 0.05, kolbowl2: 0.05, kolbig: 0.05, kolclang: 0.04, kolstop: 0.05, uhvjab: 0.06, uhvhit0: 0.1, uhvhit1: 0.1, uhvhit2: 0.1, uhvtake0: 0.03, uhvtake1: 0.03, uhvtake2: 0.03, uhvtake3: 0.03, uhvtake4: 0.03, uhvblock: 0.07, uhvfling0: 0.06, uhvfling1: 0.04, uhvland0: 0.08, uhvland1: 0.06, uhvin0: 0.06, uhvin1: 0.06, uhvin2: 0.06, uhvin3: 0.06, uhvin4: 0.06, uhvblow0: 0.05, uhvblow1: 0.04, dwnhiss0: 0.12, dwnhiss1: 0.12, dwnhiss2: 0.12, lodstick: 0.14, lodbonk: 0.12, lodclink: 0.12, lodpick: 0.06, lodhit: 0.05, lodcast: 0.04, sphslam: 0.05, sphcrumble: 0.05, sphgaze: 0.04, stllift: 0.08, stlstep0: 0.06, stlstep1: 0.06, stlwood: 0.12, stlkick: 0.03, stlfall: 0.03, pytgrab: 0.12, pytpay: 0.02, pytroll: 0.04, pytlie: 0.04, pavroad0: 0.03, pavroad1: 0.03, pavroad2: 0.03, pavstep0: 0.08, pavstep1: 0.08, pavhoof: 0.04, bowdraw: 0.07, bowloose0: 0.06, bowloose1: 0.05, bowgold: 0.02, bowhit0: 0.07, bowhit1: 0.07, bowhit2: 0.07, bowstick: 0.07, bowback: 0.05, snzfoe0: 0.14, snzfoe1: 0.14, snzfoe2: 0.14, snzfoe3: 0.12, snzelite: 0.06, mlkflow: 0.08, mlkdrop: 0.05, mlkin0: 0.08, mlkin1: 0.08, mlkin2: 0.08, mlkout0: 0.08, mlkout1: 0.08, mlkout2: 0.08, kasblub0: 0.12, kasblub1: 0.12, kasblub2: 0.12, kaslid: 0.05, shirthit: 0.06, flxslash: 0.05, swnhit0: 0.08, swnhit1: 0.08, swnlake: 0.05, swnfly: 0.05, swnliftl: 0.03, swnliftr: 0.03, thbhop: 0.08, thbhit0: 0.06, thbhit1: 0.06, thbhit2: 0.06, mitin0: 0.06, mitin1: 0.06, mitin2: 0.06, mitin3: 0.06, mitin4: 0.05, mitin5: 0.05, mitin6: 0.04, mitin7: 0.04, mitshot: 0.08, mitout0: 0.05, mitout1: 0.05, mitout2: 0.05, mithit0: 0.06, mithit1: 0.06, mithit2: 0.06, mitdrop: 0.08, mitward: 0.05, bynhit0: 0.05, bynhit1: 0.05, bynhit2: 0.05, bynoff: 0.04, grdset: 0.05, grdthrow: 0.06, grdline: 0.03, grdshot: 0.08, grdstamp: 0.05, grdback: 0.05, grdclack0: 0.03, grdhard0: 0.03, grdclack1: 0.03, grdhard1: 0.03, grdclack2: 0.03, grdhard2: 0.03, grdclack3: 0.03, grdhard3: 0.03, grdclack4: 0.03, grdhard4: 0.03, crnup: 0.04, crnmiss: 0.05, crnflap0: 0.08, crnflap1: 0.08, crnhit0: 0.08, crnhit1: 0.08, crnhit2: 0.08, crnshot: 0.06, sauroll0: 0.08, sauroll1: 0.08, sauroll2: 0.08, sauclang: 0.03, saushot: 0.06, jinshake: 0.06, jinup: 0.05, jinclap: 0.06, jinrub: 0.05, jinfall: 0.05, anvhit0: 0.08, anvhit1: 0.08, anvlock0: 0.05, anvthx: 0.06, mntsoft: 0.1, mntslip0: 0.06, mntslip1: 0.06, mntslip2: 0.06, clewbump: 0.08, clewtrip0: 0.08, clewtrip1: 0.08, clewhit0: 0.06, clewhit1: 0.06, clewhit2: 0.06, goatbutt0: 0.05, goatbutt1: 0.04, goatbowl0: 0.03, goatbowl1: 0.03, goatbowl2: 0.03, goatbowl3: 0.03, goatbowl4: 0.03, goatland: 0.08, domup0: 0.05, domup1: 0.05, domup2: 0.05, domup3: 0.05, domfall0: 0.03, domfall1: 0.03, domfall2: 0.03, domfall3: 0.03, domfall4: 0.03, domfall5: 0.03, domfall6: 0.03, domfall7: 0.03, domchip: 0.08, depdot0: 0.03, depdot1: 0.03, turbeat0: 0.06, turbeat1: 0.06, turfall0: 0.05, turfall1: 0.05, turfall2: 0.05, turfall3: 0.05, turfall4: 0.05, turno: 0.04, vlkstump: 0.06, vlkcrouch: 0.06, vlkspring: 0.06, vlkfall: 0.06, sawsit0: 0.06, sawsit1: 0.06, sawsit2: 0.06, sawsit3: 0.05, sawland0: 0.1, sawland1: 0.1, sawland2: 0.1, sawtap: 0.05, blntap: 0.08, blnbowl0: 0.07, blnbowl1: 0.07, combcatch0: 0.1, combcatch1: 0.1, combcatch2: 0.1, combshot0: 0.08, combshot1: 0.08, clackman0: 0.06, clackman1: 0.06, clackman2: 0.05, clackbear0: 0.06, clackbear1: 0.06, clackbear2: 0.05, kubarthrow: 0.05, kubarhit0: 0.08, kubarhit1: 0.08, kubarhit2: 0.08, kubargrind: 0.12, kubarslow: 0.05, kubarfall: 0.05, chinaslip: 0.08, lgjump: 0.06, lgmiss: 0.08, lgsolo: 0.08, stovegulp0: 0.05, stovegulp1: 0.05, stovegulp2: 0.05, stovegulp3: 0.05, stoveloaf: 0.08, loafland: 0.1, loaf: 0.04, stovespit: 0.08, coalhit: 0.1, lapbat0: 0.06, lapbat1: 0.06, laphit0: 0.03, laphit1: 0.03, laphit2: 0.03, laphit3: 0.03, lapland: 0.08, yawn0: 0.14, yawn1: 0.14, yawn2: 0.12, nap0: 0.1, nap1: 0.1, napwake: 0.1, gildtouch0: 0.04, gildtouch1: 0.04, gildtouch2: 0.04, gildoff: 0.12, gildburst0: 0.06, gildburst1: 0.06, gildburst2: 0.06, gildslip: 0.06, snakecrunch0: 0.08, snakecrunch1: 0.08, snakecrunch2: 0.08, snakegraze: 0.12, snakeout: 0.08, snakering: 0.08, irisgulp0: 0.12, irisgulp1: 0.12, irisgulp2: 0.12, irisplop0: 0.12, irisplop1: 0.12, irisplop2: 0.12, frogcroak0: 0.14, frogcroak1: 0.14, frogcroak2: 0.14, frogback: 0.12, clothsit: 0.12, clothmunch0: 0.14, clothmunch1: 0.14, clothmunch2: 0.14, clothgrab0: 0.12, clothgrab1: 0.12, clothgrab2: 0.12, mimecut: 0.1, mimeting: 0.08, mimeshard: 0.05, mimeburst: 0.05, gatechip: 0.09, gateslam: 0.03, doorin: 0.1, doorout: 0.1, beadslip0: 0.1, beadslip1: 0.1, beadslip2: 0.1, talebite: 0.08, talesnap: 0.08, taleflap: 0.07, talehop: 0.09, pilehit0: 0.09, pilehit1: 0.09, pilehit2: 0.09, pilemore: 0.1, pilekick: 0.05, salttoss: 0.04, ferntwine: 0.12, fernbloom0: 0.07, fernbloom1: 0.07, fernbloom2: 0.07, fernback: 0.05, castlehop: 0.07, castlecrush: 0.09, castlejam: 0.04, hutstep: 0.07, hutkick: 0.08, huthop: 0.06, hutpie: 0.05, pie: 0.05, matknock: 0.08, matburst: 0.08, mattread: 0.04, matland: 0.06, matshut: 0.05, vankatock: 0.05, vankahit: 0.07, vankahit2: 0.06, vankashove: 0.05, solokick: 0.08, cometmote: 0.12, comethit: 0.1, salup: 0.14, salset: 0.06, salburst0: 0.08, salburst1: 0.08, salburst2: 0.05, salgasp: 0.06, salhit: 0.1, goosehit: 0.12, goosehiss: 0.05, goosebite: 0.08, goosescare: 0.05, bkhhit: 0.08, toybump: 0.1, yokehit: 0.1, scrap: 0.12, swordswing: 0.1, swordhit: 0.1, swordclang: 0.08, smanroll: 0.1, smanbump: 0.06, smanthrow: 0.08, smanhit: 0.08, seinehum: 0.09, seinegrab: 0.08, beego: 0.1, bsting: 0.08, discglance: 0.07, fairylit: 0.08, ricochet: 0.06, hit: 0.07, crithit: 0.05, kill: 0.06, shoot: 0.04, bite: 0.05, cut: 0.05, clank: 0.04, crush: 0.05, flare: 0.04, runeburst: 0.04, zap: 0.03, throw: 0.04, propbreak: 0.05 };
  const CUE = { rubturn: 500, rubon: 500, rubshake: 700, rubown: 600, anvnail: 500, anvpop: 400, muhtake: 800, muhbig: 500, muhown: 500, muhaim: 900, muhbreak: 800, hosjet: 300, hostear: 700, hosplop: 800, kchup: 700, kchtop: 400, kchsun: 600, kchland1: 500, pnknote0: 260, pnksour0: 260, pnknote1: 260, pnksour1: 260, pnknote2: 260, pnksour2: 260, pnknote3: 260, pnksour3: 260, pnknote4: 260, pnksour4: 260, pnknote5: 260, pnksour5: 260, pnkcall: 700, pnkstop: 500, pnkking: 800, pnklose: 900, phoflash: 400, phoself: 700, phoblink: 400, dsyword0: 500, dsyword1: 500, dsyword2: 400, dsyword3: 500, dsyword4: 700, dsyword5: 500, emltake: 700, emlhot: 600, emlwish: 800, emlsled: 600, emlend: 900, mumtie: 300, mumswad: 800, mumbare: 900, krvup: 700, krvcall: 800, krvfull: 600, krvpick: 600, krvfling: 500, wrmhide: 700, wrmgo: 400, wrmfind: 600, wrmfreeze: 600, gspgo: 500, gspcharge: 600, gspred: 600, slmyawn: 500, slmsleep: 700, slmwake: 400, kostake: 700, kosduck: 500, kosegg: 900, koscatch: 700, kossnap: 700, ermcut3: 500, ermtip: 700, ermtrip: 700, ermsix: 700, ermmarks: 300, trlup: 700, trlwarn: 1300, trlgo: 700, trlouch: 400, trlspill: 600, kntcall: 600, kntcue: 600, kntsit: 400, kntflop: 500, wepcry: 500, wepgasp: 700, wepwail: 500, wepfun: 700, eglcoin: 400, eglhead: 600, egltail: 500, eglslam: 400, eglclash: 400, btrtake: 700, btrcall: 500, btrwave: 700, btrbye: 600, rakdig: 500, rakwhistle0: 500, rakwhistle1: 500, rakwhistle2: 700, rakshove: 700, rakmine0: 300, rakmine1: 300, rakmine2: 400, jstup: 800, jstset: 500, jstrun: 400, jsthit0: 400, jsthit1: 800, jstouch: 400, jstwin: 900, jstlose: 700, cufone: 1500, cufwarn: 500, cufcock: 500, brsflat: 400, gstup: 400, gstfork: 400, gstspoon: 400, gstknife: 400, gstguest: 900, gstsweep: 600, dvotake: 600, dvomore: 300, dvowind: 500, dvoend: 400, lacup: 400, lacjerk: 300, lactangle: 600, krsup: 700, krsloose: 900, krsburst: 500, krsgift: 700, hdggrow: 500, hdgwarn: 600, hdgouch: 400, skplash: 400, dwncrow1: 700, dwncrow2: 700, dwncrow3: 900, dwnflood: 900, dwnmiss: 400, mlktake: 600, mlkbutter: 900, lodhum: 500, lodflip: 400, lodvain: 400, lodclean: 300, sphup: 700, sphask: 500, sphyes0: 600, sphyes1: 600, sphyes2: 700, sphno: 600, sphslam: 400, sphbow: 600, sphgift: 500, stlfall: 500, pytpay: 300, pytback: 400, snzboo: 600, snzboss: 500, snzbless0: 250, snzbless1: 250, snzbless2: 250, snzbless3: 350, kasripe: 600, kasstop: 500, kasboom1: 700, kasover: 700, flxask: 700, flxdone: 400, flxwrath: 700, swnup: 700, swnturn: 900, swnbow: 700, swngift: 500, thbask: 400, thbwin: 500, crnup: 900, crncatch: 600, crnform: 400, crnroad: 600, sauripe: 600, saueat: 400, jinout: 600, jinserve: 900, jinsmite: 400, jinheal: 300, jingold: 300, jinbye: 500, anvup: 600, anvclang0: 300, anvclang1: 300, anvclang2: 350, anvclang3: 500, anvkey: 800, anvcold: 600, domring: 500, domboom: 500, depsit: 600, depgo: 600, depfull: 700, depback: 500, turready: 500, turpop: 400, turland: 600, turprize: 700, vlkhowl: 700, vlkpull: 500, vlkdown: 500, sawup: 500, sawthrow1: 300, sawthrow2: 400, sawrich: 700, chinaset: 500, chinawhole: 800, lgon: 500, lgseven: 500, orgup: 600, orggold: 400, orgfull: 900, orgend: 600, irisrise: 700, irispass: 700, cloth: 700, clothroll: 700, clothshake: 500, clothprize: 900, stoveopen: 500, stovefull: 700, stoveburst: 500, stovebite: 400, mimebow: 500, mimestart: 500, mimebreak: 700, mimebump: 400, gateup: 700, gatearm: 500, gateslam: 500, gatechest: 500, gatefall: 500, gatebreach: 500, oddsun: 500, oddmoon: 500, oddpair: 700, oddburn0: 500, oddburn1: 500, oddhit: 300, fern: 600, fernback: 300, fernout: 500, fernpot: 600, fernbig: 900, castleset: 600, castlerun: 400, castlecrack: 500, castlehit: 400, giantup: 700, giantset: 400, giantlean: 700, giantbump: 400, giantthud: 700, matopen0: 350, matopen1: 350, matopen2: 350, beltland: 400, beltgrab: 500, toyburst: 500, yokeheal: 300, quilt: 300, stareopen: 500, starebeat: 300, starelook: 500, stareturn: 500, hurt: 250, heal: 200, levelup: 450, pick: 250, chest: 350, chestopen: 700, evoopen: 900, evolve: 700, elite: 450, elitedown: 600,
    boss: 700, bossin: 600, bossdown: 900, starshard: 500, magnet: 400, freeze: 450, drum: 450, flies: 400, ward: 400, salute: 500, salbird: 900, sword: 500, seinecast: 400, seineburstbig: 450, mortarup: 500, mortarland: 500, mirage: 400, chalk: 400, scroll: 450, revive: 600, omen: 600, vowkept: 600,
    vowbroken: 450, thiefdown: 450, wardbreak: 300, lorddown: 900, enrage: 600, guardrage: 600, dewbloom: 500, samboil: 450, drakehatch: 500, finale: 900, cavein: 500, gasboom: 350, avalhit: 450, siegelock: 250, shackle: 300, gameover: 900, victory: 1000 };
  const CROWD = 6, CROWD_TAU = 500, HUSH = 0.35, FLOOR = 0.3;
  let mixVol = 1, mixPitch = 1, busy = 0, busyAt = 0, hushTo = 0;
  const mix = { level: 1, hushed: false };   // what the last small sound was played at (for the tests)
  function hush(ms) { hushTo = Math.max(hushTo, performance.now() + ms); }
  function play(name) {
    const s = SFX[name];
    if (!s || !ctx || !on) return;
    const now = performance.now();
    if (last[name] && now - last[name] < s[0]) return;
    last[name] = now;
    if (BUSY.has(name)) {
      busy = busy * Math.exp(-(now - busyAt) / CROWD_TAU) + 1; busyAt = now;
      mix.hushed = now < hushTo;
      mix.level = Math.max(FLOOR, Math.min(1, Math.sqrt(CROWD / busy))) * (mix.hushed ? HUSH : 1);
      mixVol = mix.level;
      const w = WOBBLE[name]; if (w) mixPitch = 1 + (Math.random() * 2 - 1) * w;
    } else if (CUE[name]) hush(CUE[name]);
    try { s[1](); } finally { mixVol = 1; mixPitch = 1; }
  }

  // a guardian's footfall, heard before it is seen: louder as it nears (k from 0 to 1). The square and triangle carry
  // it on a phone speaker, which drops the low thump
  function footfall(k) {
    if (!ctx || !on) return;
    tone(78, 40, 0.32, 'sine', 0.05 + 0.08 * k);
    tone(150, 70, 0.14, 'square', 0.01 + 0.025 * k);
    tone(240, 120, 0.06, 'triangle', 0.008 + 0.02 * k, 0.01);
  }

  function heartbeat(k) {   // low health: lub-dub, a dull thump and a softer one, louder as health falls; the fight hushes under it
    if (!ctx || !on) return;
    hush(300);
    tone(64, 40, 0.16, 'sine', 0.12 + 0.1 * k);
    tone(120, 60, 0.05, 'triangle', 0.015 + 0.015 * k);
    tone(58, 38, 0.14, 'sine', 0.07 + 0.06 * k, 0.17);
  }

  function toggle() {
    on = !on;
    try { localStorage.setItem('sr_sound', on ? '1' : '0'); } catch (_) {}
    if (ctx) ambBuild();   // the map's air goes quiet with the sounds, and comes back with them
    return on;
  }
  function toggleMusic() {
    musicOn = !musicOn;
    try { localStorage.setItem('sr_music', musicOn ? '1' : '0'); } catch (_) {}
    if (musicOn && ctx) nextT = ctx.currentTime + 0.05;
    fadeTo(level(), 0.25);
    return musicOn;
  }
  // a volume step; moving it turns its sound on, if it was off
  function setVolume(ch, n) {
    n = Math.max(1, Math.min(VOL_STEPS, n));
    if (ch === 'music') {
      musLvl = n;
      try { localStorage.setItem('sr_music_lvl', String(n)); } catch (_) {}
      if (!musicOn) toggleMusic(); else fadeTo(level(), 0.15);
      return n;
    }
    sfxLvl = n;
    try { localStorage.setItem('sr_sound_lvl', String(n)); } catch (_) {}
    if (!on) toggle();
    if (bus) { bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setValueAtTime(volGain(n), ctx.currentTime); }
    return n;
  }
  // short buzz on phones that support it (Android); has its own setting
  const lastBuzz = { t: 0 };
  const canVibe = typeof navigator !== 'undefined' && !!navigator.vibrate;
  function toggleVibe() {
    vibeOn = !vibeOn;
    try { localStorage.setItem('sr_vibe', vibeOn ? '1' : '0'); } catch (_) {}
    if (vibeOn) buzz(60);
    return vibeOn;
  }
  // a gamepad with a motor rumbles with the same setting (Chrome and Edge give pads a vibrationActuator)
  function rumble(ms) {
    try {
      for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) {
        const a = g && g.connected && g.vibrationActuator;
        if (a && a.playEffect) { const r = a.playEffect('dual-rumble', { duration: ms * 1.5, strongMagnitude: Math.min(1, ms / 120), weakMagnitude: 0.6 }); if (r && r.catch) r.catch(() => {}); }
      }
    } catch (_) {}
  }
  function buzz(ms) {
    if (!vibeOn) return;
    const now = performance.now();
    if (now - lastBuzz.t < 250) return;
    lastBuzz.t = now;
    if (canVibe) try { navigator.vibrate(ms); } catch (_) {}
    rumble(ms);
  }

  return { unlock, play, footfall, heartbeat, toggle, toggleMusic, toggleVibe, setVolume, VOL_STEPS, music, pauseMusic, softMusic, ambience, pauseAmb, renderAmb, buzz, canVibe, renderTrack, get track() { return track; },
    get amb() { return amb && { map: amb, dusk: ambDusk, paused: ambPaused, bed: !!ambBed }; }, get mix() { return { ...mix }; },
    get on() { return on; }, get musicOn() { return musicOn; }, get vibeOn() { return vibeOn; },
    get sfxLvl() { return sfxLvl; }, get musLvl() { return musLvl; }, get busGain() { return bus && bus.gain ? bus.gain.value : null; }, get musicGain() { return musicBus ? musicBus.gain.value : null; } };
}
