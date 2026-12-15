# «Сумеречный рубеж» на Unity

Перенос HTML5-версии (папка `src/`, эталон — коммит 22c4d06, цикл 216) на Unity 6.7 LTS (6000.7).

## Как открыть

1. Поставить Unity Hub и редактор Unity 6.7 LTS с модулями Android Build Support и iOS Build Support.
2. В Unity Hub: Add → Add project from disk → выбрать папку `unity/` этого репозитория.
3. Первое открытие соберёт папку `Library/` (несколько минут), её в git нет.
4. Нажать Play. Сцена не нужна: игра сама встаёт в любую открытую сцену (`Assets/Scripts/App/Boot.cs`).
   Если клавиши не работают: Edit → Project Settings → Player → Other Settings → Active Input Handling → «Both»
   (или «Input Manager (Old)»). Палец и мышь работают при любой настройке.
5. Вид телефона: окно Game → вкладка Simulator, выбрать телефон.

## Что уже работает (шаг 3в)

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
(от 760 px в ширину, ПК), `xwide` (от 1100 px) и `land` (телефон набок) на корне интерфейса, в пикселях панели. Пока нет
звука.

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
  (`App.Toast.cs`), экраны меню (`App.Menu.cs`, `App.Codex.cs`, `App.Settings.cs`), подсказки (`App.Tips.cs`),
  заставка (`TitleArt.cs`, перенос `title.js`), пауза и итоги (`App.Pause.cs`), сундук и «Жребий» (`App.Chest.cs`),
  рамка и геймпад (`App.Nav.cs`). Тексты из `main.js` (события карт, дары, достижения, подписи чисел
  оружия) — в `UiText.g.cs`, его пишет `node unity/Tools/uitext.js`.
- `Core/Js/JsJson.cs` — JSON для своих классов (по полям, как `JSON.stringify`); им пишутся забег (`Sim.Save.cs`) и
  прогресс (класс `Meta` в `Sim.Meta.cs`, поля названы как в `sr_meta` HTML-версии).
- `Assets/Resources/Fonts/` — шрифты Press Start 2P и Rubik (лицензия SIL OFL, файлы рядом). Rubik — три начертания,
  вырезанные из переменного шрифта (`fonttools varLib.instancer`).
- `Tests/` — лежит вне `Assets/`, Unity её не видит.
  - `Tests/UnityCheck/` — собирает `App` с ядром против сборок UnityEngine (старой версии, с nuget.org), чтобы ловить
    ошибки в коде под Unity без редактора; как скачать сборки — в начале `UnityCheck.csproj`.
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

## Правила для кода ядра

- Только C# 9 и .NET Standard 2.1 (то, что умеет Unity).
- Все числа — `double`, как в JS. Отсутствующее число из JS (`undefined`) — `double.NaN`.
- Вся математика — через `JsMath`, не через `System.Math`.
- Сортировки устойчивые, словари помнят порядок вставки (как объекты JS).
