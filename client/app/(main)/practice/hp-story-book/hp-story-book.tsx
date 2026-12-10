"use client";

import {
    ArrowRight,
    BookOpen,
    Map,
    Sparkles,
    Trophy,
    WandSparkles,
} from "lucide-react";
import type { LucideProps } from "lucide-react";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { AmbientBackground } from "./components/ambient-background";
import { HouseCrest } from "./components/house-crest";
import { SortingHat } from "./components/sorting-hat";
import { StoryBook } from "./components/story-book";
import { SpellCaster } from "./components/spell-caster";
import { WandPicker } from "./components/wand-picker";
import { Secrets } from "./components/secrets";
import { Hud } from "./components/hud";
import { Toasts } from "./components/toasts";
import { StorybookProvider, useStorybook } from "./storybook-context";
import styles from "./hp-storybook.module.css";

function scrollTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function SectionHead({
    kicker,
    title,
    lead,
    icon: Icon,
}: {
    kicker: string;
    title: string;
    lead: string;
    icon: ComponentType<LucideProps>;
}) {
    const { t } = useStorybook();

    return (
        <div className={styles.sectionHead}>
            <div>
                <span className={styles.eyebrow}>
                    <Icon size={14} /> {t(kicker)}
                </span>
                <h2 className={styles.sectionTitle}>{t(title)}</h2>
                <p className={styles.sectionLead}>{t(lead)}</p>
            </div>
        </div>
    );
}

function NavLink({
    id,
    icon: Icon,
    children,
}: {
    id: string;
    icon: ComponentType<LucideProps>;
    children: ReactNode;
}) {
    return (
        <button type="button" className={styles.navLink} onClick={() => scrollTo(id)}>
            <Icon size={15} />
            <span>{children}</span>
        </button>
    );
}

function Shell() {
    const { state, currentWand, content, t } = useStorybook();
    const theme = state.house ?? "hogwarts";
    const house = content.houses.find((item) => item.id === state.house) ?? null;

    return (
        <div
            className={styles.root}
            data-house={theme}
            style={{ "--wand-cursor": currentWand.cursor } as CSSProperties}
        >
            <AmbientBackground house={theme} />

            <div className={styles.shell}>
                <section className={styles.hero}>
                    <div className={styles.heroCrest}>
                        <HouseCrest theme={theme} size={148} decorative />
                    </div>
                    <span className={styles.heroEyebrow}>
                        <Sparkles size={14} /> {t("Интерактивная сказка")}
                    </span>
                    <h1 className={styles.heroTitle}>{t("Хогвартс")}</h1>
                    <p className={styles.heroSubtitle}>
                        {t(
                            "Книга приключений, распределяющая шляпа и замок, который меняет цвета под твой факультет. Семь глав, двенадцать заклинаний и палочка вместо курсора."
                        )}
                    </p>

                    {house ? (
                        <p className={styles.heroHouse}>
                            {t("Твой факультет:")} <strong>{house.name}</strong> · {house.trait}
                        </p>
                    ) : (
                        <p className={styles.heroHouse}>
                            {t("Шляпа ещё не решила. Но она уже присматривается.")}
                        </p>
                    )}

                    <div className={styles.heroActions}>
                        {house ? (
                            <button
                                type="button"
                                className={styles.btnPrimary}
                                onClick={() => scrollTo("story-book")}
                            >
                                {t("Продолжить историю")} <ArrowRight size={16} />
                            </button>
                        ) : (
                            <button
                                type="button"
                                className={styles.btnPrimary}
                                onClick={() => scrollTo("hat")}
                            >
                                {t("Пройти распределение")} <ArrowRight size={16} />
                            </button>
                        )}
                        <button
                            type="button"
                            className={styles.btnGhost}
                            onClick={() => scrollTo(house ? "wands" : "story-book")}
                        >
                            {house ? (
                                <>
                                    <WandSparkles size={16} /> {t("Сменить палочку")}
                                </>
                            ) : (
                                <>
                                    <BookOpen size={16} /> {t("Читать историю")}
                                </>
                            )}
                        </button>
                    </div>

                    <div className={styles.heroStats}>
                        <div>
                            <strong>{content.chapters.length}</strong>
                            <span>{t("глав")}</span>
                        </div>
                        <i />
                        <div>
                            <strong>{content.spells.length}</strong>
                            <span>{t("заклинаний")}</span>
                        </div>
                        <i />
                        <div>
                            <strong>{content.wands.length}</strong>
                            <span>{t("палочек")}</span>
                        </div>
                        <i />
                        <div>
                            <strong>{state.points}</strong>
                            <span>{t("очков")}</span>
                        </div>
                    </div>
                </section>

                <Hud />

                <nav className={styles.sectionNav} aria-label={t("Разделы истории")}>
                    <NavLink id="hat" icon={Sparkles}>
                        {t("Распределение")}
                    </NavLink>
                    <NavLink id="story-book" icon={BookOpen}>
                        {t("История")}
                    </NavLink>
                    <NavLink id="spells" icon={Sparkles}>
                        {t("Заклинания")}
                    </NavLink>
                    <NavLink id="wands" icon={WandSparkles}>
                        {t("Палочки")}
                    </NavLink>
                    <NavLink id="secrets" icon={Map}>
                        {t("Секреты")}
                    </NavLink>
                    <NavLink id="achievements" icon={Trophy}>
                        {t("Достижения")}
                    </NavLink>
                </nav>

                <section id="hat" className={styles.section}>
                    <SectionHead
                        kicker="Церемония распределения"
                        title="Надень шляпу"
                        lead="Ответь на шесть вопросов. Шляпа выслушает, взвесит и назовёт факультет. Ошибиться нельзя: она всё равно видит, кто ты на самом деле."
                        icon={Sparkles}
                    />
                    <SortingHat />
                </section>

                <section id="story-book" className={styles.section}>
                    <SectionHead
                        kicker="Книга приключений"
                        title="Семь глав до рассвета"
                        lead="Листай страницы, делай выбор и собирай очки факультета. Каждая глава — маленькая история с развилкой в конце."
                        icon={BookOpen}
                    />
                    <StoryBook />
                </section>

                <section id="spells" className={styles.section}>
                    <SpellCaster />
                </section>

                <section id="wands" className={styles.section}>
                    <WandPicker />
                </section>

                <section id="secrets" className={styles.section}>
                    <Secrets />
                </section>

                <footer className={styles.footer}>
                    <div className={styles.footerCrest}>
                        <HouseCrest theme={theme} size={44} decorative />
                    </div>
                    <p>
                        {t(
                            "Интерактивный лабораторный проект. Текст и сценарий написаны специально для этого демо и вдохновлены вселенной Гарри Поттера."
                        )}
                    </p>
                    <div className={styles.footerLinks}>
                        <button
                            type="button"
                            className={styles.footerLink}
                            onClick={() => scrollTo("hat")}
                        >
                            {t("В начало церемонии")}
                        </button>
                        <span>·</span>
                        <a className={styles.footerLink} href="/labs">
                            {t("Все лаборатории")}
                        </a>
                    </div>
                </footer>
            </div>

            <Toasts />
        </div>
    );
}

export default function HpStoryBook({
    storageKey,
}: {
    storageKey?: string;
} = {}) {
    return (
        <StorybookProvider storageKey={storageKey}>
            <Shell />
        </StorybookProvider>
    );
}
