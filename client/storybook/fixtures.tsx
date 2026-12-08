import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "../app/(main)/practice/hp-story-book/data";
import { useStorybook } from "../app/(main)/practice/hp-story-book/storybook-context";
import type {
    HouseId,
    ToastTone,
    WandId,
} from "../app/(main)/practice/hp-story-book/types";

/**
 * Storybook runs on the same origin as the deployed page, so stories use
 * their own progress key and never clear the visitor's real save.
 */
export const STORY_STORAGE_KEY = "hp-storybook:storybook";

export function ResetStoryStorage() {
    // Runs during the first render, before the provider hydrates from storage.
    useState(() => {
        try {
            window.localStorage.removeItem(STORY_STORAGE_KEY);
        } catch {
            // Storage can be unavailable in private mode.
        }
        return null;
    });

    return null;
}

interface SeedProps {
    /** Adds points on top of the default state (the hat also grants +20). */
    points?: number;
    house?: HouseId;
    wand?: WandId;
    soundOn?: boolean;
    /** Marks the first N chapters as read (+5 points each). */
    chapters?: number;
}

/**
 * Applies a provider state after hydration so each story can show a
 * meaningful snapshot without touching the real page storage.
 */
export function Seed({ points, house, wand, soundOn, chapters }: SeedProps) {
    const { addPoints, setHouse, setWand, toggleSound, markChapterRead, state } =
        useStorybook();
    const latest = useRef(state);
    latest.current = state;

    useEffect(() => {
        const timer = window.setTimeout(() => {
            if (house) setHouse(house);
            if (wand) setWand(wand);
            if (typeof points === "number" && points > 0) addPoints(points);
            if (soundOn && !latest.current.soundOn) toggleSound();
            if (chapters && chapters > 0) {
                CHAPTERS.slice(0, chapters).forEach((chapter) =>
                    markChapterRead(chapter.id)
                );
            }
        }, 80);

        return () => window.clearTimeout(timer);
        // Story fixtures are applied once per mount on purpose.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return null;
}

interface ToastFixtureProps {
    toasts: { text: string; tone: ToastTone }[];
}

export function ToastFixture({ toasts }: ToastFixtureProps) {
    const { pushToast } = useStorybook();

    useEffect(() => {
        const timer = window.setTimeout(() => {
            toasts.forEach((toast) => pushToast(toast.text, toast.tone));
        }, 120);

        return () => window.clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return null;
}
