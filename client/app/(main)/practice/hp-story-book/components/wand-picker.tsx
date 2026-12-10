"use client";

import type { CSSProperties } from "react";
import { Sparkles, WandSparkles } from "lucide-react";
import { useStorybook } from "../storybook-context";
import styles from "../hp-storybook.module.css";

function WandGraphic({ color }: { color: string }) {
    return (
        <span
            className={styles.wandGraphic}
            style={{ "--wand-color": color } as CSSProperties}
            aria-hidden="true"
        >
            <span className={styles.wandShaft} />
            <span className={styles.wandHandle} />
            <span className={styles.wandTip} />
        </span>
    );
}

export function WandPicker() {
    const { state, content, t, setWand, currentWand } = useStorybook();

    return (
        <div className={styles.wandsShell}>
            <div className={styles.sectionHead}>
                <div>
                    <span className={styles.eyebrow}>
                        <WandSparkles size={14} /> {t("Оружейная Олливандера")}
                    </span>
                    <h2 className={styles.sectionTitle}>{t("Волшебные палочки")}</h2>
                    <p className={styles.sectionLead}>
                        {t(
                            "Палочка выбирает волшебника, но курсор выбираешь ты. Наведи на карточку, чтобы примерить палочку, и нажми, чтобы оставить её себе."
                        )}
                    </p>
                </div>
                <div className={styles.wandNow}>
                    <WandGraphic color={currentWand.color} />
                    <div>
                        <span className={styles.eyebrow}>{t("Сейчас в руке")}</span>
                        <strong>{currentWand.wood}</strong>
                        <small>{currentWand.core}</small>
                    </div>
                </div>
            </div>

            <div className={styles.wandGrid}>
                {content.wands.map((wand) => {
                    const selected = state.wand === wand.id;
                    return (
                        <button
                            key={wand.id}
                            type="button"
                            className={selected ? styles.wandCardSelected : styles.wandCard}
                            style={{ cursor: wand.cursor }}
                            onClick={() => setWand(wand.id)}
                            aria-pressed={selected}
                        >
                            <span className={styles.wandCardTop}>
                                <WandGraphic color={wand.color} />
                                {selected ? (
                                    <span className={styles.wandChosen}>
                                        <Sparkles size={12} /> {t("Выбрана")}
                                    </span>
                                ) : null}
                            </span>
                            <span className={styles.wandName}>{wand.name}</span>
                            <span className={styles.wandOwner}>{wand.owner}</span>
                            <span className={styles.wandMeta}>
                                <span>{wand.wood}</span>
                                <i />
                                <span>{wand.core}</span>
                            </span>
                        </button>
                    );
                })}
            </div>

            <p className={styles.wandFoot}>
                {t("Курсор страницы — это кончик выбранной палочки. Мелочь, а приятно.")}
            </p>
        </div>
    );
}
