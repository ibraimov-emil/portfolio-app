"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
    Anchor,
    Check,
    ChevronRight,
    Compass,
    Coins,
    Flame,
    Heart,
    KeyRound,
    Lock,
    Map as MapIcon,
    Moon,
    RotateCcw,
    Ship,
    Skull,
    Sparkles,
    Star,
    Sword,
    Trophy,
    Volume2,
    VolumeX,
    Waves,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ACTS, ARTIFACTS, CHARACTERS, MOONS, PEZO, SHIPS, type MoonPhase } from "./data";
import {
    PROGRESS_TOTAL,
    PotcProvider,
    isActDone,
    isActUnlocked,
    actLockReason,
    nextStep,
    progressCount,
    useGame,
} from "./state";
import { playSfx, setSoundEnabled, stopAllSound } from "./audio";
import { ActScene } from "./acts";
import styles from "./pirates.module.css";

/* -------------------------------------------------------------------------- */
/*  Deterministic atmosphere (same markup on server and client)               */
/* -------------------------------------------------------------------------- */

const STARS = Array.from({ length: 90 }, (_, index) => {
    const x = (index * 73.71) % 100;
    const y = (index * 39.37) % 100;
    const size = 1 + ((index * 17) % 4) * 0.55;
    const delay = (index % 11) * 0.45;
    return { x, y, size, delay };
});

const MOTES = Array.from({ length: 18 }, (_, index) => {
    const x = (index * 41.3) % 100;
    const delay = (index % 7) * 1.3;
    const duration = 9 + (index % 5) * 2;
    return { x, delay, duration };
});

const MOON_SHIFT: Record<MoonPhase, string> = {
    new: "-12%",
    quarter: "42%",
    full: "115%",
    eclipse: "115%",
};

function initials(name: string) {
    return name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("");
}

/* -------------------------------------------------------------------------- */
/*  Shared page pieces                                                        */
/* -------------------------------------------------------------------------- */

function SectionHead({
    kicker,
    title,
    lead,
    icon: Icon,
}: {
    kicker: string;
    title: string;
    lead: string;
    icon: LucideIcon;
}) {
    return (
        <div className={styles.sectionHead}>
            <span className={styles.eyebrow}>
                <Icon size={14} /> {kicker}
            </span>
            <h2 className={styles.sectionTitle}>{title}</h2>
            <p className={styles.sectionLead}>{lead}</p>
        </div>
    );
}

function scrollToId(id: string) {
    const el = document.getElementById(id);
    if (!el) {
        return;
    }
    const hud = document.querySelector("[data-potc-hud]");
    const offset = (hud?.getBoundingClientRect().height ?? 0) + 14;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: "smooth" });
}

/* -------------------------------------------------------------------------- */
/*  Hero                                                                      */
/* -------------------------------------------------------------------------- */

function HeroMoon({ moon }: { moon: MoonPhase }) {
    return (
        <span className={styles.heroMoon} data-phase={moon} aria-hidden>
            <span className={styles.heroMoonCraters} />
            <span className={styles.heroMoonShadow} style={{ left: MOON_SHIFT[moon] }} />
        </span>
    );
}

