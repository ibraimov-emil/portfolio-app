import axios from "axios";

export interface TelegramSessionUser {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    provider: "telegram" | "django";
    telegram_id: number | null;
    photo_url: string;
}

export interface TelegramAuthResult {
    user: TelegramSessionUser;
    created: boolean;
}

export interface TelegramConfig {
    bot_username: string;
    webapp_url: string;
}

const baseURL = `${(process.env.NEXT_PUBLIC_PYTHON_API_URL ?? "http://localhost:8000").replace(/\/$/, "")}/api/auth/`;

const telegramApi = axios.create({
    baseURL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

export const telegramAuthService = {
    getConfig: async (): Promise<TelegramConfig> => {
        const { data } = await telegramApi.get<TelegramConfig>("telegram/config/");
        return data;
    },

    getSession: async (): Promise<TelegramSessionUser> => {
        const { data } = await telegramApi.get<{ user: TelegramSessionUser }>("me/");
        return data.user;
    },

    loginWithWebApp: async (initData: string): Promise<TelegramAuthResult> => {
        const { data } = await telegramApi.post<TelegramAuthResult>(
            "telegram/webapp/",
            {},
            { headers: { "X-Telegram-Init-Data": initData } },
        );
        return data;
    },

    loginWithWidget: async (
        payload: Record<string, string>,
    ): Promise<TelegramAuthResult> => {
        const { data } = await telegramApi.post<TelegramAuthResult>(
            "telegram/login/",
            payload,
        );
        return data;
    },

    getCsrfToken: async (): Promise<string> => {
        const { data } = await telegramApi.get<{ csrfToken: string }>("csrf/");
        return data.csrfToken;
    },

    logout: async (): Promise<void> => {
        await telegramApi.post("logout/");
    },
};
