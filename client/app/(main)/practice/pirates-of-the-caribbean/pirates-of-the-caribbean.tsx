"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import Link from "next/link";
import {
    Anchor,
    Check,
    ChevronLeft,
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
/*  Cursor and helmsman                                                       */
/* -------------------------------------------------------------------------- */

type CursorMode = "compass" | "cutlass";

const CURSOR_KEY = "potc:cursor:v1";

function CursorSwitch({
    value,
    onChange,
}: {
    value: CursorMode;
    onChange: (mode: CursorMode) => void;
}) {
    return (
        <div className={styles.cursorSwitch} role="group" aria-label="Вид курсора">
            <span className={styles.cursorLabel}>Курсор</span>
            <button
                type="button"
                data-active={value === "compass"}
                aria-pressed={value === "compass"}
                onClick={() => onChange("compass")}
                title="Компас Джека"
            >
                <Compass size={15} />
                <span>Компас Джека</span>
            </button>
            <button
                type="button"
                data-active={value === "cutlass"}
                aria-pressed={value === "cutlass"}
                onClick={() => onChange("cutlass")}
                title="Пиратские сабли"
            >
                <Sword size={15} />
                <span>Сабли</span>
            </button>
        </div>
    );
}

const COMPASS_POINTS = [
    "норд",
    "норд-норд-ост",
    "норд-ост",
    "ост-норд-ост",
    "ост",
    "ост-зюйд-ост",
    "зюйд-ост",
    "зюйд-зюйд-ост",
    "зюйд",
    "зюйд-зюйд-вест",
    "зюйд-вест",
    "вест-зюйд-вест",
    "вест",
    "вест-норд-вест",
    "норд-вест",
    "норд-норд-вест",
];

function norm360(value: number) {
    return ((value % 360) + 360) % 360;
}

function WheelSvg() {
    return (
        <svg viewBox="0 0 400 400" className={styles.wheelSvg} aria-hidden>
            <defs>
                <radialGradient id="potcWheelWood" cx="38%" cy="28%" r="78%">
                    <stop offset="0" stopColor="#8d6038" />
                    <stop offset="0.42" stopColor="#5c3b23" />
                    <stop offset="0.78" stopColor="#382315" />
                    <stop offset="1" stopColor="#1d120a" />
                </radialGradient>
                <linearGradient id="potcWheelBrass" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#ead39a" />
                    <stop offset="0.32" stopColor="#c2a05f" />
                    <stop offset="0.62" stopColor="#7d5a30" />
                    <stop offset="0.84" stopColor="#b08a52" />
                    <stop offset="1" stopColor="#e2c78d" />
                </linearGradient>
            </defs>

            <circle cx="200" cy="200" r="190" fill="none" stroke="url(#potcWheelBrass)" strokeWidth="6" opacity="0.85" />
            <circle cx="200" cy="200" r="174" fill="none" stroke="#24160d" strokeWidth="13" />
            <circle cx="200" cy="200" r="154" fill="none" stroke="url(#potcWheelWood)" strokeWidth="18" />
            <circle cx="200" cy="200" r="154" fill="none" stroke="url(#potcWheelBrass)" strokeWidth="1.2" opacity="0.65" />
            <circle cx="200" cy="200" r="142" fill="none" stroke="#120b06" strokeWidth="2" opacity="0.8" />

            {Array.from({ length: 8 }, (_, index) => index * 45).map((angle) => (
                <g key={angle} transform={`rotate(${angle} 200 200)`}>
                    <rect x="193" y="34" width="14" height="166" rx="5" fill="url(#potcWheelWood)" stroke="#1d120a" strokeWidth="1.2" />
                    <rect x="197" y="40" width="4" height="150" fill="#d7ad72" opacity="0.16" />
                    <rect x="190" y="18" width="20" height="36" rx="8" fill="url(#potcWheelBrass)" stroke="#4e3720" strokeWidth="1.2" />
                    <circle cx="200" cy="19" r="4.5" fill="#ead39a" opacity="0.85" />
                </g>
            ))}

            <circle cx="200" cy="200" r="78" fill="#1a1009" stroke="url(#potcWheelBrass)" strokeWidth="9" />
            <circle cx="200" cy="200" r="58" fill="url(#potcWheelWood)" stroke="#3a2414" strokeWidth="2" />
            <circle cx="200" cy="200" r="30" fill="url(#potcWheelBrass)" stroke="#4e3720" strokeWidth="2" />
            <path d="M186 200h28M200 186v28" stroke="#3a2414" strokeWidth="2" opacity="0.6" />
            <circle cx="200" cy="200" r="9" fill="#24160d" />
            <circle cx="200" cy="200" r="3.5" fill="#ead39a" opacity="0.7" />
        </svg>
    );
}

function WheelSection() {
    const [rotation, setRotation] = useState(-45);
    const [dragging, setDragging] = useState(false);
    const dialRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<{ startAngle: number; startRotation: number } | null>(null);

    const bearing = norm360(Math.round(rotation / 15) * 15);
    const point = COMPASS_POINTS[Math.round(bearing / 22.5) % 16];

    const pointerAngle = (clientX: number, clientY: number) => {
        const el = dialRef.current;
        if (!el) {
            return 0;
        }
        const rect = el.getBoundingClientRect();
        const x = clientX - (rect.left + rect.width / 2);
        const y = clientY - (rect.top + rect.height / 2);
        return (Math.atan2(y, x) * 180) / Math.PI;
    };

    const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
            startAngle: pointerAngle(event.clientX, event.clientY),
            startRotation: rotation,
        };
        setDragging(true);
    };

    const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!dragRef.current) {
            return;
        }
        const delta =
            ((pointerAngle(event.clientX, event.clientY) -
                dragRef.current.startAngle +
                540) %
                360) -
            180;
        setRotation(dragRef.current.startRotation + delta);
    };

    const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!dragRef.current) {
            return;
        }
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
        dragRef.current = null;
        setDragging(false);
        setRotation((value) => Math.round(value / 15) * 15);
        playSfx("click");
    };

    const nudge = (delta: number) => {
        setRotation((value) => value + delta);
        playSfx("click");
    };

    const resetCourse = () => {
        setRotation(0);
        playSfx("click");
    };

    const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault();
            nudge(-15);
        } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault();
            nudge(15);
        } else if (event.key === "Home") {
            event.preventDefault();
            resetCourse();
        }
    };

    return (
        <section className={styles.wheelSection} id="potc-wheel" aria-labelledby="potc-wheel-title">
            <div className={styles.wheelCopy}>
                <span className={styles.eyebrow}>
                    <Compass size={14} /> Штурманская
                </span>
                <h2 className={styles.sectionTitle} id="potc-wheel-title">
                    Возьмите курс
                </h2>
                <p className={styles.sectionLead}>
                    Колесо «Жемчужины» тяжёлое, как сама судьба. Поверните его вручную
                    или отдайте приказ рулевому. Маршрут от этого не изменится,
                    но море любит тех, кто держится за штурвал.
                </p>

                <div className={styles.wheelReadout} aria-live="polite">
                    <span className={styles.microLabel}>Пеленг</span>
                    <strong>{String(bearing).padStart(3, "0")}°</strong>
                    <span>{point}</span>
                </div>

                <div className={styles.wheelButtons}>
                    <button type="button" className={styles.button} onClick={() => nudge(-15)}>
                        <ChevronLeft size={15} /> Лево руля
                    </button>
                    <button type="button" className={styles.button} data-variant="ghost" onClick={resetCourse}>
                        Прямо
                    </button>
                    <button type="button" className={styles.button} onClick={() => nudge(15)}>
                        Право руля <ChevronRight size={15} />
                    </button>
                </div>
                <p className={styles.hintLine}>
                    Тяните колесо мышью, пальцем или вращайте стрелками. Home возвращает на норд.
                </p>
            </div>

            <div className={styles.wheelStage}>
                <div
                    ref={dialRef}
                    className={styles.wheelDial}
                    data-dragging={dragging}
                    role="slider"
                    tabIndex={0}
                    aria-label="Штурвал"
                    aria-valuemin={0}
                    aria-valuemax={359}
                    aria-valuenow={bearing}
                    aria-valuetext={`${bearing} градусов, ${point}`}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onKeyDown={onKeyDown}
                >
                    <span className={styles.wheelRing} aria-hidden />
                    <div
                        className={styles.wheelTurn}
                        style={{ transform: `rotate(${rotation}deg)` }}
                    >
                        <WheelSvg />
                    </div>
                </div>
                <span className={styles.wheelCaption}>«Чёрная жемчужина» · штурвал</span>
            </div>
        </section>
    );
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
                fill="#0a0a07"
                stroke="rgba(176,138,82,.2)"
                strokeWidth="1.5"
            />
            <path d="M104 240h316l-22 30H130z" fill="#241f17" />
            <path d="M118 244h288" stroke="rgba(225,198,142,.32)" strokeWidth="2" />
            <path
                d="M258 58v182M188 100v140M330 112v128"
                stroke="#332a1d"
                strokeWidth="6"
                strokeLinecap="round"
            />
            <path
                d="M258 58v182M188 100v140M330 112v128"
                stroke="rgba(225,198,142,.16)"
                strokeWidth="1.2"
            />
            <path
                d="M258 60L118 242M258 60l178 182M188 104L108 240M330 116l82 124"
                fill="none"
                stroke="rgba(225,198,142,.14)"
                strokeWidth="1"
            />
            <path d="M232 70h56M162 110h56M304 122h56" stroke="rgba(225,198,142,.3)" strokeWidth="2" />
            <path d="M240 148h42M170 178h42M312 186h42" stroke="rgba(176,138,82,.34)" strokeWidth="1.6" />
            <path d="M258 64c34 18 54 42 54 76-20-8-38-14-54-14z" fill="#4a4231" stroke="rgba(225,198,142,.2)" strokeWidth="1.5" />
            <path d="M188 108c30 12 46 34 46 64-18-7-32-12-46-12z" fill="#4a4231" stroke="rgba(225,198,142,.2)" strokeWidth="1.5" />
            <path d="M330 120c-26 12-40 32-40 60 15-6 28-10 40-10z" fill="#4a4231" stroke="rgba(225,198,142,.2)" strokeWidth="1.5" />
            <path d="M258 62l46-28-10 28z" fill="#0a0a07" />
            <path d="M258 42h32l-8 6 8 6h-32z" fill="#7e3b32" />
            <circle cx="288" cy="252" r="2.6" fill="#e1c68e" opacity=".85" />
            <circle cx="330" cy="250" r="2.2" fill="#e1c68e" opacity=".7" />
            <circle cx="214" cy="252" r="2" fill="#e1c68e" opacity=".6" />
            <path
                d="M30 272c52-12 84 12 134 2s78 12 128 2 76 10 126 0 60 8 86 2"
                fill="none"
                stroke="rgba(176,138,82,.28)"
                strokeWidth="3"
            />
            <ellipse cx="285" cy="280" rx="120" ry="8" fill="rgba(225,198,142,.05)" />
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
                    style={{ background: `linear-gradient(140deg, ${activeCharacter.accent}, #171410)` }}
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
                            style={{ background: `linear-gradient(140deg, ${character.accent}, #171410)` }}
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
                title="Пять палуб этой истории"
                lead="Каждый корабль отвечает за свой акт: от «Жемчужины» до «Молчаливой Марии», которую видно только в отражении. «Месть Королевы Анны» — корабль Чёрной Бороды."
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

