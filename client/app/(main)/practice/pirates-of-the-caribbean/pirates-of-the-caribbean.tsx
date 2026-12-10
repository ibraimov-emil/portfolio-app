"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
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
import type { MoonPhase } from "./data";
import {
    PROGRESS_TOTAL,
    PotcProvider,
    isActUnlocked,
    nextStep,
    progressCount,
    useGame,
} from "./state";
import { playSfx, setSoundEnabled, stopAllSound } from "./audio";
import { ActScene } from "./acts";
import { AztecSkullMedallion, CaribbeanChartMap, JollyRogerCrest } from "./skull-emblems";
import { usePotcT } from "./i18n";
import styles from "./pirates.module.css";

const EASE = [0.22, 1, 0.36, 1] as const;

const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    show: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.65, ease: EASE },
    },
};

const cardReveal = {
    hidden: { opacity: 0, y: 14 },
    show: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.5, ease: EASE },
    },
};

const stagger = {
    show: {
        transition: { staggerChildren: 0.08, delayChildren: 0.04 },
    },
};

const STARS = Array.from({ length: 40 }, (_, index) => {
    const x = (index * 73.71) % 100;
    const y = (index * 39.37) % 100;
    const size = 1 + ((index * 17) % 3) * 0.55;
    const delay = (index % 11) * 0.45;
    return { x, y, size, delay };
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
    const t = usePotcT();

    return (
        <div className={styles.sectionHead}>
            <span className={styles.eyebrow}>
                <Icon size={14} /> {t(kicker)}
            </span>
            <h2 className={styles.sectionTitle}>{t(title)}</h2>
            <p className={styles.sectionLead}>{t(lead)}</p>
        </div>
    );
}

function CrestDivider() {
    return (
        <div className={styles.crestDivider} aria-hidden>
            <span className={styles.crestLine} />
            <JollyRogerCrest size={26} />
            <span className={styles.crestLine} />
        </div>
    );
}

function scrollToId(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    const hud = document.querySelector("[data-potc-hud]");
    const offset = (hud?.getBoundingClientRect().height ?? 0) + 14;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: "smooth" });
}

/* -------------------------------------------------------------------------- */
/*  Magnetic CTA (MotionValue outside React render cycle)                     */
/* -------------------------------------------------------------------------- */

function MagneticCta({ onClick, label }: { onClick: () => void; label: string }) {
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const springX = useSpring(x, { stiffness: 180, damping: 18 });
    const springY = useSpring(y, { stiffness: 180, damping: 18 });

    const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
        x.set(dx);
        y.set(dy);
    };

    const onLeave = () => {
        x.set(0);
        y.set(0);
    };

    return (
        <motion.button
            type="button"
            className={styles.button}
            data-variant="primary"
            style={{ x: springX, y: springY }}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
            onClick={onClick}
        >
            <span>{label}</span>
            <span className={styles.buttonIcon}>
                <ChevronRight size={15} strokeWidth={1.75} />
            </span>
        </motion.button>
    );
}

/* -------------------------------------------------------------------------- */
/*  Cursor switch (compass / cutlasses)                                        */
/* -------------------------------------------------------------------------- */

type CursorMode = "compass" | "cutlass";

