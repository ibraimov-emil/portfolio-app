"use client";

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { CHAPTERS, HOUSES, SPELLS, WANDS_BY_ID } from "./data";
import type { HouseId, ToastMessage, ToastTone, WandId } from "./types";

const STORAGE_KEY = "hp-storybook:v1";

interface PersistedState {
    house: HouseId | null;
    wand: WandId;
    points: number;
    readChapters: string[];
    choices: Record<string, number>;
    castSpells: string[];
    mapRevealed: boolean;
    soundOn: boolean;
}

const DEFAULT_STATE: PersistedState = {
    house: null,
    wand: "holly",
    points: 0,
    readChapters: [],
    choices: {},
    castSpells: [],
    mapRevealed: false,
    soundOn: false,
};

export interface Achievement {
    id: string;
    title: string;
    description: string;
}

export const ACHIEVEMENTS: Achievement[] = [
    { id: "sorted", title: "Распределён", description: "Шляпа назвала твой факультет" },
    { id: "first-chapter", title: "Первая страница", description: "Прочитана первая глава" },
    { id: "bookworm", title: "Хранитель истории", description: "Прочитаны все главы" },
    { id: "first-spell", title: "Первое заклинание", description: "Ты произнёс заклинание" },
    { id: "all-spells", title: "Мастер чар", description: "Испробованы все заклинания" },
    { id: "points-100", title: "Сто очков", description: "Набрано 100 очков факультета" },
    { id: "points-150", title: "Легенда Хогвартса", description: "Набрано 150 очков" },
    { id: "map", title: "Шалость удалась", description: "Карта Мародёров раскрыта" },
];

type SoundKind = "click" | "spell" | "success" | "sorted" | "think" | "unlock";

const SOUND_NOTES: Record<SoundKind, number[]> = {
    click: [660],
    spell: [520, 780, 1040],
    success: [523, 659, 784],
    sorted: [392, 523, 659, 784],
    think: [330, 392],
    unlock: [294, 370, 466, 587],
};

interface StorybookContextValue {
    state: PersistedState;
    hydrated: boolean;
    earned: string[];
    toasts: ToastMessage[];
    currentWand: (typeof WANDS_BY_ID)[WandId];
    setHouse: (house: HouseId) => void;
    setWand: (wand: WandId) => void;
    addPoints: (amount: number) => void;
    markChapterRead: (id: string) => void;
    choose: (chapterId: string, option: number, points: number, message: string) => void;
    castSpell: (id: string) => void;
    revealMap: () => void;
    toggleSound: () => void;
    resetProgress: () => void;
    playSound: (kind: SoundKind) => void;
    pushToast: (text: string, tone?: ToastTone) => void;
    dismissToast: (id: number) => void;
}

const StorybookContext = createContext<StorybookContextValue | null>(null);

function sanitize(raw: Partial<PersistedState> | null): PersistedState {
    if (!raw) return DEFAULT_STATE;

    const house =
        raw.house && HOUSES.some((item) => item.id === raw.house) ? raw.house : null;
    const wand =
        raw.wand && raw.wand in WANDS_BY_ID ? raw.wand : DEFAULT_STATE.wand;
    const readChapters = Array.isArray(raw.readChapters)
        ? raw.readChapters.filter((id) => CHAPTERS.some((chapter) => chapter.id === id))
        : [];
    const castSpells = Array.isArray(raw.castSpells)
        ? raw.castSpells.filter((id) => SPELLS.some((spell) => spell.id === id))
        : [];

    return {
        house,
        wand,
        points: typeof raw.points === "number" && raw.points >= 0 ? Math.floor(raw.points) : 0,
        readChapters,
        choices:
            raw.choices && typeof raw.choices === "object" && !Array.isArray(raw.choices)
                ? raw.choices
                : {},
        castSpells,
        mapRevealed: Boolean(raw.mapRevealed),
        soundOn: Boolean(raw.soundOn),
    };
}