function Experience({ className }: { className?: string }) {
    const { state, dispatch, goldCurseActive, skeletonsVisible } = useGame();
    const [soundOn, setSoundOn] = useState(false);
    const [cursorMode, setCursorMode] = useState<CursorMode>("compass");
    const next = nextStep(state);
    const progress = progressCount(state);
    const percent = Math.round((progress / PROGRESS_TOTAL) * 100);

    useEffect(() => () => stopAllSound(), []);

    useEffect(() => {
        const saved = window.localStorage.getItem(CURSOR_KEY);
        if (saved === "compass" || saved === "cutlass") {
            setCursorMode(saved);
        }
    }, []);

    const chooseCursor = (mode: CursorMode) => {
        setCursorMode(mode);
        window.localStorage.setItem(CURSOR_KEY, mode);
        playSfx("click");
    };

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
            className={`${styles.page}${className ? ` ${className}` : ""}`}
            data-moon={state.moon}
            data-curse={goldCurseActive ? "active" : "off"}
            data-skeletons={skeletonsVisible}
            data-cursor={cursorMode}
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
                            обыграй Джонса в кости, прочти карту «Которую мужу не прочесть»,
                            сожги девять песо и сломай трезубец Посейдона.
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
                        <CursorSwitch value={cursorMode} onChange={chooseCursor} />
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
                <WheelSection />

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

export default function PiratesOfTheCaribbean({ className }: { className?: string }) {
    return (
        <PotcProvider>
            <Experience className={className} />
        </PotcProvider>
    );
}
