"use client";

import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useReducer,
    useState,
    type Dispatch,
    type ReactNode,
} from "react";
import { getLocale } from "@/lib/locale";
import {
    CHARACTERS,
    COIN_SPOTS,
    MOONS,
    PEZO,
    type CharacterMeta,
    type CoinSpotId,
    type MoonPhase,
} from "./data";
import { getPotcContent, type PotcContent } from "./content";

export const POTC_STORAGE_KEY = "potc:voyage:v1";
export const MERMAID_TRUST_GOAL = 3;

export type ChaliceChoice = "tear" | "empty" | null;

export interface PotcState {
    version: 1;
    activeAct: number;
    characterId: string;
    moon: MoonPhase;
    coinSpot: CoinSpotId;
    coinFound: boolean;
    bloodPaid: boolean;
    coinReturned: boolean;
    debtYears: number;
    chestFlipped: boolean;
    chestKeyWon: boolean;
    heartTaken: boolean;
    swordWon: boolean;
    mapUnlocked: boolean;
    pezo: string[];
    calypsoSummoned: boolean;
    maelstromPassed: boolean;
    fleetPassed: boolean;
    mermaidTrust: number;
    tearCollected: boolean;
    chalice: ChaliceChoice;
    tridentOwned: boolean;
    tridentBroken: boolean;
    easterEggs: string[];
    achievements: string[];
    miles: number;
}

export function createInitialState(randomizeSpot = false): PotcState {
    const spot = randomizeSpot
        ? COIN_SPOTS[Math.floor(Math.random() * COIN_SPOTS.length)].id
        : "cabin";

    return {
        version: 1,
        activeAct: 1,
        characterId: "jack",
        moon: "new",
        coinSpot: spot,
        coinFound: false,
        bloodPaid: false,
        coinReturned: false,
        debtYears: 100,
        chestFlipped: false,
        chestKeyWon: false,
        heartTaken: false,
        swordWon: false,
        mapUnlocked: false,
        pezo: [],
        calypsoSummoned: false,
        maelstromPassed: false,
        fleetPassed: false,
        mermaidTrust: 0,
        tearCollected: false,
        chalice: null,
        tridentOwned: false,
        tridentBroken: false,
        easterEggs: [],
        achievements: [],
        miles: 0,
    };
}

const ACHIEVEMENT_CHECKS: { text: string; done: (state: PotcState) => boolean }[] = [
    { text: "Монета вернулась в сундук", done: (s) => s.coinReturned },
    { text: "«Голландец» перевёрнут", done: (s) => s.chestFlipped },
    { text: "Джонс обыгран в кости", done: (s) => s.chestKeyWon },
    { text: "Сердце в шкатулке", done: (s) => s.heartTaken },
    { text: "Меч Тритона добыт", done: (s) => s.swordWon },
    { text: "Карта «Которую мужу не прочесть» открыта", done: (s) => s.mapUnlocked },
    { text: "Собраны девять песо", done: (s) => s.pezo.length >= PEZO.length },
    { text: "Калипсо вызвана", done: (s) => s.calypsoSummoned },
    { text: "Мальстрём пройден", done: (s) => s.maelstromPassed },
    { text: "Слеза сирены получена", done: (s) => s.tearCollected },
    { text: "Флот Салазара пройден", done: (s) => s.fleetPassed },
    { text: "Трезубец сломан", done: (s) => s.tridentBroken },
];

function finalize(state: PotcState): PotcState {
    const achievements = [...state.achievements];
    const easterEggs = [...state.easterEggs];
    let added = 0;

    if (state.coinReturned && state.moon === "eclipse" && state.characterId === "barbossa" && !easterEggs.includes("monkey-jack")) {
        easterEggs.push("monkey-jack");
    }
    if (state.activeAct === 3 && state.characterId === "ragetti" && !easterEggs.includes("ragetti-eye")) {
        easterEggs.push("ragetti-eye");
    }
    if (state.characterId === "beckett" && !easterEggs.includes("brand-p")) {
        easterEggs.push("brand-p");
    }

    for (const check of ACHIEVEMENT_CHECKS) {
        if (check.done(state) && !achievements.includes(check.text)) {
            achievements.push(check.text);
            added += 1;
        }
    }

    if (!added && easterEggs.length === state.easterEggs.length) {
        return state;
    }

    return {
        ...state,
        achievements,
        easterEggs,
        miles: state.miles + added * 10,
    };
}

export type PotcAction =
    | { type: "hydrate"; state: Partial<PotcState> }
    | { type: "reset" }
    | { type: "set-act"; act: number }
    | { type: "set-character"; id: string }
    | { type: "set-moon"; moon: MoonPhase }
    | { type: "find-coin" }
    | { type: "pay-blood" }
    | { type: "return-coin" }
    | { type: "adjust-debt"; delta: number }
    | { type: "discover-egg"; id: string }
    | { type: "flip-chest" }
    | { type: "win-key" }
    | { type: "take-heart" }
    | { type: "win-sword" }
    | { type: "unlock-map" }
    | { type: "collect-pezo"; id: string }
    | { type: "summon-calypso" }
    | { type: "pass-maelstrom" }
    | { type: "pass-fleet" }
    | { type: "trust-mermaid" }
    | { type: "collect-tear" }
    | { type: "choose-chalice"; chalice: Exclude<ChaliceChoice, null> }
    | { type: "take-trident" }
    | { type: "break-trident" }
    | { type: "rebuild-trident" };

