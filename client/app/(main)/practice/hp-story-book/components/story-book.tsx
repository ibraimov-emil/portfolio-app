"use client";

import { useMemo, useState } from "react";
import {
    BookOpen,
    Castle,
    Check,
    ChevronLeft,
    ChevronRight,
    Crown,
    Feather,
    Mail,
    Sparkles,
    TrainFront,
} from "lucide-react";
import type { ComponentType } from "react";
import type { LucideProps } from "lucide-react";
import { useStorybook } from "../storybook-context";
import type { ChapterIcon } from "../types";
import styles from "../hp-storybook.module.css";

const CHAPTER_ICONS: Record<ChapterIcon, ComponentType<LucideProps>> = {
    mail: Mail,
    train: TrainFront,
    hat: Crown,
    feather: Feather,
    book: BookOpen,
    sparkles: Sparkles,
    castle: Castle,
};

export function StoryBook() {
    const { state, content, t, markChapterRead, choose, playSound } = useStorybook();
    const [index, setIndex] = useState(0);
    const [direction, setDirection] = useState<"next" | "prev">("next");

    const chapter = content.chapters[index];
    const Icon = CHAPTER_ICONS[chapter.icon];
    const chosenOption = state.choices[chapter.id];

    const readCount = state.readChapters.length;
    const progress = Math.round((readCount / content.chapters.length) * 100);

    const totalPoints = useMemo(
        () => content.chapters.reduce((sum, item) => sum + item.choice.options[0].points, 0),
        [content]
    );

    function go(delta: number) {
        const next = index + delta;
        if (next < 0 || next >= content.chapters.length) return;
        markChapterRead(chapter.id);
        setDirection(delta > 0 ? "next" : "prev");
        setIndex(next);
        playSound("click");
    }

    function selectOption(optionIndex: number) {
        if (chosenOption !== undefined) return;
        markChapterRead(chapter.id);
        const option = chapter.choice.options[optionIndex];
        choose(chapter.id, optionIndex, option.points, option.result);
    }

    return (
        <div className={styles.bookShell}>
            <div className={styles.bookMeta}>
                <span className={styles.eyebrow}>
                    <BookOpen size={14} /> {t("Читальный зал")}
                </span>
                <span className={styles.bookProgressLabel}>
                    {t("Прочитано {read} из {total} · {progress}%", {
                        read: readCount,
                        total: content.chapters.length,
                        progress,
                    })}
                </span>
            </div>

            <div className={styles.bookWrap}>
                <div className={styles.book}>
                    <span className={styles.spine} aria-hidden="true" />
                    <span className={styles.bookmark} aria-hidden="true" />

                    <div className={styles.pageLeft}>
                        <div
                            key={`left-${chapter.id}`}
                            className={styles.pageInner}
                            data-dir={direction}
                        >
                            <div className={styles.chapterSeal}>
                                <Icon size={30} strokeWidth={1.4} />
                            </div>
                            <span className={styles.chapterKicker}>{chapter.kicker}</span>
                            <h3 className={styles.chapterTitle}>{chapter.title}</h3>
                            <p className={styles.chapterQuote}>«{chapter.quote}»</p>
                            <div className={styles.chapterDivider}>
                                <span />
                                <Sparkles size={14} />
                                <span />
                            </div>
                            <p className={styles.chapterNote}>
                                {t(
                                    "Глава {chapter} из {total}. За выбор в конце главы начисляются очки факультета.",
                                    { chapter: index + 1, total: content.chapters.length }
                                )}
                            </p>
                            {state.readChapters.includes(chapter.id) ? (
                                <span className={styles.readBadge}>
                                    <Check size={14} /> {t("Глава прочитана")}
                                </span>
                            ) : null}
                        </div>
                    </div>

                    <div className={styles.pageRight}>
                        <div
                            key={`right-${chapter.id}`}
                            className={styles.pageInner}
                            data-dir={direction}
                        >
                            <div className={styles.storyText}>
                                {chapter.paragraphs.map((paragraph, paragraphIndex) => (
                                    <p
                                        key={paragraphIndex}
                                        className={
                                            paragraphIndex === 0
                                                ? styles.storyParagraphFirst
                                                : styles.storyParagraph
                                        }
                                    >
                                        {paragraph}
                                    </p>
                                ))}
                            </div>

                            <div className={styles.choiceBox}>
                                <p className={styles.choicePrompt}>{chapter.choice.prompt}</p>
                                <div className={styles.choiceOptions}>
                                    {chapter.choice.options.map((option, optionIndex) => {
                                        const selected = chosenOption === optionIndex;
                                        const locked = chosenOption !== undefined;
                                        return (
                                            <button
                                                key={option.label}
                                                type="button"
                                                className={
                                                    selected
                                                        ? styles.choiceBtnSelected
                                                        : styles.choiceBtn
                                                }
                                                onClick={() => selectOption(optionIndex)}
                                                disabled={locked}
                                            >
                                                <span className={styles.choiceLabel}>
                                                    {option.label}
                                                </span>
                                                <span className={styles.choicePoints}>
                                                    +{option.points}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                                {chosenOption !== undefined ? (
                                    <p className={styles.choiceResult} aria-live="polite">
                                        {chapter.choice.options[chosenOption].result}
                                    </p>
                                ) : (
                                    <p className={styles.choiceHint}>
                                        {t("Выбор нельзя изменить. Как и в настоящей истории.")}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className={styles.bookNav}>
                <button
                    type="button"
                    className={styles.navBtn}
                    onClick={() => go(-1)}
                    disabled={index === 0}
                    aria-label={t("Предыдущая глава")}
                >
                    <ChevronLeft size={18} /> {t("Назад")}
                </button>

                <div className={styles.chapterDots} role="tablist" aria-label={t("Главы")}>
                    {content.chapters.map((item, itemIndex) => (
                        <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={itemIndex === index}
                            aria-label={`${item.kicker}: ${item.title}`}
                            title={item.title}
                            className={
                                itemIndex === index
                                    ? styles.chapterDotActive
                                    : state.readChapters.includes(item.id)
                                      ? styles.chapterDotRead
                                      : styles.chapterDot
                            }
                            onClick={() => {
                                if (itemIndex === index) return;
                                markChapterRead(chapter.id);
                                setDirection(itemIndex > index ? "next" : "prev");
                                setIndex(itemIndex);
                                playSound("click");
                            }}
                        >
                            <span>{itemIndex + 1}</span>
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    className={styles.navBtn}
                    onClick={() => go(1)}
                    disabled={index === content.chapters.length - 1}
                    aria-label={t("Следующая глава")}
                >
                    {t("Дальше")} <ChevronRight size={18} />
                </button>
            </div>

            <p className={styles.bookFoot}>
                {t(
                    "Всего за историю можно получить до {points} очков выборами и ещё {chapterPoints} очков за прочитанные главы.",
                    { points: totalPoints, chapterPoints: content.chapters.length * 5 }
                )}
            </p>
        </div>
    );
}
