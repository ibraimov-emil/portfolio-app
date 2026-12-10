"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRight, RotateCcw, Sparkles } from "lucide-react";
import { useStorybook } from "../storybook-context";
import type { HouseId } from "../types";
import { HouseCrest } from "./house-crest";
import styles from "../hp-storybook.module.css";

function SortingHatArt({ thinking }: { thinking: boolean }) {
    const { t } = useStorybook();

    return (
        <svg
            viewBox="0 0 220 240"
            className={styles.hatArt}
            data-thinking={thinking ? "true" : "false"}
            role="img"
            aria-label={t("Распределяющая шляпа")}
        >
            <defs>
                <linearGradient id="hat-body" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#6b5138" />
                    <stop offset="0.55" stopColor="#4a3624" />
                    <stop offset="1" stopColor="#2b1e13" />
                </linearGradient>
                <radialGradient id="hat-glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0" stopColor="var(--hp-primary-2)" stopOpacity="0.55" />
                    <stop offset="1" stopColor="var(--hp-primary-2)" stopOpacity="0" />
                </radialGradient>
            </defs>
            <circle cx="110" cy="120" r="96" fill="url(#hat-glow)" />
            <ellipse cx="110" cy="214" rx="86" ry="16" fill="rgba(0,0,0,0.5)" />
            <path
                d="M44 208 C26 176 68 144 58 110 C48 72 90 26 114 36 C140 47 118 88 144 110 C174 135 188 176 174 208 Z"
                fill="url(#hat-body)"
                stroke="#7d6247"
                strokeWidth="2.5"
            />
            <path
                d="M40 204 C64 188 156 188 182 204 C162 224 60 224 40 204 Z"
                fill="#3a2a1c"
                stroke="#7d6247"
                strokeWidth="2"
            />
            <path
                d="M70 190 C86 182 134 182 150 190"
                fill="none"
                stroke="rgba(0,0,0,0.45)"
                strokeWidth="2"
                strokeDasharray="5 5"
            />
            <path
                d="M84 124 C90 116 100 116 106 124"
                fill="none"
                stroke="#f7e6bd"
                strokeWidth="4"
                strokeLinecap="round"
            />
            <path
                d="M122 122 C128 114 138 114 144 122"
                fill="none"
                stroke="#f7e6bd"
                strokeWidth="4"
                strokeLinecap="round"
            />
            <circle cx="95" cy="122" r="3" fill="#1a120b" />
            <circle cx="133" cy="120" r="3" fill="#1a120b" />
            <path
                d="M92 152 C104 162 126 162 138 150"
                fill="none"
                stroke="#1a120b"
                strokeWidth="3"
                strokeLinecap="round"
            />
            <path
                d="M96 58 C104 52 116 54 122 62"
                fill="none"
                stroke="rgba(247,230,189,0.35)"
                strokeWidth="2"
                strokeDasharray="3 4"
            />
            <path
                d="M62 150 C70 144 78 144 86 150"
                fill="none"
                stroke="rgba(247,230,189,0.22)"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function SortingHat() {
    const { state, content, t, setHouse, playSound } = useStorybook();
    const [answers, setAnswers] = useState<(HouseId | null)[]>(() =>
        content.quiz.map(() => null)
    );
    const [step, setStep] = useState(0);
    const [thinking, setThinking] = useState(false);
    const [reSort, setReSort] = useState(false);
    const timer = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (timer.current) window.clearTimeout(timer.current);
        };
    }, []);

    const activeHouse = state.house;
    const showResult = Boolean(activeHouse) && !reSort;
    const houseMeta = content.houses.find((item) => item.id === activeHouse) ?? null;
    const question = content.quiz[step];

    function finish(allAnswers: (HouseId | null)[]) {
        setThinking(true);
        playSound("think");
        timer.current = window.setTimeout(() => {
            const scores: Record<HouseId, number> = {
                gryffindor: 0,
                slytherin: 0,
                ravenclaw: 0,
                hufflepuff: 0,
            };
            allAnswers.forEach((house) => {
                if (house) scores[house] += 1;
            });

            let winner: HouseId = "gryffindor";
            (Object.keys(scores) as HouseId[]).forEach((id) => {
                if (scores[id] > scores[winner]) winner = id;
            });

            setReSort(false);
            setThinking(false);
            setHouse(winner);
        }, 2300);
    }

    function handleAnswer(house: HouseId) {
        if (thinking) return;
        const next = [...answers];
        next[step] = house;
        setAnswers(next);
        playSound("click");
        if (step < content.quiz.length - 1) {
            setStep(step + 1);
        } else {
            finish(next);
        }
    }

    function restart() {
        if (timer.current) window.clearTimeout(timer.current);
        setAnswers(content.quiz.map(() => null));
        setStep(0);
        setThinking(false);
        setReSort(true);
        playSound("click");
    }

    function scrollToBook() {
        document.getElementById("story-book")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    return (
        <div className={styles.hatGrid}>
            <div className={styles.hatStage}>
                <div className={styles.hatHalo} />
                <SortingHatArt thinking={thinking} />
                <div className={styles.hatCaption}>
                    {thinking ? (
                        <span className={styles.thinkingText} aria-live="polite">
                            {t("Шляпа размышляет")}
                            <span className={styles.dots}>
                                <i />
                                <i />
                                <i />
                            </span>
                        </span>
                    ) : (
                        <span>
                            <Sparkles size={14} /> {t("Надень шляпу, и она заговорит")}
                        </span>
                    )}
                </div>
            </div>

            <div className={styles.hatCard}>
                {showResult && houseMeta ? (
                    <div className={styles.result} aria-live="polite">
                        <span className={styles.eyebrow}>{t("Шляпа решила")}</span>
                        <div className={styles.resultCrest}>
                            <HouseCrest theme={houseMeta.id} size={104} decorative />
                        </div>
                        <h3 className={styles.resultName}>{houseMeta.name}</h3>
                        <p className={styles.resultTrait}>{houseMeta.trait}</p>
                        <p className={styles.resultText}>{houseMeta.description}</p>
                        <dl className={styles.resultFacts}>
                            <div>
                                <dt>{t("Основатель")}</dt>
                                <dd>{houseMeta.founder}</dd>
                            </div>
                            <div>
                                <dt>{t("Символ")}</dt>
                                <dd>{houseMeta.animal}</dd>
                            </div>
                            <div>
                                <dt>{t("Стихия")}</dt>
                                <dd>{houseMeta.element}</dd>
                            </div>
                            <div>
                                <dt>{t("Девиз")}</dt>
                                <dd>{houseMeta.motto}</dd>
                            </div>
                        </dl>
                        <div className={styles.resultActions}>
                            <button type="button" className={styles.btnPrimary} onClick={scrollToBook}>
                                {t("К истории")} <ChevronRight size={16} />
                            </button>
                            <button type="button" className={styles.btnGhost} onClick={restart}>
                                <RotateCcw size={15} /> {t("Ещё раз")}
                            </button>
                        </div>
                    </div>
                ) : thinking ? (
                    <div className={styles.thinkingPane} aria-live="polite">
                        <span className={styles.eyebrow}>{t("Церемония распределения")}</span>
                        <h3 className={styles.hatQuestion}>{t("Хм-м-м... интересно...")}</h3>
                        <p className={styles.hatHint}>
                            {t(
                                "Шляпа взвешивает твои ответы. Не подсказывай ей, она этого не любит."
                            )}
                        </p>
                        <div className={styles.thinkingBar}>
                            <span />
                        </div>
                    </div>
                ) : (
                    <div>
                        <div className={styles.quizTop}>
                            <span className={styles.eyebrow}>{t("Церемония распределения")}</span>
                            <span className={styles.quizCounter}>
                                {step + 1} / {content.quiz.length}
                            </span>
                        </div>
                        <div className={styles.quizDots} aria-hidden="true">
                            {content.quiz.map((item, index) => (
                                <span
                                    key={item.id}
                                    className={index <= step ? styles.quizDotActive : styles.quizDot}
                                />
                            ))}
                        </div>
                        <h3 className={styles.hatQuestion}>{question.question}</h3>
                        <div className={styles.options}>
                            {question.options.map((option) => (
                                <button
                                    key={option.text}
                                    type="button"
                                    className={styles.optionBtn}
                                    onClick={() => handleAnswer(option.house)}
                                >
                                    <span>{option.text}</span>
                                    <ChevronRight size={16} className={styles.optionArrow} />
                                </button>
                            ))}
                        </div>
                        <p className={styles.hatHint}>
                            {reSort
                                ? t(
                                      "Шляпа готова передумать. Но помни: она редко ошибается дважды."
                                  )
                                : t("Отвечай честно. Шляпа всё равно узнает, если соврёшь.")}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