function HeroShip() {
    return (
        <svg viewBox="0 0 520 320" className={styles.heroShipSvg} aria-hidden>
            <path
                d="M52 244c52 30 128 42 208 42 86 0 152-12 208-42l-22 32c-48 24-120 34-186 34-62 0-128-10-176-34z"
                fill="#041319"
                stroke="rgba(201,162,74,.16)"
                strokeWidth="1.5"
            />
            <path d="M104 240h316l-22 30H130z" fill="#0a2b2f" />
            <path d="M118 244h288" stroke="rgba(232,207,140,.32)" strokeWidth="2" />
            <path d="M258 58v182" stroke="#04161a" strokeWidth="8" />
            <path d="M188 100v140" stroke="#04161a" strokeWidth="6" />
            <path d="M330 112v128" stroke="#04161a" strokeWidth="6" />
            <path d="M258 64c34 18 54 42 54 76-20-8-38-14-54-14z" fill="#0c3438" stroke="rgba(232,207,140,.18)" strokeWidth="1.5" />
            <path d="M188 108c30 12 46 34 46 64-18-7-32-12-46-12z" fill="#0c3438" stroke="rgba(232,207,140,.18)" strokeWidth="1.5" />
            <path d="M330 120c-26 12-40 32-40 60 15-6 28-10 40-10z" fill="#0c3438" stroke="rgba(232,207,140,.18)" strokeWidth="1.5" />
            <path d="M258 60l46-28-10 28z" fill="#04161a" />
            <circle cx="288" cy="252" r="2.6" fill="#e8cf8c" opacity=".85" />
            <circle cx="330" cy="250" r="2.2" fill="#e8cf8c" opacity=".7" />
            <circle cx="214" cy="252" r="2" fill="#e8cf8c" opacity=".6" />
            <path
                d="M30 272c52-12 84 12 134 2s78 12 128 2 76 10 126 0 60 8 86 2"
                fill="none"
                stroke="rgba(95,174,138,.22)"
                strokeWidth="3"
            />
            <ellipse cx="285" cy="280" rx="120" ry="8" fill="rgba(232,207,140,.05)" />
        </svg>
    );
}

