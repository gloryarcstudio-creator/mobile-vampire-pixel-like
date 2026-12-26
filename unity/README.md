# «Сумеречный рубеж» на Unity

Перенос HTML5-версии (папка `src/`, эталон — коммит 22c4d06, цикл 216) на Unity 6.7 LTS (6000.7).

## Как открыть

1. Поставить Unity Hub и редактор Unity 6.7 LTS с модулями Android Build Support и iOS Build Support.
2. В Unity Hub: Add → Add project from disk → выбрать папку `unity/` этого репозитория.
3. Первое открытие соберёт папку `Library/` (несколько минут), её в git нет.
4. При первом открытии проект сам себя настроит (`Assets/Editor/ProjectSetup.cs`): создаст пустую сцену
   `Assets/Scenes/Main.unity` и впишет её в сборку, задаст имя, id, поворот экрана и прочее для телефонов (список ниже).
   Если в консоли просьба перезапустить редактор (включился старый Input Manager, им читаются клавиши и геймпад), —
   перезапустить. Повторить настройку: меню Twilight → Set up project.
5. Нажать Play. Игра сама встаёт в открытую сцену (`Assets/Scripts/App/Boot.cs`), класть в сцену ничего не нужно.
6. Вид телефона: окно Game → вкладка Simulator, выбрать телефон (там видно и вырез экрана).

## Как собрать для телефона

Сборки — в меню Twilight, файлы ложатся в `unity/Builds/` (в git её нет).

**Android.** В Unity Hub: Installs → Unity 6.7 → Add modules → Android Build Support вместе с OpenJDK и Android SDK &
NDK Tools. Потом:

- Twilight → Build Android APK — `Builds/Android/Twilight.apk`. Его можно скинуть на телефон и поставить (телефон
  спросит разрешение ставить приложения не из магазина). Или включить на телефоне режим разработчика и отладку по USB,
  подключить кабелем и нажать File → Build And Run.
- Twilight → Build Android App Bundle — `Builds/Android/Twilight.aab` для Google Play. Для магазина нужен свой ключ
  подписи: Edit → Project Settings → Player → Android → Publishing Settings → Keystore Manager (без него Unity
  подписывает отладочным ключом, Google Play такой не примет). Ключ и пароль хранить вне репозитория.

**iOS.** Нужен Mac с Xcode и модуль iOS Build Support. Twilight → Build iOS делает проект Xcode в `Builds/iOS`.
Открыть в Xcode `Unity-iPhone.xcodeproj`, в Signing & Capabilities выбрать Team (для своего iPhone хватает
бесплатного Apple ID, такая сборка живёт 7 дней), подключить телефон и нажать Run.

Из командной строки (без окна редактора):

```
Unity -batchmode -quit -projectPath unity -executeMethod Twilight.EditorTools.ProjectSetup.BuildAndroidApk -logFile -
```

(`BuildAndroidBundle`, `BuildIos` — так же; при ошибке код выхода 1.)

Что задаёт настройка: компания Gloryarc Studio, имя «Сумеречный рубеж», версия 0.1.0, id
`com.gloryarcstudio.twilightfrontier` (поменять до первой загрузки в магазин, после — нельзя; константа `APP_ID` в
`ProjectSetup.cs`), экран стоя и набок (вверх ногами — нет), без строки состояния, поле рисуется и под вырезом экрана,
а панели, HUD и кнопка рывка отступают от выреза и полоски «домой» (`App.Safe.cs`, как `env(safe-area-inset-*)` в
HTML-версии), на iOS свайп от верхнего и нижнего края не закрывает игру с первого раза. Android: IL2CPP, ARM64.
Иконка приложения — та же, что у HTML-версии (луна над зубцами стены и герой, `Core/Draw/AppIcon.cs`, перенос
`iconURL` из `title.js`): `Assets/Art/Icon/AppIcon.png` (1024, без прозрачности, как требует App Store) идёт на iOS и
старые иконки Android, а на Android 8+ — адаптивная иконка из двух слоёв (`AdaptiveBack.png` — сцена, `AdaptiveFore.png`
— герой), сцена в ней шире на 14 точек с каждой стороны, чтобы лаунчер, обрезая края под круг или квадрат, не срезал
героя и луну. Перерисовать после изменения героя или сцены: `dotnet run -c Release -- appicon /tmp/icon` в
`Tests/Parity` и скопировать три файла в `Assets/Art/Icon`; `js/appicon.js` даёт иконку HTML-версии из Chromium
для сверки (`icon45.png`).

