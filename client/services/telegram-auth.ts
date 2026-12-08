import axios from "axios";

import { getPythonApiBase } from "@/lib/python-api";
import type { ProfileUpdate } from "@/types/auth";

export interface TelegramSessionUser {
    id: number;
    username: string;
    nickname: string;
    name: string;
    email: string;
    first_name: string;
    last_name: string;
    bio: string;
    telegram_username: string;
    avatar_url: string;
    has_custom_avatar: boolean;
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

export interface TelegramLinkStart {
    token: string;
    deep_link: string;
    web_link: string;
    expires_in: number;
}

export interface TelegramLinkStatus {
    status: "pending" | "ok";
    user?: TelegramSessionUser;
    created?: boolean;
}

const baseURL = `${getPythonApiBase()}/api/auth/`;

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

    startLinkLogin: async (): Promise<TelegramLinkStart> => {
        const { data } = await telegramApi.post<TelegramLinkStart>(
            "telegram/link/",
        );
        return data;
    },

    checkLinkLogin: async (
        token: string,
    ): Promise<TelegramLinkStatus> => {
        const { data } = await telegramApi.get<TelegramLinkStatus>(
            `telegram/link/${encodeURIComponent(token)}/`,
        );
        return data;
    },

    getCsrfToken: async (): Promise<string> => {
        const { data } = await telegramApi.get<{ csrfToken: string }>("csrf/");
        return data.csrfToken;
    },

    updateProfile: async (
        payload: ProfileUpdate,
    ): Promise<TelegramSessionUser> => {
        // Fetch a fresh token: logging in rotates the Django session key,
        // which invalidates any CSRF token cached before auth.
        const { data: csrf } = await telegramApi.get<{ csrfToken: string }>(
            "csrf/",
        );
        const { data } = await telegramApi.patch<{
            user: TelegramSessionUser;
        }>("profile/", payload, {
            headers: { "X-CSRFToken": csrf.csrfToken },
        });
        return data.user;
    },

    updateNickname: async (
        nickname: string,
    ): Promise<TelegramSessionUser> =>
        telegramAuthService.updateProfile({ nickname }),

    logout: async (): Promise<void> => {
        await telegramApi.post("logout/");
    },
};