function HeroScene({ moon, cursed }: { moon: MoonPhase; cursed: boolean }) {
    const phase = MOONS.find((item) => item.id === moon);

    return (
        <div className={styles.heroScene} data-cursed={cursed}>
            <div className={styles.heroStars} aria-hidden>
                {STARS.slice(0, 36).map((star, index) => (
                    <i
                        key={index}
                        style={{
                            left: `${star.x}%`,
                            top: `${star.y}%`,
                            width: `${star.size}px`,
                            height: `${star.size}px`,
                            animationDelay: `${star.delay}s`,
                        }}
                    />
                ))}
            </div>
            <HeroMoon moon={moon} />
            <div className={styles.heroGlow} aria-hidden />
            <div className={styles.heroShip}>
                <HeroShip />
            </div>
            <span className={styles.heroSea} aria-hidden />
            <span className={styles.heroSea2} aria-hidden />
            <div className={styles.heroCoins} aria-hidden>
                <span>◈</span>
                <span>◈</span>
                <span>◈</span>
            </div>
            <div className={styles.heroCaption}>
                <span>
                    <Moon size={13} /> {phase?.name}
                </span>
                <span data-tone={cursed ? "danger" : "good"}>
                    <Skull size={13} /> {cursed ? "Проклятие активно" : "Проклятие снято"}
                </span>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*  HUD                                                                       */
/* -------------------------------------------------------------------------- */

function Hud({
    soundOn,
    onToggleSound,
    onReset,
    onGo,
}: {
    soundOn: boolean;
    onToggleSound: () => void;
    onReset: () => void;
    onGo: (act: number) => void;
}) {
    const { state, dispatch, goldCurseActive } = useGame();
    const next = nextStep(state);

    return (
        <div className={styles.hud} data-potc-hud>
            <div className={styles.hudInner}>
                <div className={styles.hudBrand}>
                    <span className={styles.hudMark} aria-hidden>
                        <Compass size={18} />
                    </span>
                    <div className={styles.hudHint}>
                        <span>Компас Джека</span>
                        <strong>{next.hint}</strong>
                    </div>
                    <button
                        type="button"
                        className={styles.hudGo}
                        onClick={() => onGo(next.act)}
                        title="Перейти к следующему шагу"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>

                <div className={styles.hudStats}>
                    <div className={styles.moonSwitch} role="group" aria-label="Фаза луны">
                        {MOONS.map((moon) => (
                            <button
                                key={moon.id}
                                type="button"
                                data-active={state.moon === moon.id}
                                aria-pressed={state.moon === moon.id}
                                title={moon.name}
                                onClick={() => {
                                    dispatch({ type: "set-moon", moon: moon.id });
                                    playSfx(
                                        moon.id === "full" || moon.id === "eclipse"
                                            ? "curse"
                                            : "click"
                                    );
                                }}
                            >
                                <Moon size={14} />
                                <span>{moon.short}</span>
                            </button>
                        ))}
                    </div>

                    <span className={styles.hudStat} data-tone={state.pezo.length >= PEZO.length ? "good" : "calm"}>
                        <Coins size={14} />
                        {state.pezo.length}/9
                    </span>
                    <span className={styles.hudStat} data-tone={goldCurseActive ? "danger" : "good"}>
                        <Skull size={14} />
                        {goldCurseActive ? "Проклятие" : "Свобода"}
                    </span>
                    <span
                        className={styles.hudStat}
                        data-stat="trident"
                        data-tone={state.tridentBroken ? "good" : state.tridentOwned ? "danger" : "calm"}
                    >
                        <Waves size={14} />
                        {state.tridentOwned ? (state.tridentBroken ? "Сломан" : "Собран") : "Нет"}
                    </span>

                    <button
                        type="button"
                        className={styles.iconButton}
                        onClick={onToggleSound}
                        aria-pressed={soundOn}
                        aria-label={soundOn ? "Выключить звук" : "Включить звук"}
                        title={soundOn ? "Выключить звук" : "Включить звук"}
                    >
                        {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    </button>
                    <button
                        type="button"
                        className={styles.iconButton}
                        onClick={onReset}
                        aria-label="Сбросить прогресс"
                        title="Сбросить прогресс"
                    >
                        <RotateCcw size={16} />
                    </button>
                </div>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*  Route map                                                                 */
/* -------------------------------------------------------------------------- */

function RouteMap({ onGo }: { onGo: (act: number) => void }) {
    const { state } = useGame();

    return (
        <section className={styles.section} id="potc-route">
            <SectionHead
                kicker="Маршрут"
                title="Пять актов, один сундук"
                lead="Каждый акт выдаёт предмет для следующего. Закрытые сцены подсвечиваются туманом, пройденные отмечаются печатью."
                icon={MapIcon}
            />
            <ol className={styles.map}>
                <span className={styles.mapLine} aria-hidden />
                {ACTS.map((act) => {
                    const unlocked = isActUnlocked(state, act.id);
                    const done = isActDone(state, act.id);
                    const current = state.activeAct === act.id;
                    return (
                        <li key={act.id} className={styles.mapItem}>
                            <button
                                type="button"
                                className={styles.actCard}
                                data-state={!unlocked ? "locked" : done ? "done" : current ? "current" : "open"}
                                disabled={!unlocked}
                                onClick={() => onGo(act.id)}
                            >
                                <span className={styles.actRoman} aria-hidden>
                                    {act.roman}
                                </span>
                                <span className={styles.actTitle}>{act.title}</span>
                                <span className={styles.actFilm}>{act.film}</span>
                                <span className={styles.actStatus}>
                                    {!unlocked ? (
                                        <>
                                            <Lock size={12} /> {actLockReason(state, act.id)}
                                        </>
                                    ) : done ? (
                                        <>
                                            <Check size={12} /> Пройден
                                        </>
                                    ) : current ? (
                                        <>
                                            <Compass size={12} /> Текущий акт
                                        </>
                                    ) : (
                                        <>
                                            <Anchor size={12} /> Доступен
                                        </>
                                    )}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

/* -------------------------------------------------------------------------- */
/*  Crew                                                                      */
/* -------------------------------------------------------------------------- */

function CrewSection() {
    const { state, dispatch, activeCharacter } = useGame();

    return (
        <section className={styles.section} id="potc-crew">
            <SectionHead
                kicker="Команда"
                title="Кто стоит на палубе"
                lead="Активный персонаж влияет на сцены: женщина читает карту, Карина ломает трезубец, Барбосса подсказывает в костях."
                icon={Star}
            />

            <div className={styles.activeCast}>
                <span
                    className={styles.avatar}
                    style={{ background: `linear-gradient(140deg, ${activeCharacter.accent}, #0b2429)` }}
                    aria-hidden
                >
                    {initials(activeCharacter.name)}
                </span>
                <div className={styles.activeCastText}>
                    <span className={styles.microLabel}>
                        {activeCharacter.film} · {activeCharacter.role}
                    </span>
                    <h3>{activeCharacter.name}</h3>
                    <p>«{activeCharacter.quote}»</p>
                    <span className={styles.perk}>
                        <Sparkles size={13} /> {activeCharacter.perk}
                    </span>
                </div>
                {activeCharacter.female ? (
                    <span className={styles.femaleTag}>
                        <MapIcon size={13} /> Читает карту
                    </span>
                ) : null}
            </div>

            <div className={styles.castRail} role="list" aria-label="Все персонажи">
                {CHARACTERS.map((character) => (
                    <button
                        key={character.id}
                        type="button"
                        role="listitem"
                        className={styles.castCard}
                        data-active={state.characterId === character.id}
                        onClick={() => {
                            dispatch({ type: "set-character", id: character.id });
                            playSfx("click");
                        }}
                    >
                        <span
                            className={styles.castAvatar}
                            style={{ background: `linear-gradient(140deg, ${character.accent}, #0b2429)` }}
                            aria-hidden
                        >
                            {initials(character.name)}
                        </span>
                        <span className={styles.castName}>{character.short}</span>
                        <span className={styles.castRole}>{character.film}</span>
                        {character.female ? (
                            <span className={styles.castFemale}>женский персонаж</span>
                        ) : null}
                    </button>
                ))}
            </div>
        </section>
    );
}

/* -------------------------------------------------------------------------- */
/*  Treasury and ships                                                        */
/* -------------------------------------------------------------------------- */

function artifactOwned(id: string, state: ReturnType<typeof useGame>["state"]) {
    switch (id) {
        case "coin":
            return state.coinReturned;
        case "key":
            return state.chestKeyWon;
        case "heart":
            return state.heartTaken;
        case "sword":
            return state.swordWon;
        case "map":
            return state.mapUnlocked;
        case "tear":
            return state.tearCollected;
        case "chalice":
            return state.chalice !== null;
        case "trident":
            return state.tridentOwned;
        default:
            return false;
    }
}

const ARTIFACT_ICONS: Record<string, LucideIcon> = {
    coin: Coins,
    key: KeyRound,
    heart: Heart,
    sword: Sword,
    map: MapIcon,
    tear: Sparkles,
    chalice: Waves,
    trident: Flame,
};

function TreasurySection() {
    const { state, dispatch } = useGame();
    const progress = progressCount(state);
    const percent = Math.round((progress / PROGRESS_TOTAL) * 100);

    return (
        <section className={styles.section} id="potc-treasury">
            <SectionHead
                kicker="Сокровищница"
                title="Что уже на борту"
                lead="Восемь артефактов, двенадцать достижений и один капитанский журнал, который считает морские мили."
                icon={Trophy}
            />

            <div className={styles.progressPanel}>
                <div className={styles.progressTop}>
                    <span>
                        <Compass size={14} /> Маршрут: {progress} из {PROGRESS_TOTAL}
                    </span>
                    <strong>{percent}%</strong>
                </div>
                <span className={styles.progressTrack} aria-hidden>
                    <i style={{ width: `${percent}%` }} />
                </span>
                <div className={styles.journalRow}>
                    <span>
                        <Trophy size={14} /> Морские мили: <strong>{state.miles}</strong>
                    </span>
                    <span>
                        <Skull size={14} /> Достижения: <strong>{state.achievements.length}</strong>
                    </span>
                    <button
                        type="button"
                        className={styles.textButton}
                        onClick={() => {
                            if (window.confirm("Сбросить маршрут, песо и артефакты?")) {
                                dispatch({ type: "reset" });
                                playSfx("curse");
                            }
                        }}
                    >
                        Начать заново
                    </button>
                </div>
            </div>

            <div className={styles.artifactGrid}>
                {ARTIFACTS.map((artifact) => {
                    const owned = artifactOwned(artifact.id, state);
                    const Icon = ARTIFACT_ICONS[artifact.icon] ?? Star;
                    return (
                        <article
                            key={artifact.id}
                            className={styles.artifact}
                            data-owned={owned}
                        >
                            <span className={styles.artifactIcon} aria-hidden>
                                <Icon size={20} />
                            </span>
                            <div>
                                <span className={styles.microLabel}>Акт {artifact.act}</span>
                                <strong>{artifact.name}</strong>
                                <p>{artifact.description}</p>
                            </div>
                            <span className={styles.artifactState}>
                                {owned ? (
                                    <>
                                        <Check size={12} /> Получено
                                    </>
                                ) : (
                                    <>
                                        <Lock size={12} /> Закрыто
                                    </>
                                )}
                            </span>
                        </article>
                    );
                })}
            </div>

            <div className={styles.achievements}>
                <h3 className={styles.blockTitle}>Капитанский журнал</h3>
                <div className={styles.achievementList}>
                    {state.achievements.length ? (
                        state.achievements.map((achievement) => (
                            <span key={achievement} className={styles.achievement}>
                                <Check size={13} /> {achievement}
                            </span>
                        ))
                    ) : (
                        <span className={styles.hintLine}>
                            Журнал пуст. Первая запись появится, когда монета вернётся в сундук.
                        </span>
                    )}
                </div>
            </div>
        </section>
    );
}

function ShipsSection() {
    return (
        <section className={styles.section} id="potc-ships">
            <SectionHead
                kicker="Корабли"
                title="Шесть палуб этой истории"
                lead="Каждый корабль отвечает за свой акт: от «Жемчужины» до «Молчаливой Марии», которую видно только в отражении."
                icon={Ship}
            />
            <div className={styles.shipGrid}>
                {SHIPS.map((ship) => (
                    <article key={ship.name} className={styles.shipCard}>
                        <span className={styles.shipIcon} aria-hidden>
                            <Ship size={20} />
                        </span>
                        <div>
                            <strong>{ship.name}</strong>
                            <span className={styles.microLabel}>{ship.film}</span>
                            <p>{ship.note}</p>
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}

/* -------------------------------------------------------------------------- */
/*  Experience                                                                */
/* -------------------------------------------------------------------------- */

function Experience() {
    const { state, dispatch, goldCurseActive, skeletonsVisible } = useGame();
    const [soundOn, setSoundOn] = useState(false);
    const next = nextStep(state);
    const progress = progressCount(state);
    const percent = Math.round((progress / PROGRESS_TOTAL) * 100);

    useEffect(() => () => stopAllSound(), []);

    const goAct = (act: number) => {
        if (!isActUnlocked(state, act)) {
            return;
        }
        dispatch({ type: "set-act", act });
        playSfx("click");
        window.setTimeout(() => scrollToId("potc-stage"), 40);
    };

    const toggleSound = () => {
        const value = !soundOn;
        setSoundOn(value);
        setSoundEnabled(value);
        if (value) {
            playSfx("click");
        }
    };

    const reset = () => {
        if (!window.confirm("Сбросить весь маршрут: монету, песо, артефакты и проклятия?")) {
            return;
        }
        dispatch({ type: "reset" });
        playSfx("curse");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return (
        <div
            className={styles.page}
            data-moon={state.moon}
            data-curse={goldCurseActive ? "active" : "off"}
            data-skeletons={skeletonsVisible}
        >
            <div className={styles.atmosphere} aria-hidden>
                {STARS.map((star, index) => (
                    <i
                        key={index}
                        className={styles.star}
                        style={{
                            left: `${star.x}%`,
                            top: `${star.y}%`,
                            width: `${star.size}px`,
                            height: `${star.size}px`,
                            animationDelay: `${star.delay}s`,
                        }}
                    />
                ))}
                {MOTES.map((mote, index) => (
                    <i
                        key={`mote-${index}`}
                        className={styles.mote}
                        style={{
                            left: `${mote.x}%`,
                            animationDelay: `${mote.delay}s`,
                            animationDuration: `${mote.duration}s`,
                        }}
                    />
                ))}
            </div>

            <header className={styles.hero}>
                <div className={styles.heroInner}>
                    <div className={styles.heroCopy}>
                        <span className={styles.heroKicker}>
                            <Sparkles size={14} /> Фанатский аттракцион · пять фильмов ·
                            один маршрут
                        </span>
                        <h1 className={styles.heroTitle}>
                            Проклятие
                            <span>пяти морей</span>
                        </h1>
                        <p className={styles.heroLead}>
                            Верни потерянную монету, переверни «Летучего голландца»,
                            обыграй Джонса в кости, прочти карту, которую не прочесть
                            мужчине, сожги девять песо и сломай трезубец Посейдона.
                        </p>
                        <div className={styles.heroFacts}>
                            <span><MapIcon size={14} /> 5 актов</span>
                            <span><Coins size={14} /> 9 песо</span>
                            <span><Skull size={14} /> луна и скелеты</span>
                            <span><Waves size={14} /> 1 трезубец</span>
                        </div>
                        <div className={styles.heroActions}>
                            <button
                                type="button"
                                className={styles.button}
                                data-variant="primary"
                                onClick={() => goAct(1)}
                            >
                                Поднять паруса
                                <ChevronRight size={16} />
                            </button>
                            <button
                                type="button"
                                className={styles.button}
                                data-variant="ghost"
                                onClick={() => goAct(next.act)}
                            >
                                Продолжить с акта {next.act}
                            </button>
                        </div>
                        <div className={styles.heroProgress}>
                            <span>Пройдено {progress} из {PROGRESS_TOTAL}</span>
                            <span className={styles.progressTrack} aria-hidden>
                                <i style={{ width: `${percent}%` }} />
                            </span>
                        </div>
                    </div>

                    <HeroScene moon={state.moon} cursed={goldCurseActive} />
                </div>
                <span className={styles.heroFade} aria-hidden />
            </header>

            <Hud
                soundOn={soundOn}
                onToggleSound={toggleSound}
                onReset={reset}
                onGo={goAct}
            />

            <main className={styles.shell}>
                <RouteMap onGo={goAct} />

                <section className={styles.stage} id="potc-stage">
                    <div className={styles.stageTop}>
                        <span className={styles.eyebrow}>
                            <Anchor size={14} /> Сцена · акт {ACTS[state.activeAct - 1]?.roman}
                        </span>
                        <span className={styles.stageHint}>{next.hint}</span>
                    </div>
                    <ActScene act={state.activeAct} />
                </section>

                <CrewSection />
                <TreasurySection />
                <ShipsSection />
            </main>

            <footer className={styles.footer}>
                <div className={styles.footerInner}>
                    <div>
                        <strong>Проклятие пяти морей</strong>
                        <p>
                            Фанатская демо-страница по мотивам серии «Пираты Карибского
                            моря». Оригинальная графика и текст, кадры из фильмов не
                            используются. «Меч Кровавой Мэри» и набор песо —
                            художественная условность страницы.
                        </p>
                    </div>
                    <div className={styles.footerLinks}>
                        <Link href="/practice/hp-story-book">
                            Хогвартс: книга приключений
                        </Link>
                        <Link href="/practice/marketplace">
                            Маркетплейс
                        </Link>
                        <Link href="/labs">
                            Все лаборатории
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}

export default function PiratesOfTheCaribbean() {
    return (
        <PotcProvider>
            <Experience />
        </PotcProvider>
    );
}
