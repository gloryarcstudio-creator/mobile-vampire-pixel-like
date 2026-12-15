// input.js: the virtual joystick (a finger or the mouse dragged anywhere on the field) and the keyboard.
// mode "follow": the base follows a finger that runs past the rim; "fixed": the base stays where the finger landed.
// get() gives a plain x, y vector of length at most 1.
//
// The finger comes as UI Toolkit pointer events on the field element, so it works whichever input backend the
// project uses. The keyboard is read from Unity's Input Manager (Project Settings → Player → Active Input Handling:
// "Input Manager (Old)" or "Both"). Gamepads come later.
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
            double len = Math.Sqrt(x * x + y * y);
            if (len > 1) { x /= len; y /= len; }
        }

        public void reset()
        {
            keys.Clear(); dashWanted = false;
            if (joy.active && el != null && el.HasPointerCapture(joy.id)) el.ReleasePointer(joy.id);
            joy.active = false; joy.id = -1;
        }
        public void pressDash() => dashWanted = true;
        public bool takeDash() { bool d = dashWanted; dashWanted = false; return d; }
        public void setMode(string mode, double R) { joy.mode = mode == "fixed" ? "fixed" : "follow"; joy.R = R > 0 ? R : 46; }
    }
}