function CursorSwitch({ value, onChange }: { value: CursorMode; onChange: (mode: CursorMode) => void }) {
    const t = usePotcT();

    return (
        <div className={styles.cursorSwitch} role="group" aria-label={t("Форма курсора")}>
            <span className={styles.microLabel}>{t("Курсор")}</span>
            <button
                type="button"
                className={styles.cursorOption}
                data-active={value === "compass"}
                aria-pressed={value === "compass"}
                onClick={() => onChange("compass")}
            >
                <Compass size={13} /> {t("Компас")}
            </button>
            <button
                type="button"
                className={styles.cursorOption}
                data-active={value === "cutlass"}
                aria-pressed={value === "cutlass"}
                onClick={() => onChange("cutlass")}
            >
                <Sword size={13} /> {t("Сабли")}
            </button>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*  Helm Wheel                                                                */
/* -------------------------------------------------------------------------- */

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
                    <stop offset="0" stopColor="#7c522d" />
                    <stop offset="0.45" stopColor="#4c301b" />
                    <stop offset="0.82" stopColor="#28180e" />
                    <stop offset="1" stopColor="#140c07" />
                </radialGradient>
                <linearGradient id="potcWheelBrass" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#e6cf98" />
                    <stop offset="0.4" stopColor="#b28e4c" />
                    <stop offset="0.75" stopColor="#6c5024" />
                    <stop offset="1" stopColor="#dec388" />
                </linearGradient>
            </defs>

            <circle cx="200" cy="200" r="190" fill="none" stroke="url(#potcWheelBrass)" strokeWidth="6" opacity="0.85" />
            <circle cx="200" cy="200" r="174" fill="none" stroke="#1e130b" strokeWidth="13" />
            <circle cx="200" cy="200" r="154" fill="none" stroke="url(#potcWheelWood)" strokeWidth="18" />
            <circle cx="200" cy="200" r="154" fill="none" stroke="url(#potcWheelBrass)" strokeWidth="1.2" opacity="0.65" />

            {Array.from({ length: 8 }, (_, index) => index * 45).map((angle) => (
                <g key={angle} transform={`rotate(${angle} 200 200)`}>
                    <rect x="193" y="34" width="14" height="166" rx="3" fill="url(#potcWheelWood)" stroke="#1a1008" strokeWidth="1.2" />
                    <rect x="190" y="18" width="20" height="36" rx="5" fill="url(#potcWheelBrass)" stroke="#4a331c" strokeWidth="1.2" />
                    <circle cx="200" cy="19" r="4" fill="#ead39a" opacity="0.85" />
                </g>
            ))}

            <circle cx="200" cy="200" r="78" fill="#140d07" stroke="url(#potcWheelBrass)" strokeWidth="9" />
            <circle cx="200" cy="200" r="56" fill="url(#potcWheelWood)" stroke="#3a2414" strokeWidth="2" />
            <circle cx="200" cy="200" r="28" fill="url(#potcWheelBrass)" stroke="#4a331c" strokeWidth="2" />
            <circle cx="200" cy="200" r="8" fill="#1e120a" />
        </svg>
    );
}

function WheelSection() {
    const { state, dispatch } = useGame();
    const t = usePotcT();
    const [rotation, setRotation] = useState(-45);
    const [dragging, setDragging] = useState(false);
    const dialRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<{ startAngle: number; startRotation: number } | null>(null);

    const bearing = norm360(Math.round(rotation / 15) * 15);
    const point = COMPASS_POINTS[Math.round(bearing / 22.5) % 16];
    const greenFlashHit = bearing === 180;

    useEffect(() => {
        if (greenFlashHit && !state.easterEggs.includes("green-flash")) {
            dispatch({ type: "discover-egg", id: "green-flash" });
            playSfx("thunder");
        }
    }, [greenFlashHit, state.easterEggs, dispatch]);

    const pointerAngle = (clientX: number, clientY: number) => {
        const el = dialRef.current;
        if (!el) return 0;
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
        if (!dragRef.current) return;
        const delta =
            ((pointerAngle(event.clientX, event.clientY) -
                dragRef.current.startAngle +
                540) %
                360) -
            180;
        setRotation(dragRef.current.startRotation + delta);
    };

    const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!dragRef.current) return;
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
                    <Compass size={14} /> {t("Штурманская")}
                </span>
                <h2 className={styles.sectionTitle} id="potc-wheel-title">
                    {t("Штурвал «Жемчужины»")}
                </h2>
                <p className={styles.sectionLead}>
                    {t("Старый дуб и морская соль. Разверни курс на закат и поймай точный южный пеленг — говорят, на 180° мир переворачивается килем вверх.")}
                </p>

                <div className={styles.wheelReadout} aria-live="polite">
                    <span className={styles.microLabel}>{t("Пеленг")}</span>
                    <strong>{String(bearing).padStart(3, "0")}°</strong>
                    <span>{t(point)}</span>
                </div>

                {greenFlashHit ? (
                    <p className={styles.easterNote}>
                        <Sparkles size={14} /> {t("180° — Вниз значит вверх. Зелёная вспышка на краю света открыта.")}
                    </p>
                ) : null}

                <div className={styles.wheelButtons}>
                    <button type="button" className={styles.button} onClick={() => nudge(-15)}>
                        <ChevronLeft size={15} /> {t("Лево руля")}
                    </button>
                    <button type="button" className={styles.button} data-variant="ghost" onClick={resetCourse}>
                        {t("Норд (0°)")}
                    </button>
                    <button type="button" className={styles.button} onClick={() => nudge(15)}>
                        {t("Право руля")} <ChevronRight size={15} />
                    </button>
                </div>
                <p className={styles.hintLine}>
                    {t("Вращай штурвал мышью, пальцем или клавишами ←/→ (Home возвращает на норд).")}
                </p>
            </div>

            <div className={styles.wheelStage}>
                <div
                    ref={dialRef}
                    className={styles.wheelDial}
                    data-dragging={dragging}
                    role="slider"
                    tabIndex={0}
                    aria-label={t("Штурвал")}
                    aria-valuemin={0}
                    aria-valuemax={359}
                    aria-valuenow={bearing}
                    aria-valuetext={t("{bearing} градусов, {point}", { bearing, point: t(point) })}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onKeyDown={onKeyDown}
                >
                    <span className={styles.wheelRing} aria-hidden>
                        <svg viewBox="0 0 320 320" className={styles.wheelRingSvg}>
                            {Array.from({ length: 24 }, (_, i) => i * 15).map((deg) => (
                                <line
                                    key={deg}
                                    x1="160"
                                    y1={deg % 45 === 0 ? "4" : "8"}
                                    x2="160"
                                    y2={deg % 45 === 0 ? "16" : "13"}
                                    stroke={deg === 180 ? "#cf463f" : "rgba(222,199,148,0.45)"}
                                    strokeWidth={deg % 45 === 0 ? "1.8" : "1"}
                                    transform={`rotate(${deg} 160 160)`}
                                />
                            ))}
                        </svg>
                    </span>
                    <div className={styles.wheelTurn} style={{ transform: `rotate(${rotation}deg)` }}>
                        <WheelSvg />
                    </div>
                </div>
                <span className={styles.wheelCaption}>{t("«Чёрная жемчужина» · штурвал")}</span>
            </div>
        </section>
    );
}

