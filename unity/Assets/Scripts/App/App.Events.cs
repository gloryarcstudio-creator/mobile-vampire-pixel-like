// main.js: what the page does with the run's events (handleEvents) — shakes, banners, the slow beat after a guardian
// or an elite falls, the guardian's footsteps before it is seen, the heartbeat at low health — and the tips the events
// call up (wantTip; the tips themselves come with the saves, as which ones were seen is kept in the progress).
using System;
using System.Collections.Generic;
using Twilight.Core;
using UnityEngine;
using static Twilight.Core.Config;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

namespace Twilight.App
{
    public sealed partial class App
    {
        readonly Sfx sfx = new Sfx();
        // Колесо года: the seasons by name, and what each gives (the banner as it turns)
        static readonly string[] YEAR_NAMES = { "Весна", "Лето", "Осень", "Зима" };
        static readonly string[] YEAR_GIFTS = { "здоровье +1 в секунду", "урон +25%", "опыта +30%", "враги на 15% медленнее" };

        static readonly Dictionary<string, string[]> BANNERS = new Dictionary<string, string[]>
        {
            ["swarm"] = new[] { "Стая налетает!", "" },
            ["snzbless2"] = new[] { "Будь здоров!", "good" },   // Чих к правде: thirty of them after one of his
            ["eglbig"] = new[] { "Третий раз подряд: вдвое!", "good" },   // Орёл или решка
            ["gstguest"] = new[] { "Гость на порог!", "good" },   // Упала вилка
            ["dwnflood"] = new[] { "Третьи петухи! Заря!", "good" }, ["dwnmiss"] = new[] { "Заря погасла", "" },   // Третьи петухи
            ["crncatch"] = new[] { "Колесом дорога!", "good" },   // Журавлиный клин
            ["muhtake"] = new[] { "Мухобойка!", "good" },
            ["emltake"] = new[] { "Емелина печь!", "good" },
            ["kosopen"] = new[] { "Кощеев ларец!", "good" },
            ["btrtake"] = new[] { "Тридцать три богатыря!", "good" },
            ["dvotake"] = new[] { "Двое из сумы!", "good" },
            ["mlktake"] = new[] { "Молочная река, кисельные берега!", "good" },   // Крынка молока
            ["mlkbutter"] = new[] { "Сбили масло!", "good" },
            ["kastake"] = new[] { "Горшочек, вари!", "good" },   // Горшочек каши
            ["kasripe"] = new[] { "Каша поспела: беги к горшочку!", "good" },
            ["kasstop"] = new[] { "Горшочек, не вари!", "good" },
            ["kasover"] = new[] { "Каша убежала…", "bad" },
            ["kaseat"] = new[] { "Наелся каши: бьёт сильнее", "good" },
            ["kasraw"] = new[] { "Мало каши ел…", "bad" },
            ["sautake"] = new[] { "Катись, яблочко, по блюдечку!", "good" },   // Яблочко на блюдечке
            ["sauripe"] = new[] { "Яблоко налилось: бьёт сильнее, вылечит лучше", "good" },
            ["forkmight"] = new[] { "Дорога меча: урон +50% на 20 секунд", "good" },   // Распутье
            ["forkgold"] = new[] { "Дорога злата: клад твой, но враги уже идут", "boss" },
            ["forkmend"] = new[] { "Дорога жизни: +30 здоровья, но удары слабее", "good" },
            ["closewarn"] = new[] { "Сумрак смыкается: зайди в новое кольцо", "" },
            ["moonrise"] = new[] { "Восходит кровавая луна: враги злее, кристаллы крупнее", "" },
            ["fairyup"] = new[] { "Вырос ведьмин круг: постой в нём", "good" },
            ["thunderup"] = new[] { "Сухая гроза: молния подожжёт траву", "boss" },
            ["wispup"] = new[] { "Над топью зажёгся болотный огонёк: догони его", "good" },
            ["murkup"] = new[] { "Болотный морок: в тумане враги теряют тебя из виду", "good" },
            ["murkout"] = new[] { "Туман рассеялся", "" },
            ["wispdone"] = new[] { "Болотный газ вспыхнул по всему пути", "good" },
            ["fairydone"] = new[] { "Ведьмин круг проснулся и оставил сундук", "good" },
            ["bossdown"] = new[] { "Страж повержен! Забери сундук", "good" },
            ["horn"] = new[] { "Дозорный протрубил: встаёт гарнизон", "boss" },
            ["hornstop"] = new[] { "Дозорный не дотрубил", "good" },
            ["magnet"] = new[] { "Звёздный компас: весь опыт к тебе", "good" },
            ["scroll"] = new[] { "Громовой свиток: гром по врагам", "good" },
            ["freeze"] = new[] { "Ледяная печать: враги застыли", "good" },
            ["drum"] = new[] { "Боевой барабан: оружие в полтора раза быстрее", "good" },
            ["flies"] = new[] { "Банка светлячков: жалят врагов вокруг", "good" },
            ["ward"] = new[] { "Рябиновый оберег: отведёт три удара", "good" },
            ["key"] = new[] { "Ржавый ключ: где-то рядом тайник, беги по золотой стрелке", "good" },
            ["cacheopen"] = new[] { "Тайник открыт: сундук и монеты", "good" },
            ["cachelost"] = new[] { "Тайник ушёл в землю", "" },
            ["charmbreak"] = new[] { "Камень разбит: заговор с элиты снят", "good" },
            ["depback"] = new[] { "Вернулся! Пути не будет", "bad" },
            ["chinawhole"] = new[] { "Весь сервиз вдребезги! К счастью", "good" },
            ["irispass"] = new[] { "Под радугой: 6 секунд урон +30%", "good" },
            ["lgon"] = new[] { "Сапоги-скороходы! Скачи по толпе", "good" }, ["tursow"] = new[] { "Репка! Подпусти врагов, пусть тянут", "good" }, ["turprize"] = new[] { "Вдесятером вытянули: сундук!", "good" }, ["cloth"] = new[] { "Скатерть-самобранка! Беги, она стелется следом", "good" }, ["clothprize"] = new[] { "Пир на весь мир: сундук!", "good" },
            ["fern"] = new[] { "Цвет папоротника! Беги и не оглядывайся", "good" }, ["fernout"] = new[] { "Оглянулся: цвет погас", "" }, ["fernpot"] = new[] { "Клад открылся!", "good" }, ["fernbig"] = new[] { "Клад открылся: золото и сундук!", "good" },
            ["salute"] = new[] { "Потешные огни! Обойди толпу", "good" }, ["salbird"] = new[] { "Жар-птица!", "good" },
            ["sword"] = new[] { "Меч-кладенец! Иди на врагов", "good" },
            ["seinecast"] = new[] { "Невод! Тащи его через толпу", "good" },
            ["mortarup"] = new[] { "Летучая ступа: никто не достанет!", "good" },
            ["mirage"] = new[] { "Морок: враги идут к двойнику", "good" },
            ["chalk"] = new[] { "Обережный мел: враги не переступят черту", "good" },
            ["elitedown"] = new[] { "Элита повержена! Забери сундук", "good" },
            ["evolve"] = new[] { "Оружие переродилось!", "good" },
            ["guardrage"] = new[] { "Страж в ярости: бьёт чаще", "boss" },
            ["revive"] = new[] { "Второе дыхание!", "good" },
            ["dusk"] = new[] { "Сумерки сгущаются: враги сильнее", "boss" },
            ["finale"] = new[] { "Из тени поднимается Владыка сумерек!", "boss" },
            ["lordrise"] = new[] { "Владыка бросается напролом!", "boss" },
            ["enrage"] = new[] { "Владыка в ярости!", "boss" },
            ["victory"] = new[] { "Рассвет! Рубеж выстоял", "good" },
            ["thief"] = new[] { "Сорока-воровка с кладом! Догони", "" },
            ["thiefdown"] = new[] { "Клад отбит!", "good" },
            ["thiefgone"] = new[] { "Сорока улетела с кладом", "" },
            ["rain"] = new[] { "Огненный дождь! Уходи из тёмных кругов", "boss" },
            ["rainend"] = new[] { "Огненный дождь стих", "" },
            ["riftcrack"] = new[] { "Земля трескается! Сойди с трещины", "boss" },
            ["caveup"] = new[] { "Обвал! Беги из-под трещин", "boss" },
            ["gasup"] = new[] { "Гремучий газ! Не стой в облаке, когда бьёшь", "boss" },
            ["funnelup"] = new[] { "Пески поют! Держись края воронки", "boss" },
            ["blizzardend"] = new[] { "Метель утихла", "" },
            ["avalanche"] = new[] { "Лавина! Встань под скалой", "boss" },
            ["avalend"] = new[] { "Лавина сошла", "" },
            ["herd"] = new[] { "Сумеречное стадо! Уйди с полосы", "boss" },
            ["tide"] = new[] { "Прилив! Трясина разливается", "boss" },
            ["tideend"] = new[] { "Вода спадает", "" },
            ["alarm"] = new[] { "Набат! Враги звереют, но опыта вдвое", "boss" },
            ["watchup"] = new[] { "Вспыхнул сторожевой костёр: не дай его затоптать", "good" },
            ["sailup"] = new[] { "Ветер пригнал песчаную ладью: встань на неё", "good" },
            ["millup"] = new[] { "С мельницы сорвался жернов: толкни его в толпу", "good" },
            ["pendup"] = new[] { "С арки опускается маятник-секира: веди толпу под лезвие", "good" },
            ["geyserup"] = new[] { "Из трещин встали гейзеры: встань на бурлящий", "good" },
            ["springup"] = new[] { "Из-под снега забил горячий источник: войди в воду, она лечит", "good" },
            ["veinup"] = new[] { "Из пола встала самоцветная жила: бей её или копай", "good" },
            ["shaftup"] = new[] { "Открылись две старые штольни: нырни в одну, выйдешь из другой", "good" },
            ["shaftfall"] = new[] { "Штольни обвалились", "" },
            ["caravanup"] = new[] { "По дюнам бредёт призрачный караван: пройди сквозь верблюдов", "good" },
            ["caravangone"] = new[] { "Караван растаял в дюнах", "" },
            ["veingone"] = new[] { "Жила ушла под землю", "" },
            ["springgone"] = new[] { "Источник затянуло льдом", "" },
            ["sailgone"] = new[] { "Ветер унёс ладью", "" },
            ["ploughup"] = new[] { "В ржи встала призрачная соха: возьмись за неё", "good" },
            ["lshadeup"] = new[] { "Солнце садится: твоя долгая тень держит врагов", "good" },
            ["ploughgone"] = new[] { "Соха растаяла в ржи", "" },
            ["dwup"] = new[] { "Из тумана вышел сухостой: свали его на врагов", "good" },
            ["dwgone"] = new[] { "Сухостой ушёл в туман", "" },
            ["kchup"] = new[] { "На поляне качели", "good" },
            ["krvup"] = new[] { "Во ржи каравай", "good" }, ["krvfull"] = new[] { "Всё в лад! Выбирай", "good" },
            ["trlup"] = new[] { "Из-под пола встают рельсы", "good" },
            ["jstup"] = new[] { "Призрачный рыцарь зовёт на турнир", "good" },
            ["jstwin"] = new[] { "Рыцарь выбит из седла!", "good" },
            ["jstlose"] = new[] { "Рыцарь победил, конь ускакал", "bad" },
            ["krsup"] = new[] { "Изо льда поднялась карусель: раскрути сани", "good" },
            ["krsgift"] = new[] { "Сани смели толпу: у столба сундук", "good" },
            ["krsgone"] = new[] { "Карусель ушла под лёд", "" },
            ["sphup"] = new[] { "Из песка встал сфинкс: ответь на его загадки", "good" },
            ["sphgift"] = new[] { "Все загадки отгаданы: сфинкс оставил сундук", "good" },
            ["sphbored"] = new[] { "Сфинкс не дождался ответа и ушёл в песок", "" },
            ["swnup"] = new[] { "На кувшинке ждёт лягушка в венце: принеси ей стрелу", "good" },
            ["swnlost"] = new[] { "Лягушка не дождалась стрелы и нырнула", "" },
            ["flxask"] = new[] { "Полудница просит: «Расскажи мне про лён»", "good" },
            ["flxdone"] = new[] { "Сказ досказан: Полудница косит за тебя!", "good" },
            ["flxwrath"] = new[] { "Полудница не дослушала сказ: берегись её серпа!", "bad" },
            ["swnturn"] = new[] { "Шкурка спала: пляшет Царевна-лягушка!", "good" },
            ["swngift"] = new[] { "Царевна оставила тебе сундук и зелье", "good" },
            ["dewup"] = new[] { "Раскрылась росянка: накорми её врагами, но не собой", "good" },
            ["dewbloom"] = new[] { "Росянка сыта и расцвела!", "good" },
            ["dewgone"] = new[] { "Росянка увяла", "" },
            ["orgup"] = new[] { "Из пола растёт Хрустальный орган! Лови его ноты", "good" },
            ["orgend"] = new[] { "Орган доиграл и оставил сундук", "good" },
            ["orgfull"] = new[] { "Ни одной ноты мимо! Орган поёт во все трубы", "good" },
            ["orgpoor"] = new[] { "Орган смолк: слишком много нот разбилось", "" },
            ["orghush"] = new[] { "Орган смолк: слушать его некому", "" },
            ["gateup"] = new[] { "Встают ворота заставы! Пробеги сквозь них", "good" },
            ["gatechest"] = new[] { "С башни упал сундук гарнизона!", "good" },
            ["hutup"] = new[] { "Избушка на курьих ножках! Обеги её и встань перед дверью", "good" },
            ["hutsit"] = new[] { "Избушка села передом к тебе! Лови пирожки", "good" },
            ["bkhup"] = new[] { "Бархан! Пробеги по гребню: песок засыплет врагов", "good" },
            ["bkhsong"] = new[] { "Дюна поёт! Под песком открылся сундук", "good" },
            ["bkhsing"] = new[] { "Дюна поёт! Но засыпано меньше шести врагов: сундука нет", "good" },
            ["smanfound"] = new[] { "Снежный ком! Кати его перед собой: он растёт", "good" },
            ["smanstand"] = new[] { "Снеговик готов!", "good" },
            ["anvup"] = new[] { "Небесная кузня! Заведи молот на наковальню, пока железо горячо", "good" },
            ["jinserve"] = new[] { "«Слушаю и повинуюсь!» Три желания твои", "good" },
            ["anvkey"] = new[] { "Ключ откован! Сундук твой", "good" },
            ["anvcold"] = new[] { "Железо остыло, кузня ушла", "bad" },
            ["drakeup"] = new[] { "Драконье яйцо в пепле! Подбери и согрей его у лавы", "good" },
            ["drakehatch"] = new[] { "Вылупился дракончик!", "good" },
            ["drakecold"] = new[] { "Яйцо занесло пеплом", "" },
            ["sawup"] = new[] { "Подкидная доска! Дождись, пока враги рассядутся, и прыгни на верхний конец", "good" },
            ["sawrich"] = new[] { "Бревно раскололось, а в нём сундук!", "good" },
            ["samup"] = new[] { "Самовар косарей! Собери пять шишек вокруг него", "good" },
            ["samboil"] = new[] { "Самовар закипел!", "good" },
            ["samtea"] = new[] { "Чай готов: подойди и выпей", "good" },
            ["samcold"] = new[] { "Самовар остыл", "" },
            ["rickup"] = new[] { "В ржи встала скирда: заведи врагов в сено и подожги", "good" },
            ["ricklit"] = new[] { "Скирда вспыхнула!", "good" },
            ["rickgone"] = new[] { "Ветер разнёс скирду", "" },
            ["watchheld"] = new[] { "Костёр устоял: сигнальный огонь!", "good" },
            ["watchout"] = new[] { "Мертвецы затоптали костёр", "" },
            ["trader"] = new[] { "Пришёл торговец! Ищи стрелку", "good" },
            ["captive"] = new[] { "У края экрана пленный стрелок! Ищи зелёную стрелку", "good" },
            ["captivefree"] = new[] { "Стрелок свободен и идёт с тобой", "good" },
            ["captivebye"] = new[] { "Стрелок уходит и оставляет кошель", "good" },
            ["captivegone"] = new[] { "Пленник выпутался сам и ушёл", "" },
            ["starfall"] = new[] { "Падает звезда! Подбери осколок, пока не погас", "good" },
            ["starfade"] = new[] { "Звёздный осколок погас", "" },
            ["alarmend"] = new[] { "Набат стих", "" },
            ["altarup"] = new[] { "Поднялся древний алтарь", "" },
            ["vowkept"] = new[] { "Обет исполнен! Сундук твой", "good" },
            ["vowbroken"] = new[] { "Обет не исполнен, алтарь рассыпался", "" },
            ["endless"] = new[] { "Вечная ночь: враги не кончатся и крепнут с каждой минутой", "boss" },
            ["lordback"] = new[] { "Владыка сумерек вновь встаёт из тени!", "boss" },
            ["nightdeep"] = new[] { "Ночь крепнет: враги сильнее с каждой минутой", "boss" },
            ["lorddown"] = new[] { "Владыка снова пал! +150 золота", "good" },
        };
        // an event that calls up a first-run tip, and how many seconds later
        static readonly Dictionary<string, (string id, double delay)> EV_TIP = new Dictionary<string, (string, double)>
        {
            ["kill"] = ("gems", 0.6),
            ["hurt"] = ("dash", 0.8),
            ["rain"] = ("meteor", 1.2),
            ["caveup"] = ("cavein", 0.1),
            ["gasup"] = ("gas", 0.6),
            ["geyserup"] = ("geyser", 0.6),
            ["springup"] = ("hotspring", 0.6),
            ["veinup"] = ("vein", 0.6),
            ["shaftup"] = ("shaft", 0.6),
            ["funnelup"] = ("funnel", 0.1),
            ["fairyup"] = ("fairy", 0.4),
            ["thunderup"] = ("thunder", 0.4),
            ["wispup"] = ("wisps", 0.4),
            ["murkup"] = ("murk", 1.5),
            ["seineland"] = ("seine", 0.4), ["combgrow"] = ("comb", 0.4), ["clewroll"] = ("clew", 0.2), ["mitland"] = ("mitten", 0.2), ["rodbite"] = ("rod", 0.05), ["seaopen"] = ("sea", 0.1), ["uzdon0"] = ("uzda", 0.1), ["uzdon1"] = ("uzda", 0.1), ["uzdon2"] = ("uzda", 0.1), ["zhmspin"] = ("zhmur", 0.1), ["molgiggle0"] = ("apple", 0.2), ["molgiggle1"] = ("apple", 0.2), ["molgiggle2"] = ("apple", 0.2), ["pytgrab"] = ("pyatak", 0.2), ["crkmade2"] = ("crock", 0.1), ["lshup1"] = ("leshy", 0.1), ["scpslip1"] = ("scamp", 0.1), ["divstick1"] = ("divo", 0.2), ["kolnote0"] = ("kolob", 0.1), ["kolnote1"] = ("kolob", 0.1), ["pavroad0"] = ("pave", 0.1), ["pavroad1"] = ("pave", 0.1), ["pavroad2"] = ("pave", 0.1), ["bynfull0"] = ("bayun", 0.2), ["bynfull1"] = ("bayun", 0.2), ["goatset"] = ("goat", 0.2), ["clackfull"] = ("clack", 0.2), ["domup2"] = ("domino", 0.2), ["papcrease0"] = ("paper", 0.05), ["pantoss0"] = ("pan", 0.05), ["oxogo"] = ("oxo", 0.05), ["rshland"] = ("resheto", 0.05), ["sklback"] = ("skalka", 0.05), ["uhvtake0"] = ("uhvat", 0.1), ["bowdraw"] = ("bow", 0.1), ["grdset"] = ("gorodki", 0.1), ["kubarslow"] = ("kubar", 0.2), ["lgon"] = ("league", 0.6), ["depready"] = ("depart", 0.3), ["turgrown"] = ("turnip", 0.3), ["cloth"] = ("cloth", 0.6), ["fern"] = ("fern", 0.5), ["salute"] = ("salute", 0.6), ["sword"] = ("sword", 0.6),
            ["mortarup"] = ("mortar", 0.8),
            ["mirage"] = ("mirage", 1.2),
            ["chalk"] = ("chalk", 1.2),
            ["gulp"] = ("gemeater", 0.4),
            ["charmglance"] = ("charm", 0.6),
            ["gyrechip"] = ("gyre", 0.6),
            ["gyrehit"] = ("gyre", 0.6),
            ["shackup"] = ("shackle", 0.3),
            ["hurlup"] = ("hurler", 0.3),
            ["rewindup"] = ("rewind", 0.3),
            ["burrup"] = ("burr", 0.3),
            ["leechon"] = ("leech", 0.3),
            ["taborhush"] = ("tabor", 0.1),
            ["swapup"] = ("swap", 0.1),
            ["phoset"] = ("photo", 0.3), ["gspgo"] = ("gossip", 0.3), ["wepcry"] = ("weep", 0.5), ["dooropen"] = ("door", 0.2), ["lapbat0"] = ("lapta", 0.1), ["blnfull"] = ("balloon", 0.1), ["mntlie"] = ("mantle", 0.1), ["thbmix0"] = ("thimble", 0.1), ["stlup"] = ("stilt", 0.7), ["skpcall"] = ("rope", 0.7), ["brsgo"] = ("brush", 0.5),
            ["matopen0"] = ("matry", 0.3),
            ["toywind"] = ("toy", 0.2), ["toygo"] = ("toy", 0.2),
            ["shackle"] = ("shackle", 0.3),
            ["blizzard"] = ("blizzard", 1.2),
            ["avalanche"] = ("avalanche", 0.5),
            ["tide"] = ("tide", 1.5),
            ["alarm"] = ("alarm", 1.5),
            ["watchup"] = ("watch", 0.6),
            ["sailup"] = ("sail", 0.6),
            ["ploughup"] = ("plough", 0.6),
            ["kchup"] = ("swing", 0.6), ["krvup"] = ("karavay", 0.6), ["trlup"] = ("trolley", 0.6), ["jstup"] = ("joust", 0.6), ["krsup"] = ("carousel", 0.6), ["sphup"] = ("sphinx", 0.6), ["swnup"] = ("swans", 0.6), ["dewup"] = ("sundew", 0.6),
            ["samup"] = ("samovar", 0.6), ["sawup"] = ("seesaw", 0.6),
            ["smanfound"] = ("snowman", 0.6), ["hutstand"] = ("hut", 0.4), ["gateup"] = ("gate", 0.6), ["orgup"] = ("organ", 0.6), ["bkhup"] = ("barkhan", 1),
            ["drakeup"] = ("drake", 0.6), ["anvup"] = ("anvil", 0.8), ["anvnail"] = ("anvnail", 0.05),
            ["rickup"] = ("rick", 0.6),
            ["dwup"] = ("deadwood", 0.6),
            ["lshadeup"] = ("longshade", 0.6),
            ["bankshot"] = ("banks", 0.3),
            ["misfire"] = ("misfire", 0.3),
            ["rookpeck"] = ("rookpeck", 0.3),
            ["icebreak"] = ("thinice", 0.3),
            ["carrion"] = ("carrion", 0.3),
            ["caravanup"] = ("caravan", 0.6),
            ["millup"] = ("mill", 0.6), ["helmfall"] = ("helm", 0.5),
            ["pendup"] = ("pendulum", 0.6),
            ["riftcrack"] = ("rift", 0.3),
            ["raiseup"] = ("necro", 0.6),
            ["wormwarn"] = ("worm", 0.3),
            ["rootwarn"] = ("rootling", 0.2),
            ["bristle"] = ("hedgehog", 0.2),
            ["salamander"] = ("salamander", 0.3),
            ["skid"] = ("ice", 0.2),
            ["heelrise"] = ("heels", 0.3),
            ["heelnear"] = ("heels", 0.3),
            ["closewarn"] = ("closing", 0.4),
            ["closeburn"] = ("closing", 0.4),
            ["moonwarn"] = ("moon", 0.3),
            ["rankup"] = ("seasoned", 0.5),
            ["restless"] = ("restless", 0.8),
            ["snaresee"] = ("snares", 0.6),
            ["pouchheavy"] = ("pouch", 0.3),
            ["scar"] = ("scars", 0.6),
            ["oddroll"] = ("odd", 0.1), ["aptopen"] = ("apart", 0.1), ["grfhaul"] = ("grief", 0.1), ["chmfirst"] = ("chasm", 0.3), ["spdcatch"] = ("spud", 0.1), ["pnkcall"] = ("pnk", 0.5), ["wrmhide"] = ("wrm", 0.3), ["kntcall"] = ("knt", 0.5), ["cufshow0"] = ("cuf", 0.2), ["cufshow1"] = ("cuf", 0.2), ["cufshow2"] = ("cuf", 0.2), ["hdggrow"] = ("hedge", 0.6), ["vltcall"] = ("vault", 0.3),
            ["giantup"] = ("giant", 0.1),
            ["stareopen"] = ("stare", 0.2), ["beltland"] = ("belt", 0.1),
            ["shyrun"] = ("shy", 0.1),
            ["hungerlow"] = ("hunger", 0.3),
            ["starving"] = ("hunger", 0.3),
            ["heave"] = ("yeti", 0.2),
            ["block"] = ("shieldman", 0.2),
            ["hexup"] = ("frostwitch", 0.2),
            ["ropenear"] = ("trapper", 0.1),
            ["bannerup"] = ("bannerman", 2),
            ["hookup"] = ("angler", 0.2),
            ["muckup"] = ("kikimora", 0.2),
            ["damup"] = ("beaver", 0.1),
            ["ringtell"] = ("ringer", 0.1),
            ["sapplant"] = ("sapper", 0.1),
            ["stingup"] = ("scorpion", 0.1),
            ["blowtell"] = ("blower", 0.1),
            ["castleset"] = ("castle", 0.1),
            ["stoveopen"] = ("stove", 0.2),
            ["mimebow"] = ("mime", 0.2),
            ["hosjet"] = ("fireman", 0.2), ["mumtie"] = ("mummy", 0.2), ["ermland"] = ("ermine", 0.2), ["rakdig"] = ("cray", 0.5), ["lacfly"] = ("lacer", 0.3),
            ["lodhum"] = ("lode", 0.2),
            ["jinout"] = ("genie", 0.6), ["flxask"] = ("noon", 0.2), ["kastake"] = ("kasha", 0.8), ["rubturn"] = ("inside", 0.2), ["dsygrow"] = ("daisy", 0.2), ["slmyawn"] = ("slumber", 0.2), ["eglland"] = ("eagle", 0.3), ["gstup"] = ("guest", 0.8), ["muhtake"] = ("swatter", 0.8), ["emltake"] = ("emelya", 0.8), ["kosopen"] = ("koschei", 0.6), ["btrtake"] = ("knights", 0.8), ["dvotake"] = ("suma", 0.8), ["mlktake"] = ("milk", 0.8), ["sautake"] = ("saucer", 0.8), ["snzitch"] = ("sneeze", 0.9), ["dwnup"] = ("rooster", 0.8), ["crnup"] = ("crane", 1.6),
            ["vlkhowl"] = ("volkodlak", 0.4),
            ["whirlup"] = ("convict", 0.1),
            ["siegeaim"] = ("arbalist", 0.1),
            ["sunlit"] = ("lensman", 0.1),
            ["jetup"] = ("bellows", 0.1),
            ["mothlit"] = ("firemoth", 0.2),
            ["striderin"] = ("strider", 0.6),
            ["leopardcrouch"] = ("leopard", 0.1),
            ["shehowl"] = ("shewolf", 0.1),
            ["molerun"] = ("mole", 0.2),
            ["crowhop"] = ("scarecrow", 0.3),
            ["heronaim"] = ("heron", 0.1),
            ["harvup"] = ("harvester", 0.1),
            ["locstir"] = ("locust", 0.1), ["goosehiss"] = ("goose", 0.05), ["rugup"] = ("carpet", 0.4), ["rugfall"] = ("rug", 0.5),
            ["elkrage"] = ("elk", 0.3),
            ["toadsnap"] = ("toadsnap", 0.3),
            ["lay"] = ("brooder", 0.6),
            ["swellup"] = ("bloater", 0.1),
            ["conethrow"] = ("squirrel", 0.1),
            ["heft"] = ("guardthrow", 0.1),
            ["vultureaim"] = ("vulture", 0.1),
            ["sentrylit"] = ("sentry", 0.1),
            ["crawlcut"] = ("crawler", 0.1),
            ["faceup"] = ("face", 0.1),
            ["mimic"] = ("mimic", 0.5),
            ["trader"] = ("trader", 1.2),
            ["captive"] = ("captive", 1.2),
            ["starfall"] = ("starfall", 1.2),
            ["latch"] = ("tick", 0.3),
            ["herd"] = ("herd", 0.3),
        };

