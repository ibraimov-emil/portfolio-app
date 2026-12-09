"use client";

import {
    useEffect,
    useRef,
    useState,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
} from "react";
import {
    Anchor,
    Check,
    Coins,
    Eye,
    Flame,
    Heart,
    KeyRound,
    Lock,
    Map as MapIcon,
    Moon,
    Skull,
    Sparkles,
    Sword,
    Waves,
} from "lucide-react";
import {
    ACTS,
    CALYPSO_LINES,
    CHARACTERS,
    COIN_SPOTS,
    CREW,
    EPILOGUE,
    MERMAID_STEPS,
    MERMAID_TRUST_GOAL,
    MOONS,
    PEZO,
} from "./data";
import { playSfx } from "./audio";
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
    const meta = ACTS.find((item) => item.id === act);

    if (!meta) {
        return null;
    }

    return (
        <article className={styles.scene} data-act={act}>
            <header className={styles.sceneHead}>
                <div>
                    <span className={styles.sceneKicker}>
                        Акт {meta.roman} · {meta.film}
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
    const { state, dispatch } = useGame();
    const items = PEZO.filter((pezo) => pezo.act === act);

    if (!items.length) {
        return null;
    }

    return (
        <div className={styles.pezoRow}>
            <span className={styles.pezoTitle}>
                <Coins size={14} /> Песо этого акта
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
                {progress > 0 ? holdLabel : label}
            </span>
        </button>
    );
}