Скорость: кадр поля рисуется на процессоре (свой холст, `Core/Draw/Canvas2D.cs`), на ПК это 1,3–2 мс на кадр (до 4 мс в
«Туманной топи» с испытанием «Безлунье»); на телефоне под IL2CPP ждём в несколько раз больше, но в пределах 16 мс на кадр при 60 к/с.
Быстрые пути холста (заливка целыми пикселями, непрозрачные пиксели картинок, запоминание смешивания пар «источник —
фон» в больших вызовах) не меняют ни одного пикселя: проверено `drawcmp` и сверкой кадров с Chromium. Проверить на
своём телефоне: Development Build с Autoconnect Profiler (File → Build Settings) и окно Profiler.

### Сборка на GitHub

APK для Android собирает GitHub Actions (`.github/workflows/unity-android.yml`): `buildalon/unity-setup` ставит на
машину GitHub Unity 6.7 с модулем Android, `buildalon/activate-unity-license` входит в аккаунт Unity (бесплатной
лицензии Personal хватает почты и пароля), дальше Unity собирает проект (`ProjectSetup.SetUp`, затем
`ProjectSetup.BuildCi`). Сборка идёт сама после каждого изменения в `unity/` на этой ветке или в `main`, или по кнопке
Run workflow на вкладке Actions (кнопка появится после слияния в `main`). Готовый `Twilight.apk` лежит в разделе
Artifacts внизу страницы запуска (вкладка Actions → запуск «Unity Android build»), его можно скачать с телефона, войдя в
GitHub.

Нужны два секрета репозитория (Settings → Secrets and variables → Actions → New repository secret): `UNITY_EMAIL`
(или `UNITY_USERNAME`) — почта аккаунта Unity и `UNITY_PASSWORD` — его пароль. Без них сборка пропускается. Если на
аккаунте включена двухфакторная проверка, вход по паролю не пройдёт. Секреты видит только GitHub Actions, в логах они
скрыты, а сборки из чужих форков их не получают.

Без своего ключа подписи каждая сборка подписана новым отладочным ключом, поэтому новый APK встанет только после
удаления старого (сохранения при этом пропадут). Чтобы обновлять игру поверх, нужен постоянный ключ: секреты
`ANDROID_KEYSTORE_BASE64` (файл keystore в base64), `ANDROID_KEYSTORE_PASS`, `ANDROID_KEYALIAS_NAME`,
`ANDROID_KEYALIAS_PASS`. Тот же ключ потом пойдёт и для Google Play.

Gradle берёт плагин Android и его библиотеки из Maven Google, и изредка эта загрузка на машине GitHub срывается
(«Plugin com.android.application 9.1.1 was not found», так упали сборки циклов 259 и 261, хотя код собрался). Поэтому
загрузки Gradle хранятся в кэше между сборками, а сборку, упавшую только на загрузке, Actions сам повторяет до трёх раз
с минутной паузой; любая другая ошибка останавливает сборку сразу.

iOS на GitHub пока не собирается: для установки на iPhone нужна машина с macOS и платный аккаунт Apple Developer.

## Что уже работает (шаг 5)