        static bool guardUp(Game g) => g.enemies.Exists(e => e.boss && !e.dead && e.hp > 0 && !ENEMIES[e.type].final);
        static bool lordUp(Game g) => g.enemies.Exists(e => !e.dead && e.hp > 0 && ENEMIES[e.type].final);
        static string fieldMusic(Game g) => g.endless ? (lordUp(g) ? "finale" : "night") : g.finale ? "finale" : guardUp(g) ? "guard" : Sfx.MapMusic(g.mapId, g.dusk ? "dusk" : "run");

        // Звуки карты: the map's own air under the fight, from the first step of a run to its results (not in the menu),
        // quiet while the game is paused or away, and off with «Погода и живность» like the weather and the critters
        static readonly HashSet<string> AMB_ON = new HashSet<string> { "play", "choice", "shop", "pause", "dying" };
        void syncAmb()
        {
            bool live = game != null && opts.life && AMB_ON.Contains(mode);
            sfx.softMusic(live && game.pnk != null && (game.pnk.st == "form" || game.pnk.st == "play" || game.pnk.st == "rush") ? 0.15 : 1);   // «Займи пенёк»: to hear when the barrel organ stops
            sfx.ambience(live ? game.mapId ?? "forest" : null, live && (game.dusk || game.challenges.Exists(id => CHALLENGES.Has(id) && T(CHALLENGES[id].mods?.dark ?? double.NaN))));
            sfx.pauseAmb(hidden || mode == "pause");
        }