/* -------------------------------------------------------------------------- */
/*  Hero Diorama (Aztec Skull Medallion + Cutlasses + Moonlit Galleon)        */
/* -------------------------------------------------------------------------- */

function HeroMoon({ moon }: { moon: MoonPhase }) {
    return (
        <span className={styles.heroMoon} data-phase={moon} aria-hidden>
            <span className={styles.heroMoonCraters} />
            <span className={styles.heroMoonShadow} style={{ left: MOON_SHIFT[moon] }} />
        </span>
    );
}

function HeroGalleonBackdrop() {
    return (
        <svg viewBox="0 0 520 260" className={styles.heroGalleonBg} aria-hidden>
            <path
                d="M60 198c54 24 126 34 202 34 80 0 144-10 196-34l-20 26c-46 18-112 26-176 26-60 0-122-8-168-26z"
                fill="rgba(12, 16, 18, 0.92)"
                stroke="rgba(222, 199, 148, 0.38)"
                strokeWidth="1.2"
            />
            <path d="M258 26v172M184 68v130M332 78v120" stroke="rgba(222, 199, 148, 0.32)" strokeWidth="4" />
            <path d="M258 34c38 18 58 46 58 84-16-8-34-14-58-14z" fill="rgba(22, 27, 30, 0.85)" stroke="rgba(222, 199, 148, 0.36)" />
            <path d="M184 74c30 14 46 36 46 68-14-6-28-11-46-11z" fill="rgba(22, 27, 30, 0.85)" stroke="rgba(222, 199, 148, 0.34)" />
            <path d="M332 84c-26 14-40 34-40 64 12-5 24-9 40-9z" fill="rgba(22, 27, 30, 0.85)" stroke="rgba(222, 199, 148, 0.34)" />
            <path d="M96 120c22 10 34 26 34 50-10-4-20-8-34-8z" fill="rgba(22, 27, 30, 0.8)" stroke="rgba(222, 199, 148, 0.26)" />
            <path d="M420 128c-20 10-31 25-31 47 9-4 18-7 31-7z" fill="rgba(22, 27, 30, 0.8)" stroke="rgba(222, 199, 148, 0.26)" />
            <path d="M96 118v76M420 126v68" stroke="rgba(222, 199, 148, 0.24)" strokeWidth="3.4" />
        </svg>
    );
}

