"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Footprints, Lock, Map, Sparkles, Trophy } from "lucide-react";
import { useStorybook } from "../storybook-context";
import styles from "../hp-storybook.module.css";

function hashString(value: string) {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
        hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
    }
    return hash;
}

export function Secrets() {
    const { state, content, t, earned, revealMap, playSound } = useStorybook();
    const [memory, setMemory] = useState("");
    const [patronus, setPatronus] = useState<{ emoji: string; name: string } | null>(null);
    const [patronusName, setPatronusName] = useState("");

    const earnedSet = useMemo(() => new Set(earned), [earned]);

    function summonPatronus(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const trimmed = memory.trim();
        if (!trimmed) return;
        const seed = hashString(`${trimmed.toLowerCase()}|${state.house ?? "hogwarts"}`);
        const animal = content.patronusAnimals[seed % content.patronusAnimals.length];
        setPatronus(animal);
        setPatronusName(trimmed);
        playSound("success");
    }

    return (
        <div className={styles.secretsShell}>
            <div className={styles.sectionHead}>
                <div>
                    <span className={styles.eyebrow}>
                        <Sparkles size={14} /> {t("Тайны замка")}
                    </span>
                    <h2 className={styles.sectionTitle}>{t("Секреты Хогвартса")}</h2>
                    <p className={styles.sectionLead}>
                        {t(
                            "Карта Мародёров, патронус и коллекция достижений. Всё, что не поместилось в главы."
                        )}
                    </p>
                </div>
            </div>

            <div className={styles.secretsGrid}>
                <div className={styles.mapCard}>
                    <div className={styles.mapHeader}>
                        <span className={styles.eyebrow}>
                            <Map size={14} /> {t("Карта Мародёров")}
                        </span>
                        <span className={styles.mapDots} aria-hidden="true">
                            <i />
                            <i />
                            <i />
                        </span>
                    </div>

                    <div className={styles.mapParchment}>
                        <div className={styles.mapLines} aria-hidden="true" />
                        {state.mapRevealed ? (
                            <div className={styles.marauderLayer}>
                                {content.marauderNames.map((name, index) => {
                                    const spot =
                                        content.marauderSpots[index % content.marauderSpots.length];
                                    return (
                                        <span
                                            key={name}
                                            className={styles.marauderName}
                                            style={{
                                                left: `${spot.left}%`,
                                                top: `${spot.top}%`,
                                                animationDelay: `${spot.delay}s`,
                                            }}
                                        >
                                            <Footprints size={13} /> {name}
                                        </span>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className={styles.mapLocked}>
                                <Map size={40} strokeWidth={1.2} />
                                <p>
                                    {t(
                                        "Карта пуста. Чтобы чернила проступили, нужно произнести клятву."
                                    )}
                                </p>
                            </div>
                        )}
                    </div>

                    {state.mapRevealed ? (
                        <p className={styles.mapOath}>
                            {t("«Торжественно клянусь, что замышляю шалость и только шалость».")}
                        </p>
                    ) : (
                        <button type="button" className={styles.btnPrimary} onClick={revealMap}>
                            <Map size={16} /> {t("Произнести клятву")}
                        </button>
                    )}
                </div>

                <div className={styles.patronusCard}>
                    <span className={styles.eyebrow}>
                        <Sparkles size={14} /> {t("Заклинание патронуса")}
                    </span>
                    <h3 className={styles.patronusTitle}>{t("Вызови своего защитника")}</h3>
                    <p className={styles.patronusLead}>
                        {t(
                            "Вспомни что-то тёплое и опиши это одним словом или фразой. Патронус ответит сам."
                        )}
                    </p>

                    <form className={styles.patronusForm} onSubmit={summonPatronus}>
                        <input
                            value={memory}
                            onChange={(event) => setMemory(event.target.value)}
                            placeholder={t("Например: смех на кухне")}
                            maxLength={60}
                            aria-label={t("Счастливое воспоминание")}
                        />
                        <button type="submit" className={styles.btnPrimary} disabled={!memory.trim()}>
                            {t("Экспекто Патронум")}
                        </button>
                    </form>

                    <div className={styles.patronusStage} aria-live="polite">
                        {patronus ? (
                            <>
                                <span className={styles.patronusAnimal}>{patronus.emoji}</span>
                                <strong>{patronus.name}</strong>
                                <small>«{patronusName}»</small>
                            </>
                        ) : (
                            <>
                                <span className={styles.patronusEmpty}>✦</span>
                                <strong>{t("Патронус ждёт воспоминания")}</strong>
                                <small>{t("Серебристый свет появится здесь")}</small>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <div className={styles.achievements} id="achievements">
                <div className={styles.achievementsHead}>
                    <span className={styles.eyebrow}>
                        <Trophy size={14} /> {t("Достижения")}
                    </span>
                    <span className={styles.achievementsCount}>
                        {earned.length} / {content.achievements.length}
                    </span>
                </div>
                <div className={styles.achievementGrid}>
                    {content.achievements.map((achievement) => {
                        const unlocked = earnedSet.has(achievement.id);
                        return (
                            <div
                                key={achievement.id}
                                className={
                                    unlocked
                                        ? styles.achievementUnlocked
                                        : styles.achievementLocked
                                }
                            >
                                <span className={styles.achievementIcon}>
                                    {unlocked ? (
                                        <Trophy size={18} />
                                    ) : (
                                        <Lock size={16} />
                                    )}
                                </span>
                                <div>
                                    <strong>{achievement.title}</strong>
                                    <small>{achievement.description}</small>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