function MinusMoon() {
    const { state, dispatch } = useGame();

    return (
        <div className={styles.miniMoon} role="group" aria-label="Фаза луны">
            {MOONS.map((moon) => (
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
    return (
        <div className={styles.rewardCard} data-tone={tone}>
            <span className={styles.rewardIcon} aria-hidden>
                {icon}
            </span>
            <div className={styles.rewardText}>
                <strong>{title}</strong>
                <span>{note}</span>
            </div>
            {children}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*  Act I: coin, moon and skeletons                                           */
/* -------------------------------------------------------------------------- */

function LiveFigure() {
    return (
        <svg viewBox="0 0 64 104" aria-hidden className={styles.figureSvg}>
            <ellipse cx="32" cy="98" rx="19" ry="4" fill="rgba(0,0,0,.35)" />
            <path
                d="M18 96V56c0-13 6-22 14-22s14 9 14 22v40z"
                fill="currentColor"
                opacity=".92"
            />
            <circle cx="32" cy="26" r="11" fill="currentColor" />
            <path d="M16 60h32" stroke="rgba(0,0,0,.35)" strokeWidth="4" />
            <path d="M24 44h16" stroke="rgba(255,255,255,.22)" strokeWidth="3" />
        </svg>
    );
}

function BoneFigure() {
    return (
        <svg viewBox="0 0 64 104" aria-hidden className={styles.figureSvg}>
            <ellipse cx="32" cy="98" rx="19" ry="4" fill="rgba(0,0,0,.35)" />
            <circle cx="32" cy="25" r="11" fill="var(--potc-bone)" />
            <circle cx="28" cy="24" r="2.4" fill="#10201f" />
            <circle cx="36" cy="24" r="2.4" fill="#10201f" />
            <path d="M27 32h10" stroke="#10201f" strokeWidth="2" />
            <path d="M32 36v34" stroke="var(--potc-bone)" strokeWidth="3" />
            <path
                d="M32 42 20 52M32 42l12 10M32 50l-10 10M32 50l10 10M32 58l-8 9M32 58l8 9"
                stroke="var(--potc-bone)"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M32 70 22 96M32 70l10 26M22 78l-8 12M42 78l8 12"
                stroke="var(--potc-bone)"
                strokeWidth="2.8"
                strokeLinecap="round"
            />
        </svg>
    );
}

function PearlArt() {
    return (
        <div className={styles.artSea} data-art="pearl">
            <span className={styles.artMoon} aria-hidden />
            <div className={styles.artStars} aria-hidden>
                {[12, 30, 47, 63, 78, 88].map((left, index) => (
                    <i key={left} style={{ left: `${left}%`, top: `${12 + index * 8}%` }} />
                ))}
            </div>
            <svg viewBox="0 0 420 240" className={styles.shipSvg} aria-hidden>
                <path
                    d="M40 176c34 22 92 30 168 30 82 0 134-8 172-30l-18 24c-38 18-86 26-154 26-66 0-112-8-150-26z"
                    fill="#0a0a07"
                />
                <path d="M86 174h250l-18 22H104z" fill="#241f17" />
                <path d="M198 56v118" stroke="#080806" strokeWidth="6" />
                <path d="M150 84v86" stroke="#080806" strokeWidth="5" />
                <path d="M258 92v78" stroke="#080806" strokeWidth="5" />
                <path d="M198 62c22 10 36 26 36 48-14-6-26-10-36-10z" fill="#4a4231" />
                <path d="M150 92c20 8 30 22 30 40-12-5-22-8-30-8z" fill="#4a4231" />
                <path d="M258 100c-16 8-24 20-24 36 10-4 18-6 24-6z" fill="#4a4231" />
                <path d="M198 60l34-20-6 20z" fill="#080806" />
            </svg>
            <span className={styles.artWave} aria-hidden />
            <span className={styles.artWave2} aria-hidden />
        </div>
    );
}

function ActOne() {
    const { state, dispatch, goldCurseActive, skeletonsVisible } = useGame();
    const [message, setMessage] = useState("");

    const moon = MOONS.find((item) => item.id === state.moon);

    return (
        <SceneShell
            act={1}
            art={
                <div className={styles.artStack}>
                    <PearlArt />
                    <div className={styles.moonCard}>
                        <span className={styles.moonCardGlow} data-phase={state.moon} aria-hidden />
                        <div>
                            <span className={styles.microLabel}>Луна</span>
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
                    {goldCurseActive ? "Проклятие золота активно" : "Проклятие золота снято"}
                </span>
                <span className={styles.chip} data-tone={skeletonsVisible ? "danger" : "calm"}>
                    <Moon size={14} />
                    {skeletonsVisible ? "Команда в костяном облике" : "Команда выглядит живой"}
                </span>
            </div>

            <h3 className={styles.blockTitle}>Найди потерянную монету</h3>
            <p className={styles.bodyText}>
                В сундуке восемьсот восемьдесят одна монета. Одна потерялась на «Чёрной
                жемчужине». Обыщи три места: монета звенит только в одном.
            </p>

            <div className={styles.spotGrid}>
                {COIN_SPOTS.map((spot) => {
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
                                    setMessage("Монета нашлась. Она холоднее воды.");
                                    playSfx("coin");
                                } else {
                                    setMessage(spot.miss);
                                    playSfx("click");
                                }
                            }}
                        >
                            <span className={styles.spotIcon} aria-hidden>
                                {spot.id === "hull" ? (
                                    <Anchor size={20} />
                                ) : spot.id === "cabin" ? (
                                    <MapIcon size={20} />
                                ) : (
                                    <Skull size={20} />
                                )}
                            </span>
                            <strong>{spot.title}</strong>
                            <span>{spot.note}</span>
                        </button>
                    );
                })}
            </div>

            <p className={styles.liveLine} aria-live="polite">
                {message}
            </p>

            {state.coinFound && !state.coinReturned ? (
                <RewardCard
                    icon={<Coins size={22} />}
                    title="Монета ацтекского золота"
                    note="Положи её в сундук на Исла де Муэрта. Это снимет проклятие навсегда."
                >
                    <button
                        type="button"
                        className={styles.button}
                        data-variant="primary"
                        onClick={() => {
                            dispatch({ type: "return-coin" });
                            setMessage("Монета легла в сундук. Скелеты больше не вернутся.");
                            playSfx("curse");
                        }}
                    >
                        Положить в сундук
                    </button>
                </RewardCard>
            ) : null}

            {state.coinReturned ? (
                <RewardCard
                    tone="good"
                    icon={<Check size={22} />}
                    title="Проклятие снято"
                    note="Теперь любая фаза луны показывает живую команду. Проверь: переключи луну на полную."
                />
            ) : null}

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>Проверка луны</span>
                    <MinusMoon />
                </div>
                <div className={styles.crew} data-skeletons={skeletonsVisible}>
                    {CREW.map((name) => (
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
/*  Act II: flipped ship, liar dice and duel                                  */
/* -------------------------------------------------------------------------- */

const DICE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

function rollDie() {
    return 1 + Math.floor(Math.random() * 6);
}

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
                        fill="#0a0a07"
                    />
                    <path d="M92 174h244l-18 22H110z" fill="#241f17" />
                    <path d="M206 46v122" stroke="#080806" strokeWidth="7" />
                    <path d="M152 78v90" stroke="#080806" strokeWidth="5" />
                    <path d="M262 86v82" stroke="#080806" strokeWidth="5" />
                    <path d="M206 54c24 12 38 28 38 52-14-6-26-10-38-10z" fill="#4a4231" />
                    <path d="M152 88c20 8 30 22 30 42-12-5-22-8-30-8z" fill="#4a4231" />
                    <path d="M262 96c-18 8-28 20-28 38 11-4 20-6 28-6z" fill="#4a4231" />
                    <path d="M206 50l36-22-8 22z" fill="#080806" />
                    <path
                        d="M30 150c40-8 60 10 100 2s60 8 100 0 60 8 100 0"
                        fill="none"
                        stroke="rgba(176,138,82,.35)"
                        strokeWidth="3"
                    />
                </svg>
            </div>
            {angle > 90 ? <span className={styles.flipChestGlow} aria-hidden /> : null}
        </div>
    );
}

function ActTwo() {
    const { state, dispatch } = useGame();

    const [angle, setAngle] = useState(state.chestFlipped ? 180 : 0);
    const [dragging, setDragging] = useState(false);
    const drag = useRef<{ startX: number; base: number } | null>(null);

    const [round, setRound] = useState(0);
    const [wins, setWins] = useState(0);
    const [stage, setStage] = useState<"idle" | "shells" | "dice" | "done">("idle");
    const [ball, setBall] = useState(0);
    const [shuffling, setShuffling] = useState(false);
    const [reveal, setReveal] = useState(false);
    const [picked, setPicked] = useState<number | null>(null);
    const [dice, setDice] = useState<[number, number] | null>(null);
    const [claim, setClaim] = useState(8);
    const [gameMessage, setGameMessage] = useState("Джонс ждёт ставку. Начни раунд.");
    const timers = useRef<number[]>([]);
    const duelTimers = useRef<number[]>([]);

    const [duelOn, setDuelOn] = useState(false);
    const [cue, setCue] = useState(false);
    const [hits, setHits] = useState(0);
    const [duelMessage, setDuelMessage] = useState("Призрачный капитан ждёт на обломках.");
    const duelAlive = useRef(false);

    useEffect(() => {
        setAngle(state.chestFlipped ? 180 : 0);
    }, [state.chestFlipped]);

    useEffect(
        () => () => {
            timers.current.forEach((id) => window.clearTimeout(id));
            duelTimers.current.forEach((id) => window.clearTimeout(id));
            duelAlive.current = false;
        },
        []
    );

    const later = (fn: () => void, delay: number) => {
        const id = window.setTimeout(fn, delay);
        timers.current.push(id);
        return id;
    };

    const duelLater = (fn: () => void, delay: number) => {
        const id = window.setTimeout(fn, delay);
        duelTimers.current.push(id);
        return id;
    };

    const clearDuelTimers = () => {
        duelTimers.current.forEach((id) => window.clearTimeout(id));
        duelTimers.current = [];
    };

    const resetGame = (intro = "Джонс приподнимает напёрсток. Запомни, где кость.") => {
        setPicked(null);
        setDice(null);
        setStage("shells");
        setReveal(true);
        setShuffling(true);
        setGameMessage(intro);
        setBall(Math.floor(Math.random() * 3));
        later(() => {
            setReveal(false);
        }, 1400);
        later(() => {
            setShuffling(false);
            setGameMessage("Где кость? Выбери напёрсток.");
        }, 2400);
    };

    const startGame = () => {
        setRound(0);
        setWins(0);
        resetGame();
    };

    const nextRound = (intro: string) => {
        setRound((value) => value + 1);
        resetGame(intro);
    };

    const pickCup = (index: number) => {
        if (stage !== "shells" || shuffling || picked !== null) {
            return;
        }
        setPicked(index);
        playSfx("click");

        if (index !== ball) {
            setGameMessage("Не та чашка. Джонс забирает раунд и тасует заново.");
            later(() => {
                if (round >= 2) {
                    setStage("done");
                    setGameMessage(
                        `Три раунда позади, побед ${wins} из 2. Джонс согласен на реванш.`
                    );
                    return;
                }
                nextRound(`Раунд ${round + 2}. Смотри внимательнее.`);
            }, 1300);
            return;
        }

        const first = rollDie();
        const second = rollDie();
        setDice([first, second]);
        setClaim(6 + Math.floor(Math.random() * 4));
        setStage("dice");
        setGameMessage("Кость твоя. Теперь кости Джонса: верю или не верю?");
    };

    const callBet = (believe: boolean) => {
        if (stage !== "dice" || !dice) {
            return;
        }
        const total = dice[0] + dice[1];
        const truth = total >= claim;
        const correct = believe === truth;
        const nextWins = wins + (correct ? 1 : 0);
        playSfx(correct ? "coin" : "curse");
        setWins(nextWins);
        setStage("done");
        setGameMessage(
            correct
                ? `Верно: на костях ${total}. Раунд твой (${nextWins}/2).`
                : `Ты ошибся: на костях ${total} при ставке ${claim}. Раунд Джонса.`
        );

        later(() => {
            if (nextWins >= 2) {
                dispatch({ type: "win-key" });
                setGameMessage("Ключ от сундука твой. Джонс отдаёт его без улыбки.");
                playSfx("coin");
                return;
            }
            if (round >= 2) {
                setGameMessage("Три раунда позади, но двух побед нет. Джонс предлагает реванш.");
                return;
            }
            nextRound(`Раунд ${round + 2}. Джонс снова тасует напёрстки.`);
        }, 1300);
    };

    const scheduleCue = () => {
        if (!duelAlive.current) {
            return;
        }
        setCue(false);
        setDuelMessage("Слушай свист клинка...");
        duelLater(() => {
            if (!duelAlive.current) {
                return;
            }
            setCue(true);
            setDuelMessage("Удар! Парируй!");
            duelLater(() => {
                if (!duelAlive.current) {
                    return;
                }
                setCue(false);
                setDuelMessage("Слишком поздно. Призрак заносит клинок снова.");
                scheduleCue();
            }, 900);
        }, 900 + Math.random() * 1300);
    };

    const startDuel = () => {
        if (state.swordWon) {
            return;
        }
        clearDuelTimers();
        duelAlive.current = true;
        setDuelOn(true);
        setHits(0);
        scheduleCue();
    };

    const parry = () => {
        if (!cue || !duelAlive.current) {
            return;
        }
        clearDuelTimers();
        const next = hits + 1;
        setHits(next);
        setCue(false);
        playSfx("sword");
        if (next >= 3) {
            duelAlive.current = false;
            setDuelMessage("Третий удар. Меч Кровавой Мэри выходит из обломков.");
            dispatch({ type: "win-sword" });
            return;
        }
        setDuelMessage(`Парировано: ${next}/3. Держи клинок.`);
        duelLater(scheduleCue, 650);
    };

    const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (state.chestFlipped) {
            return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { startX: event.clientX, base: angle };
        setDragging(true);
    };

    const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!drag.current) {
            return;
        }
        const next = Math.max(
            0,
            Math.min(180, drag.current.base + (event.clientX - drag.current.startX) * 0.9)
        );
        setAngle(next);
    };

    const onPointerUp = () => {
        if (!drag.current) {
            return;
        }
        drag.current = null;
        setDragging(false);
        if (angle > 90) {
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
                        Потяни корабль в сторону или нажми кнопку. После переворота под килем
                        покажется сундук.
                    </p>
                </div>
            }
        >
            <div className={styles.statusRow}>
                <span className={styles.chip} data-tone={state.chestFlipped ? "good" : "calm"}>
                    <Anchor size={14} />
                    {state.chestFlipped ? "Корабль перевёрнут" : "Корабль стоит килем вверх"}
                </span>
                <span className={styles.chip} data-tone={state.chestKeyWon ? "good" : "danger"}>
                    <KeyRound size={14} />
                    {state.chestKeyWon ? "Ключ выигран" : "Ключ у Джонса"}
                </span>
                <span className={styles.chip} data-tone={state.heartTaken ? "good" : "calm"}>
                    <Heart size={14} />
                    {state.heartTaken ? "Сердце в шкатулке" : "Сундук закрыт"}
                </span>
            </div>

            <button
                type="button"
                className={styles.button}
                data-variant="primary"
                disabled={state.chestFlipped}
                onClick={() => {
                    dispatch({ type: "flip-chest" });
                    setAngle(180);
                    playSfx("thunder");
                }}
            >
                {state.chestFlipped ? "Корабль уже перевёрнут" : "Перевернуть корабль"}
            </button>

            {state.chestFlipped ? (
                <div className={styles.chestPanel} data-open={state.heartTaken}>
                    <div className={styles.chestArt} aria-hidden>
                        <span className={styles.chestLid} />
                        <span className={styles.chestBody} />
                        <span className={styles.chestLock}>{state.heartTaken ? "◆" : "◈"}</span>
                    </div>
                    <div className={styles.chestText}>
                        <strong>
                            {state.heartTaken
                                ? "Сундук пуст. Сердце у тебя."
                                : state.chestKeyWon
                                  ? "Ключ подходит. Сундук открыт."
                                  : "Замок держит. Нужен ключ из игры Джонса."}
                        </strong>
                        <span>
                            {state.heartTaken
                                ? "Стук сердца слышно даже сквозь палубу."
                                : "Ключ нельзя найти или выковать. Только выиграть."}
                        </span>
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
                                Открыть сундук и забрать сердце
                            </button>
                        ) : null}
                        {state.heartTaken ? (
                            <span className={styles.heartBadge}>
                                <Heart size={16} /> Сердце Джонса
                            </span>
                        ) : null}
                    </div>
                </div>
            ) : null}

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>Игра «верю не верю»</span>
                    <span className={styles.counter}>
                        Победы: {wins}/2 · Раунд {Math.min(round + 1, 3)}/3
                    </span>
                </div>

                {state.chestKeyWon ? (
                    <RewardCard
                        tone="good"
                        icon={<KeyRound size={22} />}
                        title="Ключ от сундука мертвеца"
                        note="Джонс проиграл честно. Почти честно."
                    />
                ) : (
                    <div className={styles.gamePanel}>
                        <p className={styles.gameMessage} aria-live="polite">
                            {gameMessage}
                        </p>

                        {stage === "idle" ? (
                            <button
                                type="button"
                                className={styles.button}
                                data-variant="primary"
                                onClick={startGame}
                            >
                                Начать игру
                            </button>
                        ) : null}

                        {stage === "shells" ? (
                            <div className={styles.cups} data-shuffling={shuffling}>
                                {[0, 1, 2].map((index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        className={styles.cup}
                                        aria-label={`Напёрсток ${index + 1}`}
                                        disabled={shuffling}
                                        onClick={() => pickCup(index)}
                                    >
                                        <span className={styles.cupShell} aria-hidden />
                                        {(reveal || picked !== null) && ball === index ? (
                                            <span className={styles.cupBall} aria-hidden>
                                                ●
                                            </span>
                                        ) : null}
                                    </button>
                                ))}
                            </div>
                        ) : null}

                        {stage === "dice" && dice ? (
                            <div className={styles.dicePanel}>
                                <div className={styles.diceRow}>
                                    <span className={styles.die} data-covered="true" aria-label="Кость накрыта">
                                        ?
                                    </span>
                                    <span className={styles.die} data-covered="true" aria-label="Кость накрыта">
                                        ?
                                    </span>
                                </div>
                                <p className={styles.bodyText}>
                                    Джонс встряхнул кости и накрыл их ладонью. Он заявляет:
                                    сумма не меньше <strong>{claim}</strong>. Кости ещё не
                                    вскрыты.
                                </p>
                                <div className={styles.buttonRow}>
                                    <button
                                        type="button"
                                        className={styles.button}
                                        data-variant="gold"
                                        onClick={() => callBet(true)}
                                    >
                                        Верю
                                    </button>
                                    <button
                                        type="button"
                                        className={styles.button}
                                        data-variant="ghost"
                                        onClick={() => callBet(false)}
                                    >
                                        Не верю
                                    </button>
                                </div>
                                <p className={styles.hintLine}>
                                    Подсказка Барбоссы: у Джонса дёргается щупальце, когда он
                                    блефует. Но кости всё равно решают.
                                </p>
                            </div>
                        ) : null}

                        {stage === "done" && dice ? (
                            <div className={styles.diceRow}>
                                <span className={styles.die} aria-label={`Кость ${dice[0]}`}>
                                    {DICE_FACES[dice[0] - 1]}
                                </span>
                                <span className={styles.die} aria-label={`Кость ${dice[1]}`}>
                                    {DICE_FACES[dice[1] - 1]}
                                </span>
                                <span className={styles.diceTotal}>{dice[0] + dice[1]}</span>
                            </div>
                        ) : null}

                        {stage === "done" && wins < 2 ? (
                            <button
                                type="button"
                                className={styles.button}
                                data-variant="ghost"
                                onClick={startGame}
                            >
                                Реванш
                            </button>
                        ) : null}
                    </div>
                )}
            </div>

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>Дуэль за меч</span>
                    <span className={styles.counter}>Парирования: {hits}/3</span>
                </div>

                {state.swordWon ? (
                    <RewardCard
                        tone="good"
                        icon={<Sword size={22} />}
                        title="Меч Кровавой Мэри"
                        note="Оригинальный артефакт страницы. Рубит оковы карты в третьем акте."
                    />
                ) : (
                    <div className={styles.duelPanel}>
                        <p className={styles.gameMessage} aria-live="polite">
                            {duelMessage}
                        </p>
                        {!duelOn ? (
                            <button
                                type="button"
                                className={styles.button}
                                data-variant="primary"
                                onClick={startDuel}
                            >
                                Начать дуэль
                            </button>
                        ) : (
                            <button
                                type="button"
                                className={styles.parryButton}
                                data-cue={cue}
                                disabled={!cue}
                                onClick={parry}
                            >
                                <Sword size={20} />
                                {cue ? "Парировать!" : "Ждать удар"}
                            </button>
                        )}
                    </div>
                )}
            </div>

            <PezoRow act={2} />
        </SceneShell>
    );
}

/* -------------------------------------------------------------------------- */
/*  Act III: map, nine pieces of eight and Calypso                            */
/* -------------------------------------------------------------------------- */

function MapArt({ readable }: { readable: boolean }) {
    return (
        <div className={styles.mapArt} data-readable={readable}>
            <div className={styles.mapBook} aria-hidden>
                <span className={styles.mapSpine} />
                <span className={styles.mapPages} />
                <div className={styles.mapCover}>
                    <span className={styles.mapCoverFrame} />
                    <svg className={styles.mapStars} viewBox="0 0 240 300" preserveAspectRatio="none">
                        <g className={styles.mapConstellation}>
                            <path d="M34 220 L58 176 L92 188 L112 134 L146 150 L170 86 L208 104" />
                            <path d="M58 176 L76 96 L112 134" />
                            <path d="M146 150 L160 206 L198 198 L208 104" />
                            <path d="M92 188 L98 246 L160 206" />
                            <path d="M112 134 L146 150 L170 86" />
                        </g>
                        <g className={styles.mapStarDots}>
                            <circle cx="34" cy="220" r="2.4" />
                            <circle cx="58" cy="176" r="1.8" />
                            <circle cx="76" cy="96" r="2.2" />
                            <circle cx="92" cy="188" r="1.6" />
                            <circle cx="112" cy="134" r="2.8" />
                            <circle cx="146" cy="150" r="1.7" />
                            <circle cx="160" cy="206" r="2.1" />
                            <circle cx="170" cy="86" r="2.5" />
                            <circle cx="198" cy="198" r="1.6" />
                            <circle cx="208" cy="104" r="2.2" />
                            <circle cx="98" cy="246" r="1.5" />
                        </g>
                    </svg>
                    <span className={styles.mapRuby}>
                        <i />
                    </span>
                    <span className={styles.mapCoverTitle}>
                        Которую
                        <br />
                        <em>мужу</em> не прочесть
                    </span>
                    <span className={styles.mapCoverFooter}>Рубин · звёздная карта</span>
                </div>
            </div>
            <div className={styles.mapText} data-visible={readable}>
                {readable ? (
                    <>
                        <span>Мальстрём · девять песо · грот трезубца</span>
                        <span>Флот Салазара виден только в отражении</span>
                    </>
                ) : (
                    <>
                        <span>Рубин помнит небо</span>
                        <span>но молчит для мужчины</span>
                    </>
                )}
            </div>
        </div>
    );
}

function ActThree() {
    const { state, dispatch, activeCharacter } = useGame();
    const hasAllPezo = state.pezo.length >= PEZO.length;
    const women = CHARACTERS.filter((character) => character.female).slice(0, 5);

    return (
        <SceneShell
            act={3}
            art={
                <div className={styles.artStack}>
                    <MapArt readable={activeCharacter.female} />
                    <div className={styles.mapReader}>
                        <Eye size={16} />
                        <span>
                            Читает: <strong>{activeCharacter.name}</strong> ·{" "}
                            {activeCharacter.female ? "карта открыта" : "карта молчит"}
                        </span>
                    </div>
                </div>
            }
        >
            <div className={styles.statusRow}>
                <span className={styles.chip} data-tone={state.mapUnlocked ? "good" : "danger"}>
                    <MapIcon size={14} />
                    {state.mapUnlocked ? "Замок на книжке разрублен" : "Книжка заперта рубином"}
                </span>
                <span className={styles.chip} data-tone={hasAllPezo ? "good" : "calm"}>
                    <Coins size={14} />
                    Песо: {state.pezo.length}/9
                </span>
                <span className={styles.chip} data-tone={state.calypsoSummoned ? "good" : "calm"}>
                    <Flame size={14} />
                    {state.calypsoSummoned ? "Калипсо вызвана" : "Жаровня холодна"}
                </span>
            </div>

            <h3 className={styles.blockTitle}>Которую мужу не прочесть</h3>
            {!activeCharacter.female ? (
                <div className={styles.lockPanel}>
                    <Lock size={20} />
                    <div>
                        <strong>Текст рассыпается на символы.</strong>
                        <p>
                            Нужен женский персонаж: Элизабет, Тиа Дальма, Анжелика, Карина
                            или Сирена. Выбери спутницу прямо здесь.
                        </p>
                    </div>
                </div>
            ) : (
                <p className={styles.bodyText}>
                    Рубин на переплёте вспыхивает, и звёздная карта проступает на коже.
                    Линия ведёт через мальстрём к гроту, где лежит трезубец Посейдона.
                    Последняя строка пока пуста.
                </p>
            )}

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
                        icon={<MapIcon size={22} />}
                        title="Карта открыта"
                        note="Звёздная карта на рубине проявила маршрут к мальстрёму и гроту трезубца."
                    />
                ) : (
                    <button
                        type="button"
                        className={styles.button}
                        data-variant="primary"
                        disabled={!state.swordWon}
                        onClick={() => {
                            dispatch({ type: "unlock-map" });
                            playSfx("sword");
                        }}
                    >
                        {state.swordWon
                            ? "Разрубить замок на книжке мечом"
                            : "Нужен меч Кровавой Мэри"}
                    </button>
                )
            ) : null}

            <PezoRow act={3} />

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>Костёр Калипсо</span>
                    <span className={styles.counter}>{state.pezo.length}/9 песо</span>
                </div>
                {state.calypsoSummoned ? (
                    <div className={styles.calypso}>
                        {CALYPSO_LINES.map((line) => (
                            <p key={line}>{line}</p>
                        ))}
                    </div>
                ) : (
                    <>
                        <p className={styles.bodyText}>
                            Девять песо пиратских лордов лежат в трёх первых актах. Когда
                            все девять окажутся в жаровне, море ответит.
                        </p>
                        <HoldButton
                            label={hasAllPezo ? "Сжечь девять песо" : "Не хватает песо"}
                            holdLabel="Жаровня разгорается..."
                            duration={1600}
                            disabled={!hasAllPezo}
                            tone="danger"
                            onComplete={() => {
                                dispatch({ type: "summon-calypso" });
                                playSfx("thunder");
                            }}
                        />
                    </>
                )}
            </div>

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>Мальстрём</span>
                    <span className={styles.counter}>
                        {state.maelstromPassed ? "Пройден" : "Курс не взят"}
                    </span>
                </div>
                {state.maelstromPassed ? (
                    <RewardCard
                        tone="good"
                        icon={<Waves size={22} />}
                        title="Мальстрём пройден"
                        note="«Жемчужина» вышла к гроту. Впереди источник и две чаши."
                    />
                ) : (
                    <>
                        <p className={styles.bodyText}>
                            Удерживай штурвал, пока воронка не вытолкнет корабль. Кнопка
                            работает и пальцем, и мышью.
                        </p>
                        <HoldButton
                            label="Держать штурвал"
                            holdLabel="Воронка тянет вниз..."
                            duration={3200}
                            disabled={!state.calypsoSummoned}
                            tone="sea"
                            onComplete={() => {
                                dispatch({ type: "pass-maelstrom" });
                                playSfx("thunder");
                            }}
                        />
                    </>
                )}
            </div>
        </SceneShell>
    );
}