export function potcReducer(state: PotcState, action: PotcAction): PotcState {
    switch (action.type) {
        case "hydrate":
            return finalize({ ...createInitialState(), ...action.state, version: 1 });
        case "reset":
            return createInitialState(true);
        case "set-act":
            return action.act >= 1 && action.act <= 5
                ? finalize({ ...state, activeAct: action.act })
                : state;
        case "set-character":
            return CHARACTERS.some((item) => item.id === action.id)
                ? finalize({ ...state, characterId: action.id })
                : state;
        case "set-moon":
            return MOONS.some((item) => item.id === action.moon)
                ? finalize({ ...state, moon: action.moon })
                : state;
        case "find-coin":
            return { ...state, coinFound: true };
        case "pay-blood":
            return state.coinFound ? { ...state, bloodPaid: true } : state;
        case "return-coin":
            return state.coinFound && state.bloodPaid
                ? finalize({ ...state, coinReturned: true })
                : finalize({ ...state, coinFound: true, bloodPaid: true, coinReturned: true });
        case "adjust-debt":
            return { ...state, debtYears: Math.max(0, state.debtYears + action.delta) };
        case "discover-egg":
            return state.easterEggs.includes(action.id)
                ? state
                : { ...state, easterEggs: [...state.easterEggs, action.id] };
        case "flip-chest":
            return finalize({ ...state, chestFlipped: true });
        case "win-key":
            return finalize({ ...state, chestKeyWon: true });
        case "take-heart":
            return state.chestFlipped && state.chestKeyWon
                ? finalize({ ...state, heartTaken: true })
                : state;
        case "win-sword":
            return finalize({ ...state, swordWon: true });
        case "unlock-map":
            return state.swordWon ? finalize({ ...state, mapUnlocked: true }) : state;
        case "collect-pezo":
            return state.pezo.includes(action.id)
                ? state
                : finalize({ ...state, pezo: [...state.pezo, action.id] });
        case "summon-calypso":
            return state.pezo.length >= PEZO.length
                ? finalize({ ...state, calypsoSummoned: true })
                : state;
        case "pass-maelstrom":
            return state.calypsoSummoned
                ? finalize({ ...state, maelstromPassed: true })
                : state;
        case "pass-fleet":
            return finalize({ ...state, fleetPassed: true });
        case "trust-mermaid":
            return {
                ...state,
                mermaidTrust: Math.min(MERMAID_TRUST_GOAL, state.mermaidTrust + 1),
            };
        case "collect-tear":
            return state.mermaidTrust >= MERMAID_TRUST_GOAL
                ? finalize({ ...state, tearCollected: true })
                : state;
        case "choose-chalice":
            return { ...state, chalice: action.chalice };
        case "take-trident":
            return state.mapUnlocked &&
                state.pezo.length >= PEZO.length &&
                state.tearCollected
                ? finalize({ ...state, tridentOwned: true })
                : state;
        case "break-trident":
            return state.tridentOwned
                ? finalize({ ...state, tridentBroken: true })
                : state;
        case "rebuild-trident":
            return state.tridentOwned ? { ...state, tridentBroken: false } : state;
        default:
            return state;
    }
}

export function isActUnlocked(state: PotcState, act: number): boolean {
    switch (act) {
        case 1:
            return true;
        case 2:
            return state.coinReturned;
        case 3:
            return state.heartTaken && state.swordWon;
        case 4:
            return (
                state.mapUnlocked &&
                state.pezo.length >= PEZO.length &&
                state.calypsoSummoned &&
                state.maelstromPassed
            );
        case 5:
            return state.tearCollected && state.mapUnlocked;
        default:
            return false;
    }
}

export function isActDone(state: PotcState, act: number): boolean {
    switch (act) {
        case 1:
            return state.coinReturned;
        case 2:
            return state.chestFlipped && state.chestKeyWon && state.heartTaken && state.swordWon;
        case 3:
            return (
                state.mapUnlocked &&
                state.pezo.length >= PEZO.length &&
                state.calypsoSummoned &&
                state.maelstromPassed
            );
        case 4:
            return state.tearCollected && state.chalice !== null;
        case 5:
            return state.tridentOwned;
        default:
            return false;
    }
}

export function actLockReason(state: PotcState, act: number): string {
    switch (act) {
        case 2:
            return "Сначала верни монету в сундук.";
        case 3:
            return "Нужны сердце Джонса и Меч Тритона.";
        case 4:
            return "Нужны карта «Которую мужу не прочесть», девять песо, Калипсо и мальстрём.";
        case 5:
            return "Нужна слеза сирены и прочитанная карта.";
        default:
            return "";
    }
}

export interface NextStep {
    act: number;
    hint: string;
}

