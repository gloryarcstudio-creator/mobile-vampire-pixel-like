// What a fresh checkout lacks and a phone build needs: a scene in the build list (an empty one: Boot puts the camera
// and the game in at start), the player settings for Android and iOS, and the builds themselves. The setup runs by
// itself the first time the project opens (when the scene is missing) and again from the menu Twilight → Set up
// project; the builds are on the same menu, and on the command line:
//   Unity -batchmode -quit -projectPath unity -executeMethod Twilight.EditorTools.ProjectSetup.BuildAndroidApk
// GitHub builds the APK with BuildCi (.github/workflows/unity-android.yml).
using System;
using System.Collections.Generic;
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
            SetIcons();
            AssetDatabase.SaveAssets();
            Debug.Log("Twilight: project set up (scene " + SCENE + ", id " + APP_ID + ")");
        }

        // ---------- the app icon (Assets/Art/Icon, drawn by Core/Draw/AppIcon.cs: `Parity appicon`) ----------
        // AppIcon.png (1024, opaque) is the default icon, so iOS and Android's legacy and round icons; Android 8 and
        // later take the adaptive one: AdaptiveBack.png (the scene) under AdaptiveFore.png (the hero), 432 each.
        const string ICONS = "Assets/Art/Icon/";

        static void SetIcons()
        {
            var icon = IconTexture("AppIcon.png"); var back = IconTexture("AdaptiveBack.png"); var fore = IconTexture("AdaptiveFore.png");
            if (icon == null || back == null || fore == null) { Debug.LogWarning("Twilight: the icons in " + ICONS + " are missing"); return; }
#if UNITY_2021_2_OR_NEWER
            var all = NamedBuildTarget.Unknown; var android = NamedBuildTarget.Android; var ios = NamedBuildTarget.iOS;
            PlayerSettings.SetIcons(all, Fill(icon, PlayerSettings.GetIconSizes(all, IconKind.Any).Length), IconKind.Any);
#else
            var all = BuildTargetGroup.Unknown; var android = BuildTargetGroup.Android; var ios = BuildTargetGroup.iOS;
            PlayerSettings.SetIconsForTargetGroup(all, Fill(icon, PlayerSettings.GetIconSizesForTargetGroup(all, IconKind.Any).Length), IconKind.Any);
#endif
            foreach (var target in new[] { android, ios })
            {
                try
                {
                    foreach (var kind in PlayerSettings.GetSupportedIconKindsForPlatform(Group(target)))   // it takes only the old group
                    {
                        var icons = PlayerSettings.GetPlatformIcons(target, kind);
                        // Android's adaptive icon: background, foreground, then (Unity 6: three layers) the monochrome one a
                        // themed launcher tints, for which the hero's silhouette on the clear foreground serves
                        foreach (var pi in icons)
                            pi.SetTextures(pi.maxLayerCount >= 3 ? new[] { back, fore, fore } : pi.maxLayerCount == 2 ? new[] { back, fore } : Fill(icon, pi.maxLayerCount));
                        PlayerSettings.SetPlatformIcons(target, kind, icons);
                    }
                }
                catch (Exception e) { Debug.Log("Twilight: no " + target + " icons set (" + e.Message + ")"); }   // its module is not installed
            }
        }

#if UNITY_2021_2_OR_NEWER
        static BuildTargetGroup Group(NamedBuildTarget t) => t.ToBuildTargetGroup();
#else
        static BuildTargetGroup Group(BuildTargetGroup t) => t;
