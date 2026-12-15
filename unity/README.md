# «Сумеречный рубеж» на Unity

Перенос HTML5-версии (папка `src/`, эталон — коммит 22c4d06, цикл 216) на Unity 6.7 LTS (6000.7).

## Как открыть

1. Поставить Unity Hub и редактор Unity 6.7 LTS с модулями Android Build Support и iOS Build Support.
2. В Unity Hub: Add → Add project from disk → выбрать папку `unity/` этого репозитория.
3. Первое открытие соберёт папку `Library/` (несколько минут), её в git нет.

## Устройство

- `Assets/Scripts/Core/` — ядро игры: чистый C# без ссылок на UnityEngine (сборка `Twilight.Core`, `noEngineReferences`). Это перенос `src/config.js` и `src/core.js` один к одному: те же числа, тот же генератор случайных чисел, тот же шаг 1/60 с.
- `Core/Data/` — таблицы игры (оружие, враги, карты, герои, знамения…). Файлы `*.g.cs` делает `Tools/datagen.js` из `src/config.js`, руками их не править: поменять `config.js` и запустить генератор заново. Имена полей те же, что в JS (`CONFIG.hero.spill.r`, `ENEMIES["bat"].speed`), чтобы перенесённый код читался как оригинал. Чего у записи нет, то в C# `NaN` (число), `false` или `null`.
- `Core/Js/` — то, чем JS отличается от C#. `JsMath.cs` — математика ровно как в движке V8 (браузер Chrome, node): sin, cos, atan2, exp, pow, asin, hypot, round, imul; стандартная `System.Math` расходится с V8 в последних битах в 3–40% случаев, а забег с тем же зерном должен совпадать шаг в шаг. `JsMap.cs` — словарь, помнящий порядок ключей, как объект JS. `JsNum.cs` — число в строку так, как пишет JS.
- `Tests/` — лежит вне `Assets/`, Unity её не видит.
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

## Правила для кода ядра

- Только C# 9 и .NET Standard 2.1 (то, что умеет Unity).
- Все числа — `double`, как в JS. Отсутствующее число из JS (`undefined`) — `double.NaN`.
- Вся математика — через `JsMath`, не через `System.Math`.
- Сортировки устойчивые, словари помнят порядок вставки (как объекты JS).
