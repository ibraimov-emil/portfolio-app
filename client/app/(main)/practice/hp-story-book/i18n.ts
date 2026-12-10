"use client";

import { useCallback } from "react";
import { getLocale } from "@/lib/locale";

/**
 * Page-scoped UI dictionary. The Russian source string is the key, so the
 * English layer never drifts from markup: missing entries fall back to Russian
 * and are reported in development.
 */
export const HP_UI_EN: Record<string, string> = {
    /* hero */
    "Интерактивная сказка": "An interactive fairy tale",
    "Хогвартс": "Hogwarts",
    "Книга приключений, распределяющая шляпа и замок, который меняет цвета под твой факультет. Семь глав, двенадцать заклинаний и палочка вместо курсора.":
        "A book of adventures, a Sorting Hat and a castle that changes colour for your house. Seven chapters, twelve spells and a wand instead of a cursor.",
    "Твой факультет:": "Your house:",
    "Шляпа ещё не решила. Но она уже присматривается.":
        "The hat hasn't decided yet. But it is already watching.",
    "Продолжить историю": "Continue the story",
    "Пройти распределение": "Take the Sorting",
    "Сменить палочку": "Change wand",
    "Читать историю": "Read the story",
    "глав": "chapters",
    "заклинаний": "spells",
    "палочек": "wands",
    "очков": "points",

    /* navigation */
    "Разделы истории": "Story sections",
    "Распределение": "Sorting",
    "История": "Story",
    "Заклинания": "Spells",
    "Палочки": "Wands",
    "Секреты": "Secrets",
    "Достижения": "Achievements",

    /* section heads */
    "Церемония распределения": "The Sorting Ceremony",
    "Надень шляпу": "Put on the hat",
    "Ответь на шесть вопросов. Шляпа выслушает, взвесит и назовёт факультет. Ошибиться нельзя: она всё равно видит, кто ты на самом деле.":
        "Answer six questions. The hat will listen, weigh them up and name your house. You cannot get it wrong: it sees who you really are anyway.",
    "Книга приключений": "The Book of Adventures",
    "Семь глав до рассвета": "Seven chapters until dawn",
    "Листай страницы, делай выбор и собирай очки факультета. Каждая глава — маленькая история с развилкой в конце.":
        "Turn the pages, make choices and collect house points. Every chapter is a small story with a fork at the end.",

    /* footer */
    "Интерактивный лабораторный проект. Текст и сценарий написаны специально для этого демо и вдохновлены вселенной Гарри Поттера.":
        "An interactive lab project. The text and script were written especially for this demo and inspired by the Harry Potter universe.",
    "В начало церемонии": "Back to the ceremony",
    "Все лаборатории": "All labs",

    /* hud */
    "Начать историю заново? Очки, главы и достижения сбросятся.":
        "Start the story over? Points, chapters and achievements will be reset.",
    "Панель волшебника": "Wizard panel",
    "Очки факультета": "House points",
    "очк.": "pts",
    "до «{rank}» ещё {points}": "to «{rank}»: {points} more",
    "высший ранг": "the highest rank",
    "Выключить звук": "Mute",
    "Включить звук": "Unmute",
    "Звук включён": "Sound is on",
    "Звук выключен": "Sound is off",
    "Начать заново": "Start over",
    "Начать историю заново": "Start the story over",

    /* sorting hat */
    "Распределяющая шляпа": "The Sorting Hat",
    "Шляпа размышляет": "The hat is thinking",
    "Надень шляпу, и она заговорит": "Put on the hat and it will speak",
    "Шляпа решила": "The hat has decided",
    "Основатель": "Founder",
    "Символ": "Symbol",
    "Стихия": "Element",
    "Девиз": "Motto",
    "К истории": "To the story",
    "Ещё раз": "Try again",
    "Хм-м-м... интересно...": "Hmm... interesting...",
    "Шляпа взвешивает твои ответы. Не подсказывай ей, она этого не любит.":
        "The hat is weighing your answers. Don't prompt it; it doesn't like that.",
    "Шляпа готова передумать. Но помни: она редко ошибается дважды.":
        "The hat is ready to change its mind. But remember: it is rarely wrong twice.",
    "Отвечай честно. Шляпа всё равно узнает, если соврёшь.":
        "Answer honestly. The hat will know if you lie anyway.",

    /* story book */
    "Читальный зал": "Reading room",
    "Прочитано {read} из {total} · {progress}%": "Read {read} of {total} · {progress}%",
    "Глава {chapter} из {total}. За выбор в конце главы начисляются очки факультета.":
        "Chapter {chapter} of {total}. Choices at the end of a chapter earn house points.",
    "Глава прочитана": "Chapter read",
    "Выбор нельзя изменить. Как и в настоящей истории.":
        "A choice cannot be changed. Just like in a real story.",
    "Предыдущая глава": "Previous chapter",
    "Назад": "Back",
    "Главы": "Chapters",
    "Следующая глава": "Next chapter",
    "Дальше": "Next",
    "Всего за историю можно получить до {points} очков выборами и ещё {chapterPoints} очков за прочитанные главы.":
        "Across the whole story you can earn up to {points} points from choices and another {chapterPoints} points for chapters read.",

    /* spells */
    "Практикум заклинаний": "Spell workshop",
    "Нажми на карточку, чтобы произнести заклинание. Каждое новое заклинание приносит очки факультета.":
        "Tap a card to cast a spell. Every new spell earns house points.",
    "Открыто": "Discovered",

    /* wands */
    "Оружейная Олливандера": "Ollivanders' workshop",
    "Волшебные палочки": "Magic wands",
    "Палочка выбирает волшебника, но курсор выбираешь ты. Наведи на карточку, чтобы примерить палочку, и нажми, чтобы оставить её себе.":
        "The wand chooses the wizard, but you choose the cursor. Hover a card to try a wand on, and click to keep it.",
    "Сейчас в руке": "In your hand now",
    "Выбрана": "Chosen",
    "Курсор страницы — это кончик выбранной палочки. Мелочь, а приятно.":
        "The page cursor is the tip of your chosen wand. A small thing, but a nice one.",

    /* secrets */
    "Тайны замка": "Secrets of the castle",
    "Секреты Хогвартса": "Secrets of Hogwarts",
    "Карта Мародёров, патронус и коллекция достижений. Всё, что не поместилось в главы.":
        "The Marauder's Map, a Patronus and a collection of achievements. Everything that didn't fit into the chapters.",
    "Карта Мародёров": "The Marauder's Map",
    "Карта пуста. Чтобы чернила проступили, нужно произнести клятву.":
        "The map is blank. To make the ink appear, you must speak the oath.",
    "«Торжественно клянусь, что замышляю шалость и только шалость».":
        "«I solemnly swear that I am up to no good.»",
    "Произнести клятву": "Speak the oath",
    "Заклинание патронуса": "The Patronus Charm",
    "Вызови своего защитника": "Summon your guardian",
    "Вспомни что-то тёплое и опиши это одним словом или фразой. Патронус ответит сам.":
        "Think of something warm and describe it in a word or a phrase. The Patronus will answer on its own.",
    "Например: смех на кухне": "For example: laughter in the kitchen",
    "Счастливое воспоминание": "Happy memory",
    "Экспекто Патронум": "Expecto Patronum",
    "Патронус ждёт воспоминания": "The Patronus awaits a memory",
    "Серебристый свет появится здесь": "Silver light will appear here",

    /* toasts */
    "Закрыть": "Close",
    "Распределяющая шляпа: {house}!": "The Sorting Hat: {house}!",
    "Палочка: {wood}": "Wand: {wood}",
    "Торжественно клянусь, что замышляю шалость и только шалость.":
        "I solemnly swear that I am up to no good.",
    "История начата заново. Шляпа уже ждёт.":
        "The story has started over. The hat is already waiting.",
    "Достижение: {title}": "Achievement: {title}",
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

export function translateHp(
    locale: string,
    text: string,
    vars?: Record<string, string | number>
) {
    if (locale === "ru") {
        return fill(text, vars);
    }
    const value = HP_UI_EN[text] ?? text;
    if (
        process.env.NODE_ENV !== "production" &&
        /[\u0400-\u04FF]/.test(text) &&
        !(text in HP_UI_EN)
    ) {
        console.warn(`[hp i18n] missing English copy: ${text}`);
    }
    return fill(value, vars);
}

export function useHpT() {
    const locale = getLocale();
    return useCallback(
        (text: string, vars?: Record<string, string | number>) => translateHp(locale, text, vars),
        [locale]
    );
}