#endif
        static Texture2D[] Fill(Texture2D t, int n) { var a = new Texture2D[Math.Max(1, n)]; for (int i = 0; i < a.Length; i++) a[i] = t; return a; }

        // pixel art: no compression and no mipmaps, so the launcher's sizes come from the picture itself
        static Texture2D IconTexture(string file)
        {
            string path = ICONS + file;
            if (AssetImporter.GetAtPath(path) is TextureImporter ti &&
                (ti.textureCompression != TextureImporterCompression.Uncompressed || ti.mipmapEnabled || ti.npotScale != TextureImporterNPOTScale.None || !ti.alphaIsTransparency))
            {
                ti.textureCompression = TextureImporterCompression.Uncompressed;
                ti.mipmapEnabled = false;
                ti.npotScale = TextureImporterNPOTScale.None;
                ti.alphaIsTransparency = true;
                ti.SaveAndReimport();
            }
            return AssetDatabase.LoadAssetAtPath<Texture2D>(path);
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

        // ---------- the GitHub build (.github/workflows/unity-android.yml) ----------
        // The workflow runs Unity twice: SetUp alone first (a fresh checkout has no ProjectSettings.asset, and the input
        // handling SetUp switches on takes a restart to count), then this, with -customBuildTarget, -customBuildPath,
        // -buildVersion, -androidVersionCode, -androidExportType (the names game-ci/unity-builder uses too). The keystore
        // (a file in the project) comes as -androidKeystoreName, -androidKeystorePass, -androidKeyaliasName,
        // -androidKeyaliasPass or, kept off the command line, as the environment's ANDROID_KEYSTORE_NAME,
        // ANDROID_KEYSTORE_PASS, ANDROID_KEYALIAS_NAME, ANDROID_KEYALIAS_PASS. Without one Unity signs with a debug key
        // made afresh on each machine.
        public static void BuildCi()
        {
            var a = CommandLine();
            SetUp();
            var target = (BuildTarget)Enum.Parse(typeof(BuildTarget), Arg(a, "customBuildTarget", "Android"));
            string version = Arg(a, "buildVersion", "");
            if (version != "" && version != "none") PlayerSettings.bundleVersion = version;
            if (target == BuildTarget.Android)
            {
                if (int.TryParse(Arg(a, "androidVersionCode", ""), out int code) && code > 0) PlayerSettings.Android.bundleVersionCode = code;
                string keystore = Arg(a, "androidKeystoreName", Env("ANDROID_KEYSTORE_NAME"));
                PlayerSettings.Android.useCustomKeystore = keystore != "";
                if (keystore != "")
                {
                    PlayerSettings.Android.keystoreName = keystore;
                    PlayerSettings.Android.keystorePass = Arg(a, "androidKeystorePass", Env("ANDROID_KEYSTORE_PASS"));
                    PlayerSettings.Android.keyaliasName = Arg(a, "androidKeyaliasName", Env("ANDROID_KEYALIAS_NAME"));
                    PlayerSettings.Android.keyaliasPass = Arg(a, "androidKeyaliasPass", Env("ANDROID_KEYALIAS_PASS"));
                }
                EditorUserBuildSettings.buildAppBundle = Arg(a, "androidExportType", "androidPackage") == "androidAppBundle";
            }
            Debug.Log($"Twilight: CI build {target} {PlayerSettings.bundleVersion}, keystore {(PlayerSettings.Android.useCustomKeystore ? "set" : "debug")}");
            Build(target, Arg(a, "customBuildPath", "Builds/" + target));
        }

        // "-name value" pairs of the command line; a name followed by another name (or by nothing) has an empty value
        static Dictionary<string, string> CommandLine()
        {
            var args = Environment.GetCommandLineArgs();
            var d = new Dictionary<string, string>();
            for (int i = 0; i < args.Length; i++)
            {
                if (!args[i].StartsWith("-")) continue;
                bool hasValue = i + 1 < args.Length && !args[i + 1].StartsWith("-");
                d[args[i].Substring(1)] = hasValue ? args[++i] : "";
            }
            return d;
        }
        static string Arg(Dictionary<string, string> a, string name, string fallback) =>
            a.TryGetValue(name, out var v) && v != "" ? v : fallback;
        static string Env(string name) => Environment.GetEnvironmentVariable(name) ?? "";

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
