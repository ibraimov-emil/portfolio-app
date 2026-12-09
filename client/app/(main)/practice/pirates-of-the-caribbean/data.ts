export type MoonPhase = "new" | "quarter" | "full" | "eclipse";

export interface MoonMeta {
    id: MoonPhase;
    name: string;
    short: string;
    note: string;
}

export const MOONS: MoonMeta[] = [
    {
        id: "new",
        name: "Новолуние",
        short: "Новая",
        note: "Море чёрное, команда живая. Проклятие спит.",
    },
    {
        id: "quarter",
        name: "Четверть",
        short: "Четверть",
        note: "Бледный серп. Кости ещё не проступают.",
    },
    {
        id: "full",
        name: "Полная луна",
        short: "Полная",
        note: "На полной луне команда показывает истинный облик.",
    },
    {
        id: "eclipse",
        name: "Затмение",
        short: "Затмение",
        note: "Кровавый свет. Проклятие держится крепче всего.",
    },
];

export interface ActMeta {
    id: 1 | 2 | 3 | 4 | 5;
    roman: string;
    title: string;
    film: string;
    tagline: string;
    accent: string;
}

export const ACTS: ActMeta[] = [
    {
        id: 1,
        roman: "I",
        title: "Проклятое золото",
        film: "Проклятие «Чёрной жемчужины»",
        tagline:
            "Восемьсот восемьдесят одна монета ацтеков лежит в сундуке. Одной не хватает, и потому команда не может умереть.",
        accent: "#c9a24a",
    },
    {
        id: 2,
        roman: "II",
        title: "Сундук мертвеца",
        film: "Сундук мертвеца",
        tagline:
            "Чтобы открыть сундук, нужно перевернуть корабль. Чтобы получить ключ, нужно обыграть Джонса в кости.",
        accent: "#5fae8a",
    },
    {
        id: 3,
        roman: "III",
        title: "На краю света",
        film: "На краю света",
        tagline:
            "Карту не прочесть мужчине. Девять песо открывают Калипсо. Мальстрём открывает путь к трезубцу.",
        accent: "#d8b45a",
    },
    {
        id: 4,
        roman: "IV",
        title: "На странных берегах",
        film: "На странных берегах",
        tagline:
            "Источник молодости ждёт двух чаш, слеза сирены и выбор, который не отменяет ни один компас.",
        accent: "#8fb7a8",
    },
    {
        id: 5,
        roman: "V",
        title: "Мертвецы не рассказывают сказок",
        film: "Мертвецы не рассказывают сказок",
        tagline:
            "Флот Салазара виден только в отражениях. Трезубец Посейдона держит все проклятия моря.",
        accent: "#b9c9d8",
    },
];

export interface CharacterMeta {
    id: string;
    name: string;
    short: string;
    film: string;
    role: string;
    perk: string;
    quote: string;
    female: boolean;
    accent: string;
}

