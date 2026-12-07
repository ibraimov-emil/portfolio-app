interface TelegramWebAppUser {
    id: number;
    first_name?: string;
    last_name?: string;
    username?: string;
    language_code?: string;
    photo_url?: string;
}

interface TelegramWebAppThemeParams {
    bg_color?: string;
    text_color?: string;
    hint_color?: string;
    link_color?: string;
    button_color?: string;
    button_text_color?: string;
    secondary_bg_color?: string;
    header_bg_color?: string;
    accent_text_color?: string;
    section_bg_color?: string;
    section_header_text_color?: string;
    subtitle_text_color?: string;
    destructive_text_color?: string;
}

interface TelegramWebAppInsets {
    top: number;
    bottom: number;
    left: number;
    right: number;
}

interface TelegramWebApp {
    initData: string;
    initDataUnsafe: {
        user?: TelegramWebAppUser;
        start_param?: string;
    };
    colorScheme: "light" | "dark";
    themeParams: TelegramWebAppThemeParams;
    viewportHeight: number;
    viewportStableHeight: number;
    isExpanded: boolean;
    safeAreaInset?: TelegramWebAppInsets;
    contentSafeAreaInset?: TelegramWebAppInsets;
    ready(): void;
    expand(): void;
    onEvent(event: string, callback: () => void): void;
    offEvent(event: string, callback: () => void): void;
    openLink(url: string, options?: { try_instant_view?: boolean }): void;
    openTelegramLink(url: string): void;
    enableClosingConfirmation(): void;
    disableClosingConfirmation(): void;
    BackButton: {
        isVisible: boolean;
        show(): void;
        hide(): void;
        onClick(callback: () => void): void;
        offClick(callback: () => void): void;
    };
    HapticFeedback?: {
        impactOccurred(style: "light" | "medium" | "heavy" | "rigid" | "soft"): void;
        notificationOccurred(type: "error" | "success" | "warning"): void;
        selectionChanged(): void;
    };
}

interface Window {
    Telegram?: {
        WebApp?: TelegramWebApp;
    };
    onTelegramAuth?: (user: Record<string, string>) => void;
}
