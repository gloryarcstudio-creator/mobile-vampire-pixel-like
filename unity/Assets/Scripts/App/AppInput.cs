// input.js: the virtual joystick (a finger or the mouse dragged anywhere on the field) and the keyboard.
// mode "follow": the base follows a finger that runs past the rim; "fixed": the base stays where the finger landed.
// get() gives a plain x, y vector of length at most 1.
//
// The finger comes as UI Toolkit pointer events on the field element, so it works whichever input backend the
// project uses. The keyboard is read from Unity's Input Manager (Project Settings → Player → Active Input Handling:
// "Input Manager (Old)" or "Both"). Gamepads too: their buttons as KeyCode.JoystickButtonN and the left stick and the
// D-pad as the axes PadX/PadY and PadDX/PadDY of ProjectSettings/InputManager.asset.
using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace Twilight.App
{
    public sealed class AppInput
    {
        // the stick, in panel pixels (CSS pixels of the HTML version): base centre o, knob k, radius R
        public sealed class Joy
        {
            public bool active;
            public int id = -1;
            public double ox, oy, kx, ky, R = 46;
            public string mode = "follow";
        }
        public readonly Joy joy = new Joy();
        public Action onPause;

        readonly HashSet<char> keys = new HashSet<char>();
        // Геймпад: the left stick or the D-pad walks. poll() runs once a frame and gives the buttons pressed since the
        // last frame (numbered as a standard web gamepad: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 8 Select, 9 Start), plus a menu
        // step ('u' 'd' 'l' 'r') when the stick or D-pad is pushed, repeating while held
        public sealed class PadPoll { public readonly List<int> down = new List<int>(); public char step; }
        sealed class Pad { public double x, y, hold; public char dir; public bool seen, woke, rested, broken; }
        readonly Pad pad = new Pad();
        const double DEAD = 0.22;
        public bool padSeen => pad.seen;
        // the Input Manager's joystick buttons as the standard ones: Xbox-like pads on Windows and macOS give Back 6 and
        // Start 7; Android gives Start 10 and Back 11 (the stick clicks, 8 and 9 on Windows, do nothing here)
        static readonly (KeyCode k, int b)[] PAD_BUTTONS =
        {
            (KeyCode.JoystickButton0, 0), (KeyCode.JoystickButton1, 1), (KeyCode.JoystickButton2, 2), (KeyCode.JoystickButton3, 3),
            (KeyCode.JoystickButton4, 4), (KeyCode.JoystickButton5, 5), (KeyCode.JoystickButton6, 8), (KeyCode.JoystickButton7, 9),
            (KeyCode.JoystickButton10, 9), (KeyCode.JoystickButton11, 8),
        };
        static double Axis(string name)
        {
#if ENABLE_LEGACY_INPUT_MANAGER
            return UnityEngine.Input.GetAxisRaw(name);
#else
            return 0;
#endif
        }
        public PadPoll poll(double dt)
        {
#if ENABLE_LEGACY_INPUT_MANAGER
            if (pad.broken) return null;
            var p = new PadPoll();
            foreach (var (k, b) in PAD_BUTTONS) if (UnityEngine.Input.GetKeyDown(k) && !p.down.Contains(b)) p.down.Add(b);
            double x, y, dx, dy;
            try { x = Axis("PadX"); y = Axis("PadY"); dx = Axis("PadDX"); dy = Axis("PadDY"); }
            catch (ArgumentException) { pad.broken = true; return null; }   // an InputManager.asset without the pad axes
            // a pad counts once a button was pressed or its stick came to rest and then moved: some receivers and wheels
            // pose as gamepads with an axis stuck at the end, and the hero must not walk off on his own
            double m = Math.Sqrt(x * x + y * y);
            if (m < DEAD && Math.Abs(dx) < 0.5 && Math.Abs(dy) < 0.5) pad.rested = true;
            if (p.down.Count > 0 || pad.rested && (m > 0.5 || Math.Abs(dx) > 0.5 || Math.Abs(dy) > 0.5)) pad.woke = true;
            if (!pad.woke) { pad.x = pad.y = 0; pad.dir = '\0'; return null; }
            pad.seen = true;
            if (m < DEAD) x = y = 0; else { double k = Math.Min(1, (m - DEAD) / (1 - DEAD)) / m; x *= k; y *= k; }   // a resting stick drifts a little
            if (dx < -0.5) x = -1; if (dx > 0.5) x = 1; if (dy < -0.5) y = -1; if (dy > 0.5) y = 1;
            double len = Math.Sqrt(x * x + y * y);
            if (len > 1) { x /= len; y /= len; }
            pad.x = x; pad.y = y;
            char dir = Math.Max(Math.Abs(x), Math.Abs(y)) < 0.5 ? '\0' : Math.Abs(x) > Math.Abs(y) ? (x < 0 ? 'l' : 'r') : (y < 0 ? 'u' : 'd');
            if (dir != pad.dir) { pad.dir = dir; pad.hold = 0.4; p.step = dir; }
            else if (dir != '\0' && (pad.hold -= dt) <= 0) { pad.hold = 0.13; p.step = dir; }
            return p;
#else
            return null;
#endif
        }
        bool dashWanted;   // Рывок: the button or Space asked for a dash; the next simulation step takes it
        VisualElement el;

        public void Attach(VisualElement field)
        {
            el = field;
            el.RegisterCallback<PointerDownEvent>(Down);
            el.RegisterCallback<PointerMoveEvent>(Move);
            el.RegisterCallback<PointerUpEvent>(e => End(e.pointerId));
            el.RegisterCallback<PointerCancelEvent>(e => End(e.pointerId));
            el.RegisterCallback<PointerCaptureOutEvent>(e => End(e.pointerId));
        }

        void Down(PointerDownEvent e)
        {
            if (joy.active) return;
            joy.active = true; joy.id = e.pointerId;
            joy.ox = joy.kx = e.position.x; joy.oy = joy.ky = e.position.y;
            el.CapturePointer(e.pointerId);
            e.StopPropagation();
        }

        void Move(PointerMoveEvent e)
        {
            if (!joy.active || e.pointerId != joy.id) return;
            double x = e.position.x, y = e.position.y;
            double dx = x - joy.ox, dy = y - joy.oy;
            double d = Math.Sqrt(dx * dx + dy * dy);
            if (d > joy.R && joy.mode == "follow") { joy.ox = x - dx / d * joy.R; joy.oy = y - dy / d * joy.R; }   // the base follows the finger
            if (d > joy.R && joy.mode == "fixed") { joy.kx = joy.ox + dx / d * joy.R; joy.ky = joy.oy + dy / d * joy.R; }   // the knob stops at the rim
            else { joy.kx = x; joy.ky = y; }
        }

        void End(int pointerId)
        {
            if (pointerId != joy.id) return;
            joy.active = false; joy.id = -1;
            if (el != null && el.HasPointerCapture(pointerId)) el.ReleasePointer(pointerId);
        }

        // once a frame, before the simulation steps: the keys held now, and the presses since the last frame
        public void PollKeys()
        {
#if ENABLE_LEGACY_INPUT_MANAGER
            keys.Clear();
            if (UnityEngine.Input.GetKey(KeyCode.W) || UnityEngine.Input.GetKey(KeyCode.UpArrow)) keys.Add('u');
            if (UnityEngine.Input.GetKey(KeyCode.S) || UnityEngine.Input.GetKey(KeyCode.DownArrow)) keys.Add('d');
            if (UnityEngine.Input.GetKey(KeyCode.A) || UnityEngine.Input.GetKey(KeyCode.LeftArrow)) keys.Add('l');
            if (UnityEngine.Input.GetKey(KeyCode.D) || UnityEngine.Input.GetKey(KeyCode.RightArrow)) keys.Add('r');
            if (UnityEngine.Input.GetKeyDown(KeyCode.Escape) || UnityEngine.Input.GetKeyDown(KeyCode.P)) onPause?.Invoke();
            if (UnityEngine.Input.GetKeyDown(KeyCode.Space) || UnityEngine.Input.GetKeyDown(KeyCode.LeftShift) || UnityEngine.Input.GetKeyDown(KeyCode.RightShift)) dashWanted = true;
#endif
        }

        // a key pressed this frame (menus: 1–4 take a card, R rerolls…); false without the Input Manager
        public static bool Pressed(KeyCode k)
        {
#if ENABLE_LEGACY_INPUT_MANAGER
            return UnityEngine.Input.GetKeyDown(k);
#else
            return false;
#endif
        }

        public void get(out double x, out double y)
        {
            x = 0; y = 0;
            if (joy.active)
            {
                double dx = joy.kx - joy.ox, dy = joy.ky - joy.oy, d = Math.Sqrt(dx * dx + dy * dy);
                if (d > joy.R * 0.12) { x = dx / joy.R; y = dy / joy.R; }
            }
            if (keys.Contains('l')) x -= 1;
            if (keys.Contains('r')) x += 1;
            if (keys.Contains('u')) y -= 1;
            if (keys.Contains('d')) y += 1;
            x += pad.x; y += pad.y;
            double len = Math.Sqrt(x * x + y * y);
            if (len > 1) { x /= len; y /= len; }
        }

        public void reset()
        {
            keys.Clear(); dashWanted = false; pad.x = pad.y = 0;   // held pad buttons stay held: no fresh press
            if (joy.active && el != null && el.HasPointerCapture(joy.id)) el.ReleasePointer(joy.id);
            joy.active = false; joy.id = -1;
        }
        public void pressDash() => dashWanted = true;
        public bool takeDash() { bool d = dashWanted; dashWanted = false; return d; }
        public void setMode(string mode, double R) { joy.mode = mode == "fixed" ? "fixed" : "follow"; joy.R = R > 0 ? R : 46; }
    }
}