export function StorybookProvider({
    children,
    storageKey = STORAGE_KEY,
}: {
    children: React.ReactNode;
    /** Allows isolated persistence in Storybook or tests. */
    storageKey?: string;
}) {
    const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
    const [hydrated, setHydrated] = useState(false);
    const [toasts, setToasts] = useState<ToastMessage[]>([]);

    const stateRef = useRef(state);
    useEffect(() => {
        stateRef.current = state;
    }, [state]);

    const toastId = useRef(0);
    const timers = useRef<Set<number>>(new Set());

    /* ------------------------------- persistence ------------------------------ */

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(storageKey);
            if (raw) {
                setState(sanitize(JSON.parse(raw) as Partial<PersistedState>));
            }
        } catch {
            // Ignore broken or unavailable storage.
        }
        setHydrated(true);
    }, [storageKey]);

    useEffect(() => {
        if (!hydrated) return;
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(state));
        } catch {
            // Storage may be blocked in private mode.
        }
    }, [state, hydrated, storageKey]);

    useEffect(() => {
        const pending = timers.current;
        return () => {
            pending.forEach((id) => window.clearTimeout(id));
        };
    }, []);

    /* --------------------------------- toasts --------------------------------- */

    const dismissToast = useCallback((id: number) => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
    }, []);

    const pushToast = useCallback((text: string, tone: ToastTone = "default") => {
        const id = ++toastId.current;
        setToasts((current) => [...current.slice(-3), { id, text, tone }]);
        const timer = window.setTimeout(() => {
            setToasts((current) => current.filter((toast) => toast.id !== id));
            timers.current.delete(timer);
        }, 4200);
        timers.current.add(timer);
    }, []);

    /* ---------------------------------- sound --------------------------------- */

    const audioRef = useRef<AudioContext | null>(null);

    const playTone = useCallback((kind: SoundKind) => {
        if (typeof window === "undefined") return;
        try {
            const AudioCtor =
                window.AudioContext ||
                (window as Window & { webkitAudioContext?: typeof AudioContext })
                    .webkitAudioContext;
            if (!AudioCtor) return;

            const ctx = audioRef.current ?? new AudioCtor();
            audioRef.current = ctx;
            if (ctx.state === "suspended") void ctx.resume();

            const now = ctx.currentTime;
            const notes = SOUND_NOTES[kind] ?? [440];

            notes.forEach((frequency, index) => {
                const oscillator = ctx.createOscillator();
                const gain = ctx.createGain();
                oscillator.type = kind === "spell" ? "triangle" : "sine";
                oscillator.frequency.setValueAtTime(frequency, now);

                const start = now + index * 0.07;
                gain.gain.setValueAtTime(0, start);
                gain.gain.linearRampToValueAtTime(0.055, start + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.6);

                oscillator.connect(gain);
                gain.connect(ctx.destination);
                oscillator.start(start);
                oscillator.stop(start + 0.62);
            });
        } catch {
            // Audio is a nice-to-have; never break the page because of it.
        }
    }, []);

    const playSound = useCallback(
        (kind: SoundKind) => {
            if (!stateRef.current.soundOn) return;
            playTone(kind);
        },
        [playTone]
    );

    /* --------------------------------- actions -------------------------------- */

    const setHouse = useCallback(
        (house: HouseId) => {
            const meta = HOUSES.find((item) => item.id === house);
            setState((current) => {
                const firstTime = current.house === null;
                return {
                    ...current,
                    house,
                    wand: firstTime ? meta?.defaultWand ?? current.wand : current.wand,
                    points: firstTime ? current.points + 20 : current.points,
                };
            });
            playSound("sorted");
            pushToast(`Распределяющая шляпа: ${meta?.name ?? "Хогвартс"}!`, "magic");
        },
        [playSound, pushToast]
    );

    const setWand = useCallback(
        (wand: WandId) => {
            setState((current) => ({ ...current, wand }));
            playSound("click");
            pushToast(`Палочка: ${WANDS_BY_ID[wand].wood}`, "default");
        },
        [playSound, pushToast]
    );

    const addPoints = useCallback((amount: number) => {
        setState((current) => ({ ...current, points: current.points + amount }));
    }, []);

    const markChapterRead = useCallback((id: string) => {
        setState((current) => {
            if (current.readChapters.includes(id)) return current;
            return {
                ...current,
                readChapters: [...current.readChapters, id],
                points: current.points + 5,
            };
        });
    }, []);

    const choose = useCallback(
        (chapterId: string, option: number, points: number, message: string) => {
            if (stateRef.current.choices[chapterId] !== undefined) return;
            setState((current) => {
                if (current.choices[chapterId] !== undefined) return current;
                return {
                    ...current,
                    choices: { ...current.choices, [chapterId]: option },
                    points: current.points + points,
                };
            });
            playSound("success");
            pushToast(message, "success");
        },
        [playSound, pushToast]
    );

    const castSpell = useCallback(
        (id: string) => {
            if (stateRef.current.castSpells.includes(id)) return;
            setState((current) => {
                if (current.castSpells.includes(id)) return current;
                return {
                    ...current,
                    castSpells: [...current.castSpells, id],
                    points: current.points + 2,
                };
            });
        },
        []
    );

    const revealMap = useCallback(() => {
        if (stateRef.current.mapRevealed) return;
        setState((current) =>
            current.mapRevealed
                ? current
                : { ...current, mapRevealed: true, points: current.points + 5 }
        );
        playSound("unlock");
        pushToast("Торжественно клянусь, что замышляю шалость и только шалость.", "magic");
    }, [playSound, pushToast]);

    const toggleSound = useCallback(() => {
        const next = !stateRef.current.soundOn;
        setState((current) => ({ ...current, soundOn: next }));
        if (next) playTone("success");
    }, [playTone]);

    const resetProgress = useCallback(() => {
        setState(DEFAULT_STATE);
        try {
            window.localStorage.removeItem(STORAGE_KEY);
        } catch {
            // Ignore.
        }
        pushToast("История начата заново. Шляпа уже ждёт.", "warn");
    }, [pushToast]);

    /* ------------------------------- achievements ------------------------------ */

    const earned = useMemo(() => {
        const list: string[] = [];
        if (state.house) list.push("sorted");
        if (state.readChapters.length >= 1) list.push("first-chapter");
        if (state.readChapters.length >= CHAPTERS.length) list.push("bookworm");
        if (state.castSpells.length >= 1) list.push("first-spell");
        if (state.castSpells.length >= SPELLS.length) list.push("all-spells");
        if (state.points >= 100) list.push("points-100");
        if (state.points >= 150) list.push("points-150");
        if (state.mapRevealed) list.push("map");
        return list;
    }, [state]);

    const earnedKey = earned.join("|");
    const notifiedRef = useRef<Set<string> | null>(null);

    useEffect(() => {
        if (!hydrated) return;
        const current = earnedKey ? earnedKey.split("|") : [];
        if (notifiedRef.current === null) {
            notifiedRef.current = new Set(current);
            return;
        }
        const fresh = current.filter((id) => !notifiedRef.current!.has(id));
        notifiedRef.current = new Set(current);
        fresh.forEach((id) => {
            const achievement = ACHIEVEMENTS.find((item) => item.id === id);
            if (achievement) {
                pushToast(`Достижение: ${achievement.title}`, "magic");
                playSound("success");
            }
        });
    }, [hydrated, earnedKey, pushToast, playSound]);

    const value = useMemo<StorybookContextValue>(
        () => ({
            state,
            hydrated,
            earned,
            toasts,
            currentWand: WANDS_BY_ID[state.wand],
            setHouse,
            setWand,
            addPoints,
            markChapterRead,
            choose,
            castSpell,
            revealMap,
            toggleSound,
            resetProgress,
            playSound,
            pushToast,
            dismissToast,
        }),
        [
            state,
            hydrated,
            earned,
            toasts,
            setHouse,
            setWand,
            addPoints,
            markChapterRead,
            choose,
            castSpell,
            revealMap,
            toggleSound,
            resetProgress,
            playSound,
            pushToast,
            dismissToast,
        ]
    );

    return <StorybookContext.Provider value={value}>{children}</StorybookContext.Provider>;
}

export function useStorybook(): StorybookContextValue {
    const context = useContext(StorybookContext);
    if (!context) {
        throw new Error("useStorybook must be used inside StorybookProvider");
    }
    return context;
}
