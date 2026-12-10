"use client";

import { RotateCcw, Volume2, VolumeX, WandSparkles } from "lucide-react";
import { getHpRank } from "../content";
import { useStorybook } from "../storybook-context";
import { HouseCrest } from "./house-crest";
import styles from "../hp-storybook.module.css";

export function Hud() {
    const { state, content, t, setHouse, toggleSound, resetProgress, currentWand } =
        useStorybook();
    const rank = getHpRank(content.ranks, state.points);

    function handleReset() {
        if (window.confirm(t("Начать историю заново? Очки, главы и достижения сбросятся."))) {
            resetProgress();
        }
    }

    return (
        <div className={styles.hud} role="region" aria-label={t("Панель волшебника")}>
            <div className={styles.hudHouses}>
                {content.houseIds.map((id) => {
                    const house = content.houses.find((item) => item.id === id)!;
                    const active = state.house === id;
                    return (
                        <button
                            key={id}
                            type="button"
                            className={active ? styles.houseChipActive : styles.houseChip}
                            onClick={() => setHouse(id)}
                            aria-pressed={active}
                            title={`${house.name}: ${house.trait}`}
                        >
                            <HouseCrest theme={id} size={24} />
                            <span className={styles.houseChipLabel} aria-hidden="true">
                                {house.name}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className={styles.hudMeta}>
                <div className={styles.rankBox} title={t("Очки факультета")}>
                    <div className={styles.rankTop}>
                        <span className={styles.rankName}>{rank.current.name}</span>
                        <strong>
                            {state.points}
                            <small> {t("очк.")}</small>
                        </strong>
                    </div>
                    <span className={styles.rankBar}>
                        <span style={{ width: `${rank.progress}%` }} />
                    </span>
                    <span className={styles.rankNext}>
                        {rank.next
                            ? t("до «{rank}» ещё {points}", {
                                  rank: rank.next.name,
                                  points: Math.max(0, rank.next.min - state.points),
                              })
                            : t("высший ранг")}
                    </span>
                </div>

                <span
                    className={styles.wandChip}
                    title={`${currentWand.name}, ${currentWand.core}`}
                >
                    <WandSparkles size={14} />
                    <span>{currentWand.wood}</span>
                </span>

                <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={toggleSound}
                    aria-pressed={state.soundOn}
                    aria-label={state.soundOn ? t("Выключить звук") : t("Включить звук")}
                    title={state.soundOn ? t("Звук включён") : t("Звук выключен")}
                >
                    {state.soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>

                <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={handleReset}
                    aria-label={t("Начать заново")}
                    title={t("Начать историю заново")}
                >
                    <RotateCcw size={16} />
                </button>
            </div>
        </div>
    );
}