export const CHARACTERS: CharacterMeta[] = [
    {
        id: "jack",
        name: "Джек Воробей",
        short: "Джек",
        film: "Все пять частей",
        role: "Капитан «Чёрной жемчужины»",
        perk: "Компас указывает на следующий незакрытый шаг.",
        quote: "Проблема не в плане. Проблема в том, что план есть у кого-то ещё.",
        female: false,
        accent: "#c9a24a",
    },
    {
        id: "barbossa",
        name: "Гектор Барбосса",
        short: "Барбосса",
        film: "I, II, III, IV, V",
        role: "Капитан, знаток проклятий",
        perk: "Одна дополнительная попытка в костях.",
        quote: "Мёртвые не рассказывают сказок. Но иногда они торгуются.",
        female: false,
        accent: "#a8743a",
    },
    {
        id: "elizabeth",
        name: "Элизабет Суонн",
        short: "Элизабет",
        film: "I, II, III",
        role: "Король пиратов",
        perk: "Читает карту, которую не прочесть мужчине.",
        quote: "Я не просила корону. Но раз она на мне, я её не сниму.",
        female: true,
        accent: "#b7564f",
    },
    {
        id: "will",
        name: "Уилл Тёрнер",
        short: "Уилл",
        film: "I, II, III, V",
        role: "Кузнец, капитан «Голландца»",
        perk: "Чинит механизмы и легче проходит дуэль.",
        quote: "Я обещал вернуться. Значит, вернусь.",
        female: false,
        accent: "#6f8f9e",
    },
    {
        id: "davy",
        name: "Дэйви Джонс",
        short: "Джонс",
        film: "II, III",
        role: "Хозяин сундука и Летучего голландца",
        perk: "Открывает игру в кости и сундук мертвеца.",
        quote: "Ты боишься смерти? Напрасно. Смерть — это милосердие.",
        female: false,
        accent: "#4e7f6a",
    },
    {
        id: "tia",
        name: "Тиа Дальма / Калипсо",
        short: "Калипсо",
        film: "II, III",
        role: "Пленная богиня моря",
        perk: "Слышит песо и открывает мальстрём.",
        quote: "Море не прощает клеток. Даже золотых.",
        female: true,
        accent: "#7d6b9e",
    },
    {
        id: "sao",
        name: "Сяо Фэн",
        short: "Сяо Фэн",
        film: "III",
        role: "Пиратский лорд Сингапура",
        perk: "Хранит карту и знает цену каждому песо.",
        quote: "Свобода стоит дорого. Иногда ровно девять монет.",
        female: false,
        accent: "#a85f3f",
    },
    {
        id: "beckett",
        name: "Катлер Беккет",
        short: "Беккет",
        film: "II, III",
        role: "Глава Ост-Индской компании",
        perk: "Открывает журналы компании и лишнюю подсказку.",
        quote: "Мир — это рынок. Пираты — неоплаченный долг.",
        female: false,
        accent: "#7c7f88",
    },
    {
        id: "norrington",
        name: "Джеймс Норрингтон",
        short: "Норрингтон",
        film: "I, II, III",
        role: "Офицер, потом пират",
        perk: "Одноразовая помощь в дуэли.",
        quote: "Я служил короне. Корона служила не мне.",
        female: false,
        accent: "#5a6f8f",
    },
    {
        id: "bootstrap",
        name: "Билл «Бутстрап» Тёрнер",
        short: "Бутстрап",
        film: "II, III",
        role: "Матрос «Голландца»",
        perk: "Говорит с командой мёртвого корабля.",
        quote: "Сын мой, здесь не место для живых.",
        female: false,
        accent: "#5f7d5a",
    },
    {
        id: "blackbeard",
        name: "Чёрная Борода",
        short: "Борода",
        film: "IV",
        role: "Капитан «Мести Королевы Анны»",
        perk: "Запугивание открывает чаши источника.",
        quote: "Молодость — не подарок. Это долг с процентами.",
        female: false,
        accent: "#6b3f3f",
    },
    {
        id: "angelica",
        name: "Анжелика",
        short: "Анжелика",
        film: "IV",
        role: "Дочь Чёрной Бороды",
        perk: "Знает ритуал источника молодости.",
        quote: "Ты всегда выбирал море. Я всегда выбирала тебя.",
        female: true,
        accent: "#9e6b4f",
    },
    {
        id: "syrena",
        name: "Сирена",
        short: "Сирена",
        film: "IV",
        role: "Русалка у источника",
        perk: "Отдаёт слезу только тому, кто проявил уважение.",
        quote: "Люди приходят с сетями. Ты пришёл с водой для раненого.",
        female: true,
        accent: "#6fa8a8",
    },
    {
        id: "philip",
        name: "Филипп Свифт",
        short: "Филипп",
        film: "IV",
        role: "Миссионер, пленник Бороды",
        perk: "Помогает выстроить доверие с сиреной.",
        quote: "Вера не требует, чтобы её защищали саблей.",
        female: false,
        accent: "#a89f7c",
    },
    {
        id: "salazar",
        name: "Салазар",
        short: "Салазар",
        film: "V",
        role: "Призрачный капитан «Молчаливой Марии»",
        perk: "Виден только в отражениях.",
        quote: "Море помнит каждого, кто его обманул.",
        female: false,
        accent: "#8f9f9e",
    },
    {
        id: "carina",
        name: "Карина Смит",
        short: "Карина",
        film: "V",
        role: "Астроном, дочь Барбоссы",
        perk: "Читает звёздную карту и ломает трезубец.",
        quote: "Я читаю небо. Оно не врёт, в отличие от людей.",
        female: true,
        accent: "#b9c9d8",
    },
    {
        id: "henry",
        name: "Генри Тёрнер",
        short: "Генри",
        film: "V",
        role: "Сын Уилла и Элизабет",
        perk: "Чувствует, где открывается «Голландец».",
        quote: "Я вырос без отца. Больше я этого не позволю.",
        female: false,
        accent: "#7f9e8a",
    },
    {
        id: "gibbs",
        name: "Джошами Гиббс",
        short: "Гиббс",
        film: "Все пять частей",
        role: "Старпом и рассказчик",
        perk: "Даёт подсказку к каждому секрету.",
        quote: "Есть вещи, о которых лучше не спрашивать. Но я всё равно расскажу.",
        female: false,
        accent: "#9e8f6b",
    },
    {
        id: "pintel",
        name: "Пинтел",
        short: "Пинтел",
        film: "I, II, III",
        role: "Пират «Жемчужины»",
        perk: "Находит хлам, который иногда оказывается нужным.",
        quote: "Это не хлам. Это запас на чёрный день.",
        female: false,
        accent: "#8f7f5f",
    },
    {
        id: "ragetti",
        name: "Раджетти",
        short: "Раджетти",
        film: "I, II, III",
        role: "Пират и владелец глаза",
        perk: "Замечает то, что второй глаз пропустил.",
        quote: "Я видел это. Одним глазом. Честно.",
        female: false,
        accent: "#7f8f6f",
    },
];