        void handleEvents()
        {
            foreach (var ev in game.events)
            {
                sfx.play(ev);
                metEvent(ev);
                if (ev == "dusk" || ((ev == "boss" || ev == "bossdown") && !game.over && !game.won)) sfx.music(fieldMusic(game));   // a guardian up keeps its theme past dusk
                else if (ev == "finale") sfx.music("finale");
                else if (game.endless && (ev == "endless" || ev == "lordback" || ev == "lorddown")) sfx.music(fieldMusic(game));
                if (ev == "gameover" || ev == "victory") sfx.music(null);
                if (ev == "bossdown") { fallT = 0; fallP = FALL; }
                else if (ev == "elitedown" && (fallT < 0 || fallP == FALL_ELITE)) { fallT = 0; fallP = FALL_ELITE; }   // never cuts a guardian's fall short
                if (ev == "hurt") sfx.buzz(35);
                else if (ev == "gameover" || ev == "revive") sfx.buzz(180);
                if (opts.shake && SHAKE.TryGetValue(ev, out var k)) Render.shake(k);
                if (BANNERS.TryGetValue(ev, out var b)) showBanner(b[0], b[1]);
                else if (ev == "elite") { showBanner(eliteName() + " несёт сундук", ""); metGift(newestGift()); }
                else if (ev == "boss") showBanner("Пробудился " + ENEMIES[game.boss != null ? game.boss.type : MAPS[game.mapId].boss].name, "boss");   // each map's own guardian
                else if (ev == "herdend") showBanner(T(game.herdEv) ? "Стадо умчалось. Растоптано врагов: " + JsNum.ToString(game.herdEv) : "Стадо умчалось", T(game.herdEv) ? "good" : "");
                else if ((ev == "cavein" || ev == "caveinfar") && T(game.caveEv)) showBanner("Под завалом врагов: " + JsNum.ToString(game.caveEv), "good");
                else if ((ev == "gasboom" || ev == "gasboomfar") && game.gasEv >= CONFIG.gas.banner) showBanner("Газ рванул: врагов " + JsNum.ToString(game.gasEv), "good");
                else if (ev == "funnelshut" && T(game.funnelEv)) showBanner("Воронка проглотила врагов: " + JsNum.ToString(game.funnelEv), "good");
                else if (ev == "lshadeend") { var v = game.lshade; bool held = v != null && T(v.held); showBanner(held ? "Солнце село. Тень удержала врагов: " + JsNum.ToString(v.held) : "Солнце село", held ? "good" : ""); }
                else if (ev == "dwfall") { var dwk = game.dw; bool kl = dwk != null && T(dwk.kills); showBanner(kl ? "Сухостой рухнул и придавил врагов: " + JsNum.ToString(dwk.kills) : "Сухостой рухнул", kl ? "good" : ""); }
                else if (ev == "rickout") { var rk = game.rick; bool set = rk != null && T(rk.@set); showBanner(set ? "Скирда сгорела. Огонь перекинулся на врагов: " + JsNum.ToString(rk.@set) : "Скирда сгорела", set ? "good" : ""); }
                else if (ev == "ploughend") { var p = game.plough; bool rings = p != null && T(p.rings); showBanner(rings ? "Соха рассыпалась. Колец: " + JsNum.ToString(p.rings) + ", сожжено врагов: " + JsNum.ToString(p.kills) : "Соха рассыпалась", rings ? "good" : ""); }
                else if (ev == "sailend") { var s = game.sail; bool rams = s != null && T(s.rams); showBanner(rams ? "Ладья рассыпалась. Протаранено врагов: " + JsNum.ToString(s.rams) : "Ладья рассыпалась", rams ? "good" : ""); }
                else if (ev == "blizzard") showBanner("Метель! Ветер дует " + (game.windDir > 0 ? "вправо" : "влево"), "boss");
                else if (ev == "vow" && game.vow != null) showBanner("Обет: победи " + JsNum.ToString(game.vow.need) + " врагов за " + JsNum.ToString(CONFIG.altar.time) + " с", "boss");
                if (ev == "veinheart") showBanner("Жила выработана до сердца", "good");
                if (ev == "caravanfull") showBanner("Караван опустел: все тюки твои", "good");
                else if (ev == "yearturn" && game.yearSeason >= 0) showBanner(YEAR_NAMES[(int)game.yearSeason] + ": " + YEAR_GIFTS[(int)game.yearSeason], "good");   // Колесо года
                else if (ev == "elite") wantTip(tipSeen("elite") ? "gifts" : "elite", 2.8);
                else if (EV_TIP.TryGetValue(ev, out var tp)) wantTip(tp.id, tp.delay);
                if (ev == "gem") xpGlintAt = Now();
            }
            game.events.Clear();
        }

