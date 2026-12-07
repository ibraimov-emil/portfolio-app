"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";
import { usePathname } from "next/navigation";

interface TelegramContextValue {
    webApp: TelegramWebApp | null;
    initData: string;
    isTelegram: boolean;
    setClosingConfirmation: (enabled: boolean) => void;
}

const TelegramContext = createContext<TelegramContextValue>({
    webApp: null,
    initData: "",
    isTelegram: false,
    setClosingConfirmation: () => {},
});

const THEME_VARIABLES: Record<string, string> = {
    bg_color: "--tg-theme-bg-color",
    text_color: "--tg-theme-text-color",
    hint_color: "--tg-theme-hint-color",
    link_color: "--tg-theme-link-color",
    button_color: "--tg-theme-button-color",
    button_text_color: "--tg-theme-button-text-color",
    secondary_bg_color: "--tg-theme-secondary-bg-color",
    header_bg_color: "--tg-theme-header-bg-color",
    accent_text_color: "--tg-theme-accent-text-color",
    section_bg_color: "--tg-theme-section-bg-color",
    section_header_text_color: "--tg-theme-section-header-text-color",
    subtitle_text_color: "--tg-theme-subtitle-text-color",
    destructive_text_color: "--tg-theme-destructive-text-color",
};

function applyTheme(app: TelegramWebApp) {
    const root = document.documentElement;
    const params = app.themeParams ?? {};

    for (const [key, variable] of Object.entries(THEME_VARIABLES)) {
        const value = params[key as keyof typeof params];
        if (value) {
            root.style.setProperty(variable, value);
        }
    }

    root.dataset.telegram = app.initData ? "true" : "false";
    root.dataset.tgColorScheme = app.colorScheme || "light";
}

function applyViewport(app: TelegramWebApp) {
    const root = document.documentElement;

    root.style.setProperty("--tg-viewport-height", `${app.viewportHeight}px`);
    root.style.setProperty(
        "--tg-viewport-stable-height",
        `${app.viewportStableHeight}px`,
    );

    const safeArea = app.safeAreaInset;
    if (safeArea) {
        root.style.setProperty("--tg-safe-area-top", `${safeArea.top}px`);
        root.style.setProperty("--tg-safe-area-bottom", `${safeArea.bottom}px`);
        root.style.setProperty("--tg-safe-area-left", `${safeArea.left}px`);
        root.style.setProperty("--tg-safe-area-right", `${safeArea.right}px`);
    }

    const contentSafeArea = app.contentSafeAreaInset;
    if (contentSafeArea) {
        root.style.setProperty(
            "--tg-content-safe-area-top",
            `${contentSafeArea.top}px`,
        );
        root.style.setProperty(
            "--tg-content-safe-area-bottom",
            `${contentSafeArea.bottom}px`,
        );
        root.style.setProperty(
            "--tg-content-safe-area-left",
            `${contentSafeArea.left}px`,
        );
        root.style.setProperty(
            "--tg-content-safe-area-right",
            `${contentSafeArea.right}px`,
        );
    }
}

export function TelegramProvider({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const webAppRef = useRef<TelegramWebApp | null>(null);
    const backHandlerRef = useRef<() => void>(() => {});
    const [webApp, setWebApp] = useState<TelegramWebApp | null>(null);
    const [initData, setInitData] = useState("");

    useEffect(() => {
        let cancelled = false;
        let attempts = 0;
        let dispose: (() => void) | undefined;

        const setup = (app: TelegramWebApp) => {
            if (cancelled) return;

            app.ready();
            app.expand();
            webAppRef.current = app;
            setWebApp(app);
            setInitData(app.initData || "");

            applyTheme(app);
            applyViewport(app);

            const onThemeChanged = () => applyTheme(app);
            const onViewportChanged = () => applyViewport(app);
            app.onEvent("themeChanged", onThemeChanged);
            app.onEvent("viewportChanged", onViewportChanged);

            const onBack = () => window.history.back();
            backHandlerRef.current = onBack;
            app.BackButton?.onClick(onBack);

            window.dispatchEvent(
                new CustomEvent("telegram:ready", {
                    detail: { initData: app.initData || "" },
                }),
            );

            dispose = () => {
                app.offEvent("themeChanged", onThemeChanged);
                app.offEvent("viewportChanged", onViewportChanged);
                app.BackButton?.offClick(onBack);
                app.disableClosingConfirmation();
            };
        };

        const findWebApp = () => {
            if (cancelled) return;

            const app = window.Telegram?.WebApp;
            if (app) {
                setup(app);
                return;
            }

            attempts += 1;
            if (attempts < 100) {
                window.setTimeout(findWebApp, 100);
            }
        };

        findWebApp();

        return () => {
            cancelled = true;
            dispose?.();
        };
    }, []);

    useEffect(() => {
        const app = webAppRef.current;
        if (!app?.BackButton) return;

        if (initData && pathname !== "/") {
            app.BackButton.show();
        } else {
            app.BackButton.hide();
        }
    }, [initData, pathname]);

    const setClosingConfirmation = useCallback((enabled: boolean) => {
        const app = webAppRef.current;
        if (!app) return;

        if (enabled) {
            app.enableClosingConfirmation();
        } else {
            app.disableClosingConfirmation();
        }
    }, []);

    return (
        <TelegramContext.Provider
            value={{
                webApp,
                initData,
                isTelegram: Boolean(initData),
                setClosingConfirmation,
            }}
        >
            {children}
        </TelegramContext.Provider>
    );
}

export function useTelegram() {
    return useContext(TelegramContext);
}