export interface PezoMeta {
    id: string;
    numeral: string;
    lord: string;
    hint: string;
    act: 1 | 2 | 3;
}

export const PEZO: PezoMeta[] = [
    { id: "pezo-1", numeral: "I", lord: "Песо Джека", hint: "Трюм «Жемчужины»", act: 1 },
    { id: "pezo-2", numeral: "II", lord: "Песо Барбоссы", hint: "Ящик с ядрами", act: 1 },
    { id: "pezo-3", numeral: "III", lord: "Песо Элизабет", hint: "Каюта капитана", act: 1 },
    { id: "pezo-4", numeral: "IV", lord: "Песо Сяо Фэна", hint: "Палубный люк", act: 2 },
    { id: "pezo-5", numeral: "V", lord: "Песо Тиа Дальмы", hint: "Кости Джонса", act: 2 },
    { id: "pezo-6", numeral: "VI", lord: "Песо Беккета", hint: "Разбитый штурвал", act: 2 },
    { id: "pezo-7", numeral: "VII", lord: "Песо Норрингтона", hint: "Стол картографа", act: 3 },
    { id: "pezo-8", numeral: "VIII", lord: "Песо Анжелики", hint: "Свеча у карты", act: 3 },
    { id: "pezo-9", numeral: "IX", lord: "Песо Калипсо", hint: "Жаровня в порту", act: 3 },
];

export interface ArtifactMeta {
    id: string;
    name: string;
    act: number;
    description: string;
    icon: "coin" | "key" | "heart" | "sword" | "map" | "tear" | "chalice" | "trident";
}

export const ARTIFACTS: ArtifactMeta[] = [
    {
        id: "coin",
        name: "Потерянная монета",
        act: 1,
        description: "Ацтекское золото. Возвращает сундуку недостающую монету и снимает проклятие.",
        icon: "coin",
    },
    {
        id: "key",
        name: "Ключ от сундука",
        act: 2,
        description: "Выигран только в «верю не верю». Открывает сундук мертвеца.",
        icon: "key",
    },
    {
        id: "heart",
        name: "Сердце Джонса",
        act: 2,
        description: "Лежит в шкатулке. Открывает проход через владения Летучего голландца.",
        icon: "heart",
    },
    {
        id: "sword",
        name: "Меч Кровавой Мэри",
        act: 2,
        description: "Оригинальный артефакт страницы. Рубит оковы карты.",
        icon: "sword",
    },
    {
        id: "map",
        name: "Карта, которую не прочесть мужчине",
        act: 3,
        description: "Читается только женщиной. Ведёт к мальстрёму и трезубцу.",
        icon: "map",
    },
    {
        id: "tear",
        name: "Слеза сирены",
        act: 4,
        description: "Проявляет невидимые чернила на последней строке карты.",
        icon: "tear",
    },
    {
        id: "chalice",
        name: "Две чаши источника",
        act: 4,
        description: "Одна чаша с водой, одна пустая. Выбор меняет эпилог, но не прогресс.",
        icon: "chalice",
    },
    {
        id: "trident",
        name: "Трезубец Посейдона",
        act: 5,
        description: "Сломанный трезубец снимает все проклятия. Собранный возвращает их.",
        icon: "trident",
    },
];