/* -------------------------------------------------------------------------- */
/*  Act IV: mermaid tear and two chalices                                     */
/* -------------------------------------------------------------------------- */

function GrottoArt({ tear, chalice }: { tear: boolean; chalice: string | null }) {
    return (
        <div className={styles.artGrotto}>
            <span className={styles.grottoWater} aria-hidden />
            <svg viewBox="0 0 420 260" className={styles.grottoSvg} aria-hidden>
                <path d="M0 200c60-18 110 12 170 0s110-24 170-6 80 10 80 10v56H0z" fill="#0b0f0d" />
                <path d="M30 200c30-46 60-70 96-70s60 30 72 70z" fill="#111712" />
                <path d="M290 200c14-40 40-64 70-64s44 28 52 64z" fill="#111712" />
                <path
                    d="M210 40v96M190 60l20 18 20-18M198 90h24"
                    stroke="rgba(232,223,200,.5)"
                    strokeWidth="3"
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
    const { state, dispatch } = useGame();
    const [step, setStep] = useState(0);
    const [reply, setReply] = useState("");
    const [wrong, setWrong] = useState(false);

    const current = MERMAID_STEPS[Math.min(step, MERMAID_STEPS.length - 1)];
    const trust = state.mermaidTrust;

    return (
        <SceneShell
            act={4}
            art={<GrottoArt tear={state.tearCollected} chalice={state.chalice} />}
        >
            <div className={styles.statusRow}>
                <span className={styles.chip} data-tone={trust >= MERMAID_TRUST_GOAL ? "good" : "calm"}>
                    Доверие сирены: {trust}/3
                </span>
                <span className={styles.chip} data-tone={state.tearCollected ? "good" : "calm"}>
                    {state.tearCollected ? "Слеза получена" : "Слеза ещё не пролита"}
                </span>
                <span className={styles.chip} data-tone={state.chalice ? "good" : "calm"}>
                    {state.chalice === "tear"
                        ? "Выбрана чаша со слезой"
                        : state.chalice === "empty"
                          ? "Выбрана пустая чаша"
                          : "Чаши ждут выбора"}
                </span>
            </div>

            <h3 className={styles.blockTitle}>Сирена у источника</h3>
            {!state.tearCollected && step < MERMAID_STEPS.length ? (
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
                                        setStep((value) => Math.min(MERMAID_STEPS.length, value + 1));
                                        setReply(option.reply);
                                        setWrong(false);
                                        playSfx("tear");
                                    } else {
                                        setReply(option.reply);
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

            {!state.tearCollected && step >= MERMAID_STEPS.length ? (
                <p className={styles.bodyText}>
                    Сирена молчит и держит ладонь открытой. Слеза уже выступила — её
                    нужно принять, а не выпросить.
                </p>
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
                    Принять слезу сирены
                </button>
            ) : null}

            {state.tearCollected ? (
                <RewardCard
                    tone="good"
                    icon={<Sparkles size={22} />}
                    title="Слеза сирены"
                    note="Капля проявила последнюю строку карты: координаты грота трезубца."
                />
            ) : null}

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>Две чаши источника</span>
                    <span className={styles.counter}>Выбор влияет на эпилог</span>
                </div>
                <div className={styles.chaliceGrid}>
                    <button
                        type="button"
                        className={styles.chaliceCard}
                        data-chosen={state.chalice === "tear"}
                        disabled={!state.tearCollected}
                        onClick={() => {
                            dispatch({ type: "choose-chalice", chalice: "tear" });
                            playSfx("tear");
                        }}
                    >
                        <span className={styles.chaliceIcon} aria-hidden>
                            <span className={styles.chaliceShape} data-filled data-chosen={state.chalice === "tear"}>
                                <i />
                            </span>
                        </span>
                        <strong>Чаша со слезой</strong>
                        <span>Молодость, светлый эпилог и капля моря на дне.</span>
                    </button>
                    <button
                        type="button"
                        className={styles.chaliceCard}
                        data-chosen={state.chalice === "empty"}
                        disabled={!state.tearCollected}
                        onClick={() => {
                            dispatch({ type: "choose-chalice", chalice: "empty" });
                            playSfx("heart");
                        }}
                    >
                        <span className={styles.chaliceIcon} aria-hidden>
                            <span className={styles.chaliceShape} data-chosen={state.chalice === "empty"}>
                                <i />
                            </span>
                        </span>
                        <strong>Пустая чаша</strong>
                        <span>Часы жизни, тяжёлый свет и вопрос без ответа.</span>
                    </button>
                </div>
                {!state.tearCollected ? (
                    <p className={styles.hintLine}>
                        Чаши откроются, когда сирена доверится тебе и отдаст слезу.
                    </p>
                ) : null}
                {state.chalice ? (
                    <div className={styles.epilogueCard} data-tone={state.chalice}>
                        <strong>{EPILOGUE[state.chalice].title}</strong>
                        <p>{EPILOGUE[state.chalice].text}</p>
                    </div>
                ) : null}
            </div>
        </SceneShell>
    );
}

/* -------------------------------------------------------------------------- */
/*  Act V: mirror fleet and the trident                                       */
/* -------------------------------------------------------------------------- */

function FleetArt({ mirror, passed }: { mirror: boolean; passed: boolean }) {
    return (
        <div className={styles.artFleet} data-mirror={mirror} data-passed={passed}>
            <span className={styles.fleetMoon} aria-hidden />
            <div className={styles.fleetGhosts} aria-hidden>
                {[16, 42, 68].map((left, index) => (
                    <span
                        key={left}
                        className={styles.ghostShip}
                        style={{ left: `${left}%`, top: `${18 + index * 14}%` }}
                    >
                        <svg viewBox="0 0 120 80">
                            <path d="M10 56h100l-10 12H22z" fill="currentColor" />
                            <path d="M60 8v46M34 22v34M86 26v30" stroke="currentColor" strokeWidth="4" />
                            <path d="M60 12c12 6 20 14 20 26-7-3-13-5-20-5z" fill="currentColor" />
                        </svg>
                    </span>
                ))}
            </div>
            <span className={styles.fleetWater} aria-hidden />
            <span className={styles.fleetReflection} aria-hidden />
        </div>
    );
}

function ActFive() {
    const { state, dispatch, activeCharacter } = useGame();
    const [mirror, setMirror] = useState(false);
    const [fleetMessage, setFleetMessage] = useState(
        "Включи зеркало: только в отражении видно, где проходят мачты."
    );

    const canTake = state.mapUnlocked && state.pezo.length >= PEZO.length && state.tearCollected;
    const isCarina = activeCharacter.id === "carina";

    return (
        <SceneShell
            act={5}
            art={<FleetArt mirror={mirror} passed={state.fleetPassed} />}
        >
            <div className={styles.statusRow}>
                <span className={styles.chip} data-tone={state.fleetPassed ? "good" : "calm"}>
                    <Eye size={14} />
                    {state.fleetPassed ? "Флот Салазара пройден" : "Флот в отражении"}
                </span>
                <span className={styles.chip} data-tone={state.tridentOwned ? "good" : "calm"}>
                    <Waves size={14} />
                    {state.tridentOwned
                        ? state.tridentBroken
                            ? "Трезубец сломан"
                            : "Трезубец собран"
                        : "Трезубец не найден"}
                </span>
                <span className={styles.chip} data-tone={state.tridentBroken ? "good" : "danger"}>
                    <Skull size={14} />
                    {state.tridentBroken ? "Все проклятия сняты" : "Проклятия держат море"}
                </span>
            </div>

            <h3 className={styles.blockTitle}>Проход сквозь флот Салазара</h3>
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
                    {mirror ? "Зеркало включено" : "Включить зеркало"}
                </button>
                <span className={styles.hintLine}>
                    Безопасен проход, где в отражении нет мачты.
                </span>
            </div>

            {!state.fleetPassed ? (
                <div className={styles.gapGrid}>
                    {[0, 1, 2].map((index) => (
                        <button
                            key={index}
                            type="button"
                            className={styles.gap}
                            data-safe={index === 1}
                            disabled={!mirror}
                            onClick={() => {
                                if (index === 1) {
                                    dispatch({ type: "pass-fleet" });
                                    setFleetMessage("Проход найден. Флот остаётся позади, в отражении.");
                                    playSfx("thunder");
                                } else {
                                    setFleetMessage("Призрачная мачта проходит сквозь корпус. Ищи другой проход.");
                                    playSfx("curse");
                                }
                            }}
                        >
                            <span className={styles.gapMast} aria-hidden>
                                {index === 1 ? "◇" : "┼"}
                            </span>
                            <strong>Проход {index + 1}</strong>
                            <span>{index === 1 ? "Чистое отражение" : "Тень мачты"}</span>
                        </button>
                    ))}
                </div>
            ) : (
                <RewardCard
                    tone="good"
                    icon={<Check size={22} />}
                    title="Флот пройден"
                    note="«Молчаливая Мария» осталась в зеркале. Грот трезубца открыт."
                />
            )}
            <p className={styles.liveLine} aria-live="polite">
                {fleetMessage}
            </p>

            <div className={styles.subBlock}>
                <div className={styles.subHead}>
                    <span className={styles.microLabel}>Трезубец Посейдона</span>
                    <span className={styles.counter}>
                        {state.tridentOwned ? (state.tridentBroken ? "Сломан" : "Собран") : "В гроте"}
                    </span>
                </div>

                {!state.tridentOwned ? (
                    <>
                        <p className={styles.bodyText}>
                            Трезубец лежит на постаменте. Взять его может любой, но сломать
                            способна только Карина: она читает звёзды и знает, где проходит
                            трещина.
                        </p>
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
                                    ? "Взять трезубец"
                                    : "Не хватает карты, песо или слезы"
                                : "Сначала пройди флот"}
                        </button>
                    </>
                ) : (
                    <div className={styles.tridentPanel} data-broken={state.tridentBroken}>
                        <span className={styles.tridentArt} aria-hidden>
                            ⚡
                        </span>
                        <div>
                            <strong>
                                {state.tridentBroken
                                    ? "Трезубец сломан. Проклятия сняты."
                                    : "Трезубец собран. Проклятия вернулись."}
                            </strong>
                            <p>
                                {state.tridentBroken
                                    ? "Голландец свободен, источник погас, скелеты не поднимаются даже на затмении."
                                    : "Собранный трезубец снова держит море в зелёном свете. Это игровое эхо проклятий."}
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
                                    {state.tridentBroken ? "Собрать трезубец" : "Сломать трезубец"}
                                </button>
                            ) : (
                                <div className={styles.lockInline}>
                                    <Lock size={16} />
                                    <span>Сломать может только Карина Смит.</span>
                                    <button
                                        type="button"
                                        className={styles.readerButton}
                                        onClick={() => {
                                            dispatch({ type: "set-character", id: "carina" });
                                            playSfx("click");
                                        }}
                                    >
                                        Позвать Карину
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {state.tridentBroken && state.chalice ? (
                <div className={styles.finalCard}>
                    <strong>Эпилог</strong>
                    <p>{EPILOGUE[state.chalice].text}</p>
                    <p>
                        Переключатель проклятий остаётся на палубе: собери трезубец, чтобы
                        вернуть призраков, или сломай его снова.
                    </p>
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