        // the newest elite's gift names the banner: «Взрывная элита несёт сундук»
        string newestGift()
        {
            for (int i = game.enemies.Count - 1; i >= 0; i--)
            {
                var e = game.enemies[i];
                if (e.elite && !T(e.illusion) && e.trait != null && CONFIG.elite.traits[e.trait] != null) return e.trait;
            }
            return null;
        }
        string eliteName() { var tr = newestGift(); return tr != null ? CONFIG.elite.traits[tr].name : "Элитный враг"; }


        // Страж повержен: the world holds still for a blink, then runs slow and catches up. Level and chest cards wait for
        // it, so the fall is seen before the chest opens (only the pace of real time changes: the simulation steps as ever)
        sealed class Fall { public double hold, len, low; }
        static readonly Fall FALL = new Fall { hold = 0.1, len = 1.2, low = 0.25 }, FALL_ELITE = new Fall { hold = 0.05, len = 0.3, low = 0.4 };   // an elite gets a shorter beat
        double fallT = -1;
        Fall fallP = FALL;
        double fallScale(double dt)
        {
            if (fallT < 0) return 1;
            fallT += dt;
            var P = fallP;
            if (fallT >= P.len) { fallT = -1; return 1; }
            if (fallT < P.hold) return 0;
            double k = (fallT - P.hold) / (P.len - P.hold);
            return P.low + (1 - P.low) * k * k;
        }

