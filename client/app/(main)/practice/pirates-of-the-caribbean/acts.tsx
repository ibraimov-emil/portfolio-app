"use client";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
} from "react";
import {
    Anchor,
    Check,
    Coins,
    Compass,
    Eye,
    Flame,
    Heart,
    KeyRound,
    Lock,
    Map as MapIcon,
    Moon,
    RotateCcw,
    RotateCw,
    Shield,
    Skull,
    Sparkles,
    Sword,
    Waves,
} from "lucide-react";
import {
    MERMAID_TRUST_GOAL,
} from "./data";
import { usePotcT } from "./i18n";
import { playSfx } from "./audio";
import { AztecSkullMedallion } from "./skull-emblems";
import { useGame } from "./state";
import styles from "./pirates.module.css";

/* -------------------------------------------------------------------------- */
/*  Shared scene building blocks                                              */
/* -------------------------------------------------------------------------- */

function SceneShell({
    act,
    art,
    children,
}: {
    act: number;
    art: ReactNode;
    children: ReactNode;
}) {
    const { content } = useGame();
    const t = usePotcT();
    const meta = content.acts.find((item) => item.id === act);

    if (!meta) {
        return null;
    }

    return (
        <article className={styles.scene} data-act={act}>
            <header className={styles.sceneHead}>
                <div>
                    <span className={styles.sceneKicker}>
                        {t("Акт {roman} · {film}", { roman: meta.roman, film: meta.film })}
                    </span>
                    <h2 className={styles.sceneTitle}>{meta.title}</h2>
                    <p className={styles.sceneLead}>{meta.tagline}</p>
                </div>
                <span className={styles.sceneSeal} aria-hidden>
                    {meta.roman}
                </span>
            </header>

            <div className={styles.sceneGrid}>
                <div className={styles.sceneArt}>{art}</div>
                <div className={styles.sceneBody}>{children}</div>
            </div>
        </article>
    );
}