export function nextStep(state: PotcState): NextStep {
    if (!state.coinFound) {
        return { act: 1, hint: "Найди потерянную монету в трюме «Жемчужины»" };
    }
    if (!state.coinReturned) {
        return { act: 1, hint: "Положи монету в сундук на Исла де Муэрта" };
    }
    if (!state.chestFlipped) {
        return { act: 2, hint: "Переверни «Летучего голландца»" };
    }
    if (!state.chestKeyWon) {
        return { act: 2, hint: "Выиграй ключ у Джонса в «верю не верю»" };
    }
    if (!state.heartTaken) {
        return { act: 2, hint: "Открой сундук и забери сердце" };
    }
    if (!state.swordWon) {
        return { act: 2, hint: "Победи призрачного капитана в дуэли" };
    }
    if (!state.mapUnlocked) {
        return { act: 3, hint: "Разруби замок на книжке Мечом Тритона" };
    }
    if (state.pezo.length < PEZO.length) {
        return { act: 3, hint: "Собери девять песо ({found}/9)" };
    }
    if (!state.calypsoSummoned) {
        return { act: 3, hint: "Сожги девять песо и вызови Калипсо" };
    }
    if (!state.maelstromPassed) {
        return { act: 3, hint: "Пройди мальстрём, удерживая штурвал" };
    }
    if (!state.tearCollected) {
        return { act: 4, hint: "Завоюй доверие сирены и получи слезу" };
    }
    if (!state.fleetPassed) {
        return { act: 5, hint: "Включи зеркало и пройди флот Салазара" };
    }
    if (!state.tridentOwned) {
        return { act: 5, hint: "Возьми трезубец Посейдона в гроте" };
    }
    if (!state.tridentBroken) {
        return { act: 5, hint: "Сломай трезубец рукой Карины" };
    }
    return { act: 5, hint: "Маршрут пройден. Пересобери трезубец, если хочешь вернуть проклятия." };
}

const PROGRESS_CHECKS: ((state: PotcState) => boolean)[] = [
    (s) => s.coinReturned,
    (s) => s.chestFlipped,
    (s) => s.chestKeyWon,
    (s) => s.heartTaken,
    (s) => s.swordWon,
    (s) => s.mapUnlocked,
    (s) => s.pezo.length >= PEZO.length,
    (s) => s.calypsoSummoned,
    (s) => s.maelstromPassed,
    (s) => s.tearCollected,
    (s) => s.fleetPassed,
    (s) => s.tridentOwned,
];

export const PROGRESS_TOTAL = PROGRESS_CHECKS.length;

export function progressCount(state: PotcState): number {
    return PROGRESS_CHECKS.filter((check) => check(state)).length;
}

export interface PotcContextValue {
    state: PotcState;
    dispatch: Dispatch<PotcAction>;
    content: PotcContent;
    goldCurseActive: boolean;
    skeletonsVisible: boolean;
    activeCharacter: CharacterMeta;
    fullyHydrated: boolean;
}

const PotcContext = createContext<PotcContextValue | null>(null);

function readSavedState(): Partial<PotcState> | null {
    try {
        const raw = window.localStorage.getItem(POTC_STORAGE_KEY);
        if (!raw) {
            return null;
        }
        const parsed = JSON.parse(raw) as Partial<PotcState>;
        return parsed && parsed.version === 1 ? parsed : null;
    } catch {
        return null;
    }
}

export function PotcProvider({ children }: { children: ReactNode }) {
    const [state, dispatch] = useReducer(potcReducer, undefined, () => createInitialState());
    const [fullyHydrated, setFullyHydrated] = useState(false);
    const locale = getLocale();
    const content = useMemo(() => getPotcContent(locale), [locale]);

    useEffect(() => {
        const saved = readSavedState();
        if (saved) {
            dispatch({ type: "hydrate", state: saved });
        }
        setFullyHydrated(true);
    }, []);

    useEffect(() => {
        if (!fullyHydrated) {
            return;
        }
        const timer = window.setTimeout(() => {
            try {
                window.localStorage.setItem(POTC_STORAGE_KEY, JSON.stringify(state));
            } catch {
                // Приватный режим или переполненное хранилище просто не сохранят игру.
            }
        }, 220);
        return () => window.clearTimeout(timer);
    }, [state, fullyHydrated]);

    const value = useMemo<PotcContextValue>(() => {
        const activeCharacter =
            content.characters.find((item) => item.id === state.characterId) ??
            content.characters[0];
        const goldCurseActive = !state.coinReturned && !state.tridentBroken;
        const skeletonsVisible =
            goldCurseActive &&
            !state.tridentBroken &&
            (state.moon === "full" || state.moon === "eclipse");

        return {
            state,
            dispatch,
            content,
            goldCurseActive,
            skeletonsVisible,
            activeCharacter,
            fullyHydrated,
        };
    }, [state, fullyHydrated, content]);

    return <PotcContext.Provider value={value}>{children}</PotcContext.Provider>;
}

export function useGame(): PotcContextValue {
    const value = useContext(PotcContext);
    if (!value) {
        throw new Error("useGame must be used inside PotcProvider");
    }
    return value;
}
