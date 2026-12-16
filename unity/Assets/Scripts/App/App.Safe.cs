// The phone's notch, rounded corners and home bar: env(safe-area-inset-*) of the HTML version. USS has no env() and no
// calc(), so the insets go on as inline styles, in panel pixels, wherever the CSS used them: the HUD's padding, the
// streak and the dash button, the veil around the panels and their bottom bar, the run's intro card. The field itself
// is drawn under the notch, as the page was (viewport-fit=cover).
using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace Twilight.App
{
    public sealed partial class App
    {
        double safeT, safeR, safeB, safeL;
        Rect safeRect;

        void ApplySafeArea()
        {
            safeRect = Screen.safeArea;
            // Screen.safeArea counts from the bottom left, in device pixels
            safeL = Math.Max(0, safeRect.xMin / dpr); safeR = Math.Max(0, (screenW - safeRect.xMax) / dpr);
            safeB = Math.Max(0, safeRect.yMin / dpr); safeT = Math.Max(0, (screenH - safeRect.yMax) / dpr);
            if (safeRect.width <= 0 || safeRect.height <= 0) safeL = safeR = safeB = safeT = 0;

            // #hud: padding calc(top + 6px) max(10px, right) 0 max(10px, left)
            hud.style.paddingTop = (float)(safeT + 6);
            hud.style.paddingRight = (float)Math.Max(10, safeR);
            hud.style.paddingLeft = (float)Math.Max(10, safeL);
            // #streak: right max(10px, right); its top follows the HUD rows (App.Hud.cs)
            streakEl.style.right = (float)Math.Max(10, safeR);
            // #dashBtn: right max(16px, right) (left max(16px, left) when moved to the left), bottom calc(bottom + 22px)
            var d = dash.element.style;
            if (opts.dashLeft) { d.left = (float)Math.Max(16, safeL); d.right = StyleKeyword.Auto; }
            else { d.right = (float)Math.Max(16, safeR); d.left = StyleKeyword.Auto; }
            d.bottom = (float)(safeB + 22);
            // #overlay: padding calc(top + 16px) max(16px, right) calc(bottom + 16px) max(16px, left). The 16 (8 on a
            // phone turned sideways, 96 under a bottom bar) stays on the scroll view's content in App.uss; the veil
            // adds what the insets take beyond it. The veil still covers the whole screen (its background is outside
            // the padding), and the bottom bar, placed absolutely, still sits on the screen's edge.
            var o = overlay.style;
            o.paddingTop = (float)safeT; o.paddingBottom = (float)safeB;
            o.paddingLeft = (float)Math.Max(0, safeL - 16); o.paddingRight = (float)Math.Max(0, safeR - 16);
            // .gobar: padding 10px 14px calc(16px + bottom)
            var b = overlayBar.style;
            b.paddingBottom = (float)(16 + safeB);
            b.paddingLeft = (float)Math.Max(14, safeL); b.paddingRight = (float)Math.Max(14, safeR);
            // #intro: top max(26%, calc(top + 180px))
            double h = screenH / dpr;
            if (safeT + 180 > 0.26 * h) introEl.style.top = (float)(safeT + 180);
            else introEl.style.top = StyleKeyword.Null;
        }
    }
}
