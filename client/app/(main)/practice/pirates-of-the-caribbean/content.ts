import {
    ACTS,
    ARTIFACTS,
    CALYPSO_LINES,
    CHARACTERS,
    COIN_SPOTS,
    CREW,
    EASTER_EGGS,
    EPILOGUE,
    MERMAID_STEPS,
    MOONS,
    PEZO,
    SHIPS,
    type ActMeta,
    type ArtifactMeta,
    type CharacterMeta,
    type CoinSpotId,
    type EasterEggMeta,
    type MermaidStep,
    type MoonMeta,
    type PezoMeta,
} from "./data";
import {
    ACTS_EN,
    ARTIFACTS_EN,
    CALYPSO_LINES_EN,
    CHARACTERS_EN,
    COIN_SPOTS_EN,
    CREW_EN,
    EASTER_EGGS_EN,
    EPILOGUE_EN,
    MERMAID_STEPS_EN,
    MOONS_EN,
    PEZO_EN,
    SHIPS_EN,
} from "./data.en";

export interface PotcContent {
    moons: MoonMeta[];
    acts: ActMeta[];
    characters: CharacterMeta[];
    pezo: PezoMeta[];
    artifacts: ArtifactMeta[];
    ships: { id: string; name: string; film: string; note: string }[];
    eggs: EasterEggMeta[];
    coinSpots: { id: CoinSpotId; title: string; note: string; miss: string }[];
    crew: string[];
    mermaidSteps: MermaidStep[];
    calypsoLines: string[];
    epilogue: Record<"tear" | "empty", { title: string; text: string }>;
}

export const POTC_RU: PotcContent = {
    moons: MOONS,
    acts: ACTS,
    characters: CHARACTERS,
    pezo: PEZO,
    artifacts: ARTIFACTS,
    ships: SHIPS,
    eggs: EASTER_EGGS,
    coinSpots: [...COIN_SPOTS],
    crew: CREW,
    mermaidSteps: MERMAID_STEPS,
    calypsoLines: CALYPSO_LINES,
    epilogue: EPILOGUE,
};

export const POTC_EN: PotcContent = {
    moons: MOONS_EN,
    acts: ACTS_EN,
    characters: CHARACTERS_EN,
    pezo: PEZO_EN,
    artifacts: ARTIFACTS_EN,
    ships: SHIPS_EN,
    eggs: EASTER_EGGS_EN,
    coinSpots: COIN_SPOTS_EN,
    crew: CREW_EN,
    mermaidSteps: MERMAID_STEPS_EN,
    calypsoLines: CALYPSO_LINES_EN,
    epilogue: EPILOGUE_EN,
};

export function getPotcContent(locale: string): PotcContent {
    return locale === "ru" ? POTC_RU : POTC_EN;
}