Забег целиком: поле, все враги и события, джойстик (палец или мышь, тянуть в любом месте поля), WASD/стрелки, рывок
(пробел), пауза (Esc), HUD (опыт, таймер, оружие, полосы стража и событий, серия, баннеры), карточки уровня и сундука,
переброс и изгнание, знамения, торговец, итоги забега с золотом, рекордами, достижениями, поручениями и мастерством,
Вечная ночь после победы. Прогресс между забегами (золото, достижения, бестиарий, летопись, рекорды, поручения дня,
Вызов дня) сохраняется в файлы, начатый забег тоже: после закрытия приложения меню предлагает «Продолжить».
Меню как в HTML-версии: заставка с ночной сценой, «В бой» (карты, испытания, герои с обликами и покупкой), Святилище,
Поручения, Вызов дня, Достижения, Бестиарий (враги, события карт, дары), Летопись, Оружейная, «Как играть», Настройки
(`sr_opts.json`); подсказки первого забега и надпись с картой в начале забега. Пауза с вкладками «Урон», «Эволюции»,
«Герой»; в итогах урон оружия, раны и график хода забега. Сцена открытия сундука, «Жребий», строки «было → станет» на
карточках. Рамка для стрелок и геймпада (кнопки — `KeyCode.JoystickButtonN`, стик и крестовина — оси `PadX`/`PadY`/
`PadDX`/`PadDY` из `ProjectSettings/InputManager.asset`). Раскладки под размер экрана как в HTML-версии: классы `wide`
(от 760 px в ширину, ПК), `xwide` (от 1100 px) и `land` (телефон набок) на корне интерфейса, в пикселях панели.
Звук как в HTML-версии: 414 звуков, 20 музыкальных тем, «воздух» каждой карты, приглушение мелочи в гуще боя, шаги
стража, сердце при малом здоровье; в настройках «Звук», «Музыка», громкость (5 делений) и «Вибрация» (на телефоне),
на паузе — «Звук» и «Музыка» (`sr_sound.json`).

Сохранения лежат в `Application.persistentDataPath`: `sr_meta.json` (прогресс), `sr_run.json` (начатый забег),
`sr_best.json` (лучшее время). Каждый файл пишется целиком во временный и потом подменяется.

## Устройство

- `Assets/Scripts/Core/` — ядро игры: чистый C# без ссылок на UnityEngine (сборка `Twilight.Core`, `noEngineReferences`). Это перенос `src/config.js` и `src/core.js` один к одному: те же числа, тот же генератор случайных чисел, тот же шаг 1/60 с.
- `Core/Data/` — таблицы игры (оружие, враги, карты, герои, знамения…). Файлы `*.g.cs` делает `Tools/datagen.js` из `src/config.js`, руками их не править: поменять `config.js` и запустить генератор заново. Имена полей те же, что в JS (`CONFIG.hero.spill.r`, `ENEMIES["bat"].speed`), чтобы перенесённый код читался как оригинал. Чего у записи нет, то в C# `NaN` (число), `false` или `null`.
- `Core/Js/` — то, чем JS отличается от C#. `JsMath.cs` — математика ровно как в движке V8 (браузер Chrome, node): sin, cos, atan2, exp, pow, asin, hypot, round, imul; стандартная `System.Math` расходится с V8 в последних битах в 3–40% случаев, а забег с тем же зерном должен совпадать шаг в шаг. `JsMap.cs` — словарь, помнящий порядок ключей, как объект JS. `JsNum.cs` — число в строку так, как пишет JS.
- `Assets/Scripts/App/` — то, что связывает ядро с Unity (сборка `Twilight.App`), перенос `main.js` и `input.js`:
  цикл с шагом 1/60 с, поле (`FieldView`: холст `Render.Screen` → текстура, по пикселю без сглаживания), джойстик и
  клавиши (`AppInput`), панели на UI Toolkit (`App.Cards.cs`, вид — `Assets/Resources/UI/App.uss`), HUD
  (`App.Hud.cs`), события забега (`App.Events.cs`), сохранения и прогресс (`App.Meta.cs`), всплывающие сообщения
  (`App.Toast.cs`), экраны меню (`App.Menu.cs`, `App.Codex.cs`, `App.Settings.cs`), подсказки (`App.Tips.cs`), цель забега (`App.Aim.cs`),
  заставка (`TitleArt.cs`, перенос `title.js`), пауза и итоги (`App.Pause.cs`), сундук и «Жребий» (`App.Chest.cs`),
  рамка и геймпад (`App.Nav.cs`), звук и вибрация (`Sfx.cs`). Тексты из `main.js` (события карт, дары, достижения, подписи чисел
  оружия) — в `UiText.g.cs`, его пишет `node unity/Tools/uitext.js`.