function HeroScene({ moon, cursed }: { moon: MoonPhase; cursed: boolean }) {
    const { content } = useGame();
    const t = usePotcT();
    const phase = content.moons.find((item) => item.id === moon);
    const [glowPos, setGlowPos] = useState({ x: 68, y: 24 });

    const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        setGlowPos({ x: 50 + (x - 50) * 0.35, y: 20 + (y - 50) * 0.25 });
    };

    return (
        <div
            className={styles.heroScene}
            data-cursed={cursed}
            onPointerMove={onPointerMove}
            onPointerLeave={() => setGlowPos({ x: 68, y: 24 })}
        >
            <div className={styles.heroStars} aria-hidden>
                {STARS.slice(0, 28).map((star, index) => (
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
            <div
                className={styles.heroGlow}
                style={{
                    background: `radial-gradient(circle at ${glowPos.x}% ${glowPos.y}%, ${
                        moon === "eclipse"
                            ? "rgba(158, 36, 32, 0.28)"
                            : cursed
                              ? "rgba(76, 136, 112, 0.22)"
                              : "rgba(197, 160, 89, 0.18)"
                    }, transparent 58%)`,
                }}
                aria-hidden
            />

            {cursed ? (
                <div className={styles.blackSpot} title={t("Чёрная метка активна")} aria-hidden>
                    <span>{t("Чёрная метка")}</span>
                </div>
            ) : null}

            <div className={styles.heroLightBeam} aria-hidden />
            <HeroGalleonBackdrop />

            {/* Centerpiece Aztec Skull Medallion & Crossed Cutlasses */}
            <div className={styles.heroMedallionWrap} aria-hidden>
                <AztecSkullMedallion cursed={cursed} className={styles.heroMedallionSvg} />
            </div>

            <span className={styles.heroSea} aria-hidden />
            <span className={styles.heroSea2} aria-hidden />

            <div className={styles.heroCaption}>
                <span>
                    <Moon size={13} /> {phase?.name}
                </span>
                <span data-tone={cursed ? "danger" : "good"}>
                    <Skull size={13} /> {cursed ? t("Проклятие активно") : t("Проклятие снято")}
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
    const { state, dispatch, goldCurseActive, content } = useGame();
    const t = usePotcT();
    const next = nextStep(state);

    return (
        <div className={styles.hud} data-potc-hud>
            <div className={styles.hudInner}>
                <div className={styles.hudBrand}>
                    <span className={styles.hudMark} aria-hidden>
                        <JollyRogerCrest size={24} />
                    </span>
                    <div className={styles.hudHint}>
                        <span>{t("Компас Джека")}</span>
                        <strong>{t(next.hint, { found: state.pezo.length })}</strong>
                    </div>
                    <button
                        type="button"
                        className={styles.hudGo}
                        onClick={() => onGo(next.act)}
                        title={t("Перейти к следующему шагу")}
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>

                <div className={styles.hudStats}>
                    <div className={styles.moonSwitch} role="group" aria-label={t("Фаза луны")}>
                        {content.moons.map((moon) => {
                            const active = state.moon === moon.id;
                            return (
                                <button
                                    key={moon.id}
                                    type="button"
                                    data-active={active}
                                    aria-pressed={active}
                                    title={moon.name}
                                    onClick={() => {
                                        dispatch({ type: "set-moon", moon: moon.id });
                                        playSfx(moon.id === "full" || moon.id === "eclipse" ? "curse" : "click");
                                    }}
                                >
                                    {active ? (
                                        <motion.span
                                            layoutId="potc-moon-pill"
                                            className={styles.moonPill}
                                            transition={{ type: "spring", stiffness: 220, damping: 24 }}
                                            aria-hidden
                                        />
                                    ) : null}
                                    <Moon size={13} />
                                    <span>{moon.short}</span>
                                </button>
                            );
                        })}
                    </div>

                    <span className={styles.hudStat} data-tone={state.pezo.length >= content.pezo.length ? "good" : "calm"}>
                        <Coins size={13} />
                        {state.pezo.length}/9
                    </span>
                    <span className={styles.hudStat} data-tone={goldCurseActive ? "danger" : "good"}>
                        <Skull size={13} />
                        {goldCurseActive ? t("Метка") : t("Чист")}
                    </span>
                    <span
                        className={styles.hudStat}
                        data-stat="trident"
                        data-tone={state.tridentBroken ? "good" : state.tridentOwned ? "danger" : "calm"}
                    >
                        <Waves size={13} />
                        {state.tridentOwned ? (state.tridentBroken ? t("Сломан") : t("Цел")) : t("Нет")}
                    </span>

                    <button
                        type="button"
                        className={styles.iconButton}
                        onClick={onToggleSound}
                        aria-pressed={soundOn}
                        aria-label={soundOn ? t("Выключить звук") : t("Включить звук")}
                        title={soundOn ? t("Выключить звук") : t("Включить звук")}
                    >
                        {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
                    </button>
                    <button
                        type="button"
                        className={styles.iconButton}
                        onClick={onReset}
                        aria-label={t("Сбросить прогресс")}
                        title={t("Сбросить прогресс")}
                    >
                        <RotateCcw size={15} />
                    </button>
                </div>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*  Route Map (Caribbean Sea Chart)                                           */
/* -------------------------------------------------------------------------- */

function RouteMap({ onGo }: { onGo: (act: number) => void }) {
    const { state } = useGame();

    return (
        <section className={styles.section} id="potc-route">
            <SectionHead
                kicker="Морская карта"
                title="Карта проклятых вод"
                lead="От Исла де Муэрта и тайника Дэйви Джонса до Сингапура и Дьявольского треугольника. Выбирай открытые острова прямо на карте."
                icon={MapIcon}
            />
            <CaribbeanChartMap state={state} onGo={onGo} />
        </section>
    );
}

/* -------------------------------------------------------------------------- */
/*  Crew                                                                      */
/* -------------------------------------------------------------------------- */

function CrewSection() {
    const { state, dispatch, activeCharacter, content } = useGame();
    const t = usePotcT();

    return (
        <section className={styles.section} id="potc-crew">
            <SectionHead
                kicker="Экипаж"
                title="Кто стоит на палубе"
                lead="Спутник меняет исход сцен: женщина читает звёздную карту Сяо Фэна, Барбосса подсматривает кости Джонса, Карина ломает трезубец."
                icon={Star}
            />

            <div className={styles.activeCast}>
                <span
                    className={styles.avatar}
                    style={{ background: `linear-gradient(140deg, ${activeCharacter.accent}, #12100d)` }}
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
                        <MapIcon size={13} /> {t("Читает карту")}
                    </span>
                ) : null}
            </div>

            <div className={styles.castRail} role="list" aria-label={t("Все персонажи")}>
                {content.characters.map((character) => {
                    const active = state.characterId === character.id;
                    return (
                        <button
                            key={character.id}
                            type="button"
                            role="listitem"
                            className={styles.castCard}
                            data-active={active}
                            onClick={() => {
                                dispatch({ type: "set-character", id: character.id });
                                playSfx("click");
                            }}
                        >
                            {active ? (
                                <motion.span
                                    layoutId="potc-crew-active"
                                    className={styles.castActiveRing}
                                    transition={{ type: "spring", stiffness: 200, damping: 24 }}
                                    aria-hidden
                                />
                            ) : null}
                            <span
                                className={styles.castAvatar}
                                style={{ background: `linear-gradient(140deg, ${character.accent}, #12100d)` }}
                                aria-hidden
                            >
                                {initials(character.name)}
                            </span>
                            <span className={styles.castName}>{character.short}</span>
                            <span className={styles.castRole}>{character.film}</span>
                            {character.female ? (
                                <span className={styles.castFemale}>{t("читает карту")}</span>
                            ) : null}
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

/* -------------------------------------------------------------------------- */
/*  Treasury, Artifacts, Easter Eggs & Ships                                  */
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
    const { state, dispatch, content } = useGame();
    const t = usePotcT();
    const progress = progressCount(state);
    const percent = Math.round((progress / PROGRESS_TOTAL) * 100);

    return (
        <section className={styles.section} id="potc-treasury">
            <SectionHead
                kicker="Сокровищница и журнал"
                title="Добыча, долг и тайны"
                lead="Восемь реликвий пяти морей, счётчик лет рабства на «Летучем голландце» и пять скрытых тайн."
                icon={Trophy}
            />

            <div className={styles.progressPanel}>
                <div className={styles.progressTop}>
                    <span>
                        <Compass size={14} /> {t("Маршрут: {done} из {total}", { done: progress, total: PROGRESS_TOTAL })}
                    </span>
                    <strong>{percent}%</strong>
                </div>
                <span className={styles.progressTrack} aria-hidden>
                    <motion.i
                        initial={false}
                        animate={{ width: `${percent}%` }}
                        transition={{ duration: 0.6, ease: EASE }}
                    />
                </span>
                <div className={styles.journalRow}>
                    <span>
                        <Trophy size={14} /> {t("Мили:")} <strong>{state.miles}</strong>
                    </span>
                    <span>
                        <Skull size={14} /> {t("Долг Джонсу:")} <strong>{t("{years} лет", { years: state.debtYears })}</strong>
                    </span>
                    <span>
                        <Sparkles size={14} /> {t("Пасхалки:")} <strong>{state.easterEggs.length}/{content.eggs.length}</strong>
                    </span>
                    <button
                        type="button"
                        className={styles.textButton}
                        onClick={() => {
                            if (window.confirm(t("Сбросить весь маршрут, песо, тайны и проклятия?"))) {
                                dispatch({ type: "reset" });
                                playSfx("curse");
                            }
                        }}
                    >
                        {t("Начать заново")}
                    </button>
                </div>
            </div>

            <motion.div
                className={styles.artifactGrid}
                variants={stagger}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.12 }}
            >
                {content.artifacts.map((artifact) => {
                    const owned = artifactOwned(artifact.id, state);
                    const Icon = ARTIFACT_ICONS[artifact.icon] ?? Star;
                    return (
                        <motion.article
                            key={artifact.id}
                            className={styles.artifact}
                            data-owned={owned}
                            variants={cardReveal}
                        >
                            <span className={styles.artifactIcon} aria-hidden>
                                <Icon size={18} />
                            </span>
                            <div>
                                <span className={styles.microLabel}>{t("Акт {act}", { act: artifact.act })}</span>
                                <strong>{artifact.name}</strong>
                                <p>{artifact.description}</p>
                            </div>
                            <span className={styles.artifactState}>
                                {owned ? (
                                    <>
                                        <Check size={12} /> {t("Получено")}
                                    </>
                                ) : (
                                    <>
                                        <Lock size={12} /> {t("Закрыто")}
                                    </>
                                )}
                            </span>
                        </motion.article>
                    );
                })}
            </motion.div>

            <div className={styles.achievements}>
                <h3 className={styles.blockTitle}>{t("Судовой журнал")}</h3>
                <div className={styles.achievementList}>
                    {state.achievements.length ? (
                        state.achievements.map((achievement) => (
                            <span key={achievement} className={styles.achievement}>
                                <Check size={13} /> {t(achievement)}
                            </span>
                        ))
                    ) : (
                        <span className={styles.hintLine}>
                            {t("Записей пока нет. Сложи три кольца медальона и верни дублон в сундук.")}
                        </span>
                    )}
                </div>
            </div>

            <div className={styles.achievements}>
                <h3 className={styles.blockTitle}>{t("Скрытые пасхалки ({found}/{total})", { found: state.easterEggs.length, total: content.eggs.length })}</h3>
                <div className={styles.eggGrid}>
                    {content.eggs.map((egg) => {
                        const found = state.easterEggs.includes(egg.id);
                        return (
                            <article key={egg.id} className={styles.eggCard} data-found={found}>
                                <span className={styles.microLabel}>
                                    {found ? t("Тайна раскрыта") : t("Зашифровано")}
                                </span>
                                <strong>{found ? egg.title : t("Неразгаданная метка")}</strong>
                                <p>{found ? egg.lore : egg.hint}</p>
                            </article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

function ShipsSection() {
    const { state, dispatch, content } = useGame();
    const t = usePotcT();
    const [bottleNote, setBottleNote] = useState("");

    return (
        <section className={styles.section} id="potc-ships">
            <SectionHead
                kicker="Флот"
                title="Пять кораблей пяти морей"
                lead="От обугленной «Чёрной жемчужины» и «Мести королевы Анны» Эдварда Тича до призрачной «Безмолвной Марии»."
                icon={Ship}
            />
            {bottleNote ? (
                <p className={styles.easterNote}>
                    <Sparkles size={14} /> {bottleNote}
                </p>
            ) : null}
            <motion.div
                className={styles.shipGrid}
                variants={stagger}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.15 }}
            >
                {content.ships.map((ship) => {
                    const isQueenAnne = ship.id === "queen-anne";
                    return (
                        <motion.article
                            key={ship.id}
                            className={styles.shipCard}
                            variants={cardReveal}
                            onClick={() => {
                                if (isQueenAnne && state.characterId === "blackbeard") {
                                    dispatch({ type: "discover-egg", id: "bottles" });
                                    setBottleNote(
                                        t("Чёрная Борода отпирает шкаф в каюте «Мести королевы Анны»: десятки захваченных фрегатов запечатаны в стеклянных бутылках.")
                                    );
                                    playSfx("curse");
                                } else if (isQueenAnne) {
                                    setBottleNote(
                                        t("Каюта «Мести королевы Анны» заперта. Позови на палубу Чёрную Бороду.")
                                    );
                                    playSfx("click");
                                }
                            }}
                            style={isQueenAnne ? { cursor: "pointer" } : undefined}
                        >
                            <span className={styles.shipIcon} aria-hidden>
                                <Ship size={18} />
                            </span>
                            <div>
                                <strong>{ship.name}</strong>
                                <span className={styles.microLabel}>{t("Часть {film}", { film: ship.film })}</span>
                                <p>{ship.note}</p>
                            </div>
                        </motion.article>
                    );
                })}
            </motion.div>
        </section>
    );
}

/* -------------------------------------------------------------------------- */
/*  Experience                                                                */
/* -------------------------------------------------------------------------- */

function Experience({ className }: { className?: string }) {
    const { state, dispatch, goldCurseActive, skeletonsVisible, content } = useGame();
    const t = usePotcT();
    const [soundOn, setSoundOn] = useState(false);
    const [cursor, setCursor] = useState<CursorMode>("compass");
    const next = nextStep(state);
    const progress = progressCount(state);
    const percent = Math.round((progress / PROGRESS_TOTAL) * 100);

    useEffect(() => () => stopAllSound(), []);

    useEffect(() => {
        try {
            if (window.localStorage.getItem("potc:cursor:v1") === "cutlass") {
                setCursor("cutlass");
            }
        } catch {
            /* localStorage may be unavailable */
        }
    }, []);

    const changeCursor = (mode: CursorMode) => {
        setCursor(mode);
        try {
            window.localStorage.setItem("potc:cursor:v1", mode);
        } catch {
            /* ignore */
        }
    };

    const goAct = (act: number) => {
        if (!isActUnlocked(state, act)) return;
        dispatch({ type: "set-act", act });
        playSfx("click");
        window.setTimeout(() => scrollToId("potc-stage"), 40);
    };

    const toggleSound = () => {
        const value = !soundOn;
        setSoundOn(value);
        setSoundEnabled(value);
        if (value) playSfx("click");
    };

    const reset = () => {
        if (!window.confirm(t("Сбросить весь маршрут: дублон, песо, долг и проклятия?"))) return;
        dispatch({ type: "reset" });
        playSfx("curse");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const reduceMotion = useReducedMotion();
    const motionProps = reduceMotion
        ? {}
        : { initial: "hidden" as const, whileInView: "show" as const, viewport: { once: true, amount: 0.14 } };

    return (
        <MotionConfig reducedMotion="user">
            <div
                className={`${styles.page}${className ? ` ${className}` : ""}`}
                data-moon={state.moon}
                data-curse={goldCurseActive ? "active" : "off"}
                data-skeletons={skeletonsVisible}
                data-cursor={cursor}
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
                </div>
                <div className={styles.grain} aria-hidden />

                <header className={styles.hero}>
                    <motion.div
                        className={styles.heroInner}
                        variants={stagger}
                        initial={reduceMotion ? false : "hidden"}
                        animate="show"
                    >
                        <motion.div className={styles.heroCopy} variants={fadeUp}>
                            <span className={styles.heroKicker}>
                                <Skull size={14} strokeWidth={1.6} /> {t("Хроника пяти фильмов · Карибское море")}
                            </span>
                            <h1 className={styles.heroTitle}>
                                {t("Проклятие")}
                                <span>{t("пяти морей")}</span>
                            </h1>
                            <p className={styles.heroLead}>
                                {t("Сложи ацтекскую печать и омой золото кровью, обыграй Дэйви Джонса в кости лжеца, выбей Меч Тритона у Чёрной Бороды, сведи вращающиеся кольца запретной карты и проведи корабль сквозь отражение «Безмолвной Марии».")}
                            </p>
                            <div className={styles.heroFacts}>
                                <span><MapIcon size={14} /> {t("Карта Карибского моря")}</span>
                                <span><Coins size={14} /> {t("9 песо Братства")}</span>
                                <span><Skull size={14} /> {t("Луна и скелеты")}</span>
                                <span><Sword size={14} /> {t("Меч Тритона")}</span>
                            </div>
                            <div className={styles.heroActions}>
                                <MagneticCta label={t("Поднять паруса")} onClick={() => goAct(1)} />
                                <button
                                    type="button"
                                    className={styles.button}
                                    data-variant="ghost"
                                    onClick={() => goAct(next.act)}
                                >
                                    {t("К акту {act}", { act: next.act })}
                                </button>
                            </div>
                            <div className={styles.heroProgress}>
                                <span>{t("Пройдено {done} из {total}", { done: progress, total: PROGRESS_TOTAL })}</span>
                                <span className={styles.progressTrack} aria-hidden>
                                    <motion.i
                                        initial={false}
                                        animate={{ width: `${percent}%` }}
                                        transition={{ duration: 0.6, ease: EASE }}
                                    />
                                </span>
                            </div>
                            <CursorSwitch value={cursor} onChange={changeCursor} />
                        </motion.div>

                        <motion.div variants={fadeUp}>
                            <HeroScene moon={state.moon} cursed={goldCurseActive} />
                        </motion.div>
                    </motion.div>
                </header>

                <Hud
                    soundOn={soundOn}
                    onToggleSound={toggleSound}
                    onReset={reset}
                    onGo={goAct}
                />

                <main className={styles.shell}>
                    <motion.div {...motionProps} variants={fadeUp}>
                        <RouteMap onGo={goAct} />
                    </motion.div>
                    <CrestDivider />
                    <motion.div {...motionProps} variants={fadeUp}>
                        <WheelSection />
                    </motion.div>

                    <motion.section className={styles.stage} id="potc-stage" {...motionProps} variants={fadeUp}>
                        <div className={styles.stageTop}>
                            <span className={styles.eyebrow}>
                                <Anchor size={14} /> {t("Испытание · акт {roman}", { roman: content.acts[state.activeAct - 1]?.roman })}
                            </span>
                            <span className={styles.stageHint}>{t(next.hint, { found: state.pezo.length })}</span>
                        </div>
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                                key={state.activeAct}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.34, ease: EASE }}
                            >
                                <ActScene act={state.activeAct} />
                            </motion.div>
                        </AnimatePresence>
                    </motion.section>

                    <CrestDivider />
                    <motion.div {...motionProps} variants={fadeUp}>
                        <CrewSection />
                    </motion.div>
                    <CrestDivider />
                    <motion.div {...motionProps} variants={fadeUp}>
                        <TreasurySection />
                    </motion.div>
                    <CrestDivider />
                    <motion.div {...motionProps} variants={fadeUp}>
                        <ShipsSection />
                    </motion.div>
                </main>

                <footer className={styles.footer}>
                    <div className={styles.footerInner}>
                        <div>
                            <strong>{t("Проклятие пяти морей")}</strong>
                            <p>
                                {t("Интерактивная пиратская хроника по мотивам «Пиратов Карибского моря». Оригинальные векторные гравюры, карта Карибского моря и алгоритмическое течение бездны.")}
                            </p>
                        </div>
                        <div className={styles.footerLinks}>
                            <Link href="/practice/hp-story-book">
                                {t("Хогвартс: книга приключений")}
                            </Link>
                            <Link href="/practice/marketplace">
                                {t("Маркетплейс")}
                            </Link>
                            <Link href="/labs">
                                {t("Все лаборатории")}
                            </Link>
                        </div>
                    </div>
                </footer>
            </div>
        </MotionConfig>
    );
}

export default function PiratesOfTheCaribbean({ className }: { className?: string }) {
    return (
        <PotcProvider>
            <Experience className={className} />
        </PotcProvider>
    );
}
