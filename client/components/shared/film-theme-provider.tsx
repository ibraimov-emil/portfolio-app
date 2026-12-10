"use client";

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";

export const FILM_THEMES = ["default", "pirates", "hogwarts"] as const;

export type FilmTheme = (typeof FILM_THEMES)[number];

export const FILM_THEME_STORAGE_KEY = "film-theme";

function isFilmTheme(value: string | null | undefined): value is FilmTheme {
    return value === "default" || value === "pirates" || value === "hogwarts";
}

export function applyFilmTheme(theme: FilmTheme) {
    if (typeof document === "undefined") return;

    const root = document.documentElement;
    if (theme === "default") {
        root.removeAttribute("data-film");
        return;
    }

    root.setAttribute("data-film", theme);
}

function readStoredFilmTheme(): FilmTheme {
    if (typeof window === "undefined") return "default";

    try {
        const stored = window.localStorage.getItem(FILM_THEME_STORAGE_KEY);
        return isFilmTheme(stored) ? stored : "default";
    } catch {
        return "default";
    }
}

interface FilmThemeProviderState {
    filmTheme: FilmTheme;
    setFilmTheme: (theme: FilmTheme) => void;
    resetFilmTheme: () => void;
}

const initialState: FilmThemeProviderState = {
    filmTheme: "default",
    setFilmTheme: () => null,
    resetFilmTheme: () => null,
};

const FilmThemeContext = createContext<FilmThemeProviderState>(initialState);

export function FilmThemeProvider({ children }: { children: React.ReactNode }) {
    const [filmTheme, setFilmThemeState] = useState<FilmTheme>("default");

    useEffect(() => {
        const stored = readStoredFilmTheme();
        setFilmThemeState(stored);
        applyFilmTheme(stored);

        const handleStorage = (event: StorageEvent) => {
            if (event.key !== null && event.key !== FILM_THEME_STORAGE_KEY) return;

            const next = readStoredFilmTheme();
            setFilmThemeState(next);
            applyFilmTheme(next);
        };

        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, []);

    const setFilmTheme = useCallback((theme: FilmTheme) => {
        setFilmThemeState(theme);
        applyFilmTheme(theme);

        try {
            if (theme === "default") {
                window.localStorage.removeItem(FILM_THEME_STORAGE_KEY);
            } else {
                window.localStorage.setItem(FILM_THEME_STORAGE_KEY, theme);
            }
        } catch {
            // Storage can be unavailable in private mode.
        }
    }, []);

    const resetFilmTheme = useCallback(() => setFilmTheme("default"), [setFilmTheme]);

    return (
        <FilmThemeContext.Provider value={{ filmTheme, setFilmTheme, resetFilmTheme }}>
            {children}
        </FilmThemeContext.Provider>
    );
}

export function useFilmTheme() {
    const context = useContext(FilmThemeContext);
    if (context === undefined) {
        throw new Error("useFilmTheme must be used within a FilmThemeProvider");
    }
    return context;
}