function PezoRow({ act }: { act: number }) {
    const { state, dispatch, content } = useGame();
    const t = usePotcT();
    const items = content.pezo.filter((pezo) => pezo.act === act);

    if (!items.length) {
        return null;
    }

    return (
        <div className={styles.pezoRow}>
            <span className={styles.pezoTitle}>
                <Coins size={14} /> {t("Песо этого акта")}
            </span>
            <div className={styles.pezoList}>
                {items.map((pezo) => {
                    const found = state.pezo.includes(pezo.id);
                    return (
                        <button
                            key={pezo.id}
                            type="button"
                            className={styles.pezoBtn}
                            data-found={found}
                            disabled={found}
                            title={pezo.hint}
                            onClick={() => {
                                dispatch({ type: "collect-pezo", id: pezo.id });
                                playSfx("coin");
                            }}
                        >
                            <span className={styles.pezoCoin} aria-hidden>
                                {pezo.numeral}
                            </span>
                            <span>{found ? pezo.lord : pezo.hint}</span>
                            {found ? <Check size={14} aria-hidden /> : null}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function HoldButton({
    label,
    holdLabel,
    onComplete,
    duration = 1600,
    disabled = false,
    tone = "gold",
}: {
    label: string;
    holdLabel: string;
    onComplete: () => void;
    duration?: number;
    disabled?: boolean;
    tone?: "gold" | "danger" | "sea";
}) {
    const [progress, setProgress] = useState(0);
    const timer = useRef<number | null>(null);
    const started = useRef(0);
    const t = usePotcT();

    useEffect(
        () => () => {
            if (timer.current) {
                window.clearInterval(timer.current);
            }
        },
        []
    );

    const stop = () => {
        if (timer.current) {
            window.clearInterval(timer.current);
            timer.current = null;
        }
        started.current = 0;
        setProgress(0);
    };

    const start = () => {
        if (disabled || timer.current) {
            return;
        }
        started.current = Date.now();
        setProgress(0.01);
        timer.current = window.setInterval(() => {
            const value = Math.min(1, (Date.now() - started.current) / duration);
            setProgress(value);
            if (value >= 1) {
                if (timer.current) {
                    window.clearInterval(timer.current);
                    timer.current = null;
                }
                setProgress(0);
                onComplete();
            }
        }, 50);
    };

    return (
        <button
            type="button"
            className={styles.holdButton}
            data-tone={tone}
            disabled={disabled}
            onPointerDown={start}
            onPointerUp={stop}
            onPointerLeave={stop}
            onPointerCancel={stop}
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    start();
                }
            }}
            onKeyUp={stop}
        >
            <span
                className={styles.holdFill}
                style={{ transform: `scaleX(${progress})` }}
                aria-hidden
            />
            <span className={styles.holdLabel}>
                {progress > 0 ? t(holdLabel) : t(label)}
            </span>
        </button>
    );
}

function MinusMoon() {
    const { state, dispatch, content } = useGame();
    const t = usePotcT();

    return (
        <div className={styles.miniMoon} role="group" aria-label={t("Фаза луны")}>
            {content.moons.map((moon) => (
                <button
                    key={moon.id}
                    type="button"
                    className={styles.miniMoonBtn}
                    data-active={state.moon === moon.id}
                    aria-pressed={state.moon === moon.id}
                    onClick={() => {
                        dispatch({ type: "set-moon", moon: moon.id });
                        playSfx(moon.id === "full" || moon.id === "eclipse" ? "curse" : "click");
                    }}
                >
                    <Moon size={14} />
                    {moon.short}
                </button>
            ))}
        </div>
    );
}

function RewardCard({
    tone = "gold",
    icon,
    title,
    note,
    children,
}: {
    tone?: "gold" | "good" | "danger";
    icon: ReactNode;
    title: string;
    note: string;
    children?: ReactNode;
}) {
    const t = usePotcT();

    return (
        <div className={styles.rewardCard} data-tone={tone}>
            <span className={styles.rewardIcon} aria-hidden>
                {icon}
            </span>
            <div className={styles.rewardText}>
                <strong>{t(title)}</strong>
                <span>{t(note)}</span>
            </div>
            {children}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*  Act I: Cursed Aztec Skull Medallion Cipher, Blood Oath & Skeletons        */
/* -------------------------------------------------------------------------- */

function LiveFigure() {
    return (
        <svg viewBox="0 0 64 104" aria-hidden className={styles.figureSvg}>
            <ellipse cx="32" cy="98" rx="18" ry="3" fill="rgba(0,0,0,.55)" />
            <path d="M18 96 22 44c1-8 5-12 10-12s9 4 10 12l4 52z" fill="currentColor" opacity=".88" />
            <path d="M21 31c0-9 5-15 11-15s11 6 11 15c0 4-2 8-4 10H25c-2-2-4-6-4-10z" fill="currentColor" />
            <path d="M14 23h36l-6-7H20z" fill="#0d0d0f" stroke="rgba(197,160,89,.4)" strokeWidth="1" />
            <path d="M20 52h24l-2 10H22z" fill="rgba(0,0,0,.4)" />
        </svg>
    );
}

function BoneFigure() {
    return (
        <svg viewBox="0 0 64 104" aria-hidden className={styles.figureSvg}>
            <ellipse cx="32" cy="98" rx="18" ry="3" fill="rgba(0,0,0,.65)" />
            <path
                d="M23 24c0-7 4-11 9-11s9 4 9 11c0 4-2 7-3 9v5H26v-5c-1-2-3-5-3-9z"
                fill="var(--potc-bone)"
            />
            <path d="M26 24l4 1-1 4-4-1zM38 24l-4 1 1 4 4-1z" fill="#0d0b09" />
            <path d="M31 29h2l-1 4z" fill="#0d0b09" />
            <path d="M27 35h10M29 33v4M32 33v4M35 33v4" stroke="#0d0b09" strokeWidth="1.2" />
            <path d="M32 38v32" stroke="var(--potc-bone)" strokeWidth="2.4" />
            <path
                d="M21 44c4-2 18-2 22 0M22 50c4-2 16-2 20 0M24 56c3-1.5 13-1.5 16 0M26 62c2-1 10-1 12 0"
                fill="none"
                stroke="var(--potc-bone)"
                strokeWidth="2"
                strokeLinecap="round"
            />
            <path d="M25 69h14l-3 6h-8z" fill="var(--potc-bone)" opacity=".9" />
            <path
                d="M27 74 22 96M37 74l5 22M21 44l-6 20 3 12M43 44l6 20-3 12"
                fill="none"
                stroke="var(--potc-bone)"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
        </svg>
    );
}

function normAngle360(deg: number) {
    return ((deg % 360) + 360) % 360;
}

function ActOne() {
    const { state, dispatch, goldCurseActive, skeletonsVisible, content } = useGame();
    const t = usePotcT();
    const [message, setMessage] = useState("");
    // 3-ring Aztec Medallion lock: align all three red notches to 0° (12 o'clock).
    const [rings, setRings] = useState<[number, number, number]>([135, 225, 90]);
    const [cipherSolved, setCipherSolved] = useState(state.coinReturned);

    const moon = content.moons.find((item) => item.id === state.moon);
    const allZero =
        normAngle360(rings[0]) === 0 &&
        normAngle360(rings[1]) === 0 &&
        normAngle360(rings[2]) === 0;

    useEffect(() => {
        if (state.coinReturned) {
            setRings([0, 0, 0]);
            setCipherSolved(true);
        }
    }, [state.coinReturned]);

    const rotateRing = (index: 0 | 1 | 2, delta: number) => {
        if (cipherSolved) return;
        playSfx("click");
        setRings((prev) => {
            const next: [number, number, number] = [...prev] as [number, number, number];
            next[index] = normAngle360(next[index] + delta);
            // Coupled mechanism: turning the Serpent (middle) ring nudges the Skull ring by -delta
            if (index === 1) {
                next[2] = normAngle360(next[2] - delta);
            }
            if (next[0] === 0 && next[1] === 0 && next[2] === 0) {
                setCipherSolved(true);
                setMessage(t("Три ацтекские печати сомкнулись в полночь. Осталось омыть золото кровью."));
                playSfx("coin");
            }
            return next;
        });
    };

    return (
        <SceneShell
            act={1}
            art={
                <div className={styles.artStack}>
                    <div className={styles.medallionStage} data-cursed={goldCurseActive}>
                        <AztecSkullMedallion
                            cursed={goldCurseActive}
                            rings={rings}
                            className={styles.medallionSvg}
                        />
                        <div className={styles.medallionMeta}>
                            <span>{t("Солнце:")} {normAngle360(rings[0])}°</span>
                            <span>{t("Змея:")} {normAngle360(rings[1])}°</span>
                            <span>{t("Череп:")} {normAngle360(rings[2])}°</span>
                        </div>
                    </div>
                    <div className={styles.moonCard}>
                        <span className={styles.moonCardGlow} data-phase={state.moon} aria-hidden />
                        <div>
                            <span className={styles.microLabel}>{t("Луна над Исла де Муэрта")}</span>
                            <strong>{moon?.name}</strong>
                            <p>{moon?.note}</p>
                        </div>
                    </div>
                </div>
            }
        >
            <div className={styles.statusRow}>
                <span className={styles.chip} data-tone={goldCurseActive ? "danger" : "good"}>
                    <Skull size={14} />
                    {goldCurseActive ? t("Проклятие золота активно") : t("Проклятие золота снято")}
                </span>
                <span className={styles.chip} data-tone={skeletonsVisible ? "danger" : "calm"}>
                    <Moon size={14} />
                    {skeletonsVisible ? t("Команда в костяном облике") : t("Плоть скрывает кости")}
                </span>
            </div>

            <h3 className={styles.blockTitle}>{t("I. Найди потерянный дублон на борту")}</h3>
            <p className={styles.bodyText}>
                {t("В каменном сундуке Кортеса 881 монета. Пока последняя не вернётся с кровью того, кто её унёс, мёртвые не знают покоя. Обыщи палубы «Чёрной жемчужины».")}
            </p>

            <div className={styles.spotGrid}>
                {content.coinSpots.map((spot) => {
                    const isRight = state.coinSpot === spot.id;
                    return (
                        <button
                            key={spot.id}
                            type="button"
                            className={styles.spot}
                            data-found={state.coinFound && isRight}
                            disabled={state.coinFound}
                            onClick={() => {
                                if (isRight) {
                                    dispatch({ type: "find-coin" });
                                    setMessage(t("Дублон найден — он ледяной на ощупь. Теперь сведи кольца черепа на 0°."));
                                    playSfx("coin");
                                } else {
                                    setMessage(spot.miss);
                                    playSfx("click");
                                }
                            }}
                        >
                            <span className={styles.spotIcon} aria-hidden>
                                {spot.id === "hull" ? (
                                    <Anchor size={18} />
                                ) : spot.id === "cabin" ? (
                                    <MapIcon size={18} />
                                ) : (
                                    <Skull size={18} />
                                )}
                            </span>
                            <strong>{spot.title}</strong>
                            <span>{spot.note}</span>
                        </button>
                    );
                })}
            </div>

            {state.coinFound && !state.coinReturned ? (
                <div className={styles.subBlock}>
                    <div className={styles.subHead}>
                        <span className={styles.microLabel}>{t("II. Шифр медальона Кортеса (сцепленные кольца)")}</span>
                        <span className={styles.counter}>
                            {allZero || cipherSolved ? t("Замок открыт (0° / 0° / 0°)") : t("Совмести красные метки на 12 часов")}
                        </span>
                    </div>
                    <p className={styles.hintLine}>
                        {t("Осторожно: кольцо Змеи сцеплено с челюстью Черепа и вращает его в обратную сторону.")}
                    </p>
                    <div className={styles.cipherControls}>
                        {[
                            { idx: 0 as const, name: "Кольцо Солнца" },
                            { idx: 1 as const, name: "Кольцо Змеи (сцеплено)" },
                            { idx: 2 as const, name: "Челюсть Черепа" },
                        ].map((ring) => (
                            <div key={ring.idx} className={styles.cipherRow}>
                                <span>{t(ring.name)}</span>
                                <strong>{normAngle360(rings[ring.idx])}°</strong>
                                <div className={styles.cipherBtns}>
                                    <button
                                        type="button"
                                        className={styles.iconButton}
                                        disabled={cipherSolved}
                                        onClick={() => rotateRing(ring.idx, -45)}
                                        aria-label={t("Повернуть {ring} влево", { ring: t(ring.name) })}
                                    >
                                        <RotateCcw size={14} />
                                    </button>
                                    <button
                                        type="button"
                                        className={styles.iconButton}
                                        disabled={cipherSolved}
                                        onClick={() => rotateRing(ring.idx, 45)}
                                        aria-label={t("Повернуть {ring} вправо", { ring: t(ring.name) })}
                                    >
                                        <RotateCw size={14} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}

            <p className={styles.liveLine} aria-live="polite">
                {t(message)}
            </p>

            {state.coinFound && cipherSolved && !state.bloodPaid ? (
                <RewardCard
                    tone="danger"
                    icon={<Skull size={22} />}
                    title="III. Цена крови"
                    note="Золото Кортеса не примет дублон без крови. Удерживай клинок над ладонью."
                >
                    <HoldButton
                        label="Окропить монету кровью"
                        holdLabel="Кровь стекает на череп..."
                        duration={1300}
                        tone="danger"
                        onComplete={() => {
                            dispatch({ type: "pay-blood" });
                            setMessage(t("Кровь омыла ацтекскую печать. Бросай монету в сундук."));
                            playSfx("curse");
                        }}
                    />
                </RewardCard>
            ) : null}

            {state.coinFound && state.bloodPaid && !state.coinReturned ? (
                <RewardCard
                    icon={<Coins size={22} />}
                    title="Монета готова вернуться"
                    note="Замок снят, кровь уплачена. Опусти 882-й дублон в сундук."
                >
                    <button
                        type="button"
                        className={styles.button}
                        data-variant="primary"
                        onClick={() => {
                            dispatch({ type: "return-coin" });
                            setMessage(t("Крышка сундука захлопнулась. Мёртвые вновь стали смертными."));
                            playSfx("curse");
                        }}
                    >
                        {t("Опустить в сундук")}
                    </button>
                </RewardCard>
            ) : null}

            {state.coinReturned ? (
                <RewardCard
                    tone="good"
                    icon={<Check size={22} />}
                    title="Проклятие Исла де Муэрта снято"
                    note="Переключи луну на полную или затмение — кости больше не проступают. (За исключением одной мартышки...)"
                />
            ) : null}

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>{t("Лунная проверка экипажа")}</span>
                    <MinusMoon />
                </div>
                <div className={styles.crew} data-skeletons={skeletonsVisible}>
                    {content.crew.map((name) => (
                        <div key={name} className={styles.crewMember}>
                            <span className={styles.figure}>
                                <span className={styles.figureHuman} style={{ color: "#7e806c" }}>
                                    <LiveFigure />
                                </span>
                                <span className={styles.figureBones}>
                                    <BoneFigure />
                                </span>
                            </span>
                            <span className={styles.crewName}>{name}</span>
                        </div>
                    ))}
                </div>
            </div>

            <PezoRow act={1} />
        </SceneShell>
    );
}

/* -------------------------------------------------------------------------- */
/*  Act II: Flip the Dutchman, Real Liar's Dice & 3-Stance Sword Duel         */
/* -------------------------------------------------------------------------- */

const DICE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

function rollThree(): [number, number, number] {
    return [
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
    ];
}

function countFaceWithOnes(allDice: number[], face: number): number {
    return allDice.filter((d) => d === face || d === 1).length;
}

type Stance = "high" | "thrust" | "low";

const STANCE_LABELS: Record<Stance, { attack: string; counter: string }> = {
    high: { attack: "Тич рубит сверху по черепу!", counter: "Верхний блок" },
    thrust: { attack: "Тич колет прямо в грудь!", counter: "Отвод клинка" },
    low: { attack: "Тич подсекает снизу!", counter: "Нижний перехват" },
};

function DutchmanArt({ angle, dragging }: { angle: number; dragging: boolean }) {
    return (
        <div className={styles.artSea} data-art="dutchman">
            <span className={styles.artMoon} data-phase="eclipse" aria-hidden />
            <div className={styles.barnacles} aria-hidden>
                {[18, 34, 52, 70, 84].map((left, index) => (
                    <i key={left} style={{ left: `${left}%`, top: `${18 + index * 11}%` }} />
                ))}
            </div>
            <div
                className={styles.flipShip}
                style={{
                    transform: `rotate(${angle}deg)`,
                    transition: dragging ? "none" : "transform 480ms cubic-bezier(.2,.8,.2,1)",
                }}
            >
                <svg viewBox="0 0 420 240" className={styles.shipSvg} aria-hidden>
                    <path
                        d="M46 176c34 22 92 30 164 30 80 0 130-8 168-30l-18 24c-36 18-84 26-150 26-64 0-110-8-146-26z"
                        fill="#101210"
                        stroke="rgba(222,199,148,0.34)"
                        strokeWidth="1.2"
                    />
                    <path d="M92 174h244l-18 22H110z" fill="#1c1914" />
                    <path d="M206 46v122M152 78v90M262 86v82" stroke="#28231c" strokeWidth="6" />
                    <path d="M206 54c24 12 38 28 38 52-14-6-26-10-38-10z" fill="#23201b" stroke="rgba(222,199,148,0.28)" />
                    <path d="M152 88c20 8 30 22 30 42-12-5-22-8-30-8z" fill="#23201b" stroke="rgba(222,199,148,0.25)" />
                    <path d="M262 96c-18 8-28 20-28 38 11-4 20-6 28-6z" fill="#23201b" stroke="rgba(222,199,148,0.25)" />
                    <path d="M206 50l36-22-8 22z" fill="#8e241f" />
                </svg>
            </div>
            {angle > 90 ? <span className={styles.flipChestGlow} aria-hidden /> : null}
        </div>
    );
}

function ActTwo() {
    const { state, dispatch, activeCharacter } = useGame();
    const t = usePotcT();

    const [angle, setAngle] = useState(state.chestFlipped ? 180 : 0);
    const [dragging, setDragging] = useState(false);
    const drag = useRef<{ startX: number; base: number } | null>(null);

    /* ---- Real Liar's Dice State ---- */
    const [wins, setWins] = useState(0);
    const [playerDice, setPlayerDice] = useState<[number, number, number]>([2, 4, 6]);
    const [jonesDice, setJonesDice] = useState<[number, number, number]>([1, 4, 5]);
    const [bid, setBid] = useState<{ qty: number; face: number }>({ qty: 2, face: 4 });
    const [dicePhase, setDicePhase] = useState<"idle" | "bidding" | "revealed">("idle");
    const [gameMessage, setGameMessage] = useState(
        "На столе 6 костей (единицы — козыри). Выиграй 2 раунда у Джонса."
    );

    /* ---- Real 3-Stance Sword Duel State ---- */
    const [duelOn, setDuelOn] = useState(false);
    const [guardHp, setGuardHp] = useState(3);
    const [hits, setHits] = useState(0);
    const [incoming, setIncoming] = useState<Stance | null>(null);
    const [duelMessage, setDuelMessage] = useState(
        "Эдвард Тич не даёт пощады: угадай стойку и отбей 3 выпада."
    );
    const duelTimer = useRef<number | null>(null);

    useEffect(() => {
        setAngle(state.chestFlipped ? 180 : 0);
    }, [state.chestFlipped]);

    useEffect(
        () => () => {
            if (duelTimer.current) window.clearTimeout(duelTimer.current);
        },
        []
    );

    const dealDiceRound = (keepWins = wins) => {
        const p = rollThree();
        const j = rollThree();
        setPlayerDice(p);
        setJonesDice(j);
        // Jones picks an opening bid biased toward his hand (with occasional bluff!)
        const bluff = Math.random() < 0.35;
        const favFace = bluff ? 2 + Math.floor(Math.random() * 5) : Math.max(2, j[0] === 1 ? 4 : j[0]);
        const openQty = bluff ? 3 : 2;
        setBid({ qty: openQty, face: favFace });
        setDicePhase("bidding");
        setGameMessage(
            t("Раунд открыт ({wins}/2 побед). Джонс ставит: минимум {qty}×[{face}]. Поднимешь или назовёшь лжецом?", {
                wins: keepWins,
                qty: openQty,
                face: DICE_FACES[favFace - 1],
            })
        );
        playSfx("click");
    };

    const resolveCall = (caller: "player" | "jones", currentBid: { qty: number; face: number }) => {
        const all = [...playerDice, ...jonesDice];
        const actual = countFaceWithOnes(all, currentBid.face);
        const bidHolds = actual >= currentBid.qty;
        const playerWon = caller === "player" ? !bidHolds : bidHolds;
        setDicePhase("revealed");

        if (playerWon) {
            const nextWins = wins + 1;
            setWins(nextWins);
            dispatch({ type: "adjust-debt", delta: -25 });
            playSfx("coin");
            if (nextWins >= 2) {
                dispatch({ type: "win-key" });
                setGameMessage(
                    t("На столе {actual}×[{face}]. Вторая победа — Джонс с ненавистью отдаёт ключ!", {
                        actual,
                        face: DICE_FACES[currentBid.face - 1],
                    })
                );
            } else {
                setGameMessage(
                    t("На столе {actual}×[{face}]. Раунд за тобой (-25 лет долга). Начинай следующий.", {
                        actual,
                        face: DICE_FACES[currentBid.face - 1],
                    })
                );
            }
        } else {
            dispatch({ type: "adjust-debt", delta: 15 });
            playSfx("curse");
            setGameMessage(
                t("На столе {actual}×[{face}] при ставке {qty}. Джонс забирает раунд (+15 лет к службе).", {
                    actual,
                    face: DICE_FACES[currentBid.face - 1],
                    qty: currentBid.qty,
                })
            );
        }
    };

    const raiseBid = (nextQty: number, nextFace: number) => {
        if (dicePhase !== "bidding") return;
        const nextBid = { qty: nextQty, face: nextFace };
        // Jones decides whether to call player a liar or counter-raise
        const actual = countFaceWithOnes([...playerDice, ...jonesDice], nextBid.face);
        const jonesDoubts = nextBid.qty >= 4 || (nextBid.qty === 3 && actual < 3 && Math.random() < 0.65);

        if (jonesDoubts || nextBid.qty >= 6) {
            resolveCall("jones", nextBid);
            return;
        }

        // Jones raises by +1 qty or higher face
        const jRaise =
            nextBid.face < 6
                ? { qty: nextBid.qty, face: nextBid.face + 1 }
                : { qty: Math.min(6, nextBid.qty + 1), face: 2 };
        setBid(jRaise);
        playSfx("click");
        setGameMessage(
            t("Ты поднял до {qty}×[{face}]. Джонс отвечает: минимум {jqty}×[{jface}]!", {
                qty: nextBid.qty,
                face: DICE_FACES[nextBid.face - 1],
                jqty: jRaise.qty,
                jface: DICE_FACES[jRaise.face - 1],
            })
        );
    };

    /* ---- 3-Stance Duel Logic ---- */
    const nextAttack = (currentHp: number, currentHits: number) => {
        if (duelTimer.current) window.clearTimeout(duelTimer.current);
        const stances: Stance[] = ["high", "thrust", "low"];
        const chosen = stances[Math.floor(Math.random() * stances.length)];
        setIncoming(chosen);
        setDuelMessage(STANCE_LABELS[chosen].attack);

        duelTimer.current = window.setTimeout(() => {
            setIncoming(null);
            const nextHp = currentHp - 1;
            setGuardHp(nextHp);
            dispatch({ type: "adjust-debt", delta: 5 });
            playSfx("curse");
            if (nextHp <= 0) {
                setDuelOn(false);
                setDuelMessage(t("Защита пробита! Тич сбил тебя с реи (+5 лет долга). Попробуй снова."));
            } else {
                setDuelMessage(t("Пропущенный удар! Осталось защиты: {guard}/3.", { guard: nextHp }));
                duelTimer.current = window.setTimeout(() => nextAttack(nextHp, currentHits), 700);
            }
        }, 1250);
    };

    const startDuel = () => {
        if (state.swordWon) return;
        setGuardHp(3);
        setHits(0);
        setDuelOn(true);
        setDuelMessage(t("Приготовься — Тич поднимает Меч Тритона..."));
        if (duelTimer.current) window.clearTimeout(duelTimer.current);
        duelTimer.current = window.setTimeout(() => nextAttack(3, 0), 750);
    };

    const chooseStance = (stance: Stance) => {
        if (!duelOn || !incoming) return;
        if (duelTimer.current) window.clearTimeout(duelTimer.current);

        if (stance === incoming) {
            const nextHits = hits + 1;
            setHits(nextHits);
            setIncoming(null);
            playSfx("sword");
            if (nextHits >= 3) {
                setDuelOn(false);
                dispatch({ type: "win-sword" });
                setDuelMessage(t("Третий клинок отбит! Меч Тритона выбит из рук Эдварда Тича."));
                return;
            }
            setDuelMessage(t("Чистое парирование ({hits}/3)!", { hits: nextHits }));
            duelTimer.current = window.setTimeout(() => nextAttack(guardHp, nextHits), 700);
        } else {
            const nextHp = guardHp - 1;
            setGuardHp(nextHp);
            setIncoming(null);
            dispatch({ type: "adjust-debt", delta: 5 });
            playSfx("curse");
            if (nextHp <= 0) {
                setDuelOn(false);
                setDuelMessage(t("Неверная стойка — клинок пробил блок! (+5 лет долга)."));
            } else {
                setDuelMessage(t("Не та стойка! Защита: {guard}/3 (+5 лет долга).", { guard: nextHp }));
                duelTimer.current = window.setTimeout(() => nextAttack(nextHp, hits), 700);
            }
        }
    };

    /* ---- Ship Flip Pointer ---- */
    const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (state.chestFlipped) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { startX: event.clientX, base: angle };
        setDragging(true);
    };

    const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!drag.current) return;
        const next = Math.max(0, Math.min(180, drag.current.base + (event.clientX - drag.current.startX) * 0.9));
        setAngle(next);
    };

    const onPointerUp = () => {
        if (!drag.current) return;
        drag.current = null;
        setDragging(false);
        if (angle > 110) {
            setAngle(180);
            if (!state.chestFlipped) {
                dispatch({ type: "flip-chest" });
                playSfx("thunder");
            }
        } else {
            setAngle(0);
        }
    };

    return (
        <SceneShell
            act={2}
            art={
                <div className={styles.artStack}>
                    <div
                        className={styles.flipStage}
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerCancel={onPointerUp}
                        data-dragging={dragging}
                    >
                        <DutchmanArt angle={angle} dragging={dragging} />
                    </div>
                    <p className={styles.dragHint}>
                        {t("Потяни корпус «Голландца» вправо до 180°, чтобы перевернуть корабль и добраться до сундука.")}
                    </p>
                </div>
            }
        >
            <div className={styles.statusRow}>
                <span className={styles.chip} data-tone={state.chestFlipped ? "good" : "calm"}>
                    <Anchor size={14} />
                    {state.chestFlipped ? t("Корабль перевёрнут") : t("На киле")}
                </span>
                <span className={styles.chip} data-tone={state.chestKeyWon ? "good" : "danger"}>
                    <KeyRound size={14} />
                    {state.chestKeyWon ? t("Ключ у тебя") : t("Ключ у Джонса")}
                </span>
                <span className={styles.chip} data-tone={state.heartTaken ? "good" : "calm"}>
                    <Heart size={14} />
                    {state.heartTaken ? t("Сердце в шкатулке") : t("Сундук заперт")}
                </span>
            </div>

            {!state.chestFlipped ? (
                <button
                    type="button"
                    className={styles.button}
                    data-variant="primary"
                    onClick={() => {
                        dispatch({ type: "flip-chest" });
                        setAngle(180);
                        playSfx("thunder");
                    }}
                >
                    {t("Раскачать и перевернуть на 180°")}
                </button>
            ) : null}

            {state.chestFlipped ? (
                <div className={styles.chestPanel} data-open={state.heartTaken}>
                    <div className={styles.chestArt} aria-hidden>
                        <span className={styles.chestLid} />
                        <span className={styles.chestBody} />
                        <span className={styles.chestLock}>
                            {state.heartTaken ? <Check size={14} /> : <Lock size={14} />}
                        </span>
                    </div>
                    <div className={styles.chestText}>
                        <strong>
                            {state.heartTaken
                                ? t("Сундук пуст. Сердце Джонса бьётся в твоих руках.")
                                : state.chestKeyWon
                                  ? t("Ключ подходит. Внутри ещё живое сердце.")
                                  : t("Замок держит. Обыграй Джонса в кости лжеца.")}
                        </strong>
                        <span>{t("Долг «Голландцу»: {years} лет службы", { years: state.debtYears })}</span>
                        {state.chestKeyWon && !state.heartTaken ? (
                            <button
                                type="button"
                                className={styles.button}
                                data-variant="gold"
                                onClick={() => {
                                    dispatch({ type: "take-heart" });
                                    playSfx("heart");
                                }}
                            >
                                {t("Вынуть сердце")}
                            </button>
                        ) : null}
                    </div>
                </div>
            ) : null}

            {/* Real Liar's Dice */}
            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>{t("Кости лжеца · Долг: {years} лет", { years: state.debtYears })}</span>
                    <span className={styles.counter}>{t("Победы: {wins}/2", { wins })}</span>
                </div>

                {state.chestKeyWon ? (
                    <RewardCard
                        tone="good"
                        icon={<KeyRound size={20} />}
                        title="Ключ от сундука мертвеца"
                        note="Джонс проиграл в свою же игру."
                    />
                ) : (
                    <div className={styles.gamePanel}>
                        <p className={styles.gameMessage} aria-live="polite">
                            {t(gameMessage)}
                        </p>

                        {dicePhase !== "idle" ? (
                            <div className={styles.diceTable}>
                                <div>
                                    <span className={styles.microLabel}>{t("Твои кости")}</span>
                                    <div className={styles.diceRow}>
                                        {playerDice.map((val, i) => (
                                            <span key={i} className={styles.die}>
                                                {DICE_FACES[val - 1]}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <span className={styles.microLabel}>
                                        {t("Кости Джонса")}{" "}
                                        {activeCharacter.id === "barbossa" && dicePhase === "bidding" ? t(" (Барбосса подсмотрел 1)") : ""}
                                    </span>
                                    <div className={styles.diceRow}>
                                        {jonesDice.map((val, i) => {
                                            const show =
                                                dicePhase === "revealed" ||
                                                (activeCharacter.id === "barbossa" && i === 0);
                                            return (
                                                <span
                                                    key={i}
                                                    className={styles.die}
                                                    data-covered={!show}
                                                >
                                                    {show ? DICE_FACES[val - 1] : "?"}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        ) : null}

                        {dicePhase === "idle" || dicePhase === "revealed" ? (
                            <button
                                type="button"
                                className={styles.button}
                                data-variant="primary"
                                onClick={() => dealDiceRound(wins)}
                            >
                                {dicePhase === "idle" ? t("Бросить кости под стаканы") : t("Следующий бросок")}
                            </button>
                        ) : (
                            <div className={styles.buttonRow}>
                                <button
                                    type="button"
                                    className={styles.button}
                                    data-variant="gold"
                                    disabled={bid.qty >= 6}
                                    onClick={() => raiseBid(bid.qty + 1, bid.face)}
                                >
                                    {t("Поднять: {qty}×[{face}]", {
                                        qty: bid.qty + 1,
                                        face: DICE_FACES[bid.face - 1],
                                    })}
                                </button>
                                {bid.face < 6 ? (
                                    <button
                                        type="button"
                                        className={styles.button}
                                        data-variant="ghost"
                                        onClick={() => raiseBid(bid.qty, bid.face + 1)}
                                    >
                                        {t("Ставка: {qty}×[{face}]", {
                                            qty: bid.qty,
                                            face: DICE_FACES[bid.face],
                                        })}
                                    </button>
                                ) : null}
                                <button
                                    type="button"
                                    className={styles.button}
                                    data-variant="danger"
                                    onClick={() => resolveCall("player", bid)}
                                >
                                    {t("Врёшь, Джонс!")}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Real 3-Stance Duel */}
            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>{t("Дуэль на реях · Эдвард Тич")}</span>
                    <span className={styles.counter}>
                        {t("Парирования: {hits}/3 · Блок: {guard}/3", { hits, guard: guardHp })}
                    </span>
                </div>

                {state.swordWon ? (
                    <RewardCard
                        tone="good"
                        icon={<Sword size={20} />}
                        title="Меч Тритона"
                        note="Клинок Чёрной Бороды с сапфиром Тритона в твоих ножнах."
                    />
                ) : (
                    <div className={styles.duelPanel}>
                        <p className={styles.gameMessage} aria-live="polite">
                            {t(duelMessage)}
                        </p>
                        {!duelOn ? (
                            <button
                                type="button"
                                className={styles.button}
                                data-variant="primary"
                                onClick={startDuel}
                            >
                                {t("Скрестить клинки с Тичем")}
                            </button>
                        ) : (
                            <div className={styles.stanceGrid}>
                                {(["high", "thrust", "low"] as Stance[]).map((st) => (
                                    <button
                                        key={st}
                                        type="button"
                                        className={styles.parryButton}
                                        data-cue={incoming === st}
                                        disabled={!incoming}
                                        onClick={() => chooseStance(st)}
                                    >
                                        <Shield size={16} />
                                        {t(STANCE_LABELS[st].counter)}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            <PezoRow act={2} />
        </SceneShell>
    );
}

/* -------------------------------------------------------------------------- */
/*  Act III: Rotating Concentric Star Map («Которую мужу не прочесть»)       */
/* -------------------------------------------------------------------------- */

function MapArt({
    readable,
    rings,
}: {
    readable: boolean;
    rings: [number, number, number];
}) {
    const t = usePotcT();

    return (
        <div className={styles.mapArt} data-readable={readable}>
            <svg viewBox="0 0 300 300" className={styles.starMapSvg} aria-hidden>
                <defs>
                    <radialGradient id="saoMapGrad" cx="50%" cy="50%" r="52%">
                        <stop offset="0%" stopColor="#261f16" />
                        <stop offset="75%" stopColor="#14100c" />
                        <stop offset="100%" stopColor="#090807" />
                    </radialGradient>
                </defs>
                <circle cx="150" cy="150" r="142" fill="url(#saoMapGrad)" stroke="rgba(197,160,89,0.38)" strokeWidth="2" />
                {/* Fixed North Meridian Target */}
                <line x1="150" y1="6" x2="150" y2="28" stroke="#b82c25" strokeWidth="2.5" />

                {/* Outer Ring */}
                <g transform={`rotate(${rings[0]} 150 150)`} style={{ transition: "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)" }}>
                    <circle cx="150" cy="150" r="126" fill="none" stroke="rgba(197,160,89,0.4)" strokeWidth="1.5" strokeDasharray="6 4" />
                    <polygon points="150,18 145,30 155,30" fill="#dec794" />
                    <path d="M90 52 L150 28 L210 52" fill="none" stroke="rgba(222,199,148,0.45)" strokeWidth="1" />
                </g>

                {/* Middle Ocean Currents Ring */}
                <g transform={`rotate(${rings[1]} 150 150)`} style={{ transition: "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)" }}>
                    <circle cx="150" cy="150" r="94" fill="none" stroke="rgba(124,168,150,0.45)" strokeWidth="1.4" />
                    <polygon points="150,50 146,62 154,62" fill="#9bc7b5" />
                    <path
                        d="M150 56 C205 60 238 110 228 168 C216 218 156 244 102 222"
                        fill="none"
                        stroke="rgba(124,168,150,0.3)"
                        strokeWidth="1.2"
                        strokeDasharray="3 5"
                    />
                </g>

                {/* Inner Star Ruby Ring */}
                <g transform={`rotate(${rings[2]} 150 150)`} style={{ transition: "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)" }}>
                    <circle cx="150" cy="150" r="58" fill="#18120c" stroke="rgba(197,160,89,0.55)" strokeWidth="1.6" />
                    <polygon points="150,86 146,98 154,98" fill="#cf463f" />
                    {readable ? (
                        <g stroke="#dec794" strokeWidth="1.1" fill="#ebe4d6">
                            <path d="M124 170 L138 134 L150 144 L168 118 L178 158" fill="none" />
                            <circle cx="124" cy="170" r="2.2" />
                            <circle cx="138" cy="134" r="2" />
                            <circle cx="150" cy="144" r="2.5" />
                            <circle cx="168" cy="118" r="2.2" />
                            <circle cx="178" cy="158" r="2" />
                        </g>
                    ) : null}
                    <circle cx="150" cy="150" r="10" fill="#8e241f" stroke="#dec794" strokeWidth="1.2" />
                </g>
            </svg>

            <div className={styles.mapText} data-visible={readable}>
                {readable ? (
                    <>
                        <span>{t("Полярный меридиан · Грот Трезубца")}</span>
                        <span>{t("Выровняй все три кольца карты на 0°")}</span>
                    </>
                ) : (
                    <>
                        <span>{t("«Которую мужу не прочесть»")}</span>
                        <span>{t("Звёздный рубин молчит для мужчины")}</span>
                    </>
                )}
            </div>
        </div>
    );
}

function ActThree() {
    const { state, dispatch, activeCharacter, content } = useGame();
    const t = usePotcT();
    const hasAllPezo = state.pezo.length >= content.pezo.length;
    const women = content.characters.filter((character) => character.female).slice(0, 5);
    const [rings, setRings] = useState<[number, number, number]>(
        state.mapUnlocked ? [0, 0, 0] : [90, 270, 180]
    );

    const aligned = rings[0] === 0 && rings[1] === 0 && rings[2] === 0;

    const turnChart = (idx: 0 | 1 | 2, delta: number) => {
        if (!activeCharacter.female || !state.swordWon || state.mapUnlocked) return;
        playSfx("click");
        setRings((prev) => {
            const next: [number, number, number] = [...prev] as [number, number, number];
            next[idx] = normAngle360(next[idx] + delta);
            if (idx === 0) {
                next[1] = normAngle360(next[1] + delta);
            }
            if (next[0] === 0 && next[1] === 0 && next[2] === 0) {
                dispatch({ type: "unlock-map" });
                playSfx("sword");
            }
            return next;
        });
    };

    return (
        <SceneShell
            act={3}
            art={
                <div className={styles.artStack}>
                    <MapArt readable={activeCharacter.female} rings={rings} />
                    <div className={styles.mapReader}>
                        <Eye size={16} />
                        <span>
                            {t("На палубе:")} <strong>{activeCharacter.name}</strong> ·{" "}
                            {activeCharacter.female ? t("звёзды видны") : t("карта нечитаема")}
                        </span>
                    </div>
                </div>
            }
        >
            <div className={styles.statusRow}>
                <span className={styles.chip} data-tone={state.mapUnlocked ? "good" : "danger"}>
                    <MapIcon size={14} />
                    {state.mapUnlocked ? t("Карта расшифрована") : t("Кольца карты не сведены")}
                </span>
                <span className={styles.chip} data-tone={hasAllPezo ? "good" : "calm"}>
                    <Coins size={14} />
                    {t("Песо: {found}/9", { found: state.pezo.length })}
                </span>
                <span className={styles.chip} data-tone={state.calypsoSummoned ? "good" : "calm"}>
                    <Flame size={14} />
                    {state.calypsoSummoned ? t("Калипсо на свободе") : t("Жаровня холодна")}
                </span>
            </div>

            <h3 className={styles.blockTitle}>{t("Карта Сяо Фэна · «Которую мужу не прочесть»")}</h3>
            {!activeCharacter.female ? (
                <div className={styles.lockPanel}>
                    <Lock size={18} />
                    <div>
                        <strong>{t("Строки рассыпаются под мужским взглядом.")}</strong>
                        <p>{t("Позови спутницу, чтобы проявить созвездия на диске:")}</p>
                    </div>
                </div>
            ) : null}

            <div className={styles.readerRow}>
                {women.map((character) => (
                    <button
                        key={character.id}
                        type="button"
                        className={styles.readerButton}
                        data-active={activeCharacter.id === character.id}
                        onClick={() => {
                            dispatch({ type: "set-character", id: character.id });
                            playSfx("click");
                        }}
                    >
                        {character.short}
                    </button>
                ))}
            </div>

            {activeCharacter.female ? (
                state.mapUnlocked ? (
                    <RewardCard
                        tone="good"
                        icon={<Compass size={20} />}
                        title="Меридиан к Краю света открыт"
                        note="Внешнее кольцо, течения и звёздный рубин совпали на 0°."
                    />
                ) : !state.swordWon ? (
                    <p className={styles.hintLine}>
                        {t("Замок карты держит сталь — сначала добудь Меч Тритона во II акте.")}
                    </p>
                ) : (
                    <div className={styles.cipherControls}>
                        <p className={styles.hintLine}>
                            {t("Поворот Внешнего обода увлекает за собой кольцо Течений. Выведи все три кольца на 0°.")}
                        </p>
                        {[
                            { idx: 0 as const, label: "Внешний обод (сцеплен с течениями)" },
                            { idx: 1 as const, label: "Океанские течения" },
                            { idx: 2 as const, label: "Рубин Полярной звезды" },
                        ].map((item) => (
                            <div key={item.idx} className={styles.cipherRow}>
                                <span>{t(item.label)}</span>
                                <strong>{rings[item.idx]}°</strong>
                                <div className={styles.cipherBtns}>
                                    <button
                                        type="button"
                                        className={styles.iconButton}
                                        onClick={() => turnChart(item.idx, -90)}
                                        aria-label={t("{label} влево", { label: t(item.label) })}
                                    >
                                        <RotateCcw size={14} />
                                    </button>
                                    <button
                                        type="button"
                                        className={styles.iconButton}
                                        onClick={() => turnChart(item.idx, 90)}
                                        aria-label={t("{label} вправо", { label: t(item.label) })}
                                    >
                                        <RotateCw size={14} />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {aligned ? (
                            <span className={styles.counter}>{t("Совпадение найдено!")}</span>
                        ) : null}
                    </div>
                )
            ) : null}

            <PezoRow act={3} />

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>{t("Костёр Калипсо")}</span>
                    <span className={styles.counter}>{t("{found}/9 песо", { found: state.pezo.length })}</span>
                </div>
                {state.calypsoSummoned ? (
                    <div className={styles.calypso}>
                        {content.calypsoLines.map((line) => (
                            <p key={line}>{line}</p>
                        ))}
                    </div>
                ) : (
                    <HoldButton
                        label={hasAllPezo ? "Сжечь девять песо в жаровне" : "Собери все 9 песо"}
                        holdLabel="Слова освобождения..."
                        duration={1600}
                        disabled={!hasAllPezo}
                        tone="danger"
                        onComplete={() => {
                            dispatch({ type: "summon-calypso" });
                            playSfx("thunder");
                        }}
                    />
                )}
            </div>

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>{t("Мальстрём")}</span>
                    <span className={styles.counter}>
                        {state.maelstromPassed ? t("Пройден") : t("Воронка ждёт")}
                    </span>
                </div>
                {state.maelstromPassed ? (
                    <RewardCard
                        tone="good"
                        icon={<Waves size={20} />}
                        title="Мальстрём пройден"
                        note="Корабль вырвался из бездны к Бухте Белой Пены."
                    />
                ) : (
                    <HoldButton
                        label="Удержать штурвал в мальстрёме"
                        holdLabel="Вода смыкается..."
                        duration={2800}
                        disabled={!state.calypsoSummoned}
                        tone="sea"
                        onComplete={() => {
                            dispatch({ type: "pass-maelstrom" });
                            playSfx("thunder");
                        }}
                    />
                )}
            </div>
        </SceneShell>
    );
}

/* -------------------------------------------------------------------------- */
/*  Act IV: Siren Encounter & Forensic Chalice Deduction                      */
/* -------------------------------------------------------------------------- */

function GrottoArt({ tear, chalice }: { tear: boolean; chalice: string | null }) {
    return (
        <div className={styles.artGrotto}>
            <span className={styles.grottoWater} aria-hidden />
            <svg viewBox="0 0 420 260" className={styles.grottoSvg} aria-hidden>
                <path d="M0 200c60-18 110 12 170 0s110-24 170-6 80 10 80 10v56H0z" fill="#09090b" />
                <path d="M30 200c30-46 60-70 96-70s60 30 72 70z" fill="#121114" />
                <path d="M290 200c14-40 40-64 70-64s44 28 52 64z" fill="#121114" />
                <path
                    d="M210 40v96M190 60l20 18 20-18M198 90h24"
                    stroke="rgba(222,199,148,.45)"
                    strokeWidth="2.5"
                    fill="none"
                />
            </svg>
            <div className={styles.chalicePair} aria-hidden>
                <span className={styles.chaliceShape} data-filled={tear} data-chosen={chalice === "tear"}>
                    <i />
                </span>
                <span className={styles.chaliceShape} data-filled={false} data-chosen={chalice === "empty"}>
                    <i />
                </span>
            </div>
            <span className={styles.grottoGlow} aria-hidden />
        </div>
    );
}

function ActFour() {
    const { state, dispatch, content } = useGame();
    const t = usePotcT();
    const [step, setStep] = useState(0);
    const [reply, setReply] = useState("");
    const [wrong, setWrong] = useState(false);
    const [clues, setClues] = useState<string[]>([]);

    const current = content.mermaidSteps[Math.min(step, content.mermaidSteps.length - 1)];
    const trust = state.mermaidTrust;
    // Left chalice is the tear chalice when coinSpot is "cabin", otherwise Right chalice
    const tearSide: "left" | "right" = state.coinSpot === "cabin" ? "left" : "right";

    const inspectChalice = (type: "condensation" | "weight" | "moonlight") => {
        playSfx("click");
        if (type === "condensation" && !clues.some((c) => c.startsWith("Роса"))) {
            setClues((prev) => [
                ...prev,
                tearSide === "left"
                    ? "Роса: на ЛЕВОЙ чаше выступила ледяная морская испарина; правая суха."
                    : "Роса: ПРАВАЯ чаша покрылась холодной испариной; левая сухая на ощупь.",
            ]);
        } else if (type === "weight" && !clues.some((c) => c.startsWith("Вес"))) {
            setClues((prev) => [
                ...prev,
                tearSide === "left"
                    ? "Вес: ЛЕВАЯ чаша чуть тяжелее на весах ладони — внутри плотная капля."
                    : "Вес: ПРАВАЯ чаша оттягивает ладонь сильнее, чем левая.",
            ]);
        } else if (type === "moonlight" && !clues.some((c) => c.startsWith("Отблеск"))) {
            setClues((prev) => [
                ...prev,
                tearSide === "left"
                    ? "Отблеск: луна вспыхнула в глубине ЛЕВОЙ чаши."
                    : "Отблеск: луна преломилась только в ПРАВОЙ чаше.",
            ]);
        }
    };

    const drinkChalice = (side: "left" | "right") => {
        if (!state.tearCollected) return;
        if (side === tearSide) {
            dispatch({ type: "choose-chalice", chalice: "tear" });
            playSfx("tear");
        } else {
            dispatch({ type: "adjust-debt", delta: 25 });
            dispatch({ type: "choose-chalice", chalice: "empty" });
            playSfx("curse");
        }
    };

    return (
        <SceneShell
            act={4}
            art={<GrottoArt tear={state.tearCollected} chalice={state.chalice} />}
        >
            <div className={styles.statusRow}>
                <span className={styles.chip} data-tone={trust >= MERMAID_TRUST_GOAL ? "good" : "calm"}>
                    {t("Доверие сирены: {trust}/3", { trust })}
                </span>
                <span className={styles.chip} data-tone={state.tearCollected ? "good" : "calm"}>
                    {state.tearCollected ? t("Слеза получена") : t("Сирена ждёт")}
                </span>
            </div>

            <h3 className={styles.blockTitle}>{t("Бухта Белой Пены")}</h3>
            {!state.tearCollected && step < content.mermaidSteps.length ? (
                <div className={styles.dialog}>
                    <p className={styles.dialogLine}>{current.line}</p>
                    <div className={styles.choices}>
                        {current.options.map((option) => (
                            <button
                                key={option.id}
                                type="button"
                                className={styles.choice}
                                onClick={() => {
                                    if (option.correct) {
                                        dispatch({ type: "trust-mermaid" });
                                        setStep((value) => Math.min(content.mermaidSteps.length, value + 1));
                                        setReply(option.reply);
                                        setWrong(false);
                                        playSfx("tear");
                                    } else {
                                        dispatch({ type: "adjust-debt", delta: 10 });
                                        setReply(t("{reply} (+10 лет долга).", { reply: option.reply }));
                                        setWrong(true);
                                        playSfx("curse");
                                    }
                                }}
                            >
                                {option.text}
                            </button>
                        ))}
                    </div>
                    <p className={styles.liveLine} data-tone={wrong ? "danger" : "calm"} aria-live="polite">
                        {reply}
                    </p>
                </div>
            ) : null}

            {trust >= MERMAID_TRUST_GOAL && !state.tearCollected ? (
                <button
                    type="button"
                    className={styles.button}
                    data-variant="gold"
                    onClick={() => {
                        dispatch({ type: "collect-tear" });
                        playSfx("tear");
                    }}
                >
                    {t("Принять слезу сирены")}
                </button>
            ) : null}

            {state.tearCollected ? (
                <RewardCard
                    tone="good"
                    icon={<Sparkles size={20} />}
                    title="Слеза сирены получена"
                    note="Две серебряные чаши Понсе де Леона выглядят одинаково. Осмотри их, прежде чем пить."
                />
            ) : null}

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>{t("Две чаши Источника (осмотр перед выбором)")}</span>
                    <span className={styles.counter}>{t("Улики: {found}/3", { found: clues.length })}</span>
                </div>

                {state.tearCollected ? (
                    <div className={styles.buttonRow}>
                        <button
                            type="button"
                            className={styles.readerButton}
                            onClick={() => inspectChalice("condensation")}
                        >
                            {t("Проверить испарину")}
                        </button>
                        <button
                            type="button"
                            className={styles.readerButton}
                            onClick={() => inspectChalice("weight")}
                        >
                            {t("Взвесить в ладони")}
                        </button>
                        <button
                            type="button"
                            className={styles.readerButton}
                            onClick={() => inspectChalice("moonlight")}
                        >
                            {t("Поднести к луне")}
                        </button>
                    </div>
                ) : null}

                {clues.length ? (
                    <div className={styles.calypso}>
                        {clues.map((c) => (
                            <p key={c}>{t(c)}</p>
                        ))}
                    </div>
                ) : null}

                <div className={styles.chaliceGrid}>
                    <button
                        type="button"
                        className={styles.chaliceCard}
                        data-chosen={state.chalice !== null && tearSide === "left" && state.chalice === "tear"}
                        disabled={!state.tearCollected || state.chalice !== null}
                        onClick={() => drinkChalice("left")}
                    >
                        <strong>{t("Левая чаша")}</strong>
                        <span>{t("Серебро потемнело от времени. Выпей, если уверен в уликах.")}</span>
                    </button>
                    <button
                        type="button"
                        className={styles.chaliceCard}
                        data-chosen={state.chalice !== null && tearSide === "right" && state.chalice === "tear"}
                        disabled={!state.tearCollected || state.chalice !== null}
                        onClick={() => drinkChalice("right")}
                    >
                        <strong>{t("Правая чаша")}</strong>
                        <span>{t("Серебро холодное, края без единой гравировки.")}</span>
                    </button>
                </div>

                {state.chalice ? (
                    <div className={styles.epilogueCard} data-tone={state.chalice}>
                        <strong>{content.epilogue[state.chalice].title}</strong>
                        <p>{content.epilogue[state.chalice].text}</p>
                    </div>
                ) : null}
            </div>
        </SceneShell>
    );
}

/* -------------------------------------------------------------------------- */
/*  Act V: Tactical 3x4 Mirror Sea-Grid («Безмолвная Мария») & Trident       */
/* -------------------------------------------------------------------------- */

function FleetArt({
    mirror,
    shipPos,
    safeRows,
}: {
    mirror: boolean;
    shipPos: { col: number; row: number };
    safeRows: [number, number, number, number];
}) {
    const t = usePotcT();
    const cols = [0, 1, 2, 3];
    const rows = [0, 1, 2];

    return (
        <div className={styles.artFleet} data-mirror={mirror}>
            <div className={styles.fleetGridHeader}>
                <span>{mirror ? t("Отражение в чёрной воде: мачты видны") : t("Туман Дьявольского треугольника")}</span>
            </div>
            <div className={styles.seaTacticalGrid}>
                {rows.map((r) =>
                    cols.map((c) => {
                        const isShip = shipPos.col === c && shipPos.row === r;
                        const isStart = c === 0;
                        const hasMast = c > 0 && safeRows[c] !== r;
                        return (
                            <div
                                key={`${c}-${r}`}
                                className={styles.seaCell}
                                data-ship={isShip}
                                data-mast={mirror && hasMast}
                                data-clear={mirror && !hasMast && !isStart}
                            >
                                {isShip ? (
                                    <Anchor size={16} />
                                ) : mirror && hasMast ? (
                                    <Skull size={14} />
                                ) : null}
                            </div>
                        );
                    })
                )}
            </div>
            <p className={styles.dragHint}>
                {t("Слева — «Жемчужина» (ряд {row}, колонка {col}/4). Включи зеркало, чтобы увидеть в отражении затопленные реи «Безмолвной Марии».", {
                    row: shipPos.row + 1,
                    col: shipPos.col + 1,
                })}
            </p>
        </div>
    );
}

function ActFive() {
    const { state, dispatch, activeCharacter, content } = useGame();
    const t = usePotcT();
    const [mirror, setMirror] = useState(false);
    const [shipPos, setShipPos] = useState<{ col: number; row: number }>({ col: 0, row: 1 });
    const [fleetMessage, setFleetMessage] = useState(
        "Проведи корабль от колонки 1 к колонке 4. Черепа в зеркале — скрытые мачты «Безмолвной Марии»."
    );

    // Deterministic safe row per column [col0=any, col1, col2, col3]
    const safeRows = useMemo<[number, number, number, number]>(
        () =>
            state.coinSpot === "hull"
                ? [1, 0, 2, 1]
                : state.coinSpot === "cabin"
                  ? [1, 2, 0, 2]
                  : [1, 1, 2, 0],
        [state.coinSpot]
    );

    const canTake = state.mapUnlocked && state.pezo.length >= content.pezo.length && state.tearCollected;
    const isCarina = activeCharacter.id === "carina";

    const steerStep = (targetRow: number) => {
        if (state.fleetPassed) return;
        const nextCol = shipPos.col + 1;
        if (safeRows[nextCol] !== targetRow) {
            dispatch({ type: "adjust-debt", delta: 15 });
            setShipPos({ col: 0, row: 1 });
            setFleetMessage(
                t("Удар о призрачную мачту «Безмолвной Марии» в колонке {col}! (+15 лет долга). Отбросило назад.", {
                    col: nextCol + 1,
                })
            );
            playSfx("curse");
            return;
        }
        if (nextCol >= 3) {
            setShipPos({ col: 3, row: targetRow });
            dispatch({ type: "pass-fleet" });
            setFleetMessage(t("Треугольник позади! «Безмолвная Мария» осталась в отражении."));
            playSfx("thunder");
            return;
        }
        setShipPos({ col: nextCol, row: targetRow });
        setFleetMessage(t("Чистая вода (колонка {col}/4). Выбирай следующий курс.", { col: nextCol + 1 }));
        playSfx("click");
    };

    return (
        <SceneShell
            act={5}
            art={<FleetArt mirror={mirror} shipPos={shipPos} safeRows={safeRows} />}
        >
            <div className={styles.statusRow}>
                <span className={styles.chip} data-tone={state.fleetPassed ? "good" : "calm"}>
                    <Eye size={14} />
                    {state.fleetPassed ? t("«Безмолвная Мария» пройдена") : t("Курс: колонка {col}/4", { col: shipPos.col + 1 })}
                </span>
                <span className={styles.chip} data-tone={state.tridentBroken ? "good" : "danger"}>
                    <Skull size={14} />
                    {state.tridentBroken ? t("Все проклятия сняты") : t("Проклятия держат море")}
                </span>
            </div>

            <h3 className={styles.blockTitle}>{t("Навигация сквозь «Безмолвную Марию»")}</h3>
            <div className={styles.mirrorBar}>
                <button
                    type="button"
                    className={styles.button}
                    data-variant={mirror ? "gold" : "ghost"}
                    onClick={() => {
                        setMirror((value) => !value);
                        playSfx("click");
                    }}
                    aria-pressed={mirror}
                >
                    <Eye size={16} />
                    {mirror ? t("Зеркало включено") : t("Включить зеркало воды")}
                </button>
            </div>

            {!state.fleetPassed ? (
                <div className={styles.buttonRow}>
                    {[
                        { row: 0, label: t("В верхний ряд (кол. {col})", { col: shipPos.col + 2 }) },
                        { row: 1, label: t("В средний ряд (кол. {col})", { col: shipPos.col + 2 }) },
                        { row: 2, label: t("В нижний ряд (кол. {col})", { col: shipPos.col + 2 }) },
                    ].map((opt) => (
                        <button
                            key={opt.row}
                            type="button"
                            className={styles.button}
                            data-variant="ghost"
                            disabled={!mirror}
                            onClick={() => steerStep(opt.row)}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            ) : (
                <RewardCard
                    tone="good"
                    icon={<Check size={20} />}
                    title="Дьявольский треугольник пройден"
                    note="«Безмолвная Мария» осталась за кормой. Грот Посейдона открыт."
                />
            )}

            <p className={styles.liveLine} aria-live="polite">
                {t(fleetMessage)}
            </p>

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>{t("Трезубец Посейдона")}</span>
                    <span className={styles.counter}>
                        {state.tridentOwned ? (state.tridentBroken ? t("Сломан") : t("Собран")) : t("В гроте")}
                    </span>
                </div>

                {!state.tridentOwned ? (
                    <button
                        type="button"
                        className={styles.button}
                        data-variant="primary"
                        disabled={!state.fleetPassed || !canTake}
                        onClick={() => {
                            dispatch({ type: "take-trident" });
                            playSfx("thunder");
                        }}
                    >
                        {state.fleetPassed
                            ? canTake
                                ? t("Взять Трезубец Посейдона")
                                : t("Не хватает карты, песо или слезы")
                            : t("Сначала пройди «Безмолвную Марию»")}
                    </button>
                ) : (
                    <div className={styles.tridentPanel} data-broken={state.tridentBroken}>
                        <span className={styles.tridentArt} aria-hidden>
                            <svg viewBox="0 0 48 48" width="32" height="32" fill="none">
                                <path
                                    d="M24 4v40M13 10v10c0 6 5 10 11 10s11-4 11-10V10M13 10l-3 5M24 4l-3 6m3-6 3 6M35 10l3 5"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </span>
                        <div>
                            <strong>
                                {state.tridentBroken
                                    ? t("Трезубец сломан. Проклятия моря развеяны.")
                                    : t("Трезубец собран. Море во власти мёртвых.")}
                            </strong>
                            <p>
                                {state.tridentBroken
                                    ? t("«Летучий голландец» свободен, Салазар смертен, затмение бессильно.")
                                    : t("Пока трезубец цел, проклятия продолжают жить.")}
                            </p>
                            {isCarina ? (
                                <button
                                    type="button"
                                    className={styles.button}
                                    data-variant={state.tridentBroken ? "ghost" : "danger"}
                                    onClick={() => {
                                        if (state.tridentBroken) {
                                            dispatch({ type: "rebuild-trident" });
                                            playSfx("curse");
                                        } else {
                                            dispatch({ type: "break-trident" });
                                            playSfx("thunder");
                                        }
                                    }}
                                >
                                    {state.tridentBroken ? t("Собрать трезубец") : t("Сломать трезубец")}
                                </button>
                            ) : (
                                <div className={styles.lockInline}>
                                    <Lock size={16} />
                                    <span>{t("Сломать может только Карина Смит.")}</span>
                                    <button
                                        type="button"
                                        className={styles.readerButton}
                                        onClick={() => {
                                            dispatch({ type: "set-character", id: "carina" });
                                            playSfx("click");
                                        }}
                                    >
                                        {t("Позвать Карину")}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {state.tridentBroken && state.chalice ? (
                <div className={styles.finalCard}>
                    <strong>{t("Эпилог хроники")}</strong>
                    <p>{content.epilogue[state.chalice].text}</p>
                </div>
            ) : null}
        </SceneShell>
    );
}

/* -------------------------------------------------------------------------- */
/*  Scene router                                                              */
/* -------------------------------------------------------------------------- */

export function ActScene({ act }: { act: number }) {
    switch (act) {
        case 1:
            return <ActOne />;
        case 2:
            return <ActTwo />;
        case 3:
            return <ActThree />;
        case 4:
            return <ActFour />;
        case 5:
            return <ActFive />;
        default:
            return <ActOne />;
    }
}