- `Core/Sound/` — звук: синтезатор, как в браузере, а не записанные файлы. `WebAudio.cs` — маленький WebAudio на C#
  (генераторы как в Chromium: таблицы волн с теми же гармониками, фильтры по формулам спецификации, автоматизация
  громкости и высоты по кадрам), `Audio.cs` — перенос `src/audio.js` строка в строку (музыка по шагам, воздух карт,
  микшер), `Audio.Sfx.cs` (звуки; пишет `python3 unity/Tools/sfx2cs.py`) и `Music.g.cs` (темы и воздух карт; пишет
  `node unity/Tools/audiogen.js`). В Unity звук отдаёт `SfxOut` (`OnAudioFilterRead` на объекте с `AudioListener`):
  он сам считает каждый блок на звуковом потоке, игра только зовёт `play`, `music`, `ambience`.
- `Core/Js/JsJson.cs` — JSON для своих классов (по полям, как `JSON.stringify`); им пишутся забег (`Sim.Save.cs`) и
  прогресс (класс `Meta` в `Sim.Meta.cs`, поля названы как в `sr_meta` HTML-версии).
- `Assets/Resources/Fonts/` — шрифты Press Start 2P и Rubik (лицензия SIL OFL, файлы рядом). Rubik — три начертания,
  вырезанные из переменного шрифта (`fonttools varLib.instancer`).