export const SHIPS: { name: string; film: string; note: string }[] = [
    { name: "Чёрная жемчужина", film: "I, III, V", note: "Хаб маршрута и корабль, который меняет цвет проклятия." },
    { name: "Летучий голландец", film: "II, III, V", note: "Переворачивается, открывает сундук и сердце." },
    { name: "Месть Королевы Анны", film: "IV", note: "Источник молодости и две чаши." },
    { name: "Император", film: "III", note: "Сингапур, карта и девять песо." },
    { name: "Молчаливая Мария", film: "V", note: "Флот Салазара, видимый только в отражениях." },
    { name: "Кровавая Мэри", film: "II", note: "Обломки, дуэль и меч, который рубит оковы." },
];

export const COIN_SPOTS = [
    {
        id: "hull",
        title: "Трюм",
        note: "Бочки с ромом, крысы и вода по колено.",
        miss: "В трюме пахнет ромом и солью. Монеты здесь нет.",
    },
    {
        id: "cabin",
        title: "Каюта капитана",
        note: "Стол, компас и пустая бутылка.",
        miss: "Компас крутится, но под столом только карта и пробка.",
    },
    {
        id: "cannon",
        title: "Ящик с ядрами",
        note: "Чугун, порох и чужая шляпа.",
        miss: "Ядра холодные. Монета не звенит.",
    },
] as const;

export type CoinSpotId = (typeof COIN_SPOTS)[number]["id"];

export const CREW = ["Барбосса", "Пинтел", "Раджетти", "Марти", "Коттон"];

export interface MermaidOption {
    id: string;
    text: string;
    correct: boolean;
    reply: string;
}

export interface MermaidStep {
    id: string;
    line: string;
    options: MermaidOption[];
}

export const MERMAID_STEPS: MermaidStep[] = [
    {
        id: "s1",
        line: "Сирена поёт о тех, кто пришёл с сетью. Филипп лежит на камнях.",
        options: [
            { id: "a", text: "Пригрозить саблей", correct: false, reply: "Сирена смеётся. Вода у её ног становится чёрной." },
            { id: "b", text: "Спросить её имя", correct: true, reply: "Она называет имя, которого никто не слышал тысячу лет." },
            { id: "c", text: "Бросить монету", correct: false, reply: "Монета тонет. Сирена даже не смотрит." },
        ],
    },
    {
        id: "s2",
        line: "Филипп ранен и не может идти. Сирена ждёт у воды.",
        options: [
            { id: "a", text: "Оставить Филиппа", correct: false, reply: "Сирена закрывает лицо руками, но слёз нет." },
            { id: "b", text: "Перевязать рану и дать ему воду", correct: true, reply: "Сирена впервые смотрит на тебя без презрения." },
            { id: "c", text: "Заставить её помочь", correct: false, reply: "Волна сбивает тебя с ног." },
        ],
    },
    {
        id: "s3",
        line: "Сирена спрашивает, зачем тебе слеза.",
        options: [
            { id: "a", text: "Чтобы открыть источник", correct: true, reply: "Она кивает. Слёзы сами находят путь к чаше." },
            { id: "b", text: "Чтобы продать", correct: false, reply: "Сирена исчезает под водой." },
            { id: "c", text: "Чтобы стать моложе", correct: false, reply: "Она поёт так, что у тебя стынет кровь." },
        ],
    },
];

export const MERMAID_TRUST_GOAL = 3;

export const CALYPSO_LINES = [
    "Ты сжёг девять песо. Значит, море снова слышит меня.",
    "Мальстрём откроется один раз. Держи штурвал, капитан.",
    "И не забудь: трезубец ломается только в руках того, кто читает звёзды.",
];

export const EPILOGUE: Record<"tear" | "empty", { title: string; text: string }> = {
    tear: {
        title: "Чаша со слезой",
        text: "Море отпускает тебя молодым. Трезубец лежит на дне, а карта больше не прячет последнюю строку.",
    },
    empty: {
        title: "Пустая чаша",
        text: "Ты выпил воду без слезы. Часы жизни прошли через пальцы, но море запомнило твой выбор.",
    },
};
