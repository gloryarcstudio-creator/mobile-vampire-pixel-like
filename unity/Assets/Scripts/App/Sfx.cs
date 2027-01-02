// audio.js's face for the app: the calls main.js makes, on the synth in Core/Sound (Audio.cs, a 1:1 port of audio.js
// on a small WebAudio of our own). The switches and levels are kept in sr_sound (the HTML version's sr_sound,
// sr_music, sr_vibe, sr_sound_lvl and sr_music_lvl in one file); SfxOut hands the mix to Unity on the AudioListener;
// buzz shakes the phone.
using System;
using Twilight.Core.Sound;
using UnityEngine;

namespace Twilight.App
{
    public sealed class Sfx
    {
        const string KEY = "sr_sound";
        Audio a = new Audio();
        bool vibe = true;
        SfxOut output;

        public const int VOL_STEPS = Audio.VOL_STEPS;
        public bool on => a.soundOn;
        public bool musicOn => a.musicIsOn;
        public bool vibeOn => vibe;
        public int sfxLvl => a.sfxLevel;
        public int musLvl => a.musLevel;
        public string track => a.currentTrack;

        // the saved switches (called once from App.Awake, before the first sound: Unity's file paths can't be read
        // while the App component is being made)
        public void Load()
        {
            bool on = true, music = true; int sl = VOL_STEPS, ml = VOL_STEPS;
            var text = Store.Get(KEY);
            if (text != null)
            {
                var p = text.Trim().Split(' ');
                if (p.Length >= 5)
                {
                    on = p[0] != "0"; music = p[1] != "0"; vibe = p[2] != "0";
                    sl = int.TryParse(p[3], out var n) && n >= 1 && n <= VOL_STEPS ? n : VOL_STEPS;
                    ml = int.TryParse(p[4], out n) && n >= 1 && n <= VOL_STEPS ? n : VOL_STEPS;
                }
            }
            a = new Audio(on, music, sl, ml);
        }
        void Save() => Store.Set(KEY, (on ? "1" : "0") + " " + (musicOn ? "1" : "0") + " " + (vibe ? "1" : "0") + " " + sfxLvl + " " + musLvl);

        // the sound starts: the browser waits for the first touch, a phone app needn't (main.js calls this on every
        // button that may be the first; here App.Awake does, and the rest find it started)
        public void unlock()
        {
            if (a.started) return;
            var listener = UnityEngine.Object.FindAnyObjectByType<AudioListener>();
            if (listener == null)
            {
                var cam = Camera.main;
                listener = (cam != null ? cam.gameObject : new GameObject("Ears")).AddComponent<AudioListener>();
            }
            a.unlock(AudioSettings.outputSampleRate);
            output = listener.gameObject.AddComponent<SfxOut>();
            output.ctx = a.context;
        }

        public void play(string ev) => a.play(ev);
        public void music(string name) => a.music(name);
        public void pauseMusic(bool p) => a.pauseMusic(p);
        public void softMusic(double k) => a.softMusic(k);
        public void ambience(string map, bool dusk) => a.ambience(map, dusk);
        public void pauseAmb(bool p) => a.pauseAmb(p);
        public void footfall(double k) => a.footfall(k);
        public void heartbeat(double k) => a.heartbeat(k);
        public bool toggle() { a.toggle(); Save(); return on; }
        public bool toggleMusic() { a.toggleMusic(); Save(); return musicOn; }
        public int setVolume(string ch, int n) { n = a.setVolume(ch, n); Save(); return n; }
        public static string MapMusic(string mapId, string phase) => Audio.mapMusic(mapId, phase);

        // ---------- Вибрация: a short buzz on a phone, with its own switch ----------
#if (UNITY_ANDROID || UNITY_IOS) && !UNITY_EDITOR
        public static readonly bool canVibe = true;
#else
        public static readonly bool canVibe = false;
#endif
        double lastBuzz = -1e9;
        public bool toggleVibe()
        {
            vibe = !vibe; Save();
            if (vibe) buzz(60);
            return vibe;
        }
        public void buzz(double ms)
        {
            if (!vibe) return;
            double now = Time.realtimeSinceStartupAsDouble * 1000;
            if (now - lastBuzz < 250) return;
            lastBuzz = now;
            Vibrate((long)ms);
        }
#if UNITY_ANDROID && !UNITY_EDITOR
        // Android's Vibrator takes a length; Handheld.Vibrate is a long fixed buzz. Its mention below (never run) is
        // what makes Unity add the VIBRATE permission to the manifest
        static AndroidJavaObject vibrator;
        static void Vibrate(long ms)
        {
            try
            {
                if (vibrator == null)
                    using (var up = new AndroidJavaClass("com.unity3d.player.UnityPlayer"))
                    using (var act = up.GetStatic<AndroidJavaObject>("currentActivity"))
                        vibrator = act.Call<AndroidJavaObject>("getSystemService", "vibrator");
                vibrator?.Call("vibrate", ms);
                if (ms < 0) Handheld.Vibrate();
            }
            catch (Exception e) { Debug.LogWarning("vibrate: " + e.Message); vibrator = null; }
        }
#elif UNITY_IOS && !UNITY_EDITOR
        // iOS has only the one long buzz without a plugin: kept for the big moments (a fall, a revival), not each wound
        static void Vibrate(long ms) { if (ms >= 150) Handheld.Vibrate(); }
#else
        static void Vibrate(long ms) { }
#endif
    }

    // The mix, pulled by Unity's audio thread: on the AudioListener's object OnAudioFilterRead gets the frame's sound
    // and we add ours to it. The context renders under its own lock; the game thread's calls take the same one
    sealed class SfxOut : MonoBehaviour
    {
        public AudioContext ctx;
        bool failed;
        void OnAudioFilterRead(float[] data, int channels)
        {
            var c = ctx;
            if (c == null || failed) return;
            try { c.render(data, data.Length / channels, channels, add: true); }
            catch (Exception e) { failed = true; Debug.LogException(e); }   // once: a broken synth goes quiet instead of flooding the log
        }
    }
}
