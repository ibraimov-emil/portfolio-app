import {
    CHAPTERS,
    HOUSES,
    HOUSE_IDS,
    HOUSE_THEME,
    MARAUDER_NAMES,
    MARAUDER_SPOTS,
    PATRONUS_ANIMALS,
    QUIZ,
    RANKS,
    SPELLS,
    WANDS,
    WANDS_BY_ID,
} from "./data";
import {
    CHAPTERS_EN,
    HOUSES_EN,
    HOUSE_THEME_EN,
    MARAUDER_NAMES_EN,
    PATRONUS_ANIMALS_EN,
    QUIZ_EN,
    RANKS_EN,
    SPELLS_EN,
    WANDS_BY_ID_EN,
    WANDS_EN,
} from "./data.en";
import type {
    Chapter,
    House,
    HouseId,
    QuizQuestion,
    Spell,
    ThemeId,
    ThemeMeta,
    Wand,
    WandId,
} from "./types";

export interface HpAchievement {
    id: string;
    title: string;
    description: string;
}

export interface HpContent {
    houses: House[];
    houseTheme: Record<ThemeId, ThemeMeta>;
    houseIds: HouseId[];
    wands: Wand[];
    wandsById: Record<WandId, Wand>;
    spells: Spell[];
    quiz: QuizQuestion[];
    chapters: Chapter[];
    patronusAnimals: { emoji: string; name: string }[];
    marauderNames: string[];
    marauderSpots: { left: number; top: number; delay: number }[];
    ranks: { min: number; name: string }[];
    achievements: HpAchievement[];
}

export const HP_ACHIEVEMENTS_RU: HpAchievement[] = [
    { id: "sorted", title: "Распределён", description: "Шляпа назвала твой факультет" },
    { id: "first-chapter", title: "Первая страница", description: "Прочитана первая глава" },
    { id: "bookworm", title: "Хранитель истории", description: "Прочитаны все главы" },
    { id: "first-spell", title: "Первое заклинание", description: "Ты произнёс заклинание" },
    { id: "all-spells", title: "Мастер чар", description: "Испробованы все заклинания" },
    { id: "points-100", title: "Сто очков", description: "Набрано 100 очков факультета" },
    { id: "points-150", title: "Легенда Хогвартса", description: "Набрано 150 очков" },
    { id: "map", title: "Шалость удалась", description: "Карта Мародёров раскрыта" },
];

export const HP_ACHIEVEMENTS_EN: HpAchievement[] = [
    { id: "sorted", title: "Sorted", description: "The hat named your house" },
    { id: "first-chapter", title: "The First Page", description: "The first chapter has been read" },
    { id: "bookworm", title: "Keeper of the Story", description: "Every chapter has been read" },
    { id: "first-spell", title: "First Spell", description: "You cast a spell" },
    { id: "all-spells", title: "Master of Charms", description: "Every spell has been tried" },
    { id: "points-100", title: "One Hundred Points", description: "100 house points earned" },
    { id: "points-150", title: "Legend of Hogwarts", description: "150 points earned" },
    { id: "map", title: "Mischief Managed", description: "The Marauder's Map is revealed" },
];

export const HP_RU: HpContent = {
    houses: HOUSES,
    houseTheme: HOUSE_THEME,
    houseIds: HOUSE_IDS,
    wands: WANDS,
    wandsById: WANDS_BY_ID,
    spells: SPELLS,
    quiz: QUIZ,
    chapters: CHAPTERS,
    patronusAnimals: PATRONUS_ANIMALS,
    marauderNames: MARAUDER_NAMES,
    marauderSpots: MARAUDER_SPOTS,
    ranks: RANKS,
    achievements: HP_ACHIEVEMENTS_RU,
};

export const HP_EN: HpContent = {
    houses: HOUSES_EN,
    houseTheme: HOUSE_THEME_EN,
    houseIds: HOUSES_EN.map((house) => house.id),
    wands: WANDS_EN,
    wandsById: WANDS_BY_ID_EN,
    spells: SPELLS_EN,
    quiz: QUIZ_EN,
    chapters: CHAPTERS_EN,
    patronusAnimals: PATRONUS_ANIMALS_EN,
    marauderNames: MARAUDER_NAMES_EN,
    marauderSpots: MARAUDER_SPOTS,
    ranks: RANKS_EN,
    achievements: HP_ACHIEVEMENTS_EN,
};

export function getHpContent(locale: string): HpContent {
    return locale === "ru" ? HP_RU : HP_EN;
}

export function getHpRank(ranks: { min: number; name: string }[], points: number) {
    let current = ranks[0];
    let next: (typeof ranks)[number] | null = null;
    for (const rank of ranks) {
        if (points >= rank.min) current = rank;
        else {
            next = rank;
            break;
        }
    }
    const span = next ? next.min - current.min : 1;
    const progress = next
        ? Math.min(100, Math.round(((points - current.min) / span) * 100))
        : 100;
    return { current, next, progress };
}
