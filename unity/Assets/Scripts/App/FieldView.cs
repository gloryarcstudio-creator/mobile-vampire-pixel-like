// The field on the screen: Render draws it into Render.Screen (a small canvas, W × H), this uploads that to a texture
// once a frame and shows it `Render.Scale` device pixels a canvas pixel, point-sampled, from the top left corner, as
// the HTML version's <canvas id="screen"> with image-rendering: pixelated. It also draws the virtual joystick
// (render.js keeps it as two DOM circles over the canvas, crisp at any pixel ratio).
using Twilight.Core;
using Unity.Collections;
using UnityEngine;
using UnityEngine.UIElements;

namespace Twilight.App
{
    public sealed class FieldView
    {
        public readonly VisualElement element;
        readonly VisualElement joyBase, joyKnob;
        Texture2D tex;
        double joyR = -1;

        public FieldView(VisualElement parent)
        {
            element = new VisualElement { name = "screen", pickingMode = PickingMode.Position };
            parent.Add(element);
            joyBase = new VisualElement { pickingMode = PickingMode.Ignore };
            joyBase.AddToClassList("joy");
            joyKnob = new VisualElement { pickingMode = PickingMode.Ignore };
            joyKnob.AddToClassList("joy-knob");
            joyBase.Add(joyKnob);
            parent.Add(joyBase);
            joyBase.style.display = DisplayStyle.None;
        }

        // after Render.draw: the canvas onto the texture, rows turned over (a texture's first row is the bottom one)
        public void Show(double dpr)
        {
            var c = Render.Screen;
            int w = c.Width, h = c.Height;
            if (tex == null || tex.width != w || tex.height != h)
            {
                if (tex != null) Object.Destroy(tex);
                tex = new Texture2D(w, h, TextureFormat.RGBA32, false) { filterMode = FilterMode.Point, wrapMode = TextureWrapMode.Clamp, name = "Field" };
                element.style.backgroundImage = new StyleBackground(Background.FromTexture2D(tex));
                element.style.width = (float)(w * Render.Scale / dpr);
                element.style.height = (float)(h * Render.Scale / dpr);
            }
            var dst = tex.GetPixelData<uint>(0);
            var src = c.px;
            for (int y = 0; y < h; y++) NativeArray<uint>.Copy(src, (h - 1 - y) * w, dst, y * w, w);
            tex.Apply(false, false);
        }

        // the stick while a finger holds it: base 2R wide, knob a bit over 2/5 of it
        public void ShowJoy(AppInput.Joy joy)
        {
            bool on = joy != null && joy.active;
            joyBase.style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
            if (!on) return;
            if (joy.R != joyR)
            {
                joyR = joy.R;
                float k = Mathf.Round((float)joyR * 0.85f), b = (float)(2 * joyR);
                joyBase.style.width = b; joyBase.style.height = b;
                joyBase.style.marginLeft = -b / 2 - 3; joyBase.style.marginTop = -b / 2 - 3;
                joyKnob.style.width = k; joyKnob.style.height = k;
                joyKnob.style.marginLeft = -k / 2 - 3; joyKnob.style.marginTop = -k / 2 - 3;
            }
            joyBase.style.left = (float)joy.ox; joyBase.style.top = (float)joy.oy;
            joyKnob.style.translate = new Translate((float)(joy.kx - joy.ox), (float)(joy.ky - joy.oy));
        }
    }
}
