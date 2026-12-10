"use client";

import { useCallback } from "react";
import { getLocale } from "@/lib/locale";

/**
 * Page-scoped UI dictionary. The Russian source string is the key, so the
 * English layer never drifts from markup: missing entries fall back to Russian
 * and are reported in development.
 */
export const POTC_UI_EN: Record<string, string> = {
    /* hero */
    "Хроника пяти фильмов · Карибское море": "A chronicle of five films · Caribbean Sea",
    "Проклятие": "Curse",
    "пяти морей": "of the Five Seas",
    "Сложи ацтекскую печать и омой золото кровью, обыграй Дэйви Джонса в кости лжеца, выбей Меч Тритона у Чёрной Бороды, сведи вращающиеся кольца запретной карты и проведи корабль сквозь отражение «Безмолвной Марии».":
        "Assemble the Aztec seal and wash the gold in blood, beat Davy Jones at liar's dice, take the Sword of Triton from Blackbeard, align the turning rings of the forbidden chart and sail the ship through the reflection of the Silent Mary.",
    "Карта Карибского моря": "Chart of the Caribbean",
    "9 песо Братства": "9 pieces of eight",
    "Луна и скелеты": "Moon and skeletons",
    "Меч Тритона": "Sword of Triton",
    "Поднять паруса": "Set sail",
    "К акту {act}": "To Act {act}",
    "Пройдено {done} из {total}": "Completed {done} of {total}",
    "Курсор": "Cursor",
    "Форма курсора": "Cursor shape",
    "Компас": "Compass",
    "Сабли": "Cutlasses",
    "Новая": "New",
    "Четверть": "Quarter",
    "Полная": "Full",
    "Затмение": "Eclipse",
    "Луна": "Moon",
    "Компас Джека": "Jack's compass",
    "Перейти к следующему шагу": "Go to the next step",
    "Фаза луны": "Moon phase",
    "Метка": "Marked",
    "Чист": "Clear",
    "Сломан": "Broken",
    "Цел": "Whole",
    "Нет": "None",
    "Выключить звук": "Mute sound",
    "Включить звук": "Enable sound",
    "Сбросить прогресс": "Reset progress",

    /* helm */
    "Штурманская": "Navigation",
    "Штурвал «Жемчужины»": "Helm of the Pearl",
    "Старый дуб и морская соль. Разверни курс на закат и поймай точный южный пеленг — говорят, на 180° мир переворачивается килем вверх.":
        "Old oak and sea salt. Turn your course toward the sunset and catch the true southern bearing — they say at 180° the world turns keel-up.",
    "Пеленг": "Bearing",
    "180° — Вниз значит вверх. Зелёная вспышка на краю света открыта.":
        "180° — down means up. The green flash at the edge of the world is unlocked.",
    "Лево руля": "Helm to port",
    "Норд (0°)": "North (0°)",
    "Право руля": "Helm to starboard",
    "Вращай штурвал мышью, пальцем или клавишами ←/→ (Home возвращает на норд).":
        "Turn the helm with the mouse, a finger or ←/→ (Home returns to north).",
    "Штурвал": "Helm",
    "{bearing} градусов, {point}": "{bearing} degrees, {point}",
    "«Чёрная жемчужина» · штурвал": "Black Pearl · helm",
    "норд": "north",
    "норд-норд-ост": "north-northeast",
    "норд-ост": "northeast",
    "ост-норд-ост": "east-northeast",
    "ост": "east",
    "ост-зюйд-ост": "east-southeast",
    "зюйд-ост": "southeast",
    "зюйд-зюйд-ост": "south-southeast",
    "зюйд": "south",
    "зюйд-зюйд-вест": "south-southwest",
    "зюйд-вест": "southwest",
    "вест-зюйд-вест": "west-southwest",
    "вест": "west",
    "вест-норд-вест": "west-northwest",
    "норд-вест": "northwest",
    "норд-норд-вест": "north-northwest",

    /* hero scene */
    "Чёрная метка активна": "Black spot active",
    "Чёрная метка": "Black spot",
    "Проклятие активно": "Curse active",
    "Проклятие снято": "Curse lifted",

    /* sections */
    "Морская карта": "Sea chart",
    "Карта проклятых вод": "Chart of cursed waters",
    "От Исла де Муэрта и тайника Дэйви Джонса до Сингапура и Дьявольского треугольника. Выбирай открытые острова прямо на карте.":
        "From Isla de Muerta and Davy Jones's locker to Singapore and the Devil's Triangle. Choose any unlocked island right on the chart.",
    "Курс: {place} ({coords})": "Course: {place} ({coords})",
    "Экипаж": "Crew",
    "Кто стоит на палубе": "Who stands on deck",
    "Спутник меняет исход сцен: женщина читает звёздную карту Сяо Фэна, Барбосса подсматривает кости Джонса, Карина ломает трезубец.":
        "A companion changes the outcome of scenes: a woman reads Sao Feng's star chart, Barbossa peeks at Jones's dice, Carina breaks the trident.",
    "Читает карту": "Reads the chart",
    "Все персонажи": "All characters",
    "читает карту": "reads the chart",
    "Сокровищница и журнал": "Treasury and journal",
    "Добыча, долг и тайны": "Plunder, debt and secrets",
    "Восемь реликвий пяти морей, счётчик лет рабства на «Летучем голландце» и пять скрытых тайн.":
        "Eight relics of the five seas, a tally of years in slavery aboard the Flying Dutchman and five hidden secrets.",
    "Маршрут: {done} из {total}": "Route: {done} of {total}",
    "Мили:": "Miles:",
    "Долг Джонсу:": "Debt to Jones:",
    "{years} лет": "{years} years",
    "Пасхалки:": "Easter eggs:",
    "Сбросить весь маршрут, песо, тайны и проклятия?": "Reset the whole route, pieces of eight, secrets and curses?",
    "Сбросить весь маршрут: дублон, песо, долг и проклятия?": "Reset the whole route: doubloon, pieces of eight, debt and curses?",
    "Начать заново": "Start over",
    "Акт {act}": "Act {act}",
    "Получено": "Owned",
    "Закрыто": "Locked",
    "Судовой журнал": "Ship's log",
    "Записей пока нет. Сложи три кольца медальона и верни дублон в сундук.":
        "No entries yet. Align the three rings of the medallion and return the doubloon to the chest.",
    "Скрытые пасхалки ({found}/{total})": "Hidden easter eggs ({found}/{total})",
    "Тайна раскрыта": "Secret revealed",
    "Зашифровано": "Encrypted",
    "Неразгаданная метка": "Unsolved mark",
    "Флот": "Fleet",
    "Пять кораблей пяти морей": "Five ships of the five seas",
    "От обугленной «Чёрной жемчужины» и «Мести королевы Анны» Эдварда Тича до призрачной «Безмолвной Марии».":
        "From the charred Black Pearl and Edward Teach's Queen Anne's Revenge to the ghostly Silent Mary.",
    "Часть {film}": "Part {film}",
    "Чёрная Борода отпирает шкаф в каюте «Мести королевы Анны»: десятки захваченных фрегатов запечатаны в стеклянных бутылках.":
        "Blackbeard unlocks the cabinet in the Queen Anne's Revenge: dozens of captured frigates sealed in glass bottles.",
    "Каюта «Мести королевы Анны» заперта. Позови на палубу Чёрную Бороду.":
        "The cabin of the Queen Anne's Revenge is locked. Summon Blackbeard on deck.",
    "Испытание · акт {roman}": "Trial · Act {roman}",

    /* footer */
    "Проклятие пяти морей": "Curse of the Five Seas",
    "Интерактивная пиратская хроника по мотивам «Пиратов Карибского моря». Оригинальные векторные гравюры, карта Карибского моря и алгоритмическое течение бездны.":
        "An interactive pirate chronicle inspired by Pirates of the Caribbean. Original vector engravings, a chart of the Caribbean and an algorithmic abyssal current.",
    "Хогвартс: книга приключений": "Hogwarts: the storybook",
    "Маркетплейс": "Marketplace",
    "Все лаборатории": "All labs",

    /* map */
    "MARE CARIBBEUM · ANNO 1728": "MARE CARIBBEUM · ANNO 1728",
    "Исла де Муэрта": "Isla de Muerta",
    "Тайник Джонса": "Jones's locker",
    "Сингапур · Край света": "Singapore · World's End",
    "Бухта Белой Пены": "Whitecap Bay",
    "Дьявольский треугольник": "Devil's Triangle",
    "Проклятое золото": "Cursed Gold",
    "Сундук мертвеца": "Dead Man's Chest",
    "На краю света": "At World's End",
    "На странных берегах": "On Stranger Tides",
    "Мертвецы не рассказывают сказок": "Dead Men Tell No Tales",
    "Сначала верни монету в сундук.": "First return the coin to the chest.",
    "Нужны сердце Джонса и Меч Тритона.": "You need Jones's heart and the Sword of Triton.",
    "Нужны карта «Которую мужу не прочесть», девять песо, Калипсо и мальстрём.":
        "You need the map no husband can read, nine pieces of eight, Calypso and the maelstrom.",
    "Нужна слеза сирены и прочитанная карта.": "You need a mermaid's tear and a read chart.",

    /* act I */
    "Акт {roman} · {film}": "Act {roman} · {film}",
    "Песо этого акта": "Pieces of eight in this act",
    "Три ацтекские печати сомкнулись в полночь. Осталось омыть золото кровью.":
        "Three Aztec seals closed at midnight. Only the blood rite remains.",
    "Солнце:": "Sun:",
    "Змея:": "Serpent:",
    "Череп:": "Skull:",
    "Луна над Исла де Муэрта": "Moon over Isla de Muerta",
    "Проклятие золота активно": "The gold curse is active",
    "Проклятие золота снято": "The gold curse is lifted",
    "Команда в костяном облике": "The crew wears its bone shape",
    "Плоть скрывает кости": "Flesh hides the bones",
    "I. Найди потерянный дублон на борту": "I. Find the lost doubloon aboard",
    "В каменном сундуке Кортеса 881 монета. Пока последняя не вернётся с кровью того, кто её унёс, мёртвые не знают покоя. Обыщи палубы «Чёрной жемчужины».":
        "Cortés's stone chest holds 881 coins. Until the last one returns with the blood of the one who took it, the dead know no rest. Search the decks of the Black Pearl.",
    "Дублон найден — он ледяной на ощупь. Теперь сведи кольца черепа на 0°.":
        "The doubloon is found — it is ice-cold. Now align the skull's rings to 0°.",
    "II. Шифр медальона Кортеса (сцепленные кольца)": "II. Cortés's medallion cipher (linked rings)",
    "Замок открыт (0° / 0° / 0°)": "Lock open (0° / 0° / 0°)",
    "Совмести красные метки на 12 часов": "Align the red marks at 12 o'clock",
    "Осторожно: кольцо Змеи сцеплено с челюстью Черепа и вращает его в обратную сторону.":
        "Careful: the Serpent ring is linked to the Skull's jaw and turns it the other way.",
    "Кольцо Солнца": "Sun ring",
    "Кольцо Змеи (сцеплено)": "Serpent ring (linked)",
    "Челюсть Черепа": "Skull's jaw",
    "Повернуть {ring} влево": "Turn the {ring} left",
    "Повернуть {ring} вправо": "Turn the {ring} right",
    "III. Цена крови": "III. The price of blood",
    "Золото Кортеса не примет дублон без крови. Удерживай клинок над ладонью.":
        "Cortés's gold will not take the doubloon without blood. Hold the blade over your palm.",
    "Окропить монету кровью": "Sprinkle the coin with blood",
    "Кровь стекает на череп...": "Blood runs onto the skull...",
    "Кровь омыла ацтекскую печать. Бросай монету в сундук.":
        "Blood has washed the Aztec seal. Drop the coin into the chest.",
    "Монета готова вернуться": "The coin is ready to return",
    "Замок снят, кровь уплачена. Опусти 882-й дублон в сундук.":
        "The lock is off, the blood is paid. Lower the 882nd doubloon into the chest.",
    "Крышка сундука захлопнулась. Мёртвые вновь стали смертными.":
        "The chest lid slammed shut. The dead are mortal again.",
    "Опустить в сундук": "Lower into the chest",
    "Проклятие Исла де Муэрта снято": "The curse of Isla de Muerta is lifted",
    "Переключи луну на полную или затмение — кости больше не проступают. (За исключением одной мартышки...)":
        "Switch the moon to full or eclipse — the bones no longer show. (Except for one little monkey...)",
    "Лунная проверка экипажа": "Moon check of the crew",

    /* act II — dice & duel */
    "Тич рубит сверху по черепу!": "Teach chops down at your skull!",
    "Верхний блок": "High block",
    "Тич колет прямо в грудь!": "Teach thrusts at your chest!",
    "Отвод клинка": "Blade parry",
    "Тич подсекает снизу!": "Teach sweeps low!",
    "Нижний перехват": "Low catch",
    "На столе 6 костей (единицы — козыри). Выиграй 2 раунда у Джонса.":
        "Six dice on the table (ones are wild). Win 2 rounds against Jones.",
    "Эдвард Тич не даёт пощады: угадай стойку и отбей 3 выпада.":
        "Edward Teach shows no mercy: guess the stance and parry 3 attacks.",
    "Раунд открыт ({wins}/2 побед). Джонс ставит: минимум {qty}×[{face}]. Поднимешь или назовёшь лжецом?":
        "Round open ({wins}/2 wins). Jones bids at least {qty}×[{face}]. Raise or call him a liar?",
    "На столе {actual}×[{face}]. Вторая победа — Джонс с ненавистью отдаёт ключ!":
        "The table shows {actual}×[{face}]. Second win — Jones gives up the key with hatred!",
    "На столе {actual}×[{face}]. Раунд за тобой (-25 лет долга). Начинай следующий.":
        "The table shows {actual}×[{face}]. The round is yours (−25 years of debt). Start the next one.",
    "На столе {actual}×[{face}] при ставке {qty}. Джонс забирает раунд (+15 лет к службе).":
        "The table shows {actual}×[{face}] against a bid of {qty}. Jones takes the round (+15 years of service).",
    "Ты поднял до {qty}×[{face}]. Джонс отвечает: минимум {jqty}×[{jface}]!":
        "You raised to {qty}×[{face}]. Jones answers: at least {jqty}×[{jface}]!",
    "Защита пробита! Тич сбил тебя с реи (+5 лет долга). Попробуй снова.":
        "Guard broken! Teach knocked you off the yard (+5 years of debt). Try again.",
    "Пропущенный удар! Осталось защиты: {guard}/3.": "Hit taken! Guard left: {guard}/3.",
    "Приготовься — Тич поднимает Меч Тритона...": "Get ready — Teach raises the Sword of Triton...",
    "Третий клинок отбит! Меч Тритона выбит из рук Эдварда Тича.":
        "Third blade parried! The Sword of Triton is knocked from Edward Teach's hands.",
    "Чистое парирование ({hits}/3)!": "Clean parry ({hits}/3)!",
    "Неверная стойка — клинок пробил блок! (+5 лет долга).":
        "Wrong stance — the blade broke through! (+5 years of debt).",
    "Не та стойка! Защита: {guard}/3 (+5 лет долга).":
        "Wrong stance! Guard: {guard}/3 (+5 years of debt).",
    "Потяни корпус «Голландца» вправо до 180°, чтобы перевернуть корабль и добраться до сундука.":
        "Drag the Dutchman's hull to the right up to 180° to turn the ship over and reach the chest.",
    "Корабль перевёрнут": "Ship turned over",
    "На киле": "On the keel",
    "Ключ у тебя": "You have the key",
    "Ключ у Джонса": "Jones has the key",
    "Сердце в шкатулке": "Heart in the box",
    "Сундук заперт": "Chest locked",
    "Раскачать и перевернуть на 180°": "Swing and turn over 180°",
    "Сундук пуст. Сердце Джонса бьётся в твоих руках.":
        "The chest is empty. Jones's heart beats in your hands.",
    "Ключ подходит. Внутри ещё живое сердце.": "The key fits. A still-living heart is inside.",
    "Замок держит. Обыграй Джонса в кости лжеца.": "The lock holds. Beat Jones at liar's dice.",
    "Долг «Голландцу»: {years} лет службы": "Debt to the Dutchman: {years} years of service",
    "Вынуть сердце": "Take out the heart",
    "Кости лжеца · Долг: {years} лет": "Liar's dice · Debt: {years} years",
    "Победы: {wins}/2": "Wins: {wins}/2",
    "Ключ от сундука мертвеца": "Key to the dead man's chest",
    "Джонс проиграл в свою же игру.": "Jones lost his own game.",
    "Твои кости": "Your dice",
    "Кости Джонса": "Jones's dice",
    " (Барбосса подсмотрел 1)": " (Barbossa peeked at 1)",
    "Бросить кости под стаканы": "Roll the dice under the cups",
    "Следующий бросок": "Next roll",
    "Поднять: {qty}×[{face}]": "Raise: {qty}×[{face}]",
    "Ставка: {qty}×[{face}]": "Bid: {qty}×[{face}]",
    "Врёшь, Джонс!": "You lie, Jones!",
    "Дуэль на реях · Эдвард Тич": "Duel in the rigging · Edward Teach",
    "Парирования: {hits}/3 · Блок: {guard}/3": "Parries: {hits}/3 · Guard: {guard}/3",
    "Клинок Чёрной Бороды с сапфиром Тритона в твоих ножнах.":
        "Blackbeard's blade with the sapphire of Triton is in your sheath.",
    "Скрестить клинки с Тичем": "Cross blades with Teach",

    /* act III — star map */
    "Полярный меридиан · Грот Трезубца": "Polar meridian · Trident Grotto",
    "Выровняй все три кольца карты на 0°": "Align all three rings of the chart to 0°",
    "«Которую мужу не прочесть»": "The map no husband can read",
    "Звёздный рубин молчит для мужчины": "The star ruby stays silent for a man",
    "На палубе:": "On deck:",
    "звёзды видны": "the stars are visible",
    "карта нечитаема": "the chart is unreadable",
    "Карта расшифрована": "Chart deciphered",
    "Кольца карты не сведены": "Chart rings not aligned",
    "Песо: {found}/9": "Pieces of eight: {found}/9",
    "Калипсо на свободе": "Calypso is free",
    "Жаровня холодна": "The brazier is cold",
    "Карта Сяо Фэна · «Которую мужу не прочесть»": "Sao Feng's chart · The map no husband can read",
    "Строки рассыпаются под мужским взглядом.": "The lines scatter under a man's gaze.",
    "Позови спутницу, чтобы проявить созвездия на диске:":
        "Call a female companion to reveal the constellations on the disc:",
    "Меридиан к Краю света открыт": "The meridian to World's End is open",
    "Внешнее кольцо, течения и звёздный рубин совпали на 0°.":
        "The outer ring, the currents and the star ruby met at 0°.",
    "Замок карты держит сталь — сначала добудь Меч Тритона во II акте.":
        "Steel holds the chart's lock — first win the Sword of Triton in Act II.",
    "Поворот Внешнего обода увлекает за собой кольцо Течений. Выведи все три кольца на 0°.":
        "Turning the outer rim drags the Currents ring along. Bring all three rings to 0°.",
    "Внешний обод (сцеплен с течениями)": "Outer rim (linked to currents)",
    "Океанские течения": "Ocean currents",
    "Рубин Полярной звезды": "Polaris ruby",
    "{label} влево": "{label} left",
    "{label} вправо": "{label} right",
    "Совпадение найдено!": "Alignment found!",
    "Костёр Калипсо": "Calypso's fire",
    "{found}/9 песо": "{found}/9 pieces of eight",
    "Сжечь девять песо в жаровне": "Burn nine pieces of eight in the brazier",
    "Собери все 9 песо": "Collect all 9 pieces of eight",
    "Слова освобождения...": "Words of release...",
    "Мальстрём": "Maelstrom",
    "Пройден": "Passed",
    "Воронка ждёт": "The vortex waits",
    "Мальстрём пройден": "Maelstrom passed",
    "Корабль вырвался из бездны к Бухте Белой Пены.":
        "The ship escaped the abyss toward Whitecap Bay.",
    "Удержать штурвал в мальстрёме": "Hold the helm in the maelstrom",
    "Вода смыкается...": "The water closes...",

    /* act IV — mermaid & chalices */
    "Роса: на ЛЕВОЙ чаше выступила ледяная морская испарина; правая суха.":
        "Condensation: icy sea dew beads on the LEFT chalice; the right one is dry.",
    "Роса: ПРАВАЯ чаша покрылась холодной испариной; левая сухая на ощупь.":
        "Condensation: the RIGHT chalice is covered in cold dew; the left one feels dry.",
    "Вес: ЛЕВАЯ чаша чуть тяжелее на весах ладони — внутри плотная капля.":
        "Weight: the LEFT chalice is slightly heavier in the palm — a dense drop inside.",
    "Вес: ПРАВАЯ чаша оттягивает ладонь сильнее, чем левая.":
        "Weight: the RIGHT chalice pulls the palm harder than the left.",
    "Отблеск: луна вспыхнула в глубине ЛЕВОЙ чаши.": "Glint: the moon flashed deep in the LEFT chalice.",
    "Отблеск: луна преломилась только в ПРАВОЙ чаше.": "Glint: the moon refracted only in the RIGHT chalice.",
    "Доверие сирены: {trust}/3": "Mermaid's trust: {trust}/3",
    "Слеза получена": "Tear received",
    "Сирена ждёт": "The mermaid waits",
    "{reply} (+10 лет долга).": "{reply} (+10 years of debt).",
    "Принять слезу сирены": "Accept the mermaid's tear",
    "Слеза сирены получена": "Mermaid's tear received",
    "Две серебряные чаши Понсе де Леона выглядят одинаково. Осмотри их, прежде чем пить.":
        "The two silver chalices of Ponce de León look identical. Inspect them before drinking.",
    "Две чаши Источника (осмотр перед выбором)": "Two chalices of the Fountain (inspect before choosing)",
    "Улики: {found}/3": "Clues: {found}/3",
    "Проверить испарину": "Check for condensation",
    "Взвесить в ладони": "Weigh in the palm",
    "Поднести к луне": "Hold up to the moon",
    "Левая чаша": "Left chalice",
    "Серебро потемнело от времени. Выпей, если уверен в уликах.":
        "The silver has darkened with age. Drink if you trust the clues.",
    "Правая чаша": "Right chalice",
    "Серебро холодное, края без единой гравировки.": "The silver is cold, the rim without a single engraving.",

    /* act V — mirror sea */
    "Отражение в чёрной воде: мачты видны": "Reflection in black water: masts visible",
    "Туман Дьявольского треугольника": "Fog of the Devil's Triangle",
    "Слева — «Жемчужина» (ряд {row}, колонка {col}/4). Включи зеркало, чтобы увидеть в отражении затопленные реи «Безмолвной Марии».":
        "On the left is the Pearl (row {row}, column {col}/4). Turn on the mirror to see the sunken yards of the Silent Mary in the reflection.",
    "Проведи корабль от колонки 1 к колонке 4. Черепа в зеркале — скрытые мачты «Безмолвной Марии».":
        "Sail the ship from column 1 to column 4. The skulls in the mirror are the hidden masts of the Silent Mary.",
    "Удар о призрачную мачту «Безмолвной Марии» в колонке {col}! (+15 лет долга). Отбросило назад.":
        "Struck the ghost mast of the Silent Mary in column {col}! (+15 years of debt). Knocked back.",
    "Треугольник позади! «Безмолвная Мария» осталась в отражении.":
        "The triangle is behind! The Silent Mary remains in the reflection.",
    "Чистая вода (колонка {col}/4). Выбирай следующий курс.":
        "Clear water (column {col}/4). Choose the next course.",
    "«Безмолвная Мария» пройдена": "The Silent Mary is passed",
    "Курс: колонка {col}/4": "Course: column {col}/4",
    "Все проклятия сняты": "All curses lifted",
    "Проклятия держат море": "The curses hold the sea",
    "Навигация сквозь «Безмолвную Марию»": "Navigation through the Silent Mary",
    "Зеркало включено": "Mirror on",
    "Включить зеркало воды": "Turn on the water mirror",
    "В верхний ряд (кол. {col})": "To the top row (col. {col})",
    "В средний ряд (кол. {col})": "To the middle row (col. {col})",
    "В нижний ряд (кол. {col})": "To the bottom row (col. {col})",
    "Дьявольский треугольник пройден": "The Devil's Triangle is passed",
    "«Безмолвная Мария» осталась за кормой. Грот Посейдона открыт.":
        "The Silent Mary is astern. Poseidon's grotto is open.",
    "Трезубец Посейдона": "Trident of Poseidon",
    "Собран": "Assembled",
    "В гроте": "In the grotto",
    "Взять Трезубец Посейдона": "Take the Trident of Poseidon",
    "Не хватает карты, песо или слезы": "Missing the chart, pieces of eight or a tear",
    "Сначала пройди «Безмолвную Марию»": "First pass the Silent Mary",
    "Трезубец сломан. Проклятия моря развеяны.": "The trident is broken. The curses of the sea are scattered.",
    "Трезубец собран. Море во власти мёртвых.": "The trident is whole. The sea belongs to the dead.",
    "«Летучий голландец» свободен, Салазар смертен, затмение бессильно.":
        "The Flying Dutchman is free, Salazar is mortal, the eclipse is powerless.",
    "Пока трезубец цел, проклятия продолжают жить.": "While the trident is whole, the curses live on.",
    "Собрать трезубец": "Reassemble the trident",
    "Сломать трезубец": "Break the trident",
    "Сломать может только Карина Смит.": "Only Carina Smyth can break it.",
    "Позвать Карину": "Call Carina",
    "Эпилог хроники": "Epilogue of the chronicle",

    /* state hints */
    "Найди потерянную монету в трюме «Жемчужины»": "Find the lost coin in the Pearl's hold",
    "Положи монету в сундук на Исла де Муэрта": "Put the coin in the chest on Isla de Muerta",
    "Переверни «Летучего голландца»": "Turn the Flying Dutchman over",
    "Выиграй ключ у Джонса в «верю не верю»": "Win the key from Jones at liar's dice",
    "Открой сундук и забери сердце": "Open the chest and take the heart",
    "Победи призрачного капитана в дуэли": "Defeat the ghost captain in a duel",
    "Разруби замок на книжке Мечом Тритона": "Cut the lock on the book with the Sword of Triton",
    "Собери девять песо ({found}/9)": "Collect nine pieces of eight ({found}/9)",
    "Сожги девять песо и вызови Калипсо": "Burn nine pieces of eight and summon Calypso",
    "Пройди мальстрём, удерживая штурвал": "Pass the maelstrom while holding the helm",
    "Завоюй доверие сирены и получи слезу": "Win the mermaid's trust and receive her tear",
    "Включи зеркало и пройди флот Салазара": "Turn on the mirror and pass Salazar's fleet",
    "Возьми трезубец Посейдона в гроте": "Take the Trident of Poseidon in the grotto",
    "Сломай трезубец рукой Карины": "Break the trident with Carina's hand",
    "Маршрут пройден. Пересобери трезубец, если хочешь вернуть проклятия.":
        "The route is complete. Reassemble the trident if you want the curses back.",

    /* achievements */
    "Монета вернулась в сундук": "The coin returned to the chest",
    "«Голландец» перевёрнут": "The Dutchman was turned over",
    "Джонс обыгран в кости": "Jones was beaten at dice",
    "Меч Тритона добыт": "The Sword of Triton was won",
    "Карта «Которую мужу не прочесть» открыта": "The map no husband can read was opened",
    "Собраны девять песо": "Nine pieces of eight collected",
    "Калипсо вызвана": "Calypso was summoned",
    "Флот Салазара пройден": "Salazar's fleet was passed",
    "Трезубец сломан": "The trident was broken",
};

const PLACEHOLDER = /\{(\w+)\}/g;

function fill(template: string, vars?: Record<string, string | number>) {
    if (!vars || !template.includes("{")) {
        return template;
    }
    return template.replace(PLACEHOLDER, (match, key: string) =>
        key in vars ? String(vars[key]) : match
    );
}

export function translatePotc(
    locale: string,
    text: string,
    vars?: Record<string, string | number>
) {
    if (locale === "ru") {
        return fill(text, vars);
    }
    const value = POTC_UI_EN[text] ?? text;
    if (
        process.env.NODE_ENV !== "production" &&
        /[\u0400-\u04FF]/.test(text) &&
        !(text in POTC_UI_EN)
    ) {
        console.warn(`[potc i18n] missing English copy: ${text}`);
    }
    return fill(value, vars);
}

export function usePotcT() {
    const locale = getLocale();
    return useCallback(
        (text: string, vars?: Record<string, string | number>) => translatePotc(locale, text, vars),
        [locale]
    );
}
