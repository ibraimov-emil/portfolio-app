export type HouseId = "gryffindor" | "slytherin" | "ravenclaw" | "hufflepuff";
export type ThemeId = HouseId | "hogwarts";
export type WandId = "holly" | "elder" | "yew" | "hawthorn" | "willow" | "vine" | "oak";

export type CrestIcon = "flame" | "waves" | "wind" | "sprout" | "sparkles";

export interface House {
    id: HouseId;
    name: string;
    nameEn: string;
    animal: string;
    element: string;
    founder: string;
    ghost: string;
    motto: string;
    trait: string;
    description: string;
    colors: [string, string];
    defaultWand: WandId;
}

export interface ThemeMeta {
    name: string;
    colors: [string, string];
    icon: CrestIcon;
}

export interface Wand {
    id: WandId;
    name: string;
    wood: string;
    core: string;
    owner: string;
    color: string;
    cursor: string;
}

export interface Spell {
    id: string;
    name: string;
    latin: string;
    kind: string;
    color: string;
    description: string;
}

export interface QuizOption {
    text: string;
    house: HouseId;
}

export interface QuizQuestion {
    id: string;
    question: string;
    options: QuizOption[];
}

export interface ChapterChoiceOption {
    label: string;
    result: string;
    points: number;
}

export interface ChapterChoice {
    prompt: string;
    options: ChapterChoiceOption[];
}

export type ChapterIcon =
    | "mail"
    | "train"
    | "hat"
    | "feather"
    | "book"
    | "sparkles"
    | "castle";

export interface Chapter {
    id: string;
    title: string;
    kicker: string;
    quote: string;
    icon: ChapterIcon;
    paragraphs: string[];
    choice: ChapterChoice;
}

export type ToastTone = "default" | "success" | "magic" | "warn";

export interface ToastMessage {
    id: number;
    text: string;
    tone: ToastTone;
}
