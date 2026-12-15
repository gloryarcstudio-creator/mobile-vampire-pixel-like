// The game needs no scene of its own: whatever scene Unity starts with (an empty one is enough), Boot puts a camera
// and the game object in it once the scene has loaded.
using UnityEngine;

namespace Twilight.App
{
    static class Boot
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Start()
        {
            if (Object.FindAnyObjectByType<App>() != null) return;
            if (Camera.main == null)
            {
                // the field is a texture on the UI panel: the camera only clears the screen behind it
                var cam = new GameObject("Camera").AddComponent<Camera>();
                cam.tag = "MainCamera";
                cam.clearFlags = CameraClearFlags.SolidColor;
                cam.backgroundColor = new Color32(0x17, 0x0f, 0x2a, 255);   // --night
                cam.cullingMask = 0;
                cam.orthographic = true;
            }
            var go = new GameObject("Twilight");
            Object.DontDestroyOnLoad(go);
            go.AddComponent<App>();
        }
    }
}
