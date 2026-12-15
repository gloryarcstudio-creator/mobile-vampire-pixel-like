# «Сумеречный рубеж» на Unity

Перенос HTML5-версии (папка `src/`, эталон — коммит 22c4d06, цикл 216) на Unity 6.7 LTS (6000.7).

## Как открыть

1. Поставить Unity Hub и редактор Unity 6.7 LTS с модулями Android Build Support и iOS Build Support.
2. В Unity Hub: Add → Add project from disk → выбрать папку `unity/` этого репозитория.
3. Первое открытие соберёт папку `Library/` (несколько минут), её в git нет.

## Устройство

- `Assets/Scripts/Core/` — ядро игры: чистый C# без ссылок на UnityEngine (сборка `Twilight.Core`, `noEngineReferences`). Это перенос `src/config.js` и `src/core.js` один к одному: те же числа, тот же генератор случайных чисел, тот же шаг 1/60 с.
- `JsMath.cs` — математика ровно как в движке V8 (браузер Chrome, node): sin, cos, atan2, exp, pow, asin, hypot, round, imul. Стандартная `System.Math` расходится с V8 в последних битах в 3–40% случаев, а забег с тем же зерном должен совпадать шаг в шаг.
- `Tests/` — лежит вне `Assets/`, Unity её не видит.
  - `Tests/Parity/` — консольная программа на .NET 8, сверяет C#-ядро с JS-версией.
  - `Tests/Parity/js/` — скрипты для node, которые пишут эталонные данные из JS.
  - `Tests/metas.py` — дописывает недостающие `.meta` с постоянными GUID (их считает из пути файла), чтобы ссылки не ломались между машинами.

## Сверка с JS

```
node unity/Tests/Parity/js/mathgen.js /tmp/math.bin
cd unity/Tests/Parity && dotnet run -c Release -- math /tmp/math.bin
```

Ожидается `0 differences` во всех функциях.

## Правила для кода ядра

- Только C# 9 и .NET Standard 2.1 (то, что умеет Unity).
- Все числа — `double`, как в JS. Отсутствующее число из JS (`undefined`) — `double.NaN`.
- Вся математика — через `JsMath`, не через `System.Math`.
- Сортировки устойчивые, словари помнят порядок вставки (как объекты JS).