        // a guardian on its way: heavy steps before it is seen, louder as it nears, and its edge arrow jumps with each;
        // when it comes into view the ground shakes. Only the look and sound: the march is the same
        Foe guardE; double guardT; bool guardSeen;
        void guardSteps(double dt)
        {
            var b = game.boss;
            if (b == null || b.dead || ENEMIES[b.type].final) { guardE = null; return; }
            if (guardE != b) { guardE = b; guardT = 0.6; guardSeen = false; }
            if (guardSeen) return;
            double far = Math.Max(Math.Abs(b.x - game.hero.x) / (game.view.w / 2), Math.Abs(b.y - game.hero.y) / (game.view.h / 2));   // 1 is the edge of the view
            if (far < 0.92) { guardSeen = true; sfx.play("bossin"); if (opts.shake) Render.shake(3); return; }
            if ((guardT -= dt) > 0) return;
            guardT = 0.85;
            double k = Math.Max(0, Math.Min(1, (3 - far) / 2));   // from three half-views away up to the edge
            sfx.footfall(k); Render.thump();
            if (opts.shake && k > 0.4) Render.shake(1.2 * k);
        }

        // low health: below 30% the heart beats, slow at first and quicker as health falls; the field throbs red with it
        double heartT;
        void heartbeat(double dt)
        {
            var h = game.hero;
            double f = h.hp / h.maxHp;
            if (!(f < 0.3) || game.over) { heartT = 0; return; }
            if ((heartT -= dt) > 0) return;
            double k = Math.Min(1, (0.3 - f) / 0.22);
            heartT = 1.05 - 0.45 * k;
            sfx.heartbeat(k); Render.beat();
        }
    }
}
