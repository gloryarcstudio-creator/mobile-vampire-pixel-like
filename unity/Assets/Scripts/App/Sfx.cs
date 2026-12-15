// audio.js stands here: the calls main.js makes, silent for now. Step 4 of the port bakes the sounds and fills these in.
namespace Twilight.App
{
    public sealed class Sfx
    {
        public bool on = true, musicOn = true, vibeOn = true;
        public string track;
        public void unlock() { }
        public void play(string ev) { }
        public void music(string name) { track = name; }
        public void pauseMusic(bool paused) { }
        public void footfall(double k) { }
        public void heartbeat(double k) { }
        public void buzz(double ms) { }
    }
}