- `Assets/Editor/` — только для редактора (сборка `Twilight.Editor`): настройка проекта и сборки (`ProjectSetup.cs`).
- `Tests/` — лежит вне `Assets/`, Unity её не видит.
  - `Tests/UnityCheck/` — собирает `App` против ядра (отдельной сборкой, как по asmdef в Unity) и сборок UnityEngine (старой версии, с nuget.org), чтобы ловить
    ошибки в коде под Unity без редактора; как скачать сборки — в начале `UnityCheck.csproj`.
  - `Tests/EditorCheck/` — то же для `Assets/Editor` против сборок UnityEditor (nuget-пакет `unity3d.sdk`; как
    скачать — в начале `EditorCheck.csproj`).
  - `Tests/Parity/` — консольная программа на .NET 8, сверяет C#-ядро с JS-версией.
  - `Tests/Parity/js/` — скрипты для node, которые пишут эталонные данные из JS.
  - `Tests/Standard/` — собирает ядро так, как его соберёт Unity (.NET Standard 2.1, C# 9): `dotnet build unity/Tests/Standard`.
- `Tools/` — генераторы: `datagen.js` пишет таблицы игры на C#; `metas.py` дописывает недостающие `.meta` с постоянными GUID (их считает из пути файла), чтобы ссылки не ломались между машинами.

## Сверка с JS

```
node unity/Tests/Parity/js/mathgen.js /tmp/math.bin
cd unity/Tests/Parity && dotnet run -c Release -- math /tmp/math.bin
```

Ожидается `0 differences` во всех функциях.

```
node unity/Tools/datagen.js
node unity/Tests/Parity/js/datadump.js /tmp/data.json
cd unity/Tests/Parity && dotnet run -c Release -- data /tmp/data.json
```

Ожидается `tables ok` и `xpForLevel / shrineCost ok`.

Забеги: `js/trace.js` пишет забег бота в JS (входы и хеш состояния после каждого шага), `run` проигрывает его в C#:

```
cd unity/Tests/Parity
node js/trace.js /tmp/f.json --seed 1 --map forest --hero wanderer --steps 3600
dotnet run -c Release -- run /tmp/f.json
```

Сохранения: тот же забег, каждые N шагов `saveRun` → `loadRun`; загруженный забег должен совпасть с сохранённым во всём,
кроме того, что `loadRun` сбрасывает нарочно (снаряды, эффекты, искры в полёте), второй круг ничего не меняет, а сам
забег по-прежнему совпадает с JS:

```
dotnet run -c Release -- save /tmp/f.json 1800 600
```

Прогресс между забегами: `js/metacheck.js` дважды засчитывает забег (на середине и в конце) в прогресс из
`js/meta0.json` функциями `core.js` (достижения, поручения, мастерство, бестиарий, летопись, рекорды, планы поручений
на месяц, покупки), `meta` делает то же в C# и сравнивает:

```
node js/metacheck.js /tmp/f.json /tmp/meta.json
dotnet run -c Release -- meta /tmp/f.json /tmp/meta.json
```

Звук: `js/sound.js` играет каждый звук, тему и воздух карты из `audio.js` в Chromium (`OfflineAudioContext`, 44,1 кГц,
одинаковый `Math.random` с зерном), `sound` играет то же в C# и сравнивает громкость по 10 мс, высоту тона и саму волну
(корреляция сэмплов в каждом окне). Сейчас все 443: громкость в пределах 0,03 дБ, огибающие r ≥ 0,999, волна r ≥ 0,987.
`soundperf` меряет, сколько стоит звук густого боя (тема, воздух карты, звук на каждый кадр):

```
node js/sound.js /tmp/sound.json
dotnet run -c Release -- sound /tmp/sound.json
dotnet run -c Release -- soundperf 20
```

Кадры: `js/frames.js` гоняет забег в Chromium с настоящим `render.js` (рисует каждый шаг, хеш состояния после
отрисовки, кадр каждые K шагов), `frames` делает то же в C# и сравнивает и состояния, и кадры (норма — меньше 1% точек
расходятся сильнее чем на 32 из 255; с OUTDIR кладёт PNG: JS | C# | разница ×4):

```
node js/frames.js /tmp/fr.json --seed 1 --map forest --steps 3600 --every 600
dotnet run -c Release -- frames /tmp/fr.json /tmp/fr
```

Чтобы проверить картинку нового врага или явления, кадры берут густо, но только там, где оно есть: `--from K` начинает
кадры с шага K, `--if-hazard KIND` оставляет кадр, только пока на поле живёт опасность такого вида (`--god` — бессмертный
герой, чтобы забег дожил). Так проверялся Солнцелов (цикл 218):

```
node js/frames.js /tmp/sun.json --seed 1 --map dunes --steps 24000 --every 15 --from 16200 --if-hazard sun --god
dotnet run -c Release -- frames /tmp/sun.json /tmp/sun
```

Часы и `Math.random` страницы frames.js прибивает после `setContent` (`page.evaluate`): `addInitScript` до такой
страницы не доходит, и до цикла 219 отрисовка в Chromium брала настоящие часы. От них зависят покачивание грифов в
небе и ветер, поэтому грифы расходились с C# на пиксель (до 0,4% кадра, в пределах допуска). С прибитыми часами кадры
песков с караваном (цикл 219, 176 кадров) расходятся не больше чем на 0,02%.

Скорость отрисовки: `drawperf` — бессмертный герой ходит кругом, кадр рисуется на буфер телефона 390×844 при dpr 3,
по минутам игры печатается шаг, кадр и худший кадр. С OUT пишет хеш каждого кадра и каждый 600-й кадр целиком, а
`drawcmp` сравнивает два таких прогона: ускорение холста не должно менять ни одного кадра.

```
dotnet run -c Release -- drawperf 3600 1 forest /tmp/before
dotnet run -c Release -- drawperf 3600 1 forest /tmp/after
dotnet run -c Release -- drawcmp /tmp/before /tmp/after
```

## Правила для кода ядра

- Только C# 9 и .NET Standard 2.1 (то, что умеет Unity).
- Все числа — `double`, как в JS. Отсутствующее число из JS (`undefined`) — `double.NaN`.
- Вся математика — через `JsMath`, не через `System.Math`.
- Сортировки устойчивые, словари помнят порядок вставки (как объекты JS).
