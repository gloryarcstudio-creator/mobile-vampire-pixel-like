// What a fresh checkout lacks and a phone build needs: a scene in the build list (an empty one: Boot puts the camera
// and the game in at start), the player settings for Android and iOS, and the builds themselves. The setup runs by
// itself the first time the project opens (when the scene is missing) and again from the menu Twilight → Set up
// project; the builds are on the same menu, and on the command line:
//   Unity -batchmode -quit -projectPath unity -executeMethod Twilight.EditorTools.ProjectSetup.BuildAndroidApk
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
#if UNITY_2021_2_OR_NEWER
using UnityEditor.Build;
#endif

namespace Twilight.EditorTools
{
    [InitializeOnLoad]
    public static class ProjectSetup
    {
        const string SCENE = "Assets/Scenes/Main.unity";
        // the store id: change it before the first upload to a store, never after
        const string APP_ID = "com.gloryarcstudio.twilightfrontier";

        static ProjectSetup()
        {
            EditorApplication.delayCall += () => { if (!File.Exists(SCENE)) SetUp(); };
        }

        [MenuItem("Twilight/Set up project")]
        public static void SetUp()
        {
            if (!File.Exists(SCENE))
            {
                Directory.CreateDirectory(Path.GetDirectoryName(SCENE));
                var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
                EditorSceneManager.SaveScene(scene, SCENE);
            }
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(SCENE, true) };

            PlayerSettings.companyName = "Gloryarc Studio";
            PlayerSettings.productName = "Сумеречный рубеж";
            PlayerSettings.bundleVersion = "0.1.0";
#if UNITY_2021_2_OR_NEWER
            var android = NamedBuildTarget.Android; var ios = NamedBuildTarget.iOS;
#else
            var android = BuildTargetGroup.Android; var ios = BuildTargetGroup.iOS;
#endif
            PlayerSettings.SetApplicationIdentifier(android, APP_ID);
            PlayerSettings.SetApplicationIdentifier(ios, APP_ID);

            // upright first, and on its side too (the panels have a layout for a phone turned sideways); not upside down
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            PlayerSettings.allowedAutorotateToPortrait = true;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.allowedAutorotateToLandscapeLeft = true;
            PlayerSettings.allowedAutorotateToLandscapeRight = true;
            PlayerSettings.statusBarHidden = true;
            PlayerSettings.SplashScreen.backgroundColor = new Color32(0x17, 0x0f, 0x2a, 255);   // --night
            // the field under the notch too, as the page was (viewport-fit=cover); App.Safe.cs keeps the panels clear of it
            PlayerSettings.Android.renderOutsideSafeArea = true;
            // the joystick goes anywhere on the field: a drag from the bottom or top edge must not close the game at once
            // (iOS asks for a second swipe)
            PlayerSettings.iOS.deferSystemGesturesMode = UnityEngine.iOS.SystemGestureDeferMode.BottomEdge | UnityEngine.iOS.SystemGestureDeferMode.TopEdge;

            // Android: IL2CPP on 64-bit ARM (the stores take nothing else); iOS is IL2CPP always
            PlayerSettings.SetScriptingBackend(android, ScriptingImplementation.IL2CPP);
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
            PlayerSettings.SetManagedStrippingLevel(android, ManagedStrippingLevel.Low);
            PlayerSettings.SetManagedStrippingLevel(ios, ManagedStrippingLevel.Low);

            // the keys and the gamepad read the old Input Manager (ProjectSettings/InputManager.asset): it must be on.
            // 0 old, 1 new (Input System package), 2 both; a change takes an editor restart
            var ps = AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset");
            if (ps.Length > 0)
            {
                var so = new SerializedObject(ps[0]);
                var input = so.FindProperty("activeInputHandler");
                if (input != null && input.intValue == 1)
                {
                    input.intValue = 2;
                    so.ApplyModifiedProperties();
                    Debug.LogWarning("Twilight: Active Input Handling set to Both (the keys and the gamepad use the old Input Manager). Restart the editor.");
                }
            }
            AssetDatabase.SaveAssets();
            Debug.Log("Twilight: project set up (scene " + SCENE + ", id " + APP_ID + ")");
        }

        // ---------- builds (into unity/Builds/, which git leaves out) ----------
        [MenuItem("Twilight/Build Android APK (to install on a phone)")]
        public static void BuildAndroidApk()
        {
            EditorUserBuildSettings.buildAppBundle = false;
            Build(BuildTarget.Android, "Builds/Android/Twilight.apk");
        }

        [MenuItem("Twilight/Build Android App Bundle (for Google Play)")]
        public static void BuildAndroidBundle()
        {
            EditorUserBuildSettings.buildAppBundle = true;
            Build(BuildTarget.Android, "Builds/Android/Twilight.aab");
        }

        // an Xcode project: Xcode on a Mac signs it and puts it on an iPhone
        [MenuItem("Twilight/Build iOS (Xcode project)")]
        public static void BuildIos() => Build(BuildTarget.iOS, "Builds/iOS");

        static void Build(BuildTarget target, string path)
        {
            SetUp();
            Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(path)));
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { SCENE },
                locationPathName = path,
                target = target,
                targetGroup = BuildPipeline.GetBuildTargetGroup(target),
                options = BuildOptions.None,
            });
            var s = report.summary;
            if (s.result == BuildResult.Succeeded)
            {
                Debug.Log($"Twilight: {target} build in {path}, {s.totalSize / 1048576.0:F1} MB, {s.totalTime.TotalSeconds:F0} s");
                if (!Application.isBatchMode) EditorUtility.RevealInFinder(path);
            }
            else
            {
                Debug.LogError($"Twilight: {target} build {s.result}, {s.totalErrors} errors (see the Console)");
                if (Application.isBatchMode) EditorApplication.Exit(1);
            }
        }
    }
}
